// ─── Firebase Configuration ───────────────────────────────────
// Fill in your Firebase project credentials here.
// Create a project at https://console.firebase.google.com
// Enable Realtime Database, and in Authentication enable the
// "Email/Password" and "Google" sign-in providers.

import { initializeApp } from 'firebase/app'
import { getDatabase, ref, set, get, push, onValue, update, remove, runTransaction, onDisconnect, serverTimestamp, increment, query, orderByChild, limitToLast } from 'firebase/database'
import {
  getAuth, onAuthStateChanged, updateProfile, deleteUser,
  createUserWithEmailAndPassword, signInWithEmailAndPassword,
  GoogleAuthProvider, signInWithPopup, signInWithRedirect, getRedirectResult, signOut, signInWithCredential,
  getAdditionalUserInfo,
  EmailAuthProvider, reauthenticateWithCredential, reauthenticateWithPopup, reauthenticateWithRedirect,
} from 'firebase/auth'
import { Capacitor } from '@capacitor/core'
import { FirebaseAuthentication } from '@capacitor-firebase/authentication'

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  databaseURL: import.meta.env.VITE_FIREBASE_DATABASE_URL,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID
}

let db = null
let auth = null
try {
  const app = initializeApp(firebaseConfig)
  db = getDatabase(app)
  auth = getAuth(app)
} catch (e) {
  console.warn('Firebase not configured:', e.message)
}

export { db, auth }

// ─── Authentication ────────────────────────────────────────────
const AUTH_ERROR_MESSAGES = {
  'auth/email-already-in-use': 'Cet email est déjà utilisé.',
  'auth/invalid-email': 'Email invalide.',
  'auth/weak-password': 'Mot de passe trop faible (8 caractères minimum).',
  'auth/user-not-found': 'Aucun compte ne correspond à cet email.',
  'auth/wrong-password': 'Mot de passe incorrect.',
  'auth/invalid-credential': 'Email ou mot de passe incorrect.',
  'auth/popup-closed-by-user': 'Connexion annulée.',
  'auth/network-request-failed': 'Erreur réseau, réessayez.',
  'auth/requires-recent-login': 'Merci de vous reconnecter pour confirmer cette action.',
  'signup/app-only': "La création de compte se fait dans l'application Android. Sur le site, connectez-vous avec un compte déjà créé.",
}
// Keeps the original Firebase error code on the thrown Error (as `.code`) so
// callers can branch on specific cases (e.g. auth/requires-recent-login)
// while still getting a friendly, translated `.message` for display.
function authError(e) {
  const err = new Error(AUTH_ERROR_MESSAGES[e?.code] || 'Firebase non configuré — renseignez src/firebase.js')
  if (e?.code) err.code = e.code
  return err
}

// An account is created in the application, never on the website: the form of
// the site was the door of accounts nobody plays with (addresses filled in by
// a script or never used again). On the web an account that exists still logs
// in, by email or with Google, and nothing more. This is the game's own gate
// and not a lock: the web key of the project can still create an account by
// calling Firebase Auth directly, which only the settings of the project can
// refuse (CLAUDE.md says which).
export const signupAvailable = () => Capacitor.isNativePlatform()
const appOnly = () => authError({ code: 'signup/app-only' })
// A Google sign-in creates the account when that Google account is new to the
// game. On the site it is taken back at once (the login is fresh, so the
// deletion is allowed), and while that is being checked the session is kept
// from the app: onAuthChange waits on `checking`, or the app would start
// writing the profile of an account about to go.
let checking = null
async function refuseNewcomer(result) {
  if (!result || signupAvailable() || !getAdditionalUserInfo(result)?.isNewUser) return result
  await deleteUser(result.user).catch(() => signOut(auth).catch(() => {}))
  throw appOnly()
}
function underCheck(promise) {
  let done
  checking = new Promise(resolve => { done = resolve })
  const mine = checking
  const end = () => { clearTimeout(timer); if (checking === mine) checking = null; done() }
  const timer = setTimeout(end, 60000)   // a popup left open must not hold the session for ever
  return promise.then(refuseNewcomer).finally(end)
}
// The same check for the sign-in that leaves the page and comes back (an
// installed PWA): the mark is left before leaving, and the page that comes
// back holds the session until completeRedirectLogin has judged the result.
const REDIRECT_MARK = 'tacticalcards_google_redirect'
let redirectDone = null, refusal = ''
try {
  if (auth && !signupAvailable() && sessionStorage.getItem(REDIRECT_MARK)) {
    checking = new Promise(resolve => { redirectDone = () => { checking = null; redirectDone = null; resolve() } })
    setTimeout(() => redirectDone?.(), 15000)
  }
} catch {}
// What the account screen says once after a sign-in refused that way.
export function takeSignupRefusal() { const said = refusal; refusal = ''; return said }

export async function registerWithEmail(email, password) {
  if (!signupAvailable()) throw appOnly()
  if (!auth) throw authError()
  try {
    const user = (await createUserWithEmailAndPassword(auth, email, password)).user
    // Default pseudo is the part of the email before "@" — the player can rename
    // later. Email local-parts routinely contain characters claimUsername now
    // rejects (dots, plus-tags, accents in international addresses), so run
    // it through the same filter, leaving room for the 4-digit collision
    // suffix below. A common prefix (e.g. "john") may also already be claimed
    // by someone else, so fall back to a random-suffixed variant rather than
    // ever blocking registration on a name collision.
    let base = sanitizePseudoInput(email.split('@')[0]).slice(0, PSEUDO_MAX_LEN - 4)
    if (base.length < 2) base = 'joueur' // too short/empty after stripping — claimUsername requires 2-12 chars
    let pseudo = base
    try { await claimUsername(user.uid, base) }
    catch {
      pseudo = `${base}${Math.floor(1000 + Math.random() * 9000)}`
      await claimUsername(user.uid, pseudo).catch(() => {})
    }
    await updateProfile(user, { displayName: pseudo }).catch(() => {})
    return user
  } catch (e) { throw authError(e) }
}
export async function updateDisplayName(name) {
  if (!auth?.currentUser) throw new Error('Non connecté')
  try { await updateProfile(auth.currentUser, { displayName: name }) }
  catch (e) { throw authError(e) }
}
// Trims a Firebase User down to the plain fields the UI actually needs —
// providerId (e.g. 'password' vs 'google.com') matters for account deletion,
// which needs to know whether to re-prompt for a password or for Google.
function toUserSnapshot(u) {
  return u ? { uid: u.uid, email: u.email, displayName: u.displayName, providerId: u.providerData[0]?.providerId || null } : null
}
// updateProfile() mutates auth.currentUser locally but does NOT re-fire
// onAuthStateChanged, so callers must pull a fresh snapshot to update UI state.
export function currentUserSnapshot() {
  return toUserSnapshot(auth?.currentUser)
}
export async function loginWithEmail(email, password) {
  if (!auth) throw authError()
  try { return (await signInWithEmailAndPassword(auth, email, password)).user }
  catch (e) { throw authError(e) }
}
// signInWithPopup needs a real browser window to open into — it silently fails
// (or the popup never returns) in an installed/standalone PWA, since there's no
// window chrome for the popup to live in. Redirect works everywhere instead, at
// the cost of a full navigation away and back, so it's only used when actually
// running standalone.
function isStandalonePwa() {
  return typeof window !== 'undefined' && (
    window.matchMedia?.('(display-mode: standalone)').matches ||
    window.navigator.standalone === true // iOS Safari "Add to Home Screen"
  )
}
// Same WebView limitation as isStandalonePwa() above, but total rather than
// conditional: signInWithPopup/signInWithRedirect rely on a real browser
// window and a same-origin return trip, neither of which exist inside a
// Capacitor native WebView — the OAuth flow completes (user picks an
// account) but then dead-ends on Firebase's own auth/handler page, since
// there's no "opener" window to postMessage back to and no app origin to
// redirect back into. @capacitor-firebase/authentication drives the
// platform's native Google Sign-In instead, and the resulting ID token is
// fed into the *same* JS Auth SDK via signInWithCredential — everything
// downstream (onAuthChange, RTDB rules keyed on auth.uid) stays identical.
export async function loginWithGoogle() {
  if (!auth) throw authError()
  try {
    if (Capacitor.isNativePlatform()) {
      const result = await FirebaseAuthentication.signInWithGoogle()
      if (!result.credential?.idToken) throw new Error('Connexion Google annulée.')
      const credential = GoogleAuthProvider.credential(result.credential.idToken)
      return (await signInWithCredential(auth, credential)).user
    }
    const provider = new GoogleAuthProvider()
    if (isStandalonePwa()) {
      try { sessionStorage.setItem(REDIRECT_MARK, '1') } catch {}
      await signInWithRedirect(auth, provider)
      return null // page is navigating away — onAuthChange picks up the result after the redirect back
    }
    return (await underCheck(signInWithPopup(auth, provider))).user
  } catch (e) { throw e?.code === 'signup/app-only' ? e : authError(e) }
}
// Call once at startup so a redirect-based Google login (see above) that just
// navigated back into the app surfaces its result/errors instead of failing silently.
export async function completeRedirectLogin() {
  if (!auth) return null
  try { return (await refuseNewcomer(await getRedirectResult(auth)))?.user || null }
  catch (e) {
    if (e?.code === 'signup/app-only') refusal = e.message
    console.warn('Redirect login failed:', e.message); return null
  } finally {
    try { sessionStorage.removeItem(REDIRECT_MARK) } catch {}
    redirectDone?.()
  }
}
export async function logout() {
  if (!auth) return
  // (while still signed in: the rules would refuse the write afterwards)
  await endPresence().catch(() => {})
  await signOut(auth)
}
export function onAuthChange(callback) {
  if (!auth) { callback(null); return () => {} }
  return onAuthStateChanged(auth, async u => {
    // (a Google sign-in on the site is being checked: see refuseNewcomer)
    if (u && checking) { await checking; u = auth.currentUser }
    callback(toUserSnapshot(u))
  })
}

// ─── Account deletion (Play Store / GDPR requirement) ───────────
// Firebase requires a "recent" login before a sensitive op like deleteUser —
// if the session is older than a few minutes this throws auth/requires-recent-login,
// which callers should catch and resolve with reauthenticate() below before retrying.
export async function reauthenticate(password) {
  if (!auth?.currentUser) throw new Error('Non connecté')
  const providerId = auth.currentUser.providerData[0]?.providerId
  if (providerId !== 'google.com' && !password) throw new Error('Mot de passe requis pour confirmer la suppression.')
  try {
    if (providerId === 'google.com') {
      if (Capacitor.isNativePlatform()) {
        const result = await FirebaseAuthentication.signInWithGoogle()
        if (!result.credential?.idToken) throw new Error('Ré-authentification Google annulée.')
        await reauthenticateWithCredential(auth.currentUser, GoogleAuthProvider.credential(result.credential.idToken))
        return
      }
      const provider = new GoogleAuthProvider()
      if (isStandalonePwa()) { await reauthenticateWithRedirect(auth.currentUser, provider); return }
      await reauthenticateWithPopup(auth.currentUser, provider)
    } else {
      await reauthenticateWithCredential(auth.currentUser, EmailAuthProvider.credential(auth.currentUser.email, password))
    }
  } catch (e) { throw authError(e) }
}
// Best-effort purge of every Realtime Database path keyed by this uid, plus the
// reverse half of each friendship (friends/{uid}/x is only addressable from the
// uid side otherwise) and the username index slot. Each path is removed
// independently so one missing/blocked path can't stop the rest of the cleanup.
export async function deleteAccountData(uid) {
  if (!db) return
  // (first: it also takes back the "offline" entry the server would otherwise
  // write again, after the removal below, when this client disconnects)
  await endPresence().catch(() => {})
  const [friendsSnap, pseudoSnap] = await Promise.all([
    get(ref(db, `friends/${uid}`)).catch(() => null),
    get(ref(db, `users/${uid}/pseudoNormalized`)).catch(() => null),
  ])
  const friendUids = friendsSnap?.exists() ? Object.keys(friendsSnap.val()) : []
  await Promise.all(friendUids.map(fid => remove(ref(db, `friends/${fid}/${uid}`)).catch(() => {})))
  const normalized = pseudoSnap?.exists() ? pseudoSnap.val() : null
  if (normalized) await runTransaction(ref(db, `usernames/${normalized}`), current => (current === uid ? null : current)).catch(() => {})
  await Promise.all([
    remove(ref(db, `users/${uid}`)),
    remove(ref(db, `friends/${uid}`)),
    remove(ref(db, `friendRequests/${uid}`)),
    remove(ref(db, `notifications/${uid}`)),
    remove(ref(db, `tradeOffers/${uid}`)),
    remove(ref(db, `tradeOffersSent/${uid}`)),
    remove(ref(db, `fcmTokens/${uid}`)), // (the push tokens of this account's devices)
    remove(ref(db, `presence/${uid}`)),
    remove(ref(db, `corrGames/${uid}`)),
    remove(ref(db, `purchases/${uid}`)), // (the purchases of coins: the server keeps its own ledger of the tokens counted)
  ].map(p => p.catch(() => {})))
}

// ── Purchases of coins (src/store.js buys, functions/purchases.js checks) ──
// A purchase is a record purchases/{uid}/{id} the app creates as 'new' with
// the token Google Play gave it; the Cloud Function writes the verdict on it
// ('granted' with `coins`, 'refused', 'pending', 'error'), and the app takes a
// granted purchase once by writing `claimed` (the rules let that through for
// a granted record only, and only once, so two devices cannot both take it).
export async function submitPurchase(uid, id, productId, token) {
  if (!db) throw new Error('offline')
  await set(ref(db, `purchases/${uid}/${id}`), { productId, token, status: 'new', at: Date.now() })
}
export function watchPurchase(uid, id, callback) {
  if (!db) return () => {}
  return onValue(ref(db, `purchases/${uid}/${id}`), snap => callback(snap.val()), () => callback(null))
}
export async function loadPurchases(uid) {
  if (!db) return {}
  const snap = await get(ref(db, `purchases/${uid}`))
  return snap.val() || {}
}
// True for the one caller that takes the purchase.
export async function claimPurchase(uid, id) {
  if (!db) return false
  const result = await runTransaction(ref(db, `purchases/${uid}/${id}/claimed`), current => (current === true ? undefined : true))
  return !!result.committed
}
export async function removePurchase(uid, id) {
  if (!db) return
  await remove(ref(db, `purchases/${uid}/${id}`))
}
export async function deleteCurrentAccount() {
  if (!auth?.currentUser) throw new Error('Non connecté')
  try { await deleteUser(auth.currentUser) }
  catch (e) { throw authError(e) }
}

// ─── Player data (decks & stats), keyed by uid ─────────────────
function toArray(v) {
  if (v == null) return []
  return Array.isArray(v) ? v : Object.values(v)
}

export async function loadCloudDecks(uid) {
  if (!db) return null
  const snap = await get(ref(db, `users/${uid}/decks`))
  if (!snap.exists()) return null
  return toArray(snap.val()).map(d => ({ ...d, cards: toArray(d.cards) }))
}
export async function saveCloudDecks(uid, decks) {
  if (!db) return
  await set(ref(db, `users/${uid}/decks`), decks)
}
export async function loadCloudCollection(uid) {
  if (!db) return null
  const snap = await get(ref(db, `users/${uid}/collection`))
  if (!snap.exists()) return null
  return toArray(snap.val())
}
// Read-only, friends-only (see database.rules.json's nested users/$uid/collection
// rule) — lets a trade proposer see what their friend actually owns before
// targeting specific cards to request.
export async function loadFriendCollection(friendUid) {
  if (!db) return []
  const snap = await get(ref(db, `users/${friendUid}/collection`)).catch(() => null)
  if (!snap?.exists()) return []
  return toArray(snap.val())
}
export async function saveCloudCollection(uid, cards) {
  if (!db) return
  await set(ref(db, `users/${uid}/collection`), cards)
}
export async function loadCloudLastBooster(uid) {
  if (!db) return null
  const snap = await get(ref(db, `users/${uid}/lastBoosterAt`))
  return snap.exists() ? snap.val() : null
}
export async function saveCloudLastBooster(uid, ts) {
  if (!db) return
  await set(ref(db, `users/${uid}/lastBoosterAt`), ts)
}

// ─── Tombstones — ids of sold/deleted decks or collection cards ────
export async function loadCloudDeletedIds(uid, field) {
  if (!db) return null
  const snap = await get(ref(db, `users/${uid}/${field}`))
  if (!snap.exists()) return null
  return toArray(snap.val())
}
export async function saveCloudDeletedIds(uid, field, ids) {
  if (!db) return
  await set(ref(db, `users/${uid}/${field}`), ids)
}

// ─── Economy — coins & owned cosmetic skins ────────────────────
export async function loadCloudEconomy(uid) {
  if (!db) return null
  const snap = await get(ref(db, `users/${uid}/economy`))
  if (!snap.exists()) return null
  const v = snap.val()
  return { coins: v.coins || 0, coinsUpdatedAt: v.coinsUpdatedAt || 0, ownedSkins: toArray(v.ownedSkins) }
}
export async function saveCloudEconomy(uid, economy) {
  if (!db) return
  await set(ref(db, `users/${uid}/economy`), economy)
}
// The daily streak, quests and chests (src/progress.js): one plain object,
// merged with this device's copy at login (mergeProgress), never validated
// here. RTDB drops empty lists and may hand a list back as an object:
// normalize() in progress.js puts that right.
export async function loadCloudProgress(uid) {
  if (!db) return null
  const snap = await get(ref(db, `users/${uid}/progress`))
  return snap.exists() ? snap.val() : null
}
export async function saveCloudProgress(uid, progress) {
  if (!db) return
  await set(ref(db, `users/${uid}/progress`), progress)
}
// The way the game writes its progress: merged with the copy the server
// holds (`merge(local, serverCopy)`, mergeProgress with the local copy as the
// one being written), in a transaction, so that a device that has not seen
// what another one did (the booster of the day opened, a quest claimed) cannot
// write over it. Returns what the server holds afterwards, which the device
// takes back.
export async function syncCloudProgress(uid, progress, merge) {
  if (!db) return null
  const result = await runTransaction(ref(db, `users/${uid}/progress`), current => merge(progress, current))
  return result.snapshot.exists() ? result.snapshot.val() : null
}
export function subscribeStats(uid, callback) {
  if (!db) { callback({ gamesPlayed: 0, wins: 0, losses: 0 }); return () => {} }
  const r = ref(db, `users/${uid}/stats`)
  return onValue(r, snap => callback(snap.exists() ? snap.val() : { gamesPlayed: 0, wins: 0, losses: 0 }))
}
export async function recordGameResult(uid, won) {
  if (!db) return
  // A transaction, not get() then set(): two results recorded close together
  // (the same account finishing matches on two devices, or a quit-as-forfeit
  // racing a normal game-over) both read the same counters and the second
  // write silently erased the first. Spreads `cur` so any field this function
  // doesn't know about survives too.
  await runTransaction(ref(db, `users/${uid}/stats`), current => {
    const cur = current || {}
    return {
      ...cur,
      gamesPlayed: (cur.gamesPlayed || 0) + 1,
      wins: (cur.wins || 0) + (won ? 1 : 0),
      losses: (cur.losses || 0) + (won ? 0 : 1),
      updatedAt: Date.now(),
    }
  })
}

export const GEN_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'

export function genRoomCode() {
  return Array.from({ length: 6 }, () => GEN_CHARS[Math.floor(Math.random() * GEN_CHARS.length)]).join('')
}

function serializeBoard(board) {
  return board.map(row => row.map(cell => cell ?? '__null__'))
}

function deserializeBoard(board) {
  if (!board) return Array(5).fill(null).map(() => Array(5).fill(null))
  const rows = Array.isArray(board) ? board : Object.values(board)
  return rows.map(row => {
    const cells = Array.isArray(row) ? row : Object.values(row)
    return cells.map(c => c === '__null__' ? null : c)
  })
}

function serializeState(state) {
  return { ...state, board: serializeBoard(state.board) }
}

function deserializePlayers(players) {
  const result = { 1: { hand: [] }, 2: { hand: [] } }
  if (!players) return result
  for (const id of Object.keys(players)) {
    const p = players[id] || {}
    result[id] = { ...p, hand: Array.isArray(p.hand) ? p.hand : Object.values(p.hand ?? {}) }
  }
  return result
}

// Mirrors deserializePlayers: RTDB prunes a node entirely once every child under
// it serializes to an empty array/object (e.g. once both players have used all
// their power cards, powerCardHand:{1:[],2:[]} vanishes on the wire), so this
// can't just spread `raw` and trust `powerCardHand` survived — it can come back
// as undefined even though newGame() always sets it locally.
// (a hand written by the other player: only the kinds the game knows are
// kept, and no more than a hand can hold, since a kind it does not know
// cannot be drawn)
const POWER_KINDS = ['block', 'switch', 'push', 'buff', 'recall', 'breach', 'oath', 'relief'], POWER_HAND_MAX = 8
function deserializePowerCardHand(powerCardHand) {
  const result = { 1: [], 2: [] }
  if (!powerCardHand) return result
  for (const id of ['1', '2']) {
    const h = powerCardHand[id]
    result[id] = (Array.isArray(h) ? h : Object.values(h ?? {})).filter(t => POWER_KINDS.includes(t)).slice(0, POWER_HAND_MAX)
  }
  return result
}

function deserializeState(raw) {
  if (!raw) return null
  return { ...raw, board: deserializeBoard(raw.board), players: deserializePlayers(raw.players), powerCardHand: deserializePowerCardHand(raw.powerCardHand) }
}

// hostUid/guestUid (+ pseudo) are optional (anonymous online play is still
// allowed) — when present they let match-end notifications and friend
// challenges identify who actually played, without changing anything for
// logged-out participants.
export async function createRoom(code, state, hostUid, hostPseudo) {
  if (!db) throw new Error('Firebase not configured')
  await set(ref(db, `rooms/${code}`), {
    state: serializeState(state),
    player2Joined: false,
    createdAt: Date.now(),
    ...(hostUid ? { hostUid, hostPseudo: hostPseudo || null } : {}),
  })
}

// Returns { state, hostUid, hostPseudo } (not just the game state) so the
// joiner immediately knows who they're playing, without a second round-trip.
// guestHand (pre-built by the caller from the guest's own chosen deck, since
// deck-to-hand conversion is game logic that lives in App.jsx, not here)
// overrides player 2's hand — the host's createRoom() always seeds it with a
// random deck because the host has no way to know the guest's deck ahead of
// time, so this is the guest's one chance to swap in the deck they actually
// picked before the game state is considered final. guestPowers is the same
// for the action cards of that deck (deckPowers in App.jsx).
export async function joinRoom(code, guestUid, guestPseudo, guestHand, guestPowers) {
  if (!db) throw new Error('Firebase not configured')
  const snap = await get(ref(db, `rooms/${code}`))
  if (!snap.exists()) return null
  const data = snap.val()
  const state = deserializeState(data.state)
  if (guestHand && state) state.players[2] = { ...state.players[2], hand: guestHand }
  if (guestPowers && state) state.powerCardHand = { ...state.powerCardHand, 2: [...guestPowers] }
  const updates = { player2Joined: true, ...(guestUid ? { guestUid, guestPseudo: guestPseudo || null } : {}) }
  if ((guestHand || guestPowers) && state) updates.state = serializeState(state)
  await update(ref(db, `rooms/${code}`), updates)
  return { state, hostUid: data.hostUid || null, hostPseudo: data.hostPseudo || null }
}

export async function pushState(code, state) {
  if (!db) return
  await set(ref(db, `rooms/${code}/state`), serializeState(state))
}

// Ends the match of a room with `verdict` (fields laid over its state) if the
// state the server holds is still the one this player saw (`unchanged`) and
// has no winner yet: the idle clock of App, where the player who waited
// claims the match. A transaction, so that an action of the other player that
// had not reached this device yet is never written over. True when the
// verdict was written.
export async function settleRoom(code, unchanged, verdict) {
  if (!db) return false
  const res = await runTransaction(ref(db, `rooms/${code}/state`), current => {
    // (nothing in the local copy yet: handed back as it is, the server then says what it holds)
    if (current === null || current === undefined) return null
    const state = deserializeState(current)
    if (!state || state.winner || !unchanged(state)) return undefined
    return serializeState({ ...state, ...verdict })
  })
  return !!res.committed && !!res.snapshot.val()?.winner
}

// `onGone`: the room is not there (it never was, or it has just been taken down).
export function subscribeRoom(code, callback, onError, onGone) {
  if (!db) return () => {}
  const r = ref(db, `rooms/${code}`)
  const unsub = onValue(r, snap => {
    if (snap.exists()) {
      const data = snap.val()
      callback({ ...data, state: data.state ? deserializeState(data.state) : null })
    } else if (onGone) onGone()
  }, onError)
  return unsub
}
// The room once, as subscribeRoom hands it over, or null.
export async function getRoom(code) {
  if (!db) return null
  const snap = await get(ref(db, `rooms/${code}`))
  if (!snap.exists()) return null
  const data = snap.val()
  return { ...data, state: data.state ? deserializeState(data.state) : null }
}

// ─── What a room carries besides the match ──────────────────────
// Three things the two players tell each other without touching the game
// state: a quick message (`emotes/{seat} = {id, at}`), the wish to play again
// once the match is over (`rematch/{seat} = {hand, at}`, the hand that player
// would start the next match with), and the number of the match being played
// in this room (`round`, raised by the host when a rematch starts, which is
// what tells both screens to start over). Each is an update of the room
// itself, never a write under it: the rule of a room then checks the whole
// room, so that nothing is written in a room that is gone.
export async function sendEmote(code, seat, id) {
  if (!db) return
  await update(ref(db, `rooms/${code}`), { [`emotes/${seat}`]: { id, at: Date.now() } })
}
export async function askRematch(code, seat, hand) {
  if (!db) throw new Error('Firebase not configured')
  await update(ref(db, `rooms/${code}`), { [`rematch/${seat}`]: { hand, at: Date.now() } })
}
export async function startRematch(code, state, round) {
  if (!db) throw new Error('Firebase not configured')
  await update(ref(db, `rooms/${code}`), { state: serializeState(state), rematch: null, emotes: null, round })
}

// ─── Matches by correspondence ──────────────────────────────────
// A match between two friends that neither has to sit through: a room like
// any other (`corr: true`, and the friend it is meant for in `inviteUid`),
// that stays open for days, each one playing a turn when they can. What makes
// it findable again is an entry in each player's own list,
// `corrGames/{uid}/{code} = {withUid, withPseudo, at, host}`: written for both
// by the one who starts the match (the rules let a friend add an entry to a
// player's list, never change one), removed by its owner alone. Whose turn it
// is, and whether the match is over, is read in the room itself.
export async function createCorrGame(code, state, host, friend) {
  if (!db) throw new Error('Firebase not configured')
  const at = Date.now()
  await set(ref(db, `rooms/${code}`), {
    state: serializeState(state), player2Joined: false, createdAt: at,
    hostUid: host.uid, hostPseudo: host.displayName || null,
    corr: true, inviteUid: friend.uid, invitePseudo: friend.pseudo || null,
  })
  await update(ref(db), {
    [`corrGames/${host.uid}/${code}`]: { withUid: friend.uid, withPseudo: friend.pseudo || null, at, host: true },
    [`corrGames/${friend.uid}/${code}`]: { withUid: host.uid, withPseudo: host.displayName || null, at, host: false },
  })
}
export function subscribeCorrGames(uid, callback) {
  if (!db) { callback([]); return () => {} }
  return onValue(ref(db, `corrGames/${uid}`), snap => {
    const v = snap.val() || {}
    callback(Object.entries(v).map(([code, g]) => ({ code, ...g })).sort((a, b) => (b.at || 0) - (a.at || 0)))
  }, () => callback([]))
}
export async function removeCorrGame(uid, code) {
  if (!db) return
  await remove(ref(db, `corrGames/${uid}/${code}`))
}
// A player has seen how the match ended: once both have, the room goes.
export async function markCorrSeen(code, seat) {
  if (!db) return
  const r = ref(db, `rooms/${code}`)
  const snap = await get(r)
  if (!snap.exists()) return
  const other = seat === 1 ? 2 : 1
  // (a match the other player never joined has nobody else to show it to)
  if (snap.val().seen?.[other] || !snap.val().player2Joined) await remove(r)
  else await update(r, { [`seen/${seat}`]: true })
}

export async function removeRoom(code) {
  if (!db) return
  await remove(ref(db, `rooms/${code}`))
}

// A challenge between friends is a room whose code was sent in a notification.
// The friend who does not want it says so in the room itself (`declined`),
// which the host is already listening to (subscribeRoom hands the flag over
// with the rest): the mailbox takes no new kind of notification, and the
// rules of the database stay as they are (an update keeps the fields the room
// rule asks for, and a room that is gone is not created again by it: the
// update is skipped when there is nothing left to answer).
export async function declineChallenge(code) {
  if (!db) return
  const r = ref(db, `rooms/${code}`)
  const snap = await get(r)
  if (!snap.exists() || snap.val().player2Joined) return
  await update(r, { declined: true })
}
// Is that challenge still open? `callback` gets true while the room waits for
// its second player, false once it is gone, joined or declined, and `undefined`
// when there is no database to ask (the caller then goes by the age of the
// notification alone).
export function watchChallenge(code, callback) {
  if (!db) { callback(undefined); return () => {} }
  return onValue(ref(db, `rooms/${code}`), snap => {
    const v = snap.val()
    callback(!!v && !v.player2Joined && !v.declined)
  }, () => callback(false))
}

// ─── Matchmaking — single-slot queue + per-player mailbox ──────
// One shared "waiting" slot: the first player to arrive claims it and
// waits; the next player to arrive finds it occupied, clears it (atomic
// transaction — Realtime Database has no server functions here) and
// becomes the room host, notifying the original waiter via their mailbox.
const MM_WAITING_PATH = 'matchmaking/waiting'
const mmResultPath = id => `matchmaking/results/${id}`
// A player waits a few seconds at most (the bot then takes the seat, see
// AI_FALLBACK_DELAY_MS in OnlineLobbyScreen), so a slot older than this was
// left by somebody who is gone (an app closed while its connection lingered):
// the next arrival takes it over instead of becoming the host of nobody. The
// window is wide because `ts` is the clock of another phone.
const MM_STALE_MS = 60000

export async function joinMatchmaking(myId, attempt = 0) {
  if (!db) throw new Error('Firebase not configured')
  const waitingRef = ref(db, MM_WAITING_PATH)
  let opponentId = null
  const result = await runTransaction(waitingRef, current => {
    opponentId = null // (the function may run more than once)
    if (!current || !current.id || Date.now() - (current.ts || 0) > MM_STALE_MS) return { id: myId, ts: Date.now() }
    if (current.id === myId) return current
    opponentId = current.id
    return null
  })
  if (opponentId) return { role: 'host', opponentId }
  if (result.committed && result.snapshot.val()?.id === myId) {
    onDisconnect(waitingRef).remove()
    return { role: 'waiting' }
  }
  if (attempt >= 3) return { role: 'waiting' }
  return joinMatchmaking(myId, attempt + 1)
}

export async function leaveMatchmaking(myId) {
  if (!db) return
  const waitingRef = ref(db, MM_WAITING_PATH)
  onDisconnect(waitingRef).cancel()
  await runTransaction(waitingRef, current => (current && current.id === myId ? null : current))
}

// The wait is over for a player who was found: what the server was asked to
// do if their connection dropped (remove the slot) no longer holds. Left in
// place, it removed the slot of whoever was waiting when that player later
// closed the game.
export function forgetMatchmaking() {
  if (!db) return
  onDisconnect(ref(db, MM_WAITING_PATH)).cancel().catch(() => {})
}

export async function publishMatchResult(opponentId, code) {
  if (!db) return
  await set(ref(db, mmResultPath(opponentId)), { code, at: Date.now() })
}

export function subscribeMatchResult(myId, callback) {
  if (!db) return () => {}
  return onValue(ref(db, mmResultPath(myId)), snap => { if (snap.exists()) callback(snap.val()) })
}

export async function clearMatchResult(myId) {
  if (!db) return
  await remove(ref(db, mmResultPath(myId)))
}

// ─── Usernames — case-insensitive uniqueness index ─────────────
// `usernames/{normalized}: uid` is the source of truth for "is this pseudo
// taken", since Firebase Auth's displayName has no uniqueness constraint and
// can't be queried by value. `users/{uid}/pseudo` mirrors the *display* form
// (original casing) so other players can show it — Auth profiles of OTHER
// users are never readable client-side, only your own.
export function normalizePseudo(pseudo) {
  return (pseudo || '').trim().toLowerCase()
}
// Pseudos are restricted to plain ASCII letters/digits — no spaces, accents
// or symbols — both so they stay trivial to type/search for friend requests
// and so they can never collide with RTDB's reserved key characters
// (. # $ [ ] / and control chars), which a blacklist would have to keep
// re-deriving anyway.
export const PSEUDO_MAX_LEN = 12
const PSEUDO_ALLOWED_CHARS = /^[A-Za-z0-9]*$/
// Strips anything not allowed and truncates — used to live-filter pseudo
// input fields as the user types, not just reject on submit.
export function sanitizePseudoInput(s) {
  return (s || '').replace(/[^A-Za-z0-9]/g, '').slice(0, PSEUDO_MAX_LEN)
}

// Claims `pseudo` for `uid`, atomically releasing whatever pseudo `uid` held
// before. Fails if the normalized name is already claimed by a different uid.
export async function claimUsername(uid, pseudo) {
  if (!db) throw new Error('Firebase not configured')
  const trimmed = (pseudo || '').trim()
  if (trimmed.length < 2 || trimmed.length > PSEUDO_MAX_LEN) throw new Error(`Le pseudo doit contenir entre 2 et ${PSEUDO_MAX_LEN} caractères.`)
  if (!PSEUDO_ALLOWED_CHARS.test(trimmed)) throw new Error('Le pseudo ne peut contenir que des lettres et des chiffres, sans espace ni accent.')
  const normalized = normalizePseudo(trimmed)
  if (!normalized) throw new Error('Pseudo invalide.')
  const slotRef = ref(db, `usernames/${normalized}`)
  const result = await runTransaction(slotRef, current => {
    if (current && current !== uid) return // abort — taken by someone else
    return uid
  })
  if (!result.committed) throw new Error('Ce pseudo est déjà pris.')
  const prevSnap = await get(ref(db, `users/${uid}/pseudoNormalized`))
  const prevNormalized = prevSnap.exists() ? prevSnap.val() : null
  if (prevNormalized && prevNormalized !== normalized) {
    // Best-effort release of the old slot — only if it's still ours (guards
    // against a rare race with a concurrent rename on another device).
    await runTransaction(ref(db, `usernames/${prevNormalized}`), current => (current === uid ? null : current))
  }
  await set(ref(db, `users/${uid}/pseudo`), trimmed)
  await set(ref(db, `users/${uid}/pseudoNormalized`), normalized)
  return trimmed
}

export async function getUidByPseudo(pseudo) {
  if (!db) return null
  const snap = await get(ref(db, `usernames/${normalizePseudo(pseudo)}`))
  return snap.exists() ? snap.val() : null
}

// ─── Friends ─────────────────────────────────────────────────────
// `friends/{uid}/{friendUid}: {pseudo, since}` — bidirectional, one entry
// written to each side when a request is accepted. The friend's pseudo is
// denormalized here (can't read another user's live profile on demand) —
// it can go stale if they rename, which is an acceptable tradeoff for
// avoiding a lookup per friend on every render.
// `friendRequests/{uid}/{fromUid}: {fromPseudo, at}` — pending incoming
// requests mailbox, same one-user-writes-into-another's-path pattern
// already used by the matchmaking mailbox above.
export async function sendFriendRequest(fromUid, fromPseudo, toPseudo) {
  if (!db) throw new Error('Firebase not configured')
  const toUid = await getUidByPseudo(toPseudo)
  if (!toUid) throw new Error('Aucun joueur avec ce pseudo.')
  if (toUid === fromUid) throw new Error('Vous ne pouvez pas vous ajouter vous-même.')
  const [alreadyFriends, alreadyRequested] = await Promise.all([
    get(ref(db, `friends/${fromUid}/${toUid}`)),
    get(ref(db, `friendRequests/${toUid}/${fromUid}`)),
  ])
  if (alreadyFriends.exists()) throw new Error('Déjà dans vos amis.')
  if (alreadyRequested.exists()) throw new Error('Demande déjà envoyée.')
  await set(ref(db, `friendRequests/${toUid}/${fromUid}`), { fromPseudo, at: Date.now() })
  await pushNotification(toUid, { type: 'friend_request', fromUid, fromPseudo })
  return toUid
}

export async function respondFriendRequest(myUid, myPseudo, fromUid, fromPseudo, accept) {
  if (!db) return
  if (!accept) { await remove(ref(db, `friendRequests/${myUid}/${fromUid}`)); return }
  // One update for the two entries and the request: the rules only let a
  // friends entry be created by the player who holds a request from the
  // other one, and they judge every path of an update against the database
  // as it was before it. Removing the request first, as this used to do,
  // would leave nothing to prove the friendship was asked for.
  const now = Date.now()
  await update(ref(db), {
    [`friends/${myUid}/${fromUid}`]: { pseudo: fromPseudo, since: now },
    [`friends/${fromUid}/${myUid}`]: { pseudo: myPseudo, since: now },
    [`friendRequests/${myUid}/${fromUid}`]: null,
  })
  await pushNotification(fromUid, { type: 'friend_accept', byUid: myUid, byPseudo: myPseudo })
}

// A request can be taken back by the one who sent it, as long as it waits
// (the rules let the sender write and read their own entry of the mailbox).
export async function cancelFriendRequest(fromUid, toUid) {
  if (!db) return
  await remove(ref(db, `friendRequests/${toUid}/${fromUid}`))
}
// Does a request sent to `toUid` still wait for an answer? (null: no database)
export async function friendRequestWaiting(fromUid, toUid) {
  if (!db) return null
  return (await get(ref(db, `friendRequests/${toUid}/${fromUid}`))).exists()
}
// ─── Presence ───────────────────────────────────────────────────
// Whether a player has the app open, for their friends to see: one entry,
// `presence/{uid} = {online, at}`, written by the player alone and read by
// their friends (database.rules.json). "Open" means connected to the database
// AND in front of the player: the entry goes offline when the app is sent to
// the background (setPresenceVisible, called from the app's own background
// handling, since a native WebView does not report it reliably by itself) and,
// through the server's onDisconnect, when the connection drops with no chance
// to say so (the app killed, the network lost). `at` is the server's clock:
// when the player was last seen, once they are offline.
// One more for a step of the funnel of the new players (kpi.js, which says what
// is counted and why): an anonymous counter, written with or without an
// account, that the rules only let grow by one. Refused and swallowed while
// the `kpi` rule of database.rules.json is not published.
export function bumpKpi(platform, day, step) {
  if (!db) return Promise.resolve()
  return set(ref(db, `kpi/${platform}/${day}/${step}`), increment(1)).catch(() => {})
}

// Without the rule published every write here is refused and swallowed: the
// friends then simply show no status.
let presence = null // { uid, stop }
let presenceVisible = typeof document === 'undefined' || document.visibilityState !== 'hidden'
export function startPresence(uid) {
  if (!db || !uid || presence?.uid === uid) return
  endPresence()
  const me = ref(db, `presence/${uid}`)
  const say = () => set(me, { online: presenceVisible, at: serverTimestamp() }).catch(() => {})
  // (again at every reconnection: the server forgets an onDisconnect once it has run)
  const unsub = onValue(ref(db, '.info/connected'), snap => {
    if (snap.val() !== true) return
    onDisconnect(me).set({ online: false, at: serverTimestamp() }).then(say).catch(() => {})
  })
  presence = {
    uid, say,
    stop() {
      unsub()
      onDisconnect(me).cancel().catch(() => {})
      return set(me, { online: false, at: serverTimestamp() }).catch(() => {})
    },
  }
}
export function endPresence() {
  const p = presence
  presence = null
  return p ? p.stop() : Promise.resolve()
}
export function setPresenceVisible(visible) {
  if (presenceVisible === visible) return
  presenceVisible = visible
  presence?.say()
}
// `callback` gets {online, at} or null (never seen, no database, or not a friend).
export function subscribePresence(uid, callback) {
  if (!db) { callback(null); return () => {} }
  return onValue(ref(db, `presence/${uid}`), snap => callback(snap.val()), () => callback(null))
}

// The end of a friendship takes both entries away, like its beginning wrote
// both (either side of a pair may write them).
export async function removeFriend(myUid, friendUid) {
  if (!db) return
  await Promise.all([
    remove(ref(db, `friends/${myUid}/${friendUid}`)),
    remove(ref(db, `friends/${friendUid}/${myUid}`)),
    // (a request left between the two, whoever sent it, goes with the
    // friendship: it is what the rules let a friendship be written from)
    remove(ref(db, `friendRequests/${friendUid}/${myUid}`)).catch(() => {}),
    remove(ref(db, `friendRequests/${myUid}/${friendUid}`)).catch(() => {}),
  ])
}

export function subscribeFriends(uid, callback) {
  if (!db) { callback([]); return () => {} }
  return onValue(ref(db, `friends/${uid}`), snap => {
    const v = snap.val() || {}
    callback(Object.entries(v).map(([friendUid, f]) => ({ uid: friendUid, pseudo: f.pseudo, since: f.since })))
  })
}

export function subscribeFriendRequests(uid, callback) {
  if (!db) { callback([]); return () => {} }
  return onValue(ref(db, `friendRequests/${uid}`), snap => {
    const v = snap.val() || {}
    callback(Object.entries(v).map(([fromUid, r]) => ({ fromUid, fromPseudo: r.fromPseudo, at: r.at })))
  })
}

// ─── Notifications ───────────────────────────────────────────────
// `notifications/{uid}/{pushId}: {type, at, read, ...payload}`. Types:
// 'friend_request', 'friend_accept', 'challenge', 'match_result'. Capped to
// the most recent 50 per user on write — RTDB has no server-side cron here,
// so pruning has to happen opportunistically from a client that's already
// writing to the list.
const NOTIFICATIONS_CAP = 50

export async function pushNotification(uid, payload) {
  if (!db) return
  await push(ref(db, `notifications/${uid}`), { ...payload, at: Date.now(), read: false })
}

// Pruning down to NOTIFICATIONS_CAP happens here, driven by the mailbox
// owner's own listener, rather than inside pushNotification(). A challenge/
// friend-request/friend-accept notification is written by the *other*
// player into this uid's mailbox, and the rules only grant read access to
// the owner — pushNotification() previously did a get()+prune right after
// its push(), which threw PERMISSION_DENIED for every sender that wasn't
// the mailbox owner (the "permission denied on défier un ami" bug). Only
// ever pruning from the owner's own subscription keeps every prune read+write
// within rules the owner already satisfies.
export function subscribeNotifications(uid, callback) {
  if (!db) { callback([]); return () => {} }
  const listRef = query(ref(db, `notifications/${uid}`), orderByChild('at'), limitToLast(NOTIFICATIONS_CAP + 1))
  return onValue(listRef, snap => {
    const v = snap.val() || {}
    const entries = Object.entries(v)
    if (entries.length > NOTIFICATIONS_CAP) {
      const oldestId = entries.sort((a, b) => (a[1].at || 0) - (b[1].at || 0))[0][0]
      remove(ref(db, `notifications/${uid}/${oldestId}`)).catch(() => {})
    }
    const list = entries.map(([id, n]) => ({ id, ...n })).sort((a, b) => (b.at || 0) - (a.at || 0)).slice(0, NOTIFICATIONS_CAP)
    callback(list)
  })
}

export async function markNotificationRead(uid, notifId) {
  if (!db) return
  await update(ref(db, `notifications/${uid}/${notifId}`), { read: true })
}

export async function removeNotification(uid, notifId) {
  if (!db) return
  await remove(ref(db, `notifications/${uid}/${notifId}`))
}

export async function markAllNotificationsRead(uid, ids) {
  if (!db || !ids?.length) return
  const updates = {}
  ids.forEach(id => { updates[`notifications/${uid}/${id}/read`] = true })
  await update(ref(db), updates)
}

// ─── Trading ───────────────────────────────────────────────────
// `tradeOffers/{toUid}/{tradeId}` — mailbox at the recipient, same shape of
// idea as friendRequests/notifications above. `offer*` is what the sender
// gives, `request*` is what they want back (cards and/or coins on either
// side). The actual card/coin transfer on acceptance is NOT done here — see
// the resolveTrade Cloud Function (functions/index.js), which re-validates
// both sides still hold what the offer references and moves everything
// server-side via the Admin SDK in one atomic multi-path update. These
// functions only ever write the offer record itself.
export async function sendTradeOffer(fromUid, fromPseudo, toUid, toPseudo, offerCardIds, offerCoins, requestCardIds, requestCoins) {
  if (!db) throw new Error('Firebase not configured')
  const tradeRef = push(ref(db, `tradeOffers/${toUid}`))
  const tradeId = tradeRef.key
  const createdAt = Date.now()
  await set(tradeRef, {
    fromUid, fromPseudo,
    offerCardIds: offerCardIds || [], offerCoins: offerCoins || 0,
    requestCardIds: requestCardIds || [], requestCoins: requestCoins || 0,
    status: 'pending', createdAt,
  })
  // Sender-owned mirror so they can list/cancel their own outgoing offers —
  // tradeOffers above lives at the recipient's uid, unreadable as a list by
  // the sender (only a single known tradeId, via the nested read rule).
  await set(ref(db, `tradeOffersSent/${fromUid}/${tradeId}`), { toUid, toPseudo, status: 'pending', createdAt })
  await pushNotification(toUid, { type: 'trade_offer', fromUid, fromPseudo, tradeId })
  return tradeId
}

// The terms of an offer: who proposes, the cards and the coins each way.
const tradeIds = v => (Array.isArray(v) ? v : v && typeof v === 'object' ? Object.values(v) : []).map(String)
export function sameTradeTerms(a, b) {
  return !!a && !!b && a.fromUid === b.fromUid
    && (a.offerCoins || 0) === (b.offerCoins || 0) && (a.requestCoins || 0) === (b.requestCoins || 0)
    && JSON.stringify(tradeIds(a.offerCardIds)) === JSON.stringify(tradeIds(b.offerCardIds))
    && JSON.stringify(tradeIds(a.requestCardIds)) === JSON.stringify(tradeIds(b.requestCardIds))
}

// `seen`: the offer as the player read it. An offer is accepted as it was
// read or not at all: its sender may delete it and write another one under
// the same id, and an acceptance by id alone would then agree to terms nobody
// was shown. The transaction compares with what the server holds at the
// moment it writes; it throws (code 'TRADE_CHANGED') when the offer is no
// longer the one that was read.
export async function respondTradeOffer(toUid, tradeId, accept, seen) {
  if (!db) return
  const at = ref(db, `tradeOffers/${toUid}/${tradeId}`)
  if (!accept) { await update(at, { status: 'declined' }); return }
  const changed = () => Object.assign(new Error('trade changed'), { code: 'TRADE_CHANGED' })
  let result
  try {
    result = await runTransaction(at, cur => {
      // (nothing known of the node yet: the server's value is fetched and
      // this runs again on it)
      if (cur === null) return null
      if (cur.status !== 'pending' || (seen && !sameTradeTerms(cur, seen))) return undefined
      return { ...cur, status: 'accepted' }
    }, { applyLocally: false })
  } catch (e) {
    // (refused by the rules: the offer is gone, or no longer pending)
    if (e && e.code === 'PERMISSION_DENIED') throw changed()
    throw e
  }
  if (!result.committed || result.snapshot.val()?.status !== 'accepted') throw changed()
}

// Sender-only, and only while still pending (enforced by rules on the
// tradeOffers side) — withdraws an offer that hasn't been answered yet.
export async function cancelTradeOffer(fromUid, toUid, tradeId) {
  if (!db) return
  await Promise.all([
    remove(ref(db, `tradeOffers/${toUid}/${tradeId}`)),
    remove(ref(db, `tradeOffersSent/${fromUid}/${tradeId}`)),
  ].map(p => p.catch(() => {})))
}

// Manual history cleanup — each side only ever removes its own copy of an
// already-resolved offer (never 'pending'; that's what cancelTradeOffer is
// for, which also refunds/notifies the other side). No cross-side deletion:
// the recipient clearing their view of a completed trade doesn't touch the
// sender's tradeOffersSent mirror and vice versa, same as the 24h auto-prune.
export async function deleteTradeOfferHistory(uid, tradeId) {
  if (!db) return
  await remove(ref(db, `tradeOffers/${uid}/${tradeId}`))
}
export async function deleteTradeOfferSentHistory(uid, tradeId) {
  if (!db) return
  await remove(ref(db, `tradeOffersSent/${uid}/${tradeId}`))
}

// Resolved trades (anything past 'pending') are pruned a day after they
// resolved — same reasoning/pattern as subscribeNotifications' cap-based
// pruning below: RTDB has no server-side cron here, so each side's own
// subscription opportunistically deletes its own old entries once it
// happens to see them. A still-pending offer is never touched regardless of
// age, only ones that have actually resolved one way or another.
const TRADE_HISTORY_MAX_AGE_MS = 24 * 60 * 60 * 1000
function pruneOldTrades(db, basePath, uid, list) {
  const now = Date.now()
  list.forEach(t => {
    if (t.status === 'pending') return
    if (now - (t.resolvedAt || t.createdAt || 0) > TRADE_HISTORY_MAX_AGE_MS) {
      remove(ref(db, `${basePath}/${uid}/${t.id}`)).catch(() => {})
    }
  })
}

export function subscribeTradeOffers(uid, callback) {
  if (!db) { callback([]); return () => {} }
  return onValue(ref(db, `tradeOffers/${uid}`), snap => {
    const v = snap.val() || {}
    const list = Object.entries(v).map(([id, t]) => ({ id, ...t })).sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0))
    pruneOldTrades(db, 'tradeOffers', uid, list)
    callback(list)
  })
}

export function subscribeTradeOffersSent(uid, callback) {
  if (!db) { callback([]); return () => {} }
  return onValue(ref(db, `tradeOffersSent/${uid}`), snap => {
    const v = snap.val() || {}
    const list = Object.entries(v).map(([id, t]) => ({ id, ...t })).sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0))
    pruneOldTrades(db, 'tradeOffersSent', uid, list)
    callback(list)
  })
}

// tradeOffersSent/{fromUid}/{tradeId} only mirrors toUid/toPseudo/status —
// the actual cards/coins live at tradeOffers/{toUid}/{tradeId}, the
// recipient's own uid path. The sender can still read that single entry
// (see database.rules.json's nested read rule: auth.uid === data.fromUid),
// which is what lets the proposer review the offer they sent.
export async function getTradeOffer(toUid, tradeId) {
  if (!db) return null
  const snap = await get(ref(db, `tradeOffers/${toUid}/${tradeId}`))
  return snap.exists() ? { id: tradeId, ...snap.val() } : null
}

// ─── Push notification device tokens ──────────────────────────────
// `fcmTokens/{uid}/{token}: true` — a user can have several tokens (one per
// device). A Cloud Function trigger on `notifications/{uid}` reads this map
// to fan out an FCM push alongside the in-app mailbox write; see functions/index.js.
export async function registerPushToken(uid, token) {
  if (!db || !uid || !token) return
  await set(ref(db, `fcmTokens/${uid}/${token}`), true)
}

export async function removePushToken(uid, token) {
  if (!db || !uid || !token) return
  await remove(ref(db, `fcmTokens/${uid}/${token}`))
}
