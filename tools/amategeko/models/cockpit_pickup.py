"""The pickup cockpit: model, bake, export, check pictures.  Same commands as cockpit_jeep.py, which does the work; here are only
the names, the sheet metal that keeps the sun out, and the colour of the coat."""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import cockpit_jeep as A, cockpit_pickup_parts, cockpit_jeep_parts as J
import bpy
K = A.K; K.FILES.update({a: f'cockpit-pickup-{a}.webp' for a in A.SIZE}); J.build_all = cockpit_pickup_parts.build_all
light4 = A.light
def light():
    light4(); s = bpy.context.scene; gm = bpy.data.materials['ground']
    for n in ('roof', 'wall', 'gate'): bpy.data.objects.remove(bpy.data.objects[n])
    for n, v in {'roof': [(1.61, -.80, 1.485), (1.61, .80, 1.485), (-.47, .80, 1.485), (-.47, -.80, 1.485)], 'wall': [(2.20, -.83, .2), (2.20, .83, .2), (2.20, .83, .90), (2.20, -.83, .90)], 'gate': [(-.53, -.8, .2), (-.53, .8, .2), (-.47, .8, .95), (-.47, -.8, .95)]}.items():
        me = bpy.data.meshes.new(n); me.from_pydata(v, [], [(0, 1, 2, 3)]); o = bpy.data.objects.new(n, me); s.collection.objects.link(o); me.materials.append(gm)
A.light = light
def export():
    glb = A.X.glb; pack = A.pack; p = K.OUT+'/cockpit-pickup.glb'; A.X.glb = lambda _, obs: glb(p, obs); A.pack = lambda _: pack(p); A.export()

if __name__ == '__main__':
    a = sys.argv[1:]; os.makedirs(K.WORK, exist_ok=True)
    if a[0] == 'bake': A.bake_all(int(a[1]) if len(a) > 1 else 48, float(a[2]) if len(a) > 2 else 1, a[3].split(',') if len(a) > 3 else None)
    elif a[0] == 'export': export()
    else: getattr(A, a[0])(*a[1:])
