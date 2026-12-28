# Kit média Google Ads de Charta Logica

Tout est fabriqué à partir des images du jeu par `scripts/ads-kit.py` (puis `scripts/ads-kit-render.mjs` pour les versions fixes). Ouvrez `apercu.html` dans un navigateur pour voir toutes les annonces jouer.

## Contenu

| Dossier | Ce que c'est | Où l'utiliser dans Google Ads |
|---|---|---|
| `display/fr`, `display/en` | 9 bannières HTML5 animées par langue, un dossier et un `.zip` chacune | Campagne display, « Importer des annonces display » : on importe le `.zip` |
| `static/fr`, `static/en` | La même bannière en image fixe (JPEG, 150 Ko au plus) | Annonce illustrée, ou image d'une annonce display responsive |
| `app/` | Un élément HTML5 plein écran par langue (portrait et paysage), jouable : on touche son régiment deux fois, l'adversaire tombe, le bouton mène à la fiche du jeu | Campagne pour applications, composants de l'annonce, « HTML5 » : on importe le `.zip` |

Formats des bannières : 300x250, 336x280, 300x600, 160x600, 728x90, 970x250, 320x100, 320x50, 468x60.

Déroulé d'une bannière (environ 8 secondes, jouée une fois, puis le bouton bat cinq fois et tout s'arrête, bien avant la limite de 30 secondes) : le titre, un régiment posé, un adversaire en face, deux attaques, l'adversaire détruit, trois cartes de la collection, le bouton. Les deux plus petits formats (320x50, 468x60) font défiler les trois phrases sans le duel ou avec un duel réduit.

Textes : « Jeu de cartes tactique », « Posez vos régiments », « Attaquez. Encerclez. », « Campagne, IA et duels en ligne », bouton « Jouer maintenant » (« Jouer » sur les petits formats). En anglais : « Tactical card game », « Place your regiments », « Attack. Encircle. », « Campaign, AI and online duels », « Play now ». Ils se changent dans `TEXT`, en tête de `scripts/ads-kit.py`.

## Ce que Google demande, et ce que le kit respecte

Bannières display importées (aide Google Ads, « Spécifications des annonces display importées ») :

- un `.zip` de 600 Ko au plus et de 40 fichiers au plus : la plus lourde fait 199 Ko et 8 fichiers ;
- HTML, CSS, JS, GIF, PNG, JPG ou SVG seulement : les images sont des JPEG (pas de WebP) ;
- la balise `<meta name="ad.size" content="width=...,height=...">`, un `<!DOCTYPE html>`, des balises toutes fermées explicitement ;
- des chemins relatifs, aucun stockage local, et pour seule référence extérieure Google Fonts (la police Cinzel, celle du jeu) ;
- pas de gestion du clic dans la bannière : l'URL finale se règle dans Google Ads, qui rend l'annonce cliquable.

Élément HTML5 d'une campagne pour applications (aide Google Ads, « À propos des annonces HTML5/jouables pour les campagnes pour applications ») :

- un `.zip` de 5 Mo au plus (392 Ko ici), `<meta name="ad.orientation" content="portrait,landscape">` ;
- la sortie par `ExitApi.exit()` (le script `exitapi.js` de Google est chargé dans la page) : c'est le bouton « Installer le jeu » ;
- jusqu'à 20 `.zip` par groupe d'annonces.

## À savoir avant d'importer

- **L'import de bannières HTML5 n'est pas ouvert à tous les comptes.** Google le réserve aux comptes ouverts depuis plus de 90 jours, qui ont dépensé plus de 9 000 USD au total et dont l'historique est sans infraction, sur demande. Un compte neuf utilisera donc les images de `static/` (annonces illustrées ou annonces display responsives). L'élément HTML5 des campagnes pour applications, lui, n'a pas cette condition dans la page d'aide.
- Le kit a été vérifié dans Chrome (aucune erreur, aucun texte qui déborde, le petit jeu joué jusqu'au bout dans les deux sens). Il n'a pas été importé dans un compte Google Ads ni passé au validateur HTML5 de Google (lien dans la page d'aide) : c'est la première chose à faire avec un `.zip`.
- Hors de Google Ads, le bouton de l'élément pour applications ne mène nulle part : `ExitApi` n'existe que dans l'environnement de l'annonce.

## Refaire le kit

```
python -I scripts/ads-kit.py resources/ads
node scripts/ads-kit-render.mjs resources/ads
```

Les positions de chaque format sont dans `SIZES`, les images des cartes dans `PICS`. Un nouveau format est une ligne de `SIZES` (parmi ceux que Google accepte).
