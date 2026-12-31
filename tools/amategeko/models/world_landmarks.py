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
    nn = [nrm(B[i], B[(i + 1) % N]) for i in range(N)]; IN = lambda d: inset(B, d); g0, i1, i2, c1 = IN(3.4), IN(.95), IN(.25), IN(17); GLASS = (1.0, 1.0, 1.0); m.rough = .09
    plinth(m, B, G, 'sand', (.60, .55, .47)); apron(m, along(P, 7, True, sorted(n8)), 2.4); s = 0
    for i in range(N):
        a, b, n = B[i], B[(i + 1) % N], nn[i]; j = (i + 1) % N; l = math.dist(a, b)
        m.quad((B[i][0], G, B[i][1]), (B[j][0], G, B[j][1]), (g0[j][0], G, g0[j][1]), (g0[i][0], G, g0[i][1]), 'paving', PAVE, out=(0, 1, 0), lod='nf', fit=(1, 1))
        m.wall(g0[i], g0[j], G, G + GF, 'store' if i % 7 == 3 else 'hall', GLASS, n, kind='lit', fit=(1, 1), lod='nf')
        m.quad((B[i][0], G + GF, B[i][1]), (B[j][0], G + GF, B[j][1]), (g0[j][0], G + GF, g0[j][1]), (g0[i][0], G + GF, g0[i][1]), 'soffit', WHITE, out=(0, -1, 0), fit=(1, 1), lod='n')
        if i % 2 == 0: c = shift(a, n, -.55); m.post(*c, G, G + GF, .62, 'cream', WHITE, n=8, scale=1.2)
        for f in range(NF + 1):
            y = G + GF + f * FL; h = .42 if f else .75
            m.wall(i2[i], i2[j], y - h * .4, y + h * .6, 'metal', WHITE, n, lod='n', scale=2)
            if f < NF:
                m.quad((i2[i][0], y + h * .6, i2[i][1]), (i2[j][0], y + h * .6, i2[j][1]), (i1[j][0], y + h * .6, i1[j][1]), (i1[i][0], y + h * .6, i1[i][1]), 'plain', OFF, out=(0, 1, 0), fit=(1, 1), lod='n')
                m.wall(i1[i], i1[j], y + .2, y + FL - .15, 'guest', tuple(rnd.choice((1., .9, .74)) * v for v in (1, .97, .93)), n, kind='lit', fit=(1, 1), lod='n')
                if i % 2 == 0 and f % 2 == 0: b2 = B[(i + 2) % N] if i + 1 < N else b; v = int(2.99 * (.5 + .5 * math.sin(s * .03 + f))); y1 = y + FL * (2 if f + 1 < NF else 1); m.wall(B[i], b2, y, y1, f'veil{v}', (.53, .395, .30), nrm(B[i], b2), lod='f', fit=(1, 1), glow=6 * (rnd.random() < .7), uv=[(0, 1), (1, 1), (1, 0), (0, 0)] if f + 1 < NF else [(0, 1), (1, 1), (1, .5), (0, .5)])   # far away: a painted strip for two bays and two floors
        m.wall(i2[i], i2[j], T, T + .8, 'metal', WHITE, n, lod='nf', scale=2)
        # the fins: narrow blades across the wall over all floors, one strip of the picture 'fins' each; from the front one looks between them, from the side they close up
        k = max(4, round(l / .50)); y0 = G + GF - .25; y1 = T + .55
        for e in range(k):
            if rnd.random() < .04: continue
            u = (e + .5 + rnd.uniform(-.22, .22)) / k; x, z = B[i][0] + (B[j][0] - B[i][0]) * u, B[i][1] + (B[j][1] - B[i][1]) * u; th = .80 + .22 * math.sin(s * .045 + 1) + rnd.uniform(-.25, .25); t = (-n[1] * math.cos(th) + n[0] * math.sin(th), n[0] * math.cos(th) + n[1] * math.sin(th)); w = rnd.uniform(.14, .18)
            sp = int(rnd.integers(32)); u0, u1 = (sp + .3) / 32, (sp + .7) / 32; m.quad((x - t[0] * w, y0, z - t[1] * w), (x + t[0] * w, y0, z + t[1] * w), (x + t[0] * w, y1, z + t[1] * w), (x - t[0] * w, y1, z - t[1] * w), 'fins3', (.78, .53, .40), n=np.array((n[0], 0, n[1])), fit=(1, 1), uv=[(u0, 1), (u1, 1), (u1, 0), (u0, 0)], glow=6)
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
    # the doors of the hotel behind the arches: a flat white slab on two posts, pots; beds and a low hedge towards the roundabout
    e = min(range(N), key=lambda i: math.dist(B[i], (41, -20))); a, b, n = B[e], B[(e + 1) % N], nn[e]; c = turnwise([shift(a, n, .1), shift(b, n, .1), shift(b, n, 3.4), shift(a, n, 3.4)]); m.flat(c, G + 3.3, 'membrane', WHITE, lod='nf'); m.flat(c, G + 3.05, 'soffit', (.92, .90, .84), up=-1, lod='n'); [m.wall(c[i], c[(i + 1) % 4], G + 3.05, G + 3.3, 'plain', WHITE, nrm(c[i], c[(i + 1) % 4]), scale=3, lod='nf') for i in range(4)]
    for v in (a, b): v = shift(v, n, 3.1); m.post(*v, m.D(*v) - .3, G + 3.1, .18, 'plain', STEEL, n=8, scale=4)
    for lo, hi in ((9 * 8, 12 * 8), (12 * 8, 13 * 8 + 14)):
        L = [P[i % len(P)] for i in range(lo + 3, hi - 3)]; L = along(L, 5, False); bed(m, [shift(L[i], nrm(L[max(0, i - 1)], L[min(len(L) - 1, i + 1)]), 4.6) for i in range(len(L))], 1.5, tile='bloom' if lo > 80 else 'leaf', col=(.17, .20, .06) if lo > 80 else (.085, .13, .04))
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

# ---- things at the height of the eye, used round every house here
def sign(m, a, b, y0, y1, n, k, lod='nf'):                                            # one of the common words of the sheet (SIGNS), a board with a rim
    c, r = k % 2, k // 2; m.wall(a, b, y0, y1, 'signs', (.17, .16, .15), n, fit=(1, 1), uv=[(c * .5 + .5, (r + 1) * .25), (c * .5, (r + 1) * .25), (c * .5, r * .25), (c * .5 + .5, r * .25)], lod=lod, glow=3)
    a1, b1 = shift(a, n, -.18), shift(b, n, -.18); m.quad((a[0], y1, a[1]), (b[0], y1, b[1]), (b1[0], y1, b1[1]), (a1[0], y1, a1[1]), 'plain', DARK, out=(0, 1, 0), fit=(1, 1), lod='n')
def apron(m, P, w, tile='slab', col=(.52, .50, .46), up=.06, lod='nf'):               # a paved strip on the ground round a wall; its corners are dark where the wall takes the light
    I, O = inset(P, -.02), inset(P, -w); D = lambda p: m.D(*p) + up
    for i in range(len(P)):
        j = (i + 1) % len(P); a, b, c, d = I[i], I[j], O[j], O[i]; h = [tuple((p[k] + q[k]) / 2 for k in (0, 1)) for p, q in ((a, d), (b, c))]
        for q in ((a, b, h[1], h[0]), (h[0], h[1], c, d)): m.quad(*[(p[0], D(p), p[1]) for p in q], tile, col, out=(0, 1, 0), fit=(1, 1), lod=lod)
        m.wall(d, c, min(D(d), D(c)) - .3, max(D(d), D(c)), 'plain', col, nrm(P[i], P[j]), fit=(1, 1), lod='n')
def bed(m, L, w, h=.42, tile='bloom', col=(.17, .20, .06), step=2.4, rim=(.55, .53, .49), top=.42, lod='nf'):  # a planted bed in a low stone rim along a line
    L = along(L, step, False, list(range(1, len(L) - 1))); N = [];
    for i in range(len(L)): a, b = L[max(0, i - 1)], L[min(len(L) - 1, i + 1)]; N.append(nrm(a, b))
    Y = [m.D(*p) for p in L]; S = lambda i, d: shift(L[i], N[i], d)
    for i in range(len(L) - 1):
        for sg in (-1, 1):
            a, b, a1, b1 = S(i, sg * w / 2), S(i + 1, sg * w / 2), S(i, sg * (w / 2 - .14)), S(i + 1, sg * (w / 2 - .14)); n = (N[i][0] * sg, N[i][1] * sg); m.quad((a[0], Y[i] - .3, a[1]), (b[0], Y[i + 1] - .3, b[1]), (b[0], Y[i + 1] + h, b[1]), (a[0], Y[i] + h, a[1]), 'plain', rim, out=(n[0], 0, n[1]), fit=(1, 1), lod=lod)
            m.quad((a[0], Y[i] + h, a[1]), (b[0], Y[i + 1] + h, b[1]), (b1[0], Y[i + 1] + h, b1[1]), (a1[0], Y[i] + h, a1[1]), 'plain', rim, out=(0, 1, 0), fit=(1, 1), lod='n')
            c, d = L[i], L[i + 1]; t = top * (1 + .10 * math.sin(i * 1.3)); u = top * (1 + .10 * math.sin((i + 1) * 1.3)); m.quad((a1[0], Y[i] + h - .05, a1[1]), (b1[0], Y[i + 1] + h - .05, b1[1]), (d[0], Y[i + 1] + h + u, d[1]), (c[0], Y[i] + h + t, c[1]), tile, col, out=(n[0], 1, n[1]), fit=(1, 1), lod=lod, uv=[(0, .5 + sg * .5), (1, .5 + sg * .5), (1, .5 + sg * (.5 - w / 3.2)), (0, .5 + sg * (.5 - w / 3.2))])
STROKE = dict(C=[(.62, .84, .44, 1), (.44, 1, .18, 1), (.18, 1, 0, .8), (0, .8, 0, .2), (0, .2, .18, 0), (.18, 0, .44, 0), (.44, 0, .62, .16)], O=[(.18, 1, .46, 1), (.46, 1, .64, .8), (.64, .8, .64, .2), (.64, .2, .46, 0), (.46, 0, .18, 0), (.18, 0, 0, .2), (0, .2, 0, .8), (0, .8, .18, 1)],
    N=[(0, 0, 0, 1), (0, 1, .6, 0), (.6, 0, .6, 1)], V=[(0, 1, .32, 0), (.32, 0, .64, 1)], E=[(0, 0, 0, 1), (0, 1, .54, 1), (0, .52, .46, .52), (0, 0, .54, 0)], T=[(0, 1, .62, 1), (.31, 0, .31, 1)], I=[(0, 0, 0, 1)], R=[(0, 0, 0, 1), (0, 1, .42, 1), (.42, 1, .58, .86), (.58, .86, .58, .66), (.58, .66, .42, .5), (.42, .5, 0, .5), (.30, .5, .60, 0)])
def word(m, text, a, t, n, y, h, col, th=.15, deep=.16):                              # raised letters on a wall: a the lower left corner seen from the front, t to the right, n outwards
    x = 0
    for ch in text:
        if ch == ' ': x += .55; continue
        for x0, y0, x1, y1 in STROKE[ch]:
            d = np.array((x1 - x0, y1 - y0), 'f8'); d /= np.linalg.norm(d); r = np.array((-d[1], d[0])) * th / 2; e = d * th * .42; p, q = np.array((x0, y0)) - e, np.array((x1, y1)) + e; F = lambda v, o: (a[0] + t[0] * (x + v[0]) * h + n[0] * o, y + v[1] * h, a[1] + t[1] * (x + v[0]) * h + n[1] * o)
            m.quad(F(p - r, deep), F(q - r, deep), F(q + r, deep), F(p + r, deep), 'plain', col, out=(n[0], 0, n[1]), fit=(1, 1), lod='nf', shade=False); [m.quad(F(p + r * s, deep), F(q + r * s, deep), F(q + r * s, 0), F(p + r * s, 0), 'plain', col, out=(t[0] * r[0] * s, r[1] * s, t[1] * r[0] * s), fit=(1, 1), lod='n', shade=False) for s in (-1, 1)]
        x += max(s[2] for s in STROKE[ch]) + .30 if ch != 'I' else .30
    return x * h
def flag(m, x, z, h, col, k):                                                     # a white pole with a plain cloth of one colour: no flag of a country or a company
    y = m.D(x, z); m.post(x, z, y - .2, y + h, .13, 'plain', (.80, .80, .79), n=5, lod='n', fit=(1, 1)); m.post(x, z, y, y + .3, .5, 'plain', PAVE, lod='n', fit=(1, 1)); a = -.5 + .5 * math.sin(k * 1.7); t, r = (math.cos(a), math.sin(a)), (-math.sin(a), math.cos(a)); P = [(x + t[0] * u * 1.75 + r[0] * .16 * math.sin(u * 5 + k), z + t[1] * u * 1.75 + r[1] * .16 * math.sin(u * 5 + k), -.30 * u * u) for u in (0, .34, .67, 1)]
    for i in range(3): p, q = P[i], P[i + 1]; m.quad((p[0], y + h - 1.3 + p[2], p[1]), (q[0], y + h - 1.3 + q[2], q[1]), (q[0], y + h - .1 + q[2], q[1]), (p[0], y + h - .1 + p[2], p[1]), 'cloth', col, out=(r[0], .2, r[1]), fit=(1, 1), uv=[(i / 3, 1), (i / 3 + .33, 1), (i / 3 + .33, 0), (i / 3, 0)], lod='nf')
def parasol(m, x, z, y, col, r=1.5):
    m.post(x, z, y, y + 2.5, .06, 'plain', STEEL, lod='n', fit=(1, 1)); c = [(x + r * math.cos(-i * math.pi / 3), z + r * math.sin(-i * math.pi / 3)) for i in range(6)]
    for i in range(6): a, b = c[i], c[(i + 1) % 6]; m.tri((a[0], y + 2.1, a[1]), (b[0], y + 2.1, b[1]), (x, y + 2.7, z), 'cloth', col, out=((a[0] + b[0]) / 2 - x, 1, (a[1] + b[1]) / 2 - z), fit=(1, 1), lod='nf')
    m.post(x, z, y + .70, y + .76, 1.0, 'plain', WHITE, n=6, lod='n', fit=(1, 1)); m.flat([(x + .5 * math.cos(-i * math.pi / 3), z + .5 * math.sin(-i * math.pi / 3)) for i in range(6)], y + .76, 'plain', WHITE, lod='n')
def bollard(m, x, z): y = m.D(x, z); m.post(x, z, y - .1, y + .75, .16, 'plain', (.70, .70, .69), n=6, lod='n', fit=(1, 1)); m.post(x, z, y + .62, y + .70, .18, 'plain', (.95, .80, .5), n=6, lod='n', fit=(1, 1), glow=1)

# ------------------------------------------------------------------------------------------------ the convention centre: a low hall of pale stone, and the dome above everything
def kcc():
    q = M.house(-600, 0); d = M.house(-678, -17); X, Z = -639, -9; m = start('kcc', X, Z, 134.0); P = turnwise(m.L(q['p'])); D = m.L(d['p']); G = q['z2'] - m.base + .2; cx, cz = sum(p[0] for p in D) / len(D), sum(p[1] for p in D) / len(D); R = math.sqrt(area(turnwise(D)) / math.pi); print('dome', cx, cz, R, 'floor', G)
    k = min(range(4), key=lambda i: P[i][0] * 1 + P[i][1] * .2); P = P[k:] + P[:k]; TW, RF = G + 2.5, G + 4.9; m.rough = .08; m.home = .85; m.thin = .2; GL = (1, 1, 1); SAND = (.74, .62, .47); PLATE = (.085, .090, .10)
    e = [np.array(P[(i + 1) % 4]) - np.array(P[i]) for i in range(4)]; lg = max(range(4), key=lambda i: np.linalg.norm(e[i])); t = e[lg] / np.linalg.norm(e[lg]); t = t if t[0] > 0 else -t; r = np.array((-t[1], t[0])); C = lambda a, b: (t[0] * a + r[0] * b, t[1] * a + r[1] * b)
    apron(m, along(P, 9.6, True, [1, 2, 3]), 2.6)
    for i in range(4):
        a, b = P[i], P[(i + 1) % 4]; n = nrm(a, b); L = math.dist(a, b); k = round(L / 4.8); tt = (-n[1], n[0]); pt = lambda u, d_=0: shift((a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u), n, d_); west, north, south = n[0] < -.8, n[1] < -.8, n[1] > .8
        for j in range(k):
            u0, u1 = j / k, (j + 1) / k; p0, p1 = pt(u0), pt(u1); g = max(m.D(*p0), m.D(*p1)); s = (j if north else k - 1 - j) if (north or south) else 0      # s: number of the bay from the west
            glass = west or (north and s < 6) or (north and s > 25 and s % 8 in (2, 3, 4)) or (south and s % 8 in (1, 2, 3, 4)) ; lo = min(m.H(*p0), m.H(*p1)) - .6; base = g + .22
            if glass:                                                               # a high glazed foyer: two floors at the west end, one beside the stone
                m.wall(p0, p1, lo, base, 'plain', (.40, .39, .37), n, lod='nf', fit=(1, 1)); top = TW - .55; F = 2 if top - base > 5.4 else 1; f = (top - base) / F
                for h in range(F): m.wall(pt(u0, -.5), pt(u1, -.5), base + h * f, base + (h + 1) * f, 'hall', GL, n, kind='lit', fit=(1, 1), lod='nf')
                if F == 2: m.wall(pt(u0, -.25), pt(u1, -.25), base + f - .22, base + f + .16, 'plain', WHITE, n, fit=(1, 1), lod='nf')
                m.quad((p0[0], base, p0[1]), (p1[0], base, p1[1]), (pt(u1, -.5)[0], base, pt(u1, -.5)[1]), (pt(u0, -.5)[0], base, pt(u0, -.5)[1]), 'plain', PAVE, out=(0, 1, 0), fit=(1, 1), lod='n')
                m.wall(pt(u0, .35), pt(u1, .35), top, TW + .1, 'clad', (.78, .78, .76), n, lod='nf', fit=(1, 1), uv=[(0, .2), (1, .2), (1, 0), (0, 0)]); m.quad((pt(u0, .35)[0], top, pt(u0, .35)[1]), (pt(u1, .35)[0], top, pt(u1, .35)[1]), (pt(u1, -.5)[0], top, pt(u1, -.5)[1]), (pt(u0, -.5)[0], top, pt(u0, -.5)[1]), 'plain', WHITE, out=(0, -1, 0), fit=(1, 1), lod='n')
                m.post(*pt(u0, .02), base - .1, top, .26, 'plain', WHITE, n=8, fit=(1, 1), lod='n')
            else:
                m.wall(p0, p1, lo, TW, 'sand', SAND, n, lod='nf', glow=6 if north and s < 26 else 0); m.wall(shift(p0, n, .07), shift(p1, n, .07), TW, TW + .22, 'plain', (.70, .66, .58), n, fit=(1, 1), lod='nf')
                if not north and not south and j % 3 == 1: c0, c1 = pt(u0 + .1 / k, .05), pt(u1 - .1 / k, .05); m.wall(c0, c1, g + .05, g + 3.0, 'louvre', (.33, .34, .35), n, fit=(1, 1), lod='nf')
            q0, q1 = pt(u0, .07 if not glass else .35), pt(u1, .07 if not glass else .35); y = TW + (.22 if not glass else .1); m.quad((q0[0], y, q0[1]), (q1[0], y, q1[1]), (pt(u1, -.6)[0], y, pt(u1, -.6)[1]), (pt(u0, -.6)[0], y, pt(u0, -.6)[1]), 'plain', (.66, .64, .60), out=(0, 1, 0), fit=(1, 1), lod='n')
            if west or (north and s < 6): rail(m, pt(u0, -.1), pt(u1, -.1), TW + .1, n)
        if north:                                                                   # the words of the wall, a bed of flowers at its foot
            tr = (-t[0], -t[1]); o = pt(60.5 / L, .02); word(m, 'CONVENTION CENTRE', o, tr, n, TW - 2.45, 1.6, (.070, .066, .062)); bed(m, [pt(6.6 / k, 3.6), pt(25.4 / k, 3.6)], 1.7); bed(m, [pt(30.5 / k, 3.4), pt(33.4 / k, 3.4)], 1.5, tile='leaf', col=(.10, .15, .05))
    # the terrace over the glazed west end, paved, with parasols and pots; behind it the dark flat roof on a dark band of glass set far back
    W0 = 17.0; A_ = [P[0], P[1], P[2], P[3]]; dW = lambda p, q, d_: tuple(np.array(p) + (np.array(q) - np.array(p)) / math.dist(p, q) * d_); a0, a1 = dW(P[0], P[3], W0), dW(P[1], P[2], W0); m.flat([P[0], P[1], a1, a0], TW + .06, 'slab', (.62, .60, .56), lod='nf')
    Q = turnwise([a1, P[2], P[3], a0]); I2, PL = inset(Q, 2.7), inset(Q, -1.1)
    for i in range(4):
        a, b = I2[i], I2[(i + 1) % 4]; n = nrm(a, b); k = max(1, round(math.dist(a, b) / 4.6)); pt = lambda u, d_=0: shift((a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u), n, d_)
        for j in range(k): m.wall(pt(j / k), pt((j + 1) / k), TW + .05, RF, 'hall', GL, n, kind='lit', fit=(1, 1), lod='nf', uv=[(0, .80), (1, .80), (1, .22), (0, .22)]); m.post(*pt(j / k, 2.0), TW + .1, RF, .17, 'plain', WHITE, n=6, fit=(1, 1), lod='n') if i != 1 else None
        a, b = PL[i], PL[(i + 1) % 4]; m.wall(a, b, RF, RF + .55, 'metal', PLATE, n, lod='nf', scale=3); m.wall(shift(a, n, -.12), shift(b, n, -.12), RF - .08, RF, 'plain', (.80, .78, .72), n, scale=3, lod='n', glow=1)
    m.flat(Q, TW + .05, 'slab', (.50, .48, .45), lod='n', g=14); m.flat(PL, RF, 'soffit', (.70, .69, .66), up=-1, lod='n', g=9); m.flat(PL, RF + .55, 'gravel', (.105, .108, .112), g=16, lod='nf')
    for a in range(-66, -24, 9): p = C(-93, a * .8 + 16); parasol(m, p[0], p[1], TW + .06, (.80, .76, .66)) if inside([P[0], P[1], a1, a0], *p) else None
    # low machines far back on the dark roof; nothing there that could hide the dome
    for a, b, w_, d_ in ((30, 6, 9, 4), (46, -10, 6, 3.2), (60, 14, 8, 3.6), (76, -4, 6, 3.2)): plant(m, *C(a, b), RF + .55, w_, d_, 1.7, tuple(t))
    # porch towards the drop-off in the west: a thin white slab on slim posts, light under it
    w0 = min(range(4), key=lambda i: P[i][0] + P[(i + 1) % 4][0]); a, b = P[w0], P[(w0 + 1) % 4]; n = nrm(a, b); L = math.dist(a, b); pt = lambda u, d_=0: shift((a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u), n, d_); s0, s1 = sorted(min(.92, max(.06, abs(v - a[1]) / abs(b[1] - a[1]))) for v in (-30, 12)); y = min(TW - .9, max(m.D(*pt(s0)), m.D(*pt(s1))) + 4.2)
    c = turnwise([pt(s0, .2), pt(s0, 3.6), pt(s1, 3.6), pt(s1, .2)]); m.flat(c, y + .34, 'membrane', WHITE, lod='nf', scale=2); m.flat(c, y, 'soffit', (.92, .90, .84), up=-1, lod='n'); [m.wall(c[i], c[(i + 1) % 4], y, y + .34, 'plain', WHITE, nrm(c[i], c[(i + 1) % 4]), scale=3, lod='nf') for i in range(4)]
    for k in range(7): p = pt(s0 + (s1 - s0) * (.03 + .1566 * k), 3.0); m.post(*p, m.H(*p) - .3, y, .24, 'plain', WHITE, n=8, scale=4)
    # the forecourt beside the circle of the drop-off: paving, two rows of flag poles, low lamps
    F = lambda p: (p[0] - X, p[1] - Z); fc = turnwise([F(p) for p in ((-784, -87), (-719, -87), (-719, -73), (-729, -70), (-756, -70), (-770, -74))]); m.flat(fc, lambda a, b: m.D(a, b) + .05, 'slab', (.56, .53, .48), g=4.8, lod='nf'); CL = [(.80, .80, .78), (.10, .30, .62), (.86, .66, .10), (.12, .42, .20), (.62, .14, .11), (.80, .80, .78), (.16, .46, .66)]
    for k in range(15): flag(m, *F((-780 + 4.2 * k, -84.4)), 8.6, CL[k * 3 % 7], k)
    for k in range(9): bollard(m, *F((-781 + 7.6 * k, -80.6)))
    bed(m, [F((-783, -89)), F((-720, -89))], .9, h=.16, tile='leaf', col=(.085, .13, .04), top=.34, step=1.6, lod='n')
    # ---- the dome, after the photograph and the published size (over 60 m across, 46 m high): one long band of taut white skin winds up it like the coil of a basket.
    # The lower edge of every turn stands out over the turn below and carries a dark blue rail; the first turn starts free in the air and shows the white struts that carry it
    YB, TOP = RF + .55, 180.0 - m.base; y0 = YB + 1.6; H = TOP - y0; R0 = R * .955; N = 8.8; PT = H / N; T0, PH = -.30, -2.0; ang = lambda t: PH + 2 * math.pi * t
    PV, PR = [0, .08, .18, .28, .40, .53, .65, .77, .88, .96, 1.0, 1.2], [.965, .99, 1.0, .972, .918, .845, .752, .625, .46, .31, .215, .10]; prof = lambda t: R0 * float(np.interp(t / N, PV, PR)); at = lambda t, r_, y: (cx + r_ * math.cos(ang(t)), y, cz + r_ * math.sin(ang(t)))
    KH, KB = (0, .42, .84, 1.06), (.55, 1.05, .45, -.30)
    def turn(t):                                                                    # the section of the band at t: from the rail over the full middle to the edge that slips under the next turn
        a, b = prof(t), prof(t + 1); y = y0 + PT * t; return [(a + (b - a) * h + o, y + PT * h) for h, o in zip(KH, KB)]
    TINT = dict(b=(.93, .955, 1.0), l=(.965, .965, 1.0), c=(1.0, .985, .95), g=(.95, .99, .96)); GID = dict(b=2, l=5, c=3, g=4)
    def zone(t, c_): v = (t + .22 * math.sin(c_ * 1.0 + 1.2)) / N; return 'g' if v < .27 else 'c' if v < .52 else 'l' if v < .62 or (v < .78 and math.sin(c_ * 3 + v * 9) > .55) else 'b'
    RL = (.030, .062, .150)
    for lod, NS, rows in (('n', 56, (0, 1, 2, 3)), ('f', 36, (0, 2, 3))):
        for q in range(int(round((N - .35 - T0) * NS))):
            t_ = T0 + q / NS; u = t_ + 1 / NS; A, B = turn(t_), turn(u); mid = ang(t_ + .5 / NS); out = (math.cos(mid), .35, math.sin(mid)); z = zone(t_, ang(t_)); col = TINT[z]; e = q % 2; P2 = lambda A_, t2, k: at(t2, *A_[k]); nn = lambda p, up: (p[0] - cx, up * math.hypot(p[0] - cx, p[2] - cz), p[2] - cz); sl = [(A[k][0] - A[k + 1][0]) / (A[k + 1][1] - A[k][1]) for k in range(3)]; vn = [-.15, sl[0] * .5 + sl[1] * .5, sl[1] * .6 + sl[2] * .4, sl[2] * 1.1]
            for k0, k1 in zip(rows, rows[1:]):
                g = P2(A, t_, k0), P2(B, u, k0), P2(B, u, k1), P2(A, t_, k1); v0, v1 = 1 - KH[k0] / 1.06, 1 - KH[k1] / 1.06; m.quad(*g, 'etfe', tuple(v * (.97 if k1 < 3 else .55) for v in col), out=out, ns=[nn(g[0], vn[k0]), nn(g[1], vn[k0]), nn(g[2], vn[k1]), nn(g[3], vn[k1])], fit=(1, 1), uv=[(e, v0), (1 - e, v0), (1 - e, v1), (e, v1)], glow=GID[z], lod=lod)
            r0, r1 = A[0][0], B[0][0]; ya, yb = A[0][1], B[0][1]; w = 0 if lod == 'n' else .05; m.quad(at(t_, r0 + .30, ya - .24 - w), at(u, r1 + .30, yb - .24 - w), at(u, r1 + .30, yb + .22 + w), at(t_, r0 + .30, ya + .22 + w), 'plain', RL, out=out, fit=(1, 1), lod=lod, uv=[(.5, .5)] * 4)
            if lod == 'n': m.quad(at(t_, r0 + .30, ya + .22), at(u, r1 + .30, yb + .22), at(u, r1 - .1, yb + .22), at(t_, r0 - .1, ya + .22), 'plain', (.045, .085, .19), out=(0, 1, 0), fit=(1, 1), uv=[(.5, .5)] * 4); m.quad(at(t_, r0 + .30, ya - .24), at(u, r1 + .30, yb - .24), at(u, r1 - 1.0, yb - .10), at(t_, r0 - 1.0, ya - .10), 'plain', (.10, .115, .14), out=(0, -1, 0), fit=(1, 1), uv=[(.5, .5)] * 4)
    ring = lambda r_, n_, y: [(cx + r_ * math.cos(i / n_ * 2 * math.pi), y, cz + r_ * math.sin(i / n_ * 2 * math.pi)) for i in range(n_ + 1)]
    # under it a round hall of glass, and pairs of white struts from the roof to the first rail
    core = R0 * .84; a, b = ring(core, 40, YB), ring(core, 40, y0 + PT * 1.25); [m.quad(a[i + 1], a[i], b[i], b[i + 1], 'hall', (1, 1, 1), kind='lit', out=(a[i][0] - cx, 0, a[i][2] - cz), fit=(1, 1), lod='nf') for i in range(40)]
    a, b = ring(R0 * 1.03, 40, YB), ring(R0 * 1.03, 40, YB + .5); c = ring(core, 40, YB + .5)
    for i in range(40): m.quad(a[i + 1], a[i], b[i], b[i + 1], 'plain', (.34, .345, .35), out=(a[i][0] - cx, 0, a[i][2] - cz), fit=(1, 1), lod='nf'); m.quad(b[i + 1], b[i], c[i], c[i + 1], 'terrace', (.30, .295, .285), out=(0, 1, 0), fit=(2, 1), lod='nf')
    for i in range(36):
        v = i / 36; foot = at(v + .5 / 36, R0 * .93, YB + .5)
        for t1 in (v, v + 1 / 36): l_ = t1 if t1 < 1 + T0 else t1 - 1; hx = turn(l_)[0]; m.beam(foot, at(t1, hx[0] - .45, hx[1] - .1), .24, .24, 'plain', (.86, .86, .85), '01', fit=(1, 1), glow=3)
    m.post(cx, cz, TOP - PT * .55, TOP + .4, R0 * .20, 'metal', (.30, .35, .44), n=12, scale=4, lod='nf'); m.flat([(cx + R0 * .10 * math.cos(-i / 12 * 6.283), cz + R0 * .10 * math.sin(-i / 12 * 6.283)) for i in range(12)], TOP + .4, 'plain', STEEL, lod='nf'); m.post(cx, cz, TOP + .4, TOP + 6, .14, 'plain', STEEL, n=4, scale=4)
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
    def hedge(L, w, h, tile='hedge', col=(.075, .125, .032), lod='nf'):               # clipped, a little uneven, dark at the foot and round at the shoulders
        SEC = [(.50, -.1, .55), (.50, h * .55, .85), (.42, h * .90, 1.0), (.0, h, 1.08)]; L = [shift(L[0], (L[1][0] - L[0][0], L[1][1] - L[0][1]), .22 / math.dist(L[0], L[1])), *L[1:-1], shift(L[-1], (L[-2][0] - L[-1][0], L[-2][1] - L[-1][1]), .22 / math.dist(L[-1], L[-2]))]; L = along(L, 4.6, False, list(range(1, len(L) - 1))); N = [nrm(L[max(0, i - 1)], L[min(len(L) - 1, i + 1)]) for i in range(len(L))]; g = [Y(*p) for p in L]
        P_ = lambda i, k, sg, D=[[(rnd.uniform(-.05, .05), rnd.uniform(-.035, .035)) for _ in range(8)] for _ in L]: (lambda r, d: (L[i][0] + N[i][0] * (r[0] * w * sg + (d[0] if 0 < k < 3 else 0)), g[i] + r[1] + (d[1] if k else 0), L[i][1] + N[i][1] * (r[0] * w * sg + (d[0] if 0 < k < 3 else 0))))(SEC[k], D[i][k + (4 if sg > 0 and k < 3 else 0)])
        for i in range(len(L) - 1):
            for sg in (-1, 1):
                for k in range(3): q = [P_(i, k, sg), P_(i + 1, k, sg), P_(i + 1, k + 1, sg), P_(i, k + 1, sg)]; m.quad(*q, tile, tuple(v * (SEC[k][2] + SEC[k + 1][2]) / 2 for v in col), out=(N[i][0] * sg, .3 + k * .8, N[i][1] * sg), lod=lod if k != 1 else 'nf' if lod == 'nf' else lod, fit=(2, 1) if k < 2 else (2, 1), uv=[(0, 1 - k * .33), (1, 1 - k * .33), (1, .67 - k * .33), (0, .67 - k * .33)])
        for i, o in ((0, -1), (len(L) - 1, 1)):
            t = (-N[i][1] * o, N[i][0] * o); c = [P_(i, k, -1) for k in range(4)] + [P_(i, k, 1) for k in (2, 1, 0)]
            for a, b, c_, d in ((c[0], c[6], c[5], c[1]), (c[1], c[5], c[4], c[2]), (c[2], c[4], c[3], c[3])): m.quad(a, b, c_, d, tile, tuple(v * .45 for v in col), n=(t[0], .1, t[1]), fit=(1, 1), lod=lod)
    BR = (.46, .215, .135); n = 9
    for k in range(6):
        an = A0 + k * math.pi / 3
        strip([P(11 + i * 2.3, an) for i in range(20)], 4.6, 'brick', BR)
        for sg in (-1, 1):
            hedge([P(r, an, sg * 3.0) for r in (13.5, 18, 22.5, 27.2)], .46, .66); hedge([P(r, an, sg * 3.0) for r in (33, 38.5, 44, 49.5, 54.4)], .46, .66); hedge([P(54.6, an, sg * 2.7), P(54.6, an, sg * 5.2)], .46, .66)
            hedge([P(r, an, sg * 5.6) for r in (15, 20, 25)], .5, .40, 'flowers', (.13, .135, .030), 'nf')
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
    q = M.house(-921, -266); m = start('kbc', -921, -266, 130.0); p = m.L(q['p']); assert area(p) > 0; d = np.array(p[10]) - np.array(p[0]); d /= np.linalg.norm(d); Q = lambda s: tuple(np.array(p[0]) + d * s); I = lambda s: tuple(np.array(p[1]) + d * s); L2 = math.dist(p[1], p[2]) - .01; GL = (1, 1, 1); W, WI = (.94, .935, .91), (.74, .73, .70); FL = 4.0; m.home = .7; m.rough = .08
    parts = [([I(0), I(L2 / 2), Q(L2 / 2), Q(0)], 'wing'), ([I(L2 / 2), I(L2), Q(L2), Q(L2 / 2)], 'wing'), ([p[2], p[3], p[4], p[5], p[6], p[7], p[8], p[9], p[10], Q(L2)], 'head')]; out = np.array((d[1], -d[0])); out = out if np.dot(out, np.array(p[0]) - np.array(p[1])) > 0 else -out; prow = np.array(p[10]); apron(m, along(turnwise(p), 7, True, list(range(1, len(p)))), 2.2)
    for pi_, (P, kind) in enumerate(parts):
        P = turnwise(P)
        if kind == 'head': k = P.index(p[6]); P = P[k:] + P[:k]; P = along(P, 3.5, True, [P.index(c) for c in (p[10], p[3], p[4], p[5], p[2]) if c in P])
        else: P = along(P, 3.5, True, [1, 2, 3])
        G = max(m.H(*c) for c in P if min(math.dist(c, o) for o in (p[3], p[4], p[5], p[6])) > (14 if kind == 'head' else -1)) + .25; T = G + 3 * FL; N = len(P); IN = inset(P, 4.0); ED = inset(P, .30); C = inset(P, .62); plinth(m, P, G, 'plaster', (.60, .585, .55)); m.flat(P, G, 'slab', (.56, .54, .50), lod='nf', g=9)
        def top(x, z, P=P, T=T, kind=kind):                                      # the roof: lifted like a prow at the corner, low behind
            v = np.array((x, z))
            if kind == 'head': e = np.linalg.norm(v - prow); return T + .4 + 6.6 * math.exp(-(e / 21) ** 1.25) + .7 * math.sin(x * .07 + .5)
            o = float(np.dot(v - np.array(p[0]), out)); a = float(np.dot(v - np.array(P[0]), d)); return T + 1.0 + 2.9 * max(0, min(1.2, 1 + o / 21)) ** 1.6 + .022 * a
        shared = lambda a, b: any(abs(np.dot(np.array(a) - np.array(Q(s_)), d)) < .4 and abs(np.dot(np.array(b) - np.array(Q(s_)), d)) < .4 for s_ in (L2 / 2, L2)) and abs(np.dot(np.array(b) - np.array(a), out)) > .5
        for i in range(N):
            j = (i + 1) % N; a, b = IN[i], IN[j]; n = nrm(P[i], P[j]); l = math.dist(a, b); front = np.dot(n, out) > .3 or (kind == 'head' and n[0] > .5)
            if shared(P[i], P[j]): continue
            if l > .3:
                for f_ in range(3):
                    y = G + f_ * FL; blank = (i * 5 + 1) % 9 == 0 or l < 1.6; tile = ('store' if (i + pi_) % 3 else 'hall') if f_ == 0 else 'desk'; z0, z1 = y + (.05 if f_ == 0 else .06), y + FL - (.95 if f_ else .85)
                    if blank: m.wall(a, b, y, y + FL - .3, 'plaster', WI, n, lod='nf')
                    else:
                        g = lambda t, o_=0: shift((a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t), n, o_); m.wall(a, b, z1, y + FL - .3, 'plaster', WI, n, lod='nf', fit=(1, 1)); e = .09 if l > 2.4 else .02
                        m.wall(g(e, -.12), g(1 - e, -.12), z0, z1, tile, GL, n, kind='lit', fit=(1, 1), lod='nf')
                        for t0, t1 in ((0, e), (1 - e, 1)): m.wall(g(t0), g(t1), y, z1, 'plaster', WI, n, lod='n', fit=(1, 1))
                        if f_ == 0 and tile == 'store' and front: sign(m, g(.16, .10), g(.84, .10), z1 + .02, z1 + .62, n, (i + 3 * pi_) % 8)
                    y1 = y + FL                                                         # the floor above: slab with a white edge, walkway, railing
                    if f_ < 2: m.wall(ED[i], ED[j], y1 - .42, y1 + .05, 'plain', W, n, lod='nf', scale=2); [m.quad((ED[i][0], h, ED[i][1]), (ED[j][0], h, ED[j][1]), (b[0], h, b[1]), (a[0], h, a[1]), 'plain', (.74, .73, .70) if u < 0 else (.50, .48, .45), out=(0, u, 0), fit=(1, 1), lod='n') for h, u in ((y1 - .42, -1), (y1 + .05, 1))]; rail(m, ED[i], ED[j], y1 + .02, n, lod='n'); m.wall(shift(ED[i], n, -.03), shift(ED[j], n, -.03), y1 + .05, y1 + 1.05, 'plain', (.36, .55, .52), n, fit=(1, 1), lod='f')
                m.wall(a, b, T - .3, min(top(*a), top(*b)) - .3, 'plaster', WI, n, lod='nf', fit=(1, 1))
            c = C[i]; prev = nrm(P[i - 1], P[i]); cr = i > 0 and abs(prev[0] * n[1] - prev[1] * n[0]) > .5
            if i % 2 == 0 or cr: m.post(*c, m.D(*P[i]) - .3 if front else G - .1, top(*c) - .15, .58, 'plaster', W, (-n[1], n[0]), lod='nf'); m.post(*c, G, G + .25, .72, 'plain', (.42, .42, .41), (-n[1], n[0]), lod='n', fit=(1, 1))
        ov = 3.3 if kind == 'head' else 2.7; o = inset(P, -ov); o2 = inset(P, -ov + 1.6); m.flat(o, lambda x, z: top(x, z), 'metal', (.80, .80, .79), g=6, lod='nf'); m.flat(o2, lambda x, z: top(x, z) - .46, 'plain', (.84, .84, .82), up=-1, g=6, lod='nf')      # thick over the columns, a blade at the rim
        for i in range(N):
            a, b = o[i], o[(i + 1) % N]; c, e = o2[i], o2[(i + 1) % N]; n = nrm(a, b)
            if shared(P[i], P[(i + 1) % N]) and kind == 'wing' and pi_ == 0: pass
            m.quad((a[0], top(*a) - .12, a[1]), (b[0], top(*b) - .12, b[1]), (b[0], top(*b) + .05, b[1]), (a[0], top(*a) + .05, a[1]), 'plain', WHITE, out=(n[0], 0, n[1]), lod='nf', fit=(1, 1)); m.quad((a[0], top(*a) - .12, a[1]), (b[0], top(*b) - .12, b[1]), (e[0], top(*e) - .46, e[1]), (c[0], top(*c) - .46, c[1]), 'plain', (.84, .84, .82), out=(n[0] * .1, -1, n[1] * .1), lod='nf', fit=(1, 1))
            if i % 2 == 0: g = shift(c, n, -.5); y = top(*g) - .50; m.quad((g[0] - .11, y, g[1] - .11), (g[0] + .11, y, g[1] - .11), (g[0] + .11, y, g[1] + .11), (g[0] - .11, y, g[1] + .11), 'plain', (.95, .90, .78), out=(0, -1, 0), fit=(1, 1), lod='n', glow=1)
        if kind == 'wing':                                                          # open stairs at the end of each wing
            for f_ in range(2):
                s0 = np.array(ED[max(range(N), key=lambda i: np.dot(np.array(ED[i]), d) + np.dot(np.array(ED[i]), out))]) - d * 1.4 - out * 1.2; h0, h1 = G + f_ * FL, G + (f_ + 1) * FL; s1 = s0 - d * 7; m.beam((s0[0], h0 + .05, s0[1]), (s1[0], h1 - .12, s1[1]), 1.5, .20, 'plain', W, '01', fit=(1, 1), lod='n'); r_ = out * .74; [m.quad((s0[0] + r_[0] * g, h0 + .15, s0[1] + r_[1] * g), (s1[0] + r_[0] * g, h1 - .02, s1[1] + r_[1] * g), (s1[0] + r_[0] * g, h1 + .92, s1[1] + r_[1] * g), (s0[0] + r_[0] * g, h0 + 1.1, s0[1] + r_[1] * g), 'plain', (.30, .52, .48), out=(out[0] * g, 0, out[1] * g), kind='glass', fit=(1, 1), lod='n') for g in (-1, 1)]
    # the forecourt along the avenue: a bed between the walk and the lawn, broken by ways to the doors; low lamps, benches, white stones
    for s0 in np.arange(6, float(np.dot(prow - np.array(p[0]), d)) - 12, 17): bed(m, [tuple(np.array(Q(s0)) + out * 3.6), tuple(np.array(Q(s0 + 12.5)) + out * 3.6)], 1.3); z = tuple(np.array(Q(s0 + 14.8)) + out * 3.4); bollard(m, *z); m.flat(turnwise([tuple(np.array(Q(s0 + 13.4)) + out * 2.1), tuple(np.array(Q(s0 + 16.2)) + out * 2.1), tuple(np.array(Q(s0 + 16.2)) + out * 6.5), tuple(np.array(Q(s0 + 13.4)) + out * 6.5)]), lambda a, b: m.D(a, b) + .05, 'slab', (.56, .53, .48), lod='nf')
    return m

# ------------------------------------------------------------------------------------------------ offices over shops: a long block on the boulevard and a curved one towards the roundabout
def heights():
    q = M.house(-810, -230); m = start('heights', -792, -230, 134.0); p = m.L(q['p']); assert area(p) > 0; G = q['z2'] - m.base + .2; GF, FL = 4.6, 3.6; GL = (1, 1, 1); W, TER, MET = (.82, .82, .80), (.50, .235, .15), (.30, .32, .34); m.rough = .07; m.home = .7
    curve = [p[k] for k in (10, 11, 12, 13, 14, 15, 0, 1, 2, 3, 4, 5)]; leg = [p[k] for k in (5, 6, 7, 8, 9, 10)]; cs = smooth(curve, {0, 1, 2, 3, 4, 10, 11}, 4); apron(m, along(turnwise(p), 6, True, list(range(1, len(p)))), 2.4)
    for name, P, NF, sharp in (('curve', cs, 5, {0, 1, 2, 3, 4, 10, 11}), ('leg', leg, 6, set(range(6)))):
        u = 4 if name == 'curve' else 1; B = along(P, 3.6, True, sorted(c * u for c in sharp if c)); N = len(B); IN = lambda d, B=B: inset(B, d); g0, i1, e1, e2, s1 = IN(2.6), IN(.55), IN(.05), IN(-.75), IN(3.4); T = G + GF + NF * FL; plinth(m, B, G, 'sand', (.52, .47, .40)); marks = [P[c * u] for c in sharp]; A5, A10 = curve[-1], curve[0]
        corner = {min(range(N), key=lambda i: math.dist(B[i], c)) for c in marks}
        for i in range(N):
            j = (i + 1) % N; a, b, n = B[i], B[j], nrm(B[i], B[j]); l = math.dist(a, b); hid = all(abs((v[0] - A5[0]) * (A10[1] - A5[1]) - (v[1] - A5[1]) * (A10[0] - A5[0])) / math.dist(A5, A10) < .3 for v in (a, b)); low = 5 if hid and name == 'leg' else 0
            if hid and name == 'curve': continue
            front = name == 'curve' and n[1] > .2 and n[0] < .5; av = name == 'leg' and n[0] < -.8; core = not hid and (min((i - c) % N for c in corner) == 0 and not front) or (av and i % 9 == 5); m_ = lambda t, o_=0: shift((a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t), n, o_); tt = (-n[1], n[0])
            if not hid:                                                               # at the street: shops behind an open walk, slim white columns, names over the doors
                m.quad((a[0], G, a[1]), (b[0], G, b[1]), (g0[j][0], G, g0[j][1]), (g0[i][0], G, g0[i][1]), 'slab', (.58, .56, .52), out=(0, 1, 0), fit=(1, 1), lod='nf'); st = i % 4 != 2; m.wall(g0[i], g0[j], G, G + GF - .75, 'store' if st else 'hall', GL, n, kind='lit', fit=(1, 1), lod='nf'); m.wall(g0[i], g0[j], G + GF - .75, G + GF, 'plain', MET, n, fit=(1, 1), lod='nf')
                m.quad((e1[i][0], G + GF, e1[i][1]), (e1[j][0], G + GF, e1[j][1]), (g0[j][0], G + GF, g0[j][1]), (g0[i][0], G + GF, g0[i][1]), 'soffit', (.80, .79, .76), out=(0, -1, 0), fit=(1, 1), lod='n'); m.post(*shift(a, n, -.42), G - .1, G + GF, .42, 'plain', W, n=10, fit=(1, 1), lod='nf')
                if st and l > 2.6: g = [shift((g0[i][0] + (g0[j][0] - g0[i][0]) * t, g0[i][1] + (g0[j][1] - g0[i][1]) * t), n, .12) for t in (.10, .90)]; sign(m, *g, G + GF - .72, G + GF - .08, n, (i * 3 + (name == 'leg')) % 8)
            for f in range(low, NF):
                y = G + GF + f * FL; last = f == NF - 1
                if last:                                                              # the uppermost floor stands back behind a terrace, under a wide thin roof
                    m.wall(s1[i], s1[j], y, y + FL, 'desk', GL, n, kind='lit', fit=(1, 1), lod='nf')
                    if hid: continue
                    m.quad((e1[i][0], y + .02, e1[i][1]), (e1[j][0], y + .02, e1[j][1]), (s1[j][0], y + .02, s1[j][1]), (s1[i][0], y + .02, s1[i][1]), 'terrace', (.52, .49, .45), out=(0, 1, 0), fit=(1, 1), lod='nf'); rail(m, shift(e1[i], n, -.08), shift(e1[j], n, -.08), y + .22, n); m.wall(e1[i], e1[j], y - .45, y + .28, 'clad', W, n, lod='nf', fit=(1, 1), uv=[(0, .4), (.75, .4), (.75, .1), (0, .1)])
                    if i % 2 == 0: m.post(*shift(a, n, -.5), y, y + FL, .16, 'plain', W, n=6, fit=(1, 1), lod='n')
                    continue
                if core: m.wall(e1[i], e1[j], y - (.45 if f == 0 else 0), y + FL - (.45 if f == NF - 2 else 0), 'terra', TER, n, lod='nf', fit=(1, 1)); w0, w1 = m_(.36, .10), m_(.64, .10); m.wall(w0, w1, y + .35, y + FL - .35, 'desk', GL, n, kind='lit', fit=(1, 1), lod='n', uv=[(.02, 1), (.32, 1), (.32, 0), (.02, 0)]); continue
                if front and f == 0:                                                  # first floor towards the roundabout: high glass and a terrace of cafes that stands out over the walk
                    m.wall(i1[i], i1[j], y + .05, y + FL - .45, 'hall', GL, n, kind='lit', fit=(1, 1), lod='nf'); m.wall(e2[i], e2[j], y - .45, y + .05, 'clad', W, n, lod='nf', fit=(1, 1), uv=[(0, .4), (.75, .4), (.75, .2), (0, .2)]); [m.quad((e2[i][0], h, e2[i][1]), (e2[j][0], h, e2[j][1]), (i1[j][0], h, i1[j][1]), (i1[i][0], h, i1[i][1]), 'plain', (.62, .60, .56), out=(0, s_, 0), fit=(1, 1), lod='n') for h, s_ in ((y + .05, 1), (y - .45, -1))]; rail(m, shift(e2[i], n, -.08), shift(e2[j], n, -.08), y, n); m.wall(e1[i], e1[j], y + FL - .45, y + FL + .45, 'clad', W, n, lod='nf', fit=(1, 1), uv=[(0, .4), (.75, .4), (.75, .1), (0, .1)]); continue
                if not (front and f == 1) and not (f == 0): pass
                m.wall(i1[i], i1[j], y + .45, y + FL - .45, 'desk', GL, n, kind='lit', fit=(1, 1), lod='nf')
                if f == 0: m.wall(e1[i], e1[j], y - .45, y + .45, 'clad', W, n, lod='nf', fit=(1, 1), uv=[(0, .4), (.75, .4), (.75, .1), (0, .1)])
                if f < NF - 2: m.wall(e1[i], e1[j], y + FL - .45, y + FL + .45, 'clad', W, n, lod='nf', fit=(1, 1), uv=[(0, .4), (.75, .4), (.75, .1), (0, .1)])
                [m.quad((e1[i][0], h, e1[i][1]), (e1[j][0], h, e1[j][1]), (i1[j][0], h, i1[j][1]), (i1[i][0], h, i1[i][1]), 'plain', OFF, out=(0, s_, 0), fit=(1, 1), lod='n') for h, s_ in ((y + .45, 1), (y + FL - .45, -1))]
                for e in ((.0, .5) if av or front else (0,)):                         # slender upright fins before the glass
                    c = m_(e, .16); f0, f1 = c, shift(c, n, -.62); m.quad((f1[0], y + .45, f1[1]), (f0[0], y + .45, f0[1]), (f0[0], y + FL - .45, f0[1]), (f1[0], y + FL - .45, f1[1]), 'plain', (.60, .60, .585), out=(tt[0], 0, tt[1]), fit=(1, 1), lod='n'); w0, w1 = shift(c, tt, -.05), shift(c, tt, .05); m.wall(w0, w1, y + .45, y + FL - .45, 'plain', (.74, .74, .72), n, fit=(1, 1), lod='n')
            if hid: continue
            o0, o1 = IN(-.35)[i], IN(-.35)[j]; m.wall(o0, o1, T, T + .34, 'plain', W, n, lod='nf', fit=(1, 1)); m.quad((o0[0], T, o0[1]), (o1[0], T, o1[1]), (s1[j][0], T, s1[j][1]), (s1[i][0], T, s1[i][1]), 'soffit', (.80, .79, .76), out=(0, -1, 0), fit=(1, 1), lod='n')
        m.flat(IN(-.35), T + .34, 'gravel', ROOF, lod='nf', g=8); hub = np.mean(P, 0)
        for x in ((-6, -2), (8, 3)) if name == 'curve' else ((0, -18), (2, 6), (-3, 20)):
            c = (hub[0] + x[0], hub[1] + x[1]); (block(m, c, 8, 5, T + .34, 2.6, (1, 0), 'clad', OFF) if x[1] in (3, 6) else plant(m, *c, T + .34, 6, 3, 1.7, (1, 0))) if inside(IN(5), *c) else None
        if name == 'curve':                                                           # the doors in the middle of the curve: a flat white roof, wide steps, pots; parasols on the terrace
            mid = min(range(N), key=lambda i: math.dist(B[i], p[1])); n = nrm(B[mid - 1], B[mid + 1]); a = turnwise([shift(B[mid + o], n, v) for o, v in ((-1, .2), (-1, 3.4), (1, 3.4), (1, .2))]); y = G + 3.3; m.flat(a, y + .22, 'membrane', W, lod='nf'); m.flat(a, y, 'soffit', W, up=-1, lod='n'); [m.wall(a[i], a[(i + 1) % 4], y, y + .22, 'plain', W, nrm(a[i], a[(i + 1) % 4]), lod='nf', scale=3) for i in range(4)]
            for o in (-1, 1): c = shift(B[mid + o], n, 3.1); m.post(*c, m.D(*c) - .3, y, .2, 'plain', STEEL, n=8, scale=4)
            steps(m, B[mid - 1], B[mid + 1], n, G)
            for i in range(N):
                nn = nrm(B[i], B[(i + 1) % N])
                if nn[1] > .2 and nn[0] < .5 and i % 3 == 1: c = shift(B[i], nn, 3.2); bollard(m, *c)
            fr = [i for i in range(N) if nrm(B[i], B[(i + 1) % N])[1] > .3 and nrm(B[i], B[(i + 1) % N])[0] < .2]
            for a_, b_ in ((fr[0], mid - 2), (mid + 2, fr[-1])):
                if b_ - a_ > 1: bed(m, [shift(B[i], nrm(B[i - 1], B[(i + 1) % N]), 4.4) for i in range(a_, b_ + 1)], 1.2)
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
