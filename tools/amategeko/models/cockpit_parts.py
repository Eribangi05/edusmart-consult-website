"""All cockpit geometry. Returns the scene objects by node name."""
from cockpit_lib import *

# ---- shared frames -----------------------------------------------------------
c24, s24 = math.cos(math.radians(24)), math.sin(math.radians(24))
WC = vec(1.52, .36, .86)
WF = Frame(WC, (0, -1, 0), (s24, 0, c24))                       # steering wheel, n towards the driver
PV = unit([.28, 0, 1]); PN = unit([-1, 0, .28])
SF = Frame((1.735+(.80-.945)*.28, 0, .80)+PN*.016, (0, -1, 0), PV)   # centre stack face
CF = Frame((1.80, .36, .854), (0, -1, 0), (math.sin(math.radians(20)), 0, math.cos(math.radians(20))))  # instruments
LV = Frame((1.735+(.872-.945)*.28, .657, .872)+PN*.004, (0, -1, 0), PV)
RV = Frame((1.735+(.872-.945)*.28, -.657, .872)+PN*.004, (0, -1, 0), PV)

DU, DR = .0815, .0515                                          # dials: half distance and radius on the cluster

def ws_base(y): return np.array([2.35-.265*y*y, y, .99-.041*y*y])
def ws_top(y): return np.array([1.52-.223*y*y, y, 1.43-.096*y*y])

# ---- dashboard ---------------------------------------------------------------
def dash_sdf(x, y, z):
    ay = np.abs(y)
    a = (x-1.735)*float(PN[0])+(z-.945)*float(PN[2])                  # distance to the slanted face plane
    stackm = 1-sstep(.15, .20, ay)
    low = sstep(.80, .69, z)
    side = 1-stackm
    a = a+.055*low*side                                               # knees
    a = a-.012*sstep(.906, .920, z)*sstep(-.17, -.20, y)              # padded brow on the passenger side
    a = a-.004*sstep(.836, .826, z)*sstep(.79, .81, z)*sstep(-.17, -.20, y)
    t = x+.265*y*y
    zt = .950+.034*sstep(2.14, 2.34, t)-.010*(ay/.75)**2-.004*sstep(1.80, 1.95, t)*(1-sstep(2.0, 2.2, t))
    body = smax(a, z-zt, .055); body = smax(body, .575-z, .03)
    stack_ = smax(smax(a-.016, z-.945, .03), ay-.166, .02); stack_ = np.maximum(stack_, .47-z)
    stack_ = np.maximum(stack_, 1.72-.0-x-0.2)
    d = smin(body, stack_, .022)
    # cowl above the instruments
    f = sstep(1.80, 2.16, x); zc = .850-.030*f; hh = .122; hw = .216+.02*f; p = 2.7
    e = (np.maximum((np.abs(y-.36)/hw)**p+(np.maximum(np.abs(z-zc), 1e-4)/hh)**p, 1e-6)**(1/p)-1)*hh
    front = 1.692+(.972-z)*.10-x
    cowl = smax(smax(e, front, .016), x-2.2, .02)
    d = smin(d, cowl, .030)
    # recess of the instruments
    u, v, n = CF.local(x, y, z); nn = np.maximum(n, 0)
    r = smax(np.abs(u)-.1735-.13*nn, v-.0675+.045*nn, .035); r = smax(r, -v-.068-.36*nn, .035)
    r = smax(r, e+.0135, .012); r = np.maximum(r, -n-.004); d = smax(d, -r, .005)
    # vents
    for F, w, h, dp in ((LV, .122, .072, .05), (RV, .122, .072, .05), (SF.at(0, .1), .292, .066, .05)):
        u, v, n = F.local(x, y, z); b = sbox((u, v, n), (0, 0, 0), (w/2, h/2, dp), .012); d = smax(d, -b, .006)
    # slots for the defroster
    q = np.maximum(np.abs(t-2.205)-.013, ay-.27); q = np.maximum(q, .945-z); d = smax(d, -q, .005)
    ca, sa = math.cos(.55), math.sin(.55)
    X = (x-1.90)*ca-(ay-.655)*sa; Y = (x-1.90)*sa+(ay-.655)*ca
    q = np.maximum(sbox((X, Y, z*0), (0, 0, 0), (.017, .062, .1), .015), .925-z); d = smax(d, -q, .005)
    # tray under the climate panel
    u, v, n = SF.local(x, y, z); b = sbox((u, v, n), (0, -.216, 0), (.105, .024, .06), .012); d = smax(d, -b, .008)
    d = np.maximum(d, ay-.775); d = np.maximum(d, t-2.36)
    return d

def dash_mat(c, n):
    x, y, z = c.T; t = x+.265*y*y; out = []
    inside = np.array(dash_sdf(*(c-n*.0)[...].T))
    u, v, w = CF.local(x, y, z)
    for i in range(len(c)):
        m = 'pad'
        if abs(u[i]) < .19 and -.10 < v[i] < .068 and -.01 < w[i] < .095 and z[i] < .971: m = 'plasticd'
        elif z[i] < .836 and abs(y[i]) > .165: m = 'plastic'
        elif abs(y[i]) < .167 and x[i] < 1.76 and n[i][0] < -.3: m = 'plastic'
        if abs(t[i]-2.205) < .0135 and abs(y[i]) < .27 and z[i] < .953: m = 'void'
        out.append(m)
    return out

def vent(F, w, h, slats=5, tab=True, side=1):
    """Air vent: dark box, vertical vanes, horizontal slats with a bright tab."""
    P = [stack(F, [(rr(w+.007, h+.007, .012), -.002), (rr(w+.007, h+.007, .012), .003), (rr(w+.005, h+.005, .011), .0045),
                   (rr(w+.001, h+.001, .010), .0045), (rr(w-.002, h-.002, .009), .002), (rr(w-.003, h-.003, .009), -.040)],
               ['black', 'satin', 'satin', 'satin', 'plasticd'], capmat='void', dens=1.2)]
    ih = h-.006; iw = w-.0035
    for i in range(slats):
        v = (i-(slats-1)/2)*ih/(slats-.15); G = F.at(0, v, -.008, tilt=-20)
        t = .0033; d = .016                                                          # blade with a rounded nose
        sec = [(-d, -t*.35), (-.002, -t*.5), (0, -t*.25), (.0004, 0), (0, t*.25), (-.002, t*.5), (-d, t*.35)]
        p = np.array([(x, b, a) for x in (-iw/2, iw/2) for a, b in sec]); k = len(sec)
        f = [(j, k+j, k+j+1, j+1) for j in range(k-1)]
        P.append(Piece(G(p), f, 'plasticd', None, 1.4, 60))
    for i in range(7):
        P.append(box(F.at((i-3)*iw/7.2, 0, -.030), .0018, ih, .012, 'black', .6))
    if tab: P.append(slab(F.at(0, -ih/(slats-.15)*0, -.006), .034, .0062, .008, .0028, .001, 'satin', dens=1.5))
    return P

def knob(F, r, d, mat='button', ring=True, ptr=True, n=28):
    P = [stack(F, [(circ(r*1.22, n), -.002), (circ(r*1.22, n), .0015), (circ(r*1.06, n), .0015), (circ(r*1.04, n), .001)], 'black', dens=1.2)]
    if ring: P.append(stack(F, [(circ(r*1.07, n), 0), (circ(r*1.07, n), .005), (circ(r*1.0, n), .0065), (circ(r*.98, n), .0055)], 'satin', dens=1.3))
    a = np.arange(n*2)*math.pi/n; g = r*.95*(1+.018*np.where(np.arange(n*2) % 2, 1, -1)); G = np.stack([g*np.cos(a), g*np.sin(a)], 1)
    P.append(stack(F, [(G, .003), (G*.97, d-.002), (G*.93, d-.0004), (G*.82, d), (G*.78, d-.0012)], mat, dens=1.3, angle=30))
    if ptr: P.append(box(F.at(0, r*.55, d-.0006), .0016, r*.42, .0016, 'white', 1.3))
    return P

def icon(F, kind, s=.004, n=.0):
    """Very small plain marks for buttons (no letters)."""
    P = []; b = lambda u, v, w, h: P.append(quad(F.at(u, v, n+.0004), w, h, 'mark'))
    t = lambda pts: P.append(poly(F, np.array(pts)*s, n+.0004, 'mark'))
    if kind == 'bar': b(0, 0, s*2.4, s*.45)
    if kind == 'plus': b(0, 0, s*1.6, s*.35); b(0, s*.49, s*.35, s*.6); b(0, -s*.49, s*.35, s*.6)
    if kind == 'minus': b(0, 0, s*1.6, s*.35)
    if kind == 'left': t([(-.9, 0), (.5, -.8), (.5, .8)])
    if kind == 'right': t([(.9, 0), (-.5, .8), (-.5, -.8)])
    if kind == 'up': t([(0, .8), (-.8, -.5), (.8, -.5)])
    if kind == 'down': t([(0, -.8), (.8, .5), (-.8, .5)])
    if kind == 'lines':
        for i in (-1, 0, 1): b(0, i*s*.6, s*1.7, s*.26)
    if kind == 'heat':
        for i in (-1, 0, 1): b(i*s*.6, s*.15, s*.26, s*1.2)
        b(0, -s*.8, s*1.9, s*.26)
    if kind == 'sq':
        for u, v, w, h in ((0, .7, 1.8, .25), (0, -.7, 1.8, .25), (.8, 0, .25, 1.4), (-.8, 0, .25, 1.4)): b(u*s, v*s, w*s, h*s)
    if kind == 'fan':
        for a in range(3):
            G = F.at(0, 0, n+.0004, rot=a*120); P.append(poly(G, np.array([(0, .15), (.55, .4), (.45, 1), (-.1, .95)])*s, 0, 'mark'))
    return P

def dash():
    P = [sdf_piece(dash_sdf, (1.50, -.79, .46), (2.38, .79, 1.0), .0042, 7600, 'pad', matfn=dash_mat)]
    P += vent(LV, .122, .072) + vent(RV, .122, .072)
    # defroster grids
    n = 34
    for i in range(n+1):
        y = -.265+.53*i/n; P.append(box(Frame((2.205-.265*y*y, y, .953), (0, -1, 0), (1, 0, .12)), .0022, .026, .006, 'plasticd', .5))
    for s in (1, -1):
        G = Frame((1.90, s*.655, .9365), (-s*math.sin(.55), -math.cos(.55), 0), (math.cos(.55), -s*math.sin(.55), 0))
        P.append(stack(G, [(rr(.128, .038, .016), .002), (rr(.128, .038, .016), .006), (rr(.123, .033, .014), .007), (rr(.119, .029, .012), .004), (rr(.119, .029, .012), -.010)], 'plasticd', capmat='void'))
        for i in range(6): P.append(box(G.at((i-2.5)*.018, 0, .001, rot=-25), .0024, .031, .008, 'plasticd', .8))
    # ---- centre stack
    T = SF.at(0, .1); o = rr(.318, .084, .020, 6)
    iw, ih = .292, .064
    P.append(stack(T, [(o, -.004), (o, .004), (rr(.316, .082, .019, 6), .0055), (rr(.311, .077, .017, 6), .0055), (rr(.309, .075, .016, 6), .0035)], ['satin']*4, capmat=None, cap=False, dens=1.2))
    # plate with three openings: two vents and the hazard button
    for sgn in (-1, 1): P += vent(T.at(sgn*.0885, 0, .001), .118, .060)
    P.append(slab(T.at(0, 0), .046, .068, .0045, .006, mat='gloss', dens=1.2))
    P.append(stack(T, [(rr(.309, .075, .016, 6), .0035), (rr(.296, .064, .012, 6), .0025)], 'gloss', cap=False, dens=1.2))
    # information screen
    M = SF.at(0, -.006); W, H = .272, .136
    P.append(stack(M, [(rr(W+.008, H+.008, .015, 6), -.003), (rr(W+.008, H+.008, .015, 6), .004), (rr(W+.006, H+.006, .014, 6), .006), (rr(W, H, .012, 6), .006), (rr(W-.002, H-.002, .011, 6), .0045)], ['plasticd', 'satin', 'satin', 'black'], cap=True, capmat='gloss', dens=1.3))
    P.append(stack(M, [(rr(.200, .122, .006, 4), .0045), (rr(.200, .122, .006, 4), .0075), (rr(.198, .120, .005, 4), .0085), (rr(.1925, .1125, .002, 4), .0085), (rr(.190, .110, .001, 4), .0072)], 'black', cap=False, dens=1.3))
    for sgn in (-1, 1):
        for i, k in enumerate(('sq', 'lines', 'plus', 'minus') if sgn < 0 else ('fan', 'heat', 'right', 'left')):
            G = M.at(sgn*.1175, .047-i*.0225, .0045); P.append(slab(G, .027, .0155, .0032, .002, mat='button', dens=1.5)); P += icon(G.at(0, 0, .0032), k, .0036)
        P += knob(M.at(sgn*.1175, -.049, .0045), .0092, .011, 'button')
    # climate controls
    C = SF.at(0, -.128); P.append(stack(C, [(rr(.284, .082, .014, 5), -.003), (rr(.284, .082, .014, 5), .003), (rr(.281, .079, .013, 5), .0045), (rr(.274, .072, .010, 5), .0045), (rr(.272, .070, .009, 5), .003)], ['plasticd']*4, capmat='black', dens=1.3))
    for sgn in (-1, 1):
        K = C.at(sgn*.104, 0, .003); P += knob(K, .0235, .018, 'button')
        for i in range(11):
            a = math.radians(-130+26*i); G = K.at(math.sin(a)*.0315, math.cos(a)*.0315, .0004, rot=-math.degrees(a))
            P.append(quad(G, .0013, .0034, 'blue' if i < 4 else 'red' if i > 6 else 'mark'))
    P.append(slab(C.at(0, .017, .003), .122, .030, .0015, .003, mat='gloss', dens=1.3)); P += icon(C.at(-.034, .017, .0045), 'fan', .006) + icon(C.at(.034, .017, .0045), 'heat', .005)
    for i in range(4): P.append(quad(C.at(-.012+i*.008, .017, .005), .005, .003+i*.0025, 'mark'))
    for i, k in enumerate(('fan', 'heat', 'up', 'lines', 'down')):
        G = C.at((i-2)*.0262, -.018, .003); P.append(slab(G, .0245, .021, .004, .002, mat='button', dens=1.4)); P += icon(G.at(0, .001, .004), k, .0034)
    # socket in the tray
    P += knob(SF.at(-.07, -.216, -.045), .012, .006, 'black', ptr=False)
    # ---- instruments: rims round the dials
    for sgn in (-1, 1):
        G = CF.at(sgn*DU, 0); r = DR
        P.append(stack(G, [(circ(r+.0032, 56), -.001), (circ(r+.0030, 56), .0045), (circ(r+.0014, 56), .0062), (circ(r, 56), .0050), (circ(r-.0008, 56), .001)], ['black', 'satin', 'satin', 'black'], cap=False, dens=1.2))
    # ---- trim line, glove box
    y0, y1 = -.205, -.735
    # wide band of fins that joins the two vents, with a thin silver line below it across the whole side
    F = Frame((1.735+(.872-.945)*.28, -.386, .872)+PN*.0008, (0, -1, 0), PV); w, h = .398, .060
    P.append(stack(F, [(rr(w, h, .006, 3), -.004), (rr(w, h, .006, 3), .003), (rr(w-.003, h-.003, .005, 3), .004), (rr(w-.006, h-.006, .004, 3), .001)], ['plasticd']*3, capmat='void'))
    for i in range(5):
        G = F.at(0, (i-2)*.0106, .001, tilt=-22); P.append(slab(G, w-.007, .0062, .0052, .0018, .0014, 'plasticd', seg=1, dens=1.1))
    F = Frame((1.735+(.832-.945)*.28, -.468, .832)+PN*.0015, (0, -1, 0), PV); P.append(slab(F, .560, .0052, .0050, .0024, .0012, 'satin', dens=1.2))
    F = Frame((1.735+(.832-.945)*.28, .657, .8265)+PN*.0015, (0, -1, 0), PV); P.append(slab(F, .140, .0042, .0046, .002, .0012, 'satin', dens=1.2))
    G = Frame((1.735+(.70-.945)*.28, -.47, .70)-PN*.055*0, (0, -1, 0), PV)
    xs = []                                     # sits on the receding lower face
    return P

def on_dash(y, z):
    """Point and frame on the dashboard face at y,z (ray along +x)."""
    x = np.linspace(1.5, 2.1, 1201); d = dash_sdf(x, np.full_like(x, y), np.full_like(x, z)); return float(x[np.argmax(d < 0)])

def dash_low():
    P = []
    # glove box lid follows the receding face
    def grid(y0, y1, z0, z1, off, mat, nu=10, nv=8, rad=.02):
        pts = []; ring = rr(y1-y0, z1-z0, rad, 5); cy, cz = (y0+y1)/2, (z0+z1)/2
        def at(q, n): y = cy-q[0]; z = cz+q[1]; x = on_dash(y, z); g = (on_dash(y, z+.004)-on_dash(y, z-.004))/.008; nn = unit([-1, 0, g]); return vec(x, y, z)+nn*n
        N = len(ring); V = []; F = []
        levels = [(1.0, -.002), (1.0, off-.0015), (.994, off), (.88, off), (.72, off), (.5, off), (.25, off)]
        for k, n in levels: V += [at(q*k if k < .99 else q-np.sign(q)*(1-k)*.25, n) for q in ring]
        for l in range(len(levels)-1):
            for i in range(N): j = (i+1) % N; F.append((l*N+i, l*N+j, (l+1)*N+j, (l+1)*N+i))
        F.append(tuple((len(levels)-1)*N+i for i in range(N)))
        return Piece(V, F, mat, None, 1, 50)
    P.append(grid(-.715, -.195, .618, .800, .0004, 'void')); P.append(grid(-.712, -.198, .621, .797, .0045, 'plastic'))
    h = on_dash(-.455, .772); g = (on_dash(-.455, .776)-on_dash(-.455, .768))/.008; F = Frame((h, -.455, .772), (0, -1, 0), (g, 0, 1))
    P.append(stack(F, [(rr(.10, .024, .008), .003), (rr(.10, .024, .008), .009), (rr(.094, .018, .006), .010), (rr(.088, .013, .005), .008), (rr(.086, .011, .005), .004)], 'plasticd', capmat='black'))
    P.append(grid(.60, .715, .640, .800, .0004, 'void')); P.append(grid(.603, .712, .643, .797, .0035, 'plastic'))
    for i, (yy, k) in enumerate(((.690, 'up'), (.659, 'lines'), (.628, 'sq'))):
        x = on_dash(yy, .765); g = (on_dash(yy, .769)-on_dash(yy, .761))/.008; F = Frame((x, yy, .765), (0, -1, 0), (g, 0, 1)).at(0, 0, .0035)
        P.append(slab(F, .026, .022, .004, .003, mat='button')); P += icon(F.at(0, 0, .004), k, .0035)
    # steering column cover
    def rs(w, h, r, dv): q = rr(w, h, r, 5); q[:, 1] += dv; return q
    P.append(stack(WF, [(rs(.125, .115, .04, -.02), -.30), (rs(.118, .108, .04, -.012), -.16), (rs(.108, .098, .036, -.006), -.075), (rs(.102, .092, .034, -.004), -.062), (rs(.092, .082, .03, -.004), -.058)], 'plasticd', angle=50))
    # ignition lock
    K = Frame(WF(vec(.066, -.03, -.125)), unit(vec(-.5, -.35, 0)), (0, 0, 1)); K = Frame(K.o, (.55, -.83, 0), (.1, 0, 1))
    P.append(stack(K, [(circ(.0165, 20), -.02), (circ(.0165, 20), .006), (circ(.0145, 20), .008), (circ(.011, 20), .0075), (circ(.0105, 20), .004)], ['black', 'satin', 'satin', 'black'], capmat='steel'))
    return P

def band():
    """Black ceramic band round the windscreen, seen from inside."""
    def W(s, t): y0 = .70*(1-2*s)*1.03; y1 = .56*(1-2*s)*1.03; return ws_base(y0)*(1-t)+ws_top(y1)*t
    P = [surf(lambda a, b: W(a, -.02+b*.055), 24, 1, 'black'), surf(lambda a, b: W(a, .945+b*.075), 24, 1, 'black'),
         surf(lambda a, b: W(a*.035-.01, b), 2, 8, 'black'), surf(lambda a, b: W(.975+a*.035, b), 2, 8, 'black'),
         surf(lambda a, b: W(.40+a*.20, .86+b*.10*(1-(2*a-1)**4*.8)), 12, 2, 'black')]
    return [Piece(p.v, p.f if (np.cross(p.v[p.f[0][1]]-p.v[p.f[0][0]], p.v[p.f[0][2]]-p.v[p.f[0][0]]) @ vec(-1, 0, -.5)) > 0 else [q[::-1] for q in p.f], p.mat, None, .6, 60) for p in P]

# ---- steering wheel ------------------------------------------------------------
def steering():
    P = []; R = .1690; M = 16
    seams = [math.radians(a) for a in (47, 133, -52, 232)]
    th = np.linspace(0, 2*math.pi, 91)[:-1]
    for s in seams:
        s %= 2*math.pi; th = th[np.abs((th-s+math.pi) % (2*math.pi)-math.pi) > .014]; th = np.concatenate([th, [s-.011, s-.0045, s, s+.0045, s+.011]])
    th = np.sort(th % (2*math.pi)); V = []; m = []
    for t in th:
        g = min(abs((t-s+math.pi) % (2*math.pi)-math.pi) for s in seams)
        thumb = sum(math.exp(-(((t-math.radians(a)+math.pi) % (2*math.pi)-math.pi)/.20)**2) for a in (24, 156))
        dip = .0011 if g < .002 else 0
        for k in range(M):
            p = 2*math.pi*k/M; cp, sp = math.cos(p), math.sin(p)
            r = .0155-dip+(.0030*thumb*max(0, -cp*.8+sp*.6)); rn = r*1.10
            rad = R+cp*r; V.append((rad*math.cos(t), rad*math.sin(t), rn*sp))
    N = len(th); F = []
    for i in range(N):
        for k in range(M): j = (i+1) % N; l = (k+1) % M; F.append((i*M+k, j*M+k, j*M+l, i*M+l)); m.append('leather')
    P.append(Piece(WF(np.array(V)), F, m, None, 1.5, 60))
    # stitching along the inner edge
    n = 150
    for i in range(n):
        t = 2*math.pi*(i+.5)/n; ph = math.radians(142); r = .0160
        rad = R+math.cos(ph)*r; c = vec(rad*math.cos(t), rad*math.sin(t), r*1.1*math.sin(ph))
        thumb = sum(math.exp(-(((t-math.radians(a)+math.pi) % (2*math.pi)-math.pi)/.20)**2) for a in (24, 156)); c[:2] *= 1-.0030*thumb/rad*.9; c[2] += .0012*thumb
        T = vec(-math.sin(t), math.cos(t), 0); O = unit(vec(math.cos(ph)*math.cos(t), math.cos(ph)*math.sin(t), math.sin(ph)))
        T = unit(T+.35*np.cross(O, T)); S_ = np.cross(O, T); L, B, H = .0024, .00065, .0008
        v = [c-T*L, c-S_*B+O*H*.6, c+S_*B+O*H*.6, c+T*L]; v = [v[0], v[1], v[2], v[3]]
        P.append(Piece(WF(np.array(v)), [(0, 1, 2), (1, 3, 2)], 'stitch', None, 2.0, 80))
    # frame with the spokes
    def spk(u, v, n):
        a = np.abs(u); hh = .0265-.008*sstep(.06, .16, a); vc = -.010-.004*sstep(.06, .16, a)
        nc = .000-.012*sstep(.07, .165, a)
        s = smax(smax(np.abs(v-vc)-hh, np.abs(n-nc)-.0085, .010), a-.166, .004)
        # two lower legs
        k = np.clip((-v-.05)/.115, 0, 1); uc = .034+.030*k; lw = .0125-.002*k; nl = -.002-.010*k
        l = smax(smax(np.abs(a-uc)-lw, np.abs(n-nl)-.0075, .009), np.maximum(-v-.160, v+.03), .004)
        h = smax(np.sqrt((u/.082)**2+((v+.008)/.072)**2)*.075-.075, np.abs(n+.008)-.014, .010)
        return smin(smin(s, l, .016), h, .014)
    P.append(sdf_piece(lambda x, y, z: spk(*WF.local(x, y, z)), WC-.19, WC+.19, .0026, 2200, 'plasticd', 1.3))
    # horn pad
    def pad(u, v, n):
        top = .056-.012*(u/.08)**2; k = np.clip((v+.075)/.13, 0, 1); w = .050+.033*k**.8
        o = smax(smax(np.abs(u)-w, v-top, .034), -v-.078+.10*(u*u)/.05, .034)
        dome = .0245-.010*((u/.085)**2+((v+.005)/.075)**2)
        return smax(o, np.maximum(n-dome, -n-.004), .012)
    P.append(sdf_piece(lambda x, y, z: pad(*WF.local(x, y, z)), WC-.11, WC+.11, .0021, 1700, 'horn', 1.4))
    # plain round disc, no badge
    E = WF.at(0, .004, .0236); r = .0245; n = 48
    ring = [(circ(r, n), -.002), (circ(r-.0002, n), .0014), (circ(r-.0011, n), .0024), (circ(r-.0025, n), .0024), (circ(r-.0036, n), .0014), (circ(r-.0038, n), -.001)]
    P.append(stack(E, ring, 'chrome', cap=False, dens=1.6))
    P.append(stack(E, [(circ(r-.0036, n), .0002), (circ(r-.0052, n), .0002), (circ(r-.0060, n), .0010), (circ(r-.010, n), .0018), (circ(r-.016, n), .0023)], ['void', 'steel', 'steel', 'steel'], dens=1.6, angle=60))
    # buttons on the spokes
    for s in (-1, 1):
        B = WF.at(s*.1145, -.009, .0062, yaw=s*6)
        P.append(stack(B, [(rr(.056, .038, .009, 5), -.004), (rr(.056, .038, .009, 5), .0012), (rr(.0545, .0365, .0085, 5), .0020), (rr(.052, .034, .008, 5), .0014)], 'gloss', dens=1.5))
        G = B.at(-s*.010, 0, .0014); P.append(stack(G, [(circ(.0142, 32), 0), (circ(.0142, 32), .0018), (circ(.0132, 32), .0027), (circ(.0068, 32), .0020)], 'button', cap=False, dens=1.6)); P.append(stack(G, [(circ(.0062, 24), 0), (circ(.0062, 24), .0030), (circ(.0055, 24), .0036)], 'button', dens=1.6))
        for k, u, v in (('up', 0, .0102), ('down', 0, -.0102), ('left', -.0102, 0), ('right', .0102, 0)): P += icon(G.at(u, v, .0025), k, .0017)
        for i, k in enumerate(('plus', 'minus') if s < 0 else ('sq', 'lines')):
            Q = B.at(s*.0165, .008-.016*i, .0014); P.append(slab(Q, .016, .0135, .0025, .002, mat='button', dens=1.6)); P += icon(Q.at(0, 0, .0025), k, .0024)
    # bright inserts on the lower legs
    for s in (-1, 1):
        a = [(s*.0385, -.070, .0065), (s*.049, -.105, .0032), (s*.0605, -.144, -.0012)]; pth = WF(bez(a, 8)); sec = np.array([(-.0022, 0), (.0022, 0), (.0015, .0011), (-.0015, .0011)])
        P.append(sweep(pth, WF.n, sec, 'satin', dens=1.5))
    return P

def stalk(s):
    pts = [(s*.045, .010, -.085), (s*.085, .016, -.082), (s*.125, .024, -.076), (s*.150, .030, -.070), (s*.172, .034, -.065)]
    path = WF(bez(pts, 14)); sc = [(1-.15*i/13)*(1.12 if i in (9, 10, 11) else 1) for i in range(14)]
    P = [sweep(path, WF.n, np.stack([.0100*np.cos(np.arange(14)*math.pi/7), .0072*np.sin(np.arange(14)*math.pi/7)], 1), 'plasticd', scale=sc, dens=1.2)]
    for i, k in enumerate(('lines', 'sq')):
        c = path[6+4*i]+WF.n*.0084; F = Frame(c, unit(path[-1]-path[0])*s, WF.v); P += icon(F, k, .0032)
    # collar
    a, b = path[8], path[9]; t = unit(b-a); u = unit(np.cross(WF.v, t)); G = Frame(a, u, np.cross(t, u)); o = np.stack([.0100*np.cos(np.arange(20)*math.pi/10), .0125*np.sin(np.arange(20)*math.pi/10)], 1)*.86
    P.append(stack(G, [(o*.9, -.001), (o*1.03, -.0004), (o*1.03, .0010), (o*.9, .0016)], 'satin', cap=False))
    return P

# ---- levers, brake, pedals -------------------------------------------------------
LP = vec(1.572, 0, .505)
def tilted(o, deg): a = math.radians(deg); return Frame(o, (0, -1, 0), (math.cos(a), 0, math.sin(a)))
def lever_manual():
    P = []; F = tilted(LP, 14); n = 30
    def fold(rx, ry, k, ph): a = np.arange(n)*2*math.pi/n; q = np.abs(np.cos(a))**.7*np.sign(np.cos(a)), np.abs(np.sin(a))**.7*np.sign(np.sin(a)); g = 1+k*np.cos(4*a+ph)+k*.5*np.cos(9*a+ph*2); return np.stack([q[0]*rx*g, q[1]*ry*g], 1)
    rings = []
    for i in range(15):
        t = i/14; rx = .0335*(1-t)**1.25+.0125; ry = .0440*(1-t)**1.25+.0125; w = .0030*min(1, t*6)*math.sin(t*math.pi*5.0)*(1-t*.5)
        q = fold(rx+w, ry+w, .05*math.sin(t*math.pi)**.7, t*2.2); rings.append((q, .032+.096*t))
    P.append(stack(F, rings, 'seatside', cap=False, dens=1.3, angle=60))
    c = lambda r: circ(r, 28)
    P.append(stack(F, [(c(.0135), .122), (c(.0145), .126), (c(.0145), .136), (c(.0128), .139), (c(.0118), .139)], ['satin']*4, cap=False, dens=1.3))
    prof = [(.0118, .139), (.0125, .150), (.0165, .163), (.0215, .173), (.0248, .184), (.0258, .194), (.0250, .203), (.0226, .211), (.0205, .2150), (.0198, .2162)]
    P.append(stack(F, [(c(r), z) for r, z in prof], 'leather', cap=False, dens=1.4, angle=60))
    P.append(stack(F, [(c(.0202), .2155), (c(.0200), .2168), (c(.0192), .2172), (c(.0186), .2166)], ['satin']*3, capmat='gloss', dens=1.4))
    face = quad(F.at(0, 0, .2171), .036, .036, 'face', .0179, 6)
    return P, [face]
def gate_manual():
    F = Frame((1.572, 0, .538), (0, -1, 0), (1, 0, .10))
    return [stack(F, [(rr(.122, .142, .03, 6), -.004), (rr(.122, .142, .03, 6), .003), (rr(.118, .138, .029, 6), .0045), (rr(.110, .130, .026, 6), .0045), (rr(.106, .126, .025, 6), .001), (rr(.104, .124, .024, 6), -.01)], ['satin']*3+['black']*2, cap=True, capmat='void')]
def lever_auto():
    F = tilted(LP, 10); c = lambda r: circ(r, 20); P = [stack(F, [(c(.0085), .02), (c(.0075), .115)], 'chrome', cap=False)]
    def e(rx, ry, du=0): q = circ(1, 28); return np.stack([np.sign(q[:, 0])*np.abs(q[:, 0])**.8*rx, np.sign(q[:, 1])*np.abs(q[:, 1])**.8*ry+du], 1)
    P.append(stack(F, [(e(.011, .012), .100), (e(.0125, .0135), .108), (e(.0135, .015), .125), (e(.0165, .021, -.002), .148), (e(.0195, .028, -.005), .168), (e(.0205, .030, -.006), .182), (e(.0190, .028, -.006), .192), (e(.0135, .021, -.006), .198), (e(.006, .010, -.006), .200)], 'leather', dens=1.4, angle=60))
    P.append(stack(F, [(e(.0132, .0142), .106), (e(.0142, .0152), .109), (e(.0142, .0152), .112), (e(.0136, .0147), .115)], 'satin', cap=False, dens=1.3))
    G = Frame(F(vec(0, .024, .178)), (0, -1, 0), F.n, F.v); G = Frame(F(vec(.0206, -.004, .176)), -F.v, F.n); G = Frame(F(vec(-.0196, -.004, .178)), F.v*-1, F.n, None) if False else Frame(F(vec(-.0195, -.006, .178)), -F.v, F.n)
    P.append(slab(G, .020, .011, .0035, .004, mat='chrome', dens=1.3))
    return P
GF = Frame((1.572, 0, .538), (0, -1, 0), (1, 0, .10))
def gate_auto():
    P = [stack(GF, [(rr(.122, .142, .026, 6), -.004), (rr(.122, .142, .026, 6), .003), (rr(.118, .138, .025, 6), .0045), (rr(.112, .132, .023, 6), .0045), (rr(.110, .130, .022, 6), .0035)], ['satin']*3+['black'], capmat='gloss')]
    S_ = GF.at(.012, 0, .0036); P.append(stack(S_, [(rr(.030, .100, .012, 5), 0), (rr(.030, .100, .012, 5), .0022), (rr(.028, .098, .011, 5), .003), (rr(.022, .092, .009, 5), .002)], ['satin']*2+['black'], capmat='void'))
    return P, [quad(GF.at(-.030, 0, .0039), .026, .104, 'face')]

HB = vec(1.02, 0, .505)
def handbrake():
    a = math.radians(9); T = vec(math.cos(a), 0, math.sin(a)); F = Frame(HB, (0, -1, 0), np.cross(T, (0, -1, 0)), T); c = lambda rx, ry: circ(1, 22)*[rx, ry]
    P = [stack(F, [(c(.011, .015), .0), (c(.011, .014), .06), (c(.0125, .015), .09)], 'black', cap=False), stack(F, [(c(.0125, .015), .088), (c(.0165, .0195), .094), (c(.0170, .0205), .13), (c(.0160, .0190), .17), (c(.0165, .0200), .205), (c(.0150, .0180), .222), (c(.012, .014), .228), (c(.0095, .011), .229)], 'leather', cap=False, dens=1.3, angle=60),
         stack(F, [(c(.0098, .0114), .2275), (c(.0098, .0114), .231), (c(.0075, .0085), .2315), (c(.0070, .0080), .229), (c(.0070, .0080), .236), (c(.0060, .0070), .2375)], 'chrome', dens=1.3)]
    return P

def pedal(y, w, h, bars, taper, px=1.905, pz=.425, tilt=30):
    """Metal plate with rubber bars; the pivot is at the top of the arm."""
    piv = vec(2.03, y, .68); F = Frame((px, y, pz), (0, -1, 0), (math.sin(math.radians(tilt)), 0, math.cos(math.radians(tilt))))
    def tr(k, z, e=0): q = rr(w-2*e, h-2*e, max(.011-e, .002), 5); q = q.copy(); q[:, 0] *= 1+taper*(q[:, 1]/h); return (q*k, z)
    P = [stack(F, [tr(1, -.005), tr(1, .0010), tr(1, .0022, .0008), tr(1, .0022, .0045), tr(1, .0010, .0055)], ['steel']*4, dens=1.3, base=True, capmat='steel')]
    for i in range(bars):
        v = (i-(bars-1)/2)*(h-.018)/bars*1.02; ww = (w-.017)*(1+taper*v/h); bh = (h-.018)/bars*.56; G = F.at(0, v, .0010)
        P.append(stack(G, [(rr(ww, bh, bh*.45, 3), 0), (rr(ww, bh, bh*.45, 3), .0036), (rr(ww-.0016, bh-.0016, bh*.38, 3), .0050), (rr(ww-.005, bh-.005, bh*.2, 3), .0053)], 'rubber', dens=1.4))
    pts = bez([F(vec(0, h*.1, -.006)), F(vec(0, h*.55, -.03)), (piv+F(vec(0, h*.8, -.05)))/2, piv], 9)
    P.append(sweep(pts, (-1, 0, .3), rr(.009, .022, .003, 2), 'black', dens=.6)); return P, piv

def hazard():
    H = SF.at(0, .1, .0045); w, h = .034, .046
    P = [stack(H, [(rr(w+.003, h+.003, .005), -.002), (rr(w+.003, h+.003, .005), .0002)], 'void', cap=False), slab(H, w, h, .0045, .004, .0012, 'button', dens=1.8)]
    def tri(r): return np.array([(r*math.cos(math.radians(a)), r*math.sin(math.radians(a))) for a in (90, 210, 330)])
    T = H.at(0, -.0015, .0046)
    def ring(a, b, m, n): A, B = tri(a), tri(b); v = np.vstack([A, B]); return Piece(T(np.hstack([v, np.full((6, 1), n)])), [(i, (i+1) % 3, 3+(i+1) % 3, 3+i) for i in range(3)], m, None, 2.2)
    P += [ring(.0128, .0092, 'red', .0002), ring(.0066, .0036, 'red', .0002)]
    return P, H.o

# ---- cabin ---------------------------------------------------------------------
def door_sdf(x, y, z):
    yi = .745-.010*sstep(.90, .70, z)-.012*sstep(.62, .50, z)+.012*sstep(1.7, 2.0, x)
    d = smax(yi-y, z-.948, .035); d = np.maximum(d, y-.83); d = np.maximum(d, .27-z)
    # arm rest rising to the front with the pull handle
    zc = .655+.05*sstep(1.45, 1.75, x)-.02*sstep(1.1, .9, x); arm = sbox((x, y, z-zc), (1.36, .72, 0), (.40, .062, .030), .024)
    d = smin(d, arm, .045)
    rear = sbox((x, y, z-.655), (.30, .72, 0), (.30, .055, .028), .024); d = smin(d, rear, .045)
    pocket = sbox((x, y, z), (1.42, .73, .40), (.42, .045, .075), .03); d = smin(d, pocket, .03)
    slot = sbox((x, y, z), (1.36, .688, .475), (.36, .016, .05), .012); d = smax(d, -slot, .008)
    pull = sbox((x, y, z), (1.24, .715, .70), (.085, .022, .045), .015); d = smax(d, -pull, .010)
    cup = sbox((x, y, z), (1.60, .742, .815), (.075, .018, .030), .016); d = smax(d, -cup, .008)
    line = np.abs(z-.868+.02*sstep(1.3, 2.0, x))-.004; d = smax(d, -np.maximum(line, yi+.004-y-.008)*1.0, .004) if False else d
    return d
def door_mat(c, n):
    return ['pad' if z > .868 else 'plastic' for x, y, z in c]

def pillars():
    P = []
    a = np.arange(12)*2*math.pi/12; sec = np.stack([np.sign(np.cos(a))*np.abs(np.cos(a))**.75, np.sign(np.sin(a))*np.abs(np.sin(a))**.75], 1)
    # light trim: windscreen pillar and roof rail in one sweep
    base = [(2.33, .752, .90), (2.20, .728, .975), (2.02, .688, 1.080), (1.84, .650, 1.185), (1.66, .612, 1.290), (1.52, .584, 1.362), (1.40, .572, 1.396), (1.2, .570, 1.405), (.7, .570, 1.405), (.30, .572, 1.395), (.12, .578, 1.370)]
    path = bez(base, 22); inward = np.array([unit(vec(1.0 if p[0] > 1.4 else 1.0, .15, 1.12)-p) if p[0] > 1.4 else unit(vec(p[0], 0, 1.17)-p) for p in path])
    wid = [(.040+.026*sstep(2.02, 2.28, p[0]), .024) for p in path]
    P.append(sweep(path, inward, sec, 'trim', scale=wid, dens=1.1, angle=60))
    # black weather strip and door frame outside it
    off = np.array([p+vec(-.035, .040, -.022) if p[0] > 1.45 else p+vec(0, .030, -.032) for p in path[2:]]); P.append(sweep(off, inward[2:], sec, 'black', scale=[(.046, .013)]*len(off), dens=.8, angle=60))
    off = np.array([p+vec(-.075, .062, -.035) if p[0] > 1.45 else p+vec(0, .038, -.052) for p in path[3:]]); P.append(sweep(off, inward[3:], sec, 'plasticd', scale=[(.018, .016)]*len(off), dens=.8, angle=60))
    # corner panel that carries the door mirror
    tri = [(2.20, .795, .940), (1.915, .800, .940), (1.915, .778, .985), (1.99, .752, 1.065)]
    v = [np.array(p) for p in tri]; back = [p+vec(0, .02, 0) for p in v]; P.append(Piece(v+back, [(0, 1, 2, 3)[::-1], (1, 5, 6, 2)[::-1], (2, 6, 7, 3)[::-1]], 'plasticd', None, 1, 30))
    # window sill rubber
    P.append(sweep([(2.12, .800, .948), (1.0, .800, .948), (-.35, .795, .948)], (0, 0, 1), rr(.05, .014, .005, 3), 'rubber', dens=.7))
    # B pillar
    path = bez([(.745, .578, 1.41), (.76, .612, 1.29), (.775, .672, 1.12), (.785, .722, .97), (.79, .745, .86)], 12); P.append(sweep(path, (0, -1, .1), sec, 'trim', scale=[(.050+.02*i/11, .022) for i in range(12)], angle=60))
    path = bez([(.79, .745, .88), (.79, .742, .60), (.79, .738, .28)], 5); P.append(sweep(path, (0, -1, 0), sec, 'plastic', scale=[(.080, .026)]*5, angle=60, dens=.6))
    # seat belt
    P.append(sweep(bez([(.772, .640, 1.14), (.778, .690, .97), (.78, .708, .75), (.78, .705, .42)], 9), (0, -1, 0), rr(.046, .002, .0009, 1), 'rubber', dens=.6)); G = Frame((.770, .642, 1.15), (1, 0, 0), (0, -.45, 1)); P.append(slab(G, .064, .030, .012, .008, .003, mat='plasticd'))
    # C pillar
    path = bez([(.10, .560, 1.40), (-.03, .588, 1.29), (-.20, .632, 1.12), (-.36, .672, .965)], 12); P.append(sweep(path, [unit(vec(.9, 0, 1.1)-p) for p in path], sec, 'trim', scale=[(.085+.05*i/11, .028) for i in range(12)], angle=60))
    # sun visor
    F = Frame((1.415, .335, 1.398), (0, -1, 0), unit([1, 0, -.10])*1.0); F = Frame((1.405, .335, 1.394), (0, -1, 0), (-1, 0, .13))
    P.append(stack(F, [(rr(.375, .150, .032, 6), -.012), (rr(.385, .160, .034, 6), -.006), (rr(.385, .160, .034, 6), .002), (rr(.375, .150, .032, 6), .008), (rr(.30, .09, .02, 6), .009)], 'liner', angle=60))
    P.append(slab(F.at(0, .0, .009), .16, .085, .0016, .008, mat='trim'))
    # grab handle
    P.append(sweep(bez([(1.08, .545, 1.372), (1.05, .520, 1.352), (.98, .510, 1.345), (.91, .520, 1.352), (.88, .545, 1.372)], 12), (0, -.5, -1), circ(1, 10)*[.010, .007], 'trim', dens=.6))
    # speaker
    F = Frame((1.80, .737, .455), (1, 0, 0), (0, 0, 1)) ; P.append(stack(F, [(circ(.088, 36), -.03), (circ(.088, 36), .004), (circ(.084, 36), .008), (circ(.077, 36), .008), (circ(.074, 36), .003), (circ(.03, 36), .008)], ['plasticd']*4+['carpet'], capmat='carpet', dens=.8))
    # opening lever
    F = Frame((1.60, .752, .815), (1, 0, 0), (0, 0, 1)); P.append(stack(F, [(rr(.115, .026, .010, 5), -.002), (rr(.115, .026, .010, 5), .012), (rr(.110, .021, .009, 5), .015), (rr(.10, .012, .005, 5), .0145)], 'satin', dens=1.2))
    # cloth insert
    F = Frame((1.30, .7385, .775), (1, 0, 0), (0, -.05, 1)); P.append(slab(F, .40, .115, .006, .03, .003, mat='seat', seg=5))
    return P

def switches(full):
    P = []; F = Frame((1.46, .690, .7035), (0, -1, 0), (1, 0, .10)) if False else Frame((1.50, .688, .7065), (0, -1, 0), (1, 0, .17))
    P.append(slab(F, .056, .125 if full else .07, .004, .010, mat='gloss'))
    for i in range(4 if full else 1): P.append(slab(F.at((-1 if i % 2 else 1)*.0125 if full else 0, .032-(i//2)*.042 if full else 0, .004), .020, .030, .006, .004, .002, mat='button'))
    return P

def mirror_housing(s):
    n = unit([-1, -s*.36, .04]); u = unit(np.cross((0, 0, 1), n)); F = Frame((1.95, s*.98, 1.02), u, np.cross(n, u), n); q = lambda w, h, r: rr(w, h, r, 7)
    def sh(w, h, r, du, dv): a = q(w, h, r).copy(); a[:, 0] += du; a[:, 1] += dv; return a
    k = s                       # car side in local u: left mirror has the car on its right
    dark = [stack(F, [(q(.236, .160, .060), -.022), (q(.238, .162, .060), -.004), (q(.232, .156, .058), .006), (q(.224, .148, .055), .008), (q(.212, .136, .050), .004), (q(.204, .129, .047), -.001)], 'black', cap=False, angle=50, dens=1.1)]
    a, b = F(vec(k*.095, -.040, -.030)), vec(2.045, s*.785, .968); dark.append(sweep(bez([a, (a+b)/2+vec(.01, 0, -.012), b], 6), (0, 0, 1), rr(.060, .036, .012, 3), 'plasticd', dens=.7, angle=50))
    paint = [stack(F, [(q(.236, .160, .060), -.022)]+[(sh(.236*(1-t**2.6*.55), .160*(1-t**2.4*.50), .060*(1-t**2.6*.45), 0, t*t*.004), -.022-.088*math.sin(t*math.pi/2)) for t in (.25, .45, .62, .76, .88, .96, 1)], 'paint', cap=True, angle=60)]
    p = paint[0]; paint = [Piece(p.v, [f[::-1] for f in p.f], p.mat, None, 1, 60)]
    return F, dark, paint, quad(F, .206, .131, 'mirror', .048, 7)

def tunnel_sdf(x, y, z):
    ay = np.abs(y); zt = .478+.052*sstep(1.36, 1.50, x)+.02*sstep(1.60, 1.70, x); w = .100+.035*sstep(1.40, 1.62, x)
    d = smax(smax(z-zt, ay-w, .022), np.maximum(.70-x, x-1.80), .02); d = smin(d, smax(smax(z-.40, ay-.13, .04), .4-x, .02), .04)
    arm = sbox((x, y, z), (.80, 0, .535), (.125, .080, .055), .025); d = smin(d, arm, .012)
    for cx in (1.36, 1.27): d = smax(d, -np.maximum(np.sqrt((x-cx)**2+(y+.0)**2)-.036, .43-z), .005)
    sl = np.maximum(sbox((x, y, z*0), (1.075, 0, 0), (.10, .022, .2), .018), .455-z); return smax(d, -sl, .006)

def seat_sdf(x, y, z):
    """Front seat around y = 0."""
    ay = np.abs(y); zt = .525+.022*sstep(1.05, 1.30, x)-.05*sstep(1.28, 1.38, x)
    cu = sbox((x, y, z), (1.08, 0, .45), (.27, .235, .075), .05); cu = smax(cu, z-zt+.012*np.cos(np.clip(y/.15, -1, 1)*math.pi/2), .03)
    bol = scap((x, ay, z), (.86, .215, .525), (1.28, .220, .535), .038, .034); d = smin(cu, bol, .05)
    ang = math.radians(15); X = (x-.80)*math.cos(ang)+(z-.50)*math.sin(ang); Z = -(x-.80)*math.sin(ang)+(z-.50)*math.cos(ang)
    wz = .235-.055*sstep(.42, .62, Z); bk = sbox((X, y*.235/wz, Z), (0, 0, .29), (.055, .235, .31), .05); d2 = smax(bk, X-.045-.012*np.cos(np.clip(Z/.3-1, -1, 1)*1.5), .02)
    sb = scap((X, ay, Z), (.055, .205, .06), (.035, .185, .46), .036, .028); d2 = smin(d2, sb, .05)
    hr = sbox((X, y, Z), (.012, 0, .715), (.042, .130, .080), .04); d3 = smin(d2, hr, .008); po = np.minimum(scap((X, ay, Z), (0, .055, .55), (0, .055, .70), .007, .007), 9); return np.minimum(smin(d, d3, .03), po)
def seat_mat(c, n):
    return ['seat']*len(c)
def bench_sdf(x, y, z):
    ay = np.abs(y); sc = (np.sqrt((ay-.34)**2+4e-4)); cu = sbox((x, y, z), (.24, 0, .44), (.25, .62, .085), .05); cu = smax(cu, z-.515-.02*sstep(.0, .25, sc-.02), .03)
    ang = math.radians(20); X = (x+.0)*math.cos(ang)+(z-.48)*math.sin(ang); Z = -(x+.0)*math.sin(ang)+(z-.48)*math.cos(ang)
    b = sbox((X, y, Z), (0, 0, .27), (.07, .62, .28), .05); b = smax(b, X-.052-.02*sstep(.0, .25, sc-.02), .03); d = smin(cu, b, .03)
    for cy in (.36, -.36): d = smin(d, sbox((X, y-cy, Z), (-.01, 0, .60), (.045, .125, .065), .035), .012)
    return d

def shell():
    """Roof lining, floor, bulkhead, rear shelf, rear window frame."""
    P = []; hz = lambda x, y: 1.437-.030*(y/.56)**2-.030*(1-min(1, max(0, (x-.05)/.35)))**2
    P.append(surf(lambda a, b: (lambda y: vec((1.50-.223*y*y)*(1-b)+.06*b, y, hz((1.50-.223*y*y)*(1-b)+.06*b, y)))(-.60+1.2*a), 16, 14, 'liner', flip=False))
    # front edge roll of the lining
    e = [vec(1.497-.223*y*y, y, 1.432-.030*(y/.56)**2) for y in np.linspace(-.57, .57, 21)]; P.append(sweep(e, (0, 0, -1), circ(1, 10)*[.012, .009], 'liner'))
    P.append(slab(Frame((1.36, 0, 1.432), (0, -1, 0), (-1, 0, 0)), .16, .11, .018, .025, .006, mat='trim', seg=5)); 
    for s in (-1, 1): P.append(slab(Frame((1.36, s*.035, 1.414), (0, -1, 0), (-1, 0, 0)), .045, .06, .003, .010, mat='white'))
    P.append(surf(lambda a, b: vec(.45+1.52*b, -.80+1.6*a, .255), 12, 8, 'carpet')); P.append(surf(lambda a, b: vec(1.97+.20*b, -.80+1.6*a, .255+.42*b**1.3), 12, 5, 'carpet'))
    P.append(surf(lambda a, b: vec(-.5+.96*b, -.8+1.6*a, .30-.045*b), 6, 3, 'carpet'))
    P.append(surf(lambda a, b: vec(-.13-.32*b, -.68+1.36*a, .965+.012*b), 8, 4, 'carpet', flip=True))
    # rear window band and top frame
    B = lambda y: vec(-.42+.10*y*y, y, .985); T = lambda y: vec(.03-.15*y*y*0, y, 1.405-.03*(y/.56)**2)
    W = lambda s, t: B(.66*(1-2*s))*(1-t)+T(.56*(1-2*s))*t
    for a0, a1, b0, b1 in ((0, 1, -.03, .06), (0, 1, .92, 1.03), (0, .05, 0, 1), (.95, 1, 0, 1)):
        P.append(surf(lambda a, b: W(a0+(a1-a0)*a, b0+(b1-b0)*b), 12 if a1-a0 > .5 else 2, 2 if a1-a0 > .5 else 8, 'black', flip=True))
    P.append(surf(lambda a, b: vec(.075-.05*b, -.60+1.2*a, hz(.075, -.60+1.2*a)-.005-.018*b), 14, 2, 'liner'))
    return P

def face_to(p, target):
    """Make open surfaces look at a point in the cabin."""
    f = []
    for q in p.f:
        a = p.v[list(q)]; n = np.cross(a[1]-a[0], a[2]-a[0]); f.append(q if n @ (np.array(target)-a.mean(0)) > 0 else q[::-1])
    return Piece(p.v, f, p.mat, None, p.dens, p.angle)

# ---- everything -------------------------------------------------------------------
def build_all():
    O = {}
    def add(name, P, atlas, origin=(0, 0, 0), parent=None, kind='baked', **ex): O[name] = build_object(name, P, atlas, origin, parent, kind, ex); return O[name]
    axis = lambda a: [round(float(a[0]), 4), round(float(a[2]), 4), round(float(-a[1]), 4)]
    add('dash', dash()+dash_low()+band(), 'front'); print('dash')
    add('cluster', [quad(CF.at(0, 0, 0), .34, .13, 'face')], None, CF.o, kind='face')
    add('cluster_lens', [quad(CF.at(0, -.001, .012, tilt=4), .345, .126, 'glass')], None, CF.o, kind='glass')
    add('screen', [quad(SF.at(0, -.006, .0074), .190, .110, 'screen')], None, SF.at(0, -.006, .0074).o, kind='screen')
    hz, ho = hazard(); add('hazard', hz, 'moving', ho, axis=axis(SF.n))
    add('steering', steering(), 'moving', WC, axis=axis(WF.n)); print('wheel')
    add('stalk_left', stalk(-1), 'moving', WF(vec(-.045, .010, -.085)), axis=axis(WF.n)); add('stalk_right', stalk(1), 'moving', WF(vec(.045, .010, -.085)), axis=axis(WF.n))
    O['lever'] = empty('lever', LP); O['lever']['axis'] = [0, 0, 1]
    m, kf = lever_manual(); add('lever_manual', m, 'moving', LP, O['lever']); add('knob_face', kf, None, kf[0].v.mean(0), O['lever_manual'], 'face')
    add('selector', lever_auto(), 'moving', LP, axis=[0, 0, 1])
    add('gate_manual', gate_manual(), 'moving', GF.o); ga, gf = gate_auto(); add('gate_auto', ga, 'moving', GF.o); add('gate_face', gf, None, gf[0].v.mean(0), O['gate_auto'], 'face')
    add('handbrake', handbrake(), 'moving', HB, axis=[0, 0, 1])
    for n, y, w, h, b, t, kw in (('pedal_clutch', .475, .070, .080, 5, .16, {}), ('pedal_brake', .365, .076, .080, 5, .14, {}), ('pedal_gas', .245, .054, .104, 5, .10, dict(px=1.93, pz=.41, tilt=34))):
        p, piv = pedal(y, w, h, b, t, **kw); add(n, p, 'moving', piv, axis=[0, 0, 1])
    # inside mirror
    mc = vec(1.55, 0, 1.34); n = unit(unit(EYE-mc)+unit(vec(-1, 0, .02))); u = unit(np.cross((0, 0, 1), n)); MF = Frame(mc, u, np.cross(n, u), n)
    q = lambda w, h, r: rr(w, h, r, 6); P = [stack(MF, [(q(.20, .035, .017), -.034), (q(.235, .060, .026), -.026), (q(.254, .078, .032), -.012), (q(.256, .080, .033), .000), (q(.253, .077, .032), .004), (q(.247, .071, .029), .005), (q(.243, .068, .027), .001)], 'black', cap=False, base=True, angle=60, dens=1.3)]
    P.append(slab(MF.at(0, -.043, -.012), .030, .012, .012, .004, .002, mat='black')); P.append(sweep(bez([MF(vec(0, 0, -.03)), (1.60, .0, 1.375), (1.655, 0, 1.392)], 6), (0, 1, 0), circ(1, 10)*[.010, .010], 'black')); P.append(slab(Frame((1.672, 0, 1.372), (0, -1, 0), unit([-.83, 0, .44])), .045, .06, .018, .012, .005, mat='black'))
    add('mirror_mid_housing', P, 'moving', mc); add('mirror_mid', [quad(MF.at(0, 0, .0012), .244, .069, 'mirror', .0275, 6)], None, mc, kind='mirror')
    for s, nm in ((1, 'left'), (-1, 'right')):
        F, dk, pt, g = mirror_housing(s); add(f'mirror_{nm}_trim', dk, 'cabin'); add(f'mirror_{nm}_housing', pt, None, F.o, kind='paint'); add(f'mirror_{nm}', [g], None, F.o, kind='mirror')
    # cabin
    door = sdf_piece(door_sdf, (-.36, .60, .26), (2.12, .84, .97), .0062, 1900, 'plastic', matfn=door_mat); pil = pillars(); C = [door, door.mirrored()]
    for p in pil: C += [p, p.mirrored()]
    C += switches(True) + [p.mirrored() for p in switches(False)]
    C += [face_to(p, (1.0, 0, 1.0)) if p.angle == 60 and len(p.f) < 400 and set(p.mat) <= {'liner', 'carpet', 'black'} and p.nrm is None else p for p in shell()]
    C.append(sdf_piece(tunnel_sdf, (.38, -.18, .25), (1.82, .18, .61), .0045, 1600, 'plastic')); print('doors')
    C.append(sdf_piece(bench_sdf, (-.42, -.68, .30), (.55, .68, 1.20), .0085, 1500, 'seat')); seat = sdf_piece(seat_sdf, (.50, -.30, .33), (1.42, .30, 1.33), .0065, 1500, 'seat', matfn=seat_mat)
    seams = []
    for sg in (1, -1):
        for back in (0, 1):
            pt = []
            for k in np.linspace(0, 1, 9):
                y = sg*(.150-.010*back)
                if back: z = .60+.42*k; q = np.linspace(1.3, .55, 751); d = seat_sdf(q, np.full_like(q, y), np.full_like(q, z)); pt.append((q[np.argmax(d < 0)], y, z))
                else: x = .93+.40*k; q = np.linspace(.75, .4, 351); d = seat_sdf(np.full_like(q, x), np.full_like(q, y), q); pt.append((x, y, q[np.argmax(d < 0)]))
            seams.append(sweep(pt, (.9, 0, .5) if back else (0, 0, 1), circ(1, 4)*[.0028, .0016], 'seatside', dens=.8, angle=80))
    C += [p.moved((0, -.37, 0)) for p in seams]
    C.append(seat.moved((0, -.37, 0))); add('cabin', C, 'cabin'); add('seat_driver', [seat.moved((0, .36, 0))]+[p.moved((0, .36, 0)) for p in seams], 'cabin', (.80, .36, .50)); print('cabin')
    return O
