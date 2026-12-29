// The game played by hand from a terminal, one command at a time, in a
// headless Chrome that stays open between two commands: what the gameplay
// analyst (.claude/agents/gameplay-analyst.md) uses to play as a player would.
// Every action goes through the interface itself (a drag, a tap), so what the
// game refuses is refused here too.
//
// It needs the game served by a development server (the state is read from
// React, which only a development build allows): PLAY_URL, default
// http://localhost:5199/. PLAY_PORT is the debugging port of the browser
// (default 9377). Run from the root of the repository:
//
//   node scripts/gameplay/play.mjs open [fresh]     start the browser and load the game (fresh: as a first visit, storage cleared)
//   node scripts/gameplay/play.mjs look             the screen: its name, what is written, the buttons, and the match if one is on
//   node scripts/gameplay/play.mjs shot <file.png>  a capture of the screen, to be looked at
//   node scripts/gameplay/play.mjs tap <text>       the button, tile or link whose text starts with <text>
//   node scripts/gameplay/play.mjs click <css>      any element, by selector
//   node scripts/gameplay/play.mjs place <i> <r> <c>        the card number i of your hand onto the cell
//   node scripts/gameplay/play.mjs drag <r> <c> <r2> <c2>   a regiment onto a cell: a move, or an attack if an enemy stands there
//   node scripts/gameplay/play.mjs pivot <r> <c> <left|right>
//   node scripts/gameplay/play.mjs card <type>      an action card of yours (block = Barrage, switch = Rotation, push = Déplacement), then:
//   node scripts/gameplay/play.mjs cell <r> <c>     the cell it is aimed at (a tap on the cell)
//   node scripts/gameplay/play.mjs end              "Fin du tour"
//   node scripts/gameplay/play.mjs wait <ms>
//   node scripts/gameplay/play.mjs user <name>      a signed-in player, without a server (what needs an account opens)
//   node scripts/gameplay/play.mjs go <screen>      straight to a screen (menu, rules, booster, shop, deckbuilder, account, campaign, defis)
//   node scripts/gameplay/play.mjs close            the browser is closed
//
// Cells are "row column", 0 to 4, as the game counts them: your own rows are
// the ones `look` gives as yours. After an action the command says whether the
// match changed, and what the game wrote if it refused.
import { spawn } from 'node:child_process'
import { mkdirSync, writeFileSync } from 'node:fs'
import os from 'node:os'
import path from 'node:path'

const PORT = Number(process.env.PLAY_PORT || 9377)
const URL = process.env.PLAY_URL || 'http://localhost:5199/'
const CHROME = process.env.CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe'
const sleep = ms => new Promise(r => setTimeout(r, ms))
const [cmd, ...args] = process.argv.slice(2)

const HELPERS = `
window.__dnd=async(fromEl,toEl)=>{
  if(!fromEl||!toEl)return 'missing '+(!fromEl?'what is dragged':'the cell')
  const dt=new DataTransfer(),tick=()=>new Promise(r=>setTimeout(r,40))
  fromEl.dispatchEvent(new DragEvent('dragstart',{bubbles:true,cancelable:true,dataTransfer:dt}))
  await tick()
  toEl.dispatchEvent(new DragEvent('dragover',{bubbles:true,cancelable:true,dataTransfer:dt}))
  await tick()
  toEl.dispatchEvent(new DragEvent('drop',{bubbles:true,cancelable:true,dataTransfer:dt}))
  fromEl.dispatchEvent(new DragEvent('dragend',{bubbles:true,cancelable:true,dataTransfer:dt}))
  return 'ok'
}
window.__cell=(r,c)=>document.querySelector('[data-cell="'+r+','+c+'"]')
window.__cellCard=(r,c)=>window.__cell(r,c)?.querySelector('[draggable]')
window.__hook=pred=>{
  const root=document.getElementById('root')
  const k=Object.keys(root).find(k=>k.startsWith('__reactContainer'))
  if(!k)return null
  const stack=[root[k].stateNode.current]
  while(stack.length){
    const f=stack.pop();if(!f)continue
    let h=f.memoizedState,n=0
    while(h&&typeof h==='object'&&'next' in h&&n<900){
      try{if(h.queue&&h.queue.dispatch&&pred(h.memoizedState))return h}catch(e){}
      h=h.next;n++
    }
    if(f.sibling)stack.push(f.sibling)
    if(f.child)stack.push(f.child)
  }
  return null
}
window.__screens=['loading','menu','rules','deckbuilder','booster','shop','deckselect','account','social','online','campaign','defis','game','gameover','cgu','privacy']
window.__screenHook=()=>window.__hook(s=>typeof s==='string'&&window.__screens.includes(s))
window.__game=()=>window.__hook(s=>s&&s.board&&s.players)?.memoizedState
window.__vis=e=>{const r=e.getBoundingClientRect();const st=getComputedStyle(e);return r.width>1&&r.height>1&&st.visibility!=='hidden'&&st.display!=='none'}
window.__label=e=>(e.innerText||e.getAttribute('aria-label')||e.title||'').trim().replace(/\\s+/g,' ')
window.__find=text=>[...document.querySelectorAll('button,[role=button],[data-mode-card],a,[data-deck-random],[data-deck-choice]')].filter(window.__vis).filter(e=>window.__label(e).toLowerCase().startsWith(text.toLowerCase())).pop()
window.__faces=v=>'['+[v.topLeft,v.top,v.topRight].join(' ')+' / '+v.left+' . '+v.right+' / '+[v.bottomLeft,v.bottom,v.bottomRight].join(' ')+']'
window.__sig=()=>{const g=window.__game();return g?JSON.stringify([g.board,g.players,g.turn,g.currentPlayer,g.actionsLeft,g.powerCardHand,g.blockedCells,g.winner,g.endRequest]):''}
window.__look=()=>{
  const out=[]
  out.push('screen: '+(window.__screenHook()?.memoizedState||'?'))
  const overlays=[...document.querySelectorAll('.fixed.inset-0,[role=dialog]')].filter(window.__vis).map(e=>e.innerText.trim().replace(/\\s+/g,' ')).filter(Boolean)
  if(overlays.length)out.push('laid over the screen: '+overlays.map(t=>t.slice(0,500)).join(' || '))
  const g=window.__game(),inGame=!!document.querySelector('[data-cell]')
  if(inGame&&g){
    const me=1
    out.push('match: turn '+g.turn+', on turn: seat '+g.currentPlayer+(g.currentPlayer===me?' (you)':' (the opponent)')+(g.winner?', WINNER: '+g.winner:''))
    out.push('you are seat 1; you place on rows 0 and 1, the opponent on rows 3 and 4; the four corners are forests (closed)')
    out.push('left this turn: '+JSON.stringify(g.actionsLeft))
    for(let r=0;r<5;r++)for(let c=0;c<5;c++){const k=g.board[r][c];if(k)out.push('  cell '+r+' '+c+': seat '+k.owner+' '+window.__faces(k.values)+(k.encircled?' ENCIRCLED':'')+(k.movedThisTurn?' (moved)':''))}
    if((g.blockedCells||[]).length)out.push('  Barrages: '+g.blockedCells.map(b=>(b.r??b[0])+' '+(b.c??b[1])).join(', '))
    for(const p of [1,2]){
      out.push((p===me?'your hand':'the hand of the opponent')+' ('+g.players[p].hand.length+'): '+g.players[p].hand.map((k,i)=>i+':'+window.__faces(k.values)).join('  '))
      out.push((p===me?'your action cards: ':'its action cards: ')+((g.powerCardHand?.[p]||[]).join(', ')||'none'))
    }
    out.push('faces are read [top-left top top-right / left . right / bottom-left bottom bottom-right], as the card lies on the board')
    if(g.endRequest&&g.endRequest.status==='pending')out.push('a request to end the match is pending, asked by seat '+g.endRequest.by)
    const notice=document.querySelector('[data-notice]');if(notice)out.push('the game says: '+notice.innerText.trim())
    const tg=document.querySelector('[data-targeting]');if(tg)out.push('an action card is being aimed: '+tg.dataset.targeting)
    const small=[...document.querySelectorAll('.game-outer p,.game-outer small,.shout,.campaign-chip,.idle-chip,.guide-panel')].filter(window.__vis).map(e=>e.innerText.trim().replace(/\\s+/g,' ')).filter(t=>t&&t.length<260)
    if(small.length)out.push('written on the screen: '+[...new Set(small)].join(' | '))
  }else{
    out.push('written on the screen: '+document.body.innerText.replace(/[ \\t]+/g,' ').replace(/\\n{2,}/g,'\\n').trim().slice(0,2600))
  }
  const btn=[...new Set([...document.querySelectorAll('button,[role=button],[data-mode-card],a,[data-deck-random],[data-deck-choice]')].filter(window.__vis).map(e=>window.__label(e)+(e.disabled?' (off)':'')).filter(t=>t&&t.length<90))]
  out.push('buttons: '+btn.join(' | '))
  return out.join('\\n')
}
true`

async function target() {
  for (let i = 0; i < 40; i++) {
    try { const t = (await (await fetch(`http://127.0.0.1:${PORT}/json`)).json()).find(x => x.type === 'page'); if (t) return t } catch {}
    if (cmd !== 'open') break
    await sleep(250)
  }
  return null
}
async function connect() {
  const t = await target()
  if (!t) { console.log('no browser: run "node scripts/gameplay/play.mjs open" first'); process.exit(2) }
  const ws = new WebSocket(t.webSocketDebuggerUrl)
  await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej })
  let id = 0
  const pending = new Map()
  ws.onmessage = ev => { const m = JSON.parse(ev.data); if (m.id && pending.has(m.id)) { const { res, rej } = pending.get(m.id); pending.delete(m.id); m.error ? rej(new Error(m.error.message)) : res(m.result) } }
  const send = (method, params = {}) => new Promise((res, rej) => { const i = ++id; pending.set(i, { res, rej }); ws.send(JSON.stringify({ id: i, method, params })) })
  const ev = async expression => {
    const r = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true })
    if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text)
    return r.result.value
  }
  return { send, ev, close: () => ws.close() }
}
const js = v => JSON.stringify(v)
// an action, then what it did to the match
async function act(b, label, expression, settle = 700) {
  await b.ev(HELPERS)
  const before = await b.ev('window.__sig()')
  const res = await b.ev(expression)
  await sleep(settle)
  const after = await b.ev('window.__sig()')
  const notice = await b.ev(`(e=>e?e.innerText.trim():'')(document.querySelector('[data-notice]'))`)
  console.log(`${label}: ${res}; ${before === after ? 'the match did NOT change' : 'the match changed'}${notice ? '; the game says: ' + notice : ''}`)
}

if (cmd === 'open') {
  let t = await (async () => { try { return (await (await fetch(`http://127.0.0.1:${PORT}/json`)).json()).find(x => x.type === 'page') } catch { return null } })()
  if (!t) {
    const profile = path.join(os.tmpdir(), 'charta-play-' + Date.now())
    mkdirSync(profile, { recursive: true })
    const p = spawn(CHROME, ['--headless=new', `--remote-debugging-port=${PORT}`, `--user-data-dir=${profile}`, '--window-size=412,900', '--no-first-run', '--no-default-browser-check',
      '--autoplay-policy=no-user-gesture-required', '--mute-audio', '--disable-background-timer-throttling', '--disable-renderer-backgrounding', 'about:blank'], { stdio: 'ignore', detached: true })
    p.unref()
  }
  const b = await connect()
  await b.send('Page.enable'); await b.send('Runtime.enable')
  await b.send('Emulation.setDeviceMetricsOverride', { width: 412, height: 900, deviceScaleFactor: 1, mobile: false })
  await b.send('Emulation.setFocusEmulationEnabled', { enabled: true }).catch(() => {})
  await b.send('Page.navigate', { url: URL })
  await sleep(1500)
  if (args[0] === 'fresh') { await b.ev('localStorage.clear();sessionStorage.clear();true'); await b.send('Page.reload', {}); await sleep(1500) }
  for (let i = 0; i < 240; i++) { if (await b.ev(`!!document.querySelector('[data-mode-card]')`).catch(() => false)) break; await sleep(250) }
  await sleep(900)
  await b.ev(HELPERS)
  console.log(await b.ev('window.__look()'))
  b.close()
} else if (cmd === 'close') {
  const b = await connect()
  await b.send('Browser.close').catch(() => {})
  console.log('browser closed')
  process.exit(0)
} else if (!cmd) {
  console.log('commands: open [fresh] | look | shot <file.png> | tap <text> | click <css> | place <i> <r> <c> | drag <r> <c> <r2> <c2> | pivot <r> <c> <left|right> | card <type> | cell <r> <c> | end | wait <ms> | user <name> | go <screen> | close')
} else {
  const b = await connect()
  await b.ev(HELPERS)
  const n = x => Number(x)
  if (cmd === 'look') console.log(await b.ev('window.__look()'))
  else if (cmd === 'shot') {
    const file = path.resolve(args[0] || 'screen.png')
    mkdirSync(path.dirname(file), { recursive: true })
    const r = await b.send('Page.captureScreenshot', { format: 'png' })
    writeFileSync(file, Buffer.from(r.data, 'base64'))
    console.log('capture written: ' + file)
  }
  else if (cmd === 'tap') { const text = args.join(' '); console.log(await b.ev(`(e=>{if(!e)return 'no button starts with '+${js(text)};if(e.disabled)return 'that button is off';e.click();return 'tapped: '+window.__label(e)})(window.__find(${js(text)}))`)); await sleep(900); console.log(await b.ev('window.__look()')) }
  else if (cmd === 'click') { const sel = args.join(' '); console.log(await b.ev(`(e=>{if(!e)return 'nothing matches';e.click();return 'clicked'})(document.querySelector(${js(sel)}))`)); await sleep(900); console.log(await b.ev('window.__look()')) }
  else if (cmd === 'place') await act(b, `place card ${args[0]} on ${args[1]} ${args[2]}`, `window.__dnd([...document.querySelectorAll('.game-hand-cards [draggable="true"]')][${n(args[0])}],window.__cell(${n(args[1])},${n(args[2])}))`)
  else if (cmd === 'drag') await act(b, `drag ${args[0]} ${args[1]} onto ${args[2]} ${args[3]}`, `window.__dnd(window.__cellCard(${n(args[0])},${n(args[1])}),window.__cell(${n(args[2])},${n(args[3])}))`, 1100)
  else if (cmd === 'pivot') await act(b, `pivot ${args[0]} ${args[1]} ${args[2]}`, `(async()=>{const k=window.__cellCard(${n(args[0])},${n(args[1])});if(!k)return 'no regiment there';k.click();await new Promise(r=>setTimeout(r,400));const e=document.querySelector('[title^="Pivoter à ${args[2] === 'left' ? 'gauche' : 'droite'}"]');if(!e)return 'no pivot button showed';e.click();return 'ok'})()`, 900)
  else if (cmd === 'card') await act(b, `action card ${args[0]}`, `(async()=>{const all=[...document.querySelectorAll('[data-power-card="${args[0]}"]')].filter(window.__vis);if(!all.length)return 'no such card on screen';for(const e of all.reverse()){e.click();await new Promise(r=>setTimeout(r,300));if(document.querySelector('[data-targeting]'))return 'now aiming: '+document.querySelector('[data-targeting]').dataset.targeting}return 'tapped, but nothing is being aimed'})()`, 400)
  else if (cmd === 'cell') await act(b, `tap cell ${args[0]} ${args[1]}`, `(e=>{if(!e)return 'no such cell';(e.querySelector('[draggable]')||e).click();return 'ok'})(window.__cell(${n(args[0])},${n(args[1])}))`, 900)
  else if (cmd === 'end') await act(b, 'end of turn', `(e=>{if(!e)return 'no "Fin du tour" button';if(e.disabled)return 'the button is off';e.click();return 'ok'})(window.__find('Fin du tour')||window.__find('End turn'))`, 1200)
  else if (cmd === 'wait') { await sleep(n(args[0] || 1000)); console.log(await b.ev('window.__look()')) }
  else if (cmd === 'go') { console.log(await b.ev(`(h=>{if(!h)return 'no screen found';h.queue.dispatch(${js(args[0])});return 'ok'})(window.__screenHook())`)); await sleep(1000); console.log(await b.ev('window.__look()')) }
  else if (cmd === 'user') {
    // (the signed-in player is the state of App that stands 14 after the screen; the AI level, 12 after it, says the order still holds)
    console.log(await b.ev(`(()=>{let k=window.__screenHook(),lvl=null;if(!k)return 'no screen found';for(let i=0;i<14;i++){k=k.next;if(i===11)lvl=k.memoizedState}
      if(!['facile','normal','difficile','expert','maitre'].includes(lvl))return 'the order of the states of App changed: this command must be written again'
      k.queue.dispatch({uid:'play-user',displayName:${js(args[0] || 'Analyste')},email:null});return 'signed in as '+${js(args[0] || 'Analyste')}})()`))
    await sleep(800); console.log(await b.ev('window.__look()'))
  }
  else console.log('unknown command: ' + cmd)
  b.close()
}
process.exit(0)
