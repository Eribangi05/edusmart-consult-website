"""Car cockpit for the driving simulator: model, bake, export, check pictures.
usage: python cockpit.py build | bake [spp] | export | preview | sprites | hands   (work files in /work/cockpit)"""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy, time
from cockpit_lib import *
WORK = os.environ.get('COCKPIT_WORK', '/work/cockpit')
OUT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../../amategeko/assets/models'))
BLEND = WORK+'/cockpit.blend'

def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True); s = bpy.context.scene; s.render.engine = 'CYCLES'; s.cycles.device = 'CPU'; s.render.threads_mode = 'FIXED'; s.render.threads = 2
    s.view_settings.view_transform = 'Standard'; return s

def look(cam, eye, yaw=0, pitch=0, fov=50):
    """yaw to the right, pitch up, in degrees; fov is vertical."""
    y, p = math.radians(yaw), math.radians(pitch); d = Vector((math.cos(y)*math.cos(p), -math.sin(y)*math.cos(p), math.sin(p)))
    cam.location = eye; cam.rotation_euler = d.to_track_quat('-Z', 'Y').to_euler(); cam.data.sensor_fit = 'VERTICAL'; cam.data.angle = math.radians(fov); cam.data.clip_start = .02

def camera():
    c = bpy.data.objects.get('cam') or bpy.data.objects.new('cam', bpy.data.cameras.new('cam'))
    if c.name not in bpy.context.scene.collection.objects: bpy.context.scene.collection.objects.link(c)
    bpy.context.scene.camera = c; return c

def light_rig():
    """Sun high in front on the left, blue sky, warm ground, a soft bounce inside."""
    s = bpy.context.scene; w = bpy.data.worlds.new('sky'); s.world = w; w.use_nodes = True; nt = w.node_tree; nt.nodes.clear(); N = nt.nodes.new; L = nt.links.new
    g = N('ShaderNodeTexCoord'); sp = N('ShaderNodeSeparateXYZ'); L(g.outputs['Generated'], sp.inputs[0]); r = N('ShaderNodeValToRGB'); L(sp.outputs[2], r.inputs[0])
    e = r.color_ramp.elements; e[0].position = 0; e[0].color = (1.0, 1.0, 1.0, 1); e[1].position = .9; e[1].color = (.42, .56, .85, 1); m = e.new(.25); m.color = (.76, .87, 1.02, 1)
    b = N('ShaderNodeBackground'); b.inputs[1].default_value = 1.5; L(r.outputs[0], b.inputs[0]); o = N('ShaderNodeOutputWorld'); L(b.outputs[0], o.inputs[0])
    sun = bpy.data.objects.new('sun', bpy.data.lights.new('sun', 'SUN')); s.collection.objects.link(sun); sun.data.energy = 5.5; sun.data.angle = math.radians(28); sun.data.color = (1, .94, .84)
    sun.rotation_euler = Vector((-.50, -.42, -1.0)).to_track_quat('-Z', 'Y').to_euler()
    me = bpy.data.meshes.new('g'); me.from_pydata([(-60, -60, 0), (60, -60, 0), (60, 60, 0), (-60, 60, 0)], [], [(0, 1, 2, 3)]); gr = bpy.data.objects.new('ground', me); s.collection.objects.link(gr)
    gm = bpy.data.materials.new('ground'); gm.use_nodes = True; gm.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (.24, .23, .21, 1); me.materials.append(gm)
    # body that keeps the sun out: roof, tail, bonnet
    def sheet(vs, name):
        me = bpy.data.meshes.new(name); me.from_pydata(vs, [], [(0, 1, 2, 3)]); ob = bpy.data.objects.new(name, me); s.collection.objects.link(ob); me.materials.append(gm); return ob
    sheet([(1.50, -.60, 1.475), (1.50, .60, 1.475), (.02, .60, 1.46), (.02, -.60, 1.46)], 'roof'); sheet([(3.4, -.8, .85), (3.4, .8, .85), (2.36, .8, .95), (2.36, -.8, .95)], 'bonnet')
    sheet([(-.45, -.8, .95), (-.45, .8, .95), (-1.0, .8, .9), (-1.0, -.8, .9)], 'boot'); sheet([(2.3, -.8, .2), (2.3, .8, .2), (2.36, .8, .95), (2.36, -.8, .95)], 'wall'); sheet([(-.45, -.8, .2), (-.45, .8, .2), (-.45, .8, .95), (-.45, -.8, .95)], 'wall2')
    # bounce
    for loc, tgt, size, en, col in (((.95, .05, 1.36), (1.75, .15, .75), .9, 9, (1, .97, .93)), ((.75, -.05, 1.33), (0, 0, .7), .8, 5.0, (1, .97, .93))):
        a = bpy.data.objects.new('bounce', bpy.data.lights.new('bounce', 'AREA')); s.collection.objects.link(a); a.data.size = size; a.data.energy = en; a.data.color = col; a.location = loc
        a.rotation_euler = (Vector(tgt)-Vector(loc)).to_track_quat('-Z', 'Y').to_euler(); a.visible_glossy = False; a.visible_camera = False

def tris(o): return sum(len(p.vertices)-2 for p in o.data.polygons) if o.type == 'MESH' else 0

ATLAS = {'front': 2048, 'moving': 1024, 'cabin': 1024, 'hands': 512}
FILES = {'front': 'cockpit-front.webp', 'moving': 'cockpit-moving.webp', 'cabin': 'cockpit-cabin.webp', 'hands': 'cockpit-hands.webp'}

def do_build():
    reset(); from cockpit_parts import build_all; t = time.time(); O = build_all(); print('built', time.time()-t)
    fixed = [o for o in O.values() if o.name in ('dash', 'cabin', 'seat_driver')]
    eyes = [Vector(EYE+vec(*d)) for d in ((0, 0, 0), (.10, 0, 0), (-.10, 0, 0), (0, .10, 0), (0, -.14, 0), (0, 0, .08), (0, 0, -.12), (.18, -.12, -.05), (.12, .12, -.08))]
    cull_hidden([o for o in fixed if o.name != 'seat_driver'], [o for o in fixed if o.name != 'seat_driver'], eyes); print('cull', time.time()-t)
    for a in ('front', 'moving', 'cabin'): unwrap([o for o in O.values() if o.get('atlas') == a], .0022 if a != 'front' else .0012)
    for o in O.values(): print('  %-22s %6d' % (o.name, tris(o)))
    print('TOTAL', sum(tris(o) for o in O.values())); camera(); bpy.ops.wm.save_as_mainfile(filepath=BLEND); print('done', time.time()-t)

def objs(a=None): return [o for o in bpy.data.objects if o.type == 'MESH' and 'atlas' in o and o['atlas'] != 'block' and (a is None or o['atlas'] == a)]

def setup_bake():
    bpy.ops.wm.open_mainfile(filepath=BLEND); light_rig(); look(camera(), EYE, 0, -14, 50)
    for n in ('cluster_lens', 'selector', 'gate_auto', 'gate_face'): bpy.data.objects[n].hide_render = True

def load_hands():
    if not os.path.exists(WORK+'/hands.blend'): return
    with bpy.data.libraries.load(WORK+'/hands.blend') as (a, b): b.objects = [n for n in a.objects if n.startswith('hand_')]
    for o in b.objects: bpy.context.scene.collection.objects.link(o); o.parent = bpy.data.objects['steering']; o.location = (0, 0, 0); o.hide_render = True

def do_bake(spp=64, scale=1.0, which=None):
    setup_bake(); s = bpy.context.scene; s.cycles.max_bounces = 6; s.cycles.sample_clamp_indirect = 4; s.cycles.use_adaptive_sampling = False
    load_hands()
    for a in ('front', 'moving', 'cabin', 'hands'):
        if which and a not in which: continue
        t = time.time(); size = int(ATLAS[a]*scale); ob = objs(a); hid = [o for o in ob if o.hide_render]
        for o in hid: o.hide_render = False
        for o in ob: o.hide_viewport = False
        lv = [bpy.data.objects[n] for n in ('lever_manual', 'gate_manual', 'knob_face')]
        mode('smooth'); 
        if a == 'moving':       # the two gear variants share one place: bake them one after the other
            auto = [bpy.data.objects[n] for n in ('selector', 'gate_auto')]; rest = [o for o in ob if o not in auto]
            for o in auto: o.hide_render = True
            c = bake(rest, size, spp)
            for o in auto: o.hide_render = False
            for o in lv: o.hide_render = True
            c2 = bake(auto, size, spp); m1 = c.max(2) > 0; c = np.where(m1[..., None], c, c2)
            for o in lv: o.hide_render = False
        else:
            for o in objs('hands'): o.hide_render = a != 'hands'
            for n in ('selector', 'gate_auto'): bpy.data.objects[n].hide_render = True
            c = bake(ob, size, spp)
        print(a, 'light', time.time()-t); np.save(f'{WORK}/{a}_raw.npy', c)
        for n in ('selector', 'gate_auto'): bpy.data.objects[n].hide_render = False
        mode('detail'); d = bake(ob, size, 4, 'EMIT'); np.save(f'{WORK}/{a}_detail.npy', d); print(a, 'detail', time.time()-t)

EV = {'front': 1.0, 'moving': 1.0, 'cabin': 1.0, 'hands': 1.0}
GRAIN = {'front': 1.5, 'moving': 1.5, 'cabin': .8, 'hands': 1.3, 'moto': 1.2, 'big': .75, 'bigm': 1.3, 'bigc': .5}
def blur(a, r=10):
    for ax in (0, 1): p = np.concatenate([np.repeat(a.take([0], ax), r+1, ax), a, np.repeat(a.take([-1], ax), r, ax)], ax).cumsum(ax, dtype=np.float64); n = p.shape[ax]; a = (p.take(range(2*r+1, n), ax)-p.take(range(0, n-2*r-1), ax))/(2*r+1)
    return a.astype(np.float32)
def look_up(x):
    """Print curve: deeper blacks, same highlights."""
    return np.clip(x-.055*np.sin(np.clip(x/.62, 0, 1)*math.pi), 0, 1)
def finish(a, ev, q):
    """Denoise the light, put the grain back, print curve, webp."""
    from PIL import Image
    os.makedirs(OUT, exist_ok=True); c = np.load(f'{WORK}/{a}_raw.npy'); d = np.load(f'{WORK}/{a}_detail.npy'); k = d[..., 0] > 0; d = spread(d, k)[..., :1]; c = denoise(spread(c, k))
    lo = blur(d); f = np.clip(1+(d-lo)*2*GRAIN[a]+(lo-.5)*.7, .4, 1.8); im = look_up(srgb(tone(c*f*np.array([1.03, 1, .95]), ev))); im = (im[::-1]*255+.5).astype(np.uint8)
    im = Image.fromarray(im); im.save(f'{WORK}/{a}.png'); p = f'{OUT}/{FILES[a]}'; im.save(p, quality=q, method=6); print(a, os.path.getsize(p)//1024, 'KB', im.size, 'mean', np.asarray(im).mean())
def do_post():
    for a in ('front', 'moving', 'cabin', 'hands'): finish(a, EV[a], {'front': 88, 'moving': 88, 'cabin': 88, 'hands': 88}[a])

if __name__ == '__main__':
    a = sys.argv[1:]; os.makedirs(WORK, exist_ok=True)
    import cockpit_out as X
    for cmd in a[0].split(','):
        if cmd == 'build': do_build()
        elif cmd == 'bake': do_bake(int(a[1]) if len(a) > 1 else 64, float(a[2]) if len(a) > 2 else 1, a[3].split(',') if len(a) > 3 else None)
        elif cmd == 'post': do_post()
        else: getattr(X, cmd)(*a[1:])
