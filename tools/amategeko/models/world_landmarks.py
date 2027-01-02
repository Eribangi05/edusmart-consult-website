"""The landmark buildings of the drive in Kigali, one at a time:   python world_landmarks.py kcc|radisson|garden|kbc|heights|parliament|stadium|arena|city|gishushu|remera|giporoso|tower|plaza|airport
Writes amategeko/assets/world/lm-<name>.glb (nodes lm_near and lm_far) for the shared picture sheet lm-atlas.webp (world_landmarks_atlas.py).
REAL: the outline, the place and the ground come from the map files of the game. Everything above the ground is an approximation made for training:
no survey, no logos, no names. The middle and base height of each are printed and belong into amategeko/landmarks.js.
Run with a Python that has bpy, numpy and Pillow."""
import math, os, sys, numpy as np
PARTS = dict(tower='umujyi', plaza='umujyi', airport='kanombe', ingagi='umujyi', cityhall='umujyi', inka='kayonza', umucukuzi='muhanga', isoko='umujyi')                     # world_landmarks4.py: these stand on other maps
if __name__ == '__main__': os.environ.setdefault('LM_MAP', PARTS.get(sys.argv[1], 'kigali2'))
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
    BR = (.165, .147, .122); n = 9                                                     # grey-brown slabs, KIG-KCC-VEG-001
    for k in range(6):
        an = A0 + k * math.pi / 3
        strip([P(11.1 + i * 4.4, an) for i in range(11)], 4.6, 'paving', BR)
        for sg in (-1, 1):
            hedge([P(r, an, sg * 3.0) for r in (13.5, 18, 22.5, 27.2)], .46, .66); hedge([P(r, an, sg * 3.0) for r in (33, 38.5, 44, 49.5, 54.4)], .46, .66); hedge([P(54.6, an, sg * 2.7), P(54.6, an, sg * 5.2)], .46, .66)
            hedge([P(r, an, sg * 5.6) for r in (15, 20, 25)], .5, .40, 'flowers', (.13, .135, .030), 'nf')
            if k % 2: hedge([P(r, an + sg * .20, 0) for r in (36, 40, 44, 48)], .9, .5, 'hedge', (.20, .28, .07), 'n')
    for k in range(6):
        a0, a1 = A0 + k * math.pi / 3 + 2.45 / 30, A0 + (k + 1) * math.pi / 3 - 2.45 / 30; strip([P(30, a0 + (a1 - a0) * i / 10) for i in range(11)], 2.8, 'paving', BR)
        am = (a0 + a1) / 2; bed = [P(r, am + s_) for r, s_ in ((12.5, 0), (20, .17), (21.5, 0), (20, -.17))]; m.flat(turnwise(bed), lambda a, b: Y(a, b) + .22, 'flowers', (.20, .175, .030), lod='n'); bd = turnwise(bed); [m.wall(bd[i], bd[(i + 1) % 4], min(Y(*bd[i]), Y(*bd[(i + 1) % 4])) - .1, max(Y(*bd[i]), Y(*bd[(i + 1) % 4])) + .22, 'flowers', (.15, .14, .03), nrm(bd[i], bd[(i + 1) % 4]), lod='n') for i in range(4)]
        for r, o in ((13.0, 0),):                                                 # clipped round bushes at the plaza
            c = P(r, am, o); ball(m, c[0], Y(*c) + .55, c[1], .95, (.065, .115, .03), 9)
    # plaza: light paving, a ring of blue tiles, low steps; the ground is level here
    def ring(r0, r1, y0, y1, tile, col, n_=36, up=None, lod='nf', kind='baked', fit=(1, 1)):
        for i in range(n_):
            a, b = -i / n_ * 2 * math.pi, -(i + 1) / n_ * 2 * math.pi; q = [(r1 * math.cos(a), y1, r1 * math.sin(a)), (r1 * math.cos(b), y1, r1 * math.sin(b)), (r0 * math.cos(b), y0, r0 * math.sin(b)), (r0 * math.cos(a), y0, r0 * math.sin(a))]; c = (math.cos((a + b) / 2), math.sin((a + b) / 2)); m.quad(*q, tile, col, out=up or (c[0], .01, c[1]), lod=lod, kind=kind, fit=fit)
    # the fountain of the mother and child as it stands today, after KIG-KCC-LMK-004 and KIG-KCC-VEG-001: a raised round terrace with a yellow wall and a blue
    # edge, steps from the paths between stepped blue cheeks, a pale blue basin, a dark blue saucer and a cream bowl on one stem, and a mother with her
    # child on top. The two figures are plain forms of our own, not a copy of the sculpture; sizes are estimated from people on the photographs.
    lo = min(Y(11.2 * math.cos(k), 11.2 * math.sin(k)) for k in range(7)) - .2; PW = (.33, .305, .26); BLUE = (.022, .070, .235); SKYB = (.16, .47, .72); CRM = (.66, .61, .47); YEL = (.50, .315, .050); PT = FY + .85; RP = 10.2
    ring(RP + 1.9, RP + 1.9, FY, lo, 'plain', EDGE); ring(RP, RP + 1.9, FY, FY, 'slab', BR, up=(0, 1, 0)); ring(RP, RP, PT - .05, FY - .05, 'plain', YEL); ring(RP, RP + .08, PT + .02, PT + .02, 'plain', BLUE, up=(0, 1, 0), lod='n'); ring(RP + .08, RP + .08, PT + .02, PT - .22, 'plain', BLUE); ring(RP - .34, RP, PT + .02, PT + .02, 'plain', BLUE, up=(0, 1, 0)); ring(4.3, RP - .34, PT, PT, 'paving', PW, up=(0, 1, 0))
    for k in range(6):
        an = A0 + k * math.pi / 3; rd = (math.cos(an), math.sin(an)); gy = min(Y(*P(12.6, an, o_)) for o_ in (-1.9, 0, 1.9)) + .07; NS = max(5, round((PT - gy) / .17)); rise = (PT - gy) / NS
        for s_ in range(NS): y = PT - (s_ + 1) * rise; r0, r1 = RP - .1 + s_ * .38, RP - .1 + (s_ + 1) * .38; c = [P(r1, an, -1.9), P(r1, an, 1.9), P(r0, an, 1.9), P(r0, an, -1.9)]; m.quad(*[(q_[0], y + rise, q_[1]) for q_ in c], 'concrete', (.47, .445, .395), out=(0, 1, 0), lod='nf', fit=(1, 1)); m.wall(c[0], c[1], y, y + rise, 'concrete', (.17, .16, .145), rd, lod='nf', fit=(1, 1))
        for g_ in (-1, 1):
            for s_ in range(NS): y = PT - s_ * rise + .16; r0, r1 = RP - .1 + s_ * .38, RP - .1 + (s_ + 1) * .38; c = [P(r1, an, g_ * 1.9), P(r1, an, g_ * 2.2), P(r0, an, g_ * 2.2), P(r0, an, g_ * 1.9)]; m.quad(*[(q_[0], y, q_[1]) for q_ in c], 'plain', BLUE, out=(0, 1, 0), lod='n', fit=(1, 1)); m.wall(c[0], c[1], y - rise - .02, y, 'plain', BLUE, rd, lod='n', fit=(1, 1)); [m.wall(c[u_], c[v_], FY - .1, y, 'plain', BLUE if d_ < 0 else YEL, (-rd[1] * g_ * d_, rd[0] * g_ * d_), lod='n', fit=(1, 1)) for u_, v_, d_ in ((1, 2, 1), (0, 3, -1))]
            x, z = P(RP - 1.5, an, g_ * 2.3); m.post(x, z, PT, PT + .95, .10, 'plain', (.02, .02, .025), rd, lod='nf', fit=(1, 1)); e0, e1 = P(RP - 1.5, an, g_ * 2.3 - .36), P(RP - 1.5, an, g_ * 2.3 + .36); m.beam((e0[0], PT + .62, e0[1]), (e1[0], PT + .62, e1[1]), .06, .06, 'plain', (.02, .02, .025), lod='n', fit=(1, 1))
            for e_ in (e0, e1): m.post(*e_, PT + .6, PT + 1.0, .05, 'plain', (.02, .02, .025), rd, lod='n', fit=(1, 1)); ball(m, e_[0], PT + 1.17, e_[1], .19, (.88, .87, .82), 7, 'plain', 1)
    ring(4.3, 4.3, PT + .30, PT, 'plain', (.055, .06, .07)); ring(4.05, 4.3, PT + .30, PT + .30, 'plain', (.055, .06, .07), up=(0, 1, 0)); ring(4.05, 4.05, PT + .02, PT + .30, 'plain', SKYB, up=(-1, 0, 0), lod='n'); ring(.6, 4.05, PT + .14, PT + .14, 'water', SKYB, up=(0, 1, 0), kind='sheen')
    def turned(prof, col, tile='plain', n_=24, lod='nf', x=0., z=0., sx=1., fit=(1, 1), rot=0.):    # a smooth round form from its profile (radius, height)
        cs = lambda a: (math.cos(a) * math.cos(rot) - sx * math.sin(a) * math.sin(rot), math.cos(a) * math.sin(rot) + sx * math.sin(a) * math.cos(rot))
        for (r0, y0), (r1, y1) in zip(prof, prof[1:]):
            l_ = math.hypot(r1 - r0, y1 - y0) or 1; nr_, ny = (y1 - y0) / l_, -(r1 - r0) / l_
            for i in range(n_):
                a, b = (cs(-i / n_ * 2 * math.pi), cs(-(i + 1) / n_ * 2 * math.pi)); v = [(x + r0 * a[0], y0, z + r0 * a[1]), (x + r0 * b[0], y0, z + r0 * b[1]), (x + r1 * b[0], y1, z + r1 * b[1]), (x + r1 * a[0], y1, z + r1 * a[1])]; m.quad(*v, tile, col, out=((a[0] + b[0]) * nr_, ny, (a[1] + b[1]) * nr_), fit=fit, lod=lod, ns=[(q_[0] * nr_ or 1e-6, ny, q_[1] * nr_) for q_ in (a, b, b, a)])
    h = PT; turned([(.95, h), (.95, h + 1.35)], (.46, .43, .36)); turned([(.95, h + 1.32), (3.35, h + 1.72), (3.4, h + 1.95)], BLUE); turned([(3.4, h + 1.95), (3.25, h + 1.95), (.8, h + 1.62)], (.10, .30, .52)); turned([(.82, h + 1.6), (.78, h + 2.75)], (.50, .47, .39)); turned([(.78, h + 2.72), (1.95, h + 3.05), (2.25, h + 3.42), (2.25, h + 3.52)], CRM); turned([(2.25, h + 3.52), (2.1, h + 3.52), (.6, h + 3.28)], (.40, .38, .32))
    turned([(.52, h + 3.28), (.52, h + 3.72)], (.42, .41, .36), n_=16); turned([(.52, h + 3.70), (.80, h + 3.86), (.80, h + 4.10)], YEL, n_=20); turned([(.80, h + 4.10), (.66, h + 4.10), (.66, h + 4.20), (.0, h + 4.20)], BLUE, n_=20)
    for k in range(8): a = k * math.pi / 4 + .2; ball(m, 2.16 * math.cos(a), h + 3.22, 2.16 * math.sin(a), .24, YEL, 6, 'plain')                              # the heads round the bowl, as plain bosses
    h += 4.2; FC = math.radians(115); u = (math.cos(FC), math.sin(FC)); w_ = (-u[1], u[0]); K_ = dict(n_=12, sx=.74, rot=FC + math.pi / 2)
    turned([(.36, h), (.34, h + .25), (.27, h + .8), (.27, h + 1.05), (.30, h + 1.22), (.215, h + 1.45), (.23, h + 1.62), (.285, h + 1.80), (.27, h + 1.92), (.10, h + 1.99), (.085, h + 2.07)], CRM, **K_); ball(m, 0, h + 2.20, 0, .165, CRM, 10, 'plain'); ball(m, -u[0] * .05, h + 2.31, -u[1] * .05, .13, CRM, 8, 'plain')
    for g_, hand in ((-1, (.44, 1.02)), (1, (.37, 1.0))): sh_, el, ha = [(w_[0] * g_ * q_ + u[0] * f_, h + y_, w_[1] * g_ * q_ + u[1] * f_) for q_, f_, y_ in ((.27, 0, 1.86), (.40, .02, 1.42), (hand[0], .10, hand[1]))]; m.beam(sh_, el, .125, .125, 'plain', CRM, '01', lod='nf', fit=(1, 1)); m.beam(el, ha, .10, .10, 'plain', CRM, '01', lod='nf', fit=(1, 1)); ball(m, *el, .066, CRM, 6, 'plain'); ball(m, *ha, .06, CRM, 6, 'plain')
    cx, cz = -w_[0] * .58 + u[0] * .1, -w_[1] * .58 + u[1] * .1; turned([(.15, h + .48), (.16, h + .66), (.13, h + .86), (.165, h + 1.04), (.05, h + 1.10)], CRM, x=cx, z=cz, **{**K_, 'n_': 10}); ball(m, cx, h + 1.24, cz, .125, CRM, 8, 'plain')
    for g_ in (-1, 1): ft = (cx + w_[0] * g_ * .075, cz + w_[1] * g_ * .075); m.post(*ft, h, h + .5, .10, 'plain', CRM, u, lod='nf', fit=(1, 1)); a_, b_ = (cx + w_[0] * g_ * .15, h + 1.02, cz + w_[1] * g_ * .15), ((cx + w_[0] * g_ * .24, h + .62, cz + w_[1] * g_ * .24) if g_ < 0 else (-w_[0] * .44 + u[0] * .1, h + .98, -w_[1] * .44 + u[1] * .1)); m.beam(a_, b_, .075, .075, 'plain', CRM, '01', lod='nf', fit=(1, 1))
    for k in range(6): c = P(8.4, A0 + (k + .5) * math.pi / 3); t = (-c[1] / 8.4, c[0] / 8.4); seat(m, c, t, PT)
    return m
def ball(m, x, y, z, r, col, n=12, tile='hedge', glow=None):
    H = [(-.62, .74), (-.3, .95), (.05, 1.), (.42, .90), (.72, .66), (.92, .34), (.985, .02)]
    if tile != 'hedge': H = [(-.92, .34), (-.40, .92), (.40, .92), (.985, .02)]                 # small smooth things
    for (h0, w0), (h1, w1) in zip(H, H[1:]):
        for i in range(n): a, b = -i / n * 6.2832, -(i + 1) / n * 6.2832; v = [(w * math.cos(c), h, w * math.sin(c)) for w, h, c in ((w0, h0, a), (w0, h0, b), (w1, h1, b), (w1, h1, a))]; m.quad(*[(x + r * p[0] * 1.04, y + r * p[1], z + r * p[2] * 1.04) for p in v], tile, col, ns=v, fit=(1, 1), glow=glow)
def seat(m, c, t, y):
    r = (-t[1], t[0]); P = [(c[0] + t[0] * a + r[0] * b, c[1] + t[1] * a + r[1] * b) for a, b in ((-.9, -.22), (.9, -.22), (.9, .22), (-.9, .22))]; P = turnwise(P); m.flat(P, y + .46, 'wood', (.42, .26, .14)); [m.wall(P[i], P[(i + 1) % 4], y, y + .46, 'plain', (.27, .25, .22), nrm(P[i], P[(i + 1) % 4]), scale=3) for i in range(4)]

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
                    if f_ < 2: m.wall(ED[i], ED[j], y1 - .42, y1 + .05, 'plain', W, n, lod='nf', scale=2); [m.quad((ED[i][0], h, ED[i][1]), (ED[j][0], h, ED[j][1]), (b[0], h, b[1]), (a[0], h, a[1]), 'plain', (.74, .73, .70) if u < 0 else (.50, .48, .45), out=(0, u, 0), fit=(1, 1), lod='n') for h, u in ((y1 - .42, -1), (y1 + .05, 1))[:1 if f_ else 2]]; front and rail(m, ED[i], ED[j], y1 + .02, n, lod='n'); m.wall(shift(ED[i], n, -.03), shift(ED[j], n, -.03), y1 + .05, y1 + 1.05, 'plain', (.36, .55, .52), n, fit=(1, 1), lod='f' if front else 'nf')
                m.wall(a, b, T - .3, min(top(*a), top(*b)) - .3, 'plaster', WI, n, lod='nf', fit=(1, 1))
            c = C[i]; prev = nrm(P[i - 1], P[i]); cr = i > 0 and abs(prev[0] * n[1] - prev[1] * n[0]) > .5
            if i % 2 == 0 or cr: m.post(*c, m.D(*P[i]) - .3 if front else G - .1, top(*c) - .15, .58, 'plaster', W, (-n[1], n[0]), lod='nf', fit=(1, 3)); m.post(*c, G, G + .25, .72, 'plain', (.42, .42, .41), (-n[1], n[0]), lod='n', fit=(1, 1))
        ov = 3.3 if kind == 'head' else 2.7; o = inset(P, -ov); o2 = inset(P, -ov + 1.6); m.flat(o, lambda x, z: top(x, z), 'metal', (.80, .80, .79), g=9, lod='nf'); m.flat(o2, lambda x, z: top(x, z) - .46, 'plain', (.84, .84, .82), up=-1, g=9, lod='nf')      # thick over the columns, a blade at the rim
        for i in range(N):
            a, b = o[i], o[(i + 1) % N]; c, e = o2[i], o2[(i + 1) % N]; n = nrm(a, b)
            if shared(P[i], P[(i + 1) % N]) and kind == 'wing' and pi_ == 0: pass
            m.quad((a[0], top(*a) - .12, a[1]), (b[0], top(*b) - .12, b[1]), (b[0], top(*b) + .05, b[1]), (a[0], top(*a) + .05, a[1]), 'plain', WHITE, out=(n[0], 0, n[1]), lod='nf', fit=(1, 1)); m.quad((a[0], top(*a) - .12, a[1]), (b[0], top(*b) - .12, b[1]), (e[0], top(*e) - .46, e[1]), (c[0], top(*c) - .46, c[1]), 'plain', (.84, .84, .82), out=(n[0] * .1, -1, n[1] * .1), lod='nf', fit=(1, 1))
            if i % 2 == 0: g = shift(c, n, -.5); y = top(*g) - .50; m.quad((g[0] - .11, y, g[1] - .11), (g[0] + .11, y, g[1] - .11), (g[0] + .11, y, g[1] + .11), (g[0] - .11, y, g[1] + .11), 'plain', (.95, .90, .78), out=(0, -1, 0), fit=(1, 1), lod='n', glow=1)
        if kind == 'wing':                                                          # open stairs at the end of each wing
            for f_ in range(2):
                s0 = np.array(ED[max(range(N), key=lambda i: np.dot(np.array(ED[i]), d) + np.dot(np.array(ED[i]), out))]) - d * 1.4 - out * 1.2; h0, h1 = G + f_ * FL, G + (f_ + 1) * FL; s1 = s0 - d * 7; m.beam((s0[0], h0 + .05, s0[1]), (s1[0], h1 - .12, s1[1]), 1.5, .20, 'plain', W, '01', fit=(1, 1), lod='n'); r_ = out * .74; [m.quad((s0[0] + r_[0] * g, h0 + .15, s0[1] + r_[1] * g), (s1[0] + r_[0] * g, h1 - .02, s1[1] + r_[1] * g), (s1[0] + r_[0] * g, h1 + .92, s1[1] + r_[1] * g), (s0[0] + r_[0] * g, h0 + 1.1, s0[1] + r_[1] * g), 'plain', (.30, .52, .48), out=(out[0] * g, 0, out[1] * g), kind='glass', fit=(1, 1), lod='n') for g in (-1, 1)]
    # the office tower behind the gallery: a white slab from east to west, its narrow end in the line of the columns beside the avenue. Rows of windows
    # under white shelves on both long sides, two upright strips of slats on the narrow end, and above it a thin light roof on struts that leans out.
    # After KIG-KCC-COM-001, KIG-KCC-COM-002 (both street sides) and KIG-KCC-LMK-003 (from above); floors counted there, metres estimated. No letters of the firm.
    x0, x1, z0, z1 = -8.5, 44.9, -23.5, -9.5; GT = m.H(44, -16) + .2; FT, F0, NT = 3.75, 3, 8; TT = GT + NT * FT + 1.4; WH, WS, DG = (.93, .93, .91), (.84, .84, .82), (.020, .045, .085); TW = [(x0, z1), (x1, z1), (x1, z0), (x0, z0)]; yb = GT + F0 * FT - 1.5
    for a, b, n in ((TW[0], TW[1], (0, 1)), (TW[2], TW[3], (0, -1))):
        L = x1 - x0; at = lambda u, o=0, a=a, b=b, n=n: shift((a[0] + (b[0] - a[0]) * u / L, a[1] + (b[1] - a[1]) * u / L), n, o); east = n[1] > 0; u0, u1 = (2.2, L - 9.5) if east else (9.5, L - 2.2)      # the white end beside the avenue has no windows
        m.wall(at(0), at(u0), yb, TT, 'clad', WH, n, lod='nf', scale=2); m.wall(at(u1), at(L), yb, TT, 'clad', WH, n, lod='nf', scale=2); k = round((u1 - u0) / 1.9)
        for f in range(F0, NT + 1):
            y = GT + f * FT; top_ = y + .95 if f < NT else TT; m.wall(at(u0), at(u1), yb if f == F0 else y - .75, top_, 'plaster', WH, n, lod='nf', scale=4)
            if f == NT: break
            m.wall(at(u0, -.45), at(u1, -.45), y + .95, y + 3.0, 'desk', (.55, .66, .78), n, kind='lit', fit=(round((u1 - u0) / 3.6), 1), lod='nf')
            for w0, w1, e_ in ((u0, u0, 1), (u1, u1, -1)): m.wall(at(w0), at(w0, -.45), y + .95, y + 3.0, 'plain', WS, (e_ * (1 if east else -1), 0), lod='n', fit=(1, 1))
            m.quad((*(at(u0)[:1]), y + .95, at(u0)[1]), (at(u1)[0], y + .95, at(u1)[1]), (at(u1, -.45)[0], y + .95, at(u1, -.45)[1]), (at(u0, -.45)[0], y + .95, at(u0, -.45)[1]), 'plain', WH, out=(0, 1, 0), lod='n', fit=(1, 1))
            c0, c1 = at(u0 - .3, .32), at(u1 + .3, .32); m.beam((c0[0], y + 3.07, c0[1]), (c1[0], y + 3.07, c1[1]), .75, .14, 'plain', WH, '01', lod='n', fit=(1, 1))      # the shelf that gives shade
            for i in range(1, k): q0, q1 = at(u0 + (u1 - u0) * i / k - .16, -.02), at(u0 + (u1 - u0) * i / k + .16, -.02); m.wall(q0, q1, y + .95, y + 3.0, 'plain', WH, n, lod='n', fit=(1, 1))
    m.wall(TW[3], TW[0], yb, TT, 'clad', WH, (-1, 0), lod='nf', scale=3)
    for f in range(F0, NT): m.wall((x0 - .03, -14), (x0 - .03, -19), GT + f * FT + .95, GT + f * FT + 2.8, 'desk', (.55, .66, .78), (-1, 0), kind='lit', lod='nf', fit=(2, 1))
    m.wall(TW[1], TW[2], GT - .6, TT, 'clad', WH, (1, 0), lod='nf', scale=2)                          # the narrow end, down to the ground
    for z_ in (-13.6, -18.2): m.wall((x1 + .05, z_ + .95), (x1 + .05, z_ - .95), GT + 1.2, TT - 1.6, 'louvre', (.34, .35, .36), (1, 0), lod='nf', fit=(1, 9)); [m.wall((x1 + .09, z_ + s_ * .95 + .1), (x1 + .09, z_ + s_ * .95 - .1), GT + 1.2, TT - 1.6, 'plain', WS, (1, 0), lod='n', fit=(1, 1)) for s_ in (-1, 1)]
    m.flat(turnwise(TW), TT - .7, 'gravel', ROOF, lod='nf', g=8); plant(m, 8, -16.5, TT - .7, 9, 6, 2.6); plant(m, 24, -16.5, TT - .7, 5, 4, 1.9)
    ry = lambda x: TT + 2.0 + 2.6 * max(0., (x - x0) / (x1 + 6 - x0)) ** 1.5; rx0, rx1, rz0, rz1 = x0 + 12, x1 + 5.6, z0 - 2.6, z1 + 2.6; X = list(np.linspace(rx0, rx1, 9))
    for xa, xb in zip(X, X[1:]):
        for za, zb, h_ in ((rz0, rz0 + 4.6, 0), (rz1 - 4.6, rz1, 0), (rz0 + 4.6, rz1 - 4.6, 1)):
            if h_ and xb < x1 - 4: m.quad((xa, ry(xa) + .02, za), (xb, ry(xb) + .02, za), (xb, ry(xb) + .02, zb), (xa, ry(xa) + .02, zb), 'plain', (.66, .78, .80), out=(0, 1, 0), kind='glass', lod='n', fit=(1, 1)); continue       # glass between the beams
            for o_, c_ in ((.10, (.90, .90, .88)), (-.10, (.86, .86, .84))): m.quad((xa, ry(xa) + o_, za), (xb, ry(xb) + o_, za), (xb, ry(xb) + o_, zb), (xa, ry(xa) + o_, zb), 'plain', c_, out=(0, o_, 0), lod='nf', fit=(1, 1))
        for z_, e_ in ((rz0, -1), (rz1, 1)): m.quad((xa, ry(xa) - .14, z_), (xb, ry(xb) - .14, z_), (xb, ry(xb) + .14, z_), (xa, ry(xa) + .14, z_), 'plain', WHITE, out=(0, 0, e_), lod='nf', fit=(1, 1))
        m.beam((xb - .2, ry(xb) - .28, rz0 + .5), (xb - .2, ry(xb) - .28, rz1 - .5), .22, .34, 'plain', WS, '01', lod='n', fit=(1, 1))
    for x_, e_ in ((rx0, -1), (rx1, 1)): m.quad((x_, ry(x_) - .14, rz0), (x_, ry(x_) - .14, rz1), (x_, ry(x_) + .14, rz1), (x_, ry(x_) + .14, rz0), 'plain', WHITE, out=(e_, 0, 0), lod='nf', fit=(1, 1))
    for xa in X[1:-1:2]:
        for z_, zo in ((z0 + .4, rz0 + .8), (z1 - .4, rz1 - .8)): m.beam((xa, TT - .2, z_), (xa, ry(xa) - .3, zo), .16, .16, 'plain', WH, '01', lod='n', fit=(1, 1)); m.beam((xa, TT - .2, z_), (min(xa + 3.4, x1 + 2), ry(xa + 3) - .3, z_), .14, .14, 'plain', WH, '01', lod='n', fit=(1, 1))
    for z_ in (z0 + 1, z1 - 1): m.beam((x1 - .3, TT - 3.5, z_), (x1 + 4.8, ry(x1 + 4.8) - .3, z_), .2, .2, 'plain', WH, '01', lod='nf', fit=(1, 1))
    for z_ in (z0 + .1, z1 - .1): m.wall((x0 + .5, z_), (x1 - .2, z_), TT, TT + 1.05, 'plain', (.36, .55, .52), (0, 1 if z_ > -16 else -1), kind='glass', fit=(2, 1), lod='n')
    for a, b in ((-43, -27), (-24, -6), (-3, 14), (17, 32)): bed(m, [(60.2, a), (60.2, (a + b) / 2), (60.2, b)], 1.5, .22, 'flowers', (.30, .235, .030), top=.5)       # yellow shrubs beside the walk
    bx = [(38.2, -55.5), (47.8, -54.8), (47.0, -45.2), (37.4, -45.9)]; by = max(m.H(*q) for q in bx) + 5.0                                    # the low white house at the corner of the yard
    for i in range(4): m.wall(bx[i], bx[(i + 1) % 4], by - 7, by, 'slab', (.86, .86, .85), nrm(bx[i], bx[(i + 1) % 4]) if area(bx) > 0 else tuple(-v for v in nrm(bx[i], bx[(i + 1) % 4])), lod='nf', scale=1.6)
    m.flat(bx, by, 'plaster', ROOF, lod='nf')
    # the forecourt along the avenue: a bed between the walk and the lawn, broken by ways to the doors; low lamps, benches, white stones
    for s0 in np.arange(6, float(np.dot(prow - np.array(p[0]), d)) - 12, 17): bed(m, [tuple(np.array(Q(s0)) + out * 3.6), tuple(np.array(Q(s0 + 12.5)) + out * 3.6)], 1.3); z = tuple(np.array(Q(s0 + 14.8)) + out * 3.4); bollard(m, *z); m.flat(turnwise([tuple(np.array(Q(s0 + 13.4)) + out * 2.1), tuple(np.array(Q(s0 + 16.2)) + out * 2.1), tuple(np.array(Q(s0 + 16.2)) + out * 6.5), tuple(np.array(Q(s0 + 13.4)) + out * 6.5)]), lambda a, b: m.D(a, b) + .05, 'slab', (.56, .53, .48), lod='nf')
    return m

# ------------------------------------------------------------------------------------------------ blue glass on a pale stone base: a tall block along the avenue and a curved wing towards the roundabout
def heights():
    """After photographs from four sides (the roundabout garden, the steps, the avenue, the yard behind; sources in docs/amategeko-kigali.md): two floors of pale stone with wide square openings; on it the tall block with dark blue
    glass, scattered darker and a few yellow strips, a slim stone blade at its corner; the lower wing curves inwards, its upright panes change between blue and slate, and ends in a second blade; stone with rows of windows behind.
    The outline is the one of the map; heights and the size of the panes are estimated from the photographs. No names or signs of firms."""
    q = M.house(-810, -230); m = start('heights', -792, -230, 134.0); p = m.L(q['p']); assert area(p) > 0; G = q['z2'] - m.base + .2; BEI, BE2, MET, GL = (.74, .67, .55), (.62, .56, .46), (.13, .14, .16), (1, 1, 1); m.rough = .07; m.metal = .78; m.home = .35; r = np.random.default_rng(12)
    BL = [(.046, .128, .262), (.052, .140, .280), (.038, .110, .232), (.062, .158, .305)]; SL = [(.046, .058, .078), (.036, .047, .064), (.060, .074, .096)]; YE = (.86, .62, .02); F1, F2 = 4.9, 4.5; PT = G + F1 + F2; FL = 3.7
    apron(m, along(turnwise(p), 6, True, list(range(1, len(p)))), 2.4, col=(.34, .325, .29)); cv = [p[k] for k in (4, 3, 2, 1, 0, 15, 14)]; front = smooth(p, {4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14}, 4); sh = [k for k in range(4 * len(p)) if k % 4 == 0 and k // 4 in {4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14}]
    B = along(front, 5.4, True, sh); N = len(B); m.home = .6; g0, g1, e1 = inset(B, 3.2), inset(B, 1.5), inset(B, .8); plinth(m, B, G, 'sand', (.50, .46, .39))
    for i in range(N):                                                               # the base
        j = (i + 1) % N; a, b, n = B[i], B[j], nrm(B[i], B[j]); l = math.dist(a, b); t = (-n[1], n[0]); at = lambda u, o=0: shift((a[0] + (b[0] - a[0]) * u / l, a[1] + (b[1] - a[1]) * u / l), n, o); back = n[1] < -.3 or n[0] > .75; pw = .55
        m.wall(a, b, G + F1 - .95, G + F1 + .25, 'slab', BEI, n, lod='nf', fit=(1, 1), uv=[(0, .5), (1, .5), (1, 0), (0, 0)]); m.wall(a, b, PT - 1.05, PT + 1.0, 'slab', BEI, n, lod='nf', fit=(1, 1), uv=[(0, .75), (1, .75), (1, 0), (0, 0)]); q0, q1 = shift(a, n, -.35), shift(b, n, -.35); m.wall(q1, q0, PT, PT + 1.0, 'cream', BE2, (-n[0], -n[1]), lod='n', fit=(1, 1)); m.quad((a[0], PT + 1, a[1]), (b[0], PT + 1, b[1]), (q1[0], PT + 1, q1[1]), (q0[0], PT + 1, q0[1]), 'cream', BEI, out=(0, 1, 0), fit=(1, 1), lod='nf')
        for u0, u1 in ((0, pw), (l - pw, l)): m.wall(at(u0), at(u1), G - .1, PT - 1.0, 'slab', BEI, n, lod='nf', fit=(1, 2), uv=[(.02, 1), (.24, 1), (.24, 0), (.02, 0)])
        for u, s_ in ((pw, 1), (l - pw, -1)):
            for y0, y1, d in ((G, G + F1 - .95, 3.2), (G + F1 + .25, PT - 1.05, 1.5)): m.wall(at(u, 0), at(u, -min(d, 1.2)), y0, y1, 'cream', BE2, (t[0] * s_, t[1] * s_), lod='n', fit=(1, 1))
        k0, k1 = (e1, e1) if back else (g0, g1); m.quad((a[0], G, a[1]), (b[0], G, b[1]), (k0[j][0], G, k0[j][1]), (k0[i][0], G, k0[i][1]), 'slab', (.58, .56, .52), out=(0, 1, 0), fit=(1, 1), lod='nf')
        m.wall(k0[i], k0[j], G, G + F1 - .95, 'store' if i % 3 else 'hall', GL, n, kind='lit', fit=(1, 1), lod='nf'); m.wall(k1[i], k1[j], G + F1 + .2, PT - 1.0, 'hall', GL, n, kind='lit', fit=(1, 1), lod='nf')
        for y, k_ in ((G + F1 - .95, k0), (PT - 1.05, k1)): m.quad((a[0], y, a[1]), (b[0], y, b[1]), (k_[j][0], y, k_[j][1]), (k_[i][0], y, k_[i][1]), 'soffit', (.70, .67, .60), out=(0, -1, 0), fit=(1, 1), lod='n', glow=0 if i % 2 else 1)
        m.quad((a[0], G + F1 + .25, a[1]), (b[0], G + F1 + .25, b[1]), (k1[j][0], G + F1 + .25, k1[j][1]), (k1[i][0], G + F1 + .25, k1[i][1]), 'slab', (.55, .53, .49), out=(0, 1, 0), fit=(1, 1), lod='n')
        if not back: rail(m, at(pw, -.15), at(l - pw, -.15), G + F1 + .25, n)
    m.flat(B, PT, 'gravel', ROOF, lod='nf', g=26)
    def glass(a, b, n, y0, nf, wing, wd=1.55):                                       # panes side by side; from afar each floor in wider pieces
        l = math.dist(a, b); k = max(1, round(l / wd)); at = lambda u, o=0: shift((a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u), n, o); y1 = y0 + nf * FL; run = 0
        for f in range(nf):
            y = y0 + f * FL; h = [0, FL * .5, FL]
            for i in range(k):
                u0, u1 = i / k, (i + 1) / k
                if wing: c = SL[int(r.integers(3))] if (i + f) % 2 == (r.random() < .12) else BL[int(r.integers(4))]; m.wall(at(u0), at(u1), y, y + FL, 'plain', c, n, kind='lit', fit=(1, 1), lod='n')
                else:
                    two = r.random() < .45
                    for z in (0, 1) if two else (0,): c = SL[int(r.integers(3))] if r.random() < .13 else BL[int(r.integers(4))]; m.wall(at(u0), at(u1), y + h[z], y + h[z + 1 if two else 2], 'plain', c, n, kind='lit', fit=(1, 1), lod='n')
            K = max(1, round(k / 4)); [m.wall(at(i / K), at((i + 1) / K), y, y + FL, 'plain', SL[0] if wing and (i + f) % 3 == 0 else BL[(i * 3 + f) % 4], n, kind='lit', fit=(1, 1), lod='f') for i in range(K)]
            m.wall(at(0, .03), at(1, .03), y - .05, y + .05, 'plain', MET, n, lod='n', scale=20)
        for i in range(0, k + 1, 1 if wing else 2): m.wall(at(max(0, i / k - .03 / l), .04), at(min(1, i / k + .03 / l), .04), y0, y1, 'plain', MET, n, lod='n', scale=40)
        if not wing:
            for i in range(k):
                q_ = r.random()
                if q_ < .30: f = int(r.integers(0, nf * 2 - 2)) * FL / 2; m.wall(at((i + .22) / k, .06), at((i + .72) / k, .06), y0 + f, y0 + f + FL, 'plain', YE if q_ < .22 else (.02, .10, .62), n, lod='nf', fit=(1, 1))
        m.wall(at(0, .05), at(1, .05), y1, y1 + .7, 'plain', (.055, .075, .12), n, lod='nf', scale=20)
    def stone(a, b, n, y0, nf, strip=None):                                          # pale stone with a window in each bay, one blue strip from top to bottom
        l = math.dist(a, b); k = max(1, round(l / 3.3)); at = lambda u, o=0: shift((a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u), n, o); y1 = y0 + nf * FL + .7; m.wall(a, b, y0, y1, 'cream', BEI, n, lod='nf')
        for i in range(k):
            if i == strip: m.wall(at(i / k, .05), at((i + 1) / k, .05), y0, y1 - .7, 'plain', BL[1], n, kind='lit', lod='nf', fit=(1, nf)); m.wall(at((i + .3) / k, .08), at((i + .6) / k, .08), y0 + FL * (nf - 2), y0 + FL * (nf - 1), 'plain', YE, n, lod='nf', fit=(1, 1)); continue
            for f in range(nf): y = y0 + f * FL + 1.0; m.wall(at((i + .26) / k, .03), at((i + .74) / k, .03), y, y + 1.75, 'plain', (.030, .060, .105), n, kind='lit', lod='nf', fit=(1, 1))
    def body_(P, kinds, nf, wing=0):                                                 # a storey block: what each side shows
        for i, kd in enumerate(kinds):
            a, b = P[i], P[(i + 1) % len(P)]; n = nrm(a, b)
            if kd == 'g': glass(a, b, n, PT, nf, wing)
            elif kd: stone(a, b, n, PT, nf, kd - 1 if kd > 1 else None)
        T = PT + nf * FL; m.flat(P, T + .25, 'gravel', ROOF, lod='nf', g=26)
    def blade(c, t, n, w, d, top, band=1):                                           # an upright slab of stone, w along t, d deep, with a dark strip of slats on its face
        P = turnwise([shift(shift(c, t, a * w / 2), n, o) for a, o in ((-1, 0), (1, 0), (1, -d), (-1, -d))])
        for i in range(4): m.wall(P[i], P[(i + 1) % 4], PT - .5, top, 'slab', BEI, nrm(P[i], P[(i + 1) % 4]), lod='nf', scale=1.1)
        m.flat(P, top, 'cream', BE2, lod='nf')
        if band: m.wall(shift(shift(c, t, -w * .22), n, .05), shift(shift(c, t, w * .38), n, .05), PT + .6, top - 1.2, 'louvre', (.045, .13, .30), n, lod='nf')
        for a, h in ((-.25, 3.4), (.1, 4.2), (.3, 2.8)): z = shift(shift(c, t, a * w), n, -d * .4); m.post(*z, top, top + h, .16, 'plain', (.72, .72, .72), n=4, scale=20, lod='nf'); m.post(*z, top + h * .45, top + h * .9, .42, 'plain', (.80, .80, .79), n=4, scale=20, lod='n')
    # the tall block: along the avenue, twenty metres deep, its short side to the roundabout
    w0, w1, w2 = (np.array(p[k]) for k in (4, 5, 6)); na = nrm(p[5], p[6]); na = na if na[0] < 0 else (-na[0], -na[1]); E = lambda v, d: tuple(np.array(v) - np.array(na) * d); W0 = (w0[0] + .6, w0[1] - 3.5); NF = 8
    A = turnwise([E(W0, .8), E((w1[0], w1[1]), .8), E((w2[0], w2[1] + 3), .8), E((w2[0], w2[1] + 3), 21), E(W0, 21)]); kd = []
    for i in range(len(A)): n = nrm(A[i], A[(i + 1) % len(A)]); kd.append('g' if n[0] < -.6 or n[1] > .6 else 7 if n[0] > .6 else 1)
    body_(A, kd, NF); T = PT + NF * FL; so = [i for i in range(len(A)) if nrm(A[i], A[(i + 1) % len(A)])[1] > .6][0]; a, b = A[so], A[(so + 1) % len(A)]; n = nrm(a, b); t = (-n[1], n[0]); east = a if a[0] > b[0] else b; blade(shift(shift(east, t, 1.6 if t[0] > 0 else -1.6), n, 1.6), t, n, 3.6, 9, T + 3.6)
    plant(m, *E((w1[0], w1[1] - 20), 11), T + .3, 9, 4, 2.2, (0, 1)); block(m, E((w1[0], w1[1] - 44), 11), 8, 5, T + .3, 2.8, (0, 1), 'cream', BE2)
    # the stone block behind it, towards the yard
    p7, p8 = p[7], p[8]; C = turnwise([E((w2[0], w2[1] + 4), 21), (p7[0] - .8, p7[1] + 4), (p8[0] - .8, p8[1]), E((w2[0], p8[1]), 21)]); body_(C, [0 if nrm(C[i], C[(i + 1) % 4])[0] < -.6 else 1 for i in range(4)], 4)
    # the wing: the curve of the map, set back over the base
    cur = [front[(16 - k) % len(front)] for k in range(0, 25)]; L = along(cur, 1.0, False); n_ = [nrm(L[min(i + 1, len(L) - 1)], L[max(0, i - 1)]) for i in range(len(L))]; n_ = [v if v[1] > 0 else (-v[0], -v[1]) for v in n_]; ins = [shift(L[i], n_[i], -3.0) for i in range(len(L))]
    ins = [q_ for q_ in ins if q_[0] > east[0] - 1.0]; ins = along(ins, 6.0, False); ins = [q_ for q_ in ins if math.dist(q_, cur[-1]) > 7]; bk = []
    for i in range(len(ins)): a, b = ins[max(0, i - 1)], ins[min(len(ins) - 1, i + 1)]; v = nrm(a, b); v = v if v[1] > 0 else (-v[0], -v[1]); bk.append(shift(ins[i], v, -15.5))
    NW = 4; TW = PT + NW * FL
    for i in range(len(ins) - 1):
        a, b, c, d = ins[i], ins[i + 1], bk[i + 1], bk[i]; v = nrm(a, b); v = v if v[1] > 0 else (-v[0], -v[1]); a_, b_ = (a, b) if nrm(a, b)[1] > 0 else (b, a); glass(a_, b_, v, PT, NW, 1); u = (-v[0], -v[1]); a_, b_ = (d, c) if np.dot(nrm(d, c), u) > 0 else (c, d); stone(a_, b_, u, PT, NW)
        m.flat(turnwise([a, b, c, d]), TW + .25, 'gravel', ROOF, lod='nf', g=26)
    i = len(ins) - 1; a, c = ins[i], bk[i]; d = np.array(a) - np.array(ins[i - 1]); d /= np.linalg.norm(d); v = nrm(ins[i - 1], a); v = v if v[1] > 0 else (-v[0], -v[1]); blade(shift(shift(a, d, 2.2), v, .9), tuple(d), v, 4.6, 17.5, TW + 4.6); plant(m, *((np.array(ins[len(ins) // 2]) + np.array(bk[len(ins) // 2])) / 2), TW + .3, 7, 3, 1.8, (1, 0))
    # the forecourt: along the whole curve a paved terrace on the level of the floor, wide low steps down to the lawn, cut by sloping beds with a clipped
    # hedge, a dark oval roof over the doors; palms stand in gaps of the terrace (landmarks.js). After KIG-KCC-COM-003 and -004
    OX, OZ = -850.9 + 792, -135 + 230; pol = lambda r_, a: (OX + r_ * math.cos(a), OZ + r_ * math.sin(a)); ang = lambda q: math.atan2(q[1] - OZ, q[0] - OX); mid = min(range(N), key=lambda i: math.dist(B[i], p[1])); n = nrm(B[mid - 1], B[mid + 1])
    A0, A1 = ang(p[4]) + .03, ang(p[14]) - .10; K = 44; RT, NS, DP = 74.2, 5, .62; lim = lambda a: min(math.dist((OX, OZ), q) for q in B if abs(ang(q) - a) < .09) + .5; AN = [A0 + (A1 - A0) * i / K for i in range(K + 1)]; RI = [lim(a) for a in AN]; SH = .66 / NS
    for i in range(K):
        a, b = AN[i], AN[i + 1]; v = (-math.cos((a + b) / 2), -math.sin((a + b) / 2)); beds = i % 11 in (4, 5); q = [pol(RT, a), pol(RT, b), pol(RI[i + 1], b), pol(RI[i], a)]; m.quad(*[(c[0], G - .02, c[1]) for c in q], 'slab', (.34, .325, .29), out=(0, 1, 0), lod='nf', fit=(1, 1))
        if beds:                                                                      # a sloping bed between two flights, its stone edge, grass and a hedge on top
            rr = RT - NS * DP; c = [pol(rr, a), pol(rr, b), pol(RT + .9, b), pol(RT + .9, a)]; m.quad((c[0][0], m.D(*c[0]) + .08, c[0][1]), (c[1][0], m.D(*c[1]) + .08, c[1][1]), (c[2][0], G + .34, c[2][1]), (c[3][0], G + .34, c[3][1]), 'leaf', (.085, .155, .030), out=(0, 1, 0), lod='nf', fit=(1, 1)); m.wall(c[3], c[2], G - .1, G + .34, 'plain', (.50, .47, .41), (-v[0], -v[1]), lod='n', fit=(1, 1))
            for e_, a_ in ((-1, a), (1, b)):
                if (i % 11 == 4) == (e_ < 0): s0, s1 = pol(rr, a_), pol(RT + .9, a_); t_ = (-math.sin(a_) * e_, math.cos(a_) * e_); m.quad((s0[0], m.D(*s0) - .2, s0[1]), (s1[0], G - .6, s1[1]), (s1[0], G + .40, s1[1]), (s0[0], m.D(*s0) + .16, s0[1]), 'plain', (.50, .47, .41), out=(t_[0], 0, t_[1]), lod='nf', fit=(1, 1))
            h0, h1 = pol(RT + .2, a), pol(RT + .2, b); w0, w1 = pol(RT - .7, a), pol(RT - .7, b); m.wall(w0, w1, G - .25, G + .78, 'leaf', (.050, .100, .020), v, lod='nf', fit=(1, 1)); m.quad((w0[0], G + .78, w0[1]), (w1[0], G + .78, w1[1]), (h1[0], G + .82, h1[1]), (h0[0], G + .82, h0[1]), 'leaf', (.095, .170, .035), out=(0, 1, 0), lod='nf', fit=(1, 1)); m.wall(h1, h0, G + .3, G + .82, 'leaf', (.05, .10, .02), (-v[0], -v[1]), lod='n', fit=(1, 1))
            continue
        for s_ in range(NS):                                                          # a dark riser under every pale tread
            ro, ri = RT - (s_ + 1) * DP, RT - s_ * DP; y = G - (s_ + 1) * SH; c = [pol(ro, a), pol(ro, b), pol(ri, b), pol(ri, a)]; lo = min(m.D(*c[0]), m.D(*c[1]))
            if y > lo - .05: m.wall(c[3], c[2], y, y + SH, 'plain', (.19, .18, .165), v, lod='n', fit=(1, 1)); m.quad(*[(u_[0], y, u_[1]) for u_ in c], 'plain', (.52, .50, .46), out=(0, 1, 0), lod='n', fit=(1, 1)); last = (c, y)
        m.quad(*[(u_[0], m.D(*u_) + (.10 if k_ < 2 else G - .02 - m.D(*u_)), u_[1]) for k_, u_ in enumerate((pol(RT - NS * DP, a), pol(RT - NS * DP, b), pol(RT, b), pol(RT, a)))], 'plain', (.50, .48, .44), out=(0, 1, 0), lod='f', fit=(1, 1)); m.wall(last[0][0], last[0][1], last[1] - .5, last[1], 'plain', (.40, .38, .34), v, lod='n', fit=(1, 1))
    for a_, e_ in ((A0, -1), (A1, 1)): s0, s1 = pol(RT, a_), pol(RI[0 if e_ < 0 else K], a_); m.wall(s0, s1, G - 1.2, G - .02, 'sand', (.50, .46, .39), (-math.sin(a_) * e_, math.cos(a_) * e_), lod='nf', fit=(2, 1))
    for i in range(2, K, 4):
        if i % 11 not in (4, 5): c = pol(RT + 1.3, AN[i]); m.post(*c, G - .02, G + 4.2, .09, 'plain', (.10, .10, .11), n=5, lod='n', fit=(1, 1)); m.beam((c[0] - .28, G + 4.25, c[1] - .28), (c[0] + .28, G + 4.25, c[1] + .28), .34, .08, 'plain', (.10, .10, .11), lod='n', fit=(1, 1)); m.quad((c[0] - .2, G + 4.20, c[1] - .2), (c[0] + .2, G + 4.20, c[1] - .2), (c[0] + .2, G + 4.20, c[1] + .2), (c[0] - .2, G + 4.20, c[1] + .2), 'plain', (.95, .90, .78), out=(0, -1, 0), fit=(1, 1), lod='n', glow=1)
    print('steps', [round(v_, 1) for a in AN[::3] + [AN[-1]] for v_ in (pol(RT - NS * DP, a)[0] - 792, pol(RT - NS * DP, a)[1] - 230)]); print('palms', [[round(pol(RT + 2.4, AN[i])[0] - 792, 1), round(pol(RT + 2.4, AN[i])[1] - 230, 1)] for i in range(1, K, 4)])
    c0 = shift(B[mid], n, .6); ov = turnwise([(c0[0] + (-n[1]) * 5.2 * math.cos(k / 14 * 6.283) + n[0] * 2.6 * math.sin(k / 14 * 6.283), c0[1] + n[0] * 5.2 * math.cos(k / 14 * 6.283) + n[1] * 2.6 * math.sin(k / 14 * 6.283)) for k in range(14)]); y = G + F1 - 1.1
    m.flat(ov, y + .35, 'plain', (.20, .20, .21), lod='nf', g=8); m.flat(ov, y, 'soffit', (.50, .46, .40), up=-1, lod='n', glow=1); [m.wall(ov[i], ov[(i + 1) % 14], y, y + .35, 'plain', (.30, .30, .31), nrm(ov[i], ov[(i + 1) % 14]), lod='nf', fit=(1, 1)) for i in range(14)]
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

NAMES = dict(kcc=kcc, radisson=radisson, garden=garden, kbc=kbc, heights=heights, city=city)       # parliament, stadium, arena: world_landmarks2.py; gishushu, remera, giporoso: world_landmarks3.py
if __name__ == '__main__':
    n = sys.argv[1]; m = NAMES[n]() if n in NAMES else getattr(__import__('world_monuments' if n in ('ingagi', 'cityhall', 'inka', 'umucukuzi', 'isoko') else 'world_landmarks5' if n == 'igorofa' else 'world_landmarks4' if n in PARTS else 'world_landmarks3' if n in ('gishushu', 'remera', 'giporoso') else 'world_landmarks2'), n)(); print(n, 'middle', m.c, 'base', m.base, 'pieces', sum('n' in q[8] for q in m.Q), sum('f' in q[8] for q in m.Q)); m.light(m.H, 190, 9) if n in ('stadium', 'arena') else m.light(m.H); m.write()
