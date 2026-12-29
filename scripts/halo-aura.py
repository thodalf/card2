# The halos as an aura of light: no drawn frame, a soft matter that flows
# around the card. Three textures per halo (three seeds of one noise), which
# the page moves one after the other and fades in and out (index.css), so the
# flow never stops and never jumps.
#   texture: the card (0..1) plus MARGIN of it on every side, the aura from
#   just inside the card's edge to REACH of the card outside it, further where
#   the noise is high (wisps). Colours are kept quiet on purpose.
# usage: python -I aura.py <outDir> <previewDir>
import sys, os
import numpy as np
from PIL import Image
from scipy import ndimage as ndi

out_dir, prev_dir = sys.argv[1:3]
os.makedirs(out_dir, exist_ok=True); os.makedirs(prev_dir, exist_ok=True)
MARGIN, SIZE, RADIUS = 0.30, 384, 0.14
CARD = SIZE / (1 + 2 * MARGIN)

v, u = np.mgrid[0:SIZE, 0:SIZE].astype(np.float32)
X = (u + 0.5) / SIZE * (1 + 2 * MARGIN) - MARGIN
Y = (v + 0.5) / SIZE * (1 + 2 * MARGIN) - MARGIN
# signed distance to the card (a rounded square), in cards; and the way out of it
qx, qy = np.abs(X - 0.5) - (0.5 - RADIUS), np.abs(Y - 0.5) - (0.5 - RADIUS)
D = np.hypot(np.maximum(qx, 0), np.maximum(qy, 0)) + np.minimum(np.maximum(qx, qy), 0) - RADIUS
ang = np.arctan2(Y - 0.5, X - 0.5)
up = np.clip(-np.sin(ang), 0, 1)       # 1 above the card
down = np.clip(np.sin(ang), 0, 1)

def fbm(seed, sx, sy, octaves=4):
    rng = np.random.default_rng(seed); out = 0; amp = 1.0
    for o in range(octaves):
        n = ndi.gaussian_filter(rng.standard_normal((SIZE, SIZE)).astype(np.float32), (sy * CARD / 2 ** o, sx * CARD / 2 ** o), mode='wrap')
        out = out + amp * n / n.std(); amp *= 0.55
    r = out.ravel().argsort().argsort().reshape(out.shape) / float(out.size - 1)   # even between 0 and 1
    return r.astype(np.float32)

def rays(seed, n=46):
    """streaks that leave the card, for the gold: a noise of the angle alone, softened along the way out"""
    rng = np.random.default_rng(seed)
    a = ndi.gaussian_filter1d(rng.standard_normal(720).astype(np.float32), 720 / n / 2.5, mode='wrap')
    a = (a - a.min()) / (a.max() - a.min())
    idx = ((ang + np.pi) / (2 * np.pi) * 720).astype(int) % 720
    return a[idx]

def hexcol(h): return np.array([int(h[i:i + 2], 16) for i in (1, 3, 5)], np.float32)

# name: (inner colour, outer colour, reach top/side/bottom, noise stretch x/y, opacity, kind)
HALOS = {
    'braise':    ('#ffe6a6', '#f08a34', '#a4301a', (0.255, 0.14, 0.09), (0.030, 0.16), 1.0, 'fbm'),
    'givre':     ('#f2fbff', '#9fd2ee', '#4f8fba', (0.14, 0.14, 0.21), (0.08, 0.065), 1.0, 'fbm'),
    'seve':      ('#f0f7c0', '#9bcf6e', '#4c8a44', (0.18, 0.15, 0.13), (0.075, 0.075), 1.0, 'fbm'),
    'amethyste': ('#f4e2ff', '#bb8fe6', '#6f45a6', (0.17, 0.17, 0.17), (0.065, 0.065), 1.0, 'fbm'),
    'maree':     ('#e6fbf7', '#58c6bc', '#1f6f80', (0.13, 0.15, 0.20), (0.11, 0.05), 1.0, 'fbm'),
    'ecarlate':  ('#ffe0d6', '#dc5046', '#7c1624', (0.17, 0.17, 0.17), (0.06, 0.06), 1.0, 'fbm'),
    'ombre':     ('#d9cdf2', '#6a58a0', '#231a40', (0.21, 0.16, 0.10), (0.05, 0.12), 1.0, 'fbm'),
    'orage':     ('#f6f9ff', '#93b6ff', '#3d52ac', (0.19, 0.19, 0.19), (0.05, 0.05), 1.0, 'rays'),
    'or':        ('#fff5c8', '#f0c85a', '#b8842a', (0.18, 0.18, 0.18), (0.065, 0.065), 1.0, 'rays'),
}

def texture(name, seed):
    cin, cmid, cout, (rt, rs, rb), (sx, sy), opacity, kind = HALOS[name]
    reach = rs + (rt - rs) * up ** 1.5 + (rb - rs) * down ** 1.5
    n = fbm(seed, sx, sy, 3)
    if kind == 'rays': n = 0.45 * n + 0.55 * rays(seed + 5)
    d = np.maximum(D, 0) / reach
    # full at the edge, and further out only where the noise is high: wisps
    i = np.clip(n * 1.05 + 0.38 - d * 1.12, 0, 1)
    i = i * np.clip(1 - d / 1.25, 0, 1) ** 0.6
    i = i * np.clip((D + 0.10) / 0.05, 0, 1)                      # nothing under the middle of the card
    i = ndi.gaussian_filter(i, 1.1)
    a = np.clip(i * 1.25, 0, 1) ** 1.05 * opacity
    t = np.clip(i, 0, 1)[..., None]
    lo = np.clip(t / 0.55, 0, 1); hi = np.clip((t - 0.55) / 0.45, 0, 1) ** 1.3
    rgb = (hexcol(cout) * (1 - lo) + hexcol(cmid) * lo) * (1 - hi) + hexcol(cin) * hi
    # the edge of the picture is empty
    edge = np.minimum(np.minimum(u, SIZE - 1 - u), np.minimum(v, SIZE - 1 - v))
    a = a * np.clip(edge / 10.0, 0, 1)
    return np.dstack([rgb, a[..., None] * 255]).clip(0, 255).astype(np.uint8)

made = {}
for name in HALOS:
    for k in range(3):
        im = Image.fromarray(texture(name, 11 + 37 * k + 7 * len(name)), 'RGBA')
        path = os.path.join(out_dir, '%s-%d.webp' % (name, k + 1))
        im.save(path, 'WEBP', quality=80, method=6)
        made[(name, k)] = im
    print(name, [os.path.getsize(os.path.join(out_dir, '%s-%d.webp' % (name, k + 1))) for k in range(3)])

# ── preview: what the page will do with them, at four instants ──
# layer k at phase f=(t+k/3)%1: moved along FLOW and scaled, opacity 1-|2f-1|
FLOW = {'braise': (0, -0.085, 0.03), 'givre': (0, 0.045, 0.03), 'seve': (0, -0.02, 0.07), 'amethyste': (0, 0, 0.08), 'or': (0, 0, 0.09), 'maree': (0.045, 0.025, 0.04), 'ecarlate': (0, 0, 0.09), 'ombre': (0, -0.055, 0.05), 'orage': (0, 0, 0.08)}
EDGE = {'braise': '#f4b878', 'givre': '#d6ecf7', 'seve': '#c4dea0', 'amethyste': '#dcc4f2', 'or': '#f2dc92', 'maree': '#7fd6cc', 'ecarlate': '#ee7a6c', 'ombre': '#9a86d0', 'orage': '#a9c4ff'}
def scene(name, t, card):
    S = int(round(card * (1 + 2 * MARGIN))); pad = int(card * 0.2)
    W = S + 2 * pad
    bg = Image.new('RGBA', (W, W), (58, 92, 58, 255))
    # a little of a board under it: darker cells
    for (cx, cy) in ((-1, 0), (1, 0), (0, -1), (0, 1)):
        cell = Image.new('RGBA', (card, card), (44, 60, 86, 255))
        bg.alpha_composite(cell, (W // 2 - card // 2 + cx * int(card * 1.24), W // 2 - card // 2 + cy * int(card * 1.24)))
    dx, dy, sc = FLOW[name]
    for k in range(3):
        f = (t + k / 3.0) % 1.0
        op = 1 - abs(2 * f - 1)
        s = 1 + sc * f
        size = int(round(S * s))
        lay = made[(name, k)].resize((size, size), Image.LANCZOS)
        al = lay.getchannel('A').point(lambda p: int(p * op)); lay.putalpha(al)
        ox = W // 2 - size // 2 + int(round(dx * f * S)); oy = W // 2 - size // 2 + int(round(dy * f * S))
        tmp = Image.new('RGBA', (W, W), (0, 0, 0, 0)); tmp.paste(lay, (ox, oy)); bg.alpha_composite(tmp)
    # the card, with a line of light on its edge
    from PIL import ImageDraw
    face = Image.new('RGBA', (card, card), (0, 0, 0, 0)); dr = ImageDraw.Draw(face)
    r = int(card * RADIUS); lw = max(1, round(card / 42))
    dr.rounded_rectangle((0, 0, card - 1, card - 1), r, fill=(36, 44, 72, 255), outline=tuple(int(c) for c in hexcol(EDGE[name])) + (255,), width=lw)
    bg.alpha_composite(face, (W // 2 - card // 2, W // 2 - card // 2))
    return bg.convert('RGB')
def sheet(card, path, zoom=1):
    rows = []
    for name in HALOS:
        tiles = [scene(name, t, card) for t in (0.0, 0.17, 0.33, 0.5)]
        r = Image.new('RGB', (sum(i.width for i in tiles), tiles[0].height)); x = 0
        for i in tiles: r.paste(i, (x, 0)); x += i.width
        rows.append(r)
    out = Image.new('RGB', (rows[0].width, sum(r.height for r in rows))); y = 0
    for r in rows: out.paste(r, (0, y)); y += r.height
    if zoom != 1: out = out.resize((out.width * zoom, out.height * zoom), Image.LANCZOS)
    out.save(path)
sheet(80, os.path.join(prev_dir, 'aura_plateau.png'), 2)
sheet(230, os.path.join(prev_dir, 'aura_zoom.png'))
