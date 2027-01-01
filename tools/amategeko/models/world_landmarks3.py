"""The surroundings of three junctions for world_landmarks.py, one file for each: gishushu, remera, giporoso.
REAL: outlines, places and ground, from the map files of the game. Heights, facades and roofs are an approximation after openly published photographs
that were looked at (never used as a picture); docs/amategeko-kigali.md says for each building what is known. The older office at Gishushu is invented.
No names and no logos: only the common words of the sheet stand on the boards."""
from world_landmarks_lib import *
from world_landmarks import start, shift, plinth, plant, rail, block, sign, apron, bed, parasol, M, WHITE, OFF, STONE, CONC, DARK, STEEL, ROOF, PAVE
TEAL, RED, BLUE, NAVY, CLEAR, NIGHT = (.115, .34, .31), (.30, .075, .05), (.72, .86, 1.), (.42, .60, 1.), (1., 1., 1.), (.62, .66, .72)
def frame(o, t):                                                                    # a point u metres along t and v metres to its left (seen from above, north up)
    d = math.hypot(*t); t = (t[0] / d, t[1] / d); return lambda u, v: (o[0] + t[0] * u + t[1] * v, o[1] + t[1] * u - t[0] * v)
GRAIN = dict(plaster=6, cream=6, plain=8, metal=4, gravel=3, membrane=4, soffit=7, stone=3, brick=1.7, sand=2, paving=3, louvre=2.5, slab=2)
def begin(name, x, z, base, eyes):                                                  # eyes: points on the roads round it; a face that none of them sees is made simply
    m = start(name, x, z, base); m.seen = lambda a, b, n: any((e[0] - x - (a[0] + b[0]) / 2) * n[0] + (e[1] - z - (a[1] + b[1]) / 2) * n[1] > 12 for e in eyes); f = m.metres; m.metres = lambda t: f(t) * GRAIN.get(t, 1); return m     # a coarser grain than on the large landmarks: fewer pieces
def edges(P, skip=()): return [(P[i], P[(i + 1) % len(P)], nrm(P[i], P[(i + 1) % len(P)])) for i in range(len(P)) if i not in skip]
def ext(m, P, y0, y1, tile, col, top=None, under=False, lod='nf', skip=(), **o):      # an upright body with any outline
    for a, b, n in edges(P, skip): m.wall(a, b, y0, y1, tile, col, n, lod=lod, **o)
    if top: m.flat(P, y1, *top, lod=lod)
    if under: m.flat(P, y0, 'soffit', OFF, up=-1, lod='n')
def roof(m, P, y, h=.9, tile='plaster', col=OFF, floor=('gravel', ROOF), over=0):     # flat roof behind a low wall
    if over: O = inset(P, -over); ext(m, O, y - .25, y, tile, col, under=True); m.flat(O, y, *floor, lod='nf'); return
    I = inset(P, .3); ext(m, P, y, y + h, tile, col); m.flat(P, y + .1, *floor, lod='nf')
    for (a, b, n), (c, d, _) in zip(edges(P), edges(I)): m.wall(c, d, y, y + h, tile, col, (-n[0], -n[1]), lod='n'); m.quad((a[0], y + h, a[1]), (b[0], y + h, b[1]), (d[0], y + h, d[1]), (c[0], y + h, c[1]), 'plain', col, out=(0, 1, 0), fit=(1, 1), lod='n')
def cell(m, a, b, k, i): f = lambda s: (a[0] + (b[0] - a[0]) * s / k, a[1] + (b[1] - a[1]) * s / k); return f(i), f(i + 1)
def grid(m, a, b, y0, nf, fh, w=3.6, glass=('desk', 'office'), tint=CLEAR, band=.8, bt=('plaster', OFF), pier=.5, pt=None, dep=.35, out=.0, pick=None, ends=True):
    """a wall of nf floors: panes behind, a band at each floor, piers in front; pick(i, f) gives another pane, None a closed piece"""
    n = nrm(a, b); L = math.dist(a, b); fine = m.seen(a, b, n); k = max(1, round(L / w / (1 if fine else 1.45))); g0, g1 = shift(a, n, -dep), shift(b, n, -dep); pt = pt or bt; T = y0 + nf * fh; t = ((b[0] - a[0]) / L, (b[1] - a[1]) / L)
    for f in range(nf):
        y = y0 + f * fh
        for i in range(k):
            p, q = cell(m, g0, g1, k, i); g = pick(i, f) if pick else glass[(i * 7 + f * 3) % len(glass)]
            if g: m.wall(p, q, y + band * .6, y + fh - band * .4, g, tint, n, kind='lit', fit=(1, 1), lod='nf')
            else: m.wall(*cell(m, a, b, k, i), y, y + fh, *bt, n, lod='nf')
        if not band: continue
        lo, hi = (y - band * .4 if f else y), y + band * .6; m.wall(a, b, lo, hi, *bt, n, lod='nf')
        if not fine: continue
        for yy, up in ((hi, 1),) + (((lo, -1),) if f else ()): m.quad((a[0], yy, a[1]), (b[0], yy, b[1]), (g1[0], yy, g1[1]), (g0[0], yy, g0[1]), 'plain', bt[1], out=(0, up, 0), fit=(1, 1), lod='n')
    if band: m.wall(a, b, T - band * .4, T, *bt, n, lod='nf')
    if pier:
        for i in range(0 if ends else 1, k + (1 if ends else 0)):
            c = (a[0] + t[0] * L * i / k, a[1] + t[1] * L * i / k); s = pier / 2; lo, hi = (-s if i else 0), (s if i < k else 0); p, q = (c[0] + t[0] * lo, c[1] + t[1] * lo), (c[0] + t[0] * hi, c[1] + t[1] * hi); e = out + .04
            m.wall(shift(p, n, e), shift(q, n, e), y0, T, *pt, n, lod='nf'); [m.wall(shift(r, n, e), shift(r, n, -dep), y0, T, 'plain', pt[1], (t[0] * sg, t[1] * sg), fit=(1, 1), lod='n') for r, sg in ((p, -1), (q, 1)) if fine]
def shops(m, a, b, y, h, w=4.4, seed=0, col=OFF, words=True, dep=.5):                 # a shop floor: glass, posts, a board with a common word on some
    n = nrm(a, b); L = math.dist(a, b); k = max(1, round(L / w)); g0, g1 = shift(a, n, -dep), shift(b, n, -dep); m.wall(a, b, y + h - .95, y + h, 'plain', col, n, lod='nf')
    for i in range(k):
        p, q = cell(m, g0, g1, k, i); m.wall(p, q, y, y + h - .9, 'store' if (i * 5 + seed) % 3 else 'shop', CLEAR, n, kind='lit', fit=(1, 1), lod='nf'); p, q = cell(m, a, b, k, i)
        if words and (i + seed) % 2 == 0: u = lambda s: shift((p[0] + (q[0] - p[0]) * s, p[1] + (q[1] - p[1]) * s), n, .10); sign(m, u(.10), u(.90), y + h - .85, y + h - .12, n, (i // 2 + seed) % 8)
        m.post(*p, y, y + h - .9, .34, 'plain', col, t=((b[0] - a[0]) / L, (b[1] - a[1]) / L), lod='n', fit=(1, 1))
def pitched(m, R, y, h, col, over=.7, gable=False, tile='metal'):                     # R: four corners, the ridge runs along the edge 0-1
    if area(R) < 0: R = [R[1], R[0], R[3], R[2]]
    O = inset(R, -over); a, b, c, d = O; mid = lambda p, q: ((p[0] + q[0]) / 2, (p[1] + q[1]) / 2); e, f = mid(d, a), mid(b, c); w = math.dist(a, d) / 2; L = math.dist(e, f); s = 0 if gable else min(.48, w / L); r0, r1 = tuple(e[i] + (f[i] - e[i]) * s for i in (0, 1)), tuple(f[i] + (e[i] - f[i]) * s for i in (0, 1)); V = lambda p, q: (p[0], q, p[1])
    m.quad(V(a, y), V(b, y), V(r1, y + h), V(r0, y + h), tile, col, out=(0, 1, 0), lod='nf'); m.quad(V(c, y), V(d, y), V(r0, y + h), V(r1, y + h), tile, col, out=(0, 1, 0), lod='nf')
    for p, q, r in ((b, c, r1), (d, a, r0)):
        n = nrm(p, q)
        if gable: p, q, r = (shift(v, n, -over) for v in (p, q, r))
        m.tri(V(p, y), V(q, y), V(r, y + h), 'plaster' if gable else tile, OFF if gable else col, out=(n[0], .3, n[1]), fit=(1, 1), lod='nf')
    ext(m, O, y - .22, y, 'plain', tuple(v * .8 for v in col), lod='nf'); m.flat(O, y - .2, 'soffit', OFF, up=-1, lod='n')
def drum(m, x, z, r, y0, y1, tile, col, n=12, a0=0, a1=2 * math.pi, cap=None, **o):    # a round body, or a part of one
    k = a1 - a0 < 6; c = [(x + r * math.cos(a1 + (a0 - a1) * i / n), z + r * math.sin(a1 + (a0 - a1) * i / n)) for i in range(n + 1)]
    for a, b in zip(c, c[1:]): w = [((p[0] - x) / r, 0, (p[1] - z) / r) for p in (a, b, b, a)]; m.quad((a[0], y0, a[1]), (b[0], y0, b[1]), (b[0], y1, b[1]), (a[0], y1, a[1]), tile, col, out=w[0], ns=w, **{'lod': 'nf', **o})
    if cap: m.flat(turnwise(c[:-1] if not k else c), y1, *cap, lod='nf')
    return c
def own(m, x, z):                                                                   # outline and floor of a house of the map, which may be kept in the next tile
    q = min((abs(area(q['p'])), i, n, q) for n in {M.at(x + i, min(z + j, M.half[1] - 18)) for i in (-90, 0, 90) for j in (-90, 0, 90)} for i, q in enumerate(M.tile(n)[1]) if inside(q['p'], x, z))[3]; p = turnwise(m.L(q['p'])); print('own', np.round(np.mean(q['p'], 0), 1).tolist(), 'floor', round(q['z2'] - m.base + .15, 2)); return p, q['z2'] - m.base + .15

# ------------------------------------------------------------------------------------------------ Gishushu: the tall office and the one across the street
def gishushu():
    m = begin('gishushu', 240, -228, 120.0, [(150, -165), (265, -160), (262, -250)]); m.rough = .08; m.home = .35; P, G = own(m, 199, -238); C = (.72, .675, .585); CR = ('cream', C); F = frame((163.3 - 240, -224 + 228), (31.9, 9.6)); poly = lambda *l: turnwise([F(*p) for p in l]); Y = lambda f: G + 4.6 + 3.55 * (f - 1)
    plinth(m, P, G, 'stone', STONE); apron(m, P, 1.6)
    # the lower block. Its front to the avenue: one large pane field in a thick pale frame
    T = Y(6); a, b = F(33.3, 0), F(0, 0); n = nrm(a, b); fr = lambda u, d: shift(F(u, 0), n, d); tp = lambda u: T - .2 + 1.5 * min(1, (33.3 - u) / 22)
    for u0, u1 in ((0, 1.7), (31.0, 33.3)): m.wall(F(u1, 0), F(u0, 0), G, T - 2, *CR, n)
    for u0, u1 in ((0, 11.3), (11.3, 33.3)): p, q = F(u1, 0), F(u0, 0); m.quad((p[0], T - 2, p[1]), (q[0], T - 2, q[1]), (q[0], tp(u0), q[1]), (p[0], tp(u1), p[1]), *CR, out=(n[0], 0, n[1]), lod='nf'); I = F(u1, 6.5), F(u0, 6.5); m.quad((p[0], tp(u1), p[1]), (q[0], tp(u0), q[1]), (I[1][0], tp(u0), I[1][1]), (I[0][0], tp(u1), I[0][1]), 'gravel', ROOF, out=(0, 1, 0), lod='nf', fit=(1, 1))
    a, b = fr(31.0, -.9), fr(1.7, -.9)
    for f in range(6):
        y0, y1 = (G if not f else Y(f)), min(Y(f + 1), T - 2)
        if y1 - y0 < .5: continue
        for i in range(8): p, q = cell(m, a, b, 8, i); m.wall(p, q, y0, y1, ('hall' if i in (3, 4) else 'lobby') if not f else ('office', 'office2')[(i + f) % 2], BLUE, n, kind='lit', fit=(1, 1), lod='nf')
        m.beam((a[0], y1, a[1]), (b[0], y1, b[1]), .22, .24, 'plain', (.40, .46, .54), '01d', scale=6, lod='n')
    for u in (31.0, 1.7): m.wall(fr(u, 0), fr(u, -.9), G, T - 2, 'plain', C, F(1, 0) if 0 else tuple((F(1, 0)[i] - F(0, 0)[i]) * (1 if u < 5 else -1) for i in (0, 1)), lod='n')
    m.quad(*[(p[0], T - 2, p[1]) for p in (fr(31, 0), fr(1.7, 0), b, a)], 'soffit', C, out=(0, -1, 0), lod='n', fit=(1, 1))
    m.wall(F(33.3, 6.6), F(33.3, 0), G, tp(33.3), *CR, nrm(F(33.3, 6.6), F(33.3, 0))); m.wall(F(0, 0), F(0, 6.5), G, tp(0), *CR, nrm(F(0, 0), F(0, 6.5)))
    # the corner of dark blue glass, the sides
    for p, q in ((F(42.9, 6.5), F(33.3, 6.6)), (F(47.6, 11.5), F(42.9, 6.5))): grid(m, p, q, G, 6, (T - G) / 6, 3.3, ('ribbon', 'office2'), NAVY, .18, ('plain', (.13, .19, .30)), 0, dep=.05)
    W6 = lambda i, f: 'office' if i % 3 != 2 else None
    for p, q in ((F(47.6, 22.1), F(47.6, 11.5)), (F(47.6, 41.9), F(47.6, 31.3)), (F(-4.1, 6.5), F(-6.9, 38.6)), (F(0, 6.5), F(-4.1, 6.5))): grid(m, p, q, G, 6, (T - G) / 6, 3.5, ('office', 'office2'), BLUE, 1.5, CR, .5, pick=W6 if q[0] > 0 else None)
    for i, (p, q) in enumerate(((F(-6.9, 38.6), F(-.9, 38.7)), (F(-.9, 38.7), F(-1.7, 49.2)), (F(-1.7, 49.2), F(43.4, 49.9)), (F(43.4, 49.9), F(43, 41.9)), (F(43, 41.9), F(47.6, 41.9)))): grid(m, p, q, G, 6, (T - G) / 6, 5.2, ('office2',), BLUE, 1.7, CR, 0)
    # the slab with round ends that sticks out over it, a thinner one above
    lower = poly((-4.1, 6.5), (-6.9, 38.6), (-1.7, 49.2), (43.4, 49.9), (47.6, 41.9), (47.6, 11.5), (42.9, 6.5)); m.flat(lower, T + .02, 'gravel', ROOF, lod='nf')
    R = lambda u0, u1, v0, v1, r: turnwise([F(u + r * math.cos(a), v + r * math.sin(a)) for u, v, s in ((u1 - r, v1 - r, 0), (u0 + r, v1 - r, 1), (u0 + r, v0 + r, 2), (u1 - r, v0 + r, 3)) for a in [(s + k / 3) * math.pi / 2 for k in range(4)]])
    ext(m, R(-5.6, 45.5, 3.4, 43, 2.6), T + .9, T + 2.5, *CR, top=('membrane', C), under=True); ext(m, R(-3, 44, 6.2, 42, 2.0), T + 3.3, T + 3.9, *CR, top=('membrane', C), under=True); ext(m, R(-1, 42, 8.6, 41, .5), T, T + 3.4, 'ribbon', NIGHT, kind='lit')
    # five floors above, set back: pale piers, windows, glass boxes of two floors that stick out
    U = T + 3.9; nf, fh = 5, 3.5; H = U + nf * fh; up = [F(40, 8.8), F(0, 8.8), F(-1.5, 40), F(40, 41)]
    grid(m, up[0], up[1], U, nf, fh, 3.35, ('office', 'office2', 'ribbon'), BLUE, 1.0, CR, .75, out=.25); grid(m, up[1], up[2], U, nf, fh, 3.5, ('office', 'office2'), BLUE, 1.5, CR, .6); grid(m, up[2], up[3], U, nf, fh, 5.2, ('office2',), BLUE, 1.7, CR, 0); roof(m, turnwise(up), H, 1.1, *CR)
    def bx(u0, u1, f0, f1, v0=7.0, v1=8.8):
        y0, y1 = U + f0 * fh - .2, U + f1 * fh + .3; p = [F(u1, v0), F(u0, v0), F(u0, v1), F(u1, v1)]
        for (a, b, n), k in zip(edges(p), (2, 1, 0, 1)):
            for i in range(k):
                for f in range(f1 - f0): q = cell(m, a, b, k, i); d = (y1 - y0) / (f1 - f0); m.wall(*q, y0 + f * d, y0 + f * d + d, 'office2', NAVY, n, kind='lit', fit=(1, 1), lod='nf')
        for y in (y0, y1): m.beam((*[(p[0][i] + p[1][i]) / 2 for i in (0,)], y, (p[0][1] + p[1][1]) / 2), ((p[2][0] + p[3][0]) / 2, y, (p[2][1] + p[3][1]) / 2), math.dist(p[0], p[1]) + .3, .28, 'plain', C, lod='nf')
    bx(1.6, 8.4, 2, 4); bx(15, 21.8, 2, 4); bx(28.4, 35.2, 2, 4); bx(8.4, 15, 0, 2); bx(21.8, 28.4, 3, 5)
    # the taller core with narrow windows and the round bay of blue glass
    K = H + 4.6; core = [F(47.6, 11.5), F(39, 9.2), F(39, 42), F(47.6, 41.9)]
    for (p, q, w), k in zip(edges(core), (3, 0, 3, 8)): grid(m, p, q, T, 1, K - T, 20, (), bt=CR, band=0, pier=0, pick=lambda i, f: None); L = math.dist(p, q); t = ((q[0] - p[0]) / L, (q[1] - p[1]) / L); [[m.wall(shift((p[0] + t[0] * (s - .55), p[1] + t[1] * (s - .55)), w, .05), shift((p[0] + t[0] * (s + .55), p[1] + t[1] * (s + .55)), w, .05), y, y + 1.9, 'office2', NAVY, w, kind='lit', fit=(1, 1), lod='nf', uv=[(0, 1), (.33, 1), (.33, .2), (0, .2)]) for y in np.arange(T + 1.2, K - 2.6, 3.5)] for s in [L * (i + .5) / k for i in range(k)] if not (k == 8 and 17.5 < s < 32) and not (k == 8 and s < 0)]
    roof(m, turnwise(core), K, 1.0, *CR); x, z = F(46.6, 26.7); t0 = math.atan2(9.6, 31.9)
    for f in range(int((K + 1 - G) / 3.55)): y = G + f * 3.55; drum(m, x, z, 5.2, y, y + 3.2, 'ribbon', NAVY, 6, t0 - 1.62, t0 + 1.62, kind='lit', fit=(1, 1)); drum(m, x, z, 5.28, y + 3.2, y + 3.55, 'plain', (.17, .27, .45), 6, t0 - 1.62, t0 + 1.62, fit=(1, 1))
    top = G + int((K + 1 - G) / 3.55) * 3.55; drum(m, x, z, 5.7, top, top + 2.0, *CR, 10, cap=('membrane', C), fit=(1, 1)); m.flat([(x + 5.7 * math.cos(-i * .6283), z + 5.7 * math.sin(-i * .6283)) for i in range(10)], top, 'soffit', C, up=-1, lod='n')
    for s in (-1.75, 1.75): p = (x + 5.0 * math.cos(t0 + s * .95), z + 5.0 * math.sin(t0 + s * .95)); m.post(*p, G, top, 1.1, *CR, t=(math.cos(t0), math.sin(t0)))
    for u, v, w, d, h in ((8, 20, 6, 3, 2.2), (20, 28, 5, 4, 1.8), (30, 18, 4, 3, 1.6)): plant(m, *F(u, v), H, w, d, h, tuple(F(1, 0)[i] - F(0, 0)[i] for i in (0, 1)))
    bed(m, [shift(F(30, 0), nrm(F(33, 0), F(0, 0)), 3.6), shift(F(3, 0), nrm(F(33, 0), F(0, 0)), 3.6)], 1.6, tile='leaf', col=(.085, .13, .04))
    # INVENTED: an ordinary office of its time on the outline of the older one
    P, G = own(m, 285, -218); B = ('plaster', (.60, .565, .50)); plinth(m, P, G); apron(m, P, 1.6); Q = P
    for a, b, n in edges(Q):
        if math.dist(a, b) < 5: ext(m, [a, b], G, G + 17.2, *B, skip=(1,)); continue
        grid(m, a, b, G, 1, 3.9, 4.2, ('lobby', 'desk'), CLEAR, .7, ('plaster', (.30, .27, .24)), .55); grid(m, a, b, G + 3.9, 4, 3.3, 4.2, ('office', 'office2', 'room2'), CLEAR, 1.35, B, .45, out=.12)
    roof(m, Q, G + 17.1, 1.0, *B); c = tuple(np.mean(Q, 0)); block(m, c, 9, 6, G + 17.1, 3.2, nrm(*Q[:2]), 'plaster', OFF); plant(m, c[0] + 9, c[1] + 4, G + 17.1, 5, 3, 1.8)
    return m

# ------------------------------------------------------------------------------------------------ Remera: the corner house, the curved orange house, the court between the two avenues
def folded(m, P, y, hub, H, th=.5):                                                  # a wide roof of flat pieces from its edge up (or down) to a point, wood below
    for a, b, n in edges(P):
        m.tri((a[0], y(a), a[1]), (b[0], y(b), b[1]), (hub[0], H, hub[1]), 'metal', TEAL, out=(0, 1, 0), fit=(1, 1), lod='nf'); m.tri((a[0], y(a) - th, a[1]), (b[0], y(b) - th, b[1]), (hub[0], H - th, hub[1]), 'wood', (.60, .38, .19), out=(0, -1, 0), fit=(1, 1), lod='nf', glow=1)
        m.quad((a[0], y(a) - th, a[1]), (b[0], y(b) - th, b[1]), (b[0], y(b), b[1]), (a[0], y(a), a[1]), 'plain', tuple(v * .7 for v in TEAL), out=(n[0], 0, n[1]), fit=(1, 1), lod='nf')
def remera():
    m = begin('remera', 1259, 335, 150.0, [(1230, 372), (1226, 290), (1330, 330), (1180, 395), (1262, 420)]); m.rough = .10; m.home = .45; BR = ('brick', (.50, .235, .135)); SAND = ('sand', (.64, .575, .46)); BEIGE = ('plaster', (.63, .54, .40))
    # the corner house: broad pale piers, between them green-blue glass with dark brown bands
    P, G = own(m, 1173, 340); plinth(m, P, G); apron(m, P, 1.4); fh, nf = 3.7, 5; T = G + nf * fh; BRN = ('louvre', (.115, .085, .065))
    for a, b, n in edges(P):
        L = math.dist(a, b)
        if L < 6: grid(m, a, b, G, 1, T - G, 20, bt=SAND, band=0, pier=0, pick=lambda i, f: None); continue
        s = max(1, round(L / 11)); street = (a[0] + b[0]) / 2 > -80 or (a[1] + b[1]) / 2 > 6
        grid(m, a, b, G, nf, fh, L / s / 2, ('office2', 'ribbon') if street else ('office',), (.74, 1., .94), 1.3, BRN if street else BEIGE, 0, dep=.12)
        for j in range(s + 1):
            c = (a[0] + (b[0] - a[0]) * j / s, a[1] + (b[1] - a[1]) * j / s); t = ((b[0] - a[0]) / L, (b[1] - a[1]) / L); c = (c[0] + t[0] * (.9 if not j else -.9 if j == s else 0), c[1] + t[1] * (.9 if not j else -.9 if j == s else 0)); e = shift(c, n, -.1); m.post(*e, G - .5, T + (.9 if j in (0, s) else .4), 1.8, *SAND, t=t)
    roof(m, P, T, .3, *SAND, over=.7); ext(m, inset(P, -.72), T - .3, T + .06, 'plain', DARK)
    c = tuple(np.mean(P, 0)); block(m, c, 8, 5, T, 3, nrm(*P[:2]), 'plaster', OFF); plant(m, c[0] + 8, c[1] - 5, T, 5, 3, 1.8)
    e = max(edges(P), key=lambda q: (q[0][0] + q[1][0]) / 2); a, b = cell(m, e[0], e[1], 3, 1); w = turnwise([shift(a, e[2], .1), shift(b, e[2], .1), shift(b, e[2], 3.2), shift(a, e[2], 3.2)]); ext(m, w, G + 3.5, G + 3.8, 'plain', DARK, top=('membrane', ROOF), under=True); [m.post(*shift(v, e[2], 2.9), m.D(*shift(v, e[2], 2.9)) - .2, G + 3.5, .2, 'plain', STEEL, n=6, lod='n') for v in (a, b)]
    # the curved orange house: tall strips of blue glass, shops below, a teal roof round its yard
    P, G = own(m, 1278, 398) if 0 else own(m, 1270, 401); plinth(m, P, G); OR = ('plaster', (.66, .335, .135)); h1 = 4.1; T = G + h1 + 10.4
    for a, b, n in edges(P):
        L = math.dist(a, b); x, z = (a[0] + b[0]) / 2, (a[1] + b[1]) / 2; o = (x - 22) * n[0] + (z - 60) * n[1] > 0
        if L < 3.5: ext(m, [a, b], G, T, *OR, skip=(1,)); continue
        if o: shops(m, a, b, G, h1, 4.2, int(L), (.40, .20, .10))
        else: grid(m, a, b, G, 1, h1, 4.4, ('shop',), CLEAR, .6, OR, .5)
        k = max(1, round(L / 5.2)); y0, y1 = G + h1 + .9, T - 1.0; t = ((b[0] - a[0]) / L, (b[1] - a[1]) / L); m.wall(a, b, G + h1, y0, *OR, n); m.wall(a, b, y1, T, *OR, n)
        for i in range(k):
            p, q = cell(m, a, b, k, i); u = lambda s: (p[0] + (q[0] - p[0]) * s, p[1] + (q[1] - p[1]) * s)
            m.wall(p, u(.30), y0, y1, *OR, n); m.wall(u(.70), q, y0, y1, *OR, n)
            for f in range(3): d = (y1 - y0) / 3; m.wall(shift(u(.30), n, -.25), shift(u(.70), n, -.25), y0 + f * d, y0 + f * d + d, 'ribbon' if o else 'office', NAVY, n, kind='lit', fit=(1, 1), lod='nf', uv=[(0, 1), (.62, 1), (.62, 0), (0, 0)])
            [m.wall(u(s), shift(u(s), n, -.25), y0, y1, 'plain', OR[1], (t[0] * g, t[1] * g), fit=(1, 1), lod='n') for s, g in ((.30, 1), (.70, -1))]
    ext(m, inset(P, -.55), T, T + .4, 'plain', (.62, .52, .40), under=True); m.flat(inset(P, -.55), T + .4, 'metal', TEAL, lod='nf')
    # the court. The long bar along the avenue: pale bands, deep balconies, dark partitions
    P, G = own(m, 1299, 313); plinth(m, P, G, 'brick', BR[1]); apron(m, P, 2.0, 'paving', (.235, .125, .092)); fh = 3.5; nf = 4; T = G + nf * fh
    for a, b, n in edges(P):
        L = math.dist(a, b)
        if L < 8: ext(m, [a, b], G, T, *BR, skip=(1,)); continue
        if L < 22: grid(m, a, b, G, nf, fh, 4.4, bt=BR, band=.5, pier=0, pick=lambda i, f: 'desk' if i == 1 else None); continue
        grid(m, a, b, G, 1, fh, 4.4, ('store', 'hall'), CLEAR, .7, BEIGE, .5, dep=1.4)
        grid(m, a, b, G + fh, nf - 1, fh, 3.7, ('guest', 'room', 'guest'), CLEAR, .95, BEIGE, .16, ('plain', (.16, .085, .05)), dep=1.4, out=-.12)
        for f in range(1, nf): m.wall(shift(a, n, .02), shift(b, n, .02), G + f * fh - .38, G + f * fh + .57, *BEIGE, n, lod='n'); m.beam((*shift(a, n, -.05)[:1], G + f * fh + .95, shift(a, n, -.05)[1]), (shift(b, n, -.05)[0], G + f * fh + .95, shift(b, n, -.05)[1]), .06, .06, 'plain', DARK, '01d', lod='n')
    roof(m, P, T, .9, *BEIGE); lg = sorted(edges(P), key=lambda q: -math.dist(q[0], q[1]))[:2]; south = max(lg, key=lambda q: q[2][1]); north = min(lg, key=lambda q: q[2][1]); print('bar', [np.round(v, 1).tolist() for v in P])
    W, E = (north[0], north[1]) if north[0][0] < north[1][0] else (north[1], north[0]); W2, E2 = (south[0], south[1]) if south[0][0] < south[1][0] else (south[1], south[0]); t = np.subtract(E2, W2) / math.dist(E2, W2); at = lambda o, u, v: (o[0] + t[0] * u - t[1] * v, o[1] + t[1] * u + t[0] * v)     # u along the bar to the east, v towards the avenue
    for o, u, v in ((W2, 1.2, .4), (E2, -1.6, .4)):                    # round stair towers of brick with pale rings
        x, z = at(o, u, v); g = m.D(x, z) - .4; drum(m, x, z, 2.7, g, T + 3.0, *BR, 10, cap=('membrane', CONC), fit=(1, 5)); [drum(m, x, z, 2.76, G + f * fh - .2, G + f * fh + .15, 'plain', BEIGE[1], 10, fit=(1, 1), lod='n') for f in (1, nf)]
    # its head to the junction: brick below, open floors above, a wide teal roof with wood below
    hd = [at(W2, -.2, -.5), at(W, -.2, 1), at(W, 11, 1), at(W2, 11, -.5)]; hd = turnwise(hd); top = T + 3.6; O = inset(hd, -1.0)
    for y in (T, T + .0): pass
    for v in inset(hd, .4): m.post(*v, T, top, .45, 'plain', CONC[:3], t=tuple(t), lod='nf')
    for a, b, n in edges(inset(hd, 1.6)): m.wall(a, b, T + .1, T + 3.2, 'hall', CLEAR, n, kind='lit', fit=(max(1, round(math.dist(a, b) / 5)), 1), lod='nf')
    for a, b, n in edges(inset(hd, .3)): rail(m, a, b, T + .1, n)
    far = at(W2, 0, 0); O = inset(hd, -2.6); Yr = lambda p: top + .9 - .11 * ((p[0] - W[0]) * t[0] + (p[1] - W[1]) * t[1]); c = tuple(np.mean(O, 0)); folded(m, O, Yr, c, Yr(c), .45)
    # the garden rooms before the bar, the hall on posts under its folded roof, the round bar with the wide roof
    P, G2 = own(m, 1291, 297); plinth(m, P, G2, *BR); [grid(m, a, b, G2, 1, 3.6, 4.6, ('hall', 'store'), CLEAR, .8, BR, .7) for a, b, n in edges(P)]; roof(m, P, G2 + 3.6, .5, *BR, floor=('leaf', (.085, .13, .04)))
    P, G3 = own(m, 1343, 262); Q = [np.array(m.L([q])[0]) for q in ((1322.4, 264.8), (1346, 255.4), (1364.0, 299.4), (1336.5, 310.1))]; m.flat(P, G3, 'paving', (.235, .125, .092), lod='nf'); plinth(m, P, G3, *BR); a, b, c, d = Q; e0, e1 = (a + b) / 2, (c + d) / 2; R1 = G3 + 11.2; lo = G3 + 5.6; ax = (e1 - e0) / np.linalg.norm(e1 - e0); sd = np.array((-ax[1], ax[0])); e0, e1 = e0 - ax * 2, e1 - ax * 6
    for i in range(4):                                                              # four folds, their edges go up and down
        p, q = e0 + (e1 - e0) * i / 4, e0 + (e1 - e0) * (i + 1) / 4; u, v = (lo, lo + 1.9)[i % 2], (lo + 1.9, lo)[i % 2]
        for s in (-1, 1):
            ra, rb = (R1, R1 - 2.6)[::1 if i % 2 else -1]; w = [(*p, ra), (*q, rb), (*(q + sd * s * 15), v), (*(p + sd * s * 15), u)]; m.quad(*[(k[0], k[2], k[1]) for k in w], 'metal', TEAL, out=(0, 1, 0), fit=(2, 2), lod='nf'); m.quad(*[(k[0], k[2] - .35, k[1]) for k in w], 'soffit', (.20, .20, .19), out=(0, -1, 0), fit=(1, 1), lod='nf'); m.quad((w[3][0], u - .35, w[3][1]), (w[2][0], v - .35, w[2][1]), (w[2][0], v, w[2][1]), (w[3][0], u, w[3][1]), 'plain', tuple(k * .7 for k in TEAL), out=(sd[0] * s, 0, sd[1] * s), fit=(1, 1), lod='nf')
            k = p + sd * s * 10.5; f = p + sd * s * 11.5; m.beam((k[0], m.D(*k) - .2, k[1]), (f[0], lo + 1.4, f[1]), .3, .3, 'plain', DARK, '01', lod='nf')
    for i in range(7): p, q = e1 + ax * (-1.2 + i * .9) - sd * 9, e1 + ax * (-1.2 + i * .9) + sd * 9; y = G3 + .5 * (i + 1); r = ax * .9; m.quad((p[0], y, p[1]), (q[0], y, q[1]), (q[0] + r[0], y, q[1] + r[1]), (p[0] + r[0], y, p[1] + r[1]), 'brick', BR[1], out=(0, 1, 0), fit=(6, 1), lod='nf'); m.wall(p, q, y - .5, y, 'brick', BR[1], -ax, fit=(6, 1), lod='n')     # red steps to sit on
    # red paving round the court, low brick walls and beds in the point of the land between the avenues
    L = lambda *l: turnwise([m.L([q])[0] for q in l]); m.flat(L((1262, 322), (1268, 304), (1296, 284), (1300, 262), (1312, 256), (1334, 257), (1336, 276), (1312, 288), (1280, 306), (1284, 330), (1276, 340)), lambda a, b: m.D(a, b) + .07, 'paving', (.235, .125, .092), g=6.5, lod='nf')
    m.flat(L((1240, 352), (1247, 333), (1262, 322), (1276, 340), (1262, 350), (1247, 361)), lambda a, b: m.D(a, b) + .07, 'paving', (.235, .125, .092), g=6.5, lod='nf')
    for l in (((1246, 326), (1262, 309), (1286, 292)), ((1255, 360), (1277, 346), (1300, 338))): l = [m.L([q])[0] for q in l]; bed(m, l, 2.2, .5, 'leaf', (.085, .13, .04), 6, BR[1], .7)
    P, G4 = own(m, 1313, 271); c = tuple(np.mean(P, 0)); RO = [(c[0] + 12.4 * math.cos(-(i + .5) * math.pi / 4 - .27), c[1] + 12.4 * math.sin(-(i + .5) * math.pi / 4 - .27)) for i in range(8)]; m.flat(P, G4, 'paving', (.235, .125, .092), lod='nf'); plinth(m, P, G4, *BR); I = [(c[0] + 5.6 * math.cos(-(i + .5) * math.pi / 4 - .27), c[1] + 5.6 * math.sin(-(i + .5) * math.pi / 4 - .27)) for i in range(8)]
    for a, b, n in edges(I): m.wall(a, b, G4, G4 + 3.4, 'hall', (1, .85, .7), n, kind='lit', fit=(1, 1), lod='nf', glow=1)
    folded(m, RO, lambda p: G4 + 6.0, c, G4 + 4.2, .55)
    for i in range(8): p = tuple((I[i][k] * 1.0 + RO[i][k] * 0) for k in (0, 1)); q = tuple(I[i][k] * .25 + RO[i][k] * .75 for k in (0, 1)); m.beam((p[0], G4, p[1]), (q[0], G4 + 5.0, q[1]), .26, .26, 'plain', DARK, '01', lod='nf'); m.beam((RO[i][0], G4 + 5.42, RO[i][1]), (c[0], G4 + 3.62, c[1]), .12, .08, 'plain', (1., .86, .60), 'u01', lod='nf', glow=3)
    for i in (1, 4): parasol(m, *tuple(RO[i][k] * 1.12 - c[k] * .12 for k in (0, 1)), m.D(*RO[i]), (.62, .40, .22), 1.3)
    return m

# ------------------------------------------------------------------------------------------------ Giporoso: the long house on the avenue, the brick house with the arch, the church, the yellow house
def giporoso():
    m = begin('giporoso', 2243, 767, 120.0, [(2235, 700), (2262, 740), (2290, 800), (2308, 860), (2170, 660)]); m.rough = .10; m.home = .4; BR = ('brick', (.56, .25, .125)); WH = ('plaster', (.74, .73, .70)); LIL = ('plaster', (.50, .49, .52))
    # the long house: two halves of open floors, a round stair of dark glass between them
    P, G = own(m, 2193, 694); C = ('plaster', (.58, .46, .32)); plinth(m, P, G); apron(m, P, 1.4); h1, fh = 3.9, 3.3; T = G + h1 + 4 * fh
    for a, b, n in edges(P):
        L = math.dist(a, b)
        if L < 20: ext(m, [a, b], G, T, *C, skip=(1,)); u = cell(m, shift(a, n, .06), shift(b, n, .06), 5, 2); [m.wall(*u, G + h1 + f * fh + .9, G + h1 + f * fh + 2.5, 'room', CLEAR, n, kind='lit', fit=(1, 1), lod='nf') for f in range(4)]; continue
        for j in (0, 1):
            p, q = cell(m, a, b, 2, j); shops(m, p, q, G, h1, 4.1, j * 3 + 1, (.24, .17, .12)); grid(m, p, q, G + h1, 4, fh, 4.1, ('room', 'room2', 'shop'), CLEAR, .9, C, .45, dep=1.3, out=.05)
        c = shift(cell(m, a, b, 2, 0)[1], n, -.6); w = math.atan2(n[1], n[0]); [drum(m, *c, 2.9, G + (-1.6 if not f else h1 + (f - 1) * fh), G + h1 + f * fh, 'ribbon', NIGHT, 6, w - 1.5, w + 1.5, kind='lit', fit=(1, 1)) for f in range(5)]; drum(m, *c, 3.1, T - .3, T + 1.4, *C, 6, w - 1.5, w + 1.5, cap=('membrane', C[1]), fit=(1, 1))
    roof(m, P, T, 1.0, *C); c = tuple(np.mean(P, 0)); block(m, c, 6, 5, T, 2.8, nrm(*P[:2]), *C)
    for s in (-9, 7): p = (c[0] + s * .92, c[1] + s * .40); m.post(*p, T, T + 7, .5, 'plain', STEEL, n=3, lod='nf'); [m.box((p[0] + x - .2, T + 5, p[1] + z - .1), (p[0] + x + .2, T + 6.6, p[1] + z + .1), 'plain', WHITE, lod='n', fit=(1, 1)) for x, z in ((.6, 0), (-.5, .3))]
    # the brick house: a round arch window with a white rim at the street, grey sides, a hall behind
    P, G = own(m, 2259, 767); plinth(m, P, G); T = G + 9.2
    for a, b, n in edges(P):
        L = math.dist(a, b); z = (a[1] + b[1]) / 2; front = z < -8 and L > 9
        if front:
            ext(m, [a, b], G, T + 1.2, *BR, skip=(1,)); mid = cell(m, a, b, 2, 0)[1]; r = min(5.0, L * .40); t = ((b[0] - a[0]) / L, (b[1] - a[1]) / L); K = 12; f = lambda i, rr, d: ((mid[0] + t[0] * rr * math.cos(i / K * math.pi) + n[0] * d), G + 1.0 + (rr / r) * 0 + rr * 1.35 * math.sin(i / K * math.pi), mid[1] + t[1] * rr * math.cos(i / K * math.pi) + n[1] * d); hub = (mid[0] + n[0] * .12, G + 1.0, mid[1] + n[1] * .12)
            for i in range(K): p, q = f(i, r, .12), f(i + 1, r, .12); m.tri(p, q, hub, 'ribbon', NAVY, out=(n[0], 0, n[1]), kind='lit', lod='nf', glow=1 if L > 10 else 0, fit=(1, 1), uv=[(.5 + .5 * math.cos(i / K * math.pi), 1 - math.sin(i / K * math.pi)), (.5 + .5 * math.cos((i + 1) / K * math.pi), 1 - math.sin((i + 1) / K * math.pi)), (.5, 1), (.5, 1)]); p2, q2 = f(i, r + .7, .35), f(i + 1, r + .7, .35); p1, q1 = f(i, r - .05, .35), f(i + 1, r - .05, .35); m.quad(p1, q1, q2, p2, 'plain', WHITE, out=(n[0], 0, n[1]), fit=(1, 1), lod='nf'); m.quad(p2, q2, f(i + 1, r + .7, 0), f(i, r + .7, 0), 'plain', WHITE, out=(0, 1, 0), fit=(1, 1), lod='n'); m.quad(p1, q1, f(i + 1, r - .05, .1), f(i, r - .05, .1), 'plain', WHITE, out=(0, -1, 0), fit=(1, 1), lod='n')
            [m.beam((mid[0] + t[0] * s * r + n[0] * .2, G + 1, mid[1] + t[1] * s * r + n[1] * .2), (mid[0] + t[0] * s * r + n[0] * .2, G + 1 + r * 1.35 * math.sqrt(1 - s * s), mid[1] + t[1] * s * r + n[1] * .2), .12, .12, 'plain', WHITE, '01', lod='n') for s in (-.5, 0, .5)]
        elif L < 5 or z < -8: ext(m, [a, b], G, T + (1.2 if z < -5 else 0), *(BR if z < -5 else LIL), skip=(1,))
        else: grid(m, a, b, G, 1, 4.6, 4.8, ('store', 'desk'), CLEAR, 1.0, LIL, .6); grid(m, a, b, G + 4.6, 1, 4.6, 4.8, ('ribbon', 'office'), CLEAR, 1.5, LIL, .5, out=.2)
    m.flat(P, T, 'metal', RED, lod='nf'); ex = np.array(m.L([(2262.9, 754.2)])[0]); w = [m.L([q])[0] for q in ((2247.6, 761.0), (2263.6, 755.0), (2277.5, 785.2), (2261.5, 791.6))]; pitched(m, [w[1], w[2], w[3], w[0]], T + .5, 3.4, RED, .3)
    # the church: red roofs, brick and white, glass of blue and ochre, a tall white pointed front and a slim tower
    P, G = own(m, 2232, 824); plinth(m, P, G); apron(m, P, 1.4); T = G + 8.4; ln = lambda q: math.dist(q[0], q[1])
    for k, (a, b, n) in enumerate(edges(P)):
        L = ln((a, b))
        if L < 6: ext(m, [a, b], G, T, *(BR if k % 2 else WH), skip=(1,)); continue
        grid(m, a, b, G, 2, 4.2, 4.0, ('ribbon', 'ribbon', 'office2'), NAVY, 1.0, WH if k % 3 else BR, 1.3, BR if k % 3 else WH, out=.1); s = cell(m, shift(a, n, -.2), shift(b, n, -.2), max(1, round(L / 4)), 0); m.wall(*s, G + 5.0, G + 6.4, 'plain', (.60, .38, .08), n, lod='nf', fit=(1, 1))
    ext(m, inset(P, -.5), T, T + .35, 'plain', WHITE, under=True); m.flat(inset(P, -.5), T + .35, 'metal', RED, lod='nf')
    B = lambda *l: [m.L([q])[0] for q in l]; nv = B((2225.4, 804.6), (2243.4, 797.6), (2254.2, 822.6), (2236.2, 830.2)); ext(m, nv, T, T + 2.2, *WH); pitched(m, [nv[1], nv[2], nv[3], nv[0]], T + 2.2, 5.2, RED, 1.0); wg = B((2207.5, 819.0), (2219.5, 813.6), (2229.2, 835.2), (2217.2, 840.6)); pitched(m, [wg[1], wg[2], wg[3], wg[0]], T + .4, 3.2, RED, .6)
    # the pointed front, to the yard and the junction (north), ribs of white over glass
    a, b = nv[0], nv[1]; n = nrm(a, b); t = np.subtract(b, a) / math.dist(a, b); mid = np.add(a, b) / 2; e_ = max([n[0] * (v[0] - mid[0]) + n[1] * (v[1] - mid[1]) for v in P if abs(t[0] * (v[0] - mid[0]) + t[1] * (v[1] - mid[1])) < 11] + [0]) - .5; print('front', e_); mid = (mid[0] + n[0] * e_, mid[1] + n[1] * e_); q = lambda u, d: (mid[0] + t[0] * u + n[0] * d, mid[1] + t[1] * u + n[1] * d); hh = lambda u: G + 18.5 - abs(u) * .85
    for i in range(8):
        u, v = -8 + i * 2, -6 + i * 2; (x, z), (x1, z1) = q(u, 1.1), q(v, 1.1); m.quad((x, G + .2, z), (x1, G + .2, z1), (x1, hh(v), z1), (x, hh(u), z), 'ribbon', NAVY, out=(n[0], 0, n[1]), kind='lit', fit=(1, 3), lod='nf')
        m.quad((x, hh(u), z), (x1, hh(v), z1), (*q(v, -1.5 - e_)[:1], hh(v), q(v, -1.5 - e_)[1]), (q(u, -1.5 - e_)[0], hh(u), q(u, -1.5 - e_)[1]), 'metal', RED, out=(0, 1, 0), fit=(1, 1), lod='nf')
    for i in range(9): u = -8 + i * 2; p = q(u, 1.3); m.post(*p, G - .8, hh(u) + .7, .5, 'plain', WHITE, t=tuple(t), lod='nf')
    for s in (-1, 1): p, r = q(s * 8.3, 1.4), q(0, 1.4); m.beam((p[0], hh(8.3) + .4, p[1]), (r[0], hh(0) + .4, r[1]), .9, .8, 'plain', WHITE, '01', lod='nf')
    w = turnwise([q(-5, 1), q(5, 1), q(5, 5.4), q(-5, 5.4)]); ext(m, w, G + 3.2, G + 3.9, *WH, top=('membrane', WHITE), under=True); [m.post(*q(s, 5.0), m.D(*q(s, 5.0)) - .3, G + 3.2, .6, *WH, t=tuple(t)) for s in (-4.4, 4.4)]; m.wall(q(-5, 1.0), q(5, 1.0), G, G + 3.2, 'hall', CLEAR, n, kind='lit', fit=(2, 1), lod='nf')
    p = q(-10.2, -.6); m.post(*p, G, G + 21, 1.5, *WH, t=tuple(t)); m.post(*p, G + 21, G + 24.0, .22, 'plain', WHITE, t=tuple(t)); m.beam((p[0] - t[0] * .8, G + 23, p[1] - t[1] * .8), (p[0] + t[0] * .8, G + 23, p[1] + t[1] * .8), .2, .2, 'plain', WHITE, lod='nf')
    # the yellow house: three floors, open galleries, a round south end with tall strips of dark glass
    P, G = own(m, 2294, 839); plinth(m, P, G); YE = ('plaster', (.70, .47, .20)); BN = (.20, .075, .05); h1, fh = 3.9, 3.4; T = G + h1 + 2 * fh
    for a, b, n in edges(P):
        L = math.dist(a, b); z = (a[1] + b[1]) / 2
        if z > 88 or L < 9:                                                         # the round end
            k = max(1, round(L / 3.2)); [(m.wall(*cell(m, a, b, k, i), G, T, *YE, n), [m.wall(*[shift(tuple(c + (d - c) * s for c, d in zip(*cell(m, a, b, k, i))), n, .06) for s in (.28, .72)], G + .5 + f * 3.4, G + 3.9 + f * 3.4, 'ribbon', NIGHT, n, kind='lit', fit=(1, 1), lod='nf', uv=[(0, 1), (.45, 1), (.45, 0), (0, 0)]) for f in range(3)]) for i in range(k)]
        else: shops(m, a, b, G, h1, 4.4, int(L), (.30, .13, .08)); grid(m, a, b, G + h1, 2, fh, 4.4, ('room2', 'shop', 'desk'), CLEAR, .55, YE, .5, dep=1.5); [rail(m, shift(a, n, -.1), shift(b, n, -.1), G + h1 + f * fh + .3, n) for f in (0, 1)]
        for f in (0, 1): m.wall(shift(a, n, .12), shift(b, n, .12), G + h1 + f * fh - .18, G + h1 + f * fh + .16, 'plain', BN, n, lod='nf')
    ext(m, inset(P, -.9), T, T + .45, 'plain', BN, top=('metal', RED), under=True); return m
