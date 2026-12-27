// Native push notifications (Android/iOS via Capacitor), wired into the same
// notification events already pushed to the RTDB mailbox (see firebase.js's
// pushNotification/subscribeNotifications and functions/index.js, which is
// what actually sends the FCM message once a mailbox entry is written).
// Every export here is a no-op on the web/PWA build — Capacitor.isNativePlatform()
// is false there, so browser users keep the existing in-app bell unchanged.
import { Capacitor } from '@capacitor/core'
import { PushNotifications } from '@capacitor/push-notifications'
import { FCM } from '@capacitor-community/fcm'
import { registerPushToken, removePushToken } from './firebase.js'

// Android files a push in a notification channel, and the one a push falls in
// when it names none (Firebase's "Miscellaneous") makes no sound and does not
// show over the screen: a challenge, which a friend is waiting on, went
// unnoticed there. The challenges get this channel of their own, of the
// highest importance (functions/index.js names it in the push it sends, and
// the local notification of a challenge received with the app open does too).
// Created at every start: creating a channel that exists changes nothing, and
// the player's own settings for it are kept by the system.
export const CHALLENGE_CHANNEL = 'challenges'
function createChannels() {
  if (Capacitor.getPlatform() !== 'android') return
  PushNotifications.createChannel({
    id: CHALLENGE_CHANNEL, name: 'Défis', description: "Un ami vous défie en duel",
    importance: 5, visibility: 1, vibration: true,
  }).catch(() => {})
}

let listenersAttached = false
let currentToken = null
let onChallengeTapCb = null
// (a match by correspondence: its invitation, or the turn handed over)
let onCorrTapCb = null
// The account the device token belongs to right now. The native listeners
// below are attached once for the whole app session, so the 'registration'
// one must read the uid from here: closing over initPush's own argument, it
// kept registering the token under whichever account logged in FIRST, and a
// second account on the same device never received its pushes (while the
// first one kept getting them).
let currentUid = null

export async function initPush(uid, { onChallengeTap, onCorrTap } = {}) {
  if (!Capacitor.isNativePlatform() || !uid) return
  onChallengeTapCb = onChallengeTap || null
  onCorrTapCb = onCorrTap || null
  currentUid = uid
  createChannels()

  if (!listenersAttached) {
    listenersAttached = true
    PushNotifications.addListener('registration', async () => {
      // The native 'registration' event's own token is the raw APNs token on
      // iOS, not usable with admin.messaging() — FCM.getToken() normalizes
      // both platforms to a real FCM registration token.
      try {
        const { token } = await FCM.getToken()
        currentToken = token
        if (currentUid) await registerPushToken(currentUid, token)
      } catch (e) { console.warn('FCM getToken failed:', e.message) }
    })
    PushNotifications.addListener('registrationError', err => {
      console.warn('Push registration error:', err.error)
    })
    PushNotifications.addListener('pushNotificationActionPerformed', action => {
      const data = action.notification?.data
      if (data?.type === 'challenge' && data.code && onChallengeTapCb) onChallengeTapCb(data.code)
      else if ((data?.type === 'corr_invite' || data?.type === 'corr_turn') && onCorrTapCb) onCorrTapCb()
    })
  }

  const perm = await PushNotifications.requestPermissions()
  if (perm.receive !== 'granted') return
  await PushNotifications.register()
}

// Called before logout — after signOut() the RTDB rules would reject the
// write, so the token has to be removed while the user is still authenticated.
export async function teardownPush(uid) {
  if (uid === currentUid) currentUid = null
  if (!Capacitor.isNativePlatform() || !currentToken || !uid) return
  await removePushToken(uid, currentToken).catch(() => {})
  currentToken = null
}
