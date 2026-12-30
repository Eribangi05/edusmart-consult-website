"""Plants along the roads of Kigali, one picture with transparency (atlas 2048 x 1024), made in the same way as world_trees.py: royal palm, young feather palm,
Norfolk pine, dark conifer (row 1, 512 each); wide flat tree, flowering bush, then three strips of 4 x 1 m (1024 x ~170): day lilies, strap leaves, yellow hedge."""
import os
HERE = os.path.dirname(os.path.abspath(__file__)); exec(open(HERE + '/world_trees.py').read().split("at = Image.new")[0])
def merge(Q, C, m):                                            # Q (n,4,3) quads, C (n,3)
    obj(Q.reshape(-1, 3), np.arange(len(Q) * 4).reshape(-1, 4), np.repeat(np.clip(C, 0, 1), 4, 0), m)
def frond(base, az, el, L, r, n=64, wide=.5, droop=1.5, col=((.05, .13, .025), (.14, .24, .05))):
    """one feather leaf: a bent stem with narrow leaflets on both sides"""
    h = np.array([math.cos(az), math.sin(az), 0.]); s = np.array([-math.sin(az), math.cos(az), 0.]); t = np.linspace(0, 1, n + 1); ang = el - droop * t ** 1.4; st = np.cumsum(np.c_[np.cos(ang), np.sin(ang)], 0) * L / n; P = base + h * st[:, :1] + np.array([0, 0, 1.]) * st[:, 1:]
    T = np.diff(P, axis=0); T /= np.linalg.norm(T, axis=1)[:, None]; up = np.cross(s, T); Q, C = [], []; w0 = .035
    for i in range(n): w = w0 * (1 - .8 * t[i]); Q.append([P[i] - s * w, P[i] + s * w, P[i + 1] + s * w, P[i + 1] - s * w]); C.append((.16, .22, .06))
    for i in range(3, n):
        for k in (-1, 1):
            for j in range(2):
                l = L * wide * .5 * (math.sin(min(1, t[i] * 1.25 + .16) * math.pi) ** .6 + .12) * r.uniform(.8, 1.1); d = s * k * r.uniform(.8, 1) + T[i - 1] * r.uniform(.35, .75) + up[i - 1] * r.uniform(-.25, .35); d /= np.linalg.norm(d); a = P[i] + (P[i - 1] - P[i]) * r.random(); m = a + d * l * .55; e = a + d * l + np.array([0, 0, -1.]) * l * r.uniform(.12, .55); u = T[i - 1] * .030 * L / 2.6
                g = r.random(); c = np.array(col[0]) * (1 - g) + np.array(col[1]) * g; Q += [[a - u * .5, a + u * .5, m + u, m - u], [m - u, m + u, e + u * .1, e - u * .1]]; C += [c, c * 1.12]
    merge(np.array(Q), np.array(C), LEAF)
def trunk(prof, cols, r, seg=22):
    V, F, C = [], [], []
    for j, (z, q) in enumerate(prof):
        for i in range(seg): a = i / seg * 2 * math.pi; V.append((q * math.cos(a), q * math.sin(a), z)); C.append(np.array(cols[j]) * r.uniform(.82, 1.12))
        if j: F += [((j - 1) * seg + i, (j - 1) * seg + (i + 1) % seg, j * seg + (i + 1) % seg, j * seg + i) for i in range(seg)]
    obj(V, F, C, BARK, True)
def royal(r):
    n = 60; z = np.linspace(-.1, 4.3, n); q = .24 - .08 * (z / 4.3) + .09 * np.exp(-((z - 1.0) / .9) ** 2); c = [np.array((.15, .115, .085)) * (.72 if i % 3 == 0 else 1) for i in range(n)]; trunk(list(zip(z, q)), c, r)
    trunk([(4.3, .165), (4.4, .16), (5.2, .13), (5.7, .09)], [(.22, .30, .08)] * 4, r); [frond(np.array([0, 0, 5.6]), i * 2.399 + r.normal(0, .1), [1.35, 1.05, .75, .45, .15][i % 5], r.uniform(3.3, 3.9), r, 86, .46, [1.5, 1.6, 1.6, 1.5, 1.3][i % 5]) for i in range(17)]
def young(r):
    n = 24; z = np.linspace(-.1, 1.25, n); trunk(list(zip(z, .12 - .03 * z)), [np.array((.20, .15, .10)) * (.7 if i % 2 else 1) for i in range(n)], r); [frond(np.array([0, 0, 1.2]), i * 2.399, [1.4, 1.2, .95, .7][i % 4], r.uniform(2.3, 2.8), r, 66, .40, 1.75, ((.07, .15, .03), (.22, .29, .06))) for i in range(13)]
def pine(r, kind):
    H = 8.5; trunk([(-.1, .17), (H * .5, .10), (H, .02)], [(.16, .12, .09)] * 3, r); P, D, S = [], [], []
    for l in range(17 if kind else 40):
        z = (1.2 + l * .44) if kind else (.7 + l * .195); L = (H - z) * (.30 if kind else .24) + .15; m = 7 if kind else 9
        for k in range(m):
            a = k / m * 2 * math.pi + l * .5 + r.normal(0, .06 if kind else .3); d = np.array([math.cos(a), math.sin(a), .16 if kind else r.uniform(-.1, .5)]); c = int(170 * L) + 40; t = r.random(c) ** .7; off = r.normal(0, .055 if kind else .16, (c, 3)) * (1 if kind else 1.2); P.append(np.array([0, 0, z]) + d * (t * L)[:, None] + off); D.append(np.tile(d * .7, (c, 1)) + r.normal(0, .5, (c, 3)))
    P, D = np.concatenate(P), np.concatenate(D); leaves(P, D, .16 if kind else .14, [(.022, .060, .022), (.05, .11, .035), (.10, .15, .05)], r, .0 if kind else .1, 1.0)
def flat(r):
    V, F, C, T = [], [], [], []; col = (.17, .13, .095)
    for k in range(3):
        a = k * 2.1 + .4; b = np.array([math.cos(a) * .9, math.sin(a) * .9, 2.3]); limb((0, 0, -.1), b, .17, .10, V, F, C, r, col)
        for j in range(4):
            a2 = a + (j - 1.5) * .55; e = b + np.array([math.cos(a2) * r.uniform(1, 2.3), math.sin(a2) * r.uniform(1, 2.3), r.uniform(1.1, 1.9)]); limb(b, e, .08, .03, V, F, C, r, col); T.append(e)
    obj(V, F, C, BARK, True); T = np.array(T); n = 60000; P = T[r.integers(0, len(T), n)] + r.normal(0, 1, (n, 3)) * [.75, .75, .26]; P[:, 2] += .25 - .035 * (P[:, 0] ** 2 + P[:, 1] ** 2) * .5; leaves(P, r.normal(0, 1, (n, 3)) + [0, 0, .5], .10, [(.045, .115, .022), (.10, .19, .04), (.20, .25, .06)], r, .2, 2.4)
def bush(r):
    n = 34000; o = r.normal(0, 1, (n, 3)); o /= np.linalg.norm(o, axis=1)[:, None]; o[:, 2] = abs(o[:, 2]); P = o * (r.uniform(.5, 1, n) * (1 + .15 * np.sin(o[:, 0] * 7) * np.sin(o[:, 2] * 6)))[:, None]; leaves(P, o, .08, [(.05, .12, .02), (.13, .22, .04), (.62, .42, .04)], r, .1, 2)
def strip(kind, r):
    if kind == 'hedge':
        n = 52000; P = np.c_[r.uniform(-2, 2, n), r.uniform(-.25, .25, n), r.uniform(0, .62, n) * (1 + .12 * np.sin(np.linspace(-2, 2, n) * 0))]; P[:, 2] *= 1 + .14 * np.sin(P[:, 0] * math.pi * 1.5) + .06 * np.sin(P[:, 0] * math.pi * 4); o = r.normal(0, 1, (n, 3)); o[:, 1] -= .8; o[:, 2] += .6; P = np.r_[P, P + [4, 0, 0], P - [4, 0, 0]]; leaves(P, np.r_[o, o, o], .07, [(.16, .24, .03), (.42, .42, .03), (.60, .52, .04)], r, .1, 1.9); return
    m = 340; x = r.uniform(-2, 2, m); y = r.uniform(-.3, .3, m); Q, C = [], []
    for i in range(m):
        for k in range(15):
            a = r.random() * 6.283; L = r.uniform(.34, .62); w = .012 if kind == 'lily' else .022; h = np.array([math.cos(a), math.sin(a), 0]); s = np.array([-math.sin(a), math.cos(a), 0]) * w; p = np.array([x[i], y[i], 0]); el = r.uniform(.9, 1.45); g = r.random(); c = np.array((.06, .14, .025)) * (1 - g) + np.array((.17, .28, .05)) * g
            for j in range(5): e = p + (h * math.cos(el) + np.array([0, 0, 1]) * math.sin(el)) * L / 5; Q.append([p - s * (1 - j * .15), p + s * (1 - j * .15), e + s * (.85 - j * .17), e - s * (.85 - j * .17)]); C.append(c); p = e; el -= r.uniform(.25, .55)
    if kind == 'lily':
        for i in range(95):
            p = np.array([r.uniform(-2, 2), r.uniform(-.35, .15), 0]); t = p + [r.normal(0, .06), r.normal(0, .06), r.uniform(.40, .70)]; s = np.array([.005, 0, 0]); Q.append([p - s, p + s, t + s, t - s]); C.append((.10, .2, .04)); c = np.array([(.85, .30, .02), (.90, .55, .02), (.92, .40, .02)][i % 3])
            for k in range(6): a = k * 1.047; d = np.array([math.cos(a), math.sin(a), .55]) * .075; u = np.array([-math.sin(a), math.cos(a), 0]) * .018; Q.append([t, t + d * .6 - u, t + d, t + d * .6 + u]); C.append(c)
    Q, C = np.array(Q), np.array(C); Q = np.concatenate([Q, Q + [4, 0, 0], Q - [4, 0, 0]]); merge(Q, np.tile(C, (3, 1)), LEAF)
at = Image.new('RGBA', (2048, 1024)); r = np.random.default_rng(5); SZ = {}
for i, (f, s) in enumerate(((royal, 8.9), (young, 4.3), (lambda q: pine(q, 1), 8.8), (lambda q: pine(q, 0), 8.8))): clear(); f(r); at.paste(shot((0, 0, s / 2), (0, -1, 0), s, 512, 512, 'p'), (i * 512, 0))
for i, (f, s) in enumerate(((flat, 6.6), (bush, 2.3))): clear(); f(r); at.paste(shot((0, 0, s / 2), (0, -1, 0), s, 512, 512, 'p'), (i * 512, 512))
for i, k in enumerate(('lily', 'strap', 'hedge')): clear(); strip(k, r); at.paste(shot((0, 0, .5), (0, -1, 0), 4, 1024, 256, 'p').resize((1024, 170), Image.LANCZOS), (1024, 512 + i * 171))
at.save(TMP + '/plants.png'); save('plants.webp', at, 46, alpha_quality=40)
