"""Geometry of the pickup cockpit (own design, no brand): tall dashboard with one strong beam across, upright middle stack
with standing vents beside a large screen, four-spoke wheel, wide console, cab wall with a window.  Axes as cockpit_parts.py."""
import cockpit_jeep_parts as J
from cockpit_jeep_parts import *

MATS.update({
    'panel':  (S(150, 153, 158), .36, '', 0, 1, .5),                # satin metal: vent wheels, pull of the glove box, lamps of the rockers
    'paneld': (S(128, 131, 136), .38, '', 0, 1, .5),
    'beam':   (S(82, 84, 89), .46, 'grain', .6, 0, .42),
    'hide':   (S(80, 62, 50), .5, 'leather', 1.0, 0, .4),          # brown padded band
    'brown':  (S(84, 67, 55), .93, 'fabric', 1.0, 0, .12),
    'graph':  (S(62, 64, 69), .93, 'fabric', 1.0, 0, .12),
    'post':   (S(140, 137, 130), .7, 'grain', .5, 0, .3),
    'web':    (S(44, 45, 48), .8, 'cloth', .8, 0, .2),
    'stitchj': (S(176, 150, 122), .7, '', 0, 0, .3),
    'canvas': (S(62, 64, 69), .93, 'fabric', 1.0, 0, .12),
})
DF, K = J.DF, J.K
rr.__defaults__ = (3,); slab.__defaults__ = tuple(2 if n == 'seg' else d for n, d in zip(slab.__code__.co_varnames[4:], slab.__defaults__))     # corners a little coarser: fewer triangles
SY, SO = -.055, .042                                                                # middle stack: middle and how far it stands out
def SF(u, z, off=0): return DF(SY-u, z, SO+off)
ZT, BM, BO = .966, (.897, .043), .026                                               # top; beam: middle, half height, how far out
GB = (-.4775, .710, .470, .176)
W0, W1 = vec(2.16, 0, .932), vec(1.60, 0, 1.465); WV = unit(W1-W0); WN = unit(np.cross(YR, WV))
def ws(y, t): return vec(*(W0+(W1-W0)*t))+vec(0, y, 0)
WP = {'wiper_l': vec(*ws(.500, .015))-WN*.030, 'wiper_r': vec(*ws(-.065, .015))-WN*.030}
VS = {'visor_l': (vec(1.560, .385, 1.436), .40), 'visor_r': (vec(1.560, -.395, 1.436), .42)}
KN = {'switch_light': (DF(.672, .772, .0060), .0275, 60), 'switch_fan': (SF(-.100, .690, .0045), .0305, 120), 'switch_temp': (SF(.100, .690, .0045), .0305, 0)}
RK = {'switch_ac': -.112, 'switch_defrost': -.056, 'switch_fog': .056, 'switch_lock': .112}; RZ, RW, RH = .7625, .050, .040
SCR, HZ, ST = SF(0, .858, .0045), SF(0, RZ, .0045), SF(0, .690, .0045)
RP_, HB = vec(1.395, .064, .440), vec(1.005, .058, .462); RF = Frame(vec(RP_[0], RP_[1], .4635), YR, (1, 0, 0))
for n in ('SY', 'SO', 'SF', 'GB', 'W0', 'W1', 'WV', 'WN', 'WP', 'VS', 'KN', 'RP_', 'HB', 'ws'): setattr(J, n, globals()[n])   # the shared makers of the 4x4 read these
SEC = (lambda a: np.stack([np.sign(np.cos(a))*np.abs(np.cos(a))**.62, np.sign(np.sin(a))*np.abs(np.sin(a))**.62], 1))(np.arange(12)*2*math.pi/12)
def mats(P, **kw):
    for p in P: p.mat = [kw.get(m, m) for m in p.mat]
    return P

# ---- dashboard ----------------------------------------------------------------------------
VENTS = [(DF(.672, BM[0], BO), .116, .066), (DF(-.690, BM[0], BO), .116, .066), (SF(-.1345, .858), .046, .132), (SF(.1345, .858), .046, .132)]
def hood(x, y, z):
    d = smax(np.abs(y-.36)-.228+.42*np.maximum(z-.885, 0), z-.990+.068*sstep(1.76, 2.05, x), .034); return d
def dash_sdf(x, y, z):
    X = x-(z-.80)*K; ay = np.abs(y); low = sstep(.655, .585, z); a = 1.70+.07*low-X
    d = smax(a, z-ZT+.034*sstep(1.80, 2.13, x), .046); d = smax(d, .588-z, .02)
    b = sbox((X, y, z), (1.80, 0, BM[0]), (.10+BO, .90, BM[1]), .013); d = smin(d, b, .004)
    s = sbox((X, y, z), (1.80, SY, .762), (.10+SO, .168, .190), .016); d = smin(d, np.maximum(s, x-1.98), .005)
    h = hood(x, y, z); fr = 1.640+(.992-z)*.24-X; q = smax(smax(np.maximum(h, x-2.06), fr, .016), .772-z, .02); d = smin(d, q, .008)
    u, v, n = CF.local(x, y, z); nn = np.maximum(n, 0); r = smax(np.abs(u)-.1735-.10*nn, v-.0675+.045*nn, .020); r = smax(r, -v-.068-.36*nn, .020)
    r = smax(r, h+.0135, .008); r = np.maximum(r, -n-.004); d = smax(d, -r, .004)
    for F, w, hh in VENTS: u, v, n = F.local(x, y, z); d = smax(d, -sbox((u, v, n), (0, 0, 0), (w/2, hh/2, .05), .008), .003)
    d = smax(d, -sbox((X, y, z), (1.70, GB[0], GB[1]), (.20, GB[2]/2-.008, GB[3]/2-.008), .012), .003)
    d = smax(d, -sbox((X, y, z), (1.66, SY, .612), (.075, .130, .020), .010), .004)                                 # tray at the foot of the stack
    d = smax(d, -np.maximum(np.maximum(np.abs(x-2.075)-.012, ay-.62), .915-z), .004)
    return np.maximum(np.maximum(d, ay-.757), x-2.165)
def dash_mat(c, n):
    out = []; u, v, w = CF.local(*c.T); h = hood(*c.T)
    for i, (x, y, z) in enumerate(c):
        X = x-(z-.8)*K; m = 'pad' if z > .940 or n[i][2] > .8 else 'plastic'
        if BM[0]-BM[1]-.002 < z < .941 and X < 1.699 and h[i] > .004: m = 'beam'
        if abs(y-SY) < .1685 and X < 1.70 and z < .955: m = 'plasticd'
        if (h[i] < .003 or .10 < y < .585) and z > .775 and not (y < .1135 and X < 1.70): m = 'pad'
        if abs(u[i]) < .19 and -.10 < v[i] < .070 and -.01 < w[i] < .12 and h[i] < -.012: m = 'plasticd'
        if X > 1.712 and abs(y-GB[0]) < GB[2]/2 and .62 < z < .80: m = 'canvas'
        if abs(x-2.075) < .0125 and abs(y) < .62 and z < .952: m = 'void'
        out.append(m)
    return out
def vent(F, w, h, n):
    """Rectangular vent in a satin frame."""
    P = [stack(F, [(rr(w+.012, h+.012, .010), -.003), (rr(w+.012, h+.012, .010), .0045), (rr(w+.009, h+.009, .009), .0068), (rr(w, h, .006), .0068), (rr(w-.003, h-.003, .005), .003), (rr(w-.004, h-.004, .005), -.042)], ['plasticd', 'satin', 'satin', 'satin', 'black'], capmat='void', dens=1.3)]
    iw, ih = w-.005, h-.005; t, d = .0048, .020; sec = [(-d, -t*.35), (-.003, -t*.5), (0, -t*.2), (0, t*.2), (-.003, t*.5), (-d, t*.35)]; k = len(sec)
    for i in range(n): G = F.at(0, (i-(n-1)/2)*ih/n, -.005, tilt=-20); P.append(Piece(G(np.array([(x, b, a) for x in (-iw/2, iw/2) for a, b in sec])), [(j, k+j, k+j+1, j+1) for j in range(k-1)], 'plasticd', None, 1.4, 60))
    m = max(2, round(iw/.021)); P += [box(F.at((i-(m-1)/2)*iw/m, 0, -.032), .002, ih, .012, 'black', .6) for i in range(m)]
    v = 0 if n % 2 else ih/n*.5; P.append(slab(F.at(0, v, -.003), min(.030, iw*.62), .010, .006, .002, .001, 'satin', dens=1.6)); return P
def dash():
    P = [sdf_piece(dash_sdf, (1.58, -.77, .55), (2.18, .77, 1.01), .0044, 4600, 'pad', matfn=dash_mat)]
    for (F, w, h), n in zip(VENTS, (4, 4, 7, 7)): P += vent(F, w, h, n)
    # brown padded band in the beam, sewn along its edges; satin line under the beam
    F = DF(-.4215, BM[0], BO); w, h = .372, .066; P.append(stack(F, [(rr(w, h, .012), -.003), (rr(w, h, .012), .0035), (rr(w-.004, h-.004, .011), .0065), (rr(w-.014, h-.014, .008), .0088), (rr(w-.030, h-.030, .005), .0094)], 'hide', dens=1.3, angle=60))
    for s in (-1, 1): P.append(stitches(F(np.array([(x, s*(h/2-.0085), .0090) for x in np.linspace(-w/2+.010, w/2-.010, 9)])), F.n))
    for a, b in ((.752, .604), (-.228, -.752)): P.append(slab(DF((a+b)/2, BM[0]-BM[1]-.0035, .004), a-b, .0060, .0060, .002, .0014, 'satin', 2, 1.3))
    P.append(stitches([(1.708, y, .9688) for y in np.linspace(.10, -.745, 40)], (-.35, 0, .94)))
    # ---- middle stack: satin edge, large screen, row of rockers, climate panel
    F = SF(0, .7635); w, h = .324, .362; P.append(stack(F, [(rr(w, h, .016, 5), -.002), (rr(w, h, .016, 5), .0030), (rr(w-.0024, h-.0024, .015, 5), .0046), (rr(w-.0064, h-.0064, .013, 5), .0046), (rr(w-.0084, h-.0084, .012, 5), .0006)], ['satin']*3+['black'], cap=False, dens=1.3))
    w, h = .190, .110; P.append(stack(SCR, [(rr(w+.022, h+.024, .010, 4), -.006), (rr(w+.022, h+.024, .010, 4), .0065), (rr(w+.019, h+.021, .009, 4), .0082), (rr(w+.004, h+.004, .003, 4), .0082), (rr(w+.0005, h+.0005, .001, 4), .0062)], ['plasticd', 'gloss', 'gloss', 'black'], capmat='gloss', dens=1.3))
    P.append(slab(SF(0, RZ, .0), .300, .056, .0040, .008, .0012, 'black', 4, 1.3))
    for u in RK.values(): P += mats(rocker_socket(SF(u, RZ, .0040), RW, RH), paneld='plasticd')
    P.append(stack(HZ, [(rr(.046, .048, .006), -.002), (rr(.046, .048, .006), .0016), (rr(.043, .045, .005), .0026)], 'plasticd', dens=1.3))
    P.append(slab(SF(0, .690, .0), .300, .084, .0045, .010, .0014, 'beam', 4, 1.2))
    P += mats(rotary_still('switch_fan', 'fan', [(120-60*i, 'mark', 1) for i in range(5)])+rotary_still('switch_temp', 'temp', [(120-30*i, 'cold' if i < 4 else 'warm' if i > 4 else 'mark', i % 2 == 0) for i in range(9)]))
    P.append(stack(ST, [(circ(.0250, 32), -.001), (circ(.0250, 32), .0016), (circ(.0220, 32), .0052), (circ(.0205, 32), .0066), (circ(.0190, 32), .0060), (circ(.0188, 32), -.002)], ['black', 'satin', 'satin', 'satin', 'black'], capmat='void', dens=1.6))
    # sockets at the back of the tray
    for u in (-.060, .060): G = Frame(DF(SY-u, .612, -.0345).o, YR, DV); P.append(slab(G, .040, .026, .004, .005, .001, 'black', 3, 1.2)); P += [slab(G.at(e*.009, 0, .004), .010, .005, .0012, .001, .0004, 'steel', 1, 1.2) for e in (-1, 1)]
    # ---- light knob in a satin ring, small closed cover under it
    G = DF(.672, .772, .001); P.append(stack(G, [(rr(.128, .108, .014, 5), -.003), (rr(.128, .108, .014, 5), .0030), (rr(.125, .105, .013, 5), .0046), (rr(.121, .101, .012, 5), .0046), (rr(.119, .099, .011, 5), .0034)], ['satin']*3+['black'], capmat='plasticd', dens=1.3)); P += rotary_still('switch_light', 'light', [])
    for ang, k in ((60, 'O'), (0, 'side'), (-60, 'light')): a = math.radians(ang); P += picto(J.KN['switch_light'][0].at(-math.sin(a)*.0425, math.cos(a)*.0405, -.0010), k, .0052)
    P.append(slab(DF(.672, .672, .0), .128, .070, .0030, .010, .0012, 'plasticd', 4)); P.append(slab(DF(.672, .690, .003), .044, .010, .0020, .003, .001, 'black', 2))
    # frame of the glove box, things lying in it
    F = DF(GB[0], GB[1]); P.append(stack(F, [(rr(GB[2]+.010, GB[3]+.010, .014), -.002), (rr(GB[2]+.010, GB[3]+.010, .014), .0018), (rr(GB[2]+.007, GB[3]+.007, .013), .0028), (rr(GB[2]-.012, GB[3]-.012, .010), .0028), (rr(GB[2]-.014, GB[3]-.014, .010), -.010)], 'plasticd', cap=False))
    z = GB[1]-GB[3]/2+.009; P += [box(Frame((1.79, -.42, z+.010), YR, (1, 0, 0)).at(rot=7), .150, .105, .018, 'hide'), box(Frame((1.79, -.42, z+.0215), YR, (1, 0, 0)).at(rot=4), .140, .100, .004, 'white'), box(Frame((1.79, -.59, z+.013), YR, (1, 0, 0)).at(rot=-12), .060, .110, .026, 'blue_')]
    for sg in (-1, 1): P.append(stack(CF.at(sg*DU, 0), [(circ(DR+.0045, 48), -.001), (circ(DR+.0042, 48), .0050), (circ(DR+.0020, 48), .0072), (circ(DR, 48), .0056), (circ(DR-.0008, 48), .001)], ['black', 'satin', 'satin', 'black'], cap=False, dens=1.3))
    for i in range(43): P.append(box(Frame((2.075, -.61+1.22*i/42, .926), YR, (1, 0, 0)), .003, .024, .006, 'plasticd', .5))
    P.append(slab(DF(.395, .690, .0), .300, .100, .0035, .014, .0012, 'plasticd', 4))
    def rs(w, h, r, dv): q = rr(w, h, r, 5); q[:, 1] += dv; return q
    P.append(stack(WF, [(rs(.125, .115, .034, -.02), -.30), (rs(.118, .108, .034, -.012), -.16), (rs(.108, .098, .030, -.006), -.075), (rs(.102, .092, .028, -.004), -.062), (rs(.092, .082, .024, -.004), -.058)], 'plasticd', angle=50)); return P
def glovebox():
    y, z, w, h = GB; F = DF(y, z, .0035); q = lambda e, r: rr(w-e, h-e, r)
    P = [stack(F, [(q(.003, .012), -.010), (q(.003, .012), .0085), (q(.007, .011), .0105), (q(.030, .008), .0112)], 'plastic', dens=1.1, angle=50)]
    G = F.at(0, .058, .0110); P += [stack(G, [(rr(.190, .030, .008), -.004), (rr(.190, .030, .008), .0036), (rr(.186, .026, .007), .0050), (rr(.180, .020, .005), .0046), (rr(.177, .017, .004), -.005)], 'satin', capmat='void', dens=1.3), slab(G.at(0, .004, -.003), .174, .009, .0065, .003, .001, 'button', 2, 1.4)]
    p = stack(F, [(q(.003, .012), -.010), (q(.040, .012), -.010), (q(.050, .010), -.004)], 'plasticd', dens=.8); return P, [Piece(p.v, [f[::-1] for f in p.f], p.mat, None, .8, 40)], DF(y, z-h/2+.004, -.004).o

# ---- steering wheel: the rim the hands know, four broad spokes --------------------------------------
def steering():
    P = C.steering()[:151]; t = math.radians(44); ct, st = math.cos(t), math.sin(t)
    def f(u, v, n):
        a = np.abs(u); r = np.sqrt(u*u+v*v); nc = -.001-.013*sstep(.06, .165, r)
        s = smax(np.abs(v+.012+.03*a)-.0205+.006*sstep(.05, .15, a), a-.166, .004)
        p = np.abs(a*st+v*ct+.006)-.0130+.002*sstep(.06, .15, r); l = np.maximum(smax(p, r-.166, .004), -(a*ct-v*st))
        l = np.maximum(l, -smax(np.abs(a*st+v*ct+.006)-.0045, np.abs(r-.118)-.024, .004))                    # slot
        return smin(smax(smin(s, l, .018), np.abs(n-nc)-.0085, .006), smax(sbox((u, v, n*0), (0, -.004, 0), (.082, .066, .1), .026), np.abs(n+.008)-.014, .006), .010)
    P.append(sdf_piece(lambda x, y, z: f(*WF.local(x, y, z)), WC-.19, WC+.19, .0024, 1700, 'plasticd', 1.3))
    for s in (-1, 1):
        B = WF.at(s*.1150, -.0155, -.0005, yaw=s*7); P.append(stack(B, [(rr(.048, .031, .008, 4), -.004), (rr(.048, .031, .008, 4), .0088), (rr(.0465, .0295, .0075, 4), .0098), (rr(.044, .027, .007, 4), .0092)], ['satin', 'satin', 'satin'], capmat='gloss', dens=1.5))
        for i, k in enumerate(('plus', 'minus') if s < 0 else ('up', 'down')): Q = B.at(0, .0062-.0124*i, .0092); P.append(slab(Q, .040, .0112, .0025, .003, mat='button', dens=1.6)); P += C.icon(Q.at(0, 0, .0025), k, .0030)
    return P
def horn_pad():
    def pad(u, v, n):
        k = np.clip((v+.066)/.12, 0, 1); w = .056+.020*k; o = smax(np.abs(u)-w, np.abs(v+.003)-.0590, .030); dome = .0230-.0065*((u/.078)**2+((v+.003)/.060)**2); o = smax(o, np.maximum(n-dome, -n-.002), .008)
        return smax(o, -np.maximum(np.abs(np.abs(v+.004+.10*np.abs(u)*0)-.0335)-.0011, dome-.0014-n), .001)      # two seams across
    P = [sdf_piece(lambda x, y, z: pad(*WF.local(x, y, z)), WC-.095, WC+.095, .0019, 1200, 'horn', 1.4)]; P += picto(WF.at(0, -.003, .02315), 'horn', .0110, 'mark'); return P

# ---- levers ------------------------------------------------------------------------------------------
def lever_manual():
    """Leather boot and knob of the car, on the longer lever of this console."""
    A = C.tilted(C.LP, 14); F = C.tilted(LP, 11); m, kf = C.lever_manual(); m = m[:1]+m[1:]+kf; out = []
    for i, p in enumerate(m): q = np.stack(A.local(*p.v.T), 1); q = q*[1.22, 1.22, 1.25] if i == 0 else q+[0, 0, .1125]; q[:, 2] -= .022*(i == 0); out.append(Piece(F(q), p.f, p.mat, None, p.dens, p.angle, p.uv))
    c = circ(.0072, 20); k = out.pop(); out.append(stack(F, [(c, .10), (c, .25)], 'chrome', cap=False)); return out, [k]
def gate(F, w, h): return [stack(F, [(rr(w, h, .014, 5), -.004), (rr(w, h, .014, 5), .0022), (rr(w-.003, h-.003, .013, 5), .0036), (rr(w-.012, h-.012, .010, 5), .0036), (rr(w-.015, h-.015, .009, 5), .0010)], ['satin']*3+['black'], capmat='plasticd', dens=1.2)]

# ---- doors, pillars, roof ------------------------------------------------------------------------------
YD = .748; A0, A1 = vec(2.165, .776, .900), vec(1.590, .716, 1.462)
PL = lambda z: float(A0[0]+(A1[0]-A0[0])*(z-A0[2])/(A1[2]-A0[2]))-.050                                           # front edge of the pane follows the pillar
PANE = [(PL(.905), .905), (PL(.965), .965), (PL(1.408), 1.408), (.805, 1.408), (.805, .905)]
def door_sdf(x, y, z):
    d = smax(YD-y, z-.947, .022); d = np.maximum(np.maximum(d, y-.83), .27-z); d = smax(d, -np.maximum(np.maximum(np.abs(y-.792)-.007, .80-z), np.maximum(.79-x, x-2.12)), .002)
    d = smin(d, sbox((x, y, z), (1.30, YD, BM[0]), (.80, .018, .040), .012), .005)                                    # the beam of the dashboard runs on
    d = smin(d, sbox((x, y, z), (1.32, .700, .664), (.36, .062, .034), .020), .016); d = smin(d, sbox((x, y, z-.10*(x-1.55)), (1.545, .706, .692), (.090, .046, .030), .012), .010)
    d = smax(d, -sbox((x, y, z), (1.300, .700, .705), (.080, .022, .035), .012), .005)                                # hand hold in the arm rest
    d = smax(d, -sbox((x, y, z), (1.530, .742, .800), (.082, .016, .034), .012), .005)                                # cup behind the opening lever
    d = smin(d, sbox((x, y, z), (1.32, .728, .385), (.44, .050, .092), .020), .014); d = smax(d, -sbox((x, y, z), (1.32, .722, .462), (.415, .028, .085), .012), .004)
    d = smin(d, sbox((x, y, z), (.18, .720, .640), (.50, .050, .032), .020), .014); return smax(d, -np.maximum(np.abs(x-.782)-.004, YD+.012-y), .003)
def door_mat(c, n): return ['pad' if z > .938 else 'beam' if z > .853 and y < .752 else 'pad' if .625 < z < .72 and y < .742 else 'plastic' for x, y, z in c]
def sides():
    """Left side; the right one is its mirror image."""
    P = []; D = IN(YD); ax = unit(A1-A0); inw = unit(vec(-.72, -.70, 0)); inw = unit(inw-ax*(inw @ ax)); pth = [A0+(A1-A0)*t for t in (-.05, .25, .5, .75, 1.04)]
    P.append(sweep(pth, inw, SEC*[.044, .024], 'post', scale=[(1.35, 1), (1.05, 1), (1, 1), (1, 1), (1.05, 1)], dens=1.1, angle=60))
    P.append(sweep([q+vec(-.034, .030, -.026) for q in pth], (-.2, -1, 0), SEC*[.034, .013], 'black', dens=.8, angle=60))
    # grab handle on the pillar
    h = [A0+(A1-A0)*t for t in (.27, .30, .37, .52, .67, .74, .77)]; hp = bez([q+inw*o for q, o in zip(h, (.014, .040, .058, .062, .058, .040, .014))], 16); P.append(sweep(hp, inw, circ(1, 10)*[.0135, .0110], 'rubber', dens=1.1, angle=60))
    for t in (.255, .785): F = Frame(A0+(A1-A0)*t+inw*.0225, unit(np.cross(ax, inw)), ax); P += [slab(F, .036, .058, .012, .014, .004, 'plasticd', 5), slab(F.at(0, 0, .012), .018, .034, .0012, .006, .0006, 'satin', 3)]
    # rubber round the pane, corner plate that carries the mirror, frame and rail over the doors
    z = lambda s: vec(PL(s)-.010, .776, s); P.append(sweep([z(.952), z(.985), z(1.20), z(1.392), vec(PL(1.410)-.045, .776, 1.412), vec(.83, .776, 1.412), vec(.806, .776, 1.394), vec(.806, .776, .960), vec(.83, .776, .950)], (0, -1, 0), SEC*[.012, .010], 'rubber', closed=True, dens=.9, angle=30))
    v = [vec(PL(.945)+.03, .770, .940), vec(1.905, .772, .940), vec(1.905, .772, .962), vec(PL(1.075)-.012, .768, 1.075), vec(PL(1.075)+.03, .768, 1.075)]; n = len(v); P.append(Piece(v+[q+vec(0, .022, 0) for q in v], [tuple(range(n))[::-1]]+[(i, (i+1) % n, (i+1) % n+n, i+n) for i in range(n)], 'plasticd', None, 1, 30))
    P.append(sweep([(1.605, .752, 1.446), (1.2, .752, 1.446), (.2, .752, 1.446), (-.47, .752, 1.440)], (0, -.8, -.6), SEC*[.036, .024], 'post', dens=.9, angle=60))
    P.append(tube([(1.10, .735, 1.424), (1.095, .705, 1.388), (1.06, .694, 1.374), (.92, .694, 1.374), (.885, .705, 1.388), (.88, .735, 1.424)], .0095, 'post', (0, 0, 1), 8, 14, .8))
    # B post, belt guide and strap, rear post, sills
    P.append(sweep([(.735, .752, 1.45), (.750, .760, 1.20), (.755, .764, .93)], (0, -1, 0), SEC*[.052, .022], 'post', angle=60)); P.append(sweep([(.755, .758, .955), (.755, .752, .28)], (0, -1, 0), SEC*[.064, .022], 'plastic', angle=60, dens=.6))
    P.append(slab(Frame((.752, .7385, 1.200), (1, 0, 0), (0, 0, 1)), .052, .040, .010, .010, .003, 'black', 4)); P.append(sweep([(.752, .7305, 1.200), (.772, .708, 1.165)], (0, -1, 0), rr(.046, .0022, .0009, 1), 'web', dens=.8))
    P.append(sweep([(-.45, .752, 1.45), (-.50, .762, .93)], (.5, -1, 0), SEC*[.080, .026], 'post', angle=60, dens=.6)); P.append(sweep([(.72, .775, .948), (-.5, .775, .948)], (0, 0, 1), rr(.05, .012, .004, 2), 'rubber', dens=.6))
    # ---- door card: brown cloth, opening lever, lock pin, loudspeaker
    F = D.at(1.105, .777, -.001); w, h = .580, .118; P.append(stack(F, [(rr(w, h, .020, 5), -.002), (rr(w, h, .020, 5), .003), (rr(w-.006, h-.006, .018, 5), .0065), (rr(w-.030, h-.030, .010, 5), .0085)], 'brown', dens=1.1, angle=60)); e = rr(w-.022, h-.022, .012, 5); P.append(stitches(F(np.hstack([np.vstack([e, e[:1]]), np.full((len(e)+1, 1), .0080)])), F.n, .007, .014))
    F = D.at(.18, .777, -.001); P.append(stack(F, [(rr(.78, h, .020, 4), -.002), (rr(.78, h, .020, 4), .004), (rr(.77, h-.010, .016, 4), .007)], 'brown', dens=.7, angle=60))
    F = D.at(1.530, .800, -.014); P += [slab(F.at(.010, .006, .006), .112, .020, .014, .007, .003, 'button', 4, 1.8), slab(D.at(1.465, .800, -.012), .018, .040, .010, .005, .002, 'button', 3, 1.4)]
    F = D.at(1.830, .505, -.0005); P.append(stack(F, [(circ(.086, 32), -.004), (circ(.086, 32), .006), (circ(.082, 32), .010), (circ(.076, 32), .010), (circ(.073, 32), .004), (circ(.028, 32), .009)], ['plasticd', 'satin', 'plasticd', 'black', 'mat'], capmat='mat', dens=.8)); return P
MC = J.MC
def mirror_side(s):
    n = unit([-1, -s*.36, .04]); u = unit(np.cross((0, 0, 1), n)); F = Frame(MC[s], u, np.cross(n, u), n); q = lambda e, v=0: rr(.206+e, .131+e+v, .034+e/3, 6)
    rim = [stack(F, [(q(.038, .010), -.034), (q(.040, .010), -.006), (q(.034, .008), .008), (q(.024, .004), .012), (q(.008), .010), (q(-.002), .002)], 'plasticd', cap=False, angle=60, dens=1.2)]
    a = F(vec(s*.110, -.040, -.036)); b = vec(1.985, s*.785, .990); rim += [sweep(bez([a, (a+b)/2+vec(.01, 0, -.004), b], 6), (0, 0, 1), rr(.074, .052, .018, 4), 'plasticd', dens=.8, angle=50), slab(Frame((1.985, s*.789, .995), (s, 0, 0) if s < 0 else (1, 0, 0), (0, 0, 1)), .10, .085, .012, .02, .003, 'plasticd', 4)]
    return F, rim, [stack(Frame(F.o, -F.u, F.v, -F.n), [(q(.038, .010), .034), (q(.030, .008), .070), (q(.006), .098), (q(-.05), .110)], 'plastic', angle=60)], quad(F, .206, .131, 'mirror', .034, 6)
RW_ = lambda y, t: vec(-.505+.075*t, y, .30+1.17*t)                                                                  # cab wall behind the rear seat
def roof():
    P = []; f = lambda p, t=(1.0, 0, 1.0): C.face_to(p, t); z = lambda y: 1.472-.030*(abs(y)/.75)**4
    P.append(f(surf(lambda a, b: vec(1.615-2.07*b, -.755+1.51*a, z(-.755+1.51*a)-.012*max(0, 1-b*14)**2), 16, 14, 'liner')))
    P.append(sweep([(1.606, y, 1.458) for y in np.linspace(-.74, .74, 7)], (-1, 0, -.4), SEC*[.030, .018], 'post', dens=1, angle=60))
    P.append(f(surf(lambda a, b: ws(-.76+1.52*a, -.035+.055*b)-WN*.004, 10, 1, 'black'))); P.append(f(surf(lambda a, b: ws(-.735+1.47*a, .955+.07*b)-WN*.004, 10, 1, 'black')))
    F = Frame((1.42, 0, 1.470), YR, (-1, 0, 0)); P += [slab(F, .170, .220, .022, .022, .007, 'post', 5), slab(F.at(0, .050, .022), .110, .070, .0025, .010, .001, 'beam', 4)]+[slab(F.at(s*.042, -.045, .022), .062, .050, .0030, .010, .001, 'white', 4) for s in (-1, 1)]+[slab(F.at(0, -.088, .022), .030, .014, .003, .004, .001, 'button', 2)]
    P.append(f(surf(lambda a, b: vec(.45+1.52*b, -.80+1.6*a, .255), 10, 6, 'carpet'))); P.append(f(surf(lambda a, b: vec(1.97+.20*b, -.80+1.6*a, .255+.42*b**1.3), 10, 5, 'carpet'))); P.append(f(surf(lambda a, b: vec(2.17-.02*b, -.80+1.6*a, .675+.27*b), 6, 2, 'black'))); P.append(f(surf(lambda a, b: vec(-.55+1.0*b, -.8+1.6*a, .30-.045*b), 6, 3, 'carpet')))
    for y in (.44, -.44):
        F = Frame((1.62, y, .257), YR, (1, 0, 0)); P.append(stack(F, [(rr(.44, .62, .04, 5), -.002), (rr(.44, .62, .04, 5), .014), (rr(.425, .605, .035, 5), .016), (rr(.415, .595, .03, 5), .007)], 'mat', dens=1.0, angle=40))
        for i in range(6): P.append(stack(F.at((i-2.5)*.062, 0, .007), [(rr(.034, .54, .004, 1), -.001), (rr(.024, .53, .003, 1), .005)], 'mat', dens=1.0, angle=80))
    # cab wall: cloth below, window with a sliding middle pane, black frame
    for a0, a1, b0, b1, m in ((0, 1, 0, .575, 'graph'), (0, 1, .925, 1.02, 'post'), (0, .11, .57, .93, 'post'), (.89, 1, .57, .93, 'post')): P.append(f(surf(lambda a, b: RW_(.76-1.52*(a0+(a1-a0)*a), b0+(b1-b0)*b), 6, 3, m)))
    G = Frame(RW_(0, .75), (0, 1, 0), RW_(0, 1)-RW_(0, 0)); o, i = rr(1.215, .435, .045, 5), rr(1.165, .385, .030, 5); P.append(stack(G, [(o, -.004), (o, .010), (i, .010), (i, -.020)], 'black', cap=False, angle=30))
    P += [box(G.at(s*.200, 0, -.004), .026, .39, .014, 'black') for s in (-1, 1)]+[box(G.at(0, .0, -.016), .010, .39, .006, 'black'), slab(G.at(.200, -.02, .003), .022, .060, .010, .005, .002, 'button', 3), slab(G.at(0, .222, .004), .20, .026, .022, .008, .003, 'plasticd', 3)]
    return P
def tunnel_sdf(x, y, z):
    ay = np.abs(y); d = smax(smax(z-.460, ay-.134, .022), np.maximum(.35-x, x-1.90), .01); d = smin(d, smax(smax((z-.460)-.42*(x-1.62), ay-.158, .022), np.maximum(z-.598, x-1.90), .012), .03)
    d = smin(d, sbox((x, y, z), (.74, 0, .505), (.180, .118, .105), .024), .008); d = smax(d, -np.maximum(np.abs(z-.580)-.002, -smax(np.abs(x-.74)-.172, ay-.110, .02)), .001)
    for cx in (1.292, 1.198): d = smax(d, -np.maximum(np.sqrt((x-cx)**2+(y+.062)**2)-.0375, .385-z), .004)
    return smax(d, -np.maximum(np.maximum(np.abs(y-HB[1])-.012, np.abs(x-1.09)-.095), .44-z), .004)
def console():
    P = [sdf_piece(tunnel_sdf, (.33, -.18, .25), (1.92, .18, .64), .0042, 1300, 'plastic', matfn=lambda c, n: ['hide' if z > .582 and x < .95 else 'plastic' for x, y, z in c])]+gate(RF, .070, .100)
    for x in (1.292, 1.198): c = lambda r: circ(r, 32); P.append(stack(Frame((x, -.062, .460), YR, (1, 0, 0)), [(c(.0420), -.002), (c(.0420), .0022), (c(.0405), .0034), (c(.0385), .0034), (c(.0372), .001), (c(.0368), -.020)], ['satin']*3+['black']*2, cap=False, dens=1.2)); P.append(stack(Frame((x, -.062, .386), YR, (1, 0, 0)), [(c(.030), 0), (c(.030), .003), (c(.027), .004)], 'rubber'))
    e = rr(.196, .320, .020, 5); F = Frame((.74, 0, .6105), YR, (1, 0, 0)); P.append(stitches(F(np.hstack([np.vstack([e, e[:1]]), np.zeros((len(e)+1, 1))])), F.n, .006, .012)); return P
def bonnet():
    """High bonnet with a raised middle and long front edge: as pickup.glb, 4 cm higher so that it is well seen over the dashboard."""
    pr = [(0, .004), (.20, .002), (.400, -.004), (.420, -.006), (.434, -.011), (.446, -.021), (.460, -.025), (.62, -.031), (.745, -.040), (.753, -.044), (.758, -.044), (.766, -.040), (.80, -.046), (.835, -.062), (.856, -.086), (.866, -.130), (.868, -.32)]
    X = [(2.215, .925), (2.225, .938), (2.5, .945), (2.72, .943), (2.90, .934), (3.05, .920), (3.13, .908), (3.17, .896), (3.215, .872), (3.25, .840), (3.28, .790), (3.29, .60)]; q = [(-y, z) for y, z in pr[:0:-1]]+pr; n = len(q); V = []; f = []
    for x, h in X: k = sstep(2.95, 3.29, x); V += [(x-.10*(abs(y)/.8)**3*k, y*(1-.05*k), max(h+z, .50)) for y, z in q]
    for i in range(len(X)-1): f += [(i*n+j, i*n+j+1, (i+1)*n+j+1, (i+1)*n+j) for j in range(n-1)]
    p = Piece(V, f, 'paint', None, 1, 40); m = sum(np.cross(p.v[g[1]]-p.v[g[0]], p.v[g[2]]-p.v[g[0]])[2] for g in p.f); return p if m > 0 else Piece(V, [g[::-1] for g in f], 'paint', None, 1, 40)
def outside_parts():
    P = [C.face_to(surf(lambda a, b: vec(2.150+.085*b, -.80+1.6*a, .936-.036*b-.030*(2*a-1)**4), 14, 2, 'plasticd'), (2.1, 0, 3))]
    for s in (-1, 1): P += [quad(Frame((2.190, s*(.14+.026*i), .9205), YR, (1, 0, -.42)), .010, .050, 'void', .004, 1) for i in range(18)]
    return P
def seat(s):
    """Graphite seat with raised, ribbed brown cushions in the middle."""
    f = C.seat_sdf; a = math.radians(15); c, k = math.cos(a), math.sin(a); wave = lambda t: .0045*np.abs(np.sin(t*math.pi/.075))**.6
    def cush(x, y, z): return smax(f(x, y, z)-.0055-wave(x-.90), sbox((x, y, z), (1.118, 0, .57), (.222, .148, .10), .030), .010)
    def back(x, y, z): X = (x-.80)*c+(z-.50)*k; Z = -(x-.80)*k+(z-.50)*c; return smax(f(x, y, z)-.0055-wave(Z-.09), sbox((X, y, Z), (.10, 0, .325), (.10, .142, .225), .030), .010)
    out = lambda p: f(*p.T) > -.0030                                                              # leave out what lies in the seat: it would bake black
    P = [sdf_piece(f, (.50, -.30, .33), (1.42, .30, 1.33), .0065, 2300, 'graph'), sdf_piece(cush, (.87, -.17, .44), (1.37, .17, .62), .0045, 700, 'brown', 1.1, keep=out), sdf_piece(back, (.62, -.17, .52), (1.02, .17, 1.12), .0045, 900, 'brown', 1.1, keep=out)]
    return [p.moved((0, s, 0)) for p in P]

# ---- everything (names, pivots and kinds as in the 4x4) ----------------------------------------------------
def build_all():
    O = {}
    def add(name, P, atlas, origin=(0, 0, 0), parent=None, kind='baked', **ex): O[name] = build_object(name, P, atlas, origin, parent, kind, ex); return O[name]
    mv = lambda p, F, G, k=1: Piece(G(np.stack(F.local(*p.v.T), 1)*k), p.f, p.mat, None, p.dens, p.angle, p.uv); Z = [0, 0, 1]
    add('dash', dash(), 'front'); print('dash')
    add('cluster', [quad(CF, .34, .13, 'face')], None, CF.o, kind='face'); add('cluster_lens', [quad(CF.at(0, -.001, .012, tilt=4), .345, .126, 'glass')], None, CF.o, kind='glass')
    M = SCR.at(0, 0, .0064); add('screen', [quad(M, .190, .110, 'screen')], None, M.o, kind='screen')
    hz, _ = C.hazard(); H = HZ.at(0, 0, .0018); add('hazard', [mv(p, C.SF.at(0, .1, .0045), H, .88) for p in hz], 'moving', H.o, axis=gl(DN))
    add('steering', steering(), 'moving', WC, axis=gl(WF.n)); add('horn_pad', horn_pad(), 'moving', WC, O['steering'], push=gl(-WF.n*.0035)); print('wheel')
    for n, s in (('stalk_left', -1), ('stalk_right', 1)): add(n, C.stalk(s), 'moving', WF(vec(s*.045, .010, -.085)), axis=gl(WF.n))
    O['lever'] = empty('lever', LP); O['lever']['axis'] = Z; m, kf = lever_manual(); add('lever_manual', m, 'moving', LP, O['lever']); add('knob_face', kf, None, kf[0].v.mean(0), O['lever_manual'], 'face')
    add('gate_manual', gate(GF, .124, .150), 'moving', GP); add('selector', [Piece((p.v-C.LP)*[1.15, 1.15, 1.18]+LP, p.f, p.mat, None, p.dens, p.angle) for p in C.lever_auto()], 'moving', LP, axis=Z)
    ga, gf = C.gate_auto(); Q = lambda p: mv(p, C.GF, GF); add('gate_auto', [Q(p) for p in ga], 'moving', GP); gf = [Q(p) for p in gf]; add('gate_face', gf, None, gf[0].v.mean(0), O['gate_auto'], 'face')
    add('lever_range', J.lever_range(), 'moving', RP_, axis=Z, low=.30); add('handbrake', [Piece((p.v-C.HB)*1.22+HB, p.f, p.mat, None, p.dens, p.angle) for p in C.handbrake()], 'moving', HB, axis=Z)
    for n, y, w, h, b, t, kw in (('pedal_clutch', .480, .080, .076, 4, .10, {}), ('pedal_brake', .365, .086, .076, 4, .08, {}), ('pedal_gas', .240, .058, .120, 6, .06, dict(px=1.93, pz=.405, tilt=34))): p, piv = C.pedal(y, w, h, b, t, **kw); add(n, p, 'moving', piv, axis=Z)
    for n in KN: P, F = J.rotary(n); mats(P[:1], plasticd='satin'); add(n, P, 'moving', F.o, axis=gl(DN))
    for n, u in RK.items(): F = SF(u, RZ, .0010); add(n, rocker_body(F, RW, RH, RP[n], .0092), 'moving', F.o, axis=Z)
    for k, n in enumerate(('switch_window_l', 'switch_window_r')): P, F = win_switch(k); add(n, P, 'moving', F.o, axis=Z)
    add('switch_start', [stack(ST, [(circ(.0182, 32), -.002), (circ(.0182, 32), .0052), (circ(.0172, 32), .0066), (circ(.0150, 32), .0060)], ['black', 'satin', 'gloss'], capmat='gloss', dens=1.8)]+picto(ST.at(0, 0, .0062), 'start', .0092, 'red'), 'moving', ST.o, push=gl(-DN*.003))
    P, B, piv = glovebox(); add('glovebox', P, 'front', piv, axis=Z); add('glovebox__b', B, 'front', piv, pose=1.15)
    for n in VS: P, B, piv = J.visor(n); add(n, P, 'cabin', piv, axis=Z); add(n+'__b', B, 'cabin', piv, pose=1.60)
    for n in WP: P, o = J.wiper(n); add(n, P, 'cabin', o, axis=gl(WN))
    P, o = belt(); P.append(sweep([(.772, .708, 1.165), (.80, .64, 1.12)], (.3, -.6, .7), rr(.046, .0022, .0009, 1), 'web')); add('belt', P, 'cabin', o); stow, o = belt_off(); add('belt_off', stow, 'cabin', o)
    g = Piece([(x, .792, z) for x, z in PANE], [(0, 1, 2, 3, 4)], 'glass'); g.uv = np.array([(p[0]/2, p[1]/2) for p in PANE]); o = vec(1.38, .792, 1.16)
    e = sweep([(PANE[2][0], .792, 1.407), (.806, .792, 1.407)], (0, 0, 1), np.array([(-.0024, -.003), (.0024, -.003), (.0024, .003), (-.0024, .003)]), 'edge')
    for n, k in (('window_l', 1), ('window_r', -1)): m = (lambda p: p) if k > 0 else (lambda p: p.mirrored()); add(n, [m(g)], None, o*[1, k, 1], kind='glass', slide=[0, -.42, 0]); add(n+'_edge', [m(e)], 'cabin', O[n]['wpos'], O[n])
    mc = vec(1.560, 0, 1.352); n = unit(unit(EYE-mc)+unit(vec(-1, 0, .02))); u = unit(np.cross((0, 0, 1), n)); MF = Frame(mc, u, np.cross(n, u), n); q = lambda w, h, r: rr(w, h, r, 5)
    P = [stack(MF, [(q(.19, .045, .016), -.034), (q(.246, .074, .020), -.022), (q(.260, .085, .022), .000), (q(.256, .081, .021), .005), (q(.247, .072, .017), .005), (q(.243, .068, .015), .001)], 'plasticd', cap=False, base=True, angle=50, dens=1.3), tube([MF(vec(0, 0, -.025)), (1.612, 0, 1.392), (1.648, 0, 1.424)], .010, 'black', (0, 1, 0), 10, 6), slab(Frame(ws(0, .925)+WN*.003, YR, WV), .060, .080, .026, .016, .006, 'black', 4), slab(MF.at(0, -.045, -.012), .034, .010, .010, .003, .001, 'black', 2)]
    add('mirror_mid_housing', P, 'moving', mc); add('mirror_mid', [quad(MF.at(0, 0, .0012), .244, .069, 'mirror', .015, 5)], None, mc, kind='mirror')
    for s, nm in ((1, 'left'), (-1, 'right')): F, rim, bk, mg = mirror_side(s); add(f'mirror_{nm}_trim', rim, 'cabin'); add(f'mirror_{nm}_housing', bk, 'cabin', F.o); add(f'mirror_{nm}', [mg], None, F.o, kind='mirror')
    add('bonnet', [bonnet()], None, kind='paint'); print('small parts')
    door = sdf_piece(door_sdf, (-.52, .60, .26), (2.18, .84, .97), .0056, 2500, 'plastic', matfn=door_mat); S_ = sides(); Cc = [door, door.mirrored()]
    for p in S_: Cc += [p, p.mirrored()]
    Cc += roof()+outside_parts()+[p.mirrored() for p in stow]+console()
    Cc.append(stack(WFR.at(0, .008, 0), [(rr(.082, .056, .008), -.004), (rr(.082, .056, .008), .0020), (rr(.079, .053, .007), .0032), (rr(.075, .049, .006), .0032)], 'gloss', dens=1.3))
    F = Frame((.985, .112, .500), unit([.2, -.75, -.65]), unit([-.75, -.3, .2])); Cc.append(sweep([(.93, .118, .40), (.985, .118, .492)], (0, 1, 0), rr(.030, .016, .004, 2), 'black')); Cc.append(slab(F, .020, .020, .006, .003, .001, 'red'))
    Cc.append(sdf_piece(C.bench_sdf, (-.42, -.68, .30), (.55, .68, 1.20), .0085, 600, 'graph')); Cc += seat(-.38); add('cabin', Cc, 'cabin'); add('seat_driver', seat(.36), 'cabin', (.80, .36, .50)); print('cabin'); return O
