"""Two hands on the rim (a quarter to three): one signed distance sculpture, mirrored."""
from cockpit_lib import *
from cockpit_parts import WF, WC
# rim frame at nine o'clock: R outward from the hub, T up along the rim, N to the driver
RO = WF(vec(-.169, .012, 0)); RT = WF.v; RR = -WF.u; RN = WF.n
def W(r, t, n): return RO+r*RR+t*RT+n*RN
def rimlocal(x, y, z):
    d = (x-RO[0], y-RO[1], z-RO[2]); f = lambda a: d[0]*float(a[0])+d[1]*float(a[1])+d[2]*float(a[2]); return f(RR), f(RT), f(RN)

GRIP = ('rim', .169, .0152)
def set_frame(o, r, t, n, grip, elbow=None, wrist=None):
    """Put the hand on another wheel or on a handlebar."""
    global RO, RR, RT, RN, GRIP, ELB, WRIST
    RO, RR, RT, RN, GRIP = [np.asarray(q, float) for q in (o, r, t, n)]+[grip]
    if elbow is not None: ELB = np.asarray(elbow, float)*.001
    if wrist is not None: WRIST = np.asarray(wrist, float)*.001

mm = .001
def V(*a): return np.array(a, float)*mm
# joints in (R,T,N) millimetres; finger order index..little
WRIST = V(52, -62, 74)
MCP = [V(33, 33, 6), V(37, 13, 1), V(37, -7, 1), V(33, -26, 5)]
CMC = [V(42, -34, 66), V(48, -44, 65), V(52, -54, 63), V(52, -64, 62)]
PIP = [V(17, 37, -30), V(19, 15, -36), V(19, -6, -35), V(18, -26, -28)]
DIP = [V(-9, 34, -31), V(-8, 13, -36), V(-7, -7, -35), V(-6, -26, -29)]
TIP = [V(-24, 31, -13), V(-25, 11, -17), V(-24, -8, -17), V(-20, -26, -13)]
RAD = [(10.8, 9.6, 8.6, 7.6), (11.2, 10.0, 8.9, 7.8), (10.6, 9.4, 8.4, 7.4), (9.4, 8.3, 7.4, 6.6)]
TH = [V(36, -40, 58), V(13, -7, 42), V(-9, 19, 32), V(-25, 41, 24)]   # thumb: base, knuckle, joint, tip
TR = (17, 13.2, 10.8, 8.6)
ELB = V(120, -190, 250)

def parts(p):
    c = lambda a, b, ra, rb: scap(p, a, b, ra*mm, rb*mm)
    # back of the hand
    palm = None
    for i in range(4):
        q = c(CMC[i], MCP[i], 12.5, RAD[i][0]+1.0); palm = q if palm is None else smin(palm, q, .016)
    palm = smin(palm, c((CMC[0]+CMC[3])/2, (MCP[1]+MCP[2])/2+V(-6, 0, 4), 17, 12), .02)
    web = c(V(30, -18, 46), V(20, 14, 20), 13, 9); palm = smin(palm, web, .022)
    palm = smin(palm, c(V(28, -58, 52), V(26, -40, 24), 14, 11), .02)            # heel of the little finger side
    fing = None
    for i in range(4):
        r = RAD[i]; f = smin(c(MCP[i], PIP[i], r[0], r[1]), c(PIP[i], DIP[i], r[1], r[2]), .005); f = smin(f, c(DIP[i], TIP[i], r[2], r[3]), .004)
        kn = np.sqrt(sum((p[k]-(PIP[i][k]*1.0))**2 for k in range(3)))-(r[1]+1.0)*mm; f = smin(f, kn, .006)
        fing = f if fing is None else smin(fing, f, .0032)
    d = smin(palm, fing, .009)
    for i in range(4):                                                              # knuckles and tendons
        k = MCP[i]+V(4.5, 0, 1.5); d = smin(d, np.sqrt(sum((p[j]-k[j])**2 for j in range(3)))-8.4*mm, .009)
        t0, t1 = CMC[i]+V(9, 2, 3), MCP[i]+V(8.6, 0, 6); d = smin(d, c(t0, t1, 2.6, 3.2), .009)
    th = smin(c(TH[0], TH[1], TR[0], TR[1]), c(TH[1], TH[2], TR[1], TR[2]), .008); th = smin(th, c(TH[2], TH[3], TR[2], TR[3]), .006)
    k = np.sqrt(sum((p[j]-TH[2][j])**2 for j in range(3)))-11.6*mm; th = smin(th, k, .006)
    pad = np.sqrt(sum((p[j]-(TH[3]*.7+TH[2]*.3+V(0, 0, -3))[j])**2 for j in range(3)))-9.0*mm; th = smin(th, pad, .007)
    d = smin(d, th, .012)
    # wrist and fore arm: flattened
    w2 = WRIST+(ELB-WRIST)*.30
    a = smin(c(WRIST+V(0, 7, 0), w2+V(0, 8, 0), 20, 22), c(WRIST+V(2, -7, 0), w2+V(2, -8, 0), 19.5, 22), .02); d = smin(d, a, .028)
    d = smin(d, c(WRIST+V(16, -14, -2), WRIST+V(17, -16, 2), 6, 6), .02)          # wrist bone
    return d

def nail_frames():
    """Only the thumb nail shows to the driver."""
    ax = unit(TH[3]-TH[2]); out = unit(vec(-.15, .30, .94)-(vec(-.15, .30, .94) @ ax)*ax); side = np.cross(ax, out); c = TH[3]+ax*2.2*mm+out*(TR[3]-1.0)*mm
    return c, side, ax, out

def hand_sdf(x, y, z):
    p = rimlocal(x, y, z); d = parts(p)
    # creases over the joints
    def crease(c, ax, w, dep, d):
        ax = unit(ax); s = sum((p[k]-c[k])*float(ax[k]) for k in range(3)); r = np.sqrt(sum((p[k]-c[k])**2 for k in range(3))); return d+dep*mm*np.exp(-(s/(w*mm))**2)*np.clip(1.6-r/(16*mm), 0, 1)
    for o in (-2.6, 0, 2.6): ax = unit(TH[3]-TH[1]); d = crease(TH[2]+ax*o*mm, ax, 1.0, 1.0, d)
    for i in range(4):
        ax = unit(DIP[i]-MCP[i])
        for o in (-2.2, .4, 3): d = crease(PIP[i]+ax*o*mm, ax, 1.0, .8, d)
    # keep clear of the rim
    R, T, N = p; G = GRIP[1]; rr_ = (np.sqrt((np.sqrt((R+G)**2+(T+.012)**2)-G)**2+(N/1.1)**2) if GRIP[0] == 'rim' else np.sqrt(R*R+N*N))-GRIP[2]; return smax(d, -rr_, .002)

def rough_cut(c): 
    l = np.stack(rimlocal(*c.T), 1); ax = unit(ELB-WRIST); return (l-WRIST) @ ax < .052

def sleeve_piece():
    ax = unit(ELB-WRIST); a0 = WRIST+ax*.030; n = 22; rings = []
    up = unit(np.cross(ax, V(1, 0, 0))); sd = np.cross(up, ax); rng = np.random.default_rng(3); V_ = []; ph = rng.uniform(0, 6.28, 6)
    prof = [(.004, .0272), (.0005, .0285), (0, .0305), (.003, .0325), (.013, .0332), (.0155, .0322), (.018, .0335), (.032, .0355), (.05, .0372), (.07, .0395), (.095, .0425), (.125, .046), (.16, .050), (.20, .054), (.25, .059)]
    for s, r in prof:
        for j in range(n):
            t = 2*math.pi*j/n; amp = min(1, max(0, (s-.018)/.03))*.0032; w = amp*(math.sin(s*140+1.8*math.sin(t+ph[0])+ph[1])+.6*math.sin(s*85+2*t+ph[2])+.35*math.sin(s*230-3*t+ph[3]))
            q = a0+ax*s+(r*1.0+w)*math.cos(t)*sd*.94+(r*1.08+w)*math.sin(t)*up; V_.append(W(*q))
    F = []
    for i in range(len(prof)-1):
        for j in range(n): k = (j+1) % n; F.append((i*n+j, i*n+k, (i+1)*n+k, (i+1)*n+j))
    F.append(tuple((len(prof)-1)*n+j for j in range(n)))
    p = Piece(np.array(V_), F, 'sleeve', None, .7, 70); f = p.f[8*n]; q = p.v[list(f)]; c = p.v[8*n:9*n].mean(0)
    if np.cross(q[1]-q[0], q[2]-q[0]) @ (q[0]-c) < 0: p.f = [g[::-1] for g in p.f]
    # button and seam of the cuff
    return p

def nail_piece():
    """Thumb nail: thin curved plate laid on the skin, with a paler free edge."""
    c, sd, ax, out = nail_frames(); c = c-ax*1.0*mm; nr, na = 5, 26; V_ = []; h = np.linspace(9*mm, -9*mm, 361)
    for k in range(nr+1):
        q = [0, .45, .75, .93, 1.0, 1.04][k]
        for j in range(na):
            t = 2*math.pi*j/na; ct, st = math.cos(t), math.sin(t); u = np.sign(ct)*abs(ct)**.8*5.7*mm*q; v = np.sign(st)*abs(st)**.75*7.0*mm*q
            p = c+u*sd+v*ax; L = p+np.outer(h, out); w = W(L[:, 0:1], L[:, 1:2], L[:, 2:3]); d = hand_sdf(*w.T); i = int(np.argmax(d < 0)) if (d < 0).any() else 200
            V_.append(w[i]+(out[0]*RR+out[1]*RT+out[2]*RN)*(.62 if q <= .93 else .45 if q == 1 else -.4)*mm)
    F = []; m = []
    for k in range(nr):
        for j in range(na): l = (j+1) % na; F.append((k*na+j, (k+1)*na+j, (k+1)*na+l, k*na+l)); m.append('nailtip' if k >= 2 and math.sin(2*math.pi*(j+.5)/na) > .80 else 'nail')
    p = Piece(np.array(V_), F, m, None, 1.4, 80); q = p.v[list(p.f[2*na])]; o3 = out[0]*RR+out[1]*RT+out[2]*RN
    if np.cross(q[1]-q[0], q[2]-q[0]) @ o3 < 0: p.f = [g[::-1] for g in p.f]
    return p

def tint(co):
    """Colour variation: darker over the joints, lighter and pinker inside, warm nail."""
    l = np.stack(rimlocal(*co.T), 1); t = np.ones((len(co), 3))
    def blob(c, r, col, k):
        w = np.exp(-(np.linalg.norm(l-c, axis=1)/(r*mm))**2)[:, None]*k; return t*(1-w)+t*np.array(col)*w
    for i in range(4): t = blob(PIP[i]+V(5, 0, -5), 11, (.62, .55, .52), .8); t = blob(MCP[i]+V(10, 0, 2), 11, (.70, .64, .62), .7); t = blob(DIP[i], 8, (.7, .64, .62), .5)
    t = blob(TH[2]+V(0, 0, 8), 9.5, (.64, .57, .54), .75); t = blob(TIP[0], 10, (1.35, 1.25, 1.2), .6); 
    t = blob(V(22, 5, 34), 16, (1.10, 1.06, 1.02), .5)
    return t

def make(parent=None, glove=False, mid=.36, origin=WC, atlas='hands', tris=3600):
    lo = np.minimum(RO, W(.17, -.24, .32))-.09; hi = np.maximum(RO, W(.17, -.24, .32))+.09
    lo = np.minimum.reduce([W(*(v)) for v in (WRIST+unit(ELB-WRIST)*.06, TH[3], TIP[1], PIP[1], MCP[0], MCP[3], CMC[3])])-.045; hi = np.maximum.reduce([W(*(v)) for v in (WRIST+unit(ELB-WRIST)*.06, TH[3], TIP[1], PIP[1], MCP[0], MCP[3], CMC[3])])+.045
    h = sdf_piece(hand_sdf, lo, hi, .0013, tris, 'glove' if glove else 'skin', 1.0, keep=rough_cut); s = sleeve_piece(); L_ = [h, s]+([] if glove else [nail_piece()]); out = {}
    for nm, k in (('hand_left', 1), ('hand_right', -1)):
        P = list(L_)
        if k < 0:
            P = []
            for p in L_: q = p.moved((0, -mid, 0)).mirrored().moved((0, mid, 0)); P.append(q)
        o = build_object(nm, P, atlas, origin, parent); me = o.data; co = np.array([v.co for v in me.vertices])+np.asarray(origin, float)
        if k < 0: co[:, 1] = 2*mid-co[:, 1]
        at = me.attributes.new('tint', 'FLOAT_COLOR', 'POINT'); at.data.foreach_set('color', np.hstack([tint(co), np.ones((len(co), 1))]).astype(np.float32).ravel()); out[nm] = o
    return out
