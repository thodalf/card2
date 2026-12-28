// ═══════════════════════════════════════════════════════════════════════════════
//  LANGUAGES: French is the source, English is laid over it
// ═══════════════════════════════════════════════════════════════════════════════
// The game is written in French, in the components and in the data modules, and
// stays so: nothing of it goes through a key. In another language the page is
// translated where it is drawn, by a dictionary whose keys are the French
// sentences themselves (src/i18n/en*.js, fetched only when that language is
// chosen). Two ways in:
//   - the page itself: once started, `watch` translates every piece of text
//     React writes (and the title / aria-label / placeholder / alt attributes),
//     and again whenever React changes it. Nothing is to be done in a component;
//   - `t(text)`, for what is not drawn as plain text: a sentence that a
//     component cuts into words (the story, the balloon of an opponent), a
//     notification, the title of the tab. What `t` has translated is drawn
//     under `data-i18n-skip`, which the page translation leaves alone.
//
// What a key is. The unit is a RUN: the text nodes that follow one another
// inside one element, with no element between them. `<p>Tour {n} sur {m}</p>`
// is one run, "Tour 3 sur 5"; `<p><b>Soutien</b> : un allié</p>` is two,
// "Soutien" and ": un allié". The key of a run is its text with the white
// space collapsed and trimmed. It is looked up, in this order:
//   1. as it is, in `exact`;
//   2. with every number replaced by `#` ("Tour # sur #"), in `exact`: the
//      translation takes the numbers back in their order, or by position when
//      it writes `#1`, `#2` (to change their order);
//   3. against `patterns`, a list of [regular expression source, replacement]
//      tried on the key as it is: `$1` is a capture, `$t1` the same capture
//      translated in its turn (a label inside a sentence);
//   4. node by node: each text node of the run on its own (the literal pieces
//      of a JSX sentence and the values between them), by 1 to 3.
// A run found nowhere stays in French, and is listed by `missing()` (the list
// a scenario played in English leaves behind, which is how the dictionary is
// completed).
//
// Left in French, because they are not written by the page: the pushes sent by
// the Cloud Function, the names the players chose, the rules of the store
// listing.

const KEY = 'tacticalcards_lang'
const DEVICE_KEY = 'tacticalcards_lang_device'
// ('auto': the phone decides, which is what a player who never chose gets)
export const LANGS = [{ id: 'auto', label: 'Auto' }, { id: 'fr', label: 'Français' }, { id: 'en', label: 'English' }]

// The language of the phone (of the browser): French for a French one, English
// for every other.
function deviceLang() {
  const nav = typeof navigator !== 'undefined' ? (navigator.languages && navigator.languages[0]) || navigator.language || '' : 'fr'
  return /^fr\b/i.test(nav) ? 'fr' : 'en'
}
// The language the player chose by hand, or null when the phone decides. A
// choice is kept with the language the phone had when it was made, and holds
// as long as the phone keeps that language: a phone switched to another
// language takes the game with it, where a choice kept for ever left a player
// who had once touched the switch in the old language for good.
export function chosenLang() {
  try {
    const s = localStorage.getItem(KEY)
    if (s !== 'fr' && s !== 'en') return null
    const then = localStorage.getItem(DEVICE_KEY), now = deviceLang()
    // (a choice made before the phone's language was kept with it: from now on)
    if (then == null) { localStorage.setItem(DEVICE_KEY, now); return s }
    if (then !== now) { localStorage.removeItem(KEY); localStorage.removeItem(DEVICE_KEY); return null }
    return s
  } catch { return null } // (no storage: the phone decides)
}
const resolve = () => chosenLang() || deviceLang()
// The language the page is drawn in: settled once, a page being written in one
// language from its first sentence to its last.
let current = null
export function getLang() { return current || (current = resolve()) }
// True when the language to use is no longer the one the page was drawn in
// (the phone changed language while the game was in the background): the page
// is then to be loaded again (App does it when it comes back to the front).
export function langStale() { return !!current && resolve() !== current }
// (the page is drawn again from the start: a sentence already on screen was
// built in the other language)
export function setLang(lang) {
  try {
    if (lang === 'fr' || lang === 'en') { localStorage.setItem(KEY, lang); localStorage.setItem(DEVICE_KEY, deviceLang()) }
    else { localStorage.removeItem(KEY); localStorage.removeItem(DEVICE_KEY) }
  } catch { /* nothing to keep it in */ }
  if (typeof location !== 'undefined') location.reload()
}

let dict = null // {exact: Map, patterns: [[RegExp, string]]} once a dictionary is loaded
const lost = new Set()
export const missing = () => [...lost]
export const norm = s => s.replace(/\s+/g, ' ').trim()
const NUMBER = /\d+(?:[.,]\d+)?/g

// The translation of a key (already normalised), or null.
function lookup(key) {
  let out = dict.exact.get(key)
  if (out != null) return out
  const nums = []
  const shape = key.replace(NUMBER, m => { nums.push(m); return '#' })
  if (nums.length) {
    const tpl = dict.exact.get(shape)
    if (tpl != null) { let i = 0; return tpl.replace(/#(\d)?/g, (m, d) => nums[d ? d - 1 : i++] ?? m) }
  }
  for (const [re, rep] of dict.patterns) {
    const m = key.match(re)
    if (m) return rep.replace(/\$(t?)(\d)/g, (_, sub, i) => (sub ? lookup(m[i] || '') ?? m[i] : m[i]) ?? '')
  }
  return null
}
// The translation of a text with its outer white space kept, or null.
function translate(src) {
  const key = norm(src)
  if (!key) return null
  const out = lookup(key)
  if (out == null) return null
  // (French puts a space before a colon, English does not: a piece that opens
  // on one, after an inline element, loses the space that led to it)
  return (/^[:;!?]/.test(out) ? '' : src.match(/^\s*/)[0]) + out + src.match(/\s*$/)[0]
}
// For what a component does not draw as plain text. French: the text itself.
export function t(text) {
  if (!dict || typeof text !== 'string') return text
  const out = translate(text)
  if (out == null && /\p{L}/u.test(text)) lost.add(norm(text))
  return out ?? text
}

// ── The page ──────────────────────────────────────────────────────────────
const SKIP = new Set(['SCRIPT', 'STYLE', 'TEXTAREA', 'NOSCRIPT'])
const ATTRS = ['title', 'aria-label', 'placeholder', 'alt']
// What a text node of a run holds when the whole run is written in its first
// node: a character with no width that React never writes, so that a node
// React empties is told from one emptied here.
const HOLD = '\u2060'
const source = new WeakMap()  // text node -> the French React last wrote in it
const written = new WeakMap() // text node -> what was written in its place
const attrs = new WeakMap()   // element -> {name: {src, out}}
let batch = null

const skipped = el => !el || el.nodeType !== 1 || SKIP.has(el.tagName) || !!el.closest('[data-i18n-skip]')
function doRun(node) {
  const parent = node.parentNode
  if (!parent || skipped(parent)) return
  let first = node
  while (first.previousSibling && first.previousSibling.nodeType === 3) first = first.previousSibling
  if (batch.has(first)) return
  batch.add(first)
  const run = []
  for (let n = first; n && n.nodeType === 3; n = n.nextSibling) run.push(n)
  const srcs = run.map(n => {
    const v = n.nodeValue
    if (!written.has(n) || written.get(n) !== v) source.set(n, v)
    return source.get(n)
  })
  const whole = srcs.join('')
  let outs = srcs
  if (/\p{L}/u.test(whole)) {
    const all = translate(whole)
    if (all != null) outs = run.map((_, i) => (i === 0 ? all : HOLD))
    else {
      outs = srcs.map(s => translate(s) ?? s)
      // (listed unless every piece that holds a word was found on its own)
      if (srcs.some((s, i) => outs[i] === s && /\p{L}/u.test(s) && !dict.exact.has(norm(s)))) lost.add(norm(whole).replace(NUMBER, '#'))
    }
  }
  run.forEach((n, i) => {
    if (n.nodeValue !== outs[i]) n.nodeValue = outs[i]
    if (outs[i] !== srcs[i]) written.set(n, outs[i]); else written.delete(n)
  })
}
function doAttr(el, name) {
  if (skipped(el)) return
  const v = el.getAttribute(name)
  if (v == null) return
  const rec = attrs.get(el) || {}
  if (rec[name] && rec[name].out === v) return
  const out = translate(v)
  if (out == null && /\p{L}/u.test(v)) lost.add(norm(v).replace(NUMBER, '#'))
  rec[name] = { src: v, out: out ?? v }
  attrs.set(el, rec)
  if (out != null && out !== v) el.setAttribute(name, out)
}
function walk(node) {
  if (node.nodeType === 3) { doRun(node); return }
  if (node.nodeType !== 1 || skipped(node)) return
  const els = [node, ...node.querySelectorAll('[title],[aria-label],[placeholder],[alt]')]
  for (const el of els) for (const a of ATTRS) if (el.hasAttribute(a)) doAttr(el, a)
  const it = document.createTreeWalker(node, NodeFilter.SHOW_TEXT)
  for (let n = it.nextNode(); n; n = it.nextNode()) doRun(n)
}
function watch() {
  const obs = new MutationObserver(records => {
    batch = new Set()
    for (const r of records) {
      if (r.type === 'characterData') doRun(r.target)
      else if (r.type === 'attributes') doAttr(r.target, r.attributeName)
      else {
        r.addedNodes.forEach(walk)
        // (a node that went away changes the run of its neighbours)
        if (r.previousSibling && r.previousSibling.nodeType === 3 && r.previousSibling.parentNode) doRun(r.previousSibling)
        if (r.nextSibling && r.nextSibling.nodeType === 3 && r.nextSibling.parentNode) doRun(r.nextSibling)
      }
    }
    // (what was just written here is not news)
    obs.takeRecords()
  })
  batch = new Set()
  walk(document.body)
  obs.observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ATTRS })
}

// Called once, before the first render. French: nothing to do.
export async function initI18n() {
  const lang = getLang()
  if (typeof document !== 'undefined') document.documentElement.lang = lang
  if (lang === 'fr') return
  try {
    const parts = (await import('./i18n/en.js')).default
    load(parts)
    if (typeof document !== 'undefined') {
      watch()
      if (import.meta.env?.DEV) window.__i18nMissing = missing
    }
  } catch (e) { console.warn('i18n', e) } // (the game stays in French)
}
// (apart, so that a dictionary can be checked outside a browser)
export function load(parts) {
  const exact = new Map(), patterns = []
  for (const p of parts) {
    for (const [k, v] of Object.entries(p.exact || {})) exact.set(norm(k), v)
    for (const [re, rep] of p.patterns || []) patterns.push([new RegExp(re, 'u'), rep])
  }
  dict = { exact, patterns }
}
