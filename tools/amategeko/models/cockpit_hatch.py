"""The city car cockpit: model, bake, export, check pictures.  The way of working is that of cockpit_jeep.py.
usage: COCKPIT_WORK=<dir> python cockpit_hatch.py build | direct names [scale spp] | bake [spp scale atlases] | post | export | preview names"""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy, time, inspect
import cockpit_jeep as J, cockpit_lib as L
from cockpit_jeep import K, X, WORK, BLEND, SIZE, O
from cockpit_lib import *
K.FILES.clear(); K.FILES.update({a: f'cockpit-hatch-{a}.webp' for a in SIZE})
exec(inspect.getsource(L.denoise).replace('/tmp/cockpit_dn.exr', WORK+'/dn.exr'), L.__dict__); K.denoise = L.denoise       # own temporary file: two cockpits may be made at the same time

J.EV.update(front=1.5, moving=1.5, cabin=1.6); J.Q.update(front=77, moving=80, cabin=72); K.GRAIN['cabin'] = .55

def build():
    K.reset(); from cockpit_hatch_parts import build_all; t = time.time(); D = build_all(); print('built', time.time()-t)
    fixed = [D[n] for n in ('dash', 'cabin')]; eyes = [Vector(EYE+vec(*d)) for d in ((0, 0, 0), (-.10, 0, 0), (.10, 0, 0), (0, .10, 0), (0, -.14, 0), (0, 0, .08), (0, 0, -.12), (.18, -.12, -.05), (.12, .12, -.08), (-.12, -.30, .04))]
    cull_hidden(fixed, fixed, eyes); print('cull', time.time()-t)
    for a in SIZE: (J.wide if a == 'cabin' else unwrap)([o for o in D.values() if o.get('atlas') == a], {'front': .0021, 'moving': .0026, 'cabin': .0042}[a])
    for o in D.values(): print('  %-22s %6d' % (o.name, K.tris(o)))
    print('TOTAL', sum(K.tris(o) for o in D.values())); K.camera(); bpy.ops.wm.save_as_mainfile(filepath=BLEND); print('done', time.time()-t)

def light():
    """Light of the car cockpit under the roof of this body."""
    bpy.ops.wm.open_mainfile(filepath=BLEND); K.light_rig(); s = bpy.context.scene; gm = bpy.data.materials['ground']
    for o in [o for o in bpy.data.objects if o.name.split('.')[0] in ('roof', 'bonnet', 'boot', 'wall', 'wall2') and 'atlas' not in o]: bpy.data.objects.remove(o)
    for n, v in {'roof': [(1.50, -.78, 1.480), (1.50, .78, 1.480), (-.50, .78, 1.475), (-.50, -.78, 1.475)], 'wall': [(2.32, -.83, .2), (2.32, .83, .2), (2.32, .83, .95), (2.32, -.83, .95)], 'gate': [(-.56, -.8, .2), (-.56, .8, .2), (-.56, .8, 1.0), (-.56, -.8, 1.0)]}.items():
        me = bpy.data.meshes.new(n); me.from_pydata(v, [], [(0, 1, 2, 3)]); o = bpy.data.objects.new(n, me); s.collection.objects.link(o); me.materials.append(gm)
    K.look(K.camera(), EYE, 0, -14, 50); O('cluster_lens').hide_render = True
    for n in ('window_l', 'window_r'): O(n).hide_render = True
J.light = light

def export():
    bpy.ops.wm.open_mainfile(filepath=BLEND); J.tidy()
    for b in [o for o in bpy.data.objects if o.name.endswith('__b')]:
        a = O(b.name[:-3]); bpy.ops.object.select_all(action='DESELECT'); a.select_set(True); b.select_set(True); bpy.context.view_layer.objects.active = a; bpy.ops.object.join()
    p = K.OUT+'/cockpit-hatch.glb'; X.glb(p, [o for o in bpy.data.objects if 'atlas' in o]); J.pack(p)

if __name__ == '__main__':
    a = sys.argv[1:]; os.makedirs(WORK, exist_ok=True)
    if a[0] == 'bake': J.bake_all(int(a[1]) if len(a) > 1 else 48, float(a[2]) if len(a) > 2 else 1, a[3].split(',') if len(a) > 3 else None)
    else: (globals().get(a[0]) or getattr(J, a[0]))(*a[1:])
