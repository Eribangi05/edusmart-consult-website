"""The view all round the training ground: green hills with houses (invented, not a survey of Kigali). Cycles, equirectangular strip -4..+14 degrees."""
import bpy, math, random, sys, numpy as np
from mathutils import Matrix, Vector
from world_common import *
W = int(sys.argv[1]) if len(sys.argv) > 1 else 8192; LO, HI = -4., 14.; random.seed(3); rnd = random.random
bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene
SUN = Vector((-.42, -.36, .8)).normalized()                                   # same sun as the simulator; Blender y = - simulator z

def haze(mat, bsdf):
    """Air between: more pale blue with distance."""
    t = mat.node_tree; n = t.nodes; lp = n.new('ShaderNodeLightPath'); mr = n.new('ShaderNodeMapRange'); mr.inputs[1].default_value = 200; mr.inputs[2].default_value = 2600; mr.inputs[3].default_value = .10; mr.inputs[4].default_value = .86
    em = n.new('ShaderNodeEmission'); em.inputs[0].default_value = (.44, .60, .82, 1); em.inputs[1].default_value = .95; mx = n.new('ShaderNodeMixShader'); out = n.new('ShaderNodeOutputMaterial')
    t.links.new(lp.outputs['Ray Length'], mr.inputs[0]); t.links.new(mr.outputs[0], mx.inputs[0]); t.links.new(bsdf.outputs[0], mx.inputs[1]); t.links.new(em.outputs[0], mx.inputs[2]); t.links.new(mx.outputs[0], out.inputs[0])
def mat(name, col=None, build=None):
    m = bpy.data.materials.new(name); m.use_nodes = True; t = m.node_tree; t.nodes.clear(); b = t.nodes.new('ShaderNodeBsdfDiffuse')
    if build: t.links.new(build(t), b.inputs[0])
    else: b.inputs[0].default_value = (*col, 1)
    haze(m, b); return m
def ramp(t, fac, cols):
    r = t.nodes.new('ShaderNodeValToRGB'); e = r.color_ramp.elements
    for i, (p, c) in enumerate(cols):
        q = e[i] if i < 2 else e.new(p); q.position = p; q.color = (*c, 1)
    t.links.new(fac, r.inputs[0]); return r.outputs[0]
def ground(t):
    g = t.nodes.new('ShaderNodeTexNoise'); g.inputs['Scale'].default_value = .012; g.inputs['Detail'].default_value = 9; c = t.nodes.new('ShaderNodeTexCoord'); t.links.new(c.outputs['Object'], g.inputs['Vector'])
    return ramp(t, g.outputs[0], [(.36, (.035, .075, .022)), (.5, (.075, .125, .038)), (.60, (.13, .16, .055)), (.68, (.30, .16, .085))])
def perobj(cols):
    def f(t): i = t.nodes.new('ShaderNodeObjectInfo'); r = ramp(t, i.outputs['Random'], cols); r.node.color_ramp.interpolation = 'CONSTANT'; return r
    return f
WALL = mat('wall', build=perobj([(0, (.78, .72, .60)), (.25, (.86, .84, .78)), (.45, (.62, .36, .22)), (.62, (.80, .62, .42)), (.78, (.45, .23, .14)), (.9, (.60, .66, .70))]))
ROOF = mat('roof', build=perobj([(0, (.33, .085, .045)), (.34, (.24, .07, .045)), (.55, (.44, .16, .08)), (.70, (.36, .36, .37)), (.82, (.20, .12, .09)), (.92, (.12, .20, .33))]))
WIN = mat('win', (.05, .06, .08))
def leaf(t):
    i = t.nodes.new('ShaderNodeObjectInfo'); g = t.nodes.new('ShaderNodeTexNoise'); g.inputs['Scale'].default_value = .9; c = t.nodes.new('ShaderNodeTexCoord'); t.links.new(c.outputs['Object'], g.inputs['Vector'])
    a = t.nodes.new('ShaderNodeMath'); a.operation = 'MULTIPLY_ADD'; a.inputs[1].default_value = .5; t.links.new(i.outputs['Random'], a.inputs[0]); t.links.new(g.outputs[0], a.inputs[2]); return ramp(t, a.outputs[0], [(.3, (.018, .05, .012)), (.6, (.045, .10, .022)), (.95, (.10, .16, .04))])
LEAF = mat('leaf', build=leaf); GRD = mat('ground', build=ground)

def mesh(name, v, f, mats, idx): m = bpy.data.meshes.new(name); m.from_pydata(v, [], f); [m.materials.append(k) for k in mats]; m.polygons.foreach_set('material_index', idx); m.update(); return m
def house(w, d, h, rh, fl=1):
    e = .5; v = [(x * w / 2, y * d / 2, z) for z in (-6, h) for x, y in ((-1, -1), (1, -1), (1, 1), (-1, 1))]; f = [(0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)]; i = [0] * 4; b = len(v)
    if rh: v += [(-w / 2 - e, -d / 2 - e, h - .1), (w / 2 + e, -d / 2 - e, h - .1), (w / 2 + e, d / 2 + e, h - .1), (-w / 2 - e, d / 2 + e, h - .1), (-w / 2 + d / 2, 0, h + rh), (w / 2 - d / 2, 0, h + rh)]; f += [(b, b + 1, b + 5, b + 4), (b + 1, b + 2, b + 5), (b + 2, b + 3, b + 4, b + 5), (b + 3, b, b + 4)]; i += [1] * 4
    else: f.append((4, 5, 6, 7)); i.append(0)
    for k in range(fl):
        for s, L, D in ((0, w, d), (1, d, w)):
            n = max(2, int(L / 2.8))
            for j in range(n):
                for q in (-1, 1):
                    c = (j + .5) / n * L - L / 2; z = k * 3 + 1; p = [(c - .6, z), (c + .6, z), (c + .6, z + 1.3), (c - .6, z + 1.3)]; o = q * (D / 2 + .05); b = len(v); v += [(x, o, zz) if not s else (o, x, zz) for x, zz in p]; f.append((b, b + 1, b + 2, b + 3)); i.append(2)
    return mesh('h', v, f, [WALL, ROOF, WIN], i)
HOUSE = [house(11, 8, 3.2, 2.4), house(14, 9, 3.4, 2.8), house(9, 8, 3, 2.2), house(12, 9, 6.4, 2.6, 2), house(16, 10, 6.4, 3, 2)]; FLAT = [house(20, 12, 13, 0, 4), house(26, 13, 16, 0, 5), house(16, 12, 10, 3, 3)]
def blob(seed, sx, sz):
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=3, radius=1); o = bpy.context.object; r = random.Random(seed); ph = [(Vector((r.gauss(0, 1), r.gauss(0, 1), r.gauss(0, 1))) * 3.2, r.random() * 6) for _ in range(7)]
    for v in o.data.vertices: k = 1 + sum(math.sin(v.co.dot(a) + b) for a, b in ph) * .055; v.co = Vector((v.co.x * sx * k, v.co.y * sx * k, v.co.z * sz * k + sz * .85))
    o.data.materials.append(LEAF); o.data.polygons.foreach_set('use_smooth', [True] * len(o.data.polygons)); m = o.data; bpy.data.objects.remove(o); return m
TREE = [blob(1, 3.6, 3.3), blob(2, 4.4, 3.6), blob(3, 3, 4.6), blob(4, 1.9, 5.8)]

N = [(random.uniform(-1, 1), random.uniform(-1, 1), random.random() * 6.3) for _ in range(40)]
def height(x, y):
    r = math.hypot(x, y); a = math.atan2(y, x)
    ridge = 118 + 62 * math.sin(a * 2 + .6) + 40 * math.sin(a * 3 + 2.1) + 24 * math.sin(a * 5 + .4) + 14 * math.sin(a * 9 + 1) + 7 * math.sin(a * 17 + 2)
    far = 330 + 90 * math.sin(a * 2 + 3.4) + 60 * math.sin(a * 4 + 1) + 30 * math.sin(a * 7)
    s = lambda p, q: (lambda t: t * t * (3 - 2 * t))(min(1, max(0, (r - p) / (q - p))))
    h = -16 + s(330, 1500) * ridge - s(1500, 2300) * ridge * .5 + s(2200, 4300) * far
    for i, (p, q, f) in enumerate(N): k = .0016 * 1.13 ** (i % 16); h += math.sin((x * p + y * q) * k * 4 + f) * 2.6 * min(1, r / 900)
    return h
nr, na = 150, 720; rs = [150 * (4600 / 150) ** (i / (nr - 1)) for i in range(nr)]; V = []
for r in rs:
    for j in range(na): a = j / na * 2 * math.pi; x, y = r * math.cos(a), r * math.sin(a); V.append((x, y, height(x, y)))
F = [(i * na + j, i * na + (j + 1) % na, (i + 1) * na + (j + 1) % na, (i + 1) * na + j) for i in range(nr - 1) for j in range(na)]
o = bpy.data.objects.new('land', mesh('land', V, F, [GRD], [0] * len(F))); sc.collection.objects.link(o)
def put(m, x, y, s, rot, dz=0): o = bpy.data.objects.new('i', m); o.matrix_world = Matrix.Translation((x, y, height(x, y) + dz)) @ Matrix.Rotation(rot, 4, 'Z') @ Matrix.Scale(s, 4); sc.collection.objects.link(o)
def town(x, y): return math.sin(x * .0052 + 1) * math.sin(y * .0047 + .5) + .7 * math.sin(x * .011 + y * .009) + .35
n = 0
while n < 8600:
    r = 380 + 2700 * rnd() ** 1.25; a = rnd() * 6.2832; x, y = r * math.cos(a), r * math.sin(a)
    if town(x, y) < rnd() * 1.5 - .45: continue
    big = rnd() < .055; put(random.choice(FLAT if big else HOUSE), x, y, random.uniform(.85, 1.15), round(a / .4) * .4 + random.gauss(0, .2) + (1.57 if rnd() < .5 else 0)); n += 1
for i in range(26000):
    near = rnd() < .16; r = 210 + 190 * rnd() if near else 330 + 3000 * rnd() ** 1.2; a = rnd() * 6.2832; x, y = r * math.cos(a), r * math.sin(a); put(random.choice(TREE[:2] * 4 + TREE[2:3] if near else TREE), x, y, random.uniform(.55, 1.25) * (1 + r / 5000), rnd() * 6)
print('objects', len(sc.objects))
L = bpy.data.lights.new('s', 'SUN'); L.energy = 4.2; L.angle = .01; L.color = (1, .95, .86); lo = bpy.data.objects.new('s', L); lo.rotation_mode = 'QUATERNION'; lo.rotation_quaternion = SUN.to_track_quat('Z', 'Y'); sc.collection.objects.link(lo)
w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; bg = next(q for q in w.node_tree.nodes if q.type == 'BACKGROUND'); bg.inputs[0].default_value = (.45, .62, .9, 1); bg.inputs[1].default_value = .75
c = bpy.data.cameras.new('c'); co = bpy.data.objects.new('c', c); sc.collection.objects.link(co); sc.camera = co; co.location = (0, 0, 1.5); co.rotation_euler = (math.pi / 2, 0, -math.pi / 2)   # looks along +x
c.type = 'PANO'; c.clip_end = 9000; q = c if hasattr(c, 'panorama_type') else c.cycles; q.panorama_type = 'EQUIRECTANGULAR'; q.latitude_min, q.latitude_max = math.radians(LO), math.radians(HI); q.longitude_min, q.longitude_max = -math.pi, math.pi
sc.render.engine = 'CYCLES'; sc.render.threads_mode = 'FIXED'; sc.render.threads = 2; sc.cycles.samples = 40; sc.cycles.use_denoising = True; sc.cycles.max_bounces = 2; sc.render.film_transparent = True; sc.render.resolution_x = W; sc.render.resolution_y = W // 16; sc.render.resolution_percentage = 100
sc.view_settings.view_transform = 'AgX'; sc.view_settings.look = 'AgX - Medium High Contrast'; sc.view_settings.exposure = .25; sc.render.image_settings.file_format = 'PNG'; sc.render.image_settings.color_mode = 'RGBA'; sc.render.filepath = TMP + '/hills.png'
bpy.ops.render.render(write_still=True)
# u = 0 at the simulator's +x and grows to the right (z+): the camera's centre is +x, left edge = -180
im = Image.open(TMP + '/hills.png').resize((4096, 256), Image.LANCZOS); a = np.roll(np.asarray(im), im.width // 2, 1); save('hills.webp', Image.fromarray(a), 80, exact=False)
