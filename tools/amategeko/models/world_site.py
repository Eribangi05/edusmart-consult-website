"""Buildings beside the training ground (invented): watch tower, long low hall with a veranda, open shelter. Light is baked with the sun of the simulator."""
import bpy, math, sys, numpy as np
from mathutils import Vector, Matrix
from world_common import *
SIZE = int(sys.argv[1]) if len(sys.argv) > 1 else 2048
bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; SUN = Vector((-.42, -.36, .8)).normalized()
def mat(name, col, rough=.85, kind='plain', metal=0, k=1.):
    m = bpy.data.materials.new(name); m.use_nodes = True; t = m.node_tree; t.nodes.clear(); N, L = t.nodes.new, t.links.new; b = N('ShaderNodeBsdfPrincipled'); o = N('ShaderNodeOutputMaterial'); L(b.outputs[0], o.inputs[0]); b.inputs['Roughness'].default_value = rough; b.inputs['Metallic'].default_value = metal; b.inputs['Base Color'].default_value = (*col, 1)
    if kind == 'plain': return m
    c = N('ShaderNodeTexCoord'); mp = N('ShaderNodeMapping'); L(c.outputs['Object'], mp.inputs[0]); n = N('ShaderNodeTexNoise'); n.inputs['Detail'].default_value = 8; L(mp.outputs[0], n.inputs['Vector']); r = N('ShaderNodeValToRGB'); e = r.color_ramp.elements
    if kind == 'wall':      # rain streaks and dust
        mp.inputs['Scale'].default_value = (2.2, 2.2, .35); n.inputs['Scale'].default_value = 1.3; e[0].position = .30; e[1].position = .72; e[0].color = (*[v * .62 for v in col], 1); e[1].color = (*[min(1, v * 1.10) for v in col], 1); L(n.outputs[0], r.inputs[0])
        n2 = N('ShaderNodeTexNoise'); n2.inputs['Scale'].default_value = 9; n2.inputs['Detail'].default_value = 6; L(c.outputs['Object'], n2.inputs['Vector']); mx = N('ShaderNodeMix'); mx.data_type = 'RGBA'; mx.blend_type = 'MULTIPLY'; mx.inputs[0].default_value = .35; L(r.outputs[0], mx.inputs[6]); L(n2.outputs[0], mx.inputs[7])
        s = N('ShaderNodeSeparateXYZ'); L(c.outputs['Object'], s.inputs[0]); z = N('ShaderNodeMapRange'); z.inputs[1].default_value = 0; z.inputs[2].default_value = .55; z.inputs[3].default_value = .55; z.inputs[4].default_value = 1; L(s.outputs[2], z.inputs[0]); m2 = N('ShaderNodeMix'); m2.data_type = 'RGBA'; m2.blend_type = 'MULTIPLY'; m2.inputs[0].default_value = 1; L(mx.outputs[2], m2.inputs[6]); L(z.outputs[0], m2.inputs[7]); L(m2.outputs[2], b.inputs['Base Color'])
    if kind == 'roof': mp.inputs['Scale'].default_value = (1, 1, 1); n.inputs['Scale'].default_value = 1.6; e[0].position = .3; e[1].position = .75; e[0].color = (*[v * .6 for v in col], 1); e[1].color = (*[min(1, v * 1.25) for v in col], 1); L(n.outputs[0], r.inputs[0]); L(r.outputs[0], b.inputs['Base Color'])
    return m
WALL = mat('wall', (.80, .795, .77), kind='wall'); CONC = mat('conc', (.52, .50, .46), kind='wall'); BASE = mat('base', (.20, .215, .24), kind='wall'); ROOF = mat('roof', (.24, .058, .032), .6, 'roof'); GREY = mat('grey', (.38, .39, .40), .45, 'roof', .3); GLASS = mat('glass', (.018, .070, .34), .10); FR = mat('frame', (.78, .78, .76), .5); DOOR = mat('door', (.020, .075, .33), .5); DARK = mat('dark', (.05, .05, .055)); STEEL = mat('steel', (.30, .33, .36), .45, 'plain', .5); FLOOR = mat('floor', (.42, .40, .36), kind='wall')
class Obj:
    def __init__(s, name): s.name, s.V, s.F, s.M, s.mats = name, [], [], [], []
    def poly(s, pts, m): b = len(s.V); s.V += [tuple(p) for p in pts]; s.F.append(tuple(range(b, b + len(pts)))); (s.mats.append(m) if m not in s.mats else 0); s.M.append(s.mats.index(m))
    def box(s, a, b, m, skip=''):
        x1, y1, z1 = a; x2, y2, z2 = b
        for k, q in dict(d=[(x1, y1, z1), (x1, y2, z1), (x2, y2, z1), (x2, y1, z1)], u=[(x1, y1, z2), (x2, y1, z2), (x2, y2, z2), (x1, y2, z2)], f=[(x1, y1, z1), (x2, y1, z1), (x2, y1, z2), (x1, y1, z2)], b=[(x2, y2, z1), (x1, y2, z1), (x1, y2, z2), (x2, y2, z2)], l=[(x1, y2, z1), (x1, y1, z1), (x1, y1, z2), (x1, y2, z2)], r=[(x2, y1, z1), (x2, y2, z1), (x2, y2, z2), (x2, y1, z2)]).items():
            if k not in skip: s.poly(q, m)
    def window(s, c, w, h, n, depth=.12, bars=1, m=GLASS):
        """c centre, n = outward direction 'f','b','l','r' ; frame stands out a little, glass sits back."""
        d = dict(f=((1, 0), (0, -1)), b=((-1, 0), (0, 1)), l=((0, -1), (-1, 0)), r=((0, 1), (1, 0)))[n]; P = lambda u, z, o: (c[0] + d[0][0] * u + d[1][0] * o, c[1] + d[0][1] * u + d[1][1] * o, c[2] + z)
        def bar(u1, z1, u2, z2, o1, o2, mm): s.poly([P(u1, z1, o2), P(u2, z1, o2), P(u2, z2, o2), P(u1, z2, o2)], mm); s.poly([P(u1, z2, o1), P(u1, z2, o2), P(u2, z2, o2), P(u2, z2, o1)], mm); s.poly([P(u1, z1, o1), P(u1, z1, o2), P(u1, z2, o2), P(u1, z2, o1)], mm); s.poly([P(u2, z1, o2), P(u2, z1, o1), P(u2, z2, o1), P(u2, z2, o2)], mm)
        s.poly([P(-w / 2, -h / 2, .012), P(w / 2, -h / 2, .012), P(w / 2, h / 2, .012), P(-w / 2, h / 2, .012)], m); t = .06
        bar(-w / 2 - t, -h / 2 - t, w / 2 + t, -h / 2, 0, .09, FR); bar(-w / 2 - t, h / 2, w / 2 + t, h / 2 + t, 0, .06, FR); bar(-w / 2 - t, -h / 2, -w / 2, h / 2, 0, .06, FR); bar(w / 2, -h / 2, w / 2 + t, h / 2, 0, .06, FR)
        for i in range(bars): u = (i + 1) / (bars + 1) * w - w / 2; bar(u - .025, -h / 2, u + .025, h / 2, 0, .045, FR)
    def ribs(s, a, b, c, d, m, n):
        """Corrugated sheet between edge a-b (bottom) and d-c (top)."""
        a, b, c, d = map(Vector, (a, b, c, d)); up = (b - a).cross(d - a).normalized() * .035
        for i in range(n):
            for u0, u1, h0, h1 in ((0, .55, 0, 0), (.55, .68, 0, 1), (.68, .87, 1, 1), (.87, 1, 1, 0)): t0, t1 = (i + u0) / n, (i + u1) / n; s.poly([a.lerp(b, t0) + up * h0, a.lerp(b, t1) + up * h1, d.lerp(c, t1) + up * h1, d.lerp(c, t0) + up * h0], m)
    def make(s):
        me = bpy.data.meshes.new(s.name); me.from_pydata(s.V, [], s.F); [me.materials.append(m) for m in s.mats]; me.polygons.foreach_set('material_index', s.M); me.update(); o = bpy.data.objects.new(s.name, me); sc.collection.objects.link(o); return o
def tower():
    o = Obj('site_tower'); a, h = 1.55, 5.6; o.box((-a, -a, -.2), (a, a, h), CONC, 'd'); o.box((-a - .06, -a - .06, 0), (a + .06, a + .06, .5), CONC, 'd')
    for z in (2.1, 4.1): [o.window(c, .75, .95, n, bars=1) for c, n in (((-a, 0, z), 'l'), ((0, -a, z), 'f'))]
    o.box((-.45 - a, .55, 0), (-a, 1.4, .1), CONC); o.poly([(-a - .02, 1.4, .1), (-a - .02, .55, .1), (-a - .02, .55, 2.05), (-a - .02, 1.4, 2.05)], STEEL)
    b = 2.35; o.box((-b, -b, h), (b, b, h + .22), CONC)                                            # platform
    for i in range(4):                                                                              # railing
        R = Matrix.Rotation(i * math.pi / 2, 3, 'Z'); q = lambda x, y, z: tuple(R @ Vector((x, y, z)))
        for z in (h + .75, h + 1.2): o.poly([q(-b, -b, z - .025), q(b, -b, z - .025), q(b, -b, z + .025), q(-b, -b, z + .025)], STEEL); o.poly([q(-b, -b, z + .025), q(b, -b, z + .025), q(b, -b + .05, z + .025), q(-b, -b + .05, z + .025)], STEEL)
        for j in range(13): x = -b + 2 * b * j / 12; o.poly([q(x - .02, -b, h + .2), q(x + .02, -b, h + .2), q(x + .02, -b, h + 1.2), q(x - .02, -b, h + 1.2)], STEEL)
    c = 1.45; z = h + .22; o.box((-c, -c, z), (c, c, z + .95), WALL, 'ud'); o.box((-c, -c, z + 2.15), (c, c, z + 2.45), WALL)
    for x, y in ((-1, -1), (1, -1), (1, 1), (-1, 1)): o.box((x * c - .09, y * c - .09, z + .9), (x * c + .09, y * c + .09, z + 2.2), WALL)
    o.box((-c + .05, -c + .05, z + .9), (c - .05, c - .05, z + 2.2), GLASS, 'ud')
    for n, p in (('f', (0, -c, z + 1.55)), ('l', (-c, 0, z + 1.55)), ('r', (c, 0, z + 1.55)), ('b', (0, c, z + 1.55))): o.window(p, 2.6, 1.15, n, bars=2)
    e, zr, zt = 2.35, z + 2.45, z + 3.65; P = [(-e, -e, zr), (e, -e, zr), (e, e, zr), (-e, e, zr)]; o.poly(P[::-1], WALL)
    for i in range(4): p, q = Vector(P[i]), Vector(P[(i + 1) % 4]); o.ribs(p, q, (0, 0, zt), (0, 0, zt), GREY, 12)
    o.box((-.06, -.06, zt - .1), (.06, .06, zt + 1.3), STEEL, 'd'); return o.make()
def hall():
    o = Obj('site_hall'); w, d, h = 11, 3.4, 3.3; o.box((-w - .4, -d - 2.0, -.1), (w + .4, d + .3, .18), FLOOR, 'd'); o.box((-w, -d, .18), (w, d, h), WALL, 'ud'); [o.box((-w - .02, y - .02, .18), (w + .02, y + .02, 1.0), BASE, 'd') for y in (-d,)]; o.box((-w - .025, -d, .18), (-w + .01, d, 1.0), BASE, 'd'); o.box((w - .01, -d, .18), (w + .025, d, 1.0), BASE, 'd')
    for i in range(9):
        x = -w + 1.4 + i * 2.4
        if i in (2, 6): o.poly([(x - .5, -d - .03, .18), (x + .5, -d - .03, .18), (x + .5, -d - .03, 2.35), (x - .5, -d - .03, 2.35)], DOOR); o.box((x - .58, -d - .08, .18), (x - .5, -d, 2.43), FR); o.box((x + .5, -d - .08, .18), (x + .58, -d, 2.43), FR); o.box((x - .58, -d - .08, 2.35), (x + .58, -d, 2.43), FR)
        else: o.window((x, -d - .02, 1.75), 1.5, 1.15, 'f', bars=2)
    [o.window((s * w, y, 1.8), 1.3, 1.1, 'l' if s < 0 else 'r', bars=1) for s in (-1, 1) for y in (-1.4, 1.4)]
    for i in range(8): x = -w + .1 + i * (2 * w - .2) / 7; o.box((x - .1, -d - 1.8, .18), (x + .1, -d - 1.6, 2.75), WALL, 'd')   # veranda posts
    o.box((-w - .1, -d - 1.82, 2.6), (w + .1, -d - 1.58, 2.82), WALL)
    e = .5; A = (-w - e, -d - 2.1, 2.75); B = (w + e, -d - 2.1, 2.75); C = (w + e, d + .6, 3.2); D = (-w - e, d + .6, 3.2); R1 = (-w + 3.2, 0, 5.5); R2 = (w - 3.2, 0, 5.5)
    o.ribs(A, B, R2, R1, ROOF, 74); o.ribs(C, D, R1, R2, ROOF, 74); o.ribs(D, A, R1, R1, ROOF, 20); o.ribs(B, C, R2, R2, ROOF, 20)
    o.box((A[0], A[1], 2.66), (B[0], A[1] + .04, 2.80), FR); o.poly([A, (A[0], -d, 2.75), (B[0], -d, 2.75), B], WALL); return o.make()
def shed():
    o = Obj('site_shed'); w, d = 5, 2.2; o.box((-w, -d, -.1), (w, d, .1), FLOOR, 'd')
    for x in (-w + .2, 0, w - .2):
        for y, z in ((-d + .2, 2.35), (d - .2, 2.9)): o.box((x - .06, y - .06, .1), (x + .06, y + .06, z), STEEL, 'd')
    o.ribs((w + .4, d + .4, 2.95), (-w - .4, d + .4, 2.95), (-w - .4, -d - .4, 2.35), (w + .4, -d - .4, 2.35), GREY, 30); o.poly([(-w - .4, d + .4, 2.92), (w + .4, d + .4, 2.92), (w + .4, -d - .4, 2.32), (-w - .4, -d - .4, 2.32)], STEEL)
    for x in (-3.4, -.9, 1.6): o.box((x, -.9, .5), (x + 1.9, -.5, .56), DOOR); o.box((x + .1, -.85, .1), (x + .18, -.55, .5), STEEL, 'ud'); o.box((x + 1.72, -.85, .1), (x + 1.8, -.55, .5), STEEL, 'ud'); o.box((x, -.95, .75), (x + 1.9, -.9, 1.0), DOOR)
    return o.make()
obs = [tower(), hall(), shed()]; at = [(0, 40, 0), (0, 0, 0), (0, -40, 0)]
# the hall looks to -y (towards the ground, simulator z+); the shelter stands on the other side and looks to +y
obs[2].data.transform(Matrix.Rotation(math.pi, 4, 'Z'))
for o, p in zip(obs, at): o.location = p
L = bpy.data.lights.new('s', 'SUN'); L.energy = 4.6; L.angle = .015; L.color = (1, .94, .84); lo = bpy.data.objects.new('s', L); lo.rotation_mode = 'QUATERNION'; lo.rotation_quaternion = SUN.to_track_quat('Z', 'Y'); sc.collection.objects.link(lo)
w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; bg = next(q for q in w.node_tree.nodes if q.type == 'BACKGROUND'); bg.inputs[0].default_value = (.50, .68, .95, 1); bg.inputs[1].default_value = .95
bpy.ops.mesh.primitive_plane_add(size=400); g = bpy.context.object; g.location = (0, 0, -.02); g.data.materials.append(mat('grass', (.13, .16, .05)))
sc.render.engine = 'CYCLES'; sc.render.threads_mode = 'FIXED'; sc.render.threads = 2; sc.cycles.samples = 48; sc.cycles.use_denoising = False; sc.cycles.max_bounces = 4
if len(sys.argv) > 2:                                                              # quick look only
    c = bpy.data.cameras.new('c'); co = bpy.data.objects.new('c', c); sc.collection.objects.link(co); sc.camera = co; sc.render.resolution_x, sc.render.resolution_y = 800, 500; sc.view_settings.view_transform = 'AgX'; sc.view_settings.look = 'AgX - Medium High Contrast'; sc.view_settings.exposure = .3; sc.cycles.use_denoising = True
    for n, e, t, f in (('t', (-14, 27, 4), (0, 40, 5), 35), ('h', (-14, -22, 3), (0, 0, 2), 32), ('d', (-9, -26, 2.5), (0, -40, 1.5), 32)): co.location = e; co.rotation_euler = (Vector(t) - Vector(e)).to_track_quat('-Z', 'Y').to_euler(); c.lens = f; sc.render.filepath = f'{TMP}/site_{n}.png'; bpy.ops.render.render(write_still=True)
    sys.exit()
bpy.ops.object.select_all(action='DESELECT'); [o.select_set(True) for o in obs]; bpy.context.view_layer.objects.active = obs[0]
bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=math.radians(50), island_margin=.0016, scale_to_bounds=False); bpy.ops.uv.average_islands_scale(); bpy.ops.uv.pack_islands(margin=.0016, rotate=True); bpy.ops.object.mode_set(mode='OBJECT')
im = bpy.data.images.new('bake', SIZE, SIZE, float_buffer=True)
for m in {m for o in obs for m in o.data.materials}: n = m.node_tree.nodes.new('ShaderNodeTexImage'); n.image = im; m.node_tree.nodes.active = n
bpy.ops.object.bake(type='COMBINED', margin=6, use_clear=True)
a = np.empty(SIZE * SIZE * 4, 'f4'); im.pixels.foreach_get(a); a = a.reshape(SIZE, SIZE, 4)[::-1, :, :3] * 1.25
np.save(TMP + '/site.npy', a.astype('f2'))
x = a * .62 * 1.25; x = x * (2.51 * x + .03) / (x * (2.43 * x + .59) + .14); a = np.clip(x, 0, 1) ** (1 / 2.2)              # the same picture curve as the simulator
im8 = Image.fromarray((a * 255).astype('uint8')).resize((SIZE // 2, SIZE // 2), Image.LANCZOS); save('site.webp', im8, 78)
bpy.data.objects.remove(g); M = bpy.data.materials.new('site'); M['kind'] = 'baked'; M['map'] = 'site.webp'; M.use_backface_culling = False
for o in obs:
    o.location = (0, 0, 0); o.data.materials.clear(); o.data.materials.append(M); o.data.polygons.foreach_set('material_index', [0] * len(o.data.polygons)); o.data.update()
bpy.ops.object.select_all(action='DESELECT'); [o.select_set(True) for o in obs]
bpy.ops.export_scene.gltf(filepath=OUT + '/site.glb', export_format='GLB', use_selection=True, export_extras=True, export_yup=True, export_animations=False, export_image_format='NONE'); print('site.glb', os.path.getsize(OUT + '/site.glb') // 1024, 'KB', [len(o.data.loop_triangles) or len(o.data.polygons) for o in obs])
