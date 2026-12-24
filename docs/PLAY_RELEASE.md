# Publier sur le Play Store automatiquement (Gradle Play Publisher)

Le workflow `.github/workflows/android-release.yml` build l'AAB signe et le
publie sur le Play Store via l'API Play Developer, **sans upload manuel au Play
Console**. Il est **manuel** (onglet Actions > "Android release (Play)" > Run
workflow), piste `internal` par defaut. Toute mise a jour de l'application installee
passe par un build store : il n'y a pas de mise a jour a chaud (OtaKit a ete
retire du projet).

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
4. **Secrets GitHub** (Settings > Secrets and variables > Actions) :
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
