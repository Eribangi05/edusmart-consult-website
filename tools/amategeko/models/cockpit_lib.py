"""Helpers for the cockpit model: signed distance modelling, ring stacks, sweeps,
materials and baking.  Blender axes: X forward, Y left, Z up (metres)."""
import bpy, math, numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree

EYE = np.array([1.02, 0.36, 1.17])

# ---------------------------------------------------------------- vectors
def vec(*a): return np.array(a, float)
def unit(a): a = np.asarray(a, float); return a/np.linalg.norm(a)

class Frame:
    """Local frame: u to the right, v up, n towards the viewer."""
    def __init__(s, o, u, v, n=None):
        s.o = np.asarray(o, float); s.u = unit(u); s.v = unit(v)
        s.n = unit(np.cross(s.u, s.v)) if n is None else unit(n)
    def __call__(s, p):
        p = np.asarray(p, float)
        return s.o + p[..., 0:1]*s.u + p[..., 1:2]*s.v + p[..., 2:3]*s.n
    def at(s, u=0, v=0, n=0, rot=0, tilt=0, yaw=0):
        """Moved copy; rot about n, tilt about u, yaw about v (degrees)."""
        o = s.o + u*s.u + v*s.v + n*s.n; U, V, N = s.u, s.v, s.n
        def r(a, b, d): c, k = math.cos(math.radians(d)), math.sin(math.radians(d)); return c*a+k*b, c*b-k*a
        if rot: U, V = r(U, V, rot)
        if tilt: V, N = r(V, N, tilt)
        if yaw: N, U = r(N, U, yaw)
        return Frame(o, U, V, N)
    def local(s, x, y, z):
        d = (x-s.o[0], y-s.o[1], z-s.o[2])
        return tuple((d[0]*float(a[0])+d[1]*float(a[1])+d[2]*float(a[2])) for a in (s.u, s.v, s.n))

# ---------------------------------------------------------------- mesh pieces
class Piece:
    def __init__(s, v, f, mat, nrm=None, dens=1.0, angle=40, uv=None):
        s.v = np.asarray(v, float); s.f = [tuple(int(i) for i in q) for q in f]
        s.mat = [mat]*len(s.f) if isinstance(mat, str) else list(mat)
        s.nrm = nrm; s.dens = dens; s.angle = angle; s.uv = uv   # uv: per vertex
    def mirrored(s):
        v = s.v.copy(); v[:, 1] *= -1
        n = None
        if s.nrm is not None: n = s.nrm.copy(); n[:, 1] *= -1
        return Piece(v, [q[::-1] for q in s.f], s.mat, n, s.dens, s.angle, s.uv)
    def moved(s, d):
        return Piece(s.v+np.asarray(d, float), s.f, s.mat, s.nrm, s.dens, s.angle, s.uv)
    def corner_normals(s):
        if s.nrm is not None:
            return [s.nrm[i] for q in s.f for i in q]
        fn = []
        for q in s.f:
            p = s.v[list(q)]; n = np.zeros(3)
            for i in range(1, len(q)-1): n += np.cross(p[i]-p[0], p[i+1]-p[0])
            fn.append(n)
        area = [np.linalg.norm(n) for n in fn]
        un = [n/a if a > 1e-14 else np.array([0, 0, 1.]) for n, a in zip(fn, area)]
        by = {}
        for k, q in enumerate(s.f):
            for i in q: by.setdefault(i, []).append(k)
        c = math.cos(math.radians(s.angle)); out = []
        for k, q in enumerate(s.f):
            for i in q:
                t = np.zeros(3)
                for j in by[i]:
                    if un[j] @ un[k] >= c: t = t + fn[j]
                l = np.linalg.norm(t); out.append(t/l if l > 1e-14 else un[k])
        return out

def rr(w, h, r, seg=4):
    """Rounded rectangle, counter clockwise seen from +n."""
    r = min(r, w/2-1e-5, h/2-1e-5); out = []
    for cx, cy, a0 in ((w/2-r, h/2-r, 0), (-w/2+r, h/2-r, 90), (-w/2+r, -h/2+r, 180), (w/2-r, -h/2+r, 270)):
        for i in range(seg+1):
            a = math.radians(a0+90*i/seg); out.append((cx+r*math.cos(a), cy+r*math.sin(a)))
    return np.array(out)
def circ(r, n=24, sy=1.0):
    a = np.arange(n)*2*math.pi/n; return np.stack([r*np.cos(a), sy*r*np.sin(a)], 1)

def stack(fr, rings, mat, cap=True, base=False, dens=1.0, angle=40, capmat=None):
    """rings: list of (points Nx2, n).  Outer/back first, inner/top last."""
    N = len(rings[0][0]); v = []; f = []; m = []
    for p, n in rings:
        nn = np.full((N, 1), n) if np.isscalar(n) else np.asarray(n).reshape(N, 1)
        v.append(np.hstack([p, nn]))
    for k in range(len(rings)-1):
        for i in range(N):
            j = (i+1) % N; f.append((k*N+i, k*N+j, (k+1)*N+j, (k+1)*N+i))
            m.append(mat if isinstance(mat, str) else mat[k])
    last = mat if isinstance(mat, str) else mat[-1]
    if cap: f.append(tuple((len(rings)-1)*N+i for i in range(N))); m.append(capmat or last)
    if base: f.append(tuple(range(N))[::-1]); m.append(last)
    return Piece(fr(np.vstack(v)), f, m, None, dens, angle)

def slab(fr, w, h, t, r=.004, b=.0012, mat='plastic', seg=3, dens=1.0, back=-.002, capmat=None):
    """Button or panel with bevelled edge standing t proud of the frame plane."""
    return stack(fr, [(rr(w, h, r, seg), back), (rr(w, h, r, seg), t-b), (rr(w-b*.6, h-b*.6, r, seg), t-b*.3),
                      (rr(w-2*b, h-2*b, max(r-b, .0005), seg), t)], mat, dens=dens, capmat=capmat)

def box(fr, w, h, d, mat, dens=1.0):
    """Plain box centred on the frame."""
    p = np.array([(x*w/2, y*h/2, z*d/2) for z in (-1, 1) for x, y in ((-1, -1), (1, -1), (1, 1), (-1, 1))])
    f = [(3, 2, 1, 0), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)]
    return Piece(fr(p), f, mat, None, dens, 20)

def quad(fr, w, h, mat, r=0, seg=5):
    p = rr(w, h, r, seg) if r else np.array([(-w/2, -h/2), (w/2, -h/2), (w/2, h/2), (-w/2, h/2)])
    return Piece(fr(np.hstack([p, np.zeros((len(p), 1))])), [tuple(range(len(p)))], mat, uv=p/[w, h]+.5)

def poly(fr, pts, n, mat, dens=1.0):
    p = np.array(pts, float); return Piece(fr(np.hstack([p, np.full((len(p), 1), n)])), [tuple(range(len(p)))], mat, None, dens)

def sweep(path, inward, sec, mat, closed=False, cap=True, dens=1.0, angle=50, scale=None):
    """Sweep closed section sec (Mx2: side, inward) along path. inward: vector or per point vectors."""
    path = np.asarray(path, float); n = len(path); M = len(sec); v = []
    inw = np.broadcast_to(np.asarray(inward, float), (n, 3))
    for i in range(n):
        if closed: t = path[(i+1) % n]-path[i-1]
        else: t = path[min(i+1, n-1)]-path[max(i-1, 0)]
        t = unit(t); I = inw[i]-(inw[i] @ t)*t; I = unit(I); S = np.cross(t, I)
        k = 1 if scale is None else scale[i]
        k = np.broadcast_to(k, 2)
        v.append(path[i]+np.outer(sec[:, 0]*k[0], S)+np.outer(sec[:, 1]*k[1], I))
    f = []
    for i in range(n if closed else n-1):
        a, b = i*M, ((i+1) % n)*M
        for j in range(M):
            k = (j+1) % M; f.append((a+j, b+j, b+k, a+k))
    if cap and not closed: f += [tuple(range(M)), tuple((n-1)*M+j for j in range(M))[::-1]]
    # sec is ccw in (S,I); S x I = -t, hence this order for outward faces
    return Piece(np.vstack(v), f, mat, None, dens, angle)

def bez(pts, n):
    """Catmull-Rom through pts."""
    p = np.asarray(pts, float); p = np.vstack([2*p[0]-p[1], p, 2*p[-1]-p[-2]]); out = []; m = len(p)-3
    for t in np.linspace(0, m, n):
        i = min(int(t), m-1); u = t-i; a, b, c, d = p[i:i+4]
        out.append(.5*((2*b)+(c-a)*u+(2*a-5*b+4*c-d)*u*u+(3*b-a-3*c+d)*u**3))
    return np.array(out)

def surf(fn, nu, nv, mat, flip=False, dens=1.0, angle=60):
    v = [fn(i/nu, j/nv) for j in range(nv+1) for i in range(nu+1)]; f = []
    for j in range(nv):
        for i in range(nu):
            a = j*(nu+1)+i; q = (a, a+1, a+nu+2, a+nu+1); f.append(q[::-1] if flip else q)
    return Piece(v, f, mat, None, dens, angle)

# ---------------------------------------------------------------- signed distances
def smin(a, b, k): h = np.maximum(k-np.abs(a-b), 0)/k; return np.minimum(a, b)-h*h*k*.25
def smax(a, b, k): return -smin(-a, -b, k)
def sstep(a, b, x): t = np.clip((x-a)/(b-a), 0, 1); return t*t*(3-2*t)
def sbox(p, c, h, r=0):
    q = [np.abs(p[i]-c[i])-(h[i]-r) for i in range(3)]
    out = np.sqrt(sum(np.maximum(a, 0)**2 for a in q)); return out+np.minimum(np.maximum(np.maximum(q[0], q[1]), q[2]), 0)-r
def scap(p, a, b, ra, rb):
    """Tapered capsule (cheap round cone)."""
    a = np.asarray(a, float); d = np.asarray(b, float)-a; L = d @ d
    q = [p[i]-a[i] for i in range(3)]; t = np.clip((q[0]*d[0]+q[1]*d[1]+q[2]*d[2])/L, 0, 1).astype(np.float32)
    return np.sqrt(sum((q[i]-t*d[i])**2 for i in range(3)))-(ra+(rb-ra)*t)
def sell(p, c, r):
    k = np.sqrt(sum(((p[i]-c[i])/r[i])**2 for i in range(3))); return (k-1)*min(r)

def nets(fn, lo, hi, h):
    ax = [np.arange(lo[i], hi[i]+h, h, dtype=np.float32) for i in range(3)]
    n = [len(a) for a in ax]; V = np.empty(n, np.float32); step = max(1, int(6e6/(n[1]*n[2])))
    for i in range(0, n[0], step):
        X, Y, Z = np.meshgrid(ax[0][i:i+step], ax[1], ax[2], indexing='ij'); V[i:i+step] = fn(X, Y, Z)
    for a in range(3):                                   # close the volume at its border
        s = [slice(None)]*3
        for e in (0, -1): s[a] = e; V[tuple(s)] = np.maximum(V[tuple(s)], h*.5)
    I = V < 0; c = [m-1 for m in n]
    cnt = sum(I[a:a+c[0], b:b+c[1], d:d+c[2]].astype(np.int8) for a in (0, 1) for b in (0, 1) for d in (0, 1))
    act = (cnt > 0) & (cnt < 8); idx = np.full(c, -1, np.int64); cells = np.argwhere(act); idx[act] = np.arange(len(cells))
    P = np.zeros((len(cells), 3)); W = np.zeros(len(cells))
    for a in range(3):
        o = [b for b in range(3) if b != a]
        for s in (0, 1):
            for t in (0, 1):
                e = np.zeros(3, int); e[o[0]] = s; e[o[1]] = t; q0 = cells+e; q1 = q0.copy(); q1[:, a] += 1
                v0 = V[tuple(q0.T)]; v1 = V[tuple(q1.T)]; m = (v0 < 0) != (v1 < 0)
                u = np.where(m, v0/np.where(m, v0-v1, 1), 0); pt = q0.astype(float); pt[:, a] += u
                P[m] += pt[m]; W[m] += 1
    P = P/W[:, None]*h+np.array([a[0] for a in ax]); F = []
    for a in range(3):
        b, d = (a+1) % 3, (a+2) % 3
        s0 = [slice(None)]*3; s1 = [slice(None)]*3; s0[a] = slice(0, -1); s1[a] = slice(1, None)
        A, B = I[tuple(s0)], I[tuple(s1)]; E = np.argwhere(A != B)
        E = E[(E[:, b] > 0) & (E[:, d] > 0) & (E[:, b] < n[b]-1) & (E[:, d] < n[d]-1)]
        ins = A[tuple(E.T)]; eb = np.zeros(3, int); eb[b] = 1; ed = np.zeros(3, int); ed[d] = 1
        q = np.stack([idx[tuple((E-eb-ed).T)], idx[tuple((E-ed).T)], idx[tuple(E.T)], idx[tuple((E-eb).T)]], 1)
        q[~ins] = q[~ins][:, ::-1]; F.append(q)
    return P, np.vstack(F)

def sdf_piece(fn, lo, hi, h, tris, mat, dens=1.0, matfn=None, keep=None, project=True):
    """Mesh a distance function, decimate, and give exact normals from its gradient."""
    P, F = nets(fn, lo, hi, h)
    me = bpy.data.meshes.new('t'); me.from_pydata(P.tolist(), [], F.tolist()); ob = bpy.data.objects.new('t', me)
    bpy.context.scene.collection.objects.link(ob)
    if tris < len(F)*2:
        m = ob.modifiers.new('d', 'DECIMATE'); m.ratio = tris/(len(F)*2); m.use_collapse_triangulate = True
        bpy.context.view_layer.update(); e = ob.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh()
        P = np.empty(len(e.vertices)*3); e.vertices.foreach_get('co', P); P = P.reshape(-1, 3); F = [tuple(p.vertices) for p in e.polygons]
    bpy.data.objects.remove(ob); bpy.data.meshes.remove(me)
    def ev(p): return fn(*[p[:, i].copy() for i in range(3)]).astype(float)
    def grad(p, e):
        g = np.stack([ev(p+np.eye(3)[i]*e)-ev(p-np.eye(3)[i]*e) for i in range(3)], 1)/(2*e)
        return g
    if project:
        for _ in range(2):
            g = grad(P, h*.5); d = np.clip(ev(P), -h, h); P = P-(d/np.maximum((g*g).sum(1), .2))[:, None]*g
    g = grad(P, h*.6); N = g/np.maximum(np.linalg.norm(g, axis=1), 1e-9)[:, None]
    # guard against normals that disagree with the faces
    F = [tuple(q) for q in F]
    if keep is not None:
        cen = np.array([P[list(q)].mean(0) for q in F]); k = keep(cen); F = [q for q, o in zip(F, k) if o]
    m = mat
    if matfn is not None:
        cen = np.array([P[list(q)].mean(0) for q in F]); nn = np.array([N[list(q)].mean(0) for q in F]); m = matfn(cen, nn)
    used = sorted({i for q in F for i in q}); mp = {o: i for i, o in enumerate(used)}
    return Piece(P[used], [tuple(mp[i] for i in q) for q in F], m, N[used], dens)

# ---------------------------------------------------------------- objects
def build_object(name, pieces, atlas, origin=(0, 0, 0), parent=None, kind='baked', extras=None):
    origin = np.asarray(origin, float); V = []; F = []; M = []; N = []; D = []; UV = []; b = 0
    for p in pieces:
        V.append(p.v-origin); F += [tuple(i+b for i in q) for q in p.f]; M += p.mat; N += p.corner_normals()
        D += [p.dens]*len(p.f); b += len(p.v)
        if p.uv is not None: UV += [tuple(p.uv[i]) for q in p.f for i in q]
    me = bpy.data.meshes.new(name); me.from_pydata(np.vstack(V).tolist(), [], F)
    names = sorted(set(M))
    for m in names: me.materials.append(material(m))
    me.polygons.foreach_set('material_index', [names.index(m) for m in M]); me.polygons.foreach_set('use_smooth', [True]*len(F))
    me.normals_split_custom_set([tuple(n) for n in N])
    if len(UV) == len(me.loops):
        me.uv_layers.new(name='UVMap').data.foreach_set('uv', np.array(UV, np.float32).ravel())
    else:
        me.uv_layers.new(name='UVMap')
    at = me.attributes.new('dens', 'FLOAT', 'FACE'); at.data.foreach_set('value', np.array(D, np.float32))
    ob = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(ob)
    par = np.zeros(3)
    if parent is not None: ob.parent = parent; par = np.array(parent['wpos'])
    ob.location = origin-par; ob['wpos'] = [float(x) for x in origin]; ob['atlas'] = atlas or ''; ob['kind'] = kind; ob.shadow_terminator_geometry_offset = .1; ob.shadow_terminator_shading_offset = 0
    for k, v in (extras or {}).items(): ob[k] = v
    return ob

def empty(name, origin, parent=None):
    ob = bpy.data.objects.new(name, None); bpy.context.scene.collection.objects.link(ob); par = np.zeros(3)
    if parent is not None: ob.parent = parent; par = np.array(parent['wpos'])
    ob.location = np.asarray(origin, float)-par; ob['wpos'] = [float(x) for x in origin]; ob['atlas'] = ''; return ob

def cull_hidden(obs, blockers, eyes):
    """Drop faces that no eye position can see; the full copy stays as a light blocker."""
    vs = []; fs = []; b = 0; bpy.context.view_layer.update()
    for o in blockers:
        me = o.data; mw = o.matrix_world; vs += [mw @ v.co for v in me.vertices]; fs += [[i+b for i in p.vertices] for p in me.polygons]; b += len(me.vertices)
    tree = BVHTree.FromPolygons(vs, fs, epsilon=0); tot = 0
    for o in obs:
        full = o.copy(); full.data = o.data.copy(); full.name = 'block_'+o.name; full['atlas'] = 'block'
        import bmesh
        bm = bmesh.new(); bm.from_mesh(o.data); mw = o.matrix_world; dead = []
        nl = None
        for f in bm.faces:
            c = f.calc_center_median(); n = f.normal; pts = [c]+[c.lerp(v.co, .85) for v in f.verts]; ok = False
            for e in eyes:
                if n.dot(e-(mw @ c)) <= -.02*0: continue
                for p in pts:
                    w = mw @ p+n*.0006; d = e-w; L = d.length
                    if tree.ray_cast(w, d/L, L-.005)[0] is None: ok = True; break
                if ok: break
            if not ok: dead.append(f.index)
        me = o.data; keep = np.ones(len(me.polygons), bool); keep[dead] = False
        bm.faces.ensure_lookup_table(); near = {g.index for f in bm.faces if keep[f.index] for v in f.verts for g in v.link_faces}   # one more ring, so that no gap opens at the border
        keep[list(near)] = True; bm.free(); tot += int((~keep).sum())
        rebuild(o, keep); rebuild(full, ~keep); bpy.context.scene.collection.objects.link(full)
    print('culled', tot)

def rebuild(o, keep):
    """New mesh with only the faces in keep, custom normals preserved."""
    me = o.data; P = [v.co[:] for v in me.vertices]; nrm = [tuple(c.vector) for c in me.corner_normals]
    F = []; N = []; mi = []; D = []; at = me.attributes['dens'].data
    for p in me.polygons:
        if keep[p.index]:
            F.append(tuple(p.vertices)); N += [nrm[i] for i in p.loop_indices]; mi.append(p.material_index); D.append(at[p.index].value)
    used = sorted({i for f in F for i in f}); mp = {a: i for i, a in enumerate(used)}
    m2 = bpy.data.meshes.new(o.name); m2.from_pydata([P[i] for i in used], [], [tuple(mp[i] for i in f) for f in F])
    for m in me.materials: m2.materials.append(m)
    m2.polygons.foreach_set('material_index', mi); m2.polygons.foreach_set('use_smooth', [True]*len(F)); m2.normals_split_custom_set(N)
    m2.uv_layers.new(name='UVMap'); a = m2.attributes.new('dens', 'FLOAT', 'FACE'); a.data.foreach_set('value', D); o.data = m2

# ---------------------------------------------------------------- materials
S = lambda r, g, b: tuple(((c/255+.055)/1.055)**2.4 if c > 10 else c/255/12.92 for c in (r, g, b))
MATS = {  # colour, roughness, grain kind, grain strength, metallic, specular
    'pad':     (S(62, 65, 70), .52, 'leather', 1.0, 0, .45),
    'plastic': (S(56, 58, 63), .55, 'grain', .8, 0, .42),
    'plasticd': (S(44, 46, 50), .5, 'grain', .7, 0, .4),
    'black':   (S(24, 25, 27), .45, '', 0, 0, .4),
    'void':    (S(8, 8, 9), .8, '', 0, 0, .1),
    'gloss':   (S(14, 15, 18), .12, '', 0, 0, .5),
    'button':  (S(38, 40, 44), .4, '', 0, 0, .45),
    'satin':   (S(188, 192, 198), .32, '', 0, 1, .5),
    'chrome':  (S(225, 228, 232), .12, '', 0, 1, .5),
    'steel':   (S(200, 202, 206), .3, 'brushed', 1.0, 1, .5),
    'leather': (S(43, 44, 47), .46, 'leather', .6, 0, .42),
    'horn':    (S(46, 47, 51), .5, 'leather', 1.0, 0, .45),
    'stitch':  (S(150, 152, 156), .7, '', 0, 0, .3),
    'rubber':  (S(28, 28, 30), .65, '', 0, 0, .35),
    'trim':    (S(176, 175, 171), .65, 'grain', .45, 0, .35),
    'liner':   (S(186, 185, 181), .95, 'fabric', .4, 0, .1),
    'seat':    (S(48, 49, 52), .92, 'fabric', 1.0, 0, .15),
    'seatside': (S(36, 37, 40), .7, 'leather', .8, 0, .3),
    'carpet':  (S(38, 39, 42), 1.0, 'fabric', 1.2, 0, .05),
    'red':     (S(214, 30, 28), .35, '', 0, 0, .5),
    'white':   (S(225, 228, 232), .5, '', 0, 0, .4),
    'mark':    (S(188, 194, 202), .6, '', 0, 0, .3),
    'blue':    (S(60, 130, 220), .5, '', 0, 0, .3),
    'skin':    (S(98, 60, 42), .50, 'skin', .8, 0, .38),
    'nail':    (S(150, 100, 82), .28, '', 0, 0, .5),
    'nailtip': (S(196, 172, 156), .3, '', 0, 0, .5),
    'glove':   (S(34, 35, 38), .55, 'leather', .8, 0, .4),
    'blue_':   (S(24, 62, 158), .22, '', 0, 0, .5),
    'red_':    (S(150, 18, 20), .22, '', 0, 0, .5),
    'yellow':  (S(230, 180, 40), .4, '', 0, 0, .4),
    'sleeve':  (S(24, 34, 62), .9, 'cloth', 1.0, 0, .15),
    'paint':   (S(38, 84, 168), .3, '', 0, 0, .5),
    'mirror':  (S(230, 235, 240), .02, '', 0, 1, .5),
    'screen':  (S(5, 7, 12), .1, '', 0, 0, .5),
    'face':    (S(6, 6, 8), .3, '', 0, 0, .4),
    'glass':   (S(200, 220, 230), .02, '', 0, 0, .5),
}
KEY = unit([.55, .30, .78])

def material(name):
    if name in bpy.data.materials: return bpy.data.materials[name]
    col, rough, grain, gs, metal, spec = MATS[name]
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; nt.nodes.clear(); N = nt.nodes.new; L = nt.links.new
    out = N('ShaderNodeOutputMaterial'); out.name = 'OUT'; b = N('ShaderNodeBsdfPrincipled'); b.name = 'BSDF'
    b.inputs['Base Color'].default_value = (*col, 1); b.inputs['Roughness'].default_value = rough; b.inputs['Metallic'].default_value = metal
    b.inputs['Specular IOR Level'].default_value = spec; L(b.outputs[0], out.inputs[0])
    tc = N('ShaderNodeTexCoord'); em = N('ShaderNodeEmission'); em.name = 'DETAIL'
    def math_(op, a, c=None, d=None):
        n = N('ShaderNodeMath'); n.operation = op
        for i, x in enumerate((a, c, d)):
            if x is None: continue
            if hasattr(x, 'links'): L(x, n.inputs[i])
            else: n.inputs[i].default_value = x
        return n.outputs[0]
    def noise(scale, det=2, vecin=None):
        n = N('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = scale; n.inputs['Detail'].default_value = det
        L(vecin or tc.outputs['Object'], n.inputs['Vector']); return n.outputs[0]
    h = None; dist = .0004
    if grain == 'leather':
        warp = N('ShaderNodeVectorMath'); warp.operation = 'ADD'; nz = N('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value = 160
        sc = N('ShaderNodeVectorMath'); sc.operation = 'SCALE'; sc.inputs['Scale'].default_value = .0028; L(tc.outputs['Object'], nz.inputs['Vector'])
        L(nz.outputs[1], sc.inputs[0]); L(tc.outputs['Object'], warp.inputs[0]); L(sc.outputs[0], warp.inputs[1])
        vo = N('ShaderNodeTexVoronoi'); vo.feature = 'DISTANCE_TO_EDGE'; vo.inputs['Scale'].default_value = 400; L(warp.outputs[0], vo.inputs['Vector'])
        r = N('ShaderNodeMapRange'); r.interpolation_type = 'SMOOTHSTEP'; r.inputs['From Max'].default_value = .28; L(vo.outputs[0], r.inputs[0])
        h = math_('ADD', r.outputs[0], math_('MULTIPLY', noise(700, 1), .35)); dist = .0006
    elif grain == 'grain':
        h = math_('MULTIPLY', noise(520, 2), 1.4); dist = .0007
    elif grain in ('fabric', 'cloth'):
        sp = N('ShaderNodeSeparateXYZ'); L(tc.outputs['Object'], sp.inputs[0]); f = 1500 if grain == 'cloth' else 1050
        s1 = math_('SINE', math_('MULTIPLY', math_('ADD', sp.outputs[0], sp.outputs[2]), f)); s2 = math_('SINE', math_('MULTIPLY', math_('ADD', sp.outputs[1], math_('MULTIPLY', sp.outputs[2], .6)), f))
        h = math_('ADD', math_('MULTIPLY', math_('MULTIPLY', s1, s2), .3), noise(400, 2)); dist = .0006
    elif grain == 'brushed':
        mp = N('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (900, 25, 900); L(tc.outputs['Object'], mp.inputs[0]); h = noise(1, 3, mp.outputs[0]); dist = .00025
    elif grain == 'skin':
        vo = N('ShaderNodeTexVoronoi'); vo.feature = 'DISTANCE_TO_EDGE'; vo.inputs['Scale'].default_value = 1000; L(tc.outputs['Object'], vo.inputs['Vector'])
        r = N('ShaderNodeMapRange'); r.inputs['From Max'].default_value = .2; L(vo.outputs[0], r.inputs[0]); h = math_('ADD', math_('MULTIPLY', r.outputs[0], .22), noise(330, 4)); dist = .00045
    mott = math_('ADD', math_('MULTIPLY', noise(9, 4), .22), .89)
    if h is not None:
        bu = N('ShaderNodeBump'); bu.name = 'BUMP'; bu.inputs['Strength'].default_value = gs*.55; bu['s'] = gs*.55; bu.inputs['Distance'].default_value = dist; L(h, bu.inputs['Height']); L(bu.outputs[0], b.inputs['Normal'])
        ge = N('ShaderNodeNewGeometry')
        def dot(a):
            d = N('ShaderNodeVectorMath'); d.operation = 'DOT_PRODUCT'; L(a, d.inputs[0]); d.inputs[1].default_value = KEY; return d.outputs['Value']
        dd = math_('SUBTRACT', dot(bu.outputs[0]), dot(ge.outputs['Normal']))
        v = math_('ADD', math_('MULTIPLY', dd, .5), .5)
        L(math_('MULTIPLY', v, mott), em.inputs[0])
    else:
        L(math_('MULTIPLY', .5, mott), em.inputs[0])
    if name == 'skin':     # darker knuckles and creases are stored as a colour attribute
        at = N('ShaderNodeAttribute'); at.attribute_name = 'tint'; mx = N('ShaderNodeMix'); mx.data_type = 'RGBA'; mx.blend_type = 'MULTIPLY'; mx.inputs[0].default_value = 1
        mx.inputs[6].default_value = (*col, 1); L(at.outputs[0], mx.inputs[7]); L(mx.outputs[2], b.inputs['Base Color'])
        b.inputs['Subsurface Weight'].default_value = .12; b.inputs['Subsurface Radius'].default_value = (.008, .003, .0015); b.inputs['Subsurface Scale'].default_value = .5
    m['src'] = 1
    return m

def mode(which):
    """full: real bump; smooth: no bump (light bake); detail: grain factor as emission."""
    for m in bpy.data.materials:
        if 'src' not in m: continue
        nt = m.node_tree; n = nt.nodes; bu = n.get('BUMP')
        if bu: bu.inputs['Strength'].default_value = 0 if which == 'smooth' else bu['s']
        nt.links.new(n['DETAIL' if which == 'detail' else 'BSDF'].outputs[0], n['OUT'].inputs[0])

# ---------------------------------------------------------------- unwrap and bake
def unwrap(obs, margin, view=True):
    from bpy_extras import mesh_utils
    bpy.ops.object.select_all(action='DESELECT')
    for o in obs: o.select_set(True)
    bpy.context.view_layer.objects.active = obs[0]
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT')
    bpy.ops.uv.smart_project(angle_limit=math.radians(58), island_margin=0, area_weight=.3, correct_aspect=False, scale_to_bounds=False)
    bpy.ops.uv.select_all(action='SELECT'); bpy.ops.uv.average_islands_scale(); bpy.ops.object.mode_set(mode='OBJECT')
    for o in obs:
        me = o.data; uv = me.uv_layers[0].data; at = me.attributes['dens'].data; mw = o.matrix_world
        for isl in mesh_utils.mesh_linked_uv_islands(me):
            A = 0; W = 0
            for i in isl:
                p = me.polygons[i]; w = np.array(mw @ p.center); d = EYE-w; l = max(np.linalg.norm(d), .35)
                c = abs(np.dot(np.array(p.normal), d/l)) if view else 1
                k = at[i].value*((.4+.6*c)*.7/l if view else 1); A += p.area; W += p.area*k
            k = W/max(A, 1e-12)
            for i in isl:
                for j in me.polygons[i].loop_indices: uv[j].uv = uv[j].uv*k
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.select_all(action='SELECT')
    bpy.ops.uv.pack_islands(margin=margin, rotate=True, scale=True, margin_method='FRACTION', shape_method='CONCAVE')
    bpy.ops.object.mode_set(mode='OBJECT')

def bake(obs, size, spp, kind='COMBINED', margin=0):
    im = bpy.data.images.new('bake', size, size, float_buffer=True, alpha=False); im.colorspace_settings.name = 'Non-Color'
    mats = {m for o in obs for m in o.data.materials}
    for m in mats:
        n = m.node_tree.nodes.new('ShaderNodeTexImage'); n.name = 'BAKE'; n.image = im; m.node_tree.nodes.active = n
    bpy.ops.object.select_all(action='DESELECT')
    for o in obs: o.select_set(True)
    bpy.context.view_layer.objects.active = obs[0]; s = bpy.context.scene; s.render.engine = 'CYCLES'; s.cycles.samples = spp
    s.render.bake.view_from = 'ACTIVE_CAMERA'; s.render.bake.margin = margin; s.render.bake.margin_type = 'EXTEND'; s.render.bake.use_clear = True
    bpy.ops.object.bake(type=kind)
    a = np.empty(size*size*4, np.float32); im.pixels.foreach_get(a)
    for m in mats: m.node_tree.nodes.remove(m.node_tree.nodes['BAKE'])
    bpy.data.images.remove(im); return a.reshape(size, size, 4)[..., :3].copy()

def spread(a, mask, n=14):
    """Grow the baked islands outwards.  Done here because Blender's own margin of one
    object would paint over the islands of the next."""
    a = a.copy(); m = mask.copy()
    for _ in range(n):
        s = np.zeros_like(a); w = np.zeros(m.shape, np.float32)
        for dy, dx in ((0, 1), (0, -1), (1, 0), (-1, 0), (1, 1), (1, -1), (-1, 1), (-1, -1)):
            k = np.roll(m, (dy, dx), (0, 1)); s += np.roll(a, (dy, dx), (0, 1))*k[..., None]; w += k
        g = (w > 0) & ~m; a[g] = s[g]/w[g][:, None]; m |= g
    a[~m] = a[mask].mean(0); return a

def denoise(a):
    """Open Image Denoise by way of Cycles: the picture is shown on a plane, one sample, denoiser on.
    (The compositor needs a graphics driver, which a headless machine does not have.)"""
    h, w = a.shape[:2]; im = bpy.data.images.new('dn', w, h, float_buffer=True); im.colorspace_settings.name = 'Non-Color'
    im.pixels.foreach_set(np.dstack([a, np.ones((h, w), np.float32)]).astype(np.float32).ravel()); im.update()
    sc = bpy.data.scenes.new('dn'); me = bpy.data.meshes.new('dn'); me.from_pydata([(-.5, -.5, 0), (.5, -.5, 0), (.5, .5, 0), (-.5, .5, 0)], [], [(0, 1, 2, 3)])
    me.uv_layers.new(name='UVMap').data.foreach_set('uv', [0, 0, 1, 0, 1, 1, 0, 1]); m = bpy.data.materials.new('dn'); m.use_nodes = True; nt = m.node_tree; nt.nodes.clear()
    t = nt.nodes.new('ShaderNodeTexImage'); t.image = im; t.interpolation = 'Closest'; e = nt.nodes.new('ShaderNodeEmission'); o = nt.nodes.new('ShaderNodeOutputMaterial'); nt.links.new(t.outputs[0], e.inputs[0]); nt.links.new(e.outputs[0], o.inputs[0]); me.materials.append(m)
    ob = bpy.data.objects.new('dn', me); sc.collection.objects.link(ob); cd = bpy.data.cameras.new('dn'); cd.type = 'ORTHO'; cd.ortho_scale = 1; cam = bpy.data.objects.new('dncam', cd); cam.location = (0, 0, 1); sc.collection.objects.link(cam); sc.camera = cam
    r = sc.render; r.engine = 'CYCLES'; r.threads_mode = 'FIXED'; r.threads = 2; r.resolution_x = w; r.resolution_y = h; r.resolution_percentage = 100; r.image_settings.file_format = 'OPEN_EXR'; r.image_settings.color_depth = '32'; r.image_settings.color_mode = 'RGB'; r.filepath = '/tmp/cockpit_dn.exr'
    c = sc.cycles; c.samples = 1; c.use_adaptive_sampling = False; c.use_denoising = True; c.denoiser = 'OPENIMAGEDENOISE'; c.denoising_input_passes = 'RGB'; c.pixel_filter_type = 'BOX'; c.filter_width = .01; sc.view_settings.view_transform = 'Raw'
    bpy.ops.render.render(write_still=True, scene=sc.name)
    x = bpy.data.images.load('/tmp/cockpit_dn.exr', check_existing=False); x.colorspace_settings.name = 'Non-Color'; q = np.empty(w*h*4, np.float32); x.pixels.foreach_get(q)
    bpy.data.images.remove(x); bpy.data.images.remove(im); bpy.data.scenes.remove(sc); return q.reshape(h, w, 4)[..., :3].copy()

def srgb(x): x = np.clip(x, 0, 1); return np.where(x <= .0031308, x*12.92, 1.055*x**(1/2.4)-.055)
def tone(x, ev):
    x = x*ev; t = .55; return np.where(x > t, t+(1-t)*(1-np.exp(-(x-t)/(1-t))), x)
