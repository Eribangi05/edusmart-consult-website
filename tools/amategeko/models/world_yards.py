"""Second sheet of wall pieces for the Kigali drive: newer kinds of houses, fences, gates (houses.js and yards.js). Same kit, light and
measures as world_facades.py, which must lie beside this file: one cell = 3.2 m of wall, one storey of 3.1 m, rendered straight on in Cycles.
Everything is invented in the manner of Kigali: photographs were looked at, none is used. No brand, no name.
    python world_yards.py render [first last]     cells into $WORLD_TMP/yards (can be split over several runs)
    python world_yards.py sheet                   yards.webp (2048 x 1024, 8 x 4 cells) and yards-mask.webp (red: colour of the house, green: glass)
Cells 22 to 27 (fences, gates) are drawn 2.0 m high and stretched to the whole cell; yards.js presses them back."""
import world_facades as F, bpy, math, os, random, sys, numpy as np
from world_common import *
from world_facades import Bay, W, H, N, PAD, win, surround, lint, shop, vents
F.DIR = os.path.join(TMP, 'yards'); os.makedirs(F.DIR, exist_ok=True); F.SPP = SPP = int(os.environ.get('SPP', 14)); r0 = F.reset
def reset(): sc = r0(); sc.render.threads = int(os.environ.get('THREADS', 1)); return sc
NEW = {'char': ((.045, .050, .058), 'wall'), 'slat': ((.27, .135, .065), 'metal'), 'slat2': ((.21, .10, .048), 'metal'), 'mauve': ((.35, .29, .28), 'wall'), 'dbrown': ((.155, .062, .038), 'metal'), 'cream': ((.72, .66, .50), 'metal'), 'reed': ((.36, .235, .135), 'metal'), 'reed2': ((.27, .165, .092), 'metal'), 'reed3': ((.44, .31, .19), 'metal'), 'leaf': ((.055, .115, .028),), 'leaf2': ((.085, .165, .040),), 'leaf3': ((.035, .078, .020),), 'gate': ((.62, .62, .62), 'metal', 3), 'gated': ((.40, .40, .40), 'metal', 3), 'rust': ((.24, .10, .05), 'metal'), 'mura': ((.045, .16, .30), 'wall'), 'cutst': ((.30, .245, .19), 'stone'), 'cap': ((.46, .44, .40), 'dirt'), 'offw': ((.72, .70, .64), 'metal')}
M0 = F.M
def M(n): return F.mat(n, *NEW[n]) if n in NEW else M0(n)
F.M = M
# ---- modern villa: white plaster, charcoal frames, large glass, timber
def boxf(b, h, m='char', t=.13, o=.22): b.box((h[0] - t, -o, h[1] - t), (h[0], .02, h[3] + t), m); b.box((h[2], -o, h[1] - t), (h[2] + t, .02, h[3] + t), m); b.box((h[0], -o, h[3]), (h[2], .02, h[3] + t), m); b.box((h[0], -o, h[1] - t), (h[2], .02, h[1]), m)
def v0(b): h = (.42, .55, 2.78, 2.55); b.wall([h], d=.25).room(); win(b, *h, 3, 'blackfr', 'glass', cur='cur1', half=1, y=.16); boxf(b, h)
def v1(b): h = (.35, 1.55, 1.95, 2.45); b.wall([h], d=.22).room(m='roomd'); win(b, *h, 2, 'blackfr', 'glassd', y=.14); [b.box((2.22 + i * .115, -.07, .12), (2.29 + i * .115, .0, 2.92), 'slat' if i % 3 else 'slat2') for i in range(8)]
def v2(b): b.wall(); b.box((0, -.05, 0), (W, 0, .5), 'char'); b.box((1.55, -.012, .5), (1.59, 0, H), 'grey')
def v3(b): h = (.2, .03, 3.0, 2.6); b.wall([h], d=.4).room(y=.35); [b.pane(.2 + i * .934, .03, .2 + (i + 1) * .934, 2.6, .26 + .03 * (i % 2), 'blackfr', 'glass', t=.055) for i in range(3)]; b.curtain(.25, .95, .05, 2.55, .5, 'blind'); b.box((0, -.12, 2.62), (W, .02, 2.86), 'char')
def v4(b):
    d = (.95, 0, 2.6, 2.6); b.wall([d], d=.35).room(y=.35); b.box((.98, .16, .03), (2.12, .22, 2.56), 'slat'); [b.box((.98, .145, .03 + i * .317), (2.12, .17, .045 + i * .317), 'wood') for i in range(9)]; b.box((1.04, .08, .75), (1.08, .13, 1.75), 'alu'); b.pane(2.14, .03, 2.58, 2.56, .18, 'blackfr', 'glassd'); [b.box((.12 + i * .11, -.06, .05), (.185 + i * .11, 0, 2.9), 'slat' if i % 2 else 'slat2') for i in range(7)]; b.box((.8, -.10, 2.6), (2.75, .02, 2.72), 'char'); b.box((2.82, -.10, 1.85), (2.92, 0, 2.1), 'lampw')
# ---- modern flats
def m0(b): h = (.35, .04, 2.85, 2.45); b.wall([h], d=.25).room(); [b.pane(.35 + i * .834, .04, .35 + (i + 1) * .834, 2.45, .14 + .03 * (i % 2), 'blackfr', 'glass') for i in range(3)]; b.curtain(.4, 1.1, .05, 2.4, .32, 'cur3')
def m1(b): h = (.4, 1.0, 2.8, 2.35); b.wall([h], d=.22).room(); win(b, *h, 4, 'blackfr', 'glass', cur='blind', half=.5, y=.13); b.box((.33, -.05, .93), (2.87, .02, 1.0), 'char'); b.ac(1.9, .18)
def m2(b): h = (1.2, 1.35, 2.0, 2.35); b.wall([h], 'char', .22).room(m='roomd'); win(b, *h, 1, 'blackfr', 'glassb', y=.14); b.box((0, -.01, 1.02), (W, 0, 1.04), 'dark')
# ---- townhouses in a row: tall window of the stairs over a brown double door, small square windows
def t0(b): h = (.75, .0, 2.45, 2.5); b.wall([h], d=.18).room(m='roomd'); [b.pane(.75 + i * .567, j * 1.25, .75 + (i + 1) * .567, (j + 1) * 1.25, .1, 'white', 'glassb', t=.045) for i in range(3) for j in range(2)]; surround(b, (.75, -.2, 2.45, 2.5), 'trim', .11)
def t1(b):
    d = (.75, 0, 2.45, 2.2); b.wall([d, (.75, 2.62, 2.45, H)], d=.18).room(); b.door(.75, .02, 2.45, 2.18, .10, 'dbrown', 2); [b.pane(.75 + i * .567, 2.62, .75 + (i + 1) * .567, H, .1, 'white', 'glassb', t=.045) for i in range(3)]; b.box((.45, -.55, 2.3), (2.75, 0, 2.42), 'trim'); b.box((2.72, -.10, 1.75), (2.82, 0, 1.98), 'lampw')
def t2(b): h = (1.05, 1.0, 2.1, 2.2); b.wall([h], d=.16).room(); win(b, *h, 2, 'white', 'glass', cur='cur1', half=1); surround(b, h, 'trim', .08)
def t3(b): h = (1.35, 1.25, 2.15, 2.15); b.wall([h], d=.16).room(m='roomd'); win(b, *h, 1, 'white', 'glassd', bars='barw'); surround(b, h, 'trim', .08); b.box((0, -.03, 0), (W, 0, .45), 'cutst'); b.box((2.62, -.05, 1.5), (2.86, 0, 1.85), 'grey')
# ---- brick with gables
def g0(b):
    h = (.75, .04, 2.45, 2.4); b.wall([h], 'brick', .22).room(); [b.pane(.75 + i * .85, .04, 1.6 + i * .85, 1.95, .13, 'white', 'glass', t=.08) for i in range(2)]; [b.pane(.75 + i * .85, 1.97, 1.6 + i * .85, 2.4, .13, 'white', 'glassb', t=.05) for i in range(2)]; b.curtain(.8, 1.5, .05, 1.9, .3, 'cur1'); b.box((.55, -.05, 2.4), (2.65, .02, 2.58), 'trim'); b.box((0, -.05, 2.9), (W, .02, H), 'trim'); [b.box((x, -.09, 0), (x + .18, 0, 2.9), 'brick2') for x in (0, W - .18)]
def g1(b):
    h = [(.28, 0, 1.75, 2.45), (1.95, .85, 2.92, 2.45)]; b.wall(h, 'brick', .25).room(); b.box((.30, .9, 0), (1.7, 1.3, .95), 'wood'); b.goods(.3, 1.72, .1, 2.4, 1.6, 77); b.box((.28, -.62, .02), (.33, .14, 2.42), 'doorb'); b.box((1.70, -.62, .02), (1.75, .14, 2.42), 'doorb'); win(b, *h[1], 2, 'white', 'glass', bars='barw'); b.goods(2.0, 2.9, .95, 2.4, .5, 5); b.box((.05, -.05, 2.45), (W - .05, .02, 2.68), 'trim'); [b.box((x, -.09, 0), (x + .16, 0, H), 'brick2') for x in (0, W - .16)]
def g2(b): h = [(.45, .85, 1.35, 2.3), (1.85, .85, 2.75, 2.3)]; b.wall(h, 'brick', .2).room(m='roomd'); [win(b, *q, 2, 'white', 'glass', cur='cur1', half=1) for q in h]; [lint(b, q) for q in h]; b.box((0, -.05, 2.9), (W, .02, H), 'trim'); [b.box((x, -.09, 0), (x + .18, 0, 2.9), 'brick2') for x in (0, W - .18)]
# ---- bungalow
def b0(b): h = (.5, .85, 2.7, 2.2); b.wall([h], d=.18).room(); win(b, *h, 4, 'white', 'glass', cur='cur3', half=1, bars='barw'); surround(b, h, 'white', .12, .05); b.box((0, -.04, 0), (W, 0, .42), 'char')
def b1(b): d, h = (.4, 0, 1.4, 2.25), (1.75, .75, 2.85, 2.2); b.wall([d, h], d=.18).room(); b.door(d[0], .02, d[2], 2.23, .08, 'dbrown', 1, True); win(b, *h, 2, 'white', 'glass', cur='cur1', bars='barw', half=1); surround(b, h, 'white', .1); surround(b, (d[0], -.2, d[2], d[3]), 'white', .1); b.box((0, -.04, 0), (.3, 0, .42), 'char'); b.box((1.5, -.04, 0), (W, 0, .42), 'char')
# ---- offices
def x0(b):
    hs = [(.38, 0, 1.22, H), (1.98, 0, 2.82, H)]; b.wall(hs, d=.35).room(m='roomd', y=.35)
    for a, _, c, _ in hs: b.box((a, .2, 0), (c, .26, .75), 'span'); b.pane(a, .75, c, 2.3, .2, 'steel', 'glassb', t=.04); b.pane(a, 2.3, c, H, .2, 'steel', 'glassb', t=.04)
    b.blind(.4, 1.2, 1.7, 3.0, .32)
def x1(b): h = (.55, .65, 2.65, 2.55); b.wall([h], d=.4).room(m='roomd', y=.4); win(b, *h, 2, 'steel', 'glassb', cur='blind', half=.4, y=.3); boxf(b, h, 'char', .10, .10)
def x2(b): b.room(0, W, 0, 2.7, .9, 3.2); [b.pane(i * 1.067, .02, (i + 1) * 1.067, 2.65, .8, 'blackfr', 'glassb', t=.05) for i in range(3)]; b.box((-.22, -.05, 0), (.22, .3, 2.7), 'pil'); b.box((W - .22, -.05, 0), (W + .22, .3, 2.7), 'pil'); b.box((0, -.05, 2.65), (W, .9, H), 'wall'); b.box((0, .3, -.02), (W, .9, .02), 'tile'); b.box((1.3, .74, 1.0), (1.34, .78, 1.7), 'alu')
# ---- walls and fences
def w0(b): b.wall((), 'cutst'); r = random.Random(3); [b.box((.5 + i * 1.05, -.06, z), (.58 + i * 1.05, .02, z + .08), 'grey') for i in range(3) for z in (.55, 1.65, 2.6)]
def w1(b): b.wall((), 'block'); b.box((0, -.02, 2.45), (W, 0, 2.6), 'conc')
def zs(b): b.V = [(x, y, z * H / 2.0) for x, y, z in b.V]
def w2(b):
    r = random.Random(8); x = 0; b.poly([(0, .06, 0), (W, .06, 0), (W, .06, 2), (0, .06, 2)], 'wood')
    while x < W: w = r.uniform(.014, .030); y = r.uniform(-.012, .012); t = 1.90 + r.uniform(-.05, .09); m = r.choice(['reed', 'reed', 'reed2', 'reed3']); q = [(x, y + .01), (x + w * .3, y - .012), (x + w * .7, y - .012), (x + w, y + .01)]; [b.poly([(*q[i], 0), (*q[i + 1], 0), (*q[i + 1], t), (*q[i], t)], m) for i in range(3)]; x += w * .93
    [b.box((0, -.04, z), (W, -.015, z + .035), 'reed2') for z in (.32, .98, 1.62)]; zs(b)
def w3(b):
    r = random.Random(5); b.poly([(0, .12, 0), (W, .12, 0), (W, .12, 1.93), (0, .12, 1.93)], 'leaf3')
    for i in range(5200):
        x, z = r.uniform(.02, W - .02), r.uniform(0, 1.97) ** 1.0; y = -.02 - .16 * (.5 + .5 * math.sin(x * 2 * math.pi / W * 3 + z * 2.3) * math.cos(z * 4.1)) + r.uniform(-.05, .05); a, s = r.uniform(0, 6.28), r.uniform(.022, .045); c, d = math.cos(a) * s, math.sin(a) * s; t = r.uniform(-.03, .03)
        b.poly([(x - c, y, z - d), (x + d * .45, y - .02, z - c * .45), (x + c, y + t, z + d), (x - d * .45, y - .01, z + c * .45)], r.choice(['leaf', 'leaf', 'leaf2', 'leaf3']))
    zs(b)
# ---- gates, 3.2 m wide in the picture
def back(b): b.poly([(0, .5, 0), (W, .5, 0), (W, .5, 2), (0, .5, 2)], 'dark')
def k0(b):       # sliding gate, cream slats that turn their direction in a black frame
    back(b); b.box((0, -.03, .06), (W, .03, .16), 'blackfr'); b.box((0, -.03, 1.88), (W, .03, 1.97), 'blackfr'); [b.box((x - .04, -.03, .06), (x + .04, .03, 1.97), 'blackfr') for x in (.04, 1.08, 2.12, W - .04)]
    for p, (x1, x2) in enumerate(((.08, 1.04), (1.12, 2.08), (2.16, 3.12))):
        for i in range(-14, 30):       # slats at a slant, cut to the panel
            sg = 1 if p % 2 else -1; z = .16 + i * .135; pts = [(x1, z), (x2, z + sg * .62), (x2, z + sg * .62 + .075), (x1, z + .075)]
            if p == 1 and i % 2: continue
            c = []
            for (ax, az), (bx, bz) in zip(pts, pts[1:] + pts[:1]):
                c.append((ax, az))
            for lim, up in ((.16, 0), (1.88, 1)):
                o = []
                for (ax, az), (bx, bz) in zip(c, c[1:] + c[:1]):
                    ia = az <= lim if up else az >= lim; ib = bz <= lim if up else bz >= lim
                    if ia: o.append((ax, az))
                    if ia != ib: t = (lim - az) / (bz - az); o.append((ax + (bx - ax) * t, lim))
                c = o
                if len(c) < 3: break
            if len(c) >= 3: b.poly([(x, -.012, zz) for x, zz in c], 'cream')
    zs(b)
def k1(b):       # two leaves of steel sheet with raised panels
    back(b)
    for x in (.03, 1.62):
        b.box((x, 0, .05), (x + 1.55, .04, 1.86), 'gate'); [b.box((x + a, -.04, .05), (x + a + .06, .0, 1.86), 'gated') for a in (0, .745, 1.49)]; [b.box((x, -.04, z), (x + 1.55, 0, z + .06), 'gated') for z in (.05, .74, 1.80)]
        for j in range(2): [b.box((x + .12 + j * .75, -.022, z1), (x + .68 + j * .75, 0, z2), 'gate') for z1, z2 in ((.18, .68), (.88, 1.72))]; [b.box((x + .28 + j * .75, -.036, z1), (x + .52 + j * .75, 0, z2), 'gated') for z1, z2 in ((.30, .56), (1.05, 1.55))]
        [b.poly([(x + .07 + i * .115, -.01, 1.86), (x + .10 + i * .115, -.01, 1.86), (x + .085 + i * .115, -.01, 1.99)], 'gated') for i in range(13)]
    b.box((1.50, -.07, .95), (1.72, -.03, 1.0), 'alu'); zs(b)
def k2(b):       # timber boards in a steel frame
    back(b); [b.box((.05, -.02, .07 + i * .118), (W - .05, .02, .165 + i * .118), 'slat' if (i * 7 % 5) else 'slat2') for i in range(15)]; [b.box((x - .035, -.045, .03), (x + .035, .03, 1.90), 'blackfr') for x in (.04, 1.56, 1.64, W - .04)]; [b.box((0, -.045, z), (W, .03, z + .05), 'blackfr') for z in (.03, 1.85)]; b.box((1.74, -.09, .85), (1.78, -.04, 1.25), 'alu'); zs(b)
def k3(b):       # corrugated sheets on a frame, rusty at the foot
    b.ribs(0, 0, W, 1.95, 0, 'gate', .10, True); [b.box((x, -.03, 0), (x + .012, 0, 1.95), 'rust') for x in (.8, 1.6, 2.4)]; r = random.Random(2); [b.poly([(q := .1 + r.random() * 2.9, -.026, z), (q + .02, -.026, z), (q + .02, -.026, z + .02), (q, -.026, z + .02)], 'rust') for z in (.4, 1.0, 1.7) for _ in range(9)]; b.box((0, -.03, 0), (W, 0, .10), 'rust'); zs(b)
def p0(b): h = (.9, 1.35, 2.3, 2.2); b.wall([h], 'cutst', .25).room(m='roomd'); win(b, *h, 2, 'white', 'glassd', bars='bar'); b.box((h[0] - .15, -.03, h[3]), (h[2] + .15, .02, h[3] + .18), 'conc'); b.sill(h[0], h[2], h[1], 'conc'); b.box((0, -.05, 2.92), (W, .02, H), 'conc')
def p1(b): d = (.2, 0, 3.0, 2.45); b.wall([d], d=.25); [b.box((.2, .16, .02 + i * .49), (3.0, .2, .49 + i * .49), 'offw') for i in range(5)]; [b.box((.3 + j * .67, .145, .1 + i * .49), (.88 + j * .67, .17, .41 + i * .49), 'offw') for i in range(5) for j in range(4)]; [b.box((.2, .14, .485 + i * .49), (3.0, .21, .50 + i * .49), 'dark') for i in range(5)]; b.box((.1, -.04, 2.45), (3.1, .02, 2.6), 'char')
def p2(b):       # shop whose wall is painted in two colours
    d, h = (.35, 0, 1.45, 2.3), (1.8, .95, 2.9, 2.2); b.wall([d, h], d=.2).room(); b.box((0, -.012, 0), (.35, 0, 1.25), 'mura'); b.box((1.45, -.012, 0), (W, 0, .95), 'mura'); b.box((1.45, -.012, .95), (1.8, 0, 1.25), 'mura'); b.box((2.9, -.012, .95), (W, 0, 1.25), 'mura'); b.box((.35, -.8, .02), (.4, .1, 2.28), 'doorb'); b.goods(.4, 1.4, .1, 2.2, 1.3, 41); b.curtain(.95, 1.42, .4, 2.25, .3, 'cur2'); win(b, *h, 2, 'brownfr', bars='barw'); b.goods(1.85, 2.85, 1.05, 2.1, .55, 6)
def p3(b): shop(b); b.room(.16, 3.04, 0, 2.62, .25, 2.6); b.pane(.16, .02, 1.1, 2.1, .12, 'blackfr', 'glass', t=.06); b.pane(1.1, .02, 3.04, 2.1, .12, 'blackfr', 'glass', t=.06); b.pane(.16, 2.12, 3.04, 2.62, .12, 'blackfr', 'glassb'); [b.box((1.3 + i * .55, .5, 0), (1.75 + i * .55, .9, .75), 'wood') for i in range(3)]; [b.box((1.4 + i * .5, .6, 1.15), (1.62 + i * .5, .66, 1.5), 'paper') for i in range(3)]; b.box((.5, 1.4, 2.35), (2.6, 1.46, 2.4), 'lampw')
KIT = [v0, v1, v2, v3, v4, m0, m1, m2, t0, t1, t2, t3, g0, g1, g2, b0, b1, x0, x1, x2, w0, w1, w2, w3, k0, k1, k2, k3, p0, p1, p2, p3]
GROUND = {v3, v4, t1, t3, g1, b0, b1, x2, w2, w3, k0, k1, k2, k3, p1, p2, p3, v2}; FLAT = {w2, w3, k0, k1, k2, k3}
def render(i0, i1):
    for i in range(i0, min(i1, len(KIT))):
        sc = reset(); full = N / (N - 2 * PAD); f = KIT[i]; random.seed(i); b = Bay(f is not k0); f(b); gnd = f in GROUND
        for dx in (-1, 0, 1):
            b.make('bay', dx * W, 0)
            if f in FLAT: pass
            elif not gnd: b.make('bay', dx * W, H); b.make('bay', dx * W, -H)
            else: q = Bay(); q.wall(m='brick' if f is g1 else 'wall'); q.make('up%d' % dx, dx * W, H); g = Bay(); g.box((0, -.02, -1), (W, .3, 0), 'slab'); g.make('dn%d' % dx, dx * W, 0)
        if f in FLAT: q = Bay(False); q.poly([(-9, .55, H), (9, .55, H), (9, .55, 9), (-9, .55, 9)], 'leaf3' if f is w3 else 'dark' if f is not w2 else 'reed2'); q.make('sky')
        F.shoot(sc, f'{i:02d}', 2 * N, 2 * N, W * full, W / 2, H / 2, SPP, W / H)
        if os.environ.get('BLEND'): bpy.ops.wm.save_as_mainfile(filepath=os.path.join(F.DIR, f'{i:02d}.blend'))
        print('cell', i, f.__name__, flush=True)
def sheet():
    r = F.load('ref.exr')[8:24, 8:24].mean((0, 1)) / .8; A = np.zeros((1024, 2048, 3), 'f4'); K = np.zeros_like(A); half = lambda a: (a[::2, ::2] + a[1::2, ::2] + a[::2, 1::2] + a[1::2, 1::2]) / 4
    for i in range(len(KIT)):
        if os.path.exists(os.path.join(F.DIR, f'{i:02d}m.exr')): y, x = i // 8 * N, i % 8 * N; A[y:y + N, x:x + N] = half(F.load(f'{i:02d}.exr') / r); K[y:y + N, x:x + N] = half(F.load(f'{i:02d}m.exr'))
    # paint: a gate takes the colour given by yards.js (red in the mask), doors of shops get one here
    for i, f in enumerate(KIT):
        y, x = i // 8 * N, i % 8 * N; q, k = A[y:y + N, x:x + N], K[y:y + N, x:x + N]
        if f in (k1, k3): k[..., 0] = np.maximum(k[..., 0], k[..., 2])
        else: q *= 1 - k[..., 2:3] * (1 - np.array([[.13, .24, .45], [.38, .20, .10], [.14, .30, .20]][i % 3], 'f4') * 1.3)
    K[..., 2] = 0
    A = np.sqrt(np.clip(A, 0, 1)); s = A - blur(A, .8); save('yards.webp', A + s * .5, 86); save('yards-mask.webp', Image.fromarray((np.clip(K, 0, 1) * 255).astype('uint8')).resize((1024, 512), Image.BOX), 82)
if __name__ == '__main__':
    a = sys.argv[1:] or ['render']; i0, i1 = (int(a[1]), int(a[2])) if len(a) > 2 else (0, len(KIT))
    if a[0] == 'render': F.reset = reset; (F.ref() if i0 == 0 else 0); render(i0, i1)
    if a[0] == 'sheet': sheet()
