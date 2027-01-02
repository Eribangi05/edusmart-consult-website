"""The middles of real roundabouts, each with its own monument, for world_landmarks.py: ingagi and cityhall (Kigali City Hall).
REAL: the place, from the map files of the game. Sizes are estimated from people, cars and the island on openly published photographs that were looked at
(never used as a picture); docs/amategeko-references.md names them. The figures are plain forms of our own (world_monuments_lib.py), not copies."""
from world_landmarks3 import *
from world_monuments_lib import *
from world_landmarks import start, shift, ball, plinth, block, OFF, ROOF, DARK
from world_landmarks4 import word, LETTER                                            # again: the line above brings names of its own
LETTER.update(J=[(.8, 1, .8, .25), (.8, .25, .55, 0), (.55, 0, .25, 0), (.25, 0, 0, .25)], Y=[(0, 1, .5, .48), (1, 1, .5, .48), (.5, .48, .5, 0)], W=[(0, 1, .3, 0), (.3, 0, .6, .8), (.6, .8, .9, 0), (.9, 0, 1.2, 1)], C=[(.95, .8, .7, 1), (.7, 1, .3, 1), (.3, 1, 0, .7), (0, .7, 0, .3), (0, .3, .3, 0), (.3, 0, .7, 0), (.7, 0, .95, .2)])
GREY, LGREY, ASH = (.20, .235, .25), (.40, .45, .47), (.27, .275, .27)
def around(m, r0, r1, y0, y1, tile, col, n=36, up=None, lod='nf', fit=(1, 1), smooth=True, a0=0., a1=2 * math.pi):        # a ring; y0, y1: heights, or questions about the ground
    Yf = lambda y, p: y(*p) if callable(y) else y
    for i in range(n):
        a, b = a0 + (a1 - a0) * i / n, a0 + (a1 - a0) * (i + 1) / n; p = lambda r, k: (r * math.cos(k), r * math.sin(k)); q = [p(r1, a), p(r1, b), p(r0, b), p(r0, a)]; c = (math.cos((a + b) / 2), math.sin((a + b) / 2)); l = math.hypot(r1 - r0, Yf(y1, q[0]) - Yf(y0, q[3])) or 1
        nr, ny = ((Yf(y1, q[0]) - Yf(y0, q[3])) / l, -(r1 - r0) / l); s_ = 1 if nr >= 0 else -1; ns = None if up or not smooth else [(math.cos(k) * nr * s_, ny * s_, math.sin(k) * nr * s_) for k in (a, b, b, a)]
        m.quad(*[(v[0], Yf(y1 if j < 2 else y0, v), v[1]) for j, v in enumerate(q)], tile, col(i) if callable(col) else col, out=up or (c[0] * nr * s_, ny * s_, c[1] * nr * s_), lod=lod, fit=fit, ns=ns)
def solid(m, part, h, tris, face, col, at, s=1., turn=0., far=0, kind='sheen'):       # a figure of world_monuments_lib.py; at: x, height, z; turn: 0 looks north, grows to its left
    c, t = math.cos(turn), math.sin(turn)
    for (V, N, T), lod in [(mesh(part, h, tris, face), 'n')] + ([(mesh(part, h * 2.2, far), 'f')] if far else []):
        R = lambda v: np.c_[-(v[:, 0] * t + v[:, 1] * c), v[:, 2], -(v[:, 0] * c - v[:, 1] * t)]; P, Q = R(V) * s + V3(*at), R(N)
        for a, b, d in T: m.tri(P[a], P[b], P[d], 'plain', col, out=Q[a] + Q[b] + Q[d], ns=[Q[a], Q[b], Q[d], Q[d]], fit=(1, 1), kind=kind, lod=lod, uv=[(.5, .5)] * 4)
def leaf(m, p, an, el, L, w, c0, c1, droop=.5, lod='n', W=((.55, 1.), (1., .72), (.72, .04))):      # a long pointed leaf in a few pieces, its halves of two tones
    d = (math.cos(an), math.sin(an)); t = (-d[1], d[0]); pts = []; x, y = 0., 0.; e = el; N = len(W)
    for k in range(N + 1): pts.append((p[0] + d[0] * x, p[1] + y, p[2] + d[1] * x)); x += L / N * math.cos(e); y += L / N * math.sin(e); e -= droop * (k + 1) * 1.5 / N
    for k, (w0, w1) in enumerate(W):
        a, b = pts[k], pts[k + 1]
        for g, c in ((-1, c0), (1, c1)): m.quad(a, (a[0] + t[0] * w * w0 / 2 * g, a[1] + w * w0 * .12, a[2] + t[1] * w * w0 / 2 * g), (b[0] + t[0] * w * w1 / 2 * g, b[1] + w * w1 * .12, b[2] + t[1] * w * w1 / 2 * g), b, 'plain', tuple(v * (.55 + .6 * k / N) for v in c), fit=(1, 1), n=(d[0] * -.35, .9, d[1] * -.35), lod=lod, shade=k == 0)
def agave(m, x, y, z, s=1., n=24):
    for i in range(n): k = i / n; leaf(m, (x, y, z), i * 2.399963 + .2, math.radians(84 - 66 * k ** .8), s * (1.05 + .15 * math.sin(i * 7)), .135 * s, (.62, .58, .17), (.20, .30, .07), .10 + .30 * k, 'nf' if i % 4 == 0 else 'n')
def dracaena(m, x, y, z, s=1.):                                                     # red leaves on a few thin stems
    for j in range(3):
        a = j * 2.2; q = (x + .17 * s * math.cos(a), z + .17 * s * math.sin(a)); h = y + s * (.35 + .17 * (j * 2 % 3)); m.post(*q, y, h, .035, 'plain', (.10, .07, .05), n=3, lod='n', fit=(1, 1))
        for i in range(11): leaf(m, (q[0], h - .05 + i * .012, q[1]), i * 2.4 + j, math.radians(78 - 72 * i / 11), .47 * s, .085 * s, (.30, .022, .060), (.17, .018, .040), .35, 'n', ((.4, 1.), (1., .04)))
def palm(m, x, y, z, s=1., pot=(.030, .060, .035)):                                 # a feather palm in a glazed pot
    f = [(.24, 0), (.36, .25), (.40, .48), (.36, .62), (.40, .68)]
    for (r0, y0), (r1, y1) in zip(f, f[1:]):
        for i in range(12): a, b = i / 12 * 6.2832, (i + 1) / 12 * 6.2832; v = [(x + r * math.cos(k), y + h, z + r * math.sin(k)) for r, h, k in ((r0, y0, a), (r0, y0, b), (r1, y1, b), (r1, y1, a))]; m.quad(*v, 'plain', pot, kind='sheen', ns=[(math.cos(k), .1, math.sin(k)) for k in (a, b, b, a)], fit=(1, 1), lod='nf')
    m.flat(turnwise([(x + .36 * math.cos(-i * .7854), z + .36 * math.sin(-i * .7854)) for i in range(8)]), y + .60, 'plain', (.06, .045, .03), lod='n')
    for j in range(3):
        bx, bz = x + .10 * math.cos(j * 2.1), z + .10 * math.sin(j * 2.1); h = y + .6 + s * (.55 + .28 * j); m.post(bx, bz, y + .55, h, .055, 'plain', (.30, .30, .13), n=4, lod='nf', fit=(1, 1))
        for i in range(5):
            an = i * 1.2566 + j * .8; e = math.radians(68 - 9 * (i % 3)); p = np.array((bx, h, bz)); d = (math.cos(an), math.sin(an)); L = s * 1.25 / 7; pr = p
            for k in range(7):
                p = pr + V3(d[0] * math.cos(e), math.sin(e), d[1] * math.cos(e)) * L; e -= .24; m.beam(tuple(pr), tuple(p), .016, .016, 'plain', (.30, .27, .06), '01rl', lod='n', fit=(1, 1))
                for g in (-1, 1):
                    for h_ in (0, .5):
                        l = s * .36 * math.sin(.55 + 2.3 * (k + h_ + .3) / 7); t = V3(-d[1] * g, 0, d[0] * g); q = pr + (p - pr) * h_; tip = q + t * l * .78 + V3(d[0], 0, d[1]) * l * .55 - V3(0, l * .36, 0); w = (p - pr) * .26; c = tuple(v * (.55 + .5 * (i * 5 + k * 3 + g) % 1.) for v in ((.085, .155, .022) if (i + k) % 4 else (.19, .20, .035))); m.quad(tuple(q), tuple(q + w), tuple((q + w + tip) / 2 + w * .9), tuple(tip), 'plain', c, n=(t[0] * .3, .9, t[2] * .3), fit=(1, 1), lod='nf' if k % 2 and not h_ else 'n', shade=False)
                pr = p
def island(m, R, Y, rise=.16, pave=(.33, .25, .19)):                                 # kerb stones in black and white round a paved island
    n = round(2 * math.pi * R / .62 / 2) * 2; KB = lambda i: (.80, .80, .77) if i % 2 else (.030, .030, .032); T = lambda a, b: Y(a, b) + rise
    around(m, R, R, lambda a, b: Y(a, b) - .25, T, 'plain', KB, n, smooth=False); around(m, R - .17, R, T, T, 'plain', KB, n, up=(0, 1, 0)); around(m, R - 1.5, R - .17, T, T, 'paving', pave, 30, up=(0, 1, 0)); return T

# ------------------------------------------------------------------------------------------------ the gorilla family before the City Hall of Kigali (30.06098, -1.94839)
def ingagi():
    """after Commons: Cok gorilla monument 1, Cok gorilla right side (J. Niyigena), Gorilla statues, Gorilla statues in Kigali city (Rosemura250), Ingagi mu mujyi wa Kigali,
    Ingagi za Roundpoint (EmmysonB), Kigali city gorilla monument (Schlawgclart). Painted grey, as on the pictures of 2024 and 2025; yellow, green and blue in 2022"""
    X, Z = 259.3, -7.6; m = start('ingagi', X, Z, round(M.H(X, Z), 2)); Y = m.D; m.thin = .05; m.rough = .3; m.sheen = .36; R = 5.2; T = island(m, R, Y)
    F = max(Y(4.2 * math.cos(k), 4.2 * math.sin(k)) for k in range(7)) + .24; P = lambda r, a, o=0: (r * math.cos(a) - o * math.sin(a), r * math.sin(a) + o * math.cos(a))
    around(m, 3.85, 3.85, lambda a, b: Y(a, b) - .1, F, 'concrete', (.10, .10, .105)); around(m, .9, 3.85, F, F, 'concrete', (.25, .225, .205), up=(0, 1, 0))
    # the drum of dark pebbles, its grey band and the bowl
    around(m, 1.30, 1.30, F, F + 2.02, 'gravel', (.042, .042, .046), 28, fit=(1, 2)); around(m, 1.34, 1.34, F + 1.94, F + 2.26, 'plain', GREY, 28); around(m, 1.30, 1.34, F + 1.94, F + 1.94, 'plain', GREY, 28, up=(0, -1, 0), lod='n')
    for (r0, y0), (r1, y1) in zip([(1.40, 2.20), (1.56, 2.36), (1.74, 2.72), (1.76, 2.80)], [(1.56, 2.36), (1.74, 2.72), (1.76, 2.80), (1.66, 2.82)]): around(m, r0, r1, F + y0, F + y1, 'concrete', (.33, .335, .325), 32, up=(0, 1, 0) if r1 < r0 else None)
    G = F + 2.78; around(m, 0, 1.70, G, G, 'gravel', (.16, .145, .12), 24, up=(0, 1, 0))
    # three curved supports with stone sides
    C = [(1.30, 2.24), (1.42, 1.90), (1.62, 1.56), (1.90, 1.27), (2.25, 1.10), (2.62, 1.07), (3.00, 1.16), (3.36, 1.34)]; FT = (3.06, -.02); W = .24
    for bear in (48, 308, 188):
        an = math.radians(bear - 90); rd = (math.cos(an), math.sin(an)); sd = (-rd[1], rd[0])
        V = lambda r, y, o: (lambda p: (p[0], F + y, p[1]))(P(r, an, o))
        for (r0, y0), (r1, y1) in zip(C, C[1:]): l = math.dist((r0, y0), (r1, y1)); up = (rd[0] * (y0 - y1) / l, (r1 - r0) / l, rd[1] * (y0 - y1) / l); m.quad(V(r0, y0, -W), V(r0, y0, W), V(r1, y1, W), V(r1, y1, -W), 'plain', LGREY, out=up, lod='nf', fit=(1, 1)); [m.quad(V(r0, y0 - .11, g * W), V(r1, y1 - .11, g * W), V(r1, y1, g * W), V(r0, y0, g * W), 'plain', GREY, out=(sd[0] * g, 0, sd[1] * g), lod='n', fit=(1, 1)) for g in (-1, 1)]
        e = C[-1]; m.quad(V(*FT, -W), V(*FT, W), V(*e, W), V(*e, -W), 'plain', GREY, out=(rd[0], -.2, rd[1]), lod='nf', fit=(1, 1))
        for g in (-1, 1):
            o = (sd[0] * g, 0, sd[1] * g); foot = lambda r: (min(r, FT[0] + (e[0] - FT[0]) * 0), 0)
            for i, ((r0, y0), (r1, y1)) in enumerate(zip(C, C[1:])):
                if r0 >= FT[0]: continue
                b1 = min(r1, FT[0]); m.quad(V(r0, 0, g * (W - .03)), V(b1, 0, g * (W - .03)), V(r1, y1 - .1, g * (W - .03)), V(r0, y0 - .1, g * (W - .03)), 'stone', ((.50, .37, .25), (.44, .27, .19), (.53, .43, .31))[i % 3], out=o, lod='nf', fit=(1, 1))
            m.quad(V(FT[0] - .09, 0, g * W), V(FT[0], 0, g * W), V(*e, g * W), V(e[0] - .10, e[1] - .02, g * W), 'plain', GREY, out=o, lod='n', fit=(1, 1))
    # rough stones on the rim, and the family: he on the east side, she beside him with the little one on her back, all looking north along the avenue
    BR = (.030, .033, .038)
    for k, (bear, r, w, d, h) in enumerate([(330, 1.38, .30, .14, .24), (22, 1.42, .28, .13, .24), (100, 1.42, .55, .15, .30), (140, 1.38, .36, .15, .28), (225, 1.40, .46, .15, .30), (283, 1.43, .34, .13, .25)]):
        rock = (lambda w, d, h, k: lambda P_: box(P_, (0, 0, h / 2), (d, w, h / 2 + .05), .04) + .055 * waves(P_, 30 + k, 9) + .03 * waves(P_, 60 + k, 24))(w, d, h, k); a = math.radians(bear - 90)
        solid(m, (rock, (-.35, -.75, -.1), (.35, .75, .55)), .035, 170, None, (.135, .145, .155), (r * math.cos(a), G - .03, r * math.sin(a)), 1, -math.radians(bear), 40, 'baked')
    solid(m, gorilla(male=1), .013, 1700, (.40, 1.0, 2300), BR, (.50, G - .01, -.02), .98, 0, 420); solid(m, gorilla(-.02, -.10, 12, .25), .013, 1600, (.40, .9, 2000), BR, (-.50, G - .01, .16), .88, .05, 380)
    solid(m, infant(), .009, 700, (.1, .42, 700), BR, (-.50, G + .95, .16), .88, .05, 120)
    # planting: palms in dark green pots, striped agaves and red dracaenas in low dark boxes
    for bear, r, s in ((20, 2.7, 1.), (78, 2.6, .9), (155, 2.6, 1.05), (222, 2.6, 1.), (278, 2.7, .9), (335, 2.55, 1.)): a = math.radians(bear - 90); palm(m, r * math.cos(a), F, r * math.sin(a), s)
    for bear, L in ((90, 2.5), (160, 1.7), (220, 1.9), (270, 2.4), (350, 2.3)):
        a = math.radians(bear - 90); q = [P(r, a, o) for r, o in ((3.55, -L / 2), (4.30, -L / 2), (4.30, L / 2), (3.55, L / 2))]; q = turnwise(q); t = F + .10
        for i in range(4): m.wall(q[i], q[(i + 1) % 4], min(Y(*q[i]), Y(*q[(i + 1) % 4])) + .05, t, 'plain', (.034, .034, .037), nrm(q[i], q[(i + 1) % 4]), fit=(1, 1), lod='nf')
        m.flat(q, t, 'plain', (.034, .034, .037), lod='nf'); m.flat(inset(q, .1), t + .005, 'gravel', (.13, .085, .05), lod='n')
        agave(m, *(lambda p: (p[0], t, p[1]))(P(3.95, a, -L * .22)), 1.); dracaena(m, *(lambda p: (p[0], t, p[1]))(P(3.9, a, L * .18)), 1.); dracaena(m, *(lambda p: (p[0], t, p[1]))(P(3.9, a, L * .40)), .8)
    return m

# ------------------------------------------------------------------------------------------------ the City Hall behind it
def cityhall():
    """after Commons: Ingagi mu mujyi wa Kigali, Inzu y'umujyi wa Kigali Ingagi (EmmysonB): a round front of ochre plaster with small windows, a tall field of blue glass in its
    middle, a drum and a tower with a clock on the roof, wings of blue glass. The outline is the one of the map; the back is ours"""
    m = begin('cityhall', 189, -5, 31.0, [(259, -8), (250, -60), (262, 45), (225, -6)]); m.rough = .09; m.home = .3; P, G = own(m, 180, -5); G = round(G, 2); O = (.60, .385, .135); OC = ('plaster', O); BL = (.30, .56, .74); fh = 3.85; T = G + 5 * fh; n_ = len(P); LINE = tuple(v * .72 for v in O)
    plinth(m, P, G, 'plaster', tuple(v * .8 for v in O)); E = edges(P); front = {6, 7, 8, 12, 13}; wing = {5, 14}; W5 = G + 4.55 * fh
    def punched(a, b, n, y0, nf, w=2.3, ww=1.25, wh=1.75):                             # plaster with single windows set into it
        L = math.dist(a, b); k = max(1, round(L / w)); t = ((b[0] - a[0]) / L, (b[1] - a[1]) / L); u = lambda s, d=0.: (a[0] + t[0] * s + n[0] * d, a[1] + t[1] * s + n[1] * d)
        for f in range(nf):
            y = y0 + f * fh; lo, hi = y + 1.0, y + 1.0 + wh; m.wall(a, b, y, lo, *OC, n, lod='nf'); m.wall(a, b, hi, y + fh, *OC, n, lod='nf'); m.wall(u(0, .03), u(L, .03), y - .05, y + .05, 'plain', LINE, n, fit=(1, 1), lod='n')
            for i in range(k):
                c = (i + .5) * L / k; s0, s1 = c - ww / 2, c + ww / 2; m.wall(u(i * L / k), u(s0), lo, hi, *OC, n, lod='nf'); m.wall(u(s1), u((i + 1) * L / k), lo, hi, *OC, n, lod='nf'); m.wall(u(s0, -.22), u(s1, -.22), lo, hi, 'office2', BL, n, kind='lit', fit=(1, 1), lod='nf')
                for v, sg in ((s0, 1), (s1, -1)): m.wall(u(v), u(v, -.22), lo, hi, 'plain', LINE, (t[0] * sg, t[1] * sg), fit=(1, 1), lod='n')
                for yy, sg in ((lo, 1), (hi, -1)): q = [u(s0), u(s1), u(s1, -.22), u(s0, -.22)]; m.quad(*[(p[0], yy, p[1]) for p in q], 'plain', LINE, out=(0, sg, 0), fit=(1, 1), lod='n')
                m.wall(u(c - .03, -.19), u(c + .03, -.19), lo, hi, 'plain', DARK, n, fit=(1, 1), lod='n')
    def curtain(a, b, n, y0, y1, w=1.55, h=None):                                      # blue glass in dark bars, a row of small panes at each floor
        L = math.dist(a, b); k = max(1, round(L / w)); g = lambda d: (shift(a, n, d), shift(b, n, d)); kf = max(1, round((y1 - y0) / (h or fh))); d = (y1 - y0) / kf
        for f in range(kf):
            for i in range(max(1, k // 2)): p, q = cell(m, *g(-.15), max(1, k // 2), i); m.wall(p, q, y0 + f * d, y0 + (f + 1) * d, 'office2', BL, n, kind='lit', fit=(1, 1), lod='nf')
            for v in (0, .28, .64): m.wall(*g(-.05), y0 + (f + v) * d - .045, y0 + (f + v) * d + .045, 'plain', (.045, .06, .075), n, fit=(1, 1), lod='n')
        for i in range(k + 1): p = tuple(a[j] + (b[j] - a[j]) * i / k for j in (0, 1)); t = ((b[0] - a[0]) / L, (b[1] - a[1]) / L); m.wall(shift(shift(p, t, -.04), n, -.04), shift(shift(p, t, .04), n, -.04), y0, y1, 'plain', (.045, .06, .075), n, fit=(1, 1), lod='n')
    for i, (a, b, n) in enumerate(E):
        L = math.dist(a, b)
        if i == 10: continue
        if i in front: punched(a, b, n, G, 5); m.wall(a, b, T, T + 1.5, *OC, n, lod='nf'); m.wall(shift(a, n, .05), shift(b, n, .05), T + 1.3, T + 1.5, 'plain', LINE, n, fit=(1, 1), lod='nf')
        elif i in (9, 11): m.wall(a, b, G, T + 1.5, *OC, n, lod='nf')
        elif i in wing: curtain(a, b, n, G + .6, W5 - .8); m.wall(a, b, G, G + .6, *OC, n, lod='nf'); m.wall(a, b, W5 - .8, W5, *OC, n, lod='nf')
        elif m.seen(a, b, n) and L > 2.5: punched(a, b, n, G, 4, 2.6); m.wall(a, b, G + 4 * fh, W5, *OC, n, lod='nf')
        else: m.wall(a, b, G, W5, *OC, n, lod='nf'); [m.wall(shift(a, n, .04), shift(b, n, .04), G + f * fh + 1.1, G + f * fh + 2.7, 'ribbon', BL, n, kind='lit', fit=(max(1, round(L / 5)), 1), lod='nf') for f in range(4) if L > 6]
    # the glass in the middle: the entrance under it, the board with the name over it
    a, b, n = E[10]; t = ((b[0] - a[0]) / math.dist(a, b), (b[1] - a[1]) / math.dist(a, b)); curtain(a, b, n, G + 3.3, T - 1.75, 1.45, 3.3); [m.wall(*cell(m, a, b, 4, i), G, G + 3.3, 'lobby', (.6, .75, .8), n, kind='lit', fit=(1, 1), lod='nf') for i in range(4)]
    c, d = shift(a, n, 1.6), shift(b, n, 1.6); m.wall(c, d, T - 1.75, T + 1.3, *OC, n, lod='nf'); m.quad((a[0], T - 1.75, a[1]), (b[0], T - 1.75, b[1]), (d[0], T - 1.75, d[1]), (c[0], T - 1.75, c[1]), 'soffit', OFF, out=(0, -1, 0), fit=(3, 1), lod='n'); m.quad((a[0], T + 1.3, a[1]), (b[0], T + 1.3, b[1]), (d[0], T + 1.3, d[1]), (c[0], T + 1.3, c[1]), 'plain', O, out=(0, 1, 0), fit=(1, 1), lod='n')
    mid = tuple((c[i] + d[i]) / 2 for i in (0, 1)); r = (n[1], -n[0]); at = lambda s: ((mid[0] + r[0] * s, mid[1] + r[1] * s), n)
    for i, w in enumerate(('UMUJYI WA', 'KIGALI', 'CITY HALL')): word(m, w, at, T + .42 - i * .92, .66, (.66, .67, .66), depth=.12, glow=0)
    e, f = shift(shift(a, t, .3), n, 4.2), shift(shift(b, t, -.3), n, 4.2); q = turnwise([shift(a, t, .3), shift(b, t, -.3), f, e]); ext(m, q, G + 3.1, G + 3.5, 'plain', O, top=('gravel', ROOF), under=True); [m.post(*shift(v, n, -.4), m.H(*v) - .2, G + 3.1, .42, 'plain', O, n=10, lod='nf', fit=(1, 1)) for v in (shift(e, t, .5), shift(f, t, -.5))]
    # roofs, the drum behind the board and the tower with the clock
    core = turnwise([P[i] for i in (6, 7, 8, 9, 10, 11, 12, 13, 14, 23, 24, 25, 26, 27, 28)]); m.flat(P, W5 - .35, 'gravel', ROOF, lod='nf')
    back = shift(mid, n, -19); FR = [P[i] for i in (6, 7, 8, 9, 10, 11, 12, 13, 14)]; BK = [shift(P[14], n, -13), shift(P[6], n, -13)]; m.flat(turnwise(FR + BK), T + .2, 'gravel', ROOF, lod='nf')
    for u, v in ((P[14], BK[0]), (BK[0], BK[1]), (BK[1], P[6])): w = nrm(u, v); m.wall(u, v, W5 - .4, T + 1.5, *OC, w, lod='nf')
    z = shift(mid, n, -13.2); drum(m, *z, 11.8, T + .2, T + 3.1, 'plaster', O, 20, math.atan2(n[1], n[0]) - 1.25, math.atan2(n[1], n[0]) + 1.25); drum(m, *z, 11.86, T + 1.5, T + 2.5, 'ribbon', BL, 20, math.atan2(n[1], n[0]) - .62, math.atan2(n[1], n[0]) + .62, kind='lit', fit=(1, 1)); m.flat(turnwise([(z[0] + 11.8 * math.cos(math.atan2(n[1], n[0]) + k / 10 * 1.25), z[1] + 11.8 * math.sin(math.atan2(n[1], n[0]) + k / 10 * 1.25)) for k in range(-10, 11)]), T + 3.1, 'gravel', ROOF, lod='nf')
    k = shift(mid, n, -5.4); h = T + 2.6; block(m, k, 5.8, 4.2, h, 5.2, r, 'plaster', O); cf = shift(k, n, 2.1 + .06); q = lambda s, v, d=0.: (cf[0] + r[0] * s + n[0] * d, h + v, cf[1] + r[1] * s + n[1] * d); m.quad(q(-.95, 2.2), q(.95, 2.2), q(.95, 3.7), q(-.95, 3.7), 'plain', (.52, .53, .52), out=(n[0], 0, n[1]), fit=(1, 1), lod='nf', glow=3)
    for i in range(12): a_ = i * math.pi / 6; x, y = .58 * math.sin(a_), 2.95 + .58 * math.cos(a_); m.quad(q(x - .05, y - .05, .02), q(x + .05, y - .05, .02), q(x + .05, y + .05, .02), q(x - .05, y + .05, .02), 'plain', (.04, .04, .04), out=(n[0], 0, n[1]), fit=(1, 1), lod='n')
    for a_, l, w in ((math.radians(305), .34, .05), (math.radians(60), .50, .035)): x, y = l * math.sin(a_), l * math.cos(a_); m.quad(q(-w * math.cos(a_), 2.95 + w * math.sin(a_), .03), q(w * math.cos(a_), 2.95 - w * math.sin(a_), .03), q(x + w * math.cos(a_), 2.95 + y - w * math.sin(a_), .03), q(x - w * math.cos(a_), 2.95 + y + w * math.sin(a_), .03), 'plain', (.03, .03, .03), out=(n[0], 0, n[1]), fit=(1, 1), lod='n')
    return m
