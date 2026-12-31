"""Trees, palms, shrubs, borders and stains of the road for the driving world: one picture (assets/world/flora2.webp, 2048 x 2048), light meshes for the
trees near the camera (flora2.bin) and the table of both in amategeko/flora.js. First: python world_flora_leaves.py (twigs with real leaves, rendered in Cycles).
Then: python world_flora.py trees [names]  builds each tree from trunk, limbs and twigs and renders its standing picture, its shade and its crown from above;
      python world_flora.py sheet          puts everything on the sheet and writes flora2.bin and the table;
      python world_flora.py old            the smaller sheet trees.webp of the training ground and the lesson scenes, from the same trees.
The standing picture and the near mesh are the same model, so the change between them is hardly seen."""
import sys, json, glob
from world_flora_lib import *
from PIL import ImageDraw, ImageFilter
BLEND = os.environ.get('FLORA_BLEND')                          # a folder: save each tree as a .blend with its materials
# ---- the sheet: x, y, w, h in pixels ----
TALL = ['royal', 'royal2', 'date', 'grev', 'grev2', 'euca', 'euca2', 'norfolk']; WIDE = ['ficus', 'mango', 'acacia', 'flame', 'jaca', 'feather']; LOW = ['young', 'young2', 'banana', 'banana2', 'boug', 'boug2', 'cypress', 'ball']
CELL = {k: (i * 256, 0, 256, 384) for i, k in enumerate(TALL)}; CELL.update({k: (i * 341, 384, 341, 300) for i, k in enumerate(WIDE)}); CELL.update({k: (i * 256, 684, 256, 256) for i, k in enumerate(LOW)})
LEAFS = {k: (i % 8 * 256, 940 + i // 8 * 256, 256, 256) for i, k in enumerate('ficus mango light feather flame jaca grev euca boug boug2 clip cyp'.split())}; LEAFS.update({k: (1024 + i % 2 * 512, 1196 + i // 2 * 128, 512, 128) for i, k in enumerate('royal date banana norf'.split())})
STRIPS = dict(lily=(0, 1452, 1024, 150), lily2=(0, 1602, 1024, 150), strap=(0, 1752, 1024, 90), hedge=(0, 1842, 1024, 126), tuft=(0, 1968, 1024, 80))
BARK = {k: (1024 + i * 128, 1452, 128, 256) for i, k in enumerate('royal date brown pale stem green'.split())}
SHADE = {k: (1024 + i * 176, 1708, 176, 176) for i, k in enumerate(('palm', 'round', 'flat', 'tall'))}; TOP = {k: (1024 + i * 164, 1884, 164, 164) for i, k in enumerate(('palm', 'round', 'flat', 'tall'))}
MARK = dict(patch=(1792, 1452, 256, 256), crack=(1728, 1708, 320, 176), track=(1680, 1884, 128, 164), oil=(1808, 1884, 120, 164), crack2=(1928, 1884, 120, 164))
SHEET = TMP + '/leaves.png'
def bark(k):
    """Bark by sums: 0.5 m round, 2 m up."""
    h, w = 256, 128; r = np.random.default_rng(3); y, x = np.mgrid[0:h, 0:w]; f = fbm(h, w, 1.4, 5, 2, 60); g = fbm(h, w, 1.0, 6, 4, 60, .22); n = r.random((h, w))
    if k == 'royal': a = .60 + (f - .5) * .22 - .16 * np.exp(-((y % 21 - 10) / 1.6) ** 2) + (n - .5) * .05; c = np.dstack([a * 1.02, a * .98, a * .90]); s = sm(.62, .75, fbm(h, w, 2, 9, 1, 12)); return c * (1 - s[..., None] * .22)
    if k == 'date': u, v = (x / 16 + y / 32) % 1, (x / 16 - y / 32) % 1; d = np.minimum(np.minimum(u, 1 - u), np.minimum(v, 1 - v)); a = .16 + .34 * sm(.02, .3, d) * (.6 + .6 * ((y / 32 + .5) % 1)) + (f - .5) * .2 + (n - .5) * .06; return np.dstack([a * 1.12, a * .92, a * .72])
    if k == 'brown': a = .36 + (g - .5) * .55 + (f - .5) * .2 + (n - .5) * .06; return np.dstack([a * 1.08, a * .96, a * .82])
    if k == 'pale': a = .74 + (f - .5) * .2 + (n - .5) * .03; s = sm(.56, .66, fbm(h, w, 1.8, 14, 2, 30, .5)); return np.dstack([a * 1.0, a * .94, a * .84]) * (1 - s[..., None] * np.array([.30, .36, .42]))
    if k == 'stem': a = .42 + (g - .5) * .30; m = (g > .6)[..., None]; c = np.dstack([a * .95, a * 1.02, a * .55]); return np.where(m, c * [1.1, .72, .62], c)
    a = .50 + (g - .5) * .14; return np.dstack([a * .80, a * 1.02, a * .42])                             # the green shaft of the royal palm
def leaves_sheet():
    im = Image.new('RGBA', (2048, 2048))
    for k, (x, y, w, h) in {**LEAFS, **STRIPS}.items(): q = Image.open(f'{TMP}/{k}.png').convert('RGBA'); q = q.crop((0, q.height - h, w, q.height)) if k in STRIPS else q; im.paste(bleed(q), (x, y))
    for k, (x, y, w, h) in BARK.items(): im.paste(Image.fromarray((np.clip(bark(k), 0, 1) * 255).astype('uint8')).convert('RGBA'), (x, y))
    im.save(SHEET); return im

# ---- a tree: quads with place, soft normal, place on the sheet, darkness inside, how far the wind moves it ----
class Tree:
    def __init__(s, seed): s.r = np.random.default_rng(seed); s.Q, s.N, s.U, s.A, s.F, s.puffs = [], [], [], [], [], []
    def add(s, q, n, uv, a=1, f=0): s.Q.append(np.asarray(q, float)); n = np.asarray(n, float); s.N.append(unit(np.broadcast_to(n, (4, 3)))); s.U.append(uv); s.A.append(np.broadcast_to(np.asarray(a, float), 4)); s.F.append(np.broadcast_to(np.asarray(f, float), 4))
    def tube(s, P, r0, r1, k='brown', seg=5, f0=0, f1=0, up=1.6):
        P = np.asarray(P, float); n = len(P); x, y, w, h = BARK[k]; R = np.linspace(r0, r1, n) if np.isscalar(r0) else r0; z = 0; ring = []
        for i in range(n): d = unit(P[min(n - 1, i + 1)] - P[max(0, i - 1)]); u = unit(np.cross(d, [.02, 1, .01])); v = np.cross(d, u); ring.append([(u * math.cos(t) + v * math.sin(t)) for t in np.arange(seg) / seg * 2 * math.pi])
        for i in range(n - 1):
            l = np.linalg.norm(P[i + 1] - P[i]) * h / up; z = z if z + l < h - 4 else 0; l = min(l, h - 4); f = [f0 + (f1 - f0) * e / (n - 1) for e in (i, i, i + 1, i + 1)]
            for j in range(seg): k2 = (j + 1) % seg; a = j / seg, (j + 1) / seg; s.add([P[i] + ring[i][j] * R[i], P[i] + ring[i][k2] * R[i], P[i + 1] + ring[i + 1][k2] * R[i + 1], P[i + 1] + ring[i + 1][j] * R[i + 1]], [ring[i][j], ring[i][k2], ring[i + 1][k2], ring[i + 1][j]], [(x + 2 + a[0] * (w - 4), y + h - 2 - z), (x + 2 + a[1] * (w - 4), y + h - 2 - z), (x + 2 + a[1] * (w - 4), y + h - 2 - z - l), (x + 2 + a[0] * (w - 4), y + h - 2 - z - l)], 1, f)
            z += l
    def card(s, base, up, side, size, k, wide=1, cen=.12, f=.5):
        """A twig: base = foot, up = where it points, side = its breadth. The normal is set later, from the crown."""
        x, y, w, h = LEAFS[k]; up, side = unit(up), unit(side); a = base - up * size * cen; b = side * size * wide / 2; m = 3; s.add([a - b, a + b, a + b + up * size, a - b + up * size], np.cross(side, up), [(x + m, y + h - 1), (x + w - m, y + h - 1), (x + w - m, y + m), (x + m, y + m)], 1, [f * .4, f * .4, f, f]); s.puffy = getattr(s, 'puffy', set()); s.puffy.add(len(s.Q) - 1)
    def puff(s, c, rad, k, n, size, droop=0., spread=1.): s.puffs.append((np.array(c, float), np.broadcast_to(np.asarray(rad, float), 3).copy(), k, n, size, droop, spread))
    def fill(s, top, trunk='brown', limb=.09, fork=.45, twigs=3, thin=.35, lift=.35):
        """Limbs from the top of the trunk to every ball of leaves, twigs inside it, and the leaf cards on its surface."""
        r = s.r; top = np.asarray(top, float)
        for c, R, k, n, size, droop, spread in s.puffs:
            m = top + (c - top) * .5 + [0, 0, -lift * np.linalg.norm((c - top)[:2]) * .3] + r.normal(0, .08, 3) * np.linalg.norm(c - top) * .6; t = np.linspace(0, 1, 5)[:, None]; P = top * (1 - t) ** 2 + 2 * m * t * (1 - t) + (c - [0, 0, R[2] * .3]) * t ** 2; s.tube(P, limb, limb * thin, trunk, 5, 0, .25)
            for i in range(twigs): d = unit(r.normal(0, 1, 3) + [0, 0, .5]) * R * .75; j = r.integers(2, 5); s.tube([P[j], P[j] + d * .5 + [0, 0, .05], c + d], limb * thin * .8, .012, trunk, 3, .2, .4)
            i = np.arange(n) + .5; z = 1 - 2 * i / n; a = i * 2.39996 + r.random() * 6; o = np.c_[np.sqrt(1 - z * z) * np.cos(a), np.sqrt(1 - z * z) * np.sin(a), z] + r.normal(0, .12, (n, 3)); o = unit(o)
            for e in o:
                if e[2] < -.62 and r.random() < .8: continue
                p = c + e * R * r.uniform(.52, .80)
                if any(q[0] is not c and (((p - q[0]) / q[1]) ** 2).sum() < .32 for q in s.puffs): continue
                g = r.random(); z = size * r.uniform(.8, 1.18); tan = unit(np.cross(e, r.normal(0, 1, 3))); U = np.array([0, 0, 1.]) - e * e[2]; U = unit(U + tan * r.normal(0, .55) + [0, 0, .02])
                if g < .62: up = U + e * .35 - np.array([0, 0, droop]); s.card(p - unit(up) * z * .42, up, np.cross(up, e + r.normal(0, .25, 3)), z, k, spread)            # lies on the crown
                else: up = e * .9 + U * .3 - np.array([0, 0, droop]); s.card(p - e * z * .30, up, np.cross(up, r.normal(0, 1, 3)), z * 1.05, k, spread)                       # sticks out of it
    def soften(s, up=.30, ball=.62, floor=.34):
        """Normals bent outwards and shade inside, both from the balls of the crown."""
        if not s.puffs: return
        C = np.array([p[0] for p in s.puffs]); R = np.array([p[1] for p in s.puffs]); mid = (C * R[:, :1]).sum(0) / R[:, 0].sum(); ext = np.abs(C - mid).max(0) + R.max(0)
        def deep(p): return np.sqrt((((p - C) / R) ** 2).sum(1)).min()
        for i in getattr(s, 'puffy', ()):
            q = s.Q[i]; j = ((((q.mean(0) - C) / R) ** 2).sum(1)).argmin(); s.N[i] = unit((q - C[j]) / R[j] * ball + (q - mid) / ext * .55 + [0, 0, up]); d = np.array([deep(p) for p in q]); over = np.array([np.mean([deep(p + np.array([a, b, 1.]) * R[:, 2].mean() * .9) < .85 for a, b in ((0, 0), (.6, 0), (-.6, 0), (0, .6), (0, -.6))]) for p in q]); s.A[i] = np.clip(floor + (1 - floor) * sm(.25, 1.02, d) * (1 - .42 * over), 0, 1)
    def frond(s, base, az, el, L, k, wide, bend, n=5, fold=.45, f=1., tone=1.):
        x, y, w, h = LEAFS[k]; o = np.array([math.cos(az), math.sin(az), 0]); sd = np.array([-math.sin(az), math.cos(az), 0]); t = np.linspace(0, 1, n + 1); an = el - bend * t ** 1.3; st = np.c_[np.zeros(2), np.cumsum(np.c_[np.cos(an[:-1]), np.sin(an[:-1])], 0).T].T * L / n; P = np.asarray(base) + o * st[:, :1] + np.array([0, 0, 1.]) * st[:, 1:]
        for i in range(n):
            T0, T1 = [unit(o * math.cos(an[j]) + np.array([0, 0, 1.]) * math.sin(an[j])) for j in (i, i + 1)]; U0, U1 = np.cross(T0, sd) * -1, np.cross(T1, sd) * -1
            for e in (-1, 1): a, b = [unit(sd * e * math.cos(fold) + u * math.sin(fold) * (1 if fold > 0 else 1)) * wide / 2 for u in (U0, U1)]; u0, u1 = x + 2 + t[i] * (w - 4), x + 2 + t[i + 1] * (w - 4); ym, ye = y + h / 2, y + (2 if e > 0 else h - 2); nn = unit(np.array([U0, U1, U1, U0]) * .7 + np.array([0, 0, .5]) + o * .35); ao = (.55 + .45 * min(1, t[i] * 2.2)) * tone, (.55 + .45 * min(1, t[i + 1] * 2.2)) * tone; s.add([P[i], P[i + 1], P[i + 1] + b, P[i] + a], nn, [(u0, ym), (u1, ym), (u1, ye), (u0, ye)], [ao[0], ao[1], ao[1], ao[0]], [f * t[i] ** 1.5, f * t[i + 1] ** 1.5, f * t[i + 1] ** 1.5, f * t[i] ** 1.5])
    def out(s): return np.array(s.Q), np.array(s.N), np.array(s.U, float), np.array(s.A), np.array(s.F)

def royal(seed, H=6.6, n=17):
    t = Tree(seed); r = t.r; z = np.linspace(-.15, H, 9); lean = r.normal(0, .06, 2); P = np.c_[lean[0] * (z / H) ** 2, lean[1] * (z / H) ** 2, z]; t.tube(P, .25 - .09 * z / H + .05 * np.exp(-((z - H * .35) / 1.6) ** 2) + .07 * np.exp(-(z / .35) ** 2), 0, 'royal', 8, 0, .05, 2.4); e = P[-1]; t.tube([e, e + [0, 0, .75], e + [0, 0, 1.55]], np.array([.165, .15, .07]), 0, 'green', 7, .05, .1)
    [t.frond(e + [0, 0, 1.45], i * 2.39996 + r.normal(0, .15), [1.38, 1.12, .85, .55, .22, -.12][i % 6], r.uniform(3.0, 3.6), 'royal', 1.35, [1.35, 1.6, 1.75, 1.8, 1.6, 1.25][i % 6], 6, [.35, .30, .2, .05, -.15, -.3][i % 6], .55, [1.08, 1.05, 1, .95, .88, .8][i % 6]) for i in range(n)]; return t, 10.6
def young(seed, H=1.15, n=13):
    t = Tree(seed); r = t.r; t.tube([(0, 0, -.1), (0, 0, H * .5), (r.normal(0, .04), 0, H)], np.array([.17, .15, .10]), 0, 'royal', 6, 0, .05, 1.8); [t.frond([0, 0, H - .05], i * 2.39996 + r.normal(0, .2), [1.42, 1.22, .98, .7, .35][i % 5], r.uniform(2.2, 2.8), 'royal', .95, [1.2, 1.6, 1.85, 1.9, 1.6][i % 5], 5, [.4, .3, .2, .05, -.1][i % 5], .5, [1.1, 1.08, 1, .95, .85][i % 5]) for i in range(n)]; return t, 4.0
def date(seed, H=5.4):
    t = Tree(seed); r = t.r; z = np.linspace(-.15, H, 7); P = np.c_[.22 * (z / H) ** 2, 0 * z, z]; t.tube(P, .30 - .04 * z / H + .10 * np.exp(-(z / .4) ** 2), 0, 'date', 8, 0, .05, 1.3); x, y, w, h = BARK['date']
    for i in range(52):                                       # the stumps of cut leaves
        a = i * 2.39996; q = 1.3 + (H - 1.3) * i / 52; o = np.array([math.cos(a), math.sin(a), 0]); sd = np.array([-math.sin(a), math.cos(a), 0]) * .085; c = np.array([.22 * (q / H) ** 2, 0, q]) + o * .24; t.add([c - sd, c + sd, c + sd * .7 + o * .13 + [0, 0, .20], c - sd * .7 + o * .13 + [0, 0, .20]], o + [0, 0, .4], [(x + 20, y + 60), (x + 40, y + 60), (x + 40, y + 30), (x + 20, y + 30)], .9)
    [t.frond(P[-1] + [0, 0, .05], i * 2.39996 + r.normal(0, .12), [1.45, 1.25, 1.0, .72, .42, .1, -.25][i % 7], r.uniform(2.5, 3.0), 'date', .85, [.7, .9, 1.05, 1.1, 1.05, .9, .7][i % 7], 5, [.55, .5, .4, .3, .15, 0, -.2][i % 7], .45, [1.12, 1.1, 1.05, 1, .92, .82, .7][i % 7]) for i in range(30)]; return t, 8.8
def banana(seed, n=3):
    t = Tree(seed); r = t.r
    for j in range(n):
        a = j * 2.2 + seed; H = r.uniform(1.4, 2.1) if j else 2.2; b = np.array([math.cos(a), math.sin(a), 0]) * (.45 if j else .1); e = b + [r.normal(0, .12), r.normal(0, .1), H]; t.tube([b - [0, 0, .1], (b + e) / 2, e], np.array([.13, .10, .07]), 0, 'stem', 6, 0, .1); m = 8 if not j else 6
        for q in range(2): z = a + 1.1 + q * 2.6; t.frond(e - [0, 0, .16 + .1 * q], z, -.75, r.uniform(.95, 1.25), 'banana', .34, .75, 2, -.75, .3, .42)              # old leaves hang down the stem
        [t.frond(e - [0, 0, .06], i * 2.2 + a, [1.45, 1.2, .95, .75, .5, .2, 1.3, -.2][i], r.uniform(1.5, 1.95) * (.8 + H * .1), 'banana', .62, [.6, 1.0, 1.35, 1.6, 1.6, 1.5, 1.2, .9][i], 5, [.5, .3, .15, .05, -.1, -.3, .3, -.4][i], .6, [1.15, 1.1, 1.05, 1, .95, .8, 1.05, .65][i]) for i in range(m)]
    return t, 4.0
def ficus(seed):
    t = Tree(seed); r = t.r; t.tube([(0, 0, -.1), (0, 0, .25), (.05, 0, 1.1), (.02, .03, 1.9)], np.array([.30, .21, .18, .17]), 0, 'brown', 7)
    for i in range(9): a = i * 2.39996; q = [1.45, 1.3, 1.5, .9, 1.35, .5, 1.2, .3, 1.0][i]; t.puff((q * math.cos(a), q * math.sin(a), [3.0, 3.2, 3.1, 4.0, 3.3, 4.7, 4.0, 3.6, 4.5][i]), (1.25, 1.25, 1.02), 'ficus', 27, 1.12)
    t.fill((.02, .03, 1.8), limb=.10); t.soften(floor=.26); return t, 6.0
def mango(seed):
    t = Tree(seed); r = t.r; t.tube([(0, 0, -.1), (0, 0, .25), (-.06, 0, .9), (-.02, .03, 1.5)], np.array([.34, .24, .20, .19]), 0, 'brown', 7)
    for i in range(10): a = i * 2.39996 + 1; q = [1.9, 1.7, 1.95, 1.2, 1.75, .6, 1.6, 1.0, 1.85, .2][i]; t.puff((q * math.cos(a), q * math.sin(a), [2.5, 3.0, 2.7, 3.7, 2.4, 4.3, 3.4, 3.9, 2.9, 3.2][i]), (1.25, 1.25, 1.0), 'mango', 24, 1.28, .35)
    t.fill((-.02, .03, 1.4), limb=.11); t.soften(floor=.26); return t, 5.7
def acacia(seed, k='feather'):
    t = Tree(seed); r = t.r; t.tube([(0, 0, -.1), (0, 0, .2), (.10, 0, .9), (.02, .04, 1.65)], np.array([.26, .17, .15, .14]), 0, 'brown', 6); h = .3 if k == 'flame' else 0; n = 13 if h else 15; f = 1 if h else .85       # the acacia is an umbrella: broad, thin, flat; the flamboyant rounder
    for i in range(n): a = i * 2.39996 + seed; q = (2.45 if h else 2.75) * math.sqrt((i + .4) / n); t.puff((q * math.cos(a), q * math.sin(a) * .95, 4.45 + h - (.085 if h else .045) * q * q + r.normal(0, .10)), (1.1 * f, 1.1 * f, .36 + h * .8), k if k == 'feather' or i % 3 else 'feather', 17 if h else 14, 1.12 if h else .92, .25, 1.05)
    t.fill((.02, .04, 1.55), limb=.075, twigs=2, lift=-.45); t.soften(up=.5, ball=.4, floor=.40); return t, 6.0
def jaca(seed):
    t = Tree(seed); r = t.r; t.tube([(0, 0, -.1), (0, 0, .25), (.10, 0, 1.2), (-.02, .05, 2.0)], np.array([.25, .16, .14, .13]), 0, 'brown', 6)
    for i in range(12): a = i * 2.39996; q = [1.9, 1.7, 2.0, 1.2, 1.8, .7, 1.75, 1.2, 1.9, .3, 1.5, 1.0][i]; t.puff((q * math.cos(a), q * math.sin(a), [3.3, 3.9, 3.6, 4.7, 3.2, 5.3, 4.2, 4.0, 4.4, 5.6, 5.0, 3.6][i]), (1.0, 1.0, .72), 'feather' if i % 6 == 1 else 'jaca', 15, 1.12, .2)
    t.fill((-.02, .05, 1.9), limb=.075, twigs=3, lift=-.1); t.soften(floor=.42); return t, 6.6
def feather(seed):                                             # the wide tree with hanging feathered leaves, as beside the roundabout
    t = Tree(seed); r = t.r; t.tube([(0, 0, -.1), (0, 0, .3), (-.08, 0, 1.3), (0, .05, 2.2)], np.array([.30, .20, .17, .15]), 0, 'brown', 6)
    for i in range(13): a = i * 2.39996 + .7; q = [1.6, 1.7, 1.75, 1.3, 1.65, .9, 1.5, 1.2, 1.6, .4, 1.0, .7, 0][i]; t.puff((q * math.cos(a), q * math.sin(a), [2.6, 3.4, 3.0, 4.5, 2.7, 5.4, 3.9, 4.9, 3.6, 6.1, 5.5, 4.3, 3.4][i]), (1.1, 1.1, .88), 'light' if i % 5 == 2 else 'feather', 19, 1.22, .75)
    t.fill((0, .05, 2.1), limb=.085, twigs=2); t.soften(floor=.30); return t, 7.2
def tall(seed, k, H, n, rad, low, bk, size, droop, width, flat=.95, cards=15):
    t = Tree(seed); r = t.r; z = np.linspace(-.12, H * .86, 8); wob = np.cumsum(r.normal(0, .07, (8, 2)), 0); wob[0] = 0; P = np.c_[wob, z]; t.tube(P, .19 * (1 - .82 * (z / H).clip(0, 1)) + .08 * np.exp(-(z / .3) ** 2), 0, bk, 6, 0, .12, 2.2)
    at = lambda q: np.array([np.interp(q, z, P[:, 0]), np.interp(q, z, P[:, 1]), min(q, z[-1])])
    for i in range(n): f = (i + .5) / n; q = low + (H - low) * f; a = i * 2.39996 + r.normal(0, .4); o = width * (1 - f) ** .7 * r.uniform(.55, 1.1) * (1 if i < n - 1 else 0); c = at(q) * [1, 1, 0] + [o * math.cos(a), o * math.sin(a), q]; R = rad * r.uniform(.78, 1.2) * (1 - .35 * f); t.puffs = []; t.puff(c, (R, R, R * flat), k, cards, size * (1 - .2 * f), droop); s = at(max(low * .6, q - .9 - o * .5)); keep = t.puffs; t.fill(s, bk, .055 * (1 - .5 * f), twigs=2, lift=-.2); t.all = getattr(t, 'all', []) + keep
    t.puffs = t.all; t.soften(floor=.36); return t, H + .55
def norfolk(seed, H=9.2):
    t = Tree(seed); r = t.r; t.tube([(0, 0, -.1), (0, 0, H * .3), (0, 0, H * .65), (0, 0, H)], np.array([.17, .13, .08, .02]), 0, 'brown', 6, 0, .15, 2.2); n = 15
    for l in range(n):
        f = l / (n - 1); q = 1.0 + (H - 1.25) * f ** .92; L = 2.05 * (1 - f) ** .8 + .30; m = 6 if f < .7 else 5
        for i in range(m): t.frond((0, 0, q), i / m * 2 * math.pi + l * .55 + r.normal(0, .06), .10 + .35 * f, L * r.uniform(.9, 1.06), 'norf', .62 * (.5 + .5 * L / 2.3), -.45, 2, -.32, .25, r.uniform(.85, 1.1))
    return t, H + .3
def cypress(seed):
    t = Tree(seed); r = t.r; t.tube([(0, 0, -.05), (0, 0, .5)], .035, .02, 'brown', 4); t.puffs = [(np.array([0, 0, .78]), np.array([.30, .30, .85]), 0, 0, 0, 0, 0)]
    for i in range(30): f = i / 30; a = i * 2.39996; q = .15 + 1.02 * f; o = np.array([math.cos(a), math.sin(a), 0]); w = .15 * math.sin(min(1, f * .75 + .30) * math.pi) ** .7; t.card(np.array([0, 0, q - .12]) + o * w, np.array([0, 0, 1]) + o * .16, np.cross(o, [0, 0, 1]) + r.normal(0, .3, 3) * [1, 1, 0], .52 * (1 - .22 * f), 'cyp', .62, 0, .15)
    t.soften(up=.2, floor=.5); return t, 1.75
def ball(seed):
    t = Tree(seed); t.puff((0, 0, .5), (.56, .56, .5), 'clip', 46, .52); t.puff((.02, .01, .42), (.42, .42, .4), 'clip', 14, .5); t.fill((0, 0, .05), limb=.02, twigs=0); t.soften(floor=.38, up=.4); return t, 1.25
def boug(seed, k):
    t = Tree(seed); r = t.r
    for i in range(8): a = i * 2.39996 + seed; q = [.75, .7, .8, .45, .7, .2, .55, 0][i]; t.puff((q * math.cos(a), q * math.sin(a), [.55, .85, .6, 1.35, .75, 1.75, 1.2, .8][i]), (.62, .62, .50), k if i % 4 else 'light', 17, .78, .15)
    t.fill((0, 0, .1), limb=.03, twigs=1); t.soften(floor=.42); return t, 2.6
MAKE = dict(royal=lambda: royal(3), royal2=lambda: royal(8, 5.7, 15), young=lambda: young(5), young2=lambda: young(9, .55, 11), date=lambda: date(4), grev=lambda: tall(12, 'grev', 9.6, 15, 1.28, 2.0, 'brown', 1.35, .25, 1.35), grev2=lambda: tall(31, 'grev', 8.4, 13, 1.22, 1.5, 'brown', 1.3, .3, 1.6), euca=lambda: tall(17, 'euca', 10.6, 13, 1.25, 4.0, 'pale', 1.45, .45, 1.6, .85, 13), euca2=lambda: tall(23, 'euca', 9.4, 11, 1.3, 3.0, 'pale', 1.5, .5, 1.9, .8, 14),
    norfolk=lambda: norfolk(6), ficus=lambda: ficus(4), mango=lambda: mango(7), acacia=lambda: acacia(2), flame=lambda: acacia(5, 'flame'), jaca=lambda: jaca(9), feather=lambda: feather(11), banana=lambda: banana(1, 3), banana2=lambda: banana(4, 4), boug=lambda: boug(2, 'boug'), boug2=lambda: boug(6, 'boug2'), cypress=lambda: cypress(3), ball=lambda: ball(5))
GROUP = dict(palm='royal', round='ficus', flat='acacia', tall='grev')

# ---- Cycles ----
def sheet_mat():
    m = bpy.data.materials.new('sheet'); m.use_nodes = True; t = m.node_tree; t.nodes.clear(); N, L = t.nodes.new, t.links.new; im = N('ShaderNodeTexImage'); im.image = bpy.data.images.load(SHEET, check_existing=True); im.interpolation = 'Cubic'; vc = N('ShaderNodeVertexColor'); vc.layer_name = 'c'; mx = N('ShaderNodeMix'); mx.data_type = 'RGBA'; mx.blend_type = 'MULTIPLY'; mx.inputs[0].default_value = 1; L(im.outputs[0], mx.inputs[6]); L(vc.outputs[0], mx.inputs[7])
    d = N('ShaderNodeBsdfDiffuse'); g = N('ShaderNodeBsdfTranslucent'); a = N('ShaderNodeMixShader'); a.inputs[0].default_value = .30; L(mx.outputs[2], d.inputs[0]); L(mx.outputs[2], g.inputs[0]); L(d.outputs[0], a.inputs[1]); L(g.outputs[0], a.inputs[2]); tr = N('ShaderNodeBsdfTransparent'); b = N('ShaderNodeMixShader'); o = N('ShaderNodeOutputMaterial'); L(im.outputs[1], b.inputs[0]); L(tr.outputs[0], b.inputs[1]); L(a.outputs[0], b.inputs[2]); L(b.outputs[0], o.inputs[0]); return m
def show(T, M, shear=0):
    Q, N, U, A, F = T; n = len(Q); Q = Q.copy().reshape(-1, 3)
    if shear: Q[:, 0] += .525 * Q[:, 2]; Q[:, 1] += .45 * Q[:, 2]; Q[:, 2] *= .02
    me = bpy.data.meshes.new('t'); me.vertices.add(n * 4); me.vertices.foreach_set('co', Q.astype('f4').ravel()); me.loops.add(n * 4); me.loops.foreach_set('vertex_index', np.arange(n * 4)); me.polygons.add(n); me.polygons.foreach_set('loop_start', np.arange(0, n * 4, 4)); me.update(calc_edges=True); uv = me.uv_layers.new(); uv.data.foreach_set('uv', (U.reshape(-1, 2) / 2048 * [1, -1] + [0, 1]).astype('f4').ravel())
    a = me.color_attributes.new('c', 'FLOAT_COLOR', 'POINT'); k = (.55 + .45 * A.reshape(-1))[:, None]; a.data.foreach_set('color', np.c_[k, k, k, np.ones(n * 4)].astype('f4').ravel()); me.materials.append(M); me.normals_split_custom_set_from_vertices([tuple(x) for x in N.reshape(-1, 3)]) if not shear else 0; o = bpy.data.objects.new('t', me); sc.collection.objects.link(o)
SKY = dict(sun=3.3, sky=.85)
def picture(k, w, h, spp=90): T, H = MAKE[k](); T = T.out(); clear(); show(T, sheet_mat()); light(**SKY); s = H * max(w / h, 1); im = shot((0, 0, H / 2), (0, -1, 0), s, w, h, k + '_p', spp=spp); return T, H, im
def trees(names):
    import time; leaves_sheet()
    for k in names or [*CELL]:
        t0 = time.time(); x, y, w, h = CELL[k]; T, H, im = picture(k, w, h, 90); np.savez(f'{TMP}/{k}.npz', H=H, Q=T[0], N=T[1], U=T[2], A=T[3], F=T[4]); print(k, len(T[0]) * 2, 'triangles', round(time.time() - t0, 1), 's', T[0].reshape(-1, 3).min(0).round(2), T[0].reshape(-1, 3).max(0).round(2), flush=True)
        if BLEND: bpy.ops.wm.save_as_mainfile(filepath=f'{BLEND}/{k}.blend')
        for g, q in GROUP.items():
            if q == k: extra(g, T, H)
def extra(g, T, H):
    P = T[0].reshape(-1, 3); R = np.abs(P[:, :2]).max() * 1.03; M = sheet_mat(); clear(); show(T, M); shot((0, 0, 0), (0, 0, 1), 2 * R, 164, 164, 'top_' + g, (-.42, -.36, .8), 48); clear(); show(T, M, 1); E = .525 * H + 2 * R; shot((E / 2 - R, E / 2 - R, 0), (0, 0, 1), E, 176, 176, 'shade_' + g, (0, 0, 1), 32); json.dump([round(float(R), 2), round(float(H), 2)], open(f'{TMP}/extra_{g}.json', 'w'))
# ---- the sheet, the meshes and the table ----
def marks():
    """Worn ways of the wheels, repaired places, cracks and oil: only how dark."""
    r = np.random.default_rng(8); o = {}
    x, y, w, h = MARK['track']; u = np.linspace(-1, 1, w)[None, :]; o['track'] = np.exp(-(u / .52) ** 2) * (1 - sm(.8, 1, abs(u))) * (.55 + .9 * (fbm(h, w, 1.6, 41, 2, 40, .3) - .2)) * (.8 + .4 * r.random((h, w)))
    x, y, w, h = MARK['patch']; yy, xx = np.mgrid[0:h, 0:w]; e = np.minimum(np.minimum(xx, w - 1 - xx), np.minimum(yy, h - 1 - yy)) + (fbm(h, w, 1.5, 43, 3, 40) - .5) * 9 - 6; o['patch'] = sm(0, 3, e) * (.50 + (fbm(h, w, .8, 44, 6, 90) - .5) * .5) + .38 * np.exp(-((e - 3) / 3.0) ** 2)
    def crack(w, h, seeds, net):
        im = Image.new('L', (w * 3, h * 3)); d = ImageDraw.Draw(im)
        def run(x, y, a, l, q):
            for i in range(l):
                a += r.normal(0, .30); x2, y2 = x + math.cos(a) * 14, y + math.sin(a) * 14; d.line([x, y, x2, y2], fill=int(150 + r.random() * 105), width=q); x, y = x2, y2
                if r.random() < net and l > 6: run(x, y, a + r.choice([-1, 1]) * r.uniform(.7, 1.5), l // 2, max(2, q - 1))
        [run(*k) for k in seeds]; a = np.asarray(im.resize((w, h), Image.LANCZOS)) / 255.; yy, xx = np.mgrid[0:h, 0:w]; e = np.minimum(np.minimum(xx, w - 1 - xx), np.minimum(yy, h - 1 - yy)); return np.clip(a * 1.25 + blur(a, 3) * .5, 0, 1) * sm(1, 12, e)
    x, y, w, h = MARK['crack']; o['crack'] = crack(w, h, [(30, 250, .1, 62, 5), (60, 330, -.2, 40, 4)], .10); x, y, w, h = MARK['crack2']; o['crack2'] = crack(w, h, [(180, 30, 1.5, 34, 4), (90, 60, 1.3, 26, 4), (260, 120, 1.9, 24, 3), (40, 260, .1, 20, 3), (60, 380, .0, 18, 3)], .22)
    x, y, w, h = MARK['oil']; a = np.zeros((h, w)); yy, xx = np.mgrid[0:h, 0:w]
    for i in range(26): c = r.normal(.5, .15, 2) * [w, h]; q = r.uniform(3, 17); a = np.maximum(a, sm(1.1, .6, np.hypot(xx - c[0], (yy - c[1]) * r.uniform(.7, 1.2)) / q) * r.uniform(.35, .95))
    o['oil'] = blur(a, 1.4); return o
def sheet():
    im = Image.open(SHEET).convert('RGBA'); dr = ImageDraw.Draw(im); T = dict(cell={}, strip={k: list(v) for k, v in STRIPS.items()}, shade={}, top={}, mark={k: list(v) for k, v in MARK.items()}); out = bytearray()
    for k, (x, y, w, h) in CELL.items():
        q = Image.open(f'{TMP}/{k}_p.png').convert('RGBA'); d = np.load(f'{TMP}/{k}.npz'); im.paste(bleed(q), (x, y)); Q, N, U, A, F = [d[i] for i in 'QNUAF']; P = Q.reshape(-1, 3); n = len(P); assert np.abs(P).max() < 16.3
        rec = np.zeros(n, [('p', '<i2', 3), ('u', '<u2', 2), ('n', 'i1', 3), ('a', 'u1'), ('f', 'u1'), ('z', 'u1')]); assert rec.itemsize == 16
        rec['p'] = np.round(np.c_[P[:, 0], P[:, 2], -P[:, 1]] * 2000); rec['u'] = np.round(U.reshape(-1, 2) * 2); m = N.reshape(-1, 3); rec['n'] = np.round(np.c_[m[:, 0], m[:, 2], -m[:, 1]] * 127); rec['a'] = np.clip(np.round(A.reshape(-1) * 200), 0, 255); rec['f'] = np.clip(np.round(F.reshape(-1) * 255), 0, 255)
        R = np.percentile(np.hypot(P[:, 0], P[:, 1]), 97); T['cell'][k] = dict(at=[x, y, w, h], H=round(float(d['H']), 2), R=round(float(R), 2), n=n, o=len(out)); out += rec.tobytes()
    for g in GROUP:
        R, H = json.load(open(f'{TMP}/extra_{g}.json')); x, y, w, h = SHADE[g]; a = np.asarray(Image.open(f'{TMP}/shade_{g}.png').convert('RGBA'))[..., 3]; im.paste(Image.fromarray(np.dstack([np.zeros((h, w, 3), 'uint8') + 20, a])), (x, y)); x, y, w, h = TOP[g]; im.paste(bleed(Image.open(f'{TMP}/top_{g}.png').convert('RGBA')), (x, y)); T['shade'][g] = dict(at=list(SHADE[g]), R=R, H=H); T['top'][g] = dict(at=list(TOP[g]))
    for k, a in marks().items(): x, y, w, h = MARK[k]; im.paste(Image.fromarray(np.dstack([np.zeros((h, w, 3), 'uint8') + 20, (np.clip(a, 0, 1) * 255).astype('uint8')])), (x, y))
    im.save(TMP + '/flora2.png'); save('flora2.webp', im, 50, alpha_quality=45); open(OUT + '/flora2.bin', 'wb').write(out); print('flora2.bin', len(out) // 1024, 'KB')
    p = os.path.join(ROOT, 'amategeko/flora.js'); s = open(p, newline='').read(); a = s.index('  var T = {'); b = s.index('\n', a); open(p, 'w', newline='').write(s[:a] + '  var T = ' + json.dumps(T, separators=(',', ':')) + ';' + s[b:])
def old():
    """trees.webp as the training ground and the lessons know it: four plants of 512 (6.61, 3.69, 8.79 and 2.1 m), two crowns from above, hedge, long grass."""
    import world_flora_leaves as FL
    im = Image.new('RGBA', (2048, 1024)); MAKE['slim'] = lambda: tall(5, 'light', 3.35, 9, .62, 1.35, 'brown', .74, .1, .62, .95, 15)
    for i, (k, s) in enumerate((('ficus', 6.61), ('slim', 3.69), ('grev2', 8.79), ('boug', 2.6))):
        T, H = MAKE[k](); T = T.out(); M = sheet_mat(); clear(); show(T, M); light(**SKY); im.paste(bleed(shot((0, 0, s / 2), (0, -1, 0), s, 512, 512, 'old', spp=70)), (i * 512, 0))
        if i < 2: im.paste(bleed(shot((0, 0, 0), (0, 0, 1), s, 512, 512, 'old', (-.42, -.36, .9), 50)), (i * 512, 512))
        print(k, flush=True)
    im.paste(bleed(FL.clump('hedge_old', 1024, 256)), (1024, 512)); im.paste(bleed(FL.clump('tuft_old', 1024, 256)), (1024, 768)); save('trees.webp', im, 44, alpha_quality=40)
if __name__ == '__main__':
    k = sys.argv[1] if len(sys.argv) > 1 else ''; {'trees': lambda: trees(sys.argv[2:]), 'sheet': sheet, 'old': old}.get(k, lambda: print(__doc__))()
