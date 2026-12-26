// ═══════════════════════════════════════════════════════════════════════════════
//  LE PROBLÈME DU JOUR: the positions (pure data and decoding, no React)
// ═══════════════════════════════════════════════════════════════════════════════
// A puzzle is a position taken from a match of the engine against itself, at
// the start of a turn of the player (always seat 1, the board turned when it
// was seat 2 in the match), in which a goal can be reached within that single
// turn, and never by one action alone:
//   win   the match is won by elimination this turn (checkWin gives seat 1)
//   kill  `n` opposing regiments are destroyed this turn. n is always 1: a
//         turn holds one attack, an attack destroys one opposing regiment at
//         most, and an Encerclement only removes regiments at the end of their
//         own owner's turn, so two in a turn cannot be done.
//   ring  the turn ends with an opposing regiment newly marked `encircled`
//         (one that did not carry the mark when the turn began)
// Every puzzle was found and measured by an exhaustive search of the turn with
// the rule functions of App.jsx themselves (applyAIActionDirect, applyPivot,
// applyPowerAction, applyEncirclement, turnDebt...): a rule change there makes
// this list wrong, and it has to be generated again (the scripts are named in
// the comment above PUZZLES). The same goes for the shape of the game object:
// puzzleGame must return every key newGame does.
//
// Encoding. A cell is a letter, 'a' (row 0, column 0) to 'y' (row 4, column 4),
// row by row. The faces of a regiment are 8 digits in the order topLeft, top,
// topRight, left, right, bottomLeft, bottom, bottomRight.
//   pos  'turn|board|hand1|hand2|powers1|powers2|barrages'
//        board     one group per regiment: its cell (lower case for seat 1,
//                  upper case for seat 2), its 8 faces as they are now, then
//                  ':' and its 8 faces as dealt (baseValues) when wear or a
//                  turn has made them differ, then '!' when it carries the
//                  Encerclement mark
//        hand1/2   8 digits per card (with the same ':' part, if ever)
//        powers    one letter per action card: b Barrage (block), s Rotation
//                  (switch), p Déplacement (push), u buff, r recall
//        barrages  the cells of blockedCells
//   sol  the shortest solution, one group per action:
//        P<i><cell>      place the card of index i of the hand
//        M<from><to>     move a regiment
//        A<from><to>     attack
//        R<cell> L<cell> pivot clockwise (cw), counter-clockwise (ccw)
//        B<cell>         Barrage
//        S<cell><steps>  Rotation by 1 to 3 clockwise quarter turns
//        D<from><to>     Déplacement of an opposing regiment
//        E               the end of the turn (a `ring` solution ends on it)
// Nothing else is kept: the ids, the totals (the sum of the faces as dealt),
// who opened the match (the parity of the turn) and the terrain under the
// board (drawn from the id) are worked out by puzzleGame.
//
// level (1 easy, 2 medium, 3 hard) comes from two measures of the exhaustive
// search: L, the number of actions of the shortest solution (the end of the
// turn not counted), and `ways`, the number of different solutions of that
// length (two that differ only by the order of their actions, or by which card
// of the hand is placed, are one way):
//   L = 2 and ways >= 2   level 1
//   L = 2 and ways <  2   level 2 (one way only)
//   L = 3 and ways >= 3   level 2
//   L = 3 and ways <  3   level 3
//   L = 4                 level 3
// (a position has some 20 to 100 legal first actions, of which a handful
// start a solution)

const FACES=['topLeft','top','topRight','left','right','bottomLeft','bottom','bottomRight']
const POWERS={b:'block',s:'switch',p:'push',u:'buff',r:'recall'}
// (FRESH_ACTIONS of App.jsx, which this file cannot import)
const FRESH={placement:1,moves:2,attack:1}
// (the number of terrains, TERRAIN.length in App.jsx)
const TERRAINS=5
const cellOf=ch=>{const i=ch.toLowerCase().charCodeAt(0)-97;return[Math.floor(i/5),i%5]}
const facesOf=s=>Object.fromEntries(FACES.map((k,i)=>[k,Number(s[i])]))
// The cards of one string: [{cell, owner, values, baseValues, encircled}] (cell
// and owner only on the board).
function readCards(s,onBoard){
  const out=[]
  let i=0
  while(i<s.length){
    const k={}
    if(onBoard){const ch=s[i++];k.cell=cellOf(ch);k.owner=ch===ch.toLowerCase()?1:2}
    k.values=facesOf(s.slice(i,i+8));i+=8
    if(s[i]===':'){k.baseValues=facesOf(s.slice(i+1,i+9));i+=9}else k.baseValues={...k.values}
    if(s[i]==='!'){k.encircled=true;i++}
    out.push(k)
  }
  return out
}
// A small seeded generator (mulberry32), for the terrain under the board.
function seeded(a){
  return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}
}

// The game object of a puzzle, in the shape newGame of App.jsx returns, with
// `puzzle:{id,goal,n}` added. Seat 1 is on turn and has played nothing yet.
// `cardImage(card)` gives each card its imageUrl (left null without it). The
// ids are the same every time a puzzle is built.
export function puzzleGame(p,cardImage){
  const[turn,boardS,hand1,hand2,pow1,pow2,barrages]=p.pos.split('|')
  let n=0
  const card=(k,owner)=>{
    const c={id:`pz${p.id}-${owner}-${n++}`,owner,total:Object.values(k.baseValues).reduce((a,b)=>a+b,0),values:k.values,baseValues:k.baseValues,imageUrl:null}
    c.imageUrl=(cardImage&&cardImage(c))||null
    // (no key at all for a regiment that is not marked, as on a real board)
    if(k.encircled)c.encircled=true
    return c
  }
  const board=Array(5).fill(null).map(()=>Array(5).fill(null))
  for(const k of readCards(boardS,true))board[k.cell[0]][k.cell[1]]=card(k,k.owner)
  const rand=seeded(p.id*7919)
  const t=Number(turn)
  return{
    board,
    players:{
      1:{hand:readCards(hand1,false).map(k=>card(k,1))},
      2:{hand:readCards(hand2,false).map(k=>card(k,2))},
    },
    // (seat 1 is on turn: it opened the match if this turn is an odd one)
    currentPlayer:1, first:t%2?1:2, actionsLeft:{...FRESH},
    winner:null, turn:t,
    powerCardHand:{1:[...pow1].map(ch=>POWERS[ch]),2:[...pow2].map(ch=>POWERS[ch])},
    blockedCells:[...barrages].map(cellOf),
    boardTiles:Array(5).fill(null).map(()=>Array(5).fill(null).map(()=>Math.floor(rand()*TERRAINS))),
    adventureMode:false, cellElements:null, elementCard:null,
    aiPersonality:null, aiLevel:null, campaign:null, challenge:null,
    puzzle:{id:p.id,goal:p.goal,n:p.n||0},
  }
}

// The stored shortest solution, as the actions applyAIActionDirect of App.jsx
// takes (the objects computeAIAction returns). A `ring` solution ends on
// {type:'endTurn'}: the turn is to be ended the way handleEndTurn does it
// (applyAIActionDirect hands the turn to seat 1 whoever ends it, it is the
// bot's).
export function puzzleSolution(p){
  const out=[],s=p.sol
  let i=0
  const cell=()=>cellOf(s[i++])
  while(i<s.length){
    const ch=s[i++]
    if(ch==='E')out.push({type:'endTurn'})
    else if(ch==='P'){const cardIdx=Number(s[i++]);const[r,c]=cell();out.push({type:'place',cardIdx,r,c})}
    else if(ch==='M'){const[fr,fc]=cell(),[tr,tc]=cell();out.push({type:'move',fr,fc,tr,tc})}
    else if(ch==='A'){const[ar,ac]=cell(),[dr,dc]=cell();out.push({type:'attack',ar,ac,dr,dc})}
    else if(ch==='R'||ch==='L'){const[r,c]=cell();out.push({type:'pivot',r,c,dir:ch==='R'?'cw':'ccw'})}
    else if(ch==='B'){const[r,c]=cell();out.push({type:'power',powerType:'block',r,c})}
    else if(ch==='S'){const[r,c]=cell();out.push({type:'power',powerType:'switch',r,c,tr:Number(s[i++])})}
    else if(ch==='D'){const[r,c]=cell(),[tr,tc]=cell();out.push({type:'power',powerType:'push',r,c,tr,tc})}
  }
  return out
}

// What the player is asked, per goal ({n} is replaced by the app).
export const PUZZLE_GOALS={
  win:{label:'Gagnez la partie en un tour',hint:"Il ne reste qu'un régiment à l'adversaire : trouvez la suite de coups qui le détruit avant la fin du tour."},
  kill:{label:'Détruisez {n} régiment adverse en un tour',hint:"Une attaque seule ne suffit pas : préparez-la par un déplacement, une pose ou une carte action, et pensez au Soutien."},
  ring:{label:'Fermez un Encerclement en un tour',hint:"Un régiment adverse doit être encerclé quand vous terminez le tour : fermez ses quatre côtés avec vos régiments, un Barrage, le bord ou une forêt."},
}

// The puzzles, in an order that mixes the levels (by fives: 1, 2, 1, 2, 3) and
// the goals. An id never changes: a puzzle that is added goes at the end.
// Generated (scratchpad puzzles/: selfplay.mjs, scan.mjs, measure.mjs,
// build.mjs) and checked (test_puzzles.mjs) against the rule functions of
// App.jsx; do not edit a position by hand.
export const PUZZLES=[
  {id:1,goal:'kill',n:1,level:1,pos:'36|b04113113:23452112c12711111G32601414:41511735K15711411:11411751T03016511:14116511|||bs||opl',sol:'MbfAfg'},
  {id:2,goal:'kill',n:1,level:2,pos:'16|D15831411:26931411f01201051:21115111g93111144:11434911N16010160:11166111O41121116:52221116S17311414:41481214T42113117X11131141|931111361147112112181111|1548612112221122|bbs|b|i',sol:'MgmSn1Amn'},
  {id:3,goal:'ring',level:1,pos:'14|b31212115c17113181:17214182g11116226h05401512:61216215K11898112l12563332n20211191:31311191P11811131T15341518V11512119|71113111332111439111111113211281||bs|bbsp|i',sol:'MlqBwE'},
  {id:4,goal:'ring',level:2,pos:'40|C11911611f06155119:91155382k91111113M11435112R10311111:21411111S11182512W41091214:29512411X25014114:26651211|||bbs|bs|h',sol:'MfbBdE'},
  {id:5,goal:'kill',n:1,level:3,pos:'40|n14128447:74482141o69219311Q14818131t72167512:83368735W23447430:45748431X61381188:61482189|||bbs|bbs|',sol:'MnrSw2Arw'},
  {id:6,goal:'win',level:1,pos:'59|f01501041:51114111k08101617:11781117N18001013:11391311t11070511:21517111|||bs|s|mij',sol:'MtoAon'},
  {id:7,goal:'win',level:2,pos:'59|f04081121:18125111g31901115:91511412l11045220:11146221o24131111q11331010:11331121t21072006:91147212W14015110:11161141|||s||nsvr',sol:'MtxAxw'},
  {id:8,goal:'kill',n:1,level:1,pos:'13|C02365496:44585696H06721318:92715763j14811111:81141111K11752221N51855161:62955161P37901417:51417719Q11514811|13121199162111111131237111122431||bbsp|bb|',sol:'P0bAbc'},
  {id:9,goal:'kill',n:1,level:2,pos:'11|B11251212:22452324F11000251:21111352G31311281j35111598K12341161:23441161P51473911x55397248|11941521|42113113112519811113151119551611|bbsp|bbp|',sol:'DgcP0gAgf'},
  {id:10,goal:'ring',level:3,pos:'22|c31144167:31144278d01716211:22826311h14111611m51411142O11111181T60011123:11312711W63123861:13136628|||bb|bbs|',sol:'MmrBvBxE'},
  {id:11,goal:'ring',level:1,pos:'10|f19592146:52694191k45711449L41338211M41511511:52611511O76331235Q41241582T53010780:21148617|112582911217162111196111|18111112142211111175411129211111|bbsp|bbsp|',sol:'MfgDlfE'},
  {id:12,goal:'ring',level:2,pos:'20|B31064161:35236561n39163642:35736193o71111117P12382531Q11115124S15180270:48195312T58121026:13628611W23653641X13317111|||bbs|b|c',sol:'Ss2AnsMnsE'},
  {id:13,goal:'win',level:1,pos:'19|G81111175:11517811h51111169i81101040:91111251j45315161n11952111o21131312x22251218:22352219|41171114||bb|bbs|',sol:'P0bAbg'},
  {id:14,goal:'win',level:2,pos:'18|f31114321j99121215q12010152:12111153R64529131:23936197|21547111||bb|bb|',sol:'P0gMgmAqr'},
  {id:15,goal:'win',level:3,pos:'26|B11347819:44647819c11111116d86112000:86112111j04053111:13151151|||b|bb|i',sol:'McgMdcAgb'},
  {id:16,goal:'kill',n:1,level:1,pos:'22|b11521943c21112444:44421112d11129121h17114776:67741171i41511219K44728168:12464887M37350180:15589449N84292111:21139459P38114121R16261326T12721725:34921725|||bbsp|bbs|',sol:'Sm2Ahm'},
  {id:17,goal:'kill',n:1,level:2,pos:'13|f66183171L11510140:11611141O44032114:51133144v94678114|81161181|12312591131722211115111181141112||bbs|tj',sol:'MvqAql'},
  {id:18,goal:'ring',level:1,pos:'16|f01021338:11924235g44316626:36642416j24111132n17126154o12113217p63438021:48233742R41119319t31461717:31461828W21114148X63111115|11541111|||bbs|qs',sol:'MgmMpvE'},
  {id:19,goal:'ring',level:2,pos:'22|b12121227c11241251:34161545d52103483:13328615i12134480:25229135k52616358n16111800:11161119R11131151S00011117:11111117T17132842W13411111X13538511:24638511|||bs|bbs|o',sol:'MimMkqBvE'},
  {id:20,goal:'kill',n:1,level:3,pos:'17|b11611117:61711111!F01404124:22514224G15121111M12573111:33784212O62163712:72173812S26172112T32152121||11721111|bbsp||ci',sol:'Sf1DghMbgAgf'},
  {id:21,goal:'win',level:1,pos:'24|b35008260:45119361c12111612d11911000:11911111g30552181:62219452i13137411:23147511j41101316:51111416k13010144:13111145P18431111|||bbsp|bbs|',sol:'DplAgl'},
  {id:22,goal:'win',level:2,pos:'17|b11113321f21000111:31111212g12278251h63231151j11142111k11833431:11833542o10561010:31772222R16151111|1523142113111741|||bbs|tq',sol:'MgmMosAmr'},
  {id:23,goal:'kill',n:1,level:1,pos:'17|b23141119c29111115f11196691g13697731h10356755:42566855J11411141l51819993O41154241R11131151S12281127:12281238T58111813W11129111X11821136||64121172|bbsp|bbsp|',sol:'DrmAhm'},
  {id:24,goal:'kill',n:1,level:2,pos:'26|b17112353:12375113!c14121115!H42422111:12513125I11002400:61312121N03183231:14384232P81112727Q11211812V12164211W16111631X32174137:14723371|||bbsp||gd',sol:'DhlMbhAhi'},
  {id:25,goal:'ring',level:3,pos:'9|b12704047:32724247j81931511L52917355:62927455P36042351:47445354R12413466:41162634|553341618919271126233111|111193215427114211111368|bbs|sp|gf',sol:'P0hMhmBkBqE'},
  {id:26,goal:'ring',level:1,pos:'8|c81628332f15421942K33328126o13111432:13111543S11187831X16221814:27321814|9135914127246181171121912111461113111315|251123452131811111413121181111191213115721112116|bbsp|bbsp|',sol:'BlBpE'},
  {id:27,goal:'ring',level:2,pos:'9|j17391113n61183911o04201635:21543339R16111132:16111243v30442458:52743459W54131512|321321179832715371211221|111153114115114721124111111111344136511722111384|bsp|bbsp|s',sol:'DwxMvwE'},
  {id:28,goal:'win',level:1,pos:'19|b15387671:25397993l91411311q81134561:91144994V14856041:86346152|||bbs|bbs|',sol:'Sv1Aqv'},
  {id:29,goal:'win',level:2,pos:'23|c11119214f09201029:19211129i14129662:19347127J11680656:68151717k11151411m71111211|||bbs|bbs|',sol:'Sj2Aij'},
  {id:30,goal:'win',level:3,pos:'20|j21112251o32191311P29852041:39862252s11934400:11934511|8117115154161111||bbs|bbs|',sol:'P0fMfkSp1Akp'},
  {id:31,goal:'kill',n:1,level:1,pos:'39|D11850110:11951111H07109011:17119111I62111514:11421615J11121005:11611121l11217521N14173032:24183132p11574024:11574135|||b||wos',sol:'MlgAgh'},
  {id:32,goal:'kill',n:1,level:2,pos:'19|f71519261g55801021:81152611j21030033:13241511k13449070:13449181l03003131:21133241m55317623:61525373p72702033:72323811S11118221T11288111|||bbs|bbs|',sol:'MjnMmrArs'},
  {id:33,goal:'ring',level:1,pos:'10|D62381745f91914111k94462185p32431414:42542626q64313659T11432921|112116158173153161711111|1183211661416716|bbs|bbsp|',sol:'P0cBiE'},
  {id:34,goal:'ring',level:2,pos:'9|j53742318K11133171:11234172o21314946Q13217426s33433862:33534863V11511219|12611121812311114111911111239621|152121213119117111411211114518421118111613111141|bbsp|bbs|',sol:'MswDqlBqE'},
  {id:35,goal:'kill',n:1,level:3,pos:'13|b81264166c21163011:13111371f11181151i11351100:11351211k13546252:13647253m12222537:22723125O75521321S11111181T11211123|5471622112119395|11431556141141211422129116116211|bbs|bbsp|',sol:'MinMmrArs'},
  {id:36,goal:'win',level:1,pos:'38|o51211115R16673211s82512821:92922125t12161491x40045240:15115654|||bsp|bbs|g',sol:'MxwAsr'},
  {id:37,goal:'win',level:2,pos:'27|m41175046:51387259r04838199:98959131V00841121:14121119x41174407:67421941|||s|bs|kqb',sol:'MxwSv1Awv'},
  {id:38,goal:'kill',n:1,level:1,pos:'16|b22113438:41232831c91111030:91111141f11112114J25035411:15161445N80465121:91565121O12137620:49232236S91117211T27171773|121311123131133112194131||bbs|bbs|',sol:'P0iAin'},
  {id:39,goal:'kill',n:1,level:2,pos:'6|b32178585:67392681F53832537h69382663:69382774K52412358|79227131421193311454816311219532|111892111391711171597728|bbsp|bbsp|',sol:'Sk1DkgAbg'},
  {id:40,goal:'ring',level:3,pos:'12|h42218605:42218716i11211419J31624490:31826492N52102811:62112911O33156914:95313461P21315511|57812741|1314171286185111|bbs|bbs|',sol:'P0fMfkBqE'},
  {id:41,goal:'ring',level:1,pos:'19|b34111713c51251151I20391636:31491636N04351540:24939655O61971628:88731919P12795315T50011831:61111831|4111221232112814||bp|bb|s',sol:'DidP0iE'},
  {id:42,goal:'ring',level:2,pos:'43|d05056394:59375261k71231111R91111800:11911119t24101067:76616148v17511231:13211793X55005010:65116111|||s|bs|wsc',sol:'MkqSr1AqrE'},
  {id:43,goal:'win',level:1,pos:'20|d11020126:12121711J78113021:88123121k45128123l17111111p11161456:11161567q14211131|16113181||bb|bbsp|',sol:'P0iAij'},
  {id:44,goal:'win',level:2,pos:'14|b21183221D26478612:37578723j31118251n66897115:66897226r43732122:93544533s27229520:37239731w77143100:98253644|||sp|bbs|gk',sol:'DdiAni'},
  {id:45,goal:'win',level:3,pos:'41|C01731691:81129136m21851625:92915259v22677210:27313188w83235123:83336124|||bs|s|spd',sol:'MmhSc2Ahc'},
  {id:46,goal:'kill',n:1,level:1,pos:'14|B14621364:44651664f04101511:11141116G55023139:98333239H34377579Q11161157V86712114:97812114W01137251:12237251|4171128111181215111613111112321116111612||bbsp|bbsp|',sol:'Sg2Afg'},
  {id:47,goal:'kill',n:1,level:2,pos:'13|O76651521:87751521q13942924T18813154v16255342X11451114|1162114111711131|1535817911171415|bbsp|b|c',sol:'MqrDxwArw'},
  {id:48,goal:'ring',level:1,pos:'10|b36812591g92145616:64912762h28128510:28229511I43201527:53211627L72271166:17762612P11615137Q12318961|812121212436811119153121|195182152111217117122112|bbsp|bbsp|',sol:'P0dDicE'},
  {id:49,goal:'ring',level:2,pos:'17|d21113151h12141510:12141621i17181433:48137311j01911724:21931924M27729473:49929473Q99937122V84046314:95146314|||bbsp|bb|',sol:'MinDmiE'},
  {id:50,goal:'kill',n:1,level:3,pos:'11|d41645571i21426618j11161141o11243623:74131432R45426816S75133112:85143212V13185148W11115415X48254183:59354183|168292112511118811266111|1119126691113143|bbsp|bs|n',sol:'DstMosMioAot'},
  {id:51,goal:'win',level:1,pos:'13|b17484529f92121146g11196121l36647314P81712111w51684213:51684435|||bbsp|bsp|q',sol:'DpkAfk'},
  {id:52,goal:'win',level:2,pos:'20|d15158811f61111182j11181002:11181113k11882556:65629812o81201543:71951412Q32216241:14362224|||bsp|bs|ic',sol:'MfgDqlAkl'},
  {id:53,goal:'kill',n:1,level:1,pos:'19|d31122911i11121118j11182112K21433204:21433315o11811119P10345171:21445171Q72232413:33421734S14723220:42144237T51213111V12331811W17111124X82131111:21131931||11113411|bbsp|bb|',sol:'DsnAin'},
  {id:54,goal:'kill',n:1,level:2,pos:'8|B16348272:26358372F11655526:32866627k53222148:84223236P25317152:11255273T22358216|132121671311171624122281691822124151111118111817|271412191211281732191111|bbsp|bbsp|',sol:'P0gSf1Agf'},
  {id:55,goal:'ring',level:3,pos:'10|K98153544o16221821P08331711:28351911Q13155111t81364341V34772128:17324827|7211228111211911347164111211511116111112|5111821111317177|bbsp|bbs|',sol:'P0gDkfBkE'},
  {id:56,goal:'ring',level:1,pos:'20|F66218516:98428727G20818181:31918181H63214777:63315889i59123172K41348515:38511445O02512111:35812111P13415911|||bbsp|bb|',sol:'BcDhdE'},
  {id:57,goal:'ring',level:2,pos:'12|f18636126j91671511k11713364N31197432:31197543s26719739:37819739v36657121:89564353|41512151|92121215|s|bbs|ow',sol:'MjiP0gMgmE'},
  {id:58,goal:'win',level:1,pos:'18|f31111174g11163241:24416164i61118142:61219254J31016122:43271113q16183961:16284962|||bbs|bb|',sol:'Sj2Aij'},
  {id:59,goal:'win',level:2,pos:'18|b11392771:17729311c00031351:15515113d11211511:11511211f11185800:11185911I64931216|11816411||bbsp|bb|',sol:'P0jAji'},
  {id:60,goal:'win',level:3,pos:'19|B91945279j31346191m11281040:11281151s17163141t11381721:89221113|21691191||bbs|bbs|',sol:'MmgP0cSb1Acb'},
  {id:61,goal:'kill',n:1,level:1,pos:'18|f11345239:35913142j14321432m11366571P27931251:23257119Q15117113R42333110:42434111t55665811V11225142W11721112X12191124:21432291|||bb|bb|',sol:'MmsAsr'},
  {id:62,goal:'kill',n:1,level:2,pos:'12|I40111111:51211111k11354692N31541161T51311113|11214581193331114111312922121151|31128141111111161111158113912513|bbs|bbs|',sol:'P0dAdi'},
  {id:63,goal:'ring',level:1,pos:'11|B66213282:32786232i75831289j12971121L11021232:22121232Q91918112V41111115|41181169|315124212351181621181821|bbs|bbs|',sol:'MicP0gE'},
  {id:64,goal:'ring',level:2,pos:'33|d71111500:71111611f01104042:14214111J52441771:85672114k11118912O12511389p15817421:87253226T12199112v91952131W34152413:45314321|||bbs|bs|i',sol:'BrBxE'},
  {id:65,goal:'kill',n:1,level:3,pos:'12|f11431546g21163981k11111214:11111436l16368133:38363161O82252241:22124852p32966032:16342369T11115111V12813112:11112238|412912171111127414121511|1735119112521121112112836121117112171441|bsp|bbs|q',sol:'MgmP0iDtnAin'},
  {id:66,goal:'win',level:1,pos:'18|b11461135f13491552k13216117q53613726:92734737s58315655:68527757V16161111|||bs|bbs|o',sol:'MswAqv'},
  {id:67,goal:'win',level:2,pos:'39|d11415511:11516623f21108011:18111311n12543441:64325145o24511172:46711283P00016121:11116121|||bbs|b|i',sol:'MfkAkp'},
  {id:68,goal:'kill',n:1,level:1,pos:'11|b14151134c04221054:21445242G45712933:45813934h01803026:11813126i31161296:26391611J21173314:32273314P95734122X89193235|11116131856163111411311517111111|91216111|bbsp|bbsp|',sol:'P0fAfg'},
  {id:69,goal:'kill',n:1,level:2,pos:'11|F17056263:28156263G74611623:71453817j33112182P21413160:21514161T15164132:25353161V39915176:11379659|18911128|13599916|bbsp|bb|',sol:'P0cDfbAcb'},
  {id:70,goal:'ring',level:3,pos:'18|b12078216:12179217C67178572:77188672D47187655:68457682f21131126:11612231g01201451:21115115V31183113|23115361||bbs|bb|',sol:'MghP0iBqBwE'},
  {id:71,goal:'ring',level:1,pos:'44|C50512831:72712831I11223101:21839318J66111121n47260122:38829537|||bs|s|kob',sol:'AniMniE'},
  {id:72,goal:'ring',level:2,pos:'13|d59126111F12181121i21732671j11671111K11611650:82362117P27954114:15217449s42771637t29142100:49162411V13394121W17712131:28812131|51141162|8143111111921121|bbsp|bbsp|',sol:'DwxBwE'},
  {id:73,goal:'win',level:1,pos:'16|f51116611g03082131:36382131k12115000:12115111n11411110:11411221O14149111p45031011:12352431r11951711|191112191612116216126111||b|bbs|c',sol:'P0jAjo'},
  {id:74,goal:'win',level:2,pos:'28|c61231086:61231197d19494501:19494612h41111621:11112416i41114971j11193251:13115192L11181311o41631716:84511838t00016144:11141794|||s|bbs|sb',sol:'McgMhmAml'},
  {id:75,goal:'kill',n:1,level:3,pos:'8|d64136343j91468456:91468567N23438514Q28737812t88551338:88551449V97455126|564672161921111516511341|111112732116217915331618|bp|bbs|s',sol:'DniMtnAni'},
  {id:76,goal:'kill',n:1,level:1,pos:'14|c17276151d11813621K72452143:83552143l24151255:34161466P11411154:11512155Q13210150:13311151R17183218|711111411611111911111513|1182121613741461|bbs|bbs|',sol:'Sq2Alq'},
  {id:77,goal:'kill',n:1,level:2,pos:'10|d25164531f13429893J30051119:52251119O16119223S61124431T21111321|115739412218143112623219|6111212411314111141411311931111171118121|bbp|bb|',sol:'DjiAdi'},
  {id:78,goal:'ring',level:1,pos:'11|G01101611:11111711j26135511:53216151K06234118:17334118o83149568S11211117T12311002:11112313X21154618:14811256|84168865|1922115111191191111111581141334114114116|bbsp|bb|',sol:'DsmBsE'},
  {id:79,goal:'ring',level:2,pos:'27|c11211511:11511211d25119471F27212064:22377522h64171272:27674211i43151116K11051328:12912153n11911023:11911134O10120111:31211221P71111193Q11811111R91713411S00012818:11112818W21113117X45712311:82161513|||s|s|gmlv',sol:'MntMhnAnoE'},
  {id:80,goal:'ring',level:3,pos:'30|b38111241l91318254:56381319m11913917:93711119Q53611102:51644617W41111181:11118411X23750004:72215832|||bs|bs|cr',sol:'MlpMmlBvE'},
  {id:81,goal:'kill',n:1,level:1,pos:'11|B25117321:25218322h41255511:51265611i93281155m87252445:98352445T16124132|1441911134331111|32131113461117741179131814611447|bbsp|bbs|',sol:'DtnAin'},
  {id:82,goal:'kill',n:1,level:2,pos:'15|b13252149:22934151d56135232f03017121:11124171!K33116181Q30611168:11461817V11131114W19112111|11183121112193311112181612311421|2152111116311912|bb|bs|g',sol:'P0hMhlAfk'},
  {id:83,goal:'ring',level:1,pos:'8|g13972563:92336175K31201562:41211662n92348216:92449328P13813114S42415312:63525412T21291111|722511517649956113114119|1863171314911841112162111811811131211311|bsp|b|fo',sol:'DsmMnsE'},
  {id:84,goal:'ring',level:2,pos:'9|j95121421:52935211M72437313n82811441o11511281R19291222|1133124115121132131191331117141199111111|218113282811261162111313|bbp|bbsp|',sol:'MnsBwDrxE'},
  {id:85,goal:'kill',n:1,level:3,pos:'7|N26232756:57352956O11291595:22391595Q28815846v35918747|143511611111989111911316|551137261118228411923511|bbsp|bbs|',sol:'MvpP0fMflApq'},
  {id:86,goal:'kill',n:1,level:1,pos:'11|b19424241:19424352c31746101:31746212d12111314:41122511M10814211:21914211P57372058:18657823T15188446|151119113846611193282111|25711116|bbs|bbsp|',sol:'MbhAhm'},
  {id:87,goal:'kill',n:1,level:2,pos:'11|l22511255N37271157:58482258O46531417S71522923T14175513V17552194:26499427|1123111341113211111111187911129191117111|13525118|bbsp|bbs|',sol:'MlmP0iAmn'},
  {id:88,goal:'kill',n:1,level:1,pos:'16|c16447177d84111134H54311120:54513122K43820112:91331421L91111261M00011632:11111632O31125718P11113171S28196113T00121141:12141112|87511219|13175316|bbs|bs|i',sol:'P0gAgh'},
  {id:89,goal:'kill',n:1,level:2,pos:'22|d12122207:42122921f71111113:11311711i11111492:11219114j61611171n19125145:15695122S15640135:63114751T12248000:14112182V16516911W61122113X12141611|||bbs|bbs|',sol:'Ss3Ans'},
  {id:90,goal:'kill',n:1,level:3,pos:'12|B33412976f01508011:11518111j51715311o21141712P41811200:81111413Q32391111t44561734V31913217|811111119711113418131917|24118822|bbp|bbs|',sol:'DbgP0bAfg'},
]
