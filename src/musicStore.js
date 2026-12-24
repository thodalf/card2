// Music of the native app. The web build serves public/musiques/ itself and
// nothing here applies to it. The native bundle only carries BUNDLED_TRACKS:
// the other tracks are downloaded from the site after the installation, one
// at a time, and kept in the WebView's IndexedDB as blobs (no native plugin
// involved). Until a track is there, musicSrc() returns
// null for it and the caller plays something else (see startMusic in App.jsx).
//
// The site must answer /musiques/* with Access-Control-Allow-Origin (see
// netlify.toml): the app's origin is https://localhost, and without the
// header the downloads fail and only the bundled track is ever heard.
import { Capacitor } from '@capacitor/core'
import { BUNDLED_TRACKS } from './bundledTracks.js'

const NATIVE = Capacitor.isNativePlatform()
const BASE = (import.meta.env.VITE_MUSIC_BASE || 'https://chartalogica.linereve.com').replace(/\/$/, '')
// Part of the storage key: raise it when a track is replaced on the site, the
// copies kept by the phones are then dropped and fetched again.
const VERSION = 1
// In download order: what a first match needs comes first (one battle track,
// the two endings), then the battle tracks from the lightest to the heaviest.
const REMOTE_TRACKS = [
  '/musiques/music3.mp3', '/musiques/victory.mp3', '/musiques/defeat.mp3',
  '/musiques/music4.mp3', '/musiques/music7.mp3', '/musiques/menu10.mp3', '/musiques/menu9.mp3', '/musiques/menu8.mp3',
  '/musiques/music1.mp3', '/musiques/music5.mp3',
  '/musiques/music2.mp3', '/musiques/music6.mp3', '/musiques/menu2.mp3',
]
// On mobile data only the first tracks of the list are fetched (about 18 MB
// instead of 74); the rest waits for another kind of connection. Nothing is
// fetched when the system's data saver is on.
const CELLULAR_TRACKS = 3
const DB_NAME = 'chartalogica-music', STORE = 'tracks'
const keyOf = path => `v${VERSION}:${path}`

const urls = new Map() // path -> blob: URL of a stored track
let dbPromise = null
function openDb() {
  if (!dbPromise) dbPromise = new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1)
    req.onupgradeneeded = () => req.result.createObjectStore(STORE)
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => reject(req.error)
  })
  return dbPromise
}
async function run(mode, fn) {
  const db = await openDb()
  return new Promise((resolve, reject) => {
    const t = db.transaction(STORE, mode), req = fn(t.objectStore(STORE))
    t.oncomplete = () => resolve(req.result)
    t.onerror = t.onabort = () => reject(t.error)
  })
}
// A blob read back from IndexedDB stays on disk; the one a download returns
// sits in memory, which is why a stored track is always played from a re-read.
async function expose(path) {
  const blob = await run('readonly', s => s.get(keyOf(path)))
  if (blob instanceof Blob && blob.size > 0) urls.set(path, URL.createObjectURL(blob))
}
async function loadStored() {
  for (const key of await run('readonly', s => s.getAllKeys())) {
    const path = REMOTE_TRACKS.find(p => keyOf(p) === key)
    if (path) await expose(path)
    else await run('readwrite', s => s.delete(key)) // another VERSION, or a track no longer used
  }
}
const ready = NATIVE ? loadStored().catch(() => {}) : Promise.resolve()

// True when the track is part of what the app was installed with.
export const musicBundled = path => !NATIVE || BUNDLED_TRACKS.includes(path)
// What an <audio> can play for this track right now, or null when the native
// app has not downloaded it yet.
export function musicSrc(path) {
  return musicBundled(path) ? path : urls.get(path) || null
}

function allowance() {
  const c = navigator.connection
  if (c?.saveData) return 0
  return c?.type === 'cellular' ? CELLULAR_TRACKS : REMOTE_TRACKS.length
}
async function download(path) {
  const res = await fetch(BASE + path, { mode: 'cors', credentials: 'omit' })
  // The site answers an unknown path with its index.html and a 200.
  if (!res.ok || !(res.headers.get('content-type') || '').startsWith('audio')) throw new Error('not a track: ' + path)
  const blob = await res.blob()
  await run('readwrite', s => s.put(blob, keyOf(path)))
  await expose(path)
}
let running = false, listening = false
// Fetches what is missing, in order. Stops at the first failure (offline,
// site unreachable, storage refused) and starts again when the connection
// comes back or changes, and at the next launch.
export async function startMusicDownloads() {
  if (!NATIVE || running) return
  if (!listening) {
    listening = true
    window.addEventListener('online', startMusicDownloads)
    navigator.connection?.addEventListener?.('change', startMusicDownloads)
  }
  running = true
  try {
    await ready
    navigator.storage?.persist?.().catch(() => {})
    for (const path of REMOTE_TRACKS.slice(0, allowance())) {
      if (urls.has(path)) continue
      if (!navigator.onLine) break
      await download(path)
    }
  } catch { /* tried again later */ } finally { running = false }
}
