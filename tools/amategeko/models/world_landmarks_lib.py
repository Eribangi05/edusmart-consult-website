"""Tools for world_landmarks.py: the ground and the outlines of the drive (read from the files of the game), a builder for flat pieces with the
picture sheet lm-atlas.webp, daylight by ray casting (Blender's BVH: sky, sun, one bounce) and a small writer for .glb files.
Coordinates everywhere: metres, x east, y up, z south, from the middle of the landmark and its base height, the same as in the game."""
import json, math, os, struct, sys, numpy as np
from PIL import Image
import bpy                                                                          # must come before mathutils
from mathutils import Vector
from mathutils.bvhtree import BVHTree
from mathutils.geometry import tessellate_polygon
from world_common import OUT, TMP
from world_landmarks_atlas import TILES, BLADES
from world_landmarks_atlas3 import TILES3
SUN = np.array([-.42, .8, .36]); SUN /= np.linalg.norm(SUN); SUNK = np.array([2.95, 2.72, 2.30]); SKY, GND = np.array([.56, .70, .96]), np.array([.30, .28, .235])
rnd = np.random.default_rng(7)

class Map:                                                                          # kigali2.json + kigali2.bin, as in world.js; LM_MAP names another part of the larger map
    def __init__(s, file=None):
        file = file or os.environ.get('LM_MAP', 'kigali2'); P = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../world/parts'); s.J = json.load(open(P + f'/{file}.json')); b = open(P + f'/{file}.bin', 'rb').read(); s.U = np.frombuffer(b[:len(b) // 2 * 2], '<u2'); s.I = np.frombuffer(b[:len(b) // 2 * 2], '<i2'); h = s.J['h']; s.G = s.U[:h['n'][0] * h['n'][1]].reshape(h['n'][1], h['n'][0]) / 100.; s.half, s.step = h['half'], h['step']; f = s.J['far']; a = h['n'][0] * h['n'][1]; s.F = s.U[a:a + f['n'][0] * f['n'][1]].reshape(f['n'][1], f['n'][0]) / 100.; s.f = f
    def H(s, x, y):
        if abs(x) >= s.half[0] - 4 or abs(y) >= s.half[1] - 4: f = s.f; return s.grid(s.F, f['half'], f['step'], min(max(x, -f['half'][0]), f['half'][0] - 1), min(max(y, -f['half'][1]), f['half'][1] - 1))
        return s.grid(s.G, s.half, s.step, x, y)
    def grid(s, g, half, step, x, y):
        a, b = (x + half[0]) / step, (y + half[1]) / step; c, d = int(a), int(b); a -= c; b -= d; return float((g[d, c] * (1 - a) + g[d, c + 1] * a) * (1 - b) + (g[d + 1, c] * (1 - a) + g[d + 1, c + 1] * a) * b)
    def tile(s, n):
        J, U, I, T = s.J, s.U, s.I, s.J['tile']; tx = int(2 * J['half'][0] / T); p = J['tiles'][n][0]; ox, oy = -J['half'][0] + n % tx * T + T / 2, -J['half'][1] + n // tx * T + T / 2; S, B = [], []; k = int(U[p]); p += 1
        for _ in range(k): kd, nv, nt = map(int, U[p:p + 3]); p += 3; v = I[p:p + nv * 2].reshape(-1, 2) / 100. + (ox, oy); p += nv * 2; i = U[p:p + nt * 3].reshape(-1, 3); p += nt * 3; S.append((kd, v, i))
        k = int(U[p]); p += 1
        for _ in range(k): p += 2 + 2 * int(U[p + 1])
        k = int(U[p]); p += 1
        for _ in range(k): c = int(U[p]); q = dict(z=U[p + 1] / 100., z2=U[p + 2] / 100., f=int(U[p + 3]), m=int(U[p + 4]) >> 4); p += 5; q['p'] = (I[p:p + 2 * c].reshape(-1, 2) / 100. + (ox, oy)).tolist(); p += 2 * c; B.append(q)
        return S, B
    def at(s, x, y): T = s.J['tile']; tx = int(2 * s.J['half'][0] / T); return int((y + s.J['half'][1]) // T) * tx + int((x + s.J['half'][0]) // T)
    def house(s, x, y):                                                             # the house of the game that covers this point; the smallest one
        l = [(abs(area(q['p'])), i, q) for i, q in enumerate(s.tile(s.at(x, y))[1]) if inside(q['p'], x, y)]; return min(l)[2]
    def drawn(s, x, y):                                                             # the ground as it is drawn (large triangles), never below the true one
        n = s.at(x, y); T = s.__dict__.setdefault('_t', {}); best = s.H(x, y)
        if n not in T: T[n] = [(v[i[:, 0]], v[i[:, 1]], v[i[:, 2]], kd) for kd, v, i in s.tile(n)[0] if kd in (4, 5, 6)]
        for a, b, c, kd in T[n]:
            d = (b[:, 1] - c[:, 1]) * (a[:, 0] - c[:, 0]) + (c[:, 0] - b[:, 0]) * (a[:, 1] - c[:, 1]); d[d == 0] = 1e-9; u = ((b[:, 1] - c[:, 1]) * (x - c[:, 0]) + (c[:, 0] - b[:, 0]) * (y - c[:, 1])) / d; v = ((c[:, 1] - a[:, 1]) * (x - c[:, 0]) + (a[:, 0] - c[:, 0]) * (y - c[:, 1])) / d; k = np.nonzero((u >= -1e-4) & (v >= -1e-4) & (u + v <= 1.0001))[0]
            if len(k): k = k[0]; best = max(best, u[k] * s.H(*a[k]) + v[k] * s.H(*b[k]) + (1 - u[k] - v[k]) * s.H(*c[k]) + .1)
        return best
def area(p): return sum(p[i][0] * p[(i + 1) % len(p)][1] - p[(i + 1) % len(p)][0] * p[i][1] for i in range(len(p))) / 2
def inside(p, x, y):
    k = False
    for i in range(len(p)):
        (a, b), (c, d) = p[i], p[i - 1]
        if (b > y) != (d > y) and x < (c - a) * (y - b) / (d - b) + a: k = not k
    return k
def turnwise(p): return p if area(p) > 0 else p[::-1]                               # x east, z south: then (dz, -dx) points outwards
def nrm(a, b): d = math.hypot(b[0] - a[0], b[1] - a[1]) or 1; return ((b[1] - a[1]) / d, -(b[0] - a[0]) / d)
def inset(p, d):
    o = []
    for i in range(len(p)):
        n1, n2 = nrm(p[i - 1], p[i]), nrm(p[i], p[(i + 1) % len(p)]); k = 1 + n1[0] * n2[0] + n1[1] * n2[1]; k = max(k, .45); o.append((p[i][0] - (n1[0] + n2[0]) / k * d, p[i][1] - (n1[1] + n2[1]) / k * d))
    return o
def smooth(p, sharp, n=8):                                                         # soft curve through the corners, except the sharp ones
    o = []; N = len(p)
    for i in range(N):
        a, b = np.array(p[i]), np.array(p[(i + 1) % N]); z = np.array(p[i - 1]) if i not in sharp else a * 2 - b; c = np.array(p[(i + 2) % N]) if (i + 1) % N not in sharp else b * 2 - a
        for k in range(n): t = k / n; o.append(tuple(.5 * (2 * a + (b - z) * t + (2 * z - 5 * a + 4 * b - c) * t * t + (3 * a - z - 3 * b + c) * t ** 3)))
    return o
def along(p, w, closed=True, corners=None):                                          # points every w metres or so; the given corners stay
    if closed: p = p + [p[0]]
    marks = [0] + sorted(corners or []) + [len(p) - 1]; o = []
    for a, b in zip(marks, marks[1:]):
        q = p[a:b + 1]; s = [0]; [s.append(s[-1] + math.dist(q[i], q[i + 1])) for i in range(len(q) - 1)]
        if s[-1] < .01: continue
        n = max(1, round(s[-1] / w))
        for k in range(n): t = s[-1] * k / n; i = max(j for j in range(len(q)) if s[j] <= t + 1e-9); i = min(i, len(q) - 2); f = (t - s[i]) / (s[i + 1] - s[i] or 1); o.append((q[i][0] + (q[i + 1][0] - q[i][0]) * f, q[i][1] + (q[i + 1][1] - q[i][1]) * f))
    return o if closed else o + [p[-1]]
def tone(x): x = x * .62; x = x * (2.51 * x + .03) / (x * (2.43 * x + .59) + .14); return np.clip(x, 0, 1) ** .4545

SOFT = {'plaster', 'concrete', 'stone', 'paving', 'metal', 'gravel', 'plain', 'membrane', 'cream', 'soffit', 'terrace', 'louvre', 'plant', 'brick', 'sand', 'clad', 'slab'}
ROOMS3 = {'hall', 'guest', 'store', 'desk'}
THRU = dict(etfe=np.array((.26, .30, .34)))                                         # what comes through a clear skin from the sky behind it, besides the light on it
class Model:
    def __init__(s, name, tiles=None, sheet='lm-atlas.webp', rows=8):                    # tiles, sheet: another picture sheet, 8 squares wide and rows high
        s.T, s.sheet, s.rows = tiles or TILES, sheet, rows; s.name, s.Q, s.NS, s.lod = name, [], {}, 'n'; s.GL = {}; s.home = .5; s.dice = np.random.default_rng(23)
    def three(s, tile): return s.T is TILES and tile in TILES3                           # a square of the third sheet, beside the first
    def metres(s, tile): return TILES3[tile][4] if s.three(tile) and tile not in s.T else s.T[tile][3]
    def quad(s, a, b, c, d, tile, col=(.8, .8, .8), out=None, kind='baked', fit=None, rough=.1, metal=0, scale=1, lod=None, n=None, alpha=1, shade=True, uv=None, ns=None, glow=None):
        """a b c d: round the piece from the lower left. fit=(columns, rows): so many whole pictures; otherwise the picture keeps its size in metres.
        glow: how the piece shines by night, a number of GLOWS in ground3d.js (1 lamplight .. 7 light behind holes); panes of kind lit: some of them, by chance"""
        a, b, c, d = (np.array(q, 'f8') for q in (a, b, c, d)); w, h = max(np.linalg.norm(b - a), np.linalg.norm(c - d)), max(np.linalg.norm(d - a), np.linalg.norm(c - b)); T = s.metres(tile) * scale; lod = lod or s.lod
        if w < 1e-4 or h < 1e-4: return
        if n is None: n = np.cross(b - a, d - a); n = np.cross(c - a, d - b) if np.linalg.norm(n) < 1e-9 else n; n = n / (np.linalg.norm(n) or 1)
        else: n = np.array(n, 'f8')
        if out is not None and np.dot(n, out) < 0: n = -n
        nu, nv = fit or (max(1, math.ceil(w / T - .15)), max(1, math.ceil(h / T - .15))); fu, fv = (1, 1) if fit else (min(1, w / nu / T), min(1, h / nv / T)); ou, ov = (0, 0) if fit else (rnd.random() * (1 - fu), rnd.random() * (1 - fv) if h < T * .9 else 1 - fv)
        if lod == 'nf' and tile in SOFT and uv is None and nu * nv > 2:                    # from afar: the same face in larger pieces, the grain of the wall stretched over them
            s.quad(a, b, c, d, tile, col, kind=kind, fit=(math.ceil(nu / 4), math.ceil(nv / 4)), rough=rough, metal=metal, lod='f', n=n, alpha=alpha, shade=shade, ns=ns, glow=glow or 0); lod = 'n'
        P = lambda u, v: (a * (1 - u) + b * u) * (1 - v) + (d * (1 - u) + c * u) * v
        if tile in ROOMS3 and kind == 'lit':                                          # no two rooms beside each other look the same: some are mirrored, some darker
            v_ = .72 + .28 * s.dice.random(); col = tuple(q * v_ for q in col); uv = [(1 - q[0], q[1]) for q in (uv or [(0, 1), (1, 1), (1, 0), (0, 0)])] if s.dice.random() < .5 else uv
        if ns is not None: s.NS[len(s.Q)] = [np.array(v, 'f8') / np.linalg.norm(v) for v in ns]        # own direction at each corner: round things
        for i in range(nu):
            for j in range(nv):
                g_ = glow if glow is not None else 1 if kind == 'lit' and s.dice.random() < s.home else 0
                if g_: s.GL[len(s.Q)] = g_
                q = [P(i / nu, j / nv), P((i + 1) / nu, j / nv), P((i + 1) / nu, (j + 1) / nv), P(i / nu, (j + 1) / nv)]; s.Q.append((q, n, tile, uv or [(ou, ov + fv), (ou + fu, ov + fv), (ou + fu, ov), (ou, ov)], col, kind, rough, metal, lod, alpha, shade))
    def tri(s, a, b, c, *k, **o): s.quad(a, b, c, c, *k, **o)
    def box(s, a, b, tile='plain', col=(.8, .8, .8), skip='', **o):
        (x0, y0, z0), (x1, y1, z1) = a, b; F = dict(s=((x0, y0, z1), (x1, y0, z1), (x1, y1, z1), (x0, y1, z1), (0, 0, 1)), n=((x1, y0, z0), (x0, y0, z0), (x0, y1, z0), (x1, y1, z0), (0, 0, -1)), w=((x0, y0, z0), (x0, y0, z1), (x0, y1, z1), (x0, y1, z0), (-1, 0, 0)), e=((x1, y0, z1), (x1, y0, z0), (x1, y1, z0), (x1, y1, z1), (1, 0, 0)), u=((x0, y1, z1), (x1, y1, z1), (x1, y1, z0), (x0, y1, z0), (0, 1, 0)), d=((x0, y0, z0), (x1, y0, z0), (x1, y0, z1), (x0, y0, z1), (0, -1, 0)))
        for k, q in F.items():
            if k not in skip: s.quad(*q[:4], tile, col, out=q[4], **o)
    def beam(s, a, b, w, h, tile='plain', col=(.8, .8, .8), skip='', **o):
        """a bar from a to b (its middle line), w wide on the level, h high; skip: l r u d ends 0 1"""
        a, b = np.array(a, 'f8'), np.array(b, 'f8'); f = b - a; r = np.cross(f, (0, 1, 0)); r = np.array((1., 0, 0)) if np.linalg.norm(r) < 1e-6 else r / np.linalg.norm(r); u = np.cross(r, f); u /= np.linalg.norm(u); r = r * w / 2; u = u * h / 2
        F = dict(l=(a - r - u, b - r - u, b - r + u, a - r + u, -r), r=(b + r - u, a + r - u, a + r + u, b + r + u, r), u=(a - r + u, b - r + u, b + r + u, a + r + u, u), d=(a + r - u, b + r - u, b - r - u, a - r - u, -u)); F['0'] = (a - r - u, a + r - u, a + r + u, a - r + u, -f); F['1'] = (b + r - u, b - r - u, b - r + u, b + r + u, f)
        for k, q in F.items():
            if k not in skip: s.quad(*q[:4], tile, col, out=q[4], **o)
    def post(s, x, z, y0, y1, w, tile='plain', col=(.8, .8, .8), t=(1, 0), n=4, **o):
        """standing post: square turned along t, or round with n sides"""
        if n == 4: c = [((t[0] * i - t[1] * j) * w / 2 + x, (t[1] * i + t[0] * j) * w / 2 + z) for i, j in ((-1, 1), (1, 1), (1, -1), (-1, -1))]
        else: c = [(x + w / 2 * math.cos(-i / n * 2 * math.pi), z + w / 2 * math.sin(-i / n * 2 * math.pi)) for i in range(n)]
        for i in range(n): a, b = c[i], c[(i + 1) % n]; s.quad((a[0], y0, a[1]), (b[0], y0, b[1]), (b[0], y1, b[1]), (a[0], y1, a[1]), tile, col, out=((a[0] + b[0]) / 2 - x, 0, (a[1] + b[1]) / 2 - z), **o)
    def wall(s, a, b, y0, y1, tile, col, out, **o): s.quad((a[0], y0, a[1]), (b[0], y0, b[1]), (b[0], y1, b[1]), (a[0], y1, a[1]), tile, col, out=(out[0], 0, out[1]), **o)
    def flat(s, p, y, tile, col, up=1, g=None, **o):
        """a level face with any outline, cut into squares of the picture"""
        if o.get('lod') == 'nf' and tile in SOFT and not callable(y): s.flat(p, y, tile, col, up, 3 * (g or s.metres(tile) * o.get('scale', 1)), **{**o, 'lod': 'f'}); o = {**o, 'lod': 'n'}
        T = g or s.metres(tile) * o.get('scale', 1); x0, z0 = min(q[0] for q in p), min(q[1] for q in p); x1, z1 = max(q[0] for q in p), max(q[1] for q in p); Y = y if callable(y) else lambda a, b: y; uvs = g is None
        def cut(q, ax, v, sg):
            r = []
            for i in range(len(q)):
                a, b = q[i - 1], q[i]; da, db = (a[ax] - v) * sg, (b[ax] - v) * sg
                if (da >= 0) != (db >= 0): t = da / (da - db); r.append((a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t))
                if db >= 0: r.append(b)
            return r
        for i in range(math.ceil((x1 - x0) / T)):
            for j in range(math.ceil((z1 - z0) / T)):
                X, Z = x0 + i * T, z0 + j * T; q = p
                for ax, v, sg in ((0, X, 1), (0, X + T, -1), (1, Z, 1), (1, Z + T, -1)): q = cut(q, ax, v, sg) if q else q
                r = []; [r.append(k) for k in q if not r or math.dist(r[-1], k) > .02]
                if len(r) < 3 or abs(area(r)) < .05: continue
                if len(r) == 4: L = [(0, 1, 2, 3)]
                else: L = [t if len(t) == 4 else (*t, t[2]) for t in tessellate_polygon([[Vector((*k, 0)) for k in r]])]
                for t in L: q4 = [r[k] for k in t]; s.quad(*[(k[0], Y(*k), k[1]) for k in q4], tile, col, n=(0, up, 0), fit=(1, 1), uv=[((k[0] - X) / T, (k[1] - Z) / T) for k in q4], **{k: v for k, v in o.items() if k != 'scale'})
    # ---- light and file
    def light(s, H, R=140, st=6):
        if s.hand: s.L = [[(np.array((.95, .95, .95)), np.zeros(3))] * 4 for _ in s.Q]; return        # far things: shaded by hand
        V, F = [], []
        for q in s.Q:
            if q[8] == 'f' or q[5] == 'glass' or not q[10]: continue
            b = len(V); V += [tuple(p) for p in q[0]]; F.append((b, b + 1, b + 2)); F.append((b, b + 2, b + 3))
        alb = {}; s.fa = [];
        for q in s.Q:
            if q[8] == 'f' or q[5] == 'glass' or not q[10]: continue
            c = np.array(q[4][:3]) if q[5] == 'baked' else np.array((.08, .09, .10)); s.fa += [(c, q[1])] * 2
        n0 = len(F); xs = np.arange(-R, R + 1, st); b = len(V); m = len(xs); V += [(x, H(x, z), z) for z in xs for x in xs]
        for i in range(m - 1):
            for j in range(m - 1): k = b + i * m + j; F.append((k, k + 1, k + m + 1)); F.append((k, k + m + 1, k + m))
        s.fa += [(np.array((.15, .15, .075)), np.array((0, 1., 0)))] * (len(F) - n0); T = BVHTree.FromPolygons(V, F, all_triangles=True); K = 44; g = 2.399963; D = [(math.sqrt((i + .5) / K) * math.cos(i * g), math.sqrt((i + .5) / K) * math.sin(i * g), math.sqrt(1 - (i + .5) / K)) for i in range(K)]; S = Vector(SUN); cache = {}
        jit = [Vector(SUN + .012 * np.array(v)).normalized() for v in ((1, 0, 0), (-1, 0, .5), (0, 0, -1))]
        def irr(p, n):                                                              # what reaches a point: (sky and bounce, sun)
            n = Vector(n); t = n.cross(Vector((0, 1, 0)) if abs(n.y) < .9 else Vector((1, 0, 0))).normalized(); u = n.cross(t); o = Vector(p) + n * .03; e = np.zeros(3)
            for a, b_, c in D:
                d = t * a + u * b_ + n * c; h, hn, k, far = T.ray_cast(o, d, 160)
                if h is None: e += SKY if d.y > 0 else GND; continue
                c_, fn = s.fa[k]; fn = -fn if float(np.dot(fn, d)) > 0 else fn; nl = max(0., float(np.dot(fn, SUN))); r = (SKY * .5 + GND * .5) * .55
                if nl > 0 and T.ray_cast(h + Vector(fn) * .03, S, 200)[0] is None: r = r + SUNK * nl
                e += c_ * r
            return e / K
        s.L = []
        for qi, q in enumerate(s.Q):
            P, n = q[0], q[1]; c = sum(P) / 4; far = q[8] == 'f'; w = []; ns = s.NS.get(qi)
            for pi, p in enumerate(P):
                n = ns[pi] if ns else n; nl = float(np.dot(n, SUN))
                key = (tuple(np.round(p, 2)), tuple(np.round(n, 2)), far); z = cache.get(key)
                if z is None or not far:
                    off = n * (s.far if far else .0); p1 = p + (c - p) * min(.22, .35 / (np.linalg.norm(c - p) + 1e-6)) + off
                    if z is None: z = irr(p1, n); cache[key] = z
                    v = 0
                    if nl > 0:
                        for t_ in ((.06, 0), (.22, 1), (.42, 2)): v += T.ray_cast(Vector(p + (c - p) * t_[0] + off + n * .02), jit[t_[1]], 200)[0] is None
                    w.append((z, SUNK * max(0, nl) * v / 3))
                else:
                    v = T.ray_cast(Vector(p + (c - p) * .1 + n * (s.far + .02)), S, 200)[0] is None if nl > 0 else 0; w.append((z, SUNK * max(0, nl) * v))
            s.L.append(w)
    def write(s):
        at = np.asarray(Image.open(OUT + '/' + s.sheet).convert('RGB')).astype('f8') / 255; mean = {}; C = at.shape[1] // 8
        for k, (c, r, n, _) in s.T.items(): mean[k] = at[r * C:(r + n) * C, c * C:(c + n) * C].reshape(-1, 3).mean(0) ** .85
        a3 = np.asarray(Image.open(OUT + '/lm-atlas3.webp').convert('RGB')).astype('f8') / 255 if any(s.three(q[2]) for q in s.Q) else None; S3 = 256
        for k, (c, r, w_, h_, _) in (TILES3 if a3 is not None else {}).items():
            if a3 is not None: mean[k] = a3[r * S3:(r + h_) * S3, c * S3:(c + w_) * S3].reshape(-1, 3).mean(0) ** .85
        ext = max(abs(v) for q in s.Q for p in q[0] for v in p) * 1.001; sc = ext / 32000; bin_, acc, views, meshes, stat = b'', [], [], [], {}; kinds = ['baked', 'lit', 'sheen', 'glass', 'baked3', 'lit3']
        def view(b):
            nonlocal bin_; bin_ += b'\0' * (-len(bin_) % 4); views.append(dict(buffer=0, byteOffset=len(bin_), byteLength=len(b))); bin_ += b; return len(views) - 1
        size = lambda q: (min(max(np.linalg.norm(q[1] - q[0]), np.linalg.norm(q[2] - q[3])), max(np.linalg.norm(q[3] - q[0]), np.linalg.norm(q[2] - q[1]))), np.linalg.norm(np.cross(q[2] - q[0], q[3] - q[1])) / 2); thin = {i for i, q in enumerate(s.Q) if q[8] in ('nf', 'f') and (size(q[0])[0] < s.thin or size(q[0])[1] < s.thin * 2)}      # too small to be seen from afar
        for lod in 'bnf':
            prim = []
            for kd in kinds:
                vs, idx, ix = {}, [], []
                for qi, (q, w) in enumerate(zip(s.Q, s.L)):
                    P, n, tile, uv, col, k, rough, metal, ld, alpha, _ = q
                    ld = ('n' if ld == 'nf' else '') if qi in thin else ld
                    k = k + '3' if s.three(tile) and k in ('baked', 'lit') else k
                    if k != kd or (lod != 'b' if ld == 'nf' else lod != ld): continue
                    t3 = s.three(tile); c0, r0, n0, m0 = TILES3[tile][:4] if t3 else (*s.T[tile][:3], s.T[tile][2]); pad = 2.5 / C; pd = 2 / S3; e = []; bk = kd[:5] == 'baked'; through = THRU.get(tile, 0)
                    for pi, (p, t, (sky, sun)) in enumerate(zip(P, uv, w)):
                        n = s.NS[qi][pi] if qi in s.NS else q[1]
                        a = np.array(col[:3], 'f8')
                        if bk: o = np.clip(tone(a * (sky + sun + through)) / mean[tile], 0, 1) ** 2
                        else: am = (GND + (SKY - GND) * (n[1] * .5 + .5)) + SUNK * max(0, float(np.dot(n, SUN))); o = np.clip(a * (np.minimum(sky + sun, am) / am).mean(), 0, 1)
                        U = [(c0 + pd + min(1, max(0, t[0])) * (n0 - 2 * pd)) / 8, (r0 + pd + min(1, max(0, t[1])) * (m0 - 2 * pd)) / 4] if t3 else [(c0 + pad + min(1, max(0, t[0])) * (n0 - 2 * pad)) / 8, (r0 + pad + min(1, max(0, t[1])) * (n0 - 2 * pad)) / s.rows]; key = (*(round(v / sc) for v in p), *(round(v * 65535) for v in U), *(int(v * 255 + .5) for v in o), *((round(v * 127) for v in n) if not bk else ()), round(rough, 2), round(metal, 2), s.GL.get(qi, 0)); e.append(vs.setdefault(key, len(vs)))
                    ix += [e[0], e[1], e[2]] + ([e[0], e[2], e[3]] if e[3] != e[2] and e[3] != e[0] else [])
                if not ix: continue
                K = list(vs); n = len(K); A = {}; ps = np.array([k[:3] for k in K], '<i2'); assert n < 65535
                def add(arr, ct, ty, norm=False, mm=False): acc.append(dict(bufferView=view(arr.tobytes()), componentType=ct, count=len(arr), type=ty, **(dict(normalized=True) if norm else {}), **(dict(min=arr[:, :3].min(0).tolist(), max=arr[:, :3].max(0).tolist()) if mm else {}))); return len(acc) - 1
                pad4 = lambda a: np.pad(a, ((0, 0), (0, 1)))
                A['POSITION'] = add(pad4(ps), 5122, 'VEC3', mm=True); views[-1]['byteStride'] = 8; A['TEXCOORD_0'] = add(np.array([k[3:5] for k in K], '<u2'), 5123, 'VEC2', True); A['COLOR_0'] = add(np.array([(*k[5:8], 3 * k[-1]) for k in K], 'u1'), 5121, 'VEC4', True); views[-1]['byteStride'] = 4
                if not bk: A['NORMAL'] = add(pad4(np.array([k[8:11] for k in K], 'i1')), 5120, 'VEC3', True); views[-1]['byteStride'] = 4
                prim.append((kd, dict(attributes=A, indices=add(np.array(ix, '<u2').reshape(-1, 1), 5123, 'SCALAR')))); stat[lod + ' ' + kd] = len(ix) // 3
            meshes.append(prim)
        M = [dict(name='lm_baked', doubleSided=True, extras=dict(kind='baked', map=s.sheet, glow=1)), dict(name='lm_lit', doubleSided=True, extras=dict(kind='lit', map=s.sheet, rough=s.rough, metal=s.metal, glow=1)), dict(name='lm_sheen', doubleSided=True, extras=dict(kind='lit', map=s.sheet, rough=s.sheen, metal=0)), dict(name='lm_glass', doubleSided=True, extras=dict(kind='glass', rough=.05), pbrMetallicRoughness=dict(baseColorFactor=[1, 1, 1, s.alpha])),
             dict(name='lm_baked3', doubleSided=True, extras=dict(kind='baked', map='lm-atlas3.webp', glow=1)), dict(name='lm_lit3', doubleSided=True, extras=dict(kind='lit', map='lm-atlas3.webp', rough=s.rough, metal=0, glow=1))]
        for pr in meshes: [p.update(material=kinds.index(k)) for k, p in pr]
        J = dict(asset=dict(version='2.0', generator='world_landmarks.py'), extensionsUsed=['KHR_mesh_quantization'], extensionsRequired=['KHR_mesh_quantization'], scene=0, scenes=[dict(nodes=[0, 1, 2])], nodes=[dict(name='lm_' + k, mesh=i, scale=[sc] * 3) for i, k in enumerate(('both', 'near', 'far'))], meshes=[dict(name=n, primitives=[p for _, p in m]) for n, m in zip(('both', 'near', 'far'), meshes)], materials=M, accessors=acc, bufferViews=views, buffers=[dict(byteLength=len(bin_) + (-len(bin_) % 4))])
        bin_ += b'\0' * (-len(bin_) % 4); j = json.dumps(J, separators=(',', ':')).encode(); j += b' ' * (-len(j) % 4); f = OUT + f'/lm-{s.name}.glb'; open(f, 'wb').write(struct.pack('<III', 0x46546C67, 2, 28 + len(j) + len(bin_)) + struct.pack('<II', len(j), 0x4E4F534A) + j + struct.pack('<II', len(bin_), 0x004E4942) + bin_)
        print(s.name, os.path.getsize(f) // 1024, 'KB triangles', stat, 'near', sum(v for k, v in stat.items() if k[0] != 'f'), 'far', sum(v for k, v in stat.items() if k[0] != 'n'))
    rough, metal, sheen, alpha = .09, 0, .40, .42; thin, hand, far = .45, False, .35
