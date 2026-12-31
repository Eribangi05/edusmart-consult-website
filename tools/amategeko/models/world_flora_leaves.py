"""Step 1 of the plants: twigs with real leaves, palm fronds, borders and grass, rendered one by one into the folder $WORLD_TMP. python world_flora_leaves.py [names]"""
import sys
from world_flora_lib import *
# a twig stands on its foot at the bottom of its square, about 1.4 to 2 m wide
def fan(r, n, spread, l0, l1, bend=.25):
    """The sticks of a twig: from the foot upwards, in a fan; returns them as lists of points."""
    o = []
    for i in range(n):
        a = (i / max(1, n - 1) - .5) * 2 * spread + r.normal(0, .07); l = r.uniform(l0, l1) * (1 - .22 * abs(a) / max(spread, .1)); t = np.linspace(0, 1, 9); x = np.sin(a * (1 + bend * t)) * t * l; z = np.cos(a * (1 + bend * t)) * t * l; o.append(np.c_[x, r.normal(0, .10) * t, z + .02])
    return o
def along(P, t):
    i = np.minimum((t * (len(P) - 1)).astype(int), len(P) - 2); f = (t * (len(P) - 1) - i)[:, None]; return P[i] * (1 - f) + P[i + 1] * f, unit(P[i + 1] - P[i])
def broad(r, cols, size, wide, n=46, sticks=7, droop=.3, tip=.25, stick=(.16, .13, .08)):
    for P in fan(r, sticks, 1.15, .75, 1.18): twig(P, .009, .003, stick); t = r.uniform(.22, 1, n) ** .8; p, d = along(P, t); s = np.where(r.random(n) < .5, 1, -1)[:, None] * np.cross(d, [0, 1, 0]); D = d * .55 + s * r.uniform(.4, 1.1, n)[:, None] + r.normal(0, .28, (n, 3)) - [0, 0, droop]; z = size * r.uniform(.7, 1.2, n); leaf(p, D, z, z * wide, two(*cols, n, r), r, np.cross(D, [0, -1, .35]) + r.normal(0, .35, (n, 3)), tip=tip)
def pinnate(r, cols, n=9, pairs=15, l=.62, leaflet=.030, droop=.5, sticks=5):
    """Twice feathered leaves (acacia, flamboyant, jacaranda): a stem, side stems, rows of tiny leaflets."""
    for P in fan(r, sticks, 1.05, .45, .85): twig(P, .010, .004, (.17, .13, .08)); T = np.linspace(.3, 1, n // 2 + 1); [stem(r, *[q[0] for q in along(P, np.array([t]))], k, cols, pairs, l, leaflet, droop) for t in T for k in (-1, 1)]
def stem(r, p, d, k, cols, pairs, l, leaflet, droop):
    s = np.cross(d, [0, 1, 0]) * k; dr = unit(d * r.uniform(.3, .8) + s + [0, r.normal(0, .35), 0]); L = l * r.uniform(.7, 1.05); t = np.linspace(0, 1, pairs + 1); C = p + dr * (t * L)[:, None] - np.array([0, 0, 1]) * (droop * L * t ** 2)[:, None]; twig(C[::3], .004, .002, (.12, .18, .05), 3)
    for i in range(2, pairs + 1):
        d2 = unit(C[i] - C[i - 1]); s2 = unit(np.cross(d2, [0, 1, 0])); b = L * .34 * math.sin(min(1, t[i] * .85 + .16) * math.pi) ** .7 + .02
        for e in (-1, 1): m = max(3, int(b / leaflet * 1.7)); u = np.linspace(.12, 1, m)[:, None]; dd = unit(s2 * e + d2 * .45); q = C[i] + dd * u * b - np.array([0, 0, 1]) * u ** 2 * b * .25 + r.normal(0, .004, (m, 3)); [leaf(q, d2 * f + dd * .5 + r.normal(0, .15, (m, 3)), leaflet * 1.25, leaflet * .62, two(*cols, m, r), r, np.cross(d2, [0, -1, 0]) + r.normal(0, .3, (m, 3))) for f in (1, -1)]
def fern(r, cols, n=5):
    """Grevillea: feathered leaves cut into narrow points, silver below."""
    for P in fan(r, n, 1.0, .7, 1.15, .4):
        twig(P, .009, .003, (.16, .12, .08))
        for t in np.linspace(.18, 1, 13):
            for k in (-1, 1):
                p, d = [q[0] for q in along(P, np.array([t]))]; s = np.cross(d, [0, 1, 0]) * k; dr = unit(d * r.uniform(.5, 1) + s * r.uniform(.6, 1) + [0, r.normal(0, .3), -.15]); L = r.uniform(.20, .34); m = 9; u = np.linspace(.1, 1, m)[:, None]; C = p + dr * u * L - np.array([0, 0, 1]) * u ** 2 * L * .35; s2 = unit(np.cross(dr, [0, 1, 0])); w = L * .34 * np.sin(np.minimum(1, u[:, 0] * .8 + .2) * math.pi) ** .6 + .02
                for e in (-1, 1): leaf(C, s2 * e + dr * 1.1 + r.normal(0, .12, (m, 3)), w, w * .22, two(*cols, m, r), r, np.cross(dr, [0, -1, 0]), tip=.1)
def hang(r, cols, n=95):
    """Eucalyptus: narrow leaves that hang."""
    for P in fan(r, 10, 1.2, .6, 1.1, .5): twig(P, .007, .003, (.30, .20, .13)); t = r.uniform(.2, 1, n); p, d = along(P, t); z = r.uniform(.13, .24, n); leaf(p, d * .25 + r.normal(0, .42, (n, 3)) - [0, 0, .75], z, z * .17, two(*cols, n, r), r, fold=.1)
def blossom(r, col, n, size, spread=1.0, top=.92, low=.40, clump=26, wide=.052):
    """Bunches of flowers in front of the leaves."""
    for i in range(n): a = r.uniform(-spread, spread); q = r.uniform(low, top); c = np.array([math.sin(a) * q, -.22 - r.random() * .1, math.cos(a) * q]); m = clump; p = c + r.normal(0, 1, (m, 3)) * [wide, .04, wide]; leaf(p, r.normal(0, 1, (m, 3)) + [0, -.8, .3], size * r.uniform(.7, 1.2, m), size * .8, two(*col, m, r, .15), r)
def frond(r, L, cols, n=64, wide=.2, el=.35, stiff=.1, thick=.03, rows=2):
    """A palm leaf lying on its side: stem from left to right, leaflets above and below."""
    t = np.linspace(0, 1, n + 1); C = np.c_[t * L, np.zeros(n + 1), np.zeros(n + 1)]; Q = []; w = thick * (1 - .85 * t); Q = [[C[i] - [0, 0, w[i]], C[i + 1] - [0, 0, w[i + 1]], C[i + 1] + [0, 0, w[i + 1]], C[i] + [0, 0, w[i]]] for i in range(n)]; put(Q, np.tile((.20, .25, .08), (n, 1)))
    for k in (-1, 1):
        for j in range(rows): i = np.arange(4, n + 1); b = wide * L * (np.sin(np.minimum(1, t[i] * .93 + .12) * math.pi) ** .55 + .1) * r.uniform(.8, 1.05, len(i)); p = C[i] - [L / n, 0, 0] * r.random((len(i), 1)); D = np.c_[np.full(len(i), .55) + r.normal(0, stiff, len(i)) + t[i] ** 3, r.normal(0, .16, len(i)) - .1 * j, k * np.ones(len(i))]; leaf(p, D, b, .034 * L / 3 + .012, two(*cols, len(i), r), r, np.cross(D, [0, 1, 0]), fold=.12)
def banana(r, cols, tear=44):
    """A banana leaf, torn along the side veins into ribbons that hang apart, brown at the rim."""
    L, W = 2.0, .25; n = 90; t = np.linspace(0, 1, n + 1); h = W * np.sin(np.minimum(1, t * .92 + .10) * math.pi) ** .45
    put([[(t[i] * L, -.01, -.018), (t[i + 1] * L, -.01, -.018), (t[i + 1] * L, -.01, .018), (t[i] * L, -.01, .018)] for i in range(n)], np.tile((.36, .42, .14), (n, 1)))
    for k in (-1, 1):
        cut = np.zeros(n + 1); [cut.__setitem__(c, r.uniform(.006, .034)) for c in r.integers(4, n, tear)]; Q, C = [], []; v = 0; sh, dry = 1, False
        for i in range(n):
            if cut[i]: v = r.normal(0, .05); sh = r.uniform(.80, 1.04); dry = r.random() < .22
            a, b = t[i] * L, t[i + 1] * L - cut[i + 1]; s = .10; q = r.uniform(.90, 1.1); c = np.array(cols[0]) * (1 - i / n) + np.array(cols[1]) * i / n
            h_ = h * sh
            Q += [[(a, 0, 0), (b, 0, 0), (b + s * .5, v, k * h_[i + 1] * .55), (a + s * .5, v, k * h_[i] * .55)], [(a + s * .5, v, k * h_[i] * .55), (b + s * .5, v, k * h_[i + 1] * .55), (b + s, v * 2.4, k * h_[i + 1]), (a + s, v * 2.4, k * h_[i])]]; C += [c * q, np.array((.36, .27, .09)) * q if dry else c * q * 1.12]
        put(Q, C)
def norfolk(r, cols):
    """A branch of the Norfolk pine: ropes of short needles on both sides of the stem."""
    L = 2.4; twig([(0, 0, 0), (L * .5, 0, 0), (L, 0, 0)], .022, .006, (.15, .11, .07))
    for i in range(46):
        x = .12 + i / 46 * L * .92
        for k in (-1, 1): b = .34 * math.sin(min(1, (1 - x / L) * .8 + .22) * math.pi / 1.15) * r.uniform(.85, 1.1); m = int(b * 190) + 6; u = r.random(m)[:, None]; p = np.array([x, 0, 0]) + np.array([.45, 0, k]) * u * b; leaf(p, r.normal(0, .55, (m, 3)) + [.5, -.3, k * .8], .042, .012, two(*cols, m, r), r)
    m = 420; leaf(np.c_[r.random(m) * L, np.zeros(m), np.zeros(m)], r.normal(0, 1, (m, 3)) + [.8, 0, 0], .05, .012, two(*cols, m, r), r)
def cypress(r, cols):
    for P in fan(r, 15, .62, .8, 1.3, .1):
        m = 170; t = r.random(m); p, d = along(P, t); b = .10 * (1 - t * .6)[:, None]; o = r.normal(0, 1, (m, 3)); leaf(p + o * b * .8, d * 1.2 + o * .6, .07, .018, two(*cols, m, r), r)
def clump(kind, w, h):
    """Strips that repeat every 4 m; w x h pixels, 256 to a metre."""
    r = np.random.default_rng(dict(lily=11, lily2=12, strap=13, hedge=14, tuft=15, hedge_old=16, tuft_old=17)[kind]); clear(); big = 2.1 if kind.endswith('_old') else 1; kind = kind.split('_')[0]
    def triple(P, D, S, W, C, **k): P = np.concatenate([P + [o, 0, 0] for o in (-4, 0, 4)]); leaf(P, np.tile(D, (3, 1)), np.tile(S, 3), np.tile(W, 3), np.tile(C, (3, 1)), r, **k)
    def blade(P, L, w, C, lean, bend):                          # arching narrow leaf of 4 pieces
        n = len(P); a = r.random(n) * 6.283; H = np.c_[np.cos(a), np.sin(a), np.zeros(n)]; Sd = np.c_[-np.sin(a), np.cos(a), np.zeros(n)]; Sd = unit(Sd + [.6, 0, 0]); el = np.pi / 2 - lean; Q, Cc = [], []; p = P.copy(); k = 5
        for j in range(k): e = p + (H * np.cos(el)[:, None] + np.array([0, 0, 1]) * np.sin(el)[:, None]) * (L / k)[:, None]; f = lambda x: (Sd * (w * math.sin(min(1, x * .75 + .25) * math.pi) ** .6)); q = np.stack([p - f(j / k), p + f(j / k), e + f((j + 1) / k), e - f((j + 1) / k)], 1); [Q.append(q + [o, 0, 0]) for o in (-4, 0, 4)]; [Cc.append(C * (.55 + .5 * (j + 1) / k)) for o in range(3)]; p = e; el = el - bend / k * (1 + j * .5)
        put(np.concatenate(Q), np.concatenate(Cc))
    if kind == 'hedge':
        put([[(-6, .16, 0), (6, .16, 0), (6, .16, .40 * big), (-6, .16, .40 * big)]], [(.012, .030, .008)]); n = int(12000 * big); P = np.c_[r.uniform(-2, 2, n), r.uniform(-.12, .12, n), r.uniform(0, 1, n) ** .9 * .46 * big]; P[:, 2] *= 1 + .03 * np.sin(P[:, 0] * 11) + .02 * np.sin(P[:, 0] * math.pi * 7); triple(P, r.normal(0, .8, (n, 3)) + [0, -.7, .5], r.uniform(.045, .078, n), r.uniform(.028, .042, n), two((.05, .115, .02), (.19, .31, .055), n, r, .35) * (.82 + .30 * np.sin(P[:, 0] * math.pi * 1.5 + 2 * P[:, 2])[:, None] ** 2), fold=.2)
        m = 420; P = np.c_[r.uniform(-2, 2, m), r.uniform(-.1, 0, m), r.uniform(.40, .455, m) * big]; triple(P, r.normal(0, .4, (m, 3)) + [0, 0, 1], r.uniform(.04, .07, m), .024 * np.ones(m), two((.20, .30, .05), (.34, .44, .10), m, r), fold=.2)
    elif kind == 'tuft':
        n = 5200; x = r.uniform(-2, 2, n); q = .5 + .5 * np.sin(x * math.pi * 1.5) * np.sin(x * math.pi * 4 + 1); C = two((.10, .17, .035), (.24, .31, .08), n, r); d = r.random(n) < .16; C[d] = two((.38, .31, .13), (.52, .43, .22), d.sum(), r); blade(np.c_[x, r.uniform(-.15, .15, n), np.zeros(n)], (r.uniform(.10, .22, n) + .16 * q * r.random(n)) * big, .0045, C, r.uniform(0, .5, n), .8)
    elif kind == 'strap':
        n = 2200; blade(np.c_[r.uniform(-2, 2, n), r.uniform(-.18, .18, n), np.zeros(n)], r.uniform(.20, .42, n), .012, two((.045, .115, .02), (.15, .25, .045), n, r), r.uniform(.1, .7, n), 1.3)
    else:
        n = 3400; x = r.uniform(-2, 2, n); blade(np.c_[x, r.uniform(-.2, .2, n), np.zeros(n)], r.uniform(.26, .50, n), .0085, two((.055, .13, .02), (.17, .28, .05), n, r), r.uniform(.05, .7, n), 1.35)
        col = [((.80, .20, .012), (.95, .42, .03))] * 2 if kind == 'lily' else [((.86, .56, .02), (.96, .78, .10))] * 2
        for i in range(74):
            f = np.array([r.uniform(-2, 2), r.uniform(-.24, .1), 0]); t = f + [r.normal(0, .06), r.normal(0, .05), r.uniform(.34, .475)]; [twig([f + [o, 0, 0], (f + t) / 2 + [o + .01, 0, 0], t + [o, 0, 0]], .004, .003, (.13, .22, .05), 3) for o in (-4, 0, 4)]
            for b in range(1 if r.random() < .5 else 2):
                q = t + r.normal(0, .025, 3) * b; ax = unit([r.normal(0, .7), -.6, .75]); u = unit(np.cross(ax, [0, 0, 1])); v = np.cross(ax, u); a = np.arange(6) / 6 * 2 * math.pi + r.random(); D = u * np.cos(a)[:, None] + v * np.sin(a)[:, None] + ax * .75; triple(np.tile(q, (6, 1)), D, np.full(6, .075), np.full(6, .030), two(*col[b], 6, r, .1), side=np.cross(D, ax), fold=.1, tip=.12)
    light(2.6, .75); return shot((0, 0, h / 512), (0, -1, 0), 4, w, h, kind, spp=44)
G = dict(
    ficus=lambda r: broad(r, ((.025, .070, .014), (.075, .150, .028)), .135, .5, 84, 11),
    mango=lambda r: (broad(r, ((.030, .080, .014), (.085, .160, .030)), .20, .27, 60, 9, .55), broad(r, ((.20, .13, .045), (.26, .20, .06)), .15, .25, 4, 5, .3)),
    light=lambda r: broad(r, ((.070, .150, .025), (.17, .27, .055)), .115, .55, 78, 10),
    feather=lambda r: pinnate(r, ((.055, .135, .022), (.13, .23, .045))),
    flame=lambda r: (pinnate(r, ((.05, .12, .02), (.11, .20, .04)), 7), blossom(r, ((.62, .035, .010), (.85, .12, .02)), 13, .055)),
    jaca=lambda r: (pinnate(r, ((.075, .16, .03), (.15, .25, .06)), 5, 13, .5), blossom(r, ((.27, .12, .50), (.50, .29, .76)), 40, .046, 1.15, 1.0, .30, 30, .062)),
    grev=lambda r: fern(r, ((.055, .105, .035), (.15, .20, .085))),
    euca=lambda r: hang(r, ((.075, .125, .060), (.17, .21, .11))),
    boug=lambda r: (broad(r, ((.05, .12, .022), (.12, .20, .04)), .075, .6, 90, 12, .1), blossom(r, ((.50, .018, .16), (.78, .07, .32)), 46, .042, 1.1, 1.05, .25, 34, .06)),
    boug2=lambda r: (broad(r, ((.05, .12, .022), (.12, .20, .04)), .075, .6, 90, 12, .1), blossom(r, ((.80, .20, .05), (.90, .42, .16)), 46, .042, 1.1, 1.05, .25, 34, .06)),
    clip=lambda r: broad(r, ((.035, .085, .016), (.12, .21, .035)), .075, .55, 130, 17, .0, .1), cyp=lambda r: cypress(r, ((.035, .085, .022), (.10, .17, .045))))
LONG = dict(royal=(3.2, lambda r: frond(r, 3.1, ((.055, .13, .022), (.15, .25, .05)), 72, .19)), date=(3.0, lambda r: frond(r, 2.9, ((.075, .125, .055), (.16, .21, .10)), 64, .15, stiff=.05, thick=.035, rows=3)),
    banana=(2.2, lambda r: banana(r, ((.10, .19, .03), (.19, .29, .06)))), norf=(2.6, lambda r: norfolk(r, ((.022, .060, .022), (.065, .125, .040)))), dry=(3.0, lambda r: frond(r, 2.8, ((.26, .17, .08), (.42, .30, .16)), 48, .13, stiff=.25)))
STRIP = dict(lily=150, lily2=150, strap=90, hedge=126, tuft=90)
if __name__ == '__main__':
    import time
    for k in sys.argv[1:] or [*G, *LONG, *STRIP]:
        t0 = time.time(); r = np.random.default_rng(sum(map(ord, k))); clear()
        if k in STRIP: clump(k, 1024, STRIP[k])
        elif k in LONG: L, f = LONG[k]; f(r); light(1.7, .95, soft=.4); shot((L / 2 - .02, 0, 0), (0, -1, 0), L, 512, 128, k, (.3, -1, .8), 64)
        else:                                                     # as large as the square allows, nothing cut off
            G[k](r); light(1.9, 1.05, soft=.4); V = np.concatenate([np.array([v.co for v in o.data.vertices]) for o in sc.objects if o.type == 'MESH']); lo_, hi = np.percentile(V, .15, 0), np.percentile(V, 99.85, 0); z0 = max(-.25, lo_[2]); s = max(hi[0] - lo_[0], hi[2] - z0) * 1.03; shot(((lo_[0] + hi[0]) / 2, 0, z0 + s / 2), (0, -1, 0), s, 256, 256, k, (.3, -1, .8), 64); print(k, 'metres', round(float(s), 2))
        print(k, round(time.time() - t0, 1), 's', flush=True)
