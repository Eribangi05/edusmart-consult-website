"""One driver's hand with bones, for every steering wheel: assets/models/hand.glb and hand.webp.
   python hand_rig.py build,bake,export      (Blender as a Python module; COCKPIT_WORK = scratch folder)
The hand is sculpted half open, between the closed grip and the open palm, so that it bends well both ways. hands3d.js poses it.
Lengths in metres in the frame of the grip: x outward from the hub, y along the rim (towards twelve o'clock), z towards the driver."""
import sys, os, json, struct
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import cockpit as K
from cockpit_lib import *
import cockpit_hands as H
from cockpit_hands import V, mm
WORK, OUT = K.WORK, K.OUT

def rot(ax, a, p, q):
    ax = unit(ax); v = np.asarray(q)-p; c, s = math.cos(a), math.sin(a); return p+v*c+np.cross(ax, v)*s+ax*(ax @ v)*(1-c)
D = math.radians
WRIST, ELB = H.WRIST, H.ELB
CMC = H.CMC; RAD = H.RAD
OPENF = [(17, 27, 20), (18, 28, 20), (18, 28, 20), (17, 27, 20)]          # half way from the grip, degrees: root, middle, end joint
SPLAY = [5.5, 1.5, -2.5, -7.5]
BONES = [dict(n='arm', up=1, p=WRIST), dict(n='hand', up=-1, p=np.zeros(3))]
FING = []
for i in range(4):
    a, b, c, d = H.MCP[i], H.PIP[i], H.DIP[i], H.TIP[i]; ax = unit(np.cross(b-a, c-b)); m, p, e = [D(x) for x in OPENF[i]]; s = D(SPLAY[i])
    d = rot(ax, -e, c, d); c, d = rot(ax, -p, b, c), rot(ax, -p, b, d); b, c, d = [rot(ax, -m, a, q) for q in (b, c, d)]
    bk = unit(V(1.0, 0, .15)); sp = bk                                                 # splay about the back of the hand
    if rot(sp, .1, a, b)[1] < b[1]: sp = -sp
    b, c, d = [rot(sp, s, a, q) for q in (b, c, d)]; ax2 = rot(sp, s, np.zeros(3), ax); k = len(BONES)
    BONES += [dict(n=f'f{i}a', up=1, p=a, ax=ax, g=m, sx=sp, sg=-s), dict(n=f'f{i}b', up=k, p=b, ax=ax2, g=p), dict(n=f'f{i}c', up=k+1, p=c, ax=ax2, g=e)]
    FING.append((a, b, c, d, ax2))
T0, T1, T2, T3 = H.TH; tx = unit(np.cross(T1-T0, V(0, 0, 1))); tx = tx if rot(tx, .1, T0, T1)[2] > T1[2] else -tx; t0, t1, t2 = D(7), D(13), D(8); k = len(BONES)
T3 = rot(tx, t2, T2, T3); T2, T3 = [rot(tx, t1, T1, q) for q in (T2, T3)]; T1, T2, T3 = [rot(tx, t0, T0, q) for q in (T1, T2, T3)]
BONES += [dict(n='t0', up=1, p=T0, ax=tx, g=-t0), dict(n='t1', up=k, p=T1, ax=tx, g=-t1), dict(n='t2', up=k+1, p=T2, ax=tx, g=-t2)]
TH = [T0, T1, T2, T3]; TR = H.TR

def ball(p, c, r): return np.sqrt(sum((p[k]-c[k])**2 for k in range(3)))-r*mm
def sdf(x, y, z):
    p = (x, y, z); c = lambda a, b, ra, rb: scap(p, a, b, ra*mm, rb*mm); palm = None
    for i in range(4): q = c(CMC[i], FING[i][0], 12.3, RAD[i][0]+1.0); palm = q if palm is None else smin(palm, q, .015)
    palm = smin(palm, c((CMC[0]+CMC[3])/2, (FING[1][0]+FING[2][0])/2+V(-6, 0, 4), 17, 12), .02)
    palm = smin(palm, c(V(30, -18, 46), V(21, 12, 21), 12.5, 8), .022); palm = smin(palm, c(V(28, -58, 52), V(26, -40, 24), 14, 11), .02)
    fing = None
    for i in range(4):
        a, b, e, t, ax = FING[i]; r = RAD[i]; f = smin(c(a, b, r[0]+.2, r[1]-.1), c(b, e, r[1]-.1, r[2]), .005); f = smin(f, c(e, t, r[2], r[3]), .004)
        dr = lambda u, v: -unit(np.cross(ax, v-u))                                      # back of the finger
        f = smin(f, ball(p, b+dr(a, e)*.9*mm, r[1]-.35), .008); f = smin(f, ball(p, e+dr(b, t)*.8*mm, r[2]-.2), .005)
        f = smin(f, ball(p, (e*.35+t*.65)-dr(e, t)*1.5*mm, r[3]-.2), .005); f = smin(f, c(a*.62+b*.38-dr(a, b)*2.0*mm, a*.4+b*.6-dr(a, b)*1.8*mm, r[1]-1.4, r[1]-1.6), .005)   # pads
        fing = f if fing is None else smin(fing, f, .0012)
    d = smin(palm, fing, .009)
    for i in range(4):
        a = FING[i][0]; d = smin(d, ball(p, a+V(4.5, 0, 1.5), 8.4), .009); d = smin(d, c(CMC[i]+V(9, 2, 3), a+V(8.4, 0, 5), 2.6, 3.0), .009)
        if i < 3: n = FING[i+1][0]; d = smin(d, c((a+n)/2+V(0, 0, -1), (a*.76+FING[i][1]*.24+n*.76+FING[i+1][1]*.24)/2, 7.5, 5.0), .007)       # web between the fingers
    th = smin(c(TH[0], TH[1], TR[0], TR[1]), c(TH[1], TH[2], TR[1], TR[2]), .008); th = smin(th, c(TH[2], TH[3], TR[2], TR[3]), .006); th = smin(th, ball(p, TH[2], 11.4), .006)
    th = smin(th, ball(p, TH[3]*.7+TH[2]*.3+thumb_pad()*2.4*mm, 8.8), .007); d = smin(d, th, .012)
    w2 = WRIST+(ELB-WRIST)*.30; a = smin(c(WRIST+V(0, 7, 0), w2+V(0, 8, 0), 20, 22), c(WRIST+V(2, -7, 0), w2+V(2, -8, 0), 19.5, 22), .02); d = smin(d, a, .028)
    d = smin(d, c(WRIST+V(16, -14, -2), WRIST+V(17, -16, 2), 6, 6), .02)
    def crease(q, ax, w, dep, side, d):
        ax = unit(ax); s = sum((p[k]-q[k])*float(ax[k]) for k in range(3)); r = np.sqrt(sum((p[k]-q[k])**2 for k in range(3))); f = np.clip(1.6-r/(15*mm), 0, 1); 
        if side is not None: f = f*np.clip(.5+sum((p[k]-q[k])*float(side[k]) for k in range(3))/(6*mm), 0, 1)
        return d+dep*mm*np.exp(-(s/(w*mm))**2)*f
    for o in (-2.8, -.2, 2.4): u = unit(TH[3]-TH[1]); d = crease(TH[2]+u*o*mm, u, .9, 1.0, None, d)
    for i in range(4):
        a, b, e, t, ax = FING[i]; u = unit(e-a); bk = -unit(np.cross(ax, u)); v = unit(t-b); bv = -unit(np.cross(ax, v))
        for o in (-3.2, -1.1, 1.1, 3.2): d = crease(b+u*o*mm, u, .75, .85, bk, d)
        for o in (-1.0, 1.0): d = crease(b+u*o*mm, u, .8, 1.1, -bk, d); d = crease(e+v*o*mm, v, .7, .6, bv, d)
        d = crease(e, v, .9, 1.1, -bv, d)
    return d
def thumb_pad(): ax = unit(TH[3]-TH[2]); o = np.cross(tx, ax); return -unit(o) if o[2] > 0 else unit(o)

def nail(c, sd, ax, out, w, l):
    """Thin curved plate laid on the skin, with a paler free edge."""
    nr, na = 5, 20; V_ = []; h = np.linspace(9*mm, -9*mm, 361)
    for k in range(nr+1):
        q = [0, .45, .75, .93, 1.0, 1.05][k]
        for j in range(na):
            t = 2*math.pi*j/na; ct, st = math.cos(t), math.sin(t); u = np.sign(ct)*abs(ct)**.8*w*mm*q; v = np.sign(st)*abs(st)**.75*l*mm*q; p = c+u*sd+v*ax; L = p+np.outer(h, out); d = sdf(*L.T); i = int(np.argmax(d < 0)) if (d < 0).any() else 200
            V_.append(L[i]+out*(.60 if q <= .93 else .42 if q == 1 else -.4)*mm)
    F = []; m = []
    for k in range(nr):
        for j in range(na): e = (j+1) % na; F.append((k*na+j, (k+1)*na+j, (k+1)*na+e, k*na+e)); m.append('nailtip' if k >= 3 and math.sin(2*math.pi*(j+.5)/na) > .80 else 'nail')
    p = Piece(np.array(V_), F, m, None, 1.3, 80); q = p.v[list(p.f[2*na])]
    if np.cross(q[1]-q[0], q[2]-q[0]) @ out < 0: p.f = [g[::-1] for g in p.f]
    return p
def nails():
    L = []; o = -thumb_pad(); ax = unit(TH[3]-TH[2]); o = unit(o-(o @ ax)*ax); L.append((nail(TH[3]+ax*1.6*mm+o*(TR[3]-2)*mm, np.cross(ax, o), ax, o, 5.6, 6.8), len(BONES)-1))
    for i in range(4): a, b, e, t, fx = FING[i]; ax = unit(t-e); o = -unit(np.cross(fx, ax)); r = RAD[i][3]; L.append((nail(t+ax*1.0*mm+o*(r-2)*mm, np.cross(ax, o), ax, o, r*.66, r*.80), 4+3*i))
    return L
def sleeve():
    RW = H.W; H.W = lambda r, t, n: np.array([r, t, n], float)
    try: p = H.sleeve_piece()
    finally: H.W = RW
    ax = unit(ELB-WRIST); t = (p.v-WRIST) @ ax; k = np.maximum(t-.16, 0); p.v = p.v+(k*1.5)[:, None]*ax; return p          # long enough for the arm to reach the top of the wheel

def segs():
    """(bone, from, to, radius) of everything that carries skin."""
    S = [(0, WRIST+(ELB-WRIST)*.03, WRIST+(ELB-WRIST)*.6, 21)]+[(1, CMC[i], FING[i][0], 12) for i in range(4)]+[(1, V(28, -58, 52), V(26, -40, 24), 14), (1, WRIST, CMC[1], 20), (1, V(30, -18, 46), V(26, 8, 24), 12)]
    for i in range(4): a, b, c, d, ax = FING[i]; r = RAD[i]; k = 2+3*i; S += [(k, a+(b-a)*.12, b, r[0]), (k+1, b, c, r[1]), (k+2, c, d, r[2])]
    k = len(BONES)-3; S += [(k, TH[0]+(TH[1]-TH[0])*.25, TH[1], TR[1]), (k+1, TH[1], TH[2], TR[2]), (k+2, TH[2], TH[3], TR[3])]; return S
def weights(P, F):
    n = len(BONES); D_ = np.full((len(P), n), 1.0)
    for b, a, c, r in segs():
        u = c-a; t = np.clip(((P-a) @ u)/(u @ u), 0, 1); D_[:, b] = np.minimum(D_[:, b], np.linalg.norm(P-a-t[:, None]*u, axis=1)-r*mm)
    s = np.full(n, 1.9*mm); s[0] = s[1] = 4.5*mm; s[-3] = 5*mm; dm = D_.min(1)[:, None]; W = np.exp(-(D_-dm)/s)
    nb = [set() for _ in P]
    for f in F:
        for i in range(len(f)): a, b = f[i], f[(i+1) % len(f)]; nb[a].add(b); nb[b].add(a)
    W /= W.sum(1)[:, None]
    for _ in range(3): W = np.array([W[i]*.5+W[list(nb[i])].mean(0)*.5 for i in range(len(P))])
    o = np.argsort(-W, 1)[:, :4]; w = np.take_along_axis(W, o, 1); w = w/w.sum(1)[:, None]; return o.astype(np.uint8), w

def tint(l, nr):
    t = np.ones((len(l), 3))
    def blob(c, r, col, k):
        nonlocal t; w = np.exp(-(np.linalg.norm(l-c, axis=1)/(r*mm))**2)[:, None]*k; t = t*(1-w)+t*np.array(col)*w
    def side(a, b, d, r):          # how much a corner looks to the inside of the hand
        u = b-a; s = np.clip(((l-a) @ u)/(u @ u), 0, 1); q = np.linalg.norm(l-a-s[:, None]*u, axis=1); return np.clip(1.5-q/(r*mm), 0, 1)*sstep(-.05, .5, nr @ unit(d))
    pal = np.zeros(len(l)); pk = unit(V(-.75, -.1, -.65))
    for i in range(4):
        a, b, e, d, ax = FING[i]; r = RAD[i][0]*1.7
        for u, v in ((a, b), (b, e), (e, d)): pal = np.maximum(pal, side(u, v, np.cross(ax, v-u), r))
        pal = np.maximum(pal, side(CMC[i], a, pk, 26))
    pal = np.maximum(pal, side(TH[1], TH[3], thumb_pad(), 18)); pal = np.maximum(pal, side(TH[0], TH[1], pk*.6+thumb_pad()*.6, 26)); t = t*(1-pal[:, None])+pal[:, None]*np.array([2.25, 2.35, 2.40])
    for i in range(4):
        a, b, e, d, ax = FING[i]; bk = lambda u, v: -unit(np.cross(ax, v-u))
        blob(b+bk(a, e)*8*mm, 9.5, (.62, .56, .53), .85); blob(a+V(10, 0, 2), 11, (.70, .64, .62), .7); blob(e+bk(b, d)*7*mm, 7, (.68, .62, .60), .6); blob(d-bk(e, d)*4*mm, 8, (1.12, 1.02, .98), .6)
    blob(TH[2]-thumb_pad()*9*mm, 9.5, (.62, .56, .53), .8); return t

def build():
    K.reset(); P_ = [WRIST+unit(ELB-WRIST)*.06, TH[3], TH[2], CMC[3], CMC[0]]+[q for f in FING for q in f[:4]]; lo = np.min(P_, 0)-.04; hi = np.max(P_, 0)+.04; ax = unit(ELB-WRIST)
    h = sdf_piece(sdf, lo, hi, .00105, 5200, 'skin', 1.0, keep=lambda c: (c-WRIST) @ ax < .052); hn = h.nrm; s = sleeve(); L = nails(); o = build_object('hand', [h, s]+[q[0] for q in L], 'hand'); me = o.data
    t = np.ones((len(me.vertices), 3)); t[:len(h.v)] = tint(h.v, hn); at = me.attributes.new('tint', 'FLOAT_COLOR', 'POINT'); at.data.foreach_set('color', np.hstack([t, np.ones((len(t), 1))]).astype(np.float32).ravel())
    J, W = weights(h.v, h.f); n = len(h.v); JJ = np.zeros((len(t), 4), np.uint8); WW = np.zeros((len(t), 4)); WW[:, 0] = 1; JJ[:n] = J; WW[:n] = W; k = n+len(s.v)
    for q, b in L: JJ[k:k+len(q.v), 0] = b; k += len(q.v)
    np.savez(WORK+'/hand_w.npz', J=JJ, W=WW); unwrap([o], .004, False); o.rotation_euler = (0, 0, 0); bpy.ops.wm.save_as_mainfile(filepath=WORK+'/hand.blend'); print('vertices', len(t), 'skin', n, 'faces', len(me.polygons))

def bake_(spp='96', size='1024'):
    bpy.ops.wm.open_mainfile(filepath=WORK+'/hand.blend'); s = bpy.context.scene; w = bpy.data.worlds.new('w'); s.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (1, 1, 1, 1); w.node_tree.nodes['Background'].inputs[1].default_value = 1.0
    s.cycles.max_bounces = 4; s.cycles.use_adaptive_sampling = False; s.render.threads = 4; cam = K.camera(); K.look(cam, (0, 0, 1), 0, -90, 50); o = [bpy.data.objects['hand']]; n = int(size); mode('smooth'); c = bake(o, n, int(spp)); mode('detail'); d = bake(o, n, 4, 'EMIT'); np.save(WORK+'/hand_raw.npy', c); np.save(WORK+'/hand_detail.npy', d); post()
def post():
    from PIL import Image
    c = np.load(WORK+'/hand_raw.npy'); d = np.load(WORK+'/hand_detail.npy'); k = d[..., 0] > 0; d = spread(d, k)[..., :1]; c = spread(c, k); lo = K.blur(d); f = np.clip(1+(d-lo)*2*1.6+(lo-.5)*.7, .4, 1.8); im = srgb(c*f*np.array([1.04, 1, .96])); im = (im[::-1]*255+.5).astype(np.uint8)
    im = Image.fromarray(im); im.save(WORK+'/hand.png'); im = im.resize((768, 768), Image.LANCZOS); im.save(OUT+'/hand.webp', quality=86, method=6); print('hand.webp', os.path.getsize(OUT+'/hand.webp')//1024, 'KB')

def export():
    bpy.ops.wm.open_mainfile(filepath=WORK+'/hand.blend'); me = bpy.data.objects['hand'].data; q = np.load(WORK+'/hand_w.npz'); uv = me.uv_layers[0].data; me.calc_loop_triangles(); cn = me.corner_normals; seen = {}; P = []; N = []; U = []; J = []; W = []; I = []
    for t in me.loop_triangles:
        for l in t.loops:
            v = me.loops[l].vertex_index; n = cn[l].vector; u = uv[l].uv; key = (v, round(u[0], 4), round(u[1], 4), round(n[0], 1), round(n[1], 1), round(n[2], 1))
            if key not in seen: seen[key] = len(P); P.append(me.vertices[v].co[:]); N.append(n[:]); U.append((u[0], 1-u[1])); J.append(q['J'][v]); W.append(q['W'][v])
            I.append(seen[key])
    n = len(P); W = np.array(W); w8 = np.round(W*255).astype(int); w8[:, 0] += 255-w8.sum(1); A = [(np.array(P, np.float32), 5126, 'VEC3'), (np.hstack([np.round(np.array(N)*127), np.zeros((n, 1))]).astype(np.int8), 5120, 'VEC3'), (np.round(np.clip(np.array(U), 0, 1)*65535).astype(np.uint16), 5123, 'VEC2'), (np.array(J, np.uint8), 5121, 'VEC4'), (w8.astype(np.uint8), 5121, 'VEC4'), (np.array(I, np.uint16), 5123, 'SCALAR')]
    bn = b''; bv = []; ac = []
    for i, (a, ct, ty) in enumerate(A):
        raw = a.tobytes(); raw += b'\0'*(-len(raw) % 4); v = dict(buffer=0, byteOffset=len(bn), byteLength=len(raw), target=34963 if ty == 'SCALAR' else 34962)
        if i == 1: v['byteStride'] = 4
        c = dict(bufferView=i, componentType=ct, count=len(a), type=ty)
        if i in (1, 2, 4): c['normalized'] = True
        if i == 0: c['min'] = a.min(0).tolist(); c['max'] = a.max(0).tolist()
        bv.append(v); ac.append(c); bn += raw
    r = lambda x: [round(float(y), 6) for y in x]
    bones = [{**dict(n=b['n'], up=b['up'], p=r(b['p'])), **(dict(ax=r(b['ax']), g=round(b['g'], 5)) if 'ax' in b else {}), **(dict(sx=r(b['sx']), sg=round(b['sg'], 5)) if 'sx' in b else {})} for b in BONES]
    js = dict(asset=dict(version='2.0', generator='amategeko hand_rig'), scene=0, scenes=[dict(nodes=[0])], nodes=[dict(name='hand_rig', mesh=0, extras=dict(bones=bones, elbow=r(ELB), wrist=r(WRIST)))], meshes=[dict(primitives=[dict(attributes=dict(POSITION=0, NORMAL=1, TEXCOORD_0=2, JOINTS_0=3, WEIGHTS_0=4), indices=5, material=0)])], materials=[dict(name='skin', doubleSided=True, extras=dict(kind='skin', map='hand.webp'))], accessors=ac, bufferViews=bv, buffers=[dict(byteLength=len(bn))])
    t = json.dumps(js, separators=(',', ':')).encode(); t += b' '*(-len(t) % 4); open(OUT+'/hand.glb', 'wb').write(struct.pack('<III', 0x46546C67, 2, 28+len(t)+len(bn))+struct.pack('<II', len(t), 0x4E4F534A)+t+struct.pack('<II', len(bn), 0x004E4942)+bn); print('hand.glb', os.path.getsize(OUT+'/hand.glb')//1024, 'KB', n, 'corners', len(I)//3, 'triangles')

if __name__ == '__main__':
    os.makedirs(WORK, exist_ok=True)
    for c in (sys.argv[1] if len(sys.argv) > 1 else 'build,bake,export').split(','): dict(build=build, bake=bake_, post=post, export=export)[c]()
