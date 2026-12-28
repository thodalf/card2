// Draws the still version of every banner of the Google Ads kit (the last
// picture of its animation, as a JPEG of 150 KB at most: what Google Ads takes
// as an image ad when an account may not upload HTML5), and checks each banner
// on the way: nothing in the console, no text wider than its place.
// usage: node scripts/ads-kit-render.mjs <kitDir (resources/ads)> [framesDir]
//   framesDir: also saves four moments of each animation there, to look at them.
//   CHROME: the path of Chrome, if it is not the usual one.
import { spawn } from 'node:child_process'
import { mkdirSync, writeFileSync, readFileSync, mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { pathToFileURL } from 'node:url'

const kit = path.resolve(process.argv[2]), framesDir = process.argv[3] ? path.resolve(process.argv[3]) : null
const CHROME = process.env.CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe'
const sleep = ms => new Promise(r => setTimeout(r, ms))
const port = 9377
const proc = spawn(CHROME, ['--headless=new', `--remote-debugging-port=${port}`, `--user-data-dir=${mkdtempSync(path.join(tmpdir(), 'adskit-'))}`,
  '--no-first-run', '--no-default-browser-check', '--allow-file-access-from-files', 'about:blank'], { stdio: 'ignore' })
let target
for (let i = 0; i < 50 && !target; i++) { try { target = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find(t => t.type === 'page') } catch {} await sleep(200) }
if (!target) { proc.kill(); throw new Error('Chrome did not start') }
const ws = new WebSocket(target.webSocketDebuggerUrl)
await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej })
let id = 0; const pending = new Map(); let logs = []
ws.onmessage = ev => {
  const msg = JSON.parse(ev.data)
  if (msg.id && pending.has(msg.id)) { const { res, rej } = pending.get(msg.id); pending.delete(msg.id); msg.error ? rej(new Error(msg.error.message)) : res(msg.result) }
  else if (msg.method === 'Runtime.consoleAPICalled' && msg.params.type === 'error') logs.push(msg.params.args.map(a => a.value ?? a.description ?? '').join(' '))
  else if (msg.method === 'Runtime.exceptionThrown') logs.push(msg.params.exceptionDetails.exception?.description || msg.params.exceptionDetails.text)
  else if (msg.method === 'Log.entryAdded' && msg.params.entry.level === 'error') logs.push(msg.params.entry.text + ' ' + (msg.params.entry.url || ''))
}
const send = (method, params = {}) => new Promise((res, rej) => { const i = ++id; pending.set(i, { res, rej }); ws.send(JSON.stringify({ id: i, method, params })) })
const ev = async expression => { const r = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text); return r.result.value }
await send('Page.enable'); await send('Runtime.enable'); await send('Log.enable')
const shot = async (file, format, quality) => { const r = await send('Page.captureScreenshot', { format, quality }); writeFileSync(file, Buffer.from(r.data, 'base64')); return Buffer.from(r.data, 'base64').length }
const open = async (file, w, h) => {
  logs = []
  await send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: false })
  await send('Page.navigate', { url: pathToFileURL(file).href })
  for (let i = 0; i < 100; i++) { if (await ev(`document.readyState==='complete'`)) break; await sleep(50) }
  await ev(`document.fonts.ready.then(()=>true)`)
}
const hold = t => ev(`document.getAnimations().forEach(a=>{a.pause();a.currentTime=${t}});true`)

const { display, app } = JSON.parse(readFileSync(path.join(kit, 'kit.json'), 'utf8'))
let bad = 0
for (const b of display) {
  const file = path.join(kit, 'display', b.lang, b.name, 'index.html')
  await open(file, b.w, b.h)
  if (framesDir) { mkdirSync(framesDir, { recursive: true }); for (const t of [1700, 2600, 4250, 6300]) { await hold(t); await sleep(60); await shot(path.join(framesDir, `${b.name}-${t}.png`), 'png') } }
  await hold(20000); await sleep(80)
  // every text inside the banner, and no wider than its own box
  const wide = await ev(`[...document.querySelectorAll('.title,.sub,.t3,.cta')].filter(e=>{const g=document.createRange();g.selectNodeContents(e);const r=g.getBoundingClientRect(),o=e.getBoundingClientRect();return r.right>Math.min(o.right,${b.w}-2)+1||r.left<Math.max(o.left,2)-1||r.bottom>${b.h}-2||r.top<1}).map(e=>e.className+' '+Math.round(e.getBoundingClientRect().left)+'..'+Math.round(e.getBoundingClientRect().right)+' sw='+e.scrollWidth+' cw='+e.clientWidth).join(' | ')`)
  const font = await ev(`document.fonts.check('900 20px Cinzel')`)
  const dir = path.join(kit, 'static', b.lang); mkdirSync(dir, { recursive: true })
  let q = 90, size = await shot(path.join(dir, b.name + '.jpg'), 'jpeg', q)
  while (size > 150 * 1024 && q > 50) { q -= 8; size = await shot(path.join(dir, b.name + '.jpg'), 'jpeg', q) }
  const ok = !wide && !logs.length && font && size <= 150 * 1024
  if (!ok) bad++
  console.log(`${ok ? 'ok  ' : 'BAD '} ${b.name}  still ${Math.round(size / 1024)} KB` + (wide ? '  TOO WIDE: ' + wide : '') + (font ? '' : '  FONT NOT LOADED') + (logs.length ? '  CONSOLE: ' + logs.join(' / ').slice(0, 200) : ''))
}
// the asset of an App campaign: both ways up, tapped to its end
for (const b of app) {
  const file = path.join(kit, 'app', b.name, 'index.html')
  for (const [w, h, tag] of [[360, 640, 'portrait'], [640, 360, 'landscape']]) {
    await open(file, w, h)
    const fits = await ev(`[...document.querySelectorAll('.icon,.title,.sub,.duel,.say,.cta')].every(e=>{const r=e.getBoundingClientRect();return r.left>=0&&r.top>=0&&r.right<=innerWidth+1&&r.bottom<=innerHeight+1})`)
    if (framesDir) await shot(path.join(framesDir, `${b.name}-${tag}-0.png`), 'png')
    await ev(`document.getElementById('a').click();true`); await sleep(700)
    const mid = await ev(`document.getElementById('say').textContent+' | '+[...document.querySelectorAll('#e .x1')].map(n=>n.textContent).join('')`)
    await ev(`document.getElementById('a').click();true`); await sleep(900)
    const end = await ev(`document.getElementById('say').textContent+' | '+document.getElementById('e').className+' | '+document.getElementById('cta').className`)
    if (framesDir) await shot(path.join(framesDir, `${b.name}-${tag}-end.png`), 'png')
    // (outside Google Ads there is no ExitApi behaviour to see: the button must only not throw)
    await ev(`document.getElementById('cta').click();true`)
    const ok = fits && /dead/.test(end) && /big/.test(end) && !logs.length
    if (!ok) bad++
    console.log(`${ok ? 'ok  ' : 'BAD '} ${b.name} ${tag}  fits=${fits}  "${mid}"  "${end}"` + (logs.length ? '  CONSOLE: ' + logs.join(' / ').slice(0, 200) : ''))
  }
}
console.log(bad ? bad + ' BAD' : 'ALL GOOD')
ws.close(); proc.kill(); process.exit(bad ? 1 : 0)
