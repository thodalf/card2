import { useState, useEffect, useLayoutEffect, useRef } from 'react'
import { Copy, Volume2, VolumeX, Home, BookOpen, Wifi, Play, Users, Check, CheckCheck, X, Zap, Bot, Layers, Plus, Trash2, Star, UserCircle, LogIn, LogOut, Mail, Lock, RefreshCw, Swords, Gift, ArrowRightLeft, Sparkles, Store, Coins, Bell, UserPlus, Send, Flag, ArrowDown, ArrowRight, Eye, Clock } from 'lucide-react'
import {
  genRoomCode, createRoom, joinRoom, pushState, subscribeRoom, removeRoom,
  onAuthChange, registerWithEmail, loginWithEmail, loginWithGoogle, logout, completeRedirectLogin,
  reauthenticate, deleteAccountData, deleteCurrentAccount,
  updateDisplayName, currentUserSnapshot,
  loadCloudDecks, saveCloudDecks, subscribeStats, recordGameResult,
  joinMatchmaking, leaveMatchmaking, publishMatchResult, subscribeMatchResult, clearMatchResult,
  loadCloudCollection, saveCloudCollection, loadCloudLastBooster, saveCloudLastBooster,
  loadCloudEconomy, saveCloudEconomy, loadCloudDeletedIds, saveCloudDeletedIds,
  claimUsername, getUidByPseudo, sendFriendRequest, respondFriendRequest, sanitizePseudoInput, PSEUDO_MAX_LEN,
  subscribeFriends, subscribeFriendRequests,
  pushNotification, subscribeNotifications, markNotificationRead, markAllNotificationsRead, removeNotification,
  loadFriendCollection, sendTradeOffer, respondTradeOffer, cancelTradeOffer, subscribeTradeOffers, subscribeTradeOffersSent, getTradeOffer,
  deleteTradeOfferHistory, deleteTradeOfferSentHistory,
} from './firebase.js'
import { initPush, teardownPush } from './push.js'
import { Capacitor } from '@capacitor/core'
import { App as CapacitorApp } from '@capacitor/app'
import { StatusBar } from '@capacitor/status-bar'
import { Haptics, ImpactStyle } from '@capacitor/haptics'
import { KeepAwake } from '@capacitor-community/keep-awake'
import { LocalNotifications } from '@capacitor/local-notifications'

// Nukes any service-worker cache so a stale PWA build can't keep serving old code.
// A plain reload() alone unreliably picked up the fresh version on the very first
// click: index.html isn't content-hashed, so without a cache-busting query string
// the browser's own HTTP disk cache (a layer below and independent of the
// ServiceWorker/CacheStorage APIs we just cleared) could still serve the stale
// document, requiring a second manual click/reload to actually notice — location
// .replace with a unique query param forces this exact navigation to be treated
// as a brand-new, never-cached URL.
async function forceClearCacheAndReload() {
  try {
    if ('serviceWorker' in navigator) {
      const regs = await navigator.serviceWorker.getRegistrations()
      await Promise.all(regs.map(r => r.unregister()))
    }
    if ('caches' in window) {
      const keys = await caches.keys()
      await Promise.all(keys.map(k => caches.delete(k)))
    }
  } finally {
    const url = new URL(window.location.href)
    url.searchParams.set('_cachebust', Date.now().toString())
    window.location.replace(url.toString())
  }
}

// ═══════════════════════════════════════════════════════════════════════════════
//  CONSTANTS
// ═══════════════════════════════════════════════════════════════════════════════
const CORNERS   = [[0,0],[0,4],[4,0],[4,4]]
const P1_ROWS   = [0, 1]
const P2_ROWS   = [3, 4]
const FRESH_ACTIONS = {placement:1,moves:2,attack:1}
// A turn must include at least one placement, move or attack before it can end
const hasActedThisTurn = al => al.placement<FRESH_ACTIONS.placement||al.moves<FRESH_ACTIONS.moves||al.attack<FRESH_ACTIONS.attack
const GRID_KEYS = [
  ['topLeft','top','topRight'],
  ['left',null,'right'],
  ['bottomLeft','bottom','bottomRight'],
]

// A card's 4 corner faces (topLeft/topRight/bottomLeft/bottomRight) are each
// hit by TWO different cardinal attack directions — e.g. topRight takes
// damage from both a right-side attack and a top-side attack (see
// getContactKeys: a right attack's contact set is [topRight,right,
// bottomRight], a top attack's is [topLeft,top,topRight], both include
// topRight). The 4 edge faces (top/bottom/left/right) are each only ever
// exposed to one direction. A low corner value is therefore structurally
// riskier than an equally low edge value — weighted up wherever the AI
// scores exposure/danger, everywhere that logic already iterates face keys.
const CORNER_FACE_KEYS = new Set(['topLeft','topRight','bottomLeft','bottomRight'])
const faceRiskWeight = k => CORNER_FACE_KEYS.has(k) ? 1.4 : 1
const isCorner      = (r,c) => CORNERS.some(([br,bc])=>br===r&&bc===c)
const isDynBlock    = (game,r,c) => (game.blockedCells||[]).some(([br,bc])=>br===r&&bc===c)
const isCellBlocked = (game,r,c) => isCorner(r,c)||isDynBlock(game,r,c)
const inZone        = (r,p) => p===1 ? P1_ROWS.includes(r) : P2_ROWS.includes(r)
const isCardinal    = (r1,c1,r2,c2) => Math.abs(r1-r2)+Math.abs(c1-c2)===1
const isAdjacent    = (r1,c1,r2,c2) => Math.max(Math.abs(r1-r2),Math.abs(c1-c2))===1

// ═══════════════════════════════════════════════════════════════════════════════
//  CARD GENERATION
// ═══════════════════════════════════════════════════════════════════════════════
const rnd  = (lo,hi) => Math.floor(Math.random()*(hi-lo+1))+lo
const shuf = a => { const b=[...a]; for(let i=b.length-1;i>0;i--){const j=rnd(0,i);[b[i],b[j]]=[b[j],b[i]]}; return b }

// Each points tier draws its portrait from a small free pool for visual variety.
// The rest of the roster is sold as cosmetic skins in the shop (see SKIN_CATALOG)
// and only joins this pool — for THIS account's random cards — once purchased.
// All portraits are opaque paintings — served as JPEG (roughly a tenth the size
// of the original lossless PNG exports at the same visual quality). Only the
// parallax foreground cutouts below actually need alpha, so those alone stay in
// a transparency-capable format (WebP: still far smaller than PNG for this).
const CARD_IMAGE_TIERS = {
  weak:   ['gnome.jpg'],
  medium: ['elf.jpg'],
  strong: ['dragon.jpg'],
}
const SKIN_CATALOG = [
  {id:'hobbit',       file:'hobbit.jpg',       name:'Hobbit',          tier:'weak',   price:50},
  {id:'elf_noir',     file:'elf_noir.jpg',     name:'Elfe noir',       tier:'medium', price:100},
  {id:'orc',          file:'orc.jpg',          name:'Orc',             tier:'medium', price:100},
  {id:'nain_femme',   file:'nain_femme.jpg',   name:'Naine',           tier:'medium', price:100},
  {id:'nain',         file:'nain.jpg',         name:'Nain',            tier:'medium', price:100},
  {id:'bard',         file:'bard.jpg',         name:'Barde',           tier:'medium', price:100},
  {id:'elf_foret',    file:'elf_foret.jpg',    name:'Elfe des forêts', tier:'medium', price:100},
  // No standalone image file — composited live from elfsansfond.webp + fondforet.jpg
  // (see PARALLAX_SKINS below), and animated with a parallax shift when zoomed.
  // Priced above the usual cosmetic skin to reflect the extra effect.
  {id:'elf_sylvestre',file:'elf_sylvestre.jpg',name:'Elfe sylvestre',  tier:'strong', price:250},
  {id:'roi',          file:'roi.jpg',          name:'Roi',             tier:'strong', price:200},
  // Same parallax treatment as elf_sylvestre above (see PARALLAX_SKINS) —
  // mage.jpg/reine.jpg double as both this catalog's flat `file` reference
  // AND the actual background layer of the composite (see PARALLAX_SKINS'
  // `bg`), the foreground cutout (magesansfond.webp/reinesansfond.webp)
  // always renders on top of it.
  {id:'mage',         file:'mage.jpg',         name:'Mage',            tier:'strong', price:250},
  {id:'reine',        file:'reine.jpg',        name:'Reine',           tier:'strong', price:250},
  // Same parallax treatment again — unlike the others above, the supplied
  // source files came the other way round (magesolaire.png held the
  // transparent character cutout, magesolairesansfond.png the opaque scene),
  // so the `file`/`bg`/`fg` mapping below follows actual image content, not
  // the filenames' "sansfond" naming.
  {id:'magesolaire',  file:'magesolairesansfond.jpg', name:'Mage solaire', tier:'strong', price:250},
]
// Keyed by the (possibly virtual, see elf_sylvestre above) filename a card would
// otherwise show. When zoomed, the two layers animate with a differing amount of
// drift each — the foreground swings noticeably more than the background — which
// is what actually reads as parallax; riding the shared idle-tilt rotation alone
// moves both layers as one rigid body and cancels the depth cue out.
const PARALLAX_SKINS={
  'elf_sylvestre.jpg':{bg:'fondforet.jpg',fg:'elfsansfond.webp'},
  'mage.jpg':{bg:'mage.jpg',fg:'magesansfond.webp'},
  'reine.jpg':{bg:'reine.jpg',fg:'reinesansfond.webp'},
  'magesolairesansfond.jpg':{bg:'magesolairesansfond.jpg',fg:'magesolaire.webp'},
}
function pickCardImage(total,ownedSkins){
  const tier=total<=20?'weak':total<=28?'medium':'strong'
  const owned=SKIN_CATALOG.filter(s=>s.tier===tier&&(ownedSkins||[]).includes(s.id)).map(s=>s.file)
  const pool=[...CARD_IMAGE_TIERS[tier],...owned]
  return `/images/card/${pool[rnd(0,pool.length-1)]}`
}
// Portraits the Deck Builder gallery can offer — the free set plus any owned skins
const FREE_CARD_IMAGES=['gnome.jpg','elf.jpg','dragon.jpg'].map(f=>`/images/card/${f}`)
function cardImageGallery(ownedSkins){
  const owned=SKIN_CATALOG.filter(s=>(ownedSkins||[]).includes(s.id)).map(s=>`/images/card/${s.file}`)
  return [...FREE_CARD_IMAGES,...owned]
}
// Every portrait that could possibly appear in a match (free tiers + every purchasable
// skin, owned or not — an opponent in online play may have skins we don't) plus the
// board background, preloaded on the match-start loading screen.
// PARALLAX_SKINS' fg/bg layers aren't referenced by any SKIN_CATALOG `file`
// entry directly (only the flat composite is), so they'd otherwise never be
// preloaded and would pop in the first time that card gets zoomed.
const ALL_MATCH_IMAGES=[...FREE_CARD_IMAGES,...SKIN_CATALOG.map(s=>`/images/card/${s.file}`),'/images/plateau.jpg',
  ...Object.values(PARALLAX_SKINS).flatMap(l=>[`/images/card/${l.bg}`,`/images/card/${l.fg}`])]
// App-boot preload set: every match image (so the first match never pops in) plus the
// two menu background variants (landscape/portrait) and the menu music tracks — both
// menu.mp3 (plays first, guaranteed within seconds of the app opening) and menu2.mp3
// (takes over once menu.mp3 finishes once, see startMusic) are preloaded so that
// handoff has no fetch delay. The combat/UI SFX are decoded into AudioBuffers up
// front too (see preloadSfxBuffer) so the very first attack/move/placement/kill/
// power-card of a match plays instantly instead of showing the fetch+decode delay
// of a cold `playSfxBuffer` call — the turn-change chime is a procedural WebAudio
// tone (see snd()) rather than a file, so it has no such delay to preload against.
const BOOT_IMAGES=['/images/menu.jpg','/images/menuvertical.jpg',...ALL_MATCH_IMAGES]
const BOOT_AUDIO=['/musiques/menu.mp3','/musiques/menu2.mp3']
const BOOT_SFX=['/sounds/explosion.wav','/sounds/fight.wav','/sounds/placed.wav','/sounds/walk.wav','/sounds/barricade.wav','/sounds/coins.wav']
function preloadImage(src){
  return new Promise(resolve=>{
    const img=new window.Image()
    img.onload=img.onerror=resolve
    img.src=src
  })
}
function preloadAudio(src){
  return new Promise(resolve=>{
    const audio=new window.Audio()
    const done=()=>resolve()
    audio.addEventListener('canplaythrough',done,{once:true})
    audio.addEventListener('error',done,{once:true})
    setTimeout(done,4000) // don't let one slow/unbuffered track stall the whole boot screen
    audio.preload='auto'
    audio.src=src
  })
}
function genValues(total) {
  // Each value is 1–9: distribute (total - 8) extra points across 8 slots of [0, 8]
  const extra=total-8
  const v=Array(8).fill(0);let rem=extra
  for(let i=0;i<7;i++){const slots=7-i;const lo=Math.max(0,rem-8*slots),hi=Math.min(8,rem);v[i]=rnd(lo,hi);rem-=v[i]}
  v[7]=rem;const s=shuf(v)
  return {topLeft:s[0]+1,top:s[1]+1,topRight:s[2]+1,left:s[3]+1,right:s[4]+1,bottomLeft:s[5]+1,bottom:s[6]+1,bottomRight:s[7]+1}
}
// Builds the point-per-card spread for the built-in "Deck aléatoire" — a
// random card count (not always 6) split into roughly even thirds of
// weak/medium/strong cards, with per-tier ranges scaled to the deck's average
// so the whole thing still sums to exactly DECK_MAX_POINTS regardless of how
// many cards were rolled.
function genDeckTotals(forcedN) {
  const n=forcedN||rnd(6,DECK_MAX_CARDS)
  const base=DECK_MAX_POINTS/n
  const weakCount=Math.round(n/3),strongCount=Math.round(n/3),medCount=n-weakCount-strongCount
  const tiers=[
    ...Array(weakCount).fill([Math.round(base*0.6),Math.round(base*0.8)]),
    ...Array(medCount).fill([Math.round(base*0.9),Math.round(base*1.1)]),
    ...Array(strongCount).fill([Math.round(base*1.2),Math.round(base*1.4)]),
  ]
  for(let i=0;i<8000;i++){
    const r=tiers.map(([lo,hi])=>rnd(lo,hi))
    if(r.reduce((a,b)=>a+b,0)===DECK_MAX_POINTS)return r
  }
  const fallback=tiers.map(([lo,hi])=>Math.round((lo+hi)/2))
  fallback[fallback.length-1]+=DECK_MAX_POINTS-fallback.reduce((a,b)=>a+b,0)
  return fallback
}
function genDeck(owner,ownedSkins,forcedN) {
  return shuf(genDeckTotals(forcedN)).map((total,i)=>{
    const values=genValues(total)
    const imageUrl=pickCardImage(total,ownedSkins)
    return {id:`${owner}-${i}-${Date.now()}-${Math.random().toString(36).slice(2)}`,owner,total,values,baseValues:{...values},imageUrl}
  })
}

// ═══════════════════════════════════════════════════════════════════════════════
//  DECK BUILDER — storage & helpers
// ═══════════════════════════════════════════════════════════════════════════════
const DECKS_KEY='tacticalcards_decks'
const DECK_MAX_POINTS=200
const CARD_MAX_POINTS=40
const DECK_MAX_CARDS=10
// One slot per deck for a fully player-defined card (values + skin), capped
// well below CARD_MAX_POINTS — a deliberately weaker cap than the removed
// free-form custom-card flow (see isDeckValid), just enough to help complete
// a deck rather than replace booster-sourced cards.
const CUSTOM_SLOT_MAX_POINTS=30
const FACE_KEYS=['topLeft','top','topRight','left','right','bottomLeft','bottom','bottomRight']

// Card/background art was re-encoded from PNG to JPEG/WebP (see the image
// constants above) after decks/collections had already been persisted to
// localStorage and Firebase with the old .png paths baked into each card's
// imageUrl. Without this table those saved references 404 forever — migrating
// on read (rather than a one-off migration script) also covers cloud data
// pulled down on a device that never re-saves locally.
const IMAGE_FILE_MIGRATIONS={
  'gnome.png':'gnome.jpg','elf.png':'elf.jpg','dragon.png':'dragon.jpg',
  'hobbit.png':'hobbit.jpg','elf_noir.png':'elf_noir.jpg','orc.png':'orc.jpg',
  'nain_femme.png':'nain_femme.jpg','nain.png':'nain.jpg','bard.png':'bard.jpg',
  'elf_foret.png':'elf_foret.jpg','elf_sylvestre.png':'elf_sylvestre.jpg',
  'roi.png':'roi.jpg','mage.png':'mage.jpg','reine.png':'reine.jpg',
  'fondforet.png':'fondforet.jpg','elfsansfond.png':'elfsansfond.webp',
  'magesansfond.png':'magesansfond.webp','reinesansfond.png':'reinesansfond.webp',
  'plateau.png':'plateau.jpg','menu.png':'menu.jpg','menuvertical.png':'menuvertical.jpg',
  'planche.png':'planche.webp','planche_rond.png':'planche_rond.webp',
}
function migrateImageUrl(url){
  if(!url)return url
  const parts=url.split('/')
  const mapped=IMAGE_FILE_MIGRATIONS[parts[parts.length-1]]
  if(!mapped)return url
  parts[parts.length-1]=mapped
  return parts.join('/')
}
function migrateCardImage(card){
  return card&&card.imageUrl?{...card,imageUrl:migrateImageUrl(card.imageUrl)}:card
}
// Handles both item shapes mergeById/loadDecks/loadCollection deal with:
// a deck (imageUrl nested per-card) or a collection card (imageUrl at top level).
function migrateItemImages(item){
  if(!item)return item
  if(item.cards)return{...item,cards:item.cards.map(migrateCardImage)}
  return migrateCardImage(item)
}
function loadDecks(){
  try{return (JSON.parse(localStorage.getItem(DECKS_KEY)||'[]')).map(migrateItemImages)}catch{return[]}
}
function saveDecks(decks){
  try{localStorage.setItem(DECKS_KEY,JSON.stringify(decks))}
  catch(e){console.error('saveDecks failed — deck changes (including card images) were NOT persisted:',e)}
}

const COINS_KEY='tacticalcards_coins'
const COINS_UPDATED_KEY='tacticalcards_coins_updated_at'
function loadCoins(){try{return Number(localStorage.getItem(COINS_KEY)||0)}catch{return 0}}
function saveCoins(n){try{localStorage.setItem(COINS_KEY,String(n))}catch(e){console.error('saveCoins failed:',e)}}
function loadCoinsUpdatedAt(){try{return Number(localStorage.getItem(COINS_UPDATED_KEY)||0)}catch{return 0}}
function saveCoinsUpdatedAt(ts){try{localStorage.setItem(COINS_UPDATED_KEY,String(ts))}catch{}}

const OWNED_SKINS_KEY='tacticalcards_owned_skins'
function loadOwnedSkins(){try{return JSON.parse(localStorage.getItem(OWNED_SKINS_KEY)||'[]')}catch{return[]}}
function saveOwnedSkins(arr){try{localStorage.setItem(OWNED_SKINS_KEY,JSON.stringify(arr))}catch(e){console.error('saveOwnedSkins failed:',e)}}

// Free boosters earned by leveling up (see computeLevel) — spent immediately in
// the Booster screen regardless of the daily cooldown, one credit per opening.
const FREE_BOOSTERS_KEY='tacticalcards_free_boosters'
function loadFreeBoosters(){try{return Math.max(0,Number(localStorage.getItem(FREE_BOOSTERS_KEY)||0))}catch{return 0}}
function saveFreeBoosters(n){try{localStorage.setItem(FREE_BOOSTERS_KEY,String(n))}catch{}}
const LEVEL_UP_COIN_REWARD=50

const SOUND_PREF_KEY='tacticalcards_sound_on'
function loadSoundPref(){
  try{const v=localStorage.getItem(SOUND_PREF_KEY);return v===null?true:v==='1'}catch{return true}
}
function saveSoundPref(on){
  try{localStorage.setItem(SOUND_PREF_KEY,on?'1':'0')}catch{}
}

const MUSIC_VOLUME_PREF_KEY='tacticalcards_music_volume'
function loadMusicVolumePref(){
  try{const v=parseFloat(localStorage.getItem(MUSIC_VOLUME_PREF_KEY));return Number.isFinite(v)?Math.min(1,Math.max(0,v)):0.5}catch{return 0.5}
}
function saveMusicVolumePref(v){
  try{localStorage.setItem(MUSIC_VOLUME_PREF_KEY,String(v))}catch{}
}

const SFX_VOLUME_PREF_KEY='tacticalcards_sfx_volume'
function loadSfxVolumePref(){
  try{const v=parseFloat(localStorage.getItem(SFX_VOLUME_PREF_KEY));return Number.isFinite(v)?Math.min(1,Math.max(0,v)):0.5}catch{return 0.5}
}
function saveSfxVolumePref(v){
  try{localStorage.setItem(SFX_VOLUME_PREF_KEY,String(v))}catch{}
}

const TUTORIAL_SEEN_KEY='tacticalcards_tutorial_seen'
function loadTutorialSeen(){try{return localStorage.getItem(TUTORIAL_SEEN_KEY)==='1'}catch{return false}}
function saveTutorialSeen(){try{localStorage.setItem(TUTORIAL_SEEN_KEY,'1')}catch{}}
const DECK_TUTORIAL_SEEN_KEY='tacticalcards_deck_tutorial_seen'
function loadDeckTutorialSeen(){try{return localStorage.getItem(DECK_TUTORIAL_SEEN_KEY)==='1'}catch{return false}}
function saveDeckTutorialSeen(){try{localStorage.setItem(DECK_TUTORIAL_SEEN_KEY,'1')}catch{}}
const DEFAULT_CARD_IMAGE='/images/card/gnome.jpg'
function customCardPts(card){
  return FACE_KEYS.reduce((s,k)=>s+(card.values[k]||0),0)
}
function deckTotalPts(deck){
  return (deck?.cards||[]).reduce((s,c)=>s+customCardPts(c),0)
}
function isDeckValid(deck){
  if(!deck||!deck.cards||deck.cards.length===0)return false
  if(deck.cards.length>DECK_MAX_CARDS)return false
  // Booster-sourced cards (c.rarity set) are exempt from the per-card cap — that's
  // the whole point of a rare pull. The deck total cap still keeps things balanced.
  // Legacy free-form custom cards (no rarity, no isCustomSlot — predate the
  // single-capped-slot reintroduction below) keep the older, looser cap.
  if(deck.cards.some(c=>!c.rarity&&!c.isCustomSlot&&customCardPts(c)>CARD_MAX_POINTS))return false
  const customSlotCards=deck.cards.filter(c=>c.isCustomSlot)
  if(customSlotCards.length>1)return false
  if(customSlotCards.some(c=>customCardPts(c)>CUSTOM_SLOT_MAX_POINTS))return false
  if(deckTotalPts(deck)>DECK_MAX_POINTS)return false
  return true
}
// One player-defined card per deck — values start at 1 on every face (8 pts,
// well under the 30-pt cap) and the skin defaults to the first available
// portrait; isCustomSlot marks it so isDeckValid/CardEditor apply the tighter
// cap instead of the legacy free-form CARD_MAX_POINTS.
function newCustomCard(ownedSkins){
  const values=Object.fromEntries(FACE_KEYS.map(k=>[k,1]))
  return{id:`cc-${Date.now()}-${Math.random().toString(36).slice(2)}`,values,total:8,imageUrl:cardImageGallery(ownedSkins)[0]||DEFAULT_CARD_IMAGE,isCustomSlot:true}
}
function invertValues180(v){
  return {top:v.bottom,bottom:v.top,left:v.right,right:v.left,topLeft:v.bottomRight,bottomRight:v.topLeft,topRight:v.bottomLeft,bottomLeft:v.topRight}
}
function deckToHandCards(deck,owner){
  // Cards are designed in the Deck Builder facing "down" (Player 1's orientation).
  // Player 2 sits on the opposite side of the board, so their custom cards are
  // rotated 180° here to keep the designed front-facing values pointed at the enemy.
  return deck.cards.map((c,i)=>{
    const values=owner===2?invertValues180(c.values):{...c.values}
    return{
      id:`${owner}-${i}-${Date.now()}-${Math.random().toString(36).slice(2)}`,
      owner, total:customCardPts(c), values, baseValues:{...values}, imageUrl:c.imageUrl||null,
    }
  })
}

// ═══════════════════════════════════════════════════════════════════════════════
//  CARD COLLECTION & BOOSTER PACKS
// ═══════════════════════════════════════════════════════════════════════════════
const COLLECTION_KEY='tacticalcards_collection'
const LAST_BOOSTER_KEY='tacticalcards_last_booster'
const BOOSTER_COOLDOWN_MS=24*60*60*1000

function loadCollection(){
  try{return (JSON.parse(localStorage.getItem(COLLECTION_KEY)||'[]')).map(migrateItemImages)}catch{return[]}
}
function saveCollection(cards){
  try{localStorage.setItem(COLLECTION_KEY,JSON.stringify(cards))}catch{}
}

// Tombstones — ids of sold/deleted decks or collection cards. Only ever grows
// (a plain array union is always a safe merge), and lets mergeById tell "deleted
// elsewhere" apart from "not seen by this device yet".
const DELETED_COLLECTION_KEY='tacticalcards_deleted_collection_ids'
const DELETED_DECKS_KEY='tacticalcards_deleted_deck_ids'
function loadDeletedIds(key){try{return JSON.parse(localStorage.getItem(key)||'[]')}catch{return[]}}
function saveDeletedIds(key,ids){try{localStorage.setItem(key,JSON.stringify(ids))}catch(e){console.error('saveDeletedIds failed:',e)}}
function loadLastBoosterAt(){
  try{return Number(localStorage.getItem(LAST_BOOSTER_KEY)||0)}catch{return 0}
}
function saveLastBoosterAt(ts){
  try{localStorage.setItem(LAST_BOOSTER_KEY,String(ts))}catch{}
}
function msUntilNextBooster(lastAt){
  return Math.max(0,BOOSTER_COOLDOWN_MS-(Date.now()-(lastAt||0)))
}
// Clears the locally-cached copy of account-bound game data after a deletion —
// otherwise a future login/merge (mergeById in App) would read this device's
// stale local copy and silently resurrect decks/coins the user just deleted.
// Device-only preferences (sound, music volume, tutorial-seen) are left alone.
function clearLocalAccountData(){
  [DECKS_KEY,COINS_KEY,COINS_UPDATED_KEY,OWNED_SKINS_KEY,COLLECTION_KEY,LAST_BOOSTER_KEY,DELETED_COLLECTION_KEY,DELETED_DECKS_KEY]
    .forEach(k=>{try{localStorage.removeItem(k)}catch{}})
}
function boosterCardRarity(total){
  if(total>60)return 'legendary'
  if(total>50)return 'ultra'
  if(total>40)return 'rare'
  if(total>=25)return 'uncommon'
  return 'common'
}
function genBoosterCardTotal(){
  const roll=Math.random()
  // Breaks the normal 40-pt cap, <1% chance — lands as rare/ultra/legendary
  // depending on where in 41-64 it falls (see boosterCardRarity)
  if(roll<0.007)return rnd(41,64)
  if(roll<0.10)return rnd(33,40)   // uncommon (33-40)
  if(roll<0.35)return rnd(25,32)   // uncommon (25-32)
  return rnd(8,24)                 // common
}
function genBoosterCard(ownedSkins){
  const total=genBoosterCardTotal()
  const values=genValues(total)
  const rarity=boosterCardRarity(total)
  const imageUrl=pickCardImage(total,ownedSkins)
  return{id:`bc-${Date.now()}-${Math.random().toString(36).slice(2)}`,values,imageUrl,rarity,total,obtainedAt:Date.now()}
}
function openBoosterPack(ownedSkins){
  return Array.from({length:5},()=>genBoosterCard(ownedSkins))
}
const ALCHEMY_COST=30
const ALCHEMY_RARITY_LABEL={common:'commune(s)',uncommon:'peu commune(s)',rare:'rare(s)'}
const ALCHEMY_RARITY_ORDER=['common','uncommon','rare','ultra','legendary']
const ALCHEMY_RARITY_MIN_TOTAL={common:8,uncommon:25,rare:41,ultra:51,legendary:61}
const ALCHEMY_RARITY_MAX_TOTAL={common:24,uncommon:40,rare:50,ultra:60,legendary:64}
// Fixed recipes: improve one existing card of the target rarity by feeding it
// lower-tier fuel cards alongside it. Success chance is dynamic (see
// alchemySuccessChance below) rather than a flat number — it scales with how
// strong the fuel cards are, from `min` (weakest possible fuel) up to `max`
// (strongest possible fuel), and deliberately never reaches 100% even then.
const ALCHEMY_RECIPES={
  uncommon:{label:'peu commune',requires:{common:2,uncommon:1}},
  rare:{label:'rare',requires:{common:2,uncommon:2,rare:1}},
}
const ALCHEMY_SUCCESS_RANGE={uncommon:{min:0.55,max:0.90},rare:{min:0.40,max:0.90}}
// Success chance depends only on the "fuel" cards — every selected card whose
// rarity isn't the recipe's own target rarity (so for the "uncommon" recipe,
// the 2 commons; for "rare", the 2 commons + 2 uncommons). Each fuel card's
// strength is normalized to 0-1 within its own rarity bracket, then averaged
// across all fuel cards and mapped onto the recipe's [min,max] range — the
// card actually being upgraded never factors in, only what's spent alongside it.
// Returns null when no fuel card is selected yet (nothing meaningful to show).
function alchemySuccessChance(recipeKey,cards){
  const range=ALCHEMY_SUCCESS_RANGE[recipeKey];if(!range)return null
  const fuel=cards.filter(c=>c.rarity!==recipeKey)
  if(fuel.length===0)return null
  const avgRatio=fuel.reduce((sum,c)=>{
    const min=ALCHEMY_RARITY_MIN_TOTAL[c.rarity]??0,max=ALCHEMY_RARITY_MAX_TOTAL[c.rarity]??min
    return sum+Math.min(1,Math.max(0,max>min?(c.total-min)/(max-min):1))
  },0)/fuel.length
  return range.min+(range.max-range.min)*avgRatio
}
// Improves one card by a small margin (+1 to +3 points) over the toughest
// ingredient — deliberately modest, so a big value jump stays rare rather
// than the norm. That alone keeps the result in the same rarity almost
// always, UNLESS the ingredient was already near the very top of its bracket
// (so even the small bump spills into the next tier — unavoidable, not
// gated). Otherwise, only a 1% roll bumps it into the next tier up, landing
// just inside that bracket rather than near the cap.
function runAlchemy(recipeKey,cards,ownedSkins){
  const chance=alchemySuccessChance(recipeKey,cards)??ALCHEMY_SUCCESS_RANGE[recipeKey].min
  if(Math.random()>=chance)return{failed:true}
  const maxTotal=Math.max(...cards.map(c=>c.total))
  const maxRarity=boosterCardRarity(maxTotal)
  let total=maxTotal+rnd(1,3)
  let jackpot=false
  if(boosterCardRarity(total)===maxRarity&&Math.random()<0.01){
    const nextRarity=ALCHEMY_RARITY_ORDER[ALCHEMY_RARITY_ORDER.indexOf(maxRarity)+1]
    if(nextRarity){
      const nextMin=ALCHEMY_RARITY_MIN_TOTAL[nextRarity]
      total=Math.min(64,rnd(nextMin,Math.min(64,nextMin+4)))
      jackpot=true
    }
  }
  const values=genValues(total)
  const rarity=boosterCardRarity(total)
  const imageUrl=pickCardImage(total,ownedSkins)
  return{failed:false,jackpot,card:{id:`al-${Date.now()}-${Math.random().toString(36).slice(2)}`,values,imageUrl,rarity,total,obtainedAt:Date.now()}}
}
const BOOSTER_COIN_MIN=10, BOOSTER_COIN_MAX=25
const SELL_VALUE={common:5,uncommon:12,rare:30,ultra:60,legendary:100}
const ONLINE_WIN_COIN_REWARD=20
// Lower than the online reward — an AI match can be replayed instantly with no
// real cost or wait, unlike finding an online opponent, so it stays a smaller trickle.
const AI_WIN_COIN_REWARD=8
const BOOSTER_PURCHASE_PRICE=300

// ═══════════════════════════════════════════════════════════════════════════════
//  POWER DECK
// ═══════════════════════════════════════════════════════════════════════════════
const POWER_INFO = {
  buff:   {name:'Amplification',desc:'+1 à toutes les valeurs d\'une carte alliée',       icon:'⬆',border:'border-emerald-500',bg:'from-emerald-950 to-emerald-800',glow:'shadow-[0_0_10px_rgba(16,185,129,0.35)]'},
  recall: {name:'Rappel',       desc:'Retourner une carte alliée en main',                icon:'↩',border:'border-sky-500',    bg:'from-sky-950 to-sky-800',        glow:'shadow-[0_0_10px_rgba(14,165,233,0.35)]'},
  switch: {name:'Rotation',     desc:'Permuter les valeurs (rotation 90°)',               icon:'⟳',border:'border-amber-400',  bg:'from-amber-950 to-amber-800',    glow:'shadow-[0_0_10px_rgba(245,158,11,0.35)]'},
  block:  {name:'Barrage',      desc:'Bloquer définitivement un emplacement vide',        icon:'⊘',border:'border-rose-500',   bg:'from-rose-950 to-rose-900',      glow:'shadow-[0_0_10px_rgba(239,68,68,0.35)]'},
  push:   {name:'Déplacement',  desc:'Pousser une carte adverse vers une case adjacente vide', icon:'↔',border:'border-fuchsia-500', bg:'from-fuchsia-950 to-fuchsia-800', glow:'shadow-[0_0_10px_rgba(217,70,239,0.35)]'},
}

// ═══════════════════════════════════════════════════════════════════════════════
//  ADVENTURE MODE — elemental cards/cells
// ═══════════════════════════════════════════════════════════════════════════════
// Mode Aventure only: every card gets a random element and a card can only be
// PLACED (not moved) on a cell whose element matches, or that has none yet.
// Cells start elementless; a player's per-turn element card covers a whole row
// or column with one element, opening it up for matching cards (and closing it
// to mismatched ones) for any FUTURE placement — cards already sitting there
// are never affected retroactively.
const ELEMENTS=['eau','feu','terre','air']
const ELEMENT_INFO={
  eau:  {label:'Eau',   icon:'💧', color:'#38bdf8', ring:'ring-sky-400',    tint:'bg-sky-500/20'},
  feu:  {label:'Feu',   icon:'🔥', color:'#f97316', ring:'ring-orange-500', tint:'bg-orange-500/20'},
  terre:{label:'Terre', icon:'🪨', color:'#a16207', ring:'ring-amber-700',  tint:'bg-amber-800/20'},
  air:  {label:'Air',   icon:'🌬️', color:'#a3e635', ring:'ring-lime-400',   tint:'bg-lime-400/20'},
}
const randomElement=()=>ELEMENTS[rnd(0,ELEMENTS.length-1)]
// A card can only occupy a cell (via placement OR movement) whose element
// matches its own, or that has none yet — irrelevant outside Aventure mode,
// where cells never carry a cellElements grid at all.
function elementAllows(game,r,c,cardElement){
  const cellEl=game.cellElements?.[r]?.[c]
  return !cellEl||cellEl===cardElement
}
function applyElementAction(game,axis,index){
  if(!game.elementCard)return game
  const cellElements=game.cellElements.map(row=>[...row])
  if(axis==='row')for(let c=0;c<5;c++)cellElements[index][c]=game.elementCard
  else for(let r=0;r<5;r++)cellElements[r][index]=game.elementCard
  return{...game,cellElements,elementCard:null}
}
const TERRAIN = [
  {gradient:'linear-gradient(135deg,#0d2b1a,#1a4a2f,#0f3520)', imageUrl:null, label:'Forêt'},
  {gradient:'linear-gradient(135deg,#2a2824,#433d36,#2d2820)', imageUrl:null, label:'Roche'},
  {gradient:'linear-gradient(135deg,#0d1f3a,#143060,#0a1828)', imageUrl:null, label:'Eau'},
  {gradient:'linear-gradient(135deg,#3a2a10,#5a4218,#3d2c12)', imageUrl:null, label:'Terre'},
  {gradient:'linear-gradient(135deg,#3a0d0d,#5c1810,#3d0e0a)', imageUrl:null, label:'Lave'},
]
function genBoardTiles(){
  return Array(5).fill(null).map(()=>Array(5).fill(null).map(()=>Math.floor(Math.random()*TERRAIN.length)))
}
function rotateValues(v) {
  return {top:v.left,right:v.top,bottom:v.right,left:v.bottom,topLeft:v.bottomLeft,topRight:v.topLeft,bottomRight:v.topRight,bottomLeft:v.bottomRight}
}
// pushSource ({r,c} of the enemy card already picked) is only relevant for
// 'push', which needs two clicks (pick the enemy card, then an adjacent empty
// cell to shove it into) — every other power still resolves in one.
function isValidPowerTarget(game,type,player,r,c,pushSource) {
  if(isCellBlocked(game,r,c)) return false
  const cell=game.board[r][c]
  if(type==='push'){
    if(!pushSource)return !!(cell&&cell.owner!==player)
    if(cell)return false
    const dr=Math.abs(r-pushSource.r),dc=Math.abs(c-pushSource.c)
    return dr<=1&&dc<=1&&(dr+dc)>0
  }
  switch(type){case 'buff':return !!(cell?.owner===player);case 'recall':return !!(cell?.owner===player);case 'switch':return !!cell;case 'block':return !cell;default:return false}
}
function applyPowerAction(game,type,r,c,tr,tc) {
  const cp=game.currentPlayer; const nb=game.board.map(row=>[...row])
  const hand=game.powerCardHand[cp]||[]
  if(!hand.includes(type))return game
  const removeCard = g => { const h=[...(g.powerCardHand[cp]||[])]; const i=h.indexOf(type); if(i>=0)h.splice(i,1); return {...g,powerCardHand:{...g.powerCardHand,[cp]:h}} }
  if(type==='buff'){const card=nb[r][c];if(!card||card.owner!==cp)return game;nb[r][c]={...card,values:Object.fromEntries(Object.entries(card.values).map(([k,v])=>[k,Math.min(9,v+1)]))};return removeCard({...game,board:nb})}
  if(type==='recall'){const card=nb[r][c];if(!card||card.owner!==cp)return game;nb[r][c]=null;return removeCard({...game,board:nb,players:{...game.players,[cp]:{...game.players[cp],hand:[...game.players[cp].hand,card]}}})}
  if(type==='switch'){const card=nb[r][c];if(!card)return game;nb[r][c]={...card,values:rotateValues(card.values)};return removeCard({...game,board:nb})}
  if(type==='block'){if(nb[r][c])return game;return removeCard({...game,blockedCells:[...(game.blockedCells||[]),[r,c]]})}
  if(type==='push'){
    const card=nb[r][c]
    if(!card||card.owner===cp)return game
    if(tr==null||tc==null||nb[tr][tc]||isCellBlocked(game,tr,tc))return game
    const dr=Math.abs(tr-r),dc=Math.abs(tc-c)
    if(!(dr<=1&&dc<=1&&(dr+dc)>0))return game
    nb[tr][tc]=card;nb[r][c]=null
    return removeCard({...game,board:nb})
  }
  return game
}

// ═══════════════════════════════════════════════════════════════════════════════
//  GAME STATE
// ═══════════════════════════════════════════════════════════════════════════════
// When the opponent brings a real (non-random) deck, size our fallback random
// deck to match its card count exactly or with one extra card — not the
// generic 6-10 spread — so fewer, larger cards concentrate the same
// DECK_MAX_POINTS budget the same way a deck built from booster/alchemy pulls
// does, and a small, powerful opponent deck doesn't automatically get to fight
// many much-weaker cards instead of a comparably powerful few. Never drops
// below 5 cards regardless of how small the opponent's deck is: genValues
// can't safely fit a card's total onto 8 faces capped at 9 each (72 max) once
// the per-card share climbs much past that — spreading 200 points over fewer
// than 5 cards starts demanding face values past what a card can actually hold.
function adaptiveDeckCount(oppDeck){
  const lo=Math.max(5,oppDeck.cards.length)
  return rnd(lo,Math.min(DECK_MAX_CARDS,lo+1))
}
function newGame(p1Deck,p2Deck,ownedSkins,adventureMode,aiPersonality) {
  const p1Valid=isDeckValid(p1Deck),p2Valid=isDeckValid(p2Deck)
  const hand1=p1Valid?deckToHandCards(p1Deck,1):genDeck(1,ownedSkins,p2Valid?adaptiveDeckCount(p2Deck):undefined)
  const hand2=p2Valid?deckToHandCards(p2Deck,2):genDeck(2,ownedSkins,p1Valid?adaptiveDeckCount(p1Deck):undefined)
  // Elements are assigned only for this match, on top of whatever deck was
  // chosen — the Deck Builder/collection cards themselves never carry one, so
  // this mode doesn't touch anything outside its own matches.
  return {
    board:Array(5).fill(null).map(()=>Array(5).fill(null)),
    players:{
      1:{hand:adventureMode?hand1.map(c=>({...c,element:randomElement()})):hand1},
      2:{hand:adventureMode?hand2.map(c=>({...c,element:randomElement()})):hand2},
    },
    currentPlayer:1, actionsLeft:{...FRESH_ACTIONS},
    winner:null, turn:1,
    powerCardHand:{1:['block','block','switch','push'],2:['block','block','switch','push']}, blockedCells:[], boardTiles:genBoardTiles(),
    adventureMode:!!adventureMode,
    cellElements:adventureMode?Array(5).fill(null).map(()=>Array(5).fill(null)):null,
    elementCard:adventureMode?randomElement():null,
    // Chess-style per-player clock — clock[p] is P p's remaining whole seconds
    // as of the start of the CURRENT turn; turnStartedAt is when that turn
    // began, so the live remaining time for whoever's turn it is is
    // clock[currentPlayer] minus elapsed-since-turnStartedAt (see advanceClock).
    clock:{1:TURN_TIME_SECONDS,2:TURN_TIME_SECONDS}, turnStartedAt:Date.now(),
    // Only ever set on Player 2 when this match is the disguised AI fallback
    // from online matchmaking (see handleAIFallbackStart) — null means the
    // default balanced heuristics (see getSituation's aggression multiplier).
    aiPersonality:aiPersonality||null,
  }
}
const cardPts  = c => Object.values(c.values).reduce((a,b)=>a+b,0)
const cardTier = c => c.total<=20?'weak':c.total<=28?'medium':'strong'
function playerPts(game,p){let pts=game.players[p].hand?.reduce((a,c)=>a+cardPts(c),0);for(const row of game.board)for(const cell of row)if(cell?.owner===p)pts+=cardPts(cell);return pts}
function cardCount(game,p){let n=game.players[p].hand?.length;for(const row of game.board)for(const cell of row)if(cell?.owner===p)n++;return n}
// A card can't immediately move straight back to the cell it just came from —
// otherwise a move is a free no-op that either player (or the AI) could repeat
// forever to stall. `prevPos` only remembers the single most recent origin
// (overwritten on every move) and is cleared for a player's whole board at the
// end of their turn (see clearPrevPos), so this only blocks undoing the very
// last step, not a genuine return to an old position turns later.
function isBannedBacktrack(card,tr,tc){
  return !!card.prevPos&&card.prevPos.r===tr&&card.prevPos.c===tc
}
function clearPrevPos(board,player){
  return board.map(row=>row.map(cell=>(cell&&cell.owner===player&&cell.prevPos)?{...cell,prevPos:null}:cell))
}
// Chess-clock time bank per player, in seconds — a player's clock only ticks
// down during their own turn (see GameScreen's countdown effect) and pauses
// the instant they end it.
const TURN_TIME_SECONDS=90
// Called with the game state as it stood BEFORE the current player's turn
// ends (still g.currentPlayer===the player who just acted) — banks however
// much of their turn they actually used against their stored clock, then
// resets the turn clock reference point for whoever goes next.
function advanceClock(g){
  const cp=g.currentPlayer
  const prevRemaining=g.clock?.[cp]??TURN_TIME_SECONDS
  const elapsed=Math.floor((Date.now()-(g.turnStartedAt||Date.now()))/1000)
  return{
    clock:{...(g.clock||{1:TURN_TIME_SECONDS,2:TURN_TIME_SECONDS}),[cp]:Math.max(0,prevRemaining-elapsed)},
    turnStartedAt:Date.now(),
  }
}
const fmtClock=s=>`${Math.floor(s/60)}:${String(s%60).padStart(2,'0')}`
function checkWin(game){
  const p1Empty=cardCount(game,1)===0, p2Empty=cardCount(game,2)===0
  // An attack that kills both the attacker and defender can empty both sides at once
  // (each had exactly one card left, and both died in the exchange) — a draw, not a win.
  if(p1Empty&&p2Empty)return 'draw'
  if(p1Empty)return 2
  if(p2Empty)return 1
  return null
}

// ═══════════════════════════════════════════════════════════════════════════════
//  COMBAT
// ═══════════════════════════════════════════════════════════════════════════════
function getContactKeys(ar,ac,dr,dc){
  if(dr===ar&&dc===ac+1)return[['topRight','right','bottomRight'],['topLeft','left','bottomLeft']]
  if(dr===ar&&dc===ac-1)return[['topLeft','left','bottomLeft'],['topRight','right','bottomRight']]
  if(dr===ar+1&&dc===ac)return[['bottomLeft','bottom','bottomRight'],['topLeft','top','topRight']]
  if(dr===ar-1&&dc===ac)return[['topLeft','top','topRight'],['bottomLeft','bottom','bottomRight']]
  return[[],[]]
}
function doAttack(board,ar,ac,dr,dc){
  const a={...board[ar][ac],values:{...board[ar][ac].values}},d={...board[dr][dc],values:{...board[dr][dc].values}}
  const [ak,dk]=getContactKeys(ar,ac,dr,dc)
  ak.forEach(k=>a.values[k]-=1);dk.forEach(k=>d.values[k]-=1)
  const aDead=Object.values(a.values).some(v=>v<0),dDead=Object.values(d.values).some(v=>v<0)
  const nb=board.map(row=>[...row]);nb[ar][ac]=aDead?null:a;nb[dr][dc]=dDead?null:d
  return{newBoard:nb,aDead,dDead}
}

// ═══════════════════════════════════════════════════════════════════════════════
//  SOUND
// ═══════════════════════════════════════════════════════════════════════════════
let _ctx=null
const getCtx=()=>_ctx||(_ctx=new(window.AudioContext||window.webkitAudioContext)())
let _sfxVolume=loadSfxVolumePref()
function setSfxVolume(v){_sfxVolume=Math.min(1,Math.max(0,v));saveSfxVolumePref(_sfxVolume)}
// Placement/movement/combat sounds are real recorded files (public/sounds),
// decoded once into an in-memory AudioBuffer and played through the same
// WebAudio graph as the procedural sounds below — unlike `new Audio(file)`,
// this has zero per-play network/decode latency once the buffer is cached
// (see preloadSfxBuffer, called at boot) and supports any number of
// overlapping plays (e.g. an AI move immediately followed by an attack)
// without cutting each other off or depending on browser audio-element quirks.
const SFX_FILES={
  'place-weak':'/sounds/placed.wav','place-medium':'/sounds/placed.wav','place-strong':'/sounds/placed.wav',
  move:'/sounds/walk.wav', attack:'/sounds/fight.wav', destroy:'/sounds/explosion.wav',
  power:'/sounds/barricade.wav', coin:'/sounds/coins.wav',
}
const _sfxBufferCache={}
function preloadSfxBuffer(file){
  if(_sfxBufferCache[file])return _sfxBufferCache[file]
  const p=fetch(file).then(r=>r.arrayBuffer()).then(buf=>getCtx().decodeAudioData(buf)).catch(()=>null)
  _sfxBufferCache[file]=p
  return p
}
function playSfxBuffer(file,vol){
  preloadSfxBuffer(file).then(buffer=>{
    if(!buffer)return
    const c=getCtx(),src=c.createBufferSource(),g=c.createGain()
    src.buffer=buffer
    src.connect(g);g.connect(c.destination)
    g.gain.value=vol
    src.start(0)
  })
}
function snd(type,enabled){
  if(!enabled||!type||_sfxVolume<=0)return
  const file=SFX_FILES[type]
  if(file){
    playSfxBuffer(file,_sfxVolume)
    return
  }
  try{
    const c=getCtx(),t=c.currentTime
    const tone=(freq,wt,dur,vol=0.25)=>{const o=c.createOscillator(),g=c.createGain();o.type=wt;o.connect(g);g.connect(c.destination);o.frequency.setValueAtTime(freq,t);g.gain.setValueAtTime(vol*_sfxVolume,t);g.gain.exponentialRampToValueAtTime(0.001,t+dur);o.start(t);o.stop(t+dur);return o}
    // A plain, neutral notification tone — a single clean note, no fanfare.
    if(type==='turn'){tone(523.25,'sine',0.3,0.24)}
  }catch(e){}
}
// Native-only tactile feedback alongside the existing sfx cue — mirrors
// whatever board action already triggered snd(sfx,...), for both the human
// player's own actions and the AI's, same as sound already does for both.
function haptic(sfx){
  if(!Capacitor.isNativePlatform()||!sfx)return
  const style=sfx==='destroy'?ImpactStyle.Heavy:sfx==='attack'?ImpactStyle.Medium:ImpactStyle.Light
  Haptics.impact({style}).catch(()=>{})
}

// ═══════════════════════════════════════════════════════════════════════════════
//  MUSIC — procedural ambient loop (A natural minor, arpeggiated)
// ═══════════════════════════════════════════════════════════════════════════════
let _audio = null
let _gameTrackIdx = 0
let _currentMode = null
let _musicVolume = loadMusicVolumePref()
// Tracks native foreground/background state (see the appStateChange listener
// below) — read by the local-notification effect so it never schedules a
// banner while backgrounded, where FCM's own automatic system notification
// already covers delivery (scheduling one too would double it up).
let _appIsActive = true
function setMusicVolume(v) {
  _musicVolume = Math.min(1, Math.max(0, v))
  saveMusicVolumePref(_musicVolume)
  if (_audio) _audio.volume = _musicVolume
}
const GAME_TRACKS = ['/musiques/music1.mp3', '/musiques/music2.mp3', '/musiques/music3.mp3', '/musiques/music4.mp3', '/musiques/music5.mp3', '/musiques/music6.mp3', '/musiques/music7.mp3']

// Random pick that avoids repeating the track that just ended
function _randomTrackIdx(excludeIdx) {
  if (GAME_TRACKS.length <= 1) return 0
  let i
  do { i = Math.floor(Math.random() * GAME_TRACKS.length) } while (i === excludeIdx)
  return i
}

// Browsers block audio-with-sound until a genuine user gesture, and every
// music mode (menu/game/outcome) can hit that block — not just the menu, as
// before, which meant a blocked game-track play() had no retry and left a
// match silent for good. This is one shared, single-registration gesture
// wait (previously the menu mode re-attached 4 fresh document listeners on
// every single startMusic call, stacking up harmlessly but doing nothing for
// the other two modes) — a play() rejection re-arms it, chained on real
// gesture events only, so it can't spin in a tight loop.
let _gestureWaiters = []
function _armGestureRetry(fn) {
  _gestureWaiters.push(fn)
  if (_gestureWaiters.length > 1) return // listener already attached
  const events = ['pointerdown', 'click', 'touchend', 'keydown']
  const onGesture = () => {
    events.forEach(ev => document.removeEventListener(ev, onGesture))
    const waiters = _gestureWaiters
    _gestureWaiters = []
    waiters.forEach(w => w())
  }
  events.forEach(ev => document.addEventListener(ev, onGesture, { once: true }))
}
function _playWithRetry(audio) {
  audio.play().catch(() => { _armGestureRetry(() => { if (audio === _audio) _playWithRetry(audio) }) })
}

function _playNextGameTrack() {
  if (!_audio) return
  _audio.src = GAME_TRACKS[_gameTrackIdx]
  _playWithRetry(_audio)
}

function startMusic(enabled, isMenu = false, outcome = null) {
  if (!enabled) { stopMusic(); return }
  const mode = outcome ? `outcome:${outcome}` : (isMenu ? 'menu' : 'game')
  if (_currentMode === mode && _audio && !_audio.paused) return
  stopMusic()
  _currentMode = mode
  _audio = new Audio()
  _audio.volume = _musicVolume
  if (outcome) {
    // One-shot victory/defeat stinger — doesn't loop, doesn't fall back to game tracks
    _audio.src = outcome === 'victory' ? '/musiques/victory.mp3' : '/musiques/defeat.mp3'
    _audio.loop = false
    _playWithRetry(_audio)
  } else if (isMenu) {
    _audio.src = '/musiques/menu.mp3'
    _audio.loop = false
    // menu2.mp3 only kicks in after menu.mp3's own first playthrough finishes,
    // then loops on its own — menu.mp3 stays the track heard on every fresh
    // app open, menu2 the one that takes over for however long the player
    // lingers on the menu after that.
    _audio.addEventListener('ended', () => {
      if (_audio && _currentMode === 'menu') {
        _audio.loop = true
        _audio.src = '/musiques/menu2.mp3'
        _playWithRetry(_audio)
      }
    })
    _playWithRetry(_audio)
  } else {
    _gameTrackIdx = _randomTrackIdx(-1)
    _audio.addEventListener('ended', () => {
      _gameTrackIdx = _randomTrackIdx(_gameTrackIdx)
      _playNextGameTrack()
    })
    _playNextGameTrack()
  }
}

function stopMusic() {
  if (!_audio) return
  _audio.pause()
  _audio.src = ''
  _audio = null
  _currentMode = null
}

// Backgrounding the app (native appStateChange / web visibilitychange) pauses
// in place rather than going through stopMusic()+startMusic(), which would
// lose the current track and playback position for no reason — this is a
// temporary interruption, not a mode change.
function pauseMusicForBackground() {
  if (_audio && !_audio.paused) _audio.pause()
}
function resumeMusicFromBackground() {
  if (_audio && _audio.paused) _playWithRetry(_audio)
}
// The shared SFX AudioContext has no explicit suspend/resume anywhere else —
// some native WebViews leave it in a stuck 'suspended' state after a
// background/foreground cycle otherwise, silently swallowing snd() calls.
function suspendAudioCtx() { if (_ctx && _ctx.state === 'running') _ctx.suspend().catch(() => {}) }
function resumeAudioCtx() { if (_ctx && _ctx.state === 'suspended') _ctx.resume().catch(() => {}) }

// ═══════════════════════════════════════════════════════════════════════════════
//  DRAG GHOST — larger card preview while dragging
// ═══════════════════════════════════════════════════════════════════════════════
const GHOST_BORDER = {1:{weak:'#1e40af',medium:'#3b82f6',strong:'#67e8f9'},2:{weak:'#7f1d1d',medium:'#ef4444',strong:'#fb923c'}}
const GHOST_BG     = {1:{weak:'#0f172a',medium:'#1e3a5f',strong:'#0a3344'},2:{weak:'#1c0404',medium:'#450a0a',strong:'#431407'}}
const GHOST_BG2    = {1:{weak:'#1e293b',medium:'#1d4ed8',strong:'#0e7490'},2:{weak:'#3b0a0a',medium:'#991b1b',strong:'#9a3412'}}

function createDragGhost(card,flip=false) {
  // Must mirror CardFace's own flip handling — the ghost is a completely
  // separate DOM tree (not a clone), so without this it showed the card's
  // raw, un-rotated values while the hand/board display (and the card once
  // dropped) show them rotated 180° for the "you're always at the bottom"
  // seat, making the dragged values look wrong relative to everything else.
  const dispValues=flip?invertValues180(card.values):card.values
  const dispBase=flip?invertValues180(card.baseValues||card.values):card.baseValues
  const tier=cardTier(card),p1=card.owner===1
  const bdr=GHOST_BORDER[card.owner][tier]
  const bg1=GHOST_BG[card.owner][tier],bg2=GHOST_BG2[card.owner][tier]
  const centerSym=tier==='strong'?'✦':tier==='medium'?'◆':'·'
  const centerColor=p1?'rgba(96,165,250,0.5)':'rgba(248,113,113,0.5)'
  const playerOverlay=p1?'rgba(30,58,138,0.45)':'rgba(127,29,29,0.45)'

  const ghost=document.createElement('div')
  ghost.style.cssText=`position:fixed;top:-9999px;left:0;width:170px;height:170px;border:3px solid ${bdr};border-radius:18px;background:linear-gradient(135deg,${bg1},${bg2});display:grid;grid-template-columns:repeat(3,1fr);grid-template-rows:repeat(3,1fr);padding:5px;box-sizing:border-box;font-family:system-ui,sans-serif;box-shadow:0 12px 40px rgba(0,0,0,0.85),0 0 24px ${bdr}55;pointer-events:none;overflow:hidden;`

  // Background image layer — a parallax skin (see PARALLAX_SKINS) has no real
  // file at card.imageUrl itself, just its two composited layers, so a plain
  // <img src=card.imageUrl> here 404s and the ghost shows no artwork at all.
  if(card.imageUrl){
    const file=card.imageUrl.split('/').pop()
    const layers=PARALLAX_SKINS[file]
    const srcs=layers?[`/images/card/${layers.bg}`,`/images/card/${layers.fg}`]:[card.imageUrl]
    srcs.forEach(src=>{
      const img=document.createElement('img')
      img.src=src
      img.style.cssText='position:absolute;inset:0;width:100%;height:100%;object-fit:cover;z-index:0;border-radius:15px;'
      ghost.appendChild(img)
    })
    const ov=document.createElement('div')
    ov.style.cssText=`position:absolute;inset:0;background:linear-gradient(to top,${playerOverlay},transparent 60%);z-index:1;border-radius:15px;`
    ghost.appendChild(ov)
  }

  const keys=['topLeft','top','topRight','left',null,'right','bottomLeft','bottom','bottomRight']
  for(const key of keys){
    const cell=document.createElement('div')
    cell.style.cssText='display:flex;align-items:center;justify-content:center;position:relative;z-index:2;'
    if(key){
      const isDmg=dispValues[key]<(dispBase?.[key]??dispValues[key])
      const span=document.createElement('span')
      const valBg=card.imageUrl?'background:rgba(0,0,0,0.65);border-radius:5px;padding:2px 4px;':'';
      span.style.cssText=`font-size:28px;font-weight:900;color:${isDmg?'#fca5a5':'#f8fafc'};text-shadow:0 1px 6px rgba(0,0,0,0.8);${valBg}`
      span.textContent=String(dispValues[key])
      cell.appendChild(span)
    }else{
      const span=document.createElement('span')
      span.style.cssText=`font-size:18px;color:${centerColor};`
      span.textContent=centerSym
      cell.appendChild(span)
    }
    ghost.appendChild(cell)
  }
  document.body.appendChild(ghost)
  return ghost
}

// ═══════════════════════════════════════════════════════════════════════════════
//  AI — pure computation functions (Player 2)
// ═══════════════════════════════════════════════════════════════════════════════

// Distinct AI play styles — only ever assigned to the disguised online-matchmaking
// fallback (see handleAIFallbackStart in App), never to the explicit "Solo vs IA"
// menu entry, so that mode's existing tuned/neutral behavior stays unchanged. Each
// personality is just a multiplier on top of getSituation's existing situational
// `aggression` knob — every scoring function already leans on that single number,
// so this is enough to make attacks/flees/power-card usage visibly looser or more
// cautious without duplicating any of the underlying heuristics per-personality.
const AI_PERSONALITIES=[
  {key:'agressif',    label:'Agressif',    mult:1.35},
  {key:'defensif',     label:'Défensif',    mult:0.7},
  {key:'equilibre',    label:'Équilibré',   mult:1},
  {key:'opportuniste', label:'Opportuniste',mult:1.15},
]
// Plausible-looking online handles, standing in for the AI's identity so the
// disguised fallback match reads as a real opponent rather than "L'IA" — see
// handleAIFallbackStart/GameScreen's hand label and GameOverScreen's nameFor.
const AI_FAKE_NAMES=['ShadowWolf','Lyra42','NovaStrike','KaelDrift','VexRunner','MiraFlame','ThornBlade','ZephyrX','AshenKnight','RyuStorm','TaliaFrost','OrinVault','KairoDusk','SableFox','JettFalcon','Quill09']

// Snapshot of the board situation from cp's perspective — also classifies how the
// match is going (`posture`) and turns that into a single `aggression` multiplier
// (>1 when behind, <1 when ahead) that every scoring function below leans on, so
// the AI actually plays differently depending on whether it's winning or losing
// instead of always following the same fixed heuristics.
function getSituation(game,cp){
  const opp=cp===1?2:1
  const myPts=playerPts(game,cp),oppPts=playerPts(game,opp)
  const myCards=cardCount(game,cp),oppCards=cardCount(game,opp)
  // Count allied board cards that could be destroyed by an adjacent enemy next turn
  let cardsInDanger=0
  for(let r=0;r<5;r++)for(let c=0;c<5;c++){
    const card=game.board[r][c];if(!card||card.owner!==cp)continue
    for(const[dr,dc]of[[-1,0],[1,0],[0,-1],[0,1]]){
      const nr=r+dr,nc=c+dc;if(nr<0||nr>=5||nc<0||nc>=5)continue
      if(!game.board[nr][nc]||game.board[nr][nc].owner===cp)continue
      // enemy can attack our card from nr,nc — check which of our faces would take damage
      const[_,ourFaces]=getContactKeys(nr,nc,r,c)
      if(ourFaces.some(k=>card.values[k]<=1)){cardsInDanger++;break}
    }
  }
  const ptDelta=myPts-oppPts,cardDelta=myCards-oppCards
  // Cards on board/hand decide the match (hitting zero is an instant loss), so they
  // dominate the advantage read; points and immediate board threats refine it.
  const advantage=cardDelta*30+ptDelta*0.8-cardsInDanger*12
  const posture=advantage<=-25?'losing':advantage>=25?'winning':'even'
  // Smooth multiplier (not just 3 buckets) so borderline situations don't cause an
  // abrupt behavior flip: ~1.7 when badly behind, ~1.0 when even, ~0.8 when well ahead.
  // Floor raised from 0.6 — even comfortably ahead, the AI should keep pressing
  // rather than turtle, which read as overly passive/hiding in practice.
  const situationalAggression=Math.min(1.7,Math.max(0.8,1-advantage/80))
  // Personality only ever applies to the AI evaluating its OWN position (cp===2)
  // — never to a simulated look-ahead of the human's best reply (see
  // opponentGuaranteedKillAfter/opponentReplySwing, which call this with cp===1
  // for that purpose), so it can't leak into how the AI predicts its opponent.
  const personality=cp===2&&game.aiPersonality?AI_PERSONALITIES.find(p=>p.key===game.aiPersonality):null
  const aggression=personality?Math.min(2.2,Math.max(0.5,situationalAggression*personality.mult)):situationalAggression
  return{myPts,oppPts,ptDelta,myCards,oppCards,cardDelta,cardsInDanger,advantage,posture,aggression}
}

// Returns {dangerScore, killScore} of a potential attack without committing
// Real one-ply look-ahead: after this hypothetical board, does the opponent have
// an actual guaranteed kill available against cp (checked against every one of
// their real pieces, not the flat per-face estimate scoreAttack/scoreMove use
// everywhere else)? Used to catch the specific case those heuristics can't see —
// a face that looks merely "risky" in isolation but is in fact lethal against
// whatever the opponent has standing right next to it.
function opponentGuaranteedKillAfter(game,cp,simulatedBoard){
  const opp=cp===1?2:1
  const simGame={...game,board:simulatedBoard}
  const oppSit=getSituation(simGame,opp)
  return !!findGuaranteedKill(simGame,opp,oppSit)
}

function analyzeAttack(game,ar,ac,dr,dc){
  const[ak,dk]=getContactKeys(ar,ac,dr,dc)
  const atk=game.board[ar][ac],def=game.board[dr][dc]
  const aDies=ak.some(k=>atk.values[k]===0)
  const dDies=dk.some(k=>def.values[k]===0)
  return{aDies,dDies,ak,dk,atk,def}
}

function scoreAttack(game,ar,ac,dr,dc,sit){
  const{aDies,dDies,ak,dk,atk,def}=analyzeAttack(game,ar,ac,dr,dc)
  const aggr=sit?.aggression??1

  // Hard rules — never suicide for nothing. Losing a card is treated as close
  // to worst-case (there's no way to un-lose it), so the "can't afford it"
  // guard now kicks in a card earlier — at 3 remaining, not just 2 — before
  // any mutual-kill trade is even considered.
  if(aDies&&!dDies) return -99999
  if(aDies&&dDies){
    if((sit?.myCards??9)<=3) return -99999           // can't afford card loss right now
    const stillValuable=cardPts(atk)>20               // our card still carries a lot of points
    if(!stillValuable) return 200+def.total*2         // take the kill even though we lose our card
    const gain=def.total-atk.total
    if(gain<10/aggr) return -99999                    // behind: accept a worse trade to try to swing the match
    return gain*3
  }

  let s=0
  if(dDies){
    s+=180+def.total*2
    if(cardTier(def)==='strong')s+=200  // huge bonus: killing a strong card is always worth it
    if((sit?.oppCards??9)<=2)s+=100
  } else {
    // Reward hitting low-value faces — brings them closer to death. Scaled by
    // aggression: chipping away matters more when behind and needs to matter less
    // when a lead just needs protecting.
    dk.forEach(k=>{
      const v=def.values[k]
      if(v===1)s+=95*aggr   // → 0 next attack kills
      else if(v===2)s+=50*aggr
      else if(v===3)s+=20*aggr
      else if(v<=5)s+=7*aggr
    })
    // Finish what's already been started — a card carrying any damage (a face
    // below its original baseValues) is nearer to death than a fresh target
    // that merely looks marginally softer this instant. Without this, a card
    // built from a handful of very high-value faces (a small deck stacked
    // with booster-tier cards, say 4 cards worth 200 points total instead of
    // the usual 6-10) can make the AI's attacks look interchangeable turn to
    // turn — spreading harmless chip damage across several immortal-looking
    // targets instead of grinding down the one it already has a head start on.
    if(def.baseValues&&Object.keys(def.values).some(kk=>def.values[kk]<def.baseValues[kk]))s+=45*aggr
  }
  // Penalise risk to attacker's own faces — divided by aggression so a losing AI
  // (aggr>1) discounts the risk and a winning one (aggr<1) is extra cautious.
  ak.forEach(k=>{
    const v=atk.values[k],w=faceRiskWeight(k)
    if(v===1)s-=45*w/aggr   // face becomes 0 = vulnerable next turn
    else if(v===2)s-=18*w/aggr
    else if(v===3)s-=6*w/aggr
  })
  // Losing-race check, pair by pair (ak[i] and dk[i] are the two faces
  // actually touching at that contact point) — the flat buckets above only
  // look at each face in isolation, so a card built almost entirely from
  // high faces (a small deck concentrating the usual 200-point cap into a
  // handful of booster-tier cards instead of spreading it over 6-10) reads as
  // "no chip reward, no self-risk" and scores near zero: neither clearly good
  // nor bad, so the AI attacks it anyway for lack of a reason not to, taking
  // free mutual damage it can never actually win. If our face is notably
  // weaker than the specific face it's trading against, that's a fight this
  // card loses first if the exchange ever repeats — discourage it directly,
  // scaled by how one-sided the gap is.
  if(!dDies)ak.forEach((k,i)=>{
    const gap=(def.values[dk[i]]??0)-(atk.values[k]??0)
    if(gap>=3)s-=gap*gap*2/aggr
  })
  // One-ply look-ahead on top of the flat estimate above — the attacker survives
  // this exchange (aDies is false by this point), but does it hand the opponent
  // an actual guaranteed kill on their very next turn?
  const{newBoard}=doAttack(game.board,ar,ac,dr,dc)
  if(opponentGuaranteedKillAfter(game,atk.owner,newBoard))s-=260/aggr
  // Small random jitter — self-play testing surfaced matches where neither side
  // ever had a cardinally-adjacent target (only diagonal), so every scoring
  // function kept returning the exact same numbers turn after turn and both
  // sides cycled through the same handful of "safest" repositioning moves
  // forever (some self-play matches ran 600+ turns without resolving). A tiny
  // nudge breaks that determinism without being large enough to flip any
  // genuinely one-sided decision (kills/safety margins are worth hundreds).
  return s+(Math.random()-0.5)*8
}

// Both scoreAttack and scoreMove already look one ply ahead for a single
// thing (does this hand the opponent a guaranteed kill?). This goes one step
// further but only at the top level (depth 0): among the few best-looking
// candidates by the static score, simulate the opponent's own single best
// reply (their best attack AND their best move, whichever hurts us more) and
// prefer whichever candidate leaves us best off afterwards, not just right
// now. depth+1 on the inner calls caps this at exactly one extra ply — the
// opponent's simulated reply is picked by the plain static score, it never
// itself looks ahead — so cost stays bounded (a handful of extra static
// evaluations per real decision) instead of exploding into a full search.
function opponentReplySwing(game,cp,simulatedBoard,depth){
  const opp=cp===1?2:1
  const simGame={...game,board:simulatedBoard}
  const before=getSituation(simGame,cp).advantage
  const oppSit=getSituation(simGame,opp)
  let worst=0
  const oppAtk=findBestAttack(simGame,opp,oppSit,depth+1)
  if(oppAtk){
    const{newBoard}=doAttack(simGame.board,oppAtk.ar,oppAtk.ac,oppAtk.dr,oppAtk.dc)
    worst=Math.min(worst,getSituation({...simGame,board:newBoard},cp).advantage-before)
  }
  const oppMove=findBestMove(simGame,opp,oppSit,depth+1)
  if(oppMove){
    const{fr,fc,tr,tc}=oppMove,card=simGame.board[fr][fc]
    const nb=simGame.board.map(row=>[...row]);nb[tr][tc]={...card,prevPos:{r:fr,c:fc}};nb[fr][fc]=null
    worst=Math.min(worst,getSituation({...simGame,board:nb},cp).advantage-before)
  }
  return worst*0.4  // damped — a secondary refinement on top of the static score, not a replacement for it
}
function findBestAttack(game,cp,sit,depth=0){
  const candidates=[]
  for(let ar=0;ar<5;ar++)for(let ac=0;ac<5;ac++){
    if(!game.board[ar][ac]||game.board[ar][ac].owner!==cp)continue
    for(const[ddr,ddc]of[[-1,0],[1,0],[0,-1],[0,1]]){
      const dr=ar+ddr,dc=ac+ddc
      if(dr<0||dr>=5||dc<0||dc>=5)continue
      if(!game.board[dr][dc]||game.board[dr][dc].owner===cp)continue
      candidates.push({ar,ac,dr,dc,s:scoreAttack(game,ar,ac,dr,dc,sit)})
    }
  }
  const floor=-25*(sit?.aggression??1)  // behind: tolerate riskier attacks; ahead: only the clean ones
  const viable=candidates.filter(c=>c.s>floor)
  if(!viable.length)return null
  viable.sort((a,b)=>b.s-a.s)
  if(depth>0||viable.length===1)return viable[0]
  let best=viable[0],bestNet=-Infinity
  for(const cand of viable.slice(0,5)){
    const{newBoard}=doAttack(game.board,cand.ar,cand.ac,cand.dr,cand.dc)
    const net=cand.s+opponentReplySwing(game,cp,newBoard,depth)
    if(net>bestNet){bestNet=net;best=cand}
  }
  return best
}

// Scans every possible attack directly for one that kills the defender, instead
// of relying on scoreAttack's single top-ranked pick — scoreAttack discounts a
// kill by the attacker's own post-hit exposure (and by the aggression multiplier),
// which can push a guaranteed kill below a merely-annoying chip attack in raw
// score. That let a free kill go untaken; this never misses one that exists.
// Mirrors scoreAttack's own hard rules for trades (mutual death) so it stays
// just as unwilling to hand away a clearly-better card for a much worse one.
function findGuaranteedKill(game,cp,sit){
  const aggr=sit?.aggression??1
  let best=null,bestVal=-Infinity
  for(let ar=0;ar<5;ar++)for(let ac=0;ac<5;ac++){
    if(!game.board[ar][ac]||game.board[ar][ac].owner!==cp)continue
    for(const[ddr,ddc]of[[-1,0],[1,0],[0,-1],[0,1]]){
      const dr=ar+ddr,dc=ac+ddc
      if(dr<0||dr>=5||dc<0||dc>=5)continue
      if(!game.board[dr][dc]||game.board[dr][dc].owner===cp)continue
      const{aDies,dDies,atk,def}=analyzeAttack(game,ar,ac,dr,dc)
      if(!dDies)continue
      if(aDies){
        if((sit?.myCards??9)<=3)continue                        // can't afford the card loss right now
        if(cardPts(atk)>20&&def.total-atk.total<10/aggr)continue // not worth trading our better card away
      }
      const val=(aDies?0:1000)+def.total*2+(cardTier(def)==='strong'?200:0)
      if(val>bestVal){bestVal=val;best={ar,ac,dr,dc}}
    }
  }
  return best
}

// Aggression trigger requested on top of the general scoreAttack heuristic: any
// cardinal attack that touches an exposed enemy face of 2 or less is a standing
// opportunity the AI should take rather than shelve behind placement/movement —
// scoreAttack already rewards this (v===1/v===2 bonuses) but earlier priorities
// (placement, the score>=35 gate below) could still pass it up. Still runs every
// candidate through scoreAttack and skips anything that hits its hard suicide
// rule (aDies&&!dDies → -99999), so this never throws a card away for nothing.
function findWeakFaceAttack(game,cp,sit){
  let best=null,bestS=-Infinity
  for(let ar=0;ar<5;ar++)for(let ac=0;ac<5;ac++){
    if(!game.board[ar][ac]||game.board[ar][ac].owner!==cp)continue
    for(const[ddr,ddc]of[[-1,0],[1,0],[0,-1],[0,1]]){
      const dr=ar+ddr,dc=ac+ddc
      if(dr<0||dr>=5||dc<0||dc>=5)continue
      const def=game.board[dr][dc]
      if(!def||def.owner===cp)continue
      const[,dk]=getContactKeys(ar,ac,dr,dc)
      if(!dk.some(k=>def.values[k]<=2))continue
      const s=scoreAttack(game,ar,ac,dr,dc,sit)
      if(s<=-9999)continue
      if(s>bestS){bestS=s;best={ar,ac,dr,dc}}
    }
  }
  return best
}

// Predicts a threat the opponent doesn't have yet but could create next turn:
// an empty cell next to (r,c) that's ALSO adjacent to one of their existing
// cards is a cell they could move into to open up a new attack angle — not
// visible to a check of who's touching us right now, which is exactly a
// destination that only looks safe because nothing threatens it *yet* (the
// card is never truly out of reach of a *different* enemy card).
function futureExposurePenalty(game,r,c,card,cp){
  let p=0
  for(const[dr,dc]of[[-1,0],[1,0],[0,-1],[0,1]]){
    const nr=r+dr,nc=c+dc;if(nr<0||nr>=5||nc<0||nc>=5)continue
    if(game.board[nr][nc]||isCellBlocked(game,nr,nc))continue
    const enemyNearby=[[-1,0],[1,0],[0,-1],[0,1]].some(([edr,edc])=>{
      const er=nr+edr,ec=nc+edc;if(er<0||er>=5||ec<0||ec>=5)return false
      if(er===r&&ec===c)return false
      const e=game.board[er][ec]
      return e&&e.owner!==cp
    })
    if(!enemyNearby)continue
    const[_,ourFaces]=getContactKeys(nr,nc,r,c)
    ourFaces.forEach(k=>{
      const v=card.values[k],w=faceRiskWeight(k)
      if(v===0)p+=40*w;else if(v===1)p+=20*w;else if(v===2)p+=8*w
    })
  }
  return p
}
// Returns true if placing card at (r,c) would expose it to an immediate lethal attack
function wouldBePlacedInDanger(game,card,r,c){
  for(const[dr,dc]of[[-1,0],[1,0],[0,-1],[0,1]]){
    const nr=r+dr,nc=c+dc;if(nr<0||nr>=5||nc<0||nc>=5)continue
    const nb=game.board[nr][nc];if(!nb||nb.owner===card.owner)continue
    // enemy at nr,nc attacks us: check our faces that would be exposed
    const[_,ourFaces]=getContactKeys(nr,nc,r,c)
    if(ourFaces.some(k=>card.values[k]===0)) return true   // immediate death possible
  }
  return false
}

function scorePlacement(game,card,r,c,sit){
  const aggr=sit?.aggression??1
  let s=0
  // Row 3 = attack row, row 4 = safe back row — the pull toward the front line
  // scales with aggression, same idea as the attack-row bonus below. Raised from
  // 20: the AI was defaulting to the back row too often, reading as passive.
  // Dampened while the opponent still has plenty of cards left to place —
  // early on they have the most flexibility to walk a fresh card up next to
  // whatever's sitting exposed on row 3, so the aggressive front-line pull
  // matters less until they've committed more of their hand.
  const opp=card.owner===1?2:1
  const oppHandLeft=game.players[opp]?.hand?.length??0
  const advanceMultiplier=Math.max(0.35,1-oppHandLeft*0.08)
  s+=(r===3?30:0)*aggr*advanceMultiplier
  // Center columns are more flexible
  s+=(2-Math.abs(c-2))*4
  // Hard penalty: don't place where opponent can instantly destroy a face — this
  // stays fixed regardless of posture, a free kill never helps either way.
  if(wouldBePlacedInDanger(game,card,r,c))s-=150
  // Evaluate attack opportunity from this cell
  for(const[dr,dc]of[[-1,0],[1,0],[0,-1],[0,1]]){
    const nr=r+dr,nc=c+dc;if(nr<0||nr>=5||nc<0||nc>=5)continue
    const nb=game.board[nr][nc];if(!nb||nb.owner===card.owner)continue
    // Check damage we could deal next turn
    const[ourAtkFaces,theirFaces]=getContactKeys(r,c,nr,nc)
    theirFaces.forEach(k=>{
      const v=nb.values[k]
      if(v===0)s+=80*aggr
      else if(v===1)s+=40*aggr
      else if(v<=2)s+=15*aggr
    })
    // But also penalise risky exposure (less severe than instant death)
    const[enemyTowardUs,ourExp]=getContactKeys(nr,nc,r,c)
    ourExp.forEach(k=>{
      const v=card.values[k],w=faceRiskWeight(k)
      if(v===1)s-=30*w/aggr
      else if(v===2)s-=10*w/aggr
    })
    // Same contact-race prediction as scoreMove — placing here already means
    // losing the exchange along this edge if the opponent keeps attacking it,
    // regardless of whether any single face looks critical yet.
    const myMin=Math.min(...ourExp.map(k=>card.values[k]))
    const theirMin=Math.min(...enemyTowardUs.map(k=>nb.values[k]))
    if(myMin<theirMin)s-=(theirMin-myMin)*10/aggr
  }
  s-=futureExposurePenalty(game,r,c,card,card.owner)/aggr
  s+=card.total*0.4
  // Small random jitter — see scoreAttack for why: breaks exact-repeat cycles
  // between otherwise-tied candidates instead of always resolving them the same way.
  return s+(Math.random()-0.5)*8
}

// Same 2-ply refinement as findBestAttack/findBestMove (see opponentReplySwing) —
// scorePlacement's own wouldBePlacedInDanger check only catches an immediate
// 0-face exposure, not a placement that merely hands the opponent a strong
// follow-up next turn. depth+1 on the inner opponentReplySwing call keeps this
// bounded to one extra ply, same as the attack/move versions.
function findBestPlacement(game,cp,sit,depth=0){
  if(!game.players[cp].hand.length)return null
  const candidates=[]
  for(const r of P2_ROWS)for(let c=0;c<5;c++){
    if(isCellBlocked(game,r,c)||game.board[r][c])continue
    for(let i=0;i<game.players[cp].hand.length;i++){
      const card=game.players[cp].hand[i]
      if(game.adventureMode&&!elementAllows(game,r,c,card.element))continue
      candidates.push({cardIdx:i,r,c,s:scorePlacement(game,card,r,c,sit)})
    }
  }
  if(!candidates.length)return null
  candidates.sort((a,b)=>b.s-a.s)
  if(depth>0||candidates.length===1)return candidates[0]
  let best=candidates[0],bestNet=-Infinity
  for(const cand of candidates.slice(0,5)){
    const card=game.players[cp].hand[cand.cardIdx]
    const nb=game.board.map(row=>[...row]);nb[cand.r][cand.c]=card
    const net=cand.s+opponentReplySwing(game,cp,nb,depth)
    if(net>bestNet){bestNet=net;best=cand}
  }
  return best
}

// Lowest total points among the opponent's cards currently on the board —
// lets scoreMove gravitate toward whichever enemy card is objectively the
// weakest instead of reacting only to whichever one happens to already be
// adjacent, regardless of how tough it actually is.
function weakestEnemyTotal(game,cp){
  let min=Infinity
  for(let r=0;r<5;r++)for(let c=0;c<5;c++){
    const card=game.board[r][c]
    if(card&&card.owner!==cp&&card.total<min)min=card.total
  }
  return min
}
function scoreMove(game,fr,fc,tr,tc,card,cp,sit){
  const aggr=sit?.aggression??1
  const weakestTotal=weakestEnemyTotal(game,cp)
  let dangerBefore=0,dangerAfter=0,atkAfter=0
  // Danger at current position
  for(const[dr,dc]of[[-1,0],[1,0],[0,-1],[0,1]]){
    const nr=fr+dr,nc=fc+dc;if(nr<0||nr>=5||nc<0||nc>=5)continue
    const nb=game.board[nr][nc];if(!nb||nb.owner===cp)continue
    const[_,ourFaces]=getContactKeys(nr,nc,fr,fc)
    ourFaces.forEach(k=>{const v=card.values[k],w=faceRiskWeight(k);if(v===0)dangerBefore+=90*w;else if(v===1)dangerBefore+=45*w;else if(v===2)dangerBefore+=15*w})
  }
  // Danger + opportunity at target
  for(const[dr,dc]of[[-1,0],[1,0],[0,-1],[0,1]]){
    const nr=tr+dr,nc=tc+dc;if(nr<0||nr>=5||nc<0||nc>=5)continue
    const nb=game.board[nr][nc];if(!nb||nb.owner===cp)continue
    const[enemyTowardMe,ourFaces]=getContactKeys(nr,nc,tr,tc)
    ourFaces.forEach(k=>{const v=card.values[k],w=faceRiskWeight(k);if(v===0)dangerAfter+=90*w;else if(v===1)dangerAfter+=45*w;else if(v===2)dangerAfter+=15*w})
    // Predicts sustained pressure rather than just the immediate snapshot:
    // doAttack decrements both sides' three contact faces by 1 regardless of
    // who initiates, so if the opponent just keeps attacking this edge,
    // whichever side's lowest contact face is smaller dies first. Landing
    // somewhere we'd already be losing that race is exactly the exposure to
    // avoid, even when no single face looks critical in isolation yet.
    const myMin=Math.min(...ourFaces.map(k=>card.values[k]))
    const theirMin=Math.min(...enemyTowardMe.map(k=>nb.values[k]))
    if(myMin<theirMin)dangerAfter+=(theirMin-myMin)*10
    // Attack opportunity from target
    const[__,theirFaces]=getContactKeys(tr,tc,nr,nc)
    theirFaces.forEach(k=>{const v=nb.values[k];if(v===0)atkAfter+=130;else if(v===1)atkAfter+=70;else if(v===2)atkAfter+=35;else if(v<=4)atkAfter+=12})
    // Analyze the actual neighboring card, not just this one face in isolation —
    // moving next to the opponent's objectively weakest card (or one that's
    // already taken damage) is worth more than an equally-exposed face on a
    // card that's otherwise at full strength, since it converges repositioning
    // onto the same finishable target instead of drifting between several.
    if(nb.total<=weakestTotal)atkAfter+=40*aggr
    if(nb.baseValues&&Object.keys(nb.values).some(kk=>nb.values[kk]<nb.baseValues[kk]))atkAfter+=30*aggr
  }
  dangerAfter+=futureExposurePenalty(game,tr,tc,card,cp)
  // Escaping existing danger is always rewarded; remaining/new danger at the
  // destination is discounted when behind (aggr>1) and weighted extra when
  // comfortably ahead (aggr<1) — same reward/risk split as scoreAttack.
  let s=dangerBefore-dangerAfter/aggr
  s+=atkAfter*0.5*aggr                 // bonus for reaching attack position, bigger when behind
  if(tr<fr)s+=14*aggr                  // bias toward advancing grows when behind — raised so the AI presses forward more readily
  s-=5                                 // baseline cost so AI only moves for a reason
  // Isolation penalty — without it, findBestMove always re-picks whichever single
  // card currently scores highest, which (with no per-card distribution) was the
  // same lead card turn after turn: it would sprint alone deep into enemy territory
  // while every other card sat still, arriving unsupported and getting picked off.
  let allyDist=Infinity
  for(let rr=0;rr<5;rr++)for(let cc=0;cc<5;cc++){
    if(rr===fr&&cc===fc)continue
    const ally=game.board[rr][cc];if(!ally||ally.owner!==cp)continue
    const d=Math.max(Math.abs(rr-tr),Math.abs(cc-tc))
    if(d<allyDist)allyDist=d
  }
  // No ally on the board is only a genuine "no formation to break" exemption
  // once the hand is empty too (truly down to one lone last card, nothing
  // else exists to have formed up with). Early on, with cards still in hand,
  // it's the opposite: confirmed via self-play that whoever makes the game's
  // very first move (zero allies by definition, nothing else placed yet)
  // would otherwise get a free pass to advance two tiles deep with no
  // support at all, and the opponent's very first placement+attack punishes
  // it immediately — so this is treated as maximally isolated instead.
  if(!Number.isFinite(allyDist)&&game.players[cp].hand.length>0)allyDist=4
  if(Number.isFinite(allyDist)&&allyDist>=3)s-=18*(allyDist-2)/aggr
  // Same one-ply look-ahead as scoreAttack — does landing here hand the
  // opponent a guaranteed kill next turn, beyond what the flat dangerAfter
  // estimate above could tell from this face's value alone?
  const nb=game.board.map(row=>[...row]);nb[tr][tc]={...card,prevPos:{r:fr,c:fc}};nb[fr][fc]=null
  if(opponentGuaranteedKillAfter(game,cp,nb))s-=260/aggr
  // Small random jitter — see scoreAttack for why: breaks exact-repeat cycles
  // between otherwise-tied candidates instead of always resolving them the same way.
  return s+(Math.random()-0.5)*8
}

function findBestMove(game,cp,sit,depth=0){
  const candidates=[]
  for(let fr=0;fr<5;fr++)for(let fc=0;fc<5;fc++){
    const card=game.board[fr][fc];if(!card||card.owner!==cp)continue
    // Cardinal directions checked before diagonals — with no nearby enemy, most
    // candidate moves tie on score, and a plain dr/dc double loop would always
    // resolve that tie to (-1,-1) first, silently pulling every advance toward
    // the up-left corner instead of straight ahead.
    for(const[dr,dc]of[[-1,0],[1,0],[0,-1],[0,1],[-1,-1],[-1,1],[1,-1],[1,1]]){
      const tr=fr+dr,tc=fc+dc
      if(tr<0||tr>=5||tc<0||tc>=5)continue
      if(isCellBlocked(game,tr,tc)||game.board[tr][tc])continue
      if(isBannedBacktrack(card,tr,tc))continue  // would just undo the last move
      if(game.adventureMode&&!elementAllows(game,tr,tc,card.element))continue
      candidates.push({fr,fc,tr,tc,s:scoreMove(game,fr,fc,tr,tc,card,cp,sit)})
    }
  }
  const floor=-8*(sit?.aggression??1)  // move if marginally beneficial or to escape danger
  const viable=candidates.filter(c=>c.s>floor)
  if(!viable.length)return null
  viable.sort((a,b)=>b.s-a.s)
  if(depth>0||viable.length===1)return viable[0]
  let best=viable[0],bestNet=-Infinity
  for(const cand of viable.slice(0,5)){
    const card=game.board[cand.fr][cand.fc]
    const nb=game.board.map(row=>[...row]);nb[cand.tr][cand.tc]={...card,prevPos:{r:cand.fr,c:cand.fc}};nb[cand.fr][cand.fc]=null
    const net=cand.s+opponentReplySwing(game,cp,nb,depth)
    if(net>bestNet){bestNet=net;best=cand}
  }
  return best
}

// How dangerous is our card at (r,c) — higher = more urgent to protect.
// Combines the flat current-value snapshot with a genuine prediction of
// continued pressure: doAttack decrements both sides' three contact faces
// by 1 on every attack along a given edge, whoever initiates, so whichever
// side's lowest contact face is smaller dies first if the exchange just
// keeps repeating. A face that's already taken damage (baseValues lower
// than current — proof the opponent has actually started hitting it, not
// just a hypothetical) on an edge we're losing that race on is exactly "the
// opponent is grinding this down on purpose" — flagged here even before the
// snapshot above would trigger on its own. Conversely, an edge we'd win or
// tie (myMin>=theirMin) adds nothing here: nothing to flee from if the
// card would come out ahead of the attacker anyway.
function cardDangerScore(game,r,c,cp){
  const card=game.board[r][c];if(!card||card.owner!==cp)return 0
  let d=0
  for(const[dr,dc]of[[-1,0],[1,0],[0,-1],[0,1]]){
    const nr=r+dr,nc=c+dc;if(nr<0||nr>=5||nc<0||nc>=5)continue
    const enemy=game.board[nr][nc]
    if(!enemy||enemy.owner===cp)continue
    const[theirFaces,ourFaces]=getContactKeys(nr,nc,r,c)
    ourFaces.forEach(k=>{const v=card.values[k],w=faceRiskWeight(k);if(v===0)d+=100*w;else if(v===1)d+=50*w;else if(v===2)d+=15*w})
    const alreadyDamaged=ourFaces.some(k=>(card.baseValues?.[k]??card.values[k])>card.values[k])
    if(alreadyDamaged){
      const myMin=Math.min(...ourFaces.map(k=>card.values[k]))
      const theirMin=Math.min(...theirFaces.map(k=>enemy.values[k]))
      if(myMin<theirMin)d+=(theirMin-myMin)*18
    }
  }
  return d
}
// Can Rotation (the AI's single 'switch' power card for the whole match) fully
// clear a currently lethal exposure (a 0-face pointed at an adjacent enemy) on
// one of our own cards? Checked ahead of physically fleeing (computeAIAction's
// flee priority) because, unlike a move, a power action costs nothing from the
// action pool — if it fully neutralises the threat in place, that's strictly
// better than spending a move to retreat, and preserving the card is what
// matters here, not preserving a particular board position. Only returns a
// target when the rotation removes EVERY lethal face at once (checked across
// all adjacent enemies, since one 90° turn touches all 8 faces together) —
// a partial fix isn't worth spending the match's only Rotation card on when
// fleeing can still finish the job for free right after.
function findDefensiveRotate(game,cp){
  if(!(game.powerCardHand[cp]||[]).includes('switch'))return null
  let best=null,bestScore=-Infinity
  for(let r=0;r<5;r++)for(let c=0;c<5;c++){
    const card=game.board[r][c]
    if(!card||card.owner!==cp)continue
    if(cardDangerScore(game,r,c,cp)<80)continue
    const rotated=rotateValues(card.values)
    let stillLethal=false
    for(const[dr,dc]of[[-1,0],[1,0],[0,-1],[0,1]]){
      const nr=r+dr,nc=c+dc;if(nr<0||nr>=5||nc<0||nc>=5)continue
      const nb=game.board[nr][nc];if(!nb||nb.owner===cp)continue
      const[_,ourFaces]=getContactKeys(nr,nc,r,c)
      if(ourFaces.some(k=>rotated[k]===0)){stillLethal=true;break}
    }
    if(stillLethal)continue
    const s=cardPts(card)  // prefer saving the most valuable endangered card if several qualify
    if(s>bestScore){bestScore=s;best={r,c}}
  }
  return best
}

function computePowerTarget(game,cp,type,sit){
  const aggr=sit?.aggression??1
  if(type==='buff'){
    // Power cards are reserved for two purposes only — saving one of our own
    // cards or securing a kill — so a buff only counts as "saving" when the
    // target is actually in danger right now; healing chip damage on an
    // otherwise-safe card doesn't qualify, however tempting the raw lost*15
    // term below looks in isolation.
    let best=null,bestS=-Infinity
    for(let r=0;r<5;r++)for(let c=0;c<5;c++){
      if(!isValidPowerTarget(game,'buff',cp,r,c))continue
      const card=game.board[r][c]
      const danger=cardDangerScore(game,r,c,cp)
      if(danger<=0)continue
      const lost=Object.entries(card.values).reduce((sum,[k,v])=>sum+((card.baseValues?.[k]??v)-v),0)
      const s=lost*15+danger*0.8+card.total*0.3
      if(s>10/aggr&&s>bestS){bestS=s;best={r,c}}  // behind: a smaller buff is still worth spending on
    }
    return best?{type:'power',powerType:'buff',...best}:null
  }
  if(type==='recall'){
    // Only recall a card that is genuinely in danger — the bar for "endangered
    // enough" drops when behind, since every remaining card matters more.
    let best=null,bestS=-Infinity
    for(let r=0;r<5;r++)for(let c=0;c<5;c++){
      if(!isValidPowerTarget(game,'recall',cp,r,c))continue
      const d=cardDangerScore(game,r,c,cp)
      if(d<50/aggr)continue
      const card=game.board[r][c]
      const s=d+card.total
      if(s>bestS){bestS=s;best={r,c}}
    }
    return best?{type:'power',powerType:'recall',...best}:null
  }
  if(type==='switch'){
    let best=null,bestS=-Infinity
    for(let r=0;r<5;r++)for(let c=0;c<5;c++){
      if(!isValidPowerTarget(game,'switch',cp,r,c))continue
      const card=game.board[r][c],rotated=rotateValues(card.values)
      let s=0
      if(card.owner!==cp){
        // Rotate enemy: does it weaken their faces toward our allies? A face
        // rotated down to exactly 0 is worth far more than the flat per-point
        // delta below — it turns this card into a guaranteed kill on our next
        // attack (immediately, if we still have an attack action this turn),
        // which is the single highest-value thing Rotation can buy on offense.
        for(const[dr,dc]of[[-1,0],[1,0],[0,-1],[0,1]]){
          const nr=r+dr,nc=c+dc;if(nr<0||nr>=5||nc<0||nc>=5)continue
          if(!game.board[nr][nc]||game.board[nr][nc].owner!==cp)continue
          const[_,enemyFaces]=getContactKeys(nr,nc,r,c)
          enemyFaces.forEach(k=>{
            const before=card.values[k]??0,after=rotated[k]??0
            s+=before-after  // positive if rotation weakens them
            if(after===0&&before>0)s+=200+(game.actionsLeft.attack>0?150:0)
          })
        }
        s+=cardPts(card)*0.05
      } else {
        // Rotate own: does it improve our faces toward enemies — and, just as
        // important, does it pull a face that's already exposed at 0 (one hit
        // from death) back to safety? Losing a card is treated as close to
        // worst-case elsewhere (see scoreAttack/findGuaranteedKill's myCards
        // gate), so a real save here outweighs the usual small offensive gains
        // this branch otherwise looks for.
        for(const[dr,dc]of[[-1,0],[1,0],[0,-1],[0,1]]){
          const nr=r+dr,nc=c+dc;if(nr<0||nr>=5||nc<0||nc>=5)continue
          if(!game.board[nr][nc]||game.board[nr][nc].owner===cp)continue
          const[ourFaces,theirFaces]=getContactKeys(r,c,nr,nc)
          theirFaces.forEach(k=>{const nb=game.board[nr][nc];if(nb.values[k]===0)s+=60;else if(nb.values[k]===1)s+=30})
          // Penalise if rotation puts a 0 value facing an enemy; reward fixing
          // one that's already exposed there (findDefensiveRotate already
          // handles the case where a single rotation fully clears every
          // lethal face at once — this covers the partial case, e.g. when
          // another exposed face still forces the card to flee afterwards).
          ourFaces.forEach(k=>{
            const before=card.values[k],after=rotated[k]
            if(after===0)s-=50
            else if(before===0)s+=180+cardPts(card)*0.8   // imminent death on this face averted
            else if(before===1&&after>=2)s+=50            // meaningfully de-risked
          })
        }
        s-=15  // baseline: prefer targeting enemies
      }
      if(s>bestS){bestS=s;best={r,c}}
    }
    // Only one Rotation for the whole match — spend it sparingly, on a target
    // score that in practice only clears when the kill-setup bonus above
    // fired (+200/+350) or a face-0 self-save landed (+180+) — a plain
    // chip-weakening rotation (no face reaching 0) tops out well below this,
    // so the AI holds onto Rotation instead of burning its only copy on a
    // merely-decent tweak that doesn't actually secure a kill.
    return best&&bestS>150/aggr?{type:'power',powerType:'switch',...best}:null
  }
  if(type==='block'){
    // Power cards are reserved for two purposes only — saving one of our own
    // cards or securing a kill — and denying a cell does neither directly,
    // it's speculative board control. Never spent.
    return null
  }
  if(type==='push'){
    // Shove an enemy card into a worse spot than the one it chose for itself —
    // most useful against a card that's been carefully tucked away safe (no
    // exposed weak face toward any of our cards): relocating it can hand it a
    // fresh exposure that was never there to attack in the first place. Also
    // directly rewarded when it hands us (or preserves) a guaranteed kill this
    // turn, since push is free and doesn't touch the attack action.
    let best=null,bestS=-Infinity
    for(let r=0;r<5;r++)for(let c=0;c<5;c++){
      const card=game.board[r][c]
      if(!card||card.owner===cp)continue
      if(!isValidPowerTarget(game,'push',cp,r,c))continue
      for(const[dr,dc]of[[-1,0],[1,0],[0,-1],[0,1],[-1,-1],[-1,1],[1,-1],[1,1]]){
        const tr=r+dr,tc=c+dc
        if(tr<0||tr>=5||tc<0||tc>=5)continue
        if(!isValidPowerTarget(game,'push',cp,tr,tc,{r,c}))continue
        const nb=game.board.map(row=>[...row])
        nb[tr][tc]={...card};nb[r][c]=null
        const simGame={...game,board:nb}
        let s=cardDangerScore(simGame,tr,tc,card.owner)-cardDangerScore(game,r,c,card.owner)
        if(findGuaranteedKill(simGame,cp,sit))s+=150
        if(s>bestS){bestS=s;best={r,c,tr,tc}}
      }
    }
    // Déplacement is a single copy for the whole match too — reserve it for a
    // push that either sets up a kill outright (+150 above) or drives the
    // target into serious multi-face danger, not a minor shuffle that barely
    // worsens its position.
    return best&&bestS>70/aggr?{type:'power',powerType:'push',...best}:null
  }
  return null
}

// Mode Aventure only: decide whether/how to spend the AI's free per-turn
// element card. Only considers covering a currently-elementless cell within
// its own placement zone (never touches an already-covered one — that could
// undo a previous helpful assignment), weighing how many hand cards share the
// received element against how many don't. A modest net-benefit threshold
// keeps this from being spent reflexively every turn regardless of whether it
// actually opens anything up.
function computeElementAction(game,cp){
  if(!game.adventureMode||!game.elementCard)return null
  const hand=game.players[cp].hand
  if(!hand.length)return null
  const element=game.elementCard
  const ownRows=cp===1?P1_ROWS:P2_ROWS
  const matching=hand.filter(c=>c.element===element).length
  const mismatched=hand.length-matching
  let best=null,bestS=-Infinity
  for(const axis of ['row','col']){
    for(let index=0;index<5;index++){
      let s=0
      for(let i=0;i<5;i++){
        const r=axis==='row'?index:i,c=axis==='row'?i:index
        if(!ownRows.includes(r))continue
        if(isCellBlocked(game,r,c)||game.board[r][c])continue
        if(game.cellElements[r][c])continue
        s+=matching*20-mismatched*5
      }
      if(s>bestS){bestS=s;best={axis,index}}
    }
  }
  return best&&bestS>15?{type:'element',...best}:null
}

// How many orthogonally adjacent cells at (r,c) could ever hold an enemy
// card (in bounds and not permanently/dynamically blocked) — the corners of
// the *board* are always blocked (see isCorner/CORNERS), so a cell near one
// structurally has fewer possible angles of attack, ever, regardless of
// who's actually standing there right now. Lower is safer.
function openNeighborCount(game,r,c){
  let n=0
  for(const[dr,dc]of[[-1,0],[1,0],[0,-1],[0,1]]){
    const nr=r+dr,nc=c+dc
    if(nr<0||nr>=5||nc<0||nc>=5)continue
    if(isCellBlocked(game,nr,nc))continue
    n++
  }
  return n
}
// Dedicated flee scoring — deliberately NOT scoreMove, whose general-purpose
// terms actively fight an escape: its tr<fr "advance" bonus rewards moving
// toward the opponent, and atkAfter rewards landing next to an attackable
// enemy, both the opposite of what a retreat should optimise for. Safety
// dominates here: minimise real exposure at the destination (current +
// predicted-future, both corner-weighted), fall back toward our own home
// row, and prefer a cell with fewer open neighbours — fewer cells anyone
// could ever attack from, the boardside equivalent of tucking into a corner.
function scoreFleeDestination(game,fr,fc,tr,tc,card,cp,sit){
  const aggr=sit?.aggression??1
  let dangerAfter=0
  for(const[dr,dc]of[[-1,0],[1,0],[0,-1],[0,1]]){
    const nr=tr+dr,nc=tc+dc;if(nr<0||nr>=5||nc<0||nc>=5)continue
    const nb=game.board[nr][nc];if(!nb||nb.owner===cp)continue
    const[enemyTowardMe,ourFaces]=getContactKeys(nr,nc,tr,tc)
    ourFaces.forEach(k=>{const v=card.values[k],w=faceRiskWeight(k);if(v===0)dangerAfter+=90*w;else if(v===1)dangerAfter+=45*w;else if(v===2)dangerAfter+=15*w})
    const myMin=Math.min(...ourFaces.map(k=>card.values[k]))
    const theirMin=Math.min(...enemyTowardMe.map(k=>nb.values[k]))
    if(myMin<theirMin)dangerAfter+=(theirMin-myMin)*10
  }
  dangerAfter+=futureExposurePenalty(game,tr,tc,card,cp)
  let s=-dangerAfter
  // Retreat toward our own back row (row 4 for cp=2, row 0 for cp=1) — the
  // farther from the fight, the fewer enemies can ever reach it next turn.
  const ownBackRow=cp===2?4:0
  s-=Math.abs(tr-ownBackRow)*10
  // Fewer open neighbours at the destination = fewer future angles of
  // attack, independent of who's adjacent right now.
  s-=openNeighborCount(game,tr,tc)*8
  const nb2=game.board.map(row=>[...row]);nb2[tr][tc]={...card,prevPos:{r:fr,c:fc}};nb2[fr][fc]=null
  if(opponentGuaranteedKillAfter(game,cp,nb2))s-=260/aggr
  return s+(Math.random()-0.5)*8
}

function computeAIAction(game){
  const cp=2,al=game.actionsLeft,powerCards=game.powerCardHand[cp]||[]
  const sit=getSituation(game,cp)

  // Priority 0: guaranteed kill of a strong enemy card (attacker survives) — checked
  // before fleeing, since a card that can kill the very thing threatening it should
  // fight, not run (retreating here would also give up the attack entirely, since
  // it's the same action pool's card moving out of range).
  if(al.attack>0){
    for(let ar=0;ar<5;ar++)for(let ac=0;ac<5;ac++){
      if(!game.board[ar][ac]||game.board[ar][ac].owner!==cp)continue
      for(const[ddr,ddc]of[[-1,0],[1,0],[0,-1],[0,1]]){
        const dr=ar+ddr,dc=ac+ddc
        if(dr<0||dr>=5||dc<0||dc>=5)continue
        const def=game.board[dr][dc]
        if(!def||def.owner===cp)continue
        if(cardTier(def)!=='strong')continue
        const{aDies,dDies}=analyzeAttack(game,ar,ac,dr,dc)
        if(dDies&&!aDies)return{type:'attack',ar,ac,dr,dc}
      }
    }
  }

  // Priority 1: any guaranteed kill (any tier) — direct scan, see findGuaranteedKill.
  // Still ahead of fleeing for the same reason as above.
  if(al.attack>0){
    const kill=findGuaranteedKill(game,cp,sit)
    if(kill)return{type:'attack',...kill}
  }

  // Priority 1.5: a free, fully-resolving Rotation beats fleeing — it spends
  // nothing from the action pool and keeps the card exactly where it is,
  // whereas a move still costs one of the (limited) moves this turn. Only
  // fires when it fully clears the lethal exposure (see findDefensiveRotate);
  // anything less is left to the flee logic just below, which can also try
  // simply repositioning out of danger for free.
  {
    const saveRot=findDefensiveRotate(game,cp)
    if(saveRot)return{type:'power',powerType:'switch',...saveRot}
  }

  // Priority 2: retreat a card with a 0-face exposed toward an enemy (imminent kill),
  // now that we know none of our cards can just kill the threat outright instead.
  if(al.moves>0){
    let bestFlee=null,bestFleeS=-Infinity
    for(let fr=0;fr<5;fr++)for(let fc=0;fc<5;fc++){
      const card=game.board[fr][fc];if(!card||card.owner!==cp)continue
      const d=cardDangerScore(game,fr,fc,cp)
      if(d<80)continue
      for(const[dr,dc]of[[-1,0],[1,0],[0,-1],[0,1],[-1,-1],[-1,1],[1,-1],[1,1]]){
        const tr=fr+dr,tc=fc+dc
        if(tr<0||tr>=5||tc<0||tc>=5)continue
        if(isCellBlocked(game,tr,tc)||game.board[tr][tc])continue
        if(isBannedBacktrack(card,tr,tc))continue
        if(game.adventureMode&&!elementAllows(game,tr,tc,card.element))continue
        const s=d+scoreFleeDestination(game,fr,fc,tr,tc,card,cp,sit)
        if(s>bestFleeS){bestFleeS=s;bestFlee={fr,fc,tr,tc}}
      }
    }
    if(bestFlee)return{type:'move',...bestFlee}
  }

  // Priority 3: aggression trigger — attack any exposed enemy face worth 2 or
  // less right away, ahead of placement/movement (see findWeakFaceAttack).
  if(al.attack>0){
    const weak=findWeakFaceAttack(game,cp,sit)
    if(weak)return{type:'attack',...weak}
  }

  // Power cards are held back for exactly two purposes — saving one of our
  // own cards (recall, buff, switch's self-save branch) or securing a kill
  // (switch/push's kill-setup branch) — never spent speculatively. Which one
  // to even consider first still shifts with the match state: behind,
  // preserving cards (recall) and setting up a swing (switch, push) come
  // first; ahead, buff (only fires on a genuinely endangered card, see
  // computePowerTarget) takes priority instead.
  if(powerCards.length>0){
    const order=sit.posture==='losing'?['recall','switch','push','buff']
      :sit.posture==='winning'?['buff','recall','switch','push']
      :['recall','buff','switch','push']
    for(const type of order){
      if(!powerCards.includes(type))continue
      const pa=computePowerTarget(game,cp,type,sit)
      if(pa)return pa
    }
  }

  // Mode Aventure only: spend the free per-turn element card before deciding
  // where to place — covering a cell this turn can open it up for the very
  // placement chosen right after, on the same tick's re-evaluation.
  {
    const el=computeElementAction(game,cp)
    if(el)return el
  }

  // Place a card
  if(al.placement>0&&game.players[cp].hand.length>0){
    const p=findBestPlacement(game,cp,sit)
    if(p)return{type:'place',...p}
  }

  // Decent non-lethal attack before moving — bar lowered from 55 so the AI takes
  // a genuinely good chip attack immediately instead of shelving it behind a
  // reposition that may never pay off as well.
  if(al.attack>0){
    const atk=findBestAttack(game,cp,sit)
    if(atk){
      const s=scoreAttack(game,atk.ar,atk.ac,atk.dr,atk.dc,sit)
      if(al.moves===0||s>=35)return{type:'attack',...atk}
    }
  }

  // Move to better position
  if(al.moves>0){
    const m=findBestMove(game,cp,sit)
    if(m)return{type:'move',...m}
  }

  // Any remaining attack
  if(al.attack>0){
    const atk=findBestAttack(game,cp,sit)
    if(atk)return{type:'attack',...atk}
  }

  // Fallback: force some action
  if(al.moves>0){
    for(let fr=0;fr<5;fr++)for(let fc=0;fc<5;fc++){
      const card=game.board[fr][fc];if(!card||card.owner!==cp)continue
      for(const[ddr,ddc]of[[-1,0],[0,-1],[0,1],[1,0]]){
        const tr=fr+ddr,tc=fc+ddc
        if(tr<0||tr>=5||tc<0||tc>=5)continue
        if(isBannedBacktrack(card,tr,tc))continue
        if(game.adventureMode&&!elementAllows(game,tr,tc,card.element))continue
        if(!isCellBlocked(game,tr,tc)&&!game.board[tr][tc])return{type:'move',fr,fc,tr,tc}
      }
    }
  }
  if(al.attack>0){
    for(let ar=0;ar<5;ar++)for(let ac=0;ac<5;ac++){
      if(!game.board[ar][ac]||game.board[ar][ac].owner!==cp)continue
      for(const[ddr,ddc]of[[-1,0],[1,0],[0,-1],[0,1]]){
        const dr=ar+ddr,dc=ac+ddc
        if(dr<0||dr>=5||dc<0||dc>=5)continue
        if(game.board[dr][dc]&&game.board[dr][dc].owner!==cp)return{type:'attack',ar,ac,dr,dc}
      }
    }
  }

  return{type:'endTurn'}
}
function applyAIActionDirect(g,action){
  if(!g||!action)return null
  const cp=g.currentPlayer,al=g.actionsLeft
  switch(action.type){
    case 'endTurn':return{...g,board:clearPrevPos(g.board,cp),currentPlayer:1,actionsLeft:{...FRESH_ACTIONS},turn:g.turn+1,...advanceClock(g),...(g.adventureMode?{elementCard:randomElement()}:{})}
    case 'power':return applyPowerAction(g,action.powerType,action.r,action.c,action.tr,action.tc)
    case 'element':return applyElementAction(g,action.axis,action.index)
    case 'attack':{
      const{ar,ac,dr,dc}=action
      if(al.attack<=0)return null
      if(!g.board[ar][ac]||g.board[ar][ac].owner!==cp)return null
      if(!g.board[dr][dc]||g.board[dr][dc].owner===cp||!isCardinal(ar,ac,dr,dc))return null
      const{newBoard}=doAttack(g.board,ar,ac,dr,dc)
      return{...g,board:newBoard,actionsLeft:{...al,attack:al.attack-1}}
    }
    case 'place':{
      const{cardIdx,r,c}=action
      if(al.placement<=0||!inZone(r,cp)||isCellBlocked(g,r,c)||g.board[r][c])return null
      const hand=[...g.players[cp].hand];const card=hand[cardIdx];if(!card)return null
      if(g.adventureMode&&!elementAllows(g,r,c,card.element))return null
      hand.splice(cardIdx,1);const nb=g.board.map(row=>[...row]);nb[r][c]=card
      return{...g,board:nb,players:{...g.players,[cp]:{...g.players[cp],hand}},actionsLeft:{...al,placement:al.placement-1}}
    }
    case 'move':{
      const{fr,fc,tr,tc}=action
      if(al.moves<=0||isCellBlocked(g,tr,tc)||!isAdjacent(fr,fc,tr,tc)||g.board[tr][tc])return null
      const card=g.board[fr][fc];if(!card||card.owner!==cp)return null
      if(isBannedBacktrack(card,tr,tc))return null
      if(g.adventureMode&&!elementAllows(g,tr,tc,card.element))return null
      const nb=g.board.map(row=>[...row]);nb[tr][tc]={...card,prevPos:{r:fr,c:fc}};nb[fr][fc]=null
      return{...g,board:nb,actionsLeft:{...al,moves:al.moves-1}}
    }
    default:return null
  }
}
function soundForAIAction(action,g){
  if(!action)return null
  if(action.type==='attack'){
    const[ak,dk]=getContactKeys(action.ar,action.ac,action.dr,action.dc)
    const a=g.board[action.ar][action.ac],d=g.board[action.dr][action.dc]
    return(ak.some(k=>a?.values[k]===0)||dk.some(k=>d?.values[k]===0))?'destroy':'attack'
  }
  // SFX_FILES keys placement sounds by tier ('place-weak'/'place-medium'/'place-strong'),
  // same as the human path (handleAction uses 'place-'+cardTier(card)) — a bare 'place'
  // isn't a real key, so snd() silently fell through to the (no-op for this type)
  // procedural-tone branch and the AI's placements never made a sound.
  if(action.type==='place'){
    const card=g.players[2].hand[action.cardIdx]
    return card?'place-'+cardTier(card):null
  }
  return{move:'move',power:'power',element:'power',draw:'power',endTurn:null}[action.type]||null
}

// ═══════════════════════════════════════════════════════════════════════════════
//  CARD FACE
// ═══════════════════════════════════════════════════════════════════════════════
// Foreground drifts noticeably more than the background per degree of tilt —
// that differential is what actually reads as parallax/depth, not the
// absolute amount. Calibrated to land near the old idle keyframes' peak
// displacement (~5px bg, ~29px fg) at ZOOM_TILT_MAX degrees.
const PARALLAX_BG_PX_PER_DEG=0.3
const PARALLAX_FG_PX_PER_DEG=1.6
// `layer` lets a parallax skin's two images be split across other content (see
// the zoomed CardFace/BoosterCardFace, which sandwich the value grid between
// them) instead of always stacking both at once. `tilt`/`interacting` (from
// CardZoomOverlay) drive the layers directly while the user is actively
// dragging/hovering — tilting the card left (negative `ry`) shifts both
// layers left, foreground more than background, so the parallax visibly
// tracks the user's own input instead of only playing a canned idle drift.
function CardImageLayer({imageUrl,zoom,className,layer='both',tilt,interacting}){
  const file=imageUrl?.split('/').pop()
  const layers=PARALLAX_SKINS[file]
  if(!layers)return <img src={imageUrl} alt="" className={className}/>
  // This wrapper must establish its own positioning context for the two
  // absolutely-positioned layers below. Most callers already pass "absolute" (to
  // overlay this wrapper itself on an already-positioned parent, e.g. so a
  // separate bg-only and fg-only instance can sandwich other content between
  // them) — that's already enough context, and forcing `relative` on top of it
  // would knock it out of that absolute overlay and back into normal flow,
  // stacking it below its sibling instead of on top of it. Only fall back to
  // `relative` when the caller passed no position at all (e.g. a small gallery
  // swatch that just sizes this via w-full/h-full) — otherwise the two <img>
  // layers would have no positioned ancestor whatsoever and size themselves
  // against the viewport instead, covering the whole page.
  const positioned=/\b(absolute|relative|fixed|sticky)\b/.test(className||'')
  const live=zoom&&interacting&&tilt
  const liveStyle=factor=>live?{transform:`translate(${tilt.ry*factor}px,${-tilt.rx*factor}px)${factor===PARALLAX_BG_PX_PER_DEG?' scale(1.1)':''}`,transition:'transform 0.08s linear'}:undefined
  return(
    <div className={`overflow-hidden ${positioned?'':'relative'} ${className}`}>
      {layer!=='fg'&&<img src={`/images/card/${layers.bg}`} alt="" className={`absolute inset-0 w-full h-full object-cover ${zoom&&!live?'parallax-bg-idle':''}`} style={liveStyle(PARALLAX_BG_PX_PER_DEG)}/>}
      {layer!=='bg'&&<img src={`/images/card/${layers.fg}`} alt="" className={`absolute inset-0 w-full h-full object-cover ${zoom&&!live?'parallax-fg-idle':''}`} style={liveStyle(PARALLAX_FG_PX_PER_DEG)}/>}
    </div>
  )
}
const TIER_THEME={
  1:{weak:{border:'border-blue-700/70',bg:'from-blue-950 to-slate-900',glow:'',center:'text-blue-800 text-[8px]',sym:'·'},medium:{border:'border-blue-500',bg:'from-blue-900 to-blue-800',glow:'',center:'text-blue-500/50 text-[9px]',sym:'◆'},strong:{border:'border-cyan-300',bg:'from-blue-700 to-cyan-900',glow:'shadow-[0_0_14px_rgba(34,211,238,0.45)]',center:'text-cyan-300/70 text-sm',sym:'✦'}},
  2:{weak:{border:'border-red-800/70',bg:'from-red-950 to-slate-900',glow:'',center:'text-red-900 text-[8px]',sym:'·'},medium:{border:'border-red-500',bg:'from-red-900 to-red-800',glow:'',center:'text-red-500/50 text-[9px]',sym:'◆'},strong:{border:'border-orange-300',bg:'from-red-700 to-orange-900',glow:'shadow-[0_0_14px_rgba(251,146,60,0.45)]',center:'text-orange-300/70 text-sm',sym:'✦'}},
}
function CardFace({card,small=false,compact=false,zoom=false,draggable=false,onDragStart,onTouchStart,onClick,animClass='',isTarget=false,flip=false,tilt,interacting}){
  const tier=cardTier(card),theme=TIER_THEME[card.owner][tier]
  // `flip` is purely a display transform for GameScreen's "you're always at the
  // bottom" seat rotation — it never touches card.values itself (combat still
  // works off the real board coordinates), it just relabels which value renders
  // in which grid slot so a 180°-rotated card still reads correctly face-up.
  const dispValues=flip?invertValues180(card.values):card.values
  const dispBase=flip?invertValues180(card.baseValues||card.values):card.baseValues
  const sz=zoom
    ?'w-[88vw] h-[88vw] max-w-[420px] max-h-[420px]'
    :small
      ?(compact?'w-[58px] h-[58px]':'w-[80px] h-[80px]')
      :(compact?'w-[64px] h-[64px]':'w-[118px] h-[118px]')
  const fs=zoom
    ?'text-[34px]'
    :small
      ?(compact?'text-[9px]':'text-[12px]')
      :(compact?'text-[9px]':'text-[15px]')
  const hasImg=!!card.imageUrl
  // Colored outer glow distinguishes players even with full-opacity images
  const playerGlow=card.owner===1
    ?'shadow-[0_0_18px_rgba(59,130,246,0.65),0_0_6px_rgba(59,130,246,0.3)]'
    :'shadow-[0_0_18px_rgba(239,68,68,0.65),0_0_6px_rgba(239,68,68,0.3)]'
  const hoverGlow=card.owner===1
    ?tier==='strong'?'hover:shadow-[0_0_32px_rgba(34,211,238,0.8)]':tier==='medium'?'hover:shadow-[0_0_28px_rgba(59,130,246,0.75)]':'hover:shadow-[0_0_24px_rgba(30,64,175,0.65)]'
    :tier==='strong'?'hover:shadow-[0_0_32px_rgba(251,146,60,0.8)]':tier==='medium'?'hover:shadow-[0_0_28px_rgba(239,68,68,0.75)]':'hover:shadow-[0_0_24px_rgba(127,29,29,0.65)]'
  // Zoomed parallax skins split their background and foreground layers around
  // the value grid instead of stacking both beneath it, so the foreground
  // character visually stands in front of the numbers instead of hiding behind them.
  const isParallax=zoom&&!!PARALLAX_SKINS[card.imageUrl?.split('/').pop()]
  // Mode Aventure: the card's element shows as a colored inset outline rather
  // than an icon badge — a separate box-model layer from border/box-shadow,
  // so it never fights with the owner-color border or the isTarget ring below.
  const elementOutline=card.element?{outline:`${zoom?4:3}px solid ${ELEMENT_INFO[card.element].color}`,outlineOffset:zoom?'-4px':'-3px'}:undefined
  return(
    <div draggable={draggable} onDragStart={draggable?onDragStart:undefined} onTouchStart={onTouchStart} onClick={onClick}
      style={elementOutline} title={card.element?ELEMENT_INFO[card.element].label:undefined}
      className={`${sz} border-2 ${theme.border} ${hasImg?playerGlow:theme.glow} rounded-xl bg-gradient-to-br ${hasImg?'':theme.bg} relative select-none overflow-hidden transition-all duration-200
        ${draggable?`cursor-grab active:cursor-grabbing active:scale-95 hover:scale-125 hover:z-20 hover:brightness-110 hover:-translate-y-1 ${hoverGlow}`:''}
        ${onClick&&!draggable?'cursor-zoom-in':''}
        ${isTarget?'target-pulse ring-2 ring-yellow-400 ring-offset-1 ring-offset-slate-900 cursor-pointer brightness-110':''}
        ${animClass}`}>
      {hasImg&&<CardImageLayer imageUrl={card.imageUrl} zoom={zoom} layer={isParallax?'bg':'both'} className="absolute inset-0 w-full h-full object-cover" tilt={tilt} interacting={interacting}/>}
      {hasImg&&<div className={`absolute inset-0 bg-gradient-to-t ${card.owner===1?'from-blue-900/50':'from-red-900/50'} to-transparent`}/>}
      {!hasImg&&tier==='strong'&&<div className={`absolute inset-0 opacity-10 ${card.owner===1?'bg-cyan-300':'bg-orange-300'}`}/>}
      {!hasImg&&<div className={`absolute inset-0 bg-gradient-to-br ${theme.bg}`}/>}
      <div className={`absolute inset-0 grid grid-cols-3 grid-rows-3 ${fs} p-0.5 ${isParallax&&!(zoom&&interacting&&tilt)?'parallax-num-idle':''}`}
        style={isParallax&&zoom&&interacting&&tilt?{transform:`translate(${tilt.ry*PARALLAX_BG_PX_PER_DEG}px,${-tilt.rx*PARALLAX_BG_PX_PER_DEG}px)`,transition:'transform 0.08s linear'}:undefined}>
        {GRID_KEYS.map((row,ri)=>row.map((key,ci)=>(
          <div key={`${ri}-${ci}`} className="flex items-center justify-center leading-none">
            {key?<span
              style={{textShadow:'0 0 6px #000,0 0 3px #000,0 1px 0 #000,0 -1px 0 #000'}}
              className={`font-black ${dispValues[key]<(dispBase?.[key]??dispValues[key])?'text-red-300':'text-white'}`}>
              {dispValues[key]}
            </span>
            :<span className={`font-bold ${hasImg?'hidden':theme.center}`}>{theme.sym}</span>}
          </div>
        )))}
      </div>
      {isParallax&&<CardImageLayer imageUrl={card.imageUrl} zoom={zoom} layer="fg" className="absolute inset-0 w-full h-full object-cover pointer-events-none" tilt={tilt} interacting={interacting}/>}
      <div className={`absolute bottom-0.5 right-1 ${zoom?'text-sm bottom-2 right-3':'text-[9px]'} font-bold opacity-50 ${card.owner===1?'text-blue-200':'text-red-200'}`}>{card.total}</div>
    </div>
  )
}

// ═══════════════════════════════════════════════════════════════════════════════
//  BOARD CELL
// ═══════════════════════════════════════════════════════════════════════════════
function Cell({r,c,card,currentPlayer,actionsLeft,myPlayer,onDragStart,onDrop,onCellClick,onZoom,animKey,ghost,violent,targeting,pushSource,game,onBoardTouchStart,compact=false,flip=false}){
  const[over,setOver]=useState(false)
  const corner=isCorner(r,c),dynBlocked=isDynBlock(game,r,c),blocked=corner||dynBlocked
  const isPushSource=targeting==='push'&&pushSource&&pushSource.r===r&&pushSource.c===c
  const validTarget=targeting?isValidPowerTarget(game,targeting,currentPlayer,r,c,pushSource):false
  const cellElement=game.cellElements?.[r]?.[c]
  const elementInfo=cellElement?ELEMENT_INFO[cellElement]:null
  const elementOutline=elementInfo&&!blocked?{outline:`3px solid ${elementInfo.color}`,outlineOffset:'-3px'}:undefined
  let bg=blocked?'bg-slate-900/70':(elementInfo?elementInfo.tint:' bg-transparent')
  if(!blocked){
    if(isPushSource)bg='ring-2 ring-fuchsia-400 shadow-[0_0_16px_rgba(217,70,239,0.55)]'
    else if(targeting){if(!validTarget)bg='opacity-40';if(validTarget&&!over)bg='ring-1 ring-yellow-500/50';if(validTarget&&over)bg='bg-yellow-400/20 ring-2 ring-yellow-400 shadow-[0_0_16px_rgba(234,179,8,0.55)]'}
    else if(over)bg='bg-yellow-400/15 ring-1 ring-yellow-400/40'
  }
  // In online play, only the locally-assigned player may drag a card, and only during their own turn
  const isMyTurn=myPlayer==null||myPlayer===currentPlayer
  const canDrag=!targeting&&isMyTurn&&card&&card.owner===currentPlayer&&(actionsLeft.moves>0||actionsLeft.attack>0)
  const borderColor=blocked?'border-slate-700/30':P1_ROWS.includes(r)?'border-blue-500/70':P2_ROWS.includes(r)?'border-red-500/70':'border-slate-300/50'
  const cellSz=compact?'w-[68px] h-[68px]':'w-[90px] h-[90px]'
  return(
    <div data-cell={`${r},${c}`} title={elementInfo?elementInfo.label:undefined}
      style={elementOutline}
      className={`${cellSz} rounded-xl border-2 ${borderColor} ${bg} flex items-center justify-center relative transition-all duration-100 overflow-hidden ${targeting&&validTarget?'cursor-pointer':''} ${violent?'anim-kill-shake':''}`}
      onDragOver={!blocked&&!targeting?e=>{e.preventDefault();setOver(true)}:undefined}
      onDragLeave={!blocked&&!targeting?()=>setOver(false):undefined}
      onDrop={!blocked&&!targeting?e=>{e.preventDefault();setOver(false);onDrop(e,r,c)}:undefined}
      onMouseEnter={targeting&&validTarget?()=>setOver(true):undefined}
      onMouseLeave={targeting&&validTarget?()=>setOver(false):undefined}
      onClick={targeting&&validTarget?()=>onCellClick(r,c):undefined}>
      {corner&&<span className="text-slate-600/60 text-base select-none">✕</span>}
      {dynBlocked&&<span className="text-rose-700/70 text-3xl select-none" title="Bloqué">⊘</span>}
      {!blocked&&ghost&&<CardFace card={ghost.card} small compact={compact} animClass={ghost.anim} flip={flip}/>}
      {!blocked&&!ghost&&card&&<CardFace card={card} small compact={compact} draggable={canDrag} onDragStart={e=>onDragStart(e,'board',r,c)} onTouchStart={canDrag?e=>onBoardTouchStart(e,'board',r,c):undefined} onClick={!targeting?e=>{e.stopPropagation();onZoom(card)}:undefined} animClass={animKey} isTarget={targeting&&validTarget&&!!card} flip={flip}/>}
      {violent&&<div className="absolute inset-0 anim-kill-flash pointer-events-none"/>}
    </div>
  )
}

// ═══════════════════════════════════════════════════════════════════════════════
//  POWER CARD DISPLAY
// ═══════════════════════════════════════════════════════════════════════════════
function PowerCardDisplay({type,onClick,isActive=false,animClass='',compact=false}){
  const info=POWER_INFO[type]
  const w=compact?'w-[48px]':'w-[76px]'
  const h=compact?'48px':'84px'
  const iconSz=compact?'text-base':'text-2xl'
  const nameSz=compact?'text-[7px]':'text-[9px]'
  return(
    <div onClick={onClick} style={{height:h}}
      className={`${w} border-2 ${info.border} ${info.glow} rounded-xl bg-gradient-to-br ${info.bg} flex flex-col items-center justify-center gap-0.5 p-1 cursor-pointer select-none transition-all duration-200 hover:scale-110 hover:brightness-110 active:scale-95 ${isActive?'ring-2 ring-yellow-400 ring-offset-1 ring-offset-slate-900 scale-105':''} ${animClass}`}>
      <span className={`${iconSz} leading-none`}>{info.icon}</span>
      <span className={`${nameSz} font-bold text-center text-slate-200 leading-tight px-0.5`}>{info.name}</span>
    </div>
  )
}

// ═══════════════════════════════════════════════════════════════════════════════
//  POWER BAR
// ═══════════════════════════════════════════════════════════════════════════════
// One compact power-card space per player (rendered inside that player's own
// hand section, next to their regular hand) rather than a single shared bar
// in the board area — each side manages its own power cards independently.
function PowerBar({game,player,isMyTurn,targeting,pushSource,onActivatePower,onCancelTargeting,compact=false}){
  const hand=game.powerCardHand[player]||[]
  const isActingPlayer=game.currentPlayer===player
  const canActivate=isActingPlayer&&isMyTurn
  // 'element' targeting belongs to the separate ElementCardBar widget, not this one.
  const isTargetingHere=!!targeting&&targeting!=='element'&&isActingPlayer
  const pad=compact?'px-1.5 py-1':'px-2.5 py-1.5'
  const gap=compact?'gap-1':'gap-1.5'
  const targetingLabel=targeting==='push'
    ?(pushSource?'Choisissez la case…':'Choisissez une carte adverse…')
    :'Cible…'
  return(
    <div className={`flex items-center justify-center ${gap} bg-black/40 border border-amber-900/40 rounded-xl ${pad} ${compact?'min-h-[40px]':'min-h-[52px]'}`}>
      {isTargetingHere?(
        <div className={`flex items-center ${gap}`}>
          <PowerCardDisplay type={targeting} isActive compact/>
          <div className="flex flex-col items-start gap-0.5">
            <span className="text-amber-300 text-[10px] font-bold animate-pulse leading-tight" style={CINZEL}>{POWER_INFO[targeting].icon} {targetingLabel}</span>
            <MedBtn onClick={onCancelTargeting} color="#a89484" icon={<X size={10}/>} className="!px-1.5 !py-0.5 !text-[10px]">Annuler</MedBtn>
          </div>
        </div>
      ):(
        <div className={`flex items-center ${gap} flex-wrap justify-center`}>
          {hand.map((type,i)=>(
            <PowerCardDisplay key={i} type={type} compact
              onClick={canActivate?()=>onActivatePower(type):undefined}/>
          ))}
          {hand.length===0&&<span className="text-slate-500 text-[10px]" style={CINZEL}>Aucune carte pouvoir</span>}
        </div>
      )}
    </div>
  )
}

// Mode Aventure only: the free per-turn element card. Two-step like Déplacement
// (see PowerBar) but the first step is choosing an axis via buttons instead of
// clicking an enemy card — once picked, any board cell click resolves it (see
// GameScreen's handleCellClick).
function ElementCardBar({game,player,isMyTurn,targeting,onActivate,onCancel,compact=false}){
  if(!game.adventureMode)return null
  const isActingPlayer=game.currentPlayer===player
  const canActivate=isActingPlayer&&isMyTurn&&!!game.elementCard
  const isTargetingHere=targeting==='element'&&isActingPlayer
  const info=game.elementCard?ELEMENT_INFO[game.elementCard]:null
  const pad=compact?'px-1.5 py-1':'px-2.5 py-1.5'
  const gap=compact?'gap-1':'gap-1.5'
  return(
    <div className={`flex items-center justify-center ${gap} bg-black/40 border border-amber-900/40 rounded-xl ${pad} ${compact?'min-h-[40px]':'min-h-[52px]'}`}>
      {isTargetingHere?(
        <div className={`flex items-center ${gap}`}>
          <span className="text-2xl leading-none">{info?.icon}</span>
          <div className="flex flex-col items-start gap-0.5">
            <span className="text-amber-300 text-[10px] font-bold animate-pulse leading-tight" style={CINZEL}>Choisissez une flèche…</span>
            <MedBtn onClick={onCancel} color="#a89484" icon={<X size={10}/>} className="!px-1.5 !py-0.5 !text-[10px]">Annuler</MedBtn>
          </div>
        </div>
      ):info?(
        <div onClick={canActivate?onActivate:undefined}
          className={`${compact?'w-[48px] h-[40px]':'w-[76px] h-[52px]'} rounded-xl border-2 flex flex-col items-center justify-center gap-0.5 select-none transition-all duration-200 ${canActivate?'cursor-pointer hover:scale-110 hover:brightness-110 active:scale-95':'opacity-60'}`}
          style={{borderColor:info.color,background:`linear-gradient(160deg, ${info.color}33, ${info.color}11)`}}>
          <span className={compact?'text-base leading-none':'text-2xl leading-none'}>{info.icon}</span>
          <span className={`${compact?'text-[7px]':'text-[9px]'} font-bold text-slate-200 leading-tight`}>{info.label}</span>
        </div>
      ):(
        <span className="text-slate-500 text-[10px]" style={CINZEL}>—</span>
      )}
    </div>
  )
}

// ═══════════════════════════════════════════════════════════════════════════════
//  LOADING SCREEN — preloads a set of images/audio before revealing the next
//  screen, so nothing pops in or plays silently-late. Used both for the
//  app-boot preload (menu backgrounds + menu music) and the per-match one
//  (card portraits, board) shown between choosing a match and playing it.
// ═══════════════════════════════════════════════════════════════════════════════
function LoadingScreen({onDone,images=ALL_MATCH_IMAGES,audio=[],sfx=[],title='Préparation du combat…',minDelayMs=1300}){
  const[progress,setProgress]=useState(0)
  useEffect(()=>{
    let cancelled=false,loaded=0
    const total=images.length+audio.length+sfx.length
    const bump=()=>{loaded++;if(!cancelled)setProgress(total?Math.round(loaded/total*100):100)}
    try{getCtx()}catch(e){} // warm up the WebAudio context so the first SFX isn't delayed
    const minDelay=new Promise(resolve=>setTimeout(resolve,minDelayMs))
    const tasks=[...images.map(src=>preloadImage(src).then(bump)),...audio.map(src=>preloadAudio(src).then(bump)),...sfx.map(src=>preloadSfxBuffer(src).then(bump))]
    Promise.all([Promise.all(tasks),minDelay]).then(()=>{if(!cancelled)onDone()})
    return()=>{cancelled=true}
  },[])
  return(
    <div className="min-h-screen relative flex flex-col items-center justify-center px-4 overflow-hidden">
      <div className="bg-charta fixed inset-0" aria-hidden="true"/>
      <div className="relative flex flex-col items-center gap-5 rounded-2xl px-8 py-10 border border-amber-900/40" style={{background:'rgba(8,5,2,0.82)'}}>
        <div className="loading-spin text-6xl" aria-hidden="true">⚔</div>
        <h2 className="charta-title text-2xl sm:text-3xl font-black tracking-wide text-center"
          style={{...CINZEL_DEC,
            background:'linear-gradient(115deg,#7a5c0a 0%,#ffe566 20%,#fff8dc 32%,#ffe566 44%,#c9a020 60%,#7a5c0a 100%)',
            backgroundSize:'250% auto',WebkitBackgroundClip:'text',WebkitTextFillColor:'transparent'}}>
          {title}
        </h2>
        <p className="text-slate-300 text-xs text-center" style={CINZEL}>Chargement des images et des sons</p>
        <div className="w-64 max-w-[60vw] h-2.5 rounded-full bg-black/50 border border-amber-900/40 overflow-hidden">
          <div className="h-full rounded-full bg-gradient-to-r from-amber-700 via-amber-400 to-amber-200 transition-all duration-200 ease-out" style={{width:`${progress}%`}}/>
        </div>
        <p className="text-amber-200/70 text-xs" style={CINZEL}>{progress}%</p>
      </div>
    </div>
  )
}

// ═══════════════════════════════════════════════════════════════════════════════
//  TUTORIAL — shown automatically on a player's first Solo vs IA match
// ═══════════════════════════════════════════════════════════════════════════════
const TUTORIAL_STEPS=[
  {icon:'👋',title:'Bienvenue !',text:"C'est votre première partie contre l'IA. Ce court tutoriel explique les règles et les actions — vous pouvez le passer à tout moment, le plateau reste visible derrière."},
  {icon:'🎲',title:'Le plateau',text:"On joue sur une grille de 5×5 cases. Les 4 coins (marqués d'une croix) sont bloqués. Votre camp est en haut du plateau, celui de l'IA en bas."},
  {icon:'🎴',title:'Vos cartes',text:`Chaque carte a un chiffre sur ses 8 faces (haut, bas, côtés, diagonales). Un deck contient entre 1 et 10 cartes pour ${DECK_MAX_POINTS} points maximum — le deck aléatoire par défaut en propose entre 6 et ${DECK_MAX_CARDS}, avec un mélange de cartes faibles, moyennes et puissantes.`},
  {icon:'✋',title:'Poser une carte',text:"Glissez une carte depuis votre main (en haut de l'écran) vers une case libre de votre camp. Une seule pose par tour."},
  {icon:'↔️',title:'Déplacer une carte',text:"Vous pouvez déplacer jusqu'à 2 cartes déjà en jeu, diagonales autorisées, en les faisant glisser vers une case adjacente libre."},
  {icon:'⚔️',title:'Attaquer',text:"Glissez une de vos cartes sur une carte adverse juste à côté (haut, bas, gauche ou droite — pas en diagonale) pour l'attaquer. Une seule attaque par tour."},
  {icon:'💥',title:'Le combat',text:"Lors d'une attaque, les faces qui se touchent perdent chacune 1 point. Si un chiffre tombe sous zéro, la carte est détruite."},
  {icon:'🃏',title:'Les pouvoirs',text:"La barre de pouvoirs propose des cartes spéciales gratuites, qui ne consomment pas vos actions normales : vous commencez avec 2 Barrage (bloquer définitivement une case vide) et 1 Rotation (faire tourner les chiffres d'une carte)."},
  {icon:'🏆',title:'Victoire',text:"Dès qu'un joueur n'a plus aucune carte, ni en main ni sur le plateau, la partie se termine et son adversaire gagne. Bonne chance !"},
]
const DECK_TUTORIAL_STEPS=[
  {icon:'🃏',title:'D\'où viennent les cartes ?',text:"Il n'est plus possible de créer des cartes à la main : toutes proviennent des boosters. Ouvrez-en un depuis la page Booster pour obtenir de nouvelles cartes."},
  {icon:'📦',title:'Votre collection',text:"Les cartes obtenues attendent dans votre collection, sur la page Booster, tant qu'elles ne sont pas assignées à un deck."},
  {icon:'➕',title:'Construire un deck',text:"Depuis la page Booster, choisissez un deck pour chaque carte de votre collection (bouton « Ajouter à un deck »). Un deck contient entre 1 et 10 cartes."},
  {icon:'⚖️',title:'Les limites',text:`Chaque deck a un total de ${DECK_MAX_POINTS} points maximum. Les cartes classiques sont plafonnées à ${CARD_MAX_POINTS} points ; les cartes rares de booster peuvent dépasser ce plafond individuel.`},
  {icon:'↔️',title:'Réorganiser',text:"Depuis l'éditeur d'un deck, vous pouvez retirer une carte (elle retourne dans votre collection) ou la déplacer vers un autre deck."},
  {icon:'⭐',title:'Deck par défaut',text:"Marquez un deck comme « par défaut » : c'est celui utilisé automatiquement en Partie Locale et Solo vs IA."},
]
function TutorialOverlay({onClose,steps=TUTORIAL_STEPS,finalLabel='Compris, jouer !'}){
  const[step,setStep]=useState(0)
  const s=steps[step]
  const isLast=step===steps.length-1
  return(
    <div className="fixed inset-0 z-40 flex items-end sm:items-center justify-center bg-black/70 backdrop-blur-sm px-4 pb-6 sm:pb-4">
      <div className="wood-btn rounded-2xl p-5 max-w-sm w-full flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <span className="text-amber-300 text-xs font-bold" style={CINZEL}>Tutoriel · {step+1}/{steps.length}</span>
          <button onClick={onClose} className="text-slate-300 hover:text-white text-xs">Passer ✕</button>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-3xl leading-none">{s.icon}</span>
          <h3 className="text-amber-200 font-black text-lg" style={CINZEL}>{s.title}</h3>
        </div>
        <p className="text-slate-200 text-sm leading-relaxed">{s.text}</p>
        <div className="flex items-center gap-2 mt-2">
          {step>0&&<MedBtn onClick={()=>setStep(v=>v-1)} color="#a89484" className="flex-1 justify-center">Précédent</MedBtn>}
          <MedBtn onClick={()=>isLast?onClose():setStep(v=>v+1)} color="#7cb87c" className="flex-1 justify-center">{isLast?finalLabel:'Suivant'}</MedBtn>
        </div>
      </div>
    </div>
  )
}

// Tracks an element's rendered width (e.g. the hand row) so layout math (how
// much cards need to overlap to fit) can react to the actual size instead of
// guessing from the viewport width — accounts for the `zoom` scaling
// GameScreen applies in compact mode. Measured with getBoundingClientRect in
// a layout effect (synchronous, right after the triggering render commits)
// rather than ResizeObserver, since ResizeObserver's callback only fires on
// an actual animation-frame/rendering pass, which some contexts throttle or
// suspend — deps should list whatever inputs actually change this element's
// width (here: compact, gameScale).
function useElementWidth(deps){
  const ref=useRef(null)
  const[width,setWidth]=useState(0)
  useLayoutEffect(()=>{
    setWidth(ref.current?.getBoundingClientRect().width||0)
  },deps)
  return[ref,width]
}

// ═══════════════════════════════════════════════════════════════════════════════
//  GAME SCREEN
// ═══════════════════════════════════════════════════════════════════════════════
function GameScreen({game,soundEnabled,myPlayer,isAI,onAction,onEndTurn,onHome,onQuit,onPowerAction,onElementAction,onSurrender,onTimeout,lastAnim,syncError,showTutorial,onTutorialClose,pseudo,opponent,canUndo,onUndo}){
  const[drag,setDrag]=useState(null)
  const[zoomedCard,setZoomedCard]=useState(null)
  const[anims,setAnims]=useState({})
  const[ghosts,setGhosts]=useState({})
  const[violentKeys,setViolentKeys]=useState({})
  const[targeting,setTargeting]=useState(null)
  // Only relevant mid-way through a 'push' power: the enemy card already
  // picked (step 1), waiting on an adjacent empty cell to shove it into (step 2).
  const[pushSource,setPushSource]=useState(null)
  const[confirmSurrender,setConfirmSurrender]=useState(false)
  const[confirmQuit,setConfirmQuit]=useState(false)
  const[gameScale,setGameScale]=useState(1)
  const[compact,setCompact]=useState(()=>window.innerWidth<640)
  // Reference width for how much room hand cards have to spread out in —
  // the hand row itself can't be measured directly for this (a flex row
  // with nowrap/no-shrink children just grows to fit its own content, so
  // measuring it would be circular: its size depends on the very overlap
  // margins we're trying to compute). The board grid, by contrast, sizes
  // from fixed cell dimensions regardless of hand length, so it's a stable
  // stand-in for "the design column width both the board and hands share."
  const[boardRef,boardWidth]=useElementWidth([compact,gameScale])
  const touchDragRef=useRef(null)
  const localGameRef=useRef(game)
  const myPlayerRef_=useRef(myPlayer)
  const targetingRef_=useRef(targeting)
  const cbRef=useRef({})
  const animTimersRef=useRef([])
  useEffect(()=>{localGameRef.current=game},[game])
  useEffect(()=>{myPlayerRef_.current=myPlayer},[myPlayer])
  useEffect(()=>{targetingRef_.current=targeting},[targeting])
  // Keep the screen from auto-locking during a match's think-time gaps —
  // GameScreen is only mounted while screen==='game', so mount/unmount here
  // exactly tracks entering/leaving a match.
  useEffect(()=>{
    if(!Capacitor.isNativePlatform())return
    KeepAwake.keepAwake().catch(()=>{})
    return()=>{KeepAwake.allowSleep().catch(()=>{})}
  },[])
  // Native hardware/gesture back button while a match is on screen — the
  // App-level listener (see App component) deliberately skips 'game' so this
  // one owns it instead, reusing the existing cancel-targeting/confirm-quit
  // UI rather than exiting or navigating away with no warning mid-match.
  useEffect(()=>{
    if(!Capacitor.isNativePlatform())return
    const subP=CapacitorApp.addListener('backButton',()=>{
      if(targeting){setTargeting(null);setPushSource(null);return}
      if(confirmSurrender){setConfirmSurrender(false);return}
      if(confirmQuit){setConfirmQuit(false);return}
      setConfirmQuit(true)
    })
    return()=>{subP.then(h=>h.remove())}
  },[targeting,confirmSurrender,confirmQuit])
  useEffect(()=>{
    const update=()=>{
      const w=window.innerWidth
      const c=w<640
      setCompact(c)
      // zoom only on compact mode: design width = 5×68 + 4×4 + 2×6 = 368
      setGameScale(c?Math.min(1,w/368):1)
    }
    update()
    window.addEventListener('resize',update)
    return()=>window.removeEventListener('resize',update)
  },[])
  const{board,players,currentPlayer,actionsLeft}=game
  // Player 1's placement zone (rows 0-1) is always the visual top and Player 2's
  // (rows 3-4) always the visual bottom, regardless of who's actually looking at
  // the screen — so a Player 1 viewer (always true in Solo vs IA, and true for
  // whichever online player joined as P1) was seeing their OWN side at the top
  // and the opponent at the bottom, backwards from the usual "you're always at
  // the bottom" convention. `flip` re-renders everything (board row/col order,
  // hand position, card value display) as if the viewer had walked around to
  // the other side of the table — real board coordinates never change, only
  // which visual slot each one lands in.
  const flip=myPlayer===1
  const isMyTurn=myPlayer===null||myPlayer===currentPlayer
  const canEndTurn=hasActedThisTurn(actionsLeft)
  const p1pts=playerPts(game,1),p2pts=playerPts(game,2)

  // Chime whenever it becomes the local player's turn — in Solo/Online this
  // only fires the instant currentPlayer switches TO the human's side (never
  // for the AI's or the opponent's own turn); in local hotseat (myPlayer is
  // null, so isMyTurn is always true) it fires on every currentPlayer switch,
  // which is exactly the useful cue there since both sides share one device.
  // Ref starts equal to the initial currentPlayer so the very first turn of a
  // fresh match doesn't chime — only actual turn changes do.
  const prevCurrentPlayerRef=useRef(currentPlayer)
  useEffect(()=>{
    if(currentPlayer!==prevCurrentPlayerRef.current&&isMyTurn&&!game.winner)snd('turn',soundEnabled)
    prevCurrentPlayerRef.current=currentPlayer
  },[currentPlayer])

  // ── Chess clock ─────────────────────────────────────────────────
  // Ticks purely for display + local timeout detection — the actual time
  // bank (game.clock/turnStartedAt) only ever changes in the synced state
  // itself when a turn ends (see advanceClock in App), so this never writes
  // to game state except by calling onTimeout once a clock hits zero.
  const[clockTick,setClockTick]=useState(Date.now())
  useEffect(()=>{
    if(game.winner||showTutorial)return
    const id=setInterval(()=>setClockTick(Date.now()),1000)
    return()=>clearInterval(id)
  },[game.winner,showTutorial])
  function remainingTime(p){
    const base=game.clock?.[p]??TURN_TIME_SECONDS
    if(p!==currentPlayer)return base
    const elapsed=Math.floor((clockTick-(game.turnStartedAt||clockTick))/1000)
    return Math.max(0,base-elapsed)
  }
  const timeoutFiredRef=useRef(false)
  useEffect(()=>{timeoutFiredRef.current=false},[currentPlayer,game.turn])
  useEffect(()=>{
    if(game.winner||showTutorial||timeoutFiredRef.current)return
    // Only the device that actually owns this clock declares the timeout —
    // local hotseat has no single owner (both seats share the same device),
    // and Solo/Adventure/the disguised online-fallback vs IA always run the
    // AI locally too, so `isAI` alone covers its (practically unreachable,
    // the AI acts within ~1s) clock the same way `myPlayer` covers a real
    // online opponent's — each client only ever declares ITS OWN timeout.
    if(!(myPlayer==null||myPlayer===currentPlayer||isAI))return
    if(remainingTime(currentPlayer)>0)return
    timeoutFiredRef.current=true
    onTimeout(currentPlayer)
  },[clockTick,currentPlayer,game.winner,showTutorial])

  function triggerAnim(r,c,cls,dur=420){
    const key=`${r},${c}`;setAnims(p=>({...p,[key]:cls}));setTimeout(()=>setAnims(p=>{const n={...p};delete n[key];return n}),dur)
  }
  // Central animation pipeline — driven by the parent, covers both human and AI actions.
  // Cards that die are rendered as a "ghost" snapshot since the board already nulled them out.
  // Timers are kept in a ref (not a useEffect cleanup) so a NEW action's effect run never
  // cancels a still-pending ghost/anim removal from a PREVIOUS action — cancelling it would
  // leave e.g. `ghosts[key]` stuck forever, permanently hiding any card later placed there.
  useEffect(()=>{
    if(!lastAnim)return
    lastAnim.cells.forEach(({r,c,ghost,anim,dur})=>{
      const key=`${r},${c}`
      if(ghost){
        setGhosts(p=>({...p,[key]:{card:ghost,anim}}))
        animTimersRef.current.push(setTimeout(()=>setGhosts(p=>{const n={...p};delete n[key];return n}),dur))
      }else{
        setAnims(p=>({...p,[key]:anim}))
        animTimersRef.current.push(setTimeout(()=>setAnims(p=>{const n={...p};delete n[key];return n}),dur))
      }
    })
    if(lastAnim.violent){
      const keys=lastAnim.cells.filter(c=>c.ghost).map(c=>`${c.r},${c.c}`)
      setViolentKeys(p=>{const n={...p};keys.forEach(k=>n[k]=true);return n})
      animTimersRef.current.push(setTimeout(()=>setViolentKeys(p=>{const n={...p};keys.forEach(k=>delete n[k]);return n}),700))
    }
  },[lastAnim])
  useEffect(()=>()=>animTimersRef.current.forEach(clearTimeout),[])
  function handleDragStart(e,from,...args){
    if(targeting)return
    e.dataTransfer.effectAllowed='move'
    let card=null
    if(from==='hand'){const[hi,pl]=args;card=game.players[pl].hand[hi];setDrag({from:'hand',handIdx:hi,player:pl})}
    if(from==='board'){const[r,c]=args;card=game.board[r][c];setDrag({from:'board',r,c})}
    if(card){
      const ghost=createDragGhost(card,flip)
      e.dataTransfer.setDragImage(ghost,85,85)
      requestAnimationFrame(()=>requestAnimationFrame(()=>{if(ghost.parentNode)document.body.removeChild(ghost)}))
    }
  }
  function handleDrop(e,r,c){
    if(!drag||targeting)return
    onAction({drag,targetR:r,targetC:c})
    setDrag(null)
  }
  function handleElementArrow(axis,idx){
    if(targeting!=='element'||!isMyTurn)return
    onElementAction(axis,idx)
    for(let i=0;i<5;i++){
      const rr=axis==='row'?idx:i,cc=axis==='row'?i:idx
      triggerAnim(rr,cc,'anim-power',500)
    }
    setTargeting(null);snd('power',soundEnabled)
  }
  function handleCellClick(r,c){
    if(!targeting||!isMyTurn)return
    if(targeting==='push'){
      if(!pushSource){
        if(!isValidPowerTarget(game,'push',currentPlayer,r,c))return
        setPushSource({r,c})
        return
      }
      if(!isValidPowerTarget(game,'push',currentPlayer,r,c,pushSource))return
      onPowerAction('push',pushSource.r,pushSource.c,r,c)
      triggerAnim(pushSource.r,pushSource.c,'anim-power',500);triggerAnim(r,c,'anim-power',500)
      setTargeting(null);setPushSource(null);snd('power',soundEnabled)
      return
    }
    if(!isValidPowerTarget(game,targeting,currentPlayer,r,c))return
    onPowerAction(targeting,r,c);triggerAnim(r,c,'anim-power',500);setTargeting(null);snd('power',soundEnabled)
  }
  // keep cbRef fresh every render (used by document touch listeners)
  cbRef.current.onAction=onAction

  function handleTouchStart(e,from,...args){
    if(targetingRef_.current)return
    const g=localGameRef.current;if(!g)return
    const cp=g.currentPlayer,al=g.actionsLeft
    const isMyT=myPlayerRef_.current===null||myPlayerRef_.current===cp
    if(!isMyT)return
    let card=null,dragInfo=null
    if(from==='hand'){
      const[hi,pl]=args
      if(al.placement<=0||pl!==cp)return
      card=g.players[pl].hand[hi];if(!card)return
      dragInfo={from:'hand',handIdx:hi,player:pl}
    }else if(from==='board'){
      const[r,c_]=args
      card=g.board[r][c_];if(!card||card.owner!==cp)return
      if(al.moves<=0&&al.attack<=0)return
      dragInfo={from:'board',r,c:c_}
    }
    if(!card||!dragInfo)return
    e.preventDefault()
    const touch=e.touches[0]
    const ghost=createDragGhost(card,flip)
    ghost.style.top=`${touch.clientY-85}px`
    ghost.style.left=`${touch.clientX-85}px`
    ghost.style.zIndex='9999'
    touchDragRef.current={drag:dragInfo,ghost}
    setDrag(dragInfo)
  }
  useEffect(()=>{
    const onMove=(e)=>{
      if(!touchDragRef.current?.ghost)return
      e.preventDefault()
      const t=e.touches[0]
      touchDragRef.current.ghost.style.top=`${t.clientY-85}px`
      touchDragRef.current.ghost.style.left=`${t.clientX-85}px`
    }
    const onEnd=(e)=>{
      if(!touchDragRef.current)return
      const{drag,ghost}=touchDragRef.current
      touchDragRef.current=null
      if(ghost?.parentNode)ghost.parentNode.removeChild(ghost)
      const t=e.changedTouches[0]
      const el=document.elementFromPoint(t.clientX,t.clientY)
      const cellEl=el?.closest('[data-cell]')
      if(cellEl&&drag){
        const[rv,cv]=cellEl.dataset.cell.split(',').map(Number)
        cbRef.current.onAction({drag,targetR:rv,targetC:cv})
      }
      setDrag(null)
    }
    document.addEventListener('touchmove',onMove,{passive:false})
    document.addEventListener('touchend',onEnd)
    document.addEventListener('touchcancel',onEnd)
    return()=>{
      document.removeEventListener('touchmove',onMove)
      document.removeEventListener('touchend',onEnd)
      document.removeEventListener('touchcancel',onEnd)
    }
  },[])
  // Tailwind can't statically see classes built from a template string like
  // `bg-${color}-900/50` — they never made it into the compiled CSS, so these
  // badges rendered with no color at all. Use a lookup of complete class
  // strings instead. Dark parchment chip + colored border/text, matching the
  // wood/amber panels used everywhere else on the site instead of flat
  // Tailwind fill colors.
  const ACTION_BADGE_COLOR={green:'border-emerald-500/70 text-emerald-300',yellow:'border-amber-400/70 text-amber-300',red:'border-red-500/70 text-red-300'}
  const badge=(label,count,color)=>`px-2.5 py-1 rounded-full text-xs font-bold border ${count>0?ACTION_BADGE_COLOR[color]:'border-slate-700/50 text-slate-500'}`

  // Render function (not a component) — avoids remount-on-render which kills drag events
  const renderHand=(player,canDrag)=>{
    const isP1=player===1
    const activeColor=isP1?'text-blue-400':'text-red-400'
    const pts=isP1?p1pts:p2pts
    // Show the logged-in player's pseudo on their own hand (Solo vs IA: always P1;
    // online: whichever side myPlayer is). Local hotseat has no single "you" — both
    // sides are physically shared on one device — so it keeps J1/J2. Online, the
    // opponent's pseudo (when known — anonymous opponents have none) comes from the
    // room's host/guest identity captured at match start.
    const isYou=myPlayer!=null&&player===myPlayer
    // A disguised online-matchmaking-fallback match (see handleAIFallbackStart
    // in App) seeds `opponent` with a fake pseudo even though isAI is true —
    // in that case skip the Bot icon/"IA" badge entirely and show the fake
    // name like a real online opponent, that's the whole point of the disguise.
    const label=isAI&&!isP1&&!opponent?.pseudo
      ?<span className="flex items-center gap-1"><Bot size={11}/>IA</span>
      :isYou&&pseudo?pseudo
      :(!isYou&&myPlayer!=null&&opponent?.pseudo)?opponent.pseudo
      :(isP1?'J1':'J2')
    return(
      <div className="game-hand-section flex flex-col items-center gap-1.5">
        <div className="flex items-center justify-center gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            {currentPlayer===player&&<span className="w-2 h-2 rounded-full bg-green-400 animate-pulse inline-block"/>}
            <span className={`${activeColor} text-xs font-bold drop-shadow-[0_1px_3px_rgba(0,0,0,0.9)]`} style={CINZEL}>{label} · {pts} pts</span>
            {(()=>{
              const t=remainingTime(player)
              const low=currentPlayer===player&&t<=15
              return(
                <span className={`flex items-center gap-0.5 text-xs font-bold tabular-nums drop-shadow-[0_1px_3px_rgba(0,0,0,0.9)] ${low?'text-red-400 animate-pulse':'text-slate-300'}`}>
                  <Clock size={11}/>{fmtClock(t)}
                </span>
              )
            })()}
          </div>
          <PowerBar game={game} player={player} isMyTurn={isMyTurn} targeting={targeting} pushSource={pushSource} onActivatePower={type=>{setTargeting(type);setPushSource(null)}} onCancelTargeting={()=>{setTargeting(null);setPushSource(null)}} compact={compact}/>
          <ElementCardBar game={game} player={player} isMyTurn={isMyTurn} targeting={targeting} onActivate={()=>{setTargeting('element');setPushSource(null)}} onCancel={()=>setTargeting(null)} compact={compact}/>
        </div>
        <div className={`game-hand-cards flex ${compact?'gap-1.5':'gap-3'} justify-start flex-nowrap overflow-x-auto scrollbar-hide max-w-full px-1 py-4`}>
          {(()=>{
            // Beyond 6 cards, a compact (phone) hand fans/overlaps instead of
            // relying purely on horizontal scroll — still scrollable as a
            // fallback, but the overlap alone gets most hands to fit on
            // screen without needing to scroll at all. The overlap amount is
            // derived from the board's measured width (boardWidth) — the
            // hand row itself can't be used as the reference (a nowrap flex
            // row of no-shrink cards just grows to fit its own content, so
            // measuring it would be circular) — so a 7-card hand barely
            // overlaps while a 10-card hand overlaps just enough to use the
            // same column width as the board, clamped to keep a minimum
            // clickable sliver of each covered card visible, and falling
            // back to a fixed overlap before the first measurement lands.
            const handLen=players[player]?.hand?.length||0
            const cardW=64,gapPx=6,minVisible=22
            const overlapActive=compact&&handLen>6
            let overlapMargin=0
            if(overlapActive){
              overlapMargin=boardWidth
                ?Math.min(0,Math.max((boardWidth-handLen*cardW)/(handLen-1)-gapPx,-(cardW-minVisible)))
                :-26
            }
            return(players[player]?.hand??[]).map((card,i)=>{
              const marginLeft=overlapMargin<0&&i>0?`${overlapMargin}px`:undefined
              return(
                <div key={card.id} className="anim-idle shrink-0 relative" style={{animationDelay:`${i*0.18}s`,marginLeft}}>
                  <CardFace card={card} compact={compact} draggable={canDrag} onDragStart={e=>handleDragStart(e,'hand',i,player)} onTouchStart={canDrag?e=>handleTouchStart(e,'hand',i,player):undefined} onClick={e=>{e.stopPropagation();setZoomedCard(card)}} flip={flip}/>
                </div>
              )
            })
          })()}
          {!(players[player]?.hand?.length)&&<span className={`text-slate-600 text-xs flex items-center justify-center border-2 border-dashed border-slate-700/40 rounded-xl ${compact?'w-[64px] h-[64px]':'w-[118px] h-[118px]'}`}>vide</span>}
        </div>
      </div>
    )
  }

  return(
    <div className="game-outer min-h-screen overflow-y-auto relative">
      <div className="bg-charta fixed inset-0 -z-10"/>
      <CardZoomOverlay card={zoomedCard} onClose={()=>setZoomedCard(null)} renderCard={(c,t)=><CardFace card={c} zoom flip={flip} tilt={t.tilt} interacting={t.interacting}/>}/>
      {showTutorial&&<TutorialOverlay onClose={onTutorialClose}/>}
      <BackButton onClick={()=>{game.winner?onHome():setConfirmQuit(true)}} compact className="absolute top-3 left-3 z-10">Menu</BackButton>
      {confirmQuit&&(
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/70 backdrop-blur-sm px-4">
          <div className="wood-btn rounded-2xl p-5 max-w-sm w-full flex flex-col gap-3 text-center">
            <h3 className="text-amber-200 font-black text-lg" style={CINZEL}>Quitter la partie ?</h3>
            <p className="text-slate-200 text-sm leading-relaxed">La partie n'est pas terminée. Quitter maintenant compte comme une capitulation.</p>
            <div className="flex items-center gap-2 mt-2">
              <MedBtn onClick={()=>setConfirmQuit(false)} color="#a89484" className="flex-1 justify-center">Annuler</MedBtn>
              <MedBtn onClick={()=>{setConfirmQuit(false);onQuit()}} color="#ef4444" className="flex-1 justify-center">Capituler et quitter</MedBtn>
            </div>
          </div>
        </div>
      )}
      {syncError&&(
        <div className="fixed top-0 left-0 right-0 z-30 bg-red-900/95 text-red-100 text-xs text-center pb-1.5 px-10" style={{paddingTop:'calc(0.375rem + env(safe-area-inset-top, 0px))'}}>
          ⚠ Synchronisation en ligne interrompue : {syncError}
        </div>
      )}
      <div className={`game-inner flex flex-col items-center ${compact?'gap-2 pt-14 pb-2':'gap-3 py-4'} px-2`} style={{zoom:gameScale,transformOrigin:'top center'}}>

        {/* Top hand — Player 2, unless a Player 1 viewer is flipped to the bottom */}
        {flip
          ?renderHand(2,currentPlayer===2&&isMyTurn&&actionsLeft.placement>0&&!targeting&&!isAI)
          :renderHand(1,currentPlayer===1&&isMyTurn&&actionsLeft.placement>0&&!targeting)}

        {/* Board + controls */}
        <div className={`game-board-area flex flex-col items-center ${compact?'gap-1.5':'gap-2'}`}>
          <div className="flex gap-2 bg-black/40 border border-amber-900/40 rounded-full px-2 py-1">
            <span className={badge('Pose',actionsLeft.placement,'green')} style={CINZEL}>Pose {actionsLeft.placement}</span>
            <span className={badge('Dépl',actionsLeft.moves,'yellow')} style={CINZEL}>Dépl {actionsLeft.moves}</span>
            <span className={badge('Att',actionsLeft.attack,'red')} style={CINZEL}>Att {actionsLeft.attack}</span>
          </div>
          {(()=>{
            const order=flip?[4,3,2,1,0]:[0,1,2,3,4]
            const showArrows=targeting==='element'
            const gapCls=compact?'gap-1':'gap-1.5'
            const arrowThick=compact?18:24
            const cellPx=compact?68:90
            const arrowBtn='flex items-center justify-center rounded-md bg-purple-600/70 hover:bg-purple-500 active:scale-90 transition-all text-white shrink-0'
            return(
              <div className="grid" style={{gridTemplateColumns:`${showArrows?arrowThick:0}px auto`,gridTemplateRows:`${showArrows?arrowThick:0}px auto`}}>
                <div/>
                {showArrows?(
                  <div className={`flex ${gapCls} ${compact?'px-1.5':'px-2.5'}`}>
                    {order.map(c=>(
                      <button key={c} onClick={()=>handleElementArrow('col',c)} title="Couvrir cette colonne"
                        className={arrowBtn} style={{width:cellPx,height:arrowThick}}>
                        <ArrowDown size={compact?12:16}/>
                      </button>
                    ))}
                  </div>
                ):<div/>}
                {showArrows?(
                  <div className={`flex flex-col ${gapCls} ${compact?'py-1.5':'py-2.5'}`}>
                    {order.map(r=>(
                      <button key={r} onClick={()=>handleElementArrow('row',r)} title="Couvrir cette ligne"
                        className={arrowBtn} style={{width:arrowThick,height:cellPx}}>
                        <ArrowRight size={compact?12:16}/>
                      </button>
                    ))}
                  </div>
                ):<div/>}
                <div ref={boardRef} className={`grid grid-cols-5 ${compact?'gap-1 p-1.5':'gap-1.5 p-2.5'} rounded-2xl border transition-all ${targeting?'border-purple-600/60 shadow-[0_0_20px_rgba(147,51,234,0.2)]':'border-amber-900/40'}`}
                  style={{backgroundImage:'url(/images/plateau.jpg)',backgroundSize:'cover',backgroundPosition:'center'}}>
                  {order.map(r=>order.map(c=>(
                    <Cell key={`${r}-${c}`} r={r} c={c} card={board[r][c]} currentPlayer={currentPlayer} actionsLeft={actionsLeft} myPlayer={myPlayer}
                      onDragStart={handleDragStart} onDrop={handleDrop} onCellClick={handleCellClick} onZoom={setZoomedCard}
                      animKey={anims[`${r},${c}`]||''} ghost={ghosts[`${r},${c}`]} violent={!!violentKeys[`${r},${c}`]}
                      targeting={targeting} pushSource={pushSource} game={game} onBoardTouchStart={handleTouchStart} compact={compact} flip={flip}/>
                  )))}
                </div>
              </div>
            )
          })()}
          <div className="flex items-center gap-3 flex-wrap justify-center">
            <span className={`text-sm font-bold drop-shadow-[0_1px_3px_rgba(0,0,0,0.9)] ${currentPlayer===1?'text-blue-400':'text-red-400'}`} style={CINZEL}>
              Tour — {isAI&&currentPlayer===2?<span className="flex items-center gap-1.5"><Bot size={14} className="inline"/> IA réfléchit… <span className="animate-pulse">▪▪▪</span></span>:`Joueur ${currentPlayer}`}
              {!isAI&&myPlayer&&myPlayer!==currentPlayer&&<span className="text-slate-500 font-normal ml-2">(en attente…)</span>}
            </span>
            {isMyTurn&&canUndo&&!targeting&&!(isAI&&currentPlayer===2)&&(
              <MedBtn onClick={onUndo} color="#a89484" icon={<RefreshCw size={11}/>} className="!px-2 !py-1 !text-xs" title="Annuler votre dernière action">Annuler</MedBtn>
            )}
            {isMyTurn&&!targeting&&!(isAI&&currentPlayer===2)&&(
              <MedBtn onClick={onEndTurn} disabled={!canEndTurn}
                title={canEndTurn?undefined:'Effectuez au moins une action (pose, déplacement ou attaque) avant de terminer votre tour.'}
                color="#7cb87c" className="!px-3.5 !py-1.5 !text-sm">Fin du tour ▶</MedBtn>
            )}
            {isMyTurn&&!canEndTurn&&!targeting&&!(isAI&&currentPlayer===2)&&(
              <span className="text-amber-400/80 text-xs drop-shadow-[0_1px_3px_rgba(0,0,0,0.9)]">Effectuez au moins une action pour terminer le tour.</span>
            )}
            {!(isAI&&currentPlayer===2)&&(
              confirmSurrender?(
                <span className="flex items-center gap-1.5">
                  <span className="text-slate-300 text-xs drop-shadow-[0_1px_3px_rgba(0,0,0,0.9)]">Capituler ?</span>
                  <MedBtn onClick={()=>{onSurrender(myPlayer??currentPlayer);setConfirmSurrender(false)}} color="#ef4444" className="!px-2 !py-1 !text-xs">Oui</MedBtn>
                  <MedBtn onClick={()=>setConfirmSurrender(false)} color="#a89484" className="!px-2 !py-1 !text-xs">Non</MedBtn>
                </span>
              ):(
                <MedBtn onClick={()=>setConfirmSurrender(true)} color="#a89484" icon={<Flag size={11}/>} className="!px-2 !py-1 !text-xs">Cap.</MedBtn>
              )
            )}
          </div>
        </div>

        {/* Bottom hand — Player 1, unless flipped (then Player 2 goes to the bottom) */}
        {flip
          ?renderHand(1,currentPlayer===1&&isMyTurn&&actionsLeft.placement>0&&!targeting)
          :renderHand(2,currentPlayer===2&&isMyTurn&&actionsLeft.placement>0&&!targeting&&!isAI)}

      </div>
    </div>
  )
}

// ═══════════════════════════════════════════════════════════════════════════════
//  MENU / RULES / LOBBY / GAMEOVER
// ═══════════════════════════════════════════════════════════════════════════════
const CINZEL_DEC = {fontFamily:"'Cinzel Decorative', serif"}
const CINZEL     = {fontFamily:"'Cinzel', serif"}

function MenuBtn({onClick, icon, color, children, delay}){
  return(
    <button onClick={onClick}
      className="wood-btn menu-fade-up w-full flex items-center justify-center gap-3 px-5 py-3.5 sm:py-3 rounded-lg select-none cursor-pointer"
      style={{...CINZEL, fontSize:'0.88rem', letterSpacing:'0.08em', animationDelay:delay, color,
        textShadow:'0 1px 2px rgba(0,0,0,0.85)'}}>
      {icon}<span>{children}</span>
    </button>
  )
}

// Unified "back" button — same look on every screen (menu, deck builder, in-game, etc.)
function BackButton({onClick, children='Menu', compact=false, disabled=false, className=''}){
  return(
    <button onClick={onClick} disabled={disabled}
      className={`wood-btn inline-flex items-center gap-2 rounded-lg select-none ${disabled?'opacity-40 cursor-not-allowed':'cursor-pointer'} ${compact?'px-2.5 py-1.5 text-xs':'px-4 py-2 text-sm'} ${className}`}
      style={{...CINZEL, letterSpacing:'0.06em', color:'#e8c766',
        textShadow:'0 1px 2px rgba(0,0,0,0.85)'}}>
      <Home size={compact?14:16}/><span>{children}</span>
    </button>
  )
}

// Small medieval-styled action button reused across the Deck Builder
function MedBtn({onClick, icon, color='#c9a020', children, className='', disabled=false, title, as='button'}){
  const Tag = as
  // Long labels wrapping to two lines were getting crowded against the
  // wood-plank artwork's beveled top/bottom edge at the default padding —
  // shrink the font and add vertical breathing room once text crosses a
  // rough single-line comfortable length.
  const long=typeof children==='string'&&children.length>16
  return(
    <Tag onClick={onClick} title={title} disabled={as==='button'?disabled:undefined}
      className={`wood-btn inline-flex items-center justify-center gap-2 rounded-lg select-none ${disabled?'opacity-40 cursor-not-allowed':'cursor-pointer'} ${className}`}
      style={{...CINZEL, fontSize:long?'0.72rem':'0.8rem', letterSpacing:'0.06em', lineHeight:1.25, padding:long?'0.75rem 1.2rem':'0.55rem 1.1rem', color,
        textShadow:'0 1px 2px rgba(0,0,0,0.85)'}}>
      {icon}{children&&<span>{children}</span>}
    </Tag>
  )
}

// Fixed (non-random-per-render) ember field for the menu background —
// positions/timings are hand-spread via index math so the layout never jumps on re-render.
const MENU_EMBERS = Array.from({length:18},(_,i)=>({
  left: (i*53.7)%100,
  size: 3+(i%4)*2.2,
  duration: 8+(i%6)*1.6,
  delay: -(i*1.7),
  drift: (i%2===0?1:-1)*(12+(i%3)*10),
}))

function MenuIconBtn({onClick, icon, label, color, delay, title}){
  return(
    <button onClick={onClick} title={title}
      className="menu-fade-up flex-1 min-w-0 flex flex-col items-center gap-1 py-2 rounded-lg transition-all duration-200 hover:scale-110 active:scale-90 select-none cursor-pointer"
      style={{animationDelay:delay}}>
      <span className="wood-btn w-10 h-10 flex items-center justify-center rounded-full" style={{color}}>
        {icon}
      </span>
      <span className="text-[10px] font-bold tracking-wide truncate max-w-full" style={{...CINZEL, color}}>{label}</span>
    </button>
  )
}

// Shared bottom icon nav — used by the main menu, Deck Builder and Booster screens
// so switching between these sections never requires a trip back through the menu.
// Fixed to the bottom of the viewport on every screen that uses it, so it's
// always reachable without scrolling — like a native app's tab bar.
function BottomNav({onPlay,onDeckBuilder,onBooster,onAccount,onShop,onSocial,unreadCount=0,user,className=''}){
  return(
    <div className={`fixed inset-x-0 z-20 mx-auto w-[calc(100%-1.5rem)] max-w-md flex items-stretch justify-around gap-1 px-2 py-2 rounded-2xl border border-amber-900/50 ${className}`}
      style={{background:'linear-gradient(135deg,rgba(10,7,3,0.85),rgba(20,13,5,0.82))', boxShadow:'0 4px 20px rgba(0,0,0,0.55), inset 0 1px 0 rgba(255,255,255,0.05)',
        bottom:'max(0.75rem, env(safe-area-inset-bottom))'}}>
      <MenuIconBtn onClick={onPlay}    icon={<Play size={18}/>}    label="Jouer" color="#7cb87c"/>
      {user
        ?<MenuIconBtn onClick={onDeckBuilder} icon={<Layers size={18}/>} label="Decks" color="#34d399"/>
        :<MenuIconBtn onClick={onAccount} icon={<Lock size={16}/>} label="Decks" color="#64748b"/>
      }
      {user
        ?<MenuIconBtn onClick={onBooster} icon={<Gift size={18}/>} label="Booster" color="#f472b6"/>
        :<MenuIconBtn onClick={onAccount} icon={<Lock size={16}/>} label="Booster" color="#64748b"/>
      }
      <MenuIconBtn onClick={onShop}    icon={<Store size={18}/>}    label="Boutique" color="#f59e0b"/>
      {user
        ?<MenuIconBtn onClick={onSocial} icon={<Users size={18}/>} label="Amis" color="#c084fc"/>
        :<MenuIconBtn onClick={onAccount} icon={<Lock size={16}/>} label="Amis" color="#64748b"/>
      }
      <MenuIconBtn onClick={onAccount} icon={<UserCircle size={18}/>} label={user?'Compte':'Connexion'} color="#38bdf8" title={user?(user.displayName||user.email):undefined}/>
    </div>
  )
}

// Small fixed coin balance badge, reused on any screen where coins are earned/spent.
// Sits below the sound toggle (also fixed top-right) so the two never overlap.
function CoinBadge({coins,onClick}){
  const[displayCoins,setDisplayCoins]=useState(coins)
  const[pulse,setPulse]=useState(false)
  const prevRef=useRef(coins)
  useEffect(()=>{
    const from=prevRef.current,to=coins
    if(from===to)return
    prevRef.current=to
    setPulse(false);requestAnimationFrame(()=>setPulse(true)) // restart the animation even if it's already mid-run
    const duration=600,start=performance.now()
    let raf
    const step=(now)=>{
      const p=Math.min(1,(now-start)/duration)
      const eased=1-Math.pow(1-p,3)
      setDisplayCoins(Math.round(from+(to-from)*eased))
      if(p<1)raf=requestAnimationFrame(step)
    }
    raf=requestAnimationFrame(step)
    const clearPulse=setTimeout(()=>setPulse(false),650)
    return()=>{cancelAnimationFrame(raf);clearTimeout(clearPulse)}
  },[coins])
  return(
    <button onClick={onClick} title="Boutique"
      className={`wood-btn fixed top-14 right-3 z-20 flex items-center gap-1.5 px-3 py-1.5 rounded-lg cursor-pointer ${pulse?'coin-badge-pulse':''}`}
      style={{color:'#fbbf24',top:'calc(3.5rem + env(safe-area-inset-top, 0px))'}}>
      <Coins size={15} className={pulse?'coin-flip':''}/><span className="font-bold text-sm tabular-nums" style={CINZEL}>{displayCoins}</span>
    </button>
  )
}

function MenuScreen({onLocal,onAI,onOnline,onPlay,onDeckBuilder,onAccount,onBooster,onShop,onSocial,unreadCount,user,coins}){
  return(
    <div className="bg-charta menu-screen relative flex flex-col items-center gap-4 px-4 overflow-hidden">

      <CoinBadge coins={coins} onClick={onShop}/>
      <div className="menu-embers" aria-hidden="true">
        {MENU_EMBERS.map((e,i)=>(
          <span key={i} className="menu-ember" style={{
            left:`${e.left}%`, width:e.size, height:e.size,
            animationDuration:`${e.duration}s`, animationDelay:`${e.delay}s`,
            '--drift':`${e.drift}px`,
          }}/>
        ))}
      </div>
      <div className="menu-vignette-pulse" aria-hidden="true"/>

      <div className="relative z-10 flex-1 flex flex-col items-center justify-center gap-8 sm:gap-10 w-full">
        <div className="text-center menu-fade-up" style={{animationDelay:'0s'}}>
          <h1 className="charta-title text-5xl sm:text-6xl font-black tracking-wide leading-tight"
            style={{...CINZEL_DEC,
              background:'linear-gradient(115deg,#7a5c0a 0%,#ffe566 20%,#fff8dc 32%,#ffe566 44%,#c9a020 60%,#7a5c0a 100%)',
              backgroundSize:'250% auto',
              WebkitBackgroundClip:'text',WebkitTextFillColor:'transparent'}}>
            Charta Logica
          </h1>
          <div className="text-amber-600/70 text-base sm:text-lg tracking-widest mt-1 select-none">⸺⸺ ✦ ⸺⸺</div>
          <p className="inline-block mt-2 px-3 py-1 rounded-full text-slate-100 text-[13px] sm:text-sm tracking-[0.06em] bg-black/45 border border-amber-700/40 shadow-[0_2px_10px_rgba(0,0,0,0.5)]"
            style={CINZEL}>Jeu de cartes tactique · 2 joueurs</p>
        </div>

        <div className="flex flex-col gap-3 w-full max-w-[17rem] sm:w-64">
          <MenuBtn onClick={onAI}     icon={<Bot   size={16}/>} color="#a78bfa" delay="0.05s">Solo vs IA</MenuBtn>
          <MenuBtn onClick={onLocal}  icon={<Users size={16}/>} color="#60a5fa" delay="0.10s">Partie Locale</MenuBtn>
          {/* Mode Aventure masqué du menu — la feature n'est pas complète, voir CLAUDE.md */}
          {user
            ?<MenuBtn onClick={onOnline} icon={<Wifi size={16}/>} color="#c084fc" delay="0.15s">Partie en Ligne</MenuBtn>
            :<MenuBtn onClick={onAccount} icon={<Lock size={16}/>} color="#64748b" delay="0.15s">Partie en Ligne</MenuBtn>
          }
        </div>
      </div>

      <BottomNav onPlay={onPlay} onDeckBuilder={onDeckBuilder} onBooster={onBooster} onAccount={onAccount} onShop={onShop} onSocial={onSocial} unreadCount={unreadCount} user={user}/>
    </div>
  )
}
function RulesScreen({onBack,user,onPlay,onDeckBuilder,onBooster,onAccount,onShop,onSocial,unreadCount}){
  const S=[
    ['🎴 Les cartes',`Chaque carte a un chiffre sur chacune de ses 8 faces (haut, bas, les côtés, et les diagonales). Un deck contient entre 1 et 10 cartes de votre collection, pour un total de ${DECK_MAX_POINTS} points maximum — le deck aléatoire par défaut en propose entre 6 et ${DECK_MAX_CARDS}, avec un mélange de cartes faibles, moyennes et puissantes. Vos cartes s'obtiennent en ouvrant des boosters depuis la page Booster ; les portraits s'y ajoutent aléatoirement (d'autres s'achètent dans la Boutique).`],
    ['🎲 Le plateau','On joue sur une grille de 5 cases sur 5. Les 4 coins sont bloqués : personne ne peut y poser de carte. Vous démarrez en haut du plateau, votre adversaire en bas.'],
    ['⚡ Pendant votre tour','À chaque tour, vous pouvez poser une carte depuis votre main dans votre camp, déplacer deux cartes déjà en jeu (les déplacements en diagonale sont autorisés), et attaquer une fois une carte adverse juste à côté de la vôtre (seulement en haut, en bas, à gauche ou à droite — pas en diagonale). Vos pouvoirs spéciaux sont gratuits et ne comptent pas dans ces actions.'],
    ['💥 Le combat','Quand vous attaquez une carte voisine, vos deux cartes s\'affrontent sur les faces qui se touchent : chacune y perd 1 point. Si un chiffre tombe sous zéro, la carte est détruite.'],
    ['🃏 Les pouvoirs','En plus de vos cartes classiques, vous disposez de pouvoirs gratuits, à utiliser quand vous le souhaitez : vous commencez la partie avec 2 cartes Barrage (bloque définitivement une case vide du plateau), 1 carte Rotation (fait tourner les chiffres d\'une carte) et 1 carte Déplacement (pousse une carte adverse vers une case adjacente vide).'],
    ['⚗️ L\'alchimie',`Sur la page Booster, sacrifiez des cartes de votre collection pour en améliorer une (${ALCHEMY_COST} pièces) : 2 communes + 1 peu commune pour tenter d'améliorer une carte peu commune, ou 2 communes + 2 peu communes + 1 rare pour une carte rare. Le résultat est garanti plus fort qu'avant (mais reste le plus souvent dans la même rareté), avec une chance non négligeable que la fusion échoue et détruise les cartes sacrifiées sans rien donner en retour.`],
    ['🤖 Face à l\'ordinateur','En mode Solo, votre adversaire est joué par une intelligence artificielle : elle pose, déplace, attaque et utilise ses pouvoirs toute seule.'],
    ['🧭 Mode Aventure','Un mode Solo vs IA à règles modifiées : chaque carte reçoit un élément aléatoire (Eau, Feu, Terre ou Air), affiché dans son coin. Une carte ne peut être posée que sur une case vide d\'élément ou déjà marquée du même élément — une case dont l\'élément ne correspond pas reste interdite à la pose (mais pas au déplacement). Chaque tour, vous recevez une carte élément gratuite : choisissez une ligne ou une colonne entière du plateau, elle en sera marquée pour toutes les poses futures.'],
    ['🏆 Comment gagner','Dès qu\'un joueur n\'a plus aucune carte, ni en main ni sur le plateau, la partie s\'arrête et son adversaire remporte la victoire.'],
  ]
  return(
    <div className="relative min-h-screen">
      <div className="bg-charta fixed inset-0" aria-hidden="true"/>
      <div className="relative scrollbar-hide min-h-screen overflow-y-auto py-8 pb-28 px-4 flex flex-col items-center">
        <div className="max-w-lg w-full">
          <BackButton onClick={onBack} className="mb-6">Menu</BackButton>
          <h2 className="text-3xl font-black mb-5" style={{...CINZEL_DEC,background:'linear-gradient(to bottom,#ffe566,#c9a020)',WebkitBackgroundClip:'text',WebkitTextFillColor:'transparent',filter:'drop-shadow(0 1px 10px rgba(0,0,0,1))'}}>Règles du jeu</h2>
          {S.map(([t,d])=>(
            <div key={t} className="rounded-xl p-4 mb-3 border border-amber-900/40" style={{background:'rgba(8,5,2,0.78)'}}>
              <h3 className="text-amber-300 font-bold mb-1" style={CINZEL}>{t}</h3>
              <p className="text-slate-300 text-sm leading-relaxed">{d}</p>
            </div>
          ))}
        </div>
      </div>
      <BottomNav onPlay={onPlay} onDeckBuilder={onDeckBuilder} onBooster={onBooster} onAccount={onAccount} onShop={onShop} onSocial={onSocial} unreadCount={unreadCount} user={user}/>
    </div>
  )
}

// ═══════════════════════════════════════════════════════════════════════════════
//  LEGAL — Terms of Service (CGU) and Privacy Policy
//  Drafted from an actual audit of what the app stores (Firebase Auth, the
//  Realtime Database paths in firebase.js, and the localStorage keys in this
//  file) — not boilerplate. Still: this is a starting draft, not legal advice.
//  Have it reviewed by a qualified professional before a real Play Store
//  submission, and fill in the bracketed placeholders (legal form, address,
//  SIRET) once the publishing entity is registered.
// ═══════════════════════════════════════════════════════════════════════════════
const LEGAL_LAST_UPDATED='17 juillet 2026'
const LEGAL_PUBLISHER='Linereve'
const LEGAL_CONTACT='thodalf@gmail.com'
const LEGAL_APP='Charta Logica'

const CGU_SECTIONS=[
  ['1. Objet',
    `Les présentes Conditions Générales d'Utilisation (« CGU ») régissent l'accès et l'utilisation de l'application ${LEGAL_APP} (le « Service »), un jeu de cartes tactique à deux joueurs, éditée par ${LEGAL_PUBLISHER}. En créant un compte ou en utilisant le Service, vous acceptez sans réserve les présentes CGU. Si vous ne les acceptez pas, veuillez ne pas utiliser le Service.`],
  ['2. Éditeur',
    `Le Service est édité par ${LEGAL_PUBLISHER} EURL, C/O DIGIDOM 10 RUE DE PENTHIEVRE 75008 PARIS, SIRET 92049503300010. Pour toute question relative aux présentes CGU, vous pouvez nous contacter à l'adresse ${LEGAL_CONTACT}.`],
  ['3. Accès au service et compte utilisateur',
    `Certaines fonctionnalités (parties en ligne, boosters de cartes, boutique, decks personnalisés, amis) nécessitent la création d'un compte, par email/mot de passe ou via Google Sign-In. D'autres (partie locale, solo contre l'IA avec un deck aléatoire, règles) restent accessibles sans compte, avec une sauvegarde limitée à votre appareil. Vous êtes responsable de la confidentialité de vos identifiants et de toute activité effectuée depuis votre compte.`],
  ['4. Âge minimum',
    `L'utilisation du Service avec un compte est réservée aux personnes âgées d'au moins 15 ans, conformément à l'âge du consentement numérique applicable en France. Si vous avez moins de 15 ans, la création d'un compte nécessite l'accord d'un titulaire de l'autorité parentale.`],
  ['5. Pseudo et comportement',
    `Votre pseudo est visible par les autres joueurs (adversaires en ligne, amis) et peut être recherché par eux pour vous ajouter en ami. Vous vous engagez à choisir un pseudo non injurieux, non usurpateur d'identité et respectueux d'autrui, et à ne pas utiliser le Service à des fins de harcèlement, de triche ou de contournement des mécaniques de jeu. Nous nous réservons le droit de suspendre un compte en cas de manquement manifeste.`],
  ['6. Monnaie virtuelle et boutique',
    `Les « pièces » gagnées en jouant (ouverture de boosters, victoires) sont une monnaie purement virtuelle, sans valeur monétaire réelle, non convertible en argent, non transférable entre comptes et non remboursable. L'achat de pièces avec de l'argent réel n'est pas proposé à ce jour. Les portraits de cartes achetés en boutique et les cartes obtenues par booster sont des contenus cosmétiques/de jeu liés à votre compte, sans valeur en dehors du Service.`],
  ['7. Fonctionnalités en ligne et sociales',
    `Le mode « Partie en Ligne », le système d'amis et les notifications reposent sur une infrastructure tierce (Firebase, voir la Politique de confidentialité) et nécessitent une connexion internet. Nous ne garantissons pas la disponibilité permanente de ces fonctionnalités ni l'absence d'interruption du service de mise en relation entre joueurs.`],
  ['8. Propriété intellectuelle',
    `L'application, son design, ses illustrations, sa charte graphique et son code sont la propriété de ${LEGAL_PUBLISHER} ou de ses concédants, et sont protégés par le droit de la propriété intellectuelle. Toute reproduction ou exploitation non autorisée est interdite. Les decks et pseudos que vous créez restent votre contenu ; en les utilisant dans le Service, vous nous accordez le droit technique nécessaire de les stocker et de les afficher aux autres joueurs dans le cadre du jeu.`],
  ['9. Disponibilité et évolution du service',
    `Nous nous efforçons d'assurer un accès continu au Service mais ne garantissons pas une disponibilité ininterrompue. Le Service peut évoluer (nouvelles fonctionnalités, rééquilibrages, changements d'interface) ou être interrompu, temporairement ou définitivement, à tout moment.`],
  ['10. Suspension et suppression de compte',
    `Vous pouvez supprimer votre compte et vos données à tout moment depuis l'écran « Mon Compte » de l'application. Nous pouvons suspendre ou supprimer un compte en cas de violation des présentes CGU, notamment en cas de triche, harcèlement ou usurpation d'identité.`],
  ['11. Responsabilité',
    `Le Service est fourni « en l'état ». Dans la limite permise par la loi, ${LEGAL_PUBLISHER} ne saurait être tenu responsable des dommages indirects résultant de l'utilisation du Service, ni de la perte de données due à une défaillance d'un service tiers (Firebase, hébergement) hors de notre contrôle.`],
  ['12. Droit applicable',
    `Les présentes CGU sont soumises au droit français. Tout litige relatif à leur interprétation ou leur exécution relève, à défaut de résolution amiable, des juridictions compétentes.`],
  ['13. Modification des CGU',
    `Nous pouvons modifier ces CGU pour refléter une évolution du Service ou de la réglementation. La date de dernière mise à jour figure en haut de ce document. En cas de modification substantielle, nous vous en informerons dans l'application.`],
  ['14. Contact',
    `Pour toute question relative aux présentes CGU : ${LEGAL_CONTACT}.`],
]

const PRIVACY_SECTIONS=[
  ['1. Responsable du traitement',
    `Le responsable du traitement de vos données personnelles est ${LEGAL_PUBLISHER} EURL, C/O DIGIDOM 10 RUE DE PENTHIEVRE 75008 PARIS, SIRET 92049503300010, éditeur de ${LEGAL_APP}, joignable à ${LEGAL_CONTACT}.`],
  ['2. Données que nous collectons',
    `Si vous créez un compte : votre adresse email et votre mot de passe (géré directement par Firebase Authentication — nous n'y avons jamais accès en clair), ou votre profil Google si vous utilisez « Se connecter avec Google » ; votre pseudo ; un identifiant technique unique (UID).\n\nDonnées de jeu liées à votre compte : vos decks, votre collection de cartes, votre solde de pièces virtuelles et vos portraits possédés, vos statistiques (parties jouées, victoires, défaites), votre liste d'amis et demandes d'ami, vos notifications (résultats de parties, demandes/acceptations d'ami, défis).\n\nSi vous jouez sans compte : vos decks, votre collection et vos préférences (son, musique) restent stockés localement sur votre appareil uniquement (« localStorage »), et ne nous sont jamais transmis.`],
  ['3. Pourquoi nous collectons ces données',
    `Nous traitons ces données pour : exécuter le contrat qui nous lie à vous en tant qu'utilisateur du Service (créer et faire fonctionner votre compte, sauvegarder votre progression, permettre les parties en ligne et les fonctionnalités sociales) ; et, pour les préférences techniques (son, tutoriel vu), sur la base de notre intérêt légitime à assurer le bon fonctionnement de l'application. Nous ne faisons pas de profilage, ne vendons aucune donnée et n'affichons aucune publicité ciblée.`],
  ['4. Qui peut voir vos données',
    `Votre pseudo est visible par les autres joueurs (adversaire d'une partie en ligne, autres utilisateurs qui vous recherchent pour vous ajouter en ami) et apparaît dans les notifications liées aux parties et aux demandes d'ami. Votre email, votre mot de passe, votre solde de pièces, vos decks et vos statistiques ne sont jamais visibles par les autres utilisateurs. Nous ne partageons vos données avec aucun tiers à des fins commerciales.`],
  ['5. Sous-traitants et hébergement',
    `Nous faisons appel aux prestataires suivants, qui agissent en tant que sous-traitants ou traitent des données en tant que responsables conjoints selon leurs propres conditions :\n— Google Firebase (Google Ireland Limited / Google LLC) : authentification et base de données en temps réel hébergeant vos données de jeu ;\n— Netlify, Inc. : hébergement du site et de l'application ;\n— Google Fonts : chargement des polices d'écriture de l'interface.\nCes prestataires peuvent traiter des données en dehors de l'Union européenne (notamment aux États-Unis) ; le cas échéant, ce transfert repose sur les clauses contractuelles types de la Commission européenne ou un mécanisme équivalent mis en place par le prestataire.`],
  ['6. Durée de conservation',
    `Vos données de compte et de jeu sont conservées tant que votre compte existe. Les données techniques transitoires (mise en relation pour une partie en ligne, salle de jeu) sont supprimées à la fin de la partie ou après un court délai d'inactivité. Vos notifications sont conservées dans la limite des 50 plus récentes. Si vous supprimez votre compte, vos données sont effacées selon les modalités décrites à la section 9.`],
  ['7. Sécurité',
    `L'accès à vos données est protégé par les règles de sécurité de la base de données Firebase, qui restreignent la lecture et l'écriture de vos données personnelles à votre propre compte authentifié (à l'exception des informations sociales décrites à la section 4, nécessaires au fonctionnement du jeu). Aucune méthode de transmission ou de stockage n'est toutefois sécurisée à 100 %.`],
  ['8. Vos droits',
    `Conformément au RGPD, vous disposez d'un droit d'accès, de rectification, d'effacement, de limitation, d'opposition et de portabilité de vos données. Vous pouvez :\n— rectifier votre pseudo directement depuis l'écran « Mon Compte » ;\n— supprimer votre compte et l'ensemble de vos données associées depuis ce même écran (voir section 9) ;\n— nous contacter à ${LEGAL_CONTACT} pour toute autre demande (accès, portabilité, opposition).\nVous disposez également du droit d'introduire une réclamation auprès de la CNIL (www.cnil.fr) si vous estimez que le traitement de vos données n'est pas conforme à la réglementation.`],
  ['9. Suppression de votre compte',
    `Vous pouvez supprimer votre compte à tout moment depuis l'écran « Mon Compte » → « Supprimer mon compte ». Cette action est irréversible et entraîne la suppression de votre compte d'authentification ainsi que de vos decks, collection, statistiques, pièces, portraits, amis, demandes d'ami et notifications stockés sur nos serveurs. Les données déjà partagées avec d'autres joueurs avant la suppression (par exemple votre pseudo dans une notification déjà reçue par un ami) peuvent subsister chez ces derniers. Si la suppression échoue parce que votre session est trop ancienne, l'application vous demandera de vous reconnecter avant de réessayer.`],
  ['10. Stockage local et cookies',
    `L'application utilise le stockage local de votre navigateur (« localStorage »), et non des cookies publicitaires ou de suivi, pour mémoriser vos préférences (son, volume de musique, tutoriel vu) et, si vous n'êtes pas connecté, votre progression de jeu. Ce stockage reste sur votre appareil et n'est pas transmis à nos serveurs.`],
  ['11. Mineurs',
    `Le Service n'est pas destiné aux enfants de moins de 15 ans sans l'accord d'un titulaire de l'autorité parentale (voir CGU, section 4). Nous ne collectons pas sciemment de données auprès d'enfants ne respectant pas cette condition.`],
  ['12. Modification de cette politique',
    `Nous pouvons mettre à jour cette politique pour refléter une évolution du Service, de nos prestataires ou de la réglementation. La date de dernière mise à jour figure en haut de ce document.`],
  ['13. Contact',
    `Pour toute question relative à vos données personnelles ou pour exercer vos droits : ${LEGAL_CONTACT}.`],
]

function LegalScreen({type,onBack,user,onPlay,onDeckBuilder,onBooster,onAccount,onShop,onSocial,unreadCount}){
  const isCgu=type==='cgu'
  const sections=isCgu?CGU_SECTIONS:PRIVACY_SECTIONS
  const title=isCgu?'Conditions Générales d\'Utilisation':'Politique de confidentialité'
  return(
    <div className="relative min-h-screen">
      <div className="bg-charta fixed inset-0" aria-hidden="true"/>
      <div className="relative scrollbar-hide min-h-screen overflow-y-auto py-8 pb-28 px-4 flex flex-col items-center">
        <div className="max-w-lg w-full">
          <BackButton onClick={onBack} className="mb-6">Menu</BackButton>
          <h2 className="text-3xl font-black mb-1" style={{...CINZEL_DEC,background:'linear-gradient(to bottom,#ffe566,#c9a020)',WebkitBackgroundClip:'text',WebkitTextFillColor:'transparent',filter:'drop-shadow(0 1px 10px rgba(0,0,0,1))'}}>{title}</h2>
          <p className="text-slate-400 text-xs mb-5">{LEGAL_APP} · Dernière mise à jour : {LEGAL_LAST_UPDATED}</p>
          {sections.map(([t,d])=>(
            <div key={t} className="rounded-xl p-4 mb-3 border border-amber-900/40" style={{background:'rgba(8,5,2,0.78)'}}>
              <h3 className="text-amber-300 font-bold mb-1.5" style={CINZEL}>{t}</h3>
              {d.split('\n\n').map((para,i)=>(
                <p key={i} className="text-slate-300 text-sm leading-relaxed whitespace-pre-line mb-2 last:mb-0">{para}</p>
              ))}
            </div>
          ))}
        </div>
      </div>
      <BottomNav onPlay={onPlay} onDeckBuilder={onDeckBuilder} onBooster={onBooster} onAccount={onAccount} onShop={onShop} onSocial={onSocial} unreadCount={unreadCount} user={user}/>
    </div>
  )
}

// ═══════════════════════════════════════════════════════════════════════════════
//  DECK BUILDER SCREEN
// ═══════════════════════════════════════════════════════════════════════════════
function CardEditor({card,onUpdate,onRemove,otherDecks,onMoveCard,onZoom,ownedSkins}){
  const isBooster=!!card.rarity
  const maxPoints=card.isCustomSlot?CUSTOM_SLOT_MAX_POINTS:CARD_MAX_POINTS
  const pts=customCardPts(card),over=!isBooster&&pts>maxPoints
  const rarityTheme=isBooster?RARITY_THEME[card.rarity]:null
  function setVal(key,v){
    const n=Math.max(0,Math.min(9,Number(v)||0))
    onUpdate({values:{...card.values,[key]:n}})
  }
  return(
    <div className={`rounded-xl p-3 border ${over?'border-red-600':'border-amber-900/40'}`} style={{background:'rgba(8,5,2,0.78)'}}>
      <div className="flex gap-4">
        <div onClick={()=>onZoom?.(card)}
          className="w-[150px] h-[150px] shrink-0 rounded-lg border-2 border-amber-800/50 overflow-hidden relative bg-slate-800 cursor-zoom-in">
          <CardImageLayer imageUrl={card.imageUrl||DEFAULT_CARD_IMAGE} className="absolute inset-0 w-full h-full object-cover"/>
          <div className="absolute inset-0 bg-black/25"/>
          <div className="absolute inset-0 grid grid-cols-3 grid-rows-3 gap-0.5 p-1">
            {GRID_KEYS.map((row,ri)=>row.map((key,ci)=>(
              <div key={`${ri}-${ci}`} className="flex items-center justify-center">
                {key&&(isBooster
                  ?<span className="w-9 h-8 flex items-center justify-center text-base bg-black/60 text-white font-bold rounded-md border border-amber-800/40">{card.values[key]}</span>
                  :<input type="number" min={0} max={9} value={card.values[key]}
                    onClick={e=>e.stopPropagation()}
                    onChange={e=>setVal(key,e.target.value)}
                    className="w-9 h-8 text-center text-base bg-black/60 text-white font-bold rounded-md outline-none border border-amber-800/40 focus:ring-2 focus:ring-amber-400" style={{padding:0}}/>)}
              </div>
            )))}
          </div>
        </div>
        <div className="flex-1 flex flex-col gap-2 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <span className={`text-sm font-bold ${over?'text-red-400':'text-amber-300'}`}>{pts} / {maxPoints} pts</span>
            {card.isCustomSlot&&<span className="text-[10px] font-bold px-1.5 py-0.5 rounded text-amber-300" style={{background:'rgba(0,0,0,0.4)'}}>Carte personnalisée</span>}
            {over&&<span className="text-red-400 text-xs">Trop élevée !</span>}
            {isBooster&&<span className="text-[10px] font-bold px-1.5 py-0.5 rounded" style={{color:rarityTheme.color,background:'rgba(0,0,0,0.4)'}}>{rarityTheme.label}</span>}
          </div>
          {isBooster?(
            <p className="text-slate-500 text-[11px] flex items-center gap-1"><Lock size={11}/> Carte de booster : valeurs et image fixes.</p>
          ):(
            <>
              <span className="text-slate-400 text-[11px]">Image de fond :</span>
              <div className="flex flex-wrap gap-1.5">
                {cardImageGallery(ownedSkins).map(src=>{
                  const selected=card.imageUrl===src
                  return(
                    <button key={src} onClick={()=>onUpdate({imageUrl:src})} title={src.split('/').pop()}
                      className={`w-9 h-9 rounded-md overflow-hidden border-2 transition-all duration-200 hover:scale-110 active:scale-95 shrink-0 ${selected?'border-amber-400':'border-slate-700 hover:border-amber-600'}`}>
                      <CardImageLayer imageUrl={src} className="w-full h-full object-cover"/>
                    </button>
                  )
                })}
              </div>
              <span className="text-slate-500 text-[10px]">D'autres portraits sont en vente dans la Boutique.</span>
            </>
          )}
          <MedBtn onClick={onRemove} color="#ef4444" icon={<Trash2 size={13}/>} className="w-fit mt-auto">Supprimer la carte</MedBtn>
          {otherDecks&&otherDecks.length>0&&(
            <div className="flex flex-wrap items-center gap-1.5 pt-1 border-t border-slate-700/50">
              <span className="text-slate-400 text-[11px] flex items-center gap-1"><ArrowRightLeft size={11}/> Déplacer vers :</span>
              {otherDecks.map(d=>{
                const full=d.cardCount>=DECK_MAX_CARDS
                return(
                  <button key={d.id} onClick={()=>!full&&onMoveCard(d.id)} disabled={full} title={full?`Deck complet (${DECK_MAX_CARDS} max)`:undefined}
                    className={`text-[11px] px-2 py-0.5 rounded-md border transition-all duration-200 ${full?'border-slate-700 text-slate-600 cursor-not-allowed':'border-slate-600 text-slate-300 hover:border-amber-500 hover:text-amber-300 hover:scale-110 active:scale-95'}`}>
                    {d.name}{full?' (plein)':''}
                  </button>
                )
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
function DeckEditor({deck,onBack,onRename,onRemoveCard,onUpdateCard,onSetDefault,otherDecks,onMoveCard,ownedSkins,onGoToBooster,onAddCustomCard}){
  const total=deckTotalPts(deck),overTotal=total>DECK_MAX_POINTS,valid=isDeckValid(deck)
  const atMaxCards=deck.cards.length>=DECK_MAX_CARDS
  const hasCustomSlot=deck.cards.some(c=>c.isCustomSlot)
  const[zoomedCard,setZoomedCard]=useState(null)
  return(
    <div className="relative min-h-screen">
      <div className="bg-charta fixed inset-0" aria-hidden="true"/>
      <div className="relative min-h-screen py-8 px-4 flex flex-col items-center overflow-y-auto">
      <CardZoomOverlay card={zoomedCard} onClose={()=>setZoomedCard(null)}/>
      <div className="max-w-lg w-full">
        <BackButton onClick={onBack} className="mb-4">Decks</BackButton>
        <input value={deck.name} onChange={e=>onRename(e.target.value)}
          className="text-2xl font-black bg-transparent border-b border-amber-700/40 text-amber-200 outline-none focus:border-amber-400 mb-2 w-full" style={CINZEL_DEC}/>
        <div className="flex items-center gap-3 mb-4 flex-wrap">
          <span className={`text-sm font-bold ${overTotal?'text-red-400':'text-amber-300'}`}>{total} / {DECK_MAX_POINTS} pts</span>
          <span className={`text-sm font-bold ${atMaxCards?'text-amber-400':'text-slate-400'}`}>{deck.cards.length} / {DECK_MAX_CARDS} cartes</span>
          <MedBtn onClick={onSetDefault} disabled={!valid} color={deck.isDefault?'#fbbf24':'#71717a'}
            icon={<Star size={13} fill={deck.isDefault?'currentColor':'none'}/>}>
            {deck.isDefault?'Deck par défaut':'Définir par défaut'}
          </MedBtn>
          {!valid&&<span className="text-red-400 text-xs">Deck invalide (vérifiez les points)</span>}
        </div>
        <div className="rounded-xl p-3 mb-4 border border-amber-900/40 flex items-start gap-2" style={{background:'rgba(8,5,2,0.78)'}}>
          <span className="text-amber-400 text-base leading-none">↕</span>
          <p className="text-slate-300 text-xs leading-relaxed">
            Les cartes sont conçues orientées <strong className="text-amber-300">vers le bas</strong>, comme si vous étiez le <strong className="text-blue-300">Joueur 1</strong>.
            Si vous jouez en tant que <strong className="text-red-300">Joueur 2</strong>, elles seront automatiquement <strong className="text-amber-300">inversées (rotation 180°)</strong> en partie pour rester tournées vers l'adversaire.
          </p>
        </div>
        <div className="flex flex-col gap-3 mb-4">
          {deck.cards.map(c=>(
            <CardEditor key={c.id} card={c} onUpdate={patch=>onUpdateCard(c.id,patch)} onRemove={()=>onRemoveCard(c.id)}
              otherDecks={otherDecks} onMoveCard={toDeckId=>onMoveCard(c.id,toDeckId)} onZoom={setZoomedCard} ownedSkins={ownedSkins}/>
          ))}
          {deck.cards.length===0&&<p className="text-slate-300 text-sm text-center py-6 drop-shadow-[0_1px_3px_rgba(0,0,0,0.9)]">Aucune carte. Ouvrez un booster pour en obtenir, puis assignez-les ici.</p>}
        </div>
        {!atMaxCards&&(
          <div className="flex flex-col gap-2">
            <MedBtn onClick={onGoToBooster} color="#34d399" icon={<Gift size={16}/>} className="w-full">
              Ouvrir un booster pour ajouter des cartes
            </MedBtn>
            {!hasCustomSlot&&(
              <MedBtn onClick={onAddCustomCard} color="#c9a020" icon={<Plus size={16}/>} className="w-full">
                Ajouter une carte personnalisée (max {CUSTOM_SLOT_MAX_POINTS} pts)
              </MedBtn>
            )}
          </div>
        )}
      </div>
      </div>
    </div>
  )
}
function DeckBuilderScreen({onBack,user,ownedSkins,coins,onPlay,onDeckBuilder,onBooster,onAccount,onShop,onSocial,unreadCount}){
  const[decks,setDecks]=useState(()=>loadDecks())
  const[collection,setCollection]=useState(()=>loadCollection())
  const[deletedCollectionIds,setDeletedCollectionIds]=useState(()=>loadDeletedIds(DELETED_COLLECTION_KEY))
  const[deletedDeckIds,setDeletedDeckIds]=useState(()=>loadDeletedIds(DELETED_DECKS_KEY))
  const[editingId,setEditingId]=useState(null)
  const[showDeckTutorial,setShowDeckTutorial]=useState(()=>!loadDeckTutorialSeen())
  const cloudReadyRef=useRef(false)
  function handleDeckTutorialClose(){saveDeckTutorialSeen();setShowDeckTutorial(false)}
  useEffect(()=>{
    saveDecks(decks)
    if(user&&cloudReadyRef.current)saveCloudDecks(user.uid,decks).catch(()=>{})
  },[decks])
  useEffect(()=>{
    saveCollection(collection)
    if(user&&cloudReadyRef.current)saveCloudCollection(user.uid,collection).catch(()=>{})
  },[collection])
  useEffect(()=>{
    saveDeletedIds(DELETED_COLLECTION_KEY,deletedCollectionIds)
    if(user&&cloudReadyRef.current)saveCloudDeletedIds(user.uid,'deletedCollectionIds',deletedCollectionIds).catch(()=>{})
  },[deletedCollectionIds])
  useEffect(()=>{
    saveDeletedIds(DELETED_DECKS_KEY,deletedDeckIds)
    if(user&&cloudReadyRef.current)saveCloudDeletedIds(user.uid,'deletedDeckIds',deletedDeckIds).catch(()=>{})
  },[deletedDeckIds])
  useEffect(()=>{
    cloudReadyRef.current=false
    if(!user){cloudReadyRef.current=true;return}
    Promise.all([
      loadCloudDecks(user.uid),loadCloudCollection(user.uid),
      loadCloudDeletedIds(user.uid,'deletedDeckIds'),loadCloudDeletedIds(user.uid,'deletedCollectionIds'),
    ]).then(([cloudDecks,cloudCollection,cDeletedDecks,cDeletedCollection])=>{
      // Merge instead of overwrite — decks/cards created on another device (or
      // before ever logging in here) must not be wiped by this device's fetch.
      // Tombstones (ids deleted/sold elsewhere) are unioned too — they only
      // ever grow, so that side of the merge can't lose data.
      const mergedDeletedDecks=Array.from(new Set([...deletedDeckIds,...(cDeletedDecks||[])]))
      const mergedDeletedCollection=Array.from(new Set([...deletedCollectionIds,...(cDeletedCollection||[])]))
      const mergedDecks=mergeById(decks,cloudDecks,mergedDeletedDecks)
      const mergedCollection=mergeById(collection,cloudCollection,mergedDeletedCollection)
      cloudReadyRef.current=true
      setDecks(mergedDecks)
      setCollection(mergedCollection)
      setDeletedDeckIds(mergedDeletedDecks)
      setDeletedCollectionIds(mergedDeletedCollection)
      saveCloudDecks(user.uid,mergedDecks).catch(()=>{})
      saveCloudCollection(user.uid,mergedCollection).catch(()=>{})
      saveCloudDeletedIds(user.uid,'deletedDeckIds',mergedDeletedDecks).catch(()=>{})
      saveCloudDeletedIds(user.uid,'deletedCollectionIds',mergedDeletedCollection).catch(()=>{})
    }).catch(()=>{cloudReadyRef.current=true})
    // eslint-disable-next-line react-hooks/exhaustive-deps
  },[user?.uid])
  const editing=decks.find(d=>d.id===editingId)

  function createDeck(){
    const d={id:`d-${Date.now()}`,name:`Deck ${decks.length+1}`,cards:[],isDefault:false,updatedAt:Date.now()}
    setDecks(p=>[...p,d]);setEditingId(d.id)
  }
  function deleteDeck(id){
    setDecks(p=>p.filter(d=>d.id!==id))
    setDeletedDeckIds(ids=>ids.includes(id)?ids:[...ids,id])
  }
  function setDefault(id){setDecks(p=>p.map(d=>({...d,isDefault:d.id===id,updatedAt:Date.now()})))}
  function renameDeck(id,name){setDecks(p=>p.map(d=>d.id===id?{...d,name,updatedAt:Date.now()}:d))}
  function removeCard(id,cardId){
    const deck=decks.find(d=>d.id===id);const card=deck?.cards.find(c=>c.id===cardId)
    setDecks(p=>p.map(d=>d.id===id?{...d,cards:d.cards.filter(c=>c.id!==cardId),updatedAt:Date.now()}:d))
    // Booster-sourced cards go back to the collection instead of being lost —
    // un-tombstone the id since it was marked deleted when it left the collection.
    if(card?.rarity){
      setCollection(p=>[...p,card])
      setDeletedCollectionIds(ids=>ids.filter(x=>x!==cardId))
    }
  }
  // Gameplay (cardTier/cardPts) reads card.total, not a live sum of values, so
  // a non-booster card's total must be kept in sync whenever its values change
  // — otherwise its combat tier silently drifts from what the deck builder shows.
  function updateCard(id,cardId,patch){
    setDecks(p=>p.map(d=>d.id===id?{...d,cards:d.cards.map(c=>{
      if(c.id!==cardId)return c
      const next={...c,...patch}
      if(patch.values&&!c.rarity)next.total=customCardPts(next)
      return next
    }),updatedAt:Date.now()}:d))
  }
  function addCustomCard(id){
    setDecks(p=>p.map(d=>d.id===id&&d.cards.length<DECK_MAX_CARDS&&!d.cards.some(c=>c.isCustomSlot)?{...d,cards:[...d.cards,newCustomCard(ownedSkins)],updatedAt:Date.now()}:d))
  }
  function moveCardToDeck(fromId,cardId,toId){
    setDecks(p=>{
      const from=p.find(d=>d.id===fromId);const card=from?.cards.find(c=>c.id===cardId)
      const to=p.find(d=>d.id===toId)
      if(!card||!to||to.cards.length>=DECK_MAX_CARDS)return p
      const now=Date.now()
      return p.map(d=>{
        if(d.id===fromId)return{...d,cards:d.cards.filter(c=>c.id!==cardId),updatedAt:now}
        if(d.id===toId)return{...d,cards:[...d.cards,card],updatedAt:now}
        return d
      })
    })
  }

  if(!user)return(
    <div className="bg-charta min-h-screen flex flex-col items-center justify-center gap-5 px-4">
      <div className="text-6xl select-none">🔒</div>
      <p className="text-amber-300 font-bold text-xl text-center drop-shadow-[0_1px_4px_rgba(0,0,0,0.9)]" style={CINZEL}>Connexion requise</p>
      <p className="text-slate-300 text-sm text-center max-w-xs drop-shadow-[0_1px_3px_rgba(0,0,0,0.9)]">Connectez-vous pour créer des decks personnalisés et sauvegarder votre collection.</p>
      <BackButton onClick={onBack}>Menu</BackButton>
    </div>
  )

  if(editing)return(
    <DeckEditor deck={editing} onBack={()=>setEditingId(null)} onRename={n=>renameDeck(editing.id,n)}
      onRemoveCard={cid=>removeCard(editing.id,cid)}
      onUpdateCard={(cid,patch)=>updateCard(editing.id,cid,patch)} onSetDefault={()=>setDefault(editing.id)}
      otherDecks={decks.filter(d=>d.id!==editing.id).map(d=>({id:d.id,name:d.name,cardCount:d.cards.length}))}
      onMoveCard={(cardId,toId)=>moveCardToDeck(editing.id,cardId,toId)} ownedSkins={ownedSkins} onGoToBooster={onBooster} onAddCustomCard={()=>addCustomCard(editing.id)}/>
  )

  return(
    <div className="relative min-h-screen">
    <div className="bg-charta fixed inset-0" aria-hidden="true"/>
    <div className="relative min-h-screen pt-8 pb-28 px-4 flex flex-col items-center overflow-y-auto">
      {showDeckTutorial&&<TutorialOverlay onClose={handleDeckTutorialClose} steps={DECK_TUTORIAL_STEPS} finalLabel="Compris !"/>}
      <CoinBadge coins={coins} onClick={onShop}/>
      <div className="max-w-lg w-full">
        <BackButton onClick={onBack} className="mb-6">Menu</BackButton>
        <div className="flex items-center gap-2 mb-1">
          <h2 className="text-3xl font-black" style={{...CINZEL_DEC,background:'linear-gradient(to bottom,#ffe566,#c9a020)',WebkitBackgroundClip:'text',WebkitTextFillColor:'transparent',filter:'drop-shadow(0 1px 10px rgba(0,0,0,1))'}}>Deck Builder</h2>
          <button onClick={()=>setShowDeckTutorial(true)} title="Comment ça marche ?"
            className="wood-btn w-7 h-7 shrink-0 rounded-full flex items-center justify-center text-amber-300 font-black text-sm">?</button>
        </div>
        <p className="text-xs mb-5 text-slate-300 drop-shadow-[0_1px_3px_rgba(0,0,0,0.9)]">
          ☁ Connecté ({user.displayName||user.email}) — decks synchronisés dans le cloud.
        </p>
        <div className="flex flex-col gap-3 mb-4">
          {decks.map(d=>{
            const total=deckTotalPts(d),valid=isDeckValid(d)
            return(
              <div key={d.id} className="rounded-xl p-4 border border-amber-900/40 flex items-center gap-3" style={{background:'rgba(8,5,2,0.78)'}}>
                <button onClick={()=>setEditingId(d.id)} className="flex-1 text-left min-w-0">
                  <div className="flex items-center gap-2">
                    {d.isDefault&&<Star size={14} className="text-amber-400 shrink-0" fill="currentColor"/>}
                    <span className="text-amber-200 font-bold truncate" style={CINZEL}>{d.name}</span>
                  </div>
                  <span className={`text-xs ${valid?'text-slate-400':'text-red-400'}`}>{d.cards.length} carte(s) · {total}/{DECK_MAX_POINTS} pts{!valid?' · invalide':''}</span>
                </button>
                <MedBtn onClick={()=>setDefault(d.id)} disabled={!valid} title="Définir par défaut"
                  color={d.isDefault?'#fbbf24':'#71717a'} icon={<Star size={16} fill={d.isDefault?'currentColor':'none'}/>} className="!p-2"/>
                <MedBtn onClick={()=>deleteDeck(d.id)} color="#ef4444" icon={<Trash2 size={16}/>} className="!p-2"/>
              </div>
            )
          })}
          {decks.length===0&&<p className="text-slate-300 text-sm text-center py-6 drop-shadow-[0_1px_3px_rgba(0,0,0,0.9)]">Aucun deck. Créez votre premier deck personnalisé.</p>}
        </div>
        <MedBtn onClick={createDeck} color="#34d399" icon={<Plus size={16}/>} className="w-full">Nouveau deck</MedBtn>
        <p className="text-slate-300 text-xs mt-4 text-center drop-shadow-[0_1px_3px_rgba(0,0,0,0.9)]">Max {CARD_MAX_POINTS} pts/carte · Max {DECK_MAX_POINTS} pts/deck · Le deck par défaut est utilisé en partie Locale et Solo vs IA.</p>
      </div>
      <BottomNav onPlay={onPlay} onDeckBuilder={onDeckBuilder} onBooster={onBooster} onAccount={onAccount} onShop={onShop} onSocial={onSocial} unreadCount={unreadCount} user={user}/>
    </div>
    </div>
  )
}

// ═══════════════════════════════════════════════════════════════════════════════
//  BOOSTER SCREEN — daily pack opening + card collection
// ═══════════════════════════════════════════════════════════════════════════════
const RARITY_THEME={
  common:   {label:'Commune',     color:'#94a3b8'},
  uncommon: {label:'Peu commune', color:'#34d399'},
  rare:     {label:'Rare',        color:'#60a5fa'},
  ultra:    {label:'Ultra rare',  color:'#c084fc'},
  legendary:{label:'Légendaire',  color:'#fbbf24'},
}
function BoosterCardFace({card,animate=false,revealed=true,size='normal',onClick,tilt,interacting}){
  const rarity=card.rarity||'common'
  const theme=RARITY_THEME[rarity]
  const isRare=rarity==='rare'||rarity==='ultra'||rarity==='legendary'
  const pts=FACE_KEYS.reduce((s,k)=>s+(card.values[k]||0),0)
  const animClass=animate?(revealed?(isRare?'card-reveal-rare':'card-reveal'):'opacity-0'):(isRare?'rare-glow':'')
  const dim=size==='small'?'w-[68px] h-[68px]':size==='large'?'w-[88vw] h-[88vw] max-w-[420px] max-h-[420px]':'w-[104px] h-[104px]'
  const textSz=size==='small'?'text-[9px]':size==='large'?'text-[30px]':'text-[11px]'
  const labelSz=size==='small'?'text-[7px]':size==='large'?'text-lg':'text-[9px]'
  const zoom=size==='large'
  const imageUrl=card.imageUrl||DEFAULT_CARD_IMAGE
  // See CardFace — zoomed parallax skins split bg/fg around the value grid so
  // the foreground character stands in front of the numbers instead of behind them.
  const isParallax=zoom&&!!PARALLAX_SKINS[imageUrl.split('/').pop()]
  return(
    <div onClick={onClick} className={`${dim} rounded-xl border-2 relative overflow-hidden shrink-0 ${animClass} ${onClick?'cursor-zoom-in':''}`}
      style={{borderColor:theme.color,background:'#1e293b'}}>
      <CardImageLayer imageUrl={imageUrl} zoom={zoom} layer={isParallax?'bg':'both'} className="absolute inset-0 w-full h-full object-cover" tilt={tilt} interacting={interacting}/>
      <div className="absolute inset-0 bg-black/25"/>
      <div className={`absolute inset-0 grid grid-cols-3 grid-rows-3 ${textSz} p-0.5 ${isParallax&&!(zoom&&interacting&&tilt)?'parallax-num-idle':''}`}
        style={isParallax&&zoom&&interacting&&tilt?{transform:`translate(${tilt.ry*PARALLAX_BG_PX_PER_DEG}px,${-tilt.rx*PARALLAX_BG_PX_PER_DEG}px)`,transition:'transform 0.08s linear'}:undefined}>
        {GRID_KEYS.map((row,ri)=>row.map((key,ci)=>(
          <div key={`${ri}-${ci}`} className="flex items-center justify-center">
            {key&&<span className="font-black text-white" style={{textShadow:'0 1px 4px #000,0 0 3px #000'}}>{card.values[key]}</span>}
          </div>
        )))}
      </div>
      {isParallax&&<CardImageLayer imageUrl={imageUrl} zoom={zoom} layer="fg" className="absolute inset-0 w-full h-full object-cover pointer-events-none" tilt={tilt} interacting={interacting}/>}
      <div className={`absolute bottom-0 left-0 right-0 text-center ${labelSz} font-black py-0.5`}
        style={{color:theme.color,background:'rgba(0,0,0,0.55)',textShadow:'0 1px 2px #000'}}>
        {theme.label} · {pts}pts
      </div>
    </div>
  )
}
// Max tilt in degrees for the pointer/touch-driven zoom — a bit more dramatic
// than the automatic idle's ~±9° since this one is a deliberate manipulation,
// not a passive ambient float.
const ZOOM_TILT_MAX=18
function CardZoomOverlay({card,onClose,renderCard}){
  const[tilt,setTilt]=useState({rx:0,ry:0})
  const[interacting,setInteracting]=useState(false)
  const wrapRef=useRef(null)
  const backdropRef=useRef(null)
  // While the zoom modal is open, the page underneath must not scroll — on
  // mobile, dragging a finger to tilt the card (or just resting it near the
  // top of the screen) would otherwise scroll the game behind it, or worse,
  // trigger the browser's pull-to-refresh. `overflow:hidden` on the body
  // alone doesn't reliably stop touch rubber-band scrolling on every mobile
  // browser, so a non-passive touchmove listener on the backdrop backs it up
  // — React's synthetic onTouchMove is passive by default and can't
  // preventDefault, hence a native listener via ref instead.
  useEffect(()=>{
    if(!card)return
    const prevBodyOverflow=document.body.style.overflow
    const prevHtmlOverflow=document.documentElement.style.overflow
    document.body.style.overflow='hidden'
    document.documentElement.style.overflow='hidden'
    const blockTouch=e=>e.preventDefault()
    const el=backdropRef.current
    el?.addEventListener('touchmove',blockTouch,{passive:false})
    return()=>{
      document.body.style.overflow=prevBodyOverflow
      document.documentElement.style.overflow=prevHtmlOverflow
      el?.removeEventListener('touchmove',blockTouch)
    }
  },[card])
  // Mouse (continuous hover, no click needed) and touch (drag) both funnel
  // through here: normalized cursor/finger position within the card's own
  // bounding box, mapped to a rotateX/rotateY pair. The automatic CSS idle
  // animation (`idleClass`) takes back over the instant the pointer leaves —
  // see the conditional style/className split below.
  function updateTilt(clientX,clientY){
    const el=wrapRef.current;if(!el)return
    const rect=el.getBoundingClientRect()
    const nx=Math.max(-1,Math.min(1,((clientX-rect.left)/rect.width)*2-1))
    const ny=Math.max(-1,Math.min(1,((clientY-rect.top)/rect.height)*2-1))
    setTilt({rx:-ny*ZOOM_TILT_MAX,ry:nx*ZOOM_TILT_MAX})
    setInteracting(true)
  }
  function release(){setInteracting(false)}
  if(!card)return null
  // Parallax cards get the slow-tilt variant of the idle float (same keyframes,
  // longer duration) so the inner layers — synced to that exact same duration,
  // see .parallax-*-idle in index.css — stay locked to the card's own motion
  // instead of visibly running on their own separate rhythm.
  const resolvedFile=(card.imageUrl||(card.file?`/images/card/${card.file}`:'')).split('/').pop()
  const idleClass=PARALLAX_SKINS[resolvedFile]?'zoom-card-idle-slow':'zoom-card-idle'
  return(
    <div ref={backdropRef} className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm" onClick={onClose}>
      <div className="flex flex-col items-center gap-3 select-none">
        <div ref={wrapRef} className="relative flex items-center justify-center zoom-card-perspective"
          onClick={e=>e.stopPropagation()}
          onMouseMove={e=>updateTilt(e.clientX,e.clientY)} onMouseLeave={release}
          onTouchMove={e=>{const t=e.touches[0];if(t)updateTilt(t.clientX,t.clientY)}}
          onTouchEnd={release} onTouchCancel={release}>
          <div className="absolute inset-0 m-auto zoom-aura rounded-full pointer-events-none" style={{width:'135%',height:'135%'}}/>
          <div className={interacting?undefined:idleClass}
            style={interacting?{transform:`rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)`,transformStyle:'preserve-3d',transition:'transform 0.08s linear'}:undefined}>
            {renderCard?renderCard(card,{tilt,interacting}):<BoosterCardFace card={card} size='large' tilt={tilt} interacting={interacting}/>}
          </div>
        </div>
        <span className="text-slate-400 text-xs">Appuyer pour fermer</span>
      </div>
    </div>
  )
}
function formatDuration(ms){
  const h=Math.floor(ms/3600000),m=Math.floor((ms%3600000)/60000),s=Math.floor((ms%60000)/1000)
  return `${h}h ${String(m).padStart(2,'0')}m ${String(s).padStart(2,'0')}s`
}
// Union by id (newest-edited side wins on a collision) — keeps cards/decks pulled
// on ANY device instead of one device's data silently replacing the other's on
// login. `deletedIds` is a tombstone set: a plain union can't represent "this was
// deliberately removed" (a sold/deleted item just looks like something the OTHER
// side hasn't seen yet), so without it a device that still has the item cached
// locally resurrects it on every login — which is exactly how a sold booster card
// could reappear on another browser.
function mergeById(localList,cloudList,deletedIds){
  const deleted=new Set(deletedIds||[])
  const map=new Map()
  // cloudList bypasses loadDecks/loadCollection (and thus their image migration)
  // when pulled straight from Firebase, so it's migrated here too.
  ;(cloudList||[]).forEach(item=>{if(!deleted.has(item.id))map.set(item.id,migrateItemImages(item))})
  ;(localList||[]).forEach(item=>{
    if(deleted.has(item.id))return
    const existing=map.get(item.id)
    if(!existing||(item.updatedAt||0)>(existing.updatedAt||0))map.set(item.id,item)
  })
  return Array.from(map.values())
}
function BoosterScreen({onBack,user,ownedSkins,coins,onEarnCoins,onSellCard,onSpendCoins,freeBoosters=0,onUseFreeBooster,soundEnabled,onPlay,onDeckBuilder,onBooster,onAccount,onShop,onSocial,unreadCount}){
  const[collection,setCollection]=useState(()=>loadCollection())
  const[decks,setDecks]=useState(()=>loadDecks())
  const[deletedCollectionIds,setDeletedCollectionIds]=useState(()=>loadDeletedIds(DELETED_COLLECTION_KEY))
  const[deletedDeckIds,setDeletedDeckIds]=useState(()=>loadDeletedIds(DELETED_DECKS_KEY))
  const[lastBoosterAt,setLastBoosterAt]=useState(()=>loadLastBoosterAt())
  const[opening,setOpening]=useState(false)
  const[pendingCards,setPendingCards]=useState(null)
  const[revealCount,setRevealCount]=useState(0)
  const[coinToast,setCoinToast]=useState(null)
  const[,setNow]=useState(()=>Date.now())
  const[zoomedCard,setZoomedCard]=useState(null)
  const[alchemyOpen,setAlchemyOpen]=useState(false)
  const[alchemyRecipe,setAlchemyRecipe]=useState(null)
  const[alchemySelected,setAlchemySelected]=useState([])
  const[alchemyResult,setAlchemyResult]=useState(null)
  // Until the cloud fetch resolves, lastBoosterAt only reflects THIS device's local
  // record — briefly showing the booster as openable even if it was already opened
  // elsewhere today. Gate canOpen on this so the button can't flash active.
  const[cloudReady,setCloudReady]=useState(!user)
  const timersRef=useRef([])
  const cloudReadyRef=useRef(false)

  useEffect(()=>{
    saveCollection(collection)
    if(user&&cloudReadyRef.current)saveCloudCollection(user.uid,collection).catch(()=>{})
  },[collection])
  useEffect(()=>{
    saveDecks(decks)
    if(user&&cloudReadyRef.current)saveCloudDecks(user.uid,decks).catch(()=>{})
  },[decks])
  useEffect(()=>{
    saveDeletedIds(DELETED_COLLECTION_KEY,deletedCollectionIds)
    if(user&&cloudReadyRef.current)saveCloudDeletedIds(user.uid,'deletedCollectionIds',deletedCollectionIds).catch(()=>{})
  },[deletedCollectionIds])
  useEffect(()=>{
    saveDeletedIds(DELETED_DECKS_KEY,deletedDeckIds)
    if(user&&cloudReadyRef.current)saveCloudDeletedIds(user.uid,'deletedDeckIds',deletedDeckIds).catch(()=>{})
  },[deletedDeckIds])
  useEffect(()=>{
    cloudReadyRef.current=false
    setCloudReady(false)
    if(!user){cloudReadyRef.current=true;setCloudReady(true);return}
    Promise.all([
      loadCloudCollection(user.uid),loadCloudDecks(user.uid),loadCloudLastBooster(user.uid),
      loadCloudDeletedIds(user.uid,'deletedCollectionIds'),loadCloudDeletedIds(user.uid,'deletedDeckIds'),
    ]).then(([cCollection,cDecks,cLast,cDeletedCollection,cDeletedDecks])=>{
      // Merge instead of overwrite — a device that pulled boosters offline (or
      // before ever logging in) must not have its cards wiped by another
      // device's cloud state; both converge to the union of both. Tombstones
      // (ids sold/deleted elsewhere) are unioned too — they only ever grow, so
      // that side of the merge can't lose data.
      const mergedDeletedCollection=Array.from(new Set([...deletedCollectionIds,...(cDeletedCollection||[])]))
      const mergedDeletedDecks=Array.from(new Set([...deletedDeckIds,...(cDeletedDecks||[])]))
      const mergedCollection=mergeById(collection,cCollection,mergedDeletedCollection)
      const mergedDecks=mergeById(decks,cDecks,mergedDeletedDecks)
      cloudReadyRef.current=true
      setCollection(mergedCollection)
      setDecks(mergedDecks)
      setDeletedCollectionIds(mergedDeletedCollection)
      setDeletedDeckIds(mergedDeletedDecks)
      saveCloudCollection(user.uid,mergedCollection).catch(()=>{})
      saveCloudDecks(user.uid,mergedDecks).catch(()=>{})
      saveCloudDeletedIds(user.uid,'deletedCollectionIds',mergedDeletedCollection).catch(()=>{})
      saveCloudDeletedIds(user.uid,'deletedDeckIds',mergedDeletedDecks).catch(()=>{})
      if(cLast)setLastBoosterAt(prev=>Math.max(prev,cLast))
      setCloudReady(true)
    }).catch(()=>{cloudReadyRef.current=true;setCloudReady(true)})
    // eslint-disable-next-line react-hooks/exhaustive-deps
  },[user?.uid])
  useEffect(()=>{
    const t=setInterval(()=>setNow(Date.now()),1000)
    return()=>clearInterval(t)
  },[])
  useEffect(()=>()=>{timersRef.current.forEach(clearTimeout)},[])

  const remainingMs=msUntilNextBooster(lastBoosterAt)
  const canOpen=cloudReady&&remainingMs<=0&&!opening&&!pendingCards
  const allRevealed=pendingCards&&revealCount>=pendingCards.length
  const displayCollection=pendingCards?collection.filter(c=>!pendingCards.some(p=>p.id===c.id)):collection
  const activeRecipe=alchemyRecipe?ALCHEMY_RECIPES[alchemyRecipe]:null
  const alchemyEligible=activeRecipe?collection.filter(c=>activeRecipe.requires[c.rarity]):[]
  const alchemySelectedCards=collection.filter(c=>alchemySelected.includes(c.id))
  const alchemyReady=!!activeRecipe&&Object.entries(activeRecipe.requires).every(([rarity,count])=>alchemySelectedCards.filter(c=>c.rarity===rarity).length===count)
  const alchemyChance=alchemyRecipe?alchemySuccessChance(alchemyRecipe,alchemySelectedCards):null

  function handleOpenBooster(mode='daily'){
    if(mode==='paid'){
      // A bought booster is extra — it doesn't touch the free daily slot, so it
      // can't be used to either skip or double up on today's free one.
      if(opening||pendingCards)return
      if(!onSpendCoins(BOOSTER_PURCHASE_PRICE))return
    }else if(mode==='credit'){
      // Same idea for a level-up credit — also extra, also doesn't touch the daily slot.
      if(opening||pendingCards||freeBoosters<=0)return
      onUseFreeBooster?.()
    }else if(!canOpen)return
    setOpening(true)
    timersRef.current.push(setTimeout(()=>{
      const cards=openBoosterPack(ownedSkins)
      setPendingCards(cards)
      setCollection(c=>[...c,...cards]) // persist immediately — nothing lost if the user navigates away mid-reveal
      setOpening(false)
      setRevealCount(0)
      cards.forEach((_,i)=>{
        timersRef.current.push(setTimeout(()=>setRevealCount(n=>Math.max(n,i+1)),i*650))
      })
      if(mode==='daily'){
        const ts=Date.now()
        setLastBoosterAt(ts);saveLastBoosterAt(ts)
        if(user)saveCloudLastBooster(user.uid,ts).catch(()=>{})
      }
      const reward=rnd(BOOSTER_COIN_MIN,BOOSTER_COIN_MAX)
      onEarnCoins(reward)
      setCoinToast(reward)
      // Cleared by handleCloseReveal instead of its own timer — a fixed timeout
      // raced the reveal stagger (5 cards × 650ms can outlast a 2.5s timer) and
      // made the reward vanish right as the "Continuer" button appeared.
    },900))
  }
  function handleCloseReveal(){setPendingCards(null);setRevealCount(0);setCoinToast(null)}
  function handleAssignToDeck(cardId,deckId){
    const card=collection.find(c=>c.id===cardId);if(!card)return
    const deck=decks.find(d=>d.id===deckId);if(!deck||deck.cards.length>=DECK_MAX_CARDS)return
    setCollection(c=>c.filter(x=>x.id!==cardId))
    setDeletedCollectionIds(ids=>ids.includes(cardId)?ids:[...ids,cardId])
    setDecks(ds=>ds.map(d=>d.id===deckId?{...d,cards:[...d.cards,card],updatedAt:Date.now()}:d))
  }
  function handleSellCard(cardId){
    const card=collection.find(c=>c.id===cardId);if(!card)return
    setCollection(c=>c.filter(x=>x.id!==cardId))
    setDeletedCollectionIds(ids=>ids.includes(cardId)?ids:[...ids,cardId])
    onSellCard(card.rarity)
    snd('coin',soundEnabled)
  }
  function toggleAlchemySelect(card){
    if(!activeRecipe||!activeRecipe.requires[card.rarity])return
    setAlchemySelected(sel=>{
      if(sel.includes(card.id))return sel.filter(id=>id!==card.id)
      const countOfRarity=collection.filter(c=>sel.includes(c.id)&&c.rarity===card.rarity).length
      if(countOfRarity>=activeRecipe.requires[card.rarity])return sel
      return[...sel,card.id]
    })
  }
  function handleAlchemyCombine(){
    if(!activeRecipe||!alchemyReady||coins<ALCHEMY_COST)return
    if(!onSpendCoins(ALCHEMY_COST))return
    const chosenIds=alchemySelected
    const outcome=runAlchemy(alchemyRecipe,alchemySelectedCards,ownedSkins)
    setCollection(c=>{
      const remaining=c.filter(x=>!chosenIds.includes(x.id))
      return outcome.failed?remaining:[...remaining,outcome.card]
    })
    setDeletedCollectionIds(ids=>Array.from(new Set([...ids,...chosenIds])))
    setAlchemySelected([])
    setAlchemyRecipe(null)
    setAlchemyOpen(false)
    setAlchemyResult(outcome)
    snd(outcome.failed?'destroy':'power',soundEnabled)
  }

  if(!user)return(
    <div className="bg-charta min-h-screen flex flex-col items-center justify-center gap-5 px-4">
      <div className="text-6xl select-none">🔒</div>
      <p className="text-amber-300 font-bold text-xl text-center drop-shadow-[0_1px_4px_rgba(0,0,0,0.9)]" style={CINZEL}>Connexion requise</p>
      <p className="text-slate-300 text-sm text-center max-w-xs drop-shadow-[0_1px_3px_rgba(0,0,0,0.9)]">Connectez-vous pour accéder aux boosters de cartes quotidiens et sauvegarder votre collection.</p>
      <BackButton onClick={onBack}>Menu</BackButton>
    </div>
  )

  return(
    <div className="min-h-screen relative">
      {/* Background is a fixed, viewport-sized layer — kept separate from the
          scrollable content below so "cover" sizing never stretches against
          the content's (potentially much taller) scroll height. */}
      <div className="bg-charta fixed inset-0 -z-10"/>
      <div className="min-h-screen pt-14 pb-28 px-4 flex flex-col items-center overflow-y-auto">
      {/* Fixed back button */}
      <BackButton onClick={onBack} compact className="fixed top-[calc(0.75rem+env(safe-area-inset-top,0px))] left-3 z-20">Menu</BackButton>
      <CoinBadge coins={coins} onClick={onShop}/>

      <CardZoomOverlay card={zoomedCard} onClose={()=>setZoomedCard(null)}/>

      <div className="max-w-lg w-full">
        <h2 className="text-3xl font-black mb-1" style={{...CINZEL_DEC,background:'linear-gradient(to bottom,#ffe566,#c9a020)',WebkitBackgroundClip:'text',WebkitTextFillColor:'transparent',filter:'drop-shadow(0 1px 10px rgba(0,0,0,1))'}}>Booster de Cartes</h2>
        <p className="text-xs mb-5 text-slate-300 drop-shadow-[0_1px_3px_rgba(0,0,0,0.9)]">
          Un booster gratuit de 5 cartes chaque jour, ou un booster supplémentaire à tout moment pour {BOOSTER_PURCHASE_PRICE} pièces. Très rarement (&lt;1%), une carte peut dépasser les {CARD_MAX_POINTS} pts habituels !
        </p>

        <div className="rounded-xl p-6 mb-6 border border-amber-900/40 flex flex-col items-center gap-4 min-h-[220px] justify-center" style={{background:'rgba(8,5,2,0.78)'}}>
          {!pendingCards&&(
            <>
              <button onClick={()=>handleOpenBooster('daily')} disabled={!canOpen}
                className={`relative w-28 h-36 rounded-2xl border-4 flex items-center justify-center transition-transform ${
                  opening?'border-amber-400 booster-pack-opening'
                    :canOpen?'border-amber-400 booster-pack-idle cursor-pointer hover:scale-105'
                    :'border-slate-700 opacity-50 cursor-not-allowed'}`}
                style={{background:'radial-gradient(circle at 50% 30%,rgba(251,191,36,0.18),transparent 60%),linear-gradient(160deg,#3d2410,#1a0f05)'}}>
                <Gift size={44} className={canOpen||opening?'text-amber-300':'text-slate-500'}/>
              </button>
              {!cloudReady
                ?<p className="text-slate-400 text-sm">Vérification…</p>
                :canOpen
                  ?<p className="text-amber-300 font-bold" style={CINZEL}>Ouvrir le booster du jour</p>
                  :<p className="text-slate-400 text-sm">Prochain booster dans {formatDuration(remainingMs)}</p>}
              {freeBoosters>0&&(
                <MedBtn onClick={()=>handleOpenBooster('credit')} disabled={opening}
                  color="#34d399" icon={<Star size={14} fill="currentColor"/>}>
                  Booster gratuit de niveau ({freeBoosters})
                </MedBtn>
              )}
              <MedBtn onClick={()=>handleOpenBooster('paid')} disabled={opening||coins<BOOSTER_PURCHASE_PRICE}
                color="#f59e0b" icon={<Coins size={14}/>}>
                Acheter un booster ({BOOSTER_PURCHASE_PRICE})
              </MedBtn>
            </>
          )}
          {pendingCards&&(
            <>
              <div className="flex gap-3 flex-wrap justify-center">
                {pendingCards.map((c,i)=>(
                  <BoosterCardFace key={c.id} card={c} animate revealed={i<revealCount} onClick={i<revealCount?()=>setZoomedCard(c):undefined}/>
                ))}
              </div>
              {allRevealed&&<MedBtn onClick={handleCloseReveal} color="#34d399" icon={<Sparkles size={14}/>}>Continuer</MedBtn>}
            </>
          )}
          {/* Rendered outside both branches above — the reward is set at the same time as
              pendingCards, so nesting this inside the `!pendingCards` block hid it for the
              entire reveal (it used to expire before the user ever got back to that view). */}
          {coinToast&&(
            <p className="text-amber-300 text-sm font-bold flex items-center gap-1.5 menu-fade-up" style={CINZEL}>
              <Coins size={14}/> +{coinToast} pièces
            </p>
          )}
        </div>

        <div className="rounded-xl p-4 mb-6 border border-amber-900/40 flex items-center justify-between gap-3" style={{background:'rgba(8,5,2,0.78)'}}>
          <p className="text-slate-300 text-xs leading-relaxed flex-1">
            <span className="text-amber-300 font-bold" style={CINZEL}>Alchimie</span> — sacrifiez des cartes de votre collection ({ALCHEMY_COST} pièces) pour en améliorer une, garantie plus forte (mais pas forcément d'une rareté supérieure). Une chance non négligeable existe que la fusion échoue et ne produise rien.
          </p>
          <MedBtn onClick={()=>setAlchemyOpen(true)} disabled={coins<ALCHEMY_COST} color="#c084fc" icon={<Sparkles size={14}/>} className="shrink-0">Alchimie</MedBtn>
        </div>

        <h3 className="text-amber-300 font-bold mb-3" style={CINZEL}>Ma Collection ({displayCollection.length})</h3>
        {displayCollection.length===0
          ?<p className="text-slate-300 text-sm text-center py-6 drop-shadow-[0_1px_3px_rgba(0,0,0,0.9)]">Aucune carte en attente. Ouvrez un booster pour en obtenir !</p>
          :(
            <div className="flex flex-col gap-2">
              {displayCollection.map(c=>(
                <div key={c.id} className="rounded-xl p-2.5 border border-amber-900/40 flex gap-3 items-center" style={{background:'rgba(8,5,2,0.78)'}}>
                  <div className="shrink-0 transition-transform duration-150 hover:scale-110 active:scale-110"
                    onClick={()=>setZoomedCard(c)}>
                    <BoosterCardFace card={c} size='small' onClick={()=>setZoomedCard(c)}/>
                  </div>
                  <div className="flex-1 min-w-0 flex flex-col gap-1.5 justify-center">
                    {decks.length>0?(
                      <>
                        <span className="text-slate-400 text-[11px]">Ajouter à un deck :</span>
                        <div className="flex flex-wrap gap-1.5">
                          {decks.map(d=>{
                            const full=d.cards.length>=DECK_MAX_CARDS
                            return(
                              <button key={d.id} onClick={()=>!full&&handleAssignToDeck(c.id,d.id)} disabled={full} title={full?`Deck complet (${DECK_MAX_CARDS} max)`:undefined}
                                className={`text-[11px] px-2 py-0.5 rounded-md border transition-colors ${full?'border-slate-700 text-slate-600 cursor-not-allowed':'border-slate-600 text-slate-300 hover:border-emerald-500 hover:text-emerald-300'}`}>
                                {d.name}{full?' (plein)':''}
                              </button>
                            )
                          })}
                        </div>
                      </>
                    ):<span className="text-slate-500 text-xs">Créez un deck dans le Deck Builder pour y ajouter cette carte.</span>}
                  </div>
                  <MedBtn onClick={()=>handleSellCard(c.id)} title={`Vendre pour ${SELL_VALUE[c.rarity]||0} pièces`} color="#f59e0b" icon={<Coins size={14}/>} className="!px-2.5 !py-2 shrink-0">
                    {SELL_VALUE[c.rarity]||0}
                  </MedBtn>
                </div>
              ))}
            </div>
          )}
      </div>
      <BottomNav onPlay={onPlay} onDeckBuilder={onDeckBuilder} onBooster={onBooster} onAccount={onAccount} onShop={onShop} onSocial={onSocial} unreadCount={unreadCount} user={user}/>
      </div>
      {alchemyOpen&&(
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/70 backdrop-blur-sm px-4" onClick={()=>{setAlchemyOpen(false);setAlchemyRecipe(null);setAlchemySelected([])}}>
          <div className="rounded-2xl border border-amber-900/50 p-5 max-w-md w-full flex flex-col gap-3 max-h-[85vh]" style={{background:'linear-gradient(160deg,rgba(24,16,7,0.97),rgba(10,7,3,0.97))'}} onClick={e=>e.stopPropagation()}>
            <div className="flex items-center justify-between">
              <h3 className="text-amber-200 font-black text-lg flex items-center gap-2" style={CINZEL}><Sparkles size={18}/> Alchimie</h3>
              <button onClick={()=>{setAlchemyOpen(false);setAlchemyRecipe(null);setAlchemySelected([])}} className="text-slate-300 hover:text-white"><X size={18}/></button>
            </div>
            {!activeRecipe?(
              <>
                <p className="text-slate-200 text-xs leading-relaxed">
                  Choisissez une recette : les cartes requises seront sacrifiées pour améliorer l'une d'entre elles, garantie plus forte qu'avant — mais pas forcément d'une rareté supérieure. Une chance non négligeable existe que la fusion échoue et ne produise rien.
                </p>
                <div className="flex flex-col gap-2">
                  {Object.entries(ALCHEMY_RECIPES).map(([key,r])=>{
                    const have=Object.entries(r.requires).every(([rarity,count])=>collection.filter(c=>c.rarity===rarity).length>=count)
                    const ok=have&&coins>=ALCHEMY_COST
                    return(
                      <button key={key} onClick={()=>ok&&setAlchemyRecipe(key)} disabled={!ok}
                        className={`text-left rounded-xl p-3 border transition-colors ${ok?'border-purple-500/50 hover:border-purple-400 cursor-pointer':'border-slate-700 opacity-50 cursor-not-allowed'}`}
                        style={{background:'rgba(0,0,0,0.3)'}}>
                        <p className="text-amber-200 font-bold text-sm" style={CINZEL}>Améliorer une carte {r.label}</p>
                        <p className="text-slate-300 text-xs mt-1">
                          {Object.entries(r.requires).map(([rarity,count])=>`${count} ${ALCHEMY_RARITY_LABEL[rarity]}`).join(' + ')} · {ALCHEMY_COST} pièces · {Math.round(ALCHEMY_SUCCESS_RANGE[key].min*100)}-{Math.round(ALCHEMY_SUCCESS_RANGE[key].max*100)}% de réussite selon les cartes
                        </p>
                      </button>
                    )
                  })}
                </div>
              </>
            ):(
              <>
                <p className="text-slate-200 text-xs leading-relaxed">
                  Sélectionnez {Object.entries(activeRecipe.requires).map(([rarity,count])=>`${count} ${ALCHEMY_RARITY_LABEL[rarity]}`).join(' et ')} à sacrifier.
                </p>
                <p className="text-center text-sm font-bold" style={CINZEL}>
                  {alchemyChance==null
                    ?<span className="text-slate-400">Choisissez vos cartes pour voir la probabilité de réussite</span>
                    :<span className="text-purple-300">{Math.round(alchemyChance*100)}% de réussite avec cette sélection</span>}
                </p>
                <div className="overflow-y-auto flex-1 grid grid-cols-3 sm:grid-cols-4 gap-2 py-1">
                  {alchemyEligible.map(c=>{
                    const picked=alchemySelected.includes(c.id)
                    return(
                      <button key={c.id} onClick={()=>toggleAlchemySelect(c)} className={`relative rounded-lg transition-transform ${picked?'ring-2 ring-purple-400 scale-95':'hover:scale-105'}`}>
                        <BoosterCardFace card={c} size="small"/>
                        {picked&&<div className="absolute inset-0 bg-purple-500/30 rounded-lg flex items-center justify-center pointer-events-none"><Check size={20} className="text-white"/></div>}
                      </button>
                    )
                  })}
                  {alchemyEligible.length===0&&<p className="col-span-full text-slate-400 text-xs text-center py-4">Aucune carte éligible pour cette recette.</p>}
                </div>
                <div className="flex items-center justify-between gap-2 pt-2 border-t border-amber-900/40">
                  <button onClick={()=>{setAlchemyRecipe(null);setAlchemySelected([])}} className="text-slate-300 text-xs hover:text-white shrink-0">← Recettes</button>
                  <span className="text-slate-300 text-xs text-right">
                    {Object.entries(activeRecipe.requires).map(([rarity,count])=>`${alchemySelectedCards.filter(c=>c.rarity===rarity).length}/${count} ${ALCHEMY_RARITY_LABEL[rarity]}`).join(' · ')}
                  </span>
                </div>
                <MedBtn onClick={handleAlchemyCombine} disabled={!alchemyReady||coins<ALCHEMY_COST} color="#c084fc" icon={<Sparkles size={14}/>} className="w-full justify-center">Fusionner ({ALCHEMY_COST} pièces)</MedBtn>
              </>
            )}
          </div>
        </div>
      )}
      {alchemyResult&&(
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/80 backdrop-blur-sm px-4">
          <div className="rounded-2xl border border-amber-900/50 p-6 max-w-sm w-full flex flex-col items-center gap-3 text-center" style={{background:'linear-gradient(160deg,rgba(24,16,7,0.97),rgba(10,7,3,0.97))'}}>
            {alchemyResult.failed?(
              <>
                <p className="text-red-400 font-black text-lg" style={CINZEL_DEC}>Échec de la fusion…</p>
                <p className="text-slate-300 text-sm">Les cartes sacrifiées ont été perdues, sans rien en retour.</p>
              </>
            ):(
              <>
                {alchemyResult.jackpot&&<p className="text-fuchsia-300 font-black text-lg animate-pulse" style={CINZEL_DEC}>✨ Coup de maître ! ✨</p>}
                <BoosterCardFace card={alchemyResult.card} animate onClick={()=>setZoomedCard(alchemyResult.card)}/>
                <p className="text-amber-200 font-bold" style={CINZEL}>Nouvelle carte {alchemyResult.card.rarity} · {alchemyResult.card.total} pts</p>
              </>
            )}
            <MedBtn onClick={()=>setAlchemyResult(null)} color={alchemyResult.failed?'#a89484':'#34d399'} icon={<Sparkles size={14}/>}>Continuer</MedBtn>
          </div>
        </div>
      )}
    </div>
  )
}

// Sparkle burst around a just-purchased skin thumbnail — fixed spread (not
// random per render) so retriggering the animation looks the same every time.
const SKIN_PURCHASE_SPARKLES = Array.from({length:10},(_,i)=>{
  const angle=(i/10)*Math.PI*2
  return {x:Math.cos(angle)*42, y:Math.sin(angle)*42, delay:(i%3)*0.05, size:4+(i%3)*2}
})

// ═══════════════════════════════════════════════════════════════════════════════
//  SHOP SCREEN — spend coins on cosmetic card skins
// ═══════════════════════════════════════════════════════════════════════════════
function ShopScreen({onBack,coins,ownedSkins,onBuySkin,onPlay,onDeckBuilder,onBooster,onAccount,onSocial,unreadCount,user}){
  const[zoomedSkin,setZoomedSkin]=useState(null)
  const[justBought,setJustBought]=useState(null)
  const purchaseTimerRef=useRef(null)
  useEffect(()=>()=>{if(purchaseTimerRef.current)clearTimeout(purchaseTimerRef.current)},[])
  function handleBuy(skin){
    if(!onBuySkin(skin.id,skin.price))return
    setJustBought(skin.id)
    if(purchaseTimerRef.current)clearTimeout(purchaseTimerRef.current)
    purchaseTimerRef.current=setTimeout(()=>setJustBought(null),1100)
  }
  return(
    <div className="min-h-screen relative">
      <div className="bg-charta fixed inset-0 -z-10"/>
      <div className="min-h-screen pt-14 pb-28 px-4 flex flex-col items-center overflow-y-auto">
        <BackButton onClick={onBack} compact className="fixed top-[calc(0.75rem+env(safe-area-inset-top,0px))] left-3 z-20">Menu</BackButton>
        <CoinBadge coins={coins}/>
        <CardZoomOverlay card={zoomedSkin} onClose={()=>setZoomedSkin(null)} renderCard={(s,t)=>(
          <div className="w-[88vw] h-[88vw] max-w-[420px] max-h-[420px] rounded-2xl overflow-hidden border-4 relative"
            style={{borderColor:ownedSkins.includes(s.id)?'#34d399':'#8b6239'}}>
            <CardImageLayer imageUrl={`/images/card/${s.file}`} zoom className="absolute inset-0 w-full h-full object-cover" tilt={t.tilt} interacting={t.interacting}/>
            <div className="absolute bottom-0 inset-x-0 text-center py-3" style={{background:'rgba(0,0,0,0.65)'}}>
              <span className="text-amber-200 font-black text-xl" style={CINZEL_DEC}>{s.name}</span>
            </div>
          </div>
        )}/>

        <div className="max-w-lg w-full">
          <h2 className="text-3xl font-black mb-1" style={{...CINZEL_DEC,background:'linear-gradient(to bottom,#ffe566,#c9a020)',WebkitBackgroundClip:'text',WebkitTextFillColor:'transparent',filter:'drop-shadow(0 1px 10px rgba(0,0,0,1))'}}>Boutique</h2>
          <p className="text-xs mb-5 text-slate-300 drop-shadow-[0_1px_3px_rgba(0,0,0,0.9)]">
            Achetez des portraits exclusifs avec les pièces gagnées en ouvrant des boosters ou en vendant des cartes. Une fois possédé, un portrait est utilisable dans le Deck Builder et peut apparaître sur vos cartes générées aléatoirement.
          </p>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            {SKIN_CATALOG.map(skin=>{
              const owned=ownedSkins.includes(skin.id)
              const afford=coins>=skin.price
              const bought=justBought===skin.id
              return(
                <div key={skin.id} className="rounded-xl p-3 border border-amber-900/40 flex flex-col items-center gap-2" style={{background:'rgba(8,5,2,0.78)'}}>
                  <div className="relative">
                    <div onClick={()=>setZoomedSkin(skin)}
                      className={`w-20 h-20 rounded-lg overflow-hidden border-2 border-amber-800/50 relative cursor-zoom-in transition-transform hover:scale-105 ${bought?'skin-purchase-pop':''}`}>
                      <CardImageLayer imageUrl={`/images/card/${skin.file}`} className={`w-full h-full object-cover ${owned?'':'opacity-60'}`}/>
                      {!owned&&<div className="absolute inset-0 flex items-center justify-center bg-black/30"><Lock size={20} className="text-slate-300"/></div>}
                    </div>
                    {bought&&(
                      <>
                        <div className="absolute skin-purchase-burst pointer-events-none" style={{inset:'-55%'}}/>
                        {SKIN_PURCHASE_SPARKLES.map((s,i)=>(
                          <span key={i} className="skin-purchase-sparkle" style={{left:'50%',top:'50%',width:s.size,height:s.size,animationDelay:`${s.delay}s`,'--sx':`${s.x}px`,'--sy':`${s.y}px`}}/>
                        ))}
                      </>
                    )}
                  </div>
                  <span className="text-amber-200 font-bold text-sm text-center" style={CINZEL}>{skin.name}</span>
                  {owned
                    ?<span className={`text-emerald-400 text-xs font-bold flex items-center gap-1 ${bought?'skin-purchase-label':''}`}><Check size={12}/> {bought?'Acquis !':'Possédé'}</span>
                    :<MedBtn onClick={()=>handleBuy(skin)} disabled={!afford} color="#f59e0b" icon={<Coins size={13}/>}>{skin.price}</MedBtn>
                  }
                </div>
              )
            })}
          </div>
        </div>
        <BottomNav onPlay={onPlay} onDeckBuilder={onDeckBuilder} onBooster={onBooster} onAccount={onAccount} onShop={()=>{}} onSocial={onSocial} unreadCount={unreadCount} user={user}/>
      </div>
    </div>
  )
}

const DECKSELECT_SUBTITLE={
  ai:"Vous affronterez l'IA avec ce deck (l'IA joue avec un deck aléatoire).",
  local:'Ce deck sera utilisé par les deux joueurs de cette partie locale.',
  online:'Deck utilisé pour la partie que vous hébergez.',
  adventure:"Vous affronterez l'IA avec ce deck — en mode Aventure, chaque carte reçoit un élément (eau/feu/terre/air) et ne peut être posée que sur une case assortie ou vide d'élément.",
}
function DeckSelectScreen({mode,onBack,onSelect}){
  const[decks]=useState(()=>loadDecks().filter(isDeckValid))
  return(
    <div className="bg-charta min-h-screen py-8 px-4 flex flex-col items-center overflow-y-auto">
      <div className="max-w-lg w-full">
        <BackButton onClick={onBack} className="mb-6">Menu</BackButton>
        <h2 className="text-3xl font-black mb-2" style={{...CINZEL_DEC,background:'linear-gradient(to bottom,#ffe566,#c9a020)',WebkitBackgroundClip:'text',WebkitTextFillColor:'transparent',filter:'drop-shadow(0 1px 10px rgba(0,0,0,1))'}}>Choisissez votre deck</h2>
        {DECKSELECT_SUBTITLE[mode]&&<p className="text-slate-300 text-sm mb-5 drop-shadow-[0_1px_3px_rgba(0,0,0,0.9)]">{DECKSELECT_SUBTITLE[mode]}</p>}
        <div className="flex flex-col gap-3">
          <button onClick={()=>onSelect(null)} className="rounded-xl p-4 border border-amber-900/40 text-left transition-all duration-200 hover:border-amber-500 hover:-translate-y-0.5 hover:scale-[1.015] active:scale-[0.99]" style={{background:'rgba(8,5,2,0.78)'}}>
            <span className="text-amber-200 font-bold" style={CINZEL}>Deck aléatoire</span>
            <p className="text-slate-400 text-xs mt-0.5">6 à {DECK_MAX_CARDS} cartes générées aléatoirement (mélange de cartes faibles, moyennes et fortes), pour {DECK_MAX_POINTS} points au total</p>
          </button>
          {decks.map(d=>{
            const total=deckTotalPts(d)
            return(
              <button key={d.id} onClick={()=>onSelect(d)} className="rounded-xl p-4 border border-amber-900/40 text-left transition-all duration-200 hover:border-amber-500 hover:-translate-y-0.5 hover:scale-[1.015] active:scale-[0.99] flex items-center gap-2" style={{background:'rgba(8,5,2,0.78)'}}>
                {d.isDefault&&<Star size={14} className="text-amber-400 shrink-0" fill="currentColor"/>}
                <div className="min-w-0">
                  <span className="text-amber-200 font-bold truncate block" style={CINZEL}>{d.name}</span>
                  <span className="text-slate-400 text-xs">{d.cards.length} carte(s) · {total}/{DECK_MAX_POINTS} pts</span>
                </div>
              </button>
            )
          })}
          {decks.length===0&&<p className="text-slate-300 text-sm text-center py-6 drop-shadow-[0_1px_3px_rgba(0,0,0,0.9)]">Aucun deck valide. Créez-en un dans le Deck Builder, ou jouez avec un deck aléatoire.</p>}
        </div>
      </div>
    </div>
  )
}

// Lightweight level curve derived from existing win/loss stats — no new backend
// field needed. Wins count 4x more than losses so ranked skill still dominates,
// but every game played nudges progress forward too. xpForLevel(L)=25*(L-1)²
// is the inverse of level=1+floor(sqrt(xp)/5), so the two stay in sync.
function computeLevel(stats){
  const wins=stats?.wins||0,games=stats?.gamesPlayed||0
  const xp=wins*20+Math.max(0,games-wins)*5
  const level=1+Math.floor(Math.sqrt(xp)/5)
  const xpForLevel=lvl=>25*Math.pow(lvl-1,2)
  const xpFloor=xpForLevel(level),xpCeil=xpForLevel(level+1)
  const progress=xpCeil>xpFloor?(xp-xpFloor)/(xpCeil-xpFloor):1
  return{level,xp,progress:Math.min(1,Math.max(0,progress))}
}

// ═══════════════════════════════════════════════════════════════════════════════
//  ACCOUNT SCREEN — email/password + Google auth, stats, cache reset
// ═══════════════════════════════════════════════════════════════════════════════
// Dev-only cheat buttons on the Account screen — gated on this exact account so
// they can never show up for a normal player, logged in or not.
const DEV_USER_EMAIL='thodalf@gmail.com'
function AccountScreen({onBack,user,stats,onProfileUpdated,onLegal,onDeleteAccount,onReauthenticate,onPlay,onDeckBuilder,onBooster,onRules,onAccount,onShop,onSocial,unreadCount,
  soundOn,musicVolume,onMusicVolumeChange,sfxVolume,onSfxVolumeChange,onDevGrantCoins,onDevLevelUp}){
  const isDevUser=user&&(user.email===DEV_USER_EMAIL||user.displayName==='thodalf')
  const[authMode,setAuthMode]=useState('login') // 'login'|'register'
  const[email,setEmail]=useState('');const[password,setPassword]=useState('')
  const[error,setError]=useState('');const[loading,setLoading]=useState(false)
  const[consent,setConsent]=useState(false)
  const[pseudo,setPseudo]=useState('')
  const[pseudoSaving,setPseudoSaving]=useState(false)
  const[pseudoSaved,setPseudoSaved]=useState(false)
  const[pseudoError,setPseudoError]=useState('')
  const[confirmDelete,setConfirmDelete]=useState(false)
  const[deleting,setDeleting]=useState(false)
  const[deleteError,setDeleteError]=useState('')
  const[needsReauth,setNeedsReauth]=useState(false)
  const[reauthPassword,setReauthPassword]=useState('')
  const isGoogleAccount=user?.providerId==='google.com'

  // Pre-fill with the current pseudo, defaulting to the email prefix if none is set yet
  useEffect(()=>{
    if(user)setPseudo(user.displayName||user.email?.split('@')[0]||'')
  },[user?.uid,user?.displayName])

  async function handleEmailSubmit(e){
    e.preventDefault()
    if(authMode==='register'&&!consent){setError('Merci d\'accepter les CGU et la politique de confidentialité pour créer un compte.');return}
    setError('');setLoading(true)
    try{authMode==='register'?await registerWithEmail(email,password):await loginWithEmail(email,password)}
    catch(err){setError(err.message)}
    setLoading(false)
  }
  async function handleGoogle(){
    if(authMode==='register'&&!consent){setError('Merci d\'accepter les CGU et la politique de confidentialité pour créer un compte.');return}
    setError('');setLoading(true)
    try{await loginWithGoogle()}catch(err){setError(err.message)}
    setLoading(false)
  }
  async function handleDeleteAccount(){
    setDeleting(true);setDeleteError('')
    try{await onDeleteAccount();setDeleting(false)}
    catch(e){
      if(e?.code==='auth/requires-recent-login'){setNeedsReauth(true);setDeleting(false)}
      else{setDeleteError(e.message);setDeleting(false);setConfirmDelete(false)}
    }
  }
  async function handleReauthAndDelete(){
    setDeleting(true);setDeleteError('')
    try{
      await onReauthenticate(reauthPassword)
      setNeedsReauth(false);setReauthPassword('')
      await onDeleteAccount()
    }catch(e){setDeleteError(e.message)}
    setDeleting(false)
  }
  async function handleSavePseudo(){
    const trimmed=pseudo.trim();if(!trimmed)return
    setPseudoSaving(true);setPseudoError('');setPseudoSaved(false)
    try{
      await claimUsername(user.uid,trimmed) // throws if already taken by someone else
      await updateDisplayName(trimmed)
      onProfileUpdated?.()
      setPseudoSaved(true);setTimeout(()=>setPseudoSaved(false),2000)
    }catch(e){setPseudoError(e.message)}
    setPseudoSaving(false)
  }
  const total=stats?.gamesPlayed||0
  const{level,progress}=computeLevel(stats)
  return(
    <div className="relative min-h-screen">
    <div className="bg-charta fixed inset-0" aria-hidden="true"/>
    <div className="relative min-h-screen py-8 pb-28 px-4 flex flex-col items-center overflow-y-auto">
      <div className="max-w-sm w-full">
        <BackButton onClick={onBack} className="mb-6">Menu</BackButton>
        <h2 className="text-3xl font-black mb-5" style={{...CINZEL_DEC,background:'linear-gradient(to bottom,#ffe566,#c9a020)',WebkitBackgroundClip:'text',WebkitTextFillColor:'transparent',filter:'drop-shadow(0 1px 10px rgba(0,0,0,1))'}}>Mon Compte</h2>

        {user?(
          <div className="rounded-xl p-4 mb-4 border border-amber-900/40" style={{background:'rgba(8,5,2,0.78)'}}>
            <div className="flex items-center gap-2 mb-3">
              <UserCircle size={22} className="text-amber-400 shrink-0"/>
              <span className="text-amber-200 font-bold truncate" style={CINZEL}>{user.displayName||user.email}</span>
            </div>
            <div className="wood-btn rounded-lg px-3 py-2 mb-4 flex items-center gap-3">
              <Star size={18} className="text-amber-300 shrink-0" fill="currentColor"/>
              <div className="flex-1 min-w-0">
                <div className="flex items-baseline justify-between mb-1">
                  <span className="font-bold text-sm" style={{...CINZEL,color:'#e8c766',textShadow:'0 1px 2px rgba(0,0,0,0.85)'}}>Niveau {level}</span>
                </div>
                <div className="h-1.5 rounded-full bg-black/50 border border-amber-900/40 overflow-hidden">
                  <div className="h-full rounded-full bg-gradient-to-r from-amber-700 via-amber-400 to-amber-200" style={{width:`${Math.round(progress*100)}%`}}/>
                </div>
              </div>
            </div>
            {isDevUser&&(
              <div className="flex gap-2 mb-4">
                <MedBtn onClick={onDevGrantCoins} color="#f59e0b" icon={<Coins size={13}/>} className="flex-1 justify-center">Argent gratuit</MedBtn>
                <MedBtn onClick={onDevLevelUp} color="#34d399" icon={<Star size={13}/>} className="flex-1 justify-center">Monter de niveau</MedBtn>
              </div>
            )}
            <label className="text-slate-400 text-[11px] mb-1 block">Pseudo (affiché en partie)</label>
            <div className="flex gap-2 mb-1">
              <input value={pseudo} onChange={e=>setPseudo(sanitizePseudoInput(e.target.value))} maxLength={PSEUDO_MAX_LEN} placeholder="Pseudo"
                className="flex-1 min-w-0 bg-slate-800 text-slate-200 text-sm border border-slate-700 rounded-lg px-3 py-2 outline-none focus:border-amber-500"/>
              <MedBtn onClick={handleSavePseudo} disabled={pseudoSaving||!pseudo.trim()||pseudo.trim()===(user.displayName||'')}
                color={pseudoSaved?'#34d399':'#c9a020'} icon={<Check size={14}/>} className="shrink-0">
                {pseudoSaving?'…':pseudoSaved?'Enregistré':'Valider'}
              </MedBtn>
            </div>
            {pseudoError&&<p className="text-red-400 text-xs mb-3">{pseudoError}</p>}
            <div className="grid grid-cols-3 gap-2 text-center mb-4 mt-3">
              <div><div className="text-xl font-black text-amber-300">{total}</div><div className="text-[10px] text-slate-400 uppercase tracking-wide">Parties</div></div>
              <div><div className="text-xl font-black text-emerald-400">{stats?.wins||0}</div><div className="text-[10px] text-slate-400 uppercase tracking-wide">Victoires</div></div>
              <div><div className="text-xl font-black text-red-400">{stats?.losses||0}</div><div className="text-[10px] text-slate-400 uppercase tracking-wide">Défaites</div></div>
            </div>
            <MedBtn onClick={()=>{teardownPush(user.uid).catch(()=>{});logout()}} color="#ef4444" icon={<LogOut size={14}/>} className="w-full">Se déconnecter</MedBtn>
          </div>
        ):null}
        {user&&(
          <div className="rounded-xl p-4 mb-4 border border-red-900/40" style={{background:'rgba(20,4,4,0.6)'}}>
            <h3 className="text-red-400 font-bold mb-1 text-sm" style={CINZEL}>Zone dangereuse</h3>
            <p className="text-slate-400 text-xs mb-3">Supprime définitivement votre compte, vos decks, votre collection, vos pièces, vos amis et vos statistiques. Cette action est irréversible.</p>
            {deleteError&&<p className="text-red-400 text-xs mb-3">{deleteError}</p>}
            {needsReauth?(
              <div className="flex flex-col gap-2">
                <p className="text-amber-300 text-xs">Reconnexion requise pour confirmer une action aussi sensible.</p>
                {isGoogleAccount?(
                  <MedBtn onClick={handleReauthAndDelete} disabled={deleting} color="#ef4444" icon={<Trash2 size={14}/>} className="w-full justify-center">
                    {deleting?'Suppression…':'Se reconnecter avec Google et supprimer'}
                  </MedBtn>
                ):(
                  <>
                    <label className="flex items-center gap-2 bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 focus-within:border-red-500">
                      <Lock size={14} className="text-slate-500 shrink-0"/>
                      <input type="password" autoComplete="current-password" value={reauthPassword} onChange={e=>setReauthPassword(e.target.value)} placeholder="Mot de passe" className="bg-transparent text-slate-200 text-sm outline-none flex-1 min-w-0"/>
                    </label>
                    <MedBtn onClick={handleReauthAndDelete} disabled={deleting||!reauthPassword} color="#ef4444" icon={<Trash2 size={14}/>} className="w-full justify-center">
                      {deleting?'Suppression…':'Confirmer et supprimer'}
                    </MedBtn>
                  </>
                )}
                <MedBtn onClick={()=>{setNeedsReauth(false);setConfirmDelete(false);setReauthPassword('')}} disabled={deleting} color="#a89484" className="w-full justify-center">Annuler</MedBtn>
              </div>
            ):confirmDelete?(
              <div className="flex gap-2">
                <MedBtn onClick={handleDeleteAccount} disabled={deleting} color="#ef4444" icon={<Trash2 size={14}/>} className="flex-1 justify-center">
                  {deleting?'Suppression…':'Confirmer la suppression'}
                </MedBtn>
                <MedBtn onClick={()=>setConfirmDelete(false)} disabled={deleting} color="#a89484" className="flex-1 justify-center">Annuler</MedBtn>
              </div>
            ):(
              <MedBtn onClick={()=>setConfirmDelete(true)} color="#ef4444" icon={<Trash2 size={14}/>} className="w-full">Supprimer mon compte</MedBtn>
            )}
          </div>
        )}
        {!user&&(
          <div className="rounded-xl p-4 mb-4 border border-amber-900/40" style={{background:'rgba(8,5,2,0.78)'}}>
            <div className="flex gap-2 mb-3">
              <button type="button" onClick={()=>setAuthMode('login')}
                className={`flex-1 text-xs font-bold py-1.5 rounded-lg transition-all duration-200 hover:scale-105 active:scale-95 ${authMode==='login'?'bg-amber-600/30 text-amber-300':'text-slate-400 hover:text-white'}`} style={CINZEL}>Connexion</button>
              <button type="button" onClick={()=>setAuthMode('register')}
                className={`flex-1 text-xs font-bold py-1.5 rounded-lg transition-all duration-200 hover:scale-105 active:scale-95 ${authMode==='register'?'bg-amber-600/30 text-amber-300':'text-slate-400 hover:text-white'}`} style={CINZEL}>Créer un compte</button>
            </div>
            <form onSubmit={handleEmailSubmit} className="flex flex-col gap-2 mb-3">
              <label className="flex items-center gap-2 bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 focus-within:border-amber-500">
                <Mail size={14} className="text-slate-500 shrink-0"/>
                <input type="email" required autoComplete="email" value={email} onChange={e=>setEmail(e.target.value)} placeholder="Email" className="bg-transparent text-slate-200 text-sm outline-none flex-1 min-w-0"/>
              </label>
              <label className="flex items-center gap-2 bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 focus-within:border-amber-500">
                <Lock size={14} className="text-slate-500 shrink-0"/>
                {/* Only register enforces the stronger 8-char minimum client-side — existing
                    accounts may have a shorter (still valid) password and must still be able
                    to log in, so login keeps Firebase's own 6-char floor. */}
                <input type="password" required minLength={authMode==='register'?8:6} autoComplete={authMode==='register'?'new-password':'current-password'} value={password} onChange={e=>setPassword(e.target.value)} placeholder="Mot de passe" className="bg-transparent text-slate-200 text-sm outline-none flex-1 min-w-0"/>
              </label>
              {authMode==='register'&&(
                <label className="flex items-start gap-2 text-slate-400 text-[11px] leading-snug cursor-pointer select-none">
                  <input type="checkbox" checked={consent} onChange={e=>setConsent(e.target.checked)} className="mt-0.5 shrink-0"/>
                  <span>
                    J'accepte les <button type="button" onClick={()=>onLegal('cgu')} className="text-amber-400 underline underline-offset-2">CGU</button> et la <button type="button" onClick={()=>onLegal('privacy')} className="text-amber-400 underline underline-offset-2">politique de confidentialité</button>.
                  </span>
                </label>
              )}
              {error&&<p className="text-red-400 text-xs">{error}</p>}
              <MedBtn color="#60a5fa" icon={<LogIn size={14}/>} className="w-full" disabled={loading||(authMode==='register'&&!consent)}>
                {authMode==='register'?'Créer mon compte':'Se connecter'}
              </MedBtn>
            </form>
            <div className="flex items-center gap-2 my-3"><div className="flex-1 h-px bg-slate-700"/><span className="text-slate-500 text-[10px] uppercase">ou</span><div className="flex-1 h-px bg-slate-700"/></div>
            <MedBtn onClick={handleGoogle} disabled={loading||(authMode==='register'&&!consent)} color="#e5e7eb" icon={<span className="text-sm font-black">G</span>} className="w-full">Continuer avec Google</MedBtn>
          </div>
        )}

        <div className="rounded-xl p-4 mb-4 border border-amber-900/40" style={{background:'rgba(8,5,2,0.78)'}}>
          <h3 className="text-amber-300 font-bold mb-3 text-sm" style={CINZEL}>Son</h3>
          <label className="flex items-center gap-3 mb-3">
            <span className="text-slate-400 text-[11px] w-16 shrink-0">Musique</span>
            <input type="range" min={0} max={1} step={0.05} value={musicVolume} disabled={!soundOn}
              onChange={e=>onMusicVolumeChange(parseFloat(e.target.value))}
              className="flex-1 accent-amber-500 disabled:opacity-30 cursor-pointer"/>
          </label>
          <label className="flex items-center gap-3">
            <span className="text-slate-400 text-[11px] w-16 shrink-0">Bruitage</span>
            <input type="range" min={0} max={1} step={0.05} value={sfxVolume} disabled={!soundOn}
              onChange={e=>onSfxVolumeChange(parseFloat(e.target.value))}
              className="flex-1 accent-amber-500 disabled:opacity-30 cursor-pointer"/>
          </label>
          {!soundOn&&<p className="text-slate-500 text-[10px] mt-2">Le son est coupé — réactivez-le avec l'icône en haut à droite.</p>}
        </div>

        <div className="rounded-xl p-4 mb-4 border border-amber-900/40" style={{background:'rgba(8,5,2,0.78)'}}>
          <h3 className="text-amber-300 font-bold mb-1 text-sm" style={CINZEL}>Aide</h3>
          <MedBtn onClick={onRules} color="#fbbf24" icon={<BookOpen size={14}/>} className="w-full">Règles du jeu</MedBtn>
        </div>

        <div className="rounded-xl p-4 mb-4 border border-amber-900/40" style={{background:'rgba(8,5,2,0.78)'}}>
          <h3 className="text-amber-300 font-bold mb-1 text-sm" style={CINZEL}>Légal</h3>
          <div className="flex gap-2">
            <MedBtn onClick={()=>onLegal('cgu')} color="#a89484" className="flex-1 justify-center">CGU</MedBtn>
            <MedBtn onClick={()=>onLegal('privacy')} color="#a89484" className="flex-1 justify-center">Confidentialité</MedBtn>
          </div>
        </div>

        <div className="rounded-xl p-4 border border-amber-900/40" style={{background:'rgba(8,5,2,0.78)'}}>
          <h3 className="text-amber-300 font-bold mb-1 text-sm" style={CINZEL}>Application</h3>
          <p className="text-slate-400 text-xs mb-3">En cas d'affichage figé après une mise à jour du jeu, videz le cache pour forcer le rechargement de la dernière version.</p>
          <MedBtn onClick={forceClearCacheAndReload} color="#fbbf24" icon={<RefreshCw size={14}/>} className="w-full">Vider le cache & recharger</MedBtn>
        </div>
      </div>
      <BottomNav onPlay={onPlay} onDeckBuilder={onDeckBuilder} onBooster={onBooster} onAccount={onAccount} onShop={onShop} onSocial={onSocial} unreadCount={unreadCount} user={user}/>
    </div>
    </div>
  )
}
// ═══════════════════════════════════════════════════════════════════════════════
//  SOCIAL SCREEN — friends, friend requests, notifications
// ═══════════════════════════════════════════════════════════════════════════════
const NOTIF_ICON={friend_request:UserPlus,friend_accept:Check,challenge:Swords,match_result:Bell,level_up:Star,trade_offer:ArrowRightLeft,trade_accepted:Check,trade_declined:X}
const TRADE_STATUS_LABEL={pending:'en attente',accepted:'acceptée',declined:'refusée',cancelled:'annulée',completed:'terminée',failed:'échouée'}
// LocalNotifications ids must be 32-bit ints, but Firebase push ids are
// strings — a simple stable string hash (Java String.hashCode-style) keeps
// the same RTDB notification always mapping to the same local-notification
// id, so re-scheduling never spawns duplicate banners for the same item.
function hashNotifId(str){
  let h=0
  for(let i=0;i<str.length;i++)h=(h*31+str.charCodeAt(i))|0
  return (h&0x7fffffff)||1
}
function notifText(n){
  if(n.type==='friend_request')return `${n.fromPseudo} vous a envoyé une demande d'ami.`
  if(n.type==='friend_accept')return `${n.byPseudo} a accepté votre demande d'ami.`
  if(n.type==='challenge')return `${n.fromPseudo} vous défie en duel !`
  if(n.type==='match_result')return n.result==='draw'?`Partie nulle contre ${n.opponentPseudo}.`:n.result==='win'?`Victoire contre ${n.opponentPseudo} !`:`Défaite contre ${n.opponentPseudo}.`
  if(n.type==='level_up')return `Niveau ${n.level} atteint ! +${n.boosters} booster${n.boosters>1?'s':''} gratuit${n.boosters>1?'s':''} et ${n.coins} pièces.`
  if(n.type==='trade_offer')return `${n.fromPseudo} vous propose un échange.`
  if(n.type==='trade_accepted')return 'Votre échange a été accepté.'
  if(n.type==='trade_declined')return 'Votre échange a été refusé.'
  return ''
}
// Overlay for proposing a trade to a friend — cards and/or coins on each
// side. The friend's own collection is fetched on open via loadFriendCollection
// (allowed read-only for friends, see database.rules.json); coins are never
// exposed cross-account, so the "vous demandez" gold input has no visible
// balance cap — resolveTrade (functions/index.js) enforces affordability
// server-side regardless of what the proposer guesses here.
function TradeSideSection({title,cards,selected,onToggle,coins,onCoinsChange,maxCoins,loading,error}){
  return(
    <div className="rounded-xl p-3 border border-amber-900/40" style={{background:'rgba(8,5,2,0.6)'}}>
      <h4 className="text-amber-300 text-xs font-bold mb-2" style={CINZEL}>{title}</h4>
      {loading&&<p className="text-slate-400 text-xs mb-2">Chargement…</p>}
      {error&&<p className="text-red-400 text-xs mb-2">{error}</p>}
      {cards&&(cards.length===0
        ?<p className="text-slate-500 text-xs mb-2">Aucune carte disponible.</p>
        :(
          <div className="flex flex-wrap gap-1.5 mb-2 max-h-40 overflow-y-auto">
            {cards.map(c=>{
              const isSel=selected.has(c.id)
              return(
                <button key={c.id} onClick={()=>onToggle(c.id)}
                  className={`relative rounded-lg border-2 transition-all duration-150 ${isSel?'border-amber-400 scale-95':'border-transparent hover:border-amber-700'}`}>
                  <BoosterCardFace card={c} size="small"/>
                  {isSel&&<span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-amber-400 text-black text-[10px] font-bold flex items-center justify-center">✓</span>}
                </button>
              )
            })}
          </div>
        ))}
      <label className="flex items-center gap-2 text-xs text-slate-300">
        <Coins size={13} className="text-amber-400"/>
        <input type="number" min={0} max={maxCoins} value={coins===0?'':coins} placeholder="0"
          onChange={e=>{
            const raw=e.target.value
            if(raw==='')return onCoinsChange(0)
            const n=Math.max(0,Number(raw)||0)
            onCoinsChange(maxCoins!=null?Math.min(maxCoins,n):n)
          }}
          className="w-20 bg-slate-800 border border-slate-700 rounded px-2 py-1 text-slate-200 outline-none focus:border-amber-500"/>
        pièces
      </label>
    </div>
  )
}
function TradeOfferModal({friend,myCollection,myCoins,onClose,onSubmit}){
  const[friendCollection,setFriendCollection]=useState(null)
  const[loadError,setLoadError]=useState('')
  const[offerIds,setOfferIds]=useState(()=>new Set())
  const[requestIds,setRequestIds]=useState(()=>new Set())
  const[offerCoins,setOfferCoins]=useState(0)
  const[requestCoins,setRequestCoins]=useState(0)
  const[sending,setSending]=useState(false)
  const[error,setError]=useState('')

  useEffect(()=>{
    loadFriendCollection(friend.uid).then(setFriendCollection)
      .catch(()=>setLoadError("Impossible de charger la collection de votre ami."))
  },[friend.uid])

  function toggle(setSet,id){setSet(prev=>{const next=new Set(prev);next.has(id)?next.delete(id):next.add(id);return next})}
  const empty=offerIds.size===0&&requestIds.size===0&&offerCoins<=0&&requestCoins<=0

  async function handleSubmit(){
    setSending(true);setError('')
    try{
      await onSubmit(Array.from(offerIds),offerCoins,Array.from(requestIds),requestCoins)
      onClose()
    }catch(e){setError(e.message||"Échec de l'envoi.");setSending(false)}
  }

  return(
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/70 backdrop-blur-sm px-4" onClick={onClose}>
      <div className="rounded-2xl border border-amber-900/50 p-4 max-w-sm w-full flex flex-col gap-3 max-h-[85vh]" style={{background:'linear-gradient(160deg,rgba(24,16,7,0.97),rgba(10,7,3,0.97))'}} onClick={e=>e.stopPropagation()}>
        <div className="flex items-center justify-between px-1 pb-2 border-b border-amber-900/30">
          <h3 className="text-amber-200 font-black text-base flex items-center gap-2" style={CINZEL}><ArrowRightLeft size={16}/> Échange avec {friend.pseudo}</h3>
          <button onClick={onClose} className="text-slate-300 hover:text-white shrink-0"><X size={18}/></button>
        </div>
        <div className="overflow-y-auto flex flex-col gap-3 -mx-1 px-1">
          <TradeSideSection title="Vous offrez" cards={myCollection} selected={offerIds} onToggle={id=>toggle(setOfferIds,id)}
            coins={offerCoins} onCoinsChange={setOfferCoins} maxCoins={myCoins}/>
          <TradeSideSection title={`Vous demandez à ${friend.pseudo}`} cards={friendCollection} loading={friendCollection===null&&!loadError} error={loadError}
            selected={requestIds} onToggle={id=>toggle(setRequestIds,id)} coins={requestCoins} onCoinsChange={setRequestCoins}/>
        </div>
        {error&&<p className="text-red-400 text-xs">{error}</p>}
        <div className="flex gap-2">
          <MedBtn onClick={onClose} color="#a89484" className="flex-1 justify-center">Annuler</MedBtn>
          <MedBtn onClick={handleSubmit} disabled={sending||empty} color="#7cb87c" icon={<Send size={14}/>} className="flex-1 justify-center">
            {sending?'Envoi…':'Proposer'}
          </MedBtn>
        </div>
      </div>
    </div>
  )
}
// Read-only counterpart to TradeSideSection — no selection, just what's
// actually on that side of an already-made offer.
function TradeSideDisplay({title,cards,coins,loading,error}){
  const nothing=cards&&cards.length===0&&!coins
  return(
    <div className="rounded-xl p-3 border border-amber-900/40" style={{background:'rgba(8,5,2,0.6)'}}>
      <h4 className="text-amber-300 text-xs font-bold mb-2" style={CINZEL}>{title}</h4>
      {loading&&<p className="text-slate-400 text-xs mb-2">Chargement…</p>}
      {error&&<p className="text-red-400 text-xs mb-2">{error}</p>}
      {cards&&cards.length>0&&(
        <div className="flex flex-wrap gap-1.5 mb-2">
          {cards.map(c=><BoosterCardFace key={c.id} card={c} size="small"/>)}
        </div>
      )}
      {coins>0&&(
        <p className="flex items-center gap-1.5 text-xs text-slate-300"><Coins size={13} className="text-amber-400"/>{coins} pièces</p>
      )}
      {nothing&&<p className="text-slate-500 text-xs">Rien.</p>}
    </div>
  )
}
// Shows the real content of a trade offer (cards + coins on both sides)
// instead of a blind "X vous propose un échange." — works for both
// directions: an incoming offer already carries everything needed
// (tradeOffers/{myUid}/{tradeId}, from subscribeTradeOffers), while an
// outgoing one (tradeOffersSent only mirrors toUid/toPseudo/status) needs an
// extra fetch of the real record at tradeOffers/{toUid}/{tradeId} — allowed
// for the sender too, see database.rules.json's nested read rule. The other
// side's cards are resolved against their collection (loadFriendCollection,
// read-only between friends); our own side is already known locally.
function TradeDetailModal({trade,direction,onClose,onAccept,onDecline,onCancel}){
  const isIncoming=direction==='incoming'
  const otherUid=isIncoming?trade.fromUid:trade.toUid
  const otherPseudo=isIncoming?trade.fromPseudo:trade.toPseudo
  const[full,setFull]=useState(isIncoming?trade:null)
  const[loadError,setLoadError]=useState('')
  const[otherCollection,setOtherCollection]=useState(null)
  const[myCollection]=useState(()=>loadCollection())
  const[busy,setBusy]=useState(false)

  useEffect(()=>{
    if(isIncoming)return
    getTradeOffer(trade.toUid,trade.id).then(t=>t?setFull(t):setLoadError("Cette offre n'existe plus."))
      .catch(()=>setLoadError("Impossible de charger le détail de l'offre."))
  },[trade.id,trade.toUid,isIncoming])

  useEffect(()=>{
    loadFriendCollection(otherUid).then(setOtherCollection)
      .catch(()=>setLoadError(e=>e||'Impossible de charger les cartes.'))
  },[otherUid])

  const offerIds=full?.offerCardIds||[]
  const requestIds=full?.requestCardIds||[]
  // offerCardIds/offerCoins always describe what the sender (fromUid) gives —
  // for an incoming trade that's the other side giving to us; for an outgoing
  // one, we're the sender, so it's what we give.
  const givenByMe=isIncoming?myCollection.filter(c=>requestIds.includes(c.id)):myCollection.filter(c=>offerIds.includes(c.id))
  const givenByOther=otherCollection?otherCollection.filter(c=>isIncoming?offerIds.includes(c.id):requestIds.includes(c.id)):null
  const myCoins=isIncoming?(full?.requestCoins||0):(full?.offerCoins||0)
  const otherCoins=isIncoming?(full?.offerCoins||0):(full?.requestCoins||0)

  async function act(fn){
    setBusy(true)
    try{await fn(trade.id);onClose()}
    catch{setBusy(false)}
  }

  return(
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/70 backdrop-blur-sm px-4" onClick={onClose}>
      <div className="rounded-2xl border border-amber-900/50 p-4 max-w-sm w-full flex flex-col gap-3 max-h-[85vh]" style={{background:'linear-gradient(160deg,rgba(24,16,7,0.97),rgba(10,7,3,0.97))'}} onClick={e=>e.stopPropagation()}>
        <div className="flex items-center justify-between px-1 pb-2 border-b border-amber-900/30">
          <h3 className="text-amber-200 font-black text-base flex items-center gap-2" style={CINZEL}><ArrowRightLeft size={16}/> {isIncoming?`Offre de ${otherPseudo}`:`Offre à ${otherPseudo}`}</h3>
          <button onClick={onClose} className="text-slate-300 hover:text-white shrink-0"><X size={18}/></button>
        </div>
        {!full&&!loadError&&<p className="text-slate-400 text-sm text-center py-4">Chargement…</p>}
        {loadError&&!full&&<p className="text-red-400 text-xs">{loadError}</p>}
        {full&&(
          <div className="overflow-y-auto flex flex-col gap-3 -mx-1 px-1">
            <TradeSideDisplay title="Vous donnez" cards={givenByMe} coins={myCoins}/>
            <TradeSideDisplay title={`${otherPseudo} donne`} cards={givenByOther} coins={otherCoins} loading={givenByOther===null&&!loadError} error={loadError}/>
          </div>
        )}
        {full&&full.status!=='pending'&&(
          <p className="text-slate-400 text-xs text-center">Statut : {TRADE_STATUS_LABEL[full.status]||full.status}</p>
        )}
        {full&&full.status==='pending'&&(
          <div className="flex gap-2">
            {isIncoming?(
              <>
                <MedBtn onClick={()=>act(onDecline)} disabled={busy} color="#ef4444" icon={<X size={14}/>} className="flex-1 justify-center">Refuser</MedBtn>
                <MedBtn onClick={()=>act(onAccept)} disabled={busy} color="#34d399" icon={<Check size={14}/>} className="flex-1 justify-center">Accepter</MedBtn>
              </>
            ):(
              <MedBtn onClick={()=>act(id=>onCancel(id,trade.toUid))} disabled={busy} color="#ef4444" icon={<X size={14}/>} className="flex-1 justify-center">Annuler l'offre</MedBtn>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
// A friend's public profile — their win/loss record (read-only for friends,
// see database.rules.json's nested users/$uid/stats rule) plus the two
// per-friend actions, pulled out of the "Mes amis" row into one dedicated
// view instead of duplicating both buttons on every row.
function FriendProfileModal({friend,onClose,onChallenge,onTrade}){
  const[stats,setStats]=useState(null)
  useEffect(()=>subscribeStats(friend.uid,setStats),[friend.uid])
  const total=(stats?.wins||0)+(stats?.losses||0)
  return(
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/70 backdrop-blur-sm px-4" onClick={onClose}>
      <div className="rounded-2xl border border-amber-900/50 p-4 max-w-sm w-full flex flex-col gap-3" style={{background:'linear-gradient(160deg,rgba(24,16,7,0.97),rgba(10,7,3,0.97))'}} onClick={e=>e.stopPropagation()}>
        <div className="flex items-center justify-between px-1 pb-2 border-b border-amber-900/30">
          <h3 className="text-amber-200 font-black text-lg flex items-center gap-2 truncate" style={CINZEL}><UserCircle size={18}/> {friend.pseudo}</h3>
          <button onClick={onClose} className="text-slate-300 hover:text-white shrink-0"><X size={18}/></button>
        </div>
        <div className="grid grid-cols-3 gap-2 text-center">
          <div><div className="text-xl font-black text-amber-300">{total}</div><div className="text-[10px] text-slate-400 uppercase tracking-wide">Parties</div></div>
          <div><div className="text-xl font-black text-emerald-400">{stats?.wins||0}</div><div className="text-[10px] text-slate-400 uppercase tracking-wide">Victoires</div></div>
          <div><div className="text-xl font-black text-red-400">{stats?.losses||0}</div><div className="text-[10px] text-slate-400 uppercase tracking-wide">Défaites</div></div>
        </div>
        <div className="flex gap-2 pt-1">
          <MedBtn onClick={()=>{onChallenge();onClose()}} color="#7cb87c" icon={<Swords size={14}/>} className="flex-1 justify-center">Défier</MedBtn>
          <MedBtn onClick={()=>{onTrade();onClose()}} color="#c9a020" icon={<ArrowRightLeft size={14}/>} className="flex-1 justify-center">Échanger</MedBtn>
        </div>
      </div>
    </div>
  )
}
function SocialScreen({onBack,user,friends,friendRequests,onSendRequest,onRespondRequest,onChallengeFriend,onPlay,onDeckBuilder,onBooster,onAccount,onShop,coins,tradeOffersSent,incomingTrades,onSendTradeOffer,onCancelTradeOffer,onViewIncomingTrade,onViewOutgoingTrade,onDeleteIncomingTradeHistory,onDeleteOutgoingTradeHistory}){
  const[pseudoInput,setPseudoInput]=useState('')
  const[sendError,setSendError]=useState('')
  const[sendOk,setSendOk]=useState('')
  const[sending,setSending]=useState(false)
  const[tradingWith,setTradingWith]=useState(null)
  const[viewingFriend,setViewingFriend]=useState(null)
  // Local snapshot only (not cloud-merged like DeckBuilder/BoosterScreen) —
  // just needs a reasonably current list to pick cards to offer; resolveTrade
  // (functions/index.js) re-validates real ownership server-side regardless.
  const[collection]=useState(()=>loadCollection())

  if(!user)return(
    <div className="bg-charta min-h-screen flex flex-col items-center justify-center gap-5 px-4">
      <div className="text-6xl select-none">🔒</div>
      <p className="text-amber-300 font-bold text-xl text-center drop-shadow-[0_1px_4px_rgba(0,0,0,0.9)]" style={CINZEL}>Connexion requise</p>
      <p className="text-slate-300 text-sm text-center max-w-xs drop-shadow-[0_1px_3px_rgba(0,0,0,0.9)]">Connectez-vous pour ajouter des amis et leur envoyer des défis.</p>
      <BackButton onClick={onBack}>Menu</BackButton>
    </div>
  )

  async function handleSend(e){
    e.preventDefault()
    const p=pseudoInput.trim();if(!p)return
    setSendError('');setSendOk('');setSending(true)
    try{await onSendRequest(p);setSendOk('Demande envoyée !');setPseudoInput('')}
    catch(err){setSendError(err.message)}
    setSending(false)
  }

  const sectionCls="rounded-xl p-4 mb-4 border border-amber-900/40"
  const sectionStyle={background:'rgba(8,5,2,0.78)'}

  return(
    <div className="bg-charta min-h-screen py-8 pb-28 px-4 flex flex-col items-center overflow-y-auto">
      <div className="max-w-sm w-full">
        <BackButton onClick={onBack} className="mb-6">Menu</BackButton>
        <h2 className="text-3xl font-black mb-5" style={{...CINZEL_DEC,background:'linear-gradient(to bottom,#ffe566,#c9a020)',WebkitBackgroundClip:'text',WebkitTextFillColor:'transparent',filter:'drop-shadow(0 1px 10px rgba(0,0,0,1))'}}>Amis</h2>

        <div className={sectionCls} style={sectionStyle}>
          <h3 className="text-amber-300 font-bold mb-2 flex items-center gap-1.5" style={CINZEL}><UserPlus size={15}/> Ajouter un ami</h3>
          <form onSubmit={handleSend} className="flex gap-2">
            <input value={pseudoInput} onChange={e=>setPseudoInput(sanitizePseudoInput(e.target.value))} maxLength={PSEUDO_MAX_LEN} placeholder="Pseudo"
              className="flex-1 min-w-0 bg-slate-800 text-slate-200 text-sm border border-slate-700 rounded-lg px-3 py-2 outline-none focus:border-amber-500"/>
            <MedBtn disabled={sending||!pseudoInput.trim()} color="#7cb87c" icon={<Send size={14}/>} className="shrink-0">Envoyer</MedBtn>
          </form>
          {sendError&&<p className="text-red-400 text-xs mt-2">{sendError}</p>}
          {sendOk&&<p className="text-emerald-400 text-xs mt-2">{sendOk}</p>}
        </div>

        {friendRequests.length>0&&(
          <div className={sectionCls} style={sectionStyle}>
            <h3 className="text-amber-300 font-bold mb-2" style={CINZEL}>Demandes reçues</h3>
            <div className="flex flex-col gap-2">
              {friendRequests.map(r=>(
                <div key={r.fromUid} className="flex items-center justify-between gap-2">
                  <span className="text-slate-200 text-sm truncate">{r.fromPseudo}</span>
                  <div className="flex gap-1.5 shrink-0">
                    <MedBtn onClick={()=>onRespondRequest(r.fromUid,r.fromPseudo,true)} color="#34d399" icon={<Check size={12}/>} className="!px-2 !py-1.5 !text-xs">Accepter</MedBtn>
                    <MedBtn onClick={()=>onRespondRequest(r.fromUid,r.fromPseudo,false)} color="#ef4444" icon={<X size={12}/>} className="!px-2 !py-1.5 !text-xs">Refuser</MedBtn>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className={sectionCls} style={sectionStyle}>
          <h3 className="text-amber-300 font-bold mb-2" style={CINZEL}>Mes amis ({friends.length})</h3>
          {friends.length===0
            ?<p className="text-slate-400 text-xs">Aucun ami pour l'instant — ajoutez-en un par pseudo ci-dessus.</p>
            :(
              <div className="flex flex-col gap-2">
                {friends.map(f=>(
                  <button key={f.uid} onClick={()=>setViewingFriend(f)}
                    className="flex items-center justify-between gap-2 text-left hover:bg-black/20 rounded-lg px-1 py-1 -mx-1 transition-colors">
                    <span className="text-slate-200 text-sm truncate flex items-center gap-1.5"><UserCircle size={14} className="text-slate-500 shrink-0"/>{f.pseudo}</span>
                  </button>
                ))}
              </div>
            )}
        </div>

        {incomingTrades&&incomingTrades.filter(t=>t.status==='pending').length>0&&(
          <div className={sectionCls} style={sectionStyle}>
            <h3 className="text-amber-300 font-bold mb-2" style={CINZEL}>Offres reçues</h3>
            <div className="flex flex-col gap-2">
              {incomingTrades.filter(t=>t.status==='pending').map(t=>(
                <div key={t.id} className="flex items-center justify-between gap-2">
                  <span className="text-slate-200 text-sm truncate">{t.fromPseudo}</span>
                  <MedBtn onClick={()=>onViewIncomingTrade(t.id)} color="#c9a020" icon={<Eye size={12}/>} className="!px-2 !py-1.5 !text-xs shrink-0">Voir</MedBtn>
                </div>
              ))}
            </div>
          </div>
        )}

        {tradeOffersSent&&tradeOffersSent.length>0&&(
          <div className={sectionCls} style={sectionStyle}>
            <h3 className="text-amber-300 font-bold mb-2" style={CINZEL}>Échanges en cours</h3>
            <div className="flex flex-col gap-2">
              {tradeOffersSent.map(t=>(
                <div key={t.id} className="flex items-center justify-between gap-2">
                  <span className="text-slate-200 text-sm truncate">{t.toPseudo} — {TRADE_STATUS_LABEL[t.status]||t.status}</span>
                  <div className="flex gap-1.5 shrink-0">
                    <MedBtn onClick={()=>onViewOutgoingTrade(t)} color="#c9a020" icon={<Eye size={12}/>} className="!px-2 !py-1.5 !text-xs">Voir</MedBtn>
                    {t.status==='pending'
                      ?<MedBtn onClick={()=>onCancelTradeOffer(t.id,t.toUid)} color="#ef4444" icon={<X size={12}/>} className="!px-2 !py-1.5 !text-xs">Annuler</MedBtn>
                      :<MedBtn onClick={()=>onDeleteOutgoingTradeHistory(t.id)} color="#a89484" icon={<Trash2 size={12}/>} className="!px-2 !py-1.5 !text-xs">Supprimer</MedBtn>}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {incomingTrades&&incomingTrades.filter(t=>t.status!=='pending').length>0&&(
          <div className={sectionCls} style={sectionStyle}>
            <h3 className="text-amber-300 font-bold mb-2" style={CINZEL}>Historique reçu</h3>
            <div className="flex flex-col gap-2">
              {incomingTrades.filter(t=>t.status!=='pending').map(t=>(
                <div key={t.id} className="flex items-center justify-between gap-2">
                  <span className="text-slate-200 text-sm truncate">{t.fromPseudo} — {TRADE_STATUS_LABEL[t.status]||t.status}</span>
                  <div className="flex gap-1.5 shrink-0">
                    <MedBtn onClick={()=>onViewIncomingTrade(t.id)} color="#c9a020" icon={<Eye size={12}/>} className="!px-2 !py-1.5 !text-xs">Voir</MedBtn>
                    <MedBtn onClick={()=>onDeleteIncomingTradeHistory(t.id)} color="#a89484" icon={<Trash2 size={12}/>} className="!px-2 !py-1.5 !text-xs">Supprimer</MedBtn>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        <BottomNav onPlay={onPlay} onDeckBuilder={onDeckBuilder} onBooster={onBooster} onAccount={onAccount} onShop={onShop} onSocial={()=>{}} unreadCount={0} user={user}/>
      </div>
      {viewingFriend&&(
        <FriendProfileModal friend={viewingFriend} onClose={()=>setViewingFriend(null)}
          onChallenge={()=>onChallengeFriend(viewingFriend.uid,viewingFriend.pseudo)}
          onTrade={()=>setTradingWith(viewingFriend)}/>
      )}
      {tradingWith&&(
        <TradeOfferModal friend={tradingWith} myCollection={collection} myCoins={coins} onClose={()=>setTradingWith(null)}
          onSubmit={(offerIds,offerCoins,requestIds,requestCoins)=>onSendTradeOffer(tradingWith,offerIds,offerCoins,requestIds,requestCoins)}/>
      )}
    </div>
  )
}

// Surfaces the real Firebase error instead of a blanket "not configured" message,
// so a misconfigured security rule (the most common real-world cause of "nothing
// syncs") is actually visible instead of silently failing.
function friendlyFirebaseError(e){
  if(e?.message==='Firebase not configured')return 'Firebase non configuré — renseignez src/firebase.js'
  return `Erreur Firebase : ${e?.message||'inconnue'} — vérifiez les règles de sécurité de votre Realtime Database.`
}
function OnlineLobbyScreen({onBack,onGameStart,onAIFallback,deck,ownedSkins,user,challengeTarget,autoJoinCode}){
  const[mode,setMode]=useState(null)
  const[code,setCode]=useState('')
  const[inputCode,setInputCode]=useState('')
  const[waiting,setWaiting]=useState(false)
  const[error,setError]=useState('')
  const[copied,setCopied]=useState(false)
  const[challengeSent,setChallengeSent]=useState(false)
  const[initialGame]=useState(()=>newGame(deck,null,ownedSkins))
  const unsubRef=useRef(null)
  const mmIdRef=useRef(null)
  const mmUnsubRef=useRef(null)
  // If nobody else joins matchmaking within this window, quietly fall back to
  // a local AI match (see onAIFallback/handleAIFallbackStart in App) instead
  // of leaving the player waiting indefinitely for a real opponent.
  const AI_FALLBACK_DELAY_MS=6000
  const aiFallbackTimerRef=useRef(null)

  function stopMatchmaking(){
    if(aiFallbackTimerRef.current){clearTimeout(aiFallbackTimerRef.current);aiFallbackTimerRef.current=null}
    if(mmUnsubRef.current){mmUnsubRef.current();mmUnsubRef.current=null}
    if(mmIdRef.current){leaveMatchmaking(mmIdRef.current).catch(()=>{});mmIdRef.current=null}
  }
  useEffect(()=>()=>{if(unsubRef.current)unsubRef.current();stopMatchmaking()},[])

  if(!user)return(
    <div className="bg-charta min-h-screen flex flex-col items-center justify-center gap-5 px-4">
      <div className="text-6xl select-none">🔒</div>
      <p className="text-amber-300 font-bold text-xl text-center drop-shadow-[0_1px_4px_rgba(0,0,0,0.9)]" style={CINZEL}>Connexion requise</p>
      <p className="text-slate-300 text-sm text-center max-w-xs drop-shadow-[0_1px_3px_rgba(0,0,0,0.9)]">Connectez-vous pour jouer en ligne contre d'autres joueurs.</p>
      <BackButton onClick={onBack}>Menu</BackButton>
    </div>
  )

  async function handleCreate(){
    setError('');const c=genRoomCode();setCode(c);setMode('create')
    try{
      await createRoom(c,initialGame,user?.uid,user?.displayName);setWaiting(true)
      unsubRef.current=subscribeRoom(c,data=>{
        if(data.player2Joined){
          if(unsubRef.current){unsubRef.current();unsubRef.current=null}
          const opponent=data.guestUid?{uid:data.guestUid,pseudo:data.guestPseudo}:null
          onGameStart(data.state??initialGame,c,1,opponent)
        }
      })
    }catch(e){setError(friendlyFirebaseError(e))}
  }
  // Same as handleCreate, but also drops a notification in the friend's
  // mailbox with the room code so their "Accepter" button can auto-join.
  async function handleChallengeCreate(){
    setError('');const c=genRoomCode();setCode(c);setMode('create')
    try{
      await createRoom(c,initialGame,user?.uid,user?.displayName)
      await pushNotification(challengeTarget.uid,{type:'challenge',fromUid:user.uid,fromPseudo:user.displayName,code:c})
      setChallengeSent(true);setWaiting(true)
      unsubRef.current=subscribeRoom(c,data=>{
        if(data.player2Joined){
          if(unsubRef.current){unsubRef.current();unsubRef.current=null}
          const opponent=data.guestUid?{uid:data.guestUid,pseudo:data.guestPseudo}:{uid:challengeTarget.uid,pseudo:challengeTarget.pseudo}
          onGameStart(data.state??initialGame,c,1,opponent)
        }
      })
    }catch(e){setError(friendlyFirebaseError(e))}
  }
  async function handleJoin(codeOverride){
    setError('');const c=(codeOverride??inputCode).trim().toUpperCase()
    if(c.length!==6){setError('Code invalide.');return}
    try{
      const guestHand=isDeckValid(deck)?deckToHandCards(deck,2):null
      const state=await joinRoom(c,user?.uid,user?.displayName,guestHand)
      if(!state){setError('Partie introuvable.');return}
      setCode(c);setWaiting(true)
      unsubRef.current=subscribeRoom(c,data=>{
        if(data.state){
          if(unsubRef.current){unsubRef.current();unsubRef.current=null}
          const opponent=data.hostUid?{uid:data.hostUid,pseudo:data.hostPseudo}:null
          onGameStart(data.state,c,2,opponent)
        }
      })
    }catch(e){setError(friendlyFirebaseError(e))}
  }
  useEffect(()=>{
    if(challengeTarget)handleChallengeCreate()
    else if(autoJoinCode)handleJoin(autoJoinCode)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  },[])
  async function handleMatchmaking(){
    setError('');setMode('matchmaking')
    const myId=crypto.randomUUID()
    mmIdRef.current=myId
    try{
      const res=await joinMatchmaking(myId)
      if(mmIdRef.current!==myId)return // cancelled while the request was in flight
      if(res.role==='host'){
        const c=genRoomCode()
        await createRoom(c,initialGame,user?.uid,user?.displayName)
        await publishMatchResult(res.opponentId,c)
        mmIdRef.current=null
        onGameStart(initialGame,c,1)
      }else{
        aiFallbackTimerRef.current=setTimeout(()=>{
          aiFallbackTimerRef.current=null
          if(mmIdRef.current!==myId)return // already resolved (real opponent found or cancelled)
          if(mmUnsubRef.current){mmUnsubRef.current();mmUnsubRef.current=null}
          leaveMatchmaking(myId).catch(()=>{})
          mmIdRef.current=null
          onAIFallback()
        },AI_FALLBACK_DELAY_MS)
        mmUnsubRef.current=subscribeMatchResult(myId,async result=>{
          if(aiFallbackTimerRef.current){clearTimeout(aiFallbackTimerRef.current);aiFallbackTimerRef.current=null}
          if(mmUnsubRef.current){mmUnsubRef.current();mmUnsubRef.current=null}
          mmIdRef.current=null
          clearMatchResult(myId).catch(()=>{})
          const guestHand=isDeckValid(deck)?deckToHandCards(deck,2):null
          const joined=await joinRoom(result.code,user?.uid,user?.displayName,guestHand)
          const opponent=joined?.hostUid?{uid:joined.hostUid,pseudo:joined.hostPseudo}:null
          onGameStart(joined?.state??initialGame,result.code,2,opponent)
        })
      }
    }catch(e){setError(friendlyFirebaseError(e));mmIdRef.current=null;setMode(null)}
  }
  function handleCancelMatchmaking(){stopMatchmaking();setMode(null)}
  function copyCode(){navigator.clipboard.writeText(code).then(()=>{setCopied(true);setTimeout(()=>setCopied(false),2000)})}

  if(waiting)return(
    <div className="bg-charta min-h-screen flex flex-col items-center justify-center gap-6 px-4 text-center">
      <div className="text-4xl animate-spin">⚙</div>
      {challengeSent
        ?<p className="text-white text-xl font-bold drop-shadow-[0_1px_3px_rgba(0,0,0,0.9)]">Défi envoyé à <span className="text-amber-300">{challengeTarget?.pseudo}</span></p>
        :<p className="text-white text-xl font-bold drop-shadow-[0_1px_3px_rgba(0,0,0,0.9)]">Code : <span className="text-amber-300 tracking-widest font-black">{code}</span></p>}
      <p className="text-slate-300 animate-pulse drop-shadow-[0_1px_3px_rgba(0,0,0,0.9)]">En attente {challengeSent?'que votre ami accepte':'du joueur 2'}…</p>
      {!challengeSent&&<MedBtn onClick={copyCode} color="#e8c766" icon={copied?<Check size={14}/>:<Copy size={14}/>}>{copied?'Copié !':'Copier le code'}</MedBtn>}
      <MedBtn onClick={()=>{setWaiting(false);setMode(null)}} color="#a89484">Annuler</MedBtn>
    </div>
  )

  if(mode==='matchmaking')return(
    <div className="bg-charta min-h-screen flex flex-col items-center justify-center gap-6 px-4 text-center">
      <div className="text-4xl animate-spin">⚔</div>
      <p className="text-white text-xl font-bold drop-shadow-[0_1px_3px_rgba(0,0,0,0.9)]">Recherche d'un adversaire…</p>
      <p className="text-slate-300 text-sm max-w-xs drop-shadow-[0_1px_3px_rgba(0,0,0,0.9)]">La partie démarre automatiquement dès qu'un autre joueur rejoint le matchmaking.</p>
      {error&&<p className="text-red-400 text-sm bg-red-900/30 px-4 py-2 rounded-lg text-center max-w-sm">{error}</p>}
      <MedBtn onClick={handleCancelMatchmaking} color="#a89484">Annuler</MedBtn>
    </div>
  )

  return(
    <div className="bg-charta min-h-screen flex flex-col items-center justify-center gap-6 px-4 relative">
      <BackButton onClick={onBack} compact className="absolute top-4 left-4">Menu</BackButton>
      <h2 className="text-3xl font-black" style={{...CINZEL_DEC,background:'linear-gradient(to bottom,#ffe566,#c9a020)',WebkitBackgroundClip:'text',WebkitTextFillColor:'transparent',filter:'drop-shadow(0 1px 10px rgba(0,0,0,1))'}}>Partie en Ligne</h2>
      {error&&<p className="text-red-400 text-sm bg-red-900/30 px-4 py-2 rounded-lg text-center max-w-sm">{error}</p>}
      {!mode&&(
        <div className="flex flex-col items-center gap-4">
          <MedBtn onClick={handleMatchmaking} color="#7cb87c" icon={<Swords size={18}/>} className="!py-3 !px-6">Trouver une partie</MedBtn>
          <div className="flex gap-4">
            <MedBtn onClick={handleCreate} color="#7fa8d9" className="!py-3 !px-6 !text-base">Créer</MedBtn>
            <MedBtn onClick={()=>setMode('join')} color="#c9a5e0" className="!py-3 !px-6 !text-base">Rejoindre</MedBtn>
          </div>
        </div>
      )}
      {mode==='join'&&(
        <div className="wood-btn rounded-2xl p-6 w-72">
          <p className="text-amber-200/80 text-sm mb-2">Code de la partie :</p>
          <input value={inputCode} onChange={e=>setInputCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g,'').slice(0,6))} className="bg-black/40 text-white font-black text-2xl tracking-widest text-center border border-amber-800/50 rounded-lg px-4 py-2 w-full outline-none focus:border-amber-400 mb-3" placeholder="XXXXXX" maxLength={6}/>
          <MedBtn onClick={()=>handleJoin()} disabled={inputCode.length!==6} color="#c9a5e0" className="w-full">Rejoindre</MedBtn>
          <MedBtn onClick={()=>setMode(null)} color="#a89484" className="w-full mt-2">Retour</MedBtn>
        </div>
      )}
    </div>
  )
}
function GameOverScreen({winner,isAI,isOnline,myPlayer,myPseudo,opponentPseudo,surrendered,timedOut,onReplay,onMenu,coinsAwarded}){
  const isDraw=winner==='draw'
  const loser=winner===1?2:1
  // Real pseudos only exist against an actual human identity: Solo vs IA always
  // seats the human as player 1 (myPlayer isn't tracked in that mode — see
  // startGame), Partie en Ligne seats can be either 1 or 2 so it's compared
  // against myPlayer instead. Partie Locale is hotseat with no identity to
  // attach to either seat, so it keeps the generic "Joueur 1/2" labels.
  // opponentPseudo doubles as the disguised online-matchmaking-fallback AI's
  // fake name (see handleAIFallbackStart) — when set, it takes priority over
  // the plain "L'IA" so that match keeps reading as a real opponent here too.
  function label(p){
    if(isAI)return p===1?(myPseudo||'Vous'):(opponentPseudo||'L\'IA')
    if(isOnline)return p===myPlayer?(myPseudo||'Vous'):(opponentPseudo||'Adversaire')
    return `Joueur ${p}`
  }
  const winLabel=label(winner)
  const msg=isDraw
    ?'Les deux camps ont perdu leur dernière carte dans le même échange.'
    :timedOut
      ?`${label(loser)} n'a plus de temps.`
    :surrendered
      ?`${label(loser)} a capitulé.`
      :isAI&&winner===2?`${label(2)} a éliminé toutes vos cartes.`:`${label(loser)} n'a plus aucune carte.`
  // In Solo mode the human is always P1 — treat an AI win as the somber outcome
  const defeat=!isDraw&&isAI&&winner===2
  return(
    <div className="bg-charta relative min-h-screen flex flex-col items-center justify-center gap-5 px-4 overflow-hidden">
      {!defeat&&(
        <>
          <div className="menu-embers" aria-hidden="true">
            {MENU_EMBERS.map((e,i)=>(
              <span key={i} className="menu-ember" style={{
                left:`${e.left}%`, width:e.size, height:e.size,
                animationDuration:`${e.duration}s`, animationDelay:`${e.delay}s`,
                '--drift':`${e.drift}px`,
              }}/>
            ))}
          </div>
          <div className="menu-vignette-pulse" aria-hidden="true"/>
        </>
      )}
      <div className="relative z-10 flex flex-col items-center gap-5">
        <div className="text-7xl mb-2 animate-bounce">{isDraw?'⚖️':surrendered?'🏳️':defeat?'💀':'🏆'}</div>
        <h2 className="text-4xl sm:text-5xl font-black text-center leading-tight px-4"
          style={defeat
            ?{...CINZEL_DEC,color:'#cbd5e1',filter:'drop-shadow(0 2px 4px rgba(0,0,0,1)) drop-shadow(0 0 18px rgba(0,0,0,0.9))'}
            :isDraw
              ?{...CINZEL_DEC,color:'#93c5fd',filter:'drop-shadow(0 2px 4px rgba(0,0,0,1)) drop-shadow(0 0 18px rgba(0,0,0,0.85))'}
              :{...CINZEL_DEC,
                background:'linear-gradient(115deg,#7a5c0a 0%,#ffe566 20%,#fff8dc 32%,#ffe566 44%,#c9a020 60%,#7a5c0a 100%)',
                backgroundSize:'250% auto', WebkitBackgroundClip:'text', WebkitTextFillColor:'transparent',
                filter:'drop-shadow(0 2px 4px rgba(0,0,0,1)) drop-shadow(0 0 18px rgba(0,0,0,0.85))'}}>
          {isDraw?'Égalité !':`${winLabel} gagne !`}
        </h2>
        <p className="text-slate-100 font-bold text-center px-4 py-1.5 rounded-full bg-black/55 border border-amber-900/40 drop-shadow-[0_1px_3px_rgba(0,0,0,0.9)]">{msg}</p>
        {coinsAwarded&&(
          <p className="text-amber-300 text-sm font-bold flex items-center gap-1.5 menu-fade-up" style={CINZEL}>
            <Coins size={14}/> +{coinsAwarded} pièces
          </p>
        )}
        <div className="flex gap-3 mt-4">
          <MedBtn onClick={onReplay} icon={<Play size={16}/>} color="#60a5fa">Rejouer</MedBtn>
          <BackButton onClick={onMenu}>Menu</BackButton>
        </div>
      </div>
    </div>
  )
}
// Mute toggle only — the music/SFX volume sliders live on the Account screen now,
// so this persistent top-right HUD element stays a single compact icon button.
function SoundToggle({enabled,onToggle}){
  return(
    <button onClick={onToggle} title={enabled?'Couper le son':'Activer le son'}
      className="wood-btn fixed top-3 right-3 z-50 w-10 h-10 rounded-full flex items-center justify-center transition-all duration-200 hover:scale-110 active:scale-90"
      style={{color:enabled?'#e8c766':'#7a6a52',top:'calc(0.75rem + env(safe-area-inset-top, 0px))'}}>
      {enabled?<Volume2 size={18}/>:<VolumeX size={18}/>}
    </button>
  )
}

// Round HUD button, next to the sound toggle — opens the notifications popin.
// Hidden during an active match (unlike the sound toggle) so it never sits on
// top of the board.
function NotificationBell({count,onClick}){
  return(
    <button onClick={onClick} title="Notifications"
      className="wood-btn fixed top-3 right-16 z-50 w-10 h-10 rounded-full flex items-center justify-center transition-all duration-200 hover:scale-110 active:scale-90"
      style={{color:count>0?'#e8c766':'#7a6a52',top:'calc(0.75rem + env(safe-area-inset-top, 0px))'}}>
      <Bell size={18}/>
      {count>0&&(
        <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-red-600 text-white text-[10px] font-bold flex items-center justify-center border-2 border-slate-900">
          {count>9?'9+':count}
        </span>
      )}
    </button>
  )
}
// Global popin listing notifications — lives outside the "Amis" page so it's
// reachable (via NotificationBell) from anywhere except an active match.
function NotificationsPopin({notifications,onClose,onAcceptChallenge,onOpenBooster,onNavigate,onViewIncomingTrade}){
  return(
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/70 backdrop-blur-sm px-4" onClick={onClose}>
      <div className="rounded-2xl border border-amber-900/50 p-4 max-w-sm w-full flex flex-col gap-2 max-h-[80vh]" style={{background:'linear-gradient(160deg,rgba(24,16,7,0.97),rgba(10,7,3,0.97))'}} onClick={e=>e.stopPropagation()}>
        <div className="flex items-center justify-between px-1 pb-2 border-b border-amber-900/30">
          <h3 className="text-amber-200 font-black text-lg flex items-center gap-2" style={CINZEL}><Bell size={18}/> Notifications</h3>
          <button onClick={onClose} className="text-slate-300 hover:text-white shrink-0"><X size={18}/></button>
        </div>
        <div className="overflow-y-auto flex flex-col gap-1.5 -mx-1 px-1">
          {notifications.length===0
            ?<p className="text-slate-300 text-sm text-center py-4">Aucune notification pour l'instant.</p>
            :notifications.map(n=>{
              const Icon=NOTIF_ICON[n.type]||Bell
              // challenge/level_up/trade_offer keep their own dedicated action
              // button below instead — a bare row tap there would be a second,
              // less visible way to accept a challenge/trade, which risks
              // committing to one by accident.
              const navigable=n.type==='friend_request'||n.type==='friend_accept'||n.type==='match_result'||n.type==='trade_accepted'||n.type==='trade_declined'
              return(
                <div key={n.id} onClick={navigable?()=>{onNavigate(n.type);onClose()}:undefined}
                  className={`flex items-start gap-2.5 rounded-lg px-2.5 py-2.5 ${navigable?'cursor-pointer hover:bg-black/20':''} ${n.read?'':'bg-amber-900/25 border border-amber-700/50'}`}>
                  <div className={`shrink-0 w-8 h-8 rounded-full flex items-center justify-center ${n.read?'bg-black/30 text-slate-400':'bg-amber-500/25 text-amber-300'}`}>
                    <Icon size={16}/>
                  </div>
                  <div className="flex-1 min-w-0 flex flex-col gap-1.5 pt-0.5">
                    <p className={`text-sm leading-snug text-left ${n.read?'text-slate-300':'text-slate-50 font-semibold'}`}>{notifText(n)}</p>
                    {n.type==='challenge'&&(
                      <MedBtn onClick={()=>{onAcceptChallenge(n.code);onClose()}} color="#7cb87c" icon={<Swords size={12}/>} className="!px-2 !py-1.5 !text-xs self-start">Accepter le défi</MedBtn>
                    )}
                    {n.type==='level_up'&&(
                      <MedBtn onClick={onOpenBooster} color="#f59e0b" icon={<Gift size={12}/>} className="!px-2 !py-1.5 !text-xs self-start">Ouvrir mes boosters</MedBtn>
                    )}
                    {n.type==='trade_offer'&&(
                      <MedBtn onClick={()=>{onViewIncomingTrade(n.tradeId);onClose()}} color="#c9a020" icon={<Eye size={12}/>} className="!px-2 !py-1.5 !text-xs self-start">Voir l'offre</MedBtn>
                    )}
                  </div>
                  <div className="shrink-0 pt-1.5" title={n.read?'Lu':'Non lu'}>
                    {n.read?<CheckCheck size={15} className="text-slate-500"/>:<span className="block w-2.5 h-2.5 rounded-full bg-amber-400 shadow-[0_0_6px_rgba(251,191,36,0.7)]"/>}
                  </div>
                </div>
              )
            })}
        </div>
      </div>
    </div>
  )
}

// ═══════════════════════════════════════════════════════════════════════════════
//  MAIN APP
// ═══════════════════════════════════════════════════════════════════════════════
export default function App(){
  const[booted,setBooted]=useState(false)
  // Supports a direct link to the legal pages (e.g. https://…/#cgu) so they can
  // be set as the Play Console "Privacy policy" URL without needing a router.
  const[screen,setScreen]=useState(()=>{
    const h=typeof window!=='undefined'?window.location.hash.replace('#',''):''
    return h==='cgu'||h==='privacy'?h:'menu'
  })
  const[game,setGame]=useState(null)
  // Single-level undo: the game state right before the acting player's own
  // last place/move/attack/power, so it can be reverted before they commit to
  // ending their turn. Overwritten by each new action (only ever undoes the
  // most recent one) and cleared on end-turn — never set by the AI's own
  // actions, which apply directly and bypass handleAction/handlePowerAction.
  const[undoSnapshot,setUndoSnapshot]=useState(null)
  const[soundOn,setSoundOn]=useState(loadSoundPref)
  const[musicVolume,setMusicVolumeState]=useState(loadMusicVolumePref)
  const[sfxVolume,setSfxVolumeState]=useState(loadSfxVolumePref)
  const[gameMode,setGameMode]=useState('local') // 'local'|'ai'|'online'
  const[roomCode,setRoomCode]=useState(null)
  const[myPlayer,setMyPlayer]=useState(null)
  // True only for the disguised gameMode==='ai' match started when online
  // matchmaking finds nobody within its timeout (see handleAIFallbackStart) —
  // distinguishes it from a genuine "Solo vs IA" match so GameOverScreen's
  // replay button re-rolls a fresh fake opponent instead of re-entering the
  // explicit Solo vs IA flow.
  const[aiFallback,setAiFallback]=useState(false)
  const[syncError,setSyncError]=useState(null)
  const[pendingMode,setPendingMode]=useState(null) // mode awaiting a deck choice
  const[chosenDeck,setChosenDeck]=useState(null) // deck selected for the next match (null = random)
  const[user,setUser]=useState(null)
  const[stats,setStats]=useState(null)
  const[lastAnim,setLastAnim]=useState(null)
  const[showTutorial,setShowTutorial]=useState(false)
  const[coins,setCoins]=useState(()=>loadCoins())
  const[ownedSkins,setOwnedSkins]=useState(()=>loadOwnedSkins())
  const[freeBoosters,setFreeBoosters]=useState(()=>loadFreeBoosters())
  const[gameOverCoinsAwarded,setGameOverCoinsAwarded]=useState(null)
  const[friends,setFriends]=useState([])
  const[friendRequests,setFriendRequests]=useState([])
  const[notifications,setNotifications]=useState([])
  const[tradeOffersSent,setTradeOffersSent]=useState([])
  const[incomingTrades,setIncomingTrades]=useState([])
  const[viewingIncomingTrade,setViewingIncomingTrade]=useState(null)
  const[viewingOutgoingTrade,setViewingOutgoingTrade]=useState(null)
  const[pendingChallenge,setPendingChallenge]=useState(null) // {uid,pseudo} — "Défier" was clicked, going through deck-select
  const[pendingJoinCode,setPendingJoinCode]=useState(null) // a challenge notification was accepted, going through deck-select
  const[notifPopinOpen,setNotifPopinOpen]=useState(false)
  const unreadCount=notifications.filter(n=>!n.read).length
  const ignoreNextRef=useRef(false)
  const unsubRef=useRef(null)
  const gameRef=useRef(game)
  const soundOnRef=useRef(soundOn)
  const aiTimerRef=useRef(null)
  const statsRecordedRef=useRef(false)
  const prevLevelRef=useRef(null)
  const animSeqRef=useRef(0)
  const remoteAnimSeqRef=useRef(null) // last opponent lastActionAnim.seq already played, online mode
  const backPressRef=useRef(0) // last hardware-back timestamp on the menu screen, for double-press-to-exit
  // Baseline of notification ids already seen this login session — null until
  // the first snapshot, so a fresh login/cold start doesn't fire a native
  // notification for every pre-existing unread item, only for ones that
  // arrive afterwards. Reset per-login so a different account starts fresh.
  const notifiedIdsRef=useRef(null)
  useEffect(()=>{notifiedIdsRef.current=null},[user?.uid])
  const opponentRef=useRef(null) // {uid,pseudo} of the current online opponent, when known
  const coinsUpdatedAtRef=useRef(loadCoinsUpdatedAt())
  const economyCloudReadyRef=useRef(false)
  const prevTradeStatusesRef=useRef({})
  const prevIncomingStatusesRef=useRef({})
  function nextAnimSeq(){animSeqRef.current+=1;return animSeqRef.current}

  // ── Economy — coins & owned cosmetic skins ─────────────────────
  function earnCoins(amount){coinsUpdatedAtRef.current=Date.now();setCoins(c=>c+amount);snd('coin',soundOnRef.current)}
  function sellCard(rarity){const value=SELL_VALUE[rarity]||0;earnCoins(value);return value}
  function spendCoins(amount){
    if(coins<amount)return false
    coinsUpdatedAtRef.current=Date.now()
    setCoins(c=>c-amount)
    snd('coin',soundOnRef.current)
    return true
  }
  function buySkin(skinId,price){
    if(ownedSkins.includes(skinId)||coins<price)return false
    coinsUpdatedAtRef.current=Date.now()
    setCoins(c=>c-price)
    setOwnedSkins(s=>[...s,skinId])
    snd('coin',soundOnRef.current)
    return true
  }
  useEffect(()=>{saveCoins(coins);saveCoinsUpdatedAt(coinsUpdatedAtRef.current)},[coins])
  useEffect(()=>{saveOwnedSkins(ownedSkins)},[ownedSkins])
  // Trades move coins server-side (escrowTradeOffer/resolveTrade/
  // refundCancelledTradeOffer, functions/index.js) — this pulls whatever the
  // server just did back into the local session. Reused for the initial
  // per-login load and for re-syncing after any trade action, since coins
  // aren't otherwise live-subscribed (see handleSendTradeOffer/the
  // tradeOffersSent-watching effect below).
  // force=true skips the "keep whichever side is newer" comparison and
  // always adopts the cloud value outright — used right after a trade
  // resolves (functions/index.js), where the cloud is unconditionally
  // authoritative. The timestamp comparison exists for the login-time case
  // (an unsynced local session shouldn't get clobbered by stale cloud data),
  // but it actively breaks trades: any local coin-affecting action on this
  // device after the trade (a booster, a sale — nothing to do with the
  // trade) advances coinsUpdatedAtRef past the trade's own timestamp
  // forever, so the credited/debited amount silently never gets adopted,
  // not even after fully restarting the app — confirmed as the actual cause
  // of "l'échange ne marche pas" (a completed, correctly-resolved server-side
  // trade whose coin change the recipient's client refused to ever pick up).
  function resyncCloudEconomy(force){
    if(!user)return
    loadCloudEconomy(user.uid).then(cloud=>{
      economyCloudReadyRef.current=true
      if(!cloud){
        // No economy node in the cloud at all yet for this account — push the
        // local baseline up right away instead of waiting for a future
        // coins/ownedSkins change to trigger the save effect below, which may
        // never happen this session (e.g. logging in and immediately trying
        // to trade before spending/earning anything locally). Without this,
        // escrowTradeOffer (functions/index.js) reads a permanent balance of
        // 0 and every offer with any gold fails instantly — the exact bug
        // confirmed via that function's own diagnostic logs.
        saveCloudEconomy(user.uid,{coins,coinsUpdatedAt:coinsUpdatedAtRef.current,ownedSkins}).catch(()=>{})
        return
      }
      if(force||(cloud.coinsUpdatedAt||0)>coinsUpdatedAtRef.current){
        coinsUpdatedAtRef.current=cloud.coinsUpdatedAt||0
        setCoins(cloud.coins||0)
      }
      // Owned skins only ever grow — a plain union is always safe either direction.
      setOwnedSkins(prev=>Array.from(new Set([...prev,...(cloud.ownedSkins||[])])))
    }).catch(()=>{economyCloudReadyRef.current=true})
  }
  // Same idea for the card collection, needed only when a trade actually
  // completes (resolveTrade moves cards server-side then). Collection is
  // normally an offline-first union merge (mergeById in DeckBuilder/
  // BoosterScreen, so a device that opened a booster while logged out never
  // loses it) — which would silently resurrect a card a completed trade just
  // gave away, since a plain union can only add, never remove. Overwriting
  // the local copy with the cloud's right after resolution sidesteps that:
  // at this specific moment the cloud is authoritative and nothing else
  // could have touched the collection in the same instant.
  function resyncCloudCollection(){
    if(!user)return
    loadCloudCollection(user.uid).then(cloud=>{if(cloud)saveCollection(cloud)}).catch(()=>{})
  }
  useEffect(()=>{
    economyCloudReadyRef.current=false
    if(!user){economyCloudReadyRef.current=true;return}
    resyncCloudEconomy()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  },[user?.uid])
  useEffect(()=>{
    if(user&&economyCloudReadyRef.current)saveCloudEconomy(user.uid,{coins,coinsUpdatedAt:coinsUpdatedAtRef.current,ownedSkins}).catch(()=>{})
  },[coins,ownedSkins])
  useEffect(()=>{saveFreeBoosters(freeBoosters)},[freeBoosters])

  // Level up (see computeLevel) → a free booster credit plus a coin reward,
  // announced through the same notification feed as friend/match activity.
  // `prevLevelRef` is only set once a real stats snapshot for the CURRENT user
  // has been seen — otherwise a freshly logged-in account with existing wins
  // would look like it just leveled up N times and get showered in rewards.
  useEffect(()=>{
    if(!stats){prevLevelRef.current=null;return}
    const{level}=computeLevel(stats)
    if(prevLevelRef.current==null){prevLevelRef.current=level;return}
    if(level>prevLevelRef.current){
      const gained=level-prevLevelRef.current
      prevLevelRef.current=level
      const coinReward=gained*LEVEL_UP_COIN_REWARD
      earnCoins(coinReward)
      setFreeBoosters(c=>c+gained)
      if(user)pushNotification(user.uid,{type:'level_up',level,coins:coinReward,boosters:gained}).catch(()=>{})
    }else{
      prevLevelRef.current=level
    }
  },[stats])

  useEffect(()=>{gameRef.current=game},[game])
  useEffect(()=>{soundOnRef.current=soundOn;saveSoundPref(soundOn)},[soundOn])
  useEffect(()=>()=>{if(unsubRef.current)unsubRef.current()},[])

  // ── Account ───────────────────────────────────────────────────
  useEffect(()=>onAuthChange(setUser),[])
  // Picks up the result of a signInWithRedirect (standalone/PWA Google login,
  // see firebase.js) that just navigated back into the app — onAuthChange above
  // already updates `user` once Firebase processes it, this just surfaces errors.
  useEffect(()=>{completeRedirectLogin().catch(()=>{})},[])
  // Native only: hide the system status bar once at boot for a chrome-free,
  // fullscreen game feel — a no-op on web/PWA (StatusBar has no web implementation).
  useEffect(()=>{
    if(Capacitor.isNativePlatform())StatusBar.hide().catch(()=>{})
  },[])
  // Native Android hardware/gesture back button — with no listener at all,
  // Capacitor's default is to exit the app immediately from any screen. This
  // mirrors whatever the visible screen's own onBack prop already does (see
  // the screen switch below), except on 'menu' (double-press-to-exit, the
  // standard Android convention) and 'game' (left to GameScreen's own
  // listener below, which can reuse its local confirm-quit dialog).
  useEffect(()=>{
    if(!Capacitor.isNativePlatform())return
    const subP=CapacitorApp.addListener('backButton',()=>{
      if(screen==='game')return
      if(screen==='menu'){
        const now=Date.now()
        if(now-backPressRef.current<2000){CapacitorApp.exitApp();return}
        backPressRef.current=now
        return
      }
      if(screen==='cgu'||screen==='privacy'){setScreen(user?'account':'menu');return}
      if(screen==='online'){setPendingChallenge(null);setPendingJoinCode(null);setScreen('menu');return}
      setScreen('menu')
    })
    return()=>{subP.then(h=>h.remove())}
  },[screen,user])
  useEffect(()=>{
    if(!user){setStats(null);return}
    return subscribeStats(user.uid,setStats)
  },[user?.uid])
  // Best-effort backfill: accounts created before the friends system existed
  // never claimed a `usernames/` slot, so they'd be unfindable by pseudo.
  // Silently (re-)claims the current displayName on every login; a no-op if
  // already owned, harmless to retry if it fails (e.g. name taken meanwhile).
  useEffect(()=>{
    if(user?.uid&&user?.displayName)claimUsername(user.uid,user.displayName).catch(()=>{})
  },[user?.uid])
  // ── Social — friends, pending requests, notifications ───────────
  useEffect(()=>{
    if(!user){setFriends([]);setFriendRequests([]);setNotifications([]);setTradeOffersSent([]);setIncomingTrades([]);return}
    const unsubFriends=subscribeFriends(user.uid,setFriends)
    const unsubRequests=subscribeFriendRequests(user.uid,setFriendRequests)
    const unsubNotifs=subscribeNotifications(user.uid,setNotifications)
    const unsubTradesSent=subscribeTradeOffersSent(user.uid,setTradeOffersSent)
    const unsubTradesIn=subscribeTradeOffers(user.uid,setIncomingTrades)
    initPush(user.uid,{onChallengeTap:handleAcceptChallenge}).catch(()=>{})
    if(Capacitor.isNativePlatform())LocalNotifications.requestPermissions().catch(()=>{})
    return()=>{unsubFriends();unsubRequests();unsubNotifs();unsubTradesSent();unsubTradesIn()}
  },[user?.uid])
  // An outgoing offer resolving (completed/declined/failed — resolveTrade,
  // functions/index.js) moves coins server-side, and completing it moves
  // cards too; pull the real state in right when that happens instead of
  // waiting for the next login. Also watches the escrowed flag turning true
  // right after creation (escrowTradeOffer deducting the offer) — both are
  // real server-confirmed transitions, not a fixed delay guessing when a
  // Cloud Function (which can cold-start) is done.
  useEffect(()=>{
    const prev=prevTradeStatusesRef.current
    const resolved=tradeOffersSent.filter(t=>prev[t.id]&&prev[t.id].status!==t.status&&t.status!=='pending')
    const justEscrowed=tradeOffersSent.filter(t=>prev[t.id]&&!prev[t.id].escrowed&&t.escrowed)
    prevTradeStatusesRef.current=Object.fromEntries(tradeOffersSent.map(t=>[t.id,{status:t.status,escrowed:!!t.escrowed}]))
    if(resolved.length||justEscrowed.length){
      resyncCloudEconomy(true)
      if(resolved.some(t=>t.status==='completed'))resyncCloudCollection()
    }
  },[tradeOffersSent])
  // Same idea for an incoming offer we just accepted — resolveTrade
  // (functions/index.js) flips status from 'accepted' to 'completed'/'failed'
  // asynchronously (a cold Cloud Functions instance can easily take longer
  // than a fixed delay would assume), so waiting for that real transition
  // instead of a timer is what actually avoids the race: resyncing on a
  // fixed setTimeout could read the collection before resolveTrade has
  // written it, cache that stale (pre-trade) snapshot to localStorage, and
  // then have DeckBuilder/BoosterScreen's own union-merge-then-push-back
  // effect resurrect the very card just traded away — confirmed as the real
  // cause of "l'inventaire n'est pas rempli des elements dû, mais des
  // éléments qui ont fait partie de sa part du trade" via a live account's
  // actual post-trade collection still containing the card it had given up.
  useEffect(()=>{
    const prev=prevIncomingStatusesRef.current
    const justResolved=incomingTrades.some(t=>prev[t.id]==='accepted'&&t.status!=='accepted')
    const justCompleted=incomingTrades.some(t=>prev[t.id]==='accepted'&&t.status==='completed')
    prevIncomingStatusesRef.current=Object.fromEntries(incomingTrades.map(t=>[t.id,t.status]))
    if(justResolved){
      resyncCloudEconomy(true)
      if(justCompleted)resyncCloudCollection()
    }
  },[incomingTrades])
  // Surfaces the same in-app mailbox (notifications/{uid}, see firebase.js)
  // as a real Android notification the instant it arrives, even while the
  // app is in the foreground — FCM (push.js/functions/index.js) already
  // covers backgrounded/closed delivery, but a foreground push is normally
  // swallowed silently by the OS rather than shown, so this is the only path
  // that gets a native banner while the app is actively open.
  useEffect(()=>{
    if(!Capacitor.isNativePlatform())return
    if(notifiedIdsRef.current===null){
      notifiedIdsRef.current=new Set(notifications.map(n=>n.id))
      return
    }
    const fresh=notifications.filter(n=>!n.read&&!notifiedIdsRef.current.has(n.id))
    if(fresh.length===0)return
    fresh.forEach(n=>notifiedIdsRef.current.add(n.id))
    if(!_appIsActive)return // backgrounded — FCM's own system notification already covers this
    LocalNotifications.schedule({notifications:fresh.map(n=>({
      id:hashNotifId(n.id),
      title:'Charta Logica',
      body:notifText(n),
    }))}).catch(()=>{})
  },[notifications])
  // Record win/loss once a match tied to a real opponent (AI or online) ends
  useEffect(()=>{
    if(screen==='gameover'&&game?.winner&&!statsRecordedRef.current){
      statsRecordedRef.current=true
      if(user&&game.winner!=='draw'&&(gameMode==='ai'||gameMode==='adventure'||gameMode==='online')){
        const iWon=gameMode==='online'?game.winner===myPlayer:game.winner===1
        recordGameResult(user.uid,iWon).catch(()=>{})
        // Online and AI wins carry a coin reward — local hotseat practice matches
        // don't (no single "you" to reward when two people share the screen).
        if(iWon){
          const reward=gameMode==='online'?ONLINE_WIN_COIN_REWARD:AI_WIN_COIN_REWARD
          earnCoins(reward)
          setGameOverCoinsAwarded(reward)
        }
      }
      // Match history notification — every online game, win/loss/draw, against
      // whichever opponent identity the room happened to carry.
      if(user&&gameMode==='online'){
        const result=game.winner==='draw'?'draw':(game.winner===myPlayer?'win':'loss')
        pushNotification(user.uid,{
          type:'match_result',result,
          opponentUid:opponentRef.current?.uid||null,
          opponentPseudo:opponentRef.current?.pseudo||'Adversaire',
        }).catch(()=>{})
      }
    }
    if(screen!=='gameover'){statsRecordedRef.current=false;setGameOverCoinsAwarded(null)}
  },[screen])

  // ── Music ─────────────────────────────────────────────────────
  useEffect(()=>{
    if(screen==='game') startMusic(soundOn, false)
    else if(screen==='gameover'){
      // Only AI/online have a clear "did I win" perspective — local hotseat
      // matches have two real players sharing the screen, so no personal outcome.
      if(game?.winner==='draw')startMusic(soundOn,false,'defeat')
      else if(game?.winner&&(gameMode==='ai'||gameMode==='adventure'||gameMode==='online')){
        const iWon=gameMode==='online'?game.winner===myPlayer:game.winner===1
        startMusic(soundOn,false,iWon?'victory':'defeat')
      }else stopMusic()
    }
    else if(['menu','rules','online','deckselect','account','booster','deckbuilder','shop','social'].includes(screen)) startMusic(soundOn, true)
    else stopMusic()
  },[screen,soundOn,gameMode,myPlayer,game?.winner])
  useEffect(()=>()=>stopMusic(),[])
  // Backgrounding the app (native appStateChange, or the tab losing focus on
  // web/PWA) pauses music and suspends the SFX AudioContext instead of
  // leaving them running silently in the background — see pauseMusicForBackground
  // et al. above, which preserve exact playback position rather than restarting.
  useEffect(()=>{
    const onHidden=()=>{pauseMusicForBackground();suspendAudioCtx()}
    // Clearing delivered system notifications on return to foreground matches
    // most apps' convention (the in-app mailbox is the real source of truth
    // for "seen"), and avoids leaving several of ours piled up in the shade —
    // past 4 unread, Android auto-groups them, and rendering that group
    // summary is what's crashing in a ColorOS-specific SystemUI NPE (real
    // device Logcat: OplusNotificationGroupExtImpl.setChildrenExpanded →
    // NotificationChildrenContainer.getMinHeight, "single line view is null").
    // Purely a stacked-notification-count mitigation, not a real fix — the
    // bug is inside the OEM's own shade renderer, not reachable from here.
    const onVisible=()=>{
      resumeMusicFromBackground();resumeAudioCtx()
      if(Capacitor.isNativePlatform())LocalNotifications.removeAllDeliveredNotifications().catch(()=>{})
    }
    if(Capacitor.isNativePlatform()){
      const subP=CapacitorApp.addListener('appStateChange',({isActive})=>{_appIsActive=isActive;isActive?onVisible():onHidden()})
      return()=>{subP.then(h=>h.remove())}
    }
    const onVisChange=()=>{document.hidden?onHidden():onVisible()}
    document.addEventListener('visibilitychange',onVisChange)
    return()=>document.removeEventListener('visibilitychange',onVisChange)
  },[])

  // ── AI loop ──────────────────────────────────────────────────
  useEffect(()=>{
    if((gameMode!=='ai'&&gameMode!=='adventure')||screen!=='game')return
    const g=gameRef.current
    if(!g||g.currentPlayer!==2||g.winner)return
    if(aiTimerRef.current)clearTimeout(aiTimerRef.current)
    aiTimerRef.current=setTimeout(()=>{
      aiTimerRef.current=null
      const current=gameRef.current
      if(!current||current.currentPlayer!==2||current.winner)return
      const action=computeAIAction(current)
      // computeAIAction only falls all the way through to 'endTurn' when every branch —
      // flee, kill, power, placement, attack, move — found nothing legal. If that happens
      // on a fresh turn (nothing spent yet), the AI is truly stuck and must surrender
      // instead of silently passing forever.
      if(action.type==='endTurn'&&!hasActedThisTurn(current.actionsLeft)){
        handleSurrender(2)
        return
      }
      const sfx=soundForAIAction(action,current)
      let cells=null,violent=false
      if(action?.type==='place'){
        cells=[{r:action.r,c:action.c,ghost:null,anim:'anim-place',dur:350}]
      }else if(action?.type==='move'){
        cells=[{r:action.tr,c:action.tc,ghost:null,anim:'anim-move',dur:220}]
      }else if(action?.type==='attack'){
        const{aDies,dDies,atk,def}=analyzeAttack(current,action.ar,action.ac,action.dr,action.dc)
        violent=aDies||dDies
        cells=[
          {r:action.dr,c:action.dc,ghost:dDies?def:null,anim:dDies?'anim-destroy':'anim-attack',dur:dDies?650:350},
          {r:action.ar,c:action.ac,ghost:aDies?atk:null,anim:aDies?'anim-destroy':'anim-attack',dur:aDies?650:350},
        ]
      }
      const newState=applyAIActionDirect(current,action)
      if(!newState){
        setGame(prev=>({...prev,currentPlayer:1,actionsLeft:{...FRESH_ACTIONS},turn:(prev?.turn||1)+1}))
        return
      }
      if(sfx){snd(sfx,soundOnRef.current);haptic(sfx)}
      if(cells)setLastAnim({seq:nextAnimSeq(),cells,violent})
      const winner=checkWin(newState)
      if(winner){setGame({...newState,winner});setTimeout(()=>setScreen('gameover'),700)}
      else setGame(newState)
    },850)
    return()=>{if(aiTimerRef.current){clearTimeout(aiTimerRef.current);aiTimerRef.current=null}}
  },[game,gameMode,screen])

  function syncOnline(g){
    ignoreNextRef.current=true
    pushState(roomCode,g).then(()=>setSyncError(null)).catch(e=>{console.warn(e);setSyncError(e?.message||'Échec de synchronisation')})
  }

  // ── Action handler ───────────────────────────────────────────
  function handleAction({drag,targetR,targetC}){
    if(!game)return
    if(myPlayer!=null&&myPlayer!==game.currentPlayer)return // not this client's turn — reject even if the UI somehow allowed the drag
    let g=game;const cp=g.currentPlayer,al=g.actionsLeft;let cells=null,violent=false,sfx=null
    if(drag.from==='hand'){
      if(al.placement<=0||drag.player!==cp)return
      if(isCellBlocked(g,targetR,targetC)||!inZone(targetR,cp)||g.board[targetR][targetC])return
      const hand=[...g.players[cp].hand];const card=hand[drag.handIdx];if(!card)return
      if(g.adventureMode&&!elementAllows(g,targetR,targetC,card.element))return
      hand.splice(drag.handIdx,1);const nb=g.board.map(r=>[...r]);nb[targetR][targetC]=card
      g={...g,board:nb,players:{...g.players,[cp]:{...g.players[cp],hand}},actionsLeft:{...al,placement:al.placement-1}}
      sfx='place-'+cardTier(card);snd(sfx,soundOn);cells=[{r:targetR,c:targetC,ghost:null,anim:'anim-place',dur:350}]
    }else if(drag.from==='board'){
      const{r:fr,c:fc}=drag;const moving=g.board[fr][fc]
      if(!moving||moving.owner!==cp)return
      const target=g.board[targetR][targetC]
      if(target){
        if(al.attack<=0||target.owner===cp||!isCardinal(fr,fc,targetR,targetC))return
        const{newBoard,aDead,dDead}=doAttack(g.board,fr,fc,targetR,targetC)
        g={...g,board:newBoard,actionsLeft:{...al,attack:al.attack-1}}
        sfx=aDead||dDead?'destroy':'attack';snd(sfx,soundOn)
        violent=aDead||dDead
        cells=[
          {r:targetR,c:targetC,ghost:dDead?target:null,anim:dDead?'anim-destroy':'anim-attack',dur:dDead?650:350},
          {r:fr,c:fc,ghost:aDead?moving:null,anim:aDead?'anim-destroy':'anim-attack',dur:aDead?650:350},
        ]
      }else{
        if(al.moves<=0||isCellBlocked(g,targetR,targetC)||!isAdjacent(fr,fc,targetR,targetC))return
        if(isBannedBacktrack(moving,targetR,targetC))return
        if(g.adventureMode&&!elementAllows(g,targetR,targetC,moving.element))return
        const nb=g.board.map(r=>[...r]);nb[targetR][targetC]={...moving,prevPos:{r:fr,c:fc}};nb[fr][fc]=null
        g={...g,board:nb,actionsLeft:{...al,moves:al.moves-1}};sfx='move';snd(sfx,soundOn);cells=[{r:targetR,c:targetC,ghost:null,anim:'anim-move',dur:220}]
      }
    }
    if(cells){
      setUndoSnapshot(game)
      setLastAnim({seq:nextAnimSeq(),cells,violent})
      g={...g,lastActionAnim:{cells,violent,sfx,seq:Date.now()+Math.random()}}
      haptic(sfx)
    }
    const winner=checkWin(g)
    if(winner){
      const f={...g,winner};setGame(f)
      if(roomCode){syncOnline(f);setTimeout(()=>removeRoom(roomCode).catch(()=>{}),4000)}
      setTimeout(()=>setScreen('gameover'),650)
    }else{setGame(g);if(roomCode)syncOnline(g)}
  }

  function handlePowerAction(type,r,c,tr,tc){
    if(!game)return
    if(myPlayer!=null&&myPlayer!==game.currentPlayer)return
    // Local anim/sound for the acting player is triggered client-side in GameScreen
    // (handleCellClick); this descriptor is only for syncing it to the opponent.
    let g=applyPowerAction(game,type,r,c,tr,tc)
    if(g===game)return // rejected (invalid target/hand) — applyPowerAction returns the same reference unchanged
    setUndoSnapshot(game)
    const cells=type==='push'
      ?[{r,c,ghost:null,anim:'anim-power',dur:500},{r:tr,c:tc,ghost:null,anim:'anim-power',dur:500}]
      :[{r,c,ghost:null,anim:'anim-power',dur:500}]
    g={...g,lastActionAnim:{cells,violent:false,sfx:'power',seq:Date.now()+Math.random()}}
    const winner=checkWin(g)
    if(winner){const f={...g,winner};setGame(f);if(roomCode)syncOnline(f);setTimeout(()=>setScreen('gameover'),650)}
    else{setGame(g);if(roomCode)syncOnline(g)}
  }

  // Mode Aventure only: covers a whole row/column with the current free
  // per-turn element card. Free like the power actions above — doesn't touch
  // actionsLeft — and, like them, only ever affects FUTURE placements in
  // those cells, never a card already sitting there.
  function handleElementAction(axis,index){
    if(!game||!game.adventureMode)return
    if(myPlayer!=null&&myPlayer!==game.currentPlayer)return
    const g=applyElementAction(game,axis,index)
    if(g===game)return
    setUndoSnapshot(game)
    const cells=[]
    for(let i=0;i<5;i++){
      const r=axis==='row'?index:i,c=axis==='row'?i:index
      cells.push({r,c,ghost:null,anim:'anim-power',dur:500})
    }
    const withAnim={...g,lastActionAnim:{cells,violent:false,sfx:'power',seq:Date.now()+Math.random()}}
    setGame(withAnim);if(roomCode)syncOnline(withAnim)
  }

  // Reverts to the state saved just before the acting player's own last
  // action (see handleAction/handlePowerAction) — a single level, cleared the
  // moment a new action is taken or the turn ends, so it only ever undoes
  // whatever was done most recently this turn, never reaching further back.
  function handleUndo(){
    if(!undoSnapshot)return
    if(myPlayer!=null&&myPlayer!==undoSnapshot.currentPlayer)return
    setGame(undoSnapshot)
    if(roomCode)syncOnline(undoSnapshot)
    setUndoSnapshot(null)
  }

  // Shared by the in-game "Capituler" button and the Menu-quit confirmation
  // below — sets the game as lost/surrendered and, for online matches, syncs
  // that outcome to the room (so the opponent's client sees it) before
  // removing the room a few seconds later.
  function surrenderGame(losingPlayer){
    if(!game)return null
    const winningPlayer=losingPlayer===1?2:1
    const f={...game,winner:winningPlayer,surrendered:true}
    setGame(f)
    if(roomCode){syncOnline(f);setTimeout(()=>removeRoom(roomCode).catch(()=>{}),4000)}
    return f
  }

  function handleSurrender(losingPlayer){
    if(!surrenderGame(losingPlayer))return
    setTimeout(()=>setScreen('gameover'),300)
  }

  // Chess-clock timeout — a player who runs out of time loses outright, same
  // plumbing as surrenderGame (sync to the room, remove it after a delay) but
  // flagged separately (timedOut) so GameOverScreen can show a distinct
  // message instead of "a capitulé".
  function handleTimeout(losingPlayer){
    if(!game||game.winner)return
    const winningPlayer=losingPlayer===1?2:1
    const f={...game,winner:winningPlayer,timedOut:true}
    setGame(f)
    if(roomCode){syncOnline(f);setTimeout(()=>removeRoom(roomCode).catch(()=>{}),4000)}
    setTimeout(()=>setScreen('gameover'),300)
  }

  // Menu button clicked mid-game (see GameScreen's confirmQuit dialog): counts
  // as a capitulation, then closes the session straight back to the menu
  // instead of passing through the GameOverScreen — the player already chose
  // to leave, so bookkeeping (stats/notification) is recorded directly here.
  function handleQuitGame(){
    if(game&&!game.winner){
      surrenderGame(myPlayer??game.currentPlayer)
      if(user&&(gameMode==='ai'||gameMode==='adventure'||gameMode==='online'))recordGameResult(user.uid,false).catch(()=>{})
      if(user&&gameMode==='online'){
        pushNotification(user.uid,{type:'match_result',result:'loss',opponentUid:opponentRef.current?.uid||null,opponentPseudo:opponentRef.current?.pseudo||'Adversaire'}).catch(()=>{})
      }
    }
    closeGame()
  }

  function handleEndTurn(){
    if(!game||!hasActedThisTurn(game.actionsLeft))return
    if(myPlayer!=null&&myPlayer!==game.currentPlayer)return
    const next=game.currentPlayer===1?2:1
    const g={...game,board:clearPrevPos(game.board,game.currentPlayer),currentPlayer:next,actionsLeft:{...FRESH_ACTIONS},turn:game.turn+1,
      ...advanceClock(game),
      ...(game.adventureMode?{elementCard:randomElement()}:{})}
    setGame(g);if(roomCode)syncOnline(g)
    setUndoSnapshot(null)
  }

  function startGame(mode,deck=chosenDeck){
    if(aiTimerRef.current){clearTimeout(aiTimerRef.current);aiTimerRef.current=null}
    const p1Deck=deck,p2Deck=mode==='local'?deck:null
    // Clear any leftover animation from a PREVIOUS match — otherwise a match that
    // ended on a kill (e.g. two cards dying at once) replays that same explosion
    // on the fresh board the instant the new GameScreen mounts, before anyone
    // has acted.
    setLastAnim(null)
    setUndoSnapshot(null)
    setAiFallback(false)
    opponentRef.current=null // clear any leftover disguise identity from a previous online-fallback match
    // Aventure is always solo vs the AI, same as 'ai' — it just also turns on
    // the elemental placement rules inside newGame.
    setGameMode(mode);setRoomCode(null);setMyPlayer(mode==='ai'||mode==='adventure'?1:null);setGame(newGame(p1Deck,p2Deck,ownedSkins,mode==='adventure'));setScreen('loading')
    if((mode==='ai'||mode==='adventure')&&!loadTutorialSeen())setShowTutorial(true)
  }
  // Started instead of a real online match when matchmaking's onAIFallback
  // fires (see OnlineLobbyScreen) — a local 'ai' match exactly like startGame
  // would create, except it's handed a random AI_PERSONALITIES entry (so its
  // heuristics play differently game to game) and opponentRef is seeded with
  // a fake pseudo so GameScreen/GameOverScreen show a believable "opponent"
  // name instead of the usual Bot icon + "IA" label.
  function handleAIFallbackStart(){
    if(aiTimerRef.current){clearTimeout(aiTimerRef.current);aiTimerRef.current=null}
    setLastAnim(null)
    setUndoSnapshot(null)
    setAiFallback(true)
    opponentRef.current={pseudo:AI_FAKE_NAMES[Math.floor(Math.random()*AI_FAKE_NAMES.length)]}
    const personality=AI_PERSONALITIES[Math.floor(Math.random()*AI_PERSONALITIES.length)]
    setGameMode('ai');setRoomCode(null);setMyPlayer(1)
    setGame(newGame(chosenDeck,null,ownedSkins,false,personality.key))
    setScreen('loading')
    if(!loadTutorialSeen())setShowTutorial(true)
  }
  function handleTutorialClose(){
    saveTutorialSeen();setShowTutorial(false)
    // The tutorial can stay open well past a single 90s turn bank for a
    // first-time player — restart the current turn's clock reference point
    // on close so reading it doesn't silently burn down their own time.
    setGame(g=>g?{...g,turnStartedAt:Date.now()}:g)
  }

  function goToDeckSelect(mode){setPendingMode(mode);setScreen('deckselect')}
  function handleDeckChosen(deck){
    setChosenDeck(deck)
    if(pendingMode==='online')setScreen('online')
    else startGame(pendingMode,deck)
  }

  // ── Friends / challenges ─────────────────────────────────────────
  function handleChallengeFriend(friendUid,friendPseudo){
    setPendingChallenge({uid:friendUid,pseudo:friendPseudo})
    setPendingJoinCode(null)
    goToDeckSelect('online')
  }
  function handleAcceptChallenge(code){
    setPendingJoinCode(code)
    setPendingChallenge(null)
    goToDeckSelect('online')
  }
  async function handleSendFriendRequest(toPseudo){
    await sendFriendRequest(user.uid,user.displayName,toPseudo)
  }
  async function handleRespondFriendRequest(fromUid,fromPseudo,accept){
    await respondFriendRequest(user.uid,user.displayName,fromUid,fromPseudo,accept)
  }
  async function handleSendTradeOffer(friend,offerCardIds,offerCoins,requestCardIds,requestCoins){
    if(!user)throw new Error('Connexion requise')
    if(offerCoins>coins)throw new Error('Solde insuffisant pour cette offre.')
    await sendTradeOffer(user.uid,user.displayName,friend.uid,friend.pseudo,offerCardIds,offerCoins,requestCardIds,requestCoins)
    // The deduction happens server-side only (escrowTradeOffer, functions/index.js)
    // — deducting it again here too would double-count it (the server transaction
    // reads whatever's already in the cloud, including this local write), and
    // that second deduction is never what gets refunded on decline/cancel/failure,
    // so the player would stay down the offer amount even after a full refund.
    // The tradeOffersSent-watching effect above pulls the real balance in once
    // its escrowed flag actually flips, rather than guessing on a fixed delay.
  }
  function handleCancelTradeOffer(tradeId,toUid){
    if(!user)return
    cancelTradeOffer(user.uid,toUid,tradeId).catch(e=>console.warn('cancelTradeOffer failed',e))
    // Cancelling deletes the tradeOffersSent record outright, so unlike accept/
    // decline there's no status transition left to react to for the refund
    // (refundCancelledTradeOffer, functions/index.js) actually landing — a
    // Cloud Function that can cold-start past any single fixed delay. Retried
    // a few times instead of trusting one guess.
    ;[1500,4000,8000].forEach(ms=>setTimeout(()=>resyncCloudEconomy(true),ms))
  }
  // Manual history cleanup for an already-resolved offer, either direction —
  // each side only ever clears its own copy (see deleteTradeOfferHistory/
  // deleteTradeOfferSentHistory, firebase.js), same as the 24h auto-prune.
  function handleDeleteIncomingTradeHistory(tradeId){
    if(user)deleteTradeOfferHistory(user.uid,tradeId).catch(()=>{})
  }
  function handleDeleteOutgoingTradeHistory(tradeId){
    if(user)deleteTradeOfferSentHistory(user.uid,tradeId).catch(()=>{})
  }
  function handleRespondTradeOffer(tradeId,accept){
    if(!user)return
    respondTradeOffer(user.uid,tradeId,accept).catch(e=>console.warn('respondTradeOffer failed',e))
    // Resyncing coins/collection happens reactively once incomingTrades shows
    // this trade actually resolved (see the effect watching it below) rather
    // than on a fixed delay here — resolveTrade is a Cloud Function that can
    // take longer than any fixed guess, especially cold-started.
    // The trade_offer notification has no purpose once acted on — without this
    // it keeps sitting in the mailbox with its Accepter/Refuser action still
    // showing, and tapping it again tries to answer an offer that's already
    // resolved (harmlessly rejected by the rules' pending-only check, but
    // confusing — this is the "il apparaît toujours dans les notifications" bug).
    notifications.filter(n=>n.type==='trade_offer'&&n.tradeId===tradeId)
      .forEach(n=>removeNotification(user.uid,n.id).catch(()=>{}))
  }
  // Prefers the already-subscribed local copy (instant open), but falls back
  // to a direct fetch — the local incomingTrades snapshot can lag behind a
  // notification tap (e.g. right after the app opens, before the RTDB
  // listener's first callback lands), which silently did nothing before
  // since a missing local match just fell through with no fallback.
  async function handleViewIncomingTrade(tradeId){
    const local=incomingTrades.find(t=>t.id===tradeId)
    if(local){setViewingIncomingTrade(local);return}
    if(!user)return
    const trade=await getTradeOffer(user.uid,tradeId).catch(()=>null)
    if(trade){setViewingIncomingTrade(trade);return}
    // The offer no longer exists — the sender cancelled it before it was
    // answered (cancelTradeOffer deletes both copies outright). Without this,
    // "Voir l'offre" on that notification would silently do nothing forever,
    // since there's no trade left to fetch or show.
    notifications.filter(n=>n.type==='trade_offer'&&n.tradeId===tradeId)
      .forEach(n=>removeNotification(user.uid,n.id).catch(()=>{}))
  }
  function handleMarkAllNotifsRead(){
    const unreadIds=notifications.filter(n=>!n.read).map(n=>n.id)
    if(user&&unreadIds.length)markAllNotificationsRead(user.uid,unreadIds).catch(e=>console.warn('markAllNotificationsRead failed',e))
  }
  function openNotifPopin(){setNotifPopinOpen(true)}
  // Closing the popin is the read receipt — same "whole-batch" model the
  // notifications list used when it lived inside the Amis page, but marking
  // read on close (not on open) so the unread badge/dot actually has a
  // visible window while the user is looking at the list, instead of
  // clearing itself before the popin has even rendered.
  function closeNotifPopin(){setNotifPopinOpen(false);handleMarkAllNotifsRead()}

  function handleOnlineStart(state,code,player,opponent){
    setLastAnim(null) // don't replay the previous match's death animation on the new board
    setUndoSnapshot(null)
    setAiFallback(false)
    setGameMode('online');setRoomCode(code);setMyPlayer(player);setGame(state);setScreen('loading');setSyncError(null)
    setPendingChallenge(null);setPendingJoinCode(null)
    opponentRef.current=opponent||null
    remoteAnimSeqRef.current=state?.lastActionAnim?.seq??null
    if(unsubRef.current){unsubRef.current();unsubRef.current=null}
    unsubRef.current=subscribeRoom(code,data=>{
      if(ignoreNextRef.current){ignoreNextRef.current=false;return}
      if(!data.state)return
      const incoming=data.state
      const remoteAnim=incoming.lastActionAnim
      if(remoteAnim&&remoteAnim.seq!==remoteAnimSeqRef.current){
        remoteAnimSeqRef.current=remoteAnim.seq
        // Firebase RTDB doesn't always round-trip small arrays as real arrays
        const cells=Array.isArray(remoteAnim.cells)?remoteAnim.cells:Object.values(remoteAnim.cells||{})
        setLastAnim({seq:nextAnimSeq(),cells,violent:remoteAnim.violent})
        if(remoteAnim.sfx)snd(remoteAnim.sfx,soundOnRef.current)
      }
      setGame(incoming)
      if(incoming.winner)setTimeout(()=>setScreen('gameover'),650)
    },e=>{console.warn(e);setSyncError(e?.message||'Connexion perdue avec la partie en ligne')})
  }

  function closeGame(){
    if(aiTimerRef.current){clearTimeout(aiTimerRef.current);aiTimerRef.current=null}
    if(unsubRef.current){unsubRef.current();unsubRef.current=null}
    setScreen('menu')
  }

  // updateProfile() (pseudo change) doesn't trigger onAuthChange, so pull a fresh
  // snapshot manually after any profile edit to reflect it in the UI immediately.
  function refreshUser(){
    const u=currentUserSnapshot()
    if(u)setUser(u)
  }
  // RTDB data must be wiped BEFORE the Auth account is deleted — once deleteUser()
  // succeeds, auth.currentUser is gone and the database rules (uid-scoped) would
  // reject any further writes for this user. If deleteCurrentAccount() throws
  // auth/requires-recent-login, deleteAccountData has already run (harmless to
  // repeat) — AccountScreen catches that error, prompts reauthentication, and
  // calls this again.
  async function handleDeleteAccount(){
    if(!user)throw new Error('Non connecté')
    const uid=user.uid
    await deleteAccountData(uid)
    await deleteCurrentAccount()
    clearLocalAccountData()
    setCoins(0);setOwnedSkins([])
    setUser(null)
    setScreen('menu')
  }

  // App-boot preload — menu backgrounds, every match image and the menu track,
  // so the very first screen never pops in silently/blank.
  if(!booted)return <LoadingScreen onDone={()=>setBooted(true)} images={BOOT_IMAGES} audio={BOOT_AUDIO} sfx={BOOT_SFX} title="Chargement de Charta Logica…" minDelayMs={800}/>

  return(
    <>
      <SoundToggle enabled={soundOn} onToggle={()=>setSoundOn(v=>!v)}/>
      {screen!=='game'&&<NotificationBell count={unreadCount} onClick={openNotifPopin}/>}
      {notifPopinOpen&&<NotificationsPopin notifications={notifications} onClose={closeNotifPopin} onAcceptChallenge={handleAcceptChallenge} onOpenBooster={()=>{closeNotifPopin();setScreen('booster')}} onViewIncomingTrade={handleViewIncomingTrade} onNavigate={type=>{if(type==='friend_request'||type==='friend_accept'||type==='trade_accepted'||type==='trade_declined')setScreen('social');else if(type==='match_result')setScreen('account')}}/>}
      {viewingIncomingTrade&&<TradeDetailModal trade={viewingIncomingTrade} direction="incoming" onClose={()=>setViewingIncomingTrade(null)}
        onAccept={id=>handleRespondTradeOffer(id,true)} onDecline={id=>handleRespondTradeOffer(id,false)}/>}
      {viewingOutgoingTrade&&<TradeDetailModal trade={viewingOutgoingTrade} direction="outgoing" onClose={()=>setViewingOutgoingTrade(null)}
        onCancel={(tradeId,toUid)=>{handleCancelTradeOffer(tradeId,toUid);setViewingOutgoingTrade(null)}}/>}
      {screen==='menu'     && <MenuScreen onAI={()=>goToDeckSelect('ai')} onLocal={()=>goToDeckSelect('local')} onOnline={()=>{setPendingChallenge(null);setPendingJoinCode(null);goToDeckSelect('online')}} onPlay={()=>setScreen('menu')} onDeckBuilder={()=>setScreen('deckbuilder')} onAccount={()=>setScreen('account')} onBooster={()=>setScreen('booster')} onShop={()=>setScreen('shop')} onSocial={()=>setScreen('social')} unreadCount={unreadCount} user={user} coins={coins}/>}
      {screen==='rules'    && <RulesScreen onBack={()=>setScreen('menu')} user={user} onDeckBuilder={()=>setScreen('deckbuilder')} onBooster={()=>setScreen('booster')} onPlay={()=>setScreen('menu')} onAccount={()=>setScreen('account')} onShop={()=>setScreen('shop')} onSocial={()=>setScreen('social')} unreadCount={unreadCount}/>}
      {screen==='deckbuilder' && <DeckBuilderScreen onBack={()=>setScreen('menu')} user={user} ownedSkins={ownedSkins} coins={coins} onDeckBuilder={()=>setScreen('deckbuilder')} onBooster={()=>setScreen('booster')} onPlay={()=>setScreen('menu')} onAccount={()=>setScreen('account')} onShop={()=>setScreen('shop')} onSocial={()=>setScreen('social')} unreadCount={unreadCount}/>}
      {screen==='booster'  && <BoosterScreen onBack={()=>setScreen('menu')} user={user} ownedSkins={ownedSkins} coins={coins} onEarnCoins={earnCoins} onSellCard={sellCard} onSpendCoins={spendCoins} freeBoosters={freeBoosters} onUseFreeBooster={()=>setFreeBoosters(c=>Math.max(0,c-1))} soundEnabled={soundOn} onDeckBuilder={()=>setScreen('deckbuilder')} onBooster={()=>setScreen('booster')} onPlay={()=>setScreen('menu')} onAccount={()=>setScreen('account')} onShop={()=>setScreen('shop')} onSocial={()=>setScreen('social')} unreadCount={unreadCount}/>}
      {screen==='shop'     && <ShopScreen onBack={()=>setScreen('menu')} user={user} coins={coins} ownedSkins={ownedSkins} onBuySkin={buySkin} onDeckBuilder={()=>setScreen('deckbuilder')} onBooster={()=>setScreen('booster')} onPlay={()=>setScreen('menu')} onAccount={()=>setScreen('account')} onSocial={()=>setScreen('social')} unreadCount={unreadCount}/>}
      {screen==='deckselect' && <DeckSelectScreen mode={pendingMode} onBack={()=>setScreen('menu')} onSelect={handleDeckChosen}/>}
      {screen==='account'  && <AccountScreen onBack={()=>setScreen('menu')} user={user} stats={stats} onProfileUpdated={refreshUser} onLegal={type=>setScreen(type)} onDeleteAccount={handleDeleteAccount} onReauthenticate={reauthenticate} onDeckBuilder={()=>setScreen('deckbuilder')} onBooster={()=>setScreen('booster')} onPlay={()=>setScreen('menu')} onRules={()=>setScreen('rules')} onAccount={()=>setScreen('account')} onShop={()=>setScreen('shop')} onSocial={()=>setScreen('social')} unreadCount={unreadCount}
        soundOn={soundOn} musicVolume={musicVolume} onMusicVolumeChange={v=>{setMusicVolumeState(v);setMusicVolume(v)}}
        sfxVolume={sfxVolume} onSfxVolumeChange={v=>{setSfxVolumeState(v);setSfxVolume(v)}}
        onDevGrantCoins={()=>earnCoins(1000)} onDevLevelUp={()=>{if(user)recordGameResult(user.uid,true).catch(()=>{})}}/>}
      {(screen==='cgu'||screen==='privacy') && <LegalScreen type={screen} onBack={()=>setScreen(user?'account':'menu')} user={user} onDeckBuilder={()=>setScreen('deckbuilder')} onBooster={()=>setScreen('booster')} onPlay={()=>setScreen('menu')} onAccount={()=>setScreen('account')} onShop={()=>setScreen('shop')} onSocial={()=>setScreen('social')} unreadCount={unreadCount}/>}
      {screen==='social'   && <SocialScreen onBack={()=>setScreen('menu')} user={user} friends={friends} friendRequests={friendRequests} onSendRequest={handleSendFriendRequest} onRespondRequest={handleRespondFriendRequest} onChallengeFriend={handleChallengeFriend} onDeckBuilder={()=>setScreen('deckbuilder')} onBooster={()=>setScreen('booster')} onPlay={()=>setScreen('menu')} onAccount={()=>setScreen('account')} onShop={()=>setScreen('shop')} coins={coins} tradeOffersSent={tradeOffersSent} incomingTrades={incomingTrades} onSendTradeOffer={handleSendTradeOffer} onCancelTradeOffer={handleCancelTradeOffer} onViewIncomingTrade={handleViewIncomingTrade} onViewOutgoingTrade={setViewingOutgoingTrade} onDeleteIncomingTradeHistory={handleDeleteIncomingTradeHistory} onDeleteOutgoingTradeHistory={handleDeleteOutgoingTradeHistory}/>}
      {screen==='online'   && <OnlineLobbyScreen onBack={()=>{setPendingChallenge(null);setPendingJoinCode(null);setScreen('menu')}} onGameStart={handleOnlineStart} onAIFallback={handleAIFallbackStart} deck={chosenDeck} ownedSkins={ownedSkins} user={user} challengeTarget={pendingChallenge} autoJoinCode={pendingJoinCode}/>}
      {screen==='loading'  && game && <LoadingScreen onDone={()=>setScreen('game')}/>}
      {screen==='game'     && game && <GameScreen game={game} soundEnabled={soundOn} myPlayer={myPlayer} isAI={gameMode==='ai'||gameMode==='adventure'} onAction={handleAction} onEndTurn={handleEndTurn} onHome={closeGame} onQuit={handleQuitGame} onPowerAction={handlePowerAction} onElementAction={handleElementAction} onSurrender={handleSurrender} onTimeout={handleTimeout} lastAnim={lastAnim} syncError={roomCode?syncError:null} showTutorial={gameMode==='ai'&&showTutorial} onTutorialClose={handleTutorialClose} pseudo={user?.displayName} opponent={opponentRef.current} canUndo={!!undoSnapshot} onUndo={handleUndo}/>}
      {screen==='gameover' && game && <GameOverScreen winner={game.winner} isAI={gameMode==='ai'||gameMode==='adventure'} isOnline={gameMode==='online'} myPlayer={myPlayer} myPseudo={user?.displayName} opponentPseudo={opponentRef.current?.pseudo} surrendered={!!game.surrendered} timedOut={!!game.timedOut} onReplay={()=>aiFallback?handleAIFallbackStart():startGame(gameMode)} onMenu={()=>setScreen('menu')} coinsAwarded={gameOverCoinsAwarded}/>}
    </>
  )
}
