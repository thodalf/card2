// English dictionary, part "campaign" (see ../i18n.js for what a key is).
// The texts of src/campaign.js: the story (chapters, epilogue), what the 35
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
  },
  patterns: [
    // What an opponent says on the game-over screen, between quotation marks
    // (the line itself is one of the entries above).
    ["^« ([^«»]+) »$", "\"$t1\""],
  ],
}
