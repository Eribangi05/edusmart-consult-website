"""Leaves, twigs and light shared by world_flora.py (needs bpy 4.5, numpy, Pillow). Blender axes: x right, y away from the camera, z up."""
import bpy, math, numpy as np
from mathutils import Vector
from world_common import *
bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene
def unit(a): a = np.asarray(a, float); return a / (np.linalg.norm(a, axis=-1, keepdims=True) + 1e-9)
def mat(name, trans):
    m = bpy.data.materials.new(name); m.use_nodes = True; t = m.node_tree; t.nodes.clear(); N = t.nodes.new; L = t.links.new; at = N('ShaderNodeVertexColor'); at.layer_name = 'c'
    d = N('ShaderNodeBsdfPrincipled'); d.inputs['Roughness'].default_value = .5; d.inputs['Specular IOR Level'].default_value = .3; L(at.outputs[0], d.inputs['Base Color']); o = N('ShaderNodeOutputMaterial')
    if not trans: L(d.outputs[0], o.inputs[0]); return m
    g = N('ShaderNodeBsdfTranslucent'); h = N('ShaderNodeHueSaturation'); h.inputs['Hue'].default_value = .48; h.inputs['Value'].default_value = 1.5; L(at.outputs[0], h.inputs['Color']); L(h.outputs[0], g.inputs[0]); x = N('ShaderNodeMixShader'); x.inputs[0].default_value = trans; L(d.outputs[0], x.inputs[1]); L(g.outputs[0], x.inputs[2]); L(x.outputs[0], o.inputs[0]); return m
LEAF, WOOD = mat('leaf', .35), mat('wood', 0)
def put(Q, C, m=None):
    """Quads Q (n,4,3) with a colour each, as one object."""
    Q = np.asarray(Q, 'f4'); C = np.clip(np.asarray(C, 'f4'), 0, 1); n = len(Q); me = bpy.data.meshes.new('m'); me.vertices.add(n * 4); me.vertices.foreach_set('co', Q.ravel()); me.loops.add(n * 4); me.loops.foreach_set('vertex_index', np.arange(n * 4)); me.polygons.add(n); me.polygons.foreach_set('loop_start', np.arange(0, n * 4, 4)); me.update(calc_edges=True)
    a = me.color_attributes.new('c', 'FLOAT_COLOR', 'POINT'); a.data.foreach_set('color', np.c_[np.repeat(C, 4, 0), np.ones(n * 4)].astype('f4').ravel()); me.materials.append(m or LEAF); o = bpy.data.objects.new('o', me); sc.collection.objects.link(o); return o
def leaf(P, D, S, W, C, r, side=None, fold=.18, tip=.0):
    """One leaf of two folded quads (rhombus) for each P, along D, S long, W wide; side = direction of its breadth."""
    P, D = np.asarray(P, float), unit(D); n = len(P); S = np.broadcast_to(S, n)[:, None]; side = None if side is None else np.resize(np.asarray(side, float), (n, 3)); W = np.broadcast_to(W, n)[:, None]
    q = r.normal(0, 1, (n, 3)) if side is None else np.asarray(side, float); q = unit(q - D * (q * D).sum(1)[:, None]); u = np.cross(D, q); a, b = P + D * S * .32, P + D * S * .72; e = P + D * S - np.array([0, 0, 1]) * S * tip
    k = u * W * fold; Q = np.concatenate([np.stack([P, a + q * W * .5 + k, a, P], 1), np.stack([P, a, a - q * W * .5 + k, P], 1), np.stack([a, a + q * W * .5 + k, b + q * W * .38 + k, b], 1), np.stack([a, b, b - q * W * .38 + k, a - q * W * .5 + k], 1), np.stack([b, b + q * W * .38 + k, e, e], 1), np.stack([b, e, e, b - q * W * .38 + k], 1)]); put(Q, np.tile(C, (6, 1)))
def twig(P, r0, r1, col, seg=5):
    """A bent round stick through the points P."""
    P = np.asarray(P, float); Q = []; n = len(P)
    for i in range(n - 1):
        d = unit(P[i + 1] - P[i]); u = unit(np.cross(d, [.01, .3, 1])); w = np.cross(d, u); a, b = r0 + (r1 - r0) * i / (n - 1), r0 + (r1 - r0) * (i + 1) / (n - 1)
        for k in range(seg): t = [k / seg * 2 * math.pi, (k + 1) / seg * 2 * math.pi]; e = [u * math.cos(z) + w * math.sin(z) for z in t]; Q.append([P[i] + e[0] * a, P[i] + e[1] * a, P[i + 1] + e[1] * b, P[i + 1] + e[0] * b])
    put(Q, np.tile(col, (len(Q), 1)), WOOD)
def two(a, b, n, r, v=.22): t = r.random(n)[:, None]; return (np.array(a) * (1 - t) + np.array(b) * t) * r.uniform(1 - v, 1 + v, n)[:, None]
def clear(): [bpy.data.objects.remove(o) for o in list(sc.objects) if o.type == 'MESH']; [bpy.data.meshes.remove(m) for m in list(bpy.data.meshes) if not m.users]

L_ = bpy.data.lights.new('s', 'SUN'); lo = bpy.data.objects.new('s', L_); sc.collection.objects.link(lo); lo.rotation_mode = 'QUATERNION'
w_ = bpy.data.worlds.new('w'); sc.world = w_; w_.use_nodes = True; bg = next(q for q in w_.node_tree.nodes if q.type == 'BACKGROUND')
c_ = bpy.data.cameras.new('c'); c_.type = 'ORTHO'; co = bpy.data.objects.new('c', c_); sc.collection.objects.link(co); sc.camera = co; co.rotation_mode = 'QUATERNION'
sc.render.engine = 'CYCLES'; sc.render.threads_mode = 'FIXED'; sc.render.threads = 1; sc.cycles.use_denoising = False; sc.cycles.max_bounces = 4; sc.cycles.transparent_max_bounces = 24; sc.render.film_transparent = True; sc.view_settings.view_transform = 'Standard'
sc.render.image_settings.file_format = 'PNG'; sc.render.image_settings.color_mode = 'RGBA'
def light(sun, sky, col=(1, .95, .86), skc=(.72, .84, 1), soft=.03): L_.energy = sun; L_.color = col; L_.angle = soft; bg.inputs[0].default_value = (*skc, 1); bg.inputs[1].default_value = sky
def shot(at, frm, scale, w, h, name, sun=(.42, -.85, 1.25), spp=40, up=None):
    """An orthographic picture: scale = metres across the longer side."""
    from mathutils import Matrix
    co.location = Vector(at) + Vector(frm) * 60; q = Vector(frm).to_track_quat('Z', 'Y'); co.rotation_quaternion = q; lo.rotation_quaternion = Vector(sun).to_track_quat('Z', 'Y'); c_.ortho_scale = scale; c_.clip_end = 200; sc.cycles.samples = spp
    sc.render.resolution_x, sc.render.resolution_y = int(w), int(h); sc.render.filepath = f'{TMP}/{name}.png'; bpy.ops.render.render(write_still=True); return Image.open(f'{TMP}/{name}.png').convert('RGBA')
def bleed(im, n=6):
    """The colour of the edge runs on under the transparent part, so that small copies of the picture get no dark rim."""
    a = np.asarray(im).astype(float) / 255; c, al = a[..., :3], a[..., 3]; W, A = c * al[..., None], al.copy()
    for s in (1, 2, 4, 8, 16, 40)[:n]: b = blur(np.dstack([c * al[..., None], al]), s); m = A < .02; W[m] = b[m][:, :3]; A[m] = np.maximum(b[m][:, 3], 1e-6) * (b[m][:, 3] > 1e-5) + 1e-9 * (b[m][:, 3] <= 1e-5)
    k = al < .5; c = np.where(k[..., None], np.clip(W / np.maximum(A, 1e-6)[..., None], 0, 1), c); return Image.fromarray((np.dstack([c, al]) * 255 + .5).astype('uint8'))
