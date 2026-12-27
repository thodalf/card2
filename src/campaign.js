// The solo campaign: a ladder of 35 opponents in 7 chapters, with a story, and
// three stars to win on each. Pure data and functions (no React, no storage):
// what the player has done is one plain object, `campaign`, kept inside the
// progress object of progress.js (so it is saved and merged with it), and
// App.jsx turns what is won here into coins, boosters, cards and portraits.
//
// An opponent is the Solo bot with a face: a level and a style the engine
// already knows (DIFFICULTY and AGGRESSION in aiEngine.js), and what the
// campaign adds on top of them, a deck of its own (how many regiments, how
// many points) and its own action cards. The levels of the engine are far
// apart (normal beats facile 39 times in 40, see DIFFICULTY; no opponent
// plays at expert, the fourth level), so the steps in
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
// story; `storyArt` gives one per paragraph where the story moves.
export const CHAPTERS = [
  {
    id: 'lisiere', num: 'I', name: 'La Lisière', color: '#34d399', art: 'lisiere', storyArt: ['charte', 'trone', 'lisiere'],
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
    id: 'cendres', num: 'III', name: 'Les Terres de cendre', color: '#f97316', art: 'forteresse',
    story: [
      "Derrière le péage, la montagne fume. Les orcs y tiennent une forteresse de pierre noire, et leurs tambours battent chaque soir depuis la nuit où le roi est mort.",
      "Ils ne sont pas vos ennemis : ils jouent selon la Charte, eux aussi. Mais chez eux, on ne répond qu'à ceux qui ont gagné le droit de poser la question.",
    ],
    reward: { card: 'rare' },
  },
  {
    id: 'foret', num: 'IV', name: 'La Forêt profonde', color: '#38bdf8', art: 'foret',
    story: [
      "Au pied des montagnes de cendre, les arbres sont plus vieux que le royaume. On dit que la forêt profonde se souvient de tout, et qu'elle n'aime pas les questions.",
      "Le druide vit au cœur du bois. Avant lui, il y a celles et ceux qui le gardent.",
    ],
    reward: { card: 'ultra' },
  },
  {
    id: 'marches', num: 'V', name: 'Les Marches elfiques', color: '#c084fc', art: 'cite',
    story: [
      "Au nord de la forêt, les elfes tiennent les Marches depuis plus longtemps que la Charte, qu'ils ont rédigée de leur main.",
      "Ils ne mentent jamais. Ils ne répondent pas non plus, tant qu'on ne les a pas battus.",
    ],
    reward: { card: 'ultra' },
  },
  {
    id: 'remparts', num: 'VI', name: 'Les Remparts', color: '#9fb4d6', art: 'remparts',
    story: [
      "La capitale se cache derrière trois enceintes. Depuis la mort du roi, le guet double les rondes, et l'on ne passe plus les portes sans montrer ce qu'on vaut sur le Plateau.",
      "Quelqu'un, au palais, sait que vous arrivez. Dans la ville basse, on a payé pour que vous n'alliez pas plus loin.",
    ],
    reward: { card: 'ultra' },
  },
  {
    id: 'cour', num: 'VII', name: 'La Cour', color: '#f87171', art: 'trone',
    story: [
      "Le palais porte le deuil et ne parle que de succession. Dans ses couloirs, on joue plus serré que sur le Plateau.",
      "Quatre personnes savent ce qui s'est passé la nuit où le roi est mort. Aucune ne vous le dira de bon gré.",
    ],
    reward: { card: 'legendary' },
  },
]
// Read once the last opponent is beaten (EPILOGUE_ART: a picture per paragraph).
export const EPILOGUE_ART = ['antre', 'trone', 'charte']
export const EPILOGUE = [
  "Vous remontez l'escalier, la Charte sous le bras. Elle est plus lourde qu'un livre, et encore tiède.",
  "Le régent l'a fait replacer dans la salle du trône, sous verre. À côté, une plaque neuve porte trois signatures de nouveau lisibles, et une charge qui n'existait pas : la Garde de la Charte. Elle est à vous.",
  "Le royaume a retrouvé sa loi. Mais chaque adversaire de la route attend sa revanche, et il reste des étoiles à décrocher.",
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
