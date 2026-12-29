const DECK_MAX_POINTS=200, DECK_MAX_CARDS=10
const isDeckValid=()=>false, deckToHandCards=()=>[]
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
function genValues(total) {
  // Each value is 1–9: distribute (total - 8) extra points across 8 slots of [0, 8]
  const extra=total-8
  const v=Array(8).fill(0);let rem=extra
  for(let i=0;i<7;i++){const slots=7-i;const lo=Math.max(0,rem-8*slots),hi=Math.min(8,rem);v[i]=rnd(lo,hi);rem-=v[i]}
  v[7]=rem;const s=shuf(v)
  return squareCorners({topLeft:s[0]+1,top:s[1]+1,topRight:s[2]+1,left:s[3]+1,right:s[4]+1,bottomLeft:s[5]+1,bottom:s[6]+1,bottomRight:s[7]+1},total)
}
// The corners of a strong card. A regiment dies of one face under zero, and a
// corner is worn by the attacks of two sides: a card of 50 points with a corner
// at 1 fell as fast as a card of 20, which the user reported. A card of
// CORNER_FLOORS points has corners of that value at least, each point taken
// from its strongest other face; its total does not change. The sides are left
// as they are drawn on purpose: with every face raised a deck of five cards of
// 40 points went from 25 % to 73 % against ten of 20 (the figures are above
// DIFFICULTY in aiEngine.js, and SPREAD_A / SPREAD_B of match-stats.mjs
// measure another choice).
const CORNER_FLOORS=[[32,2]]
const CORNER_KEYS=['topLeft','topRight','bottomLeft','bottomRight']
const SIDE_KEYS=['top','left','right','bottom']
const cornerFloor=total=>CORNER_FLOORS.reduce((m,[from,min])=>(total>=from?Math.max(m,min):m),1)
function squareCorners(values,total){
  const min=cornerFloor(total),v={...values}
  for(const k of CORNER_KEYS)while(v[k]<min){
    const from=[...SIDE_KEYS,...CORNER_KEYS.filter(x=>v[x]>min)].sort((a,b)=>v[b]-v[a])[0]
    if(v[from]<=min)break
    v[from]--;v[k]++
  }
  return v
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
//  POWER DECK
// ═══════════════════════════════════════════════════════════════════════════════
const POWER_INFO = {
  buff:   {name:'Amplification',desc:'+1 à toutes les valeurs d\'une carte alliée',       icon:'⬆',border:'border-emerald-500',bg:'from-emerald-950 to-emerald-800',glow:'shadow-[0_0_10px_rgba(16,185,129,0.35)]'},
  recall: {name:'Rappel',       desc:'Retourner une carte alliée en main',                icon:'↩',border:'border-sky-500',    bg:'from-sky-950 to-sky-800',        glow:'shadow-[0_0_10px_rgba(14,165,233,0.35)]'},
  switch: {name:'Rotation',     desc:'Tourner un régiment allié ou ennemi vers l\'orientation de votre choix (demi-tour compris). Ne consomme pas de déplacement.', icon:'⟳',border:'border-amber-400',  bg:'from-amber-950 to-amber-800',    glow:'shadow-[0_0_10px_rgba(245,158,11,0.35)]'},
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
// A regiment carries no separate "orientation" field — its facing is encoded
// directly in which of its 8 face values point which way, so a pivot/rotation
// is simply a permutation of `values`. Wear (the -1/-2 billes combat subtracts)
// lives inside those same values, so it travels with the card's own side when
// it turns, never with a fixed board direction — exactly what the rules ask.
// rotateValues = one 90° clockwise quarter-turn (left face moves to the top).
function rotateValues(v) {
  return {top:v.left,right:v.top,bottom:v.right,left:v.bottom,topLeft:v.bottomLeft,topRight:v.topLeft,bottomRight:v.topRight,bottomLeft:v.bottomRight}
}
// 90° counter-clockwise — the inverse of rotateValues.
function rotateValuesCCW(v) {
  return {top:v.right,right:v.bottom,bottom:v.left,left:v.top,topLeft:v.topRight,topRight:v.bottomRight,bottomRight:v.bottomLeft,bottomLeft:v.topLeft}
}
// Apply `steps` clockwise quarter-turns (1, 2 or 3) — used by the Rotation
// power card so the player can pick any of the three non-identity orientations.
function rotateValuesSteps(v,steps){
  let out=v;const n=((steps%4)+4)%4
  for(let i=0;i<n;i++)out=rotateValues(out)
  return out
}
// pushSource ({r,c} of the enemy card already picked) is only relevant for
// 'push', which needs two clicks (pick the enemy card, then an adjacent empty
// cell to shove it into) — every other power still resolves in one.
function isValidPowerTarget(game,type,player,r,c,pushSource) {
  if(type==='breach')return isDynBlock(game,r,c) // (the one card played on a Barrage)
  if(isCellBlocked(game,r,c)) return false
  const cell=game.board[r][c]
  if(type==='push'){
    if(!pushSource)return !!(cell&&cell.owner!==player)
    if(cell)return false
    const dr=Math.abs(r-pushSource.r),dc=Math.abs(c-pushSource.c)
    return dr<=1&&dc<=1&&(dr+dc)>0
  }
  switch(type){case 'buff':return !!(cell?.owner===player&&buffedValues(cell));case 'recall':return !!(cell?.owner===player);case 'oath':return !!(cell?.owner===player&&!cell.oath);case 'relief':return !!(cell?.owner===player&&game.players[player].hand?.length);case 'switch':return !!cell;case 'block':return !cell;default:return false}
}
// The Amplification gives back what was lost: +1 on each face that stands
// under the value the card was dealt with (card.baseValues), never over it.
// buffedValues: the faces after it, or null when the card has lost nothing
// (it is then no target). The values a card was dealt with turn with it
// (turnedCard), so that each face is compared with its own.
function buffedValues(card){
  const base=card?.baseValues
  if(!base)return null
  const out={};let n=0
  for(const[k,v]of Object.entries(card.values)){if(v<(base[k]??v)){out[k]=v+1;n++}else out[k]=v}
  return n?out:null
}
const turnedCard=(card,turn)=>({...card,values:turn(card.values),...(card.baseValues?{baseValues:turn(card.baseValues)}:null)})
function applyPowerAction(game,type,r,c,tr,tc) {
  const cp=game.currentPlayer; const nb=game.board.map(row=>[...row])
  const hand=game.powerCardHand[cp]||[]
  if(!hand.includes(type))return game
  const removeCard = g => { const h=[...(g.powerCardHand[cp]||[])]; const i=h.indexOf(type); if(i>=0)h.splice(i,1); return {...g,powerCardHand:{...g.powerCardHand,[cp]:h},actionsLeft:{...g.actionsLeft,done:true}} }
  if(type==='buff'){const card=nb[r][c];const values=card&&card.owner===cp?buffedValues(card):null;if(!values)return game;nb[r][c]={...card,values};return removeCard({...game,board:nb})}
  if(type==='recall'){const card=nb[r][c];if(!card||card.owner!==cp)return game;nb[r][c]=null;return removeCard({...game,board:nb,players:{...game.players,[cp]:{...game.players[cp],hand:[...game.players[cp].hand,card]}}})}
  // Rotation turns ANY regiment (ally or enemy) to the orientation of the
  // player's choice — `tr` carries the number of clockwise quarter-turns
  // (1=90°, 2=180°, 3=270°); defaults to a single 90° turn (the AI still only
  // ever asks for that). It does NOT count as a move: the turned regiment keeps
  // its movedThisTurn flag untouched, so it can still advance or pivot after.
  if(type==='switch'){const card=nb[r][c];if(!card)return game;const steps=(tr==null?1:tr);nb[r][c]=turnedCard(card,v=>rotateValuesSteps(v,steps));return removeCard({...game,board:nb})}
  // Brèche: a Barrage is taken off the board (never a corner forest).
  if(type==='breach'){if(!isDynBlock(game,r,c))return game;return removeCard({...game,blockedCells:(game.blockedCells||[]).filter(([br,bc])=>br!==r||bc!==c)})}
  // Serment: the regiment cannot be encircled until the end of its owner's
  // next turn (card.oath counts the ends of turn left: isEncircled, applyEncirclement).
  if(type==='oath'){const card=nb[r][c];if(!card||card.owner!==cp||card.oath)return game;nb[r][c]={...card,oath:2};return removeCard({...game,board:nb})}
  // Relève: a regiment goes back in hand as it is and a card of the hand
  // (`tr`: its place in the hand) takes its cell. It is no placement.
  if(type==='relief'){
    const held=nb[r][c],hand=[...(game.players[cp].hand||[])],inc=tr==null?null:hand[tr]
    if(!held||held.owner!==cp||!inc)return game
    if(game.adventureMode&&!elementAllows(game,r,c,inc.element))return game
    const{encircled,oath,movedThisTurn,...back}=held
    hand.splice(tr,1,back);nb[r][c]=inc
    return removeCard({...game,board:nb,players:{...game.players,[cp]:{...game.players[cp],hand}}})
  }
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
// Each regiment may move (or pivot) at most once per turn — a player still gets
// up to 2 moves, but spread across two DIFFERENT regiments. `movedThisTurn` is
// set when a regiment advances or pivots and cleared for the acting player's
// whole board at the end of their turn (see clearMoveFlags). The old
// "no stepping straight back" rule is gone: with one move per regiment it had
// nothing left to prevent.
function clearMoveFlags(board,player){
  return board.map(row=>row.map(cell=>(cell&&cell.owner===player&&cell.movedThisTurn)?{...cell,movedThisTurn:false}:cell))
}
// Pivot: instead of advancing, a regiment spends its move to make a quarter-turn
// in place (dir 'cw'/'ccw'). It consumes one of the turn's moves and marks the
// regiment movedThisTurn (so it can't also advance this turn) but leaves the
// attack action untouched — a pivoted regiment can still attack. Returns the
// same game reference unchanged if the pivot is illegal.
function pivotRaw(game,r,c,dir){
  const cp=game.currentPlayer
  const card=game.board[r][c]
  if(!card||card.owner!==cp)return game
  if(game.actionsLeft.moves<=0||card.movedThisTurn)return game
  const nb=game.board.map(row=>[...row])
  nb[r][c]={...turnedCard(card,dir==='ccw'?rotateValuesCCW:rotateValues),movedThisTurn:true}
  return{...game,board:nb,actionsLeft:{...game.actionsLeft,moves:game.actionsLeft.moves-1}}
}
function pivotDodges(game,after){return after!==game&&!turnCounted(game.actionsLeft)&&!!anyCountedAction(game)&&!anyCountedAction(after)}
function applyPivot(game,r,c,dir){
  const after=pivotRaw(game,r,c,dir)
  return pivotDodges(game,after)?game:after
}
// Chess-clock time bank per player, in seconds — a player's clock only ticks
// down during their own turn (see GameScreen's countdown effect) and pauses
// the instant they end it.
const TURN_TIME_SECONDS=120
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
// Encerclement — evaluated at the END of the active player's turn, after all
// their orders. An OPPONENT regiment is eliminated without combat when BOTH:
//   - its 4 orthogonal sides are all blocked (board edge, a Barrage/corner, or
//     any regiment ally or enemy — an empty on-board cell is NOT blocked), and
//   - it touches at least 3 regiments of the active player.
// Only orthogonal contacts count. A regiment orthogonally adjacent to a
// mountain can never be encircled — mountains aren't a gameplay element yet
// (terrain is purely cosmetic, only corners/Barrages block), so that clause is
// currently inert; the hook is left here for when mountains land. All opponent
// regiments are judged against the same pre-removal board, then removed at once.
function findEncircledCards(game){
  const active=game.currentPlayer, opp=active===1?2:1
  const killed=[]
  for(let r=0;r<5;r++)for(let c=0;c<5;c++){
    const card=game.board[r][c]
    if(!card||card.owner!==opp)continue
    let allBlocked=true, activeContacts=0
    for(const[nr,nc]of[[r-1,c],[r+1,c],[r,c-1],[r,c+1]]){
      if(nr<0||nr>=5||nc<0||nc>=5)continue        // board edge → blocked side
      if(isCellBlocked(game,nr,nc))continue         // corner / Barrage → blocked side
      const n=game.board[nr][nc]
      // globalThis.__ENC_OLD (harness only): the rule before, where an ally of
      // the victim shut a side too and 3 enemy regiments were needed.
      if(!n||(!globalThis.__ENC_OLD&&n.owner!==active)){allBlocked=false;break}                // empty reachable cell → not blocked
      if(n.owner===active)activeContacts++
    }
    if(allBlocked&&activeContacts>=(globalThis.__ENC_OLD?3:(globalThis.__ENC_MIN||1)))killed.push({r,c,card})
  }
  return killed
}
// ── The rule as it is in App.jsx since 2026-12-23 (copied from there): an
// encircled regiment cannot move, is marked at the end of the opponent's turn
// and removed at the end of its owner's next turn if still encircled. ──
const ENCIRCLE_MIN_CONTACTS=1
const SIDES=[[-1,0],[1,0],[0,-1],[0,1]]
// The whole of `owner`'s army shut in: nothing in hand, at least one regiment
// on the board, and not one of them next to a free cell.
function armyShut(game,owner){
  if(game.players[owner].hand?.length)return false
  let n=0
  for(let r=0;r<5;r++)for(let c=0;c<5;c++){
    if(game.board[r][c]?.owner!==owner)continue
    n++
    for(const[dr,dc]of SIDES){
      const nr=r+dr,nc=c+dc
      if(nr<0||nr>=5||nc<0||nc>=5||isCellBlocked(game,nr,nc))continue
      if(!game.board[nr][nc])return false
    }
  }
  return n>0
}
function isEncircled(game,r,c){
  const card=game.board[r]?.[c]
  if(!card)return false
  if(card.oath)return false                       // under a Serment: not encircled, whatever shuts it
  let contacts=0
  for(const[dr,dc]of SIDES){
    const nr=r+dr,nc=c+dc
    if(nr<0||nr>=5||nc<0||nc>=5)continue        // board edge → shut side
    if(isCellBlocked(game,nr,nc))continue         // corner forest / Barrage → shut side
    const n=game.board[nr][nc]
    if(!n)return false                            // a free cell → not encircled
    if(n.owner===card.owner)return armyShut(game,card.owner) // an ally → only with the whole army
    contacts++
  }
  return contacts>=ENCIRCLE_MIN_CONTACTS||armyShut(game,card.owner)
}
function encirclementAtTurnEnd(game){
  const active=game.currentPlayer
  const killed=[],marked=[]
  for(let r=0;r<5;r++)for(let c=0;c<5;c++){
    const card=game.board[r][c]
    if(card&&card.owner===active&&card.encircled&&isEncircled(game,r,c))killed.push({r,c,card})
  }
  const after=killed.length?{...game,board:game.board.map((row,r)=>row.map((card,c)=>killed.some(k=>k.r===r&&k.c===c)?null:card))}:game
  for(let r=0;r<5;r++)for(let c=0;c<5;c++){
    const card=after.board[r][c]
    if(card&&card.owner!==active&&isEncircled(after,r,c))marked.push({r,c,card})
  }
  return{killed,marked}
}
function applyEncirclement(game){
  const{killed,marked}=encirclementAtTurnEnd(game)
  const at=list=>new Set(list.map(({r,c})=>`${r},${c}`))
  const dead=at(killed),hit=at(marked)
  let changed=false
  const nb=game.board.map((row,r)=>row.map((card,c)=>{
    if(!card)return card
    const key=`${r},${c}`
    if(dead.has(key)){changed=true;return null}
    // (a Serment lasts two ends of its owner's turn: this one and the next)
    let out=card
    if(card.oath&&card.owner===game.currentPlayer){changed=true;const{oath,...plain}=card;out=oath>1?{...plain,oath:oath-1}:plain}
    const flag=hit.has(key)
    if(!!out.encircled===flag)return out
    changed=true
    if(flag)return{...out,encircled:true}
    // (the key is dropped rather than set to undefined: the board goes to RTDB as it is)
    const{encircled,...rest}=out
    return rest
  }))
  return changed?{...game,board:nb}:game
}
// ── The immediate rule it replaced, kept for the comparison modes of
// enc_stats.mjs (which also set globalThis.__ENC_LEGACY: no pinned regiment). ──
function applyEncirclementImmediate(game){
  const killed=findEncircledCards(game)
  if(!killed.length)return game
  const nb=game.board.map(row=>[...row])
  killed.forEach(({r,c})=>{nb[r][c]=null})
  // globalThis.__ENC_COST (harness only, a variant under study): every regiment
  // of the encircling player that touches a victim by a side takes 1 bille on
  // that side, as the attacker of a combat does, and dies if a face goes below 0.
  if(globalThis.__ENC_COST)killed.forEach(({r,c})=>{
    for(const[nr,nc]of[[r-1,c],[r+1,c],[r,c-1],[r,c+1]]){
      if(nr<0||nr>=5||nc<0||nc>=5)continue
      const n=nb[nr][nc]
      if(!n||n.owner!==game.currentPlayer)continue
      const [ak]=getContactKeys(nr,nc,r,c)
      const a={...n,values:{...n.values}}
      ak.forEach(k=>a.values[k]-=1)
      nb[nr][nc]=Object.values(a.values).some(v=>v<0)?null:a
    }
  })
  return{...game,board:nb}
}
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
// Soutien: at the moment of an attack, if ANOTHER regiment of the attacker
// also touches the defender by a side (orthogonally, never diagonally), the
// defender's engaged side takes 2 billes instead of 1. No stacking — a single
// supporter is enough, more change nothing. (ar,ac) is the attacker itself and
// is excluded. Returns true if the engaged side should take the doubled wear.
function attackHasSupport(board,attackerOwner,ar,ac,dr,dc){
  for(const[nr,nc]of[[dr-1,dc],[dr+1,dc],[dr,dc-1],[dr,dc+1]]){
    if(nr<0||nr>=5||nc<0||nc>=5)continue
    if(nr===ar&&nc===ac)continue
    if(nr===2*dr-ar&&nc===2*dc-ac)continue // rule of 2026-12-23: the cell straight across does not support
    const n=board[nr][nc]
    if(n&&n.owner===attackerOwner)return true
  }
  return false
}
function doAttack(board,ar,ac,dr,dc){
  const a={...board[ar][ac],values:{...board[ar][ac].values}},d={...board[dr][dc],values:{...board[dr][dc].values}}
  const [ak,dk]=getContactKeys(ar,ac,dr,dc)
  // Attacker always takes exactly 1 bille per contact face; the supporting
  // regiment takes none. The defender's engaged side takes 2 if supported.
  const dHit=attackHasSupport(board,a.owner,ar,ac,dr,dc)?2:1
  ak.forEach(k=>a.values[k]-=1);dk.forEach(k=>d.values[k]-=dHit)
  const aDead=Object.values(a.values).some(v=>v<0),dDead=Object.values(d.values).some(v=>v<0)
  const nb=board.map(row=>[...row]);nb[ar][ac]=aDead?null:a;nb[dr][dc]=dDead?null:d
  return{newBoard:nb,aDead,dDead}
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
  // Mirror doAttack's soutien rule: a supported attack drives the defender's
  // engaged side down by 2, so a face at 1 dies too (1-2<0), not just a 0.
  const dHit=attackHasSupport(game.board,atk.owner,ar,ac,dr,dc)?2:1
  const aDies=ak.some(k=>atk.values[k]===0)
  const dDies=dk.some(k=>def.values[k]<dHit)
  return{aDies,dDies,ak,dk,atk,def,dHit}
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
    const nb=simGame.board.map(row=>[...row]);nb[tr][tc]={...card};nb[fr][fc]=null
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
  const nb=game.board.map(row=>[...row]);nb[tr][tc]={...card};nb[fr][fc]=null
  if(opponentGuaranteedKillAfter(game,cp,nb))s-=260/aggr
  // Small random jitter — see scoreAttack for why: breaks exact-repeat cycles
  // between otherwise-tied candidates instead of always resolving them the same way.
  return s+(Math.random()-0.5)*8
}

function findBestMove(game,cp,sit,depth=0){
  const candidates=[]
  for(let fr=0;fr<5;fr++)for(let fc=0;fc<5;fc++){
    const card=game.board[fr][fc];if(!card||card.owner!==cp||card.movedThisTurn)continue
    // Cardinal directions checked before diagonals — with no nearby enemy, most
    // candidate moves tie on score, and a plain dr/dc double loop would always
    // resolve that tie to (-1,-1) first, silently pulling every advance toward
    // the up-left corner instead of straight ahead.
    for(const[dr,dc]of[[-1,0],[1,0],[0,-1],[0,1],[-1,-1],[-1,1],[1,-1],[1,1]]){
      const tr=fr+dr,tc=fc+dc
      if(tr<0||tr>=5||tc<0||tc>=5)continue
      if(isCellBlocked(game,tr,tc)||game.board[tr][tc])continue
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
    const nb=game.board.map(row=>[...row]);nb[cand.tr][cand.tc]={...card};nb[cand.fr][cand.fc]=null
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
  const nb2=game.board.map(row=>[...row]);nb2[tr][tc]={...card};nb2[fr][fc]=null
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
      const card=game.board[fr][fc];if(!card||card.owner!==cp||card.movedThisTurn)continue
      const d=cardDangerScore(game,fr,fc,cp)
      if(d<80)continue
      for(const[dr,dc]of[[-1,0],[1,0],[0,-1],[0,1],[-1,-1],[-1,1],[1,-1],[1,1]]){
        const tr=fr+dr,tc=fc+dc
        if(tr<0||tr>=5||tc<0||tc>=5)continue
        if(isCellBlocked(game,tr,tc)||game.board[tr][tc])continue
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
      const card=game.board[fr][fc];if(!card||card.owner!==cp||card.movedThisTurn)continue
      for(const[ddr,ddc]of[[-1,0],[0,-1],[0,1],[1,0]]){
        const tr=fr+ddr,tc=fc+ddc
        if(tr<0||tr>=5||tc<0||tc>=5)continue
        if(game.adventureMode&&!elementAllows(game,tr,tc,card.element))continue
        if(!isCellBlocked(game,tr,tc)&&!game.board[tr][tc])return{type:'move',fr,fc,tr,tc}
      }
    }
    // A regiment boxed in with nowhere to step can still spend its move on a
    // pivot in place — so as long as any unmoved regiment is on the board, the
    // AI always has a legal action and never needs to stall/surrender.
    for(let fr=0;fr<5;fr++)for(let fc=0;fc<5;fc++){
      const card=game.board[fr][fc]
      if(card&&card.owner===cp&&!card.movedThisTurn)return{type:'pivot',r:fr,c:fc,dir:'cw'}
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
    case 'endTurn':{
      // Encirclement resolves against the acting player's finished board before
      // the turn flips (so it removes the opponent's boxed-in regiments).
      const encircled=applyEncirclement(g)
      return{...encircled,board:clearMoveFlags(encircled.board,cp),currentPlayer:1,actionsLeft:{...FRESH_ACTIONS},turn:g.turn+1,...advanceClock(g),...(g.adventureMode?{elementCard:randomElement()}:{})}
    }
    case 'power':return applyPowerAction(g,action.powerType,action.r,action.c,action.tr,action.tc)
    case 'pivot':{
      const ng=applyPivot(g,action.r,action.c,action.dir)
      return ng===g?null:ng
    }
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
      const card=g.board[fr][fc];if(!card||card.owner!==cp||card.movedThisTurn)return null
      if(!globalThis.__ENC_LEGACY&&isEncircled(g,fr,fc))return null // an encircled regiment cannot be moved
      if(g.adventureMode&&!elementAllows(g,tr,tc,card.element))return null
      const nb=g.board.map(row=>[...row]);nb[tr][tc]={...card,movedThisTurn:true};nb[fr][fc]=null
      return{...g,board:nb,actionsLeft:{...al,moves:al.moves-1,done:true}}
    }
    default:return null
  }
}
function soundForAIAction(action,g){
  if(!action)return null
  if(action.type==='attack'){
    const{aDies,dDies}=analyzeAttack(g,action.ar,action.ac,action.dr,action.dc)
    return(aDies||dDies)?'destroy':'attack'
  }
  // SFX_FILES keys placement sounds by tier ('place-weak'/'place-medium'/'place-strong'),
  // same as the human path (handleAction uses 'place-'+cardTier(card)) — a bare 'place'
  // isn't a real key, so snd() silently fell through to the (no-op for this type)
  // procedural-tone branch and the AI's placements never made a sound.
  if(action.type==='place'){
    const card=g.players[2].hand[action.cardIdx]
    return card?'place-'+cardTier(card):null
  }
  return{move:'move',power:'power',pivot:'power',element:'power',draw:'power',endTurn:null}[action.type]||null
}

const turnCounted = al => al.placement<FRESH_ACTIONS.placement||al.attack<FRESH_ACTIONS.attack||!!al.done
// Why the turn cannot end yet, in words (null: it can).
function turnEndBlocker(game){
  if(turnCounted(game.actionsLeft)||!anyCountedAction(game))return null
  const todo='posez, déplacez, attaquez ou jouez une carte action.'
  return game.actionsLeft.moves<FRESH_ACTIONS.moves?'Un pivot ne suffit pas : '+todo:'Action obligatoire : '+todo
}
// Why a pivot is refused, when it is (see pivotDodges).
const PIVOT_DODGE_NOTICE="Pivot impossible : il vous empêcherait de jouer l'action obligatoire du tour."
function pivotRefusal(game,r,c,dir){
  return pivotDodges(game,pivotRaw(game,r,c,dir))?PIVOT_DODGE_NOTICE:null
}
function anyCountedAction(game){
  const cp=game.currentPlayer,al=game.actionsLeft
  const ok=a=>{const n=applyAIActionDirect(game,a);return n&&n!==game?a:null}
  const cells=[];for(let r=0;r<5;r++)for(let c=0;c<5;c++)cells.push([r,c])
  const around=(r,c)=>cells.filter(([y,x])=>Math.abs(y-r)<=1&&Math.abs(x-c)<=1&&(y!==r||x!==c))
  let a
  if(al.moves>0)for(const[r,c]of cells){
    const k=game.board[r][c];if(!k||k.owner!==cp||k.movedThisTurn)continue
    for(const[tr,tc]of around(r,c))if((a=ok({type:'move',fr:r,fc:c,tr,tc})))return a
  }
  if(al.placement>0){
    const hand=game.players[cp].hand||[]
    for(let i=0;i<hand.length;i++)for(const[r,c]of cells)if(inZone(r,cp)&&(a=ok({type:'place',cardIdx:i,r,c})))return a
  }
  const powers=game.powerCardHand?.[cp]||[]
  if(powers.includes('block'))for(const[r,c]of cells)if(!isCellBlocked(game,r,c)&&(a=ok({type:'power',powerType:'block',r,c})))return a
  if(powers.includes('push'))for(const[r,c]of cells){
    const k=game.board[r][c];if(!k||k.owner===cp)continue
    for(const[tr,tc]of around(r,c))if((a=ok({type:'power',powerType:'push',r,c,tr,tc})))return a
  }
  for(const t of['switch','buff','recall','oath'])if(powers.includes(t))for(const[r,c]of cells)if(game.board[r][c]&&(a=ok({type:'power',powerType:t,r,c})))return a
  if(powers.includes('breach'))for(const[r,c]of game.blockedCells||[])if((a=ok({type:'power',powerType:'breach',r,c})))return a
  if(powers.includes('relief'))for(const[r,c]of cells)if(game.board[r][c]?.owner===cp)for(let i=0;i<(game.players[cp].hand||[]).length;i++)if((a=ok({type:'power',powerType:'relief',r,c,tr:i})))return a
  if(al.attack>0)for(const[r,c]of cells){
    const k=game.board[r][c];if(!k||k.owner!==cp)continue
    for(const[dr,dc]of[[r-1,c],[r+1,c],[r,c-1],[r,c+1]])if(game.board[dr]?.[dc]&&(a=ok({type:'attack',ar:r,ac:c,dr,dc})))return a
  }
  return null
}
// (the count is on the points left on each side's cards, hand and board; equal points are a draw)
function countLeader(game){
  const p1=playerPts(game,1),p2=playerPts(game,2)
  return p1>p2?1:p2>p1?2:'draw'
}

export { genValues, anyCountedAction, turnCounted, turnEndBlocker, countLeader, newGame, computeAIAction, applyAIActionDirect, checkWin, hasActedThisTurn, playerPts, cardCount, applyEncirclement, clearMoveFlags, FRESH_ACTIONS, randomElement, analyzeAttack, findEncircledCards, isEncircled, encirclementAtTurnEnd, applyEncirclementImmediate }