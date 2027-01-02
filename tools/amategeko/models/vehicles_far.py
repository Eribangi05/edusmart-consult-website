"""Simpler forms for the traffic of the Kigali drive, made from the full models so that a change of form is hardly seen.
    python vehicles_far.py car|coaster|bus     reads assets/models/NAME.glb, writes traffic-far-NAME.glb with the nodes lod1 (middle) and lod2 (far), glass closed and dark, nothing inside
    python vehicles_far.py suv|wagon|pickup|carrier|hatch|lorry   writes traffic-NAME.glb again with lighter small parts, from the geometry kept by vehicles_traffic.py (run last)
    python vehicles_far.py moto                builds the motorcycle of vehicles_moto.py again and writes traffic-moto.glb: lod0 with wheel_f and wheel_r, lod1, lod2, and a passenger
                                               for each (pas0, pas1, pas2). Vest and helmets are of the kind "cloth": white here, coloured by fleet.js (VESTS). No company, no number."""
import sys, json, struct, os, time
from vehicles_lib import *
import vehicles_traffic as T
import bmesh
UNGL = GL.T
MATS['cloth2'] = dict(kind='cloth', color=(1., 1., 1.), rough=.55); MATS['jeans2'] = dict(kind='lit', color=(.05, .06, .09), rough=.95); MATS['shirt2'] = dict(kind='lit', color=(.22, .20, .17), rough=.9)
T.DARK = T.DARK + ('jacket', 'boot', 'glove', 'gaiter', 'jeans', 'shirt2', 'jeans2')

def thin(P, U, C, ratio, small=0, angle=58):
    """Corners (n x 3 of a triangle list), places on the picture, shade -> fewer triangles. small: pieces shorter than this fall away."""
    V, inv = np.unique(np.round(P, 4), axis=0, return_inverse=True); F = inv.reshape(-1, 3); ok = (F[:, 0] != F[:, 1]) & (F[:, 1] != F[:, 2]) & (F[:, 0] != F[:, 2]); at = np.arange(len(P)).reshape(-1, 3)[ok]; F = F[ok]
    if small:
        g = np.arange(len(V))
        while True:
            m = g[F].min(1); h = g.copy(); [np.minimum.at(h, F[:, k], m) for k in range(3)]
            if (h == g).all(): break
            g = h
        lo = np.full((len(V), 3), 1e9); hi = -lo; np.minimum.at(lo, g, V); np.maximum.at(hi, g, V); big = np.linalg.norm(hi - lo, axis=1); k = big[g[F[:, 0]]] >= small; F, at = F[k], at[k]
    if not len(F): return None
    bm = bmesh.new(); uv = bm.loops.layers.uv.new('u'); co = bm.verts.layers.float_color.new('c'); vs = [bm.verts.new(v) for v in V]; C = np.asarray(C, float); one = C.ndim == 1; C = C.reshape(len(C), -1) * np.ones(3 if one else 1); sh = np.zeros((len(V), 3)); n = np.zeros(len(V)); np.add.at(sh, F.ravel(), C[at.ravel()]); np.add.at(n, F.ravel(), 1); sh /= np.maximum(n, 1)[:, None]
    for i, v in enumerate(vs): v[co] = (*sh[i], 1)
    for f, a in zip(F, at):
        try: q = bm.faces.new([vs[i] for i in f])
        except ValueError: continue
        q.smooth = True
        for l, i in zip(q.loops, a): l[uv].uv = U[i]
    bmesh.ops.delete(bm, geom=[v for v in bm.verts if not v.link_faces], context='VERTS'); me = bpy.data.meshes.new('t'); bm.to_mesh(me); bm.free(); ob = bpy.data.objects.new('t', me); bpy.context.scene.collection.objects.link(ob)
    if ratio < 1: m = ob.modifiers.new('d', 'DECIMATE'); m.ratio = ratio; m.use_collapse_triangulate = True
    e = ob.evaluated_get(bpy.context.evaluated_depsgraph_get()); q = bpy.data.meshes.new_from_object(e); bpy.data.objects.remove(ob); q.set_sharp_from_angle(angle=math.radians(angle)); q.calc_loop_triangles()
    L = np.array([t.loops[:] for t in q.loop_triangles]).ravel()
    if not len(L): return None
    nl = np.zeros(len(q.loops) * 3); q.corner_normals.foreach_get('vector', nl); u = np.zeros(len(q.loops) * 2); q.uv_layers[0].data.foreach_get('uv', u); vi = np.zeros(len(q.loops), int); q.loops.foreach_get('vertex_index', vi); p = np.zeros(len(q.vertices) * 3); q.vertices.foreach_get('co', p); c = np.array([d.color[:3] for d in q.color_attributes[0].data]) if len(q.color_attributes) else np.ones((len(q.vertices), 3)); c = c[:, 0] if one else c
    return p.reshape(-1, 3)[vi[L]], unit(nl.reshape(-1, 3)[L]), u.reshape(-1, 2)[L], c[vi[L]]

def read(name):
    b = open(os.path.join(OUT, name + '.glb'), 'rb').read(); n = struct.unpack('<I', b[12:16])[0]; J = json.loads(b[20:20 + n]); B = b[28 + n:]; D = {5120: 'i1', 5121: 'u1', 5122: '<i2', 5123: '<u2', 5125: '<u4', 5126: '<f4'}; W = dict(SCALAR=1, VEC2=2, VEC3=3, VEC4=4)
    def acc(i):
        a = J['accessors'][i]; v = J['bufferViews'][a['bufferView']]; o = v.get('byteOffset', 0) + a.get('byteOffset', 0); t = np.dtype(D[a['componentType']]); w = W[a['type']]; s = v.get('byteStride', t.itemsize * w); r = np.ndarray((a['count'], w), t, B, o, (s, t.itemsize)).astype(float)
        return r / np.iinfo(t).max if a.get('normalized') else r
    out = {}
    for o in J['nodes']:
        if 'mesh' not in o or o['name'] in ('livery', 'roofsign'): continue
        for p in J['meshes'][o['mesh']]['primitives']:
            m = J['materials'][p['material']]; a = p['attributes']; i = acc(p['indices']).astype(int).ravel(); P = acc(a['POSITION']) * o.get('scale', [1, 1, 1])
            if o.get('rotation') == [0, 1, 0, 0]: P = P * [-1, 1, -1]
            U = acc(a['TEXCOORD_0']) if 'TEXCOORD_0' in a else np.zeros((len(P), 2)); C = acc(a['COLOR_0'])[:, 0] if 'COLOR_0' in a else np.ones(len(P)); q = dict(m['extras']); q['color'] = m['pbrMetallicRoughness']['baseColorFactor'][:3]
            nm = m['name']; MATS[nm] = {**q}; out.setdefault((o['name'], nm), []).append(((P + o.get('translation', [0, 0, 0]))[i] @ UNGL.T, np.c_[U[:, 0], 1 - U[:, 1]][i], C[i]))
    return {k: tuple(np.concatenate(z) for z in zip(*v)) for k, v in out.items()}

def slim(kind):
    """The six of vehicles_traffic.py once more, small parts with fewer triangles and softer edges; the skin, the glass and the lamps stay as they are."""
    import pickle
    q = getattr(T, kind)(); forms, piv = pickle.load(open(T.WORK2 + '/%s.pkl' % kind, 'rb')); new = []
    for D, g in enumerate(forms):
        r = {}
        for (n, m), (P, N, U, c, du) in g.items():
            if n[:3] == 'box': r[(n, m)] = (P, N, U, c, du); continue                        # few and plain already
            k = (.28, .30, .55)[D] if m in ('dark', 'gloss', 'chrome', 'steel', 'bed', 'alloy') else (.86, .7, .8)[D]; z = thin(P, U, c, k, (.02, .05, .1)[D] if m != "paint" else 0, 50); r[(n, m)] = (*z, np.zeros(len(z[0]))) if z else None
        new.append({k: v for k, v in r.items() if v})
    T.write(os.path.join(OUT, 'traffic-%s.glb' % kind), new, piv)

INSIDE = ('plastic', 'cloth', 'seat', 'floor', 'cream', 'clear', 'mirror', 'rubber', 'grey')
def fit(gr, want, keep, small, first=1.):
    """Thin all groups; keep: share of the triangles a material holds on to compared with the others."""
    n = {k: len(v[0]) / 3 * keep.get(k[1], 1.) for k, v in gr.items()}; r = first
    for _ in range(7):
        out = {k: thin(*v, min(1, r * keep.get(k[1], 1.)), small) for k, v in gr.items()}; got = sum(len(v[0]) / 3 for v in out.values() if v)
        if got < want * 1.06: break
        r *= max(.3, min(.92, want / got))
    return {k: v for k, v in out.items() if v}
def pack(out, q):
    r = {}
    for (n, m), (P, N, U, c) in out.items(): r[(n, m)] = (P, N, U, c, T.dusty(P, q))
    return T.merge(r)

def big(name):
    g = read(name); wb = dict(car=2.80, coaster=3.95, bus=5.10)[name]; q = dict(wb=wb, ro=dict(car=1.13, coaster=1.8, bus=2.6)[name]); forms = [{}]; al = 'gloss'
    for D, (want, small) in enumerate((((1900, .12), (560, .24)) if name == 'car' else ((1800, .18), (600, .32))), 1):
        gr = {}
        for (n, m), (P, U, C) in g.items():
            if n == 'body' and m in INSIDE or D == 2 and m in ('left', 'right', 'reverse', 'tail2', 'plate_f', 'plate_r', 'steel', 'mesh', 'chrome'): continue
            if n != 'body' and m in ('under', 'steel'): continue
            if n == 'body' and m in ('gloss', 'black', 'under') and D == 1: pass
            if m == 'glass': m = 'pane'; MATS['pane'] = dict(kind='lit', color=(.020, .024, .028), rough=.10); C = np.full(len(C), 1.)
            if m == 'tyre': m = 'tyre2'; U = U * 0
            if m in ('silver', 'alloy') and n != 'body': m = 'alloy'
            if m == 'mesh': m = 'black'; U = U * 0
            if m == 'paint2': MATS['paint2'].pop('map', None)
            k = ('wheels' if n != 'body' else 'body', m); gr.setdefault(k, []).append((P, U, C))
        gr = {k: tuple(np.concatenate(z) for z in zip(*v)) for k, v in gr.items()}
        out = fit(gr, want, dict(paint=2.4, pane=1.5, tyre2=1.1, tail=.7, head=1.2, black=.55, gloss=.6, chrome=.35, plate_r=9, plate_f=9) if D == 1 else dict(paint=2.6, pane=2, black=.35, gloss=.45, tyre2=1.2, tail=.9), small)
        # paint without a place on the picture has to use the same picture as the skin: a white corner of it
        z = {}
        for (n, m), v in out.items():
            if m == 'paint2': m = 'paint'; MATS['paint']['map'] = '%s-ao.webp' % name; v = (v[0], v[1], np.tile([[.999, .001]], (len(v[0]), 1)), v[3])
            k = ('body', m); z[k] = v if k not in z else tuple(np.concatenate([a, b]) for a, b in zip(z[k], v))
        forms.append(pack(z, q))
    T.write(os.path.join(OUT, 'traffic-far-%s.glb' % name), forms, {})

def spoked(R, W, rim, D):
    """A wheel for the motorcycle round the y axis: round tyre, rim, hub, spokes as thin blades."""
    n = (22, 14, 9)[D]; h = W / 2; o = [turn([(rim, h * .55), (R - .022, h), (R - .004, h * .55), (R, 0), (R - .004, -h * .55), (R - .022, -h), (rim, -h * .55)] if D < 2 else [(rim, h * .8), (R, 0), (rim, -h * .8)], n, 'tyre2'), turn([(rim + .004, h * .5), (rim - .016, h * .28), (rim - .016, -h * .28), (rim + .004, -h * .5)] if D < 2 else [(rim, h * .5), (rim - .02, 0), (rim, -h * .5)], n, 'alloy')]
    if D == 2: return o
    o.append(cyl((0, -.05, 0), (0, .05, 0), .055, seg=(12, 7)[D], mat='steel')); m = (18, 10)[D]
    for i in range(m): a = 2 * math.pi * i / m; b = a + (.35 if i % 2 else -.35); s = .035 if i % 4 < 2 else -.035; p, q = V3(.05 * math.cos(b), s, .05 * math.sin(b)), V3((rim - .01) * math.cos(a), 0, (rim - .01) * math.sin(a)); t = unit(np.cross(q - p, (0, 1, 0))) * (.0022, .004)[D]; o.append(Geo(np.array([p - t, p + t, q + t, q - t]), [(0, 1, 2, 3), (3, 2, 1, 0)], 'steel', 180))
    return o

def case(D):
    """The box of a delivery rider on a rack behind the seat, in place of the passenger: plain, no name on it."""
    MATS['case'] = dict(kind='lit', color=(.42, .045, .030), rough=.55); MATS['caseb'] = dict(kind='lit', color=(.55, .56, .56), rough=.5); x, z = -.17, 1.135; o = [box((x, 0, z), (.44, .46, .44), .03 if D == 0 else 0, 1, 'case')]
    if D == 2: return o
    o += [box((x, 0, z + .135), (.452, .472, .022), 0, 1, 'black'), box((x - .222, 0, z - .03), (.006, .36, .05), 0, 1, 'caseb'), box((x + .04, 0, z - .235), (.44, .26, .025), 0, 1, 'black')]
    if D == 0: o += [box((x, y * .231, z - .03), (.34, .006, .05), 0, 1, 'caseb') for y in (1, -1)] + [box((x - .228, 0, z + .135), (.02, .07, .05), 0, 1, 'steel')]
    return o

def moto():
    import vehicles_moto as M
    gs, piv = M.moto(); gs = [g for g in flat(gs) if g.mat not in ('disc4', 'white') and not g.node.startswith('wheel')]; next(g for g in gs if g.node == 'rider' and g.mat == 'jacket').mat = 'vest'      # the body of the rider without collar and sleeves; no number on the tank
    g = gather(gs); sd = ao_colors(g, (), rays=20); src = {}
    MATS['paint'] = dict(kind='paint', color=(.30, .012, .014), rough=.3)                       # the tank; fleet.js gives it another colour
    for (n, m), (P, N, U) in g.items():
        c = sd[(n, m)]
        if n in ('mirror_left', 'mirror_right') or m in ('face', 'mirror'): m = 'grey'
        if n == 'rider' or n == 'moto_hands': k = 'rider'
        else: k = n if n.startswith('wheel') else 'body'
        if m == 'paint2': m = 'paint'
        if m in ('vest', 'helmet'): m = 'cloth2'
        if m in ('clear',): continue
        src.setdefault((k, m), []).append((P, U * 0, c))
    src = {k: tuple(np.concatenate(z) for z in zip(*v)) for k, v in src.items()}
    print({k: len(v[0]) // 3 for k, v in src.items()})
    # who sits behind: the rider once more, further back and a little higher, arms closer together (hands at the hips of the one in front), other clothes, no vest
    pas = {}
    for (n, m), (P, U, C) in src.items():
        if n != 'rider': continue
        P = P.copy(); m2 = {'jacket': 'shirt2', 'strip': 'shirt2', 'glove': 'skin', 'jeans': 'jeans2', 'boot': 'boot'}.get(m, m); a = sst_(.22, .62, P[:, 0]) * (P[:, 2] > .95); P[:, 1] *= 1 - .44 * a; P[:, 2] -= .10 * a; P[:, 0] -= .13 * a; leg = (P[:, 2] < .9); P[:, 2] += np.where(leg, .035, .055); P[:, 0] = P[:, 0] - .375 - .05 * leg * sst_(.8, .4, P[:, 2])
        if m == 'cloth2':                                          # the vest of the rider becomes the shirt of the passenger, the helmet stays
            t = P.reshape(-1, 3, 3)[:, :, 2].mean(1).repeat(3); z = 1.47 + .055; lo = t < z
            for sel, mm in ((lo, 'shirt2'), (~lo, 'cloth2')): pas.setdefault(('pas', mm), []).append((P[sel], U[sel], C[sel]))
            continue
        pas.setdefault(('pas', m2), []).append((P, U, C))
    pas = {k: tuple(np.concatenate(z) for z in zip(*v)) for k, v in pas.items()}
    q = dict(wb=1.35, ro=.35); forms = []; mm = {'gaiter': 'black', 'engine': 'steel'}
    for D, (a, b, c, small) in enumerate(((1700, 1050, 760, .025), (600, 380, 280, .06), (260, 210, 160, .12))):
        out = {}
        for (n, cnt) in (('body', a), ('rider', b), ('pas', c)):
            s = {k: v for k, v in {**src, **pas}.items() if k[0] == n and not (D and k[1] in ('plate_r', 'left', 'right', 'white', 'disc4') and D == 2)}
            for k, v in fit(s, cnt, dict(cloth2=1.9 if n != 'pas' else 4, paint=1.4, jacket=1.1, chrome=.6, black=.7, rubber=.6, engine=.7, plate_r=9, tail=2, visor=1.2), small if n not in ('rider', 'pas') else small * .8).items():
                nn = 'pas%d' % D if n == 'pas' else 'body'; e = (nn, mm.get(k[1], k[1])); out[e] = v if e not in out else tuple(np.concatenate([x, y]) for x, y in zip(out[e], v))
        for nm, R, w, rim, x in (('wheel_f', M.RF, .078, .262, 1.35), ('wheel_r', M.R, .104, .222, 0)):
            w_ = gather([p.move(x, 0, R) for p in spoked(R, w, rim, D)]); sd2 = ao_colors(w_, (), rays=8)
            for k, (P, N, U) in w_.items(): e = (nm if D == 0 else 'body', k[1]); v = (P, N, U * 0, sd2[k]); out[e] = v if e not in out else tuple(np.concatenate([x_, y_]) for x_, y_ in zip(out[e], v))
        for (n, m), (P, N, U) in gather(case(D)).items(): out[('case%d' % D, m)] = (P, N, U * 0, ao_colors({(n, m): (P, N, U)}, (), rays=8)[(n, m)])
        forms.append(pack(out, q)); print(D, {k: len(v[0]) // 3 for k, v in forms[-1].items()})
    MATS['paint2'].pop('map', None); T.write(os.path.join(OUT, 'traffic-moto.glb'), forms, {k: v for k, v in piv.items() if k.startswith('wheel')})
def sst_(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)

if __name__ == '__main__':
    reset()
    for k in sys.argv[1:]: moto() if k == 'moto' else slim(k) if k in T.KINDS else big(k)
