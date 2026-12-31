"""The landmark buildings of the drive in Kigali, one at a time:   python world_landmarks.py kcc|radisson|garden|kbc|heights|parliament|stadium|arena|city
Writes amategeko/assets/world/lm-<name>.glb (nodes lm_near and lm_far) for the shared picture sheet lm-atlas.webp (world_landmarks_atlas.py).
REAL: the outline, the place and the ground come from the map files of the game. Everything above the ground is an approximation made for training:
no survey, no logos, no names. The middle and base height of each are printed and belong into amategeko/landmarks.js.
Run with a Python that has bpy, numpy and Pillow."""
import math, sys, numpy as np
from world_landmarks_lib import *
M = Map(); WHITE, OFF, STONE, CONC, DARK, STEEL, ROOF, PAVE, BRICK = (.80, .80, .78), (.66, .65, .61), (.40, .38, .345), (.46, .45, .42), (.05, .052, .056), (.52, .54, .56), (.36, .35, .33), (.42, .39, .35), (.42, .20, .125)
def start(name, x, z, base): m = Model(name); m.c = (x, z); m.base = base; m.H = lambda a, b: M.H(a + x, b + z) - base; m.D = lambda a, b: M.drawn(a + x, b + z) - base; m.L = lambda p: [(q[0] - x, q[1] - z) for q in p]; return m
def shift(p, n, d): return (p[0] + n[0] * d, p[1] + n[1] * d)
def plinth(m, p, top, tile='stone', col=STONE, w=2.4, lod='nf'):                    # wall from the slope up to the ground floor
    for i in range(len(p)):
        a, b = p[i], p[(i + 1) % len(p)]; n = nrm(a, b); lo = min(m.H(*a), m.H(*b)) - .6
        if lo < top - .05: m.wall(a, b, lo, top, tile, col, n, lod=lod)
def steps(m, a, b, n, top, depth=.36, col=PAVE):                                    # steps from an edge a-b down to the ground
    y, k = top, 0
    while y > min(m.H(*shift(a, n, k * depth)), m.H(*shift(b, n, k * depth))) and k < 40:
        a1, b1, a2, b2 = shift(a, n, k * depth), shift(b, n, k * depth), shift(a, n, (k + 1) * depth), shift(b, n, (k + 1) * depth); m.quad((a2[0], y, a2[1]), (b2[0], y, b2[1]), (b1[0], y, b1[1]), (a1[0], y, a1[1]), 'plain', col, out=(0, 1, 0), scale=3); m.wall(a2, b2, y - .16, y, 'plain', tuple(v * .9 for v in col), n, scale=3); y -= .16; k += 1
def plant(m, x, z, y, w, d, h, t=(1, 0)):                                           # a machine on the roof
    r = (-t[1], t[0]); P = lambda a, b: (x + t[0] * a * w / 2 + r[0] * b * d / 2, z + t[1] * a * w / 2 + r[1] * b * d / 2); c = [P(-1, -1), P(1, -1), P(1, 1), P(-1, 1)]; c = turnwise(c)
    for i in range(4): m.wall(c[i], c[(i + 1) % 4], y, y + h, 'plant', STEEL, nrm(c[i], c[(i + 1) % 4]), lod='n')
    m.flat(c, y + h, 'metal', STEEL, scale=4)
def rail(m, a, b, y, n, post=True, lod='n'):                                             # glass railing with a steel top
    m.wall(a, b, y + .06, y + .98, 'plain', (.30, .52, .48), n, kind='glass', scale=8, lod=lod); f = np.array((b[0] - a[0], 0, b[1] - a[1])); m.beam((a[0], y + 1.02, a[1]), (b[0], y + 1.02, b[1]), .06, .06, 'plain', STEEL, 'd01', scale=8, lod=lod)

# ------------------------------------------------------------------------------------------------ the hotel with the coloured blades
def radisson():
    q = M.house(-808, -17); m = start('radisson', -808, -17, 132.0); P = m.L(q['p']); assert area(P) > 0
    P = smooth(P, {2, 6, 9, 12}); G = q['z2'] - m.base + .15; n8 = {2 * 8, 6 * 8, 9 * 8, 12 * 8}; m.home = .72; B = along(P, 3.6, True, sorted(n8)); N = len(B); GF, FL, NF = 4.5, 3.4, 5; T = G + GF + NF * FL
    nn = [nrm(B[i], B[(i + 1) % N]) for i in range(N)]; IN = lambda d: inset(B, d); g0, i1, i2, c1 = IN(3.4), IN(.95), IN(.25), IN(17); GLASS = (1.0, 1.0, 1.0); m.rough = .1
    plinth(m, B, G); s = 0
    for i in range(N):
        a, b, n = B[i], B[(i + 1) % N], nn[i]; j = (i + 1) % N; l = math.dist(a, b)
        m.quad((B[i][0], G, B[i][1]), (B[j][0], G, B[j][1]), (g0[j][0], G, g0[j][1]), (g0[i][0], G, g0[i][1]), 'paving', PAVE, out=(0, 1, 0), lod='nf', fit=(1, 1))
        m.wall(g0[i], g0[j], G, G + GF, 'shop' if i % 7 == 3 else 'lobby', GLASS, n, kind='lit', fit=(1, 1), lod='nf')
        m.quad((B[i][0], G + GF, B[i][1]), (B[j][0], G + GF, B[j][1]), (g0[j][0], G + GF, g0[j][1]), (g0[i][0], G + GF, g0[i][1]), 'soffit', WHITE, out=(0, -1, 0), fit=(1, 1), lod='n')
        if i % 2 == 0: c = shift(a, n, -.55); m.post(*c, G, G + GF, .62, 'cream', WHITE, n=8, scale=1.2)
        for f in range(NF + 1):
            y = G + GF + f * FL; h = .42 if f else .75
            m.wall(i2[i], i2[j], y - h * .4, y + h * .6, 'metal', WHITE, n, lod='n', scale=2)
            if f < NF:
                m.quad((i2[i][0], y + h * .6, i2[i][1]), (i2[j][0], y + h * .6, i2[j][1]), (i1[j][0], y + h * .6, i1[j][1]), (i1[i][0], y + h * .6, i1[i][1]), 'plain', OFF, out=(0, 1, 0), fit=(1, 1), lod='n')
                m.wall(i1[i], i1[j], y + .2, y + FL - .15, 'room' if rnd.random() < .6 else 'room2', GLASS, n, kind='lit', fit=(1, 1), lod='n')
                if i % 2 == 0 and f % 2 == 0: b2 = B[(i + 2) % N] if i + 1 < N else b; v = int(2.99 * (.5 + .5 * math.sin(s * .03 + f))); y1 = y + FL * (2 if f + 1 < NF else 1); m.wall(B[i], b2, y, y1, f'blades{v}', ((.42, .28, .21), (.40, .31, .19), (.41, .32, .24))[v], nrm(B[i], b2), lod='f', fit=(1, 1), glow=6 * (rnd.random() < .7), uv=[(0, 1), (1, 1), (1, 0), (0, 0)] if f + 1 < NF else [(0, 1), (1, 1), (1, .5), (0, .5)])   # far away: a painted strip for two bays and two floors
        m.wall(i2[i], i2[j], T, T + .8, 'metal', WHITE, n, lod='nf', scale=2)
        # the fins: narrow blades across the wall over all floors, one strip of the picture 'fins' each; from the front one looks between them, from the side they close up
        k = max(4, round(l / .57)); y0 = G + GF - .25; y1 = T + .55
        for e in range(k):
            if rnd.random() < .05: continue
            u = (e + .5 + rnd.uniform(-.22, .22)) / k; x, z = B[i][0] + (B[j][0] - B[i][0]) * u, B[i][1] + (B[j][1] - B[i][1]) * u; th = .80 + .22 * math.sin(s * .045 + 1) + rnd.uniform(-.25, .25); t = (-n[1] * math.cos(th) + n[0] * math.sin(th), n[0] * math.cos(th) + n[1] * math.sin(th)); w = rnd.uniform(.17, .22)
            sp = int(rnd.integers(32)); u0, u1 = (sp + .3) / 32, (sp + .7) / 32; m.quad((x - t[0] * w, y0, z - t[1] * w), (x + t[0] * w, y0, z + t[1] * w), (x + t[0] * w, y1, z + t[1] * w), (x - t[0] * w, y1, z - t[1] * w), 'fins', (.55, .40, .30), n=np.array((n[0], 0, n[1])), fit=(1, 1), uv=[(u0, 1), (u1, 1), (u1, 0), (u0, 0)], glow=6)
        s += l
    # roof: a ring round the court
    R1, R2 = IN(.25), IN(.55); CI = turnwise(along(smooth(inset(m.L(q['p']), 16.5), set()), 5.0)); NC = len(CI); near = [min(range(N), key=lambda i: math.dist(B[i], c)) for c in CI]; ring = IN(8.5)
    m.flat(inset(B, .5), T + .1, 'gravel', ROOF, lod='nf', scale=1) if False else None
    for i in range(N):
        j = (i + 1) % N; m.wall(R2[i], R2[j], T, T + .8, 'plaster', OFF, (-nn[i][0], -nn[i][1]), lod='n'); m.quad((R1[i][0], T + .8, R1[i][1]), (R1[j][0], T + .8, R1[j][1]), (R2[j][0], T + .8, R2[j][1]), (R2[i][0], T + .8, R2[i][1]), 'plain', WHITE, out=(0, 1, 0), fit=(1, 1), lod='n')
    S, mask = roof_ring(m, inset(B, .5), CI, T + .02)
    CG = G + GF; yy = [CG + f * FL for f in range(NF + 1)]
    for i in range(NC):
        a, b = CI[i], CI[(i + 1) % NC]; n = nrm(a, b); n = (-n[0], -n[1])
        for f in range(NF): m.wall(a, b, yy[f] + .35, yy[f + 1] - .1, 'ribbon' if f % 2 else 'office', GLASS, n, kind='lit', fit=(1, 1), lod='nf'); a1, b1 = shift(a, n, .5), shift(b, n, .5); m.wall(a1, b1, yy[f + 1] - .3, yy[f + 1] + .25, 'plaster', WHITE, n, lod='nf' if f == NF - 1 else 'n')
        a1, b1 = shift(a, n, .5), shift(b, n, .5); m.quad((a[0], T + .25, a[1]), (b[0], T + .25, b[1]), (b1[0], T + .25, b1[1]), (a1[0], T + .25, a1[1]), 'plain', OFF, out=(0, 1, 0), lod='n', fit=(1, 1)); m.wall(a, b, T, T + 1.0, 'plaster', OFF, (-n[0], -n[1]), lod='n')
    m.flat(CI, CG, 'terrace', (.40, .36, .30), scale=2)
    for (x, z, w, d, h) in ((0, 0, 0, 0, 0),): pass
    for i in range(4, N, 7): p = ring[i]; n = nn[i]; t = (-n[1], n[0]); plant(m, *p, T, rnd.uniform(4, 8), rnd.uniform(2.4, 4), rnd.uniform(1.3, 2.6), t)
    for i in range(0, N, 23): p = ring[i]; n = nn[i]; block(m, shift(p, n, -1), 11, 5.5, T, 3.2, (-n[1], n[0]), 'plaster', OFF)
    # the white arched canopies in front of the entrance, on the side of the convention centre
    for x, z, w, L, h in ((53.2, -23, 11.5, 17, 9.0), (49.0, -4.5, 13, 14, 7.6)): canopy(m, x, z, w, L, h, .20)
    ap = [(47, -34), (59.6, -34), (58.8, -14), (54.5, 4), (35, 4), (39, -8)]; m.flat(turnwise(ap), lambda a, b: m.D(a, b) + .05, 'paving', PAVE, g=4.8, lod='nf')
    return m
def block(m, p, w, d, y, h, t, tile, col, lod='nf'):                                 # a hut on the roof with a thin cover
    r = (-t[1], t[0]); c = turnwise([(p[0] + t[0] * a * w / 2 + r[0] * b * d / 2, p[1] + t[1] * a * w / 2 + r[1] * b * d / 2) for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1))])
    for i in range(4): m.wall(c[i], c[(i + 1) % 4], y, y + h, tile, col, nrm(c[i], c[(i + 1) % 4]), lod=lod)
    e = inset(c, -.35); m.flat(e, y + h + .18, 'membrane', ROOF, lod=lod); [m.wall(e[i], e[(i + 1) % 4], y + h, y + h + .18, 'plain', WHITE, nrm(e[i], e[(i + 1) % 4]), scale=3, lod='n') for i in range(4)]
def roof_ring(m, P, C, y, tile='gravel', col=ROOF, g=8.0, lod='nf'):                 # squares inside P and outside C; the ones on the edges are cut by a seam
    k = min(range(len(P)), key=lambda i: math.dist(P[i], C[0])); Q = P[k:] + P[:k + 1] + [C[0]] + C[1:][::-1] + [C[0]]
    # split into two halves so that ears stay simple
    h = len(C) // 2; k2 = min(range(len(P)), key=lambda i: math.dist(P[i], C[h])); a, b = sorted((k, k2)); A = (P[k:k2 + 1] if k < k2 else P[k:] + P[:k2 + 1]) + C[:h + 1][::-1]; B = (P[k2:k + 1] if k2 < k else P[k2:] + P[:k + 1]) + ([C[0]] + C[h:][::-1])
    m.flat(A, y, tile, col, lod=lod, g=g); m.flat(B, y, tile, col, lod=lod, g=g); return None, None
def canopy(m, x, z, w, L, h, tilt):                                                 # two leaning parabola arches carry a light curved roof; w across (east), L along (south)
    n = 14; A = lambda s, u: (x + w * .5 * u * 1.02, h * (1 - u * u) , z + s)
    for s in (-L * .60, -L * .52, -L * .44):
        y0 = min(m.H(x - w / 2, z + s), m.H(x + w / 2, z + s)); P = [(x + w * .52 * u, y0 - .3 + (h - y0 + .3) * (1 - abs(u) ** 2.3), z + s) for u in [i / n * 2 - 1 for i in range(n + 1)]]
        for a, b in zip(P, P[1:]): m.beam(a, b, .42, .5, 'plain', (.86, .86, .85), '01', scale=4, lod='nf' if s == -L * .52 else 'n', glow=3)
    k = 8; f = lambda u, v: (x + w * .62 * u, h * .86 + 1.0 * math.sin(u * 2.6 + .5) - tilt * 2 * abs(v) ** 2, z + L * .5 * v * (1 - .12 * u * u))
    for i in range(k):
        for j in range(6):
            u0, u1, v0, v1 = i / k * 2 - 1, (i + 1) / k * 2 - 1, j / 3 - 1, (j + 1) / 3 - 1; q = [f(u0, v1), f(u1, v1), f(u1, v0), f(u0, v0)]; m.quad(*q, 'metal', (.86, .86, .85), out=(0, 1, 0), fit=(1, 1), lod='nf'); m.quad(*[(p[0], p[1] - .16, p[2]) for p in q], 'plain', (.82, .82, .80), out=(0, -1, 0), fit=(1, 1), lod='n')
    for v in (-1, 1):
        for i in range(k): a, b = f(i / k * 2 - 1, v), f((i + 1) / k * 2 - 1, v); m.quad((a[0], a[1] - .2, a[2]), (b[0], b[1] - .2, b[2]), (b[0], b[1] + .05, b[2]), (a[0], a[1] + .05, a[2]), 'plain', WHITE, out=(0, 0, v), fit=(1, 1), lod='n')

# ------------------------------------------------------------------------------------------------ the convention centre: long hall and dome
def kcc():
    q = M.house(-600, 0); d = M.house(-678, -17); X, Z = -639, -9; m = start('kcc', X, Z, 134.0); P = turnwise(m.L(q['p'])); D = m.L(d['p']); G = q['z2'] - m.base + .2; cx, cz = sum(p[0] for p in D) / len(D), sum(p[1] for p in D) / len(D); R = math.sqrt(area(turnwise(D)) / math.pi); print('dome', cx, cz, R, 'floor', G)
    k = min(range(4), key=lambda i: P[i][0] * 1 + P[i][1] * .2); P = P[k:] + P[:k]; F1, RF = 6.4, G + 6.4; LOW = G - 4.4; GL = (1, 1, 1); m.rough = .09
    for i in range(4):
        a, b = P[i], P[(i + 1) % 4]; n = nrm(a, b); L = math.dist(a, b); k = round(L / 7.2); pt = lambda t, d_=0: shift((a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t), n, d_)
        for j in range(k):
            t0, t1 = j / k, (j + 1) / k; p0, p1 = pt(t0), pt(t1); g = min(m.H(*p0), m.H(*p1)); solid = (j * 7 + i * 3) % 11 in (4, 5) and k > 14
            low = g <= LOW + 1.6 and n[1] > -.8                                     # the long side to the north stands on a closed wall of pale stone, as on the photograph
            m.wall(p0, p1, g - .6, max(LOW, g) + .25 if low else G, 'stone', (.56, .50, .41) if n[1] < -.8 else STONE, n, lod='nf')
            if low: lo = max(LOW, g) + .25; m.wall(pt(t0, -.35), pt(t1, -.35), lo, G - .5, 'lobby', GL, n, kind='lit', fit=(2, 1), lod='nf'); m.quad((p0[0], lo, p0[1]), (p1[0], lo, p1[1]), (*[v for v in (pt(t1, -.35)[0], lo, pt(t1, -.35)[1])],), (pt(t0, -.35)[0], lo, pt(t0, -.35)[1]), 'plain', PAVE, out=(0, 1, 0), fit=(1, 1), lod='n'); m.wall(p0, p1, G - .5, G, 'metal', OFF, n, lod='nf', scale=3); [m.wall(pt(t_, -.35), pt(t_, 0), lo, G - .5, 'plain', OFF, (n[1], -n[0]), lod='n', fit=(1, 1)) for t_ in (t0, t1)]
            # upper hall: glass behind upright stone fins, some parts closed
            if solid: m.wall(pt(t0, -.9), pt(t1, -.9), G, RF, 'stone', (.50, .47, .42), n, lod='nf')
            else: m.wall(pt(t0, -1.1), pt(t1, -1.1), G, G + 3.6, 'lobby', GL, n, kind='lit', fit=(2, 1), lod='nf'); m.wall(pt(t0, -1.1), pt(t1, -1.1), G + 3.6, RF, 'office2', GL, n, kind='lit', fit=(3, 1), lod='nf'); m.wall(pt(t0, -1.0), pt(t1, -1.0), G + 3.5, G + 3.72, 'plain', STEEL, n, lod='n', fit=(1, 1))
            for e in range(5):
                if solid: break
                c = pt(t0 + (t1 - t0) * (e + .5) / 5, -.55); m.box((-.0, 0, 0), (0, 0, 0)) if False else None; tt = (-n[1], n[0]); w = .06
                f0, f1 = shift(c, n, .45), shift(c, n, -.45)
                for sg in (-1, 1): m.quad((f1[0] + tt[0] * w * sg, G + .02, f1[1] + tt[1] * w * sg), (f0[0] + tt[0] * w * sg, G + .02, f0[1] + tt[1] * w * sg), (f0[0] + tt[0] * w * sg, RF, f0[1] + tt[1] * w * sg), (f1[0] + tt[0] * w * sg, RF, f1[1] + tt[1] * w * sg), 'plain', (.62, .59, .53), out=(tt[0] * sg, 0, tt[1] * sg), fit=(1, 1), lod='n') if (e % 2 == 0) or sg > 0 else None
                m.quad((f0[0] - tt[0] * w, G + .02, f0[1] - tt[1] * w), (f0[0] + tt[0] * w, G + .02, f0[1] + tt[1] * w), (f0[0] + tt[0] * w, RF, f0[1] + tt[1] * w), (f0[0] - tt[0] * w, RF, f0[1] - tt[1] * w), 'plain', (.66, .63, .57), n=(n[0], 0, n[1]), fit=(1, 1), lod='n')
            m.quad((*[pt(t0, 0)[0], G, pt(t0, 0)[1]],), (pt(t1)[0], G, pt(t1)[1]), (pt(t1, -1.1)[0], G, pt(t1, -1.1)[1]), (pt(t0, -1.1)[0], G, pt(t0, -1.1)[1]), 'paving', PAVE, out=(0, 1, 0), lod='n', fit=(1, 1))
            # roof edge: a thin dark plate that stands out
            o0, o1, i0, i1 = pt(t0, 1.5), pt(t1, 1.5), pt(t0, -1.2), pt(t1, -1.2)
            m.wall(o0, o1, RF, RF + .7, 'metal', (.115, .118, .125), n, lod='nf', scale=3); m.quad((o0[0], RF, o0[1]), (o1[0], RF, o1[1]), (i1[0], RF, i1[1]), (i0[0], RF, i0[1]), 'soffit', WHITE, out=(0, -1, 0), lod='n', fit=(2, 1))
    m.flat(inset(P, -1.5), RF + .7, 'gravel', (.095, .097, .10), g=16, lod='nf')
    u = np.array(P[1]) - np.array(P[0]); e = [np.array(P[(i + 1) % 4]) - np.array(P[i]) for i in range(4)]; lg = max(range(4), key=lambda i: np.linalg.norm(e[i])); t = e[lg] / np.linalg.norm(e[lg]); t = t if t[0] > 0 else -t; r = np.array((-t[1], t[0])); C = lambda a, b: (t[0] * a + r[0] * b, t[1] * a + r[1] * b)
    # the big halls rise out of the roof
    for a0, a1, b0, b1, h, tile, col in ((18, 78, -26, 22, 6.5, 'metal', (.60, .60, .585)), (82, 95, -30, 10, 3.6, 'stone', (.50, .47, .42)), (-92, -80, -14, 26, 3.4, 'stone', (.50, .47, .42))):
        c = turnwise([C(a0, b0), C(a1, b0), C(a1, b1), C(a0, b1)]); y = RF + .7
        for i in range(4):
            n = nrm(c[i], c[(i + 1) % 4]); m.wall(c[i], c[(i + 1) % 4], y, y + h, tile, col, n, lod='nf', scale=2)
            if h > 5: a, b = shift(c[i], n, .06), shift(c[(i + 1) % 4], n, .06); m.wall(a, b, y + h - 1.9, y + h - .5, 'louvre', (.36, .37, .38), n, scale=2, lod='n'); s_ = math.dist(a, b)
        ed = inset(c, -.5); [m.wall(ed[i], ed[(i + 1) % 4], y + h, y + h + .4, 'plain', WHITE, nrm(ed[i], ed[(i + 1) % 4]), scale=4, lod='nf') for i in range(4)]; m.flat(ed, y + h + .4, 'membrane', (.46, .45, .43), scale=2)
        if h > 5: [m.box((C(a, 0)[0] - 2, y + h + .4, C(a, 0)[1] - 5), (C(a, 0)[0] + 2, y + h + 1.1, C(a, 0)[1] + 5), 'plant', STEEL, 'd', lod='n', scale=3) for a in range(26, 76, 12)]
    for a, b in ((4, -30), (8, 28), (-18, 34), (70, 32)): plant(m, *C(a, b), RF + .7, 6, 3.2, 2.2, tuple(t))
    # entrance hall towards the drop-off in the west, with a deep porch on slim posts
    w0 = min(range(4), key=lambda i: P[i][0] + P[(i + 1) % 4][0]); a, b = P[w0], P[(w0 + 1) % 4]; n = nrm(a, b); L = math.dist(a, b); pt = lambda t_, d_=0: shift((a[0] + (b[0] - a[0]) * t_, a[1] + (b[1] - a[1]) * t_), n, d_); y = LOW + 4.0 + 1.2
    s0, s1 = [min(.9, max(.06, abs(v - a[1]) / abs(b[1] - a[1]))) for v in (-28, 14)]; c = [pt(s0, .2), pt(s0, 4.3), pt(s1, 4.3), pt(s1, .2)]; c = turnwise(c); m.flat(c, y + .45, 'membrane', WHITE, lod='nf', scale=2); m.flat(c, y, 'soffit', WHITE, up=-1, lod='n'); [m.wall(c[i], c[(i + 1) % 4], y, y + .45, 'plain', WHITE, nrm(c[i], c[(i + 1) % 4]), scale=3, lod='nf') for i in range(4)]
    for k in range(6): p = pt(s0 + (s1 - s0) * (.04 + .184 * k), 3.6); m.post(*p, m.H(*p) - .3, y, .34, 'plain', WHITE, n=8, scale=4)
    # ---- the dome, after the photograph: one long band of air cushions winds up it like the coil of a basket, ten times round. The lower edge of every
    # turn stands out over the turn below and carries a dark blue rail; the first turn starts free in the air and shows the white struts that carry it
    YB, TOP = RF + .7, 174.1 - m.base; y0 = YB + 1.5; H = TOP - y0; R0 = R * .93; N = 8.8; PT = H / N; T0, PH = -.30, -2.0; ang = lambda t: PH + 2 * math.pi * t
    PV, PR = [0, .09, .20, .38, .53, .64, .75, .875, .964, 1.0, 1.2], [.955, .985, 1.0, .907, .81, .734, .60, .448, .30, .16, .10]; prof = lambda t: R0 * float(np.interp(t / N, PV, PR)); at = lambda t, r_, y: (cx + r_ * math.cos(ang(t)), y, cz + r_ * math.sin(ang(t)))
    def turn(t):                                                                    # the section of the band at t: rail, middle, upper edge (radius, height)
        a, b = prof(t), prof(t + 1); y = y0 + PT * t; return (a + .75, y), (a * .5 + b * .5 + .62, y + PT * .53), (b - .35, y + PT * 1.05)
    WH = np.array((.74, .75, .75)); TINT = dict(b=(.40, .50, .80), l=(.60, .62, .82), c=(.86, .76, .55), g=(.42, .70, .48)); GID = dict(b=2, l=5, c=3, g=4)
    def zone(t, c_): v = (t + .22 * math.sin(c_ * 1.0 + 1.2)) / N; return 'g' if v < .24 else 'c' if v < .50 else 'l' if v < .60 or (v < .78 and math.sin(c_ * 3 + v * 9) > .55) else 'b'
    for lod, NS in (('n', 52), ('f', 24)):
        t = T0
        for q in range(int(round((N - .35 - T0) * NS))):
            t = T0 + q / NS; u = t + 1 / NS; A, B = turn(t), turn(u); out = (math.cos(ang(t + .5 / NS)), .35, math.sin(ang(t + .5 / NS))); z = zone(t, ang(t)); col = tuple(np.array((.93, .94, .95)) * .60 + np.array(TINT[z]) * .55); P = lambda s_, k: at(t if s_ is A else u, *s_[k])
            nn = lambda p, up: (p[0] - cx, up * math.hypot(p[0] - cx, p[2] - cz), p[2] - cz); sl = [(A[k][0] - A[k + 1][0]) / (A[k + 1][1] - A[k][1]) for k in (0, 1)]; e = q % 2; U = lambda v1, v0: [(e, v1), (1 - e, v1), (1 - e, v0), (e, v0)]
            if lod == 'n':
                g = P(A, 0), P(B, 0), P(B, 1), P(A, 1); m.quad(*g, 'cushion', col, out=out, ns=[nn(g[0], sl[0] * .5), nn(g[1], sl[0] * .5), nn(g[2], sl[0] * .5 + sl[1] * .5), nn(g[3], sl[0] * .5 + sl[1] * .5)], fit=(1, 1), uv=U(1, .5), glow=GID[z])
                g = P(A, 1), P(B, 1), P(B, 2), P(A, 2); m.quad(*g, 'cushion', col, out=out, ns=[nn(g[0], sl[0] * .5 + sl[1] * .5), nn(g[1], sl[0] * .5 + sl[1] * .5), nn(g[2], sl[1] * 1.3), nn(g[3], sl[1] * 1.3)], fit=(1, 1), uv=U(.5, 0), glow=GID[z])
            else: g = P(A, 0), P(B, 0), P(B, 2), P(A, 2); m.quad(*g, 'cushion', col, out=out, ns=[nn(p, sl[0]) for p in g], fit=(1, 1), uv=U(1, 0), glow=GID[z], lod='f')
            r0, r1 = A[0][0], B[0][0]; ya, yb = A[0][1], B[0][1]; RL = (.040, .072, .165); w = 0 if lod == 'n' else .06
            m.quad(at(t, r0 + .24, ya - .22 - w), at(u, r1 + .24, yb - .22 - w), at(u, r1 + .24, yb + .20 + w), at(t, r0 + .24, ya + .20 + w), 'plain', RL, out=out, fit=(1, 1), lod=lod, uv=[(.5, .5)] * 4)
            if lod == 'n':
                m.quad(at(t, r0 + .24, ya + .20), at(u, r1 + .24, yb + .20), at(u, r1 - .1, yb + .20), at(t, r0 - .1, ya + .20), 'plain', RL, out=(0, 1, 0), fit=(1, 1), uv=[(.5, .5)] * 4)
                m.quad(at(t, r0 + .24, ya - .22), at(u, r1 + .24, yb - .22), at(u, r1 - .95, yb - .10), at(t, r0 - .95, ya - .10), 'plain', (.10, .115, .14), out=(0, -1, 0), fit=(1, 1), uv=[(.5, .5)] * 4)
    ring = lambda r, n_, y: [(cx + r * math.cos(i / n_ * 2 * math.pi), y, cz + r * math.sin(i / n_ * 2 * math.pi)) for i in range(n_ + 1)]
    # under it a round hall of dark glass, and pairs of white struts from the roof to the first rail
    core = R0 * .84; a, b = ring(core, 40, YB), ring(core, 40, y0 + PT * 1.3); [m.quad(a[i + 1], a[i], b[i], b[i + 1], 'office2', (1, 1, 1), kind='lit', out=(a[i][0] - cx, 0, a[i][2] - cz), fit=(1, 1), lod='nf' if i % 2 == 0 or True else 'n') for i in range(40)]
    a, b = ring(R0 * 1.03, 40, YB), ring(R0 * 1.03, 40, YB + .5); c = ring(core, 40, YB + .5)
    for i in range(40): m.quad(a[i + 1], a[i], b[i], b[i + 1], 'metal', (.30, .31, .32), out=(a[i][0] - cx, 0, a[i][2] - cz), fit=(1, 1), lod='nf'); m.quad(b[i + 1], b[i], c[i], c[i + 1], 'terrace', (.30, .295, .285), out=(0, 1, 0), fit=(2, 1), lod='nf')
    for i in range(36):
        t = i / 36; foot = at(t + .5 / 36, R0 * .93, YB + .5)
        for t1 in (t, t + 1 / 36):
            lo = t1 if t1 < 1 + T0 else t1 - 1; hx = turn(lo)[0]; m.beam(foot, at(t1, hx[0] - .45, hx[1] - .1), .20, .20, 'plain', (.80, .80, .79), '01', scale=8, glow=3)
    m.post(cx, cz, TOP - PT * .55, TOP + .5, R0 * .16, 'metal', (.45, .48, .52), n=12, scale=4, lod='nf'); m.flat([(cx + R0 * .08 * math.cos(-i / 12 * 6.283), cz + R0 * .08 * math.sin(-i / 12 * 6.283)) for i in range(12)], TOP + .5, 'plain', STEEL, lod='nf'); m.post(cx, cz, TOP + .5, TOP + 5.5, .12, 'plain', STEEL, n=4, scale=4)
    return m

# ------------------------------------------------------------------------------------------------ the garden in the roundabout
def garden():
    X, Z = -850.9, -135.0; m = start('garden', X, Z, round(M.H(X, Z), 2)); Y = lambda a, b: m.D(a, b); FY = max(Y(9 * math.cos(k), 9 * math.sin(k)) for k in range(7)) + .12; A0 = math.radians(115); EDGE = (.56, .53, .48); m.alpha = .34
    P = lambda r, an, o=0: (r * math.cos(an) - o * math.sin(an), r * math.sin(an) + o * math.cos(an))
    def strip(L, w, tile, col, up=.07, edge=True, lod='nf'):                         # a path laid over the ground: L points of the middle line
        N = [];
        for i in range(len(L)): a, b = L[max(0, i - 1)], L[min(len(L) - 1, i + 1)]; d = math.dist(a, b); N.append((-(b[1] - a[1]) / d, (b[0] - a[0]) / d))
        for i in range(len(L) - 1):
            for k in range(2): o0, o1 = -w / 2 + w / 2 * k, w / 2 * k; q = [shift(L[i], N[i], o0), shift(L[i + 1], N[i + 1], o0), shift(L[i + 1], N[i + 1], o1), shift(L[i], N[i], o1)]; m.quad(*[(a, Y(a, b) + up, b) for a, b in q], tile, col, out=(0, 1, 0), lod=lod, fit=(1, 1))
            if edge:
                for sg in (-1, 1): q = [shift(L[i], N[i], sg * w / 2), shift(L[i + 1], N[i + 1], sg * w / 2), shift(L[i + 1], N[i + 1], sg * (w / 2 + .16)), shift(L[i], N[i], sg * (w / 2 + .16))]; m.quad(*[(a, Y(a, b) + up + .05, b) for a, b in q], 'plain', EDGE, out=(0, 1, 0), lod='n', fit=(1, 1)); m.wall(q[3], q[2], min(Y(*q[2]), Y(*q[3])) - .1, max(Y(*q[2]), Y(*q[3])) + up + .05, 'plain', EDGE, (N[i][0] * sg, N[i][1] * sg), lod='n', fit=(1, 1))
    def hedge(L, w, h, tile='hedge', col=(.075, .125, .032), lod='nf'):
        for i in range(len(L) - 1):
            a, b = L[i], L[i + 1]; n = nrm(a, b); q = [shift(a, n, w / 2), shift(b, n, w / 2), shift(b, n, -w / 2), shift(a, n, -w / 2)]; g = [Y(*k) for k in q]; t = [shift(a, n, w * .40), shift(b, n, w * .40), shift(b, n, -w * .40), shift(a, n, -w * .40)]
            t = [(k[0] + rnd.uniform(-.05, .05), k[1] + rnd.uniform(-.05, .05)) for k in t]; h_ = h + .04 * math.sin(i * 2.3 + a[0]); V = lambda k, y: (q[k][0], g[k] + y, q[k][1]); U = lambda k: (t[k][0], g[k] + h_, t[k][1])
            for x, y in ((0, 1), (2, 3)) + (((3, 0),) if i == 0 else ()) + (((1, 2),) if i == len(L) - 2 else ()): m.quad(V(x, -.1), V(y, -.1), U(y), U(x), tile, col, out=((q[x][0] + q[y][0]) - a[0] - b[0], .3, (q[x][1] + q[y][1]) - a[1] - b[1]), lod=lod)
            m.quad(U(0), U(1), U(2), U(3), tile, tuple(v * 1.12 for v in col), out=(0, 1, 0), lod=lod)
    BR = (.46, .215, .135); n = 9
    for k in range(6):
        an = A0 + k * math.pi / 3
        strip([P(11 + i * 2.3, an) for i in range(20)], 4.6, 'brick', BR)
        for sg in (-1, 1):
            hedge([P(r, an, sg * 3.0) for r in (13.5, 18, 22.5, 27.2)], .75, .62); hedge([P(r, an, sg * 3.0) for r in (33, 38.5, 44, 49.5, 55)], .75, .62); hedge([P(54.6, an, sg * 2.7), P(54.6, an, sg * 5.2)], .8, .64)
            hedge([P(r, an, sg * 5.6) for r in (15, 20, 25)], 1.1, .42, 'flowers', (.17, .155, .030), 'n')
            if k % 2: hedge([P(r, an + sg * .20, 0) for r in (36, 40, 44, 48)], .9, .5, 'hedge', (.20, .28, .07), 'n')
    for k in range(6):
        a0, a1 = A0 + k * math.pi / 3 + 2.45 / 30, A0 + (k + 1) * math.pi / 3 - 2.45 / 30; strip([P(30, a0 + (a1 - a0) * i / 10) for i in range(11)], 2.8, 'brick', BR)
        am = (a0 + a1) / 2; bed = [P(r, am + s_) for r, s_ in ((12.5, 0), (20, .17), (21.5, 0), (20, -.17))]; m.flat(turnwise(bed), lambda a, b: Y(a, b) + .22, 'flowers', (.20, .175, .030), lod='n'); bd = turnwise(bed); [m.wall(bd[i], bd[(i + 1) % 4], min(Y(*bd[i]), Y(*bd[(i + 1) % 4])) - .1, max(Y(*bd[i]), Y(*bd[(i + 1) % 4])) + .22, 'flowers', (.15, .14, .03), nrm(bd[i], bd[(i + 1) % 4]), lod='n') for i in range(4)]
        for r, o in ((11.3, 0),):                                                 # clipped round bushes at the plaza
            c = P(r, am, o); ball(m, c[0], Y(*c) + .55, c[1], .95, (.065, .115, .03))
    # plaza: light paving, a ring of blue tiles, low steps; the ground is level here
    def ring(r0, r1, y0, y1, tile, col, n_=36, up=None, lod='nf', kind='baked', fit=(1, 1)):
        for i in range(n_):
            a, b = -i / n_ * 2 * math.pi, -(i + 1) / n_ * 2 * math.pi; q = [(r1 * math.cos(a), y1, r1 * math.sin(a)), (r1 * math.cos(b), y1, r1 * math.sin(b)), (r0 * math.cos(b), y0, r0 * math.sin(b)), (r0 * math.cos(a), y0, r0 * math.sin(a))]; c = (math.cos((a + b) / 2), math.sin((a + b) / 2)); m.quad(*q, tile, col, out=up or (c[0], .01, c[1]), lod=lod, kind=kind, fit=fit)
    lo = min(Y(11.2 * math.cos(k), 11.2 * math.sin(k)) for k in range(7)) - .2; PW = (.62, .60, .57); BLUE = (.035, .20, .52); LB = (.10, .42, .62)
    ring(11.2, 11.2, FY - .0, lo, 'plain', EDGE); ring(9.6, 11.2, FY, FY, 'paving', PW, up=(0, 1, 0)); ring(9.6, 9.6, FY + .16, FY, 'plain', EDGE); ring(6.9, 9.6, FY + .16, FY + .16, 'paving', (.70, .69, .67), up=(0, 1, 0)); ring(7.6, 8.1, FY + .175, FY + .175, 'mosaic', BLUE, up=(0, 1, 0), lod='n')
    # the outer basin, two bowls on blue stems, water that falls from rim to rim
    ring(6.9, 6.9, FY + .72, FY + .16, 'mosaic', BLUE); ring(6.45, 6.9, FY + .72, FY + .72, 'plain', WHITE, up=(0, 1, 0)); ring(6.45, 6.45, FY + .40, FY + .72, 'mosaic', LB, up=(-1, 0, 0), lod='n'); ring(2.6, 6.45, FY + .5, FY + .5, 'water', LB, up=(0, 1, 0), kind='sheen')
    ring(2.6, 3.0, FY + 1.35, FY + .4, 'mosaic', BLUE); ring(3.6, 2.6, FY + 1.75, FY + 1.35, 'mosaic', (.05, .27, .60)); ring(3.4, 3.6, FY + 1.75, FY + 1.75, 'plain', WHITE, up=(0, 1, 0)); ring(1.2, 3.4, FY + 1.66, FY + 1.66, 'water', LB, up=(0, 1, 0), kind='sheen', n_=24)
    ring(.8, 1.1, FY + 2.5, FY + 1.6, 'mosaic', BLUE, n_=20); ring(2.0, .9, FY + 2.85, FY + 2.5, 'mosaic', (.62, .48, .06), n_=20); ring(1.85, 2.0, FY + 2.85, FY + 2.85, 'plain', WHITE, up=(0, 1, 0), n_=20); ring(.01, 1.85, FY + 2.78, FY + 2.78, 'water', LB, up=(0, 1, 0), kind='sheen', n_=20)
    def jet(p0, p1, up, w0, w1, k=5):                                              # a thin arc of water, half clear
        pt = lambda t: (p0[0] + (p1[0] - p0[0]) * t, p0[1] + (p1[1] - p0[1]) * t + up * 4 * t * (1 - t), p0[2] + (p1[2] - p0[2]) * t)
        for i in range(k):
            a, b, wa, wb = pt(i / k), pt((i + 1) / k), w0 + (w1 - w0) * i / k, w0 + (w1 - w0) * (i + 1) / k
            for t in ((1, 0), (0, 1)): m.quad((a[0] - t[0] * wa, a[1], a[2] - t[1] * wa), (a[0] + t[0] * wa, a[1], a[2] + t[1] * wa), (b[0] + t[0] * wb, b[1], b[2] + t[1] * wb), (b[0] - t[0] * wb, b[1], b[2] - t[1] * wb), 'spray', (.95, .97, 1), n=(0, 1, 0), kind='glass', lod='n', fit=(1, 1))
    for i in range(12): a = i / 12 * 2 * math.pi; c, s_ = math.cos(a), math.sin(a); jet((1.5 * c, FY + 2.8, 1.5 * s_), (.35 * c, FY + 2.8, .35 * s_), 2.6 if i % 2 else 1.9, .03, .07)
    for i in range(16): a = i / 16 * 2 * math.pi; c, s_ = math.cos(a), math.sin(a); jet((6.2 * c, FY + .5, 6.2 * s_), (4.0 * c, FY + .5, 4.0 * s_), 1.15, .025, .06, 4)
    jet((0, FY + 2.8, 0), (0, FY + 6.4, 0), 0, .10, .16, 3); jet((0, FY + 6.4, 0), (0, FY + 7.0, 0), 0, .16, .05, 1)
    ring(3.62, 3.75, FY + 1.75, FY + .55, 'spray', (.95, .97, 1), kind='glass', lod='n'); ring(2.02, 2.12, FY + 2.85, FY + 1.7, 'spray', (.95, .97, 1), kind='glass', lod='n', n_=20)
    for k in range(6): c = P(10.4, A0 + (k + .5) * math.pi / 3 + .22); t = (-c[1] / 10.4, c[0] / 10.4); seat(m, c, t, FY)
    return m
def ball(m, x, y, z, r, col, n=12):
    H = [(-.62, .74), (-.3, .95), (.05, 1.), (.42, .90), (.72, .66), (.92, .34), (.985, .02)]
    for (h0, w0), (h1, w1) in zip(H, H[1:]):
        for i in range(n): a, b = -i / n * 6.2832, -(i + 1) / n * 6.2832; v = [(w * math.cos(c), h, w * math.sin(c)) for w, h, c in ((w0, h0, a), (w0, h0, b), (w1, h1, b), (w1, h1, a))]; m.quad(*[(x + r * p[0] * 1.04, y + r * p[1], z + r * p[2] * 1.04) for p in v], 'hedge', col, ns=v, fit=(1, 1))
def seat(m, c, t, y):
    r = (-t[1], t[0]); P = [(c[0] + t[0] * a + r[0] * b, c[1] + t[1] * a + r[1] * b) for a, b in ((-.9, -.22), (.9, -.22), (.9, .22), (-.9, .22))]; P = turnwise(P); m.flat(P, y + .46, 'wood', (.42, .26, .14)); [m.wall(P[i], P[(i + 1) % 4], y, y + .46, 'plain', (.60, .59, .56), nrm(P[i], P[(i + 1) % 4]), scale=3) for i in range(4)]

# ------------------------------------------------------------------------------------------------ the white galleries under a sweeping roof, beside the avenue
def kbc():
    q = M.house(-921, -266); m = start('kbc', -921, -266, 130.0); p = m.L(q['p']); assert area(p) > 0; d = np.array(p[10]) - np.array(p[0]); d /= np.linalg.norm(d); Q = lambda s: tuple(np.array(p[0]) + d * s); I = lambda s: tuple(np.array(p[1]) + d * s); L2 = math.dist(p[1], p[2]) - .01; GL = (1, 1, 1); W = (.82, .82, .81); FL = 4.0
    parts = [([I(0), I(L2 / 2), Q(L2 / 2), Q(0)], 'wing'), ([I(L2 / 2), I(L2), Q(L2), Q(L2 / 2)], 'wing'), ([p[2], p[3], p[4], p[5], p[6], p[7], p[8], p[9], p[10], Q(L2)], 'head')]; out = np.array((d[1], -d[0])); out = out if np.dot(out, np.array(p[0]) - np.array(p[1])) > 0 else -out; prow = np.array(p[10])
    for P, kind in parts:
        P = turnwise(P)
        if kind == 'head': k = P.index(p[6]); P = P[k:] + P[:k]; P = along(P, 4.6, True, [P.index(c) for c in (p[10], p[3], p[4], p[5], p[2]) if c in P])
        else: P = along(P, 4.6, True, [1, 2, 3])
        G = max(m.H(*c) for c in P if min(math.dist(c, o) for o in (p[3], p[4], p[5], p[6])) > (14 if kind == 'head' else -1)) + .25; T = G + 3 * FL; N = len(P); IN = inset(P, 3.3); ED = inset(P, .35); C = inset(P, .75); plinth(m, P, G, 'concrete', (.60, .59, .56)); m.flat(P, G, 'terrace', (.52, .49, .45), lod='nf', scale=1.6)
        c0 = np.mean(P, 0)
        def top(x, z, P=P, T=T, kind=kind):                                      # the roof: lifted like a prow at the corner, low behind
            v = np.array((x, z))
            if kind == 'head': e = np.linalg.norm(v - prow); return T + .5 + 6.4 * math.exp(-(e / 21) ** 1.25) + .7 * math.sin(x * .07 + .5)
            o = float(np.dot(v - np.array(p[0]), out)); a = float(np.dot(v - np.array(P[0]), d)); return T + 1.0 + 2.9 * max(0, min(1.2, 1 + o / 21)) ** 1.6 + .022 * a
        for i in range(N):
            j = (i + 1) % N; a, b = IN[i], IN[j]; n = nrm(P[i], P[j]); l = math.dist(a, b)
            if l < .3: continue
            for f_ in range(3):
                y = G + f_ * FL; blank = (i * 5 + f_ * 0 + 1) % 9 == 0
                m.wall(a, b, y, y + FL - .35, 'plaster', W, n, lod='nf' if blank else 'n')
                if not blank: e = .10 if f_ else .05; g = lambda t: shift((a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t), n, .07); m.wall(g(e), g(1 - e), y + (.05 if f_ == 0 else .1), y + FL - (.75 if f_ else .5), ('shop' if (i + f_) % 3 == 1 else 'lobby') if f_ == 0 else 'office2' if (i + f_) % 3 else 'office', GL, n, kind='lit', fit=(1, 1), lod='nf')
                y1 = y + FL                                                         # the floor above: slab with a white edge, walkway, railing
                if f_ < 2: m.wall(ED[i], ED[j], y1 - .55, y1 + .05, 'plain', W, n, lod='nf', scale=2); [m.quad((ED[i][0], h, ED[i][1]), (ED[j][0], h, ED[j][1]), (b[0], h, b[1]), (a[0], h, a[1]), 'soffit' if u < 0 else 'plain', W if u < 0 else OFF, out=(0, u, 0), fit=(1, 1), lod='n') for h, u in ((y1 - .55, -1), (y1 + .05, 1))]; rail(m, ED[i], ED[j], y1, n)
            c = C[i]; prev = nrm(P[i - 1], P[i]); cr = i > 0 and abs(prev[0] * n[1] - prev[1] * n[0]) > .5
            if i % 2 == 0 or cr: m.post(*c, G - .1, top(*c) - .2, .85, 'plaster', W, (-n[1], n[0]), lod='nf')
            m.wall(a, b, T - .35, min(top(*a), top(*b)) - .3, 'plaster', W, n, lod='n')
        o = inset(P, -2.6 if kind == 'head' else -2.2); m.flat(o, lambda x, z: top(x, z), 'metal', (.78, .78, .77), g=6, lod='nf'); m.flat(o, lambda x, z: top(x, z) - .42, 'plain', W, up=-1, g=7, lod='nf')
        for i in range(N): a, b = o[i], o[(i + 1) % N]; m.quad((a[0], top(*a) - .44, a[1]), (b[0], top(*b) - .44, b[1]), (b[0], top(*b) + .06, b[1]), (a[0], top(*a) + .06, a[1]), 'plain', WHITE, out=(*[nrm(a, b)[0], 0, nrm(a, b)[1]],), lod='nf', fit=(1, 1))
        if kind == 'wing':                                                          # open stairs at the end of each wing
            a = np.array(Q(L2 / 2 if P[0] != I(0) and False else 0)); e = np.array(P[0]) * 0
            for f_ in range(2):
                s0 = np.array(ED[max(range(N), key=lambda i: np.dot(np.array(ED[i]), d) + np.dot(np.array(ED[i]), out))]) - d * 1.4 - out * 1.2; h0, h1 = G + f_ * FL, G + (f_ + 1) * FL; s1 = s0 - d * 7; m.beam((s0[0], h0 + .1, s0[1]), (s1[0], h1 - .1, s1[1]), 1.5, .28, 'plain', W, '01', scale=2, lod='n')
    return m

# ------------------------------------------------------------------------------------------------ offices and shops in a bent block with white bands
def heights():
    q = M.house(-810, -230); m = start('heights', -792, -230, 134.0); p = m.L(q['p']); k = len(p); P = smooth(p, {4, 6, 7, 11, 12, 13, 14, 0}, 4); B = along(P, 4.4, True, sorted({c * 4 for c in (4, 6, 7, 11, 12, 13, 14)})); N = len(B); G = q['z2'] - m.base + .2; GF, FL, NF = 4.8, 3.7, 4; T = G + GF + NF * FL; GL = (1, 1, 1); W = (.76, .76, .74); TER = (.40, .165, .10)
    IN = lambda d: inset(B, d); g0, i1, e1, e2, s1 = IN(3.0), IN(.9), IN(.15), IN(-.55), IN(4.2); plinth(m, B, G); m.rough = .07; s = 0
    corner = {min(range(N), key=lambda i: math.dist(B[i], p[c])) for c in (4, 6, 7, 11, 12, 13, 14)}; mid = min(range(N), key=lambda i: math.dist(B[i], p[2]))
    for i in range(N):
        j = (i + 1) % N; a, b, n = B[i], B[j], nrm(B[i], B[j]); l = math.dist(a, b); front = p[0][0] >= B[i][0] and B[i][1] > p[4][1] - 4 and n[1] > .2; core = min((i - c) % N for c in corner) in (0,) or min((c - i) % N for c in corner) == 1; atr = abs(i - mid) < 2
        m.quad((a[0], G, a[1]), (b[0], G, b[1]), (g0[j][0], G, g0[j][1]), (g0[i][0], G, g0[i][1]), 'paving', PAVE, out=(0, 1, 0), fit=(1, 1), lod='nf'); m.wall(g0[i], g0[j], G, G + GF, 'shop' if i % 3 == 1 else 'lobby', GL, n, kind='lit', fit=(1, 1), lod='nf')
        m.quad((e1[i][0], G + GF, e1[i][1]), (e1[j][0], G + GF, e1[j][1]), (g0[j][0], G + GF, g0[j][1]), (g0[i][0], G + GF, g0[i][1]), 'soffit', W, out=(0, -1, 0), fit=(1, 1), lod='n')
        c = shift(a, n, -.5); m.post(*c, G, G + GF, .7, 'stone', STONE, (-n[1], n[0]), lod='nf')
        for f in range(NF):
            y = G + GF + f * FL; set_ = f == NF - 1
            if set_:
                m.wall(s1[i], s1[j], y, y + FL, 'office2' if (i + f) % 2 else 'office', GL, n, kind='lit', fit=(1, 1), lod='nf'); m.quad((e1[i][0], y + .02, e1[i][1]), (e1[j][0], y + .02, e1[j][1]), (s1[j][0], y + .02, s1[j][1]), (s1[i][0], y + .02, s1[i][1]), 'terrace', (.50, .48, .44), out=(0, 1, 0), fit=(1, 1), lod='nf'); rail(m, e1[i], e1[j], y + .45, n); m.wall(e1[i], e1[j], y - .5, y + .5, 'metal', W, n, lod='nf', scale=2); continue
            if core and not atr: m.wall(e1[i], e1[j], y - (.5 if f == 0 else 0), y + FL, 'stone', TER, n, lod='nf', scale=1.6); w0, w1 = [shift((a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t), n, -.10) for t in (.36, .64)]; m.wall(w0, w1, y + .7, y + FL - .5, 'office', GL, n, kind='lit', fit=(1, 1), lod='n', uv=[(0, 1), (.33, 1), (.33, 0), (0, 0)]); continue
            if atr: m.wall(e2[i], e2[j], y - (.5 if f == 0 else 0), y + FL, 'office2', GL, n, kind='lit', fit=(2, 1), lod='nf'); continue
            m.wall(i1[i], i1[j], y + .5, y + FL - .5, 'ribbon' if (i * 3 + f) % 4 else 'office', GL, n, kind='lit', fit=(1, 1), lod='nf')
            m.wall(e1[i], e1[j], y - .5, y + .5, 'metal', W, n, lod='nf', scale=2)
            m.quad((e1[i][0], y + .5, e1[i][1]), (e1[j][0], y + .5, e1[j][1]), (i1[j][0], y + .5, i1[j][1]), (i1[i][0], y + .5, i1[i][1]), 'plain', OFF, out=(0, 1, 0), fit=(1, 1), lod='n'); m.quad((e1[i][0], y + FL - .5, e1[i][1]), (e1[j][0], y + FL - .5, e1[j][1]), (i1[j][0], y + FL - .5, i1[j][1]), (i1[i][0], y + FL - .5, i1[i][1]), 'plain', OFF, out=(0, -1, 0), fit=(1, 1), lod='n')
            if front or i % 2 == 0: c = shift(a, n, -.42); m.post(*c, y + .5, y + FL - .5, .28, 'plain', (.50, .50, .49), (-n[1], n[0]), scale=2, lod='n')
            if front and f < NF - 1:                                                 # sun shades: a thin plate stands out over each band of windows
                m.quad((e2[i][0], y + FL - .95, e2[i][1]), (e2[j][0], y + FL - .95, e2[j][1]), (e1[j][0], y + FL - .95, e1[j][1]), (e1[i][0], y + FL - .95, e1[i][1]), 'plain', W, out=(0, 1, 0), fit=(1, 1), lod='n'); m.wall(e2[i], e2[j], y + FL - 1.07, y + FL - .95, 'plain', W, n, scale=2, lod='n')
        o0, o1 = IN(1.4)[i], IN(1.4)[j]; m.wall(o0, o1, T, T + .55, 'metal', W, n, lod='nf', scale=2); m.quad((o0[0], T, o0[1]), (o1[0], T, o1[1]), (s1[j][0], T, s1[j][1]), (s1[i][0], T, s1[i][1]), 'soffit', W, out=(0, -1, 0), fit=(1, 1), lod='n')
    m.flat(IN(1.4), T + .55, 'gravel', ROOF, lod='nf', g=8)
    for i in range(1, N, 6):
        c = IN(11)[i]; n = nrm(B[i], B[(i + 1) % N])
        if inside(IN(6), *c): (block(m, c, 8, 5, T + .55, 3.0, (-n[1], n[0]), 'plaster', OFF) if i % 4 == 1 else plant(m, *c, T + .55, 5, 2.6, 1.9, (-n[1], n[0])))
    a = [shift(B[mid + o], nrm(B[mid], B[mid + 1]), v) for o, v in ((-2, .2), (-2, 5.0), (3, 5.0), (3, .2))]; a = turnwise(a); m.flat(a, G + GF + .1, 'membrane', W, lod='nf'); m.flat(a, G + GF - .25, 'soffit', W, up=-1, lod='n'); [m.wall(a[i], a[(i + 1) % 4], G + GF - .25, G + GF + .1, 'plain', W, nrm(a[i], a[(i + 1) % 4]), lod='nf', scale=3) for i in range(4)]
    for o in (-1, 2): c = shift(B[mid + o], nrm(B[mid], B[mid + 1]), 4.4); m.post(*c, m.H(*c) - .3, G + GF - .2, .3, 'plain', STEEL, n=8, scale=4)
    steps(m, B[mid - 2], B[mid + 3], nrm(B[mid], B[mid + 1]), G)
    return m

# ------------------------------------------------------------------------------------------------ the house of the two chambers: white piers on a stone base
def parliament():
    q = M.house(-137, -270); m = start('parliament', -137, -270, 144.0); p = m.L(q['p']); assert area(p) > 0; B = along(p, 3.9, True, list(range(1, len(p)))); N = len(B); G = q['z2'] - m.base + .25; FL, NF = 3.7, 5; T = G + NF * FL; GL = (1, 1, 1); W = (.80, .785, .74); BR = (.27, .155, .095); IN = lambda d: inset(B, d); i1, o1, c1 = IN(.85), IN(-.35), IN(.3); plinth(m, B, G); n8 = [min(range(N), key=lambda i: math.dist(B[i], c)) for c in p]; m.rough = .1
    f = p.index(m.L(q['p'])[10])                                                    # the entrance: the side towards the loop of the drive
    fa, fb = n8[f], n8[(f + 1) % len(p)]; me = (fa + (fb if fb > fa else fb + N)) // 2; ent = {(me + o) % N for o in (-2, -1, 0, 1, 2)}
    for i in range(N):
        j = (i + 1) % N; a, b, n = B[i], B[j], nrm(B[i], B[j]); l = math.dist(a, b); t = (-n[1], n[0])
        for k in range(NF):
            y = G + k * FL; hall = i in ent and k < 3
            m.wall(i1[i], i1[j], y + (.0 if k == 0 or hall else 1.0), y + FL - (.0 if hall else .4), ('lobby' if hall else 'office' if (i + 2 * k) % 3 else 'office2'), GL, n, kind='lit', fit=(1, 1), lod='nf')
            if k and not hall: m.wall(IN(.6)[i], IN(.6)[j], y - .4, y + 1.0, 'plaster', BR if k < NF - 1 else (.34, .20, .13), n, lod='nf', scale=1.2); m.quad((IN(.6)[i][0], y + 1.0, IN(.6)[i][1]), (IN(.6)[j][0], y + 1, IN(.6)[j][1]), (i1[j][0], y + 1, i1[j][1]), (i1[i][0], y + 1, i1[i][1]), 'plain', OFF, out=(0, 1, 0), fit=(1, 1), lod='n')
        w = .27; f0, f1, r0, r1 = shift(shift(a, t, -w), n, .25), shift(shift(a, t, w), n, .25), shift(shift(a, t, -w), n, -.85), shift(shift(a, t, w), n, -.85)      # one pier: front and two sides
        for u0, u1, nn in ((f0, f1, n), (r0, f0, (-t[0], -t[1])), (f1, r1, t)): m.wall(u0, u1, G - .1, T, 'cream', W, nn, lod='nf' if nn is n else 'n', scale=1.2)
        m.wall(o1[i], o1[j], T, T + 1.25, 'cream', W, n, lod='nf', scale=1.2); m.quad((o1[i][0], T, o1[i][1]), (o1[j][0], T, o1[j][1]), (i1[j][0], T, i1[j][1]), (i1[i][0], T, i1[i][1]), 'plain', W, out=(0, -1, 0), fit=(1, 1), lod='n'); z = IN(.1); m.wall(z[i], z[j], T + .4, T + 1.25, 'plaster', OFF, (-n[0], -n[1]), lod='n', scale=1.5)
    m.flat(IN(.1), T + .4, 'gravel', ROOF, lod='nf', g=9)
    # the high middle part with the chambers, a lift tower and machines
    c = np.mean(p, 0); d = np.array(p[(f + 1) % len(p)]) - np.array(p[f]); d = d / np.linalg.norm(d); r = np.array((-d[1], d[0])); C = lambda x, y: tuple(c + d * x + r * y)
    for x0, x1, y0, y1, h in ((-30, 30, -13, 13, 5.4), (38, 47, -8, 8, 3.6), (-52, -44, -7, 7, 3.6)):
        e = turnwise([C(x0, y0), C(x1, y0), C(x1, y1), C(x0, y1)])
        if not all(inside(p, *k) for k in e): e = turnwise([C(x0 * .8, y0 * .6), C(x1 * .8, y0 * .6), C(x1 * .8, y1 * .6), C(x0 * .8, y1 * .6)])
        E = along(e, 4.2, True, [1, 2, 3]); big = h > 5
        for i in range(len(E)):
            a, b = E[i], E[(i + 1) % len(E)]; n = nrm(a, b); m.wall(a, b, T + .4, T + .4 + h, 'cream', W, n, lod='nf')
            if big: a1, b1 = [shift((a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t), n, .06) for t in (.1, .9)]; m.wall(a1, b1, T + 3.4, T + 5.0, 'louvre', (.20, .19, .18), n, fit=(1, 1), lod='nf')
        o = inset(E, -.7); m.flat(o, T + .9 + h, 'membrane', ROOF, lod='nf', scale=1.5); m.flat(o, T + .4 + h, 'plain', W, up=-1, lod='n', scale=2); [m.wall(o[i], o[(i + 1) % len(o)], T + .4 + h, T + .9 + h, 'plain', W, nrm(o[i], o[(i + 1) % len(o)]), lod='nf', scale=2) for i in range(len(o))]
    for x, y in ((-38, 8), (34, -9), (-36, -9)): plant(m, *C(x, y), T + .4, 5, 2.6, 1.9, tuple(d))
    # entrance: a flat roof on four tall posts, wide steps
    a, b = B[(me - 2) % N], B[(me + 3) % N]; n = nrm(a, b); e = turnwise([shift(a, n, .5), shift(a, n, 6.5), shift(b, n, 6.5), shift(b, n, .5)]); y = G + 2 * FL + 2.2; m.flat(e, y + .7, 'membrane', W, lod='nf'); m.flat(e, y, 'soffit', W, up=-1, lod='nf', scale=2); [m.wall(e[i], e[(i + 1) % 4], y, y + .7, 'cream', W, nrm(e[i], e[(i + 1) % 4]), lod='nf', scale=2) for i in range(4)]
    for k in range(4): t = .06 + .88 * k / 3; c_ = shift((a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t), n, 5.7); m.post(*c_, m.H(*c_) - .3, y, .9, 'cream', W, (-n[1], n[0]), lod='nf')
    a, b = shift(a, n, 6.4), shift(b, n, 6.4); e = turnwise([a, b, shift(b, n, -6.4), shift(a, n, -6.4)]); m.flat(e, G, 'paving', PAVE, lod='nf'); steps(m, a, b, n, G); z = nrm(b, shift(b, n, -6.4)); 
    for u, v in ((a, shift(a, n, -6.4)), (b, shift(b, n, -6.4))): w_ = nrm(u, v); w_ = w_ if np.dot(w_, np.array(u) - np.mean((a, b), 0)) > 0 else (-w_[0], -w_[1]); m.wall(u, v, min(m.H(*u), m.H(*v)) - .5, G, 'stone', STONE, w_, lod='nf')
    return m

# ------------------------------------------------------------------------------------------------ the national stadium and the arena beside it
# outlines of the open map (Overture / OpenStreetMap), corners from the middle; they lie outside the area that can be driven, on the far ground
STADIUM = [(50.2, -106.0), (21.8, -121.6), (-7.7, -125.1), (-30.5, -120.8), (-55.0, -107.9), (-71.1, -94.2), (-83.7, -73.5), (-91.2, -46.5), (-91.6, -12.1), (-89.0, 25.0), (-82.9, 54.8), (-70.3, 83.3), (-52.2, 104.8), (-29.4, 119.7), (-.2, 125.2), (28.1, 122.0), (58.8, 108.0), (76.2, 89.2), (90.3, 64.2), (95.5, 36.0), (89.8, -23.9), (83.6, -55.5), (71.0, -85.6)]
ARENA = [(67.6, 19.3), (69.0, 7.0), (64.5, -10.1), (54.0, -25.6), (40.2, -37.9), (26.1, -46.7), (7.7, -52.3), (-14.0, -55.6), (-35.6, -54.1), (-48.6, -48.5), (-59.5, -39.8), (-67.2, -26.6), (-68.7, -12.5), (-66.5, 2.1), (-59.1, 15.9), (-50.1, 27.4), (-37.2, 38.8), (-20.4, 47.4), (-.1, 54.3), (20.8, 55.8), (35.3, 53.5), (51.1, 45.5), (60.8, 35.1)]
def oval(P, n):                                                                     # n points round a smooth form of the outline
    P = turnwise(P); q = np.array(smooth(P, set()));                                # round off what the hand of the mapper left
    for _ in range(14): q = (np.roll(q, 1, 0) + q * 2 + np.roll(q, -1, 0)) / 4
    q = [tuple(p) for p in q]; o = along(q, sum(math.dist(q[i], q[i - 1]) for i in range(len(q))) / n); return o[:n] if len(o) >= n else o
def band_(m, A, ya, B, yb, tile, col, **o):                                          # a band between two rings of the same count
    n = len(A)
    for i in range(n): j = (i + 1) % n; w = nrm(A[i], A[j]); m.quad((A[i][0], ya, A[i][1]), (A[j][0], ya, A[j][1]), (B[j][0], yb, B[j][1]), (B[i][0], yb, B[i][1]), tile(i) if callable(tile) else tile, col, out=o.get('up') or (w[0], .2, w[1]), fit=(1, 1), **{k: v for k, v in o.items() if k != 'up'})
def stadium():
    X, Z = 1605, 26; m = start('stadium', X, Z, 160.0); SAND = (.50, .375, .215); FAB = (.74, .63, .46); m.far = 2.2; m.thin = .8; m.home = .8
    for lod, n in (('n', 72), ('f', 40)):
        P = oval(STADIUM, n); n = len(P); I = lambda d: inset(P, d) if d < 20 else [tuple(np.array(P[i]) * k) for i, k in enumerate([1 - d / np.linalg.norm(p) for p in P])]
        G, E, TP = 1.8, 7.6, 31.5; far = lod == 'f'
        # terrace round it with a wall down into the slope, columns, dark hall behind them
        T = inset(P, -11); band_(m, T, -9, T, G, 'stone', (.54, .44, .31), lod=lod); band_(m, T, G, I(9), G, 'paving', (.56, .51, .43), up=(0, 1, 0), lod=lod); band_(m, I(8), G, I(8), E, 'lobby', (.9, .9, .9), kind='lit', lod=lod)
        if not far:
            for i in range(n): p = I(2.4)[i]; w = nrm(P[i - 1], P[(i + 1) % n]); m.post(*p, G, E + .3, .9, 'plain', (.52, .46, .36), t=(-w[1], w[0]), scale=5)
            band_(m, I(1.2), E, I(8), E, 'soffit', (.42, .37, .29), up=(0, -1, 0), lod='n')
        band_(m, I(1.2), E, I(.2), (E + TP) / 2, 'perfo', SAND, lod=lod, glow=7); band_(m, I(.2), (E + TP) / 2, I(-.6), TP, 'perfo', SAND, lod=lod, glow=7); band_(m, I(1.15), E - .35, I(1.15), E, 'plain', (.40, .33, .23), lod='n') if not far else None
        # roof of cloth: every bay is a fold with a crest between two valleys, rounded at the outer edge, falling a little to the opening
        w = []
        S_ = [(-.6, TP, 0), (.2, TP + 1.9, .5), (4, TP + 3.7, .9), (24, TP + 4.6, 1.0), (43, TP + 3.0, .7)] if not far else [(-.6, TP, 0), (4, TP + 3.6, .5), (43, TP + 3.2, .5)]
        R_ = [I(d) for d, _, _ in S_]; mid = lambda a, b: ((a[0] + b[0]) / 2, (a[1] + b[1]) / 2)
        for i in range(n):
            j = (i + 1) % n
            for k in range(len(S_) - 1):
                (d0, h0, c0), (d1, h1, c1) = S_[k], S_[k + 1]; a, b, c, d = R_[k][i], R_[k][j], R_[k + 1][j], R_[k + 1][i]; V = lambda p, y: (p[0], y, p[1])
                if far: m.quad(V(a, h0), V(b, h0), V(c, h1), V(d, h1), 'fabric', FAB, out=(0, 1, 0), fit=(1, 1), lod='f'); continue
                e, f = mid(a, b), mid(c, d); m.quad(V(a, h0), V(e, h0 + c0), V(f, h1 + c1), V(d, h1), 'fabric', FAB, out=(0, 1, 0), fit=(1, 1), uv=[(0, 1), (.5, 1), (.5, 0), (0, 0)]); m.quad(V(e, h0 + c0), V(b, h0), V(c, h1), V(f, h1 + c1), 'fabric', FAB, out=(0, 1, 0), fit=(1, 1), uv=[(.5, 1), (1, 1), (1, 0), (.5, 0)])
        O = R_[-1]; W = I(44); m2 = lambda t: tuple(np.array(P[t[0]]) * t[1])
        band_(m, O, S_[-1][1] - 2.2, O, S_[-1][1] + .1, 'plain', (.44, .39, .30), lod=lod)
        if True:                                                                    # inside: two tiers of seats, the track and the field
            Q = [tuple(np.array(p) * .97) for p in I(50)]; band_(m, I(16), 27, Q, 5, 'louvre', (.13, .15, .19), up=(0, 1, 0), lod=lod); m.flat(turnwise([(-47, -88), (47, -88), (47, 88), (-47, 88)]), 4.0, 'plain', (.36, .13, .08), scale=60, lod=lod, g=200); m.quad((-34, 4.2, 57), (34, 4.2, 57), (34, 4.2, -57), (-34, 4.2, -57), 'pitch', (.14, .20, .06), out=(0, 1, 0), fit=(1, 1), uv=[(.2, .78), (.8, .78), (.8, .22), (.2, .22)], lod=lod)
    # the training track beside it, on a bank of its own
    c = turnwise([(136, -65), (233, -65), (233, 106), (136, 106)]); y = .9; m.quad((c[0][0], y, c[0][1]), (c[1][0], y, c[1][1]), (c[2][0], y, c[2][1]), (c[3][0], y, c[3][1]), 'pitch', (.26, .20, .11), out=(0, 1, 0), fit=(1, 1), lod='nf'); [m.wall(c[i], c[(i + 1) % 4], -9, y, 'grass', (.20, .19, .085), nrm(c[i], c[(i + 1) % 4]), lod='nf', fit=(6, 1)) for i in range(4)]
    return m
def arena():
    X, Z = 1738, -179; m = start('arena', X, Z, 160.0); CR, BR = (.62, .55, .43), (.235, .165, .115); m.thin = .8; m.home = .85; m.far = 1.8; G, D = 1.4, 7.6
    for lod, n in (('n', 64), ('f', 36)):
        P = oval(ARENA, n); n = len(P); far = lod == 'f'; S = lambda k: [(p[0] * k, p[1] * k) for p in P]; I = lambda d: inset(P, d); door = [i for i in range(n) if math.atan2(P[i][1], P[i][0]) > 2.35 or math.atan2(P[i][1], P[i][0]) < -2.9]   # the entrance: towards the stadium, our reading
        T = inset(P, -7); band_(m, T, -9, T, G, 'stone', (.56, .47, .34), lod=lod); band_(m, T, G, I(9), G, 'paving', (.60, .56, .49), up=(0, 1, 0), lod=lod)
        # ground floor behind columns, glass at the entrance; over it the open terrace with a railing
        J = I(6)
        for i in range(n):
            j = (i + 1) % n; w = nrm(P[i], P[j]); k = i in door
            m.wall(J[i], J[j], G, D - .9, 'shop' if k and i % 3 == 1 else 'lobby' if k or i % 4 == 2 else 'cream', (1, 1, 1) if k or i % 4 == 2 else (.60, .47, .28), w, kind='lit' if k or i % 4 == 2 else 'baked', fit=(1, 1), lod=lod, glow=1 if k or i % 4 == 2 else 0)
            if not far and i % 2 == 0: w = nrm(P[i - 1], P[(i + 1) % n]); m.post(*I(1.2)[i], G, D - .9, .95, 'plain', CR, n=8, scale=5)
        band_(m, P, D - 1.0, P, D + .25, 'plain', CR, lod=lod); band_(m, P, D + .1, S(.80), D + .1, 'terrace', (.52, .47, .39), up=(0, 1, 0), lod=lod)
        if not far: band_(m, P, D - .95, J, D - .95, 'soffit', (.60, .54, .42), up=(0, -1, 0), lod='n', glow=1); band_(m, I(.3), D + .2, I(.3), D + 1.25, 'plain', (.30, .42, .44), kind='glass', lod='n')
        # the hall: a ring of glass, over it the brown lattice that leans outwards, a flat light roof
        band_(m, S(.835), D, S(.845), 14.6, 'ribbon' if far else 'office2', (.95, 1, 1.05), kind='lit', lod=lod, glow=1); lat = lambda i: 'lattice0' if i % 4 < 2 else 'lattice1'; A, B = S(.875), S(.925)
        for i in range(n):
            j = (i + 1) % n; w = nrm(A[i], A[j]); q = i // 2 % 5 in (1, 3); h = i % 2 / 2
            m.quad((A[i][0], 13.9, A[i][1]), (A[j][0], 13.9, A[j][1]), (B[j][0], 24.2, B[j][1]), (B[i][0], 24.2, B[i][1]), 'lattice0' if q else 'lattice1', BR, out=(w[0], 0, w[1]), fit=(1, 1), uv=[(h, 1), (h + .5, 1), (h + .5, 0), (h, 0)], lod=lod, glow=7)
        if not far: band_(m, S(.845), 14.2, A, 13.9, 'plain', (.16, .13, .11), up=(0, -1, 0), lod='n')
        band_(m, S(.927), 24.1, S(.935), 24.9, 'plain', (.12, .10, .09), lod=lod); band_(m, S(.935), 24.9, S(.60), 26.2, 'fabric', (.70, .62, .49), up=(0, 1, 0), lod=lod); C = S(.60); m.flat(turnwise(C), 26.2, 'fabric', (.70, .62, .49), lod=lod, g=30 if far else 24)
    return m

# ------------------------------------------------------------------------------------------------ the hill of the city centre, seen from far away
def city():
    """x -4500: four kilometres to the west, outside every map file of the game. Heights of the hill after the free height model Copernicus GLO-30 (metres over the zero of the map);
    the buildings are invented, only the slim glass tower follows a photograph. One draw call, no light of its own from the ray caster: faces are shaded by hand."""
    m = Model('city'); m.c = (-4520, -700); m.base = 0; m.H = lambda a, b: 0; r = np.random.default_rng(5); ZS, HS = [-1700, -1230, -900, -600, -300, 0, 300, 600, 900], [100, 170, 182, 196, 199, 198, 190, 185, 180]
    m.hand = True; m.thin = 0; lo = lambda z: float(np.interp(z - 700, ZS, HS))
    def house(x, z, w, d, h, tile='city', col=(.60, .57, .52), k=1.0):
        y = lo(z) * (1 - max(0, x - 60) * .0014) - 14; q = [(x - w / 2, z - d / 2), (x + w / 2, z - d / 2), (x + w / 2, z + d / 2), (x - w / 2, z + d / 2)]
        for i in (0, 1, 2): n = nrm(q[i], q[i + 1]); f = 1.0 if i == 1 else .72 if i == 0 else 1.15; m.wall(q[i], q[i + 1], y, y + 14 + h, tile, tuple(v * f * k for v in col), n, fit=(max(1, round(w / 34)) if i != 1 else max(1, round(d / 34)), max(1, round(h / 32))), lod='nf', glow=8)
        m.flat(q, y + 14 + h, 'plain', tuple(v * 1.15 for v in col), scale=60, lod='nf'); return y + 14 + h
    PAL = [(.66, .64, .60), (.60, .52, .38), (.70, .69, .67), (.48, .44, .40), (.58, .38, .22), (.40, .46, .50)]
    zs = np.linspace(-1080, 1500, 33); hr = [lo(z) + float(r.uniform(-9, 9)) for z in zs]                  # its slope towards us, two rows
    for i in range(32):
        for x0, k0, x1, k1, c in ((60, 1, 330, .62, (.150, .190, .095)), (330, .62, 900, .1, (.175, .200, .105))):
            v = float(r.uniform(.92, 1.08)); m.quad((x1, hr[i] * k1, zs[i]), (x1, hr[i + 1] * k1, zs[i + 1]), (x0, hr[i + 1] * k0, zs[i + 1]), (x0, hr[i] * k0, zs[i]), 'hedge', tuple(q * v for q in c), out=(1, .3, 0), fit=(1, 1), lod='nf')
    for i in range(62): z = float(r.normal(0, 1) * 420 - 60) if i < 44 else float(r.uniform(-900, 1150)); c = PAL[int(r.integers(6))]; near = math.exp(-(z / 420) ** 2); house(float(r.uniform(-130, 230)), z, float(r.uniform(16, 44)), float(r.uniform(18, 52)), float(r.uniform(9, 20) + near * r.uniform(2, 40)), col=c)
    # the tall one: a slim curved tower of glass with a white spine, a cut top and a mast
    x, z = 20, -60; y = lo(z) - 14; h = 92; n = 10; q = [(x + 13 * math.cos(-i / n * 6.283), z + 17 * math.sin(-i / n * 6.283)) for i in range(n)]; q = turnwise(q); top = lambda p: y + 14 + h + (p[1] - z) * .30
    for i in range(n):
        a, b = q[i], q[(i + 1) % n]; w = nrm(a, b); f = .75 + .35 * max(0, w[0] * .4 + w[1] * .6)
        m.quad((a[0], y, a[1]), (b[0], y, b[1]), (b[0], top(b), b[1]), (a[0], top(a), a[1]), 'ribbon', tuple(v * f for v in (.24, .37, .46)), out=(w[0], 0, w[1]), fit=(1, 4), lod='nf', glow=8)
    for i in range(1, n - 1): a, b, c = q[0], q[i], q[i + 1]; m.tri((a[0], top(a), a[1]), (b[0], top(b), b[1]), (c[0], top(c), c[1]), 'plain', (.5, .55, .58), out=(0, 1, 0), lod='nf')
    m.box((x + 9, y, z - 19), (x + 15, y + 14 + h + 10, z - 13), 'plain', (.72, .72, .71), 'd', lod='nf', scale=60, fit=(1, 1)); m.post(x, z + 4, y + h, y + 14 + h + 34, 1.6, 'plain', (.5, .5, .5), n=3, scale=60, lod='nf')
    house(-10, 60, 34, 60, 34, col=(.62, .66, .68)); house(30, -190, 30, 70, 26, col=(.70, .69, .66)); return m

NAMES = dict(kcc=kcc, radisson=radisson, garden=garden, kbc=kbc, heights=heights, parliament=parliament, stadium=stadium, arena=arena, city=city)
if __name__ == '__main__':
    n = sys.argv[1]; m = NAMES[n](); print(n, 'middle', m.c, 'base', m.base, 'pieces', sum('n' in q[8] for q in m.Q), sum('f' in q[8] for q in m.Q)); m.light(m.H, 190, 9) if n in ('stadium', 'arena') else m.light(m.H); m.write()
