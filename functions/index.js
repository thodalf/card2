const { onValueCreated, onValueUpdated, onValueDeleted } = require('firebase-functions/v2/database')
const { setGlobalOptions } = require('firebase-functions/v2')
const { initializeApp } = require('firebase-admin/app')
const { getDatabase } = require('firebase-admin/database')
const { getMessaging } = require('firebase-admin/messaging')
const { GoogleAuth } = require('google-auth-library')
const purchases = require('./purchases')

// Passed explicitly rather than relying on auto-detection — the getDatabase()
// call below throws "Can't determine Firebase Database URL" without it in at
// least some runtimes, even though a single default RTDB instance exists.
initializeApp({ databaseURL: 'https://card-d03bb-default-rtdb.europe-west1.firebasedatabase.app' })
// us-central1 is the default and most broadly supported region for Realtime
// Database v2 triggers — change only if you've confirmed your target region
// supports RTDB event triggers and matches your database instance's location.
setGlobalOptions({ region: 'europe-west1' })

// Mirrors notifText()/NOTIF_ICON in src/App.jsx — Cloud Functions can't import
// from the React app, so the title/body text is duplicated here in plain JS.
// Keep both in sync when adding/changing a notification type.
// What a client wrote is never put in a push as it stands: a name is cut to
// the length a name may have and to plain characters, a number is a number.
// The rules of the database already bound these fields (database.rules.json);
// this holds if they are ever loosened.
const name = v => String(v == null ? '' : v).replace(/[^\p{L}\p{N} _.'-]/gu, '').slice(0, 40) || 'Un joueur'
const num = v => (Number.isFinite(Number(v)) ? Math.max(0, Math.floor(Number(v))) : 0)
const NOTIF_TEXT = {
  friend_request: n => `${name(n.fromPseudo)} vous a envoyé une demande d'ami.`,
  friend_accept: n => `${name(n.byPseudo)} a accepté votre demande d'ami.`,
  challenge: n => `${name(n.fromPseudo)} vous défie en duel !`,
  match_result: n => n.result === 'draw'
    ? `Partie nulle contre ${name(n.opponentPseudo)}.`
    : n.result === 'win' ? `Victoire contre ${name(n.opponentPseudo)} !` : `Défaite contre ${name(n.opponentPseudo)}.`,
  level_up: n => `Niveau ${num(n.level)} atteint ! +${num(n.boosters)} booster${num(n.boosters) > 1 ? 's' : ''} gratuit${num(n.boosters) > 1 ? 's' : ''} et ${num(n.coins)} pièces.`,
  trade_offer: n => `${name(n.fromPseudo)} vous propose un échange.`,
  trade_accepted: n => `Votre échange a été accepté.`,
  trade_declined: n => `Votre échange a été refusé.`,
  // A match by correspondence (a room that stays open between two friends,
  // each playing their turn when they can): the invitation, and every turn
  // handed over. `code` is the room.
  corr_invite: n => `${name(n.fromPseudo)} vous propose une partie par correspondance.`,
  corr_turn: n => `${name(n.fromPseudo)} a joué : à vous !`,
}
const NOTIF_TITLE = { challenge: 'Défi !', corr_turn: 'À vous de jouer' }

// Same values as CHALLENGE_CHANNEL (src/push.js) and CHALLENGE_TTL_MS (src/App.jsx).
const CHALLENGE_CHANNEL = 'challenges'
const CHALLENGE_TTL_MS = 10 * 60 * 1000

const STALE_TOKEN_ERRORS = new Set([
  'messaging/registration-token-not-registered',
  'messaging/invalid-registration-token',
])

// Fires whenever pushNotification() (src/firebase.js) writes a new mailbox
// entry — fans that same event out to every registered device via FCM, on
// top of the existing in-app RTDB mailbox (which this does not replace).
exports.sendPushOnNotification = onValueCreated('/notifications/{uid}/{pushId}', async event => {
  const { uid } = event.params
  const notif = event.data.val()
  const textFn = NOTIF_TEXT[notif?.type]
  if (!textFn) return

  const tokensSnap = await getDatabase().ref(`fcmTokens/${uid}`).get()
  const tokens = Object.keys(tokensSnap.val() || {})
  if (!tokens.length) return

  // A challenge is waited on by the friend who sent it (the app shows it for
  // CHALLENGE_TTL_MS, ten minutes): it is sent at high priority, dropped by
  // FCM when it could not be delivered in that time, and filed on Android in
  // the app's own channel for challenges (CHALLENGE_CHANNEL in src/push.js,
  // of the highest importance: sound, and shown over the screen). A device
  // whose app is older than that channel files it in the default one, as before.
  const challenge = notif.type === 'challenge'
  const message = {
    tokens,
    notification: { title: NOTIF_TITLE[notif.type] || 'Charta Logica', body: textFn(notif) },
    data: { type: notif.type, ...(notif.code ? { code: String(notif.code).slice(0, 6) } : {}), ...(notif.tradeId ? { tradeId: String(notif.tradeId).slice(0, 40) } : {}) },
    ...(challenge ? {
      android: { priority: 'high', ttl: CHALLENGE_TTL_MS, notification: { channelId: CHALLENGE_CHANNEL, sound: 'default' } },
      apns: { headers: { 'apns-priority': '10', 'apns-expiration': String(Math.floor((Date.now() + CHALLENGE_TTL_MS) / 1000)) }, payload: { aps: { sound: 'default' } } },
    } : {}),
  }

  const res = await getMessaging().sendEachForMulticast(message)
  const staleTokens = res.responses
    .map((r, i) => (!r.success && STALE_TOKEN_ERRORS.has(r.error?.code) ? tokens[i] : null))
    .filter(Boolean)
  await Promise.all(staleTokens.map(t => getDatabase().ref(`fcmTokens/${uid}/${t}`).remove()))
})

function pushServerNotification(uid, payload) {
  return getDatabase().ref(`notifications/${uid}`).push({ ...payload, at: Date.now(), read: false })
}
function toArray(v) {
  if (v == null) return []
  return Array.isArray(v) ? v : Object.values(v)
}
// A coin amount read from an offer record: client-written, so never trusted
// to be a sane number (the rules only guarantee "a number >= 0").
function coinAmount(v) {
  return Number.isFinite(v) && v > 0 ? Math.floor(v) : 0
}

// The terms of an offer in one string, and where the terms each offer was
// first created with are kept (tradeSeen/{toUid}/{tradeId} = {d, at}, the
// server's alone). An id serves one offer: its sender may delete a pending
// offer and write another one under the same id (the rules allow both, a
// cancellation being a deletion), and the player who had the first one open
// would then accept, by id, terms they were never shown. Such an offer is
// failed when it is created, and again when it is accepted.
const tradeDigest = o => purchases.sha(JSON.stringify([
  String(o.fromUid || ''), toArray(o.offerCardIds).map(String), toArray(o.requestCardIds).map(String),
  coinAmount(o.offerCoins), coinAmount(o.requestCoins),
]))
const tradeSeenRef = (toUid, tradeId) => getDatabase().ref(`tradeSeen/${toUid}/${tradeId}`)

// Refunds the escrowed offerCoins to fromUid — shared by the decline,
// accept-time-revalidation-failure and cancel (onValueDeleted below) paths.
// Plain read-then-write, not a transaction — Reference.transaction() on this
// project (firebase-admin v14, Cloud Functions v2, Node 22) was confirmed
// broken via a real invocation's own logs: a plain .get() on
// users/{uid}/economy correctly returned the live balance in the very same
// function call where .transaction()'s update callback still received
// current === null, as if the node never existed. That made every escrow
// transaction there read balance 0 and abort unconditionally regardless of
// the real balance — every trade with any gold offered failed instantly.
// Losing transactional atomicity here means two trade offers created within
// the same instant could theoretically both read the pre-deduction balance
// and over-spend it — an acceptable trade-off against the alternative (the
// feature not working at all); resolveTrade's own accept path already used
// plain get/update rather than a transaction and was never affected.
async function refundEscrow(fromUid, offerCoins) {
  if (!offerCoins) return
  const now = Date.now()
  const econRef = getDatabase().ref(`users/${fromUid}/economy`)
  const economy = (await econRef.get()).val() || {}
  await econRef.update({ coins: (economy.coins || 0) + offerCoins, coinsUpdatedAt: now })
}

// Escrows the offered coins the instant a trade offer is created — otherwise
// a proposer could offer the same coins across several simultaneous trades,
// or spend them elsewhere while an offer is still pending. See refundEscrow
// above for why this is a plain read-then-write rather than a transaction.
exports.escrowTradeOffer = onValueCreated('/tradeOffers/{uid}/{tradeId}', async event => {
  const { uid: toUid, tradeId } = event.params
  const offer = event.data.val()
  if (!offer || offer.status !== 'pending') return
  const { fromUid } = offer
  const offerCoins = coinAmount(offer.offerCoins)
  const db = getDatabase()
  const offerRef = db.ref(`tradeOffers/${toUid}/${tradeId}`)
  const econRef = db.ref(`users/${fromUid}/economy`)

  // This trigger can start seconds after the write (cold start), long enough
  // for the offer to be answered or withdrawn first. Whoever handled that saw
  // no 'escrowed' flag and so neither refunded nor passed on these coins:
  // taking them now would simply lose them. Checked again right after the
  // deduction below for the same reason.
  const stillPending = async () => (await offerRef.child('status').get()).val() === 'pending'
  if (!(await stillPending())) return

  // (an id that already served an offer with other terms: see tradeDigest)
  const seenRef = tradeSeenRef(toUid, tradeId)
  const first = (await seenRef.get()).val()
  const digest = tradeDigest(offer)
  if (first && first.d !== digest) {
    await Promise.all([
      offerRef.update({ status: 'failed', resolvedAt: Date.now() }),
      db.ref(`tradeOffersSent/${fromUid}/${tradeId}`).update({ status: 'failed' }).catch(() => {}),
    ])
    return
  }
  if (!first) await seenRef.set({ d: digest, at: Date.now() })

  const now = Date.now()
  const economy = (await econRef.get()).val() || {}
  const balance = economy.coins || 0

  if (balance < offerCoins) {
    await Promise.all([
      db.ref(`tradeOffers/${toUid}/${tradeId}`).update({ status: 'failed', resolvedAt: Date.now() }),
      db.ref(`tradeOffersSent/${fromUid}/${tradeId}`).update({ status: 'failed' }).catch(() => {}),
      pushServerNotification(fromUid, { type: 'trade_declined', byUid: toUid, fromPseudo: offer.fromPseudo }),
    ])
    return
  }
  await econRef.update({ coins: balance - offerCoins, coinsUpdatedAt: now })
  if (!(await stillPending())) {
    await refundEscrow(fromUid, offerCoins)
    return
  }
  await Promise.all([
    offerRef.child('escrowed').set(true),
    db.ref(`tradeOffersSent/${fromUid}/${tradeId}/escrowed`).set(true).catch(() => {}),
  ])
})

// Refunds a still-pending, escrowed offer if its record gets deleted —
// cancelTradeOffer (src/firebase.js) removes the tradeOffers/tradeOffersSent
// entries directly rather than flipping a status, so this is the only hook
// that sees a cancellation. Guarded on status==='pending' so this never
// double-refunds a trade that already resolved (completed/failed/declined)
// and got cleaned up afterwards.
exports.refundCancelledTradeOffer = onValueDeleted('/tradeOffers/{uid}/{tradeId}', async event => {
  const deleted = event.data.val()
  if (!deleted || deleted.status !== 'pending' || deleted.escrowed !== true) return
  await refundEscrow(deleted.fromUid, coinAmount(deleted.offerCoins))
})

// Executes an accepted trade server-side — the Admin SDK bypasses
// database.rules.json entirely, which is the point: neither client is
// trusted to correctly apply both sides of a cross-account transfer (see the
// tradeOffers rule comment). Re-validates ownership/balances fresh at
// resolution time (a card may have been sold or already traded away since
// the offer was made) before a single atomic multi-path update. offerCoins
// was already escrowed out of fromUid's balance when the offer was created
// (see escrowTradeOffer above), so this only ever needs to refund it
// (declined/failed) or credit it onward to toUid (accepted) — never
// re-deduct it from fromUid a second time.
exports.resolveTrade = onValueUpdated('/tradeOffers/{uid}/{tradeId}', async event => {
  const { uid: toUid, tradeId } = event.params
  const before = event.data.before.val()
  const after = event.data.after.val()
  if (!before || !after || before.status !== 'pending') return
  // Every term comes from `before`, never `after`: `after` is the record as
  // the answering client left it, and the rules can't stop that same write
  // from also swapping the card lists (accepting "your whole collection for
  // nothing" in place of what was actually offered). A pending record, on
  // the other hand, is exactly what the sender created, plus the 'escrowed'
  // flag set by escrowTradeOffer above.
  const { fromUid, fromPseudo } = before
  const offerCardIds = toArray(before.offerCardIds)
  const requestCardIds = toArray(before.requestCardIds)
  const offerCoins = coinAmount(before.offerCoins)
  const requestCoins = coinAmount(before.requestCoins)
  // False when the answer beat escrowTradeOffer to it: the coins are then
  // still in the sender's balance, so there is nothing to refund, and an
  // accepted trade has to take them itself.
  const escrowed = before.escrowed === true
  const refund = () => (escrowed ? refundEscrow(fromUid, offerCoins) : Promise.resolve())
  const db = getDatabase()

  // 'cancelled' is the sender's status-flip way of withdrawing (the app
  // deletes the record instead, see refundCancelledTradeOffer, but the rules
  // allow both): it has to give the escrow back just like a refusal does.
  if (after.status === 'declined' || after.status === 'cancelled') {
    await Promise.all([
      refund(),
      db.ref(`tradeOffersSent/${fromUid}/${tradeId}`).update({ status: after.status }).catch(() => {}),
      ...(after.status === 'declined' ? [pushServerNotification(fromUid, { type: 'trade_declined', byUid: toUid })] : []),
    ])
    return
  }
  if (after.status !== 'accepted') return

  const [fromCollSnap, toCollSnap, fromEcoSnap, toEcoSnap] = await Promise.all([
    db.ref(`users/${fromUid}/collection`).get(),
    db.ref(`users/${toUid}/collection`).get(),
    db.ref(`users/${fromUid}/economy`).get(),
    db.ref(`users/${toUid}/economy`).get(),
  ])
  const fromColl = toArray(fromCollSnap.val())
  const toColl = toArray(toCollSnap.val())
  // (the offer accepted must be the one this id was created for)
  const first = (await tradeSeenRef(toUid, tradeId).get()).val()
  const swapped = !!first && first.d !== tradeDigest(before)
  const fromCoins = fromEcoSnap.val()?.coins || 0
  const toCoins = toEcoSnap.val()?.coins || 0

  // offerCoins is NOT re-checked against fromCoins when escrowed — it was
  // already taken out of fromUid's balance at proposal time, so fromCoins
  // already reflects that. A trade with oneself is refused outright: both
  // collection writes below would land on the same path and the second one
  // would duplicate the offered cards.
  const valid = !swapped && fromUid !== toUid
    && offerCardIds.every(id => fromColl.some(c => c.id === id))
    && requestCardIds.every(id => toColl.some(c => c.id === id))
    && toCoins >= requestCoins
    && (escrowed || fromCoins >= offerCoins)

  if (!valid) {
    await Promise.all([
      refund(),
      db.ref(`tradeOffers/${toUid}/${tradeId}`).update({ status: 'failed', resolvedAt: Date.now() }),
      db.ref(`tradeOffersSent/${fromUid}/${tradeId}`).update({ status: 'failed' }).catch(() => {}),
      pushServerNotification(fromUid, { type: 'trade_declined', byUid: toUid, fromPseudo }),
    ])
    return
  }

  const offeredSet = new Set(offerCardIds)
  const requestedSet = new Set(requestCardIds)
  const newFromColl = [...fromColl.filter(c => !offeredSet.has(c.id)), ...toColl.filter(c => requestedSet.has(c.id))]
  const newToColl = [...toColl.filter(c => !requestedSet.has(c.id)), ...fromColl.filter(c => offeredSet.has(c.id))]
  const now = Date.now()

  const updates = {
    [`users/${fromUid}/collection`]: newFromColl,
    [`users/${toUid}/collection`]: newToColl,
    [`users/${fromUid}/economy/coins`]: fromCoins + requestCoins - (escrowed ? 0 : offerCoins),
    [`users/${fromUid}/economy/coinsUpdatedAt`]: now,
    [`users/${toUid}/economy/coins`]: toCoins - requestCoins + offerCoins,
    [`users/${toUid}/economy/coinsUpdatedAt`]: now,
    [`tradeOffers/${toUid}/${tradeId}/status`]: 'completed',
    [`tradeOffers/${toUid}/${tradeId}/resolvedAt`]: now,
    [`tradeOffersSent/${fromUid}/${tradeId}/status`]: 'completed',
  }
  await db.ref().update(updates)
  await pushServerNotification(fromUid, { type: 'trade_accepted', byUid: toUid })
})

// A purchase of coins the app has just written (purchases.js has the whole of
// it): Google Play is asked whether it was paid, and the verdict is written
// back on the record. The app credits nothing before it reads 'granted'.
let playAuth = null
exports.verifyPurchase = onValueCreated('/purchases/{uid}/{id}', async event => {
  const { uid, id } = event.params
  if (!playAuth) playAuth = new GoogleAuth({ scopes: [purchases.SCOPE] })
  await purchases.settlePurchase({
    db: getDatabase(),
    ask: (productId, token) => purchases.askGoogle(playAuth, productId, token),
    uid, id, record: event.data.val(),
  })
})
