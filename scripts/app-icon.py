# The icon of the application, made from one picture.
#
#   python -I scripts/app-icon.py <source picture> <project root> [previewDir]
#
# The source is a full painting (resources/art/icone_dragon.jpg, 2048x2048: a
# dragon over a bridge held by three adventurers). An icon is seen at 48 to
# 192 pixels, under a round or rounded mask: the whole painting would be a
# blur there, so the icon is a square cut around the dragon (CROP below, in
# the pixels of the source), which keeps its head, its fire and the knight's
# shield inside the circle a launcher shows.
#
# What it writes:
#   public/icons/icon-192.png, icon-512.png, apple-touch-icon.png   the site
#   android/app/src/main/res/mipmap-*/ic_launcher*.png              the app
#       (ic_launcher_foreground.png is shown inset by 16.7 % on each side by
#        mipmap-anydpi-v26/ic_launcher.xml: it is the whole icon, which the
#        launcher masks; ic_launcher.png and ic_launcher_round.png are the
#        icons of Android 7 and older, masked here)
#   ios/App/App/Assets.xcassets/AppIcon.appiconset/AppIcon-512@2x.png
#   resources/icon.png                 the 1024 source of @capacitor/assets
#   resources/store/icone-512.png      the icon of the Play Store page, to be
#                                      uploaded in the Play Console by hand
#                                      (the store does not take it from the app)
# With a previewDir nothing is written in the project: only a sheet that shows
# the icon under each mask and at each size.
import sys, os
from PIL import Image, ImageDraw

CROP = (360, 180, 1900, 1720)          # left, top, right, bottom in the source
DENSITIES = {'ldpi': 0.75, 'mdpi': 1, 'hdpi': 1.5, 'xhdpi': 2, 'xxhdpi': 3, 'xxxhdpi': 4}
S = 4                                  # masks are drawn S times larger, then reduced


def mask(size, kind):
    m = Image.new('L', (size * S, size * S), 0)
    d = ImageDraw.Draw(m)
    if kind == 'round':
        d.ellipse((0, 0, size * S - 1, size * S - 1), fill=255)
    else:
        d.rounded_rectangle((0, 0, size * S - 1, size * S - 1), radius=int(size * S * 0.18), fill=255)
    return m.resize((size, size), Image.LANCZOS)


def sized(art, size):
    return art.resize((size, size), Image.LANCZOS)


def masked(art, size, kind):
    out = sized(art, size).convert('RGBA')
    out.putalpha(mask(size, kind))
    return out


def save(img, path):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    img.save(path, optimize=True)
    print(f'{os.path.getsize(path) // 1024:5d} KB  {img.size[0]:4d}  {path}')


def main():
    src, root = sys.argv[1], sys.argv[2]
    preview = sys.argv[3] if len(sys.argv) > 3 else None
    art = Image.open(src).convert('RGB').crop(CROP)
    assert art.size[0] == art.size[1], art.size
    if preview:
        os.makedirs(preview, exist_ok=True)
        sheet = Image.new('RGB', (1530, 360), (24, 26, 30))
        x = 20
        for kind in ('round', 'square', 'full'):
            tile = sized(art, 320) if kind == 'full' else masked(art, 320, kind)
            sheet.paste(tile, (x, 20), tile if tile.mode == 'RGBA' else None)
            x += 340
        for size in (192, 96, 72, 48):
            tile = masked(art, size, 'round')
            sheet.paste(tile, (x, 20), tile)
            x += size + 16
        sheet.save(os.path.join(preview, 'icone-apercu.png'))
        print('preview', os.path.join(preview, 'icone-apercu.png'))
        return
    j = lambda *p: os.path.join(root, *p)
    # the mean colour of the outer ring of the picture, darkened
    small = art.resize((32, 32), Image.LANCZOS)
    ring = [small.getpixel((x, y)) for x in range(32) for y in range(32) if x in (0, 31) or y in (0, 31)]
    edge = tuple(int(sum(p[i] for p in ring) / len(ring) * 0.6) for i in range(3))
    save(sized(art, 512), j('public', 'icons', 'icon-512.png'))
    save(sized(art, 192), j('public', 'icons', 'icon-192.png'))
    save(sized(art, 180), j('public', 'icons', 'apple-touch-icon.png'))
    for name, k in DENSITIES.items():
        d = j('android', 'app', 'src', 'main', 'res', 'mipmap-' + name)
        save(masked(art, round(48 * k), 'square'), os.path.join(d, 'ic_launcher.png'))
        save(masked(art, round(48 * k), 'round'), os.path.join(d, 'ic_launcher_round.png'))
        save(sized(art, round(108 * k)), os.path.join(d, 'ic_launcher_foreground.png'))
        # (what shows at the rim when a launcher slides the picture under its
        # mask: the dark of the painting's own edge, not a white line)
        save(Image.new('RGB', (round(108 * k),) * 2, edge), os.path.join(d, 'ic_launcher_background.png'))
    save(sized(art, 1024), j('ios', 'App', 'App', 'Assets.xcassets', 'AppIcon.appiconset', 'AppIcon-512@2x.png'))
    save(sized(art, 1024), j('resources', 'icon.png'))
    save(sized(art, 512), j('resources', 'store', 'icone-512.png'))


main()
