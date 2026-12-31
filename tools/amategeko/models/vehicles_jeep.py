"""The 4x4 of the driving school: a five-door off-roader on a ladder frame, own design, no badge and no maker's name.
4.90 x 1.94 x 1.95 m (4.95 with the spare wheel), wheelbase 2.85, rear overhang 1.05, tyre radius .39.
    python vehicles_jeep.py [nobake] [notex]    writes jeep.glb and jeep-ao.webp; geometry is kept in JEEP_WORK
    python vehicles_jeep.py look [name ...]     check pictures into JEEP_WORK
The body is a distance field (see vehicles_traffic.py) that is meshed, reduced and cut; panel gaps are real grooves. The four wheels and the spare one share one mesh."""
import sys, pickle
from vehicles_lib import *
import vehicles_lib as VL
from vehicles_car import fr, on, HL, RL, face_to, face_dir, flipg, Sub, door_mirror, handle, roof_sign, text3d, zr, dens, sst
from vehicles_traffic import Field, Body, smax, smin, outline
import vehicles_big
JW = os.environ.get('JEEP_WORK', '/tmp/work/jeep'); os.makedirs(JW, exist_ok=True)
for k, v in dict(bar=dict(kind='lit', color=(.034, .036, .039), rough=.42, metal=.25), clad=dict(kind='lit', color=(.030, .031, .033), rough=.68), bed=dict(kind='lit', color=(.36, .37, .385), rough=.22, metal=.85),
                 rim=dict(kind='lit', color=(.44, .45, .46), rough=.36, metal=.5), rimd=dict(kind='lit', color=(.17, .175, .18), rough=.5, metal=.4), tail2=dict(kind='lamp', lamp='tail', color=(.80, .05, .035), rough=.25),
                 at=dict(kind='lit', color=(.021, .021, .022), rough=.88), wall=dict(kind='lit', color=(.027, .027, .028), rough=.8), trim=dict(kind='lit', color=(.19, .18, .165), rough=.9)).items(): MATS[k] = v
MATS['paint'].update(map='jeep-ao.webp', color=(.80, .81, .82)); MATS['paint2'].pop('map', None); MATS['paint2']['color'] = (.80, .81, .82); MATS['steel'].update(color=(.30, .31, .32), rough=.45, metal=.6)

WB, R, TW, TRK, AR = 2.85, .39, .25, .805, .468      # wheelbase, tyre radius and width, half track, arch radius
BELT = 1.215

# ---------------------------------------------------------------- body
def half_plan(p): q = rpoly(p, .1, 6); return Field(np.array([(x, y) for x, y in q] + [(x, -y) for x, y in q[::-1]]))
def field():
    lo = Field(rpoly([(3.48, .545, .05), (3.605, .60, .06), (3.632, .80, .5), (3.606, 1.075, .060), (3.05, 1.150, 1.2), (2.35, BELT - .012, .5), (1.2, BELT, .5), (-.835, BELT, .02), (-.872, .95, .4), (-.862, .545, .04), (-.6, .525, .05), (2.6, .525, .1)], .05, 6))
    gr = Field(rpoly([(2.235, 1.20, .05), (1.905, 1.845, .085), (1.35, 1.893, 1.2), (.4, 1.904, 1.5), (-.55, 1.885, .8), (-.800, 1.862, .070), (-.866, 1.20, .05), (-.85, 1.05, .03), (2.2, 1.05, .03)], .05, 6))
    pl = half_plan([(3.655, 0, 0), (3.645, .45, .6), (3.585, .815, .12), (3.47, .905, .10), (3.1, .918, .6), (1.0, .922, 2), (-.55, .918, .6), (-.822, .908, .055), (-.874, .855, .055), (-.880, 0, 0)])
    pg = half_plan([(2.60, 0, 0), (2.45, .85, .05), (1.0, .872, 2), (-.5, .868, .8), (-.815, .858, .05), (-.872, .800, .06), (-.880, 0, 0)])
    def f(P):
        x, y, z = P[:, 0], np.abs(P[:, 1]), P[:, 2]; y2 = y * y; m = sst(1.0, 1.8, x)
        ins = .034 * np.clip((.86 - z) / .33, 0, 1.2) ** 2 + .007 * np.clip((z - .95) / .25, 0, 1.4) ** 2 + .011 * sst(1.092, 1.118, z) - .006 * sst(.80, .84, z) * sst(1.116, 1.092, z)
        bon = (.030 * sst(.545, .475, y) + .010 * sst(.70, .84, y) * 0) * sst(2.2, 2.5, x) * sst(3.62, 3.35, x)
        low = smax(lo(x, z + .022 * y2 - bon), pl(x, y) + ins, .055)
        t = np.clip(z - 1.20, 0, None); up = smax(gr(x + y2 * (.075 * m - .012 * (1 - m)), z + .058 * y2), pg(x, y) + .105 * t + .07 * t * t, .105)
        return smin(low, up, .022)
    return f

def arch(cx, r, a0=0., n=26):
    """The opening is a little square, as on old off-roaders."""
    o = []
    for a in np.linspace(a0, math.pi - a0, n):
        c, s = math.cos(a), math.sin(a); k = r / (abs(c) ** 2.6 + abs(s) ** 2.6) ** (1 / 2.6); o.append((cx + k * c, R + k * s))
    return o

def stroke(P, w, closed=False):
    """A line with a width, as an outline."""
    P = np.array(P, float); P = P[np.r_[True, np.linalg.norm(np.diff(P, axis=0), axis=1) > 1e-5]]
    if closed: T = unit(np.roll(P, -1, 0) - np.roll(P, 1, 0))
    else: T = unit(np.vstack([P[1] - P[0], P[2:] - P[:-2], P[-1] - P[-2]]))
    n = np.stack([-T[:, 1], T[:, 0]], 1) * w / 2; return P + n, P - n

def bend(sh, F, pts, w, h, mat, base=-.002, n=6, sec=None, sm=True, ends=True):
    """A slim raised bead that lies on the skin."""
    P = spline(pts, n) if sm else np.array(pts, float); a, b = sh.lift(F, [tuple(p) for p in P]); k = [i for i, p in enumerate(a) if p is not None]; a = [a[i] for i in k]; b = [b[i] for i in k]; m = len(a); T = unit(np.vstack([a[1] - a[0]] + [a[i + 1] - a[i - 1] for i in range(1, m - 1)] + [a[-1] - a[-2]])); S = []
    for i in range(m):
        s = unit(np.cross(b[i], T[i])); e = (.15 if ends and i in (0, m - 1) else 1); S.append([a[i] + s * (x * w * (.6 + .4 * e)) + b[i] * (base + y * h * e) for x, y in sec or [(-.5, 0), (-.26, 1), (.26, 1), (.5, 0)]])
    g = loft(S, mat, caps=False, angle=70, closed=False); d = sum(b); return face_dir(g, d)

# ---------------------------------------------------------------- wheel: all-terrain tyre, plain eight-hole wheel
def wheel():
    """Round the y axis, outer side +y."""
    h = TW / 2; o = []; rim = .222; Rc = R - .0105; n = 30
    o.append(fix_out(lathe([(rim - .004, h * .70), (rim + .006, h * .86), (rim + .030, h * .97), (rim + .075, h * 1.0), (Rc - .030, h * .955), (Rc, h * .78), (Rc, -h * .78), (Rc - .030, -h * .955), (rim + .05, -h)], (0, 0, 0), (0, 1, 0), n, 'at', 50)))
    o.append(turn([(rim + .051, h * 1.0), (rim + .057, h * 1.020), (rim + .064, h * 1.0)], n, 'wall', angle=30))
    N = 24; blk = []
    def block(r0, r1, a0, a1, y0, y1, sk=0., ch=.0, top=None):
        """Tread block between two angles; sk skews it."""
        V = []
        for rr, e in ((r0, 0), (r1, .0022)):
            for a, y in ((a0 + e / R, y0 + e), (a1 - e / R, y0 + e), (a1 - e / R, y1 - e), (a0 + e / R, y1 - e)):
                q = a + sk * (y - (y0 + y1) / 2) / R; r = rr - (ch if (y > 0) == (y1 + y0 > 0) and abs(y) > h * .82 else 0); V.append((r * math.cos(q), y, r * math.sin(q)))
        g = Geo(V, [(4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)], 'at', 20); return orient_out(g)
    d = 2 * math.pi / N
    for i in range(N):
        a = i * d
        blk += [block(Rc - .003, R, a, a + d * .60, .008, .044, .55), block(Rc - .003, R, a + d * .5, a + d * 1.10, -.044, -.008, .55)]
        for s in (1, -1):
            b = a + (d * .25 if s > 0 else d * .72); y0, y1 = (.054, h * .80) if s > 0 else (-h * .80, -.054); blk.append(block(Rc - .003, R - .001, b, b + d * (.68 if i % 2 else .56), y0, y1, .25 * s))
            # shoulder lug that runs down onto the side wall
            if s < 0: continue
            q = []; w = d * (.62 if i % 2 else .46); e = Rc - (.040 if i % 2 else .026)
            for r, y in ((R - .001, h * .80), (R - .012, h * .955), (e, h * 1.004), (e - .003, h * .95)):
                for t in (b + .02 * d, b + .02 * d + w): q.append((r * math.cos(t), s * y, r * math.sin(t)))
            q += [((Rc - .02) * math.cos(t), s * h * .80, (Rc - .02) * math.sin(t)) for t in (b + .02 * d, b + .02 * d + w)]
            g = Geo(q, [(0, 1, 3, 2), (2, 3, 5, 4), (4, 5, 7, 6), (0, 2, 4, 6, 8), (1, 9, 7, 5, 3)], 'at', 20); c = g.V.mean(0) * [.96, .9, .96]
            f = g.V[g.F].mean(1) - c; k = (g.N.mean(1) * f).sum(1) < 0; g.F[k] = g.F[k][:, ::-1]; g.N[k] = -g.N[k][:, ::-1]; blk.append(g)
    o += blk
    # raised blank bars on the side wall, where a maker would write
    for a0 in (0.4, 0.4 + math.pi):
        for k in range(7):
            a, b = a0 + k * .085, a0 + k * .085 + .055; r0, r1 = rim + .080, rim + .102; y = h * 1.012; q = [(r * math.cos(t), y, r * math.sin(t)) for r, t in ((r0, a), (r0, b), (r1, b), (r1, a))]; o.append(face_dir(Geo(q, [(0, 1, 2, 3)], 'wall', 20), (0, 1, 0)))
    # rim: lip, well, disc with eight openings, hub
    o.append(turn([(rim - .036, h * .34), (rim - .022, h * .70), (rim - .004, h * .885), (rim + .007, h * .895), (rim + .011, h * .84)], n, 'rim', angle=42))
    o.append(turn([(rim - .030, h * .50), (rim - .036, -h * .55), (.05, -h * .55)], 24, 'under', inner=True)); o.append(turn([(.150, -.01), (.150, .012), (.06, .014)], 20, 'rimd'))
    yp = lambda r: np.interp(r, [0, .058, .078, .105, .150, .178, rim - .030], [.052, .052, .055, .070, .078, .068, .043]); S = 8; w = 2 * math.pi / S; M = 12
    for s in range(S):
        a = s * w; r0, r1, r2, r3 = .074, .118, .164, rim - .030; hole = []; outer = []
        for k in range(M):
            t = 2 * math.pi * (k + .5) / M; c_, s_ = math.cos(t), math.sin(t); hr = (abs(c_) ** 3 + abs(s_) ** 3) ** (-1 / 3); hole.append(((r1 + r2) / 2 + .0225 * hr * c_, .185 * hr * s_ * (1 + .12 * c_)))
            u = 1 / max(abs(c_), abs(s_)); outer.append(((r0 + r3) / 2 + (r3 - r0) / 2 * u * c_, w / 2 * u * s_))
        p3 = lambda r, t, dy=0.: (r * math.cos(a + t), yp(r) + dy, r * math.sin(a + t)); V = [p3(*q) for q in outer] + [p3(q[0] + .0042 * math.cos(2 * math.pi * (k + .5) / M), q[1] + .030 * math.sin(2 * math.pi * (k + .5) / M)) for k, q in enumerate(hole)] + [p3(*q, -.0035) for q in hole] + [p3(*q, -.022) for q in hole]; F = []
        for j in range(3): F += [(j * M + k, j * M + (k + 1) % M, (j + 1) * M + (k + 1) % M, (j + 1) * M + k) for k in range(M)]
        g = Geo(V, F, 'rim', 180); g.N = welded_normals(g, 40); o.append(face_dir(g, (0, 1, 0)))
    o.append(turn([(0, .068), (.036, .067), (.041, .062), (.042, .050), (.074, .050), (.080, .0545)], 20, 'rim', angle=30))
    for k in range(6): a = 2 * math.pi * (k + .5) / 6; c = V3(.058 * math.cos(a), .050, .058 * math.sin(a)); o.append(cyl(c, c + V3(0, .013, 0), .0085, seg=6, mat='steel'))
    return o

def orient_out(g):
    """Faces look away from the wheel's middle ring."""
    c = g.V.mean(0) * [.97, 1, .97]; f = g.V[g.F].mean(1) - c; k = (g.N.mean(1) * f).sum(1) < 0; g.F[k] = g.F[k][:, ::-1]; g.N[k] = -g.N[k][:, ::-1]; return g

# ---------------------------------------------------------------- inside
def interior():
    o = []; EY = .36
    def seat(x, y, w=.50):
        back = lambda a, b, c: (a - (c + .32) * .26 + .028 * (abs(b) > .16) * (a > 0), b * (1 - .20 * (c > .22)), c)
        r = [pad((x, y, .76), (.50, w, .15), .05, 'cloth', lambda a, b, c: (a, b, c + .02 * (abs(b) > .17) * (c > 0) + .03 * (a > .15) * (c > 0))), pad((x - .27, y, 1.10), (.13, w, .62), .05, 'cloth', back), box((x, y, .66), (.42, w * .8, .08), .01, 1, 'plastic')]
        return r + [pad((x - .405, y, 1.505), (.085, .26, .17), .035, 'cloth')] + [cyl((x - .385, y + s, 1.36), (x - .40, y + s, 1.45), .006, seg=5, mat='steel') for s in (-.06, .06)]
    o += seat(1.21, EY) + seat(1.21, -EY)
    o += [pad((.28, 0, .78), (.50, 1.36, .17), .05, 'cloth'), pad((-.03, 0, 1.10), (.14, 1.34, .60), .05, 'cloth', lambda a, b, c: (a - (c + .3) * .28, b * (1 - .06 * (c > .1)), c))] + [pad((-.17, y, 1.485), (.08, .25, .15), .03, 'cloth') for y in (EY + .04, -EY - .04)]
    sec = lambda y: [(2.17 - .16 * y * y, y, 1.222 - .03 * y * y), (1.98, y, 1.238 - .02 * y * y), (1.875, y, 1.215), (1.850, y, 1.17), (1.875, y, 1.00), (1.96, y, .90), (2.18, y, .88)]
    o.append(loft([sec(y) for y in (-.79, -.45, 0, .45, .79)], 'plastic')); o.append(pad((1.875, EY, 1.245), (.19, .36, .07), .03, 'plastic'))
    o += [box((1.846, 0, 1.10), (.02, .26, .12), .008, 1, 'black'), box((1.846, -.42, 1.12), (.02, .34, .012), 0, 1, 'grey')] + [box((1.846, y, 1.185), (.012, .11, .035), .006, 1, 'black') for y in (-.70, -.10, .10, .70)]
    Rm = rotm('y', -28); c = V3(1.735, EY, 1.155); t = [c + Rm @ V3(0, .190 * math.cos(a), .190 * math.sin(a)) for a in np.linspace(0, 2 * math.pi, 18, endpoint=False)]
    o += [tube(t, .0145, 5, 'rubber', closed=True), box((0, 0, 0), (.040, .13, .11), .02, 1, 'plastic').xf(Rm, c), box((0, 0, -.01), (.016, .35, .034), .006, 1, 'plastic').xf(Rm, c), box((0, 0, -.10), (.016, .045, .16), .006, 1, 'plastic').xf(Rm, c), cyl(c, c + V3(.22, 0, -.115), .032, seg=8, mat='plastic')]
    o += [box((1.42, 0, .74), (1.02, .20, .14), .03, 1, 'plastic'), cyl((1.66, .02, .80), (1.60, .03, 1.04), .008, seg=6, mat='steel'), cyl((1.60, .03, 1.03), (1.595, .03, 1.085), .024, .020, 8, 'black', .006), cyl((1.50, -.03, .80), (1.46, -.03, .95), .007, seg=6, mat='steel'), cyl((1.46, -.03, .94), (1.455, -.03, .985), .019, seg=8, mat='black', bevel=.005)]
    o += [box((.65, 0, .600), (2.95, 1.62, .03), 0, 1, 'under'), box((-.52, 0, .72), (.62, 1.5, .03), 0, 1, 'under')]
    o += both(box((1.63, .835, .92), (.98, .025, .56), .012, 1, 'trim'), box((.70, .835, .92), (.78, .025, .56), .012, 1, 'trim'), box((-.25, .835, 1.04), (1.02, .02, .34), 0, 1, 'trim'), pad((1.60, .80, 1.06), (.42, .06, .05), .015, 'plastic'), pad((.72, .80, 1.06), (.34, .06, .05), .015, 'plastic'))
    o.append(pad((1.885, 0, 1.70), (.03, .26, .075), .015, 'black')); o += [box((1.835, s * .37, 1.775), (.13, .42, .016), .006, 1, 'trim') for s in (1, -1)]
    return o

# ---------------------------------------------------------------- the whole car
class Other:
    """The right flank, seen from the right: points are found on the left half and mirrored."""
    def __init__(s, sh): s.sh = sh
    def lift(s, F, pts, far=6): P, N = s.sh.lift(SIDE, [(-a, b) for a, b in pts], far); m = np.array([1, -1, 1.]); return [None if p is None else p * m for p in P], [None if p is None else p * m for p in N]
RSIDE = ((1, 0, 0), (0, 0, 1))

def build():
    t0 = time.time(); sh = Body(field(), (-.96, 0, .44), (3.74, 1.0, 1.98), .0165); print('field', len(sh.T), round(time.time() - t0, 1), 's', sh.A.min(0).round(3), sh.A.max(0).round(3)); sh.low(1250)
    o = []; ex = []; liv = []; lines = []; sd = lambda pts: [(-p[0],) + tuple(p[1:]) for p in pts]; UP = V3(0, 0, 1)
    flank = lambda c: c[:, 1] > .45
    # ---------------- cuts: arches, windows
    for cx, t in ((WB, 'af'), (0., 'ar')): sh.knife(SIDE, sd(arch(cx, AR, -.35)) + [(-(cx - AR), -.1), (-(cx + AR), -.1)], t, region=flank)
    WZ0, WZ1 = 1.268, 1.752
    wins = [[(2.045, WZ0, .030), (1.802, WZ1 - .006, .055), (1.205, WZ1 + .004, .045), (1.205, WZ0, .045)], [(1.060, WZ0, .045), (1.060, WZ1 + .004, .045), (.365, WZ1 + .002, .045), (.365, WZ0, .045)], [(.215, WZ0, .045), (.215, WZ1 + .002, .045), (-.660, WZ1 - .012, .055), (-.690, WZ0, .055)]]
    for i, w in enumerate(wins): P = rpoly(sd(w), .04, 5); sh.knife(SIDE, P, 'frame', region=flank); sh.knife(SIDE, offset(P, .017), 'pane%d' % i, only=['frame'])
    wr_ = lambda c: c[:, 0] > 1.6; ws = rpoly([(-.2, 1.288, 0), (.2, 1.286, 0), (.742, 1.276, .05), (.672, 1.782, .06), (.2, 1.800, 0), (-.2, 1.801, 0)], .03, 5); sh.knife(FRONT, ws, 'wframe', region=wr_)
    w2 = offset(ws, .026); w2[:, 0] = np.where(ccw(ws)[:, 0] < -.1, -.2, w2[:, 0]); sh.knife(FRONT, w2, 'ws', only=['wframe'])
    rr_ = lambda c: c[:, 0] < -.5; rg = rpoly([(.2, 1.285, 0), (-.635, 1.285, .05), (-.600, 1.752, .06), (.2, 1.768, 0)], .03, 5); sh.knife(REAR, rg, 'rframe', region=rr_)
    w2 = offset(rg, .024); w2[:, 0] = np.where(ccw(rg)[:, 0] > .1, .2, w2[:, 0]); sh.knife(REAR, w2, 'rg', only=['rframe'])
    # front: dark mask with the lamps in it, corner signal
    mask = rpoly([(-.2, .772, 0), (.735, .772, .05), (.765, .80, .04), (.765, .985, .045), (.70, .996, .05), (-.2, 1.000, 0)], .04, 5); sh.knife(FRONT, mask, 'grille', region=lambda c: c[:, 0] > 3)
    sig = outline(sh, HL, [('f', .812, .852, .010), ('s', 3.468, .850, .022), ('s', 3.448, .940, .022), ('f', .812, .945, .010)], .02, 4); sh.knife(HL, sig, 'sig', only=['paint'])
    cowl = rpoly([(2.1945, -.2, 0), (2.318, -.2, 0), (2.318, .45, 0), (2.286, .660, .06), (2.222, .712, .035), (2.166, .700, .03), (2.180, .48, .3), (2.1945, .15, .3)], .03, 4); sh.knife(TOP, cowl, 'cowl', only=['paint'], region=lambda c: (c[:, 2] > 1.1) & (c[:, 2] < 1.5) & (c[:, 0] > 2.0))
    # ---------------- panel gaps: narrow grooves
    def groove(F, P, w=.0062, closed=False, region=None, line=True):
        a, b = stroke(P, w, closed); tags = ['paint', 'gap']
        if closed: sh.knife(F, a, '_t', only=tags, region=region); sh.knife(F, b, 'paint' if abs(area(a)) > abs(area(b)) else '_t', only=tags + ['_t'], region=region)
        else: sh.knife(F, np.vstack([a, b[::-1]]), 'gap', only=tags, region=region)
        p, n = sh.lift(F, [tuple(q) for q in dens(P, 4)])
        if line: lines.append((p, n, w))
    rnd = lambda pts, r=.05, seg=5: rpoly_open(pts, r, seg)
    door = rnd([(2.168, .50, 0), (2.168, .80, .5), (2.166, 1.165, .02), (2.107, 1.235, .03), (1.834, 1.772, .05), (1.75, 1.793, .3), (.60, 1.797, .3), (.285, 1.793, .045), (.285, 1.02, .20), (.545, .700, .22), (.565, .50, 0)])
    groove(SIDE, sd(door), region=flank); groove(SIDE, sd([(1.130, .50), (1.130, .8), (1.130, 1.2), (1.130, 1.5), (1.130, 1.794)]), region=flank); groove(SIDE, sd([(2.166, .562), (1.7, .560), (1.13, .559), (.561, .560)]), region=flank)
    bon = rnd([(3.590, 0, 0), (3.588, .30, .5), (3.565, .625, .055), (3.05, .668, .8), (2.335, .700, .030), (2.335, .45, .6), (2.342, 0, 0)]); groove(TOP, bon, region=lambda c: c[:, 2] > .98)
    groove(FRONT, [(.668, 1.030), (.690, 1.028), (.7, 1.028)], region=lambda c: c[:, 0] > 3.5, line=False) if 0 else None
    gate = rnd([(0, .628, 0), (-.700, .628, .05), (-.700, 1.22, .3), (-.668, 1.800, .06), (0, 1.814, 0)]); groove(REAR, gate, region=rr_)
    # sills and the lowest edge in dark stone-guard paint
    sh.cut((0, 0, .548), (0, 0, 1), only=['paint']); sh.retag(lambda c: c[:, 2] < .548, 'clad', only=['paint'])
    n = sh.normals(sh.V[sh.F].mean(1)); c = sh.V[sh.F].mean(1); sh.tag[(n[:, 2] < -.75) & np.isin(sh.tag, ['paint', 'clad', 'gap']) & (c[:, 2] < .60)] = 'under'
    # the cuts can go wrong when the skin is too coarse: nothing painted may be left inside the panes, and the area must be right
    seal(sh); c = sh.V[sh.F].mean(1); assert not ((sh.tag == 'paint') & (c[:, 0] < -.8) & (np.abs(c[:, 1]) < .56) & (c[:, 2] > 1.31) & (c[:, 2] < 1.72)).any(), 'rear window not clean'
    for t, want in (('rg', .27), ('ws', .36), ('pane0', .28), ('pane1', .29), ('pane2', .38), ('grille', .17)): q = sh.V[sh.F[sh.tag == t]]; a = np.linalg.norm(np.cross(q[:, 1] - q[:, 0], q[:, 2] - q[:, 0]), axis=1).sum() / 2; print('  cut', t, round(a, 3), '' if abs(a / want - 1) < .15 else 'CHECK')
    # ---------------- the skin
    half = [sh.geo('paint')]
    if (sh.tag == 'clad').any(): o.append(sh.geo('clad'))
    sh.patch('under')
    o.append(sh.patch('gap').geo('under'))
    for i in range(3): p = sh.patch('pane%d' % i); q = p.moved(push=-.009); o += [p.wall(q, 'gloss', flip=True), q.geo('glass')]
    p = sh.patch('frame'); o.append(p.geo('gloss')); o.append(sh.patch('wframe').geo('gloss')); p = sh.patch('ws'); o.append(p.geo('glass')); o.append(sh.patch('rframe').geo('gloss')); o.append(sh.patch('rg').geo('glass'))
    p = sh.patch('cowl'); q = p.moved((0, 0, -.007)); o += [p.wall(q, 'black', flip=True), q.geo('black')]
    for x in (2.285, 2.262, 2.239): o.append(bend(sh, TOP, [(x, .0), (x - .004, .3), (x - .014, .57)], .010, .006, 'black', -.007, 2, sm=True) if x else None)
    # thin rubber round the panes, the vent window bar in the front door
    for y0, y1 in (((1.800, WZ0 + .012), (1.800, WZ1 - .030)),): P, N = sh.lift(SIDE, [(-a, b) for a, b in (y0, ((y0[0] + y1[0]) / 2, (y0[1] + y1[1]) / 2), y1)]); o.append(tube([a - n * .003 for a, n in zip(P, N)], .010, 4, 'black', sect=[(1, -.8), (1, .8), (-1, .8), (-1, -.8)], up=(1, 0, 0), angle=30))
    # ---------------- wheel arches: opening, liner, wide flares
    for cx, t in ((WB, 'af'), (0., 'ar')):
        sh.patch(t); A = arch(cx, AR, .22, 22); B_ = arch(cx, AR + .078, .19, 22); ya = []; yb = []
        for pts, l in ((A, ya), (B_, yb)):
            P, N = sh.lift(SIDE, [(-x, max(z, .575)) for x, z in pts]); last = .9
            for p in P: last = p[1] if p is not None else last; l.append(last)
        m = len(A); S = []
        for i in range(m):
            a, b = np.array(A[i]), np.array(B_[i]); e = min(i, m - 1 - i); out = .970 - .012 * (e == 0); g = lambda k, y: V3(a[0] + (b[0] - a[0]) * k, y, a[1] + (b[1] - a[1]) * k)
            S.append([g(.0, ya[i] - .06), g(.0, out - .006), g(.07, out), g(.55, out - .012), g(.96, yb[i] + .010), g(1.0, yb[i] + .006), g(1.0, yb[i] - .004)])
        f = loft(S, 'clad', caps=True, angle=32, closed=False); c = V3(cx, .7, R + .1); F_ = f.V[f.F].mean(1); fl = face_to_side(f); o.append(fl)
        rb = [V3(x, .50, z) for x, z in A]; ra = [V3(x, ya[i] - .05, z) for i, (x, z) in enumerate(A)]; ra = [ra[0] * [1, 1, 0] + V3(0, 0, .45)] + ra + [ra[-1] * [1, 1, 0] + V3(0, 0, .45)]; rb = [rb[0] * [1, 1, 0] + V3(0, 0, .45)] + rb + [rb[-1] * [1, 1, 0] + V3(0, 0, .45)]; k = len(ra)
        o += [face_to(Geo(np.array(ra + rb), [(i, i + 1, k + i + 1, k + i) for i in range(k - 1)], 'under', 60), (cx, .6, R)), face_to(Geo(np.array([V3(cx, .50, R)] + rb), [(0, i + 1, i + 2) for i in range(k - 1)], 'under', 60), (cx, 9, R))]
        o.append(box((cx - AR - .035, .835, .40), (.012, .235, .30), .004, 1, 'rubber'))                      # mud flap
    # ---------------- front mask
    p = sh.patch('grille'); q = p.moved((-.085, 0, 0)); o += [p.wall(q, 'gloss', flip=True), q.geo('black')]
    fx = lambda y, z: sh.at('f', y, z)[0][0]
    P, N = sh.lift(FRONT, [tuple(a) for a in even(np.vstack([ccw(mask), ccw(mask)[:1]]), .07) if a[0] > -1e-6]); Q = [a + V3(.001, 0, 0) for a in P if a is not None]; Q = [Q[0] * [1, 0, 1]] + Q + [Q[-1] * [1, 0, 1]]; o.append(tube(Q, .0075, 4, 'black', caps=False))
    for z in (.842, .894, .946):
        S = []
        for y in (-.522, -.35, -.18, 0, .18, .35, .522): x = fx(y, .894) - .016; S.append([(x - .030, y, z - .010), (x - .004, y, z - .015), (x, y, z - .010), (x, y, z + .010), (x - .004, y, z + .013), (x - .030, y, z + .008)])
        ex.append(orient(loft(S, 'paint2', angle=35)))
    for y in (.17, .345): o.append(box((fx(y, .894) - .060, y, .894), (.045, .010, .215), 0, 1, 'black'))
    LY, LZ = .632, .894; lx = fx(LY, LZ) - .012; D = unit(V3(1, .04, 0)); c = V3(lx, LY, LZ); L_ = lambda p, seg, m, a=50: face_dir(lathe(p, c, D, seg, m, a), D)
    # round lamp: painted bezel, chrome ring, deep bowl, inner lens, bulb shield, domed glass
    u_ = unit(V3(-D[1], D[0], 0)); sq = []
    for a in np.linspace(0, 2 * math.pi, 28, endpoint=False): k = (abs(math.cos(a) / .117) ** 5 + abs(math.sin(a) / .106) ** 5) ** -.2; sq.append((math.cos(a), math.sin(a), k))
    ring = lambda f, h: [c + D * h + u_ * (a * f(k)) + UP * (b * f(k)) for a, b, k in sq]; o.append(face_dir(loft([ring(lambda k: k, -.080), ring(lambda k: k - .001, -.012), ring(lambda k: k - .006, -.007), ring(lambda k: .097, -.007)], 'bar', caps=False, angle=30), D))
    o += [L_([(.089, -.03), (.090, .006), (.094, .010), (.100, .008), (.103, -.002), (.103, -.024)], 28, 'chrome', 40), L_([(.056, -.040), (.066, -.030), (.079, -.013), (.0885, .002)], 24, 'chrome', 60), L_([(.021, -.064), (.040, -.055), (.057, -.039)], 24, 'head', 60), L_([(0, -.026), (.011, -.028), (.019, -.034), (.021, -.064)], 12, 'chrome', 60), L_([(0, .020), (.032, .0185), (.062, .012), (.0885, -.001)], 24, 'clear', 60)]
    p = sh.patch('sig'); s_ = Sub(p, sh); c_ = np.array(sig).mean(0); inn = (np.array(sig) - c_) * [.88, .82] + c_; s_.knife(HL, inn, 'lens'); q = s_.patch('lens'); w = q.moved(push=.006); o += [s_.geo('paint', 'black'), q.wall(w, 'left', 30), w.geo('left')]
        # fuel flap, left side only; repeater behind the front arch
    P, N = sh.at('s', -.50, 1.035); T = unit(V3(0, -N[2], N[1])); T = T if T[2] > 0 else -T; q = np.array([(-.075, -.05), (.075, -.05), (.075, .05), (-.075, .05)]); ex += [plate(rpoly(q * 1.05, .022, 3), (P + N * .0012, (-1, 0, 0), T), 0, 'under'), plate(rpoly(q * .985, .020, 3), (P + N * .0026, (-1, 0, 0), T), .002, 'paint2', .0015)]; ex[-1].left = ex[-2].left = True
    P, N = sh.at('s', 2.262, 1.045); o += [plate(rpoly([(-.034, -.013), (.034, -.013), (.034, .013), (-.034, .013)], .012, 3), (P + N * .004, (-1, 0, 0), UP), .006, 'black', .002), plate(rpoly([(-.028, -.009), (.028, -.009), (.028, .009), (-.028, .009)], .0085, 3), (P + N * .009, (-1, 0, 0), UP), .005, 'left', .003)]
    # ---------------- steel front bumper, tow shackles, plate, fog lamps, guard below
    ys = (0, .30, .56, .70, .86, .945); xs = (3.822, 3.822, 3.818, 3.806, 3.742, 3.650); z0s = (.485, .485, .488, .505, .545, .565); S = []
    prof = lambda x, z0, z1, xb: [(xb, z0), (x - .022, z0), (x - .002, z0 + .020), (x, z0 + .030), (x, z1 - .032), (x - .003, z1 - .022), (x - .026, z1), (xb, z1)]
    for y, x, z0 in zip(ys, xs, z0s): S.append([(a, y, b) for a, b in prof(x, z0, .705, min(3.56, x - .1))])
    S = [[(a, -b, d) for a, b, d in s] for s in S[:0:-1]] + S; ex.append(orient(loft(S, 'bar', angle=28)))
    ex.append(tube([(3.775, -.42, .700), (3.775, -.42, .775), (3.772, -.36, .812), (3.772, 0, .815), (3.772, .36, .812), (3.775, .42, .775), (3.775, .42, .700)], .017, 8, 'bar')) if 0 else None
    for y in (.385,):
        o.append(box((3.826, y, .545), (.030, .030, .070), .006, 1, 'steel')); o.append(tube([V3(3.8385, y + .034 * math.cos(a), .512 + .044 * math.sin(a)) for a in np.linspace(math.radians(140), math.radians(400), 9)], .0095, 6, 'steel')); o.append(cyl((3.8385, y - .046, .546), (3.8385, y + .046, .546), .010, seg=8, mat='steel'))
    c = V3(3.820, .625, .600); L_ = lambda p, seg, m, a=50: face_dir(lathe(p, c, (1, .06, 0), seg, m, a), (1, 0, 0)); o += [L_([(.044, .001), (.049, .013), (.054, .012), (.059, .002), (.060, -.02)], 20, 'black', 40), L_([(0, .004), (.020, .0035), (.036, .001)], 14, 'fog', 60), L_([(.034, .001), (.0465, .010)], 16, 'chrome', 60)]
    ex += [box((3.822, 0, .598), (.014, .545, .128), .004, 1, 'black'), plate(rpoly([(-.255, -.052), (.255, -.052), (.255, .052), (-.255, .052)], .008, 2), ((3.8295, 0, .598), (0, 1, 0), UP), .003, 'plate_f')]
    ex.append(orient(loft([[(3.72, y * .86, .490), (3.70, y * .86, .478), (3.40, y, .37), (3.41, y, .385)] for y in (-.42, .42)], 'steel', angle=30)))
    # ---------------- rear: bumper with a step, lamps, gate furniture, spare wheel
    ys = (0, .40, .62, .80, .905, .945); xs = (-1.043, -1.043, -1.039, -1.023, -.968, -.86); S = [[(a, y, b) for a, b in [(-.72, .485), (x + .020, .485), (x + .002, .503), (x, .515), (x, .630), (x + .004, .642), (x + .018, .652), (-.72, .652)]] for y, x in zip(ys, xs)]; S = [[(a, -b, d) for a, b, d in s] for s in S[:0:-1]] + S; ex.append(orient(loft(S, 'bar', angle=28)))
    for y0, y1 in ((.34, .80),): o.append(box((-.955, (y0 + y1) / 2, .655), (.085, y1 - y0, .008), .003, 1, 'rubber')); o += [box((-.955 + k, (y0 + y1) / 2, .661), (.010, y1 - y0 - .02, .006), 0, 1, 'rubber') for k in (-.027, 0, .027)]
    ex += [box((-1.0428, 0, .568), (.012, .545, .126), .003, 1, 'black'), plate(rpoly([(-.255, -.052), (.255, -.052), (.255, .052), (-.255, .052)], .008, 2), ((-1.0470, 0, .568), (0, -1, 0), UP), .003, 'plate_r')]
    ex += [box((-.96, 0, .455), (.17, .07, .06), .008, 1, 'bar'), cyl((-1.022, 0, .46), (-1.022, 0, .515), .010, seg=8, mat='steel')] if 0 else [box((-.93, 0, .455), (.20, .075, .065), .008, 1, 'bar')]
    o.append(plate(rpoly([(-.045, -.017), (.045, -.017), (.045, .017), (-.045, .017)], .006, 2), ((-1.035, .72, .600), unit(V3(-.09, -1, 0)), UP), .008, 'tail2', .002))
    zc, hh, yc = .985, .165, .787; x = sh.at('r', yc, zc)[0][0]; bw = .048
    o.append(plate(rpoly([(-bw - .009, -hh - .010), (bw + .009, -hh - .010), (bw + .009, hh + .010), (-bw - .009, hh + .010)], .018, 4), ((x - .014, yc, zc), (0, -1, 0), UP), .030, 'black', .004))
    for a, b, m in ((.036, hh, 'tail'), (-.062, .030, 'left'), (-hh, -.068, 'reverse')):
        o.append(plate(rpoly([(-bw, a), (bw, a), (bw, b), (-bw, b)], .012, 3), ((x - .034, yc, zc), (0, -1, 0), UP), .020, m, .006, seg=2)); 
    for z in (.050, .075, .100, .125): o.append(box((x - .0400, yc, zc + z), (.003, .076, .006), 0, 1, 'tail2'))
    for z in (-.045, -.015, .013): o.append(box((x - .0400, yc, zc + z), (.003, .076, .004), 0, 1, 'left'))
    # hinges, handle and wiper on the gate; bracket of the spare wheel
    for z in (.80, 1.17): X = sh.at('r', .70, z)[0][0]; ex += [box((X - .008, -.665, z), (.024, .13, .042), .006, 1, 'paint2'), cyl((X - .016, -.712, z - .032), (X - .016, -.712, z + .032), .012, seg=8, mat='black')]
    X = sh.at('r', .60, .93)[0][0]; ex += [plate(rpoly([(-.062, -.030), (.062, -.030), (.062, .030), (-.062, .030)], .014, 3), ((X - .004, .585, .93), (0, -1, 0), UP), .012, 'black', .003), box((X - .020, .585, .936), (.016, .105, .022), .007, 2, 'bar')]; ex[-1].left = ex[-2].left = True
    ex += [box((-.880, SPY, SPZ), (.05, .20, .20), .01, 1, 'bar'), cyl((-.89, SPY, SPZ), (-.965, SPY, SPZ), .06, seg=12, mat='bar')] + [box((-.876, SPY, SPZ + s * .16), (.03, .06, .20), .006, 1, 'bar') for s in (1, -1)]
    P0, N0 = sh.at('r', .02, 1.785); ex.append(box(P0 + V3(-.010, 0, 0), (.030, .30, .022), .006, 1, 'black')); ex.append(box(P0 + V3(-.0255, 0, 0), (.004, .27, .013), 0, 1, 'tail'))
    P = [sh.at('r', y, z) for y, z in ((.30, 1.262), (.26, 1.325), (.03, 1.326), (.26, 1.330), (.50, 1.334))]; f = lambda i, h: P[i][0] + P[i][1] * h; ex += [cyl(f(0, -.005), f(0, .022), .014, seg=8, mat='black'), tube([f(0, .018), f(1, .014)], [.008, .005], 5, 'black'), tube([f(2, .008), f(3, .008), f(4, .008)], .0055, 4, 'rubber')]
    # ---------------- roof: gutters, ribs, rails
    P, N = sh.lift(SIDE, [(-x, z) for x, z in [(2.095, 1.300), (1.995, 1.500), (1.893, 1.700), (1.848, 1.782), (1.79, 1.812), (1.66, 1.820), (1.2, 1.825), (.5, 1.827), (-.2, 1.822), (-.70, 1.812), (-.775, 1.795)]]); q = spline([a + n * .004 for a, n in zip(P, N) if a is not None], 3)
    o.append(tube(q, 1, mat='paint2', sect=[(.013, -.008), (.016, .004), (.012, .013), (.006, .013), (.006, -.001), (-.010, -.001), (-.010, -.008)] if 0 else [(.006, -.012), (.009, .010), (-.004, .012), (-.008, -.012)], up=(0, 1, 0), angle=40))
    for y in (0, .155, .31, .465): o.append(bend(sh, TOP, [(1.58, y), (.8, y), (.1, y), (-.66, y)], .060, .0075, 'paint2', -.0012, 2)) if y else ex.append(bend(sh, TOP, [(1.58, y), (.8, y), (.1, y), (-.66, y)], .060, .0075, 'paint2', -.0012, 2))
    yr = .640; rz = lambda x: zr(sh, x, yr); X = [1.50, 1.46, 1.40, .95, .42, -.12, -.60, -.66, -.70]; top = 1.9348; Z = [rz(1.50) + .012, top - .022, top, top + .002, top + .003, top + .002, top, top - .022, rz(-.70) + .012]
    o.append(tube(spline([(a, yr, b) for a, b in zip(X, Z)], 2), .0125, 6, 'bar', up=(0, 1, 0)))
    for x in (1.495, .95, .15, -.695): z = rz(x); o.append(box((x, yr, z + .006), (.075, .044, .022), .007, 1, 'bar')); o.append(box((x, yr, (z + top) / 2), (.030, .018, top - z), .004, 1, 'bar')) if -.6 < x < 1.4 else None
    # ---------------- snorkel on the right wing and pillar
    pth = [(2.52, -.900, 1.060), (2.42, -.938, 1.085), (2.325, -.948, 1.135), (2.225, -.938, 1.235), (2.105, -.915, 1.400), (1.985, -.890, 1.625), (1.900, -.868, 1.785), (1.872, -.860, 1.845)]
    ex.append(tube(spline(pth, 3), 1, mat='clad', sect=[(a * .030, b * .034) for a, b in rpoly([(-1, -1), (1, -1), (1, 1), (-1, 1)], .55, 1)], up=(0, 1, 0), angle=50))
    ex.append(box((1.893, -.860, 1.880), (.150, .082, .105), .022, 2, 'clad', taper=lambda v: (v.x, v.y, v.z + .012 * (v.x > 0)))); ex += [box((1.9695, -.860, 1.862 + k * .018), (.006, .060, .007), 0, 1, 'black') for k in range(4)]
    P, N = sh.at('s', 2.49, 1.06); m = V3(1, -1, 1); ex.append(plate(rpoly([(-.12, -.055), (.12, -.055), (.12, .045), (-.10, .055)], .03, 4), (P * m - V3(0, .002, 0), (1, 0, 0), UP), .03, 'clad', .008, seg=2))
    for z, x in ((1.47, 2.045), (1.70, 1.925)): P, N = sh.at('s', x - .02, z); ex.append(box((x - .005, -(P[1] + .010), z), (.020, .045, .035), .004, 1, 'black'))
    # ---------------- flank: running board, handles, mirrors, hinges
    S = [[(x, .800, .425), (x, .940 - e, .425), (x, .952 - e, .435), (x, .952 - e, .462), (x, .944 - e, .470), (x, .800, .470)] for x, e in ((.545, .05), (.60, 0), (1.45, 0), (2.27, 0), (2.325, .05))]; o.append(orient(loft(S, 'bar', angle=30))); o.append(box((1.435, .885, .4725), (1.60, .085, .007), .002, 1, 'rubber')); o += [box((1.435, y, .478), (1.56, .008, .005), 0, 1, 'rubber') for y in (.860, .885, .910)]
    o.append(box((1.435, .800, .500), (1.80, .10, .10), .012, 1, 'under'))
    for x in (.75, 1.43, 2.12): o.append(box((x, .70, .455), (.05, .26, .035), 0, 1, 'under'))
    for x in (1.275, .435): P, N = sh.at('s', x, 1.150); h = handle(x, P[1] - .002, 1.150, .185); h[0].mat = 'black'; h[1].mat = 'black'; o += h
    P, N = sh.at('s', 1.275, 1.095); o.append(face_dir(lathe([(0, .004), (.010, .003), (.012, 0)], P, N, 10, 'steel', 40), N))
    for x, zs in ((2.182, (.80, 1.13)), (1.146, (.80, 1.13))):
        for z in zs: P, N = sh.at('s', x, z); o.append(cyl(P + V3(0, .004, -.028), P + V3(0, .004, .028), .0095, seg=8, mat='paint2', bevel=.002)); o.append(box(P + V3(-.024 if x > 2 else -.024, .001, 0), (.040, .010, .044), .003, 1, 'paint2'))
    m = door_mirror((1.985, 1.055, 1.385), arm=(2.060, .860, 1.300), gw=.165, gh=.225, depth=.105, rr=.035, shell='clad'); o += m
    # side moulding between the arches, a low rubbing strip
    o.append(bend(sh, SIDE, sd([(2.140, .760), (1.7, .760), (1.150, .760)]), .044, .010, 'clad', -.001, 2, [(-.5, 0), (-.40, 1), (.40, 1), (.5, 0)], ends=False)); o.append(bend(sh, SIDE, sd([(1.112, .760), (.86, .760), (.53, .760)]), .044, .010, 'clad', -.001, 2, [(-.5, 0), (-.40, 1), (.40, 1), (.5, 0)], ends=False))
    # wipers and washers, aerial
    def wipe(a, b, y1, y2, zb):
        P = [sh.at('f', *q) for q in (a, b)] + [sh.at('f', y1 + (y2 - y1) * t, zb + .006 * t) for t in (0, .33, .67, 1)]; f = lambda i, h: P[i][0] + P[i][1] * h; return [cyl(f(0, -.01), f(0, .020), .014, .011, 8, 'black'), tube([f(0, .016), (f(0, 0) + f(1, 0)) / 2 + P[1][1] * .026, f(1, .015)], [.009, .007, .005], 5, 'black'), tube([f(k, .013) for k in (2, 3, 4, 5)], .0045, 4, 'black'), tube([f(k, .005) for k in (2, 3, 4, 5)], .004, 4, 'rubber')]
    ex += wipe((.10, 1.262), (.38, 1.322), .13, .64, 1.322); ex += wipe((-.55, 1.260), (-.26, 1.322), -.52, -.02, 1.322)
    for y in (.22,): z = zr(sh, 2.44, y); o.append(box((2.44, y, z + .004), (.024, .030, .012), .004, 1, 'black'))
    z = zr(sh, 2.52, .80); ex += [cyl((2.52, .80, z - .01), (2.52, .80, z + .018), .014, .010, 8, 'black'), cyl((2.52, .80, z), (2.44, .80, z + .62), .0032, .0018, 5, 'black')]
    # bonnet catches, plain
    # ---------------- lining behind the posts and under the roof
    sh.low(420)
    for w in wins: sh.knife(SIDE, rpoly(sd(w), .04, 2), 'x', region=flank)
    sh.knife(FRONT, rpoly([tuple(a) + (.05,) if a[0] > 0 else tuple(a) + (0,) for a in ((-.2, 1.276), (.742, 1.276), (.672, 1.79), (-.2, 1.80))], .05, 2), 'x', region=wr_); sh.knife(REAR, rpoly([(.2, 1.285, 0), (-.635, 1.285, .05), (-.600, 1.755, .06), (.2, 1.768, 0)], .03, 2), 'x', region=rr_)
    sh.retag(lambda c: (c[:, 2] < 1.235) | (c[:, 0] > 2.2), 'x'); q = sh.patch('paint'); o.append(flipg(Geo(q.V - q.N * .020, q.F, 'trim', 60)))
    ex += interior()
    # ---------------- frame, axles, tank
    ex.append(flipg(plate([(3.55, .50), (2.40, .50), (2.38, .84), (.47, .84), (.46, .50), (-.46, .50), (-.47, .80), (-.80, .80), (-.80, -.80), (-.47, -.80), (-.46, -.50), (.46, -.50), (.47, -.84), (2.38, -.84), (2.40, -.50), (3.55, -.50)], ((0, 0, .540), (1, 0, 0), (0, 1, 0)), 0, 'under')))
    o += [box((1.40, .43, .475), (4.60, .070, .110), .008, 1, 'under')]; ex += [box((x, 0, .475), (.07, .84, .07), 0, 1, 'under') for x in (-.70, .62, 1.55, 2.30)]
    for cx, y in ((0, 0.), (WB, .14)): ex += [cyl((cx, -.72, R), (cx, .72, R), .042, seg=10, mat='under'), lathe([(0, -.12), (.07, -.11), (.125, -.05), (.13, .03), (.08, .12), (0, .13)], (cx, y, R), (1, 0, 0), 12, 'under', 50)]
    o += [cyl((.06, .56, .36), (.09, .55, .62), .022, seg=8, mat='under'), cyl((WB + .05, .56, .36), (WB + .07, .55, .62), .022, seg=8, mat='under')]
    ex += [box((1.55, .02, .44), (.95, .30, .17), .03, 1, 'under'), box((-.62, .02, .46), (.42, .74, .16), .03, 1, 'under'), cyl((.95, .12, .42), (.12, .02, .40), .030, seg=8, mat='under'), cyl((1.95, .10, .42), (2.75, .14, .40), .026, seg=8, mat='under')]
    ex.append(tube([(1.2, -.30, .43), (.55, -.36, .43), (.10, -.40, .52), (-.40, -.52, .45), (-.70, -.66, .42), (-.945, -.68, .415)], .028, 9, 'steel')); 
    # ---------------- lettering of the test cars, roof sign
    ot = Other(sh); hL, z = .150, .940
    for t, x0, x1 in (('DRIVING', 2.10, 1.215), ('TEST', 1.045, .530)):
        w = x0 - x1; c = (x0 + x1) / 2; liv.append(text3d(t, hL, w, SIDE, sh, (-c, z), .0025, 'brown'))
    for t, x0, x1 in (('DRIVING', .500, 1.055), ('TEST', 1.225, 1.66)): liv.append(text3d(t, hL if 0 else .130, x1 - x0, RSIDE, ot, ((x0 + x1) / 2, z), .0025, 'brown'))
    from vehicles_big import number
    for S_, F_, x in ((sh, SIDE, .665), (ot, RSIDE, -.665)): liv += number(S_, F_, (x, .800), .072, num='5')
    zt = max(zr(sh, x, 0) for x in (.88, 1.02, 1.16)); liv += roof_sign(zt + .006, 1.02)
    # ---------------- wheels
    w = wheel(); piv = {}; wh = []
    for nme, x, y in (('wheel_fl', WB, TRK), ('wheel_fr', WB, -TRK), ('wheel_rl', 0, TRK), ('wheel_rr', 0, -TRK)): piv[nme] = (x, y, R)
    if os.environ.get('JEEP_COUNT'):
        for g in sorted(flat(o + ex), key=lambda g: -len(g.F))[:40]: print(len(g.F), g.mat, g.V.mean(0).round(2))
    return half, sides(o), ex + liv, lines, piv, w, sh

SPY, SPZ = -.045, 1.090; SPX = -1.100 + TW / 2
def area(P): P = np.array(P); x, y = P[:, 0], P[:, 1]; return ((x * np.roll(y, -1) - y * np.roll(x, -1)).sum()) / 2
def seal(sh, tol=.005):
    """Where a cut stops in the middle of a neighbour's edge, split that neighbour too: no hairline cracks."""
    n = 0
    for _ in range(6):
        cnt = {}
        for i, f in enumerate(sh.F):
            for k in range(3): e = (min(f[k], f[(k + 1) % 3]), max(f[k], f[(k + 1) % 3])); cnt.setdefault(e, []).append((i, k))
        E = {e: l[0] for e, l in cnt.items() if len(l) == 1 and np.abs(sh.V[list(e), 1]).max() > 1e-5}; B = np.array(sorted({v for e in E for v in e})); PB = sh.V[B]; F = []; T = []; done = set()
        for (a, b), (i, k) in E.items():
            if i in done: continue
            f = sh.F[i]; a, b, c = f[k], f[(k + 1) % 3], f[(k + 2) % 3]; d = sh.V[b] - sh.V[a]; L = d @ d
            if L < 1e-10: continue
            t = (PB - sh.V[a]) @ d / L; h = np.linalg.norm(PB - sh.V[a] - t[:, None] * d, axis=1); m = (t > .002) & (t < .998) & (h < tol) & (h < .12 * math.sqrt(L)) & ~np.isin(B, f)
            if not m.any(): continue
            q = [a] + list(B[m][np.argsort(t[m])]) + [b]; F += [(q[j], q[j + 1], c) for j in range(len(q) - 1)]; T += [sh.tag[i]] * (len(q) - 1); done.add(i)
        if not done: break
        keep = np.ones(len(sh.F), bool); keep[list(done)] = False; sh.F = np.vstack([sh.F[keep], np.array(F, int)]); sh.tag = np.concatenate([sh.tag[keep], np.array(T, dtype=object)]); n += len(done)
    print('  sealed', n)

def even(P, step):
    o = []
    for a, b in zip(P[:-1], P[1:]): m = max(1, int(math.ceil(np.linalg.norm(b - a) / step))); o += [a + (b - a) * k / m for k in range(m)]
    return o + [P[-1]]
def face_from(g, c): d = g.V[g.F].mean(1) - c; k = (g.N.mean(1) * d).sum(1) < 0; g.F[k] = g.F[k][:, ::-1]; g.N[k] = -g.N[k][:, ::-1]; return g
def face_to_side(g): return flipg(g) if g.N[..., 1].sum() < 0 else g
def rpoly_open(pts, r, seg):
    """Rounded open line; the third number of a point is its radius."""
    P = [np.array(p[:2], float) for p in pts]; out = [P[0]]
    for i in range(1, len(P) - 1):
        q = pts[i][2] if len(pts[i]) > 2 else r; a, b, c = P[i - 1], P[i], P[i + 1]; d1 = a - b; d2 = c - b; l1 = np.linalg.norm(d1); l2 = np.linalg.norm(d2); d1 /= l1; d2 /= l2; an = math.acos(max(-1, min(1, d1 @ d2))); t = min(q / max(math.tan(an / 2), 1e-3), l1 * .48, l2 * .48) if an < 3.12 else 0
        if t < 1e-4: out.append(b); continue
        s, e = b + d1 * t, b + d2 * t; out += [(1 - w) ** 2 * s + 2 * w * (1 - w) * b + w * w * e for w in np.linspace(0, 1, seg + 1)]
    return np.array(out + [P[-1]])

# ---------------------------------------------------------------- picture and file
ISL = dict(side=(0, -.90, 2, .50, 446, 4, 0, 0), top=(0, -.90, 1, 0., 284, 4, 656, 0), front=(1, 0., 2, .50, 260, 1310, 652, 0), rear=(1, 0., 2, .50, 260, 1560, 652, 0))
TURN = {'wheel_fl': (0, 0, 0, 1), 'wheel_rl': (0, 0, 0, 1), 'wheel_fr': (0, 1, 0, 0), 'wheel_rr': (0, 1, 0, 0)}     # turned half round the upright axis on the right side
SPARE = (0, math.sqrt(.5), 0, math.sqrt(.5))           # the outer side looks back

def write(path, groups, shade, piv):
    """As write_glb of vehicles_lib.py, but places as 16 bit numbers, and one wheel mesh for five wheels."""
    bufs = []; views = []; acc = []; mats = []; mi = {}; nodes = []; meshes = []; off = 0; tris = {}; pool = [[], [], []]
    def put(a, v, ct, ty, norm=False, mm=None):
        b = a.tobytes(); d = dict(bufferView=v, byteOffset=sum(map(len, pool[v])), componentType=ct, count=len(a) if ty != 'SCALAR' else a.size, type=ty); pool[v].append(b)
        if norm: d['normalized'] = True
        if mm: d['min'], d['max'] = mm
        acc.append(d); return len(acc) - 1
    names = []; [names.append(k[0]) for k in groups if k[0] not in names]
    for n in names:
        ks = [k for k in groups if k[0] == n]; sc = float(max(np.abs(groups[k][0]).max() for k in ks) * 1.0005); prims = []; tc = 0
        for k in ks:
            P, N, U = groups[k]; m = k[1]; c = shade[k]; pos = np.zeros((len(P), 4), '<i2'); pos[:, :3] = np.round(P @ GL.T / sc * 32767); no = np.zeros((len(P), 4), 'i1'); no[:, :3] = np.round(unit(N @ GL.T) * 127); mp = MATS[m].get('map')
            uv = np.round(np.stack([U[:, 0], 1 - U[:, 1]], 1).clip(0, 1) * 65535).astype('<u2') if mp else np.zeros((len(P), 2), '<u2'); col = np.full((len(P), 4), 255, 'u1'); col[:, :3] = np.round(np.clip(c, 0, 1) * 255)[:, None]
            key = np.concatenate([(pos // 4).view('u1').reshape(len(P), -1), (no // 5).view('u1'), (uv // 8).view('u1').reshape(len(P), -1), (np.sqrt(col / 255.) * 24).astype('u1')], 1); kv = np.ascontiguousarray(key).view(np.dtype((np.void, key.shape[1]))).reshape(-1); _, idx, inv = np.unique(kv, return_index=True, return_inverse=True); inv = inv.reshape(-1); tri = inv.reshape(-1, 3); tri = tri[(tri[:, 0] != tri[:, 1]) & (tri[:, 1] != tri[:, 2]) & (tri[:, 0] != tri[:, 2])]; tc += len(tri)
            if m not in mi:
                q = MATS[m]; e = {'kind': q['kind'], 'rough': q['rough'], 'metal': q.get('metal', 0)}
                for z in ('map', 'lamp'):
                    if q.get(z): e[z] = q[z]
                d = dict(name=m, extras=e, pbrMetallicRoughness=dict(baseColorFactor=[round(float(v), 4) for v in q['color']] + [q.get('alpha', 1)], roughnessFactor=q['rough'], metallicFactor=q.get('metal', 0)))
                if q.get('alpha', 1) < 1: d['alphaMode'] = 'BLEND'
                mi[m] = len(mats); mats.append(d)
            pq = pos[idx]; at = dict(POSITION=put(pq, 0, 5122, 'VEC3', True, (pq[:, :3].min(0).tolist(), pq[:, :3].max(0).tolist())), NORMAL=put(no[idx], 1, 5120, 'VEC3', True), COLOR_0=put(col[idx], 1, 5121, 'VEC4', True))
            if mp or MATS[m]['kind'] == 'mirror': at['TEXCOORD_0'] = put(uv[idx] if mp else np.round(np.stack([U[:, 0], 1 - U[:, 1]], 1)[idx].clip(0, 1) * 65535).astype('<u2'), 1, 5123, 'VEC2', True)
            prims.append(dict(attributes=at, indices=put(tri.reshape(-1).astype('<u2'), 2, 5123, 'SCALAR'), material=mi[m]))
        meshes.append(dict(name=n, primitives=prims)); tris[n] = tc
        if n != 'wheel': nodes.append(dict(name=n, mesh=len(meshes) - 1, scale=[sc] * 3)); continue
        for w in piv: nodes.append(dict(name=w, mesh=len(meshes) - 1, translation=(GL @ np.array(piv[w], float)).round(5).tolist(), rotation=list(TURN[w]), scale=[sc] * 3))
        nodes.append(dict(name='spare', mesh=len(meshes) - 1, translation=(GL @ V3(SPX, SPY, SPZ)).round(5).tolist(), rotation=list(SPARE), scale=[sc] * 3))
    for v, l in enumerate(pool): b = b''.join(l); b += b'\0' * (-len(b) % 4); views.append(dict(buffer=0, byteOffset=off, byteLength=len(b), target=34963 if v == 2 else 34962, **({} if v == 2 else {'byteStride': (8, 4)[v]}))); bufs.append(b); off += len(b)
    J = dict(asset=dict(version='2.0', generator='amategeko vehicles'), extensionsUsed=['KHR_mesh_quantization'], extensionsRequired=['KHR_mesh_quantization'], scene=0, scenes=[dict(nodes=list(range(len(nodes))))], nodes=nodes, meshes=meshes, materials=mats, accessors=acc, bufferViews=views, buffers=[dict(byteLength=off)])
    js = json.dumps(J, separators=(',', ':')).encode(); js += b' ' * ((-len(js)) % 4); bn = b''.join(bufs)
    open(path, 'wb').write(struct.pack('<III', 0x46546C67, 2, 28 + len(js) + len(bn)) + struct.pack('<II', len(js), 0x4E4F534A) + js + struct.pack('<II', len(bn), 0x004E4942) + bn)
    print(os.path.basename(path), round(os.path.getsize(path) / 1024), 'KB', sum(tris.values()) + tris.get('wheel', 0) * 4, 'tris drawn', tris)

def placed(w, node='wheels'):
    """The five wheels where they stand."""
    r = []
    for x, y, a in ((WB, TRK, 0), (WB, -TRK, 180), (0, TRK, 0), (0, -TRK, 180)): r += [g.copy().rot('z', a).move(x, y, R).on(node) for g in w]
    return r + [g.copy().rot('z', 90).move(SPX, SPY, SPZ).on(node) for g in w]        # outer side +y turns to -x

def spread(a, half, size):
    """Carry the light over the edges of the islands, so that no dark background shows at the seams."""
    from PIL import Image, ImageDraw, ImageFilter
    W, H = size; m = Image.new('L', size, 0); d = ImageDraw.Draw(m)
    for g in half:
        for t in g.uv: d.polygon([(u * W, (1 - v) * H) for u, v in t], fill=255)
    k = np.asarray(m.filter(ImageFilter.MinFilter(5))) > 0; a = np.where(k, a, 0.); w = k.astype(float)
    for _ in range(14):
        sa = np.zeros_like(a); sw = np.zeros_like(w)
        for dy, dx in ((0, 1), (0, -1), (1, 0), (-1, 0), (1, 1), (1, -1), (-1, 1), (-1, -1)): sa += np.roll(a * w, (dy, dx), (0, 1)); sw += np.roll(w, (dy, dx), (0, 1))
        n = (w == 0) & (sw > 0); a = np.where(n, sa / np.maximum(sw, 1), a); w = np.where(n, 1., w)
    return np.where(w > 0, a, 235).clip(0, 255).astype('u1')

def make(bake=True):
    half, oth, ex, lines, piv, w, sh = build(); pm = PaintMap((2048, 1024), ISL); half = [pm.uv(g) for g in half]; pw = placed(w)
    ln = [l for l in lines]
    if bake:
        ex2 = [g for g in flat(ex) if g.node not in ('livery', 'roofsign') and not hasattr(g, 'left')]; pm.bake(half, [half[0].mirrored()] + oth + ex2 + pw, 'jeep-ao.webp', ln, samples=40); p = os.path.join(OUT, 'jeep-ao.webp')
        from PIL import Image
        im = Image.fromarray(spread(np.asarray(Image.open(p).convert('L'), float), half, pm.size)).convert('RGB'); q = 88
        while True:
            im.save(p, quality=q, method=6)
            if os.path.getsize(p) <= 44 * 1024: break
            q -= 4
        print('jeep-ao.webp', os.path.getsize(p), 'bytes, quality', q)
    gr = gather(both(half) + oth + ex); t = time.time(); f = dict(gr)
    for g in pw: pass
    P = np.concatenate([g.V[g.F].reshape(-1, 3) for g in pw]); f[('solid', 'mirror')] = (P, P * 0 + [0, 0, 1], np.zeros((len(P), 2))); s = ao_colors(f, (), rays=32); s.pop(('solid', 'mirror')); wg = gather([g.copy().on('wheel') for g in w]); s.update(ao_colors(wg, (), rays=32)); gr.update(wg); print('light', round(time.time() - t, 1), 's'); return gr, s, piv

def look(names, colour=None, lib=True):
    gr, sd, piv, w = pickle.load(open(JW + '/jeep.pkl', 'rb')); s = reset(); s.render.threads = 2; g2 = {k: v for k, v in gr.items() if k[0] != 'wheel'}; s2 = {k: sd[k] for k in g2}
    for i, (x, y, z, a) in enumerate(((WB, TRK, R, 0), (WB, -TRK, R, 180), (0, TRK, R, 0), (0, -TRK, R, 180), (SPX, SPY, SPZ, 90))):
        M = rotm('z', a)
        for k, (P, N, U) in gr.items():
            if k[0] == 'wheel': g2[('w%d' % i, k[1])] = (P @ M.T + [x, y, z], N @ M.T, U); s2[('w%d' % i, k[1])] = sd[k]
    skip = () if lib else ('livery', 'roofsign'); V = dict(front=((7.6, 4.7, 1.75), (1.45, 0, .92), 58), rear=((-4.9, 4.5, 1.9), (1.25, 0, .92), 58), side=((1.4, 14, 1.3), (1.4, 0, .97), 88), top=((1.4, .01, 16), (1.4, 0, 0), 95), nose=((5.9, 1.7, 1.2), (3.4, .25, .86), 62), tail=((-3.4, 1.4, 1.35), (-.7, .12, 1.05), 50), flank=((2.6, 3.3, 1.35), (2.2, .8, .95), 42), wheel=((3.5, 2.5, .75), (2.85, .8, .47), 62), right=((6.6, -5.0, 2.3), (1.45, 0, .92), 55), cab=((4.6, 1.6, 2.0), (1.7, .1, 1.35), 60), lamp=((4.6, 1.15, 1.0), (3.6, .62, .88), 90), high=((-6.0, -3.4, 4.2), (1.1, 0, .8), 55), door=((1.6, 3.0, 1.5), (1.2, .85, 1.15), 50))
    to_scene(g2, s2, colour, skip=skip); world(1.0, 4.2, (.55, .62, 1.), gcol=(.33, .30, .26))
    if any(n in ('rear', 'tail', 'high') for n in names): bpy.data.objects['sun'].rotation_euler = Vector((-.55, .45, 1.)).to_track_quat('Z', 'Y').to_euler()
    for n in names: e, l, f = V[n]; shoot(f'{JW}/{n}.png', e, l, f, tuple(int(v * float(os.environ.get('JEEP_RES', '.8'))) for v in (1100, 690)), int(os.environ.get('JEEP_SPP', '14')), up=(1, 0, 0) if n == 'top' else None)

if __name__ == '__main__':
    a = sys.argv[1:]
    if a and a[0] == 'look': look([n for n in a[1:] if n not in ('plain', 'green')], (.012, .06, .03) if 'green' in a else None, 'plain' not in a and 'green' not in a)
    else:
        reset(); gr, sd, piv = make('nobake' not in a); write(os.path.join(OUT, 'jeep.glb'), gr, sd, piv); pickle.dump((gr, sd, piv, None), open(JW + '/jeep.pkl', 'wb'))
        A = np.concatenate([v[0] for k, v in gr.items() if k[0] == 'body']); print('body box', A.min(0).round(3), A.max(0).round(3)); print(sorted(((len(v[0]) // 3, k) for k, v in gr.items()), reverse=True)[:30])
