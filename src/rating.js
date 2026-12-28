// The request for a rating on Google Play: a dialog of the game's own, shown
// once on the menu after RATE_AFTER_MATCHES finished matches on this device,
// that leads to the page of the game in the Play Store. Android app only:
// there is nothing to rate from a browser, and nothing for iOS yet.
// Nothing is given for a rating (the store forbids paying for one), and the
// dialog never asks what the player thinks first: it only offers the way.
// "Plus tard" asks once more, RATE_AGAIN_AFTER matches later, and no more
// after that; "Ne plus demander" and a rating end it for good. Kept on the
// device (one number and a state), not with the account: a phone asks once.
// It was done with the store's page rather than with the in-app review of
// Play, which shows its own card only when Google's quota allows and says
// nothing of whether it did.

import { Capacitor } from '@capacitor/core'

export const RATE_AFTER_MATCHES = 3
export const RATE_AGAIN_AFTER = 10
export const STORE_URL = 'https://play.google.com/store/apps/details?id=com.linereve.chartalogica.twa'
const KEY = 'tacticalcards_rating'

// {n: matches finished here, askAt: the count the dialog waits for, asks: times
// it was put off, state: '' | 'done' | 'never'}
export const freshRating = () => ({ n: 0, askAt: RATE_AFTER_MATCHES, asks: 0, state: '' })
export function normalizeRating(raw) {
  const base = freshRating()
  if (!raw || typeof raw !== 'object') return base
  const int = (v, d) => (Number.isFinite(v) && v >= 0 ? Math.floor(v) : d)
  return { n: int(raw.n, 0), askAt: int(raw.askAt, base.askAt), asks: int(raw.asks, 0), state: raw.state === 'done' || raw.state === 'never' ? raw.state : '' }
}
export function loadRating() {
  try { return normalizeRating(JSON.parse(localStorage.getItem(KEY) || 'null')) } catch { return freshRating() }
}
export function saveRating(r) {
  try { localStorage.setItem(KEY, JSON.stringify(r)) } catch { /* private mode, full storage */ }
}

export const ratingAfterMatch = r => (r.state ? r : { ...r, n: r.n + 1 })
export const ratingDue = r => !r.state && r.n >= r.askAt
// "Plus tard": once more, later; put off a second time, it is not asked again.
export const ratingLater = r => (r.asks >= 1 ? { ...r, state: 'never' } : { ...r, asks: r.asks + 1, askAt: r.n + RATE_AGAIN_AFTER })
export const ratingDone = r => ({ ...r, state: 'done' })
export const ratingNever = r => ({ ...r, state: 'never' })

export const ratingAvailable = () => Capacitor.getPlatform() === 'android'
// In the app a page of another site is handed to the phone (Capacitor's
// launchIntent), which opens the Play Store on the game's page; the game
// itself stays where it is.
// (a link that is followed, not a window opened: the WebView has no second
// window to open one in)
export function openStoreListing() {
  try {
    const a = document.createElement('a')
    a.href = STORE_URL
    a.rel = 'noopener'
    document.body.appendChild(a)
    a.click()
    a.remove()
  } catch { /* nothing to open it with */ }
}
