// The privacy policy and the terms of use as plain HTML pages, written at build
// time by the 'legal-pages' plugin of vite.config.js: /privacy.html and
// /cgu.html (netlify.toml also answers /privacy, /confidentialite and /cgu).
//
// Why: in the game these texts are a screen drawn by a script (#privacy), and
// Google Play refused that address as a privacy policy ("Politique de
// confidentialité incorrecte"): what its review reads at the address must be
// the policy itself, on a page that needs nothing to run. The address to give
// in the Play Console is https://chartalogica.linereve.com/privacy.html
//
// One source: src/legal.js (French), and the English of src/i18n/en_app2.js,
// looked up the way the page translation does (a paragraph is a key, white
// space collapsed, numbers written #). A paragraph with no English stays in
// French and is listed on the console.
//
//   node scripts/legal-pages.mjs <outDir>     writes the pages there, to look at them
import fs from 'node:fs'
import path from 'node:path'
import { pathToFileURL, fileURLToPath } from 'node:url'

const here = path.dirname(fileURLToPath(import.meta.url))
const load = rel => import(pathToFileURL(path.join(here, '..', rel)).href)
const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
// The site is behind Cloudflare, which hides an address behind a script: these
// comments are its own way of leaving one as written, readable with no script.
const text = s => esc(s).replace(/[\w.+-]+@[\w-]+(?:\.[\w-]+)+/g, m => `<!--email_off-->${m}<!--/email_off-->`)
const norm = s => s.replace(/\s+/g, ' ').trim()
const NUMBER = /\d+(?:[.,]\d+)?/g

function translator(exact, lost) {
  return text => {
    const key = norm(text)
    if (exact[key] != null) return exact[key]
    const nums = []
    const shape = key.replace(NUMBER, m => { nums.push(m); return '#' })
    const tpl = exact[shape]
    if (tpl != null) { let i = 0; return tpl.replace(/#(\d)?/g, (m, d) => nums[d ? d - 1 : i++] ?? m) }
    if (/^#\. Contact$/.test(shape)) return text // the same word in both languages
    lost.push(key.slice(0, 70))
    return text
  }
}

const CSS = `
:root{color-scheme:light}
*{box-sizing:border-box}
body{margin:0;background:#f6f1e7;color:#2a2118;font:17px/1.6 Georgia,'Times New Roman',serif}
main{max-width:46rem;margin:0 auto;padding:2rem 1.25rem 4rem}
h1{font-size:1.9rem;line-height:1.2;margin:0 0 .3rem}
h2{font-size:1.15rem;margin:2rem 0 .5rem}
p{margin:0 0 .9rem;white-space:pre-line}
.meta{color:#6b5d4d;font-size:.95rem;margin:0 0 1rem}
nav{font-size:.95rem;margin:0 0 2rem;padding:.7rem 0;border-top:1px solid #d9cdb8;border-bottom:1px solid #d9cdb8}
nav a{margin-right:1.2rem}
a{color:#7a4b12}
section.lang{margin-top:1rem}
hr{border:0;border-top:1px solid #d9cdb8;margin:3rem 0}
`

function body(lang, title, updatedLabel, updated, app, sections, tr) {
  const parts = sections.map(([t, d]) =>
    `<h2>${esc(tr(t))}</h2>\n` + d.split('\n\n').map(p => `<p>${text(tr(p))}</p>`).join('\n')).join('\n')
  return `<section class="lang" lang="${lang}" id="${lang}">
<h1>${esc(title)}</h1>
<p class="meta">${esc(app)} · ${esc(updatedLabel)} ${esc(updated)}</p>
${parts}
</section>`
}

function page({ file, other, frTitle, enTitle, sections, L, tr, enDate }) {
  const fr = body('fr', frTitle, 'Dernière mise à jour :', L.LEGAL_LAST_UPDATED, L.LEGAL_APP, sections, x => x)
  const en = body('en', enTitle, 'Last updated:', enDate, L.LEGAL_APP, sections, tr)
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(enTitle)} · ${esc(L.LEGAL_APP)}</title>
<meta name="description" content="${esc(enTitle)} of ${esc(L.LEGAL_APP)}, a game published by ${esc(L.LEGAL_PUBLISHER)}. ${esc(frTitle)} de ${esc(L.LEGAL_APP)}.">
<link rel="canonical" href="https://chartalogica.linereve.com/${file}">
<style>${CSS}</style>
</head>
<body>
<main>
<nav><a href="#en">English</a><a href="#fr">Français</a><a href="/${other.file}">${esc(other.label)}</a><a href="/">${esc(L.LEGAL_APP)}</a></nav>
${en}
<hr>
${fr}
</main>
</body>
</html>
`
}

const MONTHS = { janvier: 'January', février: 'February', mars: 'March', avril: 'April', mai: 'May', juin: 'June', juillet: 'July', août: 'August', septembre: 'September', octobre: 'October', novembre: 'November', décembre: 'December' }
const dateEn = fr => { const m = fr.match(/^(\d+)\s+(\S+)\s+(\d+)$/); return m && MONTHS[m[2]] ? `${MONTHS[m[2]]} ${m[1]}, ${m[3]}` : fr }

export async function legalPages() {
  const L = await load('src/legal.js')
  const dict = (await load('src/i18n/en_app2.js')).default
  const lost = []
  const tr = translator(dict.exact, lost)
  const enDate = dateEn(L.LEGAL_LAST_UPDATED)
  const pages = {
    'privacy.html': page({ file: 'privacy.html', other: { file: 'cgu.html', label: 'Terms of use / CGU' }, frTitle: 'Politique de confidentialité', enTitle: 'Privacy Policy', sections: L.PRIVACY_SECTIONS, L, tr, enDate }),
    'cgu.html': page({ file: 'cgu.html', other: { file: 'privacy.html', label: 'Privacy policy / Confidentialité' }, frTitle: "Conditions Générales d'Utilisation", enTitle: 'Terms of Use', sections: L.CGU_SECTIONS, L, tr, enDate }),
  }
  if (lost.length) console.warn(`legal pages: ${lost.length} paragraph(s) with no English, left in French:\n  ` + lost.join('\n  '))
  return pages
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const out = process.argv[2]
  if (!out) { console.error('usage: node scripts/legal-pages.mjs <outDir>'); process.exit(1) }
  fs.mkdirSync(out, { recursive: true })
  for (const [name, html] of Object.entries(await legalPages())) { fs.writeFileSync(path.join(out, name), html); console.log(name, html.length) }
}
