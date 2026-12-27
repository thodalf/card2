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

// A tower of the realm: the endless tower.
const Tower = () => (
  <>
    <path d="M17 58L20 24H44L47 58Z" fill="url(#em-steel)" stroke="#161b23" strokeWidth="2" strokeLinejoin="round" />
    <path d="M20 24H32V58H17Z" fill="#fff" opacity="0.13" />
    <path d="M14 24V11H21V16H28.5V11H35.5V16H43V11H50V24Z" fill="url(#em-steel)" stroke="#161b23" strokeWidth="2" strokeLinejoin="round" />
    <path d="M27 58V46C27 39.5 37 39.5 37 46V58Z" fill="#10141a" stroke="#161b23" strokeWidth="1.4" />
    <rect x="29.4" y="29" width="5.2" height="9" rx="2.6" fill="#10141a" />
    <path d="M32 11V2.6" stroke="#4a2c12" strokeWidth="2" strokeLinecap="round" />
    <path d="M32.6 2.8L44 5.6L32.6 8.8Z" fill="url(#em-wax)" stroke="#4d090b" strokeWidth="1" strokeLinejoin="round" />
    <path d="M19.4 31H44.6M18.8 38H26M38 38H45.2M18.2 45H25M39 45H45.8" stroke="#161b23" strokeWidth="1" opacity="0.45" strokeLinecap="round" />
  </>
)
// A corner of the board with one regiment to play: the problem of the day.
const Puzzle = () => (
  <>
    <rect x="7" y="7" width="50" height="50" rx="6" fill="url(#em-vellum)" stroke="#5b4526" strokeWidth="2.2" />
    <path d="M23.6 8V56M40.4 8V56M8 23.6H56M8 40.4H56" stroke="#8a6a3a" strokeWidth="1.5" opacity="0.75" />
    <rect x="25.6" y="25.6" width="12.8" height="12.8" rx="2.4" fill="url(#em-gold)" stroke="#5a3704" strokeWidth="1.4" />
    <rect x="42.4" y="8.8" width="12.8" height="12.8" rx="2.4" fill="url(#em-wax)" stroke="#4d090b" strokeWidth="1.2" />
    <rect x="8.8" y="42.4" width="12.8" height="12.8" rx="2.4" fill="url(#em-wax)" stroke="#4d090b" strokeWidth="1.2" />
    <path d="M32 21.4V14.6M29 17.4L32 14.2L35 17.4" fill="none" stroke="#5a3704" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
  </>
)
// A standard on its pole: the event of the week.
const Banner = () => (
  <>
    <path d="M13 60V5" stroke="#4a2c12" strokeWidth="5" strokeLinecap="round" />
    <path d="M13 60V5" stroke="#8b5a2b" strokeWidth="2" strokeLinecap="round" />
    <circle cx="13" cy="5.6" r="3.6" fill="url(#em-gold)" stroke="#5a3704" strokeWidth="1.1" />
    <path d="M15 10H55V46L45 39L35 46L25 39L15 46Z" fill="url(#em-wax)" stroke="#4d090b" strokeWidth="1.8" strokeLinejoin="round" />
    <path d="M15 10H35V46L25 39L15 46Z" fill="#fff" opacity="0.1" />
    <path d={starFacets(35, 23.4, 9.4, 4).outline} fill="#c98a12" stroke="#5a3704" strokeWidth="1.1" strokeLinejoin="round" />
    <path d={starFacets(35, 23.4, 9.4, 4).light} fill="#ffe27a" /><path d={starFacets(35, 23.4, 9.4, 4).dark} fill="#e2a21f" />
  </>
)
// The packs of coins sold in the shop: a purse, a sack, a coffer, a hoard.
// A coin lying flat, its edge under its face; a stack of them.
const flatCoin = (cx, cy, rx, key) => (
  <g key={key}>
    <path d={`M${cx - rx} ${cy}v3.3a${rx} ${rx * 0.42} 0 0 0 ${rx * 2} 0v-3.3`} fill="#a66d0c" stroke="#5a3704" strokeWidth="1.1" strokeLinejoin="round" />
    <ellipse cx={cx} cy={cy} rx={rx} ry={rx * 0.42} fill="url(#em-gold)" stroke="#5a3704" strokeWidth="1.1" />
    <ellipse cx={cx} cy={cy} rx={rx * 0.58} ry={rx * 0.22} fill="none" stroke="#fff6c9" strokeWidth="0.8" opacity="0.75" />
  </g>
)
const coinStack = (cx, base, n, rx = 8.5) => Array.from({ length: n }, (_, i) => flatCoin(cx, base - i * 3.7, rx, `${cx}-${i}`))
const PURSE_STAR = starFacets(28, 39.5, 6.2, 2.7)
const Purse = () => (
  <>
    {coinStack(49, 53, 2, 8)}
    <path d="M21 23C10 31 8 44 14 51C19 57 38 57 43 51C49 44 46 31 35 23Z" fill="#8b5a2b" stroke="#3d240f" strokeWidth="2.2" strokeLinejoin="round" />
    <path d="M20.5 26C14.5 32 12.5 39 14 46" fill="none" stroke="#d1a06a" strokeWidth="2.2" strokeLinecap="round" opacity="0.55" />
    <path d="M20 23L15.5 11.5C19.5 14 24 10.5 28 13C32 10.5 36.5 14 40.5 11.5L36 23Z" fill="#a8733c" stroke="#3d240f" strokeWidth="2" strokeLinejoin="round" />
    <path d="M18.5 23.2H37.5" stroke="#e2a21f" strokeWidth="3.4" strokeLinecap="round" />
    <path d="M37 23.5C41 25 42.5 29 40.5 32" fill="none" stroke="#e2a21f" strokeWidth="1.8" strokeLinecap="round" />
    <path d={PURSE_STAR.outline} fill="#c98a12" stroke="#5a3704" strokeWidth="1" strokeLinejoin="round" />
    <path d={PURSE_STAR.light} fill="#ffe27a" /><path d={PURSE_STAR.dark} fill="#e2a21f" />
  </>
)
const mouthCoin = (cx, cy, key) => <ellipse key={key} cx={cx} cy={cy} rx="6" ry="2.7" fill="url(#em-gold)" stroke="#5a3704" strokeWidth="1" />
const Sack = () => (
  <>
    {coinStack(11, 55, 3, 8)}{coinStack(54, 55, 2, 8)}
    <path d="M19 19C7 29 7 48 15 54C23 59.5 42 59.5 50 54C58 48 57 29 45 19Z" fill="#9a6a3a" stroke="#3d240f" strokeWidth="2.2" strokeLinejoin="round" />
    <path d="M18.5 23C11.5 30 10.5 41 13 49" fill="none" stroke="#d6aa76" strokeWidth="2.4" strokeLinecap="round" opacity="0.5" />
    <ellipse cx="32" cy="19" rx="13.4" ry="5.2" fill="#2e1a0a" stroke="#3d240f" strokeWidth="2" />
    {mouthCoin(26.5, 18.4, 'a')}{mouthCoin(37, 18, 'b')}{mouthCoin(31.5, 15.4, 'c')}
    <path d="M18.6 19.6C22 25.6 42 25.6 45.4 19.6" fill="none" stroke="#c9975c" strokeWidth="2.6" strokeLinecap="round" />
    <circle cx="32" cy="41" r="8.4" fill="url(#em-gold)" stroke="#5a3704" strokeWidth="1.5" />
    <circle cx="32" cy="41" r="5.4" fill="none" stroke="#5a3704" strokeWidth="1" opacity="0.55" />
  </>
)
const Coffer = () => (
  <>
    <path d="M9 27C9 10 55 10 55 27Z" fill="#6f4420" stroke="#3d240f" strokeWidth="2.2" strokeLinejoin="round" />
    <path d="M12.5 25C15 15 49 15 51.5 25" fill="none" stroke="#e2a21f" strokeWidth="2.2" strokeLinecap="round" />
    {mouthCoin(20, 27, 'a')}{mouthCoin(44, 27, 'b')}{mouthCoin(32, 27.4, 'c')}{mouthCoin(26, 23.6, 'd')}{mouthCoin(38, 23.6, 'e')}{mouthCoin(32, 20.2, 'f')}
    <path d="M7 30H57V52.5C57 55.5 55 57.5 52 57.5H12C9 57.5 7 55.5 7 52.5Z" fill="#8b5a2b" stroke="#3d240f" strokeWidth="2.2" strokeLinejoin="round" />
    <path d="M8.4 33.4H55.6" stroke="#d1a06a" strokeWidth="1.6" opacity="0.45" />
    <path d="M8 42H56" stroke="#3d240f" strokeWidth="1.3" opacity="0.5" />
    <path d="M17 30.4V57M47 30.4V57" stroke="#e2a21f" strokeWidth="3.6" />
    <path d="M17 30.4V57M47 30.4V57" stroke="#5a3704" strokeWidth="5.4" opacity="0.25" />
    <rect x="27" y="33.5" width="10" height="12" rx="2.2" fill="url(#em-gold)" stroke="#5a3704" strokeWidth="1.4" />
    <path d="M32 37.6V41.6" stroke="#5a3704" strokeWidth="2.2" strokeLinecap="round" />
  </>
)
const Hoard = () => (
  <>
    {coinStack(10.5, 56, 3, 8)}{coinStack(53.5, 56, 4, 8)}{coinStack(23, 57, 6, 9)}{coinStack(42, 57, 5, 9)}{coinStack(32.5, 58, 3, 9.5)}
    <path d="M20.5 30L23.5 15.5L28.6 24.4L32.5 12.5L36.4 24.4L41.5 15.5L44.5 30Z" fill="url(#em-gold)" stroke="#5a3704" strokeWidth="1.7" strokeLinejoin="round" />
    <rect x="20" y="29" width="25" height="5.2" rx="1.6" fill="#e2a21f" stroke="#5a3704" strokeWidth="1.5" />
    <circle cx="32.5" cy="31.6" r="1.9" fill="#b3201c" stroke="#4d090b" strokeWidth="0.7" />
    <circle cx="25.4" cy="31.6" r="1.3" fill="#2f7ad1" /><circle cx="39.6" cy="31.6" r="1.3" fill="#2f7ad1" />
    <circle cx="23.5" cy="15.2" r="1.7" fill="#fff0a8" stroke="#5a3704" strokeWidth="0.8" /><circle cx="32.5" cy="12.2" r="1.9" fill="#fff0a8" stroke="#5a3704" strokeWidth="0.8" /><circle cx="41.5" cy="15.2" r="1.7" fill="#fff0a8" stroke="#5a3704" strokeWidth="0.8" />
  </>
)
// A medal on its ribbon: an achievement. One per tier (bronze, silver, gold)
// and an empty one for a tier not reached yet; flat metals, they are many on
// a screen.
const METALS = [
  { rim: '#5a2f12', face: '#c98352', light: '#f0bd92', dark: '#9a5a2c' },
  { rim: '#3a4250', face: '#b9c2cf', light: '#f1f4f8', dark: '#8a94a3' },
  { rim: '#6b4206', face: '#e2a21f', light: '#ffe27a', dark: '#b87d12' },
  { rim: '#4a3c2a', face: '#241a10', light: '#33271a', dark: '#1d150d' },
]
const MEDAL_STAR = starFacets(32, 40, 9.6, 4.1)
const medal = tone => () => {
  const m = METALS[tone], off = tone === 3
  return (
    <>
      <path d="M19 4H31L36 24H25Z" fill={off ? '#2a2018' : '#8f1717'} stroke={off ? '#4a3c2a' : '#4d090b'} strokeWidth="1.3" strokeLinejoin="round" />
      <path d="M45 4H33L28 24H39Z" fill={off ? '#33271a' : '#b3201f'} stroke={off ? '#4a3c2a' : '#4d090b'} strokeWidth="1.3" strokeLinejoin="round" />
      <circle cx="32" cy="40" r="19" fill={m.face} stroke={m.rim} strokeWidth="2.4" />
      <circle cx="32" cy="40" r="14.6" fill="none" stroke={m.rim} strokeWidth="1.1" opacity="0.6" />
      <path d={MEDAL_STAR.light} fill={m.light} /><path d={MEDAL_STAR.dark} fill={m.dark} />
      <path d={MEDAL_STAR.outline} fill="none" stroke={m.rim} strokeWidth="1" strokeLinejoin="round" />
      {!off && <path d="M19.4 32.6A14.6 14.6 0 0 1 30 25.6" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round" opacity="0.5" />}
    </>
  )
}

const EMBLEMS = {
  tower: { box: 64, art: Tower }, puzzle: { box: 64, art: Puzzle }, banner: { box: 64, art: Banner },
  purse: { box: 64, art: Purse }, sack: { box: 64, art: Sack }, coffer: { box: 64, art: Coffer }, hoard: { box: 64, art: Hoard },
  medal0: { box: 64, art: medal(0) }, medal1: { box: 64, art: medal(1) }, medal2: { box: 64, art: medal(2) }, medal: { box: 64, art: medal(3) },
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
