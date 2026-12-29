// ════════════════════════════════════════════════════════════════════════════
//  THE TRAINING MATCH: the rules, learnt by playing them
// ════════════════════════════════════════════════════════════════════════════
// Pure (no React). What a player who has just installed the game is offered
// (TutorialWelcome in App.jsx), and what the rules screen offers again: one
// short match against the master-at-arms, written in advance. Every step is
// either a few words to read, one action the player is asked for, or the
// opponent's turn, played from a script. Nothing is drawn at random: the
// regiments, their faces and every blow are fixed, so each step shows exactly
// what its sentence says.
//
// It is played on the real board with the real rule functions of App.jsx
// (handleAction, handlePowerAction, handlePivot, handleEndTurn for the player,
// applyAIActionDirect for the script), which only refuse, in this mode, what
// the step does not ask for (guideAllows). So **a rule change can break the
// script**: a scenario in a browser plays it from the first step to the last
// and checks the board after each one, and is to be run again with the rules.
//
// The match (seat 1 is the player, rows 0 and 1, drawn at the bottom):
//   turn 1  place A on 1,2
//   turn 2  the master places E1 on 3,2
//   turn 3  A moves to 2,2 and attacks E1 (their touching faces lose 1)
//   turn 4  the master places E2 on 3,1
//   turn 5  A attacks again, E1 is destroyed; B is placed on 1,1
//   turn 6  E2 moves to 2,1 and attacks B
//   turn 7  A pivots (its corner toward E2 is worn to 0) and attacks E2,
//           supported by B: 2 instead of 1, E2 is destroyed
//   turn 8  the master places E3 on 3,0, against the edge and a corner forest
//   turn 9  B moves to 2,0 and a Barrage shuts 3,1: E3 is encircled
//   turn 10 the master cannot free it: it is removed, the match is won

export const TUTOR = { name: "Maître d'armes", portrait: 'homme_chevalier.jpg' }

const FACES = ['topLeft', 'top', 'topRight', 'left', 'right', 'bottomLeft', 'bottom', 'bottomRight']
const faces = list => Object.fromEntries(FACES.map((k, i) => [k, list[i]]))
// (topLeft, top, topRight, left, right, bottomLeft, bottom, bottomRight)
const MINE = [
  // A: 2 toward the enemy, which two attacks wear down to 0; its far side (3)
  // is the one the pivot brings round
  { img: 'gnome.jpg', v: [3, 3, 3, 1, 1, 2, 2, 2] },
  // B: the regiment that supports, then closes the ring
  { img: 'elf.jpg', v: [2, 3, 2, 2, 2, 4, 4, 4] },
  // C: stays in hand (a hand is never shown empty while it is explained)
  { img: 'dragon.jpg', v: [4, 5, 4, 4, 4, 4, 5, 4] },
]
const THEIRS = [
  // E1: 1 toward the player, destroyed by the second attack
  { img: 'homme_garde.jpg', v: [1, 1, 1, 2, 2, 3, 3, 3] },
  // E2: its side toward A is at 1 once it has attacked B: one blow leaves it
  // at 0, a supported one destroys it
  { img: 'homme_spadassin.jpg', v: [2, 2, 2, 2, 1, 3, 3, 1] },
  // E3: the one that gets encircled
  { img: 'homme_veneur.jpg', v: [3, 3, 3, 3, 3, 3, 3, 3] },
]
const card = (k, owner, i) => {
  const values = faces(k.v)
  return { id: `tu-${owner}-${i}`, owner, total: k.v.reduce((a, b) => a + b, 0), values, baseValues: { ...values }, imageUrl: `/images/card/${k.img}` }
}
// The terrain under the board: always the same (5 terrains, TERRAIN in App.jsx).
const TILES = [[0, 1, 2, 1, 0], [1, 3, 0, 4, 2], [2, 0, 1, 0, 3], [4, 2, 0, 3, 1], [0, 1, 4, 2, 0]]

// The game object, in the shape newGame of App.jsx returns, with
// `tutorial:{step}` added (and `act` during a turn of the script: the action
// it has reached).
export function tutorialGame() {
  return {
    board: Array(5).fill(null).map(() => Array(5).fill(null)),
    players: { 1: { hand: MINE.map((k, i) => card(k, 1, i)) }, 2: { hand: THEIRS.map((k, i) => card(k, 2, i)) } },
    currentPlayer: 1, first: 1, actionsLeft: { placement: 1, moves: 2, attack: 1 },
    winner: null, turn: 1,
    powerCardHand: { 1: ['block', 'block', 'switch', 'push'], 2: ['block', 'block', 'switch', 'push'] },
    blockedCells: [], boardTiles: TILES.map(row => [...row]),
    adventureMode: false, cellElements: null, elementCard: null,
    aiPersonality: null, aiLevel: null, campaign: null, challenge: null,
    tutorial: { step: 0 },
  }
}

// The steps. `kind`: 'read' (a button goes on), 'do' (the action `expect`,
// and nothing else, is played), 'opp' (`acts`, the actions applyAIActionDirect
// takes, are played one after the other), 'end' (the match is over).
export const GUIDE_STEPS = [
  { kind: 'read', title: 'Bienvenue, recrue', button: 'Commencer',
    text: "Voici une partie d'entraînement. Le but : éliminer tous les régiments adverses. Votre camp est en bas du plateau, le mien en haut." },
  { kind: 'read', title: 'Vos régiments', show: 'hand',
    text: "Chaque carte de votre main est un régiment. Ses 8 chiffres sont sa résistance, face par face : plus un chiffre est grand, plus ce côté tient longtemps." },
  { kind: 'do', title: 'Poser un régiment', expect: { type: 'place', hand: 0, to: [1, 2] },
    text: "Faites glisser votre première carte sur la case indiquée. On pose dans les deux rangées de son camp, une carte par tour." },
  { kind: 'do', title: 'Finir le tour', expect: { type: 'endTurn' },
    text: "Chaque tour doit compter au moins une action : poser, déplacer, attaquer ou jouer une carte action. C'est fait : touchez « Fin du tour »." },
  { kind: 'opp', title: 'À mon tour', acts: [{ type: 'place', cardIdx: 0, r: 3, c: 2 }, { type: 'endTurn' }],
    text: "Je pose à mon tour un régiment, dans mon camp." },
  { kind: 'do', title: 'Déplacer', expect: { type: 'move', from: [1, 2], to: [2, 2] },
    text: "Avancez votre régiment d'une case. Vous avez 2 déplacements par tour, dans les 8 directions, mais un régiment ne bouge qu'une fois." },
  { kind: 'do', title: 'Attaquer', expect: { type: 'attack', from: [2, 2], to: [3, 2] },
    text: "Nos régiments se touchent par un côté : faites glisser le vôtre sur le mien. Une attaque par tour, jamais en diagonale." },
  { kind: 'do', title: "L'usure", expect: { type: 'endTurn' },
    text: "Les trois chiffres en contact ont perdu 1 de chaque côté : 2 est devenu 1 chez vous, 1 est devenu 0 chez moi. Finissez votre tour." },
  { kind: 'opp', title: 'À mon tour', acts: [{ type: 'place', cardIdx: 0, r: 3, c: 1 }, { type: 'endTurn' }],
    text: "J'amène un deuxième régiment en renfort." },
  { kind: 'do', title: 'Détruire', expect: { type: 'attack', from: [2, 2], to: [3, 2] },
    text: "Un chiffre qui descend sous zéro détruit la carte. Mon régiment est à 0 face au vôtre : attaquez encore." },
  { kind: 'do', title: 'Du renfort', expect: { type: 'place', hand: 0, to: [1, 1] },
    text: "Un de moins ! Posez maintenant votre deuxième régiment sur la case indiquée." },
  { kind: 'do', title: 'Finir le tour', expect: { type: 'endTurn' },
    text: "Finissez votre tour." },
  { kind: 'opp', title: 'À mon tour', acts: [{ type: 'move', fr: 3, fc: 1, tr: 2, tc: 1 }, { type: 'attack', ar: 2, ac: 1, dr: 1, dc: 1 }, { type: 'endTurn' }],
    text: "J'avance et je frappe : les trois chiffres de votre régiment qui touchent le mien perdent 1." },
  { kind: 'do', title: 'Pivoter', expect: { type: 'pivot', at: [2, 2], dir: 'ccw' },
    text: "Votre premier régiment me touche par un coin usé, à 0 : attaquer de ce côté le détruirait aussi. Touchez-le, puis ↺ : il pivote et présente un côté neuf." },
  { kind: 'do', title: 'Le Soutien', expect: { type: 'attack', from: [2, 2], to: [2, 1] },
    text: "Votre autre régiment touche le mien par un côté voisin : c'est un Soutien, l'attaque retire 2 au lieu de 1. Attaquez !" },
  { kind: 'do', title: 'Bien joué', expect: { type: 'endTurn' },
    text: "Deux régiments qui prennent un ennemi par deux côtés voisins frappent deux fois plus fort. Finissez votre tour." },
  { kind: 'opp', title: 'À mon tour', acts: [{ type: 'place', cardIdx: 0, r: 3, c: 0 }, { type: 'endTurn' }],
    text: "Mon dernier régiment se place contre le bord, tout près de la forêt du coin." },
  { kind: 'do', title: "L'Encerclement", expect: { type: 'move', from: [1, 1], to: [2, 0] },
    text: "Un régiment dont les 4 côtés sont fermés par le bord, une forêt, un Barrage ou un ennemi est encerclé. Amenez votre régiment contre le mien." },
  { kind: 'do', title: 'Les cartes action', expect: { type: 'power', power: 'block', at: [3, 1] },
    text: "Il me reste un côté libre. Vos cartes action sont au-dessus de votre main : touchez un Barrage, puis la case indiquée pour la condamner." },
  { kind: 'do', title: "L'étau se ferme", expect: { type: 'endTurn' },
    text: "Mon régiment est encerclé : il ne peut plus se déplacer, et j'ai un seul tour pour le libérer. Finissez votre tour." },
  { kind: 'opp', title: 'Dernière chance', acts: [{ type: 'power', powerType: 'switch', r: 3, c: 0, tr: 1 }, { type: 'endTurn' }],
    text: "Je tente une Rotation… sans pouvoir briser l'étau. Mon régiment est éliminé sans combat." },
  { kind: 'end' },
]

// What the player still has to discover, said on the last sheet.
export const GUIDE_AFTER = [
  "Deux autres cartes action : la Rotation tourne un régiment, le Déplacement pousse un ennemi d'une case.",
  "Sans élimination, un joueur peut proposer la fin : le camp dont les cartes gardent le plus de points l'emporte.",
  "Le booster du jour vous donne des cartes pour bâtir votre propre deck.",
]

// What the board answers to an order the step did not ask for.
export const GUIDE_HINT = "Pas encore : suivez l'indication du Maître d'armes."
export const GUIDE_PIVOT_HINT = "Dans l'autre sens : touchez ↺."

const same = (a, b) => !a || (!!b && a[0] === b[0] && a[1] === b[1])
// Is `action` the one `step` asks for? The actions are told the way the
// handlers of App.jsx see them: {type:'place',hand,to}, {type:'move'|'attack',
// from,to}, {type:'pivot',at,dir}, {type:'power',power,at}, {type:'endTurn'}.
export function guideAllows(step, action) {
  const e = step && step.kind === 'do' ? step.expect : null
  if (!e || !action || e.type !== action.type) return false
  if (e.hand != null && e.hand !== action.hand) return false
  if (e.dir && e.dir !== action.dir) return false
  if (e.power && e.power !== action.power) return false
  return same(e.from, action.from) && same(e.to, action.to) && same(e.at, action.at)
}
