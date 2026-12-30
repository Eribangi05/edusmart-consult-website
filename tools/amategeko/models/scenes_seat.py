"""The driver's seat for the 2D activities (drive.js): python scenes_seat.py car|moto [draft]
Pictures of 400 x 300 units with a clear background. Needs the .blend files and baked pictures of cockpit.py."""
import sys
from cockpit_out import *
from PIL import Image, ImageEnhance
F, HZ = 262, 116            # the camera of drive.js: focal length and horizon, in units
LOW = {'car': 86, 'moto': 30}   # the seat is drawn this much lower than a real eye would see it, so that the road stays visible

def face(path):
    """The dials without needles and numbers in the middle: drive.js draws those from the real speed of the scene."""
    import inspect
    src = inspect.getsource(dials); src = src.replace("a = math.radians(225); d.line((cx, cy, cx+r*.78*math.cos(a), cy-r*.78*math.sin(a)), fill=(240, 60, 40), width=9); d.ellipse((cx-26, cy-26, cx+26, cy+26), fill=(26, 27, 30)); ", '').replace("d.text((W/2, H/2-30), '0', fill=(255, 255, 255), font=ImageFont.load_default(110), anchor='mm'); ", '')
    assert '240, 60, 40' not in src and "'0'" not in src; g = dict(globals()); exec(src, g); g['dials'](path)

def go(k, draft=False):
    big = k == 'moto'; bpy.ops.wm.open_mainfile(filepath=f'{WORK}/{"moto" if big else "cockpit"}.blend'); s = bpy.context.scene
    for o in list(bpy.data.objects):
        if o.name.startswith('block_') or o.name in ('seat_driver', 'handbrake', 'pedal_clutch', 'pedal_brake', 'pedal_gas', 'selector', 'gate_auto', 'gate_face', 'mirror_mid', 'mirror_mid_housing') or o.name.startswith('mirror_') and not big: bpy.data.objects.remove(o)
    if not big:
        load_hands()
        for o in objs('hands'): o.hide_render = False
    face(WORK+'/_d.png'); knobpic(WORK+'/_k.png', 0); Image.new('RGB', (8, 8), (10, 24, 52)).save(WORK+'/_s1.png'); live = {'cluster': '_d', 'screen': '_s1', 'knob_face': '_k'}
    from bpy_extras.object_utils import world_to_camera_view as W2
    for o in [o for o in bpy.data.objects if o.type == 'MESH']:
        kd = o.get('kind'); m = None
        if kd == 'baked': m = emat('b_'+o.name, f"{WORK}/{o['atlas']}.png")
        elif o.name in live: m = emat(o.name, f'{WORK}/{live[o.name]}.png')
        elif o.name.startswith('mirror_'): m = emat(o.name, col=S(150, 176, 196))
        elif kd == 'glass': o.hide_render = True
        if m: o.data.materials.clear(); o.data.materials.append(m)
    w = bpy.data.worlds.new('w'); s.world = w; s.render.film_transparent = True; s.render.image_settings.color_mode = 'RGBA'; s.view_settings.view_transform = 'Standard'
    s.cycles.samples = 16 if draft else 48; s.cycles.use_denoising = False; s.cycles.max_bounces = 1; s.render.resolution_x, s.render.resolution_y = (800, 600) if draft else (1600, 1200); s.render.resolution_percentage = 100
    c = camera(); look(c, (.35, 0, 1.45) if big else EYE, 0, 0, 2*math.degrees(math.atan(200/F))); c.data.shift_y = (HZ+LOW[k]-150)/400; f = f'{WORK}/seat-{k}.png'; s.render.filepath = f; bpy.ops.render.render(write_still=True)
    bpy.context.view_layer.update()
    for n in ('cluster', 'screen') if not big else ('cluster', 'mirror_left', 'mirror_right'):
        o = bpy.data.objects[n]; q = [W2(s, c, o.matrix_world @ v.co) for v in o.data.vertices]; print(n, [round(v, 1) for v in (min(p.x for p in q)*400, 300-max(p.y for p in q)*300, max(p.x for p in q)*400, 300-min(p.y for p in q)*300)])
    im = Image.open(f).convert('RGBA')
    if not big:                 # no pillars and no roof: they would hide people and cars that the learner must see
        from PIL import ImageDraw
        m = Image.new('L', im.size, 255); u = im.width/400; d = ImageDraw.Draw(m); top = [(0, 303), (133, 224.5)]; a = np.asarray(im)[..., 3]; T = [(x, 215+((x-255)/115)**2*4.4) for x in range(147, 401)]; d.polygon([(0, 0)]+[(x*u, y*u) for x, y in top+T]+[(im.width, T[-1][1]*u), (im.width, 0)], fill=0)
        im.putalpha(Image.fromarray(np.minimum(np.asarray(m.resize(im.size)), a)))
    a = np.asarray(im).astype(float); n = a.copy(); n[..., :3] *= np.array([.24, .27, .36]); x0, y0, x1, y1 = [int(v*im.width/400) for v in ((156, 251, 244, 287) if not big else (164, 225, 236, 251))]
    lit = a[y0:y1, x0:x1, :3]; n[y0:y1, x0:x1, :3] = np.where(lit.max(-1, keepdims=True) > 95, lit, n[y0:y1, x0:x1, :3])
    for tag, v in (('', a), ('-night', n)):
        q = Image.fromarray(v.clip(0, 255).astype('uint8'), 'RGBA').resize((1200, 900) if not draft else im.size, Image.LANCZOS); g = f'{WORK}/_seat-{k}{tag}.webp' if draft else f'{OUT}/seat-{k}{tag}.webp'
        q.save(g, quality=82, method=6, alpha_quality=90); print(g, os.path.getsize(g)//1024, 'KB')

if __name__ == '__main__': go(sys.argv[1], len(sys.argv) > 2)
