"""Geometry of the city car cockpit (own design, no brand): slim dashboard in two tones with a light band, round vents,
a screen that stands free, three round knobs, thin pillars, raked windscreen.  Axes and eye point as in cockpit_parts.py."""
import cockpit_lib as L
from cockpit_lib import *
import cockpit_parts as C, cockpit_jeep_parts as J
from cockpit_jeep_parts import WC, WF, DU, DR, CF, YR, IN, gl, picto, poly

MATS.update({
    'insert':  (S(196, 189, 177), .36, '', 0, 0, .5),               # light band across the dashboard and the doors
    'low':     (S(82, 81, 80), .56, 'grain', .7, 0, .38),
    'seam':    (S(20, 20, 22), .7, '', 0, 0, .2),
    'fab':     (S(122, 123, 126), .93, 'fabric', 1.1, 0, .12),
    'fabd':    (S(60, 62, 67), .93, 'fabric', 1.0, 0, .12),
    'pipe':    (S(212, 205, 192), .8, 'cloth', .5, 0, .2),
    'gaiter':  (S(40, 40, 43), .6, 'leather', .8, 0, .35),
})
def remap(P, **m): return [Piece(p.v, p.f, [m.get(k, k) for k in p.mat], p.nrm, p.dens, p.angle, p.uv) for p in P]
mv = lambda p, F, G: Piece(G(np.stack(F.local(*p.v.T), 1)), p.f, p.mat, None, p.dens, p.angle, p.uv)

# ---- frames -------------------------------------------------------------------
def ws(y, t): return vec(2.245-.14*y*y, y, .985-.03*y*y)*(1-t)+vec(1.515-.12*y*y, y, 1.425-.06*y*y)*t
WV = unit(ws(0, 1)-ws(0, 0)); WN = unit(np.cross(YR, WV))
A0, A1 = vec(2.172, .728, .970), vec(1.467, .645, 1.400)                            # windscreen pillar, along the edge of the glass
def bow(y): a = np.abs(y)-.16; return .045*(a+np.sqrt(a*a+.0036))                    # the ends of the dashboard sweep forward
ZL = .835; ZB = (.8405, .9055); ZV = .873; SY = -.055
def fx(y, z): return bow(y)+np.where(np.asarray(z) > ZL, 1.714+.10*(z-.875), 1.722+.10*(ZL-z))
def on(y, z, off=0):
    """Frame on the face of the dashboard."""
    e = .002; g = lambda dy, dz: float(fx(y+dy, z+dz)); zz = -e if z < ZL else e
    F = Frame((g(0, 0), y, z), (-(g(e, 0)-g(-e, 0))/(2*e), -1, 0), ((g(0, zz)-g(0, 0))/zz, 0, 1)); F.v = unit(np.cross(F.n, F.u)); return F.at(0, 0, off)
KS = .15; SV = unit([KS, 0, 1])
def SF(u, z, off=0): return Frame((1.700+(z-.74)*KS, SY-u, z), YR, SV).at(0, 0, off)   # face of the centre stack
VY = (.672, SY+.140, SY-.140, -.672); VR = .0315
GB = (-.466, .726, .398, .158)
TF = SF(0, .833, .017)                                                              # back of the screen
SCR = TF.at(0, .002, .0128); ST = SF(.137, .738, .0035); HZ = SF(-.030, .738, .0035)

# ---- dashboard ------------------------------------------------------------------------
def dash_sdf(x, y, z):
    ay = np.abs(y); f = fx(y, z); t = x+.14*y*y; zt = .948+.026*sstep(2.02, 2.20, t)-.008*(ay/.75)**2
    d = smax(f+.055*sstep(.675, .590, z)-x, z-zt, .040); d = smax(d, .594-z, .02)
    d = smin(d, np.sqrt((x-bow(y)-1.7315)**2+(z-.9285)**2)-.0205, .012)               # soft lip over the band
    # centre stack flows down into the console
    s = sbox((x-(z-.74)*KS, y, z), (1.80, SY, .655), (.100, .176, .1775), .018); s = np.maximum(s, x-1.9); d = smin(d, s, .010)
    # pod round the instruments, rounded off at the back
    k = sstep(1.74, 1.98, x); p = 3.4; hw, hh = .214-.02*k, .116-.050*k; e = (np.maximum((np.abs(y-.36)/hw)**p+(np.maximum(np.abs(z-.862), 1e-4)/hh)**p, 1e-6)**(1/p)-1)*hh
    d = smin(d, smax(smax(e, 1.664+(.978-z)*.20-x, .014), x-1.99, .02), .014)
    u, v, n = CF.local(x, y, z); nn = np.maximum(n, 0); r = smax(np.abs(u)-.1735-.11*nn, v-.0675+.045*nn, .030); r = smax(r, -v-.068-.36*nn, .030); r = smax(r, e+.0105, .010); d = smax(d, -np.maximum(r, -n-.004), .004)
    for yy in VY: F = on(yy, ZV); u, v, n = F.local(x, y, z); d = smax(d, -np.maximum(np.sqrt(u*u+v*v)-VR-.001, -n-.05), .002)
    F = on(GB[0], GB[1]); u, v, n = F.local(x, y, z); d = smax(d, -sbox((u, v, n), (0, 0, 0), (GB[2]/2-.008, GB[3]/2-.008, .17), .012), .003)
    u, v, n = SF(0, .562).local(x, y, z); d = smax(d, -sbox((u, v, n), (0, 0, 0), (.125, .028, .085), .014), .005)
    d = smax(d, -np.maximum(np.maximum(np.abs(t-2.105)-.012, ay-.40), .935-z), .004)
    return np.maximum(np.maximum(np.maximum(d, ay-.757), t-2.235), .47-z)
def dash_mat(c, n):
    out = []; U = CF.local(*c.T); G = on(GB[0], GB[1]).local(*c.T); H = SF(0, .562).local(*c.T)
    for i, (x, y, z) in enumerate(c):
        m = 'low' if z < .87 and not (abs(y-.36) < .216 and x < 1.75 and z > .74) else 'pad'
        if abs(U[0][i]) < .19 and -.10 < U[1][i] < .070 and -.01 < U[2][i] < .11 and z < .972: m = 'plasticd'
        if G[2][i] < -.006 and abs(G[0][i]) < GB[2]/2 and abs(G[1][i]) < GB[3]/2: m = 'fabd'
        if H[2][i] < -.008 and abs(H[0][i]) < .13 and abs(H[1][i]) < .03: m = 'plasticd'
        if abs(x+.14*y*y-2.105) < .0125 and abs(y) < .40 and z < .955 and n[i][2] < .9: m = 'void'
        out.append(m)
    return out
def band(y0, y1, holes):
    """The light band: bevelled edges, round holes for the vents.  y0 > y1."""
    P = []; o = .0032; z0, z1 = ZB; ins = .0016; w = .040; at = lambda y, z, n: on(y, z, n).o; ys = [y0]
    def strip(a, b): n = max(1, int(abs(a-b)/.05)); P.append(surf(lambda u, v: at(a+(b-a)*u, z0+ins+(z1-z0-2*ins)*v, o), n, 1, 'insert', dens=1.2))
    for h in holes: ys += [h+w, h-w]
    ys.append(y1)
    for i in range(0, len(ys), 2): strip(ys[i], ys[i+1])
    for h in holes:
        a, b = z0+ins-ZV, z1-ins-ZV; n = 9; q = [(-w+2*w*i/n, a) for i in range(n)]+[(w, a+(b-a)*i/n) for i in range(n)]+[(w-2*w*i/n, b) for i in range(n)]+[(-w, b-(b-a)*i/n) for i in range(n)]
        N = len(q); V = [at(h-u, ZV+v, o) for u, v in q]+[at(h-VR*u/math.hypot(u, v), ZV+VR*v/math.hypot(u, v), o) for u, v in q]; P.append(Piece(V, [(i, (i+1) % N, N+(i+1) % N, N+i) for i in range(N)], 'insert', None, 1.2))
    n = int(abs(y0-y1)/.03)
    for (za, na), (zb, nb), m in (((z1-ins, o), (z1, .0016), 'insert'), ((z1, .0016), (z1+.001, -.004), 'seam'), ((z0, .0016), (z0+ins, o), 'insert'), ((z0-.0022, .0024), (z0, .0024), 'satin'), ((z0-.0022, -.012), (z0-.0022, .0024), 'satin')):
        P.append(surf(lambda u, v: vec(float(fx(y0+(y1-y0)*u, max(za+(zb-za)*v, ZL+.001))), y0+(y1-y0)*u, za+(zb-za)*v)-vec(1, 0, 0)*(na+(nb-na)*v), n, 1, m, angle=30))
    return P
def round_vent(F):
    """Ball vent in a bright ring, blades cut to the circle, a small wing in the middle."""
    c = lambda r: circ(r, 24); r = VR
    P = [stack(F, [(c(r+.0022), .001), (c(r+.0022), .0056), (c(r+.0012), .0070), (c(r-.0006), .0070), (c(r-.0024), .0052), (c(r-.0030), .0010), (c(r-.0034), -.040)], ['satin']*4+['plasticd', 'black'], capmat='void', dens=1.4)]
    G = F; q = r-.0036
    for i in range(-2, 3):
        v = i*.0112; w = math.sqrt(q*q-v*v)*2; H = G.at(0, v, -.004, tilt=-20); t, d = .0030, .014; sec = [(-d, -t*.4), (-.002, -t*.5), (0, 0), (-.002, t*.5), (-d, t*.4)]; k = len(sec)
        P.append(Piece(H(np.array([(x*w/2, b, a+(-.0015 if i else 0)) for x in (-1, 1) for a, b in sec])), [(j, k+j, k+j+1, j+1) for j in range(k-1)], 'plasticd', None, 1.4, 60))
    P.append(box(G.at(0, 0, -.015), .0026, 2*q, .018, 'black')); P.append(slab(G.at(0, 0, -.0045), .017, .0085, .0062, .0036, .0012, 'insert', 3, 1.7)); return P

# knobs: a ring that turns round a still middle with the picture on it
KN = {'switch_light': (on(.668, .772, .0032), .0235, 60), 'switch_fan': (SF(-.098, .664, .0040), .0255, 120), 'switch_temp': (SF(.098, .664, .0040), .0255, 0)}; AIR = SF(0, .664, .0040)
def rotary(F, r, a0):
    n = 36; a = np.arange(n)*2*math.pi/n; g = r*(1-.030*(np.arange(n) % 2)); q = np.stack([g*np.cos(a), g*np.sin(a)], 1); c = lambda k: circ(r*k, n)
    P = [stack(F, [(c(1.10), .0003), (c(1.10), .0030), (c(1.06), .0042), (c(1.0), .0042)], 'satin', cap=False, dens=1.4), stack(F, [(q, .0040), (q*.975, .0170), (c(.93), .0190), (c(.80), .0196), (c(.74), .0190), (c(.72), .0050)], ['button', 'button', 'button', 'button', 'black'], cap=False, dens=1.5, angle=26)]
    G = F.at(rot=a0); P.append(slab(G.at(0, r*.865, .0184), .0028, r*.21, .0022, .0010, .0005, 'light', 2, 2.0)); return P
def still(F, r, kind, marks):
    c = lambda k: circ(r*k, 30); P = [stack(F, [(c(1.17), -.002), (c(1.17), .0008), (c(1.13), .0012)], 'black', dens=1.3), stack(F, [(c(.71), .0), (c(.71), .0140), (c(.66), .0154), (c(.55), .0150)], 'button', dens=1.6)]
    P += picto(F.at(0, 0, .0150), kind, r*.36) if kind else C.icon(F.at(0, .0045, .0150), 'up', .0036)+C.icon(F.at(0, -.0045, .0150), 'down', .0036)
    for ang, col, big in marks: G = F.at(rot=ang); P.append(quad(G.at(0, r*1.33, .0004), .0018, .0046 if big else .0028, col))
    return P
RK = {'switch_ac': -.130, 'switch_defrost': -.080, 'switch_fog': .020, 'switch_lock': .070}; RW, RH = .046, .034

def dash():
    P = [sdf_piece(dash_sdf, (1.60, -.77, .46), (2.26, .77, 1.0), .0042, 3400, 'pad', matfn=dash_mat)]
    P += band(.742, .560, VY[:1])+band(.160, -.742, VY[1:])
    for y in VY: P += round_vent(on(y, ZV))
    for a, b in ((-.228, -.744), (.744, .560)): P.append(surf(lambda u, v: (lambda y: vec(float(fx(y, .820))-.0032, y, .8080+.0305*v))(a+(b-a)*u), 10, 1, 'low') if a < 0 else surf(lambda u, v: (lambda y: vec(float(fx(y, .820))-.0012, y, .8130+.0255*v))(a+(b-a)*u), 4, 1, 'low'))
    # joint between the band on the passenger side and its middle part
    P += [Piece([on(-.262+e, z, .0034).o for e, z in ((.0007, ZB[0]), (-.0007, ZB[0]), (-.0007, ZB[1]), (.0007, ZB[1]))], [(0, 1, 2, 3)], 'seam')]
    # ---- the screen: a thin tablet on a foot, in front of the band
    w, h = .165, .0955; P.append(stack(TF, [(rr(w+.018, h+.012, .010, 5), -.004), (rr(w+.032, h+.024, .014, 5), .001), (rr(w+.034, h+.026, .015, 5), .006), (rr(w+.033, h+.025, .0148, 5), .0102), (rr(w+.030, h+.022, .014, 5), .0118), (rr(w+.0006, h+.0006, .002, 5), .0118)], ['plasticd', 'plasticd', 'satin', 'satin', 'gloss'], capmat='gloss', dens=1.4))
    P[-1] = Piece(P[-1].v+TF.v*np.where(np.arange(len(P[-1].v)) >= 5*24, .002, 0)[:, None], P[-1].f, P[-1].mat, None, 1.4, 40)
    P.append(stack(TF.at(0, -.010), [(rr(.120, .050, .012), -.030), (rr(.105, .042, .012), .0)], 'plasticd', cap=False, dens=.6))
    # ---- controls: one dark plate with a bright edge; row of switches, three knobs
    F = SF(0, .6985); w, h = .332, .128; P.append(stack(F, [(rr(w, h, .016, 6), -.002), (rr(w, h, .016, 6), .0022), (rr(w-.0012, h-.0012, .0155, 6), .0034), (rr(w-.0040, h-.0040, .0145, 6), .0034), (rr(w-.0050, h-.0050, .014, 6), .0028)], ['satin']*3+['black'], capmat='plasticd', dens=1.2))
    for n, u in list(RK.items())+[('hz', -.030)]: P += J.rocker_socket(SF(u, .738, .0026), RW, RH)
    P.append(stack(ST, [(circ(.0205, 32), -.0012), (circ(.0205, 32), .0034), (circ(.0192, 32), .0048), (circ(.0178, 32), .0042), (circ(.0176, 32), -.002)], ['satin', 'satin', 'satin', 'black'], capmat='void', dens=1.6))
    P += still(*KN['switch_fan'][:2], 'fan', [(120-60*i, 'mark', 1) for i in range(5)])+still(*KN['switch_temp'][:2], 'temp', [(120-30*i, 'cold' if i < 4 else 'warm' if i > 4 else 'mark', i % 2 == 0) for i in range(9)])
    P += rotary(AIR, .0255, 40)+still(AIR, .0255, None, [(80-40*i, 'mark', 1) for i in range(5)])
    # ---- light knob
    F = on(.668, .772); P.append(stack(F, [(rr(.106, .078, .016, 5), -.002), (rr(.106, .078, .016, 5), .0018), (rr(.103, .075, .015, 5), .0030)], 'plasticd', dens=1.3)); G, r, _ = KN['switch_light']; P += still(G, r, 'light', [])
    for ang, k in ((60, 'O'), (0, 'side'), (-60, 'light')): a = math.radians(ang); P += picto(G.at(-math.sin(a)*.0375, math.cos(a)*.0320, .0), k, .0040)
    # flap under it
    F = on(.655, .686); P += [stack(F, [(rr(.128, .064, .010), -.002), (rr(.128, .064, .010), .0003)], 'seam'), slab(F, .125, .061, .0032, .009, .0014, 'low', 4), slab(F.at(0, .021, .003), .040, .007, .0024, .003, .001, 'plasticd')]
    # ---- frame round the glove box and things lying in it
    F = on(GB[0], GB[1]); P.append(stack(F, [(rr(GB[2]+.005, GB[3]+.005, .013), -.004), (rr(GB[2]+.005, GB[3]+.005, .013), .0006), (rr(GB[2]-.012, GB[3]-.012, .010), .0006), (rr(GB[2]-.016, GB[3]-.016, .010), -.012)], ['seam', 'seam', 'plasticd'], cap=False))
    zf = GB[1]-GB[3]/2+.009; P += [box(Frame((1.845, -.43, zf+.008), YR, (1, 0, 0)).at(rot=7), .150, .105, .014, 'blue_'), box(Frame((1.845, -.43, zf+.017), YR, (1, 0, 0)).at(rot=3), .140, .100, .004, 'white'), box(Frame((1.835, -.60, zf+.012), YR, (1, 0, 0)).at(rot=-12), .060, .100, .024, 'yellow')]
    for sg in (-1, 1): G = CF.at(sg*DU, 0); P.append(stack(G, [(circ(DR+.0044, 38), -.001), (circ(DR+.0044, 38), .0040), (circ(DR+.0030, 38), .0056), (circ(DR+.0006, 38), .0050), (circ(DR-.0008, 38), .001)], ['black', 'insert', 'insert', 'black'], cap=False, dens=1.2))
    for i in range(33): y = -.392+.784*i/32; P.append(box(Frame((2.105-.14*y*y, y, .9505-.008*(y/.75)**2), YR, (1, 0, 0)), .0028, .026, .006, 'plasticd', .5))
    def rs(w, h, r, dv): q = rr(w, h, r, 5); q[:, 1] += dv; return q
    P.append(stack(WF, [(rs(.122, .110, .04, -.02), -.30), (rs(.114, .102, .04, -.012), -.16), (rs(.104, .094, .038, -.006), -.075), (rs(.098, .088, .036, -.004), -.062), (rs(.088, .078, .03, -.004), -.058)], 'plasticd', angle=50))
    # black edge of the windscreen
    for f in (lambda a, b: ws(.735-1.47*a, -.05+.065*b), lambda a, b: ws(.68-1.36*a, .962+.06*b)): P.append(C.face_to(surf(f, 16, 1, 'black', dens=.6), (1, 0, 1.0)))
    return [p for p in P if p is not None]
def glovebox():
    y, z, w, h = GB; F = on(y, z, .0008); piv = on(y, z-h/2+.004, -.004).o; q = lambda e, r=.012: rr(w-e, h-e, r)
    P = [stack(F, [(q(.002), -.010), (q(.002), .0030), (q(.0045), .0046), (q(.030, .011), .0050)], 'low', dens=1.1)]; G = F.at(0, .050, .0049)
    P += [stack(G, [(rr(.092, .026, .010), -.003), (rr(.092, .026, .010), .0012), (rr(.089, .023, .009), .0020), (rr(.084, .018, .008), .0012), (rr(.082, .016, .007), -.006)], 'plasticd', capmat='void', dens=1.3), slab(G.at(0, .0025, -.004), .078, .0095, .0058, .003, .001, 'satin', 3, 1.4)]
    B = [Piece(p.v, [q[::-1] for q in p.f], p.mat, None, .8, 40) for p in [stack(F, [(q(.002), -.010), (q(.040), -.010), (q(.050, .010), -.004)], 'plasticd', dens=.8)]]; return P, B, piv
def hazard():
    P = J.rocker_body(SF(-.030, .738, .0010), RW, RH, None, 0, False); T = SF(-.030, .738, .0010).at(0, -.001, .0114); tri = lambda r: np.array([(r*math.cos(math.radians(a)), r*math.sin(math.radians(a))) for a in (90, 210, 330)])
    for a, b in ((.0118, .0086), (.0060, .0030)): P.append(Piece(T(np.hstack([np.vstack([tri(a), tri(b)]), np.full((6, 1), .0009)])), [(i, (i+1) % 3, 3+(i+1) % 3, 3+i) for i in range(3)], 'red', None, 2.2))
    return P

# ---- steering wheel: thin three spokes ------------------------------------------------------
def steering():
    P = C.steering()[:151]
    def f(u, v, n):
        a = np.abs(u); vc = .004-.060*(a-.05)*(a > .05); s = smax(smax(np.abs(v-vc)-.0165+.0035*sstep(.05, .13, a), np.abs(n+.003+.012*sstep(.06, .165, a))-.0070, .006), a-.166, .004)
        k = np.clip((-v-.04)/.125, 0, 1); l = smax(smax(a-.0190+.0055*np.sin(k*math.pi), np.abs(n+.003+.012*k)-.0070, .006), np.maximum(-v-.165, v+.03), .004)
        h = smax(np.sqrt((u/.066)**2+((v+.004)/.058)**2)*.06-.06, np.abs(n+.008)-.013, .008); return smin(smin(s, l, .024), h, .014)
    P.append(sdf_piece(lambda x, y, z: f(*WF.local(x, y, z)), WC-.19, WC+.19, .0024, 1150, 'plasticd', 1.3))
    for s in (-1, 1):                                                          # light inlay and two buttons on each spoke
        B = WF.at(s*.1165, .0005, -.0022, yaw=s*7.5); P.append(stack(B.at(rot=-s*3), [(rr(.066, .0245, .009, 5), -.004), (rr(.066, .0245, .009, 5), .0010), (rr(.064, .0225, .0085, 5), .0020)], 'insert', dens=1.5))
        for i, k in enumerate(('minus', 'plus') if s < 0 else ('left', 'right')): G = B.at((i-.5)*.029, -s*(i-.5)*.0015, .0020); P.append(slab(G, .0235, .0165, .0024, .006, .0008, 'button', 4, 1.6)); P += C.icon(G.at(0, 0, .0024), k, .0030)
    P.append(slab(WF.at(0, -.108, -.0005, tilt=-6), .0125, .062, .0032, .005, .0010, 'insert', 4, 1.4)); return P
def horn_pad():
    def pad(u, v, n):
        o = np.sqrt((u/.0600)**2+((v+.003)/.0520)**2)*.055-.055; r2 = (u/.0600)**2+((v+.003)/.0520)**2; dome = .0200-.0075*r2; o = smax(o, np.maximum(n-dome, -n-.002), .009)
        return o
    P = [sdf_piece(lambda x, y, z: pad(*WF.local(x, y, z)), WC-.08, WC+.08, .0019, 760, 'horn', 1.4)]; a = np.arange(40)*math.pi/20; k = .76; P.append(sweep(WF(np.stack([.0600*k*np.cos(a), .0520*k*np.sin(a)-.003, np.full(40, .0200-.0075*k*k+.0001)], 1)), WF.n, circ(1, 4)*[.0009, .0004], 'seam', closed=True, dens=1.4, angle=80)); return P+picto(WF.at(0, -.003, .02015), 'horn', .0090, 'mark')

# ---- levers --------------------------------------------------------------------------------
LP, HB = C.LP, C.HB
def lever_manual():
    F = C.tilted(LP, 14); c = lambda r: circ(r, 22); P = remap(C.lever_manual()[0][:1], seatside='gaiter')
    P.append(stack(F, [(c(.0130), .122), (c(.0140), .125), (c(.0140), .131), (c(.0110), .134), (c(.0072), .135), (c(.0068), .165)], ['insert']*3+['black', 'chrome'], cap=False, dens=1.3))
    z0, R = .189, .0262; pr = [(R*math.sin(a), z0-R*math.cos(a)*1.02) for a in np.radians(np.linspace(18, 138, 10))]; P.append(stack(F, [(c(r), z) for r, z in pr], 'leather', cap=False, dens=1.5, angle=60)); r, z = pr[-1]
    P.append(stack(F, [(c(r*1.005), z-.0004), (c(r), z+.0010), (c(r-.0012), z+.0015), (c(r-.0018), z+.0008)], 'insert', capmat='gloss', dens=1.4)); r -= .0019; return P, [quad(F.at(0, 0, z+.0012), 2*r, 2*r, 'face', r*.995, 6)]
def tunnel_sdf(x, y, z):
    """Low console: two cups, long slot of the hand brake, small bin at the back."""
    ay = np.abs(y); zt = .448+.083*sstep(1.30, 1.49, x); w = .094+.034*sstep(1.40, 1.66, x); d = smax(smax(z-zt, ay-w, .022), np.maximum(.62-x, x-1.84), .02); d = smin(d, smax(smax(z-.38, ay-.13, .04), .36-x, .02), .04)
    for cx in (1.265, 1.175): d = smax(d, -np.maximum(np.sqrt((x-cx)**2+y*y)-.0365, .395-z), .004)
    d = smin(d, sbox((x, y, z), (.70, 0, .46), (.075, .088, .040), .02), .012); d = smax(d, -sbox((x, y, z), (.70, 0, .50), (.055, .065, .06), .014), .004)
    return d

# ---- wipers, visors, mirrors: the shapes of the 4x4 at the places of this car --------------------------
def wiper(n):
    y0 = .500 if n == 'wiper_l' else -.050; u = unit(ws(y0-.48, .02)-ws(y0, .02)); nn = unit(np.cross(u, WV)); o = ws(y0, .016)-nn*.022
    J.YR, J.WV, J.WN, J.WP = u, unit(np.cross(nn, u)), nn, {n: o}
    try: P, o = J.wiper(n)
    finally: J.YR = YR
    return [Piece(p.v+np.outer(np.maximum((p.v-o) @ u-.03, 0)*.12, u), p.f, p.mat, None, p.dens, p.angle) for p in P], o, nn
J.VS = {'visor_l': (vec(1.468, .352, 1.424), .36), 'visor_r': (vec(1.468, -.358, 1.424), .36)}
MC = {1: vec(1.925, .965, 1.030), -1: vec(1.895, -.965, 1.030)}
def mirror_side(s):
    n = unit([-1, -s*.36, .04]); u = unit(np.cross((0, 0, 1), n)); F = Frame(MC[s], u, np.cross(n, u), n); q = lambda e: rr(.206+e, .131+e, max(.004, .046+e*.4), 5)
    rim = [stack(F, [(q(.024), -.030), (q(.027), -.006), (q(.023), .006), (q(.015), .009), (q(.007), .008), (q(-.002), .002)], 'plasticd', cap=False, angle=50, dens=1.2)]
    a, b = F(vec(s*.085, -.045, -.030)), vec(2.03, s*.792, .972); rim.append(sweep(bez([a, (a+b)/2+vec(.008, 0, -.010), b], 6), (0, 0, 1), rr(.062, .034, .012, 3), 'plasticd', dens=.8, angle=50))
    back = stack(Frame(F.o, -F.u, F.v, -F.n), [(q(.024), .030), (q(.014), .064), (q(-.016), .090), (q(-.06), .106)], 'plasticd', angle=60); return F, rim, [back], quad(F, .206, .131, 'mirror', .046, 7)

# ---- doors, pillars, roof ------------------------------------------------------------------------
YD = .750; J.YD = YD
def door_sdf(x, y, z):
    yi = YD-.006*sstep(.86, .80, z)+.010*sstep(.62, .56, z); d = smax(yi-y, z-.946, .022); d = np.maximum(np.maximum(d, y-.83), .27-z); d = smax(d, -np.maximum(np.maximum(np.abs(y-.792)-.007, .80-z), np.maximum(.79-x, x-2.26)), .002)
    arm = sbox((x, y, z-.10*(x-1.55)-.695), (1.325, .712, 0), (.302, .042, .027), .018); d = smin(d, arm, .014)
    pk = sbox((x, y, z), (1.36, .738, .385), (.46, .036, .075), .022); d = smin(d, pk, .016); d = smax(d, -sbox((x, y, z), (1.36, .732, .445), (.43, .016, .065), .008), .004); d = smin(d, sbox((x, y, z), (.18, .738, .64), (.46, .036, .030), .02), .02)
    return smax(d, -np.maximum(np.abs(x-.782)-.003, YD+.010-y), .003)
def door_mat(c, n): return ['pad' if z > .872 else 'low' for x, y, z in c]
def edge_(z, s=1):
    """Front edge of the side window, just behind the pillar as the driver sees it: left (1) and right (-1) differ."""
    return 2.279-.648*(z-.944)/.561 if s > 0 else 2.190-.697*(z-.961)/.469
def pane(s): return [(edge_(.955, s), .905), (edge_(.955, s), .955), (edge_(1.425, s), 1.425), (.805, 1.425), (.805, .905)]
def sides(s_):
    edge_ = lambda z: globals()['edge_'](z, s_)
    P = []; a = np.arange(12)*2*math.pi/12; sec = np.stack([np.sign(np.cos(a))*np.abs(np.cos(a))**.7, np.sign(np.sin(a))*np.abs(np.sin(a))**.7], 1); D = IN(YD)
    # thin pillar and roof rail in one light sweep, black seal behind it
    pts = [A0+(A1-A0)*t for t in (-.14, .1, .35, .6, .84, .97)]+[vec(1.36, .660, 1.427), vec(1.15, .672, 1.432), vec(.70, .678, 1.432), vec(.1, .678, 1.428), vec(-.42, .680, 1.40)]; path = bez(pts, 19); inw = [unit(vec(p[0]-(.55 if p[0] > 1.45 else 0), 0, 1.10)-p) for p in path]
    P.append(sweep(path, inw, sec, 'trim', scale=[(.0265+.010*sstep(1.9, 2.25, p[0])+.004*sstep(1.45, 1.2, p[0]), .017) for p in path], dens=1.1, angle=60))
    bk = [A0+(A1-A0)*t+vec(.012 if s_ > 0 else -.022, .034, -.006) for t in (-.14, .25, .6, .97)]+[vec(1.36, .715, 1.445), vec(.8, .725, 1.452), vec(-.45, .725, 1.440)]; P.append(sweep(bez(bk, 10), (-.3, -1, -.1), sec*[.034, .020], 'black', dens=.8, angle=60))
    pc = [vec(edge_(.952), .776, .950), vec(edge_(.975), .776, .975), vec(edge_(1.40), .776, 1.400), vec(edge_(1.418)-.03, .776, 1.420), vec(.83, .776, 1.420), vec(.806, .776, 1.400), vec(.806, .776, .960), vec(.83, .776, .950)]; P.append(sweep(pc, (0, -1, 0), sec*[.012, .010], 'rubber', closed=True, dens=.9, angle=30))
    P.append(C.face_to(surf(lambda u, v: (lambda q: q*(1-v)+vec(edge_(q[2]), .778, q[2])*v)(A0+(A1-A0)*(-.05+1.05*u)+vec(0, .010, 0)), 8, 1, 'black', dens=.7), (1, 0, 1.0)))
    # corner piece that carries the mirror
    q = np.array([(edge_(.95)+.02, .938), (edge_(1.105)+.02, 1.105), (edge_(1.105)-.010, 1.112), (edge_(1.105)-.045, 1.085), (edge_(1.105)-.075, .938)]); P.append(C.face_to(poly(D.at(0, 0, 0), q, .012, 'plasticd'), (1, 0, 1))); m = q[2:]; P += [Piece([(x, YD-e, z) for e in (.012, -.03) for x, z in m], [(0, 1, 4, 3), (1, 2, 5, 4)], 'plasticd')]
    P[-1] = C.face_to(P[-1], (1.0, 0, 1.0))
    # posts behind the front doors and at the back
    P.append(sweep(bez([(.755, .700, 1.425), (.755, .735, 1.25), (.755, .752, .93)], 6), (0, -1, 0), sec*[.050, .018], 'trim', angle=60)); P.append(sweep([(.755, .758, .95), (.755, .752, .28)], (0, -1, 0), sec*[.060, .018], 'low', angle=60, dens=.6))
    P.append(slab(Frame((.755, .7225, 1.165), (1, 0, 0), (0, -.10, 1)), .030, .075, .006, .008, .002, 'low'))
    P.append(sweep([(-.30, .725, 1.43), (-.50, .755, .93)], (.4, -1, 0), sec*[.095, .024], 'trim', angle=60, dens=.6)); P.append(sweep([(.72, .775, .948), (-.5, .775, .948)], (0, 0, 1), rr(.05, .012, .004, 2), 'rubber', dens=.6)); P.append(sweep([(.70, .758, 1.424), (-.40, .758, 1.424)], (0, -1, 0), sec*[.020, .016], 'rubber', angle=30, dens=.6))
    # ---- door card: the light band goes on, cloth panel, handle, pull, speaker
    P.append(slab(D.at(1.515, .8525, .003), 1.10, .021, .0045, .006, .0016, 'insert', 3, 1.1)); P.append(slab(D.at(1.515, .8395, .004), 1.10, .0022, .0035, .001, .0005, 'satin', 1))
    P.append(slab(D.at(1.215, .7665, .004), .60, .098, .0060, .020, .003, 'fab', 5, 1.1)); rm = rr(.600, .098, .020, 5); P.append(sweep(D.at(1.215, .7665, .0085)(np.hstack([rm, np.zeros((len(rm), 1))])), (0, -1, 0), circ(1, 4)*.0026, 'pipe', closed=True, dens=.9, angle=70))
    F = D.at(1.660, .775, .005); P.append(stack(F, [(rr(.150, .052, .020, 5), -.001), (rr(.150, .052, .020, 5), .0035), (rr(.146, .048, .019, 5), .0045), (rr(.138, .040, .016, 5), .001)], 'plasticd', capmat='void', dens=1.2)); P.append(slab(F.at(-.006, .002, .001), .112, .017, .0110, .008, .003, 'satin', 4, 1.3))
    hp = bez([(1.125, .742, .700), (1.13, .700, .730), (1.20, .690, .752), (1.32, .690, .752), (1.385, .700, .742), (1.40, .725, .712)], 14); P.append(sweep(hp, (0, -1, 0), circ(1, 10)*[.012, .0095], 'low', dens=1.1, angle=60))
    F = Frame((1.80, YD+.010, .505), (1, 0, 0), (0, 0, 1)); P.append(stack(F, [(circ(.082, 24), -.004), (circ(.082, 24), .007), (circ(.078, 24), .010), (circ(.071, 24), .010), (circ(.068, 24), .004), (circ(.028, 24), .008)], ['plasticd']*4+['carpet'], capmat='carpet', dens=.8)); return P
def roof():
    P = []; f = lambda p: C.face_to(p, (1.0, 0, 1.0)); x0 = lambda y: 1.500-.12*y*y; z = lambda y: 1.452-.016*(y/.7)**4
    P.append(f(surf(lambda a, b: (lambda y: vec(x0(y)*(1-b)-.44*b, y, z(y)-(z(y)-1.4325+.06*y*y)*max(0, 1-b*7)**2))(-.71+1.42*a), 14, 12, 'liner'))); P.append(sweep([vec(x0(y)+.002, y, 1.4255-.06*y*y) for y in np.linspace(-.66, .66, 13)], (0, 0, -1), circ(1, 10)*[.016, .010], 'liner'))
    P.append(slab(Frame((1.33, 0, 1.449), YR, (-1, 0, 0)), .125, .080, .014, .022, .004, 'trim', 5)); P.append(slab(Frame((1.33, 0, 1.435), YR, (-1, 0, 0)), .085, .040, .003, .014, .001, 'white', 4))
    return P+[p for p in J.roof()[6:]]
def bonnet():
    X = [(2.31, .966), (2.36, .972), (2.50, .955), (2.70, .926), (2.86, .888), (3.02, .840), (3.12, .800), (3.20, .735), (3.23, .60)]; Y = np.linspace(-.80, .80, 17); V = []
    for x, z in X: V += [(x-.10*y*y*max(0, (x-2.6)/.6), y, z-.045*y*y-.10*max(0, abs(y)-.62)**1.5-.012*(1-min(1, abs(abs(y)-.44)/.10))*(2.4 < x < 3.0)*.5) for y in Y]
    n = len(Y); return C.face_to(Piece(V, [(i*n+j, i*n+j+1, (i+1)*n+j+1, (i+1)*n+j) for i in range(len(X)-1) for j in range(n-1)], 'paint', None, 1, 50), (2.6, 0, 4))
def seat(s):
    """Cloth seat: light middle panels with rounded corners, piping round them, two seams."""
    f = C.seat_sdf; P = [sdf_piece(f, (.50, -.30, .33), (1.42, .30, 1.33), .0065, 1000, 'fabd')]
    def hit(q, back, n):
        y, k = q
        if back: z = .815+k; t = np.linspace(1.3, .55, 751); d = f(t, np.full_like(t, y), np.full_like(t, z)); return vec(t[np.argmax(d < 0)], y, z)+unit([.95, 0, .26])*n
        x = 1.110+k; t = np.linspace(.75, .4, 351); d = f(np.full_like(t, x), np.full_like(t, y), t); return vec(x, y, t[np.argmax(d < 0)]+n)
    for back in (0, 1):
        up = vec(.95, 0, .26) if back else vec(0, 0, 1); R = rr(.29, .44 if back else .42, .055, 4); R = np.array([R[i]+(R[(i+1) % len(R)]-R[i])*t for i in range(len(R)) for t in (np.arange(6)/6 if np.linalg.norm(R[(i+1) % len(R)]-R[i]) > .1 else (0,))]); N = len(R)
        lv = [(1, .004), (.96, .0105), (.80, .0125), (.55, .0125), (.28, .0125)]; V = [hit(q*k, back, n) for k, n in lv for q in R]+[hit((0, 0), back, .0125)]
        F_ = [(l*N+i, l*N+(i+1) % N, (l+1)*N+(i+1) % N, (l+1)*N+i) for l in range(4) for i in range(N)]+[(4*N+i, 4*N+(i+1) % N, 5*N) for i in range(N)]; V = np.array(V); a = np.cross(V[F_[0][1]]-V[F_[0][0]], V[F_[0][3]]-V[F_[0][0]]) @ up
        P.append(Piece(V, F_ if np.cross(V[F_[-1][1]]-V[F_[-1][0]], V[F_[-1][2]]-V[F_[-1][0]]) @ up > 0 else [q[::-1] for q in F_], 'fab', None, 1.1, 60)); P.append(sweep([hit(q*1.012, back, .006) for q in R], up, circ(1, 5)*.0048, 'pipe', closed=True, dens=.9, angle=70))
        for y in (-.048, .048): P.append(sweep([hit((y, k), back, .0128) for k in np.linspace(-.195, .195, 9)], up, circ(1, 4)*[.0022, .0010], 'fabd', dens=.8, angle=80))
    return [p.moved((0, s, 0)) for p in P]

# ---- everything --------------------------------------------------------------------------------------
def build_all():
    O = {}; Z = [0, 0, 1]; up = gl
    def add(name, P, atlas, origin=(0, 0, 0), parent=None, kind='baked', **ex): O[name] = build_object(name, P, atlas, origin, parent, kind, ex); return O[name]
    add('dash', dash(), 'front'); print('dash'); add('cluster', [quad(CF, .34, .13, 'face')], None, CF.o, kind='face'); add('cluster_lens', [quad(CF.at(0, -.001, .012, tilt=4), .345, .126, 'glass')], None, CF.o, kind='glass')
    add('screen', [quad(SCR, .165, .0955, 'screen')], None, SCR.o, kind='screen'); add('hazard', hazard(), 'moving', HZ.o, axis=up(HZ.n))
    add('steering', steering(), 'moving', WC, axis=up(WF.n)); add('horn_pad', horn_pad(), 'moving', WC, O['steering'], push=up(-WF.n*.0035)); print('wheel')
    for n, s in (('stalk_left', -1), ('stalk_right', 1)): add(n, C.stalk(s), 'moving', WF(vec(s*.045, .010, -.085)), axis=up(WF.n))
    O['lever'] = empty('lever', LP); O['lever']['axis'] = Z; m, kf = lever_manual(); add('lever_manual', m, 'moving', LP, O['lever']); add('knob_face', kf, None, kf[0].v.mean(0), O['lever_manual'], 'face')
    add('gate_manual', remap(C.gate_manual(), satin='insert'), 'moving', C.GF.o); add('selector', C.lever_auto(), 'moving', LP, axis=Z); ga, gf = C.gate_auto(); add('gate_auto', remap(ga, satin='insert'), 'moving', C.GF.o); add('gate_face', gf, None, gf[0].v.mean(0), O['gate_auto'], 'face')
    add('handbrake', C.handbrake(), 'moving', HB, axis=Z)
    for n, y, w, h, b, t, kw in (('pedal_clutch', .480, .072, .070, 4, .12, {}), ('pedal_brake', .365, .078, .070, 4, .10, {}), ('pedal_gas', .240, .054, .112, 5, .08, dict(px=1.93, pz=.405, tilt=34))): p, piv = C.pedal(y, w, h, b, t, **kw); add(n, p, 'moving', piv, axis=Z)
    # ---- switches
    for n, (F, r, a0) in KN.items(): add(n, rotary(F, r, a0), 'moving', F.o, axis=up(F.n))
    for n, u in RK.items(): F = SF(u, .738, .0010); add(n, J.rocker_body(F, RW, RH, J.RP[n], .0078), 'moving', F.o, axis=Z)
    for k, n in enumerate(('switch_window_l', 'switch_window_r')): P, F = J.win_switch(k); add(n, P, 'moving', F.o, axis=Z)
    add('switch_start', [stack(ST, [(circ(.0170, 32), -.002), (circ(.0170, 32), .0042), (circ(.0160, 32), .0056), (circ(.0140, 32), .0050)], ['black', 'satin', 'gloss'], capmat='gloss', dens=1.8)]+picto(ST.at(0, 0, .0052), 'start', .0085, 'red'), 'moving', ST.o, push=up(-ST.n*.003))
    P, B, piv = glovebox(); add('glovebox', P, 'front', piv, axis=Z); add('glovebox__b', B, 'front', piv, pose=1.15)
    for n in J.VS: P, B, piv = J.visor(n); add(n, P, 'cabin', piv, axis=Z); add(n+'__b', B, 'cabin', piv, pose=1.60)
    for n in ('wiper_l', 'wiper_r'): P, o, nn = wiper(n); add(n, P, 'cabin', o, axis=up(nn))
    P, o = J.belt(); add('belt', P, 'cabin', o); P, o = J.belt_off(); add('belt_off', P, 'cabin', o); stow = P
    o = vec(1.38, .792, 1.16)
    for k, sg in (('window_l', 1), ('window_r', -1)):                       # with the ground upper edge: it shows how far the pane is down
        Q = pane(sg); g = Piece([(x, .792, z) for x, z in Q], [(0, 1, 2, 3, 4)], 'glass'); g.uv = np.array([(p[0]/2.4, p[1]/2) for p in Q]); f = (lambda p: p) if sg > 0 else (lambda p: p.mirrored())
        e = sweep([(edge_(1.425, sg)-.003, .792, 1.424), (.806, .792, 1.424)], (0, 0, 1), np.array([(-.0024, -.003), (.0024, -.003), (.0024, .003), (-.0024, .003)]), 'edge')
        add(k, [f(g)], None, o*[1, sg, 1], kind='glass', slide=[0, -.42, 0]); add(k+'_edge', [f(e)], 'cabin', O[k]['wpos'], O[k])
    # ---- mirrors
    mc = vec(1.548, 0, 1.335); n = unit(unit(EYE-mc)+unit(vec(-1, 0, .02))); u = unit(np.cross((0, 0, 1), n)); MF = Frame(mc, u, np.cross(n, u), n); q = lambda w, h, r: rr(w, h, r, 5)
    P = [stack(MF, [(q(.18, .034, .016), -.030), (q(.230, .064, .026), -.022), (q(.253, .078, .031), -.008), (q(.254, .079, .032), .001), (q(.251, .076, .030), .005), (q(.246, .071, .028), .005), (q(.243, .068, .027), .001)], 'plasticd', cap=False, base=True, angle=60, dens=1.3), sweep(bez([MF(vec(0, 0, -.026)), (1.590, 0, 1.362), (1.622, 0, 1.352)], 6), (0, 1, 0), circ(1, 8)*.009, 'black'), slab(Frame((1.6265, 0, 1.3515), YR, WV, WN), .044, .062, .012, .012, .004, 'black'), slab(MF.at(0, -.042, -.010), .028, .010, .010, .003, .001, 'black', 2)]
    add('mirror_mid_housing', P, 'moving', mc); add('mirror_mid', [quad(MF.at(0, 0, .0012), .244, .069, 'mirror', .0275, 6)], None, mc, kind='mirror')
    for s, nm in ((1, 'left'), (-1, 'right')): F, rim, bk, mg = mirror_side(s); add(f'mirror_{nm}_trim', rim, 'cabin'); add(f'mirror_{nm}_housing', bk, 'cabin', F.o); add(f'mirror_{nm}', [mg], None, F.o, kind='mirror')
    add('bonnet', [bonnet()], None, kind='paint'); print('small parts')
    # ---- cabin
    door = sdf_piece(door_sdf, (-.52, .64, .26), (2.28, .84, .97), .0058, 1000, 'low', matfn=door_mat); Cc = [door, door.mirrored()]
    Cc += sides(1)+[p.mirrored() for p in sides(-1)]
    Cc += roof()+[p.mirrored() for p in stow]; Cc.append(C.face_to(surf(lambda a, b: (lambda y: vec(2.215-.14*y*y+.145*b, y, .972-.03*y*y-.006*b))(-.78+1.56*a), 10, 1, 'plasticd'), (2.2, 0, 3)))
    F = J.WFR.at(0, .008, 0); Cc.append(stack(F, [(rr(.080, .054, .012), -.004), (rr(.080, .054, .012), .0020), (rr(.077, .051, .011), .0030)], 'gloss', dens=1.3))
    Cc.append(sdf_piece(tunnel_sdf, (.34, -.16, .25), (1.86, .16, .58), .0045, 1200, 'low')); Cc += [stack(Frame((1.020, 0, .4478), YR, (1, 0, 0)), [(rr(.052, .176, .020, 5), -.002), (rr(.052, .176, .020, 5), .0012), (rr(.049, .173, .019, 5), .0024), (rr(.040, .164, .016, 5), .0024), (rr(.038, .162, .015, 5), -.012)], 'plasticd', capmat='void', dens=1.1)]+[stack(Frame((x, 0, .4478), YR, (1, 0, 0)), [(circ(.0405, 28), -.002), (circ(.0405, 28), .0012), (circ(.0390, 28), .0024), (circ(.0345, 28), .0024), (circ(.0335, 28), .0010), (circ(.0325, 28), -.040)], 'plasticd', capmat='rubber', dens=1.1) for x in (1.265, 1.175)]
    F = Frame((.985, .112, .500), unit([.2, -.75, -.65]), unit([-.75, -.3, .2])); Cc.append(sweep([(.93, .118, .38), (.985, .118, .492)], (0, 1, 0), rr(.030, .016, .004, 2), 'black')); Cc.append(slab(F, .020, .020, .006, .003, .001, 'red'))
    Cc.append(sdf_piece(C.bench_sdf, (-.42, -.68, .30), (.55, .68, 1.20), .0085, 600, 'fabd')); Cc += seat(-.38); add('cabin', Cc, 'cabin'); add('seat_driver', seat(.36), 'cabin', (.80, .36, .50)); print('cabin')
    return O
