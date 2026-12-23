# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```
npm run dev         # Vite dev server
npm run build       # production build to dist/
npm run preview     # preview the production build locally
npm run cap:sync    # vite build + npx cap sync (copies dist/ into android/, ios/)
npm run cap:android # cap:sync + opens the native project in Android Studio
npm run cap:ios     # cap:sync + opens the native project in Xcode (macOS only)
```

There is no lint or test script configured beyond the ones above.

Firebase is optional at runtime: `src/firebase.js` wraps all calls in `if (!db)`/`if (!auth)` guards, so the app degrades gracefully (local-only, no auth) when `VITE_FIREBASE_*` env vars are absent. Required vars (see `.env.local`, gitignored — was previously committed with placeholder values only, now untracked; production values live in Netlify's env var settings): `VITE_FIREBASE_API_KEY`, `VITE_FIREBASE_AUTH_DOMAIN`, `VITE_FIREBASE_DATABASE_URL`, `VITE_FIREBASE_PROJECT_ID`, `VITE_FIREBASE_STORAGE_BUCKET`, `VITE_FIREBASE_MESSAGING_SENDER_ID`, `VITE_FIREBASE_APP_ID`.

A native Android/iOS build additionally needs (none of these are used by the Netlify web build, so none are committed): `android/app/google-services.json` and `android/keystore.properties` (from `android/keystore.properties.example`) for Android; `ios/App/App/GoogleService-Info.plist` for iOS; a real `projectId` in `.firebaserc` and an Apple APNs auth key uploaded to Firebase Console for iOS push specifically.

Deploy target is Netlify (`netlify.toml`): builds with `npm run build`, publishes `dist`, SPA fallback redirect to `/index.html`.

`database.rules.json` is the recommended Firebase Realtime Database security ruleset (not auto-deployed — paste into Firebase Console → Realtime Database → Rules, or deploy via the Firebase CLI). It's the actual access-control enforcement layer: everything in `firebase.js` assumes these rules (or equivalent) are live, since client code alone can't stop a direct SDK/REST call from bypassing app-level checks.

### Native apps (Capacitor) and push notifications

Android and iOS are packaged with **Capacitor** (`capacitor.config.json`, `android/`, `ios/`), replacing the previous Bubblewrap/TWA setup — Capacitor bundles `dist/` into the native binary at build time (not a live URL wrapper like the old TWA). The Android `applicationId` (`com.linereve.chartalogica.twa`) and signing keystore are carried over unchanged from the previously-published TWA listing so Play Store treats new uploads as updates, not a new app — see `android/keystore.properties.example`.

**OTA live updates (OtaKit):** content-only changes (the bundled `dist/`) now reach installed native users without a new store review. `@otakit/capacitor-updater` (config in `capacitor.config.json` under `plugins.OtaKit`, `src/ota.js` calls `notifyAppReady()` on native) downloads a new web bundle in the background and applies it on the next cold launch; `.github/workflows/ota.yml` publishes a bundle (`otakit upload --release production`, needs the `OTAKIT_TOKEN` GitHub secret) on every push to `main`. Only the web layer updates OTA — any native change (new Capacitor plugin, Android permission, native config) still needs a store build, and should bump `plugins.OtaKit.runtimeVersion` to start a fresh OTA line. Full setup/one-time steps in `docs/OTA.md`.

Push notifications piggyback on the existing in-app mailbox rather than replacing it: every `pushNotification(uid, payload)` call in `src/firebase.js`/`src/App.jsx` still writes to `notifications/{uid}` as before, and a Firebase Cloud Function (`functions/index.js`, `sendPushOnNotification`) triggers on that same write to additionally fan out an FCM push to every token in `fcmTokens/{uid}` (registered by `src/push.js`'s `initPush()`, called once a user logs in). `src/push.js` is a no-op on web/PWA (`Capacitor.isNativePlatform()` guards every call), so browser users keep the unchanged in-app bell/dropdown. Cloud Functions require their own deploy (`firebase deploy --only functions`, needs the Blaze billing plan and a real `projectId` in `.firebaserc`) — this is the one place in the project where RTDB writes now do trigger server-side code, an exception to the "no server functions available in RTDB" limitation noted below for the game/matchmaking logic.

## Architecture

"Charta Logica" is a 2-player tactical card game (5×5 board, Triple-Triad-style cardinal combat) built as a single-page React app with **no router and almost no component files** — nearly the entire app lives in `src/App.jsx` (~5400 lines), organized top-to-bottom by banner comments (`// ═══ SECTION ═══`) rather than split into modules:

1. **CONSTANTS / CARD GENERATION / DECK BUILDER** — board geometry, random deck/card generators, `localStorage`-backed deck persistence (`tacticalcards_decks`).
2. **CARD COLLECTION & BOOSTER PACKS** — daily booster pack opening with rarity rolls (`common`/`uncommon`/`rare`/`legendary`), 24h cooldown tracked in `localStorage`.
3. **POWER DECK** — the four special-action cards (`buff`, `recall`, `switch`, `block`) and their board-mutation logic (`applyPowerAction`).
4. **GAME STATE** — `newGame`, scoring (`playerPts`, `cardCount`), win check (`checkWin`).
5. **COMBAT** — `doAttack`/`getContactKeys`: adjacent-cell value subtraction combat, a card dies when any face value goes negative.
6. **SOUND / MUSIC** — procedural WebAudio SFX and an arpeggiated ambient music loop (no audio files for SFX; `public/musiques/*.mp3` for background tracks).
7. **AI** — what the Player 2 bot plays is decided in `src/aiEngine.js` (see below); `App.jsx` only keeps the part that touches the real game state: `applyAIActionDirect` (applies the action the engine returns), `soundForAIAction`, the personalities list and the AI loop in `App`.
8. **Screen components** — `CardFace`, `Cell`, `PowerBar`, `GameScreen`, `MenuScreen`, `RulesScreen`, `DeckBuilderScreen`, `BoosterScreen`, `AccountScreen`, `OnlineLobbyScreen`, `GameOverScreen`. All screens live in this one file.
9. **`App` (default export)** — the entire app is one `screen` state string (`'menu'|'rules'|'deckbuilder'|'booster'|'deckselect'|'account'|'online'|'game'|'gameover'`) switched in a single JSX return; no react-router.

`src/firebase.js` is the only other real module: Firebase Realtime Database + Auth wrapper (auth, decks/collection/stats sync, and the online-multiplayer room/matchmaking protocol). Key things to know if touching it:
- **Room state serialization**: RTDB can't store `null` array entries or sparse arrays, so `serializeBoard`/`deserializeBoard` round-trip empty cells through the sentinel string `'__null__'`.
- **Matchmaking** is a single shared `matchmaking/waiting` slot plus a per-player `matchmaking/results/{id}` mailbox, coordinated with a `runTransaction` (no server functions available in RTDB) — first arrival waits, second arrival atomically claims the slot and becomes host.
- Local persistence (decks/collection/last-booster-time, all in `localStorage`) is the source of truth when logged out; on login it's merged with cloud data by id (`mergeById` in `App.jsx`) rather than one side overwriting the other.

**Board animations** have a single source: `actionAnim(game, action)` in `App.jsx` builds the animation descriptor from the PRE-action state (cells `{r,c,anim,dur}` plus `from`/`dir`/`rot`/`dmg`/`ghost`), for the human handlers (`handleAction`, `handlePowerAction`, `handlePivot`, `handleElementAction`, `handleEndTurn`) and the AI loop alike. It reaches `GameScreen` through App's `lastAnim` state (and the opponent through `game.lastActionAnim` in RTDB, so it must stay plain JSON with no `undefined`); `GameScreen` turns board coordinates into pixel offsets (`--fx/--fy`, `--lx/--ly`, `--rot`... CSS variables read by the keyframes in `src/index.css`), mirrored when the board is flipped. A new action type needs a case in `actionAnim`, not an ad hoc class toggle in the screen. The Encerclement is what an end of turn can animate, in two sequences that `playTurnEndFx` tells apart: the removal is the one long sequence (`ENCIRCLE_MS`, 1.6s, blast at `ENCIRCLE_BLAST_MS`): `EncircleFx` in `Cell`, sound and haptics in `playEncirclement`, and everything that follows waits for it (game-over screen, the AI loop through `animBusyUntilRef`, the "whose turn" banner); the ring closing on a regiment a turn earlier is a short one (`TRAP_MS`, `anim-trapped` / `anim-ring-close`). Their keyframes in `index.css` are written against those durations. Between the two, `Cell` draws the `.trap-mark` ring on every regiment that is encircled (computed live with `isEncircled`, not from the animation).

**The booster opening** is a full-screen sequence (`BoosterOpening` / `BoosterRevealCard`, timed by `PACK_BURST_MS`, `DEAL_MS`, `REVEAL_STEP_MS`, `REVEAL_SUSPENSE_MS` next to them, with the `.booster-*` / `.reveal-*` keyframes written against those durations): the cards are rolled and saved before it starts (`handleOpenBooster`), so it is only a presentation and a tap skips it.

**The menu** (`MenuScreen`) is a list of `ModeCard`s (Solo first, with the current AI level) plus two tiles (rules, booster) and the profile strip above them. All of these are `.wood-btn` planks like every other button of the app, with round `.wood-disc` emblems (the player's initial, the mode icons); their own CSS (`.mode-card`, `.menu-tile`, `.menu-profile`) only lays out what sits on the plank. The bottom bar (`BottomNav`) takes an `active` tab name from the screen that renders it.

**The AI engine** (`src/aiEngine.js`, pure, no React) plans a whole turn at once: `computeAIAction(game)` converts the game into its own compact position, beam-searches every sequence of placement/moves/pivots/attack/power cards for the side to move, scores each end position after the opponent's best simulated answer, and caches the resulting list of actions, handing them out one call at a time (the AI loop in `App` calls it every 850ms). It re-implements the rules on that compact position (`generate` for what is legal, `apply`, `afterEncirclement`, `endTurn`), so **a rule change in `App.jsx` must be mirrored there**, as must a new power card (`generate`, `apply`, `TUNING.POWER`). The evaluation weights are the exported `TUNING` object; they were settled by self-play, not by taste, so change them with a measurement, not by eye. Search width steps down by itself on a device where a plan takes more than 120ms.

**AI difficulty**: a Solo match carries `game.aiLevel` (`'facile'|'normal'|'difficile'`, chosen with `AiLevelPicker` on the deck-selection screen, persisted under `tacticalcards_ai_level`, listed with label/colour/win reward in `AI_LEVELS` in `App.jsx`). The engine reads it as `DIFFICULTY[game.aiLevel]` (exported from `aiEngine.js`): a level is a set of `planTurn` options (`width`, `keep`, `replyWidth`, `noise`, `foresight`) that handicap the same search, not another bot. `'difficile'` and a missing level (the disguised online fallback) are the full search. The values were set by self-play between levels and must be re-measured after a rule change (the comment above `DIFFICULTY` gives the figures).

**Two rules that are easy to get wrong** (both in `App.jsx` and mirrored in the engine): the Soutien (`attackSupporters` / engine `hasSupport`) only counts a regiment that touches the defender by a side AND shares a corner with the attacker, so one standing straight across the defender does not support; the Encerclement (`isEncircled` / engine `shutAt`, `ENCIRCLE_MIN_CONTACTS` in both): a regiment is encircled when its 4 sides are shut by the board edge, a Barrage, a corner forest or opposing regiments, one such regiment being enough; a single ally of its own on one of its sides means no Encerclement. An encircled regiment cannot move (it can pivot and attack: the refusal is in `handleAction`, `applyAIActionDirect` and the engine's `generate`), and it is removed one turn late: at the end of a turn, `applyEncirclement` (through `encirclementAtTurnEnd`) marks the opponent's encircled regiments (`card.encircled`, which travels with the board online) and removes the regiments of the player ending the turn that carry the mark and are still encircled, so the owner has one turn to break the ring (destroy an encircling regiment, or push it away with Déplacement). The engine carries no mark: `afterEncirclement(cells, blocked, owner)` removes what `owner` leaves encircled at the end of their own turn. Removed at once, as the rule first was, the Encerclement made half of all losses and decided most matches by turn 2 (a regiment next to a corner forest, a Barrage and one enemy); with the delay it is 7 % of losses (self-play, 200 matches).

**How a match ends** (there is no clock): by elimination (`checkWin`), by capitulation, or on the number of regiments left (`settleByCards`, hand + board, equal counts are a draw) in two cases, both next to `checkWin` in `App.jsx`. (1) By agreement: on their own turn a player asks to stop (`game.endRequest = {by, turn, status}`, once per turn, nothing else can be played while it is pending) and the opponent accepts. (2) The quiet rule: a refusal arms it (`game.endRefusedTurn`), after which `QUIET_TURNS_LIMIT` (10) turns in a row without an attack end the match; `afterTurn(prev, next)` keeps `game.quietSince` and applies the rule, and must be called wherever a turn passes (`handleEndTurn`, the AI loop). These fields travel with the room state online; the answer is written by the player who is not on turn. The bot's side is `aiAcceptsEnd`/`aiWantsToEnd` in `App.jsx`; the engine does not search the rule, `planTurn` only switches the side that is behind on the count to `MUST_FIGHT` aggression once the rule is armed. Without these rules most engine-against-engine matches never ended (survivors worn down to faces of 0 or 1, whoever attacks first loses the exchange); with them all 200 self-play matches ended, about two thirds on the quiet rule. A change to these rules goes in the helpers above, the engine's `planTurn`, and the rules texts (`RulesScreen`, tutorial).

**Haptics** go through `haptic(event)` / `boardHaptic(sfx, fx, me)` in `src/haptics.js`, called next to `snd()`: named events (`kill`, `loss`, `turn`, `invalid`, `win`...), each a short rhythm of beats, played through `@capacitor/haptics` in the native app and `navigator.vibrate` in an Android browser, with a persisted on/off preference (the "Vibrations" switch in `AccountScreen`). Add an event to the `EVENTS` table rather than calling the plugin from a screen. `src/deviceTilt.js` (`useDeviceTilt`) feeds the phone's orientation sensor to `CardZoomOverlay`.

**Coin rewards** all go through `earnCoins(amount, origin, opts)` in `App` (`sellCard`, booster reward, win reward, level-up): it credits the balance immediately and hands the visual to `src/coinFx.js`, which flies coin sprites (Web Animations API, appended to `document.body`) from `origin` (a DOM element, `{x,y}`, or a CSS selector resolved at launch) to the `[data-coin-icon]` of the on-screen `CoinBadge`. While coins are in flight the badge shows `coins - held` and steps up at each landing, so a screen that can award coins must render a `CoinBadge`. With reduced motion, a hidden tab or no badge on screen, the amount is released at once.

`usePlayerLibrary(user)` (in `App.jsx`) owns decks/collection/tombstones and their cloud merge for `DeckBuilderScreen` and `BoosterScreen`; use it rather than re-implementing the load/merge effects in a new screen.

There's no client-side game-state validation layer distinct from the mutation functions — `handleAction`/`handlePowerAction` in `App` both mutate and legality-check inline (e.g. `isCellBlocked`, `isCardinal`, `actionsLeft` counters) before calling `setGame`. When adding a new action type, follow that same pattern rather than introducing a separate validator.

PWA/offline support is via `vite-plugin-pwa` (see `vite.config.js`): JS/CSS/HTML precached, audio and images runtime-cached (`CacheFirst`) since they're large and rarely change.

## Approach
- Read existing files before writing. Don't re-read unless changed.
- Thorough in reasoning, concise in output.
- Skip files over 100KB unless required.
- No sycophantic openers or closing fluff.
- No emojis or em-dashes.
- Do not guess APIs, versions, flags, commit SHAs, or package names. Verify by reading code or docs before asserting.
