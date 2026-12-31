"""Simulated traffic officers for the driving academy (amategeko/officers.js): invented people, no real person.
The clothes follow photographs of traffic police at work: dark blue uniform, dark vest with three lime bands, field cap or white helmet, boots,
radio, small camera, flag patch. Left out on purpose: crest, rank, service number, name. The app says that they are simulated.
Smooth solids (signed distances, from world_examiner.py). The picture is painted point by point from the place on the body, so bands and letters are sharp.
Every joint is an object of its own: head, upper arms, forearms, hands (three shapes: at ease, flat, pointing), thighs, shins with boots. "far_..." are the light copies.
x forward, y left, z up.   python world_officers.py a|b|c [look]     a man with cap, b woman with cap, c man with helmet and gloves"""
import os, sys, time
T0 = time.time()
def tick(w): print('\n@', w, round(time.time() - T0, 1), flush=True)
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE); SRC = open(os.path.join(HERE, 'world_examiner.py')).read()
exec(SRC.split('\nPARTS = dict(')[0])
from PIL import Image, ImageDraw, ImageFont
import people_lib as PL                                                  # faces and hands, shared with the people on foot
WHO = next((q for q in sys.argv[1:] if q in 'abc'), 'a'); HELM = WHO == 'c'; WOMAN = WHO == 'b'; GLOVE = HELM
SKIN = dict(a=V3(.150, .066, .035), b=V3(.190, .086, .046), c=V3(.095, .040, .021))[WHO]; NAVY = V3(.0135, .0175, .036); DARKV = V3(.0085, .0098, .0150); LIME = V3(.60, .93, .05)
SIZE = dict(a=(1, 1, 1), b=(.93, .90, .945), c=(1.02, 1.03, 1.02))[WHO]
s_ = lambda p, s: V3(p[0], p[1] * s, p[2])
SH, EB, WS = (-.012, .19, 1.405), (-.022, .238, 1.135), (.030, .250, .890)
# ---------- shapes
def warp(P):                                                            # another face from the same head
    Q = P.copy(); z = P[:, 2] + DOWN; j = np.clip((1.69 - z) / .09, 0, 1)
    if WOMAN: Q[:, 1] *= 1.05 + .07 * j; Q[:, 0] *= 1 + .02 * j
    if HELM: Q[:, 1] *= .975 - .03 * j
    return Q
FACE = dict(PL.FACES[dict(a='man', b='woman', c='broad')[WHO]], **dict(a=dict(jaw=.97, nose=.95), b=dict(eye=1.22, brow=.25, lips=1.06), c=dict(jaw=1.0, chin=1.0))[WHO])
def headw(P): return PL.face(P, FACE)
def hair(P): Q = P + V3(0, 0, DOWN); d = ell(Q, (-.018, 0, 1.735), (.102, .084, .092)); return smax(d, -(P[:, 2] - 1.625 - np.maximum(0, P[:, 0]) * 1.05), .01) - waves(P, 60, 90) * .0012
def bun(P): return smin(hair(P), ell(P, (-.128, 0, 1.640), (.036, .042, .038)), .018) - waves(P, 62, 110) * .001
def cap_(P):
    Q = P + V3(0, 0, DOWN); d = smin(ell(Q, (-.012, 0, 1.748), (.109, .0915, .078)), ell(Q, (.036, 0, 1.768), (.062, .070, .062)), .03); d = smax(d, 1.7385 - Q[:, 2] - .10 * np.minimum(0, Q[:, 0]) * -1, .006)
    y = Q[:, 1]; r = np.hypot((Q[:, 0] - .078) / 1.28, y) - .074; bz = 1.750 - 4.6 * y * y - .26 * np.maximum(0, Q[:, 0] - .10); b = smax(np.maximum(r, np.abs(Q[:, 2] - bz) - .0028), .055 - Q[:, 0], .004); return smin(d, b, .006)
def helmet(P):
    Q = P + V3(0, 0, DOWN); d = ell(Q, (-.018, 0, 1.742), (.142, .122, .128)); d = np.maximum(d, -(d + .016)); d = smax(d, -smax(.012 - Q[:, 0], np.maximum(Q[:, 2] - 1.768, 0) * 1.6 - .004, .01), .008); d = smax(d, 1.652 - Q[:, 2] - .25 * np.maximum(0, -Q[:, 0]) * -1 - .02, .006)
    p = smax(ell(Q, (.02, 0, 1.775), (.150, .118, .060)), 1.772 - Q[:, 2], .003); p = np.maximum(p, Q[:, 2] - 1.790 - .15 * np.maximum(0, Q[:, 0])); p = np.maximum(p, .07 - Q[:, 0]); return smin(d, p, .006)
def strap(P): Q = P + V3(0, 0, DOWN); r = np.hypot((Q[:, 2] - 1.690) / 1.22, Q[:, 1]) - .088; return np.maximum(np.maximum(np.abs(r) - .003, np.abs(Q[:, 0] - .020 - .02 * np.clip((1.66 - Q[:, 2]) / .08, 0, 1)) - .010), Q[:, 2] - 1.70)
def vest_(P):
    t = torso(P) - .021 - .0022 * waves(P, 31, 20) - .010 * np.clip((1.12 - P[:, 2]) / .16, 0, 1); d = np.maximum(t, -(t + .012)); d = smax(d, .925 - P[:, 2], .006); d = smax(d, np.abs(P[:, 1]) - .222 + .072 * np.clip((P[:, 2] - 1.25) / .14, 0, 1), .007)
    nk = np.hypot(P[:, 0] - .004, P[:, 1]) - .078 - .20 * np.maximum(0, P[:, 0]) * np.maximum(0, P[:, 2] - 1.38) * 4; d = smax(d, np.where(P[:, 2] > 1.36, -nk, -9), .006); d = smax(d, -(np.abs(P[:, 1]) - .0022 + (P[:, 0] < 0) * 9), .002)
    front = P[:, 0] > .02                                                # pouches sit on the cloth
    for y, z, hy, hz, th in ((-.092, 1.122, .050, .040, .014), (.092, 1.122, .050, .040, .014), (-.088, 1.315, .036, .030, .010)):
        d = smin(d, smax(t - th, smax(np.abs(P[:, 1] - y) - hy, np.abs(P[:, 2] - z) - hz, .012), .008) + np.where(front, 0, 9), .004); d = smin(d, smax(t - th - .003, smax(np.abs(P[:, 1] - y) - hy - .001, np.abs(P[:, 2] - z - hz + .012) - .013, .006), .004) + np.where(front, 0, 9), .002)
    return d
def surf(y, z):                                                         # how far forward the vest comes at a place
    X = np.linspace(.0, .32, 1600); f = vest_(np.c_[X, np.full(1600, y), np.full(1600, z)]); return X[np.where(f < 0)[0].max()]
def radio(P): x = surf(.10, 1.315) + .012; d = box(P, (x, .100, 1.318), (.016, .026, .048), .005); d = np.minimum(d, cap(P, (x, .116, 1.36), (x - .004, .120, 1.455), .0055, .0040)); return np.minimum(d, cap(P, (x, .088, 1.362), (x, .088, 1.374), .007, .007))
def cam(P): x = surf(.008, 1.300) + .008; return np.minimum(box(P, (x, -.0, 1.302), (.011, .022, .030), .004), cap(P, (x + .006, 0, 1.316), (x + .0135, 0, 1.316), .0085, .0085))
def pelvis(P): return smax(ell(P, (0, 0, .95), (.122, .166, .125)), P[:, 2] - 1.0, .01)
def thigh(s):
    def f(P): d = smin(cap(P, s_(HIP, s), s_(KNEE, s), .095, .069), ell(P, (0, .055 * s, .945), (.114, .100, .095)), .03); d -= waves(P * V3(1, 1, 1.4), 20 + s, 30) * .0075 * (.4 + near(P, s_(HIP, s), .12) + near(P, s_(KNEE, s), .1)); return smin(d, box(P, (.0, .168 * s, .700), (.062, .016, .078), .012) , .012)
    return f
def shin(s): return lambda P: smax(smin(cap(P, s_(KNEE, s), s_(ANK, s), .069, .061), ell(P, (-.012, .106 * s, .285), (.078, .076, .045)), .03) - waves(P * V3(1, 1, 1.6), 24 + s, 34) * .0080 * (.3 + near(P, (0, .105 * s, .30), .12)), .262 - P[:, 2], .012)
def boot(s):
    def f(P):
        Q = P * V3(1, s, 1); d = smin(ell(Q, (.005, .112, .055), (.078, .044, .058)), ell(Q, (.118, .121, .038), (.100, .050, .045)), .05); d = smin(d, cap(Q, (-.020, .108, .08), (-.014, .106, .275), .053, .062, (1.02, .95, 1)), .035); lace = np.exp(-((Q[:, 1] - .110) / .022) ** 2) * (Q[:, 0] > .02) * (Q[:, 2] > .07); d -= lace * .0022 * np.sin(Q[:, 2] * 260)
        d = smax(d, .012 - Q[:, 2], .006); sole = smax(smin(ell(Q, (.0, .112, .015), (.088, .048, .05)), ell(Q, (.118, .121, .015), (.106, .055, .05)), .05), np.abs(Q[:, 2] - .012) - .012, .003); return smin(d, sole, .003)
    return f
def fingers(P, W, D, Nn, C, thumb, fold=0): return PL.fingers(P, W, D, Nn, C, thumb, 1.0, .90 if WOMAN else 1.0, fold)
REST_, FLAT_, POINT_ = (.30, .38, .46, .54), (.03, .02, .03, .05), (.04, 1.42, 1.46, 1.48); HDIR = V3(.12, .0, -1)
def hnd(s, C, fold=0): return lambda P: fingers(P, s_(WS, s), HDIR, (0, s, 0), C, s, fold) - (.0022 if GLOVE else 0)
def slv(s): return lambda P: cap(P, s_(SH, s), s_(EB, s), .061, .049) - waves(P * V3(1, 1, 1.5), 7 + s, 34) * .0065 * (.4 + near(P, s_(EB, s), .11) + .6 * near(P, s_(SH, s), .09))
def cuff(s): return lambda P: smax(cap(P, s_(EB, s), s_(WS, s), .0475, .0365) - waves(P * V3(1, 1, 1.5), 9, 36) * .0075 * (near(P, s_(EB, s), .09) + .35) - .002 * (P[:, 2] < WS[2] + .035), (P - s_(WS, s)) @ ((s_(WS, s) - s_(EB, s)) / np.linalg.norm(s_(WS, s) - s_(EB, s))) - .006, .006)
def shirt_(P): return smin(smax(shirt(P), 1.0 - P[:, 2], .01), np.maximum(np.hypot((P[:, 0] + .004) / 1.08, P[:, 1]) - .071 - .10 * np.maximum(0, 1.48 - P[:, 2]), np.abs(P[:, 2] - 1.468 + P[:, 0] * .30) - .034) + np.where(np.hypot(P[:, 0] + .004, P[:, 1]) < .056, .05, 0), .008)
def pad(s): return lambda P: smax(np.abs(torso(P) - .0235) - .003, smax(np.abs(P[:, 1] * s - .118) - .034, np.maximum(np.abs(P[:, 0] + .012) - .024, 1.38 - P[:, 2]), .006), .004)
A = lambda s, z0, z1, e=0: ((-.12, min(.09 * s, .36 * s), z0), (.16, max(.09 * s, .36 * s), z1)); G = lambda s, z0, z1: ((-.15, min(-.02 * s, .26 * s), z0), (.26, max(-.02 * s, .26 * s), z1))
T = [('body', 'shirt', shirt_, (-.2, -.30, .98), (.2, .30, 1.54), .005, 900), ('body', 'vest', vest_, (-.21, -.25, .90), (.24, .25, 1.52), .0040, 2100), ('body', 'pelvis', pelvis, (-.16, -.2, .80), (.16, .2, 1.03), .006, 260), ('body', 'radio', radio, (.08, .05, 1.24), (.24, .15, 1.48), .0022, 260), ('body', 'cam', cam, (.08, -.05, 1.25), (.26, .05, 1.36), .0018, 260), ('body', 'padR', pad(-1), (-.09, -.25, 1.36), (.06, -.08, 1.52), .003, 120), ('body', 'padL', pad(1), (-.09, .08, 1.36), (.06, .25, 1.52), .003, 120),
     ('head', 'head', headw, (-.15, -.115, 1.39), (.14, .115, 1.80), .0021, 5600)]
T += [('head', 'helmet', helmet, (-.19, -.15, 1.58), (.20, .15, 1.86), .0030, 1500), ('head', 'strap', strap, (-.02, -.12, 1.50), (.08, .12, 1.68), .0026, 160)] if HELM else [('head', 'cap', cap_, (-.16, -.13, 1.66), (.19, .13, 1.83), .0024, 1100), ('head', 'hair', bun if WOMAN else hair, (-.19, -.12, 1.55), (.11, .12, 1.80), .0035, 420)]
for s, z in ((-1, 'R'), (1, 'L')):
    T += [('upper' + z, 'upper' + z, slv(s), *A(s, 1.05, 1.50), .005, 460), ('fore' + z, 'fore' + z, cuff(s), *A(s, .85, 1.20), .005, 400), ('thigh' + z, 'thigh' + z, thigh(s), *G(s, .42, 1.05), .006, 460), ('shin' + z, 'shin' + z, shin(s), *G(s, .22, .58), .005, 320), ('shin' + z, 'boot' + z, boot(s), *G(s, -.01, .36), .0036, 720)]
    T += [(n + z, 'skin' + n + z, hnd(s, C, f), (-.07, min(.12 * s, .36 * s), .64), (.17, max(.12 * s, .36 * s), .95), .0024, 640) for n, C, f in (('hand', REST_, 0), ('palm', FLAT_, 0), ('point', POINT_, 1))]
JOINT = dict(body=(0, 0, 0), head=(-.02, 0, 1.47)); UP = dict(head='body')
for s, z in ((-1, 'R'), (1, 'L')):
    JOINT.update({'upper' + z: s_(SH, s), 'fore' + z: s_(EB, s), 'hand' + z: s_(WS, s), 'palm' + z: s_(WS, s), 'point' + z: s_(WS, s), 'thigh' + z: s_(HIP, s), 'shin' + z: s_(KNEE, s)}); UP.update({'upper' + z: 'body', 'fore' + z: 'upper' + z, 'hand' + z: 'fore' + z, 'palm' + z: 'fore' + z, 'point' + z: 'fore' + z, 'thigh' + z: 'body', 'shin' + z: 'thigh' + z})
# ---------- colours, from the place on the body
exec(SRC[SRC.index('def colour(k, V):'):SRC.index('\nROUGH = dict(')])
def words(t, w, h): im = Image.new('L', (w, h), 0); f = ImageFont.truetype(bpy.utils.system_resource('DATAFILES') + '/fonts/Inter.woff2', h) if False else ImageFont.load_default(h * .92); d = ImageDraw.Draw(im); b = d.textbbox((0, 0), t, font=f); g = Image.new('L', (b[2] - b[0], b[3] - b[1]), 0); ImageDraw.Draw(g).text((-b[0], -b[1]), t, font=f, fill=255); return np.asarray(g.resize((w, h), Image.LANCZOS)) / 255.
def flag():
    a = np.zeros((84, 120, 3)); a[:] = (.0, .36, .73); a[42:63] = (.955, .64, .001); a[63:] = (.014, .117, .047); y, x = np.mgrid[0:84, 0:120]; r = np.hypot(x - 98, y - 20); th = np.arctan2(y - 20, x - 98); a[(r < 6) | ((r > 7.5) & (r < 13) & (np.abs(np.sin(th * 12)) < .75 * (13 - r) / 6))] = (.78, .51, .001); return a
def put(c, m, u, v, im, col=None):
    m = m & (u > 0) & (u < 1) & (v > 0) & (v < 1); i = (v[m] * im.shape[0]).astype(int), (u[m] * im.shape[1]).astype(int)
    if col is None: c[m] = im[i]
    else: w = im[i][:, None]; c[m] = c[m] * (1 - w) + col * w
WORD = words('POLICE', 720, 150); FLAG = flag()
def paint(k, V):
    n = len(V); one = np.ones((n, 1)); g = waves(V, 50, 90)[:, None]; x, y, z = V.T
    if k == 'head': return PL.facecolour(onto_(headw, V), FACE, SKIN, hairline=.92, beard=dict(a=.10, b=0, c=.35)[WHO])
    if k[:4] == 'skin': return one * (V3(.012, .012, .013) if GLOVE else SKIN) * (1 + .08 * waves(V, 54, 70)[:, None]) if GLOVE else nails(V, k, colour('hand', V))
    if k == 'vest':
        c = one * DARKV * (1 + .10 * g); b = (np.abs(z - 1.212) < .0215) | (np.abs(z - 1.046) < .0205) | (np.abs(z - .984) < .0205); c[b] = LIME; e = b & ((np.abs(np.abs(z - 1.212) - .0195) < .001) | (np.abs(np.abs(z - 1.046) - .0185) < .001)); c[e] *= .5
        put(c, x > .05, (y + .152) / .108, (1.334 - z) / .024, WORD, V3(.62, .64, .66)); put(c, x < -.05, (.125 - y) / .25, (1.345 - z) / .052, WORD, V3(.62, .64, .66)); zip_ = (x > .05) & (np.abs(y) < .006); c[zip_] = c[zip_] * .55; return c * (1 + .03 * g)
    if k[:3] == 'pad': c = one * NAVY; c[(np.abs(np.abs(y) - .118) < .028)] = LIME; return c
    if k == 'upperL': c = one * NAVY * (1 + .10 * g + .12 * waves(V, 51, 12)[:, None]); o = (y > .20); u, v = (.036 - x - .012) / .062, (1.318 - z) / .044; c[o & (u > -.06) & (u < 1.06) & (v > -.08) & (v < 1.08)] = V3(.01, .01, .01); put(c, o, u, v, FLAG); return c
    if k in ('shirt', 'pelvis') or k[:4] in ('uppe', 'fore', 'thig', 'shin'):
        c = one * NAVY * (1 + .10 * g + .14 * waves(V, 51, 12)[:, None] + .10 * waves(V, 56, 700)[:, None]); ay = np.abs(y)
        if k[:4] == 'fore': c = sewn(c, z - WS[2] - .052)
        if k[:4] == 'thig': c = sewn(sewn(c, x - .004 + 9 * (ay < .14)), np.maximum(np.abs(x) - .056, np.abs(z - .700) - .072) + 9 * (ay < .165)); c = sewn(c, z - .762 + 9 * (ay < .165), .0016)
        if k == 'pelvis': c = sewn(c, y + 9 * (x < 0))
        return c
    if k == 'helmet': c = one * V3(.80, .81, .82); Q = z + DOWN; c[(np.abs(Q - 1.800) < .010) & (x < .06)] = V3(.012, .045, .20); c[(x > .072) & (Q < 1.793 + .15 * np.maximum(0, x)) & (Q > 1.768)] = V3(.02, .02, .022); return c
    if k == 'cap': c = one * NAVY * .92 * (1 + .10 * g); t = np.arctan2(y, x + .012); c[(np.abs(np.sin(t * 3)) < .02) & (z + DOWN > 1.752)] *= .6; return c
    if k == 'cam': c = one * V3(.016, .016, .018); c[(np.hypot(y, z - 1.316) < .0065) & (x > x.max() - .003)] = V3(.10, .13, .17); return c
    if k == 'radio': c = one * V3(.014, .014, .015); c[(x > x.max() - .0012) & (np.abs(z - 1.302) < .018) & (np.sin(z * 1400) > .3)] = V3(.004, .004, .004); return c
    if k[:4] == 'boot': c = one * V3(.013, .012, .012); c[(z < .023)] = V3(.007, .007, .007); return c
    return one * dict(hair=V3(.010, .008, .007), strap=V3(.015, .015, .016))[k]
def onto_(fn, P):                                                         # the point of the fine solid behind a point of the light mesh
    for _ in range(2): d = fn(P); g = PL.grad(fn, P); P = P - np.clip(d, -.004, .004)[:, None] * g / np.maximum((g * g).sum(1), .25)[:, None]
    return P
def nails(V, k, c):                                                       # paler palm, darker knuckles, nails
    s = -1 if k[-1] == 'R' else 1; Q = (V - s_(WS, s)); D = HDIR / np.linalg.norm(HDIR); N = V3(0, s, 0); t = Q @ D; b = Q @ N; pal = sm(.004, -.006, b + .05 * np.maximum(0, t - .10)) * sm(-.02, .03, t); c = c * (1 - pal[:, None]) + c * V3(1.75, 1.6, 1.55) * pal[:, None]; kn = sum(np.exp(-((t - a) / .004) ** 2) for a in (.096, .136)) * (1 - pal); return c * (1 - .22 * kn[:, None])
def sewn(c, x, w=.0013, k=.45): return c * (1 - k * np.exp(-(x / w) ** 2))[:, None]
# ---------- fine solids
bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; OBS = []
def smooth(V, F, k, a):
    e = np.concatenate([F[:, [i, (i + 1) % 4]] for i in range(4)] + [F[:, [(i + 1) % 4, i]] for i in range(4)]); nn = np.bincount(e[:, 0], minlength=len(V))[:, None]
    for _ in range(k): q = np.zeros_like(V); np.add.at(q, e[:, 0], V[e[:, 1]]); V = V * (1 - a) + q / nn * a
    return V
for i, (j, k, fn, lo_, hi_, h, tri) in enumerate(T):
    V, F = nets(fn, lo_, hi_, h); V = smooth(V, F, 3 if k in ('head', 'vest', 'helmet', 'cap') or k[:4] == 'skin' else 1, .5)
    me = bpy.data.meshes.new(k); me.from_pydata(V.tolist(), [], F.tolist()); me.update(); me.polygons.foreach_set('use_smooth', [True] * len(F)); o = bpy.data.objects.new(k, me); sc.collection.objects.link(o); OBS.append((o, tri, len(F), j, k)); print(k, len(F), end=' ', flush=True)
tick('solids')
def flat(name, make):
    q = bpy.data.materials.new(name); q.use_nodes = True; t = q.node_tree; t.nodes.clear(); o = t.nodes.new('ShaderNodeOutputMaterial'); t.links.new(make(t).outputs[0], o.inputs[0]); return q
def m_pos(t): e = t.nodes.new('ShaderNodeEmission'); g_ = t.nodes.new('ShaderNodeNewGeometry'); a = t.nodes.new('ShaderNodeVectorMath'); a.inputs[1].default_value = (1, 1, 1); t.links.new(g_.outputs['Position'], a.inputs[0]); t.links.new(a.outputs[0], e.inputs[0]); return e
def m_id(i):
    def f(t): e = t.nodes.new('ShaderNodeEmission'); e.inputs[0].default_value = ((i + 1) / 64,) * 3 + (1,); return e
    return f
def m_white(t): return t.nodes.new('ShaderNodeBsdfDiffuse')
# ---------- light copies, one picture
def low_(o, tri, nf, name): d = o.copy(); d.data = o.data.copy(); d.name = name; sc.collection.objects.link(d); md = d.modifiers.new('d', 'DECIMATE'); md.ratio = min(1, tri / (nf * 2)); bpy.context.view_layer.objects.active = d; bpy.ops.object.select_all(action='DESELECT'); d.select_set(True); bpy.ops.object.modifier_apply(modifier='d'); return d
def only(l, act=None): bpy.ops.object.select_all(action='DESELECT'); [q.select_set(True) for q in l]; bpy.context.view_layer.objects.active = act or l[0]
lows = []
for o, tri, nf, j, k in OBS: d = low_(o, tri, nf, 'low_' + k); d.vertex_groups.new(name=j).add(list(range(len(d.data.vertices))), 1, 'ADD'); lows.append(d)
NP = [len(d.data.polygons) for d in lows]; only(lows); bpy.ops.object.join(); low = bpy.context.object; PART = np.repeat(np.arange(len(NP)), NP)
bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=math.radians(64), island_margin=.002); bpy.ops.object.mode_set(mode='OBJECT')
# face, vest and hands get more of the picture
gn = [q.name for q in low.vertex_groups]; pg = np.array([low.data.vertices[p.vertices[0]].groups[0].group for p in low.data.polygons]); ul = low.data.uv_layers.active.data
for p in low.data.polygons:
    j = gn[pg[p.index]]; ct = low.data.vertices[p.vertices[0]].co; f = 2.1 if j == 'head' and ct.x > .0 and ct.z < 1.73 else 1.25 if j == 'body' and ct.z > 1.17 else .72 if j[:4] in ('thig', 'shin', 'fore') else 1
    for li in p.loop_indices: ul[li].uv = ul[li].uv * f
bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.pack_islands(margin=.0025, rotate=False, shape_method='AABB'); bpy.ops.object.mode_set(mode='OBJECT')
tick('unwrapped'); S = 1536; im = bpy.data.images.new('b', S, S, float_buffer=True); im.colorspace_settings.name = 'Non-Color'; BM = bpy.data.materials.new('bk'); BM.use_nodes = True; nd = BM.node_tree.nodes.new('ShaderNodeTexImage'); nd.image = im; BM.node_tree.nodes.active = nd; low.data.materials.clear(); low.data.materials.append(BM); low.data.polygons.foreach_set('material_index', [0] * len(low.data.polygons))
sc.render.engine = 'CYCLES'; sc.render.threads_mode = 'FIXED'; sc.render.threads = int(os.environ.get('THREADS', 2)); sc.cycles.max_bounces = 2; w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; bg = next(q for q in w.node_tree.nodes if q.type == 'BACKGROUND'); bg.inputs[0].default_value = (1, 1, 1, 1); bg.inputs[1].default_value = 1
hi_o = [q[0] for q in OBS]; rb = sc.render.bake; rb.use_selected_to_active = True; rb.cage_extrusion = .006; rb.max_ray_distance = .02
def bk(t, mats, n, **q):
    for o, mt in zip(hi_o, mats): o.data.materials.clear(); o.data.materials.append(mt)
    only(hi_o + [low], low); sc.cycles.samples = n; bpy.ops.object.bake(type=t, margin=5, use_clear=True, **q); a = np.empty(S * S * 4, 'f4'); im.pixels.foreach_get(a); return a.reshape(S, S, 4)[::-1].copy()
tick('ready'); pid = np.zeros(len(low.data.polygons), int); n0 = 0
own = low.data.attributes.new('part', 'FLOAT', 'FACE'); own.data.foreach_set('value', (PART + 1) / 64.)
def m_part(t): e = t.nodes.new('ShaderNodeEmission'); a = t.nodes.new('ShaderNodeAttribute'); a.attribute_name = 'part'; t.links.new(a.outputs['Fac'], e.inputs[0]); return e
def self_(make, t='EMIT', **q):
    mt = BM if make is None else flat('own', make)
    if make: x = mt.node_tree.nodes.new('ShaderNodeTexImage'); x.image = im; mt.node_tree.nodes.active = x
    rb.use_selected_to_active = False; low.data.materials.clear(); low.data.materials.append(mt); only([low]); sc.cycles.samples = 1; bpy.ops.object.bake(type=t, margin=5, use_clear=True, **q); z = np.empty(S * S * 4, 'f4'); im.pixels.foreach_get(z); low.data.materials.clear(); low.data.materials.append(BM); rb.use_selected_to_active = True; return z.reshape(S, S, 4)[::-1].copy()
POS = self_(m_pos); IDS = self_(m_part); NL_ = self_(m_white, 'NORMAL', normal_space='OBJECT'); wm = flat('w', m_white); NH_ = bk('NORMAL', [wm] * len(hi_o), 1, normal_space='OBJECT')
tick('places')
# shade: each hand shape by itself, or they darken each other
bpy.ops.mesh.primitive_plane_add(size=6); fl = bpy.context.object; fl.data.materials.append(wm); two = [o for o in hi_o if o.name.startswith(('skinpalm', 'skinpoint'))]
for o in two: o.location.x = 1.2 if 'palm' in o.name else 2.4
AO1 = bk('DIFFUSE', [wm] * len(hi_o), 24, pass_filter={'DIRECT', 'INDIRECT'})
for o in two: o.location.x = 0
for o in hi_o: o.hide_render = o not in two and o.name[:4] != 'skin'
for o in hi_o:
    if o.name.startswith(('skinhand', 'skinpoint')): o.hide_render = True
AO2 = bk('DIFFUSE', [wm] * len(hi_o), 16, pass_filter={'DIRECT', 'INDIRECT'})
for o in hi_o: o.hide_render = not o.name.startswith('skinpoint')
AO3 = bk('DIFFUSE', [wm] * len(hi_o), 16, pass_filter={'DIRECT', 'INDIRECT'})
tick('shade'); ids = np.round(IDS[..., 0] * 64).astype(int) - 1; P3 = POS[..., :3].reshape(-1, 3) - 1; col = np.full((S * S, 3), .02); ao = AO1[..., :3].mean(2)
for i, (_, _, _, j, k) in enumerate(OBS):
    q = (ids == i).ravel()
    if q.any(): col[q] = paint(k, P3[q])
    if j[:4] == 'palm': ao = np.where(ids == i, AO2[..., :3].mean(2), ao)
    if j[:5] == 'point': ao = np.where(ids == i, AO3[..., :3].mean(2), ao)
dn = (NH_[..., :3] - NL_[..., :3]) * 2; ok = (NH_[..., :3].sum(2) > .1) & (np.abs(dn).max(2) < 1.1); fold_ = np.where(ok, dn @ V3(.45, 0, .85), 0); ao = blur(ao, .9)
a = np.clip(col.reshape(S, S, 3) * (np.clip(ao * 1.10, .16, 1.05) * np.clip(1 + .85 * blur(fold_, .7), .55, 1.6))[..., None], 0, 1); a = np.clip(np.clip(a * 1.45, 0, 1) * .7 + a ** .8 * .3, 0, 1); a8 = Image.fromarray((a ** (1 / 2.2) * 255).astype('uint8')); NAME = 'officer-' + WHO; save(NAME + ".webp", a8.resize((1024, 1024), Image.LANCZOS), 86)
# ---------- out: every joint an object with its origin in the joint; the light copy for far away
M = bpy.data.materials.new(NAME); M['kind'] = 'lit'; M['map'] = NAME + '.webp'; M['rough'] = .7; low.data.materials.clear(); low.data.materials.append(M); K3 = V3(*SIZE); made = {}; count = [0, 0]
def cut(src, nm, far):
    q = src.copy(); q.data = src.data.copy(); q.name = ('far_' if far else '') + nm; sc.collection.objects.link(q); bm = bmesh.new(); bm.from_mesh(q.data); bm.faces.ensure_lookup_table(); lay = bm.verts.layers.deform.verify(); gi = gn.index(nm); bmesh.ops.delete(bm, geom=[f for f in bm.faces if gi not in f.verts[0][lay]], context='FACES')
    for v in bm.verts: v.co = Vector((V3(*v.co) - V3(*JOINT[nm])) * K3)
    bm.to_mesh(q.data); bm.free(); q.vertex_groups.clear()
    if far: only([q]); md = q.modifiers.new('d', 'DECIMATE'); md.ratio = .16 if nm == 'body' else .13 if nm == 'head' else .24; bpy.ops.object.modifier_apply(modifier='d')
    count[far] += len(q.data.polygons); return q
for far in (0, 1):
    for nm, J in JOINT.items():
        if far and nm[:4] in ('palm', 'poin'): continue
        q = cut(low, nm, far); up = UP.get(nm); pre = 'far_' if far else ''; q.location = (V3(*J) - (V3(*JOINT[up]) if up else 0)) * K3
        if up: q.parent = made[pre + up]
        made[pre + nm] = q
only(list(made.values())); bpy.ops.export_scene.gltf(filepath=OUT + f'/{NAME}.glb', export_format='GLB', use_selection=True, export_extras=True, export_yup=True, export_animations=False, export_image_format='NONE'); print(NAME, os.path.getsize(OUT + f'/{NAME}.glb') // 1024, 'KB; triangles', count)
tick('written')
# ---------- a look at the light model with its picture
if 'look' in sys.argv:
    for o in hi_o + [low, fl]: o.hide_render = True
    tx = bpy.data.images.load(OUT + f'/{NAME}.webp'); lm = bpy.data.materials.new('l'); lm.use_nodes = True; b = lm.node_tree.nodes['Principled BSDF']; b.inputs['Roughness'].default_value = .65; b.inputs['Specular IOR Level'].default_value = .25; ti = lm.node_tree.nodes.new('ShaderNodeTexImage'); ti.image = tx; lm.node_tree.links.new(ti.outputs[0], b.inputs['Base Color'])
    for n, o in made.items(): o.data.materials.clear(); o.data.materials.append(lm); o.hide_render = n[:4] == 'far_' or n[:4] in ('palm', 'poin')
    Lg = bpy.data.lights.new('s', 'SUN'); Lg.energy = 3.4; Lg.angle = .05; Lg.color = (1, .95, .88); lo = bpy.data.objects.new('s', Lg); lo.rotation_mode = 'QUATERNION'; lo.rotation_quaternion = Vector((.62, .45, .75)).to_track_quat('Z', 'Y'); sc.collection.objects.link(lo); bg.inputs[0].default_value = (.62, .76, .95, 1); bg.inputs[1].default_value = .9
    c = bpy.data.cameras.new('c'); co = bpy.data.objects.new('c', c); sc.collection.objects.link(co); sc.camera = co; sc.cycles.samples = 32; sc.cycles.use_denoising = True; sc.view_settings.view_transform = 'AgX'
    def shot(name, e, t, lens, rw, rh): co.location = e; co.rotation_euler = (Vector(t) - Vector(e)).to_track_quat('-Z', 'Y').to_euler(); c.lens = lens; sc.render.resolution_x, sc.render.resolution_y = rw, rh; sc.render.filepath = f'{TMP}/{WHO}_{name}.png'; bpy.ops.render.render(write_still=True)
    shot('face', (1.15, .35, 1.66), (0, 0, 1.60), 80, 420, 560); shot('front', (3.7, .9, 1.35), (0, 0, .90), 58, 340, 560); shot('back', (-2.6, 2.7, 1.45), (0, 0, .90), 58, 340, 560)
    for n, o in made.items(): o.hide_render = o.hide_render if n[:4] != 'hand' else True; o.hide_render = False if n in ('palmR', 'pointL') else o.hide_render
    shot('hands', (1.6, 0, .95), (0, 0, .84), 75, 560, 420)
