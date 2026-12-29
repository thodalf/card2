// Coin-gain flight effect: whenever the player earns coins, a handful of coin
// sprites burst out of wherever the reward came from (a sold card's button,
// the booster pack, the game-over reward line…) and fly into the balance
// badge (CoinBadge in App.jsx, marked with [data-coin-badge]).
//
// The real balance (App's `coins` state, localStorage, cloud) is credited
// immediately by the caller: nothing here delays or owns actual money. What
// this module owns is purely the *display* side: the amount still "in the
// air" is tracked in `held`, and CoinBadge shows `coins - held`, so the number
// on screen only climbs as each sprite actually lands instead of jumping to
// the final total before the first coin has even left.
//
// The coin is a painting with its two sides (public/images/fx/coin-a.webp, the
// dragon, and coin-b.webp, the compass star; the burst it leaves and the glint
// of its landing are coin-burst.webp and coin-glint.webp: one sheet painted by
// Gemini, resources/art/pieces.jpeg). The icon of the balance is the same coin
// (public/images/icons/coin.webp). COIN_FX_IMAGES is fetched with the boot.
//
// Sprites are plain DOM nodes driven by the Web Animations API rather than
// React state: up to 18 of them each update a transform every frame, which
// would otherwise mean re-rendering App for every coin on every frame.
import { useSyncExternalStore } from 'react'
import { reducedMotion } from './motion.js'

export const COIN_FX_IMAGES = ['coin-a', 'coin-b', 'coin-burst', 'coin-glint'].map(n => `/images/fx/${n}.webp`)

let held = 0
let delta = null
let deltaSeq = 0
let deltaTimer = null
const listeners = new Set()
const emit = () => listeners.forEach(l => l())
const subscribe = l => { listeners.add(l); return () => listeners.delete(l) }

// Amount credited to the balance but not yet "landed" in the badge.
export function useCoinsInFlight() {
  return useSyncExternalStore(subscribe, () => held)
}
// Latest balance change to announce next to the badge ({id, amount}, amount
// signed), or null once it has been on screen long enough.
export function useCoinDelta() {
  return useSyncExternalStore(subscribe, () => delta)
}

const DELTA_VISIBLE_MS = 1500
export function announceCoinDelta(amount) {
  if (!amount) return
  // Two changes of the same sign in quick succession (a win reward followed
  // by a level-up bonus) read better merged into one label than as the second
  // silently replacing the first.
  const merged = delta && Math.sign(delta.amount) === Math.sign(amount) ? delta.amount + amount : amount
  delta = { id: ++deltaSeq, amount: merged }
  clearTimeout(deltaTimer)
  deltaTimer = setTimeout(() => { delta = null; emit() }, DELTA_VISIBLE_MS)
  emit()
}


function centerOf(el) {
  if (!el) return null
  const r = el.getBoundingClientRect()
  if (!r.width && !r.height) return null
  return { x: r.left + r.width / 2, y: r.top + r.height / 2 }
}

function makeNode(className) {
  const el = document.createElement('div')
  el.className = className
  el.setAttribute('aria-hidden', 'true')
  document.body.appendChild(el)
  return el
}

// One-shot flash at a point (reward origin / badge landing spot): a painted
// burst that opens, turning a little, and fades.
function ring(className, at, duration, toScale) {
  const el = makeNode(className)
  const t = `translate3d(${at.x}px,${at.y}px,0)`
  const turn = (Math.random() * 40 - 20).toFixed(0)
  const anim = el.animate(
    [{ transform: `${t} scale(0.3) rotate(${turn}deg)`, opacity: 0.95 }, { transform: `${t} scale(${toScale}) rotate(${Number(turn) + 35}deg)`, opacity: 0 }],
    { duration, easing: 'cubic-bezier(.2,.7,.3,1)', fill: 'both' },
  )
  const done = () => el.remove()
  anim.onfinish = done
  anim.oncancel = done
}

// Each coin first pops outward from the origin (a short, decelerating burst
// in its own direction), then swoops into the badge along a curved path while
// accelerating: sampled into plain keyframes so one linear WAAPI animation
// can follow an arbitrary path, instead of fighting CSS easing to fake a curve.
function pathKeyframes(from, to, i, n) {
  const ang = (i / n) * Math.PI * 2 + Math.random() * 0.9
  const rad = 34 + Math.random() * 46
  const bx = from.x + Math.cos(ang) * rad
  const by = from.y + Math.sin(ang) * rad * 0.8 - 10
  const dx = to.x - bx, dy = to.y - by
  const side = (i % 2 ? 1 : -1) * (0.12 + Math.random() * 0.2)
  const cx = bx + dx * 0.45 - dy * side
  const cy = by + dy * 0.45 + dx * side
  const STEPS = 26, BURST = 0.3
  const frames = []
  for (let s = 0; s <= STEPS; s++) {
    const t = s / STEPS
    let x, y, scale, opacity = 1
    if (t < BURST) {
      const u = t / BURST, e = 1 - Math.pow(1 - u, 3)
      x = from.x + (bx - from.x) * e
      y = from.y + (by - from.y) * e
      scale = 0.35 + 0.75 * e
      opacity = Math.min(1, u * 4)
    } else {
      const u = (t - BURST) / (1 - BURST), e = u * u * (0.6 + 0.4 * u)
      const a = (1 - e) * (1 - e), b = 2 * (1 - e) * e, c = e * e
      x = a * bx + b * cx + c * to.x
      y = a * by + b * cy + c * to.y
      scale = 1.1 - 0.5 * e
    }
    frames.push({ transform: `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0) scale(${scale.toFixed(3)})`, opacity })
  }
  return frames
}

function bumpBadge(at) {
  const badge = document.querySelector('[data-coin-badge]')
  if (badge) {
    badge.animate(
      [
        { transform: 'scale(1)', filter: 'brightness(1)' },
        { transform: 'scale(1.16)', filter: 'brightness(1.55)' },
        { transform: 'scale(1)', filter: 'brightness(1)' },
      ],
      { duration: 170, easing: 'ease-out' },
    )
  }
  ring('coin-land-spark', at, 340, 1.5)
}

// `origin`: a DOM element (measured right away: it may unmount before the
// flight starts, e.g. the row of a card being sold), a {x,y} viewport point,
// a CSS selector resolved at launch time (for something that only renders
// after this call, e.g. the game-over reward line), or nothing (screen centre).
// `onLaunch` always fires exactly once, when the coins actually leave (or
// immediately when there is nothing to animate): the place for the sound.
export function flyCoins(amount, origin, { delay = 0, onLaunch, onFirstLand } = {}) {
  amount = Math.floor(amount)
  if (!(amount > 0)) return
  const canAnimate = typeof document !== 'undefined' && typeof document.body?.animate === 'function' && !reducedMotion()
  if (!canAnimate) { onLaunch?.(); return }

  held += amount
  emit()
  let remaining = amount
  const release = n => {
    const k = Math.min(n, remaining)
    if (k <= 0) return
    remaining -= k
    held = Math.max(0, held - k)
    emit()
  }
  const measured = origin instanceof Element ? centerOf(origin)
    : (origin && typeof origin === 'object' && 'x' in origin ? origin : null)

  const launch = () => {
    onLaunch?.()
    // A hidden tab never runs requestAnimationFrame: without this the amount
    // would stay held (and the badge stuck short) until the tab came back.
    if (document.hidden) { release(remaining); return }
    requestAnimationFrame(() => {
      const badge = document.querySelector('[data-coin-badge]')
      const target = badge && (centerOf(badge.querySelector('[data-coin-icon]')) || centerOf(badge))
      if (!target) { release(remaining); return }
      const from = measured
        || (typeof origin === 'string' ? centerOf(document.querySelector(origin)) : null)
        || { x: window.innerWidth / 2, y: window.innerHeight * 0.48 }

      const n = Math.max(1, Math.min(amount, 18, Math.round(4 + Math.sqrt(amount) * 1.6)))
      const base = Math.floor(amount / n), extra = amount - base * n
      const stagger = n > 10 ? 38 : 55
      ring('coin-origin-burst', from, 460, 1.6)

      let landed = 0, lastEnd = 0
      for (let i = 0; i < n; i++) {
        const chunk = base + (i < extra ? 1 : 0)
        const el = makeNode('coin-fly')
        const face = document.createElement('div')
        face.className = 'coin-fly-face'
        face.style.animationDelay = `${-Math.random() * 0.5}s`
        // (its two sides, back to back)
        face.appendChild(document.createElement('i'))
        face.appendChild(document.createElement('i'))
        el.appendChild(face)
        const duration = 720 + Math.random() * 180
        const startDelay = i * stagger
        lastEnd = Math.max(lastEnd, startDelay + duration)
        const anim = el.animate(pathKeyframes(from, target, i, n), { duration, delay: startDelay, easing: 'linear', fill: 'both' })
        let finished = false
        const land = () => {
          if (finished) return
          finished = true
          el.remove()
          release(chunk)
          bumpBadge(target)
          if (landed++ === 0) onFirstLand?.()
        }
        anim.onfinish = land
        anim.oncancel = land
      }
      // Safety net: whatever happens to the animations (throttled tab, a
      // WebView dropping the finish event), the display can never stay short
      // of the real balance for more than a moment past the expected landing.
      setTimeout(() => release(remaining), lastEnd + 800)
    })
  }
  if (delay > 0) setTimeout(launch, delay)
  else launch()
}
