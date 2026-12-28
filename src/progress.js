// What brings a player back: the daily streak on the free booster, the quests
// of the day with their weekly chest, the victory chest, the album series
// already rewarded, and what the shop sold that is not a portrait (the flasks
// and the dyes of potions.js, with the experience a flask added). Pure functions over one plain object (JSON, no undefined:
// it is written to RTDB as it is), kept in localStorage and, for a logged-in
// player, under users/{uid}/progress. Nothing here touches the coins or the
// cards: a function returns what was won and App.jsx hands it out.
//
// The amounts are sized against the rest of the economy (a Solo win pays 5 to
// 12 coins, a booster costs 300): a full day of quests is worth about four
// wins, a week of them one booster.

import { freshCampaign, normalizeCampaign, mergeCampaign } from './campaign.js'
import { freshMore, normalizeMore, mergeMore, lifeEvent } from './extras.js'
import { freshPotions, normalizePotions, mergePotions, chargesOf, spendCharge, addPotion, addTint, wearTint, addEffect, wearEffect, STREAK_SHIELD_MS } from './potions.js'

const KEY = 'tacticalcards_progress'
const DAY_MS = 24 * 60 * 60 * 1000

// ── Dates ──────────────────────────────────────────────────────────────────
// A day and a week are the player's own (local time), not the server's.
const pad = n => String(n).padStart(2, '0')
export function dayId(now = Date.now()) {
  const d = new Date(now)
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}
// ISO week (Monday to Sunday), named by the year its Thursday falls in.
export function weekId(now = Date.now()) {
  const d = new Date(now)
  const day = (d.getDay() + 6) % 7 // Monday = 0
  const thursday = new Date(d.getFullYear(), d.getMonth(), d.getDate() - day + 3)
  const jan4 = new Date(thursday.getFullYear(), 0, 4)
  const week = 1 + Math.round(((thursday - jan4) / DAY_MS - 3 + ((jan4.getDay() + 6) % 7)) / 7)
  return `${thursday.getFullYear()}-W${pad(week)}`
}

// ── Quests ─────────────────────────────────────────────────────────────────
// `event` is what App.jsx reports through questEvent: a match played or won
// (Solo or online, never the shared-screen mode, which one person could play
// against themselves), an enemy regiment destroyed by an attack, with or
// without Soutien, an Encerclement brought to its end, an action card, a card
// placed, a booster opened, a fusion attempted. The second half of the list
// came later, to vary the days: what is done on the board (an attack, a move
// to another cell, a pivot, a Barrage), and what a match was (a win in the
// campaign, a match online, a win by elimination, a win with QUEST_KEEP
// regiments left, a win against the bot from Normal up, a win with a deck the
// player built: winEvents in App.jsx). Their rewards keep the mean of the pool
// where it was (14.8 coins a quest before them, 14.1 with them).
export const QUEST_KEEP = 4
export const QUEST_POOL = [
  { id: 'play',     event: 'played',      goal: 2, reward: 10, label: 'Jouer 2 parties' },
  { id: 'win',      event: 'won',         goal: 1, reward: 15, label: 'Gagner 1 partie' },
  { id: 'kill',     event: 'kill',        goal: 3, reward: 12, label: 'Détruire 3 régiments adverses' },
  { id: 'support',  event: 'supportKill', goal: 1, reward: 15, label: 'Détruire un régiment grâce à un Soutien' },
  { id: 'encircle', event: 'encircle',    goal: 1, reward: 20, label: 'Réussir 1 Encerclement' },
  { id: 'power',    event: 'power',       goal: 2, reward: 10, label: 'Jouer 2 cartes action' },
  { id: 'place',    event: 'place',       goal: 6, reward: 8,  label: 'Poser 6 cartes' },
  { id: 'booster',  event: 'booster',     goal: 1, reward: 8,  label: 'Ouvrir 1 booster' },
  { id: 'fuse',     event: 'fuse',        goal: 1, reward: 35, label: "Tenter 1 fusion d'alchimie" }, // (a fusion costs 30 coins: the quest pays it back)
  { id: 'attack',   event: 'attack',      goal: 4, reward: 10, label: 'Lancer 4 attaques' },
  { id: 'move',     event: 'move',        goal: 6, reward: 8,  label: 'Déplacer 6 fois un régiment' },
  { id: 'pivot',    event: 'pivot',       goal: 3, reward: 8,  label: 'Faire pivoter 3 fois un régiment' },
  { id: 'barrage',  event: 'block',       goal: 2, reward: 10, label: 'Poser 2 Barrages' },
  { id: 'campaign', event: 'campaignWon', goal: 1, reward: 15, label: 'Gagner 1 combat de la campagne' },
  { id: 'online',   event: 'onlinePlayed', goal: 1, reward: 15, label: 'Jouer 1 partie en ligne' },
  { id: 'elim',     event: 'wonElim',     goal: 1, reward: 18, label: 'Gagner 1 partie par élimination' },
  { id: 'keep',     event: 'wonKeep',     goal: 1, reward: 18, label: `Gagner en gardant au moins ${QUEST_KEEP} régiments` },
  { id: 'hard',     event: 'wonHard',     goal: 1, reward: 18, label: "Battre l'IA en Normal ou plus" },
  { id: 'deck',     event: 'wonDeck',     goal: 1, reward: 15, label: 'Gagner avec un deck que vous avez construit' },
]
export const QUESTS_PER_DAY = 3
export const questInfo = id => QUEST_POOL.find(q => q.id === id) || null
// The weekly chest: this many quests claimed between Monday and Sunday.
export const WEEK_GOAL = 10
export const WEEK_REWARD = { coins: 40, boosters: 1 }

// The same three quests for everybody on a given day: a small generator
// seeded by the date, so that two devices of one account agree without
// talking to each other.
function seeded(seedText) {
  let h = 2166136261
  for (let i = 0; i < seedText.length; i++) { h ^= seedText.charCodeAt(i); h = Math.imul(h, 16777619) }
  return () => {
    h += 0x6D2B79F5
    let t = Math.imul(h ^ (h >>> 15), 1 | h)
    t ^= t + Math.imul(t ^ (t >>> 7), 61 | t)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
export function questsOfDay(day) {
  const rand = seeded('quests:' + day), pool = [...QUEST_POOL]
  const picked = []
  while (picked.length < QUESTS_PER_DAY && pool.length) picked.push(pool.splice(Math.floor(rand() * pool.length), 1)[0])
  return picked.map(q => ({ id: q.id, progress: 0, claimed: false }))
}

// ── The daily streak ───────────────────────────────────────────────────────
// It lives on the free booster of the day: opening it within STREAK_GRACE_MS
// of the previous one (the 24 hours of the cooldown plus a full day to come
// back) continues the streak, later starts it again. The reward follows a
// cycle of seven openings, the seventh carrying a guaranteed rare card.
export const STREAK_GRACE_MS = 2 * DAY_MS
export const STREAK_REWARDS = [
  { coins: 3 }, { coins: 5 }, { coins: 8 }, { coins: 10 }, { coins: 12 }, { coins: 15 }, { coins: 25, rare: true },
]
// What the NEXT free booster would be: its place in the cycle (1 to 7), the
// streak it would bring the player to, and what it pays.
// `saved`: the grace is over, but a flask of constance (potions.js) holds the
// streak for a while longer (STREAK_SHIELD_MS); the opening that continues it
// that way spends the flask (streakAdvance).
export function streakNext(p, now = Date.now()) {
  const gap = now - p.streak.lastAt
  const inGrace = p.streak.count > 0 && gap < STREAK_GRACE_MS
  const saved = !inGrace && p.streak.count > 0 && gap < STREAK_SHIELD_MS && chargesOf(p.potions, 'constance') > 0
  const alive = inGrace || saved
  const count = alive ? p.streak.count + 1 : 1
  const day = ((count - 1) % STREAK_REWARDS.length) + 1
  return { count, day, alive, saved, reward: STREAK_REWARDS[day - 1], untilRare: STREAK_REWARDS.length - day }
}
export function streakAdvance(p, now = Date.now()) {
  const next = streakNext(p, now)
  const potions = next.saved ? spendCharge(p.potions, 'constance') : p.potions
  return { p: touch({ ...p, potions, streak: { count: next.count, lastAt: now } }, now), ...next }
}

// ── The victory chest ──────────────────────────────────────────────────────
// One chest every CHEST_WINS wins (Solo or online). What is in it is drawn
// when it is opened: mostly coins, sometimes a card or a booster, rarely a
// portrait. App.jsx turns the kind into the thing (rollChest only decides).
export const CHEST_WINS = 3
export function rollChest(random = Math.random) {
  const r = random()
  if (r < 0.08) return { kind: 'skin' }
  if (r < 0.20) return { kind: 'booster' }
  if (r < 0.45) return { kind: 'card', rarity: random() < 0.25 ? 'rare' : 'uncommon' }
  return { kind: 'coins', amount: 15 + Math.floor(random() * 26) } // 15 to 40
}
export const chestReady = p => p.chest.wins >= CHEST_WINS
// (`n`: 2 for the win a flask of butin doubles)
export const chestOnWin = (p, now = Date.now(), n = 1) => touch({ ...p, chest: { wins: p.chest.wins + n } }, now)
export const chestTake = (p, now = Date.now()) => chestReady(p) ? touch({ ...p, chest: { wins: p.chest.wins - CHEST_WINS } }, now) : p

// ── Boosters in reserve, and the levels already rewarded ───────────────────
// `boosters`: the boosters won and not opened yet, whatever paid them (a
// level, a boss of the campaign, a chest, an album series). They used to be
// kept on the device alone, and were lost with it.
// `level`: the highest level this account has been rewarded for, with the
// account it belongs to. A level is paid against that mark and not against
// what the session has seen: the stats come from the server, and a result
// sent twice, a second device or a counter that steps back and forth would
// otherwise pay the same level again.
export const addBoosters = (p, n, now = Date.now()) => (n > 0 ? touch({ ...p, boosters: p.boosters + n }, now) : p)
export const takeBooster = (p, now = Date.now()) => (p.boosters > 0 ? touch({ ...p, boosters: p.boosters - 1 }, now) : p)
// The level `uid` was last rewarded for: 0 when this account has no mark yet.
export const levelPaid = (p, uid) => (uid && p.level.uid === uid ? p.level.n : 0)
export const markLevel = (p, uid, n, now = Date.now()) => (levelPaid(p, uid) === n ? p : touch({ ...p, level: { uid, n } }, now))
// How many level rewards the account is owed at `level`. The first time an
// account is seen it is owed nothing: the mark is put where it stands.
export function levelsDue(p, uid, level) {
  const paid = levelPaid(p, uid)
  return paid ? Math.max(0, level - paid) : 0
}

// ── The flasks and the dyes (potions.js) ───────────────────────────────────
// `potions` is their part of the object. These put a change back in it, as
// setCampaign does for the campaign.
const setPotions = (p, potions, now) => (potions === p.potions ? p : touch({ ...p, potions }, now))
export const potionCharges = (p, id) => chargesOf(p?.potions, id)
export const buyPotion = (p, id, now = Date.now()) => setPotions(p, addPotion(p.potions, id), now)
export const usePotion = (p, id, now = Date.now()) => setPotions(p, spendCharge(p.potions, id), now)
export const buyTint = (p, id, now = Date.now()) => setPotions(p, addTint(p.potions, id), now)
export const setTint = (p, id, now = Date.now()) => setPotions(p, wearTint(p.potions, id), now)
export const buyEffect = (p, id, now = Date.now()) => setPotions(p, addEffect(p.potions, id), now)
export const setEffect = (p, kind, id, now = Date.now()) => setPotions(p, wearEffect(p.potions, kind, id), now)
// `xp`: the experience the flasks of savoir added to an account, on top of
// what its stats are worth (computeLevel in App.jsx adds the two). Kept with
// the account it belongs to, like the level mark, and it only ever grows.
export const xpBonus = (p, uid) => (uid && p?.xp?.uid === uid ? p.xp.bonus : 0)
export const addXpBonus = (p, uid, n, now = Date.now()) => (uid && n > 0 ? touch({ ...p, xp: { uid, bonus: xpBonus(p, uid) + n } }, now) : p)
// A flask of quête: one quest of the day that is not finished is replaced by
// another one of the pool, drawn among those the day does not already hold.
export function rerollQuest(p, id, random = Math.random, now = Date.now()) {
  p = rollOver(p, now)
  const q = p.quests.list.find(x => x.id === id)
  if (!q || q.claimed || questDone(q) || potionCharges(p, 'quete') <= 0) return { p, changed: false }
  const pool = QUEST_POOL.filter(x => !p.quests.list.some(y => y.id === x.id))
  if (!pool.length) return { p, changed: false }
  const pick = pool[Math.floor(random() * pool.length)]
  const list = p.quests.list.map(x => (x === q ? { id: pick.id, progress: 0, claimed: false } : x))
  return { p: touch({ ...p, potions: spendCharge(p.potions, 'quete'), quests: { ...p.quests, list } }, now), changed: true, to: pick.id }
}

// ── The object ─────────────────────────────────────────────────────────────
const touch = (p, now) => ({ ...p, updatedAt: now })
export function freshProgress(now = Date.now()) {
  return {
    v: 1, updatedAt: 0,
    streak: { count: 0, lastAt: 0 },
    quests: { day: dayId(now), list: questsOfDay(dayId(now)) },
    week: { id: weekId(now), done: 0, claimed: false },
    chest: { wins: 0 },
    sets: [],
    boosters: 0,
    level: { uid: '', n: 0 },
    // the solo campaign: stars, rewards paid, story pages read (campaign.js)
    campaign: freshCampaign(),
    // the flasks waiting to be spent and the dyes owned (potions.js)
    potions: freshPotions(),
    xp: { uid: '', bonus: 0 },
    // the problem of the day, the event of the week, the tower, the hard mode
    // and the achievements with their counters (extras.js)
    more: freshMore(),
  }
}
// Whatever was read (an older shape, RTDB having dropped an empty list) made
// whole again, and brought to today: new quests on a new day, a new weekly
// count on a new week. Returns the same object when nothing had to change.
export function normalize(raw, now = Date.now()) {
  const base = freshProgress(now)
  if (!raw || typeof raw !== 'object') return base
  const num = (v, d = 0) => (Number.isFinite(v) ? v : d)
  let p = {
    v: 1, updatedAt: num(raw.updatedAt),
    streak: { count: num(raw.streak?.count), lastAt: num(raw.streak?.lastAt) },
    quests: {
      day: typeof raw.quests?.day === 'string' ? raw.quests.day : base.quests.day,
      list: Object.values(raw.quests?.list || {}).filter(q => q && questInfo(q.id))
        .map(q => ({ id: q.id, progress: num(q.progress), claimed: !!q.claimed })),
    },
    week: { id: typeof raw.week?.id === 'string' ? raw.week.id : base.week.id, done: num(raw.week?.done), claimed: !!raw.week?.claimed },
    chest: { wins: Math.max(0, num(raw.chest?.wins)) },
    sets: Object.values(raw.sets || {}).filter(s => typeof s === 'string'),
    boosters: Math.max(0, Math.floor(num(raw.boosters))),
    level: { uid: typeof raw.level?.uid === 'string' ? raw.level.uid : '', n: Math.max(0, Math.floor(num(raw.level?.n))) },
    campaign: normalizeCampaign(raw.campaign),
    potions: normalizePotions(raw.potions),
    xp: { uid: typeof raw.xp?.uid === 'string' ? raw.xp.uid : '', bonus: Math.max(0, Math.floor(num(raw.xp?.bonus))) },
    more: normalizeMore(raw.more),
  }
  if (p.quests.day !== base.quests.day || p.quests.list.length === 0) p = { ...p, quests: base.quests }
  if (p.week.id !== base.week.id) p = { ...p, week: base.week }
  return p
}
// The day or the week may turn while the app stays open.
export function rollOver(p, now = Date.now()) {
  return p.quests.day === dayId(now) && p.week.id === weekId(now) ? p : normalize(p, now)
}

// Whatever is reported here also goes to the counters of the account
// (more.life), which the achievements are read from: an event counts there
// whether or not a quest of the day asks for it.
export function questEvent(p, event, n = 1, now = Date.now()) {
  p = rollOver(p, now)
  if (!(n > 0)) return p
  let changed = false
  const list = p.quests.list.map(q => {
    const info = questInfo(q.id)
    if (!info || info.event !== event || q.claimed || q.progress >= info.goal) return q
    changed = true
    return { ...q, progress: Math.min(info.goal, q.progress + n) }
  })
  return touch({ ...p, quests: changed ? { ...p.quests, list } : p.quests, more: lifeEvent(p.more, event, n) }, now)
}
export const questDone = q => q.progress >= (questInfo(q.id)?.goal ?? Infinity)
// Coins of a finished quest; it also counts toward the weekly chest.
export function claimQuest(p, id, now = Date.now()) {
  p = rollOver(p, now)
  const q = p.quests.list.find(x => x.id === id)
  if (!q || q.claimed || !questDone(q)) return { p, reward: 0 }
  const list = p.quests.list.map(x => (x === q ? { ...x, claimed: true } : x))
  return { p: touch({ ...p, quests: { ...p.quests, list }, week: { ...p.week, done: p.week.done + 1 } }, now), reward: questInfo(id).reward }
}
export const weekReady = p => p.week.done >= WEEK_GOAL && !p.week.claimed
export function claimWeek(p, now = Date.now()) {
  p = rollOver(p, now)
  if (!weekReady(p)) return { p, reward: null }
  return { p: touch({ ...p, week: { ...p.week, claimed: true } }, now), reward: WEEK_REWARD }
}
// The campaign changes through the functions of campaign.js; this puts the
// result back in the progress object.
export const setCampaign = (p, campaign, now = Date.now()) => (campaign === p.campaign ? p : touch({ ...p, campaign }, now))
// The same for what extras.js keeps (problem of the day, event of the week, tower, hard mode, achievements).
export const setMore = (p, more, now = Date.now()) => (more === p.more ? p : touch({ ...p, more }, now))
// An album series is rewarded once.
export function claimSet(p, id, now = Date.now()) {
  if (p.sets.includes(id)) return { p, claimed: false }
  return { p: touch({ ...p, sets: [...p.sets, id] }, now), claimed: true }
}
// How many things are waiting for a tap (the dot on the menu).
export function pendingCount(p) {
  return p.quests.list.filter(q => questDone(q) && !q.claimed).length + (weekReady(p) ? 1 : 0) + (chestReady(p) ? 1 : 0)
}

// Two copies of one account's progress (this device, the cloud). The rewarded
// series are a union, and so is the campaign (stars, rewards paid): they only
// ever grow, so that a reward cannot be taken twice from two devices, and what
// a guest won before logging in is kept. Three more things are merged on
// their own, because they only move one way and a copy that has not seen them
// move must not take them back: the streak (the copy that opened the booster
// of the day last holds it), the quests of the day (the further progress of
// each, claimed on one copy is claimed) and the count of the week. Without
// that, a session left open (a tab, the app in the background) that wrote its
// copy after the booster of the day was opened on another device took the
// opening back: the streak and the quest of the booster were not counted.
// What is left (the chest, the boosters in reserve, the charges of the
// flasks) goes up and down and is taken whole from the copy written last.
// `mine`: the local copy holds what the player has just done and is being
// written (syncCloudProgress): its own "rest" is kept whatever the clocks of
// the two devices say, and the result is dated as the later of the two.
export function mergeProgress(local, cloud, now = Date.now(), mine = false) {
  const a = normalize(local, now)
  if (!cloud) return a
  const b = normalize(cloud, now)
  const newer = !mine && b.updatedAt > a.updatedAt ? b : a, older = newer === a ? b : a
  const streak = b.streak.lastAt > a.streak.lastAt ? b.streak : a.streak
  // (normalize brought both to today: the same day, the same week)
  const quests = { ...newer.quests, list: newer.quests.list.map(q => {
    const o = older.quests.list.find(x => x.id === q.id)
    return o ? { id: q.id, progress: Math.max(q.progress, o.progress), claimed: q.claimed || o.claimed } : q
  }) }
  const week = { id: newer.week.id, done: Math.max(a.week.done, b.week.done), claimed: a.week.claimed || b.week.claimed }
  // (the level mark: the higher one for the same account, otherwise the cloud's, which is this account's own)
  const level = a.level.uid === b.level.uid ? (a.level.n >= b.level.n ? a.level : b.level) : (b.level.uid ? b.level : a.level)
  // (the experience of the flasks: the same rule as the level mark)
  const xp = a.xp.uid === b.xp.uid ? (a.xp.bonus >= b.xp.bonus ? a.xp : b.xp) : (b.xp.uid ? b.xp : a.xp)
  return { ...newer, updatedAt: Math.max(a.updatedAt, b.updatedAt), streak, quests, week, level, xp, sets: Array.from(new Set([...a.sets, ...b.sets])), campaign: mergeCampaign(a.campaign, b.campaign, newer.campaign),
    potions: mergePotions(a.potions, b.potions, newer.potions), more: mergeMore(a.more, b.more, newer.more) }
}

// Do two copies say the same thing? (whatever the order of their keys: a merge
// that brought nothing new must not be written again)
export function sameProgress(x, y) {
  if (x === y) return true
  if (!x || !y || typeof x !== 'object' || typeof y !== 'object') return false
  if (Array.isArray(x) !== Array.isArray(y)) return false
  const kx = Object.keys(x), ky = Object.keys(y)
  return kx.length === ky.length && kx.every(k => Object.prototype.hasOwnProperty.call(y, k) && sameProgress(x[k], y[k]))
}

export function loadProgress(now = Date.now()) {
  try { return normalize(JSON.parse(localStorage.getItem(KEY) || 'null'), now) } catch { return freshProgress(now) }
}
export function saveProgress(p) {
  try { localStorage.setItem(KEY, JSON.stringify(p)) } catch { /* private mode, full storage */ }
}
export const PROGRESS_KEY = KEY
