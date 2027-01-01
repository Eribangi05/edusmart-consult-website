"""Well-known buildings on other parts of the larger map, for world_landmarks.py: tower and plaza (city centre), airport (Kanombe).
REAL: outlines, places and ground, from the map files of the game. Heights, facades and roofs are an approximation after openly published photographs
that were looked at (never used as a picture); docs/amategeko-references.md names them. No company names and no logos.
The place of the V-shaped sign at the airport is our choice: the photographs show it at the entrance, not where exactly."""
from world_landmarks3 import *
from world_landmarks2 import word, LETTER
LETTER.update(K=[(0, 0, 0, 1), (0, .45, .85, 1), (.25, .62, .92, 0)], L=[(0, 1, 0, 0), (0, 0, .8, 0)], P=[(0, 0, 0, 1), (0, 1, .7, 1), (.7, 1, .92, .76), (.92, .76, .7, .48), (.7, .48, 0, .48)],
    G=[(.95, .8, .7, 1), (.7, 1, .3, 1), (.3, 1, 0, .7), (0, .7, 0, .3), (0, .3, .3, 0), (.3, 0, .95, 0), (.95, 0, .95, .48), (.95, .48, .55, .48)])
PANEL, GREEN, DEEP = (.74, .75, .75), (.34, .80, .74), (.20, .31, .52)
def lattice(m, p, y, h, w0, w1, n, col=WHITE, bend=1.0, lod='nf', k=.22):            # a mast of steel bars, four legs that come together
    W = lambda s: (w1 + (w0 - w1) * (1 - s) ** bend) / 2; C = [(-1, -1), (1, -1), (1, 1), (-1, 1)]; P = lambda c, s: (p[0] + C[c % 4][0] * W(s), y + h * s, p[1] + C[c % 4][1] * W(s))
    for i in range(n):
        a, b = i / n, (i + 1) / n
        for c in range(4):
            m.beam(P(c, a), P(c, b), k, k, 'plain', col, '01', scale=30, lod=lod); m.beam(P(c, a), P(c + 1, b), k * .6, k * .6, 'plain', col, '01du', scale=30, lod='n'); m.beam(P(c + 1, a), P(c, b), k * .6, k * .6, 'plain', col, '01lr', scale=30, lod='n'); m.beam(P(c, b), P(c + 1, b), k * .7, k * .7, 'plain', col, '01du', scale=30, lod='n')
    m.post(*p, y + h, y + h * 1.14, .16, 'plain', col, scale=30, lod=lod)

# ------------------------------------------------------------------------------------------------ the tall tower of curved blue glass, its top rising to one end
def tower():
    m = begin('tower', 107, -551, 33.0, [(60, -560), (160, -560), (107, -630), (160, -500), (20, -600)]); m.rough = .07; m.home = .35; P, G = own(m, 107, -551); plinth(m, P, G); Q = smooth(P, set(), 2); Q = turnwise(Q); fh, nf = 3.35, 20; n = len(Q); F1 = G + 5.2
    ax = np.array((.64, -.77)); s = [float(np.dot(q, ax)) for q in Q]; lo, hi = min(s), max(s); T = F1 + (nf - 1) * fh; top = lambda q: T + 1.2 + 7.5 * max(0, (float(np.dot(q, ax)) - lo) / (hi - lo)) ** 1.3
    apron(m, P, .9); I = inset(Q, 1.6)
    for i in range(n):
        j = (i + 1) % n; a, b = Q[i], Q[j]; w = nrm(a, b); ns = [(*nrm(Q[i - 1], Q[j]),), (*nrm(Q[i], Q[(j + 1) % n]),)]; ns = [(v[0], 0, v[1]) for v in (ns[0], ns[1], ns[1], ns[0])]
        m.wall(I[i], I[j], G, F1, 'hall', CLEAR, w, kind='lit', fit=(1, 1), lod='nf'); m.quad((a[0], F1, a[1]), (b[0], F1, b[1]), (I[j][0], F1, I[j][1]), (I[i][0], F1, I[i][1]), 'soffit', OFF, out=(0, -1, 0), fit=(1, 1), lod='n')
        if i % 2 == 0: m.post(*shift(a, nrm(Q[i - 1], Q[j]), -.6), G, F1, .8, 'plain', PANEL, n=8, scale=4)
        for f in range(nf - 1): y = F1 + f * fh; m.wall(a, b, y + .28, y + fh, 'ribbon', (.27, .55, .95), w, kind='lit', fit=(1, 1), lod='nf', ns=ns); m.wall(a, b, y, y + .28, 'plain', (.10, .22, .40), w, fit=(1, 1), lod='nf')
        ta, tb = top(a), top(b); m.quad((a[0], T, a[1]), (b[0], T, b[1]), (b[0], tb, b[1]), (a[0], ta, a[1]), 'ribbon', (.22, .46, .82), out=(w[0], 0, w[1]), kind='lit', fit=(1, 1), lod='nf', ns=ns, glow=0)
        e, g = shift(a, w, .12), shift(b, w, .12); m.quad((e[0], ta - .35, e[1]), (g[0], tb - .35, g[1]), (g[0], tb + .25, g[1]), (e[0], ta + .25, e[1]), 'plain', (.13, .24, .40), out=(w[0], 0, w[1]), fit=(1, 1), lod='nf')
        if ta > T + 3.4 and tb > T + 3.4: u = lambda s_: shift((a[0] + (b[0] - a[0]) * s_, a[1] + (b[1] - a[1]) * s_), w, .06); m.wall(u(.3), u(.7), T + 1.0, min(ta, tb) - 1.3, 'plain', (.05, .07, .10), w, fit=(1, 1), lod='nf')
    m.flat(Q, T + .1, 'gravel', ROOF, lod='nf'); c = np.mean(Q, 0); block(m, tuple(c), 9, 7, T + .1, 3.0, tuple(ax), 'plaster', OFF); e = Q[int(np.argmax(s))]; e = (e[0] * .86 + c[0] * .14, e[1] * .86 + c[1] * .14); lattice(m, e, T, 22, 1.5, .9, 9, (.62, .63, .64), k=.16)
    return m

# ------------------------------------------------------------------------------------------------ the city centre: the green glass slab with the white mast, the three towers of white panels
def slab_(m, c, t, w, d, y0, nf, fh):
    r = (-t[1], t[0]); P = lambda a, b: (c[0] + t[0] * a + r[0] * b, c[1] + t[1] * a + r[1] * b); R = turnwise([P(-w / 2, -d / 2), P(w / 2, -d / 2), P(w / 2, d / 2), P(-w / 2, d / 2)]); T = y0 + nf * fh; H = T + 5.0
    for a, b, n in edges(R):                                                        # a white frame, in it the field of green glass, a little in front
        L = math.dist(a, b); u = lambda s, o=0: shift((a[0] + (b[0] - a[0]) * s / L, a[1] + (b[1] - a[1]) * s / L), n, o); e = 4.2 if L > 25 else 3.0
        for s0, s1 in ((0, e), (L - e, L)): m.wall(u(s0), u(s1), y0, T, 'clad', PANEL, n, lod='nf'); q = u((s0 + s1) / 2); k = ((b[0] - a[0]) / L, (b[1] - a[1]) / L); [m.wall((q[0] - k[0] * .5 + n[0] * .05, q[1] - k[1] * .5 + n[1] * .05), (q[0] + k[0] * .5 + n[0] * .05, q[1] + k[1] * .5 + n[1] * .05), y0 + f * fh + 1.0, y0 + f * fh + 2.3, 'plain', (.10, .17, .18), n, fit=(1, 1), lod='n') for f in range(nf)]
        g0, g1 = u(e, .5), u(L - e, .5); k = max(2, round((L - 2 * e) / 3.4))
        for f in range(nf):
            y = y0 + f * fh; m.wall(g0, g1, y, y + .5, 'plain', (.20, .50, .47), n, fit=(1, 1), lod='nf')
            for i in range(k): p, q = cell(m, g0, g1, k, i); m.wall(p, q, y + .5, y + fh, 'ribbon', GREEN, n, kind='lit', fit=(1, 1), lod='nf')
        for q, sg in ((g0, -1), (g1, 1)): z = shift(q, n, -.5); m.wall(q, z, y0, T, 'plain', (.30, .55, .52), ((b[0] - a[0]) / L * sg, (b[1] - a[1]) / L * sg), fit=(1, 1), lod='nf')
        m.wall(a, b, T, H, 'clad', PANEL, n, lod='nf'); k = max(3, round(L / 3.2)); [m.wall(shift(cell(m, a, b, k, i)[0], n, .05), shift(cell(m, a, b, k, i)[1], n, .05), T + 1.5, T + 1.7, 'plain', (.35, .37, .38), n, fit=(1, 1), lod='n') for i in range(k)]
        m.wall(u(-.6, .6), u(L + .6, .6), H - .5, H, 'plain', WHITE, n, fit=(2, 1), lod='nf')
    O = inset(R, -.6); m.flat(O, H, 'gravel', ROOF, lod='nf'); m.flat(O, H - .5, 'soffit', OFF, up=-1, lod='n'); block(m, c, w * .5, d * .55, H, 2.6, t, 'clad', PANEL); lattice(m, c, H + 2.6, 21, 13, 2.2, 8, bend=2.2, k=.34); return R
def plaza():
    m = begin('plaza', 130, -212, 32.0, [(170, -290), (190, -270), (225, -215), (225, -150), (90, -260), (70, -160), (50, -250), (125, -250)]); m.rough = .08; m.home = .4; WP = ('clad', PANEL)
    # the podium with its round side to the roundabout, the slab on it
    P, G = own(m, 176, -203); plinth(m, P, G); apron(m, P, .7); Q = along(P, 7.5, True, list(range(1, len(P)))); h = 4.4
    for a, b, n in edges(Q): grid(m, a, b, G, 2, h, 3.8, ('hall', 'lobby') if 1 else (), (.80, 1., .96), .8, WP, .5)
    roof(m, P, G + 2 * h, 1.1, *WP); c = tuple(np.mean(turnwise(P), 0)); c = (c[0] + 1, c[1] + 6); slab_(m, c, (.985, .17), 42, 24, G + 2 * h, 15, 3.45)
    # the two high towers of white panels with deep blue glass: the first with the pointed arch towards the street
    for (x, z), nf, arch in (((113, -226), 11, True), ((105, -196.6), 17, False)):
        P, G = own(m, x, z); plinth(m, P, G); apron(m, P, .7); fh = 3.5; h1 = 4.6; E = edges(P); big = max(range(len(E)), key=lambda i: math.dist(*E[i][:2]) + (30 if m.seen(*E[i]) and E[i][2][1] < -.5 else 0)) if arch else -1; T = G + h1 + nf * fh
        for i, (a, b, n) in enumerate(E):
            L = math.dist(a, b)
            if L < 2.5: m.wall(a, b, G, T, *WP, n, lod='nf'); continue
            grid(m, a, b, G, 1, h1, 4.2, ('hall', 'store'), CLEAR, .7, WP, .7)
            if i != big: grid(m, a, b, G + h1, nf, fh, 3.7, ('ribbon', 'office2'), DEEP, 1.15, WP, .9 if L < 12 else .6, out=.1, dep=.25); continue
            u = lambda s, o=0: shift((a[0] + (b[0] - a[0]) * s, a[1] + (b[1] - a[1]) * s), n, o); y0 = G + h1; grid(m, a, u(.24), y0, nf, fh, 3.6, ('ribbon', 'office2'), DEEP, 1.15, WP, .5, out=.1); grid(m, u(.9), b, y0, nf, fh, 3.6, ('ribbon',), DEEP, 1.15, WP, .5, out=.1)
            # the arch: a pointed oval of white ribs, floors of blue glass inside it, white panels outside
            A = lambda v: .33 * L * max(0., 1 - abs(v) ** 2.2); mid = .57; top = T + 2.2; H = top - y0; N = nf * 2
            m.wall(u(.24), u(.9), y0, T + .9, *WP, n, lod='nf')
            for f in range(nf):
                ya = y0 + f * fh + .5; yb = ya + fh - .95; v = ((ya + yb) / 2 - y0) / H; w = A(max(0, (v - .35) / .65) if v > .35 else (v - .35) / .75) / L; 
                if w < .05: continue
                k = max(1, round(2 * w * L / 3.6)); [m.wall(*cell(m, u(mid - w, .30), u(mid + w, .30), k, i_), ya, yb, 'ribbon', DEEP, n, kind='lit', fit=(1, 1), lod='nf') for i_ in range(k)]; m.wall(u(mid - w, .34), u(mid + w, .34), yb, yb + .95, 'plain', PANEL, n, fit=(3, 1), lod='nf')
            for sg in (-1, 1):
                pr = None
                for k in range(N + 1):
                    v = k / N; w = A((v - .35) / .65 if v > .35 else (v - .35) / .75) / L + .012; q = u(mid + sg * w, .55); q = (q[0], y0 + v * H, q[1])
                    if pr: m.beam(pr, q, .9, .55, 'plain', WHITE, '01', scale=20, lod='nf')
                    pr = q
        roof(m, P, T, 1.3, *WP); c = tuple(np.mean(P, 0)); block(m, c, 9, 6, T, 3.4, nrm(*P[:2]), 'plaster', OFF); plant(m, c[0] + 7, c[1] + 3, T, 4, 3, 1.8)
    return m

# ------------------------------------------------------------------------------------------------ the terminal: slanting white fins round a low building with brown roofs, and the sign at the entrance
def airport():
    EY = [(-900, 0), (-850, -8), (-780, -5), (-980, 30), (-905, 100), (-720, 80), (-735, 20)]; m = begin('airport', -813, 75, 46.0, EY); m.rough = .12; m.home = .7; P, G = own(m, -805, 75); BRN = (.20, .085, .06); FIN = (.80, .78, .71); plinth(m, P, G, 'brick', (.36, .20, .14)); apron(m, P, 1.5); h = 8.2; T = G + h; I = inset(P, 1.4)
    for (a, b, n), (c, d, _) in zip(edges(P), edges(I)):
        L = math.dist(a, b); k = max(1, round(L / 3.3)); t = ((b[0] - a[0]) / L, (b[1] - a[1]) / L)
        grid(m, c, d, G, 2, h / 2, 3.3, ('lobby', 'hall'), (.72, .74, .74), .7, ('plain', (.24, .19, .16)), 0, dep=.1)
        m.quad((a[0], G, a[1]), (b[0], G, b[1]), (d[0], G, d[1]), (c[0], G, c[1]), 'paving', PAVE, out=(0, 1, 0), fit=(1, 1), lod='n')
        if L < 4: continue
        for i in range(k):                                                          # the fins lean out towards the top, as on the photographs
            s = (i + .5) / k * L; B = lambda o, sd: (a[0] + t[0] * (s + sd) + n[0] * o, a[1] + t[1] * (s + sd) + n[1] * o); lo, hi = .1, 2.3; pr = ((lo - .9, G), (lo + .25, G), (hi + .35, T + .6), (hi - .9, T + .6))
            for sd in (-.35, .35): m.quad(*[(*B(o, sd)[:1], y, B(o, sd)[1]) for o, y in pr], 'cream', FIN, out=(t[0] * sd, 0, t[1] * sd), fit=(1, 1), lod='nf')
            for (o0, y0), (o1, y1) in ((pr[1], pr[2]), (pr[2], pr[3])): p = B(o0, -.35), B(o0, .35), B(o1, .35), B(o1, -.35); m.quad((p[0][0], y0, p[0][1]), (p[1][0], y0, p[1][1]), (p[2][0], y1, p[2][1]), (p[3][0], y1, p[3][1]), 'cream', FIN, out=(n[0], .2, n[1]), fit=(1, 1), lod='nf')
    O = inset(P, -1.0); ext(m, O, T - .9, T, 'plain', BRN, under=True); m.flat(O, T, 'gravel', ROOF, lod='nf')
    # the upper floor, set back, under a second brown roof with stub beams
    U = [q for q in inset(P, 15)]; c = np.mean(P, 0); U = turnwise([(c[0] + x, c[1] + z) for x, z in ((-46, -14), (18, -26), (42, 2), (30, 24), (-42, 20))]); [grid(m, a, b, T, 1, 3.6, 4.0, ('office2', 'lobby'), (.60, .66, .66), .5, ('plain', (.24, .19, .16)), 0, dep=.1) for a, b, n in edges(U)]
    V = inset(U, -3.2); ext(m, V, T + 3.6, T + 5.2, 'plain', BRN, under=True); m.flat(V, T + 5.2, 'metal', (.24, .11, .08), lod='nf')
    for a, b, n in edges(V):
        k = max(1, round(math.dist(a, b) / 11))
        for i in range(k): p = cell(m, a, b, k, i); p = tuple((p[0][j] + p[1][j]) / 2 for j in (0, 1)); e, g = shift(p, n, .5), shift(p, n, -2); m.beam((g[0], T + 5.3, g[1]), (e[0], T + 7.0, e[1]), 1.0, .7, 'cream', (.56, .45, .33), lod='nf')
    # the board over the way in, on the side of the drive (north)
    a, b, n = max(edges(P), key=lambda q: math.dist(q[0], q[1]) * max(0, -q[2][1])); mid = tuple((a[i] + b[i]) / 2 for i in (0, 1)); t = (n[1], -n[0]); w = 11.5; q = lambda s, o: (mid[0] + t[0] * s + n[0] * o, mid[1] + t[1] * s + n[1] * o)
    Y = T - .6; m.wall(q(-w, 3.0), q(w, 3.0), Y, Y + 2.0, 'plain', WHITE, n, fit=(3, 1), lod='nf', glow=2); m.wall(q(-w, 2.7), q(w, 2.7), Y, Y + 2.0, 'plain', DARK, (-n[0], -n[1]), fit=(3, 1), lod='n'); word(m, 'KIGALI INTERNATIONAL AIRPORT', lambda s: (q(s, 3.02), n), Y + .55, .92, (.05, .09, .24), depth=.06, glow=0)
    # the sign where the drive leaves the avenue: two posts that lean apart and a white board, readable from both sides
    x, z = -1004.3 - m.c[0], 32.5 - m.c[1]; y = m.D(x, z); t = (.905, -.425); n = (-.425, -.905); q = lambda s, o: (x + t[0] * s + n[0] * o, z + t[1] * s + n[1] * o)
    for sg in (-1, 1):
        c4 = [(sg * 2.2, 0), (sg * 3.3, 0), (sg * 4.9, 9.2), (sg * 3.7, 9.2)]
        for o in (-.45, .45): m.quad(*[(q(s, o)[0], y - .4 + v, q(s, o)[1]) for s, v in c4], 'cream', FIN, out=(n[0] * o, 0, n[1] * o), fit=(1, 2), lod='nf')
        for i, j in ((1, 2), (2, 3), (3, 0)): (s0, v0), (s1, v1) = c4[i], c4[j]; m.quad(*[(q(s, o)[0], y - .4 + v, q(s, o)[1]) for s, v, o in ((s0, v0, -.45), (s0, v0, .45), (s1, v1, .45), (s1, v1, -.45))], 'cream', FIN, out=(t[0] * (1 if i == 1 else -1) * sg, .1 if i != 2 else 3, t[1] * (1 if i == 1 else -1) * sg), fit=(1, 1), lod='nf')
    for o in (-1, 1):
        nn = (n[0] * o, n[1] * o); r = (nn[1], -nn[0]); a, b = q(-4.6, .62 * o), q(4.6, .62 * o); m.wall(a, b, y + 3.2, y + 6.4, 'plain', WHITE, nn, fit=(2, 1), lod='nf', glow=2); at = lambda s: ((x + r[0] * s + nn[0] * .63, z + r[1] * s + nn[1] * .63), nn); word(m, 'KIGALI', at, y + 4.95, .80, (.05, .09, .24), depth=.05, glow=0); word(m, 'INTERNATIONAL AIRPORT', at, y + 3.85, .52, (.05, .09, .24), depth=.05, glow=0)
    for v, up in ((3.2, -1), (6.4, 1)): p = [q(-4.6, -.62), q(4.6, -.62), q(4.6, .62), q(-4.6, .62)]; m.quad(*[(k[0], y + v, k[1]) for k in p], 'plain', WHITE, out=(0, up, 0), fit=(1, 1), lod='nf')
    for s in (-4.6, 4.6): m.wall(q(s, -.62), q(s, .62), y + 3.2, y + 6.4, 'plain', WHITE, (t[0] * s, t[1] * s), fit=(1, 1), lod='nf')
    return m
