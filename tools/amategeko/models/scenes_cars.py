"""Vehicles for the 2D activities (drive.js), clear background, in metres: python scenes_cars.py [name ...]
Each picture is as wide as given in drive.js (REAL), the ground line at its lower edge; ordinary cars, so without the driving-test lettering."""
from vehicles_shots import *
COL = dict(blue=(.018, .085, .50), orange=(.80, .17, .01), purple=(.14, .05, .38), green=(.01, .20, .085), white=(.80, .81, .82), red=(.50, .012, .015), grey=(.20, .22, .25))
def cut(png, out, px, box, W, kb):
    """box = metres (left, right) round the middle of the picture; the picture is W metres wide at the measured face"""
    im = Image.open(png).convert('RGBA'); s = im.width/W; bb = im.getbbox(); base = bb[3]; cx = im.width/2; im = im.crop((int(cx+box[0]*s), bb[1], int(cx+box[1]*s), base)); save_im(im.resize((px, round(px*im.height/im.width)), Image.LANCZOS), out, kb)
def save_im(im, out, kb):
    for q in (86, 80, 72, 64, 54, 44):
        im.save(out, quality=q, method=6, alpha_quality=90)
        if os.path.getsize(out) < kb*1024: break
    print(os.path.basename(out), im.size, os.path.getsize(out)//1024, 'KB', q, flush=True)
def one(name, views, colour=None, tag='', skip=()):
    L, H, ro = SIZE[name]; f0, r0 = L-ro, -ro; t = f'{WORK}/_s.png'; big = name != 'car'; D = 16; W = 3.4 if big else 2.6; sun = {'rear': (-.45, .5, 1.), 'front': (.45, .5, 1.), 'side': (.25, .8, 1.)}
    for v in views:
        scene(name, colour, skip, shadow=False, sun=sun[v]); f = 36*D/W
        if v == 'side': W2 = L*1.1; shoot(t, (L/2-ro, 22, 1.25), (L/2-ro, 0, 1.25), 36*22/W2, (1100, 560), 40, film=True); cut(t, f'{OUT}/road-{name}{tag}-side.webp', 520, (-L/2-.12, L/2+.12), W2, 20); continue
        x, k = (r0, -1) if v == 'rear' else (f0, 1); shoot(t, (x+k*D, 0, 1.25), (x, 0, 1.25), f, (900, 1100), 40, film=True); hw = 1.45 if big else 1.08; cut(t, f'{OUT}/road-{name}{tag}-{v}.webp', 300 if not big else 340, (-hw, hw), W, 14 if not big else 22)
def wipe(f, x, y, r):
    """The shade left by the number disc of the test bus is painted over, row by row"""
    im = Image.open(f).convert('RGBA'); a = np.asarray(im).astype(float).copy(); k = im.width/250; x, y, r = x*k, y*k, r*k
    for j in range(int(y-r), int(y+r)+1):
        h = int(max(0, r*r-(j-y)**2)**.5)+2; l, q = int(x)-h, int(x)+h; a[j, l:q] = a[j, l-2]+(a[j, q+2]-a[j, l-2])*np.linspace(0, 1, q-l)[:, None]
    Image.fromarray(a.clip(0, 255).astype('uint8'), 'RGBA').save(f, quality=86, method=6, alpha_quality=90)
def tops():
    """Seen from above, front of the vehicle at the top, for the scenes of sim.js"""
    t = f'{WORK}/_s2.png'
    for name, cs in (('car', COL), ('bus', ('white', 'orange', 'green')), ('truck', ('grey', 'orange', 'green'))):
        L, H, ro = SIZE[name]; cx = L/2-ro
        for c in cs:
            if name == 'car' and c in ('blue', 'red', 'white') or c in ('white', 'grey') and name != 'car': continue        # made by vehicles_shots.py
            scene(name, COL[c], ('livery', 'roofsign'), shadow=False, sun=(.25, .45, 1.)); shoot(t, (cx, 0, 30), (cx, 0, 0), 50, (400, 840), 40, ortho=L*1.045, up=(1, 0, 0), film=True); save(t, f'{OUT}/top-{name}-{c}.webp', 14, (200, 420))
if __name__ == '__main__':
    if sys.argv[1:] == ['top']: tops(); sys.exit()
    for n in sys.argv[1:] or ['car', 'bus', 'truck']:
        if n == 'car':
            for c, rgb in COL.items(): one('car', ('rear', 'front', 'side'), rgb, '-'+c, ('livery', 'roofsign'))
        else:
            for c in (None, 'orange') + (('green',) if n == 'truck' else ()): one(n, ('rear', 'front'), COL.get(c), '-'+c if c else '', ('livery',))
            if n == 'bus': [wipe(f'{OUT}/road-bus{t}-{v}.webp', *q) for t in ('', '-orange') for v, q in (('rear', (125, 229, 21)), ('front', (35, 205, 17)))]
