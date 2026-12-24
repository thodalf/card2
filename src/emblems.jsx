// The emblems of the game: drawn here, in the gold, wax and steel of the wooden
// interface, in place of the emoji and stock icons a result or a reward used to
// show (the trophy, the skull, the scales, the white flag, the star, the crown,
// the padlock). Pure SVG, no state: <Emblem name="victory" size={112}/>, and
// <StarEmblem on/> for the stars of the campaign, which are many on a screen
// and are therefore flat facets without a gradient.
//
// The parts an animation moves carry a class (em-laurel-l / -r, em-core,
// em-half-l / -r, em-blade-a / -b, em-flag): the keyframes are in index.css,
// next to the screen that plays them, and only change transform and opacity.

const rad = d => (d * Math.PI) / 180
const f = n => +n.toFixed(2)
const at = (cx, cy, r, deg) => [f(cx + r * Math.cos(rad(deg))), f(cy + r * Math.sin(rad(deg)))]

// A five-pointed star as ten facets: each point is a light half and a dark one.
function starFacets(cx, cy, R, r) {
  const light = [], dark = []
  for (let k = 0; k < 5; k++) {
    const tip = at(cx, cy, R, -90 + 72 * k), before = at(cx, cy, r, -126 + 72 * k), after = at(cx, cy, r, -54 + 72 * k)
    light.push(`M${cx} ${cy}L${before}L${tip}Z`)
    dark.push(`M${cx} ${cy}L${tip}L${after}Z`)
  }
  const outline = Array.from({ length: 10 }, (_, i) => at(cx, cy, i % 2 ? r : R, -90 + 36 * i).join(' ')).join('L')
  return { light: light.join(''), dark: dark.join(''), outline: `M${outline}Z` }
}
const STAR = starFacets(12, 12.6, 10.6, 4.5)

// A star of the campaign: won (gold facets) or still to win (an empty socket).
export function StarEmblem({ on = false, size = 16, className = '', ...rest }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} className={`emblem-star ${on ? 'emblem-star-on' : 'emblem-star-off'} ${className}`} aria-hidden="true" {...rest}>
      <path d={STAR.outline} fill={on ? '#c98a12' : '#1d150d'} stroke={on ? '#6b4206' : '#5f4d38'} strokeWidth="1.5" strokeLinejoin="round" />
      {on
        ? <><path d={STAR.light} fill="#ffe27a" /><path d={STAR.dark} fill="#e2a21f" /><path d="M12 4.6L13.2 9.4L12 12.6Z" fill="#fff6c9" opacity="0.85" /></>
        : <><path d={STAR.light} fill="#33271a" /><path d={STAR.dark} fill="#241a10" /></>}
    </svg>
  )
}

const GOLD = <linearGradient id="em-gold" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fff0a8" /><stop offset="0.45" stopColor="#f2bf3a" /><stop offset="1" stopColor="#a66d0c" /></linearGradient>
const STEEL = <linearGradient id="em-steel" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#eef2f7" /><stop offset="0.5" stopColor="#aab4c2" /><stop offset="1" stopColor="#5a6472" /></linearGradient>
const IRON = <linearGradient id="em-iron" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#8b95a3" /><stop offset="1" stopColor="#3a424e" /></linearGradient>
const WAX = <radialGradient id="em-wax" cx="0.38" cy="0.32" r="0.8"><stop offset="0" stopColor="#f0554a" /><stop offset="0.55" stopColor="#b3201c" /><stop offset="1" stopColor="#6d0f10" /></radialGradient>
const VELLUM = <linearGradient id="em-vellum" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#fbf0cf" /><stop offset="1" stopColor="#d2b47c" /></linearGradient>

// The gradients every emblem draws with, once for the whole page (App renders
// it at its root): an emblem that carried its own copy could lose its colours
// when the first copy in the document sat in a hidden part of the page.
export const EmblemDefs = () => (
  <svg width="0" height="0" style={{ position: 'absolute' }} aria-hidden="true" focusable="false">
    <defs>{GOLD}{STEEL}{IRON}{WAX}{VELLUM}</defs>
  </svg>
)

// A wax seal: a scalloped disc, a ring pressed into it.
function waxSeal(cx, cy, R, bumps = 12) {
  let d = ''
  for (let i = 0; i < bumps; i++) {
    const a0 = (360 / bumps) * i, a1 = a0 + 360 / bumps
    const p0 = at(cx, cy, R, a0), ctrl = at(cx, cy, R * 1.16, a0 + 180 / bumps), p1 = at(cx, cy, R, a1)
    d += `${i ? '' : `M${p0}`}Q${ctrl} ${p1}`
  }
  return d + 'Z'
}
// One branch of a laurel wreath around (cx,cy): `side` 1 is the right one.
function laurel(cx, cy, R, side, nodes = 8) {
  const leaves = []
  for (let i = 0; i < nodes; i++) {
    const theta = 90 - side * (20 + i * 19)
    const [x, y] = at(cx, cy, R, theta)
    const tangent = theta - side * 90
    const size = 1 - i * 0.035
    leaves.push({ x, y, rot: f(tangent + side * 34), size, tone: 0 }, { x, y, rot: f(tangent - side * 30), size: size * 0.86, tone: 1 })
  }
  const from = at(cx, cy, R, 90 - side * 12), to = at(cx, cy, R, 90 - side * (20 + (nodes - 1) * 19))
  return { leaves, stem: `M${from}A${R} ${R} 0 0 ${side > 0 ? 0 : 1} ${to}` }
}
const LEAF = 'M0 0C2.6 -3.4 8.4 -3.6 12.5 0C8.4 3.6 2.6 3.4 0 0Z'
const Branch = ({ data, className }) => (
  <g className={className}>
    <path d={data.stem} fill="none" stroke="#8a5a0c" strokeWidth="1.6" strokeLinecap="round" />
    {data.leaves.map((l, i) => (
      <path key={i} d={LEAF} transform={`translate(${l.x} ${l.y}) rotate(${l.rot}) scale(${f(l.size)})`} fill={l.tone ? '#d9a021' : 'url(#em-gold)'} stroke="#7a4d08" strokeWidth="0.7" strokeLinejoin="round" />
    ))}
  </g>
)

const WREATH_R = laurel(48, 46, 36, 1), WREATH_L = laurel(48, 46, 36, -1)
const BIG_STAR = starFacets(48, 46.5, 17.5, 7.4)
// Victory: the seal of the Charter, its star, in a laurel wreath.
const Victory = () => (
  <>
    <Branch data={WREATH_L} className="em-laurel-l" />
    <Branch data={WREATH_R} className="em-laurel-r" />
    <g className="em-knot">
      <path d="M48 80L39 91L43.5 90L45 94L48 84L51 94L52.5 90L57 91Z" fill="#b3201c" stroke="#5c0c0d" strokeWidth="0.8" strokeLinejoin="round" />
      <circle cx="48" cy="81.5" r="3.4" fill="url(#em-gold)" stroke="#7a4d08" strokeWidth="0.8" />
    </g>
    <g className="em-core">
      <path d={waxSeal(48, 46, 23, 14)} fill="url(#em-wax)" stroke="#4d090b" strokeWidth="1" />
      <circle cx="48" cy="46" r="19.4" fill="none" stroke="#5c0c0d" strokeWidth="1.1" opacity="0.7" />
      <path d={BIG_STAR.outline} fill="#c98a12" stroke="#5a3704" strokeWidth="1.6" strokeLinejoin="round" />
      <path d={BIG_STAR.light} fill="#ffe27a" /><path d={BIG_STAR.dark} fill="#e2a21f" />
      <path d="M48 29L50.2 37.5L48 46.5Z" fill="#fff6c9" opacity="0.85" />
    </g>
  </>
)

const SHIELD_L = 'M48 9L17 17V44C17 63 31 77 48 87L51 70L42 56L52 41L44 27Z'
const SHIELD_R = 'M48 9L79 17V44C79 63 65 77 48 87L51 70L42 56L52 41L44 27Z'
// Defeat: the shield, split.
const Defeat = () => (
  <>
    <g className="em-half-l">
      <path d={SHIELD_L} fill="url(#em-iron)" stroke="#161b23" strokeWidth="2" strokeLinejoin="round" />
      <path d="M48 16L23 22.5V44C23 58 32 69.5 45.6 78.6L47.4 70.6L38.4 56L48.6 41L40.6 27.6Z" fill="url(#em-steel)" opacity="0.5" />
      <path d="M26 33H43.8M30 53H40" stroke="#2a313c" strokeWidth="3" strokeLinecap="round" opacity="0.75" />
    </g>
    <g className="em-half-r">
      <path d={SHIELD_R} fill="url(#em-iron)" stroke="#161b23" strokeWidth="2" strokeLinejoin="round" />
      <path d="M52 16.6L73 22.5V44C73 57 65.5 67.6 54.6 75.8L56.2 69.6L47.6 56L57.6 41L49.6 27.4Z" fill="url(#em-steel)" opacity="0.38" />
      <path d="M54 33H70M48.6 53H66" stroke="#2a313c" strokeWidth="3" strokeLinecap="round" opacity="0.75" />
    </g>
    <g className="em-chips" fill="#8b95a3" stroke="#161b23" strokeWidth="0.8">
      <path d="M45 33L48.5 30.5L49.6 35Z" /><path d="M46.4 61L49.8 63.4L46.6 66Z" /><path d="M50 47.4L53 46L52.4 50Z" />
    </g>
  </>
)

// A sword standing on its pommel, the point up; it is turned around the centre
// by the inner group, the outer one being left to the animations (a CSS
// transform would replace the attribute).
const Sword = ({ cx, className, turn }) => (
  <g className={className}><g transform={`rotate(${turn} ${cx} 48)`}>
    <path d={`M${cx} 5L${cx + 4.4} 14V60H${cx - 4.4}V14Z`} fill="url(#em-steel)" stroke="#161b23" strokeWidth="1.4" strokeLinejoin="round" />
    <path d={`M${cx} 12V58`} stroke="#5a6472" strokeWidth="1.2" opacity="0.8" />
    <rect x={cx - 13} y="59.5" width="26" height="5.4" rx="2.6" fill="url(#em-gold)" stroke="#6b4206" strokeWidth="1.2" />
    <rect x={cx - 3} y="64.6" width="6" height="14" rx="1.6" fill="#6b3a1c" stroke="#2c1608" strokeWidth="1" />
    <circle cx={cx} cy="82.4" r="4.6" fill="url(#em-gold)" stroke="#6b4206" strokeWidth="1.2" />
  </g></g>
)
// A draw: two swords crossed, neither of them through.
const Draw = () => (
  <>
    <circle cx="48" cy="48" r="38" fill="#12233f" stroke="#6ea0e6" strokeWidth="2.4" opacity="0.92" />
    <circle cx="48" cy="48" r="32.5" fill="none" stroke="#6ea0e6" strokeWidth="0.9" opacity="0.55" />
    <Sword cx={48} className="em-blade-a" turn={-42} />
    <Sword cx={48} className="em-blade-b" turn={42} />
  </>
)
// A capitulation: the white flag.
const Surrender = () => (
  <>
    <path d="M24 90L29.4 8" stroke="#4a2c12" strokeWidth="5" strokeLinecap="round" />
    <path d="M24 90L29.4 8" stroke="#8b5a2b" strokeWidth="2" strokeLinecap="round" />
    <circle cx="29.6" cy="7.4" r="4" fill="url(#em-gold)" stroke="#6b4206" strokeWidth="1" />
    <g className="em-flag">
      <path d="M30 13C42 6 52 22 68 14C72 12 76 13 79 15L76 30L80 44C68 52 56 36 44 44C39 47 33 48 27.6 46Z" fill="url(#em-vellum)" stroke="#5b4526" strokeWidth="1.6" strokeLinejoin="round" />
      <path d="M36 21C44 18 50 28 60 25M34 34C42 31 48 40 58 38" fill="none" stroke="#b89a66" strokeWidth="1.3" strokeLinecap="round" opacity="0.8" />
    </g>
  </>
)

// The small ones (viewBox 0 0 64 64).
const Boss = () => (
  <>
    <path d="M9 47L6 18L20 31L32 9L44 31L58 18L55 47Z" fill="url(#em-gold)" stroke="#5a3704" strokeWidth="2" strokeLinejoin="round" />
    <path d="M20 31L32 9L32 47H22Z" fill="#fff0a8" opacity="0.35" />
    <rect x="8" y="46" width="48" height="9.5" rx="2.4" fill="#b87d12" stroke="#5a3704" strokeWidth="2" />
    <circle cx="32" cy="38" r="5.2" fill="url(#em-wax)" stroke="#4d090b" strokeWidth="1.2" />
    <circle cx="17.5" cy="50.8" r="2.3" fill="#7dd3fc" stroke="#1e3a5f" strokeWidth="0.9" /><circle cx="32" cy="50.8" r="2.3" fill="#7dd3fc" stroke="#1e3a5f" strokeWidth="0.9" /><circle cx="46.5" cy="50.8" r="2.3" fill="#7dd3fc" stroke="#1e3a5f" strokeWidth="0.9" />
    <circle cx="6" cy="17" r="3" fill="url(#em-gold)" stroke="#5a3704" strokeWidth="1.2" /><circle cx="32" cy="8" r="3.4" fill="url(#em-gold)" stroke="#5a3704" strokeWidth="1.2" /><circle cx="58" cy="17" r="3" fill="url(#em-gold)" stroke="#5a3704" strokeWidth="1.2" />
  </>
)
const SMALL_STAR = starFacets(32, 28.6, 10.4, 4.4)
const Seal = () => (
  <>
    <path d="M24 38L16 60L24 55.6L28 62L33 42Z" fill="#8f1717" stroke="#4d090b" strokeWidth="1.2" strokeLinejoin="round" />
    <path d="M40 38L48 60L40 55.6L36 62L31 42Z" fill="#a81c1b" stroke="#4d090b" strokeWidth="1.2" strokeLinejoin="round" />
    <path d={waxSeal(32, 28, 21, 12)} fill="url(#em-wax)" stroke="#4d090b" strokeWidth="1.4" />
    <circle cx="32" cy="28" r="16.4" fill="none" stroke="#5c0c0d" strokeWidth="1.2" opacity="0.7" />
    <path d={SMALL_STAR.outline} fill="#c98a12" stroke="#5a3704" strokeWidth="1.2" strokeLinejoin="round" />
    <path d={SMALL_STAR.light} fill="#ffe27a" /><path d={SMALL_STAR.dark} fill="#e2a21f" />
  </>
)
const Padlock = () => (
  <>
    <path d="M20 30V21C20 8 44 8 44 21V30" fill="none" stroke="#1c222b" strokeWidth="8.5" strokeLinecap="round" />
    <path d="M20 30V21C20 8 44 8 44 21V30" fill="none" stroke="#9aa4b2" strokeWidth="4.6" strokeLinecap="round" />
    <rect x="11" y="28" width="42" height="30" rx="5.5" fill="url(#em-iron)" stroke="#161b23" strokeWidth="2.2" />
    <path d="M14.4 33.5H49.6" stroke="#c9d1dc" strokeWidth="1.3" opacity="0.5" strokeLinecap="round" />
    <circle cx="32" cy="40.6" r="4.6" fill="#10141a" /><path d="M29.6 42L28 51.6H36L34.4 42Z" fill="#10141a" />
    <circle cx="16.6" cy="53" r="1.5" fill="url(#em-gold)" /><circle cx="47.4" cy="53" r="1.5" fill="url(#em-gold)" />
  </>
)
// The Charter, rolled and sealed: the campaign.
const Scroll = () => (
  <>
    <rect x="14" y="11" width="36" height="42" fill="url(#em-vellum)" stroke="#5b4526" strokeWidth="1.8" />
    <path d="M20 22H44M20 29H44M20 36H36" stroke="#8a6a3a" strokeWidth="2" strokeLinecap="round" />
    <rect x="8" y="5" width="48" height="10.5" rx="5.2" fill="#e6cf9c" stroke="#5b4526" strokeWidth="1.8" />
    <rect x="8" y="48.5" width="48" height="10.5" rx="5.2" fill="#e6cf9c" stroke="#5b4526" strokeWidth="1.8" />
    <path d="M12 10.2H52M12 53.8H34" stroke="#b89a66" strokeWidth="1.4" strokeLinecap="round" opacity="0.8" />
    <path d={waxSeal(44, 44, 8.6, 10)} fill="url(#em-wax)" stroke="#4d090b" strokeWidth="1.1" />
    <circle cx="44" cy="44" r="4" fill="none" stroke="#5c0c0d" strokeWidth="1" opacity="0.75" />
  </>
)
// Two swords crossed: a duel to fight.
const Duel = () => (
  <>
    <g transform="scale(0.667)"><Sword cx={48} turn={-42} /><Sword cx={48} turn={42} /></g>
  </>
)

// ── The flasks of the shop ──────────────────────────────────────────────────
// One drawing per bottle shape (viewBox 0 0 64 64): the glass, the liquid up
// to a wavy line, a cork, and a small sign on the belly that tells the flasks
// of one colour family apart. The colour is the flask's own (potions.js), so
// nothing here uses a shared gradient: the depth is a darker foot and a pale
// surface laid over the flat colour.
const FLASK_SHAPES = {
  round: {
    glass: 'M26 12V25C17 28 12 34.5 12 41.5C12 52 21 60 32 60C43 60 52 52 52 41.5C52 34.5 47 28 38 25V12Z',
    liquid: 'M13.2 36.4C19 33.6 25 39 32 36.6C39 34.2 45 38.4 50.8 36.4C51.6 38 52 39.7 52 41.5C52 52 43 60 32 60C21 60 12 52 12 41.5C12 39.7 12.4 38 13.2 36.4Z',
    foot: 'M14.6 49C19 55.8 25 58.6 32 58.6C39 58.6 45 55.8 49.4 49C46 57 39.6 60 32 60C24.4 60 18 57 14.6 49Z',
    shine: 'M18.6 45C17.4 39.4 20 34 24.6 31.4', lip: [23, 8.4, 18], cork: 'M27 2.4H37L38.4 9H25.6Z', sign: [32, 47],
  },
  tall: {
    glass: 'M22 12V50C22 55.5 26.5 60 32 60C37.5 60 42 55.5 42 50V12Z',
    liquid: 'M22 30.6C25.4 28.8 28.6 32.6 32 31C35.4 29.4 38.6 32.4 42 30.6V50C42 55.5 37.5 60 32 60C26.5 60 22 55.5 22 50Z',
    foot: 'M23 51C24.4 56 28 58.6 32 58.6C36 58.6 39.6 56 41 51C40.6 56.6 36.8 60 32 60C27.2 60 23.4 56.6 23 51Z',
    shine: 'M26 46V20', lip: [19, 8.4, 26], cork: 'M25.4 2.4H38.6L37.4 9H26.6Z', sign: [32, 45],
  },
  cone: {
    glass: 'M27 12V26L11.4 52.6C9.2 56.4 11.6 60 15.6 60H48.4C52.4 60 54.8 56.4 52.6 52.6L37 26V12Z',
    liquid: 'M19.2 39.6C23.4 37.6 27.6 41.8 32 40.2C36.4 38.6 40.6 41.6 44.8 39.6L52.6 52.6C54.8 56.4 52.4 60 48.4 60H15.6C11.6 60 9.2 56.4 11.4 52.6Z',
    foot: 'M12.6 54C13 57 14.6 58.6 17 58.6H47C49.4 58.6 51 57 51.4 54C52.6 57.6 51 60 48.4 60H15.6C13 60 11.4 57.6 12.6 54Z',
    shine: 'M17.6 53L27.4 35.6', lip: [24, 8.4, 16], cork: 'M27.4 2.4H36.6L37.8 9H26.2Z', sign: [32, 50.4],
  },
}
const SIGN_STAR = starFacets(0, 0.4, 7.2, 3.1).outline
// The signs, drawn around (0,0) in a box of about 14 units.
const FLASK_SIGNS = {
  star: <path d={SIGN_STAR} fill="#fff8dc" stroke="#3b2a05" strokeWidth="0.9" strokeLinejoin="round" />,
  coin: <><circle r="6.2" fill="#ffe27a" stroke="#6b4206" strokeWidth="1.1" /><circle r="3.4" fill="none" stroke="#a66d0c" strokeWidth="1.2" /></>,
  triangle: <path d="M0 -6.6L6.6 5.2H-6.6ZM-3.5 1H3.5" fill="none" stroke="#fdf4ff" strokeWidth="1.9" strokeLinejoin="round" strokeLinecap="round" />,
  shield: <path d="M0 -6.6L6 -4.3V0.5C6 3.8 3.4 5.8 0 7C-3.4 5.8 -6 3.8 -6 0.5V-4.3Z" fill="#f1f5f9" stroke="#1e293b" strokeWidth="1.1" strokeLinejoin="round" />,
  flame: <path d="M0 -7C1 -3.5 5 -2 5 2.2C5 5 2.8 7 0 7C-2.8 7 -5 5 -5 2.2C-5 0.4 -4 -0.8 -3 -1.8C-2.6 0 -1.6 0.6 -1 0.4C-1.6 -2.4 -0.6 -5 0 -7Z" fill="#fff3c4" stroke="#7c2d12" strokeWidth="1" strokeLinejoin="round" />,
  clover: <g fill="#ecfdf5" stroke="#064e3b" strokeWidth="0.9"><circle cx="-2.9" cy="-2.9" r="3" /><circle cx="2.9" cy="-2.9" r="3" /><circle cx="-2.9" cy="2.9" r="3" /><circle cx="2.9" cy="2.9" r="3" /></g>,
  swap: <path d="M-5.6 -1A5.7 5.7 0 0 1 4.6 -3.5M5.6 -6.6V-2.7H1.7M5.6 1A5.7 5.7 0 0 1 -4.6 3.5M-5.6 6.6V2.7H-1.7" fill="none" stroke="#f0fdfa" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" />,
  key: <path d="M-0.2 0H6.6M4 0V3.2M6.6 0V2.4M-0.2 0A3.2 3.2 0 1 1 -6.6 0A3.2 3.2 0 1 1 -0.2 0Z" fill="none" stroke="#fff1f2" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" />,
  snow: <path d="M0 -6.6V6.6M-5.7 -3.3L5.7 3.3M-5.7 3.3L5.7 -3.3" fill="none" stroke="#f0f9ff" strokeWidth="1.9" strokeLinecap="round" />,
  drop: <path d="M0 -7C2.8 -3 5 -0.4 5 2.4C5 5.2 2.8 7 0 7C-2.8 7 -5 5.2 -5 2.4C-5 -0.4 -2.8 -3 0 -7Z" fill="#ffffff" stroke="#1f2937" strokeWidth="1" strokeLinejoin="round" opacity="0.92" />,
}
// <Flask shape="round" color="#60a5fa" glyph="star"/>: a flask of the shop.
// `empty`: the liquid is left out (a flask that is used up).
export function Flask({ shape = 'round', color = '#60a5fa', glyph, size = 44, empty = false, className = '', label, ...rest }) {
  const s = FLASK_SHAPES[shape] || FLASK_SHAPES.round
  const [lx, ly, lw] = s.lip, [sx, sy] = s.sign
  return (
    <svg viewBox="0 0 64 64" width={size} height={size} className={`emblem emblem-flask ${className}`}
      role={label ? 'img' : undefined} aria-label={label} aria-hidden={label ? undefined : 'true'} {...rest}>
      <path d={s.glass} fill="#0f1a24" opacity="0.72" />
      {!empty && <>
        <path className="em-liquid" d={s.liquid} fill={color} />
        <path d={s.liquid} fill="#ffffff" opacity="0.16" />
        <path d={s.foot} fill="#000000" opacity="0.3" />
      </>}
      <path d={s.glass} fill="none" stroke="#e6f1f7" strokeWidth="2" strokeLinejoin="round" opacity="0.9" />
      <path d={s.glass} fill="none" stroke="#10202b" strokeWidth="0.8" strokeLinejoin="round" opacity="0.6" />
      <path d={s.shine} fill="none" stroke="#ffffff" strokeWidth="2.4" strokeLinecap="round" opacity="0.55" />
      <rect x={lx} y={ly} width={lw} height="4.6" rx="2.2" fill="#dbe7ee" stroke="#10202b" strokeWidth="1" />
      <path d={s.cork} fill="#a8713a" stroke="#4a2c12" strokeWidth="1.1" strokeLinejoin="round" />
      {!empty && glyph && FLASK_SIGNS[glyph] && <g className="em-sign" transform={`translate(${sx} ${sy}) scale(0.92)`}>{FLASK_SIGNS[glyph]}</g>}
    </svg>
  )
}

// ── The coin of the toss ────────────────────────────────────────────────────
// One face per seat, in the colour of its regiments (blue for the first seat,
// red for the second), struck with its number. The match opens on it
// (CoinToss in App.jsx turns the two faces back to back).
const NUMERAL = {
  1: 'M27.6 19H36.4V21.8H34.4V42.2H36.4V45H27.6V42.2H29.6V21.8H27.6Z',
  2: 'M21.6 19H30.4V21.8H28.4V42.2H30.4V45H21.6V42.2H23.6V21.8H21.6ZM33.6 19H42.4V21.8H40.4V42.2H42.4V45H33.6V42.2H35.6V21.8H33.6Z',
}
export function TossFace({ seat = 1, size = 120, className = '' }) {
  const blue = seat === 1
  return (
    <svg viewBox="0 0 64 64" width={size} height={size} className={`emblem emblem-toss ${className}`} aria-hidden="true">
      <circle cx="32" cy="32" r="30.5" fill="url(#em-gold)" stroke="#5a3704" strokeWidth="1.6" />
      <circle cx="32" cy="32" r="25.4" fill={blue ? '#1d4ed8' : '#b91c1c'} stroke="#5a3704" strokeWidth="1.4" />
      <path d="M10.6 26A22.6 22.6 0 0 1 53.4 26A30 30 0 0 0 10.6 26Z" fill="#ffffff" opacity="0.2" />
      <circle cx="32" cy="32" r="21.6" fill="none" stroke={blue ? '#93c5fd' : '#fca5a5'} strokeWidth="0.9" opacity="0.7" />
      <path d={NUMERAL[blue ? 1 : 2]} fill="url(#em-gold)" stroke="#5a3704" strokeWidth="1" strokeLinejoin="round" />
      {Array.from({ length: 16 }, (_, i) => {
        const [x, y] = at(32, 32, 28, i * 22.5)
        return <circle key={i} cx={x} cy={y} r="0.9" fill="#7a4d08" opacity="0.7" />
      })}
    </svg>
  )
}

const EMBLEMS = {
  victory: { box: 96, art: Victory }, defeat: { box: 96, art: Defeat }, draw: { box: 96, art: Draw }, surrender: { box: 96, art: Surrender },
  boss: { box: 64, art: Boss }, seal: { box: 64, art: Seal }, lock: { box: 64, art: Padlock }, scroll: { box: 64, art: Scroll }, duel: { box: 64, art: Duel },
}
export const EMBLEM_NAMES = Object.keys(EMBLEMS)
export function Emblem({ name, size = 24, className = '', label, ...rest }) {
  const e = EMBLEMS[name]
  if (!e) return null
  const Art = e.art
  return (
    <svg viewBox={`0 0 ${e.box} ${e.box}`} width={size} height={size} className={`emblem emblem-${name} ${className}`}
      role={label ? 'img' : undefined} aria-label={label} aria-hidden={label ? undefined : 'true'} {...rest}>
      <Art />
    </svg>
  )
}
