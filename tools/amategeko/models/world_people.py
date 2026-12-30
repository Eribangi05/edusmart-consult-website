"""People on foot and a cow for the road scenes (amategeko/scene3d.js): invented, no real person. A man, a woman, a school child.
Smooth solids (signed distances, from world_examiner.py) made into light meshes; the colours and the soft shade are stored in the corners, no picture.
Every limb is an object of its own with its origin in the joint. Material "coat" is white: the scene gives it the colour of the shirt or the dress.
x forward, y left, z up.   python world_people.py"""
import os, re, sys
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
exec(open(os.path.join(HERE, 'world_examiner.py')).read().split('\nPARTS = dict(')[0])          # the tools and the body, not the examiner's clothes
COAT = V3(1, 1, 1); SK = V3(.155, .068, .036); DARK = V3(.012, .011, .010); HAIR = V3(.010, .008, .007)
SRm, SLm = (-.012, -.19, 1.405), (-.012, .19, 1.405); ERm, ELm = (-.02, -.215, 1.135), (-.02, .215, 1.135); WRm, WLm = (.02, -.222, .895), (.02, .222, .895)
def hair(P): d = ell(P + V3(0, 0, DOWN), (-.018, 0, 1.735), (.103, .083, .092)); return smax(d, -(P[:, 2] - 1.625 - np.maximum(0, P[:, 0]) * 1.05) , .01) - waves(P, 60, 90) * .0015
def wrap(P): Q = P + V3(0, 0, DOWN); d = smin(ell(Q, (-.018, 0, 1.752), (.110, .090, .080)), ell(Q, (-.075, .01, 1.815), (.055, .06, .05)), .05); d = smax(d, -(P[:, 2] - 1.660 - np.maximum(0, P[:, 0]) * .35), .012); return d - waves(P * V3(1, 1, 2.6), 61, 34) * .004
def tee(P): d = smax(torso(P) - .010, .90 - P[:, 2], .01) - waves(P * V3(1, 1, 2.0), 4, 24) * .004; return smax(d, -(cap(P, (.0, 0, 1.50), (.03, 0, 1.56), .070)), .008)
def sleeve(S, E, l=.17, r=.064): S, E = V3(*S), V3(*E); D = (E - S) / np.linalg.norm(E - S); return lambda P: smax(cap(P, S, S + D * l, r, r - .006) - waves(P, 7, 38) * .003, (P - S) @ D - l, .008)
def arm(S, E, r0=.048, r1=.040): return lambda P: cap(P, S, E, r0, r1)
def fore_(E, W, side): f = lambda P: smin(cap(P, E, W, .040, .028), hand(P, W, (.08, 0, -1), (0, side, 0), .35, side), .01); return f
def thigh(s, r0=.094, r1=.066): return lambda P: smin(cap(P, m(HIP, s), m(KNEE, s), r0, r1), ell(P, (0, .055 * s, .945), (.112, .098, .095)), .03) - waves(P * V3(1, 1, 1.4), 20 + s, 30) * .003
def shin(s, r0=.065, r1=.058): return lambda P: smax(cap(P, m(KNEE, s), m(ANK, s), r0, r1) - waves(P, 24 + s, 34) * .0035 * near(P, m(ANK, s), .14), -(P[:, 2] - .085), .006)
def bare(s, a=0, b=1): return lambda P: smin(cap(P, V3(*m(KNEE, s)), m(ANK, s), .053, .036), ell(P, (-.045, .10 * s, .36), (.045, .042, .10)), .03)
def shoe(s): return lambda P: smax(shoes(P), -(P[:, 1] * s), .001)
def skirt(P): z = P[:, 2]; k = np.clip((1.0 - z) / .55, 0, 1); r = np.linalg.norm(P[:, :2] / np.c_[.118 + .060 * k, .160 + .055 * k], axis=1); d = (r - 1) * (.118 + .06 * k) - waves(P * V3(1, 1, .25), 33, 26) * .006 * k; return smax(smax(d, z - 1.02, .01), .43 - z, .01)
def pack(P): return smin(box(P, (-.165, 0, 1.22), (.065, .135, .185), .05), box(P, (-.235, 0, 1.16), (.03, .10, .10), .025), .02) - waves(P, 70, 22) * .003
def straps(P): t = torso(P) - .014; d = np.maximum(np.maximum(t, -(t + .008)), np.abs(np.abs(P[:, 1]) - .105) - .017); return np.maximum(d, 1.12 - P[:, 2])
def neckhead(P): return head(P)
JNT = dict(body=(0, 0, 0), upR=SRm, upL=SLm, foR=ERm, foL=ELm, thR=m(HIP, -1), thL=m(HIP, 1), shR=m(KNEE, -1), shL=m(KNEE, 1)); B = ((-.30, -.30, .40), (.22, .30, 1.90)); AR = lambda s: ((-.14, min(.12 * s, .32 * s), .80), (.14, max(.12 * s, .32 * s), 1.50)); LG = lambda s: ((-.14, min(-.02 * s, .24 * s), .0), (.24, max(-.02 * s, .24 * s), 1.06))
def two(f, k, **q): return [(k + 'R', f(-1), -1, q), (k + 'L', f(1), 1, q)]
def man(col, trouser):
    return [('body', tee, B, .008, 900, COAT), ('body', neckhead, B, .0055, 1500, 'skin'), ('body', hair, B, .008, 260, HAIR), ('body', belt, B, .006, 160, DARK), ('body', lambda P: smax(ell(P, (0, 0, .95), (.120, .166, .125)), P[:, 2] - .975, .01), B, .010, 200, trouser),
        *[(k, sleeve(S, E), AR(s), .008, 160, COAT) for k, S, E, s in (('upR', SRm, ERm, -1), ('upL', SLm, ELm, 1))], *[(k, arm(S, E), AR(s), .008, 130, 'skin') for k, S, E, s in (('upR', SRm, ERm, -1), ('upL', SLm, ELm, 1))], *[(k, fore_(E, W, s), AR(s), .0055, 380, 'skin') for k, E, W, s in (('foR', ERm, WRm, -1), ('foL', ELm, WLm, 1))],
        *[(k, thigh(s), LG(s), .009, 260, trouser) for k, s in (('thR', -1), ('thL', 1))], *[(k, shin(s), LG(s), .009, 200, trouser) for k, s in (('shR', -1), ('shL', 1))], *[(k, shoe(s), LG(s), .006, 240, DARK) for k, s in (('shR', -1), ('shL', 1))]]
def woman():
    w = V3(.62, .30, .08); return [('body', tee, B, .008, 800, COAT), ('body', skirt, B, .009, 700, 'cloth'), ('body', neckhead, B, .0055, 1500, 'skin'), ('body', wrap, B, .008, 420, 'cloth'),
        *[(k, sleeve(S, E, .20, .066), AR(s), .008, 160, COAT) for k, S, E, s in (('upR', SRm, ERm, -1), ('upL', SLm, ELm, 1))], *[(k, arm(S, E, .046, .037), AR(s), .008, 130, 'skin') for k, S, E, s in (('upR', SRm, ERm, -1), ('upL', SLm, ELm, 1))], *[(k, fore_(E, W, s), AR(s), .0055, 380, 'skin') for k, E, W, s in (('foR', ERm, WRm, -1), ('foL', ELm, WLm, 1))],
        *[(k, thigh(s, .07, .056), LG(s), .009, 120, 'skin') for k, s in (('thR', -1), ('thL', 1))], *[(k, bare(s), LG(s), .008, 200, 'skin') for k, s in (('shR', -1), ('shL', 1))], *[(k, shoe(s), LG(s), .006, 200, DARK) for k, s in (('shR', -1), ('shL', 1))]]
def child():
    n = V3(.018, .035, .11); return [('body', tee, B, .008, 700, COAT), ('body', neckhead, B, .0055, 1300, 'skin'), ('body', hair, B, .008, 240, HAIR), ('body', pack, B, .009, 380, V3(.02, .06, .20)), ('body', straps, B, .007, 260, V3(.02, .06, .20)), ('body', lambda P: smax(ell(P, (0, 0, .95), (.120, .166, .125)), P[:, 2] - .985, .01), B, .010, 200, n),
        *[(k, sleeve(S, E, .19, .068), AR(s), .008, 160, COAT) for k, S, E, s in (('upR', SRm, ERm, -1), ('upL', SLm, ELm, 1))], *[(k, arm(S, E, .044, .036), AR(s), .008, 130, 'skin') for k, S, E, s in (('upR', SRm, ERm, -1), ('upL', SLm, ELm, 1))], *[(k, fore_(E, W, s), AR(s), .0055, 360, 'skin') for k, E, W, s in (('foR', ERm, WRm, -1), ('foL', ELm, WLm, 1))],
        *[(k, thigh(s, .098, .080), LG(s), .009, 240, n) for k, s in (('thR', -1), ('thL', 1))], *[(k, bare(s), LG(s), .008, 200, 'skin') for k, s in (('shR', -1), ('shL', 1))], *[(k, shoe(s), LG(s), .006, 220, DARK) for k, s in (('shR', -1), ('shL', 1))]]
# ---------- an Ankole cow: long horns, chestnut with white
def cowbody(P):
    d = smin(ell(P, (.02, 0, 1.03), (.62, .27, .33)), ell(P, (.52, 0, 1.07), (.27, .215, .31)), .15); d = smin(d, ell(P, (-.55, 0, 1.12), (.28, .235, .26)), .12); d = smin(d, ell(P, (.48, 0, 1.36), (.17, .09, .10)), .10); d = smin(d, cap(P, (.62, 0, 1.20), (1.02, 0, 1.47), .150, .085, (1, .72, 1)), .10); d = smin(d, ell(P, (.70, 0, .92), (.12, .035, .20)), .08)
    d = smin(d, cap(P, (1.02, 0, 1.50), (1.32, 0, 1.36), .088, .052, (1, .86, 1)), .05); Q = np.c_[P[:, 0], np.abs(P[:, 1]), P[:, 2]]; d = smin(d, cap(Q, (1.0, .09, 1.52), (.96, .23, 1.49), .030, .020, (1.4, 1, .8)), .02); d = smin(d, ell(P, (1.35, 0, 1.345), (.045, .050, .045)), .02); d = smin(d, ell(P, (-.30, 0, .74), (.12, .09, .07)), .05); d = smin(d, ell(Q, (-.62, .10, 1.24), (.12, .08, .08)), .06)
    return d - waves(P, 80, 9) * .008
def tail(P): d = cap(P, (-.80, 0, 1.24), (-.88, 0, .72), .026, .014); return smin(d, ell(P, (-.885, 0, .58), (.03, .028, .13)), .03)
def horns(P):
    Q = np.c_[P[:, 0], np.abs(P[:, 1]), P[:, 2]]; L = [(1.0, .05, 1.57), (.99, .20, 1.70), (1.0, .36, 1.92), (1.03, .43, 2.16), (1.07, .40, 2.36)]; r = [.044, .042, .033, .021, .006]; d = 9
    for i in range(4): d = smin(d, cap(Q, L[i], L[i + 1], r[i], r[i + 1]), .012) if i else cap(Q, L[0], L[1], r[0], r[1])
    return d
def cowleg(x, s, hind):
    def f(P): k = (x + (-.05 if hind else .02), .15 * s, .56); d = cap(P, (x, .13 * s, .95), k, .125, .062); d = smin(d, cap(P, k, (x + .01, .15 * s, .14), .050, .040), .04); return d
    return f
def hoof(x, s): return lambda P: smax(cap(P, (x + .015, .15 * s, .12), (x + .045, .15 * s, .03), .050, .058), -P[:, 2] + .004, .005)
CJ = dict(body=(0, 0, 0), l1=(.52, .13, .95), l2=(.52, -.13, .95), l3=(-.60, .13, .95), l4=(-.60, -.13, .95)); CB_ = ((-1.0, -.34, .45), (1.45, .34, 1.72))
def cow():
    o = [('body', cowbody, CB_, .016, 1500, 'hide'), ('body', tail, ((-1.0, -.08, .40), (-.7, .08, 1.32)), .010, 160, 'hide'), ('body', horns, ((.9, -.5, 1.5), (1.15, .5, 2.4)), .010, 420, V3(.55, .49, .36))]
    for k, x, s, h in (('l1', .52, 1, 0), ('l2', .52, -1, 0), ('l3', -.60, 1, 1), ('l4', -.60, -1, 1)): o += [(k, cowleg(x, s, h), ((x - .22, min(0, .3 * s), 0), (x + .22, max(0, .3 * s), 1.12)), .012, 260, 'hide'), (k, hoof(x, s), ((x - .1, min(0, .3 * s), 0), (x + .16, max(0, .3 * s), .22)), .009, 80, V3(.02, .016, .013))]
    return o
def paintof(c, V, fn):
    n = len(V); one = np.ones((n, 1)); g = waves(V, 50, 90)[:, None]
    if isinstance(c, np.ndarray): return one * c * (1 + .06 * g)
    if c == 'skin': return colour_head(V) if V[:, 2].max() > 1.55 and V[:, 2].min() > 1.35 else SK * (1 + .08 * waves(V, 54, 70)[:, None])
    if c == 'cloth': a = np.arctan2(V[:, 1], V[:, 0]); p = np.sin(a * 9 + V[:, 2] * 7) * np.sin(V[:, 2] * 46); q = np.sin(a * 9 + 1.4) * np.sin(V[:, 2] * 46 + 1.6); k = one * V3(.05, .10, .26); k[p > .25] = V3(.66, .36, .05); k[q > .62] = V3(.60, .10, .05); return k
    if c == 'hide': w = np.clip((waves(V, 91, 3.4) - .10) / .06, 0, 1)[:, None] * (V[:, 2] < 1.40)[:, None]; b = V3(.175, .062, .024) * (1 + .22 * waves(V, 92, 14)[:, None]); k = b * (1 - w) + V3(.60, .54, .46) * w; mz = np.exp(-((V - V3(1.38, 0, 1.33)) ** 2).sum(1) / .0045)[:, None]; e = np.exp(-(((np.c_[V[:, 0], np.abs(V[:, 1]), V[:, 2]]) - V3(1.10, .085, 1.49)) ** 2).sum(1) / .0005)[:, None]; return (k * (1 - mz) + V3(.03, .02, .016) * mz) * (1 - e * .95)
def colour_head(V): return colour('head', V - V3(0, 0, DOWN))
src = open(os.path.join(HERE, 'world_examiner.py')).read(); exec(src[src.index('def colour(k, V):'):src.index('\nROUGH = dict(')].replace('NAVY', 'DARK').replace('SKIN', 'SK'))

bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; made = []
MATS = {k: bpy.data.materials.new(k) for k in ('coat', 'skinny')}
for k, x in MATS.items(): x['kind'] = 'coat' if k == 'coat' else 'lit'; x['rough'] = .8; x['color'] = [1., 1., 1.]
def figure(name, L, joints):
    fns = [q[1] for q in L]
    for j, J in joints.items():
        verts, faces, cols, mats, n0 = [], [], [], [], 0
        for k, fn, (lo, hi), h, tri, c in L:
            if k != j: continue
            V, F = nets(fn, lo, hi, h); me = bpy.data.meshes.new('x'); me.from_pydata(V.tolist(), [], F.tolist()); o = bpy.data.objects.new('x', me); sc.collection.objects.link(o); md = o.modifiers.new('d', 'DECIMATE'); md.ratio = min(1, tri / (len(F) * 2)); dg = bpy.context.evaluated_depsgraph_get(); ev = o.evaluated_get(dg).to_mesh(); ev.calc_loop_triangles()
            v = np.empty(len(ev.vertices) * 3, 'f4'); ev.vertices.foreach_get('co', v); v = v.reshape(-1, 3).astype('f8'); f = np.empty(len(ev.loop_triangles) * 3, 'i4'); ev.loop_triangles.foreach_get('vertices', f); f = f.reshape(-1, 3); nn = np.empty(len(v) * 3, 'f4'); ev.vertices.foreach_get('normal', nn); nn = nn.reshape(-1, 3)
            col = paintof(c, v, fn); ao = np.ones(len(v))                          # soft shade: how close the other surfaces are along the normal
            for t in (.03, .07, .14): q = v + nn * t; d = np.min([np.clip(z(q), -.2, 9) for z in fns], axis=0); ao -= np.clip(1 - d / t, 0, 1) * .28
            col = np.clip(col * np.clip(ao, .25, 1)[:, None] * (1 + .10 * nn[:, 2:3]), 0, 1); verts.append(v - V3(*J)); faces.append(f + n0); cols.append(col); mats += [0 if c is COAT else 1] * len(f); n0 += len(v); bpy.data.objects.remove(o)
        V = np.concatenate(verts); F = np.concatenate(faces); C = np.concatenate(cols); me = bpy.data.meshes.new(f'fig_{name}_{j}'); me.from_pydata(V.tolist(), [], F.tolist()); me.update(); a = me.color_attributes.new('Color', 'FLOAT_COLOR', 'POINT'); a.data.foreach_set('color', np.c_[C, np.ones(len(C))].astype('f4').ravel()); me.polygons.foreach_set('use_smooth', [True] * len(F)); me.materials.append(MATS['coat']); me.materials.append(MATS['skinny']); me.polygons.foreach_set('material_index', mats); o = bpy.data.objects.new(f'fig_{name}_{j}', me); sc.collection.objects.link(o); o.location = V3(*J); made.append(o); print(o.name, len(F))
figure('man', man(None, V3(.018, .022, .034)), JNT); figure('woman', woman(), JNT); figure('child', child(), JNT); figure('cow', cow(), CJ)
bpy.ops.object.select_all(action='DESELECT'); [o.select_set(True) for o in made]
bpy.ops.export_scene.gltf(filepath=OUT + '/people.glb', export_format='GLB', use_selection=True, export_extras=True, export_yup=True, export_animations=False, export_image_format='NONE', export_vertex_color='ACTIVE', export_all_vertex_colors=True, export_texcoords=False); print('people.glb', os.path.getsize(OUT + '/people.glb') // 1024, 'KB')
