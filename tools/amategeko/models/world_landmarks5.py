"""The street from the Parliament to Gishushu, for world_landmarks.py: igorofa (the tall orange and grey house opposite the Parliament), and the older glass office
at the junction, which world_landmarks3.py puts into its file gishushu.
REAL: outlines, places and ground, from the map files of the game. Facades after openly licensed photographs that were looked at (never used as a picture);
docs/amategeko-references.md names them. Heights and depths are estimates. No names of companies and no logos."""
from world_landmarks3 import *
ORANGE, OCHRE, PANEL, DGREY, LINE = (.43, .165, .048), (.46, .235, .070), (.50, .53, .56), (.13, .133, .145), (.20, .215, .24)
GROUND = np.array([[137.57, 137.43, 137.27, 137.08, 136.84, 136.47, 135.65, 135.27], [137.55, 137.41, 137.22, 136.97, 136.65, 136.09, 135.17, 134.86], [137.49, 137.31, 137.03, 136.66, 136.2, 135.49, 134.66, 134.46], [137.35, 137.08, 136.66, 136.17, 135.59, 134.83, 134.18, 134.06], [137.18, 136.76, 136.21, 135.63, 135.01, 134.27, 133.72, 133.65], [137.03, 136.47, 135.79, 135.19, 134.54, 133.79, 133.26, 133.21], [136.9, 136.26, 135.47, 134.82, 134.15, 133.35, 132.82, 132.78]])      # the ground before the tall house on the joined map (net.json), which lies higher than on the old one: x -226 to -174, z -142 to -118
def ground(x, z):
    X = [-226, -218, -210, -202, -194, -186, -178, -174]; R = [np.interp(x, X, r) for r in GROUND]; return float(np.interp(z, range(-142, -117, 4), R))
def side(a, b, n):                                                                    # points on a face: u metres from a towards b, d metres out of it
    L = math.dist(a, b); t = ((b[0] - a[0]) / L, (b[1] - a[1]) / L); return L, t, lambda u, d=0.: (a[0] + t[0] * u + n[0] * d, a[1] + t[1] * u + n[1] * d)
def igorofa():
    """after KIG-PAR-VEG-001 (Endikuemmy), taken from the Parliament: the direction to the dome of the Convention Centre and the angle between both give the house of the map"""
    m = begin('igorofa', -200, -115, 131.0, [(-200, -150), (-160, -130), (-165, -90), (-240, -130)]); m.home = .4; P, G0 = own(m, -200, -115); G = G0 - 2.2; plinth(m, P, G, 'stone', (.30, .29, .27)); apron(m, P, 1.4)
    k = max(range(4), key=lambda i: nrm(P[i], P[(i + 1) % 4])[1] * -1); a, b = P[k], P[(k + 1) % 4]; a, b = (a, b) if a[0] > b[0] else (b, a); n = nrm(P[k], P[(k + 1) % 4]); L, t, F = side(a, b, n); D = 23.8      # the front to the avenue, from its east end
    Y0, fh, nf = G + 6.4, 3.2, 6; TOP = Y0 + nf * fh + 3.3; w = lambda u0, u1, y0, y1, tile, col, d=0., lod='nf', **o: m.wall(F(u0, d), F(u1, d), y0, y1, tile, col, n, lod=lod, **o)
    def panels(u0, u1, y0, y1, col, d=0., strips=()):                                 # sheets of metal with thin joints, upright strips of dark glass
        w(u0, u1, y0, y1, 'plain', col, d, fit=(1, 1))
        for y in np.arange(y0 + 1.07, y1 - .3, 1.07): w(u0, u1, y - .025, y + .025, 'plain', LINE, d + .012, 'n', fit=(1, 1))
        for u in np.arange(u0 + 1.0, u1 - .3, 1.0): w(u - .02, u + .02, y0, y1, 'plain', LINE, d + .012, 'n', fit=(1, 1))
        for s in strips: w(s - .42, s + .42, y0, TOP - 3.1, 'ribbon', NIGHT, d + .03, kind='lit', fit=(1, nf))
    def bay(u0, u1, col, cap, seed):                                                  # a stack of balconies under a closed head
        for f in range(nf):
            y = Y0 + f * fh; c = (u0 + u1) / 2; w(u0, c, y, y + fh, ('room2', 'office2')[(f + seed) % 2], CLEAR, -1.3, kind='lit', fit=(1, 1)); w(c, u1, y, y + fh, ('office2', 'room2')[(f * 3 + seed) % 2], CLEAR, -1.3, kind='lit', fit=(1, 1))
            p, q, r, s_ = F(u0 - .1, .75), F(u1 + .1, .75), F(u1 + .1, -1.3), F(u0 - .1, -1.3); m.quad(*[(v[0], y + .12, v[1]) for v in (p, q, r, s_)], 'plain', (.30, .29, .27), out=(0, 1, 0), fit=(1, 1), lod='nf'); w(u0 - .1, u1 + .1, y - .34, y + .14, 'plain', col, .75, fit=(1, 1)); m.quad(*[(v[0], y - .34, v[1]) for v in (p, q, r, s_)], 'plain', tuple(x * .6 for x in col), out=(0, -1, 0), fit=(1, 1), lod='n')
            for u, s2 in ((u0 - .1, -1), (u1 + .1, 1)): m.wall(F(u, .75), F(u, 0), y - .34, y + .14, 'plain', col, (t[0] * s2, t[1] * s2), lod='n', fit=(1, 1)); m.wall(F(u, .75), F(u, 0), y + .14, y + 1.0, 'ribbon', (.5, .55, .6), (t[0] * s2, t[1] * s2), lod='n', fit=(1, 1))
            w(u0, u1, y + .14, y + 1.0, 'ribbon', (.55, .60, .66), .72, 'n', fit=(1, 1)); m.beam((*F(u0, .72)[:1], y + 1.03, F(u0, .72)[1]), (F(u1, .72)[0], y + 1.03, F(u1, .72)[1]), .06, .06, 'plain', (.55, .56, .57), lod='n', fit=(1, 1)); m.post(*F(c, -1.1), y + .1, y + fh - .3, .34, 'plain', OCHRE, t=t, lod='n', fit=(1, 1))
            if (f * 5 + seed) % 3 == 0: v = F(u0 + .7, -1.0); m.box((v[0] - .4, y + 1.7, v[1] - .2), (v[0] + .4, y + 2.3, v[1] + .2), 'plain', (.72, .72, .70), lod='n', fit=(1, 1))
        for u, s2 in ((u0, 1), (u1, -1)): m.wall(F(u, 0), F(u, -1.3), Y0, TOP - 3.3, 'plain', tuple(x * .8 for x in col), (t[0] * s2, t[1] * s2), lod='nf', fit=(1, 1))
        y = Y0 + nf * fh; panels(u0 - .1, u1 + .1, y - .34, TOP + .4, cap, .75); w(u0 + 1, u1 - 1, TOP - 1.5, TOP - .7, 'ribbon', NIGHT, .79, 'n', kind='lit', fit=(2, 1)); m.quad(*[(v[0], y - .34, v[1]) for v in (F(u0 - .1, .75), F(u1 + .1, .75), F(u1, -1.3), F(u0, -1.3))], 'plain', tuple(x * .6 for x in cap), out=(0, -1, 0), fit=(1, 1), lod='n'); m.quad(*[(v[0], TOP + .4, v[1]) for v in (F(u0 - .1, .75), F(u1 + .1, .75), F(u1 + .1, -.4), F(u0 - .1, -.4))], 'plain', cap, out=(0, 1, 0), fit=(1, 1), lod='nf')
        for u, s2 in ((u0 - .1, -1), (u1 + .1, 1)): m.wall(F(u, .75), F(u, 0), y - .34, TOP + .4, 'plain', cap, (t[0] * s2, t[1] * s2), lod='nf', fit=(1, 1))
    e = L - .0; X = [0, 1.2, 6.9, 12.6, 18.2, 23.4, 29.0, 34.8, 40.0, e]
    panels(X[0], X[1], Y0, TOP, ORANGE); bay(X[1], X[2], ORANGE, ORANGE, 0); panels(X[2], X[3], Y0, TOP, PANEL, strips=(8.3, 11.2)); bay(X[3], X[4], DGREY, DGREY, 1); panels(X[4], X[5], TOP - 3.1, TOP, PANEL)
    for f in range(nf): w(X[4], X[5], Y0 + f * fh, Y0 + f * fh + fh, 'ribbon', (.45, .52, .52), 0, kind='lit', fit=(3, 1))
    bay(X[5], X[6], DGREY, DGREY, 2); panels(X[6], X[7], Y0, TOP, PANEL, strips=(30.4, 33.4)); bay(X[7], X[8], ORANGE, ORANGE, 1)
    for f in range(nf + 1): w(X[8], X[9], Y0 + f * fh, Y0 + f * fh + fh, 'ribbon', (.45, .52, .52), 0, kind='lit', fit=(1, 1))
    # the shop floors before it: ochre walls, a red roof that leans to the avenue, open bays below
    B, V = 5.6, F; bt = ('plaster', OCHRE); lo = lambda u: min(m.D(*F(u, B)), G) - .3
    w(0, L, G + 4.1, G + 5.5, *bt, B); w(0, L, G + 3.95, G + 4.15, 'plain', (.30, .14, .045), B + .06, 'n', fit=(1, 1)); m.quad(*[(v[0], y, v[1]) for v, y in ((F(-.4, B + .5), G + 5.45), (F(L + .4, B + .5), G + 5.45), (F(L + .4, 0), G + 6.5), (F(-.4, 0), G + 6.5))], 'metal', (.24, .050, .040), out=(0, 1, 0), lod='nf'); w(-.4, L + .4, G + 5.25, G + 5.47, 'plain', (.20, .045, .036), B + .5, 'nf', fit=(1, 1))
    for i in range(9):
        u0, u1 = L * i / 9, L * (i + 1) / 9; w(u0, u1, G + .1, G + 4.1, 'store' if i % 3 else 'lobby', CLEAR, B - 2.2, kind='lit', fit=(1, 1)); m.post(*F(u0 if i else .3, B - .25), lo(u0), G + 4.1, .55, *bt, t=t, lod='nf', fit=(1, 1)); w(u0 + .5, u1 - .5, G + 4.55, G + 5.1, 'ribbon', NIGHT, B + .03, 'n', kind='lit', fit=(1, 1)) if i % 2 else None
    m.post(*F(L - .3, B - .25), lo(L), G + 4.1, .55, *bt, t=t, lod='nf', fit=(1, 1)); m.quad(*[(v[0], G + .1, v[1]) for v in (F(0, B), F(L, B), F(L, 0), F(0, 0))], 'slab', (.42, .40, .37), out=(0, 1, 0), lod='nf'); m.quad(*[(v[0], G + 4.1, v[1]) for v in (F(0, B), F(L, B), F(L, 0), F(0, 0))], 'soffit', OFF, out=(0, -1, 0), lod='n'); w(0, L, G - 4, G + .1, 'stone', (.30, .29, .27), B)
    for i in range(20):                                                               # a paved forecourt on the slope
        for j in range(3): c = [F(L * (i + du) / 20, B + .1 + 2.1 * (j + dv)) for du, dv in ((0, 0), (1, 0), (1, 1), (0, 1))]; m.quad(*[(v[0], ground(v[0] - 200, v[1] - 115) - m.base + .16, v[1]) for v in c], 'paving', (.30, .285, .265), out=(0, 1, 0), fit=(1, 1), lod='nf')
    for u, s2 in ((0, -1), (L, 1)): z = (t[0] * s2, t[1] * s2); m.quad(*[(v[0], y, v[1]) for v, y in ((F(u, 0), G - 4), (F(u, B), G - 4), (F(u, B), G + 5.5), (F(u, 0), G + 6.45))], *bt, out=(z[0], 0, z[1]), lod='nf')
    # the three other faces: an orange strip at the corner, grey sheets, rooms, small balconies
    for i in range(4):
        p, q = P[i], P[(i + 1) % 4]; nn = nrm(p, q)
        if nn[1] * n[1] + nn[0] * n[0] > .9: continue
        LL, tt, FF = side(p, q, nn); grid(m, p, q, G, 2, 3.2, 3.4, ('office', 'room2'), CLEAR, 1.3, ('plaster', (.44, .46, .48)), .9, dep=.2); fr = math.dist(p, a) < 1 or math.dist(q, a) < 1 or math.dist(p, b) < 1 or math.dist(q, b) < 1; c0 = 3.2 if fr else 0; near0 = min(math.dist(p, v) for v in (a, b)) < 1
        u0, u1 = (c0, LL) if near0 else (0, LL - c0); grid(m, FF(u0), FF(u1), Y0, nf + 1, fh, 3.5, ('room2', 'office2'), CLEAR, 1.35, ('plain', PANEL), 1.0, dep=.12); m.wall(FF(u0), FF(u1), Y0 + (nf + 1) * fh, TOP, 'plain', PANEL, nn, lod='nf', fit=(1, 1))
        if fr:
            v0, v1 = (0, c0) if near0 else (LL - c0, LL); m.wall(FF(v0), FF(v1), Y0, TOP, 'plain', ORANGE, nn, lod='nf', fit=(1, 1)); m.wall(FF(v0 + 1.1, .03), FF(v1 - 1.0, .03), Y0, TOP - 3.1, 'ribbon', NIGHT, nn, lod='nf', kind='lit', fit=(1, nf))
            for y in np.arange(Y0 + 1.07, TOP - .3, 1.07): m.wall(FF(v0, .015), FF(v1, .015), y - .025, y + .025, 'plain', LINE, nn, lod='n', fit=(1, 1))
            for f in range(nf): y = Y0 + f * fh; u = LL - 5.5 if near0 else 5.5; c = [FF(u - 1.5, 1.1), FF(u + 1.5, 1.1), FF(u + 1.5, 0), FF(u - 1.5, 0)]; ext(m, turnwise(c), y - .1, y + 1.0, 'plain', PANEL, top=('plain', PANEL), under=True)
    rf = TOP; roof(m, P, rf, .7, 'plain', PANEL)
    for s in (.22, .5, .78):                                                          # low blue gables, tanks, aerials
        x = lambda u, d: F(L * s + u, -D * .5 + d); m.quad(*[(v[0], y, v[1]) for v, y in ((x(-5, 6), rf + .8), (x(0, 6), rf + 2.1), (x(0, -6), rf + 2.1), (x(-5, -6), rf + .8))], 'metal', (.10, .19, .30), out=(0, 1, 0), lod='nf'); m.quad(*[(v[0], y, v[1]) for v, y in ((x(0, 6), rf + 2.1), (x(5, 6), rf + .8), (x(5, -6), rf + .8), (x(0, -6), rf + 2.1))], 'metal', (.10, .19, .30), out=(0, 1, 0), lod='nf'); m.tri(*[(v[0], y, v[1]) for v, y in ((x(-5, 6), rf + .8), (x(5, 6), rf + .8), (x(0, 6), rf + 2.1))], 'plain', PANEL, out=(n[0], 0, n[1]), lod='nf', fit=(1, 1))
    for u, d in ((5, -4), (7, -4), (9, -4), (36, -5)): m.post(*F(u, d), rf + .1, rf + 2.0, 1.6, 'plain', (.025, .025, .028), n=8, lod='nf', fit=(1, 1))
    for u in (2.5, 20, 38):
        x, z = F(u, -2); m.post(x, z, rf, rf + 4.6, .12, 'plain', STEEL, lod='nf', fit=(1, 1))
        for j in range(3): m.box((x + .5 * math.cos(j * 2.1) - .13, rf + 2.5, z + .5 * math.sin(j * 2.1) - .13), (x + .5 * math.cos(j * 2.1) + .13, rf + 4.4, z + .5 * math.sin(j * 2.1) + .13), 'plain', (.72, .73, .73), lod='n', fit=(1, 1))
    return m

def glasshouse(m, P, G):
    """after KIG-GIS-BLD-002 (Igiraneza Divine): blue glass in a pale frame, dark and white triangles between the floors, two upright strips of lozenges, a high white head (the words on it are
    left out). That it is this outline: KT Press (October 2023) says the old office stands opposite the new one, 25 m away over KG 9 Avenue"""
    W, DK, SB = (.68, .675, .655), (.030, .032, .038), (.30, .56, .98); S = G + 4.0; fh = 3.6; R0 = S + 4 * fh; R1 = R0 + 5.0; TOP = R1 + 3.4; plinth(m, P, G); apron(m, P, 1.6); Q = [P[i] for i in range(len(P)) if math.dist(P[i], P[i - 1]) > 4 or math.dist(P[i], P[(i + 1) % len(P)]) > 14]
    for a, b, n in edges(P):
        L, t, F = side(a, b, n); w = lambda u0, u1, y0, y1, tile, col, d=0., lod='nf', **o: m.wall(F(u0, d), F(u1, d), y0, y1, tile, col, n, lod=lod, **o)
        if L < 12: w(0, L, G, TOP, 'plaster', W); continue
        fine = m.seen(a, b, n); front = n[0] < -.7 or n[1] > .7                       # the two faces to the avenue and to the junction
        def tris(u0, u1, y0, y1, step=.72):                                           # a band of triangles, white on dark
            w(u0, u1, y0, y1, 'plain', (.20, .20, .205), .05, 'f', fit=(1, 1)); w(u0, u1, y0, y1, 'plain', DK, .05, 'n', fit=(1, 1)); k = max(1, round((u1 - u0) / step)); s = (u1 - u0) / k
            for i in range(k):
                for j in range(2): h = (y1 - y0) / 2; y = y0 + j * h; m.tri(*[(v[0], yy, v[1]) for v, yy in ((F(u0 + i * s, .065), y), (F(u0 + i * s + s, .065), y), (F(u0 + i * s, .065), y + h))], 'plain', W, out=(n[0], 0, n[1]), lod='n', fit=(1, 1), shade=False)
        def loz(u0, u1, y0, y1):                                                      # a strip of lozenges
            w(u0, u1, y0, y1, 'plain', W, .10, fit=(1, 1)); c = 2; s = (u1 - u0) / c; r = round((y1 - y0) / 1.9); h = (y1 - y0) / r
            for i in range(c):
                for j in range(r): x, y = u0 + (i + .5) * s, y0 + (j + .5) * h; m.quad(*[(v[0], yy, v[1]) for v, yy in ((F(x, .115), y - h * .40), (F(x + s * .36, .115), y), (F(x, .115), y + h * .40), (F(x - s * .36, .115), y))], 'plain', DK, out=(n[0], 0, n[1]), lod='n', fit=(1, 1), shade=False)
                for j in range(r + 1): x, y = u0 + i * s, y0 + j * h; [m.tri(*[(v[0], yy, v[1]) for v, yy in ((F(x + o, .115), y), (F(x + o + d_ * s * .30, .115), min(y1, max(y0, y))), (F(x + o, .115), min(y1, y + h * .34)))], 'plain', DK, out=(n[0], 0, n[1]), lod='n', fit=(1, 1), shade=False) for o, d_ in ((0, 1), (s, -1))]
        glass = lambda u0, u1, y0, y1, k, r, d=-.05: w(u0, u1, y0, y1, 'ribbon', SB, d, kind='lit', fit=(k, r))
        for u0, u1 in ((0, .9), (L - .9, L)): w(u0, u1, G, R1, 'plain', W, .12, fit=(1, 1)); [m.wall(F(u, .12), F(u, -.05), G, R1, 'plain', W, (t[0] * s_, t[1] * s_), lod='n', fit=(1, 1)) for u, s_ in (((.9, 1),) if u0 == 0 else ((L - .9, -1),))]
        c0, c1 = .9 + (L - 1.8) * .235, L - .9 - (L - 1.8) * .235
        for i in range(7): u0, u1 = .9 + (L - 1.8) * i / 7, .9 + (L - 1.8) * (i + 1) / 7; w(u0, u1, G, S - .5, ('lobby', 'desk')[i % 2], CLEAR, -.25, kind='lit', fit=(1, 1)); m.post(*F(u0, 0), G, S, .5, 'plain', W, t=t, lod='n', fit=(1, 1))
        w(0, L, S - .6, S, 'plain', W, .12, fit=(1, 1)); glass(.9, L - .9, R0, R1, 8, 2); w(.9, L - .9, R0 - .1, R0 + .9, 'plain', W, .08, fit=(1, 1))
        if front:
            glass(c0 + 2.8, c1 - 2.8, S, R0, 4, 5); loz(c0, c0 + 2.8, S, R0 - .1); loz(c1 - 2.8, c1, S, R0 - .1); tris(.9, c0 * .55, R0 + .0, R0 + .8); tris(L * .36, L * .60, R0, R0 + .8); tris(L - 4, L - .9, R0, R0 + .8)
            for u0, u1 in ((.9, c0), (c1, L - .9)):
                for f in range(4): y = S + f * fh; glass(u0, u1, y + 1.0, y + fh, 2, 1); tris(u0, u1, y + .0, y + 1.0)
        else:
            k = 7
            for i in range(k):
                u0, u1 = .9 + (L - 1.8) * i / k, .9 + (L - 1.8) * (i + 1) / k
                if i % 3 == 1: glass(u0 + .25, u1 - .25, S, R0, 1, 5)
                else: [(glass(u0 + .25, u1 - .25, S + f * fh + 1.0, S + f * fh + fh, 1, 1), w(u0, u1, S + f * fh, S + f * fh + 1.0, 'plain', (.50, .49, .48), .03, fit=(1, 1))) for f in range(4)]
                w(u0 - .28, u0 + .28, S, R0, 'plain', W, .10, fit=(1, 1)) if i else None
        w(0, L, R1, TOP, 'plaster', W, .12)
        if front:                                                                     # dark slats at one end of the head
            for i in range(26): u = L * .56 + i * (L * .42) / 26; w(u, u + .28, R1 + .1, R1 + 1.1, 'plain', DK, .14, 'n', fit=(1, 1))
            for u0 in (0, L - 2.6): w(u0, u0 + 2.6, R1 + 1.5, TOP + .5, 'plain', (.17, .30, .36), .18, fit=(1, 1))
    roof(m, P, TOP - 1.2, 1.2, 'plaster', W); c = tuple(np.mean(P, 0)); block(m, c, 9, 6, TOP - 1.1, 2.6, nrm(*P[:2]), 'plaster', OFF); plant(m, c[0] + 9, c[1] + 4, TOP - 1.1, 5, 3, 1.6); m.post(c[0] - 6, c[1], TOP, TOP + 7, .12, 'plain', STEEL, lod='nf', fit=(1, 1))
