"""Driver's place of truck, bus and minibus. Origin = the driver's eye (as in cab.glb), so one model serves all three."""
from cockpit_lib import *
import cockpit_parts as C, cockpit_hands as HD
BE = vec(0, 0, 0); YL, YR = .50, -1.60; MID = (YL+YR)/2
SC = vec(.44, 0, -.53); n_ = unit([-.50, 0, .866]); BF = Frame(SC, (0, -1, 0), unit([.866, 0, .50]))
K = 1.32
def onto(P):
    """Move wheel parts of the car to the big flat wheel."""
    out = []
    for p in P:
        d = p.v-C.WC; l = np.stack([d @ C.WF.u, d @ C.WF.v, d @ C.WF.n], 1)*[K, K, 1.12]; q = Piece(BF(l), p.f, p.mat, None, p.dens, p.angle, p.uv)
        if p.nrm is not None: m = np.stack([p.nrm @ C.WF.u, p.nrm @ C.WF.v, p.nrm @ C.WF.n], 1)/[K, K, 1.12]; m = m[:, 0:1]*BF.u+m[:, 1:2]*BF.v+m[:, 2:3]*BF.n; q.nrm = m/np.linalg.norm(m, axis=1)[:, None]
        out.append(q)
    return out
CF = Frame((.80, 0, -.440), (0, -1, 0), unit([.48, 0, .877]))
PN = unit([-1, 0, .22]); PV = unit([.22, 0, 1]); FX = lambda z: .735+(z+.60)*.22
FF = lambda y, z, o=0: Frame(vec(FX(z), y, z)+PN*o, (0, -1, 0), PV)
def dsdf(x, y, z):
    a = (x-.735)*float(PN[0])+(z+.60)*float(PN[2]); a = a+.10*sstep(-.80, -.95, z)*1.0; pas = sstep(-.40, -.52, y); a = a+.045*pas*sstep(-.70, -.80, z)
    zt = -.545-.030*sstep(.9, 1.1, x); d = smax(smax(a, z-zt, .07), -1.02-z, .03)
    f = sstep(.86, 1.10, x); hw = .245+.03*f; hh = .152-.06*f; zc = -.480-.055*f; p = 2.8; e = (np.maximum((np.abs(y)/hw)**p+(np.maximum(np.abs(z-zc), 1e-4)/hh)**p, 1e-6)**(1/p)-1)*hh
    d = smin(d, smax(smax(e, .728+(-.34-z)*.05-x, .018), x-1.16, .02), .05)
    u, v, n = CF.local(x, y, z); nn = np.maximum(n, 0); r = smax(np.abs(u)-.1735-.13*nn, v-.0675-.17*nn, .035); r = smax(r, -v-.068-.36*nn, .035); r = smax(r, e+.014, .012); d = smax(d, -np.maximum(r, -n-.004), .005)
    for y0, w in ((.385, .130), (-.385, .150), (-.90, .30), (-1.42, .150)):
        u, v, n = FF(y0, -.655).local(x, y, z); d = smax(d, -sbox((u, v, n), (0, 0, 0), (w/2, .036, .05), .012), .006)
    q = np.maximum(np.maximum(np.abs(x-1.06)-.014, np.abs(y-MID)-.85), -.60-z); d = smax(d, -q, .005); return np.maximum(np.maximum(d, y-YL-.02), YR-.02-y)
def build():
    O = {}
    def add(name, P, atlas='big', origin=(0, 0, 0), parent=None, kind='baked', **ex): O[name] = build_object(name, P, atlas, origin, parent, kind, ex); return O[name]
    axis = lambda a: [round(float(a[0]), 4), round(float(a[2]), 4), round(float(-a[1]), 4)]
    P = [sdf_piece(dsdf, (.62, YR-.04, -1.04), (1.20, YL+.04, -.32), .0062, 9000, 'pad', matfn=lambda c, n: ['plasticd' if abs(a[1]) < .20 and a[0] < .90 and a[2] > -.56 and a[2] < -.352 else 'plastic' if a[2] < -.66 else 'pad' for a in c])]
    for y0, w in ((.385, .130), (-.385, .150), (-1.42, .150)): P += C.vent(FF(y0, -.655), w, .072)
    F = FF(-.90, -.655, .001); P += C.vent(F, .30, .072, tab=False)
    P.append(slab(FF(-.99, -.708, -.0005), 1.18, .0055, .0055, .002, .0012, 'satin'))
    # instrument rims
    for s in (-1, 1): r = C.DR; P.append(stack(CF.at(s*C.DU, 0), [(circ(r+.0032, 48), -.001), (circ(r+.0030, 48), .0045), (circ(r+.0014, 48), .0062), (circ(r, 48), .0050), (circ(r-.0008, 48), .001)], ['black', 'satin', 'satin', 'black'], cap=False, dens=1.2))
    # radio, switches, climate knobs in the middle
    M = FF(-.62-.0, -.775, .001); M = FF(-.42, -.775, .003); P.append(stack(M, [(rr(.36, .130, .014, 5), -.02), (rr(.36, .130, .014, 5), .004), (rr(.356, .126, .012, 5), .006), (rr(.348, .118, .010, 5), .005)], ['plasticd', 'satin', 'black'], capmat='black'))
    R = M.at(-.02, .026, .005); P.append(slab(R, .20, .050, .004, .004, mat='gloss', dens=1.2)); P += [quad(R.at(0, .006, .0045), .11, .022, 'blue')]
    for s in (-1, 1): P += C.knob(R.at(s*.083, 0, .004), .012, .012, 'button')
    for i in range(6): G = R.at(-.052+i*.021, -.017, .004); P.append(slab(G, .018, .009, .002, .0015, .0006, 'button'))
    for i, kd in enumerate(('fan', 'heat', 'up', 'lines', 'sq', 'plus', 'left', 'right')): G = M.at(-.150+(i % 8)*.034, -.034, .005); P.append(slab(G, .031, .034, .006, .003, mat='button', dens=1.2)); P += C.icon(G.at(0, .003, .006), kd, .0045)
    for v in (.028, -.030): P += C.knob(M.at(.142, v, .005), .017, .016, 'button')
    for i, kd in enumerate(('heat', 'sq', 'lines', 'fan', 'up', 'down')): G = FF(.385+.048-.048*(i % 3), -.755-.052*(i//3), .001); P.append(slab(G, .043, .046, .007, .005, mat='button')); P += C.icon(G.at(0, .004, .007), kd, .0055)
    HZ = FF(-.245, -.590, .004); hz = [slab(HZ, .040, .034, .006, .005, mat='button', dens=1.4)]
    tri = lambda r: np.array([(r*math.cos(math.radians(a)), r*math.sin(math.radians(a))) for a in (90, 210, 330)]); Q = HZ.at(0, -.002, .0062)
    for a, b in ((.0135, .0098), (.0070, .0038)): hz.append(Piece(Q(np.hstack([np.vstack([tri(a), tri(b)]), np.full((6, 1), .0002)])), [(i, (i+1) % 3, 3+(i+1) % 3, 3+i) for i in range(3)], 'red', None, 2))
    # glove box
    def dx(y, z): x = np.linspace(.6, 1.1, 1001); return float(x[np.argmax(dsdf(x, np.full(1001, y), np.full(1001, z)) < 0)])
    G = Frame((dx(-1.18, -.84), -1.18, -.84), (0, -1, 0), unit([dx(-1.18, -.82)-dx(-1.18, -.86), 0, .04])); P += [slab(G, .60, .17, .0015, .02, mat='void', seg=5), slab(G, .594, .164, .006, .019, .002, 'plastic', seg=5), slab(G.at(0, .058, .006), .10, .020, .004, .006, mat='plasticd')]
    # column cover
    def rs(w, h, r, dv): q = rr(w, h, r, 5); q[:, 1] += dv; return q
    P.append(stack(BF, [(rs(.15, .14, .05, -.02), -.42), (rs(.14, .13, .045, -.012), -.20), (rs(.125, .115, .04, -.004), -.080), (rs(.115, .105, .036, -.004), -.068)], 'plasticd', angle=50))
    # wide windscreen with black band, pillars, header, visors
    ins = (0, MID, 0); a = np.arange(12)*2*math.pi/12; sec = np.stack([np.sign(np.cos(a))*np.abs(np.cos(a))**.7, np.sign(np.sin(a))*np.abs(np.sin(a))**.7], 1); L, B, Fr = [], [], []
    for s, y in ((1, YL), (-1, YR)):
        pt = [(1.15, y+s*.01, -.66), (1.10, y+s*.005, -.42), (1.0, y, .05), (.90, y-s*.01, .45), (.84, y-s*.02, .62)]; pth = bez(pt, 14); inw = [unit(vec(0, MID, 0)-p) for p in pth]; Fr.append(sweep(pth, inw, sec, 'trim', scale=[(.045, .024)]*14)); Fr.append(sweep(pth+vec(-.035, s*.040, 0), inw, sec, 'black', scale=[(.040, .012)]*14))
        # quarter light bar, door frame, sill
        Fr.append(sweep([(.80, y+s*.035, -.62), (.76, y+s*.03, -.0), (.70, y+s*.02, .60)], (0, -s, 0), sec, 'black', scale=[(.012, .014)]*3)); Fr.append(sweep([(-.20, y+s*.03, -.64), (-.21, y+s*.02, 0), (-.23, y, .62)], (.4, -s, 0), sec, 'trim', scale=[(.055, .03)]*3)); Fr.append(sweep([(.9, y, .60), (.3, y, .61), (-.6, y, .61)], (0, -s, -1), sec, 'trim', scale=[(.05, .03)]*3))
        def ds(x, y_, z, y=y, s=s):
            q = s*(y_-y); d = smax(-q+.012*sstep(-.78, -.70, z)*-1.0, z+.615, .05); d = np.maximum(d, q-.10); d = np.maximum(d, -1.20-z); d = smin(d, sbox((x, q, z), (.20, -.02, -.80), (.40, .055, .035), .028), .05); d = smin(d, sbox((x, q, z), (.30, .0, -1.08), (.38, .045, .06), .03), .03)
            d = smax(d, -sbox((x, q, z), (.52, .0, -.70), (.075, .02, .03), .015), .008); return d
        y0, y1 = sorted((y-s*.10, y+s*.12)); B.append(sdf_piece(ds, (-.60, y0, -1.21), (1.14, y1, -.58), .0085, 1900, 'plastic', matfn=lambda c, n: ['pad' if q[2] > -.69 else 'plastic' for q in c]))
        f = Frame((.52, y+s*.006, -.70), (s*1.0*-1, 0, 0) if s > 0 else (1, 0, 0), (0, 0, 1)); B.append(slab(f, .11, .022, .010, .008, .003, 'satin'))
        f = Frame((.70, y-s*.004, -1.02), (-1, 0, 0) if s > 0 else (1, 0, 0), (0, 0, 1)); f = Frame(f.o, f.u, f.v); B.append(stack(f, [(circ(.085, 30), -.02), (circ(.085, 30), .006), (circ(.080, 30), .010), (circ(.072, 30), .010), (circ(.069, 30), .004), (circ(.03, 30), .008)], ['plasticd']*4+['carpet'], capmat='carpet', dens=.8))
        if s > 0: B.append(slab(Frame((.36, y-.030, -.764), (0, -1, 0), (1, 0, 0)), .055, .13, .004, .010, mat='gloss')); [B.append(slab(Frame((.36+.03*k, y-.030, -.760), (0, -1, 0), (1, 0, 0)), .035, .042, .006, .005, mat='button')) for k in (-1, 1)]
    ws = lambda y, t: vec(1.16-.30*t, y, -.63+1.27*t); fl = lambda p: C.face_to(p, ins)
    Fr += [fl(surf(lambda a, b: ws(YR+(YL-YR)*a, -.03+.05*b), 16, 1, 'black')), fl(surf(lambda a, b: ws(YR+(YL-YR)*a, .90+.09*b), 16, 1, 'black'))]
    Fr.append(fl(surf(lambda a, b: vec(.90-1.5*b, YR-.05+(YL-YR+.1)*a, .585+.085*min(1, b*5)**.5), 14, 12, 'liner'))); Fr.append(sweep([(.885, y, .585) for y in np.linspace(YR-.03, YL+.03, 9)], (-1, 0, -.3), sec, 'liner', scale=[(.035, .026)]*9))
    for y, w in ((0, .62), (-1.05, .66)): Fr.append(stack(Frame((.80, y, .515), (0, -1, 0), unit([.30, 0, 1])), [(rr(w-.01, .15, .03, 5), -.010), (rr(w, .16, .034, 5), -.004), (rr(w, .16, .034, 5), .004), (rr(w-.01, .15, .03, 5), .010), (rr(w-.08, .08, .02, 5), .011)], 'liner', base=True, angle=60))
    # floor, engine cover, passenger seat, wipers
    B.append(fl(surf(lambda a, b: vec(-.6+1.55*b, YR-.1+(YL-YR+.2)*a, -1.20), 14, 10, 'carpet'))); B.append(fl(surf(lambda a, b: vec(.93+.12*b, YR-.1+(YL-YR+.2)*a, -1.20+.30*b), 12, 3, 'carpet')))
    B.append(sdf_piece(lambda x, y, z: smax(sbox((x, y, z), (.30, -.50, -1.10), (.62, .19, .16), .06), -9-z, .01), (-.36, -.72, -1.22), (.96, -.28, -.90), .008, 700, 'plastic'))
    st = sdf_piece(C.seat_sdf, (.50, -.30, .33), (1.42, .30, 1.33), .0075, 1700, 'seat'); B.append(st.moved((-1.02, -1.18, -1.17)))
    for y in (.05, -.95): Fr += [sweep(bez([(1.17, y-.32, -.60), (1.16, y-.05, -.565), (1.135, y+.12, -.52)], 8), (-1, 0, 0), circ(1, 8)*[.008, .005], 'black'), sweep(bez([(1.155, y-.20, -.575), (1.145, y+.10, -.535), (1.13, y+.40, -.49)], 8), (-1, 0, 0), circ(1, 6)*[.006, .008], 'rubber')]
    add('cab_dash', P); add('cab_frame', Fr+B, 'bigc')
    add('cluster', [quad(CF, .34, .13, 'face')], '', CF.o, kind='face'); add('hazard', hz, 'bigm', HZ.o, axis=axis(HZ.n))
    # moving parts
    add('steering', onto(C.steering()), 'bigm', SC, axis=axis(BF.n))
    for nm, s in (('stalk_left', -1), ('stalk_right', 1)): add(nm, onto(C.stalk(s)), 'bigm', BF(vec(s*.06, .013, -.11)), axis=axis(BF.n))
    lp = vec(.44, -.345, -.93); mv = lambda P: [Piece((p.v-C.LP)*[1.25, 1.25, 1.55]+lp, p.f, p.mat, None, p.dens, p.angle, p.uv) for p in P]; m, kf = C.lever_manual(); add('lever_manual', mv(m), 'bigm', lp, axis=[0, 0, 1]); k = mv(kf); add('knob_face', k, '', k[0].v.mean(0), O['lever_manual'], 'face')
    add('gate_manual', [Piece((p.v-C.LP)*1.25+lp, p.f, p.mat, None, p.dens, p.angle) for p in C.gate_manual()], 'bigm', lp)
    Bx = sdf_piece(lambda x, y, z: sbox((x, y, z), (.46, -.345, -1.02), (.17, .115, .115), .045), (.25, -.50, -1.16), (.66, -.20, -.88), .006, 600, 'plastic'); add('lever_box', [Bx], 'bigm')
    for n, y, w, h, t in (('pedal_clutch', .19, .085, .085, .14), ('pedal_brake', .02, .092, .085, .12), ('pedal_gas', -.15, .066, .150, .06)):
        p, piv = C.pedal(y, w, h, 5, t, px=.76, pz=-1.02, tilt=35); sh = vec(.92, y, -.76); p[-1] = sweep(bez([vec(.775, y, -1.03), vec(.85, y, -.96), sh], 6), (-1, 0, .3), rr(.010, .024, .003, 2), 'black', dens=.6); add(n, p, 'bigm', sh, axis=[0, 0, 1])
    hb = vec(.18, -.290, -.93); add('handbrake', [p.moved(hb-C.HB) for p in C.handbrake()], 'bigm', hb, axis=[0, 0, 1])
    # big door mirrors on arms
    for s, y, nm, tn in ((1, YL+.27, 'left', .45), (-1, YR-.27, 'right', .85)):
        c = vec(1.02, y, -.12); n = unit(unit(-c)+vec(-1, 0, 0)); u = unit(np.cross((0, 0, 1), n)); MF = Frame(c, u, np.cross(n, u)); q = lambda e: rr(.20+e, .40+e, .045+e/2, 5)
        g = [stack(MF, [(q(-.06), -.075), (q(-.01), -.060), (q(.022), -.020), (q(.024), .004), (q(.018), .009), (q(.004), .009), (q(.001), .003)], 'black', cap=False, base=True, angle=50), sweep(bez([(1.08, y-s*.24, .50), (1.10, y-s*.05, .40), (1.07, y, .20), (1.07, y, -.34), (1.08, y-s*.06, -.50), (1.08, y-s*.24, -.57)], 20), (-1, 0, 0), circ(1, 10)*.013, 'black', dens=.7)]
        add(f'mirror_{nm}_trim', g, 'bigc'); add(f'mirror_{nm}', [quad(MF.at(0, 0, .0035), .202, .402, 'mirror', .0455, 5)], '', c, kind='mirror')
    HD.set_frame(BF(vec(-.169*K, .012, 0)), -BF.u, BF.v, BF.n, ('rim', .169*K, .0155*K), (95, -170, 250)); HD.CLEAR = 1
    for nm, o in HD.make(O['steering'], False, 0.0, SC, 'bigm', 3000).items(): O[nm] = o
    return O
