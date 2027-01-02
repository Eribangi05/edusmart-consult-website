"""The two bus cockpits: 'city' (a low city bus) and 'coach' (an intercity bus). Our own drawing after photographs of several makes; no badge, no maker's name.
Origin = the driver's eye, as in cockpit_big.py, whose wheel, windscreen and mirrors are used here.
Every button is a part of its own, switch_<name>, with a small picture of its sign on it: panel_<name>, one cell of a sheet of 8 by 4 that cockpit.js draws
live, so that its lamp shows the real state. CELLS below and Cockpit.CELLS in the app must keep the same order (a test compares them)."""
from cockpit_lib import *
import cockpit_parts as C, cockpit_hands as HD, cockpit_big as G
CELLS = ['door', 'door2', 'lock', 'kneel', 'stop', 'inlight', 'announce', 'mheat', 'wash', 'fog', 'high', 'column', 'gd', 'gn', 'gr', 'start', 'haz', 'light', 'fan', 'temp', 'ac', 'retard', 'hand', 'dest']
YL, YR = G.YL, G.YR; MID = G.MID; CF, BF, SC, K = G.CF, G.BF, G.SC, G.K; GL = lambda a: [round(float(a[0]), 4), round(float(a[2]), 4), round(float(-a[1]), 4)]
MATS.update(desk=(S(132, 137, 143), .6, 'grain', .7, 0, .35), cream=(S(178, 166, 142), .6, 'grain', .5, 0, .3), floor=(S(58, 60, 64), .85, 'fabric', .7, 0, .1), yellowline=(S(226, 178, 30), .5, '', 0, 0, .3))

def shape(kind):
    """The desk as a distance function. It bends round the driver: the further to the side, the nearer it comes."""
    city = kind == 'city'; y1 = -.90 if city else -1.52; PN = unit([-1, 0, .50 if city else .40]); bot = -.83 if city else -.90
    def back(y):
        a = np.maximum(np.abs(y+.02)-.22, 0); return .735-(.30*np.minimum(a/.50, 1)**1.5 if city else np.where(y < 0, .27*np.maximum(np.sin(np.minimum(a/.95, 1)*math.pi), 0)**1.3, .27*np.minimum(a/.34, 1)**1.5))
    def f(x, y, z):
        a = (x-back(y))*float(PN[0])+(z+.62)*float(PN[2]); wing = sstep(.24, .46, np.abs(y)); zt = -.535-.012*wing-.03*sstep(.9, 1.1, x)
        d = smax(smax(a, z-zt, .05), bot+.05*(1-wing)*0-z, .045); d = smax(d, y1-y, .07)
        g = sstep(.86, 1.10, x); hw = .245+.03*g; hh = .152-.06*g; zc = -.480-.055*g; p = 2.8; e = (np.maximum((np.abs(y)/hw)**p+(np.maximum(np.abs(z-zc), 1e-4)/hh)**p, 1e-6)**(1/p)-1)*hh
        d = smin(d, smax(smax(e, .728+(-.34-z)*.05-x, .018), x-1.16, .02), .05)
        u, v, n = CF.local(x, y, z); nn = np.maximum(n, 0); r = smax(np.abs(u)-.1735-.13*nn, v-.0675-.17*nn, .035); r = smax(r, -v-.068-.36*nn, .035); r = smax(r, e+.014, .012); d = smax(d, -np.maximum(r, -n-.004), .005)
        return np.maximum(d, y-YL-.02) if city else smax(d, y-YL-.012, .03)
    return f

def cut(p, *planes):
    """Split the faces of a piece along planes (axis, value), so that two colours meet in a clean line."""
    for ax, val in planes:
        V = [v for v in p.v]; N = [n for n in p.nrm]; F = []; E = {}
        def mid(a, b):
            k = (min(a, b), max(a, b))
            if k not in E: t = (val-V[k[0]][ax])/(V[k[1]][ax]-V[k[0]][ax]); E[k] = len(V); V.append(V[k[0]]*(1-t)+V[k[1]]*t); N.append(unit(N[k[0]]*(1-t)+N[k[1]]*t))
            return E[k]
        for q in p.f:
            s = [V[i][ax]-val for i in q]
            if min(s) >= -1e-5 or max(s) <= 1e-5: F.append(q); continue
            lo, hi = [], []
            for i, a in enumerate(q):
                b = q[(i+1) % len(q)]; sa, sb = s[i], s[(i+1) % len(q)]
                if sa >= 0: hi.append(a)
                if sa <= 0: lo.append(a)
                if sa*sb < 0: m = mid(a, b); lo.append(m); hi.append(m)
            F += [tuple(x) for x in (lo, hi) if len(x) > 2]
        p = Piece(np.array(V), F, 'pad', np.array(N), p.dens)
    return p
def paint(p, fn):
    c = np.array([p.v[list(q)].mean(0) for q in p.f]); return Piece(p.v, p.f, [fn(a) for a in c], p.nrm, p.dens)

def build(kind='city'):
    city = kind == 'city'; O = {}; f = shape(kind)
    def add(n, P, atlas='front', origin=(0, 0, 0), parent=None, k='baked', **ex): O[n] = build_object(n, P, atlas, origin, parent, k, ex); return O[n]
    def on(y, z, out=0):
        """A frame on the face of the desk at this place, looking out of it."""
        x = np.linspace(.20, 1.15, 3801); d = f(x, np.full(x.shape, float(y)), np.full(x.shape, float(z))); x0 = float(x[np.argmax(d < 0)]); q = lambda a: float(f(np.array([a[0]]), np.array([a[1]]), np.array([a[2]]))[0]); p = vec(x0, y, z)
        e = .006; n = unit([q(p+vec(*(e*np.eye(3)[i])))-q(p-vec(*(e*np.eye(3)[i]))) for i in range(3)]); u = unit(np.cross((0, 0, 1), n)); return Frame(p+n*out, u, np.cross(n, u), n)
    def sign(F, name, w, h):
        c = CELLS.index(name); q = quad(F, w, h, 'face'); q.uv = np.stack([(c % 8+q.uv[:, 0])/8, 1-(c//8+1-q.uv[:, 1])/4], 1); return q
    def button(name, F, w=.036, h=.040, mat='button', part=None):
        part = part or 'switch_'+name; o = add(part, [slab(F, w, h, .008, .005, .0016, mat, dens=1.5)], 'moving', F.o, axis=GL(F.u)); add('panel_'+name, [sign(F.at(0, 0, .0084), name, min(w, h)*.92, h*.92)], '', F.o, o, 'face')
    def round_(name, F, r=.021, mat='red_'):
        o = add('switch_'+name, [stack(F, [(circ(r, 32), -.002), (circ(r, 32), .006), (circ(r*.94, 32), .0085), (circ(r*.86, 32), .0092)], mat, dens=1.5)], 'moving', F.o, axis=GL(F.u)); add('panel_'+name, [sign(F.at(0, 0, .0097), name, r*1.36, r*1.36)], '', F.o, o, 'face')
        P.append(stack(F, [(circ(r+.0045, 36), -.004), (circ(r+.0045, 36), .002), (circ(r+.003, 36), .0042), (circ(r+.0008, 36), .0042), (circ(r+.0006, 36), -.001)], ['black', 'satin', 'satin', 'black'], cap=False, dens=1.2))
    def turnknob(name, F, r=.021):
        P.append(stack(F, [(circ(r*1.75, 36), -.003), (circ(r*1.75, 36), .0015), (circ(r*1.68, 36), .0028)], 'plasticd', capmat='black', dens=1.2)); add('switch_'+name, C.knob(F.at(0, 0, .003), r, .019), 'moving', F.o, axis=GL(F.n)); P.append(quad(F.at(0, r*1.38, .0032), .0016, r*.28, 'white'))
    def plate(y0, y1, z, h=.046):
        """The dark strip that a row of buttons sits in."""
        ys = np.linspace(y0, y1, 9); V = []; 
        for y in ys:
            F = on(y, z); V += [F(vec(0, h/2, .0016)), F(vec(0, -h/2, .0016))]
        P.append(Piece(np.array(V), [(2*i, 2*i+1, 2*i+3, 2*i+2) for i in range(8)], 'black', None, 1.2, 60))
    def vent(y, z, r=.040):
        F = on(y, z); P.append(stack(F, [(circ(r+.008, 40), -.004), (circ(r+.008, 40), .006), (circ(r+.005, 40), .009), (circ(r, 40), .009), (circ(r-.002, 40), .002), (circ(r-.003, 40), -.012)], ['plasticd', 'plasticd', 'satin' if not city else 'plasticd', 'black', 'black'], capmat='void', dens=1.2))
        for i in range(-2, 3): w = 2*math.sqrt(max((r-.004)**2-(i*r*.36)**2, 1e-6)); P.append(box(F.at(0, i*r*.36, -.002, tilt=-24), w, .0022, .011, 'plasticd', 1.2))
        P.append(box(F.at(0, 0, .002, rot=20), .010, r*1.8, .006, 'plasticd', 1.2))
    def mat(a):
        if abs(a[1]) < .285 and a[2] > -.66 or a[2] > -.552: return 'pad'
        return 'desk' if city else 'plastic' if a[2] > -.826 else 'cream'
    P = [paint(cut(sdf_piece(f, (.22, (-.98 if city else -1.60), -1.0), (1.20, YL+.04, -.32), .0062, 12000, 'pad'), (2, -.552), (2, -.66), (2, -.826), (1, .285), (1, -.285)), mat)]
    for s in (-1, 1): r = C.DR; P.append(stack(CF.at(s*C.DU, 0), [(circ(r+.0032, 48), -.001), (circ(r+.0030, 48), .0045), (circ(r+.0014, 48), .0062), (circ(r, 48), .0050), (circ(r-.0008, 48), .001)], ['black', 'satin', 'satin', 'black'], cap=False, dens=1.2)) if city else None
    P = [p for p in P if p is not None]; row = lambda names, y0, z, st=.040, **k: [button(n, on(y0-st*i, z), **k) for i, n in enumerate(names)]
    # ---- what stands where
    if city:
        turnknob('light', on(.375, -.595)); vent(.462, -.60, .026); plate(.445, .345, -.665); row(('start', 'wash'), .415, -.665, .042); turnknob('fan', on(.395, -.735), .017)
        gears = lambda z: (plate(-.345, -.485, z), [button(n, on(-.372-.043*i, z), .041, .040) for i, n in enumerate(('gd', 'gn', 'gr'))], [round_(n, on(y, z)) for n, y in (('door', -.530), ('door2', -.592))])
        gears(-.592); plate(-.345, -.590, -.646); row(('kneel', 'stop'), -.372, -.646); button('haz', on(-.462, -.646), .052, .040, part='hazard'); row(('lock', 'announce'), -.525, -.646); plate(-.345, -.525, -.700); row(('inlight', 'mheat', 'fog', 'high'), -.374, -.700)
        sc = on(-.715, -.650, .010); vent(-.845, -.61, .036); sw, sh = .150, .094
    else:
        vent(.43, -.600, .036); turnknob('light', on(.375, -.682), .018); plate(.34, .47, -.752); row(('start', 'wash', 'fog'), .445, -.752)
        plate(-.345, -.485, -.600); [button(n, on(-.372-.043*i, -.600), .041, .040) for i, n in enumerate(('gd', 'gn', 'gr'))]; [round_(n, on(y, -.600)) for n, y in (('door', -.530), ('door2', -.592))]
        plate(-.345, -.590, -.655); row(('kneel', 'stop'), -.372, -.655); button('haz', on(-.466, -.655), .056, .040, part='hazard'); row(('lock', 'announce'), -.530, -.655); plate(-.345, -.485, -.710); row(('inlight', 'mheat', 'high'), -.374, -.710)
        n_ = unit([-1, .42, .40]); v_ = unit(vec(0, 0, 1)-n_*n_[2]); sc = Frame(on(-.735, -.655).o+n_*.030, np.cross(v_, n_), v_); turnknob('fan', on(-.68, -.768), .017); turnknob('temp', on(-.75, -.768), .017); button('ac', on(-.82, -.768)); vent(-.95, -.63, .040); vent(-1.40, -.63, .040); sw, sh = .200, .118
        ys = np.linspace(-.33, -1.45, 24); P.append(sweep([on(y, -.826)(vec(0, 0, .001)) for y in ys], [on(y, -.826).n for y in ys], rr(.007, .005, .002, 2), 'satin', dens=.8))
        g = on(-1.17, -.72); P += [slab(g, .30, .15, .0015, .012, mat='void', seg=4), slab(g, .294, .144, .005, .011, .002, 'plastic', seg=4)]
    P += [slab(sc, sw+.016, sh+.016, .009, .008, .002, 'plasticd', back=-.03 if city else -.075, capmat='gloss')]; add('screen', [quad(sc.at(0, 0, .0096), sw, sh, 'screen')], '', sc.o, k='screen')
    # column cover
    def rs(w, h, r, dv): q = rr(w, h, r, 5); q[:, 1] += dv; return q
    P.append(stack(BF, [(rs(.15, .14, .05, -.02), -.42), (rs(.14, .13, .045, -.012), -.20), (rs(.125, .115, .04, -.004), -.080), (rs(.115, .105, .036, -.004), -.068)], 'plasticd', angle=50))
    # the console beside the driver, under the window: parking brake, steering column, (coach) retarder
    zc = -.70; body = 'desk' if city else 'cream'
    cons = lambda x, y, z: smax(smax(np.abs(y-.44)-.085, (z-zc)+.05*(x-.1), .03), np.maximum(smax(np.abs(x-.10)-.33, -1.20-z, .02), -9-z), .03)
    P.append(sdf_piece(cons, (-.30, .32, -1.22), (.50, .56, -.60), .008, 1500, body)); top = Frame((.12, .435, zc-.001), (0, -1, 0), unit([1, 0, -.05]))
    button('column', top.at(.022, .125, .001)); 
    if not city: button('retard', top.at(-.022, .125, .001))
    hb = vec(.10, .435, zc-.006); P.append(stack(Frame(hb+vec(.02, 0, .007), (0, -1, 0), (1, 0, 0)), [(rr(.075, .15, .012, 4), -.004), (rr(.075, .15, .012, 4), .004), (rr(.068, .143, .010, 4), .006)], 'black'))
    Fh = Frame(hb, (0, -1, 0), (1, 0, 0)); add('handbrake', [stack(Fh, [(circ(.021, 24), .006), (circ(.017, 24), .020), (circ(.019, 24), .024), (circ(.014, 24), .034), (circ(.0075, 24), .040), (circ(.0068, 24), .085)], 'rubber', dens=1.2), stack(Fh, [(circ(.008, 24), .080), (circ(.0145, 24), .088), (circ(.0165, 24), .104), (circ(.0145, 24), .118), (circ(.007, 24), .123)], 'red_', dens=1.3, angle=60)], 'moving', hb, axis=[0, 0, 1])
    # ---- the front of the bus: windscreen frame, left window, roof, floor, door opening on the right
    B = []; Fr = []; ins = (0, MID, 0); face = lambda p, t=ins: C.face_to(p, t); a = np.arange(12)*2*math.pi/12; sec = np.stack([np.sign(np.cos(a))*np.abs(np.cos(a))**.7, np.sign(np.sin(a))*np.abs(np.sin(a))**.7], 1); WY = -1.66; DZ = -1.58 if city else -1.72; trim = 'trim' if city else 'cream'
    for s, y in ((1, YL), (-1, WY)):
        pt = [(1.15, y+s*.01, -.66), (1.10, y+s*.005, -.42), (1.0, y, .05), (.90, y-s*.01, .45), (.84, y-s*.02, .62)]; pth = bez(pt, 14); inw = [unit(vec(0, MID, 0)-p) for p in pth]; Fr.append(sweep(pth, inw, sec, 'trim' if city else 'plastic', scale=[(.050, .026)]*14)); Fr.append(sweep(pth+vec(-.035, s*.040, 0), inw, sec, 'black', scale=[(.040, .012)]*14))
    Fr += [sweep([(.72, YL+.03, -.62), (.69, YL+.03, 0), (.64, YL+.02, .60)], (0, -1, 0), sec, 'black', scale=[(.013, .014)]*3), sweep([(-.30, YL+.03, -.64), (-.31, YL+.02, 0), (-.33, YL, .62)], (.4, -1, 0), sec, trim, scale=[(.055, .03)]*3), sweep([(.9, YL, .60), (.3, YL, .61), (-.9, YL, .61)], (0, -1, -1), sec, trim, scale=[(.05, .03)]*3), sweep([(.9, WY, .60), (.3, WY, .61), (-.9, WY, .61)], (0, 1, -1), sec, trim, scale=[(.06, .04)]*3)]
    wl = lambda x, y, z: smin(smax(smax(-(y-YL)-.02+.012*sstep(-.78, -.70, z), z+.615, .05), y-YL-.10, .01), sbox((x, y, z), (.60, YL-.0, -.66), (.5, .035, .03), .02), .02)
    B.append(sdf_piece(lambda x, y, z: np.maximum(wl(x, y, z), -1.20-z), (-.90, YL-.10, -1.21), (1.14, YL+.12, -.58), .0095, 1500, body)); B[-1] = paint(cut(B[-1], (2, -.69)), lambda q: 'pad' if q[2] > -.69 else body)
    ws = lambda y, t: vec(1.16-.30*t, y, -.63+1.27*t)
    Fr += [face(surf(lambda a, b: ws(WY+(YL-WY)*a, -.03+.05*b), 16, 1, 'black')), face(surf(lambda a, b: ws(WY+(YL-WY)*a, .90+.09*b), 16, 1, 'black')), face(surf(lambda a, b: vec(.90-2.1*b, WY-.05+(YL-WY+.1)*a, .585+.085*min(1, b*5)**.5), 14, 14, 'liner')), sweep([(.885, y, .585) for y in np.linspace(WY-.03, YL+.03, 9)], (-1, 0, -.3), sec, 'liner', scale=[(.035, .026)]*9)]
    for y, w in ((0, .62), (-1.05, .66)): Fr.append(stack(Frame((.80, y, .515), (0, -1, 0), unit([.30, 0, 1])), [(rr(w-.01, .15, .03, 5), -.010), (rr(w, .16, .034, 5), -.004), (rr(w, .16, .034, 5), .004), (rr(w-.01, .15, .03, 5), .010), (rr(w-.08, .08, .02, 5), .011)], 'liner', base=True, angle=60))
    for x in (.35, -.55): Fr.append(stack(Frame((x, -.55, .655), (0, -1, 0), (-1, 0, 0), (0, 0, -1)), [(rr(1.1, .085, .03, 4), .0), (rr(1.1, .085, .03, 4), .012), (rr(1.08, .068, .025, 4), .015)], 'liner', capmat='white'))      # ceiling lamps
    # the driver stands higher than the way in; a yellow edge, as in buses
    PY = -.80; B += [face(surf(lambda a, b: vec(-.9+1.95*b, PY+(YL-PY+.1)*a, -1.20), 10, 10, 'floor'), (0, 0, 0)), face(surf(lambda a, b: vec(-.9+1.95*b, PY, -1.20+(DZ+1.20)*a), 2, 10, body), (0, -2, 0)), face(surf(lambda a, b: vec(-.9+2.05*b, WY-.06+(PY-WY+.06)*a, DZ), 8, 10, 'floor'), (0, 0, 0)), face(surf(lambda a, b: vec(-.9+1.95*b, PY-.002+.030*a, -1.198), 1, 6, 'yellowline'), (0, 0, 0)), face(surf(lambda a, b: vec(-.06+1.1*b, WY+.0+.04*a, DZ+.003), 1, 6, 'yellowline'), (0, 0, 0))]
    B += [face(surf(lambda a, b: vec(1.16+.0*b, WY+(YL-WY)*a, DZ+(-.66-DZ)*b), 14, 6, body), (0, MID, -1))]
    # wall behind the door, a grab rail, the half door of the driver's place
    B += [face(surf(lambda a, b: vec(-.10-.8*b, WY-.02, DZ+(-.60-DZ)*a), 4, 6, body), (0, 0, 0)), sweep([(-.10, WY, DZ), (-.11, WY, -.5), (-.14, WY+.01, .60)], (0, 1, 0), sec, trim, scale=[(.045, .035)]*3), slab(Frame(((RX-.22)/2, PY+.02, -.92), (1, 0, 0), (0, 0, 1)), RX+.16, .54, .018, .05, .004, body, back=-.018, seg=5)]
    RX = .46 if city else .335        # in the coach the rail ends before the wide screen
    for x in (RX, -.22): B.append(sweep(bez([(x, PY+.02, -1.20), (x, PY+.02, -.9), (x, PY+.02, -.2), (x, PY+.0, .62)], 10), (0, 1, 0), circ(1, 10)*.0155, 'yellow' if city else 'satin', dens=.7))
    B.append(sweep([(RX, PY+.02, -.60), (.12, PY+.02, -.60), (-.22, PY+.02, -.60)], (0, 0, 1), circ(1, 10)*.0135, 'yellow' if city else 'satin', dens=.7))
    if not city: st = sdf_piece(C.seat_sdf, (.50, -.30, .33), (1.42, .30, 1.33), .0075, 1500, 'seat'); B.append(st.moved((-1.55, -1.24, DZ+.02)))
    for y in (.05, -.95): Fr += [sweep(bez([(1.17, y-.32, -.60), (1.16, y-.05, -.565), (1.135, y+.12, -.52)], 8), (-1, 0, 0), circ(1, 8)*[.008, .005], 'black')]
    add('dash', P); add('cabin', Fr+B, 'cabin'); add('cluster', [quad(CF, .34, .13, 'face')], '', CF.o, k='face')
    # ---- the front door: two leaves that turn inwards about their outer edges
    x0, x1 = -.06, 1.04; m = (x0+x1)/2; z0, z1 = DZ+.02, .50
    for nm, xa, xb, px in (('door_fa', x0, m, x0), ('door_fb', m, x1, x1)):
        w = abs(xb-xa)-.012; c = (xa+xb)/2; F = Frame((c, WY, (z0+z1)/2), (1, 0, 0), (0, 0, 1)); H = z1-z0; piv = (px, WY, (z0+z1)/2); D_ = []
        out = rr(w, H, .03, 4); inn = rr(w-.11, H-.16, .03, 4); D_.append(stack(F, [(inn, -.016), (out, -.016), (out, .016), (inn, .016), (inn, -.016)], 'black', cap=False, angle=40)); D_.append(sweep(bez([F(vec(-w*.30, -.45, .016)), F(vec(-w*.30, -.43, .055)), F(vec(-w*.30, .05, .055)), F(vec(-w*.30, .07, .016))], 14), (0, 1, 0), circ(1, 8)*.011, 'yellow' if city else 'satin'))
        o = add(nm, D_, 'moving', piv, axis=[0, 1, 0]); add(nm+'_glass', [quad(F, w-.11, H-.16, 'glass', .03, 4)], '', piv, o, 'glass')
    # ---- wheel, stalks, pedals, mirrors, hands: those of the big cockpit
    st = add('steering', G.onto(C.steering()), 'moving', SC, axis=GL(BF.n))
    for nm, s in (('stalk_left', -1), ('stalk_right', 1)): add(nm, G.onto(C.stalk(s)), 'moving', BF(vec(s*.06, .013, -.11)), axis=GL(BF.n))
    for n, y, w, h, t in (('pedal_brake', .06, .092, .120, .10), ('pedal_gas', -.13, .070, .170, .06)):
        p, piv = C.pedal(y, w, h, 5, t, px=.76, pz=-1.02, tilt=35); sh = vec(.92, y, -.76); p[-1] = sweep(bez([vec(.775, y, -1.03), vec(.85, y, -.96), sh], 6), (-1, 0, .3), rr(.010, .024, .003, 2), 'black', dens=.6); add(n, p, 'moving', sh, axis=[0, 0, 1])
    for s, y, nm in ((1, YL+.27, 'left'), (-1, YR-.27, 'right')):
        c = vec(1.02, y, -.12); n = unit(unit(-c)+vec(-1, 0, 0)); u = unit(np.cross((0, 0, 1), n)); MF = Frame(c, u, np.cross(n, u)); q = lambda e: rr(.20+e, .40+e, .045+e/2, 5)
        arm = [(1.08, y-s*.24, .50), (1.10, y-s*.05, .40), (1.07, y, .20), (1.07, y, -.34), (1.08, y-s*.06, -.50), (1.08, y-s*.24, -.57)] if city else [(1.02, y-s*.26, .60), (1.12, y-s*.16, .56), (1.12, y-s*.02, .46), (1.08, y, .26), (1.07, y, .10)]
        add(f'mirror_{nm}_trim', [stack(MF, [(q(-.06), -.075), (q(-.01), -.060), (q(.022), -.020), (q(.024), .004), (q(.018), .009), (q(.004), .009), (q(.001), .003)], 'black', cap=False, base=True, angle=50), sweep(bez(arm, 20), (-1, 0, 0), circ(1, 10)*(.013 if city else .019), 'black', dens=.7)], 'cabin'); add(f'mirror_{nm}', [quad(MF.at(0, 0, .0035), .202, .402, 'mirror', .0455, 5)], '', c, k='mirror')
    HD.set_frame(BF(vec(-.169*K, .012, 0)), -BF.u, BF.v, BF.n, ('rim', .169*K, .0155*K), (95, -170, 250)); HD.CLEAR = 1
    for nm, o in HD.make(st, False, 0.0, SC, 'moving', 3000).items(): O[nm] = o
    return O
