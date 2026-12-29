// English dictionary, part "campaign" (see ../i18n.js for what a key is).
// The texts of src/campaign.js: the story (chapters, epilogues), what the
// opponents say (before the duel, once beaten, when they win), their titles,
// the names of the chapters, the goals and the words of the reputation.
// A paragraph of the story and a line of an opponent are passed whole to t():
// their key is the complete French sentence. Names of people stay as they are.
export default {
  exact: {
    // ── Chapters: names ───────────────────────────────────────────────────
    "La Lisière": "The Forest's Edge",
    "Les Routes franches": "The Free Roads",
    "Les Terres de cendre": "The Ashlands",
    "La Forêt profonde": "The Deep Forest",
    "Les Marches elfiques": "The Elven Marches",
    "Les Remparts": "The Ramparts",
    "La Cour": "The Court",
    // (the kicker of a sheet, of a duel: one template literal, so one key)
    "Chapitre I · La Lisière": "Chapter I · The Forest's Edge",
    "Chapitre II · Les Routes franches": "Chapter II · The Free Roads",
    "Chapitre III · Les Terres de cendre": "Chapter III · The Ashlands",
    "Chapitre IV · La Forêt profonde": "Chapter IV · The Deep Forest",
    "Chapitre V · Les Marches elfiques": "Chapter V · The Elven Marches",
    "Chapitre VI · Les Remparts": "Chapter VI · The Ramparts",
    "Chapitre VII · La Cour": "Chapter VII · The Court",
    // (the button that opens a chapter's story again)
    "Relire l'histoire : La Lisière": "Read the story again: The Forest's Edge",
    "Relire l'histoire : Les Routes franches": "Read the story again: The Free Roads",
    "Relire l'histoire : Les Terres de cendre": "Read the story again: The Ashlands",
    "Relire l'histoire : La Forêt profonde": "Read the story again: The Deep Forest",
    "Relire l'histoire : Les Marches elfiques": "Read the story again: The Elven Marches",
    "Relire l'histoire : Les Remparts": "Read the story again: The Ramparts",
    "Relire l'histoire : La Cour": "Read the story again: The Court",
    // (the reward of a chapter's stars, as dueRewards names it, alone and with
    // what it pays)
    "La Lisière : # étoiles": "The Forest's Edge, # stars",
    "Les Routes franches : # étoiles": "The Free Roads, # stars",
    "Les Terres de cendre : # étoiles": "The Ashlands, # stars",
    "La Forêt profonde : # étoiles": "The Deep Forest, # stars",
    "Les Marches elfiques : # étoiles": "The Elven Marches, # stars",
    "Les Remparts : # étoiles": "The Ramparts, # stars",
    "La Cour : # étoiles": "The Court, # stars",
    "La Lisière : # étoiles : une carte rare": "The Forest's Edge, # stars: a rare card",
    "Les Routes franches : # étoiles : une carte rare": "The Free Roads, # stars: a rare card",
    "Les Terres de cendre : # étoiles : une carte rare": "The Ashlands, # stars: a rare card",
    "La Forêt profonde : # étoiles : une carte ultra rare": "The Deep Forest, # stars: an ultra rare card",
    "Les Marches elfiques : # étoiles : une carte ultra rare": "The Elven Marches, # stars: an ultra rare card",
    "Les Remparts : # étoiles : une carte ultra rare": "The Ramparts, # stars: an ultra rare card",
    "La Cour : # étoiles : une carte légendaire": "The Court, # stars: a legendary card",
    // (the title of the epilogue, which its second paragraph names)
    "La Garde de la Charte": "The Keeper of the Charter",

    // ── Chapters: the story ───────────────────────────────────────────────
    // I. La Lisière
    "Depuis trois siècles, aucun peuple du royaume ne fait la guerre à un autre. Les querelles se règlent sur le Plateau : vingt-cinq cases, des régiments d'encre et de carton, et une seule loi, la Charta Logica.":
      "For three centuries, no people of the realm has made war on another. Quarrels are settled on the Board: twenty-five cells, regiments of ink and card, and a single law, the Charta Logica.",
    "Le vieux roi est mort cet hiver. Au matin, la Charte avait disparu de la salle du trône. Depuis, chacun réécrit les règles à sa façon, et les vieilles rancunes se réveillent.":
      "The old king died this winter. By morning, the Charter had vanished from the throne room. Since then, everyone rewrites the rules to suit themselves, and old grudges are stirring.",
    "Vous étiez l'élève de l'archiviste royal. Il vous a laissé son jeu et une consigne : « Retrouve-la. Et souviens-toi qu'ici, tout se règle sur le Plateau. » La piste commence à la lisière de la forêt.":
      "You were the royal archivist's pupil. He left you his cards and one instruction: \"Find it. And remember that here, everything is settled on the Board.\" The trail begins at the forest's edge.",
    // II. Les Routes franches
    "La grand-route file vers le sud, d'auberge en forge. Ici, on ne vous demande pas d'où vous venez, seulement ce que vous jouez.":
      "The high road runs south, from inn to forge. Here, no one asks where you come from, only what you play.",
    "Un colporteur est passé avec un coffret au sceau rouge. Tout le monde l'a vu, et chacun en a sa version.":
      "A peddler came through with a coffer bearing a red seal. Everyone saw it, and everyone tells it differently.",
    // III. Les Terres de cendre
    "Derrière le péage, la montagne fume. Les orcs y tiennent une forteresse de pierre noire, et leurs tambours battent chaque soir depuis la nuit où le roi est mort.":
      "Beyond the toll gate, the mountain smokes. The orcs hold a fortress of black stone there, and their drums have sounded every evening since the night the king died.",
    "Ils ne sont pas vos ennemis : ils jouent selon la Charte, eux aussi. Mais chez eux, on ne répond qu'à ceux qui ont gagné le droit de poser la question.":
      "They are not your enemies: they too play by the Charter. But among them, answers go only to those who have won the right to ask.",
    // IV. La Forêt profonde
    "Au pied des montagnes de cendre, les arbres sont plus vieux que le royaume. On dit que la forêt profonde se souvient de tout, et qu'elle n'aime pas les questions.":
      "At the foot of the ash mountains, the trees are older than the realm. They say the deep forest remembers everything, and that it does not care for questions.",
    "Le druide vit au cœur du bois. Avant lui, il y a celles et ceux qui le gardent.":
      "The druid lives at the heart of the wood. Before him stand those who guard him.",
    // V. Les Marches elfiques
    "Au nord de la forêt, les elfes tiennent les Marches depuis plus longtemps que la Charte, qu'ils ont rédigée de leur main.":
      "North of the forest, the elves have held the Marches for longer than there has been a Charter, which they wrote out in their own hand.",
    "Ils ne mentent jamais. Ils ne répondent pas non plus, tant qu'on ne les a pas battus.":
      "They never lie. Nor do they answer, until they have been beaten.",
    // VI. Les Remparts
    "La capitale se cache derrière trois enceintes. Depuis la mort du roi, le guet double les rondes, et l'on ne passe plus les portes sans montrer ce qu'on vaut sur le Plateau.":
      "The capital hides behind three rings of walls. Since the king's death, the Watch has doubled its rounds, and no one passes the gates any more without showing what they are worth on the Board.",
    "Quelqu'un, au palais, sait que vous arrivez. Dans la ville basse, on a payé pour que vous n'alliez pas plus loin.":
      "Someone in the palace knows you are coming. In the lower town, money has changed hands so that you go no further.",
    // VII. La Cour
    "Le palais porte le deuil et ne parle que de succession. Dans ses couloirs, on joue plus serré que sur le Plateau.":
      "The palace is in mourning and talks of nothing but the succession. In its corridors, the game is played tighter than on the Board.",
    "Quatre personnes savent ce qui s'est passé la nuit où le roi est mort. Aucune ne vous le dira de bon gré.":
      "Four people know what happened the night the king died. None of them will tell you willingly.",
    // Epilogue
    "Vous remontez l'escalier, la Charte sous le bras. Elle est plus lourde qu'un livre, et encore tiède.":
      "You climb back up the stairs, the Charter under your arm. It is heavier than a book, and still warm.",
    "Le régent l'a fait replacer dans la salle du trône, sous verre. À côté, une plaque neuve porte trois signatures de nouveau lisibles, et une charge qui n'existait pas : la Garde de la Charte. Elle est à vous.":
      "The regent has had it set back in the throne room, under glass. Beside it, a new plaque bears three signatures, legible once more, and an office that did not exist before: Keeper of the Charter. It is yours.",
    "Le royaume a retrouvé sa loi. Mais chaque adversaire de la route attend sa revanche, et il reste des étoiles à décrocher.":
      "The realm has its law again. But every opponent along the road is waiting for a rematch, and there are still stars to be won.",

    // ── Goals ─────────────────────────────────────────────────────────────
    "Gagnez la partie": "Win the match",
    "Gagnez en perdant # régiments au plus": "Win with at most # regiments lost",
    "Gagnez en perdant # régiment au plus": "Win with at most # regiment lost",
    "Gagnez sans perdre un seul régiment": "Win without losing a single regiment",
    "Gagnez en # tours ou moins": "Win in # turns or fewer",
    "Éliminez tous les régiments adverses": "Eliminate all opposing regiments",
    "Détruisez un régiment grâce à un Soutien": "Destroy a regiment with a Support",
    "Réussissez un Encerclement": "Pull off an Encirclement",

    // ── Reputation: how the opponents take the player ─────────────────────
    "On vous croit sans défense": "They think you helpless",
    "On vous prend de haut": "They look down on you",
    "On vous sous-estime": "They underestimate you",
    "On vous ménage": "They go easy on you",
    "On vous prend au sérieux": "They take you seriously",
    "On se méfie de vous": "They are wary of you",
    "On vous craint": "They fear you",
    "On vous redoute": "They dread you",
    "Votre nom fait trembler": "Your name makes them tremble",
    // (the gauge read aloud: one template literal)
    "Réputation : On vous croit sans défense": "Reputation: They think you helpless",
    "Réputation : On vous prend de haut": "Reputation: They look down on you",
    "Réputation : On vous sous-estime": "Reputation: They underestimate you",
    "Réputation : On vous ménage": "Reputation: They go easy on you",
    "Réputation : On vous prend au sérieux": "Reputation: They take you seriously",
    "Réputation : On se méfie de vous": "Reputation: They are wary of you",
    "Réputation : On vous craint": "Reputation: They fear you",
    "Réputation : On vous redoute": "Reputation: They dread you",
    "Réputation : Votre nom fait trembler": "Reputation: Your name makes them tremble",
    // (the note of an opponent's sheet, which opens on these words)
    "On vous croit sans défense : votre adversaire vient moins bien armé.": "They think you helpless: your opponent comes less well armed.",
    "On vous prend de haut : votre adversaire vient moins bien armé.": "They look down on you: your opponent comes less well armed.",
    "On vous sous-estime : votre adversaire vient moins bien armé.": "They underestimate you: your opponent comes less well armed.",
    "On vous ménage : votre adversaire vient moins bien armé.": "They go easy on you: your opponent comes less well armed.",
    "On se méfie de vous : votre adversaire vient mieux armé, et une victoire rapporte # pièces de plus.": "They are wary of you: your opponent comes better armed, and a victory pays # more coins.",
    "On vous craint : votre adversaire vient mieux armé, et une victoire rapporte # pièces de plus.": "They fear you: your opponent comes better armed, and a victory pays # more coins.",
    "On vous redoute : votre adversaire vient mieux armé, et une victoire rapporte # pièces de plus.": "They dread you: your opponent comes better armed, and a victory pays # more coins.",
    "Votre nom fait trembler : votre adversaire vient mieux armé, et une victoire rapporte # pièces de plus.": "Your name makes them tremble: your opponent comes better armed, and a victory pays # more coins.",

    // ── Opponents: titles ─────────────────────────────────────────────────
    "Gardien du sentier": "Keeper of the Path",
    "Fée des clairières": "Fairy of the Glades",
    "Herboriste": "Herbalist",
    "Jeune tréant": "Young Treant",
    "Faune, maître de la lisière": "Faun, Master of the Forest's Edge",
    "Colporteur": "Peddler",
    "Barde de la grand-route": "Bard of the High Road",
    "Forgeronne": "Blacksmith",
    "Maître de forge": "Forge Master",
    "Capitaine du péage": "Toll Captain",
    "Arbalétrier du rempart": "Crossbowman of the Rampart",
    "Tambour de guerre": "War Drummer",
    "Maître-chien": "Houndmaster",
    "Chasseuse des crêtes": "Huntress of the Ridges",
    "Chaman de la forteresse": "Shaman of the Fortress",
    "Archère des hautes branches": "Archer of the High Boughs",
    "Rôdeuse au faucon": "Ranger with the Falcon",
    "Nain des bois": "Dwarf of the Woods",
    "Dryade du bosquet": "Dryad of the Grove",
    "Druide du cœur du bois": "Druid of the Heartwood",
    "Sentinelle des Marches": "Sentinel of the Marches",
    "Danseuse de lames": "Blade Dancer",
    "Gardienne des archives": "Keeper of the Archives",
    "Elfe noire, lectrice des langues mortes": "Dark Elf, Reader of Dead Tongues",
    "Capitaine des Marches": "Captain of the Marches",
    "Garde du guet": "Guard of the Watch",
    "Ménestrel": "Minstrel",
    "Alchimiste": "Alchemist",
    "Spadassin": "Sellsword",
    "Chevalier de la garde royale": "Knight of the Royal Guard",
    "Mage de la tour": "Mage of the Tower",
    "Régent du royaume": "Regent of the Realm",
    "Reine du royaume": "Queen of the Realm",
    "Prêtresse du Soleil": "Priestess of the Sun",
    "Le Premier Signataire": "The First Signatory",

    // ── Opponents: what they say (before the duel, once beaten, when they win) ──
    // I. La Lisière
    // Pim
    "Halte ! Nul n'entre dans la forêt sans battre le gardien du sentier. Rassure-toi, je joue lentement : j'ai trois cents ans.":
      "Halt! No one enters the forest without beating the keeper of the path. Don't worry, I play slowly: I am three hundred years old.",
    "Bien joué, jeune scribe. La nuit où le roi est mort, une ombre immense est passée au-dessus des arbres. Demande à la fée, elle vole plus haut que moi.":
      "Well played, young scribe. The night the king died, a vast shadow passed over the trees. Ask the fairy, she flies higher than I do.",
    "Reviens quand tu sauras poser tes régiments. Le sentier ne bouge pas.":
      "Come back when you know how to place your regiments. The path isn't going anywhere.",
    // Lueur
    "Une ombre ? Je l'ai vue, oui. Mais je ne dis rien gratuitement. Attrape-moi d'abord, si tu peux !":
      "A shadow? I saw it, yes. But I tell nothing for free. Catch me first, if you can!",
    "Tu vises juste. L'ombre filait vers le nord, et les oiseaux se sont tus jusqu'à l'aube. Maud, l'herboriste, a ramassé quelque chose ce matin-là.":
      "Your aim is true. The shadow was racing north, and the birds fell silent until dawn. Maud, the herbalist, picked something up that morning.",
    "Trop tard ! Mes régiments étaient déjà partout.":
      "Too late! My regiments were already everywhere.",
    // Maud
    "Doucement, vous piétinez mes simples. Une partie, et je vous montre ce que j'ai trouvé. Je vous préviens : je ne laisse rien au hasard.":
      "Careful, you are trampling my herbs. One match, and I will show you what I found. I warn you: I leave nothing to chance.",
    "Tenez. Un éclat de cire rouge, le sceau royal. Il était au pied du jeune tréant, celui qui ne dort jamais.":
      "Here. A sliver of red wax, the royal seal. It lay at the foot of the young treant, the one who never sleeps.",
    "La patience, voilà ce qui vous manque. Repassez.":
      "Patience, that is what you lack. Come by again.",
    // Brindille
    "Brindille garde. Brindille plante ses racines, et plus personne ne passe.":
      "Brindille guards. Brindille puts down roots, and no one passes any more.",
    "Toi, passer. Un coffret est tombé du ciel, cette nuit-là. Le faune l'a pris. Le faune prend tout.":
      "You, pass. A coffer fell from the sky, that night. The faun took it. The faun takes everything.",
    "Racines partout. Toi, plus bouger.":
      "Roots everywhere. You, move no more.",
    // Sylas
    "Le coffret au sceau rouge ? Joli objet. Je l'ai gagné... enfin, trouvé. Joue-le-moi, et je te dirai où il est parti.":
      "The coffer with the red seal? Pretty thing. I won it... well, found it. Play me for it, and I'll tell you where it went.",
    "Tu joues mieux que tu n'écoutes. Le coffret, je l'ai vendu à un colporteur qui prenait la grand-route. Il pesait le poids d'un gros livre.":
      "You play better than you listen. The coffer? I sold it to a peddler taking the high road. It weighed as much as a thick book.",
    "Encore un air de flûte pour qui a perdu ?":
      "One more tune on the flute for the loser?",

    // II. Les Routes franches
    // Odon
    "Le coffret ? Je l'ai porté trois jours, il m'a valu trois nuits blanches. Battez-moi et je vous raconte. Perdez, et vous portez mon sac.":
      "The coffer? I carried it for three days, and it cost me three sleepless nights. Beat me and I'll tell you all about it. Lose, and you carry my pack.",
    "Il bourdonnait, ce coffret, comme une ruche. Je l'ai laissé à la barde de l'auberge contre une chanson.":
      "It hummed, that coffer, like a beehive. I left it with the bard at the inn, in exchange for a song.",
    "Tenez, mon sac. Attention, il est lourd.":
      "Here, my pack. Mind, it's heavy.",
    // Liselle
    "Un coffret qui bourdonne, cela fait une belle chanson. Vous en voulez la fin ? Gagnez-la.":
      "A coffer that hums makes a fine song. You want to hear how it ends? Earn it.",
    "Je n'ai pas su l'ouvrir. Les nains de la forge Rougefer, eux, viennent à bout de n'importe quelle serrure.":
      "I could not get it open. The dwarves of the Rougefer forge, though, can get the better of any lock.",
    "Je vous dédie le prochain couplet : celui de la défaite.":
      "I dedicate the next verse to you: the one about defeat.",
    // Hilda Rougefer
    "On n'ouvre pas une serrure royale pour le plaisir. Montre-moi d'abord que tu sais tenir une ligne.":
      "Nobody opens a royal lock for the fun of it. First show me you can hold a line.",
    "Solide. La serrure, c'est mon frère qui l'a forcée. Va le voir, et ne lui dis pas que je t'ai laissé gagner. Je ne t'ai rien laissé.":
      "Solid. The lock? It was my brother who forced it. Go and see him, and don't tell him I let you win. I let you have nothing.",
    "Une ligne qui plie n'est pas une ligne. Recommence.":
      "A line that bends is no line. Start again.",
    // Torvald Rougefer
    "Ma sœur t'envoie ? Alors tu frappes fort. Voyons si tu frappes juste.":
      "My sister sent you? Then you hit hard. Let's see if you hit true.",
    "Le coffret était vide. Vide, mais chaud, comme si on venait d'en retirer une braise. Les orcs du péage me l'ont confisqué au col.":
      "The coffer was empty. Empty, but warm, as if an ember had just been taken out of it. The orcs of the toll gate confiscated it from me at the pass.",
    "Trop tendre. Je te repasse au feu quand tu veux.":
      "Too soft. I'll put you back in the fire whenever you like.",
    // Grask
    "Personne ne franchit mon col sans payer. Toi, tu paieras en régiments.":
      "No one crosses my pass without paying. You will pay in regiments.",
    "Tu passes. Garde la boîte : des griffes ont marqué le couvercle, et aucune bête de mes montagnes n'en a d'aussi larges. Montre-la au chaman de la forteresse, s'il te laisse monter jusqu'à lui.":
      "You pass. Keep the box: claws have scored the lid, and no beast of my mountains has any that wide. Show it to the shaman of the fortress, if he lets you climb up to him.",
    "Le col reste fermé. Au suivant !":
      "The pass stays shut. Next!",

    // III. Les Terres de cendre
    // Kragg
    "Halte. Un pas de plus sur ce pont et mon carreau part. Pose ton jeu : c'est la seule monnaie qui passe ici.":
      "Halt. One more step on this bridge and my bolt flies. Lay out your cards: it is the only coin accepted here.",
    "Tu vises mieux que moi. Monte. Le Tambour bat le rappel dans la cour ; il ne s'arrête que pour ceux qui le font taire.":
      "You aim better than I do. Go on up. The Drummer is beating the call to arms in the courtyard; he stops only for those who silence him.",
    "Demi-tour. Le pont est long quand on le refait à reculons.":
      "About turn. The bridge is a long one when you walk it backwards.",
    // Dhum
    "Tu entends ? C'est le rythme de la charge. Mes régiments marchent dessus, et les tiens vont courir.":
      "Hear that? It is the beat of the charge. My regiments march to it, and yours are about to run.",
    "Silence... Voilà longtemps. Depuis la nuit du roi, je bats pour couvrir un autre bruit : quelque chose gronde sous la montagne. Les chiens de Varka l'ont senti les premiers.":
      "Silence... It has been a long time. Since the night of the king, I have been drumming to cover another sound: something rumbles under the mountain. Varka's hounds were the first to sense it.",
    "Boum. Boum. Tu n'as pas tenu la mesure.":
      "Boom. Boom. You couldn't keep time.",
    // Varka
    "Mes bêtes ne mordent que les perdants. Elles te regardent déjà.":
      "My beasts bite only losers. They are already watching you.",
    "Couché ! Ils t'aiment bien. Cette nuit-là, la meute a hurlé vers le ciel, pas vers la plaine. Ysha a suivi la piste : elle suit tout ce qui laisse une trace.":
      "Down! They like you. That night, the pack howled at the sky, not at the plain. Ysha followed the trail: she follows anything that leaves a track.",
    "Ils ont faim. Ne traîne pas.":
      "They're hungry. Don't linger.",
    // Ysha
    "Je te piste depuis le péage. Tu marches bruyamment, pour quelqu'un qui cherche quelque chose.":
      "I have been tracking you since the toll gate. You walk loudly, for someone who is looking for something.",
    "Belle prise. J'ai trouvé des écailles sur la crête, encore chaudes, larges comme mon bouclier. Le chaman les garde. Il dit qu'il a déjà vu les mêmes, dessinées sur un très vieux traité.":
      "A fine catch. I found scales on the ridge, still warm, as wide as my shield. The shaman keeps them. He says he has seen their like before, drawn on a very old treaty.",
    "Tu laisses trop de traces. Reviens plus léger.":
      "You leave too many tracks. Come back lighter on your feet.",
    // Morgash
    "Les esprits m'ont dit qu'un scribe viendrait avec une boîte vide. Ils ne m'ont pas dit s'il méritait qu'on lui réponde. Demandons au Plateau.":
      "The spirits told me a scribe would come with an empty box. They did not tell me whether that scribe deserved an answer. Let us ask the Board.",
    "Les esprits se taisent : tu as gagné. Ces griffes et ces écailles sont du même être. Nos anciens l'appelaient le Feu-qui-compte, et ne jouaient jamais contre lui. Le druide de la forêt profonde en sait plus long : porte-lui la boîte.":
      "The spirits are silent: you have won. These claws and these scales belong to one and the same being. Our elders called it the Fire-That-Counts, and never played against it. The druid of the deep forest knows more: take him the box.",
    "Les esprits rient. Moi aussi.":
      "The spirits are laughing. So am I.",

    // IV. La Forêt profonde
    // Nérys
    "Tu as fait dix pas de trop. Pose ton jeu : je ne tire que sur ceux qui refusent une partie.":
      "You have come ten steps too far. Lay out your cards: I only shoot those who refuse a match.",
    "Tu vois loin. Le druide ne reçoit plus personne depuis la nuit de l'ombre. La rôdeuse connaît le chemin.":
      "You see far. The druid has received no one since the night of the shadow. The ranger knows the way.",
    "Dix pas en arrière. Et ne te retourne pas.":
      "Ten steps back. And don't turn around.",
    // Sorrel
    "Mon faucon te suit depuis le col. Il dit que tu joues vite. Moi, je frappe là où on ne regarde pas.":
      "My falcon has followed you since the pass. He says you play fast. Me, I strike where no one is looking.",
    "Il avait raison. Suis la rivière jusqu'au chêne fendu. Et salue Bram de ma part, si son blaireau te laisse approcher.":
      "He was right. Follow the river to the split oak. And give Bram my regards, if his badger lets you near.",
    "Tu regardais le faucon. Il fallait regarder le Plateau.":
      "You were watching the falcon. You should have watched the Board.",
    // Bram
    "Le blaireau ne t'aime pas. Moi, j'attends de voir. On joue ?":
      "The badger doesn't like you. Me, I'll wait and see. Shall we play?",
    "Il t'aime bien, finalement. Le druide est derrière le bosquet de la dryade. Elle, elle n'aime personne.":
      "He likes you after all. The druid is beyond the dryad's grove. She, though, likes no one.",
    "Le blaireau avait raison.":
      "The badger was right.",
    // Ormeline
    "Les gens des villes viennent toujours demander. Jamais écouter. Joue, et tais-toi.":
      "Town folk always come to ask. Never to listen. Play, and keep quiet.",
    "Tu as écouté. Passe. Dis-lui que la forêt a eu peur, cette nuit-là, pour la première fois depuis mille ans.":
      "You listened. Go through. Tell him the forest was afraid that night, for the first time in a thousand years.",
    "Tu faisais trop de bruit.":
      "You were making too much noise.",
    // Aldéric
    "Montre-moi ce couvercle... Je vois. Avant de te répondre, je dois savoir si tu es digne de la réponse.":
      "Show me that lid... I see. Before I answer you, I must know whether you are worthy of the answer.",
    "On ne vole pas la Charte, mon enfant : on la gagne. Quelqu'un a défié le roi mourant, et l'a battu. Les elfes ont rédigé la Charte ; eux savent qui avait le droit de lancer ce défi.":
      "The Charter cannot be stolen, my child: it is won. Someone challenged the dying king, and beat him. The elves wrote the Charter; they know who had the right to make that challenge.",
    "Pas encore. La forêt a tout son temps.":
      "Not yet. The forest has all the time in the world.",

    // V. Les Marches elfiques
    // Ilwen
    "Les Marches sont fermées à qui se presse. Montre-moi que tu sais attendre.":
      "The Marches are closed to those in a hurry. Show me that you know how to wait.",
    "Tu sais attendre. Passe la première porte. La suivante danse.":
      "You know how to wait. Pass the first gate. The next one dances.",
    "Trop de hâte. Les Marches restent fermées.":
      "Too much haste. The Marches stay closed.",
    // Aëlys
    "Deux lames, deux fronts. La plupart ne voient venir que la première.":
      "Two blades, two fronts. Most only see the first one coming.",
    "Tu as vu les deux. La gardienne des bouleaux tient les archives. Parle-lui bas.":
      "You saw both. The keeper among the birches holds the archives. Speak softly to her.",
    "Tu n'as vu que la première.":
      "You only saw the first.",
    // Linaëlle
    "Vous voulez lire le bas de la Charte ? Nous en gardons la copie. Elle se mérite, ligne après ligne.":
      "You wish to read the foot of the Charter? We keep its copy. It must be earned, line by line.",
    "Trois signatures. Le roi, la reine, et une troisième, grattée sur l'original. Notre copie la montre encore, mais je ne lis pas cette langue. Vespera, peut-être.":
      "Three signatures. The king, the queen, and a third, scraped off the original. Our copy still shows it, but I cannot read that tongue. Vespera, perhaps.",
    "La copie retourne au coffre. Revenez.":
      "The copy goes back under lock and key. Come again.",
    // Vespera
    "Je lis toutes les langues, surtout celles qu'on a voulu effacer. Mon prix est simple : surprends-moi.":
      "I read every tongue, above all those someone tried to erase. My price is simple: surprise me.",
    "Surprise. C'est une langue de feu, plus vieille que les nôtres. Elle dit : « Premier Signataire ». La capitaine sait où il dort ; elle a juré de n'en rien dire.":
      "Consider me surprised. It is a tongue of fire, older than ours. It says: 'First Signatory'. The captain knows where he sleeps; she has sworn to say nothing of it.",
    // (the same line in the quotation marks of the game-over screen)
    "« Surprise. C'est une langue de feu, plus vieille que les nôtres. Elle dit : « Premier Signataire ». La capitaine sait où il dort ; elle a juré de n'en rien dire. »":
      "\"Consider me surprised. It is a tongue of fire, older than ours. It says: 'First Signatory'. The captain knows where he sleeps; she has sworn to say nothing of it.\"",
    "Prévisible. Reviens avec une idée.":
      "Predictable. Come back with an idea.",
    // Faëra
    "J'ai juré le silence au vieux roi. Un serment ne tombe que devant qui me bat à la loyale.":
      "I swore silence to the old king. An oath falls only before one who beats me fairly.",
    "Mon serment est levé. Le Premier Signataire dort sous la capitale, et la Cour le sait. Quelqu'un, là-bas, a gratté son nom.":
      "My oath is lifted. The First Signatory sleeps beneath the capital, and the Court knows it. Someone there scraped away his name.",
    "Mon serment tient. Toi, non.":
      "My oath holds. You do not.",

    // VI. Les Remparts
    // Bertrand
    "Les portes ferment au couchant, et pour vous elles sont fermées depuis ce matin. Ordre d'en haut. À moins que vous ne me preniez la herse sur le Plateau.":
      "The gates close at sundown, and for you they have been closed since this morning. Orders from above. Unless you take the portcullis from me on the Board.",
    "La herse est à vous. Je ne sais pas qui a donné l'ordre : il est arrivé scellé de cire grise, pas de cire rouge. Demandez au ménestrel, il sait tout ce qui se dit en ville.":
      "The portcullis is yours. I don't know who gave the order: it came sealed with grey wax, not red. Ask the minstrel, he knows everything that is said in town.",
    "Circulez. Le guet a l'œil sur vous.":
      "Move along. The Watch has its eye on you.",
    // Colin
    "Un scribe qui cherche la Charte ! Voilà le refrain qui manquait à ma ballade. Voyons s'il finit en triomphe ou en complainte.":
      "A scribe in search of the Charter! There is the refrain my ballad was missing. Let us see whether it ends in triumph or in lament.",
    "En triomphe, donc. La cire grise, c'est celle de la tour du mage. L'alchimiste de la rue des Fours lui en fond chaque semaine : allez le voir, il parle volontiers quand il perd.":
      "In triumph, then. Grey wax is the wax of the mage's tower. The alchemist of Oven Street melts some for him every week: go and see him, he talks freely when he loses.",
    "En complainte. On la chantera ce soir dans toutes les tavernes.":
      "In lament. They will be singing it tonight in every tavern.",
    // Maître Anselme
    "Chut, la cornue chauffe. Vous voulez savoir pour qui je travaille ? Tout a un prix, jeune scribe, et le mien se règle en régiments.":
      "Hush, the retort is heating. You want to know who I work for? Everything has a price, young scribe, and mine is paid in regiments.",
    "Remarquable dosage. Oui, la cire grise vient de chez moi. Le mage m'a aussi commandé de quoi sceller sa tour pour un siècle : cet homme a peur, et pas de vous. Prenez garde en sortant, quelqu'un vous attend dans la ruelle.":
      "Remarkably well measured. Yes, the grey wax comes from my workshop. The mage has also ordered enough from me to seal his tower for a century: that man is afraid, and not of you. Take care on your way out, someone is waiting for you in the alley.",
    "Trop de hâte, pas assez de mesure. Recommencez l'expérience.":
      "Too much haste, not enough measure. Run the experiment again.",
    // Corbin
    "Rien de personnel. On m'a payé pour que vous n'alliez pas plus haut que cette ruelle, et je tiens toujours mes contrats.":
      "Nothing personal. I was paid to see that you go no higher than this alley, and I always honour my contracts.",
    "Contrat rompu, alors. Gardez votre bourse : c'est le mage qui payait, en pièces si vieilles que personne n'en veut. Pour monter à sa tour, il faut passer la garde royale. Bonne chance avec Sire Aymeric.":
      "Contract broken, then. Keep your purse: it was the mage who paid, in coins so old that nobody wants them. To climb to his tower, you must get past the royal guard. Good luck with Sire Aymeric.",
    "Contrat rempli. Rentrez chez vous, c'est compris dans le prix.":
      "Contract fulfilled. Go home, that part is included in the price.",
    // Sire Aymeric
    "J'ai juré de garder le palais tant que le trône est vide. Vous n'êtes ni un ennemi ni un ami : vous êtes une question. Je la tranche à ma façon.":
      "I have sworn to guard the palace for as long as the throne stands empty. You are neither enemy nor friend: you are a question. I settle it in my own way.",
    "Vous jouez franc, cela devient rare. Passez. La tour du mage est au bout de la galerie nord. Il s'y est enfermé la nuit où le roi est mort, et depuis il ne répond qu'à ceux qui forcent sa porte.":
      "You play fair, and that is growing rare. Pass. The mage's tower is at the end of the north gallery. He shut himself in there the night the king died, and since then he answers only those who force his door.",
    "Le palais reste clos. Revenez quand vous aurez la main plus sûre.":
      "The palace stays closed. Come back when your hand is steadier.",

    // VII. La Cour
    // Morvan
    "J'ai gratté ce nom sur ordre du roi, il y a quarante ans. On ne réveille pas ce qui dort. Je vous arrêterai ici.":
      "I scraped that name away on the king's order, forty years ago. One does not wake what sleeps. I will stop you here.",
    "Soit. Le roi voulait qu'on l'oublie. Son frère, lui, n'a jamais su. Allez donc lui apprendre sur quoi le trône est posé.":
      "So be it. The king wanted it forgotten. His brother never knew. Go, then, and teach him what the throne rests on.",
    "La tour reste close. C'est mieux pour tout le monde.":
      "The tower stays shut. It is better for everyone.",
    // Godefroy
    "Mon frère est mort en perdant sa dernière partie, et me voilà régent d'un royaume sans loi. Si vous cherchez la Charte, prouvez que vous sauriez la défendre.":
      "My brother died losing his last match, and here I am, regent of a realm without law. If you seek the Charter, prove that you could defend it.",
    "Vous jouez comme lui dans ses belles années. La reine était dans la salle, cette nuit-là. Elle a tout vu.":
      "You play as he did in his best years. The queen was in the hall that night. She saw everything.",
    "Le royaume ne peut pas s'offrir une défaite de plus.":
      "The realm cannot afford one more defeat.",
    // Isaure
    "J'ai vu l'adversaire de mon époux. Il n'est pas entré par la porte. Avant de vous dire son nom, je veux savoir si vous tiendrez plus longtemps que lui.":
      "I saw my husband's opponent. He did not come in by the door. Before I tell you his name, I want to know whether you will last longer than my husband did.",
    "Vous tiendrez. C'était le Dragon. Il a posé la Charte entre eux, il a joué, il a gagné, et il l'a reprise. La prêtresse du Soleil garde l'escalier.":
      "You will last. It was the Dragon. He set the Charter between them, he played, he won, and he took it back. The priestess of the Sun guards the stairs.",
    "Mon époux a tenu vingt tours. Vous, moins.":
      "My husband lasted twenty turns. You, fewer.",
    // Solène
    "Sous ce temple dort celui qui a signé le premier. Je ne garde pas la porte contre vous : je vous garde, vous, de ce qu'il y a derrière.":
      "Beneath this temple sleeps the one who signed first. I do not guard the door against you: I guard you from what lies behind it.",
    "Alors descendez. Il ne méprise qu'une chose : ceux qui trichent avec leurs propres règles. Jouez droit.":
      "Then go down. He despises only one thing: those who cheat at their own rules. Play straight.",
    "Ce n'est pas encore l'heure. Lui ne vous laisserait pas de seconde chance ; moi, si.":
      "It is not yet time. He would give you no second chance; I will.",
    // Braséor
    "J'ai signé cette Charte avant que vos royaumes aient un nom. Je l'ai reprise la nuit où votre roi est mort : plus personne ici ne la méritait. Prouve-moi que j'ai tort.":
      "I signed this Charter before your kingdoms had a name. I took it back the night your king died: no one here deserved it any longer. Prove me wrong.",
    "... Bien. Il reste donc quelqu'un qui joue selon la règle. Reprends-la. Et garde-la mieux qu'eux.":
      "... Good. So there is still someone who plays by the rule. Take it back. And guard it better than they did.",
    "Vingt-cinq cases, et tu n'en tenais plus une seule. La Charte reste avec moi.":
      "Twenty-five cells, and you no longer held a single one. The Charter stays with me.",

    // ══ Season II ═════════════════════════════════════════════════════════
    "La Charte perdue": "The Lost Charter",
    "Les Eaux sans loi": "The Lawless Waters",
    "Saison I · La Charte perdue": "Season I · The Lost Charter",
    "Saison II · Les Eaux sans loi": "Season II · The Lawless Waters",
    "S'ouvre une fois la saison I terminée": "Opens once season I is finished",
    "Le Port franc": "The Free Port",
    "La Haute Mer": "The High Seas",
    "Les Abysses": "The Abyss",
    "Chapitre VIII · Le Port franc": "Chapter VIII · The Free Port",
    "Chapitre IX · La Haute Mer": "Chapter IX · The High Seas",
    "Chapitre X · Les Abysses": "Chapter X · The Abyss",
    "Relire l'histoire : Le Port franc": "Read the story again: The Free Port",
    "Relire l'histoire : La Haute Mer": "Read the story again: The High Seas",
    "Relire l'histoire : Les Abysses": "Read the story again: The Abyss",
    "Le Port franc : # étoiles": "The Free Port, # stars",
    "La Haute Mer : # étoiles": "The High Seas, # stars",
    "Les Abysses : # étoiles": "The Abyss, # stars",
    "Le Port franc : # étoiles : une carte ultra rare": "The Free Port, # stars: an ultra rare card",
    "La Haute Mer : # étoiles : une carte ultra rare": "The High Seas, # stars: an ultra rare card",
    "Les Abysses : # étoiles : une carte légendaire": "The Abyss, # stars: a legendary card",
    // (the title of the second epilogue)
    "La Quatrième Ligne": "The Fourth Line",
    // VIII. Le Port franc
    "La Charte a retrouvé sa vitrine, et vous une charge : la garder. En l'époussetant, vous découvrez sous les trois signatures une quatrième ligne. Elle est tracée, datée, et vide.":
      "The Charter is back in its case, and you have an office: keeping it. While dusting it, you find a fourth line beneath the three signatures. It is ruled, dated, and empty.",
    "L'archiviste n'en avait jamais parlé. Les registres, si : il y a trois siècles, on attendait quatre signataires. Le quatrième devait venir de la mer. Il n'est jamais monté jusqu'au trône.":
      "The archivist had never spoken of it. The registers do: three centuries ago, four signatories were expected. The fourth was to come from the sea. That one never made it up to the throne.",
    "Depuis l'hiver, des navires rentrent au Port franc sans équipage, et sur les quais on ne règle plus rien sur le Plateau. Le régent vous confie la Charte et une plume neuve. Il vous faut un navire, et des marins qui acceptent de vous suivre.":
      "Since winter, ships have been coming home to the Free Port without their crews, and on the quays nothing is settled on the Board any more. The regent entrusts you with the Charter and a new quill. You need a ship, and sailors willing to follow you.",
    // IX. La Haute Mer
    "La Sterne a quitté le port à la marée du soir, la Charte calée dans un coffre de liège. Au large, la loi du royaume ne porte pas plus loin que la voix.":
      "The Sterne left port on the evening tide, the Charter wedged in a chest of cork. Out at sea, the law of the realm carries no further than a voice.",
    "On appelle cela les eaux sans loi. Les corsaires y tiennent des îles, les prêtresses y lisent les marées, et sous la coque passent des gardes qui ne respirent pas le même air que vous.":
      "They call these the lawless waters. Corsairs hold islands here, priestesses read the tides, and beneath the hull pass guards who do not breathe the same air as you.",
    "Tous connaissent celui qui règne sur ces vagues. Aucun ne vous mènera à lui sans vous avoir vu jouer.":
      "They all know the one who rules these waves. None will take you to him without having seen you play.",
    // X. Les Abysses
    "Le Roi des mers n'a pas signé. Il vous a tendu un coquillage où l'on respire, et il a montré le fond.":
      "The Sea King did not sign. He held out a shell one can breathe through, and he pointed at the deep.",
    "Sous les routes des navires s'étend un palais que la lumière n'atteint qu'à midi. Tout ce que la mer a pris y est rangé : les épaves, les cargaisons, les noms des équipages.":
      "Beneath the sea roads lies a palace that the light reaches only at noon. Everything the sea has taken is put away there: the wrecks, the cargoes, the names of the crews.",
    "Celle qui tient ces comptes attend depuis trois siècles la plume qu'on lui a refusée. Elle ne la prendra pas des mains du premier venu.":
      "She who keeps these accounts has waited three centuries for the quill she was refused. She will not take it from just anyone's hands.",
    // Epilogue II
    "La Reine des abysses a signé d'une encre qui ne sèche pas. La quatrième ligne n'est plus vide.":
      "The Queen of the Abyss signed in an ink that does not dry. The fourth line is no longer empty.",
    "Au Port franc, les navires sont rentrés avec leurs équipages, étonnés d'avoir dormi si longtemps. Sur les quais, on a ressorti les Plateaux.":
      "At the Free Port, the ships came home with their crews, astonished to have slept so long. On the quays, the Boards have been brought out again.",
    "La Charte porte désormais quatre noms, et c'est toujours vous qui la gardez. En la remettant sous verre, vous remarquez, tout en bas, un trait que vous preniez pour une rayure. C'est une cinquième ligne.":
      "The Charter now bears four names, and you are still the one who keeps it. Setting it back under glass, you notice, at the very bottom, a stroke you had taken for a scratch. It is a fifth line.",
    // Titles
    "Mousse de la Sterne": "Ship's Boy of the Sterne",
    "Pêcheuse du quai": "Fisherwoman of the Quay",
    "Vigie du phare": "Lookout of the Lighthouse",
    "Harponneur": "Harpooner",
    "Maître d'équipage": "Bosun",
    "Navigatrice de la Sterne": "Navigator of the Sterne",
    "Prêtresse des marées": "Tide Priestess",
    "Garde triton": "Merfolk Guard",
    "Capitaine corsaire": "Corsair Captain",
    "Roi des mers": "Sea King",
    "Noyé de la première épave": "Drowned Man of the First Wreck",
    "Sorcière des fonds": "Witch of the Deep",
    "Champion de la Reine": "The Queen's Champion",
    "Sirène, héraut de la Reine": "Siren, Herald of the Queen",
    "Reine des abysses": "Queen of the Abyss",
    // Titouan
    "Vous cherchez un navire ? La Sterne appareille dès qu'elle a un équipage. Moi, j'embarque avec qui me bat. C'est la règle des mousses, je viens de l'inventer.":
      "Looking for a ship? The Sterne sails as soon as she has a crew. Me, I sign on with whoever beats me. That's the ship's boys' rule, I just made it up.",
    "D'accord, je porte vos sacs. Mais la Sterne n'a ni filets ni vivres. Voyez Maëlle, sur le quai des pêcheurs : elle ne vend plus rien à ceux qui partent au large.":
      "All right, I'll carry your bags. But the Sterne has neither nets nor stores. See Maëlle, on the fishermen's quay: she no longer sells anything to those bound for open water.",
    "Perdu ! Vous me devez une lanterne neuve.":
      "You lose! You owe me a new lantern.",
    // Maëlle
    "Au large ? Mon homme y est parti à l'automne. Son bateau est rentré tout seul, les filets pleins. Montrez-moi que vous savez où vous mettez les pieds.":
      "Open water? My man sailed out there in the autumn. His boat came home on its own, nets full. Show me you know where you are putting your feet.",
    "Vous savez. Prenez mes filets. Son bateau portait une marque sur l'étrave, comme un sceau posé par en dessous. La vigie du phare en a vu d'autres.":
      "You do. Take my nets. His boat bore a mark on the stem, like a seal set from underneath. The lookout at the lighthouse has seen others.",
    "La mer vous avalerait en une marée. Restez à quai.":
      "The sea would swallow you in one tide. Stay ashore.",
    // Jorick
    "De là-haut, je vois tout ce qui rentre. Depuis l'hiver, je compte surtout ce qui ne rentre pas. Une partie, et je vous ouvre mon registre.":
      "From up there, I see everything that comes in. Since winter, I mostly count what does not. One match, and I open my register to you.",
    "Douze navires, douze marques. Tous revenus par temps calme, le pont sec. Les hommes n'ont pas été jetés à l'eau : ils sont descendus. Garrec était sur le dernier, et lui a refusé de suivre.":
      "Twelve ships, twelve marks. All of them back in calm weather, decks dry. The men were not thrown overboard: they went down. Garrec was on the last one, and he refused to follow.",
    "Vous ne voyez pas venir un coup à trois cases. Que feriez-vous d'un grain ?":
      "You cannot see a move coming from three cells away. What would you do with a squall?",
    // Garrec
    "J'ai vu ce qui est monté le long de la coque. Je n'en parle pas à ceux qui ont les mains douces. Voyons les vôtres.":
      "I saw what climbed up the side of the hull. I don't talk about it to people with soft hands. Let's see yours.",
    "Des gardes à écailles, un trident chacun. Ils n'ont frappé personne. Ils ont montré le fond, et les gars ont suivi comme on suit un huissier. Pour aller voir cela de près, il vous faut l'accord du maître d'équipage.":
      "Guards with scales, a trident apiece. They struck no one. They pointed at the deep, and the lads followed the way you follow a bailiff. To see that up close, you need the bosun's say-so.",
    "Mains douces. Je m'en doutais.":
      "Soft hands. I thought as much.",
    // Kervoal
    "On ne monte pas sur mon pont avec un livre sous le bras et une plume au chapeau. Ici, c'est moi qui fais la loi, et elle tient en un mot : gagnez.":
      "Nobody comes aboard my deck with a book under one arm and a quill in their hat. Here I make the law, and it comes down to one word: win.",
    "Larguez tout ! La Sterne est à vous jusqu'au retour. Cap au large : la navigatrice vous attend à la barre, et elle n'a pas l'habitude qu'on lui dise où aller.":
      "Cast off! The Sterne is yours until we are home. Out to sea: the navigator is waiting for you at the helm, and she is not used to being told where to go.",
    "À terre. Mon pont n'est pas une salle d'étude.":
      "Ashore with you. My deck is no study hall.",
    // Zélie
    "Vous voulez trouver quelqu'un qui n'est sur aucune carte. Je trace ma route comme je joue : sans rien laisser au vent. À vous.":
      "You want to find someone who is on no chart. I plot my course the way I play: leaving nothing to the wind. Your move.",
    "Bien calculé. Il y a un blanc sur mes cartes, toujours au même endroit, et les courants en font le tour. Une prêtresse des marées vit sur l'îlot voisin. Elle saura ce que ce blanc recouvre.":
      "Well reckoned. There is a blank on my charts, always in the same place, and the currents go around it. A tide priestess lives on the islet nearby. She will know what that blank covers.",
    "Vous dérivez. Je reprends la barre.":
      "You are drifting. I am taking the helm back.",
    // Morwenna
    "La marée monte pour tout le monde, scribe, et elle ne négocie pas. Voyons si vous savez reculer à temps.":
      "The tide rises for everyone, scribe, and it does not bargain. Let us see whether you know when to fall back.",
    "Vous savez. Le blanc de vos cartes, c'est la cour du Roi des mers. Il y a trois siècles, la mer a envoyé son héraut signer votre Charte. Vos marchands l'ont renvoyé du port : ils ne voulaient pas partager les routes. Ses gardes ne laissent plus approcher personne.":
      "You do. The blank on your charts is the court of the Sea King. Three centuries ago, the sea sent its herald to sign your Charter. Your merchants turned the herald away from the port: they had no wish to share the sea roads. His guards let no one near any more.",
    "La marée vous a pris de vitesse. Elle fait toujours cela.":
      "The tide outran you. It always does.",
    // Naïr
    "Ces eaux ont un maître. Aucune coque ne passe sans son accord, et il ne le donne plus aux gens de terre.":
      "These waters have a master. No hull passes without his leave, and he no longer gives it to land folk.",
    "Tu joues selon une règle. Les autres n'en avaient pas. Passe. Mais le capitaine Sombrelame tient le détroit, et lui ne sert que lui-même.":
      "You play by a rule. The others had none. Pass. But Captain Sombrelame holds the strait, and he serves no one but himself.",
    "Demi-tour. La prochaine fois, je ne monterai pas seul.":
      "Turn about. Next time, I will not come up alone.",
    // Sombrelame
    "Une Charte ? Charmant. Dans mon détroit, la seule loi est la mienne, et elle change avec le vent. Jouons : si je gagne, je garde le livre.":
      "A Charter? Charming. In my strait, the only law is mine, and it changes with the wind. Let us play: if I win, I keep the book.",
    "Gardez-le, il porte malheur. J'ai payé mon passage au Roi des mers pendant vingt ans ; depuis l'hiver, il refuse mon or. Il dit qu'on lui doit autre chose. Suivez les lumières sous l'eau.":
      "Keep it, it is bad luck. I paid the Sea King for my passage for twenty years; since winter, he refuses my gold. He says he is owed something else. Follow the lights under the water.",
    "Le livre est à moi. Je le ferai relier en peau de requin.":
      "The book is mine. I shall have it bound in sharkskin.",
    // Thalor
    "Trois siècles. La mer vous a envoyé son héraut, et vous lui avez fermé le port. Vous venez tendre la plume maintenant que vos navires rentrent vides ? Gagnez d'abord le droit de parler.":
      "Three centuries. The sea sent you its herald, and you shut the port in the herald's face. You come holding out the quill now that your ships sail home empty? First win the right to speak.",
    "Vous parlez bien, sur le Plateau. Mais ce n'est pas mon nom qu'il faut au bas de votre livre. La loi de la mer se garde plus bas, là où tombe tout ce que nous prenons. Descendez, et dites à la Reine que je vous ai laissé passer.":
      "You speak well, on the Board. But it is not my name your book needs at its foot. The law of the sea is kept further down, where everything we take comes to rest. Go down, and tell the Queen that I let you pass.",
    "La mer garde ce qu'elle a pris. Rentrez le dire aux vôtres.":
      "The sea keeps what it has taken. Go home and tell your people.",
    // Ewen
    "Je suis descendu le premier, il y a trois cents ans. Depuis, j'accueille les nouveaux. Asseyez-vous. On a le temps, ici.":
      "I was the first to come down, three hundred years ago. Since then, I welcome the newcomers. Sit down. We have time, here.",
    "Vous n'êtes pas venu pour rester, alors. Les équipages dorment dans la grande salle, tous entiers. Elle ne leur veut aucun mal : elle les garde en gage. La sorcière des fonds éclaire le chemin, quand elle veut bien.":
      "So you did not come to stay. The crews are asleep in the great hall, every one of them whole. She means them no harm: she holds them as a pledge. The witch of the deep lights the way, when she feels like it.",
    "Restez donc. Il y a de la place sur le banc.":
      "Stay, then. There is room on the bench.",
    // Mère Varech
    "Une petite lumière dans le noir, et tout le monde vient voir. Toi aussi, tu es venu. Approche, que je te montre ce qu'il y a derrière.":
      "One small light in the dark, and everyone comes to look. You came too. Come closer, let me show you what is behind it.",
    "Tiens, celui-là mord. Prends ma lanterne. La Reine tient un registre : chaque navire refusé au port, il y a trois siècles, y est inscrit, et chaque navire pris depuis, en face. Elle veut que les deux colonnes tombent juste. Son champion garde la porte.":
      "Well now, this one bites back. Take my lantern. The Queen keeps a ledger: every ship turned away from the port, three centuries ago, is written in it, and every ship taken since, on the facing page. She wants the two columns to balance. Her champion guards the door.",
    "Encore un qui regardait la lumière.":
      "One more who was watching the light.",
    // Karkin
    "Je ne recule pas. Je ne sais pas le faire. Cherche le défaut de mon armure si tu veux : d'autres ont cherché.":
      "I do not back away. I do not know how. Look for the flaw in my armour if you like: others have looked.",
    "Tu l'as trouvé. Passe. Elle ne te recevra pas avant que sa sirène ait sonné, et sa sirène ne sonne que pour ceux qui la battent.":
      "You found it. Pass. She will not receive you before her siren has sounded the horn, and her siren sounds it only for those who beat her.",
    "Pas de défaut. Je te l'avais dit.":
      "No flaw. I told you so.",
    // Nérine
    "C'est mon aïeule qu'on a renvoyée de votre port, la plume à la main. J'ai appris sa honte par cœur. Voyons si vous valez mieux que ceux qui l'ont chassée.":
      "It was my forebear they turned away from your port, quill in hand. I learned her shame by heart. Let us see whether you are worth more than those who drove her off.",
    "Vous êtes descendu jusqu'ici pour la rendre, cette plume. Je vais sonner. Ne lui mentez pas : elle sait le compte de tout.":
      "You came all the way down here to give that quill back. I will sound the horn. Do not lie to her: she knows the count of everything.",
    "Remontez. Dites-leur qu'on vous a renvoyé, vous aussi.":
      "Go back up. Tell them you were turned away too.",
    // Ysmère
    "Trois siècles que je tiens les comptes de la mer. Vos pères ont refusé ma signature, alors j'ai pris ce qu'on me devait, navire après navire. Vous m'apportez une plume ? Jouons la dette.":
      "For three centuries I have kept the accounts of the sea. Your fathers refused my signature, so I took what I was owed, ship after ship. You bring me a quill? Let us play for the debt.",
    "Le compte est juste. Donnez. Voilà longtemps que j'attends qu'on me la tende au lieu de me la refuser. Vos équipages remonteront avec la marée.":
      "The count is even. Give it here. I have waited a long time for someone to hold it out to me instead of refusing it. Your crews will rise with the tide.",
    "La colonne reste ouverte. Je prendrai le prochain navire, et celui d'après.":
      "The column stays open. I will take the next ship, and the one after.",

    // ══ Season III ════════════════════════════════════════════════════════
    "Les Hauts Vents": "The High Winds",
    "Saison III · Les Hauts Vents": "Season III · The High Winds",
    "S'ouvre une fois la saison II terminée": "Opens once season II is finished",
    "Le Col": "The Pass",
    "Les Aires": "The Eyries",
    "La Cité des nuées": "The City of Clouds",
    "Chapitre XI · Le Col": "Chapter XI · The Pass",
    "Chapitre XII · Les Aires": "Chapter XII · The Eyries",
    "Chapitre XV · La Cité des nuées": "Chapter XV · The City of Clouds",
    "La Mer d'orages": "The Sea of Storms",
    "L'Œil du cyclone": "The Eye of the Cyclone",
    "Chapitre XIII · La Mer d'orages": "Chapter XIII · The Sea of Storms",
    "Chapitre XIV · L'Œil du cyclone": "Chapter XIV · The Eye of the Cyclone",
    "Relire l'histoire : La Mer d'orages": "Read the story again: The Sea of Storms",
    "Relire l'histoire : L'Œil du cyclone": "Read the story again: The Eye of the Cyclone",
    "La Mer d'orages : # étoiles": "The Sea of Storms, # stars",
    "L'Œil du cyclone : # étoiles": "The Eye of the Cyclone, # stars",
    "La Mer d'orages : # étoiles : une carte ultra rare": "The Sea of Storms, # stars: an ultra rare card",
    "L'Œil du cyclone : # étoiles : une carte ultra rare": "The Eye of the Cyclone, # stars: an ultra rare card",
    "Relire l'histoire : Le Col": "Read the story again: The Pass",
    "Relire l'histoire : Les Aires": "Read the story again: The Eyries",
    "Relire l'histoire : La Cité des nuées": "Read the story again: The City of Clouds",
    "Le Col : # étoiles": "The Pass, # stars",
    "Les Aires : # étoiles": "The Eyries, # stars",
    "La Cité des nuées : # étoiles": "The City of Clouds, # stars",
    "Le Col : # étoiles : une carte ultra rare": "The Pass, # stars: an ultra rare card",
    "Les Aires : # étoiles : une carte ultra rare": "The Eyries, # stars: an ultra rare card",
    "La Cité des nuées : # étoiles : une carte légendaire": "The City of Clouds, # stars: a legendary card",
    // (the title of the third epilogue)
    "La Cinquième Ligne": "The Fifth Line",
    // XI. Le Col
    "Une cinquième ligne. Elle n'est pas tracée à l'encre : c'est un sillon, fin comme un cheveu, gravé à sec dans le parchemin. Aucun registre n'en parle.":
      "A fifth line. It is not drawn in ink: it is a furrow, fine as a hair, scored dry into the parchment. No register speaks of it.",
    "Depuis que la quatrième est remplie, le vent est tombé sur le royaume. Les moulins sont arrêtés, les voiles du Port franc pendent, et la fumée des cheminées monte toute droite.":
      "Since the fourth was filled, the wind has dropped over the realm. The mills stand still, the sails of the Free Port hang slack, and the smoke of the chimneys rises straight up.",
    "L'archiviste a fini par trouver une note en marge d'un vieux compte : « Pour ceux d'en haut, prévoir une échelle. » Personne n'a prévu d'échelle. Il reste la route du col, et elle se mérite.":
      "The archivist finally found a note in the margin of an old account: \"For those from above, provide a ladder.\" Nobody provided a ladder. There remains the road of the pass, and it has to be earned.",
    // XII. Les Aires
    "Passé le col, le sentier s'arrête au bord du vide. La route continue quand même : des échelles, des passerelles de corde, des nids larges comme des granges accrochés à la falaise.":
      "Beyond the pass, the trail stops at the edge of the void. The road goes on all the same: ladders, rope walkways, nests as wide as barns clinging to the cliff.",
    "Le peuple des aires ne descend jamais. Il regarde le royaume d'en haut depuis trois siècles, et il n'en pense pas grand bien.":
      "The people of the eyries never come down. They have watched the realm from above for three centuries, and they do not think much of it.",
    "Ici, tout le monde sait pourquoi le vent s'est tu. Personne ne vous le dira avant de savoir ce que vous valez, les pieds sur une planche.":
      "Here, everyone knows why the wind fell silent. No one will tell you before knowing what you are worth, with your feet on a plank.",
    // XIII. La Cité des nuées
    "L'Ouragan a écarté le mur du cyclone comme on tient une porte. Au-dessus de l'œil, il n'y a plus ni roche ni orage. Il y a une ville.":
      "The Hurricane drew the wall of the cyclone aside the way one holds a door. Above the eye, there is no more rock and no more storm. There is a city.",
    // XIII. La Mer d'orages
    "Les griffons de la Matriarche vous ont porté jusqu'où l'air se déchire, et pas plus loin. Entre les aires et la cité, il y a une mer. Elle est faite de nuages noirs, et elle gronde.":
      "The Matriarch's griffins carried you to where the air tears apart, and no further. Between the eyries and the city, there is a sea. It is made of black clouds, and it growls.",
    "Depuis que le vent s'est tu, l'orage ne passe plus : il reste là, à tourner sur lui-même. Une flotte y vit, des coques ventrues pendues à des voiles rapiécées, qui pêche la foudre à la ligne et la garde en bocaux.":
      "Since the wind fell silent, the storm no longer passes: it stays there, turning on itself. A fleet lives in it, pot-bellied hulls hanging from patched sails, that fishes lightning with a line and keeps it in jars.",
    "Ces gens-là ne sont sur aucune ligne de votre Charte, et ils s'en portent très bien. Ils vous feront traverser si vous tenez debout sur un pont qui bouge. Ils ont une façon de le vérifier.":
      "These people are on no line of your Charter, and they are doing very well without it. They will take you across if you can stand on a deck that moves. They have a way of checking.",
    // XIV. L'Œil du cyclone
    "L'Amirale vous a déposé au pied d'un mur. Il monte plus haut que le regard, il tourne, et il est fait de tout l'orage du monde. Au milieu, il y a une porte de silence.":
      "The Admiral set you down at the foot of a wall. It rises higher than the eye can follow, it turns, and it is made of all the storm in the world. In the middle, there is a door of silence.",
    "Dans l'œil, rien ne bouge. Un palais de pierre pâle y flotte depuis toujours, et une cour y vit sans élever la voix : on dit qu'un mot trop fort suffirait à refermer le mur.":
      "In the eye, nothing moves. A palace of pale stone has always floated there, and a court lives in it without raising its voice: they say one word too loud would be enough to close the wall again.",
    "Ils gardent le dernier passage vers la cité. Ils ne vous le refuseront pas. Ils attendront simplement que vous vous lassiez, comme tout ce qui est entré ici avant vous.":
      "They keep the last way to the city. They will not refuse it to you. They will simply wait for you to tire, like everything that came in here before you.",
    "Des tours blanches posées sur les nuages, des ponts que rien ne porte, des girouettes qui ne tournent plus. C'est d'ici que partaient les vents du royaume.":
      "White towers set upon the clouds, bridges that nothing holds up, weather vanes that no longer turn. It is from here that the winds of the realm used to set out.",
    "Celui qui les retient siège sous la coupole. On dit qu'il a signé votre Charte il y a trois siècles, et que personne ne s'en est aperçu.":
      "The one who holds them back sits beneath the dome. They say he signed your Charter three centuries ago, and that nobody noticed.",
    // Epilogue III
    "L'Empereur des vents n'a rien signé. Il a passé le doigt sur le sillon, et il vous a regardé comme on regarde quelqu'un qui cherche ses lunettes avec ses lunettes sur le nez.":
      "The Emperor of the Winds signed nothing. He ran a finger along the furrow, and he looked at you the way one looks at somebody hunting for the spectacles on their own nose.",
    "Sa plume n'avait pas d'encre : le vent n'en laisse pas. Il y a trois siècles, il a gravé son nom à sec, personne n'a rien vu, et l'on a fait trois cents ans de lois sans lui. Vous avez frotté la ligne avec un peu de cendre. Le nom est apparu.":
      "His quill had no ink: the wind leaves none. Three centuries ago he scored his name dry, nobody saw a thing, and three hundred years of laws were made without him. You rubbed the line with a little ash. The name appeared.",
    "Le vent est rentré au royaume avant vous. Les moulins tournent, les voiles du Port franc sont pleines. La Charte porte cinq noms. Vous avez cherché une sixième ligne. Deux fois. Il n'y en a pas.":
      "The wind was back in the realm before you. The mills are turning, the sails of the Free Port are full. The Charter bears five names. You looked for a sixth line. Twice. There is none.",
    // Titles
    "Bergère du col": "Shepherdess of the Pass",
    "Guide de haute route": "High Road Guide",
    "Ermite du refuge": "Hermit of the Refuge",
    "Chasseresse des crêtes": "Huntress of the Ridges",
    "Gardien du col": "Warden of the Pass",
    "Apprenti fauconnier": "Apprentice Falconer",
    "Éclaireuse des aires": "Scout of the Eyries",
    "Chevaucheur de griffon": "Griffin Rider",
    "Garde de la Matriarche": "The Matriarch's Guard",
    "Matriarche des aires": "Matriarch of the Eyries",
    "Héraut des vents": "Herald of the Winds",
    "Mage d'orage": "Storm Mage",
    "Chevalier du ciel": "Knight of the Sky",
    "Oracle aux yeux bandés": "Blindfolded Oracle",
    "Empereur des vents": "Emperor of the Winds",
    // Lison
    "Mes chèvres ne montent plus au-dessus du refuge. Elles sentent quand l'air ne bouge pas. Vous voulez passer ? Jouez d'abord. J'ai tout mon temps, et elles aussi.":
      "My goats no longer climb above the refuge. They can tell when the air is not moving. You want to pass? Play first. I have all the time in the world, and so do they.",
    "Vous jouez mieux que mes chèvres, c'est déjà cela. Le guide est au dernier cairn. Il n'emmène plus personne depuis que le vent est tombé : il dit qu'un col sans vent, cela cache quelque chose.":
      "You play better than my goats, that is something. The guide is at the last cairn. He has taken nobody up since the wind dropped: he says a pass without wind is hiding something.",
    "Redescendez. Mes chèvres auraient vu ce coup-là.":
      "Go back down. My goats would have seen that move coming.",
    // Bastien
    "Trente ans que je passe ce col, et je ne l'avais jamais entendu se taire. Je n'encorde pas un inconnu. Montrez-moi comment vous posez vos pieds.":
      "Thirty years I have crossed this pass, and I had never heard it fall silent. I do not rope up with a stranger. Show me how you place your feet.",
    "Le pas est sûr. Je vous mène au refuge. L'ermite y garde une cloche qui sonnait toute seule les jours de grand vent. Elle n'a pas sonné depuis l'hiver, et il prétend savoir pourquoi.":
      "A sure step. I will take you to the refuge. The hermit keeps a bell there that rang by itself on days of high wind. It has not rung since winter, and he claims to know why.",
    "Vous glissez sur du plat. On redescend.":
      "You slip on level ground. We are going back down.",
    // Frère Anthelme
    "Le silence, je l'ai cherché quarante ans. Maintenant qu'il est là, il ne me plaît pas. Asseyez-vous, et jouons : c'est encore ce qui fait le moins de bruit.":
      "Silence: I sought it for forty years. Now that it is here, I do not care for it. Sit down, and let us play: it is still what makes the least noise.",
    "Ma cloche ne sonne plus parce qu'on a rappelé le vent, comme on rappelle un chien. Cela vient d'en haut, bien au-dessus du col. La chasseresse a vu des ailes sur les crêtes. Demandez-lui.":
      "My bell no longer rings because the wind was called back, the way one calls back a dog. It comes from above, well above the pass. The huntress has seen wings on the ridges. Ask her.",
    "Restez pour la nuit. Vous repartirez par où vous êtes venu.":
      "Stay the night. You will leave the way you came.",
    // Sabine
    "Je ne tire pas sur ce qui a un visage. Ceux des crêtes en ont un, et des ailes avec. Ils nous observent depuis l'hiver. Voyons si vous méritez que je vous dise d'où.":
      "I do not shoot at anything with a face. Those on the ridges have one, and wings to go with it. They have been watching us since winter. Let us see whether you deserve to be told from where.",
    "Bien visé. Ils nichent sur la grande falaise, de l'autre côté du col. Mais le col a un gardien, et sa consigne est plus vieille que lui : ne laisser monter personne du royaume.":
      "Well aimed. They nest on the great cliff, on the far side of the pass. But the pass has a warden, and his orders are older than he is: let no one from the realm go up.",
    "Manqué. Sur les crêtes, on ne tire qu'une fois.":
      "Missed. On the ridges, you only shoot once.",
    // Guilhem
    "Ma consigne a trois cents ans : personne d'en bas ne monte. On ne m'a jamais dit pourquoi, et je ne l'ai jamais demandé. Vous voulez passer ? Il faudra me passer dessus.":
      "My orders are three hundred years old: nobody from below goes up. I was never told why, and I never asked. You want to pass? You will have to go through me.",
    "Trois cents ans de consigne, et il suffisait de perdre. Passez. Dites-leur là-haut que le col est ouvert. Ils ne vous croiront pas : ce sont eux qui l'ont fait fermer.":
      "Three hundred years of orders, and all it took was losing. Pass. Tell them up there that the pass is open. They will not believe you: they are the ones who had it closed.",
    "La consigne tient. Bonne descente.":
      "The orders stand. Safe journey down.",
    // Ilan
    "Mon faucon ne monte plus plus haut que moi. Sans vent, il se fatigue. Vous êtes le premier d'en bas que je vois de près. Vous savez jouer, au moins ?":
      "My falcon no longer climbs higher than I do. Without wind, he tires. You are the first from below I have seen up close. Can you play, at least?",
    "Vous savez. Ne le dites pas trop fort : ici, on apprend que ceux d'en bas ne savent rien faire sans nous marcher dessus. L'éclaireuse vous suit depuis le col. Elle est juste au-dessus.":
      "You can. Do not say it too loudly: here we are taught that those from below can do nothing without trampling on us. The scout has followed you since the pass. She is right above.",
    "Alors c'est vrai, ce qu'on dit de ceux d'en bas.":
      "So it is true, what they say about those from below.",
    // Kestra
    "Je t'ai vu monter. Tu souffles fort, tu regardes tes pieds, tu ne lèves jamais la tête. Tout ton royaume est comme toi. Joue, que je voie si tu sais lever les yeux du Plateau.":
      "I watched you climb. You pant, you stare at your feet, you never lift your head. Your whole realm is like you. Play, so I can see whether you know how to raise your eyes from the Board.",
    "Tu as levé les yeux. Tes moulins, tes tours, tes cheminées : tout cela est planté dans notre ciel, et personne n'a rien demandé. Le chevaucheur te dira ce qu'il en coûte, de voler chez vous.":
      "You raised your eyes. Your mills, your towers, your chimneys: all of it is planted in our sky, and nobody asked. The rider will tell you what it costs to fly over your lands.",
    "Redescends. Et regarde où tu mets les pieds.":
      "Go back down. And watch where you put your feet.",
    // Aubin
    "Je suis né en bas, comme vous. Je suis monté il y a vingt ans, et je ne suis jamais redescendu. Avant de vous dire pourquoi, je veux voir si vous jouez comme eux ou comme nous.":
      "I was born below, like you. I came up twenty years ago, and I never went back down. Before I tell you why, I want to see whether you play like them or like us.",
    "Comme nous. En bas, on tire les griffons pour leurs plumes, et la loi n'en dit rien : elle s'arrête à la hauteur des toits. Voilà ce qu'ils reprochent à votre Charte. Le garde vous barrera la passerelle de la Matriarche.":
      "Like us. Down below, griffins are shot for their feathers, and the law says nothing about it: it stops at the height of the rooftops. That is what they hold against your Charter. The guard will bar the Matriarch's walkway to you.",
    "Comme eux. Je m'en doutais.":
      "Like them. I thought as much.",
    // Altaïr
    "Halte. Nul ne voit la Matriarche sans avoir déposé ses armes et gagné sa partie. Des armes, vous n'en avez pas. Reste la partie.":
      "Halt. No one sees the Matriarch without laying down their arms and winning their match. Arms you have none. That leaves the match.",
    "Passez. Elle sait déjà que vous êtes là : rien ne monte ici sans qu'elle le sache. Un conseil : ne lui parlez pas de signature. Elle a son avis là-dessus.":
      "Pass. She already knows you are here: nothing comes up without her knowing. A word of advice: do not speak to her of a signature. She has her views on that.",
    "La passerelle est fermée. Elle l'était avant vous.":
      "The walkway is closed. It was closed before you came.",
    // Aëlle
    "Une signature ? Petit, la nôtre est sur ta Charte depuis trois cents ans. Vous ne l'avez jamais vue, alors vous avez fait vos lois comme si le ciel était vide. Montre-moi que tu regardes mieux que tes pères.":
      "A signature? Little one, ours has been on your Charter for three hundred years. You never saw it, so you made your laws as though the sky were empty. Show me that you look harder than your fathers did.",
    "Tu regardes. Ce n'est pas moi qui ai rappelé le vent : je n'ai pas ce pouvoir. Il est plus haut, dans la cité, chez celui qui a signé pour nous tous. Mes griffons te porteront jusqu'aux orages, pas plus loin. Ne regarde pas en bas.":
      "You do look. It was not I who called back the wind: I have no such power. It lies higher, in the city, with the one who signed for us all. My griffins will carry you as far as the storms, no further. Do not look down.",
    "Tu ne vois pas plus loin que ton Plateau. Redescends leur dire que le ciel n'est pas vide.":
      "You see no further than your Board. Go back down and tell them the sky is not empty.",
    // Zéphine
    "Bienvenue dans la cité, visiteur d'en bas. Vous êtes le premier en trois siècles : le protocole n'a rien prévu. À défaut, on joue. Cela, c'est dans le protocole.":
      "Welcome to the city, visitor from below. You are the first in three centuries: protocol has made no provision. Failing that, we play. That much is in the protocol.",
    "Le protocole est satisfait. Je vous annoncerai, mais il faut traverser la tour des orages, et le mage n'a plus rien à faire depuis que les vents sont rentrés. Il s'ennuie. C'est dangereux.":
      "Protocol is satisfied. I shall announce you, but you must cross the tower of storms, and the mage has had nothing to do since the winds came home. He is bored. That is dangerous.",
    "Le protocole prévoit que vous redescendiez. Par l'escalier, de préférence.":
      "Protocol provides that you go back down. By the stairs, preferably.",
    // Fulbert
    "Quarante vents enfermés dans une tour, et l'on me demande de les surveiller. Moi qui les lâchais ! Distrayez-moi, ou je vous essaie un grain sur la tête.":
      "Forty winds shut in a tower, and I am asked to watch over them. I, who used to let them loose! Amuse me, or I shall try a squall out on your head.",
    "Enfin quelqu'un qui me résiste. L'Empereur ne les retient pas par colère, vous savez. Il attend qu'en bas quelqu'un se demande où est passé le vent, et monte poser la question. Vous y avez mis le temps. Le chevalier garde le grand pont.":
      "At last, someone who stands up to me. The Emperor is not holding them back out of anger, you know. He is waiting for someone below to wonder where the wind went, and to come up and ask. You took your time. The knight guards the great bridge.",
    "Trop facile. Je retourne compter mes vents.":
      "Too easy. I am going back to counting my winds.",
    // Séraphin
    "Je garde le pont de la coupole. Je ne juge pas ceux qui le passent, je les pèse. Le pont ne porte que ceux qui tiennent debout par eux-mêmes.":
      "I guard the bridge to the dome. I do not judge those who cross it, I weigh them. The bridge bears only those who stand on their own.",
    "Vous tenez debout. Avant la coupole, il y a l'Oracle. Elle ne voit pas, et c'est pour cela qu'on l'écoute : elle a lu votre Charte du bout des doigts, il y a longtemps.":
      "You stand. Before the dome, there is the Oracle. She does not see, and that is why she is listened to: she read your Charter with her fingertips, long ago.",
    "Trop léger. Le pont ne vous aurait pas porté.":
      "Too light. The bridge would not have borne you.",
    // Sibylle
    "Approchez. J'ai lu votre Charte avec les doigts, il y a bien longtemps. Il y a cinq noms dessus. Vos yeux n'en trouvent que quatre. Jouons : je veux savoir si vous êtes de ceux qui cherchent.":
      "Come closer. I read your Charter with my fingers, a very long time ago. There are five names on it. Your eyes find only four. Let us play: I want to know whether you are one of those who search.",
    "Vous cherchez. Alors écoutez : ne lui demandez pas de signer. Il l'a fait. Demandez-lui plutôt comment on lit ce qu'il a écrit. Aucun de vos rois n'a pensé à le lui demander.":
      "You search. Then listen: do not ask him to sign. He has. Ask him instead how one reads what he wrote. None of your kings ever thought to ask him.",
    "Vous regardez sans chercher. Comme les autres.":
      "You look without searching. Like the others.",
    // Hélian
    "Trois siècles. J'ai signé le premier, avant vos rois et avant tous les autres. Personne n'a su lire mon nom, alors personne ne m'a compté. Vous venez me tendre une plume ? J'ai la mienne. Jouons d'abord.":
      "Three centuries. I signed first, before your kings and before all the others. Nobody could read my name, so nobody counted me. You come to hold out a quill? I have my own. Let us play first.",
    "Bien joué, gardien. Rangez votre plume : je n'ai rien à signer. Donnez-moi ce livre, et un peu de cendre. Je vais vous montrer ce que vous avez sous les yeux depuis trois cents ans.":
      "Well played, keeper. Put your quill away: I have nothing to sign. Give me that book, and a little ash. I am going to show you what has been in front of your eyes for three hundred years.",
    "Redescendez. Le vent reviendra quand quelqu'un saura lire.":
      "Go back down. The wind will return when somebody learns to read.",
    // Chapters XIII and XIV: titles
    "Mousse de la flotte": "Cabin Boy of the Fleet",
    "Roi de l'œil": "King of the Eye",
    "Frère Côme": "Brother Côme",
    // Malo
    "Un passager ! On n'en a jamais eu. Le règlement dit qu'on ne monte à bord qu'en sachant faire un nœud ou gagner une partie. Vous savez faire un nœud ?":
      "A passenger! We have never had one. The rules say nobody comes aboard without knowing how to tie a knot or win a match. Can you tie a knot?",
    "Moi non plus, je ne sais pas faire les nœuds. Montez. Le vieux Tanguy pêche à la proue : ne lui parlez pas pendant qu'il a une touche. La dernière fois, c'est le mât qui a pris.":
      "I cannot tie knots either. Come aboard. Old Tanguy is fishing at the bow: do not speak to him while he has a bite. Last time, it was the mast that got it.",
    "Pas de nœud, pas de partie. Vous restez sur le ponton.":
      "No knot, no match. You stay on the pontoon.",
    // Tanguy
    "Chut. Ça mord. Depuis que le vent est tombé, la foudre ne court plus : elle dort au fond des nuages, et il faut aller la chercher. Asseyez-vous, et jouez sans faire de bruit.":
      "Hush. I have a bite. Since the wind dropped, lightning no longer runs: it sleeps at the bottom of the clouds, and one has to go and fetch it. Sit down, and play without a sound.",
    "Belle prise. Tenez, un bocal : ça éclaire, et ça ne se signe pas. Vos lois s'arrêtent aux toits, celles des aires aux falaises. Ici, il n'y en a aucune, et la flotte marche au tambour. Allez voir Brunehaut.":
      "A fine catch. Here, a jar: it gives light, and it cannot be signed. Your laws stop at the rooftops, those of the eyries at the cliffs. Here there are none, and the fleet moves to the drum. Go and see Brunehaut.",
    "Vous avez fait fuir l'éclair. Et vous avez perdu, en plus.":
      "You scared the lightning away. And you lost, on top of it.",
    // Brunehaut
    "Sans vent, la flotte n'avance qu'à la rame, et les rames suivent mon tambour. Si je m'arrête pour vous, quarante coques s'arrêtent. Alors jouez vite, et jouez bien.":
      "With no wind, the fleet only moves by oar, and the oars follow my drum. If I stop for you, forty hulls stop. So play fast, and play well.",
    "Vous tenez la cadence. Je vais vous dire ce que personne ne dit ici : on dérive. L'orage tourne autour d'un œil, et chaque jour il nous en rapproche. Corvin prétend connaître la passe. Corvin prétend beaucoup.":
      "You keep the beat. I will tell you what nobody says here: we are drifting. The storm turns around an eye, and every day it brings us closer. Corvin claims he knows the channel. Corvin claims a great deal.",
    "À contretemps du début à la fin. Qu'on le débarque.":
      "Off the beat from start to finish. Put this one ashore.",
    // Corvin
    "La Garde de la Charte ! J'ai été hors la loi dans trois royaumes, et voilà la loi qui monte jusqu'à moi. Je suis flatté. Défendez-vous.":
      "The Guard of the Charter! I have been an outlaw in three kingdoms, and here is the law climbing all the way up to me. I am flattered. Defend yourself.",
    "Touché. Je connais la passe de l'œil, c'est vrai : j'y ai laissé un navire. On n'y entre qu'avec le pavillon de l'Amirale, et elle ne le prête pas à ceux qui lui font perdre son temps. Elle a déjà sa longue-vue sur vous.":
      "A hit. I do know the channel of the eye, it is true: I left a ship there. Nobody enters it without the Admiral's flag, and she does not lend it to those who waste her time. She already has her spyglass on you.",
    "La loi a encore du chemin à faire avant de m'attraper.":
      "The law still has some way to go before it catches me.",
    // Armelle
    "Quarante navires, pas une ligne sur votre parchemin, et trois siècles sans personne pour nous dire où jeter l'ancre. Donnez-moi une raison de risquer ma flotte dans la passe pour quelqu'un qui est venu à pied.":
      "Forty ships, not one line on your parchment, and three centuries with nobody to tell us where to drop anchor. Give me a reason to risk my fleet in the channel for someone who came on foot.",
    "Voilà une raison. Je ne veux pas de ligne sur votre Charte : je veux le vent. Rendez-le-nous, et la flotte vous devra une traversée. Tenez-vous au bastingage. Et dans l'œil, ne criez pas.":
      "That is a reason. I want no line on your Charter: I want the wind. Give it back to us, and the fleet will owe you a crossing. Hold on to the rail. And in the eye, do not shout.",
    "La flotte ne bouge pas pour si peu. Qu'on le ramène aux aires.":
      "The fleet does not move for so little. Take this one back to the eyries.",
    // Frère Côme
    "Parlez bas. Ici, c'est le silence qui tient le mur debout. Je sonne cette cloche une fois l'an, et encore, je la retiens. Si vous devez jouer, posez vos cartes doucement.":
      "Speak low. Here, it is the silence that keeps the wall standing. I ring this bell once a year, and even then I hold it back. If you must play, lay your cards down gently.",
    "Vous jouez sans bruit. C'est rare, chez ceux qui viennent de l'orage. Montez au palais. La tisseuse voudra prendre votre mesure : elle le fait à tous ceux qui passent, et il n'en passe jamais.":
      "You play without a sound. That is rare, among those who come from the storm. Go up to the palace. The weaver will want to take your measure: she does it to everyone who passes, and nobody ever passes.",
    "Trop de bruit. Le mur a frémi. Sortez comme vous êtes entré.":
      "Too much noise. The wall shivered. Leave the way you came in.",
    // Nolwenn
    "Ne bougez pas. Je file ce qu'il reste de vent : un souffle par jour, quand il y en a. J'en fais les voiles de la cité. Jouons pendant que je vous regarde, mes mains savent travailler seules.":
      "Do not move. I spin what is left of the wind: one breath a day, when there is any. I make the sails of the city with it. Let us play while I look at you, my hands know how to work alone.",
    "Vous êtes cousu plus serré que je ne pensais. Prenez ce fil. Le géant barre l'escalier : il est fait de la grêle de mille orages, et il ne fond pas. Il s'ennuie. Ne le prenez pas de front.":
      "You are stitched tighter than I thought. Take this thread. The giant bars the stairs: he is made of the hail of a thousand storms, and he does not melt. He is bored. Do not take him head-on.",
    "Un fil a cassé. C'était le vôtre.":
      "A thread snapped. It was yours.",
    // Grésil
    "Petit. Chaud. Tu fais fondre mes marches. Reste là. Joue. Si tu gagnes, je me pousse. Si tu perds, tu attends l'hiver avec moi.":
      "Small. Warm. You are melting my steps. Stay there. Play. If you win, I move aside. If you lose, you wait for winter with me.",
    "Tu gagnes. Je me pousse. Là-haut, il y a celle qui danse. Elle ne s'arrête jamais. Le jour où elle s'arrête, le mur tombe. Ne la fais pas s'arrêter.":
      "You win. I move aside. Up there is the one who dances. She never stops. The day she stops, the wall falls. Do not make her stop.",
    "Tu perds. Assieds-toi. L'hiver vient dans longtemps.":
      "You lose. Sit down. Winter comes in a long while.",
    // Zéline
    "Je tourne, et le cyclone tourne avec moi : c'est le métier. Je ne peux pas m'arrêter pour jouer. Jouons donc en tournant. Suivez, si vous pouvez.":
      "I turn, and the cyclone turns with me: that is the job. I cannot stop to play. So let us play while turning. Keep up, if you can.",
    "Vous avez suivi. Personne ne suit. Il vous attend dans l'amphithéâtre, celui que les marins appellent l'Ouragan. Ne vous fiez pas au nom : c'est l'être le plus calme que je connaisse. C'est bien ce qui inquiète.":
      "You kept up. Nobody keeps up. He is waiting for you in the amphitheatre, the one the sailors call the Hurricane. Do not trust the name: he is the calmest being I know. That is the worrying part.",
    "Vous avez le tournis. Asseyez-vous, cela passe en un siècle ou deux.":
      "Your head is spinning. Sit down, it passes in a century or two.",
    // L'Ouragan
    "Asseyez-vous. Tout l'orage du monde tourne autour de ce siège, et il n'a jamais osé y entrer. Je garde la porte de la cité depuis que l'Empereur a rappelé ses vents. Je ne vous combattrai pas. J'attendrai. Voyons lequel de nous deux se lasse.":
      "Sit down. All the storm in the world turns around this seat, and it has never dared come in. I have kept the door of the city since the Emperor called back his winds. I will not fight you. I will wait. Let us see which of us tires.",
    "Vous ne vous êtes pas lassé. C'est donc vous qu'il attend. Je vais ouvrir le mur, une fois, le temps de passer. Dites à l'Empereur que l'œil a tenu. Il ne répondra pas, mais il aime qu'on le lui dise.":
      "You did not tire. So you are the one he is waiting for. I will open the wall, once, long enough to pass. Tell the Emperor the eye held. He will not answer, but he likes to be told.",
    "Vous vous êtes lassé le premier. Tous se lassent. Le mur reste fermé.":
      "You tired first. Everyone tires. The wall stays closed.",
  },
  patterns: [
    // What an opponent says on the game-over screen, between quotation marks
    // (the line itself is one of the entries above).
    ["^« ([^«»]+) »$", "\"$t1\""],
  ],
}
