"""The Busanza test car: a white four-door saloon, no brand. 4.88 x 1.83 x 1.48 m, wheelbase 2.80."""
from vehicles_lib import *

# ---- cage rows: every row runs front centre -> front corner -> along the side -> rear corner -> rear centre
ROWS = [
 dict(f=[(3.62,0,.175),(3.612,.21,.175),(3.58,.41,.175),(3.52,.58,.175),(3.42,.70,.175),(3.29,.785,.175)],
      s=[(3.16,.81,.17),(2.92,.815,.165),(2.62,.815,.165),(2.37,.815,.165),(2.0,.815,.165),(1.62,.815,.165),(1.3,.815,.165),(.75,.815,.165),(.2,.815,.165),(-.12,.81,.17),(-.42,.80,.185),(-.60,.785,.195),(-.76,.75,.205)],
      r=[(-.88,.69,.215),(-.955,.60,.22),(-1.0,.47,.225),(-1.02,.32,.225),(-1.03,.16,.225),(-1.03,0,.225)]),
 dict(f=[(3.715,0,.235),(3.707,.21,.235),(3.675,.41,.235),(3.61,.585,.235),(3.505,.725,.235),(3.34,.83,.235)],
      s=[(3.17,.868,.24),(2.92,.885,.24),(2.62,.880,.24),(2.37,.875,.24),(2.0,.875,.24),(1.62,.875,.24),(1.3,.875,.24),(.75,.875,.24),(.2,.876,.24),(-.12,.885,.245),(-.43,.878,.255),(-.62,.862,.265),(-.79,.825,.275)],
      r=[(-.925,.755,.285),(-1.015,.655,.29),(-1.065,.51,.295),(-1.088,.34,.295),(-1.098,.17,.295),(-1.10,0,.295)]),
 dict(f=[(3.75,0,.40),(3.743,.21,.40),(3.712,.41,.40),(3.645,.59,.40),(3.535,.735,.40),(3.365,.84,.40)],
      s=[(3.18,.882,.42),(2.92,.905,.42),(2.62,.904,.42),(2.37,.901,.42),(2.0,.901,.42),(1.62,.902,.42),(1.3,.902,.42),(.75,.903,.42),(.2,.905,.43),(-.12,.910,.44),(-.44,.902,.45),(-.63,.888,.46),(-.81,.852,.47)],
      r=[(-.95,.785,.48),(-1.04,.68,.485),(-1.09,.53,.49),(-1.115,.36,.49),(-1.127,.18,.49),(-1.13,0,.49)]),
 dict(f=[(3.742,0,.56),(3.734,.21,.56),(3.70,.41,.56),(3.63,.59,.56),(3.515,.735,.565),(3.35,.838,.58)],
      s=[(3.17,.882,.60),(2.92,.908,.62),(2.62,.911,.63),(2.37,.912,.64),(2.0,.913,.64),(1.62,.914,.64),(1.3,.914,.64),(.75,.914,.65),(.2,.914,.66),(-.12,.912,.67),(-.44,.900,.68),(-.63,.882,.69),(-.80,.845,.70)],
      r=[(-.93,.775,.70),(-1.015,.67,.70),(-1.063,.52,.70),(-1.088,.35,.70),(-1.10,.175,.70),(-1.103,0,.70)]),
 dict(f=[(3.705,0,.69),(3.696,.21,.69),(3.66,.405,.69),(3.585,.575,.695),(3.47,.715,.705),(3.31,.815,.72)],
      s=[(3.15,.862,.745),(2.91,.893,.78),(2.62,.901,.81),(2.37,.904,.83),(2.0,.905,.85),(1.62,.906,.855),(1.3,.906,.86),(.75,.906,.87),(.2,.903,.88),(-.12,.897,.89),(-.43,.880,.90),(-.61,.858,.905),(-.77,.825,.91)],
      r=[(-.90,.757,.915),(-.98,.655,.915),(-1.03,.515,.915),(-1.055,.35,.915),(-1.067,.175,.915),(-1.07,0,.915)]),
 dict(f=[(3.65,0,.785),(3.640,.20,.785),(3.60,.385,.785),(3.52,.545,.785),(3.405,.675,.787),(3.26,.765,.795)],
      s=[(3.11,.810,.815),(2.90,.838,.855),(2.62,.852,.895),(2.37,.856,.932),(2.0,.859,.952),(1.62,.862,.958),(1.3,.864,.962),(.75,.866,.972),(.2,.860,.990),(-.12,.848,1.003),(-.43,.826,1.012),(-.61,.802,1.017),(-.77,.768,1.022)],
      r=[(-.895,.703,1.028),(-.975,.61,1.038),(-1.03,.48,1.048),(-1.06,.325,1.055),(-1.075,.165,1.058),(-1.078,0,1.06)]),
]
CAP = [
 [(3.13,.735,.848),(2.90,.772,.893),(2.62,.795,.930),(2.37,.795,.962),(1.98,.803,1.075),(1.60,.787,1.18),(1.3,.785,1.205),(.75,.783,1.210),(.18,.765,1.190),(-.15,.742,1.150),(-.45,.735,1.080),(-.625,.728,1.052),(-.79,.690,1.052)],
 [(3.16,.60,.866),(2.92,.645,.910),(2.635,.69,.948),(2.37,.735,.976),(1.96,.680,1.215),(1.585,.630,1.394),(1.28,.625,1.427),(.75,.620,1.434),(.13,.600,1.392),(-.20,.590,1.315),(-.50,.605,1.150),(-.665,.625,1.072),(-.83,.58,1.064)],
 [(3.19,.41,.879),(2.94,.44,.924),(2.65,.47,.965),(2.46,.485,.984),(2.05,.455,1.224),(1.637,.425,1.427),(1.30,.42,1.462),(.75,.42,1.469),(.10,.41,1.428),(-.225,.41,1.349),(-.535,.42,1.170),(-.70,.43,1.082),(-.87,.41,1.072)],
 [(3.205,.205,.887),(2.95,.22,.932),(2.66,.235,.974),(2.492,.245,.989),(2.08,.23,1.231),(1.662,.215,1.434),(1.315,.21,1.472),(.75,.21,1.478),(.085,.205,1.439),(-.24,.205,1.363),(-.55,.21,1.180),(-.715,.215,1.087),(-.885,.205,1.077)],
 [(3.21,0,.889),(2.955,0,.934),(2.665,0,.977),(2.50,0,.990),(2.09,0,1.233),(1.67,0,1.436),(1.32,0,1.475),(.75,0,1.481),(.08,0,1.442),(-.245,0,1.367),(-.555,0,1.183),(-.72,0,1.089),(-.89,0,1.079)],
]

def shell_from(ROWS, CAP, crease_rows=(), crease_cols=(), **kw):
    """Build the full (both sides) cage from the half tables."""
    nr = len(ROWS); band = [r['f'] + r['s'] + r['r'] for r in ROWS]; nf = len(ROWS[0]['f']); ns = len(ROWS[0]['s']); nc = len(band[0]); nl = len(CAP)
    V = []; idx = {}; F = []; cr = {}
    def vid(p, sgn):
        y = p[1] * sgn; k = (round(p[0], 5), round(y, 5) + 0., round(p[2], 5))
        if k not in idx: idx[k] = len(V); V.append(k)
        return idx[k]
    # position of cap boundary points on the top band row
    top = band[-1]
    def cap(j, i):   # j = 0 edge .. nl centre ; i = 0 front edge .. ns+1 rear edge
        if j == 0: return top[nf - 1 + i]
        if i == 0: return top[nf - 1 - j]
        if i == ns + 1: return top[nf + ns + j]
        return CAP[j - 1][i - 1]
    for sg in (1, -1):
        for r in range(nr - 1):
            for c in range(nc - 1):
                f = [vid(band[r][c], sg), vid(band[r][c + 1], sg), vid(band[r + 1][c + 1], sg), vid(band[r + 1][c], sg)]; F.append(f if sg > 0 else f[::-1])
        for j in range(nl):
            for i in range(ns + 1):
                f = [vid(cap(j, i), sg), vid(cap(j, i + 1), sg), vid(cap(j + 1, i + 1), sg), vid(cap(j + 1, i), sg)]; F.append(f if sg > 0 else f[::-1])
        for (j0, i0, j1, i1, w) in crease_cols:
            pts = []
            if j0 == j1: pts = [(j0, i) for i in range(i0, i1 + 1)]
            else: pts = [(j, i0) for j in range(j0, j1 + 1)]
            for a, b in zip(pts[:-1], pts[1:]): cr[(vid(cap(*a), sg), vid(cap(*b), sg))] = w
        for (r, c0, c1, w) in crease_rows:
            for c in range(c0, c1): cr[(vid(band[r][c], sg), vid(band[r][c + 1], sg))] = w
    # orientation: first face must look outward
    sh = Shell(V, F, cr, **kw); sh.fitpts = np.array(V); sh.cage_t = sh.A[:len(V)]; return sh

def sst(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)

FA, RW, AR = 2.80, .325, .378     # front axle, wheel radius, arch radius
def crease_z(x): return .800 + .034 * (2.6 - x)      # the sharp line that runs through the handles to the rear lamp

def deform(A, N):
    """Sculpting that is finer than the cage: arch lips, shoulder crease, sill line, hood ridges."""
    x, y, z = A.T; B = A.copy(); s = np.sign(y); sd = sst(.55, .8, np.abs(N[:, 1])) * (np.abs(y) > .6)
    for cx in (0, FA): d = np.hypot(x - cx, z - RW); B[:, 1] += s * sd * .009 * sst(.455, .395, d)
    k = sst(3.10, 2.35, x) * sst(-.95, -.40, x); h = z - crease_z(x)
    B[:, 1] += s * sd * k * (.004 * sst(.055, .0, h) * sst(-.006, .002, h) - .0075 * sst(.002, -.010, h) * sst(-.22, -.03, h))
    w = sst(2.33, 2.15, x) * sst(.36, .55, x); zd = .335 + .020 * (2.3 - x)
    B[:, 1] -= s * sd * w * .010 * sst(-.012, .022, z - zd) * sst(.20, .04, z - zd)
    hd = sst(.8, .95, N[:, 2]) * sst(2.52, 2.62, x) * sst(3.62, 3.45, x); e = np.abs(y) - (.40 + .22 * (3.5 - x) * .8)
    B[:, 2] += hd * .007 * sst(-.055, .0, e) * sst(.10, .0, e)
    # bumper: a soft step over the lower intakes, front and back
    fr_ = sst(.35, .7, N[:, 0]); B[:, 0] -= fr_ * .006 * sst(.50, .47, z) * sst(.24, .30, z)
    rr = sst(.35, .7, -N[:, 0]); B[:, 0] += rr * .012 * sst(.655, .70, z) * sst(.90, .80, z)
    return B

def body_shell(ratio=.27):
    return shell_from(ROWS, CAP, crease_rows=[(5, 0, 5, .5), (5, 5, 19, .25), (5, 19, 24, .6)], crease_cols=[(0, 4, 5, 4, .55), (2, 4, 2, 6, .3), (2, 10, 5, 10, .3)], deform=deform, ratio=ratio)

# ---- views used for cutting
def fr(d, up=(0, 0, 1)):
    d = unit(np.array(d, float)); u = unit(np.cross(np.array(up, float), d)); return u, np.cross(d, u)
def on(frame, pts):
    """3D-ish points (x, y, z[, radius]) -> outline points of the frame."""
    u, v = frame; return [(float(np.dot(p[:3], u)), float(np.dot(p[:3], v))) + tuple(p[3:]) for p in pts]
HL = fr((.80, .60, 0)); RL = fr((-.80, .60, 0)); WS = fr((.473, 0, .881)); RG = fr((-.493, 0, .870))

def interior(cloth='cloth'):
    o = []
    def seat(x, y, w=.50):
        back = lambda a, b, c: (a - (c + .32) * .34 + .025 * (abs(b) > .16) * (a > 0), b * (1 - .22 * (c > .22)), c)
        return [pad((x + .02, y, .40), (.52, w, .16), .05, cloth, lambda a, b, c: (a, b, c + .02 * (abs(b) > .17) * (c > 0) + .03 * (a > .15) * (c > 0))), pad((x - .27, y, .75), (.13, w, .64), .05, cloth, back),
                pad((x - .43, y, 1.13), (.085, .25, .17), .03, cloth), box((x - .40, y, 1.03), (.012, .11, .10), 0, 1, 'steel')]
    o += seat(.98, .36) + seat(.98, -.36)
    o += [pad((.10, 0, .42), (.50, 1.30, .18), .05, cloth), pad((-.27, 0, .78), (.14, 1.28, .60), .05, cloth, lambda a, b, c: (a - (c + .3) * .36, b * (1 - .08 * (c > .1)), c))]
    # dashboard, wheel, tunnel, floor, door cards, shelf
    sec = lambda y, k: [(2.28, y, .945), (1.95, y, .955), (1.76, y, .945 * 1 - k), (1.70, y, .90 - k), (1.72, y, .74), (1.82, y, .60), (2.24, y, .58)]
    o.append(loft([sec(y, 0) for y in (-.74, -.60, 0, .60, .74)], 'plastic'))
    o.append(pad((1.73, .36, .955), (.20, .34, .07), .03, 'plastic'))
    R = rotm('y', -24); c = V3(1.52, .36, .86); t = [c + R @ V3(0, .185 * math.cos(a), .185 * math.sin(a)) for a in np.linspace(0, 2 * math.pi, 16, endpoint=False)]
    o += [tube(t, .015, 6, 'rubber', closed=True), box((0, 0, 0), (.035, .12, .10), .015, 1, 'plastic').xf(R, c), box((0, 0, -.01), (.018, .34, .035), .008, 1, 'plastic').xf(R, c), box((0, 0, -.10), (.018, .04, .15), .008, 1, 'plastic').xf(R, c), cyl(c, c + V3(.25, 0, -.11), .03, seg=8, mat='plastic')]
    o += [box((1.0, 0, .33), (1.5, .20, .20), .03, 1, 'plastic'), box((.85, 0, .235), (2.7, 1.46, .03), 0, 1, 'under')]
    o += both(box((.93, .755, .62), (2.30, .03, .64), .01, 1, 'plastic'))
    V = []; xs = (1.44, 1.2, .6, 0, -.40); hs = (1.365, 1.40, 1.41, 1.40, 1.36)
    for x, h in zip(xs, hs):
        for y in (-.55, -.3, 0, .3, .55): V.append((x, y, h - .10 * abs(y) ** 2))
    g = Geo(V, [(i * 5 + j, i * 5 + j + 1, i * 5 + j + 6, i * 5 + j + 5) for i in range(4) for j in range(4)], 'cloth', 180)
    if g.N[0, 0, 2] > 0: g.F = g.F[:, ::-1]; g.N = -g.N[:, ::-1]
    o.append(g)
    o += [pad((1.545, 0, 1.335), (.03, .25, .07), .015, 'black')]
    o = flat(o)
    for g in o: g.move(.15, 0, 0)
    o += [pad((-.36, y, 1.10), (.08, .24, .13), .03, cloth) for y in (.36, -.36)] + [box((-.42, 0, .99), (.42, 1.30, .02), 0, 1, 'plastic')]
    return o

def door_mirror(c, node='body', gw=.20, gh=.125, depth=.135, shell='paint2', arm=(1.985, .80, .955), rr=.045):
    """Glass centre c, looking back; bowl-shaped housing in front of it (left side)."""
    c = np.array(c, float); o = []; P = rpoly([(-gw / 2, -gh / 2, rr), (gw / 2, -gh / 2, rr), (gw / 2, gh / 2, rr * .8), (-gw / 2, gh / 2, rr * .8)], rr, 3); P = ccw(P)
    rings = []
    for t, k in ((-.016, .97), (-.010, 1.0), (.25, 1.02), (.6, .93), (.88, .72), (1.0, .42)):
        q = P * [(gw + .034) / gw, (gh + .036) / gh] * k; rings.append([c + V3(t * depth if t > 0 else t, y + .012 * max(t, 0), z - .010 * max(t, 0)) for y, z in q])
    o.append(loft(rings, shell, caps=True, angle=60)); f = (c + V3(-.0165, 0, 0), (0, -1, 0), (0, 0, 1)); o.append(plate(P * [(gw + .022) / gw, (gh + .024) / gh], f, 0, 'black'))
    g = plate(P, (c + V3(-.0185, 0, 0), (0, -1, 0), (0, 0, 1)), 0, 'mirror', uvfit=True); g.node = node; o.append(g)
    a = np.array(arm); H = [(1, 0), (.7, 1), (-.7, 1), (-1, 0), (-.7, -1), (.7, -1)]
    o.append(loft([[a + V3(x * .062, 0, z * .024) for x, z in H], [a * .5 + (c + V3(.05, -.06, -.06)) * .5 + V3(x * .05, 0, z * .020 - .012) for x, z in H], [c + V3(.06 + x * .045, -.045, -.055 + z * .016) for x, z in H]], 'black')); return o

def handle(x, y, z, L=.19):
    """Bar handle over a dark recess (left side)."""
    p = [(x + L / 2, y - .004, z), (x + L / 2 - .02, y + .020, z + .001), (x, y + .030, z + .003), (x - L / 2 + .03, y + .024, z + .004), (x - L / 2, y - .002, z + .003)]
    s = [(.0, 1), (.8, .7), (1, 0), (.8, -.7), (0, -1), (-.6, 0)]
    return [tube(spline(p, 2), .0125, mat='paint2', sect=[(a * 1.0, b * .62) for a, b in s], up=(0, 0, 1), angle=70), plate(rpoly([(-.055, -.026), (.055, -.026), (.055, .026), (-.055, .026)], .024, 3), ((x + .01, y + .002, z), (-1, 0, 0), (0, 0, 1)), 0, 'black')]

def wiper(a, b, n, c=None, L=.5, mat='black'):
    """Arm from a to b, blade through b along c."""
    a, b, c, n = (np.array(q, float) for q in (a, b, c, n)); c = unit(c); o = [tube([a, a + n * .02, b + n * .012], [.009, .006, .004], 5, mat), cyl(a - n * .01, a + n * .016, .014, seg=8, mat=mat)]
    p = [b + c * L * t - n * (.012 * (2 * t) ** 2) * 0 for t in (-.5, 0, .5)]; o.append(tube([q + n * .004 for q in p], .0055, 4, 'rubber')); return o

ISL = dict(side=(0, -1.17, 2, .15, 408, 0, 0, 0), top=(0, -1.17, 1, 0., 280, 4, 565, 0), rear=(1, 0., 2, .16, 322, 1405, 565, 0), front=(1, 0., 2, .16, 322, 1728, 565, 0))
LV = dict(x0=.02, x1=2.31, z0=.235, z1=1.03, sc=640, sv=520)          # part of the doors that carries the lettering
FONT = '/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf'; WIDE = '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'; SERIF = '/usr/share/fonts/truetype/liberation/LiberationSerif-Bold.ttf'
BROWN = (70, 50, 38); VIOLET = (52, 44, 128)

def word(txt, font, size, col, squeeze=1., track=0, bold=0.):
    """Lettering as a picture with clean edges, cut to its own size."""
    from PIL import Image, ImageDraw, ImageFont
    k = 4; f = ImageFont.truetype(font, size * k); bw = int(size * k * bold); w = sum(f.getlength(c) + track * k for c in txt); L = Image.new('L', (int(w) + 40 * k, int(size * 1.6 * k)), 0); d = ImageDraw.Draw(L); x = 20 * k
    for c in txt: d.text((x, 10 * k), c, fill=255, font=f, stroke_width=bw); x += f.getlength(c) + track * k
    L = L.crop(L.getbbox()); L = L.resize((max(1, int(L.width / k * squeeze)), max(1, L.height // k)), Image.LANCZOS); im = Image.new('RGBA', L.size, col + (0,)); im.putalpha(L); return im

def fitword(txt, font, col, w, h, track=0, bold=0.):
    from PIL import Image
    im = word(txt, font, 200, col, 1., track, bold); return im.resize((int(w), int(h)), Image.LANCZOS)

def disc(n, num='12', col=VIOLET):
    from PIL import Image, ImageDraw
    k = 4; im = Image.new('RGBA', (n * k, n * k), (255, 255, 255, 0)); ImageDraw.Draw(im).ellipse([2, 2, n * k - 3, n * k - 3], fill=col + (255,)); im = im.resize((n, n), Image.LANCZOS); t = word(num, WIDE, int(n * .66), (255, 255, 255)); im.alpha_composite(t, ((n - t.width) // 2, (n - t.height) // 2)); return im

def livery_picture(ao):
    """2048 x 1024: left doors, right doors (own mirror-true lettering), number for the bumper, roof sign face. Occlusion of the body is multiplied in."""
    from PIL import Image
    W, H = 2048, 1024; sc = LV['sc']; sv = LV['sv']; w, h = int((LV['x1'] - LV['x0']) * sc), int((LV['z1'] - LV['z0']) * sv); im = Image.new('RGBA', (W, H), (255, 255, 255, 255))
    X = lambda x, left: int(((LV['x1'] - x) if left else (x - LV['x0'])) * sc); Z = lambda z: int((LV['z1'] - z) * sv)
    a, b = .500, .735; hh = int((b - a) * sv)
    for left, oy in ((True, 0), (False, 414)):
        L = Image.new('RGBA', (w, h), (255, 255, 255, 255))
        for t, x0, x1 in ((('DRIVING', 2.030, 1.165), ('TEST', 1.075, .590)) if left else (('DRIVING', .455, 1.065), ('TEST', 1.175, 1.60))):
            p, q = X(x0, left), X(x1, left)
            if not left: p, q = X({'DRIVING': .425, 'TEST': 1.175}[t], left), X({'DRIVING': 1.075, 'TEST': 1.69}[t], left)
            g = fitword(t, FONT, BROWN, q - p, hh, 14, .030); L.alpha_composite(g, (p, Z(b)))
        n, nv = int(.222 * sc), int(.222 * sv); d = disc(n * 2).resize((n, nv), Image.LANCZOS); L.alpha_composite(d, (X(1.66, left) - n // 2, Z(.842) - nv // 2))
        im.paste(L, (0, oy))
        # occlusion from the body picture
        k = ISL['side'][4]; H0 = ao.height; box_ = ((LV['x0'] + 1.17) * k, H0 - (LV['z1'] - .15) * k, (LV['x1'] + 1.17) * k, H0 - (LV['z0'] - .15) * k); s = ao.convert('L').resize((w, h), Image.BICUBIC, box=box_)
        if left: s = s.transpose(Image.FLIP_LEFT_RIGHT)
        A = np.asarray(im.crop((0, oy, w, oy + h)).convert('RGB'), float) * np.asarray(s, float)[..., None] / 255; im.paste(Image.fromarray(A.clip(0, 255).astype('u1')), (0, oy))
    n = 400; q = Image.new('RGBA', (n, n), (255, 255, 255, 255)); d = disc(n - 24); q.alpha_composite(d, (12, 12)); k = ISL['rear'][4]; H0 = ao.height; r = .14; zc = CZ
    s = ao.convert('L').crop((int(ISL['rear'][5]), int(H0 - (zc + r - .16) * k - 565), int(ISL['rear'][5] + r * k), int(H0 - (zc - r - .16) * k - 565))); hs = s.resize((n // 2, n), Image.BICUBIC); s = Image.new('L', (n, n)); s.paste(hs, (n // 2, 0)); s.paste(hs.transpose(Image.FLIP_LEFT_RIGHT), (0, 0))
    q = Image.fromarray((np.asarray(q.convert('RGB'), float) * np.asarray(s, float)[..., None] / 255).astype('u1')); im.paste(q, (1500, 0))
    # roof sign face, cream plastic
    sw, sh_ = 1180, 180; q = Image.new('RGBA', (sw, sh_), (238, 234, 214, 255)); t = fitword('DRIVING', SERIF, (22, 20, 20), 470, 92, 3); q.alpha_composite(t, (178, 44)); t = fitword('TEST', SERIF, (22, 20, 20), 290, 92, 3); q.alpha_composite(t, (706, 44))
    from PIL import ImageDraw
    d = ImageDraw.Draw(q)
    for x in (52, 1024): d.rectangle([x, 50, x + 104, 82], fill=(226, 172, 38)); d.rectangle([x, 98, x + 104, 132], fill=(36, 128, 62))
    im.paste(q.convert('RGB'), (0, 838)); im = im.convert('RGB'); im.save(os.path.join(OUT, 'car-livery.webp'), quality=88, method=6); print('car-livery.webp', os.path.getsize(os.path.join(OUT, 'car-livery.webp')) // 1024, 'KB')
CZ = .535

MATS['tail2'] = dict(kind='lamp', lamp='tail', color=(.85, .055, .04), rough=.25)
MATS['livery_p'] = dict(kind='paint', color=(.80, .81, .82), rough=.32, coat=1, map='car-livery.webp')
MATS['sign'] = dict(kind='lit', color=(1, 1, 1), rough=.35, map='car-livery.webp')
MATS['cream2'] = dict(kind='lit', color=(.84, .81, .67), rough=.35)
MATS['dome_r'] = dict(kind='lit', color=(.62, .012, .012), rough=.12); MATS['dome_y'] = dict(kind='lit', color=(.80, .42, .015), rough=.12); MATS['dome_g'] = dict(kind='lit', color=(.008, .21, .075), rough=.12)
MATS['white'] = dict(kind='lit', color=(.86, .87, .88), rough=.6)
MATS['paint']['color'] = MATS['paint2']['color'] = (.80, .81, .82)

def roof_sign(z=1.482, x=1.02):
    o = []; W0, W1, D0, D1 = .435, .372, .150, .095; zb, zt = z + .030, z + .172
    ring = lambda w, d, zz, r=.02: [(x + a, b, zz) for a, b in rpoly([(-d, -w), (d, -w), (d, w), (-d, w)], r, 2)]
    o.append(loft([ring(W0 + .018, D0 + .018, zb - .010), ring(W0 + .018, D0 + .018, zb + .002), ring(W0, D0, zb + .010), ring(W1, D1, zt - .012, .02), ring(W1 - .012, D1 - .012, zt, .015)], 'cream2', angle=35))
    for s in (1, -1):   # lettered faces in front and at the back
        t0, t1 = .10, .90; q = lambda t, w: V3(x + s * (D0 + (D1 - D0) * t + .0025), w, zb + .010 + (zt - zb - .022) * t); w0, w1 = W0 - .030, W1 - .020
        P = [q(t0, -s * -w0), q(t0, s * -w0), q(t1, s * -w1), q(t1, s * w1)]; P = [q(t0, -s * w0), q(t0, s * w0), q(t1, s * w1), q(t1, -s * w1)]
        k = 1180 / 2048; v0, v1 = 1 - (838 + 176) / 1024, 1 - (838 + 4) / 1024; g = Geo(P, [(0, 1, 2, 3)], 'sign', uv=[[(.002, v0), (k - .002, v0), (k - .030, v1), (.030, v1)]]); 
        o.append(face_dir(g, (s, 0, .3)))
    for y, m in ((.20, 'dome_g'), (0, 'dome_y'), (-.20, 'dome_r')): o += [orient(lathe([(0, .078), (.018, .074), (.033, .060), (.040, .038), (.041, .0), (.0, .0)], (x, y, zt), (0, 0, 1), 11, m, 50)), orient(lathe([(0, .006), (.046, .006), (.048, 0), (0, 0)], (x, y, zt), (0, 0, 1), 11, 'black', 40))]
    o += [box((x + a, b, z + .006), (.05, .16, .036), .006, 1, 'black') for a in (-.10, .10) for b in (-.33, .33)]
    return [g.on('roofsign') for g in o]

def text3d(txt, height, width, F, sh, centre, lift, mat='white', node='livery', step=None):
    """Real letters laid on a curved surface (rear window)."""
    cu = bpy.data.curves.new('t', 'FONT'); cu.body = txt; cu.font = bpy.data.fonts.load(FONT); cu.resolution_u = 2; ob = bpy.data.objects.new('t', cu); bpy.context.scene.collection.objects.link(ob); me = ob.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh(); me.calc_loop_triangles()
    V = np.array([v.co[:2] for v in me.vertices]); T = np.array([t.vertices[:] for t in me.loop_triangles]); lo, hi = V.min(0), V.max(0); V = (V - (lo + hi) / 2) / (hi - lo) * [width, height]; bpy.data.objects.remove(ob)
    P, N = sh.lift(F, [tuple(np.array(centre) + p) for p in V], 12); P = np.array([p + n * lift for p, n in zip(P, N)]); return Geo(P, T, mat, 180).on(node)

def build_car():
    sh = body_shell(); o = []; half = []; lines = []; liv = []
    S = lambda pts, r=.03, seg=4: rpoly(side(pts), r, seg)
    # ---------------- cuts
    arch = lambda cx, r: [(-(cx + r * math.cos(a)), RW + r * math.sin(a)) for a in np.linspace(-.42, math.pi + .42, 24)]
    for cx, t in ((FA, 'af'), (0., 'ar')): sh.knife(SIDE, arch(cx, AR) + [(-(cx - AR), -.1), (-(cx + AR), -.1)], t)
    dlo = S([(2.225, .972, .015), (1.585, 1.338, .16), (1.20, 1.392, .5), (.70, 1.394, .6), (.22, 1.342, .5), (-.06, 1.225, .3), (-.265, 1.085, .035), (-.12, 1.034, .10), (.5, .995, .5), (1.2, .978, .5)], .03, 3)
    sh.knife(SIDE, dlo, 'frame'); inn = offset(dlo, .017)
    def clip(P, lo, hi):
        def half_(P, s, k):
            r = []
            for i in range(len(P)):
                a, b = P[i], P[(i + 1) % len(P)]; da, db = s * (a[0] - k(a[1])), s * (b[0] - k(b[1]))
                if da >= 0: r.append(a)
                if da * db < 0: r.append(a + (b - a) * da / (da - db))
            return np.array(r)
        if lo is not None: P = half_(P, 1, lo)
        if hi is not None: P = half_(P, -1, hi)
        return P
    bp = lambda x0: (lambda z: -(x0 - .10 * (z - .98)))     # the middle pillar leans back a little
    fdoor = clip(inn, lambda z: -2.05, bp(1.195)); rdoor = clip(inn, bp(1.085), lambda z: -(.105 + .34 * (z - 1.02))); qtr = clip(inn, lambda z: -(.065 + .34 * (z - 1.02)), None)
    for P in (fdoor, rdoor, qtr): sh.knife(SIDE, P, 'pane', only=['frame'])
    wso = rpoly(on(WS, [(2.52, -.2, .985, 0), (2.52, .0, .982, 0), (2.48, .46, .980, .3), (2.375, .742, .966, .03), (1.60, .590, 1.402, .06), (1.65, .32, 1.43, .5), (1.67, -.2, 1.434, 0)]), .02, 4)
    cow = rpoly(on(WS, [(2.60, -.2, .984, 0), (2.60, 0, .984, 0), (2.57, .46, .972, .3), (2.44, .755, .950, .03), (2.35, .75, .97, .01), (2.45, .2, 1.0, .05), (2.45, -.2, 1.0, 0)]), .02, 5)
    sh.knife(WS, cow, 'cowl'); sh.knife(WS, wso, 'wframe'); wsi = offset(wso, .030); wsi[:, 0] = np.where(wso_ccw(wso)[:, 0] < -.1, -.2, wsi[:, 0]); sh.knife(WS, wsi, 'ws', only=['wframe'])
    rgo = rpoly(on(RG, [(-.735, -.2, 1.080, 0), (-.735, .30, 1.080, .3), (-.700, .665, 1.075, .05), (-.230, .512, 1.335, .07), (-.235, .28, 1.362, .3), (-.24, -.2, 1.366, 0)]), .03, 4)
    sh.knife(RG, rgo, 'rframe'); rgi = offset(rgo, .022); q = wso_ccw(rgo); rgi[:, 0] = np.where(q[:, 0] > .1, .2, rgi[:, 0]); sh.knife(RG, rgi, 'rg', only=['rframe'])
    hl = rpoly(on(HL, [(3.665, .462, .612, .01), (3.42, .725, .632, .2), (3.215, .840, .680, .05), (2.985, .890, .800, .012), (3.15, .825, .796, .1), (3.42, .67, .768, .3), (3.63, .455, .752, .01)]), .02, 5)
    sh.knife(HL, hl, 'headl')
    gr = rpoly([(-.2, .572, 0), (.425, .592, .02), (.462, .752, .01), (-.2, .757, 0)], .01, 3); sh.knife(FRONT, gr, 'grille')
    intake = rpoly([(-.2, .262, 0), (.55, .262, .02), (.60, .285, .015), (.43, .335, .06), (.33, .385, .05), (-.2, .395, 0)], .03, 4); sh.knife(FRONT, intake, 'intake')
    fogp = rpoly(on(HL, [(3.665, .50, .462, .012), (3.60, .59, .488, .04), (3.40, .775, .494, .03), (3.33, .835, .335, .015), (3.50, .70, .345, .04)]), .02, 4); sh.knife(HL, fogp, 'fogp')
    rl = rpoly(on(RL, [(-1.052, .335, .938, .015), (-1.02, .53, .982, .2), (-.90, .75, .990, .1), (-.74, .845, .968, .02), (-.71, .865, .905, .03), (-.85, .815, .822, .05), (-1.00, .62, .842, .15), (-1.05, .42, .905, .1)]), .02, 5); sh.knife(RL, rl, 'rlamp')
    pr = rpoly([(-.2, .728, 0), (.318, .728, .015), (.322, .862, .015), (-.2, .862, 0)], .02, 3) * [-1, 1]; sh.knife(REAR, pr, 'prec')
    dif = rpoly([(-.2, .21, 0), (.80, .21, 0), (.775, .335, .035), (.70, .372, .05), (-.2, .385, 0)], .02, 4) * [-1, 1]; sh.knife(REAR, dif, 'diff')
    sh.knife(RL, np.array([a[:2] for a in on(RL, [(-1.04, .585, .700), (-.90, .79, .703), (-.80, .85, .706), (-.80, .85, .729), (-.90, .79, .728), (-1.04, .585, .724)])]), 'refl', only=['paint'])
    sh.cut((0, 0, .212), (0, 0, 1)); sh.retag(lambda c: c[:, 2] < .212, 'black', only=['paint', 'diff'])
    # lettering: a copy of the door skin, a hair in front of it
    dp = side([(2.273, .247), (2.284, .45), (2.287, .65), (2.284, .80), (2.269, .90), (2.243, .945), (2.235, .955), (1.9, .950), (1.2, .957), (.5, .974), (.06, 1.003), (.045, .97), (.06, .92), (.14, .81), (.27, .70), (.39, .57), (.445, .43), (.465, .247)])
    sm = lambda P: [tuple(p) for p in spline(P, 5)]; dp = sm(dp[:6])[:-1] + dp[5:11] + sm(dp[11:]); sh.knife(SIDE, dp, 'door', only=['paint'])
    cp = [(.128 * math.cos(a), CZ + .128 * math.sin(a)) for a in np.linspace(math.pi / 2, math.pi * 1.5, 13)] + [(.2, CZ - .128), (.2, CZ + .128)]; sh.knife(REAR, cp, 'num', only=['paint'])
    d = sh.patch('door', False); W, H = 2048, 1024
    for sg in (1, -1):
        g = d.geo('livery_p', .0010); g = g if sg > 0 else g.mirrored(); Q = g.V[g.F]; u = (LV['x1'] - Q[..., 0]) if sg > 0 else (Q[..., 0] - LV['x0']); g.uv = np.stack([u * LV['sc'] / W, 1 - ((LV['z1'] - Q[..., 2]) * LV['sv'] + (0 if sg > 0 else 414)) / H], -1); liv.append(g.on('livery'))
    d = sh.patch('num', False)
    for sg in (1, -1): g = d.geo('livery_p', .0010); g = g if sg > 0 else g.mirrored(); Q = g.V[g.F]; g.uv = np.stack([(1700 - Q[..., 1] / .128 * 188) / W, 1 - (200 - (Q[..., 2] - CZ) / .128 * 188) / H], -1); liv.append(g.on('livery'))
    sh.tag[np.isin(sh.tag, ['door', 'num'])] = 'paint'
    # ---------------- painted skin
    half.append(sh.geo('paint')); o.append(sh.geo('black'))
    for cx, t in ((FA, 'af'), (0., 'ar')):
        sh.patch(t); a = np.linspace(-.35, math.pi + .35, 24); pt = [(-(cx + AR * math.cos(q)), RW + AR * math.sin(q)) for q in a]
        P, N = sh.lift(SIDE, pt); k = [i for i, p in enumerate(P) if p is not None and p[2] > .165]; r0 = [P[i] for i in k]; n = len(r0)
        ri = [p - V3(0, .024, 0) for p in r0]; half.append(face_to(Geo(np.array(r0 + ri), [(i, i + 1, n + i + 1, n + i) for i in range(n - 1)], 'paint', 60), (cx, .5, RW)))
        ro = [V3(cx + (AR + .014) * math.cos(a[i]), p[1] - .024, RW + (AR + .014) * math.sin(a[i])) for i, p in zip(k, r0)]; rb = [V3(q[0], .55, q[2]) for q in ro]
        o += [face_to(Geo(np.array(ro + rb), [(i, i + 1, n + i + 1, n + i) for i in range(n - 1)], 'under', 60), (cx, .6, RW)), face_to(Geo(np.array([V3(cx, .55, RW)] + rb), [(0, i + 1, i + 2) for i in range(n - 1)], 'under', 60), (cx, 9, RW))]
    f = sh.patch('frame'); o.append(f.geo('gloss')); p = sh.patch('pane'); q = p.moved(push=-.006); o += [p.wall(q, 'gloss', flip=True), q.geo('glass')]
    f = sh.patch('cowl'); q = f.moved(push=-.012); o += [f.wall(q, 'black', flip=True), q.geo('black')]
    o += [sh.patch('wframe').geo('gloss'), sh.patch('ws').geo('glass'), sh.patch('rframe').geo('gloss'), sh.patch('rg').geo('glass')]
    # thin bright line round the side windows
    dd = dlo[::2] if len(dlo) > 44 else dlo; P, N = sh.lift(SIDE, [tuple(p) for p in dd]); o.append(tube([p + n * .003 for p, n in zip(P, N)], .0045, 3, 'chrome', closed=True))
    # ---------------- head lamp: dark housing, two lenses, light bar below, amber outer corner
    p = sh.patch('headl'); o.append(p.geo('clear')); d = np.array([.80, .60, 0]); fl = p.moved((-.055, -.040, -.002)); o += [p.wall(fl, 'plastic', flip=True), fl.geo('gloss')]
    def unit_lamp(c, r, dr=(1, .22, -.02)):
        dr = unit(np.array(dr)); c = np.array(c); a = face_dir(lathe([(.012, -.030), (r * .55, -.024), (r * .85, -.010), (r, .008), (r + .005, .006)], c, dr, 12, 'chrome', 50), dr); return [a, face_dir(lathe([(0, .008), (r * .32, .004), (r * .55, -.008), (r * .60, -.022)], c, dr, 10, 'head', 60), dr)]
    def lay(F, pts, dep, n=3): P, N = sh.lift(F, [a[:2] for a in on(F, pts)]); return [q - d * dep for q in spline(P, n)]
    for (x, y, z), r in (((3.60, .50, .712), .036), ((3.47, .655, .722), .038)): c = lay(HL, [(x, y, z), (x - .01, y + .01, z)], .040, 1)[0]; o += unit_lamp(c, r)
    o.append(tube(lay(HL, [(3.655, .475, .662), (3.44, .715, .668), (3.27, .82, .690), (3.19, .845, .728), (3.13, .862, .772)], .014, 3), .0055, 5, 'chrome'))
    o.append(tube(lay(HL, [(3.655, .480, .638), (3.44, .72, .644), (3.29, .815, .664)], .018, 3), .0095, 5, 'head'))
    o.append(tube(lay(HL, [(3.20, .845, .705), (3.13, .863, .748), (3.055, .877, .785)], .018, 2), [.011, .013, .006], 5, 'left'))
    # ---------------- grille: dark mouth, bright bars that end at the lamps, plain round disc
    p = sh.patch('grille'); q = p.moved((-.045, 0, 0)); o += [p.wall(q, 'gloss', flip=True), q.geo('black')]
    def bar(y1, z0, z1, h, dep, mat, w=.006):
        P, N = sh.lift(FRONT, [(y1 * t, z0 + (z1 - z0) * t ** 2) for t in (0, .35, .7, 1)]); return tube([a - V3(dep, 0, 0) for a in P], 1, mat=mat, caps=False, up=(0, 0, 1), sect=[(w, -h), (w, h), (-w, h), (-w, -h)], angle=30)
    for z0, z1, y in ((.602, .612, .428), (.642, .650, .438), (.682, .688, .446), (.722, .727, .455)): o.append(bar(y, z0, z1, .0085, .010, 'chrome'))
    P, N = sh.lift(FRONT, [(y, .7585 - .004 * (y / .46) ** 2) for y in (0, .2, .35, .462)]); P2, N2 = sh.lift(HL, [a[:2] for a in on(HL, [(3.60, .50, .757), (3.42, .67, .772), (3.20, .80, .798), (3.02, .872, .803)])]); o.append(tube([a + V3(.001, 0, 0) for a in P] + P2, .0065, 5, 'chrome'))
    c = V3(sh.lift(FRONT, [(0, .668)])[0][0][0] - .004, 0, .668); o += [face_dir(lathe([(0, .012), (.046, .010), (.050, .006), (.050, -.01)], c, (1, 0, .06), 20, 'steel', 40), (1, 0, 0)), face_dir(lathe([(.050, -.01), (.050, .012), (.057, .013), (.060, .006), (.060, -.01)], c, (1, 0, .06), 20, 'chrome', 40), (1, 0, 0))]
    # lower openings
    p = sh.patch('intake'); q = p.moved((-.045, 0, 0)); g = q.geo('mesh'); w = g.V[g.F]; g.uv = np.stack([np.abs(w[..., 1]) * 1.4 + .02, (w[..., 2] - .25) * 1.5 + .015], -1); g.uv[..., 1] = g.uv[..., 1].clip(.01, .41); o += [p.wall(q, 'black', flip=True), g]
    o += [bar(.43, .305, .300, .006, .018, 'black', .012), bar(.37, .345, .342, .006, .018, 'black', .012)]
    P, N = sh.lift(FRONT, [(y, .258) for y in (0, .15, .30, .45, .60)]); P2, N2 = sh.lift(HL, [a[:2] for a in on(HL, [(3.50, .73, .268), (3.38, .815, .285)])]); o.append(tube([a + n * .004 for a, n in zip(P + P2, N + N2)], .006, 5, 'chrome'))
    p = sh.patch('fogp'); q = p.moved((-.040, -.028, 0)); o += [p.wall(q, 'gloss', flip=True), q.geo('black')]
    for z, a, b in ((.445, .62, .80), (.410, .67, .815), (.375, .70, .82)): o.append(tube(lay(HL, [(3.60 - (a - .59) * 1.0, a, z), ((3.60 - (a - .59) + 3.35) / 2, (a + b) / 2, z), (3.365, b, z)], .016, 1), .007, 4, 'grey' if z > .4 and z < .42 else 'plastic'))
    zp = .490; xp = sh.lift(FRONT, [(0, zp)])[0][0][0]; o += [box((xp + .004, 0, zp), (.014, .53, .118), .004, 1, 'black'), plate(rpoly([(-.255, -.052), (.255, -.052), (.255, .052), (-.255, .052)], .008, 2), ((xp + .0125, 0, zp), (0, 1, 0), (0, 0, 1)), .003, 'plate_f')]
    # ---------------- rear lamp
    p = sh.patch('rlamp'); o.append(p.geo('clear', .001)); q = p.moved((.020, -.015, 0)); o.append(p.wall(q, 'gloss', flip=True)); rest = Sub(q, sh); D = np.array([-.8, .6, 0])
    rest.knife(RL, np.array(on(RL, [(-1.03, .57, .83), (-.70, .90, .80), (-.70, .90, .862), (-1.03, .57, .880)])), 'low'); rest.knife(RL, np.array(on(RL, [(-1.03, .555, .7), (-1.022, .575, .7), (-1.022, .575, 1.1), (-1.03, .555, 1.1)])), 'gap')
    rest.knife(RL, np.array(on(RL, [(-.98, .655, .7), (-.6, .95, .7), (-.6, .95, 1.1), (-.98, .655, 1.1)])), 'amb', only=['low'])
    for m, mat in (('paint', 'tail'), ('low', 'reverse'), ('amb', 'left'), ('gap', 'gloss')): o.append(rest.geo(m, mat))
    lr = lambda pts, dep, n=2: [a - D * dep for a in spline([p for p in sh.lift(RL, [a[:2] for a in on(RL, pts)])[0]], n)]
    o.append(tube(lr([(-1.0, .60, .955), (-.92, .72, .962), (-.80, .815, .955)], .010), .0065, 4, 'tail2'))
    for a, b in ((.60, .68), (.70, .775)): xs = lambda y: -1.0 - (y - .60) * -.95; q = [(xs(a), a, .938), (xs(b), b, .936), (xs(b), b, .892), (xs(a), a, .895)]; o.append(tube(lr(q + q[:1], .010, 1), .0055, 4, 'tail2'))
    o.append(tube(lr([(-1.05, .37, .938), (-1.03, .47, .955), (-1.01, .555, .960)], .010), .005, 4, 'tail2'))
    # ---------------- boot lid panel, reflectors, diffuser, disc
    p = sh.patch('prec'); q = p.moved((.014, 0, 0)); o += [q.geo('black'), p.wall(q, 'black', flip=True)]; zq = .792; xq = sh.lift(REAR, [(0, zq)])[0][0][0]
    o += [plate(rpoly([(-.255, -.054), (.255, -.054), (.255, .054), (-.255, .054)], .008, 2), ((xq - .004, 0, zq), (0, -1, 0), unit(V3(.05, 0, 1))), .014, 'plate_r')]
    c = sh.lift(REAR, [(0, .985)])[0][0]; o += [face_dir(lathe([(0, .008), (.036, .007), (.040, .004), (.040, -.01)], c, (-1, 0, .1), 18, 'steel', 40), (-1, 0, 0)), face_dir(lathe([(.040, -.01), (.040, .009), (.046, .010), (.048, .004), (.048, -.01)], c, (-1, 0, .1), 18, 'chrome', 40), (-1, 0, 0))]
    o.append(sh.geo('refl', 'tail')); sh.patch('refl')
    p = sh.patch('diff'); q = p.moved((.030, 0, 0)); o += [p.wall(q, 'gloss', flip=True), q.geo('black')]
    P, N = sh.lift(REAR, [(-y, z) for y, z in ((0, .386), (.25, .383), (.5, .378), (.69, .372), (.762, .345), (.782, .270))]); P = [a + n * .006 for a, n in zip(P, N) if a is not None]; o.append(tube(P, .0065, 5, 'chrome'))
    P, N = sh.lift(REAR, [(-y, z) for y, z in ((.42, .262), (.56, .300), (.72, .300))]); o.append(tube([a + V3(.006, 0, 0) for a in P], .013, mat='chrome', sect=[(.5, 1), (.5, -1), (-.5, -1), (-.5, 1)], up=(0, 0, 1)))
    # ---------------- small parts
    ex = []; q = half[0]; cc = q.V[q.F].mean(1); nn = q.N.mean(1); k = (cc[:, 2] > 1.02) & (cc[:, 0] < 1.75) & (cc[:, 0] > -.60) & (nn[:, 2] < .93)     # dark lining behind the pillars
    if k.any(): u, inv = np.unique(q.F[k], return_inverse=True); g = Geo(q.V[u] - sh.normals(q.V[u]) * .012, inv.reshape(-1, 3), 'cloth', 60); ex += both(flipg(g))
    m = door_mirror((2.10, 1.0, 1.02), arm=(2.135, .855, .985), depth=.145, gh=.128); h = m[0]; b = Sub(Patch(None, *weld(h)), type('q', (), dict(A=None, T=None, AN=None, tree=None))); b.cut((0, 0, .982), (0, 0, 1)); b.retag(lambda c: c[:, 2] < .982, 'low'); ex += both(b.geo('paint', 'paint2'), b.geo('low', 'black'))
    ex += both(m[1:]); ex += both(tube(spline([(2.13, 1.121, 1.000), (2.18, 1.108, .998), (2.228, 1.05, .996), (2.236, .98, .996)], 2), .0055, 4, 'left'))
    for x in (1.33, .285): z = crease_z(x) - .022; P, N = sh.lift(SIDE, [(-x, z)]); h = handle(x, P[0][1] - .004, z, .20); h[1].mat = 'paint2'; ex += both(h)
    n = unit(V3(.472, 0, .882)); nr = unit(V3(-.493, 0, .870))
    def wipe(F, p0, p1, a, b, nn):
        P, N = sh.lift(F, [q[:2] for q in on(F, [p0, p1] + [a + (b - a) * t for t in (0, .33, .67, 1)])]); f = lambda i, h: P[i] + N[i] * h
        return [cyl(f(0, -.01), f(0, .018), .015, .012, 8, 'black'), tube([f(0, .014), (f(0, 0) + f(1, 0)) / 2 + nn * .024, f(1, .014)], [.010, .008, .005], 5, 'black'), tube([f(k, .006) for k in range(2, 6)], .0055, 4, 'rubber')]
    ex += wipe(WS, V3(2.545, .10, .985), V3(2.43, .36, 1.03), V3(2.47, .06, 1.015), V3(2.36, .64, 1.035), n); ex += wipe(WS, V3(2.52, -.56, .98), V3(2.45, -.26, 1.025), V3(2.39, -.52, 1.03), V3(2.47, -.0, 1.015), n)
    ex += [cyl((-.10, 0, zr(sh, -.10, 0) - .01), (-.13, 0, zr(sh, -.10, 0) + .055), .006, .003, 6, 'black'), cyl((-.10, 0, zr(sh, -.10, 0) - .01), (-.10, 0, zr(sh, -.10, 0) + .010), .020, .014, 8, 'black')]
    ex += interior(); sg_ = roof_sign(); ex.append(cyl((.86, -.47, zr(sh, .86, -.47) - .01), (.86, -.47, 1.72), .008, .006, 6, 'black').on('roofsign')); ex.append(cyl((.86, -.47, zr(sh, .86, -.47) - .01), (.86, -.47, zr(sh, .86, -.47) + .02), .018, seg=8, mat='black').on('roofsign'))
    liv.append(text3d('DRIVING TEST', .098, .98, RG, sh, (0, float(np.dot(V3(-.60, 0, 1.152), RG[1]))), .003))
    ex.append(pad((-.665, 0, 1.085), (.03, .24, .018), .004, 'tail'))
    # underside
    und = [(3.30, .66), (3.22, .72), (3.20, .55), (2.38, .55), (2.37, .81), (.42, .81), (.41, .55), (-.41, .55), (-.42, .74), (-.80, .62), (-1.0, .50)]; und = und + [(x, -y) for x, y in und[::-1]]
    ex.append(flipg(plate(und, ((0, 0, .19), (1, 0, 0), (0, 1, 0)), 0, 'under'))); ex += [box((1.4, 0, .175), (2.2, .12, .06), .02, 1, 'under'), cyl((0, -.7, RW), (0, .7, RW), .04, seg=6, mat='under'), cyl((FA, -.7, RW), (FA, .7, RW), .03, seg=6, mat='under'), box((3.0, 0, .30), (.6, 1.0, .20), 0, 1, 'under')]
    # wheels
    w = alloy_wheel(RW, .205, .212); piv = {}
    for nme, x, y in (('wheel_fl', FA, .79), ('wheel_fr', FA, -.79), ('wheel_rl', 0, .79), ('wheel_rr', 0, -.79)): ex += place_wheel(w, x, y, RW, nme, 11 if x else 40); piv[nme] = (x, y, RW)
    # ---------------- panel gaps
    def ln(frame, pts, w=.0042, n=8, smooth=True): P = spline(pts, n) if smooth else dens(pts); a, b = sh.lift(frame, [tuple(q) for q in P]); lines.append((a, b, w))
    sd = lambda pts: [(-x, z) for x, z in pts]
    ln(SIDE, sd([(2.275, .245), (2.285, .45), (2.288, .65), (2.285, .80), (2.270, .90), (2.235, .958)])); ln(SIDE, sd([(1.115, .245), (1.118, .5), (1.125, .75), (1.142, .975)])); ln(SIDE, sd([(.465, .245), (.445, .43), (.39, .57), (.27, .70), (.14, .81), (.06, .92), (.035, 1.018)]))
    ln(SIDE, sd([(2.275, .245), (1.5, .243), (.465, .245)]), smooth=False)
    ln(SIDE, sd([(2.205, .998), (1.9, 1.180), (1.58, 1.368), (1.45, 1.396), (1.20, 1.415), (.70, 1.417), (.22, 1.366), (.05, 1.31)]), .003)
    ln(HL, [a[:2] for a in on(HL, [(3.215, .842, .678), (3.165, .885, .660), (3.14, .895, .592)])]); ln(TOP, [(2.60, .748), (2.80, .735), (3.0, .705), (3.2, .635), (3.38, .52), (3.52, .37), (3.60, .2), (3.62, 0)]); ln(TOP, [(2.60, .748), (2.52, .762), (2.44, .765)])
    ln(REAR, [(0, .690), (-.35, .690), (-.545, .694), (-.575, .74), (-.595, .84)]); ln(RL, [a[:2] for a in on(RL, [(-1.02, .575, .690), (-.93, .77, .690), (-.75, .87, .688), (-.45, .90, .665), (-.275, .905, .598)])])
    ln(TOP, [(-.02, .600), (.5, .612), (1.0, .615), (1.52, .606)], .005)
    return half, sides(o), ex + sg_ + liv, lines, piv, sh

def wso_ccw(P): return ccw(P)
def dens(pts, n=14):
    P = np.array(pts, float); o = []
    for a, b in zip(P[:-1], P[1:]): o += [a + (b - a) * t for t in np.linspace(0, 1, n, endpoint=False)]
    return np.array(o + [P[-1]])
def flipg(g): g.F = g.F[:, ::-1]; g.N = -g.N[:, ::-1]; g.uv = g.uv[:, ::-1]; return g
def face_to(g, p):
    c = g.V[g.F].mean(1); return flipg(g) if (g.N.mean(1) * (np.array(p) - c)).sum() < 0 else g
def face_dir(g, d): return flipg(g) if (g.N.mean((0, 1)) @ np.array(d)) < 0 else g
def zr(sh, x, y):
    h = sh.tree.ray_cast(Vector((x, y, 3)), Vector((0, 0, -1))); return h[0].z
class Sub(Shell):
    """A cut-out patch that can be cut again."""
    def __init__(s, p, sh): s.A, s.T, s.AN, s.tree = sh.A, sh.T, sh.AN, sh.tree; s.V = p.V.copy(); s.F = p.F.copy(); s.tag = np.array(['paint'] * len(s.F), dtype=object); s.half = False; s.src = p
    def snap(s, V): return V
    def normals(s, V):
        t = BVHTree.FromPolygons(s.src.V.tolist(), s.src.F.tolist()); o = []
        for p in V: co, n, fi, d = t.find_nearest(p.tolist()); f = s.src.F[fi]; o.append(bary(np.array(co), *s.src.V[f]) @ s.src.N[f])
        return unit(np.array(o))

MATS['paint']['map'] = 'car-ao.webp'

def make(bake=True):
    from PIL import Image
    half, oth, ex, lines, piv, sh = build_car(); pm = PaintMap((2048, 1024), ISL); half = [pm.uv(g) for g in half]
    if bake: pm.bake(half, [half[0].mirrored()] + oth + [g for g in flat(ex) if g.node not in ('livery', 'roofsign')], 'car-ao.webp', lines)
    livery_picture(Image.open(os.path.join(OUT, 'car-ao.webp')))
    gr = gather(both(half) + oth + ex); return gr, ao_colors(gr, ()), piv

if __name__ == '__main__':
    import sys, pickle
    reset(); os.makedirs(OUT, exist_ok=True); detail_picture(); gr, shd, piv = make('nobake' not in sys.argv)
    write_glb(os.path.join(OUT, 'car.glb'), gr, shd, piv); pickle.dump((gr, shd, piv), open(WORK + '/car.pkl', 'wb'))
