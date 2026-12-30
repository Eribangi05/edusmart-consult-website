"""Trees, shrub, hedge and long grass as one picture with transparency (atlas 2048 x 1024). Every leaf is a real little leaf, lit by Cycles.
Columns of 512: broad tree, slim young tree, tall tree, shrub; below: the first two from above, hedge (1024 x 256), long grass (1024 x 256)."""
import bpy, math, sys, numpy as np
from mathutils import Vector
from world_common import *
S = float(sys.argv[1]) if len(sys.argv) > 1 else 1
bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene
def mat(name, cols, trans, seed):
    m = bpy.data.materials.new(name); m.use_nodes = True; t = m.node_tree; t.nodes.clear(); N = t.nodes.new; L = t.links.new; at = N('ShaderNodeVertexColor'); at.layer_name = 'c'
    d = N('ShaderNodeBsdfPrincipled'); d.inputs['Roughness'].default_value = .55; d.inputs['Specular IOR Level'].default_value = .35; L(at.outputs[0], d.inputs['Base Color']); o = N('ShaderNodeOutputMaterial')
    if trans:
        g = N('ShaderNodeBsdfTranslucent'); h = N('ShaderNodeHueSaturation'); h.inputs['Hue'].default_value = .47; h.inputs['Value'].default_value = 1.6; L(at.outputs[0], h.inputs['Color']); L(h.outputs[0], g.inputs[0]); x = N('ShaderNodeMixShader'); x.inputs[0].default_value = trans; L(d.outputs[0], x.inputs[1]); L(g.outputs[0], x.inputs[2]); L(x.outputs[0], o.inputs[0])
    else: L(d.outputs[0], o.inputs[0])
    return m
LEAF, BARK = mat('leaf', 0, .38, 1), mat('bark', 0, 0, 2)
def obj(V, F, C, m, smooth=False):
    me = bpy.data.meshes.new('m'); V = np.asarray(V, 'f4'); F = np.asarray(F, 'i4'); me.vertices.add(len(V)); me.vertices.foreach_set('co', V.ravel()); k = F.shape[1]; me.loops.add(F.size); me.loops.foreach_set('vertex_index', F.ravel()); me.polygons.add(len(F)); me.polygons.foreach_set('loop_start', np.arange(0, F.size, k)); me.update(calc_edges=True)
    a = me.color_attributes.new('c', 'FLOAT_COLOR', 'POINT'); a.data.foreach_set('color', np.c_[np.asarray(C), np.ones(len(V))].astype('f4').ravel()); me.materials.append(m); me.polygons.foreach_set('use_smooth', [smooth] * len(F)); o = bpy.data.objects.new('o', me); sc.collection.objects.link(o); return o
def leaves(P, D, size, cols, r, droop=.3, shape=2.2):
    """P positions, D outward directions; one folded leaf (4 triangles -> 2 quads) each."""
    n = len(P); D = D + r.normal(0, .55, (n, 3)); D[:, 2] -= droop; D /= np.linalg.norm(D, axis=1)[:, None]; q = r.normal(0, 1, (n, 3)); q -= D * (q * D).sum(1)[:, None]; q /= np.linalg.norm(q, axis=1)[:, None]; u = np.cross(D, q); s = (size * r.uniform(.6, 1.25, n))[:, None]; w = s / shape
    v = np.stack([P, P + D * s * .5 + q * w * .5 + u * w * .16, P + D * s, P + D * s * .5 - q * w * .5 + u * w * .16], 1).reshape(-1, 3); f = np.arange(n * 4).reshape(n, 4); t = r.random(n)[:, None]; c = np.asarray(cols[0]) * (1 - t) + np.asarray(cols[1]) * t; c = c * r.uniform(.72, 1.25, n)[:, None]; k = r.random(n) < .025; c[k] = cols[2]
    obj(v, f, np.repeat(np.clip(c, 0, 1), 4, 0), LEAF)
def limb(a, b, r0, r1, V, F, C, r, col):
    a, b = np.array(a), np.array(b); d = b - a; d /= np.linalg.norm(d); u = np.cross(d, [0, .3, 1.]); u /= np.linalg.norm(u) + 1e-9; w = np.cross(d, u); n = 9; o = len(V)
    for p, q in ((a, r0), (b, r1)):
        for i in range(n): t = i / n * 2 * math.pi; V.append(p + (u * math.cos(t) + w * math.sin(t)) * q * (1 + .12 * math.sin(3 * t + o))); C.append(np.array(col) * r.uniform(.7, 1.2))
    for i in range(n): F.append((o + i, o + (i + 1) % n, o + n + (i + 1) % n, o + n + i))
NB = dict(broad=6, light=3, tall=3)
def tree(kind, seed):
    r = np.random.default_rng(seed); V, F, C, tips = [], [], [], []; K = dict(broad=dict(h=1.75, up=.36, sp=.78, lv=5, l0=1.22, k=.80, tr=.15), light=dict(h=1.3, up=.80, sp=.42, lv=5, l0=.62, k=.80, tr=.045), tall=dict(h=2.4, up=.72, sp=.55, lv=6, l0=1.35, k=.80, tr=.14))[kind]; col = (.20, .15, .105) if kind != 'tall' else (.36, .31, .25)
    def grow(p, d, l, rad, lv):
        m = p + d * l * .5 + r.normal(0, .06, 3) * l; q = p + d * l; limb(p, m, rad, rad * .86, V, F, C, r, col); limb(m, q, rad * .86, rad * .7, V, F, C, r, col)
        if lv <= 2: tips.append((m, d, .8)); tips.append((q, d, 1))
        if lv == 0: return
        for i in range(3 if lv > 1 or r.random() < .7 else 2):
            e = d * .55 + r.normal(0, K['sp'], 3); e[2] = e[2] * .55 + K['up']; e /= np.linalg.norm(e); grow(q, e, l * K['k'] * r.uniform(.75, 1.15), rad * .62, lv - 1)
        if kind == 'tall' and lv > 2: e = np.array([r.normal(0, .12), r.normal(0, .12), 1.]); grow(q, e / np.linalg.norm(e), l * .92, rad * .72, lv - 1)
    limb((0, 0, -.2), (0, 0, .25), K['tr'] * 1.7, K['tr'] * 1.1, V, F, C, r, col); limb((0, 0, .25), (.05, .02, K['h']), K['tr'] * 1.1, K['tr'] * .85, V, F, C, r, col)
    for i in range(NB[kind]): a = i * 6.283 / NB[kind] + r.random(); d = np.array([math.cos(a) * .7, math.sin(a) * .7, .75]); grow(np.array([.05, .02, K['h'] - .1 * i]), d / np.linalg.norm(d), K['l0'], K['tr'] * .6, K['lv'] - 2)
    if True: grow(np.array([.05, .02, K['h']]), np.array([0, 0, 1.]), K['l0'], K['tr'] * .8, K['lv'] - 1)
    obj(V, F, C, BARK, True); P = np.array([t[0] for t in tips]); D = np.array([t[1] for t in tips]); per = max(6, int((70000 if kind == 'broad' else 9000 if kind == 'light' else 52000) / len(P))); sg = .40 if kind == 'broad' else .17 if kind == 'light' else .30
    P2 = np.repeat(P, per, 0); o = r.normal(0, 1, P2.shape); o /= np.linalg.norm(o, axis=1)[:, None]; P2 = P2 + o * (r.random(len(P2)) ** .5 * sg * 1.9)[:, None] * [1, 1, .7]
    leaves(P2, o * .8 + [0, 0, .25], .145 if kind == 'broad' else .085 if kind == 'light' else .15, dict(broad=[(.035, .095, .018), (.085, .17, .035), (.30, .24, .06)], light=[(.085, .17, .035), (.15, .24, .055), (.36, .30, .07)], tall=[(.05, .11, .045), (.11, .17, .07), (.30, .20, .09)])[kind], r, .3, 2.0 if kind == 'broad' else 2.6 if kind == 'light' else 4)
    print(kind, len(tips), len(P2), P2.min(0), P2.max(0)); return P2.min(0), P2.max(0)
def clear(): [bpy.data.objects.remove(o) for o in list(sc.objects) if o.type == 'MESH']
L = bpy.data.lights.new('s', 'SUN'); L.energy = 4.6; L.angle = .02; L.color = (1, .95, .85); lo = bpy.data.objects.new('s', L); sc.collection.objects.link(lo); lo.rotation_mode = 'QUATERNION'
w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; bg = next(q for q in w.node_tree.nodes if q.type == 'BACKGROUND'); bg.inputs[0].default_value = (.55, .70, .95, 1); bg.inputs[1].default_value = .85
c = bpy.data.cameras.new('c'); c.type = 'ORTHO'; co = bpy.data.objects.new('c', c); sc.collection.objects.link(co); sc.camera = co; co.rotation_mode = 'QUATERNION'
sc.render.engine = 'CYCLES'; sc.render.threads_mode = 'FIXED'; sc.render.threads = 2; sc.cycles.samples = 48; sc.cycles.use_denoising = False; sc.cycles.max_bounces = 5; sc.render.film_transparent = True; sc.view_settings.view_transform = 'AgX'; sc.view_settings.look = 'AgX - Medium High Contrast'; sc.view_settings.exposure = .62
sc.render.image_settings.file_format = 'PNG'; sc.render.image_settings.color_mode = 'RGBA'
def shot(at, frm, scale, w, h, name, sun=(.42, -.85, 1.25)):
    co.location = Vector(at) + Vector(frm) * 40; co.rotation_quaternion = Vector(frm).to_track_quat('Z', 'Y'); lo.rotation_quaternion = Vector(sun).to_track_quat('Z', 'Y'); c.ortho_scale = scale; c.clip_end = 100
    sc.render.resolution_x, sc.render.resolution_y = int(w * S), int(h * S); sc.render.filepath = f'{TMP}/{name}.png'; bpy.ops.render.render(write_still=True); return Image.open(f'{TMP}/{name}.png').convert('RGBA').resize((w, h), Image.LANCZOS)
at = Image.new('RGBA', (2048, 1024)); info = {}
for i, (k, sd) in enumerate((('broad', 4), ('light', 9), ('tall', 2))):
    clear(); lo_, hi = tree(k, sd); r = max(hi[2] + .1, (hi[0] - lo_[0]) * 1.02, (hi[1] - lo_[1]) * 1.0); mx = (lo_[0] + hi[0]) / 2; info[k] = round(float(r), 2)
    at.paste(shot((mx, 0, r / 2), (0, -1, 0), r, 512, 512, k), (i * 512, 0))
    if i < 2: at.paste(shot((mx, (lo_[1] + hi[1]) / 2, 3), (0, 0, 1), r, 512, 512, k + '_top', (-.42, -.36, .9)), (i * 512, 512))
r = np.random.default_rng(3)
# shrub with a few flowers
clear(); n = 42000; o = r.normal(0, 1, (n, 3)); o /= np.linalg.norm(o, axis=1)[:, None]; o[:, 2] = abs(o[:, 2]); k = 1 + .16 * np.sin(o[:, 0] * 6 + 1) * np.sin(o[:, 2] * 7) + .13 * np.sin(o[:, 1] * 5 + o[:, 0] * 4); P = o * (r.uniform(.55, 1, n) * k)[:, None] * [.8, .8, 1.35]
leaves(P, o, .075, [(.04, .10, .02), (.10, .19, .04), (.50, .06, .10)], r, .1, 2); at.paste(shot((0, 0, .98), (0, -1, 0), 2.1, 512, 512, 'shrub'), (1536, 0))
# hedge: 4 m long, repeats
clear(); n = 60000; P = np.c_[r.uniform(-2, 2, n), r.uniform(-.35, .35, n), r.uniform(0, .93, n)]; P = np.r_[P, np.c_[r.uniform(-2, 2, 24000), r.uniform(-.4, .4, 24000), r.normal(.93, .035, 24000)]]; P[:, 1] -= .06 * np.sin(P[:, 0] * np.pi * 1.5) * P[:, 2]; o = np.c_[r.normal(0, .3, len(P)), -np.ones(len(P)) * .8, r.normal(.3, .4, len(P))]
o2 = r.permutation(len(P)); P, o = P[o2], o[o2]; P = np.r_[P, P + [4, 0, 0], P - [4, 0, 0]]; o = np.r_[o, o, o]; leaves(P, o, .075, [(.035, .09, .018), (.085, .17, .034), (.16, .22, .05)], r, .1, 1.9); at.paste(shot((0, 0, .5), (0, -1, 0), 4, 1024, 256, 'hedge'), (1024, 512))
# long grass: 3 m long
clear(); n = 9000; x = r.uniform(-1.5, 1.5, n); P = np.c_[x, r.uniform(-.3, .3, n), np.zeros(n)]; h = r.uniform(.12, .40, n) * (.55 + .45 * np.sin(x * 2 * np.pi / 3 * 2 + 1) * np.sin(x * 2 * np.pi / 3 * 3)) + .10; D = np.c_[r.normal(0, .35, n), r.normal(0, .3, n), np.ones(n)]; V = []; Fq = []; Cc = []
for ox in (-3, 0, 3):
    a = P + [ox, 0, 0]; s = np.c_[np.full(n, .006), np.zeros((n, 2))]; b = len(V) * 4; m = a + D * h[:, None] * .55; t = a + (D * [1.7, 1.7, .93]) * h[:, None]; V.append(np.stack([a - s, a + s, m + s, m - s, m - s * .9, m + s * .9, t + s * .15, t - s * .15], 1).reshape(-1, 3))
V = np.concatenate(V); g = r.random(n)[:, None]; col = np.array([.10, .17, .035]) * (1 - g) + np.array([.26, .30, .09]) * g; dry = r.random(n) < .22; col[dry] = [.45, .37, .17]; obj(V, np.arange(len(V)).reshape(-1, 4), np.tile(np.repeat(col, 8, 0), (3, 1)), LEAF)
at.paste(shot((0, 0, .375), (0, -1, 0), 3, 1024, 256, 'tuft'), (1024, 768))
at.save(TMP + '/trees.png'); print('size of each square in metres', info)
save('trees.webp', at, 46, alpha_quality=40)
