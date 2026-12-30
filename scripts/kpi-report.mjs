// Reads the counters of src/kpi.js and prints the funnel of the new players.
//
//   firebase database:get /kpi > kpi.json
//   node scripts/kpi-report.mjs kpi.json [platform=android] [days=14]
//
// One line per day of first opening (UTC), one column per step, then the same
// as shares of the devices that opened the game that day, and the total. A
// step is counted once per device, so a column can only be read down a line:
// "of the 12 devices that first opened the game on the 3rd, 5 made an account".
// The returns (back_1, back_3, back_7) of the last days are not known yet:
// a day younger than the delay shows a dash.
import fs from 'node:fs'

// [step, heading]: the order of the funnel.
const STEPS = [
  ['open', 'ouvert'], ['tuto_start', 'tuto'], ['tuto_done', 'tuto fini'], ['tuto_skip', 'tuto passe'],
  ['match_1', '1 partie'], ['match_5', '5 parties'],
  ['signup_view', 'ecran compte'], ['signup', 'compte'],
  ['booster_1', 'booster'], ['deck_1', 'deck'], ['camp_1', 'campagne 1'], ['camp_5', 'chapitre I'],
  ['online_1', 'en ligne'], ['buy', 'achat'],
  ['back_1', 'retour J1'], ['back_3', 'retour J3'], ['back_7', 'retour J7'],
]
const DELAY = { back_1: 1, back_3: 3, back_7: 7 }

const [file, platform = 'android', span = '14'] = process.argv.slice(2)
if (!file) { console.error('usage: node scripts/kpi-report.mjs kpi.json [platform=android] [days=14]'); process.exit(1) }
const all = JSON.parse(fs.readFileSync(file, 'utf8').replace(/^\uFEFF/, '')) || {}
const data = all[platform] || {}
const days = Object.keys(data).filter(d => /^\d{4}-\d{2}-\d{2}$/.test(d)).sort().slice(-Number(span))
if (!days.length) { console.log(`No figure for "${platform}" (platforms in the file: ${Object.keys(all).join(', ') || 'none'}).`); process.exit(0) }

const today = new Date().toISOString().slice(0, 10)
const age = d => Math.round((Date.parse(today) - Date.parse(d)) / 86400000)
const known = (d, s) => !(s in DELAY) || age(d) >= DELAY[s]
const pad = (s, n) => String(s).padStart(n)
const W = 13
const head = 'jour'.padEnd(11) + STEPS.map(([, h]) => pad(h, W)).join('')

console.log(`Entonnoir des nouveaux joueurs, ${platform} (un appareil compte une fois par etape)\n`)
console.log(head)
const total = Object.fromEntries(STEPS.map(([s]) => [s, 0])), base = { ...total }
for (const d of days) {
  const row = data[d] || {}
  console.log(d.padEnd(11) + STEPS.map(([s]) => pad(known(d, s) ? row[s] || 0 : '-', W)).join(''))
  for (const [s] of STEPS) if (known(d, s)) { total[s] += row[s] || 0; base[s] += row.open || 0 }
}
console.log('total'.padEnd(11) + STEPS.map(([s]) => pad(total[s], W)).join(''))
const share = (n, of) => (of ? Math.round(100 * n / of) + ' %' : '-')
console.log('\nEn part des appareils qui ont ouvert le jeu (sur les jours ou l\'etape peut etre connue) :')
console.log(' '.repeat(11) + STEPS.map(([, h]) => pad(h, W)).join(''))
console.log(' '.repeat(11) + STEPS.map(([s]) => pad(share(total[s], base[s]), W)).join(''))

const o = total.open
if (o) {
  console.log('\nLecture :')
  const say = (label, s, of = 'open') => console.log(`  ${label.padEnd(46)} ${share(total[s], base[s] && of === 'open' ? base[s] : total[of])}`)
  say('finissent la partie d\'entrainement', 'tuto_done')
  say('jouent une premiere partie', 'match_1')
  say('ouvrent l\'ecran du compte', 'signup_view')
  say('creent un compte', 'signup')
  say('  parmi ceux qui ont vu l\'ecran du compte', 'signup', 'signup_view')
  say('ouvrent un booster', 'booster_1')
  say('ont un deck', 'deck_1')
  say('gagnent un combat de campagne', 'camp_1')
  say('reviennent le lendemain ou plus tard', 'back_1')
  say('reviennent une semaine apres ou plus tard', 'back_7')
}
