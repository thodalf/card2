// What keeps a player busy once the campaign and the quests of the day are
// done: the problem of the day, the event of the week, the endless tower, the
// hard mode of the campaign, and the achievements. Pure: no React, no storage.
//
// All of it is kept in one sub-object of the progress, `progress.more`
// (normalizeMore / mergeMore, called by progress.js):
//   life    {event: n}   what the account has done since it began (the events
//                        the quests are fed with, and a few of this file)
//   ach     {id: tier}   the tiers of each achievement already paid
//   puzzle  {day, tries, streak, total}  the problem of the day
//   weekly  {week, won}  the event of the week
//   tower   {floor, best}
//   hard    {won: [stage ids], paid: [chapter ids]}
//
// Like the campaign, an opponent of this file is the Solo bot with a face: a
// stage-shaped object (campaign.js) that newGame arms Player 2 with. What
// tells these matches apart is `stage.kind` ('weekly', 'tower', 'hard'), kept
// in the game as `game.challenge`.
//
// What it pays, against the economy described in CLAUDE.md (about 50 coins a
// day for an occasional player, 110 for an assiduous one): the problem of the
// day 8 to 12 coins, the event of the week 60 coins and a booster once a week,
// the tower 8 to 40 coins a floor the first time it is passed, the hard mode
// 12 coins an opponent and 60 a chapter, once; the achievements 155 coins and
// a booster each over their three tiers, the last of which takes months.
import { STAGES, CHAPTERS, chapterStages, stageWon, seasonStages, seasonDone } from './campaign.js'
import { freshRuns, normalizeRun, normalizeRuns, mergeRuns, mergeRun } from './expedition.js'

const DAY_MS = 24 * 60 * 60 * 1000
const num = (v, d = 0) => (Number.isFinite(v) ? v : d)
const whole = v => Math.max(0, Math.floor(num(v)))

// ── Days and weeks, as numbers ────────────────────────────────────────────
// The player's own calendar (local time), like the quests: day 0 is the 1st of
// January 1970, a week starts on Monday.
export function dayNumber(now = Date.now()) {
  const d = new Date(now)
  return Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / DAY_MS)
}
export const weekNumber = (now = Date.now()) => Math.floor((dayNumber(now) + 3) / 7)

// A seeded shuffle (mulberry32), for what must be the same for every player on
// a given day.
function shuffled(n, seed) {
  let a = seed >>> 0
  const random = () => { a = (a + 0x6D2B79F5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
  const list = Array.from({ length: n }, (_, i) => i)
  for (let i = n - 1; i > 0; i--) { const j = Math.floor(random() * (i + 1)); [list[i], list[j]] = [list[j], list[i]] }
  return list
}

// ── The problem of the day ────────────────────────────────────────────────
// One puzzle of the bank (puzzles.js) a day, the same for everybody: the bank
// is gone through in a shuffled order, shuffled again at each pass.
export function puzzleIndex(day, count) {
  if (!count) return -1
  const pass = Math.floor(day / count), at = ((day % count) + count) % count
  return shuffled(count, 7919 * (pass + 1))[at]
}
export const PUZZLE_REWARD = 8, PUZZLE_FIRST_TRY = 4, PUZZLE_STREAK = 7
export const puzzleSolvedToday = (m, day) => m.puzzle.day === day
export const puzzleTriesToday = (m, day) => (m.puzzle.tries.day === day ? m.puzzle.tries.n : 0)
// An attempt that did not reach the goal.
export const puzzleMiss = (m, day) => (puzzleSolvedToday(m, day) ? m : { ...m, puzzle: { ...m.puzzle, tries: { day, n: puzzleTriesToday(m, day) + 1 } } })
// Solved: the coins (more at the first attempt), and a booster every
// PUZZLE_STREAK days in a row. Once a day.
export function puzzleSolve(m, day) {
  if (puzzleSolvedToday(m, day)) return { m, reward: null }
  const first = puzzleTriesToday(m, day) === 0
  const streak = m.puzzle.day === day - 1 ? m.puzzle.streak + 1 : 1
  const reward = { coins: PUZZLE_REWARD + (first ? PUZZLE_FIRST_TRY : 0), boosters: streak % PUZZLE_STREAK === 0 ? 1 : 0, first, streak }
  return { m: lifeEvent({ ...m, puzzle: { day, tries: m.puzzle.tries, streak, total: m.puzzle.total + 1 } }, 'puzzle'), reward }
}
// The run of days as it stands today (a day missed ends it).
export const puzzleStreak = (m, day) => (m.puzzle.day >= day - 1 ? m.puzzle.streak : 0)

// ── The event of the week ─────────────────────────────────────────────────
// A match against the bot with the setup changed, never the rules: other
// action cards for both sides (`mine`: the player's own, in place of the usual
// hand), an opponent with a deck out of the ordinary. One a week, the same
// for everybody, in the order of this list. The first win of the week pays
// WEEKLY_REWARD; it can be played again for nothing.
// Measured like the ladder of the campaign (a reference bot of each level in
// the player's seat, 100 matches a figure): the table is at the end of the file.
const USUAL = ['block', 'block', 'switch', 'push']
const W = (id, name, rule, chapter, foe, mine, lines) => ({ id, name, rule, chapter, foe, mine, lines })
const foe = (name, title, portrait, level, style, cards, points, powers) => ({ name, title, portrait, level, style, cards, points, powers })
export const WEEKLY_EVENTS = [
  W('barrages', 'La semaine des Barrages', 'Quatre Barrages dans chaque camp, et rien d\'autre.', 'cendres',
    foe('Kragg', 'Arbalétrier du rempart', 'orc_arbaletrier.jpg', 'normal', 'defensif', 9, 190, ['block', 'block', 'block', 'block']), ['block', 'block', 'block', 'block'],
    ['Quatre murs chacun. Voyons qui enfermera l\'autre le premier.', 'Tu bâtis mieux que mes maçons.', 'Te voilà emmuré.']),
  W('nu', 'Sans filet', 'Aucune carte action, pour personne : seuls les régiments comptent.', 'lisiere',
    foe('Maud', 'Herboriste', 'foret_herboriste.jpg', 'difficile', 'equilibre', 9, 190, []), [],
    ['Pas de tours de passe-passe cette semaine. Rien que la terre et ce qu\'on y plante.', 'Tu connais ton terrain.', 'Il te manquait tes cartes, on dirait.']),
  W('horde', 'La horde', 'L\'adversaire aligne dix régiments et trois Déplacements.', 'cendres',
    foe('Dhum', 'Tambour de guerre', 'orc_tambour.jpg', 'normal', 'agressif', 10, 200, ['block', 'push', 'push', 'push']), null,
    ['Nous sommes dix, et nous ne tenons pas en place. Combien es-tu ?', 'Dix, et pas un debout. Respect.', 'La horde passe toujours.']),
  W('geants', 'Les géants', 'Cinq régiments seulement en face, mais énormes.', 'cour',
    foe('Braséor', 'Le Premier Signataire', 'dragon.jpg', 'normal', 'equilibre', 5, 225, ['block', 'push']), null,
    ['Cinq suffisent, quand chacun vaut une armée.', 'Les petits nombres ont raison des grands. Bien.', 'Écrasé.']),
  W('danse', 'La danse des régiments', 'Deux Déplacements et deux Rotations dans chaque camp.', 'marches',
    foe('Aëlys', 'Danseuse de lames', 'foret_lames.jpg', 'difficile', 'agressif', 9, 190, ['push', 'push', 'switch', 'switch']), ['push', 'push', 'switch', 'switch'],
    ['Rien ne tient en place cette semaine. Suis le rythme.', 'Tu danses mieux que moi.', 'Un faux pas, et tout s\'écroule.']),
  W('renforts', 'Les renforts', 'Deux Amplifications et deux Rappels dans chaque camp.', 'remparts',
    foe('Bertrand', 'Garde du guet', 'homme_garde.jpg', 'difficile', 'defensif', 9, 190, ['buff', 'buff', 'recall', 'recall']), ['buff', 'buff', 'recall', 'recall'],
    ['Mes hommes se relèvent toujours. Les tiens ?', 'Une armée qui dure. Je m\'incline.', 'On ne gagne pas contre ceux qui reviennent.']),
  W('maitre', 'Le duel du maître', 'Aucun changement, sauf l\'adversaire : il joue au niveau Expert.', 'remparts',
    foe('Sire Aymeric', 'Chevalier de la garde royale', 'homme_chevalier.jpg', 'expert', 'equilibre', 8, 150, USUAL), null,
    ['Pas d\'artifice. Montre-moi ce que tu sais.', 'Voilà un adversaire.', 'Reviens la semaine prochaine.']),
  W('siege', 'Le siège', 'L\'adversaire a six Barrages ; vous avez trois Déplacements et une Rotation.', 'cour',
    foe('Morvan', 'Mage de la tour', 'mage.jpg', 'normal', 'defensif', 9, 190, ['block', 'block', 'block', 'block', 'block', 'block']), ['push', 'push', 'push', 'switch'],
    ['Mes murs ne tombent pas. Essaie donc de passer.', 'La brèche est ouverte.', 'Les murs tiennent.']),
]
export const WEEKLY_REWARD = { coins: 60, boosters: 1 }
export const weeklyEvent = week => WEEKLY_EVENTS[((week % WEEKLY_EVENTS.length) + WEEKLY_EVENTS.length) % WEEKLY_EVENTS.length]
export const weeklyStage = ev => ({
  id: `weekly:${ev.id}`, kind: 'weekly', chapter: ev.chapter, name: ev.foe.name, title: ev.foe.title, portrait: ev.foe.portrait,
  level: ev.foe.level, style: ev.foe.style, deck: { cards: ev.foe.cards, points: ev.foe.points }, powers: ev.foe.powers, mine: ev.mine,
  goals: [], reward: WEEKLY_REWARD, intro: ev.lines[0], win: ev.lines[1], lose: ev.lines[2], event: ev,
})
export const weeklyWon = (m, week) => m.weekly.week === week && m.weekly.won
export function weeklyWin(m, week) {
  if (weeklyWon(m, week)) return { m, reward: null }
  return { m: lifeEvent({ ...m, weekly: { week, won: true } }, 'weeklyWon'), reward: WEEKLY_REWARD }
}

// ── The endless tower ─────────────────────────────────────────────────────
// Floor after floor against an opponent that is harder each time: its level,
// its deck (towerDeck) and one more action card every five floors. There is
// no top: the question is how high. A defeat sends back to the last landing
// (floors 1, 6, 11...: every TOWER_LANDING floors); a floor pays the first
// time it is passed (towerReward), so that coming down and climbing again
// pays nothing. Opened by the end of the campaign.
export const TOWER_LANDING = 5
const TOWER_EXTRA = ['push', 'block', 'switch', 'push', 'block', 'buff']
// Three flights: a warm-up at the normal level; the difficile level with a
// deck that takes 6 points a floor; from floor 16 the expert level, which
// starts again from a lighter deck (the step between the two levels is worth
// about 50 points) and takes 3 points a floor, a ninth regiment at floor 30, a
// tenth at 40. The figures are in the table at the end of the file.
// The faces of the tower are the opponents of the first season, and it opens
// when that season is finished: the second one was added to the ladder later
// and changes neither who stands on a floor nor who had the tower open.
const TOWER_FACES = seasonStages(1)
function towerDeck(floor) {
  if (floor < 4) return { level: 'normal', cards: 7, points: 133 + 7 * floor }
  if (floor < 16) return { level: 'difficile', cards: 8, points: 160 + 6 * (floor - 4) }
  const cards = floor < 30 ? 8 : floor < 40 ? 9 : 10
  return { level: 'expert', cards, points: Math.min(cards * 56, 176 + 3 * (floor - 16)) }
}
export function towerStage(floor) {
  floor = Math.max(1, Math.floor(floor))
  const model = TOWER_FACES[(floor * 11 + 3) % TOWER_FACES.length] // (11 shares no factor with the 35 opponents: every face comes round)
  const { level, cards, points } = towerDeck(floor)
  const powers = [...USUAL, ...TOWER_EXTRA.slice(0, Math.min(TOWER_EXTRA.length, Math.floor(floor / 5)))]
  return {
    id: `tower:${floor}`, kind: 'tower', floor, chapter: model.chapter, name: model.name, title: `Gardien de l'étage ${floor}`, portrait: model.portrait,
    level, style: model.style, deck: { cards, points }, powers, mine: null, goals: [],
    reward: towerReward(floor), intro: `Étage ${floor}. Personne ne monte plus haut sans me passer sur le corps.`,
    win: 'Monte. Le suivant t\'attend.', lose: 'Redescends reprendre ton souffle.',
  }
}
export const towerReward = floor => ({ coins: Math.min(40, 6 + 2 * floor), boosters: floor % TOWER_LANDING === 0 ? 1 : 0 })
export const towerLanding = floor => Math.max(1, floor - ((floor - 1) % TOWER_LANDING))
export const towerOpen = campaign => seasonDone(campaign, 1)
// A floor won: the next one, and its reward if it had never been passed.
export function towerWin(m) {
  const floor = m.tower.floor, fresh = floor > m.tower.best
  const next = { ...m, tower: { floor: floor + 1, best: Math.max(m.tower.best, floor) } }
  return { m: fresh ? lifeEvent(next, 'towerFloor') : next, reward: fresh ? towerReward(floor) : null, floor }
}
export const towerLoss = m => (towerLanding(m.tower.floor) === m.tower.floor ? m : { ...m, tower: { ...m.tower, floor: towerLanding(m.tower.floor) } })

// ── The hard mode of the campaign ─────────────────────────────────────────
// The opponents of a chapter once more, playing a level higher with the same
// deck and the same action cards (more points or one more card on top of the
// level put the last chapters out of reach: the table at the end of the file).
// It opens chapter by chapter, when the five
// opponents of the chapter are beaten; it has no stars, no goals and does not
// move the reputation (it is not adapted to it either): an opponent is beaten
// or it is not. HARD_STAGE pays the first win, HARD_CHAPTER the five of a
// chapter. Measured like the ladder: the table is at the end of the file.
const HARD_LEVEL = { facile: 'normal', normal: 'difficile', difficile: 'expert', expert: 'expert', maitre: 'maitre' }
export const HARD_STAGE = { coins: 12 }, HARD_CHAPTER = { coins: 60, boosters: 1 }
export function hardStage(stage) {
  return { ...stage, kind: 'hard', level: HARD_LEVEL[stage.level] || stage.level, goals: [], reward: HARD_STAGE, mine: null }
}
// (a chapter whose opponents all play at expert or over, like those of the
// second and third seasons, has no hard mode. Expert played one level higher,
// at maitre, was measured for the first two chapters of the third season, the
// table in campaign.js, and is not offered.)
export const hardOpen = (campaign, chapterId) => chapterStages(chapterId).every(s => stageWon(campaign, s.id)) && chapterStages(chapterId).some(s => HARD_LEVEL[s.level] !== s.level)
export const hardWon = (m, stageId) => m.hard.won.includes(stageId)
export const hardCount = (m, chapterId) => chapterStages(chapterId).filter(s => hardWon(m, s.id)).length
export const hardTotal = m => STAGES.filter(s => hardWon(m, s.id)).length
// A win: what it pays (the opponent the first time, the chapter once its five are beaten).
export function hardWin(m, stage) {
  let coins = 0, boosters = 0, first = false, chapter = false
  let hard = m.hard
  if (!hard.won.includes(stage.id)) { hard = { ...hard, won: [...hard.won, stage.id] }; coins += HARD_STAGE.coins; first = true }
  if (!hard.paid.includes(stage.chapter) && chapterStages(stage.chapter).every(s => hard.won.includes(s.id))) {
    hard = { ...hard, paid: [...hard.paid, stage.chapter] }; coins += HARD_CHAPTER.coins; boosters += HARD_CHAPTER.boosters; chapter = true
  }
  const next = hard === m.hard ? m : { ...m, hard }
  return { m: first ? lifeEvent(next, 'hardWon') : next, reward: coins || boosters ? { coins, boosters } : null, first, chapter }
}

// ── What the account has done, and the achievements ───────────────────────
// `life` counts the events the quests are fed with (progress.js reports them
// here too) and those of this file. An achievement is a counter read against
// three tiers; each tier is paid once (ACH_REWARDS), the last with a booster.
// `seed`: what was known before the counters existed (the wins of the stats,
// the opponents of the campaign already beaten), so that an old account does
// not start from nothing.
export const lifeEvent = (m, event, n = 1) => (n > 0 ? { ...m, life: { ...m.life, [event]: (m.life[event] || 0) + n } } : m)
const A = (id, name, text, event, tiers) => ({ id, name, text, event, tiers })
export const ACHIEVEMENTS = [
  A('veteran', 'Vétéran', 'Gagner {n} parties', 'won', [10, 50, 200]),
  A('bourreau', 'Fléau des régiments', 'Détruire {n} régiments adverses', 'kill', [25, 150, 600]),
  A('stratege', 'Stratège', 'Détruire {n} régiments grâce à un Soutien', 'supportKill', [5, 30, 120]),
  A('geolier', 'Geôlier', 'Réussir {n} Encerclements', 'encircle', [3, 15, 60]),
  A('tacticien', 'Tacticien', 'Jouer {n} cartes action', 'power', [20, 100, 400]),
  A('batisseur', 'Bâtisseur', 'Poser {n} Barrages', 'block', [10, 50, 200]),
  A('conquerant', 'Conquérant', 'Battre {n} fois l\'IA en Normal ou plus', 'wonHard', [5, 25, 100]),
  A('invaincu', 'Armée intacte', 'Gagner {n} parties en gardant au moins 4 régiments', 'wonKeep', [3, 15, 50]),
  A('heros', 'Héros de la Charte', 'Gagner {n} combats de la campagne', 'campaignWon', [5, 20, 35]),
  A('duelliste', 'Duelliste', 'Jouer {n} parties en ligne', 'onlinePlayed', [5, 25, 100]),
  A('collectionneur', 'Collectionneur', 'Ouvrir {n} boosters', 'booster', [5, 25, 100]),
  A('alchimiste', 'Alchimiste', 'Tenter {n} fusions', 'fuse', [3, 15, 50]),
  A('brillant', 'Chasseur de brillantes', 'Obtenir {n} cartes brillantes', 'foil', [1, 5, 20]),
  A('enigmes', 'Esprit vif', 'Résoudre {n} problèmes du jour', 'puzzle', [5, 30, 100]),
  A('semaines', 'Champion de la semaine', 'Remporter {n} événements de la semaine', 'weeklyWon', [1, 5, 20]),
  A('grimpeur', 'Grimpeur', 'Passer {n} étages de la tour', 'towerFloor', [5, 15, 30]),
  // (added on 2026-12-29 with chapters XIII and XIV: counters that were kept
  // already, and two new ones, forge and runAct, reported by App.jsx)
  A('gardien', 'Gardien des cinq lignes', 'Gagner {n} combats de la campagne', 'campaignWon', [45, 60, 75]),
  A('acharne', 'Sans pitié', 'Gagner {n} combats de la campagne en Difficile', 'hardWon', [5, 15, 35]),
  A('faucheur', 'Sans quartier', 'Gagner {n} parties par élimination', 'wonElim', [5, 25, 100]),
  A('architecte', 'Architecte', 'Gagner {n} parties avec un deck construit', 'wonDeck', [10, 50, 200]),
  A('assaillant', 'Assaillant', 'Lancer {n} attaques', 'attack', [50, 300, 1000]),
  A('manoeuvrier', 'Manœuvrier', 'Déplacer {n} régiments', 'move', [50, 300, 1000]),
  A('forgeron', 'Forgeron', 'Forger les angles de {n} cartes', 'forge', [2, 8, 20]),
  A('explorateur', 'Explorateur', "Terminer {n} actes de l'Expédition", 'runAct', [2, 8, 25]),
]
export const ACH_TIERS = ['Bronze', 'Argent', 'Or']
export const ACH_REWARDS = [{ coins: 15, boosters: 0 }, { coins: 40, boosters: 0 }, { coins: 100, boosters: 1 }]
export const achInfo = id => ACHIEVEMENTS.find(a => a.id === id) || null
export const achValue = (m, a, seed) => Math.max(m.life[a.event] || 0, (seed && seed[a.event]) || 0)
// {value, paid (tiers paid), reached (tiers reached), due (a tier to claim), goal (the next one, or the last)}
export function achState(m, a, seed) {
  const value = achValue(m, a, seed)
  const paid = Math.min(a.tiers.length, whole(m.ach[a.id]))
  const reached = a.tiers.filter(t => value >= t).length
  return { value, paid, reached, due: reached > paid, goal: a.tiers[Math.min(a.tiers.length - 1, paid)], done: paid >= a.tiers.length }
}
// The next tier of an achievement, one at a time.
export function achClaim(m, id, seed) {
  const a = achInfo(id)
  if (!a) return { m, reward: null }
  const st = achState(m, a, seed)
  if (!st.due) return { m, reward: null }
  return { m: { ...m, ach: { ...m.ach, [id]: st.paid + 1 } }, reward: ACH_REWARDS[st.paid], tier: st.paid }
}
export const achDueCount = (m, seed) => ACHIEVEMENTS.filter(a => achState(m, a, seed).due).length
export const achPaidCount = m => ACHIEVEMENTS.reduce((n, a) => n + Math.min(a.tiers.length, whole(m.ach[a.id])), 0)

// ── The object ────────────────────────────────────────────────────────────
export const freshMore = () => ({
  life: {}, ach: {},
  puzzle: { day: -1, tries: { day: -1, n: 0 }, streak: 0, total: 0 },
  weekly: { week: -1, won: false },
  tower: { floor: 1, best: 0 },
  hard: { won: [], paid: [] },
  // (the Expedition, expedition.js: the run in progress, null when none, and what outlives it)
  run: null, runs: freshRuns(),
})
const counters = raw => Object.fromEntries(Object.entries(raw && typeof raw === 'object' ? raw : {}).filter(([k, v]) => typeof k === 'string' && Number.isFinite(v) && v > 0).map(([k, v]) => [k, Math.floor(v)]))
const ids = (raw, ok) => Array.from(new Set(Object.values(raw || {}).filter(x => typeof x === 'string' && ok(x))))
// (a run that was put away is not kept, and the count of runs never trails the run held)
const fixedRun = (run, runs) => ({ run: run && run.n > runs.done ? run : null, runs: run && run.n > runs.n ? { ...runs, n: run.n } : runs })
export function normalizeMore(raw) {
  if (!raw || typeof raw !== 'object') return freshMore()
  return {
    life: counters(raw.life),
    ach: Object.fromEntries(Object.entries(counters(raw.ach)).filter(([id]) => achInfo(id)).map(([id, n]) => [id, Math.min(3, n)])),
    puzzle: { day: num(raw.puzzle?.day, -1), tries: { day: num(raw.puzzle?.tries?.day, -1), n: whole(raw.puzzle?.tries?.n) }, streak: whole(raw.puzzle?.streak), total: whole(raw.puzzle?.total) },
    weekly: { week: num(raw.weekly?.week, -1), won: !!raw.weekly?.won },
    tower: { floor: Math.max(1, whole(raw.tower?.floor)), best: whole(raw.tower?.best) },
    hard: { won: ids(raw.hard?.won, id => STAGES.some(s => s.id === id)), paid: ids(raw.hard?.paid, id => CHAPTERS.some(c => c.id === id)) },
    ...fixedRun(normalizeRun(raw.run), normalizeRuns(raw.runs)),
  }
}
// Two copies of one account (this device, the cloud). What only ever grows is
// a union or the higher of the two, so that nothing is paid twice from two
// devices and nothing won as a guest is lost: the counters, the tiers paid,
// the best floor, the hard mode. The day's problem and the week's event come
// from the copy that is further on; the floor of the tower from the copy
// written last (`latest`, one of the two); the run of the Expedition is told
// by its number (mergeRun in expedition.js).
export function mergeMore(a, b, latest = a) {
  const high = (x, y) => Object.fromEntries([...new Set([...Object.keys(x), ...Object.keys(y)])].map(k => [k, Math.max(x[k] || 0, y[k] || 0)]))
  return {
    life: high(a.life, b.life), ach: high(a.ach, b.ach),
    puzzle: a.puzzle.day !== b.puzzle.day ? (a.puzzle.day > b.puzzle.day ? a.puzzle : b.puzzle) : (a.puzzle.total >= b.puzzle.total ? a.puzzle : b.puzzle),
    weekly: a.weekly.week !== b.weekly.week ? (a.weekly.week > b.weekly.week ? a.weekly : b.weekly) : { week: a.weekly.week, won: a.weekly.won || b.weekly.won },
    tower: { floor: Math.max(1, latest.tower.floor), best: Math.max(a.tower.best, b.tower.best) },
    hard: { won: Array.from(new Set([...a.hard.won, ...b.hard.won])), paid: Array.from(new Set([...a.hard.paid, ...b.hard.paid])) },
    runs: mergeRuns(a.runs, b.runs), run: mergeRun(latest.run, (latest === a ? b : a).run, mergeRuns(a.runs, b.runs)),
  }
}

// ── What these challenges are worth (self-play) ───────────────────────────
// Measured like the ladder of the campaign: a reference bot of a level plays
// the player's seat with a random 200-point deck (and the action cards the
// challenge gives it), the figure is the share of matches it wins. To be
// measured again after a rule change, an engine change or a change of
// DIFFICULTY, with the ladder (the scripts are the ladder's, with the
// player's own action cards added).
//
// The events of the week (100 matches a figure; maitre 200):
//              reference:  normal  difficile  expert
//   barrages                 51 %     85 %     95 %
//   nu                       10 %     47 %     73 %
//   horde                    20 %     51 %     67 %
//   geants                   35 %     74 %     94 %
//   danse                     8 %     58 %     56 %
//   renforts                  9 %     55 %     70 %
//   maitre                   17 %     52 %     81 %
//   siege                    54 %     87 %     93 %
// (maitre was first 9 regiments and 180 points: 5 %, 12 %, 40 %.)
// (renforts measured again on 2026-12-29, when the Amplification came to give
// back the worn faces only, under the count on the points, 200 matches:
// normal 6 %, difficile 46 %.)
//
// The tower (floors 1 to 15: 100 matches a figure; from 16: 200):
//   floor    reference:  difficile  expert
//     1                     96 %     99 %
//     3                     96 %    100 %
//     4                     75 %     89 %
//     6                     55 %     70 %
//     8                     52 %     73 %
//    10                     42 %     58 %
//    12                     41 %     59 %
//    14                     25 %     51 %
//    15                     31 %     44 %
//    16                     21 %     46 %
//    18                     19 %     44 %
//    20                      7 %     25 %
//    22                     11 %     26 %
//    24                      9 %     14 %
//    26                      7 %     17 %
//    28                      4 %     16 %
//    30                      0 %      3 %
//    36                      1 %      2 %
// So the tower has no top but it has a wall: a random deck played at the
// expert level stops around floor 28, and the ninth regiment of floor 30
// closes it. What goes higher is a built deck. Two curves were tried before:
// the expert level from floor 13 with 10 regiments (0 to 2 % at once), and an
// expert flight starting at 190 points with 4 a floor (3 % and 30 % at floor
// 16, against 31 % and 44 % at floor 15: a step and not a slope).
//
// The hard mode (100 matches a figure; the reference in the player's seat):
//                 difficile  expert                  difficile  expert
//   pim             100 %    100 %     ilwen            46 %     66 %
//   lueur           100 %    100 %     linaelle         15 %     47 %
//   brindille        99 %    100 %     faera            18 %     41 %
//   maud            100 %    100 %     ormeline         23 %     45 %
//   sylas            87 %     99 %     aelys            54 %     76 %
//   odon            100 %    100 %     colin            26 %     53 %
//   liselle          94 %    100 %     godefroy         11 %     32 %
//   hilda            95 %    100 %     anselme          25 %     39 %
//   bram             23 %     51 %     morvan           15 %     40 %
//   torvald          85 %     96 %     aymeric          16 %     23 %
//   grask            55 %     68 %     alderic          46 %     70 %
//   ysha             48 %     64 %     bertrand         32 %     45 %
//   dhum             44 %     67 %     corbin           17 %     25 %
//   morgash          32 %     40 %     isaure            5 %     24 %
//   kragg            58 %     74 %     solene            8 %     24 %
//   nerys            50 %     65 %     braseor           4 %      8 %
//   sorrel           35 %     53 %
//   varka            55 %     79 %
//   vespera          16 %     41 %
// Two heavier versions were measured and dropped. With one more Déplacement
// on top of the level, the expert reference fell to 18 % against aymeric and
// under 30 % against ten opponents. With 10 % more points as well, the last
// two chapters were at 0 to 5 % (braseor 0 %, solene 1 %, isaure 5 %).
