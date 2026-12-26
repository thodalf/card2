// Reminders: the two local notifications that bring a player back to the
// daily booster. Planned on the phone itself (no server), at the moment the
// booster of the day is opened:
//   - "your booster is ready", when the 24 hours of the cooldown are over;
//   - "your streak ends soon", a few hours before a streak of two days or more
//     would be lost (see STREAK_GRACE_MS in progress.js).
// Native app only (@capacitor/local-notifications); a no-op in a browser. The
// permission is the one App.jsx asks for at login: nothing is planned without
// it, and nothing asks for it from here. A reminder of a friend's challenge is
// another matter: it has to come from a server (the push of functions/index.js).
import { Capacitor } from '@capacitor/core'
import { LocalNotifications } from '@capacitor/local-notifications'
import { t } from './i18n.js'

const PREF_KEY = 'tacticalcards_reminders'
const native = Capacitor.isNativePlatform()
// Fixed ids: planning a reminder again replaces the one already waiting.
const ID_BOOSTER = 910001, ID_STREAK = 910002
const STREAK_WARNING_MS = 5 * 60 * 60 * 1000

let enabled = true
try { enabled = localStorage.getItem(PREF_KEY) !== '0' } catch (e) { /* storage refused: keep the default */ }
export const remindersAvailable = () => native
export const remindersEnabled = () => enabled
export function setRemindersEnabled(on) {
  enabled = !!on
  try { localStorage.setItem(PREF_KEY, enabled ? '1' : '0') } catch (e) { /* not persisted, still applied */ }
  if (!enabled) cancelReminders()
}
export function cancelReminders() {
  if (!native) return
  LocalNotifications.cancel({ notifications: [{ id: ID_BOOSTER }, { id: ID_STREAK }] }).catch(() => {})
}

// Nobody wants a game to wake them: a time that falls in the night is brought
// back to the evening before it (never later, the streak would be gone).
export function awayFromNight(ts) {
  const d = new Date(ts), h = d.getHours()
  if (h >= 9 && h < 22) return ts
  const evening = new Date(d.getFullYear(), d.getMonth(), d.getDate() - (h < 9 ? 1 : 0), 20, 30)
  return evening.getTime()
}

// readyAt: when the booster of the day can be opened again. streak: the
// number of days in a row it has been; streakEndsAt: when that is lost.
// rareNext: the next booster is the seventh of its cycle.
export async function scheduleBoosterReminders({ readyAt, streak, streakEndsAt, rareNext }) {
  if (!native || !enabled) return
  try {
    const perm = await LocalNotifications.checkPermissions()
    if (perm.display !== 'granted') return
    await LocalNotifications.cancel({ notifications: [{ id: ID_BOOSTER }, { id: ID_STREAK }] })
    const now = Date.now(), list = []
    if (readyAt > now) {
      list.push({
        id: ID_BOOSTER, title: 'Charta Logica',
        body: t(rareNext ? 'Votre booster du jour est prêt, avec une carte rare garantie.' : 'Votre booster du jour est prêt.'),
        schedule: { at: new Date(readyAt), allowWhileIdle: true },
      })
    }
    const warnAt = awayFromNight(streakEndsAt - STREAK_WARNING_MS)
    if (streak >= 2 && warnAt > Math.max(now, readyAt)) {
      list.push({
        id: ID_STREAK, title: 'Charta Logica',
        body: t(`Votre série de ${streak} jours s'arrête bientôt : ouvrez votre booster pour la garder.`),
        schedule: { at: new Date(warnAt), allowWhileIdle: true },
      })
    }
    if (list.length) await LocalNotifications.schedule({ notifications: list })
  } catch (e) { /* a reminder that cannot be planned is not worth an error on screen */ }
}
