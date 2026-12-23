# Mises a jour OTA (OtaKit) — mettre a jour l'app sans revalidation Google

Objectif : une seule app validee par Google suffit ; ensuite chaque modification
poussee sur `main` atteint les utilisateurs natifs **sans** nouvelle soumission
au Play Store / App Store.

## Comment ca marche

- Le shell natif (plugins : push/FCM, Google Sign-In, haptics, notifications…)
  ne change QUE via un vrai build store, comme avant.
- Le contenu web embarque (`dist/`) est servi par OtaKit
  (`@otakit/capacitor-updater`). A chaque push sur `main`, le workflow
  `.github/workflows/ota.yml` rebuild `dist/` et publie un nouveau bundle.
- Sur l'appareil, OtaKit telecharge le bundle en arriere-plan et l'applique au
  **prochain demarrage a froid** de l'app. `initOta()` (src/ota.js, appele dans
  src/main.jsx) appelle `notifyAppReady()` pour confirmer que le bundle a demarre
  correctement (sinon OtaKit revient automatiquement au bundle precedent).
- Le build web Netlify (PWA) reste independant et continue a se mettre a jour via
  le service worker (voir src/main.jsx).

## Mise en place (a faire une fois)

1. Creer un compte sur https://www.otakit.app (offre gratuite jusqu'a
   5 000 updates/mois ; l'auto-hebergement MIT est aussi possible).
2. Creer une application dans le tableau de bord OtaKit et recuperer son
   **App ID**.
3. Renseigner cet App ID dans `capacitor.config.json` :
   `plugins.OtaKit.appId` (remplacer `REMPLACER_PAR_VOTRE_OTAKIT_APP_ID`).
4. Generer un **token CI** dans OtaKit et l'ajouter en secret GitHub :
   `Settings > Secrets and variables > Actions > New repository secret`,
   nom `OTAKIT_TOKEN`.
5. Construire **une fois** l'app avec le plugin OtaKit inclus et la publier
   normalement sur le Play Store (et l'App Store si besoin) :
   `npm run cap:sync` puis build/signature/soumission habituels. C'est la seule
   validation Google necessaire.

A partir de la, chaque push sur `main` publie un bundle OTA automatiquement.

## Compatibilite des versions (important)

OtaKit ne doit livrer en OTA que des changements **web** compatibles avec le
shell natif deja installe. Si un changement touche le natif (ajout/maj d'un
plugin Capacitor, permission Android, config native), il faut un **nouveau build
store** — et demarrer une nouvelle ligne OTA via `runtimeVersion` dans
`capacitor.config.json` (`plugins.OtaKit.runtimeVersion`), afin que les anciens
binaires ne recoivent pas un bundle qui attend un plugin qu'ils n'ont pas.

Regle simple : bump `runtimeVersion` a chaque fois que vous soumettez un nouveau
build store contenant des changements natifs.

## Publier manuellement (optionnel)

```bash
npm install -g @otakit/cli
export OTAKIT_TOKEN=...   # ou set OTAKIT_TOKEN=... sous Windows
npm run build
otakit upload --release production
```

Canal de test : `otakit upload --release beta`.

---

# Publier sur le Play Store automatiquement (Gradle Play Publisher)

Le workflow `.github/workflows/android-release.yml` build l'AAB signe et le
publie sur le Play Store via l'API Play Developer, **sans upload manuel au Play
Console**. Il est **manuel** (onglet Actions > "Android release (Play)" > Run
workflow), piste `internal` par defaut. Les mises a jour web courantes passent
par l'OTA ; ce workflow ne sert qu'a la soumission store initiale et aux futurs
builds natifs.

L'outil ne se connecte jamais de maniere interactive : c'est un **compte de
service** Google (cle JSON) qui porte le droit de publier. Rien ne remplace donc
les etapes de consentement/credentials ci-dessous — elles restent a faire une
fois, par le proprietaire du compte.

## Prerequis (une fois)

1. **Compte de service** : dans Google Cloud Console (projet lie au Play
   Console), creer un service account et generer une **cle JSON**.
2. **Lier au Play Console** : Play Console > Users and permissions (ou Setup >
   API access) > inviter le compte de service et lui donner la permission de
   **gerer les releases** (au moins sur la piste visee).
3. **Accepter** l'accord Play Developer / les conditions API (consentement
   humain, non automatisable).
4. **App ID OtaKit** renseigne dans `capacitor.config.json` AVANT ce build
   (sinon l'OTA serait mort dans le binaire publie — cf. plus haut).
5. **Secrets GitHub** (Settings > Secrets and variables > Actions) :
   - `PLAY_SERVICE_ACCOUNT_JSON` : contenu complet du JSON du compte de service.
   - `ANDROID_KEYSTORE_BASE64` : le keystore de signature encode base64
     (`base64 -w0 android.keystore` sous Linux, ou `[Convert]::ToBase64String([IO.File]::ReadAllBytes("android.keystore"))` en PowerShell).
   - `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS`, `ANDROID_KEY_PASSWORD`.
   - `ANDROID_KEYSTORE_TYPE` : optionnel (`JKS` ou `PKCS12`) si la signature
     echoue sur une erreur DerInputStream/ASN.1.

   Le keystore DOIT etre celui deja utilise pour la fiche publiee
   `com.linereve.chartalogica.twa` (une cle differente = app differente pour
   Google). Si l'app utilise Play App Signing, c'est la cle d'upload.

## A chaque release store

- Onglet **Actions** > **Android release (Play)** > **Run workflow**, choisir la
  piste (`internal` par defaut). Le workflow build, signe et televerse l'AAB ; le
  `versionCode` est auto-incremente (`18 + numero de run`) pour eviter les
  collisions.
- La release apparait dans le Play Console sur la piste choisie. La **promotion**
  vers `production` se fait depuis le Play Console (ou en relancant le workflow
  avec `track = production`).

## Limite importante

Seul le proprietaire du compte fait les etapes 1 a 3 et le tout premier accord.
Une fois le compte de service en place, les releases suivantes partent du CI sans
intervention au Play Console.
