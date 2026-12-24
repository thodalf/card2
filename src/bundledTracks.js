// The music that ships inside the native app. Every other track of
// public/musiques/ is taken out of the native bundle (scripts/prune-native.mjs,
// which reads this list) and fetched from the site once the app is installed
// (src/musicStore.js). Kept in a file of its own so that the build script can
// import it without the rest of the app.
export const BUNDLED_TRACKS = ['/musiques/menu.mp3']
