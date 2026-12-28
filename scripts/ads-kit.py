# The HTML5 media kit for a Google Ads campaign, built from the game's own
# pictures: animated banners in the usual display sizes (one folder and one ZIP
# each, in French and in English), and one full-screen HTML5 asset for an App
# campaign. Written against Google's published requirements:
#   uploaded display ads (support.google.com/google-ads/answer/1722096): a ZIP
#   of 600 KB at most and 40 files at most, HTML, CSS, JS, GIF, PNG, JPG and SVG
#   only (no WebP), <meta name="ad.size">, relative paths, no local storage,
#   every tag closed explicitly, Google Fonts as the only outside reference;
#   HTML5 assets of App campaigns (answer/9981650): a ZIP of 5 MB at most,
#   <meta name="ad.orientation">, the way out through ExitApi.exit().
# usage: python -I scripts/ads-kit.py <outDir (resources/ads)>
# then scripts/ads-kit-render.mjs draws the still version of each banner.
import sys, os, shutil, zipfile, json
from string import Template
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = sys.argv[1]
CARD = os.path.join(ROOT, 'public', 'images', 'card')
PICS = {'a': 'homme_chevalier.jpg', 'e': 'orc_berserker.jpg', 'f1': 'reine.jpg', 'f2': 'dragon.jpg', 'f3': 'mage.jpg'}
FONT = '<link href="https://fonts.googleapis.com/css?family=Cinzel:700,900" rel="stylesheet">'

TEXT = {
    'fr': {'sub': 'Jeu de cartes tactique', 't1': 'Posez vos régiments', 't2': 'Attaquez. Encerclez.', 't3': 'Campagne, IA et duels en ligne',
           'cta': 'Jouer maintenant', 'cta_s': 'Jouer', 'hint': 'Touchez votre régiment pour attaquer', 'again': 'Encore un coup !', 'win': 'Victoire !', 'install': 'Installer le jeu'},
    'en': {'sub': 'Tactical card game', 't1': 'Place your regiments', 't2': 'Attack. Encircle.', 't3': 'Campaign, AI and online duels',
           'cta': 'Play now', 'cta_s': 'Play', 'hint': 'Tap your regiment to attack', 'again': 'One more blow!', 'win': 'Victory!', 'install': 'Install the game'},
}

# size: where everything sits (pixels). icon (x, y, size) | title (x, y, font, align) | sub (x, y, font)
# | stage (centre x, centre y, card) | tag (x, y, width, font) | cta (x, y, w, h, font, short?)
SIZES = {
    (300, 250): dict(title=(0, 12, 24, 'c'), sub=(0, 43, 10), stage=(150, 118, 78), tag=(10, 168, 280, 13), cta=(70, 197, 160, 36, 14, 0)),
    (336, 280): dict(title=(0, 14, 27, 'c'), sub=(0, 49, 11), stage=(168, 134, 88), tag=(10, 190, 316, 14), cta=(83, 224, 170, 38, 15, 0)),
    (300, 600): dict(icon=(114, 26, 72), title=(0, 112, 26, 'c'), sub=(0, 148, 11), stage=(150, 290, 124), tag=(20, 392, 260, 17), cta=(45, 478, 210, 50, 18, 0)),
    (160, 600): dict(icon=(48, 22, 64), title=(0, 100, 23, 'c', 1), sub=(0, 162, 8), stage=(80, 268, 68), tag=(8, 330, 144, 13), cta=(10, 520, 140, 42, 12, 0)),
    (728, 90):  dict(icon=(12, 13, 64), title=(88, 16, 24, 'l'), sub=(89, 52, 10), stage=(412, 45, 66), tag=(488, 27, 112, 12), cta=(608, 25, 110, 40, 13, 1)),
    (970, 250): dict(icon=(32, 36, 92), title=(142, 44, 44, 'l'), sub=(144, 102, 15), stage=(760, 125, 150), tag=(142, 142, 440, 20), cta=(142, 186, 210, 46, 18, 0)),
    (320, 100): dict(icon=(8, 8, 44), title=(60, 9, 15, 'l'), stage=(262, 50, 52), tag=(60, 35, 140, 11), cta=(60, 62, 120, 28, 12, 1)),
    (320, 50):  dict(icon=(4, 4, 42), title=(52, 6, 15, 'l'), tag=(52, 28, 176, 10), cta=(232, 10, 82, 30, 12, 1)),
    (468, 60):  dict(icon=(6, 6, 48), title=(62, 8, 19, 'l'), tag=(62, 37, 186, 10), stage=(300, 30, 44), cta=(360, 12, 100, 36, 13, 1)),
}

CSS = Template('''*{box-sizing:border-box;margin:0;padding:0}
html,body{width:${w}px;height:${h}px;overflow:hidden;background:#120d09}
body{position:relative;font-family:'Cinzel',Georgia,'Times New Roman',serif;color:#fde9b0;cursor:pointer;-webkit-font-smoothing:antialiased}
.bg{position:absolute;left:0;top:0;width:100%;height:100%;background:url(img/bg.jpg) center/cover no-repeat;transform:scale(1.14);animation:bg 12s ease-out forwards}
.shade{position:absolute;left:0;top:0;width:100%;height:100%;background:${shade}}
.edge{position:absolute;left:0;top:0;width:100%;height:100%;border:1px solid #8a6a2a}
.icon{position:absolute;border-radius:22%;box-shadow:0 2px 6px rgba(0,0,0,.7);opacity:0;animation:tin .5s ease-out .1s both}
.title{position:absolute;font-weight:900;letter-spacing:.04em;line-height:1.08;white-space:nowrap;color:#f6d98a;text-shadow:0 2px 4px #000,0 0 12px rgba(0,0,0,.8);opacity:0;animation:tin .5s ease-out .3s both}
.sub{position:absolute;font-weight:700;letter-spacing:.18em;text-transform:uppercase;white-space:nowrap;color:#d8c7a0;text-shadow:0 1px 3px #000;opacity:0;animation:tin .5s ease-out .5s both}
.tag{position:absolute;font-weight:700;line-height:1.2;color:#fff3d6;text-shadow:0 1px 3px #000,0 0 8px #000;opacity:0}
.t1{animation:tin .4s ease-out ${d1}s both,tout .3s ease-in ${o1}s forwards}
.t2{animation:tin .4s ease-out ${d2}s both,tout .3s ease-in ${o2}s forwards}
.t3{animation:tin .4s ease-out ${d3}s both}
.cta{position:absolute;display:block;text-align:center;font-weight:900;letter-spacing:.03em;white-space:nowrap;color:#2a1a06;border:1px solid #6e4b10;border-radius:8px;background:linear-gradient(#f9df8c,#d9a93a 55%,#b8851f);box-shadow:0 2px 0 #5c3d0c,0 4px 10px rgba(0,0,0,.6);opacity:0;animation:tin .4s ease-out ${dc}s both,pulse 1.4s ease-in-out ${dp}s 5}
.card{position:absolute;border-radius:11%;overflow:hidden;background:#1a1410;box-shadow:0 3px 8px rgba(0,0,0,.75);opacity:0}
.card img{display:block;width:100%;height:100%}
.card u{position:absolute;left:0;top:0;width:100%;height:100%;border-radius:11%;border:2px solid #5b9bff;background:radial-gradient(circle,rgba(0,0,0,0) 38%,rgba(0,0,0,.55) 100%)}
.foe u{border-color:#e25a4e}
.gold u{border-color:#e8c460}
.n{position:absolute;width:26%;text-align:center;font-family:Arial,Helvetica,sans-serif;font-weight:700;color:#fff;text-shadow:0 1px 2px #000,0 0 3px #000}
.n i{font-style:normal;display:block}
.n .v1{position:absolute;left:0;top:0;width:100%;opacity:0;color:#ffd0a0;animation:tin .2s linear 2.5s both}
.n .v0.w{animation:tout .2s linear 2.5s forwards}
.x1{left:4%}.x2{left:37%}.x3{left:70%}.y1{top:5%}.y2{top:38%}.y3{top:71%}
.A{animation:drop .5s ease-out .7s both,lunge .38s ease-in-out 2.3s,lunge .38s ease-in-out 3.9s,gone .4s ease-in 5.2s forwards}
.E{animation:drop .5s ease-out 1.3s both,shake .4s linear 2.45s,die .5s ease-in 4.05s forwards}
.hit{position:absolute;border-radius:50%;background:radial-gradient(circle,#fff 0%,#ffd27a 30%,rgba(255,150,40,0) 70%);opacity:0}
.h1{animation:hit .4s ease-out 2.45s}
.h2{animation:hit2 .55s ease-out 4.05s}
.F1{animation:fan1 .5s cubic-bezier(.2,.8,.3,1) 5.6s both}
.F2{animation:fan2 .5s cubic-bezier(.2,.8,.3,1) 5.9s both}
.F3{animation:fan3 .5s cubic-bezier(.2,.8,.3,1) 5.75s both}
@keyframes bg{to{transform:scale(1)}}
@keyframes tin{from{opacity:0;transform:translateY(6px)}to{opacity:1;transform:none}}
@keyframes tout{from{opacity:1}to{opacity:0}}
@keyframes pulse{0%,100%{transform:scale(1)}50%{transform:scale(1.06)}}
@keyframes drop{0%{opacity:0;transform:translateY(-30%) scale(1.25)}60%{opacity:1;transform:translateY(0) scale(.96)}100%{opacity:1;transform:none}}
@keyframes lunge{0%,100%{transform:none}45%{transform:translateX(${lunge}px) scale(1.04)}}
@keyframes shake{0%,100%{transform:none}20%{transform:translateX(${sh}px) rotate(3deg)}45%{transform:translateX(-${sh}px) rotate(-2deg)}70%{transform:translateX(${sh2}px)}}
@keyframes die{0%{opacity:1;transform:none}25%{opacity:1;transform:scale(1.12) rotate(4deg)}100%{opacity:0;transform:scale(.55) rotate(-14deg)}}
@keyframes gone{from{opacity:1;transform:none}to{opacity:0;transform:scale(.85)}}
@keyframes hit{0%{opacity:0;transform:scale(.3)}30%{opacity:.95}100%{opacity:0;transform:scale(1.2)}}
@keyframes hit2{0%{opacity:0;transform:scale(.3)}25%{opacity:1}100%{opacity:0;transform:scale(2)}}
@keyframes fan1{from{opacity:0;transform:translateY(40%)}to{opacity:1;transform:translateX(-${fx}px) translateY(${fy}px) rotate(-11deg)}}
@keyframes fan2{from{opacity:0;transform:translateY(40%)}to{opacity:1;transform:translateY(-${fy}px) scale(1.06)}}
@keyframes fan3{from{opacity:0;transform:translateY(40%)}to{opacity:1;transform:translateX(${fx}px) translateY(${fy}px) rotate(11deg)}}
''')

def nums(vals, worn=None):
    """the 8 faces of a card: top-left, top, top-right, left, right, bottom-left, bottom, bottom-right"""
    spots = [('x1', 'y1'), ('x2', 'y1'), ('x3', 'y1'), ('x1', 'y2'), ('x3', 'y2'), ('x1', 'y3'), ('x2', 'y3'), ('x3', 'y3')]
    out = ''
    for k, (v, (x, y)) in enumerate(zip(vals, spots)):
        if worn and k in worn: out += '<b class="n %s %s"><i class="v0 w">%d</i><i class="v1">%d</i></b>' % (x, y, v, v - 1)
        else: out += '<b class="n %s %s"><i class="v0">%d</i></b>' % (x, y, v)
    return out

def card(cls, pic, left, top, size, vals, worn=None):
    return ('<div class="card %s" style="left:%dpx;top:%dpx;width:%dpx;height:%dpx;font-size:%dpx"><img src="img/%s.jpg" alt=""><u></u>%s</div>'
            % (cls, left, top, size, size, max(8, round(size * 0.2)), pic, nums(vals, worn)))

def fit(src, w, h, dest, quality):
    """a picture cut to w x h around its middle"""
    im = Image.open(src).convert('RGB'); k = max(w / im.width, h / im.height)
    im = im.resize((max(w, round(im.width * k)), max(h, round(im.height * k))), Image.LANCZOS)
    x, y = (im.width - w) // 2, (im.height - h) // 3 if h > w else (im.height - h) // 2
    im.crop((x, y, x + w, y + h)).save(dest, quality=quality, optimize=True, progressive=True)

def zipdir(folder, dest):
    with zipfile.ZipFile(dest, 'w', zipfile.ZIP_DEFLATED, compresslevel=9) as z:
        for base, _, files in os.walk(folder):
            for f in sorted(files):
                p = os.path.join(base, f); z.write(p, os.path.relpath(p, folder).replace(os.sep, '/'))
    return os.path.getsize(dest)

def banner(w, h, spec, lang):
    t = TEXT[lang]; name = 'charta-logica-%dx%d-%s' % (w, h, lang)
    folder = os.path.join(OUT, 'display', lang, name); img = os.path.join(folder, 'img')
    shutil.rmtree(folder, ignore_errors=True); os.makedirs(img)
    wide = w >= 2 * h
    fit(os.path.join(ROOT, 'public', 'images', 'menu.jpg' if w >= h else 'menuvertical.jpg'), min(w * 2, 1200), round(min(w * 2, 1200) * h / w), os.path.join(img, 'bg.jpg'), 62)
    body = '<div class="bg"></div><div class="shade"></div>'
    if 'icon' in spec:
        x, y, s = spec['icon']
        Image.open(os.path.join(ROOT, 'resources', 'icon.png')).convert('RGB').resize((s * 2, s * 2), Image.LANCZOS).save(os.path.join(img, 'icon.jpg'), quality=84, optimize=True)
        body += '<img class="icon" src="img/icon.jpg" alt="" style="left:%dpx;top:%dpx;width:%dpx;height:%dpx">' % (x, y, s, s)
    x, y, f, align = spec['title'][:4]; two = len(spec['title']) > 4
    place = 'left:0;width:100%;text-align:center' if align == 'c' else 'left:%dpx' % x
    body += '<div class="title" style="%s;top:%dpx;font-size:%dpx">Charta%sLogica</div>' % (place, y, f, '<br>' if two else ' ')
    if 'sub' in spec:
        x, y, f = spec['sub']
        body += '<div class="sub" style="%s;top:%dpx;font-size:%dpx">%s</div>' % ('left:0;width:100%;text-align:center' if align == 'c' else 'left:%dpx' % x, y, f, t['sub'])
    lunge = 0
    if 'stage' in spec:
        cx, cy, cs = spec['stage']; lunge = round(cs * 0.2); fs = round(cs * 0.84)
        for k in PICS: fit(os.path.join(CARD, PICS[k]), min(cs * 2, 256), min(cs * 2, 256), os.path.join(img, k + '.jpg'), 80)
        body += card('A', 'a', cx - cs - 2, cy - cs // 2, cs, [4, 5, 4, 3, 3, 3, 4, 3], worn=(2, 4, 7))
        body += card('E foe', 'e', cx + 2, cy - cs // 2, cs, [1, 3, 2, 1, 3, 1, 2, 3], worn=(0, 3, 5))
        body += '<div class="hit h1" style="left:%dpx;top:%dpx;width:%dpx;height:%dpx"></div>' % (cx - cs // 2, cy - cs // 2, cs, cs)
        body += '<div class="hit h2" style="left:%dpx;top:%dpx;width:%dpx;height:%dpx"></div>' % (cx + 2, cy - cs // 2, cs, cs)
        for cls, pic, vals in (('F1', 'f1', [5, 6, 5, 4, 4, 5, 6, 5]), ('F3', 'f3', [4, 4, 6, 5, 3, 4, 5, 4]), ('F2 gold', 'f2', [6, 7, 6, 6, 6, 6, 7, 6])):
            body += card(cls, pic, cx - fs // 2, cy - fs // 2, fs, vals)
    x, y, tw, f = spec['tag']
    for k in ('t1', 't2', 't3'):
        body += '<div class="tag %s" style="left:%dpx;top:%dpx;width:%dpx;font-size:%dpx;text-align:%s">%s</div>' % (k, x, y, tw, f, 'center' if align == 'c' else 'left', t[k])
    x, y, cw, ch, f, short = spec['cta']
    body += '<span class="cta" style="left:%dpx;top:%dpx;width:%dpx;height:%dpx;line-height:%dpx;font-size:%dpx">%s</span>' % (x, y, cw, ch, ch - 2, f, t['cta_s' if short else 'cta'])
    body += '<div class="edge"></div>'
    staged = 'stage' in spec
    cs = spec['stage'][2] if staged else 0
    css = CSS.substitute(w=w, h=h, lunge=lunge, sh=max(2, round(cs * 0.06)), sh2=max(1, round(cs * 0.03)), fx=round(cs * 0.62), fy=round(cs * 0.05),
                         shade=('linear-gradient(90deg,rgba(10,6,3,.82),rgba(10,6,3,.5) 55%,rgba(10,6,3,.72))' if wide else 'linear-gradient(rgba(10,6,3,.72),rgba(10,6,3,.42) 45%,rgba(10,6,3,.82))'),
                         d1=1.5 if staged else 0.8, o1=3.2 if staged else 3.0, d2=3.5 if staged else 3.3, o2=5.5, d3=5.9, dc=6.8 if staged else 0.6, dp=7.4 if staged else 1.4)
    html = ('<!DOCTYPE html>\n<html lang="%s">\n<head>\n<meta charset="utf-8">\n<meta name="ad.size" content="width=%d,height=%d">\n<title>Charta Logica</title>\n%s\n<style>\n%s</style>\n</head>\n<body>\n%s\n</body>\n</html>\n'
            % (lang, w, h, FONT, css, body))
    open(os.path.join(folder, 'index.html'), 'w', encoding='utf-8', newline='\n').write(html)
    size = zipdir(folder, folder + '.zip'); files = sum(len(f) for _, _, f in os.walk(folder))
    assert size <= 600 * 1024 and files <= 40, (name, size, files)
    return dict(name=name, w=w, h=h, lang=lang, kb=round(size / 1024), files=files)

APP = Template('''<!DOCTYPE html>
<html lang="$lang">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="ad.orientation" content="portrait,landscape">
<title>Charta Logica</title>
$font
<script src="https://tpc.googlesyndication.com/pagead/gadgets/html5/api/exitapi.js"></script>
<style>
*{box-sizing:border-box;margin:0;padding:0;-webkit-tap-highlight-color:transparent}
html,body{width:100%;height:100%;overflow:hidden;background:#120d09}
body{position:relative;font-family:'Cinzel',Georgia,serif;color:#fde9b0;user-select:none;-webkit-user-select:none}
.bg{position:absolute;left:0;top:0;width:100%;height:100%;background:url(img/bg-p.jpg) center/cover no-repeat}
.shade{position:absolute;left:0;top:0;width:100%;height:100%;background:linear-gradient(rgba(10,6,3,.78),rgba(10,6,3,.45) 45%,rgba(10,6,3,.86))}
.col{position:absolute;left:0;top:0;width:100%;height:100%;display:flex;flex-direction:column;align-items:center;justify-content:space-evenly;padding:4vmin;text-align:center}
.icon{width:20vmin;height:20vmin;border-radius:22%;box-shadow:0 .6vmin 2vmin rgba(0,0,0,.7)}
.title{font-weight:900;font-size:9.5vmin;letter-spacing:.04em;color:#f6d98a;text-shadow:0 .5vmin 1vmin #000}
.sub{font-weight:700;font-size:3.4vmin;letter-spacing:.2em;text-transform:uppercase;color:#d8c7a0;margin-top:1vmin}
.duel{position:relative;width:74vmin;height:36vmin}
.card{position:absolute;top:0;width:36vmin;height:36vmin;border-radius:11%;overflow:hidden;box-shadow:0 1vmin 3vmin rgba(0,0,0,.75);font-size:7vmin;transition:transform .2s ease-out,opacity .45s ease-in}
.card img{display:block;width:100%;height:100%}
.card u{position:absolute;left:0;top:0;width:100%;height:100%;border-radius:11%;border:.7vmin solid #5b9bff;background:radial-gradient(circle,rgba(0,0,0,0) 38%,rgba(0,0,0,.55) 100%)}
.foe u{border-color:#e25a4e}
.A{left:0}.E{right:0}
.n{position:absolute;width:26%;text-align:center;font-family:Arial,Helvetica,sans-serif;font-weight:700;color:#fff;text-shadow:0 .3vmin .6vmin #000,0 0 1vmin #000}
.x1{left:4%}.x2{left:37%}.x3{left:70%}.y1{top:5%}.y2{top:38%}.y3{top:71%}
.A.go{transform:translateX(8vmin) scale(1.04)}
.E.hurt{transform:translateX(3vmin) rotate(3deg)}
.E.dead{opacity:0;transform:scale(.55) rotate(-14deg)}
.A.ready u{animation:glow 1.1s ease-in-out infinite}
.hit{position:absolute;right:0;top:0;width:36vmin;height:36vmin;border-radius:50%;background:radial-gradient(circle,#fff 0%,#ffd27a 30%,rgba(255,150,40,0) 70%);opacity:0;pointer-events:none}
.hit.on{animation:hit .5s ease-out}
.say{min-height:6vmin;font-weight:700;font-size:4.6vmin;color:#fff3d6;text-shadow:0 .3vmin .8vmin #000}
.cta{display:inline-block;padding:3.2vmin 9vmin;font-weight:900;font-size:5.4vmin;color:#2a1a06;border:.3vmin solid #6e4b10;border-radius:2.4vmin;background:linear-gradient(#f9df8c,#d9a93a 55%,#b8851f);box-shadow:0 .7vmin 0 #5c3d0c,0 1.4vmin 3vmin rgba(0,0,0,.6);cursor:pointer}
.cta.big{animation:pulse 1.3s ease-in-out infinite}
.top{display:flex;flex-direction:column;align-items:center}
@keyframes glow{0%,100%{box-shadow:0 0 0 0 rgba(253,230,138,0)}50%{box-shadow:0 0 5vmin 1.2vmin rgba(253,230,138,.9)}}
@keyframes hit{0%{opacity:0;transform:scale(.3)}30%{opacity:1}100%{opacity:0;transform:scale(1.7)}}
@keyframes pulse{0%,100%{transform:scale(1)}50%{transform:scale(1.07)}}
@media (orientation:landscape){
  .bg{background-image:url(img/bg-l.jpg)}
  .col{flex-direction:row;flex-wrap:wrap;align-content:space-evenly}
  .top{width:42%}.mid{width:56%;display:flex;flex-direction:column;align-items:center}
  .say{width:100%}.end{width:100%}
  .icon{width:16vmin;height:16vmin}.title{font-size:8vmin}
  .duel{width:66vmin;height:32vmin}.card,.hit{width:32vmin;height:32vmin}
}
</style>
</head>
<body>
<div class="bg"></div><div class="shade"></div>
<div class="col">
  <div class="top"><img class="icon" src="img/icon.jpg" alt=""><div class="title">Charta Logica</div><div class="sub">$sub</div></div>
  <div class="mid"><div class="duel">
    <div class="card A ready" id="a"><img src="img/a.jpg" alt=""><u></u>$numsA</div>
    <div class="card E foe" id="e"><img src="img/e.jpg" alt=""><u></u>$numsE</div>
    <div class="hit" id="hit"></div>
  </div></div>
  <div class="say" id="say">$hint</div>
  <div class="end"><span class="cta" id="cta">$install</span></div>
</div>
<script>
(function(){
  var a=document.getElementById('a'),e=document.getElementById('e'),hit=document.getElementById('hit'),say=document.getElementById('say'),cta=document.getElementById('cta');
  var blows=0,busy=false,faces=[[2,1,0],[1,0,null]];
  function exit(){if(window.ExitApi){ExitApi.exit()}}
  function strike(){
    if(busy)return;if(blows>=2){exit();return}
    busy=true;a.className='card A go';
    setTimeout(function(){
      hit.className='hit';void hit.offsetWidth;hit.className='hit on';
      var left=e.querySelectorAll('.x1'),k;
      if(blows===0){e.className='card E foe hurt';for(k=0;k<left.length;k++){left[k].textContent=faces[1][k]===null?'0':faces[1][k]}}
      else{e.className='card E foe dead'}
    },170);
    setTimeout(function(){
      a.className='card A'+(blows===0?' ready':'');if(blows===0){e.className='card E foe'}
      blows++;busy=false;
      say.textContent=blows===1?'$again':'$win';
      if(blows>=2){cta.className='cta big'}
    },420);
  }
  a.addEventListener('click',strike);e.addEventListener('click',strike);
  cta.addEventListener('click',exit);
})();
</script>
</body>
</html>
''')

def app_asset(lang):
    t = TEXT[lang]; name = 'charta-logica-app-%s' % lang
    folder = os.path.join(OUT, 'app', name); img = os.path.join(folder, 'img')
    shutil.rmtree(folder, ignore_errors=True); os.makedirs(img)
    fit(os.path.join(ROOT, 'public', 'images', 'menuvertical.jpg'), 720, 1280, os.path.join(img, 'bg-p.jpg'), 66)
    fit(os.path.join(ROOT, 'public', 'images', 'menu.jpg'), 1280, 720, os.path.join(img, 'bg-l.jpg'), 66)
    Image.open(os.path.join(ROOT, 'resources', 'icon.png')).convert('RGB').resize((256, 256), Image.LANCZOS).save(os.path.join(img, 'icon.jpg'), quality=86, optimize=True)
    for k in ('a', 'e'): fit(os.path.join(CARD, PICS[k]), 384, 384, os.path.join(img, k + '.jpg'), 82)
    def plain(vals): return nums(vals).replace('<i class="v0">', '').replace('</i>', '')
    html = APP.substitute(lang=lang, font=FONT, sub=t['sub'], hint=t['hint'], again=t['again'], win=t['win'], install=t['install'],
                          numsA=plain([4, 5, 4, 3, 3, 3, 4, 3]), numsE=plain([1, 3, 2, 1, 3, 1, 2, 3]))
    open(os.path.join(folder, 'index.html'), 'w', encoding='utf-8', newline='\n').write(html)
    size = zipdir(folder, folder + '.zip')
    assert size <= 5 * 1024 * 1024, (name, size)
    return dict(name=name, lang=lang, kb=round(size / 1024))

made = [banner(w, h, spec, lang) for lang in ('fr', 'en') for (w, h), spec in SIZES.items()]
apps = [app_asset(lang) for lang in ('fr', 'en')]
json.dump(dict(display=made, app=apps), open(os.path.join(OUT, 'kit.json'), 'w'), indent=1)

# a page that shows them all
rows = ''
for lang in ('fr', 'en'):
    rows += '<h2>%s</h2><div class="wrap">' % ('Français' if lang == 'fr' else 'English')
    for b in made:
        if b['lang'] == lang:
            rows += '<figure><iframe src="display/%s/%s/index.html" width="%d" height="%d" scrolling="no"></iframe><figcaption>%d x %d, %d Ko</figcaption></figure>' % (lang, b['name'], b['w'], b['h'], b['w'], b['h'], b['kb'])
    rows += '<figure><iframe src="app/charta-logica-app-%s/index.html" width="320" height="480" scrolling="no"></iframe><figcaption>Campagne pour applications, portrait</figcaption></figure>' % lang
    rows += '<figure><iframe src="app/charta-logica-app-%s/index.html" width="480" height="320" scrolling="no"></iframe><figcaption>Campagne pour applications, paysage</figcaption></figure></div>' % lang
open(os.path.join(OUT, 'apercu.html'), 'w', encoding='utf-8', newline='\n').write(
    '<!DOCTYPE html>\n<html lang="fr">\n<head>\n<meta charset="utf-8">\n<title>Charta Logica, kit Google Ads</title>\n<style>body{background:#1b1714;color:#e8dcc4;font-family:Georgia,serif;padding:20px}h1,h2{font-weight:normal}'
    '.wrap{display:flex;flex-wrap:wrap;gap:18px;align-items:flex-start}figure{margin:0}iframe{border:0;display:block}figcaption{font-size:12px;color:#a8997d;margin-top:4px}button{margin:10px 0;padding:6px 14px}</style>\n</head>\n<body>\n'
    '<h1>Charta Logica, kit Google Ads</h1><button onclick="location.reload()">Rejouer les animations</button>\n' + rows + '\n</body>\n</html>\n')
for b in made: print('%-34s %4d Ko  %d fichiers' % (b['name'], b['kb'], b['files']))
for b in apps: print('%-34s %4d Ko' % (b['name'], b['kb']))
