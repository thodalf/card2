// Coins bought with real money (Google Play Billing, Android app only).
//
// The app never credits a purchase by itself. It writes what Google Play gave
// it under purchases/{uid}/{id} (status 'new'), and this file asks Google
// whether that purchase token is a paid purchase of that product, by that
// account, never counted before. The verdict goes back on the record
// ('granted' with the number of coins, 'refused', 'pending', 'error'); the
// app then takes the coins (purchases.js / handleBuyCoins in src/App.jsx).
//
// What it needs outside the code, or every purchase ends as 'error':
// - the Google Play Android Developer API enabled in the Cloud project;
// - the service account these functions run as, invited in the Play Console
//   (Users and permissions) with the right to see financial data and to
//   manage orders;
// - the products of COIN_PACKS created in the Play Console (in-app products).
const crypto = require('node:crypto')

const PACKAGE = 'com.linereve.chartalogica.twa'
const SCOPE = 'https://www.googleapis.com/auth/androidpublisher'
// What each product pays. The same table is in src/coinPacks.js, which only
// shows it: the amount granted is this one. Change them together.
const COIN_PACKS = { coins_bourse: 600, coins_sac: 1600, coins_coffre: 3500, coins_tresor: 8000 }

const sha = s => crypto.createHash('sha256').update(String(s)).digest('hex')
// The key of a purchase record: derived from the token, so that one token is
// one record. The app computes the same one.
const recordId = token => sha(token).slice(0, 40)
// How long after a token was counted its coins may still be on their way to
// the record (a function runs 60 seconds at most).
const UNFINISHED_MS = 90 * 1000

// What the app hands to Google Play as the buyer's account (no uid in clear).
const accountTag = uid => sha(`charta-logica:${uid}`)

// What Google's answer makes of a purchase. Pure.
function judge({ httpStatus, body, uid, productId }) {
  // (an unknown or malformed token, or one too old to be kept by Google)
  if (httpStatus === 400 || httpStatus === 404 || httpStatus === 410) return { status: 'refused', reason: 'unknown' }
  // (401 and 403 are ours to fix, 5xx is Google's: nothing is decided)
  if (httpStatus !== 200 || !body || typeof body !== 'object') return { status: 'error', reason: `http${httpStatus || 0}` }
  if (body.purchaseState === 2) return { status: 'pending' }
  if (body.purchaseState !== 0) return { status: 'refused', reason: 'cancelled' }
  if (body.obfuscatedExternalAccountId && body.obfuscatedExternalAccountId !== accountTag(uid)) return { status: 'refused', reason: 'account' }
  // (the amount comes from the product the record names: Google's answer,
  // when it names one, must name the same)
  if (typeof body.productId === 'string' && body.productId && body.productId !== productId) return { status: 'refused', reason: 'product' }
  // (consumed without ever having been counted here: not something the app does)
  if (body.consumptionState === 1) return { status: 'refused', reason: 'consumed' }
  const unit = Object.prototype.hasOwnProperty.call(COIN_PACKS, productId) ? COIN_PACKS[productId] : 0
  if (!unit) return { status: 'refused', reason: 'product' }
  const quantity = Number.isInteger(body.quantity) && body.quantity > 0 ? Math.min(body.quantity, 10) : 1
  return {
    status: 'granted',
    coins: unit * quantity,
    orderId: typeof body.orderId === 'string' ? body.orderId.slice(0, 80) : '',
    ...(body.purchaseType === 0 ? { test: true } : {}),
  }
}

// Asks Google about one purchase. `auth`: a GoogleAuth of google-auth-library.
async function askGoogle(auth, productId, token) {
  const url = `https://androidpublisher.googleapis.com/androidpublisher/v3/applications/${PACKAGE}`
    + `/purchases/products/${encodeURIComponent(productId)}/tokens/${encodeURIComponent(token)}`
  const accessToken = await auth.getAccessToken()
  const res = await fetch(url, { headers: { Authorization: `Bearer ${accessToken}` } })
  let body = null
  try { body = await res.json() } catch { /* an answer that is not JSON has no body */ }
  return { httpStatus: res.status, body }
}

// Settles the record purchases/{uid}/{id}. `db` is the admin database, `ask`
// gives Google's answer for (productId, token): both handed in, so that this
// can be run against stand-ins.
async function settlePurchase({ db, ask, uid, id, record, now = Date.now(), log = console }) {
  const ref = db.ref(`purchases/${uid}/${id}`)
  const done = verdict => ref.update({ ...verdict, token: null, doneAt: now })
  // What the record is now (an event may be delivered twice, and a record
  // that already has its verdict must keep it).
  const waiting = async () => { const live = (await ref.get()).val(); return !!live && live.status === 'new' }
  if (!record || record.status !== 'new') return null
  if (!(await waiting())) return null
  const { productId, token } = record
  const sane = typeof token === 'string' && token.length >= 20 && token.length <= 2000
    && typeof productId === 'string' && Object.prototype.hasOwnProperty.call(COIN_PACKS, productId)
    && recordId(token) === id
  if (!sane) { await done({ status: 'refused', reason: 'invalid' }); return 'refused' }

  let answer
  try { answer = await ask(productId, token) } catch (e) {
    log.error('purchase check failed', uid, id, e && e.message)
    await done({ status: 'error', reason: 'unreachable' })
    return 'error'
  }
  const verdict = judge({ ...answer, uid, productId })
  if (verdict.status === 'error') log.error('purchase check refused by Google', uid, id, verdict.reason, JSON.stringify(answer.body || null).slice(0, 300))
  if (verdict.status !== 'granted') { await done(verdict); return verdict.status }

  // One token is counted once, whoever sends it and however many times: the
  // ledger entry is created if it is not there, and only its creator grants.
  // (A transaction's function is first run on what this process knows of the
  // node, usually nothing, and run again on the real value if that was wrong:
  // it must answer for null without giving up, which "create if absent" does.)
  // `written` says whether the coins of that entry were written on the
  // record: a run that stopped between the two left a purchase paid, counted
  // and never granted, which a later run for the same account finishes.
  const ledger = db.ref(`purchaseTokens/${sha(token)}`)
  const entry = { uid, productId, coins: verdict.coins, orderId: verdict.orderId, at: now, written: false }
  const claim = await ledger.transaction(cur => (cur === null ? entry : undefined), undefined, false)
  if (!claim.committed) {
    const held = claim.snapshot ? claim.snapshot.val() : null
    if (held && held.uid === uid) {
      // The same account's own purchase, met again.
      if (held.written === false) {
        // (the run that counted it has not written yet: it is still at it,
        // or it stopped there; a run cannot last `UNFINISHED_MS`)
        if (now - (held.at || 0) < UNFINISHED_MS) return 'waiting'
        const coins = Number.isInteger(held.coins) && held.coins > 0 ? held.coins : verdict.coins
        await done({ status: 'granted', coins, orderId: typeof held.orderId === 'string' ? held.orderId : '' })
        await ledger.update({ written: true })
        return 'granted'
      }
      // (its coins are on a record: this one if it has its verdict by now,
      // which it keeps; a record written again after that gets nothing more)
      if (!(await waiting())) return null
    }
    await done({ status: 'refused', reason: 'done' })
    return 'refused'
  }
  await done(verdict)
  await ledger.update({ written: true })
  return 'granted'
}

module.exports = { PACKAGE, SCOPE, COIN_PACKS, UNFINISHED_MS, sha, recordId, accountTag, judge, askGoogle, settlePurchase }
