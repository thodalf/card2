// Takes out of dist/ what the native app does not carry, between `vite build`
// and `cap sync` (npm run cap:sync) and before the OTA bundle is uploaded
// (.github/workflows/ota.yml). The web build (Netlify) never runs this: the
// site keeps everything, and is where the native app fetches the music from.
//   - musiques/: every track but BUNDLED_TRACKS (src/musicStore.js downloads
//     the others once the app is installed);
//   - screenshots/: only the web manifest shows them, on the install prompt.
// icons/ stays: the service worker precaches it, and would fail to install
// without it.
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { BUNDLED_TRACKS } from '../src/bundledTracks.js'

const dist = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'dist')
if (!fs.existsSync(path.join(dist, 'index.html'))) {
  console.error('prune-native: no build in dist/, run `vite build` first')
  process.exit(1)
}
let freed = 0, removed = 0
function drop(file) {
  freed += fs.statSync(file).size; removed++
  fs.rmSync(file)
}
const music = path.join(dist, 'musiques')
const keep = new Set(BUNDLED_TRACKS.map(t => path.basename(t)))
for (const t of keep) {
  if (!fs.existsSync(path.join(music, t))) { console.error(`prune-native: bundled track ${t} is missing from dist/musiques`); process.exit(1) }
}
for (const f of fs.readdirSync(music)) if (!keep.has(f)) drop(path.join(music, f))
const shots = path.join(dist, 'screenshots')
if (fs.existsSync(shots)) {
  for (const f of fs.readdirSync(shots)) drop(path.join(shots, f))
  fs.rmdirSync(shots)
}
console.log(`prune-native: ${removed} files removed from dist/, ${(freed / 1e6).toFixed(1)} MB`)
