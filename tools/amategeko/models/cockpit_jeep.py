"""The 4x4 cockpit: model, bake, export, check pictures.
usage: COCKPIT_WORK=<dir> python cockpit_jeep.py build | direct names [scale spp] | bake [spp scale atlases] | post | export | preview names"""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy, time, math, numpy as np
import cockpit as K, cockpit_out as X
from cockpit_lib import *
K.FILES.clear(); K.FILES.update(front='cockpit-jeep-front.webp', moving='cockpit-jeep-moving.webp', cabin='cockpit-jeep-cabin.webp')
WORK, BLEND = K.WORK, K.BLEND; SIZE = {'front': 2048, 'moving': 1024, 'cabin': 2048}; Q = {'front': 84, 'moving': 86, 'cabin': 80}; EV = {'front': 1.3, 'moving': 1.3, 'cabin': 1.5}
O = lambda n: bpy.data.objects[n]
AUTO = ('selector', 'gate_auto', 'gate_face'); MAN = ('lever_manual', 'gate_manual', 'knob_face')

def build():
    K.reset(); from cockpit_jeep_parts import build_all; t = time.time(); D = build_all(); print('built', time.time()-t)
    fixed = [D[n] for n in ('dash', 'cabin')]; eyes = [Vector(EYE+vec(*d)) for d in ((0, 0, 0), (-.10, 0, 0), (.10, 0, 0), (0, .10, 0), (0, -.14, 0), (0, 0, .08), (0, 0, -.12), (.18, -.12, -.05), (.12, .12, -.08), (-.12, -.30, .04))]
    cull_hidden(fixed, fixed, eyes); print('cull', time.time()-t)
    for a in SIZE: (wide if a == 'cabin' else unwrap)([o for o in D.values() if o.get('atlas') == a], {'front': .0012, 'moving': .0016, 'cabin': .0042}[a])        # wide gaps: the seats are seen small, their mip levels must not mix
    for o in D.values(): print('  %-22s %6d' % (o.name, K.tris(o)))
    print('TOTAL', sum(K.tris(o) for o in D.values())); K.camera(); bpy.ops.wm.save_as_mainfile(filepath=BLEND); print('done', time.time()-t)

def wide(obs, margin):
    """unwrap() of cockpit_lib with fewer, larger islands, for the soft round things of the cabin (seats, padded tubes)."""
    from bpy_extras import mesh_utils
    up = bpy.ops.uv; ed = lambda m: bpy.ops.object.mode_set(mode=m); bpy.ops.object.select_all(action='DESELECT')
    for o in obs: o.select_set(True)
    bpy.context.view_layer.objects.active = obs[0]; ed('EDIT'); bpy.ops.mesh.select_all(action='SELECT'); up.smart_project(angle_limit=math.radians(74), island_margin=0, area_weight=.5, correct_aspect=False, scale_to_bounds=False); up.select_all(action='SELECT'); up.average_islands_scale(); ed('OBJECT')
    for o in obs:
        me = o.data; uv = me.uv_layers[0].data; at = me.attributes['dens'].data; mw = o.matrix_world
        for isl in mesh_utils.mesh_linked_uv_islands(me):
            A = W = 0
            for i in isl:
                p = me.polygons[i]; d = EYE-np.array(mw @ p.center); l = max(np.linalg.norm(d), .35); A += p.area; W += p.area*at[i].value*(.4+.6*abs(np.dot(np.array(p.normal), d/l)))*.7/l
            for i in isl:
                for j in me.polygons[i].loop_indices: uv[j].uv = uv[j].uv*(W/max(A, 1e-12))
    ed('EDIT'); bpy.ops.mesh.select_all(action='SELECT'); up.select_all(action='SELECT'); up.pack_islands(margin=margin, rotate=True, scale=True, margin_method='FRACTION', shape_method='CONCAVE'); ed('OBJECT')

def light():
    """The light of the car cockpit, with the body of this one: flat roof, no slanted glass."""
    bpy.ops.wm.open_mainfile(filepath=BLEND); K.light_rig(); s = bpy.context.scene; gm = bpy.data.materials['ground']
    for o in [o for o in bpy.data.objects if o.name.split('.')[0] in ('roof', 'bonnet', 'boot', 'wall', 'wall2') and 'atlas' not in o]: bpy.data.objects.remove(o)
    for n, v in {'roof': [(1.82, -.80, 1.495), (1.82, .80, 1.495), (-.55, .80, 1.495), (-.55, -.80, 1.495)], 'wall': [(2.19, -.83, .2), (2.19, .83, .2), (2.19, .83, .92), (2.19, -.83, .92)], 'gate': [(-.56, -.8, .2), (-.56, .8, .2), (-.56, .8, 1.0), (-.56, -.8, 1.0)]}.items():
        me = bpy.data.meshes.new(n); me.from_pydata(v, [], [(0, 1, 2, 3)]); o = bpy.data.objects.new(n, me); s.collection.objects.link(o); me.materials.append(gm)
    K.look(K.camera(), EYE, 0, -14, 50); O('cluster_lens').hide_render = True
    for n in ('window_l', 'window_r'): O(n).hide_render = True

def pose(on):
    for o in bpy.data.objects:
        if o.name.endswith('__b'): O(o.name[:-3]).rotation_euler.y = o.rotation_euler.y = -o['pose'] if on else 0

def bake_all(spp=48, scale=1.0, which=None):
    light(); s = bpy.context.scene; s.cycles.max_bounces = 6; s.cycles.sample_clamp_indirect = 4; s.cycles.use_adaptive_sampling = False; al = K.objs()
    P = {'front': [(lambda n: not n.startswith('glovebox'), ('glovebox', 'glovebox__b', 'belt')+AUTO, 0), (lambda n: n == 'glovebox', ('belt',)+AUTO, 0), (lambda n: n == 'glovebox__b', ('belt',)+AUTO, 1)],
         'moving': [(lambda n: n not in AUTO, ('belt',)+AUTO, 0), (lambda n: n in AUTO, ('belt',)+MAN, 0)],
         'cabin': [(lambda n: n != 'belt' and not n.endswith('__b'), ('belt',)+AUTO, 0), (lambda n: n == 'belt', ('belt_off',)+AUTO, 0), (lambda n: n.startswith('visor') and n.endswith('__b'), ('belt',)+AUTO, 1)]}
    for a, passes in P.items():
        if which and a not in which: continue
        t = time.time(); size = int(SIZE[a]*scale); tot = None; mode('smooth')
        for f, hide, ps in passes:
            pose(ps); ob = [o for o in K.objs(a) if f(o.name)]
            for o in al: o.hide_render = o.name in hide or o['kind'] == 'glass'
            c = bake(ob, size, spp); tot = c if tot is None else np.maximum(tot, c); print(a, len(ob), 'light', time.time()-t, flush=True)
        for o in al: o.hide_render = False
        pose(0); np.save(f'{WORK}/{a}_c.npy', tot); mode('detail'); np.save(f'{WORK}/{a}_d.npy', bake(K.objs(a), size, 4, 'EMIT')); print(a, 'done', time.time()-t, flush=True)

def rim(a):
    """The outermost pixel of an island is only partly covered and so too dark: leave it out where there is a whole one next to it, spread() fills it."""
    c, d = np.load(f'{WORK}/{a}_c.npy'), np.load(f'{WORK}/{a}_d.npy'); k = d[..., 0] > 0; near = lambda m: [np.roll(m, q, (0, 1)) for q in ((0, 1), (0, -1), (1, 0), (-1, 0), (1, 1), (1, -1), (-1, 1), (-1, -1))]
    e = np.logical_and.reduce([k]+near(k)); drop = k & ~e & np.logical_or.reduce(near(e)); c[drop] = 0; d[drop] = 0; np.save(f'{WORK}/{a}_raw.npy', c); np.save(f'{WORK}/{a}_detail.npy', d)
def post():
    for a in SIZE: rim(a); K.finish(a, EV[a], Q[a])
def tidy():
    for o in [o for o in bpy.data.objects if o.name.startswith('block_')]: bpy.data.objects.remove(o)
def export():
    bpy.ops.wm.open_mainfile(filepath=BLEND); tidy()
    for b in [o for o in bpy.data.objects if o.name.endswith('__b')]:
        a = O(b.name[:-3]); bpy.ops.object.select_all(action='DESELECT'); a.select_set(True); b.select_set(True); bpy.context.view_layer.objects.active = a; bpy.ops.object.join()
    p = K.OUT+'/cockpit-jeep.glb'; X.glb(p, [o for o in bpy.data.objects if 'atlas' in o]); pack(p)

PAINT = [.80, .81, .82]                                   # the coat of jeep.glb, the outside of the same vehicle
def pack(path):
    """Normals as bytes and picture coordinates as shorts (KHR_mesh_quantization): the loader of ground3d.js reads them, a quarter smaller."""
    import json, struct
    b = open(path, 'rb').read(); n = struct.unpack('<I', b[12:16])[0]; J = json.loads(b[20:20+n]); B = b[28+n:]; out = b''; views = []; kind = {}
    for m in J['meshes']:
        for p in m['primitives']: kind[p['attributes']['NORMAL']] = 'n'; kind[p['attributes']['TEXCOORD_0']] = 't'
    for i, a in enumerate(J['accessors']):
        v = J['bufferViews'][a['bufferView']]; o = v.get('byteOffset', 0)+a.get('byteOffset', 0); c = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3}[a['type']]; t = {5123: '<u2', 5125: '<u4', 5126: '<f4'}[a['componentType']]; q = np.frombuffer(B, t, a['count']*c, o).reshape(-1, c); w = {k: v[k] for k in ('target',) if k in v}
        if kind.get(i) == 'n': q = np.hstack([np.round(np.clip(q, -1, 1)*127), np.zeros((len(q), 1))]).astype('i1'); a.update(componentType=5120, normalized=True); w['byteStride'] = 4
        if kind.get(i) == 't': q = np.round(np.clip(q, 0, 1)*65535).astype('<u2'); a.update(componentType=5123, normalized=True); w['byteStride'] = 4
        d = q.tobytes(); w.update(buffer=0, byteOffset=len(out), byteLength=len(d)); a['bufferView'] = len(views); a.pop('byteOffset', None); views.append(w); out += d+b'\0'*(-len(d) % 4)
    for m in J['materials']:
        if m.get('extras', {}).get('kind') == 'paint': m['extras']['color'] = PAINT
    J['bufferViews'] = views; J['buffers'] = [{'byteLength': len(out)}]; J['extensionsUsed'] = J['extensionsRequired'] = ['KHR_mesh_quantization']; j = json.dumps(J, separators=(',', ':')).encode(); j += b' '*(-len(j) % 4)
    open(path, 'wb').write(struct.pack('<III', 0x46546C67, 2, 28+len(j)+len(out))+struct.pack('<II', len(j), 0x4E4F534A)+j+struct.pack('<II', len(out), 0x004E4942)+out); print('packed', os.path.getsize(path)//1024, 'KB')

V = {'wide': (1280, 720, 0, -14, 50), 'app': (1280, 720, 9.7, -12.9, 63), 'left': (1100, 700, -88, -16, 50), 'leftf': (1100, 700, -50, -18, 50), 'right': (1100, 700, 88, -14, 50), 'rightf': (1100, 700, 46, -14, 50), 'down': (1000, 760, 32, -46, 50), 'stack': (1000, 800, 32, -28, 34), 'dials': (1000, 560, 0, -24, 28), 'sw': (900, 700, -45, -48, 30), 'lamp': (800, 600, -24, -30, 18), 'back': (1100, 700, 150, -8, 50), 'up': (1000, 700, 5, 14, 50), 'foot': (900, 700, 0, -52, 50)}
def shots(names, tag, scale):
    s = bpy.context.scene
    for n in names.split(','): w, h, y, p, f = V[n]; s.render.resolution_x = w; s.render.resolution_y = h; s.render.resolution_percentage = int(scale*100); e = EYE+vec(-.10, 0, 0) if n in ('app', 'back') else EYE; K.look(K.camera(), e, y, p, f); s.render.filepath = f'{WORK}/{tag}-{n}.png'; t = time.time(); bpy.ops.render.render(write_still=True); print(n, time.time()-t, flush=True)
def posed(on):
    """Everything opened or pressed, to look at the other side."""
    if not on: return
    pose(1); O('wiper_l').rotation_mode = O('wiper_r').rotation_mode = 'AXIS_ANGLE'
    for n in ('wiper_l', 'wiper_r'): a = O(n)['axis']; O(n).rotation_axis_angle = (.9, a[0], -a[2], a[1])
def direct(names='wide', scale='0.6', spp='32', op='0'):
    light(); mode('full'); tidy(); s = bpy.context.scene; s.cycles.samples = int(spp); s.cycles.use_denoising = True; s.view_settings.exposure = .6; s.cycles.max_bounces = 5; posed(op == '1')
    for n in AUTO+(('belt_off',) if op == '1' else ('belt',)): O(n).hide_render = True
    shots(names, 'dr', float(scale))
def preview(names='wide', op='0', scale='1'):
    bpy.ops.wm.open_mainfile(filepath=BLEND); tidy(); s = bpy.context.scene; mats = {a: X.emat('b_'+a, f'{WORK}/{a}.png') for a in SIZE}; X.outside(); posed(op == '1')
    X.dials(WORK+'/_d.png'); X.screenpic(WORK+'/_s.png'); X.knobpic(WORK+'/_k.png', 0); live = {'cluster': '_d', 'screen': '_s', 'knob_face': '_k'}
    for o in K.objs():
        k = o['kind']; m = mats[o['atlas']] if k == 'baked' else X.emat(o.name, f'{WORK}/{live[o.name]}.png') if o.name in live else X.emat('pt', col=(.20, .22, .17)) if k == 'paint' else None
        if k == 'glass': o.hide_render = True
        if m: o.data.materials.clear(); o.data.materials.append(m)
    for n in AUTO+(('belt_off',) if op == '1' else ('belt',)): O(n).hide_render = True
    s.cycles.samples = 16; s.cycles.use_denoising = False; s.cycles.max_bounces = 3; shots(names, 'pv', float(scale))

if __name__ == '__main__':
    a = sys.argv[1:]; os.makedirs(WORK, exist_ok=True)
    if a[0] == 'bake': bake_all(int(a[1]) if len(a) > 1 else 48, float(a[2]) if len(a) > 2 else 1, a[3].split(',') if len(a) > 3 else None)
    else: globals()[a[0]](*a[1:])
