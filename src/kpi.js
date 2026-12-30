// The funnel of a new player, as anonymous counters.
//
// What it answers: of the people who open the game for the first time on a
// given day, how many finish the training match, play a match, open the
// account screen, create an account, open a booster, build a deck, win in the
// campaign, come back the next day, a week later. That is where the players
// who leave are lost, which nothing told before (twenty players for fifty
// installations when it was written, 2026-12-30).
//
// How: each step is counted once per device, under the day that device first
// opened the game: kpi/{platform}/{YYYY-MM-DD}/{step} is a number, raised by
// one (firebase.js: bumpKpi; database.rules.json only lets it grow by one).
// No identifier is sent, nothing ties a count to a person or to a device, and
// nothing can be read back by a client: the figures are read by the owner of
// the project, `firebase database:get /kpi > kpi.json` then
// `node scripts/kpi-report.mjs kpi.json`. A step is remembered on the device
// (tacticalcards_kpi) so that it is not counted twice.
//
// A device that had already played before this was added is left out (it
// would be filed under the day of the update, as if it were new). Nothing is
// counted from a development server. A step missed while offline is lost: the
// figures are a floor, not a ledger.
//
// A new step is a call of kpi('name') where it happens (a name of lower-case
// letters, digits and underscores, 24 at most: the rule refuses anything
// else) and a line of STEPS in scripts/kpi-report.mjs.
import { Capacitor } from '@capacitor/core'
import { bumpKpi } from './firebase.js'

const KEY = 'tacticalcards_kpi'
// What a device that has played before holds (any of them is enough).
const PLAYED_KEYS = ['tacticalcards_tutorial_seen', 'tacticalcards_progress', 'tacticalcards_decks', 'tacticalcards_collection', 'tacticalcards_rating']
const DAY_MS = 24 * 60 * 60 * 1000

const dayOf = t => new Date(t).toISOString().slice(0, 10) // (UTC: one calendar for every device)
const platform = () => (Capacitor.isNativePlatform() ? Capacitor.getPlatform() : 'web')

let state = null
function load() {
  if (state) return state
  try { state = JSON.parse(localStorage.getItem(KEY) || 'null') } catch { state = null }
  if (!state || typeof state !== 'object' || typeof state.at !== 'number') {
    let old = false
    try { old = PLAYED_KEYS.some(k => localStorage.getItem(k) != null) } catch { old = true }
    state = { at: Date.now(), old, done: {} }
    save()
  }
  if (!state.done || typeof state.done !== 'object') state.done = {}
  return state
}
function save() { try { localStorage.setItem(KEY, JSON.stringify(state)) } catch { /* private mode, full storage */ } }

const off = () => import.meta.env.DEV && !import.meta.env.VITE_KPI_DEV

// Counts `step` once for this device.
export function kpi(step) {
  try {
    const s = load()
    if (s.old || s.done[step] || off()) return
    s.done[step] = 1
    save()
    bumpKpi(platform(), dayOf(s.at), step)
  } catch { /* never in the way of the game */ }
}

// A match finished on this device: the first, the fifth.
export function kpiMatch() {
  try {
    const s = load()
    if (s.old) return
    s.matches = (s.matches || 0) + 1
    save()
    if (s.matches >= 1) kpi('match_1')
    if (s.matches >= 5) kpi('match_5')
  } catch { /* as above */ }
}

// At every start of the game: the first opening, then the returns (a device
// seen again one day, three days, a week after its first opening or later).
export function kpiOpen() {
  kpi('open')
  try {
    const days = Math.floor((Date.now() - load().at) / DAY_MS)
    if (days >= 1) kpi('back_1')
    if (days >= 3) kpi('back_3')
    if (days >= 7) kpi('back_7')
  } catch { /* as above */ }
}
