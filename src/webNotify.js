// A challenge that arrives while the game is open in a browser tab the player
// is not looking at: the native app has its pushes (push.js), a browser has
// only this. Two things, both of the browser alone:
//   - the title of the tab alternates with the news until the player is back,
//     which needs no permission;
//   - a system notification, once the player has allowed them (askWebNotify,
//     offered on the friends screen). It can only be shown while a tab of the
//     game is open: nothing here reaches a browser that has closed it.
// Every export is a no-op in the native app.
import { Capacitor } from '@capacitor/core'
import { t } from './i18n.js'

const native = () => Capacitor.isNativePlatform()
const supported = () => !native() && typeof window !== 'undefined' && 'Notification' in window

// 'granted' | 'denied' | 'default' (never asked) | 'none' (native app, or a
// browser without notifications)
export function webNotifyState() {
  return supported() ? Notification.permission : 'none'
}
export async function askWebNotify() {
  if (!supported()) return 'none'
  try { return await Notification.requestPermission() } catch { return Notification.permission }
}

// Shown only when the tab is hidden: in front of the player the game says it
// itself. `tag` makes a second notification about the same thing replace the
// first. On a phone a page cannot build a Notification by itself (the
// constructor throws): it goes through the service worker, whose click handler
// is public/sw-notify.js.
export function webNotify(frenchTitle, frenchBody, tag) {
  if (!supported() || Notification.permission !== 'granted' || !document.hidden) return
  // (written by the caller, not drawn by the page: translated here, see i18n.js)
  const title = t(frenchTitle), body = t(frenchBody)
  const options = { body, tag, icon: '/icons/icon-192.png', badge: '/icons/icon-192.png' }
  try {
    const n = new Notification(title, options)
    n.onclick = () => { window.focus(); n.close() }
  } catch {
    navigator.serviceWorker?.ready.then(reg => reg.showNotification(title, options)).catch(() => {})
  }
}

// The tab's title alternates with `text` while the tab is hidden, and comes
// back when the player does. One at a time: a second call replaces the first.
let flash = null
export function flashTitle(french) {
  if (native() || typeof document === 'undefined' || !document.hidden) return
  // (written by the caller, not drawn by the page: translated here, see i18n.js)
  const text = t(french)
  stopFlash()
  const base = document.title
  let on = false
  const tick = () => { on = !on; document.title = on ? text : base }
  const back = () => { if (!document.hidden) stopFlash() }
  tick()
  const timer = setInterval(tick, 1200)
  document.addEventListener('visibilitychange', back)
  flash = () => { clearInterval(timer); document.removeEventListener('visibilitychange', back); document.title = base }
}
function stopFlash() {
  if (flash) { flash(); flash = null }
}
