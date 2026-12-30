// What a match looks like, measured on bot against bot (not who is stronger):
// length, how it ends, who leads and when, what is played each turn, how
// regiments die, what is left unused. The tool of the gameplay analyst
// (.claude/agents/gameplay-analyst.md).
//
// Usage, from the root of the repository:
//   node scripts/gameplay/match-stats.mjs <label> <levelA> <levelB> <matches> [decks] [procs] [engine URL]
//     levels : facile | normal | difficile | expert | maitre | - (no level: the full search)
//     decks  : random (default: the random 200-point decks of a Solo match), or two shapes
//              joined by a dash among wide (10 cards of 20 points), mid (8 of 25), tall (5 of 40):
//              side A plays the first shape and B the second, each in both seats
//     procs  : parallel processes (default 8)
//     engine : a file:// URL of another aiEngine to measure (default: src/aiEngine.js)
//   example : node scripts/gameplay/match-stats.mjs expert expert expert 400
// Environment: HAND_A, HAND_B give a side other action cards than the usual hand, as
//   letters among b (Barrage) s (Rotation) p (Deplacement) u (Amplification) r (Rappel)
//   x (Breche) o (Serment) v (Releve):
//   HAND_A=spur node scripts/gameplay/match-stats.mjs hand expert expert 400
// SPREAD_A, SPREAD_B: how the faces of a shaped deck are drawn (see card() below).
//
// 400 matches a line: a percentage moves by about 5 points between two runs.
// The rules are those of rules.mjs next to this file, a copy of the rule
// functions of src/App.jsx made on 2026-12-28 and brought up to date on
// 2026-12-29 (the count on the points): after a rule change it is out of date
// and must be made again from App.jsx before anything is measured.
// The two sides ask for the end and answer as the bot of the game does
// (aiWantsToEnd, aiAcceptsEnd in App.jsx): from turn END_FROM, the side ahead
// on the points asks after ASK_QUIET turns without an attack, a side level
// on them from turn 20 after ten; the other accepts when it wins the count
// (or a draw from turn 20) and refuses otherwise. Since 2026-12-30 the ten
// quiet turns no longer wait for that refusal: they run from turn END_FROM
// (QUIET=refusal in the environment brings the older rule back, to compare).
// A count of "illegal" in the line "actions per match" means the engine
// played an action that copy refused: the two no longer agree.
import * as R from './rules.mjs'
import { spawn } from 'node:child_process'
import { fileURLToPath, pathToFileURL } from 'node:url'
import path from 'node:path'

const LIMIT = 10, CAP = 400, END_FROM = 13, ASK_QUIET = 6
const FACES = ['topLeft', 'top', 'topRight', 'left', 'right', 'bottomLeft', 'bottom', 'bottomRight']
const SHAPES = { wide: [10, 20], mid: [8, 25], tall: [5, 40], mix: [50, 50, 20, 20, 20, 20, 20], six: [34, 34, 33, 33, 33, 33], peak: [60, 28, 28, 28, 28, 28] }
const KINDS = { b: "block", s: "switch", p: "push", u: "buff", r: "recall", x: "breach", o: "oath", v: "relief" }
// How the faces of a card are drawn (SPREAD_A, SPREAD_B, for the shaped decks):
//   (nothing) one point at a time on a random face, which gives even cards;
//   game      as genValues of App.jsx does (1 to 9 a face, the first faces drawn take most);
//   floor     the same with a weakest face of half the average at least (floorOf).
const floorOf = total => Math.max(1, Math.min(9, Math.floor(total / 16)))
function gameValues(total, min) {
  const cap = 9 - min, v = Array(8).fill(0); let rem = total - 8 * min
  for (let i = 0; i < 7; i++) { const slots = 7 - i, lo = Math.max(0, rem - cap * slots), hi = Math.min(cap, rem); v[i] = lo + Math.floor(Math.random() * (hi - lo + 1)); rem -= v[i] }
  v[7] = rem
  for (let i = 7; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1));[v[i], v[j]] = [v[j], v[i]] }
  return Object.fromEntries(FACES.map((f, i) => [f, v[i] + min]))
}
//   corner    the game's draw, then each corner under the floor takes a point from the strongest side;
//   a:b,c:d   the game's draw with a weakest face of b from a points, d from c (32:2,48:3).
const CORNERS = ['topLeft', 'topRight', 'bottomLeft', 'bottomRight']
function stepFloor(total, spec) { let m = 1; for (const part of spec.split(',')) { const [from, min] = part.split(':').map(Number); if (total >= from) m = Math.max(m, min) } return m }
function cornerValues(total, spec) {
  const v = gameValues(total, 1), min = stepFloor(total, spec)
  for (const k of CORNERS) while (v[k] < min) { const top = FACES.filter(x => !CORNERS.includes(x) || v[x] > min).sort((a, b) => v[b] - v[a])[0]; if (!top || v[top] <= min) break; v[top]--; v[k]++ }
  return v
}
function card(owner, i, total, spread) {
  let v
  if (spread === 'game' || spread === 'floor') v = gameValues(total, spread === 'floor' ? floorOf(total) : 1)
  else if (spread && spread.startsWith('corner=')) v = cornerValues(total, spread.slice(7))
  else if (spread && (spread.startsWith('one=') || spread.startsWith('side='))) {
    // the floor, less one point on one face (any face, or a side only), given to another
    const min = stepFloor(total, spread.slice(spread.indexOf('=') + 1)); v = gameValues(total, min)
    if (min > 1) {
      const pool = (spread.startsWith('side=') ? FACES.filter(x => !CORNERS.includes(x)) : FACES).filter(x => v[x] === min), weak = pool[Math.floor(Math.random() * pool.length)]
      const up = FACES.filter(x => x !== weak && v[x] < 9), to = up[Math.floor(Math.random() * up.length)]
      if (weak && to) { v[weak]--; v[to]++ }
    }
  }
  else if (spread && spread.includes(':')) v = gameValues(total, stepFloor(total, spread))
  else { v = Object.fromEntries(FACES.map(f => [f, 0])); for (let k = 0; k < total; k++) { let f; do { f = FACES[Math.floor(Math.random() * 8)] } while (v[f] >= 9); v[f]++ } }
  return { id: `${owner}-${i}-${Math.random().toString(36).slice(2)}`, owner, total, values: v, baseValues: { ...v }, imageUrl: '/images/card/elf.jpg' }
}
// (a shape is [cards, points each], or the list of the points of each card)
const hand = (owner, shape, spread) => (shape.length === 2 && shape[0] <= 10 ? Array(shape[0]).fill(shape[1]) : shape).map((t, i) => card(owner, i, t, spread))

async function worker([url, levelA, levelB, matchesArg, decks]) {
  let n = 0
  const load = async () => import(url + '?b=' + process.pid + '_' + n++)
  const mk = async level => { const M = [null, await load(), await load()]; const lv = level === '-' ? null : level; return { act: g => M[g.currentPlayer].computeAIAction(lv ? { ...g, aiLevel: lv } : g), reset() { M[1].resetAIPlan(); M[2].resetAIPlan() } } }
  const A = await mk(levelA), B = await mk(levelB)
  const fresh = al => al.placement === R.FRESH_ACTIONS.placement && al.moves === R.FRESH_ACTIONS.moves && al.attack === R.FRESH_ACTIONS.attack
  // (the quiet rule runs by itself from turn END_FROM; QUIET=refusal brings back the rule that needed a request refused first)
  const OLD_QUIET = process.env.QUIET === 'refusal'
  const quietLeft = g => OLD_QUIET ? (g.endRefusedTurn == null ? null : Math.max(0, LIMIT - (g.turn - Math.max(g.quietSince || 1, g.endRefusedTurn)))) : g.turn < END_FROM ? null : Math.max(0, LIMIT - (g.turn - Math.max(g.quietSince || 1, END_FROM)))
  const pass = (g, cp) => { const enc = R.applyEncirclement(g); return { ...enc, board: R.clearMoveFlags(enc.board, cp), currentPlayer: 3 - cp, actionsLeft: { ...R.FRESH_ACTIONS }, turn: g.turn + 1 } }
  const onBoard = (g, p) => g.board.flat().filter(k => k && k.owner === p).length
  const T = { matches: 0, why: {}, turns: [], acts: {}, actsPerTurn: [], atk: { kill: 0, selfDeath: 0, both: 0, wear: 0, support: 0, supported: 0 }, fightChanges: [], wonLosingFights: 0, fightEven: 0, encKills: 0, kills: [],
    firstAtk: [], firstKill: [], attackTurns: 0, allTurns: 0, leadChanges: [], decidedAt: [], comeback2: 0, behindAtHalf: 0, decisive: 0,
    winFirst: 0, winSecond: 0, draws: 0, moreCards: { n: 0, s: 0 }, sameCards: { n: 0, s: 0 }, handLeft: [], powerLeft: [], margin: [], A: 0, Bw: 0,
    passTurns: 0, placeTurns: 0, moveOnlyTurns: 0, sample: null }
  const bump = (o, k, d = 1) => { o[k] = (o[k] || 0) + d }
  function play(g, seat) {
    const lastAsk = { 1: -99, 2: -99 }
    seat[1].reset(); seat[2].reset()
    const leads = [] // the lead of seat 1 in points (hand + board), which is what a count is decided on, at the end of each turn
    const cleads = [] // the same in regiments
    const s0 = R.cardCount(g, 1) - R.cardCount(g, 2)
    const mark = x => { leads.push(R.playerPts(x, 1) - R.playerPts(x, 2)); cleads.push(R.cardCount(x, 1) - R.cardCount(x, 2)) }
    let turnActs = [], firstAtk = 0, firstKill = 0, kills = 0
    const endTurnStats = () => {
      T.allTurns++
      T.actsPerTurn.push(turnActs.length)
      if (turnActs.includes('attack')) T.attackTurns++
      if (!turnActs.length) T.passTurns++
      if (turnActs.some(a => a === 'place' || a === 'placement')) T.placeTurns++
      turnActs = []
    }
    const done = r => ({ ...r, leads, cleads, s0, firstAtk, firstKill, kills, end: g })
    while (g.turn <= CAP) {
      const cp = g.currentPlayer
      if (fresh(g.actionsLeft) && g.endRefusedTurn == null && g.turn >= END_FROM && g.turn - lastAsk[cp] >= LIMIT) {
        const lead = R.countLeader(g), quiet = g.turn - (g.quietSince || 1)
        if (lead === cp ? quiet >= ASK_QUIET : lead === 'draw' && g.turn >= 2 * LIMIT && quiet >= LIMIT) {
          lastAsk[cp] = g.turn
          if (lead === 'draw') return done({ why: 'agreed', winner: 'draw', turns: g.turn }) // (level on the points from turn 20: the other accepts the draw)
          g = { ...g, endRefusedTurn: g.turn } // (behind on the points, the other refuses)
        }
      }
      let a = seat[cp].act(g)
      if (a.type === 'endTurn' && R.turnEndBlocker(g)) a = R.anyCountedAction(g) || a
      if (a.type === 'endTurn' && !R.hasActedThisTurn(g.actionsLeft) && !g.actionsLeft.done && !g.board.some(row => row.some(k => k && k.owner === cp))) return done({ why: 'stuck', winner: 3 - cp, turns: g.turn })
      const before = [0, R.cardCount(g, 1), R.cardCount(g, 2)]
      let ng
      if (a.type === 'endTurn') {
        ng = pass(g, cp); if (g.actionsLeft.attack < R.FRESH_ACTIONS.attack) ng.quietSince = ng.turn
        const lost = before[1] + before[2] - R.cardCount(ng, 1) - R.cardCount(ng, 2)
        if (lost) { T.encKills += lost; kills += lost; if (!firstKill) firstKill = g.turn }
        endTurnStats()
        mark(ng)
      } else {
        if (!T.sample && a.type === 'attack') T.sample = JSON.stringify(a)
        let sup = false, need = false
        if (a.type === 'attack') { try { const from = a.from || a.attacker || {}, to = a.to || a.target || {}; const an = R.analyzeAttack(g, a.ar ?? from.r ?? a.fromR, a.ac ?? from.c ?? a.fromC, a.dr ?? to.r ?? a.toR, a.dc ?? to.c ?? a.toC); sup = an.dHit === 2; need = sup && an.dDies && !an.dk.some(k => an.def.values[k] < 1) } catch {} }
        ng = R.applyAIActionDirect(g, a)
        if (!ng || ng === g) { seat[cp].reset(); ng = pass(g, cp); endTurnStats(); mark(ng); bump(T.acts, 'illegal') }
        else {
          const key = a.type === 'power' ? 'card:' + a.powerType : a.type
          bump(T.acts, key); turnActs.push(a.type)
          if (a.type === 'attack') {
            if (!firstAtk) firstAtk = g.turn
            const dMe = before[cp] - R.cardCount(ng, cp), dOp = before[3 - cp] - R.cardCount(ng, 3 - cp)
            if (dOp && dMe) T.atk.both++; else if (dOp) T.atk.kill++; else if (dMe) T.atk.selfDeath++; else T.atk.wear++
            if (sup) T.atk.supported++
            if (need && dOp) T.atk.support++
            if (dMe + dOp) { kills += dMe + dOp; if (!firstKill) firstKill = g.turn }
          }
        }
      }
      g = ng
      const w = R.checkWin(g)
      if (w) return done({ why: 'elimination', winner: w, turns: g.turn })
      if (fresh(g.actionsLeft) && quietLeft(g) === 0) return done({ why: 'quiet', winner: R.countLeader(g), turns: g.turn })
    }
    return done({ why: 'cap', winner: null, turns: g.turn })
  }
  const total = Number(matchesArg)
  for (let i = 0; i < total; i++) {
    const seatA = 1 + (i % 2)
    let g = R.newGame(null, null, [], false, null)
    if (decks !== 'random') {
      const [sa, sb] = decks.split('-')
      g = { ...g, players: { [seatA]: { hand: hand(seatA, SHAPES[sa], process.env.SPREAD_A) }, [3 - seatA]: { hand: hand(3 - seatA, SHAPES[sb], process.env.SPREAD_B) } } }
    }
    const HAND = k => process.env[k] ? [...process.env[k]].map(c => KINDS[c]) : null
    g = { ...g, powerCardHand: { [seatA]: HAND("HAND_A") || g.powerCardHand[seatA], [3 - seatA]: HAND("HAND_B") || g.powerCardHand[3 - seatA] } }
    const start = [0, g.players[1].hand.length, g.players[2].hand.length]
    const r = play(g, { [seatA]: A, [3 - seatA]: B })
    T.matches++; bump(T.why, r.why); T.turns.push(r.turns); T.kills.push(r.kills)
    if (r.firstAtk) T.firstAtk.push(r.firstAtk); if (r.firstKill) T.firstKill.push(r.firstKill)
    const w = r.winner
    if (w === 1) T.winFirst++; else if (w === 2) T.winSecond++; else T.draws++
    if (w === seatA) T.A++; else if (w === 3 - seatA) T.Bw++
    if (start[1] !== start[2]) { T.moreCards.n++; const big = start[1] > start[2] ? 1 : 2; T.moreCards.s += w === big ? 1 : w === 3 - big ? 0 : 0.5 } else { T.sameCards.n++ }
    if (w === 1 || w === 2) {
      T.decisive++
      const sign = w === 1 ? 1 : -1, L = r.leads.map(x => x * sign) // the winner's lead, turn by turn
      let changes = 0, prev = 0, lastNotAhead = 0, worst = 0
      L.forEach((x, k) => { const s = Math.sign(x); if (s && prev && s !== prev) changes++; if (s) prev = s; if (x <= 0) lastNotAhead = k + 1; worst = Math.min(worst, x) })
      T.leadChanges.push(changes)
      T.decidedAt.push(L.length ? lastNotAhead / L.length : 0)
      if (worst <= -10) T.comeback2++
      if (L.length && L[Math.floor(L.length / 2)] < 0) T.behindAtHalf++
      T.margin.push(Math.abs(R.playerPts(r.end, 1) - R.playerPts(r.end, 2)))
      // the same, counted in regiments destroyed (the fights alone, whatever the decks were)
      const Fg = r.cleads.map(x => (x - r.s0) * sign)
      let fc = 0, fp = 0
      Fg.forEach(x => { const sg = Math.sign(x); if (sg && fp && sg !== fp) fc++; if (sg) fp = sg })
      T.fightChanges.push(fc)
      const last = Fg.length ? Fg[Fg.length - 1] : 0
      if (last < 0) T.wonLosingFights++; else if (last === 0) T.fightEven++
    }
    T.handLeft.push(r.end.players[1].hand.length + r.end.players[2].hand.length)
    T.powerLeft.push((r.end.powerCardHand?.[1]?.length || 0) + (r.end.powerCardHand?.[2]?.length || 0))
  }
  console.log('JSON ' + JSON.stringify(T))
}

async function main([label, levelA, levelB, matches, decks = 'random', procs = '8', url = pathToFileURL(path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../src/aiEngine.js')).href]) {
  if (!matches) { console.log('usage: node scripts/gameplay/match-stats.mjs <label> <levelA> <levelB> <matches> [decks] [procs] [engine URL]'); return }
  const P = Number(procs), per = Math.ceil(Number(matches) / P / 2) * 2
  const outs = await Promise.all(Array.from({ length: P }, () => new Promise(res => {
    const p = spawn(process.execPath, [fileURLToPath(import.meta.url), '--w', url, levelA, levelB, String(per), decks])
    let out = ''; p.stdout.on('data', d => (out += d)); p.stderr.on('data', d => (out += d)); p.on('close', () => res(out))
  })))
  const parts = outs.map(o => { const l = o.split('\n').find(x => x.startsWith('JSON ')); if (!l) { console.log('worker failed:', o.slice(0, 600)); return null } return JSON.parse(l.slice(5)) }).filter(Boolean)
  const cat = k => parts.flatMap(p => p[k]), sum = k => parts.reduce((s, p) => s + p[k], 0)
  const sumObj = k => { const o = {}; for (const p of parts) for (const [a, b] of Object.entries(p[k])) o[a] = (o[a] || 0) + b; return o }
  const q = (a, f) => { const s = a.slice().sort((x, y) => x - y); return s.length ? s[Math.min(s.length - 1, Math.floor(s.length * f))] : 0 }
  const avg = a => a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0
  const pct = (a, b) => b ? (100 * a / b).toFixed(0) + ' %' : '-'
  const N = sum('matches'), turns = cat('turns'), acts = sumObj('acts'), atk = sumObj('atk'), all = sum('allTurns'), dec = sum('decisive')
  const more = sumObj('moreCards'), same = sumObj('sameCards')
  const hist = (a, cuts) => cuts.map((c, i) => `${i ? cuts[i - 1] + 1 : 0}-${c}: ${pct(a.filter(x => x <= c && (i ? x > cuts[i - 1] : true)).length, a.length)}`).join(', ') + `, over ${cuts.at(-1)}: ${pct(a.filter(x => x > cuts.at(-1)).length, a.length)}`
  const lines = [
    `=== ${label}: ${levelA} against ${levelB}, decks ${decks}, ${N} matches`,
    `ends: ${Object.entries(sumObj('why')).map(([k, v]) => `${k} ${pct(v, N)}`).join(', ')}; draws ${pct(sum('draws'), N)}`,
    `length in turns (both sides): median ${q(turns, .5)}, quartiles ${q(turns, .25)}-${q(turns, .75)}, 10 %-90 % ${q(turns, .1)}-${q(turns, .9)}, longest ${q(turns, 1)}`,
    `first to play wins ${pct(sum('winFirst'), N)}, second ${pct(sum('winSecond'), N)}`,
    decks === 'random' ? `the deck with more cards scores ${pct(more.s, more.n)} (${more.n} matches with unequal decks, ${same.n} with equal ones)` : `side A (${decks.split('-')[0]}) wins ${pct(sum('A'), N)}, side B (${decks.split('-')[1]}) ${pct(sum('Bw'), N)}`,
    ...(process.env.HAND_A || process.env.HAND_B ? [`side A (action cards ${process.env.HAND_A || "bbsp"}) wins ${pct(sum("A"), N)}, side B (${process.env.HAND_B || "bbsp"}) ${pct(sum("Bw"), N)}`] : []),
    `actions a turn: mean ${avg(cat('actsPerTurn')).toFixed(2)}; turns with an attack ${pct(sum('attackTurns'), all)}; with a placement ${pct(sum('placeTurns'), all)}; with nothing played ${pct(sum('passTurns'), all)}`,
    `actions per match: ${Object.entries(acts).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${(v / N).toFixed(1)}`).join(', ')}`,
    `an attack: kills the defender ${pct(atk.kill, atk.kill + atk.selfDeath + atk.both + atk.wear)}, both die ${pct(atk.both, atk.kill + atk.selfDeath + atk.both + atk.wear)}, the attacker alone dies ${pct(atk.selfDeath, atk.kill + atk.selfDeath + atk.both + atk.wear)}, only wear ${pct(atk.wear, atk.kill + atk.selfDeath + atk.both + atk.wear)}; attacks made with a Soutien ${pct(atk.supported, atk.kill + atk.selfDeath + atk.both + atk.wear)}, kills that needed it ${pct(atk.support, atk.kill + atk.both)} of the kills`,
    `regiments destroyed a match: mean ${avg(cat('kills')).toFixed(1)} (by Encerclement ${(sum('encKills') / N).toFixed(2)}); first attack on turn ${q(cat('firstAtk'), .5)} (median), first loss on turn ${q(cat('firstKill'), .5)}`,
    `the lead (points left, what a count is decided on) among ${dec} decisive matches: changes sides ${avg(cat('leadChanges')).toFixed(2)} times a match (never: ${pct(cat('leadChanges').filter(x => !x).length, dec)}, twice or more: ${pct(cat('leadChanges').filter(x => x >= 2).length, dec)})`,
    `the winner was behind at mid-match ${pct(sum('behindAtHalf'), dec)}, was 10 points or more behind at some point ${pct(sum('comeback2'), dec)}`,
    `the winner takes the lead for good at ${(100 * q(cat('decidedAt'), .5)).toFixed(0)} % of the match (median; quartiles ${(100 * q(cat('decidedAt'), .25)).toFixed(0)}-${(100 * q(cat('decidedAt'), .75)).toFixed(0)} %)`,
    `the fights alone (regiments destroyed, whatever the decks held): the lead changes sides ${avg(cat('fightChanges')).toFixed(2)} times a match (twice or more: ${pct(cat('fightChanges').filter(x => x >= 2).length, dec)}); the winner destroyed fewer regiments than it lost in ${pct(sum('wonLosingFights'), dec)} of the matches, as many in ${pct(sum('fightEven'), dec)}`,
    `final margin in points: ${hist(cat('margin'), [5, 15, 30, 60])}`,
    `left unused at the end, both sides together: regiments never placed, mean ${avg(cat('handLeft')).toFixed(1)}; action cards never played, mean ${avg(cat('powerLeft')).toFixed(1)} of 8`,
    `sample attack action: ${parts[0]?.sample}`,
  ]
  console.log(lines.join('\n'))
}
const args = process.argv.slice(2)
if (args[0] === '--w') await worker(args.slice(1)); else await main(args)
