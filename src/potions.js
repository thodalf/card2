// The flasks of the shop, and the dyes. Pure functions over the `potions` part
// of the progress object (progress.js keeps it, saves it and merges it):
//   { charges: { <id>: n }, tints: [<id>], tint: <id> | '',
//     fx: [<id>], worn: { kill: <id> | '', place: <id> | '' } }
// A flask is bought with coins and works by itself from then on: buying one
// adds `uses` charges, and each charge is spent by the thing it changes (a
// match, a fusion, a win...), never by the clock. A clock would run during a
// phone call, can be set back on the device, and the game is played offline.
// A dye is one of the things that last: bought once, worn as long as wanted.
// The animations (EFFECTS: another way for a regiment to be destroyed, or to
// come into play) are the other.
//
// Nothing here touches a match: a flask changes what a match pays, never what
// happens on the board. App.jsx applies the effects where they belong (the
// game-over effect, handleFuse, handleOpenBooster, the quests dialog); the
// constants of each effect are below, next to the sentence that states it.
//
// The prices are sized against the rest of the economy (a Solo win pays 5 to
// 12 coins, an online one 20, a quest 8 to 35, a level 50 and a booster, a
// booster costs 150 and 210 with a rare card, a rare card sells for 30). A
// flask must not pay back more coins than it costs without the player doing
// something for it: Chance costs more than the rare card it guarantees, and
// more than the 60 coins the rare booster asks for the same guarantee, since
// it also works on a free pack; Butin costs about what a third of a chest is
// worth; Fortune pays for itself online only (3 wins: 24 coins more in
// Normal, 36 in Difficile, 60 online). At 5 wins for the same price, as it
// was first sold, it paid back more than it cost from Normal up, and was a
// purchase nobody could skip rather than a choice.

export const XP_FLASK_FACTOR = 2          // savoir: the experience of a match, doubled
export const ALCHEMY_FLASK_BONUS = 0.15   // transmutation: added to the chance of a fusion...
export const ALCHEMY_FLASK_CAP = 0.97     // ...which still never reaches 100 %
export const FORTUNE_FLASK_FACTOR = 2     // fortune: the coins of a win, doubled
// constance: the streak survives a gap of this long since the last free
// booster (the usual grace is two days: three more days may be missed)
export const STREAK_SHIELD_MS = 5 * 24 * 60 * 60 * 1000

// `unit`: what one charge is spent on, for "3 parties", "1 fusion"...
// `color`: the colour of its liquid, for the text and frames that go with its
// picture (public/images/flasks/<id>.webp, shown by Flask in App.jsx).
export const POTIONS = [
  { id: 'savoir', name: 'Fiole de savoir', uses: 3, price: 40, unit: ['partie', 'parties'], color: '#60a5fa',
    effect: "L'expérience de vos 3 prochaines parties est doublée." },
  { id: 'fortune', name: 'Fiole de fortune', uses: 3, price: 35, unit: ['victoire', 'victoires'], color: '#fbbf24',
    effect: 'Les pièces de vos 3 prochaines victoires sont doublées.' },
  { id: 'transmutation', name: 'Fiole de transmutation', uses: 3, price: 45, unit: ['fusion', 'fusions'], color: '#c084fc',
    effect: '+15 % de chances de réussite pour vos 3 prochaines fusions.' },
  { id: 'prudence', name: 'Fiole de prudence', uses: 1, price: 25, unit: ['échec', 'échecs'], color: '#94a3b8',
    effect: "Si une fusion échoue, la carte à améliorer vous est rendue." },
  { id: 'constance', name: 'Fiole de constance', uses: 1, price: 60, unit: ['série', 'séries'], color: '#fb923c',
    effect: 'Sauve votre série quotidienne si vous manquez jusqu\'à 3 jours.' },
  { id: 'chance', name: 'Fiole de chance', uses: 1, price: 70, unit: ['booster', 'boosters'], color: '#34d399',
    effect: 'Votre prochain booster contient au moins une carte rare.' },
  { id: 'quete', name: 'Fiole de quête', uses: 1, price: 15, unit: ['quête', 'quêtes'], color: '#2dd4bf',
    effect: 'Remplace une quête du jour par une autre, depuis la liste des quêtes.' },
  { id: 'butin', name: 'Fiole de butin', uses: 1, price: 30, unit: ['victoire', 'victoires'], color: '#f472b6',
    effect: 'Votre prochaine victoire compte double pour le coffre de victoire.' },
  { id: 'sangfroid', name: 'Fiole de sang-froid', uses: 1, price: 20, unit: ['défaite', 'défaites'], color: '#7dd3fc',
    effect: 'Votre prochaine défaite en campagne ne fait pas baisser votre réputation.' },
]
// A dye is sold as a halo: a light of its colour around the player's own
// regiments, which both sides of a match see, and the colour of what those
// regiments destroy. It changes nothing else. (`tint` in the code and in the
// saved progress, "halo" on screen.)
export const TINTS = [
  { id: 'braise', name: 'Halo de braise', color: '#fb923c', price: 120 },
  { id: 'givre', name: 'Halo de givre', color: '#7dd3fc', price: 120 },
  { id: 'seve', name: 'Halo de sève', color: '#86efac', price: 120 },
  { id: 'amethyste', name: "Halo d'améthyste", color: '#d8b4fe', price: 120 },
  { id: 'or', name: "Halo d'or", color: '#fde047', price: 200 },
  { id: 'maree', name: 'Halo de marée', color: '#5eead4', price: 120 },
  { id: 'ecarlate', name: 'Halo écarlate', color: '#f87171', price: 150 },
  { id: 'ombre', name: "Halo d'ombre", color: '#a78bfa', price: 150 },
  { id: 'orage', name: "Halo d'orage", color: '#93c5fd', price: 200 },
]
// An animation is sold the same way as a halo: bought once, worn or not, one
// of each `kind` at a time. `kill`: what plays on the regiment that one of the
// player's own destroys in an attack, in place of the burning fragments (the
// Encerclement keeps its own sequence). `place`: how the player's regiments
// come into play. Both sides of a match see them, like a halo, and a halo
// still gives its colour: `color` is the one an animation takes without it.
// They change nothing on the board, and last as long as the plain ones (the
// `.kx-*` and `.px-*` rules of index.css, KillFx and PlaceFx in App.jsx).
// Priced above a halo (120): they are what is left to want once the halos and
// the first portraits are bought, 2 730 coins in all (fourteen of them).
export const EFFECTS = [
  { id: 'foudre', kind: 'kill', name: 'Foudre', color: '#93c5fd', price: 150,
    text: 'Un éclair tombe sur le régiment détruit.' },
  { id: 'gel', kind: 'kill', name: 'Gel', color: '#a5f3fc', price: 150,
    text: 'Le régiment gèle, puis vole en éclats de glace.' },
  { id: 'cendres', kind: 'kill', name: 'Cendres', color: '#fdba74', price: 180,
    text: 'Le régiment se consume et part en cendres.' },
  { id: 'neant', kind: 'kill', name: 'Néant', color: '#c4b5fd', price: 220,
    text: 'Le régiment est aspiré dans un gouffre.' },
  { id: 'jugement', kind: 'kill', name: 'Jugement', color: '#fde68a', price: 250,
    text: "Une colonne de lumière emporte le régiment." },
  { id: 'eboulement', kind: 'kill', name: 'Éboulement', color: '#d6b98c', price: 180,
    text: 'Des rochers tombent sur le régiment et le broient.' },
  { id: 'vague', kind: 'kill', name: 'Lame de fond', color: '#5eead4', price: 200,
    text: 'Une vague emporte le régiment.' },
  { id: 'corbeaux', kind: 'kill', name: 'Corbeaux', color: '#a5b4fc', price: 220,
    text: 'Une nuée de corbeaux enlève le régiment.' },
  { id: 'fracas', kind: 'place', name: 'Fracas', color: '#fcd34d', price: 180,
    text: 'Vos régiments tombent du ciel et font trembler le sol.' },
  { id: 'portail', kind: 'place', name: 'Portail', color: '#c4b5fd', price: 200,
    text: "Vos régiments sortent d'un portail." },
  { id: 'aurore', kind: 'place', name: 'Aurore', color: '#fde68a', price: 220,
    text: 'Vos régiments descendent dans un rayon de lumière.' },
  { id: 'eclair', kind: 'place', name: 'Éclair', color: '#93c5fd', price: 180,
    text: 'Vos régiments arrivent dans un éclair.' },
  { id: 'floraison', kind: 'place', name: 'Floraison', color: '#bbf7d0', price: 200,
    text: 'Des ronces poussent, vos régiments éclosent avec leurs roses.' },
  { id: 'envol', kind: 'place', name: 'Envol', color: '#a5b4fc', price: 200,
    text: 'Des corbeaux déposent vos régiments et repartent.' },
]
export const EFFECT_KINDS = ['kill', 'place']
export const effectInfo = id => EFFECTS.find(e => e.id === id) || null
// The animation of that kind a card carries (`card.kfx`, `card.pfx`), or null.
export const effectOf = (id, kind) => { const e = effectInfo(id); return e && e.kind === kind ? e : null }
// How many flasks of one kind can wait at once.
export const POTION_MAX_BOTTLES = 5
export const potionInfo = id => POTIONS.find(p => p.id === id) || null
export const tintInfo = id => TINTS.find(t => t.id === id) || null
export const tintColor = id => tintInfo(id)?.color || null

const noWorn = () => ({ kill: '', place: '' })
export const freshPotions = () => ({ charges: {}, tints: [], tint: '', fx: [], worn: noWorn() })
// The animations worn, each one owned and of the kind of its place.
function wornAmong(fx, raw) {
  const worn = noWorn()
  for (const kind of EFFECT_KINDS) if (fx.includes(raw?.[kind]) && effectOf(raw[kind], kind)) worn[kind] = raw[kind]
  return worn
}
// Whatever was read made whole again (RTDB drops empty lists and objects).
export function normalizePotions(raw) {
  const charges = {}
  for (const p of POTIONS) {
    const n = Math.floor(Number(raw?.charges?.[p.id]))
    if (n > 0) charges[p.id] = Math.min(n, p.uses * POTION_MAX_BOTTLES)
  }
  const tints = Array.from(new Set(Object.values(raw?.tints || {}).filter(id => tintInfo(id))))
  const fx = Array.from(new Set(Object.values(raw?.fx || {}).filter(id => effectInfo(id))))
  return { charges, tints, tint: tints.includes(raw?.tint) ? raw.tint : '', fx, worn: wornAmong(fx, raw?.worn) }
}
export const chargesOf = (potions, id) => potions?.charges?.[id] || 0
export const canBuyPotion = (potions, id) => {
  const info = potionInfo(id)
  return !!info && chargesOf(potions, id) + info.uses <= info.uses * POTION_MAX_BOTTLES
}
// One more flask: its charges join those already there.
export function addPotion(potions, id) {
  const info = potionInfo(id)
  if (!info || !canBuyPotion(potions, id)) return potions
  return { ...potions, charges: { ...potions.charges, [id]: chargesOf(potions, id) + info.uses } }
}
// One charge spent (the same object when there was none).
export function spendCharge(potions, id) {
  const n = chargesOf(potions, id)
  if (n <= 0) return potions
  const charges = { ...potions.charges }
  if (n > 1) charges[id] = n - 1
  else delete charges[id]
  return { ...potions, charges }
}
// A dye bought is worn at once; wearTint('') takes it off.
export function addTint(potions, id) {
  if (!tintInfo(id) || potions.tints.includes(id)) return potions
  return { ...potions, tints: [...potions.tints, id], tint: id }
}
export function wearTint(potions, id) {
  const next = id && potions.tints.includes(id) ? id : ''
  return next === potions.tint ? potions : { ...potions, tint: next }
}
// An animation bought is worn at once; wearEffect(kind, '') takes it off.
export function addEffect(potions, id) {
  const info = effectInfo(id)
  if (!info || potions.fx.includes(id)) return potions
  return { ...potions, fx: [...potions.fx, id], worn: { ...potions.worn, [info.kind]: id } }
}
export function wearEffect(potions, kind, id) {
  if (!EFFECT_KINDS.includes(kind)) return potions
  const next = id && potions.fx.includes(id) && effectOf(id, kind) ? id : ''
  return next === potions.worn[kind] ? potions : { ...potions, worn: { ...potions.worn, [kind]: next } }
}
// What a player's regiments carry into a match: the halo and the animations
// worn (App.jsx puts them on the cards of the hand, withLook).
export const wornLook = potions => ({ tint: potions?.tint || '', kill: potions?.worn?.kill || '', place: potions?.worn?.place || '' })
// Two copies of one account: the dyes and the animations only ever grow (a
// union), the charges and what is worn come from the copy written last, like
// the boosters.
export function mergePotions(a, b, newer) {
  const tints = Array.from(new Set([...a.tints, ...b.tints]))
  const fx = Array.from(new Set([...a.fx, ...b.fx]))
  return { ...newer, tints, tint: tints.includes(newer.tint) ? newer.tint : '', fx, worn: wornAmong(fx, newer.worn) }
}
// "3 parties", "1 fusion"
export function chargesWords(id, n) {
  const info = potionInfo(id)
  return info ? `${n} ${info.unit[n > 1 ? 1 : 0]}` : ''
}
