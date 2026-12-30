"""The simulated examiner: an invented person in a plain dark blue uniform (no badge, no words), yellow-green vest, beret, clipboard.
The arms and the head are parts of their own with a joint, so that the simulator can move them.
Modelled as smooth solids (signed distances) turned into a mesh; pictures baked. x forward, y left, z up. Also renders the small portrait."""
import bpy, bmesh, math, sys, numpy as np
from mathutils import Vector
from world_common import *
V3 = lambda *a: np.array(a, 'f8'); R0 = np.random.default_rng(12)
def smin(a, b, k): h = np.clip(.5 + .5 * (b - a) / k, 0, 1); return b + (a - b) * h - k * h * (1 - h)
def smax(a, b, k): return -smin(-a, -b, k)
def ell(P, c, r): q = (P - V3(*c)) / V3(*r); k = np.linalg.norm(q, axis=1); g = np.linalg.norm(q / V3(*r), axis=1); return k * (k - 1) / np.maximum(g, 1e-6)
def cap(P, a, b, r0, r1=None, sq=None):
    a, b = V3(*a), V3(*b); r1 = r0 if r1 is None else r1; pa, ba = P - a, b - a; t = np.clip(pa @ ba / (ba @ ba), 0, 1); d = pa - t[:, None] * ba
    if sq: d = d / V3(*sq)
    return np.linalg.norm(d, axis=1) - (r0 + (r1 - r0) * t)
def box(P, c, h, r=0., rot=None): q = P - V3(*c); q = q @ rot if rot is not None else q; q = np.abs(q) - (V3(*h) - r); return np.linalg.norm(np.maximum(q, 0), axis=1) + np.minimum(q.max(1), 0) - r
def waves(P, seed, f, n=6): r = np.random.default_rng(seed); return sum(np.sin(P @ (r.normal(0, 1, 3) * f) + r.random() * 6.3 + 1.3 * np.sin(P @ (r.normal(0, 1, 3) * f * .6))) for _ in range(n)) / n
def near(P, c, r): return np.exp(-((P - V3(*c)) ** 2).sum(1) / (r * r))
def nets(fn, lo, hi, h):
    """Surface nets of fn < 0 on a grid."""
    n = [int(math.ceil((b - a) / h)) + 1 for a, b in zip(lo, hi)]; ax = [lo[i] + np.arange(n[i]) * h for i in range(3)]; f = np.empty(n, 'f4')
    for i in range(0, n[0], 24): g = np.stack(np.meshgrid(ax[0][i:i + 24], ax[1], ax[2], indexing='ij'), -1); f[i:i + 24] = fn(g.reshape(-1, 3)).reshape(g.shape[:3])
    s = f < 0; C = [(i, j, k) for i in (0, 1) for j in (0, 1) for k in (0, 1)]; sl = lambda o: tuple(slice(q, n[a] - 1 + q) for a, q in enumerate(o)); cnt = sum(s[sl(o)].astype('i1') for o in C); act = (cnt > 0) & (cnt < 8); idx = np.full(act.shape, -1); idx[act] = np.arange(act.sum()); ijk = np.argwhere(act); acc = np.zeros((len(ijk), 3)); w = np.zeros(len(ijk))
    for a in range(3):
        for o in C:
            if o[a]: continue
            o2 = list(o); o2[a] = 1; A = f[tuple((ijk + o).T)]; B = f[tuple((ijk + o2).T)]; m = (A < 0) != (B < 0); t = A[m] / (A[m] - B[m]); p = np.repeat(V3(*o)[None], m.sum(), 0); p[:, a] = t; acc[m] += p; w[m] += 1
    V = (ijk + acc / w[:, None]) * h + V3(*lo); F = []
    for a in range(3):
        b, c = (a + 1) % 3, (a + 2) % 3; S0 = s.take(range(n[a] - 1), a); S1 = s.take(range(1, n[a]), a); e = np.argwhere(S0 != S1); e = e[(e[:, b] > 0) & (e[:, c] > 0) & (e[:, b] < n[b] - 1) & (e[:, c] < n[c] - 1)]
        q = []
        for db, dc in ((-1, -1), (0, -1), (0, 0), (-1, 0)): z = e.copy(); z[:, b] += db; z[:, c] += dc; q.append(idx[tuple(z.T)])
        q = np.stack(q, 1); fl = s[tuple(e.T)]; q[~fl] = q[~fl][:, ::-1]; F.append(q)
    return V, np.concatenate(F)

# ---------- the body
HIP, KNEE, ANK = (0, .092, .93), (.012, .102, .50), (-.02, .108, .085); SR, ER, WR = (-.012, -.19, 1.405), (-.045, -.262, 1.13), (.028, -.262, .885); SL, EL, WL = (-.012, .19, 1.405), (-.02, .262, 1.14), (.205, .165, 1.095)
m = lambda p, s: (p[0], p[1] * s, p[2])
def torso(P):
    d = ell(P, (0, 0, .97), (.112, .158, .12)); d = smin(d, ell(P, (.004, 0, 1.10), (.108, .148, .15)), .06); d = smin(d, ell(P, (.0, 0, 1.28), (.122, .178, .17)), .06)
    for s in (-1, 1): d = smin(d, cap(P, (-.012, .055 * s, 1.462), (-.012, .175 * s, 1.413), .050, .052), .05); d = smin(d, ell(P, (.055, .075 * s, 1.30), (.055, .075, .065)), .05)
    return d
def shirt(P):
    d = smax(torso(P) - .006, .955 - P[:, 2], .01); f = waves(P, 3, 26) * .0035 * near(P, (0, 0, 1.0), .16) + waves(P * V3(1, 1, 2.2), 4, 30) * .003
    d += f; d = smin(d, smax(cap(P, (-.022, 0, 1.44), (-.012, 0, 1.505), .064, .060, (1.05, 1, 1)), (P[:, 2] - 1.512 + P[:, 0] * .22), .006), .02)      # collar stand
    return smax(d, .872 - P[:, 2], .006)
def upper(S, E): return lambda P: cap(P, S, E, .060, .047) - waves(P, 7, 38) * .0045 - waves(P * V3(1, 1, .4), 8, 60) * .002
def fore(E, W):
    def f(P): d = cap(P, E, W, .0465, .034); e = V3(*W) - V3(*E); e /= np.linalg.norm(e); return smax(d - waves(P, 9, 38) * .004 * (near(P, E, .09) + .35), (P - V3(*W)) @ e - .004, .006)
    return f
def rot(ax, deg): a = V3(*ax) / np.linalg.norm(ax); t = math.radians(deg); K = np.array([[0, -a[2], a[1]], [a[2], 0, -a[0]], [-a[1], a[0], 0]]); return np.eye(3) + math.sin(t) * K + (1 - math.cos(t)) * K @ K
def legs(P):
    d = smax(ell(P, (0, 0, .95), (.120, .166, .125)), P[:, 2] - 1.0, .01)
    for s in (-1, 1): a = smin(cap(P, m(HIP, s), m(KNEE, s), .090, .064), cap(P, m(KNEE, s), m(ANK, s), .063, .055), .04); a -= waves(P * V3(1, 1, 1.4), 20 + s, 30) * .0035 * (.35 + near(P, m(KNEE, s), .12) + near(P, m(ANK, s), .10) + .6 * near(P, m(HIP, s), .12)); a = np.minimum(a, a + 0); a -= .006 * np.exp(-((P[:, 1] - KNEE[1] * s) / .008) ** 2) * (P[:, 0] > 0) * (P[:, 2] < .86); d = smin(d, a, .028)
    return smax(d, -(P[:, 2] - .07), .006)
def shoes(P):
    d = 1e3
    for s in (-1, 1): a = smin(ell(P, (.005, .112 * s, .055), (.075, .042, .055)), ell(P, (.115, .122 * s, .036), (.095, .047, .040)), .05); a = smin(a, cap(P, (-.02, .108 * s, .05), (-.02, .108 * s, .13), .046), .03); a = smax(a, -(P[:, 2] - .012), .008); so = smax(ell(P, (.055, .117 * s, .012), (.150, .053, .03)), np.abs(P[:, 2] - .010) - .010, .004); d = np.minimum(d, np.minimum(a, so))
    return d
def vest(P):
    t = torso(P) - .0135 - .002 * waves(P, 31, 22) - .004 * np.maximum(0, 1.12 - P[:, 2]) * 4; d = np.maximum(t, -(t + .007)); d = smax(d, .965 - P[:, 2], .004); d = smax(d, np.abs(P[:, 1]) - .215 + .085 * np.clip((P[:, 2] - 1.24) / .14, 0, 1), .005)
    neck = np.where(P[:, 0] > -.01, np.abs(P[:, 1]) - .012 - .50 * np.maximum(0, P[:, 2] - 1.285), np.linalg.norm(P[:, :2] - V3(-.01, 0), axis=1) - .075); d = smax(d, -neck, .004); return smax(d, -(np.abs(P[:, 1]) - .003 + (P[:, 0] < 0) * 9), .002)
def belt(P): t = legs(P); return np.maximum(np.maximum(t - .007, -(t + .004)), np.abs(P[:, 2] - .966) - .019)
def hand(P, W, D, Nn, curl, thumb):
    """W wrist, D along the fingers, Nn out of the back of the hand."""
    D, Nn = V3(*D) / np.linalg.norm(D), V3(*Nn); Nn = Nn - D * (Nn @ D); Nn /= np.linalg.norm(Nn); S = np.cross(D, Nn) * thumb; W = V3(*W); B = np.stack([D, S, Nn], 1); Q = (P - W) @ B; d = cap(Q, (-.02, 0, 0), (.02, 0, 0), .026, .027, (1, 1, .78)); d = smin(d, ell(Q, (.058, 0, 0), (.048, .040, .0165)), .02)
    for i in range(4):
        y = .029 - i * .0195; L = (.036, .041, .038, .030)[i]; a = V3(.095 - abs(i - 1.2) * .004, y, 0); c = curl; b = a + L * V3(math.cos(c), 0, -math.sin(c)); e = b + L * .72 * V3(math.cos(c * 2.1), 0, -math.sin(c * 2.1)); r = .0092 - .0006 * i; d = smin(d, cap(Q, a, b, r, r * .95), .007); d = smin(d, cap(Q, b, e, r * .95, r * .8), .003)
    d = smin(d, cap(Q, (.022, .030, -.004), (.058, .054, -.014), .0135, .0115), .012); return smin(d, cap(Q, (.058, .054, -.014), (.084, .055, -.024), .0112, .009), .004)
HD = [(WR, (.10, .02, -1), (0, -1, 0), .20, 1), (WL, (.86, -.42, .08), (.05, .1, -1), .16, 1)]
def handR(P): return hand(P, *HD[0])
def handL(P): return hand(P, *HD[1])
DOWN = .040                                     # the head is modelled a little higher than it sits
def head(P):
    P = P + V3(0, 0, DOWN); A = np.abs(P[:, 1]); Q = np.c_[P[:, 0], A, P[:, 2]]
    d = ell(P, (-.012, 0, 1.722), (.098, .0775, .090)); d = smin(d, ell(P, (.030, 0, 1.655), (.058, .057, .078)), .035); d = smin(d, ell(P, (.060, 0, 1.600), (.026, .026, .020)), .030); d = smin(d, ell(Q, (.046, .038, 1.668), (.032, .026, .024)), .022); d = smin(d, ell(Q, (.0, .056, 1.632), (.04, .012, .035)), .03)
    d = smin(d, cap(P, (-.028, 0, 1.45), (-.012, 0, 1.63), .054, .049), .03); d = smin(d, cap(Q, (.079, .012, 1.7045), (.066, .046, 1.7035), .0095, .008), .018)
    d = smax(d, -ell(Q, (.092, .0325, 1.6845), (.017, .0195, .0125)), .012)
    n = smin(cap(P, (.080, 0, 1.694), (.103, 0, 1.660), .0085, .0110), ell(P, (.1055, 0, 1.6565), (.0125, .0135, .0105)), .008); n = smin(n, ell(Q, (.0945, .0145, 1.6545), (.0125, .0088, .0085)), .008); d = smin(d, n, .010); d = smax(d, -ell(Q, (.1015, .0080, 1.6475), (.006, .0040, .005)), .003)
    d = smin(d, ell(P, (.076, 0, 1.6285), (.020, .030, .020)), .016)                                                                          # muzzle
    up = np.minimum(cap(Q, (.0945, 0, 1.6320), (.0900, .010, 1.6328), .0062, .0064), cap(Q, (.0900, .010, 1.6328), (.0785, .0265, 1.6302), .0064, .0022)); lw = np.minimum(cap(Q, (.0930, 0, 1.6215), (.0895, .010, 1.6217), .0070, .0068), cap(Q, (.0895, .010, 1.6217), (.0785, .0255, 1.6290), .0068, .0022)); d = smin(d, up, .003); d = smin(d, lw, .004); d = smax(d, -np.minimum(cap(Q, (.1005, 0, 1.6272), (.096, .012, 1.6278), .0014), cap(Q, (.096, .012, 1.6278), (.082, .028, 1.6300), .0012)), .002)
    e = ell(Q, (-.004, .0800, 1.6780), (.0185, .0085, .0310)); e = smax(e, -ell(Q, (.000, .0890, 1.6810), (.0110, .0060, .0200)), .004); e = smin(e, ell(Q, (.004, .0790, 1.650), (.009, .0065, .010)), .006); d = smin(d, e, .006)
    # eyelids: a thin shell round the eyeball, open in front
    c = V3(.0705, .0325, 1.6842); r = np.linalg.norm(Q - c, axis=1); z = Q[:, 2] - c[2]; y = (Q[:, 1] - c[1]) / .0150; op = .0042 * np.sqrt(np.clip(1 - y * y, 0, 1)); lid = np.maximum(np.abs(r - .0136) - .0013, -np.where(z > -.0004, z - op, -z - op * .72 - .0004)); lid = np.maximum(lid, np.abs(y) * .015 - .0150); return smin(d, lid, .0035)
def eyes(P): P = P + V3(0, 0, DOWN); return np.linalg.norm(np.c_[P[:, 0], np.abs(P[:, 1]), P[:, 2]] - V3(.0705, .0325, 1.6842), axis=1) - .0126
def beret(P):
    B = rot((1, 0, 0), 9) @ rot((0, 1, 0), -5); Q = (P + V3(0, 0, DOWN) - V3(-.012, 0, 1.752)) @ B; d = ell(Q, (-.006, -.012, .022), (.116, .106, .040)); d = smin(d, ell(Q, (.0, -.055, .016), (.085, .060, .026)), .03); d -= waves(P, 41, 34) * .002; d = smax(d, -(Q[:, 2] + .004), .006)
    b = np.maximum(np.abs(np.linalg.norm(Q[:, :2] / V3(1.0, .82), axis=1) - .1005) - .0035, np.abs(Q[:, 2] + .002) - .013); return smin(d, b, .006)
CB = rot((0, 1, 0), -52); CC = (.318, .055, 1.178)
def clip(P): return np.minimum(box(P, CC, (.150, .110, .0025), .002, CB), np.minimum(box(P, tuple(V3(*CC) + CB @ V3(.128, 0, .006)), (.013, .045, .006), .003, CB), 9))
def paper(P): return box(P, tuple(V3(*CC) + CB @ V3(-.012, 0, .0042)), (.128, .099, .0012), .0005, CB)

PARTS = dict(legs=(legs, (-.2, -.24, .04), (.2, .24, 1.03), .006, 2300), shirt=(shirt, (-.2, -.30, .84), (.2, .30, 1.54), .005, 1900), upperR=(upper(SR, ER), (-.13, -.34, 1.05), (.08, -.10, 1.50), .005, 620), upperL=(upper(SL, EL), (-.12, .10, 1.06), (.08, .34, 1.50), .005, 620), foreR=(fore(ER, WR), (-.12, -.33, .85), (.09, -.19, 1.20), .005, 520), foreL=(fore(EL, WL), (-.09, .11, 1.03), (.26, .33, 1.21), .005, 520), vest=(vest, (-.18, -.22, .94), (.2, .22, 1.52), .004, 1700), belt=(belt, (-.16, -.2, .93), (.16, .2, 1.0), .004, 420), shoes=(shoes, (-.12, -.2, -.01), (.24, .2, .2), .005, 700), handR=(handR, (-.06, -.36, .66), (.16, -.16, .95), .003, 850), handL=(handL, (.13, .0, 1.02), (.42, .26, 1.19), .003, 850), head=(head, (-.13, -.105, 1.39), (.14, .105, 1.79), .0019, 3600), eyes=(eyes, (.05, -.05, 1.625), (.09, .05, 1.663), .0014, 260), beret=(beret, (-.16, -.16, 1.66), (.14, .14, 1.80), .003, 800), clip=(clip, (.17, -.07, 1.0), (.46, .18, 1.36), .004, 160), paper=(paper, (.17, -.07, 1.0), (.46, .18, 1.36), .003, 60))
NAVY, SKIN = V3(.0125, .019, .044), V3(.155, .068, .036)
def colour(k, V):
    if k in ('head', 'eyes'): V = V + V3(0, 0, DOWN)
    n = len(V); one = np.ones((n, 1)); g = waves(V, 50, 90)[:, None]
    if k in ('shirt', 'legs') or k[:5] in ('upper', 'foreR', 'foreL'): c = NAVY * (1 + .10 * g + .12 * waves(V, 51, 12)[:, None]); return c
    if k == 'vest':
        c = one * V3(.56, .80, .035); z, y = V[:, 2], np.abs(V[:, 1]); s = (np.abs(z - 1.055) < .026) | (np.abs(z - 1.185) < .026) | ((np.abs(y - .108) < .026) & (z > 1.18)); e = (np.abs(z - 1.055) < .034) | (np.abs(z - 1.185) < .034) | ((np.abs(y - .108) < .034) & (z > 1.18)); c[e] = V3(.70, .85, .05); c[s] = V3(.62, .64, .66); return c * (1 + .05 * g)
    if k == 'head':
        A = np.abs(V[:, 1]); x, z = V[:, 0], V[:, 2]; c = SKIN * (1 + .07 * waves(V, 52, 60)[:, None] + .06 * waves(V, 53, 300)[:, None]); Q = np.c_[x, A, z]
        def mixc(w, q): nonlocal c; w = np.clip(w, 0, 1)[:, None]; c = c * (1 - w) + V3(*q) * w
        lips = np.exp(-((np.minimum(cap(Q, (.0945, 0, 1.6320), (.0785, .0265, 1.6304), .004), cap(Q, (.0930, 0, 1.6215), (.0785, .0255, 1.6290), .0045))).clip(0) / .0022) ** 2); mixc(lips * .75, (.155, .052, .040)); mixc(np.exp(-(cap(Q, (.0955, 0, 1.6272), (.081, .028, 1.6300), .0004).clip(0) / .0016) ** 2) * .8, (.03, .010, .008))
        mixc(sm(.0055, .001, cap(Q, (.0865, .0165, 1.7085), (.074, .048, 1.7085), .0026)) * .85, (.012, .008, .006))                     # eyebrows
        hair = sm(.0, .010, z - np.where(x > .02, 1.7520, 1.7520 - (.02 - x) * 1.35)) * (z > 1.60) * (A > .03) ; hair = np.maximum(hair, sm(.006, .0, np.abs(x + .0 - .012) + np.maximum(0, 1.690 - z)) * (A > .06)); near_ear = ell(Q, (-.004, .080, 1.678), (.024, .016, .038)) < 0; hair[near_ear] = 0; mixc(hair * .92, (.010, .008, .007)); mixc(near(Q, (.080, .0325, 1.6845), .017) * .35, (.05, .02, .012)); mixc(near(Q, (.050, .045, 1.660), .02) * .18, (.26, .10, .06)); return c
    if k == 'eyes': Q = np.c_[V[:, 0], np.abs(V[:, 1]), V[:, 2]] - V3(.0705, .0325, 1.6842); r = np.linalg.norm(Q[:, 1:] - V3(0, 0), axis=1); c = one * V3(.36, .31, .28); c[(r < .0063) & (Q[:, 0] > 0)] = V3(.030, .013, .007); c[(r < .0030) & (Q[:, 0] > 0)] = V3(.002, .002, .002); return c
    if k[:4] == 'hand': return SKIN * (1 + .08 * waves(V, 54, 70)[:, None])
    if k == 'clip': return one * V3(.16, .085, .04)
    return one * dict(belt=V3(.012, .011, .010), shoes=V3(.013, .012, .012), beret=V3(.012, .017, .038), paper=V3(.72, .72, .69))[k]
ROUGH = dict(head=.5, handR=.55, handL=.55, eyes=.08, shoes=.28, belt=.4, vest=.7, clip=.6)

bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; OBS = {}
for k, (fn, lo, hi, h, tri) in PARTS.items():
    if k in ('clip', 'paper'):                                             # flat things: plain boxes
        cc, hh = (V3(*CC), (.150, .110, .0025)) if k == 'clip' else (V3(*CC) + CB @ V3(-.012, 0, .0042), (.128, .099, .0012)); V = np.array([[i, j, l] for i in (-1, 1) for j in (-1, 1) for l in (-1, 1)]) * V3(*hh) @ CB.T + cc; F = np.array([[0, 1, 3, 2], [4, 6, 7, 5], [0, 4, 5, 1], [2, 3, 7, 6], [0, 2, 6, 4], [1, 5, 7, 3]])
    else: V, F = nets(fn, lo, hi, h)
    if k in ('head', 'vest'):                                              # takes the last steps of the grid away
        for _ in range(3 if k == 'head' else 5): e = np.concatenate([F[:, [i, (i + 1) % 4]] for i in range(4)] + [F[:, [(i + 1) % 4, i]] for i in range(4)]); q = np.zeros_like(V); np.add.at(q, e[:, 0], V[e[:, 1]]); nn = np.bincount(e[:, 0], minlength=len(V))[:, None]; V = V * .45 + q / nn * .55
    me = bpy.data.meshes.new(k); me.from_pydata(V.tolist(), [], F.tolist()); me.update(); a = me.color_attributes.new('c', 'FLOAT_COLOR', 'POINT'); a.data.foreach_set('color', np.c_[colour(k, V), np.ones(len(V))].astype('f4').ravel()); me.polygons.foreach_set('use_smooth', [len(F) > 6] * len(F)); o = bpy.data.objects.new(k, me); sc.collection.objects.link(o); OBS[k] = (o, tri, len(F)); print(k, len(V), len(F))
def mat(k, bake=False):
    q = bpy.data.materials.new(k); q.use_nodes = True; t = q.node_tree; t.nodes.clear(); N, L = t.nodes.new, t.links.new; b = N('ShaderNodeBsdfPrincipled'); o = N('ShaderNodeOutputMaterial'); L(b.outputs[0], o.inputs[0]); a = N('ShaderNodeVertexColor'); a.layer_name = 'c'; L(a.outputs[0], b.inputs['Base Color']); b.inputs['Roughness'].default_value = ROUGH.get(k, .85); b.inputs['Specular IOR Level'].default_value = .4 if k in ('head', 'handR', 'handL', 'eyes', 'shoes') else .2
    if k in ('head', 'handR', 'handL'): b.inputs['Subsurface Weight'].default_value = .12; b.inputs['Subsurface Radius'].default_value = (.012, .004, .002); b.inputs['Subsurface Scale'].default_value = 1.
    n = N('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = 420 if k in ('head', 'handR', 'handL') else 900; bp = N('ShaderNodeBump'); bp.inputs['Strength'].default_value = .10 if k in ('head', 'handR', 'handL') else .22; bp.inputs['Distance'].default_value = .0006; c = N('ShaderNodeTexCoord'); L(c.outputs['Object'], n.inputs['Vector']); L(n.outputs[0], bp.inputs['Height']); L(bp.outputs[0], b.inputs['Normal']); return q
for k, (o, _, _) in OBS.items(): o.data.materials.append(mat(k))
Lg = bpy.data.lights.new('s', 'SUN'); Lg.energy = 3.6; Lg.angle = .05; Lg.color = (1, .94, .86); lo = bpy.data.objects.new('s', Lg); lo.rotation_mode = 'QUATERNION'; lo.rotation_quaternion = Vector((.62, .55, .75)).to_track_quat('Z', 'Y'); sc.collection.objects.link(lo)
w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; bg = next(q for q in w.node_tree.nodes if q.type == 'BACKGROUND'); bg.inputs[0].default_value = (.62, .76, .95, 1); bg.inputs[1].default_value = .85
sc.render.engine = 'CYCLES'; sc.render.threads_mode = 'FIXED'; sc.render.threads = 2; sc.cycles.samples = 64; sc.cycles.use_denoising = True; sc.cycles.max_bounces = 4; sc.view_settings.view_transform = 'AgX'; sc.view_settings.look = 'AgX - Medium High Contrast'; sc.view_settings.exposure = .75
c = bpy.data.cameras.new('c'); co = bpy.data.objects.new('c', c); sc.collection.objects.link(co); sc.camera = co
def shot(name, e, t, lens, rw, rh, alpha=False): co.location = e; co.rotation_euler = (Vector(t) - Vector(e)).to_track_quat('-Z', 'Y').to_euler(); c.lens = lens; sc.render.film_transparent = alpha; sc.render.resolution_x, sc.render.resolution_y = rw, rh; sc.render.filepath = f'{TMP}/{name}.png'; bpy.ops.render.render(write_still=True); return Image.open(f'{TMP}/{name}.png')
if 'look' in sys.argv: shot('ex_face', (1.05, .22, 1.70), (0, 0, 1.655), 95, 560, 560); shot('ex_body', (3.6, 1.0, 1.35), (0, 0, .92), 58, 420, 760); shot('ex_side', (1.2, 3.4, 1.35), (0, 0, .92), 58, 420, 760); sys.exit()
im = shot('portrait', (1.45, .26, 1.655), (0, 0, 1.600), 108, 480, 480, True).convert('RGBA'); y, x = np.mgrid[0:480, 0:480] / 479.; b = V3(.80, .89, .97) * (1 - y[..., None]) + V3(.52, .68, .84) * y[..., None]; bgd = Image.fromarray((b * 255).astype('uint8')).convert('RGBA'); bgd.alpha_composite(im); save('examiner-portrait.webp', bgd.convert('RGB').resize((160, 160), Image.LANCZOS), 88)

# ---------- light copy for the simulator: fewer triangles, colour and shade from the fine model baked into one picture
LIMB = dict(upperR='man_upperR', upperL='man_upperL', foreR='man_foreR', handR='man_foreR', foreL='man_foreL', handL='man_foreL', clip='man_foreL', paper='man_foreL', head='man_head', eyes='man_head', beret='man_head'); JOINT = dict(man_body=(0, 0, 0), man_head=(-.02, 0, 1.47), man_upperR=SR, man_upperL=SL, man_foreR=ER, man_foreL=EL)
lows = []
for k, (o, tri, nf) in OBS.items():
    d = o.copy(); d.data = o.data.copy(); d.name = 'low_' + k; sc.collection.objects.link(d); md = d.modifiers.new('d', 'DECIMATE'); md.ratio = min(1, tri / (nf * 2)); bpy.context.view_layer.objects.active = d; bpy.ops.object.select_all(action='DESELECT'); d.select_set(True); bpy.ops.object.modifier_apply(modifier='d'); lows.append(d); d.vertex_groups.new(name=LIMB.get(k, 'man_body')).add(list(range(len(d.data.vertices))), 1, 'ADD')
bpy.ops.object.select_all(action='DESELECT'); [d.select_set(True) for d in lows]; bpy.context.view_layer.objects.active = lows[0]; bpy.ops.object.join(); low = bpy.context.object; low.name = 'examiner'
bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=math.radians(62), island_margin=.003); bpy.ops.object.mode_set(mode='OBJECT')
# the face gets more of the picture
S = 1024; im = bpy.data.images.new('b', S, S, float_buffer=True); BM = bpy.data.materials.new('bk'); BM.use_nodes = True; nd = BM.node_tree.nodes.new('ShaderNodeTexImage'); nd.image = im; BM.node_tree.nodes.active = nd; low.data.materials.clear(); low.data.materials.append(BM); low.data.polygons.foreach_set('material_index', [0] * len(low.data.polygons))
for o, _, _ in OBS.values(): o.select_set(True)
low.select_set(True); bpy.context.view_layer.objects.active = low; sc.render.bake.use_selected_to_active = True; sc.render.bake.cage_extrusion = .006; sc.render.bake.max_ray_distance = .02
def bk(t, **q): bpy.ops.object.bake(type=t, margin=5, use_clear=True, **q); a = np.empty(S * S * 4, 'f4'); im.pixels.foreach_get(a); return a.reshape(S, S, 4)[::-1, :, :3].copy()
sc.cycles.samples = 4; col = bk('DIFFUSE', pass_filter={'COLOR'}); sc.cycles.samples = 32
lo.hide_render = True; bg.inputs[0].default_value = (1, 1, 1, 1); bg.inputs[1].default_value = 1
for o, _, _ in OBS.values(): o.data.materials[0].node_tree.nodes['Principled BSDF'].inputs['Specular IOR Level'].default_value = 0
bpy.ops.mesh.primitive_plane_add(size=6); fl = bpy.context.object; fl.data.materials.append(mat('floor')); [z.select_set(False) for z in bpy.context.selected_objects]; [o.select_set(True) for o, _, _ in OBS.values()]; low.select_set(True); bpy.context.view_layer.objects.active = low
ao = bk('DIFFUSE', pass_filter={'DIRECT', 'INDIRECT'}).mean(2, keepdims=True); ao = np.dstack([blur(ao[..., 0], .8)])[..., None] if ao.ndim == 2 else blur(ao[..., 0], .8)[..., None]
a = np.clip(col * np.clip(ao * 1.12, .12, 1.05), 0, 1); a8 = Image.fromarray((a ** (1 / 2.2) * 255).astype('uint8')); save('examiner.webp', a8, 80)
M = bpy.data.materials.new('examiner'); M['kind'] = 'lit'; M['map'] = 'examiner.webp'; M['rough'] = .7; low.data.materials.clear(); low.data.materials.append(M); [low.data.color_attributes.remove(q) for q in list(low.data.color_attributes)]
# one object for each part, with its origin in the joint and its parent above it
gn = [g.name for g in low.vertex_groups]; pg = [gn[low.data.vertices[p.vertices[0]].groups[0].group] for p in low.data.polygons]; made = {}
for nm, J in JOINT.items():
    q = low.copy(); q.data = low.data.copy(); q.name = nm; sc.collection.objects.link(q); bm = bmesh.new(); bm.from_mesh(q.data); bm.faces.ensure_lookup_table(); bmesh.ops.delete(bm, geom=[f for f in bm.faces if pg[f.index] != nm], context='FACES'); bmesh.ops.translate(bm, verts=bm.verts, vec=[-v for v in J]); bm.to_mesh(q.data); bm.free(); q.vertex_groups.clear(); up = {'man_foreR': 'man_upperR', 'man_foreL': 'man_upperL', 'man_body': None}.get(nm, 'man_body'); q.location = V3(*J) - (V3(*JOINT[up]) if up else 0)
    if up: q.parent = made[up]
    made[nm] = q
bpy.ops.object.select_all(action='DESELECT'); [q.select_set(True) for q in made.values()]; low.hide_render = True; bpy.ops.export_scene.gltf(filepath=OUT + '/examiner.glb', export_format='GLB', use_selection=True, export_extras=True, export_yup=True, export_animations=False, export_image_format='NONE'); print('examiner.glb', os.path.getsize(OUT + '/examiner.glb') // 1024, 'KB', len(low.data.polygons))
