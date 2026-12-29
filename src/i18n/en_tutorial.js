// English dictionary, part "tutorial" (see ../i18n.js for what a key is).
// Source: src/tutorial.js (the training match: its steps, its last sheet, what
// the board answers) and what App.jsx draws around it (GuidePanel,
// TutorialWelcome, TutorialEnd, the plank of the rules screen), and the line
// under the language switch of the Account screen.
export default {
  exact: {
    // ── The welcome, the rules screen ───────────────────────────────────────
    "Bienvenue dans Charta Logica": "Welcome to Charta Logica",
    "Une partie d'entraînement de trois minutes vous apprend les règles en jouant : poser, déplacer, attaquer, encercler.": "A three-minute training match teaches you the rules by playing them: place, move, attack, encircle.",
    "Apprendre à jouer": "Learn to play",
    "Je connais déjà les règles": "I already know the rules",
    "Partie d'entraînement": "Training match",
    "Les règles apprises en jouant, en trois minutes.": "The rules learnt by playing, in three minutes.",

    // ── The panel of the master-at-arms ─────────────────────────────────────
    "Maître d'armes": "Master-at-arms",
    "Tour de Maître d'armes": "The Master-at-arms' turn",
    "Maître d'armes réfléchit": "The Master-at-arms is thinking",
    "Le Maître d'armes joue": "The Master-at-arms plays",
    "Passer le tutoriel": "Skip the tutorial",
    "Commencer": "Begin",
    "Pas encore : suivez l'indication du Maître d'armes.": "Not yet: do what the Master-at-arms shows you.",
    "Dans l'autre sens : touchez ↺.": "The other way round: tap ↺.",

    // ── The steps (GUIDE_STEPS) ─────────────────────────────────────────────
    "Bienvenue, recrue": "Welcome, recruit",
    "Voici une partie d'entraînement. Le but : éliminer tous les régiments adverses. Votre camp est en bas du plateau, le mien en haut.": "This is a training match. The goal: eliminate every opposing regiment. Your side is at the bottom of the board, mine at the top.",
    "Vos régiments": "Your regiments",
    "Chaque carte de votre main est un régiment. Ses 8 chiffres sont sa résistance, face par face : plus un chiffre est grand, plus ce côté tient longtemps.": "Each card in your hand is a regiment. Its 8 numbers are its strength, face by face: the higher a number, the longer that side holds.",
    "Poser un régiment": "Placing a regiment",
    "Faites glisser votre première carte sur la case indiquée. On pose dans les deux rangées de son camp, une carte par tour.": "Drag your first card onto the marked cell. Cards are placed in the two rows of your own side, one card a turn.",
    "Finir le tour": "Ending the turn",
    "Chaque tour doit compter au moins une action : poser, déplacer, attaquer ou jouer une carte action. C'est fait : touchez « Fin du tour ».": "Every turn must hold at least one action: placing, moving, attacking or playing an action card. That is done: tap \"End turn\".",
    "À mon tour": "My turn",
    "Je pose à mon tour un régiment, dans mon camp.": "I place a regiment in turn, on my side.",
    "Déplacer": "Moving",
    "Avancez votre régiment d'une case. Vous avez 2 déplacements par tour, dans les 8 directions, mais un régiment ne bouge qu'une fois.": "Move your regiment forward one cell. You have 2 moves a turn, in all 8 directions, but a regiment only moves once.",
    "Attaquer": "Attacking",
    "Nos régiments se touchent par un côté : faites glisser le vôtre sur le mien. Une attaque par tour, jamais en diagonale.": "Our regiments touch by a side: drag yours onto mine. One attack a turn, never diagonally.",
    "L'usure": "Wear",
    "Les trois chiffres en contact ont perdu 1 de chaque côté : 2 est devenu 1 chez vous, 1 est devenu 0 chez moi. Finissez votre tour.": "The three numbers in contact lost 1 on each side: 2 became 1 on yours, 1 became 0 on mine. End your turn.",
    "J'amène un deuxième régiment en renfort.": "I bring a second regiment as reinforcement.",
    "Détruire": "Destroying",
    "Un chiffre qui descend sous zéro détruit la carte. Mon régiment est à 0 face au vôtre : attaquez encore.": "A number that drops below zero destroys the card. My regiment is at 0 facing yours: attack again.",
    "Du renfort": "Reinforcements",
    "Un de moins ! Posez maintenant votre deuxième régiment sur la case indiquée.": "One down! Now place your second regiment on the marked cell.",
    "Finissez votre tour.": "End your turn.",
    "J'avance et je frappe : les trois chiffres de votre régiment qui touchent le mien perdent 1.": "I advance and strike: the three numbers of your regiment that touch mine lose 1.",
    "Pivoter": "Pivoting",
    "Votre premier régiment me touche par un coin usé, à 0 : attaquer de ce côté le détruirait aussi. Touchez-le, puis ↺ : il pivote et présente un côté neuf.": "Your first regiment touches me by a worn corner, at 0: attacking from that side would destroy it too. Tap it, then ↺: it pivots and shows a fresh side.",
    "Le Soutien": "Support",
    "Votre autre régiment touche le mien par un côté voisin : c'est un Soutien, l'attaque retire 2 au lieu de 1. Attaquez !": "Your other regiment touches mine by a neighbouring side: that is Support, the attack takes 2 instead of 1. Attack!",
    "Bien joué": "Well played",
    "Deux régiments qui prennent un ennemi par deux côtés voisins frappent deux fois plus fort. Finissez votre tour.": "Two regiments that take an enemy by two neighbouring sides hit twice as hard. End your turn.",
    "Mon dernier régiment se place contre le bord, tout près de la forêt du coin.": "My last regiment goes against the edge, right by the corner forest.",
    "L'Encerclement": "Encirclement",
    "Un régiment dont les 4 côtés sont fermés par le bord, une forêt, un Barrage ou un ennemi est encerclé. Amenez votre régiment contre le mien.": "A regiment whose 4 sides are shut by the edge, a forest, a Barrage or an enemy is encircled. Bring your regiment against mine.",
    "Les cartes action": "Action cards",
    "Il me reste un côté libre. Vos cartes action sont au-dessus de votre main : touchez un Barrage, puis la case indiquée pour la condamner.": "I still have one free side. Your action cards are above your hand: tap a Barrage, then the marked cell to block it.",
    "L'étau se ferme": "The vice closes",
    "Mon régiment est encerclé : il ne peut plus se déplacer, et j'ai un seul tour pour le libérer. Finissez votre tour.": "My regiment is encircled: it can no longer move, and I have a single turn to free it. End your turn.",
    "Dernière chance": "Last chance",
    "Je tente une Rotation… sans pouvoir briser l'étau. Mon régiment est éliminé sans combat.": "I try a Rotation… and cannot break the vice. My regiment is eliminated without a fight.",

    // ── The last sheet (TutorialEnd, GUIDE_AFTER) ───────────────────────────
    "Vous savez jouer": "You know how to play",
    "Mon dernier régiment est tombé : la victoire est à vous. Il vous reste à découvrir :": "My last regiment has fallen: victory is yours. What is left to discover:",
    "Deux autres cartes action : la Rotation tourne un régiment, le Déplacement pousse un ennemi d'une case.": "Two more action cards: Rotation turns a regiment, Displacement pushes an enemy one cell.",
    "Sans élimination, un joueur peut proposer la fin : le camp dont les cartes gardent le plus de points l'emporte.": "Without an elimination, a player may offer to end the match: the side whose cards keep the most points wins.",
    "Le booster du jour vous donne des cartes pour bâtir votre propre deck.": "The booster of the day gives you cards to build your own deck.",
    "Toutes les règles, et cette partie d'entraînement, restent dans « Règles du jeu ».": "All the rules, and this training match, stay under \"Rules of the game\".",
    "Jouer contre l'IA": "Play against the AI",

    // ── The language switch (AccountScreen) ─────────────────────────────────
    "Auto : la langue de votre téléphone. Un choix fait ici vaut tant que le téléphone ne change pas de langue.": "Auto: the language of your phone. A choice made here holds as long as the phone keeps its language.",
  },
}
