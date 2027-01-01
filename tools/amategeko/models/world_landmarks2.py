"""Amahoro Stadium, the arena and Parliament for world_landmarks.py, with the second picture sheet lm-atlas2.webp (world_landmarks_atlas2.py).
REAL: outline, place, ground, roads and neighbours, from the map files of the game. Heights, facades and everything else are an approximation:
stadium and arena after photographs that were looked at (never used as a picture), Parliament after a published description only (see the docs).
Nothing made here may stand on a road: Site knows how far every point is from the next road, footpath and house of the map."""
from world_landmarks_lib import *
from world_landmarks import start, shift, steps, plant, M, WHITE, OFF, STONE, STEEL, PAVE
from world_landmarks_atlas2 import TILES2, ROWS
from PIL import ImageDraw
CREAM, DIM = (.60, .54, .44), (.10, .10, .10)
def model(name, x, z, base): m = start(name, x, z, base); m.T, m.sheet, m.rows = TILES2, 'lm-atlas2.webp', ROWS; return m
def far_from(mask, sc, cap):                                                        # metres from each point to the marked ones, up to cap
    k = int(cap * sc); g = np.where(mask, 0, 1e6).astype('f4')
    for ax in (0, 1):
        a = g.copy()
        for i in range(1, k + 1): np.minimum(g, np.roll(a, i, ax) + i * i, out=g); np.minimum(g, np.roll(a, -i, ax) + i * i, out=g)
    return np.minimum(np.sqrt(g) / sc, cap)
class Site:
    def __init__(s, m, R, own=()):
        s.m, s.R, s.sc = m, R, 3; s.W = int(2 * R * s.sc); X, Z = m.c; T = set()
        for x in np.arange(X - R, X + R + 60, 60):
            for z in np.arange(Z - R, Z + R + 60, 60):
                if abs(x) < M.half[0] - 5 and abs(z) < M.half[1] - 5: T.add(M.at(x, z))
        T = [M.tile(n) for n in T]; road, hs = [Image.new('L', (s.W, s.W)) for _ in 'ab']; d, e = ImageDraw.Draw(road), ImageDraw.Draw(hs)
        for S, B in T:
            for kd, v, i in S:
                if kd not in (4, 5, 6): [d.polygon([s.px(v[k][0] - X, v[k][1] - Z) for k in t], fill=1) for t in i]
            for q in B:
                p = m.L(q['p']); c = np.mean(p, 0)
                if not any(math.dist(c, o) < 3 for o in own): e.polygon([s.px(*k) for k in p], fill=1)
        s.road, s.house = (s.reader(far_from(np.asarray(im) > 0, s.sc, 24)) for im in (road, hs))
    def px(s, x, z): return ((x + s.R) * s.sc, (z + s.R) * s.sc)
    def reader(s, g):
        def f(x, z): a, b = s.px(x, z); a = min(max(a - .5, 0), s.W - 1.01); b = min(max(b - .5, 0), s.W - 1.01); i, j = int(a), int(b); a -= i; b -= j; return float((g[j, i] * (1 - a) + g[j, i + 1] * a) * (1 - b) + (g[j + 1, i] * (1 - a) + g[j + 1, i + 1] * a) * b)
        return f
    def outside(s, p): im = Image.new('L', (s.W, s.W)); ImageDraw.Draw(im).polygon([s.px(*k) for k in p], fill=1); return s.reader(far_from(np.asarray(im) > 0, s.sc, 40))
    def free(s, x, z, gap=.6): return min(s.road(x, z) - gap, s.house(x, z) - .5)
    def reach(s, P, most, gap=1.0):                                                 # how far a terrace may stand out at each point
        o = []; n = len(P)
        for i in range(n):
            w = nrm(P[i - 1], P[(i + 1) % n]); t = 0
            while t < most and s.free(*shift(P[i], w, t + .25), gap) > 0: t += .25
            o.append(t)
        return [min(o[i - 1], o[i], o[(i + 1) % n]) for i in range(n)]
    def ground(s, f, bb, tile, col, g, gap=.6, y=.10, win=None, lod='nf'):               # paving laid over the ground where f(x, z) > 0 and no road or house is near; clean edges
        F = lambda x, z: min(f(x, z), s.free(x, z, gap)); x0, z0, x1, z1 = bb; a, b, c, d = win or (0, 0, 1, 1); m = s.m; k = 0
        todo = [(x0 + i * g, z0 + j * g, g) for i in range(math.ceil((x1 - x0) / g)) for j in range(math.ceil((z1 - z0) / g))]
        while todo:                                                                 # large squares inside, small ones along the edges: F is a distance, so no narrow road slips between two corners
            X, Z, e_ = todo.pop(); v0 = F(X + e_ / 2, Z + e_ / 2); hd = e_ * .7072
            if v0 <= -hd: continue
            if v0 < hd and e_ > 3.4: h = e_ / 2; todo += [(X, Z, h), (X + h, Z, h), (X, Z + h, h), (X + h, Z + h, h)]; continue
            q = [(X, Z + e_), (X + e_, Z + e_), (X + e_, Z), (X, Z)]; v = [F(*p) for p in q]; r = []; tx, tz = x0 + (X - x0 + 1e-6) // g * g, z0 + (Z - z0 + 1e-6) // g * g
            for e in range(4):
                p, w = q[e], q[(e + 1) % 4]; vp, vw = v[e], v[(e + 1) % 4]
                if vp > 0: r.append(p)
                if (vp > 0) != (vw > 0): t = vp / (vp - vw); r.append((p[0] + (w[0] - p[0]) * t, p[1] + (w[1] - p[1]) * t))
            for e in range(1, len(r) - 1, 2):
                h = [r[0], r[e], r[e + 1], r[min(e + 2, len(r) - 1)]]
                if abs(area(h)) > .03: m.quad(*[(p[0], m.D(*p) + y, p[1]) for p in h], tile, col, n=(0, 1, 0), fit=(1, 1), uv=[(a + (c - a) * (p[0] - tx) / g, b + (d - b) * (p[1] - tz) / g) for p in h], lod=lod); k += 1
        return k
def oval(P, n):                                                                     # n points round a smooth form of the outline
    P = turnwise(P); q = np.array(smooth(P, set()))
    for _ in range(14): q = (np.roll(q, 1, 0) + q * 2 + np.roll(q, -1, 0)) / 4
    q = [tuple(p) for p in q]; o = along(q, sum(math.dist(q[i], q[i - 1]) for i in range(len(q))) / n); return o[:n] if len(o) >= n else o
def band(m, A, ya, B, yb, tile, col, pick=None, **o):                               # a band between two rings of the same count
    n = len(A); o.setdefault('fit', (1, 1)); up = o.pop('up', None); Y = lambda y, i: y[i % n] if isinstance(y, list) else y
    for i in range(n):
        if pick and not pick(i): continue
        j = (i + 1) % n; w = nrm(A[i], A[j]); m.quad((A[i][0], Y(ya, i), A[i][1]), (A[j][0], Y(ya, j), A[j][1]), (B[j][0], Y(yb, j), B[j][1]), (B[i][0], Y(yb, i), B[i][1]), tile(i) if callable(tile) else tile, col(i) if callable(col) else col, out=up or (w[0], .05, w[1]), **o)
def lerp(A, B, t): return [(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t) for a, b in zip(A, B)]
def skin(m, A, y0, B, y1, k, col, fold=.3, lod='n', step=1):
    """woven panels between two rings, k rows: every second corner stands out a little, so that each panel is folded along a diagonal and the light changes from fold to fold"""
    n = len(A); w = [nrm(A[i - 1], A[(i + 1) % n]) for i in range(n)]; R = [[(*shift(p, w[i], fold if (i + r) % 2 else 0), y0 + (y1 - y0) * r / k) for i, p in enumerate(lerp(A, B, r / k))] for r in range(k + 1)]; V = lambda p: (p[0], p[2], p[1])
    for r in range(k):
        for i in range(n):
            j = (i + 1) % n; a, b, c, d = V(R[r][i]), V(R[r][j]), V(R[r + 1][j]), V(R[r + 1][i]); o = nrm(A[i], A[j]); o = (o[0], 0, o[1]); f = i % 2; U = [(f, 1), (1 - f, 1), (1 - f, 0), (f, 0)]; q = dict(out=o, fit=(1, 1), lod=lod, glow=7)
            if (i + r) % 2: m.tri(a, b, c, 'weave', col, uv=[U[0], U[1], U[2], U[2]], **q); m.tri(a, c, d, 'weave', col, uv=[U[0], U[2], U[3], U[3]], **q)
            else: m.tri(a, b, d, 'weave', col, uv=[U[0], U[1], U[3], U[3]], **q); m.tri(b, c, d, 'weave', col, uv=[U[1], U[2], U[3], U[3]], **q)
LETTER = dict(A=[(0, 0, .5, 1), (.5, 1, 1, 0), (.22, .36, .78, .36)], D=[(0, 0, 0, 1), (0, 1, .62, .93), (.62, .93, .95, .5), (.95, .5, .62, .07), (.62, .07, 0, 0)], E=[(0, 0, 0, 1), (0, 1, .9, 1), (0, .52, .75, .52), (0, 0, .9, 0)], H=[(0, 0, 0, 1), (.95, 0, .95, 1), (0, .5, .95, .5)], I=[(.1, 0, .1, 1)], M=[(0, 0, 0, 1), (0, 1, .55, .3), (.55, .3, 1.1, 1), (1.1, 1, 1.1, 0)],
    N=[(0, 0, 0, 1), (0, 1, .95, 0), (.95, 0, .95, 1)], O=[(.3, 0, 0, .3), (0, .3, 0, .7), (0, .7, .3, 1), (.3, 1, .7, 1), (.7, 1, 1, .7), (1, .7, 1, .3), (1, .3, .7, 0), (.7, 0, .3, 0)], R=[(0, 0, 0, 1), (0, 1, .7, 1), (.7, 1, .92, .76), (.92, .76, .7, .5), (.7, .5, 0, .5), (.45, .5, .95, 0)], S=[(.92, .84, .7, 1), (.7, 1, .22, 1), (.22, 1, 0, .78), (0, .78, .22, .54), (.22, .54, .7, .48), (.7, .48, .92, .24), (.92, .24, .7, 0), (.7, 0, .2, 0), (.2, 0, 0, .16)], T=[(0, 1, 1, 1), (.5, 1, .5, 0)], U=[(0, 1, 0, .25), (0, .25, .25, 0), (.25, 0, .7, 0), (.7, 0, .95, .25), (.95, .25, .95, 1)])
def word(m, text, at, y, h, col, w=.15, depth=.35, glow=3, lod='nf'):
    """letters of our own on a curved wall. at(s): point and outward direction s metres to the right of the middle, seen from outside"""
    W = {k: max(max(a, c) for a, _, c, _ in v) * .72 for k, v in LETTER.items()}; tot = sum(.45 if c == ' ' else W[c] + .30 for c in text) - .30; s = -tot / 2
    for c in text:
        if c == ' ': s += .45; continue
        (px, pz), n = at((s + W[c] / 2) * h); r = (n[1], -n[0]); P = lambda u, v, d: (px + r[0] * (u * .72 - W[c] / 2) * h + n[0] * d, y + v * h, pz + r[1] * (u * .72 - W[c] / 2) * h + n[1] * d)
        for a, b, c_, d in LETTER[c]: 
            L = math.hypot((c_ - a) * .72, d - b); du, dv = -(d - b) / L * w / 2 / .72, (c_ - a) * .72 / L * w / 2; ex, ey = (c_ - a) / L * w * .35, (d - b) / L * w * .35; a, b, c_, d = a - ex, b - ey, c_ + ex, d + ey; q = [(a - du, b - dv), (c_ - du, d - dv), (c_ + du, d + dv), (a + du, b + dv)]
            m.quad(*[P(*k, depth) for k in q], 'plain', col, out=(n[0], 0, n[1]), fit=(1, 1), glow=glow, lod=lod); [m.quad(P(*q[i], 0), P(*q[j], 0), P(*q[j], depth), P(*q[i], depth), 'plain', tuple(v * .8 for v in col), fit=(1, 1), glow=0, lod='n', n=None) for i, j in ((0, 1), (2, 3))]
        s += W[c] + .30
def lamp_(m, x, z, h=7.5, t=(1, 0), lod='n'): y = m.D(x, z); m.post(x, z, y - .2, y + h, .16, 'plain', STEEL, t=t, scale=9, lod=lod); m.beam((x - t[0] * .1, y + h, z - t[1] * .1), (x + t[0] * 1.5, y + h + .12, z + t[1] * 1.5), .30, .12, 'plain', (.75, .75, .72), '01', scale=9, lod=lod, glow=3)
def mast(m, x, z, y, h, to):                                                       # a floodlight: slim mast and two rows of lamps, turned to a point
    d = np.array((to[0] - x, to[1] - z)); d = d / np.linalg.norm(d); r = (-d[1], d[0]); m.post(x, z, y - .5, y + h, .55, 'plain', STEEL, scale=40, lod='nf', t=r); P = lambda a, b, c: (x + r[0] * a + d[0] * c, y + h + b, z + r[1] * a + d[1] * c)
    m.quad(P(-2.4, -1.2, .4), P(2.4, -1.2, .4), P(2.4, 1.5, 0), P(-2.4, 1.5, 0), 'metal', (.30, .31, .33), n=(-d[0], 0, -d[1]), fit=(1, 1), lod='nf'); m.quad(P(-2.4, -1.2, .7), P(2.4, -1.2, .7), P(2.4, 1.5, .35), P(-2.4, 1.5, .35), 'seats', (.78, .78, .74), n=(d[0], 0, d[1]), fit=(1, 1), lod='nf', glow=3)
def fence(m, L, h, y, post=4.0, rail_=(.42, .44, .45), foot=.0, pillar=.12, pcol=STEEL, lod='n'):      # posts, a thin net and a rail along an open line; y(x, z) the ground
    q = along(L, post, False, list(range(1, len(L) - 1)))
    for i, a in enumerate(q):
        b = q[i + 1] if i + 1 < len(q) else None; ya = y(*a); t = np.array(q[min(i + 1, len(q) - 1)]) - np.array(q[max(0, i - 1)]); t = t / np.linalg.norm(t); m.post(*a, ya - .3, ya + h + (.12 if pillar > .2 else .05), pillar, 'plain', pcol, t=tuple(t), scale=9, lod=lod)
        if b is None: break
        yb = y(*b); n = nrm(a, b)
        if foot: m.beam((a[0], ya + foot / 2 - .15, a[1]), (b[0], yb + foot / 2 - .15, b[1]), .26, foot + .3, 'plaster', OFF, 'd01', scale=2, lod=lod)
        m.quad((a[0], ya + foot, a[1]), (b[0], yb + foot, b[1]), (b[0], yb + h, b[1]), (a[0], ya + h, a[1]), 'mesh', (.16, .17, .18), out=(n[0], 0, n[1]), kind='glass', lod='n', fit=(1, 1)); m.beam((a[0], ya + h, a[1]), (b[0], yb + h, b[1]), .07, .07, 'plain', rail_, 'd01', scale=20, lod='n')
def bays(site, c, along_, rows, n, col=(.115, .115, .12), ok=None):                  # parking places: rows of white lines, four to a picture
    m = site.m; d = np.array(along_, 'f8'); d /= np.linalg.norm(d); r = np.array((-d[1], d[0])); k = 0
    for i in range(n):
        for off in rows:
            q = [tuple(np.array(c) + d * (i * 10 + a) + r * (off + b)) for a, b in ((0, 5), (10, 5), (10, 0), (0, 0))]
            if min(site.free(*p, .8) for p in q) <= 0 or ok and min(ok(*p) for p in q) <= 0: continue
            m.quad(*[(p[0], m.D(*p) + .17, p[1]) for p in q], 'asphalt', col, n=(0, 1, 0), fit=(1, 1), lod='nf', shade=False, uv=[(0, 1), (1, 1), (1, 0), (0, 0)]); k += 1
    return k
def convex(p):                                                                      # inside a convex outline: metres to the nearest side
    p = turnwise(p); N = [(a, nrm(a, b)) for a, b in zip(p, p[1:] + p[:1])]; return lambda x, z: min((a[0] - x) * n[0] + (a[1] - z) * n[1] for a, n in N)
def say(m, T): print('wall', [v for p in T for v in (round(p[0] + m.c[0], 1), round(p[1] + m.c[1], 1))])

STADIUM = [(50.2, -106.0), (21.8, -121.6), (-7.7, -125.1), (-30.5, -120.8), (-55.0, -107.9), (-71.1, -94.2), (-83.7, -73.5), (-91.2, -46.5), (-91.6, -12.1), (-89.0, 25.0), (-82.9, 54.8), (-70.3, 83.3), (-52.2, 104.8), (-29.4, 119.7), (-.2, 125.2), (28.1, 122.0), (58.8, 108.0), (76.2, 89.2), (90.3, 64.2), (95.5, 36.0), (89.8, -23.9), (83.6, -55.5), (71.0, -85.6)]
ARENA = [(67.6, 19.3), (69.0, 7.0), (64.5, -10.1), (54.0, -25.6), (40.2, -37.9), (26.1, -46.7), (7.7, -52.3), (-14.0, -55.6), (-35.6, -54.1), (-48.6, -48.5), (-59.5, -39.8), (-67.2, -26.6), (-68.7, -12.5), (-66.5, 2.1), (-59.1, 15.9), (-50.1, 27.4), (-37.2, 38.8), (-20.4, 47.4), (-.1, 54.3), (20.8, 55.8), (35.3, 53.5), (51.1, 45.5), (60.8, 35.1)]
def stadium():
    m = model('stadium', 1605, 26, 160.0); m.far = 1.6; m.thin = .5; m.home = .85; SKIN, ROOF, RIB = (.345, .275, .165), (.70, .605, .47), (.46, .365, .24)
    hall2 = m.L(M.house(1605 - 104, 26 + 176)['p']); st = Site(m, 330, [(-5, -2), (-39, 11), tuple(np.mean(hall2, 0)), (178, -8), (228, 14)])
    P = oval(STADIUM, 88); n = len(P); assert n % 4 == 0, n; w = [nrm(P[i - 1], P[(i + 1) % n]) for i in range(n)]; I = lambda d: inset(P, d) if d < 20 else [tuple(np.array(p) * (1 - d / np.linalg.norm(p))) for p in P]; half = lambda L: L[::2]
    rc = st.reach(P, 5.0); T = [shift(P[i], w[i], rc[i]) for i in range(n)]; G = max(m.D(*p) for L in (T, P, I(4), I(8)) for p in L) + .12; E, TP = G + 6.0, G + 30.0; lo = [m.H(*p) - .6 for p in T]; print('terrace out', min(rc), max(rc), 'floor', round(G, 2), 'drop', round(G - min(lo), 1)); say(m, half(T))
    # base: terrace with a wall, a rail, pillars before a dark hall, eight entrances with a pale roof
    band(m, T, lo, T, G, 'stone', (.52, .45, .34), lod='nf'); band(m, T, G, I(8), G, 'paving', CREAM, up=(0, 1, 0), lod='nf'); gate = [i for i in range(n) if i % 11 in (4, 5, 6)]
    band(m, I(8), G, I(8), E, lambda i: 'door', (1, 1, 1), pick=lambda i: i in gate, kind='lit', lod='nf', fit=(1, 1), glow=1); band(m, I(8), G, I(8), E, 'plaster', (.20, .175, .14), pick=lambda i: i not in gate, lod='nf'); band(m, I(1.1), E, I(8), E, 'soffit', (.46, .41, .33), up=(0, -1, 0), lod='n', glow=1)
    Q = I(2.6)
    for i in range(n):
        j = (i + 1) % n; m.post(*Q[i], G, E + .2, 1.05, 'plaster', (.62, .56, .45), t=(-w[i][1], w[i][0]), scale=2, lod='nf' if i % 2 == 0 else 'n'); a, b = shift(T[i], w[i], -.15), shift(T[j], w[j], -.15)
        if G - lo[i] > 1.3: m.quad((a[0], G + .05, a[1]), (b[0], G + .05, b[1]), (b[0], G + 1.05, b[1]), (a[0], G + 1.05, a[1]), 'plain', (.30, .40, .42), out=(*w[i], 0), kind='glass', fit=(1, 1), lod='n'); m.beam((a[0], G + 1.08, a[1]), (b[0], G + 1.08, b[1]), .07, .07, 'plain', STEEL, 'd01', scale=20, lod='n')
        if i % 11 == 2 and G - lo[i] > 2.2 and rc[i] > 1.4:                              # a flight of steps along the wall
            for k in range(9): u0, u1 = k / 9, (k + 1) / 9; y = G - (G - lo[i] - .6) * (k + 1) / 9; a0, a1 = [(T[i][0] + (T[j][0] - T[i][0]) * u, T[i][1] + (T[j][1] - T[i][1]) * u) for u in (u0, u1)]; o0, o1 = shift(a0, w[i], .55), shift(a1, w[i], .55); m.wall(o0, o1, y - 1.2, y, 'plaster', (.62, .56, .46), w[i], lod='n'); m.quad((a0[0], y, a0[1]), (a1[0], y, a1[1]), (o1[0], y, o1[1]), (o0[0], y, o0[1]), 'plain', PAVE, out=(0, 1, 0), fit=(1, 1), lod='n')
    for g in range(5, n, 11):
        i0, i1 = g - 1, g + 2; a, b = I(1.0)[i0], I(1.0)[i1 % n]; v = nrm(a, b); k = 1.0 + max(.6, min(rc[i0], rc[g], rc[(g + 1) % n], rc[i1 % n], 3.6)); c, d = shift(a, v, k), shift(b, v, k); y = G + 4.5
        for s_, yy in ((1, y + .5), (-1, y)): m.quad((c[0], yy, c[1]), (d[0], yy, d[1]), (b[0], yy, b[1]), (a[0], yy, a[1]), 'membrane' if s_ > 0 else 'soffit', (.80, .77, .70), out=(0, s_, 0), fit=(3, 1), lod='nf', glow=1 if s_ < 0 else 0)
        m.wall(c, d, y, y + .5, 'plain', (.82, .79, .72), v, scale=8, lod='nf'); m.wall(a, c, y, y + .5, 'plain', (.7, .67, .6), (-v[1], v[0]), scale=9, lod='n'); m.wall(b, d, y, y + .5, 'plain', (.7, .67, .6), (v[1], -v[0]), scale=9, lod='n')
    # the woven shell leans outwards a little; ribs between the panels, an edge below
    A, B = I(1.5), I(-.6); skin(m, A, E, B, TP, 5, SKIN, .13); band(m, half(A), E, half(B), TP, 'weave', SKIN, lod='f', fit=(2, 4), glow=7); band(m, I(1.1), E - .45, I(1.1), E + .25, 'plain', RIB, lod='n')
    for i in range(n): p, q = shift(A[i], w[i], .28), shift(B[i], w[i], .28); m.beam((p[0], E, p[1]), (q[0], TP + .1, q[1]), .24, .55, 'plain', RIB, '01', scale=40, lod='n')
    # a dark gap, then the roof of folded cloth: a rounded lip, a slope up to the opening
    band(m, I(1.4), TP - .6, I(1.4), TP + 1.2, 'plain', (.035, .033, .03), lod='nf'); band(m, B, TP, I(1.4), TP, 'plain', (.30, .25, .17), up=(0, 1, 0), lod='n'); band(m, I(-1.9), TP + .8, I(1.4), TP + 1.1, 'plain', (.16, .14, .11), up=(0, -1, 0), lod='nf', glow=1)
    S_ = [(-1.9, TP + .8, 0), (-2.5, TP + 2.3, .35), (-1.2, TP + 4.0, .80), (7, TP + 6.4, 1.1), (24, TP + 8.2, 1.15), (43, TP + 7.0, .7)]; R_ = [I(d) for d, _, _ in S_]; mid = lambda a, b: ((a[0] + b[0]) / 2, (a[1] + b[1]) / 2); V = lambda p, y: (p[0], y, p[1])
    for i in range(n):
        j = (i + 1) % n
        for k in range(3):                                                          # the folds one can see from the road; the slope behind them lies flat
            (_, h0, c0), (_, h1, c1) = S_[k], S_[k + 1]; a, b, c, d = R_[k][i], R_[k][j], R_[k + 1][j], R_[k + 1][i]; e, f = mid(a, b), mid(c, d); up = (w[i][0] * .6, 1, w[i][1] * .6) if k < 2 else (0, 1, 0); q = dict(out=up, fit=(1, 1), lod='n')
            m.quad(V(a, h0), V(e, h0 + c0), V(f, h1 + c1), V(d, h1), 'membrane', ROOF, uv=[(0, 1), (.5, 1), (.5, 0), (0, 0)], **q); m.quad(V(e, h0 + c0), V(b, h0), V(c, h1), V(f, h1 + c1), 'membrane', ROOF, uv=[(.5, 1), (1, 1), (1, 0), (.5, 0)], **q)
    F_ = [half(r) for r in R_]; [band(m, F_[a], S_[a][1] + S_[a][2] * .5, F_[b], S_[b][1] + S_[b][2] * .5, 'membrane', tuple(v * .96 for v in ROOF), up=(0, 1, 0), lod='f' if a < 3 else 'nf', fit=(1, 1)) for a, b in ((0, 2), (2, 3), (3, 4), (4, 5))]
    O = F_[-1]; band(m, O, S_[-1][1] - 2.2, O, S_[-1][1] + .5, 'metal', (.44, .39, .30), lod='nf')
    # inside: blue seats, the track, the field. Seen only from above
    band(m, half(I(14)), TP - 1, [tuple(np.array(p) * .97) for p in half(I(50))], 3.4, 'seats', (.075, .10, .17), up=(0, 1, 0), lod='nf', fit=(1, 3)); m.quad((-47, 2.5, 90), (47, 2.5, 90), (47, 2.5, -90), (-47, 2.5, -90), 'track', (.34, .12, .08), n=(0, 1, 0), fit=(1, 1), uv=[(.05, .9), (.1, .9), (.1, .1), (.05, .1)], lod='nf'); m.quad((-34, 2.8, 53), (34, 2.8, 53), (34, 2.8, -53), (-34, 2.8, -53), 'turf', (.12, .20, .055), n=(0, 1, 0), fit=(1, 3), lod='nf')
    # the name, on the side of the main road
    s0 = min(range(n), key=lambda i: math.hypot(w[i][0] + .93, w[i][1] - .36)); yl, hl = E + 13.0, 4.2; C = lerp(A, B, (yl - E) / (TP - E)); L_ = [0]; idx = [(s0 - 12 + k) % n for k in range(26)]; [L_.append(L_[-1] + math.dist(C[a], C[b])) for a, b in zip(idx, idx[1:])]
    def at(s):                                                                      # to the right as seen from outside = the way round of the outline, or against it
        s = L_[12] - s * SG; k = max(i for i in range(25) if L_[i] <= s); t = (s - L_[k]) / (L_[k + 1] - L_[k]); a, b = C[idx[k]], C[idx[k + 1]]; v = nrm(a, b); return shift((a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t), v, .75), v
    a, b = C[idx[12]], C[idx[13]]; v = nrm(a, b); SG = 1 if (b[0] - a[0]) * v[1] - (b[1] - a[1]) * v[0] < 0 else -1; word(m, 'AMAHORO STADIUM', at, yl, hl, (.90, .90, .88))
    # paved ground round it, on both sides of the ring road; car parks towards the main road
    out = st.outside(P); X = lambda x, z: x > 118 and z > -112; l1, l2 = [(-113, -92), (-113, -8), (-215, 4), (-150, -86)], [(-108, 30), (-114, 114), (-205, 114), (-224, 48)]; F1, F2 = convex(l1), convex(l2); lots = lambda x, z: max(F1(x, z), F2(x, z))
    r2 = [max(a, b) for a, b in zip(rc, st.reach(P, 8.0, .45))]; T2 = [shift(P[i], w[i], r2[i]) for i in range(n)]; band(m, T2, [m.D(*p) + .10 for p in T2], T, [m.D(*p) + .12 for p in T], 'paving', CREAM, up=(0, 1, 0), lod='nf'); print('plaza', st.ground(lambda x, z: min(out(x, z) - 8.5, 19 - out(x, z), -lots(x, z), 116 - x), (-128, -156, 116, 156), 'paving', CREAM, 6.4, .7))
    print('lots', st.ground(lots, (-228, -95, -104, 121), 'asphalt', (.105, .105, .11), 12, .8, y=.09, win=(.04, .2, .21, .8)))
    for c, d, r, k in (((-206, -8), (1, -.10), (-6, -11, -27, -32, -48, -53), 11), ((-216, 58), (1, -.10), (4, 20, 25, 41, 46), 11)): bays(st, c, d, r, k, ok=lots)
    for k in range(16):
        a = k * n // 16; q = next((shift(P[a], w[a], t) for t in (13, 14, 15, 16, 18) if st.free(*shift(P[a], w[a], t), 1.2) > 0), None)
        if q: lamp_(m, *q, 8, (-w[a][0], -w[a][1]))
    # the training ground on a tilted floor that follows the hill, with track, field, floodlights, a small stand and a fence; two ball courts north of it
    c = turnwise([(136, -65), (233, -65), (233, 106), (136, 106)]); xs = [(x, z) for x in range(134, 236, 5) for z in range(-67, 109, 5)]; K = np.array([(x, z, 1) for x, z in xs], 'f8'); D = np.array([m.D(*p) for p in xs]); e = np.linalg.lstsq(K, D, rcond=None)[0]; e[2] += (D - K @ e).max() + .10; Y = lambda x, z: float(e @ (x, z, 1)); mx, mz = 184.5, 20.5; print('training ground over the hill by', round(-(D - K @ e).min(), 2))
    for i in range(4):
        for j in range(7): x0, z0 = 136 + i * 24.25, -65 + j * 24.43; q = [(x0, z0 + 24.43), (x0 + 24.25, z0 + 24.43), (x0 + 24.25, z0), (x0, z0)]; m.quad(*[V(p, Y(*p)) for p in q], 'grass', (.215, .20, .10), n=(0, 1, 0), fit=(1, 1), lod='nf')
    for i in range(4): a, b = c[i], c[(i + 1) % 4]; m.quad((a[0], min(m.H(*a), Y(*a)) - .8, a[1]), (b[0], min(m.H(*b), Y(*b)) - .8, b[1]), V(b, Y(*b)), V(a, Y(*a)), 'grass', (.18, .19, .08), out=(*nrm(a, b), 0), fit=(6, 1), lod='nf')
    lane = lambda r: [(mx + (r * math.cos(t)), mz + (42.2 if math.sin(t) >= 0 else -42.2) + r * math.sin(t)) for t in [(k + .5) / 32 * 2 * math.pi for k in range(32)]]; a, b = lane(46.3), lane(36.5)
    for i in range(32): j = (i + 1) % 32; q = [a[i], a[j], b[j], b[i]]; r_ = max(1, round(math.dist(a[i], a[j]) / 20)); m.quad(*[V(p, Y(*p) + .10) for p in q], 'track', (.40, .135, .085), n=(0, 1, 0), fit=(1, 1), uv=[(0, 0), (0, 1), (1, 1), (1, 0)], lod='nf')
    m.quad(*[V(p, Y(*p) + .10) for p in ((mx - 32, mz + 50), (mx + 32, mz + 50), (mx + 32, mz - 50), (mx - 32, mz - 50))], 'turf', (.11, .22, .05), n=(0, 1, 0), fit=(1, 5), lod='nf', uv=[(1, 0), (1, 1), (0, 1), (0, 0)])
    ln = lambda x0, z0, x1, z1: m.quad(*[V(p, Y(*p) + .17) for p in ((x0, z1), (x1, z1), (x1, z0), (x0, z0))], 'plain', (.85, .85, .82), n=(0, 1, 0), fit=(1, 1), lod='nf'); [ln(mx - 31, mz + s * 49 - .1, mx + 31, mz + s * 49 + .1) for s in (-1, 1)]; [ln(mx + s * 31 - .1, mz - 49, mx + s * 31 + .1, mz + 49) for s in (-1, 1)]; ln(mx - 31, mz - .1, mx + 31, mz + .1)
    for s in (-1, 1): z = mz + s * 49; [m.post(mx + k * 3.66, z, Y(mx, z), Y(mx, z) + 2.44, .16, 'plain', (.9, .9, .9), scale=9, lod='n') for k in (-1, 1)]; m.beam((mx - 3.7, Y(mx, z) + 2.44, z), (mx + 3.7, Y(mx, z) + 2.44, z), .16, .16, 'plain', (.9, .9, .9), scale=9, lod='n')
    for x, z in ((139, -52), (139, 93), (230, -52), (230, 93)): mast(m, x, z, Y(x, z), 25, (mx, mz))
    q = [(136.4, -64.6), (232.6, -64.6), (232.6, 105.6), (136.4, 105.6), (136.4, -64.6)]; fence(m, q, 3.2, Y, 8.0)
    for r in range(5): x = 137 - r * 1.0; z0, z1 = -8, 44; y = Y(137, 20) + .5 + r * .55; m.box((x - 1, y - .55, z0), (x, y, z1), 'plain', (.13, .19, .36), 'dnsw', lod='nf', scale=60, fit=(1, 1))
    y = Y(137, 20); m.wall((131.8, z0), (131.8, z1), y - 1.5, y + 5.6, 'plaster', (.60, .55, .46), (-1, 0), lod='nf'); [m.post(136.6, z, y, y + 5.9, .22, 'plain', STEEL, scale=9, lod='n') for z in range(-7, 45, 10)]; m.box((131.2, y + 5.6, z0 - 1), (138.4, y + 5.85, z1 + 1), 'membrane', (.72, .66, .55), lod='nf', fit=(1, 6))
    for i in range(2):
        x = 150 + i * 33; q = [(x, -70), (x + 30, -70), (x + 30, -88), (x, -88)]
        if min(st.free(*p) for p in q) > 0: z_ = max(m.D(*p) for p in q) + .12; m.quad(*[V(p, z_) for p in q], 'court', (.26, .26, .30), n=(0, 1, 0), fit=(1, 1), lod='nf'); [m.wall(q[a], q[(a + 1) % 4], z_ - 2, z_, 'plaster', (.5, .47, .4), (0, 1) if a == 0 else (1, 0) if a == 1 else (0, -1) if a == 2 else (-1, 0), lod='nf') for a in range(4)]; fence(m, [q[0], q[1], q[2], q[3], q[0]], 2.8, lambda a, b: z_, 9)
    # the smaller hall on the south west side, in the same dress
    H2 = turnwise(hall2); H2 = along(H2, 7.2, True, list(range(1, len(H2)))); g2 = max(m.H(*p) for p in H2) + .1; l2_ = [m.H(*p) - .5 for p in H2]; H2 = H2 if len(H2) % 2 == 0 else H2[:-1]; N2 = len(H2); l2_ = l2_[:N2]; o2 = inset(H2, 1.6); band(m, o2, l2_, o2, g2 + 3.4, 'door', (1, 1, 1), pick=lambda i: i % 3 == 1, kind='lit', lod='nf', glow=1); band(m, o2, l2_, o2, g2 + 3.4, 'plaster', (.30, .26, .20), pick=lambda i: i % 3 != 1, lod='nf'); band(m, H2, g2 + 3.4, o2, g2 + 3.4, 'plain', (.35, .31, .25), up=(0, -1, 0), lod='n')
    skin(m, H2, g2 + 3.4, H2, g2 + 13.4, 2, SKIN, .3); band(m, H2, g2 + 3.4, H2, g2 + 13.4, 'weave', SKIN, lod='f', fit=(1, 2), glow=7); [m.post(*p, l2_[i], g2 + 3.5, .6, 'plaster', (.62, .56, .45), scale=2, lod='n') for i, p in enumerate(H2)]; m.flat(inset(H2, .4), g2 + 13.1, 'membrane', ROOF, lod='nf', g=16); band(m, inset(H2, -.3), g2 + 13.2, inset(H2, -.3), g2 + 13.9, 'plain', ROOF, lod='nf'); band(m, inset(H2, -.3), g2 + 13.9, inset(H2, .5), g2 + 13.9, 'plain', ROOF, up=(0, 1, 0), lod='n')
    return m

def arena():
    m = model('arena', 1738, -179, 160.0); m.far = 1.2; m.thin = .5; m.home = .9; BR, PALE, GOLD, WARM = (.225, .155, .108), (.66, .60, .49), (.60, .475, .285), (1, .98, .92)
    st = Site(m, 170, [(-1, 0)]); P = oval(ARENA, 72); n = len(P); assert n % 4 == 0, n; w = [nrm(P[i - 1], P[(i + 1) % n]) for i in range(n)]; I = lambda d: inset(P, d); half = lambda L: L[::2]
    dr = (-.93, .37); fr = max(range(n), key=lambda i: w[i][0] * dr[0] + w[i][1] * dr[1]); near = lambda i: min((i - fr) % n, (fr - i) % n); door = lambda i: near(i) <= 4 and (i - fr) % n != 4
    rc = st.reach(P, 5.0, 3.0); T = [shift(P[i], w[i], rc[i]) for i in range(n)]; G = max(m.D(*p) for L in (T, P, I(4), I(8), I(11)) for p in L) + .10; D = G + 5.6; lo = [m.H(*p) - .6 for p in T]; print('terrace out', min(rc), max(rc), 'floor', round(G, 2), 'drop', round(G - min(lo), 1)); say(m, half(T))
    band(m, T, lo, T, G, 'stone', (.56, .49, .38), lod='nf'); band(m, T, G, I(7), G, 'paving', CREAM, up=(0, 1, 0), lod='nf')
    for i in range(n):
        if near(i) <= 6: a, b = T[i], T[(i + 1) % n]; steps(m, a, b, nrm(a, b), G, .36, (.40, .37, .315)) if G - min(m.H(*a), m.H(*b)) < 1.5 else None
    # ground floor: golden walls and glass in the shade of the wide terrace, round pillars
    J = I(7); glass = lambda i: door(i) or near(i) > 7 and i % 5 in (0, 1, 2); band(m, J, G, J, D - .9, 'door', WARM, pick=glass, kind='lit', lod='nf', glow=1); band(m, J, G, J, D - .9, 'plaster', GOLD, pick=lambda i: not glass(i), lod='nf', glow=0)
    for i in range(n):
        if not glass(i) and near(i) in (5, 6, 7): a, b = [shift((J[i][0] + (J[(i + 1) % n][0] - J[i][0]) * t, J[i][1] + (J[(i + 1) % n][1] - J[i][1]) * t), w[i], .05) for t in (.35, .65)]; m.wall(a, b, G + 1.2, G + 3, 'window2', (1, 1, 1), w[i], kind='lit', fit=(1, 1), lod='n', glow=1)
        if i % 2 == 0: m.post(*I(1.3)[i], G, D - .85, 1.0, 'plaster', PALE, n=8, scale=1.5, lod='n'); m.post(*I(1.3)[i], G, D - .85, .9, 'plaster', PALE, n=4, lod='f', scale=4)
    band(m, P, D - .95, J, D - .9, 'soffit', (.62, .56, .44), up=(0, -1, 0), lod='nf', glow=1); band(m, P, D - 1.0, P, D + .30, 'plaster', PALE, lod='nf'); band(m, P, D + .30, I(.5), D + .30, 'plain', PALE, up=(0, 1, 0), lod='n'); band(m, I(.5), D + .1, I(11.5), D + .1, 'paving', CREAM, up=(0, 1, 0), lod='nf')
    q = I(.35); band(m, q, D + .3, q, D + 1.35, 'plain', (.30, .42, .45), kind='glass', lod='n')
    for i in range(n): a, b = q[i], q[(i + 1) % n]; m.beam((a[0], D + 1.38, a[1]), (b[0], D + 1.38, b[1]), .07, .07, 'plain', STEEL, 'd01', scale=20, lod='n')
    # the hall: tall glass, and hung before its upper half the crown of bronze slats, leaning outwards
    g0, g1 = I(10.6), I(10.6); Y1, Y2, Y3 = D + 7.0, D + 8.0, D + 16.4; band(m, g0, D + .1, g1, Y2, 'hall', (1, 1, 1), kind='lit', lod='nf', glow=1)
    A, B = I(7.8), I(5.8); K = lerp(A, B, .5); K = [shift(p, w[i], .35) for i, p in enumerate(K)]; Yk = (Y1 + Y3) / 2; pic = lambda i: 'rings' if (i // 2) % 4 in (1,) or (i // 2) % 9 == 4 else 'zigzag'; band(m, A, Y1, g0, Y2 - .4, 'soffit', (.40, .34, .26), up=(0, -1, 0), lod='nf', glow=1)
    for (a, ya, va), (b, yb, vb) in (((A, Y1, 1), (K, Yk, .5)), ((K, Yk, .5), (B, Y3, 0))):
        for i in range(n): j = (i + 1) % n; h = i % 2 / 2; m.quad((a[i][0], ya, a[i][1]), (a[j][0], ya, a[j][1]), (b[j][0], yb, b[j][1]), (b[i][0], yb, b[i][1]), pic(i), BR, out=(*w[i], 0), fit=(1, 1), uv=[(h, va), (h + .5, va), (h + .5, vb), (h, vb)], lod='nf', glow=7)
    for i in range(n):
        a, k, b = shift(A[i], w[i], .2), shift(K[i], w[i], .2), shift(B[i], w[i], .2); z = tuple(v * .8 for v in BR); m.beam((a[0], Y1 - .3, a[1]), (k[0], Yk, k[1]), .16, .5, 'plain', z, '01', scale=20, lod='n'); m.beam((k[0], Yk, k[1]), (b[0], Y3 + .2, b[1]), .16, .5, 'plain', z, '01', scale=20, lod='n')
        if i % 2 == 0: m.post(*shift(g0[i], w[i], .15), D + .1, Y2 - .3, .5, 'plain', (.13, .20, .29), t=(-w[i][1], w[i][0]), scale=9, lod='n')
    for r, y, h, d in ((A, Y1, .5, .3), (K, Yk, .22, .15), (B, Y3, .7, .35)): q = [shift(p, w[i], d) for i, p in enumerate(r)]; band(m, q, y - h / 2, q, y + h / 2, 'plain', (.12, .09, .07), lod='nf'); band(m, q, y + h / 2, [shift(p, w[i], -.4) for i, p in enumerate(r)], y + h / 2, 'plain', (.24, .18, .14), up=(0, 1, 0), lod='n')
    c = [tuple(np.array(p) * .55) for p in P]; band(m, B, Y3 + .3, c, Y3 + 2.0, 'membrane', (.70, .62, .49), up=(0, 1, 0), lod='nf', fit=(1, 3)); m.flat(turnwise(c), Y3 + 2.0, 'membrane', (.70, .62, .49), lod='nf', g=18)
    # the word, on the edge of the terrace over the entrance
    def at(s): a, b = P[fr], P[(fr + 1) % n]; v = nrm(a, b); r = (v[1], -v[0]); return shift((a[0] + (b[0] - a[0]) * .5 + r[0] * s, a[1] + (b[1] - a[1]) * .5 + r[1] * s), v, .25 - abs(s) * abs(s) * .006), v
    word(m, 'ARENA', at, D + .35, 3.0, (.93, .93, .92), w=.19, depth=.45)
    # the square round it: pale slabs, beds with hedges, lamps
    out = st.outside(P); print('square', st.ground(lambda x, z: min(out(x, z) - .8, 20 - out(x, z)), (-100, -90, 100, 90), 'paving', (.62, .57, .48), 6.4, .7)); e = P[fr]; v = w[fr]; r = (v[1], -v[0]); beds = 0
    for k in range(-40, 41):
        i = (fr + k) % n
        if k % 4: continue
        for off in (9.5, 12.5):
            q = shift(P[i], w[i], off); t = (-w[i][1], w[i][0]); L, B_ = 2.6 if k else 5.0, .9; c_ = turnwise([(q[0] + t[0] * a * L + w[i][0] * b * B_, q[1] + t[1] * a * L + w[i][1] * b * B_) for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1))])
            if min(st.free(*p, 1.5) for p in c_) <= 0: continue
            y = max(m.D(*p) for p in c_); beds += 1; lo_ = min(m.H(*p) for p in c_) - .2; [m.wall(c_[a], c_[(a + 1) % 4], lo_, y + .5, 'plaster', PALE, nrm(c_[a], c_[(a + 1) % 4]), lod='nf', scale=3) for a in range(4)]; h_ = inset(c_, .22); [m.wall(h_[a], h_[(a + 1) % 4], y + .4, y + 1.05, 'hedge', (.14, .20, .055), nrm(h_[a], h_[(a + 1) % 4]), lod='nf') for a in range(4)]; m.flat(h_, y + 1.05, 'hedge', (.20, .27, .07), lod='nf', g=5); break
        if k % 8 == 4: 
            q = shift(P[i], w[i], 8)
            if st.free(*q, 1.2) > 0: lamp_(m, *q, 6.5, w[i])
    print('beds', beds); return m

def zigzag(m, L, col):                                                             # the white fence of the Parliament: bars under a rail that goes up and down between stout posts
    q = along(L, 4.0, False)
    for i, a in enumerate(q):
        ya = m.D(*a); t = np.array(q[min(i + 1, len(q) - 1)]) - np.array(q[max(0, i - 1)]); t = t / np.linalg.norm(t); m.post(*a, ya - .4, ya + 1.75, .30, 'plaster', col, t=tuple(t), scale=9, lod='nf')
        if i + 1 == len(q): break
        b = q[i + 1]; yb = m.D(*b); n = nrm(a, b); P = lambda u: (a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u); H = lambda u: ya + (yb - ya) * u; top = lambda u: H(u) + 1.5 + .75 * (1 - abs(2 * u - 1))
        m.beam((a[0], ya + .1, a[1]), (b[0], yb + .1, b[1]), .26, .6, 'plaster', OFF, 'd01', scale=2, lod='nf'); c = P(.5)
        for x, z, h0, h1 in ((a, c, top(0), top(.5)), (c, b, top(.5), top(1))): m.quad((x[0], h0 - .09, x[1]), (z[0], h1 - .09, z[1]), (z[0], h1 + .09, z[1]), (x[0], h0 + .09, x[1]), 'plain', col, out=(n[0], 0, n[1]), scale=20, lod='nf')
        for k in range(1, 8): u = k / 8; c0, c1 = P(u - .008), P(u + .008); m.wall(c0, c1, H(u) + .35, top(u), 'plain', col, n, lod='n', scale=20)

def parliament():
    """After photographs from the south, the south-west, the drive and the air (sources in docs/amategeko-kigali.md): a long white block of six floors in two parts, grey concrete round it with a peaked edge over every bay, white
    balconies that change from side to side, a narrow brown strip on its end walls, a raised storey over the joint; in front of it three stepped halls with green metal roofs, white panels with peaked tops and brown patterned ones at the doors;
    a low wing with peaked eaves, a drive with black and white kerbs and a white fence with a zigzag top. White as since 2019; the marks of the war and the memorial on the roof are real, but are not shown.
    The outline is the one of the map; how it is divided, heights and bays are estimated from the photographs."""
    q = M.house(-137, -270); m = start('parliament', -137, -270, 144.0); p = m.L(q['p']); m.thin = .3; m.rough = .12; m.home = .45; st = Site(m, 170, [tuple(np.mean(p, 0)), (3, 32), (-5, 46), (-25, 49), (74, 11), (47, -25)]); G = q['z2'] - m.base + .35
    W, W2, GR, GR2, GN, GN2, BR, BZ, GL = (.82, .82, .80), (.66, .66, .64), (.33, .345, .335), (.25, .26, .255), (.17, .36, .285), (.25, .46, .38), (.20, .058, .018), (.045, .036, .026), (1, 1, 1); r = np.random.default_rng(4)
    ux = np.array(p[1]) - np.array(p[0]); ux /= np.linalg.norm(ux); vx = np.array((-ux[1], ux[0])); P2 = lambda a: tuple(ux * a[0] + vx * a[1]); UV = lambda a: (float(np.dot(ux, a)), float(np.dot(vx, a))); SD = dict(s=vx, n=-vx, e=ux, w=-ux)
    def edge(R, sd): u0, u1, v0, v1 = R; return [P2(k) for k in dict(s=((u0, v1), (u1, v1)), n=((u1, v0), (u0, v0)), e=((u1, v1), (u1, v0)), w=((u0, v0), (u0, v1)))[sd]], tuple(SD[sd])
    def at(a, b, n, t, o=0): return (a[0] + (b[0] - a[0]) * t + n[0] * o, a[1] + (b[1] - a[1]) * t + n[1] * o)
    def gable(a, b, n, y0, y1, d, tile, col, o=.06, kind='baked', lod='nf', scale=1, **k):      # a panel with a peaked top
        A, B, C = at(a, b, n, 0, o), at(a, b, n, 1, o), at(a, b, n, .5, o)
        for x, z, h0, h1 in ((A, C, y1 - d, y1), (C, B, y1, y1 - d)): m.quad((x[0], y0, x[1]), (z[0], y0, z[1]), (z[0], h1, z[1]), (x[0], h0, x[1]), tile, col, out=(n[0], 0, n[1]), kind=kind, fit=(1, 1) if kind == 'lit' else None, lod=lod, scale=scale, **k)
    def eave(a, b, n, y, h, d, o, col=GR):                                          # a grey edge, its lower side cut to a peak over the bay
        m.wall(at(a, b, n, 0, o), at(a, b, n, 1, o), y, y + h, 'plaster', col, n, lod='nf', fit=(1, 1))
        for t0, t1 in ((0, .5), (1, .5)): A, C = at(a, b, n, t0, o), at(a, b, n, t1, o); m.tri((A[0], y - d, A[1]), (C[0], y, C[1]), (A[0], y, A[1]), 'plaster', col, out=(n[0], 0, n[1]), lod='nf', fit=(1, 1))
    low = lambda a, b: min(m.H(*a), m.H(*b)) - .8
    def foot(R, sides, y=None):
        for sd in sides: (a, b), n = edge(R, sd); m.wall(at(a, b, n, 0, .05), at(a, b, n, 1, .05), low(a, b), y or G, 'stone', (.40, .37, .33), n, lod='nf')
    def roof(R, y, tile='gravel', col=(.42, .41, .39), g=12): m.flat(turnwise([P2(k) for k in ((R[0], R[2]), (R[1], R[2]), (R[1], R[3]), (R[0], R[3]))]), y, tile, col, lod='nf', g=g)
    def block_(R, y0, nf, FL, sides, glazed=0):                                     # the long block: bays with balconies, closed end walls
        T = y0 + nf * FL
        for sd in sides:
            (a, b), n = edge(R, sd); l = math.dist(a, b); t = ((b[0] - a[0]) / l, (b[1] - a[1]) / l)
            if sd in 'ew':                                                         # an end wall: white sheets, a brown strip, two peaks under the grey edge
                m.wall(a, b, y0, T + .9, 'plaster', GR, n, lod='nf')
                for t0, t1 in ((.02, .42), (.58, .98)): gable(at(a, b, n, t0), at(a, b, n, t1), n, y0, T - .5, 1.0, 'clad', W)
                m.wall(at(a, b, n, .43, .05), at(a, b, n, .57, .05), y0, T - .3, 'mosaic', BR, n, lod='nf', scale=3); continue
            k = max(2, round(l / 3.9)); bk = -1.7
            for i in range(k):
                A, B_ = at(a, b, n, i / k), at(a, b, n, (i + 1) / k); gz = i < glazed
                for f in range(nf):
                    y = y0 + f * FL; X = lambda u, o, A=A, B_=B_: at(A, B_, n, u, o)
                    m.wall(X(0, bk), X(1, bk), y, y + FL, 'plain', W2, n, lod='nf', fit=(1, 1))
                    if sd == 'n':                                                   # the back, seen by few: wall, windows, one rail
                        m.wall(X(.1, bk + .05), X(.8, bk + .05), y + .5, y + 2.5, 'plain', BZ, n, kind='lit', lod='nf', fit=(1, 1)); m.wall(X(0, .1), X(1, .1), y - .25, y + 1.0, 'plaster', W, n, lod='nf', fit=(1, 1)); continue
                    if gz: m.wall(X(0, -.35), X(1, -.35), y + .9, y + FL - .1, 'office', (.95, .70, .42), n, kind='lit', lod='nf', fit=(1, 1)); m.wall(X(0, .15), X(1, .15), y - .15, y + 1.0, 'clad', W, n, lod='nf', fit=(1, 1), uv=[(0, .3), (.8, .3), (.8, 0), (0, 0)]); continue
                    for u0, u1 in ((.06, .40), (.62, .80)): m.wall(X(u0, bk + .05), X(u1, bk + .05), y + .1, y + 2.5, 'plain', BZ, n, kind='lit', lod='nf', fit=(1, 1))
                    
                    w0, w1 = ((-.02, .56) if (i // 2 + f) % 2 == 0 else (.44, 1.02)) if (i + f) % 2 == 0 else (0, 0)
                    if not f: w0, w1 = 0, 1
                    if w1 > w0:                                                     # a white balcony front with slanted ends, it stands out from the wall
                        L = [(w0, .05), (w0 + .07, .72), (w1 - .07, .72), (w1, .05)]
                        for (u0, o0), (u1, o1) in zip(L, L[1:]): c0, c1 = X(u0, o0), X(u1, o1); m.wall(c0, c1, y - .25, y + 1.0, 'plaster', W, nrm(c0, c1) if np.dot(nrm(c0, c1), n) > 0 else tuple(-np.array(nrm(c0, c1))), lod='nf' if o0 == o1 else 'n', fit=(1, 1))
                        for h, s_ in ((y + 1.0, 1), (y - .25, -1)): m.quad(*[(X(u, o)[0], h, X(u, o)[1]) for u, o in L], 'plain', W, out=(0, s_, 0), fit=(1, 1), lod='n')
                    m.wall(X(0, 0), X(1, 0), y + .1, y + .95, 'plain', (.10, .10, .095), n, kind='glass', lod='n', fit=(1, 1))
                eave(A, B_, n, T - .55, 1.45, .95, .12)
                m.quad((A[0], T - .5, A[1]), (B_[0], T - .5, B_[1]), (at(A, B_, n, 1, bk)[0], T - .5, at(A, B_, n, 1, bk)[1]), (at(A, B_, n, 0, bk)[0], T - .5, at(A, B_, n, 0, bk)[1]), 'plain', W2, out=(0, -1, 0), fit=(1, 1), lod='n')
            for f in range(nf) if sd == 's' else ():                                # the floors of the balconies, in pieces of three bays
                y = y0 + f * FL; K = max(1, round(k / 3))
                for i in range(K): A, B_, C, D_ = at(a, b, n, i / K), at(a, b, n, (i + 1) / K), at(a, b, n, (i + 1) / K, -1.7), at(a, b, n, i / K, -1.7); m.quad(*[(v[0], y, v[1]) for v in (A, B_, C, D_)], 'plain', W2, out=(0, 1, 0), fit=(1, 1), lod='n'); m.quad(*[(v[0], y - .22, v[1]) for v in (A, B_, C, D_)], 'plain', W2, out=(0, -1, 0), fit=(1, 1), lod='n'); m.wall(A, B_, y - .22, y + .05, 'plain', W2, n, lod='n', fit=(1, 1))
            for i in range(k + 1):                                                  # grey walls between the bays
                c = at(a, b, n, i / k); hw = .13; m.wall(shift(shift(c, t, -hw), n, .14), shift(shift(c, t, hw), n, .14), y0, T, 'plain', GR, n, lod='nf', scale=9)
                for s_ in (-1, 1) if sd != 'n' else (): e0 = shift(shift(c, t, s_ * hw), n, .14); e1 = shift(shift(c, t, s_ * hw), n, bk); m.wall(e0, e1, y0, T, 'plain', W2, (t[0] * s_, t[1] * s_), lod='n', scale=9)
        roof(R, T + .5); (a, b), n = edge(R, 'n'); m.wall(a, b, T, T + .9, 'plaster', GR, n, lod='nf')
    def peaks(R, sides, h, win=1, w=4.2, y0=None):                                  # a low wing: white, bronze windows, deep grey eaves with a peak over each
        y0 = G if y0 is None else y0; foot(R, sides, y0)
        for sd in sides:
            (a, b), n = edge(R, sd); k = max(1, round(math.dist(a, b) / w)); m.wall(a, b, y0, y0 + h, 'clad', W, n, lod='nf')
            for i in range(k):
                A, B_ = at(a, b, n, i / k), at(a, b, n, (i + 1) / k); X = lambda u, o, A=A, B_=B_: at(A, B_, n, u, o)
                if win == 2: gable(X(.05, 0), X(.95, 0), n, y0 + .1, y0 + h - 1.0, .8, 'lobby', (.80, .68, .50), .08, kind='lit')
                else: gable(X(.06, 0), X(.94, 0), n, y0 + h - 2.0, y0 + h - 1.0, .85, 'plain', BZ, .07, kind='lit'); m.wall(X(.2, .07), X(.8, .07), y0 + 1.0, y0 + 2.1, 'plain', (.075, .055, .035), n, kind='lit', lod='nf', fit=(1, 1)); m.wall(X(.17, .05), X(.83, .05), y0 + .92, y0 + 2.18, 'plain', (.36, .25, .12), n, lod='n', fit=(1, 1))
                eave(A, B_, n, y0 + h - 1.0, 1.25, .85, 1.1); m.wall(X(-.03, .2), X(.03, .2), y0, y0 + h - 1.0, 'plain', GR, n, lod='nf', scale=9); m.quad(*[(v[0], y0 + h - 1.0, v[1]) for v in (X(0, 1.1), X(1, 1.1), X(1, 0), X(0, 0))], 'plain', GR2, out=(0, -1, 0), fit=(1, 1), lod='n'); m.quad(*[(v[0], y0 + h + .25, v[1]) for v in (X(0, 1.1), X(1, 1.1), X(1, -.5), X(0, -.5))], 'metal', GN2, out=(0, 1, 0), fit=(1, 1), lod='n')
        roof(R, y0 + h + .2, 'metal', (.44, .46, .45))
    def hall_(R, h, aisle, brown, sides, y0):                                       # one of the stepped halls: a grey box with white peaked panels, a lower row of panels before it
        u0, u1, v0, v1 = R; T = y0 + h; foot((u0, u1, v0, v1 + aisle), sides, y0)
        for sd in sides:
            (a, b), n = edge(R, sd); k = max(2, round(math.dist(a, b) / 4.3)); m.wall(a, b, y0, T, 'plaster', GR, n, lod='nf')
            for i in range(k): gable(at(a, b, n, (i + .07) / k), at(a, b, n, (i + .93) / k), n, y0, T - 1.9, .9, 'clad', W)
            m.wall(at(a, b, n, 0, .25), at(a, b, n, 1, .25), T - .15, T + .25, 'plain', GN, n, lod='nf', scale=20)
        mid = (v0 + v1) / 2; c = [P2(k) for k in ((u0, v1 + .25), (u1, v1 + .25), (u1, mid), (u0, mid), (u0, v0), (u1, v0))]; Y = T + 1.5
        m.quad((c[0][0], T + .2, c[0][1]), (c[1][0], T + .2, c[1][1]), (c[2][0], Y, c[2][1]), (c[3][0], Y, c[3][1]), 'metal', GN2, out=(0, 1, 0), lod='nf'); m.quad((c[3][0], Y, c[3][1]), (c[2][0], Y, c[2][1]), (c[5][0], T + .2, c[5][1]), (c[4][0], T + .2, c[4][1]), 'metal', GN2, out=(0, 1, 0), lod='nf')
        for e0, e1, e2, o in ((c[0], c[3], c[4], -ux), (c[1], c[2], c[5], ux)): m.tri((e0[0], T, e0[1]), (e2[0], T, e2[1]), (e1[0], Y, e1[1]), 'metal', GN, out=(o[0], 0, o[1]), lod='nf', fit=(1, 1))
        A = (u0 + .4, u1 - .4, v1, v1 + aisle); ya = y0 + h * .66; (a, b), n = edge(A, 's'); k = max(2, round(math.dist(a, b) / 4.3))
        for i in range(k):
            a_, b_ = at(a, b, n, i / k), at(a, b, n, (i + 1) / k); bb = i in brown; gable(a_, b_, n, y0, ya + .9, .9, 'mosaic' if bb else 'clad', BR if bb else W, 0, scale=2.4 if bb else 1)
            if bb and i == brown[0] and h < 12 or bb and h >= 12 and i == brown[0]: m.wall(at(a_, b_, n, .25, .08), at(a_, b_, n, .75, .08), y0, y0 + 2.7, 'lobby', (.55, .58, .62), n, kind='lit', lod='nf', fit=(1, 1)); gable(at(a_, b_, n, .14, .06), at(a_, b_, n, .86, .06), n, y0, y0 + 4.1, .8, 'plaster', GR, 0)
            m.wall(at(a_, b_, n, -.03, .12), at(a_, b_, n, .03, .12), y0, ya, 'plain', GR, n, lod='nf', scale=9); f0, f1, f2 = at(a_, b_, n, 0, .35), at(a_, b_, n, .5, .35), at(a_, b_, n, 1, .35); g0, g1, g2 = (at(a_, b_, n, t, -aisle) for t in (0, .5, 1))
            for x0, x1, z0, z1, h0, h1 in ((f0, f1, g0, g1, 0, .9), (f1, f2, g1, g2, .9, 0)): m.quad((x0[0], ya + h0, x0[1]), (x1[0], ya + h1, x1[1]), (z1[0], ya + h1 + 1.1, z1[1]), (z0[0], ya + h0 + 1.1, z0[1]), 'metal', GN2, out=(0, 1, 0), lod='nf', fit=(1, 1)); m.quad((x0[0], ya + h0 - .25, x0[1]), (x1[0], ya + h1 - .25, x1[1]), (x1[0], ya + h1, x1[1]), (x0[0], ya + h0, x0[1]), 'plain', GN, out=(n[0], 0, n[1]), lod='nf', fit=(1, 1))
        for sd in 'ew': (a, b), n = edge(A, sd); m.quad((a[0], y0, a[1]), (b[0], y0, b[1]), (b[0], ya + (1.1 if sd == 'e' else 0), b[1]), (a[0], ya + (0 if sd == 'e' else 1.1), a[1]), 'clad', W, out=(n[0], 0, n[1]), lod='nf')
    FL = 3.4; RB, LB = (-6, 46, 3.5, 19), (-48, -6, -14, 1.5)
    foot(RB, 'snew'); foot(LB, 'snw'); block_(RB, G, 6, FL, 'snew', 3); block_(LB, G, 6, FL - .22, 'snw'); T = G + 6 * FL + .5
    PH = (-6, 13, 4.5, 18); [(lambda e: [m.wall(*e[0], T - .5, T + 4.4, 'plaster', GR, e[1], lod='nf')] + [gable(at(*e[0], e[1], (i + .08) / 5), at(*e[0], e[1], (i + .92) / 5), e[1], T, T + 3.5, .8, 'plaster', W) for i in range(5) if sd in 'sn'] + [m.wall(at(*e[0], e[1], (i + .86) / 5, .1), at(*e[0], e[1], (i + 1.0) / 5, .1), T + .6, T + 2.5, 'plain', BZ, e[1], kind='lit', lod='nf', fit=(1, 1)) for i in range(4) if sd in 'sn'])(edge(PH, sd)) for sd in 'snew']; roof(PH, T + 4.3)
    for x, y in ((24, 10), (-30, -6), (38, 12)): c = P2((x, y)); m.box((c[0] - 2.4, T - .6, c[1] - 1.4), (c[0] + 2.4, T + 1.3, c[1] + 1.4), 'metal', STEEL, 'd', lod='nf', fit=(1, 1))
    c = P2((4, 8)); m.post(*c, T + 4, T + 12, .12, 'plain', (.75, .75, .74), scale=30, lod='nf')
    hall_((-64, -49, 9, 30), 7.0, 4, (), 'sw', G); hall_((-49, -31, 9, 33.5), 10.2, 4, (2, 3), 'swe', G); hall_((-31, -8.5, 9, 37), 13.4, 4.2, (0, 1), 'swe', G)
    peaks((-64, -48, -14, 9), 'nw', 4.4); peaks((-48, -2.5, -32, -14), 'nw', 6.6); peaks((-2.5, 46, -43, 3.5), 'nwe', 6.6); peaks((46, 77.5, -12, 18.8), 'nes', 5.4, 2); roof((-48, -6, 1.5, 9), G + 6.6, 'metal', (.44, .46, .45)); peaks((9, 45, 19, 26.3), 'es', 4.5)
    EN = (-8.4, 9, 19, 26.3); peaks(EN, 's', 5.2, 2, 4.4)
    (a, b), n = edge((-10, 10, 19, 30.5), 's'); a_, b_ = shift(a, n, -4.4), shift(b, n, -4.4); t = tuple(ux); m.flat(turnwise([a, b, b_, a_]), G, 'paving', CREAM, lod='nf', g=4.8); steps(m, a, b, n, G, .36, (.62, .60, .56)); [m.wall(*v, min(m.H(*v[0]), m.H(*v[1])) - .5, G, 'stone', STONE, s_, lod='nf') for v, s_ in (((a, a_), (-t[0], -t[1])), ((b, b_), t))]
    def globes(x, z):                                                               # a lamp with four white balls
        y = m.D(x, z); m.post(x, z, y - .2, y + 3.4, .10, 'plain', (.70, .72, .71), scale=9, lod='nf')
        for k in range(4): d = (.42 * math.cos(k * 1.571 + .5), .42 * math.sin(k * 1.571 + .5)); m.post(x + d[0], z + d[1], y + 3.25, y + 3.62, .36, 'plain', (.92, .92, .88), n=6, scale=9, lod='nf', glow=3)
    for u, v in ((-34, 44), (-20, 47), (-8, 45), (12, 34), (28, 34), (44, 33), (60, 27)):
        x, z = P2((u, v)); c_ = next((k for k in ((x, z + d) for d in np.arange(0, 8, .5)) if st.free(*k, 1.2) > 0), None)
        if c_: globes(*c_)
    # ground: pale forecourt up to the drive, a paved strip round the walls, hedges, flags, lamps, and the fence towards the avenue
    out = st.outside(p); Fc = lambda x, z: min(UV((x, z))[1] - 10, UV((x, z))[0] + 7, 74 - UV((x, z))[0], 50 - UV((x, z))[1]); print('forecourt', st.ground(lambda x, z: max(min(Fc(x, z), 20 - out(x, z)), 2.4 - out(x, z)), (-80, -66, 96, 72), 'paving', (.56, .54, .50), 6.4, .85))
    for s0, s1, v in ((-60, -14, 47), (-60, -14, 52)):
        for g in range(4): a_, b_ = s0 + (s1 - s0) * g / 4 + .8, s0 + (s1 - s0) * (g + 1) / 4 - .8; h_ = turnwise([P2(k) for k in ((a_, v), (b_, v), (b_, v + 1.1), (a_, v + 1.1))]); y = max(m.D(*k) for k in h_); [m.wall(h_[i], h_[(i + 1) % 4], y - .6, y + .9, 'hedge', (.10, .17, .04), nrm(h_[i], h_[(i + 1) % 4]), lod='nf', scale=2) for i in range(4)] if min(st.free(*k, 1) for k in h_) > 0 else None; m.flat(h_, y + .9, 'hedge', (.16, .24, .06), lod='nf', g=6) if min(st.free(*k, 1) for k in h_) > 0 else None
    pol = 0
    for x in range(38, 110, 1):
        c_ = next(((x, z) for z in np.arange(36, 54, .5) if st.free(x, z, 1.6) > 0 and st.free(x, z - 1, .6) > 0 and out(x, z) > 14), None)
        if c_ is None or pol >= 3 or pol and x < lx + 4: continue
        lx = x; pol += 1; x_, z_ = c_; y = m.D(x_, z_); m.post(x_, z_, y - .3, y + 12, .14, 'plain', (.85, .85, .85), scale=20, lod='nf'); m.post(x_, z_, y - .3, y + .35, 1.0, 'plaster', W, scale=3, lod='n')
        for g in range(3):                                                           # the national flag, simply: blue half, yellow and green quarter
            u0, u1 = g * 1.05, (g + 1) * 1.05; z0, z1 = .16 * math.sin(g * 1.9 + pol), .16 * math.sin((g + 1) * 1.9 + pol)
            for y0, y1, c0 in ((9.9, 10.9, (.04, .40, .70)), (9.4, 9.9, (.85, .68, .05)), (8.9, 9.4, (.04, .30, .13))): m.quad((x_ + u0, y + y0, z_ + z0), (x_ + u1, y + y0, z_ + z1), (x_ + u1, y + y1, z_ + z1), (x_ + u0, y + y1, z_ + z0), 'plain', c0, out=(0, 0, 1), fit=(1, 1), lod='nf')
    line = []
    for x in range(-125, 134, 6):
        r_ = [st.road(x, z) > .1 for z in np.arange(28, 125, .5)]; run = []           # strips along z: the verge is the last free one before the first broad road, the avenue
        for k, v in enumerate(r_):
            if run and run[-1][0] == v: run[-1][2] = k
            else: run.append([v, k, k])
        g = next((i for i, (v, a_, b_) in enumerate(run) if not v and b_ - a_ > 15 and i), None); z = 28 + run[g - 1][1] * .5 + 2.0 if g else 0
        if g and run[g - 1][2] - run[g - 1][1] > 8 and st.free(x, z, 1.5) > 0 and (not line or abs(z - line[-1][1]) < 9): line.append((x, z))
    zigzag(m, line, W); say(m, line)
    for x in range(-40, 90, 26): c_ = next(((x, z) for z in np.arange(40, 90, 1) if st.free(x, z, 1.3) > 0 and st.road(x, z) < 3 and out(x, z) > 6), None); lamp_(m, *c_, 6.5, (0, -1)) if c_ else None
    return m
