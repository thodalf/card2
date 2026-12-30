import { useState, useEffect, useLayoutEffect, useMemo, useRef } from 'react'
import { musicSrc, musicBundled, startMusicDownloads } from './musicStore.js'
import { LEGAL_LAST_UPDATED, LEGAL_APP, CGU_SECTIONS, PRIVACY_SECTIONS } from './legal.js'
import { kpi, kpiMatch } from './kpi.js'
import {
  genRoomCode, createRoom, joinRoom, pushState, subscribeRoom, removeRoom,
  onAuthChange, registerWithEmail, loginWithEmail, loginWithGoogle, logout, completeRedirectLogin,
  signupAvailable, takeSignupRefusal,
  reauthenticate, deleteAccountData, deleteCurrentAccount,
  updateDisplayName, currentUserSnapshot,
  loadCloudDecks, saveCloudDecks, subscribeStats, recordGameResult,
  joinMatchmaking, leaveMatchmaking, publishMatchResult, subscribeMatchResult, clearMatchResult,
  loadCloudCollection, saveCloudCollection, loadCloudLastBooster, saveCloudLastBooster,
  loadCloudEconomy, saveCloudEconomy, loadCloudDeletedIds, saveCloudDeletedIds,
  loadCloudProgress, syncCloudProgress,
  claimUsername, sendFriendRequest, respondFriendRequest, sanitizePseudoInput, PSEUDO_MAX_LEN,
  subscribeFriends, subscribeFriendRequests, cancelFriendRequest, friendRequestWaiting, removeFriend,
  declineChallenge, watchChallenge,
  pushNotification, subscribeNotifications, markAllNotificationsRead, removeNotification,
  loadFriendCollection, sendTradeOffer, respondTradeOffer, cancelTradeOffer, subscribeTradeOffers, subscribeTradeOffersSent, getTradeOffer,
  deleteTradeOfferHistory, deleteTradeOfferSentHistory,
  startPresence, setPresenceVisible, subscribePresence,
  getRoom, settleRoom, forgetMatchmaking, sendEmote, askRematch, startRematch, createCorrGame, subscribeCorrGames, removeCorrGame, markCorrSeen,
  submitPurchase, watchPurchase, loadPurchases, claimPurchase, removePurchase,
} from './firebase.js'
import { COIN_PACKS, COIN_PACK_IDS, purchaseRecordId, purchaseAccountTag, packBonus, packFor } from './coinPacks.js'
import { storeAvailable, storeProducts, storeBuy, storeOwned, storeConsume } from './store.js'
import { initPush, teardownPush, CHALLENGE_CHANNEL } from './push.js'
import { webNotify, flashTitle, webNotifyState, askWebNotify } from './webNotify.js'
import { flyCoins, announceCoinDelta, useCoinsInFlight, useCoinDelta, COIN_FX_IMAGES } from './coinFx.js'
import { computeAIAction, resetAIPlan } from './aiEngine.js'
import { Emblem, StarEmblem, EmblemDefs, emblemSrc } from './emblems.jsx'
import { Capacitor, SystemBars, SystemBarType } from '@capacitor/core'
import { App as CapacitorApp } from '@capacitor/app'
import { haptic, boardHaptic, hapticsAvailable, hapticsEnabled, setHapticsEnabled } from './haptics.js'
import { useDeviceTilt } from './deviceTilt.js'
import {
  loadProgress, saveProgress, mergeProgress, sameProgress, rollOver, PROGRESS_KEY,
  questInfo, questDone, questEvent, claimQuest, pendingCount, QUEST_KEEP,
  WEEK_GOAL, WEEK_REWARD, weekReady, claimWeek,
  STREAK_REWARDS, STREAK_GRACE_MS, streakNext, streakAdvance,
  CHEST_WINS, chestReady, chestOnWin, chestTake, rollChest, claimSet,
  freshProgress, setCampaign, setMore,
  addBoosters, takeBooster, levelPaid, markLevel, levelsDue,
  potionCharges, buyPotion, usePotion, buyTint, setTint, buyEffect, setEffect, xpBonus, addXpBonus, rerollQuest,
} from './progress.js'
import { loadRating, saveRating, ratingAfterMatch, ratingDue, ratingLater, ratingDone, ratingNever, ratingAvailable, openStoreListing, STORE_URL } from './rating.js'
import {
  POTIONS, TINTS, EFFECTS, EFFECT_KINDS, POTION_MAX_BOTTLES, potionInfo, tintColor, effectInfo, effectOf, wornLook, canBuyPotion, chargesOf, chargesWords,
  XP_FLASK_FACTOR, ALCHEMY_FLASK_BONUS, ALCHEMY_FLASK_CAP, FORTUNE_FLASK_FACTOR, STREAK_SHIELD_MS,
} from './potions.js'
import {
  CHAPTERS, STAGES, SEASONS, seasonChapters, epilogueById, epilogueAfter, unreadStory, stageArt, stageCrown, storyArt, TOTAL_STARS, STARS_PER_STAGE, stageById, chapterById, chapterStages, isBoss, stageGoals, goalText, deckTotals,
  stageStars, stageWon, totalStars, chapterStars, stageOpen, chapterOpen, nextStage, stageAfter,
  judge, record, markSeen, dueRewards, payRewards,
  adaptStage, repAfter, repBonus, repWords, setRep, REP_MIN, REP_MAX,
} from './campaign.js'
import {
  dayNumber, weekNumber, PUZZLE_REWARD, PUZZLE_FIRST_TRY, PUZZLE_STREAK,
  puzzleIndex, puzzleSolvedToday, puzzleTriesToday, puzzleMiss, puzzleSolve, puzzleStreak,
  weeklyEvent, weeklyStage, weeklyWon, weeklyWin, WEEKLY_REWARD,
  towerStage, towerReward, towerLanding, towerOpen, towerWin, towerLoss,
  hardStage, hardOpen, hardWon, hardCount, hardWin, HARD_STAGE, HARD_CHAPTER,
  ACHIEVEMENTS, ACH_TIERS, ACH_REWARDS, achState, achClaim, achDueCount, achPaidCount, lifeEvent,
} from './extras.js'
import {
  BANNERS, bannerById, ACTS, RUN_ACTS, RUN_MORALE, RUN_POWERS, RUN_FACES, RUN_ACT_REWARD,
  runMap, runNodes, runStage, runStart, runBegin, runAfterFight, runForfeit, runTakeCard, runTakePower, runCamp, runCampHeal, runCampForge,
  runPoints, runBasePoints, runWorn, cardWorn, forgeable, powerAllowed, runActDone, runActDue, runsStarted, runsPutAway,
  runFightCards, relicById, twistById, eventById, eventClosed, runEvent, runEventChoose, runEventLeave,
  runShop, runShopBuy, runShopLeave, shopCost, runTakeRelic, runScore, runsScored,
} from './expedition.js'
import { PUZZLES, puzzleGame, puzzleSolution, PUZZLE_GOALS } from './puzzles.js'
import { TUTOR, GUIDE_STEPS, GUIDE_AFTER, GUIDE_HINT, GUIDE_PIVOT_HINT, tutorialGame, guideAllows } from './tutorial.js'
import { t, getLang, setLang, chosenLang, langStale, LANGS } from './i18n.js'
import { reducedMotion, setReducedMotion } from './motion.js'
import { scheduleBoosterReminders, remindersAvailable, remindersEnabled, setRemindersEnabled } from './reminders.js'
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
// What a turn owes before it can end (mirrored in the engine, searchTurn's
// canStop): at least one action that COUNTS. Placing a card, moving a regiment
// to another cell, attacking, and playing an action card (Barrage, Rotation,
// Déplacement) count. The pivot, a regiment's quarter turn on the spot, does
// not, nor does the Adventure element card (it is free every turn: counting it
// would make the rule empty there). The counters show a placement and an attack;
// actionsLeft.done records the other two (a move as opposed to a pivot, an
// action card). It lives in actionsLeft so that it goes away with the counters
// wherever a turn passes ({...FRESH_ACTIONS}).
// The obligation falls away when nothing that counts can be played at all
// (anyCountedAction, next to applyAIActionDirect); and so that it cannot be
// dodged, a pivot that would use up the last such possibility is refused
// (applyPivot, pivotDodges).
const turnCounted = al => al.placement<FRESH_ACTIONS.placement||al.attack<FRESH_ACTIONS.attack||!!al.done
// What the turn still owes, or null when it can end: `text` is the sentence
// shown under the "Fin du tour" button, which names only what can really be
// played (countedOptions), and `movers` lists the regiments to choose from
// when a move is the one thing left (no card to place, no action card, no
// attack): GameScreen marks them on the board (.move-mark), so that a player
// who has just pivoted sees what is expected instead of a dead button.
const OWED_WORDS={place:['posez','posez une carte'],move:['déplacez','déplacez un régiment'],attack:['attaquez','attaquez'],card:['jouez une carte action','jouez une carte action']}
function turnDebt(game){
  if(turnCounted(game.actionsLeft))return null
  const o=countedOptions(game)
  const kinds=[o.place&&'place',o.movers.length>0&&'move',o.attack&&'attack',o.card&&'card'].filter(Boolean)
  if(!kinds.length)return null
  const words=kinds.map(k=>OWED_WORDS[k][kinds.length>2?0:1])
  const todo=words.length>1?words.slice(0,-1).join(', ')+' ou '+words[words.length-1]:words[0]
  const pivoted=game.actionsLeft.moves<FRESH_ACTIONS.moves
  return{text:(pivoted?'Un pivot ne suffit pas : ':'Action obligatoire : ')+todo+'.',movers:kinds.length===1&&kinds[0]==='move'?o.movers:[]}
}
// Why the turn cannot end yet, in words (null: it can).
const turnEndBlocker = game => turnDebt(game)?.text||null
// Why a pivot is refused, when it is (see pivotDodges).
const PIVOT_DODGE_NOTICE="Pivot impossible : il vous empêcherait de jouer l'action obligatoire du tour."
const PIVOT_MUST_MOVE_NOTICE="Pivot impossible : ce tour vous devez déplacer un régiment, et celui-ci ne pourrait plus bouger."
function pivotRefusal(game,r,c,dir){
  if(!pivotDodges(game,pivotRaw(game,r,c,dir)))return null
  return turnDebt(game)?.movers.length?PIVOT_MUST_MOVE_NOTICE:PIVOT_DODGE_NOTICE
}
const turnCanEnd = game => !turnEndBlocker(game)
const GRID_KEYS = [
  ['topLeft','top','topRight'],
  ['left',null,'right'],
  ['bottomLeft','bottom','bottomRight'],
]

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
  // The forest people: ten characters cut out of one sheet
  // (resources/art/personnagesforet.png, outside the build),
  // each on the forest of fondforet.jpg. Every one has a real picture
  // (foret_<x>.jpg, 512x512, the character already on the forest) for the
  // small sizes, and its cut-out (foret_<x>_fg.webp, 768x768) for the parallax
  // of the zoomed card (see `flat` in PARALLAX_SKINS). The prices follow the
  // parallax skins above: more than a plain portrait of the same tier.
  {id:'foret_fee',        file:'foret_fee.jpg',        name:'Fée',               tier:'weak',   price:80},
  {id:'foret_herboriste', file:'foret_herboriste.jpg', name:'Herboriste',        tier:'weak',   price:80},
  {id:'foret_faune',      file:'foret_faune.jpg',      name:'Faune',             tier:'weak',   price:80},
  {id:'foret_archere',    file:'foret_archere.jpg',    name:'Archère',           tier:'medium', price:150},
  {id:'foret_rodeuse',    file:'foret_rodeuse.jpg',    name:'Rôdeuse',           tier:'medium', price:150},
  {id:'foret_nain',       file:'foret_nain.jpg',       name:'Nain forestier',    tier:'medium', price:150},
  {id:'foret_dryade',     file:'foret_dryade.jpg',     name:'Dryade',            tier:'medium', price:150},
  {id:'foret_druide',     file:'foret_druide.jpg',     name:'Druide',            tier:'strong', price:250},
  {id:'foret_treant',     file:'foret_treant.jpg',     name:'Tréant',            tier:'strong', price:250},
  {id:'foret_lames',      file:'foret_lames.jpg',      name:'Danseuse de lames', tier:'strong', price:250},
  // The orcs and the men, made the same way as the forest people: two sheets
  // of ten characters (resources/art/orcs.png and hommes.png) and a scene for
  // each (fond_orcs.jpeg, fond_hommes.jpeg, of which fondorcs.jpg and
  // fondhommes.jpg are a close crop, softened so that the character stands
  // out). Same sizes, same prices by tier.
  {id:'orc_forgeron',     file:'orc_forgeron.jpg',     name:'Forgeron orc',      tier:'weak',   price:80},
  {id:'orc_arbaletrier',  file:'orc_arbaletrier.jpg',  name:'Arbalétrier orc',   tier:'weak',   price:80},
  {id:'orc_tambour',      file:'orc_tambour.jpg',      name:'Tambour de guerre', tier:'weak',   price:80},
  {id:'orc_chasseuse',    file:'orc_chasseuse.jpg',    name:'Chasseuse orque',   tier:'medium', price:150},
  {id:'orc_garde',        file:'orc_garde.jpg',        name:'Garde de fer',      tier:'medium', price:150},
  {id:'orc_dresseur',     file:'orc_dresseur.jpg',     name:'Maître-chien',      tier:'medium', price:150},
  {id:'orc_ombre',        file:'orc_ombre.jpg',        name:'Lame de l\'ombre',  tier:'medium', price:150},
  {id:'orc_chef',         file:'orc_chef.jpg',         name:'Chef de guerre',    tier:'strong', price:250},
  {id:'orc_chaman',       file:'orc_chaman.jpg',       name:'Chaman',            tier:'strong', price:250},
  {id:'orc_berserker',    file:'orc_berserker.jpg',    name:'Berserker',         tier:'strong', price:250},
  {id:'homme_alchimiste', file:'homme_alchimiste.jpg', name:'Alchimiste',        tier:'weak',   price:80},
  {id:'homme_forgeron',   file:'homme_forgeron.jpg',   name:'Forgeron',          tier:'weak',   price:80},
  {id:'homme_menestrel',  file:'homme_menestrel.jpg',  name:'Ménestrel',         tier:'weak',   price:80},
  {id:'homme_veneur',     file:'homme_veneur.jpg',     name:'Veneur',            tier:'medium', price:150},
  {id:'homme_pretre',     file:'homme_pretre.jpg',     name:'Prêtre de guerre',  tier:'medium', price:150},
  {id:'homme_spadassin',  file:'homme_spadassin.jpg',  name:'Spadassin',         tier:'medium', price:150},
  {id:'homme_garde',      file:'homme_garde.jpg',      name:'Garde du guet',     tier:'medium', price:150},
  {id:'homme_souverain',  file:'homme_souverain.jpg',  name:'Souverain',         tier:'strong', price:250},
  {id:'homme_enchanteur', file:'homme_enchanteur.jpg', name:'Enchanteur',        tier:'strong', price:250},
  {id:'homme_chevalier',  file:'homme_chevalier.jpg',  name:'Chevalier',         tier:'strong', price:250},
  // The people of the sea, the faces of the campaign's second season: fifteen
  // characters cut out of two sheets (resources/art/mer.jpeg, abysses.jpeg) by
  // scripts/sheet-family.py, in three families of five, each on a close crop of
  // the place of its chapter (port.jpeg, haute_mer.jpeg, palais_englouti.jpeg).
  // The sheets and the places were made with Google Gemini. Same sizes, same
  // prices by tier.
  {id:'port_mousse',      file:'port_mousse.jpg',      name:'Mousse',            tier:'weak',   price:80},
  {id:'port_pecheuse',    file:'port_pecheuse.jpg',    name:'Pêcheuse',          tier:'weak',   price:80},
  {id:'port_vigie',       file:'port_vigie.jpg',       name:'Vigie',             tier:'medium', price:150},
  {id:'port_harponneur',  file:'port_harponneur.jpg',  name:'Harponneur',        tier:'medium', price:150},
  {id:'port_bosco',       file:'port_bosco.jpg',       name:"Maître d'équipage", tier:'strong', price:250},
  {id:'large_navigatrice',file:'large_navigatrice.jpg',name:'Navigatrice',       tier:'weak',   price:80},
  {id:'large_pretresse',  file:'large_pretresse.jpg',  name:'Prêtresse des marées',tier:'medium',price:150},
  {id:'large_triton',     file:'large_triton.jpg',     name:'Garde triton',      tier:'medium', price:150},
  {id:'large_corsaire',   file:'large_corsaire.jpg',   name:'Capitaine corsaire',tier:'strong', price:250},
  {id:'large_roi',        file:'large_roi.jpg',        name:'Roi des mers',      tier:'strong', price:250},
  {id:'abysse_noye',      file:'abysse_noye.jpg',      name:'Noyé',              tier:'weak',   price:80},
  {id:'abysse_sorciere',  file:'abysse_sorciere.jpg',  name:'Sorcière des fonds',tier:'medium', price:150},
  {id:'abysse_crabe',     file:'abysse_crabe.jpg',     name:'Chevalier-crabe',   tier:'medium', price:150},
  {id:'abysse_sirene',    file:'abysse_sirene.jpg',    name:'Sirène guerrière',  tier:'strong', price:250},
  {id:'abysse_reine',     file:'abysse_reine.jpg',     name:'Reine des abysses', tier:'strong', price:250},
  // The people of the sky, the faces of the third season: three more families
  // of five made the same way (resources/art/ciel.jpeg for the pass and the
  // eyries, nuees.jpeg for the court; places col.jpeg, aires.jpeg,
  // cite_nuees.jpeg), at the same prices by tier.
  {id:'col_bergere',      file:'col_bergere.jpg',      name:'Bergère',           tier:'weak',   price:80},
  {id:'col_guide',        file:'col_guide.jpg',        name:'Guide de montagne', tier:'weak',   price:80},
  {id:'col_ermite',       file:'col_ermite.jpg',       name:'Ermite',            tier:'medium', price:150},
  {id:'col_chasseresse',  file:'col_chasseresse.jpg',  name:'Chasseresse',       tier:'medium', price:150},
  {id:'col_gardien',      file:'col_gardien.jpg',      name:'Gardien du col',    tier:'strong', price:250},
  {id:'aire_fauconnier',  file:'aire_fauconnier.jpg',  name:'Fauconnier',        tier:'weak',   price:80},
  {id:'aire_eclaireuse',  file:'aire_eclaireuse.jpg',  name:'Éclaireuse ailée',  tier:'medium', price:150},
  {id:'aire_cavalier',    file:'aire_cavalier.jpg',    name:'Chevaucheur de griffon',tier:'medium',price:150},
  {id:'aire_garde',       file:'aire_garde.jpg',       name:'Garde ailé',        tier:'strong', price:250},
  {id:'aire_matriarche',  file:'aire_matriarche.jpg',  name:'Matriarche des aires',tier:'strong',price:250},
  {id:'nuee_heraut',      file:'nuee_heraut.jpg',      name:'Héraut des vents',  tier:'weak',   price:80},
  {id:'nuee_mage',        file:'nuee_mage.jpg',        name:"Mage d'orage",      tier:'medium', price:150},
  {id:'nuee_oracle',      file:'nuee_oracle.jpg',      name:'Oracle',            tier:'medium', price:150},
  {id:'nuee_chevalier',   file:'nuee_chevalier.jpg',   name:'Chevalier du ciel', tier:'strong', price:250},
  {id:'nuee_empereur',    file:'nuee_empereur.jpg',    name:'Empereur des vents',tier:'strong', price:250},
  // The storm fleet and the court of the eye, the faces of chapters XIII and
  // XIV (resources/art/orages.jpeg, oeil.jpeg; places mer_orages.jpeg,
  // oeil_cyclone.jpeg), at the same prices by tier.
  {id:'orage_mousse',     file:'orage_mousse.jpg',     name:'Mousse',            tier:'weak',   price:80},
  {id:'orage_pecheur',    file:'orage_pecheur.jpg',    name:"Pêcheur d'éclairs", tier:'weak',   price:80},
  {id:'orage_tambour',    file:'orage_tambour.jpg',    name:'Tambour du tonnerre',tier:'medium',price:150},
  {id:'orage_corsaire',   file:'orage_corsaire.jpg',   name:'Corsaire des nuages',tier:'medium',price:150},
  {id:'orage_amirale',    file:'orage_amirale.jpg',    name:'Amirale des orages',tier:'strong', price:250},
  {id:'oeil_veilleur',    file:'oeil_veilleur.jpg',    name:"Veilleur de l'œil", tier:'weak',   price:80},
  {id:'oeil_tisseuse',    file:'oeil_tisseuse.jpg',    name:'Tisseuse de brise', tier:'medium', price:150},
  {id:'oeil_danseuse',    file:'oeil_danseuse.jpg',    name:'Danseuse des trombes',tier:'medium',price:150},
  {id:'oeil_geant',       file:'oeil_geant.jpg',       name:'Géant de grêle',    tier:'strong', price:250},
  {id:'oeil_ouragan',     file:'oeil_ouragan.jpg',     name:"L'Ouragan",         tier:'strong', price:250},
]
// The families cut out of one sheet, by the prefix of their ids, with the
// scene every character of the family stands on.
const SHEET_FAMILIES={foret_:'fondforet.jpg',orc_:'fondorcs.jpg',homme_:'fondhommes.jpg',port_:'fondport.jpg',large_:'fondlarge.jpg',abysse_:'fondabysses.jpg',col_:'fondcols.jpg',aire_:'fondaires.jpg',nuee_:'fondnuees.jpg',orage_:'fondorages.jpg',oeil_:'fondoeil.jpg'}
const sheetFamily=id=>Object.keys(SHEET_FAMILIES).find(p=>id.startsWith(p))
const familyIds=prefix=>SKIN_CATALOG.filter(s=>s.id.startsWith(prefix)).map(s=>s.id)
// The album: the catalogue above as series to complete. A finished series
// pays its reward once (the ids taken are progress.sets, see claimSet in
// progress.js), sized at about an eighth of what its portraits cost. Every
// portrait of SKIN_CATALOG belongs to exactly one series: a new one goes in a
// list here as well.
const SKIN_SETS=[
  {id:'peuples',name:'Peuples libres',    ids:['hobbit','elf_noir','orc','nain_femme','nain','bard','elf_foret'],reward:{coins:100}},
  {id:'cour',   name:'Cour et magie',     ids:['elf_sylvestre','roi','mage','reine','magesolaire'],reward:{coins:150,boosters:1}},
  {id:'foret',  name:'Peuple de la forêt',ids:familyIds('foret_'),reward:{coins:200,boosters:1}},
  {id:'orcs',   name:'Hordes orques',     ids:familyIds('orc_'),  reward:{coins:200,boosters:1}},
  {id:'hommes', name:'Royaume des hommes',ids:familyIds('homme_'),reward:{coins:200,boosters:1}},
  // (series of five: 710, 880 and 880 coins of portraits)
  {id:'port',   name:'Gens du port',      ids:familyIds('port_'),  reward:{coins:90}},
  {id:'large',  name:'Peuple du large',   ids:familyIds('large_'), reward:{coins:110}},
  {id:'abysses',name:'Cour des abysses',  ids:familyIds('abysse_'),reward:{coins:110}},
  {id:'cols',   name:'Gens du col',       ids:familyIds('col_'),   reward:{coins:90}},
  {id:'aires',  name:'Peuple des aires',  ids:familyIds('aire_'),  reward:{coins:110}},
  {id:'nuees',  name:'Cour des nuées',    ids:familyIds('nuee_'),  reward:{coins:110}},
  {id:'orages', name:'Flotte des orages', ids:familyIds('orage_'), reward:{coins:90}},
  {id:'oeil',   name:"Cour de l'œil",     ids:familyIds('oeil_'),  reward:{coins:110}},
]
const skinSetOwned=(set,ownedSkins)=>set.ids.filter(id=>(ownedSkins||[]).includes(id)).length
// "40 pièces et 1 booster", for a reward of the shape {coins, boosters}
function rewardWords(r){
  return[r?.coins?`${r.coins} pièces`:null,r?.boosters?`${r.boosters} booster${r.boosters>1?'s':''}`:null].filter(Boolean).join(' et ')
}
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
  // `flat`: the key is a real picture of the two layers together. It is what
  // is shown wherever the card is not zoomed (one image to draw instead of
  // two, on every card of a board or of a collection); the layers only come
  // apart for the zoom.
  ...Object.fromEntries(SKIN_CATALOG.filter(s=>sheetFamily(s.id))
    .map(s=>[s.file,{bg:SHEET_FAMILIES[sheetFamily(s.id)],fg:`${s.id}_fg.webp`,flat:true}])),
}
// The tier of portraits a card draws from, by its points.
const imageTier=total=>total<=20?'weak':total<=28?'medium':'strong'
function pickCardImage(total,ownedSkins){
  const tier=imageTier(total)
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
// The portraits a card of a deck may change to (CardEditor): every portrait
// the player has, the free ones and the ones bought, whatever the tier of the
// card, with the one it wears now if it is none of them (a card received in a
// trade). A pack still draws a portrait of the card's own tier
// (pickCardImage): it is the player who may then dress a card of 15 points
// as a dragon, and the faces say what a card is worth.
function deckImageGallery(card,ownedSkins){
  const list=cardImageGallery(ownedSkins)
  return card.imageUrl&&!list.includes(card.imageUrl)?[card.imageUrl,...list]:list
}
const portraitName=src=>SKIN_CATALOG.find(s=>`/images/card/${s.file}`===src)?.name||'Portrait de base'
// Every portrait that could possibly appear in a match (free tiers + every purchasable
// skin, owned or not — an opponent in online play may have skins we don't) plus the
// board background, preloaded on the match-start loading screen.
// PARALLAX_SKINS' fg/bg layers aren't referenced by any SKIN_CATALOG `file`
// entry directly (only the flat composite is), so they'd otherwise never be
// preloaded and would pop in the first time that card gets zoomed.
const ALL_MATCH_IMAGES=[...FREE_CARD_IMAGES,...SKIN_CATALOG.map(s=>`/images/card/${s.file}`),'/images/plateau.jpg',
  ...Object.values(PARALLAX_SKINS).flatMap(l=>l.flat?[`/images/card/${l.bg}`]:[`/images/card/${l.bg}`,`/images/card/${l.fg}`])]
// The cut-outs of the `flat` skins only serve a zoomed card: they are fetched
// once the app is up (see App) instead of holding the loading screen for them.
const ZOOM_ONLY_IMAGES=Object.values(PARALLAX_SKINS).filter(l=>l.flat).map(l=>`/images/card/${l.fg}`)
// The textures of the halos and the pictures of the animations sold in the shop
// (index.css names them): fetched after the boot too, so that the first kill
// or the first halo of a match does not wait for its picture. The last ten are
// not painted: scripts/fx-matter.py makes them from a noise.
const FX_IMAGES=[...TINTS.flatMap(t=>[1,2,3].map(k=>`/images/halos/${t.id}-${k}.webp`)),
  ...['bolt','arc','shard','flake','smoke','ray','glint','rock1','rock2','dust','crack','leaf','crystal','vortex','star','spark','lick-1','lick-2','frost','sliver','char','burnline','ash-1','ash-2','wisp','crow1','crow2','feather','wave','splash','drop','vine','rose','petal'].map(n=>`/images/fx/${n}.webp`),
  ...['holo','stars-a','stars-b','streak','prisme'].map(n=>`/images/foil/${n}.webp`),'/images/card-back.webp',
  ...['mk-stud-1','mk-gem-1','mk-star-1','mk-stud-2','mk-gem-2','mk-star-2'].map(n=>`/images/icons/${n}.webp`)]
// App-boot preload set: every match image (so the first match never pops in) plus the
// two menu background variants (landscape/portrait) and the menu music tracks — both
// menu.mp3 (plays first, guaranteed within seconds of the app opening) and menu2.mp3
// (takes over once menu.mp3 finishes once, see startMusic) are preloaded so that
// handoff has no fetch delay. The combat/UI SFX are decoded into AudioBuffers up
// front too (see preloadSfxBuffer) so the very first attack/move/placement/kill/
// power-card of a match plays instantly instead of showing the fetch+decode delay
// of a cold `playSfxBuffer` call — the turn-change chime is a procedural WebAudio
// tone (see snd()) rather than a file, so it has no such delay to preload against.
// The coin of the toss (CoinToss): its two sides, one per seat. 400x400
// cut-outs in one frame, from resources/art/piece_face.png and piece_pile.png.
const COIN_IMAGES={1:'/images/coin-face.webp',2:'/images/coin-pile.webp'}
const COIN_SIDE={1:'Face',2:'Pile'}
// The painted pictures the menu and a match show at once (see emblems.jsx):
// fetched with the boot, so that no button waits for its picture. The others
// come when their screen does.
const BOOT_ART=['shield','cards','pack','stall','handshake','portrait','lock','bell','trumpet','house','coin','scroll','camp','automaton','helmets','raven',
  'notice','hourglass','tower','book','star','star-off','pw-block','pw-switch','pw-push','pw-buff','pw-recall','pw-breach','pw-oath','pw-relief','sg-right','sg-down','sg-check','sg-cross','sg-play','sg-login','sg-turn','thicket','barricade']
const BOOT_IMAGES=['/images/menu.jpg','/images/menuvertical.jpg',...ALL_MATCH_IMAGES,COIN_IMAGES[1],COIN_IMAGES[2],...BOOT_ART.map(emblemSrc),...COIN_FX_IMAGES]
// In the native app only the bundled track is there at the first launch (see musicStore.js).
const BOOT_AUDIO=['/musiques/menu.mp3','/musiques/menu2.mp3'].filter(musicBundled)
const BOOT_SFX=['/sounds/explosion.wav','/sounds/fight.wav','/sounds/placed.wav','/sounds/walk.wav','/sounds/barricade.wav','/sounds/coins.wav',
  '/sounds/shout.mp3','/sounds/final.mp3','/sounds/fanfare.mp3','/sounds/rare.mp3']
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
// The forge: a card drawn before the corners were raised is set right for
// FORGE_PRICE coins a card, whatever it moves (forgePlan: null when it has
// nothing to raise). It was 10 coins a point; the user set it at 50 a card.
// Only a card out of a pack: the custom card is set by hand.
const FORGE_PRICE=50
function forgePlan(card){
  if(!card?.rarity||!card.values)return null
  const total=card.total??Object.values(card.values).reduce((a,b)=>a+b,0)
  const values=squareCorners(card.values,total)
  const points=CORNER_KEYS.reduce((n,k)=>n+values[k]-card.values[k],0)
  return points>0?{values,points,price:FORGE_PRICE}:null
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
// One slot per deck for a fully player-defined card (values + skin). It only
// completes a deck: it is offered when CUSTOM_FILL_POINTS or less are missing
// to reach DECK_MAX_POINTS (customCardAllowed), and it is worth that much at
// most (customCardCap, which the card editor applies). It used to be offered
// to any deck with a free place, up to CUSTOM_SLOT_MAX_POINTS: a free card of
// 30 points stood in for a booster card. A card made then keeps its points
// (it can be lowered, not raised), so CUSTOM_SLOT_MAX_POINTS stays what
// isDeckValid accepts and no deck already built stops being playable.
const CUSTOM_SLOT_MAX_POINTS=30
const CUSTOM_FILL_POINTS=15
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

// The boosters won and not opened yet (a level, a boss of the campaign, a
// chest, an album series) are `progress.boosters` (progress.js), saved with
// the account. They used to be a counter of this device alone, under the key
// below: what an installed app still holds there is taken over once, at the
// first login (takeLegacyBoosters).
const FREE_BOOSTERS_KEY='tacticalcards_free_boosters'
function takeLegacyBoosters(){
  try{
    const n=Math.max(0,Math.floor(Number(localStorage.getItem(FREE_BOOSTERS_KEY)||0))||0)
    localStorage.removeItem(FREE_BOOSTERS_KEY)
    return n
  }catch{return 0}
}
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
// What a card's portrait is fetched from: a file of /images/card/, whatever
// the card says. A card seen in an online match, in a friend's collection or
// in a trade was written by another player, and its `imageUrl` taken as an
// address would make this player's game fetch any picture of the internet.
function cardImageSrc(url){
  const file=typeof url==='string'?url.split('/').pop():''
  return /^[\w-][\w.-]*$/.test(file)?`/images/card/${file}`:DEFAULT_CARD_IMAGE
}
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
// The same checks in words, for the Deck Builder: why a deck cannot be played
// (null when isDeckValid). Keep the two in step.
function deckProblem(deck){
  const cards=deck?.cards||[]
  if(cards.length===0)return 'Ajoutez au moins une carte.'
  if(cards.length>DECK_MAX_CARDS)return `Trop de cartes (${DECK_MAX_CARDS} au maximum).`
  if(cards.some(c=>!c.rarity&&!c.isCustomSlot&&customCardPts(c)>CARD_MAX_POINTS))return `Une carte dépasse ${CARD_MAX_POINTS} pts.`
  const custom=cards.filter(c=>c.isCustomSlot)
  if(custom.length>1)return 'Une seule carte personnalisée par deck.'
  if(custom.some(c=>customCardPts(c)>CUSTOM_SLOT_MAX_POINTS))return `La carte personnalisée dépasse ${CUSTOM_SLOT_MAX_POINTS} pts.`
  const over=deckTotalPts(deck)-DECK_MAX_POINTS
  if(over>0)return `${over} pts de trop : retirez une carte.`
  return null
}
// The cards of `pool` that best complete a deck with `slots` free places and
// `budget` points left ("Compléter" in the Deck Builder): as many cards as
// possible first (one regiment more is worth more than a few points, and the
// number of regiments left settles a match that ends on the count), then as
// many points as possible. A small knapsack: best[k][s] is one way of taking
// k cards worth s points in all.
function pickDeckFill(pool,slots,budget){
  if(slots<=0||budget<=0)return[]
  const best=Array.from({length:slots+1},()=>new Array(budget+1).fill(null))
  best[0][0]=[]
  pool.forEach((card,i)=>{
    const p=customCardPts(card)
    if(p>budget)return
    for(let k=slots-1;k>=0;k--)for(let s=budget-p;s>=0;s--){
      if(best[k][s]&&!best[k+1][s+p])best[k+1][s+p]=[...best[k][s],i]
    }
  })
  for(let k=slots;k>0;k--)for(let s=budget;s>=0;s--)if(best[k][s])return best[k][s].map(i=>pool[i])
  return[]
}
// Whether the custom card may join this deck: a free place, none in it yet,
// and CUSTOM_FILL_POINTS or less left to fill.
function customCardAllowed(deck){
  const cards=deck?.cards||[],left=DECK_MAX_POINTS-deckTotalPts(deck)
  return cards.length<DECK_MAX_CARDS&&!cards.some(c=>c.isCustomSlot)&&left>0&&left<=CUSTOM_FILL_POINTS
}
// The most points a custom card may be given in the editor: CUSTOM_FILL_POINTS,
// or what it already has when it was made under the older, higher cap.
function customCardCap(card){
  return Math.max(CUSTOM_FILL_POINTS,Math.min(customCardPts(card),CUSTOM_SLOT_MAX_POINTS))
}
// One player-defined card per deck. It starts at 1 on every face (8 pts), or
// at the `left` points the deck still has room for when that is less, and the
// skin defaults to the first available portrait; isCustomSlot marks it so
// isDeckValid/CardEditor apply its own cap instead of the legacy free-form
// CARD_MAX_POINTS.
function newCustomCard(ownedSkins,left=FACE_KEYS.length){
  const n=Math.max(0,Math.min(FACE_KEYS.length,left))
  const values=Object.fromEntries(FACE_KEYS.map((k,i)=>[k,i<n?1:0]))
  return{id:`cc-${Date.now()}-${Math.random().toString(36).slice(2)}`,values,total:n,imageUrl:cardImageGallery(ownedSkins)[0]||DEFAULT_CARD_IMAGE,isCustomSlot:true}
}
function invertValues180(v){
  return {top:v.bottom,bottom:v.top,left:v.right,right:v.left,topLeft:v.bottomRight,bottomRight:v.topLeft,topRight:v.bottomLeft,bottomLeft:v.topRight}
}
// `look`: what this player wears (wornLook in potions.js: the halo and the
// animations), carried by each regiment so that both sides of a match see it
// (see withLook).
function deckToHandCards(deck,owner,look){
  // Cards are designed in the Deck Builder facing "down" (Player 1's orientation).
  // Player 2 sits on the opposite side of the board, so their custom cards are
  // rotated 180° here to keep the designed front-facing values pointed at the enemy.
  return withLook(deck.cards.map((c,i)=>{
    const values=owner===2?invertValues180(c.values):{...c.values}
    return{
      id:`${owner}-${i}-${Date.now()}-${Math.random().toString(36).slice(2)}`,
      owner, total:customCardPts(c), values, baseValues:{...values}, imageUrl:c.imageUrl||null,
      ...(c.foil?{foil:true}:null), // (a shiny card stays one on the board)
    }
  }),look)
}
// What a player wears is fields of the card: `tint` (an id of TINTS, the halo
// CardFace draws), `kfx` and `pfx` (ids of EFFECTS: how what it destroys goes,
// how it comes into play, which actionAnim reads). They travel with the board
// online. No field at all for what is not worn (the room state is written to
// RTDB as it is: no undefined).
const withLook=(hand,look)=>{
  const add={...(look?.tint&&tintColor(look.tint)?{tint:look.tint}:{}),...(effectOf(look?.kill,'kill')?{kfx:look.kill}:{}),...(effectOf(look?.place,'place')?{pfx:look.place}:{})}
  return Object.keys(add).length?hand.map(c=>({...c,...add})):hand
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
  [DECKS_KEY,COINS_KEY,COINS_UPDATED_KEY,OWNED_SKINS_KEY,COLLECTION_KEY,LAST_BOOSTER_KEY,DELETED_COLLECTION_KEY,DELETED_DECKS_KEY,PROGRESS_KEY]
    .forEach(k=>{try{localStorage.removeItem(k)}catch{}})
}
function boosterCardRarity(total){
  if(total>60)return 'legendary'
  if(total>50)return 'ultra'
  if(total>40)return 'rare'
  if(total>=25)return 'uncommon'
  return 'common'
}
// Where the draw of a card falls: under `high` it breaks the 40-point cap,
// under `low` it is an uncommon card, above it a common one.
const BOOSTER_ROLL={high:0.007,mid:0.10,low:0.35}
function genBoosterCardTotal(){
  const roll=Math.random()
  // Breaks the normal 40-pt cap, <1% chance — lands as rare/ultra/legendary
  // depending on where in 41-64 it falls (see boosterCardRarity)
  if(roll<BOOSTER_ROLL.high)return rnd(41,64)
  if(roll<BOOSTER_ROLL.mid)return rnd(33,40)   // uncommon (33-40)
  if(roll<BOOSTER_ROLL.low)return rnd(25,32)   // uncommon (25-32)
  return rnd(8,24)                 // common
}
// What each card of a pack may be, in chances out of 100: worked out from the
// draw above, and shown where packs are bought (coins can be bought with
// money, so the chances of what they buy are said before the purchase).
function boosterOdds(){
  const span=64-41+1,pct=x=>Math.round(x*10000)/100
  const shares={rare:0,ultra:0,legendary:0}
  for(let total=41;total<=64;total++)shares[boosterCardRarity(total)]+=1
  return{
    common:pct(1-BOOSTER_ROLL.low),uncommon:pct(BOOSTER_ROLL.low-BOOSTER_ROLL.high),
    rare:pct(BOOSTER_ROLL.high*shares.rare/span),ultra:pct(BOOSTER_ROLL.high*shares.ultra/span),legendary:pct(BOOSTER_ROLL.high*shares.legendary/span),
    foil:pct(FOIL_CHANCE),
  }
}
// (a figure as it is written in French: 34,3)
const frNumber=x=>String(x).replace('.',',')
// A shiny card: any card that comes out of a pack or a chest may be one
// (FOIL_CHANCE each, so about one pack in five holds one). It is the same card
// on the board, with a band of light across its face (FoilSheen) that both
// sides of a match see, and it sells for FOIL_SELL_FACTOR times its rarity.
// Kept as `card.foil`, which a card without it simply does not have.
const FOIL_CHANCE=0.04,FOIL_SELL_FACTOR=3
const rollFoil=()=>(Math.random()<FOIL_CHANCE?{foil:true}:null)
function genBoosterCard(ownedSkins){
  const total=genBoosterCardTotal()
  const values=genValues(total)
  const rarity=boosterCardRarity(total)
  const imageUrl=pickCardImage(total,ownedSkins)
  return{id:`bc-${Date.now()}-${Math.random().toString(36).slice(2)}`,values,imageUrl,rarity,total,obtainedAt:Date.now(),...rollFoil()}
}
// A card of a rarity decided beforehand (a victory chest, the rare card of
// the seventh day of a streak), drawn in that rarity's range of points.
function genCardOfRarity(rarity,ownedSkins,prefix='ch'){
  const total=rnd(ALCHEMY_RARITY_MIN_TOTAL[rarity],ALCHEMY_RARITY_MAX_TOTAL[rarity])
  return{id:`${prefix}-${Date.now()}-${Math.random().toString(36).slice(2)}`,values:genValues(total),imageUrl:pickCardImage(total,ownedSkins),rarity,total,obtainedAt:Date.now(),...rollFoil()}
}
// `rare`: the pack holds a rare card at least. The weakest card drawn becomes
// one, unless the draw already gave a rare or better.
function openBoosterPack(ownedSkins,opts){
  const cards=Array.from({length:5},()=>genBoosterCard(ownedSkins))
  if(opts?.rare&&!cards.some(c=>c.total>40)){
    const weakest=cards.reduce((a,c)=>c.total<a.total?c:a)
    cards[cards.indexOf(weakest)]=genCardOfRarity('rare',ownedSkins,'bc')
  }
  return cards
}
const ALCHEMY_COST=30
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
// `bonus`: what a flask of transmutation adds (ALCHEMY_FLASK_BONUS), the
// total staying under ALCHEMY_FLASK_CAP.
function alchemySuccessChance(recipeKey,cards,bonus=0){
  const range=ALCHEMY_SUCCESS_RANGE[recipeKey];if(!range)return null
  const fuel=cards.filter(c=>c.rarity!==recipeKey)
  if(fuel.length===0)return null
  const avgRatio=fuel.reduce((sum,c)=>{
    const min=ALCHEMY_RARITY_MIN_TOTAL[c.rarity]??0,max=ALCHEMY_RARITY_MAX_TOTAL[c.rarity]??min
    return sum+Math.min(1,Math.max(0,max>min?(c.total-min)/(max-min):1))
  },0)/fuel.length
  const chance=range.min+(range.max-range.min)*avgRatio
  return bonus>0?Math.min(ALCHEMY_FLASK_CAP,chance+bonus):chance
}
// Improves one card by a small margin (+1 to +3 points) over the toughest
// ingredient — deliberately modest, so a big value jump stays rare rather
// than the norm. That alone keeps the result in the same rarity almost
// always, UNLESS the ingredient was already near the very top of its bracket
// (so even the small bump spills into the next tier — unavoidable, not
// gated). Otherwise, only a 1% roll bumps it into the next tier up, landing
// just inside that bracket rather than near the cap.
// One exception, the shiny card (the user's rule): when the card being
// improved, the one of the recipe's own rarity, is shiny, a fusion that
// succeeds gives a card of the next rarity for sure (alchemyRise, `risen`),
// which is no longer shiny: the shine is what pays for the certainty (the
// user first had it stay shiny, then chose this). The chance of success is
// the same, and a fusion that fails loses the shiny card like any other. A
// shiny card put in as a sacrifice changes nothing and is lost. Sold card by
// card it is a loss, so the economy is left as it was: a shiny uncommon, its
// two commons and the price of the fusion are 76 coins for a rare of 30, a
// shiny rare and its four sacrifices 154 for an ultra rare of 60. What it
// buys is the stronger card.
function alchemyRise(recipeKey){
  const next=ALCHEMY_RARITY_ORDER[ALCHEMY_RARITY_ORDER.indexOf(recipeKey)+1];if(!next)return null
  const min=ALCHEMY_RARITY_MIN_TOTAL[next]
  return{rarity:next,min,max:Math.min(64,min+4)}
}
function runAlchemy(recipeKey,cards,ownedSkins,bonus=0){
  const chance=alchemySuccessChance(recipeKey,cards,bonus)??ALCHEMY_SUCCESS_RANGE[recipeKey].min
  if(Math.random()>=chance)return{failed:true}
  const rise=cards.find(c=>c.rarity===recipeKey)?.foil?alchemyRise(recipeKey):null
  const maxTotal=Math.max(...cards.map(c=>c.total))
  const maxRarity=boosterCardRarity(maxTotal)
  let total=rise?rnd(rise.min,rise.max):maxTotal+rnd(1,3)
  let jackpot=false
  if(!rise&&boosterCardRarity(total)===maxRarity&&Math.random()<0.01){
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
  return{failed:false,jackpot,risen:!!rise,card:{id:`al-${Date.now()}-${Math.random().toString(36).slice(2)}`,values,imageUrl,rarity,total,obtainedAt:Date.now()}}
}
const BOOSTER_COIN_MIN=10, BOOSTER_COIN_MAX=25
const SELL_VALUE={common:5,uncommon:12,rare:30,ultra:60,legendary:100}
const sellValue=card=>(SELL_VALUE[card.rarity]||0)*(card.foil?FOIL_SELL_FACTOR:1)
const ONLINE_WIN_COIN_REWARD=20
// Lower than the online reward — an AI match can be replayed instantly with no
// real cost or wait, unlike finding an online opponent, so it stays a smaller trickle.
const AI_WIN_COIN_REWARD=8
// The two boosters that coins buy, besides the free one of the day: the plain
// one, the same pack as the daily one, and the rare one, which holds a rare
// card at least. Sized against what a day of play pays (about 50 coins for an
// occasional player, 110 for an assiduous one), against what a pack sells
// back for card by card (about 56 coins, 79 with the rare card) and against
// the rest of the shop: a pack is five cards drawn once, so it stands at the
// price of the things kept for good that cost least (a halo 120 to 200, an
// animation 150 to 250, most portraits 150 or 250), not under all of them as
// it did at 120 and 180. That is three days of an occasional player for the
// plain one (it was two and a half) and a day and a half of an assiduous one;
// at 300, the price it had first, nobody had a reason to buy one. The rare
// one costs less than a plain one and a flask of chance (potions.js, 70),
// which keeps the flask's use on the packs that are not paid for, and asks
// the same 60 coins as before for its guarantee.
const BOOSTER_PRICE=150,BOOSTER_RARE_PRICE=210

// ═══════════════════════════════════════════════════════════════════════════════
//  POWER DECK
// ═══════════════════════════════════════════════════════════════════════════════
// (the icons are characters with no emoji form: an arrow that has one, as the
// first two of the Amplification and the Rappel had, is drawn by a phone as a
// picture in a blue square)
// A small sign inside a button or a line (a check, a cross, an arrow, a bin):
// a painted picture too, `sg-<name>` in public/images/icons/. `size` is the
// size the line icon it replaced had: the picture is drawn a little larger,
// a painting needing more room than a line to be read.
const SIGN_SCALE=1.3
function Sign({name,size=16,className=''}){return <Emblem name={`sg-${name}`} size={Math.round(size*SIGN_SCALE)} className={`sign ${className}`}/>}
// The picture of an action card, of an element or of a step of a tutorial
// (public/images/icons/, see emblems.jsx), sized by the text around it: it
// stands where a character, or an emoji, used to be written.
// A sentence that names a button by its sign (the two arrows of the pivot) shows
// the painted sign in the place of the character. Such a sentence is translated
// here (`t`), since a picture in its middle would cut the run the page
// translation looks up.
const SIGN_IN_TEXT=/([\u21ba\u21bb])/
function Signed({text}){
  if(typeof text!=='string'||!SIGN_IN_TEXT.test(text))return text
  return <span data-i18n-skip="">{t(text).split(SIGN_IN_TEXT).map((p,i)=>p==='\u21ba'||p==='\u21bb'
    ?<img key={i} src={emblemSrc('sg-turn')} alt="" aria-hidden="true" draggable={false} className={`glyph-art sign-inline ${p==='\u21bb'?'sign-flip':''}`}/>:p)}</span>
}
function GlyphArt({name}){return <img src={emblemSrc(name)} alt="" aria-hidden="true" draggable={false} className="glyph-art"/>}
const POWER_INFO = {
  buff:   {name:'Amplification',desc:'+1 sur chaque valeur entamée d\'un régiment allié, sans dépasser sa valeur d\'origine', icon:<GlyphArt name="pw-buff"/>,border:'border-emerald-500',bg:'from-emerald-950 to-emerald-800',glow:'shadow-[0_0_10px_rgba(16,185,129,0.35)]'},
  recall: {name:'Rappel',       desc:'Retourner une carte alliée en main',                icon:<GlyphArt name="pw-recall"/>,border:'border-sky-500',    bg:'from-sky-950 to-sky-800',        glow:'shadow-[0_0_10px_rgba(14,165,233,0.35)]'},
  switch: {name:'Rotation',     desc:'Tourner un régiment allié ou ennemi vers l\'orientation de votre choix (demi-tour compris). Ne consomme pas de déplacement.', icon:<GlyphArt name="pw-switch"/>,border:'border-amber-400',  bg:'from-amber-950 to-amber-800',    glow:'shadow-[0_0_10px_rgba(245,158,11,0.35)]'},
  block:  {name:'Barrage',      desc:'Bloquer définitivement un emplacement vide',        icon:<GlyphArt name="pw-block"/>,border:'border-rose-500',   bg:'from-rose-950 to-rose-900',      glow:'shadow-[0_0_10px_rgba(239,68,68,0.35)]'},
  breach: {name:'Brèche',       desc:'Retirer un Barrage du plateau',                     icon:<GlyphArt name="pw-breach"/>,border:'border-orange-500', bg:'from-orange-950 to-orange-800',  glow:'shadow-[0_0_10px_rgba(249,115,22,0.35)]'},
  oath:   {name:'Serment',      desc:"Un de vos régiments ne peut plus être encerclé jusqu'à la fin de votre prochain tour", icon:<GlyphArt name="pw-oath"/>,border:'border-yellow-400', bg:'from-yellow-950 to-yellow-800', glow:'shadow-[0_0_10px_rgba(250,204,21,0.35)]'},
  relief: {name:'Relève',       desc:'Échanger un de vos régiments posés avec une carte de votre main', icon:<GlyphArt name="pw-relief"/>,border:'border-indigo-400', bg:'from-indigo-950 to-indigo-800', glow:'shadow-[0_0_10px_rgba(129,140,248,0.35)]'},
  push:   {name:'Déplacement',  desc:'Pousser une carte adverse vers une case adjacente vide', icon:<GlyphArt name="pw-push"/>,border:'border-fuchsia-500', bg:'from-fuchsia-950 to-fuchsia-800', glow:'shadow-[0_0_10px_rgba(217,70,239,0.35)]'},
}

// The action cards of a deck (deck.powers): POWER_HAND_SIZE of them, chosen in
// the Deck Builder (DeckPowers) among the five kinds, POWER_MAX of a kind at
// most. A deck that never chose, or whose choice is no longer allowed, plays
// the usual hand, which is also the hand of a random deck and of the Solo
// bot. The limits were set by self-play (the table is above DIFFICULTY in
// aiEngine.js): to be measured again before one changes.
const USUAL_POWERS=['block','block','switch','push']
const POWER_KINDS=['block','switch','push','buff','recall','breach','oath','relief']
const POWER_HAND_SIZE=4
// (one Déplacement at most: it is the card that decides. With two of them a
// hand scored up to 66 % against the usual one, and no hand without one
// reached 47 %)
// (Brèche, Serment and Relève came later, each measured against the usual
// hand like the others: the figures are with the table above DIFFICULTY)
const POWER_MAX={block:2,switch:2,push:1,buff:2,recall:2,breach:2,oath:2,relief:1}
const sortPowers=list=>[...list].sort((a,b)=>POWER_KINDS.indexOf(a)-POWER_KINDS.indexOf(b))
function validPowers(list){
  return Array.isArray(list)&&list.length===POWER_HAND_SIZE&&list.every(t=>POWER_KINDS.includes(t))
    &&POWER_KINDS.every(t=>list.filter(x=>x===t).length<=POWER_MAX[t])
}
function deckPowers(deck){return validPowers(deck?.powers)?sortPowers(deck.powers):[...USUAL_POWERS]}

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
  eau:  {label:'Eau',   icon:<GlyphArt name="el-eau"/>, color:'#38bdf8', ring:'ring-sky-400',    tint:'bg-sky-500/20'},
  feu:  {label:'Feu',   icon:<GlyphArt name="el-feu"/>, color:'#f97316', ring:'ring-orange-500', tint:'bg-orange-500/20'},
  terre:{label:'Terre', icon:<GlyphArt name="el-terre"/>, color:'#a16207', ring:'ring-amber-700',  tint:'bg-amber-800/20'},
  air:  {label:'Air',   icon:<GlyphArt name="el-air"/>, color:'#a3e635', ring:'ring-lime-400',   tint:'bg-lime-400/20'},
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
  // (an action card played, whichever it is, counts as the action a turn owes: turnEndBlocker)
  const removeCard = g => { const h=[...(g.powerCardHand[cp]||[])]; const i=h.indexOf(type); if(i>=0)h.splice(i,1); return {...g,powerCardHand:{...g.powerCardHand,[cp]:h},actionsLeft:{...g.actionsLeft,done:true}} }
  if(type==='buff'){const card=nb[r][c];const values=card&&card.owner===cp?buffedValues(card):null;if(!values)return game;nb[r][c]={...card,values};return removeCard({...game,board:nb})}
  // (a regiment back in the hand is no longer encircled: it leaves its mark behind)
  if(type==='recall'){const held=nb[r][c];if(!held||held.owner!==cp)return game;const{encircled,oath,...card}=held;nb[r][c]=null;return removeCard({...game,board:nb,players:{...game.players,[cp]:{...game.players[cp],hand:[...game.players[cp].hand,card]}}})}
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
// The hand of a campaign opponent (always seat 2): the regiments of its deck
// (deckTotals in campaign.js), drawn with the faces of its chapter, its own on
// the strongest one.
function campaignHand(stage){
  const totals=shuf(deckTotals(stage.deck.cards,stage.deck.points))
  const top=totals.indexOf(Math.max(...totals))
  const faces=chapterStages(stage.chapter).filter(s=>s.id!==stage.id).map(s=>s.portrait)
  return totals.map((total,i)=>{
    const values=genValues(total)
    return{id:`2-${i}-${Date.now()}-${Math.random().toString(36).slice(2)}`,owner:2,total,values,baseValues:{...values},
      imageUrl:`/images/card/${i===top?stage.portrait:faces[rnd(0,faces.length-1)]}`}
  })
}
// `stage`: a campaign opponent (campaign.js). Its level, style, deck and action
// cards replace what the other arguments would give Player 2.
// `opts.look`: what Player 1 wears (withLook). `opts.first`: the seat that
// opens the match, when it is not left to the toss.
// The toss: who plays first is drawn here, with the match (`first`, 1 or 2,
// which GameScreen shows as a coin being flipped: CoinToss). Self-play gave
// the seat that opens no edge (200 matches per opponent, six opponents of the
// campaign: the player wins 0 to 8 points more often when the opponent opens,
// inside the noise of the measure), so the ladder is not tied to it.
function newGame(p1Deck,p2Deck,ownedSkins,adventureMode,aiPersonality,aiLevel,stage,opts) {
  const p1Valid=isDeckValid(p1Deck),p2Valid=isDeckValid(p2Deck)
  const first=opts?.first===1||opts?.first===2?opts.first:rnd(1,2)
  // (`stage.hand`: the troop of a run of the Expedition, already cards of the board)
  const hand1=stage?.hand?withLook(stage.hand.map(c=>({...c})),opts?.look):p1Valid?deckToHandCards(p1Deck,1,opts?.look):withLook(genDeck(1,ownedSkins,p2Valid?adaptiveDeckCount(p2Deck):undefined),opts?.look)
  const hand2=stage?campaignHand(stage):p2Valid?deckToHandCards(p2Deck,2):genDeck(2,ownedSkins,p1Valid?adaptiveDeckCount(p1Deck):undefined)
  // Elements are assigned only for this match, on top of whatever deck was
  // chosen — the Deck Builder/collection cards themselves never carry one, so
  // this mode doesn't touch anything outside its own matches.
  return {
    board:Array(5).fill(null).map(()=>Array(5).fill(null)),
    players:{
      1:{hand:adventureMode?hand1.map(c=>({...c,element:randomElement()})):hand1},
      2:{hand:adventureMode?hand2.map(c=>({...c,element:randomElement()})):hand2},
    },
    currentPlayer:first, first, actionsLeft:{...FRESH_ACTIONS},
    winner:null, turn:1,
    // (a built deck brings its own action cards, deckPowers; `stage.mine`: the event of the week may change the player's own)
    powerCardHand:{1:stage?.mine?[...stage.mine]:p1Valid?deckPowers(p1Deck):[...USUAL_POWERS],2:stage?[...stage.powers]:p2Valid?deckPowers(p2Deck):[...USUAL_POWERS]}, blockedCells:[], boardTiles:genBoardTiles(),
    adventureMode:!!adventureMode,
    cellElements:adventureMode?Array(5).fill(null).map(()=>Array(5).fill(null)):null,
    elementCard:adventureMode?randomElement():null,
    // Only ever set on Player 2 when this match is the disguised AI fallback
    // from online matchmaking (see handleAIFallbackStart) — null means the
    // neutral style (see AGGRESSION in aiEngine.js).
    aiPersonality:stage?stage.style:(aiPersonality||null),
    // Difficulty the player chose for a Solo match (a key of AI_LEVELS, read by
    // the engine as DIFFICULTY[game.aiLevel]). null, as in the disguised
    // fallback above, is the engine at full strength.
    aiLevel:stage?stage.level:(aiLevel||null),
    // A campaign match: its stage, how many regiments the player started with
    // (some goals count the ones lost) and the reputation the opponent was
    // armed for (adaptStage). null in every other match.
    campaign:stage&&!stage.kind?{id:stage.id,mine:hand1.length,rep:stage.rep||0}:null,
    // A match of the challenges (extras.js: the event of the week, a floor of
    // the tower, the hard mode of the campaign; expedition.js: a fight of the
    // Expedition, kind 'run'): the same opponent-shaped
    // stage, with a `kind`. It has no stars and no reputation, so it is not a
    // campaign match to anything that reads `campaign`.
    challenge:stage?.kind?{kind:stage.kind,id:stage.id,floor:stage.floor||0}:null,
  }
}
// The seat that opened the match (a match saved before the toss existed: seat 1).
const firstSeat=game=>game?.first===2?2:1
// How many turns of its own a seat has started, the one in progress included:
// every other turn of the match, from the first or from the second.
const ownTurns=(game,seat)=>firstSeat(game)===seat?Math.ceil(game.turn/2):Math.floor(game.turn/2)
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
// A pivot does not count as the action a turn owes (turnEndBlocker), and it
// spends a move: one that would leave the player with nothing that counts to
// play, when something could still be played before it, is refused
// (pivotDodges), or turning regiments would be a way to pass.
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
// Encerclement. A regiment is ENCIRCLED when BOTH:
//   - its 4 orthogonal sides are all shut by the board edge, a Barrage, a corner
//     forest or an OPPOSING regiment. An empty on-board cell is not shut, and
//     neither is a side held by one of its own regiments: a single ally next to
//     it means no Encerclement at all; and
//   - at least ENCIRCLE_MIN_CONTACTS (1) of those sides is held by an opposing
//     regiment: one is enough, the rest of the trap can be the edge, Barrages
//     and forests. (It used to take 3, and allies used to shut a side.)
//     EXCEPT for an army that is shut in as a whole (armyShut): a player with
//     nothing left in hand, none of whose regiments has an open side. All of
//     them are then encircled, whatever shuts them: the edge, forests,
//     Barrages, opposing regiments or one another, with no opposing regiment
//     needed. The first case of it is a player's last card behind obstacles
//     (the rule began as that alone); the other is what is left of an army
//     packed together in a pocket, each regiment shielding the next from the
//     ordinary rule: it could be neither attacked (attacks go by the sides)
//     nor encircled, it could not move, and its owner passed every turn.
// Only orthogonal contacts count. Being encircled has two consequences:
//   - the regiment cannot be MOVED while it is (isEncircled, checked wherever a
//     move is played); it can still pivot and attack;
//   - it is removed without combat, but one turn late. At the end of a player's
//     turn the opponent's encircled regiments are only MARKED (card.encircled);
//     a marked regiment is removed at the end of ITS OWNER's next turn if it is
//     still encircled then, wherever it stands. That turn is the owner's chance
//     to destroy a regiment of the ring or push it away (Déplacement). With an
//     immediate removal, self-play had half of all losses come from a single
//     regiment and a Barrage next to a corner forest, from turn 2 on.
// encirclementAtTurnEnd lists both for the player ending their turn:
// `killed`, their own marked regiments that are still shut, and `marked`, the
// opponent's regiments shut on the board without those. applyEncirclement
// applies it (and clears the marks of the regiments that got away).
// Mirrored in aiEngine.js (afterEncirclement, shutAt), which models the mark as
// "a player's own shut regiments go at the end of their own turn".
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
// True when the regiment on (r,c) is shut in with nothing its owner can destroy
// or push away, which the messages on screen have to say: an army shut in as a
// whole (the exception above) without a single opposing regiment on its sides.
function isWalledIn(game,r,c){
  const owner=game.board[r]?.[c]?.owner
  if(!owner||!armyShut(game,owner))return false
  for(let ar=0;ar<5;ar++)for(let ac=0;ac<5;ac++){
    if(game.board[ar][ac]?.owner!==owner)continue
    if(SIDES.some(([dr,dc])=>{const n=game.board[ar+dr]?.[ac+dc];return n&&n.owner!==owner}))return false
  }
  return true
}
function encirclementAtTurnEnd(game){
  const active=game.currentPlayer
  const killed=[],marked=[]
  for(let r=0;r<5;r++)for(let c=0;c<5;c++){
    const card=game.board[r][c]
    if(card&&card.owner===active&&card.encircled&&isEncircled(game,r,c))killed.push({r,c,card})
  }
  // A regiment that goes may have been a wall of someone else's trap: the marks
  // are judged on the board without it.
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
function checkWin(game){
  const p1Empty=cardCount(game,1)===0, p2Empty=cardCount(game,2)===0
  // An attack that kills both the attacker and defender can empty both sides at once
  // (each had exactly one card left, and both died in the exchange) — a draw, not a win.
  if(p1Empty&&p2Empty)return 'draw'
  if(p1Empty)return 2
  if(p2Empty)return 1
  return null
}

// ── Ending a match without an elimination ─────────────────────────────────────
// Two ways, both decided on the points left on each side's regiments (hand +
// board: what combat has not worn away, a regiment destroyed being worth
// nothing), the larger total winning and equal totals being a draw
// (countLeader, settleByCards). It was the number of regiments, the points
// only deciding between equal numbers: the deck with more cards then won
// three counts in four by waiting, and wear counted for nothing.
// 1. By agreement. On their own turn a player may ask to stop the match there
//    (once per turn, and not before END_REQUEST_FROM_TURN: a request that is
//    refused starts the count below, which nobody may do before the armies
//    are out); it only ends if the opponent accepts.
//    game.endRequest = {by, turn, status:'pending'|'refused'|'cancelled'}; while
//    it is pending nothing else can be played (see the handlers in App).
// 2. The quiet rule: from turn QUIET_FROM_TURN on, QUIET_TURNS_LIMIT turns in
//    a row without an attack end the match, whoever asked or did not. Any
//    attack, by either side, starts the count again (game.quietSince, the turn
//    the current run without an attack began at, kept up to date by afterTurn).
//    It used to need a request refused first (game.endRefusedTurn, which an
//    app not yet updated still writes online and nothing reads any more): two
//    players who both waited could then wait for ever, and waiting is what the
//    best play is worth (the 'maitre' level). The user asked for it to run by
//    itself on 2026-12-30. The screen only says so during its last
//    QUIET_WARN turns. Not in a problem of the day nor in the training match.
// A turn here is one player's turn (game.turn), so 10 turns are 5 each.
const QUIET_TURNS_LIMIT=10
// The first turn a request to end may be made on: each side has then played
// six turns.
const END_REQUEST_FROM_TURN=13
// The first turn the quiet count may start on (the same: the armies are out),
// and the number of turns left from which the screen shows it.
const QUIET_FROM_TURN=END_REQUEST_FROM_TURN
const QUIET_WARN=6
function endRequestPending(game){return game?.endRequest?.status==='pending'?game.endRequest:null}
// Why the player on turn may not ask for the end now (null: they may).
function endRequestRefusal(game){
  if(game.winner)return ''
  if(game.turn<END_REQUEST_FROM_TURN)return `La fin ne peut être proposée qu'à partir du tour ${END_REQUEST_FROM_TURN}.`
  if(game.endRequest?.by===game.currentPlayer&&game.endRequest.turn===game.turn)return 'Une seule demande par tour.'
  return null
}
function canRequestEnd(game){return endRequestRefusal(game)===null}
// Who a count would go to if the match stopped now: the side with more points
// left on its regiments, hand and board (playerPts: what combat has not worn
// away yet). 1, 2, or 'draw' when they are equal. The engine has the same
// test (planTurn).
function countLeader(game){
  const p1=playerPts(game,1),p2=playerPts(game,2)
  return p1>p2?1:p2>p1?2:'draw'
}
// (settled.rule says what decided: 'pts' since the count is on the points; a
// match settled by an older version of the app has none and was decided on
// p1/p2, the numbers of regiments, pts1/pts2 only between equal numbers)
function settleByCards(game,why){
  return{...game,winner:countLeader(game),settled:{p1:cardCount(game,1),p2:cardCount(game,2),pts1:playerPts(game,1),pts2:playerPts(game,2),why,rule:'pts'},endRequest:null}
}
// Turns left (the current one included) before the quiet rule ends the match;
// null while it does not run yet (the first turns, a problem, the training).
function quietTurnsLeft(game){
  if(game.turn<QUIET_FROM_TURN||game.puzzle||game.tutorial)return null
  if(game.actionsLeft.attack<FRESH_ACTIONS.attack)return QUIET_TURNS_LIMIT // attacked this very turn
  return Math.max(0,QUIET_TURNS_LIMIT-(game.turn-Math.max(game.quietSince||1,QUIET_FROM_TURN)))
}
// Called at every change of turn, by the human handler and the AI loop alike:
// `prev` is the state the turn ended on, `next` the state after the flip.
function afterTurn(prev,next){
  const g=prev.actionsLeft.attack<FRESH_ACTIONS.attack?{...next,quietSince:next.turn}:next
  return quietTurnsLeft(g)===0?settleByCards(g,'quiet'):g
}
// The bot's side of an agreement (it is always player 2). It accepts an end it
// wins, and a draw once the match is twenty turns old; behind on the points it
// refuses and plays the ten turns out (the engine then goes and fights, see
// planTurn: it used to refuse and wait). Ahead, it asks for the end itself as
// soon as the board has been quiet for AI_ASK_QUIET turns, which leaves the
// player ten turns to come and fight instead of a wait nobody ends; level on
// the points, only after a full quiet count (never in the first twenty
// turns). Never within ten turns of its last request. In self-play with both
// sides following this, every match ends (about half of them on the count).
const AI_ASK_QUIET=6
function aiAcceptsEnd(game){const w=countLeader(game);return w===2||(w==='draw'&&game.turn>=2*QUIET_TURNS_LIMIT)}
function aiWantsToEnd(game){
  if(game.endRefusedTurn!=null||hasActedThisTurn(game.actionsLeft)||!canRequestEnd(game))return false
  if(game.endRequest?.by===2&&game.turn-game.endRequest.turn<QUIET_TURNS_LIMIT)return false
  const quiet=game.turn-(game.quietSince||1),w=countLeader(game)
  if(w===2)return quiet>=AI_ASK_QUIET
  return w==='draw'&&game.turn>=2*QUIET_TURNS_LIMIT&&quiet>=QUIET_TURNS_LIMIT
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
// also touches the defender by a side (orthogonally, never diagonally) AND
// shares a corner with the attacker, the defender's engaged side takes 2 billes
// instead of 1. Sharing a corner means standing on a side of the defender next
// to the attacker's: the regiment straight across the defender (attacker to its
// north, the other to its south) does NOT support. No stacking: one supporter
// is enough, a second changes nothing. Returns the supporting cells as [r,c]
// pairs; (ar,ac) is the attacker. Mirrored by hasSupport in aiEngine.js.
function attackSupporters(board,attackerOwner,ar,ac,dr,dc){
  const out=[]
  for(const[nr,nc]of[[dr-1,dc],[dr+1,dc],[dr,dc-1],[dr,dc+1]]){
    if(nr===ar&&nc===ac)continue              // the attacker itself
    if(nr===2*dr-ar&&nc===2*dc-ac)continue    // straight across the defender: no corner in common
    if(board[nr]?.[nc]?.owner===attackerOwner)out.push([nr,nc])
  }
  return out
}
function attackHasSupport(board,attackerOwner,ar,ac,dr,dc){return attackSupporters(board,attackerOwner,ar,ac,dr,dc).length>0}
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
  // A feat shouted across the board, the blow that ends the match, a level
  // gained or a chest opened, a rare card turning over.
  shout:'/sounds/shout.mp3', final:'/sounds/final.mp3', fanfare:'/sounds/fanfare.mp3', 'chime-high':'/sounds/rare.mp3',
  // The campaign (not decoded at boot: CampaignScreen asks for them when it opens)
  star:'/sounds/star.mp3', page:'/sounds/page.mp3', chapter:'/sounds/chapter.mp3', boss:'/sounds/boss.mp3', dragon:'/sounds/dragon.mp3',
  versus:'/sounds/versus.mp3',
  // The Expedition (decoded when its screen opens, RUN_SFX): an encounter
  // appearing, its good and bad endings, the merchant's bell, the camp at
  // night, the forge, the care of the troop, a trophy taken.
  'run-event':'/sounds/run-event.mp3', 'run-good':'/sounds/run-good.mp3', 'run-bad':'/sounds/run-bad.mp3', 'run-shop':'/sounds/run-shop.mp3',
  'run-camp':'/sounds/run-camp.mp3', 'run-anvil':'/sounds/run-anvil.mp3', 'run-heal':'/sounds/run-heal.mp3', 'run-relic':'/sounds/run-relic.mp3',
}
const RUN_SFX=['run-event','run-good','run-bad','run-shop','run-camp','run-anvil','run-heal','run-relic'].map(k=>'/sounds/'+k+'.mp3')
const CAMPAIGN_SFX=['star','page','chapter','boss','dragon','versus'].map(k=>SFX_FILES[k])
// What a file needs to sit with the others: its level, and the silence to skip
// at its start (seconds). Measured on the decoded files.
const SFX_TUNE={
  '/sounds/page.mp3':{gain:2.6,skip:0.07}, '/sounds/star.mp3':{gain:0.9}, '/sounds/chapter.mp3':{gain:0.8},
  '/sounds/boss.mp3':{gain:1.2}, '/sounds/dragon.mp3':{gain:0.7},
  '/sounds/versus.mp3':{gain:1.3}, '/sounds/shout.mp3':{gain:0.85}, '/sounds/final.mp3':{gain:1.0,skip:0.02},
  '/sounds/fanfare.mp3':{gain:1.2}, '/sounds/rare.mp3':{gain:0.7,skip:0.04},
  // (`max`: seconds after which a long file is faded out)
  '/sounds/run-event.mp3':{gain:1.3}, '/sounds/run-good.mp3':{gain:1.1}, '/sounds/run-bad.mp3':{gain:1.5}, '/sounds/run-shop.mp3':{gain:1.6,max:3.4},
  '/sounds/run-camp.mp3':{gain:4.5}, '/sounds/run-anvil.mp3':{gain:1.0,max:2.6}, '/sounds/run-heal.mp3':{gain:3.5},
}
const _sfxBufferCache={}
function preloadSfxBuffer(file){
  if(_sfxBufferCache[file])return _sfxBufferCache[file]
  const p=fetch(file).then(r=>r.arrayBuffer()).then(buf=>getCtx().decodeAudioData(buf)).catch(()=>null)
  _sfxBufferCache[file]=p
  return p
}
// The context is first created by the boot preload (decodeAudioData needs one),
// i.e. before any tap: browsers start such a context "suspended", and on
// iOS/Safari and some Android WebViews it stays that way until resume() is
// called from a user gesture. Nothing ever did (resumeAudioCtx only runs when
// the app comes back from the background), which left every sound effect
// silent until the app had been backgrounded once. Called on each play (free
// when already running) and on the very first touch/click/key.
// Never while backgrounded, though: that suspension is deliberate (see
// suspendAudioCtx) and an opponent's move arriving meanwhile must stay silent.
function wakeAudioCtx(){
  if(_ctx&&_ctx.state==='suspended'&&!document.hidden&&_appIsActive)_ctx.resume().catch(()=>{})
}
if(typeof window!=='undefined'){
  const unlock=()=>{
    wakeAudioCtx()
    if(_ctx&&_ctx.state==='running')['pointerdown','touchend','keydown'].forEach(ev=>window.removeEventListener(ev,unlock,true))
  }
  ;['pointerdown','touchend','keydown'].forEach(ev=>window.addEventListener(ev,unlock,true))
}
function playSfxBuffer(file,vol){
  preloadSfxBuffer(file).then(buffer=>{
    if(!buffer)return
    wakeAudioCtx()
    const c=getCtx(),src=c.createBufferSource(),g=c.createGain()
    src.buffer=buffer
    src.connect(g);g.connect(c.destination)
    const tune=SFX_TUNE[file]
    const level=vol*(tune?.gain??1)
    g.gain.value=level
    src.start(0,tune?.skip||0)
    if(tune?.max){
      const end=c.currentTime+tune.max
      g.gain.setValueAtTime(level,end-0.35);g.gain.linearRampToValueAtTime(0,end);src.stop(end+0.05)
    }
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
    wakeAudioCtx()
    const c=getCtx(),t=c.currentTime
    // `at`: seconds from now at which the note starts (a run of notes).
    const tone=(freq,wt,dur,vol=0.25,at=0)=>{const o=c.createOscillator(),g=c.createGain(),s=t+at;o.type=wt;o.connect(g);g.connect(c.destination);o.frequency.setValueAtTime(freq,s);g.gain.setValueAtTime(vol*_sfxVolume,s);g.gain.exponentialRampToValueAtTime(0.001,s+dur);o.start(s);o.stop(s+dur);return o}
    // A plain, neutral notification tone — a single clean note, no fanfare.
    if(type==='turn'){tone(523.25,'sine',0.3,0.24)}
    // An ordinary booster card turning over: a short rising chime (C-E-G). The
    // rare ones ('chime-high') have a file, like the other marked moments.
    else if(type==='chime'){[1046.5,1318.5,1568].forEach((f,i)=>tone(f,'sine',0.32,0.14,i*0.08))}
  }catch(e){}
}
// Tactile feedback goes alongside these cues: see haptic/boardHaptic in
// haptics.js, called next to snd() for the player's own actions, the AI's and
// the online opponent's alike.

// ═══════════════════════════════════════════════════════════════════════════════
//  MUSIC — procedural ambient loop (A natural minor, arpeggiated)
// ═══════════════════════════════════════════════════════════════════════════════
let _audio = null
let _gameTrack = null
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
const GAME_TRACKS = ['/musiques/music1.mp3', '/musiques/music2.mp3', '/musiques/music3.mp3', '/musiques/music4.mp3', '/musiques/music5.mp3', '/musiques/music6.mp3', '/musiques/music7.mp3',
  // three more battle tracks (their files are named menu8 to menu10, but they are played in matches, not on the menu)
  '/musiques/menu8.mp3', '/musiques/menu9.mp3', '/musiques/menu10.mp3']

// The one track that is always in the app (bundledTracks.js): what plays when
// the native app has not downloaded the track it wanted yet (musicStore.js).
const MENU_TRACK = '/musiques/menu.mp3'

// Random pick among the tracks this device can play (all of them on the web,
// the downloaded ones in the native app) that avoids repeating the one that
// just ended. null when none is there yet.
function _pickGameTrack(exclude) {
  const pool = GAME_TRACKS.filter(t => musicSrc(t))
  const choice = pool.length > 1 ? pool.filter(t => t !== exclude) : pool
  return choice.length ? choice[Math.floor(Math.random() * choice.length)] : null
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
  _gameTrack = _pickGameTrack(_gameTrack)
  _audio.src = musicSrc(_gameTrack || MENU_TRACK)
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
    _audio.src = musicSrc(outcome === 'victory' ? '/musiques/victory.mp3' : '/musiques/defeat.mp3') || MENU_TRACK
    _audio.loop = false
    _playWithRetry(_audio)
  } else if (isMenu) {
    _audio.src = MENU_TRACK
    _audio.loop = false
    // menu2.mp3 only kicks in after menu.mp3's own first playthrough finishes,
    // then loops on its own — menu.mp3 stays the track heard on every fresh
    // app open, menu2 the one that takes over for however long the player
    // lingers on the menu after that. Where menu2 is not there yet, menu.mp3
    // plays again and the question is asked again at its end.
    _audio.addEventListener('ended', () => {
      if (_audio && _currentMode === 'menu') {
        const next = musicSrc('/musiques/menu2.mp3')
        _audio.loop = !!next
        _audio.src = next || MENU_TRACK
        _playWithRetry(_audio)
      }
    })
    _playWithRetry(_audio)
  } else {
    _gameTrack = null
    _audio.addEventListener('ended', _playNextGameTrack)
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

// The floating card is an element of document.body, outside React: whatever
// starts one must be sure it goes. clearDragGhosts removes every one there is
// (they are marked data-drag-ghost), and is called before a new one is made,
// when a drag ends and when the match screen goes: one that was left behind
// (a second finger starting another drag, the card under the finger redrawn
// during the drag, the match ending meanwhile) used to stay over every screen
// until the game was closed.
function clearDragGhosts(){
  if(typeof document!=='undefined')document.querySelectorAll('[data-drag-ghost]').forEach(g=>g.remove())
}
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
  const centerMark=emblemSrc(TIER_THEME[card.owner][tier].sym),centerSize=tier==='strong'?38:tier==='medium'?28:14
  const playerOverlay=p1?'rgba(30,58,138,0.45)':'rgba(127,29,29,0.45)'

  const ghost=document.createElement('div')
  ghost.setAttribute('data-drag-ghost','')
  ghost.style.cssText=`position:fixed;top:-9999px;left:0;pointer-events:none;width:170px;height:170px;border:3px solid ${bdr};border-radius:18px;background:linear-gradient(135deg,${bg1},${bg2});display:grid;grid-template-columns:repeat(3,1fr);grid-template-rows:repeat(3,1fr);padding:5px;box-sizing:border-box;font-family:system-ui,sans-serif;box-shadow:0 12px 40px rgba(0,0,0,0.85),0 0 24px ${bdr}55;pointer-events:none;overflow:hidden;`

  // Background image layer — a parallax skin (see PARALLAX_SKINS) has no real
  // file at card.imageUrl itself, just its two composited layers, so a plain
  // <img src=card.imageUrl> here 404s and the ghost shows no artwork at all.
  if(card.imageUrl){
    const file=card.imageUrl.split('/').pop()
    const layers=PARALLAX_SKINS[file]
    const srcs=layers&&!layers.flat?[`/images/card/${layers.bg}`,`/images/card/${layers.fg}`]:[cardImageSrc(card.imageUrl)]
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
    }else if(!card.imageUrl){
      const mark=document.createElement('img')
      mark.src=centerMark
      mark.style.cssText=`width:${centerSize}px;height:${centerSize}px;object-fit:contain;`
      cell.appendChild(mark)
    }
    ghost.appendChild(cell)
  }
  document.body.appendChild(ghost)
  return ghost
}

// ═══════════════════════════════════════════════════════════════════════════════
//  AI (Player 2)
// ═══════════════════════════════════════════════════════════════════════════════
// What the bot plays is decided in src/aiEngine.js (computeAIAction, imported at
// the top): it searches its whole turn, then the opponent's best answer to it,
// on its own compact copy of the position. What stays here is the part that
// touches the real game state: applying the action it returns
// (applyAIActionDirect) and choosing the sound that goes with it.

// Distinct AI play styles — only ever assigned to the disguised online-matchmaking
// fallback (see handleAIFallbackStart in App), never to the explicit "Solo vs IA"
// menu entry, which always plays the neutral style. The key is what
// game.aiPersonality carries; what each style changes (how much the bot values
// its own regiments against the enemy's) lives with the evaluation it tunes:
// AGGRESSION in aiEngine.js, which must know every key listed here.
const AI_PERSONALITIES=[
  {key:'agressif',    label:'Agressif'},
  {key:'defensif',     label:'Défensif'},
  {key:'equilibre',    label:'Équilibré'},
  {key:'opportuniste', label:'Opportuniste'},
]
// Difficulty of the "Solo vs IA" bot, chosen on the deck-selection screen and
// remembered on this device. The key is what game.aiLevel carries; what a level
// changes in the bot's play is DIFFICULTY in aiEngine.js ('expert' is the
// engine at full strength, like a match with no level). `reward` is the coin
// prize for a win, so that the easy level is not the best way to farm coins;
// AI_WIN_COIN_REWARD stays the prize of a match with no level (the disguised
// online fallback). 'expert' came with the stronger engine: 'difficile', which
// was the full search until then, is now a handicap worth what the full search
// was worth before, so the opponents of the campaign that carry it are as hard
// as they were. 'maitre' came the same way with the search that holds back
// (hold, in aiEngine.js): expert stayed what it was, and the level over it
// keeps its regiments in hand and in its camp, so a match against it is often
// decided on the count.
const AI_LEVELS=[
  {key:'facile',   label:'Facile',   color:'#34d399', reward:5,  desc:'Ne voit pas venir vos attaques. Idéal pour apprendre.'},
  {key:'normal',   label:'Normal',   color:'#fbbf24', reward:8,  desc:'Prépare ses coups, mais anticipe mal vos réponses.'},
  {key:'difficile',label:'Difficile',color:'#f87171', reward:10, desc:'Prépare ses coups et voit venir une partie de vos réponses.'},
  {key:'expert',   label:'Expert',   color:'#c084fc', reward:14, desc:'Calcule tout son tour et votre meilleure riposte.'},
  {key:'maitre',   label:'Maître',   color:'#7dd3fc', reward:18, desc:'Garde ses cartes en main, tient son camp et vous laisse venir.'},
]
// The levels a win counts against for the quest "Battre l'IA en Normal ou plus".
const HARD_LEVELS=['normal','difficile','expert','maitre']
const AI_LEVEL_KEY='tacticalcards_ai_level'
const aiLevelInfo=key=>AI_LEVELS.find(l=>l.key===key)||null
function loadAiLevel(){try{const v=localStorage.getItem(AI_LEVEL_KEY);return aiLevelInfo(v)?v:'normal'}catch{return'normal'}}
function saveAiLevel(v){try{localStorage.setItem(AI_LEVEL_KEY,v)}catch{}}
// Plausible-looking online handles, standing in for the AI's identity so the
// disguised fallback match reads as a real opponent rather than "L'IA" — see
// handleAIFallbackStart/GameScreen's hand label and GameOverScreen's nameFor.
const AI_FAKE_NAMES=['ShadowWolf','Lyra42','NovaStrike','KaelDrift','VexRunner','MiraFlame','ThornBlade','ZephyrX','AshenKnight','RyuStorm','TaliaFrost','OrinVault','KairoDusk','SableFox','JettFalcon','Quill09']

function analyzeAttack(game,ar,ac,dr,dc){
  const[ak,dk]=getContactKeys(ar,ac,dr,dc)
  const atk=game.board[ar][ac],def=game.board[dr][dc]
  // Mirror doAttack's soutien rule: a supported attack drives the defender's
  // engaged side down by 2, so a face at 1 dies too (1-2<0), not just a 0.
  const dHit=attackHasSupport(game.board,atk.owner,ar,ac,dr,dc)?2:1
  const aDies=ak.some(k=>atk.values[k]===0)
  const dDies=dk.some(k=>def.values[k]<dHit)
  // The Soutien made the kill: without it this attack would only have worn the
  // defender down (a feat of its own, see the 'support' shout in actionAnim).
  const bySupport=dDies&&dHit>1&&!dk.some(k=>def.values[k]<1)
  return{aDies,dDies,ak,dk,atk,def,dHit,bySupport}
}

function applyAIActionDirect(g,action){
  if(!g||!action)return null
  const cp=g.currentPlayer,al=g.actionsLeft
  switch(action.type){
    case 'endTurn':{
      // Encirclement resolves against the acting player's finished board before
      // the turn flips: their own marked regiments that are still shut go, the
      // opponent's shut ones are marked (see applyEncirclement).
      const encircled=applyEncirclement(g)
      return{...encircled,board:clearMoveFlags(encircled.board,cp),currentPlayer:1,actionsLeft:{...FRESH_ACTIONS},turn:g.turn+1,...(g.adventureMode?{elementCard:randomElement()}:{})}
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
      if(isEncircled(g,fr,fc))return null // an encircled regiment cannot be moved
      if(g.adventureMode&&!elementAllows(g,tr,tc,card.element))return null
      const nb=g.board.map(row=>[...row]);nb[tr][tc]={...card,movedThisTurn:true};nb[fr][fc]=null
      return{...g,board:nb,actionsLeft:{...al,moves:al.moves-1,done:true}}
    }
    default:return null
  }
}
// One legal action that counts as what a turn owes (turnEndBlocker) for the
// player on turn, or null when there is none. Each candidate is tried through
// applyAIActionDirect, so the checks are those of a played action. Moves come
// first (the common case answers at once), an attack last (it may cost the
// regiment): the AI loop plays what this returns if a plan ever comes back
// without an action that counts.
const BOARD_CELLS=[];for(let r=0;r<5;r++)for(let c=0;c<5;c++)BOARD_CELLS.push([r,c])
const cellsAround=(r,c)=>BOARD_CELLS.filter(([y,x])=>Math.abs(y-r)<=1&&Math.abs(x-c)<=1&&(y!==r||x!==c))
const legalAction=(game,a)=>{const n=applyAIActionDirect(game,a);return n&&n!==game?a:null}
// One finder per kind of action that counts; each returns a legal action or null.
function countedMove(game,r,c){
  const k=game.board[r][c]
  if(game.actionsLeft.moves<=0||!k||k.owner!==game.currentPlayer||k.movedThisTurn)return null
  let a;for(const[tr,tc]of cellsAround(r,c))if((a=legalAction(game,{type:'move',fr:r,fc:c,tr,tc})))return a
  return null
}
function countedPlacement(game){
  const cp=game.currentPlayer
  if(game.actionsLeft.placement<=0)return null
  const hand=game.players[cp].hand||[]
  let a;for(let i=0;i<hand.length;i++)for(const[r,c]of BOARD_CELLS)if(inZone(r,cp)&&(a=legalAction(game,{type:'place',cardIdx:i,r,c})))return a
  return null
}
function countedCard(game){
  const cp=game.currentPlayer,powers=game.powerCardHand?.[cp]||[]
  let a
  if(powers.includes('block'))for(const[r,c]of BOARD_CELLS)if(!isCellBlocked(game,r,c)&&(a=legalAction(game,{type:'power',powerType:'block',r,c})))return a
  if(powers.includes('push'))for(const[r,c]of BOARD_CELLS){
    const k=game.board[r][c];if(!k||k.owner===cp)continue
    for(const[tr,tc]of cellsAround(r,c))if((a=legalAction(game,{type:'power',powerType:'push',r,c,tr,tc})))return a
  }
  for(const t of['switch','buff','recall','oath'])if(powers.includes(t))for(const[r,c]of BOARD_CELLS)if(game.board[r][c]&&(a=legalAction(game,{type:'power',powerType:t,r,c})))return a
  if(powers.includes('breach'))for(const[r,c]of game.blockedCells||[])if((a=legalAction(game,{type:'power',powerType:'breach',r,c})))return a
  if(powers.includes('relief'))for(const[r,c]of BOARD_CELLS)if(game.board[r][c]?.owner===cp)for(let i=0;i<(game.players[cp].hand||[]).length;i++)if((a=legalAction(game,{type:'power',powerType:'relief',r,c,tr:i})))return a
  return null
}
function countedAttack(game){
  const cp=game.currentPlayer
  if(game.actionsLeft.attack<=0)return null
  let a;for(const[r,c]of BOARD_CELLS){
    const k=game.board[r][c];if(!k||k.owner!==cp)continue
    for(const[dr,dc]of[[r-1,c],[r+1,c],[r,c-1],[r,c+1]])if(game.board[dr]?.[dc]&&(a=legalAction(game,{type:'attack',ar:r,ac:c,dr,dc})))return a
  }
  return null
}
function anyCountedAction(game){
  let a;for(const[r,c]of BOARD_CELLS)if((a=countedMove(game,r,c)))return a
  return countedPlacement(game)||countedCard(game)||countedAttack(game)
}
// The same question by kind, for what the screen tells the player (turnDebt):
// the regiments that can still move, and whether a placement, an action card
// or an attack is possible.
function countedOptions(game){
  return{movers:BOARD_CELLS.filter(([r,c])=>countedMove(game,r,c)),place:!!countedPlacement(game),card:!!countedCard(game),attack:!!countedAttack(game)}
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

// ═══════════════════════════════════════════════════════════════════════════════
//  BOARD ANIMATION DESCRIPTORS
// ═══════════════════════════════════════════════════════════════════════════════
// The one place that decides how a board action LOOKS, for the human path
// (handleAction & co in App), the AI loop and, through game.lastActionAnim, the
// online opponent's screen. `game` is the state BEFORE the action; `action`
// uses the AI's action shape (see computeAIAction), which the human handlers
// build on the fly. Returns {cells,violent}, or null when nothing is to be shown.
// A cell is {r,c,ghost,anim,dur} plus, depending on the animation:
//   from:{r,c}  cell the card slid in from (anim-move)
//   dir:[dr,dc] attacker-to-defender direction, in board coordinates (lunge/hit)
//   rot         angle in degrees the card's faces start from (anim-rotate)
//   dmg         wear taken on the engaged side, shown as a floating "-1"/"-2"
//   tag         a word rising from the cell ("Soutien", "Encerclé !")
// Everything stays in BOARD coordinates and plain JSON here (these objects are
// written to RTDB as-is, which rejects `undefined`): turning them into pixels
// for the viewer's own seat rotation and cell size is GameScreen's job.
// `ghost` is the card to draw for a cell the board has already emptied.
//
// An Encerclement is the one long sequence (the jaws close on the regiment, it
// is crushed, implodes, then the blast): ENCIRCLE_MS in all, the explosion
// landing at ENCIRCLE_BLAST_MS. The keyframes in index.css (card-encircled and
// the .encircle-* layers) are written against these two numbers, and so is
// everything that has to wait for it: the explosion sound and the haptic
// rhythm (playEncirclement, EVENTS.encircle in haptics.js), the game-over
// screen and the bot's next action.
// That sequence is the REMOVAL, at the end of the victim's own turn. The turn
// before, when the ring closes and the regiment is only marked, a short one
// plays instead (TRAP_MS: the ring leans in, a red ring snaps shut on the card,
// .anim-trapped / .anim-ring-close); what stays on the board afterwards is the
// TrapMark that Cell draws on any encircled regiment.
const ENCIRCLE_MS=1600,ENCIRCLE_BLAST_MS=950,TRAP_MS=900
// A placement played with an animation of the shop (card.pfx, EFFECTS in
// potions.js): the .px-* layers and the card-place-* keyframes of index.css
// are written against it. It is kept close to the plain one (680ms), under the
// pace of the bot (850ms an action).
const PLACE_FX_MS=840
const fxHas=(fx,anim)=>!!fx&&(Array.isArray(fx.cells)?fx.cells:Object.values(fx.cells||{})).some(c=>c?.anim===anim)
const isEncirclement=fx=>fxHas(fx,'anim-encircled')
const isTrap=fx=>fxHas(fx,'anim-trapped')
// The blow that ends a match is played slowed down: the kill of an attack
// that leaves a side with no card stretches to FINAL_BLOW_MS (the .board-final
// rules of index.css are written against it), the board leans in under a dark
// veil, and the game-over screen waits for it. finalBlow marks the descriptor
// (`final`, which travels to the opponent like the rest of it); an
// Encerclement that ends a match keeps its own sequence, long enough as it is.
const FINAL_BLOW_MS=1700
function finalBlow(fx){
  if(!fx||!fx.cells.some(c=>c.anim==='anim-destroy'))return fx
  return{...fx,final:true,cells:fx.cells.map(c=>c.anim==='anim-destroy'?{...c,dur:FINAL_BLOW_MS}:c)}
}
// How long after an action's animation starts the game-over screen may come.
const gameOverDelay=(fx,plain=650)=>isEncirclement(fx)?ENCIRCLE_MS+150:fx?.final?FINAL_BLOW_MS:plain
// A feat announced across the board (the `.shout` banner of GameScreen, which
// works them out from the descriptor of each action): how long it stays.
const SHOUT_MS=1300
// The regiments a descriptor removes, whatever removed them.
const fxDead=fx=>(fx?(Array.isArray(fx.cells)?fx.cells:Object.values(fx.cells||{})):[]).filter(c=>c?.ghost&&(c.anim==='anim-destroy'||c.anim==='anim-encircled'))
// Sound and vibration of an Encerclement: the ring slamming shut now, the
// explosion when the animation gets there. `me` as in boardHaptic.
function playEncirclement(fx,soundOn,me){
  snd('power',soundOn)
  boardHaptic('destroy',fx,me)
  setTimeout(()=>snd('destroy',soundOn),ENCIRCLE_BLAST_MS)
}
// What an end of turn sounds and feels like, from its descriptor (null when it
// shows nothing): the removal sequence, or the ring closing on a regiment.
// Returns how long the board is busy with it, 0 when there is nothing.
function playTurnEndFx(fx,soundOn,me){
  if(isEncirclement(fx)){playEncirclement(fx,soundOn,me);return ENCIRCLE_MS}
  if(isTrap(fx)){snd('power',soundOn);boardHaptic('power',fx,me);return TRAP_MS}
  return 0
}
function actionAnim(game,action){
  const at=(r,c,anim,dur,extra)=>({r,c,ghost:null,anim,dur,...extra})
  const dying=(r,c,card,extra)=>({r,c,ghost:card,anim:'anim-destroy',dur:780,...extra})
  // The halo of the regiment that destroys another (card.tint, potions.js)
  // colours the destruction, and the animation it wears (card.kfx) replaces
  // the plain one: `tint` and `kfx` on the cell of the one that goes.
  const lit=card=>({...(card?.tint&&tintColor(card.tint)?{tint:card.tint}:{}),...(effectOf(card?.kfx,'kill')?{kfx:card.kfx}:{})})
  const calm=cells=>({cells,violent:false})
  // `owner`'s regiments orthogonally next to (r,c)
  const allies=(r,c,owner)=>[[r-1,c],[r+1,c],[r,c-1],[r,c+1]].filter(([nr,nc])=>game.board[nr]?.[nc]?.owner===owner)
  switch(action?.type){
    // (the regiment still in hand: `cardIdx`; the animation it wears, card.pfx)
    case 'place':{
      const sold=effectOf(game.players?.[game.currentPlayer]?.hand?.[action.cardIdx]?.pfx,'place')
      return calm([at(action.r,action.c,'anim-place',sold?PLACE_FX_MS:680,sold?{pfx:sold.id}:{})])
    }
    case 'move':return calm([at(action.tr,action.tc,'anim-move',340,{from:{r:action.fr,c:action.fc}})])
    case 'attack':{
      const{ar,ac,dr,dc}=action
      const{aDies,dDies,atk,def,dHit,bySupport}=analyzeAttack(game,ar,ac,dr,dc)
      const dir=[dr-ar,dc-ac]
      // Soutien: the regiments that make this a 2-bille hit answer the attack
      // with a pulse of their own, so the "-2" has a visible cause.
      const backers=dHit>1?attackSupporters(game.board,atk.owner,ar,ac,dr,dc):[]
      return{violent:aDies||dDies,...(bySupport?{shout:'support'}:{}),cells:[
        dDies?dying(dr,dc,def,{dmg:dHit,...lit(atk)}):at(dr,dc,'anim-hit',500,{dir,dmg:dHit}),
        aDies?dying(ar,ac,atk,{dmg:1,...lit(def)}):at(ar,ac,'anim-lunge',500,{dir,dmg:1}),
        ...backers.map(([r,c])=>at(r,c,'anim-support',700,{tag:'Soutien'})),
      ]}
    }
    // A clockwise quarter-turn ends upright having started a quarter-turn back.
    case 'pivot':return calm([at(action.r,action.c,'anim-rotate',520,{rot:action.dir==='ccw'?90:-90})])
    case 'power':{
      const{powerType,r,c,tr,tc}=action
      if(powerType==='push')return calm([at(tr,tc,'anim-move',340,{from:{r,c}})])
      if(powerType==='switch'){
        const steps=tr==null?1:tr // clockwise quarter-turns; 3 reads better as one turn the other way
        return calm([at(r,c,'anim-rotate',520,{rot:steps===3?90:-90*steps})])
      }
      if(powerType==='recall'){
        const card=game.board[r]?.[c]
        return card?calm([{r,c,ghost:card,anim:'anim-recall',dur:440}]):null
      }
      if(powerType==='block')return calm([at(r,c,'anim-block',450)])
      if(powerType==='relief')return calm([at(r,c,'anim-place',680)])
      return calm([at(r,c,'anim-power',560)])
    }
    case 'element':{
      const cells=[]
      for(let i=0;i<5;i++)cells.push(at(action.axis==='row'?action.index:i,action.axis==='row'?i:action.index,'anim-power',560))
      return calm(cells)
    }
    case 'endTurn':{
      const{killed,marked}=encirclementAtTurnEnd(game)
      if(!killed.length&&!marked.length)return null
      const me=game.currentPlayer,foe=me===1?2:1
      // The regiments around each one lean into it (once each: `dir` points at
      // the first regiment it shuts in).
      const ring=new Map()
      const lean=(list,owner,anim,dur)=>{
        for(const{r,c}of list)for(const[nr,nc]of allies(r,c,owner)){
          const key=`${nr},${nc}`
          if(!ring.has(key))ring.set(key,at(nr,nc,anim,dur,{dir:[r-nr,c-nc]}))
        }
      }
      // The acting player's own regiments, marked a turn ago and still shut:
      // each is crushed, then blown apart (anim-encircled, see ENCIRCLE_MS), by
      // the opposing regiments around it, which lean in until the blast...
      lean(killed,foe,'anim-ring-strike',ENCIRCLE_BLAST_MS+320)
      // ...and the opponent's regiments this turn leaves shut: the ring closes
      // on them (TRAP_MS), they go a turn from now unless it is broken.
      lean(marked,me,'anim-ring-close',TRAP_MS)
      // (a cell plays one animation: a regiment both leaning in and shut itself shows the latter)
      for(const{r,c}of marked)ring.delete(`${r},${c}`)
      return{violent:killed.length>0,cells:[
        // (an Encerclement takes the halo of the first regiment of the ring that wears one)
        ...killed.map(({r,c,card})=>({r,c,ghost:card,anim:'anim-encircled',dur:ENCIRCLE_MS,tag:'Éliminé !',
          ...lit(allies(r,c,foe).map(([nr,nc])=>game.board[nr][nc]).find(n=>n.tint))})),
        ...marked.map(({r,c})=>at(r,c,'anim-trapped',TRAP_MS,{tag:'Encerclé !'})),
        ...ring.values(),
      ]}
    }
    default:return null
  }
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
  if(!layers||(layers.flat&&!zoom))return <img src={cardImageSrc(imageUrl)} alt="" className={className}/>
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
  1:{weak:{border:'border-blue-700/70',bg:'from-blue-950 to-slate-900',glow:'',sym:'mk-stud-1'},medium:{border:'border-blue-500',bg:'from-blue-900 to-blue-800',glow:'',sym:'mk-gem-1'},strong:{border:'border-cyan-300',bg:'from-blue-700 to-cyan-900',glow:'shadow-[0_0_14px_rgba(34,211,238,0.45)]',sym:'mk-star-1'}},
  2:{weak:{border:'border-red-800/70',bg:'from-red-950 to-slate-900',glow:'',sym:'mk-stud-2'},medium:{border:'border-red-500',bg:'from-red-900 to-red-800',glow:'',sym:'mk-gem-2'},strong:{border:'border-orange-300',bg:'from-red-700 to-orange-900',glow:'shadow-[0_0_14px_rgba(251,146,60,0.45)]',sym:'mk-star-2'}},
}
function CardFace({card,small=false,compact=false,zoom=false,draggable=false,onDragStart,onTouchStart,onClick,animClass='',isTarget=false,flip=false,tilt,interacting}){
  const tier=cardTier(card),theme=TIER_THEME[card.owner][tier]
  // `flip` is purely a display transform for GameScreen's "you're always at the
  // bottom" seat rotation — it never touches card.values itself (combat still
  // works off the real board coordinates), it just relabels which value renders
  // in which grid slot so a 180°-rotated card still reads correctly face-up.
  const dispValues=flip?invertValues180(card.values):card.values
  const dispBase=flip?invertValues180(card.baseValues||card.values):card.baseValues
  // (a zoomed card that wears a halo is a little smaller: its frame must fit the screen)
  const sz=zoom
    ?(card.tint?'w-[76vw] h-[76vw] max-w-[372px] max-h-[372px]':'w-[88vw] h-[88vw] max-w-[420px] max-h-[420px]')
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
  // A pivot/Rotation only permutes the face values, the portrait stays upright:
  // so it is the value grid alone that spins into its new orientation (the
  // card itself just swells), instead of the whole card tilting sideways.
  const turning=animClass==='anim-rotate'
  if(turning)animClass='anim-turn'
  // The halo its owner wears (potions.js), in place of the seat's glow (the
  // border stays the seat's): an aura that flows under the card (.card-halo,
  // three textures) and a line of light around its edge, with a glint that
  // runs along it and a few small pieces (.halo-rim).
  const halo=card.tint?tintColor(card.tint):null
  const beat=useHaloBeat()
  return(
    <div draggable={draggable} onDragStart={draggable?onDragStart:undefined} onTouchStart={onTouchStart} onClick={onClick}
      style={elementOutline} title={card.element?ELEMENT_INFO[card.element].label:undefined}
      className={`${sz} border-2 ${theme.border} ${halo?'':hasImg?playerGlow:theme.glow} rounded-xl bg-gradient-to-br ${hasImg?'':theme.bg} relative select-none transition-all duration-200
        ${draggable?`cursor-grab active:cursor-grabbing active:scale-95 hover:scale-125 hover:z-20 hover:brightness-110 hover:-translate-y-1 ${hoverGlow}`:''}
        ${onClick&&!draggable?'cursor-zoom-in':''}
        ${isTarget?'target-pulse ring-2 ring-yellow-400 ring-offset-1 ring-offset-slate-900 cursor-pointer brightness-110':''}
        ${animClass}`}>
      {/* The halo is the one thing drawn outside the card, so the clip is on the
          face and not on the card itself. Its aura goes under the face, its
          line of light (below) over it. */}
      {halo&&<span className={`card-halo ${zoom?'card-halo-zoom':''}`} style={{'--tint':halo}} data-card-tint={card.tint} data-halo={card.tint} aria-hidden="true"><i/><i/><i/></span>}
      <div className="card-face-clip">
      {hasImg&&<CardImageLayer imageUrl={card.imageUrl} zoom={zoom} layer={isParallax?'bg':'both'} className="absolute inset-0 w-full h-full object-cover" tilt={tilt} interacting={interacting}/>}
      {hasImg&&<div className={`absolute inset-0 bg-gradient-to-t ${card.owner===1?'from-blue-900/50':'from-red-900/50'} to-transparent`}/>}
      {card.foil&&<FoilSheen zoom={zoom} tilt={tilt} interacting={interacting}/>}
      {!hasImg&&tier==='strong'&&<div className={`absolute inset-0 opacity-10 ${card.owner===1?'bg-cyan-300':'bg-orange-300'}`}/>}
      {!hasImg&&<div className={`absolute inset-0 bg-gradient-to-br ${theme.bg}`}/>}
      <div className={`absolute inset-0 grid grid-cols-3 grid-rows-3 ${fs} p-0.5 ${isParallax&&!(zoom&&interacting&&tilt)?'parallax-num-idle':''} ${turning?'anim-rotate':''}`}
        style={isParallax&&zoom&&interacting&&tilt?{transform:`translate(${tilt.ry*PARALLAX_BG_PX_PER_DEG}px,${-tilt.rx*PARALLAX_BG_PX_PER_DEG}px)`,transition:'transform 0.08s linear'}:undefined}>
        {GRID_KEYS.map((row,ri)=>row.map((key,ci)=>(
          <div key={`${ri}-${ci}`} className="flex items-center justify-center leading-none">
            {key?<span
              style={{textShadow:'0 0 6px #000,0 0 3px #000,0 1px 0 #000,0 -1px 0 #000'}}
              className={`font-black ${dispValues[key]<(dispBase?.[key]??dispValues[key])?'text-red-300':'text-white'}`}>
              {dispValues[key]}
            </span>
            :!hasImg&&<img src={emblemSrc(theme.sym)} alt="" aria-hidden="true" draggable={false} className={`card-mark card-mark-${tier}`}/>}
          </div>
        )))}
      </div>
      {isParallax&&<CardImageLayer imageUrl={card.imageUrl} zoom={zoom} layer="fg" className="absolute inset-0 w-full h-full object-cover pointer-events-none" tilt={tilt} interacting={interacting}/>}
      <div className={`absolute bottom-0.5 right-1 ${zoom?'text-sm bottom-2 right-3':'text-[9px]'} font-bold opacity-50 ${card.owner===1?'text-blue-200':'text-red-200'}`}>{card.total}</div>
      </div>
      {halo&&<span className={`halo-rim ${zoom?'halo-rim-zoom':''}`} style={{'--beat':beat}} data-halo={card.tint} data-halo-rim="" aria-hidden="true"><b><i/></b><em/><em/><em/></span>}
    </div>
  )
}
// The light a halo throws on the regiments next to it breathes once every
// HALO_TURN_MS (.halo-cast in index.css). Every one of them, and the glint of
// every halo, is started as if it had been running since the same instant: a
// negative delay taken from the clock, kept for the life of the component.
const HALO_TURN_MS=3200
const useHaloBeat=()=>useState(()=>`${-(Date.now()%HALO_TURN_MS)}ms`)[0]
// The halos whose light falls on the regiment of a cell: those of the
// regiments on its four sides, whoever they belong to. `side` is the side of
// the screen the light comes from (the board is drawn turned round for seat 2).
const CAST_SIDES=[[-1,0,'top','bottom'],[1,0,'bottom','top'],[0,-1,'left','right'],[0,1,'right','left']]
function haloCasts(board,r,c,flip){
  const out=[]
  for(const[dr,dc,side,flipped]of CAST_SIDES){
    const id=board[r+dr]?.[c+dc]?.tint
    if(id&&tintColor(id))out.push({side:flip?flipped:side,id})
  }
  return out
}

// ═══════════════════════════════════════════════════════════════════════════════
//  BOARD CELL
// ═══════════════════════════════════════════════════════════════════════════════
// Fixed (non-random-per-render) spread of the burning fragments a destroyed
// card throws out: direction, spin and size per shard, as CSS variables read by
// .kill-shard in index.css.
const KILL_SHARDS=Array.from({length:8},(_,i)=>{
  const a=(i/8)*Math.PI*2+0.4,d=44+(i%3)*14,size=8+(i%3)*4
  return{'--sx':`${Math.round(Math.cos(a)*d)}px`,'--sy':`${Math.round(Math.sin(a)*d)}px`,'--sr':`${(i%2?-1:1)*(160+i*35)}deg`,width:size,height:size,animationDelay:`${0.14+(i%4)*0.02}s`}
})
// What a kill by a regiment that wears a halo throws out, in place of the
// burning fragments: pieces of the halo's own matter (.halo-bit in index.css,
// which gives each halo its picture and its way of flying: splinters of ice and
// crystals go up and fall, embers rise, leaves flutter down, gold glints).
// Spread once: throw to the side, height of the throw, where it ends, spin, size.
// The ember and frost halos strike with more than pieces (.halo-strike): their
// own aura flares over the regiment struck, with tongues of flame (HALO_LICKS:
// place, height and delay of each) or a breath of cold.
const HALO_BITS=Array.from({length:7},(_,i)=>{
  const side=i%2?1:-1,size=14+(i%3)*4
  return{'--sx':`${side*(14+(i%4)*11)}px`,'--sy':`${-(26+(i%3)*12)}px`,'--fall':`${8+(i%3)*8}px`,'--sr':`${side*(120+i*35)}deg`,width:size,height:size,animationDelay:`${(0.14+(i%4)*0.02).toFixed(2)}s`}
})
// The pieces of the animations sold in the shop (EFFECTS in potions.js), spread
// once like the fragments above. Each is a painted sprite (the .fxs-* classes of
// index.css, public/images/fx/): the sparks of the lightning, the frost
// crystals and the splinters of ice, the flakes of ash and the embers (where
// each one leaves the card, as the fire's edge passes it: the lowest first),
// the glints the vortex swallows and the ones that
// rise in the shaft of light; then the stones, the sparks of the portal and
// the glints of two ways of coming into play.
const HALO_LICKS=[[20,0.86,0.12],[50,1.08,0.17],[80,0.92,0.14]].map(([x,h,delay])=>({left:`${x}%`,'--h':h,animationDelay:`${delay}s`}))
const KX_ARCS=Array.from({length:5},(_,i)=>({'--a':`${i*72+20}deg`,'--d':`${34+(i%3)*9}px`,animationDelay:`${(0.14+(i%3)*0.09).toFixed(2)}s`}))
const KX_RIME=[[27,30,36,0.1],[72,26,44,0.16],[34,73,40,0.2],[71,69,34,0.13]].map(([x,y,size,delay])=>({left:`${x}%`,top:`${y}%`,width:size,height:size,animationDelay:`${delay}s`}))
const KX_ICE=Array.from({length:8},(_,i)=>{
  const a=(i/8)*Math.PI*2+0.3,d=30+(i%3)*10,size=12+(i%3)*4
  return{'--sx':`${Math.round(Math.cos(a)*d)}px`,'--sy':`${-(14+(i%3)*12)}px`,'--sr':`${(i%2?-1:1)*(120+i*30)}deg`,width:size,height:size}
})
const KX_ASH=Array.from({length:10},(_,i)=>{
  const px=10+((i*37)%80),py=14+((i*53)%74),size=13+(i%3)*4
  return{'--px':`${px}%`,'--py':`${py}%`,'--dx':`${((i*29)%40)-20}px`,'--up':`${30+(i%4)*11}px`,'--sr':`${(i%2?-1:1)*(70+i*18)}deg`,width:size,height:size,animationDelay:`${(0.12+(1-py/100)*0.34).toFixed(2)}s`}
})
const KX_MOTES=Array.from({length:6},(_,i)=>{
  const a=(i/6)*Math.PI*2+0.2,d=50+(i%2)*14,size=10+(i%2)*4
  return{'--sx':`${Math.round(Math.cos(a)*d)}px`,'--sy':`${Math.round(Math.sin(a)*d)}px`,width:size,height:size,animationDelay:`${(0.1+(i%4)*0.06).toFixed(2)}s`}
})
const KX_RAYS=Array.from({length:5},(_,i)=>{
  const size=10+(i%3)*3
  return{left:`${6+i*19}%`,width:size,height:size,animationDelay:`${(0.12+(i%3)*0.09).toFixed(2)}s`}
})
// (the second set: the stones of the rockfall, the drops a wave throws, the
// crows and their feathers, the roses and petals of the brambles)
const KX_FALL=[[18,30,0.1],[62,38,0.16],[40,26,0.24],[82,24,0.2],[30,22,0.3],[70,20,0.34]].map(([x,size,delay],i)=>({left:`${x}%`,width:size,height:size,'--sr':`${(i%2?-1:1)*(40+i*22)}deg`,animationDelay:`${delay}s`}))
const KX_DROPS=Array.from({length:7},(_,i)=>{
  const size=9+(i%3)*4
  return{'--sx':`${10+(i%4)*14}px`,'--sy':`${-(20+(i%3)*13)}px`,width:size*0.62,height:size,animationDelay:`${(0.3+(i%4)*0.03).toFixed(2)}s`}
})
const KX_CROWS=[[26,56,0.06,-52],[52,66,0.16,-34],[40,48,0.28,-66]].map(([y,size,delay,up])=>({top:`${y}%`,width:size,height:size,'--up':`${up}px`,animationDelay:`${delay}s`}))
const KX_FEATHERS=[[22,30,16,0.26,-1],[70,42,20,0.34,1],[46,20,14,0.42,1],[84,56,16,0.48,-1]].map(([x,y,size,delay,side])=>({left:`${x}%`,top:`${y}%`,width:size*0.8,height:size,'--dir':side,animationDelay:`${delay}s`}))
const PX_ROSES=[[6,8,22,0.36],[94,20,18,0.44],[12,92,18,0.5],[90,90,22,0.4]].map(([x,y,size,delay])=>({left:`${x}%`,top:`${y}%`,width:size,height:size,animationDelay:`${delay}s`}))
const PX_PETALS=[[24,10,12,0.42,1],[76,24,10,0.5,-1],[52,4,11,0.56,1]].map(([x,y,size,delay,side])=>({left:`${x}%`,top:`${y}%`,width:size,height:size,'--dir':side,animationDelay:`${delay}s`}))
const PX_CROWS=[[14,58,0.3,-58],[50,48,0.38,-40]].map(([y,size,delay,up])=>({top:`${y}%`,width:size,height:size,'--up':`${up}px`,animationDelay:`${delay}s`}))
const PX_ROCKS=Array.from({length:7},(_,i)=>{
  const side=i%2?1:-1,size=10+(i%3)*3
  return{'--sx':`${side*(26+(i%4)*10)}px`,'--sy':`${-(18+(i%3)*10)}px`,'--sr':`${side*(140+i*30)}deg`,width:size,height:size,animationDelay:`${(0.29+(i%3)*0.02).toFixed(2)}s`}
})
const PX_SPARKS=[[30,42,0.14],[125,46,0.3],[215,40,0.22],[300,44,0.44]].map(([a,d,delay])=>({'--a':`${a}deg`,'--d':`${d}px`,animationDelay:`${delay}s`}))
const PX_MOTES=Array.from({length:5},(_,i)=>{
  const size=9+(i%3)*2
  return{left:`${10+i*18}%`,width:size,height:size,animationDelay:`${(0.06+(i%3)*0.12).toFixed(2)}s`}
})
const PX_LAND=[[10,86,16,0.5],[50,97,20,0.53],[90,86,16,0.51]].map(([x,y,size,delay])=>({left:`${x}%`,top:`${y}%`,width:size,height:size,animationDelay:`${delay}s`}))
// The layers of a destruction sold in the shop (the .kx-* rules of index.css,
// which also give the card itself another way to go: the cell carries
// data-kfx). --tint, set by KillFx, is the halo of the regiment that struck,
// else the animation's own colour: it lights the blow from under (.kx-glow).
function KillLayers({id}){
  if(id==='foudre')return(
    <>
      <span className="kx kx-glow"/>
      <span className="kx kx-bolt fxs fxs-bolt"/>
      <span className="kx kx-strike fxs fxs-arc"/>
      {KX_ARCS.map((a,i)=><span key={i} className="kx kx-arc fxs fxs-arc" style={a}/>)}
      <span className="kx kx-puff fxs fxs-smoke"/>
    </>
  )
  if(id==='gel')return(
    <>
      <span className="kx kx-frost"/>
      {KX_RIME.map((a,i)=><span key={i} className="kx kx-rime fxs fxs-flake" style={a}/>)}
      <span className="kx kx-star fxs fxs-flake"/>
      {KX_ICE.map((a,i)=><span key={i} className="kx kx-ice fxs fxs-shard" style={a}/>)}
    </>
  )
  if(id==='cendres')return(
    <span className="kx-box">
      <span className="kx kx-char"><i className="kx"/></span>
      <span className="kx kx-burn"/>
      {KX_ASH.map((a,i)=><span key={i} className={`kx kx-ash fxs ${i%3===0?'fxs-spark':i%2?'fxs-ash1':'fxs-ash2'}`} style={a}/>)}
      <span className="kx kx-wisp fxs fxs-wisp"/>
    </span>
  )
  if(id==='neant')return(
    <>
      <span className="kx kx-void fxs fxs-vortex"/>
      {KX_MOTES.map((a,i)=><span key={i} className="kx kx-mote fxs fxs-glint" style={a}/>)}
      <span className="kx kx-pop fxs fxs-glint"/>
    </>
  )
  if(id==='jugement')return(
    <>
      <span className="kx kx-glow"/>
      <span className="kx kx-pillar fxs fxs-ray"/>
      <span className="kx kx-dust kx-dust-l fxs fxs-dust"/>
      <span className="kx kx-dust kx-dust-r fxs fxs-dust"/>
      {KX_RAYS.map((a,i)=><span key={i} className="kx kx-ray fxs fxs-glint" style={a}/>)}
    </>
  )
  if(id==='eboulement')return(
    <>
      <span className="kx kx-crack fxs fxs-crack"/>
      {KX_FALL.map((a,i)=><span key={i} className={`kx kx-fall fxs ${i%2?'fxs-rock2':'fxs-rock1'}`} style={a}/>)}
      <span className="kx kx-dust kx-dust-late kx-dust-l fxs fxs-dust"/>
      <span className="kx kx-dust kx-dust-late kx-dust-r fxs fxs-dust"/>
    </>
  )
  if(id==='vague')return(
    <>
      <span className="kx kx-glow"/>
      <span className="kx kx-wave fxs fxs-wave"/>
      <span className="kx kx-splash fxs fxs-splash"/>
      {KX_DROPS.map((a,i)=><span key={i} className="kx kx-drop fxs fxs-drop" style={a}/>)}
    </>
  )
  if(id==='corbeaux')return(
    <>
      <span className="kx kx-glow"/>
      {KX_CROWS.map((a,i)=><span key={i} className="kx kx-crow" style={a}><i className="fxs fxs-crow1"/><i className="fxs fxs-crow2"/></span>)}
      {KX_FEATHERS.map((a,i)=><span key={i} className="kx kx-feather fxs fxs-feather" style={a}/>)}
    </>
  )
  return null
}
// How a regiment comes into play with an animation of the shop (`fx`: an entry
// of EFFECTS of the `place` kind), in place of the plain ring: the .px-* rules
// of index.css, all of them inside PLACE_FX_MS. `tint`: the regiment's halo.
function PlaceFx({fx,tint}){
  return(
    <div className="place-fx" style={{'--tint':tint||fx.color}} data-place-fx={fx.id} aria-hidden="true">
      {fx.id==='fracas'&&(
        <>
          <span className="px px-crack fxs fxs-crack"/>
          <span className="px px-dust px-dust-l fxs fxs-dust"/>
          <span className="px px-dust px-dust-r fxs fxs-dust"/>
          {PX_ROCKS.map((a,i)=><span key={i} className={`px px-rock fxs ${i%2?'fxs-rock2':'fxs-rock1'}`} style={a}/>)}
        </>
      )}
      {fx.id==='portail'&&(
        <>
          <span className="px px-portal fxs fxs-vortex"/>
          {PX_SPARKS.map((a,i)=><span key={i} className="px px-spark fxs fxs-arc" style={a}/>)}
        </>
      )}
      {fx.id==='aurore'&&(
        <>
          <span className="px px-beam fxs fxs-ray"/>
          {PX_MOTES.map((a,i)=><span key={i} className="px px-mote fxs fxs-glint" style={a}/>)}
          {PX_LAND.map((a,i)=><span key={i} className="px px-land fxs fxs-glint" style={a}/>)}
        </>
      )}
      {fx.id==='eclair'&&(
        <>
          <span className="px px-flash"/>
          <span className="px px-bolt fxs fxs-bolt"/>
          {PX_SPARKS.map((a,i)=><span key={i} className="px px-spark px-spark-late fxs fxs-arc" style={a}/>)}
        </>
      )}
      {fx.id==='floraison'&&(
        <>
          <span className="px px-vine fxs fxs-vine"/>
          {PX_ROSES.map((a,i)=><span key={i} className="px px-rose fxs fxs-rose" style={a}/>)}
          {PX_PETALS.map((a,i)=><span key={i} className="px px-petal fxs fxs-petal" style={a}/>)}
        </>
      )}
      {fx.id==='envol'&&(
        <>
          {PX_CROWS.map((a,i)=><span key={i} className="px px-crow" style={a}><i className="fxs fxs-crow1"/><i className="fxs fxs-crow2"/></span>)}
          {KX_FEATHERS.slice(0,3).map((a,i)=><span key={i} className="px px-feather fxs fxs-feather" style={a}/>)}
        </>
      )}
    </div>
  )
}
// What a kill throws out, over the card's own .anim-destroy: the blast and the
// burning fragments. `halo`: the halo worn by the regiment that struck (an id
// of TINTS); the blast then takes its colour and the fragments are pieces of
// its matter. `kind`: the animation that regiment wears (card.kfx, an id of
// EFFECTS), which replaces all of it.
// (also played by the shop, on the sample of a halo or of an animation)
function KillFx({halo,kind}){
  const tint=tintColor(halo)
  const sold=effectOf(kind,'kill')
  if(sold)return(
    <div className="kill-fx" style={{'--tint':tint||sold.color}} data-kill-fx={sold.id} data-kill-tint={tint||undefined} aria-hidden="true">
      <KillLayers id={sold.id}/>
    </div>
  )
  return(
    <div className={`kill-fx ${tint?'kill-fx-tinted':''}`} style={tint?{'--tint':tint}:undefined} data-kill-tint={tint||undefined} data-halo={tint?halo:undefined} aria-hidden="true">
      <div className="absolute inset-0 anim-kill-flash"/>
      {!tint&&KILL_SHARDS.map((s,i)=><span key={i} className="kill-shard" style={s}/>)}
      {tint&&(halo==='braise'||halo==='givre')&&(
        <span className="halo-strike">
          <i className="halo-surge"/><i className="halo-surge halo-surge-2"/>
          {halo==='braise'?HALO_LICKS.map((s,i)=><i key={i} className={`halo-lick ${i%2?'halo-lick-b':''}`} style={s}/>):<i className="halo-frost"/>}
        </span>
      )}
      {tint&&HALO_BITS.map((s,i)=><span key={i} className="halo-bit" style={s}/>)}
    </div>
  )
}
// Same idea for the blast of an Encerclement: more fragments, thrown about
// twice as far, in two sizes (.encircle-shard).
const ENCIRCLE_SHARDS=Array.from({length:14},(_,i)=>{
  const a=(i/14)*Math.PI*2+0.2,d=70+(i%4)*24,size=7+(i%3)*5
  return{'--sx':`${Math.round(Math.cos(a)*d)}px`,'--sy':`${Math.round(Math.sin(a)*d)}px`,'--sr':`${(i%2?-1:1)*(240+i*40)}deg`,width:size,height:size,animationDelay:`${0.95+(i%5)*0.015}s`}
})
// Fracture lines of the crushed card, from its centre to its edges (drawn on
// by .encircle-cracks while the jaws squeeze).
const ENCIRCLE_CRACKS=['M50 50 L38 33 L42 18 L30 2','M50 50 L66 40 L74 22 L96 10','M50 50 L70 62 L86 60 L98 78','M50 50 L44 70 L56 84 L48 99','M50 50 L30 56 L18 50 L2 62','M50 50 L58 30 L52 14']
// Everything an Encerclement plays on the cell of the regiment it removes, on
// top of the card's own .anim-encircled: four jaws closing in from its four
// shut sides, cracks spreading while they squeeze, then at ENCIRCLE_BLAST_MS
// the blast, a column of light, two shock waves and the fragments. All of it
// is symmetrical, so the flipped view needs no correction. `tint`: the colour
// of a halo worn in the ring, which the jaws and the blast then take.
function EncircleFx({tint}){
  return(
    <div className={`encircle-fx ${tint?'encircle-fx-tinted':''}`} style={tint?{'--tint':tint}:undefined} data-kill-tint={tint||undefined} aria-hidden="true">
      {['top','bottom','left','right'].map(side=><span key={side} className={`encircle-jaw encircle-jaw-${side}`}/>)}
      <svg className="encircle-cracks" viewBox="0 0 100 100" preserveAspectRatio="none">
        {ENCIRCLE_CRACKS.map((d,i)=><path key={i} d={d} pathLength="1" style={{animationDelay:`${(0.36+i*0.055).toFixed(3)}s`}}/>)}
      </svg>
      <span className="encircle-pillar"/>
      <span className="encircle-blast"/>
      <span className="encircle-wave"/>
      <span className="encircle-wave encircle-wave-2"/>
      {ENCIRCLE_SHARDS.map((s,i)=><span key={i} className="encircle-shard" style={s}/>)}
    </div>
  )
}
// `fx` is the animation currently playing on this cell, if any ({cls,style,dmg,id},
// built by GameScreen from a lastAnim descriptor); `ghost` is the same thing
// plus the `card` to draw for a cell the board itself has already emptied.
function Cell({r,c,card,currentPlayer,actionsLeft,myPlayer,onDragStart,onDrop,onCellClick,onZoom,onCardTap,highlight,mustMove=false,fx,ghost,violent,refused,targeting,pushSource,game,onBoardTouchStart,compact=false,flip=false,guide=null}){
  const[over,setOver]=useState(false)
  const playing=ghost||fx
  const animKey=fx?.cls||''
  const corner=isCorner(r,c),dynBlocked=isDynBlock(game,r,c),blocked=corner||dynBlocked
  const isPushSource=targeting==='push'&&pushSource&&pushSource.r===r&&pushSource.c===c
  const validTarget=targeting?isValidPowerTarget(game,targeting,currentPlayer,r,c,pushSource):false
  const cellElement=game.cellElements?.[r]?.[c]
  const elementInfo=cellElement?ELEMENT_INFO[cellElement]:null
  const elementOutline=elementInfo&&!blocked?{outline:`3px solid ${elementInfo.color}`,outlineOffset:'-3px'}:undefined
  let bg=blocked?'bg-slate-900/70':(elementInfo?elementInfo.tint:' bg-transparent')
  if(!blocked){
    if(isPushSource)bg='ring-2 ring-fuchsia-400 shadow-[0_0_16px_rgba(217,70,239,0.55)]'
    else if(highlight)bg='ring-2 ring-amber-400 shadow-[0_0_16px_rgba(245,158,11,0.6)]'
    else if(targeting){if(!validTarget)bg='opacity-40';if(validTarget&&!over)bg='ring-1 ring-yellow-500/50';if(validTarget&&over)bg='bg-yellow-400/20 ring-2 ring-yellow-400 shadow-[0_0_16px_rgba(234,179,8,0.55)]'}
    else if(over)bg='bg-yellow-400/15 ring-1 ring-yellow-400/40'
  }
  // (a Barrage that a Brèche can open)
  else if(dynBlocked&&targeting==='breach'&&validTarget)bg='bg-slate-900/70 ring-2 ring-yellow-400 shadow-[0_0_16px_rgba(234,179,8,0.55)]'
  // In online play, only the locally-assigned player may drag a card, and only during their own turn
  const isMyTurn=myPlayer==null||myPlayer===currentPlayer
  const canDrag=!targeting&&isMyTurn&&card&&card.owner===currentPlayer&&(actionsLeft.moves>0||actionsLeft.attack>0)
  const borderColor=blocked?'border-slate-700/30':P1_ROWS.includes(r)?'border-blue-500/70':P2_ROWS.includes(r)?'border-red-500/70':'border-slate-300/50'
  const cellSz=compact?'w-[68px] h-[68px]':'w-[90px] h-[90px]'
  // A cell normally clips its card; while something is playing on it the card
  // has to leave its own square (sliding in from the next cell, lunging into
  // the enemy, dropping in from above), so the clip comes off and the cell is
  // raised above its neighbours, the attacker highest.
  // (a halo is a light around the card: it is not clipped either)
  // (a destruction bought in the shop is drawn over the attacker too: its bolt
  // or its shaft of light comes from above, where the attacker may stand)
  const soldKill=violent&&ghost?.cls!=='anim-encircled'&&!!effectOf(playing?.kfx,'kill')
  const clip=playing||violent?`overflow-visible ${soldKill?'z-30':animKey==='anim-lunge'||ghost?.cls==='anim-encircled'?'z-20':'z-10'}`:card?.tint?'overflow-visible':'overflow-hidden'
  // The regiment an Encerclement is removing: its own layers replace the kill's.
  const boxed=ghost?.cls==='anim-encircled'
  // The halos of a destruction: the one of the regiment that strikes colours
  // the blast, the one of the regiment that goes breaks away from it.
  const killTint=tintColor(playing?.tint),lostTint=violent?tintColor(ghost?.card?.tint):null
  // The animations of the shop worn by the regiment that strikes, or by the
  // one that comes into play: their own layers, and (through data-kfx /
  // data-pfx on the cell) another way for the card itself to go or to arrive.
  const killFx=violent&&!boxed?effectOf(playing?.kfx,'kill'):null
  const placeFx=animKey==='anim-place'?effectOf(fx?.pfx,'place'):null
  // A regiment wears a red ring for as long as it is encircled (it cannot
  // move); `doomed` is the turn it has left: marked, and its owner is playing.
  const trapped=!!card&&!ghost&&isEncircled(game,r,c)
  const doomed=trapped&&!!card.encircled&&card.owner===currentPlayer
  // The light of the halos next to this regiment falls on it.
  const beat=useHaloBeat()
  const casts=!blocked&&card&&!ghost?haloCasts(game.board,r,c,flip):null
  return(
    <div data-cell={`${r},${c}`} data-kfx={killFx?.id} data-pfx={placeFx?.id} title={elementInfo?elementInfo.label:undefined}
      style={playing?.style?{...elementOutline,...playing.style}:elementOutline}
      className={`${cellSz} rounded-xl border-2 ${borderColor} ${bg} flex items-center justify-center relative transition-all duration-100 ${clip} ${targeting&&validTarget?'cursor-pointer':''} ${boxed?'':violent?'anim-kill-shake':refused?'anim-refuse':''}`}
      onDragOver={!blocked&&!targeting?e=>{e.preventDefault();setOver(true)}:undefined}
      onDragLeave={!blocked&&!targeting?()=>setOver(false):undefined}
      onDrop={!blocked&&!targeting?e=>{e.preventDefault();setOver(false);onDrop(e,r,c)}:undefined}
      onMouseEnter={targeting&&validTarget?()=>setOver(true):undefined}
      onMouseLeave={targeting&&validTarget?()=>setOver(false):undefined}
      onClick={targeting&&validTarget?()=>onCellClick(r,c):undefined}>
      {corner&&<img src={emblemSrc('thicket')} alt="" aria-hidden="true" draggable={false} className="cell-art cell-thicket"/>}
      {dynBlocked&&<img src={emblemSrc('barricade')} alt="" draggable={false} title="Bloqué" className={`cell-art cell-barricade ${animKey==='anim-block'?'anim-block-in':''}`}/>}
      {!blocked&&animKey==='anim-place'&&(placeFx?<PlaceFx key={fx.id} fx={placeFx} tint={tintColor(card?.tint)}/>:<div key={fx.id} className="place-ring"/>)}
      {!blocked&&ghost&&<CardFace card={ghost.card} small compact={compact} animClass={ghost.cls} flip={flip}/>}
      {!blocked&&!ghost&&card&&<CardFace card={card} small compact={compact} draggable={canDrag} onDragStart={e=>onDragStart(e,'board',r,c)} onTouchStart={canDrag?e=>onBoardTouchStart(e,'board',r,c):undefined} onClick={!targeting?e=>{e.stopPropagation();onCardTap?onCardTap(r,c):onZoom(card)}:undefined} animClass={animKey} isTarget={targeting&&validTarget&&!!card} flip={flip}/>}
      {casts&&casts.map(k=><span key={k.side} className={`halo-cast halo-cast-${k.side}`} style={{'--beat':beat}} data-halo={k.id} data-halo-cast={k.side} aria-hidden="true"/>)}
      {trapped&&<div className={`trap-mark ${doomed?'trap-mark-doomed':''}`} data-trap={doomed?'doomed':'held'}><span style={CINZEL}>Encerclé</span></div>}
      {card?.oath>0&&!ghost&&<img src={emblemSrc('pw-oath')} alt="" title="Serment" draggable={false} className="oath-mark" data-oath={card.oath}/>}
      {mustMove&&card&&!ghost&&!targeting&&<div className="move-mark" data-must-move=""/>}
      {guide&&!blocked&&<div className={`guide-mark guide-mark-${guide}`} data-guide-mark={guide}/>}
      {boxed&&<EncircleFx key={ghost.id} tint={killTint}/>}
      {violent&&!boxed&&<KillFx halo={playing?.tint} kind={killFx?.id}/>}
      {lostTint&&<span className={`halo-release ${boxed?'halo-release-late':''}`} style={{'--tint':lostTint}} data-halo={ghost.card.tint} data-halo-release=""/>}
      {playing?.dmg>0&&<span key={playing.id} className={`dmg-pop ${playing.dmg>1?'dmg-pop-heavy':''}`}>−{playing.dmg}</span>}
      {playing?.tag&&<span key={`t${playing.id}`} className={boxed?'fx-tag fx-tag-doom':'fx-tag'}>{playing.tag}</span>}
      {refused>0&&<div key={refused} className="cell-refused"/>}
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
    <div onClick={onClick} style={{height:h}} data-power-card={type}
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
    :targeting==='breach'?'Choisissez un Barrage…':targeting==='oath'||targeting==='relief'?'Choisissez un de vos régiments…':'Cible…'
  return(
    <div className={`flex items-center justify-center ${gap} bg-black/40 border border-amber-900/40 rounded-xl ${pad} ${compact?'min-h-[40px]':'min-h-[52px]'}`}>
      {isTargetingHere?(
        <div className={`flex items-center ${gap}`}>
          <PowerCardDisplay type={targeting} isActive compact/>
          <div className="flex flex-col items-start gap-0.5">
            <span className="text-amber-300 text-[10px] font-bold animate-pulse leading-tight" style={CINZEL}>{POWER_INFO[targeting].icon} {targetingLabel}</span>
            <MedBtn onClick={onCancelTargeting} color="#a89484" icon={<Sign name="cross" size={10}/>} className="!px-1.5 !py-0.5 !text-[10px]">Annuler</MedBtn>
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
            <MedBtn onClick={onCancel} color="#a89484" icon={<Sign name="cross" size={10}/>} className="!px-1.5 !py-0.5 !text-[10px]">Annuler</MedBtn>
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
function LoadingScreen({onDone,images=ALL_MATCH_IMAGES,audio=[],sfx=[],title='Préparation du combat…',minDelayMs=700}){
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
        <div className="loading-spin" aria-hidden="true"><Emblem name="duel" size={68}/></div>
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
//  TUTORIALS
// ═══════════════════════════════════════════════════════════════════════════════
// The training match (tutorial.js): a match written in advance, played on the
// real board. GameScreen draws it when it is given a `guide`, the step being
// played with `n`, `total`, `allows(action)`, `onNext`, `onSkip`:
// - GuidePanel takes the place of the opponent's hand: the master-at-arms,
//   what the step says and, for a step that is only read, the button that
//   goes on;
// - the cells of the action asked for are framed (Cell, .guide-mark), as are
//   the card to place, the action card to play and the "Fin du tour" button;
// - GuidePointer is a gloved hand that shows the gesture: it slides from the
//   card to its cell for a drag, it taps for a touch. Where it goes is read
//   off the page (guidePoint gives the selectors), in the coordinates of the
//   scaled .game-inner it is drawn in.
// Nothing else is accepted meanwhile: the handlers of App refuse it, and the
// board answers with GUIDE_HINT.
function GuidePanel({guide}){
  return(
    <div className="guide-panel wood-btn" data-guide-step={guide.n} data-guide-kind={guide.kind}>
      <span className="guide-face"><img src={`/images/card/${TUTOR.portrait}`} alt=""/></span>
      <div className="guide-body">
        <b className="guide-title" style={CINZEL}>{guide.title}</b>
        <p key={guide.n} className="guide-text"><Signed text={guide.text}/></p>
        <div className="guide-foot">
          {guide.kind==='read'&&<MedBtn onClick={guide.onNext} color="#7cb87c" className="!px-3 !py-1 !text-xs" data-guide-next="">{guide.button||'Continuer'}</MedBtn>}
          {guide.kind==='do'&&<span className="guide-turn">À vous de jouer</span>}
          {guide.kind==='opp'&&<span className="guide-turn guide-turn-opp">Le Maître d'armes joue<span className="thinking-dots" aria-hidden="true"><i/><i/><i/></span></span>}
          {guide.kind==='end'&&<span className="guide-turn">Victoire</span>}
          {guide.kind!=='end'&&<button type="button" className="guide-skip" onClick={guide.onSkip} data-guide-skip="">Passer le tutoriel</button>}
        </div>
      </div>
      <span className="guide-bar" aria-hidden="true"><i style={{transform:`scaleX(${Math.min(1,(guide.n+1)/guide.total)})`}}/></span>
    </div>
  )
}
// Where the hand points for the action a step asks for: `from` (a drag starts
// there) and `to`, selectors tried in order, the first one on the page wins
// (the ↺ button once the regiment is selected, the cell once the Barrage is
// in hand).
const cellSel=([r,c])=>`[data-cell="${r},${c}"]`
function guidePoint(guide){
  if(!guide||guide.kind!=='do')return null
  const e=guide.expect
  if(e.type==='place')return{from:`[data-hand-card="${e.hand}"]`,to:[cellSel(e.to)]}
  if(e.type==='move'||e.type==='attack')return{from:cellSel(e.from),to:[cellSel(e.to)]}
  if(e.type==='pivot')return{from:null,to:[`[data-pivot-btn="${e.dir}"]`,cellSel(e.at)]}
  if(e.type==='power')return{from:null,to:[`[data-targeting="${e.power}"] ${cellSel(e.at)}`,`[data-power-card="${e.power}"]`]}
  return{from:null,to:['[data-end-turn]']}
}
// The cells to frame for it: {'r,c': 'from' | 'to'}.
function guideMarks(guide){
  if(!guide||guide.kind!=='do')return null
  const e=guide.expect,out={}
  if(e.from)out[`${e.from[0]},${e.from[1]}`]='from'
  if(e.at)out[`${e.at[0]},${e.at[1]}`]=e.type==='pivot'?'from':'to'
  if(e.to)out[`${e.to[0]},${e.to[1]}`]='to'
  return out
}
// `root`: the element it is drawn in (.game-inner); `scale`: its CSS zoom,
// which the measures are brought back from. The places are measured again a
// few times a second: a hand that has just been dealt, a popup that opens.
// (GUIDE_DRAG_MS, 2s, and GUIDE_TAP_MS, 1.1s: the .guide-pointer keyframes)
function GuidePointer({point,root,scale=1,hold=false}){
  const[pos,setPos]=useState(null)
  const key=point?`${point.from||''}>${point.to.join('|')}`:''
  useLayoutEffect(()=>{
    if(!point||hold){setPos(null);return}
    const measure=()=>{
      const node=root.current
      if(!node)return
      const base=node.getBoundingClientRect(),k=scale||1
      const mid=sel=>{
        const el=sel&&document.querySelector(sel)
        if(!el)return null
        const b=el.getBoundingClientRect()
        return[Math.round((b.left+b.width/2-base.left)/k/2)*2,Math.round((b.top+b.height/2-base.top)/k/2)*2]
      }
      const to=point.to.map(mid).find(Boolean),from=mid(point.from)
      const next=to?{a:from||to,b:to,drag:!!from}:null
      setPos(cur=>JSON.stringify(cur)===JSON.stringify(next)?cur:next)
    }
    measure()
    const id=setInterval(measure,300)
    window.addEventListener('resize',measure)
    return()=>{clearInterval(id);window.removeEventListener('resize',measure)}
  },[key,hold,scale]) // eslint-disable-line react-hooks/exhaustive-deps
  if(!pos)return null
  return(
    <span className={`guide-pointer ${pos.drag?'guide-pointer-drag':'guide-pointer-tap'}`} data-guide-pointer={pos.drag?'drag':'tap'} aria-hidden="true"
      style={{'--ax':`${pos.a[0]}px`,'--ay':`${pos.a[1]}px`,'--bx':`${pos.b[0]}px`,'--by':`${pos.b[1]}px`}}>
      <Emblem name="hand" size={44}/>
    </span>
  )
}
// What a player who has just installed the game is met with, on the menu.
function TutorialWelcome({onStart,onSkip}){
  return(
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/75 px-4 screen-enter" data-tutorial-welcome="">
      <div className="wood-btn rounded-2xl p-5 max-w-sm w-full flex flex-col items-center gap-3 text-center">
        <span className="guide-face guide-face-lg"><img src={`/images/card/${TUTOR.portrait}`} alt=""/></span>
        <h3 className="text-amber-200 font-black text-xl" style={CINZEL}>Bienvenue dans Charta Logica</h3>
        <p className="text-slate-200 text-sm leading-relaxed">Une partie d'entraînement de trois minutes vous apprend les règles en jouant : poser, déplacer, attaquer, encercler.</p>
        <MedBtn onClick={onStart} color="#7cb87c" className="w-full justify-center" data-tutorial-start="">Apprendre à jouer</MedBtn>
        <button type="button" onClick={onSkip} className="text-slate-300 hover:text-white text-xs underline underline-offset-2" data-tutorial-skip="">Je connais déjà les règles</button>
      </div>
    </div>
  )
}
// The request for a rating on Google Play (rating.js): shown once on the menu
// after a few matches, in the Android app. It asks nothing and gives nothing:
// it offers the way to the store's page, and can be put off or refused.
function RatePrompt({onRate,onLater,onNever}){
  return(
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/75 px-4 screen-enter" data-rate-prompt="">
      <div className="wood-btn rounded-2xl p-5 max-w-sm w-full flex flex-col items-center gap-3 text-center" role="dialog" aria-label="Noter le jeu">
        <div className="flex items-center justify-center gap-1" aria-hidden="true">
          {[0,1,2,3,4].map(i=><span key={i} className="rate-star" style={{animationDelay:`${i*90}ms`}}><StarEmblem on size={34}/></span>)}
        </div>
        <h3 className="text-amber-200 font-black text-xl" style={CINZEL}>Charta Logica vous plaît ?</h3>
        <p className="text-slate-200 text-sm leading-relaxed">Une note sur Google Play aide beaucoup le jeu à se faire connaître. Cela ne prend que quelques secondes.</p>
        <MedBtn onClick={onRate} color="#fbbf24" icon={<StarEmblem on size={20}/>} className="w-full justify-center" data-rate-go="">Noter le jeu</MedBtn>
        <MedBtn onClick={onLater} color="#a89484" className="w-full justify-center" data-rate-later="">Plus tard</MedBtn>
        <button type="button" onClick={onNever} className="text-slate-300 hover:text-white text-xs underline underline-offset-2" data-rate-never="">Ne plus demander</button>
      </div>
    </div>
  )
}
// The last sheet of the training match, over the board it was won on.
// (`onAccount`: a guest in the application, who can make an account there: the
// account comes first, with what it gives, since everything after the training
// match, boosters, decks, campaign, needs one)
function TutorialEnd({onPlay,onMenu,onAccount}){
  return(
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/75 px-4 screen-enter" data-tutorial-end="">
      <div className="wood-btn rounded-2xl p-5 max-w-sm w-full max-h-[94vh] overflow-y-auto scrollbar-hide flex flex-col items-center gap-2.5 text-center">
        <Emblem name="victory" size={80}/>
        <h3 className="text-amber-200 font-black text-xl" style={CINZEL}>Vous savez jouer</h3>
        <p className="text-slate-200 text-sm leading-relaxed">Mon dernier régiment est tombé : la victoire est à vous. Il vous reste à découvrir :</p>
        <ul className="guide-after">{GUIDE_AFTER.map(s=><li key={s}>{s}</li>)}</ul>
        <p className="text-slate-400 text-xs leading-snug">Toutes les règles, et cette partie d'entraînement, restent dans « Règles du jeu ».</p>
        {onAccount&&(
          <>
            <p className="first-gift" data-tutorial-gift=""><Emblem name="pack" size={30}/><span>{WELCOME_BOOSTERS} boosters offerts à la création de votre compte : de quoi composer votre premier deck et entrer en campagne.</span></p>
            <MedBtn onClick={onAccount} color="#fbbf24" className="w-full justify-center" data-tutorial-account="">Créer mon compte</MedBtn>
          </>
        )}
        <MedBtn onClick={onPlay} color={onAccount?'#a89484':'#7cb87c'} className="w-full justify-center" data-tutorial-play="">Jouer contre l'IA</MedBtn>
        {!onAccount&&<MedBtn onClick={onMenu} color="#a89484" className="w-full justify-center">Menu</MedBtn>}
        {onAccount&&<button type="button" onClick={onMenu} className="text-slate-300 hover:text-white text-xs underline underline-offset-2">Menu</button>}
      </div>
    </div>
  )
}
// What a new account is given: WELCOME_BOOSTERS boosters in reserve, besides
// the booster of the day. With the first booster alone (5 cards, about 107
// points) the third opponent of the campaign beat a beginner three times in
// four (the figures are in CLAUDE.md, "A built deck for the campaign"): the
// players left there. The user asked for two more on 2026-12-30.
const WELCOME_BOOSTERS=2
function WelcomeGift({onOpen,onLater}){
  return(
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/75 px-4 screen-enter" data-welcome-gift="">
      <div className="wood-btn rounded-2xl p-5 max-w-sm w-full flex flex-col items-center gap-3 text-center" role="dialog" aria-label="Cadeau de bienvenue">
        <span className="welcome-packs" aria-hidden="true"><Emblem name="pack" size={64}/><Emblem name="pack" size={76}/><Emblem name="pack" size={64}/></span>
        <h3 className="text-amber-200 font-black text-xl" style={CINZEL}>Bienvenue !</h3>
        <p className="text-slate-200 text-sm leading-relaxed">{WELCOME_BOOSTERS} boosters vous sont offerts, en plus du booster du jour : quinze cartes pour composer votre premier deck.</p>
        <MedBtn onClick={onOpen} color="#fbbf24" className="w-full justify-center" data-welcome-open="">Ouvrir mes boosters</MedBtn>
        <button type="button" onClick={onLater} className="text-slate-300 hover:text-white text-xs underline underline-offset-2">Plus tard</button>
      </div>
    </div>
  )
}
// The first steps of a new player, on the menu until a first win in the
// campaign: an account, the boosters, a deck, the first duel. One thing to do
// at a time, with the one button that does it. The library is read from the
// device when the menu is drawn (the menu is drawn again each time the player
// comes back to it).
function firstStep(user,boosterReady){
  const decks=loadDecks(),owned=loadCollection().length+decks.reduce((n,d)=>n+(d.cards||[]).length,0)
  const hasDeck=decks.some(isDeckValid)
  const at=!user?0:hasDeck?3:(boosterReady||!owned)?1:2
  return{at,hasDeck,owned}
}
function FirstSteps({user,campaign,boosterReady,onAccount,onBooster,onDeckBuilder,onCampaign}){
  const{at,hasDeck,owned}=useMemo(()=>firstStep(user,boosterReady),[user?.uid,boosterReady])
  useEffect(()=>{if(hasDeck)kpi('deck_1')},[hasDeck])
  if(totalStars(campaign)>0)return null
  const inApp=signupAvailable()
  const step=[
    {title:'Créez votre compte',desc:inApp?`${WELCOME_BOOSTERS} boosters offerts : de quoi composer votre premier deck.`:`Le compte se crée dans l'application Android : ${WELCOME_BOOSTERS} boosters offerts à l'inscription.`,go:inApp?'Créer mon compte':'Voir comment',on:onAccount},
    {title:'Ouvrez vos boosters',desc:boosterReady?'Cinq cartes par booster : ce sont elles qui feront votre deck.':owned?'':'Votre prochain booster arrive demain. En attendant, jouez en Solo.',go:'Ouvrir',on:onBooster},
    {title:'Composez votre deck',desc:'Vos cartes sont prêtes : un bouton compose le deck pour vous.',go:'Composer mon deck',on:onDeckBuilder},
    {title:'Entrez en campagne',desc:'Votre deck est prêt : un premier adversaire vous attend.',go:'Premier duel',on:onCampaign},
  ][at]
  return(
    <div className="first-steps wood-btn menu-fade-up w-full" style={{animationDelay:'0.05s'}} data-first-steps={at}>
      <div className="first-steps-head">
        <span className="first-steps-kicker" style={CINZEL}>Premiers pas</span>
        <span className="first-steps-pips" aria-hidden="true">{[0,1,2,3].map(i=><i key={i} className={i<at?'done':i===at?'now':''}/>)}</span>
      </div>
      <div className="first-steps-body">
        <span className="flex-1 min-w-0">
          <span className="first-steps-title" style={CINZEL}>{at+1}. {step.title}</span>
          {step.desc&&<span className="first-steps-desc">{step.desc}</span>}
        </span>
        <MedBtn onClick={step.on} color="#fbbf24" className="shrink-0 !py-2" data-first-steps-go="">{step.go}</MedBtn>
      </div>
    </div>
  )
}
// The few pages that explain the Deck Builder, the first time it is opened.
const DECK_TUTORIAL_STEPS=[
  {icon:<GlyphArt name="pack"/>,title:'D\'où viennent les cartes ?',text:`Les cartes proviennent des boosters : ouvrez-en un depuis la page Booster pour en obtenir. Quand il manque ${CUSTOM_FILL_POINTS} points ou moins à un deck, une carte personnalisée, dont vous choisissez les valeurs, peut le compléter.`},
  {icon:<GlyphArt name="crate"/>,title:'Votre collection',text:"Les cartes qui ne sont dans aucun deck attendent dans votre collection. Elle s'affiche sous chaque deck que vous ouvrez."},
  {icon:<GlyphArt name="deal"/>,title:'Construire un deck',text:"Ouvrez un deck, puis touchez une carte de la collection pour l'y ajouter. Le bouton « Compléter » remplit les places libres à votre place. Un deck contient entre 1 et 10 cartes."},
  {icon:<GlyphArt name="draw"/>,title:'Les limites',text:`Chaque deck a un total de ${DECK_MAX_POINTS} points maximum : la jauge vous montre où vous en êtes. La carte personnalisée est plafonnée à ${CUSTOM_FILL_POINTS} points ; les cartes de booster n'ont pas de plafond individuel.`},
  {icon:<GlyphArt name="cards"/>,title:'Réorganiser',text:"Touchez une carte du deck pour la voir, la retirer (elle retourne dans votre collection) ou la déplacer vers un autre deck."},
  {icon:<GlyphArt name="runes"/>,title:'Les cartes action',text:`Chaque deck emporte ${POWER_HAND_SIZE} cartes action, à choisir parmi huit : Barrage, Rotation, Déplacement, Amplification, Rappel, Brèche, Serment et Relève. Touchez l'une des quatre cartes sous le deck pour la changer.`},
  {icon:<GlyphArt name="star"/>,title:'Deck par défaut',text:"Marquez un deck comme « par défaut » : c'est celui utilisé automatiquement en Partie Locale et Solo vs IA."},
]
function TutorialOverlay({onClose,steps,finalLabel='Compris !'}){
  const[step,setStep]=useState(0)
  const s=steps[step]
  const isLast=step===steps.length-1
  return(
    <div className="fixed inset-0 z-40 flex items-end sm:items-center justify-center bg-black/70 backdrop-blur-sm px-4 pb-6 sm:pb-4">
      <div className="wood-btn rounded-2xl p-5 max-w-sm w-full flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <span className="text-amber-300 text-xs font-bold" style={CINZEL}>Tutoriel · {step+1}/{steps.length}</span>
          <button onClick={onClose} className="text-slate-300 hover:text-white text-xs inline-flex items-center gap-1"><span>Passer</span><Sign name="cross" size={9}/></button>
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
function GameScreen({game,soundEnabled,myPlayer,isAI,onAction,onEndTurn,onHome,onQuit,onPowerAction,onPivot,onElementAction,onSurrender,onRequestEnd,onAnswerEnd,onCancelEnd,lastAnim,syncError,pseudo,opponent,canUndo,onUndo,campaignFeats,onIntroDone,emotes,onEmote,stage=null,puzzle=null,guide=null,idle=null}){
  // Quick messages (online): the balloon each side shows for EMOTE_MS when its
  // entry of the room changes. What the room already held when the screen
  // opened is not shown again (a rematch, a match by correspondence reopened).
  const[bubbles,setBubbles]=useState({})
  const[emoteOpen,setEmoteOpen]=useState(false)
  const emoteSeenRef=useRef(null)
  useEffect(()=>{
    if(emoteSeenRef.current===null){emoteSeenRef.current={1:emotes?.[1]?.at,2:emotes?.[2]?.at};return}
    for(const seat of [1,2]){
      const e=emotes?.[seat]
      if(!e||emoteSeenRef.current[seat]===e.at)continue
      emoteSeenRef.current[seat]=e.at
      if(!emoteText(e.id))continue
      setBubbles(b=>({...b,[seat]:e}))
      if(seat!==myPlayer){snd('chime',soundEnabled);haptic('turn')}
      setTimeout(()=>setBubbles(b=>b[seat]?.at===e.at?{...b,[seat]:null}:b),EMOTE_MS)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  },[emotes?.[1]?.at,emotes?.[2]?.at])
  const[drag,setDrag]=useState(null)
  const[zoomedCard,setZoomedCard]=useState(null)
  // Pivot: {r,c} of the own regiment the player tapped to show the ↺/↻ buttons.
  // switchTarget: {r,c} of the card picked for the Rotation power, awaiting the
  // chosen orientation (↺90 / ⟳180 / ↻90). Both are transient UI-only state.
  const[pivotSel,setPivotSel]=useState(null)
  const[switchTarget,setSwitchTarget]=useState(null)
  const[anims,setAnims]=useState({})
  const[ghosts,setGhosts]=useState({})
  const[violentKeys,setViolentKeys]=useState({})
  // The cell a drop has just been refused on ({key,id}): it shakes its head.
  const[refused,setRefused]=useState(null)
  const refusedTimerRef=useRef(null)
  // A line of text under the board for the one refusal that needs words
  // ({id,text}): an encircled regiment asked to move.
  const[notice,setNotice]=useState(null)
  const noticeTimerRef=useRef(null)
  // `drag`: the order that was refused, when there is one to explain; `why`:
  // the explanation itself, for a refusal that is not a drag.
  function refuse(r,c,drag,why){
    const id=Date.now()
    setRefused({key:`${r},${c}`,id})
    clearTimeout(refusedTimerRef.current)
    refusedTimerRef.current=setTimeout(()=>setRefused(cur=>cur?.id===id?null:cur),420)
    haptic('invalid')
    // (in the training match every refusal is the same one: not what the step asks for)
    const text=why||(guide?GUIDE_HINT:drag?.from==='board'&&!game.board[r]?.[c]&&isEncircled(game,drag.r,drag.c)
      ?"Ce régiment est encerclé : il peut pivoter et attaquer, pas se déplacer.":null)
    if(text){
      setNotice({id,text})
      clearTimeout(noticeTimerRef.current)
      noticeTimerRef.current=setTimeout(()=>setNotice(cur=>cur?.id===id?null:cur),3200)
    }
  }
  // A refusal that is not about a cell (the end asked for too early).
  function tell(text){
    const id=Date.now()
    haptic('invalid')
    setNotice({id,text})
    clearTimeout(noticeTimerRef.current)
    noticeTimerRef.current=setTimeout(()=>setNotice(cur=>cur?.id===id?null:cur),3200)
  }
  // A pivot that would leave nothing that counts to play is refused (see
  // pivotDodges): said in words here, App's handlePivot would only ignore it.
  function tryPivot(dir){
    const{r,c}=pivotSel
    const why=guide&&!guide.allows({type:'pivot',at:[r,c],dir})?(guide.expect?.type==='pivot'?GUIDE_PIVOT_HINT:GUIDE_HINT):pivotRefusal(game,r,c,dir)
    if(why)refuse(r,c,null,why)
    else onPivot(r,c,dir)
    setPivotSel(null)
  }
  useEffect(()=>()=>{clearTimeout(refusedTimerRef.current);clearTimeout(noticeTimerRef.current)},[])
  // (it answers an order of the turn in progress: gone once the turn passes)
  useEffect(()=>{setNotice(null)},[game.turn])
  const[boardShake,setBoardShake]=useState(null) // {id,boxed} of the kill currently jolting the board (boxed: an Encerclement), null when none
  const[turnBanner,setTurnBanner]=useState(null) // {id,text,player} while the "whose turn" banner sweeps across
  // A campaign match opens on the two sides facing each other (CampaignVersus).
  // (`stage`: the opponent of a match of the challenges, which opens the same way)
  const[versus,setVersus]=useState(()=>(!!game.campaign||(!!game.challenge&&!!stage))&&game.turn===1&&!game.winner)
  // Every match then opens on the toss that says who plays first (CoinToss).
  // Not on a match joined after its first turn, nor on the training match,
  // which the player opens. Once the two sides and the coin are out of the
  // way, App is told (onIntroDone): the bot holds its first action until then.
  const[toss,setToss]=useState(()=>game.turn===1&&!game.winner&&!game.tutorial)
  const introOver=!versus&&!toss
  useEffect(()=>{if(introOver)onIntroDone?.()},[introOver]) // eslint-disable-line react-hooks/exhaustive-deps
  const[targeting,setTargeting]=useState(null)
  // Only relevant mid-way through a 'push' power: the enemy card already
  // picked (step 1), waiting on an adjacent empty cell to shove it into (step 2).
  const[pushSource,setPushSource]=useState(null)
  // (Relève: the regiment chosen, while the card of the hand that takes its place is being picked)
  const[reliefTarget,setReliefTarget]=useState(null)
  useEffect(()=>{if(targeting!=='relief')setReliefTarget(null)},[targeting])
  const[confirmSurrender,setConfirmSurrender]=useState(false)
  const[confirmQuit,setConfirmQuit]=useState(false)
  const[confirmEnd,setConfirmEnd]=useState(false) // "ask to end the match?" dialog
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
  const gameInnerRef=useRef(null)
  const gameOuterRef=useRef(null)
  // Mirrors gameScale but read synchronously inside the resize handler below
  // (a plain useEffect closure over gameScale would only ever see the value
  // from whichever render first registered the listener, since that effect
  // intentionally has an empty dep array so it doesn't re-subscribe on every
  // scale change).
  const gameScaleRef=useRef(1)
  useEffect(()=>{gameScaleRef.current=gameScale},[gameScale])
  const touchDragRef=useRef(null)
  const touchHandlersRef=useRef({}) // the drag's own listeners, for the element a touch began on (handleTouchStart)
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
      if(confirmEnd){setConfirmEnd(false);return}
      if(confirmQuit){setConfirmQuit(false);return}
      // (a problem of the day is left without a dialog: nothing is forfeited)
      if(game.puzzle||game.tutorial){onHome();return}
      setConfirmQuit(true)
    })
    return()=>{subP.then(h=>h.remove())}
  },[targeting,confirmSurrender,confirmQuit,confirmEnd])
  useLayoutEffect(()=>{
    const update=()=>{
      const w=window.innerWidth,h=window.innerHeight
      const c=w<640
      setCompact(c)
      // zoom only on compact mode: design width = 5×68 + 4×4 + 2×6 = 368
      const widthScale=c?Math.min(1,w/368):1
      // Also shrink to fit the viewport's HEIGHT — both hands plus the board
      // must always fit without the page needing to scroll during a match.
      // gameInnerRef's measured height already reflects whatever zoom is
      // CURRENTLY applied (CSS zoom affects layout, unlike transform:scale),
      // so dividing that out by gameScaleRef recovers the content's natural,
      // zoom:1 height — from there the ratio needed to fit `h` is direct, no
      // iteration needed since the natural height doesn't itself depend on zoom.
      const node=gameInnerRef.current
      const naturalH=node?node.getBoundingClientRect().height/(gameScaleRef.current||1):0
      // What the status bar or the camera cut-out takes at the top (the padding
      // of .game-outer) is not room for the board.
      const inset=gameOuterRef.current?parseFloat(getComputedStyle(gameOuterRef.current).paddingTop)||0:0
      const heightScale=naturalH?Math.min(1,(h-inset)/naturalH):1
      setGameScale(Math.min(widthScale,heightScale))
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
  const debt=turnDebt(game),endBlocker=debt?.text||null,canEndTurn=!endBlocker
  // The regiments to choose from when a move is all the turn can still give
  // (see turnDebt), for the player who is at the controls.
  const mustMoveKeys=isMyTurn&&debt&&!guide&&!(isAI&&currentPlayer===2)?new Set(debt.movers.map(([r,c])=>`${r},${c}`)):null
  // The training match: the cells of the action asked for, and whether that
  // action is the end of the turn.
  const guideCells=guideMarks(guide)
  const guideEnd=guide?.kind==='do'&&guide.expect.type==='endTurn'
  // ── End by agreement / quiet rule (rules next to checkWin) ──
  // Hotseat has no "me": both players read the same screen, so the request is
  // put to the other player by name and either of them can tap the answer.
  const endReq=endRequestPending(game)
  const iAskedEnd=!!endReq&&myPlayer!=null&&endReq.by===myPlayer
  const quietLeft=game.winner?null:quietTurnsLeft(game)
  const endRefusedNow=game.endRequest?.status==='refused'&&game.endRequest.turn===game.turn&&(myPlayer==null||game.endRequest.by===myPlayer)
  const nameOf=p=>myPlayer==null?`Joueur ${p}`:p===myPlayer?'Vous':(opponent?.pseudo||(isAI?"L'IA":"L'adversaire"))
  // What a count is decided on: the points left on each side's regiments.
  const endSide=p=>`${nameOf(p)} : ${playerPts(game,p)} points`
  const endOutcome=(()=>{
    const w=countLeader(game)
    if(w==='draw')return 'égalité de points, partie nulle'
    return myPlayer==null?`victoire du Joueur ${w}`:w===myPlayer?'vous gagnez':`${nameOf(w)} gagne`
  })()
  // A request that lands on this screen for an answer is announced like a
  // turn; the answer "no" coming back is felt like a refused move.
  const endReqKey=endReq?`${endReq.by}:${endReq.turn}`:null
  useEffect(()=>{
    if(endReqKey&&!iAskedEnd){snd('turn',soundEnabled);haptic('turn')}
    if(endReqKey)setConfirmEnd(false)
  },[endReqKey])
  useEffect(()=>{if(endRefusedNow&&myPlayer!=null)haptic('invalid')},[endRefusedNow])
  const p1pts=playerPts(game,1),p2pts=playerPts(game,2)
  // Regiments of the player on turn that go at the end of this turn unless
  // their ring is broken (marked a turn ago, still encircled): see the line
  // under the board and the TrapMark in Cell.
  // `doomedWalled`: what is left of the army is shut in by obstacles alone, with
  // no regiment to destroy or push away (isWalledIn).
  let doomedCount=0,doomedWalled=false
  if(!game.winner)for(let r=0;r<5;r++)for(let c=0;c<5;c++){
    const k=board[r][c]
    if(k&&k.owner===currentPlayer&&k.encircled&&isEncircled(game,r,c)){doomedCount++;if(isWalledIn(game,r,c))doomedWalled=true}
  }

  // Chime whenever it becomes the local player's turn — in Solo/Online this
  // only fires the instant currentPlayer switches TO the human's side (never
  // for the AI's or the opponent's own turn); in local hotseat (myPlayer is
  // null, so isMyTurn is always true) it fires on every currentPlayer switch,
  // which is exactly the useful cue there since both sides share one device.
  // Ref starts equal to the initial currentPlayer so the very first turn of a
  // fresh match doesn't chime — only actual turn changes do.
  // The same switch also sweeps a short banner across the screen naming whose
  // turn it now is (both ways this time: the opponent's turn starting is just
  // as worth noticing as your own). It is gone before the AI's first action
  // of its turn lands (850ms, see the AI loop in App).
  const prevCurrentPlayerRef=useRef(currentPlayer)
  const turnBannerTimerRef=useRef(null)
  const bannerHeldSeqRef=useRef(null) // seq of the Encerclement the banner last waited for
  useEffect(()=>{
    if(currentPlayer!==prevCurrentPlayerRef.current&&!game.winner){
      // (a problem of the day is one turn: nobody plays after it)
      if(game.puzzle){prevCurrentPlayerRef.current=currentPlayer;return}
      const text=myPlayer==null?`Tour du Joueur ${currentPlayer}`
        :isMyTurn?'À vous de jouer'
        :opponent?.pseudo?`Tour de ${opponent.pseudo}`
        :isAI?"Tour de l'IA":"Tour de l'adversaire"
      const banner={id:game.turn,text,player:currentPlayer},mine=isMyTurn
      const show=()=>{
        if(mine){snd('turn',soundEnabled);haptic('turn')}
        setTurnBanner(banner)
        turnBannerTimerRef.current=setTimeout(()=>setTurnBanner(null),1000)
      }
      clearTimeout(turnBannerTimerRef.current)
      // The turn that just ended closed an Encerclement: the banner would sweep
      // across the board right over it, so it waits for the blast to be over.
      // (lastAnim outlives its animation, hence the seq: one wait per sequence.)
      // The shorter sequence of a ring closing on a regiment is waited for too.
      const hold=lastAnim&&lastAnim.seq!==bannerHeldSeqRef.current?(isEncirclement(lastAnim)?ENCIRCLE_MS-150:isTrap(lastAnim)?TRAP_MS-100:0):0
      if(hold){
        bannerHeldSeqRef.current=lastAnim.seq
        setTurnBanner(null)
        turnBannerTimerRef.current=setTimeout(show,hold)
      }else show()
    }
    prevCurrentPlayerRef.current=currentPlayer
  },[currentPlayer])
  useEffect(()=>()=>clearTimeout(turnBannerTimerRef.current),[])
  // Feats shouted across the board. They are read off the descriptor every
  // action comes through (the player's, the bot's, the online opponent's), so
  // both sides of a match see the same ones: the blow that ends the match
  // (`final`, see finalBlow), a kill owed to the Soutien (`shout`), two
  // regiments removed at once, and a run of kills by one side (one kill on
  // each of its turns in a row: `game.turn` goes up by one per player turn, so
  // the next kill of a run is at most 2 away).
  // A kill taken back must leave the run as it was. On this device an undo
  // clears the animation (lastAnim goes null right after the kill's own
  // descriptor): the run steps back to `prev`. The opponent's undo comes with
  // no animation at all, so a second attack kill in one turn (there is one
  // attack per turn) can only be the first one replayed: it replaces it.
  const[shout,setShout]=useState(null) // {id,text,player,final}
  const killRunRef=useRef({by:0,turn:0,count:0,seq:0,attack:false,prev:null})
  const lastAnimSeqRef=useRef(0)
  const shoutTimersRef=useRef([])
  useEffect(()=>{
    if(!lastAnim){
      const undone=killRunRef.current
      if(undone.prev&&undone.seq===lastAnimSeqRef.current)killRunRef.current=undone.prev
      lastAnimSeqRef.current=0
      return
    }
    lastAnimSeqRef.current=lastAnim.seq
    const dead=fxDead(lastAnim)
    if(!dead.length)return
    const id=lastAnim.seq,final=!!lastAnim.final,attack=!isEncirclement(lastAnim)
    if(final){haptic('final');snd('final',soundEnabled)}
    let text=null,by=0,run=killRunRef.current
    if(attack&&run.attack&&run.turn===game.turn&&run.prev)run=run.prev
    if(new Set(dead.map(c=>c.ghost.owner)).size>1)killRunRef.current={by:0,turn:game.turn,count:0,seq:id,attack,prev:run} // both fell in one exchange: nobody's feat
    else{
      by=dead[0].ghost.owner===1?2:1
      const going=run.by===by&&game.turn>=run.turn&&game.turn-run.turn<=2
      const count=(going?run.count:0)+dead.length
      killRunRef.current={by,turn:game.turn,count,seq:id,attack,prev:{...run,prev:null}}
      text=final?'Coup de grâce !':lastAnim.shout==='support'?'Soutien décisif !':dead.length>1?'Double élimination !'
        :count===2?'Doublé !':count===3?'Triplé !':count>3?'Carnage !':null
    }
    if(!text)return
    const later=(ms,fn)=>shoutTimersRef.current.push(setTimeout(fn,ms))
    // (an Encerclement is shouted when it blows, a kill as the card catches fire)
    later(isEncirclement(lastAnim)?ENCIRCLE_BLAST_MS:final?140:260,()=>{
      if(!final){snd('shout',soundEnabled);haptic('shout')}
      setShout({id,text,player:by,final})
      later(final?FINAL_BLOW_MS:SHOUT_MS,()=>setShout(s=>s&&s.id===id?null:s))
    })
  },[lastAnim])
  useEffect(()=>()=>shoutTimersRef.current.forEach(clearTimeout),[])
  // Drop any pending pivot/rotation selection when the turn flips or the match
  // ends — a stale {r,c} must never outlive the board state it referenced.
  useEffect(()=>{setPivotSel(null);setSwitchTarget(null)},[currentPlayer,game.turn,game.winner])

  // Central animation pipeline — driven by the parent, covers human, AI and
  // online-opponent actions alike (descriptors come from actionAnim).
  // Cards that die are rendered as a "ghost" snapshot since the board already nulled them out.
  // This is where a descriptor's board coordinates become pixels for THIS
  // viewer: `flip` mirrors both axes (see below), and one cell step is the
  // cell plus its gap (68+4 compact, 90+6 otherwise).
  // Timers are kept in a ref (not a useEffect cleanup) so a NEW action's effect run never
  // cancels a still-pending ghost/anim removal from a PREVIOUS action — cancelling it would
  // leave e.g. `ghosts[key]` stuck forever, permanently hiding any card later placed there.
  // Each entry carries the id of the action that put it there, and a removal
  // only clears its own: a second action landing on the same cell before the
  // first one's timer fires used to have its animation cut short by it.
  useEffect(()=>{
    if(!lastAnim)return
    const id=lastAnim.seq,sign=flip?-1:1,step=compact?72:96
    const dropOwn=key=>p=>{if(p[key]?.id!==id)return p;const n={...p};delete n[key];return n}
    lastAnim.cells.forEach(cell=>{
      const{r,c,ghost,anim,dur}=cell
      const key=`${r},${c}`
      const style={}
      if(cell.from){style['--fx']=`${sign*(cell.from.c-c)*step}px`;style['--fy']=`${sign*(cell.from.r-r)*step}px`}
      if(cell.dir){style['--lx']=`${sign*cell.dir[1]*step*0.42}px`;style['--ly']=`${sign*cell.dir[0]*step*0.42}px`}
      if(cell.rot!=null)style['--rot']=`${cell.rot}deg`
      // A recalled card flies off toward its owner's hand: Player 1's is at the
      // bottom of the screen exactly when the view is flipped.
      if(anim==='anim-recall'&&ghost)style['--ry']=`${((ghost.owner===1)===flip?1:-1)*step*0.7}px`
      const entry={cls:anim,style,dmg:cell.dmg||0,tag:cell.tag||null,tint:cell.tint||null,kfx:cell.kfx||null,pfx:cell.pfx||null,id}
      if(ghost){
        setGhosts(p=>({...p,[key]:{...entry,card:ghost}}))
        animTimersRef.current.push(setTimeout(()=>setGhosts(dropOwn(key)),dur))
      }else{
        setAnims(p=>({...p,[key]:entry}))
        animTimersRef.current.push(setTimeout(()=>setAnims(dropOwn(key)),dur))
      }
    })
    if(lastAnim.violent){
      // An Encerclement brings its own layers (EncircleFx in Cell) and a longer,
      // two-stage quake of the board instead of the kill's flash, shards and jolt.
      // (the blow that ends the match is the same kill slowed down, see
      // finalBlow: its layers stay for as long, and the board keeps leaning in
      // until the game-over screen replaces it)
      const boxed=isEncirclement(lastAnim),final=!boxed&&!!lastAnim.final
      const keys=lastAnim.cells.filter(c=>c.ghost).map(c=>`${c.r},${c.c}`)
      setViolentKeys(p=>{const n={...p};keys.forEach(k=>n[k]=id);return n})
      animTimersRef.current.push(setTimeout(()=>setViolentKeys(p=>{const n={...p};keys.forEach(k=>{if(n[k]===id)delete n[k]});return n}),boxed?ENCIRCLE_MS:final?FINAL_BLOW_MS:840))
      setBoardShake({id,boxed,final})
      animTimersRef.current.push(setTimeout(()=>setBoardShake(cur=>cur&&cur.id===id?null:cur),boxed?ENCIRCLE_MS:final?FINAL_BLOW_MS+600:520))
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
    // (a card let go on its own cell is a change of mind, not a refused order)
    const backHome=drag.from==='board'&&drag.r===r&&drag.c===c
    if(onAction({drag,targetR:r,targetC:c})!==true&&!backHome)refuse(r,c,drag)
    setDrag(null)
  }
  function handleElementArrow(axis,idx){
    if(targeting!=='element'||!isMyTurn)return
    // (the animation itself comes back through lastAnim, like every other action)
    onElementAction(axis,idx)
    setTargeting(null);snd('power',soundEnabled)
  }
  function handleCellClick(r,c){
    if(!targeting||!isMyTurn)return
    if(guide&&!guide.allows({type:'power',power:targeting,at:[r,c]})){refuse(r,c,null);return}
    if(targeting==='push'){
      if(!pushSource){
        if(!isValidPowerTarget(game,'push',currentPlayer,r,c))return
        setPushSource({r,c})
        return
      }
      if(!isValidPowerTarget(game,'push',currentPlayer,r,c,pushSource))return
      onPowerAction('push',pushSource.r,pushSource.c,r,c)
      setTargeting(null);setPushSource(null);snd('power',soundEnabled)
      return
    }
    if(!isValidPowerTarget(game,targeting,currentPlayer,r,c)){
      if(targeting==='buff'&&game.board[r][c]?.owner===currentPlayer)tell("Ce régiment n'a perdu aucun point : l'Amplification n'a rien à lui rendre.")
      return
    }
    // Rotation (switch) is a two-step action now: first pick the card, then the
    // orientation — stash the target and let the orientation popover resolve it.
    if(targeting==='switch'){setSwitchTarget({r,c});setPivotSel(null);return}
    if(targeting==='relief'){setReliefTarget({r,c});setPivotSel(null);return}
    onPowerAction(targeting,r,c);setTargeting(null);snd('power',soundEnabled)
  }
  // Resolve a pending Rotation once an orientation is chosen. `steps` = clockwise
  // quarter-turns (1=90°, 2=180°, 3=270° ≈ 90° counter-clockwise).
  function resolveSwitch(steps){
    if(!switchTarget)return
    onPowerAction('switch',switchTarget.r,switchTarget.c,steps)
    setSwitchTarget(null);setTargeting(null);snd('power',soundEnabled)
  }
  function resolveRelief(i){
    if(!reliefTarget)return
    onPowerAction('relief',reliefTarget.r,reliefTarget.c,i)
    setReliefTarget(null);setTargeting(null);snd('power',soundEnabled)
  }
  // Tap on a board card when NOT power-targeting: selecting your own regiment
  // that can still move opens the pivot buttons; anything else just zooms it.
  function handleCardTap(r,c){
    const card=game.board[r][c];if(!card)return
    const canPivot=isMyTurn&&card.owner===currentPlayer&&actionsLeft.moves>0&&!card.movedThisTurn
    if(canPivot){setPivotSel(cur=>(cur&&cur.r===r&&cur.c===c)?null:{r,c});setZoomedCard(null);return}
    setZoomedCard(card)
  }
  // keep cbRef fresh every render (used by the document touch listeners)
  cbRef.current.onAction=onAction
  cbRef.current.onCardTap=handleCardTap
  cbRef.current.refuse=refuse
  // On a touch screen, lifting a finger off one's own board card reaches
  // handleCardTap twice: once from the document touchend below (a drag dropped
  // on its own cell is a tap) and again from the click the browser synthesises
  // right after, since React's touchstart listener is passive and cannot
  // cancel it. The second call toggled the pivot popup straight back off, so
  // on phones it could never be opened that way. The touch path stamps this
  // ref and the click that follows within the usual delay is ignored.
  const touchTapAtRef=useRef(0)
  const handleCardClick=(r,c)=>{if(Date.now()-touchTapAtRef.current<700)return;handleCardTap(r,c)}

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
    clearDragGhosts() // (a drag another finger had begun: only one card is carried)
    // The rest of this touch is sent to the element it began on. Redrawn
    // meanwhile, that element is out of the page and its events no longer
    // reach `document`, where the drag listens: it is listened to itself too
    // (touchDragRef makes the second of the two calls a no-op).
    const el=e.target
    if(el?.addEventListener){
      const move=ev=>touchHandlersRef.current.move?.(ev)
      const done=ev=>{
        el.removeEventListener('touchmove',move);el.removeEventListener('touchend',done);el.removeEventListener('touchcancel',done)
        touchHandlersRef.current.end?.(ev)
      }
      el.addEventListener('touchmove',move,{passive:false});el.addEventListener('touchend',done);el.addEventListener('touchcancel',done)
    }
    const ghost=createDragGhost(card,flip)
    ghost.style.top=`${touch.clientY-85}px`
    ghost.style.left=`${touch.clientX-85}px`
    ghost.style.zIndex='9999'
    touchDragRef.current={drag:dragInfo,ghost}
    setDrag(dragInfo)
    haptic('pick')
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
      clearDragGhosts()
      // (a touch the system took back, a call or a gesture, is not a drop)
      const t=e.type==='touchcancel'?null:e.changedTouches?.[0]
      const el=t?document.elementFromPoint(t.clientX,t.clientY):null
      const cellEl=el?.closest('[data-cell]')
      if(cellEl&&drag){
        const[rv,cv]=cellEl.dataset.cell.split(',').map(Number)
        // A board card lifted and dropped on its own cell is a tap, not a move —
        // route it to the pivot-selection handler instead of the (rejected) move.
        if(drag.from==='board'&&rv===drag.r&&cv===drag.c){touchTapAtRef.current=Date.now();cbRef.current.onCardTap?.(rv,cv)}
        else if(cbRef.current.onAction({drag,targetR:rv,targetC:cv})!==true)cbRef.current.refuse(rv,cv,drag)
      }
      setDrag(null)
    }
    touchHandlersRef.current={move:onMove,end:onEnd}
    document.addEventListener('touchmove',onMove,{passive:false})
    document.addEventListener('touchend',onEnd)
    document.addEventListener('touchcancel',onEnd)
    return()=>{
      document.removeEventListener('touchmove',onMove)
      document.removeEventListener('touchend',onEnd)
      document.removeEventListener('touchcancel',onEnd)
      // (the match screen goes while a card is carried: the card goes with it)
      touchHandlersRef.current={};touchDragRef.current=null
      clearDragGhosts()
    }
  },[])
  // Tailwind can't statically see classes built from a template string like
  // `bg-${color}-900/50` — they never made it into the compiled CSS, so these
  // badges rendered with no color at all. Use a lookup of complete class
  // strings instead. Dark parchment chip + colored border/text, matching the
  // wood/amber panels used everywhere else on the site instead of flat
  // Tailwind fill colors.
  const ACTION_BADGE_COLOR={green:'border-emerald-500/70 text-emerald-300',yellow:'border-amber-400/70 text-amber-300',red:'border-red-500/70 text-red-300'}
  const canPlace=!game.winner&&!!countedPlacement(game)
  const badge=(label,count,color)=>`px-2.5 py-1 rounded-full text-xs font-bold border ${count>0?ACTION_BADGE_COLOR[color]:'border-slate-700/50 text-slate-500'}`

  // Render function (not a component) — avoids remount-on-render which kills drag events
  // `atTop`: this hand is the one drawn above the board (its cards are dealt in from above).
  const renderHand=(player,canDrag,atTop=false)=>{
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
      ?<span className="flex items-center gap-1" data-ai-label><Emblem name="automaton" size={16}/>IA{aiLevelInfo(game.aiLevel)?` · ${aiLevelInfo(game.aiLevel).label}`:''}</span>
      :isYou&&pseudo?pseudo
      :(!isYou&&myPlayer!=null&&opponent?.pseudo)?opponent.pseudo
      :(isP1?'J1':'J2')
    return(
      <div className="game-hand-section flex flex-col items-center gap-1.5">
        <div className="flex items-center justify-center gap-2 flex-wrap">
          <div className="relative flex items-center gap-2">
            {currentPlayer===player&&<span className="w-2 h-2 rounded-full bg-green-400 animate-pulse inline-block"/>}
            <span className={`${activeColor} text-xs font-bold drop-shadow-[0_1px_3px_rgba(0,0,0,0.9)]`} style={CINZEL}>{label} · <span key={pts} className="stat-bump">{pts}</span> pts</span>
            {bubbles[player]&&<span key={bubbles[player].at} className={`emote-bubble ${atTop?'emote-bubble-top':''}`} data-emote={player} role="status">{emoteText(bubbles[player].id)}</span>}
            {onEmote&&isYou&&!game.winner&&(
              <span className="relative inline-flex">
                <button type="button" className="emote-btn" aria-label="Envoyer un message rapide" aria-expanded={emoteOpen} data-emote-btn="" onClick={()=>setEmoteOpen(o=>!o)}><Sign name="talk" size={14}/></button>
                {emoteOpen&&(
                  <span className="emote-menu" role="menu" data-emote-menu="">
                    {EMOTES.map(e=><button key={e.id} type="button" role="menuitem" onClick={()=>{setEmoteOpen(false);onEmote(e.id)}}>{e.text}</button>)}
                  </span>
                )}
              </span>
            )}
          </div>
          <PowerBar game={game} player={player} isMyTurn={isMyTurn} targeting={targeting} pushSource={pushSource} onActivatePower={type=>{if(guide&&!(guide.kind==='do'&&guide.expect.power===type)){refuse(-1,-1,null);return}if(type==='buff'&&!game.board.some(row=>row.some(k=>k&&k.owner===player&&buffedValues(k)))){tell("Aucun de vos régiments n'a perdu de points : l'Amplification n'a rien à rendre.");return}if(type==='breach'&&!(game.blockedCells||[]).length){tell("Aucun Barrage sur le plateau : la Brèche n'a rien à ouvrir.");return}if(type==='relief'&&!(game.players[player].hand||[]).length){tell("Votre main est vide : la Relève n'a personne à faire entrer.");return}setTargeting(type);setPushSource(null);setPivotSel(null);setSwitchTarget(null)}} onCancelTargeting={()=>{setTargeting(null);setPushSource(null);setSwitchTarget(null)}} compact={compact}/>
          <ElementCardBar game={game} player={player} isMyTurn={isMyTurn} targeting={targeting} onActivate={()=>{setTargeting('element');setPushSource(null);setPivotSel(null);setSwitchTarget(null)}} onCancel={()=>setTargeting(null)} compact={compact}/>
        </div>
        <div className={`game-hand-cards flex ${compact?'gap-1.5':'gap-3'} justify-start flex-nowrap overflow-x-auto scrollbar-hide max-w-full px-1 py-4`}>
          {(()=>{
            // From 6 cards up, a compact (phone) hand fans/overlaps instead of
            // relying purely on horizontal scroll — still scrollable as a
            // fallback, but the overlap alone gets most hands to fit on
            // screen without needing to scroll at all. The overlap amount is
            // derived from the board's measured width (boardWidth) — the
            // hand row itself can't be used as the reference (a nowrap flex
            // row of no-shrink cards just grows to fit its own content, so
            // measuring it would be circular) — so a 6-card hand barely
            // overlaps while a 10-card hand overlaps just enough to use the
            // same column width as the board, clamped to keep a minimum
            // clickable sliver of each covered card visible, and falling
            // back to a fixed overlap before the first measurement lands.
            const handLen=players[player]?.hand?.length||0
            const cardW=64,gapPx=6,minVisible=22
            // (from 6 cards up: six of them side by side are already 422px
            // wide, more than a 412px phone screen)
            const overlapActive=compact&&handLen>5
            let overlapMargin=0
            if(overlapActive){
              overlapMargin=boardWidth
                ?Math.min(0,Math.max((boardWidth-handLen*cardW)/(handLen-1)-gapPx,-(cardW-minVisible)))
                :-26
            }
            return(players[player]?.hand??[]).map((card,i)=>{
              const marginLeft=overlapMargin<0&&i>0?`${overlapMargin}px`:undefined
              return(
                // Two wrappers because two animations: the outer one deals the
                // card in once, when the match opens (cards are keyed by id, so
                // it never replays as the hand shrinks); the inner one is the
                // endless idle float.
                <div key={card.id} className={`hand-deal shrink-0 relative ${isYou&&guide&&(guide.show==='hand'||(guide.kind==='do'&&guide.expect.type==='place'&&guide.expect.hand===i))?'guide-hand':''}`} data-hand-card={isYou?i:undefined} style={{animationDelay:`${0.15+i*0.07}s`,'--deal-y':atTop?'-70px':'70px',marginLeft}}>
                  <div className="anim-idle" style={{animationDelay:`${i*0.18}s`}}>
                    <CardFace card={card} compact={compact} draggable={canDrag} onDragStart={e=>handleDragStart(e,'hand',i,player)} onTouchStart={canDrag?e=>handleTouchStart(e,'hand',i,player):undefined} onClick={e=>{e.stopPropagation();setZoomedCard(card)}} flip={flip}/>
                  </div>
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
    <div className={`game-outer ${compact?"game-outer-compact":""} min-h-screen overflow-y-auto relative`} ref={gameOuterRef}
      data-targeting={targeting||undefined} data-guide-power={guide?.kind==='do'&&guide.expect.type==='power'?guide.expect.power:undefined}>
      <div className="bg-charta fixed inset-0 -z-10"/>
      <CardZoomOverlay card={zoomedCard} onClose={()=>setZoomedCard(null)} renderCard={(c,t)=><CardFace card={c} zoom flip={flip} tilt={t.tilt} interacting={t.interacting}/>}/>
      {shout&&(
        <div key={`shout-${shout.id}`} className={`shout ${shout.final?'shout-final':''}`} data-shout={shout.text} aria-hidden="true">
          <span style={{...CINZEL_DEC,'--shout':shout.player===1?'#60a5fa':'#f87171'}}>{shout.text}</span>
        </div>
      )}
      {boardShake?.final&&<div key={`veil-${boardShake.id}`} className="final-veil" aria-hidden="true"/>}
      {turnBanner&&!game.winner&&(
        <div key={turnBanner.id} className="turn-banner" aria-hidden="true">
          <span className={turnBanner.player===1?'text-blue-300':'text-red-300'} style={CINZEL_DEC}>{turnBanner.text}</span>
        </div>
      )}
      {/* Pivot buttons for a selected own regiment (consumes that regiment's move). */}
      {(()=>{
        const card=pivotSel&&board[pivotSel.r]?.[pivotSel.c]
        const canPivot=card&&card.owner===currentPlayer&&isMyTurn&&actionsLeft.moves>0&&!card.movedThisTurn
        if(!canPivot)return null
        const Btn=({label,title,onClick,id})=>(
          <button onClick={onClick} title={title} data-pivot-btn={id}
            className="w-11 h-11 rounded-xl border-2 border-amber-500/70 bg-gradient-to-br from-amber-950 to-amber-800 text-amber-100 text-xl font-bold flex items-center justify-center hover:scale-110 hover:brightness-110 active:scale-95 transition-all shadow-[0_0_10px_rgba(245,158,11,0.35)]">{label}</button>
        )
        return(
          <div className="fixed left-1/2 -translate-x-1/2 bottom-24 z-40 flex items-center gap-2 bg-black/85 border-2 border-amber-600/60 rounded-2xl px-3 py-2 shadow-2xl backdrop-blur-sm">
            <span className="text-amber-200 text-xs font-black mr-1" style={CINZEL}>Pivot</span>
            <Btn label={<Sign name="turn" size={15}/>} title="Pivoter à gauche" id="ccw" onClick={()=>tryPivot('ccw')}/>
            <Btn label={<Sign name="turn" size={15} className="sign-flip"/>} title="Pivoter à droite" id="cw" onClick={()=>tryPivot('cw')}/>
            <Btn label={<Emblem name="lens" size={18}/>} title="Agrandir" onClick={()=>{setZoomedCard(card);setPivotSel(null)}}/>
            <Btn label={<Sign name="cross" size={13}/>} title="Fermer" onClick={()=>setPivotSel(null)}/>
          </div>
        )
      })()}
      {/* Orientation chooser for the Rotation power (any card, any orientation). */}
      {switchTarget&&board[switchTarget.r]?.[switchTarget.c]&&(
        <div className="fixed left-1/2 -translate-x-1/2 bottom-24 z-40 flex items-center gap-2 bg-black/85 border-2 border-amber-600/60 rounded-2xl px-3 py-2 shadow-2xl backdrop-blur-sm">
          <span className="text-amber-200 text-xs font-black mr-1" style={CINZEL}>Rotation</span>
          {[[<Sign name="turn" size={18}/>,'90° gauche',3],[<Sign name="refresh" size={18}/>,'demi-tour',2],[<Sign name="turn" size={18} className="sign-flip"/>,'90° droite',1]].map(([lbl,title,steps])=>(
            <button key={steps} onClick={()=>resolveSwitch(steps)} title={title}
              className="w-11 h-11 rounded-xl border-2 border-amber-500/70 bg-gradient-to-br from-amber-950 to-amber-800 text-amber-100 text-xl font-bold flex items-center justify-center hover:scale-110 hover:brightness-110 active:scale-95 transition-all shadow-[0_0_10px_rgba(245,158,11,0.35)]">{lbl}</button>
          ))}
          <button onClick={()=>{setSwitchTarget(null);setTargeting(null)}} title="Annuler"
            className="w-11 h-11 rounded-xl border-2 border-amber-500/70 bg-gradient-to-br from-amber-950 to-amber-800 text-amber-100 text-xl font-bold flex items-center justify-center hover:scale-110 hover:brightness-110 active:scale-95 transition-all"><Sign name="cross" size={15}/></button>
        </div>
      )}
      {reliefTarget&&board[reliefTarget.r]?.[reliefTarget.c]&&(
        <div className="relief-pick fixed left-1/2 -translate-x-1/2 bottom-24 z-40 bg-black/90 border-2 border-indigo-400/60 rounded-2xl px-3 py-2 shadow-2xl" data-relief-pick="">
          <p className="text-indigo-100 text-xs font-black mb-1.5 text-center" style={CINZEL}>Relève : qui entre ?</p>
          <div className="relief-pick-row">
            {(game.players[currentPlayer].hand||[]).map((k,i)=>(
              <button key={k.id||i} type="button" onClick={()=>resolveRelief(i)} data-relief-card={i} className="shrink-0 rounded-xl active:scale-95 transition-transform"><CardFace card={k} small compact/></button>
            ))}
            <button type="button" onClick={()=>{setReliefTarget(null);setTargeting(null)}} title="Annuler" className="shrink-0 self-center w-11 h-11 rounded-xl border-2 border-indigo-400/70 bg-gradient-to-br from-indigo-950 to-indigo-800 flex items-center justify-center"><Sign name="cross" size={15}/></button>
          </div>
        </div>
      )}
      {/* (a match by correspondence is left as it is: it waits in its room) */}
      <BackButton onClick={()=>{game.winner||game.corr||game.puzzle||game.tutorial?onHome():setConfirmQuit(true)}} compact className="game-top absolute left-3 z-10">{game.puzzle?'Défis':'Menu'}</BackButton>
      {game.puzzle&&puzzle&&(
        <p className="puzzle-chip game-top" data-puzzle-chip={puzzle.state}>
          <Emblem name="puzzle" size={15} className="shrink-0"/><span style={CINZEL}>{puzzle.label}</span>
        </p>
      )}
      {game.corr&&!game.winner&&(
        <div className="corr-chip game-top" data-corr-chip={myPlayer===currentPlayer?'mine':'theirs'}>
          <Emblem name="hourglass" size={17}/><span style={CINZEL}>Correspondance</span>
          {myPlayer!==currentPlayer&&<small>Vous pouvez quitter : vous serez prévenu quand ce sera à vous.</small>}
        </div>
      )}
      {idle&&!game.winner&&!versus&&!toss&&<IdleChip key={idle.since} idle={idle} myPlayer={myPlayer} soundEnabled={soundEnabled}/>}
      {game.campaign&&!game.winner&&<CampaignChip game={game} feats={campaignFeats} soundEnabled={soundEnabled}/>}
      {versus&&<CampaignVersus game={game} stage={stage} pseudo={pseudo} soundEnabled={soundEnabled} onDone={()=>setVersus(false)}/>}
      {toss&&!versus&&<CoinToss first={firstSeat(game)} myPlayer={myPlayer} isAI={isAI} pseudo={pseudo} opponent={opponent} soundEnabled={soundEnabled} onDone={()=>setToss(false)}/>}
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
      {confirmEnd&&!endReq&&(
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/70 backdrop-blur-sm px-4">
          <div className="wood-btn rounded-2xl p-5 max-w-sm w-full flex flex-col gap-3 text-center">
            <h3 className="text-amber-200 font-black text-lg" style={CINZEL}>Proposer la fin de la partie ?</h3>
            <p className="text-slate-200 text-sm leading-relaxed">Si {myPlayer==null?`le Joueur ${currentPlayer===1?2:1}`:nameOf(myPlayer===1?2:1).replace(/^L'/,"l'")} accepte, la partie s'arrête et le camp dont les cartes gardent le plus de points (main et plateau) l'emporte ; à égalité de points, la partie est nulle.</p>
            <p className="text-amber-100 text-sm font-bold">{endSide(1)} · {endSide(2)}<br/><span className="text-amber-300/90 font-normal">Résultat actuel : {endOutcome}</span></p>
            <p className="text-slate-400 text-xs leading-relaxed">En cas de refus, la partie continue. Dans tous les cas, {QUIET_TURNS_LIMIT} tours de suite sans aucune attaque la terminent de la même façon.</p>
            <div className="flex items-center gap-2 mt-1">
              <MedBtn onClick={()=>setConfirmEnd(false)} color="#a89484" className="flex-1 justify-center">Annuler</MedBtn>
              <MedBtn onClick={()=>{setConfirmEnd(false);onRequestEnd()}} color="#7cb87c" className="flex-1 justify-center">Proposer</MedBtn>
            </div>
          </div>
        </div>
      )}
      {endReq&&!game.winner&&(
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/70 backdrop-blur-sm px-4" data-end-request={iAskedEnd?'sent':'received'}>
          <div className="wood-btn rounded-2xl p-5 max-w-sm w-full flex flex-col gap-3 text-center screen-enter">
            <h3 className="text-amber-200 font-black text-lg" style={CINZEL}>Fin de partie proposée</h3>
            {iAskedEnd
              ?<p className="text-slate-200 text-sm leading-relaxed">Demande envoyée. En attente de la réponse de {nameOf(endReq.by===1?2:1).replace(/^L'/,"l'")} <span className="thinking-dots" aria-hidden="true"><i/><i/><i/></span></p>
              :<p className="text-slate-200 text-sm leading-relaxed">{myPlayer==null?`Le Joueur ${endReq.by} propose d'arrêter la partie ici. Joueur ${endReq.by===1?2:1}, acceptez-vous ?`:`${nameOf(endReq.by)} propose d'arrêter la partie ici. Acceptez-vous ?`}</p>}
            <p className="text-amber-100 text-sm font-bold">{endSide(1)} · {endSide(2)}<br/><span className="text-amber-300/90 font-normal">Si la demande est acceptée : {endOutcome}</span></p>
            {!iAskedEnd&&<p className="text-slate-400 text-xs leading-relaxed">Si vous refusez, la partie continue. Dans tous les cas, {QUIET_TURNS_LIMIT} tours de suite sans aucune attaque la terminent de la même façon.</p>}
            {iAskedEnd
              ?<MedBtn onClick={onCancelEnd} color="#a89484" className="justify-center mt-1">Retirer la demande</MedBtn>
              :(
                <div className="flex items-center gap-2 mt-1">
                  <MedBtn onClick={()=>onAnswerEnd(false)} color="#ef4444" className="flex-1 justify-center">Refuser</MedBtn>
                  <MedBtn onClick={()=>onAnswerEnd(true)} color="#7cb87c" className="flex-1 justify-center">Accepter</MedBtn>
                </div>
              )}
          </div>
        </div>
      )}
      {syncError&&(
        <div className="fixed top-0 left-0 right-0 z-30 bg-red-900/95 text-red-100 text-xs text-center pb-1.5 px-10" style={{paddingTop:'calc(0.375rem + var(--safe-top))'}}>
          Synchronisation en ligne interrompue : {syncError}
        </div>
      )}
      <div ref={gameInnerRef} className={`game-inner relative flex flex-col items-center ${compact?"gap-2 pt-1 pb-2":"gap-3 py-4"} px-2`} style={{zoom:gameScale,transformOrigin:'top center'}}>
        {guide&&<GuidePointer point={guidePoint(guide)} root={gameInnerRef} scale={gameScale} hold={!!zoomedCard||!!drag||!isMyTurn}/>}

        {/* Top hand — Player 2, unless a Player 1 viewer is flipped to the bottom.
            In the training match the master-at-arms speaks there instead. */}
        {guide?<GuidePanel guide={guide}/>:flip
          ?renderHand(2,currentPlayer===2&&isMyTurn&&actionsLeft.placement>0&&!targeting&&!isAI,true)
          :renderHand(1,currentPlayer===1&&isMyTurn&&actionsLeft.placement>0&&!targeting,true)}

        {/* Board + controls */}
        <div className={`game-board-area flex flex-col items-center ${compact?'gap-1.5':'gap-2'}`}>
          <div className="flex gap-2 bg-black/40 border border-amber-900/40 rounded-full px-2 py-1">
            {/* keyed by their count: a counter that changes (an order spent, or
                all three refilled when the turn passes) remounts and pops */}
            {/* (lit only while a card can really come down: none in hand, or no free cell in the camp, and it is not) */}
            <span key={`p${actionsLeft.placement}`} data-pose={canPlace?'open':'closed'} className={`${badge('Pose',canPlace?actionsLeft.placement:0,'green')} pill-pop`} style={CINZEL}>Pose {actionsLeft.placement}</span>
            <span key={`m${actionsLeft.moves}`} className={`${badge('Dépl',actionsLeft.moves,'yellow')} pill-pop`} style={CINZEL}>Dépl {actionsLeft.moves}</span>
            <span key={`a${actionsLeft.attack}`} className={`${badge('Att',actionsLeft.attack,'red')} pill-pop`} style={CINZEL}>Att {actionsLeft.attack}</span>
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
                        <Sign name="down" size={compact?12:16}/>
                      </button>
                    ))}
                  </div>
                ):<div/>}
                {showArrows?(
                  <div className={`flex flex-col ${gapCls} ${compact?'py-1.5':'py-2.5'}`}>
                    {order.map(r=>(
                      <button key={r} onClick={()=>handleElementArrow('row',r)} title="Couvrir cette ligne"
                        className={arrowBtn} style={{width:arrowThick,height:cellPx}}>
                        <Sign name="right" size={compact?12:16}/>
                      </button>
                    ))}
                  </div>
                ):<div/>}
                <div ref={boardRef} className={`grid grid-cols-5 ${compact?'gap-1 p-1.5':'gap-1.5 p-2.5'} rounded-2xl border transition-all ${targeting?'border-purple-600/60 shadow-[0_0_20px_rgba(147,51,234,0.2)]':'border-amber-900/40'} ${boardShake?(boardShake.boxed?'anim-board-quake relative':boardShake.final?'board-final':'anim-board-shake'):''}`}
                  style={{backgroundImage:'url(/images/plateau.jpg)',backgroundSize:'cover',backgroundPosition:'center'}}>
                  {boardShake?.boxed&&<div key={boardShake.id} className="board-blast-flash" aria-hidden="true"/>}
                  {order.map(r=>order.map(c=>(
                    <Cell key={`${r}-${c}`} r={r} c={c} card={board[r][c]} currentPlayer={currentPlayer} actionsLeft={actionsLeft} myPlayer={myPlayer}
                      onDragStart={handleDragStart} onDrop={handleDrop} onCellClick={handleCellClick} onZoom={setZoomedCard} onCardTap={handleCardClick}
                      highlight={(pivotSel&&pivotSel.r===r&&pivotSel.c===c)||(switchTarget&&switchTarget.r===r&&switchTarget.c===c)}
                      mustMove={!!mustMoveKeys?.has(`${r},${c}`)} guide={guideCells?.[`${r},${c}`]||null}
                      fx={anims[`${r},${c}`]} ghost={ghosts[`${r},${c}`]} violent={!!violentKeys[`${r},${c}`]} refused={refused?.key===`${r},${c}`?refused.id:0}
                      targeting={targeting} pushSource={pushSource} game={game} onBoardTouchStart={handleTouchStart} compact={compact} flip={flip}/>
                  )))}
                </div>
              </div>
            )
          })()}
          {/* One line of text at a time here (the hands below have little room
              to give): the answer to a refused order takes the place of the
              standing warning for the 3 seconds it is shown. */}
          {notice?(
            <span key={notice.id} data-notice className="pill-pop text-xs font-bold text-center px-2.5 py-1 rounded-xl bg-black/65 border border-amber-500/70 text-amber-200 max-w-[22rem] leading-snug"><Signed text={notice.text}/></span>
          ):doomedCount>0&&isMyTurn&&!(isAI&&currentPlayer===2)&&(
            <span data-doomed={doomedCount} className="pill-pop text-xs font-bold text-center px-2.5 py-1 rounded-xl bg-black/65 border border-red-500/70 text-red-200 max-w-[22rem] leading-snug">
              {doomedWalled
                ?(doomedCount>1?'Vos derniers régiments sont emmurés (plus aucune case libre autour d\'eux) : ils seront éliminés à la fin de ce tour'+((game.powerCardHand?.[currentPlayer]||[]).includes('recall')?', sauf si vous en rappelez un en main.':'.'):'Votre dernier régiment est emmuré (4 côtés bloqués) : il sera éliminé à la fin de ce tour.')
                :`${doomedCount>1?`${doomedCount} régiments encerclés : ils seront éliminés`:'Régiment encerclé : il sera éliminé'} à la fin de ce tour, sauf si vous détruisez ou repoussez un régiment qui l'enferme.`}
              {(game.powerCardHand?.[currentPlayer]||[]).some(k=>k==='breach'||k==='oath')&&<span className="block">Une Brèche ou un Serment peut encore changer cela.</span>}
            </span>
          )}
          {quietLeft!=null&&quietLeft<=QUIET_WARN&&(
            <span key={quietLeft} data-quiet-left={quietLeft} className={`pill-pop text-xs font-bold px-2.5 py-0.5 rounded-full bg-black/55 border ${quietLeft<=3?'border-red-500/70 text-red-300':'border-amber-600/60 text-amber-200'}`}
              title={`${QUIET_TURNS_LIMIT} tours de suite sans attaque terminent la partie : le camp dont les cartes gardent le plus de points l'emporte.`}>
              Sans attaque, fin de partie dans {quietLeft} tour{quietLeft>1?'s':''}
            </span>
          )}
          <div className="flex items-center gap-3 flex-wrap justify-center">
            <span className={`text-sm font-bold drop-shadow-[0_1px_3px_rgba(0,0,0,0.9)] ${currentPlayer===1?'text-blue-400':'text-red-400'}`} style={CINZEL}>
              Tour — {game.puzzle&&currentPlayer===2?'fin du tour':isAI&&currentPlayer===2?<span className="inline-flex items-center gap-1.5">{!opponent?.pseudo&&<Emblem name="automaton" size={20} className="inline"/>} {opponent?.pseudo?`${opponent.pseudo} réfléchit`:'IA réfléchit'} <span className="thinking-dots" aria-hidden="true"><i/><i/><i/></span></span>:`Joueur ${currentPlayer}`}
              {!isAI&&myPlayer&&myPlayer!==currentPlayer&&<span className="text-slate-500 font-normal ml-2">(en attente…)</span>}
            </span>
            {isMyTurn&&canUndo&&!targeting&&!(isAI&&currentPlayer===2)&&(
              <MedBtn onClick={onUndo} color="#a89484" icon={<Sign name="refresh" size={11}/>} className="!px-2 !py-1 !text-xs" title="Annuler votre dernière action">{getLang()==='fr'?'Annuler':<span data-i18n-skip>{t('Annuler le coup')}</span>}</MedBtn>
            )}
            {isMyTurn&&!targeting&&!(isAI&&currentPlayer===2)&&(
              <span data-end-turn="" className={guideEnd?'guide-ring':undefined}>
                <MedBtn onClick={onEndTurn} disabled={!canEndTurn||(!!guide&&!guideEnd)}
                  title={endBlocker||undefined}
                  color="#7cb87c" className="!px-3.5 !py-1.5 !text-sm">Fin du tour</MedBtn>
              </span>
            )}
            {isMyTurn&&!canEndTurn&&!guide&&!targeting&&!(isAI&&currentPlayer===2)&&(
              <span data-end-blocker className="text-amber-400/80 text-xs text-center drop-shadow-[0_1px_3px_rgba(0,0,0,0.9)]">{endBlocker}</span>
            )}
            {!game.puzzle&&!game.tutorial&&isMyTurn&&!targeting&&!(isAI&&currentPlayer===2)&&(
              endRefusedNow
                ?<span className="text-amber-400/90 text-xs drop-shadow-[0_1px_3px_rgba(0,0,0,0.9)]">Fin de partie refusée.</span>
                :<MedBtn onClick={()=>{const why=endRequestRefusal(game);if(why)tell(why);else setConfirmEnd(true)}} disabled={endRequestRefusal(game)===''} color="#a89484" icon={<Emblem name="handshake" size={17}/>}
                  className={`!px-2 !py-1 !text-xs${canRequestEnd(game)?'':' opacity-55'}`} data-end-ask={canRequestEnd(game)?'open':'closed'}
                  title={endRequestRefusal(game)||"Proposer à l'adversaire d'arrêter la partie : le camp dont les cartes gardent le plus de points l'emporte."}>Proposer la fin</MedBtn>
            )}
            {!game.puzzle&&!game.tutorial&&!(isAI&&currentPlayer===2)&&(
              confirmSurrender?(
                <span className="flex items-center gap-1.5">
                  <span className="text-slate-300 text-xs drop-shadow-[0_1px_3px_rgba(0,0,0,0.9)]">Capituler ?</span>
                  <MedBtn onClick={()=>{onSurrender(myPlayer??currentPlayer);setConfirmSurrender(false)}} color="#ef4444" className="!px-2 !py-1 !text-xs">Oui</MedBtn>
                  <MedBtn onClick={()=>setConfirmSurrender(false)} color="#a89484" className="!px-2 !py-1 !text-xs">Non</MedBtn>
                </span>
              ):(
                <MedBtn onClick={()=>setConfirmSurrender(true)} color="#a89484" icon={<Emblem name="surrender" size={16}/>} className="!px-2 !py-1 !text-xs">Cap.</MedBtn>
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

// One way of playing, as a row of the main menu: an emblem, the name, one line
// saying what it is, and where the tap leads (an arrow, or a padlock when it
// first goes through the login). Every row is a wood plank like the other
// buttons of the app, its emblem a round one (.wood-disc); `primary` is the
// larger plank, the one obvious thing to press. `tag` is a short status next
// to the name (the AI level in use).
function ModeCard({onClick, icon, color, title, desc, tag, locked=false, primary=false, delay}){
  return(
    <button onClick={onClick} data-mode-card={locked?'locked':'open'}
      className={`mode-card ${primary?'mode-card-primary':''} wood-btn menu-fade-up w-full flex items-center gap-3 text-left rounded-xl select-none cursor-pointer`}
      style={{animationDelay:delay,'--accent':locked?'#94a3b8':color}}>
      <span className="mode-card-icon wood-disc shrink-0 flex items-center justify-center">{icon}</span>
      <span className="flex-1 min-w-0">
        <span className="flex items-center gap-2">
          <span className="mode-card-title truncate" style={CINZEL}>{title}</span>
          {tag&&<span className="mode-card-tag shrink-0" style={CINZEL}>{tag}</span>}
        </span>
        <span className="mode-card-desc block">{desc}</span>
      </span>
      {locked?<Emblem name="lock" size={20} className="mode-card-arrow shrink-0"/>:<Sign name="right" size={17} className="mode-card-arrow shrink-0"/>}
    </button>
  )
}

// Unified "back" button — same look on every screen (menu, deck builder, in-game, etc.)
// A long page of text scrolls under what is pinned to the top (the sound, the
// bell): a band of the page's own dark stands there, so that the lines go
// under it instead of under the buttons. The page's back button is raised
// over the band (.over-fade), which it meets while the page is at its top.
function TopFade(){return <div className="top-fade" aria-hidden="true"/>}
function BackButton({onClick, children='Menu', compact=false, disabled=false, className=''}){
  return(
    <button onClick={onClick} disabled={disabled}
      className={`wood-btn inline-flex items-center gap-2 rounded-lg select-none ${disabled?'opacity-40 cursor-not-allowed':'cursor-pointer'} ${compact?'px-2.5 py-1.5 text-xs':'px-4 py-2 text-sm'} ${className}`}
      style={{...CINZEL, letterSpacing:'0.06em', color:'#e8c766',
        textShadow:'0 1px 2px rgba(0,0,0,0.85)'}}>
      <Emblem name="house" size={compact?18:22}/><span>{children}</span>
    </button>
  )
}

// Small medieval-styled action button reused across the Deck Builder
// (`short`: a price the balance does not reach. The button stays alive, a
// little dimmed, and its tap opens CoinShortfall rather than doing nothing.)
function MedBtn({onClick, icon, color='#c9a020', children, className='', disabled=false, short=false, title, as='button', ...rest}){
  const Tag = as
  // Long labels wrapping to two lines were getting crowded against the
  // wood-plank artwork's beveled top/bottom edge at the default padding —
  // shrink the font and add vertical breathing room once text crosses a
  // rough single-line comfortable length.
  const long=typeof children==='string'&&children.length>16
  return(
    <Tag onClick={onClick} title={title} disabled={as==='button'?disabled:undefined} data-short={short&&!disabled?'':undefined} {...rest}
      className={`wood-btn inline-flex items-center justify-center gap-2 rounded-lg select-none ${disabled?'opacity-40 cursor-not-allowed':short?'btn-short cursor-pointer':'cursor-pointer'} ${className}`}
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

// `active`: this tab is the screen being looked at (lit, and marked for
// screen readers), so the bar also says where you are.
function MenuIconBtn({onClick, icon, label, color, delay, title, active=false}){
  return(
    <button onClick={onClick} title={title} aria-current={active?'page':undefined}
      className={`nav-tab ${active?'nav-tab-active':''} menu-fade-up flex-1 min-w-0 flex flex-col items-center gap-1 py-2 rounded-lg transition-all duration-200 hover:scale-110 active:scale-90 select-none cursor-pointer`}
      style={{animationDelay:delay,'--tab':color}}>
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
// always reachable without scrolling — like a native app's tab bar: it sits
// against the bottom edge, across the whole width (`.bottom-nav` in index.css,
// which also keeps the tabs clear of the system gesture area).
// `active` names the tab of the screen that renders the bar: 'play', 'decks',
// 'booster', 'shop', 'social' or 'account'.
function BottomNav({onPlay,onDeckBuilder,onBooster,onAccount,onShop,onSocial,unreadCount=0,user,className='',active}){
  return(
    <nav aria-label="Navigation principale" className={`bottom-nav ${className}`}>
      <div className="bottom-nav-row">
      <MenuIconBtn onClick={onPlay}    icon={<Emblem name="shield" size={28}/>}    label="Jouer" color="#7cb87c" active={active==='play'}/>
      {user
        ?<MenuIconBtn onClick={onDeckBuilder} icon={<Emblem name="cards" size={28}/>} label="Decks" color="#34d399" active={active==='decks'}/>
        :<MenuIconBtn onClick={onAccount} icon={<Emblem name="lock" size={26}/>} label="Decks" color="#64748b" title="Connexion requise"/>
      }
      {user
        ?<MenuIconBtn onClick={onBooster} icon={<Emblem name="pack" size={30}/>} label="Booster" color="#f472b6" active={active==='booster'}/>
        :<MenuIconBtn onClick={onAccount} icon={<Emblem name="lock" size={26}/>} label="Booster" color="#64748b" title="Connexion requise"/>
      }
      <MenuIconBtn onClick={onShop}    icon={<Emblem name="stall" size={28}/>}    label="Boutique" color="#f59e0b" active={active==='shop'}/>
      {user
        ?<MenuIconBtn onClick={onSocial} icon={<Emblem name="handshake" size={28}/>} label="Amis" color="#c084fc" active={active==='social'}/>
        :<MenuIconBtn onClick={onAccount} icon={<Emblem name="lock" size={26}/>} label="Amis" color="#64748b" title="Connexion requise"/>
      }
      <MenuIconBtn onClick={onAccount} icon={<Emblem name="portrait" size={28}/>} label={user?'Compte':'Connexion'} color="#38bdf8" title={user?(user.displayName||user.email):undefined} active={active==='account'}/>
      </div>
    </nav>
  )
}

// Small fixed coin balance badge, reused on any screen where coins are earned/spent.
// Sits below the sound toggle (also fixed top-right) so the two never overlap.
// It is also where earned coins fly to (src/coinFx.js looks it up through
// data-coin-badge): the number shown is the real balance MINUS whatever is
// still in the air, so it climbs coin by coin as they land instead of jumping
// to the new total before the first one has left.
// `raised` lifts it above a full-screen sequence that awards coins (the booster
// opening), so that the flight still has somewhere visible to land.
function CoinBadge({coins,onClick,raised=false}){
  const held=useCoinsInFlight()
  const delta=useCoinDelta()
  const target=Math.max(0,coins-held)
  const[displayCoins,setDisplayCoins]=useState(target)
  const[pulse,setPulse]=useState(false)
  const shownRef=useRef(target)
  const prevRef=useRef({coins,held})
  const rafRef=useRef(0)
  const pulseTimerRef=useRef(null)
  const show=v=>{shownRef.current=v;setDisplayCoins(v)}
  useEffect(()=>{
    const prev=prevRef.current
    prevRef.current={coins,held}
    // A flight has just been registered: its matching balance update can land
    // in a later render (the two are not always batched together), and the
    // number must not dip by the reward in between, so this change is ignored.
    if(held>prev.held)return
    if(target===shownRef.current)return
    cancelAnimationFrame(rafRef.current)
    // A coin landing: step straight to the new value. Each landing is already
    // its own little animation (see bumpBadge in coinFx.js); easing toward a
    // target that moves again 40ms later would only make the count lag.
    if(held<prev.held&&coins===prev.coins){show(target);return}
    // Anything else (a purchase, a sale with no badge in sight, a trade synced
    // from the cloud) counts up or down smoothly with a pulse.
    const from=shownRef.current,start=performance.now(),duration=600
    setPulse(false);requestAnimationFrame(()=>setPulse(true)) // restart the animation even if it's already mid-run
    const step=now=>{
      const p=Math.min(1,(now-start)/duration)
      show(Math.round(from+(target-from)*(1-Math.pow(1-p,3))))
      if(p<1)rafRef.current=requestAnimationFrame(step)
    }
    rafRef.current=requestAnimationFrame(step)
    // In a ref, not an effect cleanup: the cleanup would also run on the next
    // change this effect ignores, cancelling the timer and leaving the pulse
    // class (which replaces the idle bob) stuck on the badge.
    clearTimeout(pulseTimerRef.current)
    pulseTimerRef.current=setTimeout(()=>setPulse(false),650)
  },[coins,held])
  useEffect(()=>()=>{cancelAnimationFrame(rafRef.current);clearTimeout(pulseTimerRef.current)},[])
  return(
    <button onClick={onClick} title={onClick?(storeAvailable()?'Obtenir des pièces':'Boutique'):undefined} data-coin-badge
      className={`wood-btn fixed top-14 right-3 ${raised?'z-[45]':'z-20'} flex items-center gap-1.5 px-3 py-1.5 rounded-lg ${onClick?'cursor-pointer':'cursor-default'} ${pulse?'coin-badge-pulse':''}`}
      style={{color:'#fbbf24',top:'calc(3.5rem + var(--safe-top))'}}>
      <span data-coin-icon className={`inline-flex ${pulse?'coin-flip':''}`}><Emblem name="coin" size={18}/></span>
      <span className="font-bold text-sm tabular-nums" style={CINZEL}>{displayCoins}</span>
      {onClick&&storeAvailable()&&<span className="coin-badge-plus" aria-hidden="true" data-i18n-skip="">+</span>}
      {delta&&<span key={delta.id} className={`coin-delta ${delta.amount>0?'coin-delta-gain':'coin-delta-spend'}`} style={CINZEL}>{delta.amount>0?'+':'−'}{Math.abs(delta.amount)}</span>}
    </button>
  )
}

// Is a booster waiting to be opened? The account's record is asked as well as
// this device's (today's may have been opened on another phone), and nothing
// is announced before it answers: a "ready" that turns out false on the
// Booster screen would be worse than no hint at all.
function useBoosterReady(user,freeBoosters){
  const[ready,setReady]=useState(false)
  useEffect(()=>{
    if(!user){setReady(false);return}
    if(freeBoosters>0){setReady(true);return}
    let cancelled=false
    const local=loadLastBoosterAt()
    loadCloudLastBooster(user.uid)
      .then(cloud=>{if(!cancelled)setReady(msUntilNextBooster(Math.max(local,cloud||0))<=0)})
      .catch(()=>{if(!cancelled)setReady(false)})
    return()=>{cancelled=true}
    // eslint-disable-next-line react-hooks/exhaustive-deps
  },[user?.uid,freeBoosters])
  return ready
}
// The menu answers three questions from top to bottom: who is playing (the
// profile strip), what can be played (one row per mode, the Solo match first
// and largest, each with a line of explanation), and what else is worth a look
// right now (the rules, a booster ready to open). The bottom bar stays the way
// to the other sections.
function MenuScreen({onExpedition,run=null,runs=null,onChallenges,challengesDue=0,challengeDesc='',corrDue=0,onCorr,onLocal,onAI,onOnline,onCampaign,campaign,onPlay,onDeckBuilder,onAccount,onBooster,onShop,onSocial,onRules,unreadCount,user,coins,stats,xpBonus=0,aiLevel,freeBoosters=0,progress,onQuests,overlay=false}){
  const level=aiLevelInfo(aiLevel)
  // the campaign plank: how far along, and who is next
  const campStars=totalStars(campaign),campNext=nextStage(campaign)
  const campDesc=campNext
    ?`Chapitre ${chapterById(campNext.chapter).num} · Prochain duel : ${campNext.name}`
    :campStars<TOTAL_STARS?`Charte retrouvée · encore ${plural(TOTAL_STARS-campStars,'étoile')} à décrocher`:'Charte retrouvée, toutes les étoiles sont à vous'
  const boosterReady=useBoosterReady(user,freeBoosters)
  const rank=user?computeLevel(stats,xpBonus):null
  const pseudo=user?(user.displayName||'Joueur'):null
  return(
    <div className="bg-charta menu-screen relative flex flex-col items-center gap-4 px-4 overflow-x-hidden overflow-y-auto">

      {/* (`overlay`: the quests or a chest are open over the menu; the balance their coins fly into stays above them) */}
      <CoinBadge coins={coins} onClick={overlay?undefined:coinsDoor(onShop)} raised={overlay}/>
      <div className="menu-embers" aria-hidden="true">
        {MENU_EMBERS.map((e,i)=>(
          <span key={i} className="menu-ember" style={{
            left:`${e.left}%`, width:e.size, height:e.size,
            animationDuration:`${e.duration}s`, animationDelay:`${e.delay}s`,
            '--drift':`${e.drift}px`,
          }}/>
        ))}
        {/* Inside the clipped layer: its pulse scales past the screen, which
            would otherwise make the menu scroll by a few pixels. */}
        <div className="menu-vignette-pulse"/>
      </div>

      <div className="relative z-10 flex-1 flex flex-col items-center justify-center gap-5 sm:gap-6 w-full">
        <div className="text-center menu-fade-up" style={{animationDelay:'0s'}}>
          <h1 className="charta-title menu-title font-black tracking-wide leading-tight"
            style={{...CINZEL_DEC,
              background:'linear-gradient(115deg,#7a5c0a 0%,#ffe566 20%,#fff8dc 32%,#ffe566 44%,#c9a020 60%,#7a5c0a 100%)',
              backgroundSize:'250% auto',
              WebkitBackgroundClip:'text',WebkitTextFillColor:'transparent'}}>
            Charta Logica
          </h1>
          <p className="inline-block mt-1.5 px-3 py-1 rounded-full text-slate-100 text-[12px] sm:text-sm tracking-[0.06em] bg-black/45 border border-amber-700/40 shadow-[0_2px_10px_rgba(0,0,0,0.5)]"
            style={CINZEL}>Jeu de cartes tactique · 2 joueurs</p>
        </div>

        <div className="flex flex-col gap-2.5 w-full max-w-[22rem]">
          {/* Who is playing: the account and its progress, or what logging in unlocks. */}
          <button onClick={onAccount} data-menu-profile={user?'user':'guest'}
            className="menu-profile wood-btn menu-fade-up w-full flex items-center gap-2.5 text-left rounded-xl select-none cursor-pointer" style={{animationDelay:'0.04s'}}>
            <span className="menu-profile-avatar wood-disc shrink-0 flex items-center justify-center" style={CINZEL}>
              {user?pseudo.charAt(0).toUpperCase():<Sign name="login" size={14}/>}
            </span>
            {user?(
              <>
                <span className="flex-1 min-w-0 text-slate-100 text-sm font-bold truncate" style={CINZEL}>{pseudo}</span>
                <span className="shrink-0 flex items-center gap-1.5">
                  <span className="text-amber-300 text-xs font-bold whitespace-nowrap" style={CINZEL}>Niv. {rank.level}</span>
                  <span className="menu-profile-bar" role="img" aria-label={`Progression vers le niveau ${rank.level+1} : ${Math.round(rank.progress*100)} %`}>
                    <i style={{width:`${Math.round(rank.progress*100)}%`}}/>
                  </span>
                </span>
              </>
            ):(
              <>
                <span className="flex-1 min-w-0 leading-tight">
                  <span className="block text-slate-100 text-[13px] font-bold" style={CINZEL}>Vous jouez en invité</span>
                  <span className="block text-slate-300 text-[11px]">{signupAvailable()?`Créez votre compte : ${WELCOME_BOOSTERS} boosters offerts`:'Connectez-vous pour garder vos cartes et jouer en ligne'}</span>
                </span>
                <Sign name="right" size={15} className="shrink-0 text-sky-300"/>
              </>
            )}
          </button>

          <FirstSteps user={user} campaign={campaign} boosterReady={boosterReady} onAccount={onAccount} onBooster={onBooster} onDeckBuilder={onDeckBuilder} onCampaign={onCampaign}/>
          {/* What is worth doing today: the quests of the day and the chests
              (QuestsDialog), with a dot as soon as a reward is waiting. */}
          {user&&progress&&(()=>{
            const list=progress.quests.list,waiting=pendingCount(progress)
            const done=list.filter(questDone).length,left=Math.max(1,CHEST_WINS-progress.chest.wins)
            return(
              <button onClick={onQuests} data-menu-quests data-pending={waiting} className="menu-tile wood-btn menu-fade-up w-full" style={{animationDelay:'0.06s','--accent':'#34d399'}}>
                <span className="menu-tile-disc wood-disc"><Emblem name="notice" size={28}/></span>
                <span className="flex-1 min-w-0">
                  <span className="menu-tile-title" style={CINZEL}>Quêtes du jour</span>
                  <span className="menu-tile-desc">{waiting>0?`${plural(waiting,'récompense')} à récupérer`:`${done}/${list.length} terminées · coffre dans ${plural(left,'victoire')}`}</span>
                </span>
                <span className="quest-pips" aria-hidden="true">{list.map(q=><i key={q.id} className={q.claimed?'quest-pip-claimed':questDone(q)?'quest-pip-done':''}/>)}</span>
                {waiting>0&&<span className="menu-tile-dot" aria-hidden="true"/>}
              </button>
            )
          })()}
          {/* A match by correspondence where it is this player's turn. */}
          {corrDue>0&&(
            <button onClick={onCorr} data-menu-corr={corrDue} className="menu-tile wood-btn menu-fade-up w-full" style={{animationDelay:'0.062s','--accent':'#c084fc'}}>
              <span className="menu-tile-disc wood-disc"><Emblem name="hourglass" size={28}/></span>
              <span className="flex-1 min-w-0">
                <span className="menu-tile-title" style={CINZEL}>Parties par correspondance</span>
                <span className="menu-tile-desc">À vous de jouer dans {plural(corrDue,'partie')}</span>
              </span>
              <span className="menu-tile-dot" aria-hidden="true"/>
            </button>
          )}
          {/* The challenges (ChallengesScreen): problem of the day, event of the week, tower, achievements. */}
          <button onClick={onChallenges} data-menu-challenges data-pending={challengesDue} className="menu-tile wood-btn menu-fade-up w-full" style={{animationDelay:'0.066s','--accent':'#fbbf24'}}>
            <span className="menu-tile-disc wood-disc"><Emblem name="tower" size={28}/></span>
            <span className="flex-1 min-w-0">
              <span className="menu-tile-title" style={CINZEL}>Défis et succès</span>
              <span className="menu-tile-desc">{challengeDesc}</span>
            </span>
            {challengesDue>0&&<span className="menu-tile-dot" aria-hidden="true"/>}
          </button>
          <h2 className="menu-section menu-fade-up" style={{...CINZEL,animationDelay:'0.07s'}}>Choisir une partie</h2>
          <ModeCard primary onClick={onCampaign} icon={<Emblem name="scroll" size={32}/>} color="#fde68a" delay="0.10s"
            title="Campagne" tag={<span data-menu-campaign={campStars}>{campStars}/{TOTAL_STARS} étoiles</span>} desc={campDesc}/>
          {/* The Expedition (ExpeditionScreen): a road of three acts with a troop of its own. */}
          <ModeCard onClick={onExpedition} icon={<Emblem name="camp" size={32}/>} color="#fdba74" delay="0.115s"
            title="Expédition" tag={<span data-menu-run={run&&!run.over?run.act:'none'}>{run&&!run.over?`Acte ${RUN_ROMAN[run.act]}`:runs?.best?`Record : acte ${RUN_ROMAN[runs.best-1]}`:'Nouveau'}</span>}
            desc={run&&!run.over?'Votre troupe vous attend sur la route':'Une troupe de fortune, qui se refait d\'un combat à l\'autre'}/>
          <ModeCard onClick={onAI} icon={<Emblem name="automaton" size={30}/>} color="#fca5a5" delay="0.13s"
            title="Solo contre l'IA" tag={level?level.label:null} desc="Affrontez l'ordinateur, au niveau de votre choix"/>
          {user
            ?<ModeCard onClick={onOnline} icon={<Emblem name="raven" size={32}/>} color="#c084fc" delay="0.15s"
                title="Partie en ligne" desc="Un adversaire au hasard, ou un ami avec un code"/>
            :<ModeCard locked onClick={onAccount} icon={<Emblem name="raven" size={32}/>} color="#c084fc" delay="0.15s"
                title="Partie en ligne" desc="Connexion requise pour affronter d'autres joueurs"/>
          }
          <ModeCard onClick={onLocal} icon={<Emblem name="helmets" size={32}/>} color="#60a5fa" delay="0.20s"
            title="Partie locale" desc="Deux joueurs, chacun son tour sur cet écran"/>
          {/* Mode Aventure masqué du menu — la feature n'est pas complète, voir CLAUDE.md */}

          <div className="grid grid-cols-2 gap-2.5 mt-1">
            <button onClick={onRules} data-menu-tile="rules" className="menu-tile wood-btn menu-fade-up" style={{animationDelay:'0.25s','--accent':'#fbbf24'}}>
              <span className="menu-tile-disc wood-disc"><Emblem name="book" size={28}/></span>
              <span className="min-w-0">
                <span className="menu-tile-title" style={CINZEL}>Règles du jeu</span>
                <span className="menu-tile-desc">Comment jouer</span>
              </span>
            </button>
            <button onClick={user?onBooster:onAccount} data-menu-tile="booster" className="menu-tile wood-btn menu-fade-up" style={{animationDelay:'0.29s','--accent':user?'#f472b6':'#94a3b8'}}>
              {user?<span className="menu-tile-disc wood-disc"><Emblem name="pack" size={28}/></span>:<span className="menu-tile-disc wood-disc"><Emblem name="lock" size={24}/></span>}
              <span className="min-w-0">
                <span className="menu-tile-title" style={CINZEL}>Booster</span>
                <span className="menu-tile-desc">{!user?'Connexion requise':!boosterReady?'5 cartes par jour':freeBoosters>0||!progress?'Un booster vous attend':`Prêt : jour ${streakNext(progress).day}/${STREAK_REWARDS.length} de la série`}</span>
              </span>
              {boosterReady&&<span className="menu-tile-dot" aria-hidden="true"/>}
            </button>
          </div>
        </div>
      </div>

      <BottomNav active="play" onPlay={onPlay} onDeckBuilder={onDeckBuilder} onBooster={onBooster} onAccount={onAccount} onShop={onShop} onSocial={onSocial} unreadCount={unreadCount} user={user}/>
    </div>
  )
}
function RulesScreen({onBack,user,onPlay,onDeckBuilder,onBooster,onAccount,onShop,onSocial,unreadCount,onTutorial}){
  const S=[
    ['cards','Les cartes',`Chaque carte a un chiffre sur chacune de ses 8 faces (haut, bas, les côtés, et les diagonales). Un deck contient entre 1 et 10 cartes de votre collection, pour un total de ${DECK_MAX_POINTS} points maximum — le deck aléatoire, proposé en Solo et en partie locale, en contient entre 6 et ${DECK_MAX_CARDS}, avec un mélange de cartes faibles, moyennes et puissantes. La campagne et les parties en ligne se jouent avec un deck que vous avez construit. Vos cartes s'obtiennent en ouvrant des boosters depuis la page Booster ; les portraits s'y ajoutent aléatoirement (d'autres s'achètent dans la Boutique).`],
    ['board','Le plateau','On joue sur une grille de 5 cases sur 5. Les 4 coins sont bloqués : personne ne peut y poser de carte. En Solo et en ligne, votre camp est toujours affiché en bas de l\'écran et celui de votre adversaire en haut ; en Partie Locale, le Joueur 1 (bleu) est en haut et le Joueur 2 (rouge) en bas. Au début de chaque partie, un tirage à pile ou face désigne le camp qui joue le premier tour.'],
    ['bolt','Pendant votre tour','À chaque tour, vous pouvez poser une carte depuis votre main dans votre camp, donner jusqu\'à 2 déplacements (diagonales comprises) mais sur deux régiments différents — un même régiment ne bouge qu\'une fois par tour — et attaquer une fois une carte adverse juste à côté de la vôtre (seulement en haut, en bas, à gauche ou à droite, pas en diagonale). Vos pouvoirs spéciaux sont gratuits et ne comptent pas dans ces actions. Une action au moins est obligatoire à chaque tour : poser une carte, déplacer un régiment, attaquer ou jouer une carte de pouvoir. Le pivot sur place ne compte pas : le tour ne peut pas se terminer sur un simple pivot, et un pivot qui vous ôterait toute possibilité de jouer cette action est refusé. Si aucune de ces actions n\'est possible, vous pouvez passer votre tour.'],
    ['pw-switch','Pivot','À la place d\'avancer, un régiment peut utiliser son déplacement pour faire un quart de tour sur place, à gauche ou à droite : touchez votre régiment puis choisissez ↺ ou ↻. Cela compte comme son déplacement du tour (il ne pourra plus avancer), mais il peut toujours attaquer. L\'usure accumulée tourne avec la carte.'],
    ['duel','Le combat','Quand vous attaquez une carte voisine, vos deux cartes s\'affrontent sur les faces qui se touchent : chacune y perd 1 bille. Si un chiffre a plus d\'usure que sa valeur (il tombe sous zéro), la carte est détruite.'],
    ['shields','Le soutien','Au moment d\'une attaque, si un autre de vos régiments touche aussi le défenseur par un côté (jamais en diagonale) et a un angle en commun avec l\'attaquant, le côté engagé prend 2 billes au lieu d\'une. Exemple : vous attaquez par le nord, un régiment à l\'est ou à l\'ouest du défenseur soutient ; un régiment au sud, juste en face, ne soutient pas. L\'attaquant en prend toujours 1, le régiment qui soutient aucune. Pas de cumul : 2 billes au maximum.'],
    ['ring','L\'encerclement','Un régiment est encerclé quand ses 4 côtés sont bloqués par le bord du plateau, un Barrage, la forêt d\'un coin ou un régiment ennemi, ET qu\'au moins un de ces côtés est tenu par un régiment ennemi. Un seul suffit : un régiment coincé entre le bord, une forêt, un Barrage et un ennemi est encerclé. En revanche, s\'il touche un de ses propres alliés, il n\'y a pas d\'encerclement. Seuls les contacts haut/bas/gauche/droite comptent. Un régiment encerclé porte un anneau rouge : il ne peut plus se déplacer, mais il peut encore pivoter et attaquer. Il n\'est pas éliminé tout de suite : son propriétaire a un tour pour le libérer, en détruisant un régiment qui l\'enferme ou en le repoussant avec la carte Déplacement. S\'il est toujours encerclé à la fin de ce tour, il est éliminé sans combat. Exception pour une armée emmurée : quand un joueur n\'a plus de carte en main et que plus aucun de ses régiments n\'a de case libre sur un de ses côtés, tous ses régiments sont encerclés, même s\'ils se touchent entre eux et même sans aucun régiment ennemi. C\'est le cas d\'une dernière carte dont les 4 côtés sont bloqués, ou de deux régiments serrés l\'un contre l\'autre derrière des Barrages. On ne peut donc pas s\'abriter ainsi en passant son tour : il faut détruire ou repousser un régiment ennemi qui ferme l\'accès, et s\'il n\'y en a aucun, rien ne peut libérer ces régiments.'],
    ['runes','Les pouvoirs','En plus de vos cartes classiques, vous disposez de pouvoirs gratuits, à utiliser quand vous le souhaitez : vous commencez la partie avec 2 cartes Barrage (bloque définitivement une case vide du plateau), 1 carte Rotation (tourne n\'importe quel régiment, allié ou ennemi, vers l\'orientation de votre choix, demi-tour compris, sans consommer de déplacement) et 1 carte Déplacement (pousse une carte adverse vers une case adjacente vide). Un deck que vous avez construit peut emporter d\'autres cartes : dans le Deck Builder, choisissez ses quatre cartes action parmi ces trois-là, l\'Amplification (rend 1 point à chaque valeur entamée d\'un de vos régiments, sans dépasser sa valeur d\'origine) le Rappel (reprend en main un de vos régiments posés), la Brèche (retire un Barrage du plateau), le Serment (un de vos régiments ne peut plus être encerclé jusqu\'à la fin de votre prochain tour) et la Relève (échange un de vos régiments posés avec une carte de votre main).'],
    ['cauldron','L\'alchimie',`Sur la page Booster, sacrifiez des cartes de votre collection pour en améliorer une (${ALCHEMY_COST} pièces) : 2 communes + 1 peu commune pour tenter d'améliorer une carte peu commune, ou 2 communes + 2 peu communes + 1 rare pour une carte rare. Le résultat est garanti plus fort qu'avant (mais reste le plus souvent dans la même rareté), avec une chance non négligeable que la fusion échoue et détruise les cartes sacrifiées sans rien donner en retour.`],
    ['automaton','Face à l\'ordinateur','En mode Solo, votre adversaire est joué par une intelligence artificielle : elle pose, déplace, attaque et utilise ses pouvoirs toute seule.'],
    ['compass','Mode Aventure','Un mode Solo vs IA à règles modifiées : chaque carte reçoit un élément aléatoire (Eau, Feu, Terre ou Air), affiché dans son coin. Une carte ne peut être posée que sur une case vide d\'élément ou déjà marquée du même élément — une case dont l\'élément ne correspond pas reste interdite à la pose (mais pas au déplacement). Chaque tour, vous recevez une carte élément gratuite : choisissez une ligne ou une colonne entière du plateau, elle en sera marquée pour toutes les poses futures.'],
    ['hourglass','Temps de jeu en ligne',`En ligne, le joueur dont c'est le tour dispose de ${IDLE_LIMIT_MS/1000} secondes entre deux actions. S'il reste ce temps sans rien jouer, il perd la partie : un compte à rebours le prévient dans les ${IDLE_WARN_MS/1000} dernières secondes. Les parties par correspondance ne sont pas concernées.`],
    ['victory','Comment gagner','Dès qu\'un joueur n\'a plus aucune carte, ni en main ni sur le plateau, la partie s\'arrête et son adversaire remporte la victoire.'],
    ['dove','Fin de partie proposée',`À partir du tour ${END_REQUEST_FROM_TURN} (chaque camp a alors joué ${(END_REQUEST_FROM_TURN-1)/2} tours), vous pouvez, à votre tour, proposer d'arrêter la partie (une demande par tour). Si votre adversaire accepte, le camp dont les cartes gardent le plus de points, main et plateau réunis, l'emporte : chaque chiffre perdu au combat compte, et une carte détruite ne vaut plus rien. À égalité de points, la partie est nulle. S'il refuse, la partie continue. Attendre ne mène nulle part : à partir du même tour, ${QUIET_TURNS_LIMIT} tours de suite sans aucune attaque (${QUIET_TURNS_LIMIT/2} chacun) mettent fin à la partie de la même façon, que la fin ait été proposée ou non. Chaque attaque, d'un camp ou de l'autre, remet ce compte à zéro.`],
  ]
  return(
    <div className="relative min-h-screen">
      <div className="bg-charta fixed inset-0" aria-hidden="true"/>
      <TopFade/>
      <div className="relative scrollbar-hide min-h-screen overflow-y-auto pt-[calc(2rem+var(--safe-top))] pb-28 px-4 flex flex-col items-center">
        <div className="max-w-lg w-full">
          <BackButton onClick={onBack} className="mb-6 over-fade">Menu</BackButton>
          <h2 className="text-3xl font-black mb-5" style={{...CINZEL_DEC,background:'linear-gradient(to bottom,#ffe566,#c9a020)',WebkitBackgroundClip:'text',WebkitTextFillColor:'transparent',filter:'drop-shadow(0 1px 10px rgba(0,0,0,1))'}}>Règles du jeu</h2>
          {/* (the training match of a first launch, to be played again) */}
          {onTutorial&&(
            <div className="wood-btn rounded-xl p-3 mb-4 flex items-center gap-3" data-rules-tutorial="">
              <span className="guide-face"><img src={`/images/card/${TUTOR.portrait}`} alt=""/></span>
              <div className="flex-1 min-w-0 text-left">
                <p className="text-amber-200 font-black text-sm" style={CINZEL}>Partie d'entraînement</p>
                <p className="text-slate-300 text-xs leading-snug">Les règles apprises en jouant, en trois minutes.</p>
              </div>
              <MedBtn onClick={onTutorial} color="#7cb87c" className="!px-3 !py-1.5 !text-xs shrink-0">Jouer</MedBtn>
            </div>
          )}
          {S.map(([art,t,d])=>(
            <div key={t} className="rounded-xl p-4 mb-3 border border-amber-900/40" style={{background:'rgba(8,5,2,0.78)'}}>
              <h3 className="text-amber-300 font-bold mb-1 flex items-center gap-2" style={CINZEL}><Emblem name={art} size={28}/><span>{t}</span></h3>
              <p className="text-slate-300 text-sm leading-relaxed"><Signed text={d}/></p>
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
// (the texts themselves are in ./legal.js, which the build also writes as plain pages)

function LegalScreen({type,onBack,user,onPlay,onDeckBuilder,onBooster,onAccount,onShop,onSocial,unreadCount}){
  const isCgu=type==='cgu'
  const sections=isCgu?CGU_SECTIONS:PRIVACY_SECTIONS
  const title=isCgu?'Conditions Générales d\'Utilisation':'Politique de confidentialité'
  return(
    <div className="relative min-h-screen">
      <div className="bg-charta fixed inset-0" aria-hidden="true"/>
      <TopFade/>
      <div className="relative scrollbar-hide min-h-screen overflow-y-auto pt-[calc(2rem+var(--safe-top))] pb-28 px-4 flex flex-col items-center">
        <div className="max-w-lg w-full">
          <BackButton onClick={onBack} className="mb-6 over-fade">Menu</BackButton>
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
function CardEditor({card,onUpdate,onRemove,otherDecks,onMoveCard,onZoom,ownedSkins,onForge}){
  const isBooster=!!card.rarity
  const maxPoints=card.isCustomSlot?customCardCap(card):CARD_MAX_POINTS
  const pts=customCardPts(card),over=!isBooster&&pts>maxPoints
  const rarityTheme=isBooster?RARITY_THEME[card.rarity]:null
  function setVal(key,v){
    let n=Math.max(0,Math.min(9,Number(v)||0))
    // (the custom card stops at its cap: a face is raised as far as the cap allows)
    const was=card.values[key]||0
    if(card.isCustomSlot&&n>was)n=Math.max(was,Math.min(n,maxPoints-(pts-was)))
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
            <span className={`text-sm font-bold ${over?'text-red-400':'text-amber-300'}`}>{isBooster?`${pts} pts`:`${pts} / ${maxPoints} pts`}</span>
            {card.isCustomSlot&&<span className="text-[10px] font-bold px-1.5 py-0.5 rounded text-amber-300" style={{background:'rgba(0,0,0,0.4)'}}>Carte personnalisée</span>}
            {over&&<span className="text-red-400 text-xs">Trop élevée !</span>}
            {isBooster&&<span className="text-[10px] font-bold px-1.5 py-0.5 rounded" style={{color:rarityTheme.color,background:'rgba(0,0,0,0.4)'}}>{rarityTheme.label}</span>}
          </div>
          {/* The portrait: any card of a deck may change it, among every
              portrait the player has; the values of a booster card stay what
              the pack gave. The list scrolls: an album can hold sixty of them. */}
          {isBooster&&<p className="text-slate-500 text-[11px] flex items-center gap-1"><Emblem name="lock" size={15}/> Carte de booster : valeurs fixes.</p>}
          {isBooster&&onForge&&forgePlan(card)&&<MedBtn onClick={onForge} color="#e8c766" icon={<Emblem name="forge" size={17}/>} className="w-fit" data-forge-btn={card.id}>Forger les angles</MedBtn>}
          {isBooster
            ?<MedBtn onClick={onRemove} color="#e8c766" icon={<Sign name="undo" size={13}/>} className="w-fit mt-auto">Retirer du deck</MedBtn>
            :<MedBtn onClick={onRemove} color="#ef4444" icon={<Sign name="bin" size={13}/>} className="w-fit mt-auto">Supprimer la carte</MedBtn>}
          {otherDecks&&otherDecks.length>0&&(
            <div className="flex flex-wrap items-center gap-1.5 pt-1 border-t border-slate-700/50">
              <span className="text-slate-400 text-[11px] flex items-center gap-1"><Sign name="swap" size={11}/> Déplacer vers :</span>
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
      <div className="flex flex-col gap-1.5 mt-3">
        <span className="text-slate-400 text-[11px]">Image de fond :</span>
        <div className="card-portraits flex flex-wrap gap-1.5 max-h-[8.6rem] overflow-y-auto p-1 -m-1" data-card-portraits={card.id}>
          {deckImageGallery(card,ownedSkins).map(src=>{
            const selected=(card.imageUrl||DEFAULT_CARD_IMAGE)===src
            return(
              <button key={src} type="button" onClick={()=>{if(!selected){onUpdate({imageUrl:src});haptic('move')}}} title={portraitName(src)} aria-pressed={selected} data-portrait={src.split('/').pop()}
                className={`w-9 h-9 rounded-md overflow-hidden border-2 transition-all duration-200 hover:scale-110 active:scale-95 shrink-0 ${selected?'border-amber-400':'border-slate-700 hover:border-amber-600'}`}>
                <CardImageLayer imageUrl={src} className="w-full h-full object-cover"/>
              </button>
            )
          })}
        </div>
        <span className="text-slate-500 text-[10px]">Tous vos portraits. D'autres sont en vente dans la Boutique.</span>
      </div>
    </div>
  )
}
// The editor of one deck: its ten slots, above the collection it draws from.
// A tap on a collection card puts it in the deck, a tap on a deck card opens
// it underneath (CardEditor: zoom, removal, move to another deck, its
// portrait, and the values of the one card the player designs). The gauge and the
// line under it say at every moment what the deck still lacks (deckProblem).
const DECK_SORTS=[['pts','Points'],['rarity','Rareté'],['recent','Récentes']]
// The four action cards of a deck: a tap on one opens the five kinds under
// it, and the one chosen takes its place (deckPowers, POWER_MAX).
function DeckPowers({deck,onChange,soundEnabled}){
  const hand=deckPowers(deck)
  const[slot,setSlot]=useState(null)
  const count=t=>hand.filter(x=>x===t).length
  function pick(t){
    onChange(sortPowers(hand.map((x,i)=>i===slot?t:x)))
    setSlot(null);haptic('place');snd('place-weak',soundEnabled)
  }
  return(
    <div className="rounded-xl p-3 mb-3 border border-amber-900/40" style={{background:'rgba(8,5,2,0.78)'}} data-deck-powers={hand.join(',')}>
      <div className="flex items-baseline justify-between gap-2 mb-2 flex-wrap">
        <h3 className="text-amber-300 font-bold text-sm" style={CINZEL}>Cartes action</h3>
        <span className="text-slate-400 text-[11px]">Touchez une carte pour la changer</span>
      </div>
      <div className="flex justify-center gap-2.5">
        {hand.map((t,i)=>(
          <button key={i} type="button" data-deck-power={t} aria-pressed={slot===i} aria-label={POWER_INFO[t].name} onClick={()=>setSlot(slot===i?null:i)}
            className={`deck-power ${slot===i?'deck-power-open':''}`}>
            <PowerCardDisplay type={t} compact/>
          </button>
        ))}
      </div>
      {slot!=null&&(
        <div className="pill-pop mt-3 flex flex-col gap-1.5" data-power-picker>
          {POWER_KINDS.map(t=>{
            const info=POWER_INFO[t],cur=hand[slot]===t,full=!cur&&count(t)>=POWER_MAX[t]
            return(
              <button key={t} type="button" data-power-choice={t} disabled={cur||full} onClick={()=>pick(t)}
                className={`power-choice ${cur?'power-choice-on':''} ${full?'power-choice-off':''}`}>
                <span className={`power-choice-icon border ${info.border} bg-gradient-to-br ${info.bg}`} aria-hidden="true">{info.icon}</span>
                <span className="flex-1 min-w-0 text-left">
                  <span className="block text-amber-200 text-xs font-bold" style={CINZEL}>{info.name}</span>
                  <span className="block text-slate-300 text-[11px] leading-snug">{info.desc}</span>
                </span>
                <span className="power-choice-tag">{cur?'En place':full?`${POWER_MAX[t]} au plus`:'Choisir'}</span>
              </button>
            )
          })}
        </div>
      )}
    </div>
  )
}
function DeckEditor({deck,onBack,onRename,onRemoveCard,onUpdateCard,onForgeCard,onSetDefault,otherDecks,onMoveCard,ownedSkins,onGoToBooster,onAddCustomCard,collection=[],onAddCards,onEmpty,soundEnabled,onSetPowers}){
  const total=deckTotalPts(deck),overTotal=total>DECK_MAX_POINTS,problem=deckProblem(deck),valid=!problem
  const free=Math.max(0,DECK_MAX_CARDS-deck.cards.length),left=Math.max(0,DECK_MAX_POINTS-total)
  const[zoomedCard,setZoomedCard]=useState(null)
  const[openId,setOpenId]=useState(null)     // the deck card opened under the slots
  const[sort,setSort]=useState('pts')
  const[notice,setNotice]=useState(null)     // {id,text}: why a tap was refused
  const[justAdded,setJustAdded]=useState([]) // ids of the cards that have just landed in a slot
  const noticeTimerRef=useRef(null),addedTimerRef=useRef(null)
  useEffect(()=>()=>{clearTimeout(noticeTimerRef.current);clearTimeout(addedTimerRef.current)},[])
  const open=deck.cards.find(c=>c.id===openId)||null
  const rank=c=>ALCHEMY_RARITY_ORDER.indexOf(c.rarity)
  const sorted=[...collection].sort((a,b)=>sort==='recent'?(b.obtainedAt||0)-(a.obtainedAt||0)
    :sort==='rarity'?(rank(b)-rank(a)||customCardPts(b)-customCardPts(a))
    :customCardPts(b)-customCardPts(a))
  function say(text){
    const id=Date.now()
    setNotice({id,text})
    clearTimeout(noticeTimerRef.current)
    noticeTimerRef.current=setTimeout(()=>setNotice(n=>n?.id===id?null:n),2800)
  }
  function landed(ids){
    setJustAdded(ids)
    clearTimeout(addedTimerRef.current)
    addedTimerRef.current=setTimeout(()=>setJustAdded([]),500)
  }
  // Why a collection card cannot join the deck as it stands (null: it can).
  const refusal=c=>free<=0?`Deck complet (${DECK_MAX_CARDS} cartes) : retirez-en une d'abord.`
    :customCardPts(c)>left?`Cette carte vaut ${customCardPts(c)} pts, il n'en reste que ${left} sur ${DECK_MAX_POINTS}.`:null
  function add(c){
    const why=refusal(c)
    if(why){say(why);haptic('invalid');return}
    onAddCards([c]);landed([c.id]);setNotice(null)
    haptic('place');snd('place-weak',soundEnabled)
  }
  function autoFill(){
    const picked=pickDeckFill(collection,free,left)
    if(!picked.length){
      say(free<=0?'Le deck est déjà complet.':collection.length?'Aucune carte de la collection ne tient dans les points restants.':'Votre collection est vide : ouvrez un booster.')
      haptic('invalid');return
    }
    onAddCards(picked);landed(picked.map(c=>c.id));setNotice(null)
    haptic('power');snd('place-strong',soundEnabled)
  }
  return(
    <div className="relative min-h-screen">
      <div className="bg-charta fixed inset-0" aria-hidden="true"/>
      <div className="relative min-h-screen pt-[calc(2rem+var(--safe-top))] pb-8 px-4 flex flex-col items-center overflow-y-auto">
      <CardZoomOverlay card={zoomedCard} onClose={()=>setZoomedCard(null)}/>
      <div className="max-w-lg w-full">
        <BackButton onClick={onBack} className="mb-4">Decks</BackButton>
        <input value={deck.name} onChange={e=>onRename(e.target.value)} aria-label="Nom du deck"
          className="text-2xl font-black bg-transparent border-b border-amber-700/40 text-amber-200 outline-none focus:border-amber-400 mb-3 w-full" style={CINZEL_DEC}/>

        <div className="rounded-xl p-3 mb-3 border border-amber-900/40" style={{background:'rgba(8,5,2,0.78)'}}>
          <div className="flex items-center justify-between gap-2 mb-1.5">
            <span data-deck-points className={`text-sm font-bold ${overTotal?'text-red-400':'text-amber-300'}`} style={CINZEL}>{total} / {DECK_MAX_POINTS} pts</span>
            <span data-deck-count className={`text-sm font-bold ${free===0?'text-amber-300':'text-slate-300'}`} style={CINZEL}>{deck.cards.length} / {DECK_MAX_CARDS} cartes</span>
          </div>
          <div className="deck-gauge"><div className={`deck-gauge-fill ${overTotal?'deck-gauge-over':''}`} style={{width:`${Math.min(100,total/DECK_MAX_POINTS*100)}%`}}/></div>
          <div className="flex items-center justify-between gap-2 mt-2.5 flex-wrap">
            {valid
              ?<span key="ok" data-deck-status="ok" className="pill-pop text-emerald-300 text-xs font-bold flex items-center gap-1"><Sign name="check" size={13}/> Deck prêt à jouer{free>0&&left>0?` · ${free} place${free>1?'s':''} et ${left} pts libres`:''}</span>
              :<span key="ko" data-deck-status="ko" className="text-red-300 text-xs font-bold">{problem}</span>}
            <MedBtn onClick={onSetDefault} disabled={!valid} color={deck.isDefault?'#fbbf24':'#a89484'}
              icon={<StarEmblem on={!!(deck.isDefault)} size={18}/>} className="!py-1.5">
              {deck.isDefault?'Deck par défaut':'Par défaut'}
            </MedBtn>
          </div>
        </div>

        <div className="grid grid-cols-5 gap-1.5 mb-2.5" data-deck-slots>
          {deck.cards.map(c=>(
            <button key={c.id} type="button" data-deck-card={c.id} onClick={()=>setOpenId(openId===c.id?null:c.id)} aria-pressed={openId===c.id}
              className={`deck-slot ${justAdded.includes(c.id)?'deck-slot-in':''} ${openId===c.id?'deck-slot-open':''}`}>
              <BoosterCardFace card={c} size="fluid"/>
            </button>
          ))}
          {Array.from({length:free},(_,i)=>(
            <div key={`free-${i}`} className="deck-slot deck-slot-empty" aria-hidden="true"><Sign name="plus" size={16}/></div>
          ))}
        </div>

        <div className="flex items-stretch gap-2 mb-3 flex-wrap">
          <MedBtn onClick={autoFill} disabled={free<=0} title="Remplit les places libres avec le plus de cartes possible, puis le plus de points"
            color="#34d399" icon={<Sign name="wand" size={14}/>} className="flex-1 !py-2">Compléter</MedBtn>
          <MedBtn onClick={()=>{onEmpty();setOpenId(null);haptic('move')}} disabled={!deck.cards.some(c=>c.rarity)}
            color="#a89484" icon={<Sign name="undo" size={14}/>} className="!py-2">Tout retirer</MedBtn>
          {/* (only to complete a deck: customCardAllowed) */}
          {customCardAllowed(deck)&&(
            <MedBtn onClick={onAddCustomCard} title={`Une carte dont vous choisissez les valeurs, pour compléter un deck auquel il manque ${CUSTOM_FILL_POINTS} points ou moins`}
              color="#c9a020" icon={<Sign name="plus" size={14}/>} className="!py-2 custom-card-btn">Carte perso</MedBtn>
          )}
        </div>
        {notice&&<p key={notice.id} data-deck-notice className="pill-pop text-amber-200 text-xs font-bold text-center rounded-lg px-3 py-2 mb-3 border border-amber-500/60 bg-black/65">{notice.text}</p>}

        {onSetPowers&&!open&&<DeckPowers deck={deck} onChange={onSetPowers} soundEnabled={soundEnabled}/>}

        {open&&(
          <div key={open.id} className="pill-pop mb-4" data-deck-open>
            <CardEditor card={open} onForge={onForgeCard?()=>onForgeCard(open.id):undefined} onUpdate={patch=>onUpdateCard(open.id,patch)} onRemove={()=>{onRemoveCard(open.id);setOpenId(null);haptic('move')}}
              otherDecks={otherDecks} onMoveCard={toDeckId=>{onMoveCard(open.id,toDeckId);setOpenId(null)}} onZoom={setZoomedCard} ownedSkins={ownedSkins}/>
          </div>
        )}

        <div className="flex items-center justify-between gap-2 mb-1 flex-wrap">
          <h3 className="text-amber-300 font-bold drop-shadow-[0_1px_3px_rgba(0,0,0,0.9)]" style={CINZEL}>Ma collection ({collection.length})</h3>
          {collection.length>1&&(
            <div className="flex gap-1" role="radiogroup" aria-label="Trier la collection">
              {DECK_SORTS.map(([k,label])=>(
                <button key={k} type="button" role="radio" aria-checked={sort===k} onClick={()=>setSort(k)} className={`deck-sort ${sort===k?'deck-sort-on':''}`}>{label}</button>
              ))}
            </div>
          )}
        </div>
        {collection.length===0?(
          <div className="rounded-xl p-4 border border-amber-900/40 flex flex-col items-center gap-3 text-center" style={{background:'rgba(8,5,2,0.78)'}}>
            <p className="text-slate-300 text-sm">Aucune carte libre dans votre collection. Les cartes viennent des boosters.</p>
            <MedBtn onClick={onGoToBooster} color="#34d399" icon={<Emblem name="pack" size={23}/>}>Ouvrir un booster</MedBtn>
          </div>
        ):(
          <>
            <p className="text-slate-300 text-[11px] mb-2 drop-shadow-[0_1px_3px_rgba(0,0,0,0.9)]">Touchez une carte pour l'ajouter au deck, la loupe pour la voir en grand.</p>
            <div className="grid grid-cols-5 gap-1.5" data-deck-collection>
              {sorted.map(c=>(
                <div key={c.id} className="relative">
                  <button type="button" data-collection-card={c.id} onClick={()=>add(c)} className={`deck-pick ${refusal(c)?'deck-pick-off':''}`}>
                    <BoosterCardFace card={c} size="fluid"/>
                  </button>
                  <button type="button" onClick={()=>setZoomedCard(c)} aria-label="Voir la carte en grand" className="deck-zoom"><Emblem name="lens" size={14}/></button>
                </div>
              ))}
            </div>
          </>
        )}
        <p className="text-slate-400 text-[11px] leading-relaxed mt-5 drop-shadow-[0_1px_3px_rgba(0,0,0,0.9)]">
          Les cartes sont dessinées tournées vers le bas, comme pour le Joueur 1. Si vous jouez en Joueur 2, elles sont retournées (180°) en partie pour rester face à l'adversaire.
        </p>
      </div>
      </div>
    </div>
  )
}
// Decks + booster collection (and their deletion tombstones), persisted to
// localStorage on every change and synced with the cloud once logged in.
// Shared by the Deck Builder and Booster screens, which used to carry two
// hand-copied versions of this.
// The merge reads the CURRENT state through `latest` when the cloud fetch
// resolves, not the values captured when the fetch started: anything the
// player did in the meantime (a booster opened, a card sold, a deck renamed
// on a slow connection) used to be silently overwritten by a merge computed
// from the pre-fetch snapshot.
function usePlayerLibrary(user){
  const[decks,setDecks]=useState(()=>loadDecks())
  const[collection,setCollection]=useState(()=>loadCollection())
  const[deletedCollectionIds,setDeletedCollectionIds]=useState(()=>loadDeletedIds(DELETED_COLLECTION_KEY))
  const[deletedDeckIds,setDeletedDeckIds]=useState(()=>loadDeletedIds(DELETED_DECKS_KEY))
  const cloudReadyRef=useRef(false)
  const latest=useRef(null)
  latest.current={decks,collection,deletedCollectionIds,deletedDeckIds}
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
    let cancelled=false
    Promise.all([
      loadCloudDecks(user.uid),loadCloudCollection(user.uid),
      loadCloudDeletedIds(user.uid,'deletedDeckIds'),loadCloudDeletedIds(user.uid,'deletedCollectionIds'),
    ]).then(([cloudDecks,cloudCollection,cDeletedDecks,cDeletedCollection])=>{
      if(cancelled)return
      const cur=latest.current
      // Merge instead of overwrite — decks/cards created on another device (or
      // before ever logging in here) must not be wiped by this device's fetch.
      // Tombstones (ids deleted/sold elsewhere) are unioned too — they only
      // ever grow, so that side of the merge can't lose data.
      const mergedDeletedDecks=Array.from(new Set([...cur.deletedDeckIds,...(cDeletedDecks||[])]))
      const mergedDeletedCollection=Array.from(new Set([...cur.deletedCollectionIds,...(cDeletedCollection||[])]))
      const mergedDecks=mergeById(cur.decks,cloudDecks,mergedDeletedDecks)
      const mergedCollection=mergeById(cur.collection,cloudCollection,mergedDeletedCollection)
      cloudReadyRef.current=true
      setDecks(mergedDecks)
      setCollection(mergedCollection)
      setDeletedDeckIds(mergedDeletedDecks)
      setDeletedCollectionIds(mergedDeletedCollection)
      saveCloudDecks(user.uid,mergedDecks).catch(()=>{})
      saveCloudCollection(user.uid,mergedCollection).catch(()=>{})
      saveCloudDeletedIds(user.uid,'deletedDeckIds',mergedDeletedDecks).catch(()=>{})
      saveCloudDeletedIds(user.uid,'deletedCollectionIds',mergedDeletedCollection).catch(()=>{})
    }).catch(()=>{if(!cancelled)cloudReadyRef.current=true})
    return()=>{cancelled=true}
    // eslint-disable-next-line react-hooks/exhaustive-deps
  },[user?.uid])
  // A card only ever lives in one place, the collection or one deck. Leaving
  // the collection tombstones its id there (so a merge with the cloud copy
  // cannot bring it back next to the deck's own copy); coming back lifts it.
  // `cards`: collection cards, as many as the deck has room for.
  function moveToDeck(cards,deckId){
    const deck=decks.find(d=>d.id===deckId);if(!deck)return 0
    const owned=new Set(collection.map(c=>c.id))
    const moved=cards.filter(c=>owned.has(c.id)).slice(0,Math.max(0,DECK_MAX_CARDS-deck.cards.length))
    if(!moved.length)return 0
    const ids=new Set(moved.map(c=>c.id))
    setCollection(c=>c.filter(x=>!ids.has(x.id)))
    setDeletedCollectionIds(prev=>Array.from(new Set([...prev,...ids])))
    setDecks(ds=>ds.map(d=>d.id===deckId?{...d,cards:[...d.cards,...moved],updatedAt:Date.now()}:d))
    return moved.length
  }
  // Booster cards go back to the collection; a card designed by the player
  // belongs to its deck and is simply dropped.
  function moveToCollection(cards){
    const back=cards.filter(c=>c.rarity)
    if(!back.length)return
    const ids=new Set(back.map(c=>c.id))
    setCollection(c=>[...c.filter(x=>!ids.has(x.id)),...back])
    setDeletedCollectionIds(prev=>prev.filter(x=>!ids.has(x)))
  }
  return{decks,setDecks,collection,setCollection,deletedCollectionIds,setDeletedCollectionIds,deletedDeckIds,setDeletedDeckIds,moveToDeck,moveToCollection}
}
function DeckBuilderScreen({onBack,user,ownedSkins,coins,onSpendCoins,onQuestEvent,soundEnabled,onPlay,onDeckBuilder,onBooster,onAccount,onShop,onSocial,unreadCount}){
  const{decks,setDecks,collection,setCollection,setDeletedCollectionIds,setDeletedDeckIds,moveToDeck,moveToCollection}=usePlayerLibrary(user)
  const[editingId,setEditingId]=useState(null)
  const[forgingId,setForgingId]=useState(null) // (the card of the deck in the forge)
  const[confirmDeleteId,setConfirmDeleteId]=useState(null) // the deck whose bin was pressed once: a second press deletes it
  // (not over the deck made in one tap: a player with cards and no deck is shown that button first, the pages wait for the next visit)
  const[showDeckTutorial,setShowDeckTutorial]=useState(()=>!loadDeckTutorialSeen()&&(loadDecks().some(isDeckValid)||loadCollection().length===0))
  function handleDeckTutorialClose(){saveDeckTutorialSeen();setShowDeckTutorial(false)}
  const editing=decks.find(d=>d.id===editingId)

  function createDeck(){
    const d={id:`d-${Date.now()}`,name:`Deck ${decks.length+1}`,cards:[],isDefault:false,updatedAt:Date.now()}
    setDecks(p=>[...p,d]);setEditingId(d.id)
  }
  // A deck made in one tap from the collection, for a player who has none yet
  // (the "Composer mon deck" of the first steps): the same choice as
  // "Compléter" on an empty deck, and the same bookkeeping as moveToDeck.
  function autoDeck(){
    const pick=pickDeckFill(collection,DECK_MAX_CARDS,DECK_MAX_POINTS)
    if(!pick.length)return
    const id=`d-${Date.now()}`,ids=new Set(pick.map(c=>c.id))
    setCollection(c=>c.filter(x=>!ids.has(x.id)))
    setDeletedCollectionIds(prev=>Array.from(new Set([...prev,...ids])))
    setDecks(p=>[...p,{id,name:`Deck ${p.length+1}`,cards:pick,isDefault:!p.some(d=>d.isDefault),updatedAt:Date.now()}])
    kpi('deck_1')
    setEditingId(id)
  }
  // Its booster cards go back to the collection (they used to be destroyed
  // along with the deck).
  function deleteDeck(id){
    const deck=decks.find(d=>d.id===id)
    if(deck)moveToCollection(deck.cards)
    setDecks(p=>p.filter(d=>d.id!==id))
    setDeletedDeckIds(ids=>ids.includes(id)?ids:[...ids,id])
    setConfirmDeleteId(null)
  }
  function setDefault(id){setDecks(p=>p.map(d=>({...d,isDefault:d.id===id,updatedAt:Date.now()})))}
  function renameDeck(id,name){setDecks(p=>p.map(d=>d.id===id?{...d,name,updatedAt:Date.now()}:d))}
  function setPowers(id,powers){if(validPowers(powers))setDecks(p=>p.map(d=>d.id===id?{...d,powers,updatedAt:Date.now()}:d))}
  function removeCard(id,cardId){
    const deck=decks.find(d=>d.id===id);const card=deck?.cards.find(c=>c.id===cardId)
    setDecks(p=>p.map(d=>d.id===id?{...d,cards:d.cards.filter(c=>c.id!==cardId),updatedAt:Date.now()}:d))
    // Booster-sourced cards go back to the collection instead of being lost.
    if(card)moveToCollection([card])
  }
  // "Tout retirer": every booster card back to the collection; the card the
  // player designed stays (it has nowhere else to go).
  function emptyDeck(id){
    const deck=decks.find(d=>d.id===id);if(!deck)return
    moveToCollection(deck.cards)
    setDecks(p=>p.map(d=>d.id===id?{...d,cards:d.cards.filter(c=>!c.rarity),updatedAt:Date.now()}:d))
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
    setDecks(p=>p.map(d=>d.id===id&&customCardAllowed(d)?{...d,cards:[...d.cards,newCustomCard(ownedSkins,DECK_MAX_POINTS-deckTotalPts(d))],updatedAt:Date.now()}:d))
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
      <Emblem name="lock" size={76} className="select-none"/>
      <p className="text-amber-300 font-bold text-xl text-center drop-shadow-[0_1px_4px_rgba(0,0,0,0.9)]" style={CINZEL}>Connexion requise</p>
      <p className="text-slate-300 text-sm text-center max-w-xs drop-shadow-[0_1px_3px_rgba(0,0,0,0.9)]">Connectez-vous pour créer des decks personnalisés et sauvegarder votre collection.</p>
      <BackButton onClick={onBack}>Menu</BackButton>
    </div>
  )

  // (the card of the deck being forged)
  const forging=editing&&forgingId?editing.cards.find(c=>c.id===forgingId):null
  if(editing)return(
    <>
    <DeckEditor deck={editing} onForgeCard={setForgingId} onBack={()=>setEditingId(null)} onRename={n=>renameDeck(editing.id,n)}
      onRemoveCard={cid=>removeCard(editing.id,cid)}
      onUpdateCard={(cid,patch)=>updateCard(editing.id,cid,patch)} onSetDefault={()=>setDefault(editing.id)}
      otherDecks={decks.filter(d=>d.id!==editing.id).map(d=>({id:d.id,name:d.name,cardCount:d.cards.length}))}
      onMoveCard={(cardId,toId)=>moveCardToDeck(editing.id,cardId,toId)} ownedSkins={ownedSkins} onGoToBooster={onBooster} onAddCustomCard={()=>addCustomCard(editing.id)}
      collection={collection} onAddCards={cards=>moveToDeck(cards,editing.id)} onEmpty={()=>emptyDeck(editing.id)} soundEnabled={soundEnabled}
      onSetPowers={list=>setPowers(editing.id,list)}/>
    {forging&&<ForgeDialog card={forging} coins={coins} onClose={()=>setForgingId(null)} onForge={plan=>{
      if(!onSpendCoins?.(plan.price))return
      updateCard(editing.id,forging.id,{values:plan.values});setForgingId(null);haptic('place');snd('power',soundEnabled)
      onQuestEvent?.('forge')
    }}/>}
    </>
  )

  return(
    <div className="relative min-h-screen">
    <div className="bg-charta fixed inset-0" aria-hidden="true"/>
    <div className="relative min-h-screen pt-[calc(2rem+var(--safe-top))] pb-28 px-4 flex flex-col items-center overflow-y-auto">
      {showDeckTutorial&&<TutorialOverlay onClose={handleDeckTutorialClose} steps={DECK_TUTORIAL_STEPS} finalLabel="Compris !"/>}
      <CoinBadge coins={coins} onClick={coinsDoor(onShop)}/>
      <div className="max-w-lg w-full">
        <BackButton onClick={onBack} className="mb-6">Menu</BackButton>
        <div className="flex items-center gap-2 mb-1">
          <h2 className="text-3xl font-black" style={{...CINZEL_DEC,background:'linear-gradient(to bottom,#ffe566,#c9a020)',WebkitBackgroundClip:'text',WebkitTextFillColor:'transparent',filter:'drop-shadow(0 1px 10px rgba(0,0,0,1))'}}>Deck Builder</h2>
          <button onClick={()=>setShowDeckTutorial(true)} title="Comment ça marche ?"
            className="wood-btn w-7 h-7 shrink-0 rounded-full flex items-center justify-center text-amber-300 font-black text-sm">?</button>
        </div>
        <p className="text-xs mb-5 text-slate-300 drop-shadow-[0_1px_3px_rgba(0,0,0,0.9)]">
          Connecté ({user.displayName||user.email}) — decks synchronisés dans le cloud.
        </p>
        <div className="flex flex-col gap-3 mb-4">
          {decks.map(d=>{
            const total=deckTotalPts(d),valid=isDeckValid(d)
            const asking=confirmDeleteId===d.id
            return(
              <div key={d.id} data-deck-row={d.id} className="rounded-xl p-3 border border-amber-900/40 flex flex-col gap-2.5" style={{background:'rgba(8,5,2,0.78)'}}>
                <div className="flex items-center gap-3">
                  <button onClick={()=>setEditingId(d.id)} className="flex-1 text-left min-w-0">
                    <div className="flex items-center gap-2">
                      {d.isDefault&&<StarEmblem on size={19} className="text-amber-400 shrink-0"/>}
                      <span className="text-amber-200 font-bold truncate" style={CINZEL}>{d.name}</span>
                    </div>
                    <span className={`text-xs ${valid?'text-slate-400':'text-red-400'}`}>{d.cards.length}/{DECK_MAX_CARDS} cartes · {total}/{DECK_MAX_POINTS} pts{!valid?` · ${deckProblem(d)}`:''}</span>
                  </button>
                  <MedBtn onClick={()=>setDefault(d.id)} disabled={!valid} title="Définir par défaut"
                    color={d.isDefault?'#fbbf24':'#71717a'} icon={<StarEmblem on={!!(d.isDefault)} size={21}/>} className="!p-2"/>
                  <MedBtn onClick={()=>setConfirmDeleteId(asking?null:d.id)} title="Supprimer le deck" color="#ef4444" icon={asking?<Sign name="cross" size={16}/>:<Sign name="bin" size={16}/>} className="!p-2"/>
                </div>
                {/* The deck at a glance: its cards, a tap opens it. */}
                <button onClick={()=>setEditingId(d.id)} className="deck-strip" aria-label={`Ouvrir ${d.name}`}>
                  {d.cards.map(c=>(
                    <span key={c.id} className="deck-strip-card" style={{borderColor:(c.rarity?RARITY_THEME[c.rarity]:CUSTOM_CARD_THEME).color}}>
                      <CardImageLayer imageUrl={c.imageUrl||DEFAULT_CARD_IMAGE} className="w-full h-full object-cover"/>
                    </span>
                  ))}
                  {Array.from({length:Math.max(0,DECK_MAX_CARDS-d.cards.length)},(_,i)=><span key={`e${i}`} className="deck-strip-card deck-strip-empty"/>)}
                </button>
                {asking&&(
                  <div className="pill-pop flex items-center justify-between gap-2 flex-wrap rounded-lg px-3 py-2 border border-red-500/50 bg-red-950/40">
                    <span className="text-red-200 text-xs">Supprimer ce deck ? Ses cartes de booster retournent dans votre collection.</span>
                    <MedBtn onClick={()=>deleteDeck(d.id)} color="#ef4444" icon={<Sign name="bin" size={13}/>} className="!py-1.5">Supprimer</MedBtn>
                  </div>
                )}
              </div>
            )
          })}
          {decks.length===0&&<p className="text-slate-300 text-sm text-center py-6 drop-shadow-[0_1px_3px_rgba(0,0,0,0.9)]">Aucun deck. Créez votre premier deck personnalisé.</p>}
        </div>
        {!decks.some(isDeckValid)&&collection.length>0&&(
          <div className="auto-deck" data-auto-deck="">
            <p className="text-amber-100 text-sm leading-snug">Vous avez {plural(collection.length,'carte')} et pas encore de deck.</p>
            <MedBtn onClick={autoDeck} color="#fbbf24" icon={<Sign name="wand" size={16}/>} className="w-full justify-center" data-auto-deck-go="">Composer mon deck automatiquement</MedBtn>
          </div>
        )}
        <MedBtn onClick={createDeck} color="#34d399" icon={<Sign name="plus" size={16}/>} className="w-full">Nouveau deck</MedBtn>
        <p className="text-slate-300 text-xs mt-4 text-center drop-shadow-[0_1px_3px_rgba(0,0,0,0.9)]">Max {DECK_MAX_CARDS} cartes et {DECK_MAX_POINTS} pts par deck · Le deck par défaut est utilisé en partie Locale et Solo vs IA.</p>
      </div>
      <BottomNav active="decks" onPlay={onPlay} onDeckBuilder={onDeckBuilder} onBooster={onBooster} onAccount={onAccount} onShop={onShop} onSocial={onSocial} unreadCount={unreadCount} user={user}/>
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
const CUSTOM_CARD_THEME={label:'Perso',color:'#f59e0b'}
// What makes a shiny card shine (the .card-foil rules of index.css: pictures
// of public/images/foil/, moved by transform and opacity only, and almost
// still during the booster opening): a holographic sheet sliding across the
// face, two fields of stars lighting up in turn, a streak of light crossing
// it and a prismatic frame. On a zoomed card that is being tilted, the sheet
// follows the tilt instead of sliding by itself, as real foil does.
const FOIL_TILT=17/18 // per cent of the sheet per degree: its whole travel at ZOOM_TILT_MAX
function FoilSheen({zoom=false,tilt,interacting}){
  const live=zoom&&interacting&&tilt
  const sheet=live?{animation:'none',transform:`translate(${(tilt.ry*FOIL_TILT).toFixed(2)}%,${(-tilt.rx*FOIL_TILT).toFixed(2)}%)`,transition:'transform 0.08s linear'}:undefined
  return <span className={`card-foil ${zoom?'card-foil-zoom':''}`} data-card-foil aria-hidden="true"><u style={sheet}/><b/><s/><i/></span>
}
function BoosterCardFace({card,animate=false,revealed=true,size='normal',onClick,tilt,interacting}){
  const rarity=card.rarity||'common'
  // (a card the player designed in the Deck Builder has no rarity)
  const theme=card.rarity?RARITY_THEME[rarity]:CUSTOM_CARD_THEME
  const isRare=rarity==='rare'||rarity==='ultra'||rarity==='legendary'
  const pts=FACE_KEYS.reduce((s,k)=>s+(card.values[k]||0),0)
  // 'fluid' fills the width of whatever holds it (the slots and trays of the
  // Deck Builder and of the alchemy lab, laid out as grids).
  const fluid=size==='fluid'
  const animClass=animate?(revealed?(isRare?'card-reveal-rare':'card-reveal'):'opacity-0'):(isRare&&!fluid?'rare-glow':'')
  const dim=fluid?'w-full aspect-square':size==='small'?'w-[68px] h-[68px]':size==='large'?'w-[88vw] h-[88vw] max-w-[420px] max-h-[420px]':'w-[104px] h-[104px]'
  const textSz=fluid||size==='small'?'text-[9px]':size==='large'?'text-[30px]':'text-[11px]'
  const labelSz=fluid||size==='small'?'text-[7px]':size==='large'?'text-lg':'text-[9px]'
  // The strip of the label has a height of its own, which the grid of the
  // numbers keeps clear: laid over the whole card, its bottom row was under it.
  const labelH=fluid||size==='small'?13:size==='large'?32:16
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
      {card.foil&&<FoilSheen zoom={zoom} tilt={tilt} interacting={interacting}/>}
      <div className={`absolute inset-x-0 top-0 grid grid-cols-3 grid-rows-3 ${textSz} p-0.5 ${isParallax&&!(zoom&&interacting&&tilt)?'parallax-num-idle':''}`} data-booster-values=""
        style={{bottom:labelH,...(isParallax&&zoom&&interacting&&tilt?{transform:`translate(${tilt.ry*PARALLAX_BG_PX_PER_DEG}px,${-tilt.rx*PARALLAX_BG_PX_PER_DEG}px)`,transition:'transform 0.08s linear'}:null)}}>
        {GRID_KEYS.map((row,ri)=>row.map((key,ci)=>(
          <div key={`${ri}-${ci}`} className="flex items-center justify-center">
            {key&&<span className="font-black text-white" style={{textShadow:'0 1px 4px #000,0 0 3px #000'}}>{card.values[key]}</span>}
          </div>
        )))}
      </div>
      {isParallax&&<CardImageLayer imageUrl={imageUrl} zoom={zoom} layer="fg" className="absolute inset-0 w-full h-full object-cover pointer-events-none" tilt={tilt} interacting={interacting}/>}
      <div className={`absolute bottom-0 left-0 right-0 text-center ${labelSz} font-black whitespace-nowrap overflow-hidden`} data-booster-label=""
        style={{height:labelH,lineHeight:`${labelH}px`,color:theme.color,background:'rgba(0,0,0,0.55)',textShadow:'0 1px 2px #000'}}>
        {fluid?`${pts} pts`:`${theme.label} · ${pts}pts`}
      </div>
    </div>
  )
}
// Max tilt in degrees for the pointer/touch-driven zoom — a bit more dramatic
// than the automatic idle's ~±9° since this one is a deliberate manipulation,
// not a passive ambient float.
const ZOOM_TILT_MAX=18
function CardZoomOverlay({card,onClose,renderCard}){
  // Two sources steer the card: a finger or the mouse on it (`touchTilt`,
  // which wins while it lasts), and otherwise the phone itself being tilted
  // (`sensorTilt`, null wherever no orientation sensor reports). With neither,
  // the CSS idle float below runs on its own.
  const[touchTilt,setTilt]=useState({rx:0,ry:0})
  const[touching,setInteracting]=useState(false)
  const sensorTilt=useDeviceTilt(!!card,ZOOM_TILT_MAX)
  const tilt=touching||!sensorTilt?touchTilt:sensorTilt
  const interacting=touching||!!sensorTilt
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
    <div ref={backdropRef} className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm zoom-backdrop-in" onClick={onClose}>
      <div className="flex flex-col items-center gap-3 select-none zoom-card-in">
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
// The daily-booster countdown ticks inside its own tiny component: as a state
// of BoosterScreen it re-rendered the whole screen, collection list and every
// card image included, once per second for as long as the screen was open.
function BoosterCountdown({lastBoosterAt,onReady}){
  const[,setTick]=useState(0)
  useEffect(()=>{
    const t=setInterval(()=>{
      setTick(n=>n+1)
      if(msUntilNextBooster(lastBoosterAt)<=0){clearInterval(t);onReady()}
    },1000)
    return()=>clearInterval(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  },[lastBoosterAt])
  return<>Prochain booster dans {formatDuration(msUntilNextBooster(lastBoosterAt))}</>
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
// ── Booster opening: a full-screen sequence ──────────────────────────────────
// 1. the pack comes to the middle of a darkened screen and charges up, shaking
//    harder and harder (PACK_BURST_MS);
// 2. it bursts in two under a flash: sparks, a shock wave, the coins leave for
//    the balance, and the five cards fly out face down to their places (DEAL_MS);
// 3. they turn over one at a time (REVEAL_STEP_MS apart). A rare, ultra rare or
//    legendary card first makes its back glow and tremble in its rarity's
//    colour (REVEAL_SUSPENSE_MS), then turns in a burst of rays and sparks.
// A tap anywhere skips to all five revealed. The keyframes (.booster-*,
// .reveal-* in index.css) are written against these durations.
// The booster picture: a cut-out of the pack, also drawn by index.css
// (.booster-pack-half, .booster-pack-sheen), which names the same file.
const BOOSTER_PACK_IMAGE='/images/booster-pack.webp'
// The back of a card: a painting with the name of the game on it, its rounded
// corners cut in the picture itself (public/images/card-back.webp, 384x384, from
// resources/art/dos_carte.jpeg), so that nothing has to clip it while it turns.
const CARD_BACK_IMAGE='/images/card-back.webp'
const PACK_BURST_MS=1500,DEAL_MS=700,REVEAL_STEP_MS=620
const REVEAL_SUSPENSE_MS={rare:450,ultra:700,legendary:1000}
const rarityTier=r=>r==='legendary'?3:r==='ultra'?2:r==='rare'?1:0
// Fixed spreads (not random per render): the sparks of the pack bursting, and
// the smaller ones around a rare card turning over.
const BOOSTER_SPARKS=Array.from({length:18},(_,i)=>{
  const a=(i/18)*Math.PI*2+0.15,d=120+(i%5)*38,size=5+(i%4)*3
  return{'--sx':`${Math.round(Math.cos(a)*d)}px`,'--sy':`${Math.round(Math.sin(a)*d)}px`,width:size,height:size,animationDelay:`${(i%6)*0.012}s`}
})
const REVEAL_SPARKS=Array.from({length:12},(_,i)=>{
  const a=(i/12)*Math.PI*2+0.3,d=58+(i%3)*20,size=4+(i%3)*2
  return{'--sx':`${Math.round(Math.cos(a)*d)}px`,'--sy':`${Math.round(Math.sin(a)*d)}px`,width:size,height:size,animationDelay:`${(0.2+(i%4)*0.02).toFixed(2)}s`}
})
// One card of the opening: a back and a face on the two sides of the same
// 3D-flipped box. `charging`: it is the next to turn and it is a rare one.
function BoosterRevealCard({card,index,dealt,charging,revealed,onZoom}){
  const rarity=card.rarity||'common',tier=rarityTier(rarity),theme=RARITY_THEME[rarity]
  return(
    <div data-reveal-slot={revealed?'open':charging?'charging':dealt?'dealt':'waiting'}
      className={`reveal-slot reveal-tier-${tier} ${dealt?'reveal-dealt':''} ${charging?'reveal-charging':''} ${revealed?'reveal-open':''}`}
      style={{'--rar':theme.color,'--i':index}}>
      {revealed&&tier>0&&<span className="reveal-rays" aria-hidden="true"/>}
      {revealed&&<span className="reveal-ring" aria-hidden="true"/>}
      <div className="reveal-flip">
        <div className="reveal-back" aria-hidden="true"><img src={CARD_BACK_IMAGE} alt="" draggable={false}/></div>
        <div className="reveal-front"><BoosterCardFace card={card} onClick={revealed?e=>{e.stopPropagation();onZoom(card)}:undefined}/></div>
      </div>
      {revealed&&tier>0&&REVEAL_SPARKS.slice(0,tier===1?8:12).map((s,i)=><span key={i} className="reveal-spark" style={s} aria-hidden="true"/>)}
      {revealed&&(tier>0||card.foil)&&<span className="reveal-label" style={CINZEL} data-reveal-foil={card.foil?'1':undefined}>{card.foil?(tier>0?`${theme.label} brillante`:'Brillante'):theme.label}</span>}
    </div>
  )
}
function BoosterOpening({cards,opening,revealCount,charging,reward,streak,onSkip,onClose,onZoom}){
  const gridRef=useRef(null)
  const done=revealCount>=cards.length
  // The rarest card turned over so far tints the stage; an ultra rare or a
  // legendary one also flashes the whole screen in its colour as it turns.
  const last=revealCount>0?cards[revealCount-1]:null
  const lastTier=last?rarityTier(last.rarity):0
  const best=cards.slice(0,revealCount).reduce((b,c)=>rarityTier(c.rarity)>rarityTier(b)?c.rarity:b,'common')
  // Where each card flies in from: the middle of the grid, where the pack burst
  // (measured once the slots are laid out, before anything is visible).
  useLayoutEffect(()=>{
    const grid=gridRef.current;if(!grid)return
    const g=grid.getBoundingClientRect(),cx=g.left+g.width/2,cy=g.top+g.height/2
    grid.querySelectorAll('.reveal-slot').forEach(el=>{
      const b=el.getBoundingClientRect()
      el.style.setProperty('--dx',`${Math.round(cx-(b.left+b.width/2))}px`)
      el.style.setProperty('--dy',`${Math.round(cy-(b.top+b.height/2))}px`)
    })
  },[])
  // Nothing behind the stage scrolls while it is up.
  useEffect(()=>{
    const prev=document.body.style.overflow
    document.body.style.overflow='hidden'
    return()=>{document.body.style.overflow=prev}
  },[])
  return(
    <div className="booster-stage" data-booster-stage={opening?'pack':done?'done':'reveal'} style={{'--rar':RARITY_THEME[best].color}}
      onClick={done?undefined:onSkip} role="dialog" aria-label="Ouverture du booster">
      <div className={`booster-stage-rays ${opening?'':'booster-stage-rays-on'}`} aria-hidden="true"/>
      <div className="booster-stage-core">
        <div ref={gridRef} className="booster-grid">
          {cards.map((c,i)=>(
            <BoosterRevealCard key={i+':'+c.id} card={c} index={i} dealt={!opening} charging={!opening&&charging===i&&i>=revealCount} revealed={!opening&&i<revealCount} onZoom={onZoom}/>
          ))}
        </div>
        {/* The pack (the booster picture, see .booster-pack-half) sits in the middle
            of the grid; once burst, its seal and its body fly off and the sparks,
            wave and flash play once (keyed on the phase). */}
        <div key={opening?'pack':'burst'} data-booster-pack className={`booster-pack ${opening?'booster-pack-charge':'booster-pack-burst'}`} aria-hidden="true">
          <span className="booster-pack-aura"/>
          <div className="booster-pack-half booster-pack-top"/>
          <div className="booster-pack-half booster-pack-bottom"/>
          <span className="booster-pack-heat"/>
          <span className="booster-pack-seam"/>
          {!opening&&<span className="booster-wave"/>}
          {!opening&&BOOSTER_SPARKS.map((s,i)=><span key={i} className="booster-spark" style={s}/>)}
        </div>
      </div>
      {!opening&&<span className="booster-flash" aria-hidden="true"/>}
      {lastTier>=2&&<span key={revealCount} className="booster-flash booster-flash-rarity" style={{'--rar':RARITY_THEME[last.rarity].color}} aria-hidden="true"/>}
      <div className="booster-stage-foot">
        {opening
          ?<p className="text-amber-200 font-bold animate-pulse" style={CINZEL}>Ouverture…</p>
          :done
            ?(
              <>
                {reward>0&&<p className="text-amber-300 text-sm font-bold flex items-center gap-1.5 menu-fade-up" style={CINZEL}><Emblem name="coin" size={17}/> +{reward} pièces{streak?.day?` · série jour ${streak.day}${streak.rare?' · rare garantie':''}`:''}</p>}
                {/* (what a flask did to this pack: potions.js) */}
                {streak?.saved&&<FlaskNote id="constance" className="menu-fade-up">Série sauvée</FlaskNote>}
                {streak?.lucky&&<FlaskNote id="chance" className="menu-fade-up">Carte rare garantie</FlaskNote>}
                {streak?.sure&&<p className="menu-fade-up text-violet-200 text-xs font-bold flex items-center gap-1.5" style={CINZEL} data-booster-sure><Sign name="sparkles" size={13}/> Booster rare : carte rare garantie</p>}
                <div className="menu-fade-up" style={{animationDelay:'0.15s'}}>
                  <MedBtn onClick={onClose} color="#34d399" icon={<Sign name="sparkles" size={14}/>}>Continuer</MedBtn>
                </div>
                <p className="text-slate-400 text-[11px]">Touchez une carte pour l'agrandir</p>
              </>
            )
            :<p className="text-slate-300 text-xs">Touchez l'écran pour tout révéler</p>}
      </div>
    </div>
  )
}
// ── The alchemy lab ──────────────────────────────────────────────────────────
// Full screen, in three moments (`phase`): the player fills the slots of a
// recipe, by hand or with the two "auto" buttons ('pick'); the cards are poured
// into the cauldron (BREW_POUR_MS), which boils until BREW_MS ('brew'); the
// result comes out of it ('result'). Like a booster, the fusion is settled the
// instant the button is pressed (onFuse pays, rolls and saves, see handleFuse
// in BoosterScreen): what follows only stages it, and a tap skips it. The
// .alchemy-* keyframes in index.css are written against these two durations,
// as is the 'brew' event in haptics.js.
const BREW_POUR_MS=500, BREW_MS=2100
const ALCHEMY_SMOKE=[{x:-34,d:0},{x:8,d:0.12},{x:36,d:0.05},{x:-12,d:0.22},{x:22,d:0.3}]
// The cauldron: a 560x517 cut-out of resources/art/chaudron.png (the
// full-size source, which the app does not load). The .alchemy-* styles place
// the liquid tint, the bubbles and the fire over it by its proportions.
const ALCHEMY_CAULDRON_IMAGE='/images/alchemy-cauldron.webp'
const ALCHEMY_BUBBLES=[{x:22,s:9,d:0},{x:46,s:6,d:0.5},{x:63,s:11,d:0.9},{x:80,s:7,d:0.25},{x:35,s:5,d:1.2}]
// The slots of a recipe, left to right: the card being improved in the middle,
// what is sacrificed for it on both sides (the weakest rarity outermost).
function alchemySlots(recipeKey){
  const req=ALCHEMY_RECIPES[recipeKey].requires
  const fuel=Object.entries(req).filter(([r])=>r!==recipeKey).flatMap(([r,n])=>Array.from({length:n},()=>r))
    .sort((a,b)=>ALCHEMY_RARITY_ORDER.indexOf(a)-ALCHEMY_RARITY_ORDER.indexOf(b))
  const left=[],right=[]
  fuel.forEach((r,i)=>{if(i%2)right.unshift(r);else left.push(r)})
  const slot=(rarity,target)=>({rarity,target})
  return[...left.map(r=>slot(r,false)),...Array.from({length:req[recipeKey]||0},()=>slot(recipeKey,true)),...right.map(r=>slot(r,false))]
}
// `flasks`: the charges of the two flasks that change a fusion (potions.js),
// {transmutation, prudence}: the gauge shows the better chance, the result
// says what a flask did. The fusion itself is settled by onFuse (handleFuse).
function AlchemyLab({collection,coins,soundEnabled,onFuse,onClose,onZoom,flasks}){
  const boost=flasks?.transmutation>0?ALCHEMY_FLASK_BONUS:0,shield=flasks?.prudence>0
  const[recipeKey,setRecipeKey]=useState(()=>{
    // open on the first recipe the collection can pay for
    const can=k=>Object.entries(ALCHEMY_RECIPES[k].requires).every(([r,n])=>collection.filter(c=>c.rarity===r).length>=n)
    return Object.keys(ALCHEMY_RECIPES).find(can)||Object.keys(ALCHEMY_RECIPES)[0]
  })
  const[picked,setPicked]=useState([])   // ids, in the order they were chosen
  const[phase,setPhase]=useState('pick')
  const[brew,setBrew]=useState(null)     // {slots,outcome,base,lost}: the fusion being staged
  const timerRef=useRef(null)
  const brewRef=useRef(null)
  useEffect(()=>()=>clearTimeout(timerRef.current),[])
  const recipe=ALCHEMY_RECIPES[recipeKey],range=ALCHEMY_SUCCESS_RANGE[recipeKey]
  const byId=new Map(collection.map(c=>[c.id,c]))
  const pickedCards=picked.map(id=>byId.get(id)).filter(Boolean)
  const countOf=r=>pickedCards.filter(c=>c.rarity===r).length
  const missing=k=>Object.entries(ALCHEMY_RECIPES[k].requires)
    .map(([r,n])=>[r,n-collection.filter(c=>c.rarity===r).length]).filter(([,n])=>n>0)
    .map(([r,n])=>`${n} ${RARITY_THEME[r].label.toLowerCase()}${n>1?'s':''}`)
  // each slot takes the next chosen card of its rarity
  const queue={}
  const slots=(phase==='pick'?alchemySlots(recipeKey):brew.slots).map(s=>{
    if(phase!=='pick')return s
    const pool=pickedCards.filter(c=>c.rarity===s.rarity),i=queue[s.rarity]||0
    queue[s.rarity]=i+1
    return{...s,card:pool[i]||null}
  })
  const ready=Object.entries(recipe.requires).every(([r,n])=>countOf(r)===n)
  const chance=alchemySuccessChance(recipeKey,pickedCards,boost)
  const target=pickedCards.find(c=>c.rarity===recipeKey)
  // a shiny card to improve rises one rarity and loses its shine; a shiny card among the sacrifices is only lost
  const rise=target?.foil?alchemyRise(recipeKey):null
  const foilFuel=pickedCards.filter(c=>c.foil&&c.rarity!==recipeKey).length
  // (said before the card is chosen: the two buttons never choose it)
  const foilHint=!rise&&collection.some(c=>c.foil&&c.rarity===recipeKey)&&!!alchemyRise(recipeKey)
  const base=pickedCards.length?Math.max(...pickedCards.map(c=>c.total)):0
  const lacking=missing(recipeKey)
  const blocked=lacking.length?`Il vous manque ${lacking.join(' et ')}.`
    :coins<ALCHEMY_COST?`Il vous faut ${ALCHEMY_COST} pièces.`
    :!ready?'Remplissez tous les emplacements.':null

  function toggle(card){
    if(phase!=='pick')return
    const quota=recipe.requires[card.rarity];if(!quota)return
    haptic('pick')
    setPicked(sel=>{
      if(sel.includes(card.id))return sel.filter(id=>id!==card.id)
      const same=sel.filter(id=>byId.get(id)?.rarity===card.rarity)
      // the slots of this rarity are taken: the card replaces the first one chosen
      const kept=same.length>=quota?sel.filter(id=>id!==same[0]):sel
      return[...kept,card.id]
    })
  }
  // 'best': the strongest cards to sacrifice, for the best odds; 'cheap': the
  // weakest ones, to keep the good ones. Either way the card improved is the
  // strongest of its rarity: the result is built on it. Neither puts a shiny
  // card in while plain ones are enough: sacrificed it is lost, improved it is
  // at risk, and that is the player's choice to make with a tap.
  function auto(mode){
    const ids=[]
    for(const[rarity,count]of Object.entries(recipe.requires)){
      const all=collection.filter(c=>c.rarity===rarity).sort((a,b)=>a.total-b.total),plain=all.filter(c=>!c.foil)
      const pool=plain.length>=count?plain:all
      const take=rarity===recipeKey||mode==='best'?pool.slice(-count):pool.slice(0,count)
      ids.push(...take.map(c=>c.id))
    }
    setPicked(ids);haptic('place')
  }
  function chooseRecipe(k){if(k!==recipeKey){setRecipeKey(k);setPicked([])}}
  function reveal(){
    clearTimeout(timerRef.current)
    const b=brewRef.current;if(!b||b.shown)return
    b.shown=true
    setPhase('result')
    if(b.outcome.failed){snd('destroy',soundEnabled);haptic('loss')}
    else{snd(b.outcome.jackpot||rarityTier(b.outcome.card.rarity)>=1?'chime-high':'chime',soundEnabled);haptic('reveal-'+b.outcome.card.rarity)}
  }
  function fuse(){
    if(phase!=='pick'||blocked)return
    const outcome=onFuse(recipeKey,pickedCards)
    if(!outcome)return
    const staged={slots,outcome,base,lost:pickedCards.length,shown:false}
    brewRef.current=staged
    setBrew(staged);setPicked([]);setPhase('brew')
    snd('power',soundEnabled);haptic('brew')
    timerRef.current=setTimeout(reveal,BREW_MS)
  }
  function again(){brewRef.current=null;setBrew(null);setPhase('pick')}

  const outcome=brew?.outcome
  const won=phase==='result'&&outcome&&!outcome.failed
  const mid=(slots.length-1)/2
  const stageColor=won?RARITY_THEME[outcome.card.rarity].color:RARITY_THEME[recipeKey].color
  return(
    <div className="alchemy-lab" data-alchemy-lab={phase} onClick={phase==='brew'?reveal:undefined}>
      <div className="alchemy-lab-inner">
        {/* (the close button on the left: the coin badge sits over the top right corner) */}
        <div className="flex items-center gap-3">
          <button type="button" onClick={onClose} disabled={phase==='brew'} aria-label="Fermer l'alchimie"
            className={`wood-btn w-9 h-9 shrink-0 rounded-full flex items-center justify-center text-amber-200 ${phase==='brew'?'opacity-40':''}`}><Sign name="cross" size={18}/></button>
          <h3 className="text-amber-200 font-black text-xl flex items-center gap-2" style={CINZEL_DEC}><Emblem name="cauldron" size={28}/> Alchimie</h3>
        </div>

        {phase==='pick'&&(
          <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label="Recette">
            {Object.entries(ALCHEMY_RECIPES).map(([k,r])=>{
              const on=k===recipeKey,lack=missing(k)
              return(
                <button key={k} type="button" role="radio" aria-checked={on} data-alchemy-recipe={k} onClick={()=>chooseRecipe(k)}
                  className={`alchemy-recipe ${on?'alchemy-recipe-on':''}`} style={{'--rar':RARITY_THEME[k].color}}>
                  <span className="alchemy-recipe-title" style={CINZEL}>Carte {r.label}</span>
                  <span className="alchemy-recipe-need">{Object.entries(r.requires).filter(([x])=>x!==k).map(([x,n])=>`${n} ${RARITY_THEME[x].label.toLowerCase()}${n>1?'s':''}`).join(' + ')} en sacrifice</span>
                  {lack.length>0&&<span className="alchemy-recipe-lack">Manque {lack.join(', ')}</span>}
                </button>
              )
            })}
          </div>
        )}

        <div className={`alchemy-stage alchemy-stage-${phase} ${phase==='result'?(won?'alchemy-won':'alchemy-lost'):''}`} style={{'--rar':stageColor}}>
          <div className="alchemy-slots">
            {slots.map((s,i)=>(
              <button key={i} type="button" data-alchemy-slot={s.target?'target':s.rarity} disabled={phase!=='pick'||!s.card} onClick={()=>s.card&&toggle(s.card)}
                className={`alchemy-slot ${s.target?'alchemy-slot-target':''} ${s.card?'alchemy-slot-full':''}`}
                style={{'--slot':RARITY_THEME[s.rarity].color,'--dx':`${(mid-i)*62}px`,'--delay':`${Math.abs(mid-i)*70}ms`}}>
                <span className="alchemy-slot-card">
                  {s.card?<BoosterCardFace key={s.card.id} card={s.card} size="fluid"/>
                    :<span className="alchemy-slot-hint">{RARITY_THEME[s.rarity].label}</span>}
                </span>
                <span className="alchemy-slot-tag">{s.target?'À améliorer':'Sacrifice'}</span>
              </button>
            ))}
          </div>
          <div className="alchemy-cauldron" aria-hidden="true">
            <img className="alchemy-pot" src={ALCHEMY_CAULDRON_IMAGE} alt="" draggable={false}/>
            <div className="alchemy-liquid"/>
            <div className="alchemy-glow"/>
            {ALCHEMY_BUBBLES.map((b,i)=><span key={i} className="alchemy-bubble" style={{left:`${b.x}%`,width:b.s,height:b.s,animationDelay:`${b.d}s`}}/>)}
            {phase==='result'&&!won&&ALCHEMY_SMOKE.map((p,i)=><span key={i} className="alchemy-smoke" style={{'--sx':`${p.x}px`,animationDelay:`${p.d}s`}}/>)}
          </div>
          {/* The new card rises out of the cauldron, over where the slots were. */}
          {won&&(
            <div className="alchemy-result">
              <div className="alchemy-burst"/>
              <div className="alchemy-rise"><BoosterCardFace card={outcome.card} animate onClick={()=>onZoom(outcome.card)}/></div>
            </div>
          )}
        </div>

        {phase==='brew'&&<p className="text-center text-slate-400 text-xs">Touchez pour passer</p>}

        {phase==='result'&&(
          <div className="flex flex-col items-center gap-1 text-center" data-alchemy-result={won?(outcome.jackpot?'jackpot':'success'):'failed'}>
            {won?(
              <>
                <p className="alchemy-verdict" style={{...CINZEL_DEC,color:RARITY_THEME[outcome.card.rarity].color}}>{outcome.jackpot?'Coup de maître !':'Fusion réussie !'}</p>
                <p className="text-amber-100 text-sm font-bold" style={CINZEL}>
                  {RARITY_THEME[outcome.card.rarity].label} · {outcome.card.total} pts <span className="text-emerald-300">(+{outcome.card.total-brew.base})</span>
                </p>
                {outcome.risen&&<p className="text-amber-200 text-xs font-bold" data-alchemy-risen>Votre carte est montée d'une rareté et n'est plus brillante.</p>}
                <p className="text-slate-400 text-xs">La carte a rejoint votre collection.</p>
              </>
            ):(
              <>
                <p className="alchemy-verdict text-red-400" style={CINZEL_DEC}>La fusion a échoué</p>
                {outcome.saved
                  ?<>
                    <FlaskNote id="prudence">Votre carte {RARITY_THEME[outcome.saved.rarity].label.toLowerCase()} de {outcome.saved.total} pts vous est rendue</FlaskNote>
                    <p className="text-slate-300 text-sm">Les {brew.lost-1} cartes sacrifiées sont perdues.</p>
                  </>
                  :<p className="text-slate-300 text-sm">Les {brew.lost} cartes sacrifiées sont perdues.</p>}
              </>
            )}
            <div className="flex gap-2 justify-center flex-wrap mt-3">
              <MedBtn onClick={again} color="#c084fc" icon={<Emblem name="cauldron" size={20}/>}>Nouvelle fusion</MedBtn>
              <MedBtn onClick={onClose} color="#e8c766" icon={<Sign name="check" size={14}/>}>Terminer</MedBtn>
            </div>
          </div>
        )}

        {phase==='pick'&&(
          <>
            <div data-alchemy-chance={chance==null?'':Math.round(chance*100)}>
              <div className="flex items-baseline justify-between gap-2 mb-1">
                <span className="text-slate-200 text-xs">Chances de réussite</span>
                <span className={`font-black ${chance==null?'text-slate-500 text-sm':'text-purple-200 text-lg'}`} style={CINZEL}>{chance==null?'?':`${Math.round(chance*100)} %`}</span>
              </div>
              <div className="alchemy-gauge">
                <div className="alchemy-gauge-zone" style={{left:`${range.min*100}%`,width:`${(range.max-range.min)*100}%`}}/>
                <div className="alchemy-gauge-fill" style={{width:`${(chance||0)*100}%`}}/>
              </div>
              <p className="text-slate-400 text-[11px] leading-snug mt-1.5">
                Plus les cartes sacrifiées sont fortes, plus la fusion a de chances de réussir ({Math.round(range.min*100)} à {Math.round(range.max*100)} %).
                {rise?` Réussite : votre carte brillante devient ${RARITY_THEME[rise.rarity].label.toLowerCase()} (${rise.min} à ${rise.max} pts), mais n'est plus brillante. Échec : ${shield?'les sacrifices sont perdus':'tout est perdu'}.`
                  :target?` Réussite : une carte de ${base+1} à ${base+3} pts. Échec : ${shield?'les sacrifices sont perdus':'tout est perdu'}.`:' En cas d\'échec, toutes les cartes sont perdues.'}
              </p>
              {foilHint&&<p className="text-amber-200 text-[11px] leading-snug mt-1.5" data-alchemy-foil-hint>Une carte brillante que vous améliorez monte d'une rareté si la fusion réussit, mais n'est plus brillante ensuite.</p>}
              {foilFuel>0&&<p className="text-amber-300 text-[11px] font-bold leading-snug mt-1.5" data-alchemy-foil-fuel>Une carte brillante est placée en sacrifice : elle sera perdue, que la fusion réussisse ou non.</p>}
              {/* (the flasks waiting in the shop's reserve: potions.js) */}
              {(boost>0||shield)&&(
                <div className="flex flex-col items-center gap-1 mt-1.5" data-alchemy-flasks>
                  {boost>0&&<FlaskNote id="transmutation">+{Math.round(boost*100)} % de réussite (encore {chargesWords('transmutation',flasks.transmutation)})</FlaskNote>}
                  {shield&&<FlaskNote id="prudence">En cas d'échec, la carte à améliorer vous est rendue</FlaskNote>}
                </div>
              )}
            </div>

            <div className="flex gap-2 flex-wrap">
              <MedBtn onClick={()=>auto('best')} disabled={lacking.length>0} title="Sacrifie vos cartes les plus fortes : les meilleures chances" color="#c084fc" icon={<Sign name="wand" size={13}/>} className="flex-1 !py-2">Chances max</MedBtn>
              <MedBtn onClick={()=>auto('cheap')} disabled={lacking.length>0} title="Sacrifie vos cartes les plus faibles : vous gardez les bonnes" color="#34d399" icon={<Sign name="wand" size={13}/>} className="flex-1 !py-2">Cartes faibles</MedBtn>
              <MedBtn onClick={()=>setPicked([])} disabled={!picked.length} title="Vider les emplacements" color="#a89484" icon={<Sign name="undo" size={13}/>} className="!py-2"/>
            </div>

            {Object.entries(recipe.requires).map(([rarity,count])=>{
              const pool=collection.filter(c=>c.rarity===rarity).sort((a,b)=>b.total-a.total)
              return(
                <div key={rarity}>
                  <p className="text-xs font-bold mb-1.5 flex items-center justify-between" style={{...CINZEL,color:RARITY_THEME[rarity].color}}>
                    <span>{RARITY_THEME[rarity].label}s{rarity===recipeKey?' (la carte à améliorer)':''}</span>
                    <span>{countOf(rarity)}/{count}</span>
                  </p>
                  {pool.length===0
                    ?<p className="text-slate-500 text-xs">Aucune dans votre collection.</p>
                    :<div className="grid grid-cols-5 gap-1.5">
                      {pool.map(c=>{
                        const on=picked.includes(c.id)
                        return(
                          <div key={c.id} className="relative">
                            <button type="button" data-alchemy-card={c.id} onClick={()=>toggle(c)} aria-pressed={on} className={`deck-pick ${on?'alchemy-picked':''}`}>
                              <BoosterCardFace card={c} size="fluid"/>
                              {on&&<span className="alchemy-check"><Sign name="check" size={18}/></span>}
                            </button>
                            <button type="button" onClick={()=>onZoom(c)} aria-label="Voir la carte en grand" className="deck-zoom"><Emblem name="lens" size={14}/></button>
                          </div>
                        )
                      })}
                    </div>}
                </div>
              )
            })}

            <div className="alchemy-fuse">
              {blocked&&<p data-alchemy-blocked className="text-amber-300 text-xs text-center mb-1.5">{blocked}</p>}
              <MedBtn onClick={fuse} disabled={!!blocked} color="#c084fc" icon={<Sign name="sparkles" size={15}/>} className="w-full !py-3">Fusionner ({ALCHEMY_COST} pièces)</MedBtn>
            </div>
          </>
        )}
      </div>
    </div>
  )
}

function BoosterScreen({onBack,user,ownedSkins,coins,onEarnCoins,onSellCard,onSpendCoins,freeBoosters=0,onUseFreeBooster,progress,onStreak,onQuestEvent,onUsePotion,soundEnabled,onPlay,onDeckBuilder,onBooster,onAccount,onShop,onSocial,unreadCount}){
  const{decks,collection,setCollection,setDeletedCollectionIds,moveToDeck}=usePlayerLibrary(user)
  const[lastBoosterAt,setLastBoosterAt]=useState(()=>loadLastBoosterAt())
  const[opening,setOpening]=useState(false)
  const[pendingCards,setPendingCards]=useState(null)
  const[revealCount,setRevealCount]=useState(0)
  const[charging,setCharging]=useState(-1) // index of the rare card building up to its turn, -1 when none
  const[coinToast,setCoinToast]=useState(null)
  const[streakToast,setStreakToast]=useState(null) // {day,rare,saved,lucky}: what the streak and the flasks added to the booster being shown (day 0: not the booster of the day)
  // Bumped by BoosterCountdown the moment the daily cooldown runs out, only to
  // re-evaluate canOpen: the per-second ticking itself lives in that component.
  const[,setCooldownTick]=useState(0)
  const[zoomedCard,setZoomedCard]=useState(null)
  const[alchemyOpen,setAlchemyOpen]=useState(false) // the lab (AlchemyLab) keeps its own state
  // Until the cloud fetch resolves, lastBoosterAt only reflects THIS device's local
  // record — briefly showing the booster as openable even if it was already opened
  // elsewhere today. Gate canOpen on this so the button can't flash active.
  const[cloudReady,setCloudReady]=useState(!user)
  const timersRef=useRef([])

  // Decks/collection sync lives in usePlayerLibrary; only the daily-booster
  // timestamp is specific to this screen.
  useEffect(()=>{
    setCloudReady(false)
    if(!user){setCloudReady(true);return}
    let cancelled=false
    const ask=()=>loadCloudLastBooster(user.uid).then(cLast=>{
      if(cancelled)return
      if(cLast)setLastBoosterAt(prev=>Math.max(prev,cLast))
      setCloudReady(true)
    }).catch(()=>{if(!cancelled)setCloudReady(true)})
    ask()
    // (asked again when the game comes back to the front: the booster of the
    // day may have been opened on another device while this screen stayed open)
    const onBack=()=>{if(!document.hidden)ask()}
    document.addEventListener('visibilitychange',onBack)
    return()=>{cancelled=true;document.removeEventListener('visibilitychange',onBack)}
    // eslint-disable-next-line react-hooks/exhaustive-deps
  },[user?.uid])
  useEffect(()=>()=>{timersRef.current.forEach(clearTimeout)},[])

  const remainingMs=msUntilNextBooster(lastBoosterAt)
  const canOpen=cloudReady&&remainingMs<=0&&!opening&&!pendingCards
  const displayCollection=pendingCards?collection.filter(c=>!pendingCards.some(p=>p.id===c.id)):collection

  // A booster whose price the balance does not reach: CoinShortfall says what
  // is missing and where coins are got.
  const[short,setShort]=useState(null)
  const buyBooster=(mode,name,price)=>coins<price?setShort({name,price}):handleOpenBooster(mode)
  function handleOpenBooster(mode='daily'){
    if(opening||pendingCards)return
    // (`sure`: the rare booster, bought with its guarantee)
    const sure=mode==='sure'
    if(mode==='paid'||sure){
      // A bought booster is extra — it doesn't touch the free daily slot, so it
      // can't be used to either skip or double up on today's free one.
      if(!onSpendCoins(sure?BOOSTER_RARE_PRICE:BOOSTER_PRICE))return
    }else if(mode==='credit'){
      // Same idea for a booster of the reserve (progress.boosters) — also extra, also doesn't touch the daily slot.
      if(freeBoosters<=0)return
      onUseFreeBooster?.()
    }else if(!canOpen)return
    // Everything that matters is settled right here, in the same tick as the
    // payment: the cards are rolled and saved, the daily slot is consumed, the
    // coin reward is credited. Only the SHOW is delayed below. The roll used to
    // sit inside the 900ms pack-opening timer, which is cancelled on unmount:
    // leaving the screen during the animation meant the coins (or the
    // booster of the reserve) were gone and no card was ever generated.
    // The free booster of the day carries the streak (progress.js): a few
    // coins more from day to day, and a rare card at least in the seventh.
    const streak=mode==='daily'?onStreak?.():null
    // A flask of chance (potions.js): a rare card at least in this pack,
    // whichever kind of pack it is. When the streak or the pack itself already
    // gives one, the flask waits for the next pack.
    const lucky=!streak?.reward.rare&&!sure&&potionCharges(progress,'chance')>0
    if(lucky)onUsePotion?.('chance')
    const cards=openBoosterPack(ownedSkins,{rare:!!streak?.reward.rare||lucky||sure})
    setCollection(c=>[...c,...cards])
    if(mode==='daily'){
      const ts=Date.now()
      setLastBoosterAt(ts);saveLastBoosterAt(ts)
      if(user)saveCloudLastBooster(user.uid,ts).catch(()=>{})
      // (the two reminders of reminders.js: the next booster, the streak about to end)
      if(streak)scheduleBoosterReminders({readyAt:ts+BOOSTER_COOLDOWN_MS,streak:streak.count,streakEndsAt:ts+STREAK_GRACE_MS,
        rareNext:!!streakNext(streak.p,ts+BOOSTER_COOLDOWN_MS).reward.rare})
    }
    onQuestEvent?.('booster')
    kpi('booster_1')
    // (the shiny cards of the pack count toward their achievement)
    const foils=cards.filter(c=>c.foil).length
    if(foils)onQuestEvent?.('foil',foils)
    setStreakToast(streak||lucky||sure?{day:streak?.day||0,rare:!!streak?.reward.rare,saved:!!streak?.saved,lucky,sure}:null)
    const reward=rnd(BOOSTER_COIN_MIN,BOOSTER_COIN_MAX)+(streak?.reward.coins||0)
    // The coins burst out of the pack as it pops open and fly to the balance
    // (the pack of the full-screen sequence, found when they leave: it is not
    // rendered yet at this point).
    onEarnCoins(reward,'[data-booster-pack]',{delay:PACK_BURST_MS})
    setPendingCards(cards)
    setRevealCount(0)
    setCharging(-1)
    // Shown with the "Continuer" button and cleared by handleCloseReveal, not
    // by a timer of its own (one used to expire before the last card had turned).
    setCoinToast(reward)
    setOpening(true)
    // The whole sequence on one timeline (see BoosterOpening); skipReveal
    // cancels what is left of it.
    const later=(ms,fn)=>timersRef.current.push(setTimeout(fn,ms))
    haptic('power')
    later(PACK_BURST_MS,()=>{setOpening(false);snd('destroy',soundEnabled);haptic('kill')})
    let t=PACK_BURST_MS+DEAL_MS
    cards.forEach((card,i)=>{
      const rarity=card.rarity||'common',wait=REVEAL_SUSPENSE_MS[rarity]||0
      if(wait){later(t,()=>{setCharging(i);haptic('pick')});t+=wait}
      later(t,()=>{
        setCharging(-1)
        setRevealCount(n=>Math.max(n,i+1))
        haptic('reveal-'+rarity) // the rarer the card, the heavier it lands
        snd(rarityTier(rarity)>=3?'chime-high':rarityTier(rarity)>=1?'chime':'place-weak',soundEnabled)
      })
      t+=REVEAL_STEP_MS
    })
  }
  // A tap during the sequence: everything is shown at once.
  function skipReveal(){
    if(!pendingCards)return
    timersRef.current.forEach(clearTimeout);timersRef.current=[]
    setOpening(false);setCharging(-1);setRevealCount(pendingCards.length)
  }
  function handleCloseReveal(){setPendingCards(null);setRevealCount(0);setCharging(-1);setCoinToast(null);setStreakToast(null)}
  function handleAssignToDeck(cardId,deckId){
    const card=collection.find(c=>c.id===cardId)
    if(card&&moveToDeck([card],deckId))haptic('place')
  }
  // The forge: paid, then the card is written with its new faces (updatedAt
  // makes this copy the one a merge with the account keeps).
  const[forgingId,setForgingId]=useState(null)
  function handleForge(cardId,plan){
    if(!onSpendCoins(plan.price))return
    setCollection(c=>c.map(x=>x.id===cardId?{...x,values:plan.values,updatedAt:Date.now()}:x))
    setForgingId(null);haptic('place');snd('power',soundEnabled)
    onQuestEvent?.('forge')
  }
  function handleSellCard(cardId,originEl){
    const card=collection.find(c=>c.id===cardId);if(!card)return
    setCollection(c=>c.filter(x=>x.id!==cardId))
    setDeletedCollectionIds(ids=>ids.includes(cardId)?ids:[...ids,cardId])
    // The sale's coins fly out of the button that was just pressed (measured
    // by flyCoins right away: this row is gone on the next render).
    onSellCard(card,originEl)
  }
  // A fusion, settled in one go: the recipe is checked against the collection,
  // the coins are spent, the roll is made and the collection saved. AlchemyLab,
  // which calls this, only stages the outcome it gets back (null: refused), so
  // leaving the screen during its animation loses nothing.
  function handleFuse(recipeKey,cards){
    const recipe=ALCHEMY_RECIPES[recipeKey];if(!recipe)return null
    const ids=cards.map(c=>c.id)
    const fits=new Set(ids).size===ids.length&&cards.every(c=>collection.some(x=>x.id===c.id))
      &&cards.every(c=>recipe.requires[c.rarity])
      &&Object.entries(recipe.requires).every(([rarity,count])=>cards.filter(c=>c.rarity===rarity).length===count)
    if(!fits||!onSpendCoins(ALCHEMY_COST))return null
    onQuestEvent?.('fuse')
    // The flasks (potions.js). Transmutation: a better chance, one charge per
    // fusion. Prudence: a fusion that fails gives back the card that was to be
    // improved (the one of the recipe's own rarity); it is only spent then.
    const boosted=potionCharges(progress,'transmutation')>0
    if(boosted)onUsePotion?.('transmutation')
    const outcome=runAlchemy(recipeKey,cards,ownedSkins,boosted?ALCHEMY_FLASK_BONUS:0)
    if(boosted)outcome.boosted=true
    const saved=outcome.failed&&potionCharges(progress,'prudence')>0?cards.find(c=>c.rarity===recipeKey)||null:null
    if(saved){outcome.saved=saved;onUsePotion?.('prudence')}
    const gone=ids.filter(id=>id!==saved?.id)
    setCollection(c=>{
      const remaining=c.filter(x=>!gone.includes(x.id))
      return outcome.failed?remaining:[...remaining,outcome.card]
    })
    setDeletedCollectionIds(prev=>Array.from(new Set([...prev,...gone])))
    return outcome
  }

  if(!user)return(
    <div className="bg-charta min-h-screen flex flex-col items-center justify-center gap-5 px-4">
      <Emblem name="lock" size={76} className="select-none"/>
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
      <div className="min-h-screen pt-[calc(3.5rem+var(--safe-top))] pb-28 px-4 flex flex-col items-center overflow-y-auto">
      {/* Back button: at the top of the page, not pinned to the screen, where it
          covered the title as soon as the page scrolled. */}
      <BackButton onClick={onBack} compact className="absolute top-[calc(0.75rem+var(--safe-top))] left-3 z-20">Menu</BackButton>
      <CoinBadge coins={coins} onClick={pendingCards||alchemyOpen?undefined:coinsDoor(onShop)} raised={!!pendingCards||alchemyOpen}/>
      {short&&<CoinShortfall short={short} coins={coins} onCoins={coinsDoor(onShop,packFor(short.price-coins).id)} onClose={()=>setShort(null)}/>}
      {forgingId&&collection.some(c=>c.id===forgingId)&&<ForgeDialog card={collection.find(c=>c.id===forgingId)} coins={coins} onForge={plan=>handleForge(forgingId,plan)} onClose={()=>setForgingId(null)}/>}

      <CardZoomOverlay card={zoomedCard} onClose={()=>setZoomedCard(null)}/>
      {pendingCards&&<BoosterOpening cards={pendingCards} opening={opening} revealCount={revealCount} charging={charging} reward={coinToast||0} streak={streakToast}
        onSkip={skipReveal} onClose={handleCloseReveal} onZoom={setZoomedCard}/>}

      <div className="max-w-lg w-full">
        <h2 className="text-3xl font-black mb-1" style={{...CINZEL_DEC,background:'linear-gradient(to bottom,#ffe566,#c9a020)',WebkitBackgroundClip:'text',WebkitTextFillColor:'transparent',filter:'drop-shadow(0 1px 10px rgba(0,0,0,1))'}}>Booster de Cartes</h2>
        <p className="text-xs mb-5 text-slate-300 drop-shadow-[0_1px_3px_rgba(0,0,0,0.9)]">
          Un booster gratuit de 5 cartes chaque jour. À tout moment, un booster de plus pour {BOOSTER_PRICE} pièces, ou un booster rare pour {BOOSTER_RARE_PRICE} : au moins une carte rare parmi les 5.
        </p>

        <div className="rounded-xl p-6 mb-6 border border-amber-900/40 flex flex-col items-center gap-4 min-h-[220px] justify-center" style={{background:'rgba(8,5,2,0.78)'}}>
          {/* The opening itself plays full screen (BoosterOpening, above): this
              panel only ever shows the pack waiting to be opened. */}
          <button type="button" onClick={()=>handleOpenBooster('daily')} disabled={!canOpen} data-booster-daily
            aria-label="Ouvrir le booster du jour" className={`booster-pack-btn ${canOpen?'booster-pack-idle':''}`}>
            <img src={BOOSTER_PACK_IMAGE} alt="" draggable={false}/>
            <span className="booster-pack-sheen" aria-hidden="true"/>
          </button>
          {!cloudReady
            ?<p className="text-slate-400 text-sm">Vérification…</p>
            :canOpen
              ?<p className="text-amber-300 font-bold" style={CINZEL}>Ouvrir le booster du jour</p>
              :remainingMs>0
                ?<p className="text-slate-400 text-sm tabular-nums"><BoosterCountdown lastBoosterAt={lastBoosterAt} onReady={()=>setCooldownTick(n=>n+1)}/></p>
                :<p className="text-slate-400 text-sm">Ouverture en cours…</p>}
          {freeBoosters>0&&(
            <MedBtn onClick={()=>handleOpenBooster('credit')} disabled={!!pendingCards} data-booster-credit=""
              color="#34d399" icon={<StarEmblem on size={19}/>}>
              {freeBoosters>1?`Ouvrir un booster gagné (${freeBoosters})`:'Ouvrir le booster gagné'}
            </MedBtn>
          )}
          {freeBoosters>0&&<p className="text-slate-400 text-[11px] text-center -mt-1" data-booster-reserve>Gagné en jouant : niveau, campagne, coffre ou album.</p>}
          <div className="flex flex-wrap justify-center gap-2" data-booster-shop>
            <MedBtn onClick={()=>buyBooster('paid','Booster',BOOSTER_PRICE)} disabled={!!pendingCards} short={coins<BOOSTER_PRICE}
              color="#f59e0b" icon={<Emblem name="coin" size={17}/>}>
              Booster ({BOOSTER_PRICE})
            </MedBtn>
            <MedBtn onClick={()=>buyBooster('sure','Booster rare',BOOSTER_RARE_PRICE)} disabled={!!pendingCards} short={coins<BOOSTER_RARE_PRICE}
              color="#a78bfa" icon={<Sign name="sparkles" size={14}/>}>
              Booster rare ({BOOSTER_RARE_PRICE})
            </MedBtn>
          </div>
          <p className="text-slate-400 text-[11px] text-center -mt-1">Booster rare : une carte rare au moins est garantie.</p>
          <BoosterOdds/>
          {potionCharges(progress,'chance')>0&&<FlaskNote id="chance">Carte rare garantie dans votre prochain booster</FlaskNote>}
          {progress&&<StreakStrip progress={progress} ready={canOpen}/>}
        </div>

        <div className="rounded-xl p-4 mb-6 border border-amber-900/40 flex items-center justify-between gap-3" style={{background:'rgba(8,5,2,0.78)'}}>
          <p className="text-slate-300 text-xs leading-relaxed flex-1">
            <span className="text-amber-300 font-bold" style={CINZEL}>Alchimie</span> : jetez des cartes dans le chaudron pour en améliorer une ({ALCHEMY_COST} pièces la fusion). Plus le sacrifice est fort, meilleures sont vos chances ; en cas d'échec, tout est perdu.
          </p>
          <MedBtn onClick={()=>setAlchemyOpen(true)} disabled={!!pendingCards} color="#c084fc" icon={<Emblem name="cauldron" size={20}/>} className="shrink-0">Alchimie</MedBtn>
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
                    {c.foil&&<span className="foil-tag" style={CINZEL} data-foil-tag>Brillante</span>}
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
                  {forgePlan(c)&&<MedBtn onClick={()=>setForgingId(c.id)} title="Forger : renforcer les angles faibles" color="#e8c766" icon={<Emblem name="forge" size={19}/>} className="!px-2 !py-2 shrink-0" data-forge-btn={c.id} aria-label="Forger"/>}
                  <MedBtn onClick={e=>handleSellCard(c.id,e.currentTarget)} title={`Vendre pour ${sellValue(c)} pièces`} color="#f59e0b" icon={<Emblem name="coin" size={17}/>} className="!px-2.5 !py-2 shrink-0">
                    {sellValue(c)}
                  </MedBtn>
                </div>
              ))}
            </div>
          )}
      </div>
      <BottomNav active="booster" onPlay={onPlay} onDeckBuilder={onDeckBuilder} onBooster={onBooster} onAccount={onAccount} onShop={onShop} onSocial={onSocial} unreadCount={unreadCount} user={user}/>
      </div>
      {alchemyOpen&&<AlchemyLab collection={collection} coins={coins} soundEnabled={soundEnabled}
        flasks={{transmutation:potionCharges(progress,'transmutation'),prudence:potionCharges(progress,'prudence')}}
        onFuse={handleFuse} onClose={()=>setAlchemyOpen(false)} onZoom={setZoomedCard}/>}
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
//  SHOP SCREEN — spend coins on flasks, dyes and card portraits
// ═══════════════════════════════════════════════════════════════════════════════
// Three shelves, one tab each so that none has to be scrolled past: the flasks
// (potions.js: bought by the bottle, spent by use, never by the clock), the
// halos (bought once, worn or not) and the album of portraits, itself shown
// one series at a time. The purchases themselves are App's (handleBuyPotion,
// handleBuyTint, buySkin); `justBought` only plays the pop of the thing bought.
// The shop reopens on the shelf and the series it was left on (for the session).
const shopMemo={tab:'potions',set:null,want:null}
// The way to the coins from wherever a player looks at their balance or is
// short of it: where coins are sold (the Android app) the shop opens on its
// "Pièces" tab, `want` naming the pack to point at; elsewhere it opens as it
// was left, since that tab only says where coins are bought.
const coinsDoor=(onShop,want=null)=>()=>{if(storeAvailable()){shopMemo.tab='coins';shopMemo.want=want}onShop?.()}

// A price the balance does not reach (`short`: {name, price}): what is
// missing, the pack of coins that covers it where coins are sold, and the
// ways of earning them, which are always there and always said. Opened by a
// tap on such a price (MedBtn `short`), which used to be a button that did
// nothing and gave no reason.
// The forge of one card: before and after, and its price.
function ForgeDialog({card,coins,onForge,onClose}){
  const plan=forgePlan(card)
  if(!plan)return null
  const missing=plan.price-coins
  return(
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/75 screen-enter" data-forge={plan.points} onClick={onClose}>
      <div className="coin-short wood-btn rounded-2xl w-full max-w-sm flex flex-col gap-2.5" role="dialog" aria-label="Forge" onClick={e=>e.stopPropagation()}>
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-amber-200 font-black text-base flex items-center gap-2" style={CINZEL}><Emblem name="forge" size={24}/> <span>Forge</span></h3>
          <button type="button" onClick={onClose} aria-label="Fermer" className="text-slate-300 p-1 cursor-pointer"><Sign name="cross" size={18}/></button>
        </div>
        <p className="text-slate-200 text-xs leading-snug">Les angles trop faibles de cette carte sont renforcés, en prenant les points sur ses valeurs les plus fortes. Son total ne change pas.</p>
        <div className="forge-pair">
          <div className="forge-card"><BoosterCardFace card={card} size="fluid"/></div>
          <Sign name="right" size={18}/>
          <div className="forge-card" data-forge-after={CORNER_KEYS.map(k=>plan.values[k]).join(',')}><BoosterCardFace card={{...card,values:plan.values}} size="fluid"/></div>
        </div>
        <MedBtn onClick={()=>missing<=0&&onForge(plan)} disabled={missing>0} color="#f59e0b" icon={<Emblem name="coin" size={17}/>} data-forge-go="">Forger pour {plural(plan.price,'pièce')}</MedBtn>
        <p className="text-slate-300 text-[11px] leading-snug">{missing>0?`Il vous manque ${plural(missing,'pièce')} : vous en avez ${coins}.`:`Vous avez ${plural(coins,'pièce')}.`}</p>
      </div>
    </div>
  )
}
function CoinShortfall({short,coins,onCoins,onClose}){
  const missing=Math.max(1,short.price-coins),sells=storeAvailable(),pack=packFor(missing)
  return(
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/75 screen-enter" data-coin-short={missing} onClick={onClose}>
      <div className="coin-short wood-btn rounded-2xl w-full max-w-sm flex flex-col gap-2.5" role="dialog" aria-label="Pièces manquantes" onClick={e=>e.stopPropagation()}>
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-amber-200 font-black text-base flex items-center gap-2" style={CINZEL}><Emblem name="coin" size={22}/> <span>Il vous manque {plural(missing,'pièce')}</span></h3>
          <button type="button" onClick={onClose} aria-label="Fermer" className="text-slate-300 p-1 cursor-pointer"><Sign name="cross" size={18}/></button>
        </div>
        <p className="text-slate-200 text-xs leading-snug"><b className="text-amber-100">{short.name}</b><span> : {short.price} pièces. Vous en avez {coins}.</span></p>
        {sells&&(
          <>
            <div className="coin-pack" data-short-pack={pack.id}>
              <div className="coin-pack-art coin-short-art"><LootArt name={pack.art} size={60}/></div>
              <div className="flex-1 min-w-0">
                <p className="text-amber-200 font-bold text-sm leading-tight" style={CINZEL}>{pack.name}</p>
                <p className="coin-pack-amount"><Emblem name="coin" size={16}/> {pack.coins} pièces</p>
                <p className="coin-pack-worth">{pack.coins>=missing?'Couvre ce qu\'il vous manque.':'Le plus grand lot.'}</p>
              </div>
            </div>
            <MedBtn onClick={onCoins} color="#34d399" icon={<Emblem name="coin" size={17}/>}>Voir les lots de pièces</MedBtn>
          </>
        )}
        <p className="text-slate-300 text-[11px] leading-snug">
          {sells
            ?'Ou gagnez-les en jouant : booster du jour, quêtes, victoires, coffres, campagne.'
            :'Les pièces se gagnent en jouant : booster du jour, quêtes, victoires, coffres, campagne. Les lots de pièces s\'achètent dans l\'application Android du jeu.'}
        </p>
        <button type="button" className="social-link-inline self-center" onClick={onClose}>{sells?'Plus tard':'Compris'}</button>
      </div>
    </div>
  )
}
// How long the shop waits for the server's verdict on a purchase before it
// says that the coins will come by themselves, and after how long a purchase
// the server never answered is sent again.
const PURCHASE_WAIT_MS=30000
const PURCHASE_STALE_MS=2*60*1000
// The chances of a pack, in one line.
function BoosterOdds(){
  const o=boosterOdds()
  return(
    <p className="text-slate-400 text-[10.5px] text-center leading-snug" data-booster-odds>
      Chances par carte : commune {frNumber(o.common)} %, peu commune {frNumber(o.uncommon)} %, rare {frNumber(o.rare)} %, ultra rare {frNumber(o.ultra)} %, légendaire {frNumber(o.legendary)} %. Carte brillante : {frNumber(o.foil)} %.
    </p>
  )
}
// What the shop says after a purchase of coins (the answer of handleBuyCoins).
function purchaseNote(res){
  if(!res||res.cancelled)return null
  if(res.granted)return{ok:true,text:`${res.granted} pièces ajoutées à votre solde. Merci !`}
  if(res.already)return{ok:true,text:'Cet achat était déjà crédité sur votre compte.'}
  if(res.pending)return{text:'Paiement en attente : les pièces arriveront dès que Google Play l\'aura validé.'}
  if(res.waiting)return{text:'Achat enregistré. La vérification prend plus de temps que prévu : vos pièces arriveront d\'elles-mêmes, au plus tard au prochain lancement du jeu.'}
  if(res.owned)return{text:'Un achat précédent de ce lot est encore en cours de règlement. Réessayez dans un instant.'}
  if(res.refused)return{bad:true,text:'Cet achat n\'a pas pu être validé. Si vous avez été débité, écrivez-nous à l\'adresse indiquée dans les CGU.'}
  return{bad:true,text:'L\'achat n\'a pas abouti. Réessayez dans un instant.'}
}
// How long the destruction of a halo's sample plays in the shop (KillFx).
const HALO_DEMO_MS=900
// The sample of an animation: as long as the longest of them, and the look at
// the result before the card stands there again.
const FX_DEMO_MS=1250
function ShopScreen({onBack,coins,ownedSkins,onBuySkin,progress,onClaimSet,onBuyPotion,onBuyTint,onWearTint,onBuyEffect,onWearEffect,onBuyCoins,onRecoverPurchases,onLegal,onPlay,onDeckBuilder,onBooster,onAccount,onSocial,unreadCount,user}){
  const[zoomedSkin,setZoomedSkin]=useState(null)
  const[justBought,setJustBought]=useState(null)
  const purchaseTimerRef=useRef(null)
  useEffect(()=>()=>{if(purchaseTimerRef.current)clearTimeout(purchaseTimerRef.current)},[])
  function celebrate(id){
    setJustBought(id)
    if(purchaseTimerRef.current)clearTimeout(purchaseTimerRef.current)
    purchaseTimerRef.current=setTimeout(()=>setJustBought(null),1100)
  }
  function handleBuy(skin){if(onBuySkin(skin.id,skin.price))celebrate(skin.id)}
  const potions=progress?.potions
  // (a card of the player's own, to show a halo on: the light is what is sold)
  const tintSample=tint=>({id:`tint-${tint}`,owner:1,values:{top:6,right:4,bottom:5,left:3},total:18,rarity:'common',tint})
  const[tab,setTab]=useState(()=>(potions||shopMemo.tab==='skins'||shopMemo.tab==='coins'?shopMemo.tab:'skins'))
  const pickTab=id=>{shopMemo.tab=id;setTab(id)}
  // A price out of reach (CoinShortfall), and the pack of coins the player was
  // sent to, pointed at on the "Pièces" tab (`want`, from here or from the
  // screen that opened the shop).
  const[short,setShort]=useState(null)
  const[want,setWant]=useState(()=>{const w=shopMemo.want;shopMemo.want=null;return w})
  const pay=(item,buy)=>coins<item.price?setShort({name:item.name,price:item.price}):buy()
  function toCoins(id=null){setShort(null);setWant(id);pickTab('coins');window.scrollTo(0,0)}
  // The series shown: the one left open, else one whose reward waits, else the
  // first that is not complete.
  const setState=set=>{const have=skinSetOwned(set,ownedSkins),full=have===set.ids.length;return{have,full,due:full&&!!progress&&!progress.sets.includes(set.id)}}
  const[setId,setSetId]=useState(()=>shopMemo.set||(SKIN_SETS.find(x=>setState(x).due)||SKIN_SETS.find(x=>!setState(x).full)||SKIN_SETS[0]).id)
  const pickSet=id=>{shopMemo.set=id;setSetId(id)}
  // A tap on the sample of a halo plays what it does to a destruction.
  const[haloDemo,setHaloDemo]=useState(null)
  const demoTimerRef=useRef(null)
  useEffect(()=>()=>clearTimeout(demoTimerRef.current),[])
  function playHalo(id){
    clearTimeout(demoTimerRef.current)
    setHaloDemo({id,n:(haloDemo?.n||0)+1})
    haptic('kill')
    demoTimerRef.current=setTimeout(()=>setHaloDemo(null),HALO_DEMO_MS)
  }
  // A tap on the sample of an animation plays it: the card is destroyed, or
  // comes into play, then stands there again.
  const[fxDemo,setFxDemo]=useState(null)
  const fxTimerRef=useRef(null)
  useEffect(()=>()=>clearTimeout(fxTimerRef.current),[])
  function playFx(e){
    clearTimeout(fxTimerRef.current)
    setFxDemo({id:e.id,n:(fxDemo?.n||0)+1})
    haptic(e.kind==='kill'?'kill':'place')
    fxTimerRef.current=setTimeout(()=>setFxDemo(null),FX_DEMO_MS)
  }
  // The coins sold for money: the packs are the phone store's products, with
  // its prices (`priced`: undefined while they load, null when the device
  // cannot buy). The purchase itself is App's (handleBuyCoins); this only
  // shows what came of it.
  const canSell=storeAvailable()
  const[priced,setPriced]=useState(undefined)
  const[buying,setBuying]=useState(null)
  const[coinNote,setCoinNote]=useState(null)
  const aliveRef=useRef(true)
  useEffect(()=>()=>{aliveRef.current=false},[])
  useEffect(()=>{
    if(tab!=='coins'||!canSell||!user)return
    let live=true
    storeProducts(COIN_PACK_IDS).then(list=>{if(live)setPriced(list&&list.length?list:null)}).catch(()=>{if(live)setPriced(null)})
    // (a purchase the app did not see the end of: closed too soon, or paid later)
    onRecoverPurchases?.()
    return()=>{live=false}
    // eslint-disable-next-line react-hooks/exhaustive-deps
  },[tab,canSell,user?.uid])
  async function buyCoins(pack){
    if(buying)return
    setBuying(pack.id);setCoinNote(null)
    let res
    try{res=await onBuyCoins(pack.id,`[data-coin-pack="${pack.id}"] .coin-pack-art`)}catch{res={error:'ERROR'}}
    if(!aliveRef.current)return
    setBuying(null);setCoinNote(purchaseNote(res))
    if(res?.granted)celebrate(pack.id)
  }
  const ownedCount=SKIN_CATALOG.filter(x=>ownedSkins.includes(x.id)).length
  const tabs=[
    potions&&{id:'potions',label:'Fioles',icon:<Emblem name="flask" size={25}/>,count:`${POTIONS.filter(p=>chargesOf(potions,p.id)>0).length}/${POTIONS.length}`},
    potions&&{id:'tints',label:'Halos',icon:<Sign name="sparkles" size={18}/>,count:`${potions.tints.length}/${TINTS.length}`},
    potions&&{id:'fx',label:'Effets',icon:<Emblem name="el-feu" size={25}/>,count:`${potions.fx.length}/${EFFECTS.length}`},
    {id:'skins',label:'Portraits',icon:<Emblem name="portrait" size={24}/>,count:`${ownedCount}/${SKIN_CATALOG.length}`,dot:SKIN_SETS.some(x=>setState(x).due)},
    {id:'coins',label:'Pièces',icon:<Emblem name="coin" size={22}/>,count:canSell?'Achat':'Infos'},
  ].filter(Boolean)
  return(
    <div className="min-h-screen relative">
      <div className="bg-charta fixed inset-0 -z-10"/>
      <div className="min-h-screen pt-[calc(3.5rem+var(--safe-top))] pb-28 px-4 flex flex-col items-center overflow-y-auto">
        <BackButton onClick={onBack} compact className="absolute top-[calc(0.75rem+var(--safe-top))] left-3 z-20">Menu</BackButton>
        <CoinBadge coins={coins} onClick={canSell&&tab!=='coins'?()=>toCoins():undefined}/>
        {short&&<CoinShortfall short={short} coins={coins} onCoins={()=>toCoins(packFor(short.price-coins).id)} onClose={()=>setShort(null)}/>}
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
          <p className="text-xs mb-4 text-slate-300 drop-shadow-[0_1px_3px_rgba(0,0,0,0.9)]">
            Dépensez ici les pièces gagnées en jouant. Rien de ce qui se vend ici ne change la force d'une carte sur le plateau.
          </p>
          <div className={`shop-tabs ${tabs.length>4?'shop-tabs-many':''}`} role="tablist" aria-label="Rayons de la boutique" data-shop-tabs={tab}>
            {tabs.map(t=>(
              <button key={t.id} type="button" role="tab" aria-selected={tab===t.id} data-shop-tab={t.id}
                className={`shop-tab wood-btn ${tab===t.id?'shop-tab-on':''}`} style={CINZEL} onClick={()=>pickTab(t.id)}>
                {t.icon}<span>{t.label}</span><span className="shop-tab-count">{t.count}</span>
                {t.dot&&<i className="shop-dot" aria-hidden="true"/>}
              </button>
            ))}
          </div>

          {/* The coins sold for money: the Android app only, an account only. */}
          {tab==='coins'&&(
            <section className="mb-6" role="tabpanel" data-shop-coins={!canSell?'web':!user?'guest':priced===undefined?'loading':priced?'open':'closed'}>
              <div className="rounded-xl p-3 mb-3 border border-amber-900/40" style={{background:'rgba(8,5,2,0.78)'}}>
                <h3 className="text-amber-200 font-bold text-sm flex items-center gap-2" style={CINZEL}><Emblem name="coin" size={18}/> Pièces</h3>
                <p className="text-slate-300 text-[11px] mt-1.5 leading-snug">
                  {!canSell
                    ?'Les lots de pièces s\'achètent dans l\'application Android du jeu. Ici comme là-bas, les pièces se gagnent aussi en jouant : booster du jour, quêtes, victoires, coffres, campagne.'
                    :!user
                      ?'Connectez-vous pour acheter des pièces : un achat est attaché à votre compte, et vous suit d\'un appareil à l\'autre.'
                      :priced===undefined
                        ?'Ouverture de la boutique du téléphone...'
                        :priced
                          ?'Un coup de pouce : les pièces achetées s\'ajoutent à votre solde. Tout ce qui se vend en pièces se gagne aussi en jouant.'
                          :'Les achats ne sont pas disponibles sur cet appareil pour le moment. Les pièces se gagnent toujours en jouant.'}
                </p>
              </div>
              {canSell&&user&&priced&&(
                <>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {COIN_PACKS.map(p=>{
                      const sold=priced.find(x=>x.id===p.id),bonus=packBonus(p.id,priced),bought=justBought===p.id
                      return(
                        <div key={p.id} className={`coin-pack ${want===p.id?'coin-pack-want':''}`} data-coin-pack={p.id} data-coin-want={want===p.id?'':undefined}>
                          <div className={`coin-pack-art ${bought?'skin-purchase-pop':''}`}>
                            <LootArt name={p.art} size={72}/>
                            {bought&&<div className="absolute skin-purchase-burst pointer-events-none" style={{inset:'-40%'}}/>}
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="text-amber-200 font-bold text-sm leading-tight" style={CINZEL}>{p.name}</p>
                            <p className="coin-pack-amount"><Emblem name="coin" size={16}/> {p.coins} pièces</p>
                            <p className="coin-pack-worth">{want===p.id?'Couvre ce qu\'il vous manque.':`Soit ${Math.floor(p.coins/BOOSTER_PRICE)} boosters`}</p>
                            {bonus>0&&<p className="coin-pack-bonus">+{bonus} % de pièces</p>}
                          </div>
                          {sold
                            ?<MedBtn onClick={()=>buyCoins(p)} disabled={!!buying} color="#34d399" className="coin-pack-buy"><span data-i18n-skip="">{buying===p.id?'...':sold.priceString}</span></MedBtn>
                            :<span className="text-slate-400 text-[11px] font-bold shrink-0" style={CINZEL}>Indisponible</span>}
                        </div>
                      )
                    })}
                  </div>
                  {coinNote&&<p className={`coin-pack-note ${coinNote.ok?'coin-pack-note-ok':coinNote.bad?'coin-pack-note-bad':''}`} role="status" data-coin-note={coinNote.ok?'ok':coinNote.bad?'bad':'wait'}>{coinNote.text}</p>}
                  <p className="text-slate-400 text-[10.5px] mt-3 leading-snug">
                    Paiement par Google Play, au prix affiché. Les pièces sont une monnaie du jeu : elles ne s'échangent pas contre de l'argent et ne se remboursent pas une fois ajoutées à votre solde. Elles servent notamment à acheter des boosters, dont le contenu est tiré au sort.{' '}
                    {onLegal&&<button type="button" className="social-link-inline" onClick={()=>onLegal('cgu')}>Conditions d'utilisation</button>}
                  </p>
                  <BoosterOdds/>
                </>
              )}
            </section>
          )}

          {/* The flasks: each bottle holds a number of uses, shown as charges in
              reserve; an effect is spent by the thing it changes, nothing runs out
              with time. */}
          {potions&&tab==='potions'&&(
            <section className="mb-6" role="tabpanel" data-shop-potions>
              <div className="rounded-xl p-3 mb-3 border border-amber-900/40" style={{background:'rgba(8,5,2,0.78)'}}>
                <h3 className="text-amber-200 font-bold text-sm flex items-center gap-2" style={CINZEL}><Emblem name="flask" size={21}/> Fioles</h3>
                <p className="text-slate-300 text-[11px] mt-1.5 leading-snug">
                  {user
                    ?`Une fiole se vide à l'usage, jamais avec le temps : elle attend votre prochaine partie, fusion ou booster. Jusqu'à ${POTION_MAX_BOTTLES} flacons de chaque en réserve.`
                    :'Les fioles agissent sur des récompenses réservées aux comptes : connectez-vous pour en acheter.'}
                </p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {POTIONS.map(p=>{
                  const left=chargesOf(potions,p.id),room=canBuyPotion(potions,p.id),afford=coins>=p.price,bought=justBought===p.id
                  return(
                    <div key={p.id} className="shop-flask" data-potion={p.id} data-potion-charges={left} style={{'--flask':p.color}}>
                      <div className={`shop-flask-art ${bought?'skin-purchase-pop':''}`}>
                        <Flask id={p.id} size={64}/>
                        {bought&&<div className="absolute skin-purchase-burst pointer-events-none" style={{inset:'-40%'}}/>}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-amber-200 font-bold text-sm leading-tight" style={CINZEL}>{p.name}</p>
                        <p className="text-slate-200 text-[11px] leading-snug mt-0.5">{p.effect}</p>
                        <p className={`text-[11px] font-bold mt-1 ${left>0?'shop-flask-stock':'text-slate-400'}`}>{left>0?`En réserve : ${chargesWords(p.id,left)}`:'Aucune en réserve'}</p>
                      </div>
                      {room
                        ?<MedBtn onClick={()=>pay(p,()=>{if(onBuyPotion(p.id))celebrate(p.id)})} disabled={!user} short={!afford} color="#f59e0b" icon={<Emblem name="coin" size={16}/>}>{p.price}</MedBtn>
                        :<span className="text-slate-300 text-[11px] font-bold shrink-0" style={CINZEL}>Réserve pleine</span>}
                    </div>
                  )
                })}
              </div>
            </section>
          )}

          {/* The halos: a light around the player's own regiments, for good. */}
          {potions&&tab==='tints'&&(
            <section className="mb-6" role="tabpanel" data-shop-tints>
              <div className="rounded-xl p-3 mb-3 border border-amber-900/40" style={{background:'rgba(8,5,2,0.78)'}}>
                <h3 className="text-amber-200 font-bold text-sm flex items-center gap-2" style={CINZEL}><Sign name="sparkles" size={15}/> Halos</h3>
                <p className="text-slate-300 text-[11px] mt-1.5 leading-snug">Une aura de braise, de givre, de sève, d'améthyste ou d'or qui s'élève autour de vos régiments, un fil de lumière sur leur bord, et sa lueur qui se pose sur les régiments voisins, les vôtres comme ceux d'en face. En Solo, en campagne et en ligne, où votre adversaire la voit aussi. Ce que vos régiments détruisent vole en éclats de la même matière : touchez une carte pour le voir. Acheté une fois, un halo est à vous pour toujours.</p>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {TINTS.map(t=>{
                  const owned=potions.tints.includes(t.id),worn=potions.tint===t.id,afford=coins>=t.price,bought=justBought===t.id
                  return(
                    <div key={t.id} className="rounded-xl p-2.5 border border-amber-900/40 flex flex-col items-center gap-1.5" style={{background:'rgba(8,5,2,0.78)'}} data-tint={t.id} data-tint-state={worn?'worn':owned?'owned':'open'}>
                      <button type="button" className={`shop-halo-sample ${bought?'skin-purchase-pop':''}`} onClick={()=>playHalo(t.id)} data-halo-demo={haloDemo?.id===t.id?'1':'0'} aria-label={`Voir une destruction avec le ${t.name.toLowerCase()}`}>
                        <CardFace card={tintSample(t.id)} small/>
                        {haloDemo?.id===t.id&&<KillFx key={haloDemo.n} halo={t.id}/>}
                        {bought&&<div className="absolute skin-purchase-burst pointer-events-none" style={{inset:'-35%'}}/>}
                      </button>
                      <span className="text-amber-200 font-bold text-xs text-center" style={CINZEL}>{t.name}</span>
                      {owned
                        ?<MedBtn onClick={()=>onWearTint(worn?'':t.id)} color={worn?'#34d399':'#94a3b8'} icon={worn?<Sign name="check" size={13}/>:null}>{worn?'Porté':'Porter'}</MedBtn>
                        :<MedBtn onClick={()=>pay(t,()=>{if(onBuyTint(t.id))celebrate(t.id)})} short={!afford} color="#f59e0b" icon={<Emblem name="coin" size={16}/>}>{t.price}</MedBtn>}
                    </div>
                  )
                })}
              </div>
            </section>
          )}

          {/* The animations: another way for what the player's regiments destroy
              to go, another way for them to come into play. */}
          {potions&&tab==='fx'&&(
            <section className="mb-6" role="tabpanel" data-shop-fx>
              <div className="rounded-xl p-3 mb-3 border border-amber-900/40" style={{background:'rgba(8,5,2,0.78)'}}>
                <h3 className="text-amber-200 font-bold text-sm flex items-center gap-2" style={CINZEL}><Emblem name="el-feu" size={21}/> Effets</h3>
                <p className="text-slate-300 text-[11px] mt-1.5 leading-snug">Une autre façon de détruire un régiment adverse, une autre façon d'entrer en jeu : en Solo, en campagne et en ligne, où votre adversaire les voit aussi. Un effet prend la couleur de votre halo si vous en portez un. Touchez une carte pour le voir. Acheté une fois, un effet est à vous pour toujours.</p>
              </div>
              {EFFECT_KINDS.map(kind=>(
                <div key={kind} className="mb-4" data-fx-kind={kind}>
                  <h4 className="shop-fx-title" style={CINZEL}>{kind==='kill'?'Destructions':'Entrées en jeu'}<span>{kind==='kill'?'quand un de vos régiments en détruit un autre':'quand vous posez un régiment'}</span></h4>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                    {EFFECTS.filter(e=>e.kind===kind).map(e=>{
                      const owned=potions.fx.includes(e.id),worn=potions.worn[kind]===e.id,afford=coins>=e.price,bought=justBought===e.id,demo=fxDemo?.id===e.id
                      const halo=tintColor(potions.tint)
                      return(
                        <div key={e.id} className="rounded-xl p-2.5 border border-amber-900/40 flex flex-col items-center gap-1.5" style={{background:'rgba(8,5,2,0.78)'}} data-fx={e.id} data-fx-state={worn?'worn':owned?'owned':'open'}>
                          <button type="button" className={`shop-halo-sample shop-fx-sample ${bought?'skin-purchase-pop':''}`} onClick={()=>playFx(e)} data-fx-demo={demo?'1':'0'}
                            data-kfx={demo&&kind==='kill'?e.id:undefined} data-pfx={demo&&kind==='place'?e.id:undefined} aria-label={`Voir l'effet ${e.name}`}>
                            <CardFace key={demo?`card${fxDemo.n}`:"card"} card={tintSample(potions.tint)} small animClass={demo?(kind==='kill'?'anim-destroy':'anim-place'):''}/>
                            {demo&&(kind==='kill'?<KillFx key={`fx${fxDemo.n}`} halo={potions.tint} kind={e.id}/>:<PlaceFx key={`fx${fxDemo.n}`} fx={e} tint={halo}/>)}
                            {bought&&<div className="absolute skin-purchase-burst pointer-events-none" style={{inset:'-35%'}}/>}
                          </button>
                          <span className="text-amber-200 font-bold text-xs text-center" style={CINZEL}>{e.name}</span>
                          <p className="text-slate-300 text-[10.5px] leading-snug text-center flex-1">{e.text}</p>
                          {owned
                            ?<MedBtn onClick={()=>onWearEffect(kind,worn?'':e.id)} color={worn?'#34d399':'#94a3b8'} icon={worn?<Sign name="check" size={13}/>:null}>{worn?'Porté':'Porter'}</MedBtn>
                            :<MedBtn onClick={()=>pay(e,()=>{if(onBuyEffect(e.id))celebrate(e.id)})} short={!afford} color="#f59e0b" icon={<Emblem name="coin" size={16}/>}>{e.price}</MedBtn>}
                        </div>
                      )
                    })}
                  </div>
                </div>
              ))}
            </section>
          )}

          {/* The album: how much of the catalogue is owned, a chip per series
              (SKIN_SETS), then the series chosen with its bar and the reward a
              full one pays once. */}
          {tab==='skins'&&(
            <div role="tabpanel" data-shop-skins>
              <div className="rounded-xl p-3 mb-3 border border-amber-900/40" style={{background:'rgba(8,5,2,0.78)'}} data-album-owned={ownedCount}>
                <div className="flex items-center justify-between gap-2 mb-2">
                  <span className="text-amber-200 font-bold text-sm flex items-center gap-2" style={CINZEL}><Emblem name="portrait" size={20}/> Album des portraits</span>
                  <span className="text-slate-100 text-xs font-bold tabular-nums">{ownedCount}/{SKIN_CATALOG.length} · {Math.round(ownedCount/SKIN_CATALOG.length*100)} %</span>
                </div>
                <Meter value={ownedCount} max={SKIN_CATALOG.length}/>
                <p className="text-slate-300 text-[11px] mt-2">Chaque série complète donne une récompense.</p>
              </div>
              <div className="shop-sets" role="group" aria-label="Séries de portraits">
                {SKIN_SETS.map(set=>{
                  const st=setState(set)
                  return(
                    <button key={set.id} type="button" aria-pressed={set.id===setId} data-shop-set={set.id} onClick={()=>pickSet(set.id)}
                      className={`shop-set ${set.id===setId?'shop-set-on':''} ${st.full?'shop-set-full':''}`}>
                      <span style={CINZEL}>{set.name}</span><b>{st.have}/{set.ids.length}</b>
                      {st.due&&<i className="shop-dot" aria-hidden="true"/>}
                    </button>
                  )
                })}
              </div>
          {SKIN_SETS.filter(set=>set.id===setId).map(set=>{
            const have=skinSetOwned(set,ownedSkins),size=set.ids.length,full=have===size,claimed=!!progress?.sets.includes(set.id)
            return(
            <section key={set.id} className="mb-6" data-skin-set={set.id} data-set-state={claimed?'claimed':full?'full':'open'}>
              <div className="rounded-xl p-3 mb-3 border border-amber-900/40 flex items-center gap-3" style={{background:'rgba(8,5,2,0.78)'}}>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-amber-200 font-bold text-sm" style={CINZEL}>{set.name}</h3>
                    <span className="text-slate-100 text-xs font-bold tabular-nums shrink-0">{have}/{size}</span>
                  </div>
                  <div className="mt-2"><Meter value={have} max={size} color={full?'#34d399':'#fbbf24'}/></div>
                  <p className="text-slate-300 text-[11px] mt-1.5 leading-tight">
                    {claimed?'Série complète, récompense reçue.':full?`Série complète : ${rewardWords(set.reward)} à récupérer.`:`Plus que ${plural(size-have,'portrait')} pour ${rewardWords(set.reward)}.`}
                  </p>
                </div>
                {full&&!claimed&&progress&&(
                  <button type="button" className="quest-claim wood-btn" style={CINZEL} data-claim-set={set.id} onClick={e=>onClaimSet(set,centerPoint(e.currentTarget))}><Emblem name="gift" size={18}/> Récupérer</button>
                )}
              </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            {SKIN_CATALOG.filter(s=>set.ids.includes(s.id)).map(skin=>{
              const owned=ownedSkins.includes(skin.id)
              const afford=coins>=skin.price
              const bought=justBought===skin.id
              return(
                <div key={skin.id} className="rounded-xl p-3 border border-amber-900/40 flex flex-col items-center gap-2" style={{background:'rgba(8,5,2,0.78)'}}>
                  <div className="relative">
                    <div onClick={()=>setZoomedSkin(skin)}
                      className={`w-20 h-20 rounded-lg overflow-hidden border-2 border-amber-800/50 relative cursor-zoom-in transition-transform hover:scale-105 ${bought?'skin-purchase-pop':''}`}>
                      <CardImageLayer imageUrl={`/images/card/${skin.file}`} className={`w-full h-full object-cover ${owned?'':'opacity-60'}`}/>
                      {!owned&&<div className="absolute inset-0 flex items-center justify-center bg-black/30"><Emblem name="lock" size={27} className="text-slate-300"/></div>}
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
                    ?<span className={`text-emerald-400 text-xs font-bold flex items-center gap-1 ${bought?'skin-purchase-label':''}`}><Sign name="check" size={12}/> {bought?'Acquis !':'Possédé'}</span>
                    :<MedBtn onClick={()=>pay(skin,()=>handleBuy(skin))} short={!afford} color="#f59e0b" icon={<Emblem name="coin" size={16}/>}>{skin.price}</MedBtn>
                  }
                </div>
              )
            })}
          </div>
            </section>
            )
          })}
            </div>
          )}
        </div>
        <BottomNav active="shop" onPlay={onPlay} onDeckBuilder={onDeckBuilder} onBooster={onBooster} onAccount={onAccount} onShop={()=>{}} onSocial={onSocial} unreadCount={unreadCount} user={user}/>
      </div>
    </div>
  )
}

const DECKSELECT_SUBTITLE={
  ai:"Vous affronterez l'IA avec ce deck (l'IA joue avec un deck aléatoire).",
  local:'Ce deck sera utilisé par les deux joueurs de cette partie locale.',
  online:'Deck utilisé pour la partie que vous hébergez.',
  campaign:'Votre adversaire joue avec son propre deck.',
  adventure:"Vous affronterez l'IA avec ce deck — en mode Aventure, chaque carte reçoit un élément (eau/feu/terre/air) et ne peut être posée que sur une case assortie ou vide d'élément.",
}
// The difficulty levels as one row of buttons (deck selection of a Solo
// match): the chosen one is lit in its own colour, with what it means and the
// prize for a win spelled out underneath.
function AiLevelPicker({value,onChange,guest=false}){
  const current=aiLevelInfo(value)||AI_LEVELS[1]
  return(
    <div className="rounded-xl p-3.5 mb-5 border border-amber-900/40" style={{background:'rgba(8,5,2,0.78)'}}>
      <p className="text-amber-200 font-bold text-sm mb-2.5 flex items-center gap-2" style={CINZEL}><Emblem name="automaton" size={22}/> Niveau de l'IA</p>
      <div className="grid grid-cols-5 gap-1" role="radiogroup" aria-label="Niveau de l'IA">
        {AI_LEVELS.map(l=>{
          const on=l.key===current.key
          return(
            <button key={l.key} type="button" role="radio" aria-checked={on} data-ai-level={l.key} onClick={()=>onChange(l.key)}
              className={`ai-level-btn rounded-lg py-2.5 px-0 text-[clamp(0.55rem,2.8vw,0.72rem)] font-bold select-none cursor-pointer ${on?'ai-level-on':''}`}
              style={{...CINZEL,'--lvl':l.color}}>
              {l.label}
            </button>
          )
        })}
      </div>
      <p key={current.key} className="menu-fade-up text-slate-300 text-xs mt-2.5 leading-relaxed">
        {current.desc} <span className="text-amber-300 font-bold whitespace-nowrap" data-level-reward={guest?'guest':'account'}>Victoire : +{current.reward} pièces{guest?' (avec un compte)':''}</span>
      </p>
    </div>
  )
}
// The campaign and the online matches are played with a deck the player built
// (deckRequired): the random deck is the way to try the game, in Solo and on a
// shared screen, and no longer a way through the ladder or against a person.
// It is what gives the boosters and the Deck Builder their purpose.
const deckRequired=mode=>mode==='campaign'||mode==='online'
// `stage`: the campaign opponent this deck is chosen against (mode 'campaign').
function DeckSelectScreen({mode,onBack,onSelect,aiLevel,onAiLevel,stage,user,onDeckBuilder,onBooster,onAccount}){
  const[decks]=useState(()=>loadDecks().filter(isDeckValid))
  const solo=mode==='ai'||mode==='adventure'
  const built=deckRequired(mode)
  return(
    <div className="bg-charta min-h-screen pt-[calc(2rem+var(--safe-top))] pb-8 px-4 flex flex-col items-center overflow-y-auto">
      <div className="max-w-lg w-full">
        <BackButton onClick={onBack} className="mb-6">{stage?(stageHome(stage)==='defis'?'Défis':'Campagne'):'Menu'}</BackButton>
        {solo&&onAiLevel&&<AiLevelPicker value={aiLevel} onChange={onAiLevel} guest={!user}/>}
        {stage&&(
          <div className="rounded-xl p-3 mb-5 border border-amber-900/40 flex items-center gap-3" style={{background:'rgba(8,5,2,0.78)','--accent':chapterById(stage.chapter).color}} data-deckselect-stage={stage.id}>
            <StagePortrait stage={stage} size={52}/>
            <div className="min-w-0">
              <p className="text-amber-200 font-bold text-sm" style={CINZEL}>Contre {stage.name}</p>
              <p className="text-slate-300 text-xs">{aiLevelInfo(stage.level).label} · {STYLE_LABEL[stage.style]} · {stage.deck.cards} régiments, {stage.deck.points} points</p>
            </div>
          </div>
        )}
        <h2 className="text-3xl font-black mb-2" style={{...CINZEL_DEC,background:'linear-gradient(to bottom,#ffe566,#c9a020)',WebkitBackgroundClip:'text',WebkitTextFillColor:'transparent',filter:'drop-shadow(0 1px 10px rgba(0,0,0,1))'}}>Choisissez votre deck</h2>
        {DECKSELECT_SUBTITLE[mode]&&<p className="text-slate-300 text-sm mb-5 drop-shadow-[0_1px_3px_rgba(0,0,0,0.9)]">{DECKSELECT_SUBTITLE[mode]}</p>}
        <div className="flex flex-col gap-3">
          {!built&&(
          <button onClick={()=>onSelect(null)} data-deck-random className="rounded-xl p-4 border border-amber-900/40 text-left transition-all duration-200 hover:border-amber-500 hover:-translate-y-0.5 hover:scale-[1.015] active:scale-[0.99]" style={{background:'rgba(8,5,2,0.78)'}}>
            <span className="text-amber-200 font-bold" style={CINZEL}>Deck aléatoire</span>
            <p className="text-slate-400 text-xs mt-0.5">6 à {DECK_MAX_CARDS} cartes générées aléatoirement (mélange de cartes faibles, moyennes et fortes), pour {DECK_MAX_POINTS} points au total</p>
          </button>
          )}
          {decks.map(d=>{
            const total=deckTotalPts(d)
            return(
              <button key={d.id} onClick={()=>onSelect(d)} data-deck-choice={d.id} className="rounded-xl p-4 border border-amber-900/40 text-left transition-all duration-200 hover:border-amber-500 hover:-translate-y-0.5 hover:scale-[1.015] active:scale-[0.99] flex items-center gap-2" style={{background:'rgba(8,5,2,0.78)'}}>
                {d.isDefault&&<StarEmblem on size={19} className="text-amber-400 shrink-0"/>}
                <div className="min-w-0">
                  <span className="text-amber-200 font-bold truncate block" style={CINZEL}>{d.name}</span>
                  <span className="text-slate-400 text-xs">{d.cards.length} carte(s) · {total}/{DECK_MAX_POINTS} pts</span>
                  <span className="deck-row-powers" data-i18n-skip="" title={powersWords(deckPowers(d))} data-row-powers={deckPowers(d).join(',')}>
                    {deckPowers(d).map((t,i)=><i key={i} className={`border ${POWER_INFO[t].border}`}>{POWER_INFO[t].icon}</i>)}
                  </span>
                </div>
              </button>
            )
          })}
          {decks.length===0&&!built&&<p className="text-slate-300 text-sm text-center py-6 drop-shadow-[0_1px_3px_rgba(0,0,0,0.9)]">Aucun deck valide. Créez-en un dans le Deck Builder, ou jouez avec un deck aléatoire.</p>}
          {decks.length===0&&built&&(
            <div className="rounded-xl p-4 border border-amber-900/40 flex flex-col items-center gap-3 text-center" style={{background:'rgba(8,5,2,0.78)'}} data-deck-needed={user?'build':'account'}>
              <p className="text-amber-200 font-bold" style={CINZEL}>Il vous faut un deck</p>
              <p className="text-slate-300 text-sm leading-relaxed">
                {mode==='campaign'?'La campagne se joue':'Une partie en ligne se joue'} avec un deck que vous avez construit.{' '}
                {user
                  ?'Ouvrez votre booster du jour, puis assemblez vos cartes dans le Deck Builder : une seule carte suffit pour commencer, dix font un deck complet.'
                  :'Connectez-vous pour ouvrir des boosters de cartes et construire votre deck.'}
              </p>
              {user
                ?(
                  <div className="flex flex-wrap justify-center gap-2">
                    <MedBtn onClick={onBooster} color="#f59e0b" icon={<Emblem name="pack" size={22}/>}>Ouvrir un booster</MedBtn>
                    <MedBtn onClick={onDeckBuilder} color="#60a5fa" icon={<Emblem name="cards" size={21}/>}>Construire un deck</MedBtn>
                  </div>
                )
                :<MedBtn onClick={onAccount} color="#60a5fa" icon={<Sign name="login" size={15}/>}>Se connecter</MedBtn>}
              <p className="text-slate-400 text-xs">Le mode Solo se joue toujours avec un deck aléatoire.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

// Lightweight level curve derived from existing win/loss stats — no new backend
// field needed. Wins count 4x more than losses so ranked skill still dominates,
// but every game played nudges progress forward too. xpForLevel(L)=25*(L-1)²
// is the inverse of level=1+floor(sqrt(xp)/5), so the two stay in sync.
// `bonus`: the experience the flasks of savoir added to this account
// (progress.xp, see xpBonus): its own, on top of what the stats are worth. The
// level of another player (a friend's profile) is worked out without it.
const XP_PER_WIN=20,XP_PER_LOSS=5
function computeLevel(stats,bonus=0){
  const wins=stats?.wins||0,games=stats?.gamesPlayed||0
  const xp=wins*XP_PER_WIN+Math.max(0,games-wins)*XP_PER_LOSS+Math.max(0,bonus||0)
  const level=1+Math.floor(Math.sqrt(xp)/5)
  const xpForLevel=lvl=>25*Math.pow(lvl-1,2)
  const xpFloor=xpForLevel(level),xpCeil=xpForLevel(level+1)
  const progress=xpCeil>xpFloor?(xp-xpFloor)/(xpCeil-xpFloor):1
  // (toNext: the experience still missing for the next level)
  return{level,xp,progress:Math.min(1,Math.max(0,progress)),toNext:xpCeil-xp}
}

// ═══════════════════════════════════════════════════════════════════════════════
//  ACCOUNT SCREEN — email/password + Google auth, stats, cache reset
// ═══════════════════════════════════════════════════════════════════════════════
// Dev-only cheat buttons on the Account screen — gated on this exact account so
// they can never show up for a normal player, logged in or not.
const DEV_USER_EMAIL='thodalf@gmail.com'
function AccountScreen({onBack,user,stats,onProfileUpdated,onLegal,onDeleteAccount,onReauthenticate,onPlay,onDeckBuilder,onBooster,onRules,onAccount,onShop,onSocial,unreadCount,
  soundOn,musicVolume,onMusicVolumeChange,sfxVolume,onSfxVolumeChange,onDevGrantCoins,onDevLevelUp,coins=0,xpBonus=0}){
  const isDevUser=user&&(user.email===DEV_USER_EMAIL||user.displayName==='thodalf')
  const[authMode,setAuthMode]=useState('login') // 'login'|'register'
  // An account is created in the application only (signupAvailable in
  // firebase.js): on the website this screen logs in and says where to sign up.
  const canSignup=signupAvailable()
  useEffect(()=>{const said=takeSignupRefusal();if(said)setError(said)},[])
  const[email,setEmail]=useState('');const[password,setPassword]=useState('')
  const[error,setError]=useState('');const[loading,setLoading]=useState(false)
  const[consent,setConsent]=useState(false)
  const[vibrationsOn,setVibrationsOn]=useState(hapticsEnabled) // the preference itself lives in haptics.js
  const[calm,setCalm]=useState(reducedMotion) // (and this one in motion.js)
  const[remindersOn,setRemindersOn]=useState(remindersEnabled) // and this one in reminders.js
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
  const{level,progress}=computeLevel(stats,xpBonus)
  return(
    <div className="relative min-h-screen">
    <div className="bg-charta fixed inset-0" aria-hidden="true"/>
    <div className="relative min-h-screen pt-[calc(2rem+var(--safe-top))] pb-28 px-4 flex flex-col items-center overflow-y-auto">
      <div className="max-w-sm w-full">
        <BackButton onClick={onBack} className="mb-6">Menu</BackButton>
        {/* Coins can be earned here too (level-up reward): give them a balance to fly to. */}
        {user&&<CoinBadge coins={coins} onClick={coinsDoor(onShop)}/>}
        <h2 className="text-3xl font-black mb-5" style={{...CINZEL_DEC,background:'linear-gradient(to bottom,#ffe566,#c9a020)',WebkitBackgroundClip:'text',WebkitTextFillColor:'transparent',filter:'drop-shadow(0 1px 10px rgba(0,0,0,1))'}}>Mon Compte</h2>

        {user?(
          <div className="rounded-xl p-4 mb-4 border border-amber-900/40" style={{background:'rgba(8,5,2,0.78)'}}>
            <div className="flex items-center gap-2 mb-3">
              <Emblem name="portrait" size={30} className="text-amber-400 shrink-0"/>
              <span className="text-amber-200 font-bold truncate" style={CINZEL}>{user.displayName||user.email}</span>
            </div>
            <div className="wood-btn rounded-lg px-3 py-2 mb-4 flex items-center gap-3">
              <StarEmblem on size={23} className="text-amber-300 shrink-0"/>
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
                <MedBtn onClick={onDevGrantCoins} color="#f59e0b" icon={<Emblem name="coin" size={16}/>} className="flex-1 justify-center">Argent gratuit</MedBtn>
                <MedBtn onClick={onDevLevelUp} color="#34d399" icon={<StarEmblem on size={18}/>} className="flex-1 justify-center">Monter de niveau</MedBtn>
              </div>
            )}
            <label className="text-slate-400 text-[11px] mb-1 block">Pseudo (affiché en partie)</label>
            <div className="flex gap-2 mb-1">
              <input value={pseudo} onChange={e=>setPseudo(sanitizePseudoInput(e.target.value))} maxLength={PSEUDO_MAX_LEN} placeholder="Pseudo"
                className="flex-1 min-w-0 bg-slate-800 text-slate-200 text-sm border border-slate-700 rounded-lg px-3 py-2 outline-none focus:border-amber-500"/>
              <MedBtn onClick={handleSavePseudo} disabled={pseudoSaving||!pseudo.trim()||pseudo.trim()===(user.displayName||'')}
                color={pseudoSaved?'#34d399':'#c9a020'} icon={<Sign name="check" size={14}/>} className="shrink-0">
                {pseudoSaving?'…':pseudoSaved?'Enregistré':'Valider'}
              </MedBtn>
            </div>
            {pseudoError&&<p className="text-red-400 text-xs mb-3">{pseudoError}</p>}
            <div className="grid grid-cols-3 gap-2 text-center mb-4 mt-3">
              <div><div className="text-xl font-black text-amber-300">{total}</div><div className="text-[10px] text-slate-400 uppercase tracking-wide">Parties</div></div>
              <div><div className="text-xl font-black text-emerald-400">{stats?.wins||0}</div><div className="text-[10px] text-slate-400 uppercase tracking-wide">Victoires</div></div>
              <div><div className="text-xl font-black text-red-400">{stats?.losses||0}</div><div className="text-[10px] text-slate-400 uppercase tracking-wide">Défaites</div></div>
            </div>
            <MedBtn onClick={()=>{teardownPush(user.uid).catch(()=>{});logout()}} color="#ef4444" icon={<Sign name="logout" size={14}/>} className="w-full">Se déconnecter</MedBtn>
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
                  <MedBtn onClick={handleReauthAndDelete} disabled={deleting} color="#ef4444" icon={<Sign name="bin" size={14}/>} className="w-full justify-center">
                    {deleting?'Suppression…':'Se reconnecter avec Google et supprimer'}
                  </MedBtn>
                ):(
                  <>
                    <label className="flex items-center gap-2 bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 focus-within:border-red-500">
                      <Emblem name="lock" size={19} className="text-slate-500 shrink-0"/>
                      <input type="password" autoComplete="current-password" value={reauthPassword} onChange={e=>setReauthPassword(e.target.value)} placeholder="Mot de passe" className="bg-transparent text-slate-200 text-sm outline-none flex-1 min-w-0"/>
                    </label>
                    <MedBtn onClick={handleReauthAndDelete} disabled={deleting||!reauthPassword} color="#ef4444" icon={<Sign name="bin" size={14}/>} className="w-full justify-center">
                      {deleting?'Suppression…':'Confirmer et supprimer'}
                    </MedBtn>
                  </>
                )}
                <MedBtn onClick={()=>{setNeedsReauth(false);setConfirmDelete(false);setReauthPassword('')}} disabled={deleting} color="#a89484" className="w-full justify-center">Annuler</MedBtn>
              </div>
            ):confirmDelete?(
              <div className="flex gap-2">
                <MedBtn onClick={handleDeleteAccount} disabled={deleting} color="#ef4444" icon={<Sign name="bin" size={14}/>} className="flex-1 justify-center">
                  {deleting?'Suppression…':'Confirmer la suppression'}
                </MedBtn>
                <MedBtn onClick={()=>setConfirmDelete(false)} disabled={deleting} color="#a89484" className="flex-1 justify-center">Annuler</MedBtn>
              </div>
            ):(
              <MedBtn onClick={()=>setConfirmDelete(true)} color="#ef4444" icon={<Sign name="bin" size={14}/>} className="w-full">Supprimer mon compte</MedBtn>
            )}
          </div>
        )}
        {!user&&(
          <div className="rounded-xl p-4 mb-4 border border-amber-900/40" style={{background:'rgba(8,5,2,0.78)'}}>
            {!canSignup&&<h3 className="text-amber-300 font-bold mb-3 text-sm" style={CINZEL}>Connexion</h3>}
            <div className={canSignup?'flex gap-2 mb-3':'hidden'}>
              <button type="button" onClick={()=>setAuthMode('login')}
                className={`flex-1 text-xs font-bold py-1.5 rounded-lg transition-all duration-200 hover:scale-105 active:scale-95 ${authMode==='login'?'bg-amber-600/30 text-amber-300':'text-slate-400 hover:text-white'}`} style={CINZEL}>Connexion</button>
              <button type="button" onClick={()=>setAuthMode('register')}
                className={`flex-1 text-xs font-bold py-1.5 rounded-lg transition-all duration-200 hover:scale-105 active:scale-95 ${authMode==='register'?'bg-amber-600/30 text-amber-300':'text-slate-400 hover:text-white'}`} style={CINZEL}>Créer un compte</button>
            </div>
            <form onSubmit={handleEmailSubmit} className="flex flex-col gap-2 mb-3">
              <label className="flex items-center gap-2 bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 focus-within:border-amber-500">
                <Sign name="mail" size={14} className="text-slate-500 shrink-0"/>
                <input type="email" required autoComplete="email" value={email} onChange={e=>setEmail(e.target.value)} placeholder="Email" className="bg-transparent text-slate-200 text-sm outline-none flex-1 min-w-0"/>
              </label>
              <label className="flex items-center gap-2 bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 focus-within:border-amber-500">
                <Emblem name="lock" size={19} className="text-slate-500 shrink-0"/>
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
              <MedBtn color="#60a5fa" icon={<Sign name="login" size={14}/>} className="w-full" disabled={loading||(authMode==='register'&&!consent)}>
                {authMode==='register'?'Créer mon compte':'Se connecter'}
              </MedBtn>
            </form>
            <div className="flex items-center gap-2 my-3"><div className="flex-1 h-px bg-slate-700"/><span className="text-slate-500 text-[10px] uppercase">ou</span><div className="flex-1 h-px bg-slate-700"/></div>
            <MedBtn onClick={handleGoogle} disabled={loading||(authMode==='register'&&!consent)} color="#e5e7eb" icon={<span className="text-sm font-black">G</span>} className="w-full">Continuer avec Google</MedBtn>
            {!canSignup&&(
              <div data-signup-app-only className="mt-3 text-center">
                <p className="text-slate-400 text-[11px] leading-snug">Pas encore de compte ? Il se crée dans l'application Android, puis sert aussi sur ce site.</p>
                <a href={STORE_URL} target="_blank" rel="noopener noreferrer" className="inline-block mt-1 text-amber-400 text-xs underline underline-offset-2">Obtenir l'application sur Google Play</a>
              </div>
            )}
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
          {/* The language (i18n.js): changing it draws the page again from the start. */}
          <div className="flex items-center gap-3 mt-3 pt-3 border-t border-amber-900/30" data-lang-row={getLang()}>
            <span className="text-slate-400 text-[11px] w-16 shrink-0">Langue</span>
            <div className="flex gap-1.5" data-i18n-skip>
              {LANGS.map(l=>{
                const on=(chosenLang()||'auto')===l.id
                return(
                  <button key={l.id} type="button" data-lang={l.id} aria-pressed={on} onClick={()=>{if(!on)setLang(l.id)}}
                    className={`px-2.5 py-1 rounded-md text-xs font-bold border transition-colors ${on?'border-amber-500 text-amber-200 bg-amber-500/15':'border-slate-600 text-slate-300 hover:border-amber-600'}`}>{l.label}</button>
                )
              })}
            </div>
          </div>
          <p className="text-slate-500 text-[10px] mt-1.5">Auto : la langue de votre téléphone. Un choix fait ici vaut tant que le téléphone ne change pas de langue.</p>
          {/* Reduced animations are chosen here, not read from the system (motion.js). */}
          <div className="flex items-center gap-3 mt-3 pt-3 border-t border-amber-900/30">
            <span className="text-slate-400 text-[11px] w-16 shrink-0">Animations</span>
            <button type="button" role="switch" aria-checked={!calm} aria-label="Animations" data-motion-switch={calm?'reduced':'full'}
              onClick={()=>{setReducedMotion(!calm);setCalm(!calm)}}
              className={`relative w-11 h-6 rounded-full transition-colors shrink-0 ${!calm?'bg-amber-500':'bg-slate-700'}`}>
              <span className={`absolute top-0.5 left-0.5 w-5 h-5 rounded-full bg-white transition-transform ${!calm?'translate-x-5':''}`}/>
            </button>
            <span className="text-slate-500 text-[10px]">{calm?'Réduites : les séquences sont montrées sans mouvement':'Complètes'}</span>
          </div>
          {/* Only where the device can actually vibrate (see hapticsAvailable):
              a switch that does nothing on a computer would just be noise. */}
          {hapticsAvailable()&&(
            <div className="flex items-center gap-3 mt-3 pt-3 border-t border-amber-900/30">
              <span className="text-slate-400 text-[11px] w-16 shrink-0">Vibrations</span>
              <button type="button" role="switch" aria-checked={vibrationsOn} aria-label="Vibrations"
                onClick={()=>{const on=!vibrationsOn;setHapticsEnabled(on);setVibrationsOn(on);if(on)haptic('kill')}}
                className={`relative w-11 h-6 rounded-full transition-colors shrink-0 ${vibrationsOn?'bg-amber-500':'bg-slate-700'}`}>
                <span className={`absolute top-0.5 left-0.5 w-5 h-5 rounded-full bg-white transition-transform ${vibrationsOn?'translate-x-5':''}`}/>
              </button>
              <span className="text-slate-500 text-[10px]">{vibrationsOn?'Coups, tours et victoires se sentent dans la main':'Coupées'}</span>
            </div>
          )}
          {/* Only in the installed app (see reminders.js): a browser plans no notification. */}
          {remindersAvailable()&&(
            <div className="flex items-center gap-3 mt-3 pt-3 border-t border-amber-900/30">
              <span className="text-slate-400 text-[11px] w-16 shrink-0">Rappels</span>
              <button type="button" role="switch" aria-checked={remindersOn} aria-label="Rappels"
                onClick={()=>{const on=!remindersOn;setRemindersEnabled(on);setRemindersOn(on)}}
                className={`relative w-11 h-6 rounded-full transition-colors shrink-0 ${remindersOn?'bg-amber-500':'bg-slate-700'}`}>
                <span className={`absolute top-0.5 left-0.5 w-5 h-5 rounded-full bg-white transition-transform ${remindersOn?'translate-x-5':''}`}/>
              </button>
              <span className="text-slate-500 text-[10px]">{remindersOn?'Booster du jour prêt, série sur le point de s\'arrêter':'Coupés'}</span>
            </div>
          )}
        </div>

        <div className="rounded-xl p-4 mb-4 border border-amber-900/40" style={{background:'rgba(8,5,2,0.78)'}}>
          <h3 className="text-amber-300 font-bold mb-1 text-sm" style={CINZEL}>Aide</h3>
          <MedBtn onClick={onRules} color="#fbbf24" icon={<Emblem name="book" size={20}/>} className="w-full">Règles du jeu</MedBtn>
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
          <MedBtn onClick={forceClearCacheAndReload} color="#fbbf24" icon={<Sign name="refresh" size={14}/>} className="w-full">Vider le cache & recharger</MedBtn>
        </div>
      </div>
      <BottomNav active="account" onPlay={onPlay} onDeckBuilder={onDeckBuilder} onBooster={onBooster} onAccount={onAccount} onShop={onShop} onSocial={onSocial} unreadCount={unreadCount} user={user}/>
    </div>
    </div>
  )
}
// ═══════════════════════════════════════════════════════════════════════════════
//  SOCIAL SCREEN — friends, friend requests, notifications
// ═══════════════════════════════════════════════════════════════════════════════
// (a painted picture where the kind has one: drawn a little larger than the line icon of the others)
const notifArt=name=>function NotifArt({size}){return <Emblem name={name} size={Math.round(size*1.5)}/>}
const signArt=name=>function SignArt({size}){return <Sign name={name} size={size}/>}
const NOTIF_BELL=notifArt('bell')
const NOTIF_ICON={friend_request:signArt('friend'),friend_accept:signArt('check'),challenge:notifArt('duel'),corr_invite:notifArt('hourglass'),corr_turn:notifArt('hourglass'),match_result:NOTIF_BELL,level_up:notifArt('star'),trade_offer:signArt('swap'),trade_accepted:signArt('check'),trade_declined:signArt('cross')}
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
  if(n.type==='corr_invite')return `${n.fromPseudo} vous propose une partie par correspondance.`
  if(n.type==='corr_turn')return `${n.fromPseudo} a joué : à vous !`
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
                  {isSel&&<span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-amber-400 text-black text-[10px] font-bold flex items-center justify-center"><Sign name="check" size={9}/></span>}
                </button>
              )
            })}
          </div>
        ))}
      <label className="flex items-center gap-2 text-xs text-slate-300">
        <Emblem name="coin" size={16} className="text-amber-400"/>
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
          <h3 className="text-amber-200 font-black text-base flex items-center gap-2" style={CINZEL}><Sign name="swap" size={16}/> Échange avec {friend.pseudo}</h3>
          <button onClick={onClose} className="text-slate-300 hover:text-white shrink-0"><Sign name="cross" size={18}/></button>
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
          <MedBtn onClick={handleSubmit} disabled={sending||empty} color="#7cb87c" icon={<Sign name="send" size={14}/>} className="flex-1 justify-center">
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
        <p className="flex items-center gap-1.5 text-xs text-slate-300"><Emblem name="coin" size={16} className="text-amber-400"/>{coins} pièces</p>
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
  const[changed,setChanged]=useState(false)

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
    try{await fn(trade.id,full);onClose()}
    catch(e){
      // (the offer is no longer the one shown: nothing was accepted)
      if(e?.code==='TRADE_CHANGED')setChanged(true)
      else setBusy(false)
    }
  }

  return(
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/70 backdrop-blur-sm px-4" onClick={onClose}>
      <div className="rounded-2xl border border-amber-900/50 p-4 max-w-sm w-full flex flex-col gap-3 max-h-[85vh]" style={{background:'linear-gradient(160deg,rgba(24,16,7,0.97),rgba(10,7,3,0.97))'}} onClick={e=>e.stopPropagation()}>
        <div className="flex items-center justify-between px-1 pb-2 border-b border-amber-900/30">
          <h3 className="text-amber-200 font-black text-base flex items-center gap-2" style={CINZEL}><Sign name="swap" size={16}/> {isIncoming?`Offre de ${otherPseudo}`:`Offre à ${otherPseudo}`}</h3>
          <button onClick={onClose} className="text-slate-300 hover:text-white shrink-0"><Sign name="cross" size={18}/></button>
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
        {changed&&(
          <p className="text-amber-300 text-xs text-center" data-trade-changed>Cette offre a changé ou n'existe plus : rien n'a été échangé. Rouvrez-la depuis la liste des échanges.</p>
        )}
        {full&&full.status==='pending'&&!changed&&(
          <div className="flex gap-2">
            {isIncoming?(
              <>
                <MedBtn onClick={()=>act(onDecline)} disabled={busy} color="#ef4444" icon={<Sign name="cross" size={14}/>} className="flex-1 justify-center">Refuser</MedBtn>
                <MedBtn onClick={()=>act(onAccept)} disabled={busy} color="#34d399" icon={<Sign name="check" size={14}/>} className="flex-1 justify-center">Accepter</MedBtn>
              </>
            ):(
              <MedBtn onClick={()=>act(id=>onCancel(id,trade.toUid))} disabled={busy} color="#ef4444" icon={<Sign name="cross" size={14}/>} className="flex-1 justify-center">Annuler l'offre</MedBtn>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
// ── Friends ──────────────────────────────────────────────────────────────────
// The friends screen is three tabs (the list, the requests, the trades), drawn
// with the planks and discs of the menu: the .social-* rules of index.css.
//
// A player's round emblem: their initial on a wood disc, as on the menu.
// `status`: 'on' (a green dot: the app is open on their side), 'off' (a dull
// one), or nothing when it is not known.
function SocialDisc({name,size=42,className='',status}){
  return(
    <span className={`social-disc wood-disc shrink-0 ${className}`} style={{...CINZEL,width:size,height:size,fontSize:Math.round(size*0.44)}} aria-hidden="true">
      {(name||'?').charAt(0).toUpperCase()}
      {status&&<i className={`presence-dot presence-${status}`} data-presence={status}/>}
    </span>
  )
}
// Who has the app open among `friends`: {uid: {online, at}} (presence/{uid},
// see startPresence in firebase.js), kept up to date while the screen shows.
// A friend missing from the map has no known status.
function usePresence(friends){
  const[map,setMap]=useState({})
  const ids=friends.map(f=>f.uid).join(',')
  useEffect(()=>{
    const stops=ids?ids.split(',').map(uid=>subscribePresence(uid,p=>setMap(m=>(m[uid]===p||(!m[uid]&&!p))?m:{...m,[uid]:p}))):[]
    return()=>stops.forEach(stop=>stop())
  },[ids])
  return map
}
const presenceStatus=p=>p?(p.online?'on':'off'):undefined
// "En ligne", "Vu il y a 12 min", or nothing when it is not known
const presenceWords=p=>!p?'':p.online?'En ligne':p.at?`Vu ${sinceWords(p.at)}`:'Hors ligne'
// Friends who are in the game first, the others in the order they came
const onlineFirst=(friends,presence)=>[...friends].sort((a,b)=>(presence[b.uid]?.online?1:0)-(presence[a.uid]?.online?1:0))
// What went wrong, in the player's words (the wrapper's own messages are
// already sentences: an unknown pseudo, a request already sent).
const socialError=err=>err?.message==='Firebase not configured'?'Le service en ligne est indisponible pour le moment.':(err?.message||'Une erreur est survenue.')
// "à l'instant", "il y a 12 min", "il y a 3 h", "il y a 5 j"
function sinceWords(at,now=Date.now()){
  const min=Math.floor(Math.max(0,now-(at||now))/60000)
  if(min<1)return "à l'instant"
  if(min<60)return `il y a ${min} min`
  if(min<1440)return `il y a ${Math.floor(min/60)} h`
  return `il y a ${Math.floor(min/1440)} j`
}
// The requests this device sent, kept here: the database files a request in
// the mailbox of the one who receives it, which the sender cannot list. Each
// one is then looked up by itself (friendRequestWaiting), which the rules
// allow, to tell a request that waits from one that was refused.
const SENT_REQUESTS_KEY='tacticalcards_sent_requests'
function loadSentRequests(uid){
  try{const all=JSON.parse(localStorage.getItem(SENT_REQUESTS_KEY)||'{}');return Array.isArray(all?.[uid])?all[uid].filter(r=>r&&r.uid&&r.pseudo):[]}catch{return[]}
}
function saveSentRequests(uid,list){
  try{
    const all=JSON.parse(localStorage.getItem(SENT_REQUESTS_KEY)||'{}')
    localStorage.setItem(SENT_REQUESTS_KEY,JSON.stringify({...all,[uid]:list.slice(-20).map(({uid:id,pseudo,at})=>({uid:id,pseudo,at}))}))
  }catch{/* (a full or closed storage: the list lives for this visit only) */}
}
// One friend of the list: who it is and how far along (their level and wins,
// which the rules let a friend read), the profile behind the plank and the
// challenge one tap away.
function FriendRow({friend,presence,onOpen,onChallenge}){
  const[stats,setStats]=useState(null)
  useEffect(()=>subscribeStats(friend.uid,setStats),[friend.uid])
  const wins=stats?.wins||0,seen=presenceWords(presence)
  return(
    <div className="social-row wood-btn" data-friend={friend.uid} data-friend-online={presence?String(!!presence.online):undefined}>
      <button type="button" className="social-row-main" onClick={onOpen} aria-label={`Profil de ${friend.pseudo}${seen?`, ${seen.toLowerCase()}`:''}`}>
        <SocialDisc name={friend.pseudo} status={presenceStatus(presence)}/>
        <span className="min-w-0 flex-1">
          <span className="social-name" style={CINZEL}>{friend.pseudo}</span>
          <span className="social-sub">{seen&&<b className={presence.online?'presence-word-on':'presence-word-off'}>{seen}</b>}{seen&&' · '}Niveau {computeLevel(stats).level} · {plural(wins,'victoire')}</span>
        </span>
      </button>
      <button type="button" className="social-duel" onClick={onChallenge} aria-label={`Défier ${friend.pseudo}`}>
        <Emblem name="duel" size={22}/><span style={CINZEL}>Défier</span>
      </button>
    </div>
  )
}
// A friend's profile: their record (read-only for friends, see the nested
// users/$uid/stats rule of database.rules.json), the two things to do with a
// friend, and the end of the friendship, asked twice.
function FriendProfileModal({friend,presence,onClose,onChallenge,onTrade,onRemove,onCorr,corrLabel}){
  const[stats,setStats]=useState(null)
  const[leaving,setLeaving]=useState(false)
  useEffect(()=>subscribeStats(friend.uid,setStats),[friend.uid])
  const wins=stats?.wins||0,losses=stats?.losses||0,total=wins+losses
  const rank=computeLevel(stats)
  const since=friend.since?new Date(friend.since).toLocaleDateString('fr-FR',{day:'numeric',month:'long',year:'numeric'}):null
  return(
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/75 px-4 screen-enter" onClick={onClose}>
      <div className="social-sheet" role="dialog" aria-label={`Profil de ${friend.pseudo}`} data-friend-sheet={friend.uid} onClick={e=>e.stopPropagation()}>
        <button onClick={onClose} className="social-sheet-close" aria-label="Fermer"><Sign name="cross" size={18}/></button>
        <SocialDisc name={friend.pseudo} size={76} status={presenceStatus(presence)}/>
        <h3 className="social-sheet-name" style={CINZEL_DEC}>{friend.pseudo}</h3>
        {presence&&<p className={`social-sheet-seen ${presence.online?'presence-word-on':'presence-word-off'}`} data-friend-seen="">{presenceWords(presence)}</p>}
        <p className="social-sheet-rank" style={CINZEL}>Niveau {rank.level}</p>
        <div className="w-full"><Meter value={Math.round(rank.progress*100)} max={100}/></div>
        <div className="social-stats">
          <div><b className="text-amber-300">{total}</b><span>Parties</span></div>
          <div><b className="text-emerald-400">{wins}</b><span>Victoires</span></div>
          <div><b className="text-sky-300">{total?Math.round(wins/total*100):0} %</b><span>Réussite</span></div>
        </div>
        {since&&<p className="social-sheet-since">Amis depuis le {since}</p>}
        <div className="flex gap-2 w-full">
          <MedBtn onClick={()=>{onChallenge();onClose()}} color="#7cb87c" icon={<Emblem name="duel" size={20}/>} className="flex-1">Défier</MedBtn>
          <MedBtn onClick={()=>{onTrade();onClose()}} color="#c9a020" icon={<Sign name="swap" size={14}/>} className="flex-1">Échanger</MedBtn>
        </div>
        {onCorr&&<MedBtn onClick={()=>{onCorr();onClose()}} color="#93c5fd" icon={<Emblem name="hourglass" size={20}/>} className="w-full" data-friend-corr="">{corrLabel}</MedBtn>}
        {leaving
          ?(
            <div className="social-leave" data-friend-leave="">
              <p>Retirer {friend.pseudo} de vos amis ? Vous disparaîtrez aussi de sa liste.</p>
              <div className="flex gap-2">
                <MedBtn onClick={()=>setLeaving(false)} color="#a89484" className="flex-1">Garder</MedBtn>
                <MedBtn onClick={()=>{onRemove();onClose()}} color="#f87171" icon={<Sign name="bin" size={13}/>} className="flex-1">Retirer</MedBtn>
              </div>
            </div>
          )
          :<button type="button" className="social-link" onClick={()=>setLeaving(true)}>Retirer de mes amis</button>}
      </div>
    </div>
  )
}
function SocialScreen({onBack,user,friends,friendRequests,onSendRequest,onRespondRequest,onCancelRequest,onRemoveFriend,onChallengeFriend,onPlay,onDeckBuilder,onBooster,onAccount,onShop,coins,tradeOffersSent,incomingTrades,onSendTradeOffer,onCancelTradeOffer,onViewIncomingTrade,onViewOutgoingTrade,onDeleteIncomingTradeHistory,onDeleteOutgoingTradeHistory,openTab,corrGames=[],corrRooms={},onOpenCorr,onCorrFriend,onDeclineCorr,onRemoveCorr,onClaimCorr}){
  const[pseudoInput,setPseudoInput]=useState('')
  // Matches by correspondence: the friend list to start one from, shown on demand
  const[pickCorr,setPickCorr]=useState(false)
  const corrWith=uid=>corrGames.find(g=>g.withUid===uid)
  const corrFull=corrGames.length>=CORR_MAX
  const corrDue=corrGames.filter(g=>corrNeedsMe(corrStatus(corrRooms[g.code],user?.uid))).length
  const[sendError,setSendError]=useState('')
  const[sendOk,setSendOk]=useState('')
  const[sending,setSending]=useState(false)
  const[tradingWith,setTradingWith]=useState(null)
  const[viewingFriend,setViewingFriend]=useState(null)
  const[copied,setCopied]=useState(false)
  // (a request being answered: its row waits for the database)
  const[answering,setAnswering]=useState(null)
  // The tab the screen opens on: the requests when one waits for an answer.
  const[tab,setTab]=useState(()=>openTab||(friendRequests.length?'requests':corrDue?'games':'friends'))
  // The requests sent from this device and what became of each: 'waiting',
  // or 'refused' once its entry has left the other player's mailbox without
  // a friendship (an accepted one leaves this list: the friend is in the other).
  const[sent,setSent]=useState(()=>(user?loadSentRequests(user.uid).map(r=>({...r,state:'waiting'})):[]))
  const friendIds=friends.map(f=>f.uid).join(',')
  const presence=usePresence(friends)
  const onlineCount=friends.filter(f=>presence[f.uid]?.online).length
  // a browser's own notifications ('none' in the native app, which has its pushes)
  const[notifyState,setNotifyState]=useState(webNotifyState)
  useEffect(()=>{
    if(!user)return
    let alive=true
    const mine=loadSentRequests(user.uid).filter(r=>!friends.some(f=>f.uid===r.uid))
    saveSentRequests(user.uid,mine)
    Promise.all(mine.map(r=>friendRequestWaiting(user.uid,r.uid).then(w=>({...r,state:w===false?'refused':'waiting'})).catch(()=>({...r,state:'waiting'}))))
      .then(list=>{if(alive)setSent(list)})
    return()=>{alive=false}
    // eslint-disable-next-line react-hooks/exhaustive-deps
  },[user?.uid,friendIds])
  function dropSent(uid){
    const next=sent.filter(r=>r.uid!==uid)
    setSent(next);saveSentRequests(user.uid,next)
  }
  // Local snapshot only (not cloud-merged like DeckBuilder/BoosterScreen) —
  // just needs a reasonably current list to pick cards to offer; resolveTrade
  // (functions/index.js) re-validates real ownership server-side regardless.
  const[collection]=useState(()=>loadCollection())

  if(!user)return(
    <div className="bg-charta min-h-screen flex flex-col items-center justify-center gap-5 px-4">
      <Emblem name="lock" size={76} className="select-none"/>
      <p className="text-amber-300 font-bold text-xl text-center drop-shadow-[0_1px_4px_rgba(0,0,0,0.9)]" style={CINZEL}>Connexion requise</p>
      <p className="text-slate-300 text-sm text-center max-w-xs drop-shadow-[0_1px_3px_rgba(0,0,0,0.9)]">Connectez-vous pour ajouter des amis et leur envoyer des défis.</p>
      <BackButton onClick={onBack}>Menu</BackButton>
    </div>
  )

  async function handleSend(e){
    e.preventDefault()
    const p=pseudoInput.trim();if(!p)return
    setSendError('');setSendOk('');setSending(true)
    try{
      // (that player already asked: saying yes is what sending back means)
      const theirs=friendRequests.find(r=>r.fromPseudo?.toLowerCase()===p.toLowerCase())
      if(theirs){
        await onRespondRequest(theirs.fromUid,theirs.fromPseudo,true)
        setSendOk(`${theirs.fromPseudo} vous avait déjà invité : vous êtes maintenant amis.`)
      }else{
        const toUid=await onSendRequest(p)
        if(toUid){
          const next=[...sent.filter(r=>r.uid!==toUid),{uid:toUid,pseudo:p,at:Date.now(),state:'waiting'}]
          setSent(next);saveSentRequests(user.uid,next)
        }
        setSendOk(`Demande envoyée à ${p}.`)
      }
      setPseudoInput('');haptic('claim')
    }catch(err){setSendError(socialError(err));haptic('invalid')}
    setSending(false)
  }
  async function answer(r,accept){
    setAnswering(r.fromUid)
    try{await onRespondRequest(r.fromUid,r.fromPseudo,accept);haptic(accept?'claim':'pick')}
    catch(err){setSendError(err.message)}
    setAnswering(null)
  }
  async function cancelSent(r){
    dropSent(r.uid)
    if(r.state==='waiting')onCancelRequest(r.uid).catch(()=>{})
  }
  const canShare=typeof navigator!=='undefined'&&typeof navigator.share==='function'
  const inviteText=t(`Ajoute-moi sur Charta Logica : mon pseudo est ${user.displayName}`)
  function sharePseudo(){
    if(canShare){navigator.share({title:'Charta Logica',text:inviteText}).catch(()=>{});return}
    navigator.clipboard?.writeText(user.displayName).then(()=>{setCopied(true);setTimeout(()=>setCopied(false),2000)}).catch(()=>{})
  }

  const tradesIn=(incomingTrades||[]).filter(t=>t.status==='pending')
  const tradesOld=(incomingTrades||[]).filter(t=>t.status!=='pending')
  const tradesOut=tradeOffersSent||[]
  const waitingSent=sent.filter(r=>r.state==='waiting').length
  const tabs=[
    {id:'friends',label:'Amis',icon:<Emblem name="handshake" size={24}/>,count:friends.length},
    {id:'requests',label:'Demandes',icon:<Sign name="friend" size={18}/>,count:friendRequests.length+waitingSent,dot:friendRequests.length>0},
    {id:'games',label:'Parties',icon:<Emblem name="hourglass" size={25}/>,count:corrGames.length,dot:corrDue>0},
    {id:'trades',label:'Échanges',icon:<Sign name="swap" size={18}/>,count:tradesIn.length+tradesOut.filter(t=>t.status==='pending').length,dot:tradesIn.length>0},
  ]

  return(
    <div className="bg-charta min-h-screen pt-[calc(2rem+var(--safe-top))] pb-28 px-4 flex flex-col items-center overflow-y-auto">
      <div className="max-w-sm w-full">
        <BackButton onClick={onBack} className="mb-5">Menu</BackButton>
        <h2 className="text-3xl font-black mb-4" style={{...CINZEL_DEC,background:'linear-gradient(to bottom,#ffe566,#c9a020)',WebkitBackgroundClip:'text',WebkitTextFillColor:'transparent',filter:'drop-shadow(0 1px 10px rgba(0,0,0,1))'}}>Amis</h2>

        <div className="shop-tabs" role="tablist" aria-label="Amis, demandes, parties et échanges" data-social-tabs={tab}>
          {tabs.map(t=>(
            <button key={t.id} type="button" role="tab" aria-selected={tab===t.id} data-social-tab={t.id}
              className={`shop-tab wood-btn ${tab===t.id?'shop-tab-on':''}`} style={CINZEL} onClick={()=>setTab(t.id)}>
              {t.icon}<span>{t.label}</span><span className="shop-tab-count">{t.count}</span>
              {t.dot&&<i className="shop-dot" aria-hidden="true"/>}
            </button>
          ))}
        </div>

        {tab==='friends'&&(
          <div role="tabpanel" data-social-panel="friends">
            <div className="social-panel">
              <h3 className="social-title" style={CINZEL}><Sign name="friend" size={15}/> Ajouter un ami</h3>
              <form onSubmit={handleSend} className="flex gap-2">
                <input value={pseudoInput} onChange={e=>setPseudoInput(sanitizePseudoInput(e.target.value))} maxLength={PSEUDO_MAX_LEN} placeholder="Son pseudo" aria-label="Pseudo du joueur à inviter"
                  autoCapitalize="off" autoCorrect="off" spellCheck={false} className="social-input"/>
                <MedBtn disabled={sending||!pseudoInput.trim()} color="#7cb87c" icon={<Sign name="send" size={14}/>} className="shrink-0">Inviter</MedBtn>
              </form>
              {sendError&&<p className="social-note social-note-bad" data-social-error="">{sendError}</p>}
              {sendOk&&<p className="social-note social-note-ok" data-social-ok="">{sendOk} {waitingSent>0&&<button type="button" className="social-link-inline" onClick={()=>setTab('requests')}>Voir mes demandes</button>}</p>}
              <div className="social-me">
                <span>Votre pseudo : <b style={CINZEL}>{user.displayName}</b></span>
                <button type="button" className="social-chip" onClick={sharePseudo} data-social-share="">
                  {canShare?<Sign name="share" size={13}/>:copied?<Sign name="check" size={13}/>:<Sign name="copy" size={13}/>}{canShare?'Partager':copied?'Copié':'Copier'}
                </button>
              </div>
            </div>
            {friends.length===0
              ?(
                <div className="social-empty" data-social-empty="friends">
                  <Emblem name="duel" size={58}/>
                  <p style={CINZEL}>Aucun ami pour l'instant</p>
                  <span>Demandez son pseudo à un joueur et invitez-le : vous pourrez vous défier et échanger des cartes.</span>
                </div>
              )
              :(
                <>
                  <h3 className="social-group" style={CINZEL} data-friends-online={onlineCount}>Mes amis <b>{friends.length}</b>{onlineCount>0&&<span className="presence-count"><i className="presence-dot presence-on"/>{onlineCount} en ligne</span>}</h3>
                  <div className="flex flex-col gap-2.5">
                    {onlineFirst(friends,presence).map(f=>(
                      <FriendRow key={f.uid} friend={f} presence={presence[f.uid]} onOpen={()=>setViewingFriend(f)} onChallenge={()=>onChallengeFriend(f.uid,f.pseudo)}/>
                    ))}
                  </div>
                  {notifyState==='default'&&(
                    <div className="social-me mt-3" data-web-notify="">
                      <span>Être prévenu d'un défi quand cet onglet est en arrière-plan</span>
                      <button type="button" className="social-chip" onClick={async()=>setNotifyState(await askWebNotify())}><Emblem name="bell" size={18}/>Activer</button>
                    </div>
                  )}
                </>
              )}
          </div>
        )}

        {tab==='requests'&&(
          <div role="tabpanel" data-social-panel="requests">
            {sendError&&<p className="social-note social-note-bad mb-3">{sendError}</p>}
            {friendRequests.length===0&&sent.length===0&&(
              <div className="social-empty" data-social-empty="requests">
                <Emblem name="scroll" size={58}/>
                <p style={CINZEL}>Aucune demande en attente</p>
                <span>Les invitations que vous recevez et celles que vous envoyez s'affichent ici.</span>
              </div>
            )}
            {friendRequests.length>0&&(
              <>
                <h3 className="social-group" style={CINZEL}>Reçues <b>{friendRequests.length}</b></h3>
                <div className="flex flex-col gap-2.5 mb-5">
                  {friendRequests.map(r=>(
                    <div key={r.fromUid} className="social-row social-row-new wood-btn" data-request-in={r.fromUid}>
                      <div className="social-row-main">
                        <SocialDisc name={r.fromPseudo}/>
                        <span className="min-w-0 flex-1">
                          <span className="social-name" style={CINZEL}>{r.fromPseudo}</span>
                          <span className="social-sub">demande d'ami · {sinceWords(r.at)}</span>
                        </span>
                      </div>
                      <div className="social-answers">
                        <button type="button" className="social-yes" disabled={answering===r.fromUid} onClick={()=>answer(r,true)}><Sign name="check" size={15}/><span style={CINZEL}>Accepter</span></button>
                        <button type="button" className="social-no" disabled={answering===r.fromUid} onClick={()=>answer(r,false)} aria-label={`Refuser la demande de ${r.fromPseudo}`}><Sign name="cross" size={15}/></button>
                      </div>
                    </div>
                  ))}
                </div>
              </>
            )}
            {sent.length>0&&(
              <>
                <h3 className="social-group" style={CINZEL}>Envoyées <b>{sent.length}</b></h3>
                <div className="flex flex-col gap-2.5">
                  {sent.map(r=>(
                    <div key={r.uid} className={`social-row wood-btn ${r.state==='refused'?'social-row-off':''}`} data-request-out={r.uid} data-request-state={r.state}>
                      <div className="social-row-main">
                        <SocialDisc name={r.pseudo}/>
                        <span className="min-w-0 flex-1">
                          <span className="social-name" style={CINZEL}>{r.pseudo}</span>
                          <span className="social-sub">{r.state==='refused'?"n'a pas accepté votre demande":<>en attente de sa réponse<i className="social-dots" aria-hidden="true"><i/><i/><i/></i> · {sinceWords(r.at)}</>}</span>
                        </span>
                      </div>
                      <button type="button" className="social-chip" onClick={()=>cancelSent(r)}>{r.state==='refused'?'Effacer':'Annuler'}</button>
                    </div>
                  ))}
                </div>
              </>
            )}
          </div>
        )}

        {tab==='games'&&(
          <div role="tabpanel" data-social-panel="games">
            <div className="social-panel">
              <h3 className="social-title" style={CINZEL}><Emblem name="hourglass" size={21}/> Parties par correspondance</h3>
              <p className="corr-intro">Une partie contre un ami qui se joue sur plusieurs jours : chacun joue son tour quand il le peut, et l'autre en est prévenu.</p>
              {friends.length===0
                ?<p className="social-note social-note-ok">Ajoutez d'abord un ami : ces parties se jouent entre amis.</p>
                :corrFull
                  ?<p className="social-note social-note-ok" data-corr-full="">{CORR_MAX} parties à la fois au plus : terminez-en une pour en commencer une autre.</p>
                  :<MedBtn onClick={()=>setPickCorr(v=>!v)} color="#93c5fd" icon={<Sign name="plus" size={14}/>} className="w-full mt-2" data-corr-new="">Nouvelle partie</MedBtn>}
              {pickCorr&&!corrFull&&(
                <div className="flex flex-col gap-2 mt-3" data-corr-pick="">
                  {onlineFirst(friends,presence).filter(f=>!corrWith(f.uid)).map(f=>(
                    <div key={f.uid} className="social-row wood-btn" data-corr-friend={f.uid}>
                      <div className="social-row-main"><SocialDisc name={f.pseudo} status={presenceStatus(presence[f.uid])}/><span className="min-w-0 flex-1"><span className="social-name" style={CINZEL}>{f.pseudo}</span></span></div>
                      <button type="button" className="social-duel" onClick={()=>onCorrFriend(f)}><Sign name="send" size={15}/><span style={CINZEL}>Inviter</span></button>
                    </div>
                  ))}
                  {friends.every(f=>corrWith(f.uid))&&<p className="social-note social-note-ok">Vous avez déjà une partie en cours avec chacun de vos amis.</p>}
                </div>
              )}
            </div>
            {corrGames.length===0
              ?(
                <div className="social-empty" data-social-empty="games">
                  <Emblem name="scroll" size={58}/>
                  <p style={CINZEL}>Aucune partie en cours</p>
                  <span>Proposez-en une à un ami : elle vous attendra ici, tour après tour.</span>
                </div>
              )
              :(
                <div className="flex flex-col gap-2.5">
                  {corrGames.map(g=>(
                    <CorrRow key={g.code} entry={g} room={corrRooms[g.code]} uid={user.uid} presence={presence[g.withUid]}
                      onOpen={()=>onOpenCorr(g)} onDecline={()=>onDeclineCorr(g)} onRemove={()=>onRemoveCorr(g)} onClaim={()=>onClaimCorr(g)}/>
                  ))}
                </div>
              )}
          </div>
        )}

        {tab==='trades'&&(
          <div role="tabpanel" data-social-panel="trades">
            {tradesIn.length===0&&tradesOut.length===0&&tradesOld.length===0&&(
              <div className="social-empty" data-social-empty="trades">
                <Emblem name="seal" size={58}/>
                <p style={CINZEL}>Aucun échange</p>
                <span>Ouvrez le profil d'un ami pour lui proposer des cartes ou des pièces.</span>
              </div>
            )}
            {tradesIn.length>0&&(
              <>
                <h3 className="social-group" style={CINZEL}>Offres reçues <b>{tradesIn.length}</b></h3>
                <div className="flex flex-col gap-2.5 mb-5">
                  {tradesIn.map(t=>(
                    <div key={t.id} className="social-row social-row-new wood-btn">
                      <div className="social-row-main">
                        <SocialDisc name={t.fromPseudo}/>
                        <span className="min-w-0 flex-1"><span className="social-name" style={CINZEL}>{t.fromPseudo}</span><span className="social-sub">vous propose un échange</span></span>
                      </div>
                      <button type="button" className="social-duel" onClick={()=>onViewIncomingTrade(t.id)}><Sign name="eye" size={15}/><span style={CINZEL}>Voir</span></button>
                    </div>
                  ))}
                </div>
              </>
            )}
            {tradesOut.length>0&&(
              <>
                <h3 className="social-group" style={CINZEL}>Vos offres <b>{tradesOut.length}</b></h3>
                <div className="flex flex-col gap-2.5 mb-5">
                  {tradesOut.map(t=>(
                    <div key={t.id} className="social-row wood-btn">
                      <div className="social-row-main">
                        <SocialDisc name={t.toPseudo}/>
                        <span className="min-w-0 flex-1"><span className="social-name" style={CINZEL}>{t.toPseudo}</span><span className="social-sub">{TRADE_STATUS_LABEL[t.status]||t.status}</span></span>
                      </div>
                      <div className="social-answers">
                        <button type="button" className="social-chip" onClick={()=>onViewOutgoingTrade(t)}>Voir</button>
                        {t.status==='pending'
                          ?<button type="button" className="social-no" onClick={()=>onCancelTradeOffer(t.id,t.toUid)} aria-label="Annuler l'offre"><Sign name="cross" size={15}/></button>
                          :<button type="button" className="social-no" onClick={()=>onDeleteOutgoingTradeHistory(t.id)} aria-label="Effacer de la liste"><Sign name="bin" size={14}/></button>}
                      </div>
                    </div>
                  ))}
                </div>
              </>
            )}
            {tradesOld.length>0&&(
              <>
                <h3 className="social-group" style={CINZEL}>Offres passées <b>{tradesOld.length}</b></h3>
                <div className="flex flex-col gap-2.5">
                  {tradesOld.map(t=>(
                    <div key={t.id} className="social-row social-row-off wood-btn">
                      <div className="social-row-main">
                        <SocialDisc name={t.fromPseudo}/>
                        <span className="min-w-0 flex-1"><span className="social-name" style={CINZEL}>{t.fromPseudo}</span><span className="social-sub">{TRADE_STATUS_LABEL[t.status]||t.status}</span></span>
                      </div>
                      <div className="social-answers">
                        <button type="button" className="social-chip" onClick={()=>onViewIncomingTrade(t.id)}>Voir</button>
                        <button type="button" className="social-no" onClick={()=>onDeleteIncomingTradeHistory(t.id)} aria-label="Effacer de la liste"><Sign name="bin" size={14}/></button>
                      </div>
                    </div>
                  ))}
                </div>
              </>
            )}
          </div>
        )}

        <BottomNav active="social" onPlay={onPlay} onDeckBuilder={onDeckBuilder} onBooster={onBooster} onAccount={onAccount} onShop={onShop} onSocial={()=>{}} unreadCount={0} user={user}/>
      </div>
      {viewingFriend&&(
        <FriendProfileModal friend={viewingFriend} presence={presence[viewingFriend.uid]}
          onCorr={corrWith(viewingFriend.uid)?()=>setTab('games'):corrFull?null:()=>onCorrFriend(viewingFriend)} corrLabel={corrWith(viewingFriend.uid)?'Notre partie par correspondance':'Partie par correspondance'}
          onClose={()=>setViewingFriend(null)}
          onChallenge={()=>onChallengeFriend(viewingFriend.uid,viewingFriend.pseudo)}
          onTrade={()=>setTradingWith(viewingFriend)}
          onRemove={()=>onRemoveFriend(viewingFriend.uid).catch(err=>setSendError(err.message))}/>
      )}
      {tradingWith&&(
        <TradeOfferModal friend={tradingWith} myCollection={collection} myCoins={coins} onClose={()=>setTradingWith(null)}
          onSubmit={(offerIds,offerCoins,requestIds,requestCoins)=>onSendTradeOffer(tradingWith,offerIds,offerCoins,requestIds,requestCoins)}/>
      )}
    </div>
  )
}

// ── Challenges ───────────────────────────────────────────────────────────────
// A challenge is a room whose code a friend receives in a notification. It is
// worth answering for CHALLENGE_TTL_MS; the host is told after
// CHALLENGE_SLOW_MS that nobody may be there.
const CHALLENGE_TTL_MS=10*60*1000,CHALLENGE_SLOW_MS=30000
// ── What the two players of an online match tell each other besides playing ──
// Quick messages: a fixed list (no free text between strangers), shown as a
// balloon next to the name of the one who sends it for EMOTE_MS (the
// .emote-bubble keyframes are written against it), one every EMOTE_GAP_MS at
// most. They travel in the room, beside the game state (sendEmote).
const EMOTES=[
  {id:'gg',text:'Bien joué !'},{id:'nice',text:'Joli coup !'},{id:'luck',text:'Bonne chance !'},
  {id:'oops',text:'Oups...'},{id:'hmm',text:'Hmm...'},{id:'thanks',text:'Merci !'},
]
const EMOTE_MS=3600,EMOTE_GAP_MS=2500
// ── The idle clock of a live match ──
// Online (not by correspondence), and against the bot that stands in for an
// opponent nobody found, the player who owes the next move has IDLE_LIMIT_MS
// between two actions; left to run out, the match is lost for them
// (`game.idle`, with `surrendered`). The clock starts again at every change of
// the game, shows during its last IDLE_WARN_MS (IdleChip), and is kept by both
// devices: the idle player's own gives the match up at the limit, and the one
// that waits claims it IDLE_CLAIM_GRACE_MS later (settleRoom), which is what
// ends a match whose other player is gone. The grace covers what the two
// devices do not share: the time each took to open the match, and the network.
const IDLE_LIMIT_MS=60000,IDLE_WARN_MS=20000,IDLE_CLAIM_GRACE_MS=10000,IDLE_RETRY_MS=5000
// Who owes the next move: the player on turn, or the one a request to end the match waits on.
const idleOwing=g=>{const req=endRequestPending(g);return req?(req.by===1?2:1):g.currentPlayer}
// What changes whenever a player does something, in values that come back
// from the database as they went: the claim compares it with the server's copy.
const idleMark=g=>[g.turn,g.currentPlayer,g.lastActionAnim?.seq||0,
  g.endRequest?`${g.endRequest.by}${g.endRequest.status}${g.endRequest.turn}`:'',
  Object.keys(g.actionsLeft||{}).sort().filter(k=>g.actionsLeft[k]).map(k=>k+Number(g.actionsLeft[k])).join(','),
  (g.board||[]).flat().filter(Boolean).length,(g.players?.[1]?.hand||[]).length,(g.players?.[2]?.hand||[]).length].join('|')
// The countdown of the last seconds, at the top of the match (`idle`:
// {since, seat}, from App). It beats once a second under ten (`idle-beat`).
function IdleChip({idle,myPlayer,soundEnabled}){
  const[now,setNow]=useState(()=>Date.now())
  useEffect(()=>{const t=setInterval(()=>setNow(Date.now()),250);return()=>clearInterval(t)},[])
  const left=idle.since+IDLE_LIMIT_MS-now
  const shown=left<=IDLE_WARN_MS,mine=idle.seat===myPlayer
  useEffect(()=>{if(shown&&mine){snd('turn',soundEnabled);haptic('turn')}},[shown,mine]) // eslint-disable-line react-hooks/exhaustive-deps
  if(!shown)return null
  const secs=Math.max(0,Math.ceil(left/1000))
  return(
    <div className="idle-chip game-top" data-idle-chip={mine?'mine':'theirs'} data-idle-low={secs<=10?'':undefined} role="timer">
      <Emblem name="hourglass" size={17}/><span style={CINZEL}>{mine?'Jouez':'Adversaire inactif'} : {secs} s</span>
      <small>{mine?'Sans action de votre part, la partie est perdue.':'Sans action de sa part, vous gagnez la partie.'}</small>
    </div>
  )
}
const emoteText=id=>EMOTES.find(e=>e.id===id)?.text
// A rematch is asked in the room of the match that has just ended, which is
// why that room outlives it: it goes when a player leaves the game-over
// screen, and after this long whatever happens.
const REMATCH_WINDOW_MS=10*60*1000
// ── Matches by correspondence (see createCorrGame in firebase.js) ──
// At most CORR_MAX at a time for a player, one per friend. A player who has
// waited CORR_CLAIM_MS for the other's turn may claim the match.
const CORR_MAX=5,CORR_CLAIM_MS=3*24*3600*1000
// What such a match asks of this player, read in its room: 'invite' (to
// answer), 'sent' (the friend has not answered yet), 'declined', 'mine' (my
// move, or an end of match to answer), 'theirs', 'over' (the result to see),
// 'gone' (the room is no more), 'loading'.
function corrStatus(room,uid){
  if(room===undefined)return 'loading'
  if(!room||!room.state)return 'gone'
  const seat=room.hostUid===uid?1:2
  if(!room.player2Joined)return room.declined?'declined':seat===1?'sent':'invite'
  if(room.state.winner)return 'over'
  const req=endRequestPending(room.state)
  return (req?req.by!==seat:room.state.currentPlayer===seat)?'mine':'theirs'
}
const corrNeedsMe=st=>st==='invite'||st==='mine'||st==='over'
// When the side on turn last had the hand (the end of the turn before, or the
// start of the match): what CORR_CLAIM_MS is counted from.
const corrSince=room=>room?.state?.turnAt||room?.createdAt||0
// The rooms behind a player's matches by correspondence, kept up to date:
// {code: room} (null once a room is gone, missing while it loads).
function useCorrRooms(list){
  const[rooms,setRooms]=useState({})
  const codes=list.map(g=>g.code).join(',')
  useEffect(()=>{
    const stops=codes?codes.split(',').map(code=>subscribeRoom(code,room=>setRooms(m=>({...m,[code]:room})),()=>{},()=>setRooms(m=>({...m,[code]:null})))):[]
    return()=>stops.forEach(stop=>stop())
  },[codes])
  return rooms
}
// One match by correspondence in the list of the friends screen.
function CorrRow({entry,room,uid,presence,onOpen,onDecline,onRemove,onClaim}){
  const st=corrStatus(room,uid)
  const name=entry.withPseudo||'Votre ami'
  const turn=room?.state?.turn
  // (the other side has kept the hand for days: the match can be claimed)
  const late=st==='theirs'&&Date.now()-corrSince(room)>CORR_CLAIM_MS
  const line={
    loading:'Chargement...',gone:"Cette partie n'existe plus.",
    invite:'vous propose une partie',sent:'invitation envoyée, en attente de sa réponse',declined:'a décliné votre invitation',
    mine:`À vous de jouer · tour ${turn}`,theirs:`À son tour · tour ${turn} · ${sinceWords(corrSince(room))}`,over:'Partie terminée',
  }[st]
  return(
    <div className={`social-row wood-btn ${corrNeedsMe(st)?'social-row-new':''} ${st==='declined'||st==='gone'?'social-row-off':''}`} data-corr={entry.code} data-corr-state={st}>
      <div className="social-row-main">
        <SocialDisc name={name} status={presenceStatus(presence)}/>
        <span className="min-w-0 flex-1">
          <span className="social-name" style={CINZEL}>{name}</span>
          <span className="social-sub">{st==='mine'?<b className="presence-word-on">{line}</b>:line}</span>
        </span>
      </div>
      {st==='invite'&&(
        <div className="social-answers">
          <button type="button" className="social-yes" onClick={onOpen}><Sign name="check" size={15}/><span style={CINZEL}>Accepter</span></button>
          <button type="button" className="social-no" onClick={onDecline} aria-label={`Refuser la partie de ${name}`}><Sign name="cross" size={15}/></button>
        </div>
      )}
      {st==='mine'&&<button type="button" className="social-duel" onClick={onOpen}><Sign name="play" size={15}/><span style={CINZEL}>Jouer</span></button>}
      {st==='over'&&<button type="button" className="social-duel" onClick={onOpen}><Sign name="eye" size={15}/><span style={CINZEL}>Résultat</span></button>}
      {st==='theirs'&&(late
        ?<button type="button" className="social-duel" onClick={onClaim} data-corr-claim=""><Emblem name="surrender" size={22}/><span style={CINZEL}>Réclamer</span></button>
        :<button type="button" className="social-chip" onClick={onOpen}><Sign name="eye" size={13}/>Voir</button>)}
      {st==='sent'&&<button type="button" className="social-chip" onClick={onRemove}>Annuler</button>}
      {(st==='declined'||st==='gone')&&<button type="button" className="social-chip" onClick={onRemove}>Effacer</button>}
    </div>
  )
}
// The rematch of an online match, on its game-over screen. `state`: 'idle',
// 'asked' (by this player), 'invited' (by the other), 'starting', or 'gone'
// (the other player has left the room).
function RematchBar({rematch,name}){
  const who=name||"L'adversaire"
  if(rematch.state==='gone')return <p className="rematch-note" data-rematch="gone">{who} a quitté la partie.</p>
  return(
    <div className="rematch" data-rematch={rematch.state}>
      {rematch.state==='invited'&&<p className="rematch-note rematch-note-on">{who} propose une revanche !</p>}
      <MedBtn onClick={rematch.onAsk} disabled={rematch.state==='asked'||rematch.state==='starting'} color="#f59e0b" icon={<Sign name="turn" size={16}/>}>
        {rematch.state==='asked'?'En attente de sa réponse':rematch.state==='invited'?'Accepter la revanche':rematch.state==='starting'?'La revanche commence':'Revanche'}
      </MedBtn>
    </div>
  )
}
const challengeFresh=(n,now=Date.now())=>n?.type==='challenge'&&!!n.code&&now-(n.at||0)<CHALLENGE_TTL_MS
// The two sides of a challenge facing each other: the one who waits on the
// left, the one who is asked on the right (`state`: 'waiting' or 'declined').
function ChallengeVersus({me,them,state}){
  return(
    <div className="challenge-versus" data-challenge-state={state}>
      <div className="challenge-side"><SocialDisc name={me} size={74}/><span style={CINZEL}>{me}</span></div>
      <div className="challenge-mid"><Emblem name="duel" size={50}/></div>
      <div className={`challenge-side ${state==='declined'?'challenge-side-off':'challenge-side-wait'}`}><SocialDisc name={them} size={74}/><span style={CINZEL}>{them}</span></div>
    </div>
  )
}
// A friend's challenge, shown wherever the player is outside a match: a plank
// that drops from the top of the screen with the two answers. It listens to
// the room behind the challenge (watchChallenge) and goes away by itself when
// the friend gives up waiting.
function ChallengeInvite({notif,onAccept,onDecline,onGone,soundEnabled}){
  // null: not known yet; with no database to ask, the notification is believed
  const[open,setOpen]=useState(null)
  useEffect(()=>watchChallenge(notif.code,v=>setOpen(v===undefined?true:v)),[notif.code])
  useEffect(()=>{
    if(open===false)onGone(notif)
    if(open){haptic('match');snd('chime',soundEnabled)}
    // eslint-disable-next-line react-hooks/exhaustive-deps
  },[open])
  if(!open)return null
  return(
    <div className="challenge-invite" role="dialog" aria-label={`Défi de ${notif.fromPseudo}`} data-challenge-invite={notif.code}>
      <div className="challenge-invite-card wood-btn">
        <div className="flex items-center gap-3 w-full">
          <span className="challenge-invite-disc"><SocialDisc name={notif.fromPseudo} size={54}/></span>
          <div className="min-w-0 flex-1 text-left">
            <p className="challenge-invite-title" style={CINZEL_DEC}>Défi !</p>
            <p className="challenge-invite-text"><b style={CINZEL}>{notif.fromPseudo}</b> vous attend pour un duel.</p>
          </div>
          <Emblem name="duel" size={40}/>
        </div>
        <div className="flex gap-2 w-full">
          <MedBtn onClick={onDecline} color="#d6c7b2" icon={<Sign name="cross" size={14}/>} className="flex-1">Décliner</MedBtn>
          <MedBtn onClick={onAccept} color="#86efac" icon={<Emblem name="duel" size={20}/>} className="flex-[1.4]">Relever le défi</MedBtn>
        </div>
      </div>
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
// `look`: what this player wears, put on the regiments of their own hand
// (the host's in the match it creates, the guest's in the hand it joins with).
// `friends`: the list to challenge from here; `onSocial`: the way to the
// friends screen when it is empty.
function OnlineLobbyScreen({onBack,onGameStart,onAIFallback,deck,ownedSkins,user,challengeTarget,autoJoinCode,look,friends=[],onSocial,onCorrCreated}){
  const[mode,setMode]=useState(null)
  // The friend being challenged (chosen on the friends screen, or here), what
  // they answered, and a wait that has become long.
  const[target,setTarget]=useState(challengeTarget||null)
  const[declined,setDeclined]=useState(false)
  const[slow,setSlow]=useState(false)
  const[code,setCode]=useState('')
  const[inputCode,setInputCode]=useState('')
  const[waiting,setWaiting]=useState(false)
  const[error,setError]=useState('')
  const[copied,setCopied]=useState(false)
  const[challengeSent,setChallengeSent]=useState(false)
  const[initialGame]=useState(()=>newGame(deck,null,ownedSkins,false,null,null,null,{look}))
  const presence=usePresence(friends) // who is in the game right now
  const unsubRef=useRef(null)
  const mmIdRef=useRef(null)
  const mmUnsubRef=useRef(null)
  // If nobody else joins matchmaking within this window, quietly fall back to
  // a local AI match (see onAIFallback/handleAIFallbackStart in App) instead
  // of leaving the player waiting indefinitely for a real opponent.
  const AI_FALLBACK_DELAY_MS=6000
  // How long the host of a quick match waits for the other player to join the
  // room. Past it, nobody is coming: the bot takes the seat.
  const MATCH_JOIN_WAIT_MS=5000
  const aiFallbackTimerRef=useRef(null)
  const mmRunRef=useRef(0)     // the search under way: what answers a search that was stopped is dropped
  const mmRoomRef=useRef(null) // the room this host opened and nobody has joined yet

  function stopMatchmaking(){
    mmRunRef.current++
    // (a room nobody joined goes with the search: joined later, its guest would have played against nobody)
    if(mmRoomRef.current){removeRoom(mmRoomRef.current).catch(()=>{});mmRoomRef.current=null}
    if(aiFallbackTimerRef.current){clearTimeout(aiFallbackTimerRef.current);aiFallbackTimerRef.current=null}
    if(mmUnsubRef.current){mmUnsubRef.current();mmUnsubRef.current=null}
    if(mmIdRef.current){leaveMatchmaking(mmIdRef.current).catch(()=>{});mmIdRef.current=null}
  }
  useEffect(()=>()=>{if(unsubRef.current)unsubRef.current();stopMatchmaking()},[])

  if(!user)return(
    <div className="bg-charta min-h-screen flex flex-col items-center justify-center gap-5 px-4">
      <Emblem name="lock" size={76} className="select-none"/>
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
  // The friend may also say no: the room then carries `declined`
  // (declineChallenge in firebase.js), and it is taken down.
  async function handleChallengeCreate(friend){
    setError('');setTarget(friend);setDeclined(false);setSlow(false)
    const c=genRoomCode();setCode(c);setMode('create')
    try{
      await createRoom(c,initialGame,user?.uid,user?.displayName)
      await pushNotification(friend.uid,{type:'challenge',fromUid:user.uid,fromPseudo:user.displayName,code:c})
      setChallengeSent(true);setWaiting(true)
      unsubRef.current=subscribeRoom(c,data=>{
        if(data.declined&&!data.player2Joined){
          if(unsubRef.current){unsubRef.current();unsubRef.current=null}
          removeRoom(c).catch(()=>{})
          setDeclined(true);haptic('invalid')
        }else if(data.player2Joined){
          if(unsubRef.current){unsubRef.current();unsubRef.current=null}
          const opponent=data.guestUid?{uid:data.guestUid,pseudo:data.guestPseudo}:{uid:friend.uid,pseudo:friend.pseudo}
          onGameStart(data.state??initialGame,c,1,opponent)
        }
      })
    }catch(e){setError(friendlyFirebaseError(e));setMode(null);setTarget(null)}
  }
  // A match by correspondence with a friend: the room and its entry in both
  // lists (createCorrGame), then back to the list, where it waits for the
  // friend's answer. Nothing is awaited here: nobody has to stay.
  async function handleCorrCreate(friend){
    setError('');setTarget(friend);setMode('corr')
    const c=genRoomCode()
    try{
      await createCorrGame(c,{...initialGame,corr:true,turnAt:Date.now()},user,friend)
      pushNotification(friend.uid,{type:'corr_invite',fromUid:user.uid,fromPseudo:user.displayName,code:c}).catch(()=>{})
      onCorrCreated&&onCorrCreated()
    }catch(e){setError(friendlyFirebaseError(e));setMode(null);setTarget(null)}
  }
  useEffect(()=>{
    if(!challengeSent||declined)return
    const t=setTimeout(()=>setSlow(true),CHALLENGE_SLOW_MS)
    return()=>clearTimeout(t)
  },[challengeSent,declined])
  async function handleJoin(codeOverride){
    setError('');const c=(codeOverride??inputCode).trim().toUpperCase()
    if(c.length!==6){setError('Code invalide.');return}
    try{
      const guestHand=isDeckValid(deck)?deckToHandCards(deck,2,look):null
      const state=await joinRoom(c,user?.uid,user?.displayName,guestHand,isDeckValid(deck)?deckPowers(deck):null)
      if(!state){setError('Partie introuvable.');return}
      // (a match by correspondence that its host opens: they learn it has begun)
      if(state.state?.corr&&state.hostUid&&user&&state.state.currentPlayer===1)pushNotification(state.hostUid,{type:'corr_turn',fromUid:user.uid,fromPseudo:user.displayName,code:c}).catch(()=>{})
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
    if(challengeTarget)(challengeTarget.corr?handleCorrCreate:handleChallengeCreate)(challengeTarget)
    else if(autoJoinCode)handleJoin(autoJoinCode)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  },[])
  async function handleMatchmaking(){
    setError('');setMode('matchmaking')
    const myId=crypto.randomUUID()
    mmIdRef.current=myId
    const run=++mmRunRef.current
    try{
      const res=await joinMatchmaking(myId)
      if(mmIdRef.current!==myId)return // cancelled while the request was in flight
      if(res.role==='host'){
        const c=genRoomCode()
        await createRoom(c,initialGame,user?.uid,user?.displayName)
        if(mmRunRef.current!==run){removeRoom(c).catch(()=>{});return} // stopped meanwhile
        mmRoomRef.current=c
        await publishMatchResult(res.opponentId,c)
        mmIdRef.current=null
        // The match starts when the other player has joined the room: their
        // hand is the deck they chose, which joinRoom writes in the state
        // (createRoom seeds seat 2 with a random deck until then). Started at
        // once, as it used to be, this side held that random hand until the
        // room said otherwise, and a state pushed meanwhile put it back in
        // the room, over the other player's own cards. Should they never come
        // (MATCH_JOIN_WAIT_MS), the slot was left by a player who is gone (an
        // app closed while it waited, or a wait that ended as this one began):
        // the room is taken down and the bot takes the seat, as when nobody
        // is found. The match used to start anyway, online, against a seat
        // that nobody played.
        let begun=false
        const begin=(state,opponent)=>{
          if(begun||mmRunRef.current!==run)return
          begun=true
          mmRoomRef.current=null
          if(aiFallbackTimerRef.current){clearTimeout(aiFallbackTimerRef.current);aiFallbackTimerRef.current=null}
          if(unsubRef.current){unsubRef.current();unsubRef.current=null}
          onGameStart(state,c,1,opponent)
        }
        aiFallbackTimerRef.current=setTimeout(()=>{
          aiFallbackTimerRef.current=null
          if(begun||mmRunRef.current!==run)return
          begun=true
          mmRoomRef.current=null
          if(unsubRef.current){unsubRef.current();unsubRef.current=null}
          removeRoom(c).catch(()=>{})
          onAIFallback()
        },MATCH_JOIN_WAIT_MS)
        unsubRef.current=subscribeRoom(c,data=>{
          if(data.player2Joined)begin(data.state??initialGame,data.guestUid?{uid:data.guestUid,pseudo:data.guestPseudo}:null)
        })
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
          forgetMatchmaking()
          const guestHand=isDeckValid(deck)?deckToHandCards(deck,2,look):null
          // The room may be gone (its host stopped waiting, or left): the bot
          // takes the seat. A match used to start there all the same, in a
          // room nobody else was in.
          const joined=await joinRoom(result.code,user?.uid,user?.displayName,guestHand,isDeckValid(deck)?deckPowers(deck):null).catch(()=>null)
          if(mmRunRef.current!==run)return // stopped meanwhile
          if(!joined){onAIFallback();return}
          const opponent=joined.hostUid?{uid:joined.hostUid,pseudo:joined.hostPseudo}:null
          onGameStart(joined.state??initialGame,result.code,2,opponent)
        })
      }
    }catch(e){setError(friendlyFirebaseError(e));mmIdRef.current=null;setMode(null)}
  }
  function handleCancelMatchmaking(){stopMatchmaking();if(unsubRef.current){unsubRef.current();unsubRef.current=null};setMode(null)}
  // Backing out of the "waiting for player 2" screen. It used to only flip the
  // UI back: the room subscription stayed live and the room stayed joinable,
  // so someone entering the code (or a friend accepting the challenge) a
  // minute later still yanked this player into that match from wherever they
  // were in the lobby. A host also takes down the room it created.
  function handleCancelWaiting(){
    if(unsubRef.current){unsubRef.current();unsubRef.current=null}
    if(mode==='create'&&code&&!declined)removeRoom(code).catch(()=>{})
    setWaiting(false);setMode(null);setChallengeSent(false);setCode('');setTarget(null);setDeclined(false);setSlow(false)
  }
  function copyCode(){navigator.clipboard.writeText(code).then(()=>{setCopied(true);setTimeout(()=>setCopied(false),2000)})}
  // The phone's own share sheet (messages, mail, any chat app), where the
  // browser offers one; the button is not rendered otherwise. Dismissing the
  // sheet rejects the promise, which is not an error worth showing.
  const canShare=typeof navigator!=='undefined'&&typeof navigator.share==='function'
  function shareCode(){
    navigator.share({title:'Charta Logica',text:t(`Rejoins ma partie de Charta Logica avec le code ${code}`)}).catch(()=>{})
  }

  // A challenge sent to a friend: the two of them face to face while the
  // answer is awaited, or what the friend answered.
  if(waiting&&challengeSent)return(
    <div className="bg-charta min-h-screen flex flex-col items-center justify-center gap-5 px-4 text-center" data-challenge-wait={declined?'declined':'waiting'}>
      <ChallengeVersus me={user.displayName} them={target?.pseudo} state={declined?'declined':'waiting'}/>
      {declined?(
        <>
          <p className="challenge-line" style={CINZEL}><b>{target?.pseudo}</b> a décliné votre défi</p>
          <p className="challenge-hint">Ce sera pour une autre fois.</p>
          <MedBtn onClick={handleCancelWaiting} color="#e8c766" icon={<Sign name="right" size={14}/>}>Retour au salon</MedBtn>
        </>
      ):(
        <>
          <p className="challenge-line" style={CINZEL}>Défi envoyé à <b>{target?.pseudo}</b></p>
          <p className="challenge-hint">En attente de sa réponse<i className="social-dots" aria-hidden="true"><i/><i/><i/></i></p>
          {target&&presence[target.uid]&&(presence[target.uid].online
            ?<p className="challenge-hint presence-word-on" data-challenge-presence="on">{target.pseudo} est en ligne : le défi s'affiche sur son écran.</p>
            :<p className="challenge-hint presence-word-off" data-challenge-presence="off">{target.pseudo} n'est pas en ligne ({presenceWords(presence[target.uid]).toLowerCase()}) : une notification vient de lui être envoyée.</p>)}
          {slow&&<p className="challenge-hint challenge-hint-slow" data-challenge-slow="">Toujours pas de réponse : {target?.pseudo} n'est peut-être pas en jeu. Le défi reste ouvert tant que vous restez ici.</p>}
          <MedBtn onClick={handleCancelWaiting} color="#d6c7b2" icon={<Sign name="cross" size={14}/>}>Annuler le défi</MedBtn>
        </>
      )}
    </div>
  )
  // A private match: the code to hand over, large, with the ways to send it.
  if(waiting)return(
    <div className="bg-charta min-h-screen flex flex-col items-center justify-center gap-5 px-4 text-center" data-room-wait={mode==='create'?'host':'guest'}>
      <div className="loading-spin"><Emblem name="duel" size={56}/></div>
      {mode==='create'?(
        <>
          <p className="challenge-line" style={CINZEL}>Votre partie privée est ouverte</p>
          <div className="room-code" role="img" aria-label={`Code ${code.split('').join(' ')}`} data-room-code={code}>{code.split('').map((ch,i)=><b key={i} className="wood-btn" style={CINZEL}>{ch}</b>)}</div>
          <p className="challenge-hint">Donnez ce code à votre adversaire : la partie commence dès qu'il le saisit<i className="social-dots" aria-hidden="true"><i/><i/><i/></i></p>
          <div className="flex gap-2 flex-wrap justify-center">
            <MedBtn onClick={copyCode} color="#e8c766" icon={copied?<Sign name="check" size={14}/>:<Sign name="copy" size={14}/>}>{copied?'Copié !':'Copier'}</MedBtn>
            {canShare&&<MedBtn onClick={shareCode} color="#e8c766" icon={<Sign name="share" size={14}/>}>Envoyer</MedBtn>}
          </div>
        </>
      ):(
        <p className="challenge-line" style={CINZEL}>Entrée dans la partie <b>{code}</b><i className="social-dots" aria-hidden="true"><i/><i/><i/></i></p>
      )}
      <MedBtn onClick={handleCancelWaiting} color="#d6c7b2" icon={<Sign name="cross" size={14}/>}>Annuler</MedBtn>
    </div>
  )

  if(mode==='matchmaking')return(
    <div className="bg-charta min-h-screen flex flex-col items-center justify-center gap-5 px-4 text-center" data-matchmaking="">
      <div className="loading-spin"><Emblem name="duel" size={56}/></div>
      <p className="challenge-line" style={CINZEL}>Recherche d'un adversaire<i className="social-dots" aria-hidden="true"><i/><i/><i/></i></p>
      <p className="challenge-hint">La partie commence d'elle-même dès qu'un adversaire est trouvé.</p>
      {error&&<p className="social-note social-note-bad max-w-sm">{error}</p>}
      <MedBtn onClick={handleCancelMatchmaking} color="#d6c7b2" icon={<Sign name="cross" size={14}/>}>Annuler</MedBtn>
    </div>
  )

  // The lobby: the four ways into an online match, as the planks of the menu.
  return(
    <div className="bg-charta min-h-screen flex flex-col items-center px-4 pb-8 pt-[calc(4.25rem+var(--safe-top))] relative" data-lobby={mode||'home'}>
      <BackButton onClick={onBack} compact className="absolute top-[calc(0.75rem+var(--safe-top))] left-3">Menu</BackButton>
      <h2 className="text-3xl font-black text-center" style={{...CINZEL_DEC,background:'linear-gradient(to bottom,#ffe566,#c9a020)',WebkitBackgroundClip:'text',WebkitTextFillColor:'transparent',filter:'drop-shadow(0 1px 10px rgba(0,0,0,1))'}}>Partie en ligne</h2>
      <p className="challenge-hint mt-1 mb-5">Choisissez votre adversaire.</p>
      {error&&<p className="social-note social-note-bad max-w-sm mb-4" data-lobby-error="">{error}</p>}
      {!mode&&(
        <div className="w-full max-w-sm flex flex-col gap-3">
          <ModeCard primary onClick={handleMatchmaking} icon={<Emblem name="duel" size={32}/>} color="#86efac" title="Partie rapide" desc="Un adversaire au hasard, tout de suite." delay="0.04s"/>
          <ModeCard onClick={()=>setMode('friends')} icon={<Emblem name="gauntlet" size={30}/>} color="#fde68a" title="Défier un ami" tag={friends.length?String(friends.length):undefined}
            desc={friends.length?'Choisissez un ami : il reçoit votre défi sur-le-champ.':'Ajoutez des amis pour les défier.'} delay="0.1s"/>
          <ModeCard onClick={handleCreate} icon={<Emblem name="key" size={30}/>} color="#93c5fd" title="Créer une partie privée" desc="Un code à donner à votre adversaire." delay="0.16s"/>
          <ModeCard onClick={()=>setMode('join')} icon={<Emblem name="door" size={30}/>} color="#d8b4fe" title="Rejoindre avec un code" desc="Saisissez le code qu'on vous a donné." delay="0.22s"/>
        </div>
      )}
      {mode==='corr'&&<p className="challenge-hint" data-lobby-corr="">Envoi de l'invitation à {target?.pseudo}<i className="social-dots" aria-hidden="true"><i/><i/><i/></i></p>}
      {mode==='friends'&&(
        <div className="w-full max-w-sm" data-lobby-friends={friends.length}>
          <h3 className="social-group" style={CINZEL}>Qui défier ? <b>{friends.length}</b></h3>
          {friends.length===0?(
            <div className="social-empty">
              <Emblem name="duel" size={58}/>
              <p style={CINZEL}>Aucun ami pour l'instant</p>
              <span>Invitez un joueur par son pseudo depuis la page Amis.</span>
              {onSocial&&<MedBtn onClick={onSocial} color="#e8c766" icon={<Sign name="friend" size={14}/>}>Ajouter un ami</MedBtn>}
            </div>
          ):(
            <div className="flex flex-col gap-2.5">
              {onlineFirst(friends,presence).map(f=>(
                <div key={f.uid} className="social-row wood-btn" data-friend={f.uid} data-friend-online={presence[f.uid]?String(!!presence[f.uid].online):undefined}>
                  <div className="social-row-main"><SocialDisc name={f.pseudo} status={presenceStatus(presence[f.uid])}/><span className="min-w-0 flex-1"><span className="social-name" style={CINZEL}>{f.pseudo}</span>{presence[f.uid]&&<span className="social-sub"><b className={presence[f.uid].online?'presence-word-on':'presence-word-off'}>{presenceWords(presence[f.uid])}</b></span>}</span></div>
                  <button type="button" className="social-duel" onClick={()=>handleChallengeCreate(f)}><Emblem name="duel" size={22}/><span style={CINZEL}>Défier</span></button>
                </div>
              ))}
            </div>
          )}
          <div className="flex justify-center mt-5"><MedBtn onClick={()=>setMode(null)} color="#d6c7b2">Retour</MedBtn></div>
        </div>
      )}
      {mode==='join'&&(
        <div className="social-panel w-full max-w-sm" data-lobby-join="">
          <h3 className="social-title" style={CINZEL}><Sign name="login" size={15}/> Code de la partie</h3>
          <input value={inputCode} onChange={e=>setInputCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g,'').slice(0,6))} aria-label="Code de la partie, six caractères"
            autoCapitalize="characters" autoCorrect="off" spellCheck={false} className="room-code-input" style={CINZEL} placeholder="······" maxLength={6}/>
          <div className="flex gap-2 mt-3">
            <MedBtn onClick={()=>{setMode(null);setError('')}} color="#d6c7b2" className="flex-1">Retour</MedBtn>
            <MedBtn onClick={()=>handleJoin()} disabled={inputCode.length!==6} color="#d8b4fe" icon={<Sign name="login" size={14}/>} className="flex-[1.4]">Rejoindre</MedBtn>
          </div>
        </div>
      )}
    </div>
  )
}
// ═══════════════════════════════════════════════════════════════════════════════
//  PROGRESS — daily streak, quests of the day, chests, experience bar
// ═══════════════════════════════════════════════════════════════════════════════
// What is shown of src/progress.js (the rules and the amounts are there; App
// owns the object and hands out what is won, see the Progress block in App).
// Everything here is a bar close to its goal or a reward to take: the menu
// plank and its dialog (QuestsDialog), the strip under the daily booster
// (StreakStrip), the game-over screen (XpGain, the victory chest), and the
// chest opening laid over any of them (ChestOpening).
//
// A match counts for "Jouer N parties" once it has reached this turn (each
// side has played twice): a capitulation before that is not a match.
const MATCH_COUNTS_FROM_TURN=5
// An online match over before that turn (a capitulation, an agreed end: nothing
// else ends a match that early) pays and records nothing: see the game-over
// effect of App. Against the bot there is nobody to arrange a result with.
const matchTooShort=(mode,game)=>mode==='online'&&!!game&&game.turn<MATCH_COUNTS_FROM_TURN
// What a win is to the quests of the day, besides 'won' (QUEST_POOL in
// progress.js). `me`: the seat of the player; `campaign`: a stage of the
// ladder; `built`: played with a deck of the player's own.
function winEvents(game,me,{campaign,built}){
  return[
    campaign&&'campaignWon',
    !game.settled&&!game.surrendered&&'wonElim',
    cardCount(game,me)>=QUEST_KEEP&&'wonKeep',
    HARD_LEVELS.includes(game.aiLevel)&&'wonHard',
    built&&'wonDeck',
  ].filter(Boolean)
}
// The chest shakes, then its lid flies open at CHEST_OPEN_MS: the .chest-*
// keyframes of index.css, the `chest` haptic event and the coins leaving the
// reward line are all written against it.
const CHEST_OPEN_MS=900
const CHEST_COIN_ORIGIN='[data-chest-reward]'
// The experience bar of the game-over screen: it waits XP_START_MS for the
// result to be read, fills in XP_FILL_MS (.xp-bar in index.css), and a level
// gained bursts at XP_LEVELUP_AT_MS.
const XP_START_MS=900,XP_FILL_MS=900,XP_LEVELUP_AT_MS=XP_START_MS+XP_FILL_MS+120
const plural=(n,word)=>`${n} ${word}${n>1?'s':''}`
// Where the coins of a button leave from: a point, because the button is
// often gone (replaced by "Reçu") by the time they do.
function centerPoint(el){
  const r=el.getBoundingClientRect()
  return{x:r.left+r.width/2,y:r.top+r.height/2}
}

// A flask of the shop: its picture, public/images/flasks/<id>.webp (192x192
// cut-outs of one painted sheet, resources/art/fioles.png, in the order of
// POTIONS).
const flaskImage=id=>`/images/flasks/${id}.webp`
// The loot pictures: what a pack of coins sold in the shop looks like (`art` in
// coinPacks.js) and what a chest of coins holds. public/images/loot/<name>.webp,
// 192x192 cut-outs of one sheet (resources/art/butin.png), which grow from the
// purse to the hoard and stand on the same line.
const lootImage=name=>`/images/loot/${name}.webp`
function LootArt({name,size=72,className=''}){
  return<img src={lootImage(name)} width={size} height={size} draggable={false} decoding="async" data-loot={name}
    className={`loot-art ${className}`} alt="" aria-hidden="true"/>
}
// The picture for an amount of coins won at once (a chest).
const lootForCoins=n=>n>=200?'coffer':n>=60?'sack':'purse'
function Flask({id,size=44,className='',label}){
  return<img src={flaskImage(id)} width={size} height={size} draggable={false} decoding="async" data-flask={id}
    className={`flask-art ${className}`} alt={label||''} aria-hidden={label?undefined:'true'}/>
}
// One line that says what a flask does here, or has just done, with its
// picture (potions.js).
function FlaskNote({id,children,className=''}){
  const info=potionInfo(id)
  if(!info)return null
  return(
    <p className={`flask-note ${className}`} data-flask-note={id} style={{'--flask':info.color}}>
      <Flask id={id} size={24}/>
      <span><b style={CINZEL}>{info.name}</b> · {children}</span>
    </p>
  )
}

function Meter({value,max,color='#fbbf24'}){
  const ratio=max>0?Math.min(1,Math.max(0,value/max)):0
  return(
    <span className="meter" role="img" aria-label={`${value} sur ${max}`}>
      <i style={{transform:`scaleX(${ratio})`,background:color}}/>
    </span>
  )
}

// The chest is two pictures, public/images/chest-closed.webp and
// chest-open.webp, cut to ONE frame (560x469: same width, bases on the same
// line, the closed one with empty room above it where the lid of the other
// goes) from the full-size sources resources/art/coffre_ferme.png and
// coffre_ouvert.png, kept outside the build. Laid over each other they swap
// without a jump; the sizes in index.css (.chest-art, .chest-icon) follow that
// frame.
const CHEST_CLOSED_IMAGE='/images/chest-closed.webp',CHEST_OPEN_IMAGE='/images/chest-open.webp'
// The small chest of a row: the closed one cropped to itself, or the open one
// once the chest has been taken.
function ChestIcon({size=40,open=false}){
  return(
    <span className={`chest-icon shrink-0 ${open?'chest-icon-open':''}`} style={{width:size}} aria-hidden="true">
      <img src={open?CHEST_OPEN_IMAGE:CHEST_CLOSED_IMAGE} alt="" draggable={false}/>
    </span>
  )
}
// The chest of the opening: both pictures from the start (the open one is
// loaded by the time it is needed), `open` shows the other.
function ChestArt({size=230,open=false}){
  return(
    <div className={`chest-art ${open?'chest-art-open':''}`} style={{width:size}} aria-hidden="true">
      <img className="chest-img-closed" src={CHEST_CLOSED_IMAGE} alt="" draggable={false}/>
      <img className="chest-img-open" src={CHEST_OPEN_IMAGE} alt="" draggable={false}/>
    </div>
  )
}

// One quest of the day: what to do, how far along, what it pays, and the
// button once it is done.
// `onReroll`: given when a flask of quête is waiting; an unfinished quest then
// carries a button that trades it for another one.
function QuestRow({quest,onClaim,onReroll}){
  const info=questInfo(quest.id)
  if(!info)return null
  const done=questDone(quest)
  return(
    <div className={`quest-row ${quest.claimed?'quest-row-claimed':done?'quest-row-done':''}`} data-quest={quest.id} data-quest-state={quest.claimed?'claimed':done?'done':'open'}>
      <div className="flex-1 min-w-0">
        <p className="text-slate-100 text-[13px] font-bold leading-tight">{info.label}</p>
        <div className="flex items-center gap-2 mt-1.5">
          <Meter value={quest.progress} max={info.goal} color={done?'#34d399':'#fbbf24'}/>
          <span className="text-slate-300 text-[11px] tabular-nums shrink-0">{quest.progress}/{info.goal}</span>
        </div>
      </div>
      {quest.claimed
        ?<span className="text-emerald-400 text-xs font-bold flex items-center gap-1 shrink-0"><Sign name="check" size={13}/> Reçu</span>
        :done
          ?<button type="button" className="quest-claim wood-btn" style={CINZEL} onClick={e=>onClaim(quest.id,centerPoint(e.currentTarget))}><Emblem name="coin" size={16}/> +{info.reward}</button>
          :<span className="text-amber-300 text-xs font-bold flex items-center gap-1 shrink-0"><Emblem name="coin" size={14}/> {info.reward}</span>}
      {onReroll&&!done&&!quest.claimed&&(
        <button type="button" className="quest-swap wood-btn" data-quest-swap={quest.id} onClick={()=>onReroll(quest.id)}
          aria-label={`Remplacer la quête « ${info.label} » avec une fiole de quête`} title="Remplacer cette quête (1 fiole de quête)">
          <Flask id="quete" size={26}/>
        </button>
      )}
    </div>
  )
}

// A chest and the bar that leads to it (the weekly one, the victory one).
function ChestRow({name,title,value,max,hint,ready,opened=false,onOpen}){
  const shown=Math.min(value,max)
  return(
    <div className={`quest-row ${ready?'quest-row-done':''}`} data-chest-row={name} data-chest-ready={ready?'1':'0'}>
      <ChestIcon size={46} open={opened}/>
      <div className="flex-1 min-w-0">
        <p className="text-slate-100 text-[13px] font-bold leading-tight">{title}</p>
        <div className="flex items-center gap-2 mt-1.5">
          <Meter value={shown} max={max} color={ready?'#34d399':'#fbbf24'}/>
          <span className="text-slate-300 text-[11px] tabular-nums shrink-0">{shown}/{max}</span>
        </div>
        <p className="text-slate-300 text-[11px] mt-1 leading-tight">{hint}</p>
      </div>
      {ready&&<button type="button" className="quest-claim wood-btn" style={CINZEL} onClick={onOpen}>Ouvrir</button>}
    </div>
  )
}
function VictoryChestRow({progress,onOpen}){
  const wins=progress.chest.wins,ready=chestReady(progress),left=CHEST_WINS-wins
  // (a flask of butin: the next win counts for two)
  const double=!ready&&potionCharges(progress,'butin')>0
  return<ChestRow name="victory" title="Coffre de victoire" value={wins} max={CHEST_WINS} ready={ready} onOpen={onOpen}
    hint={ready?'Il est à vous : pièces, carte, booster ou portrait.'
      :double?(left<=2?'Fiole de butin : votre prochaine victoire l\'ouvre.':'Fiole de butin : votre prochaine victoire compte double.')
      :left===1?'Plus qu\'une victoire pour l\'ouvrir.':`Plus que ${left} victoires pour l'ouvrir.`}/>
}
function WeekChestRow({progress,onOpen}){
  const{done,claimed}=progress.week,ready=weekReady(progress),left=WEEK_GOAL-done
  return<ChestRow name="week" title="Coffre de la semaine" value={done} max={WEEK_GOAL} ready={ready} opened={claimed} onOpen={onOpen}
    hint={claimed?'Ouvert cette semaine. Le prochain arrive lundi.':ready?`Il est à vous : ${rewardWords(WEEK_REWARD)}.`:`Encore ${plural(left,'quête')} cette semaine : ${rewardWords(WEEK_REWARD)}.`}/>
}

// The quests of the day and the two chests, over the menu.
function QuestsDialog({progress,onClose,onClaimQuest,onClaimWeek,onOpenChest,onRerollQuest}){
  const swaps=potionCharges(progress,'quete')
  const now=new Date()
  const midnight=new Date(now.getFullYear(),now.getMonth(),now.getDate()+1)
  const minutes=Math.max(1,Math.round((midnight-now)/60000))
  const wait=minutes>=60?`${Math.floor(minutes/60)} h ${String(minutes%60).padStart(2,'0')}`:`${minutes} min`
  return(
    <div className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-black/75 screen-enter" data-quests-dialog onClick={onClose}>
      <div className="quests-panel wood-btn rounded-2xl w-full max-w-sm flex flex-col gap-2.5" role="dialog" aria-label="Quêtes du jour" onClick={e=>e.stopPropagation()}>
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-amber-200 font-black text-lg flex items-center gap-2" style={CINZEL}><Emblem name="notice" size={25}/> Quêtes du jour</h3>
          <button type="button" onClick={onClose} aria-label="Fermer" className="text-slate-300 p-1 cursor-pointer"><Sign name="cross" size={18}/></button>
        </div>
        {progress.quests.list.map(q=><QuestRow key={q.id} quest={q} onClaim={onClaimQuest} onReroll={swaps>0?onRerollQuest:undefined}/>)}
        {swaps>0&&progress.quests.list.some(q=>!questDone(q)&&!q.claimed)&&<FlaskNote id="quete">Touchez la fiole d'une quête pour la remplacer (encore {swaps})</FlaskNote>}
        <p className="text-slate-300 text-[11px] text-center">Nouvelles quêtes dans {wait}. Les parties comptent en Solo et en ligne.</p>
        <WeekChestRow progress={progress} onOpen={onClaimWeek}/>
        <VictoryChestRow progress={progress} onOpen={onOpenChest}/>
      </div>
    </div>
  )
}

// A chest being opened, over whichever screen asked for it. What it holds has
// already been handed out (handleOpenChest / handleClaimWeek in App): this is
// the show, and a tap goes straight to the open chest, a second one closes.
function ChestOpening({title,reward,soundEnabled,onClose}){
  const[open,setOpen]=useState(false)
  const openedRef=useRef(false)
  function lift(){
    if(openedRef.current)return
    openedRef.current=true
    setOpen(true)
    snd('fanfare',soundEnabled)
  }
  useEffect(()=>{
    haptic('chest')
    const timer=setTimeout(lift,CHEST_OPEN_MS-80)
    return()=>clearTimeout(timer)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  },[])
  return(
    <div className="chest-stage" data-chest-stage={open?'open':'closed'} onClick={open?onClose:lift}>
      <p className="text-amber-200 font-black text-2xl text-center" style={CINZEL_DEC}>{title}</p>
      <div className="chest-core">
        <span className={`chest-rays ${open?'chest-rays-on':''}`} aria-hidden="true"/>
        <div className={open?'chest-pop':'chest-shake'}><ChestArt open={open}/></div>
        {open&&<span className="chest-flash" aria-hidden="true"/>}
      </div>
      <div className="chest-foot">
        {open&&(
          <>
            <div className="flex flex-col items-center gap-2 menu-fade-up" data-chest-reward>
              {reward.skin&&(
                <>
                  <div className="w-24 h-24 rounded-xl overflow-hidden border-2 border-emerald-400 relative">
                    <CardImageLayer imageUrl={`/images/card/${reward.skin.file}`} className="absolute inset-0 w-full h-full object-cover"/>
                  </div>
                  <p className="text-emerald-300 font-bold text-sm text-center" style={CINZEL}>Nouveau portrait : {reward.skin.name}</p>
                </>
              )}
              {reward.card&&(
                <>
                  <BoosterCardFace card={reward.card}/>
                  <p className="text-slate-200 text-xs text-center">Carte ajoutée à votre collection</p>
                </>
              )}
              {reward.coins>0&&!reward.card&&!reward.skin&&<LootArt name={lootForCoins(reward.coins)} size={88} className="chest-loot"/>}
              {reward.coins>0&&<p className="text-amber-300 font-bold text-lg flex items-center gap-1.5" style={CINZEL}><Emblem name="coin" size={20}/> +{reward.coins} pièces</p>}
              {reward.boosters>0&&<p className="text-pink-300 font-bold text-base flex items-center gap-1.5" style={CINZEL}><Emblem name="pack" size={23}/> {plural(reward.boosters,'booster')} gratuit{reward.boosters>1?'s':''}</p>}
            </div>
          </>
        )}
        {!open&&<p className="text-slate-300 text-xs">Touchez l'écran pour ouvrir</p>}
      </div>
      {/* The way out is pinned to the bottom of the stage, not left under the
          reward: on a short screen a card or a portrait pushed it out of sight
          (the stage does not scroll), and nothing said a tap would close it. */}
      {open&&(
        <div className="chest-actions menu-fade-up" style={{animationDelay:'0.2s'}} data-chest-continue>
          <MedBtn onClick={onClose} color="#34d399" icon={<Sign name="check" size={16}/>} className="chest-continue">Continuer</MedBtn>
        </div>
      )}
    </div>
  )
}

// The seven days of the streak, under the daily booster: what each opening
// pays on top of the pack, where the player stands, how far the guaranteed
// rare card is. `ready`: the booster of the day can be opened now.
function StreakStrip({progress,ready}){
  const next=streakNext(progress)
  const opened=next.alive?next.day-1:0 // days of the current cycle already taken
  const left=STREAK_REWARDS.length-next.day+1 // openings up to and including the rare one
  const days=next.alive?next.count-1:0
  // (`next.saved`: the grace is over and a flask of constance is holding the streak, see streakNext)
  const hoursLeft=next.alive?Math.max(1,Math.floor((progress.streak.lastAt+(next.saved?STREAK_SHIELD_MS:STREAK_GRACE_MS)-Date.now())/3600000)):0
  const shielded=potionCharges(progress,'constance')>0
  return(
    <div className="streak" data-streak-next={next.day} data-streak-days={days}>
      <p className="text-amber-200 text-sm font-bold flex items-center justify-center gap-1.5" style={CINZEL}>
        <Emblem name="torch" size={22} className={days>0?'':'emblem-dim'}/>
        {days>0?`Série de ${plural(days,'jour')}`:'Série de connexion'}
      </p>
      <div className="streak-days" role="list">
        {STREAK_REWARDS.map((r,i)=>(
          <span key={i} role="listitem" className={`streak-day ${i<opened?'streak-day-done':i===opened?'streak-day-next':''} ${r.rare?'streak-day-rare':''}`}
            aria-label={`Jour ${i+1} : ${r.coins} pièces${r.rare?' et une carte rare':''}${i<opened?', obtenu':''}`}>
            <b>{i<opened?<Sign name="check" size={12}/>:i+1}</b>
            <i>{r.rare?<StarEmblem on size={15}/>:<Emblem name="coin" size={11}/>}{r.coins}</i>
          </span>
        ))}
      </div>
      <p className="text-slate-300 text-[11px] text-center leading-snug">
        {left===1?'Votre prochain booster du jour contient une carte rare garantie.':`Carte rare garantie dans ${plural(left,'booster')} du jour.`}
        {next.alive&&ready?` Ouvrez-le dans les ${hoursLeft} h pour garder votre série.`:''}
        {!next.alive&&progress.streak.count>1?' Votre série précédente s\'est arrêtée.':''}
      </p>
      {next.saved
        ?<FlaskNote id="constance">Votre série est sauvée : ouvrez le booster du jour</FlaskNote>
        :shielded&&<FlaskNote id="constance">Série protégée : jusqu'à 3 jours manqués</FlaskNote>}
    </div>
  )
}

// The experience this match was worth, on the game-over screen: the bar
// fills from where the account stood; a level gained fills it to the top,
// bursts, then starts again from empty under the new number. `xp` is
// {from,to}, two computeLevel results (see the stats effect in App).
// `xp.boosted`: a flask of savoir doubled what this match was worth.
function XpGain({xp,soundEnabled}){
  const{from,to}=xp
  const up=to.level>from.level
  const[stage,setStage]=useState(0) // 0 before, 1 filling, 2 the new level (only when one is gained)
  useEffect(()=>{
    const timers=[setTimeout(()=>setStage(1),XP_START_MS)]
    if(up)timers.push(setTimeout(()=>{setStage(2);snd('fanfare',soundEnabled);haptic('levelup')},XP_LEVELUP_AT_MS))
    return()=>timers.forEach(clearTimeout)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  },[])
  const level=stage===2?to.level:from.level
  const ratio=stage===0?from.progress:stage===1&&up?1:to.progress
  return(
    <div className="xp-gain menu-fade-up" data-xp-stage={stage} data-xp-level={level} style={{animationDelay:'0.55s'}}>
      <div className="flex items-center justify-between text-xs font-bold" style={CINZEL}>
        <span key={level} className={`text-amber-300 ${stage===2?'xp-level-pop':''}`}>Niveau {level}</span>
        <span className={xp.boosted?'text-sky-300':'text-slate-100'} data-xp-gain={to.xp-from.xp}>+{to.xp-from.xp} XP{xp.boosted?` (×${XP_FLASK_FACTOR})`:''}</span>
      </div>
      <div className="xp-bar" data-xp-bar>
        <i key={stage===2?'new':'old'} className={stage===2?'xp-bar-refill':''} style={{transform:`scaleX(${ratio})`,'--to':ratio}}/>
        {stage===2&&<span className="xp-burst" aria-hidden="true"/>}
      </div>
      {stage===2
        ?<p className="text-emerald-300 text-xs font-bold text-center xp-level-pop" style={CINZEL}>Niveau {to.level} atteint : +{LEVEL_UP_COIN_REWARD} pièces et 1 booster gratuit</p>
        :<p className="text-slate-300 text-[11px] text-center">{stage===0?`Plus que ${from.toNext} XP pour le niveau ${from.level+1}`:up?'Niveau suivant !':`Plus que ${to.toNext} XP pour le niveau ${to.level+1}`}</p>}
    </div>
  )
}

// ═══════════════════════════════════════════════════════════════════════════════
//  CAMPAIGN — the ladder of opponents, their story, the stars
// ═══════════════════════════════════════════════════════════════════════════════
// The opponents, the story and the rules of the stars are src/campaign.js; what
// the player has done is progress.campaign. A campaign match is a Solo match
// (gameMode 'ai') whose game carries `campaign: {id, mine}`: the opponent's
// level, style, deck and action cards come from its stage (newGame,
// campaignHand), and the end of the match is judged in App (the game-over
// effect), which hands the result to CampaignResult below.
const CAMPAIGN_STAR_AT_MS=750    // game-over screen: the first star gained lands
const CAMPAIGN_STAR_STEP_MS=420  // then the next ones (the .campaign-star-pop keyframes last as long)
const CAMPAIGN_REP_AT_MS=2300    // game-over screen: the reputation moves, once the stars have landed
const CAMPAIGN_VERSUS_MS=2400    // a match opens on the two sides facing each other (.versus-* keyframes)
const CAMPAIGN_UNLOCK_MS=1700    // the ladder after a first win: the rail fills, the next lock falls (.campaign-unlock-* keyframes)
const CAMPAIGN_UNLOCK_AT_MS=900  // ...the moment the lock gives way (sound and haptic)
const CAMPAIGN_TOAST_MS=2600     // during a match: a goal has just been met or missed (.campaign-toast keyframes)
const STYLE_LABEL=Object.fromEntries(AI_PERSONALITIES.map(p=>[p.key,p.label]))
// The pictures of the campaign (the scenes of the chapters, the Charter, the
// parchment behind the ladder: public/images/campaign/, cut from the
// full-size sources of resources/art/). campaign.js only names them.
const campaignArt=name=>`/images/campaign/${name}.webp`
const stagePortrait=stage=>`/images/card/${stage.portrait}`
// The crown of a chapter's last opponent: a painted picture, one per people
// (couronne-fer, -royale, -orque, -elfe, -mer, -dragon: 192x192 cut-outs of one
// sheet, resources/art/couronnes.jpeg, and -plumes, -vents of a second one,
// couronnes_ciel.jpeg, for the third season; made with Google Gemini and cut by the
// "icons" mode of scripts/sheet-family.py). The chapter names its own
// (stageCrown). It was an emblem drawn in SVG; the user asked for a painting.
function BossCrown({stage,size,className='',label}){
  return<img src={campaignArt(`couronne-${stageCrown(stage)}`)} width={size} height={size} alt={label||''} aria-hidden={label?undefined:'true'}
    draggable={false} className={`boss-crown ${className}`} data-crown={stageCrown(stage)}/>
}
// "25 pièces, 1 booster, une carte rare, un portrait"
function campaignRewardWords(r){
  return[
    r.coins?`${r.coins} pièces`:null,
    r.boosters?plural(r.boosters,'booster'):null,
    r.card?`une carte ${RARITY_THEME[r.card].label.toLowerCase()}`:null,
    r.skin?'un portrait':null,
  ].filter(Boolean).join(', ')
}
// "2 Barrages, 1 Rotation"
function powersWords(list){
  if(!list.length)return'aucune'
  const count={}
  list.forEach(t=>{count[t]=(count[t]||0)+1})
  return Object.entries(count).map(([t,n])=>`${n} ${POWER_INFO[t].name}${n>1?'s':''}`).join(', ')
}

// An opponent's face in a round frame: the portrait of its card, closer in
// (the frame is cut around the head and shoulders, see .campaign-portrait).
// `reveal`: the face comes out of the dark (the opponent has just opened).
function StagePortrait({stage,size=52,dim=false,reveal=false}){
  return(
    <span className={`campaign-portrait ${dim?'campaign-portrait-dim':''}`} style={{width:size,height:size}} aria-hidden="true">
      <CardImageLayer imageUrl={stagePortrait(stage)} className="absolute inset-0 w-full h-full object-cover"/>
      {reveal&&<i className="campaign-portrait-shade"/>}
    </span>
  )
}
function StarRow({stars,size=14,className=''}){
  const n=stars.filter(Boolean).length
  return(
    <span className={`campaign-stars ${className}`} role="img" aria-label={`${n} étoile${n>1?'s':''} sur ${stars.length}`} data-stars={n}>
      {stars.map((on,i)=><StarEmblem key={i} on={on} size={size}/>)}
    </span>
  )
}
// The reputation (campaign.js): a notch per step from REP_MIN to REP_MAX, the
// middle one being the ladder as it was measured, and the seal on the one the
// player stands on. `from`: where it stood before the match, on the game-over
// screen: the seal slides from there after `delay` ms (a transform).
function RepGauge({rep,from=rep,delay=0,compact=false}){
  const[shown,setShown]=useState(from)
  useEffect(()=>{
    if(from===rep){setShown(rep);return}
    const t=setTimeout(()=>setShown(rep),delay)
    return()=>clearTimeout(t)
  },[rep,from,delay])
  const steps=REP_MAX-REP_MIN,moved=shown!==from
  return(
    <div className={`rep-gauge ${compact?'rep-gauge-compact':''}`} data-rep={shown} data-rep-from={from} role="img" aria-label={`Réputation : ${repWords(shown)}`}>
      <div className="rep-track">
        {Array.from({length:steps+1},(_,i)=>{
          const v=REP_MIN+i,lit=(v<0&&shown<=v)||(v>0&&shown>=v)
          return<i key={v} className={`rep-notch ${v===0?'rep-notch-mid':v<0?'rep-notch-low':'rep-notch-high'} ${lit?'on':''}`} style={{'--at':i/steps}}/>
        })}
        <span className="rep-slide" style={{'--at':(shown-REP_MIN)/steps}}>
          <span className={`rep-seal ${moved?'rep-seal-moved':''}`}><Emblem name="seal" size={compact?20:26}/></span>
        </span>
      </div>
      <p className="rep-words">
        <span style={CINZEL}>Réputation</span>{repWords(shown)}
        {moved&&<b className={rep>from?'rep-up':'rep-down'} style={CINZEL}>{rep>from?'en hausse':'en baisse'}</b>}
      </p>
    </div>
  )
}

// A page of the story, full screen: the opening of a chapter, or the epilogue.
// One paragraph at a time, under its picture: a tap brings the next, the last
// one closes. `arts`: the picture of each paragraph (names of campaignArt);
// they are all laid in the frame and only their opacity changes, so that one
// gives way to the next without a flash (the drift is a transform).
// The words are set like a page of the Charter (the `.story-*` rules of
// index.css): a sheet of parchment, a book typeface, an illuminated initial,
// and the sentence written out word after word (StoryText).
const STORY_WORD_MS=36     // from one word to the next
const STORY_REVEAL_MS=1500 // a paragraph is never longer than this to write itself out
const ROMAN=['I','II','III','IV','V','VI','VII','VIII','IX','X']
// (a sentence cut into words is translated here, before the cut: see i18n.js)
function StoryText({text:source}){
  const text=t(source)
  const cap=/^\p{L}/u.test(text)?text[0]:''
  const words=text.slice(cap.length).split(' ')
  const step=Math.min(STORY_WORD_MS,STORY_REVEAL_MS/words.length)
  return(
    <p className="story-text" aria-label={text} data-story-text data-i18n-skip>
      {cap&&<span className="story-cap" style={CINZEL_DEC} aria-hidden="true">{cap}</span>}
      {words.map((w,k)=><span key={k} className="story-word" aria-hidden="true" style={{animationDelay:`${Math.round(180+k*step)}ms`}}>{w}{k<words.length-1?' ':''}</span>)}
    </p>
  )
}
function StoryRule(){
  return(
    <svg className="story-rule" viewBox="0 0 180 14" aria-hidden="true">
      <path d="M4 7H66M114 7H176" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" fill="none"/>
      <path d="M90 1l6 6-6 6-6-6z" fill="currentColor"/>
      <path d="M74 4l3 3-3 3-3-3zM106 4l3 3-3 3-3-3z" fill="currentColor" opacity="0.7"/>
    </svg>
  )
}
function StoryScene({kicker,title,pages,arts,color='#fbbf24',soundEnabled,onClose}){
  const[at,setAt]=useState(0)
  const last=at>=pages.length-1
  const forward=()=>{if(last)onClose();else{setAt(at+1);snd('page',soundEnabled)}}
  useEffect(()=>{snd('chapter',soundEnabled)},[]) // eslint-disable-line react-hooks/exhaustive-deps
  const pictures=Array.from(new Set(arts))
  return(
    <div className="campaign-story screen-enter" style={{'--accent':color}} data-campaign-story role="dialog" aria-label={title} onClick={forward}>
      <div className="campaign-story-art" data-story-art={arts[at]} aria-hidden="true">
        {pictures.map(name=><img key={name} src={campaignArt(name)} alt="" draggable={false} className={name===arts[at]?'on':''}/>)}
      </div>
      <div className="campaign-story-body">
        {kicker&&<p className="campaign-story-kicker" style={CINZEL}>{kicker}</p>}
        <h2 className="campaign-story-title" style={CINZEL_DEC}>{title}</h2>
        <StoryRule/>
        <div className="story-page" data-story-page>
          <i className="story-corner story-corner-tl" aria-hidden="true"/><i className="story-corner story-corner-tr" aria-hidden="true"/>
          <i className="story-corner story-corner-bl" aria-hidden="true"/><i className="story-corner story-corner-br" aria-hidden="true"/>
          <StoryText key={at} text={pages[at]}/>
          <span className="story-folio" style={CINZEL} aria-hidden="true">{ROMAN[at]||at+1} · {ROMAN[pages.length-1]||pages.length}</span>
        </div>
      </div>
      <div className="campaign-story-foot">
        <span className="campaign-story-dots" aria-hidden="true">{pages.map((_,k)=><i key={k} className={k<=at?'on':''}/>)}</span>
        <MedBtn onClick={e=>{e.stopPropagation();forward()}} color={color} icon={<Sign name="right" size={14}/>}>{last?'Continuer':'Suite'}</MedBtn>
        {!last&&<button type="button" className="campaign-story-skip" onClick={e=>{e.stopPropagation();onClose()}}>Passer</button>}
      </div>
    </div>
  )
}

// An opponent, before the match, as a strip of a comic at the bottom of the
// ladder (not a dialog box in the middle of it): the character in its panel,
// what it says in a speech balloon next to it, and above them the terms of the
// duel: how it plays, what it brings (the stage as the reputation arms it,
// adaptStage), the three stars and what a first win pays. The character is
// the cut-out of its portrait when there is one (the zoom layer of
// PARALLAX_SKINS), standing out of a panel that shows the place; otherwise the
// portrait fills the panel. Once beaten, a tap on the balloon turns to what it
// said after the win. The pieces come in one after the other (.duel-*); the
// head of a chapter gets its crown.
const DUEL_WORD_MS=30 // from one word of the balloon to the next
const stageCutout=stage=>{const layers=PARALLAX_SKINS[stage.portrait];return layers?`/images/card/${layers.fg}`:null}
// The screen in front of which a stage is fought, to go back to: the ladder
// of the campaign, or the challenges (event of the week, tower).
const stageHome=stage=>!stage?'campaign':stage.kind==='run'?'expedition':stage.kind==='weekly'||stage.kind==='tower'?'defis':'campaign'
// `more` (progress.more, given with an account only): the hard mode of the
// campaign can then be chosen here, once the five opponents of the chapter are
// beaten (extras.js). The sheet also shows the opponent of a challenge, a
// stage with a `kind`: no stars, no goals, no reputation; `rule` and
// `rewardText` are what its caller says in their place, `beaten` whether it
// was already won.
function StageSheet({stage:base,campaign,soundEnabled,onClose,onFight,more=null,beaten=false,rewardText=null,rule=null}){
  const canHard=!base.kind&&!!more&&hardOpen(campaign,base.chapter)
  const[hard,setHard]=useState(false)
  const stage=hard?hardStage(base):base
  const special=!!stage.kind
  const chapter=chapterById(stage.chapter),boss=!special&&isBoss(stage)
  const won=special?(stage.kind==='hard'?hardWon(more,stage.id):beaten):stageWon(campaign,stage.id),stars=stageStars(campaign,stage.id)
  const level=aiLevelInfo(stage.level)
  const rep=special?0:campaign.rep,played=special?stage:adaptStage(stage,rep),bonus=repBonus(rep)
  // which line the balloon holds: what it says before the duel, or after the player's win
  const[after,setAfter]=useState(false)
  // The head of a chapter is announced (the last opponent by its own voice).
  useEffect(()=>{if(boss)snd(stage.portrait==='dragon.jpg'?'dragon':'boss',soundEnabled)},[]) // eslint-disable-line react-hooks/exhaustive-deps
  const rise=delay=>({animationDelay:`${delay}s`})
  const says=t(after?stage.win:stage.intro),words=says.split(' ')
  const cutout=stageCutout(stage)
  const turn=()=>{setAfter(a=>!a);snd('page',soundEnabled)}
  return(
    <div className="duel-scene screen-enter" data-stage-sheet={stage.id} onClick={onClose}>
      <div className={`duel-stage ${boss?'duel-stage-boss':''}`} style={{'--accent':chapter.color}} role="dialog" aria-label={stage.name} onClick={e=>e.stopPropagation()}>
        <div className="duel-terms wood-btn">
          <div className="flex items-start gap-2">
            <div className="flex-1 min-w-0">
              <p className="campaign-kicker" style={CINZEL} data-sheet-kind={stage.kind||'campaign'}>{special?challengeKicker(stage):`Chapitre ${chapter.num} · ${chapter.name}`}</p>
              <div className="campaign-facts mt-1.5">
                <span style={{color:level.color}}>{level.label}</span>
                <span>{STYLE_LABEL[stage.style]}</span>
                <span data-sheet-deck={`${played.deck.cards}/${played.deck.points}`}>{played.deck.cards} régiments · {played.deck.points} pts</span>
              </div>
            </div>
            <button type="button" onClick={onClose} aria-label="Fermer" className="text-slate-200 p-1 -mr-1 -mt-1 cursor-pointer"><Sign name="cross" size={20}/></button>
          </div>
          {canHard&&(
            <div className="duel-modes" role="tablist" aria-label="Difficulté du duel" data-sheet-mode={hard?'hard':'normal'}>
              <button type="button" role="tab" aria-selected={!hard} className={`duel-mode ${hard?'':'duel-mode-on'}`} style={CINZEL} onClick={()=>setHard(false)}>Normal</button>
              <button type="button" role="tab" aria-selected={hard} className={`duel-mode ${hard?'duel-mode-on':''}`} style={CINZEL} data-sheet-hard={hardWon(more,base.id)?'won':'open'} onClick={()=>setHard(true)}>
                Difficile{hardWon(more,base.id)&&<Sign name="check" size={12}/>}
              </button>
            </div>
          )}
          <p className="text-slate-200 text-[11px]" data-sheet-powers={played.powers.length}>Ses cartes action : {powersWords(played.powers)}.</p>
          {stage.mine&&<p className="text-sky-200 text-[11px]" data-sheet-mine={stage.mine.length}>Les vôtres pour ce duel : {powersWords(stage.mine)}.</p>}
          {rep!==0&&(
            <p className={`campaign-rep-note ${rep>0?'campaign-rep-up':'campaign-rep-down'}`} data-sheet-rep={rep}>
              <Emblem name="seal" size={18}/>
              <span>{repWords(rep)} : votre adversaire vient {rep>0?'mieux':'moins bien'} armé{bonus>0?`, et une victoire rapporte ${bonus} pièces de plus`:''}.</span>
            </p>
          )}
          {special&&<p className="defi-rule" data-sheet-rule>{stage.kind==='hard'?'Pas d\'étoiles ici : il s\'agit de gagner, contre le même adversaire, qui joue un niveau plus haut.':rule}</p>}
          <div className="flex flex-col gap-1.5">
            {(special?[]:stageGoals(stage)).map((goal,i)=>(
              <div key={i} className={`campaign-goal ${stars[i]?'campaign-goal-on':''} menu-fade-up`} style={rise(0.3+i*0.07)} data-goal={i} data-goal-state={stars[i]?'had':'open'}>
                <StarEmblem on={stars[i]} size={18}/>
                <span className="flex-1">{goal}</span>
              </div>
            ))}
          </div>
          <p className="text-amber-200 text-xs text-center" data-stage-reward>
            {special
              ?(stage.kind==='hard'?(won?'Déjà battu en mode difficile.':`Première victoire : ${rewardWords(HARD_STAGE)} · les cinq du chapitre : ${rewardWords(HARD_CHAPTER)}`):rewardText)
              :won?'La récompense de la première victoire est acquise.':`Première victoire : ${campaignRewardWords(stage.reward)}`}
          </p>
        </div>
        <div className="duel-row">
          <div className="duel-figure" data-sheet-art={stageArt(stage)} data-duel-cutout={cutout?'1':'0'} aria-hidden="true">
            <span className="duel-figure-frame"><img src={cutout?campaignArt(stageArt(stage)):stagePortrait(stage)} alt="" draggable={false}/></span>
            {cutout&&<img className="duel-figure-cut" src={cutout} alt="" draggable={false}/>}
            {boss&&<BossCrown stage={stage} size={58} className="duel-crown"/>}
          </div>
          <div className="duel-talk">
            <div className={`duel-bubble ${won?'duel-bubble-turns':''}`} data-duel-bubble={after?'after':'before'} onClick={won?turn:undefined}>
              <p className="duel-name" style={CINZEL}>{stage.name}</p>
              <p className="duel-title">{after?'Après votre victoire':stage.title}</p>
              <p className="duel-says" key={after?1:0} aria-label={says} data-duel-says data-i18n-skip>
                {words.map((w,k)=><span key={k} className="story-word" aria-hidden="true" style={{animationDelay:`${420+k*DUEL_WORD_MS}ms`}}>{w}{k<words.length-1?' ':''}</span>)}
              </p>
              {won&&<span className="duel-more" style={CINZEL}>{after?'Avant le duel':'Après votre victoire'} <Sign name="right" size={12}/></span>}
            </div>
            <div className="duel-go">
              {!special&&<StarRow stars={stars} size={20}/>}
              <MedBtn onClick={()=>onFight(stage)} icon={<Emblem name="duel" size={18}/>} color={chapter.color} className="justify-center flex-1">{won?'Rejouer':'Combattre'}</MedBtn>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

// The ladder. It is climbed from the bottom of the page to the top (the
// chapters and their opponents are laid out in reverse, the last opponent at
// the very top), and it opens on the next opponent to beat. `initialStage`:
// the stage whose sheet opens at once (the "Suivant" of the game-over screen).
// A story page shows by itself the first time its chapter is reached.
// `fresh` ({beaten, opened}): a first win the ladder has not shown yet. It
// then opens on what that win did, before any sheet or story: the stars of the
// opponent beaten land, the rail fills up to the next one, whose lock falls
// and whose face comes out of the dark, and a chapter that opens is unveiled
// (CAMPAIGN_UNLOCK_MS; a tap skips it).
// The mark of a season on the ladder, under its first chapter. A closed one
// says what opens it.
function SeasonMark({season,open}){
  const before=SEASONS.find(s=>s.n===season.n-1)
  return(
    <div className={`campaign-season ${open?'':'campaign-season-locked'}`} data-season={season.n} data-season-open={open?'1':'0'}>
      <span className="campaign-season-line" aria-hidden="true"/>
      <span className="campaign-season-name" style={CINZEL}>{`Saison ${season.num} · ${season.name}`}</span>
      <span className="campaign-season-line campaign-season-line-r" aria-hidden="true"/>
      {!open&&before&&<span className="campaign-season-note">{`S'ouvre une fois la saison ${before.num} terminée`}</span>}
    </div>
  )
}
function CampaignScreen({campaign,more=null,user,coins,soundEnabled,overlay=false,initialStage,fresh,onFreshDone,onBack,onFight,onSeen,onClaim,onPlay,onDeckBuilder,onBooster,onAccount,onShop,onSocial,unreadCount}){
  const[unlock,setUnlock]=useState(()=>(fresh&&stageWon(campaign,fresh.beaten)?fresh:null))
  const[sheet,setSheet]=useState(()=>(initialStage&&stageOpen(campaign,initialStage)?initialStage:null))
  // the story page that is owed: an epilogue, or a chapter just reached
  const[story,setStory]=useState(()=>unreadStory(campaign))
  const next=nextStage(campaign)
  const focusRef=useRef(null)
  useEffect(()=>{focusRef.current?.scrollIntoView({block:'center'})},[])
  // The sounds of the campaign are decoded here rather than at boot.
  useEffect(()=>{CAMPAIGN_SFX.forEach(preloadSfxBuffer)},[])
  useEffect(()=>{
    if(fresh)onFreshDone()
    if(!unlock)return
    const give=setTimeout(()=>{snd('chime',soundEnabled);haptic('star')},CAMPAIGN_UNLOCK_AT_MS)
    const end=setTimeout(()=>setUnlock(null),CAMPAIGN_UNLOCK_MS)
    return()=>{clearTimeout(give);clearTimeout(end)}
  },[]) // eslint-disable-line react-hooks/exhaustive-deps
  const total=totalStars(campaign),due=dueRewards(campaign)
  const storyEnd=story?epilogueById(story):null,storyChapter=story&&!storyEnd?chapterById(story):null
  const sheetStage=sheet?stageById(sheet):null
  // where the page opens: the next opponent, or the one just beaten at the end
  const focusId=initialStage||next?.id||STAGES[STAGES.length-1].id
  const focusAt=STAGES.findIndex(s=>s.id===focusId)
  return(
    <div className="campaign-screen" data-campaign-screen data-campaign-unlock={unlock?(unlock.opened||'end'):undefined} onClick={unlock?()=>setUnlock(null):undefined}>
      <CoinBadge coins={coins} raised={overlay}/>
      <div className="campaign-head">
        <div className="flex items-center gap-2.5">
          <BackButton onClick={onBack} compact>Menu</BackButton>
          <h2 className="text-2xl font-black" style={{...CINZEL_DEC,background:'linear-gradient(to bottom,#ffe566,#c9a020)',WebkitBackgroundClip:'text',WebkitTextFillColor:'transparent',filter:'drop-shadow(0 1px 8px rgba(0,0,0,1))'}}>Campagne</h2>
        </div>
        <div className="campaign-total" data-campaign-total={total}>
          <StarEmblem on size={17} className="shrink-0"/>
          <span className="text-amber-100 text-sm font-bold whitespace-nowrap" style={CINZEL}>{total}/{TOTAL_STARS}</span>
          <Meter value={total} max={TOTAL_STARS}/>
        </div>
        <RepGauge rep={campaign.rep} compact/>
        {due.length>0&&(user
          ?<button type="button" className="campaign-due wood-btn" data-campaign-due={due.length} onClick={onClaim}>
              <Emblem name="seal" size={22} className="shrink-0"/><span className="flex-1 text-left">{plural(due.length,'récompense')} de campagne à récupérer</span><span className="campaign-due-go" style={CINZEL}>Récupérer</span>
            </button>
          :<button type="button" className="campaign-due wood-btn" data-campaign-due={due.length} onClick={onAccount}>
              <Emblem name="lock" size={20} className="shrink-0"/><span className="flex-1 text-left">Connectez-vous pour toucher {plural(due.length,'récompense')} de campagne</span><Sign name="right" size={14} className="shrink-0"/>
            </button>
        )}
      </div>
      <div className="campaign-scroll">
        <div className="campaign-path">
          <p className="campaign-foot">Chaque adversaire offre trois étoiles : la victoire, puis deux défis. Une étoile gagnée reste acquise. Vos adversaires s'arment selon votre réputation : elle monte avec les victoires à trois étoiles et baisse avec les défaites.</p>
          {CHAPTERS.flatMap(chapter=>{
            const stages=chapterStages(chapter.id),open=chapterOpen(campaign,chapter.id)
            const season=seasonChapters(chapter.season||1)[0]===chapter?SEASONS.find(s=>s.n===(chapter.season||1)):null
            const got=chapterStars(campaign,chapter.id),max=stages.length*STARS_PER_STAGE
            const unveiled=!!unlock&&stages[0].id===unlock.opened
            return[season&&<SeasonMark key={`season-${season.n}`} season={season} open={open}/>,(
              <section key={chapter.id} className={`campaign-chapter ${open?'':'campaign-chapter-locked'} ${unveiled?'campaign-chapter-unveil':''}`} style={{'--accent':chapter.color}} data-chapter={chapter.id} data-chapter-open={open?'1':'0'}>
                <header className="campaign-chapter-head">
                  <img className="campaign-chapter-art" src={campaignArt(chapter.art)} alt="" draggable={false} loading="lazy"/>
                  <span className="campaign-chapter-veil" aria-hidden="true"/>
                  {unveiled&&<span className="campaign-chapter-sheen" aria-hidden="true"/>}
                  <span className="campaign-chapter-num" style={CINZEL}>{chapter.num}</span>
                  <span className="flex-1 min-w-0 flex flex-col gap-1">
                    <span className="campaign-chapter-name" style={CINZEL}>{chapter.name}</span>
                    <span className="flex items-center gap-2">
                      <Meter value={got} max={max} color={chapter.color}/>
                      <span className="campaign-chapter-count"><StarEmblem on size={12}/> {got}/{max}</span>
                    </span>
                    <span className="campaign-chapter-reward">
                      {got>=max?'Toutes les étoiles du chapitre sont à vous.':`Les ${max} étoiles : ${campaignRewardWords(chapter.reward)}`}
                    </span>
                    {user&&more&&hardOpen(campaign,chapter.id)&&<span className="campaign-chapter-hard" data-chapter-hard={hardCount(more,chapter.id)}>Mode difficile : {hardCount(more,chapter.id)}/{stages.length}</span>}
                  </span>
                  {open&&<button type="button" className="campaign-story-btn" onClick={()=>setStory(chapter.id)} aria-label={`Relire l'histoire : ${chapter.name}`}><Emblem name="scroll" size={20}/></button>}
                </header>
                <ol className="campaign-ladder">
                  {stages.map(stage=>{
                    const isOpen=stageOpen(campaign,stage.id),won=stageWon(campaign,stage.id),isNext=next===stage
                    const at=STAGES.indexOf(stage),level=aiLevelInfo(stage.level),before=STAGES[at-1]
                    const opening=unlock?.opened===stage.id,beaten=unlock?.beaten===stage.id
                    return(
                      <li key={stage.id} className={`campaign-rung campaign-rung-in ${isOpen?'campaign-rung-open':''} ${opening?'campaign-rung-fresh':''} ${beaten?'campaign-rung-beaten':''}`} style={{'--i':Math.min(8,Math.abs(at-focusAt))}}>
                        <button type="button" ref={stage.id===focusId?focusRef:null} disabled={!isOpen} onClick={()=>setSheet(stage.id)}
                          data-stage={stage.id} data-stage-state={won?'won':isNext?'next':isOpen?'open':'locked'}
                          className={`campaign-stage ${isNext?'campaign-stage-next':''} ${isOpen?'':'campaign-stage-locked'}`}>
                          <StagePortrait stage={stage} dim={!isOpen} reveal={opening}/>
                          <span className="campaign-plank">
                            <span className="flex-1 min-w-0">
                              <span className="flex items-center gap-1.5">
                                <span className="campaign-stage-name truncate" style={CINZEL}>{open?stage.name:'???'}</span>
                                {isBoss(stage)&&<BossCrown stage={stage} size={30} className="campaign-stage-crown shrink-0" label="Chef du chapitre"/>}
                              </span>
                              <span className="campaign-stage-title block truncate">{isOpen?stage.title:open?`Battez d'abord ${before.name}`:'Chapitre fermé'}</span>
                            </span>
                            {isOpen
                              ?<span className="campaign-stage-side flex flex-col items-end gap-1 shrink-0">
                                  <StarRow stars={stageStars(campaign,stage.id)} size={15}/>
                                  <span className="campaign-level" style={{color:level.color}}>{level.label}</span>
                                </span>
                              :<Emblem name="lock" size={22} className="shrink-0"/>}
                            {opening&&<Emblem name="lock" size={24} className="campaign-lock-fall"/>}
                          </span>
                        </button>
                      </li>
                    )
                  })}
                </ol>
              </section>
            )]
          })}
        </div>
      </div>
      <BottomNav active="play" onPlay={onPlay} onDeckBuilder={onDeckBuilder} onBooster={onBooster} onAccount={onAccount} onShop={onShop} onSocial={onSocial} unreadCount={unreadCount} user={user}/>
      {sheetStage&&!story&&!unlock&&<StageSheet key={sheetStage.id} stage={sheetStage} campaign={campaign} more={user?more:null} soundEnabled={soundEnabled} onClose={()=>setSheet(null)} onFight={onFight}/>}
      {story&&!unlock&&<StoryScene key={story}
        kicker={storyChapter?`Chapitre ${storyChapter.num}`:'Épilogue'} title={storyChapter?storyChapter.name:storyEnd.title}
        pages={storyChapter?storyChapter.story:storyEnd.pages} arts={storyChapter?storyArt(storyChapter):storyEnd.art}
        color={storyChapter?storyChapter.color:storyEnd.color} soundEnabled={soundEnabled}
        onClose={()=>{onSeen(story);setStory(unreadStory(markSeen(campaign,story)))}}/>}
    </div>
  )
}

// The stars at stake in a campaign match, a tap away from the board. The two
// things some goals count, the player's own turns and the regiments lost, are
// shown nowhere else. `feats`: what the match has earned so far (the
// matchFeatsRef of App, filled when a turn ends). A goal that has just been
// met, or that can no longer be, is said under the chip (CAMPAIGN_TOAST_MS).
function CampaignChip({game,feats,soundEnabled}){
  const[open,setOpen]=useState(false)
  const[toast,setToast]=useState(null)
  const stage=stageById(game.campaign.id)
  // (the player's own turns; the opponent may have opened the match: ownTurns)
  const turn=Math.max(1,ownTurns(game,1)),lost=Math.max(0,game.campaign.mine-cardCount(game,1))
  const goals=stage?stage.goals:[]
  // 'bad': out of reach, 'done': settled whatever happens next, '': open
  const states=goals.map(g=>g.kind==='turns'?(turn>g.n?'bad':''):g.kind==='lost'?(lost>g.n?'bad':'')
    :g.kind==='support'?((feats?.supportKill||0)>0?'done':''):g.kind==='encircle'?((feats?.encircle||0)>0?'done':''):'')
  const seenRef=useRef(states)
  const sig=states.join('|')
  useEffect(()=>{
    const i=states.findIndex((s,k)=>s&&s!==seenRef.current[k])
    seenRef.current=states
    // (a regiment lost and taken back with "Annuler" takes its warning with it)
    if(i<0){setToast(t=>(t&&!states[t.i]?null:t));return}
    setToast({i,state:states[i],id:sig})
    if(states[i]==='done'){snd('star',soundEnabled);haptic('star')}
    const t=setTimeout(()=>setToast(null),CAMPAIGN_TOAST_MS)
    return()=>clearTimeout(t)
  },[sig]) // eslint-disable-line react-hooks/exhaustive-deps
  if(!stage)return null
  const live=goal=>goal.kind==='turns'?{text:`tour ${turn} sur ${goal.n}`,bad:turn>goal.n}
    :goal.kind==='lost'?{text:`${lost} perdu${lost>1?'s':''}, ${goal.n} au plus`,bad:lost>goal.n}:null
  const reach=1+states.filter(s=>s!=='bad').length
  return(
    <>
      <button type="button" onClick={()=>setOpen(o=>!o)} aria-expanded={open} data-campaign-chip data-chip-reach={reach}
        className="campaign-chip game-top wood-btn absolute z-10 inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs cursor-pointer select-none" style={CINZEL}>
        <StarEmblem on size={15}/><span>Tour {turn}</span>
      </button>
      {toast&&!open&&(
        <p key={toast.id} className={`campaign-toast ${toast.state==='done'?'campaign-toast-done':'campaign-toast-bad'}`} data-campaign-toast={toast.state} role="status">
          <StarEmblem on={toast.state==='done'} size={16}/>
          <span><b style={CINZEL}>{toast.state==='done'?'Défi réussi':'Défi manqué'}</b>{goalText(goals[toast.i])}</span>
        </p>
      )}
      {open&&(
        <div className="fixed inset-0 z-40 flex items-start justify-center p-4 pt-16 bg-black/60 screen-enter" onClick={()=>setOpen(false)}>
          <div className="campaign-sheet wood-btn rounded-2xl w-full max-w-xs flex flex-col gap-2" role="dialog" aria-label="Étoiles de ce duel" data-campaign-goals onClick={e=>e.stopPropagation()}>
            <div className="flex items-center gap-2.5">
              <StagePortrait stage={stage} size={40}/>
              <p className="flex-1 text-amber-100 font-black text-sm" style={CINZEL}>{stage.name}</p>
              <button type="button" onClick={()=>setOpen(false)} aria-label="Fermer" className="text-slate-300 p-1 cursor-pointer"><Sign name="cross" size={17}/></button>
            </div>
            {['Gagnez la partie',...goals.map(goalText)].map((text,i)=>{
              const now=i>0?live(goals[i-1]):null,state=i>0?states[i-1]:''
              return(
                <div key={i} className={`campaign-goal ${state==='done'?'campaign-goal-on':''}`} data-goal={i} data-goal-live={state||'open'}>
                  <StarEmblem on={state==='done'} size={17}/>
                  <span className="flex-1">{text}</span>
                  {now&&<span className={`campaign-goal-live ${now.bad?'campaign-goal-bad':''}`}>{now.text}</span>}
                  {state==='done'&&<span className="campaign-goal-new" style={CINZEL}>Fait</span>}
                </div>
              )
            })}
          </div>
        </div>
      )}
    </>
  )
}

// A campaign match opens on its two sides facing each other, over the place
// where it is fought: the opponent comes down from the top, the player up from
// the bottom, the blades cross between them (CAMPAIGN_VERSUS_MS, which the
// .versus-* keyframes are written against; a tap skips it). The board is ready
// under it.
function CampaignVersus({game,stage:given,pseudo,soundEnabled,onDone}){
  const stage=game.campaign?stageById(game.campaign.id):given
  useEffect(()=>{
    if(!stage){onDone();return}
    snd('versus',soundEnabled);haptic('shout')
    const t=setTimeout(onDone,CAMPAIGN_VERSUS_MS)
    return()=>clearTimeout(t)
  },[]) // eslint-disable-line react-hooks/exhaustive-deps
  if(!stage)return null
  const chapter=chapterById(stage.chapter),name=pseudo||'Vous'
  return(
    <div className={`versus ${isBoss(stage)?'versus-boss':''}`} style={{'--accent':chapter.color}} data-campaign-versus={stage.id} role="dialog" aria-label={`Duel contre ${stage.name}`} onClick={onDone}>
      <img className="versus-art" src={campaignArt(stageArt(stage))} alt="" draggable={false}/>
      <span className="versus-veil" aria-hidden="true"/>
      <p className="versus-kicker" style={CINZEL}>{stage.kind?challengeKicker(stage):`Chapitre ${chapter.num} · ${chapter.name}`}</p>
      <div className="versus-side versus-them">
        <span className="versus-face">
          <StagePortrait stage={stage} size={112}/>
          {isBoss(stage)&&<BossCrown stage={stage} size={66} className="versus-crown"/>}
        </span>
        <p className="versus-name" style={CINZEL}>{stage.name}</p>
        <p className="versus-title">{stage.title}</p>
      </div>
      <div className="versus-mid" aria-hidden="true">
        <span className="versus-flash"/>
        <Emblem name="duel" size={92} className="versus-blades"/>
      </div>
      <div className="versus-side versus-me">
        <span className="versus-disc wood-disc" style={CINZEL}>{name[0].toUpperCase()}</span>
        <p className="versus-name" style={CINZEL}>{name}</p>
        <p className="versus-title">{plural(game.campaign?game.campaign.mine:cardCount(game,1),'régiment')}</p>
      </div>
    </div>
  )
}

// The toss: every match opens on a coin being flipped, which says who plays
// first. Nothing is decided here: the seat was drawn with the match
// (`game.first`, see newGame), so the two sides of an online match see the
// same coin come down on the same side. One side per seat (COIN_IMAGES: face
// for the first seat, pile for the second, named under the title before the
// coin leaves), back to back; the coin turns five times, or five and a half,
// to end on the right one. COIN_TOSS_LAND_MS is
// when it comes down (the .toss-* keyframes of index.css are written against
// it) and the name appears; the whole thing lasts COIN_TOSS_MS and a tap
// skips it. The bot waits for it (onIntroDone in GameScreen).
const COIN_TOSS_MS=2900,COIN_TOSS_LAND_MS=1500
function CoinToss({first,myPlayer,isAI,pseudo,opponent,soundEnabled,onDone}){
  const[landed,setLanded]=useState(false)
  useEffect(()=>{
    haptic('pick')
    const timers=[
      setTimeout(()=>{setLanded(true);snd('turn',soundEnabled);haptic('turn')},COIN_TOSS_LAND_MS),
      setTimeout(onDone,COIN_TOSS_MS),
    ]
    return()=>timers.forEach(clearTimeout)
  },[]) // eslint-disable-line react-hooks/exhaustive-deps
  // Hotseat has no "you": the seats are named. Elsewhere the opponent goes by
  // its name when it has one (a campaign opponent, an online player).
  const mine=myPlayer==null?null:first===myPlayer
  const text=mine==null?`Le Joueur ${first} commence`:mine?'Vous commencez':`${opponent?.pseudo||(isAI?"L'IA":"L'adversaire")} commence`
  // who holds which side of the coin
  const holder=seat=>myPlayer==null?`Joueur ${seat}`:seat===myPlayer?'vous':opponent?.pseudo||(isAI?"l'IA":"l'adversaire")
  return(
    <div className="toss" data-coin-toss={first} data-toss-landed={landed?'1':'0'} role="dialog" aria-label="Tirage au sort : qui commence" onClick={onDone}>
      <p className="toss-kicker" style={CINZEL}>Pile ou face</p>
      <p className="toss-sides" data-toss-sides><b style={CINZEL}>Face</b> {holder(1)} <i aria-hidden="true">·</i> <b style={CINZEL}>Pile</b> {holder(2)}</p>
      <div className="toss-stage">
        <span className="toss-shadow" aria-hidden="true"/>
        <div className="toss-coin" style={{'--end':first===1?'1800deg':'1980deg'}}>
          <img className="toss-face" src={COIN_IMAGES[1]} alt="" draggable={false}/>
          <img className="toss-face toss-face-back" src={COIN_IMAGES[2]} alt="" draggable={false}/>
        </div>
      </div>
      <p className={`toss-result ${landed?'toss-result-on':''}`} style={{...CINZEL_DEC,color:first===1?'#93c5fd':'#fca5a5'}} data-toss-text><span className="toss-side">{COIN_SIDE[first]} !</span>{text}</p>
      <p className={`toss-hint ${landed?'toss-result-on':''}`}>{mine==null?`Le Joueur ${first===1?2:1} jouera ensuite.`:mine?'À vous le premier tour.':'Votre adversaire joue le premier tour.'}</p>
    </div>
  )
}

// The campaign part of the game-over screen: what the opponent says, the
// three stars of the stage (those this match adds land one after another),
// the reputation moving, the rewards. `result` is built by App when the match
// ends: {stageId, won, had, gained, paid, waiting, last, rep:{from,to}, bonus}.
function CampaignResult({result,soundEnabled}){
  const stage=stageById(result.stageId)
  const[landed,setLanded]=useState(0) // how many of the stars gained have landed
  useEffect(()=>{
    const timers=result.gained.map((_,k)=>setTimeout(()=>{setLanded(k+1);snd('star',soundEnabled);haptic('star')},CAMPAIGN_STAR_AT_MS+k*CAMPAIGN_STAR_STEP_MS))
    return()=>timers.forEach(clearTimeout)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  },[])
  if(!stage)return null
  // Rewards that waited for a login can all fall due on one match: the one of
  // this duel, the chapters and whatever holds a card or a portrait are shown,
  // the other first wins are one line.
  const shown=result.paid.filter(item=>item.id===`s:${stage.id}`||item.id.startsWith('c:')||item.card||item.skin)
  const rest=result.paid.filter(item=>!shown.includes(item))
  const restSum={coins:rest.reduce((n,item)=>n+(item.reward.coins||0),0),boosters:rest.reduce((n,item)=>n+(item.reward.boosters||0),0)}
  const rep=result.rep
  return(
    <div className="campaign-result menu-fade-up" style={{animationDelay:'0.5s','--accent':chapterById(stage.chapter).color}} data-campaign-result={result.won?'won':'lost'}>
      <div className="flex items-center gap-3">
        <StagePortrait stage={stage} size={54}/>
        <p className="campaign-quote flex-1">« {result.won?stage.win:stage.lose} »</p>
      </div>
      <div className="flex flex-col gap-1.5">
        {['Victoire',...stageGoals(stage).slice(1)].map((goal,i)=>{
          const k=result.gained.indexOf(i),fresh=k>=0&&k<landed
          const on=result.had[i]||fresh
          return(
            <div key={i} className={`campaign-goal ${on?'campaign-goal-on':''}`} data-goal={i} data-goal-state={result.had[i]?'had':k<0?'missed':fresh?'gained':'pending'}>
              <span className="campaign-goal-star">
                {fresh&&<i className="campaign-star-burst" aria-hidden="true"/>}
                <StarEmblem on={on} size={20} className={fresh?'campaign-star-pop':''}/>
              </span>
              <span className="flex-1">{goal}</span>
              {fresh&&<span className="campaign-goal-new" style={CINZEL}>Gagnée</span>}
            </div>
          )
        })}
      </div>
      {rep&&(
        <div className="campaign-result-rep" data-result-rep={`${rep.from}>${rep.to}`}>
          <RepGauge rep={rep.to} from={rep.from} delay={CAMPAIGN_REP_AT_MS} compact/>
          {rep.kept&&<FlaskNote id="sangfroid">Votre réputation ne baisse pas</FlaskNote>}
          {result.bonus>0&&<p className="text-amber-200 text-[11px] font-bold text-center" data-result-bonus={result.bonus}>Prime de réputation : +{result.bonus} pièces</p>}
        </div>
      )}
      {shown.map(item=>(
        <div key={item.id} className="campaign-prize" data-campaign-prize={item.id}>
          <p className="text-amber-200 text-xs font-bold flex items-center gap-1.5" style={CINZEL}>
            <Emblem name="seal" size={18} className="shrink-0"/><span>{item.id===`s:${stage.id}`?'Première victoire':item.label} : {campaignRewardWords(item.reward)}</span>
          </p>
          {item.card&&<div className="flex items-center gap-2.5 mt-1.5"><BoosterCardFace card={item.card} size="small"/><span className="text-slate-200 text-[11px]">Carte ajoutée à votre collection</span></div>}
          {item.skin&&(
            <div className="flex items-center gap-2.5 mt-1.5">
              <span className="w-14 h-14 rounded-lg overflow-hidden border-2 border-emerald-400 relative shrink-0"><CardImageLayer imageUrl={`/images/card/${item.skin.file}`} className="absolute inset-0 w-full h-full object-cover"/></span>
              <span className="text-emerald-300 text-xs font-bold" style={CINZEL}>Nouveau portrait : {item.skin.name}</span>
            </div>
          )}
        </div>
      ))}
      {rest.length>0&&<p className="campaign-prize text-amber-200 text-xs font-bold" style={CINZEL} data-campaign-prize="rest">Victoires précédentes ({rest.length}) : {campaignRewardWords(restSum)}</p>}
      {result.waiting>0&&<p className="text-sky-200 text-[11px] text-center" data-campaign-waiting>Connectez-vous pour toucher {plural(result.waiting,'récompense')} de campagne.</p>}
    </div>
  )
}

// ═══════════════════════════════════════════════════════════════
// CHALLENGES AND ACHIEVEMENTS
// ═══════════════════════════════════════════════════════════════
// What keeps a player busy besides the campaign and the quests (extras.js):
// the event of the week and the endless tower, two matches against the bot
// armed like an opponent of the campaign (a stage-shaped object with a
// `kind`, see newGame and the game-over effect of App), the hard mode of the
// campaign (chosen on the sheet of an opponent, StageSheet), and the
// achievements. All of it is kept in progress.more and needs an account, like
// the quests. ChallengesScreen is the 'defis' screen.

// What a match of the challenges is called, above the two sides and on the
// sheet of its opponent.
function challengeKicker(stage){
  if(stage.kind==='run')return `Expédition · acte ${RUN_ROMAN[stage.node.act]} · ${RUN_NODE_LABEL[stage.node.type]}`
  if(stage.kind==='weekly')return `Événement de la semaine · ${stage.event.name}`
  if(stage.kind==='tower')return `La Tour · étage ${stage.floor}`
  return `Chapitre ${chapterById(stage.chapter).num} · mode difficile`
}
// ── The problem of the day ──
// One position of PUZZLES a day, the same for everybody (puzzleIndex), to be
// solved within the single turn it gives: a match of its own kind
// (gameMode 'puzzle', `game.puzzle`), in which nobody plays after the player,
// nothing can be taken back and nothing counts for the quests or the stats.
// App judges it (puzzleVerdict) as soon as the turn says enough: the kill is
// there, the attack is spent without it, or the turn has ended. The verdict is
// recorded at once (puzzleSolve / puzzleMiss) and shown PUZZLE_VERDICT_MS
// later, once the blow has played. After PUZZLE_SHOW_AFTER misses the solution
// can be watched, one action every PUZZLE_STEP_MS.
const PUZZLE_VERDICT_MS=900,PUZZLE_STEP_MS=1300,PUZZLE_SHOW_AFTER=2
const PUZZLE_LEVELS=['Facile','Moyen','Difficile']
const puzzleOfDay=day=>PUZZLES[puzzleIndex(day,PUZZLES.length)]||null
const puzzleGoalText=p=>PUZZLE_GOALS[p.goal].label.replace('{n}',p.n||1)
// (the free portraits, by the strength of the card: a problem looks the same for everybody)
const puzzleCardImage=c=>`/images/card/${CARD_IMAGE_TIERS[c.total<=20?'weak':c.total<=28?'medium':'strong'][0]}`
// 'solved', 'missed', or null while the turn can still reach the goal. `run`
// holds what the position was when the try began: the turn, the opposing
// regiments, and those that already carried the mark of an Encerclement.
function puzzleVerdict(g,run){
  const goal=g.puzzle.goal
  if(goal==='win'){if(g.winner===1)return 'solved'}
  else if(goal==='kill'){if(cardCount(g,2)<run.foes)return 'solved'}
  else if(g.turn>run.turn)return g.board.some(row=>row.some(k=>k&&k.owner===2&&k.encircled&&!run.marks.includes(k.id)))?'solved':'missed'
  if(g.winner||g.turn>run.turn)return 'missed'
  // (a turn holds one attack: spent without the kill, the goal is out of reach)
  if(goal!=='ring'&&g.actionsLeft.attack===0)return 'missed'
  return null
}
// The verdict, laid over the board from the bottom so that the position stays
// in sight. It carries its own CoinBadge: the coins of a problem fly to it.
function PuzzleResult({run,tries,streak,coins,onRetry,onShow,onLeave}){
  const p=PUZZLES.find(x=>x.id===run.id),{state,reward}=run
  const solved=state==='solved'
  return(
    <div className="puzzle-result screen-enter" data-puzzle-result={state}>
      <CoinBadge coins={coins}/>
      <div className="campaign-sheet wood-btn rounded-2xl w-full max-w-sm flex flex-col gap-2" role="dialog" aria-label="Problème du jour">
        <div className="flex items-center gap-2.5">
          <Emblem name="puzzle" size={34} className="shrink-0"/>
          <div className="flex-1 min-w-0 text-left">
            <p className="defi-title" style={CINZEL}>{solved?'Problème résolu !':state==='shown'?'La solution':'Ce n\'était pas ça'}</p>
            <p className="defi-desc">{puzzleGoalText(p)} · {PUZZLE_LEVELS[p.level-1]}</p>
          </div>
        </div>
        {solved?(
          reward?(
            <p className="text-amber-200 text-sm font-bold" style={CINZEL} data-puzzle-reward>
              +{reward.coins} pièces{reward.first?' (du premier coup)':''}{reward.boosters?' et 1 booster':''}
              <span className="block text-slate-300 text-xs font-normal mt-0.5 normal-case" style={{fontFamily:'system-ui,sans-serif',letterSpacing:0}}>
                {plural(reward.streak,'jour')} de suite{reward.boosters?' : le booster de la série.':reward.streak%PUZZLE_STREAK?`, un booster dans ${PUZZLE_STREAK-reward.streak%PUZZLE_STREAK}.`:'.'}
              </span>
            </p>
          ):<p className="text-slate-300 text-xs" data-puzzle-note>Déjà résolu aujourd'hui : rien de plus à gagner, le prochain arrive demain.</p>
        ):state==='shown'?(
          <p className="text-slate-300 text-xs" data-puzzle-note>À vous de la rejouer : le problème reste à résoudre.</p>
        ):(
          <>
            <p className="text-slate-200 text-xs leading-relaxed" data-puzzle-hint>{PUZZLE_GOALS[p.goal].hint}</p>
            {tries>0&&<p className="text-slate-400 text-[11px]" data-puzzle-tries>{plural(tries,'essai')} manqué{tries>1?'s':''} aujourd'hui{tries<PUZZLE_SHOW_AFTER?`. La solution se montre après ${PUZZLE_SHOW_AFTER}.`:'.'}</p>}
          </>
        )}
        <div className="flex items-center gap-2 mt-1 flex-wrap">
          <MedBtn onClick={onLeave} color="#a89484" className="flex-1 justify-center puzzle-leave">Défis</MedBtn>
          {!solved&&state!=='shown'&&tries>=PUZZLE_SHOW_AFTER&&<MedBtn onClick={onShow} color="#7dd3fc" className="flex-1 justify-center puzzle-show">Voir la solution</MedBtn>}
          <MedBtn onClick={onRetry} color={solved?'#a89484':'#7cb87c'} className="flex-1 justify-center puzzle-retry">{solved?'Rejouer':'Réessayer'}</MedBtn>
        </div>
        {solved&&streak>1&&!reward&&<p className="text-slate-400 text-[11px]">{plural(streak,'jour')} de suite.</p>}
      </div>
    </div>
  )
}
// What was known before the counters of the achievements existed: the wins of
// the stats, the opponents of the campaign already beaten.
const achSeed=(stats,campaign)=>({won:stats?.wins||0,campaignWon:STAGES.filter(s=>stageWon(campaign,s.id)).length})
// How many things of the challenges wait for the player (the dot of the menu).
function challengesWaiting(more,stats,campaign,puzzleOpen){
  return achDueCount(more,achSeed(stats,campaign))+(weeklyWon(more,weekNumber())?0:1)+(puzzleOpen?1:0)
}

function DefiCard({name,state,emblem,color,title,tag,desc,children}){
  return(
    <div className="defi-card menu-fade-up" style={{'--accent':color}} data-defi={name} data-defi-state={state}>
      <div className="flex items-start gap-3">
        <span className="defi-icon wood-disc shrink-0"><Emblem name={emblem} size={30}/></span>
        <div className="flex-1 min-w-0">
          <p className="flex items-center gap-2 flex-wrap">
            <span className="defi-title" style={CINZEL}>{title}</span>
            {tag&&<span className="defi-tag" style={CINZEL}>{tag}</span>}
          </p>
          <p className="defi-desc">{desc}</p>
        </div>
      </div>
      {children}
    </div>
  )
}
// Who waits in a challenge: the face, the level, the deck.
function DefiFoe({stage}){
  const level=aiLevelInfo(stage.level)
  return(
    <div className="defi-foe" data-defi-foe={stage.id}>
      <StagePortrait stage={stage} size={46}/>
      <div className="flex-1 min-w-0">
        <p className="text-amber-100 text-[13px] font-bold truncate" style={CINZEL}>{stage.name}</p>
        <p className="text-slate-300 text-[11px] truncate"><span style={{color:level.color}}>{level.label}</span> · {stage.deck.cards} régiments, {stage.deck.points} pts</p>
      </div>
    </div>
  )
}
function AchRow({ach,more,seed,onClaim}){
  const st=achState(more,ach,seed)
  const shown=Math.min(st.value,st.goal),next=ACH_REWARDS[Math.min(2,st.paid)]
  return(
    <div className={`quest-row ach-row ${st.due?'quest-row-done':''}`} data-ach={ach.id} data-ach-paid={st.paid} data-ach-due={st.due?'1':'0'}>
      <Emblem name={`medal${Math.max(0,st.paid-1)}`} size={38} className={`shrink-0 ${st.paid>0?'':'emblem-dim'}`} label={st.paid>0?`Palier ${ACH_TIERS[st.paid-1]} atteint`:'Aucun palier atteint'}/>
      <div className="flex-1 min-w-0">
        <p className="text-slate-100 text-[13px] font-bold leading-tight">{ach.name} <span className="ach-tier">{st.done?'complet':ACH_TIERS[st.paid]}</span></p>
        <p className="text-slate-300 text-[11px] leading-tight mt-0.5">{ach.text.replace('{n}',st.goal)}</p>
        <div className="flex items-center gap-2 mt-1.5">
          <Meter value={shown} max={st.goal} color={st.due||st.done?'#34d399':'#fbbf24'}/>
          <span className="text-slate-300 text-[11px] tabular-nums shrink-0">{shown}/{st.goal}</span>
        </div>
      </div>
      {st.done
        ?<span className="text-emerald-400 text-xs font-bold flex items-center gap-1 shrink-0"><Sign name="check" size={13}/> Or</span>
        :st.due
          ?<button type="button" className="quest-claim wood-btn" style={CINZEL} data-ach-claim={ach.id} onClick={e=>onClaim(ach.id,centerPoint(e.currentTarget))}><Emblem name="coin" size={16}/> +{next.coins}{next.boosters?' et booster':''}</button>
          :<span className="text-amber-300 text-xs font-bold flex items-center gap-1 shrink-0"><Emblem name="coin" size={14}/> {next.coins}</span>}
    </div>
  )
}

// The tab the screen was left on, for the next visit.
const challengeMemo={tab:'defis'}
function ChallengesScreen({user,progress,campaign,stats,coins,soundEnabled,overlay=false,puzzle,onBack,onPuzzle,onFight,onClaimAch,onCampaign,onAccount,onPlay,onDeckBuilder,onBooster,onShop,onSocial,unreadCount}){
  const[tab,setTab]=useState(challengeMemo.tab)
  const[sheet,setSheet]=useState(null) // the opponent whose sheet is open: 'weekly' | 'tower'
  const pick=id=>{challengeMemo.tab=id;setTab(id)}
  const more=progress.more
  const day=dayNumber(),week=weekNumber()
  const event=weeklyEvent(week),wStage=weeklyStage(event),wWon=weeklyWon(more,week)
  const daysLeft=7-((day+3)%7)
  const tOpen=towerOpen(campaign),floor=more.tower.floor,best=more.tower.best,tStage=towerStage(floor)
  const landing=towerLanding(floor)
  const seed=achSeed(stats,campaign)
  const due=achDueCount(more,seed)
  const sheetStage=sheet==='weekly'?wStage:sheet==='tower'?tStage:null
  const tabs=[
    {id:'defis',label:'Défis',icon:<Emblem name="banner" size={20}/>,count:`${(puzzle?.solved?1:0)+(wWon?1:0)}/${puzzle?2:1}`,dot:!wWon||(!!puzzle&&!puzzle.solved)},
    {id:'succes',label:'Succès',icon:<Emblem name="medal2" size={20}/>,count:`${achPaidCount(more)}/${ACHIEVEMENTS.length*3}`,dot:due>0},
  ]
  return(
    <div className="min-h-screen relative" data-challenges-screen>
      <div className="bg-charta fixed inset-0 -z-10"/>
      <div className="min-h-screen pt-[calc(3.5rem+var(--safe-top))] pb-28 px-4 flex flex-col items-center overflow-y-auto">
        <BackButton onClick={onBack} compact className="absolute top-[calc(0.75rem+var(--safe-top))] left-3 z-20">Menu</BackButton>
        <CoinBadge coins={coins} raised={overlay}/>
        <div className="max-w-lg w-full">
          <h2 className="text-3xl font-black mb-1" style={{...CINZEL_DEC,background:'linear-gradient(to bottom,#ffe566,#c9a020)',WebkitBackgroundClip:'text',WebkitTextFillColor:'transparent',filter:'drop-shadow(0 1px 10px rgba(0,0,0,1))'}}>Défis</h2>
          <p className="text-xs mb-4 text-slate-300 drop-shadow-[0_1px_3px_rgba(0,0,0,0.9)]">
            Un problème par jour, un événement par semaine, une tour sans sommet, et les succès de toute une carrière.
          </p>
          {!user?(
            <button type="button" className="campaign-due wood-btn w-full" data-challenges-guest onClick={onAccount}>
              <Emblem name="lock" size={20} className="shrink-0"/><span className="flex-1 text-left">Connectez-vous pour relever les défis : leurs récompenses et vos succès sont gardés avec votre compte.</span><Sign name="right" size={14} className="shrink-0"/>
            </button>
          ):(
            <>
              <div className="shop-tabs" role="tablist" aria-label="Défis et succès" data-challenge-tabs={tab}>
                {tabs.map(t=>(
                  <button key={t.id} type="button" role="tab" aria-selected={tab===t.id} data-challenge-tab={t.id}
                    className={`shop-tab wood-btn ${tab===t.id?'shop-tab-on':''}`} style={CINZEL} onClick={()=>pick(t.id)}>
                    {t.icon}<span>{t.label}</span><span className="shop-tab-count">{t.count}</span>
                    {t.dot&&<i className="shop-dot" aria-hidden="true"/>}
                  </button>
                ))}
              </div>
              {tab==='defis'&&(
                <section className="flex flex-col gap-3" role="tabpanel" data-challenge-panel="defis">
                  {puzzle&&(
                    <DefiCard name="puzzle" state={puzzle.solved?'done':'open'} emblem="puzzle" color="#7dd3fc" title="Problème du jour"
                      tag={puzzle.streak>0?`${plural(puzzle.streak,'jour')} de suite`:null} desc={`${puzzle.goal} · ${PUZZLE_LEVELS[puzzle.level-1]}`}>
                      <p className="defi-note" data-defi-note>
                        {puzzle.solved
                          ?'Résolu aujourd\'hui. Le prochain arrive demain.'
                          :`${puzzle.tries>0?`${plural(puzzle.tries,'essai')} manqué${puzzle.tries>1?'s':''}. `:''}À résoudre : ${puzzle.tries>0?PUZZLE_REWARD:PUZZLE_REWARD+PUZZLE_FIRST_TRY} pièces${puzzle.tries>0?'':' du premier coup'}, et un booster tous les ${PUZZLE_STREAK} jours de suite.`}
                      </p>
                      <MedBtn onClick={onPuzzle} icon={<Emblem name="puzzle" size={18}/>} color="#7dd3fc" className="justify-center w-full">{puzzle.solved?'Le rejouer':'Résoudre'}</MedBtn>
                    </DefiCard>
                  )}
                  <DefiCard name="weekly" state={wWon?'done':'open'} emblem="banner" color="#fca5a5" title={event.name}
                    tag={daysLeft>1?`encore ${daysLeft} jours`:'dernier jour'} desc={event.rule}>
                    <DefiFoe stage={wStage}/>
                    <p className="defi-note" data-defi-note>
                      {wWon?'Remporté cette semaine. Vous pouvez le rejouer pour le plaisir.':`La première victoire de la semaine : ${rewardWords(WEEKLY_REWARD)}.`}
                    </p>
                    <MedBtn onClick={()=>setSheet('weekly')} icon={<Emblem name="duel" size={18}/>} color="#fca5a5" className="justify-center w-full">Affronter {wStage.name}</MedBtn>
                  </DefiCard>
                  <DefiCard name="tower" state={tOpen?'open':'locked'} emblem="tower" color="#c4b5fd" title="La Tour"
                    tag={tOpen?`étage ${floor}`:null}
                    desc={tOpen?'Un gardien par étage, chacun mieux armé que le précédent. Personne n\'en connaît le sommet.':'Elle s\'ouvre à ceux qui ont retrouvé la Charte : terminez la campagne.'}>
                    {tOpen?(
                      <>
                        <DefiFoe stage={tStage}/>
                        <p className="defi-note" data-defi-note>
                          {best>0?`Votre record : étage ${best}. `:''}
                          {floor>best?`Cet étage rapporte ${rewardWords(towerReward(floor))}. `:`Étage déjà franchi : les récompenses reprennent à l'étage ${best+1}. `}
                          {landing<floor?`Une défaite vous ramène au palier, étage ${landing}.`:'Vous êtes sur un palier : une défaite ne vous fait pas redescendre.'}
                        </p>
                        <MedBtn onClick={()=>setSheet('tower')} icon={<Emblem name="duel" size={18}/>} color="#c4b5fd" className="justify-center w-full">Monter à l'étage {floor}</MedBtn>
                      </>
                    ):(
                      <MedBtn onClick={onCampaign} icon={<Emblem name="scroll" size={18}/>} color="#fbbf24" className="justify-center w-full">Vers la campagne</MedBtn>
                    )}
                  </DefiCard>
                  <p className="defi-foot">Le mode difficile de la campagne se choisit sur la fiche d'un adversaire, une fois les cinq de son chapitre battus.</p>
                </section>
              )}
              {tab==='succes'&&(
                <section className="flex flex-col gap-2" role="tabpanel" data-challenge-panel="succes">
                  <p className="defi-foot">Trois paliers par succès : Bronze, Argent, Or. Chacun se récupère une fois ({ACH_REWARDS.map(r=>rewardWords(r)).join(', ')}).</p>
                  {ACHIEVEMENTS.slice().sort((a,b)=>(achState(more,b,seed).due?1:0)-(achState(more,a,seed).due?1:0)).map(a=><AchRow key={a.id} ach={a} more={more} seed={seed} onClaim={onClaimAch}/>)}
                </section>
              )}
            </>
          )}
        </div>
      </div>
      <BottomNav active="play" onPlay={onPlay} onDeckBuilder={onDeckBuilder} onBooster={onBooster} onAccount={onAccount} onShop={onShop} onSocial={onSocial} unreadCount={unreadCount} user={user}/>
      {sheetStage&&<StageSheet key={sheetStage.id} stage={sheetStage} campaign={campaign} more={more} soundEnabled={soundEnabled} onClose={()=>setSheet(null)} onFight={onFight}
        beaten={sheet==='weekly'?wWon:false}
        rewardText={sheet==='weekly'
          ?(wWon?'Déjà remporté cette semaine.':`Première victoire de la semaine : ${rewardWords(WEEKLY_REWARD)}`)
          :(floor>best?`Étage franchi : ${rewardWords(towerReward(floor))}`:'Étage déjà franchi : rien à gagner ici.')}
        rule={sheet==='weekly'?event.rule:landing<floor?`Une défaite vous ramène au palier, étage ${landing}.`:'Vous êtes sur un palier : une défaite ne vous fait pas redescendre.'}/>}
    </div>
  )
}

// What a match of the challenges did, on the game-over screen.
function ChallengeResult({result}){
  const{kind,won,reward}=result
  if(kind==='run')return <RunFightResult result={result}/>
  const title=kind==='weekly'?'Événement de la semaine':kind==='tower'?`La Tour · étage ${result.floor}`:'Mode difficile'
  const line=kind==='weekly'
    ?(won?(reward?'Remporté ! La récompense de la semaine est à vous.':'Remporté une fois de plus.'):'Vous pouvez le retenter autant de fois que vous voulez cette semaine.')
    :kind==='tower'
      ?(won?(reward?`Étage ${result.floor} franchi.`:`Étage ${result.floor} franchi une nouvelle fois.`)
        :result.next<result.floor?`Défaite : vous reprenez au palier, étage ${result.next}.`:`Défaite : vous restez à l'étage ${result.next}.`)
      :(won?(result.chapter?'Les cinq adversaires du chapitre sont battus en mode difficile !':reward?'Battu en mode difficile.':'Battu une fois de plus.'):'Il vous a tenu tête. Retentez votre chance.')
  return(
    <div className="defi-result menu-fade-up" style={{animationDelay:'0.5s'}} data-challenge-result={kind} data-challenge-won={won?'1':'0'}>
      <Emblem name={kind==='weekly'?'banner':kind==='tower'?'tower':'duel'} size={36} className="shrink-0"/>
      <div className="flex-1 min-w-0 text-left">
        <p className="defi-title" style={CINZEL}>{title}</p>
        <p className="defi-desc">{line}</p>
        {reward&&<p className="text-amber-200 text-xs font-bold mt-0.5" style={CINZEL} data-challenge-reward>{rewardWords(reward)}</p>}
      </div>
    </div>
  )
}

// ═══════════════════════════════════════════════════════════════════════════════
//  THE EXPEDITION
// ═══════════════════════════════════════════════════════════════════════════════
// A game beside the game (expedition.js): a road of three acts walked with a
// troop of its own, made again from one fight to the next. Screen
// 'expedition', ExpeditionScreen. A fight is an ordinary match against the
// Solo bot, started from a stage of kind 'run' (runFight) whose `hand` is the
// troop as cards of the board; the game-over effect of App hands the result
// back (settleRunFight) and the game-over screen shows it (RunFightResult).
// The run itself is progress.more.run, changed by the pure functions of
// expedition.js through App's handleRunStep.
const RUN_ROMAN=['I','II','III']
const RUN_NODE_LABEL={combat:'Combat',elite:'Élite',boss:'Chef',camp:'Camp',event:'Rencontre',shop:'Marchand'}
const RUN_NODE_ICON={camp:'camp',event:'run-event',shop:'run-shop'}
const RUN_NODE_NAME={camp:'Repos ou forge',event:'Qui sait ?',shop:'Régiments, cartes, trophée'}
const RUN_RULE={
  combat:'Une victoire offre des écus et un régiment à choisir. Une défaite coûte un point de moral, et la route continue sans butin.',
  elite:'Un adversaire d\'élite : une victoire offre plus d\'écus, un régiment et un trophée à choisir. Une défaite coûte un point de moral.',
  boss:'Le chef de l\'acte barre la route : il faut le battre pour passer. Une victoire soigne toute la troupe, lui donne une place de plus, un régiment, une carte action et un trophée.',
}
const runFaces=v=>Object.fromEntries(RUN_FACES.map((k,i)=>[k,v[i]]))
// A regiment of a run as a card of the board (Player 1's). `run` is its id in
// the run: what is left of it after the fight is found by it (runLeft).
const runCard=c=>({id:`1-run-${c.id}`,owner:1,total:c.total,values:runFaces(c.v),baseValues:runFaces(c.b),imageUrl:c.img||null,run:c.id})
// What expedition.js asks of the game to make a regiment: its eight faces,
// and a portrait among those of its people, of the tier of its points.
const RUN_GEN={
  values:genValues,
  face:(family,total)=>{
    const all=SKIN_CATALOG.filter(s=>s.id.startsWith(family)),tier=all.filter(s=>s.tier===imageTier(total))
    const list=tier.length?tier:all
    return `/images/card/${list[rnd(0,list.length-1)].file}`
  },
}
// The opponent of a node with the troop that meets it, as startGame takes it.
// (the troop as the fight meets it: what the trophies lend it for that time)
const runFight=(run,choice)=>{const stage=runStage(run,choice);return stage&&{...stage,hand:runFightCards(run).map(runCard)}}
const runArmed=run=>({...run,cards:runFightCards(run)})
// What a fight leaves of the troop: the regiments still on the board or in
// hand, with their faces (a regiment that is not there was destroyed).
function runLeft(game){
  const left={}
  for(const c of [...game.board.flat(),...game.players[1].hand]){
    if(c&&c.owner===1&&c.run)left[c.run]={v:RUN_FACES.map(k=>c.values[k]),b:RUN_FACES.map(k=>(c.baseValues||c.values)[k])}
  }
  return left
}
const runCardPts=c=>c.v.reduce((a,b)=>a+b,0)
function RunMorale({morale,max=RUN_MORALE}){
  return(
    <span className="run-morale" data-run-morale={morale} data-run-morale-max={max}>
      {Array.from({length:max},(_,i)=><Emblem key={i} name={i<morale?'morale':'morale-lost'} size={24} className={i<morale?'':'run-morale-off'}/>)}
    </span>
  )
}
// The gold of the road (not the coins of the game: it is spent on the road and lost with it).
function RunGold({n,size=18,className=''}){
  return <span className={`run-gold ${className}`} data-run-gold={n}><Emblem name="ecu" size={size}/><span>{n}</span></span>
}
function RunPrice({cost,gold}){
  return <span className={`run-price ${cost>gold?'run-price-short':''}`} data-run-price={cost}><Emblem name="ecu" size={16}/><span>{cost}</span></span>
}
// A trophy offered (the spoils of an elite or a chief, the stall of the merchant).
function RelicRow({id,on=false,onClick,tag=null,disabled=false}){
  const r=relicById(id)
  return(
    <button type="button" className={`run-relic-row wood-btn ${on?'run-relic-row-on':''}`} disabled={disabled} data-run-relic-offer={id} onClick={onClick}>
      <span className="run-relic-disc wood-disc"><Emblem name={`relic-${id}`} size={40}/></span>
      <span className="flex-1 min-w-0 text-left">
        <span className="run-camp-name" style={CINZEL}>{r.name}</span>
        <span className="run-camp-text">{r.text}</span>
      </span>
      {tag}
    </button>
  )
}
// The trophies of the run: a tap on one says what it does.
function RunRelics({run}){
  const[open,setOpen]=useState(null)
  const r=open&&run.relics.includes(open)?relicById(open):null
  return(
    <div className="flex flex-col gap-2" data-run-relics={run.relics.join(',')}>
      {run.relics.length?(
        <div className="run-relics">
          {run.relics.map(id=>(
            <button type="button" key={id} className={`run-relic wood-disc ${open===id?'run-relic-on':''}`} data-run-relic={id} aria-label={relicById(id).name} onClick={()=>setOpen(open===id?null:id)}>
              <Emblem name={`relic-${id}`} size={36}/>
            </button>
          ))}
        </div>
      ):<p className="run-panel-sub mt-0">Aucun pour l'instant : les élites et les chefs en gardent, le marchand en vend.</p>}
      {r&&<p className="run-relic-note" data-run-relic-note={r.id}><b style={CINZEL}>{r.name}</b><span>{r.text}</span></p>}
    </div>
  )
}
// The troop: its regiments as the board will show them (a worn face in red),
// then the places still free. `marked`: the one chosen; `dim`: those that
// cannot be.
function RunTroop({run,onPick,marked=null,dim=null}){
  return(
    <div className="run-troop" data-run-troop={run.cards.length}>
      {run.cards.map(c=>{
        const off=!!dim&&dim(c),worn=cardWorn(c)
        return(
          <button type="button" key={c.id} className={`run-card ${marked===c.id?'run-card-on':''} ${off?'run-card-off':''}`} data-run-card={c.id} data-run-worn={worn?'1':'0'} disabled={off} onClick={()=>onPick(c)}>
            <CardFace card={runCard(c)} small/>
            <span className="run-card-pts">{worn?`${runCardPts(c)}/${c.total} pts`:`${c.total} pts`}</span>
          </button>
        )
      })}
      {Array.from({length:Math.max(0,run.slots-run.cards.length)},(_,i)=>(
        <span key={`free-${i}`} className="run-card run-card-free" data-run-free><span className="run-card-hole"/><span className="run-card-pts">Place libre</span></span>
      ))}
    </div>
  )
}
function RunNode({node,state,onClick}){
  const foe=node.foe?stageById(node.foe):null,tw=node.twist?twistById(node.twist):null
  return(
    <button type="button" className="run-node wood-btn" data-run-node={node.type} data-run-foe={node.foe||''} data-run-twist={node.twist||''} disabled={!onClick} onClick={onClick}>
      <span className="run-node-face">
        {foe?<StagePortrait stage={foe} size={44} dim={state==='past'}/>:<span className="run-node-disc wood-disc"><Emblem name={RUN_NODE_ICON[node.type]} size={34}/></span>}
        {node.type==='elite'&&<Emblem name="elite" size={28} className="run-node-badge"/>}
        {node.type==='boss'&&<BossCrown stage={foe} size={30} className="run-node-crown"/>}
      </span>
      <span className="run-node-text">
        <span className="run-node-kind" style={CINZEL}>{RUN_NODE_LABEL[node.type]}</span>
        <span className="run-node-name">{foe?foe.name:RUN_NODE_NAME[node.type]}</span>
        {tw&&<span className="run-node-twist">{tw.name}</span>}
      </span>
    </button>
  )
}
// The road of the act, climbed from the bottom: the rows passed, the one to
// choose in, those to come (all in sight, so that a road can be planned), and
// the chief at the top.
function RunRoad({run,onNode}){
  const map=runMap(run)
  const rows=[...map.rows,[map.boss]]
  return(
    <div className="run-road" data-run-road={`${run.act}:${run.row}`}>
      {rows.map((nodes,i)=>{
        const state=i<run.row?'past':i===run.row?'now':'ahead'
        return(
          <div key={i} className={`run-row run-row-${state} menu-fade-up`} style={{animationDelay:`${0.05+i*0.05}s`}} data-run-row={i} data-run-row-state={state}>
            {nodes.map((n,k)=><RunNode key={k} node={n} state={state} onClick={state==='now'?()=>onNode(k):undefined}/>)}
          </div>
        )
      })}
    </div>
  )
}
// What a win left to choose: a regiment among three (in a free place, or in
// the place of another), then an action card after an elite or a chief.
function RunLoot({run,soundEnabled,onStep,onZoom}){
  const p=run.pending
  const[offer,setOffer]=useState(null) // the regiment chosen among the three
  const[out,setOut]=useState(null)     // the one that leaves, when the troop is full
  const[kind,setKind]=useState(null)   // the action card chosen
  const[at,setAt]=useState(null)       // the place it takes, when the hand is full
  useEffect(()=>{snd('fanfare',soundEnabled)},[]) // eslint-disable-line react-hooks/exhaustive-deps
  const full=run.cards.length>=run.slots,handFull=run.powers.length>=RUN_POWERS
  const[relic,setRelic]=useState(null) // the trophy chosen
  const kicker=p.node==='boss'?'Butin du chef':p.node==='elite'?'Butin d\'élite':p.node==='event'?'Rencontre':'Butin'
  if(p.step==='relic')return(
    <div className="run-stage screen-enter" data-run-loot="relic" data-run-loot-node={p.node}>
      <div className="run-stage-box">
        <p className="campaign-kicker" style={CINZEL}>{kicker}</p>
        <h3 className="run-stage-title" style={CINZEL_DEC}>Un trophée</h3>
        <p className="run-stage-note">Il pèse sur toute la suite de la route : choisissez-en un.</p>
        <div className="run-power-list">
          {p.relics.map(id=><RelicRow key={id} id={id} on={relic===id} onClick={()=>setRelic(id)}/>)}
        </div>
        <div className="run-stage-actions">
          <MedBtn disabled={!relic} color="#34d399" icon={<Sign name="check" size={16}/>} data-run-take onClick={()=>{snd('run-relic',soundEnabled);haptic('power');onStep(r=>runTakeRelic(r,relic))}}>Prendre</MedBtn>
          <button type="button" className="run-link" data-run-skip onClick={()=>onStep(r=>runTakeRelic(r,null))}>Ne rien prendre</button>
        </div>
      </div>
    </div>
  )
  if(p.step==='card')return(
    <div className="run-stage screen-enter" data-run-loot="card" data-run-loot-node={p.node}>
      <div className="run-stage-box">
        <p className="campaign-kicker" style={CINZEL}>{kicker}</p>
        <h3 className="run-stage-title" style={CINZEL_DEC}>Un régiment rejoint la troupe</h3>
        {p.gold>0&&<p className="run-loot-gold" data-run-loot-gold={p.gold}><Emblem name="ecu" size={22}/><span>{`+${p.gold} écus`}</span></p>}
        {p.slot&&<p className="run-stage-note" data-run-slot={run.slots}>{`Une place de plus : votre troupe en compte ${run.slots}.`}</p>}
        <div className="run-offers" data-run-offers={p.cards.length}>
          {p.cards.map((c,i)=>(
            <button type="button" key={c.id} className={`run-card run-offer ${offer===i?'run-card-on':''}`} data-run-offer={i} data-run-offer-pts={c.total} onClick={()=>{setOffer(i);setOut(null)}}>
              <CardFace card={runCard(c)} small/>
              <span className="run-card-pts">{`${c.total} pts`}</span>
            </button>
          ))}
        </div>
        {offer!=null&&<button type="button" className="run-link" onClick={()=>onZoom(runCard(p.cards[offer]))}>Voir la carte en grand</button>}
        {offer!=null&&full&&(
          <>
            <p className="run-stage-note">Votre troupe est complète : quel régiment lui laisse sa place ?</p>
            <RunTroop run={run} marked={out} onPick={c=>setOut(c.id)}/>
          </>
        )}
        <div className="run-stage-actions">
          <MedBtn disabled={offer==null||(full&&!out)} color="#34d399" icon={<Sign name="check" size={16}/>} data-run-take onClick={()=>onStep(r=>runTakeCard(r,offer,full?out:null))}>{full?'Remplacer':'Prendre'}</MedBtn>
          <button type="button" className="run-link" data-run-skip onClick={()=>onStep(r=>runTakeCard(r,null))}>Ne rien prendre</button>
        </div>
      </div>
    </div>
  )
  return(
    <div className="run-stage screen-enter" data-run-loot="power" data-run-loot-node={p.node}>
      <div className="run-stage-box">
        <p className="campaign-kicker" style={CINZEL}>{kicker}</p>
        <h3 className="run-stage-title" style={CINZEL_DEC}>Une carte action</h3>
        <div className="run-power-list">
          {p.powers.map(k=>{
            const info=POWER_INFO[k]
            const ok=handFull?run.powers.some((_,i)=>powerAllowed(run.powers,k,i)):powerAllowed(run.powers,k)
            return(
              <button type="button" key={k} className={`power-choice ${kind===k?'power-choice-on':''} ${ok?'':'power-choice-off'}`} disabled={!ok} data-run-power={k} data-run-power-ok={ok?'1':'0'} onClick={()=>{setKind(k);setAt(null)}}>
                <span className={`power-choice-icon border ${info.border} bg-gradient-to-br ${info.bg}`} aria-hidden="true">{info.icon}</span>
                <span className="flex-1 min-w-0 text-left">
                  <span className="block text-amber-200 text-xs font-bold" style={CINZEL}>{info.name}</span>
                  <span className="block text-slate-300 text-[11px] leading-snug">{info.desc}</span>
                </span>
                <span className="power-choice-tag">{ok?'Choisir':`${POWER_MAX[k]} au plus`}</span>
              </button>
            )
          })}
        </div>
        {kind&&handFull&&(
          <>
            <p className="run-stage-note">Votre main est complète : quelle carte lui laisse sa place ?</p>
            <div className="run-powers">
              {run.powers.map((k,i)=>{
                const ok=powerAllowed(run.powers,kind,i)
                return(
                  <button type="button" key={i} className={`run-power ${at===i?'run-power-on':''}`} disabled={!ok} data-run-hand={i} onClick={()=>setAt(i)}>
                    <PowerCardDisplay type={k} compact/>
                  </button>
                )
              })}
            </div>
          </>
        )}
        <div className="run-stage-actions">
          <MedBtn disabled={!kind||(handFull&&at==null)} color="#34d399" icon={<Sign name="check" size={16}/>} data-run-take onClick={()=>onStep(r=>runTakePower(r,kind,handFull?at:null))}>{handFull?'Remplacer':'Prendre'}</MedBtn>
          <button type="button" className="run-link" data-run-skip onClick={()=>onStep(r=>runTakePower(r,null))}>Ne rien prendre</button>
        </div>
      </div>
    </div>
  )
}
// What an encounter of the road shows when it ends (transform and opacity
// only; the .run-fx-* / .run-delta / .run-toss keyframes of index.css): a burst
// of painted glints for a good ending, smoke for a bad one, and what the purse
// and the morale gained or lost.
const RUN_GLINTS=[[-62,-30,0],[56,-40,0.06],[-28,-58,0.12],[70,-6,0.1],[-74,8,0.16],[22,-66,0.04]]
const RUN_TOSS=[[-26,0],[18,0.07],[-8,0.14],[34,0.2]]
const RUN_EMBERS=[[-6,-22,0],[10,18,0.7],[-14,6,1.3],[4,-10,1.9],[16,-4,0.4]]
function RunBurst({tone}){
  if(tone==='bad')return <span className="run-fx run-fx-bad" aria-hidden="true"><i className="fxs fxs-smoke"/><i className="fxs fxs-smoke"/></span>
  return(
    <span className="run-fx run-fx-good" aria-hidden="true">
      <i className="run-fx-ray fxs fxs-ray"/>
      {RUN_GLINTS.map(([x,y,d],i)=><i key={i} className="run-fx-glint fxs fxs-glint" style={{'--x':`${x}px`,'--y':`${y}px`,animationDelay:`${d}s`}}/>)}
    </span>
  )
}
function RunDelta({gold=0,morale=0}){
  if(!gold&&!morale)return null
  return(
    <div className="run-deltas" data-run-delta-gold={gold} data-run-delta-morale={morale}>
      {gold!==0&&(
        <p className={`run-delta ${gold>0?'run-delta-up':'run-delta-down'}`}>
          <Emblem name="ecu" size={20}/><span>{gold>0?`+${gold} écus`:`-${-gold} écus`}</span>
          {gold>0&&RUN_TOSS.map(([x,d],i)=><i key={i} className="run-toss" aria-hidden="true" style={{'--x':`${x}px`,animationDelay:`${0.3+d}s`}}><Emblem name="ecu" size={15}/></i>)}
        </p>
      )}
      {morale!==0&&(
        <p className={`run-delta ${morale>0?'run-delta-up':'run-delta-down'}`}>
          <Emblem name={morale>0?'morale':'morale-lost'} size={22}/><span>{morale>0?`+${morale} moral`:`-${-morale} moral`}</span>
        </p>
      )}
    </div>
  )
}
// The stall of the merchant: anything on it may be bought once, for gold of
// the road, until the stall is left. One thing is looked at at a time (`sel`),
// with what it still needs (the regiment that leaves, the card it replaces,
// the regiment that goes to the forge).
function RunShop({run,soundEnabled,onStep,onZoom}){
  const p=run.pending
  const[sel,setSel]=useState(null)
  const[out,setOut]=useState(null),[at,setAt]=useState(null),[pick,setPick]=useState(null)
  const choose=next=>{setSel(next);setOut(null);setAt(null);setPick(null)}
  const full=run.cards.length>=run.slots,handFull=run.powers.length>=RUN_POWERS,worn=runWorn(run)
  const isSel=(t,i)=>!!sel&&sel.t===t&&(i==null||sel.i===i)
  const kind=sel&&sel.t==='power'?p.powers[sel.i]:null
  const what=!sel?null:sel.t==='card'?{...sel,replaceId:full?out:null}:sel.t==='power'?{...sel,replaceAt:handFull?at:null}:sel.t==='forge'?{...sel,cardId:pick}:sel
  const cost=what?shopCost(run,what):null
  const powerOk=k=>handFull?run.powers.some((_,i)=>powerAllowed(run.powers,k,i)):powerAllowed(run.powers,k)
  const ready=!!what&&cost!=null&&cost<=run.gold
    &&(sel.t!=='card'||!full||!!out)
    &&(sel.t!=='power'||(handFull?at!=null&&powerAllowed(run.powers,kind,at):powerAllowed(run.powers,kind)))
    &&(sel.t!=='forge'||!!pick)&&(sel.t!=='heal'||worn>0)
  const[spent,setSpent]=useState(null) // what the last purchase cost, shown leaving the purse
  useEffect(()=>{snd('run-shop',soundEnabled);haptic('turn')},[]) // eslint-disable-line react-hooks/exhaustive-deps
  const buy=()=>{
    snd(sel.t==='relic'?'run-relic':sel.t==='forge'?'run-anvil':sel.t==='heal'?'run-heal':'coin',soundEnabled);haptic('place')
    setSpent({n:cost,k:Date.now()})
    onStep(r=>runShopBuy(r,what));choose(null)
  }
  const empty=!p.cards.length&&!p.powers.length&&!p.relic&&p.healed&&p.forged
  return(
    <div className="run-stage screen-enter" data-run-shop>
      <div className="run-stage-box">
        <span className="run-shop-sign self-center">
          <span className="run-drop"><Emblem name="run-shop" size={64}/></span>
          <span className="run-bell" aria-hidden="true"><Emblem name="run-bell" size={32}/></span>
        </span>
        <p className="campaign-kicker" style={CINZEL}>Le marchand</p>
        <h3 className="run-stage-title" style={CINZEL_DEC}>L'étal</h3>
        <div className="run-purse-wrap">
          <p className="run-purse" data-run-purse={run.gold}><span>Votre bourse :</span><RunGold n={run.gold} size={20}/></p>
          {spent&&<p key={spent.k} className="run-spent" data-run-spent={spent.n}>{`-${spent.n} écus`}</p>}
        </div>
        {p.cards.length>0&&(
          <>
            <p className="run-shop-head" style={CINZEL}>Régiments</p>
            <div className="run-offers" data-run-offers={p.cards.length}>
              {p.cards.map((c,i)=>(
                <button type="button" key={c.id} className={`run-card ${isSel('card',i)?'run-card-on':''}`} data-run-sell-card={i} onClick={()=>choose({t:'card',i})}>
                  <CardFace card={runCard(c)} small/>
                  <span className="run-card-pts">{`${c.total} pts`}</span>
                  <RunPrice cost={shopCost(run,{t:'card',i})} gold={run.gold}/>
                </button>
              ))}
            </div>
            {isSel('card')&&<button type="button" className="run-link" onClick={()=>onZoom(runCard(p.cards[sel.i]))}>Voir la carte en grand</button>}
          </>
        )}
        {p.powers.length>0&&(
          <>
            <p className="run-shop-head" style={CINZEL}>Cartes action</p>
            <div className="run-power-list">
              {p.powers.map((k,i)=>{
                const info=POWER_INFO[k],ok=powerOk(k)
                return(
                  <button type="button" key={`${k}-${i}`} className={`power-choice ${isSel('power',i)?'power-choice-on':''} ${ok?'':'power-choice-off'}`} disabled={!ok} data-run-sell-power={k} onClick={()=>choose({t:'power',i})}>
                    <span className={`power-choice-icon border ${info.border} bg-gradient-to-br ${info.bg}`} aria-hidden="true">{info.icon}</span>
                    <span className="flex-1 min-w-0 text-left">
                      <span className="block text-amber-200 text-xs font-bold" style={CINZEL}>{info.name}</span>
                      <span className="block text-slate-300 text-[11px] leading-snug">{info.desc}</span>
                    </span>
                    {ok?<RunPrice cost={shopCost(run,{t:'power',i})} gold={run.gold}/>:<span className="power-choice-tag">{`${POWER_MAX[k]} au plus`}</span>}
                  </button>
                )
              })}
            </div>
          </>
        )}
        {p.relic&&(
          <>
            <p className="run-shop-head" style={CINZEL}>Trophée</p>
            <RelicRow id={p.relic} on={isSel('relic')} onClick={()=>choose({t:'relic'})} tag={<RunPrice cost={shopCost(run,{t:'relic'})} gold={run.gold}/>}/>
          </>
        )}
        {(!p.healed||!p.forged)&&(
          <>
            <p className="run-shop-head" style={CINZEL}>Services</p>
            <div className="run-camp-choices">
              {!p.healed&&(
                <button type="button" className={`run-camp-choice wood-btn ${isSel('heal')?'run-relic-row-on':''}`} disabled={!worn} data-run-sell-heal onClick={()=>choose({t:'heal'})}>
                  <Emblem name="heal" size={40}/>
                  <span className="flex-1 min-w-0">
                    <span className="run-camp-name" style={CINZEL}>Soigner la troupe</span>
                    <span className="run-camp-text">{worn?'Tous vos régiments retrouvent leurs valeurs d\'origine.':'Personne n\'est blessé.'}</span>
                  </span>
                  <RunPrice cost={shopCost(run,{t:'heal'})} gold={run.gold}/>
                </button>
              )}
              {!p.forged&&(
                <button type="button" className={`run-camp-choice wood-btn ${isSel('forge')?'run-relic-row-on':''}`} data-run-sell-forge onClick={()=>choose({t:'forge'})}>
                  <Emblem name="forge" size={40}/>
                  <span className="flex-1 min-w-0">
                    <span className="run-camp-name" style={CINZEL}>Forger un régiment</span>
                    <span className="run-camp-text">Un point de plus sur chacune de ses huit valeurs, jusqu'à la fin de l'expédition.</span>
                  </span>
                  <RunPrice cost={shopCost(run,{t:'forge'})} gold={run.gold}/>
                </button>
              )}
            </div>
          </>
        )}
        {empty&&<p className="run-stage-note">L'étal est vide : il ne reste rien à vendre.</p>}
        {isSel('card')&&full&&(
          <>
            <p className="run-stage-note">Votre troupe est complète : quel régiment lui laisse sa place ?</p>
            <RunTroop run={run} marked={out} onPick={c=>setOut(c.id)}/>
          </>
        )}
        {isSel('power')&&handFull&&(
          <>
            <p className="run-stage-note">Votre main est complète : quelle carte lui laisse sa place ?</p>
            <div className="run-powers">
              {run.powers.map((k,i)=>(
                <button type="button" key={i} className={`run-power ${at===i?'run-power-on':''}`} disabled={!powerAllowed(run.powers,kind,i)} data-run-hand={i} onClick={()=>setAt(i)}>
                  <PowerCardDisplay type={k} compact/>
                </button>
              ))}
            </div>
          </>
        )}
        {isSel('forge')&&(
          <>
            <p className="run-stage-note">Quel régiment passe à la forge ?</p>
            <RunTroop run={run} marked={pick} dim={c=>!forgeable(c)} onPick={c=>setPick(c.id)}/>
          </>
        )}
        <div className="run-stage-actions">
          {sel&&cost!=null&&cost>run.gold&&<p className="run-short" data-run-short>{`Il vous manque ${cost-run.gold} écus.`}</p>}
          <MedBtn disabled={!ready} color="#fbbf24" icon={<Emblem name="ecu" size={18}/>} data-run-buy onClick={buy}>{sel&&cost!=null?`Acheter · ${cost} écus`:'Acheter'}</MedBtn>
          <button type="button" className="run-link" data-run-shop-leave onClick={()=>onStep(runShopLeave)}>Quitter l'étal</button>
        </div>
      </div>
    </div>
  )
}
// An encounter of the road: a page and its ways out, then what the one chosen did.
// (RUN_CARE_OPTIONS: the ways out that care for the troop, heard as such)
const RUN_CARE_OPTIONS=['colporteur:salve','tournoi:rest','ermite:listen']
function RunEvent({run,soundEnabled,onStep,onZoom}){
  const p=run.pending,ev=eventById(p.id)
  const before=useRef(null) // the purse and the morale when the way out was chosen (null: an ending found as it was left)
  useEffect(()=>{snd('run-event',soundEnabled);haptic('turn')},[]) // eslint-disable-line react-hooks/exhaustive-deps
  const done=p.result?ev.options.find(o=>o.id===p.result.opt):null
  const card=p.result?.card?run.cards.find(c=>c.id===p.result.card):null
  // How the ending is shown and heard: bad, good (something gained, a regiment
  // forged, the troop cared for) or plain. Only an ending just reached moves.
  const fresh=!!done&&!!before.current
  const dGold=fresh?run.gold-before.current.gold:0,dMorale=fresh?run.morale-before.current.morale:0
  const cared=!!done&&RUN_CARE_OPTIONS.includes(`${ev.id}:${done.id}`)
  const tone=!done?null:p.result.out==='bad'?'bad':(p.result.out==='good'||dGold>0||dMorale>0||card||cared)?'good':'ok'
  useEffect(()=>{
    if(!fresh)return
    snd(tone==='bad'?'run-bad':card?'run-anvil':cared?'run-heal':tone==='good'?'run-good':dGold<0?'coin':'page',soundEnabled)
    haptic(tone==='bad'?'loss':tone==='good'?'power':'place')
  },[fresh]) // eslint-disable-line react-hooks/exhaustive-deps
  return(
    <div className="run-stage screen-enter" data-run-event={ev.id} data-run-event-state={done?'done':'ask'} data-run-event-tone={tone||''}>
      <div className={`run-stage-box ${fresh&&tone==='bad'?'run-shake':''}`}>
        <span key={done?'map':'sign'} className="run-drop self-center"><Emblem name={done?'run-map':'run-event'} size={64}/></span>
        <p className="campaign-kicker" style={CINZEL}>Rencontre</p>
        <h3 className="run-stage-title run-rise" style={CINZEL_DEC}>{ev.title}</h3>
        <p className="run-event-text run-rise">{ev.text}</p>
        {!done?(
          <div className="run-camp-choices">
            {ev.options.map(o=>{
              const closed=eventClosed(run,o)
              return(
                <button type="button" key={o.id} className="run-camp-choice run-opt wood-btn" disabled={!!closed} data-run-option={o.id} data-run-option-open={closed?'0':'1'} onClick={()=>{before.current={gold:run.gold,morale:run.morale};onStep(r=>runEventChoose(r,o.id,RUN_GEN))}}>
                  <span className="flex-1 min-w-0">
                    <span className="run-camp-name" style={CINZEL}>{o.label}</span>
                    <span className="run-camp-text">{o.text}</span>
                    {closed&&<span className="run-option-closed">{closed}</span>}
                  </span>
                  <Sign name="right" size={16} className="shrink-0"/>
                </button>
              )
            })}
          </div>
        ):(
          <>
            <div className="run-event-result">
              {fresh&&tone!=='ok'&&<RunBurst tone={tone}/>}
              <p className={`run-event-out run-event-out-${p.result.out}`} data-run-event-out={p.result.out}>{done.out?.[p.result.out]||'La route continue.'}</p>
            </div>
            {fresh&&<RunDelta gold={dGold} morale={dMorale}/>}
            {card&&(
              <button type="button" className="run-card self-center" data-run-event-card={card.id} onClick={()=>onZoom(runCard(card))}>
                <CardFace card={runCard(card)} small/>
                <span className="run-card-pts">{`${card.total} pts`}</span>
              </button>
            )}
            <div className="run-stage-actions">
              <MedBtn color="#34d399" icon={<Sign name="right" size={16}/>} data-run-event-leave onClick={()=>onStep(runEventLeave)}>Continuer</MedBtn>
            </div>
          </>
        )}
        <p className="run-purse" data-run-purse={run.gold}><RunGold n={run.gold} size={20}/><RunMorale morale={run.morale} max={run.moraleMax}/></p>
      </div>
    </div>
  )
}
// The camp: one of two things is done there. Nothing is spent before the
// choice is made, so the way back to the road stays open until then.
function RunCamp({run,soundEnabled,onDone,onClose}){
  const[forge,setForge]=useState(false),[pick,setPick]=useState(null)
  const worn=runWorn(run)
  useEffect(()=>{snd('run-camp',soundEnabled)},[]) // eslint-disable-line react-hooks/exhaustive-deps
  return(
    <div className="run-stage screen-enter" data-run-camp onClick={onClose}>
      <div className="run-stage-box" onClick={e=>e.stopPropagation()}>
        <div className="run-camp-scene">
          <img className="run-camp-art" src={campaignArt('campement')} alt="" draggable={false}/>
          {RUN_EMBERS.map(([x0,x,d],i)=><i key={i} className="run-ember" aria-hidden="true" style={{'--x0':`${x0}px`,'--x':`${x}px`,animationDelay:`${d}s`}}/>)}
        </div>
        <h3 className="run-stage-title" style={CINZEL_DEC}>Le camp</h3>
        <p className="run-stage-note">La troupe pose les armes pour une nuit : une seule chose peut y être faite.</p>
        {!forge?(
          <div className="run-camp-choices">
            <button type="button" className="run-camp-choice wood-btn" disabled={!worn} data-run-heal onClick={()=>{snd('run-heal',soundEnabled);haptic('power');onDone(runCampHeal)}}>
              <Emblem name="heal" size={48}/>
              <span className="flex-1 min-w-0">
                <span className="run-camp-name" style={CINZEL}>Soigner la troupe</span>
                <span className="run-camp-text">{worn?'Tous vos régiments retrouvent leurs valeurs d\'origine.':'Personne n\'est blessé.'}</span>
              </span>
            </button>
            <button type="button" className="run-camp-choice wood-btn" data-run-forge onClick={()=>setForge(true)}>
              <Emblem name="forge" size={48}/>
              <span className="flex-1 min-w-0">
                <span className="run-camp-name" style={CINZEL}>Forger un régiment</span>
                <span className="run-camp-text">Un point de plus sur chacune de ses huit valeurs, jusqu'à la fin de l'expédition.</span>
              </span>
            </button>
          </div>
        ):(
          <>
            <p className="run-stage-note">Quel régiment passe à la forge ?</p>
            <RunTroop run={run} marked={pick} dim={c=>!forgeable(c)} onPick={c=>setPick(c.id)}/>
            <div className="run-stage-actions">
              <MedBtn disabled={!pick} color="#34d399" icon={<Sign name="check" size={16}/>} data-run-forge-ok onClick={()=>{snd('run-anvil',soundEnabled);haptic('power');onDone(r=>runCampForge(r,pick))}}>Forger</MedBtn>
              <button type="button" className="run-link" onClick={()=>{setForge(false);setPick(null)}}>Retour</button>
            </div>
          </>
        )}
        {!forge&&onClose&&<button type="button" className="run-link" data-run-camp-back onClick={onClose}>Revenir à la route</button>}
      </div>
    </div>
  )
}
// The result of a fight of the Expedition, on the game-over screen.
function RunFightResult({result}){
  const{won,draw,node,act,cleared,morale,over,reward,gold,saved}=result
  const left=`${plural(morale,'point')} de moral`
  const line=won
    ?(over==='won'?'Le dernier chef est tombé : l\'expédition est menée à son terme !'
      :cleared!=null?`Acte ${RUN_ROMAN[cleared]} terminé : la troupe est soignée, et la route continue.`
      :node==='elite'?'Élite battue : un régiment et un trophée vous attendent.':'Victoire : un régiment vous attend.')
    :draw?(node==='boss'?'Match nul : le chef barre toujours la route.':'Match nul : la route continue, sans butin.')
    :over?'Le moral est tombé à zéro : l\'expédition s\'arrête ici.'
    :saved?(node==='boss'?'Défaite : le talisman se brise et le moral tient, mais le chef barre toujours la route.':'Défaite : le talisman se brise et le moral tient. La troupe se replie et se soigne.')
    :node==='boss'?`Défaite : il vous reste ${left}, et le chef barre toujours la route.`:`Défaite : il vous reste ${left}. La troupe se replie et se soigne.`
  return(
    <div className="defi-result menu-fade-up" style={{animationDelay:'0.5s'}} data-challenge-result="run" data-challenge-won={won?'1':'0'} data-run-result={won?'won':draw?'draw':'lost'}>
      <Emblem name="camp" size={36} className="shrink-0"/>
      <div className="flex-1 min-w-0 text-left">
        <p className="defi-title" style={CINZEL}>{`Expédition · acte ${RUN_ROMAN[act]}`}</p>
        <p className="defi-desc">{line}</p>
        {gold>0&&<p className="run-result-gold" data-run-result-gold={gold}><Emblem name="ecu" size={16}/><span>{`+${gold} écus pour la route`}</span></p>}
        {reward&&<p className="text-amber-200 text-xs font-bold mt-0.5" style={CINZEL} data-challenge-reward>{rewardWords(reward)}</p>}
      </div>
    </div>
  )
}
function ExpeditionScreen({user,progress,soundEnabled,notice,onNotice,onBack,onStart,onFight,onStep,onEnd}){
  const run=progress.more.run,runs=progress.more.runs
  const[zoom,setZoom]=useState(null)   // a regiment looked at closely
  const[sheet,setSheet]=useState(null) // the node whose opponent is shown
  const[camp,setCamp]=useState(null)   // the camp being entered (its place in the row)
  const[quit,setQuit]=useState(false)  // the abandon was asked once
  useEffect(()=>{RUN_SFX.forEach(preloadSfxBuffer)},[])
  const week=weekNumber(),paid=runs.week===week?runs.paid:0
  const kind=run?.pending?.kind
  const state=!run?'start':run.over?'over':kind==='reward'?'loot':kind==='shop'?'shop':kind==='event'?'event':'road'
  const onRoad=state==='road'||state==='loot'||state==='shop'||state==='event'
  const armed=run?runArmed(run):null
  const inCamp=!!run&&run.pending?.kind==='camp'
  const banner=run?bannerById(run.banner):null,act=run?ACTS[run.act]:null
  const sheetStage=state==='road'&&sheet!=null?runFight(run,sheet):null
  const worn=run?runWorn(run):0
  const pickNode=k=>{
    const type=runNodes(run)[k].type
    if(type==='camp')setCamp(k)
    else if(type==='shop')onStep(r=>runShop(r,k,RUN_GEN))
    else if(type==='event')onStep(r=>runEvent(r,k))
    else setSheet(k)
  }
  const twist=sheetStage?.twist?twistById(sheetStage.twist):null
  const actPay=sheetStage&&sheetStage.node.type==='boss'&&user&&runActDue(runs,run.act,week)?RUN_ACT_REWARD[run.act]:null
  return(
    <div className="min-h-screen relative" data-expedition-screen data-run-state={state}>
      <div className="bg-charta fixed inset-0 -z-10"/>
      <div className="min-h-screen pt-[calc(3.5rem+var(--safe-top))] pb-10 px-3 flex flex-col items-center overflow-y-auto">
        <BackButton onClick={onBack} compact className="absolute top-[calc(0.75rem+var(--safe-top))] left-3 z-20">Menu</BackButton>
        <div className="max-w-lg w-full flex flex-col gap-3">
          <div>
            <h2 className="text-3xl font-black mb-1" style={{...CINZEL_DEC,background:'linear-gradient(to bottom,#ffe566,#c9a020)',WebkitBackgroundClip:'text',WebkitTextFillColor:'transparent',filter:'drop-shadow(0 1px 10px rgba(0,0,0,1))'}}>L'Expédition</h2>
            <p className="text-xs text-slate-300 drop-shadow-[0_1px_3px_rgba(0,0,0,0.9)]">
              Une route de trois actes, une troupe de fortune qui se refait d'un combat à l'autre. Vos decks et votre collection n'y entrent pas.
            </p>
          </div>
          {notice==='forfeit'&&(
            <p className="defi-rule flex items-start gap-2" data-run-notice>
              <span className="flex-1">Le combat que vous aviez quitté est compté comme une défaite.</span>
              <button type="button" onClick={onNotice} aria-label="Fermer" className="text-slate-200 cursor-pointer"><Sign name="cross" size={16}/></button>
            </p>
          )}
          {state==='start'&&(
            <>
              {(runs.best>0||runs.score>0)&&(
                <div className="run-records">
                  {runs.best>0&&(
                    <p className="run-record" data-run-record={runs.best} data-run-wins={runs.wins}>
                      {runs.wins>0?`${plural(runs.wins,'expédition')} ${runs.wins>1?'menées':'menée'} au bout`:`Votre record : acte ${RUN_ROMAN[runs.best-1]} terminé`}
                    </p>
                  )}
                  {runs.score>0&&<p className="run-record" data-run-best-score={runs.score}>{`Meilleur score : ${runs.score}`}</p>}
                </div>
              )}
              <img className="run-cover menu-fade-up" src={campaignArt('expedition')} alt="" draggable={false}/>
              <h3 className="menu-section" style={CINZEL}>Choisissez votre bannière</h3>
              {BANNERS.map((b,i)=>(
                <button type="button" key={b.id} className="run-banner wood-btn menu-fade-up" style={{'--accent':b.color,animationDelay:`${0.05+i*0.06}s`}} data-run-banner={b.id} onClick={()=>onStart(b.id)}>
                  <img className="run-banner-art" src={emblemSrc(`banner-${b.id}`)} alt="" draggable={false}/>
                  <span className="flex-1 min-w-0 text-left">
                    <span className="run-banner-name" style={CINZEL}>{b.name}</span>
                    <span className="run-banner-text">{b.text}</span>
                    <span className="run-banner-facts">{`${b.cards.length} régiments de ${b.cards[0]} points`}</span>
                  </span>
                  <Sign name="right" size={17} className="mode-card-arrow shrink-0"/>
                </button>
              ))}
              <div className="run-panel run-rules" data-run-rules>
                <p>Chaque victoire offre des écus et un régiment plus fort : il prend une place libre, ou celle d'un ancien.</p>
                <p>Les élites et les chefs gardent des trophées : chacun pèse sur toute la suite de la route.</p>
                <p>Les écus se dépensent chez le marchand, et parfois dans les rencontres que réserve la route.</p>
                <p>L'usure reste d'un combat à l'autre, et un régiment détruit revient à la moitié de ses forces. Une victoire rend un point à chaque valeur entamée.</p>
                <p>Un camp soigne toute la troupe, ou forge un régiment.</p>
                <p>Une défaite coûte un point de moral sur trois. À zéro, l'expédition s'arrête.</p>
                <p className="run-rules-pay" data-run-pay={paid}>
                  {user?`Un acte terminé paie une fois par semaine : ${RUN_ACT_REWARD.map(rewardWords).join(', ')}. Cette semaine : ${paid} sur ${RUN_ACTS}.`:'Les récompenses d\'acte demandent un compte.'}
                </p>
              </div>
            </>
          )}
          {state==='over'&&(
            <div className="run-panel run-over menu-fade-up" data-run-over={run.over}>
              <Emblem name={run.over==='won'?'victory':'defeat'} size={92} className="self-center"/>
              <h3 className="run-stage-title" style={CINZEL_DEC}>{run.over==='won'?'Expédition victorieuse':'Fin de l\'expédition'}</h3>
              <p className="run-stage-note">{run.over==='won'?'Le Premier Signataire s\'incline : la route est ouverte jusqu\'au bout.':'Le moral est tombé à zéro. La troupe se disperse, une autre se lèvera.'}</p>
              <p className="run-over-facts" data-run-acts={run.over==='won'?RUN_ACTS:run.act}>{`Actes terminés : ${run.over==='won'?RUN_ACTS:run.act} sur ${RUN_ACTS} · combats gagnés : ${run.wins} sur ${run.fights}`}</p>
              <p className="run-score" data-run-score={runScore(run)} style={CINZEL_DEC}>{`Score : ${runScore(run)}`}</p>
              {runs.score>0&&<p className="run-over-facts" data-run-best-score={runs.score}>{runScore(run)>=runs.score?'C\'est votre meilleur score.':`Votre meilleur score : ${runs.score}`}</p>}
              <RunTroop run={run} onPick={c=>setZoom(runCard(c))}/>
              {run.relics.length>0&&<RunRelics run={run}/>}
              <div className="run-stage-actions">
                <MedBtn onClick={onEnd} icon={<Sign name="play" size={16}/>} color="#34d399" data-run-new>Nouvelle expédition</MedBtn>
              </div>
            </div>
          )}
          {onRoad&&(
            <>
              <div className="run-head" style={{'--accent':banner.color}} data-run-act={run.act} data-run-banner-on={run.banner}>
                <img className="run-head-art" src={campaignArt(act.art)} alt="" draggable={false}/>
                <img className="run-head-banner" src={emblemSrc(`banner-${run.banner}`)} alt="" draggable={false}/>
                <div className="run-head-text">
                  <p className="campaign-kicker" style={CINZEL}>{banner.name}</p>
                  <p className="run-head-title" style={CINZEL_DEC}>{`Acte ${RUN_ROMAN[run.act]} · ${act.name}`}</p>
                  <p className="run-head-facts"><RunMorale morale={run.morale} max={run.moraleMax}/><span>{`Moral ${run.morale}/${run.moraleMax}`}</span><RunGold n={run.gold} className="run-gold-head"/></p>
                </div>
              </div>
              <div className="run-panel">
                <p className="run-panel-title" style={CINZEL}>La route</p>
                <p className="run-panel-sub">Elle se monte par le bas : choisissez votre prochaine étape dans la rangée éclairée.</p>
                <RunRoad run={run} onNode={pickNode}/>
              </div>
              <div className="run-panel">
                <p className="run-panel-title" style={CINZEL} data-run-slots={`${run.cards.length}/${run.slots}`}>{`Votre troupe · ${run.cards.length}/${run.slots} places`}</p>
                <p className="run-panel-sub" data-run-points={`${runPoints(armed)}/${runBasePoints(armed)}`}>
                  {worn?`${runPoints(armed)} points sur ${runBasePoints(armed)} · régiments entamés : ${worn}`:`${runBasePoints(armed)} points, personne n'est blessé`}
                </p>
                <RunTroop run={armed} onPick={c=>setZoom(runCard(c))}/>
                <p className="run-panel-title mt-1" style={CINZEL}>{`Vos cartes action · ${run.powers.length}/${RUN_POWERS}`}</p>
                <div className="run-powers" data-run-powers={run.powers.join(',')}>
                  {run.powers.map((k,i)=><span key={i} className="run-power"><PowerCardDisplay type={k} compact/></span>)}
                </div>
                <p className="run-panel-title mt-1" style={CINZEL}>{`Vos trophées · ${run.relics.length}`}</p>
                <RunRelics run={run}/>
              </div>
              <button type="button" className="run-link run-quit" data-run-quit={quit?'sure':'ask'} onClick={()=>{if(quit){setQuit(false);onEnd()}else setQuit(true)}}>
                {quit?'Confirmer : la troupe et la route seront perdues':'Abandonner l\'expédition'}
              </button>
            </>
          )}
        </div>
      </div>
      {state==='loot'&&<RunLoot key={`${run.fights}-${run.row}-${run.pending.step}`} run={run} soundEnabled={soundEnabled} onStep={onStep} onZoom={setZoom}/>}
      {state==='shop'&&<RunShop run={run} soundEnabled={soundEnabled} onStep={onStep} onZoom={setZoom}/>}
      {state==='event'&&<RunEvent key={`${run.act}-${run.row}`} run={run} soundEnabled={soundEnabled} onStep={onStep} onZoom={setZoom}/>}
      {state==='road'&&(camp!=null||inCamp)&&(
        <RunCamp run={run} soundEnabled={soundEnabled} onClose={inCamp?undefined:()=>setCamp(null)}
          onDone={fn=>{onStep(r=>fn(r.pending?.kind==='camp'?r:runCamp(r,camp)));setCamp(null)}}/>
      )}
      {sheetStage&&(
        <StageSheet key={sheetStage.id} stage={sheetStage} campaign={progress.campaign} soundEnabled={soundEnabled} onClose={()=>setSheet(null)}
          onFight={()=>{const k=sheet;setSheet(null);onFight(k)}}
          rule={twist?<>{RUN_RULE.elite}<span className="run-twist" data-run-sheet-twist={twist.id}><b style={CINZEL}>{twist.name}</b><span>{twist.text}</span></span></>:RUN_RULE[sheetStage.node.type]}
          rewardText={!user?'Connectez-vous pour gagner des pièces à chaque victoire.':actPay?`Victoire : ${aiLevelInfo(sheetStage.level).reward} pièces · acte terminé : ${rewardWords(actPay)}`:`Victoire : ${aiLevelInfo(sheetStage.level).reward} pièces`}/>
      )}
      <CardZoomOverlay card={zoom} onClose={()=>setZoom(null)} renderCard={(c,t)=><CardFace card={c} zoom tilt={t.tilt} interacting={t.interacting}/>}/>
    </div>
  )
}

// `xp` ({from,to}) and `progress` are only given for a match that counted
// (an account, Solo or online): the experience it was worth, the quests it
// finished, the victory chest. `overlay`: a chest is being opened over this
// screen, the balance stays above it.
// `campaign`: the result of a campaign match (CampaignResult), with onNext
// (the next opponent, or the epilogue) and onCampaign (back to the ladder).
function GameOverScreen({winner,isAI,isOnline,myPlayer,myPseudo,opponentPseudo,surrendered,settled,short,onReplay,onMenu,coinsAwarded,coins,xp,flasks,progress,soundEnabled,overlay=false,onClaimQuest,onOpenChest,campaign,onNext,onCampaign,rematch,corr,expired,idle,challenge,onChallenges,onExpedition,guestReward=0}){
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
  // `settled` ({p1,p2,pts1,pts2,why,rule}): the match was decided on a count,
  // by agreement or by the quiet rule (see settleByCards), not by an
  // elimination: on the points left when `rule` is 'pts', on the regiments
  // left for a match settled by an older version of the app.
  const settledMsg=settled&&(()=>{
    const how=settled.why==='quiet'?`${QUIET_TURNS_LIMIT} tours sans attaque`:"Fin de partie d'un commun accord"
    if(settled.rule==='pts'){
      const hi=Math.max(settled.pts1,settled.pts2),lo=Math.min(settled.pts1,settled.pts2)
      return isDraw?`${how} : ${hi} points dans chaque camp.`:`${how} : ${hi} points contre ${lo}.`
    }
    const w=Math.max(settled.p1,settled.p2),l=Math.min(settled.p1,settled.p2)
    const cards=`${w} carte${w>1?'s':''}`
    // Equal counts: the points left decided it (pts1/pts2; a match settled by
    // an older version of the app has none and was a draw).
    if(w===l&&settled.pts1!=null){
      const hi=Math.max(settled.pts1,settled.pts2),lo=Math.min(settled.pts1,settled.pts2)
      return isDraw?`${how} : ${cards} et ${hi} points dans chaque camp.`:`${how} : ${cards} dans chaque camp, départagés aux points restants (${hi} contre ${lo}).`
    }
    return isDraw?`${how} : ${cards} dans chaque camp.`:`${how} : ${cards} contre ${l}.`
  })()
  const msg=settledMsg?settledMsg:isDraw
    ?'Les deux camps ont perdu leur dernière carte dans le même échange.'
    :idle
      ?`${label(loser)} n'a pas joué pendant ${IDLE_LIMIT_MS/1000} secondes.`
    :expired
      ?`${label(loser)} n'a pas joué pendant trois jours.`
    :surrendered
      ?`${label(loser)} a capitulé.`
      :isAI&&winner===2?`${label(2)} a éliminé toutes vos cartes.`:`${label(loser)} n'a plus aucune carte.`
  // The somber outcome whenever there is a "you" and you lost: in Solo the
  // human is always P1; online it is whichever seat this client holds (an
  // online loser used to get the winner's trophy, embers and golden title).
  // Local hotseat has no single "you", so it always celebrates the winner.
  const defeat=!isDraw&&((isAI&&winner===2)||(isOnline&&myPlayer!=null&&winner!==myPlayer))
  // Its emblem is a painted picture (src/emblems.jsx), which lands whole (the
  // .gameover-icon-* rules of index.css).
  const emblem=isDraw?'draw':surrendered?'surrender':defeat?'defeat':'victory'
  return(
    <div className="bg-charta relative min-h-screen flex flex-col items-center justify-center gap-5 px-4 overflow-hidden">
      {/* The balance the win reward flies into (see earnCoins / coinFx.js). */}
      <CoinBadge coins={coins} raised={overlay}/>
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
      {/* (scrolls by itself on a short screen: a finished quest or two under
          the experience bar make this column taller than some phones) */}
      <div className="gameover-body relative z-10 flex flex-col items-center gap-4 w-full">
        <div className={`gameover-icon gameover-icon-${emblem} mb-1 ${defeat?'gameover-icon-lost':''}`} data-gameover-emblem={emblem}>
          {!defeat&&!isDraw&&<span className="gameover-rays" aria-hidden="true"/>}
          <span className="gameover-emblem"><Emblem name={emblem} size={132}/></span>
        </div>
        <div className="menu-fade-up" style={{animationDelay:'0.3s'}}>
          <h2 className="text-4xl sm:text-5xl font-black text-center leading-tight px-4"
            style={defeat
              ?{...CINZEL_DEC,color:'#cbd5e1',filter:'drop-shadow(0 2px 4px rgba(0,0,0,1)) drop-shadow(0 0 18px rgba(0,0,0,0.9))'}
              :isDraw
                ?{...CINZEL_DEC,color:'#93c5fd',filter:'drop-shadow(0 2px 4px rgba(0,0,0,1)) drop-shadow(0 0 18px rgba(0,0,0,0.85))'}
                :{...CINZEL_DEC,
                  background:'linear-gradient(115deg,#7a5c0a 0%,#ffe566 20%,#fff8dc 32%,#ffe566 44%,#c9a020 60%,#7a5c0a 100%)',
                  backgroundSize:'250% auto', WebkitBackgroundClip:'text', WebkitTextFillColor:'transparent',
                  filter:'drop-shadow(0 2px 4px rgba(0,0,0,1)) drop-shadow(0 0 18px rgba(0,0,0,0.85))'}}>
            {/* Non-breaking space: on a narrow phone the "!" used to wrap alone onto its own line. */}
            {isDraw?'Égalité\u00A0!':winLabel==='Vous'?'Vous gagnez\u00A0!':`${winLabel} gagne\u00A0!`}
          </h2>
        </div>
        <p className="menu-fade-up text-slate-100 font-bold text-center px-4 py-1.5 rounded-full bg-black/55 border border-amber-900/40 drop-shadow-[0_1px_3px_rgba(0,0,0,0.9)]" style={{animationDelay:'0.45s'}}>{msg}</p>
        {short&&<p className="menu-fade-up text-slate-300 text-xs text-center px-4 max-w-[20rem]" style={{animationDelay:'0.6s'}} data-gameover-short>Partie terminée avant le tour {MATCH_COUNTS_FROM_TURN} : elle ne compte pas (ni pièces, ni expérience, ni coffre).</p>}
        {coinsAwarded&&(
          <p data-coin-origin="gameover" className="text-amber-300 text-sm font-bold flex items-center gap-1.5 menu-fade-up" style={{...CINZEL,animationDelay:'0.6s'}}>
            <Emblem name="coin" size={17}/> +{coinsAwarded} pièces
          </p>
        )}
        {/* A guest who wins is told what the win is worth with an account. */}
        {!coinsAwarded&&guestReward>0&&(
          <p className="menu-fade-up text-amber-100 text-xs text-center px-3 py-1.5 rounded-xl bg-black/65 border border-amber-900/50 max-w-[20rem]" style={{animationDelay:'0.6s'}} data-gameover-guest>Avec un compte, cette victoire vous aurait rapporté {guestReward} pièces.</p>
        )}
        {/* What the flasks of the shop added to this result (potions.js). */}
        {flasks&&(
          <div className="flex flex-col items-center gap-1 menu-fade-up" style={{animationDelay:'0.62s'}} data-gameover-flasks>
            {flasks.fortune>0&&<FlaskNote id="fortune">+{flasks.fortune} pièces, comprises ci-dessus</FlaskNote>}
            {flasks.xp&&<FlaskNote id="savoir">Expérience doublée</FlaskNote>}
            {flasks.butin&&<FlaskNote id="butin">Victoire comptée double pour le coffre</FlaskNote>}
          </div>
        )}
        {campaign&&<CampaignResult result={campaign} soundEnabled={soundEnabled}/>}
        {/* (its buttons come before the experience bar: "Suivant" must not need a scroll) */}
        {campaign&&(
          <div className="flex flex-wrap justify-center gap-3 menu-fade-up" style={{animationDelay:'0.62s'}} data-gameover-campaign>
            {campaign.won&&<MedBtn onClick={onNext} icon={<Sign name="right" size={16}/>} color="#34d399">{campaign.last?'Épilogue':'Suivant'}</MedBtn>}
            <MedBtn onClick={onReplay} icon={<Sign name="play" size={16}/>} color="#60a5fa">{campaign.won?'Rejouer':'Réessayer'}</MedBtn>
            <MedBtn onClick={onCampaign} icon={<Emblem name="scroll" size={18}/>} color="#fbbf24">Campagne</MedBtn>
          </div>
        )}
        {/* (a match of the challenges: what it did, and its own way on) */}
        {challenge&&<ChallengeResult result={challenge}/>}
        {/* (a fight of the Expedition is not played again: the road goes on) */}
        {challenge&&challenge.kind==='run'&&(
          <div className="flex flex-wrap justify-center gap-3 menu-fade-up" style={{animationDelay:'0.62s'}} data-gameover-run>
            <MedBtn onClick={onExpedition} icon={<Emblem name="camp" size={18}/>} color="#34d399">{challenge.over?'Voir le bilan':'Continuer l\'expédition'}</MedBtn>
          </div>
        )}
        {challenge&&challenge.kind!=='run'&&(
          <div className="flex flex-wrap justify-center gap-3 menu-fade-up" style={{animationDelay:'0.62s'}} data-gameover-challenge>
            <MedBtn onClick={onReplay} icon={<Sign name="play" size={16}/>} color={challenge.won?'#34d399':'#60a5fa'}>
              {challenge.kind==='tower'?(challenge.won?`Étage ${challenge.next}`:`Reprendre à l'étage ${challenge.next}`):challenge.won?'Rejouer':'Réessayer'}
            </MedBtn>
            {challenge.kind==='hard'
              ?<MedBtn onClick={onCampaign} icon={<Emblem name="scroll" size={18}/>} color="#fbbf24">Campagne</MedBtn>
              :<MedBtn onClick={onChallenges} icon={<Emblem name="banner" size={18}/>} color="#fbbf24">Défis</MedBtn>}
          </div>
        )}
        {xp&&<XpGain xp={xp} soundEnabled={soundEnabled}/>}
        {progress&&(
          <div className="flex flex-col gap-2 w-full max-w-[21rem] menu-fade-up" style={{animationDelay:'0.68s'}} data-gameover-progress>
            {progress.quests.list.filter(q=>questDone(q)&&!q.claimed).map(q=><QuestRow key={q.id} quest={q} onClaim={onClaimQuest}/>)}
            <VictoryChestRow progress={progress} onOpen={onOpenChest}/>
          </div>
        )}
        {!campaign&&!challenge&&(
          <div className="flex flex-col items-center gap-3 mt-4 menu-fade-up" style={{animationDelay:'0.75s'}}>
            {rematch&&<RematchBar rematch={rematch} name={opponentPseudo}/>}
            <div className="flex gap-3">
              <MedBtn onClick={onReplay} icon={corr?<Emblem name="hourglass" size={22}/>:<Sign name="play" size={16}/>} color="#60a5fa">{corr?'Mes parties':'Rejouer'}</MedBtn>
              <BackButton onClick={onMenu}>Menu</BackButton>
            </div>
          </div>
        )}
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
      style={{color:enabled?'#e8c766':'#7a6a52',top:'calc(0.75rem + var(--safe-top))'}}>
      <span className={`sound-art ${enabled?'':'sound-off'}`}><Emblem name="trumpet" size={26}/></span>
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
      style={{color:count>0?'#e8c766':'#7a6a52',top:'calc(0.75rem + var(--safe-top))'}}>
      <Emblem name="bell" size={26}/>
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
function NotificationsPopin({notifications,onClose,onAcceptChallenge,onDeclineChallenge,onOpenBooster,onNavigate,onViewIncomingTrade}){
  return(
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/70 backdrop-blur-sm px-4" onClick={onClose}>
      <div className="rounded-2xl border border-amber-900/50 p-4 max-w-sm w-full flex flex-col gap-2 max-h-[80vh]" style={{background:'linear-gradient(160deg,rgba(24,16,7,0.97),rgba(10,7,3,0.97))'}} onClick={e=>e.stopPropagation()}>
        <div className="flex items-center justify-between px-1 pb-2 border-b border-amber-900/30">
          <h3 className="text-amber-200 font-black text-lg flex items-center gap-2" style={CINZEL}><Emblem name="bell" size={25}/> Notifications</h3>
          <button onClick={onClose} className="text-slate-300 hover:text-white shrink-0"><Sign name="cross" size={18}/></button>
        </div>
        <div className="overflow-y-auto flex flex-col gap-1.5 -mx-1 px-1">
          {notifications.length===0
            ?<p className="text-slate-300 text-sm text-center py-4">Aucune notification pour l'instant.</p>
            :notifications.map(n=>{
              const Icon=NOTIF_ICON[n.type]||NOTIF_BELL
              // challenge/level_up/trade_offer keep their own dedicated action
              // button below instead — a bare row tap there would be a second,
              // less visible way to accept a challenge/trade, which risks
              // committing to one by accident.
              const navigable=n.type==='friend_request'||n.type==='friend_accept'||n.type==='match_result'||n.type==='trade_accepted'||n.type==='trade_declined'||n.type==='corr_invite'||n.type==='corr_turn'
              return(
                <div key={n.id} onClick={navigable?()=>{onNavigate(n.type);onClose()}:undefined}
                  className={`flex items-start gap-2.5 rounded-lg px-2.5 py-2.5 ${navigable?'cursor-pointer hover:bg-black/20':''} ${n.read?'':'bg-amber-900/25 border border-amber-700/50'}`}>
                  <div className={`shrink-0 w-8 h-8 rounded-full flex items-center justify-center ${n.read?'bg-black/30 text-slate-400':'bg-amber-500/25 text-amber-300'}`}>
                    <Icon size={16}/>
                  </div>
                  <div className="flex-1 min-w-0 flex flex-col gap-1.5 pt-0.5">
                    <p className={`text-sm leading-snug text-left ${n.read?'text-slate-300':'text-slate-50 font-semibold'}`}>{notifText(n)}</p>
                    {n.type==='challenge'&&(challengeFresh(n)?(
                      <span className="flex gap-1.5 flex-wrap">
                        <MedBtn onClick={()=>{onAcceptChallenge(n);onClose()}} color="#7cb87c" icon={<Emblem name="duel" size={17}/>} className="!px-2 !py-1.5 !text-xs">Relever le défi</MedBtn>
                        <MedBtn onClick={()=>onDeclineChallenge(n)} color="#d6c7b2" icon={<Sign name="cross" size={12}/>} className="!px-2 !py-1.5 !text-xs">Décliner</MedBtn>
                      </span>
                    ):<span className="text-slate-400 text-xs" data-challenge-stale="">Défi expiré · {sinceWords(n.at)}</span>)}
                    {n.type==='level_up'&&(
                      <MedBtn onClick={onOpenBooster} color="#f59e0b" icon={<Emblem name="pack" size={17}/>} className="!px-2 !py-1.5 !text-xs self-start">Ouvrir mes boosters</MedBtn>
                    )}
                    {n.type==='trade_offer'&&(
                      <MedBtn onClick={()=>{onViewIncomingTrade(n.tradeId);onClose()}} color="#c9a020" icon={<Sign name="eye" size={12}/>} className="!px-2 !py-1.5 !text-xs self-start">Voir l'offre</MedBtn>
                    )}
                  </div>
                  <div className="shrink-0 pt-1.5" title={n.read?'Lu':'Non lu'}>
                    {n.read?<Sign name="checks" size={15} className="text-slate-500"/>:<span className="block w-2.5 h-2.5 rounded-full bg-amber-400 shadow-[0_0_6px_rgba(251,191,36,0.7)]"/>}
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
  useEffect(()=>{
    if(!booted)return
    const t=setTimeout(()=>{[...ZOOM_ONLY_IMAGES,...FX_IMAGES].forEach(src=>{new Image().src=src});startMusicDownloads()},2500)
    return()=>clearTimeout(t)
  },[booted])
  // Supports a direct link to the legal pages (e.g. https://…/#cgu) so they can
  // be set as the Play Console "Privacy policy" URL without needing a router.
  const screenNowRef=useRef('loading') // the screen, for what runs outside a render (kept below)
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
  // Difficulty of the Solo bot (see AI_LEVELS), kept from one match to the next.
  const[aiLevel,setAiLevel]=useState(()=>loadAiLevel())
  function handleAiLevel(v){setAiLevel(v);saveAiLevel(v)}
  const[chosenDeck,setChosenDeck]=useState(null) // deck selected for the next match (null = random)
  const[user,setUser]=useState(null)
  const[stats,setStats]=useState(null)
  const[lastAnim,setLastAnim]=useState(null)
  // The training match (tutorial.js) is offered once, on the menu, to a player
  // who has never seen it; tutorialTimerRef: the wait before its last sheet.
  const[tutorialSeen,setTutorialSeen]=useState(()=>loadTutorialSeen())
  const tutorialTimerRef=useRef(null)
  const[coins,setCoins]=useState(()=>loadCoins())
  const[ownedSkins,setOwnedSkins]=useState(()=>loadOwnedSkins())
  const[gameOverCoinsAwarded,setGameOverCoinsAwarded]=useState(null)
  const[gameOverXp,setGameOverXp]=useState(null) // {from,to}: two computeLevel results, around the match that has just ended
  // The campaign (campaign.js): the stage a deck is being chosen for, the one
  // being played (null in any other match), the sheet the ladder opens on, and
  // what the game-over screen shows of the match that has just ended.
  const[pendingStage,setPendingStage]=useState(null)
  const[matchStage,setMatchStage]=useState(null)
  const[campaignFocus,setCampaignFocus]=useState(null)
  const[campaignResult,setCampaignResult]=useState(null)
  const[challengeResult,setChallengeResult]=useState(null) // what a match of the challenges did (ChallengeResult)
  // The try of the problem of the day being played ({id, day, state, turn,
  // foes, marks, start, reward, owed, step, n}; state: 'play', 'judging',
  // 'solved', 'missed', 'demo', 'shown'), in a ref for the timers and in a
  // state for the screen.
  const[puzzleRun,setPuzzleRunState]=useState(null)
  const puzzleRunRef=useRef(null),puzzleTimerRef=useRef(null)
  function setRun(r){puzzleRunRef.current=r;setPuzzleRunState(r)}
  const[welcomeGift,setWelcomeGift]=useState(false) // a new account has just been given its boosters (WelcomeGift)
  const[campaignFresh,setCampaignFresh]=useState(null) // {beaten, opened}: a first win the ladder has not shown yet
  const[friends,setFriends]=useState([])
  const[friendRequests,setFriendRequests]=useState([])
  const[notifications,setNotifications]=useState([])
  const[tradeOffersSent,setTradeOffersSent]=useState([])
  const[incomingTrades,setIncomingTrades]=useState([])
  const[viewingIncomingTrade,setViewingIncomingTrade]=useState(null)
  const[viewingOutgoingTrade,setViewingOutgoingTrade]=useState(null)
  const[pendingChallenge,setPendingChallenge]=useState(null) // {uid,pseudo} — "Défier" was clicked, going through deck-select (`corr`: for a match by correspondence)
  // What the room of the online match carries besides the game (firebase.js):
  // {emotes, rematch:{1,2} who has asked, round, gone}. The hands the rematch
  // would be played with stay in a ref, like the hand this player started with.
  const[roomExtra,setRoomExtra]=useState({})
  const rematchHandsRef=useRef(null)
  const startHandRef=useRef(null)
  const startPowersRef=useRef(null) // the action cards both sides of an online match started with: a rematch is played with them
  const roomRoundRef=useRef(0)
  const roomSigRef=useRef(null) // the game state the room last handed over, as JSON
  const roomEndTimerRef=useRef(null)
  const lastEmoteRef=useRef(0)
  // Matches by correspondence: the player's list, the rooms behind it, and
  // the tab the friends screen opens on when it is reached for them.
  const[corrGames,setCorrGames]=useState([])
  const corrRooms=useCorrRooms(corrGames)
  const[socialTab,setSocialTab]=useState(null)
  const corrDue=user?corrGames.filter(g=>corrNeedsMe(corrStatus(corrRooms[g.code],user.uid))).length:0
  const[pendingJoinCode,setPendingJoinCode]=useState(null) // a challenge notification was accepted, going through deck-select
  const[notifPopinOpen,setNotifPopinOpen]=useState(false)
  // The challenges answered, or gone, since the app was opened: their
  // invitation is not shown again (ChallengeInvite).
  const[handledChallenges,setHandledChallenges]=useState([])
  // The match has finished opening (the two sides of a campaign
  // duel, the toss: GameScreen says so through onIntroDone): the bot plays
  // nothing before, even when the toss gave it the first turn.
  const[introDone,setIntroDone]=useState(false)
  // What the flasks added to the match that has just ended, for the game-over
  // screen: {fortune: coins added, xp: true, butin: true}.
  const[gameOverFlasks,setGameOverFlasks]=useState(null)
  const unreadCount=notifications.filter(n=>!n.read).length
  // The challenge to show as an invitation (ChallengeInvite): the latest one
  // still worth answering, wherever the player is outside a match, its
  // doorstep and the lobby (where they wait for somebody else).
  const challengeInvite=user&&!['game','loading','online'].includes(screen)
    ?notifications.find(n=>challengeFresh(n)&&!handledChallenges.includes(n.id)&&n.code!==pendingJoinCode)||null:null
  const ignoreNextRef=useRef(false)
  const unsubRef=useRef(null)
  const gameRef=useRef(game)
  const soundOnRef=useRef(soundOn)
  const aiTimerRef=useRef(null)
  const statsRecordedRef=useRef(false)
  const animSeqRef=useRef(0)
  // Until when (Date.now() scale) a long board sequence the human has just set
  // off is still playing: the AI loop holds its next action until then.
  const animBusyUntilRef=useRef(0)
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
  // The balance itself is credited right away (state, localStorage, cloud):
  // only its DISPLAY trails behind, while the coins fly from `origin` (a DOM
  // element, a {x,y} point, or a CSS selector for something not rendered yet)
  // into the CoinBadge. The coin sound plays when they actually leave, so a
  // delayed flight (the game-over reward) stays in sync with what is on screen.
  function earnCoins(amount,origin,opts){
    if(!(amount>0))return
    coinsUpdatedAtRef.current=Date.now()
    setCoins(c=>c+amount)
    flyCoins(amount,origin,{
      delay:opts?.delay,
      onLaunch:()=>{snd('coin',soundOnRef.current);announceCoinDelta(amount)},
      onFirstLand:()=>haptic('coin'),
    })
  }
  function sellCard(card,origin){const value=sellValue(card);earnCoins(value,origin);return value}
  function spendCoins(amount){
    if(coins<amount)return false
    coinsUpdatedAtRef.current=Date.now()
    setCoins(c=>c-amount)
    announceCoinDelta(-amount)
    snd('coin',soundOnRef.current)
    return true
  }
  function buySkin(skinId,price){
    if(ownedSkins.includes(skinId)||coins<price)return false
    coinsUpdatedAtRef.current=Date.now()
    setCoins(c=>c-price)
    setOwnedSkins(s=>[...s,skinId])
    announceCoinDelta(-price)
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
    if(!user)return Promise.resolve()
    return loadCloudEconomy(user.uid).then(cloud=>{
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
    // (the purchases of coins still to be taken are looked at once the
    // balance of the account is known: earlier, a balance read afterwards
    // could be laid over the coins just added)
    resyncCloudEconomy().finally(()=>recoverPurchases())
    // eslint-disable-next-line react-hooks/exhaustive-deps
  },[user?.uid])

  // ── Coins bought with money (Google Play, Android app) ─────────
  // The store's sheet is src/store.js; the server checks the purchase and
  // writes its verdict on purchases/{uid}/{id} (functions/purchases.js). The
  // coins are only added here, by the one device that manages to write
  // `claimed` on a granted record; the purchase is then consumed in the store,
  // which is what lets the same pack be bought again. Nothing is added on the
  // word of the store alone.
  const settlingRef=useRef(new Set())
  const recoveringRef=useRef(false)
  // Takes what a settled record gives. `token`: the store's, when this device
  // holds the purchase.
  async function takePurchase(uid,id,rec,token,origin){
    if(rec.status==='granted'){
      const amount=Number.isFinite(rec.coins)&&rec.coins>0?Math.min(Math.floor(rec.coins),100000):0
      let took=false
      if(!rec.claimed){
        try{took=await claimPurchase(uid,id)}catch{return{waiting:true}}
        if(took){earnCoins(amount,origin);kpi('buy')}
      }
      if(token)storeConsume(token).catch(()=>{})
      return took?{granted:amount}:{already:true}
    }
    if(rec.status==='refused'){
      // (already counted: the store may let go of it)
      if(rec.reason==='done'&&token)storeConsume(token).catch(()=>{})
      return{refused:rec.reason||'unknown'}
    }
    if(rec.status==='pending')return{pending:true}
    return{waiting:true}
  }
  // Sends a paid purchase to the server and waits for its verdict.
  async function settlePurchase(uid,productId,token,origin){
    const id=await purchaseRecordId(token)
    if(settlingRef.current.has(id))return{waiting:true}
    settlingRef.current.add(id)
    try{
      // (refused when the record is already there: its verdict is read below)
      await submitPurchase(uid,id,productId,token).catch(()=>{})
      const rec=await new Promise(resolve=>{
        let off=null,over=false
        const end=r=>{if(over)return;over=true;clearTimeout(timer);if(off)off();resolve(r)}
        const timer=setTimeout(()=>end(null),PURCHASE_WAIT_MS)
        off=watchPurchase(uid,id,r=>{if(r&&r.status&&r.status!=='new')end(r)})
        if(over)off()
      })
      if(!rec)return{waiting:true}
      return await takePurchase(uid,id,rec,token,origin)
    }finally{settlingRef.current.delete(id)}
  }
  // What was paid and not taken yet: granted on another device or after the
  // app was closed, or still held by the store of this phone. Run at login
  // and when the coins tab of the shop opens.
  async function recoverPurchases(origin){
    const uid=user?.uid
    if(!uid||recoveringRef.current)return
    recoveringRef.current=true
    try{
      const recs=await loadPurchases(uid)
      for(const[id,r]of Object.entries(recs)){
        if(r?.status==='granted'&&!r.claimed&&!settlingRef.current.has(id))await takePurchase(uid,id,r,null,origin)
      }
      if(!storeAvailable())return
      for(const p of await storeOwned()){
        const id=await purchaseRecordId(p.token),r=recs[id]
        if(settlingRef.current.has(id))continue
        if(r&&(r.status==='granted'||(r.status==='refused'&&r.reason==='done'))){storeConsume(p.token).catch(()=>{});continue}
        if(r&&r.status==='refused')continue
        if(r&&r.status==='new'&&Date.now()-(r.at||0)<PURCHASE_STALE_MS)continue
        // (never answered, or not decided: sent again)
        if(r)await removePurchase(uid,id).catch(()=>{})
        await settlePurchase(uid,p.id,p.token,origin)
      }
    }catch{/* no network: at the next start */}finally{recoveringRef.current=false}
  }
  async function handleBuyCoins(packId,origin){
    const uid=user?.uid
    if(!uid||!storeAvailable())return{error:'unavailable'}
    const res=await storeBuy(packId,await purchaseAccountTag(uid))
    if(res.owned)recoverPurchases(origin)
    if(!res.token)return res
    return settlePurchase(uid,packId,res.token,origin)
  }
  useEffect(()=>{
    if(user&&economyCloudReadyRef.current)saveCloudEconomy(user.uid,{coins,coinsUpdatedAt:coinsUpdatedAtRef.current,ownedSkins}).catch(()=>{})
  },[coins,ownedSkins])

  // The request for a rating on Google Play (rating.js): the matches finished
  // on this device are counted by the game-over effect, and the menu asks once
  // the count is reached (RatePrompt, Android app only).
  const[rating,setRatingState]=useState(()=>loadRating())
  const ratingRef=useRef(rating)
  function setRating(next){if(next===ratingRef.current)return;ratingRef.current=next;saveRating(next);setRatingState(next)}
  // ── Progress: the daily streak, the quests of the day, the chests ──
  // One object (src/progress.js), kept on the device and under
  // users/{uid}/progress. It is read and written through a ref as well as the
  // state: several changes in one tick (a kill that is also a Soutien kill)
  // must build on each other, and the room subscription and the bot's timer
  // run inside the closures of an older render.
  const[progress,setProgress]=useState(()=>loadProgress())
  const progressRef=useRef(progress)
  const progressCloudReadyRef=useRef(false)
  // (the account whose cloud copy has been merged in: the level rewards wait for it)
  const[progressSyncedFor,setProgressSyncedFor]=useState(null)
  const freeBoosters=progress.boosters
  // (the experience the flasks of savoir added to this account, see computeLevel)
  const myXpBonus=xpBonus(progress,user?.uid)
  function grantBoosters(n){commitProgress(addBoosters(progressRef.current,n))}
  function commitProgress(next){
    if(next===progressRef.current)return
    progressRef.current=next
    setProgress(next)
  }
  // The account the session is on, for what answers later than it was asked.
  const uidRef=useRef(null)
  uidRef.current=user?.uid||null
  // What the server holds comes back into this device's copy. `mine`: this
  // device has changed its copy since it asked, so its own counters stay
  // (mergeProgress). Nothing is written when the server brought nothing new,
  // which is what ends the exchange.
  function takeCloudProgress(cloud,mine){
    const cur=progressRef.current,merged=mergeProgress(cur,cloud,Date.now(),mine)
    if(!sameProgress(merged,cur))commitProgress(merged)
  }
  // The copy is written by merging it with the server's (syncCloudProgress):
  // a session that stayed open while the booster of the day was opened
  // elsewhere used to write its old streak back over it.
  useEffect(()=>{
    saveProgress(progress)
    if(!user||!progressCloudReadyRef.current)return
    const uid=user.uid
    syncCloudProgress(uid,progress,(mineCopy,theirs)=>mergeProgress(mineCopy,theirs,Date.now(),true))
      .then(saved=>{if(saved&&uidRef.current===uid)takeCloudProgress(saved,true)}).catch(()=>{})
  },[progress])
  // Back in front of the player (onVisible): the server's copy is read again,
  // since the game may have been played on another device meanwhile.
  const refreshProgressRef=useRef(null)
  refreshProgressRef.current=()=>{
    const uid=uidRef.current
    if(!uid||!progressCloudReadyRef.current)return
    const asked=progressRef.current
    loadCloudProgress(uid).then(cloud=>{if(cloud&&uidRef.current===uid)takeCloudProgress(cloud,progressRef.current!==asked)}).catch(()=>{})
  }
  useEffect(()=>{
    progressCloudReadyRef.current=false
    setProgressSyncedFor(null)
    if(!user){progressCloudReadyRef.current=true;return}
    let cancelled=false
    // Either way the boosters this device kept under its old key join the
    // account's, after the merge so that no copy can drop them.
    const settle=cloud=>{
      if(cancelled)return
      progressCloudReadyRef.current=true
      commitProgress(addBoosters(mergeProgress(progressRef.current,cloud),takeLegacyBoosters()))
      setProgressSyncedFor(user.uid)
    }
    loadCloudProgress(user.uid).then(settle).catch(()=>settle(null))
    return()=>{cancelled=true}
    // eslint-disable-next-line react-hooks/exhaustive-deps
  },[user?.uid])
  // What a match is worth to the quests. Only a match with a "you" in it
  // counts (Solo and online, with an account, like the win reward): two people
  // sharing the screen could feed each other's quests. An action can be taken
  // back until the turn ends, so what it earns waits in turnFeatsRef until
  // then (flushFeats, from handleEndTurn and the end of the match); markUndo
  // remembers how much of it predates the snapshot handleUndo goes back to.
  // matchFeatsRef adds them up over the whole match, account or not: the
  // goals of a campaign stage (a Soutien, an Encerclement) are judged on it.
  const turnFeatsRef=useRef([])
  const undoFeatsRef=useRef(0)
  const matchFeatsRef=useRef({})
  // A problem of the day and the training match are not matches: they count
  // for nothing, nothing is taken back in them, and they have no game-over screen.
  const practice=gameMode==='puzzle'||gameMode==='tutorial'
  function noteFeats(list){if(list.length&&gameMode!=='local'&&!practice)turnFeatsRef.current.push(...list)}
  function markUndo(g){if(practice)return;undoFeatsRef.current=turnFeatsRef.current.length;setUndoSnapshot(g)}
  // The training match plays the one action its step asks for (guideAllows),
  // and each action played takes it to the next step.
  const guideRefuses=(g,action)=>gameMode==='tutorial'&&!guideAllows(g?.tutorial?GUIDE_STEPS[g.tutorial.step]:null,action)
  const guideNext=g=>g.tutorial?{...g,tutorial:{step:g.tutorial.step+1}}:g
  function flushFeats(){
    const list=turnFeatsRef.current
    turnFeatsRef.current=[];undoFeatsRef.current=0
    list.forEach(e=>{matchFeatsRef.current[e]=(matchFeatsRef.current[e]||0)+1})
    if(list.length&&user)commitProgress(list.reduce((p,e)=>questEvent(p,e),progressRef.current))
  }
  // An Encerclement is removed at the end of its victim's own turn, so the
  // player's come with the bot's or the opponent's animation: counted there,
  // at once (nothing takes it back). `me`: the seat of this player.
  // A regiment that dies of its own attack while its ring still holds went
  // because of the ring too, and is counted the same: that attack is often the
  // one action that counts it had left (turnDebt), so a last regiment shut in
  // used to end the match that way, with no Encerclement to show for it.
  // `before`: the game that action was played on.
  function countEncircled(fx,me,before){
    const ownAttack=c=>c.anim==='anim-destroy'&&c.ghost.encircled&&!!before&&before.currentPlayer===c.ghost.owner
      &&before.board?.[c.r]?.[c.c]?.id===c.ghost.id&&isEncircled(before,c.r,c.c)
    const n=fxDead(fx).filter(c=>c.ghost.owner!==me&&(c.anim==='anim-encircled'||ownAttack(c))).length
    if(n)matchFeatsRef.current.encircle=(matchFeatsRef.current.encircle||0)+n
    if(n&&user)commitProgress(questEvent(progressRef.current,'encircle',n))
  }
  function handleQuestEvent(event,n=1){if(user)commitProgress(questEvent(progressRef.current,event,n))}
  function handleStreak(){const next=streakAdvance(progressRef.current);commitProgress(next.p);return next}
  // A reward of the shape {coins, boosters} (the weekly chest, an album series)
  function payReward(reward,origin,opts){
    if(reward.boosters)grantBoosters(reward.boosters)
    if(reward.coins)earnCoins(reward.coins,origin,opts)
  }
  // A tier of an achievement (extras.js), one at a time.
  function handleClaimAch(id,origin){
    if(!user)return
    const out=achClaim(progressRef.current.more,id,achSeed(stats,progressRef.current.campaign))
    if(!out.reward)return
    commitProgress(setMore(progressRef.current,out.m))
    haptic('claim')
    snd(out.tier===2?'fanfare':'chime',soundOn)
    if(out.reward.boosters)grantBoosters(out.reward.boosters)
    earnCoins(out.reward.coins,origin)
  }
  function handleClaimQuest(id,origin){
    const{p,reward}=claimQuest(progressRef.current,id)
    if(!reward)return
    commitProgress(p)
    haptic('claim')
    earnCoins(reward,origin)
  }
  function handleClaimSet(set,origin){
    if(skinSetOwned(set,ownedSkins)<set.ids.length)return
    const{p,claimed}=claimSet(progressRef.current,set.id)
    if(!claimed)return
    commitProgress(p)
    haptic('claim')
    payReward(set.reward,origin)
  }
  // A card won outside the screens that own the collection (usePlayerLibrary):
  // written to this device's copy, which those screens merge and upload when
  // they open. The cloud copy gets it now as a merge too, never as this
  // device's list alone, which could lack cards opened on another phone.
  function grantCard(card){
    saveCollection([...loadCollection(),card])
    if(!user)return
    if(card.foil)commitProgress(questEvent(progressRef.current,'foil'))
    Promise.all([loadCloudCollection(user.uid),loadCloudDeletedIds(user.uid,'deletedCollectionIds')]).then(([cloud,cloudDeleted])=>{
      const deleted=Array.from(new Set([...loadDeletedIds(DELETED_COLLECTION_KEY),...(cloudDeleted||[])]))
      return saveCloudCollection(user.uid,mergeById(loadCollection(),cloud,deleted))
    }).catch(()=>{})
  }
  // The chests. Like a booster, a chest is settled before it is shown: what
  // it holds is drawn, handed out and saved here, and `chestReveal` is only
  // the show (ChestOpening, laid over whichever screen asked for it).
  const[chestReveal,setChestReveal]=useState(null) // {title,reward:{coins,boosters,card,skin}}
  const[questsOpen,setQuestsOpen]=useState(false) // the quests dialog, over the menu
  useEffect(()=>{if(screen!=='menu')setQuestsOpen(false)},[screen])
  function handleOpenChest(){
    const p=rollOver(progressRef.current)
    if(chestReveal||!chestReady(p))return
    commitProgress(chestTake(p))
    let roll=rollChest(),reward=null
    if(roll.kind==='skin'){
      const missing=SKIN_CATALOG.filter(s=>!ownedSkins.includes(s.id))
      if(missing.length){
        const skin=missing[rnd(0,missing.length-1)]
        setOwnedSkins(s=>s.includes(skin.id)?s:[...s,skin.id])
        reward={skin}
      }else roll={kind:'coins',amount:60} // the album is full: its worth in coins
    }
    if(roll.kind==='booster'){grantBoosters(1);reward={boosters:1}}
    else if(roll.kind==='card'){const card=genCardOfRarity(roll.rarity,ownedSkins);grantCard(card);reward={card}}
    else if(roll.kind==='coins'){earnCoins(roll.amount,CHEST_COIN_ORIGIN,{delay:CHEST_OPEN_MS});reward={coins:roll.amount}}
    setChestReveal({title:'Coffre de victoire',reward})
  }
  function handleClaimWeek(){
    if(chestReveal)return
    const{p,reward}=claimWeek(progressRef.current)
    if(!reward)return
    commitProgress(p)
    payReward(reward,CHEST_COIN_ORIGIN,{delay:CHEST_OPEN_MS})
    setChestReveal({title:'Coffre de la semaine',reward})
  }

  // The campaign (campaign.js). Its rewards go to an account, like every other
  // reward: a guest's stars are kept, what they are worth waits (dueRewards)
  // until the player is logged in. deliverReward hands out everything but the
  // coins, which the caller pays in one flight, and returns what it gave.
  function deliverReward(reward){
    const got={coins:reward.coins||0}
    if(reward.boosters)grantBoosters(reward.boosters)
    if(reward.card){const card=genCardOfRarity(reward.card,ownedSkins,'cp');grantCard(card);got.card=card}
    if(reward.skin){
      const missing=SKIN_CATALOG.filter(s=>!ownedSkins.includes(s.id))
      if(missing.length){
        const skin=missing[rnd(0,missing.length-1)]
        setOwnedSkins(s=>s.includes(skin.id)?s:[...s,skin.id])
        got.skin=skin
      }else got.coins+=250 // the album is full: a portrait's worth in coins
    }
    return got
  }
  // Pays what the campaign owes and marks it paid. Returns the items handed
  // out, each with what it gave ({coins, card, skin}).
  function payCampaignDue(campaign){
    const due=user?dueRewards(campaign):[]
    const paid=due.map(d=>({...d,...deliverReward(d.reward)}))
    return{campaign:due.length?payRewards(campaign,due.map(d=>d.id)):campaign,paid,coins:paid.reduce((n,d)=>n+d.coins,0)}
  }
  function handleCampaignSeen(id){commitProgress(setCampaign(progressRef.current,markSeen(progressRef.current.campaign,id)))}
  // What a guest won before logging in (or what another device left unpaid),
  // taken from the ladder: shown like a chest.
  function handleClaimCampaign(){
    if(chestReveal||!user)return
    const out=payCampaignDue(progressRef.current.campaign)
    if(!out.paid.length)return
    commitProgress(setCampaign(progressRef.current,out.campaign))
    haptic('claim')
    if(out.coins)earnCoins(out.coins,CHEST_COIN_ORIGIN,{delay:CHEST_OPEN_MS})
    setChestReveal({title:'Récompenses de campagne',reward:{
      coins:out.coins,boosters:out.paid.reduce((n,d)=>n+(d.reward.boosters||0),0),
      card:out.paid.find(d=>d.card)?.card||null,skin:out.paid.find(d=>d.skin)?.skin||null,
    }})
  }
  function openCampaign(focus=null){setCampaignFocus(focus);setScreen('campaign')}
  // Where a match that had a stage goes back to: its ladder, or the challenges.
  function leaveStage(){
    if(!matchStage)setScreen('menu')
    else if(stageHome(matchStage)!=='campaign')setScreen(stageHome(matchStage))
    else openCampaign()
  }
  function handleCampaignFight(stage){setPendingStage(stage);goToDeckSelect('campaign')}
  // ── The Expedition (expedition.js) ──
  // The run is progress.more.run; every change of it is one of the pure
  // functions of expedition.js, applied to what the progress holds now.
  const[runNotice,setRunNotice]=useState(null)
  const saveRun=(run,runs)=>commitProgress(setMore(progressRef.current,{...progressRef.current.more,run,...(runs?{runs}:null)}))
  function handleRunStep(fn){
    const run=progressRef.current.more.run
    if(!run)return
    const next=fn(run)
    if(next!==run)saveRun(next)
  }
  function handleRunStart(bannerId){
    const runs=runsStarted(runsPutAway(progressRef.current.more.runs,progressRef.current.more.run))
    setRunNotice(null)
    saveRun(runStart(bannerId,Math.floor(Math.random()*0xffffffff),RUN_GEN,runs.n),runs)
  }
  // (a run abandoned, or a finished one put away: its number says so to the other copies of the account)
  function handleRunEnd(){setRunNotice(null);saveRun(null,runsPutAway(progressRef.current.more.runs,progressRef.current.more.run))}
  // A fight begun and never ended (the app closed on a match going badly) is
  // a fight lost: the road says so when it is opened again.
  function openExpedition(){
    const run=progressRef.current.more.run
    if(run&&run.fight&&!run.over){const next=runForfeit(run,RUN_GEN);saveRun(next,next.over?runsScored(progressRef.current.more.runs,next):undefined);setRunNotice('forfeit')}
    setScreen('expedition')
  }
  function handleRunFight(choice){
    const run=progressRef.current.more.run
    const stage=run&&!run.over&&!run.pending?runFight(run,choice):null
    if(!stage)return
    setRunNotice(null)
    saveRun(runBegin(run,choice))
    startGame('ai',null,stage)
  }
  // A fight of the Expedition is over (`finished`: the game, or null for a
  // fight left by the menu): the run takes the result, and an act that closes
  // pays once a week. Only the fight the run is waiting for counts: another
  // device may have settled it already. Returns what the game-over screen says.
  function settleRunFight(finished,outcome){
    const more=progressRef.current.more,run=more.run,node=matchStage?.node
    if(!run||run.over||!run.fight||!node||node.act!==run.act||node.row!==run.row||node.choice!==run.fight.choice)return null
    const out=runAfterFight(run,outcome,finished?runLeft(finished):null,RUN_GEN)
    let runs=more.runs,reward=null
    if(out.cleared!=null){const done=runActDone(runs,out.cleared,weekNumber(),!!user);runs=done.runs;reward=done.reward}
    if(out.run.over)runs=runsScored(runs,out.run)
    // (an act finished counts for the achievements, with an account like the rest of them)
    const after={...more,run:out.run,runs}
    commitProgress(setMore(progressRef.current,out.cleared!=null&&user?lifeEvent(after,'runAct'):after))
    return{kind:'run',won:outcome==='won',draw:outcome==='draw',node:node.type,act:node.act,cleared:out.cleared,morale:out.run.morale,over:out.run.over,reward,gold:out.gold,saved:out.saved}
  }

  // ── The problem of the day (see puzzleVerdict) ──
  function startPuzzle(){
    const day=dayNumber(),p=puzzleOfDay(day)
    if(!p)return
    if(aiTimerRef.current){clearTimeout(aiTimerRef.current);aiTimerRef.current=null}
    if(puzzleTimerRef.current){clearTimeout(puzzleTimerRef.current);puzzleTimerRef.current=null}
    const before=puzzleRunRef.current
    if(before?.owed)earnCoins(before.owed)
    const g=puzzleGame(p,puzzleCardImage)
    setMatchStage(null);matchFeatsRef.current={};turnFeatsRef.current=[]
    setLastAnim(null);setUndoSnapshot(null);setAiFallback(false)
    opponentRef.current=null
    setRun({id:p.id,day,state:'play',turn:g.turn,foes:cardCount(g,2),start:g,reward:null,owed:0,step:0,n:(before?.n||0)+1,
      marks:g.board.flat().filter(k=>k&&k.owner===2&&k.encircled).map(k=>k.id)})
    setIntroDone(true)
    setGameMode('puzzle');setRoomCode(null);setMyPlayer(1);setGame(g)
    setScreen(screen==='game'?'game':'loading')
  }
  // The verdict is recorded the moment it is known and shown a little later
  // (the blow plays first), so that leaving in between loses nothing.
  useEffect(()=>{
    const run=puzzleRunRef.current
    if(gameMode!=='puzzle'||screen!=='game'||!game?.puzzle||!run||run.state!=='play')return
    const verdict=puzzleVerdict(game,run)
    if(!verdict)return
    let reward=null
    // (a try that straddles midnight belongs to no day: nothing is recorded)
    if(user&&run.day===dayNumber()){
      const more=progressRef.current.more
      if(verdict==='solved'){
        const out=puzzleSolve(more,run.day)
        reward=out.reward
        if(reward){commitProgress(setMore(progressRef.current,out.m));if(reward.boosters)grantBoosters(reward.boosters)}
      }else commitProgress(setMore(progressRef.current,puzzleMiss(more,run.day)))
    }
    const settled={...run,state:verdict,reward,owed:reward?.coins||0}
    setRun({...settled,state:'judging'})
    puzzleTimerRef.current=setTimeout(()=>{
      puzzleTimerRef.current=null
      setRun({...settled,owed:0})
      if(verdict==='solved'){snd('fanfare',soundOnRef.current);haptic('win')}else haptic('loss')
      // (the coins fly from the line that names them to the badge of the sheet)
      if(settled.owed)setTimeout(()=>earnCoins(settled.owed,'[data-puzzle-reward]'),350)
    },Math.max(PUZZLE_VERDICT_MS,animBusyUntilRef.current-Date.now()))
  },[game,gameMode,screen]) // eslint-disable-line react-hooks/exhaustive-deps
  // The solution, played on the position as it was: one action per step.
  function showPuzzleSolution(){
    const run=puzzleRunRef.current,p=run&&PUZZLES.find(x=>x.id===run.id)
    if(!p)return
    setLastAnim(null)
    setGame(puzzleGame(p,puzzleCardImage))
    setRun({...run,state:'demo',step:0,n:run.n+1})
  }
  useEffect(()=>{
    const run=puzzleRunRef.current
    if(!run||run.state!=='demo'||screen!=='game')return
    const p=PUZZLES.find(x=>x.id===run.id),acts=puzzleSolution(p)
    const t=setTimeout(()=>{
      const cur=gameRef.current,a=acts[run.step]
      if(!a||!cur?.puzzle){setRun({...run,state:'shown'});return}
      const fx=actionAnim(cur,a)
      let next
      if(a.type==='endTurn'){
        // (as handleEndTurn does it: the Encerclement, then the turn passes)
        const enc=applyEncirclement(cur)
        next={...enc,board:clearMoveFlags(enc.board,1),currentPlayer:2,actionsLeft:{...FRESH_ACTIONS},turn:cur.turn+1}
        playTurnEndFx(fx,soundOnRef.current,1)
      }else{
        next=applyAIActionDirect(cur,a)||cur
        const sfx=soundForAIAction(a,cur)
        if(sfx){snd(sfx,soundOnRef.current);boardHaptic(sfx,fx,1)}
      }
      if(fx)setLastAnim({seq:nextAnimSeq(),...fx})
      const winner=checkWin(next)
      setGame(winner?{...next,winner}:next)
      setRun({...run,step:run.step+1})
    },run.step>=acts.length?PUZZLE_STEP_MS+300:PUZZLE_STEP_MS)
    return()=>clearTimeout(t)
  },[puzzleRun?.state,puzzleRun?.step,screen]) // eslint-disable-line react-hooks/exhaustive-deps
  function leavePuzzle(){
    const run=puzzleRunRef.current
    if(puzzleTimerRef.current){clearTimeout(puzzleTimerRef.current);puzzleTimerRef.current=null}
    if(run){
      if(run.owed)earnCoins(run.owed)
      // A try left after its first action is a try missed: the board shows
      // live whether a ring is closed, so leaving and coming back would be a
      // way of trying everything for free.
      if(run.state==='play'&&user&&run.day===dayNumber()&&game!==run.start)commitProgress(setMore(progressRef.current,puzzleMiss(progressRef.current.more,run.day)))
    }
    setRun(null);setLastAnim(null);setUndoSnapshot(null)
    setScreen('defis')
  }

  // Level up (see computeLevel): a booster for the reserve and coins, announced
  // through the same notification feed as friend/match activity. What is owed
  // is the distance between the level and the one the account was last paid
  // for (progress.level, saved with the account), so a level is paid once
  // whatever the stats subscription does: it used to be compared with the
  // level this session had last seen, and a counter that stepped back (a
  // result the server refused) and forward again paid the same level twice,
  // as did two devices open at once. An account seen for the first time gets
  // its mark where it stands and no reward. It waits for the cloud copy of the
  // progress (progressSyncedFor): the mark of another device comes with it.
  useEffect(()=>{
    if(!user||!stats||progressSyncedFor!==user.uid)return
    // (the level counts the experience of the flasks of savoir: myXpBonus)
    const p=progressRef.current
    const{level}=computeLevel(stats,xpBonus(p,user.uid))
    const gained=levelsDue(p,user.uid,level)
    if(!gained){
      if(!levelPaid(p,user.uid)){
        // (an account seen for the first time. One that has never played is a
        // new one: it gets its boosters of welcome with its mark, which is
        // what keeps them from being given twice)
        const isNew=!(stats.gamesPlayed>0)&&!p.streak.lastAt
        commitProgress(addBoosters(markLevel(p,user.uid,level),isNew?WELCOME_BOOSTERS:0))
        if(isNew)setWelcomeGift(true)
      }
      return
    }
    commitProgress(addBoosters(markLevel(p,user.uid,level),gained))
    const coinReward=gained*LEVEL_UP_COIN_REWARD
    // Usually lands on the game-over screen, right behind the win reward:
    // let that first flight go before this second burst (from mid-screen).
    // (there the coins leave the experience bar as it bursts, see XpGain)
    earnCoins(coinReward,screen==='gameover'?'[data-xp-bar]':null,{delay:screen==='gameover'?XP_LEVELUP_AT_MS+300:0})
    pushNotification(user.uid,{type:'level_up',level,coins:coinReward,boosters:gained}).catch(()=>{})
  },[stats,progressSyncedFor,user?.uid,myXpBonus])

  // ── The flasks and the dyes of the shop (potions.js) ──
  // Bought with coins, kept in the progress object. A flask is spent by what
  // it changes: the game-over effect below (savoir, fortune, butin,
  // sang-froid), BoosterScreen (chance, transmutation, prudence, through
  // handleUsePotion), streakAdvance (constance), the quests dialog (quête).
  // They belong to an account, like the rewards they act on; a dye is only
  // worn, and a guest may buy one.
  function handleBuyPotion(id){
    const info=potionInfo(id)
    if(!info||!user||!canBuyPotion(progressRef.current.potions,id)||!spendCoins(info.price))return false
    commitProgress(buyPotion(progressRef.current,id))
    haptic('claim')
    return true
  }
  function handleBuyTint(id){
    const info=TINTS.find(t=>t.id===id)
    if(!info||progressRef.current.potions.tints.includes(id)||!spendCoins(info.price))return false
    commitProgress(buyTint(progressRef.current,id))
    haptic('claim')
    return true
  }
  function handleWearTint(id){commitProgress(setTint(progressRef.current,id));haptic('pick')}
  // (the animations: sold and worn like a halo, one of each kind at a time)
  function handleBuyEffect(id){
    const info=effectInfo(id)
    if(!info||progressRef.current.potions.fx.includes(id)||!spendCoins(info.price))return false
    commitProgress(buyEffect(progressRef.current,id))
    haptic('claim')
    return true
  }
  function handleWearEffect(kind,id){commitProgress(setEffect(progressRef.current,kind,id));haptic('pick')}
  function handleUsePotion(id){commitProgress(usePotion(progressRef.current,id))}
  function handleRerollQuest(id){
    if(!user)return
    const out=rerollQuest(progressRef.current,id)
    if(!out.changed)return
    commitProgress(out.p)
    snd('power',soundOnRef.current);haptic('claim')
  }

  useEffect(()=>{gameRef.current=game},[game])
  useEffect(()=>{soundOnRef.current=soundOn;saveSoundPref(soundOn)},[soundOn])
  useEffect(()=>()=>{if(unsubRef.current)unsubRef.current()},[])

  // ── Account ───────────────────────────────────────────────────
  useEffect(()=>onAuthChange(setUser),[])
  // The funnel of the new players (kpi.js): what is counted here is what App
  // alone sees, the rest is counted where it happens (the opening itself: main.jsx).
  useEffect(()=>{if(user)kpi('signup')},[user?.uid])
  useEffect(()=>{if(screen==='account'&&!user)kpi('signup_view')},[screen,user?.uid])
  useEffect(()=>{if(gameMode==='tutorial'&&game?.tutorial&&GUIDE_STEPS[game.tutorial.step]?.kind==='end')kpi('tuto_done')},[gameMode,game?.tutorial?.step])
  // Picks up the result of a signInWithRedirect (standalone/PWA Google login,
  // see firebase.js) that just navigated back into the app — onAuthChange above
  // already updates `user` once Firebase processes it, this just surfaces errors.
  useEffect(()=>{completeRedirectLogin().catch(()=>{})},[])
  // Native only: hide the system status bar once at boot for a chrome-free,
  // fullscreen game feel. Done with SystemBars, the plugin built into Capacitor
  // core, and not @capacitor/status-bar: that plugin's Android code calls
  // Window.setStatusBarColor/getStatusBarColor, which Play Console reports as
  // deprecated edge-to-edge APIs, and hiding the bar was all it was used for
  // (both end up in the same WindowInsetsControllerCompat.hide(statusBars())).
  useEffect(()=>{
    if(Capacitor.isNativePlatform())SystemBars.hide({bar:SystemBarType.StatusBar}).catch(()=>{})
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
      // (what is laid over a screen closes first)
      if(chestReveal){setChestReveal(null);return}
      if(questsOpen){setQuestsOpen(false);return}
      if(screen==='game')return
      if(screen==='menu'){
        const now=Date.now()
        if(now-backPressRef.current<2000){CapacitorApp.exitApp();return}
        backPressRef.current=now
        return
      }
      if(screen==='cgu'||screen==='privacy'){setScreen(user?'account':'menu');return}
      if(screen==='online'){setPendingChallenge(null);setPendingJoinCode(null);setScreen('menu');return}
      if(screen==='deckselect'&&pendingMode==='campaign'){setScreen(stageHome(pendingStage));return}
      if(screen==='gameover'&&matchStage){leaveStage();return}
      setScreen('menu')
    })
    return()=>{subP.then(h=>h.remove())}
  },[screen,user,questsOpen,chestReveal,pendingMode,matchStage])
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
    if(!user){setFriends([]);setFriendRequests([]);setNotifications([]);setTradeOffersSent([]);setIncomingTrades([]);setCorrGames([]);return}
    const unsubCorr=subscribeCorrGames(user.uid,setCorrGames)
    startPresence(user.uid) // (ended by logout itself, while the rules still allow the write)
    const unsubFriends=subscribeFriends(user.uid,setFriends)
    const unsubRequests=subscribeFriendRequests(user.uid,setFriendRequests)
    const unsubNotifs=subscribeNotifications(user.uid,setNotifications)
    const unsubTradesSent=subscribeTradeOffersSent(user.uid,setTradeOffersSent)
    const unsubTradesIn=subscribeTradeOffers(user.uid,setIncomingTrades)
    initPush(user.uid,{onChallengeTap:handleAcceptChallenge,onCorrTap:openCorrList}).catch(()=>{})
    if(Capacitor.isNativePlatform())LocalNotifications.requestPermissions().catch(()=>{})
    return()=>{unsubFriends();unsubRequests();unsubNotifs();unsubTradesSent();unsubTradesIn();unsubCorr()}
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
  // In a browser there is no push: a challenge that arrives while the tab is
  // in the background makes its title alternate, and shows a notification of
  // the system when the player has allowed them (webNotify.js).
  useEffect(()=>{
    if(notifiedIdsRef.current===null){
      notifiedIdsRef.current=new Set(notifications.map(n=>n.id))
      return
    }
    const fresh=notifications.filter(n=>!n.read&&!notifiedIdsRef.current.has(n.id))
    if(fresh.length===0)return
    fresh.forEach(n=>notifiedIdsRef.current.add(n.id))
    if(!Capacitor.isNativePlatform()){
      const duel=fresh.find(n=>challengeFresh(n))
      if(duel){flashTitle(`Défi de ${duel.fromPseudo} !`);webNotify('Défi !',notifText(duel),`challenge-${duel.code}`)}
      return
    }
    if(!_appIsActive)return // backgrounded — FCM's own system notification already covers this
    LocalNotifications.schedule({notifications:fresh.map(n=>({
      id:hashNotifId(n.id),
      title:n.type==='challenge'?'Défi !':'Charta Logica',
      body:t(notifText(n)),
      // (the channel of the challenges, of the highest importance: push.js)
      ...(n.type==='challenge'?{channelId:CHALLENGE_CHANNEL}:{}),
    }))}).catch(()=>{})
  },[notifications])
  // Record win/loss once a match tied to a real opponent (AI or online) ends
  useEffect(()=>{
    if(screen==='gameover'&&game?.winner&&!statsRecordedRef.current){
      statsRecordedRef.current=true
      // myPlayer is null in local hotseat: whoever won, it happened on this phone.
      haptic(game.winner==='draw'?'draw':myPlayer==null||game.winner===myPlayer?'win':'lose')
      // A match by correspondence whose result this player now sees leaves
      // their list, and its room once both have seen it.
      if(game.corr&&roomCode&&user&&gameMode==='online'){removeCorrGame(user.uid,roomCode).catch(()=>{});markCorrSeen(roomCode,myPlayer).catch(()=>{})}
      // The quests of the day and the victory chest (Solo and online, with an
      // account): what the last turn earned, the match itself once it has
      // really been played (a capitulation on the first turns is not a match:
      // MATCH_COUNTS_FROM_TURN), and a win toward the chest.
      if(gameMode!=='local')flushFeats()
      // What the flasks of the shop add to this result (potions.js): each one
      // is spent here, by the thing it changes, and the game-over screen says
      // so (gameOverFlasks).
      const flasks={}
      // An online match that ends on its first turns (matchTooShort) counts
      // for nothing, for either side: no coins, no chest, no experience, no
      // result in the stats. Paid, it let two accounts feed each other one
      // capitulation after the other.
      const short=matchTooShort(gameMode,game)
      // (a match really played counts toward the request for a rating, whatever its mode and its result)
      if(game.turn>=MATCH_COUNTS_FROM_TURN){setRating(ratingAfterMatch(ratingRef.current));kpiMatch()}
      if(user&&gameMode!=='local'){
        const won=game.winner!=='draw'&&(gameMode==='online'?game.winner===myPlayer:game.winner===1)
        let p=progressRef.current
        // (a search for an opponent that ended against the disguised bot is
        // an online match to the player, and to this quest)
        if(game.turn>=MATCH_COUNTS_FROM_TURN){
          p=questEvent(p,'played')
          if(gameMode==='online'||aiFallback)p=questEvent(p,'onlinePlayed')
        }
        if(won&&!short){
          // (butin: this win counts for two toward the victory chest)
          const double=potionCharges(p,'butin')>0
          p=chestOnWin(questEvent(double?usePotion(p,'butin'):p,'won'),undefined,double?2:1)
          if(double)flasks.butin=true
          const me=gameMode==='online'?myPlayer:1
          p=winEvents(game,me,{campaign:gameMode==='ai'&&!!game.campaign,built:isDeckValid(chosenDeck)&&game.challenge?.kind!=='run'}).reduce((q,e)=>questEvent(q,e),p)
        }
        commitProgress(p)
      }
      // A campaign match: its stars (the win and the two goals of the stage,
      // kept from one attempt to the next), and what they pay. The coins join
      // the win reward below, in one flight.
      let campaignCoins=0
      const stage=gameMode==='ai'&&game.campaign?stageById(game.campaign.id):null
      if(stage){
        const won=game.winner===1
        const result={won,turns:Math.max(1,ownTurns(game,1)),lost:Math.max(0,game.campaign.mine-cardCount(game,1)),settled:!!game.settled,feats:{...matchFeatsRef.current}}
        const stars=judge(stage,result)
        const had=stageStars(progressRef.current.campaign,stage.id)
        const rec=record(progressRef.current.campaign,stage.id,stars)
        // The reputation moves with the result (repAfter): it is what arms the
        // opponents to come. A draw leaves it where it is, and so does a match
        // given up on its first turns, which is not a match (as for the
        // quests). A win at a positive reputation pays a bonus, to an account
        // like every reward.
        const repFrom=rec.c.rep
        const repDue=game.winner==='draw'||(!won&&game.turn<MATCH_COUNTS_FROM_TURN)?repFrom:repAfter(repFrom,stars)
        // (sang-froid: a defeat that would take a step off the reputation leaves it)
        const repKept=repDue<repFrom&&potionCharges(progressRef.current,'sangfroid')>0
        const repTo=repKept?repFrom:repDue
        const bonus=won&&user?repBonus(game.campaign.rep):0
        const out=payCampaignDue(setRep(rec.c,repTo))
        campaignCoins=out.coins+bonus
        if(rec.first){kpi('camp_1');if(stage.id===STAGES[4].id)kpi('camp_5')}
        if(rec.first){const after=stageAfter(stage.id);setCampaignFresh({beaten:stage.id,opened:after&&!stageWon(rec.c,after.id)?after.id:null})}
        // (a reward that waited for the login can come with a lost match: paid on its own)
        if(campaignCoins&&!won){earnCoins(campaignCoins,'[data-campaign-result]',{delay:1100});campaignCoins=0}
        const kept=setCampaign(progressRef.current,out.campaign)
        commitProgress(repKept?usePotion(kept,'sangfroid'):kept)
        setCampaignResult({stageId:stage.id,won,had,gained:rec.gained,paid:out.paid,waiting:user?0:dueRewards(out.campaign).length,last:!!epilogueAfter(stage.id),rep:{from:repFrom,to:repTo,kept:repKept},bonus})
      }
      // A match of the challenges (extras.js): the event of the week pays its
      // first win of the week, a floor of the tower the first time it is
      // passed (a defeat sends back to the landing), an opponent of the hard
      // mode its first win. The coins join the win reward below.
      const special=gameMode==='ai'&&game.challenge&&matchStage?.kind===game.challenge.kind?matchStage:null
      // A fight of the Expedition: with or without an account, and a draw is
      // a result too (the road goes on without the spoils).
      if(special&&special.kind==='run'){
        const note=settleRunFight(game,game.winner===1?'won':game.winner==='draw'?'draw':'lost')
        if(note){
          if(note.reward?.boosters)grantBoosters(note.reward.boosters)
          if(note.reward?.coins)campaignCoins+=note.reward.coins
          setChallengeResult(note)
        }
      }
      if(special&&special.kind!=='run'&&user&&game.winner!=='draw'){
        const won=game.winner===1
        let more=progressRef.current.more,reward=null
        const note={kind:special.kind,won}
        if(special.kind==='weekly'&&won){const out=weeklyWin(more,weekNumber());more=out.m;reward=out.reward}
        if(special.kind==='tower'){
          note.floor=more.tower.floor
          if(won){const out=towerWin(more);more=out.m;reward=out.reward}else more=towerLoss(more)
          note.next=more.tower.floor
        }
        if(special.kind==='hard'&&won){const out=hardWin(more,special);more=out.m;reward=out.reward;note.chapter=out.chapter}
        commitProgress(setMore(progressRef.current,more))
        if(reward?.boosters)grantBoosters(reward.boosters)
        if(reward?.coins)campaignCoins+=reward.coins
        setChallengeResult({...note,reward})
      }
      if(user&&!short&&game.winner!=='draw'&&(gameMode==='ai'||gameMode==='adventure'||gameMode==='online')){
        const iWon=gameMode==='online'?game.winner===myPlayer:game.winner===1
        recordGameResult(user.uid,iWon).catch(()=>{})
        // The experience bar of the game-over screen (XpGain): where the
        // account stood and where this result takes it, worked out here
        // rather than waited for from the server.
        // (savoir: the experience of this match once more, kept as a bonus of
        // the account, since the stats themselves belong to the server)
        const xpHad=xpBonus(progressRef.current,user.uid)
        const xpMore=potionCharges(progressRef.current,'savoir')>0?(XP_FLASK_FACTOR-1)*(iWon?XP_PER_WIN:XP_PER_LOSS):0
        if(xpMore){commitProgress(addXpBonus(usePotion(progressRef.current,'savoir'),user.uid,xpMore));flasks.xp=true}
        setGameOverXp({from:computeLevel(stats,xpHad),to:computeLevel({wins:(stats?.wins||0)+(iWon?1:0),gamesPlayed:(stats?.gamesPlayed||0)+1},xpHad+xpMore),boosted:xpMore>0})
        // Online and AI wins carry a coin reward — local hotseat practice matches
        // don't (no single "you" to reward when two people share the screen).
        if(iWon){
          // (a Solo win pays according to the difficulty that was chosen)
          const winCoins=gameMode==='online'?ONLINE_WIN_COIN_REWARD:(aiLevelInfo(game.aiLevel)?.reward??AI_WIN_COIN_REWARD)
          // (fortune: the coins of the win itself once more, not those of the campaign)
          const fortune=potionCharges(progressRef.current,'fortune')>0?(FORTUNE_FLASK_FACTOR-1)*winCoins:0
          if(fortune){commitProgress(usePotion(progressRef.current,'fortune'));flasks.fortune=fortune}
          const reward=winCoins+fortune+campaignCoins
          // Credited now; the coins leave the "+N pièces" line of the
          // GameOverScreen (not rendered yet at this point, hence a selector)
          // once the result has had a moment to sink in.
          earnCoins(reward,'[data-coin-origin="gameover"]',{delay:1100})
          setGameOverCoinsAwarded(reward)
        }
      }
      setGameOverFlasks(Object.keys(flasks).length?flasks:null)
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
    if(screen!=='gameover'){statsRecordedRef.current=false;setGameOverCoinsAwarded(null);setGameOverXp(null);setCampaignResult(null);setChallengeResult(null);setGameOverFlasks(null)}
    // (what an abandoned turn had earned toward the quests does not carry over to the next match)
    if(screen!=='gameover'&&screen!=='game'){turnFeatsRef.current=[];undoFeatsRef.current=0}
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
    // (every screen that is not a match keeps the menu track: one left out of
    // this list, as 'defis' was, cut the music for as long as it was open)
    else if(['menu','rules','online','deckselect','account','booster','deckbuilder','shop','social','campaign','defis','expedition','cgu','privacy'].includes(screen)) startMusic(soundOn, true)
    else stopMusic()
  },[screen,soundOn,gameMode,myPlayer,game?.winner])
  useEffect(()=>()=>stopMusic(),[])
  // Backgrounding the app (native appStateChange, or the tab losing focus on
  // web/PWA) pauses music and suspends the SFX AudioContext instead of
  // leaving them running silently in the background — see pauseMusicForBackground
  // et al. above, which preserve exact playback position rather than restarting.
  useEffect(()=>{
    const onHidden=()=>{pauseMusicForBackground();suspendAudioCtx();setPresenceVisible(false)}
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
      // (the phone changed language meanwhile: the page is drawn again in it,
      // unless a match is on screen, which a reload would lose)
      if(langStale()&&screenNowRef.current!=='game'&&screenNowRef.current!=='loading'){location.reload();return}
      resumeMusicFromBackground();resumeAudioCtx();setPresenceVisible(true)
      refreshProgressRef.current?.()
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
    if((gameMode!=='ai'&&gameMode!=='adventure')||screen!=='game'||!introDone)return
    const g=gameRef.current
    if(!g||g.currentPlayer!==2||g.winner)return
    if(aiTimerRef.current)clearTimeout(aiTimerRef.current)
    aiTimerRef.current=setTimeout(()=>{
      aiTimerRef.current=null
      const current=gameRef.current
      if(!current||current.currentPlayer!==2||current.winner)return
      // A request to end the match is waiting for an answer: nothing is played
      // meanwhile. The bot may also open its turn by asking for one itself.
      if(endRequestPending(current))return
      if(aiWantsToEnd(current)){setGame({...current,endRequest:{by:2,turn:current.turn,status:'pending'}});return}
      // (a plan that fails must not leave the bot on its turn for good: it
      // plays any action that counts, or passes)
      let action
      try{action=computeAIAction(current)}
      catch(e){console.warn('AI plan failed',e);resetAIPlan();action=anyCountedAction(current)||{type:'endTurn'}}
      // The action every turn owes (turnEndBlocker) is planned by the engine.
      // Should it ever hand back an end of turn without one, the bot plays
      // one that counts first rather than break the rule (the engine then
      // plans again from there).
      if(action.type==='endTurn'&&!turnCanEnd(current))action=anyCountedAction(current)||action
      // An end of turn with nothing played is legal when nothing that counts
      // can be played. With a regiment on the board the bot passes, as a
      // player would. With none (cards in hand and nowhere to place them) it
      // has no way back into the match: it capitulates rather than pass forever.
      if(action.type==='endTurn'&&!hasActedThisTurn(current.actionsLeft)&&!current.actionsLeft.done
        &&!current.board.some(row=>row.some(k=>k&&k.owner===2))){
        handleSurrender(2)
        return
      }
      let sfx=soundForAIAction(action,current)
      // Same descriptors as the human path (powers, Rotation and the element
      // card included, which the AI used to play with no animation at all).
      let fx=actionAnim(current,action)
      let newState=applyAIActionDirect(current,action)
      // The chosen action turned out not to be applicable: applyAIActionDirect
      // answers null for a rejected move, but a rejected power or element card
      // comes back as the SAME state object (see applyPowerAction), which
      // setGame treats as "nothing changed" — no re-render, so this effect
      // never ran again and the AI sat on its turn for good. Either way, end
      // the turn properly instead (which also clears the movedThisTurn flags).
      if(!newState||newState===current){
        const pass={type:'endTurn'}
        sfx=null
        fx=actionAnim(current,pass)
        newState=applyAIActionDirect(current,pass)
      }
      // An Encerclement closing at the end of its turn has its own, longer
      // sequence: sound and vibration follow it, and so does the game-over screen.
      // (so does the shorter one of a ring closing on a regiment: playTurnEndFx)
      const winner=checkWin(newState)
      // (the kill that ends the match is played slowed down, see finalBlow)
      if(winner)fx=finalBlow(fx)
      if(!playTurnEndFx(fx,soundOnRef.current,1)&&sfx){snd(sfx,soundOnRef.current);boardHaptic(sfx,fx,1)}
      if(fx)setLastAnim({seq:nextAnimSeq(),...fx})
      // (quest of the day: the bot's regiments the player's Encerclement has just removed)
      countEncircled(fx,1,current)
      // (afterTurn: the quiet rule, checked when the turn has just passed)
      const final=winner?{...newState,winner}:newState.turn!==current.turn?afterTurn(current,newState):newState
      setGame(final)
      if(final.winner)setTimeout(()=>setScreen('gameover'),gameOverDelay(fx,700))
      // (the bot waits for an Encerclement the human has just closed to play out)
    },Math.max(850,animBusyUntilRef.current-Date.now()+250))
    return()=>{if(aiTimerRef.current){clearTimeout(aiTimerRef.current);aiTimerRef.current=null}}
  },[game,gameMode,screen,introDone])
  // ── The idle clock of a live match (IDLE_LIMIT_MS) ──
  // `idleSince` is the moment the game last changed: every action of either
  // side is a change, and what a room carries besides the match (a quick
  // message) is none.
  const idleOn=!!game&&!game.winner&&!game.corr&&screen==='game'&&introDone&&myPlayer!=null&&(gameMode==='online'||aiFallback)
  const idleSeat=idleOn?idleOwing(game):null
  const idleSince=useMemo(()=>Date.now(),[game,idleOn]) // eslint-disable-line react-hooks/exhaustive-deps
  const[idleRetry,setIdleRetry]=useState(0) // claims that the server did not take
  useEffect(()=>{setIdleRetry(0)},[idleSince])
  useEffect(()=>{
    if(!idleOn)return
    const mine=idleSeat===myPlayer
    const due=idleSince+IDLE_LIMIT_MS+(mine?0:IDLE_CLAIM_GRACE_MS+idleRetry*IDLE_RETRY_MS)
    const t=setTimeout(()=>{
      const g=gameRef.current
      if(!g||g.winner)return
      // This player's own clock ran out: the match is given up, as by a capitulation.
      if(mine){
        const f={...g,winner:myPlayer===1?2:1,surrendered:true,idle:true}
        setGame(f);setUndoSnapshot(null)
        if(roomCode){syncOnline(f);endRoomLater()}
        setTimeout(()=>setScreen('gameover'),300)
        return
      }
      const verdict={winner:myPlayer,surrendered:true,idle:true}
      // (the bot that stands in for an opponent: it never waits that long, but a match must not hang on it)
      if(!roomCode){setGame({...g,...verdict});setTimeout(()=>setScreen('gameover'),300);return}
      // The other player's clock ran out and their device said nothing: the
      // match is claimed, if the server holds what this screen shows (the room
      // then hands the result to this screen like any other state). A claim
      // refused twice with nothing new on screen goes by the turn alone.
      const mark=idleMark(g)
      settleRoom(roomCode,s=>idleRetry>=2?s.turn===g.turn&&s.currentPlayer===g.currentPlayer:idleMark(s)===mark,verdict)
        .then(ok=>{if(ok)endRoomLater();else setIdleRetry(n=>n+1)}).catch(()=>setIdleRetry(n=>n+1))
    },Math.max(0,due-Date.now()))
    return()=>clearTimeout(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  },[idleOn,idleSeat,idleSince,idleRetry,myPlayer,roomCode])
  // ── The training match: the master-at-arms plays its turns from the script ──
  // One action of the step at a time (`game.tutorial.act`), with the pictures
  // and sounds of a bot's action; the last one takes the match to the next
  // step. The opening action waits for its sentence to be read, and so does
  // the end of the turn.
  useEffect(()=>{
    if(gameMode!=='tutorial'||screen!=='game')return
    const g=gameRef.current,at=g?.tutorial,step=at&&GUIDE_STEPS[at.step]
    if(!step||step.kind!=='opp'||g.winner||g.currentPlayer!==2)return
    const i=at.act||0,wait=i===0?1500:i>=step.acts.length-1?1700:1000
    const timer=setTimeout(()=>{
      const cur=gameRef.current,now=cur?.tutorial
      if(!now||now.step!==at.step||(now.act||0)!==i||cur.winner||cur.currentPlayer!==2)return
      const action=step.acts[i]
      const next=action?applyAIActionDirect(cur,action):null
      // (a script the rules no longer accept: the match is left rather than stuck)
      if(!next||next===cur){leaveTutorial();return}
      const winner=checkWin(next)
      let fx=actionAnim(cur,action)
      if(winner)fx=finalBlow(fx)
      const sfx=soundForAIAction(action,cur)
      if(!playTurnEndFx(fx,soundOnRef.current,1)&&sfx){snd(sfx,soundOnRef.current);boardHaptic(sfx,fx,1)}
      if(fx)setLastAnim({seq:nextAnimSeq(),...fx})
      if(winner){
        // (the last regiment goes: the sheet comes once the sequence has played)
        setGame({...next,winner,tutorial:{step:now.step,act:i+1}})
        tutorialTimerRef.current=setTimeout(()=>{
          tutorialTimerRef.current=null
          snd('fanfare',soundOnRef.current);haptic('win')
          setGame(x=>x?.tutorial?{...x,tutorial:{step:now.step+1}}:x)
        },gameOverDelay(fx,700))
        return
      }
      setGame({...next,tutorial:i>=step.acts.length-1?{step:now.step+1}:{step:now.step,act:i+1}})
    },Math.max(wait,animBusyUntilRef.current-Date.now()+250))
    return()=>clearTimeout(timer)
  },[game,gameMode,screen]) // eslint-disable-line react-hooks/exhaustive-deps
  // The bot's answer to the human's request to end the match, after a pause.
  useEffect(()=>{
    if((gameMode!=='ai'&&gameMode!=='adventure')||screen!=='game')return
    if(endRequestPending(game)?.by!==1)return
    const t=setTimeout(()=>{
      const current=gameRef.current
      if(endRequestPending(current)?.by===1)resolveEndRequest(current,aiAcceptsEnd(current))
    },1300)
    return()=>clearTimeout(t)
  },[game?.endRequest,gameMode,screen])

  // The room of a match that has just ended stays for a while (a rematch is
  // asked in it) and goes when this player leaves the game-over screen. A
  // match by correspondence keeps its room until both have seen the result
  // (markCorrSeen).
  function endRoomLater(){
    const code=roomCode
    if(!code||gameRef.current?.corr)return
    if(roomEndTimerRef.current)clearTimeout(roomEndTimerRef.current)
    roomEndTimerRef.current=setTimeout(()=>{roomEndTimerRef.current=null;removeRoom(code).catch(()=>{})},REMATCH_WINDOW_MS)
  }
  function leaveRoom(){
    const code=roomCode
    if(!code||gameRef.current?.corr)return
    // (the short wait lets the last state, a capitulation for instance, reach the other side first)
    if(roomEndTimerRef.current){clearTimeout(roomEndTimerRef.current);roomEndTimerRef.current=null;setTimeout(()=>removeRoom(code).catch(()=>{}),1500)}
    else if(gameRef.current?.winner)removeRoom(code).catch(()=>{})
  }
  function noteRoomExtra(data){
    rematchHandsRef.current=data.rematch||null
    const next={emotes:data.emotes||null,rematch:data.rematch?{1:!!data.rematch[1],2:!!data.rematch[2]}:null,round:data.round||0,gone:false}
    setRoomExtra(prev=>JSON.stringify(prev)===JSON.stringify(next)?prev:next)
  }
  function handleEmote(id){
    if(!roomCode||myPlayer==null)return
    const now=Date.now()
    if(now-lastEmoteRef.current<EMOTE_GAP_MS)return
    lastEmoteRef.current=now
    // (shown at once on this side; the room's own echo carries the same entry)
    setRoomExtra(x=>({...x,emotes:{...(x.emotes||{}),[myPlayer]:{id,at:now}}}))
    sendEmote(roomCode,myPlayer,id).catch(()=>{})
  }
  // "Revanche": each side writes the hand it started with in the room; once
  // both have, the host deals a new match there (the effect below) and both
  // screens start over on the room's new `round` (handleOnlineStart).
  function handleAskRematch(){
    if(!roomCode||myPlayer==null||!startHandRef.current)return
    setRoomExtra(x=>({...x,rematch:{...(x.rematch||{}),[myPlayer]:true}}))
    askRematch(roomCode,myPlayer,startHandRef.current).catch(()=>setRoomExtra(x=>({...x,gone:true})))
  }
  useEffect(()=>{
    if(screen!=='gameover'||gameMode!=='online'||myPlayer!==1||!roomCode)return
    const asked=rematchHandsRef.current
    if(!roomExtra.rematch?.[1]||!roomExtra.rematch?.[2]||!asked?.[1]?.hand||!asked?.[2]?.hand)return
    const hand=h=>Array.isArray(h)?h:Object.values(h||{})
    const g=newGame(null,null,ownedSkins)
    g.players={1:{hand:hand(asked[1].hand)},2:{hand:hand(asked[2].hand)}}
    const kept=startPowersRef.current
    if(kept&&validPowers(kept[1])&&validPowers(kept[2]))g.powerCardHand={1:[...kept[1]],2:[...kept[2]]}
    startRematch(roomCode,g,(roomExtra.round||0)+1).catch(()=>setRoomExtra(x=>({...x,gone:true})))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  },[roomExtra.rematch?.[1],roomExtra.rematch?.[2],screen])
  const otherSeat=myPlayer===1?2:1
  const rematchState=!(gameMode==='online'&&roomCode&&game&&!game.corr&&myPlayer!=null)?null
    :roomExtra.rematch?.[myPlayer]?(roomExtra.rematch?.[otherSeat]?'starting':roomExtra.gone?'gone':'asked')
    :roomExtra.gone?'gone':roomExtra.rematch?.[otherSeat]?'invited':'idle'

  // ── Matches by correspondence ──
  // The opponent is told that it is their move: they may not have the game
  // open (functions/index.js makes a push of this notification).
  function notifyCorr(g){
    const opp=opponentRef.current
    if(!g?.corr||!user||!opp?.uid||!roomCode)return
    pushNotification(opp.uid,{type:'corr_turn',fromUid:user.uid,fromPseudo:user.displayName,code:roomCode}).catch(()=>{})
  }
  function openCorrList(){
    closeNotifPopin()
    setSocialTab('games');setScreen('social')
  }
  function handleCorrFriend(friend){
    setPendingChallenge({uid:friend.uid,pseudo:friend.pseudo,corr:true})
    setPendingJoinCode(null)
    goToDeckSelect('online')
  }
  // A row of the list: the invitation is accepted like a challenge (a deck,
  // then the room is joined), a match under way is opened on the seat this
  // player holds in it.
  function handleOpenCorr(entry){
    if(!user)return
    const room=corrRooms[entry.code]
    if(!room||!room.state){removeCorrGame(user.uid,entry.code).catch(()=>{});return}
    const seat=room.hostUid===user.uid?1:2
    if(!room.player2Joined){if(seat===2)handleAcceptChallenge(entry.code);return}
    handleOnlineStart(room.state,entry.code,seat,{uid:entry.withUid,pseudo:entry.withPseudo})
  }
  function handleDeclineCorr(entry){
    if(!user)return
    declineChallenge(entry.code).catch(()=>{})
    removeCorrGame(user.uid,entry.code).catch(()=>{})
  }
  // An invitation taken back by the one who sent it, or the entry of a match
  // that is no more.
  function handleRemoveCorr(entry){
    if(!user)return
    const room=corrRooms[entry.code]
    if(room&&room.hostUid===user.uid&&!room.player2Joined)removeRoom(entry.code).catch(()=>{})
    removeCorrGame(user.uid,entry.code).catch(()=>{})
  }
  // The other side has kept the hand for CORR_CLAIM_MS: the match is won.
  function handleClaimCorr(entry){
    if(!user)return
    const room=corrRooms[entry.code]
    if(!room?.state||room.state.winner||!room.player2Joined)return
    const seat=room.hostUid===user.uid?1:2
    if(corrStatus(room,user.uid)!=='theirs'||Date.now()-corrSince(room)<CORR_CLAIM_MS)return
    pushState(entry.code,{...room.state,winner:seat,surrendered:true,expired:true}).catch(()=>{})
  }

  function syncOnline(g){
    ignoreNextRef.current=true
    pushState(roomCode,g).then(()=>setSyncError(null)).catch(e=>{console.warn(e);setSyncError(e?.message||'Échec de synchronisation')})
  }

  // ── Action handler ───────────────────────────────────────────
  // Returns true when the drop was a legal action and has been played; every
  // refusal returns undefined, which GameScreen answers with the 'invalid'
  // haptic so a rejected drop is felt rather than just silently ignored.
  function handleAction({drag,targetR,targetC}){
    if(!game||endRequestPending(game))return
    if(myPlayer!=null&&myPlayer!==game.currentPlayer)return // not this client's turn — reject even if the UI somehow allowed the drag
    if(gameMode==='tutorial'){
      const to=[targetR,targetC]
      if(guideRefuses(game,drag.from==='hand'?{type:'place',hand:drag.handIdx,to}:{type:game.board[targetR]?.[targetC]?'attack':'move',from:[drag.r,drag.c],to}))return
    }
    // `fx` is the action's animation descriptor (see actionAnim), always built
    // from `game`, the state BEFORE the action; it doubles as "an action was
    // actually taken" further down.
    let g=game;const cp=g.currentPlayer,al=g.actionsLeft;let fx=null,sfx=null
    const feats=[] // what this action is worth to the quests of the day (see noteFeats)
    if(drag.from==='hand'){
      if(al.placement<=0||drag.player!==cp)return
      if(isCellBlocked(g,targetR,targetC)||!inZone(targetR,cp)||g.board[targetR][targetC])return
      const hand=[...g.players[cp].hand];const card=hand[drag.handIdx];if(!card)return
      if(g.adventureMode&&!elementAllows(g,targetR,targetC,card.element))return
      hand.splice(drag.handIdx,1);const nb=g.board.map(r=>[...r]);nb[targetR][targetC]=card
      g={...g,board:nb,players:{...g.players,[cp]:{...g.players[cp],hand}},actionsLeft:{...al,placement:al.placement-1}}
      feats.push('place')
      sfx='place-'+cardTier(card);snd(sfx,soundOn);fx=actionAnim(game,{type:'place',cardIdx:drag.handIdx,r:targetR,c:targetC})
    }else if(drag.from==='board'){
      const{r:fr,c:fc}=drag;const moving=g.board[fr][fc]
      if(!moving||moving.owner!==cp)return
      const target=g.board[targetR][targetC]
      if(target){
        if(al.attack<=0||target.owner===cp||!isCardinal(fr,fc,targetR,targetC))return
        const{bySupport}=analyzeAttack(g,fr,fc,targetR,targetC)
        const{newBoard,aDead,dDead}=doAttack(g.board,fr,fc,targetR,targetC)
        g={...g,board:newBoard,actionsLeft:{...al,attack:al.attack-1}}
        feats.push('attack')
        if(dDead)feats.push('kill',...(bySupport?['supportKill']:[]))
        sfx=aDead||dDead?'destroy':'attack';snd(sfx,soundOn)
        fx=actionAnim(game,{type:'attack',ar:fr,ac:fc,dr:targetR,dc:targetC})
      }else{
        if(al.moves<=0||isCellBlocked(g,targetR,targetC)||!isAdjacent(fr,fc,targetR,targetC))return
        if(moving.movedThisTurn)return  // this regiment already moved/pivoted this turn
        if(isEncircled(g,fr,fc))return  // encircled: it can pivot and attack, not move (GameScreen says why)
        if(g.adventureMode&&!elementAllows(g,targetR,targetC,moving.element))return
        const nb=g.board.map(r=>[...r]);nb[targetR][targetC]={...moving,movedThisTurn:true};nb[fr][fc]=null
        g={...g,board:nb,actionsLeft:{...al,moves:al.moves-1,done:true}};sfx='move';snd(sfx,soundOn);fx=actionAnim(game,{type:'move',fr,fc,tr:targetR,tc:targetC})
        feats.push('move')
      }
    }
    const winner=checkWin(g)
    if(fx){
      // (the kill that ends the match is played slowed down, see finalBlow)
      if(winner)fx=finalBlow(fx)
      markUndo(game)
      noteFeats(feats)
      setLastAnim({seq:nextAnimSeq(),...fx})
      g=guideNext({...g,lastActionAnim:{...fx,sfx,seq:Date.now()+Math.random()}})
      boardHaptic(sfx,fx,myPlayer)
    }
    if(winner){
      const f={...g,winner};setGame(f)
      if(roomCode){syncOnline(f);endRoomLater();notifyCorr(f)}
      if(!practice)setTimeout(()=>setScreen('gameover'),gameOverDelay(fx))
    }else{setGame(g);if(roomCode)syncOnline(g)}
    return !!fx
  }

  function handlePowerAction(type,r,c,tr,tc){
    if(!game||endRequestPending(game))return
    if(myPlayer!=null&&myPlayer!==game.currentPlayer)return
    if(guideRefuses(game,{type:'power',power:type,at:[r,c]}))return
    // The sound for the acting player is played client-side in GameScreen
    // (handleCellClick); the animation goes through lastAnim like every other
    // action, and the same descriptor is synced to the opponent.
    let g=applyPowerAction(game,type,r,c,tr,tc)
    if(g===game)return // rejected (invalid target/hand) — applyPowerAction returns the same reference unchanged
    g=guideNext(g)
    markUndo(game)
    noteFeats(type==='block'?['power','block']:['power'])
    const fx=actionAnim(game,{type:'power',powerType:type,r,c,tr,tc})
    if(fx){
      setLastAnim({seq:nextAnimSeq(),...fx})
      g={...g,lastActionAnim:{...fx,sfx:'power',seq:Date.now()+Math.random()}}
    }
    haptic('power')
    const winner=checkWin(g)
    if(winner){const f={...g,winner};setGame(f);if(roomCode){syncOnline(f);endRoomLater();notifyCorr(f)}if(!practice)setTimeout(()=>setScreen('gameover'),650)}
    else{setGame(g);if(roomCode)syncOnline(g)}
  }

  // Pivot a regiment in place (quarter-turn). Spends one of the turn's moves and
  // locks that regiment from moving again, but it can still attack afterwards.
  // Can't kill anyone, so no win check needed.
  function handlePivot(r,c,dir){
    if(!game||endRequestPending(game))return
    if(myPlayer!=null&&myPlayer!==game.currentPlayer)return
    if(guideRefuses(game,{type:'pivot',at:[r,c],dir}))return
    let g=applyPivot(game,r,c,dir)
    if(g===game)return // rejected (not owner / no moves left / already moved)
    g=guideNext(g)
    markUndo(game)
    noteFeats(['pivot'])
    const fx=actionAnim(game,{type:'pivot',r,c,dir})
    g={...g,lastActionAnim:{...fx,sfx:'move',seq:Date.now()+Math.random()}}
    setLastAnim({seq:nextAnimSeq(),...fx})
    snd('move',soundOn);haptic('move')
    setGame(g);if(roomCode)syncOnline(g)
  }

  // Mode Aventure only: covers a whole row/column with the current free
  // per-turn element card. Free like the power actions above — doesn't touch
  // actionsLeft — and, like them, only ever affects FUTURE placements in
  // those cells, never a card already sitting there.
  function handleElementAction(axis,index){
    if(!game||!game.adventureMode||endRequestPending(game))return
    if(myPlayer!=null&&myPlayer!==game.currentPlayer)return
    const g=applyElementAction(game,axis,index)
    if(g===game)return
    markUndo(game)
    const fx=actionAnim(game,{type:'element',axis,index})
    setLastAnim({seq:nextAnimSeq(),...fx})
    const withAnim={...g,lastActionAnim:{...fx,sfx:'power',seq:Date.now()+Math.random()}}
    setGame(withAnim);if(roomCode)syncOnline(withAnim)
  }

  // Reverts to the state saved just before the acting player's own last
  // action (see handleAction/handlePowerAction) — a single level, cleared the
  // moment a new action is taken or the turn ends, so it only ever undoes
  // whatever was done most recently this turn, never reaching further back.
  function handleUndo(){
    if(!undoSnapshot||endRequestPending(game))return
    if(myPlayer!=null&&myPlayer!==undoSnapshot.currentPlayer)return
    // The snapshot still carries the animation of the action BEFORE the one
    // being undone (with that action's own seq): pushed as-is, the opponent's
    // client saw a "new" seq and replayed that older animation and its sound
    // over the reverted board. An undo is silent: sync it with no animation.
    const{lastActionAnim:_stale,...snapshot}=undoSnapshot
    // A request made (and refused) since the snapshot is not an action to take
    // back: it stays asked, and the quiet rule it armed stays armed.
    const restored={...snapshot,
      ...(game.endRequest?{endRequest:game.endRequest}:{}),
      ...(game.endRefusedTurn!=null?{endRefusedTurn:game.endRefusedTurn}:{})}
    setLastAnim(null)
    setGame(restored)
    if(roomCode)syncOnline(restored)
    setUndoSnapshot(null)
    // (what the action taken back was worth to the quests goes with it)
    turnFeatsRef.current.length=Math.min(turnFeatsRef.current.length,undoFeatsRef.current)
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
    if(roomCode){syncOnline(f);endRoomLater();notifyCorr(f)}
    return f
  }

  function handleSurrender(losingPlayer){
    if(!surrenderGame(losingPlayer))return
    setTimeout(()=>setScreen('gameover'),300)
  }

  // Menu button clicked mid-game (see GameScreen's confirmQuit dialog): counts
  // as a capitulation, then closes the session straight back to the menu
  // instead of passing through the GameOverScreen — the player already chose
  // to leave, so bookkeeping (stats/notification) is recorded directly here.
  function handleQuitGame(){
    if(game&&!game.winner){
      surrenderGame(myPlayer??game.currentPlayer)
      // (a floor of the tower left by the menu is a floor lost)
      if(user&&game.challenge?.kind==='tower')commitProgress(setMore(progressRef.current,towerLoss(progressRef.current.more)))
      // (and a fight of the Expedition a fight lost)
      if(game.challenge?.kind==='run')settleRunFight(null,'lost')
      if(user&&(gameMode==='ai'||gameMode==='adventure'||gameMode==='online'))recordGameResult(user.uid,false).catch(()=>{})
      if(user&&gameMode==='online'){
        pushNotification(user.uid,{type:'match_result',result:'loss',opponentUid:opponentRef.current?.uid||null,opponentPseudo:opponentRef.current?.pseudo||'Adversaire'}).catch(()=>{})
      }
    }
    closeGame()
  }

  function handleEndTurn(){
    if(!game||!turnCanEnd(game)||endRequestPending(game))return
    if(myPlayer!=null&&myPlayer!==game.currentPlayer)return
    if(guideRefuses(game,{type:'endTurn'}))return
    const next=game.currentPlayer===1?2:1
    // Resolve encirclement against the finished board before flipping the turn
    // (this player's own marked regiments that are still shut are removed, the
    // opponent's shut ones are marked); animate both.
    const fx=actionAnim(game,{type:'endTurn'})
    const afterEnc=applyEncirclement(game)
    const g={...afterEnc,board:clearMoveFlags(afterEnc.board,game.currentPlayer),currentPlayer:next,actionsLeft:{...FRESH_ACTIONS},turn:game.turn+1,
      ...(game.adventureMode?{elementCard:randomElement()}:{})}
    if(g.tutorial)g.tutorial={step:g.tutorial.step+1}
    // (the only animations an end of turn carries are those of an Encerclement)
    const boxed=isEncirclement(fx)
    if(fx){
      setLastAnim({seq:nextAnimSeq(),...fx})
      g.lastActionAnim={...fx,sfx:boxed?'destroy':'power',seq:Date.now()+Math.random()}
      // The sequence, then the "whose turn" banner GameScreen holds back until
      // it is over (about a second): the bot plays once both are done.
      animBusyUntilRef.current=Date.now()+playTurnEndFx(fx,soundOn,myPlayer)+600
    }
    const winner=checkWin(g)
    // No elimination: the quiet rule may still end the match here (afterTurn).
    const f=winner?{...g,winner}:afterTurn(game,g)
    // (a match by correspondence: when the hand changed sides, see CORR_CLAIM_MS)
    if(f.corr)f.turnAt=Date.now()
    setGame(f)
    if(roomCode){syncOnline(f);notifyCorr(f)}
    if(f.winner){
      if(roomCode)endRoomLater()
      if(!practice)setTimeout(()=>setScreen('gameover'),boxed?ENCIRCLE_MS+150:650)
    }
    setUndoSnapshot(null)
    // The turn is over and nothing of it can be taken back any more: what it
    // was worth to the quests of the day is counted now.
    flushFeats()
  }

  // ── End by agreement (see endRequestPending & co. next to checkWin) ──
  function commitEndRequest(g){setGame(g);if(roomCode)syncOnline(g)}
  // Asked by the player whose turn it is, once per turn.
  function handleRequestEnd(){
    if(!game||endRequestPending(game)||!canRequestEnd(game))return
    if(myPlayer!=null&&myPlayer!==game.currentPlayer)return
    commitEndRequest({...game,endRequest:{by:game.currentPlayer,turn:game.turn,status:'pending'}})
    notifyCorr(game)
  }
  // Taken back by the one who asked, before any answer.
  function handleCancelEnd(){
    const req=endRequestPending(game)
    if(!req||(myPlayer!=null&&myPlayer!==req.by))return
    commitEndRequest({...game,endRequest:{...req,status:'cancelled'}})
  }
  // The answer. Accepted: the match stops, decided on the regiments left.
  // Refused: play goes on and the quiet rule is armed (if it wasn't already).
  function resolveEndRequest(g,accept){
    notifyCorr(g)
    if(!accept){
      commitEndRequest({...g,endRequest:{...g.endRequest,status:'refused'},endRefusedTurn:g.endRefusedTurn??g.turn})
      return
    }
    commitEndRequest(settleByCards(g,'agreed'))
    if(roomCode)endRoomLater()
    setTimeout(()=>setScreen('gameover'),400)
  }
  function handleAnswerEnd(accept){
    const req=endRequestPending(game)
    if(!req||(myPlayer!=null&&myPlayer===req.by))return // nobody answers their own request
    resolveEndRequest(game,accept)
  }

  // `stage`: a campaign opponent (mode 'ai'), which gives Player 2 its name,
  // level, style, deck and action cards.
  function startGame(mode,deck=chosenDeck,stage=null){
    // (a campaign match is played with a deck the player built: deckRequired;
    // a fight of the Expedition with the troop of its run, stage.hand)
    if(stage&&stage.kind!=='run'&&!isDeckValid(deck)){setPendingStage(stage);goToDeckSelect('campaign');return}
    if(aiTimerRef.current){clearTimeout(aiTimerRef.current);aiTimerRef.current=null}
    setMatchStage(stage)
    matchFeatsRef.current={}
    const p1Deck=deck,p2Deck=mode==='local'?deck:null
    // Clear any leftover animation from a PREVIOUS match — otherwise a match that
    // ended on a kill (e.g. two cards dying at once) replays that same explosion
    // on the fresh board the instant the new GameScreen mounts, before anyone
    // has acted.
    setLastAnim(null)
    setUndoSnapshot(null)
    setAiFallback(false)
    opponentRef.current=stage?{pseudo:stage.name}:null // (null also clears the disguise identity of a previous online-fallback match)
    // Aventure is always solo vs the AI, same as 'ai' — it just also turns on
    // the elemental placement rules inside newGame.
    // The dye is the player's own: none on a shared screen, which has no "you".
    const solo=mode==='ai'||mode==='adventure'
    setIntroDone(false)
    setGameMode(mode);setRoomCode(null);setMyPlayer(solo?1:null);setGame(newGame(p1Deck,p2Deck,ownedSkins,mode==='adventure',null,solo?aiLevel:null,stage&&(stage.kind?stage:adaptStage(stage,progressRef.current.campaign.rep)),
      {look:solo?wornLook(progressRef.current.potions):null}));setScreen('loading')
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
    setMatchStage(null);matchFeatsRef.current={}
    haptic('match') // same cue as a real opponent being found (see handleOnlineStart)
    opponentRef.current={pseudo:AI_FAKE_NAMES[Math.floor(Math.random()*AI_FAKE_NAMES.length)]}
    const personality=AI_PERSONALITIES[Math.floor(Math.random()*AI_PERSONALITIES.length)]
    setGameMode('ai');setRoomCode(null);setMyPlayer(1)
    setIntroDone(false)
    setGame(newGame(chosenDeck,null,ownedSkins,false,personality.key,null,null,{look:wornLook(progressRef.current.potions)}))
    setScreen('loading')
  }
  // ── The training match (tutorial.js) ──
  // Offered once on the menu (TutorialWelcome), and again from the rules. It
  // is its own kind of match (gameMode 'tutorial', `game.tutorial`): the
  // player opens it, the master-at-arms answers from a script (the effect next
  // to the bot's loop), and it ends on its own sheet (TutorialEnd).
  function dismissTutorial(){saveTutorialSeen();setTutorialSeen(true)}
  function skipTutorial(){kpi('tuto_skip');dismissTutorial()}
  function startTutorial(){
    kpi('tuto_start')
    if(aiTimerRef.current){clearTimeout(aiTimerRef.current);aiTimerRef.current=null}
    if(tutorialTimerRef.current){clearTimeout(tutorialTimerRef.current);tutorialTimerRef.current=null}
    dismissTutorial()
    setMatchStage(null);matchFeatsRef.current={};turnFeatsRef.current=[]
    setLastAnim(null);setUndoSnapshot(null);setAiFallback(false)
    opponentRef.current={pseudo:TUTOR.name}
    setIntroDone(true)
    setGameMode('tutorial');setRoomCode(null);setMyPlayer(1);setGame(tutorialGame())
    setScreen('loading')
  }
  function leaveTutorial(){
    if(tutorialTimerRef.current){clearTimeout(tutorialTimerRef.current);tutorialTimerRef.current=null}
    closeGame()
  }
  // (a step that is only read: its button goes on)
  function handleGuideNext(){
    setGame(g=>g?.tutorial&&GUIDE_STEPS[g.tutorial.step]?.kind==='read'?guideNext(g):g)
  }

  function goToDeckSelect(mode){setPendingMode(mode);setScreen('deckselect')}
  function handleDeckChosen(deck){
    if(deckRequired(pendingMode)&&!isDeckValid(deck))return
    setChosenDeck(deck)
    if(pendingMode==='online')setScreen('online')
    else if(pendingMode==='campaign')startGame('ai',deck,pendingStage)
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
  // A challenge answered from its invitation or from the list of
  // notifications: either way its notification has done its work and goes.
  // Declining tells the friend who waits (declineChallenge writes it in the
  // room); a challenge that is gone only needs to stop being offered.
  function settleChallenge(n){
    setHandledChallenges(list=>list.includes(n.id)?list:[...list,n.id])
    if(user)removeNotification(user.uid,n.id).catch(()=>{})
  }
  function handleChallengeAnswer(n,accept){
    settleChallenge(n)
    if(accept)handleAcceptChallenge(n.code)
    else{declineChallenge(n.code).catch(()=>{});haptic('pick')}
  }
  // (resolves to the uid the request went to: the friends screen keeps the
  // requests it sent)
  async function handleSendFriendRequest(toPseudo){
    return await sendFriendRequest(user.uid,user.displayName,toPseudo)
  }
  async function handleCancelFriendRequest(toUid){await cancelFriendRequest(user.uid,toUid)}
  async function handleRemoveFriend(friendUid){await removeFriend(user.uid,friendUid)}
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
  function handleRespondTradeOffer(tradeId,accept,seen){
    if(!user)return
    // (an acceptance waits for its answer: the dialog says when the offer is
    // no longer the one that was read)
    const sent=respondTradeOffer(user.uid,tradeId,accept,seen)
    const answered=sent.then(()=>true,e=>{console.warn('respondTradeOffer failed',e);return false})
    // Resyncing coins/collection happens reactively once incomingTrades shows
    // this trade actually resolved (see the effect watching it below) rather
    // than on a fixed delay here — resolveTrade is a Cloud Function that can
    // take longer than any fixed guess, especially cold-started.
    // The trade_offer notification has no purpose once acted on — without this
    // it keeps sitting in the mailbox with its Accepter/Refuser action still
    // showing, and tapping it again tries to answer an offer that's already
    // resolved (harmlessly rejected by the rules' pending-only check, but
    // confusing — this is the "il apparaît toujours dans les notifications" bug).
    // (once the answer has gone through: an offer that changed stays listed)
    answered.then(ok=>{if(ok)notifications.filter(n=>n.type==='trade_offer'&&n.tradeId===tradeId)
      .forEach(n=>removeNotification(user.uid,n.id).catch(()=>{}))})
    return sent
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

  // `round`: the number of the match in this room (a rematch raises it).
  function handleOnlineStart(state,code,player,opponent,round=0){
    kpi('online_1')
    if(roomEndTimerRef.current){clearTimeout(roomEndTimerRef.current);roomEndTimerRef.current=null}
    roomRoundRef.current=round
    roomSigRef.current=null
    rematchHandsRef.current=null
    setRoomExtra({round})
    // (the hand this player starts with is what a rematch would be played with)
    startHandRef.current=state&&!state.corr?JSON.parse(JSON.stringify(state.players?.[player]?.hand||[])):null
    startPowersRef.current=state&&!state.corr&&state.turn===1?{1:[...(state.powerCardHand?.[1]||[])],2:[...(state.powerCardHand?.[2]||[])]}:null
    setLastAnim(null) // don't replay the previous match's death animation on the new board
    setUndoSnapshot(null)
    setAiFallback(false)
    haptic('match') // the wait is over: felt even with the phone face down on the table
    setMatchStage(null);matchFeatsRef.current={}
    setIntroDone(false)
    setGameMode('online');setRoomCode(code);setMyPlayer(player);setGame(state);setScreen('loading');setSyncError(null)
    setPendingChallenge(null);setPendingJoinCode(null)
    opponentRef.current=opponent||null
    remoteAnimSeqRef.current=state?.lastActionAnim?.seq??null
    if(unsubRef.current){unsubRef.current();unsubRef.current=null}
    unsubRef.current=subscribeRoom(code,data=>{
      // A matchmaking host starts the match before its guest has joined the
      // room, so it has no opponent identity yet (see handleMatchmaking): pick
      // it up here as soon as the room carries it. Without this the host's
      // screen and match history only ever said "Adversaire".
      if(!opponentRef.current&&player===1&&data.guestUid)opponentRef.current={uid:data.guestUid,pseudo:data.guestPseudo}
      // A rematch has begun in this room (startRematch raised `round`): both
      // screens start over on the state it was dealt with.
      if((data.round||0)!==roomRoundRef.current&&data.state&&!data.state.winner){
        const next=data.round||0
        roomRoundRef.current=next
        ignoreNextRef.current=false
        setTimeout(()=>handleOnlineStart(data.state,code,player,opponentRef.current,next),0)
        return
      }
      noteRoomExtra(data)
      // Only what the room carries besides the match has changed (a quick
      // message, a rematch asked): the game itself is left alone. Handled
      // again, a finished match sent this screen back to its game-over a
      // second time, over the rematch that had just begun.
      const sig=data.state?JSON.stringify(data.state):''
      if(sig===roomSigRef.current)return
      roomSigRef.current=sig
      if(ignoreNextRef.current){ignoreNextRef.current=false;return}
      if(!data.state)return
      const incoming=data.state
      const remoteAnim=incoming.lastActionAnim
      let boxed=false,slow=false // the opponent has just closed an Encerclement, or struck the blow that ends the match (longer sequences)
      if(remoteAnim&&remoteAnim.seq!==remoteAnimSeqRef.current){
        remoteAnimSeqRef.current=remoteAnim.seq
        // Firebase RTDB doesn't always round-trip small arrays as real arrays
        const cells=Array.isArray(remoteAnim.cells)?remoteAnim.cells:Object.values(remoteAnim.cells||{})
        // (`shout` and `final` are the feats GameScreen announces, see finalBlow)
        setLastAnim({seq:nextAnimSeq(),cells,violent:!!remoteAnim.violent,...(remoteAnim.shout?{shout:remoteAnim.shout}:{}),...(remoteAnim.final?{final:true}:{})})
        boxed=isEncirclement({cells})
        slow=!boxed&&!!remoteAnim.final
        // (quest of the day: the opponent's regiments this player's Encerclement has just removed)
        countEncircled({cells},player,gameRef.current)
        if(!playTurnEndFx({cells},soundOnRef.current,player)&&remoteAnim.sfx){snd(remoteAnim.sfx,soundOnRef.current);boardHaptic(remoteAnim.sfx,{cells},player)}
      }
      setGame(incoming)
      if(incoming.winner)setTimeout(()=>setScreen('gameover'),boxed?ENCIRCLE_MS+150:slow?FINAL_BLOW_MS:650)
    },e=>{console.warn(e);setSyncError(e?.message||'Connexion perdue avec la partie en ligne')},
    // (the room is gone: the other player has left the game-over screen)
    ()=>setRoomExtra(x=>x.gone?x:{...x,gone:true}))
  }

  function closeGame(){
    if(aiTimerRef.current){clearTimeout(aiTimerRef.current);aiTimerRef.current=null}
    leaveRoom()
    if(unsubRef.current){unsubRef.current();unsubRef.current=null}
    // (a campaign match goes back to its ladder)
    leaveStage()
  }
  // "Rejouer" after an online match goes back to the lobby to find or create a
  // new room. It used to call startGame('online'), which builds a room-less
  // local board still labelled online: no opponent on the other end, nobody
  // able to play Player 2, and a loss recorded once the player gave up on it.
  function handleOnlineReplay(){
    leaveRoom()
    if(unsubRef.current){unsubRef.current();unsubRef.current=null}
    // (a match by correspondence goes back to the list of them)
    if(gameRef.current?.corr){setRoomCode(null);setSyncError(null);openCorrList();return}
    setRoomCode(null);setSyncError(null)
    setPendingChallenge(null);setPendingJoinCode(null)
    setScreen('online')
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
    commitProgress(freshProgress())
    setCoins(0);setOwnedSkins([])
    setUser(null)
    setScreen('menu')
  }

  // App-boot preload — menu backgrounds, every match image and the menu track,
  // so the very first screen never pops in silently/blank.
  // (the day or the week may have turned since the object was last written)
  const prog=rollOver(progress)
  // The plank of the challenges on the menu: what waits there today.
  const weekNow=weekNumber(),achDue=user?achDueCount(prog.more,achSeed(stats,prog.campaign)):0
  screenNowRef.current=screen
  // The step of the training match being played, as GameScreen takes it. On
  // the last one the panel keeps what the step before said, under the sheet.
  const guideAt=gameMode==='tutorial'&&game?.tutorial?game.tutorial.step:-1
  const guideStep=guideAt>=0?GUIDE_STEPS[guideAt]:null
  const guideNow=!guideStep?null:{...(guideStep.kind==='end'?{...GUIDE_STEPS[guideAt-1],kind:'end'}:guideStep),n:guideAt,total:GUIDE_STEPS.length-1,
    allows:a=>guideAllows(guideStep,a),onNext:handleGuideNext,onSkip:leaveTutorial}
  const dayNow=dayNumber(),puzzleNow=puzzleOfDay(dayNow)
  const puzzleCard=user&&puzzleNow?{solved:puzzleSolvedToday(prog.more,dayNow),tries:puzzleTriesToday(prog.more,dayNow),streak:puzzleStreak(prog.more,dayNow),
    goal:puzzleGoalText(puzzleNow),level:puzzleNow.level}:null
  const challengesDue=user?challengesWaiting(prog.more,stats,prog.campaign,!!puzzleCard&&!puzzleCard.solved):0
  const challengeDesc=!user?'Problème du jour, événement de la semaine, tour sans fin, succès'
    :[puzzleCard&&!puzzleCard.solved&&'Problème du jour',!weeklyWon(prog.more,weekNow)&&`Cette semaine : ${weeklyEvent(weekNow).name}`,achDue>0&&`${achDue} succès à récupérer`].filter(Boolean).join(' · ')||`Tour : étage ${prog.more.tower.floor} · ${achPaidCount(prog.more)}/${ACHIEVEMENTS.length*3} succès`
  if(!booted)return <LoadingScreen onDone={()=>setBooted(true)} images={BOOT_IMAGES} audio={BOOT_AUDIO} sfx={BOOT_SFX} title="Chargement de Charta Logica…" minDelayMs={800}/>

  return(
    <>
      <EmblemDefs/>
      <SoundToggle enabled={soundOn} onToggle={()=>setSoundOn(v=>!v)}/>
      {screen!=='game'&&<NotificationBell count={unreadCount} onClick={openNotifPopin}/>}
      {challengeInvite&&<ChallengeInvite key={challengeInvite.id} notif={challengeInvite} soundEnabled={soundOn}
        onAccept={()=>handleChallengeAnswer(challengeInvite,true)} onDecline={()=>handleChallengeAnswer(challengeInvite,false)} onGone={settleChallenge}/>}
      {notifPopinOpen&&<NotificationsPopin notifications={notifications} onClose={closeNotifPopin} onAcceptChallenge={n=>handleChallengeAnswer(n,true)} onDeclineChallenge={n=>handleChallengeAnswer(n,false)} onOpenBooster={()=>{closeNotifPopin();setScreen('booster')}} onViewIncomingTrade={handleViewIncomingTrade} onNavigate={type=>{if(type==='corr_invite'||type==='corr_turn')openCorrList();else if(type==='friend_request'||type==='friend_accept'||type==='trade_accepted'||type==='trade_declined')setScreen('social');else if(type==='match_result')setScreen('account')}}/>}
      {viewingIncomingTrade&&<TradeDetailModal trade={viewingIncomingTrade} direction="incoming" onClose={()=>setViewingIncomingTrade(null)}
        onAccept={(id,seen)=>handleRespondTradeOffer(id,true,seen)} onDecline={id=>handleRespondTradeOffer(id,false)}/>}
      {viewingOutgoingTrade&&<TradeDetailModal trade={viewingOutgoingTrade} direction="outgoing" onClose={()=>setViewingOutgoingTrade(null)}
        onCancel={(tradeId,toUid)=>{handleCancelTradeOffer(tradeId,toUid);setViewingOutgoingTrade(null)}}/>}
      {/* A screen replaces the previous one at once. It used to fade in from
          transparent, and what showed through for that moment was the page
          behind it: a white flash at every change of screen. */}
      <div key={screen}>
      {screen==='menu'     && <MenuScreen onExpedition={openExpedition} run={prog.more.run} runs={prog.more.runs} onChallenges={()=>setScreen('defis')} challengesDue={challengesDue} challengeDesc={challengeDesc} corrDue={corrDue} onCorr={openCorrList} progress={user?prog:null} onQuests={()=>setQuestsOpen(true)} overlay={questsOpen||!!chestReveal} campaign={prog.campaign} onCampaign={()=>openCampaign()} onAI={()=>goToDeckSelect('ai')} onLocal={()=>goToDeckSelect('local')} onOnline={()=>{setPendingChallenge(null);setPendingJoinCode(null);goToDeckSelect('online')}} onPlay={()=>setScreen('menu')} onDeckBuilder={()=>setScreen('deckbuilder')} onAccount={()=>setScreen('account')} onBooster={()=>setScreen('booster')} onShop={()=>setScreen('shop')} onSocial={()=>setScreen('social')} onRules={()=>setScreen('rules')} unreadCount={unreadCount} user={user} coins={coins} stats={stats} xpBonus={myXpBonus} aiLevel={aiLevel} freeBoosters={freeBoosters}/>}
      {screen==='rules'   && <RulesScreen onTutorial={startTutorial} onBack={()=>setScreen('menu')} user={user} onDeckBuilder={()=>setScreen('deckbuilder')} onBooster={()=>setScreen('booster')} onPlay={()=>setScreen('menu')} onAccount={()=>setScreen('account')} onShop={()=>setScreen('shop')} onSocial={()=>setScreen('social')} unreadCount={unreadCount}/>}
      {screen==='deckbuilder' && <DeckBuilderScreen onSpendCoins={spendCoins} onQuestEvent={handleQuestEvent} onBack={()=>setScreen('menu')} user={user} ownedSkins={ownedSkins} coins={coins} soundEnabled={soundOn} onDeckBuilder={()=>setScreen('deckbuilder')} onBooster={()=>setScreen('booster')} onPlay={()=>setScreen('menu')} onAccount={()=>setScreen('account')} onShop={()=>setScreen('shop')} onSocial={()=>setScreen('social')} unreadCount={unreadCount}/>}
      {screen==='booster'  && <BoosterScreen progress={prog} onStreak={handleStreak} onQuestEvent={handleQuestEvent} onBack={()=>setScreen('menu')} user={user} ownedSkins={ownedSkins} coins={coins} onEarnCoins={earnCoins} onSellCard={sellCard} onSpendCoins={spendCoins} freeBoosters={freeBoosters} onUseFreeBooster={()=>commitProgress(takeBooster(progressRef.current))} onUsePotion={handleUsePotion} soundEnabled={soundOn} onDeckBuilder={()=>setScreen('deckbuilder')} onBooster={()=>setScreen('booster')} onPlay={()=>setScreen('menu')} onAccount={()=>setScreen('account')} onShop={()=>setScreen('shop')} onSocial={()=>setScreen('social')} unreadCount={unreadCount}/>}
      {screen==='shop'     && <ShopScreen progress={prog} onClaimSet={handleClaimSet} onBuyPotion={handleBuyPotion} onBuyTint={handleBuyTint} onWearTint={handleWearTint} onBuyEffect={handleBuyEffect} onWearEffect={handleWearEffect} onBuyCoins={handleBuyCoins} onRecoverPurchases={()=>recoverPurchases()} onLegal={type=>setScreen(type)} onBack={()=>setScreen('menu')} user={user} coins={coins} ownedSkins={ownedSkins} onBuySkin={buySkin} onDeckBuilder={()=>setScreen('deckbuilder')} onBooster={()=>setScreen('booster')} onPlay={()=>setScreen('menu')} onAccount={()=>setScreen('account')} onSocial={()=>setScreen('social')} unreadCount={unreadCount}/>}
      {screen==='deckselect' && <DeckSelectScreen mode={pendingMode} stage={pendingMode==='campaign'&&pendingStage?(pendingStage.kind?pendingStage:adaptStage(pendingStage,prog.campaign.rep)):null} onBack={()=>setScreen(pendingMode==='campaign'?stageHome(pendingStage):'menu')} onSelect={handleDeckChosen} aiLevel={aiLevel} onAiLevel={handleAiLevel} user={user} onDeckBuilder={()=>setScreen('deckbuilder')} onBooster={()=>setScreen('booster')} onAccount={()=>setScreen('account')}/>}
      {screen==='defis'    && <ChallengesScreen user={user} progress={prog} campaign={prog.campaign} stats={stats} coins={coins} soundEnabled={soundOn} overlay={!!chestReveal} puzzle={puzzleCard} onPuzzle={startPuzzle} onBack={()=>setScreen('menu')} onFight={handleCampaignFight} onClaimAch={handleClaimAch} onCampaign={()=>openCampaign()} onAccount={()=>setScreen('account')} onPlay={()=>setScreen('menu')} onDeckBuilder={()=>setScreen('deckbuilder')} onBooster={()=>setScreen('booster')} onShop={()=>setScreen('shop')} onSocial={()=>setScreen('social')} unreadCount={unreadCount}/>}
      {screen==='expedition' && <ExpeditionScreen user={user} progress={prog} soundEnabled={soundOn} notice={runNotice} onNotice={()=>setRunNotice(null)} onBack={()=>setScreen('menu')} onStart={handleRunStart} onFight={handleRunFight} onStep={handleRunStep} onEnd={handleRunEnd}/>}
      {screen==='campaign' && <CampaignScreen campaign={prog.campaign} more={prog.more} user={user} coins={coins} soundEnabled={soundOn} overlay={!!chestReveal} initialStage={campaignFocus} fresh={campaignFresh} onFreshDone={()=>setCampaignFresh(null)} onBack={()=>setScreen('menu')} onFight={handleCampaignFight} onSeen={handleCampaignSeen} onClaim={handleClaimCampaign}
        onPlay={()=>setScreen('menu')} onDeckBuilder={()=>setScreen('deckbuilder')} onBooster={()=>setScreen('booster')} onAccount={()=>setScreen('account')} onShop={()=>setScreen('shop')} onSocial={()=>setScreen('social')} unreadCount={unreadCount}/>}
      {screen==='account'  && <AccountScreen onBack={()=>setScreen('menu')} user={user} stats={stats} onProfileUpdated={refreshUser} onLegal={type=>setScreen(type)} onDeleteAccount={handleDeleteAccount} onReauthenticate={reauthenticate} onDeckBuilder={()=>setScreen('deckbuilder')} onBooster={()=>setScreen('booster')} onPlay={()=>setScreen('menu')} onRules={()=>setScreen('rules')} onAccount={()=>setScreen('account')} onShop={()=>setScreen('shop')} onSocial={()=>setScreen('social')} unreadCount={unreadCount}
        soundOn={soundOn} musicVolume={musicVolume} onMusicVolumeChange={v=>{setMusicVolumeState(v);setMusicVolume(v)}}
        sfxVolume={sfxVolume} onSfxVolumeChange={v=>{setSfxVolumeState(v);setSfxVolume(v)}}
        coins={coins} xpBonus={myXpBonus} onDevGrantCoins={e=>earnCoins(1000,e?.currentTarget)} onDevLevelUp={()=>{if(user)recordGameResult(user.uid,true).catch(()=>{})}}/>}
      {(screen==='cgu'||screen==='privacy') && <LegalScreen type={screen} onBack={()=>setScreen(user?'account':'menu')} user={user} onDeckBuilder={()=>setScreen('deckbuilder')} onBooster={()=>setScreen('booster')} onPlay={()=>setScreen('menu')} onAccount={()=>setScreen('account')} onShop={()=>setScreen('shop')} onSocial={()=>setScreen('social')} unreadCount={unreadCount}/>}
      {screen==='social'   && <SocialScreen onBack={()=>{setSocialTab(null);setScreen('menu')}} openTab={socialTab} corrGames={corrGames} corrRooms={corrRooms} onOpenCorr={handleOpenCorr} onCorrFriend={handleCorrFriend} onDeclineCorr={handleDeclineCorr} onRemoveCorr={handleRemoveCorr} onClaimCorr={handleClaimCorr} user={user} friends={friends} friendRequests={friendRequests} onSendRequest={handleSendFriendRequest} onRespondRequest={handleRespondFriendRequest} onCancelRequest={handleCancelFriendRequest} onRemoveFriend={handleRemoveFriend} onChallengeFriend={handleChallengeFriend} onDeckBuilder={()=>setScreen('deckbuilder')} onBooster={()=>setScreen('booster')} onPlay={()=>setScreen('menu')} onAccount={()=>setScreen('account')} onShop={()=>setScreen('shop')} coins={coins} tradeOffersSent={tradeOffersSent} incomingTrades={incomingTrades} onSendTradeOffer={handleSendTradeOffer} onCancelTradeOffer={handleCancelTradeOffer} onViewIncomingTrade={handleViewIncomingTrade} onViewOutgoingTrade={setViewingOutgoingTrade} onDeleteIncomingTradeHistory={handleDeleteIncomingTradeHistory} onDeleteOutgoingTradeHistory={handleDeleteOutgoingTradeHistory}/>}
      {screen==='online'   && <OnlineLobbyScreen onBack={()=>{setPendingChallenge(null);setPendingJoinCode(null);setScreen('menu')}} onGameStart={handleOnlineStart} onAIFallback={handleAIFallbackStart} deck={chosenDeck} ownedSkins={ownedSkins} user={user} challengeTarget={pendingChallenge} autoJoinCode={pendingJoinCode} look={wornLook(prog.potions)} friends={friends} onSocial={()=>{setPendingChallenge(null);setPendingJoinCode(null);setScreen('social')}} onCorrCreated={()=>{setPendingChallenge(null);openCorrList()}}/>}
      {screen==='loading'  && game && <LoadingScreen onDone={()=>setScreen('game')}/>}
      {screen==='game'     && game && <GameScreen key={gameMode==='puzzle'&&puzzleRun?`puzzle-${puzzleRun.n}`:'match'} game={game} soundEnabled={soundOn} myPlayer={myPlayer} isAI={gameMode==='ai'||gameMode==='adventure'||practice} onAction={handleAction} onEndTurn={handleEndTurn} onHome={gameMode==='puzzle'?leavePuzzle:gameMode==='tutorial'?leaveTutorial:closeGame} guide={guideNow}
        puzzle={gameMode==='puzzle'&&puzzleRun&&game.puzzle?{state:puzzleRun.state,label:puzzleGoalText(PUZZLES.find(x=>x.id===puzzleRun.id))}:null} onQuit={handleQuitGame} onPowerAction={handlePowerAction} onPivot={handlePivot} onElementAction={handleElementAction} onSurrender={handleSurrender} onRequestEnd={handleRequestEnd} onAnswerEnd={handleAnswerEnd} onCancelEnd={handleCancelEnd} lastAnim={lastAnim} syncError={roomCode?syncError:null} pseudo={user?.displayName} opponent={opponentRef.current} canUndo={!!undoSnapshot&&gameMode!=='puzzle'} onUndo={handleUndo} campaignFeats={matchFeatsRef.current} onIntroDone={()=>setIntroDone(true)} idle={idleOn?{since:idleSince,seat:idleSeat}:null} stage={matchStage?.kind?matchStage:null} emotes={gameMode==='online'?roomExtra.emotes:null} onEmote={gameMode==='online'&&roomCode?handleEmote:null}/>}
      {screen==='game'&&guideStep?.kind==='end'&&<TutorialEnd onPlay={()=>{leaveTutorial();goToDeckSelect('ai')}} onMenu={leaveTutorial} onAccount={!user&&signupAvailable()?()=>{leaveTutorial();setScreen('account')}:null}/>}
      {welcomeGift&&screen==='menu'&&tutorialSeen&&<WelcomeGift onOpen={()=>{setWelcomeGift(false);setScreen('booster')}} onLater={()=>setWelcomeGift(false)}/>}
      {screen==='menu'&&!tutorialSeen&&<TutorialWelcome onStart={startTutorial} onSkip={skipTutorial}/>}
      {screen==='menu'&&tutorialSeen&&ratingDue(rating)&&ratingAvailable()&&(
        <RatePrompt onRate={()=>{setRating(ratingDone(ratingRef.current));openStoreListing()}}
          onLater={()=>setRating(ratingLater(ratingRef.current))} onNever={()=>setRating(ratingNever(ratingRef.current))}/>
      )}
      {screen==='game'&&gameMode==='puzzle'&&puzzleRun?.state==='demo'&&(
        <div className="puzzle-veil" data-puzzle-demo={puzzleRun.step}><p style={CINZEL}>La solution se joue…</p></div>
      )}
      {screen==='game'&&gameMode==='puzzle'&&puzzleRun&&['solved','missed','shown'].includes(puzzleRun.state)&&(
        <PuzzleResult run={puzzleRun} tries={puzzleTriesToday(prog.more,dayNow)} streak={puzzleStreak(prog.more,dayNow)} coins={coins}
          onRetry={startPuzzle} onShow={showPuzzleSolution} onLeave={leavePuzzle}/>
      )}
      {screen==='gameover' && game && <GameOverScreen winner={game.winner} isAI={gameMode==='ai'||gameMode==='adventure'} isOnline={gameMode==='online'} myPlayer={myPlayer} myPseudo={user?.displayName} opponentPseudo={opponentRef.current?.pseudo} surrendered={!!game.surrendered} expired={!!game.expired} idle={!!game.idle} corr={!!game.corr&&gameMode==='online'} rematch={rematchState&&{state:rematchState,onAsk:handleAskRematch}} settled={game.settled} onReplay={()=>aiFallback?handleAIFallbackStart():gameMode==='online'?handleOnlineReplay():startGame(gameMode,chosenDeck,matchStage?.kind==='tower'?towerStage(progressRef.current.more.tower.floor):matchStage)} onMenu={closeGame} challenge={challengeResult} onChallenges={()=>setScreen('defis')} onExpedition={()=>setScreen('expedition')} short={matchTooShort(gameMode,game)} coinsAwarded={gameOverCoinsAwarded} guestReward={!user&&(gameMode==='ai'||gameMode==='adventure')&&game.winner===1&&!aiFallback?(aiLevelInfo(game.aiLevel)?.reward??AI_WIN_COIN_REWARD):0} coins={coins}
        campaign={campaignResult} onNext={()=>openCampaign(campaignResult&&!campaignResult.last&&stageAfter(campaignResult.stageId)?.id||null)} onCampaign={()=>openCampaign()}
        xp={gameOverXp} flasks={gameOverFlasks} progress={user&&gameMode!=='local'?prog:null} soundEnabled={soundOn} overlay={!!chestReveal} onClaimQuest={handleClaimQuest} onOpenChest={handleOpenChest}/>}
      {/* Laid over the screen that asked for them (see the Progress block above). */}
      {questsOpen&&screen==='menu'&&user&&<QuestsDialog progress={prog} onClose={()=>setQuestsOpen(false)} onRerollQuest={handleRerollQuest} onClaimQuest={handleClaimQuest} onClaimWeek={handleClaimWeek} onOpenChest={handleOpenChest}/>}
      {chestReveal&&<ChestOpening title={chestReveal.title} reward={chestReveal.reward} soundEnabled={soundOn} onClose={()=>setChestReveal(null)}/>}
      </div>
    </>
  )
}
