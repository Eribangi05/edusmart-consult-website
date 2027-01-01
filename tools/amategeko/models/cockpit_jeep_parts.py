"""Geometry of the 4x4 cockpit (own design, no brand): flat upright dashboard, bolted panels, roll bar, flat windscreen,
bonnet with snorkel.  Same axes and eye point as cockpit_parts.py: X forward, Y left, Z up."""
import cockpit_lib as L
from cockpit_lib import *
import cockpit_parts as C
from cockpit_parts import WC, WF, DU, DR, CF

MATS.update({
    'panel':   (S(118, 121, 119), .48, 'grain', .5, 0, .42),        # painted plate behind the bolts
    'paneld':  (S(74, 77, 77), .5, 'grain', .6, 0, .42),
    'khaki':   (S(124, 112, 90), .93, 'fabric', 1.1, 0, .12),
    'canvas':  (S(66, 65, 60), .93, 'fabric', 1.0, 0, .12),
    'foam':    (S(33, 34, 36), .9, 'cloth', .8, 0, .15),
    'web':     (S(78, 78, 80), .8, 'cloth', .8, 0, .2),
    'mat':     (S(31, 32, 34), .75, 'grain', .8, 0, .3),
    'edge':    (S(150, 190, 180), .3, '', 0, 0, .5),
    'bolt':    (S(96, 98, 101), .38, '', 0, 0, .6),
    'light':   (S(238, 241, 245), .5, '', 0, 0, .3),
    'amber':   (S(240, 160, 40), .5, '', 0, 0, .3),
    'cold':    (S(80, 150, 235), .5, '', 0, 0, .3),
    'warm':    (S(230, 70, 50), .5, '', 0, 0, .3),
    'stitchj': (S(176, 160, 128), .7, '', 0, 0, .3),
})
# ---- frames -------------------------------------------------------------------
K = .06; DV = unit([K, 0, 1]); DN = unit([-1, 0, K]); YR = (0, -1, 0)
def DF(y, z, off=0): return Frame(vec(1.70+(z-.80)*K, y, z)+DN*off, YR, DV)      # flat dashboard face
SY = -.055; SO = .026                                                               # centre stack: middle and how far it stands out
def SF(u, z, off=0): return DF(SY-u, z, SO+off)
ZT = .962                                                                          # top of the dashboard
GB = (-.4625, .717, .470, .170)                                                    # glove box: middle y, z, width, height
W0, W1 = vec(2.045, 0, .955), vec(1.80, 0, 1.475); WV = unit(W1-W0); WN = unit(np.cross(YR, WV))   # flat windscreen, WN to the driver
def ws(y, t): return vec(*(W0+(W1-W0)*t))+vec(0, y, 0)
def IN(y): return Frame((0, y, 0), (1, 0, 0), (0, 0, 1))
gl = lambda a: [round(float(a[0]), 4), round(float(a[2]), 4), round(float(-a[1]), 4)]

# ---- small things ----------------------------------------------------------------
def bolt(F, r=.0055, dens=1.3):
    """Hexagon socket bolt."""
    return [stack(F, [(circ(r, 10), -.0005), (circ(r, 10), .0022), (circ(r*.84, 10), .0030), (circ(r*.52, 10), .0030)], 'bolt', cap=False, dens=dens), quad(F.at(0, 0, .0029), r*1.1, r*1.1, 'void', r*.5, 1)]
def line(F, pts, w, n=.0004, mat='light', closed=False, dens=2.6):
    """Flat stroke through pts (metres in the plane of F)."""
    p = np.array(pts, float); N = len(p); V = []
    for i in range(N):
        a = p[(i-1) % N] if closed or i else p[i]; b = p[(i+1) % N] if closed or i < N-1 else p[i]
        d0 = p[i]-a; d1 = b-p[i]; d0 = d0/(np.linalg.norm(d0) or 1); d1 = d1/(np.linalg.norm(d1) or 1); t = unit(d0+d1) if np.linalg.norm(d0+d1) > 1e-6 else d1; m = np.array([-t[1], t[0]]); k = 1/max(.5, abs(m @ np.array([-d1[1], d1[0]]))) if d1.any() else 1
        V += [np.append(p[i]+m*w/2*k, n), np.append(p[i]-m*w/2*k, n)]
    f = [(2*i+1, 2*((i+1) % N)+1, 2*((i+1) % N), 2*i) for i in range(N if closed else N-1)]
    return Piece(F(np.array(V)), f, mat, None, dens)
def arc(cx, cy, r, a0, a1, n): a = np.radians(np.linspace(a0, a1, n)); return np.stack([cx+r*np.cos(a), cy+r*np.sin(a)], 1)
def picto(F, kind, s, mat='light', n=.0004):
    """Plain pictograms, s = half height.  No letters."""
    P = []; A = lambda q: np.array(q, float)*s; w = s*.21
    ln = lambda q, closed=False, w=w: P.append(line(F, A(q), w, n, mat, closed))
    if kind in ('light', 'fog', 'side'):
        P.append(poly(F, A(np.vstack([[(-.05, .72)], arc(-.10, 0, .74, 90, 270, 11), [(-.05, -.72)]]) + (0 if kind == 'side' else [-.18, 0])), n, mat, 2.6)); x = .12
        for i in (-1, 0, 1): ln([(x, .46*i), (x+.85, .46*i-(.16 if kind != 'side' else 0))], w=s*.17)
        if kind == 'fog': ln([(.62+.10*math.sin(t*6.5), .85-1.7*t) for t in np.linspace(0, 1, 13)], w=s*.15)
    if kind == 'fan':
        for a in range(4): P.append(poly(F.at(rot=a*90), A([(.05, .12), (.42, .30), (.62, .72), (.38, .98), (.02, .90), (-.10, .45)]), n, mat, 2.6))
        P.append(poly(F, arc(0, 0, s*.16, 0, 330, 10), n+.0001, mat, 2.6))
    if kind == 'temp':
        P.append(poly(F, A(np.vstack([arc(-.15, -.62, .36, 115, 425, 14), arc(-.15, .72, .15, 0, 180, 7)])), n, mat, 2.6))
        for i in range(3): ln([(.22, .12+.32*i), (.60, .12+.32*i)], w=s*.14)
    if kind == 'snow':
        for a in (30, 90, 150):
            G = F.at(rot=a); P.append(line(G, A([(-1, 0), (1, 0)]), s*.15, n, mat))
            for k in (-1, 1): P.append(line(G, A([(k*.92, .26), (k*.62, 0), (k*.92, -.26)]), s*.13, n, mat))
    if kind == 'defrost':
        ln([(-1.05, -.30), (-.80, .80), (-.4, .92), (.4, .92), (.80, .80), (1.05, -.30)], w=s*.16); ln([(-1.05, -.30), (-.62, -.30)], w=s*.16); ln([(.62, -.30), (1.05, -.30)], w=s*.16)
        for x in (-.42, 0, .42): ln([(x+.09*math.sin(t*7), -.98+1.15*t) for t in np.linspace(0, 1, 9)], w=s*.13); P.append(poly(F, A([(x-.17, .16), (x+.17, .16), (x, .52)]), n, mat, 2.6))
    if kind in ('win_l', 'win_r'):
        k = 1 if kind == 'win_l' else -1; ln([(k*q[0], q[1]) for q in [(-.95, -.55), (-.25, .55), (.95, .55), (.95, -.55)]], True, s*.16); P.append(poly(F, A([(-.02, .28), (-.22, .02), (.18, .02)]), n, mat, 2.6)); P.append(poly(F, A([(-.02, -.36), (.18, -.10), (-.22, -.10)]), n, mat, 2.6)); ln([(k*-1.35, -.5), (k*-1.35, .5)], w=s*.2)
    if kind == 'lock':
        P.append(poly(F, A([(-.62, -.85), (.62, -.85), (.62, .12), (-.62, .12)]), n, mat, 2.6)); ln(np.vstack([[(-.38, .1)], arc(0, .42, .38, 180, 0, 9), [(.38, .1)]]), w=s*.18)
        P.append(poly(F, A(np.vstack([arc(0, -.28, .13, -50, 230, 9), [(-.09, -.6), (.09, -.6)]])), n+.0002, 'black', 2.6))
    if kind == 'start': ln(arc(0, -.05, .78, 125, 415, 20), w=s*.2); ln([(0, .10), (0, .98)], w=s*.2)
    if kind == 'horn':
        P.append(poly(F, A([(-.95, .20), (-.35, .20), (.45, .66), (.45, -.66), (-.35, -.20), (-.95, -.20)][::-1]), n, mat, 2.6)); ln([(.60, .78), (.60, -.78)], w=s*.14)
        ln(arc(.62, 0, .52, 42, -42, 7), w=s*.13)
    if kind == 'range':
        P.append(poly(F, A([(-1, -.6), (.25, -.6), (-.35, .55)]), n, mat, 2.6)); P.append(poly(F, A([(.0, -.0), (.45, -.6), (1, -.6), (.42, .25)]), n, mat, 2.6))
    if kind == 'O': ln(arc(0, 0, .6, 0, 324, 10), True, s*.24)
    return P
def stitches(pts, nrm, L_=.0045, gap=.0085, mat='stitchj'):
    p = np.asarray(pts, float); d = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(p, axis=0), axis=1))]); V = []; F = []
    for i in range(int(d[-1]/gap)):
        a, b = [np.array([np.interp(i*gap+e, d, p[:, k]) for k in range(3)]) for e in (0, L_)]; t = unit(b-a); s = unit(np.cross(nrm, t))*.0007; h = np.asarray(nrm)*.0008; k = len(V); V += [a, (a+b)/2-s+h, (a+b)/2+s+h, b]; F += [(k, k+1, k+2), (k+1, k+3, k+2)]
    return Piece(V, F, mat, None, 1.8, 80)
def tube(pts, r, mat, up=(0, 0, 1), n=12, k=None, dens=1.0, flat=1.0): p = bez(pts, k or len(pts)*3); return sweep(p, up, circ(1, n)*[r, r*flat], mat, dens=dens, angle=60)

# ---- dashboard ------------------------------------------------------------------------
def cut_boxes(u):
    """Openings in the flat face: y, z, width, height, depth, corner."""
    return [(.675, .900, .092, .084, .05, .010), (-.695, .900, .084, .084, .05, .010), (-.4375, .900, .400, .074, .050, .012)]
def dash_sdf(x, y, z):
    X = x-(z-.80)*K; low = sstep(.665, .585, z); knee = 1.70+.07*low
    a = knee-X; ay = np.abs(y)
    d = smax(a, z-ZT+.012*sstep(1.80, 1.98, x)-.0, .030); d = smax(d, .592-z, .02)
    # padded roll along the upper edge and a groove under it
    d = smin(d, np.sqrt((X-1.703)**2+(z-.945)**2)-.0165, .010)
    g = np.maximum(np.abs(z-.8425)-.0028, 1.7045-.012-X); d = smax(d, -np.maximum(g, X-1.712), .002)
    s = sbox((X, y, z), (1.80, SY, .760), (.10+SO, .158, .194), .014); d = smin(d, np.maximum(s, x-1.98), .006)
    # square hood round the instruments
    fr = 1.652+(.990-z)*.20-X; b = smax(np.maximum(sbox((x, y, z), (1.83, .36, .8725), (.30, .208, .1175), .020), x-1.99), fr, .012); d = smin(d, b, .010)
    u, v, n = CF.local(x, y, z); nn = np.maximum(n, 0); r = smax(np.abs(u)-.1735-.10*nn, v-.0675+.045*nn, .016); r = smax(r, -v-.068-.36*nn, .016)
    r = smax(r, sbox((x, y, z), (1.83, .36, .8725), (.30, .194, .1035), .014), .006); r = np.maximum(r, -n-.004); d = smax(d, -r, .004)
    for yy, zz, w, h, dp, rr_ in cut_boxes(0): d = smax(d, -sbox((X, y, z), (1.70, yy, zz), (dp, w/2, h/2), rr_), .004)
    for sg in (-1, 1): d = smax(d, -sbox((X, y, z), (1.70-SO, SY+sg*.0915, .9035), (.05, .042, .040), .008), .004)
    d = smax(d, -sbox((X, y, z), (1.70, GB[0], GB[1]), (.20, GB[2]/2-.008, GB[3]/2-.008), .012), .003)
    d = smax(d, -np.maximum(np.maximum(np.abs(x-1.965)-.012, ay-.60), .940-z), .004)
    return np.maximum(np.maximum(d, ay-.757), x-2.05)
def dash_mat(c, n):
    out = []; u, v, w = CF.local(*c.T)
    for i, (x, y, z) in enumerate(c):
        m = 'pad' if z > .925 or n[i][2] > .8 else 'plastic'
        if abs(u[i]) < .19 and -.10 < v[i] < .070 and -.01 < w[i] < .11 and z < .978: m = 'plasticd'
        if x-(z-.8)*K > 1.712 and abs(y-GB[0]) < GB[2]/2 and .64 < z < .80: m = 'canvas'
        if abs(x-1.965) < .0125 and abs(y) < .60 and z < .952: m = 'void'
        out.append(m)
    return out
def vent(F, w, h):
    """Square vent with a thick frame, four thick slats and a wheel."""
    P = [stack(F, [(rr(w+.010, h+.010, .012), -.003), (rr(w+.010, h+.010, .012), .0045), (rr(w+.007, h+.007, .011), .0065), (rr(w-.002, h-.002, .008), .0065), (rr(w-.005, h-.005, .007), .003), (rr(w-.006, h-.006, .007), -.040)], ['plasticd', 'paneld', 'paneld', 'plasticd', 'black'], capmat='void', dens=1.2)]
    iw, ih = w-.007, h-.007; n = 4
    for i in range(n):
        G = F.at(0, (i-(n-1)/2)*ih/n, -.006, tilt=-22); t, d = .0055, .020; sec = [(-d, -t*.35), (-.003, -t*.5), (0, -t*.2), (0, t*.2), (-.003, t*.5), (-d, t*.35)]
        k = len(sec); P.append(Piece(G(np.array([(x, b, a) for x in (-iw/2, iw/2) for a, b in sec])), [(j, k+j, k+j+1, j+1) for j in range(k-1)], 'plasticd', None, 1.4, 60))
    for i in range(5): P.append(box(F.at((i-2)*iw/5.2, 0, -.032), .002, ih, .012, 'black', .6))
    P.append(slab(F.at(0, ih/n*.5, -.0035), .016, .012, .008, .002, .001, 'panel', dens=1.5)); return P
def plate(F, w, h, t=.003, r=.010, mat='panel', bolts=True, br=.0052, inset=.012):
    P = [slab(F, w, h, t, r, .0012, mat, 4, 1.2)]
    if bolts:
        for sx in (-1, 1):
            for sy in (-1, 1): P += bolt(F.at(sx*(w/2-inset), sy*(h/2-inset), t), br)
    return P

# rotary knobs: a grip ring that turns round a still middle with the picture on it
KN = {'switch_light': (DF(.672, .7835, .0050), .0275, 60), 'switch_fan': (SF(-.092, .640, .0045), .0265, 120), 'switch_temp': (SF(.092, .640, .0045), .0265, 0)}
def rotary(name):
    F, r, a0 = KN[name]; n = 20; a = np.arange(n*2)*math.pi/n; G = F.at(rot=a0); g = r*(1-.055*(np.arange(n*2) % 2 == 0)); q = np.stack([g*np.cos(a), g*np.sin(a)], 1); c = lambda k: circ(r*k, n*2)
    P = [stack(F, [(c(1.10), .0005), (c(1.10), .0040), (c(1.04), .0052), (c(1.0), .0052)], 'plasticd', cap=False, dens=1.4), stack(F, [(q, .0050), (q*.985, .0165), (q*.95, .0190), (c(.80), .0190), (c(.68), .0175), (c(.665), .0050)], ['rubber', 'button', 'button', 'button', 'black'], cap=False, dens=1.5, angle=32)]
    P.append(slab(G.at(0, r*.84, .0180), .0036, r*.34, .0022, .0010, .0005, 'light', 2, 2.0)); return P, F
def rotary_still(name, kind, marks):
    F, r, a0 = KN[name]; c = lambda k: circ(r*k, 28)
    P = [stack(F, [(c(1.20), -.002), (c(1.20), .0012), (c(1.14), .0018)], 'black', dens=1.3), stack(F, [(c(.655), .0), (c(.655), .0130), (c(.60), .0148)], 'button', dens=1.6)]+picto(F.at(0, 0, .0148), kind, r*.36)
    for ang, col, big in marks: G = F.at(rot=ang); P.append(quad(G.at(0, r*1.33, .0005), .0022, .0050 if big else .0030, col))
    return P

RK = {'switch_ac': -.0855, 'switch_defrost': -.0285, 'switch_fog': .0285, 'switch_lock': .0855}
RP = {'switch_ac': 'snow', 'switch_defrost': 'defrost', 'switch_fog': 'fog', 'switch_lock': 'lock'}
def rocker_body(F, w, h, kind, s, lamp=True):
    """Rocker with a kink in the middle; F is its pivot, the face stands 9 mm in front of it."""
    H = np.linspace(-h/2, h/2, 9); pr = [(.0105 if abs(v) > h*.40 else .0090+.0032*(abs(v)/(h/2))**1.2) for v in H]; V = []; f = []; m = len(H); xs = [-w/2, -w/2+.0012, w/2-.0012, w/2]
    for x, dz in zip(xs, (-.0014, 0, 0, -.0014)): V += [(x, v, p+dz-(.0012 if i in (0, m-1) else 0)) for i, (v, p) in enumerate(zip(H, pr))]
    for i in range(3): f += [(i*m+j, (i+1)*m+j, (i+1)*m+j+1, i*m+j+1) for j in range(m-1)]
    b = len(V); O = [i*m for i in range(4)]+[3*m+j for j in range(1, m)]+[i*m+m-1 for i in (2, 1, 0)]+[j for j in range(m-2, 0, -1)]; V += [(V[i][0], V[i][1], -.004) for i in O]
    f += [(O[(i+1) % len(O)], O[i], b+i, b+(i+1) % len(O)) for i in range(len(O))]
    P = [Piece(F(np.array(V)), f, 'button', None, 1.8, 28)]; T = F.at(0, h*.20, .0105, tilt=-6); T = T.at(0, -h*.045); P += picto(T.at(0, 0, .0004), kind, s)
    if lamp: P.append(quad(F.at(0, -h*.27, .0111, tilt=6), w*.34, .0024, 'panel'))
    return P
def rocker_socket(F, w, h): return [stack(F, [(rr(w+.007, h+.007, .005), -.002), (rr(w+.007, h+.007, .005), .0034), (rr(w+.005, h+.005, .0045), .0046), (rr(w+.0012, h+.0012, .003), .0046), (rr(w+.0012, h+.0012, .003), -.004)], ['paneld', 'paneld', 'paneld', 'black'], capmat='void', dens=1.3)]
ST = SF(.122, .826, .0045)                                                         # start button
SCR = SF(-.022, .794, .0045)                                                       # screen
HZ = SF(0, .9035, .0045)

def dash():
    P = [sdf_piece(dash_sdf, (1.60, -.77, .55), (2.07, .77, 1.0), .0042, 5600, 'pad', matfn=dash_mat)]
    y = np.linspace(.13, -.745, 60); P.append(stitches([(1.7005+.0, q, .9625) for q in y], (-.45, 0, .9)))
    P += vent(DF(.675, .900), .092, .084)+vent(DF(-.695, .900), .084, .084)
    # ---- centre stack: one bolted plate
    F = SF(0, .760); w, h, t = .300, .372, .0045; P.append(stack(F, [(rr(w, h, .012, 4), -.002), (rr(w, h, .012, 4), t-.0012), (rr(w-.0008, h-.0008, .012, 4), t-.0004), (rr(w-.0024, h-.0024, .011, 4), t)], 'panel', cap=False, dens=1.2))
    v0, v1 = .1435-.0395, .1435+.0395; hw, hh = w/2-.0012, h/2-.0012; c = lambda q: P.append(poly(F, q, t, 'panel', 1.2)); q = rr(w-.0024, h-.0024, .011, 4)
    top = [p for p in q if p[1] > v1]; bot = [p for p in q if p[1] < v0]; right = [p for p in top if p[0] > 0]; left = [p for p in top if p[0] < 0]
    c([(-hw, v1), (hw, v1)]+right+left); c([(hw, v0), (-hw, v0)]+bot)
    for a, b in ((-hw, -.0915-.0415), (-.0915+.0415, .0915-.0415), (.0915+.0415, hw)): c([(a, v0), (b, v0), (b, v1), (a, v1)])
    for sx in (-1, 1):
        for sy in (-1, 1): P += bolt(F.at(sx*(w/2-.0085), sy*(h/2-.0095), t), .0050)
    for sg in (-1, 1): P += vent(SF(sg*.0915, .9035, .0040), .082, .078)
    P.append(stack(HZ, [(rr(.044, .058, .007), -.002), (rr(.044, .058, .007), .0016), (rr(.041, .055, .006), .0028)], 'black', dens=1.3))
    w, h = .165, .0955; M = SCR
    P.append(stack(M, [(rr(w+.030, h+.026, .010, 4), -.002), (rr(w+.030, h+.026, .010, 4), .0065), (rr(w+.026, h+.022, .009, 4), .0085), (rr(w+.004, h+.004, .003, 4), .0085), (rr(w+.0005, h+.0005, .001, 4), .0060)], ['black', 'plasticd', 'plasticd', 'black'], capmat='gloss', dens=1.3))
    G = ST.at(0, 0, 0); P.append(stack(G, [(rr(.052, .060, .008), -.002), (rr(.052, .060, .008), .0012), (rr(.049, .057, .007), .0022)], 'black', dens=1.4)); P.append(stack(G, [(circ(.0220, 32), .0015), (circ(.0220, 32), .0052), (circ(.0205, 32), .0066), (circ(.0190, 32), .0060), (circ(.0188, 32), -.002)], ['satin', 'satin', 'satin', 'black'], capmat='void', dens=1.6))
    # socket with a lid under the start button
    G = SF(.122, .768, .0045); P += [slab(G, .050, .038, .0050, .006, .0014, 'rubber', 3, 1.3), slab(G.at(0, -.015, .005), .020, .004, .0014, .0015, .0006, 'rubber', 2, 1.3)]+[line(G, [(-.004, .010), (.0035, .003), (-.0025, .001), (.004, -.007)], .0014, .0054)]
    for n, u in RK.items(): P += rocker_socket(SF(u, .7025, .0040), .050, .034)
    P += rotary_still('switch_fan', 'fan', [(120-60*i, 'mark', 1) for i in range(5)]); P += rotary_still('switch_temp', 'temp', [(120-30*i, 'cold' if i < 4 else 'warm' if i > 4 else 'mark', i % 2 == 0) for i in range(9)])
    # fan strength: a wedge that grows round the knob; two small covers between the knobs
    for u in (-.021, .021):
        G = SF(u, .640, .0045); P.append(slab(G, .034, .036, .0040, .005, .0012, 'rubber', 3, 1.3)); P.append(quad(G.at(0, 0, .0043), .014, .0055, 'mark', .0015, 2)); P.append(quad(G.at(0, 0, .0045), .011, .0028, 'black'))
    # ---- light knob on its plate, small shelf under it
    P += plate(DF(.672, .7835, .001), .118, .092, .0035, .010, 'panel', br=.0044, inset=.010); P += rotary_still('switch_light', 'light', [])
    for ang, k in ((60, 'O'), (0, 'side'), (-60, 'light')): a = math.radians(ang); G = KN['switch_light'][0].at(-math.sin(a)*.0405, math.cos(a)*.0385, .0); P += picto(G, k, .0046)
    # ---- passenger side: recess with a bolted plate and the grab handle in front of it
    G = DF(-.4375, .900, -.046); P += plate(G, .384, .060, .003, .008, 'paneld', False)
    for s in (-1, 1):
        a = DF(-.4375-s*.168, .900, -.043); P.append(stack(a, [(rr(.038, .050, .008), 0), (rr(.038, .050, .008), .006), (rr(.030, .038, .010), .012), (rr(.026, .030, .012), .050), (rr(.024, .028, .012), .064)], 'plasticd', dens=1.2, angle=50))
        P += bolt(DF(-.4375-s*.168, .900, .0205), .0062)
    b0 = DF(-.4375, .900, .017); q = circ(1, 12)*[.0165, .0145]; xs = [-.150, -.147, -.10, -.05, 0, .05, .10, .147, .150]; T = Frame(b0.o, b0.v, b0.n, YR)
    P.append(stack(Frame(b0.o, b0.v, b0.n, YR), [(q*(.86 if i in (0, 8) else 1), x) for i, x in enumerate(xs)], 'rubber', base=True, dens=1.4, angle=50))
    for x in np.linspace(-.12, .12, 9): P.append(stack(Frame(b0.o, b0.v, b0.n, YR), [(q*1.0, x-.0030), (q*1.05, x-.0022), (q*1.05, x+.0022), (q*1.0, x+.0030)], 'rubber', cap=False, dens=1.2, angle=30))
    for s in (-1, 1): P.append(stack(Frame(b0.o, b0.v, b0.n, YR), [(q*.80, s*.150), (q*.80, s*.176)][::s], 'plasticd', base=True, dens=1))
    # frame round the glove box opening and things lying in it
    F = DF(GB[0], GB[1]); P.append(stack(F, [(rr(GB[2]+.012, GB[3]+.012, .014), -.002), (rr(GB[2]+.012, GB[3]+.012, .014), .0022), (rr(GB[2]+.009, GB[3]+.009, .013), .0034), (rr(GB[2]-.012, GB[3]-.012, .010), .0034), (rr(GB[2]-.014, GB[3]-.014, .010), -.010)], 'plasticd', cap=False))
    zf = GB[1]-GB[3]/2+.009; P += [box(Frame((1.79, -.40, zf+.010), YR, (1, 0, 0)).at(rot=7), .150, .105, .018, 'khaki'), box(Frame((1.79, -.40, zf+.0215), YR, (1, 0, 0)).at(rot=4), .140, .100, .004, 'white'), box(Frame((1.79, -.57, zf+.013), YR, (1, 0, 0)).at(rot=-12), .060, .110, .026, 'red_')]
    # instruments: thick rims, screws in the corners of the hood
    for sg in (-1, 1): G = CF.at(sg*DU, 0); P.append(stack(G, [(circ(DR+.0050, 40), -.001), (circ(DR+.0048, 40), .0060), (circ(DR+.0025, 40), .0080), (circ(DR, 40), .0060), (circ(DR-.0008, 40), .001)], ['plasticd', 'panel', 'panel', 'black'], cap=False, dens=1.2))
    for sg in (-1, 1): z = .792; P += bolt(Frame((1.6535+(.990-z)*.20+(z-.8)*K, .36+sg*.2005, z), YR, unit([K-.20, 0, 1])), .0045)
    # louvres of the defroster
    for i in range(41): P.append(box(Frame((1.965, -.59+1.18*i/40, .946), YR, (1, 0, 0)), .003, .024, .006, 'plasticd', .5))
    # knee panel under the wheel, fuse cover, column cover
    F = DF(.40, .705); P += plate(Frame(DF(.415, .690, .001).o, YR, DV), .330, .074, .003, .010, 'plasticd', br=.0045)
    def rs(w, h, r, dv): q = rr(w, h, r, 5); q[:, 1] += dv; return q
    P.append(stack(WF, [(rs(.125, .115, .028, -.02), -.30), (rs(.118, .108, .028, -.012), -.16), (rs(.108, .098, .026, -.006), -.075), (rs(.102, .092, .024, -.004), -.062), (rs(.092, .082, .02, -.004), -.058)], 'plasticd', angle=50))
    return P

def glovebox():
    y, z, w, h = GB; F = DF(y, z, .0035); piv = DF(y, z-h/2+.004, -.004).o
    def pull(): G = F.at(0, .052, .0105); return [stack(G, [(rr(.110, .034, .008), -.004), (rr(.110, .034, .008), .0042), (rr(.106, .030, .007), .0056), (rr(.098, .022, .005), .0050), (rr(.094, .018, .004), -.004)], 'panel', capmat='void', dens=1.3), slab(G.at(0, .004, -.002), .092, .010, .006, .003, .001, 'button', 2, 1.4)]
    P = [stack(F, [(rr(w-.003, h-.003, .012), -.010), (rr(w-.003, h-.003, .012), .0085), (rr(w-.007, h-.007, .011), .0105), (rr(w-.048, h-.040, .008), .0105), (rr(w-.054, h-.046, .007), .0082)], 'plastic', dens=1.1)]+pull()
    for sx in (-1, 1): P += bolt(F.at(sx*(w/2-.0135), -h/2+.0125, .0105), .0045)
    B = [Piece(p.v, [q[::-1] for q in p.f], p.mat, None, .8, 40) for p in [stack(F, [(rr(w-.003, h-.003, .012), -.010), (rr(w-.040, h-.036, .012), -.010), (rr(w-.050, h-.046, .010), -.004)], 'plasticd', dens=.8)]]
    return P, B, piv

# ---- steering wheel ----------------------------------------------------------------------
def steering():
    P = C.steering()[:151]                                      # rim and seams: the hands are made for this rim
    def f(u, v, n):
        a = np.abs(u); s = smax(smax(np.abs(v-.002+.10*a)-.0215+.006*sstep(.05, .15, a), np.abs(n+.004+.012*sstep(.06, .165, a))-.0075, .006), a-.166, .004)
        s = np.maximum(s, -smax(np.abs(v-.002+.10*a)-.0065, np.abs(a-.1135)-.021, .006))                              # slot in the spoke
        k = np.clip((-v-.05)/.12, 0, 1); l = smax(smax(a-.030+.006*k, np.abs(n+.003+.012*k)-.0075, .006), np.maximum(-v-.165, v+.03), .004); l = np.maximum(l, -smax(a-.0125, np.abs(v+.112)-.030, .006))
        h = smax(sbox((u, v, n*0), (0, -.004, 0), (.070, .062, .1), .022), np.abs(n+.008)-.014, .006); return smin(smin(s, l, .012), h, .010)
    P.append(sdf_piece(lambda x, y, z: f(*WF.local(x, y, z)), WC-.19, WC+.19, .0024, 2000, 'plasticd', 1.3))
    for u, v in ((-.0905, .0), (.0905, .0), (0, -.0715)): P += bolt(WF.at(u, v, .0036 if v == 0 else .0052, yaw=0), .0046, 1.6)
    return P
def horn_pad():
    def pad(u, v, n):
        o = sbox((u, v, n*0), (0, -.002, 0), (.0665, .0555, .1), .020); dome = .0225-.0055*((u/.0665)**2+((v+.002)/.0555)**2); o = smax(o, np.maximum(n-dome, -n-.002), .007)
        g = np.maximum(np.abs(sbox((u, v, n*0), (0, -.002, 0), (.050, .039, .1), .012))-.0013, dome-.0016-n); return smax(o, -g, .001)
    P = [sdf_piece(lambda x, y, z: pad(*WF.local(x, y, z)), WC-.09, WC+.09, .0019, 1500, 'horn', 1.4)]; P += picto(WF.at(0, -.002, .02265), 'horn', .0100, 'mark'); return P

# ---- levers --------------------------------------------------------------------------------
LP = vec(1.500, -.035, .440); RP_ = vec(1.405, .062, .440); GP = vec(1.500, -.035, .4635); HB = vec(1.005, .0, .462)
def bellows(F, w, h, z0, z1, n=4, r1=.011):
    R = []; m = n*2+1
    for i in range(m): t = i/(m-1); k = 1.0 if i % 2 == 0 else .84; s = (1-t)**.9; R.append((rr((w*s+2*r1*1.25*(1-s))*k+(1-k)*.012, (h*s+2*r1*1.25*(1-s))*k+(1-k)*.012, max(.004, (.016*s+r1*(1-s))*k), 5), z0+(z1-z0)*t))
    return stack(F, R, 'rubber', cap=True, dens=1.2, angle=35)
def lever_manual():
    F = C.tilted(LP, 11); c = lambda r, k=1: circ(r, 26); P = [bellows(F, .098, .112, .030, .108)]
    P.append(stack(F, [(c(.0068), .09), (c(.0068), .262)], 'chrome', cap=False, dens=1.2))
    P.append(stack(F, [(c(.0068), .250), (c(.0118), .252), (c(.0122), .262), (c(.0150), .272), (c(.0222), .286), (c(.0262), .300), (c(.0268), .311), (c(.0250), .321), (c(.0214), .3275), (c(.0205), .3285)], 'leather', cap=False, dens=1.5, angle=60))
    P.append(stack(F, [(c(.0208), .3280), (c(.0204), .3294), (c(.0194), .3298), (c(.0187), .3290)], 'satin', capmat='gloss', dens=1.4)); return P, [quad(F.at(0, 0, .3296), .0364, .0364, 'face', .0181, 6)]
def gate(F, w, h): return plate(F.at(0, 0, -.003), w, h, .0045, .010, 'panel', br=.0050, inset=.0085)
GF = Frame(GP, YR, (1, 0, 0)); RF = Frame(vec(RP_[0], RP_[1], .4635), YR, (1, 0, 0))
def lever_range():
    F = C.tilted(RP_, -6); c = lambda r: circ(r, 22); P = [bellows(F, .054, .070, .028, .072, 3, .009), stack(F, [(c(.0062), .06), (c(.0062), .150)], 'chrome', cap=False)]
    q = lambda k, r=.009: rr(.036*k, .030*k, r*k, 5); P.append(stack(F, [(q(.40), .138), (q(.72), .142), (q(.98), .154), (q(1.0), .168), (q(.95), .176), (q(.80), .180)], 'leather', dens=1.5, angle=50)); P += picto(F.at(0, 0, .1802), 'range', .0095); return P

# ---- wipers, visors, belt --------------------------------------------------------------------
WP = {'wiper_l': vec(*ws(.500, .015))-WN*.030, 'wiper_r': vec(*ws(-.065, .015))-WN*.030}
def wiper(n):
    F = Frame(WP[n], YR, WV, WN); c = lambda r: circ(r, 16); P = [stack(F, [(c(.013), -.012), (c(.013), .004), (c(.010), .008)], 'black', base=True)]
    a = [(.0, 0, .0), (.06, .010, .004), (.24, .022, .010), (.262, .024, .014)]; P.append(sweep(F(bez(a, 9)), WN, rr(.013, .006, .002, 1), 'black', scale=[(1.2-.6*i/8, 1) for i in range(9)]))
    b = [(.045, .024), (.17, .0245), (.30, .024), (.43, .022)]; P.append(sweep(F(bez([(u, v, .016) for u, v in b], 9)), WN, rr(.009, .007, .002, 1), 'plasticd')); P.append(sweep(F(bez([(u, v, .0235) for u, v in b], 9)), WN, np.array([(-.0013, -.005), (.0013, -.005), (.0013, .005), (-.0013, .005)]), 'rubber')); return P, F.o
VS = {'visor_l': (vec(1.742, .385, 1.440), .40), 'visor_r': (vec(1.742, -.395, 1.440), .42)}
def visor(n):
    o, w = VS[n]; F = Frame(o, YR, unit([-1, 0, -.04])); h = .172; t = .008; G = F.at(0, h/2+.004)              # n of this frame looks up at the roof
    A = stack(Frame(G.o, -G.u, G.v, -G.n), [(rr(w, h, .022, 5), 0), (rr(w, h, .022, 5), t-.004), (rr(w-.008, h-.008, .020, 5), t)], 'liner', angle=60); a2 = slab(Frame(G.o, -G.u, G.v, -G.n).at(0, .055, t), .05, .010, .001, .003, .0005, 'trim')
    B = [stack(G, [(rr(w, h, .022, 5), 0), (rr(w, h, .022, 5), t-.004), (rr(w-.008, h-.008, .020, 5), t)], 'liner', angle=60), slab(G.at(0, -.004, t), .17, .088, .0022, .010, .001, 'trim'), quad(G.at(0, -.004, t+.0026), .135, .058, 'steel', .004, 3)]
    A2 = [sweep([o+vec(0, s*(w/2-.01), 0) for s in (-1, 1)], (0, 0, 1), circ(1, 8)*.0055, 'black')]; return [A, a2]+A2, B, o
def belt():
    P = []; pts = [(.800, .640, 1.120), (.905, .545, 1.045), (1.000, .455, .940), (1.045, .365, .820), (1.050, .270, .700), (1.020, .175, .585), (.990, .128, .515)]; inw = [(.3, -.2, .9), (.6, -.1, .8), (.85, 0, .5), (.95, 0, .3), (.95, 0, .3), (.8, 0, .5), (.7, 0, .7)]
    def strap(p, q, n): I = bez(q, n); return sweep(bez(p, n), I, rr(.046, .0022, .0009, 1), 'web', dens=1.0, angle=60)
    P.append(strap(pts, inw, 25)); P.append(strap([(.86, .610, .50), (1.02, .560, .585), (1.105, .440, .625), (1.105, .300, .620), (1.040, .185, .565), (.990, .130, .512)], [(.6, .3, .7), (.8, .3, .7), (.9, 0, .6), (.9, 0, .6), (.8, -.1, .7), (.7, 0, .7)], 17))
    F = Frame((.985, .122, .508), (.55, -.1, -.6), (0, -1, .5)); F = Frame((.987, .125, .510), unit([.2, -.75, -.65]), unit([-.75, -.3, .2])); P.append(slab(F, .040, .052, .003, .006, .001, 'steel', dens=1.2)); return P, vec(.80, .64, 1.12)
def belt_off():
    P = [sweep([(.772, .708, 1.165), (.776, .712, .95), (.780, .716, .70), (.780, .716, .40)], (0, -1, 0), rr(.046, .0022, .0009, 1), 'web', dens=.8)]; F = Frame((.774, .706, .93), (1, 0, 0), (0, 0, 1)); P += [slab(F, .056, .030, .007, .005, .002, 'black'), slab(F.at(0, -.034), .022, .040, .002, .003, .0005, 'steel')]; return P, vec(.776, .712, 1.165)

# ---- doors, pillars, roof ------------------------------------------------------------------------
YD = .748
def door_sdf(x, y, z):
    d = smax(YD-y, z-.947, .016); d = np.maximum(np.maximum(d, y-.83), .27-z); d = smax(d, -np.maximum(np.maximum(np.abs(y-.792)-.007, .80-z), np.maximum(.79-x, x-1.99)), .002)
    d = smin(d, sbox((x, y, z), (1.40, YD, .878), (.56, .016, .050), .012), .006)                                      # padded upper strip
    arm = sbox((x, y, z), (1.33, .715, .668), (.31, .048, .030), .014); d = smin(d, arm, .012)
    pod = sbox((x-(z-.70)*.0, y, z-.10*(x-1.55)), (1.545, .708, .694), (.085, .040, .028), .010); d = smin(d, pod, .008)
    pk = sbox((x, y, z), (1.24, .735, .385), (.42, .040, .085), .016); d = smin(d, pk, .010); d = smax(d, -sbox((x, y, z), (1.24, .728, .455), (.40, .020, .075), .008), .004)
    d = smin(d, sbox((x, y, z), (.18, .735, .62), (.50, .045, .04), .016), .012)
    return smax(d, -np.maximum(np.abs(x-.782)-.004, YD+.012-y), .003)
def door_mat(c, n): return ['pad' if z > .825 and y < .775 else 'plastic' if y < .755 or z > .8 else 'plasticd' for x, y, z in c]
PANE = [(1.985, .905), (1.965, .965), (1.765, 1.412), (.805, 1.412), (.805, .905)]
WFR = Frame((1.545+.0, .7075, .7255), (0, -1, 0), unit([1, 0, .10]))               # top of the pod on the driver's door
def win_switch(k): F = WFR.at((-.0 if 0 else (.0185 if k else -.0185)), .008, -.0045); return rocker_body(F, .032, .044, 'win_r' if k else 'win_l', .0074, False), F
def sides():
    """Left side; the right one is its mirror image."""
    P = []; a = np.arange(12)*2*math.pi/12; sec = np.stack([np.sign(np.cos(a))*np.abs(np.cos(a))**.55, np.sign(np.sin(a))*np.abs(np.sin(a))**.55], 1); D = IN(YD)
    # thick windscreen pillar with a bolted grab handle
    A0, A1 = vec(2.050, .772, .900), vec(1.782, .735, 1.480); ax = unit(A1-A0); pth = [A0+(A1-A0)*t for t in (0, .25, .5, .75, 1)]; inw = unit(vec(1.02, 0, 1.17)-(A0+A1)/2); inw = unit(vec(-.60, -.80, 0)); P.append(sweep(pth, inw, sec*[.050, .026], 'plastic', dens=1.1, angle=30))
    for p in (vec(-.030, .032, -.010),): P.append(sweep([q+p for q in pth], (-.2, -1, 0), sec*[.034, .012], 'black', dens=.8, angle=30))
    h = [A0+(A1-A0)*t for t in (.30, .33, .40, .55, .70, .77, .80)]; off = [.018, .046, .062, .064, .062, .046, .018]; hp = bez([q+inw*o for q, o in zip(h, off)], 16); P.append(sweep(hp, inw, circ(1, 10)*[.0125, .0115], 'rubber', dens=1.1, angle=60))
    for t in (.275, .825): F = Frame(A0+(A1-A0)*t+inw*.0245, unit(np.cross(ax, inw)), ax); P.append(slab(F, .038, .052, .010, .008, .002, 'plasticd')); P += bolt(F.at(0, -.012 if t < .5 else .012, .010), .0055)
    # rubber round the pane, frame bar over the window
    pc = [(x, .776, z) for x, z in PANE]; pc = [vec(1.99, .776, .950), vec(1.975, .776, .975), vec(1.775, .776, 1.400), vec(1.745, .776, 1.418), vec(.83, .776, 1.418), vec(.806, .776, 1.400), vec(.806, .776, .960), vec(.83, .776, .950)]; P.append(sweep(pc, (0, -1, 0), sec*[.012, .010], 'rubber', closed=True, dens=.9, angle=30))
    P.append(sweep([(1.785, .762, 1.452), (1.2, .762, 1.455), (.2, .762, 1.455), (-.50, .762, 1.45)], (0, -1, 0), sec*[.040, .022], 'plasticd', dens=.9, angle=30))
    # roll bar with foam padding: along the roof, hoop behind the front seats, seams with laces
    P.append(tube([(1.76, .690, 1.380), (1.70, .690, 1.420), (1.40, .690, 1.428), (1.0, .690, 1.428), (.70, .690, 1.428)], .026, 'foam', k=11, n=10)); P.append(tube([(.70, .690, 1.428), (.2, .690, 1.424), (-.30, .690, 1.36), (-.46, .690, 1.15), (-.48, .690, .9)], .026, 'foam', (0, 1, 0), k=11, n=10, dens=.7))
    P.append(tube([(.715, 0, 1.440), (.715, .52, 1.440), (.715, .640, 1.425), (.715, .686, 1.36), (.715, .690, 1.15), (.715, .690, .60), (.715, .690, .28)], .028, 'foam', (1, 0, 0), k=17, n=10))
    for x in (1.62, 1.30, .98): P.append(stack(Frame((x, .690, 1.4275), (0, 1, 0), (0, 0, 1)), [(circ(.0262, 14), -.012), (circ(.0276, 14), -.011), (circ(.0276, 14), .011), (circ(.0262, 14), .012)], 'web', cap=False, angle=30, dens=.8))
    P.append(tube([(1.17, .690, 1.404), (1.165, .672, 1.372), (1.10, .664, 1.352), (1.02, .664, 1.352), (.955, .672, 1.372), (.95, .690, 1.404)], .0095, 'web', (0, 0, 1), 8, 14, .8))
    # B post panel, rear post, sills
    P.append(sweep([(.755, .768, 1.45), (.755, .768, .93)], (0, -1, 0), sec*[.052, .018], 'plasticd', angle=30)); P.append(sweep([(.755, .760, .95), (.755, .755, .28)], (0, -1, 0), sec*[.060, .018], 'plastic', angle=30, dens=.6))
    P.append(sweep([(-.47, .768, 1.45), (-.52, .768, .93)], (.4, -1, 0), sec*[.070, .020], 'plasticd', angle=30, dens=.6)); P.append(sweep([(.72, .775, .948), (-.5, .775, .948)], (0, 0, 1), rr(.05, .012, .004, 2), 'rubber', dens=.6))
    # corner piece that carries the mirror
    # ---- door card
    P.append(stitches([(x, YD-.0165, .838) for x in np.linspace(.86, 1.94, 30)], (0, -1, 0), .007, .014))
    P += [slab(D.at(1.130, .758, 0), .50, .092, .006, .014, .003, 'khaki', 4, 1.1)]; P += plate(D.at(1.525, .7625, 0), .250, .098, .004, .012, 'panel', br=.0052)
    F = D.at(1.525, .7625, .004); P.append(stack(F.at(0, .018), [(rr(.150, .040, .010, 4), -.001), (rr(.150, .040, .010, 4), .004), (rr(.146, .036, .009, 4), .005), (rr(.138, .028, .007, 4), .001)], 'plasticd', capmat='void', dens=1.2)); P.append(slab(F.at(.012, .018, .001), .108, .016, .016, .006, .003, 'satin', 3, 1.3)); P.append(stack(F.at(-.085, -.028), [(circ(.009, 18), 0), (circ(.009, 18), .008), (circ(.007, 18), .010)], 'button'))
    # pull handle standing off the card
    P.append(tube([(1.095, .742, .905), (1.10, .700, .900), (1.16, .690, .896), (1.32, .690, .892), (1.38, .700, .890), (1.385, .742, .888)], .0125, 'rubber', (0, 0, 1), 10, 16, 1.1))
    for x, z in ((1.095, .905), (1.385, .888)): P.append(slab(Frame((x, YD-.016, z), (1, 0, 0), (0, 0, 1)), .048, .042, .007, .010, .002, 'plasticd'))
    F = Frame((1.78, YD-.0005, .505), (1, 0, 0), (0, 0, 1)); P.append(stack(F, [(rr(.170, .170, .03, 5), -.004), (rr(.170, .170, .03, 5), .008), (rr(.164, .164, .028, 5), .011), (circ(.069, 24), .011), (circ(.066, 24), .004), (circ(.03, 24), .010)], ['plasticd']*3+['black', 'carpet'], capmat='carpet', dens=.8)) if False else None
    P.append(stack(F, [(circ(.084, 32), -.004), (circ(.084, 32), .008), (circ(.080, 32), .011), (circ(.070, 32), .011), (circ(.067, 32), .004), (circ(.028, 32), .009)], ['plasticd']*3+['black', 'paneld'], capmat='paneld', dens=.8))
    for k in range(4): b = math.radians(45+90*k); P += bolt(F.at(.0755*math.cos(b), .0755*math.sin(b), .0105), .0035)
    return [p for p in P if p is not None]
MC = {1: vec(1.930, .985, 1.035), -1: vec(1.900, -.985, 1.035)}
def mirror_side(s):
    n = unit([-1, -s*.36, .04]); u = unit(np.cross((0, 0, 1), n)); F = Frame(MC[s], u, np.cross(n, u), n); q = lambda e: rr(.206+e, .131+e, .020+e/3, 5)
    rim = [stack(F, [(q(.032), -.030), (q(.034), -.004), (q(.030), .008), (q(.022), .011), (q(.010), .010), (q(-.002), .002)], 'plasticd', cap=False, angle=50, dens=1.2)]
    a, b = F(vec(s*.105, -.045, -.030)), vec(1.995, s*.79, .985); rim += [sweep([a, (a+b)/2+vec(.0, 0, -.004), b], (0, 0, 1), rr(.055, .034, .010, 3), 'plasticd', dens=.8, angle=40), sweep([F(vec(s*.105, .030, -.030)), vec(1.985, s*.79, 1.045)], (0, 0, 1), rr(.030, .022, .007, 3), 'plasticd', dens=.8, angle=40)]
    G = Frame((1.955, s*.788, 1.01), (1, 0, 0), (0, 0, 1)); rim.append(box(G, .11, .12, .020, 'black'))
    back = stack(Frame(F.o, -F.u, F.v, -F.n), [(q(.032), .030), (q(.026), .060), (q(.0), .078), (q(-.05), .086)], 'plastic', angle=50); return F, rim, [back], quad(F, .206, .131, 'mirror', .020, 5)
def roof():
    P = []; f = lambda p: C.face_to(p, (1.0, 0, 1.0)); z = lambda x, y: 1.482-.014*(y/.7)**4
    P.append(f(surf(lambda a, b: vec(1.80-2.32*b, -.745+1.49*a, z(0, -.745+1.49*a)), 10, 8, 'liner')))
    P.append(sweep([(1.790, y, 1.466) for y in np.linspace(-.74, .74, 7)], (-1, 0, -.3), np.array(rr(.050, .040, .012, 3)), 'plastic', dens=1, angle=40))               # header over the windscreen
    P.append(f(surf(lambda a, b: ws(-.735+1.47*a, -.045+.06*b)-WN*.004, 10, 1, 'black'))); P.append(f(surf(lambda a, b: ws(-.735+1.47*a, .93+.09*b)-WN*.004, 10, 1, 'black')))
    P.append(slab(Frame((1.35, 0, 1.480), YR, (-1, 0, 0)), .15, .085, .016, .012, .004, 'trim', 4)); P.append(slab(Frame((1.35, 0, 1.464), YR, (-1, 0, 0)), .115, .050, .003, .008, .001, 'white', 3))
    # floor with ribbed rubber mats
    P.append(f(surf(lambda a, b: vec(.45+1.52*b, -.80+1.6*a, .255), 10, 6, 'carpet'))); P.append(f(surf(lambda a, b: vec(1.97+.20*b, -.80+1.6*a, .255+.42*b**1.3), 10, 5, 'carpet'))); P.append(f(surf(lambda a, b: vec(2.17-.03*b, -.80+1.6*a, .675+.25*b), 6, 2, 'black'))); P.append(f(surf(lambda a, b: vec(-.55+1.0*b, -.8+1.6*a, .30-.045*b), 6, 3, 'carpet')))
    for y in (.42, -.44):
        P.append(slab(Frame((1.62, y, .257), YR, (1, 0, 0)), .44, .62, .008, .03, .003, 'mat', 4))
        for i in range(9): P.append(stack(Frame((1.62+(i-4)*.058, y, .265), YR, (1, 0, 0)), [(rr(.38, .022, .004, 1), -.001), (rr(.372, .012, .003, 1), .004)], 'mat', dens=1.1, angle=80))
    # tailgate with a square window
    B = lambda s, t: vec(-.525+.05*t, .75*(1-2*s), .30+1.17*t)
    for a0, a1, b0, b1, m in ((0, 1, 0, .60, 'plastic'), (0, 1, .92, 1.02, 'plasticd'), (0, .14, .58, .94, 'plasticd'), (.86, 1, .58, .94, 'plasticd')): P.append(f(surf(lambda a, b: B(a0+(a1-a0)*a, b0+(b1-b0)*b), 6, 3, m)))
    return P
def tunnel_sdf(x, y, z):
    ay = np.abs(y); d = smax(smax(z-.460, ay-.128, .018), np.maximum(.35-x, x-1.90), .01)
    d = smin(d, smax(smax((z-.460)-.42*(x-1.60), ay-.128, .018), np.maximum(z-.60, x-1.90), .012), .02)                                   # rises to the stack
    d = smin(d, sbox((x, y, z), (.74, 0, .50), (.165, .098, .105), .014), .008); d = smax(d, -np.maximum(np.abs(z-.585)-.002, sbox((x, y, z*0), (.74, 0, 0), (.30, .2, 1))+.003 if False else -sbox((x, y, z*0), (.74, 0, 0), (.162, .095, 1), .012)), .001)
    d = smax(d, -sbox((x, y, z), (1.235, -.062, .455), (.070, .038, .045), .012), .004)
    return smax(d, -np.maximum(np.maximum(np.abs(y)-.012, np.abs(x-1.09)-.095), .44-z), .004)
def bonnet():
    """Flat bonnet between flat wings; one skin, bevelled steps."""
    pr = [(0, .932), (.10, .932), (.104, .930), (.110, .923), (.116, .922), (.40, .921), (.406, .922), (.412, .929), (.416, .931), (.545, .929), (.556, .926), (.562, .918), (.563, .872), (.566, .862), (.574, .857), (.60, .856), (.775, .852), (.790, .848), (.800, .838), (.804, .80), (.804, .62)]
    X = [(2.205, 0, -.012), (2.208, 0, -.003), (2.216, 0, 0), (2.5, 0, -.004), (2.9, 0, -.012), (3.20, 0, -.021), (3.245, 0, -.024), (3.27, 0, -.032), (3.285, 0, -.050), (3.29, 0, -.09), (3.29, 0, -.30)]; q = [(-y, z) for y, z in pr[:0:-1]]+pr; n = len(q); V = []; f = []
    for x, _, dz in X: V += [(x, y, max(z+dz, .55)) for y, z in q]
    for i in range(len(X)-1): f += [(i*n+j, i*n+j+1, (i+1)*n+j+1, (i+1)*n+j) for j in range(n-1)]
    p = Piece(V, f, 'paint', None, 1, 50); m = np.array([np.cross(p.v[g[1]]-p.v[g[0]], p.v[g[2]]-p.v[g[0]])[2] for g in p.f]).sum(); return Piece(V, f if m > 0 else [g[::-1] for g in f], 'paint', None, 1, 50)
def outside_parts():
    """Black things on the bonnet: cowl grille, hinges, catches, the snorkel at the right edge."""
    P = [C.face_to(surf(lambda a, b: vec(2.050+.165*b, -.77+1.54*a, .940-.012*b), 8, 1, 'plasticd'), (2.1, 0, 3))]
    for s in (-1, 1):
        for i in range(18): P.append(slab(Frame((2.13, s*(.16+.026*i), .9345), YR, (1, 0, -.07)), .010, .075, .0025, .004, .001, 'void', 1, .8))
        F = Frame((2.24, s*.47, .927), YR, (1, 0, 0)); P += [slab(F, .045, .075, .008, .008, .002, 'black', 2)]+bolt(F.at(0, .02, .008), .006)+bolt(F.at(0, -.02, .008), .006)
        P += [slab(Frame((3.10, s*.562, .905), (1, 0, 0), (0, 0, 1)) if False else Frame((3.10, s*.555, .9105), YR, (1, 0, 0)), .050, .034, .012, .006, .003, 'rubber', 2), slab(Frame((3.10, s*.585, .8385), YR, (1, 0, 0)), .040, .040, .010, .006, .003, 'black', 2), box(Frame((3.10, s*.572, .885), (1, 0, 0), (0, 0, 1)), .020, .075, .014, 'rubber')]
        F = Frame((2.62, s*.690, .8505), YR, (1, 0, 0)); P.append(slab(F, .16, .55, .004, .012, .0015, 'plasticd', 1)); P += [slab(F.at(0, (i-3.5)*.062, .004), .13, .012, .003, .003, .001, 'mat', 1) for i in range(8)]
        P.append(tube([(3.13, s*.72, .835), (3.13, s*.72, .905)], .008, 'black', (1, 0, 0), 8, 2)); P.append(stack(Frame((3.13, s*.72, .905), YR, (1, 0, 0)), [(circ(.020, 14), 0), (circ(.024, 14), .010), (circ(.018, 14), .020)], 'black', base=True))
    q = [(2.52, -.795, .800), (2.475, -.800, .862), (2.395, -.805, .925), (2.325, -.810, 1.06), (2.225, -.805, 1.29), (2.170, -.800, 1.41)]; pth = bez(q, 14); P.append(sweep(pth, (-1, 0, -.4), rr(.066, .078, .022, 3), 'plasticd', dens=1.2, angle=50))
    for i in (5, 8, 11): t = unit(pth[i+1]-pth[i-1]); u = unit(np.cross((0, 1, 0), t)); P.append(stack(Frame(pth[i], np.cross(t, u)*-1 if False else unit(np.cross(u, t)), u if False else np.cross(t, unit(np.cross(u, t)))), [(rr(.068, .080, .022, 4), -.007), (rr(.074, .086, .024, 4), -.005), (rr(.074, .086, .024, 4), .005), (rr(.068, .080, .022, 4), .007)], 'black', cap=False))
    H = Frame(vec(2.160, -.800, 1.415), YR, (-.93, 0, -.30)); H = Frame(vec(2.155, -.800, 1.400), YR, (1, 0, .25)); P.append(stack(H, [(rr(.070, .085, .022, 4), 0), (rr(.082, .110, .026, 4), .012), (rr(.086, .118, .028, 4), .060), (rr(.078, .110, .028, 4), .078), (rr(.05, .08, .02, 4), .084)], 'plasticd', angle=40))
    for i in range(4): P.append(slab(Frame(H(vec(0, -.0605, .020+i*.012)), YR, (0, 0, 1)), .066, .006, .003, .002, .001, 'void', 1))
    P.append(sweep([(2.09, -.775, 1.20), (2.24, -.80, 1.225)], (0, 0, 1), rr(.03, .010, .003, 2), 'black')); return P
def seat(s):
    f = C.seat_sdf; P = [sdf_piece(f, (.50, -.30, .33), (1.42, .30, 1.33), .0065, 2000, 'canvas')]
    def hit(y, k, back):
        """Point on the front of the backrest or on the top of the cushion."""
        if back: z = .585+.475*k; q = np.linspace(1.3, .55, 751); d = f(q, np.full_like(q, y), np.full_like(q, z)); return vec(q[np.argmax(d < 0)], y, z)
        x = .905+.44*k; q = np.linspace(.75, .4, 351); d = f(np.full_like(q, x), np.full_like(q, y), q); return vec(x, y, q[np.argmax(d < 0)])
    for back in (0, 1):
        up = vec(.95, 0, .26) if back else vec(0, 0, 1); hw = .148 if back else .152; nu, nv = 8, 12; ed = lambda t: .0085-.0105*max(0, abs(2*t-1)*4-3)
        G = lambda a, b: hit(hw*(1-2*a), b, back)+up*(ed(a)+min(0, ed(b)-.0085)); g = surf(G, nu, nv, 'khaki', dens=1.1); v = g.v; q = g.f[0]
        if np.cross(v[q[1]]-v[q[0]], v[q[2]]-v[q[0]]) @ up < 0: g = Piece(v, [t[::-1] for t in g.f], 'khaki', None, 1.1, 60)
        P.append(g)
        rim = [hit(hw, k, back) for k in np.linspace(0, 1, 10)]+[hit(y, 1, back) for y in np.linspace(hw*.8, -hw*.8, 6)]+[hit(-hw, k, back) for k in np.linspace(1, 0, 10)]
        P.append(sweep([p+up*.001 for p in rim], up, circ(1, 6)*[.0058, .0062], 'web', dens=.9, angle=70))
        for y in (-.05, .05): P.append(sweep([hit(y, k, back)+up*.0088 for k in np.linspace(.03, .97, 9)], up, circ(1, 4)*[.0022, .0010], 'canvas', dens=.8, angle=80))
    return [p.moved((0, s, 0)) for p in P]

# ---- everything --------------------------------------------------------------------------------------
def build_all():
    O = {}
    def add(name, P, atlas, origin=(0, 0, 0), parent=None, kind='baked', **ex): O[name] = build_object(name, P, atlas, origin, parent, kind, ex); return O[name]
    Z = [0, 0, 1]
    add('dash', dash(), 'front'); print('dash')
    add('cluster', [quad(CF, .34, .13, 'face')], None, CF.o, kind='face'); add('cluster_lens', [quad(CF.at(0, -.001, .012, tilt=4), .345, .126, 'glass')], None, CF.o, kind='glass')
    M = SCR.at(0, 0, .0062); add('screen', [quad(M, .165, .0955, 'screen')], None, M.o, kind='screen')
    hz, ho = C.hazard(); mv = lambda p, F, G: Piece(G(np.stack(F.local(*p.v.T), 1)), p.f, p.mat, None, p.dens, p.angle, p.uv)
    H0 = C.SF.at(0, .1, .0045); add('hazard', [mv(p, H0, HZ.at(0, 0, .0022)) for p in hz], 'moving', HZ.at(0, 0, .0022).o, axis=gl(DN))
    add('steering', steering(), 'moving', WC, axis=gl(WF.n)); add('horn_pad', horn_pad(), 'moving', WC, O['steering'], push=gl(-WF.n*.0035)); print('wheel')
    for n, s in (('stalk_left', -1), ('stalk_right', 1)): add(n, C.stalk(s), 'moving', WF(vec(s*.045, .010, -.085)), axis=gl(WF.n))
    # gear levers: manual and automatic, high/low range
    O['lever'] = empty('lever', LP); O['lever']['axis'] = Z; m, kf = lever_manual(); add('lever_manual', m, 'moving', LP, O['lever']); add('knob_face', kf, None, kf[0].v.mean(0), O['lever_manual'], 'face')
    add('gate_manual', gate(GF, .124, .150), 'moving', GP); up = LP-C.LP; add('selector', [Piece((p.v-C.LP)*[1.15, 1.15, 1.18]+LP, p.f, p.mat, None, p.dens, p.angle) for p in C.lever_auto()], 'moving', LP, axis=Z)
    ga, gf = C.gate_auto(); gd = GP-C.GF.o; Q = lambda p: mv(p, C.GF, Frame(GP, YR, (1, 0, 0))); add('gate_auto', [Q(p) for p in ga], 'moving', GP); gf = [Q(p) for p in gf]; add('gate_face', gf, None, gf[0].v.mean(0), O['gate_auto'], 'face')
    add('lever_range', lever_range(), 'moving', RP_, axis=Z, low=.30); add('handbrake', [Piece((p.v-C.HB)*1.22+HB, p.f, p.mat, None, p.dens, p.angle) for p in C.handbrake()], 'moving', HB, axis=Z)
    for n, y, w, h, b, t, kw in (('pedal_clutch', .480, .078, .072, 4, .04, {}), ('pedal_brake', .365, .084, .072, 4, .04, {}), ('pedal_gas', .240, .058, .120, 6, .04, dict(px=1.93, pz=.405, tilt=34))): p, piv = C.pedal(y, w, h, b, t, **kw); add(n, p, 'moving', piv, axis=Z)
    # ---- switches
    for n in KN: P, F = rotary(n); add(n, P, 'moving', F.o, axis=gl(DN))
    for n, u in RK.items(): F = SF(u, .7025, .0010); add(n, rocker_body(F, .050, .034, RP[n], .0082), 'moving', F.o, axis=Z)
    for k, n in enumerate(('switch_window_l', 'switch_window_r')): P, F = win_switch(k); add(n, P, 'moving', F.o, axis=Z)
    add('switch_start', [stack(ST, [(circ(.0182, 32), -.002), (circ(.0182, 32), .0052), (circ(.0172, 32), .0066), (circ(.0150, 32), .0060)], ['black', 'satin', 'gloss'], capmat='gloss', dens=1.8)]+picto(ST.at(0, 0, .0062), 'start', .0092, 'red'), 'moving', ST.o, push=gl(-DN*.003))
    P, B, piv = glovebox(); add('glovebox', P, 'front', piv, axis=Z); add('glovebox__b', B, 'front', piv, pose=1.15)
    for n in VS: P, B, piv = visor(n); add(n, P, 'cabin', piv, axis=Z); add(n+'__b', B, 'cabin', piv, pose=1.60)
    for n in WP: P, o = wiper(n); add(n, P, 'cabin', o, axis=gl(WN))
    P, o = belt(); add('belt', P, 'cabin', o); P, o = belt_off(); add('belt_off', P, 'cabin', o); stow = P
    g = Piece([(x, .792, z) for x, z in PANE], [(0, 1, 2, 3, 4)], 'glass'); g.uv = np.array([(p[0]/2, p[1]/2) for p in PANE]); o = vec(1.38, .792, 1.16); add('window_l', [g], None, o, kind='glass', slide=[0, -.42, 0]); r = g.mirrored(); add('window_r', [r], None, o*[1, -1, 1], kind='glass', slide=[0, -.42, 0])
    e = sweep([(1.768, .792, 1.411), (.806, .792, 1.411)], (0, 0, 1), np.array([(-.0024, -.003), (.0024, -.003), (.0024, .003), (-.0024, .003)]), 'edge')      # the ground upper edge of the pane: shows how far it is down
    for k, q in (('window_l', e), ('window_r', e.mirrored())): add(k+'_edge', [q], 'cabin', O[k]['wpos'], O[k])
    # ---- mirrors
    mc = vec(1.600, 0, 1.352); n = unit(unit(EYE-mc)+unit(vec(-1, 0, .02))); u = unit(np.cross((0, 0, 1), n)); MF = Frame(mc, u, np.cross(n, u), n); q = lambda w, h, r: rr(w, h, r, 4)
    P = [stack(MF, [(q(.20, .045, .010), -.030), (q(.250, .076, .014), -.022), (q(.258, .083, .016), .000), (q(.254, .079, .015), .005), (q(.247, .072, .013), .005), (q(.243, .068, .012), .001)], 'plasticd', cap=False, base=True, angle=40, dens=1.3), tube([MF(vec(0, 0, -.025)), (1.66, 0, 1.40), (1.745, 0, 1.452)], .009, 'black', (0, 1, 0), 10, 6), slab(MF.at(0, -.044, -.012), .034, .010, .010, .003, .001, 'black', 2)]
    add('mirror_mid_housing', P, 'moving', mc); add('mirror_mid', [quad(MF.at(0, 0, .0012), .244, .069, 'mirror', .0115, 4)], None, mc, kind='mirror')
    for s, nm in ((1, 'left'), (-1, 'right')): F, rim, bk, mg = mirror_side(s); add(f'mirror_{nm}_trim', rim, 'cabin'); add(f'mirror_{nm}_housing', bk, 'cabin', F.o); add(f'mirror_{nm}', [mg], None, F.o, kind='mirror')
    add('bonnet', [bonnet()], None, kind='paint'); print('small parts')
    # ---- cabin
    door = sdf_piece(door_sdf, (-.52, .64, .26), (2.12, .84, .97), .0058, 1700, 'plastic', matfn=door_mat); S_ = sides(); Cc = [door, door.mirrored()]
    for p in S_: Cc += [p, p.mirrored()]
    Cc += roof()+outside_parts()+[p.mirrored() for p in stow]
    F = WFR.at(0, .008, 0); Cc.append(stack(F, [(rr(.080, .054, .008), -.004), (rr(.080, .054, .008), .0020), (rr(.077, .051, .007), .0030)], 'gloss', dens=1.3))
    Cc.append(sdf_piece(tunnel_sdf, (.33, -.16, .25), (1.92, .16, .64), .0045, 1300, 'plastic', matfn=lambda c, n: ['pad' if z > .587 and x < .95 else 'plastic' for x, y, z in c])); Cc += gate(RF, .078, .104)
    F = Frame((.985, .112, .500), unit([.2, -.75, -.65]), unit([-.75, -.3, .2])); Cc.append(sweep([(.93, .118, .40), (.985, .118, .492)], (0, 1, 0), rr(.030, .016, .004, 2), 'black')); Cc.append(slab(F, .020, .020, .006, .003, .001, 'red'))
    Cc.append(sdf_piece(C.bench_sdf, (-.42, -.68, .30), (.55, .68, 1.20), .0085, 800, 'canvas')); Cc += seat(-.38); add('cabin', Cc, 'cabin'); add('seat_driver', seat(.36), 'cabin', (.80, .36, .50)); print('cabin')
    return O
