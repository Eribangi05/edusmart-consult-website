"""Heads and hands for people on foot (world_walkers.py) and for the officers (world_officers.py): invented faces, no real person.
Smooth solids (signed distances) with the colour worked out from the place on the skin. x forward, y left, z up, metres.
A face is a small set of measures (FACES): the same head gives a man, a woman, an older man, a child.
   python people_lib.py [name]   draws the faces from the front, the side and between, into WORLD_TMP/faces.png"""
import os, math, numpy as np
HERE_ = os.path.dirname(os.path.abspath(__file__)); _s = open(os.path.join(HERE_, 'world_examiner.py')).read()
exec(_s[_s.index('V3 = lambda'):_s.index('# ---------- the body')])                      # smin, ell, cap, waves, nets ...
def rot(ax, deg): a = V3(*ax) / np.linalg.norm(ax); t = math.radians(deg); K = np.array([[0, -a[2], a[1]], [a[2], 0, -a[0]], [-a[1], a[0], 0]]); return np.eye(3) + math.sin(t) * K + (1 - math.cos(t)) * K @ K
sst = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
LIFT = .040                                                                                # the head is described 4 cm higher than it sits
EYE = V3(.0705, .0320, 1.6900); ER_ = .0125
#          jaw width, jaw drop, chin, cheek, nose width, nose length, lips, eye opening, brow ridge, neck, age, skull width
FACES = dict(man=dict(), young=dict(jaw=.95, chin=.9, cheek=1.0, nose=.95, lips=1.05, brow=.8, neck=.96),
    old=dict(jaw=1.03, cheek=.9, nose=1.10, lips=.85, eye=.82, brow=1.25, age=1), broad=dict(jaw=1.07, chin=1.1, cheek=1.05, nose=1.15, lips=1.05, neck=1.08, skull=1.02),
    woman=dict(jaw=.80, chin=.62, cheek=1.12, nose=.88, lips=1.12, eye=1.18, brow=.35, neck=.80, fem=1), lady=dict(jaw=.84, chin=.70, cheek=1.05, nose=.96, lips=1.05, eye=1.08, brow=.4, neck=.82, fem=1, skull=.99),
    child=dict(jaw=.84, chin=.62, cheek=1.0, nose=.80, lips=.92, eye=1.22, brow=.15, neck=.74, fem=.6, skull=1.02, kid=1))
for _k in FACES: FACES[_k] = {**dict(jaw=1., chin=1., cheek=1., nose=1., lips=1., eye=1., brow=1., neck=1., age=0, fem=0, skull=1., kid=0), **FACES[_k]}
def _q(P, kid=0):
    P = P + V3(0, 0, LIFT)
    if kid: P[:, 2] = 1.692 + (P[:, 2] - 1.692) * np.where(P[:, 2] < 1.692, 1 + .13 * kid * sst(1.50, 1.60, P[:, 2]), 1 - .02 * kid); P[:, 1] = P[:, 1] / (1 + .05 * kid)
    return P, np.c_[P[:, 0], np.abs(P[:, 1]), P[:, 2]]
def lipcurve(Q, F):
    """the line where the lips meet, seen from the front: how far out (y), its height and depth"""
    y = Q[:, 1]; t = np.clip(y / .0250, 0, 1.25); z = 1.6290 + .0012 * np.exp(-(y / .0045) ** 2) * -1 + .0018 * t * t; x = .0965 - .0165 * t ** 2.1; return t, x, z
def face(P, F, ears=True, lids=True):
    P, Q = _q(P, F['kid']); w = F['jaw']; L = F['lips']; N = F['nose']; sk = F['skull']
    d = ell(P, (-.016, 0, 1.737), (.0930, .0750 * sk, .0775)); d = smin(d, ell(P, (.030, 0, 1.738), (.0580, .0620 * sk, .0560)), .030); d = smin(d, ell(P, (-.052, 0, 1.690), (.045, .052 * sk, .050)), .035)
    d = smin(d, ell(P, (.028, 0, 1.668), (.0560, .0560 * w, .0720)), .030)                                      # middle of the face
    ja, jb = (-.004, .0500 * w, 1.6340), (.0640, .0150 * w, 1.5985 + .002 * F['fem']); d = smin(d, cap(Q, ja, jb, .0150, .0150), .026); d = smin(d, cap(Q, (-.006, .0540 * w, 1.672), ja, .0125, .0140), .028)
    d = smin(d, ell(P, (.0715, 0, 1.5995 + .003 * (1 - F['chin'])), (.0165 * (.85 + .15 * F['chin']), .0210 * (.6 + .4 * F['chin']), .0145)), .016)
    d = smin(d, ell(Q, (.0540, .0420, 1.6705), (.0270, .0205 * (.75 + .25 * F['cheek']), .0175)), .024)            # cheekbones
    d = smin(d, ell(Q, (.0360, .0370 * (.4 + .6 * w), 1.6480), (.0400, .0225, .0360)), .022); d = smin(d, ell(Q, (.0600, .0270, 1.6420), (.0230, .0200, .0210)), .018)                                    # cheeks
    d = smin(d, cap(Q, (.0790, .0100, 1.7120), (.0640, .0440, 1.7105), .0085 * (.8 + .2 * F['brow']), .0070), .016) - 0
    d = smax(d, -ell(Q, (.0960, .0310, 1.6905), (.0165, .0195, .0118)), .014)                                   # eye sockets
    d = smin(d, cap(P, (-.030, 0, 1.44), (-.022, 0, 1.64), .0545 * F['neck'], .0505 * F['neck'], (1.04, 1, 1)), .022); d = smin(d, cap(Q, (-.012, .058 * F['neck'], 1.640), (.022, .012, 1.500), .010 * F['neck'], .011 * F['neck']), .016)
    if not F['fem']: d = smin(d, ell(P, (.030, 0, 1.556), (.006, .006, .012)), .018)
    # nose
    n = cap(P, (.0800, 0, 1.7030), (.0990, 0, 1.6630), .0068 * (.7 + .3 * N), .0088 * (.6 + .4 * N)); n = smin(n, ell(P, (.1025, 0, 1.6590), (.0108, .0122 * N, .0098)), .008); n = smin(n, ell(Q, (.0935, .0148 * N, 1.6562), (.0125, .0082 * (.6 + .4 * N), .0080)), .006); n = smin(n, ell(P, (.0880, 0, 1.6700), (.012, .0165 * N, .016)), .012); d = smin(d, n, .009)
    d = smax(d, -ell(Q, (.0985, .0082 * N, 1.6490), (.0062, .0042, .0038)), .003)
    # mouth: the bulge of the teeth, two lips, the line between them
    d = smin(d, ell(P, (.0720, 0, 1.6300), (.0215, .0310, .0215)), .014); t, lx, lz = lipcurve(Q, F); taper = np.sqrt(np.clip(1 - t ** 2.4, 0, 1)); over = np.maximum(0, Q[:, 1] - .0250) * 1.0
    up = np.hypot(np.hypot((P[:, 0] - (lx - .0056)) / 1.0, over), (P[:, 2] - (lz + .0034 * L)) / (1.02)) - (.0072 * (.4 + .6 * L) * (.28 + .72 * taper)); lo = np.hypot(np.hypot(P[:, 0] - (lx - .0066), over), (P[:, 2] - (lz - .0046 * L))) - (.0078 * (.4 + .6 * L) * (.22 + .78 * taper))
    d = smin(d, up * .85, .0045); d = smin(d, lo * .85, .0045); cr = np.hypot((P[:, 0] - lx + .0002) * .45, (P[:, 2] - lz)) - .0008; d = smax(d, -np.where(Q[:, 1] < .0262, cr, .02), .0022)
    d = smax(d, -ell(P, (.1010, 0, 1.6418), (.0040, .0030, .0052)), .0045)                                      # groove under the nose
    d = smax(d, -ell(P, (.0960, 0, 1.6120), (.0070, .0170, .0042)), .010)                                     # under the lower lip
    if ears:
        R = rot((0, 1, 0), 12) @ rot((0, 0, 1), -20); E = (Q - V3(-.0060, .0765 * sk, 1.6860)) @ R; e = ell(E, (0, 0, 0), (.0170, .0065, .0290)); e = smax(e, -ell(E, (.0015, .0075, .0030), (.0112, .0068, .0215)), .003); e = smin(e, cap(E, (-.004, .002, .010), (.001, .001, -.012), .0028), .004); e = smin(e, ell(E, (.0040, .0010, -.0270), (.0085, .0050, .0085)), .005); d = smin(d, e, .005)
    if F['age']: d = d + .0012 * np.exp(-((Q[:, 1] - .030 - (1.655 - Q[:, 2]) * .35) / .0030) ** 2) * sst(1.662, 1.650, Q[:, 2]) * sst(1.618, 1.630, Q[:, 2]) * (Q[:, 0] > .04) + .0006 * np.exp(-(np.sin((Q[:, 2] - 1.742) * 330)) ** 2 / .06) * near(P, (.09, 0, 1.746), .030)
    if lids:
        c = EYE; r = np.linalg.norm(Q - c, axis=1); y = (Q[:, 1] - c[1]) / .0150; tilt = (Q[:, 1] - c[1]) * .10; z = Q[:, 2] - c[2] - tilt; ou = .0040 * F['eye'] * np.clip(1 - np.abs(y) ** 2.3, 0, 1) ** .7; ol = .0036 * F['eye'] * np.clip(1 - y * y, 0, 1) ** .6
        lid = smax(np.abs(r - .0138) - .0013, -np.where(z > 0, z - ou, -z - ol), .0010); lid = np.maximum(lid, np.abs(y) * .015 - .0155); d = smin(d, lid, .0045); d = np.minimum(d, r - ER_)
    return d
def eyeopen(Q, F):
    y = (Q[:, 1] - EYE[1]) / .0150; z = Q[:, 2] - EYE[2] - (Q[:, 1] - EYE[1]) * .10; ou = .0040 * F['eye'] * np.clip(1 - np.abs(y) ** 2.3, 0, 1) ** .7; ol = .0036 * F['eye'] * np.clip(1 - y * y, 0, 1) ** .6; return np.maximum(z - ou, -z - ol), y, z, ou
def facecolour(P0, F, SK, hairline=1.0, beard=0., grey=0., paint=True):
    """colour of the skin at a place; SK the skin of this person. Eyes, brows, lips, and a little warmth where the blood is near"""
    P, Q = _q(P0, F['kid']); n = len(P); g = waves(P, 52, 60)[:, None]; c = SK * (1 + .06 * g + .05 * waves(P, 53, 320)[:, None])
    def mixc(w, q): nonlocal c; w = np.clip(w, 0, 1)[:, None]; c = c * (1 - w) + V3(*q) * w if not callable(q) else c * (1 - w) + q(c) * w
    front = Q[:, 0] > .03
    mixc(near(Q, (.062, .046, 1.664), .020) * .30, lambda c: c * V3(1.22, 1.02, .96)); mixc(near(Q, (.104, 0, 1.658), .013) * .30, lambda c: c * V3(1.18, 1.0, .95)); mixc(np.exp(-((Q[:, 2] - 1.748) / .02) ** 2) * front * .22, lambda c: c * 1.14)
    mixc(near(Q, (.086, .031, 1.6795), .0095) * .38, lambda c: c * .70); mixc(near(Q, (.088, .018, 1.692), .008) * .35, lambda c: c * .72)          # round the eyes
    mixc(near(Q, (.0985, .0082 * F['nose'], 1.6490), .0040) * .9, lambda c: c * .22)
    t, lx, lz = lipcurve(Q, F); L = F['lips']; tp = np.sqrt(np.clip(1 - t ** 2.2, 0, 1)); zz = Q[:, 2] - lz; hu = (.0074 + .0010 * np.exp(-((Q[:, 1] - .0050) / .0032) ** 2) - .0012 * np.exp(-(Q[:, 1] / .0022) ** 2)) * L * tp; hl = .0100 * L * tp; m = np.where(zz > 0, zz - hu, -zz - hl); lipm = sst(.0010, -.0010, m) * front * (Q[:, 1] < .0255)
    lipc = SK * V3(.98, .76, .82) if not F['fem'] else SK * V3(1.16, .68, .78); mixc(lipm * .85, lambda c: np.where((zz > 0)[:, None], lipc * .80, lipc * 1.12)); mixc(np.exp(-(zz / .0009) ** 2) * front * (Q[:, 1] < .0268) * .85, lambda c: c * .22)
    if beard:
        jl = np.abs(np.where(Q[:, 0] < .064, Q[:, 2] - (1.634 - .52 * (Q[:, 0] + .004)), Q[:, 2] - 1.600)); b = sst(.016, .007, jl) * sst(-.012, .002, Q[:, 0]); b = np.maximum(b, sst(1.0, .8, np.hypot(Q[:, 1] / .034, (Q[:, 2] - 1.6235) / .0255)) * front); b = np.maximum(b, sst(.018, .006, np.abs(Q[:, 0] - .004)) * (Q[:, 1] > .045) * (Q[:, 2] > 1.63) * (Q[:, 2] < 1.70)) * (1 - sst(.0, .0020, .0012 - m) * front * (Q[:, 1] < .027)); mixc(b * beard * (.82 + .18 * waves(P, 71, 900)), (.012 + .10 * grey, .010 + .10 * grey, .009 + .10 * grey))
    if paint:
        op, y, z, ou = eyeopen(Q, F); on = (np.abs(y) < 1.02) & front; rr = np.hypot(Q[:, 1] - EYE[1] + .0002, Q[:, 2] - EYE[2] - .0004); eye = one = np.ones((n, 1)) * V3(.42, .375, .335); eye = eye * (1 - .55 * sst(.0026, 0., -op) * (z > 0))[:, None] * (1 - .30 * sst(.6, 1., np.abs(y)))[:, None]; ir = sst(.0062, .0056, rr)[:, None]; eye = eye * (1 - ir) + V3(.040, .018, .009) * (.6 + 9 * rr[:, None] * 9) * ir; pu = sst(.0028, .0022, rr)[:, None]; eye = eye * (1 - pu) + .003 * pu; gl = sst(.0013, .0007, np.hypot(Q[:, 1] - EYE[1] - .0020 * np.sign(P[:, 1]), Q[:, 2] - EYE[2] - .0024))[:, None]; eye = eye * (1 - gl) + .85 * gl
        w = sst(.0003, -.0003, op) * on; c = c * (1 - w)[:, None] + eye * w[:, None]
        mixc(np.exp(-((z - ou - .0004) / (.0009 + .0005 * F['fem'])) ** 2) * on * (z > -.001) * (.80 + .15 * F['fem']), (.008, .006, .005)); mixc(np.exp(-((z + .0036 * F['eye'] * np.clip(1 - y * y, 0, 1) ** .6 + .0002) / .0007) ** 2) * on * (z < .001) * .45, (.020, .011, .008)); mixc(np.exp(-((z - ou - .0042) / .0008) ** 2) * (np.abs(y) < .95) * front * .5, lambda c: c * .45)          # lashes, fold of the lid
        s = (Q[:, 1] - .0130) / .0350; bz = 1.7085 + .0050 * np.sin(np.clip(s, 0, 1) * 2.3) - .0030 * np.clip(s - .55, 0, 1) * 2 + .001 * F['fem']; th = (.0040 - .0010 * F['fem'] + .0008 * F['age']) * np.clip(1.15 - s, 0, 1) ** .6 * sst(-.05, .12, s); mixc(sst(1.15, .55, np.abs(Q[:, 2] - bz) / np.maximum(th, 1e-4)) * (s > -.05) * (s < 1.03) * front * (.74 + .10 * waves(P * V3(1, 1, .5), 72, 1200)), (.012 + .05 * grey, .009 + .05 * grey, .008 + .05 * grey))
    if hairline:
        edge = 1.7680 - .16 * np.maximum(0, Q[:, 1] - .028) + .34 * np.maximum(0, .048 - np.abs(Q[:, 1] - .052)) * 0; back = 1.7600 - 1.45 * np.maximum(0, .012 - Q[:, 0]) ; ln = np.where(Q[:, 0] > .022, edge, np.minimum(edge, back)); h = sst(-.004, .008, Q[:, 2] - np.maximum(ln, 1.612) + .0016 * waves(P, 73, 700)); side = sst(.024, .017, np.abs(Q[:, 0] + .004) + .64 * np.maximum(0, 1.690 - Q[:, 2])) * (Q[:, 1] > .055) * sst(1.672, 1.680, Q[:, 2]); h = np.maximum(h, side); R = rot((0, 1, 0), 12) @ rot((0, 0, 1), -20); E = (Q - V3(-.0060, .0765 * F['skull'], 1.6860)) @ R; h[ell(E, (0, 0, 0), (.021, .013, .034)) < 0] = 0; mixc(h * .93 * hairline, (.0125 + .13 * grey, .0105 + .13 * grey, .0095 + .13 * grey))
    return c
def fingers(P, W, D, Nn, C, thumb, k=1., slim=1., fold=0):
    """a hand: palm, four fingers of three joints, a thumb. W wrist, D along the fingers, Nn out of the back, C the bend of each finger"""
    D, Nn = V3(*D) / np.linalg.norm(D), V3(*Nn); Nn = Nn - D * (Nn @ D); Nn /= np.linalg.norm(Nn); S = np.cross(D, Nn) * thumb; Q = (P - V3(*W)) @ np.stack([D, S, Nn], 1) / k; w = slim
    d = cap(Q, (-.030, 0, 0), (.012, 0, 0), .0255 * w, .0260 * w, (1, 1, .72)); d = smin(d, ell(Q, (.050, -.001, .001), (.046, .0385 * w, .0145)), .020); d = smin(d, ell(Q, (.034, .022 * w, -.009), (.026, .0135, .0110)), .012); d = smin(d, ell(Q, (.036, -.026 * w, -.007), (.028, .0100, .0100)), .012)
    for i in range(4):
        y = (.0290 - i * .0192) * w; L = (.0400, .0450, .0420, .0330)[i]; a = V3((.0905, .0945, .0910, .0840)[i], y, -.001); q = lambda t, s=(.05, .015, -.02, -.07)[i]: V3(math.cos(t), s, -math.sin(t)); c = C[i]; b = a + L * q(c); e = b + L * .62 * q(c * 1.95); g = e + L * .46 * q(c * 2.6 if c < 1 else c * 2.35); r = (.0092 - .0005 * i) * w
        d = smin(d, cap(Q, a - V3(.022, 0, .001), a, r * .95, r * 1.10), .010); d = smin(d, cap(Q, a, b, r * 1.04, r * .96), .004); d = smin(d, cap(Q, b, e, r * 1.0, r * .88), .0025); d = smin(d, cap(Q, e, g, r * .90, r * .72), .0025)
    if fold: return smin(smin(d, cap(Q, (.016, .024 * w, -.006), (.058, .0400 * w, -.026), .0145 * w, .0115 * w), .012), cap(Q, (.058, .0400 * w, -.026), (.080, .0160 * w, -.036), .0112 * w, .0085 * w), .004) * k
    d = smin(d, cap(Q, (.016, .024 * w, -.006), (.054, .0480 * w, -.016), .0145 * w, .0110 * w), .014); return smin(d, cap(Q, (.054, .0480 * w, -.016), (.084, .0500 * w, -.024), .0108 * w, .0078 * w), .004) * k
# ---------- a quick look without a renderer: walk along parallel rays
def grad(fn, P, e=.0006): return np.stack([fn(P + V3(*(e if j == i else 0 for j in range(3)))) - fn(P - V3(*(e if j == i else 0 for j in range(3)))) for i in range(3)], 1) / (2 * e)
def picture(fn, col, c, yaw, h, w, H, pitch=0.):
    """orthographic: centre c, view from yaw (0 = from the front), h metres high, picture w x H"""
    f = rot((0, 0, 1), yaw) @ rot((0, 1, 0), -pitch) @ V3(1, 0, 0); r = np.cross(V3(0, 0, 1), f); r /= np.linalg.norm(r); u = np.cross(f, r); yy, xx = np.mgrid[0:H, 0:w]; s = h / H; P = V3(*c) + f * .6 + (xx.ravel()[:, None] - w / 2) * s * r - (yy.ravel()[:, None] - H / 2) * s * u; t = np.zeros(len(P)); live = np.ones(len(P), bool)
    for i in range(70):
        ix = np.flatnonzero(live); d = fn(P[ix] - t[ix, None] * f); t[ix] += np.maximum(d * .85, -.01); live[ix[(np.abs(d) < .0003) | (t[ix] > 1.2)]] = False
        if not live.any(): break
    hit = t < 1.19; im = np.tile(V3(.45, .50, .56), (len(P), 1)); X = P[hit] - t[hit, None] * f; n = grad(fn, X); n /= np.linalg.norm(n, axis=1)[:, None]; k = col(X); sun = V3(.62, .45, .75); sun /= np.linalg.norm(sun); L = np.clip(n @ sun, 0, 1); ao = np.ones(len(X))
    for q in (.008, .02, .045): ao -= np.clip(1 - fn(X + n * q) / q, 0, 1) * .24
    hv = sun + f; hv /= np.linalg.norm(hv); im[hit] = k * ((1.5 * L * np.clip(ao * 1.2, 0, 1))[:, None] * V3(1, .94, .84) + ao[:, None] * (V3(.52, .58, .70) + .22 * n[:, 2:3])) * 1.25 + (np.clip(n @ hv, 0, 1) ** 26 * .05 * L)[:, None]; return (np.clip(im, 0, 1) ** (1 / 2.2) * 255).astype('uint8').reshape(H, w, 3)
if __name__ == '__main__':
    import sys; from PIL import Image
    SKN = dict(man=V3(.135, .058, .031), young=V3(.105, .043, .022), old=V3(.120, .052, .029), broad=V3(.085, .035, .019), woman=V3(.190, .086, .047), lady=V3(.115, .048, .025), child=V3(.140, .060, .032)); rows = []
    for k in sys.argv[1:] or ['man', 'woman']:
        F = FACES[k]; fn = lambda P: face(P, F); cl = lambda P: facecolour(P, F, SKN[k], beard=.55 if k in ('old', 'broad') else 0, grey=.6 if k == 'old' else 0); rows.append(np.concatenate([picture(fn, cl, (.0, 0, 1.64), a, .30, 330, 400) for a in (0, 38, 90)], 1))
    p = os.environ.get('WORLD_TMP', '/tmp') + '/faces.png'; Image.fromarray(np.concatenate(rows, 0)).save(p)
