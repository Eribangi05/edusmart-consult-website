"""The bus cockpits: model, bake, export, check pictures.
usage: COCKPIT_WORK=<dir> python cockpit_bus.py city|coach build | direct views [scale spp] | bake [spp scale] | post | export | preview views [open]"""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy, time, numpy as np
import cockpit as K, cockpit_out as X, cockpit_lib as LB
from cockpit_lib import *
import cockpit_jeep as J
KIND = sys.argv[1] if len(sys.argv) > 1 else 'city'; WORK = K.WORK+'/'+KIND; BLEND = WORK+'/bus.blend'; J.WORK = K.WORK = X.WORK = WORK; J.BLEND = K.BLEND = X.BLEND = BLEND
SIZE = {'front': 2048, 'moving': 1024, 'cabin': 1024}; Q = {'front': 84, 'moving': 86, 'cabin': 80}; EV = {'front': 1.15, 'moving': 1.15, 'cabin': 1.1}
K.FILES.clear(); K.FILES.update({a: f'cockpit-{KIND}-{a}.webp' for a in SIZE}); K.GRAIN.update(front=1.0, moving=1.2, cabin=.5)
EYE0 = np.zeros(3); LB.EYE = EYE0; O = lambda n: bpy.data.objects[n]

def build():
    import cockpit_bus_parts as B; K.reset(); LB.EYE = EYE0; t = time.time(); D = B.build(KIND); print('built', time.time()-t)
    fixed = [D['dash'], D['cabin']]; cull_hidden(fixed, fixed, [Vector(vec(*d)) for d in ((0, 0, 0), (.1, 0, 0), (-.1, 0, 0), (0, .1, 0), (0, -.14, 0), (0, 0, .1), (.14, 0, -.1), (0, 0, -.08), (.1, -.3, .1))]); print('cull', time.time()-t)
    for a in SIZE: unwrap([o for o in D.values() if o['atlas'] == a], {'front': .0012, 'moving': .0018, 'cabin': .0030}[a])
    print('TOTAL', sum(K.tris(o) for o in D.values()), {o.name: K.tris(o) for o in D.values() if K.tris(o) > 1500}); K.camera(); bpy.ops.wm.save_as_mainfile(filepath=BLEND); print('done', time.time()-t)

def light():
    bpy.ops.wm.open_mainfile(filepath=BLEND); K.light_rig(); s = bpy.context.scene; gm = bpy.data.materials['ground']; O('ground').location.z = -2.02
    for o in [o for o in bpy.data.objects if o.name.split('.')[0] in ('roof', 'bonnet', 'boot', 'wall', 'wall2') and 'atlas' not in o]: bpy.data.objects.remove(o)
    for o in [o for o in bpy.data.objects if o.type == 'LIGHT' and o.data.type == 'AREA']: o.location += Vector((-1.02, -.36, -1.17))
    me = bpy.data.meshes.new('lid'); me.from_pydata([(.92, -1.8, .72), (.92, .7, .72), (-3.6, .7, .72), (-3.6, -1.8, .72), (-3.6, .7, -1.8), (-3.6, -1.8, -1.8), (1.25, -1.8, -.68), (1.25, .7, -.68), (1.25, .7, -1.9), (1.25, -1.8, -1.9)], [], [(0, 1, 2, 3), (3, 2, 4, 5), (6, 7, 8, 9)]); ob = bpy.data.objects.new('lid', me); s.collection.objects.link(ob); me.materials.append(gm)
    for o in bpy.data.objects:
        if o.get('kind') == 'glass': o.hide_render = True
    K.look(K.camera(), EYE0, 0, -22, 60)
def bake_(spp='48', scale='1'):
    light(); s = bpy.context.scene; s.cycles.max_bounces = 6; s.cycles.sample_clamp_indirect = 4; s.cycles.use_adaptive_sampling = False; s.render.threads = 4
    for a, size in SIZE.items():
        t = time.time(); ob = K.objs(a); n = int(size*float(scale)); mode('smooth'); np.save(f'{WORK}/{a}_c.npy', bake(ob, n, int(spp))); mode('detail'); np.save(f'{WORK}/{a}_d.npy', bake(ob, n, 4, 'EMIT')); print(a, time.time()-t, flush=True)
def post():
    for a in SIZE: J.rim(a); K.finish(a, EV[a], Q[a])
def export():
    bpy.ops.wm.open_mainfile(filepath=BLEND); J.tidy(); p = f'{K.OUT}/cockpit-{KIND}.glb'; X.glb(p, [o for o in bpy.data.objects if 'atlas' in o]); J.pack(p)
V = {'wide': (1280, 720, 0, -14, 50), 'app': (1280, 720, 9.7, -12.9, 63), 'right': (1100, 700, 42, -34, 40), 'left': (1100, 700, -42, -40, 46), 'door': (1100, 800, 72, -18, 66), 'dials': (1000, 560, 0, -24, 28)}; J.V = V; J.EYE = EYE0
def panelpic(p):
    from PIL import Image, ImageDraw, ImageFont
    import cockpit_bus_parts as B; im = Image.new('RGB', (1024, 512), (20, 22, 26)); d = ImageDraw.Draw(im)
    for i, n in enumerate(B.CELLS): d.text((i % 8*128+64, i//8*128+64), n, fill=(240, 240, 245), font=ImageFont.load_default(34), anchor='mm')
    im.save(p)
def live(baked=None):
    X.dials(WORK+'/_d.png'); X.screenpic(WORK+'/_s.png'); panelpic(WORK+'/_p.png')
    for o in K.objs():
        k = o['kind']; pic = '_d' if o.name == 'cluster' else '_s' if k == 'screen' else '_p' if o.name.startswith('panel_') else None; m = X.emat(pic+'m' if pic else 'x', f'{WORK}/{pic}.png') if pic else baked and baked.get(o['atlas']) if k == 'baked' else None
        if k == 'glass': o.hide_render = True
        if m: o.data.materials.clear(); o.data.materials.append(m)
def direct(names='wide', scale='0.6', spp='24'):
    light(); mode('full'); J.tidy(); live(); s = bpy.context.scene; s.render.threads = 4; s.cycles.samples = int(spp); s.cycles.use_denoising = True; s.view_settings.exposure = .4; s.cycles.max_bounces = 4; J.shots(names, 'dr', float(scale))
def preview(names='wide', scale='1'):
    bpy.ops.wm.open_mainfile(filepath=BLEND); J.tidy(); s = bpy.context.scene; s.render.threads = 4; X.outside(); live({a: X.emat('b_'+a, f'{WORK}/{a}.png') for a in SIZE}); s.cycles.samples = 16; s.cycles.use_denoising = False; s.cycles.max_bounces = 3; J.shots(names, 'pv', float(scale))

if __name__ == '__main__':
    a = sys.argv[2:]; os.makedirs(WORK, exist_ok=True); ({'bake': bake_}.get(a[0]) or globals()[a[0]])(*a[1:])
