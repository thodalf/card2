// Coins sold for real money (the "Pièces" tab of the shop). Pure: the list of
// packs and the two keys the app and the server must agree on.
//
// A pack is an in-app product of Google Play, of the same id, created in the
// Play Console: its price and its currency are the store's (never written
// here), and its payment is the store's own sheet. What a pack pays is
// decided by the server (functions/purchases.js, COIN_PACKS: the same amounts,
// to be changed together); the figure here is only what the shop shows before
// the purchase.
//
// Sized against the rest of the economy (CLAUDE.md): an assiduous player
// earns about 110 coins a day and everything the shop sells for good costs
// about 8 850, so the smallest pack is some five days of play and the largest
// about all the portraits, halos and animations. Nothing sold for coins
// changes what a deck may hold (10 regiments, 200 points).
export const COIN_PACKS = [
  { id: 'coins_bourse', name: 'Bourse', coins: 600, art: 'purse' }, // art: a picture of public/images/loot/
  { id: 'coins_sac', name: 'Sac', coins: 1600, art: 'sack' },
  { id: 'coins_coffre', name: 'Coffre', coins: 3500, art: 'coffer' },
  { id: 'coins_tresor', name: 'Trésor', coins: 8000, art: 'hoard' },
]
export const COIN_PACK_IDS = COIN_PACKS.map(p => p.id)
export const coinPack = id => COIN_PACKS.find(p => p.id === id) || null
// The pack to point a player at who lacks `missing` coins for something: the
// smallest one that covers it, the largest when none does.
export const packFor = missing => COIN_PACKS.find(p => p.coins >= missing) || COIN_PACKS[COIN_PACKS.length - 1]

async function sha256(text) {
  const bytes = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(String(text))))
  return Array.from(bytes, b => b.toString(16).padStart(2, '0')).join('')
}
// The key of a purchase under purchases/{uid}: one token, one record.
export const purchaseRecordId = async token => (await sha256(token)).slice(0, 40)
// What Google Play is given as the buyer's account, so that a purchase only
// counts for the account that made it (never the uid itself).
export const purchaseAccountTag = uid => sha256(`charta-logica:${uid}`)

// How much more a pack gives per unit of money than the cheapest way of
// buying, from the prices the store returned (`priced`: [{id, price}], price
// a number in one currency). A whole percentage, 0 when it cannot be said.
export function packBonus(id, priced) {
  const rate = p => { const pack = coinPack(p.id); return pack && p.price > 0 ? pack.coins / p.price : 0 }
  const rates = (priced || []).map(rate).filter(r => r > 0)
  const mine = (priced || []).find(p => p.id === id)
  if (!mine || rates.length < 2) return 0
  const base = Math.min(...rates)
  const bonus = Math.round((rate(mine) / base - 1) * 100)
  return bonus > 0 ? bonus : 0
}
