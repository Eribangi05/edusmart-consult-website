"""What makes the side of the road look lived in on the Kigali drive (shops.js): open shops, goods, bus stops, places of the moto-taxis, drains, parts of gates.
Everything is our own shape and invented in the manner of Kigali; photographs were looked at, none is used. No brand, no name of a real business.
    python world_shops.py render [first last]   pictures of PICS into $WORLD_TMP/shops (can be split over several runs)
    python world_shops.py sheet                 shops.webp (2048 x 1024) and shops-mask.webp (red: takes the colour of the corner, green: light inside at night)
    python world_shops.py models                shops.bin
Must lie beside world_facades.py and world_street.py (same kit). shops.bin: as street.bin, but corners of 20 bytes: x y z (2 mm, int16), material, flag (1 paint,
2 the picture can be changed: another cell of the row of crates), normal 3 x int8, 0, colour 3 x uint8, 0, place on the sheet 2 x uint16 (0..65535)."""
import bpy, json, math, os, random, struct, sys, numpy as np
import world_facades as F, world_street as S
from world_common import *
from mathutils import Vector
from mathutils.bvhtree import BVHTree
F.DIR = os.path.join(TMP, 'shops'); os.makedirs(F.DIR, exist_ok=True); SPP = int(os.environ.get('SPP', 24))
PW, PH = 2.56, 2.30      # an open shop: metres
# ---------------------------------------------------------------- where everything lies on the sheet: x y w h
CELL = {**{f'in{i}': (i % 5 * 400, i // 5 * 360, 400, 360) for i in range(10)}, **{f'crate{i}': (i * 160, 720, 160, 112) for i in range(8)}, **{f'sack{i}': (i * 112, 836, 112, 184) for i in range(4)},
    'mat0': (452, 836, 190, 100), 'mat1': (646, 836, 190, 100), 'cloth': (840, 836, 432, 100), 'slab': (452, 940, 408, 80), 'mud': (864, 940, 408, 80), 'bus': (1280, 720, 110, 150), 'moto': (1392, 720, 110, 150), 'menu': (1504, 720, 110, 150), 'open': (1280, 874, 110, 150), 'hair': (1392, 874, 110, 150),
    'inite': (1504, 874, 130, 74), 'no0': (1504, 950, 64, 36), 'no1': (1570, 950, 64, 36), 'no2': (1504, 987, 64, 36), 'no3': (1570, 987, 64, 36), 'door0': (1648, 720, 198, 304), 'door1': (1848, 720, 198, 304)}
NEW = {'tom': (.52, .055, .03), 'tom2': (.60, .12, .04), 'org': (.72, .27, .035), 'avo': (.055, .10, .025), 'avo2': (.09, .13, .035), 'ban': (.62, .43, .07), 'bang': (.20, .28, .05), 'oni': (.36, .075, .10), 'oni2': (.48, .16, .14), 'pot': (.38, .24, .12), 'pot2': (.45, .30, .16), 'cab': (.20, .36, .10), 'cab2': (.30, .45, .16), 'bean': (.27, .07, .045), 'bean2': (.45, .28, .20), 'car': (.75, .20, .03),
    'pw': (.80, .79, .74), 'pr': (.55, .05, .04), 'pb': (.05, .13, .42), 'pg': (.05, .27, .10), 'py': (.78, .52, .05), 'po': (.70, .22, .03), 'pp': (.35, .08, .28), 'pc': (.12, .42, .50), 'pk': (.70, .30, .36), 'tin': (.55, .56, .57), 'gold': (.55, .40, .13), 'glas': (.10, .22, .10), 'glb': (.13, .05, .02), 'cola': (.05, .015, .01), 'cwall': (.52, .60, .50), 'cwallb': (.40, .55, .62), 'cwallp': (.62, .46, .47), 'cwally': (.68, .58, .36), 'cwallw': (.74, .74, .70), 'mir': (.50, .58, .62), 'skirt': (.10, .11, .12), 'kit1': (.60, .32, .04), 'kit2': (.04, .10, .32), 'kit3': (.45, .06, .08), 'kit4': (.05, .28, .22), 'jean': (.05, .09, .17), 'bread': (.50, .27, .09), 'bread2': (.62, .38, .15), 'lit': (.95, .93, .85), 'woven': (.72, .70, .62), 'broom': (.42, .30, .13), 'soil2': (.13, .085, .05), 'wet': (.05, .045, .035), 'leafd': (.10, .16, .04)}
M0 = F.M
def M(n):
    if n in NEW: return F.mat(n, NEW[n], 'plain', 0, .5 if n == 'lit' else .06 if n.startswith('cwall') else 0)
    return M0(n)
F.M = M
class B(F.Bay):
    def __init__(s): super().__init__(False)
    def cyl(s, x, y, z0, z1, r0, r1, m, n=14, cap=True):
        c = [(math.cos(t), math.sin(t)) for t in [i * 2 * math.pi / n for i in range(n)]]; [s.poly([(x + c[i][0] * r0, y + c[i][1] * r0, z0), (x + c[(i + 1) % n][0] * r0, y + c[(i + 1) % n][1] * r0, z0), (x + c[(i + 1) % n][0] * r1, y + c[(i + 1) % n][1] * r1, z1), (x + c[i][0] * r1, y + c[i][1] * r1, z1)], m) for i in range(n)]
        if cap: s.poly([(x + a * r1, y + b * r1, z1) for a, b in c], m)
        return s
    def ball(s, x, y, z, r, m, k=(1, 1, 1), n=10):
        P = lambda i, j: (x + r * k[0] * math.sin(math.pi * j / (n // 2)) * math.cos(2 * math.pi * i / n), y + r * k[1] * math.sin(math.pi * j / (n // 2)) * math.sin(2 * math.pi * i / n), z + r * k[2] * math.cos(math.pi * j / (n // 2)))
        [s.poly([P(i, j), P(i, j + 1), P(i + 1, j + 1), P(i + 1, j)], m) for i in range(n) for j in range(n // 2)]; return s
    def bottle(s, x, y, z, m, h=.24, r=.032, cap='pr', lab='pw'): s.cyl(x, y, z, z + h * .62, r, r, m, 10); s.cyl(x, y, z + h * .62, z + h * .82, r, r * .42, m, 10); s.cyl(x, y, z + h * .82, z + h * .96, r * .42, r * .40, m, 8); s.cyl(x, y, z + h * .96, z + h, r * .48, r * .48, cap, 8); return s.cyl(x, y, z + h * .20, z + h * .48, r * 1.03, r * 1.03, lab, 10, False)
    def tins(s, x, y, z, m, r=.045, h=.11, lab='pw'): return s.cyl(x, y, z, z + h, r, r, 'tin', 12).cyl(x, y, z + h * .1, z + h * .9, r * 1.02, r * 1.02, m, 12, False).cyl(x, y, z + h * .4, z + h * .62, r * 1.03, r * 1.03, lab, 12, False)
    def shirt(s, x, y, z, m, w=.42, h=.62, r=None, arm=True):
        """a garment on a hanger, front to the street, a little wavy"""
        r = r or random; n = 9; f = lambda i, k: y + .022 * math.sin(i * 1.9 + x * 31) * (1 - k) + r.uniform(-.004, .004); X = [x - w / 2 + w * i / n for i in range(n + 1)]; top = lambda q: z - .05 - .10 * abs(q - x) / (w / 2)
        for i in range(n):
            a, b = X[i], X[i + 1]; [s.poly([(a, f(i, k0), z - h + (top(a) - z + h) * k0), (b, f(i + 1, k0), z - h + (top(b) - z + h) * k0), (b, f(i + 1, k1), z - h + (top(b) - z + h) * k1), (a, f(i, k1), z - h + (top(a) - z + h) * k1)], m) for k0, k1 in ((0, .5), (.5, 1))]
        if arm: [s.poly([(x + d * w / 2, y - .01, top(x + w / 2)), (x + d * w / 2, y, z - .34), (x + d * (w / 2 + .10), y + .01, z - .42), (x + d * (w / 2 + .11), y + .01, z - .27)], m) for d in (-1, 1)]
        s.box((x - .06, y - .01, z - .055), (x + .06, y + .01, z - .02), 'skirt'); return s.cyl(x, y, z - .03, z + .03, .004, .004, 'tin', 5)
    def rows(s, x1, x2, z1, z2, y, seed, dz=.36, board='wood', kinds='tbxb', d=.28):
        """shelves as a shopkeeper fills them: several of the same thing side by side"""
        r = random.Random(seed); C = ['pr', 'pb', 'pg', 'py', 'po', 'pw', 'pc', 'pp', 'pk', 'gold']; z = z1
        while z < z2 - .12:
            s.box((x1, y, z - .025), (x2, y + d, z), board); x = x1 + .03; hm = min(dz, z2 - z) - .06
            while x < x2 - .09:
                k, m, l, c = r.choice(kinds), r.choice(C), r.choice(C), r.randint(2, 6)
                for i in range(c):
                    if x > x2 - .07: break
                    if k == 't': s.tins(x + .048, y + .06, z, m, .045, min(hm, .11), l); (s.tins(x + .048, y + .06, z + .112, m, .045, .11, l) if hm > .24 and c > 2 else 0); x += .098
                    elif k == 'b': s.bottle(x + .04, y + .06, z, r.choice(['glas', 'glb', 'cola', 'po', 'py', 'pw']) if i == 0 else mm, min(hm, .25), .035, l, m) if i else [mm := r.choice(['glas', 'glb', 'cola', 'po', 'py', 'pw']), s.bottle(x + .04, y + .06, z, mm, min(hm, .25), .035, l, m)]; x += .078
                    elif k == 'x': w, h = (.10, min(hm, .20)) if c > 3 else (.17, min(hm, .15)); s.box((x, y + .02, z), (x + w - .006, y + .2, z + h), m); s.box((x + .012, y + .015, z + h * .35), (x + w - .018, y + .02, z + h * .7), l); (s.box((x, y + .03, z + h + .002), (x + w - .006, y + .2, z + 2 * h), m) if 2 * h < hm and r.random() < .7 else 0); x += w
                x += r.uniform(.01, .05)
            z += dz
        return s
def base(b, wall='cwallw', d=1.7):
    b.room(0, PW, 0, PH + .3, 0, d, wall); [b.box((x, .02, PH - .20), (x + .02, d, PH - .17), 'wood') for x in (.4, 1.3, 2.1)]; b.box((.9, .7, PH - .10), (1.6, .74, PH - .06), 'lit')
def fruit(b, x1, x2, y1, y2, z, ms, r, n, R, k=(1, 1, 1), layers=2):
    for l in range(layers):
        for _ in range(n): b.ball(R.uniform(x1 + r, x2 - r) if not l else R.uniform(x1 + 1.7 * r, x2 - 1.7 * r), R.uniform(y1 + r, y2 - r), z + r * (.7 + 1.15 * l) + R.uniform(-.15, .15) * r, r * R.uniform(.9, 1.1), R.choice(ms), k, 10)
def crate(b, x, y, z, w, d, h): [b.box((x, y - .006, z + i * h / 3 + .012), (x + w, y + .006, z + (i + 1) * h / 3 - .012), 'bamboo') for i in range(3)]; [b.box((x + e, y - .014, z), (x + e + .03, y, z + h), 'wood') for e in (0, w - .03)]; b.box((x, y, z), (x + w, y + d, z + h * .55), 'wood')
def sackb(b, x, y, z, r, h, m, R):
    n = 16; rr = [(0, .80), (.12, 1.), (.55, 1.03), (.85, .95), (1, .99), (.93, .86)]
    for (h0, q0), (h1, q1) in zip(rr, rr[1:]): [b.poly([(x + r * q0 * math.cos(a0) * (1 + .03 * math.sin(5 * a0)), y + r * q0 * math.sin(a0) * .8, z + h * h0), (x + r * q0 * math.cos(a1) * (1 + .03 * math.sin(5 * a1)), y + r * q0 * math.sin(a1) * .8, z + h * h0), (x + r * q1 * math.cos(a1), y + r * q1 * math.sin(a1) * .8, z + h * h1), (x + r * q1 * math.cos(a0), y + r * q1 * math.sin(a0) * .8, z + h * h1)], 'woven') for a0, a1 in [(i * 2 * math.pi / n, (i + 1) * 2 * math.pi / n) for i in range(n)]]
    b.ball(x, y, z + h * .82, r * .88, m, (1, .8, .32), 14)
def bananas(b, x, y, z, m, R):
    for k in range(4):
        for i in range(9): a = R.uniform(-2.6, .6); b.ball(x + .085 * math.cos(a) * (1 - k * .10), y + .085 * math.sin(a), z - k * .085 + R.uniform(-.01, .01), .055, m if R.random() > .15 else 'bang', (.36, .36, 1.1), 8)
    b.cyl(x, y, z, z + .22, .012, .012, 'wood', 6)
def counter(b, x1, x2, y, z=.92, m='wood', d=.45): b.box((x1, y, 0), (x2, y + d, z), m); b.box((x1 - .03, y - .04, z), (x2 + .03, y + d, z + .035), 'bamboo'); [b.box((x1 + .06 + i * (x2 - x1) / 3, y - .012, .08), (x1 + (i + 1) * (x2 - x1) / 3 - .06, y, z - .10), 'doorw' if m != 'wood' else 'bamboo') for i in range(3)]
# ---- the open shops
def i0(b):
    R = random.Random(1); base(b, 'cwally'); b.rows(.05, 2.51, .50, 2.22, 1.25, 11, .34); counter(b, .06, 1.62, .50); [b.cyl(.2 + i * .17, .62, .955, 1.13, .06, .06, ('py', 'pk', 'pr', 'pg')[i], 14).cyl(.2 + i * .17, .62, 1.13, 1.155, .055, .055, 'pr', 12) for i in range(4)]; b.box((1.05, .56, .955), (1.40, .80, 1.02), 'pb'); b.box((1.08, .58, 1.02), (1.37, .78, 1.035), 'tin')
    for i in range(7): [b.box((.10 + i * .36 + R.uniform(-.02, .02), .10, 2.18 - k * .10), (.22 + i * .36, .115, 2.27 - k * .10), ('po', 'pg', 'pr', 'pb', 'py', 'pp', 'pc')[i]) for k in range(5 + i % 3)]
    sackb(b, 1.92, .45, 0, .24, .55, 'bean', R); sackb(b, 2.34, .40, 0, .21, .48, 'pw', R); [b.box((.06 + .42 * i, .16, k * .26), (.46 + .42 * i, .44, .23 + k * .26), ('pr', 'pg', 'py')[i]) for i in range(3) for k in range(2 - i % 2)]; [b.bottle(.13 + .42 * i + .1 * j, .24, .12 + (1 - i % 2) * .26, 'cola' if i < 2 else 'po', .22) for i in range(3) for j in range(3)]
def i1(b):
    R = random.Random(2); base(b, 'cwallb'); b.rows(.05, 2.51, 1.40, 2.2, 1.35, 21, .36, kinds='bx')
    K = (('tom', 'tom2'), ('org',), ('avo', 'avo2'), ('oni', 'oni2'), ('ban',), ('pot', 'pot2'), ('cab', 'cab2'), ('car',), ('bean', 'bean2'))
    for t in range(3):
        for i in range(4): x, y, z = .06 + i * .62, .22 + t * .34, .20 + t * .32; m = K[(i + t * 4 + t) % 9]; crate(b, x, y, z, .58, .32, .20); g = m[0] in ('ban', 'car'); fruit(b, x + .02, x + .56, y + .03, y + .31, z + .10, m, .085 if m[0] == 'cab' else .042, 14 if m[0] == 'cab' else 42, R, (1.9, .55, .5) if g else (1, 1, .95), 2 if m[0] == 'cab' else 3)
    [bananas(b, x, .30, 2.02 - (i % 2) * .07, 'ban' if i % 3 else 'bang', R) for i, x in enumerate((.25, .62, 1.0, 1.95, 2.3))]; b.cyl(1.48, .28, 1.62, 1.65, .13, .13, 'tin', 18); b.cyl(1.48, .28, 1.65, 2.3, .006, .006, 'tin', 5); b.cyl(1.48, .22, 1.84, 2.0, .08, .08, 'pw', 18)
def i2(b):
    R = random.Random(3); base(b, 'cwallw'); b.rows(.05, 1.75, .06, 2.2, 1.30, 31, .30, 'steel', 't')
    for i in range(5): [b.cyl(.18 + i * .235 + (k % 2) * .11, .55 + .02 * k, k * .26, .24 + k * .26, .105, .105, ('pw', 'pb', 'pw', 'pr', 'pg')[(i + k) % 5], 18).cyl(.18 + i * .235 + (k % 2) * .11, .55 + .02 * k, .05 + k * .26, .19 + k * .26, .108, .108, ('pr', 'py', 'pg', 'pw', 'pb')[(i * 2 + k) % 5], 18, False) for k in range(3 - i // 2)]
    [b.cyl(1.86 + i * .09, .42, .05, 1.65, .013, .013, 'bamboo', 6).box((1.80 + i * .09, .38, 0 if i % 2 else 1.60), (1.92 + i * .09, .46, .30 if i % 2 else 1.78), 'tin' if i % 2 else 'broom') for i in range(7)]
    for k, m in enumerate(('pg', 'pb', 'py')): [b.cyl(.42 + k * .62 + .16 * math.cos(a), .25, 1.86 + .16 * math.sin(a) - .016, 1.86 + .16 * math.sin(a) + .016, .018, .018, m, 6) for a in [i * math.pi / 18 for i in range(36)]]
    [b.box((1.25, .5, i * .13), (1.78, .95, .12 + i * .13), 'paper') for i in range(5)]; [b.box((1.40, .495, i * .13 + .03), (1.62, .5, .10 + i * .13), 'pb') for i in range(5)]; b.cyl(.35, .18, 0, .30, .14, .17, 'pc', 16); b.cyl(.72, .20, 0, .26, .14, .16, 'pk', 16)
def i3(b):
    R = random.Random(4); base(b, 'cwallp'); C = ['pr', 'pb', 'pw', 'jean', 'kit1', 'kit2', 'kit3', 'pg', 'py', 'pk', 'pc', 'skirt', 'pp', 'kit4', 'pw', 'jean']; [b.cyl(0, 0, 0, 0, 0, 0, 'tin', 4) for _ in ()]
    for t, (y, z) in enumerate(((1.35, 2.18), (.80, 2.12))): b.box((.03, y - .012, z + .03), (2.53, y + .012, z + .055), 'tin'); [b.shirt(.16 + i * (.30 if t else .23), y - .03 * (i % 2), z, C[(i * 5 + t * 3) % 16], .36, .60 + .18 * R.random(), R) for i in range(8 if t else 11)]
    [b.shirt(x, .16, 2.22, m, .44, .78, R) for x, m in ((.28, 'kit1'), (.80, 'pw'), (2.25, 'kit2'))]
    for k in range(3): b.box((.05, .72 + k * .24, .30 + k * .30), (2.5, 1.0 + k * .24, .33 + k * .30), 'wood'); [[b.box((x, .76 + k * .24 + (j % 2) * .01, .33 + k * .30 + j * .035), (x + .25, .98 + k * .24, .362 + k * .30 + j * .035), R.choice(C)) for j in range(R.randint(3, 6))] for x in [.08 + i * .30 for i in range(8)]]
    [b.box((.10 + i * .20, .30, 0), (.18 + i * .20, .56, .05), R.choice(['skirt', 'pw', 'glb', 'pb'])).ball(.14 + i * .20, .36, .06, .05, R.choice(['skirt', 'glb', 'pw', 'pr']), (.8, 1.3, .8)) for i in range(12)]
def i4(b):
    R = random.Random(5); base(b, 'cwallb'); b.box((.15, 1.60, .95), (1.75, 1.64, 1.95), 'wood'); b.box((.20, 1.58, 1.0), (1.70, 1.60, 1.90), 'mir'); b.box((.15, 1.35, .80), (1.75, 1.60, .84), 'pw'); [b.bottle(.25 + i * .13, 1.44, .84, R.choice(['pc', 'pk', 'glas', 'pw', 'po']), .2, .028) for i in range(11)]
    for x in (.55, 1.30): b.cyl(x, .85, 0, .06, .22, .20, 'tin', 18).cyl(x, .85, .06, .42, .04, .04, 'tin', 8); b.box((x - .25, .62, .42), (x + .25, 1.10, .54), 'pr'); b.box((x - .23, 1.04, .54), (x + .23, 1.12, 1.06), 'pr'); b.box((x - .30, .66, .62), (x - .25, 1.08, .68), 'skirt'); b.box((x + .25, .66, .62), (x + .30, 1.08, .68), 'skirt'); b.box((x - .15, 1.03, 1.10), (x + .15, 1.10, 1.26), 'skirt')
    b.box((1.88, 1.60, .95), (2.45, 1.63, 1.95), 'pw'); [b.ball(1.98 + i * .185, 1.585, 1.12 + j * .30, .055, 'glb', (1, .2, 1.3)).ball(1.98 + i * .185, 1.575, 1.17 + j * .30, .058, 'skirt', (1, .2, .7 + .2 * ((i + j) % 3))) for i in range(3) for j in range(3)]; b.box((1.9, .55, .0), (2.5, .95, .42), 'wood'); b.box((1.9, .90, .42), (2.5, .96, .85), 'wood'); [b.box((.3 + i * .5, 1.55, 2.02), (.62 + i * .5, 1.58, 2.06), 'lit') for i in range(3)]; b.box((.02, .10, 1.55), (.5, .12, 2.25), 'kit3'); b.shirt(2.36, .18, 2.2, 'pc', .32, .5, R, False)
def i5(b):
    R = random.Random(6); base(b, 'cwallw'); C = ['pr', 'pb', 'pg', 'py', 'po', 'pk', 'skirt', 'skirt', 'pc', 'pp', 'pw']
    for j in range(5): [b.box((.08 + i * .115, 1.52, 1.18 + j * .20), (.17 + i * .115, 1.54, 1.345 + j * .20), R.choice(C)) for i in range(13)]
    [b.box((1.68, 1.25, z - .02), (2.5, 1.6, z), 'wood') for z in (1.0, 1.42, 1.84)]
    for z in (1.0, 1.42, 1.84):
        x = 1.72
        while x < 2.25: w = R.choice((.20, .30, .36)); m = R.choice(('skirt', 'skirt', 'tin')); b.box((x, 1.30, z), (min(2.5, x + w), 1.5, z + .22), m); [b.cyl(0, 0, 0, 0, 0, 0, m, 3) for _ in ()]; [b.ball(x + w * q, 1.30, z + .11, .06, 'tin', (1, .2, 1), 12) for q in (.25, .75) if w > .25]; x += w + .04
    b.box((.06, .45, 0), (2.0, .95, .50), 'pb'); b.box((.06, .45, .50), (2.0, .95, .53), 'pw'); b.box((.06, .45, .92), (2.0, .95, .95), 'tin'); [b.box((x - .012, .45, .53), (x + .012, .47, .92), 'tin') for x in (.07, .7, 1.35, 1.99)]; [b.box((.12 + i * .135, .52 + k * .13, .54 + k * .13), (.205 + i * .135, .535 + k * .13, .70 + k * .13), R.choice(['skirt', 'skirt', 'pw', 'pb'])).box((.128 + i * .135, .515 + k * .13, .55 + k * .13), (.197 + i * .135, .52 + k * .13, .69 + k * .13), R.choice(['mir', 'skirt', 'pc', 'pp'])) for i in range(14) for k in range(2)]
    [b.cyl(.3 + i * .3, .12, 1.75, 2.24, .010, .010, R.choice(['pw', 'skirt', 'pr']), 5).cyl(.3 + i * .3 + .03, .12, 1.72, 2.24, .010, .010, 'pw', 5) for i in range(8)]; b.box((2.12, .4, 0), (2.5, .7, .62), 'skirt'); b.ball(2.31, .39, .32, .14, 'tin', (1, .15, 1), 16)
def i6(b):
    R = random.Random(7); base(b, 'cwally'); K = ['kit1', 'kit2', 'kit3', 'kit4', 'pp', 'py', 'pc', 'pr', 'pb', 'po']; [b.box((.05, 1.30, z - .025), (1.6, 1.62, z), 'wood') for z in (.6, 1.05, 1.5, 1.95)]
    for z in (.6, 1.05, 1.5): [[b.box((.08 + i * .30, 1.31 + .006 * (j % 2), z + j * .052), (.35 + i * .30, 1.6, z + .048 + j * .052), R.choice(K)) for j in range(R.randint(4, 7))] for i in range(5)]
    [b.cyl(1.72 + i * .10, 1.35, .05, 1.15 + .1 * (i % 3), .042, .042, K[i % 10], 10) for i in range(8)]; [b.shirt(x, .9 - .25 * (i % 2), 2.22, K[(i * 3 + 1) % 10], .46, 1.05, R, i % 2 == 0) for i, x in enumerate((1.85, 2.28))]; b.shirt(.25, .14, 2.24, 'kit1', .42, .95, R); b.shirt(2.36, .12, 2.24, 'kit4', .36, .85, R, False)
    b.box((.62, .40, .70), (1.55, .85, .74), 'bamboo'); [b.box((x, .44, 0), (x + .035, .80, .70), 'skirt') for x in (.66, 1.47)]; b.box((.70, .42, .12), (1.46, .46, .16), 'skirt'); b.box((.78, .55, .74), (1.30, .65, .79), 'skirt'); b.box((1.22, .56, .79), (1.30, .64, .98), 'skirt'); b.box((.82, .565, .93), (1.30, .635, 1.0), 'skirt'); b.box((.80, .57, .80), (.87, .63, .93), 'skirt'); b.cyl(1.345, .60, .82, .96, .05, .05, 'tin', 12); b.box((.62, .39, .68), (1.0, .60, .755), 'kit3'); b.box((.88, .30, .0), (1.2, .55, .44), 'wood')
def i7(b):
    R = random.Random(8); base(b, 'lit' if 0 else 'cwallw'); b.rows(.05, 2.51, .98, 2.22, 1.40, 81, .235, 'pw', 'xxxb', .24); b.box((.10, .55, 0), (2.10, .95, .98), 'pw'); b.box((.16, .535, .52), (2.04, .55, .90), 'mir'); [b.box((.18 + i * .115, .52, .54 + (i % 2) * .0), (.27 + i * .115, .535, .66 + .05 * (i % 3)), R.choice(['pw', 'pg', 'pb', 'pr', 'py', 'pc'])) for i in range(16)]; b.box((.07, .52, .98), (2.13, .97, 1.01), 'pg'); b.box((1.0, .53, .16), (1.12, .55, .44), 'pg'); b.box((.92, .53, .24), (1.20, .55, .36), 'pg'); b.box((.35, .62, 1.01), (.72, .66, 1.28), 'skirt'); b.box((1.5, .6, 1.01), (1.75, .8, 1.13), 'tin')
def i8(b):
    R = random.Random(9); base(b, 'cwally'); b.box((.06, .60, 0), (1.55, 1.05, .55), 'pr'); [b.box((.06, .60, z), (1.55, 1.05, z + .02), 'tin') for z in (.55, .84, 1.13)]; [b.box((x - .015, .60, .55), (x + .015, .62, 1.15), 'tin') for x in (.075, .8, 1.535)]
    for z in (.57, .86): [b.ball(.16 + i * .118, .68 + .13 * (i % 2), z + .055, .06, R.choice(['bread', 'bread2']), (1.0 if z > .7 else .9, 1.2, .75), 12) for i in range(12)]
    b.rows(.05, 1.6, 1.45, 2.2, 1.42, 91, .36, kinds='bbx'); b.box((1.72, .85, 0), (2.46, 1.5, 1.95), 'pw'); b.box((1.78, .835, .25), (2.40, .85, 1.75), 'mir'); [[b.bottle(1.84 + i * .085, .82, z, R.choice(['po', 'cola', 'pg', 'py']), .24, .034) for i in range(7)] for z in (.30, .66, 1.02, 1.38)]; b.box((1.72, .83, 1.78), (2.46, .85, 1.95), 'pb'); [b.cyl(.25 + i * .22, .80, 1.15, 1.45, .065, .06, ('pr', 'pc', 'py')[i], 14).cyl(.25 + i * .22, .80, 1.45, 1.50, .045, .045, 'skirt', 12) for i in range(3)]; b.box((.9, .22, .36), (1.5, .48, .40), 'bamboo'); [b.box((x, .24, 0), (x + .04, .46, .36), 'wood') for x in (.92, 1.44)]
def i9(b):
    R = random.Random(10); base(b, 'cwallw'); K = ['kit2', 'kit3', 'pc', 'kit1', 'pk', 'pb', 'pp']; [b.box((.08 + (i % 2) * .02, .75, .10 + i * .17), (1.45 + (i % 2) * .02, 1.6, .255 + i * .17), K[i % 7]) for i in range(10)]; [[b.box((.12 + j * .17, .745, .13 + i * .17), (.20 + j * .17, .75, .22 + i * .17), 'pw') for j in range(8)] for i in range(10)]
    [b.cyl(1.75 + (i % 2) * .42, .60 + (i // 2) * .5, k * .07, .16 + k * .07, .17, .21, ('pr', 'pc', 'py', 'pg', 'pk', 'pb')[(i + k) % 6], 18) for i in range(4) for k in range(9)]; b.rows(1.6, 2.51, 1.35, 2.2, 1.40, 101, .40, kinds='x'); [b.box((.15 + i * .32, .25, 0), (.42 + i * .32, .43, .36), 'py').cyl(.36 + i * .32, .34, .36, .41, .03, .03, 'pr', 10) for i in range(4)]; [b.cyl(.35 + i * .45, .14, 1.98, 2.10, .19, .15, ('pc', 'pr', 'pg', 'py', 'pb')[i], 18) for i in range(5)]
# ---- seen from above
def top(k, d):
    R = random.Random(k + 40); b = B(); b.box((0, 0, -.1), (.8, .56, -.05), 'wood'); K = [(('tom', 'tom2'), .040, (1, 1, .92)), (('org',), .046, (1, 1, 1)), (('avo', 'avo2'), .050, (1, 1.35, .95)), (('oni', 'oni2'), .040, (1, 1, .85)), (('ban', 'ban', 'bang'), .034, (3.0, .95, .9)), (('pot', 'pot2'), .044, (1.3, 1, .9)), (('cab', 'cab2'), .10, (1, 1, .85)), (('bean', 'bean2'), .0135, (1.6, 1, 1))]; ms, r, q = K[k]
    for i in range(int(min(5200, .62 / (r * r)))): z = R.uniform(-.05, .02) if r > .02 else R.uniform(-.03, 0); b.ball(R.uniform(-.02, .82), R.uniform(-.02, .58), z, r * R.uniform(.88, 1.1), R.choice(ms), q if R.random() < .7 or k == 4 else (q[1], q[0], q[2]), 8 if r < .02 else 12)
    return b, .8, .56
def slab(d):
    b = B(); R = random.Random(5); b.box((-.1, -.1, -.4), (4.2, .9, -.3), 'wet'); [b.box((.012 + i * .583, .02 + R.uniform(-.012, .012), -.08 + R.uniform(-.01, .01)), (.571 + i * .583, .78 + R.uniform(-.012, .012), 0 + R.uniform(-.008, .006)), 'conc') for i in range(7)]; [b.box((.12 + i * .583 + e, .36, -.02), (.16 + i * .583 + e, .44, .009), 'wet') for i in range(7) for e in (0, .28)]; return b, 4.08, .8
def mud(d):
    b = B(); R = random.Random(6); b.box((-.1, -.1, -.1), (4.2, .9, 0), 'dirt'); b.box((-.1, .22, 0), (4.2, .56, .004), 'wet'); [b.ball(R.uniform(0, 4.08), R.uniform(.05, .75), 0, R.uniform(.012, .05), R.choice(['soil2', 'conc', 'soil2']), (1, 1, .5), 8) for _ in range(160)]; [b.box((x := R.uniform(0, 4), y := R.uniform(.1, .7), .004), (x + R.uniform(.02, .10), y + R.uniform(.02, .06), .012), R.choice(['leafd', 'broom', 'leafd', 'pw'])) for _ in range(45)]; return b, 4.08, .8
# ---- seen from the front
def sackf(k, d):
    b = B(); m = ['woven', 'woven', 'paper', 'woven'][k]; s = [('pg', 'pr'), ('pb', 'pb'), ('pw', 'pb'), ('po', 'pg')][k]; n = 26; f = lambda x, z: -.05 * math.sin(math.pi * x / .5) ** .5 - .008 * math.sin(x * 37 + z * 9) - .006 * math.sin(z * 31 + x * 13)
    for i in range(n):
        for j in range(n * 2): x0, x1, z0, z1 = i * .5 / n, (i + 1) * .5 / n, j * .82 / n / 2, (j + 1) * .82 / n / 2; q = abs(i + .5 - n / 2); b.poly([(x0, f(x0, z0), z0), (x1, f(x1, z0), z0), (x1, f(x1, z1), z1), (x0, f(x0, z1), z1)], s[0] if 9 < q < 10.4 else s[1] if 7.5 < q < 8.4 else (s[1] if k == 2 and 22 < j < 34 and q < 8 else m))
    b.box((-.1, .02, -.1), (.6, .05, .9), 'skirt'); return b, .5, .82
def matt(k, d):
    b = B(); R = random.Random(k); c = ('kit2', 'kit3')[k]; b.box((0, 0, 0), (1.9, .2, 1.0), c)
    for i in range(14):
        for j in range(8):
            x, z = (i + .5 * (j % 2)) * .145, (j + .4) * .13
            [b.ball(x + .034 * math.cos(a), -.001, z + .034 * math.sin(a), .021, 'pw' if k else 'pk', (1, .1, 1), 8) for a in [q * 1.2566 for q in range(5)]]; b.ball(x, -.002, z, .015, 'py', (1, .15, 1), 8)
    [b.box((0, -.012, z), (1.9, 0, z + .02), 'pw') for z in (0, .98)]; return b, 1.9, 1.0
def cloth(d):
    b = B(); R = random.Random(8); C = ['pr', 'pb', 'pw', 'jean', 'kit1', 'kit2', 'kit3', 'pg', 'py', 'pk', 'pc', 'kit4', 'pp']; b.box((-.1, .3, -.1), (3.6, .32, .9), 'skirt'); b.box((-.1, .0, .755), (3.6, .012, .77), 'tin'); [b.shirt(.13 + i * .235, .02 * (i % 2), .75, C[(i * 5) % 13], .34, .56 + .16 * R.random(), R) for i in range(15)]; return b, 3.46, .80
def door(k, d):
    b = B(); R = random.Random(k + 3); b.box((-.1, .10, -.1), (1.0, .14, 1.7), 'doorw'); [b.box((.05, .085, z), (.80, .10, z + .05), 'skirt') for z in (.05, .75, 1.42)]
    if k == 0: C = ['pr', 'pc', 'pg', 'py', 'pb', 'pk', 'po']; [b.cyl(.16 + (i % 3) * .26, .05, .22 + i // 3 * .40, .30 + i // 3 * .40, .115, .09, C[i % 7], 18) for i in range(9)]; [b.box((.09 + (i % 4) * .20, .02, .38 + (i // 4) * .40), (.19 + (i % 4) * .20, .05, .50 + (i // 4) * .40), C[(i * 3 + 1) % 7]) for i in range(12)]
    else: C = ['kit1', 'pw', 'kit2', 'pr', 'jean', 'pk']; [b.shirt(.24 + (i % 2) * .38, .04, 1.32 - (i // 2) * .62, C[i], .32, .52, R) for i in range(4)]
    return b, .86, 1.32
PICS = [('in%d' % i, f) for i, f in enumerate((i0, i1, i2, i3, i4, i5, i6, i7, i8, i9))] + [('crate%d' % i, lambda d, i=i: top(i, d)) for i in range(8)] + [('slab', slab), ('mud', mud)] + [('sack%d' % i, lambda d, i=i: sackf(i, d)) for i in range(4)] + [('mat0', lambda d: matt(0, d)), ('mat1', lambda d: matt(1, d)), ('cloth', cloth), ('door0', lambda d: door(0, d)), ('door1', lambda d: door(1, d))]
FLATV = lambda n: n.startswith(('crate', 'slab', 'mud'))
def shoot(sc, name, w, h, px, py, spp, flat):
    c = bpy.data.cameras.new('c'); c.type = 'ORTHO'; c.ortho_scale = w if px >= py else h; c.clip_end = 100; o = bpy.data.objects.new('c', c); sc.collection.objects.link(o); sc.camera = o; o.location = (w / 2, h / 2, 20) if flat else (w / 2, -20, h / 2); o.rotation_euler = (0, 0, 0) if flat else (math.pi / 2, 0, 0)
    sc.render.resolution_x, sc.render.resolution_y = px * 2, py * 2; k = (w / px) / (h / py); sc.render.pixel_aspect_x, sc.render.pixel_aspect_y = max(1, k), max(1, 1 / k)
    if px >= py and k < 1 or px < py and k > 1: pass
    sc.cycles.samples = spp; sc.cycles.use_denoising = True; sc.render.filepath = os.path.join(F.DIR, name + '.exr'); bpy.ops.render.render(write_still=True)
def render(i0_, i1_):
    for n, f in PICS[i0_:i1_]:
        sc = F.reset(); sc.render.threads = int(os.environ.get('THREADS', 2)); x, y, w, h = CELL[n]
        if n.startswith('in'): b = B(); f(b); W_, H_ = PW, PH; b.box((-1, -.02, PH), (PW + 1, .1, PH + 1), 'white'); b.box((-1, -.02, -.3), (0, .1, PH + .2), 'white'); b.box((PW, -.02, -.3), (PW + 1, .1, PH + .2), 'white')
        else: b, W_, H_ = f(None)
        b.make('b'); shoot(sc, n, W_, H_, w, h, SPP, FLATV(n)); print(n, flush=True)
# ---------------------------------------------------------------- words, drawn: plates and boards of nobody
def words():
    from PIL import ImageDraw, ImageFont
    Fo = lambda s, w='Bold': ImageFont.truetype(f'/usr/share/fonts/opentype/inter/Inter-{w}.otf', s); O = {}
    def pic(n, bg): w, h = CELL[n][2:]; im = Image.new('RGB', (w * 4, h * 4), bg); O[n] = im; return im, ImageDraw.Draw(im), w * 4, h * 4
    def fit(d, t, w, s, x, y, c, k='Bold'):
        while d.textlength(t, font=Fo(s, k)) > w: s -= 1
        d.text((x, y), t, fill=c, font=Fo(s, k), anchor='mm')
    def bus(d, x, y, k, c, b): d.rounded_rectangle((x - 62 * k, y - 48 * k, x + 62 * k, y + 34 * k), 12 * k, c); [d.rectangle((x - 54 * k + i * 28 * k, y - 38 * k, x - 32 * k + i * 28 * k, y - 8 * k), b) for i in range(4)]; [d.ellipse((x + e - 14 * k, y + 22 * k, x + e + 14 * k, y + 50 * k), c, b, int(5 * k)) for e in (-36 * k, 36 * k)]
    def moto(d, x, y, k, c): [d.ellipse((x + e - 34 * k, y - 4 * k, x + e + 34 * k, y + 64 * k), None, c, int(9 * k)) for e in (-62 * k, 62 * k)]; d.line([(x - 62 * k, y + 30 * k), (x - 20 * k, y - 14 * k), (x + 30 * k, y - 14 * k), (x + 62 * k, y + 30 * k)], c, int(11 * k)); d.line([(x + 30 * k, y - 14 * k), (x + 20 * k, y - 46 * k), (x + 2 * k, y - 50 * k)], c, int(9 * k)); d.rounded_rectangle((x - 46 * k, y - 30 * k, x + 18 * k, y - 12 * k), 8 * k, c); d.polygon([(x - 24 * k, y - 8 * k), (x + 26 * k, y - 8 * k), (x + 12 * k, y + 34 * k), (x - 14 * k, y + 34 * k)], c)
    im, d, w, h = pic('bus', '#1d4f91'); d.rounded_rectangle((14, 14, w - 14, h - 14), 26, None, '#ffffff', 9); bus(d, w / 2, 210, 2.0, '#ffffff', '#1d4f91'); fit(d, 'BISI', w - 70, 110, w / 2, 400, '#ffffff', 'Black'); fit(d, 'Aho bisi zihagarara', w - 60, 60, w / 2, 485, '#ffffff'); fit(d, 'Bus stop · Arrêt de bus', w - 60, 50, w / 2, 540, '#d5e4f7', 'Medium')
    im, d, w, h = pic('moto', '#f2c230'); d.rounded_rectangle((14, 14, w - 14, h - 14), 26, None, '#1c1c1c', 9); moto(d, w / 2, 190, 1.75, '#1c1c1c'); fit(d, 'MOTO', w - 80, 120, w / 2, 400, '#1c1c1c', 'Black'); fit(d, 'Aho moto zihagarara', w - 60, 60, w / 2, 490, '#1c1c1c'); fit(d, 'Moto stand', w - 60, 46, w / 2, 545, '#1c1c1c', 'Medium')
    im, d, w, h = pic('menu', '#23382d'); d.rectangle((0, 0, w, 14), '#8a5a30'); d.rectangle((0, h - 14, w, h), '#8a5a30'); d.rectangle((0, 0, 14, h), '#8a5a30'); d.rectangle((w - 14, 0, w, h), '#8a5a30'); fit(d, 'UYU MUNSI', w - 70, 90, w / 2, 90, '#ffd65c', 'ExtraBold'); [fit(d, t, w - 80, 62, w / 2, 190 + i * 74, '#f3f1e6', 'SemiBold') for i, t in enumerate(('Umuceri', 'Ibishyimbo', 'Ibirayi', 'Isombe', 'Icyayi'))]
    im, d, w, h = pic('open', '#b3261e'); d.rectangle((16, 16, w - 16, h - 16), None, '#ffffff', 8); fit(d, 'HAFUNGUYE', w - 60, 110, w / 2, 130, '#ffffff', 'Black'); fit(d, 'Open · Ouvert', w - 60, 60, w / 2, 215, '#ffe3a8'); d.line((60, 275, w - 60, 275), '#ffffff', 5); [fit(d, t, w - 70, 60, w / 2, 340 + i * 78, '#ffffff', 'SemiBold') for i, t in enumerate(('Amata', 'Imigati', 'Amazi'))]
    im, d, w, h = pic('hair', '#13294b'); d.rectangle((16, 16, w - 16, h - 16), None, '#ffcf45', 8); fit(d, 'KOGOSHA', w - 60, 110, w / 2, 110, '#ffcf45', 'Black'); [d.line(l, '#ffffff', 20) for l in ((130, 200, 300, 420), (310, 200, 140, 420))]; [d.ellipse((x - 42, 400, x + 42, 484), None, '#ffffff', 16) for x in (110, 330)]; fit(d, 'Abagabo · Abana', w - 60, 60, w / 2, 540, '#ffffff', 'SemiBold')
    im, d, w, h = pic('inite', '#1f6b46'); d.rectangle((10, 10, w - 10, h - 10), None, '#ffffff', 6); fit(d, 'INITE', w - 60, 150, w / 2, 110, '#ffffff', 'Black'); fit(d, 'Guhamagara · Interineti', w - 60, 60, w / 2, 220, '#ffe08a', 'SemiBold')
    for i, t in enumerate(('14', '27', '61', '108')): im, d, w, h = pic('no%d' % i, '#f1f0ea'); d.rectangle((5, 5, w - 5, h - 5), None, '#1d3f7a', 6); fit(d, t, w - 40, 110, w / 2, h / 2 + 2, '#1d3f7a', 'ExtraBold')
    return O
def sheet():
    r = np.array([.80, .84, .90], 'f4') * .80; A = np.zeros((1024, 2048, 3), 'f4'); K = np.zeros((1024, 2048, 3), 'f4'); half = lambda a: (a[::2, ::2] + a[1::2, ::2] + a[::2, 1::2] + a[1::2, 1::2]) / 4
    sc = F.reset(); b = B(); b.poly([(-9, 0, -9), (9, 0, -9), (9, 0, 9), (-9, 0, 9)], 'white'); F.mat('cal', (.8, .8, .8)); b.make('r').data.materials[0] = F.MATS['cal'][0]; shoot(sc, 'ref', 2, 2, 16, 16, 128, False); r = F.load('ref.exr').mean((0, 1)) / .8
    for n, _ in PICS:
        x, y, w, h = CELL[n]; a = half(F.load(n + '.exr')) / r; g = a.mean(2, keepdims=True); f = {'i': .62, 'cr': .80, 'cl': .60, 'do': .60, 'ma': .62}.get(n[:1] if n[0] == 'i' else n[:2], .85); a = (g + (a - g) * f) * (.90 if n[0] == 'i' else .92)      # bought goods in daylight are duller than paint
        a *= .80 + .40 * fbm(h, w, 1.6, len(n) * 7 + x + y, 1, 40)[..., None]; A[y:y + h, x:x + w] = a; K[y:y + h, x:x + w] = (0, .42, 0) if n.startswith('in') else (1, 0, 0)
    A = np.sqrt(np.clip(A, 0, 1)); s = A - blur(A, .8); A = A + s * .45
    for n, im in words().items(): x, y, w, h = CELL[n]; A[y:y + h, x:x + w] = np.asarray(im.resize((w, h), Image.LANCZOS)) / 255. * .93; K[y:y + h, x:x + w] = (1, 0, 0)
    save('shops.webp', A, 80); save('shops-mask.webp', Image.fromarray((K * 255).astype('uint8')).resize((512, 256), Image.BOX), 80); Image.fromarray((np.clip(A, 0, 1) * 255).astype('uint8')).save(os.path.join(F.DIR, 'sheet.png'))
if __name__ == '__main__':
    a = sys.argv[1:] or ['render']; 
    if a[0] == 'render': render(*(map(int, a[1:3]) if len(a) > 2 else (0, len(PICS))))
    if a[0] == 'sheet': sheet()
    if a[0] == 'models': import world_shops_models
