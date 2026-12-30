"""Export and check pictures."""
import cockpit
from cockpit import *
from cockpit import finish, load_hands, setup_bake
from cockpit_lib import *

def emat(name, path=None, col=None, tint=None):
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; nt.nodes.clear(); e = nt.nodes.new('ShaderNodeEmission'); o = nt.nodes.new('ShaderNodeOutputMaterial'); nt.links.new(e.outputs[0], o.inputs[0])
    if path: t = nt.nodes.new('ShaderNodeTexImage'); t.image = bpy.data.images.load(path, check_existing=True); nt.links.new(t.outputs[0], e.inputs[0])
    else: e.inputs[0].default_value = (*col, 1)
    return m

def outside():
    """Simple bright training ground, already lit colours."""
    s = bpy.context.scene; w = bpy.data.worlds.new('pv'); s.world = w; w.use_nodes = True; nt = w.node_tree; nt.nodes.clear(); N = nt.nodes.new; L = nt.links.new
    g = N('ShaderNodeTexCoord'); sp = N('ShaderNodeSeparateXYZ'); L(g.outputs['Generated'], sp.inputs[0]); r = N('ShaderNodeValToRGB'); L(sp.outputs[2], r.inputs[0])
    e = r.color_ramp.elements; e[0].position = 0; e[0].color = (*S(196, 222, 244), 1); e[1].position = .6; e[1].color = (*S(74, 142, 220), 1)
    nz = N('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value = 3; nz.inputs['Detail'].default_value = 6; mp = N('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (1, 1, 3.5); L(g.outputs['Generated'], mp.inputs[0]); L(mp.outputs[0], nz.inputs[0]); r2 = N('ShaderNodeValToRGB'); r2.color_ramp.elements[0].position = .52; r2.color_ramp.elements[1].position = .72; L(nz.outputs[0], r2.inputs[0])
    mx = N('ShaderNodeMix'); mx.data_type = 'RGBA'; L(r2.outputs[0], mx.inputs[0]); L(r.outputs[0], mx.inputs[6]); mx.inputs[7].default_value = (.93, .95, .97, 1); b = N('ShaderNodeBackground'); L(mx.outputs[2], b.inputs[0]); o = N('ShaderNodeOutputWorld'); L(b.outputs[0], o.inputs[0])
    rng = np.random.default_rng(4)
    def mesh(name, vs, fs, col):
        me = bpy.data.meshes.new(name); me.from_pydata(vs, [], fs); ob = bpy.data.objects.new(name, me); s.collection.objects.link(ob); me.materials.append(emat(name, col=S(*col))); return ob
    R = lambda x0, x1, y0, y1, z: [(x0, y0, z), (x1, y0, z), (x1, y1, z), (x0, y1, z)]
    mesh('tar', R(-200, 200, -200, 200, 0), [(0, 1, 2, 3)], (112, 112, 114)); mesh('gr', R(48, 200, -200, 200, .02), [(0, 1, 2, 3)], (112, 140, 62)); mesh('gr2', R(-200, 200, 14, 60, .02), [(0, 1, 2, 3)], (112, 140, 62)); mesh('gr3', R(-200, 200, -60, -16, .02), [(0, 1, 2, 3)], (112, 140, 62)); mesh('gr4', R(-200, -30, -200, 200, .02), [(0, 1, 2, 3)], (112, 140, 62))
    for y in (-3.2, 2.4):
        for k in range(8): mesh('ln', R(5+k*5, 7.6+k*5, y, y+.13, .01), [(0, 1, 2, 3)], (240, 240, 236))
    for i in range(70):
        a = rng.uniform(0, 2*math.pi); d = rng.uniform(52, 75); x, y = math.cos(a)*d, math.sin(a)*d
        for k in range(5):
            bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=2, radius=rng.uniform(1.3, 2.4), location=(x+rng.normal()*1.2, y+rng.normal()*1.2, 4+rng.normal()*1.0)); g = int(rng.uniform(70, 120)); bpy.context.object.data.materials.append(emat('tree', col=S(int(g*.62), g, int(g*.38))))
    for k in range(6):
        for y in (-2.2, 3.0): bpy.ops.mesh.primitive_cone_add(radius1=.17, radius2=.03, depth=.6, location=(9+k*5, y, .3)); bpy.context.object.data.materials.append(emat('cone', col=S(240, 98, 32)))
    n = 90; v = []; 
    for i in range(n): a = 2*math.pi*i/n; h = 9+7*math.sin(a*2+1)+4*math.sin(a*5); v += [(150*math.cos(a), 150*math.sin(a), 0), (150*math.cos(a), 150*math.sin(a), h)]
    mesh('hill', v, [(2*i, 2*((i+1) % n), 2*((i+1) % n)+1, 2*i+1) for i in range(n)], (112, 140, 128))

def dials(path):
    from PIL import Image, ImageDraw, ImageFont
    W, H = 1360, 520; im = Image.new('RGB', (W, H), (9, 10, 13)); d = ImageDraw.Draw(im); f = ImageFont.load_default(34)
    for cx, mx, st, lab in ((W*.234, 8, 1, 'x1000'), (W*.766, 180, 20, 'km/h')):
        cy = H/2; r = 220; d.ellipse((cx-r, cy-r, cx+r, cy+r), fill=(14, 16, 22)); n = int(mx/st)
        for i in range(n*2+1):
            a = math.radians(225-270*i/(2*n)); r0 = r*(.86 if i % 2 else .80); d.line((cx+r0*math.cos(a), cy-r0*math.sin(a), cx+r*.95*math.cos(a), cy-r*.95*math.sin(a)), fill=(235, 240, 250), width=4 if i % 2 else 7)
            if i % 2 == 0: d.text((cx+r*.64*math.cos(a), cy-r*.64*math.sin(a)), str(i//2*st), fill=(240, 244, 250), font=f, anchor='mm')
        d.arc((cx-r+4, cy-r+4, cx+r-4, cy+r-4), 0, 360, fill=(70, 110, 190), width=4); a = math.radians(225); d.line((cx, cy, cx+r*.78*math.cos(a), cy-r*.78*math.sin(a)), fill=(240, 60, 40), width=9); d.ellipse((cx-26, cy-26, cx+26, cy+26), fill=(26, 27, 30)); d.text((cx, cy+r*.55), lab, fill=(200, 210, 225), font=f, anchor='mm')
    d.rounded_rectangle((W/2-112, 60, W/2+112, H-60), 14, fill=(12, 22, 44)); d.text((W/2, H/2-30), '0', fill=(255, 255, 255), font=ImageFont.load_default(110), anchor='mm'); d.text((W/2, H/2+60), 'km/h', fill=(200, 215, 240), font=f, anchor='mm'); im.save(path)
def screenpic(path):
    from PIL import Image, ImageDraw, ImageFont
    im = Image.new('RGB', (950, 550), (8, 30, 74)); d = ImageDraw.Draw(im)
    for y in range(550): d.line((0, y, 950, y), fill=(6+y//60, 24+y//12, 60+y//7))
    d.text((475, 380), 'Prêt à démarrer', fill=(240, 245, 255), font=ImageFont.load_default(64), anchor='mm'); d.rounded_rectangle((330, 190, 620, 270), 26, fill=(70, 150, 240)); d.polygon([(385, 190), (430, 125), (530, 125), (575, 190)], fill=(70, 150, 240)); d.ellipse((365, 240, 425, 300), fill=(20, 50, 110)); d.ellipse((525, 240, 585, 300), fill=(20, 50, 110)); im.save(path)
def knobpic(p, g):
    from PIL import Image, ImageDraw, ImageFont
    if g: im = Image.new('RGB', (130, 520), (10, 10, 12)); d = ImageDraw.Draw(im); [d.text((65, 80+i*120), c, fill=(235, 238, 245), font=ImageFont.load_default(80), anchor='mm') for i, c in enumerate('PRND')]
    else:
        im = Image.new('RGB', (256, 256), (12, 12, 14)); d = ImageDraw.Draw(im); F = ImageFont.load_default(44)
        for i, (a, b) in enumerate((('1', '2'), ('3', '4'), ('5', 'R'))): x = 68+60*i; d.line((x, 88, x, 168), fill=(230, 232, 238), width=6); d.text((x, 62), a, fill=(240, 240, 245), font=F, anchor='mm'); d.text((x, 194), b, fill=(240, 240, 245), font=F, anchor='mm')
        d.line((68, 128, 188, 128), fill=(230, 232, 238), width=6)
    im.save(p)

VIEWS = {'wide': (1280, 720, 0, -14, 50), 'tall': (585, 1140, 0, -14, 72), 'left': (960, 540, -75, -14, 50), 'right': (960, 540, 75, -18, 50), 'back': (960, 540, 150, -8, 50), 'stack': (960, 640, 27, -34, 42), 'foot': (800, 600, 8, -48, 50), 'dials': (960, 480, 0, -22, 26), 'wide8': (1280, 720, 0, -8, 50), 'mirror': (960, 540, 34, 4, 40)}
def preview(names='wide,tall', auto='0', hands='1', src='png', tag=''):
    """Draw the exported look: baked pictures as emission, live parts with stand-ins."""
    bpy.ops.wm.open_mainfile(filepath=BLEND); s = bpy.context.scene; [bpy.data.objects.remove(o) for o in list(bpy.data.objects) if o.name.startswith('block_')]
    if hands == '1':
        load_hands()
        for o in objs('hands'): o.hide_render = False
    mats = {a: emat('b_'+a, f'{WORK}/{a}.png') for a in FILES if os.path.exists(f'{WORK}/{a}.png')}
    dials(WORK+'/_d.png'); screenpic(WORK+'/_s.png'); knobpic(WORK+'/_k.png', 0); knobpic(WORK+'/_g.png', 1); live = {'cluster': '_d', 'screen': '_s', 'knob_face': '_k', 'gate_face': '_g'}
    outside()
    sun = bpy.data.objects.new('sun', bpy.data.lights.new('sun', 'SUN')); s.collection.objects.link(sun); sun.data.energy = 3; sun.rotation_euler = Vector((-.5, -.42, -1)).to_track_quat('-Z', 'Y').to_euler()
    for o in objs():
        k = o.get('kind'); m = None
        if k == 'baked': m = mats[o['atlas']]
        elif o.name in live: m = emat(o.name, f'{WORK}/{live[o.name]}.png')
        elif k == 'glass': o.hide_render = True
        if m: o.data.materials.clear(); o.data.materials.append(m)
    for n in (('lever_manual', 'gate_manual', 'knob_face') if auto == '1' else ('selector', 'gate_auto', 'gate_face')): bpy.data.objects[n].hide_render = True
    s.cycles.samples = 24; s.cycles.use_denoising = False; s.cycles.max_bounces = 3; s.cycles.pixel_filter_type = 'BLACKMAN_HARRIS'
    for n in names.split(','):
        w, h, yaw, pit, fov = VIEWS[n]; s.render.resolution_x = w; s.render.resolution_y = h; look(camera(), EYE, yaw, pit, fov); s.render.filepath = f'{WORK}/{tag}pv-{n}.png'; t = time.time(); bpy.ops.render.render(write_still=True); print(n, time.time()-t)

def direct(names='wide', scale='0.6', spp='48'):
    """Quick path traced look straight from the model (no baking)."""
    setup_bake(); mode('full'); s = bpy.context.scene; s.cycles.samples = int(spp); s.cycles.use_denoising = True; s.view_settings.exposure = .6; s.render.resolution_percentage = int(float(scale)*100); s.cycles.max_bounces = 5
    if os.path.exists(WORK+'/hands.blend') and os.environ.get('HANDS'):
        with bpy.data.libraries.load(WORK+'/hands.blend') as (a, b): b.objects = [n for n in a.objects if n.startswith('hand_')]
        for o in b.objects: s.collection.objects.link(o); o.parent = bpy.data.objects['steering']; o.location = (0, 0, 0)
    for n in names.split(','):
        w, h, yaw, pit, fov = VIEWS[n]; s.render.resolution_x = w; s.render.resolution_y = h; look(camera(), EYE, yaw, pit, fov); s.render.filepath = f'{WORK}/dr-{n}.png'; t = time.time(); bpy.ops.render.render(write_still=True); print(n, time.time()-t)

def hands():
    from cockpit_hands import make
    reset(); st = bpy.data.objects.new('st', None); st['wpos'] = [1.52, .36, .86]; bpy.context.scene.collection.objects.link(st); O = make(); print({k: tris(o) for k, o in O.items()})
    unwrap(list(O.values()), .004); bpy.ops.wm.save_as_mainfile(filepath=WORK+'/hands.blend')

def handlook(spp='32'):
    """Close pictures of the left and right hand from the driver's eye."""
    os.environ['HANDS'] = '1'; VIEWS['hl'] = (700, 700, -17, -25, 16); VIEWS['hr'] = (700, 700, 17, -25, 16); VIEWS['hs'] = (1280, 720, 0, -16, 50); direct('hl,hr,hs', '1', spp)

def glb(path, keep):
    """Write chosen objects; one plain material per kind and picture, with the extras the app reads."""
    mats = {}; done = {}
    for o in keep:
        if o.type != 'MESH': continue
        k = o['kind']; at = o['atlas']; key = (k, at if k == 'baked' else o.name if k in ('face', 'screen') else '')
        if key not in mats:
            m = bpy.data.materials.new('_'.join([k]+([key[1]] if key[1] else []))); m['kind'] = k
            if k == 'baked': m['map'] = FILES[at]
            if k == 'paint': m['color'] = [.90, .90, .88]
            mats[key] = m
        o.data.materials.clear(); o.data.materials.append(mats[key]); o.data.polygons.foreach_set('material_index', [0]*len(o.data.polygons))
        for n in [a.name for a in o.data.attributes if a.name in ('dens', 'tint')]: o.data.attributes.remove(o.data.attributes[n])
    bpy.ops.object.select_all(action='DESELECT')
    for o in bpy.data.objects:
        o.select_set(o in keep)
        if o in keep: o.hide_render = False; [o.__delitem__(k) for k in ('atlas', 'wpos', 'kind') if k in o]
    bpy.ops.export_scene.gltf(filepath=path, export_format='GLB', use_selection=True, export_extras=True, export_apply=False, export_animations=False, export_image_format='NONE', export_tangents=False, export_vertex_color='NONE', export_yup=True, export_cameras=False, export_lights=False)
    info(path)

def info(path):
    import json, struct
    b = open(path, 'rb').read(); n = struct.unpack('<I', b[12:16])[0]; j = json.loads(b[20:20+n]); tot = 0
    for i, o in enumerate(j['nodes']):
        t = 0
        if 'mesh' in o: t = sum(j['accessors'][p['indices']]['count']//3 for p in j['meshes'][o['mesh']]['primitives']); tot += t; pr = j['meshes'][o['mesh']]['primitives'][0]; mk = j['materials'][pr['material']].get('extras'); at = ''.join(a[0] for a in pr['attributes'])
        else: mk = at = ''
        print('  %-21s %6d %s %s %s children %s' % (o['name'], t, at, mk, o.get('extras', ''), [j['nodes'][c]['name'] for c in o.get('children', [])]))
    print(os.path.basename(path), len(b)//1024, 'KB', tot, 'triangles')

def export():
    bpy.ops.wm.open_mainfile(filepath=BLEND)
    for o in [o for o in bpy.data.objects if o.name.startswith('block_')]: bpy.data.objects.remove(o)
    load_hands(); st = bpy.data.objects['steering']; H = [o for o in bpy.data.objects if o.name.startswith('hand_')]
    glb(OUT+'/cockpit.glb', [o for o in bpy.data.objects if 'atlas' in o])
def export_hands():
    bpy.ops.wm.open_mainfile(filepath=WORK+'/hands.blend'); st = bpy.data.objects.get('st') or bpy.data.objects.new('st', None)
    if st.name not in bpy.context.scene.collection.objects: bpy.context.scene.collection.objects.link(st)
    st.name = 'steering'; st.location = (1.52, .36, .86); st['axis'] = [-.9135, .4067, 0]; H = [o for o in bpy.data.objects if o.name.startswith('hand_')]
    for o in H: o.parent = st; o.location = (0, 0, 0)
    glb(OUT+'/hands.glb', H+[st])

def sprites(which=''):
    """Front-lit pictures for the on-screen controls, clear background."""
    from PIL import Image
    from cockpit_parts import WF, PV
    bpy.ops.wm.open_mainfile(filepath=BLEND); mode('full'); s = bpy.context.scene; w = bpy.data.worlds.new('st'); s.world = w; w.use_nodes = True; nt = w.node_tree; nt.nodes.clear(); N = nt.nodes.new
    tc = N('ShaderNodeTexCoord'); sp = N('ShaderNodeSeparateXYZ'); r = N('ShaderNodeValToRGB'); b = N('ShaderNodeBackground'); o = N('ShaderNodeOutputWorld'); L = nt.links.new
    L(tc.outputs['Generated'], sp.inputs[0]); mr = N('ShaderNodeMapRange'); mr.inputs['From Min'].default_value = -1; L(sp.outputs[2], mr.inputs[0]); L(mr.outputs[0], r.inputs[0]); L(r.outputs[0], b.inputs[0]); L(b.outputs[0], o.inputs[0]); b.inputs[1].default_value = 1.1
    e = r.color_ramp.elements; e[0].position = .30; e[0].color = (.10, .10, .11, 1); e[1].position = .85; e[1].color = (1.5, 1.55, 1.65, 1); m = e.new(.52); m.color = (.42, .43, .46, 1)
    s.render.film_transparent = True; s.cycles.samples = 64; s.cycles.use_denoising = True; s.render.image_settings.color_mode = 'RGBA'; s.view_settings.exposure = .35; s.view_settings.look = 'None'
    key = bpy.data.objects.new('key', bpy.data.lights.new('key', 'AREA')); s.collection.objects.link(key); rim = bpy.data.objects.new('rim', bpy.data.lights.new('rim', 'AREA')); s.collection.objects.link(rim)
    jobs = {'pedal-clutch': (['pedal_clutch'], 220, 260), 'pedal-brake': (['pedal_brake'], 220, 260), 'pedal-gas': (['pedal_gas'], 220, 260), 'lever-manual': (['lever_manual', 'gate_manual'], 240, 320), 'lever-auto': (['selector', 'gate_auto'], 240, 320), 'handbrake': (['handbrake'], 300, 160), 'wheel': (['steering'], 512, 512)}
    cam = camera(); cam.data.type = 'ORTHO'; cam.data.clip_start = .001
    for nm, (names, W, H) in jobs.items():
        if which and nm not in which.split(','): continue
        ob = [bpy.data.objects[n] for n in names]
        for x in bpy.data.objects:
            if x.type == 'MESH': x.hide_render = x not in ob
        t = math.radians
        if 'pedal' in nm: d = vec(math.cos(t(40)), 0, -math.sin(t(40))); up = vec(0, 0, 1)
        elif 'lever' in nm: d = unit(vec(.62, -.10, -.60)); up = vec(0, 0, 1)
        elif nm == 'handbrake': d = unit(vec(.35, .75, -.48)); up = vec(0, 0, 1)
        else: d = -WF.n; up = vec(0, 0, 1)
        side = unit(np.cross(d, up)); up = np.cross(side, d); P = np.vstack([np.array([x.matrix_world @ v.co for v in x.data.vertices]) for x in ob])
        if 'pedal' in nm:
            F = bpy.data.objects[names[0]]; P = P[P[:, 0] < P[:, 0].min()+(.068 if 'gas' in nm else .052)]; P = P[P[:, 2] < P[:, 2].min()+(.105 if 'gas' in nm else .082)]
        u, v = P @ side, P @ up; mg = 1.06; s.render.resolution_x = W; s.render.resolution_y = H; s.render.resolution_percentage = 100
        cw = max((u.max()-u.min())*mg, (v.max()-v.min())*mg*W/H); cam.data.sensor_fit = 'HORIZONTAL'; cam.data.ortho_scale = cw
        c = side*(u.max()+u.min())/2+up*(v.max()+v.min())/2+d*(P @ d).mean(); cam.location = c-d*.6
        from mathutils import Matrix
        cam.rotation_euler = Matrix((side, up, -d)).transposed().to_euler()
        sz = cw; s.view_settings.exposure = -.55 if 'pedal' in nm else .35
        for l, off, en in ((key, -d*1.0+up*.9-side*.7, 9), (rim, -d*.25+up*1.0+side*.9, 5)):
            l.location = c+off*sz*2.0; l.rotation_euler = Vector(-off).to_track_quat('-Z', 'Y').to_euler(); l.data.size = sz*1.3; l.data.energy = en*sz*sz*4
        f = f'{WORK}/ui-{nm}.png'; s.render.filepath = f; bpy.ops.render.render(write_still=True); im = Image.open(f); q = 86
        im.save(f'{OUT}/ui-{nm}.webp', quality=q, method=6); print(nm, os.path.getsize(f'{OUT}/ui-{nm}.webp')/1024)
    bg = Image.new('RGB', (1500, 520), (20, 34, 60)); x = 0
    for nm in jobs:
        im = Image.open(f'{WORK}/ui-{nm}.png').convert('RGBA'); k = .8 if nm != 'wheel' else 1; im = im.resize((int(im.width*k), int(im.height*k))); 
        if x+im.width > 1500: break
        bg.paste(im, (x, 0 if nm == 'wheel' else 20+260*(0)), im); x += im.width+4
    bg.save(WORK+'/m.png')

# ---------------------------------------------------------------- motorcycle and big vehicles
EXTRA = {'moto': dict(mod='cockpit_moto', eye=(.35, 0, 1.45), at={'moto': 1024}, ground=0, out='cockpit-moto.glb', cull=[]),
         'big': dict(mod='cockpit_big', eye=(0, 0, 0), at={'big': 1024, 'bigm': 1024, 'bigc': 512}, ground=-1.95, out='cockpit-big.glb', cull=['cab_dash', 'cab_frame'])}
FILES.update(moto='cockpit-moto.webp', big='cockpit-big.webp', bigm='cockpit-big-moving.webp', bigc='cockpit-big-cab.webp')
EV2 = {'moto': .55, 'big': 1.0, 'bigm': 1.0, 'bigc': 1.0}
def xbuild(k):
    import importlib, cockpit_lib as L; c = EXTRA[k]; reset(); L.EYE = np.array(c['eye'], float); O = importlib.import_module(c['mod']).build()
    if c['cull']: ob = [O[n] for n in c['cull']]; e = L.EYE; cull_hidden(ob, ob, [Vector(e+vec(*d)) for d in ((0, 0, 0), (.1, 0, 0), (-.1, 0, 0), (0, .1, 0), (0, -.14, 0), (0, 0, .1), (.14, 0, -.1), (0, 0, -.08))])
    for a in c['at']: unwrap([o for o in O.values() if o['atlas'] == a], .0022)
    for o in O.values(): print('  %-20s %6d' % (o.name, tris(o)))
    print('TOTAL', sum(tris(o) for o in O.values())); camera(); bpy.ops.wm.save_as_mainfile(filepath=f'{WORK}/{k}.blend')
def xlight(k):
    c = EXTRA[k]; bpy.ops.wm.open_mainfile(filepath=f'{WORK}/{k}.blend'); light_rig(); g = bpy.data.objects['ground']; g.location.z = c['ground']
    for o in [o for o in bpy.data.objects if o.name.split('.')[0] in ('roof', 'bonnet', 'boot', 'wall', 'wall2')]: bpy.data.objects.remove(o)
    for o in [o for o in bpy.data.objects if o.type == 'LIGHT' and o.data.type == 'AREA']:
        if k == 'moto': bpy.data.objects.remove(o)
        else: o.location += Vector((-1.02, -.36, -1.17))
    if k == 'big':
        me = bpy.data.meshes.new('lid'); me.from_pydata([(.92, -1.7, .70), (.92, .6, .70), (-1.6, .6, .70), (-1.6, -1.7, .70), (-1.6, .6, -1.2), (-1.6, -1.7, -1.2), (1.25, -1.7, -.7), (1.25, .6, -.7), (1.25, .6, -1.3), (1.25, -1.7, -1.3)], [], [(0, 1, 2, 3), (3, 2, 4, 5), (6, 7, 8, 9)]); ob = bpy.data.objects.new('lid', me); bpy.context.scene.collection.objects.link(ob); me.materials.append(bpy.data.materials['ground'])
    look(camera(), c['eye'], 0, -22, 60)
def xdirect(k, spp='16', scale='.7'):
    xlight(k); mode('full'); s = bpy.context.scene; s.cycles.samples = int(spp); s.cycles.use_denoising = True; s.cycles.max_bounces = 4; s.render.resolution_x = 1280; s.render.resolution_y = 720; s.render.resolution_percentage = int(float(scale)*100); s.view_settings.exposure = .4 if k == 'big' else -.7
    s.render.filepath = f'{WORK}/dr-{k}.png'; bpy.ops.render.render(write_still=True)
def xbake(k, spp='48', scale='1'):
    xlight(k); s = bpy.context.scene; s.cycles.max_bounces = 6 if k == 'big' else 3; s.cycles.sample_clamp_indirect = 4; s.cycles.use_adaptive_sampling = False
    for a, size in EXTRA[k]['at'].items():
        ob = objs(a); n = int(size*float(scale)); mode('smooth'); c = bake(ob, n, int(spp)); mode('detail'); np.save(f'{WORK}/{a}_raw.npy', c); np.save(f'{WORK}/{a}_detail.npy', bake(ob, n, 4, 'EMIT')); print(a, 'baked')
def xpost(k):
    for a in EXTRA[k]['at']: finish(a, EV2[a], 80)
def xexport(k): bpy.ops.wm.open_mainfile(filepath=f'{WORK}/{k}.blend'); [bpy.data.objects.remove(o) for o in list(bpy.data.objects) if o.name.startswith('block_')]; glb(OUT+'/'+EXTRA[k]['out'], [o for o in bpy.data.objects if 'atlas' in o])
def xpreview(k, names='wide', yaw='0'):
    c = EXTRA[k]; bpy.ops.wm.open_mainfile(filepath=f'{WORK}/{k}.blend'); s = bpy.context.scene; [bpy.data.objects.remove(o) for o in list(bpy.data.objects) if o.name.startswith('block_')]; outside(); dials(WORK+'/_d.png'); knobpic(WORK+'/_k.png', 0)
    for o in bpy.data.objects:
        if 'atlas' not in o and o.type == 'MESH': o.location.z += c['ground']
        if 'atlas' in o and o.type == 'MESH':
            kd = o['kind']; m = emat('b', f"{WORK}/{o['atlas']}.png") if kd == 'baked' else emat('l', WORK+('/_k.png' if o.name == 'knob_face' else '/_d.png')) if kd == 'face' else None
            if m: o.data.materials.clear(); o.data.materials.append(m)
    s.cycles.samples = 24; s.cycles.max_bounces = 3; s.cycles.use_denoising = False
    V_ = {'wide': (1280, 720, 0, -20, 60), 'tall': (585, 1140, 0, -22, 76), 'left': (960, 540, -60, -14, 55), 'right': (960, 540, 60, -16, 55)}
    for n in names.split(','): w, h, y, p, f = V_[n]; s.render.resolution_x = w; s.render.resolution_y = h; look(camera(), c['eye'], y, p, f); s.render.filepath = f'{WORK}/pv-{k}-{n}.png'; bpy.ops.render.render(write_still=True)
