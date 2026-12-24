// ═══════════════════════════════════════════════════════════════════════════════
//  HAPTICS — what the phone does in the hand, one named event at a time
// ═══════════════════════════════════════════════════════════════════════════════
// The app asks for an event ('kill', 'turn', 'win'...), never for a raw
// vibration: what each one feels like is decided here, once, for both ways of
// producing it.
//   Native app (Capacitor): the @capacitor/haptics plugin, i.e. the system's
//     own impact and notification feedback (the Taptic Engine on iOS).
//   Browser / installed PWA: navigator.vibrate, which Android browsers have
//     and iOS Safari does not; there the calls simply do nothing.
// Each event is a short sequence of "beats" at given offsets, so the events
// can be told apart by rhythm as well as by strength (a kill is a blow and its
// echo, a lost regiment two heavy knocks, a turn starting two light taps).
import { Capacitor } from '@capacitor/core'
import { Haptics, ImpactStyle, NotificationType } from '@capacitor/haptics'

const PREF_KEY = 'tacticalcards_haptics'
const native = Capacitor.isNativePlatform()
const canVibrate = typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function'

// What one beat is on each side. The web durations are the ones the plugin's
// own web fallback uses for the same feedback, so both feel alike on Android.
const BEATS = {
  light:   { web: [20],                 run: () => Haptics.impact({ style: ImpactStyle.Light }) },
  medium:  { web: [43],                 run: () => Haptics.impact({ style: ImpactStyle.Medium }) },
  heavy:   { web: [61],                 run: () => Haptics.impact({ style: ImpactStyle.Heavy }) },
  success: { web: [35, 65, 21],         run: () => Haptics.notification({ type: NotificationType.Success }) },
  warning: { web: [30, 40, 30, 50, 60], run: () => Haptics.notification({ type: NotificationType.Warning }) },
  error:   { web: [27, 45, 50],         run: () => Haptics.notification({ type: NotificationType.Error }) },
  rumble:  { web: [180],                run: () => Haptics.vibrate({ duration: 180 }) },
}

// event -> [[offset in ms, beat], ...]
const EVENTS = {
  pick:    [[0, 'light']],                                // a card lifted under the finger
  place:   [[0, 'medium']],                               // a regiment set down
  move:    [[0, 'light']],                                // a step or a pivot
  attack:  [[0, 'medium'], [90, 'light']],                // the blow, then the recoil
  kill:    [[0, 'heavy'], [120, 'medium']],               // an enemy regiment destroyed
  loss:    [[0, 'heavy'], [150, 'heavy'], [330, 'light']],// one of yours destroyed
  // Encerclement: the ring tightens, then the blast (timed on the animation,
  // whose explosion comes at ENCIRCLE_BLAST_MS in App.jsx)
  encircle: [[0, 'light'], [200, 'light'], [380, 'medium'], [560, 'medium'], [740, 'heavy'], [950, 'heavy'], [1090, 'rumble']],
  // the ring closing on a regiment, a turn before that: three tightening knocks
  trap:    [[0, 'light'], [170, 'medium'], [340, 'heavy']],
  power:   [[0, 'light'], [80, 'medium']],                // a power card played
  invalid: [[0, 'warning']],                              // a drop the rules refuse
  turn:    [[0, 'light'], [130, 'light']],                // your turn begins
  match:   [[0, 'success']],                              // an opponent has been found
  coin:    [[0, 'light']],                                // coins reaching the balance
  win:     [[0, 'success'], [280, 'medium'], [430, 'heavy']],
  lose:    [[0, 'error'], [320, 'rumble']],
  draw:    [[0, 'medium'], [200, 'medium']],
  // alchemy: the cauldron boiling harder and harder until the result comes
  // out (BREW_MS, 2.1s, in App.jsx; the result then plays its own event)
  brew:    [[0, 'light'], [320, 'light'], [640, 'light'], [940, 'medium'], [1220, 'medium'], [1480, 'medium'], [1720, 'heavy'], [1930, 'heavy']],
  // the blow that ends a match, slowed down on screen (FINAL_BLOW_MS in
  // App.jsx): the hit, a held breath, then the fall
  final:   [[0, 'heavy'], [180, 'medium'], [620, 'heavy'], [800, 'rumble']],
  shout:   [[0, 'medium'], [110, 'heavy']],               // a feat announced across the board ("Doublé !")
  claim:   [[0, 'medium'], [120, 'light']],               // a quest reward taken
  star:    [[0, 'medium']],                               // a campaign star landing on the game-over screen
  // a chest: it shakes three times, then the lid flies open (CHEST_OPEN_MS in App.jsx)
  chest:   [[0, 'light'], [220, 'light'], [440, 'medium'], [700, 'heavy'], [820, 'success']],
  levelup: [[0, 'success'], [260, 'heavy']],              // the experience bar reaching the next level
  // booster cards turning over, by rarity
  'reveal-common':    [[0, 'light']],
  'reveal-uncommon':  [[0, 'medium']],
  'reveal-rare':      [[0, 'heavy']],
  'reveal-ultra':     [[0, 'heavy'], [110, 'medium']],
  'reveal-legendary': [[0, 'heavy'], [110, 'heavy'], [260, 'success']],
}

// Android only vibrates for a web page once the user has touched it; nothing to
// do about a call made before that, it is dropped by the browser.
export function hapticsAvailable() {
  if (native) return true
  return canVibrate && typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches
}

let enabled = true
try { enabled = localStorage.getItem(PREF_KEY) !== '0' } catch (e) { /* storage refused: keep the default */ }
export const hapticsEnabled = () => enabled
export function setHapticsEnabled(on) {
  enabled = !!on
  try { localStorage.setItem(PREF_KEY, enabled ? '1' : '0') } catch (e) { /* not persisted, still applied */ }
  if (!enabled) stop()
}

let timers = []
function stop() {
  timers.forEach(clearTimeout)
  timers = []
  if (!native && canVibrate) { try { navigator.vibrate(0) } catch (e) { /* ignore */ } }
}

// One navigator.vibrate pattern (on, off, on, ...) for a whole event.
function webPattern(steps) {
  const out = []
  let cursor = 0
  for (const [offset, beat] of steps) {
    const gap = Math.max(out.length ? 15 : 0, offset - cursor)
    if (out.length) out.push(gap)
    else if (gap > 0) out.push(0, gap)
    const w = BEATS[beat].web
    out.push(...w)
    cursor = offset + w.reduce((a, b) => a + b, 0)
  }
  return out
}

// Plays an event. A new event replaces whatever is still playing, so two
// things happening together do not blur into one long buzz.
export function haptic(event) {
  const steps = EVENTS[event]
  if (!steps || !enabled) return
  if (typeof document !== 'undefined' && document.hidden) return
  if (native) {
    stop()
    for (const [offset, beat] of steps) {
      const run = () => { BEATS[beat].run().catch(() => {}) }
      if (offset === 0) run()
      else timers.push(setTimeout(run, offset))
    }
  } else if (canVibrate) {
    try { navigator.vibrate(webPattern(steps)) } catch (e) { /* ignore */ }
  }
}

// The event for a board action, from the sound cue it already carries (`sfx`,
// see snd in App.jsx) and its animation descriptor (`fx`, see actionAnim):
// a regiment dying outweighs the cue, and it reads as a loss when it belonged
// to `me` (the seat of the person holding this phone, null when two players
// share it).
export function boardHaptic(sfx, fx, me) {
  const cells = Array.isArray(fx?.cells) ? fx.cells : []
  if (cells.some(c => c && c.anim === 'anim-encircled')) return haptic('encircle')
  if (cells.some(c => c && c.anim === 'anim-trapped')) return haptic('trap')
  const dead = cells.filter(c => c && c.anim === 'anim-destroy')
  if (dead.length) return haptic(me != null && dead.some(c => c.ghost?.owner === me) ? 'loss' : 'kill')
  if (!sfx) return
  if (sfx === 'destroy') return haptic('kill')
  if (sfx.startsWith('place')) return haptic('place')
  haptic(EVENTS[sfx] ? sfx : 'move')
}
