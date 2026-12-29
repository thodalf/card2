# A family of portraits cut out of one sheet (see SHEET_FAMILIES in App.jsx).
# The sheet is a square picture of full-body characters on one flat colour,
# magenta, which is keyed out here. Four uses:
#
#   python -I scripts/sheet-family.py scene <picture> <x0,y0,size> <out fond.jpg>
#       the scene every character of a family stands on: a square cut of a
#       larger picture, 768x768, softened so that the character stands out
#   python -I scripts/sheet-family.py wide <picture> <out.webp>
#       the same picture as a place of the campaign, 1280x720
#   python -I scripts/sheet-family.py cut <sheet> <outDir> <previewDir> id=fond.jpg[=glow] ...
#       the characters, in reading order (row by row, left to right), each with
#       the scene of its family (a file of outDir). Writes <id>_fg.webp
#       (768x768, the cut-out, for the zoom and the campaign) and <id>.jpg
#       (512x512, the character on its scene, shown everywhere else), and a
#       sheet of all of them in previewDir.
#       "glow": the character is wrapped in a light of its own (a ghost): every
#       trace of the key is taken out of it, where the others keep their
#       purples and pinks.
#   python -I scripts/sheet-family.py icons <sheet> <outDir> <previewDir> <size> name ...
#       a sheet of objects instead of characters (the crowns of the campaign):
#       each one, in reading order, as <name>.webp, a square of <size> pixels
#       with the object in its middle. "-" as a name skips that object, and
#       "name=glow" is an object with a light of its own (a shining crystal),
#       as for a character.
#   python -I scripts/sheet-family.py pieces <sheet> <outDir> name=width ...
#       pieces of the interface (the wooden planks of the buttons): each one
#       cut to its own edges, at its own proportions, <width> pixels wide.
#
# The frame is the one of the earlier families: in the 768 box the character
# is 660 tall at most, its feet at 732, centred.
import sys, os
import numpy as np
from PIL import Image, ImageFilter
from scipy import ndimage as ndi

BOX, TALL, WIDE, FEET = 768, 660, 700, 732
HI = 215.0          # as magenta as the ground: nothing of the character
LO = 70.0           # under this the pixel is the character's own colour

def scene(src, crop, out):
    x0, y0, size = [int(v) for v in crop.split(',')]
    im = Image.open(src).convert('RGB').crop((x0, y0, x0 + size, y0 + size)).resize((BOX, BOX), Image.LANCZOS)
    im = im.filter(ImageFilter.GaussianBlur(1.3))
    a = np.asarray(im).astype(np.float32)
    grey = a.mean(axis=2, keepdims=True)
    a = (grey + (a - grey) * 0.9) * 0.93          # a little less colour, a little darker
    Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)).save(out, 'JPEG', quality=84, progressive=True)
    print(out, os.path.getsize(out))

def wide(src, out):
    im = Image.open(src).convert('RGB')
    w, h = im.size
    th = int(round(w * 9 / 16))
    if th <= h: im = im.crop((0, (h - th) // 2, w, (h - th) // 2 + th))
    else:
        tw = int(round(h * 16 / 9)); im = im.crop(((w - tw) // 2, 0, (w - tw) // 2 + tw, h))
    im.resize((1280, 720), Image.LANCZOS).save(out, 'WEBP', quality=82, method=6)
    print(out, os.path.getsize(out))

def key(rgb, lo):
    """the sheet without its ground: premultiplied RGBA, floats"""
    p = rgb.astype(np.float32)
    h, w, _ = p.shape
    c = 24
    corners = np.concatenate([p[:c, :c].reshape(-1, 3), p[:c, -c:].reshape(-1, 3), p[-c:, :c].reshape(-1, 3), p[-c:, -c:].reshape(-1, 3)])
    K = np.median(corners, axis=0)
    m = np.minimum(p[..., 0], p[..., 2]) - p[..., 1]
    k = np.clip((m - lo) / (HI - lo), 0, 1)          # how much of the ground is in the pixel
    a = 1 - k
    pm = np.clip(p - k[..., None] * K, 0, 255)       # the character's part, premultiplied
    return pm, a, m

def despill(pm, a, m, glow):
    """the pink that the ground left on the character's rim (everywhere for a glow)"""
    solid = a > 0.999
    if glow: wgt = np.ones_like(a)
    else:
        d = ndi.distance_transform_edt(solid)
        wgt = np.clip(1 - (d - 1) / 3.0, 0, 1)
    al = np.maximum(a, 1e-3)[..., None]
    f = pm / al
    s = np.maximum(0, np.minimum(f[..., 0], f[..., 2]) - f[..., 1]) * wgt
    f[..., 0] -= s; f[..., 2] -= s
    return np.clip(f, 0, 255) * a[..., None]

# The smallest object of a sheet against its largest: under that share a shape is
# taken for a stray piece. A sheet that holds a small object beside large ones (a
# glint next to a coin) is cut with SHEET_MIN_SHARE=0.02 in the environment.
MIN_SHARE = float(os.environ.get('SHEET_MIN_SHARE', 0.15))

def shapes(rgb, a, count):
    """the `count` largest shapes of the sheet, in reading order, the small
    pieces going to the nearest one: (labels, {shape: its labels}, order, all)"""
    # the pieces of one character are joined by growing the shapes a little;
    # two characters that nearly touch (a wing against a wing) are joined by
    # it too, so the growth is tried smaller until the count is right
    for grow in (5, 2, 1, 0):
        mask = ndi.binary_dilation(a > 0.25, iterations=grow) if grow else a > 0.25
        lab, n = ndi.label(mask)
        areas = ndi.sum(mask, lab, range(1, n + 1))
        order = np.argsort(areas)[::-1]
        main = [int(i) + 1 for i in order[:count]]
        if len(main) == count and areas[main[-1] - 1] >= MIN_SHARE * areas[main[0] - 1]: break
    else:
        sys.exit('found %d shapes, %d asked' % (len(main), count))
    if grow < 5: print('shapes grown by', grow)
    boxes = ndi.find_objects(lab)
    own = {i: [i] for i in main}
    def gap(b1, b2):
        dy = max(0, b1[0].start - b2[0].stop, b2[0].start - b1[0].stop)
        dx = max(0, b1[1].start - b2[1].stop, b2[1].start - b1[1].stop)
        return max(dx, dy)
    for i in range(1, n + 1):
        if i in own or areas[i - 1] < 60: continue
        near = min(main, key=lambda j: gap(boxes[i - 1], boxes[j - 1]))
        if gap(boxes[i - 1], boxes[near - 1]) <= 40: own[near].append(i)
    # reading order: rows by the middle of each shape, then left to right
    mid = {i: ((boxes[i - 1][0].start + boxes[i - 1][0].stop) / 2, (boxes[i - 1][1].start + boxes[i - 1][1].stop) / 2) for i in main}
    by_y = sorted(main, key=lambda i: mid[i][0])
    rows, row = [], [by_y[0]]
    for i in by_y[1:]:
        if mid[i][0] - mid[row[-1]][0] > rgb.shape[0] * 0.18: rows.append(row); row = [i]
        else: row.append(i)
    rows.append(row)
    ordered = [i for r in rows for i in sorted(r, key=lambda i: mid[i][1])]
    print('rows', [len(r) for r in rows])
    return lab, own, ordered, main

def cut(sheet, out_dir, prev_dir, items):
    os.makedirs(prev_dir, exist_ok=True)
    rgb = np.asarray(Image.open(sheet).convert('RGB'))
    pm, a, m = key(rgb, LO)
    lab, own, ordered, main = shapes(rgb, a, len(items))
    cards = []
    for item, i in zip(items, ordered):
        parts = item.split('=')
        cid, fond, glow = parts[0], parts[1], len(parts) > 2 and parts[2] == 'glow'
        mine = np.isin(lab, own[i])
        if glow:
            pmg, ag, mg = key(rgb, 0.0)
            src_pm, src_a, src_m = pmg, ag, mg
            mine = ndi.binary_dilation(mine, iterations=14)
            for j in main:
                if j != i: mine &= ~np.isin(lab, own[j])
        else: src_pm, src_a, src_m = pm, a, m
        al = np.where(mine, src_a, 0)
        col = despill(src_pm * mine[..., None], al, src_m, glow)
        ys, xs = np.where(al > 0.04)
        y0, y1, x0, x1 = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1
        rgba = np.dstack([col[y0:y1, x0:x1], al[y0:y1, x0:x1] * 255.0])
        s = min(TALL / (y1 - y0), WIDE / (x1 - x0))
        w, h = max(1, int(round((x1 - x0) * s))), max(1, int(round((y1 - y0) * s)))
        chans = [Image.fromarray(rgba[..., c].astype(np.float32), 'F').resize((w, h), Image.LANCZOS) for c in range(4)]
        small = np.dstack([np.asarray(c) for c in chans])
        box = np.zeros((BOX, BOX, 4), np.float32)
        px, py = (BOX - w) // 2, FEET - h
        box[py:py + h, px:px + w] = small
        alpha = np.clip(box[..., 3], 0, 255)
        alpha[alpha < 6] = 0
        straight = np.clip(box[..., :3] / np.maximum(alpha[..., None] / 255.0, 1e-3), 0, 255)
        fg = Image.fromarray(np.dstack([straight, alpha]).astype(np.uint8), 'RGBA')
        fg_path = os.path.join(out_dir, cid + '_fg.webp')
        fg.save(fg_path, 'WEBP', quality=88, method=6)
        card = Image.open(os.path.join(out_dir, fond)).convert('RGBA').resize((BOX, BOX), Image.LANCZOS)
        card.alpha_composite(fg)
        jpg_path = os.path.join(out_dir, cid + '.jpg')
        card.convert('RGB').resize((512, 512), Image.LANCZOS).save(jpg_path, 'JPEG', quality=86, progressive=True)
        print('%-22s %4dx%-4d scale %.2f  fg %6d  jpg %6d%s' % (cid, x1 - x0, y1 - y0, s, os.path.getsize(fg_path), os.path.getsize(jpg_path), '  glow' if glow else ''))
        cards.append((cid, fg, card.convert('RGB')))
    # the sheet to look at: each card, and its cut-out on a dark and on a pale ground
    T = 384
    out = Image.new('RGB', (T * len(cards), T * 3), (20, 20, 24))
    for n, (cid, fg, card) in enumerate(cards):
        out.paste(card.resize((T, T), Image.LANCZOS), (n * T, 0))
        for r, ground in ((1, (24, 26, 34)), (2, (214, 208, 190))):
            g = Image.new('RGBA', (BOX, BOX), ground + (255,)); g.alpha_composite(fg)
            out.paste(g.convert('RGB').resize((T, T), Image.LANCZOS), (n * T, r * T))
    name = os.path.splitext(os.path.basename(sheet))[0]
    out.save(os.path.join(prev_dir, name + '_apercu.jpg'), quality=88)
    print(os.path.join(prev_dir, name + '_apercu.jpg'))

def icons(sheet, out_dir, prev_dir, size, names):
    os.makedirs(prev_dir, exist_ok=True); os.makedirs(out_dir, exist_ok=True)
    size = int(size)
    rgb = np.asarray(Image.open(sheet).convert('RGB'))
    pm, a, m = key(rgb, LO)
    lab, own, ordered, main = shapes(rgb, a, len(names))
    BIG = 512                      # the size of the sheet to look at
    made = []
    for name, i in zip(names, ordered):
        name, _, kind = name.partition('=')
        mine = np.isin(lab, own[i])
        al = np.where(mine, a, 0)
        col = despill(pm * mine[..., None], al, m, kind == 'glow')
        ys, xs = np.where(al > 0.04)
        y0, y1, x0, x1 = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1
        rgba = np.dstack([col[y0:y1, x0:x1], al[y0:y1, x0:x1] * 255.0])
        def fit(box):
            s = box * 0.94 / max(y1 - y0, x1 - x0)
            w, h = max(1, int(round((x1 - x0) * s))), max(1, int(round((y1 - y0) * s)))
            chans = [Image.fromarray(rgba[..., c].astype(np.float32), 'F').resize((w, h), Image.LANCZOS) for c in range(4)]
            small = np.dstack([np.asarray(c) for c in chans])
            out = np.zeros((box, box, 4), np.float32)
            px, py = (box - w) // 2, (box - h) // 2
            out[py:py + h, px:px + w] = small
            alpha = np.clip(out[..., 3], 0, 255)
            alpha[alpha < 6] = 0
            straight = np.clip(out[..., :3] / np.maximum(alpha[..., None] / 255.0, 1e-3), 0, 255)
            return Image.fromarray(np.dstack([straight, alpha]).astype(np.uint8), 'RGBA')
        made.append((name, fit(BIG)))
        if name == '-': continue
        path = os.path.join(out_dir, name + '.webp')
        fit(size).save(path, 'WEBP', quality=90, method=6)
        print('%-16s %4dx%-4d %6d' % (name, x1 - x0, y1 - y0, os.path.getsize(path)))
    # the sheet to look at: each object large on a dark and on a pale ground,
    # and under it at the sizes the game shows it
    out = Image.new('RGB', (BIG * len(made), BIG * 2 + 90), (20, 20, 24))
    for n, (name, im) in enumerate(made):
        for r, ground in ((0, (36, 24, 14)), (1, (214, 200, 160))):
            g = Image.new('RGBA', (BIG, BIG), ground + (255,)); g.alpha_composite(im)
            out.paste(g.convert('RGB'), (n * BIG, r * BIG))
        x = n * BIG + 30
        for px in (17, 36, 44, 72):
            t = im.resize((px, px), Image.LANCZOS)
            g = Image.new('RGBA', (px, px), (36, 24, 14, 255)); g.alpha_composite(t)
            out.paste(g.convert('RGB'), (x, BIG * 2 + (90 - px) // 2)); x += px + 26
    name = os.path.splitext(os.path.basename(sheet))[0]
    out.save(os.path.join(prev_dir, name + '_apercu.jpg'), quality=88)
    print(os.path.join(prev_dir, name + '_apercu.jpg'))

def pieces(sheet, out_dir, names):
    """pieces of the interface (the wooden planks of the buttons): each object
    cut to its own edges and kept at its own proportions, <name>.webp, `width`
    pixels wide (name=width)"""
    os.makedirs(out_dir, exist_ok=True)
    rgb = np.asarray(Image.open(sheet).convert('RGB'))
    pm, a, m = key(rgb, LO)
    lab, own, ordered, main = shapes(rgb, a, len(names))
    for spec, i in zip(names, ordered):
        name, _, width = spec.partition('=')
        mine = np.isin(lab, own[i])
        al = np.where(mine, a, 0)
        col = despill(pm * mine[..., None], al, m, False)
        ys, xs = np.where(al > 0.5)
        y0, y1, x0, x1 = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1
        alpha = al[y0:y1, x0:x1]
        straight = np.clip(col[y0:y1, x0:x1] / np.maximum(alpha[..., None], 1e-3), 0, 255)
        im = Image.fromarray(np.dstack([straight, alpha * 255.0]).astype(np.uint8), 'RGBA')
        w = int(width or (x1 - x0)); h = int(round((y1 - y0) * w / (x1 - x0)))
        path = os.path.join(out_dir, name + '.webp')
        im.resize((w, h), Image.LANCZOS).save(path, 'WEBP', quality=88, method=6)
        print('%-16s %4dx%-4d -> %dx%d %6d' % (name, x1 - x0, y1 - y0, w, h, os.path.getsize(path)))

mode = sys.argv[1]
if mode == 'pieces': pieces(sys.argv[2], sys.argv[3], sys.argv[4:])
elif mode == 'scene': scene(*sys.argv[2:5])
elif mode == 'wide': wide(*sys.argv[2:4])
elif mode == 'cut': cut(sys.argv[2], sys.argv[3], sys.argv[4], sys.argv[5:])
elif mode == 'icons': icons(sys.argv[2], sys.argv[3], sys.argv[4], sys.argv[5], sys.argv[6:])
else: sys.exit('scene | wide | cut | icons | pieces')
