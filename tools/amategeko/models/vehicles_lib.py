"""Modelling kit for the vehicles of the driving simulator (Blender as a Python module).
Work space: X forward, Y left, Z up, metres. Files: glTF x forward, y up, z right."""
import bpy, bmesh, numpy as np, math, json, struct, os, time
from mathutils import Vector
from mathutils.bvhtree import BVHTree
from mathutils.geometry import delaunay_2d_cdt

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.normpath(os.path.join(HERE, '../../../amategeko/assets/models'))
WORK = '/work/vehicles'
V3 = lambda *a: np.array(a, float)
rad = math.radians

# ---------------------------------------------------------------- materials
MATS = {
    'paint':  dict(kind='paint', color=(.55, .57, .60), rough=.32, coat=1),
    'paint2': dict(kind='paint', color=(.55, .57, .60), rough=.32, coat=1),   # small painted parts: light in the vertex colours
    'black':  dict(kind='lit', color=(.022, .023, .025), rough=.55),
    'gloss':  dict(kind='lit', color=(.008, .009, .011), rough=.12),
    'rubber': dict(kind='lit', color=(.016, .016, .017), rough=.85),
    'under':  dict(kind='lit', color=(.012, .012, .013), rough=.95),
    'plastic':dict(kind='lit', color=(.045, .047, .05), rough=.6),
    'grey':   dict(kind='lit', color=(.16, .165, .17), rough=.6),
    'cloth':  dict(kind='lit', color=(.07, .075, .085), rough=.95),
    'cream':  dict(kind='lit', color=(.42, .40, .36), rough=.9),
    'alloy':  dict(kind='lit', color=(.50, .515, .53), rough=.32, metal=.75),
    'steel':  dict(kind='lit', color=(.30, .31, .32), rough=.45, metal=.6),
    'chrome': dict(kind='chrome', color=(.82, .84, .86), rough=.07, metal=1),
    'glass':  dict(kind='glass', color=(.035, .05, .052), rough=.02, alpha=.46),
    'clear':  dict(kind='glass', color=(.80, .84, .86), rough=.02, alpha=.05),
    'head':   dict(kind='lamp', lamp='head', color=(.88, .90, .92), rough=.12),
    'tail':   dict(kind='lamp', lamp='tail', color=(.34, .005, .008), rough=.3),
    'left':   dict(kind='lamp', lamp='left', color=(.80, .28, .02), rough=.18),
    'right':  dict(kind='lamp', lamp='right', color=(.80, .28, .02), rough=.18),
    'reverse':dict(kind='lamp', lamp='reverse', color=(.80, .81, .82), rough=.18),
    'fog':    dict(kind='lamp', lamp='fog', color=(.80, .82, .84), rough=.15),
    'plate_f':dict(kind='lit', color=(.78, .78, .75), rough=.45),
    'plate_r':dict(kind='lit', color=(.78, .52, .03), rough=.45),
    'vest':   dict(kind='lit', color=(.55, .80, .03), rough=.8),
    'strip':  dict(kind='lit', color=(.70, .72, .74), rough=.35),
    'jeans':  dict(kind='lit', color=(.018, .019, .024), rough=.95),
    'jacket': dict(kind='lit', color=(.030, .036, .055), rough=.85),
    'glove':  dict(kind='lit', color=(.030, .030, .033), rough=.7),
    'helmet': dict(kind='lit', color=(.72, .73, .74), rough=.18),
    'visor':  dict(kind='lit', color=(.012, .014, .018), rough=.04),
    'boot':   dict(kind='lit', color=(.030, .024, .020), rough=.6),
    'face':   dict(kind='face', color=(.02, .02, .022), rough=.35),
    'cluster':dict(kind='face', color=(.02, .02, .022), rough=.35),
    'screen': dict(kind='screen', color=(.02, .03, .05), rough=.2),
    'mirror': dict(kind='mirror', color=(.55, .62, .68), rough=.03, metal=1),
    'tyre':   dict(kind='lit', color=(1, 1, 1), rough=.88, map='veh-detail.webp'),
    'mesh':   dict(kind='lit', color=(1, 1, 1), rough=.6, map='veh-detail.webp'),
}

# ---------------------------------------------------------------- geometry
def unit(a):
    a = np.asarray(a, float); n = np.linalg.norm(a, axis=-1, keepdims=True); return a / np.maximum(n, 1e-12)

def smooth_normals(V, F, angle):
    fn = np.cross(V[F[:, 1]] - V[F[:, 0]], V[F[:, 2]] - V[F[:, 0]])
    un = unit(fn); cs = math.cos(rad(angle)); N = np.zeros((len(F), 3, 3))
    at = [[] for _ in range(len(V))]
    for i, f in enumerate(F):
        for k in range(3): at[f[k]].append((i, k))
    for lst in at:
        if not lst: continue
        ids = np.array([a for a, _ in lst]); u = un[ids]; w = fn[ids]
        m = (u @ u.T) > cs
        r = m.astype(float) @ w
        for j, (i, k) in enumerate(lst): N[i, k] = r[j]
    bad = np.linalg.norm(N, axis=2) < 1e-14
    N[bad] = np.repeat(un[:, None], 3, 1)[bad]
    return unit(N)

class Geo:
    """Triangles with one material and one node."""
    def __init__(s, V, F, mat='black', angle=38, N=None, uv=None, node='body'):
        s.V = np.asarray(V, float).reshape(-1, 3); T = []; Tu = []
        for q, f in enumerate(F):
            for i in range(1, len(f) - 1):
                T.append((f[0], f[i], f[i + 1]))
                if uv is not None: Tu.append((uv[q][0], uv[q][i], uv[q][i + 1]))
        s.F = np.asarray(T, int).reshape(-1, 3)
        s.uv = np.asarray(Tu, float) if uv is not None else np.zeros((len(s.F), 3, 2))
        a = np.linalg.norm(np.cross(s.V[s.F[:, 1]] - s.V[s.F[:, 0]], s.V[s.F[:, 2]] - s.V[s.F[:, 0]]), axis=1)
        ok = a > 1e-12
        s.F = s.F[ok]; s.uv = s.uv[ok]
        s.N = smooth_normals(s.V, s.F, angle) if N is None else np.asarray(N, float)
        if N is not None and s.N.ndim == 2: s.N = s.N[s.F]
        s.mat = mat; s.node = node
    def copy(s):
        g = object.__new__(Geo); g.__dict__ = dict(s.__dict__)
        g.V = s.V.copy(); g.F = s.F.copy(); g.N = s.N.copy(); g.uv = s.uv.copy(); return g
    def xf(s, M, t=(0, 0, 0)):
        M = np.asarray(M, float); s.V = s.V @ M.T + np.asarray(t, float)
        s.N = unit(s.N @ np.linalg.inv(M))
        if np.linalg.det(M) < 0: s.F = s.F[:, ::-1]; s.N = s.N[:, ::-1]; s.uv = s.uv[:, ::-1]
        return s
    def move(s, *t): s.V = s.V + np.array(t, float); return s
    def rot(s, axis, deg, about=(0, 0, 0)):
        R = rotm(axis, deg); c = np.asarray(about, float); return s.xf(R, c - R @ c)
    def mirrored(s):
        g = s.copy().xf(np.diag([1, -1, 1.])); g.mat = {'left': 'right', 'right': 'left'}.get(s.mat, s.mat)
        if s.node.endswith('l') and s.node.startswith('wheel_'): g.node = s.node[:-1] + 'r'
        if s.node.endswith('_left'): g.node = s.node[:-4] + 'right'
        if s.mat in ('mirror',): g.uv = g.uv * [-1, 1] + [1, 0]
        return g
    def on(s, node): s.node = node; return s
    def paint(s, mat): s.mat = mat; return s

def rotm(axis, deg):
    a = {'x': (1, 0, 0), 'y': (0, 1, 0), 'z': (0, 0, 1)}.get(axis, axis) if isinstance(axis, str) else axis
    a = unit(np.array(a, float)); c, s = math.cos(rad(deg)), math.sin(rad(deg)); x, y, z = a
    K = np.array([[0, -z, y], [z, 0, -x], [-y, x, 0]]); return np.eye(3) * c + s * K + (1 - c) * np.outer(a, a)

def both(*gs):
    r = []
    for g in gs:
        if isinstance(g, (list, tuple)): r += both(*g)
        else: r += [g, g.mirrored()]
    return r

def sides(l):
    """Mirror the left-hand parts; parts that already cross the middle stay single."""
    r = []
    for g in flat(l): r += [g] if g.V[:, 1].min() < -.006 and g.V[:, 1].max() > .006 else [g, g.mirrored()]
    return r

def flat(l):
    r = []
    for g in l:
        if isinstance(g, (list, tuple)): r += flat(g)
        elif g is not None: r.append(g)
    return r

def box(c, size, r=.0, seg=2, mat='black', angle=35, taper=None):
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1)
    for v in bm.verts:
        v.co = Vector((v.co.x * size[0], v.co.y * size[1], v.co.z * size[2]))
        if taper is not None:
            k = taper(v.co); v.co = Vector(k)
    if r > 0: bmesh.ops.bevel(bm, geom=list(bm.edges), offset=min(r, min(size) * .49), segments=seg, profile=.5, affect='EDGES')
    return frombm(bm, mat, angle).move(*c)

def frombm(bm, mat, angle=38):
    bm.verts.index_update()
    V = [v.co[:] for v in bm.verts]; F = [[v.index for v in f.verts] for f in bm.faces]; bm.free()
    return Geo(V, F, mat, angle)

def basis(axis):
    a = unit(np.array(axis, float)); h = V3(0, 0, 1) if abs(a[2]) < .9 else V3(1, 0, 0)
    u = unit(np.cross(h, a)); return u, np.cross(a, u), a

def lathe(profile, c=(0, 0, 0), axis=(0, 1, 0), seg=24, mat='black', angle=38, uv=None, arc=None, squash=None):
    """profile: [(radius, along axis)]; uv(i, j, n, m) -> (u, v)"""
    u, v, a = basis(axis); V = []; F = []; U = []; m = len(profile); full = arc is None
    n = seg if full else seg + 1
    for i in range(n):
        t = 2 * math.pi * i / seg if full else rad(arc[0] + (arc[1] - arc[0]) * i / seg)
        d = u * math.cos(t) + v * math.sin(t)
        for r, h in profile: V.append(np.array(c, float) + d * r + a * h)
    for i in range(seg):
        k = (i + 1) % n
        for j in range(m - 1):
            F.append((i * m + j, k * m + j, k * m + j + 1, i * m + j + 1))
            if uv: U.append((uv(i, j), uv(i + 1, j), uv(i + 1, j + 1), uv(i, j + 1)))
    g = Geo(V, F, mat, 180, None, U if uv else None)
    # weld the poles for normals
    g.N = welded_normals(g, angle); return g

def welded_normals(g, angle):
    k = np.round(g.V, 6); _, inv = np.unique(k, axis=0, return_inverse=True); inv = inv.reshape(-1)
    first = np.zeros(inv.max() + 1, int); first[inv[::-1]] = np.arange(len(inv))[::-1]
    return smooth_normals(g.V[first], inv[g.F], angle)

def cyl(a, b, r, r2=None, seg=12, mat='black', bevel=0, angle=38):
    a = np.array(a, float); b = np.array(b, float); L = np.linalg.norm(b - a); r2 = r if r2 is None else r2
    p = [(0, 0), (r - bevel, 0)] + ([(r, bevel)] if bevel else []) + ([(r2, L - bevel)] if bevel else []) + [(r2 - bevel, L), (0, L)]
    return lathe(p, a, b - a, seg, mat, angle)

def spline(pts, n=6, closed=False):
    """Catmull-Rom through points (any dimension)."""
    P = np.array(pts, float); m = len(P); out = []
    rng = range(m if closed else m - 1)
    for i in rng:
        if closed: a, b, c, d = P[(i - 1) % m], P[i], P[(i + 1) % m], P[(i + 2) % m]
        else: a, b, c, d = P[max(i - 1, 0)], P[i], P[i + 1], P[min(i + 2, m - 1)]
        for k in range(n):
            t = k / n; out.append(.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3))
    if not closed: out.append(P[-1])
    return np.array(out)

def tube(path, r, seg=8, mat='black', closed=False, caps=True, angle=60, sect=None, up=None):
    """Sweep a circle (or a 2D section list) along a path. r: number or list."""
    P = np.array(path, float); n = len(P)
    R = np.full(n, r, float) if np.isscalar(r) else np.interp(np.linspace(0, 1, n), np.linspace(0, 1, len(r)), r)
    T = unit(np.roll(P, -1, 0) - np.roll(P, 1, 0)) if closed else unit(np.vstack([P[1] - P[0], P[2:] - P[:-2], P[-1] - P[-2]]))
    u, _, _ = basis(T[0])
    if up is not None: u = unit(np.cross(np.array(up, float), T[0]))
    V = []; m = seg if sect is None else len(sect)
    for i in range(n):
        if up is not None: u = np.cross(np.array(up, float), T[i])
        u = unit(u - T[i] * (u @ T[i])); w = np.cross(T[i], u)
        for k in range(m):
            if sect is None: a = 2 * math.pi * k / m; x, y = math.cos(a), math.sin(a)
            else: x, y = sect[k]
            V.append(P[i] + (u * x + w * y) * R[i])
    F = []
    for i in range(n if closed else n - 1):
        j = (i + 1) % n
        for k in range(m): l = (k + 1) % m; F.append((i * m + k, i * m + l, j * m + l, j * m + k))
    if caps and not closed: F += [tuple(range(m))[::-1], tuple((n - 1) * m + k for k in range(m))]
    return Geo(V, F, mat, angle)

def loft(secs, mat='black', caps=True, angle=40, closed=True):
    n = len(secs); m = len(secs[0]); V = np.concatenate([np.array(s, float) for s in secs]); F = []
    for i in range(n - 1):
        for k in range(m if closed else m - 1):
            l = (k + 1) % m; F.append((i * m + k, i * m + l, (i + 1) * m + l, (i + 1) * m + k))
    if caps: F += [tuple(range(m))[::-1], tuple((n - 1) * m + k for k in range(m))]
    g = Geo(V, F, mat, angle); return orient(g)

def orient(g):
    """Make a closed mesh point outward (signed volume)."""
    a, b, c = (g.V[g.F[:, k]] for k in range(3))
    if np.einsum('ij,ij->i', a, np.cross(b, c)).sum() < 0: g.F = g.F[:, ::-1]; g.N = -g.N[:, ::-1]; g.uv = g.uv[:, ::-1]
    return g

def rpoly(pts, r=.02, seg=4):
    """Rounded polygon; a point may carry its own radius as third number."""
    P = [np.array(p[:2], float) for p in pts]; Rr = [p[2] if len(p) > 2 else r for p in pts]; n = len(P); out = []
    for i in range(n):
        a, b, c = P[i - 1], P[i], P[(i + 1) % n]; q = Rr[i]
        d1 = a - b; d2 = c - b; l1 = np.linalg.norm(d1); l2 = np.linalg.norm(d2); d1 /= l1; d2 /= l2
        an = math.acos(max(-1, min(1, d1 @ d2)))
        t = min(q / max(math.tan(an / 2), 1e-3), l1 * .48, l2 * .48)
        if t < 1e-4 or an > 3.05: out.append(b); continue
        s, e = b + d1 * t, b + d2 * t
        for k in range(seg + 1): w = k / seg; out.append((1 - w) ** 2 * s + 2 * w * (1 - w) * b + w * w * e)
    return np.array(out)

def ccw(P):
    P = np.array(P, float); x, y = P[:, 0], P[:, 1]
    return P if (x * np.roll(y, -1) - y * np.roll(x, -1)).sum() > 0 else P[::-1]

def offset(P, d):
    """Offset a closed polygon inward by d."""
    P = ccw(P); n = len(P); e = unit(np.roll(P, -1, 0) - P); nr = np.stack([-e[:, 1], e[:, 0]], 1)
    m = unit(nr + np.roll(nr, 1, 0)); k = 1 / np.maximum((m * nr).sum(1), .4); return P + m * (d * k)[:, None]

def tri2(P):
    P = ccw(P); n = len(P)
    r = delaunay_2d_cdt([Vector(p) for p in P], [], [tuple(range(n))], 1, 1e-7, True)
    return np.array([v[:] for v in r[0]]), r[2]

def plate(outline, frame, depth, mat='black', bevel=0, back=False, uvfit=False, seg=1):
    """Flat shape with thickness: frame=(origin,u,v) ; front face at +normal(u x v)."""
    o, u, v = (np.array(q, float) for q in frame); w = np.cross(u, v)
    P = ccw(outline); n = len(P); rings = [(P, 0.)]
    if bevel:
        for k in range(1, seg + 1): a = math.pi / 2 * k / seg; rings.append((offset(P, bevel * (1 - math.cos(a))), bevel * math.sin(a)))
    top = rings[-1][1]; V = []; F = []
    lift = lambda Q, h: [o + u * q[0] + v * q[1] + w * h for q in Q]
    if depth:
        V += lift(P, -depth); base = [n * (i + 1) for i in range(len(rings))]; s0 = 0
    else: base = [n * i for i in range(len(rings))]; s0 = None
    for Q, h in rings: V += lift(Q, h)
    st = ([0] if depth else []) + base
    for a, b in zip(st[:-1], st[1:]):
        for k in range(n): l = (k + 1) % n; F.append((a + k, a + l, b + l, b + k))
    T2, tf = tri2(rings[-1][0]); b0 = len(V); V += lift(T2, top); F += [tuple(b0 + i for i in f) for f in tf]
    if back and depth: b1 = len(V); q, qf = tri2(P); V += lift(q, -depth); F += [tuple(b1 + i for i in f)[::-1] for f in qf]
    g = Geo(V, F, mat, 38); g.N = welded_normals(g, 38)
    if uvfit:
        lo, hi = P.min(0), P.max(0); q = g.V[g.F] - o; g.uv = np.stack([((q @ u) - lo[0]) / (hi[0] - lo[0]), ((q @ v) - lo[1]) / (hi[1] - lo[1])], -1).clip(0, 1)
    return g

def subd(V, F, level, crease=None, limit=True):
    """Catmull-Clark; crease: {(i,j): weight}. Returns V, F (quads), coarse vertices first."""
    me = bpy.data.meshes.new('c'); me.from_pydata([tuple(map(float, v)) for v in V], [], [tuple(map(int, f)) for f in F]); me.update()
    if crease:
        at = me.attributes.new('crease_edge', 'FLOAT', 'EDGE')
        for e in me.edges:
            a, b = e.vertices; w = crease.get((a, b), crease.get((b, a), 0)); at.data[e.index].value = w
    ob = bpy.data.objects.new('c', me); bpy.context.scene.collection.objects.link(ob)
    m = ob.modifiers.new('s', 'SUBSURF'); m.levels = m.render_levels = level; m.use_limit_surface = limit; m.subdivision_type = 'CATMULL_CLARK'
    dg = bpy.context.evaluated_depsgraph_get(); ev = ob.evaluated_get(dg); q = ev.to_mesh()
    A = np.zeros(len(q.vertices) * 3); q.vertices.foreach_get('co', A); A = A.reshape(-1, 3)
    P = [tuple(p.vertices) for p in q.polygons]; ev.to_mesh_clear(); bpy.data.objects.remove(ob); bpy.data.meshes.remove(me)
    return A, P

def fit_cage(V, F, crease=None, it=4, k=.85):
    """Move the cage so that the smooth surface goes (nearly) through the given points."""
    T = np.array(V, float); C = T.copy()
    for _ in range(it):
        A, _f = subd(C, F, 2, crease); C += k * (T - A[:len(T)])
    return C

def blob(V, F, level=2, mat='cloth', crease=None, fit=False):
    if fit: V = fit_cage(V, F, crease)
    A, P = subd(V, F, level, crease); return orient(Geo(A, P, mat, 180))

def softbox(c, size, level=2, mat='cloth', k=.75, shape=None):
    """Cushion: a cube cage with support loops, subdivided."""
    xs = [-.5, -.5 * k, .5 * k, .5]; idx = {}; V = []; F = []
    for i in range(4):
        for j in range(4):
            for l in range(4):
                if i in (0, 3) or j in (0, 3) or l in (0, 3): idx[i, j, l] = len(V); V.append([xs[i] * size[0], xs[j] * size[1], xs[l] * size[2]])
    for a in range(3):
        for b in range(3):
            for e in (0, 3):
                for ax in range(3):
                    q = [(a, b), (a + 1, b), (a + 1, b + 1), (a, b + 1)]; f = []
                    for s, t in q: z = [s, t]; z.insert(ax, e); f.append(idx[tuple(z)])
                    if (e == 0) ^ (ax == 1): f = f[::-1]
                    F.append(f)
    V = np.array(V)
    if shape: V = np.array([shape(*v) for v in V])
    A, P = subd(V, F, level); return orient(Geo(A, P, mat, 180)).move(*c)

def pad(c, size, r=.04, mat='cloth', shape=None, angle=75):
    """Cheap cushion (44 triangles)."""
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1)
    for v in bm.verts: v.co = Vector((v.co.x * size[0], v.co.y * size[1], v.co.z * size[2]))
    bmesh.ops.bevel(bm, geom=list(bm.edges), offset=min(r, min(size) * .45), segments=1, affect='EDGES')
    if shape:
        for v in bm.verts: v.co = Vector(shape(*v.co))
    return frombm(bm, mat, angle).move(*c)

def organic(parts, voxel=.012, smooth=6, tris=2000, mat='cloth', bump=None):
    """Fuse overlapping Geo pieces to one skin, relax, reduce."""
    V = []; F = []; b = 0
    for g in parts:
        k = np.round(g.V, 6); u, inv = np.unique(k, axis=0, return_inverse=True); inv = inv.reshape(-1)
        V.append(u); F.append(inv[g.F] + b); b += len(u)
    V = np.concatenate(V); F = np.concatenate(F); F = F[(F[:, 0] != F[:, 1]) & (F[:, 1] != F[:, 2]) & (F[:, 0] != F[:, 2])]
    me = bpy.data.meshes.new('o'); me.from_pydata(V.tolist(), [], F.tolist()); ob = bpy.data.objects.new('o', me); bpy.context.scene.collection.objects.link(ob)
    m = ob.modifiers.new('r', 'REMESH'); m.mode = 'VOXEL'; m.voxel_size = voxel
    m = ob.modifiers.new('s', 'SMOOTH'); m.factor = .5; m.iterations = smooth
    def ev():
        e = ob.evaluated_get(bpy.context.evaluated_depsgraph_get()); q = e.to_mesh(); q.calc_loop_triangles()
        A = np.array([v.co[:] for v in q.vertices]); T = np.array([t.vertices[:] for t in q.loop_triangles]); e.to_mesh_clear(); return A, T
    A, T = ev()
    if bump is not None:
        N = vnormals(A, T); A = A + N * bump(A)[:, None]
    ob.modifiers.clear(); m2 = bpy.data.meshes.new('o2'); m2.from_pydata(A.tolist(), [], T.tolist()); ob.data = m2
    N = vnormals(A, T); tree = BVHTree.FromPolygons(A.tolist(), T.tolist())
    m = ob.modifiers.new('d', 'DECIMATE'); m.ratio = min(1, tris / len(T)); B, U = ev()
    bpy.data.objects.remove(ob)
    NN = []
    for p in B:
        co, nn, fi, d = tree.find_nearest(p.tolist()); f = T[fi]; w = bary(np.array(co), *A[f]); NN.append(w @ N[f])
    return Geo(B, U, mat, N=unit(np.array(NN)))

def vnormals(V, F):
    fn = np.cross(V[F[:, 1]] - V[F[:, 0]], V[F[:, 2]] - V[F[:, 0]]); N = np.zeros_like(V)
    for k in range(3): np.add.at(N, F[:, k], fn)
    return unit(N)

def weld(g):
    k = np.round(g.V, 6); u, ix, inv = np.unique(k, axis=0, return_index=True, return_inverse=True); inv = inv.reshape(-1); F = inv[g.F]; N = np.zeros_like(u); 
    for q in range(3): np.add.at(N, F[:, q], g.N[:, q])
    return u, F, unit(N)

def bary(p, a, b, c):
    v0, v1, v2 = b - a, c - a, p - a; d00, d01, d11, d20, d21 = v0 @ v0, v0 @ v1, v1 @ v1, v2 @ v0, v2 @ v1
    q = d00 * d11 - d01 * d01
    if abs(q) < 1e-18: return V3(1, 0, 0)
    v = (d11 * d20 - d01 * d21) / q; w = (d00 * d21 - d01 * d20) / q; return np.clip(V3(1 - v - w, v, w), 0, 1)

# ---------------------------------------------------------------- smooth shell that can be cut by outlines
class Shell:
    mindot = .08
    def __init__(s, V, F, crease=None, low=2, high=5, ratio=.6, deform=None, half=True, fit=True):
        C = fit_cage(V, F, crease) if fit else np.array(V, float); s.cage = C
        A, P = subd(C, F, high, crease); T = np.array([(p[0], p[1], p[2]) for p in P] + [(p[0], p[2], p[3]) for p in P])
        if deform: A = deform(A, vnormals(A, T))
        s.A, s.T = A, T; s.AN = vnormals(A, T); s.tree = BVHTree.FromPolygons(A.tolist(), T.tolist())
        B, P = subd(C, F, low, crease)
        if deform: BN = None; B0 = B
        if half:
            keep = [p for p in P if B[list(p), 1].mean() > 1e-6]
        else: keep = P
        used = sorted({i for p in keep for i in p}); mp = {i: k for k, i in enumerate(used)}
        B = B[used]; keep = [[mp[i] for i in p] for p in keep]
        me = bpy.data.meshes.new('d'); me.from_pydata(B.tolist(), [], keep); ob = bpy.data.objects.new('d', me); bpy.context.scene.collection.objects.link(ob)
        if ratio < 1: m = ob.modifiers.new('d', 'DECIMATE'); m.ratio = ratio
        e = ob.evaluated_get(bpy.context.evaluated_depsgraph_get()); q = e.to_mesh(); q.calc_loop_triangles()
        s.V = np.array([v.co[:] for v in q.vertices]); s.F = np.array([t.vertices[:] for t in q.loop_triangles]); e.to_mesh_clear(); bpy.data.objects.remove(ob)
        if half: s.V[np.abs(s.V[:, 1]) < .012, 1] = 0
        s.half = half; s.V = s.snap(s.V); s.tag = np.array(['paint'] * len(s.F), dtype=object)
    def snap(s, V):
        R = np.array([s.tree.find_nearest(p.tolist())[0][:] for p in V])
        if s.half: z = np.abs(V[:, 1]) < 1e-6; R[z, 1] = 0
        return R
    def normals(s, V):
        out = []
        for p in V:
            co, n, fi, d = s.tree.find_nearest(p.tolist()); f = s.T[fi]; out.append(bary(np.array(co), *s.A[f]) @ s.AN[f])
        N = unit(np.array(out).reshape(-1, 3))
        if s.half: z = np.abs(V[:, 1]) < 1e-6; N[z, 1] = 0; N = unit(N)
        return N
    def knife(s, frame, outline, tag=None, only=None, mindot=None, region=None):
        """frame = (u, v) axes, looking against u x v. Splits faces along the outline; inside gets the tag."""
        mindot = s.mindot if mindot is None else mindot; u, v = (np.array(q, float) for q in frame); d = unit(np.cross(u, v))
        fn = unit(np.cross(s.V[s.F[:, 1]] - s.V[s.F[:, 0]], s.V[s.F[:, 2]] - s.V[s.F[:, 0]]))
        Q = np.stack([s.V @ u, s.V @ v], 1); O = np.array(outline, float); lo, hi = O.min(0) - 1e-6, O.max(0) + 1e-6
        t = Q[s.F]; sel = (fn @ d > mindot) & (t.min(1) <= hi).all(1) & (t.max(1) >= lo).all(1)
        if only is not None: sel &= np.isin(s.tag, only)
        if region is not None: sel &= region(s.V[s.F].mean(1))
        ids = np.nonzero(sel)[0]
        if not len(ids): print('knife: nothing', tag); return
        F = s.F[ids]; used, inv = np.unique(F, return_inverse=True); inv = inv.reshape(F.shape); n = len(used); m = len(O)
        pts = [Vector(q) for q in Q[used]] + [Vector(q) for q in O]
        ed = [(n + i, n + (i + 1) % m) for i in range(m)]
        ov, oe, of, iv, ie, iff = delaunay_2d_cdt(pts, ed, [tuple(map(int, f)) for f in inv], 0, 1e-6, True)
        NV = []; vid = []
        for k, p in enumerate(ov):
            src = [i for i in iv[k] if i < n]
            if src: vid.append(used[src[0]]); NV.append(None)
            else: vid.append(-1); NV.append(p)
        nf = []; nt = []; need = {}
        P2 = np.array([p[:] for p in ov])
        for f, o in zip(of, iff):
            if not o: continue
            src = ids[o[0]]; q = P2[list(f)]
            for i in range(1, len(f) - 1):
                tri = (f[0], f[i], f[i + 1]); a, b, c = P2[list(tri)]
                if abs((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])) < 1e-10: continue
                nf.append(tri); nt.append((src, inside(O, (a + b + c) / 3)))
                for w in tri:
                    if vid[w] == -1 and w not in need: need[w] = src
        add = []; base = len(s.V)
        for w, src in need.items():
            a, b, c = Q[s.F[src]]; A, B, C = s.V[s.F[src]]; w3 = bary(np.append(P2[w], 0), np.append(a, 0), np.append(b, 0), np.append(c, 0))
            vid[w] = base + len(add); add.append(w3 @ np.array([A, B, C]))
        if add: s.V = np.vstack([s.V, s.snap(np.array(add))])
        keep = np.ones(len(s.F), bool); keep[ids] = False
        F2 = np.array([[vid[w] for w in f] for f in nf], int); g2 = np.array([(tag if (inn and tag) else s.tag[src]) for src, inn in nt], dtype=object)
        s.F = np.vstack([s.F[keep], F2]); s.tag = np.concatenate([s.tag[keep], g2])
    def cut(s, p, n, only=None):
        """Split all faces along a plane."""
        p = np.array(p, float); n = unit(np.array(n, float)); h = (s.V - p) @ n; h[np.abs(h) < 1e-5] = 0; cache = {}; V = [*s.V]; F = []; G = []
        def mid(a, b):
            k = (min(a, b), max(a, b))
            if k not in cache: t = h[a] / (h[a] - h[b]); cache[k] = len(V); V.append(s.V[a] * (1 - t) + s.V[b] * t)
            return cache[k]
        for f, g in zip(s.F, s.tag):
            q = h[f]
            if (q >= 0).all() or (q <= 0).all() or (only and g not in only): F.append(tuple(f)); G.append(g); continue
            pos = []; neg = []
            for k in range(3):
                a, b = f[k], f[(k + 1) % 3]
                if h[a] >= 0: pos.append(a)
                if h[a] <= 0: neg.append(a)
                if h[a] * h[b] < 0: m = mid(a, b); pos.append(m); neg.append(m)
            for poly in (pos, neg):
                for i in range(1, len(poly) - 1): F.append((poly[0], poly[i], poly[i + 1])); G.append(g)
        nv = np.array(V); base = len(s.V)
        if len(nv) > base: nv[base:] = s.snap(nv[base:])
        s.V = nv; s.F = np.array(F, int); s.tag = np.array(G, dtype=object)
    def lift(s, frame, pts, far=6):
        """Project 2D points onto the dense surface: (points, normals)."""
        u, v = (np.array(q, float) for q in frame); d = unit(np.cross(u, v)); P = []; N = []
        for a, b in pts:
            h = s.tree.ray_cast(Vector(u * a + v * b + d * far), Vector(-d))
            if h[0] is None: P.append(None); N.append(None); continue
            P.append(np.array(h[0])); N.append(np.array(h[1]))
        return P, N
    def retag(s, fn, tag, only=None):
        c = s.V[s.F].mean(1); m = fn(c)
        if only is not None: m &= np.isin(s.tag, only)
        s.tag[m] = tag
    def patch(s, tag, remove=True):
        m = s.tag == tag; F = s.F[m]
        if remove: s.F = s.F[~m]; s.tag = s.tag[~m]
        u, inv = np.unique(F, return_inverse=True); return Patch(s, s.V[u], inv.reshape(-1, 3))
    def geo(s, tag, mat=None):
        p = s.patch(tag, False); return p.geo(mat or tag)

class Patch:
    def __init__(s, sh, V, F, N=None): s.sh = sh; s.V = V; s.F = F; s.N = sh.normals(V) if N is None else N
    def geo(s, mat, push=0): return Geo(s.V + s.N * push, s.F, mat, N=s.N)
    def loops(s):
        cnt = {}
        for f in s.F:
            for k in range(3): cnt[(f[k], f[(k + 1) % 3])] = 1
        E = {a: b for (a, b) in cnt if (b, a) not in cnt}; return E
    def moved(s, vec=None, push=0): return Patch(s.sh, s.V + (0 if vec is None else np.array(vec, float)) + s.N * push, s.F, s.N)
    def wall(s, other, mat, angle=50, skip_mid=True, flip=False):
        """Strip between this patch's border and the same border of a moved copy."""
        E = s.loops(); V = np.vstack([s.V, other.V]); n = len(s.V); F = []
        for a, b in E.items():
            if skip_mid and abs(s.V[a, 1]) < 1e-5 and abs(s.V[b, 1]) < 1e-5: continue
            f = (a, b, n + b, n + a); F.append(f[::-1] if flip else f)
        return Geo(V, F, mat, angle)

def inside(O, p):
    x, y = p; X, Y = O[:, 0], O[:, 1]; X2, Y2 = np.roll(X, -1), np.roll(Y, -1)
    c = (Y > y) != (Y2 > y)
    with np.errstate(divide='ignore', invalid='ignore'): xx = (X2 - X) * (y - Y) / (Y2 - Y) + X
    return bool((c & (x < xx)).sum() % 2)

SIDE = ((-1, 0, 0), (0, 0, 1))   # looking at the left side: u = -x, v = z
def side(pts): return [(-p[0],) + tuple(p[1:]) for p in pts]
FRONT = ((0, 1, 0), (0, 0, 1))   # u = y, v = z, seen from the front
REAR = ((0, -1, 0), (0, 0, 1))   # u = -y
TOP = ((1, 0, 0), (0, 1, 0))

# ---------------------------------------------------------------- vertex light and files
def hemi(n=48):
    i = np.arange(n) + .5; r = np.sqrt(i / n); t = i * 2.399963; return np.stack([r * np.cos(t), r * np.sin(t), np.sqrt(1 - i / n)], 1)

def corner_table(gs):
    P = np.concatenate([g.V[g.F].reshape(-1, 3) for g in gs]); N = np.concatenate([g.N.reshape(-1, 3) for g in gs]); U = np.concatenate([g.uv.reshape(-1, 2) for g in gs])
    return P, N, U

def ao_colors(groups, moving, rays=40, dist=.9, floor=.16, ground=True):
    """groups: {(node, mat): (P, N, U)} corner arrays -> {(node, mat): shade per corner}"""
    solid = lambda k: MATS[k[1]]['kind'] not in ('glass',)
    def tree(keys):
        V = []; b = 0; F = []
        for k in keys: P = groups[k][0]; V.append(P); F.append(np.arange(len(P)).reshape(-1, 3) + b); b += len(P)
        return BVHTree.FromPolygons(np.concatenate(V).tolist(), np.concatenate(F).tolist()) if V else None
    allt = tree([k for k in groups if solid(k)]); own = {}
    H = hemi(rays); out = {}
    for k, (P, N, U) in groups.items():
        if MATS[k[1]]['kind'] in ('glass', 'mirror', 'face', 'chrome', 'lamp', 'screen', 'needle'): out[k] = np.ones(len(P)); continue
        if MATS[k[1]].get('map') and MATS[k[1]]['kind'] == 'paint': out[k] = np.ones(len(P)); continue
        if k[0].startswith('wheel'):
            if k[0] not in own: own[k[0]] = tree([q for q in groups if q[0] == k[0] and solid(q)])
            tr, gr = own[k[0]], False
        else: tr, gr = allt, ground
        key = np.round(np.hstack([P * 2000, N * 12])).astype(int); _, idx, inv = np.unique(key, axis=0, return_index=True, return_inverse=True); inv = inv.reshape(-1)
        res = np.zeros(len(idx))
        for a, i in enumerate(idx):
            n = N[i]; u, v, w = basis(n); D = H @ np.array([u, v, w]); o = P[i] + n * .004; acc = 0.
            ov = Vector(o)
            for d in D:
                h = tr.ray_cast(ov, Vector(d), dist)
                if h[0] is not None: acc += (h[3] / dist) ** .7 * .9
                elif gr and d[2] < -1e-3 and -o[2] / d[2] < 4: acc += .55
                else: acc += 1.
            res[a] = acc / rays
        out[k] = (floor + (1 - floor) * res ** 1.1)[inv]
    return out

def gather(geos):
    g = {}
    for q in flat(geos): g.setdefault((q.node, q.mat), []).append(q)
    return {k: corner_table(v) for k, v in g.items()}

GL = np.array([[1, 0, 0], [0, 0, 1], [0, -1, 0.]])

def write_glb(path, groups, shade, pivots, extras=None, rots=None):
    """One node per name; small normalised attributes (byte normals, short uv, byte colour)."""
    bufs = []; views = []; acc = []; mats = []; mi = {}; nodes = []; meshes = []; off = 0; tris = {}
    def put(a, target, ct, ty, norm=False, mm=False):
        nonlocal off
        b = a.tobytes(); pad = (-len(b)) % 4; views.append(dict(buffer=0, byteOffset=off, byteLength=len(b), target=target, **({'byteStride': a.strides[0]} if target == 34962 else {})))
        bufs.append(b + b'\0' * pad); off += len(b) + pad
        d = dict(bufferView=len(views) - 1, componentType=ct, count=len(a) if ty != 'SCALAR' else a.size, type=ty)
        if norm: d['normalized'] = True
        if mm: d['min'] = a.min(0).tolist(); d['max'] = a.max(0).tolist()
        acc.append(d); return len(acc) - 1
    names = []
    for n, m in groups:
        if n not in names: names.append(n)
    for n in names:
        prims = []; pv = np.array(pivots.get(n, (0, 0, 0)), float); tc = 0
        for (nn, m), (P, N, U) in groups.items():
            if nn != n: continue
            c = shade[(nn, m)]; Pg = (P - pv) @ GL.T; Ng = N @ GL.T
            pos = Pg.astype('<f4'); no = np.zeros((len(P), 4), 'i1'); no[:, :3] = np.round(unit(Ng) * 127)
            uv = np.round(np.stack([U[:, 0], 1 - U[:, 1]], 1).clip(0, 1) * 65535).astype('<u2')
            col = np.full((len(P), 4), 255, 'u1'); col[:, :3] = np.round(np.clip(c, 0, 1) * 255)[:, None]
            key = np.concatenate([np.round(pos * 5000).astype('<i4').view('u1').reshape(len(P), -1), no.view('u1'), uv.view('u1').reshape(len(P), -1), col], 1)
            kv = np.ascontiguousarray(key).view(np.dtype((np.void, key.shape[1]))).reshape(-1); _, idx, inv = np.unique(kv, return_index=True, return_inverse=True); inv = inv.reshape(-1)
            tri = inv.reshape(-1, 3); tri = tri[(tri[:, 0] != tri[:, 1]) & (tri[:, 1] != tri[:, 2]) & (tri[:, 0] != tri[:, 2])]; tc += len(tri)
            if m not in mi:
                q = MATS[m]; ex = {'kind': q['kind'], 'rough': q['rough'], 'metal': q.get('metal', 0)}
                for z in ('map', 'lamp'):
                    if q.get(z): ex[z] = q[z]
                d = dict(name=m, extras=ex, pbrMetallicRoughness=dict(baseColorFactor=list(map(float, q['color'])) + [q.get('alpha', 1)], roughnessFactor=q['rough'], metallicFactor=q.get('metal', 0)))
                if q.get('alpha', 1) < 1: d['alphaMode'] = 'BLEND'
                mi[m] = len(mats); mats.append(d)
            at = dict(POSITION=put(pos[idx], 34962, 5126, 'VEC3', mm=True), NORMAL=put(no[idx], 34962, 5120, 'VEC3', True), TEXCOORD_0=put(uv[idx], 34962, 5123, 'VEC2', True), COLOR_0=put(col[idx], 34962, 5121, 'VEC4', True))
            big = len(idx) > 65535; ii = put(tri.reshape(-1).astype('<u4' if big else '<u2'), 34963, 5125 if big else 5123, 'SCALAR')
            prims.append(dict(attributes=at, indices=ii, material=mi[m]))
        meshes.append(dict(name=n, primitives=prims)); d = dict(name=n, mesh=len(meshes) - 1, translation=(GL @ pv).tolist())
        if extras and n in extras: d['extras'] = extras[n]
        nodes.append(d); tris[n] = tc
    J = dict(asset=dict(version='2.0', generator='amategeko vehicles'), extensionsUsed=['KHR_mesh_quantization'], extensionsRequired=['KHR_mesh_quantization'], scene=0, scenes=[dict(nodes=list(range(len(nodes))))], nodes=nodes, meshes=meshes, materials=mats, accessors=acc, bufferViews=views, buffers=[dict(byteLength=off)])
    js = json.dumps(J, separators=(',', ':')).encode(); js += b' ' * ((-len(js)) % 4); bn = b''.join(bufs)
    open(path, 'wb').write(struct.pack('<III', 0x46546C67, 2, 28 + len(js) + len(bn)) + struct.pack('<II', len(js), 0x4E4F534A) + js + struct.pack('<II', len(bn), 0x004E4942) + bn)
    print(os.path.basename(path), round(os.path.getsize(path) / 1024), 'KB', sum(tris.values()), 'tris', tris); return tris

# ---------------------------------------------------------------- Cycles
def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True); s = bpy.context.scene
    s.render.engine = 'CYCLES'; s.cycles.device = 'CPU'; s.cycles.samples = 24; s.cycles.use_denoising = True; s.render.threads_mode = 'FIXED'; s.render.threads = 2
    s.view_settings.view_transform = 'Filmic'; s.view_settings.look = 'High Contrast'
    return s

def bl_mat(name, col=None, ao=True, tex=OUT):
    q = MATS[name]; m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; b = nt.nodes.get('Principled BSDF')
    c = col or q['color']; b.inputs['Roughness'].default_value = q['rough']; b.inputs['Metallic'].default_value = q.get('metal', 0)
    if q.get('coat'): b.inputs['Coat Weight'].default_value = 1; b.inputs['Coat Roughness'].default_value = .02
    if q['kind'] == 'glass':
        N = nt.nodes.new; L = nt.links.new; g = N('ShaderNodeBsdfTransparent'); m1 = N('ShaderNodeMixShader'); m1.inputs[0].default_value = q['alpha']; b.inputs['Base Color'].default_value = (*c, 1); b.inputs['Specular IOR Level'].default_value = 0; b.inputs['Roughness'].default_value = 1
        gl = N('ShaderNodeBsdfGlossy'); gl.inputs['Roughness'].default_value = .01; lw = N('ShaderNodeLayerWeight'); lw.inputs[0].default_value = .5; pw = N('ShaderNodeMath'); pw.operation = 'POWER'; pw.inputs[1].default_value = 5; mu = N('ShaderNodeMath'); mu.operation = 'MULTIPLY_ADD'; mu.inputs[1].default_value = .85; mu.inputs[2].default_value = .045
        L(lw.outputs[1], pw.inputs[0]); L(pw.outputs[0], mu.inputs[0]); m2 = N('ShaderNodeMixShader'); L(mu.outputs[0], m2.inputs[0]); L(g.outputs[0], m1.inputs[1]); L(b.outputs[0], m1.inputs[2]); L(m1.outputs[0], m2.inputs[1]); L(gl.outputs[0], m2.inputs[2]); L(m2.outputs[0], nt.nodes['Material Output'].inputs[0]); return m
    col_out = None
    if ao:
        a = nt.nodes.new('ShaderNodeVertexColor'); a.layer_name = 'Col'; mu = nt.nodes.new('ShaderNodeMix'); mu.data_type = 'RGBA'; mu.blend_type = 'MULTIPLY'; mu.inputs[0].default_value = 1
        # half strength: Cycles adds its own occlusion
        gm = nt.nodes.new('ShaderNodeGamma'); gm.inputs[1].default_value = .4; nt.links.new(a.outputs[0], gm.inputs[0])
        nt.links.new(gm.outputs[0], mu.inputs[6]); mu.inputs[7].default_value = (*c, 1); col_out = mu.outputs[2]
    if q.get('map') and os.path.exists(os.path.join(tex, q['map'])):
        im = nt.nodes.new('ShaderNodeTexImage'); im.image = bpy.data.images.load(os.path.join(tex, q['map']), check_existing=True)
        m2 = nt.nodes.new('ShaderNodeMix'); m2.data_type = 'RGBA'; m2.blend_type = 'MULTIPLY'; m2.inputs[0].default_value = 1
        nt.links.new(im.outputs[0], m2.inputs[6])
        if col_out: nt.links.new(col_out, m2.inputs[7])
        else: m2.inputs[7].default_value = (*c, 1)
        col_out = m2.outputs[2]
    if col_out: nt.links.new(col_out, b.inputs['Base Color'])
    else: b.inputs['Base Color'].default_value = (*c, 1)
    return m

def to_scene(groups, shade=None, paint=None, skip=(), only=None):
    obs = []; cache = {}
    for (n, m), (P, N, U) in groups.items():
        if n in skip or (only and n not in only): continue
        nt = len(P) // 3; me = bpy.data.meshes.new(n + '_' + m); me.from_pydata(P.tolist(), [], np.arange(len(P)).reshape(-1, 3).tolist())
        uv = me.uv_layers.new(name='UV'); uv.data.foreach_set('uv', U.astype('f4').ravel())
        ca = me.color_attributes.new('Col', 'BYTE_COLOR', 'CORNER'); c = np.ones((len(P), 4), 'f4')
        if shade is not None: c[:, :3] = shade[(n, m)][:, None]
        ca.data.foreach_set('color', c.ravel()); me.shade_smooth(); me.normals_split_custom_set(N.tolist())
        if m not in cache: cache[m] = bl_mat(m, paint if m in ('paint', 'paint2') else None, ao=shade is not None)
        me.materials.append(cache[m]); ob = bpy.data.objects.new(n + '_' + m, me); bpy.context.scene.collection.objects.link(ob); obs.append(ob)
    return obs

def world(strength=1., sun=3.6, sun_dir=(-.35, .55, 1.), ground=True, gcol=(.17, .17, .18), hide_sky=False, gsize=60):
    s = bpy.context.scene; w = bpy.data.worlds.new('w'); s.world = w; w.use_nodes = True; nt = w.node_tree; bg = nt.nodes['Background']
    tc = nt.nodes.new('ShaderNodeTexCoord'); sp = nt.nodes.new('ShaderNodeSeparateXYZ'); r = nt.nodes.new('ShaderNodeValToRGB'); mp = nt.nodes.new('ShaderNodeMapRange'); mp.inputs[1].default_value = -1
    nt.links.new(tc.outputs['Generated'], sp.inputs[0]); nt.links.new(sp.outputs[2], mp.inputs[0]); nt.links.new(mp.outputs[0], r.inputs[0]); nt.links.new(r.outputs[0], bg.inputs[0]); bg.inputs[1].default_value = strength
    e = r.color_ramp.elements; e[0].position = 0; e[0].color = (.10, .10, .10, 1); e[1].position = 1; e[1].color = (.13, .30, .72, 1)
    for p, c in ((.485, (.16, .16, .15, 1)), (.497, (.13, .17, .11, 1)), (.512, (.66, .76, .86, 1)), (.60, (.42, .60, .90, 1)), (.78, (.20, .40, .82, 1))): q = e.new(p); q.color = c
    l = bpy.data.lights.new('sun', 'SUN'); l.energy = sun; l.angle = .02; l.color = (1, .95, .87); o = bpy.data.objects.new('sun', l); o.rotation_euler = Vector(sun_dir).to_track_quat('Z', 'Y').to_euler(); s.collection.objects.link(o)
    if ground:
        me = bpy.data.meshes.new('g'); q = gsize; me.from_pydata([(-q, -q, 0), (q, -q, 0), (q, q, 0), (-q, q, 0)], [], [(0, 1, 2, 3)]); g = bpy.data.objects.new('ground', me); s.collection.objects.link(g)
        m = bpy.data.materials.new('gm'); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value = (*gcol, 1); b.inputs['Roughness'].default_value = .9; me.materials.append(m); return g

def shoot(path, eye, look, lens=40, res=(640, 400), samples=20, ortho=None, up=None, film=False, exposure=0.):
    s = bpy.context.scene; c = bpy.data.cameras.new('c'); o = bpy.data.objects.new('c', c); s.collection.objects.link(o); s.camera = o; c.clip_start = .02
    e = Vector(eye); d = Vector(look) - e; o.location = e; o.rotation_euler = d.to_track_quat('-Z', 'Y').to_euler(); c.lens = lens
    if up is not None:
        from mathutils import Matrix
        z = -d.normalized(); y = Vector(up); x = y.cross(z).normalized(); y = z.cross(x); o.rotation_euler = Matrix((x, y, z)).transposed().to_euler()
    if ortho: c.type = 'ORTHO'; c.ortho_scale = ortho
    s.render.resolution_x, s.render.resolution_y = res; s.render.film_transparent = film; s.cycles.samples = samples; s.view_settings.exposure = exposure
    s.render.image_settings.file_format = 'PNG'; s.render.image_settings.color_mode = 'RGBA' if film else 'RGB'; s.render.filepath = path; t = time.time(); bpy.ops.render.render(write_still=True); print('shot', os.path.basename(path), round(time.time() - t, 1), 's')

def sheet(files, out, cols=2):
    from PIL import Image
    im = [Image.open(f).convert('RGB') for f in files]; w, h = im[0].size; r = (len(im) + cols - 1) // cols; S = Image.new('RGB', (w * cols, h * r), 'white')
    for i, q in enumerate(im): S.paste(q.resize((w, h)), (w * (i % cols), h * (i // cols)))
    S.save(out)


# ---------------------------------------------------------------- shared small picture: tyre and grille
def detail_picture():
    from PIL import Image, ImageDraw, ImageFilter
    W, H = 1024, 512; S = 3; rng = np.random.default_rng(3)
    im = Image.new('RGB', (W * S, H * S), (30, 30, 31)); d = ImageDraw.Draw(im)
    # tread: rows 0..150 (v = 1 - y/512)
    d.rectangle([0, 0, W * S, 156 * S], fill=(38, 38, 39)); n = 64
    for gy in (38, 63, 87, 112): d.rectangle([0, (gy - 2.6) * S, W * S, (gy + 2.6) * S], fill=(9, 9, 10))
    for i in range(-2, n + 2):
        x = i * W / n * S; w = 3.0 * S
        for y0, y1, sk in ((0, 36, 10), (114, 156, -10)): d.polygon([(x, y0 * S), (x + w, y0 * S), (x + w + sk * S, y1 * S), (x + sk * S, y1 * S)], fill=(9, 9, 10))
        for y0, y1, sk in ((40, 61, 5), (65, 85, -4), (89, 110, 5)): q = x + 5 * S; d.polygon([(q, y0 * S), (q + w * .7, y0 * S), (q + w * .7 + sk * S, y1 * S), (q + sk * S, y1 * S)], fill=(14, 14, 15))
    # sidewall: rows 164..280, outer edge at the top
    for y in range(164, 284): t = (y - 164) / 120; c = 33 + 5 * math.sin(t * 3.1) ; d.rectangle([0, y * S, W * S, (y + 1) * S], fill=(int(c), int(c), int(c + 1)))
    for i in range(n): x = i * W / n * S; d.rectangle([x, 164 * S, x + 2.6 * S, 178 * S], fill=(13, 13, 14))
    for y in (182, 226, 262): d.rectangle([0, y * S, W * S, (y + 1.6) * S], fill=(17, 17, 18)); d.rectangle([0, (y + 1.6) * S, W * S, (y + 2.8) * S], fill=(50, 50, 51))
    for a in range(0, 1024, 256):   # raised blank blocks where a maker would write
        for k in range(9): d.rectangle([(a + 40 + k * 9) * S, 196 * S, (a + 45 + k * 9) * S, 212 * S], fill=(47, 47, 48))
    # grille: rows 292..508, small hexagon mesh, tile of 24 px
    d.rectangle([0, 292 * S, W * S, 512 * S], fill=(5, 5, 6)); r = 8 * S
    for row in range(-1, 22):
        for col in range(-1, 80):
            cx = (col + .5 * (row % 2)) * r * 1.9; cy = 292 * S + row * r * 1.62
            if cy < 300 * S: continue
            P = [(cx + r * .92 * math.sin(k * math.pi / 3), cy + r * .92 * math.cos(k * math.pi / 3)) for k in range(7)]
            d.line(P, fill=(40, 41, 43), width=int(2.2 * S))
    im = im.resize((W, H), Image.LANCZOS); a = np.asarray(im, float); a += rng.normal(0, 1.6, a.shape[:2])[..., None]
    Image.fromarray(a.clip(0, 255).astype('u1')).save(os.path.join(OUT, 'veh-detail.webp'), quality=72, method=6)

def tyre(R, W, rim, seg=30, dual=0):
    """Tyre round the y axis, centre in the origin."""
    h = W / 2; p = [(rim - .004, h * .74), (rim + .010, h * .93), ((R + rim) / 2 + .006, h), (R - .022, h * .95), (R - .004, h * .80), (R, h * .5), (R, -h * .5), (R - .004, -h * .80), (R - .022, -h * .95), ((R + rim) / 2, -h), (rim, -h * .8)]
    vs = [1 - 283 / 512, 1 - 262 / 512, 1 - 222 / 512, 1 - 180 / 512, 1 - 166 / 512]
    def uv(i, j):
        raise NotImplementedError
    def side_uv(q): return lambda i, j: (i / seg, vs[j] if not q else vs[::-1][j])
    T = [1 - 2 / 512, 1 - 36 / 512, 1 - 114 / 512, 1 - 154 / 512]
    a = lathe(p[:5], (0, 0, 0), (0, 1, 0), seg, 'tyre', 60, side_uv(0)); b = lathe(p[4 - 0:8], (0, 0, 0), (0, 1, 0), seg, 'tyre', 60, lambda i, j: (i / seg, T[j])); c = lathe(p[7:], (0, 0, 0), (0, 1, 0), seg, 'tyre', 60, lambda i, j: (i / seg, vs[::-1][j]))
    # one smooth skin over the three strips
    V = np.vstack([a.V, b.V, c.V]); F = np.vstack([a.F, b.F + len(a.V), c.F + len(a.V) + len(b.V)]); g = Geo(V, F, 'tyre'); g.F = F; g.uv = np.vstack([a.uv, b.uv, c.uv]); g.N = welded_normals(g, 60)
    return fix_out(g)

def fix_out(g, c=(0, 0, 0)):
    """Turn a ring-like closed skin so that the volume is positive."""
    a, b, d = (g.V[g.F[:, k]] - np.array(c) for k in range(3))
    if np.einsum('ij,ij->i', a, np.cross(b, d)).sum() < 0: g.F = g.F[:, ::-1]; g.N = -g.N[:, ::-1]; g.uv = g.uv[:, ::-1]
    return g

def alloy_wheel(R=.31, W=.19, rim=.205, seg=26, spokes=5):
    """Outer side +y."""
    h = W / 2; o = []
    o.append(tyre(R, W, rim, seg))
    o.append(turn([(rim - .024, h * .30), (rim - .018, h * .70), (rim - .012, h * .86), (rim - .002, h * .90), (rim + .004, h * .80)], seg, 'alloy'))
    o.append(turn([(rim - .024, h * .72), (rim - .032, -h * .5), (.05, -h * .5)], seg // 2, 'under', inner=True))
    o.append(turn([(.135, h * .10), (.135, h * .2), (.06, h * .2)], 16, 'steel'))
    for k in range(spokes):
        for s in (-1, 1):
            secs = []
            for t in np.linspace(0, 1, 3):
                r = .032 + t * (rim - .048); off = s * (.010 + .026 * t ** .8); w = .0195 - .005 * math.sin(t * math.pi) + .002 * t; y = h * (.62 + .20 * t ** 1.5) ; th = .026 - .006 * t
                secs.append([(r, y - th, off - w), (r, y - .005, off - w), (r, y, off - w + .005), (r, y, off + w - .005), (r, y - .005, off + w), (r, y - th, off + w)])
            o.append(loft(secs, 'alloy', caps=False, angle=30).rot('y', 360 / spokes * k + 18))
    o.append(turn([(0, h * .70), (.024, h * .69), (.030, h * .65), (.031, h * .60), (.052, h * .59), (.062, h * .54), (.062, h * .3)], 12, 'alloy'))
    for k in range(5): a = 2 * math.pi * (k + .5) / 5; o.append(cyl((.044 * math.cos(a), h * .5, .044 * math.sin(a)), (.044 * math.cos(a), h * .62, .044 * math.sin(a)), .0065, seg=6, mat='steel'))
    return o

def turn(p, seg, mat, inner=False, angle=35):
    """Lathe round y whose faces look to +y (or to the axis for inner skins)."""
    g = lathe(p, (0, 0, 0), (0, 1, 0), seg, mat, angle); s = (g.N[..., 1]).mean()
    if s < 0: g.F = g.F[:, ::-1]; g.N = -g.N[:, ::-1]; g.uv = g.uv[:, ::-1]
    return g

def place_wheel(parts, x, y, z, node, spin=0):
    r = []
    for g in parts:
        q = g.copy().rot('y', spin)
        if y < 0: q = q.mirrored()
        r.append(q.move(x, y, z).on(node))
    return r

# ---------------------------------------------------------------- paint map
class PaintMap:
    """Side, top, front and rear views of one half body in one picture; both halves share it."""
    def __init__(s, size, isl): s.size = size; s.isl = isl   # name: (axis_u, u0, axis_v, v0, scale, px, py, swap)
    def px(s, k, P):
        au, u0, av, v0, sc, x, y, sw = s.isl[k]; P = np.asarray(P, float); a = (P[..., au] - u0) * sc; b = (P[..., av] - v0) * sc
        if sw: a, b = b, a
        return np.stack([x + a, y + b], -1)
    def classes(s, N):
        w = np.stack([np.abs(N[:, 1]) * 1.15, np.maximum(N[:, 2], 0), np.maximum(N[:, 0], 0) , np.maximum(-N[:, 0], 0)], 1); return np.array(['side', 'top', 'front', 'rear'])[w.argmax(1)]
    def uv(s, g):
        n = unit(g.N.mean(1)); k = s.classes(n); P = g.V[g.F].copy(); P[..., 1] = np.abs(P[..., 1]); uv = np.zeros((len(g.F), 3, 2))
        for q in s.isl:
            m = k == q
            if m.any(): uv[m] = s.px(q, P[m]) / np.array(s.size)
        g.uv = np.clip(uv, 0, 1); return g
    def bake(s, half, others, name, lines, samples=48, pic=None):
        """Occlusion from Cycles, then panel gaps are drawn in."""
        from PIL import Image, ImageDraw, ImageFilter
        reset(); me = bpy.data.meshes.new('b'); P, N, U = corner_table(half); me.from_pydata(P.tolist(), [], np.arange(len(P)).reshape(-1, 3).tolist())
        uv = me.uv_layers.new(name='UV'); uv.data.foreach_set('uv', U.astype('f4').ravel()); me.shade_smooth(); me.normals_split_custom_set(N.tolist())
        ob = bpy.data.objects.new('b', me); bpy.context.scene.collection.objects.link(ob); im = bpy.data.images.new('b', *s.size, float_buffer=True); m = bpy.data.materials.new('b'); m.use_nodes = True
        t = m.node_tree.nodes.new('ShaderNodeTexImage'); t.image = im; m.node_tree.nodes.active = t; me.materials.append(m)
        w = bpy.data.worlds.new('w'); bpy.context.scene.world = w; w.light_settings.distance = 1.2
        obs = to_scene({k: v for k, v in gather(others).items() if MATS[k[1]]['kind'] != 'glass'})
        q = bpy.data.meshes.new('g'); q.from_pydata([(-9, -9, 0), (9, -9, 0), (9, 9, 0), (-9, 9, 0)], [], [(0, 1, 2, 3)]); go = bpy.data.objects.new('g', q); bpy.context.scene.collection.objects.link(go)
        sc = bpy.context.scene; sc.cycles.samples = samples; bpy.context.view_layer.objects.active = ob; ob.select_set(True); t0 = time.time()
        bpy.ops.object.bake(type='AO', margin=6, use_clear=True); a = np.array(im.pixels[:]).reshape(s.size[1], s.size[0], 4)[..., 0]; print('bake', round(time.time() - t0, 1), 's')
        ao = Image.fromarray((np.clip(a, 0, 1) * 255).astype('u1')).filter(ImageFilter.MedianFilter(5)).filter(ImageFilter.GaussianBlur(1.6)); a = np.asarray(ao, float) / 255
        a = .22 + .78 * np.clip(a, 0, 1) ** .85; S = 3; W, H = s.size
        def layer(w_extra, val):
            L = Image.new('L', (W * S, H * S), 0); d = ImageDraw.Draw(L)
            for P3, N3, wd in lines:
                for i in range(len(P3) - 1):
                    if P3[i] is None or P3[i + 1] is None: continue
                    n = N3[i]
                    for k, z in (('side', abs(n[1])), ('top', n[2]), ('front', n[0]), ('rear', -n[0])):
                        if z < .3 or k not in s.isl: continue
                        p, q2 = s.px(k, np.abs(P3[i]) * [np.sign(P3[i][0]) or 1, 1, 1]), s.px(k, np.abs(P3[i + 1]) * [np.sign(P3[i + 1][0]) or 1, 1, 1])
                        if np.hypot(*(p - q2)) > 90: continue
                        ww = (wd * s.isl[k][4] + w_extra) * S; d.line([tuple(p * S), tuple(q2 * S)], fill=255, width=max(1, int(round(ww))))
                        r = ww / 2; d.ellipse([p[0] * S - r, p[1] * S - r, p[0] * S + r, p[1] * S + r], fill=255)
            return L
        soft = np.asarray(layer(5, 0).filter(ImageFilter.GaussianBlur(3.2 * S)).resize((W, H), Image.LANCZOS), float) / 255
        hard = np.asarray(layer(.2, 0).resize((W, H), Image.LANCZOS), float) / 255
        a = a * (1 - .16 * soft) * (1 - .88 * hard)
        col = np.repeat(a[::-1, :, None], 3, 2)
        if pic is not None: col = pic(s, col)
        Image.fromarray((np.clip(col, 0, 1) * 255).round().astype('u1')).save(os.path.join(OUT, name), quality=90, method=6); print(name, os.path.getsize(os.path.join(OUT, name)) // 1024, 'KB')
