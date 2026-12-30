// ═══════════════════════════════════════════════════════════════════════════════
//  AI ENGINE — whole-turn search for the bot (pure, no React, no DOM)
// ═══════════════════════════════════════════════════════════════════════════════
// The bot used to pick ONE action at a time from a fixed priority list, each
// scored by local heuristics. That can't see anything that takes two actions to
// pay off, which in this game is most of what wins: walking a second regiment
// next to a target so the attack lands with Soutien (2 billes instead of 1),
// turning an enemy with Rotation to bring its weak side round and then hitting
// it, shoving it with Déplacement into reach, closing an Encerclement.
//
// This engine plans the whole turn instead:
//   1. a beam search over the acting player's action sequences (placement,
//      2 moves/pivots, attack, power cards, in any order), every node scored by
//      one static evaluation of the resulting position;
//   2. the best few complete turns are then each answered by the same search
//      run for the opponent, and the turn kept is the one that leaves the bot
//      best off AFTER that reply, not just right now.
//
// It works on its own compact copy of the position (flat 25-cell board, face
// values as 8-int arrays) because the search evaluates thousands of positions
// per turn; the rules implemented below (combat, Soutien, pivot, powers,
// Encerclement, elements) must therefore mirror the ones in App.jsx: doAttack,
// applyPivot, applyPowerAction, findEncircledCards, elementAllows. App.jsx
// stays the authority: if the two ever disagree, the action the engine returns
// is rejected there (applyAIActionDirect), the bot simply ends its turn, and
// the plan is thrown away because the position no longer matches (see sigOf).
//
// Entry point: computeAIAction(game) returns the next action of the plan, in
// the same shape the App already consumes ({type:'place'|'move'|'attack'|
// 'pivot'|'power'|'element'|'endTurn', ...}). It plays whichever side
// game.currentPlayer is.

// ── Geometry ─────────────────────────────────────────────────────────────────
// Faces, in the order of a card's 3×3 grid read row by row.
const KEYS = ['topLeft', 'top', 'topRight', 'left', 'right', 'bottomLeft', 'bottom', 'bottomRight']
// Directions: 0 up, 1 down, 2 left, 3 right. SIDE[d] = the three faces of a card
// that touch its neighbour in direction d (same triples as getContactKeys).
const DR = [-1, 1, 0, 0], DC = [0, 0, -1, 1]
const SIDE = [[0, 1, 2], [5, 6, 7], [0, 3, 5], [2, 4, 7]]
const OPPD = [1, 0, 3, 2]
// Quarter-turns as permutations: rotated[i] = values[CW[i]] (see rotateValues).
const CW = [5, 3, 0, 6, 1, 7, 4, 2]
const CCW = [2, 4, 7, 1, 6, 0, 3, 5]
// N4[i] = flat [dir, cell, dir, cell, ...] of the orthogonal neighbours of cell
// i; N8[i] = every neighbour, diagonals included (a move's reach).
const N4 = [], N8 = []
for (let i = 0; i < 25; i++) {
  const r = (i / 5) | 0, c = i % 5, a = [], b = []
  for (let d = 0; d < 4; d++) {
    const nr = r + DR[d], nc = c + DC[d]
    if (nr >= 0 && nr < 5 && nc >= 0 && nc < 5) a.push(d, nr * 5 + nc)
  }
  for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) {
    if (!dr && !dc) continue
    const nr = r + dr, nc = c + dc
    if (nr >= 0 && nr < 5 && nc >= 0 && nc < 5) b.push(nr * 5 + nc)
  }
  N4.push(a); N8.push(b)
}
const inZone = (i, p) => (p === 1 ? i < 10 : i >= 15)
// Can a card placed from player p's hand be standing on cell i one move later?
const NEAR_ZONE = [null, [], []]
for (let p = 1; p <= 2; p++) for (let i = 0; i < 25; i++) NEAR_ZONE[p].push(N8[i].some(j => inZone(j, p)))

// ── Evaluation weights ───────────────────────────────────────────────────────
// Settled by self-play, variant against variant over a few hundred games each
// (search width, MIN, LIFE and POWER moved the result; PRESS, ADVANCE and the
// K_* shares were tried both ways and are best left here). Swept again, each
// weight at 0.6 and 1.5 times its value over 1000 games, once the search saw
// rings and kept candidates of different shapes (see DIFFICULTY): everything
// was flat but K_NOW, better higher, and K_REACH, better lower (a kill one
// step away was counted for more than it turned out to be worth). RING_OWN,
// CLOSE_* and LIBERTY* came later, for the Encerclement, each measured alone
// against the engine without it (the figures are above DIFFICULTY). HOLD_*
// came last: what a side that holds back counts instead of PRESENCE, ADVANCE
// and POWER, off unless a level asks for it (the figures are there too).
// Exported so a test harness can try other values; nothing in the app changes
// them.
export const TUNING = {
  BASE: 60,       // a regiment simply being alive
  SUM: 2,         // per bille left on it
  MIN: 6,         // per bille of its weakest face on each of its 4 sides (what a side can absorb)
  PRESENCE: 4,    // being on the board rather than in hand
  ADVANCE: 1.5,   // per row walked toward the enemy camp
  VUL0: 10,       // a side that dies to one hit, facing a free cell
  VUL1: 3,        // same, for a side that dies to one supported hit
  PRESS: 0.25,    // share of a target's worth credited for a duel this side wins, divided by the attacks still needed
  K_NOW: 1.35,    // a kill available to the player still holding an attack this turn (it only orders the beam: above 1, a kill being set up outranks the quiet moves around it)
  K_NEXT: 0.75,   // a kill the player about to move can take straight away
  K_REACH: 0.36,  // a kill they can take after stepping (or placing) next to the target
  K_LATER: 0.15,  // a kill available to the player who has just finished moving
  LIFE: 220,      // scale of the "regiments left" bonus (see life below)
  RING: 0.3,      // share of an encircled regiment counted as lost while its owner still has the turn to free it (see score in searchTurn)
  RING_OWN: 0.9,  // the same share for a regiment of the bot's own that the simulated reply encircles: three such rings in four take the regiment
  CLOSE_ONE: 0.15,   // share of a regiment's worth credited to the side to move when it can still shut it this turn, one free side left (half with two): it only orders the beam
  CLOSE_ARMY: 5000,  // the same for an army with nothing in hand that it can still shut in this turn, divided by the free cells left next to it
  LIBERTY: 0.15,     // share of a regiment's worth counted against its owner when the opponent can shut it on its next turn (one free side left; half with two)
  LIBERTY_ARMY: 750, // the same for an army with nothing in hand that the opponent can shut in on its next turn, divided by the free cells left next to it
  // What keeping each power card in hand is worth: it is only played for more
  // than that. Valued high on purpose, there is one Rotation and one
  // Déplacement for the whole match.
  POWER: { block: 8, switch: 35, push: 30, buff: 30, recall: 20, breach: 15, oath: 15, relief: 25 },
  // A side that holds back (options.hold of planTurn, off unless a level asks
  // for it; the figures are at the end of the comment above DIFFICULTY). For
  // the bot's own regiments PRESENCE and ADVANCE become these two: a card is
  // worth more in hand than on the board, where it is only put for what it
  // gains there, and a regiment is worth more near its own edge. The action
  // cards are worth HOLD_POWER in hand, for both sides: kept for a blow that
  // pays more than that.
  HOLD_PRESENCE: -10,
  HOLD_ADVANCE: -6,
  HOLD_POWER: { block: 8, switch: 50, push: 60, buff: 30, recall: 20, breach: 15, oath: 15, relief: 25 },
  // The side that must fight (behind on the points once the quiet rule runs,
  // see planTurn) walks to the enemy: each of its regiments counts FIGHT_SEEK
  // less per step that separates it from the nearest enemy regiment, and
  // FIGHT_PRESENCE on the board in place of PRESENCE (a card in hand does not
  // fight). Without them nothing drew it to an opponent that stays in its camp.
  FIGHT_SEEK: 16,
  FIGHT_PRESENCE: 20,
}
const T = TUNING
const WIN = 1e6
// What evalParts counts for a regiment on the board, by owner, and for an
// action card in hand: T.PRESENCE, T.ADVANCE and T.POWER, or their HOLD_*
// values for a side that holds back. Set by planTurn at every plan.
const PRES = [0, T.PRESENCE, T.PRESENCE], ADV = [0, T.ADVANCE, T.ADVANCE]
let PW = T.POWER
// What a step away from the nearest enemy regiment costs each side (0 unless
// that side must fight: T.FIGHT_SEEK), and the steps between two cells.
const SEEK = [0, 0, 0]
const STEPS = []
for (let i = 0; i < 25; i++) { STEPS.push([]); for (let j = 0; j < 25; j++) STEPS[i].push(Math.max(Math.abs(((i / 5) | 0) - ((j / 5) | 0)), Math.abs(i % 5 - j % 5))) }
const POWER_TYPES = Object.keys(T.POWER)
// What a player's n-th remaining regiment is worth on top of its own points:
// the match is lost at zero, so the last ones count for much more.
const LOG2 = [0]
for (let n = 1; n <= 40; n++) LOG2.push(Math.log2(1 + n))
const life = n => T.LIFE * LOG2[n]

// ── Position ─────────────────────────────────────────────────────────────────
// Cards are immutable: any change makes a new one, so positions share them.
// `b`: the faces the card was dealt with, turned with it (baseValues in
// App.jsx), and `dmg`: how many of its faces stand under them, which is what
// an Amplification gives back (buffedValues in App.jsx). Neither is in the
// hash: two regiments that only differ by them are one for the search.
// `oa`: the ends of its owner's turn a Serment still covers (card.oath).
function mk(o, v, m, el, b = v, oa = 0) {
  const s0 = Math.min(v[0], v[1], v[2]), s1 = Math.min(v[5], v[6], v[7])
  const s2 = Math.min(v[0], v[3], v[5]), s3 = Math.min(v[2], v[4], v[7])
  let sum = 0, h = o, dmg = 0
  for (let i = 0; i < 8; i++) { sum += v[i]; h = (Math.imul(h, 11) + v[i] + 1) | 0; if (v[i] < b[i]) dmg++ }
  return { o, v, m, el, b, oa, dmg, sm: [s0, s1, s2, s3], w: T.BASE + sum * T.SUM + (s0 + s1 + s2 + s3) * T.MIN, h: (h << 1) | (m ? 1 : 0) }
}
const withMoved = (c, m) => (c.m === m ? c : { o: c.o, v: c.v, m, el: c.el, b: c.b, oa: c.oa, dmg: c.dmg, sm: c.sm, w: c.w, h: (c.h & ~1) | (m ? 1 : 0) })
const permute = (v, p) => [v[p[0]], v[p[1]], v[p[2]], v[p[3]], v[p[4]], v[p[5]], v[p[6]], v[p[7]]]
function rotated(v, steps) {
  let out = v
  for (let i = 0; i < steps; i++) out = permute(out, CW)
  return out
}
const fromCard = card => mk(card.owner, KEYS.map(k => card.values[k]), !!card.movedThisTurn, card.element || null, card.baseValues ? KEYS.map(k => card.baseValues[k] ?? card.values[k]) : undefined, card.oath || 0)

function fromGame(game) {
  const cells = new Array(25).fill(null), blocked = new Uint8Array(25)
  blocked[0] = blocked[4] = blocked[20] = blocked[24] = 1
  for (const [r, c] of game.blockedCells || []) blocked[r * 5 + c] = 1
  for (let r = 0; r < 5; r++) for (let c = 0; c < 5; c++) if (game.board[r][c]) cells[r * 5 + c] = fromCard(game.board[r][c])
  const pw = [null, {}, {}]
  for (let p = 1; p <= 2; p++) {
    for (const t of POWER_TYPES) pw[p][t] = 0
    for (const t of game.powerCardHand?.[p] || []) if (t in pw[p]) pw[p][t]++
  }
  const al = game.actionsLeft
  return {
    cells, blocked, pw,
    hands: [null, (game.players[1].hand || []).map(fromCard), (game.players[2].hand || []).map(fromCard)],
    cp: game.currentPlayer, place: al.placement, moves: al.moves, attack: al.attack,
    cellEl: game.adventureMode && game.cellElements ? game.cellElements.flat() : null,
    elCard: game.adventureMode ? game.elementCard || null : null,
  }
}
const clone = s => ({ cells: s.cells, blocked: s.blocked, pw: s.pw, hands: s.hands, cp: s.cp, place: s.place, moves: s.moves, attack: s.attack, cellEl: s.cellEl, elCard: s.elCard })
const elOK = (s, i, card) => !s.cellEl || !s.cellEl[i] || s.cellEl[i] === card.el

function hashOf(s) {
  let h = s.cp * 7 + s.place * 3 + s.moves * 5 + s.attack
  const cells = s.cells
  for (let i = 0; i < 25; i++) { const c = cells[i]; h = (Math.imul(h, 31) + (c ? c.h : s.blocked[i] ? 3 : 7)) | 0 }
  h = (Math.imul(h, 31) + s.hands[1].length * 17 + s.hands[2].length) | 0
  for (let p = 1; p <= 2; p++) for (const t of POWER_TYPES) h = (Math.imul(h, 13) + s.pw[p][t]) | 0
  return h
}
// The shape of a position: which regiment stands where, whichever way it
// faces (a card's worth `w` does not change when it turns), with the cards in
// hand and the action cards left. What is still to play this turn is left out.
function shapeOf(s) {
  let h = 29
  const cells = s.cells
  for (let i = 0; i < 25; i++) { const c = cells[i]; h = (Math.imul(h, 31) + (c ? c.o * 4096 + c.w : s.blocked[i] ? 3 : 7)) | 0 }
  h = (Math.imul(h, 31) + s.hands[1].length * 17 + s.hands[2].length) | 0
  for (let p = 1; p <= 2; p++) for (const t of POWER_TYPES) h = (Math.imul(h, 13) + s.pw[p][t]) | 0
  return h
}
// Exact text form of a position, to recognise "the position my plan expected".
function sigOf(s) {
  const card = c => (c ? `${c.o}${c.m ? 'm' : ''}${c.oa ? 'o' + c.oa : ''}${c.v.join('')}` : '')
  return [
    s.cp, s.place, s.moves, s.attack,
    s.cells.map((c, i) => (c ? card(c) : s.blocked[i] ? '#' : '.')).join(','),
    s.hands[1].map(card).join(','), s.hands[2].map(card).join(','),
    POWER_TYPES.map(t => `${s.pw[1][t]}${s.pw[2][t]}`).join(''),
    s.cellEl ? s.cellEl.map(e => (e ? e[0] : '-')).join('') : '', s.elCard || '',
  ].join('|')
}

// ── Rules ────────────────────────────────────────────────────────────────────
// Does `owner` have a regiment orthogonally next to cell `j`, other than the one
// standing on `except`?
function hasNeighbour(cells, owner, j, except) {
  const nb = N4[j]
  for (let q = 1; q < nb.length; q += 2) {
    const k = nb[q]
    if (k !== except && cells[k] && cells[k].o === owner) return true
  }
  return false
}
// Soutien (attackSupporters in App.jsx): an attack made from cell `from` on
// cell `j` is backed when `owner` has another regiment orthogonally next to `j`
// that shares a corner with the attacker's cell, which rules out the cell
// straight across `j` (2j - from on the flat board). `skip` leaves one more
// cell out: the regiment that would have to leave it to make the attack.
function hasSupport(cells, owner, j, from, skip) {
  const nb = N4[j], across = 2 * j - from
  for (let q = 1; q < nb.length; q += 2) {
    const k = nb[q]
    if (k !== from && k !== across && k !== skip && cells[k] && cells[k].o === owner) return true
  }
  return false
}
function spendPower(n, type) {
  const p = n.cp
  n.pw = [null, n.pw[1], n.pw[2]]
  n.pw[p] = { ...n.pw[p], [type]: n.pw[p][type] - 1 }
}
// Internal actions: {t:'place',hi,to} {t:'move',from,to} {t:'pivot',at,ccw}
// {t:'attack',from,to,d} {t:'power',p,at,to|steps}. Returns the new position.
function apply(s, a) {
  const n = clone(s), cells = n.cells = s.cells.slice(), p = s.cp
  switch (a.t) {
    case 'place': {
      const hand = s.hands[p].slice(), card = hand.splice(a.hi, 1)[0]
      n.hands = [null, s.hands[1], s.hands[2]]; n.hands[p] = hand
      cells[a.to] = card; n.place--
      return n
    }
    case 'move':
      cells[a.to] = withMoved(cells[a.from], true); cells[a.from] = null; n.moves--
      return n
    case 'pivot': {
      const c = cells[a.at]
      cells[a.at] = mk(c.o, permute(c.v, a.ccw ? CCW : CW), true, c.el, permute(c.b, a.ccw ? CCW : CW), c.oa); n.moves--
      return n
    }
    case 'attack': {
      const A = cells[a.from], B = cells[a.to], ak = SIDE[a.d], dk = SIDE[OPPD[a.d]]
      const hit = hasSupport(cells, A.o, a.to, a.from, -1) ? 2 : 1
      const va = A.v.slice(), vb = B.v.slice()
      let aDead = false, bDead = false
      for (let i = 0; i < 3; i++) {
        if (--va[ak[i]] < 0) aDead = true
        if ((vb[dk[i]] -= hit) < 0) bDead = true
      }
      cells[a.from] = aDead ? null : mk(A.o, va, A.m, A.el, A.b, A.oa)
      cells[a.to] = bDead ? null : mk(B.o, vb, B.m, B.el, B.b, B.oa)
      n.attack--
      return n
    }
    case 'power': {
      spendPower(n, a.p)
      const c = cells[a.at]
      if (a.p === 'block') { n.blocked = s.blocked.slice(); n.blocked[a.at] = 1 }
      else if (a.p === 'switch') cells[a.at] = mk(c.o, rotated(c.v, a.steps), c.m, c.el, rotated(c.b, a.steps), c.oa)
      else if (a.p === 'push') { cells[a.to] = c; cells[a.at] = null }
      else if (a.p === 'buff') cells[a.at] = mk(c.o, c.v.map((x, i) => (x < c.b[i] ? x + 1 : x)), c.m, c.el, c.b, c.oa)
      else if (a.p === 'recall') {
        cells[a.at] = null
        n.hands = [null, s.hands[1], s.hands[2]]; n.hands[p] = [...s.hands[p], c.oa ? mk(c.o, c.v, c.m, c.el, c.b) : c]
      }
      else if (a.p === 'breach') { n.blocked = s.blocked.slice(); n.blocked[a.at] = 0 }
      else if (a.p === 'oath') cells[a.at] = mk(c.o, c.v, c.m, c.el, c.b, 2)
      else if (a.p === 'relief') {
        const hand = s.hands[p].slice()
        cells[a.at] = hand[a.hi]; hand[a.hi] = mk(c.o, c.v, false, c.el, c.b)
        n.hands = [null, s.hands[1], s.hands[2]]; n.hands[p] = hand
      }
      return n
    }
    default: return n
  }
}
// Encerclement (isEncircled in App.jsx): the regiment on cell `i` is encircled
// when its 4 sides are all shut by the board edge, a corner/Barrage or an
// opposing regiment, at least ENCIRCLE_MIN_CONTACTS of them by such a regiment
// (1: a single one is enough, same constant as in App.jsx). An empty side or
// one held by an ally of its own means it is not.
// `army`: the whole army of its owner is shut in (armyShut): every regiment of
// it is then encircled, whatever shuts its sides.
const ENCIRCLE_MIN_CONTACTS = 1
function shutAt(cells, blocked, i, army) {
  const c = cells[i], nb = N4[i]
  if (c.oa) return false // (under a Serment)
  if (army) return true
  let contacts = 0
  for (let q = 1; q < nb.length; q += 2) {
    const j = nb[q]
    if (blocked[j]) continue
    const x = cells[j]
    if (!x || x.o === c.o) return false
    contacts++
  }
  return contacts >= ENCIRCLE_MIN_CONTACTS
}
// True when the whole of player `p`'s army is shut in (App.jsx: armyShut):
// nothing in `hand`, at least one regiment, and not one of them next to a free
// cell. A last card behind obstacles is the first case of it.
function armyShut(cells, blocked, hand, p) {
  if (hand.length) return false
  let n = 0
  for (let i = 0; i < 25; i++) {
    const c = cells[i]
    if (!c || c.o !== p) continue
    n++
    const nb = N4[i]
    for (let q = 1; q < nb.length; q += 2) { const j = nb[q]; if (!blocked[j] && !cells[j]) return false }
  }
  return n > 0
}
// The free cells next to the regiments of `p`, who has nothing in hand (null
// otherwise, or when `p` has no regiment): what is left to shut for their army
// to be shut in. `foes`: how many opposing regiments stand on its sides.
function armyOpenings(cells, blocked, hand, p) {
  if (hand.length) return null
  const open = []
  let n = 0, foes = 0
  for (let i = 0; i < 25; i++) {
    const c = cells[i]
    if (!c || c.o !== p) continue
    n++
    const nb = N4[i]
    for (let q = 1; q < nb.length; q += 2) {
      const j = nb[q]
      if (blocked[j]) continue
      if (!cells[j]) { if (!open.includes(j)) open.push(j) } else if (cells[j].o !== p) foes++
    }
  }
  return n ? { open, foes, n } : null
}
// The board once `owner` has ended a turn: their encircled regiments are gone.
// In the game an encircled regiment cannot move (see generate) and is removed
// one turn late: marked at the end of the opponent's turn, removed at the end
// of its owner's next turn if it is still encircled. The engine does not carry
// the mark: it removes whatever `owner` leaves encircled at the end of their
// own turn. That is the same thing for a regiment the opponent shut in (it was
// marked a turn ago); it differs only for one its owner walks into a shut cell,
// which the game marks first and removes a turn later, so the engine merely
// thinks that mistake costs a turn sooner than it does.
// Returns the same array when nothing goes.
// How close `foe`'s army is to being shut in by obstacles alone, which nothing
// can undo (no regiment to destroy or push away) and so ends the match: 2 it
// is, 1 it has one free cell left next to it and the other player holds a
// Barrage, 0 otherwise (also when `foe` still has a card in hand, or when an
// opposing regiment stands on one of its sides: that is an Encerclement its
// owner may still break, which the simulated reply judges; or when several
// regiments are shut in together and `foe` holds a Rappel, which takes one of
// them back in hand and so opens the army again).
function walled(s, foe) {
  const army = armyOpenings(s.cells, s.blocked, s.hands[foe], foe)
  if (!army || army.foes || (army.n > 1 && s.pw[foe].recall > 0) || s.pw[foe].breach > 0) return 0
  const opens = army.open.length
  return opens === 0 ? 2 : opens === 1 && s.pw[3 - foe].block > 0 ? 1 : 0
}
function afterEncirclement(cells, blocked, owner, hand) {
  const lone = armyShut(cells, blocked, hand, owner)
  let out = cells
  for (let i = 0; i < 25; i++) {
    const c = cells[i]
    if (c && c.o === owner && shutAt(cells, blocked, i, lone)) { if (out === cells) out = cells.slice(); out[i] = null }
  }
  return out
}
// How near `closer` is to an Encerclement with what it has to play: `moves`
// steps, `place` placement, its Barrages (`mid`: in the middle of its turn, so
// a regiment that has already moved cannot step again). Fills thr:
//   one   the worth of the best regiment of the other side it can shut: one
//         with no ally on its sides and a single free side left (its whole
//         worth), or two (half of it), each free side being within reach of a
//         regiment (a step that does not leave the victim's side, or a card
//         placed from hand) or of a Barrage, one opposing regiment at least
//         ending on its sides;
//   army  when the other side has nothing in hand and every free cell next to
//         its regiments can be shut the same way (armyShut): how many of
//         them are left, 0 otherwise.
// It is an estimate, not a search: it does not check that two cells are shut
// by two different regiments, and ignores what an attack or a Déplacement
// could add. The search itself tells whether the ring closes.
const thr = { one: 0, army: 0 }
const orthAdj = (a, b) => { const d = a > b ? a - b : b - a; return d === 5 || (d === 1 && ((a / 5) | 0) === ((b / 5) | 0)) }
function closing(s, cells, closer, moves, place, mid) {
  const v = 3 - closer, blocked = s.blocked, blocks = s.pw[closer].block
  const canPlace = place > 0 && s.hands[closer].length > 0
  thr.one = 0; thr.army = 0
  const steps = moves + (canPlace ? 1 : 0)
  if (steps <= 0 && blocks <= 0) return
  // can a regiment of `closer` come to stand on the free cell j without
  // leaving a side of the regiment on `i` (of any regiment of the army, i < 0)?
  const fill = (j, i) => {
    if (canPlace && inZone(j, closer)) return true
    if (moves <= 0) return false
    const n8 = N8[j]
    for (let k = 0; k < n8.length; k++) {
      const at = n8[k], C = cells[at]
      if (!C || C.o !== closer || (mid && C.m) || !elOK(s, j, C)) continue
      if (i < 0 ? hasNeighbour(cells, v, at, -1) : orthAdj(at, i)) continue
      return true
    }
    return false
  }
  for (let i = 0; i < 25; i++) {
    const B = cells[i]
    if (!B || B.o !== v || B.w <= thr.one) continue
    const nb = N4[i]
    let f1 = -1, f2 = -1, nf = 0, contacts = 0, ally = false
    for (let q = 1; q < nb.length; q += 2) {
      const j = nb[q]
      if (blocked[j]) continue
      const x = cells[j]
      if (!x) { if (nf++ === 0) f1 = j; else f2 = j } else if (x.o === v) { ally = true; break } else contacts++
    }
    if (ally || nf === 0 || nf > 2) continue
    if (nf === 1) { if ((contacts > 0 && blocks > 0) || fill(f1, i)) thr.one = B.w; continue }
    if (B.w * 0.5 <= thr.one) continue
    const r1 = fill(f1, i), r2 = fill(f2, i)
    if ((r1 && r2 && steps >= 2) || ((r1 || r2) && blocks > 0) || (contacts > 0 && blocks >= 2)) thr.one = B.w * 0.5
  }
  if (!s.hands[v].length) {
    const army = armyOpenings(cells, blocked, s.hands[v], v)
    if (army && army.open.length > 0 && army.open.length <= steps + blocks) {
      let r = 0
      for (const j of army.open) if (fill(j, -1)) r++
      if (army.open.length - Math.min(r, steps) <= blocks) thr.army = army.open.length
    }
  }
}
function endTurn(s) {
  const n = clone(s), p = s.cp
  const cells = n.cells = afterEncirclement(s.cells, s.blocked, p, s.hands[p]).slice()
  for (let i = 0; i < 25; i++) { const c = cells[i]; if (c && c.o === p) cells[i] = c.oa ? mk(c.o, c.v, false, c.el, c.b, c.oa - 1) : c.m ? withMoved(c, false) : c }
  n.cp = 3 - p; n.place = 1; n.moves = 2; n.attack = 1
  return n
}

// ── Static evaluation ────────────────────────────────────────────────────────
// Filled by evalParts for both players (index 1 and 2), then combined by
// combine() according to whose perspective and whose move it is.
const mat = [0, 0, 0], cnt = [0, 0, 0], press = [0, 0, 0], pos = [0, 0, 0], kill = [0, 0, 0], reach = [0, 0, 0], pwv = [0, 0, 0]
// Best side a player's hand can present in each direction (cached on the array).
function handBest(hand) {
  if (hand.hb) return hand.hb
  const hb = [0, 0, 0, 0]
  for (const c of hand) for (let d = 0; d < 4; d++) if (c.sm[d] > hb[d]) hb[d] = c.sm[d]
  return (hand.hb = hb)
}
// `s` gives whose turn it is and what that player can still do this turn; the
// other player is assumed to start a fresh turn next. `cells` is the board to
// judge (s.cells, or the same after an Encerclement).
function evalParts(s, cells) {
  const act = s.cp, hands = s.hands, blocked = s.blocked
  for (let p = 1; p <= 2; p++) {
    let m = 0
    const h = hands[p]
    for (let i = 0; i < h.length; i++) m += h[i].w
    mat[p] = m; cnt[p] = h.length; press[p] = pos[p] = kill[p] = reach[p] = 0
    let v = 0
    for (const t of POWER_TYPES) v += s.pw[p][t] * PW[t]
    pwv[p] = v
  }
  for (let i = 0; i < 25; i++) {
    const A = cells[i]
    if (!A) continue
    const o = A.o, e = 3 - o, row = (i / 5) | 0
    cnt[o]++; mat[o] += A.w
    pos[o] += PRES[o] + ADV[o] * (o === 1 ? row : 4 - row)
    const nb = N4[i]
    for (let q = 0; q < nb.length; q += 2) {
      const d = nb[q], j = nb[q + 1], B = cells[j]
      if (!B) {
        // A weak side facing a free cell: can the enemy bring an attacker there
        // (one already next to that cell, or one from their hand) and strike?
        if (blocked[j]) continue
        const m = A.sm[d]
        if (m > 1) continue
        pos[o] -= m === 0 ? T.VUL0 : T.VUL1
        const eActs = e === act
        if (eActs && s.attack <= 0) continue
        if (m === 1 && !hasSupport(cells, e, i, j, -1)) continue // a 1 only dies to a hit from j that is supported
        if (reach[e] >= A.w) continue
        const need = OPPD[d]
        let ok = false
        if (!eActs || s.moves > 0) {
          const n8 = N8[j]
          for (let k = 0; k < n8.length; k++) {
            const C = cells[n8[k]]
            if (!C || C.o !== e || C.sm[need] < 1 || (eActs && C.m) || !elOK(s, j, C)) continue
            // the supporter itself stepping in would take its support away
            if (m === 1 && !hasSupport(cells, e, i, j, n8[k])) continue
            ok = true; break
          }
        }
        if (!ok && hands[e].length && (!eActs || s.place > 0) && handBest(hands[e])[need] >= 1) {
          ok = inZone(j, e) || ((!eActs || s.moves > 0) && NEAR_ZONE[e][j])
        }
        if (ok) reach[e] = A.w
        continue
      }
      if (B.o === o) continue
      // A could attack B right now.
      const a = A.sm[d], b = B.sm[OPPD[d]]
      const hit = hasSupport(cells, o, j, i, -1) ? 2 : 1
      if (a === 0) { // the attacker dies of it: only a trade can be worth it
        if (b < hit && B.w - A.w > kill[o]) kill[o] = B.w - A.w
        continue
      }
      if (b < hit) { if (B.w > kill[o]) kill[o] = B.w; continue }
      // No kill yet: credit the duel to this side if it can finish it alone.
      const k = Math.ceil((b + 1) / hit)
      if (a >= k) press[o] += B.w * T.PRESS / k
    }
  }
  if (SEEK[1] || SEEK[2]) for (let o = 1; o <= 2; o++) {
    if (!SEEK[o]) continue
    for (let i = 0; i < 25; i++) {
      const A = cells[i]
      if (!A || A.o !== o) continue
      let d = 9
      const row = STEPS[i]
      for (let j = 0; j < 25; j++) { const B = cells[j]; if (B && B.o !== o && row[j] < d) d = row[j] }
      // (no enemy on the board: toward its camp, where its cards come down)
      if (d === 9) d = 1 + (o === 1 ? Math.max(0, 3 - ((i / 5) | 0)) : Math.max(0, ((i / 5) | 0) - 1))
      pos[o] -= SEEK[o] * (d - 1)
    }
  }
}
// Value of the position last given to evalParts, seen by `me`.
//   mid = false: `stm` is about to start a fresh turn.
//   mid = true:  `stm` is in the middle of its turn (attackLeft says whether it
//                still holds its attack): used to order the beam, so a kill it
//                has just set up counts almost as if already taken.
function combine(me, stm, mid, attackLeft, cfg) {
  const op = 3 - me
  if (cnt[op] === 0) return cnt[me] === 0 ? 0 : WIN
  if (cnt[me] === 0) return -WIN
  const other = 3 - stm
  const forStm = mid
    ? Math.max(attackLeft ? T.K_NOW * kill[stm] : T.K_LATER * kill[stm], T.K_NOW * 0.9 * reach[stm])
    : Math.max(T.K_NEXT * kill[stm], T.K_REACH * reach[stm])
  const forOther = mid ? Math.max(T.K_NEXT * kill[other], T.K_REACH * reach[other]) : T.K_LATER * kill[other]
  const tactics = stm === me ? forStm - forOther : forOther - forStm
  return (mat[me] + life(cnt[me])) * cfg.own - (mat[op] + life(cnt[op])) * cfg.opp
    + press[me] - press[op] + pos[me] - pos[op] + pwv[me] - pwv[op] + tactics * cfg.foresight
}

// ── Move generation ──────────────────────────────────────────────────────────
// `focus` = true narrows the list to what can matter against the enemy's
// regiments (used for the simulated reply, where only the damage it can do is
// of interest and the full list would cost too much).
function generate(s, focus) {
  const p = s.cp, e = 3 - p, cells = s.cells, blocked = s.blocked, out = []
  // near1[i]: orthogonally next to an enemy regiment; near2[i]: within two cells
  // of one; mine1[i]: orthogonally next to one of the player's own.
  const near1 = new Uint8Array(25), near2 = new Uint8Array(25), mine1 = new Uint8Array(25)
  let enemies = 0
  for (let i = 0; i < 25; i++) {
    const c = cells[i]
    if (!c) continue
    if (c.o !== e) { const nb = N4[i]; for (let q = 1; q < nb.length; q += 2) mine1[nb[q]] = 1; continue }
    enemies++
    const nb = N4[i]
    for (let q = 1; q < nb.length; q += 2) near1[nb[q]] = 1
    const n8 = N8[i]
    near2[i] = 1
    for (let k = 0; k < n8.length; k++) { near2[n8[k]] = 1; const m8 = N8[n8[k]]; for (let x = 0; x < m8.length; x++) near2[m8[x]] = 1 }
  }
  const loneP = armyShut(cells, blocked, s.hands[p], p) // the player's whole army shut in: none of it moves (shutAt)
  if (s.attack > 0) for (let i = 0; i < 25; i++) {
    const A = cells[i]
    if (!A || A.o !== p) continue
    const nb = N4[i]
    for (let q = 0; q < nb.length; q += 2) {
      const d = nb[q], j = nb[q + 1], B = cells[j]
      if (!B || B.o !== e) continue
      // never throw a regiment away for nothing
      if (A.sm[d] === 0 && B.sm[OPPD[d]] >= (hasSupport(cells, p, j, i, -1) ? 2 : 1)) continue
      out.push({ t: 'attack', from: i, to: j, d })
    }
  }
  if (s.moves > 0) for (let i = 0; i < 25; i++) {
    const A = cells[i]
    if (!A || A.o !== p || A.m) continue
    // an encircled regiment cannot move; it may still pivot (below) and attack
    const n8 = shutAt(cells, blocked, i, loneP) ? [] : N8[i]
    for (let k = 0; k < n8.length; k++) {
      const j = n8[k]
      if (cells[j] || blocked[j] || !elOK(s, j, A)) continue
      if (focus && !near1[j] && !near1[i]) continue
      out.push({ t: 'move', from: i, to: j })
    }
    if (focus ? near1[i] : near2[i]) { out.push({ t: 'pivot', at: i, ccw: false }); out.push({ t: 'pivot', at: i, ccw: true }) }
  }
  if (s.place > 0 && s.hands[p].length) {
    const hand = s.hands[p], seen = new Set()
    for (let hi = 0; hi < hand.length; hi++) {
      const card = hand[hi]
      if (seen.has(card.h)) continue // identical cards: one is enough
      seen.add(card.h)
      for (let i = p === 1 ? 0 : 15, end = i + 10; i < end; i++) {
        if (cells[i] || blocked[i] || !elOK(s, i, card)) continue
        if (focus && !near2[i]) continue
        out.push({ t: 'place', hi, to: i })
      }
    }
  }
  if (!enemies) return out
  const pw = s.pw[p]
  if (pw.block > 0) {
    // Barrage is only ever worth its card when it shuts the last open side of an
    // enemy regiment that one of ours already touches and none of its own
    // allies does: an Encerclement (the regiment goes a turn later, unless its
    // owner breaks the ring: the simulated answer is what tells).
    // An enemy army with nothing in hand needs no regiment of ours next to it:
    // it is encircled as a whole once the last free cell next to it is shut
    // (armyShut), and when none of ours touches it nothing can free it. There
    // the Barrages alone do it, two of them if it takes two (the second is
    // offered again once the first is down).
    const armyE = armyOpenings(cells, blocked, s.hands[e], e)
    const shutE = armyE && armyE.open.length <= 2 ? armyE.open : null
    for (let i = 0; i < 25; i++) {
      const c = cells[i]
      if (!c || c.o !== e) continue
      const nb = N4[i]
      let contacts = 0, open = -1, open2 = -1, opens = 0, allies = 0
      for (let q = 1; q < nb.length; q += 2) {
        const j = nb[q]
        if (blocked[j]) continue
        if (!cells[j]) { opens++; open2 = open; open = j } else if (cells[j].o === p) contacts++; else allies++
      }
      if (allies || contacts < ENCIRCLE_MIN_CONTACTS) continue
      if (opens === 1 && !(shutE && shutE.includes(open))) out.push({ t: 'power', p: 'block', at: open })
    }
    if (shutE && (shutE.length === 1 || (shutE.length === 2 && pw.block >= 2))) for (const at of shutE) out.push({ t: 'power', p: 'block', at })
  }
  if (pw.switch > 0 || pw.buff > 0 || pw.recall > 0 || pw.push > 0) for (let i = 0; i < 25; i++) {
    const c = cells[i]
    if (!c) continue
    if (c.o === e) {
      // an enemy regiment in contact with ours: turn its weak side round
      if (pw.switch > 0 && hasNeighbour(cells, p, i, -1)) for (let steps = 1; steps <= 3; steps++) out.push({ t: 'power', p: 'switch', at: i, steps })
      // shove it into reach of our regiments, or out of reach of the one it threatens
      if (pw.push > 0) {
        const n8 = N8[i]
        for (let k = 0; k < n8.length; k++) {
          const j = n8[k]
          if (!cells[j] && !blocked[j] && (mine1[j] || mine1[i])) out.push({ t: 'power', p: 'push', at: i, to: j })
        }
      }
    } else if (near1[i]) {
      if (pw.switch > 0) for (let steps = 1; steps <= 3; steps++) out.push({ t: 'power', p: 'switch', at: i, steps })
      if (pw.buff > 0 && c.dmg) out.push({ t: 'power', p: 'buff', at: i }) // (only a regiment that has lost points is a target)
      if (pw.recall > 0) out.push({ t: 'power', p: 'recall', at: i })
    }
  }
  // Brèche: any Barrage. Serment: a regiment of ours whose ring is shut.
  // Relève: a worn regiment for the strongest card of the hand, if stronger.
  if (pw.breach > 0) for (let i = 1; i < 24; i++) if (blocked[i] && i !== 4 && i !== 20) out.push({ t: 'power', p: 'breach', at: i })
  if (pw.oath > 0 || pw.relief > 0) {
    const hand = s.hands[p], lone = armyShut(cells, blocked, hand, p)
    let hi = -1
    if (pw.relief > 0) for (let k = 0; k < hand.length; k++) if (hi < 0 || hand[k].w > hand[hi].w) hi = k
    for (let i = 0; i < 25; i++) {
      const c = cells[i]
      if (!c || c.o !== p) continue
      if (pw.oath > 0 && !c.oa && shutAt(cells, blocked, i, lone)) out.push({ t: 'power', p: 'oath', at: i })
      if (hi >= 0 && c.dmg && hand[hi].w > c.w && elOK(s, i, hand[hi])) out.push({ t: 'power', p: 'relief', at: i, hi })
    }
  }
  return out
}
// What a turn owes before it can end (App.jsx, turnEndBlocker): one action that
// counts. Everything counts but the pivot (and the Adventure element card,
// which is not searched here): a placement, a move, an attack, an action card.
const countsAsActing = a => a.t !== 'pivot'
// Whether the player to move has, anywhere, an action that counts: the same
// list and the same checks as App.jsx's anyCountedAction. When there is none
// the turn may end with nothing played.
function anyCounted(s) {
  const p = s.cp, e = 3 - p, cells = s.cells, blocked = s.blocked, pw = s.pw[p]
  const lone = s.moves > 0 && armyShut(cells, blocked, s.hands[p], p)
  let regiments = 0, own = 0, free = 0, worn = 0, barrages = 0, unsworn = 0
  for (let i = 0; i < 25; i++) {
    const c = cells[i]
    if (!c) { if (!blocked[i]) free++; else if (i !== 0 && i !== 4 && i !== 20 && i !== 24) barrages++; continue }
    regiments++
    if (c.o === p) {
      own++; if (c.dmg) worn++; if (!c.oa) unsworn++
      if (s.attack > 0) { const nb = N4[i]; for (let q = 1; q < nb.length; q += 2) { const B = cells[nb[q]]; if (B && B.o === e) return true } }
      if (s.moves > 0 && !c.m && !shutAt(cells, blocked, i, lone)) for (const j of N8[i]) if (!cells[j] && !blocked[j] && elOK(s, j, c)) return true
    } else if (pw.push > 0) for (const j of N8[i]) if (!cells[j] && !blocked[j]) return true
  }
  if ((pw.block > 0 && free) || (pw.switch > 0 && regiments) || (pw.buff > 0 && worn) || (pw.recall > 0 && own) || (pw.breach > 0 && barrages) || (pw.oath > 0 && unsworn) || (pw.relief > 0 && own && s.hands[p].length)) return true
  if (s.place > 0) for (const card of s.hands[p]) for (let i = p === 1 ? 0 : 15, end = i + 10; i < end; i++) if (!cells[i] && !blocked[i] && elOK(s, i, card)) return true
  return false
}
// What generate() leaves out because it is never worth playing: an attack that
// only loses the regiment, an action card with nothing to gain. When the turn
// owes its action and nothing else counts (no move, no placement), one of them
// has to be played all the same, and the search picks the cheapest.
function lastResort(s) {
  const p = s.cp, e = 3 - p, cells = s.cells, blocked = s.blocked, pw = s.pw[p], out = []
  for (let i = 0; i < 25; i++) {
    const c = cells[i]
    if (!c) {
      if (pw.block > 0 && !blocked[i]) out.push({ t: 'power', p: 'block', at: i })
      else if (pw.breach > 0 && blocked[i] && i !== 0 && i !== 4 && i !== 20 && i !== 24) out.push({ t: 'power', p: 'breach', at: i })
      continue
    }
    if (pw.switch > 0) for (let steps = 1; steps <= 3; steps++) out.push({ t: 'power', p: 'switch', at: i, steps })
    if (c.o === p) {
      if (pw.buff > 0 && c.dmg) out.push({ t: 'power', p: 'buff', at: i })
      if (pw.recall > 0) out.push({ t: 'power', p: 'recall', at: i })
      if (pw.oath > 0 && !c.oa) out.push({ t: 'power', p: 'oath', at: i })
      if (pw.relief > 0 && s.hands[p].length && elOK(s, i, s.hands[p][0])) out.push({ t: 'power', p: 'relief', at: i, hi: 0 })
      if (s.attack > 0) { const nb = N4[i]; for (let q = 0; q < nb.length; q += 2) { const B = cells[nb[q + 1]]; if (B && B.o === e) out.push({ t: 'attack', from: i, to: nb[q + 1], d: nb[q] }) } }
    } else if (pw.push > 0) for (const j of N8[i]) if (!cells[j] && !blocked[j]) out.push({ t: 'power', p: 'push', at: i, to: j })
  }
  return out
}

// ── Search ───────────────────────────────────────────────────────────────────
// Beam search over the turn of the player to move in `s0`, scored from `me`'s
// point of view. Every position met is a candidate place to stop, once the
// turn has had the action it owes (`acted`, see countsAsActing) or when no
// such action exists: the best `keep` of them are returned, each as
// {acts, s, v} with v the value if the turn ended there.
// No two of them have the same shape (shapeOf): of the turns that put the same
// regiments on the same cells, only the one that looks best stays (the
// shortest way to it when several are worth the same). Kept by value alone,
// the candidates were often one idea a dozen times over, the same placement
// with this or that regiment turned, or the same position reached in another
// order: when the opponent's answer refuted the idea, it refuted them all and
// nothing else was left to play.
// The real turn is planned from what it has already played (planTurn); the
// simulated reply is searched as free to stop anywhere (acted0 = true: a reply
// is only there to find the damage the opponent can do).
// `refuted` (the simulated reply only, keep = 1): a test on the worst value
// found so far. The value of a reply can only go down as the search goes on,
// so once it says the candidate turn is beaten the search stops there: the
// exact value no longer matters. The plans are the same, move for move; a
// plan takes about a third less time.
function searchTurn(s0, me, cfg, width, keep, focus, acted0, refuted) {
  const active = s0.cp, other = 3 - active, sign = active === me ? 1 : -1
  const finals = []
  const consider = (acts, s, v) => {
    const g = keep > 1 ? shapeOf(s) : 0 // a single candidate: the best one, whatever its shape
    let worst = -1
    for (let i = 0; i < finals.length; i++) {
      const f = finals[i]
      if (f.g === g) {
        if (v * sign > f.v * sign || (v === f.v && acts.length < f.acts.length)) finals[i] = { acts, s, v, g }
        return
      }
      if (worst < 0 || f.v * sign < finals[worst].v * sign) worst = i
    }
    if (finals.length < keep) finals.push({ acts, s, v, g })
    else if (v * sign > finals[worst].v * sign) finals[worst] = { acts, s, v, g }
  }
  const score = s => {
    const board = afterEncirclement(s.cells, s.blocked, active, s.hands[active])
    evalParts(s, board)
    let ord = combine(me, active, true, s.attack > 0, cfg), endv = combine(me, other, false, false, cfg)
    // What the side to move leaves encircled on the other side. Those
    // regiments only go at the end of the other side's turn, and only if the
    // ring still holds: the position is worth what it is with them, moved by
    // the share cfg.ring toward what it is without them. Without this a ring
    // closed on the bot by the simulated reply cost it nothing (the reply is
    // judged before the regiment goes), and a ring the bot could close earned
    // nothing until the reply was simulated, which most such turns never
    // reached: they were not among the candidates.
    // The share is not the same on both sides: T.RING for a ring the bot
    // closes (its owner often breaks it, and a Barrage spent on a ring that
    // does not hold is lost), T.RING_OWN for one the simulated reply closes on
    // the bot (in self-play three marked regiments in four are removed).
    const share = sign > 0 ? cfg.ring : cfg.ringOwn
    if (share > 0) {
      const gone = afterEncirclement(board, s.blocked, other, s.hands[other])
      if (gone !== board) {
        evalParts(s, gone)
        const d = (combine(me, other, false, false, cfg) - endv) * share
        ord += d; endv += d
      }
    }
    // What leads to a ring (see closing). A ring that takes two or three
    // actions to close (two steps and a Barrage around a regiment, the last
    // free cells next to an army with nothing in hand) paid nothing before
    // its last action, so its first ones fell out of the beam: the bot did
    // not close it, and above all did not see the opponent close it in the
    // simulated reply. Two terms:
    // - what the side to move can still shut this turn orders the beam
    //   (T.CLOSE_*), for the bot's own turn and for the reply alike;
    // - what the other side can shut on its next turn is counted against
    //   the side to move (T.LIBERTY*): a regiment alone with one free side
    //   left, an army with nothing in hand and fewer free cells next to it
    //   than the opponent has ways of shutting them. That one is in the value
    //   of a stopping point, so it also decides which turns are kept as
    //   candidates: without it they could all leave the same regiment or the
    //   same army exposed, and the reply refuted them all.
    if (cfg.closing > 0) {
      closing(s, board, active, s.moves, s.place, true)
      ord += sign * cfg.closing * (T.CLOSE_ONE * thr.one + (thr.army ? T.CLOSE_ARMY / thr.army : 0))
      closing(s, board, other, 2, 1, false)
      const t = cfg.closing * (T.LIBERTY * thr.one + (thr.army ? T.LIBERTY_ARMY / thr.army : 0))
      ord -= sign * t; endv -= sign * t
    }
    // The other side's army walled in is a match won by the side to move
    // (and one lost by `me` when this is the simulated reply). One Barrage
    // short of it only counts for the order of the beam, so that the first of
    // two Barrages, worth nothing by itself, is not dropped on the way.
    const w = walled(s, other)
    if (w === 2) { ord += sign * WIN / 2; endv += sign * WIN / 2 } else if (w === 1) ord += sign * WIN / 4
    return [ord, endv]
  }
  const canStop = (s, acted) => acted || !anyCounted(s)
  if (canStop(s0, acted0)) { consider([], s0, score(s0)[1]); if (refuted && refuted(finals[0].v)) return finals }
  let beam = [{ s: s0, acts: [], acted: acted0 }]
  for (let depth = 0; depth < cfg.depth && beam.length; depth++) {
    const next = []
    for (const node of beam) {
      let cands = generate(node.s, focus)
      // the action is still owed, and it can be played
      const owed = !node.acted && anyCounted(node.s)
      if (owed && !cands.some(countsAsActing)) cands = [...cands, ...lastResort(node.s)]
      for (const a of cands) {
        const ns = apply(node.s, a)
        // A pivot that uses up the last way of playing the owed action is not
        // legal (App.jsx, pivotDodges): it would be a way to pass.
        if (owed && a.t === 'pivot' && !anyCounted(ns)) continue
        const [ord, endv] = score(ns)
        const acted = node.acted || countsAsActing(a)
        const acts = [...node.acts, a]
        if (canStop(ns, acted)) { consider(acts, ns, endv); if (refuted && refuted(finals[0].v)) return finals }
        next.push({ s: ns, acts, acted, ord: ord * sign, h: hashOf(ns) })
      }
    }
    next.sort((x, y) => y.ord - x.ord)
    beam = []
    const seen = new Set()
    for (const n of next) {
      if (seen.has(n.h)) continue // same position reached in another order
      seen.add(n.h)
      beam.push(n)
      if (beam.length >= width) break
    }
  }
  return finals
}
// Worst case for `me` after the opponent's best answer to position `s` (the
// opponent to move, turn just started). With `refuted` (see searchTurn) the
// value returned is only exact when the test never came true: otherwise it is
// some value the test holds for, which is all the caller needs to know.
function replyValue(s, me, cfg, refuted) {
  // (their encircled regiments are lost then: that is what a ring is worth)
  evalParts(s, afterEncirclement(s.cells, s.blocked, s.cp, s.hands[s.cp]))
  let worst = combine(me, me, false, false, cfg) // they could do nothing useful at all
  if (refuted && refuted(worst)) return worst
  // The value searchTurn gives a stopping point is already "turn ended there,
  // `me` to move": the single worst one is the answer.
  const finals = searchTurn(s, me, cfg, cfg.replyWidth, 1, true, true, refuted)
  if (finals.length && finals[0].v < worst) worst = finals[0].v
  return worst
}

// What the turn `acts`, played from `s0`, is worth to `me` once the opponent
// has answered it, as {s, v} with `s` the position it ends on. Null when one
// of its actions cannot be played in that order, or when the turn could not
// end there (`counted`: it already had the action it owes).
const sameAction = (a, b) => a.t === b.t && a.from === b.from && a.to === b.to && a.at === b.at && a.p === b.p && a.steps === b.steps && a.hi === b.hi && a.ccw === b.ccw
function turnValue(s0, acts, me, cfg, counted, refuted) {
  let s = s0, acted = counted
  for (const a of acts) {
    if (!generate(s, false).some(b => sameAction(a, b))) return null
    s = apply(s, a)
    acted = acted || countsAsActing(a)
  }
  if (!acted && anyCounted(s)) return null
  const ended = endTurn(s)
  evalParts(ended, ended.cells)
  return { s, v: cnt[3 - me] === 0 && cnt[me] > 0 ? WIN : replyValue(ended, me, cfg, refuted) }
}
// The plan without the action cards it does not need: each one is taken out
// in turn, and stays out when the rest can still be played and leaves the bot
// better off after the opponent's answer (the card kept in hand is worth
// T.POWER). The beam orders its nodes move by move, so a turn it built around
// a card can end on a blow that no longer needs it: a Barrage closing a ring
// on a regiment the same turn then destroys, a Rotation before an attack that
// kills either way. One plan in six that played a card played one for nothing.
function trimPlan(s0, plan, me, cfg, counted) {
  let v = null
  for (let i = 0; i < plan.acts.length; i++) {
    if (plan.acts[i].t !== 'power') continue
    if (v === null) {
      const whole = turnValue(s0, plan.acts, me, cfg, counted)
      if (!whole) return plan // a turn made of last resorts: left as it is
      v = whole.v
    }
    const acts = plan.acts.filter((_, k) => k !== i)
    const floor = v // the plan without the card only matters if it is worth more than with it
    const r = turnValue(s0, acts, me, cfg, counted, x => x <= floor)
    if (r && r.v > v) { plan = { acts, s: r.s, v: plan.v }; v = r.v; i = -1 }
  }
  return plan
}

// Mode Aventure: whether/where to spend the free element card of the turn.
// An element shuts a cell to every card of another element, for placement and
// for movement alike, so the card is spent on whichever row or column leaves
// this player's own cards the most room: first the hand cards that can be
// placed at all (one stuck in hand does nothing, and a player left with no
// legal action has to give the match up), then how many cells each can take,
// then where the regiments already on the board can step. It is deliberately
// never aimed at shutting the opponent in: only the player's own freedom counts.
function elementAction(s) {
  if (!s.cellEl || !s.elCard) return null
  const p = s.cp, hand = s.hands[p], cells = s.cells, blocked = s.blocked
  const room = grid => {
    let v = 0
    for (const card of hand) {
      let n = 0
      for (let i = p === 1 ? 0 : 15, end = i + 10; i < end; i++) if (!cells[i] && !blocked[i] && (!grid[i] || grid[i] === card.el)) n++
      v += (n ? 20 : 0) + n
    }
    for (let i = 0; i < 25; i++) {
      const c = cells[i]
      if (!c || c.o !== p) continue
      for (const j of N8[i]) if (!cells[j] && !blocked[j] && (!grid[j] || grid[j] === c.el)) v += 1.5
    }
    return v
  }
  let best = null, bestV = room(s.cellEl) + 2 // not worth an action for next to nothing
  for (const axis of ['row', 'col']) for (let index = 0; index < 5; index++) {
    const grid = s.cellEl.slice()
    for (let k = 0; k < 5; k++) grid[axis === 'row' ? index * 5 + k : k * 5 + index] = s.elCard
    const v = room(grid)
    if (v > bestV) { bestV = v; best = { axis, index } }
  }
  return best
}
function applyElement(s, axis, index) {
  const n = clone(s)
  n.cellEl = s.cellEl.slice()
  for (let k = 0; k < 5; k++) n.cellEl[axis === 'row' ? index * 5 + k : k * 5 + index] = s.elCard
  n.elCard = null
  return n
}

// Personalities of the disguised online-fallback bot: how much it values its
// own regiments against the enemy's. Above 1 it accepts worse trades to do
// damage; below 1 it protects what it has.
const AGGRESSION = { agressif: 1.18, defensif: 0.87, equilibre: 1, opportuniste: 1.08 }
const MUST_FIGHT = 3 // behind on the points while the quiet rule is running, see planTurn

function toExternal(a) {
  const rc = i => [(i / 5) | 0, i % 5]
  switch (a.t) {
    case 'place': { const [r, c] = rc(a.to); return { type: 'place', cardIdx: a.hi, r, c } }
    case 'move': { const [fr, fc] = rc(a.from), [tr, tc] = rc(a.to); return { type: 'move', fr, fc, tr, tc } }
    case 'pivot': { const [r, c] = rc(a.at); return { type: 'pivot', r, c, dir: a.ccw ? 'ccw' : 'cw' } }
    case 'attack': { const [ar, ac] = rc(a.from), [dr, dc] = rc(a.to); return { type: 'attack', ar, ac, dr, dc } }
    case 'power': {
      const [r, c] = rc(a.at)
      if (a.p === 'switch') return { type: 'power', powerType: 'switch', r, c, tr: a.steps }
      if (a.p === 'push') { const [tr, tc] = rc(a.to); return { type: 'power', powerType: 'push', r, c, tr, tc } }
      if (a.p === 'relief') return { type: 'power', powerType: 'relief', r, c, tr: a.hi }
      return { type: 'power', powerType: a.p, r, c }
    }
    default: return { type: 'endTurn' }
  }
}

// Plans the rest of the current player's turn. Returns the list of steps
// [{action, sig}], `sig` being the position each action expects to be played
// from; the last step is always the end of the turn.
const QUIET_FROM = 13, QUIET_FIGHT = 0 // App.jsx: QUIET_FROM_TURN; AI_ASK_QUIET
export function planTurn(game, options = {}) {
  // The quiet rule (App.jsx, quietTurnsLeft): once a request to end the match
  // has been refused, ten turns without an attack end it on the points left on
  // each side's regiments. The search doesn't play that count out; the side
  // that would lose it is made to value damage far above its own safety
  // instead (the same setting as the trailing side in the self-play runs of
  // that rule), and to walk to the enemy (T.FIGHT_SEEK). "Would lose it" is
  // App.jsx's countLeader: fewer points left on its regiments, hand and board.
  const mine = c => [...(game.players[c]?.hand || []), ...game.board.flat().filter(k => k && k.owner === c)]
  const pts = p => mine(p).reduce((n, k) => n + Object.values(k.values).reduce((a, b) => a + b, 0), 0)
  const cp = game.currentPlayer, op = 3 - cp
  // (the rule runs by itself from turn QUIET_FROM, where it used to wait for a
  // request refused: from that turn the side behind goes and fights, after
  // QUIET_FIGHT turns without an attack. 0 was kept of 0, 3 and 6, the value
  // closest to the side ahead asking after six quiet turns: between two
  // full-strength bots, 51 % of matches end by elimination in 30 turns at the
  // median with 0, 48 % in 33 with 3, 43 % in 34 with 6, for 53 % in 35 under
  // the rule that needed a refusal; 400 matches a figure)
  const quietRun = game.turn - (game.quietSince || 1)
  const mustFight = pts(cp) < pts(op) && (game.endRefusedTurn != null || (game.turn >= QUIET_FROM && quietRun >= QUIET_FIGHT))
  const agg = mustFight ? MUST_FIGHT : AGGRESSION[game.aiPersonality] || 1
  const cfg = {
    own: 1 / Math.sqrt(agg), opp: Math.sqrt(agg),
    width: options.width || 14, keep: options.keep || 12,
    replyWidth: options.replyWidth ?? 10, // 0: the opponent's answer is not simulated at all
    noise: options.noise ?? 3,            // how far a turn's value can be misjudged
    depth: options.depth ?? 9,            // actions planned in one turn at most (9: never the limit)
    foresight: options.foresight ?? 1,    // weight of the kills each side threatens next (0: sees none coming)
    ring: options.ring ?? T.RING,         // what a regiment just encircled counts as lost (0: a ring is not seen before it takes the regiment)
    closing: options.closing ?? 1,        // weight of what leads to a ring, see closing (0: a ring is not seen coming)
    hold: options.hold ?? 0,              // 1: the bot holds back, see T.HOLD_* (0: it deploys and advances as it always did)
  }
  PRES[1] = PRES[2] = T.PRESENCE; ADV[1] = ADV[2] = T.ADVANCE; PW = T.POWER
  SEEK[1] = SEEK[2] = 0
  if (mustFight) { SEEK[cp] = T.FIGHT_SEEK; PRES[cp] = T.FIGHT_PRESENCE }
  // (not while it must fight: the side that loses the count has to go and get its kills)
  if (cfg.hold) { PW = T.HOLD_POWER; if (!mustFight) { PRES[cp] = T.HOLD_PRESENCE; ADV[cp] = T.HOLD_ADVANCE } }
  cfg.ringOwn = options.ringOwn ?? (cfg.ring > 0 ? T.RING_OWN : 0) // the same share for the bot's own regiments in the simulated reply
  let s = fromGame(game)
  const me = s.cp, steps = []
  const el = elementAction(s)
  if (el) { steps.push({ action: { type: 'element', ...el }, sig: sigOf(s) }); s = applyElement(s, el.axis, el.index) }
  // whether the turn already has the action it owes (App.jsx, turnCounted)
  const counted = s.place < 1 || s.attack < 1 || !!game.actionsLeft.done
  const finals = searchTurn(s, me, cfg, cfg.width, cfg.keep, false, counted)
  let best = null, bestV = -Infinity
  for (const f of finals) {
    const ended = endTurn(f.s)
    evalParts(ended, ended.cells)
    const won = cnt[3 - me] === 0 && cnt[me] > 0
    // Without a simulated reply the turn is worth what its end position looks
    // like (f.v). The noise: a little at full strength, so that equal turns
    // aren't always resolved the same way; a lot at the lower levels, where it
    // is what makes the bot overlook things (see DIFFICULTY).
    // (The noise is drawn before the reply is searched, so that the search can
    // stop as soon as this turn can no longer beat the best one so far.)
    const noise = Math.random() * cfg.noise, len = f.acts.length * 0.01, floor = bestV
    const v = (won ? WIN : cfg.replyWidth > 0 ? replyValue(ended, me, cfg, x => x + noise - len <= floor) : f.v) + noise - len
    if (v > bestV) { bestV = v; best = f }
  }
  if (best && cfg.replyWidth > 0) best = trimPlan(s, best, me, cfg, counted)
  for (const a of best ? best.acts : []) { steps.push({ action: toExternal(a), sig: sigOf(s) }); s = apply(s, a) }
  steps.push({ action: { type: 'endTurn' }, sig: sigOf(s) })
  return steps
}

// How wide the search runs on this device. The search is synchronous, on the UI
// thread, in the middle of the board's animations: it starts at full width and
// steps down for good as soon as one plan takes long enough to be seen as a
// hitch, so a slow phone gives up a little strength rather than freezing.
// (Measured on a desktop: a few ms per turn at full width, 85 ms at the very
// worst. Over 300 games each against the previous bot, the three levels won
// 299, 296 and 297 and lost none; the rest ran into the turn limit.)
const SEARCH_LEVELS = [
  { width: 14, keep: 12, replyWidth: 10 },
  { width: 9, keep: 8, replyWidth: 6 },
  { width: 6, keep: 6, replyWidth: 4 },
]
const SLOW_PLAN_MS = 120
let level = 0

// Difficulty of the Solo bot, chosen by the player (game.aiLevel, see AI_LEVELS
// in App.jsx). 'expert', or no level at all (the disguised online fallback),
// is the full search above. The three lower levels take away, in this order of
// effect, what makes the engine strong:
//   foresight  the kills each side threatens next turn: at 0 the bot walks into
//              attacks it could have seen and leaves its own chances unprepared;
//   ring       what a regiment just encircled counts as lost (T.RING at full
//              strength, T.RING_OWN for the bot's own; 0: the ring is only
//              seen through the simulated answer, when there is one);
//   closing    what leads to a ring, see closing (1: T.CLOSE_* and T.LIBERTY*
//              as they are; 0: a ring is not seen coming, nor an army about
//              to be shut in);
//   replyWidth the simulated answer of the opponent (0: none);
//   noise      a misjudgement of each candidate turn, in evaluation points
//              (T.BASE, a regiment merely being alive, is 60);
//   width/keep a narrower search.
// Every level still plans a whole turn with the same rules.
// (In the history below, down to the paragraph that names expert, there were
// three levels and 'difficile' was the full search.)
// Measured by self-play (same decks with the seats swapped, end-of-match rules
// on, 200 games per pairing), with the Encerclement as it is now (a single
// enemy contact, no ally of the victim, the regiment pinned and removed a turn
// later): normal beat facile 187 to 6 (7 draws), difficile beat normal 157 to
// 23 (20 draws) and facile 197 to 1 (2 draws); difficile against itself: 90 to
// 79, 31 draws. The levels are much further apart than when the regiment was
// removed at once (130-52, 114-65, 162-25: any level could then lose a match
// to one quick Encerclement), and about where they were with the first,
// 3-contact rule (171-13, 166-23, 192-1, normal then at replyWidth 0).
// Without a simulated answer a level does not see what a ring is worth, since
// the regiment only goes during the opponent's turn: facile closes few of them
// (0.12 Encerclement per game against 0.41 for normal and 0.59 for difficile).
// More noise on facile did not weaken it measurably (noise 100, measured on an
// earlier variant of the rule: lost 113-56 to normal).
// Measured again, values unchanged, with the déplacement every turn owes and
// equal counts decided on points: normal beat facile 194 to 6, difficile beat
// normal 168 to 32 and facile 199 to 1, no draw in those 600 games; difficile
// against itself: 103 to 95, 2 draws (the draws of the figures above were
// mostly equal counts, which the points now decide). No turn in those 800
// games ended without its déplacement; before the rule 3.2 % of them did.
// And once more with the last-card rule (a last regiment is encircled by
// obstacles alone, see walled): 189 to 11, 164 to 36, 198 to 2, and 97 to 102
// with 1 draw. Every level finishes a lone regiment with its Barrages when it
// can; that ends about 3 matches in 10 between two facile bots (which reach
// that point most often), 1 in 60 at full strength.
// And with the rule that replaced the déplacement a turn owed (one action that
// counts, a pivot not being one: see countsAsActing): normal beat facile 200
// to 0, difficile beat normal 163 to 36 (1 draw) and facile 200 to 0;
// difficile against itself: 101 to 99. No turn in 55 000 ended without its
// action and no pivot was refused by the game. A side with nothing left to
// place can no longer stand still, which the lower levels pay for: a last
// regiment is walled in in 45 % of the matches between two facile bots, 16 %
// at normal, 10 % at full strength (28 %, 9 % and 2 % when a pivot was enough).
// And with the army shut in as a whole (armyShut, which took the place of the
// last-card rule: regiments packed in a pocket with nothing in hand are all
// encircled): normal beat facile 188 to 12, difficile beat normal 167 to 33
// and facile 197 to 3; difficile against itself: 93 to 106, 1 draw. All 800
// games ended, more of them by elimination (95 of 200 at full strength where
// it was 46, 121 where it was 92 between difficile and normal) and sooner
// (median 34 turns for 41 between difficile and normal).
// Then the full search itself was made stronger, four changes measured one
// on top of the other, each against the engine before it, at full strength:
// a regiment just encircled counted as partly lost (cfg.ring, see score in
// searchTurn; 598 to 398 over 1000 games with it alone, at 0.5, and the
// result hardly moves from 0.15 to 0.5); an action card the plan does not
// need taken out of it (trimPlan, 556 to 440 alone); candidates of different
// shapes instead of the best by value (searchTurn, 611 to 383 on top of the
// first two); K_NOW from 0.9 to 1.35 and K_REACH from 0.6 to 0.36 (1112 to
// 868 over 2000 on top of the rest). All of it against the engine as it was:
// 3243 to 750, 7 draws, over 4000 games (81 %), no illegal move, every game
// ended. A plan takes 20 ms at the 99th centile and 30 ms at most on a
// desktop (17 and 45 before), 31 and 54 against a facile opponent. Full
// strength against itself now ends on the quiet rule three times in four (it
// was one in two): neither side leaves much to take.
// (Those games, like the steps before them, ran twenty processes at a time, where a plan can take long
// enough for the search to step its width down for good, see SLOW_PLAN_MS.
// Played again with both searches pinned at full width, options {width: 14,
// keep: 12, replyWidth: 10}: 1614 to 370, 16 draws, over 2000 games. The
// figures below that involve the full search were measured pinned; a full
// search measured in parallel processes should be.)
// That engine became a fourth level, expert, and difficile, the full search
// until then, the step under it. The three lower levels get the shapes, and
// those with a simulated answer the trimming (it takes one to judge a card
// unneeded), which are part of the search, and not the ring (ring: 0).
// Facile is as strong as it was: 502 to 495 against the facile of before.
// The options normal had (foresight 0.2) were not: its four candidates being
// four different turns, they beat the normal of before 768 to 227. Normal
// was brought back with foresight 0.1: 477 to 520 against the normal of
// before (0.15: 677 to 320). Difficile is the same search at foresight 0.3:
// 855 to 143 against the normal of before and 468 to 526 against the full
// search of before, so it stands where the top level stood. Level against
// level, 1000 games a pairing (2000 for expert against normal and facile):
// normal beat facile 975 to 24 (1 draw), difficile beat normal 848 to 147 (5
// draws) and facile 999 to 1, expert beat difficile 860 to 134 (6 draws),
// normal 1931 to 69 and facile 1998 to 2; with the same harness the full
// search of before beat the normal of before 1690 to 305 (5 draws). Other
// settings tried for the step, each as (over normal, under expert):
// foresight 0.2 (796 to 199, 208 to 1788 over 2000), foresight 0.4 (872 to
// 127, 146 to 850), ring 0.1 at foresight 0.2 (868 to 130, 201 to 797),
// width and keep 5 (815 to 181, 134 to 865); 0.3 gives the two most even
// steps. More noise (70), replyWidth 2 or keep 3 did not weaken a level.
// Tried and left out, each against the engine without it: a wider search
// (width 20, keep 18, replyWidth 16 or 20: 49 to 53 % over 1000 games), a
// third ply for the best candidates (54.2 % over 4000 games before the K_*
// change, 52.8 % over 2000 after it, for a quarter more time per plan), a
// limit of shapes in the beam itself, two or three candidates a shape (no
// better than one), the army left open to the opponent's Barrages counted as
// lost outright, a doomed regiment allowed its losing attack, MUST_FIGHT at 2
// and at 5, the side ahead made cautious once the quiet rule runs, less
// noise, more and less aggression: all of these within 3 points of 50 %.
// Then the Encerclement, which the full search suffered more than it should
// (everything below measured pinned, 1000 games a duel unless said, with a
// count for each side of the regiments it loses to an Encerclement).
// Full search against itself: 1285 regiments lost to one (15 % of all
// losses), about 640 a side; 67 ends of turn took 2 regiments or more at once
// (225 in all, up to 9: the army rule), nearly half went while their owner
// had nothing left in hand, and 126 of the 194 eliminations ended on one. Of
// the regiments marked, 35 % had one liberty left (a free side or an ally)
// when the closing turn began, 24 % had two, 23 % were shoved into the ring
// by a Déplacement (three in four of those broke it) and 17 % went with their
// army, which had two free cells or more next to it four times in five: most
// rings take two actions or more, and nothing paid before the last one.
// Three changes, each alone against the engine without it (its score, then
// the regiments lost to an Encerclement, its own / the other's):
//   T.RING_OWN, the share of a ring the simulated reply closes on the bot,
//   0.9 where T.RING is 0.3: 53.6 %, 449 / 671 (0.6: 52.0 %, 525 / 630).
//   T.RING itself raised for both sides gave no score (0.5, 0.7, 0.9: 50.6,
//   51.0, 48.9 %): the bot then spends its Barrages on rings that get broken;
//   T.CLOSE_ONE and T.CLOSE_ARMY, the order of the beam toward a ring: 58.1 %,
//   569 / 1255, the other side losing 553 regiments with its army where it
//   lost about 125 (CLOSE_ONE alone 55.1 %, CLOSE_ARMY alone 50.5 %). That is
//   the bot closing rings in two or three actions;
//   T.LIBERTY and T.LIBERTY_ARMY, what the opponent can shut next turn
//   counted against the side to move: 55.3 %, 289 / 705.
// CLOSE in the bot's own turn only makes the opponent the defence is to be
// judged against, one that closes a ring in three actions as a player does:
// the engine as it was scores 40.3 % against it and loses 1195 regiments to
// an Encerclement, 451 of them with their army, 2 or more at once in 128
// ends of turn. With CLOSE in the simulated reply too: 49.7 %, 884 (224 with
// the army, 58 ends of turn); with RING_OWN on top: 55.9 %, 609 (198, 47);
// with LIBERTY as well, the engine as it is: 59.1 %, 212 (35, 7).
// The three together against the engine before them, over 2000 games: 1181
// to 796, 23 draws (59.6 %); regiments lost to an Encerclement 362 against
// 2408, 2 or more at once in 13 ends of turn against 249 (33 regiments
// against 1066), with nothing in hand 147 against 1382, under the army rule
// 50 against 1016, matches lost on one 35 against 262. Against itself: 484
// regiments lost to an Encerclement where it was 1285, 16 ends of turn that
// take 2 or more where it was 67, 73 eliminations ending on one where it was
// 126. No illegal move, every game ended. A plan takes a third more time at
// the median and 15 to 35 % more at the 99th centile (49 to 57 ms for 42 to
// 44 before, measured the same hour in one process on a desktop that was
// doing other work; the slowest plan is what it was, 70 to 100 ms).
// The levels: facile is left out (closing: 0; it scores 50.2 % over 2000
// games against itself as it was) and still walks into rings, which is
// wanted; with closing: 1 it beat itself 594 to 401. Normal and difficile
// have closing: 1 and no ring (ring: 0 also switches RING_OWN off): against
// themselves as they were, over 2000 games, normal 1080 to 904 (54.4 %) and
// difficile 1022 to 965 (51.4 %), losing 333 regiments to an Encerclement
// for 1299 and 354 for 1395. Level against level: normal beat facile 971 to
// 29, difficile beat normal 848 to 151 (1 draw), expert beat difficile 765
// to 227 (8 draws): the last step is smaller than it was (860 to 134),
// because closing rings is much of what the full search wins by against a
// level that does not see them coming (with closing: 0 on difficile, 858 to
// 141). closing: 0 on a level brings it back exactly to what it was.
// Tried and left out: a third ply for the rings only (a narrow search of the
// bot's next turn tells whether it can break the ring the reply closed, and
// the share follows: 53.1 % alone, 61.7 % where the engine as it is scores
// 59.1 % against the opponent above, for 45 % more time per plan); the
// simulated reply unfocused and wider once the bot has nothing in hand
// (51.9 % alone, as many regiments lost); a wider reply throughout (16: no
// gain for twice the time); the Barrage offered against an army with three
// free cells left, or two and a single Barrage, the steps doing the rest
// (52.6 % alone, as many rings); the liberties also counted for the side
// that has just moved, what it could shut a turn later (44.5 %); CLOSE_ONE
// at 0.3, CLOSE_ARMY at 100000, LIBERTY at 0.07 and 0.3, LIBERTY_ARMY at 150
// (all within the noise; at 0 the army goes again: 215 regiments for 35).
// A later pass looked for what the full search still loses by, and found it
// in the count, not in the fights (everything below pinned; the two games of
// a pair are played on the same decks with the seats swapped, which brings
// the noise of 1000 games down to 1.2 points).
// Full search against itself, 4400 games: three matches in four end on the
// number of regiments left, and the decks decide most of those. A random deck
// is 6 to 10 cards for the same 200 points: the side with more cards wins
// three times in four (81 % with two more), and a lead of one regiment at
// turn 20 wins 79 %. Nine regiments in ten lost to an attack were lost
// knowingly (the simulated reply had shown it), and six such turns in ten
// had taken a regiment first: the search does not miss much. A logistic fit
// of the result on the terms of the evaluation (89 000 positions) puts the
// weights about where they are, and
// what it suggested otherwise did not win a duel: LIFE at 300 and 380, BASE at
// 30, MIN at 8 (48 to 52 %), a lump for the side ahead on the count or, level
// on it, on the points (30 to 120: 49 to 51 %).
// What wins is to hold back (options.hold, T.HOLD_PRESENCE, T.HOLD_ADVANCE,
// T.HOLD_POWER): a card in hand cannot be attacked, counts like any other
// when the match ends on the count, and comes down next to an enemy that
// entered the camp as the Soutien of the attack that destroys it; PRESENCE
// and ADVANCE made the bot put its cards down and walk them forward for
// nothing. With hold the bot's own regiments count HOLD_PRESENCE and
// HOLD_ADVANCE instead (the opponent's are judged as before), except while it
// must fight (MUST_FIGHT: behind on the count once the quiet rule runs),
// where it has to go and get its kills; and the action cards count
// HOLD_POWER in hand. Against the engine before it, over 2000 games: 1264 to
// 678, 58 draws (64.7 %): 85.5 % of the matches where it has more cards than
// the opponent, 73.2 % with as many, 39.9 % with fewer (about 75, 50 and 25
// for the engine against itself). Against the levels: 885 to 109 against
// difficile (expert: 758 to 239) and 965 to 34 against normal (928 to 70).
// No illegal move, every game ended.
// How it was reached, 1000 games each against the engine before it unless
// said. Own regiments at PRESENCE -10 and ADVANCE -3: 55.4 % when only the
// side ahead on the count holds, 56.4 % ahead or level, 57.0 and 58.3 %
// always. It is the presence that counts: +4 with ADVANCE -3 gives 50.7 %,
// -10 with ADVANCE 0 56.6 %, 0 with -3 54.4 %; -10 with -6 60.0 %, -20 with
// -3 59.0 %, -10 with -10 57.4 %. The action cards alone, Rotation 50 and
// Déplacement 60: 52.6 and 54.1 % (Déplacement 60 alone 51.5 %, Rotation 60
// and Déplacement 90 53.1 %); with them the holding side scores 60.2 %
// (57.1 % over 2000 games at -10 and -6), and 65.6 % over 2000 games once it
// stops holding while it must fight, which is the engine as it is with hold.
// Tried and left out: aggression by the count (the side ahead at 0.8, the
// side behind at 1.25, 1.3 or 2, and the reverse: 47 to 50 %), the side
// behind made to advance more (50.0 %), the opponent's regiments also judged
// with the HOLD values (56.6 % for 57.1), PRESENCE at -20 and -30 (57.7 to
// 58.6 % for 57.1: within the noise). Not tried with the must-fight
// exception: -15 and -4 with Rotation 60 and Déplacement 90, which scored
// 61.5 % over 2000 games without it.
// What it does to a match is to be known before a level is given it. The
// bot keeps cards in hand, stays in its camp and waits to be attacked: 12 %
// of its matches against the engine before it end by elimination (21 % for
// that engine against itself) and 86 % on the count, with 6.2 regiments
// destroyed by an attack in a match for 7.7. Two bots that hold hardly fight:
// 3.4 regiments destroyed a match, 5 % of eliminations, the side with more
// cards wins 89 %, and a match between decks of the same size is a draw
// nearly every time (194 draws in 1000 matches, 192 of which were between
// such decks: nobody attacks, the counts and the points stay equal, and
// neither side is behind when the quiet rule runs). It also loses more
// regiments to an Encerclement than it takes (658 for 514 over those 2000
// games), more than half of them pushed into the ring by a Déplacement.
// None of the four levels that were there turns hold on: facile, normal,
// difficile and expert play move for move as they did (the same plans on 1500
// positions a level with the same random numbers). The level that holds is
// 'maitre', { hold: 1 } in DIFFICULTY: an entry without a width runs at the
// width the device holds, like expert. In the campaign it is the last chapter
// of the third season (the table in campaign.js).
// The same pass made every plan cheaper without changing it: the simulated
// reply stops as soon as it has refuted its candidate (refuted, in
// searchTurn). At full search a plan takes 2.5 ms at the median where it
// took 5.4 (mean 4.2 for 7.3, 99th centile 24 for 35, worst 44 for 53, one
// process on an idle desktop, 1500 turn starts), 2.0 ms with hold. Sorting
// the candidates so that the best-looking one is answered first gained
// nothing more.
// The count on the points (2026-12-29: a count ending is decided on the points
// left on each side's cards, equal points being a draw, where it was the
// number of regiments; the end can be asked from turn 13, and the bot of
// App.jsx asks when it leads after six quiet turns). The engine's part is the
// side that must fight: it is the one behind on the points, and it walks to
// the enemy (T.FIGHT_SEEK, T.FIGHT_PRESENCE). MUST_FIGHT alone only changed
// how material is traded, and a bot that had refused the end went on waiting
// in front of an opponent that stayed in its camp. Measured against a maitre
// that waits and asks as soon as it leads, 400 matches: the side behind
// attacks on 61 % of its turns at normal and 41 % at expert (36 and 26 %
// without the walk), the matches that end on the ten quiet turns go from 222
// to 72 and from 307 to 213, and its score from 2.4 to 5.1 % and from 30.0 to
// 33.8 %. Against the engine without the walk, 2000 matches: 53.1 % (a walk
// of 8: 52.0, of 16 without FIGHT_PRESENCE: 52.2, of 24: 50.4), which is no
// more than the noise of such a duel (two identical engines scored 52.7, 48.5
// and 50.8 % in three runs): it costs no strength. Between two full-strength
// bots 45 to 51 % of matches now end by elimination (21 to 24 % under the
// count of regiments) in 35 turns at the median (42), about 8 % are draws,
// and the deck with more cards scores about 70 % (78 %). The levels keep
// their order, 1000 matches each: normal beats facile 97.1 %, difficile beats
// normal 84.8 %, expert beats difficile 70.2 % (68.1 % before), maitre beats
// expert 72.9 % (66.8 %). Two maitre bots with decks of equal points do not
// fight at all: 1000 draws agreed at turn 20 in 1000 matches.
// Tried on the evaluation under that count without a gain, against the
// engine above over 2000 matches (4000 for BASE): SUM 3 (48.3 %) and 4 (46.2),
// LIFE 150 (48.9), the side ahead on the points made more careful or bolder
// (aggression 0.7: 49.1, 1.4: 48.4), MUST_FIGHT 5 (48.8) and 2 (49.1), BASE 40,
// 25 and 50 (51.9, 52.4 and 51.3 against 50.8 for the engine against itself).
// The points left were already what SUM and LIFE count: the count on them
// asked for no new weight.
//
// The action hand of a deck (POWER_MAX in App.jsx; measured 2026-12-29, the
// day a built deck came to choose its four action cards among the five
// kinds, the Amplification giving back +1 on the worn faces only). Each of
// the 44 other hands of four cards, two of a kind at most, against the usual
// one (2 Barrages, Rotation, Déplacement) between two full-strength bots on
// random decks, the two games of a pair on the same decks with the seats
// swapped, 400 matches a hand (about 2 points of noise), share of the
// matches won by the hand named, a draw counting half. b Barrage, s
// Rotation, p Déplacement, u Amplification, r Rappel:
//   two Déplacements    bspp 65.8  bppr 65.6  sppr 61.9  ppur 58.8  sppu 57.6
//                       bppu 57.6  sspp 57.0  bbpp 56.8  ppuu 56.4  pprr 55.0
//   one Déplacement     bspr 59.1  spur 57.4  bpur 57.3  sprr 55.9  bbpr 54.6
//                       bprr 54.1  puur 54.0  sspr 52.4  bssp 50.8  spuu 50.6
//                       sspu 49.6  purr 49.6  bpuu 48.3  bspu 47.8  bbpu 46.1
//   none                bsrr 46.4  suur 45.3  bsur 43.4  bssr 41.6  ssrr 41.3
//                       ssur 41.0  surr 39.9  bbsr 39.6  uurr 38.5  buur 38.4
//                       bbrr 34.8  bbur 34.3  burr 34.0  bsuu 30.1  bssu 30.0
//                       ssuu 29.0  bbss 27.8  bbsu 25.3  bbuu 23.3
// The Déplacement is the card that decides: no hand without one reaches 47 %
// and two of them give up to 66 %, which is why a hand holds one at most. The
// second Barrage is the weak card of the usual hand: the best hands allowed
// change it for a Rappel or an Amplification, and were measured again over
// 1600 matches: bspr 60.4 %, bpur 58.4 %, spur 58.0 %. At 'normal' (800
// matches) the hand weighs little: bspr 51.8, spur 48.9, bpur 54.9, and bspp
// 55.8, bppr 55.8, sppr 47.5 for hands of two Déplacements.
// With the Amplification as it first was (+1 on the eight faces, 9 at most:
// up to 8 points at the count) the same sweep, stopped at 37 hands, gave
// ppur 69.0, bppu 64.0, spur 63.9, sppu 63.3, uurr 57.1 for 38.5 now.
// POWER.buff and HOLD_POWER.buff (30) were set for that first Amplification
// and were not fitted again: no bot of the game holds one but the opponent
// of one weekly event and the high floors of the Tower.
// Against the campaign (ten opponents, 200 matches a figure, the reference
// bot of the opponent's own level in the player's seat, usual hand then
// bspr): nothing moves in the first season (torvald 79 then 78, varka 49 and
// 52, ormeline 23 and 22, linaelle 61 and 54, anselme 50 and 56, isaure 30
// and 34), and the chapters played at 'expert' are 9 to 15 points easier for
// a full-strength player (jorick 80 then 92, nair 51 and 66, karkin 34 and
// 46, anthelme 66 and 75). No opponent was changed for it.
// Three kinds were added on 2026-12-29: Brèche (x, a Barrage taken off),
// Serment (o, a regiment that cannot be encircled until the end of its
// owner's next turn) and Relève (v, a regiment of the board for a card of the
// hand). Against the usual hand, 400 matches a line, the new card in place of
// a Barrage: at 'expert' xbsp 56 %, obsp 47, vbsp 47, xxsp 49, oosp 48, vxsp
// 47, vosp 49, xosp 50 (and bbxo, without Rotation nor Déplacement, 28); at
// 'normal' xbsp 44, obsp 48, vbsp 46, vxsp 35. None is over the best hands
// above. The bot plays them little (0.3 to 0.6 a match), so these figures say
// what the engine makes of them, not what a player will: POWER and
// HOLD_POWER (breach 15, oath 15, relief 25) were set by eye and not fitted.
// The hands that hold none of the three play move for move as before (2 000
// positions, the five levels, the same random numbers).
// The corners of a strong card (CORNER_FLOORS of App.jsx, 2026-12-29). The
// draw of the faces left a face at 1 on 71 % of the cards of 40 points and on
// 44 % of those of 50, and one such face is what a card dies of. Decks of 200
// points, 'expert' against 'expert', both sides drawn the same way, the share
// of the deck with the stronger cards (240 to 400 matches a figure):
//                               5x40 v 10x20   5x40 v 8x25
//   the draw as it was               25             33
//   every face at 2 at least         73             78
//   one face left at 1               25             33
//   one side left at 1               39             50
//   the four corners at 2 (kept)     44             60
// (5 of 40 with every face at 2 against 5 of 40 as they were: 80 to 15.) With
// two cards of 50 among five of 20, or one of 60 among five of 28, the corners
// move a result by 3 to 6 points, and a second step (3 from 48 points) by
// nothing that shows: it was not kept. Random decks after it: the deck with
// more cards scores 67 % at 'expert' and 63 % at 'normal' (it was 70 to 78),
// half of the matches end by elimination as before. The ladder of the campaign
// was not measured again for it: both sides draw the same way, and its decks
// hold few cards of 32 points.
// Change the numbers with a measurement, like TUNING.
export const DIFFICULTY = {
  facile: { width: 3, keep: 3, replyWidth: 0, noise: 60, foresight: 0, ring: 0, closing: 0 },
  normal: { width: 4, keep: 4, replyWidth: 4, noise: 40, foresight: 0.1, ring: 0, closing: 1 },
  difficile: { width: 4, keep: 4, replyWidth: 4, noise: 40, foresight: 0.3, ring: 0, closing: 1 },
  expert: null, // the full search, at the width the device holds (SEARCH_LEVELS), like a match with no level
  // The full search that holds back (see `hold` above): the level over expert,
  // added so that expert, and the campaign measured against it, stay what they were.
  maitre: { hold: 1 },
}

// The plan in progress: computeAIAction is called once per action, a second or
// so apart, and the turn is only searched on the first of those calls.
// `options` pins the search width (tests); the app leaves it out.
let cached = null
export function computeAIAction(game, options) {
  const sig = sigOf(fromGame(game))
  if (!cached || !cached.length || cached[0].sig !== sig) {
    const t0 = performance.now()
    // A level that gives no width (expert, no level at all, or one that only
    // switches something on, like { hold: 1 }) runs at the width this device
    // holds; one that gives its own is pinned to it.
    const opts = options || DIFFICULTY[game.aiLevel]
    const pinned = opts && opts.width != null
    cached = planTurn(game, pinned ? opts : { ...SEARCH_LEVELS[level], ...opts })
    if (!pinned && performance.now() - t0 > SLOW_PLAN_MS && level < SEARCH_LEVELS.length - 1) level++
  }
  return cached.shift().action
}
export function resetAIPlan() { cached = null }
