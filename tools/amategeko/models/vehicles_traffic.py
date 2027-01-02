"""Vehicles that only drive in the traffic of Kigali (never the learner's own). Own designs in the manner of what is seen there, no badge, no maker's name.
    python vehicles_traffic.py suv|wagon|pickup|carrier|hatch|lorry [nobake]     one model, its cell of the shared picture goes to WORK
    python vehicles_traffic.py atlas                                             the shared picture traffic-ao.webp from the six cells
A body is written as a distance field: side view, plan and section of the lower body and of the cabin, joined and rounded. It is meshed, reduced, and then cut
(windows, lamps, wheel arches) with the tools of vehicles_lib.py. Three forms are in one file: nodes lod0 (with wheel_*), lod1, lod2; see fleet.js."""
from vehicles_lib import *
import vehicles_lib as VL
from vehicles_car import fr, on, HL, RL, face_to, face_dir, flipg, Sub, door_mirror, zr, dens, sst
import sys, pickle
WORK2 = os.environ.get('CARS_WORK', '/tmp/cars-work'); os.makedirs(WORK2, exist_ok=True)
CELL = (1024, 682); KINDS = ['suv', 'wagon', 'pickup', 'carrier', 'hatch', 'lorry']
for k, v in dict(bed=dict(kind='lit', color=(.36, .37, .385), rough=.22, metal=.85), skin=dict(kind='lit', color=(.052, .026, .016), rough=.6), shirt=dict(kind='lit', color=(.10, .13, .19), rough=.9), clad=dict(kind='lit', color=(.040, .042, .045), rough=.62),
                 tyre2=dict(kind='lit', color=(.017, .017, .018), rough=.86), glass2=dict(kind='glass', color=(.010, .014, .016), rough=.02, alpha=.80), tail2=dict(kind='lamp', lamp='tail', color=(.80, .05, .035), rough=.25), load=dict(kind='lit', color=(.13, .035, .022), rough=.55),
                 deck=dict(kind='lit', color=(.10, .085, .07), rough=.9), frame_=dict(kind='lit', color=(.018, .019, .021), rough=.7), boxw=dict(kind='lit', color=(.70, .71, .70), rough=.42)).items(): MATS[k] = v
MATS['alloy'] = dict(kind='lit', color=(.40, .41, .42), rough=.34, metal=.55); MATS['paint']['map'] = 'traffic-ao.webp'; MATS['paint2'].pop('map', None); MATS['paint2']['color'] = MATS['paint']['color'] = (.78, .79, .80)

# ---------------------------------------------------------------- distance fields
class Field:
    """Distance to a closed outline in the plane, read back with cubic B-splines (so that the surface has no kinks)."""
    def __init__(s, P, h=.010, pad=.35):
        P = ccw(np.array(P, float)); s.h = h; s.lo = P.min(0) - pad; n = np.ceil((P.max(0) + pad - s.lo) / h).astype(int) + 4; X = s.lo[0] + np.arange(n[0]) * h; Z = s.lo[1] + np.arange(n[1]) * h
        gx, gz = np.meshgrid(X, Z, indexing='ij'); q = np.stack([gx.ravel(), gz.ravel()], 1); d = np.full(len(q), 1e9); ins = np.zeros(len(q), bool)
        for a, b in zip(P, np.roll(P, -1, 0)):
            e = b - a; t = np.clip(((q - a) @ e) / max(e @ e, 1e-12), 0, 1); w = q - a - t[:, None] * e; d = np.minimum(d, (w * w).sum(1)); c = (a[1] > q[:, 1]) != (b[1] > q[:, 1])
            if e[1]: ins ^= c & (q[:, 0] < e[0] * (q[:, 1] - a[1]) / e[1] + a[0])
        s.g = (np.sqrt(d) * np.where(ins, -1, 1)).reshape(n)
    def __call__(s, x, z):
        u = np.clip((x - s.lo[0]) / s.h, 1.001, s.g.shape[0] - 3.001); v = np.clip((z - s.lo[1]) / s.h, 1.001, s.g.shape[1] - 3.001); i = u.astype(int); j = v.astype(int); a = u - i; b = v - j
        W = lambda t: ((1 - t) ** 3 / 6, (3 * t ** 3 - 6 * t * t + 4) / 6, (-3 * t ** 3 + 3 * t * t + 3 * t + 1) / 6, t ** 3 / 6); wa, wb = W(a), W(b); r = 0
        for p in range(4):
            for q in range(4): r = r + wa[p] * wb[q] * s.g[i + p - 1, j + q - 1]
        return r
def smax(a, b, r): h = np.clip(r - np.abs(a - b), 0, None); return np.maximum(a, b) + h * h / (4 * r)
def smin(a, b, r): return -smax(-a, -b, r)

def nets(f, lo, hi, h):
    """Surface nets on the half y >= 0 (f is even in y), corners drawn onto the surface."""
    n = [int(math.ceil((b - a) / h)) + 1 for a, b in zip(lo, hi)]; o = np.array([lo[0], -h / 2, lo[2]]); ax = [o[k] + np.arange(n[k]) * h for k in range(3)]
    G = np.stack(np.meshgrid(*ax, indexing='ij'), -1).reshape(-1, 3); v = f(G).reshape(n); S = v < 0
    c = np.zeros([k - 1 for k in n], int); acc = np.zeros(c.shape + (3,)); cnt = np.zeros(c.shape)
    for z in np.ndindex(2, 2, 2): c += S[tuple(slice(z[k], n[k] - 1 + z[k]) for k in range(3))]
    act = (c > 0) & (c < 8)
    for k in range(3):
        for a, b in np.ndindex(2, 2):
            z = [a, b]; z.insert(k, 0); y = list(z); y[k] = 1; A = v[tuple(slice(z[m], n[m] - 1 + z[m]) for m in range(3))]; B = v[tuple(slice(y[m], n[m] - 1 + y[m]) for m in range(3))]; m = (A < 0) != (B < 0); t = np.where(m, A / np.where(m, A - B, 1), 0)
            for q in range(3): acc[..., q] += np.where(m, t if q == k else z[q], 0)
            cnt += m
    idx = np.full(c.shape, -1); idx[act] = np.arange(act.sum()); I = np.argwhere(act); V = o + (I + acc[act] / cnt[act][:, None]) * h; F = []
    for k in range(3):
        p, q = [(1, 2), (2, 0), (0, 1)][k]; sl = [slice(None)] * 3; sl[k] = slice(0, -1); s2 = [slice(None)] * 3; s2[k] = slice(1, None); m = S[tuple(sl)] != S[tuple(s2)]; e = np.argwhere(m); sg = S[tuple(sl)][m]
        ok = (e[:, p] > 0) & (e[:, q] > 0) & (e[:, p] < n[p] - 1) & (e[:, q] < n[q] - 1); e = e[ok]; sg = sg[ok]; r = []
        for a, b in ((-1, -1), (0, -1), (0, 0), (-1, 0)): w = e.copy(); w[:, p] += a; w[:, q] += b; r.append(idx[w[:, 0], w[:, 1], w[:, 2]])
        r = np.stack(r, 1); r[~sg] = r[~sg][:, ::-1]; F.append(r)
    F = np.concatenate(F); F = F[(F >= 0).all(1)]; mid = np.abs(V[:, 1]) < h * .55; mid &= I[:, 1] == 0
    def grad(P): e = .004; return np.stack([(f(P + d) - f(P - d)) / (2 * e) for d in np.eye(3) * e], 1)
    for _ in range(4): g = grad(V); V = V - g * np.clip(f(V) / np.maximum((g * g).sum(1), .05), -h, h)[:, None]; V[mid, 1] = 0
    N = unit(grad(V)); N[mid, 1] = 0; return V, np.concatenate([F[:, [0, 1, 2]], F[:, [0, 2, 3]]]), unit(N)

class Body(Shell):
    def __init__(s, f, lo, hi, h=.021):
        s.A, s.T, s.AN = nets(f, lo, hi, h); s.f = f; s.half = True; s.tree = BVHTree.FromPolygons(s.A.tolist(), s.T.tolist()); s.lod = {}
        a, b, c = (s.A[s.T[:, k]] for k in range(3))
        if np.einsum('ij,ij->i', np.cross(b - a, c - a), s.AN[s.T[:, 0]]).sum() < 0: s.T = s.T[:, ::-1]
    def low(s, tris):
        if tris not in s.lod:
            me = bpy.data.meshes.new('d'); me.from_pydata(s.A.tolist(), [], s.T.tolist()); ob = bpy.data.objects.new('d', me); bpy.context.scene.collection.objects.link(ob); m = ob.modifiers.new('d', 'DECIMATE'); m.ratio = tris / len(s.T)
            e = ob.evaluated_get(bpy.context.evaluated_depsgraph_get()); q = e.to_mesh(); q.calc_loop_triangles(); V = np.array([v.co[:] for v in q.vertices]); F = np.array([t.vertices[:] for t in q.loop_triangles]); e.to_mesh_clear(); bpy.data.objects.remove(ob)
            V[np.abs(V[:, 1]) < .010, 1] = 0; s.lod[tris] = (s.snap(V), F)
        V, F = s.lod[tris]; s.V, s.F = V.copy(), F.copy(); s.tag = np.array(['paint'] * len(F), dtype=object); return s
    def at(s, k, a, b):
        """A point of the skin: f (y, z) seen from the front, r (y, z) from behind, s (x, z) from the side, t (x, y) from above."""
        if k in 'fr' and a < 0 or k == 't' and b < 0: P, N = s.at(k, *((-a, b) if k != 't' else (a, -b))); return P * [1, -1, 1], N * [1, -1, 1]
        P, N = s.lift(*{'f': (FRONT, [(a, b)]), 'r': (REAR, [(-a, b)]), 's': (SIDE, [(-a, b)]), 't': (TOP, [(a, b)])}[k]); return P[0], N[0]

def outline(sh, F, pts, r=.02, seg=4):
    """Points on the skin ('f', y, z[, radius]) -> outline in the frame F."""
    q = []
    for p in pts:
        P, N = sh.at(*p[:3])
        if P is None: print('misses the body', p); continue
        q.append(on(F, [tuple(P) + tuple(p[3:])])[0])
    return rpoly(q, r, seg)
def clip(P, lo, hi):
    def cut(P, s, k):
        r = []
        for i in range(len(P)):
            a, b = P[i], P[(i + 1) % len(P)]; da, db = s * (a[0] - k(a[1])), s * (b[0] - k(b[1]))
            if da >= 0: r.append(a)
            if da * db < 0: r.append(a + (b - a) * da / (da - db))
        return np.array(r)
    if lo is not None: P = cut(P, 1, lo)
    if hi is not None: P = cut(P, -1, hi)
    return P

def body_field(q):
    lo, gr, pl, pg = (Field(rpoly(q[k], .05, 6)) if k[0] == 's' else Field(np.array([(x, y) for x, y in rpoly(q[k], .1, 6)] + [(x, -y) for x, y in rpoly(q[k], .1, 6)[::-1]])) for k in ('side', 'sideg', 'plan', 'plang'))
    zb = q['belt']; arch = q['R'] + .055
    def f(P):
        x, y, z = P[:, 0], np.abs(P[:, 1]), P[:, 2]; m = sst(1.0, 1.8, x); kf, kr = q.get('warp', (.10, .07)); y2 = y * y
        inset = q['tuck'](x, z); d = np.minimum(np.hypot(x, z - q['R']), np.hypot(x - q['wb'], z - q['R'])); fl = q.get('flare', .012) * sst(arch + .13, arch + .03, d); bon = q.get('bulge', .012) * sst(.44, .34, y) * m
        a = lo(x + y2 * (kf * m - kr * (1 - m)), z + .055 * y2 - bon); b = pl(x, y) + inset - fl; low = smax(a, b, q.get('r1', .10))
        t = np.clip(z - zb, 0, None); c = gr(x + y2 * (kf * 1.35 * m - kr * (1 - m)), z + q.get('crown', .07) * y2); e = pg(x, y) + q.get('lean', .20) * t + .16 * t * t; g = smax(c, e, q.get('r2', .13))
        r = smin(low, g, q.get('r3', .05))
        return r
    return f

# ---------------------------------------------------------------- parts
def wheel_(R, W, rim, D, style=5):
    """Wheel round the y axis, outer side +y. D 0 near, 1 middle, 2 far."""
    h = W / 2; n = (18, 12, 8)[D]
    if D == 2: return [turn([(0, h * .9), (rim, h * .95)], n, 'alloy'), turn([(rim, h * 1.02), (R, h * .98), (R, -h)], n, 'tyre2')]
    if D: return [face_to(lathe([(R * .55, h * .96), (R - .02, h * .96), (R, h * .6), (R, -h * .6), (R - .02, -h)], (0, 0, 0), (0, 1, 0), n, 'tyre2', 50), (0, 0, 0)).copy() if 0 else fix_out(lathe([(rim, h * .93), (R - .02, h * .95), (R, h * .6), (R, -h * .7)], (0, 0, 0), (0, 1, 0), n, 'tyre2', 50))] + [turn([(0, h * .74), (rim * .55, h * .72), (rim, h * .90)], n, 'alloy')]
    o = [fix_out(lathe([(rim - .004, h * .74), (rim + .010, h * .97), (R - .022, h * .95), (R, h * .62), (R, -h * .62), (R - .020, -h * .95)], (0, 0, 0), (0, 1, 0), n, 'tyre2', 48))]
    o += [turn([(rim - .026, h * .25), (rim - .016, h * .80), (rim + .002, h * .90), (rim + .005, h * .78)], n, 'alloy'), turn([(rim - .024, h * .30), (.04, h * .10)], n // 2, 'under'), turn([(.150, h * .12), (.150, h * .26), (.05, h * .26)], 12, 'steel')]
    if style == 'steel':
        o.append(turn([(.0, h * .52), (.045, h * .52), (.055, h * .42), (rim * .62, h * .34), (rim * .80, h * .58), (rim - .014, h * .55)], n, 'steel')); a = np.linspace(0, 2 * math.pi, 8, endpoint=False)
        for t in a: c = V3(rim * .70 * math.cos(t), h * .475, rim * .70 * math.sin(t)); o.append(face_dir(Geo([c + V3(.021 * math.cos(k), .004 + .13 * (rim * .70) * 0, .021 * math.sin(k)) for k in np.linspace(0, 2 * math.pi, 6, endpoint=False)], [tuple(range(6))], 'under', 180), (0, 1, 0)))
        return o
    wide = {5: .034, 6: .027, 10: .014}[style]
    for k in range(style):
        secs = []
        for t in (0, .5, 1): r = .03 + t * (rim - .045); w = wide * (1.12 - .55 * t * (1 - t) * 2 + .12 * t); y = h * (.60 + .22 * t ** 1.4); secs.append([(r, y - .030, -w), (r, y - .003, -w * .85), (r, y - .003, w * .85), (r, y - .030, w)] if style == 10 else [(r, y - .030, -w), (r, y - .004, -w), (r, y, -w * .55), (r, y, w * .55), (r, y - .004, w), (r, y - .030, w)])
        o.append(orient(loft(secs, 'alloy', caps=False, angle=50)).rot('y', 360 / style * k + 18))
    o.append(turn([(0, h * .70), (.026, h * .69), (.032, h * .62), (.058, h * .56), (.060, h * .3)], 10, 'alloy')); return o

def mirror2(c, arm, gw=.20, gh=.135, d=.13, mat='paint2'):
    """Door mirror, about 90 triangles: bowl, glass, foot."""
    c = np.array(c, float); P = ccw(rpoly([(-gw / 2, -gh / 2), (gw / 2, -gh / 2), (gw / 2, gh / 2), (-gw / 2, gh / 2)], .035, 1)); k = np.array([(gw + .034) / gw, (gh + .036) / gh]); o = [loft([[c + V3(t, y, z) for y, z in P * k * f] for t, f in ((-.014, 1), (d * .35, 1.0), (d * .75, .82), (d, .45))], mat, angle=60)]
    o.append(plate(P, (c + V3(-.018, 0, 0), (0, -1, 0), (0, 0, 1)), 0, 'chrome')); a = np.array(arm, float); H = [(1, -1), (1, 1), (-1, 1), (-1, -1)]; o.append(loft([[a + V3(x * .055, 0, z * .022) for x, z in H], [c + V3(.05 + x * .04, -.04, -gh * .42 + z * .016) for x, z in H]], 'black')); return o

def driver(x, z, y=.36, D=0, pas=False):
    """Someone at the wheel, seen as a dark shape behind the glass: seat height z, hip at x."""
    e = lambda c, r, m, s=7: orient(lathe([(math.sin(math.pi * k / 4), -math.cos(math.pi * k / 4)) for k in range(5)], (0, 0, 0), (0, 0, 1), s, m, 180).xf(np.diag(r)).move(*c)); m = 'shirt' if not pas else 'load'
    o = [e((x - .10, y, z + .34), (.12, .20, .30), m), e((x - .115, y, z + .55), (.085, .215, .09), m, 6), e((x - .065, y, z + .78), (.098, .078, .118), 'skin'), e((x - .080, y, z + .825), (.098, .083, .085), 'black', 7), cyl((x - .10, y, z + .58), (x - .075, y, z + .72), .052, seg=6, mat='skin')]
    if not pas:
        for s in (1, -1): a, b, c = V3(x - .10, y + s * .20, z + .54), V3(x + .14, y + s * .25, z + .34), V3(x + .40, y + s * .13, z + .45); o += [tube([a, b], [.052, .043], 6, m), tube([b, c], [.040, .030], 6, 'skin')]
    return o

def cabin(q, D):
    """Seats, dashboard, wheel. q['seats']: x of the rows; z of the cushions in q['zs']."""
    o = []; z = q['zs']; w = q['wi']
    def seat(x, y, b, head=True):
        r = [pad((x, y, z - .06), (.48, b, .15), .04, 'cloth'), pad((x - .27, y, z + .26), (.12, b, .60), .045, 'cloth', lambda a, e, c: (a - (c + .3) * .28, e * (1 - .16 * (c > .2)), c))]
        return r + ([pad((x - .375, y, z + .64), (.08, .24, .16), .03, 'cloth')] if head else [])
    for i, x in enumerate(q['seats']):
        if i == 0: o += seat(x, .36, .48) + seat(x, -.36, .48)
        else: o += seat(x, 0, w * 1.62, False) + [box((x - .375, s * w * .52, z + .64), (.08, .24, .15), 0, 1, 'cloth') for s in (1, -1)]
    x = q['dash']; h = q['hd']; sec = lambda y: [(x + .42, y, h + .02), (x + .10, y, h), (x, y, h - .06), (x + .03, y, h - .24), (x + .42, y, h - .34)]; o.append(loft([sec(y) for y in (-w * .93, 0, w * .93)], 'plastic'))
    c = V3(x - .17, .36, h - .06); R = rotm('y', -24); o.append(tube([c + R @ V3(0, .185 * math.cos(a), .185 * math.sin(a)) for a in np.linspace(0, 2 * math.pi, 10, endpoint=False)], .015, 3, 'rubber', closed=True)); o.append(box((0, 0, 0), (.03, .32, .07), .012, 1, 'plastic').xf(R, c))
    a, b = q.get('x0', -q['ro']) + .16, q['seats'][0] + .85; o.append(box(((a + b) / 2, 0, z - .20), (b - a, w * 1.8, .04), 0, 1, 'under')); o += driver(q['seats'][0] - .03, z, .36) + (driver(q['seats'][0] - .03, z, -.36, pas=True) if q.get('mate') else []); return o

def build(q, sh, D, lines):
    """One vehicle in one of three forms. Returns half skin, other left parts, whole parts."""
    sh.low(q.get('tris', (800, 230, 75))[D]); o = []; ex = []; R = q['R']; WB = q['wb']; AR = q.get('AR', R + .055); hw = q['W'] / 2; na = (13, 8, 5)[D]
    arch = lambda cx: [(-(cx + AR * math.cos(a)), R + AR * math.sin(a)) for a in np.linspace(-.5, math.pi + .5, na)]
    for cx, t in ((WB, 'af'), (0., 'ar')):
        if t == 'ar' and q.get('noarch') or D == 2: continue
        sh.knife(SIDE, arch(cx) + [(-(cx - AR), -.1), (-(cx + AR), -.1)], t, region=lambda c: c[:, 1] > .45)
        if q.get('clad') and D < 2:
            k = q['clad']; a = np.linspace(-.2, math.pi + .2, na); sh.knife(SIDE, [(-(cx + (AR + k[1]) * math.cos(t_)), R + (AR + k[1]) * math.sin(t_)) for t_ in a] + [(-(cx - AR), -.1), (-(cx + AR), -.1)], 'clad', only=['paint'], region=lambda c: c[:, 1] > .5)
    if q.get('clad') and D < 2: z = q['clad'][0]; sh.cut((0, 0, z), (0, 0, 1), only=['paint']); sh.retag(lambda c: c[:, 2] < z, 'clad', only=['paint'])
    # glass
    fp = rpoly(side(q['dlo']), .035, 2) if D == 0 else np.array(side(q['dlo']))[:, :2]; zone = lambda c: c[:, 1] > .35; panes = []
    if D == 0:
        sh.knife(SIDE, fp, 'frame', region=zone); inn = offset(fp, .016); xs = q['posts']
        for i in range(len(xs) + 1):
            lo = None if i == len(xs) else (lambda z, a=xs[i]: -(a[0] - a[1] * (z - q['belt']) - a[2])); hi = None if i == 0 else (lambda z, a=xs[i - 1]: -(a[0] - a[1] * (z - q['belt']) + a[2])); P = clip(inn, hi, lo); t = 'pane%d' % i; sh.knife(SIDE, P, t, only=['frame']); panes.append(t)
    else: sh.knife(SIDE, fp, 'pane', region=zone)
    F_ = lambda P: [(p[0],) + tuple(p[1:]) for p in P]; mirror_ = lambda P, s=1: [(-.2 * s, P[0][1], 0)] + [(p[0] * s,) + tuple(p[1:]) for p in P] + [(-.2 * s, P[-1][1], 0)]
    wsr = lambda c: c[:, 0] > q['wsx']; ws = rpoly(mirror_(q['ws']), .03, 2) if D == 0 else np.array([p[:2] for p in mirror_(q['ws'])]); rgr = lambda c: c[:, 0] < q['rgx']; rg = rpoly(mirror_(q['rg'], -1), .03, 2) if D == 0 else np.array([p[:2] for p in mirror_(q['rg'], -1)])
    if D == 0:
        sh.knife(FRONT, ws, 'wframe', region=wsr); w2 = offset(ws, .024); w2[:, 0] = np.where(ccw(ws)[:, 0] < -.1, -.2, w2[:, 0]); sh.knife(FRONT, w2, 'ws', only=['wframe']); sh.knife(REAR, rg, 'rframe', region=rgr); w2 = offset(rg, .020); w2[:, 0] = np.where(ccw(rg)[:, 0] > .1, .2, w2[:, 0]); sh.knife(REAR, w2, 'rg', only=['rframe'])
    else: sh.knife(FRONT, ws, 'pane', region=wsr); sh.knife(REAR, rg, 'pane', region=rgr)
    # lamps, grille, lower openings
    sg = (2, 1, 1)[D]; sh.knife(HL, outline(sh, HL, q['head'], .02, sg), 'headl'); sh.knife(RL, outline(sh, RL, q['tail'], .02, sg), 'rlamp')
    sh.knife(FRONT, rpoly(mirror_(q['grille']), .02, (2, 1, 1)[D]), 'grille', only=['paint', 'clad'])
    if D < 2 and q.get('intake'): sh.knife(FRONT, rpoly(mirror_(q['intake']), .02, (2, 1, 1)[D]), 'intake', only=['paint', 'clad'])
    if D < 2 and q.get('fog'): sh.knife(HL, outline(sh, HL, q['fog'], .02, (2, 1, 1)[D]), 'fogp', only=['paint', 'clad'])
    if D == 0 and q.get('gate'): sh.knife(REAR, rpoly(mirror_(q['gate'], -1), .015, 3), 'prec', only=['paint', 'clad'])
    dn = sh.normals(sh.V[sh.F].mean(1)); c = sh.V[sh.F].mean(1); sh.tag[(sh.tag != 'af') & (sh.tag != 'ar') & (dn[:, 2] < -.6) & (c[:, 2] < q.get('low', .40)) & np.isin(sh.tag, ['paint', 'clad', 'intake'])] = 'under'
    if D < 2 and q.get('val'): sh.knife(REAR, [(-.2, -.1), (.2, -.1)] if 0 else rpoly([(-q['val'][0], -.1), (.2, -.1), (.2, q['val'][1]), (-q['val'][0] + .05, q['val'][1])], .02, 2 if D == 0 else 1), 'clad', only=['paint', 'under'], region=lambda c: c[:, 0] < -.35)
    if q.get('tags'): q['tags'](sh, D)
    half = [sh.geo('paint')]
    for t in ('clad', 'under', 'liner'):
        if (sh.tag == t).any(): o.append(sh.geo(t, 'cloth' if t == 'liner' else t))
    # wheel arches
    for cx, t in ((WB, 'af'), (0., 'ar')):
        if (sh.tag == t).any(): sh.patch(t)
        if t == 'ar' and q.get('noarch') or D == 2: continue
        a = np.linspace(-.25, math.pi + .25, na); P, N = sh.lift(SIDE, [(-(cx + AR * math.cos(k)), R + AR * math.sin(k)) for k in a]); k = [i for i, p in enumerate(P) if p is not None and p[1] > .4]; r0 = [P[i] for i in k]; n = len(r0); lp = 'clad' if q.get('clad') else 'paint2'
        if D == 0:
            ri = [p - V3(0, .030, 0) for p in r0]; o.append(face_to(Geo(np.array(r0 + ri), [(i, i + 1, n + i + 1, n + i) for i in range(n - 1)], lp, 60), (cx, .5, R))); r0 = ri
        rb = [V3(p[0], .48, p[2]) for p in r0]; o += [face_to(Geo(np.array(r0 + rb), [(i, i + 1, n + i + 1, n + i) for i in range(n - 1)], 'under', 60), (cx, .6, R)), face_to(Geo(np.array([V3(cx, .48, R - .1)] + rb), [(0, i + 1, i + 2) for i in range(n - 1)], 'under', 60), (cx, 9, R))]
    # panes
    if D == 0:
        o.append(sh.patch('frame').geo('gloss'))
        for i, t in enumerate(panes): o.append(sh.patch(t).geo('glass' if i < q.get('clearglass', 1) else 'glass2'))
        o += [sh.patch('wframe').geo('gloss'), sh.patch('ws').geo('glass'), sh.patch('rframe').geo('gloss'), sh.patch('rg').geo('glass2')]
    else: o.append(sh.patch('pane').geo('gloss'))
    # head lamp: bed, bowls, signal, clear cover
    d = unit(np.array([.88, .47, 0])); p = sh.patch('headl')
    if D == 2: o.append(p.geo('head'))
    else:
        fl = p.moved(d * -.050); o += [fl.geo('bed')] + ([p.wall(fl, 'gloss', flip=True), p.geo('clear')] if D == 0 else [])
        if D: o[-1] = p.geo('head')
        else:
            for k, a, b, r, m in q['bowls']:
                P, N = sh.at(k, a, b); dr = unit(np.array([1, .25 if m != 'left' else .7, 0.])); c = P - d * .040
                if m == 'left': o.append(face_dir(lathe([(0, .012), (r * .7, .006), (r, -.016)], c, dr, 8, 'left', 60), dr)); continue
                o += [face_dir(lathe([(.012, -.022), (r * .7, -.014), (r, .012)], c, dr, 10, 'chrome', 50), dr), face_dir(lathe([(0, .008), (r * .45, .002), (r * .58, -.02)], c, dr, 7, 'head', 60), dr)]
    # tail lamp: red skin with a darker surround, reverse and signal fields
    p = sh.patch('rlamp'); s = Sub(p, sh)
    if D < 2:
        for t, pts in q['tailf']: s.knife(RL, outline(sh, RL, pts, .006, 1), t, only=['paint'])
    for t, m in (('paint', 'tail'), ('reverse', 'reverse'), ('left', 'left'), ('gap', 'gloss'), ('red2', 'tail2')):
        if (s.tag == t).any(): o.append(s.geo(t, m))
    # grille
    p = sh.patch('grille'); r = p.moved((-.045, 0, 0)) if D == 0 else p; o += ([p.wall(r, 'gloss', flip=True)] if D == 0 else []) + [r.geo('black')]
    def bar(y1, z0, z1, h, dep, mat, w=.010, arc=2.): P, N = sh.lift(FRONT, [(y1 * t, z0 + (z1 - z0) * t ** arc) for t in ((0, .5, 1) if D == 0 else (0, 1))]); return tube([a - V3(dep, 0, 0) for a in P if a is not None], 1, mat=mat, caps=False, up=(0, 0, 1), sect=[(w, -h), (w, h), (-w, h), (-w, -h)] if D == 0 else [(w, -h), (w, h)], angle=30)
    if D < 2: o += [bar(*b) for b in q['bars'][:None if D == 0 else 3]]
    if D == 0:
        for y, z0, z1, m in q.get('uprights', ()): a, b = sh.at('f', y, z0)[0], sh.at('f', y, z1)[0]; o.append(tube([a - V3(.012, 0, 0), b - V3(.012, 0, 0)], .009, 4, m, angle=30))
    if (sh.tag == 'intake').any(): p = sh.patch('intake'); r = p.moved((-.05, 0, 0)) if D == 0 else p; o += ([p.wall(r, 'black', flip=True)] if D == 0 else []) + [r.geo('black')]
    if (sh.tag == 'fogp').any():
        p = sh.patch('fogp'); r = p.moved((-.035, -.018, 0)) if D == 0 else p; o += ([p.wall(r, 'black', flip=True)] if D == 0 else []) + [r.geo('black')]
        if D == 0 and q.get('fogl'): P, N = sh.at('f', *q['fogl']); o += [face_dir(lathe([(0, .012), (.030, .008), (.036, 0)], P - d * .028, (1, .1, 0), 9, 'bed', 60), (1, 0, 0)), face_dir(lathe([(.034, .004), (.041, .010), (.046, 0)], P - d * .028, (1, .1, 0), 9, 'chrome', 60), (1, 0, 0))]
    if (sh.tag == 'prec').any(): p = sh.patch('prec'); r = p.moved((.012, 0, 0)); o += [p.wall(r, 'black', flip=True), r.geo('black')]
    # number plates
    zf = q['zpf']; x = sh.at('f', 0, zf)[0][0]; w = [(-.26, -.055), (.26, -.055), (.26, .055), (-.26, .055)]
    if D < 2: ex += [box((x + .002, 0, zf), (.016, .54, .124), .003 if D == 0 else 0, 1, 'black'), plate(w, ((x + .0125, 0, zf), (0, 1, 0), (0, 0, 1)), .003, 'plate_f')]
    zr_, yr = q['zpr'], q.get('ypr', 0); P, N = sh.at('r', yr, zr_) if not q.get('xpr') else (V3(q['xpr'], yr, zr_), V3(-1, 0, 0)); tl = unit(V3(N[2] * 1., 0, -N[0] * 1.)); tl = tl if tl[2] > 0 else -tl
    if D < 2: ex.append(plate(w, (P + N * .007, (0, -1, 0), tl), .010, 'plate_r'))
    if D == 0 and q.get('refl'): P, N = sh.at('r', *q['refl']); tl = unit(V3(N[2], 0, -N[0])); o.append(plate(rpoly([(-.075, -.018), (.075, -.018), (.075, .018), (-.075, .018)], .008, 1), (P + N * .006, unit(np.cross(tl if tl[2] > 0 else -tl, N)), tl if tl[2] > 0 else -tl), .006, 'tail2'))
    # wheels
    tr = q.get('track', hw - .125) + .03 * (D == 2); piv = {}; W = wheel_(R, q.get('tw', .22), q.get('rim', R * .66), D, q.get('style', 5)); dual = q.get('dual')
    for nme, a, y in (('wheel_fl', WB, tr), ('wheel_fr', WB, -tr), ('wheel_rl', 0, q.get('trr', tr)), ('wheel_rr', 0, -q.get('trr', tr))):
        l = place_wheel(W, a, y, R, nme if D == 0 else 'x', 11 if a else 40)
        if dual and not a: l += place_wheel([W[0]], a, y - math.copysign(q['tw'] + .03, y), R, nme if D == 0 else 'x', 40)
        ex += l; piv[nme] = (a, y, R)
    # what sticks out
    if D < 2:
        m = q['mirror']
        if D == 0:
            o += mirror2(m['c'], m['arm'], m.get('gw', .20), m.get('gh', .135), m.get('d', .13), m.get('mat', 'paint2'))
        else: o.append(box(np.array(m['c']) + V3(.05, 0, 0), (.13, .21, .15), .035, 1, m.get('mat', 'paint2')))
    if D == 0:
        for x, z in q['handles']:
            P, N = sh.at('s', x, z); L = .19; y = P[1]; o += [tube(spline([(x + L / 2, y - .004, z), (x + L / 2 - .03, y + .024, z), (x - L / 2 + .03, y + .024, z), (x - L / 2, y - .004, z)], 1), .012, 4, q.get('hmat', 'paint2'), up=(0, 0, 1)), plate(rpoly([(-.05, -.024), (.05, -.024), (.05, .024), (-.05, .024)], .022, 2), ((x + .01, y + .002, z), (-1, 0, 0), (0, 0, 1)), 0, 'black')]
        z = q['ws'][0][1]
        for a, b, y1, y2 in ((.10, .64, .02, .60), (-.56, -.02, -.60, -.04)):
            P = [sh.at('f', y, zz + .02) for y, zz in ((a, z - .012), ((a + b) / 2, z + .035), (y1, z + .025), ((y1 + y2) / 2, z + .035), (y2, z + .028))]; f = lambda i, h: P[i][0] + P[i][1] * h; ex += [tube([f(0, .012), f(1, .016)], [.010, .006], 4, 'black'), tube([f(2, .007), f(3, .007), f(4, .007)], .0065, 4, 'rubber')]
        if q.get('rail'): x0, x1, y = q['rail']; P = [sh.at('t', x0 + (x1 - x0) * t, y)[0] for t in (0, .06, .35, .65, .94, 1)]; h = [0, .042, .048, .048, .042, 0]; o.append(tube([p + V3(0, 0, k) for p, k in zip(P, h)], .013, 5, q.get('railm', 'steel'), up=(0, 0, 1))); o += [box(P[k] + V3(0, 0, .02), (.05, .022, .05), .006, 1, 'black') for k in (2, 3)]
        if q.get('board'): x0, x1, z = q['board']; o.append(tube([(x0, hw - .075, z), (x0 - .06, hw - .045, z), (x1 + .06, hw - .045, z), (x1, hw - .075, z)], .028, sect=[(-1, -.7), (1, -.7), (1, .7), (-1, .7)], mat='clad', up=(0, 0, 1), angle=30))
        ex += [cyl((q['aer'][0], q['aer'][1], zr(sh, *q['aer'][:2]) - .01), (q['aer'][0] - q['aer'][2] * .6, q['aer'][1], zr(sh, *q['aer'][:2]) + q['aer'][2]), .005, .003, 5, 'black')] if q.get('aer') else []
        ex += cabin(q, D)
        if q.get('spoiler'): z, y = q['spoiler']; P = [sh.at('t', q['xs'], y * t)[0] for t in (0, .5, 1)]; S = [[p + V3(.10, 0, .004), p + V3(-.02, 0, .020), p + V3(-.075, 0, .010), p + V3(-.02, 0, -.004)] for p in P[::-1] + [p * [1, -1, 1] for p in P[1:]]]; ex.append(orient(loft(S, 'paint2', angle=60)))
        zt = q.get('ztl'); P, N = sh.at('r', 0, zt); ex.append(box(P + V3(-.004, 0, 0), (.016, .22, .018), .003, 1, 'tail'))
        if q.get('exh'): x, y, z = q['exh']; ex.append(cyl((x + .22, y, z), (x, y, z), .024, seg=10, mat='steel'))
    if D < 2:
        for cx in ((0, WB) if D == 0 else (0,)): a = AR + .005; o.append(box((cx - a * .985, hw - .145, R * .78), (.010, .20, R * .72), 0, 1, 'rubber').rot('y', 0))
    # lining of the roof and posts: the coarsest skin pushed inwards
    if D == 0:
        V, F = sh.lod.get(90) or sh.low(90) and sh.lod[90]; N = sh.normals(V); k = (V[F][:, :, 2] > q['belt'] + .02).all(1) & (N[F].mean(1)[:, 2] > .55); g = Geo(V - N * .035, F[k], 'cloth', 60); o.append(flipg(g)); 
    if q.get('more'): a, b = q['more'](q, sh, D); o += a; ex += b
    if D == 0:
        def ln(k, pts, w=.0055, smooth=True):
            Fm = {'s': SIDE, 'f': FRONT, 'r': REAR, 't': TOP}[k]; pts = [((-p[0], p[1]) if k in 'sr' else p) for p in pts]; P = spline(pts, 8) if smooth else dens(pts); a, b = sh.lift(Fm, [tuple(z) for z in P]); lines.append((a, b, w))
        for l in q['lines']: ln(*l)
    return half, sides(o), ex, piv

# ---------------------------------------------------------------- the six
def tuck(z1, z2, zt, sl=0., a=.055, b=.030, crease=None):
    """How far the flank lies inside its widest line: sill, widest from z1 to z2, belt zt. crease: (z at x = 0, slope, depth)."""
    def f(x, z):
        r = a * np.clip((z1 - z) / (z1 - .25), 0, 1.3) ** 2 + b * np.clip((z - z2 - sl * x) / (zt - z2), 0, 1.5) ** 2
        if crease: h = z - crease[0] - crease[1] * x; r = r + crease[2] * sst(.004, -.018, h) * sst(-.24, -.05, h) * sst(-.75, -.2, x) * sst(3.4, 2.6, x)
        return r
    return f

def suv():
    q = dict(L=4.50, W=1.83, H=1.70, wb=2.62, ro=.93, R=.345, rim=.222, belt=1.05, style=5, tw=.225)
    q['side'] = [(3.28, .25, .08), (3.50, .31, .10), (3.565, .50, .08), (3.55, .70, .08), (3.51, .93, .10), (3.38, 1.005, .15), (2.85, 1.075, .6), (2.20, 1.125, .3), (1.2, 1.07, .3), (-.84, 1.08, .05), (-.915, .82, .1), (-.93, .55, .06), (-.90, .34, .06), (-.72, .26, .05)]
    q['sideg'] = [(2.30, 1.06, .1), (1.46, 1.615, .30), (.65, 1.69, .9), (-.42, 1.665, .5), (-.73, 1.61, .06), (-.87, 1.06, .1), (-.82, .94, .05), (2.2, .94, .05)]
    q['plan'] = [(3.58, 0, 0), (3.55, .42, .4), (3.38, .75, .25), (2.95, .885, .4), (.9, .915, 2), (-.3, .905, .6), (-.80, .85, .12), (-.92, .62, .2), (-.93, 0, 0)]; q['plang'] = [(2.8, 0, 0), (2.7, .62, .3), (2.0, .80, .5), (1.0, .85, 1), (-.3, .835, .5), (-.84, .755, .15), (-1.0, .5, .2), (-1.0, 0, 0)]
    q['tuck'] = tuck(.62, .74, 1.05, .01, crease=(.86, .012, .010)); q['clad'] = (.40, .045); q['flare'] = .016
    q['dlo'] = [(2.06, 1.085, .02), (1.46, 1.485, .14), (.95, 1.553, .5), (.2, 1.560, .5), (-.42, 1.530, .15), (-.70, 1.36, .10), (-.62, 1.12, .07), (.4, 1.085, .5)]; q['posts'] = [(1.02, .06, .040), (.10, .06, .035), (-.24, -.30, .022)]
    q['ws'] = [(0, 1.150, 0), (.62, 1.140, .10), (.735, 1.150, .04), (.590, 1.560, .06), (0, 1.588, 0)]; q['wsx'] = 1.3; q['rg'] = [(0, 1.13, 0), (.60, 1.13, .06), (.52, 1.52, .06), (0, 1.55, 0)]; q['rgx'] = -.5
    q['head'] = [('f', .50, .755, .02), ('f', .70, .740, .04), ('s', 3.10, .820, .05), ('s', 3.0, .945, .03), ('f', .74, .965, .10), ('f', .47, .912, .02)]; q['bowls'] = [('f', .57, .830, .052, 'head'), ('f', .69, .842, .054, 'head'), ('s', 3.17, .875, .036, 'left')]
    q['tail'] = [('r', .545, 1.06, .02), ('s', -.70, 1.085, .02), ('s', -.67, .98, .05), ('s', -.74, .755, .04), ('r', .66, .745, .03), ('r', .60, .90, .06)]; q['tailf'] = [('reverse', [('r', .60, .875), ('r', .755, .875), ('r', .755, .815), ('r', .63, .815)]), ('left', [('r', .755, .875), ('s', -.70, .875), ('s', -.72, .815), ('r', .755, .815)]), ('red2', [('r', .57, 1.03), ('r', .74, 1.04), ('r', .74, 1.005), ('r', .57, .995)])]
    q['grille'] = [(0, .765, 0), (.44, .775, .02), (.465, .895, .02), (0, .897, 0)]; q['bars'] = [(.46, .832, .836, .016, .004, 'chrome'), (.45, .796, .802, .006, .010, 'grey'), (.46, .866, .870, .006, .010, 'grey'), (.47, .907, .912, .010, -.003, 'chrome', .008)]
    q['intake'] = [(0, .43, 0), (.40, .435, .03), (.36, .60, .04), (0, .605, 0)]; q['fog'] = [('f', .50, .44, .03), ('f', .735, .47, .03), ('f', .735, .60, .04), ('f', .52, .585, .03)]; q['fogl'] = (.62, .525)
    q['zpf'] = .665; q['zpr'] = .815; q['gate'] = [(0, .735, 0), (.335, .735, .02), (.335, .895, .02), (0, .895, 0)]; q['mirror'] = dict(c=(1.92, 1.0, 1.155), arm=(1.97, .855, 1.10)); q['handles'] = [(1.18, .955), (.24, .955)]
    q['rail'] = (1.15, -.55, .565); q['aer'] = (-.45, 0, .14); q['seats'] = (.96, .10); q['zs'] = .62; q['wi'] = .70; q['dash'] = 1.62; q['hd'] = 1.08; q['spoiler'] = (0, .56); q['xs'] = -.62; q['ztl'] = 1.60; q['exh'] = (-.88, -.55, .27); q['refl'] = (.60, .52)
    q['lines'] = [('s', [(2.10, .42), (2.12, .70), (2.12, .95), (2.07, 1.07)]), ('s', [(1.03, .42), (1.03, .8), (1.045, 1.07)]), ('s', [(.40, .42), (.33, .56), (.20, .72), (.10, .92), (.075, 1.07)]), ('s', [(2.10, .415), (1.2, .415), (.40, .415)], .006, False), ('s', [(2.10, 1.10), (1.48, 1.51), (.95, 1.580), (.2, 1.587), (-.05, 1.58)], .004),
                 ('t', [(3.46, .0), (3.43, .30), (3.34, .50)]), ('t', [(3.32, .52), (3.0, .66), (2.6, .745), (2.2, .78)]), ('r', [(0, .66), (.50, .66), (.665, .70)]), ('r', [(.60, 1.09), (.555, 1.48), (.50, 1.575), (0, 1.60)]), ('s', [(2.62 + .40, .74), (3.10, .70), (3.30, .66)]), ('s', [(-.30, .86), (-.30, .98), (-.42, .98), (-.42, .86), (-.30, .86)], .004, False)]
    return q

def wagon():
    q = dict(L=4.85, W=1.92, H=1.88, wb=2.79, ro=1.12, R=.385, rim=.232, belt=1.15, style=6, tw=.255, lean=.15)
    q['side'] = [(3.44, .33, .06), (3.67, .38, .07), (3.73, .55, .06), (3.71, .73, .06), (3.67, 1.00, .07), (3.52, 1.085, .12), (2.95, 1.155, .6), (2.30, 1.205, .3), (1.2, 1.17, .3), (-.90, 1.17, .05), (-.965, .88, .1), (-.985, .62, .04), (-.96, .42, .05), (-.75, .36, .05)]
    q['sideg'] = [(2.40, 1.14, .08), (1.66, 1.765, .22), (.7, 1.855, 1), (-.5, 1.85, .5), (-.85, 1.80, .08), (-.945, 1.15, .1), (-.90, 1.02, .05), (2.3, 1.02, .05)]
    q['plan'] = [(3.74, 0, 0), (3.72, .50, .4), (3.56, .81, .20), (3.15, .935, .35), (.9, .960, 2), (-.4, .950, .5), (-.88, .90, .10), (-.975, .72, .15), (-.985, 0, 0)]; q['plang'] = [(2.9, 0, 0), (2.8, .68, .3), (2.1, .835, .5), (1.0, .880, 1), (-.4, .870, .5), (-.92, .81, .12), (-1.1, .55, .2), (-1.1, 0, 0)]
    q['tuck'] = tuck(.70, .84, 1.15, 0, a=.05, b=.028, crease=(.99, .0, .010)); q['clad'] = (.50, .055); q['flare'] = .026; q['r1'] = .08; q['r2'] = .11; q['low'] = .48
    q['dlo'] = [(2.18, 1.185, .02), (1.66, 1.610, .12), (1.1, 1.695, .5), (.2, 1.710, .6), (-.60, 1.690, .10), (-.80, 1.61, .08), (-.86, 1.21, .06), (.4, 1.185, .5)]; q['posts'] = [(1.05, .05, .045), (.08, .04, .042), (-.12, 0, .010)]
    q['ws'] = [(0, 1.250, 0), (.68, 1.235, .10), (.790, 1.250, .04), (.665, 1.705, .06), (0, 1.735, 0)]; q['wsx'] = 1.45; q['rg'] = [(0, 1.215, 0), (.66, 1.215, .05), (.60, 1.69, .06), (0, 1.71, 0)]; q['rgx'] = -.6
    q['head'] = [('f', .50, .800, .03), ('f', .74, .800, .03), ('s', 3.26, .830, .04), ('s', 3.18, .985, .03), ('f', .78, 1.010, .06), ('f', .50, 1.000, .04)]; q['bowls'] = [('f', .595, .905, .068, 'head'), ('f', .735, .905, .046, 'head'), ('s', 3.30, .905, .042, 'left')]
    q['tail'] = [('r', .735, 1.12, .02), ('s', -.80, 1.14, .02), ('s', -.80, .80, .03), ('r', .735, .77, .02)]; q['tailf'] = [('reverse', [('r', .70, .93), ('r', .86, .93), ('s', -.70, .93), ('s', -.70, .865), ('r', .86, .865), ('r', .70, .865)]), ('left', [('r', .70, .865), ('r', .86, .865), ('s', -.70, .865), ('s', -.70, .795), ('r', .86, .795), ('r', .70, .79)])]
    q['grille'] = [(0, .795, 0), (.455, .795, .03), (.455, 1.010, .03), (0, 1.018, 0)]; q['bars'] = [(.46, .797, .797, .012, -.002, 'chrome', .012), (.46, 1.010, 1.004, .013, -.002, 'chrome', .012)]; q['uprights'] = [(y, .815, .995, 'chrome') for y in (.035, .105, .175, .245, .315, .385)]
    q['intake'] = [(0, .50, 0), (.42, .50, .03), (.42, .60, .03), (0, .60, 0)]; q['fog'] = [('f', .54, .49, .03), ('f', .76, .51, .03), ('f', .76, .63, .03), ('f', .56, .625, .03)]; q['fogl'] = (.655, .560)
    q['zpf'] = .705; q['zpr'] = .60; q['ypr'] = 0; q['mirror'] = dict(c=(2.05, 1.06, 1.28), arm=(2.10, .895, 1.21), gw=.20, gh=.17, mat='chrome'); q['handles'] = [(1.23, 1.035), (.20, 1.035)]; q['hmat'] = 'chrome'
    q['rail'] = (1.25, -.70, .63); q['aer'] = (2.35, .70, .0) and None; q['seats'] = (1.0, .20, -.34); q['zs'] = .74; q['wi'] = .73; q['dash'] = 1.70; q['hd'] = 1.20; q['spoiler'] = None; q['ztl'] = 1.765; q['board'] = (2.26, .52, .43); q['exh'] = (-.92, -.62, .37); q['refl'] = (.72, .60)
    q['lines'] = [('s', [(2.22, .51), (2.24, .80), (2.23, 1.05), (2.18, 1.16)]), ('s', [(1.07, .51), (1.07, .8), (1.08, 1.17)]), ('s', [(.50, .51), (.42, .68), (.24, .82), (.06, .92), (.04, 1.17)]), ('s', [(2.22, .515), (1.2, .515), (.50, .515)], .006, False), ('s', [(2.20, 1.20), (1.68, 1.635), (1.1, 1.72), (.2, 1.735), (.03, 1.73)], .004),
                 ('t', [(3.62, 0), (3.60, .30), (3.52, .52)]), ('t', [(3.50, .54), (3.2, .73), (2.8, .80), (2.35, .83)]), ('r', [(.70, .72), (.71, 1.0), (.70, 1.2), (.635, 1.70), (.55, 1.755), (0, 1.77)]), ('r', [(0, .715), (.70, .715)]), ('s', [(-.42, .92), (-.42, 1.06), (-.56, 1.06), (-.56, .92), (-.42, .92)], .004, False)]
    def more(q, sh, D):                                             # the spare wheel in its cover on the tailgate
        n = (24, 12, 8)[D]; x = -.985; c = (0, 0, 0); g = orient(lathe([(0, .0), (.33, .0), (.355, .03), (.360, .10), (.335, .128), (.30, .134), (.27, .124), (0, .130)][:8], (x + .03, -.05, 1.005), (-1, 0, 0), n, 'paint2' if D < 2 else 'black', 40)); return [], [g] + ([box((x + .04, -.05, 1.0), (.10, .20, .20), 0, 1, 'black')] if D == 0 else [])
    q['more'] = more; return q

def pickup():
    q = dict(L=5.25, W=1.83, H=1.78, wb=3.05, ro=1.24, R=.370, rim=.215, belt=1.09, style=6, tw=.245, lean=.20, bulge=.018)
    q['side'] = [(3.72, .33, .07), (3.94, .39, .09), (4.005, .56, .07), (3.985, .76, .07), (3.94, .95, .09), (3.79, 1.035, .15), (3.25, 1.095, .5), (2.66, 1.140, .3), (1.2, 1.10, .3), (-1.13, 1.125, .02), (-1.175, .62, .03), (-1.12, .54, .03), (-.6, .50, .1), (.6, .36, .1)]
    q['sideg'] = [(2.78, 1.08, .08), (2.02, 1.655, .25), (1.35, 1.760, .8), (.80, 1.745, .4), (.56, 1.71, .06), (.42, 1.09, .06), (.46, .98, .04), (2.6, .98, .05)]
    q['plan'] = [(4.02, 0, 0), (3.985, .45, .4), (3.82, .765, .22), (3.40, .890, .35), (1.4, .912, 2), (-1.08, .905, .1), (-1.175, .885, .04), (-1.180, 0, 0)]; q['plang'] = [(3.2, 0, 0), (3.1, .62, .3), (2.5, .80, .5), (1.6, .845, 1), (.62, .825, .1), (.40, .79, .05), (.40, 0, 0)]
    q['tuck'] = tuck(.66, .80, 1.10, 0, a=.05, crease=(.93, .0, .010)); q['clad'] = None; q['flare'] = .030; q['r1'] = .07; q['r2'] = .11; q['low'] = .60; q['AR'] = .435
    q['dlo'] = [(2.52, 1.125, .02), (1.98, 1.530, .12), (1.45, 1.612, .5), (.95, 1.618, .3), (.70, 1.585, .07), (.60, 1.16, .05), (1.4, 1.125, .5)]; q['posts'] = [(1.46, .05, .042)]; q['clearglass'] = 2
    q['ws'] = [(0, 1.175, 0), (.64, 1.160, .10), (.745, 1.170, .04), (.610, 1.605, .06), (0, 1.635, 0)]; q['wsx'] = 1.8; q['rg'] = [(0, 1.20, 0), (.58, 1.20, .05), (.53, 1.59, .06), (0, 1.60, 0)]; q['rgx'] = .62
    q['head'] = [('f', .50, .795, .03), ('f', .72, .785, .03), ('s', 3.52, .850, .05), ('s', 3.42, .965, .03), ('f', .76, .985, .08), ('f', .47, .955, .03)]; q['bowls'] = [('f', .585, .872, .060, 'head'), ('f', .715, .880, .048, 'head'), ('s', 3.58, .905, .038, 'left')]
    q['tail'] = [('r', .785, 1.08, .01), ('s', -1.085, 1.085, .01), ('s', -1.085, .735, .01), ('r', .785, .73, .01)]; q['tailf'] = [('reverse', [('r', .76, .93), ('r', .85, .93), ('s', -1.0, .93), ('s', -1.0, .86), ('r', .85, .86), ('r', .76, .86)]), ('left', [('r', .76, 1.07), ('r', .85, 1.07), ('s', -1.0, 1.065), ('s', -1.0, 1.0), ('r', .85, 1.0), ('r', .76, 1.0)])]
    q['grille'] = [(0, .775, 0), (.44, .785, .03), (.455, .955, .03), (0, .965, 0)]; q['bars'] = [(.45, .868, .868, .020, .000, 'chrome', .010), (.45, .820, .822, .006, .010, 'grey', .008), (.45, .918, .916, .006, .010, 'grey', .008), (.46, .772, .782, .010, -.002, 'chrome', .010), (.46, .968, .960, .010, -.002, 'chrome', .010)]
    q['intake'] = [(0, .47, 0), (.44, .48, .04), (.42, .60, .04), (0, .60, 0)]; q['fog'] = [('f', .56, .48, .03), ('f', .76, .52, .03), ('f', .76, .65, .03), ('f', .58, .63, .03)]; q['fogl'] = (.66, .575)
    q['zpf'] = .690; q['zpr'] = .485; q['xpr'] = -1.232; q['mirror'] = dict(c=(2.38, 1.03, 1.215), arm=(2.43, .865, 1.14), gw=.20, gh=.17); q['handles'] = [(1.62, .985), (.80, .985)]; q['rail'] = None; q['aer'] = (2.62, .74, .55); q['seats'] = (1.42, .82); q['zs'] = .66; q['wi'] = .70; q['dash'] = 2.10; q['hd'] = 1.13; q['spoiler'] = None; q['ztl'] = 1.10; q['floor'] = 1.6; q['board'] = (2.56, .60, .40); q['mate'] = 1
    q['lines'] = [('s', [(2.52, .44), (2.54, .70), (2.55, .95), (2.52, 1.11)]), ('s', [(1.47, .44), (1.47, .8), (1.48, 1.11)]), ('s', [(.66, .44), (.60, .70), (.60, .95), (.62, 1.11)]), ('s', [(2.52, .445), (1.2, .445), (.66, .445)], .006, False), ('s', [(2.54, 1.14), (2.0, 1.555), (1.45, 1.638), (.95, 1.645), (.68, 1.61)], .004), ('s', [(.385, .40), (.385, 1.12)], .022, False),
                 ('t', [(3.88, 0), (3.85, .30), (3.76, .50)]), ('t', [(3.74, .52), (3.4, .69), (3.0, .76), (2.65, .78)]), ('r', [(.772, .64), (.772, 1.12)], .008, False), ('r', [(0, .635), (.772, .635)], .006, False), ('r', [(.66, .74), (.66, .99), (0, .99)], .005, False), ('r', [(.66, .74), (0, .74)], .005, False)]
    X0, X1, Y = -1.095, .345, .795
    def tags(sh, D): sh.knife(TOP, [(X0, -.2), (X1, -.2), (X1, Y), (X0, Y)], 'hole' if D < 2 else 'clad', region=lambda c: c[:, 2] > .95)     # opening of the bed
    q['tags'] = tags
    def more(q, sh, D):
        def bed():                                                  # walls, floor, wheel boxes, dark strip on the rim
            zf = .70; c = (-.38, 0, 1.0); at = lambda x, y: sh.f and np.array([x, y, 1.09 - .055 * y * y + (sh.at('t', x - (.03 if x > 0 else -.03), min(y + .02, .82))[0][2] - 1.09 + .055 * y * y)]); rim = [at(x, Y) for x in np.linspace(X0, X1, 5 if D == 0 else 2)]; low = [V3(p[0], p[1], zf) for p in rim]; n = len(rim)
            g = [Geo(np.array(rim + low), [(i, i + 1, n + i + 1, n + i) for i in range(n - 1)], 'paint2' if D == 0 else 'clad')] + [Geo(np.array([rim[k] * [1, 0, 1], rim[k], low[k], low[k] * [1, 0, 1]]), [(0, 1, 2, 3)], 'paint2' if D == 0 else 'clad') for k in (0, -1)] + [Geo(np.array([low[0] * [1, 0, 1], low[0], low[-1], low[-1] * [1, 0, 1]]), [(0, 1, 2, 3)], 'clad')]
            r = [face_to(e, c) for e in g]
            if D == 0: r += [box((0, .69, .80), (.86, .21, .20), .04, 1, 'clad'), tube([rim[0] * [1, 0, 1]] + rim + [rim[-1] * [1, 0, 1]], .016, 4, 'black', caps=False)] + [box((-.38, y, zf + .008), (1.42, .05, .016), 0, 1, 'clad') for y in (.12, .30, .48)]
            return r
        if D == 2: return [], [box((-1.20, 0, .49), (.08, 1.66, .14), 0, 1, 'black')]
        o = bed(); ex = [box((-1.195, 0, .485), (.09, 1.70, .150), .02 if D == 0 else 0, 1, 'steel'), box((-1.19, 0, .562), (.085, .60, .008), 0, 1, 'black'), box((.35, 0, .62), (.06, 1.5, .24), 0, 1, 'black')]
        if D == 0:
            ex += [box((-.4, y, .46), (1.6, .07, .12), .01, 1, 'frame_') for y in (.42, -.42)] + [box((-1.168, 0, .995), (.012, .22, .07), .008, 1, 'black')]
            P = [(.44, .60, 1.13), (.40, .60, 1.55), (.40, .52, 1.68), (.40, 0, 1.70)]; ex.append(tube(spline(P + [(a, -b, c) for a, b, c in P[-2::-1]], 3), .024, 7, 'steel')); o.append(tube([(.40, .56, 1.45), (.12, .66, 1.14)], .020, 6, 'steel'))
        return o, ex
    q['more'] = more; return q

def carrier():
    q = dict(L=4.68, W=1.74, H=1.85, wb=2.83, ro=.98, R=.318, rim=.205, belt=1.07, style=10, tw=.20, lean=.12, bulge=.006)
    q['side'] = [(3.42, .20, .08), (3.64, .26, .1), (3.695, .46, .08), (3.675, .69, .08), (3.60, .86, .12), (3.42, .96, .18), (3.1, 1.04, .4), (2.78, 1.10, .2), (1.5, 1.06, .3), (-.91, 1.08, .05), (-.965, .78, .1), (-.98, .5, .06), (-.95, .29, .06), (-.75, .22, .05)]
    q['sideg'] = [(3.02, 1.03, .1), (2.02, 1.70, .40), (1.1, 1.845, .9), (-.5, 1.835, .5), (-.83, 1.785, .07), (-.945, 1.07, .1), (-.9, .95, .05), (2.9, .95, .05)]
    q['plan'] = [(3.71, 0, 0), (3.67, .42, .4), (3.49, .725, .22), (3.05, .848, .35), (.9, .870, 2), (-.5, .866, .5), (-.88, .83, .10), (-.97, .68, .15), (-.98, 0, 0)]; q['plang'] = [(3.5, 0, 0), (3.4, .55, .3), (2.75, .745, .5), (1.5, .808, 1), (-.4, .803, .5), (-.90, .765, .10), (-1.1, .55, .2), (-1.1, 0, 0)]
    q['tuck'] = tuck(.52, .80, 1.07, 0, a=.04, b=.022, crease=(.93, .012, .008)); q['clad'] = None; q['flare'] = .006; q['r2'] = .09
    q['dlo'] = [(2.62, 1.085, .02), (1.94, 1.590, .20), (1.4, 1.685, .5), (.4, 1.700, .8), (-.48, 1.685, .12), (-.63, 1.61, .08), (-.70, 1.14, .06), (.6, 1.095, .6)]; q['posts'] = [(2.03, .10, .032), (1.16, .02, .040), (.02, .02, .042)]; q['clearglass'] = 2
    q['ws'] = [(0, 1.140, 0), (.56, 1.120, .10), (.675, 1.125, .04), (.600, 1.655, .08), (0, 1.690, 0)]; q['wsx'] = 1.75; q['rg'] = [(0, 1.16, 0), (.62, 1.16, .05), (.565, 1.66, .06), (0, 1.68, 0)]; q['rgx'] = -.6
    q['head'] = [('f', .45, .690, .02), ('f', .68, .680, .04), ('s', 3.18, .800, .06), ('s', 3.02, .955, .02), ('f', .66, .860, .20), ('f', .44, .790, .02)]; q['bowls'] = [('f', .53, .738, .040, 'head'), ('f', .635, .752, .044, 'head'), ('s', 3.28, .815, .032, 'left')]
    q['tail'] = [('r', .655, 1.58, .03), ('s', -.70, 1.60, .03), ('s', -.76, 1.10, .1), ('s', -.80, .96, .03), ('r', .60, .93, .03), ('r', .66, 1.06, .04)]; q['tailf'] = [('reverse', [('r', .58, 1.12), ('r', .76, 1.12), ('s', -.7, 1.12), ('s', -.7, 1.045), ('r', .76, 1.045), ('r', .58, 1.045)]), ('left', [('r', .58, 1.045), ('r', .76, 1.045), ('s', -.7, 1.045), ('s', -.7, .965), ('r', .76, .965), ('r', .58, .965)]), ('red2', [('r', .60, 1.42), ('r', .70, 1.42), ('s', -.7, 1.42), ('s', -.7, 1.38), ('r', .70, 1.38), ('r', .60, 1.38)])]
    q['grille'] = [(0, .690, 0), (.415, .690, .02), (.425, .790, .02), (0, .810, 0)]; q['bars'] = [(.42, .716, .716, .010, .004, 'chrome'), (.42, .752, .750, .010, .004, 'chrome'), (.425, .790, .782, .009, .002, 'chrome'), (.43, .822, .802, .010, -.004, 'chrome', .010)]
    q['intake'] = [(0, .32, 0), (.54, .325, .04), (.48, .46, .05), (0, .46, 0)]; q['fog'] = [('f', .56, .36, .03), ('f', .72, .39, .03), ('f', .72, .53, .05), ('f', .59, .51, .03)]; q['fogl'] = (.645, .445)
    q['zpf'] = .540; q['zpr'] = .935; q['gate'] = [(0, .855, 0), (.33, .855, .02), (.33, 1.015, .02), (0, 1.015, 0)]; q['mirror'] = dict(c=(2.42, .985, 1.175), arm=(2.47, .840, 1.115), gw=.20, gh=.16); q['handles'] = [(1.30, .955), (1.02, .955)]
    q['rail'] = None; q['aer'] = (-.6, 0, .10); q['seats'] = (1.50, .55, -.32); q['zs'] = .68; q['wi'] = .66; q['dash'] = 2.16; q['hd'] = 1.12; q['val'] = (.62, .36); q['refl'] = (.60, .50); q['spoiler'] = (0, .60); q['xs'] = -.72; q['ztl'] = 1.78; q['floor'] = 3.2; q['mate'] = 1
    q['lines'] = [('s', [(2.40, .30), (2.43, .60), (2.42, .95), (2.38, 1.09)]), ('s', [(1.17, .30), (1.165, .8), (1.165, 1.08)]), ('s', [(.50, .30), (.45, .50), (.28, .68), (.08, .78), (.02, 1.08)]), ('s', [(2.40, .305), (1.2, .305), (.50, .305)], .006, False), ('s', [(1.17, .935), (.2, .945), (-.62, .950)], .011, False), ('s', [(2.0, 1.62), (1.4, 1.71), (.4, 1.725), (-.02, 1.72)], .004), ('s', [(1.165, 1.69), (1.17, 1.715)], .005, False),
                 ('t', [(3.50, 0), (3.47, .28), (3.36, .50)]), ('t', [(3.34, .52), (3.15, .64), (2.95, .70)]), ('r', [(0, .60), (.50, .60), (.62, .66), (.635, .90)]), ('r', [(.64, 1.15), (.60, 1.68), (.54, 1.76), (0, 1.775)]), ('s', [(-.34, .64), (-.34, .77), (-.47, .77), (-.47, .64), (-.34, .64)], .004, False)]
    return q

def hatch():
    q = dict(L=3.88, W=1.69, H=1.51, wb=2.46, ro=.62, R=.292, rim=.185, belt=.95, style='steel', tw=.18, lean=.22, bulge=.006)
    q['side'] = [(3.0, .20, .08), (3.20, .26, .1), (3.255, .43, .08), (3.24, .60, .08), (3.15, .745, .12), (2.96, .845, .2), (2.55, .945, .6), (2.15, 1.0, .3), (1.2, .95, .3), (-.50, 1.0, .05), (-.60, .76, .1), (-.62, .50, .06), (-.59, .30, .06), (-.42, .22, .05)]
    q['sideg'] = [(2.40, .92, .1), (1.34, 1.440, .35), (.60, 1.515, .8), (-.12, 1.475, .4), (-.38, 1.415, .06), (-.565, .98, .1), (-.5, .86, .05), (2.2, .84, .05)]
    q['plan'] = [(3.265, 0, 0), (3.22, .38, .4), (3.04, .685, .25), (2.60, .812, .35), (.8, .845, 1.5), (0, .838, .5), (-.42, .785, .15), (-.59, .56, .2), (-.62, 0, 0)]; q['plang'] = [(2.9, 0, 0), (2.8, .52, .3), (1.9, .728, .5), (.9, .782, 1), (-.1, .765, .5), (-.47, .68, .14), (-.72, .45, .2), (-.72, 0, 0)]
    q['tuck'] = tuck(.52, .66, .95, .0, a=.045, crease=(.80, .012, .010)); q['clad'] = None; q['flare'] = .014
    q['dlo'] = [(2.02, .965, .02), (1.32, 1.325, .20), (.85, 1.395, .4), (.2, 1.400, .5), (-.12, 1.355, .15), (-.36, 1.14, .06), (-.25, 1.02, .08), (.5, .975, .5)]; q['posts'] = [(1.02, .06, .038), (.10, .28, .030)]; q['clearglass'] = 3
    q['ws'] = [(0, 1.025, 0), (.56, 1.005, .10), (.660, 1.010, .04), (.545, 1.395, .07), (0, 1.425, 0)]; q['wsx'] = 1.15; q['rg'] = [(0, 1.05, 0), (.50, 1.05, .06), (.43, 1.335, .06), (0, 1.36, 0)]; q['rgx'] = -.15
    q['head'] = [('f', .43, .605, .03), ('f', .62, .590, .05), ('s', 2.86, .680, .08), ('s', 2.66, .815, .02), ('f', .62, .775, .20), ('f', .44, .690, .03)]; q['bowls'] = [('f', .515, .655, .048, 'head'), ('f', .625, .675, .034, 'head'), ('s', 2.90, .715, .034, 'left')]
    q['tail'] = [('r', .575, 1.03, .03), ('s', -.40, 1.10, .02), ('s', -.33, .95, .08), ('s', -.42, .70, .05), ('r', .60, .69, .04), ('r', .545, .86, .10)]; q['tailf'] = [('reverse', [('r', .50, .845), ('r', .68, .845), ('s', -.3, .845), ('s', -.3, .785), ('r', .68, .785), ('r', .50, .785)]), ('left', [('r', .50, .925), ('r', .68, .925), ('s', -.3, .925), ('s', -.3, .845), ('r', .68, .845), ('r', .50, .845)])]
    q['grille'] = [(0, .645, 0), (.33, .650, .02), (.36, .700, .02), (0, .705, 0)]; q['bars'] = [(.34, .676, .676, .008, .006, 'chrome')]
    q['intake'] = [(0, .28, 0), (.46, .285, .05), (.40, .435, .06), (0, .445, 0)]; q['fog'] = [('f', .52, .33, .03), ('f', .66, .36, .03), ('f', .66, .46, .04), ('f', .54, .45, .03)]; q['fogl'] = (.59, .405)
    q['zpf'] = .515; q['zpr'] = .765; q['gate'] = [(0, .685, 0), (.325, .685, .02), (.325, .845, .02), (0, .845, 0)]; q['mirror'] = dict(c=(1.80, .935, 1.04), arm=(1.85, .800, .985), gw=.18, gh=.12, d=.12); q['handles'] = [(1.17, .845), (.24, .850)]; q['hmat'] = 'black'
    q['rail'] = None; q['aer'] = (.95, 0, .22); q['seats'] = (.92, .10); q['zs'] = .54; q['wi'] = .63; q['dash'] = 1.56; q['hd'] = .96; q['spoiler'] = (0, .48); q['xs'] = -.24; q['ztl'] = 1.40; q['floor'] = 2.3; q['exh'] = (-.58, -.45, .24); q['val'] = (.52, .33); q['refl'] = (.50, .44)
    q['lines'] = [('s', [(1.97, .28), (2.0, .55), (2.0, .85), (1.96, .955)]), ('s', [(1.03, .28), (1.03, .7), (1.045, .96)]), ('s', [(.42, .28), (.38, .44), (.24, .60), (.10, .74), (.06, .97)]), ('s', [(1.97, .285), (1.2, .285), (.42, .285)], .006, False), ('s', [(2.05, .985), (1.34, 1.350), (.85, 1.422), (.2, 1.427), (0, 1.41)], .004),
                 ('t', [(3.10, 0), (3.07, .25), (2.98, .42)]), ('t', [(2.96, .44), (2.75, .60), (2.45, .69), (2.2, .715)]), ('r', [(0, .60), (.45, .60), (.56, .64), (.575, .69)]), ('r', [(.52, 1.06), (.455, 1.35), (.40, 1.39), (0, 1.40)]), ('s', [(-.20, .72), (-.20, .83), (-.31, .83), (-.31, .72), (-.20, .72)], .004, False)]
    return q

def closed(D, xa, xb, W, z):
    """The closed body of a delivery lorry, in place of the drop sides: smooth white walls, metal edges, two doors with their bars. No words on it."""
    zt = 2.86; xm = (xa + xb) / 2; l = xb - xa; o = [box((xm, 0, (z + zt) / 2), (l, 2 * W, zt - z), 0, 1, 'boxw')]
    if D == 2: return o
    o += [box((xm, y * W, h), (l + .02, .045, .07), 0, 1, 'steel') for y in (1, -1) for h in (z + .02, zt - .025)] + [box((x, y * W, (z + zt) / 2), (.06, .045, zt - z), 0, 1, 'steel') for y in (1, -1) for x in (xa + .02, xb - .02)] + [box((x, 0, h), (.045, 2 * W, .07), 0, 1, 'steel') for x in (xa, xb) for h in (z + .02, zt - .025)]
    if D == 1: return o + [box((xa - .004, 0, (z + zt) / 2), (.012, .03, zt - z - .1), 0, 1, 'black')]
    o += [box((xa - .002, 0, (z + zt) / 2), (.012, .016, zt - z - .12), 0, 1, 'black')] + [cyl((xa - .035, y, z + .03), (xa - .035, y, zt - .05), .014, seg=6, mat='steel') for y in (.16, -.16, .62, -.62)]      # the gap and the closing bars
    o += [box((xa - .030, y, h), (.03, .07, .05), 0, 1, 'frame_') for y in (.16, -.16, .62, -.62) for h in (z + .12, z + .95, zt - .16)] + [box((xa - .045, y + s * .09, z + .62), (.014, .22, .03), 0, 1, 'steel') for y, s in ((.16, 1), (-.16, -1), (.62, 1), (-.62, -1))] + [box((xa - .012, y, h), (.03, .05, .11), 0, 1, 'steel') for y in (.975, -.975) for h in (z + .25, z + .95, z + 1.6)]
    o += [box((xb - .004 + .012, y, zt - .09), (.02, .09, .035), 0, 1, 'left') for y in (.85, -.85)] + [box((x, y * (W + .014), z + .03), (.10, .012, .035), 0, 1, 'left') for x in (xa + .5, xm, xb - .5) for y in (1, -1)]         # small lamps on the edges
    return o

def lorry():
    q = dict(L=5.90, W=2.00, H=2.17, wb=3.30, ro=1.45, R=.375, rim=.215, belt=1.32, style='steel', tw=.195, lean=.07, bulge=0, warp=(.10, .0), noarch=1, tris=(800, 260, 110), AR=.465, track=.80, trr=.86, dual=1, crown=.06)
    q['side'] = [(2.74, .62, .05), (2.72, 1.38, .05), (4.38, 1.38, .06), (4.425, .95, .3), (4.44, .60, .06), (4.42, .42, .06), (4.05, .40, .05), (3.0, .60, .05)]
    q['sideg'] = [(4.42, 1.22, .1), (4.12, 2.02, .22), (3.62, 2.155, .35), (2.90, 2.145, .12), (2.76, 2.05, .08), (2.72, 1.2, .05)]
    q['plan'] = [(4.45, 0, 0), (4.43, .50, .4), (4.30, .84, .18), (3.95, .930, .2), (2.80, .925, .1), (2.72, .90, .04), (2.72, 0, 0)]; q['plang'] = [(4.7, 0, 0), (4.6, .60, .2), (4.22, .855, .3), (3.5, .905, .5), (2.82, .895, .08), (2.72, .86, .05), (2.72, 0, 0)]
    q['tuck'] = tuck(.62, .9, 1.32, 0, a=.02, b=.012, crease=(1.14, 0, .008)); q['clad'] = None; q['flare'] = 0; q['r1'] = .08; q['r2'] = .10; q['low'] = .66
    q['dlo'] = [(4.08, 1.27, .06), (3.92, 1.86, .10), (3.70, 1.925, .10), (3.08, 1.925, .06), (3.05, 1.42, .06), (3.72, 1.40, .10), (3.86, 1.27, .08)]; q['posts'] = [(3.87, .0, .016)]; q['clearglass'] = 2
    q['ws'] = [(0, 1.300, 0), (.66, 1.300, .08), (.775, 1.330, .06), (.725, 1.920, .08), (0, 1.960, 0)]; q['wsx'] = 4.0; q['rg'] = [(0, 1.50, 0), (.50, 1.50, .05), (.50, 1.88, .05), (0, 1.88, 0)]; q['rgx'] = 2.95
    q['head'] = [('f', .50, .690, .03), ('f', .72, .690, .03), ('s', 4.20, .715, .03), ('s', 4.20, .860, .03), ('f', .72, .885, .03), ('f', .50, .885, .03)]; q['bowls'] = [('f', .595, .787, .070, 'head'), ('s', 4.255, .787, .040, 'left')]
    q['tail'] = [('r', .60, .86, .01), ('r', .68, .86, .01), ('r', .68, .80, .01), ('r', .60, .80, .01)]; q['tailf'] = []
    q['grille'] = [(0, .955, 0), (.60, .955, .03), (.58, 1.130, .03), (0, 1.130, 0)]; q['bars'] = [(.58, .990, .990, .010, .010, 'grey'), (.58, 1.043, 1.043, .010, .010, 'grey'), (.58, 1.095, 1.095, .010, .010, 'grey')]
    q['intake'] = [(0, .47, 0), (.45, .47, .03), (.45, .53, .03), (0, .53, 0)]; q['zpf'] = .600; q['zpr'] = .72; q['xpr'] = -1.452; q['mirror'] = dict(c=(4.16, 1.10, 1.62), arm=(4.14, .91, 1.76), gw=.18, gh=.32, d=.09, mat='black'); q['handles'] = [(3.17, 1.215)]; q['hmat'] = 'black'
    q['rail'] = None; q['aer'] = None; q['seats'] = (3.36,); q['zs'] = 1.06; q['wi'] = .78; q['dash'] = 3.86; q['hd'] = 1.38; q['spoiler'] = None; q['ztl'] = 2.02; q['floor'] = .5; q['mate'] = 1
    q['lines'] = [('s', [(3.92, 1.26), (3.93, 1.05), (3.86, .92)]), ('s', [(4.10, 1.25), (4.10, 1.1), (4.0, .94)], .005), ('s', [(2.90, .68), (2.90, 1.3), (2.93, 1.96), (3.0, 1.99), (3.68, 1.985), (3.95, 1.91)], .006), ('s', [(2.90, .685), (2.92, .685)], .006, False), ('f', [(0, .915), (.62, .915), (.80, .915)], .008, False), ('f', [(0, 1.235), (.70, 1.235)], .008, False), ('f', [(.60, .915), (.635, 1.10), (.655, 1.235)], .005), ('f', [(0, .655), (.86, .655)], .008, False)]
    def tags(sh, D):
        sh.patch('rlamp') if (sh.tag == 'rlamp').any() else None
    def more(q, sh, D):
        o = []; ex = []; xa, xb = -1.45, 2.60; W = 1.0; z = .98
        ex += [box((.6, 0, z - .115), (xb - xa + 1.0 if D == 0 else 4, .70, .15), 0, 1, 'frame_')]
        bed = [box(((xa + xb) / 2, 0, z - .03), (xb - xa, 2 * W - .04, .06), 0, 1, 'deck')]
        for y in (1, -1):                                          # drop sides: frame and boards
            bed.append(box(((xa + xb) / 2, y * (W - .02), z + .20), (xb - xa, .035, .40), 0, 1, 'load'))
            if D == 0: bed += [box(((xa + xb) / 2, y * (W - .002), z + h), (xb - xa, .018, .028), 0, 1, 'load') for h in (.02, .14, .26, .385)] + [box((x, y * (W + .004), z + .19), (.05, .030, .44), 0, 1, 'frame_') for x in (xa + .03, xa + 1.36, xa + 2.70, xb - .03)] + [box((x, y * (W + .008), z + .33), (.09, .02, .035), 0, 1, 'steel') for x in (xa + .16, xa + 1.24, xa + 1.48, xb - .16)]
        bed.append(box((xa + .02, 0, z + .20), (.035, 2 * W - .06, .40), 0, 1, 'load')); bed.append(box((xb - .02, 0, z + .20), (.04, 2 * W - .06, .40), 0, 1, 'load'))
        if D == 0:
            bed += [box((xa - .002, 0, z + h), (.02, 2 * W - .06, .028), 0, 1, 'load') for h in (.02, .14, .26, .385)] + [box((xa - .004, y, z + .33), (.02, .09, .035), 0, 1, 'steel') for y in (.82, -.82)]
            bed += [cyl((xb - .02, y, z), (xb - .02, y, 2.02), .022, seg=6, mat='frame_') for y in (.90, .45, 0, -.45, -.90)] + [cyl((xb - .02, -.92, h), (xb - .02, .92, h), .022, seg=6, mat='frame_') for h in (1.70, 2.02)]
            ex += [cyl((1.35, -.62, .66), (2.25, -.62, .66), .20, seg=14, mat='steel', bevel=.02), box((1.75, .72, .66), (.62, .30, .30), .02, 1, 'black'), box((0, 0, .375), (.24, .30, .26), .06, 1, 'frame_'), cyl((0, -.75, .375), (0, .75, .375), .06, seg=7, mat='frame_'), cyl((3.3, -.7, .375), (3.3, .7, .375), .05, seg=6, mat='frame_'), box((xa + .05, 0, .60), (.06, 1.7, .09), .01, 1, 'frame_'), box((3.1, 0, .72), (.9, 1.1, .26), 0, 1, 'under')]
            ex += [box((x, y, .52), (.012, .42, .44), 0, 1, 'rubber') for x in (-.50,) for y in (.76, -.76)] + [box((.02, y, z - .085), (1.02, .46, .012), 0, 1, 'black') for y in (.76, -.76)]
        else: ex += [box((1.75, 0, .66), (.7, 1.6, .26), 0, 1, 'black')]
        if D == 1: bed.append(box((xb - .02, 0, 1.70), (.04, 1.84, .04), 0, 1, 'frame_'))
        if D < 2: ex += [box((xa - .004, 0, .72), (.016, .56, .15), 0, 1, 'black')]
        for s in (1, -1):                                          # lamp boxes
            y = s * .72; l = 'left' if s > 0 else 'right'
            if D == 0: ex += [box((xa + .0, y, .80), (.05, .40, .13), .008, 1, 'black')] + [box((xa - .028, y + s * a, .80), (.012, .115, .10), .004, 1, b) for a, b in ((.13, l), (0, 'tail'), (-.13, 'reverse'))]
            else: ex.append(box((xa - .01, y, .80), (.03, .36, .11), 0, 1, 'tail'))
        return o, ex + [g.on('bed') for g in flat(bed)] + [g.on('box') for g in flat(closed(D, xa, xb, W, z))]
    q['more'] = more; q['tags'] = tags; q['nolamp'] = 1; return q

# ---------------------------------------------------------------- file
def write(path, forms, piv):
    """forms: per lod {(node, mat): (P, N, U, shade, dust)}. Positions as 16 bit numbers, no texture places where none are needed."""
    bufs = []; views = []; acc = []; mats = []; mi = {}; nodes = []; meshes = []; off = 0; tris = {}; pool = [[], [], []]     # three heaps: places (8 bytes), normals, colours and picture places (4), corners
    def put(a, target, ct, ty, norm=False, mm=None):
        b = a.tobytes(); v = 2 if target != 34962 else 0 if a.strides[0] == 8 else 1; d = dict(bufferView=v, byteOffset=sum(map(len, pool[v])), componentType=ct, count=len(a) if ty != 'SCALAR' else a.size, type=ty); pool[v].append(b)
        if norm: d['normalized'] = True
        if mm: d['min'], d['max'] = mm
        acc.append(d); return len(acc) - 1
    for lod, groups in enumerate(forms):
        names = []; [names.append(k[0]) for k in groups if k[0] not in names]
        if lod == 0: names = [n for n in names if n not in ('wheel_fr', 'wheel_rl', 'wheel_rr')]
        for n in names:
            pv = np.array(piv.get(n, (0, 0, 0)), float); ks = [k for k in groups if k[0] == n]; sc = max(np.abs(groups[k][0] - pv).max() for k in ks) * 1.0005; prims = []; tc = 0
            for k in ks:
                P, N, U, c, du = groups[k]; m = k[1]; pos = np.zeros((len(P), 4), '<i2'); pos[:, :3] = np.round((P - pv) @ GL.T / sc * 32767); no = np.zeros((len(P), 4), 'i1'); no[:, :3] = np.round(unit(N @ GL.T) * 127); mp = MATS[m].get('map')
                uv = np.round(np.stack([U[:, 0], 1 - U[:, 1]], 1).clip(0, 1) * 65535).astype('<u2') if mp else np.zeros((len(P), 2), '<u2'); col = np.full((len(P), 4), 255, 'u1'); g = np.clip(c, 0, 1); col[:, :3] = np.round(g * 255)
                if mp: col[:, 0] = np.round(g[:, 0] * (1 - du) ** 2 * 255)
                key = np.concatenate([pos.view('u1').reshape(len(P), -1), (no // 14).view('u1'), uv.view('u1').reshape(len(P), -1), (np.sqrt(col / 255.) * 13).astype('u1')], 1); kv = np.ascontiguousarray(key).view(np.dtype((np.void, key.shape[1]))).reshape(-1); _, idx, inv = np.unique(kv, return_index=True, return_inverse=True); inv = inv.reshape(-1); tri = inv.reshape(-1, 3); tri = tri[(tri[:, 0] != tri[:, 1]) & (tri[:, 1] != tri[:, 2]) & (tri[:, 0] != tri[:, 2])]; tc += len(tri)
                if m not in mi:
                    q = MATS[m]; ex = {'kind': q['kind'], 'rough': q['rough'], 'metal': q.get('metal', 0)}
                    for z in ('map', 'lamp'):
                        if q.get(z): ex[z] = q[z]
                    d = dict(name=m, extras=ex, pbrMetallicRoughness=dict(baseColorFactor=[round(float(v), 4) for v in q['color']] + [q.get('alpha', 1)], roughnessFactor=q['rough'], metallicFactor=q.get('metal', 0)))
                    if q.get('alpha', 1) < 1: d['alphaMode'] = 'BLEND'
                    mi[m] = len(mats); mats.append(d)
                pq = pos[idx]; at = dict(POSITION=put(pq, 34962, 5122, 'VEC3', True, (pq[:, :3].min(0).tolist(), pq[:, :3].max(0).tolist())), NORMAL=put(no[idx], 34962, 5120, 'VEC3', True), COLOR_0=put(col[idx], 34962, 5121, 'VEC4', True))
                if mp: at['TEXCOORD_0'] = put(uv[idx], 34962, 5123, 'VEC2', True)
                prims.append(dict(attributes=at, indices=put(tri.reshape(-1).astype('<u2'), 34963, 5123, 'SCALAR'), material=mi[m]))
            nm = 'lod%d' % lod if n == 'body' else n; meshes.append(dict(name=nm, primitives=prims)); d = dict(name=nm, mesh=len(meshes) - 1, translation=(GL @ pv).round(5).tolist(), scale=[sc] * 3)
            if n == 'body' or n[:3] in ('pas', 'bed', 'box', 'cas'): d['extras'] = dict(axis=[0, 0, 1])
            nodes.append(d)
            for w, turned in (('wheel_rl', 0), ('wheel_fr', 1), ('wheel_rr', 1)):
                if n == 'wheel_fl' and w in piv: nodes.append(dict(name=w, mesh=len(meshes) - 1, translation=(GL @ np.array(piv[w], float)).round(5).tolist(), scale=[sc] * 3, **(dict(rotation=[0, 1, 0, 0]) if turned else {}))); tris[lod] = tris.get(lod, 0) + tc
            tris[lod] = tris.get(lod, 0) + tc
    for v, l in enumerate(pool): b = b''.join(l); b += b'\0' * (-len(b) % 4); views.append(dict(buffer=0, byteOffset=off, byteLength=len(b), target=34963 if v == 2 else 34962, **({} if v == 2 else {'byteStride': (8, 4)[v]}))); bufs.append(b); off += len(b)
    J = dict(asset=dict(version='2.0', generator='amategeko vehicles'), extensionsUsed=['KHR_mesh_quantization'], extensionsRequired=['KHR_mesh_quantization'], scene=0, scenes=[dict(nodes=list(range(len(nodes))))], nodes=nodes, meshes=meshes, materials=mats, accessors=acc, bufferViews=views, buffers=[dict(byteLength=off)])
    js = json.dumps(J, separators=(',', ':')).encode(); js += b' ' * ((-len(js)) % 4); bn = b''.join(bufs)
    open(path, 'wb').write(struct.pack('<III', 0x46546C67, 2, 28 + len(js) + len(bn)) + struct.pack('<II', len(js), 0x4E4F534A) + js + struct.pack('<II', len(bn), 0x004E4942) + bn); print(os.path.basename(path), round(os.path.getsize(path) / 1024), 'KB', tris); return tris

def isles(q):
    """Places of the side, top, front and rear view of the half body in one cell of the picture."""
    L, H = q.get('Lb', q['L']) + .04, q['H'] + .04; s = min(1016 / L, 386 / H); t = min(706 / L, 140 / (q['W'] / 2)); u = min(300 / H, 142 / (q['W'] / 2)); x0 = q.get('x0', -q['ro']) - .02
    return dict(side=(0, x0, 2, 0., s, 4, 292, 0), top=(0, x0, 1, 0., t, 4, 148, 0), front=(1, 0., 2, 0., u, 716, 146, 1), rear=(1, 0., 2, 0., u, 716, 2, 1))
def cell(kind): i = KINDS.index(kind); return (i % 2) * 1024, 2 * 0 + (2048 - 682 * (i // 2 + 1))      # lower left corner, from below
def dusty(P, q, r=.5):
    """Red earth on the lower parts, more behind the wheels."""
    z = P[:, 2]; d = .55 * sst(.75, .22, z); 
    for cx in (0, q['wb']): d = d + .30 * sst(.55, .05, np.abs(P[:, 0] - cx + .42)) * sst(.85, .35, z)
    return np.clip(d + .22 * sst(-q['ro'] + .35, -q['ro'], P[:, 0]) * sst(1.3, .6, z), 0, .85) * r

DARK = ('black', 'clad', 'under', 'rubber', 'cloth', 'plastic', 'tyre2', 'frame_', 'skin', 'shirt', 'load', 'deck', 'grey')
MATS['dark'] = dict(kind='lit', color=(.17, .17, .17), rough=.72)
def merge(g):
    """All dull dark things in one piece: their colour goes into the corners."""
    r = {}
    for (n, m), (P, N, U, c, du) in g.items():
        c = np.repeat(np.asarray(c, float)[:, None], 3, 1)
        if m in DARK: c = c * np.array(MATS[m]['color']) / .17; m = 'dark'
        e = (P, N, U, c, du); k = (n, m); r[k] = e if k not in r else tuple(np.concatenate([a, b]) for a, b in zip(r[k], e))
    return r

def make(kind, bake=True):
    q = globals()[kind](); t0 = time.time(); f = body_field(q); x0 = min(p[0] for p in q['side'] + q['sideg']) - .08; x1 = max(p[0] for p in q['side'] + q['sideg']) + .08
    if q['wb'] - x0 < 1: q['x0'] = x0; q['Lb'] = x1 - x0
    sh = Body(f, (x0, 0, .12), (x1, q['W'] / 2 + .10, q['H'] + .10)); print('body', len(sh.T), round(time.time() - t0, 1), 's'); forms = []; pm = PaintMap(CELL, isles(q)); cx, cy = cell(kind); keep = None
    for D in range(3):
        lines = []; half, oth, ex, piv = build(q, sh, D, lines); half = [pm.uv(g) for g in half]
        if D == 0:
            keep = (half, oth, ex)
            if bake:
                VL.OUT, was = WORK2, VL.OUT; th = VL.reset
                def one(): s = th(); s.render.threads = 1; return s
                VL.reset = one; pm.bake(half, [half[0].mirrored()] + oth + [g for g in flat(ex)], 'ao-%s.png' % kind, lines, samples=20); VL.OUT = was; VL.reset = th; reset()
        for g in half: g.uv = (g.uv * CELL + [cx, cy]) / 2048
        gr = gather(both(half) + oth + ex); sd = {}; out = {}
        for no, yes in (('box', 'bed'), ('bed', 'box')): sd.update({k: v for k, v in ao_colors({k: v for k, v in gr.items() if k[0] != no}, (), rays=(24, 12, 8)[D]).items() if yes == 'bed' or k[0] == yes})      # the two bodies never shade each other
        for (n, m), (P, N, U) in gr.items():
            c = sd[(n, m)]; du = dusty(P, q); mm = m
            if m == 'boxw': c = np.where(P[:, 2] > 2, 1., .80)                              # its corners lie under the metal edges and would all be dark
            if m == 'paint2': mm = 'paint'; U = np.tile([(cx + 1020) / 2048, (cy + 676) / 2048], (len(P), 1))
            elif MATS[m]['kind'] == 'lit' and P[:, 2].min() < .7: pass
            key = (n + str(D) if n in ('bed', 'box') else n if D == 0 else 'body', mm); e = (P, N, U, c, du); out[key] = e if key not in out else tuple(np.concatenate([a, b]) for a, b in zip(out[key], e))
        if os.environ.get('CARS_COUNT'): print(D, sorted(((len(v[0]) // 3, k[1], k[0][:7]) for k, v in out.items()), reverse=True))
        forms.append(merge(out))
    write(os.path.join(OUT, 'traffic-%s.glb' % kind), forms, piv); pickle.dump((forms, piv), open(WORK2 + '/%s.pkl' % kind, 'wb')); return forms, piv

def atlas():
    from PIL import Image, ImageDraw
    A = Image.new('RGB', (2048, 2048), (255, 255, 255))
    for k in KINDS:
        p = WORK2 + '/ao-%s.png' % k
        if not os.path.exists(p): continue
        im = Image.open(p).convert('RGB'); ImageDraw.Draw(im).rectangle([1012, 0, 1023, 12], fill=(255, 255, 255)); x, y = cell(k); A.paste(im, (x, 2048 - y - 682))
    p = os.path.join(OUT, 'traffic-ao.webp'); A.convert('L').convert('RGB').save(p, quality=80, method=6); print(os.path.getsize(p) // 1024, 'KB')

def look(kind, D=0, n=2, paint=(.60, .61, .62), views=None):
    """Pictures for checking."""
    forms, piv = pickle.load(open(WORK2 + '/%s.pkl' % kind, 'rb')); s = reset(); s.render.threads = 2; gr = {k: v[:3] for k, v in forms[D].items()}; sd = {k: v[3].mean(1) for k, v in forms[D].items()}; to_scene(gr, sd, paint); world(); q = globals()[kind](); m = q['L'] / 2 - q['ro']; r = q['L'] * 1.15; fs = []
    for i, (a, h) in enumerate(views or [((.80, .62), 1.25), ((-.80, .62), 1.35), ((.02, 1.), 1.0), ((1., .02), 1.1)]): p = WORK2 + '/%s-%d-%d.png' % (kind, D, i); shoot(p, (m + a[0] * r * 1.35, a[1] * r * 1.35, h), (m, 0, q['H'] * .46), 46, (760, 470), 14); fs.append(p)
    sheet(fs, WORK2 + '/%s-%d.png' % (kind, D))

if __name__ == '__main__':
    a = sys.argv[1:]; reset()
    if a[0] == 'atlas': atlas()
    elif a[0] == 'pack':                                         # write the files again from the kept geometry
        for k in KINDS: globals()[k](); write(os.path.join(OUT, 'traffic-%s.glb' % k), *pickle.load(open(WORK2 + '/%s.pkl' % k, 'rb')))
    elif a[0] == 'look': look(a[1], int(a[2]) if len(a) > 2 else 0)
    else: make(a[0], 'nobake' not in a)
