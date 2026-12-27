// Reduced animations: a choice of the player (the "Animations" switch of the
// account screen), kept on the device and worn by <html> as the class
// `reduce-motion`, which is what the rules of index.css and the two scripts
// that move things themselves (coinFx.js, deviceTilt.js) go by.
//
// It used to follow the system (`prefers-reduced-motion`). On Android that
// signal is not a choice of the player's: a phone whose animation scale is off
// in the developer options, or that a battery saver has switched off, reports
// it too, and those players saw the alchemy, the booster opening and the coins
// with no movement at all, which reads as a game that does not work.
const KEY = 'tacticalcards_reduce_motion'

export function reducedMotion() {
  try { return localStorage.getItem(KEY) === '1' } catch { return false }
}
export function applyMotion() {
  if (typeof document !== 'undefined') document.documentElement.classList.toggle('reduce-motion', reducedMotion())
}
export function setReducedMotion(on) {
  try { if (on) localStorage.setItem(KEY, '1'); else localStorage.removeItem(KEY) } catch { /* nothing to keep it in */ }
  applyMotion()
}
