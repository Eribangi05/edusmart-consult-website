"""Traffic lights of the Kigali drive: own generic models, no maker's name, no claim that the real ones look exactly like this. Newspapers say that Kigali's
lights show the seconds left, so every light has a counter. The lamps here are dark glass; what is lit (and the digits) is drawn by amategeko/signals3d.js.
    python signals.py            writes amategeko/assets/world/signals.glb and signals.webp (the picture sheet)
    python signals.py look       also renders two still pictures into the scratch folder WORLD_TMP, to look at (Cycles)
Built with the tools of world_cameras.py (same Blender axes: x to the traffic that comes, y left, z up; file and game: x, z, -y). Parts sig_post, sig_arm,
sig_ped, each _near and _far, one draw call each. The arm reaches to -y (the right of the way it faces); the game mirrors it for the other side.
extras.at of the near parts says where the lamps are: heads [x, up, side, radius, step between lamps], boxes [x, up, side, half width, half height]."""
import json, math, os, struct, sys, tempfile, numpy as np
import bpy, bmesh
from mathutils import Vector
from PIL import Image, ImageDraw
import world_cameras as C
from world_common import OUT, TMP, fbm
from world_cameras import T, box, lathe, rod, add
PI = math.pi; N = C.N = 512; NEAR = True
C.AT.clear(); C.AT.update(white=(484, 4, 508, 28), grime=(0, 0, 200, 200), dust=(204, 0, 332, 128), plate=(336, 0, 480, 256), lens=(204, 132, 332, 260), galv=(0, 264, 512, 392), door=(0, 396, 100, 508), concrete=(104, 396, 216, 508), mesh=(220, 396, 332, 508))
C.MAT.clear(); C.MAT.update(galv=((.50, .51, .52), .42, .45), hood=((.050, .052, .054), .62, 0), body=((.062, .064, .066), .55, 0), plate=((.80, .80, .78), .6, 0), cab=((.40, .41, .40), .55, .1), concrete=((.44, .41, .37), .93, 0),
    red=((.200, .014, .012), .16, 0), amber=((.200, .092, .010), .16, 0), green=((.010, .120, .062), .16, 0), pane=((.050, .052, .056), .22, 0))

def sheet():
    a = np.ones((N, N, 3)); rg = np.random.default_rng(8)
    def put(k, v): x0, y0, x1, y1 = C.AT[k]; a[y0:y1, x0:x1] = np.clip(v, 0, 1)
    def size(k): x0, y0, x1, y1 = C.AT[k]; return y1 - y0, x1 - x0
    warm = np.array([1, .86, .68])                                                    # the red-brown dust of the roads
    h, w = size('grime'); g = .52 + .22 * (fbm(h, w, 2, 1) - .5) * 2; run = np.clip(fbm(h, w, 1.3, 2, ax=.10) - .56, 0, 1) * 4; put('grime', g[..., None] * (1 - run[..., None] * .5) + run[..., None] * .34 * warm)
    h, w = size('dust'); g = .70 + .5 * (fbm(h, w, 2, 3) - .5); put('dust', g[..., None] * np.array([1, .90, .76]))
    h, w = size('plate'); im = Image.new('RGB', (w * 4, h * 4), (226, 226, 220)); d = ImageDraw.Draw(im); d.rounded_rectangle((20, 16, w * 4 - 20, h * 4 - 16), 44, fill=(30, 31, 32)); q = np.asarray(im.resize((w, h), Image.LANCZOS)) / 255.
    dirt = np.clip(fbm(h, w, 1.5, 5, ax=.14) - .5, 0, 1)[..., None] * 1.5; put('plate', q * (1 - .30 * dirt) + .035 * dirt * warm)
    h, w = size('lens'); y, x = np.mgrid[0:h, 0:w]; r = np.hypot(x - w / 2 + .5, y - h / 2 + .5) / (w / 2); cell = ((x // 1 + (y // 7 % 2) * 4) % 8 - 3.5) ** 2 + (y % 7 - 3) ** 2; c = .50 + .42 * np.exp(-cell / 5); c = c * (1 - .35 * np.clip(r, 0, 1) ** 2) + .10 * np.clip(1 - np.hypot(x - w * .34, y - h * .28) / 26, 0, 1); put('lens', np.dstack([c] * 3))
    h, w = size('galv'); y, x = np.mgrid[0:h, 0:w]; P = rg.random((900, 2)) * (h, w); s = np.empty((h, w)); V = rg.random(900)                              # zinc flowers, rain marks, red dust and wear at the foot (left)
    for i in range(h): dy = np.abs(P[:, 0] - i); dy = np.minimum(dy, h - dy); s[i] = V[np.argmin(dy[None] ** 2 + (np.arange(w)[:, None] - P[None, :, 1]) ** 2, 1)]
    g = .80 + .12 * (s - .5) + .22 * (fbm(h, w, 2, 6) - .5) - .28 * np.clip(fbm(h, w, 1.4, 7, ax=9) - .57, 0, 1) * 3; q = np.dstack([g, g, g]); k = np.clip(1 - x / 62., 0, 1)[..., None] ** 1.4 * (.55 + .6 * fbm(h, w, 1.6, 9)[..., None]); q = q * (1 - .75 * k) + .75 * k * np.array([.50, .34, .22])
    for x0, y0, e, f in ((150, 30, 26, 18), (171, 40, 16, 22), (196, 88, 22, 15)):                                                                        # where paper was glued and torn off
        m = np.zeros((h, w)); m[y0:y0 + f, x0:x0 + e] = 1; m *= fbm(h, w, 1.2, x0) > .46; q = q * (1 - .55 * m[..., None]) + .55 * m[..., None] * np.array([.93, .91, .85])
    put('galv', q)
    h, w = size('door'); im = Image.new('RGB', (w * 4, h * 4), (214, 214, 210)); d = ImageDraw.Draw(im); d.rounded_rectangle((22, 22, w * 4 - 22, h * 4 - 22), 10, outline=(92, 92, 92), width=7); d.ellipse((w * 4 - 74, h * 2 - 18, w * 4 - 38, h * 2 + 18), fill=(70, 70, 70)); [d.line((90, y, w * 4 - 130, y), fill=(120, 120, 120), width=7) for y in range(70, 150, 18)]
    q = np.asarray(im.resize((w, h), Image.LANCZOS)) / 255.; put('door', q * (.82 + .28 * fbm(h, w, 1.8, 11))[..., None] * (1 - .30 * np.linspace(0, 1, h)[:, None, None] ** 3 * (1 - warm * .8)))
    h, w = size('concrete'); c = .72 + .5 * (fbm(h, w, 1.8, 12) - .5); put('concrete', np.dstack([c, c * .95, c * .88]))
    h, w = size('mesh'); y, x = np.mgrid[0:h, 0:w]; c = .62 + .30 * np.exp(-((x % 7 - 3) ** 2 + (y % 7 - 3) ** 2) / 4.); put('mesh', np.dstack([c] * 3))
    im = Image.fromarray((np.clip(a, 0, 1) * 255 + .5).astype('u1')); p = os.path.join(OUT, 'signals.webp'); im.save(p, quality=78, method=6); im.save(TMP + '/signals.png'); print('sheet', os.path.getsize(p) // 1024, 'KB')

# ---------- where on the sheet
def rect(k, y0, z0, w, h):                                                             # looked at from +x
    a, b, c, d = C.AT[k]; return lambda v, p: ((a + 1 + min(1, max(0, .5 - (v.y - y0) / w)) * (c - a - 2)) / N, 1 - (b + 1 + min(1, max(0, .5 - (v.z - z0) / h)) * (d - b - 2)) / N)
def worn(v, p):                                                                        # plastic: rain marks run down, dust lies on top
    n = p.normal; k = 'dust' if n.z > .55 else 'grime'; x0, y0, x1, y1 = C.AT[k]; a, b = (v.x, v.y) if abs(n.z) > .55 else (v.y, v.z) if abs(n.x) > .6 else (v.x + 3, v.z); m = p.center; ca, cb = (m.x, m.y) if abs(n.z) > .55 else (m.y, m.z) if abs(n.x) > .6 else (m.x + 3, m.z)
    S = 1.6; f = lambda t, c, lo, hi: lo + 3 + min(1, max(0, (c / S) % 1 + (t - c) / S)) * (hi - lo - 6); return f(a, ca, x0, x1) / N, 1 - f(b, cb, y0, y1) / N
def stone(v, p): a, b, c, d = C.AT['concrete']; q = (v.x + v.y * .3, v.y + v.z); return (a + 3 + (q[0] + .5) % 1 * (c - a - 6)) / N, 1 - (b + 3 + (q[1] + .5) % 1 * (d - b - 6)) / N

def tube(pts, rad, m='galv', n=None, top=6.6):
    """a bent post: rings along points, thinner to the end; the picture runs along it from the foot"""
    n = n or (14 if NEAR else 6); P = [Vector(p) for p in pts]; v, f, uv = [], [], []; s = 0; x0, y0, x1, y1 = C.AT['galv']; ref = Vector((1, 0, 0))
    for i, p in enumerate(P):
        d = (P[min(i + 1, len(P) - 1)] - P[max(i - 1, 0)]).normalized(); w = d.cross(ref).normalized(); s += (p - P[i - 1]).length if i else 0
        for j in range(n + 1): t = PI + 2 * PI * j / n; v.append(p + (ref * math.cos(t) + w * math.sin(t)) * rad[i]); uv.append(((x0 + 2 + min(1, s / top) * (x1 - x0 - 4)) / N, 1 - (y0 + 2 + j / n * (y1 - y0 - 4)) / N))
    k = n + 1
    for i in range(len(P) - 1): f += [(i * k + j, i * k + j + 1, (i + 1) * k + j + 1, (i + 1) * k + j) for j in range(n)]
    me = bpy.data.meshes.new('t'); me.from_pydata([tuple(q) for q in v], [], f); me.update(); me.uv_layers.new(); [setattr(me.uv_layers[0].data[l], 'uv', uv[me.loops[l].vertex_index]) for p in me.polygons for l in p.loop_indices]
    return add(me, m, uv=None, smooth=60)
def cap(p, r, d=(0, 0, 1), m='galv'): q = Vector(d).to_track_quat('Z', 'Y').to_matrix().to_4x4(); lathe([(r, 0), (r * 1.04, .004), (r * .7, .022), (0, .028)] if NEAR else [(r, 0), (0, .02)], m, 12 if NEAR else 6, T(*p) @ q)
def foot(r, w):
    lathe([(w * .95, -.32), (w * .95, .004), (w * .9, .012), (0, .012)] if NEAR else [(w * .95, -.3), (w * .95, .01), (0, .01)], 'concrete', 18 if NEAR else 6, uv=stone, smooth=30); box(w, w, .02, 'galv', T(0, 0, .024), bevel=0)
    if not NEAR: return
    for x in (1, -1):
        for y in (1, -1): rod((x * w * .38, y * w * .38, .03), (x * w * .38, y * w * .38, .070), .013, 'galv', 6, r2=.010)
    for i in range(4): a = i * PI / 2 + PI / 4; c, s = math.cos(a), math.sin(a); me = bpy.data.meshes.new('g'); me.from_pydata([(c * r, s * r, .034), (c * w * .55, s * w * .55, .034), (c * r, s * r, .16)], [], [(0, 1, 2)]); add(me, 'galv')
def visor(x, y, z, r, L):
    """a hood open below: long above, short at the ends"""
    k = 12 if NEAR else 6; v, f = [], []; layers = ((r + .012, 0), (r + .004, 1)) if NEAR else ((r + .010, 0),)
    for R, inn in layers:
        for i in range(k + 1): t = math.radians(-38 + 256 * i / k); e = L * (.30 + .70 * max(0, math.sin(t)) ** .7) if math.sin(t) > 0 else L * .30; v += [(0, R * math.cos(t), R * math.sin(t)), (e, R * math.cos(t), R * math.sin(t) - e * .06)]
    m = 2 * (k + 1)
    for o in range(len(layers)): f += [(o * m + 2 * i, o * m + 2 * i + 1, o * m + 2 * i + 3, o * m + 2 * i + 2)[::1 if o else -1] for i in range(k)]
    if NEAR: f += [(2 * i + 1, 2 * i + 3, m + 2 * i + 3, m + 2 * i + 1) for i in range(k)]
    me = bpy.data.meshes.new('v'); me.from_pydata(v, [], f); add(me, 'hood', T(x, y, z), uv=worn, smooth=50)
def head(x, y, z, r):
    """three lamps one above the other, z = the middle one. x = the face of the housing"""
    s = r * 2.44; w = r * 2.48; h = 3 * s; dp = r * 1.15; b = .012 if NEAR else 0
    pw, ph = w + .15, h + .15; e = .05; pts = [(sy * (pw / 2 - e) + e * math.cos(a), sz * (ph / 2 - e) + e * math.sin(a)) for sy, sz, a0 in ((1, 1, 0), (-1, 1, PI / 2), (-1, -1, PI), (1, -1, 1.5 * PI)) for a in ((a0, a0 + PI / 4, a0 + PI / 2) if NEAR else (a0 + PI / 4,))]
    for dx, m in ((0, 'plate'), (-.005, 'hood')): me = bpy.data.meshes.new('p'); me.from_pydata([(x - dp * .5 + dx, y + a, z + b) for a, b in pts], [], [tuple(range(len(pts)))[::1 if m == 'plate' else -1]]); add(me, m, uv=rect('plate', y, z, pw, ph) if m == 'plate' else worn)
    for i, m in enumerate(('red', 'amber', 'green')):
        c = z + (1 - i) * s; box(dp, w, s - (.005 if NEAR else 0), 'body', T(x - dp / 2, y, c), bevel=b, seg=1, uv=worn)
        if NEAR: lathe([(r + .016, 0), (r + .016, .010), (r + .002, .012), (r, .002)], 'hood', 14, T(x, y, c, ry=PI / 2)); box(.03, .012, .05, 'hood', T(x - dp * .4, y - w / 2 - .006, c), bevel=0)
        q = [(r, .003), (r * .86, .010), (r * .5, .019), (0, .023)] if NEAR else [(r, .004), (0, .012)]; a0, b0, a1, b1 = C.AT['lens']
        lathe(q, m, 14 if NEAR else 8, T(x, y, c, ry=PI / 2), uv=lambda v, p, c=c: ((a0 + (.5 + (y - v.y) / r * .485) * (a1 - a0)) / N, 1 - (b0 + (.5 + (c - v.z) / r * .485) * (b1 - b0)) / N)); visor(x, y, c, r, r * 1.75)
    if NEAR:
        for e in (1, -1): box(.05, .06, .035, 'galv', T(x - dp - .02, y, z + e * h * .36), bevel=.004)
    AT.setdefault('heads', []).append([x + .030, z, -y, r, s])
def clamp(x0, x1, y, z, r):                                                               # a bracket from the post to the housing
    box(x1 - x0, .045, .035, 'galv', T((x0 + x1) / 2, y, z), bevel=0)
    if NEAR: lathe([(r + .001, -.024), (r + .010, -.022), (r + .010, .022), (r + .001, .024)], 'galv', 14, T(0, y, z))
def counter(x, y, z, w, h):
    """the box for the seconds"""
    d = .13; box(d, w, h, 'body', T(x - d / 2, y, z), bevel=.012 if NEAR else 0, seg=1, uv=worn); box(.004, w - .05, h - .05, 'pane', T(x + .002, y, z), bevel=0, uv=rect('mesh', y, z, w - .05, h - .05))
    if NEAR:                                                                              # a hood over the top and the sides
        L = .15; w += .004; h += .004; v = [(-.02, -w / 2, -h * .30), (-.02, -w / 2, h / 2), (-.02, w / 2, h / 2), (-.02, w / 2, -h * .30), (.05, -w / 2, -h * .30), (L, -w / 2, h / 2), (L, w / 2, h / 2), (.05, w / 2, -h * .30)]; f = [(0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6)]; me = bpy.data.meshes.new('h'); me.from_pydata(v, [], f); add(me, 'hood', T(x, y, z), uv=worn)
    AT.setdefault('boxes', []).append([x + .020, z, -y, w / 2 - .032, h / 2 - .032])
def wire(pts, r=.009):
    if NEAR: C.bend(pts, r, 'hood', 5, 4)

def post():
    r = .057; foot(r, .34); tube([(0, 0, .02), (0, 0, 1.2), (0, 0, 3.36)], [r, r, r]); cap((0, 0, 3.36), r); x = .235; head(x, 0, 3.02, .125); counter(x, 0, 2.27, .50, .46)
    [clamp(0, .10, 0, z, r) for z in (3.30, 2.74)]; clamp(0, .11, 0, 2.27, r); wire([(r + .004, .03, 2.0), (.10, .03, 2.0), (.14, .03, 2.06)])
    if NEAR: box(.012, .075, .20, 'galv', T(-r - .002, 0, .62), bevel=0); rod((-r - .006, 0, .67), (-r - .014, 0, .67), .008, 'galv', 6)
def arm():
    r = .098; foot(r, .50); H = 6.35; q = .75; k = 7 if NEAR else 3; pts = [(0, 0, .02), (0, 0, 1.2), (0, 0, 3.4), (0, 0, H - q)]; rad = [r, r * .97, r * .88, r * .80]
    for i in range(1, k + 1): a = i / k * PI / 2; pts.append((0, -q * (1 - math.cos(a)), H - q + q * math.sin(a))); rad.append(r * (.80 - .10 * i / k))
    pts += [(0, -2.6, H + .05), (0, -4.62, H + .10)]; rad += [r * .60, r * .46]; tube(pts, rad, top=10.5); cap(pts[-1], rad[-1], (0, -1, .03))
    y = -4.22; x = .27; head(x, y, 5.92, .150); counter(x, y + .60, 5.99, .56, .52)
    [box(.13, .045, .05, 'galv', T(.055, e, H + .08), bevel=0) for e in (y + .06, y + .60)]; box(.03, .06, .62, 'galv', T(.105, y, H - .20), bevel=0); box(.03, .06, .40, 'galv', T(.115, y + .60, H - .14), bevel=0); box(.02, .62, .035, 'galv', T(.10, y + .30, 5.90), bevel=0)
    if NEAR:
        for e in (y + .06, y + .60): lathe([(.060, -.028), (.060, .028)], 'galv', 10, T(0, e, H + .09, rx=PI / 2))
        box(.10, .14, .10, 'cab', T(-.02, -.9, H - .11), bevel=.006); wire([(.0, y + .3, H + .03), (.06, y + .34, H - .16), (.13, y + .5, 6.10)]); lathe([(r * .97 + .006, 1.18), (r * .97 + .006, 1.24)], 'galv', 10)
    x = .295; head(x, 0, 3.02, .125); counter(x, 0, 2.27, .50, .46); [clamp(0, .16, 0, z, r * .9) for z in (3.30, 2.74, 2.27)]        # who waits at the line sees neither lamps nor seconds of the high head
    box(.17, .30, .46, 'cab', T(-.185, 0, 1.15), bevel=.008 if NEAR else 0, uv=lambda v, p: rect('door', 0, 1.15, .30, .46)(v, p) if abs(p.normal.x) > .8 else ((C.AT['door'][0] + 6) / N, 1 - (C.AT['door'][1] + 50) / N)); wire([(-.16, .04, .93), (-.15, .04, .6), (-.115, .03, .3), (-.105, .02, .06)], .014)
def ped():
    r = .045; foot(r, .28); tube([(0, 0, .02), (0, 0, 1.2), (0, 0, 2.86)], [r, r, r]); cap((0, 0, 2.86), r); x = .20; s = .27; z = 2.72; AT['ped'] = []
    for i in range(3):
        c = z - i * s; hs = s - (.005 if NEAR else 0); box(.13, .29, hs, 'body', T(x - .065, 0, c), bevel=.010 if NEAR else 0, seg=1, uv=worn); box(.004, .235, .215, 'pane', T(x + .002, 0, c), bevel=0, uv=rect('mesh', 0, c, .235, .215))
        L = .13; v = [(0, -.128, -.06), (0, -.128, .118), (0, .128, .118), (0, .128, -.06), (.03, -.128, -.06), (L, -.128, .112), (L, .128, .112), (.03, .128, -.06)]; me = bpy.data.meshes.new('h'); me.from_pydata(v, [], [(0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6)]); add(me, 'hood', T(x, 0, c), uv=worn)
        if i < 2: AT['ped'].append([x + .014, c, 0, .100])
        else: AT['boxes'] = [[x + .014, c, 0, .108, .098]]
    [clamp(0, .08, 0, e, r) for e in (2.80, 2.10)]; wire([(r, .02, 1.95), (.09, .02, 1.94), (.12, .02, 2.05)])

def export():
    """the writer of world_cameras.py into a scratch folder, then the names of this sheet and the places of the lamps"""
    keep = C.OUT; C.OUT = tempfile.mkdtemp(); C.export(); b = open(C.OUT + '/cameras.glb', 'rb').read(); C.OUT = keep; n = struct.unpack('<I', b[12:16])[0]; J = json.loads(b[20:20 + n].decode().replace('cameras.webp', 'signals.webp').replace('world_cameras.py', 'signals.py')); rest = b[20 + n:]
    for k in J['nodes']:
        if k['name'] in ATS: k['extras']['at'] = {a: [[round(e, 4) for e in q] for q in v] if isinstance(v[0], list) else [round(e, 4) for e in v] for a, v in ATS[k['name']].items()}
    j = json.dumps(J, separators=(',', ':')).encode(); j += b' ' * (-len(j) % 4); f = OUT + '/signals.glb'; open(f, 'wb').write(struct.pack('<III', 0x46546C67, 2, 20 + len(j) + len(rest)) + struct.pack('<II', len(j), 0x4E4F534A) + j + rest); print('signals.glb', os.path.getsize(f) // 1024, 'KB')
def look():
    C.sc.render.engine = 'CYCLES'; s = C.sc; s.cycles.samples = 24; s.cycles.use_denoising = True; s.render.threads_mode = 'FIXED'; s.render.threads = 2; w = bpy.data.worlds.new('w'); s.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.55, .65, .8, 1)
    L = bpy.data.lights.new('s', 'SUN'); L.energy = 3; o = bpy.data.objects.new('s', L); o.rotation_mode = 'QUATERNION'; o.rotation_quaternion = Vector((.6, .5, .8)).to_track_quat('Z', 'Y'); s.collection.objects.link(o); c = bpy.data.cameras.new('c'); co = bpy.data.objects.new('c', c); s.collection.objects.link(co); s.camera = co
    for p, dy in (('sig_post_near', 2.2), ('sig_arm_near', 0), ('sig_ped_near', 3.8)): [setattr(q.location, 'y', dy) for q in C.OBJ[p]]
    for p, l in C.OBJ.items(): [setattr(q, 'hide_render', p.endswith('far')) for q in l]
    for n, e, t, ln in (('all', (9.5, 1.5, 2.6), (0, -.2, 3.1), 30), ('near', (2.3, 2.9, 2.9), (.1, 2.5, 2.75), 40), ('hang', (2.6, -2.6, 5.2), (.1, -3.95, 5.95), 40), ('foot', (1.3, 1.0, .9), (0, .1, .35), 30)):
        e, t = Vector(e), Vector(t); co.location = e; co.rotation_euler = (t - e).to_track_quat('-Z', 'Y').to_euler(); c.lens = ln; s.render.resolution_x, s.render.resolution_y = 720, 560; s.render.filepath = f'{TMP}/sig-{n}.png'; bpy.ops.render.render(write_still=True)

if __name__ == '__main__':
    sheet(); C.IMG = bpy.data.images.load(TMP + '/signals.png'); ATS = {}
    for f in (post, arm, ped):
        for NEAR in (True, False):
            AT = {}; C.part('sig_' + f.__name__ + ('_near' if NEAR else '_far')); f()
            if NEAR: ATS['sig_' + f.__name__ + '_near'] = AT
    export()
    if 'look' in sys.argv: look()
