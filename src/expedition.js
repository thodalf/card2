// The Expedition: a game beside the game, in the manner of a roguelike. One
// attempt (a "run") is a road of three acts walked with a deck of its own,
// which starts weak and is made again along the way: each fight won offers a
// stronger regiment, which takes the place of an older one. Pure: no React, no
// storage, no random number of its own (the caller hands over `gen`).
//
// Nothing here is a rule of the board: a fight is an ordinary match against
// the Solo bot with a face (a stage-shaped object of kind 'run', like the
// challenges of extras.js), in which Player 1 holds the regiments of the run
// (`stage.hand`, built by App.jsx from run.cards) and its action cards
// (`stage.mine`).
//
// What differs from a deck of the collection:
//   - the deck has places (run.slots: as many as the banner starts with,
//     RUN_MAX_SLOTS at most). A regiment won fills a free place or takes the
//     place of another; a place is won against the boss of an act, and an
//     action card against an elite or a boss (RUN_POWERS at most, within the
//     limits of a deck's hand).
//   - wear stays from one fight to the next: a regiment keeps the faces it
//     has (`v`) under the ones it was dealt with (`b`); one that was destroyed
//     comes back at half of them. A win gives every worn face 1 point back, a
//     boss beaten heals everything, a camp heals everything or forges one
//     regiment (+1 on its eight faces).
//   - a defeat costs one point of morale out of RUN_MORALE; the troop falls
//     back whole and the road goes on without the spoils (the boss of an act
//     has to be beaten); at 0 the expedition is over.
//
// A run is kept in the progress, `progress.more.run` (null when none), and
// what outlives it in `progress.more.runs` ({best, wins, week, paid}).
//
// The road is drawn from run.seed: the same seed gives the same nodes and the
// same opponents, so the screen can be drawn again at any time.
//
// What it pays: a fight won is a Solo win at the level of its opponent, like
// a match of the challenges; an act finished pays RUN_ACT_REWARD once a week
// (80 coins and a booster for the three, against the economy of CLAUDE.md).
//
// The opponents (RUN_FOES) were sized by self-play: the table is at the end of
// the file, to be measured again with the ladder of the campaign.
import { STAGES } from './campaign.js'

export const RUN_MAX_SLOTS = 10
export const RUN_MORALE = 3
export const RUN_ROWS = 4          // the choices of an act before its boss
export const RUN_ACTS = 3
export const RUN_POWERS = 4        // the action cards a run holds at most
const POWER_KINDS = ['block', 'switch', 'push', 'buff', 'recall']
const POWER_MAX = { block: 2, switch: 2, push: 1, buff: 2, recall: 2 } // (POWER_MAX of App.jsx)
export const RUN_FACES = ['topLeft', 'top', 'topRight', 'left', 'right', 'bottomLeft', 'bottom', 'bottomRight']

const num = (v, d = 0) => (Number.isFinite(v) ? v : d)
const whole = v => Math.max(0, Math.floor(num(v)))
const sum = list => list.reduce((a, b) => a + b, 0)

// ── The banners: who sets out ─────────────────────────────────────────────
// Three peoples, three shapes of one small army (about 85 points), with the
// same two action cards. `family` is the prefix of their portraits, `face`
// the one that stands for the banner.
export const BANNERS = [
  { id: 'foret', family: 'foret_', face: 'foret_druide.jpg', name: 'Bannière des bois', people: 'Le peuple de la forêt', text: 'Sept petits régiments : le nombre fait la force.', cards: [12, 12, 12, 12, 12, 12, 12], powers: ['block', 'push'], color: '#86efac' },
  { id: 'homme', family: 'homme_', face: 'homme_chevalier.jpg', name: 'Bannière du royaume', people: 'Les hommes du royaume', text: 'Six régiments réguliers : une troupe équilibrée.', cards: [14, 14, 14, 14, 14, 14], powers: ['block', 'push'], color: '#93c5fd' },
  { id: 'orc', family: 'orc_', face: 'orc_chaman.jpg', name: 'Bannière de fer', people: 'Les orcs de la forteresse', text: 'Cinq régiments lourds : peu nombreux, durs à abattre.', cards: [17, 17, 17, 17, 17], powers: ['block', 'push'], color: '#fca5a5' },
]
export const bannerById = id => BANNERS.find(b => b.id === id) || null
const FAMILIES = BANNERS.map(b => b.family)

// ── The acts: where the road goes, and who stands on it ───────────────────
// The faces are the opponents of the first season of the campaign: the heads
// of its chapters are the elites and the bosses of the road.
export const ACTS = [
  { id: 'routes', name: 'Les routes', art: 'route', faces: ['pim', 'lueur', 'maud', 'brindille', 'odon', 'liselle', 'hilda'], elites: ['sylas', 'torvald'], boss: 'grask' },
  { id: 'bois', name: 'Le bois profond', art: 'foret', faces: ['kragg', 'dhum', 'varka', 'ysha', 'nerys', 'sorrel', 'bram', 'ormeline', 'ilwen', 'aelys'], elites: ['morgash', 'alderic'], boss: 'faera' },
  { id: 'cour', name: 'La cour', art: 'trone', faces: ['linaelle', 'vespera', 'bertrand', 'colin', 'anselme', 'corbin', 'morvan', 'godefroy', 'solene'], elites: ['aymeric', 'isaure'], boss: 'braseor' },
]
// What each kind of node may be, row by row: three shapes of an act, one drawn
// for each act of a run. The first row is always a fight, and a camp is never
// more than two rows away.
const SHAPES = [
  [['combat', 'combat'], ['combat', 'elite'], ['camp', 'combat'], ['elite', 'camp']],
  [['combat', 'combat'], ['camp', 'elite'], ['combat', 'elite'], ['camp', 'combat']],
  [['combat', 'combat'], ['combat', 'camp'], ['elite', 'combat'], ['camp', 'elite']],
]
// The opponents, act by act. `combat`: [level, regiments, points on the first
// row, points more a row]; `elite` and `boss`: [level, regiments, points];
// then the action cards of each. See the table at the end of the file.
export const RUN_FOES = [
  { combat: ['facile', 5, 80, 6], elite: ['normal', 6, 96], boss: ['normal', 6, 100], powers: { combat: ['block'], elite: ['block', 'push'], boss: ['block', 'push'] } },
  { combat: ['normal', 7, 150, 6], elite: ['difficile', 7, 158], boss: ['difficile', 7, 160], powers: { combat: ['block', 'push'], elite: ['block', 'switch', 'push'], boss: ['block', 'switch', 'push'] } },
  { combat: ['difficile', 8, 188, 5], elite: ['expert', 8, 198], boss: ['expert', 8, 205], powers: { combat: ['block', 'switch', 'push'], elite: ['block', 'block', 'switch', 'push'], boss: ['block', 'block', 'switch', 'push'] } },
]
// The regiments a win offers: their points, by act and by kind of node.
export const RUN_LOOT = [
  { combat: [16, 20], elite: [20, 24], boss: [22, 26] },
  { combat: [20, 25], elite: [25, 30], boss: [28, 32] },
  { combat: [26, 31], elite: [31, 36], boss: [34, 38] },
]
export const RUN_ACT_REWARD = [{ coins: 15, boosters: 0 }, { coins: 25, boosters: 0 }, { coins: 40, boosters: 1 }]

// (mulberry32, like extras.js)
function rng(seed) {
  let a = seed >>> 0
  return () => { a = (a + 0x6D2B79F5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
}
const mixed = (list, random) => { const out = [...list]; for (let i = out.length - 1; i > 0; i--) { const j = Math.floor(random() * (i + 1)); [out[i], out[j]] = [out[j], out[i]] } return out }

// The road of one act of a run: RUN_ROWS rows of nodes {type, foe}, then the
// boss. `foe` is the id of the campaign opponent whose face the node wears
// (null for a camp).
export function runMap(run, act = run.act) {
  const A = ACTS[act], random = rng((run.seed >>> 0) + 7919 * (act + 1))
  const shape = SHAPES[Math.floor(random() * SHAPES.length)]
  const faces = mixed(A.faces, random), elites = mixed(A.elites, random)
  let f = 0, e = 0
  const rows = shape.map(row => mixed(row, random).map(type => ({ type, foe: type === 'combat' ? faces[f++ % faces.length] : type === 'elite' ? elites[e++ % elites.length] : null })))
  return { rows, boss: { type: 'boss', foe: A.boss } }
}
// What the player chooses among now: the nodes of the row, or the boss alone.
export function runNodes(run) {
  const map = runMap(run)
  return run.row < RUN_ROWS ? map.rows[run.row] : [map.boss]
}
function foeDeck(act, type, row, foes = RUN_FOES) {
  const F = foes[act], d = F[type]
  return { level: d[0], cards: d[1], points: d[2] + (type === 'combat' ? d[3] * row : 0), powers: [...F.powers[type]] }
}
// The opponent of a node, as newGame takes it (campaign.js: a stage). The
// player's own regiments (`hand`) are added by App.jsx, which knows what a
// card of the board is.
export function runStage(run, choice, foes = RUN_FOES) {
  const node = runNodes(run)[choice]
  if (!node || !node.foe) return null
  const model = STAGES.find(s => s.id === node.foe), d = foeDeck(run.act, node.type, run.row, foes)
  return {
    id: `run:${run.act}:${run.row}:${choice}`, kind: 'run', node: { act: run.act, row: run.row, choice, type: node.type },
    chapter: model.chapter, name: model.name, title: model.title, portrait: model.portrait,
    level: d.level, style: model.style, deck: { cards: d.cards, points: d.points }, powers: d.powers, mine: [...run.powers], goals: [],
    reward: null, intro: model.intro, win: model.win, lose: model.lose,
  }
}

// ── The run ───────────────────────────────────────────────────────────────
// `gen`: {values(total) -> the eight faces of a card as an object, face(family,
// total) -> the file of a portrait}. App.jsx gives the generators of the game.
const faces8 = values => RUN_FACES.map(k => whole(values[k]))
function newCard(run, total, family, gen) {
  const v = faces8(gen.values(total))
  return { id: `c${run.next}`, total, v, b: [...v], img: gen.face(family, total) }
}
// `n`: the number of the run (runs.n, counted by the caller), by which two
// copies of an account tell a run from the one before it (mergeRun).
export function runStart(bannerId, seed, gen, n = 1) {
  const B = bannerById(bannerId) || BANNERS[0]
  const run = { n, seed: seed >>> 0, banner: B.id, act: 0, row: 0, morale: RUN_MORALE, slots: B.cards.length, cards: [], powers: [...B.powers], next: 1, fights: 0, wins: 0, pending: null, fight: null, over: null }
  for (const total of B.cards) { run.cards.push(newCard(run, total, B.family, gen)); run.next++ }
  return run
}
export const runPoints = run => sum(run.cards.map(c => sum(c.v)))
export const runBasePoints = run => sum(run.cards.map(c => sum(c.b)))
export const cardWorn = c => c.v.some((x, i) => x < c.b[i])
export const runWorn = run => run.cards.filter(cardWorn).length
const healed = c => ({ ...c, v: [...c.b] })
const regen = c => ({ ...c, v: c.v.map((x, i) => (x < c.b[i] ? x + 1 : x)) })
const halved = c => ({ ...c, v: c.b.map(x => Math.floor(x / 2)) })
// A regiment comes back from the board turned as its pivots left it (its
// faces and the ones it was dealt with turn together). It is set back the way
// it was dealt: the turn that lays the board's dealt faces over the run's own
// gives the faces left. null when no turn does (then the board is believed).
const RING = [0, 1, 2, 4, 7, 6, 5, 3] // the eight faces of RUN_FACES, clockwise
function unturned(c, now) {
  for (let k = 0; k < 8; k++) {
    if (!RING.every((f, i) => whole(now.b[RING[(i + k) % 8]]) === c.b[f])) continue
    const v = Array(8).fill(0)
    RING.forEach((f, i) => { v[f] = Math.min(whole(now.v[RING[(i + k) % 8]]), c.b[f]) })
    return v
  }
  return null
}

// The fight of a node begins: the run remembers it, so that a fight left
// without a result (the app closed on a match going badly) is a fight lost
// (runForfeit, when the road is next opened).
export const runBegin = (run, choice) => ({ ...run, fight: { choice } })

// The regiments a win offers, and the action cards of an elite or a boss.
function loot(run, type, gen, random = Math.random) {
  const [lo, hi] = RUN_LOOT[run.act][type]
  let next = run.next
  const cards = [0, 1, 2].map(() => {
    const total = lo + Math.floor(random() * (hi - lo + 1)), family = FAMILIES[Math.floor(random() * FAMILIES.length)]
    const v = faces8(gen.values(total))
    return { id: `c${next++}`, total, v, b: [...v], img: gen.face(family, total) }
  })
  const powers = type === 'combat' ? null : mixed(POWER_KINDS, random).slice(0, 3)
  return { kind: 'reward', node: type, cards, powers, step: 'card', slot: type === 'boss' }
}
// A fight is over. `outcome`: 'won' | 'lost' | 'draw'. `left`: what is left of
// the player's regiments, {id: {v, b}} as arrays of eight faces (a regiment
// that is not in it was destroyed); null leaves every regiment as it was.
// Returns {run, cleared}: `cleared` is the act a boss just closed, or null.
export function runAfterFight(run, outcome, left, gen, random = Math.random) {
  const nodes = runNodes(run), node = nodes[run.fight ? run.fight.choice : 0] || nodes[0]
  const type = node.type
  let cards = left ? run.cards.map(c => {
    const now = left[c.id]
    if (!now) return halved(c)
    const v = unturned(c, now)
    if (v) return { ...c, v }
    const b = now.b.map(x => Math.min(9, whole(x)))
    return { ...c, b, v: now.v.map((x, i) => Math.min(whole(x), b[i])) }
  }) : run.cards
  let next = { ...run, fight: null, fights: run.fights + 1 }
  let cleared = null
  if (outcome === 'won') {
    cards = type === 'boss' ? cards.map(healed) : cards.map(regen)
    next.wins = run.wins + 1
    if (type === 'boss') {
      cleared = run.act
      if (run.act + 1 >= RUN_ACTS) return { run: { ...next, cards, slots: Math.min(RUN_MAX_SLOTS, run.slots + 1), over: 'won', pending: null }, cleared }
    }
    const pending = loot(next, type, gen, random)
    next = { ...next, cards, pending, next: next.next + pending.cards.length, slots: pending.slot ? Math.min(RUN_MAX_SLOTS, run.slots + 1) : run.slots }
    if (type === 'boss') { next.act = run.act + 1; next.row = 0 } else next.row = run.row + 1
    return { run: next, cleared }
  }
  // (a defeat: the troop falls back and tends its wounds; a draw leaves it as the fight left it)
  next.cards = outcome === 'lost' ? cards.map(healed) : cards
  if (outcome === 'lost') {
    next.morale = Math.max(0, run.morale - 1)
    if (next.morale === 0) return { run: { ...next, over: 'lost', pending: null }, cleared }
  }
  // (a boss that was not beaten still bars the road)
  if (type !== 'boss') next.row = run.row + 1
  return { run: next, cleared }
}
// A fight that was begun and never ended: a defeat, the regiments as they were.
export const runForfeit = (run, gen) => (run.fight && !run.over ? runAfterFight(run, 'lost', null, gen).run : run)

// The regiment chosen among those a win offers (`offer`: its place in the
// list, or null to take none) and, when the deck is full, the one it replaces.
export function runTakeCard(run, offer, replaceId = null) {
  const p = run.pending
  if (!p || p.kind !== 'reward' || p.step !== 'card') return run
  let cards = run.cards
  if (offer != null) {
    const card = p.cards[offer]
    if (!card) return run
    if (cards.length < run.slots) cards = [...cards, card]
    else {
      if (!cards.some(c => c.id === replaceId)) return run
      cards = cards.map(c => (c.id === replaceId ? card : c))
    }
  }
  const pending = p.powers ? { ...p, step: 'power' } : null
  return { ...run, cards, pending }
}
export const powerAllowed = (powers, kind, replaceAt = null) => {
  const rest = replaceAt == null ? powers : powers.filter((_, i) => i !== replaceAt)
  return rest.length < RUN_POWERS && rest.filter(k => k === kind).length < POWER_MAX[kind]
}
// The action card chosen among those an elite or a boss leaves (`kind`, or
// null to take none) and, when the hand is full, the place it takes.
export function runTakePower(run, kind, replaceAt = null) {
  const p = run.pending
  if (!p || p.kind !== 'reward' || p.step !== 'power') return run
  if (kind == null) return { ...run, pending: null }
  if (!p.powers.includes(kind)) return run
  const full = run.powers.length >= RUN_POWERS
  if (full && (replaceAt == null || replaceAt < 0 || replaceAt >= run.powers.length)) return run
  if (!powerAllowed(run.powers, kind, full ? replaceAt : null)) return run
  const powers = full ? run.powers.map((k, i) => (i === replaceAt ? kind : k)) : [...run.powers, kind]
  return { ...run, powers, pending: null }
}
// A camp: the node is entered (the road moves on), then one of two things is
// done there.
export function runCamp(run, choice) {
  const node = runNodes(run)[choice]
  if (!node || node.type !== 'camp' || run.pending || run.over) return run
  return { ...run, row: run.row + 1, pending: { kind: 'camp' } }
}
export const runCampHeal = run => (run.pending?.kind === 'camp' ? { ...run, cards: run.cards.map(healed), pending: null } : run)
export const forgeable = c => c.b.some(x => x < 9)
export function runCampForge(run, cardId) {
  if (run.pending?.kind !== 'camp') return run
  const card = run.cards.find(c => c.id === cardId)
  if (!card || !forgeable(card)) return run
  const b = card.b.map(x => Math.min(9, x + 1)), v = card.v.map((x, i) => Math.min(b[i], x + 1))
  return { ...run, cards: run.cards.map(c => (c.id === cardId ? { ...c, b, v, total: sum(b) } : c)), pending: null }
}

// ── What outlives a run ───────────────────────────────────────────────────
// runs: {best, wins, week, paid}: the acts finished at best (0 to 3), the
// expeditions won, and how many acts were paid during `week`.
// `n` counts the runs started and `done` is the number of the last one put
// away (abandoned, or closed after its end).
export const freshRuns = () => ({ best: 0, wins: 0, week: -1, paid: 0, n: 0, done: 0 })
// A run starts, a run is put away.
export const runsStarted = runs => ({ ...runs, n: Math.max(runs.n, runs.done) + 1 })
export const runsPutAway = (runs, run) => (run ? { ...runs, done: Math.max(runs.done, run.n), n: Math.max(runs.n, run.n) } : runs)
// An act is finished: what it pays (once a week), and the record.
// `pay`: false for a guest, who is paid nothing and keeps the week open.
export function runActDone(runs, act, week, pay = true) {
  const paid = runs.week === week ? runs.paid : 0
  const due = pay && act >= paid
  return {
    runs: { ...runs, best: Math.max(runs.best, act + 1), wins: runs.wins + (act + 1 >= RUN_ACTS ? 1 : 0), week: pay ? week : runs.week, paid: due ? act + 1 : pay ? paid : runs.paid },
    reward: due ? RUN_ACT_REWARD[act] : null,
  }
}
export const runActDue = (runs, act, week) => act >= (runs.week === week ? runs.paid : 0)

// ── Repairs and merge ─────────────────────────────────────────────────────
const list = raw => (Array.isArray(raw) ? raw : raw && typeof raw === 'object' ? Object.values(raw) : [])
const eight = raw => { const l = list(raw); return l.length === 8 && l.every(x => Number.isFinite(x) && x >= 0 && x <= 9) ? l.map(Math.floor) : null }
function fixCard(raw) {
  if (!raw || typeof raw !== 'object' || typeof raw.id !== 'string') return null
  const b = eight(raw.b), v = eight(raw.v)
  if (!b || !v) return null
  return { id: raw.id, total: sum(b), b, v: v.map((x, i) => Math.min(x, b[i])), img: typeof raw.img === 'string' ? raw.img : '' }
}
const fixPowers = raw => list(raw).filter(k => POWER_KINDS.includes(k))
// Whatever the storage hands back (the database drops null and empty lists):
// a run that can be played, or null.
export function normalizeRun(raw) {
  if (!raw || typeof raw !== 'object' || !bannerById(raw.banner)) return null
  const cards = list(raw.cards).map(fixCard).filter(Boolean)
  if (!cards.length) return null
  const act = Math.min(RUN_ACTS - 1, whole(raw.act)), over = raw.over === 'won' || raw.over === 'lost' ? raw.over : null
  const slots = Math.min(RUN_MAX_SLOTS, Math.max(cards.length, whole(raw.slots)))
  let pending = null
  const p = raw.pending
  if (!over && p && p.kind === 'camp') pending = { kind: 'camp' }
  if (!over && p && p.kind === 'reward') {
    const offers = list(p.cards).map(fixCard).filter(Boolean), powers = fixPowers(p.powers)
    const step = p.step === 'power' ? 'power' : 'card'
    if (step === 'card' && offers.length) pending = { kind: 'reward', node: ['combat', 'elite', 'boss'].includes(p.node) ? p.node : 'combat', cards: offers, powers: powers.length ? powers : null, step, slot: !!p.slot }
    else if (powers.length) pending = { kind: 'reward', node: ['elite', 'boss'].includes(p.node) ? p.node : 'elite', cards: offers, powers, step: 'power', slot: !!p.slot }
  }
  const run = {
    n: Math.max(1, whole(raw.n)), seed: whole(raw.seed) >>> 0, banner: raw.banner, act, row: Math.min(RUN_ROWS, whole(raw.row)), morale: Math.min(RUN_MORALE, whole(raw.morale)),
    slots, cards: cards.slice(0, RUN_MAX_SLOTS), powers: fixPowers(raw.powers).slice(0, RUN_POWERS), next: Math.max(whole(raw.next), cards.length + 1),
    fights: whole(raw.fights), wins: whole(raw.wins), pending, over,
    fight: null,
  }
  if (!over && !pending && raw.fight && typeof raw.fight === 'object') { const n = runNodes(run), c = whole(raw.fight.choice); if (n[c] && n[c].foe) run.fight = { choice: c } }
  if (!over && run.morale === 0) run.over = 'lost'
  return run
}
export function normalizeRuns(raw) {
  if (!raw || typeof raw !== 'object') return freshRuns()
  return { best: Math.min(RUN_ACTS, whole(raw.best)), wins: whole(raw.wins), week: num(raw.week, -1), paid: Math.min(RUN_ACTS, whole(raw.paid)), n: whole(raw.n), done: whole(raw.done) }
}
// Two copies of one account: the run in progress comes from the copy written
// last; the record is the higher of the two, and what was paid this week too.
export function mergeRuns(a, b) {
  const week = Math.max(a.week, b.week)
  const paid = Math.max(a.week === week ? a.paid : 0, b.week === week ? b.paid : 0)
  return { best: Math.max(a.best, b.best), wins: Math.max(a.wins, b.wins), week, paid, n: Math.max(a.n, b.n), done: Math.max(a.done, b.done) }
}
// The run of two copies (`first`: the one of the copy written last, `other`:
// the other one; `runs`: the merged record). A run that was put away on
// either side is gone; a copy that holds none does not take the other's away
// (an app from before the Expedition writes the progress without it, and a
// run would be lost each time that app is opened); of two runs, the later.
export function mergeRun(first, other, runs) {
  const live = r => (r && r.n > runs.done ? r : null)
  const x = live(first), y = live(other)
  return !x ? y : !y ? x : y.n > x.n ? y : x
}

// ── What the road is worth (self-play) ────────────────────────────────────
// Whole expeditions played by a reference bot of a level in the player's
// seat, 200 a line, the three banners in turn. Its choices: a camp when the
// troop holds less than 80 % of its points (it heals under 85 %, forges its
// strongest regiment otherwise), an elite when it is nearly whole with two
// points of morale, a fight otherwise; the strongest regiment offered, in the
// place of its weakest one; a Deplacement, a Rappel or an Amplification in
// the place of a Barrage. To be measured again with the ladder of the
// campaign (a rule change, an engine change, a change of DIFFICULTY).
//
//   reference   act I   act II   the three   fights a run
//   facile       18 %     0 %       0 %          5.3
//   normal       72 %    18 %       1 %          8.4
//   difficile    91 %    67 %      30 %         11.6
//   expert       95 %    78 %      59 %         12.1
//
// Fights won, by act (I / II / III), for a normal, a difficile and an expert
// reference: an ordinary one 96 / 56 / 29 %, 99 / 85 / 70 %, 100 / 90 / 81 %;
// an elite 53 / 15 / - %, 79 / 53 / 38 %, 83 / 68 / 66 %; a boss
// 45 / 27 / - %, 77 / 54 / 42 %, 81 / 70 / 68 %. A facile reference wins 70 %
// of the ordinary fights of the first act, 12 % of its elites and 11 % of its
// boss. A fight lasts 31 to 35 turns. The troop that reaches an act: 6
// regiments and 84 points, then 7.2 and 136, then 8.5 and 206.
//
// What was tried before these figures: a place and stronger regiments after
// every elite (a difficile reference then finished 80 % of its expeditions,
// an expert one 90 %); bosses with a regiment and an action card more (an
// expert reference finished 33 %, a normal one never passed the second act);
// first fights of 6 regiments and 90 points (a facile reference won 42 % of
// them, 70 % with 5 and 80).
