# The matter a kill throws for the ember and frost halos, and that of the
# "Cendres" animation: made from a noise like the aura of the halos
# (halo-aura.py), in the same quiet colours, in place of painted icons (a
# flame, a splinter, a lump of lava, a puff of smoke), which read as clip-art.
#   spark      an ember: a hot point with a short tail
#   lick-1/2   a tongue of flame
#   frost      a breath of cold, with its grains of ice
#   sliver     a splinter of ice
#   char       the face of a card turned to charcoal, with a few live veins
#   burnline   the edge of the fire that climbs it
#   ash-1/2    a flake of ash
#   wisp       a wisp of smoke
# usage: python -I fx-matter.py <outDir (public/images/fx)> <previewDir>
import sys, os
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from scipy import ndimage as ndi

out_dir, prev_dir = sys.argv[1:3]
os.makedirs(out_dir, exist_ok=True); os.makedirs(prev_dir, exist_ok=True)

def hexcol(h): return np.array([int(h[i:i + 2], 16) for i in (1, 3, 5)], np.float32)

def fbm(seed, w, h, sx, sy, octaves=4):
    """a noise spread evenly between 0 and 1; sx, sy: the size of its largest grain, in pixels"""
    rng = np.random.default_rng(seed); out = 0; amp = 1.0
    for o in range(octaves):
        n = ndi.gaussian_filter(rng.standard_normal((h, w)).astype(np.float32), (sy / 2 ** o, sx / 2 ** o), mode='reflect')
        out = out + amp * n / n.std(); amp *= 0.55
    r = out.ravel().argsort().argsort().reshape(out.shape) / float(out.size - 1)
    return r.astype(np.float32)

def ramp(i, stops):
    """colour of an intensity (0..1) along stops [(at, '#hex'), ...]"""
    i = np.clip(i, 0, 1); out = np.zeros(i.shape + (3,), np.float32)
    for (a, ca), (b, cb) in zip(stops, stops[1:]):
        t = np.clip((i - a) / (b - a), 0, 1)[..., None]
        seg = ((i >= a) & (i <= b))[..., None]
        out = np.where(seg, hexcol(ca) * (1 - t) + hexcol(cb) * t, out)
    out = np.where((i < stops[0][0])[..., None], hexcol(stops[0][1]), out)
    return out

def save(name, rgb, alpha):
    a = np.clip(alpha, 0, 1)
    img = Image.fromarray(np.dstack([np.clip(rgb, 0, 255), a * 255]).astype(np.uint8), 'RGBA')
    img.save(os.path.join(out_dir, name + '.webp'), quality=90, method=6)
    return img

FIRE = [(0.0, '#8f2a17'), (0.45, '#e8792c'), (0.78, '#f7c268'), (1.0, '#fff1c9')]
made = {}

# ── an ember ──
def spark():
    S = 64; y, x = np.mgrid[0:S, 0:S].astype(np.float32); cx, cy = S / 2, S * 0.42
    d = np.hypot(x - cx, (y - cy) * np.where(y > cy, 0.5, 1.0))        # (a tail under it: it rises)
    core, glow = np.exp(-(d / 3.2) ** 2), np.exp(-(d / 11.0) ** 2)
    i = np.clip(core + 0.5 * glow, 0, 1)
    return save('spark', ramp(i, FIRE), np.clip(core * 1.1 + glow * 0.5, 0, 1))

# ── a tongue of flame ──
def lick(seed):
    W, H = 128, 192; y, x = np.mgrid[0:H, 0:W].astype(np.float32)
    v = 1 - y / H                                                        # 0 at the foot, 1 at the tip
    sway = (fbm(seed + 3, W, H, 400, 26, 2)[:, :1] - 0.5) * 30 * v[:, :1]  # the tongue leans as it rises
    half = W * 0.30 * np.clip(np.sin(np.pi * np.clip(v, 0, 1) ** 0.62), 0, 1) ** 0.9 + 0.5                # a drop: round at the foot, a point at the tip
    side = np.abs(x - W / 2 - sway) / np.maximum(half, 1e-3)
    n = fbm(seed, W, H, 13, 44, 3)
    i = np.clip((1 - side ** 1.3) * 1.05 + (n - 0.5) * 0.9 - v * 0.3 - 0.08, 0, 1)
    return save('lick-%d' % (seed % 10), ramp(i * 0.9, FIRE), np.clip(i * 1.7, 0, 1) ** 1.2 * 0.95)

# ── a breath of cold ──
def frost():
    S = 256; y, x = np.mgrid[0:S, 0:S].astype(np.float32); d = np.hypot(x - S / 2, y - S / 2) / (S / 2)
    n = fbm(12, S, S, 24, 24, 4)
    mist = np.clip((1 - d / 0.96) * 1.25 + (n - 0.5) * 1.0, 0, 1) ** 1.25    # ragged at its edge
    mist = mist * (0.45 + 0.55 * np.clip(d / 0.55, 0, 1))                    # lighter in its middle: the card shows
    rng = np.random.default_rng(13); grains = np.zeros((S, S), np.float32)
    for k in range(120):                                                      # grains of ice, more of them outward
        r, a = (0.2 + 0.72 * rng.random() ** 0.7) * S / 2, rng.uniform(0, 2 * np.pi)
        px, py = int(S / 2 + np.cos(a) * r), int(S / 2 + np.sin(a) * r)
        if 0 <= px < S and 0 <= py < S: grains[py, px] += rng.uniform(0.5, 1.0) * (3.0 if k % 9 == 0 else 1.0)
    grains = np.clip(ndi.gaussian_filter(grains, 1.0) * 16 + ndi.gaussian_filter(grains, 2.6) * 22, 0, 1)
    i = np.clip(mist * 0.62 + grains, 0, 1)
    rgb = ramp(np.clip(mist * 0.6 + grains, 0, 1), [(0.0, '#5f9cc6'), (0.5, '#a9d6f0'), (1.0, '#f6fcff')])
    return save('frost', rgb, i * np.clip((1.0 - d) / 0.12, 0, 1))

# ── a splinter of ice ──
def sliver():
    W, H, K = 48, 144, 6; big = Image.new('RGBA', (W * K, H * K), (0, 0, 0, 0)); dr = ImageDraw.Draw(big)
    P = lambda px, py: (px * W * K, py * H * K)
    top, bot, l, r, mid = P(0.50, 0.02), P(0.50, 0.98), P(0.30, 0.40), P(0.70, 0.40), P(0.50, 0.40)   # a straight needle
    dr.polygon([top, mid, bot, l], fill=(236, 248, 255, 235))           # the lit face
    dr.polygon([top, r, bot, mid], fill=(176, 220, 244, 225))           # the face in shade
    dr.line([top, bot], fill=(255, 255, 255, 255), width=K // 2)         # the ridge between them
    small = big.resize((W, H), Image.LANCZOS)
    glow = small.filter(ImageFilter.GaussianBlur(3.5))
    a = np.asarray(small, np.float32); g = np.asarray(glow, np.float32)
    alpha = np.clip(a[..., 3] / 255 + g[..., 3] / 255 * 0.45, 0, 1)
    rgb = np.where(a[..., 3:4] > 8, a[..., :3], np.array([170, 216, 244], np.float32))
    return save('sliver', rgb, alpha)

# ── the face of a card turned to charcoal ──
def char():
    S = 256; y, x = np.mgrid[0:S, 0:S].astype(np.float32)
    base = fbm(21, S, S, 34, 34, 4); grain = fbm(22, S, S, 5, 5, 2)
    rgb = ramp(base * 0.75 + grain * 0.25, [(0.0, '#14100e'), (0.6, '#2b2420'), (1.0, '#4a3f38')])
    ridge = np.abs(fbm(23, S, S, 30, 30, 3) - 0.5)                        # the lines where two grains meet: live veins
    vein = np.clip(1 - ridge / 0.018, 0, 1) * np.clip((fbm(24, S, S, 60, 60, 2) - 0.35) / 0.3, 0, 1)
    glow = ndi.gaussian_filter(vein, 3.0)
    heat = np.clip(vein * 0.9 + glow * 1.1, 0, 1)[..., None]
    rgb = rgb * (1 - heat) + ramp(np.clip(vein + glow * 0.5, 0, 1), FIRE) * heat
    q = np.maximum(np.abs(x - S / 2), np.abs(y - S / 2)) - (S / 2 - 30)   # a rounded square, like the card
    qx, qy = np.abs(x - S / 2) - (S / 2 - 30), np.abs(y - S / 2) - (S / 2 - 30)
    d = np.hypot(np.maximum(qx, 0), np.maximum(qy, 0)) + np.minimum(np.maximum(qx, qy), 0) - 28
    return save('char', rgb, np.clip(-d / 2.0, 0, 1))

# ── the edge of the fire ──
def burnline():
    W, H = 256, 112; y, x = np.mgrid[0:H, 0:W].astype(np.float32)
    rng = np.random.default_rng(31)
    wob = ndi.gaussian_filter1d(rng.standard_normal(W).astype(np.float32), 16, mode='reflect'); wob = wob / np.abs(wob).max()
    y0 = H * 0.74 + wob * 6                                               # the line itself, near the foot of the picture
    tall = ndi.gaussian_filter1d(rng.standard_normal(W).astype(np.float32), 7, mode='reflect')
    tall = (tall - tall.min()) / (tall.max() - tall.min())
    h = H * (0.16 + 0.50 * tall ** 1.6)                                   # how high the flames lick, along the line
    above = (y0[None, :] - y) / h[None, :]                                # 0 on the line, 1 at the tip
    n = fbm(32, W, H, 9, 30, 3)
    flame = np.where(above >= 0, np.clip(1 - above, 0, 1) ** 1.3 * (0.55 + 0.75 * n) - above * 0.15, 0)
    under = np.where(above < 0, np.exp(-((y - y0[None, :]) / 7.0) ** 2) * 0.7, 0)   # the glow left on the ash
    core = np.exp(-((y - y0[None, :]) / 2.4) ** 2)
    i = np.clip(np.maximum(flame, under) * 0.95 + core, 0, 1)
    edge = np.clip(np.minimum(x, W - 1 - x) / 22.0, 0, 1)                 # fades at both ends
    return save('burnline', ramp(i, FIRE), np.clip(i * 1.35, 0, 1) ** 1.15 * edge)

# ── a flake of ash ──
def ash(seed):
    S = 64; y, x = np.mgrid[0:S, 0:S].astype(np.float32)
    rng = np.random.default_rng(seed); ang = rng.uniform(0, np.pi)
    u = (x - S / 2) * np.cos(ang) + (y - S / 2) * np.sin(ang); w = -(x - S / 2) * np.sin(ang) + (y - S / 2) * np.cos(ang)
    d = np.hypot(u / 21.0, w / 11.0)                                      # a long flake, turned any way
    n = fbm(seed, S, S, 9, 9, 3)
    shape = np.clip((1 - d + (n - 0.5) * 0.9) / 0.16, 0, 1)
    tone = fbm(seed + 1, S, S, 6, 6, 2)
    rgb = ramp(tone, [(0.0, '#3a3431'), (0.6, '#6e6661'), (1.0, '#a59c94')])
    rim = np.clip(shape - ndi.shift(shape, (2.5, 0), order=1), 0, 1)[..., None]   # its lower edge still glows
    rgb = rgb * (1 - rim * 0.8) + hexcol('#f0a050') * rim * 0.8
    return save('ash-%d' % (seed % 10), rgb, shape * 0.95)

# ── a wisp of smoke ──
def wisp():
    W, H = 192, 288; y, x = np.mgrid[0:H, 0:W].astype(np.float32)
    v = 1 - y / H
    sway = (fbm(41, W, H, 600, 46, 2)[:, :1] - 0.5) * 70 * v[:, :1]
    half = W * (0.10 + 0.30 * v ** 0.8)
    side = np.abs(x - W / 2 - sway) / half
    n = fbm(42, W, H, 22, 46, 4)
    i = np.clip((1 - side ** 1.6) * 1.1 + (n - 0.5) * 1.1, 0, 1) * np.clip(v / 0.12, 0, 1) * np.clip((1 - v) / 0.35, 0, 1)
    rgb = ramp(n, [(0.0, '#4b443f'), (0.6, '#7d746c'), (1.0, '#aaa197')])
    return save('wisp', rgb, np.clip(i, 0, 1) ** 1.3 * 0.6)

for name, img in (('spark', spark()), ('lick-1', lick(1)), ('lick-2', lick(2)), ('frost', frost()), ('sliver', sliver()),
                  ('char', char()), ('burnline', burnline()), ('ash-1', ash(51)), ('ash-2', ash(52)), ('wisp', wisp())):
    made[name] = img; print(name, img.size, os.path.getsize(os.path.join(out_dir, name + '.webp')))

# a sheet of everything, on the dark of the board
T = 210; sheet = Image.new('RGBA', (T * len(made), T + 10), (38, 32, 28, 255))
for k, (name, img) in enumerate(made.items()):
    t = img.copy(); t.thumbnail((T - 24, T - 24)); sheet.alpha_composite(t, (k * T + (T - t.width) // 2, 5 + (T - t.height) // 2))
sheet.save(os.path.join(prev_dir, 'matter.png'))
