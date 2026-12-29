// The Expedition: a game beside the game, in the manner of a roguelike. One
// attempt (a "run") is a road of three acts walked with a troop of its own,
// which starts weak and is made again along the way. Pure: no React, no
// storage, no random number of its own (the caller hands over `gen`).
//
// Nothing here is a rule of the board: a fight is an ordinary match against
// the Solo bot with a face (a stage-shaped object of kind 'run', like the
// challenges of extras.js), in which Player 1 holds the regiments of the run
// (`stage.hand`, built by App.jsx from runFightCards) and its action cards
// (`stage.mine`). Everything the road gives acts on what a fight starts with
// or on what happens between two fights, never on how a fight is played.
//
// What a run is made of:
//   - the troop has places (run.slots, RUN_MAX_SLOTS at most). A regiment won
//     fills a free place or takes the place of another; a place is won against
//     the boss of an act.
//   - wear stays from one fight to the next: a regiment keeps the faces it
//     has (`v`) under the ones it was dealt with (`b`); one that was destroyed
//     comes back at half of them. A win gives every worn face 1 point back, a
//     boss beaten heals everything, a camp heals everything or forges one
//     regiment (+1 on its eight faces).
//   - a defeat costs one point of morale; the troop falls back whole and the
//     road goes on without the spoils (the boss of an act has to be beaten);
//     at 0 the expedition is over.
//   - what makes two runs differ (the second version, asked for because the
//     first one "n'est pas très fun"): the trophies (RELICS: each changes the
//     whole road, an elite and a boss leave one to choose among three), the
//     gold of the road (run.gold, won in fights, spent at the merchant and in
//     encounters; it is not the coins of the game), the merchant (a node of
//     kind 'shop'), the encounters (EVENTS, a node of kind 'event': a page of
//     text and two or three ways out, each with its price), and the elites'
//     twists (TWISTS: another shape of the same army).
//
// A run is kept in the progress, `progress.more.run` (null when none), and
// what outlives it in `progress.more.runs`.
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
export const RUN_ROWS = 5          // the choices of an act before its boss
export const RUN_ACTS = 3
export const RUN_POWERS = 4        // the action cards a run holds at most
// (the five kinds the road gives: Brèche, Serment and Relève, added to the
// decks later, are not found on it, its opponents having been sized without them)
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
// for each act of a run. The first row is always a fight, a camp is never more
// than two rows away, and every row but the first leaves a way round a fight.
const SHAPES = [
  [['combat', 'combat'], ['event', 'combat'], ['elite', 'camp'], ['shop', 'combat'], ['camp', 'elite']],
  [['combat', 'combat'], ['combat', 'event'], ['shop', 'elite'], ['camp', 'event'], ['elite', 'combat']],
  [['combat', 'combat'], ['elite', 'event'], ['camp', 'combat'], ['event', 'shop'], ['camp', 'elite']],
]
// The twist of an elite: another shape of the army it was sized with.
export const TWISTS = [
  { id: 'horde', name: 'La horde', text: 'Deux régiments de plus, chacun plus faible.' },
  { id: 'colosses', name: 'Les colosses', text: 'Deux régiments de moins, chacun plus fort.' },
  { id: 'sapeurs', name: 'Les sapeurs', text: 'Un Barrage de plus dans sa main.' },
  { id: 'veterans', name: 'Les vétérans', text: 'Des régiments aguerris : quelques points de plus.' },
]
// (regiments more or less, and what its points are multiplied by: sized with RUN_FOES)
export const TWIST_SHAPE = { horde: [2, 0.84], colosses: [-2, 1.2], veterans: [0, 1.06] }
export const twistById = id => TWISTS.find(t => t.id === id) || null
// The opponents, act by act. `combat`: [level, regiments, points on the first
// row, points more a row]; `elite` and `boss`: [level, regiments, points];
// then the action cards of each. See the table at the end of the file.
export const RUN_FOES = [
  { combat: ['facile', 5, 80, 6], elite: ['normal', 6, 90], boss: ['normal', 6, 100], powers: { combat: ['block'], elite: ['block', 'push'], boss: ['block', 'push'] } },
  { combat: ['normal', 7, 160, 6], elite: ['difficile', 8, 170], boss: ['difficile', 8, 198], powers: { combat: ['block', 'push'], elite: ['block', 'switch', 'push'], boss: ['block', 'switch', 'push'] } },
  { combat: ['expert', 9, 222, 6], elite: ['expert', 10, 244], boss: ['expert', 10, 284], powers: { combat: ['block', 'switch', 'push'], elite: ['block', 'block', 'switch', 'push'], boss: ['block', 'block', 'switch', 'push', 'recall'] } },
]
// The regiments a win offers: their points, by act and by kind of node.
export const RUN_LOOT = [
  { combat: [16, 20], elite: [20, 24], boss: [22, 26] },
  { combat: [20, 25], elite: [25, 30], boss: [28, 32] },
  { combat: [26, 31], elite: [31, 36], boss: [34, 38] },
]
export const RUN_ACT_REWARD = [{ coins: 15, boosters: 0 }, { coins: 25, boosters: 0 }, { coins: 40, boosters: 1 }]
// The gold of the road a win brings, by act and by kind of node.
export const RUN_GOLD = [
  { combat: [18, 24], elite: [32, 40], boss: [50, 60] },
  { combat: [22, 30], elite: [40, 50], boss: [62, 74] },
  { combat: [26, 36], elite: [48, 60], boss: [80, 90] },
]

// ── The trophies ──────────────────────────────────────────────────────────
// Each one changes the whole road from the moment it is taken. `rare`: sold
// dearer. Where each one acts: has(run, id) in this file.
export const RELICS = [
  { id: 'enclume', name: 'Enclume de campagne', text: 'Au camp, forger un régiment soigne aussi toute la troupe.' },
  { id: 'herbes', name: 'Sacoche d\'herbes', text: 'Après une victoire, chaque valeur entamée reprend 2 points au lieu de 1.' },
  { id: 'etendard', name: 'Étendard ancien', text: 'Un point de moral de plus, tout de suite et pour toute la route.' },
  { id: 'talisman', name: 'Talisman du rempart', text: 'La prochaine défaite ne coûte pas de moral. Il se brise ensuite.' },
  { id: 'bourse', name: 'Bourse cousue d\'or', text: 'Moitié plus d\'écus à chaque gain.' },
  { id: 'longuevue', name: 'Longue-vue', text: 'Une victoire propose quatre régiments au lieu de trois.' },
  { id: 'aiguisoir', name: 'Pierre à aiguiser', text: 'En combat, +1 sur les quatre côtés de chaque régiment.', rare: true },
  { id: 'fanion', name: 'Fanion du cadet', text: 'En combat, votre régiment le plus faible gagne +2 sur ses huit valeurs.' },
  { id: 'cor', name: 'Cor de ralliement', text: 'Un Rappel de plus dans votre main à chaque combat.' },
  { id: 'belier', name: 'Bélier de siège', text: 'Un Déplacement de plus dans votre main à chaque combat.', rare: true },
  { id: 'pieux', name: 'Fagot de pieux', text: 'Un Barrage de plus dans votre main à chaque combat.' },
  { id: 'espion', name: 'L\'espion', text: 'L\'adversaire commence chaque combat avec une carte action de moins.' },
  { id: 'effroi', name: 'Masque d\'effroi', text: 'L\'adversaire aligne un régiment de moins.', rare: true },
  { id: 'brancard', name: 'Brancards', text: 'Un régiment détruit revient aux trois quarts de ses valeurs, au lieu de la moitié.' },
  { id: 'sceau', name: 'Sceau du marchand', text: 'Tout coûte un quart de moins chez le marchand.' },
]
export const relicById = id => RELICS.find(r => r.id === id) || null
const has = (run, id) => run.relics.includes(id)
// (the action cards a trophy adds to the hand of every fight)
const RELIC_POWERS = { cor: 'recall', belier: 'push', pieux: 'block' }
const SIDES = [1, 3, 4, 6] // top, left, right, bottom among RUN_FACES

// ── The merchant ──────────────────────────────────────────────────────────
// What it sells, in gold of the road: a regiment at RUN_SHOP.card times its
// points, an action card, a trophy, the care of the whole troop, the forge.
export const RUN_SHOP = { card: 2, power: 45, relic: 120, rare: 160, heal: 25, forge: 40 }
export const shopPrice = (run, base) => Math.max(1, Math.round(base * (has(run, 'sceau') ? 0.75 : 1)))
export const relicPrice = (run, id) => shopPrice(run, relicById(id)?.rare ? RUN_SHOP.rare : RUN_SHOP.relic)

// ── The encounters ────────────────────────────────────────────────────────
// A page of text and its ways out. `need`: what a way out asks for ('gold:n',
// 'morale' = a point of morale to lose, 'hurt' = a point of morale to win
// back, 'four' = four regiments at least). `out`: what is said afterwards (ok,
// or good / bad when it is a gamble). What each one does: runEventChoose.
export const EVENTS = [
  { id: 'deserteur', title: 'Le déserteur', text: 'Un soldat du camp d\'en face sort du bois, les mains levées. Il demande à changer de bannière.', options: [
    { id: 'recruit', label: 'L\'accueillir', text: 'Un régiment rejoint la troupe.' },
    { id: 'ransom', label: 'Le rançonner', text: '20 écus.', out: { ok: 'Il vide ses poches et file sans se retourner.' } },
  ] },
  { id: 'sanctuaire', title: 'Le sanctuaire', text: 'Une chapelle de pierre au bord de la route. Les cierges brûlent encore.', options: [
    { id: 'pray', label: 'Prier', text: 'Un point de moral revient.', need: 'hurt', out: { ok: 'La troupe repart le cœur plus léger.' } },
    { id: 'offer', label: 'Offrir 30 écus', text: 'Votre régiment le plus faible est forgé.', need: 'gold:30', out: { ok: 'Le gardien bénit les armes du plus jeune : un point de plus sur ses huit valeurs.' } },
    { id: 'pass', label: 'Passer son chemin', text: 'Rien ne se passe.', out: { ok: 'La route continue.' } },
  ] },
  { id: 'forgeron', title: 'Le forgeron ivre', text: 'Il jure qu\'il peut refaire n\'importe quelle armure avant l\'aube. Son marteau tremble un peu.', options: [
    { id: 'trust', label: 'Lui confier un régiment', text: 'Trois chances sur cinq : +1 sur ses huit valeurs. Sinon : -1.', out: { good: 'Du bel ouvrage : un point de plus sur ses huit valeurs.', bad: 'Il a tout gâché : un point de moins sur ses huit valeurs.' } },
    { id: 'pass', label: 'Passer son chemin', text: 'Rien ne se passe.', out: { ok: 'La route continue.' } },
  ] },
  { id: 'pont', title: 'Le pont gardé', text: 'Des hommes en armes barrent le seul pont. Ils demandent un péage.', options: [
    { id: 'pay', label: 'Payer 25 écus', text: 'La troupe passe sans histoire.', need: 'gold:25', out: { ok: 'Ils s\'écartent en comptant les pièces.' } },
    { id: 'force', label: 'Forcer le passage', text: 'Chaque régiment perd 1 point sur deux valeurs, et vous prenez leur caisse : 30 écus.', out: { ok: 'Le pont est à vous. La troupe en sort entamée, la caisse du péage sous le bras.' } },
  ] },
  { id: 'champ', title: 'Le vieux champ de bataille', text: 'Des tertres à perte de vue. Sous l\'herbe, le fer brille encore.', options: [
    { id: 'dig', label: 'Fouiller les tertres', text: 'Un trophée à choisir parmi deux, mais la troupe y laisse un point de moral.', need: 'morale' },
    { id: 'gather', label: 'Ramasser ce qui traîne', text: '25 écus.', out: { ok: 'Quelques boucles, une bourse oubliée.' } },
  ] },
  { id: 'colporteur', title: 'Le colporteur', text: 'Sa mule croule sous les ballots. Il a de tout, et il prend de tout.', options: [
    { id: 'trade', label: 'Lui céder un régiment', text: 'Votre régiment le plus faible part avec lui, contre une carte action à choisir.', need: 'four' },
    { id: 'salve', label: 'Acheter ses onguents (20 écus)', text: 'Toute la troupe est soignée.', need: 'gold:20', out: { ok: 'Tous vos régiments retrouvent leurs valeurs d\'origine.' } },
    { id: 'pass', label: 'Passer son chemin', text: 'Rien ne se passe.', out: { ok: 'La route continue.' } },
  ] },
  { id: 'tournoi', title: 'Le tournoi', text: 'Un village en fête, des lices, des paris qui volent de main en main.', options: [
    { id: 'bet', label: 'Parier 30 écus', text: 'Une chance sur deux : 45 écus de gain. Sinon la mise est perdue.', need: 'gold:30', out: { good: 'Votre champion l\'emporte : 45 écus de gain.', bad: 'Votre champion mord la poussière : la mise est perdue.' } },
    { id: 'rest', label: 'Profiter de la fête', text: 'Chaque valeur entamée reprend 1 point.', out: { ok: 'Une nuit de repos : la troupe repart mieux portante.' } },
  ] },
  { id: 'ermite', title: 'L\'ermite', text: 'Un vieil homme garde une grotte pleine de reliques. Il cherche un apprenti.', options: [
    { id: 'leave', label: 'Lui laisser un régiment', text: 'Votre régiment le plus faible reste avec lui, contre un trophée à choisir parmi trois.', need: 'four' },
    { id: 'listen', label: 'Écouter ses conseils', text: 'Chaque valeur entamée reprend 2 points.', out: { ok: 'Il soigne comme personne.' } },
  ] },
]
export const eventById = id => EVENTS.find(e => e.id === id) || null

// (mulberry32, like extras.js)
function rng(seed) {
  let a = seed >>> 0
  return () => { a = (a + 0x6D2B79F5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
}
// (the encounters of an act: another draw, so that the three acts of a run do not open on the same ones)
const mixedSeed = (seed, act) => rng((seed >>> 0) * 31 + 104729 * (act + 1))
const mixed = (list, random) => { const out = [...list]; for (let i = out.length - 1; i > 0; i--) { const j = Math.floor(random() * (i + 1)); [out[i], out[j]] = [out[j], out[i]] } return out }

// The road of one act of a run: RUN_ROWS rows of nodes {type, foe, twist,
// event}, then the boss. `foe` is the id of the campaign opponent whose face
// the node wears (null for a node that is not a fight), `twist` the twist of
// an elite, `event` the encounter of a node of that kind.
export function runMap(run, act = run.act) {
  const A = ACTS[act], random = rng((run.seed >>> 0) + 7919 * (act + 1))
  const shape = SHAPES[Math.floor(random() * SHAPES.length)]
  const faces = mixed(A.faces, random), elites = mixed(A.elites, random)
  const twists = mixed(TWISTS, random), events = mixed(EVENTS, mixedSeed(run.seed, act))
  let f = 0, e = 0, t = 0, v = 0
  const rows = shape.map(row => mixed(row, random).map(type => ({
    type,
    foe: type === 'combat' ? faces[f++ % faces.length] : type === 'elite' ? elites[e++ % elites.length] : null,
    twist: type === 'elite' ? twists[t++ % twists.length].id : null,
    event: type === 'event' ? events[v++ % events.length].id : null,
  })))
  return { rows, boss: { type: 'boss', foe: A.boss, twist: null, event: null } }
}
// What the player chooses among now: the nodes of the row, or the boss alone.
export function runNodes(run) {
  const map = runMap(run)
  return run.row < RUN_ROWS ? map.rows[run.row] : [map.boss]
}
function foeDeck(act, type, row, foes = RUN_FOES) {
  const F = foes[act], d = F[type]
  return { level: d[0], cards: d[1], points: d[2] + (type === 'combat' ? d[3] * Math.min(row, 3) : 0), powers: [...F.powers[type]] }
}
// The action cards of a fight: those of the run, and those its trophies add.
export const runFightPowers = run => [...run.powers, ...run.relics.map(id => RELIC_POWERS[id]).filter(Boolean)]
// The opponent of a node, as newGame takes it (campaign.js: a stage), after
// the twist of an elite and the trophies that weigh on the other camp. The
// player's own regiments (`hand`) are added by App.jsx, which knows what a
// card of the board is (from runFightCards).
export function runStage(run, choice, foes = RUN_FOES) {
  const node = runNodes(run)[choice]
  if (!node || !node.foe) return null
  const model = STAGES.find(s => s.id === node.foe), d = foeDeck(run.act, node.type, run.row, foes)
  const shape = TWIST_SHAPE[node.twist]
  if (shape) { d.cards = Math.max(3, d.cards + shape[0]); d.points = Math.round(d.points * shape[1]) }
  if (node.twist === 'sapeurs') d.powers.push('block')
  if (has(run, 'effroi') && d.cards > 3) { d.points = Math.round(d.points * (d.cards - 1) / d.cards); d.cards -= 1 }
  if (has(run, 'espion') && d.powers.length) d.powers.pop()
  return {
    id: `run:${run.act}:${run.row}:${choice}`, kind: 'run', node: { act: run.act, row: run.row, choice, type: node.type }, twist: node.twist,
    chapter: model.chapter, name: model.name, title: model.title, portrait: model.portrait,
    level: d.level, style: model.style, deck: { cards: d.cards, points: d.points }, powers: d.powers, mine: runFightPowers(run), goals: [],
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
  const run = { n, seed: seed >>> 0, banner: B.id, act: 0, row: 0, morale: RUN_MORALE, moraleMax: RUN_MORALE, slots: B.cards.length, cards: [], powers: [...B.powers], relics: [], gold: 0, next: 1, fights: 0, wins: 0, pending: null, fight: null, over: null }
  for (const total of B.cards) { run.cards.push(newCard(run, total, B.family, gen)); run.next++ }
  return run
}
export const runPoints = run => sum(run.cards.map(c => sum(c.v)))
export const runBasePoints = run => sum(run.cards.map(c => sum(c.b)))
export const cardWorn = c => c.v.some((x, i) => x < c.b[i])
export const runWorn = run => run.cards.filter(cardWorn).length
const healed = c => ({ ...c, v: [...c.b] })
const regen = c => ({ ...c, v: c.v.map((x, i) => (x < c.b[i] ? x + 1 : x)) })
const halved = (c, run) => ({ ...c, v: c.b.map(x => Math.floor(x * (has(run, 'brancard') ? 3 : 2) / 4)) })
const forged = c => { const b = c.b.map(x => Math.min(9, x + 1)); return { ...c, b, v: c.v.map((x, i) => Math.min(b[i], x + 1)), total: sum(b) } }
const blunted = c => { const b = c.b.map(x => Math.max(0, x - 1)); return { ...c, b, v: c.v.map((x, i) => Math.min(b[i], x)), total: sum(b) } }
const weakest = run => run.cards.reduce((k, c) => (sum(c.b) < sum(k.b) ? c : k), run.cards[0])
// The troop as a fight meets it: what the trophies add to each regiment for
// the time of the fight (never to what it is: runAfterFight takes it back).
export function runFightCards(run) {
  const cadet = has(run, 'fanion') && run.cards.length ? weakest(run).id : null
  return run.cards.map(c => {
    const up = RUN_FACES.map((_, i) => (has(run, 'aiguisoir') && SIDES.includes(i) ? 1 : 0) + (c.id === cadet ? 2 : 0))
    const b = c.b.map((x, i) => Math.min(9, x + up[i]))
    return { ...c, b, v: c.v.map((x, i) => Math.min(b[i], x + up[i])), total: sum(b) }
  })
}
// What a trophy does the moment it is taken.
function gainRelic(run, id) {
  if (!relicById(id) || has(run, id)) return run
  const next = { ...run, relics: [...run.relics, id] }
  if (id === 'etendard') { next.moraleMax = run.moraleMax + 1; next.morale = run.morale + 1 }
  return next
}
const gained = (run, amount) => Math.round(amount * (has(run, 'bourse') ? 1.5 : 1))
// (the trophies still to be found, `n` of them at most)
const relicOffers = (run, n, random, not = []) => mixed(RELICS.filter(r => !has(run, r.id) && !not.includes(r.id)), random).slice(0, n).map(r => r.id)
// A regiment comes back from the board turned as its pivots left it (its
// faces and the ones it was dealt with turn together). It is set back the way
// it was dealt: the turn that lays the board's dealt faces over the run's own
// gives the faces left. null when no turn does (then the board is believed).
const RING = [0, 1, 2, 4, 7, 6, 5, 3] // the eight faces of RUN_FACES, clockwise
function unturned(b, now) {
  for (let k = 0; k < 8; k++) {
    if (!RING.every((f, i) => whole(now.b[RING[(i + k) % 8]]) === b[f])) continue
    const v = Array(8).fill(0)
    RING.forEach((f, i) => { v[f] = Math.min(whole(now.v[RING[(i + k) % 8]]), b[f]) })
    return v
  }
  return null
}

// The fight of a node begins: the run remembers it, so that a fight left
// without a result (the app closed on a match going badly) is a fight lost
// (runForfeit, when the road is next opened).
export const runBegin = (run, choice) => ({ ...run, fight: { choice } })

// The regiments a win offers (`n` of them, of `type`'s points).
function offers(run, type, n, gen, random) {
  const [lo, hi] = RUN_LOOT[run.act][type]
  let next = run.next
  return Array.from({ length: n }, () => {
    const total = lo + Math.floor(random() * (hi - lo + 1)), family = FAMILIES[Math.floor(random() * FAMILIES.length)]
    const v = faces8(gen.values(total))
    return { id: `c${next++}`, total, v, b: [...v], img: gen.face(family, total) }
  })
}
// What a win leaves to choose: a regiment, then an action card after a boss,
// then a trophy after an elite or a boss.
function loot(run, type, gold, gen, random = Math.random) {
  const cards = offers(run, type, has(run, 'longuevue') ? 4 : 3, gen, random)
  const powers = type === 'boss' ? mixed(POWER_KINDS, random).slice(0, 3) : null
  const relics = type === 'combat' ? null : relicOffers(run, 3, random)
  return { kind: 'reward', node: type, gold, cards, powers, relics: relics && relics.length ? relics : null, step: 'card', slot: type === 'boss' }
}
// (what comes after a step of the spoils, or null when nothing is left)
function afterStep(p, step) {
  if (step === 'card' && p.powers) return { ...p, step: 'power' }
  if (step !== 'relic' && p.relics) return { ...p, step: 'relic' }
  return null
}
// A fight is over. `outcome`: 'won' | 'lost' | 'draw'. `left`: what is left of
// the player's regiments, {id: {v, b}} as arrays of eight faces (a regiment
// that is not in it was destroyed); null leaves every regiment as it was.
// Returns {run, cleared, gold, saved}: `cleared` is the act a boss just
// closed, or null; `gold` what the win brought; `saved`: the talisman took
// the defeat.
export function runAfterFight(run, outcome, left, gen, random = Math.random) {
  const nodes = runNodes(run), node = nodes[run.fight ? run.fight.choice : 0] || nodes[0]
  const type = node.type
  const met = left ? runFightCards(run) : null
  let cards = left ? run.cards.map((c, n) => {
    const now = left[c.id], f = met[n]
    if (!now) return halved(c, run)
    const vf = unturned(f.b, now) || now.v.map((x, i) => Math.min(whole(x), f.b[i]))
    // (what the fight gave back, an Amplification, is kept; what it took reaches the regiment once the loan is spent)
    return { ...c, v: c.v.map((x, i) => (vf[i] >= f.v[i] ? Math.min(c.b[i], x + vf[i] - f.v[i]) : Math.min(x, vf[i]))) }
  }) : run.cards
  let next = { ...run, fight: null, fights: run.fights + 1 }
  let cleared = null
  if (outcome === 'won') {
    const [lo, hi] = RUN_GOLD[run.act][type], gold = gained(run, lo + Math.floor(random() * (hi - lo + 1)))
    cards = type === 'boss' ? cards.map(healed) : cards.map(has(run, 'herbes') ? c => regen(regen(c)) : regen)
    next.wins = run.wins + 1
    next.gold = run.gold + gold
    if (type === 'boss') {
      cleared = run.act
      if (run.act + 1 >= RUN_ACTS) return { run: { ...next, cards, slots: Math.min(RUN_MAX_SLOTS, run.slots + 1), over: 'won', pending: null }, cleared, gold, saved: false }
    }
    const pending = loot(next, type, gold, gen, random)
    next = { ...next, cards, pending, next: next.next + pending.cards.length, slots: pending.slot ? Math.min(RUN_MAX_SLOTS, run.slots + 1) : run.slots }
    if (type === 'boss') { next.act = run.act + 1; next.row = 0 } else next.row = run.row + 1
    return { run: next, cleared, gold, saved: false }
  }
  // (a defeat: the troop falls back and tends its wounds; a draw leaves it as the fight left it)
  next.cards = outcome === 'lost' ? cards.map(healed) : cards
  let saved = false
  if (outcome === 'lost') {
    if (has(run, 'talisman')) { saved = true; next.relics = run.relics.filter(id => id !== 'talisman') }
    else next.morale = Math.max(0, run.morale - 1)
    if (next.morale === 0) return { run: { ...next, over: 'lost', pending: null }, cleared, gold: 0, saved }
  }
  // (a boss that was not beaten still bars the road)
  if (type !== 'boss') next.row = run.row + 1
  return { run: next, cleared, gold: 0, saved }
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
  return { ...run, cards, pending: afterStep(p, 'card') }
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
  if (kind == null) return { ...run, pending: afterStep(p, 'power') }
  if (!p.powers.includes(kind)) return run
  const full = run.powers.length >= RUN_POWERS
  if (full && (replaceAt == null || replaceAt < 0 || replaceAt >= run.powers.length)) return run
  if (!powerAllowed(run.powers, kind, full ? replaceAt : null)) return run
  const powers = full ? run.powers.map((k, i) => (i === replaceAt ? kind : k)) : [...run.powers, kind]
  return { ...run, powers, pending: afterStep(p, 'power') }
}
// The trophy chosen among those an elite or a boss leaves (`id`, or null to
// take none).
export function runTakeRelic(run, id) {
  const p = run.pending
  if (!p || p.kind !== 'reward' || p.step !== 'relic') return run
  if (id == null) return { ...run, pending: null }
  if (!p.relics.includes(id)) return run
  return { ...gainRelic(run, id), pending: null }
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
  const cards = run.cards.map(c => (c.id === cardId ? forged(c) : c))
  return { ...run, cards: has(run, 'enclume') ? cards.map(healed) : cards, pending: null }
}

// The merchant: the node is entered (the road moves on) and its stall is
// drawn; then anything it sells may be bought, once each, until it is left.
export function runShop(run, choice, gen, random = Math.random) {
  const node = runNodes(run)[choice]
  if (!node || node.type !== 'shop' || run.pending || run.over) return run
  const cards = offers(run, 'elite', 3, gen, random), relics = relicOffers(run, 1, random)
  const pending = { kind: 'shop', cards, powers: mixed(POWER_KINDS, random).slice(0, 2), relic: relics[0] || null, healed: false, forged: false }
  return { ...run, row: run.row + 1, next: run.next + cards.length, pending }
}
// `what`: {t:'card', i, replaceId} | {t:'power', i, replaceAt} | {t:'relic'} |
// {t:'heal'} | {t:'forge', cardId}. Returns the run as it was when the thing
// cannot be bought.
export function shopCost(run, what) {
  const p = run.pending
  if (!p || p.kind !== 'shop') return null
  if (what.t === 'card') return p.cards[what.i] ? shopPrice(run, p.cards[what.i].total * RUN_SHOP.card) : null
  if (what.t === 'power') return p.powers[what.i] ? shopPrice(run, RUN_SHOP.power) : null
  if (what.t === 'relic') return p.relic ? relicPrice(run, p.relic) : null
  if (what.t === 'heal') return p.healed ? null : shopPrice(run, RUN_SHOP.heal)
  if (what.t === 'forge') return p.forged ? null : shopPrice(run, RUN_SHOP.forge)
  return null
}
export function runShopBuy(run, what) {
  const p = run.pending, cost = shopCost(run, what)
  if (cost == null || run.gold < cost) return run
  const paid = { ...run, gold: run.gold - cost }
  if (what.t === 'card') {
    const card = p.cards[what.i]
    let cards = run.cards
    if (cards.length < run.slots) cards = [...cards, card]
    else {
      if (!cards.some(c => c.id === what.replaceId)) return run
      cards = cards.map(c => (c.id === what.replaceId ? card : c))
    }
    return { ...paid, cards, pending: { ...p, cards: p.cards.filter((_, i) => i !== what.i) } }
  }
  if (what.t === 'power') {
    const kind = p.powers[what.i], full = run.powers.length >= RUN_POWERS
    if (full && (what.replaceAt == null || what.replaceAt < 0 || what.replaceAt >= run.powers.length)) return run
    if (!powerAllowed(run.powers, kind, full ? what.replaceAt : null)) return run
    const powers = full ? run.powers.map((k, i) => (i === what.replaceAt ? kind : k)) : [...run.powers, kind]
    return { ...paid, powers, pending: { ...p, powers: p.powers.filter((_, i) => i !== what.i) } }
  }
  if (what.t === 'relic') return { ...gainRelic(paid, p.relic), pending: { ...p, relic: null } }
  if (what.t === 'heal') return runWorn(run) ? { ...paid, cards: run.cards.map(healed), pending: { ...p, healed: true } } : run
  if (what.t === 'forge') {
    const card = run.cards.find(c => c.id === what.cardId)
    if (!card || !forgeable(card)) return run
    return { ...paid, cards: run.cards.map(c => (c.id === what.cardId ? forged(c) : c)), pending: { ...p, forged: true } }
  }
  return run
}
export const runShopLeave = run => (run.pending?.kind === 'shop' ? { ...run, pending: null } : run)

// An encounter: the node is entered (the road moves on), a way out is chosen
// (runEventChoose), and what it did is read before the road is seen again
// (runEventLeave), unless it left something to choose (the spoils).
export function runEvent(run, choice) {
  const node = runNodes(run)[choice]
  if (!node || node.type !== 'event' || run.pending || run.over) return run
  return { ...run, row: run.row + 1, pending: { kind: 'event', id: node.event, result: null } }
}
// Why a way out is closed, or null when it is open.
export function eventClosed(run, option) {
  const need = option.need || ''
  if (need.startsWith('gold:') && run.gold < Number(need.slice(5))) return 'Pas assez d\'écus.'
  if (need === 'morale' && run.morale < 2) return 'Il ne vous reste qu\'un point de moral.'
  if (need === 'hurt' && run.morale >= run.moraleMax) return 'Le moral est au plus haut.'
  if (need === 'four' && run.cards.length < 4) return 'Il vous faut quatre régiments au moins.'
  return null
}
export function runEventChoose(run, optionId, gen, random = Math.random) {
  const p = run.pending, ev = p && p.kind === 'event' && !p.result ? eventById(p.id) : null
  const option = ev && ev.options.find(o => o.id === optionId)
  if (!option || eventClosed(run, option)) return run
  const done = (next, out = 'ok', card = null) => ({ ...next, pending: { kind: 'event', id: ev.id, result: { opt: option.id, out, card } } })
  const spoils = (next, more) => ({ ...next, pending: { kind: 'reward', node: 'event', gold: 0, cards: [], powers: null, relics: null, slot: false, ...more } })
  const key = ev.id + ':' + option.id
  const low = run.cards.length ? weakest(run) : null
  const without = id => run.cards.filter(c => c.id !== id)
  switch (key) {
    case 'deserteur:recruit': { const cards = offers(run, 'combat', 1, gen, random); return spoils({ ...run, next: run.next + 1 }, { cards, step: 'card' }) }
    case 'deserteur:ransom': return done({ ...run, gold: run.gold + gained(run, 20) })
    case 'sanctuaire:pray': return done({ ...run, morale: Math.min(run.moraleMax, run.morale + 1) })
    case 'sanctuaire:offer': {
      const pick = run.cards.filter(forgeable).reduce((k, c) => (!k || sum(c.b) < sum(k.b) ? c : k), null)
      if (!pick) return run
      return done({ ...run, gold: run.gold - 30, cards: run.cards.map(c => (c.id === pick.id ? forged(c) : c)) }, 'ok', pick.id)
    }
    case 'forgeron:trust': {
      const pool = run.cards.filter(forgeable)
      if (!pool.length) return run
      const pick = pool[Math.floor(random() * pool.length)], good = random() < 0.6
      return done({ ...run, cards: run.cards.map(c => (c.id === pick.id ? (good ? forged(c) : blunted(c)) : c)) }, good ? 'good' : 'bad', pick.id)
    }
    case 'pont:pay': return done({ ...run, gold: run.gold - 25 })
    case 'pont:force': {
      const cards = run.cards.map(c => { const at = mixed([0, 1, 2, 3, 4, 5, 6, 7], random).slice(0, 2); return { ...c, v: c.v.map((x, i) => (at.includes(i) ? Math.max(0, x - 1) : x)) } })
      return done({ ...run, cards, gold: run.gold + gained(run, 30) })
    }
    case 'champ:dig': { const relics = relicOffers(run, 2, random); const next = { ...run, morale: run.morale - 1 }; return relics.length ? spoils(next, { relics, step: 'relic' }) : done({ ...next, gold: run.gold + gained(run, 40) }) }
    case 'champ:gather': return done({ ...run, gold: run.gold + gained(run, 25) })
    case 'colporteur:trade': return spoils({ ...run, cards: without(low.id) }, { powers: mixed(POWER_KINDS, random).slice(0, 3), step: 'power' })
    case 'colporteur:salve': return done({ ...run, gold: run.gold - 20, cards: run.cards.map(healed) })
    case 'tournoi:bet': { const good = random() < 0.5; return done({ ...run, gold: run.gold + (good ? gained(run, 45) : -30) }, good ? 'good' : 'bad') }
    case 'tournoi:rest': return done({ ...run, cards: run.cards.map(regen) })
    case 'ermite:leave': { const relics = relicOffers(run, 3, random); const next = { ...run, cards: without(low.id) }; return relics.length ? spoils(next, { relics, step: 'relic' }) : done({ ...next, gold: run.gold + gained(run, 60) }) }
    case 'ermite:listen': return done({ ...run, cards: run.cards.map(c => regen(regen(c))) })
    default: return done(run)
  }
}
export const runEventLeave = run => (run.pending?.kind === 'event' && run.pending.result ? { ...run, pending: null } : run)

// What a run was worth, when it ends: the acts, the fights, what is left.
export const runScore = run => (run.over === 'won' ? RUN_ACTS : run.act) * 100 + run.wins * 10 + run.morale * 15 + run.relics.length * 5 + Math.floor(run.gold / 10)

// ── What outlives a run ───────────────────────────────────────────────────
// runs: {best, wins, week, paid}: the acts finished at best (0 to 3), the
// expeditions won, and how many acts were paid during `week`.
// `n` counts the runs started and `done` is the number of the last one put
// away (abandoned, or closed after its end).
export const freshRuns = () => ({ best: 0, wins: 0, week: -1, paid: 0, n: 0, done: 0, score: 0 })
// (a run that ends leaves its score, the best one is kept)
export const runsScored = (runs, run) => (run && run.over ? { ...runs, score: Math.max(runs.score || 0, runScore(run)) } : runs)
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
const fixRelics = (raw, not = []) => [...new Set(list(raw).filter(id => relicById(id) && !not.includes(id)))]
// Whatever the storage hands back (the database drops null and empty lists):
// a run that can be played, or null. A run of the first version (no gold, no
// trophy) is one that has found none yet.
export function normalizeRun(raw) {
  if (!raw || typeof raw !== 'object' || !bannerById(raw.banner)) return null
  const cards = list(raw.cards).map(fixCard).filter(Boolean)
  if (!cards.length) return null
  const act = Math.min(RUN_ACTS - 1, whole(raw.act)), over = raw.over === 'won' || raw.over === 'lost' ? raw.over : null
  const slots = Math.min(RUN_MAX_SLOTS, Math.max(cards.length, whole(raw.slots)))
  const relics = fixRelics(raw.relics)
  const moraleMax = RUN_MORALE + (relics.includes('etendard') ? 1 : 0)
  let pending = null
  const p = raw.pending
  if (!over && p && p.kind === 'camp') pending = { kind: 'camp' }
  if (!over && p && p.kind === 'reward') {
    const full = { kind: 'reward', node: ['combat', 'elite', 'boss', 'event'].includes(p.node) ? p.node : 'combat', gold: whole(p.gold), cards: list(p.cards).map(fixCard).filter(Boolean), powers: fixPowers(p.powers), relics: fixRelics(p.relics, relics), slot: !!p.slot }
    if (!full.powers.length) full.powers = null
    if (!full.relics.length) full.relics = null
    const step = p.step === 'relic' ? 'relic' : p.step === 'power' ? 'power' : 'card'
    if (step === 'card' && full.cards.length) pending = { ...full, step }
    else if (step !== 'relic' && full.powers) pending = { ...full, step: 'power' }
    else if (full.relics) pending = { ...full, step: 'relic' }
  }
  if (!over && p && p.kind === 'event' && eventById(p.id)) {
    const ev = eventById(p.id), r = p.result && typeof p.result === 'object' ? p.result : null
    const option = r && ev.options.find(o => o.id === r.opt)
    pending = { kind: 'event', id: ev.id, result: option ? { opt: option.id, out: ['good', 'bad'].includes(r.out) ? r.out : 'ok', card: typeof r.card === 'string' ? r.card : null } : null }
  }
  if (!over && p && p.kind === 'shop') {
    const relic = fixRelics([p.relic], relics)[0] || null
    pending = { kind: 'shop', cards: list(p.cards).map(fixCard).filter(Boolean), powers: fixPowers(p.powers), relic, healed: !!p.healed, forged: !!p.forged }
  }
  const run = {
    n: Math.max(1, whole(raw.n)), seed: whole(raw.seed) >>> 0, banner: raw.banner, act, row: Math.min(RUN_ROWS, whole(raw.row)), morale: Math.min(moraleMax, whole(raw.morale)), moraleMax,
    slots, cards: cards.slice(0, RUN_MAX_SLOTS), powers: fixPowers(raw.powers).slice(0, RUN_POWERS), relics, gold: whole(raw.gold), next: Math.max(whole(raw.next), cards.length + 1),
    fights: whole(raw.fights), wins: whole(raw.wins), pending, over,
    fight: null,
  }
  if (!over && !pending && raw.fight && typeof raw.fight === 'object') { const n = runNodes(run), c = whole(raw.fight.choice); if (n[c] && n[c].foe) run.fight = { choice: c } }
  if (!over && run.morale === 0) run.over = 'lost'
  return run
}
export function normalizeRuns(raw) {
  if (!raw || typeof raw !== 'object') return freshRuns()
  return { best: Math.min(RUN_ACTS, whole(raw.best)), wins: whole(raw.wins), week: num(raw.week, -1), paid: Math.min(RUN_ACTS, whole(raw.paid)), n: whole(raw.n), done: whole(raw.done), score: whole(raw.score) }
}
// Two copies of one account: the run in progress comes from the copy written
// last; the record is the higher of the two, and what was paid this week too.
export function mergeRuns(a, b) {
  const week = Math.max(a.week, b.week)
  const paid = Math.max(a.week === week ? a.paid : 0, b.week === week ? b.paid : 0)
  return { best: Math.max(a.best, b.best), wins: Math.max(a.wins, b.wins), week, paid, n: Math.max(a.n, b.n), done: Math.max(a.done, b.done), score: Math.max(a.score || 0, b.score || 0) }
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
// seat, 300 a line, the three banners in turn (the figures of 2026-12-29, the
// second version: trophies, gold, merchant, encounters, twists). Its choices:
// a camp when the troop holds less than 80 % of its points (it heals under
// 85 %, forges its strongest regiment otherwise), the merchant with 60 gold,
// an elite when it is nearly whole with two points of morale, an encounter,
// a fight otherwise; the strongest regiment offered, in the place of its
// weakest one; a Deplacement, a Rappel or an Amplification in the place of a
// Barrage; the trophies in a fixed order of worth; at the merchant the
// trophy, then care, a regiment 6 points over its weakest, an action card,
// the forge. To be measured again with the ladder of the campaign (a rule
// change, an engine change, a change of DIFFICULTY).
//
//   reference   act I   act II   the three   fights a run   trophies   score
//   facile       17 %     0 %       0 %          4.9           -          39
//   normal       70 %    21 %       5 %          7.9          2.5        156
//   difficile    92 %    72 %      54 %         10.9          5.1        362
//   expert       96 %    82 %      70 %         11.3          6.3        418
//
// Fights won, by act (I / II / III), for a normal, a difficile and an expert
// reference: an ordinary one 96 / 66 / 46 %, 99 / 93 / 83 %, 99 / 94 / 90 %;
// an elite 48 / 13 / 41 %, 75 / 63 / 73 %, 80 / 73 / 80 %; a boss
// 44 / 22 / 21 %, 75 / 60 / 55 %, 86 / 70 / 67 %. A facile reference wins 72 %
// of the ordinary fights of the first act, 12 % of its elites and 10 % of its
// boss. A fight lasts 30 to 35 turns. The troop that reaches an act: 6
// regiments and 84 points, then 7.1 and 135, then 8.3 and 207, before what
// its trophies lend it. A full run is 16 to 17 nodes, 11 of them fights.
//
// The twists of the elites, a difficile reference: the giants 79 % of wins,
// the veterans 75 %, the sappers 72 %, the horde 57 % (with two regiments
// more at the same points, and two less, it was 24 % and 79 % for a normal
// reference: hence TWIST_SHAPE).
//
// The way the road is taken, a difficile then an expert reference: the
// choices above 54 % and 70 % of expeditions seen through (score 362 and
// 418); every fight offered, elites first, 45 % and 68 % (394 and 487, in 14
// fights); every way round a fight, 55 % and 77 % (337 and 391, in 8
// fights). So the careful road finishes as often and the bold one scores
// more: the elites were lowered for it (with elites as strong as the bosses
// the careful road finished 61 % against 48 %).
//
// What the trophies weigh: the same difficile reference that never takes the
// whetstone, the siege ram, the mask of dread or the cadet's pennant sees
// 11 % of its expeditions through, against 48 % (on the opponents before the
// last change). They are what the opponents of acts II and III were raised
// for: with the opponents of the first version a normal reference finished
// 35 % of its expeditions, a difficile one 78 %, an expert one 91 %.
//
// The first version (no trophy, no gold, four rows of fights and camps, to
// 2026-12-29): a normal reference finished the first act 72 % of the time
// and the three 1 %, a difficile one 91 % and 30 %, an expert one 95 % and
// 59 %. What was tried then: a place and stronger regiments after every
// elite (a difficile reference finished 80 % of its expeditions, an expert
// one 90 %); bosses with a regiment and an action card more (an expert
// reference finished 33 %, a normal one never passed the second act); first
// fights of 6 regiments and 90 points (a facile reference won 42 % of them,
// 70 % with 5 and 80).
