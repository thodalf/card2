// The solo campaign: a ladder of 65 opponents in 13 chapters, with a story, and
// three stars to win on each. It is told in three seasons (SEASONS): the lost
// Charter, 7 chapters, then the lawless waters and the high winds, 3 chapters
// each, added afterwards. Pure data and functions (no React, no storage):
// what the player has done is one plain object, `campaign`, kept inside the
// progress object of progress.js (so it is saved and merged with it), and
// App.jsx turns what is won here into coins, boosters, cards and portraits.
//
// An opponent is the Solo bot with a face: a level and a style the engine
// already knows (DIFFICULTY and AGGRESSION in aiEngine.js), and what the
// campaign adds on top of them, a deck of its own (how many regiments, how
// many points) and its own action cards. The levels of the engine are far
// apart (normal beats facile 39 times in 40, see DIFFICULTY; the opponents of
// the first season stop at difficile, those of the second all play at expert,
// the fourth level), so the steps in
// between are made with the deck and the action cards. The figures were set by
// self-play, a reference bot in the player's seat (random 200-point deck, the
// usual action cards, playing first) against each opponent, 200 matches each;
// the table is under STAGES. Change a level, a deck or a hand with a
// measurement, like DIFFICULTY.

// ── Chapters ────────────────────────────────────────────────────────────
// `story`: what is read the first time the chapter opens (and again from its
// banner). `reward`: what the 15 stars of the chapter pay, once. `art`: the
// picture of the chapter, a file name under public/images/campaign/ (without
// its .webp), shown on its banner, on the sheets of its opponents and over its
// story; `storyArt` gives one per paragraph where the story moves. `season`:
// the season the chapter belongs to, the first when it has none. `crown`: the
// crown its last opponent wears (a picture, see stageCrown), the iron one when
// it names none.
export const CHAPTERS = [
  {
    id: 'lisiere', num: 'I', name: 'La Lisière', color: '#34d399', art: 'lisiere', crown: 'elfe', storyArt: ['charte', 'trone', 'lisiere'],
    story: [
      "Depuis trois siècles, aucun peuple du royaume ne fait la guerre à un autre. Les querelles se règlent sur le Plateau : vingt-cinq cases, des régiments d'encre et de carton, et une seule loi, la Charta Logica.",
      "Le vieux roi est mort cet hiver. Au matin, la Charte avait disparu de la salle du trône. Depuis, chacun réécrit les règles à sa façon, et les vieilles rancunes se réveillent.",
      "Vous étiez l'élève de l'archiviste royal. Il vous a laissé son jeu et une consigne : « Retrouve-la. Et souviens-toi qu'ici, tout se règle sur le Plateau. » La piste commence à la lisière de la forêt.",
    ],
    reward: { card: 'rare' },
  },
  {
    id: 'routes', num: 'II', name: 'Les Routes franches', color: '#fbbf24', art: 'route',
    story: [
      "La grand-route file vers le sud, d'auberge en forge. Ici, on ne vous demande pas d'où vous venez, seulement ce que vous jouez.",
      "Un colporteur est passé avec un coffret au sceau rouge. Tout le monde l'a vu, et chacun en a sa version.",
    ],
    reward: { card: 'rare' },
  },
  {
    id: 'cendres', num: 'III', name: 'Les Terres de cendre', color: '#f97316', art: 'forteresse', crown: 'orque',
    story: [
      "Derrière le péage, la montagne fume. Les orcs y tiennent une forteresse de pierre noire, et leurs tambours battent chaque soir depuis la nuit où le roi est mort.",
      "Ils ne sont pas vos ennemis : ils jouent selon la Charte, eux aussi. Mais chez eux, on ne répond qu'à ceux qui ont gagné le droit de poser la question.",
    ],
    reward: { card: 'rare' },
  },
  {
    id: 'foret', num: 'IV', name: 'La Forêt profonde', color: '#38bdf8', art: 'foret', crown: 'elfe',
    story: [
      "Au pied des montagnes de cendre, les arbres sont plus vieux que le royaume. On dit que la forêt profonde se souvient de tout, et qu'elle n'aime pas les questions.",
      "Le druide vit au cœur du bois. Avant lui, il y a celles et ceux qui le gardent.",
    ],
    reward: { card: 'ultra' },
  },
  {
    id: 'marches', num: 'V', name: 'Les Marches elfiques', color: '#c084fc', art: 'cite', crown: 'elfe',
    story: [
      "Au nord de la forêt, les elfes tiennent les Marches depuis plus longtemps que la Charte, qu'ils ont rédigée de leur main.",
      "Ils ne mentent jamais. Ils ne répondent pas non plus, tant qu'on ne les a pas battus.",
    ],
    reward: { card: 'ultra' },
  },
  {
    id: 'remparts', num: 'VI', name: 'Les Remparts', color: '#9fb4d6', art: 'remparts', crown: 'royale',
    story: [
      "La capitale se cache derrière trois enceintes. Depuis la mort du roi, le guet double les rondes, et l'on ne passe plus les portes sans montrer ce qu'on vaut sur le Plateau.",
      "Quelqu'un, au palais, sait que vous arrivez. Dans la ville basse, on a payé pour que vous n'alliez pas plus loin.",
    ],
    reward: { card: 'ultra' },
  },
  {
    id: 'cour', num: 'VII', name: 'La Cour', color: '#f87171', art: 'trone', crown: 'dragon',
    story: [
      "Le palais porte le deuil et ne parle que de succession. Dans ses couloirs, on joue plus serré que sur le Plateau.",
      "Quatre personnes savent ce qui s'est passé la nuit où le roi est mort. Aucune ne vous le dira de bon gré.",
    ],
    reward: { card: 'legendary' },
  },
  // Season II
  {
    id: 'port', season: 2, num: 'VIII', name: 'Le Port franc', color: '#e0a96d', art: 'port', storyArt: ['charte', 'trone', 'port'],
    story: [
      "La Charte a retrouvé sa vitrine, et vous une charge : la garder. En l'époussetant, vous découvrez sous les trois signatures une quatrième ligne. Elle est tracée, datée, et vide.",
      "L'archiviste n'en avait jamais parlé. Les registres, si : il y a trois siècles, on attendait quatre signataires. Le quatrième devait venir de la mer. Il n'est jamais monté jusqu'au trône.",
      "Depuis l'hiver, des navires rentrent au Port franc sans équipage, et sur les quais on ne règle plus rien sur le Plateau. Le régent vous confie la Charte et une plume neuve. Il vous faut un navire, et des marins qui acceptent de vous suivre.",
    ],
    reward: { card: 'ultra' },
  },
  {
    id: 'large', season: 2, num: 'IX', name: 'La Haute Mer', color: '#5fc9c0', art: 'large', crown: 'mer',
    story: [
      "La Sterne a quitté le port à la marée du soir, la Charte calée dans un coffre de liège. Au large, la loi du royaume ne porte pas plus loin que la voix.",
      "On appelle cela les eaux sans loi. Les corsaires y tiennent des îles, les prêtresses y lisent les marées, et sous la coque passent des gardes qui ne respirent pas le même air que vous.",
      "Tous connaissent celui qui règne sur ces vagues. Aucun ne vous mènera à lui sans vous avoir vu jouer.",
    ],
    reward: { card: 'ultra' },
  },
  {
    id: 'abysses', season: 2, num: 'X', name: 'Les Abysses', color: '#8b9cf9', art: 'abysses', crown: 'mer', storyArt: ['large', 'abysses', 'abysses'],
    story: [
      "Le Roi des mers n'a pas signé. Il vous a tendu un coquillage où l'on respire, et il a montré le fond.",
      "Sous les routes des navires s'étend un palais que la lumière n'atteint qu'à midi. Tout ce que la mer a pris y est rangé : les épaves, les cargaisons, les noms des équipages.",
      "Celle qui tient ces comptes attend depuis trois siècles la plume qu'on lui a refusée. Elle ne la prendra pas des mains du premier venu.",
    ],
    reward: { card: 'legendary' },
  },
  // Season III
  {
    id: 'cols', season: 3, num: 'XI', name: 'Le Col', color: '#a9b8c9', art: 'cols', storyArt: ['charte', 'port', 'cols'],
    story: [
      "Une cinquième ligne. Elle n'est pas tracée à l'encre : c'est un sillon, fin comme un cheveu, gravé à sec dans le parchemin. Aucun registre n'en parle.",
      "Depuis que la quatrième est remplie, le vent est tombé sur le royaume. Les moulins sont arrêtés, les voiles du Port franc pendent, et la fumée des cheminées monte toute droite.",
      "L'archiviste a fini par trouver une note en marge d'un vieux compte : « Pour ceux d'en haut, prévoir une échelle. » Personne n'a prévu d'échelle. Il reste la route du col, et elle se mérite.",
    ],
    reward: { card: 'ultra' },
  },
  {
    id: 'aires', season: 3, num: 'XII', name: 'Les Aires', color: '#e6c36a', art: 'aires', crown: 'plumes',
    story: [
      "Passé le col, le sentier s'arrête au bord du vide. La route continue quand même : des échelles, des passerelles de corde, des nids larges comme des granges accrochés à la falaise.",
      "Le peuple des aires ne descend jamais. Il regarde le royaume d'en haut depuis trois siècles, et il n'en pense pas grand bien.",
      "Ici, tout le monde sait pourquoi le vent s'est tu. Personne ne vous le dira avant de savoir ce que vous valez, les pieds sur une planche.",
    ],
    reward: { card: 'ultra' },
  },
  // (chapters XIII and XIV were put between the eyries and the city on
  // 2026-12-29, like III and VI before them: the city, which was XIII, is XV)
  {
    id: 'orages', season: 3, num: 'XIII', name: "La Mer d'orages", color: '#8f9be0', art: 'orages', crown: 'orages', storyArt: ['aires', 'orages', 'orages'],
    story: [
      "Les griffons de la Matriarche vous ont porté jusqu'où l'air se déchire, et pas plus loin. Entre les aires et la cité, il y a une mer. Elle est faite de nuages noirs, et elle gronde.",
      "Depuis que le vent s'est tu, l'orage ne passe plus : il reste là, à tourner sur lui-même. Une flotte y vit, des coques ventrues pendues à des voiles rapiécées, qui pêche la foudre à la ligne et la garde en bocaux.",
      "Ces gens-là ne sont sur aucune ligne de votre Charte, et ils s'en portent très bien. Ils vous feront traverser si vous tenez debout sur un pont qui bouge. Ils ont une façon de le vérifier.",
    ],
    reward: { card: 'ultra' },
  },
  {
    id: 'oeil', season: 3, num: 'XIV', name: "L'Œil du cyclone", color: '#cdd5de', art: 'oeil', crown: 'ouragan', storyArt: ['orages', 'oeil', 'oeil'],
    story: [
      "L'Amirale vous a déposé au pied d'un mur. Il monte plus haut que le regard, il tourne, et il est fait de tout l'orage du monde. Au milieu, il y a une porte de silence.",
      "Dans l'œil, rien ne bouge. Un palais de pierre pâle y flotte depuis toujours, et une cour y vit sans élever la voix : on dit qu'un mot trop fort suffirait à refermer le mur.",
      "Ils gardent le dernier passage vers la cité. Ils ne vous le refuseront pas. Ils attendront simplement que vous vous lassiez, comme tout ce qui est entré ici avant vous.",
    ],
    reward: { card: 'ultra' },
  },
  {
    id: 'nuees', season: 3, num: 'XV', name: 'La Cité des nuées', color: '#9fd3f5', art: 'nuees', crown: 'vents', storyArt: ['oeil', 'nuees', 'nuees'],
    story: [
      "L'Ouragan a écarté le mur du cyclone comme on tient une porte. Au-dessus de l'œil, il n'y a plus ni roche ni orage. Il y a une ville.",
      "Des tours blanches posées sur les nuages, des ponts que rien ne porte, des girouettes qui ne tournent plus. C'est d'ici que partaient les vents du royaume.",
      "Celui qui les retient siège sous la coupole. On dit qu'il a signé votre Charte il y a trois siècles, et que personne ne s'en est aperçu.",
    ],
    reward: { card: 'legendary' },
  },
]
// Read once the last opponent of the first season is beaten (EPILOGUE_ART: a
// picture per paragraph).
export const EPILOGUE_ART = ['antre', 'trone', 'charte']
export const EPILOGUE = [
  "Vous remontez l'escalier, la Charte sous le bras. Elle est plus lourde qu'un livre, et encore tiède.",
  "Le régent l'a fait replacer dans la salle du trône, sous verre. À côté, une plaque neuve porte trois signatures de nouveau lisibles, et une charge qui n'existait pas : la Garde de la Charte. Elle est à vous.",
  "Le royaume a retrouvé sa loi. Mais chaque adversaire de la route attend sa revanche, et il reste des étoiles à décrocher.",
]
// ── Seasons ─────────────────────────────────────────────────────────────
// The ladder is one list of chapters and of opponents; a season is a run of
// chapters with a story of its own, closed by an epilogue. An epilogue is read
// once its opponent (`after`) is beaten; `id` is what campaign.seen keeps.
export const SEASONS = [
  { n: 1, num: 'I', name: 'La Charte perdue' },
  { n: 2, num: 'II', name: 'Les Eaux sans loi' },
  { n: 3, num: 'III', name: 'Les Hauts Vents' },
]
export const EPILOGUES = [
  { id: 'epilogue', season: 1, after: 'braseor', title: 'La Garde de la Charte', color: '#fbbf24', pages: EPILOGUE, art: EPILOGUE_ART },
  {
    id: 'epilogue2', season: 2, after: 'ysmere', title: 'La Quatrième Ligne', color: '#8b9cf9', art: ['abysses', 'port', 'charte'],
    pages: [
      "La Reine des abysses a signé d'une encre qui ne sèche pas. La quatrième ligne n'est plus vide.",
      "Au Port franc, les navires sont rentrés avec leurs équipages, étonnés d'avoir dormi si longtemps. Sur les quais, on a ressorti les Plateaux.",
      "La Charte porte désormais quatre noms, et c'est toujours vous qui la gardez. En la remettant sous verre, vous remarquez, tout en bas, un trait que vous preniez pour une rayure. C'est une cinquième ligne.",
    ],
  },
  {
    id: 'epilogue3', season: 3, after: 'helian', title: 'La Cinquième Ligne', color: '#9fd3f5', art: ['nuees', 'charte', 'cols'],
    pages: [
      "L'Empereur des vents n'a rien signé. Il a passé le doigt sur le sillon, et il vous a regardé comme on regarde quelqu'un qui cherche ses lunettes avec ses lunettes sur le nez.",
      "Sa plume n'avait pas d'encre : le vent n'en laisse pas. Il y a trois siècles, il a gravé son nom à sec, personne n'a rien vu, et l'on a fait trois cents ans de lois sans lui. Vous avez frotté la ligne avec un peu de cendre. Le nom est apparu.",
      "Le vent est rentré au royaume avant vous. Les moulins tournent, les voiles du Port franc sont pleines. La Charte porte cinq noms. Vous avez cherché une sixième ligne. Deux fois. Il n'y en a pas.",
    ],
  },
]

// ── Goals ───────────────────────────────────────────────────────────────
// The first star is the win. The other two are a goal each, met in a match
// that is won. `result` is what App.jsx reports at the end of a match:
// {won, turns, lost, settled, feats}, where `turns` counts the player's own
// turns, `lost` the regiments the player lost, `settled` is true when the
// match ended on the count of regiments (agreement or quiet rule) rather than
// by elimination, and `feats` is what the turns earned (kill, supportKill,
// encircle...), as for the quests.
const few = n => (n > 1 ? `${n} régiments` : '1 régiment')
export const GOALS = {
  lost: { text: g => (g.n ? `Gagnez en perdant ${few(g.n)} au plus` : 'Gagnez sans perdre un seul régiment'), met: (g, r) => r.lost <= g.n },
  turns: { text: g => `Gagnez en ${g.n} tours ou moins`, met: (g, r) => r.turns <= g.n },
  elim: { text: () => 'Éliminez tous les régiments adverses', met: (g, r) => !r.settled },
  support: { text: () => 'Détruisez un régiment grâce à un Soutien', met: (g, r) => (r.feats?.supportKill || 0) > 0 },
  encircle: { text: () => 'Réussissez un Encerclement', met: (g, r) => (r.feats?.encircle || 0) > 0 },
}
export const goalText = g => GOALS[g.kind].text(g)
const lost = n => ({ kind: 'lost', n })
const turns = n => ({ kind: 'turns', n })
const ELIM = { kind: 'elim' }, SUPPORT = { kind: 'support' }, ENCIRCLE = { kind: 'encircle' }

// ── Opponents ───────────────────────────────────────────────────────────
// level, style: keys of AI_LEVELS and AI_PERSONALITIES in App.jsx.
// deck: regiments and points of the opponent's deck (a player's deck is 200
// points at most). powers: its action cards (the usual hand is two Barrages, a
// Rotation and a Déplacement). goals: the second and third stars.
// reward: the first win. intro / win / lose: what the opponent says before the
// match, once beaten, and when it wins.
const USUAL = ['block', 'block', 'switch', 'push']
const S = (id, chapter, name, title, portrait, level, style, cards, points, powers, goals, reward, intro, win, lose) =>
  ({ id, chapter, name, title, portrait, level, style, deck: { cards, points }, powers, goals, reward, intro, win, lose })
export const STAGES = [
  // I. La Lisière
  S('pim', 'lisiere', 'Pim', 'Gardien du sentier', 'gnome.jpg', 'facile', 'equilibre', 5, 120, [], [ELIM, lost(1)], { coins: 10 },
    "Halte ! Nul n'entre dans la forêt sans battre le gardien du sentier. Rassure-toi, je joue lentement : j'ai trois cents ans.",
    "Bien joué, jeune scribe. La nuit où le roi est mort, une ombre immense est passée au-dessus des arbres. Demande à la fée, elle vole plus haut que moi.",
    "Reviens quand tu sauras poser tes régiments. Le sentier ne bouge pas."),
  S('lueur', 'lisiere', 'Lueur', 'Fée des clairières', 'foret_fee.jpg', 'facile', 'agressif', 6, 140, ['push'], [turns(14), lost(2)], { coins: 10 },
    "Une ombre ? Je l'ai vue, oui. Mais je ne dis rien gratuitement. Attrape-moi d'abord, si tu peux !",
    "Tu vises juste. L'ombre filait vers le nord, et les oiseaux se sont tus jusqu'à l'aube. Maud, l'herboriste, a ramassé quelque chose ce matin-là.",
    "Trop tard ! Mes régiments étaient déjà partout."),
  S('maud', 'lisiere', 'Maud', 'Herboriste', 'foret_herboriste.jpg', 'facile', 'defensif', 6, 160, ['block'], [SUPPORT, lost(1)], { coins: 10 },
    "Doucement, vous piétinez mes simples. Une partie, et je vous montre ce que j'ai trouvé. Je vous préviens : je ne laisse rien au hasard.",
    "Tenez. Un éclat de cire rouge, le sceau royal. Il était au pied du jeune tréant, celui qui ne dort jamais.",
    "La patience, voilà ce qui vous manque. Repassez."),
  S('brindille', 'lisiere', 'Brindille', 'Jeune tréant', 'foret_treant.jpg', 'facile', 'defensif', 7, 180, ['block', 'block', 'block'], [ENCIRCLE, lost(2)], { coins: 10 },
    "Brindille garde. Brindille plante ses racines, et plus personne ne passe.",
    "Toi, passer. Un coffret est tombé du ciel, cette nuit-là. Le faune l'a pris. Le faune prend tout.",
    "Racines partout. Toi, plus bouger."),
  S('sylas', 'lisiere', 'Sylas', 'Faune, maître de la lisière', 'foret_faune.jpg', 'facile', 'opportuniste', 8, 200, USUAL, [turns(18), lost(2)], { coins: 25, boosters: 1 },
    "Le coffret au sceau rouge ? Joli objet. Je l'ai gagné... enfin, trouvé. Joue-le-moi, et je te dirai où il est parti.",
    "Tu joues mieux que tu n'écoutes. Le coffret, je l'ai vendu à un colporteur qui prenait la grand-route. Il pesait le poids d'un gros livre.",
    "Encore un air de flûte pour qui a perdu ?"),

  // II. Les Routes franches
  S('odon', 'routes', 'Odon', 'Colporteur', 'hobbit.jpg', 'normal', 'defensif', 5, 130, ['switch'], [ELIM, lost(2)], { coins: 15 },
    "Le coffret ? Je l'ai porté trois jours, il m'a valu trois nuits blanches. Battez-moi et je vous raconte. Perdez, et vous portez mon sac.",
    "Il bourdonnait, ce coffret, comme une ruche. Je l'ai laissé à la barde de l'auberge contre une chanson.",
    "Tenez, mon sac. Attention, il est lourd."),
  S('liselle', 'routes', 'Liselle', 'Barde de la grand-route', 'bard.jpg', 'normal', 'opportuniste', 6, 150, ['switch', 'push'], [SUPPORT, lost(2)], { coins: 15 },
    "Un coffret qui bourdonne, cela fait une belle chanson. Vous en voulez la fin ? Gagnez-la.",
    "Je n'ai pas su l'ouvrir. Les nains de la forge Rougefer, eux, viennent à bout de n'importe quelle serrure.",
    "Je vous dédie le prochain couplet : celui de la défaite."),
  S('hilda', 'routes', 'Hilda Rougefer', 'Forgeronne', 'nain_femme.jpg', 'normal', 'defensif', 6, 170, ['block', 'block'], [turns(18), lost(2)], { coins: 15 },
    "On n'ouvre pas une serrure royale pour le plaisir. Montre-moi d'abord que tu sais tenir une ligne.",
    "Solide. La serrure, c'est mon frère qui l'a forcée. Va le voir, et ne lui dis pas que je t'ai laissé gagner. Je ne t'ai rien laissé.",
    "Une ligne qui plie n'est pas une ligne. Recommence."),
  S('torvald', 'routes', 'Torvald Rougefer', 'Maître de forge', 'nain.jpg', 'normal', 'agressif', 7, 185, ['block', 'push'], [ENCIRCLE, lost(3)], { coins: 15 },
    "Ma sœur t'envoie ? Alors tu frappes fort. Voyons si tu frappes juste.",
    "Le coffret était vide. Vide, mais chaud, comme si on venait d'en retirer une braise. Les orcs du péage me l'ont confisqué au col.",
    "Trop tendre. Je te repasse au feu quand tu veux."),
  S('grask', 'routes', 'Grask', 'Capitaine du péage', 'orc.jpg', 'normal', 'agressif', 8, 200, USUAL, [ELIM, lost(3)], { coins: 35, boosters: 1 },
    "Personne ne franchit mon col sans payer. Toi, tu paieras en régiments.",
    "Tu passes. Garde la boîte : des griffes ont marqué le couvercle, et aucune bête de mes montagnes n'en a d'aussi larges. Montre-la au chaman de la forteresse, s'il te laisse monter jusqu'à lui.",
    "Le col reste fermé. Au suivant !"),

  // III. Les Terres de cendre
  S('kragg', 'cendres', 'Kragg', 'Arbalétrier du rempart', 'orc_arbaletrier.jpg', 'normal', 'defensif', 8, 198, ['block', 'block', 'block', 'push'], [SUPPORT, lost(3)], { coins: 18 },
    "Halte. Un pas de plus sur ce pont et mon carreau part. Pose ton jeu : c'est la seule monnaie qui passe ici.",
    "Tu vises mieux que moi. Monte. Le Tambour bat le rappel dans la cour ; il ne s'arrête que pour ceux qui le font taire.",
    "Demi-tour. Le pont est long quand on le refait à reculons."),
  S('dhum', 'cendres', 'Dhum', 'Tambour de guerre', 'orc_tambour.jpg', 'normal', 'agressif', 8, 196, ['block', 'switch', 'push', 'push'], [turns(22), lost(4)], { coins: 18 },
    "Tu entends ? C'est le rythme de la charge. Mes régiments marchent dessus, et les tiens vont courir.",
    "Silence... Voilà longtemps. Depuis la nuit du roi, je bats pour couvrir un autre bruit : quelque chose gronde sous la montagne. Les chiens de Varka l'ont senti les premiers.",
    "Boum. Boum. Tu n'as pas tenu la mesure."),
  S('varka', 'cendres', 'Varka', 'Maître-chien', 'orc_dresseur.jpg', 'normal', 'opportuniste', 8, 202, USUAL, [ENCIRCLE, lost(3)], { coins: 18 },
    "Mes bêtes ne mordent que les perdants. Elles te regardent déjà.",
    "Couché ! Ils t'aiment bien. Cette nuit-là, la meute a hurlé vers le ciel, pas vers la plaine. Ysha a suivi la piste : elle suit tout ce qui laisse une trace.",
    "Ils ont faim. Ne traîne pas."),
  S('ysha', 'cendres', 'Ysha', 'Chasseuse des crêtes', 'orc_chasseuse.jpg', 'normal', 'equilibre', 8, 206, ['block', 'switch', 'switch', 'push'], [turns(22), lost(4)], { coins: 18 },
    "Je te piste depuis le péage. Tu marches bruyamment, pour quelqu'un qui cherche quelque chose.",
    "Belle prise. J'ai trouvé des écailles sur la crête, encore chaudes, larges comme mon bouclier. Le chaman les garde. Il dit qu'il a déjà vu les mêmes, dessinées sur un très vieux traité.",
    "Tu laisses trop de traces. Reviens plus léger."),
  S('morgash', 'cendres', 'Morgash', 'Chaman de la forteresse', 'orc_chaman.jpg', 'normal', 'agressif', 9, 207, [...USUAL, 'push'], [ELIM, lost(4)], { coins: 40, boosters: 1 },
    "Les esprits m'ont dit qu'un scribe viendrait avec une boîte vide. Ils ne m'ont pas dit s'il méritait qu'on lui réponde. Demandons au Plateau.",
    "Les esprits se taisent : tu as gagné. Ces griffes et ces écailles sont du même être. Nos anciens l'appelaient le Feu-qui-compte, et ne jouaient jamais contre lui. Le druide de la forêt profonde en sait plus long : porte-lui la boîte.",
    "Les esprits rient. Moi aussi."),

  // IV. La Forêt profonde
  S('nerys', 'foret', 'Nérys', 'Archère des hautes branches', 'foret_archere.jpg', 'normal', 'equilibre', 8, 205, USUAL, [SUPPORT, lost(3)], { coins: 20 },
    "Tu as fait dix pas de trop. Pose ton jeu : je ne tire que sur ceux qui refusent une partie.",
    "Tu vois loin. Le druide ne reçoit plus personne depuis la nuit de l'ombre. La rôdeuse connaît le chemin.",
    "Dix pas en arrière. Et ne te retourne pas."),
  S('sorrel', 'foret', 'Sorrel', 'Rôdeuse au faucon', 'foret_rodeuse.jpg', 'normal', 'opportuniste', 8, 215, [...USUAL, 'push'], [turns(20), lost(4)], { coins: 20 },
    "Mon faucon te suit depuis le col. Il dit que tu joues vite. Moi, je frappe là où on ne regarde pas.",
    "Il avait raison. Suis la rivière jusqu'au chêne fendu. Et salue Bram de ma part, si son blaireau te laisse approcher.",
    "Tu regardais le faucon. Il fallait regarder le Plateau."),
  S('bram', 'foret', 'Bram', 'Nain des bois', 'foret_nain.jpg', 'normal', 'defensif', 9, 225, [...USUAL, 'block'], [ELIM, lost(4)], { coins: 20 },
    "Le blaireau ne t'aime pas. Moi, j'attends de voir. On joue ?",
    "Il t'aime bien, finalement. Le druide est derrière le bosquet de la dryade. Elle, elle n'aime personne.",
    "Le blaireau avait raison."),
  S('ormeline', 'foret', 'Ormeline', 'Dryade du bosquet', 'foret_dryade.jpg', 'normal', 'defensif', 9, 240, [...USUAL, 'block', 'block'], [ENCIRCLE, lost(3)], { coins: 20 },
    "Les gens des villes viennent toujours demander. Jamais écouter. Joue, et tais-toi.",
    "Tu as écouté. Passe. Dis-lui que la forêt a eu peur, cette nuit-là, pour la première fois depuis mille ans.",
    "Tu faisais trop de bruit."),
  S('alderic', 'foret', 'Aldéric', 'Druide du cœur du bois', 'foret_druide.jpg', 'difficile', 'equilibre', 7, 175, USUAL, [SUPPORT, lost(3)], { coins: 45, boosters: 1 },
    "Montre-moi ce couvercle... Je vois. Avant de te répondre, je dois savoir si tu es digne de la réponse.",
    "On ne vole pas la Charte, mon enfant : on la gagne. Quelqu'un a défié le roi mourant, et l'a battu. Les elfes ont rédigé la Charte ; eux savent qui avait le droit de lancer ce défi.",
    "Pas encore. La forêt a tout son temps."),

  // V. Les Marches elfiques
  S('ilwen', 'marches', 'Ilwen', 'Sentinelle des Marches', 'elf_foret.jpg', 'difficile', 'defensif', 7, 180, USUAL, [turns(22), lost(4)], { coins: 25 },
    "Les Marches sont fermées à qui se presse. Montre-moi que tu sais attendre.",
    "Tu sais attendre. Passe la première porte. La suivante danse.",
    "Trop de hâte. Les Marches restent fermées."),
  S('aelys', 'marches', 'Aëlys', 'Danseuse de lames', 'foret_lames.jpg', 'difficile', 'agressif', 7, 190, ['block', 'switch', 'switch', 'push'], [ELIM, lost(4)], { coins: 25 },
    "Deux lames, deux fronts. La plupart ne voient venir que la première.",
    "Tu as vu les deux. La gardienne des bouleaux tient les archives. Parle-lui bas.",
    "Tu n'as vu que la première."),
  S('linaelle', 'marches', 'Linaëlle', 'Gardienne des archives', 'elf.jpg', 'difficile', 'equilibre', 8, 190, USUAL, [SUPPORT, lost(4)], { coins: 25 },
    "Vous voulez lire le bas de la Charte ? Nous en gardons la copie. Elle se mérite, ligne après ligne.",
    "Trois signatures. Le roi, la reine, et une troisième, grattée sur l'original. Notre copie la montre encore, mais je ne lis pas cette langue. Vespera, peut-être.",
    "La copie retourne au coffre. Revenez."),
  S('vespera', 'marches', 'Vespera', 'Elfe noire, lectrice des langues mortes', 'elf_noir.jpg', 'difficile', 'opportuniste', 8, 195, [...USUAL, 'switch'], [ENCIRCLE, lost(5)], { coins: 25 },
    "Je lis toutes les langues, surtout celles qu'on a voulu effacer. Mon prix est simple : surprends-moi.",
    "Surprise. C'est une langue de feu, plus vieille que les nôtres. Elle dit : « Premier Signataire ». La capitaine sait où il dort ; elle a juré de n'en rien dire.",
    "Prévisible. Reviens avec une idée."),
  S('faera', 'marches', 'Faëra', 'Capitaine des Marches', 'elf_sylvestre.jpg', 'difficile', 'equilibre', 8, 205, USUAL, [turns(22), lost(4)], { coins: 60, boosters: 1 },
    "J'ai juré le silence au vieux roi. Un serment ne tombe que devant qui me bat à la loyale.",
    "Mon serment est levé. Le Premier Signataire dort sous la capitale, et la Cour le sait. Quelqu'un, là-bas, a gratté son nom.",
    "Mon serment tient. Toi, non."),

  // VI. Les Remparts
  S('bertrand', 'remparts', 'Bertrand', 'Garde du guet', 'homme_garde.jpg', 'difficile', 'defensif', 8, 204, ['block', 'block', 'block', 'push'], [ENCIRCLE, lost(4)], { coins: 28 },
    "Les portes ferment au couchant, et pour vous elles sont fermées depuis ce matin. Ordre d'en haut. À moins que vous ne me preniez la herse sur le Plateau.",
    "La herse est à vous. Je ne sais pas qui a donné l'ordre : il est arrivé scellé de cire grise, pas de cire rouge. Demandez au ménestrel, il sait tout ce qui se dit en ville.",
    "Circulez. Le guet a l'œil sur vous."),
  S('colin', 'remparts', 'Colin', 'Ménestrel', 'homme_menestrel.jpg', 'difficile', 'opportuniste', 8, 203, ['block', 'switch', 'switch', 'push'], [turns(22), lost(5)], { coins: 28 },
    "Un scribe qui cherche la Charte ! Voilà le refrain qui manquait à ma ballade. Voyons s'il finit en triomphe ou en complainte.",
    "En triomphe, donc. La cire grise, c'est celle de la tour du mage. L'alchimiste de la rue des Fours lui en fond chaque semaine : allez le voir, il parle volontiers quand il perd.",
    "En complainte. On la chantera ce soir dans toutes les tavernes."),
  S('anselme', 'remparts', 'Maître Anselme', 'Alchimiste', 'homme_alchimiste.jpg', 'difficile', 'equilibre', 8, 200, USUAL, [SUPPORT, lost(4)], { coins: 28 },
    "Chut, la cornue chauffe. Vous voulez savoir pour qui je travaille ? Tout a un prix, jeune scribe, et le mien se règle en régiments.",
    "Remarquable dosage. Oui, la cire grise vient de chez moi. Le mage m'a aussi commandé de quoi sceller sa tour pour un siècle : cet homme a peur, et pas de vous. Prenez garde en sortant, quelqu'un vous attend dans la ruelle.",
    "Trop de hâte, pas assez de mesure. Recommencez l'expérience."),
  S('corbin', 'remparts', 'Corbin', 'Spadassin', 'homme_spadassin.jpg', 'difficile', 'agressif', 8, 206, ['block', 'switch', 'push', 'push'], [ELIM, lost(5)], { coins: 28 },
    "Rien de personnel. On m'a payé pour que vous n'alliez pas plus haut que cette ruelle, et je tiens toujours mes contrats.",
    "Contrat rompu, alors. Gardez votre bourse : c'est le mage qui payait, en pièces si vieilles que personne n'en veut. Pour monter à sa tour, il faut passer la garde royale. Bonne chance avec Sire Aymeric.",
    "Contrat rempli. Rentrez chez vous, c'est compris dans le prix."),
  S('aymeric', 'remparts', 'Sire Aymeric', 'Chevalier de la garde royale', 'homme_chevalier.jpg', 'difficile', 'equilibre', 8, 202, [...USUAL, 'push'], [turns(23), lost(5)], { coins: 80, boosters: 1 },
    "J'ai juré de garder le palais tant que le trône est vide. Vous n'êtes ni un ennemi ni un ami : vous êtes une question. Je la tranche à ma façon.",
    "Vous jouez franc, cela devient rare. Passez. La tour du mage est au bout de la galerie nord. Il s'y est enfermé la nuit où le roi est mort, et depuis il ne répond qu'à ceux qui forcent sa porte.",
    "Le palais reste clos. Revenez quand vous aurez la main plus sûre."),

  // VII. La Cour
  S('morvan', 'cour', 'Morvan', 'Mage de la tour', 'mage.jpg', 'difficile', 'defensif', 8, 208, [...USUAL, 'block'], [SUPPORT, lost(5)], { coins: 30 },
    "J'ai gratté ce nom sur ordre du roi, il y a quarante ans. On ne réveille pas ce qui dort. Je vous arrêterai ici.",
    "Soit. Le roi voulait qu'on l'oublie. Son frère, lui, n'a jamais su. Allez donc lui apprendre sur quoi le trône est posé.",
    "La tour reste close. C'est mieux pour tout le monde."),
  S('godefroy', 'cour', 'Godefroy', 'Régent du royaume', 'roi.jpg', 'difficile', 'agressif', 8, 212, USUAL, [ELIM, lost(5)], { coins: 30 },
    "Mon frère est mort en perdant sa dernière partie, et me voilà régent d'un royaume sans loi. Si vous cherchez la Charte, prouvez que vous sauriez la défendre.",
    "Vous jouez comme lui dans ses belles années. La reine était dans la salle, cette nuit-là. Elle a tout vu.",
    "Le royaume ne peut pas s'offrir une défaite de plus."),
  S('isaure', 'cour', 'Isaure', 'Reine du royaume', 'reine.jpg', 'difficile', 'equilibre', 8, 216, [...USUAL, 'push'], [turns(23), lost(5)], { coins: 30 },
    "J'ai vu l'adversaire de mon époux. Il n'est pas entré par la porte. Avant de vous dire son nom, je veux savoir si vous tiendrez plus longtemps que lui.",
    "Vous tiendrez. C'était le Dragon. Il a posé la Charte entre eux, il a joué, il a gagné, et il l'a reprise. La prêtresse du Soleil garde l'escalier.",
    "Mon époux a tenu vingt tours. Vous, moins."),
  S('solene', 'cour', 'Solène', 'Prêtresse du Soleil', 'magesolairesansfond.jpg', 'difficile', 'opportuniste', 9, 220, [...USUAL, 'switch'], [ENCIRCLE, lost(5)], { coins: 30 },
    "Sous ce temple dort celui qui a signé le premier. Je ne garde pas la porte contre vous : je vous garde, vous, de ce qu'il y a derrière.",
    "Alors descendez. Il ne méprise qu'une chose : ceux qui trichent avec leurs propres règles. Jouez droit.",
    "Ce n'est pas encore l'heure. Lui ne vous laisserait pas de seconde chance ; moi, si."),
  S('braseor', 'cour', 'Braséor', 'Le Premier Signataire', 'dragon.jpg', 'difficile', 'agressif', 9, 228, [...USUAL, 'block', 'push'], [ELIM, lost(4)], { coins: 150, boosters: 2, skin: true },
    "J'ai signé cette Charte avant que vos royaumes aient un nom. Je l'ai reprise la nuit où votre roi est mort : plus personne ici ne la méritait. Prouve-moi que j'ai tort.",
    "... Bien. Il reste donc quelqu'un qui joue selon la règle. Reprends-la. Et garde-la mieux qu'eux.",
    "Vingt-cinq cases, et tu n'en tenais plus une seule. La Charte reste avec moi."),

  // ── Season II ──
  // VIII. Le Port franc
  S('titouan', 'port', 'Titouan', 'Mousse de la Sterne', 'port_mousse.jpg', 'expert', 'opportuniste', 7, 172, ['block', 'switch', 'push'], [turns(22), lost(4)], { coins: 32 },
    "Vous cherchez un navire ? La Sterne appareille dès qu'elle a un équipage. Moi, j'embarque avec qui me bat. C'est la règle des mousses, je viens de l'inventer.",
    "D'accord, je porte vos sacs. Mais la Sterne n'a ni filets ni vivres. Voyez Maëlle, sur le quai des pêcheurs : elle ne vend plus rien à ceux qui partent au large.",
    "Perdu ! Vous me devez une lanterne neuve."),
  S('maelle', 'port', 'Maëlle', 'Pêcheuse du quai', 'port_pecheuse.jpg', 'expert', 'defensif', 7, 178, ['block', 'block', 'block', 'switch', 'push'], [ENCIRCLE, lost(4)], { coins: 32 },
    "Au large ? Mon homme y est parti à l'automne. Son bateau est rentré tout seul, les filets pleins. Montrez-moi que vous savez où vous mettez les pieds.",
    "Vous savez. Prenez mes filets. Son bateau portait une marque sur l'étrave, comme un sceau posé par en dessous. La vigie du phare en a vu d'autres.",
    "La mer vous avalerait en une marée. Restez à quai."),
  S('jorick', 'port', 'Jorick', 'Vigie du phare', 'port_vigie.jpg', 'expert', 'equilibre', 7, 186, USUAL, [SUPPORT, lost(4)], { coins: 32 },
    "De là-haut, je vois tout ce qui rentre. Depuis l'hiver, je compte surtout ce qui ne rentre pas. Une partie, et je vous ouvre mon registre.",
    "Douze navires, douze marques. Tous revenus par temps calme, le pont sec. Les hommes n'ont pas été jetés à l'eau : ils sont descendus. Garrec était sur le dernier, et lui a refusé de suivre.",
    "Vous ne voyez pas venir un coup à trois cases. Que feriez-vous d'un grain ?"),
  S('garrec', 'port', 'Garrec', 'Harponneur', 'port_harponneur.jpg', 'expert', 'agressif', 7, 192, ['block', 'switch', 'push', 'push'], [turns(22), lost(5)], { coins: 32 },
    "J'ai vu ce qui est monté le long de la coque. Je n'en parle pas à ceux qui ont les mains douces. Voyons les vôtres.",
    "Des gardes à écailles, un trident chacun. Ils n'ont frappé personne. Ils ont montré le fond, et les gars ont suivi comme on suit un huissier. Pour aller voir cela de près, il vous faut l'accord du maître d'équipage.",
    "Mains douces. Je m'en doutais."),
  S('kervoal', 'port', 'Kervoal', "Maître d'équipage", 'port_bosco.jpg', 'expert', 'equilibre', 8, 194, USUAL, [ELIM, lost(5)], { coins: 85, boosters: 1 },
    "On ne monte pas sur mon pont avec un livre sous le bras et une plume au chapeau. Ici, c'est moi qui fais la loi, et elle tient en un mot : gagnez.",
    "Larguez tout ! La Sterne est à vous jusqu'au retour. Cap au large : la navigatrice vous attend à la barre, et elle n'a pas l'habitude qu'on lui dise où aller.",
    "À terre. Mon pont n'est pas une salle d'étude."),

  // IX. La Haute Mer
  S('zelie', 'large', 'Zélie', 'Navigatrice de la Sterne', 'large_navigatrice.jpg', 'expert', 'equilibre', 8, 184, ['block', 'switch', 'switch', 'push'], [SUPPORT, lost(4)], { coins: 34 },
    "Vous voulez trouver quelqu'un qui n'est sur aucune carte. Je trace ma route comme je joue : sans rien laisser au vent. À vous.",
    "Bien calculé. Il y a un blanc sur mes cartes, toujours au même endroit, et les courants en font le tour. Une prêtresse des marées vit sur l'îlot voisin. Elle saura ce que ce blanc recouvre.",
    "Vous dérivez. Je reprends la barre."),
  S('morwenna', 'large', 'Morwenna', 'Prêtresse des marées', 'large_pretresse.jpg', 'expert', 'defensif', 8, 192, ['block', 'block', 'block', 'switch', 'push'], [turns(23), lost(4)], { coins: 34 },
    "La marée monte pour tout le monde, scribe, et elle ne négocie pas. Voyons si vous savez reculer à temps.",
    "Vous savez. Le blanc de vos cartes, c'est la cour du Roi des mers. Il y a trois siècles, la mer a envoyé son héraut signer votre Charte. Vos marchands l'ont renvoyé du port : ils ne voulaient pas partager les routes. Ses gardes ne laissent plus approcher personne.",
    "La marée vous a pris de vitesse. Elle fait toujours cela."),
  S('nair', 'large', 'Naïr', 'Garde triton', 'large_triton.jpg', 'expert', 'agressif', 8, 194, ['block', 'switch', 'push', 'push'], [ELIM, lost(5)], { coins: 34 },
    "Ces eaux ont un maître. Aucune coque ne passe sans son accord, et il ne le donne plus aux gens de terre.",
    "Tu joues selon une règle. Les autres n'en avaient pas. Passe. Mais le capitaine Sombrelame tient le détroit, et lui ne sert que lui-même.",
    "Demi-tour. La prochaine fois, je ne monterai pas seul."),
  S('sombrelame', 'large', 'Sombrelame', 'Capitaine corsaire', 'large_corsaire.jpg', 'expert', 'opportuniste', 8, 204, USUAL, [ENCIRCLE, lost(5)], { coins: 34 },
    "Une Charte ? Charmant. Dans mon détroit, la seule loi est la mienne, et elle change avec le vent. Jouons : si je gagne, je garde le livre.",
    "Gardez-le, il porte malheur. J'ai payé mon passage au Roi des mers pendant vingt ans ; depuis l'hiver, il refuse mon or. Il dit qu'on lui doit autre chose. Suivez les lumières sous l'eau.",
    "Le livre est à moi. Je le ferai relier en peau de requin."),
  S('thalor', 'large', 'Thalor', 'Roi des mers', 'large_roi.jpg', 'expert', 'equilibre', 8, 204, [...USUAL, 'push'], [turns(23), lost(5)], { coins: 95, boosters: 1 },
    "Trois siècles. La mer vous a envoyé son héraut, et vous lui avez fermé le port. Vous venez tendre la plume maintenant que vos navires rentrent vides ? Gagnez d'abord le droit de parler.",
    "Vous parlez bien, sur le Plateau. Mais ce n'est pas mon nom qu'il faut au bas de votre livre. La loi de la mer se garde plus bas, là où tombe tout ce que nous prenons. Descendez, et dites à la Reine que je vous ai laissé passer.",
    "La mer garde ce qu'elle a pris. Rentrez le dire aux vôtres."),

  // X. Les Abysses
  S('ewen', 'abysses', 'Ewen', 'Noyé de la première épave', 'abysse_noye.jpg', 'expert', 'defensif', 8, 206, ['block', 'block', 'block', 'block', 'switch', 'push'], [ENCIRCLE, lost(4)], { coins: 36 },
    "Je suis descendu le premier, il y a trois cents ans. Depuis, j'accueille les nouveaux. Asseyez-vous. On a le temps, ici.",
    "Vous n'êtes pas venu pour rester, alors. Les équipages dorment dans la grande salle, tous entiers. Elle ne leur veut aucun mal : elle les garde en gage. La sorcière des fonds éclaire le chemin, quand elle veut bien.",
    "Restez donc. Il y a de la place sur le banc."),
  S('varech', 'abysses', 'Mère Varech', 'Sorcière des fonds', 'abysse_sorciere.jpg', 'expert', 'opportuniste', 8, 204, ['block', 'switch', 'switch', 'push', 'push'], [turns(23), lost(5)], { coins: 36 },
    "Une petite lumière dans le noir, et tout le monde vient voir. Toi aussi, tu es venu. Approche, que je te montre ce qu'il y a derrière.",
    "Tiens, celui-là mord. Prends ma lanterne. La Reine tient un registre : chaque navire refusé au port, il y a trois siècles, y est inscrit, et chaque navire pris depuis, en face. Elle veut que les deux colonnes tombent juste. Son champion garde la porte.",
    "Encore un qui regardait la lumière."),
  S('karkin', 'abysses', 'Karkin', 'Champion de la Reine', 'abysse_crabe.jpg', 'expert', 'defensif', 8, 206, ['block', 'block', 'switch', 'push', 'push'], [SUPPORT, lost(5)], { coins: 36 },
    "Je ne recule pas. Je ne sais pas le faire. Cherche le défaut de mon armure si tu veux : d'autres ont cherché.",
    "Tu l'as trouvé. Passe. Elle ne te recevra pas avant que sa sirène ait sonné, et sa sirène ne sonne que pour ceux qui la battent.",
    "Pas de défaut. Je te l'avais dit."),
  S('nerine', 'abysses', 'Nérine', 'Sirène, héraut de la Reine', 'abysse_sirene.jpg', 'expert', 'agressif', 8, 208, ['block', 'switch', 'push', 'push', 'push'], [turns(24), lost(6)], { coins: 36 },
    "C'est mon aïeule qu'on a renvoyée de votre port, la plume à la main. J'ai appris sa honte par cœur. Voyons si vous valez mieux que ceux qui l'ont chassée.",
    "Vous êtes descendu jusqu'ici pour la rendre, cette plume. Je vais sonner. Ne lui mentez pas : elle sait le compte de tout.",
    "Remontez. Dites-leur qu'on vous a renvoyé, vous aussi."),
  S('ysmere', 'abysses', 'Ysmère', 'Reine des abysses', 'abysse_reine.jpg', 'expert', 'equilibre', 9, 212, [...USUAL, 'block', 'push'], [ELIM, lost(5)], { coins: 160, boosters: 2, skin: true },
    "Trois siècles que je tiens les comptes de la mer. Vos pères ont refusé ma signature, alors j'ai pris ce qu'on me devait, navire après navire. Vous m'apportez une plume ? Jouons la dette.",
    "Le compte est juste. Donnez. Voilà longtemps que j'attends qu'on me la tende au lieu de me la refuser. Vos équipages remonteront avec la marée.",
    "La colonne reste ouverte. Je prendrai le prochain navire, et celui d'après."),

  // XI. Le Col
  S('lison', 'cols', "Lison", "Bergère du col", 'col_bergere.jpg', 'expert', 'equilibre', 8, 190, ['block', 'switch', 'push'], [SUPPORT, lost(4)], { coins: 32 },
    "Mes chèvres ne montent plus au-dessus du refuge. Elles sentent quand l'air ne bouge pas. Vous voulez passer ? Jouez d'abord. J'ai tout mon temps, et elles aussi.",
    "Vous jouez mieux que mes chèvres, c'est déjà cela. Le guide est au dernier cairn. Il n'emmène plus personne depuis que le vent est tombé : il dit qu'un col sans vent, cela cache quelque chose.",
    "Redescendez. Mes chèvres auraient vu ce coup-là."),
  S('bastien', 'cols', "Bastien", "Guide de haute route", 'col_guide.jpg', 'expert', 'equilibre', 8, 194, USUAL, [turns(22), lost(4)], { coins: 32 },
    "Trente ans que je passe ce col, et je ne l'avais jamais entendu se taire. Je n'encorde pas un inconnu. Montrez-moi comment vous posez vos pieds.",
    "Le pas est sûr. Je vous mène au refuge. L'ermite y garde une cloche qui sonnait toute seule les jours de grand vent. Elle n'a pas sonné depuis l'hiver, et il prétend savoir pourquoi.",
    "Vous glissez sur du plat. On redescend."),
  S('anthelme', 'cols', "Frère Anthelme", "Ermite du refuge", 'col_ermite.jpg', 'expert', 'defensif', 8, 198, ['block', 'block', 'block', 'switch', 'push'], [ENCIRCLE, lost(4)], { coins: 32 },
    "Le silence, je l'ai cherché quarante ans. Maintenant qu'il est là, il ne me plaît pas. Asseyez-vous, et jouons : c'est encore ce qui fait le moins de bruit.",
    "Ma cloche ne sonne plus parce qu'on a rappelé le vent, comme on rappelle un chien. Cela vient d'en haut, bien au-dessus du col. La chasseresse a vu des ailes sur les crêtes. Demandez-lui.",
    "Restez pour la nuit. Vous repartirez par où vous êtes venu."),
  S('sabine', 'cols', "Sabine", "Chasseresse des crêtes", 'col_chasseresse.jpg', 'expert', 'agressif', 8, 200, ['block', 'switch', 'push', 'push'], [ELIM, lost(5)], { coins: 32 },
    "Je ne tire pas sur ce qui a un visage. Ceux des crêtes en ont un, et des ailes avec. Ils nous observent depuis l'hiver. Voyons si vous méritez que je vous dise d'où.",
    "Bien visé. Ils nichent sur la grande falaise, de l'autre côté du col. Mais le col a un gardien, et sa consigne est plus vieille que lui : ne laisser monter personne du royaume.",
    "Manqué. Sur les crêtes, on ne tire qu'une fois."),
  S('guilhem', 'cols', "Guilhem", "Gardien du col", 'col_gardien.jpg', 'expert', 'defensif', 9, 204, [...USUAL, 'block'], [ELIM, lost(5)], { coins: 85, boosters: 1 },
    "Ma consigne a trois cents ans : personne d'en bas ne monte. On ne m'a jamais dit pourquoi, et je ne l'ai jamais demandé. Vous voulez passer ? Il faudra me passer dessus.",
    "Trois cents ans de consigne, et il suffisait de perdre. Passez. Dites-leur là-haut que le col est ouvert. Ils ne vous croiront pas : ce sont eux qui l'ont fait fermer.",
    "La consigne tient. Bonne descente."),

  // XII. Les Aires
  S('ilan', 'aires', "Ilan", "Apprenti fauconnier", 'aire_fauconnier.jpg', 'expert', 'equilibre', 8, 198, ['block', 'switch', 'switch', 'push'], [SUPPORT, lost(4)], { coins: 34 },
    "Mon faucon ne monte plus plus haut que moi. Sans vent, il se fatigue. Vous êtes le premier d'en bas que je vois de près. Vous savez jouer, au moins ?",
    "Vous savez. Ne le dites pas trop fort : ici, on apprend que ceux d'en bas ne savent rien faire sans nous marcher dessus. L'éclaireuse vous suit depuis le col. Elle est juste au-dessus.",
    "Alors c'est vrai, ce qu'on dit de ceux d'en bas."),
  S('kestra', 'aires', "Kestra", "Éclaireuse des aires", 'aire_eclaireuse.jpg', 'expert', 'agressif', 8, 202, ['block', 'switch', 'push', 'push'], [turns(23), lost(5)], { coins: 34 },
    "Je t'ai vu monter. Tu souffles fort, tu regardes tes pieds, tu ne lèves jamais la tête. Tout ton royaume est comme toi. Joue, que je voie si tu sais lever les yeux du Plateau.",
    "Tu as levé les yeux. Tes moulins, tes tours, tes cheminées : tout cela est planté dans notre ciel, et personne n'a rien demandé. Le chevaucheur te dira ce qu'il en coûte, de voler chez vous.",
    "Redescends. Et regarde où tu mets les pieds."),
  S('aubin', 'aires', "Aubin", "Chevaucheur de griffon", 'aire_cavalier.jpg', 'expert', 'opportuniste', 8, 204, [...USUAL, 'push'], [ENCIRCLE, lost(5)], { coins: 34 },
    "Je suis né en bas, comme vous. Je suis monté il y a vingt ans, et je ne suis jamais redescendu. Avant de vous dire pourquoi, je veux voir si vous jouez comme eux ou comme nous.",
    "Comme nous. En bas, on tire les griffons pour leurs plumes, et la loi n'en dit rien : elle s'arrête à la hauteur des toits. Voilà ce qu'ils reprochent à votre Charte. Le garde vous barrera la passerelle de la Matriarche.",
    "Comme eux. Je m'en doutais."),
  S('altair', 'aires', "Altaïr", "Garde de la Matriarche", 'aire_garde.jpg', 'expert', 'defensif', 9, 206, ['block', 'block', 'block', 'switch', 'push'], [SUPPORT, lost(5)], { coins: 34 },
    "Halte. Nul ne voit la Matriarche sans avoir déposé ses armes et gagné sa partie. Des armes, vous n'en avez pas. Reste la partie.",
    "Passez. Elle sait déjà que vous êtes là : rien ne monte ici sans qu'elle le sache. Un conseil : ne lui parlez pas de signature. Elle a son avis là-dessus.",
    "La passerelle est fermée. Elle l'était avant vous."),
  S('aelle', 'aires', "Aëlle", "Matriarche des aires", 'aire_matriarche.jpg', 'expert', 'equilibre', 9, 210, [...USUAL, 'push'], [turns(24), lost(5)], { coins: 95, boosters: 1 },
    "Une signature ? Petit, la nôtre est sur ta Charte depuis trois cents ans. Vous ne l'avez jamais vue, alors vous avez fait vos lois comme si le ciel était vide. Montre-moi que tu regardes mieux que tes pères.",
    "Tu regardes. Ce n'est pas moi qui ai rappelé le vent : je n'ai pas ce pouvoir. Il est plus haut, dans la cité, chez celui qui a signé pour nous tous. Mes griffons te porteront jusqu'aux orages, pas plus loin. Ne regarde pas en bas.",
    "Tu ne vois pas plus loin que ton Plateau. Redescends leur dire que le ciel n'est pas vide."),

  // XIII. La Mer d'orages (the first opponents to hold the action cards of
  // 2026-12-29: Brèche, Serment, Relève)
  S('malo', 'orages', "Malo", "Mousse de la flotte", 'orage_mousse.jpg', 'expert', 'equilibre', 9, 204, ['block', 'switch', 'switch', 'push'], [SUPPORT, lost(5)], { coins: 35 },
    "Un passager ! On n'en a jamais eu. Le règlement dit qu'on ne monte à bord qu'en sachant faire un nœud ou gagner une partie. Vous savez faire un nœud ?",
    "Moi non plus, je ne sais pas faire les nœuds. Montez. Le vieux Tanguy pêche à la proue : ne lui parlez pas pendant qu'il a une touche. La dernière fois, c'est le mât qui a pris.",
    "Pas de nœud, pas de partie. Vous restez sur le ponton."),
  S('tanguy', 'orages', "Tanguy", "Pêcheur d'éclairs", 'orage_pecheur.jpg', 'expert', 'opportuniste', 9, 206, [...USUAL, 'breach'], [turns(23), lost(5)], { coins: 35 },
    "Chut. Ça mord. Depuis que le vent est tombé, la foudre ne court plus : elle dort au fond des nuages, et il faut aller la chercher. Asseyez-vous, et jouez sans faire de bruit.",
    "Belle prise. Tenez, un bocal : ça éclaire, et ça ne se signe pas. Vos lois s'arrêtent aux toits, celles des aires aux falaises. Ici, il n'y en a aucune, et la flotte marche au tambour. Allez voir Brunehaut.",
    "Vous avez fait fuir l'éclair. Et vous avez perdu, en plus."),
  S('brunehaut', 'orages', "Brunehaut", "Tambour du tonnerre", 'orage_tambour.jpg', 'expert', 'agressif', 9, 208, ['block', 'switch', 'push', 'push', 'relief'], [ENCIRCLE, lost(5)], { coins: 35 },
    "Sans vent, la flotte n'avance qu'à la rame, et les rames suivent mon tambour. Si je m'arrête pour vous, quarante coques s'arrêtent. Alors jouez vite, et jouez bien.",
    "Vous tenez la cadence. Je vais vous dire ce que personne ne dit ici : on dérive. L'orage tourne autour d'un œil, et chaque jour il nous en rapproche. Corvin prétend connaître la passe. Corvin prétend beaucoup.",
    "À contretemps du début à la fin. Qu'on le débarque."),
  S('corvin', 'orages', "Corvin", "Corsaire des nuages", 'orage_corsaire.jpg', 'expert', 'agressif', 9, 208, ['block', 'switch', 'push', 'breach', 'breach'], [ELIM, lost(5)], { coins: 35 },
    "La Garde de la Charte ! J'ai été hors la loi dans trois royaumes, et voilà la loi qui monte jusqu'à moi. Je suis flatté. Défendez-vous.",
    "Touché. Je connais la passe de l'œil, c'est vrai : j'y ai laissé un navire. On n'y entre qu'avec le pavillon de l'Amirale, et elle ne le prête pas à ceux qui lui font perdre son temps. Elle a déjà sa longue-vue sur vous.",
    "La loi a encore du chemin à faire avant de m'attraper."),
  S('armelle', 'orages', "Armelle", "Amirale des orages", 'orage_amirale.jpg', 'expert', 'equilibre', 9, 208, [...USUAL, 'push', 'breach'], [turns(24), lost(5)], { coins: 100, boosters: 1 },
    "Quarante navires, pas une ligne sur votre parchemin, et trois siècles sans personne pour nous dire où jeter l'ancre. Donnez-moi une raison de risquer ma flotte dans la passe pour quelqu'un qui est venu à pied.",
    "Voilà une raison. Je ne veux pas de ligne sur votre Charte : je veux le vent. Rendez-le-nous, et la flotte vous devra une traversée. Tenez-vous au bastingage. Et dans l'œil, ne criez pas.",
    "La flotte ne bouge pas pour si peu. Qu'on le ramène aux aires."),

  // XIV. L'Œil du cyclone (maitre: they wait, so no goal asks for an elimination)
  S('come', 'oeil', "Frère Côme", "Veilleur de l'œil", 'oeil_veilleur.jpg', 'maitre', 'defensif', 8, 190, [...USUAL, 'oath'], [SUPPORT, lost(4)], { coins: 35 },
    "Parlez bas. Ici, c'est le silence qui tient le mur debout. Je sonne cette cloche une fois l'an, et encore, je la retiens. Si vous devez jouer, posez vos cartes doucement.",
    "Vous jouez sans bruit. C'est rare, chez ceux qui viennent de l'orage. Montez au palais. La tisseuse voudra prendre votre mesure : elle le fait à tous ceux qui passent, et il n'en passe jamais.",
    "Trop de bruit. Le mur a frémi. Sortez comme vous êtes entré."),
  S('nolwenn', 'oeil', "Nolwenn", "Tisseuse de brise", 'oeil_tisseuse.jpg', 'maitre', 'equilibre', 8, 196, ['block', 'block', 'block', 'switch', 'push'], [turns(24), lost(4)], { coins: 35 },
    "Ne bougez pas. Je file ce qu'il reste de vent : un souffle par jour, quand il y en a. J'en fais les voiles de la cité. Jouons pendant que je vous regarde, mes mains savent travailler seules.",
    "Vous êtes cousu plus serré que je ne pensais. Prenez ce fil. Le géant barre l'escalier : il est fait de la grêle de mille orages, et il ne fond pas. Il s'ennuie. Ne le prenez pas de front.",
    "Un fil a cassé. C'était le vôtre."),
  S('gresil', 'oeil', "Grésil", "Géant de grêle", 'oeil_geant.jpg', 'maitre', 'defensif', 7, 198, [...USUAL, 'block'], [ENCIRCLE, lost(5)], { coins: 35 },
    "Petit. Chaud. Tu fais fondre mes marches. Reste là. Joue. Si tu gagnes, je me pousse. Si tu perds, tu attends l'hiver avec moi.",
    "Tu gagnes. Je me pousse. Là-haut, il y a celle qui danse. Elle ne s'arrête jamais. Le jour où elle s'arrête, le mur tombe. Ne la fais pas s'arrêter.",
    "Tu perds. Assieds-toi. L'hiver vient dans longtemps."),
  S('zeline', 'oeil', "Zéline", "Danseuse des trombes", 'oeil_danseuse.jpg', 'maitre', 'opportuniste', 8, 198, ['block', 'switch', 'switch', 'push', 'relief'], [SUPPORT, lost(5)], { coins: 35 },
    "Je tourne, et le cyclone tourne avec moi : c'est le métier. Je ne peux pas m'arrêter pour jouer. Jouons donc en tournant. Suivez, si vous pouvez.",
    "Vous avez suivi. Personne ne suit. Il vous attend dans l'amphithéâtre, celui que les marins appellent l'Ouragan. Ne vous fiez pas au nom : c'est l'être le plus calme que je connaisse. C'est bien ce qui inquiète.",
    "Vous avez le tournis. Asseyez-vous, cela passe en un siècle ou deux."),
  S('ouragan', 'oeil', "L'Ouragan", "Roi de l'œil", 'oeil_ouragan.jpg', 'maitre', 'equilibre', 8, 202, [...USUAL, 'block', 'oath'], [turns(25), lost(5)], { coins: 100, boosters: 1 },
    "Asseyez-vous. Tout l'orage du monde tourne autour de ce siège, et il n'a jamais osé y entrer. Je garde la porte de la cité depuis que l'Empereur a rappelé ses vents. Je ne vous combattrai pas. J'attendrai. Voyons lequel de nous deux se lasse.",
    "Vous ne vous êtes pas lassé. C'est donc vous qu'il attend. Je vais ouvrir le mur, une fois, le temps de passer. Dites à l'Empereur que l'œil a tenu. Il ne répondra pas, mais il aime qu'on le lui dise.",
    "Vous vous êtes lassé le premier. Tous se lassent. Le mur reste fermé."),

  // XV. La Cité des nuées
  S('zephine', 'nuees', "Zéphine", "Héraut des vents", 'nuee_heraut.jpg', 'maitre', 'equilibre', 8, 196, USUAL, [SUPPORT, lost(4)], { coins: 36 },
    "Bienvenue dans la cité, visiteur d'en bas. Vous êtes le premier en trois siècles : le protocole n'a rien prévu. À défaut, on joue. Cela, c'est dans le protocole.",
    "Le protocole est satisfait. Je vous annoncerai, mais il faut traverser la tour des orages, et le mage n'a plus rien à faire depuis que les vents sont rentrés. Il s'ennuie. C'est dangereux.",
    "Le protocole prévoit que vous redescendiez. Par l'escalier, de préférence."),
  S('fulbert', 'nuees', "Fulbert", "Mage d'orage", 'nuee_mage.jpg', 'maitre', 'opportuniste', 8, 204, ['block', 'switch', 'switch', 'push'], [turns(24), lost(4)], { coins: 36 },
    "Quarante vents enfermés dans une tour, et l'on me demande de les surveiller. Moi qui les lâchais ! Distrayez-moi, ou je vous essaie un grain sur la tête.",
    "Enfin quelqu'un qui me résiste. L'Empereur ne les retient pas par colère, vous savez. Il attend qu'en bas quelqu'un se demande où est passé le vent, et monte poser la question. Vous y avez mis le temps. Le chevalier garde le grand pont.",
    "Trop facile. Je retourne compter mes vents."),
  S('seraphin', 'nuees', "Séraphin", "Chevalier du ciel", 'nuee_chevalier.jpg', 'maitre', 'defensif', 8, 204, [...USUAL, 'block'], [ENCIRCLE, lost(5)], { coins: 36 },
    "Je garde le pont de la coupole. Je ne juge pas ceux qui le passent, je les pèse. Le pont ne porte que ceux qui tiennent debout par eux-mêmes.",
    "Vous tenez debout. Avant la coupole, il y a l'Oracle. Elle ne voit pas, et c'est pour cela qu'on l'écoute : elle a lu votre Charte du bout des doigts, il y a longtemps.",
    "Trop léger. Le pont ne vous aurait pas porté."),
  S('sibylle', 'nuees', "Sibylle", "Oracle aux yeux bandés", 'nuee_oracle.jpg', 'maitre', 'equilibre', 8, 208, [...USUAL, 'push'], [SUPPORT, lost(5)], { coins: 36 },
    "Approchez. J'ai lu votre Charte avec les doigts, il y a bien longtemps. Il y a cinq noms dessus. Vos yeux n'en trouvent que quatre. Jouons : je veux savoir si vous êtes de ceux qui cherchent.",
    "Vous cherchez. Alors écoutez : ne lui demandez pas de signer. Il l'a fait. Demandez-lui plutôt comment on lit ce qu'il a écrit. Aucun de vos rois n'a pensé à le lui demander.",
    "Vous regardez sans chercher. Comme les autres."),
  S('helian', 'nuees', "Hélian", "Empereur des vents", 'nuee_empereur.jpg', 'maitre', 'equilibre', 8, 216, [...USUAL, 'block', 'push'], [turns(25), lost(5)], { coins: 160, boosters: 2, skin: true },
    "Trois siècles. J'ai signé le premier, avant vos rois et avant tous les autres. Personne n'a su lire mon nom, alors personne ne m'a compté. Vous venez me tendre une plume ? J'ai la mienne. Jouons d'abord.",
    "Bien joué, gardien. Rangez votre plume : je n'ai rien à signer. Donnez-moi ce livre, et un peu de cendre. Je vais vous montrer ce que vous avez sous les yeux depuis trois cents ans.",
    "Redescendez. Le vent reviendra quand quelqu'un saura lire."),
]
// Measured by self-play, 200 matches per figure: the share of matches won by a
// reference bot of each level in the player's seat (random 200-point deck, the
// usual action cards, playing first). Then, of the matches won by the reference
// that is the nearest to the opponent (normal for the first two chapters,
// difficile after): the median of its own turns, of the regiments it lost, and the share
// won by elimination, which is what the goals were set against. Action cards:
// B Barrage, R Rotation, D Déplacement.
//
//   opponent    level      style         deck      cards    facile normal difficile | turns lost elim
//   pim         facile     equilibre     5/120     -         98 %  100 %   100 %    |    9    1  100 %
//   lueur       facile     agressif      6/140     D         93 %  100 %   100 %    |   11    2  99 %
//   maud        facile     defensif      6/160     B         93 %  100 %   100 %    |   11    1  98 %
//   brindille   facile     defensif      7/180     BBB       70 %   99 %   100 %    |   13    2  98 %
//   sylas       facile     opportuniste  8/200     BBRD      54 %  100 %    99 %    |   15    3  92 %
//   odon        normal     defensif      5/130     R         76 %  100 %   100 %    |   13    2  85 %
//   liselle     normal     opportuniste  6/150     RD        38 %   97 %   100 %    |   17    3  67 %
//   hilda       normal     defensif      6/170     BB        23 %   93 %   100 %    |   20    3  59 %
//   torvald     normal     agressif      7/185     BD        11 %   81 %    97 %    |   23    4  37 %
//   grask       normal     agressif      8/200     BBRD       2 %   56 %    84 %    |   23    5  38 %
//   kragg       normal     defensif      8/198     BBBD       1 %   48 %    90 %    |   17    3  69 %
//   dhum        normal     agressif      8/196     BRDD       4 %   49 %    87 %    |   18    4  60 %
//   varka       normal     opportuniste  8/202     BBRD       2 %   48 %    88 %    |   20    4  54 %
//   ysha        normal     equilibre     8/206     BRRD       1 %   46 %    85 %    |   18    4  60 %
//   morgash     normal     agressif      9/207     BBRDD      1 %   31 %    71 %    |   22    4  50 %
//   nerys       normal     equilibre     8/205     BBRD       2 %   56 %    90 %    |   20    4  56 %
//   sorrel      normal     opportuniste  8/215     BBRDD      1 %   36 %    74 %    |   19    4  58 %
//   bram        normal     defensif      9/225     BBRDB      0 %   30 %    70 %    |   19    4  66 %
//   ormeline    normal     defensif      9/240     BBRDBB     0 %   21 %    56 %    |   20    5  66 %
//   alderic     difficile  equilibre     7/175     BBRD       1 %   36 %    78 %    |   20    4  51 %
//   ilwen       difficile  defensif      7/180     BBRD       0 %   31 %    70 %    |   19    4  46 %
//   aelys       difficile  agressif      7/190     BRRD       0 %   27 %    73 %    |   20    4  38 %
//   linaelle    difficile  equilibre     8/190     BBRD       0 %   13 %    59 %    |   21    5  32 %
//   vespera     difficile  opportuniste  8/195     BBRDR      0 %   14 %    52 %    |   21    5  36 %
//   faera       difficile  equilibre     8/205     BBRD       0 %   10 %    51 %    |   21    5  34 %
//   bertrand    difficile  defensif      8/204     BBBD       0 %   14 %    52 %    |   20    4  47 %
//   colin       difficile  opportuniste  8/203     BRRD       0 %   17 %    53 %    |   21    5  37 %
//   anselme     difficile  equilibre     8/200     BBRD       1 %   13 %    50 %    |   22    5  32 %
//   corbin      difficile  agressif      8/206     BRDD       0 %   11 %    51 %    |   20    5  37 %
//   aymeric     difficile  equilibre     8/202     BBRDD      0 %    6 %    38 %    |   20    5  51 %
//   morvan      difficile  defensif      8/208     BBRDB      0 %   11 %    38 %    |   21    4  43 %
//   godefroy    difficile  agressif      8/212     BBRD       0 %   12 %    46 %    |   22    5  37 %
//   isaure      difficile  equilibre     8/216     BBRDD      0 %    6 %    30 %    |   21    5  35 %
//   solene      difficile  opportuniste  9/220     BBRDR      0 %    3 %    30 %    |   22    5  30 %
//   braseor     difficile  agressif      9/228     BBRDBD     0 %    1 %    19 %    |   22    6  41 %
// Chapters III (kragg to morgash) and VI (bertrand to aymeric) were added to
// the ladder afterwards, between opponents that were left as they were, so each
// is a level stretch rather than a slope: its first opponent is a breath after
// the chief before it, its own chief the step up. What their hands taught: a
// Déplacement is worth more than a Barrage (kragg with BBBR in place of BBBD:
// 65 % for the normal reference; aymeric with BBRDB at 213 points: 46 % for the
// difficile one, with BBRDD at 212: 28 %), and 10 points of deck about 10 % of
// wins near the middle.
//
// The table was measured again when the Encerclement of an army shut in as a
// whole replaced the last-card rule (armyShut in App.jsx). The slope held
// (most figures within the 7 points of noise of 200 matches); matches won are
// shorter by 2 or 3 turns and more of them end by elimination. The opponents
// that hold many Barrages and play defensif gained from it: bertrand went from
// 60 % to 44 % for the difficile reference, ormeline from 72 % to 59 %. Their
// decks were left as they were.
//
// The table was measured again with the stronger engine and its four
// levels (DIFFICULTY in aiEngine.js: facile, normal, difficile, expert). The
// full search, which the opponents of the last four chapters played under the
// name difficile, is now expert; difficile is the step under it, about as
// strong as that full search was, and those opponents kept it, so the ladder
// is as hard as it was: no figure moved by more than 14 points, five
// opponents by 10 or more (liselle 27 to 41 % for the facile reference;
// morgash 82 to 71 %, aelys 73 to 60 %, bertrand 44 to 55 % and morvan 40 to
// 51 % for the difficile one). Played at expert instead, the same sixteen
// opponents leave the difficile reference 1 to 30 % of wins (alderic 30 %,
// faera 13 %, braseor 1 %) and an expert reference 11 to 81 % (alderic 81 %,
// faera 53 %, braseor 11 %): that is what a chapter of expert opponents would
// have to be sized against.
//
// The table as it stands was measured once normal and difficile saw an
// Encerclement coming (closing in DIFFICULTY; facile does not), opponents and
// references alike: they lose four times fewer regiments to one and are about
// as strong against themselves as they were (54 % and 51 %), so the ladder is
// as hard as it was for a reference that plays like them: no figure moved by
// more than 16 points, four opponents by 10 or more (odon 60 to 76 % for the
// facile reference; aelys 60 to 73 %, corbin 40 to 51 % and morvan 51 to 38 %
// for the difficile one). What no reference measures: a player who wins by
// closing rings finds the normal and difficile opponents harder at it (the
// full search, which does, beats difficile 77 times in 100 where it was 86).
//
// The second season (chapters VIII to X) was measured the same way when it was
// added, 200 matches a figure, with the references a player who finished the
// first season is like: difficile and expert (a normal reference wins next to
// nothing there). Every opponent plays at expert, the full search, so the
// steps are made with the deck and the action cards alone. Share of matches
// won by the reference, difficile then expert:
//   titouan     7 / 172  B R D        58  85     zelie       8 / 184  B R R D      43  64
//   maelle      7 / 178  B B B R D    39  80     morwenna    8 / 192  B B B R D    21  58
//   jorick      7 / 186  B B R D      44  78     nair        8 / 194  B R D D      29  62
//   garrec      7 / 192  B R D D      40  54     sombrelame  8 / 204  B B R D      17  48
//   kervoal     8 / 194  B B R D      29  65     thalor      8 / 204  B B R D D    17  43
//   ewen        8 / 206  B B B B R D  27  57
//   varech      8 / 204  B R R D D    18  42
//   karkin      8 / 206  B B R D D    13  38
//   nerine      8 / 208  B R D D D    12  31
//   ysmere      9 / 212  B B R D B D   2  21
// (B Barrage, R Rotation, D Deplacement.) A figure moves by about 7 points
// from one run of 200 to the next, so two neighbours can stand in either
// order (garrec and kervoal for the expert reference). Of the expert
// reference's wins, the middle one takes 19 to 22 of its own turns and loses
// 3 to 5 regiments, and 12 to 42 % are by elimination: the goals are set on
// those. What moves a figure most is a fifth action card
// (sombrelame with a second Deplacement: 17 and 39 at 200 points, 37 and 75
// with four cards at 198), far more than ten points of deck; a Barrage more
// in a defensive hand weighs less than a Deplacement in an aggressive one.
// The reputation (adaptStage) arms these opponents like the others; what a
// step is worth there was not measured again for them.
// The third season (chapters XI to XIII) was measured the same way, 200
// matches a figure. Its first two chapters play at expert like the second
// season; the last one plays at maitre, the full search that holds back
// (DIFFICULTY in aiEngine.js), the level that came with this season. Share of
// matches won by the reference, difficile then expert for chapters XI and
// XII, expert then maitre for chapter XIII:
//   lison       8 / 190  B R D        42  65     ilan        8 / 198  B R R D      33  56
//   bastien     8 / 194  B B R D      35  51     kestra      8 / 202  B R D D      26  49
//   anthelme    8 / 198  B B B R D    31  62     aubin       8 / 204  B B R D D    15  42
//   sabine      8 / 200  B R D D      29  52     altair      9 / 206  B B B R D    16  40
//   guilhem     9 / 204  B B R D B    20  49     aelle       9 / 210  B B R D D    13  27
//   zephine     8 / 196  B B R D      42  59
//   fulbert     8 / 204  B R R D      37  48
//   seraphin    8 / 204  B B R D B    29  48   (two runs: 26 and 31, 47 and 49)
//   sibylle     8 / 208  B B R D D    14  40   (two runs: 11 and 17, 42 and 39)
//   helian      8 / 216  B B R D B D   7  29
// An opponent that holds back keeps its cards in hand and waits in its camp:
// of the wins of a reference against the last chapter 3 to 13 % are by
// elimination when that reference holds too, 9 to 31 % when it is expert, so
// none of its goals asks for one (the middle win of the expert reference takes
// 21 to 24 of its own turns and loses 3 to 5 regiments). At maitre the number
// of regiments and a fifth action card weigh more than anywhere else: with 9
// regiments and five or six cards the Emperor left the expert reference 3 to 5 %
// and the maitre one 10 to 15 % (9 / 206 with BBRDB: 23 and 21), zephine with
// a second Deplacement at 200 points 17 and 31, fulbert with one at 200 points
// 21 and 33. Played at maitre, the opponents of chapters XI and XII leave the
// expert reference 46 to 5 % (lison 46, guilhem 20, aelle 5), which is what a
// hard mode of these chapters would be; none was made.
//
// The whole ladder was measured again on 2026-12-29, when a count ending came
// to be decided on the points left on each side's cards where it was the
// number of regiments (countLeader in App.jsx), the end asked from turn 13
// only, and the side behind on the points made to walk to the enemy
// (FIGHT_SEEK in aiEngine.js): 400 matches a figure under the new rule, and
// 100 under the old one on the same bench the same day, which is what the
// new figures are to be compared with: under either rule that bench gives
// some opponents of the two later seasons less than the tables above (nair
// and ewen 14 to 18 points less), which was not looked into. No opponent was
// changed.
// First season, facile, normal and difficile references: the slope held. No
// figure moved by more than 10 points from the table above (odon 76 to 68 %
// for the facile reference, nerys 56 to 47 % for the normal one, corbin 51 to
// 41 % for the difficile one); matches won end by elimination more often (55
// to 72 % of the wins of the difficile reference against the difficile
// opponents, where the table has 30 to 51 %) in 17 to 19 of its own turns
// (19 to 22): the goals of a win by elimination are easier to meet, those on
// the number of turns too.
// Second season, difficile then expert reference, new rule (old rule the
// same day): titouan 61 85 (62 88), maelle 43 76 (43 72), jorick 40 73 (50
// 72), garrec 32 53 (34 62), kervoal 28 55 (32 60), zelie 35 66 (38 49),
// morwenna 18 54 (22 57), nair 18 46 (11 48), sombrelame 15 45 (21 49),
// thalor 12 31 (13 30), ewen 15 39 (10 39), varech 13 29 (18 29), karkin 13
// 29 (10 38), nerine 13 22 (11 17), ysmere 2 19 (8 22): the rule moved
// nothing there beyond the noise.
// Third season, chapters XI and XII: lison 31 67 (44 63), bastien 21 56 (28
// 63), anthelme 22 57 (20 51), sabine 14 35 (23 37), guilhem 9 33 (14 41),
// ilan 22 58 (26 49), kestra 15 38 (16 43), aubin 10 28 (15 42), altair 8 34
// (9 31), aelle 8 13 (4 30): 3 to 4 points harder on average, the last two
// opponents of chapter XII the most for the expert reference.
// Chapter XIII, expert then maitre reference: zephine 33 87 (37 63), fulbert
// 23 17 (34 43), seraphin 22 17 (21 43), sibylle 12 6 (15 30), helian 5 3 (7
// 25). The expert reference, which goes and fights, finds it about as hard as
// it was. The maitre reference waits, and two sides that wait are now told
// apart by the points of their decks alone: against a deck of 200 points an
// opponent under it loses the wait (zephine, 196 points), one over it wins it
// (the four others). Ten points of deck do not move the reference that fights
// (fulbert 29, 28 and 30 % at 204, 200 and 198 points, sibylle 9, 8 and 7 % at
// 208, 204 and 200, helian 8 % at 216, 212 and 206; 400 matches each), and a
// deck of exactly 200 points makes every match of the maitre reference a draw
// agreed at turn 20, so the decks were left as they were: the last chapter can
// no longer be won by waiting with more regiments, which is what the rule was
// changed for.
//
// Chapters XIII (the storm fleet, expert) and XIV (the eye of the cyclone,
// maitre) were put between the eyries and the city on 2026-12-29, on the
// engine and the rules of that day (the corners of a strong card at 2, the
// action cards Breche, Serment and Releve, which these opponents are the first
// to hold). The ladder leaves no room for a slope there, so they are a
// plateau: the same bench gave altair 10 37, aelle 7 31 before them, and
// zephine 28 (86 for the maitre reference), fulbert 17 17, seraphin 15 22,
// sibylle 4 6, helian 3 4 after them. 200 to 300 matches a figure, difficile
// then expert reference for chapter XIII, expert then maitre for chapter XIV:
//   malo        9 / 204  B R R D      22  45     come        8 / 190  B B R D S    30  83
//   tanguy      9 / 206  B B R D X    19  36     nolwenn     8 / 196  B B B R D    38  87
//   brunehaut   9 / 208  B R D D V     9  36     gresil      7 / 198  B B R D B    40  86
//   corvin      9 / 208  B R D X X    21  38     zeline      8 / 198  B R R D V    31  84
//   armelle     9 / 208  B B R D D X   6  20     ouragan     8 / 202  B B R D B S  16  18
// (X Breche, S Serment, V Releve.) What was tried: armelle at 212 points 17 %
// for the expert reference and at 210 points 21 %, come at 194 points 21 %, and
// ouragan with five cards at 202 points 10 %, with six at 198 points 15 % and
// 77 % for the maitre reference, which wins the wait against a deck under 200.
//
// 2026-12-30, the quiet rule runs by itself from turn 13 and the side behind
// goes and fights from that turn (App.jsx: quietTurnsLeft; aiEngine.js:
// QUIET_FIGHT). Ten opponents measured the same day before and after, 200
// matches a figure, the references of their tables (for sylas, grask and
// aymeric: facile, normal, difficile):
//   before  sylas 45 99 100   grask 2 54 85   aymeric 0 8 32   thalor 12 42   aelle 8 28
//           malo 19 39        armelle 2 11    come 24 88       ouragan 13 15  helian 4 3
//   after   sylas 51 98 100   grask 3 51 87   aymeric 0 8 34   thalor 13 42   aelle 6 29
//           malo 9 28         armelle 4 16    come 30 88       ouragan 17 12  helian 2 4
// Nothing moves beyond the noise but malo (10 points down for both references,
// 45 the day before on another run); no opponent was changed. A match is
// shorter: 13 to 17 turns of the player where it was 17 to 22.
export const STARS_PER_STAGE = 3
export const TOTAL_STARS = STAGES.length * STARS_PER_STAGE
export const stageById = id => STAGES.find(s => s.id === id) || null
export const chapterById = id => CHAPTERS.find(c => c.id === id) || null
export const chapterStages = id => STAGES.filter(s => s.chapter === id)
// The last opponent of a chapter is its boss.
export const isBoss = stage => { const list = chapterStages(stage.chapter); return list[list.length - 1] === stage }
// The picture behind an opponent: the one of its chapter, but for the last
// opponent, who is met in a place of its own.
const STAGE_ART = { braseor: 'antre' }
export const stageArt = stage => STAGE_ART[stage.id] || chapterById(stage.chapter).art
// The crown of a chapter's last opponent, by the people of the chapter: one
// of 'fer', 'royale', 'orque', 'elfe', 'mer', 'dragon', 'plumes', 'vents'.
export const stageCrown = stage => chapterById(stage.chapter)?.crown || 'fer'
// The picture over each paragraph of a chapter's story.
export const storyArt = chapter => chapter.story.map((_, k) => (chapter.storyArt && chapter.storyArt[k]) || chapter.art)
export const stageGoals = stage =>['Gagnez la partie', ...stage.goals.map(goalText)]

// The points of each regiment of an opponent's deck: a third of weak ones, a
// third of medium ones, a third of strong ones, like the random deck of
// App.jsx (genDeckTotals), for any number of regiments and of points.
export function deckTotals(cards, points, random = Math.random) {
  const rnd = (lo, hi) => lo + Math.floor(random() * (hi - lo + 1))
  const base = points / cards
  const weak = Math.round(cards / 3), strong = Math.round(cards / 3), medium = cards - weak - strong
  const tiers = [
    ...Array(weak).fill([Math.round(base * 0.6), Math.round(base * 0.8)]),
    ...Array(medium).fill([Math.round(base * 0.9), Math.round(base * 1.1)]),
    ...Array(strong).fill([Math.round(base * 1.2), Math.round(base * 1.4)]),
  ]
  for (let i = 0; i < 4000; i++) {
    const r = tiers.map(([lo, hi]) => rnd(lo, hi))
    if (r.reduce((a, b) => a + b, 0) === points) return r
  }
  const r = tiers.map(([lo, hi]) => Math.round((lo + hi) / 2))
  r[r.length - 1] += points - r.reduce((a, b) => a + b, 0)
  return r
}

// ── Reputation: the opponents adapt to how the player does ──────────────
// One number for the whole campaign, moved by every campaign match (repAfter):
// a defeat takes a step off, a win gives one back below 0, and above it only a
// win with the three stars of the stage climbs. It never changes who the
// opponent is (level, style: the search of the engine is untouched), only what
// it brings (adaptStage), since that is what the steps of the ladder are made
// of too: REP_POINTS of the points of each regiment per step, an action card
// less at each step of REP_FEWER_CARDS and one more (REP_EXTRA_CARDS) at each
// of REP_MORE_CARDS, a regiment less from -REP_REGIMENT down and one more from
// REP_REGIMENT up. The ladder of STAGES is the opponents at 0; what a step is
// worth was measured the same way (table under adaptStage). A win at a
// positive reputation pays REP_BONUS coins per step on top of the rest.
export const REP_MIN = -4, REP_MAX = 4
export const REP_POINTS = 0.06
export const REP_FEWER_CARDS = [-2, -4], REP_MORE_CARDS = [2, 4], REP_EXTRA_CARDS = ['push', 'block']
export const REP_REGIMENT = 3
export const REP_BONUS = 3
const MIN_REGIMENTS = 4, MAX_REGIMENTS = 10
export const clampRep = v => (Number.isFinite(v) ? Math.max(REP_MIN, Math.min(REP_MAX, Math.round(v))) : 0)
// `stars`: the three stars of the match that has just ended (judge).
export function repAfter(rep, stars) {
  rep = clampRep(rep)
  if (!stars[0]) return clampRep(rep - 1)
  if (rep < 0) return rep + 1
  return stars.every(Boolean) ? clampRep(rep + 1) : rep
}
// The opponent as it comes to a match at that reputation: the stage itself at
// 0, otherwise a copy (which carries `rep`) with its deck and its action cards
// changed. A regiment holds between 8 and 64 points, which bounds the deck.
export function adaptStage(stage, rep) {
  rep = clampRep(rep)
  if (!rep) return stage
  const shift = rep <= -REP_REGIMENT ? -1 : rep >= REP_REGIMENT ? 1 : 0
  const cards = Math.max(MIN_REGIMENTS, Math.min(MAX_REGIMENTS, stage.deck.cards + shift))
  const each = (stage.deck.points / stage.deck.cards) * (1 + REP_POINTS * rep)
  const points = Math.max(cards * 10, Math.min(cards * 56, Math.round(each * cards)))
  const fewer = REP_FEWER_CARDS.filter(step => rep <= step).length
  const more = REP_MORE_CARDS.filter(step => rep >= step).length
  const powers = [...stage.powers.slice(0, Math.max(0, stage.powers.length - fewer)), ...REP_EXTRA_CARDS.slice(0, more)]
  return { ...stage, deck: { cards, points }, powers, rep }
}
// What a step is worth: the share of matches won by a reference bot of each
// level in the player's seat, against the opponent as adaptStage arms it
// (self-play, 100 matches a figure, so about 10 points of margin near 50 %;
// column 0 is the table under STAGES, measured on 200).
//                     -4   -3   -2   -1    0   +1   +2   +3   +4
// facile    sylas     94   94   73   65   51
//           odon      98   96   75   63   51
//           grask     29   33    9    4    2
// normal    grask     97   95   80   51   48   39   44   11    5
//           alderic   81   79   47   34   26   23   16    5    3
//           faera     68   51   25   11   13   10    3    0    1
//           braseor   19   16    2    3    1    1    0    0    0
// difficile alderic             91        78   69   47   21   21
//           faera               74        43   38   22   11    7
//           braseor             46        17   15   11    2    2
// The regiment (3) and the first action card (2) are the steps that count; the
// points alone (1) and the second card (4) weigh little. The reputation widens
// what a player of a given strength can pass by about a chapter either way; it
// does not bring the last chapter within reach of a player the normal level
// stops. To be measured again with the ladder (rule, engine or DIFFICULTY
// change).
export const repBonus = rep => Math.max(0, clampRep(rep)) * REP_BONUS
// How the opponents take the player, from REP_MIN to REP_MAX.
const REP_WORDS = ['On vous croit sans défense', 'On vous prend de haut', 'On vous sous-estime', 'On vous ménage', 'On vous prend au sérieux', 'On se méfie de vous', 'On vous craint', 'On vous redoute', 'Votre nom fait trembler']
export const repWords = rep => REP_WORDS[clampRep(rep) - REP_MIN]

// ── What the player has done ────────────────────────────────────────────
// stars: {stageId: 'xyz'} with a '1' per star won (the win, then the two
// goals); a stage that was never won has no entry. paid: ids of the rewards
// handed out ('s:<stage>' the first win, 'c:<chapter>' its 15 stars).
// seen: ids of the story pages read (a chapter id, 'epilogue').
// rep: the reputation, from REP_MIN to REP_MAX (see below), 0 to start with.
export const freshCampaign = () => ({ stars: {}, paid: [], seen: [], rep: 0 })
const STAR_RE = /^[01]{3}$/
export function normalizeCampaign(raw) {
  const c = freshCampaign()
  if (!raw || typeof raw !== 'object') return c
  for (const [id, v] of Object.entries(raw.stars || {})) if (stageById(id) && typeof v === 'string' && STAR_RE.test(v) && v[0] === '1') c.stars[id] = v
  const texts = list => Array.from(new Set(Object.values(list || {}).filter(x => typeof x === 'string')))
  c.paid = texts(raw.paid)
  c.seen = texts(raw.seen)
  c.rep = clampRep(raw.rep)
  return c
}
// Two devices of one account: every star, every reward paid and every page
// read on either of them. The reputation is not a thing won: it comes from
// `latest`, the copy written last (the first one when none is given).
export function mergeCampaign(a, b, latest = a) {
  a = normalizeCampaign(a); b = normalizeCampaign(b)
  const stars = { ...a.stars }
  for (const [id, v] of Object.entries(b.stars)) {
    const u = stars[id] || '000'
    stars[id] = [0, 1, 2].map(i => (u[i] === '1' || v[i] === '1' ? '1' : '0')).join('')
  }
  return { stars, paid: Array.from(new Set([...a.paid, ...b.paid])), seen: Array.from(new Set([...a.seen, ...b.seen])), rep: clampRep(latest?.rep) }
}
export const stageStars = (c, id) => [0, 1, 2].map(i => c.stars[id]?.[i] === '1')
export const starCount = (c, id) => stageStars(c, id).filter(Boolean).length
export const stageWon = (c, id) => !!c.stars[id]
export const totalStars = c => STAGES.reduce((n, s) => n + starCount(c, s.id), 0)
export const chapterStars = (c, chapterId) => chapterStages(chapterId).reduce((n, s) => n + starCount(c, s.id), 0)
// A stage opens when the one before it is won, and one that is won stays open:
// chapters III and VI were added to a ladder players had already climbed past,
// who keep what they had opened and find these two to play as well.
export function stageOpen(c, id) {
  const i = STAGES.findIndex(s => s.id === id)
  return i === 0 || (i > 0 && (stageWon(c, id) || stageWon(c, STAGES[i - 1].id)))
}
export const chapterOpen = (c, chapterId) => stageOpen(c, chapterStages(chapterId)[0].id)
// The story to open the ladder on: the first chapter within reach whose pages
// were never read (the one just reached, or one added since), if any.
export const unreadChapter = c => CHAPTERS.find(ch => chapterOpen(c, ch.id) && !c.seen.includes(ch.id)) || null
// The next opponent to beat; null once the campaign is finished.
export const nextStage = c => STAGES.find(s => !stageWon(c, s.id)) || null
export const campaignDone = c => !nextStage(c)
export const stageAfter = id => STAGES[STAGES.findIndex(s => s.id === id) + 1] || null
// The seasons: their chapters, their opponents, and whether one is finished
// (which is what opens the tower of extras.js, for the first).
export const seasonChapters = n => CHAPTERS.filter(ch => (ch.season || 1) === n)
export const seasonOf = stage => chapterById(stage.chapter).season || 1
export const seasonStages = n => STAGES.filter(s => seasonOf(s) === n)
export const seasonDone = (c, n) => seasonStages(n).every(s => stageWon(c, s.id))
export const epilogueById = id => EPILOGUES.find(e => e.id === id) || null
// The epilogue an opponent closes its season with, if it is the last of one.
export const epilogueAfter = stageId => EPILOGUES.find(e => e.after === stageId) || null
// The story page the ladder owes: an epilogue earned and never read, then the
// first chapter within reach whose pages were never read. An id, or null.
export const unreadStory = c => (EPILOGUES.find(e => stageWon(c, e.after) && !c.seen.includes(e.id)) || unreadChapter(c))?.id || null

// The stars a match is worth: the win, then each goal (none without the win).
export function judge(stage, result) {
  if (!result?.won) return [false, false, false]
  return [true, ...stage.goals.map(g => !!GOALS[g.kind].met(g, result))]
}
// Stars are kept from one attempt to the next: a goal met once stays met.
// `gained`: the indexes of the stars this match added.
export function record(c, stageId, stars) {
  if (!stars[0] && !stageWon(c, stageId)) return { c, gained: [], first: false }
  const had = stageStars(c, stageId)
  const gained = [0, 1, 2].filter(i => stars[i] && !had[i])
  if (!gained.length) return { c, gained, first: false }
  const next = [0, 1, 2].map(i => (had[i] || stars[i] ? '1' : '0')).join('')
  return { c: { ...c, stars: { ...c.stars, [stageId]: next } }, gained, first: !had[0] }
}
export const setRep = (c, rep) => (clampRep(rep) === c.rep ? c : { ...c, rep: clampRep(rep) })
export const markSeen = (c, id) => (c.seen.includes(id) ? c : { ...c, seen: [...c.seen, id] })

// What has been earned and not handed out yet. A reward is paid to an account
// (like every other reward of the game), so a guest's wait here until they
// log in.
export function dueRewards(c) {
  const due = []
  for (const s of STAGES) if (stageWon(c, s.id) && !c.paid.includes(`s:${s.id}`)) due.push({ id: `s:${s.id}`, reward: s.reward, label: s.name })
  for (const ch of CHAPTERS) {
    const max = chapterStages(ch.id).length * STARS_PER_STAGE
    if (chapterStars(c, ch.id) >= max && !c.paid.includes(`c:${ch.id}`)) due.push({ id: `c:${ch.id}`, reward: ch.reward, label: `${ch.name} : ${max} étoiles` })
  }
  return due
}
export const payRewards = (c, ids) => ({ ...c, paid: Array.from(new Set([...c.paid, ...ids])) })
