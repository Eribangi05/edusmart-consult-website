"""Speed cameras of the Kigali drive, own models after photographs (looked at, never copied): the fixed round column with its concrete base, four posts
and crossed tubes; the camera on a tripod with case, aerial and cable; the radar that an officer holds; the board that announces a camera, under a round
speed limit sign. No maker's name, no police crest.
    python world_cameras.py            writes amategeko/assets/world/cameras.glb and cameras.webp (the picture sheet)
    python world_cameras.py cards      also renders the still pictures cam-*.webp of the page (Cycles)
Needs a Python with bpy 4.5, numpy, Pillow. The .blend goes to the scratch folder WORLD_TMP. All measures in metres are estimates from the photographs.
Blender: x to the traffic that comes, y left, z up. File and game: x, z, -y. Parts: <name>_near and <name>_far; each is one draw call."""
import json, math, os, struct, sys, numpy as np
import bpy, bmesh
from mathutils import Vector, Matrix
from mathutils.bvhtree import BVHTree
from PIL import Image, ImageDraw, ImageFont, ImageFilter
from world_common import OUT, TMP, fbm
PI = math.pi; FONT = '/usr/share/fonts/opentype/inter/'; N = 1024
bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene

# ---------- the picture sheet, 1024 x 1024: board, limits, skin of the column, concrete, screen
AT = {'board': (0, 0, 640, 432), 'white': (650, 10, 700, 60), 'concrete': (720, 0, 1024, 304), 'screen': (644, 320, 844, 432), 'dark': (860, 320, 1010, 420), 'lens': (644, 160, 708, 224), 'skin': (0, 700, 1024, 1024)}
LIMS = (40, 60); [AT.update({'lim%d' % k: (i * 256, 438, i * 256 + 256, 694)}) for i, k in enumerate(LIMS)]
H0, H1 = .20, 3.02                                                                  # column: from the block to the top of the head
def sheet():
    S = 4; im = Image.new('RGB', (N, N), (255, 255, 255)); rg = np.random.default_rng(3)
    def big(k, f):                                                                 # draw four times larger, then shrink
        x0, y0, x1, y1 = AT[k]; w, h = x1 - x0, y1 - y0; b = Image.new('RGB', (w * S, h * S), (255, 255, 255)); f(ImageDraw.Draw(b), w * S, h * S, b); im.paste(b.resize((w, h), Image.LANCZOS), (x0, y0))
    INK, WH, RED = (24, 25, 28), (240, 241, 238), (188, 24, 32)
    def board(d, w, h, b):
        d.rectangle((0, 0, w, h), fill=(206, 208, 208)); d.rounded_rectangle((6, 6, w - 6, h - 6), 90, fill=INK); d.rounded_rectangle((34, 34, w - 34, h - 34), 66, fill=WH); k = w / 2560
        X = lambda *p: [v * k for v in p]
        d.rounded_rectangle(X(830, 110, 1440, 930), 70 * k, fill=INK)                  # body of the camera with two rings, bars and the lens to the right: a plain pictogram
        for cx, cy, r, t in ((1290, 285, 108, 44), (1085, 680, 178, 72)): d.ellipse(X(cx - r, cy - r, cx + r, cy + r), fill=WH); d.ellipse(X(cx - r + t, cy - r + t, cx + r - t, cy + r - t), fill=INK)
        for x, a in ((1490, 0), (1565, 40), (1640, 80)): d.rectangle(X(x, 270 + a, x + 38, 830 - a), fill=INK)
        d.polygon([v * k for v in (1712, 380, 1800, 380, 1800, 450, 1860, 450, 1860, 650, 1800, 650, 1800, 720, 1712, 720)], fill=INK)
        f = ImageFont.truetype(FONT + 'Inter-ExtraBold.otf', int(300 * k))
        for t, y, wd in (('SPEED CAMERA', 1160, 2230), ('AHEAD', 1480, 960)):
            q = Image.new('L', (int(3200 * k), int(420 * k)), 0); e = ImageDraw.Draw(q); e.text((40 * k, 20 * k), t, font=f, fill=255, stroke_width=0); q = q.crop(q.getbbox()).resize((int(wd * k), int(225 * k)), Image.LANCZOS); b.paste(INK, (int((w - q.width) / 2), int(y * k - q.height / 2)), q)
    big('board', board)
    for n in LIMS:
        def disc(d, w, h, b, n=n):
            d.rectangle((0, 0, w, h), fill=(200, 200, 200)); d.ellipse((2, 2, w - 2, h - 2), fill=(214, 214, 212)); d.ellipse((12, 12, w - 12, h - 12), fill=RED); r = int(w * .125); d.ellipse((r, r, w - r, h - r), fill=WH)
            f = ImageFont.truetype(FONT + 'Inter-Bold.otf', int(w * .52)); q = Image.new('L', (w * 2, w), 0); e = ImageDraw.Draw(q); e.text((60, 40), str(n), font=f, fill=255); q = q.crop(q.getbbox()).resize((int(w * .54), int(w * .37)), Image.LANCZOS); b.paste(INK, ((w - q.width) // 2, (h - q.height) // 2), q)
        big('lim%d' % n, disc)
    a = np.asarray(im).astype('f8') / 255
    def put(k, v): x0, y0, x1, y1 = AT[k]; a[y0:y1, x0:x1] = np.clip(v, 0, 1)
    for k in ('board',) + tuple('lim%d' % n for n in LIMS):                             # a little weather
        x0, y0, x1, y1 = AT[k]; h, w = y1 - y0, x1 - x0; a[y0:y1, x0:x1] *= (.955 + .06 * fbm(h, w, 2, 5 + x0 % 7))[..., None]; a[y0:y1, x0:x1] *= (1 - .10 * np.clip(fbm(h, w, 1.6, 9 + x0 % 5, ax=.12) - .62, 0, 1) * 3 * np.linspace(.2, 1, h)[:, None])[..., None]
    x0, y0, x1, y1 = AT['concrete']; h = y1 - y0; w = x1 - x0; c = .74 + .16 * (fbm(h, w, 2.2, 1) - .5) * 2 + .10 * (fbm(h, w, .6, 2) - .5) * 2; c -= .16 * np.clip(fbm(h, w, 2.4, 4) - .60, 0, 1) * 4; put('concrete', np.dstack([c, c * .985, c * .95])); a[y0:y1, x0:x1][rg.random((h, w)) < .006] *= .62
    x0, y0, x1, y1 = AT['skin']; h, w = y1 - y0, x1 - x0; c = np.ones((h, w)) * .95; c *= .97 + .05 * fbm(h, w, 2.2, 6); u = lambda z: int((z - H0) / (H1 - H0) * w)     # along: height, across: round the column, the front in the middle
    streak = fbm(h, w, 1.4, 7, ax=14); c *= 1 - .10 * np.clip(streak - .55, 0, 1) * 2; c[:, :26] *= np.linspace(.72, 1, 26)          # rain marks and dirt at the foot
    im2 = Image.fromarray((np.clip(c, 0, 1) * 255).astype('u1')).convert('RGB'); d = ImageDraw.Draw(im2); L = (118, 119, 121)
    seams = [.86 + .02, 1.36, 1.84, 2.32]                                                                # doors: a fine line and a lock on every steel piece
    for i, (z1, z2) in enumerate(((.24, .74), (.89, 1.19), (1.38, 1.68), (1.86, 2.16))): y1_, y2_ = int(h * .30), int(h * .70); d.rounded_rectangle((u(z1), y1_, u(z2), y2_), 5, outline=L, width=2); [d.ellipse((u(z2) - 22 + e, y2_ - 26 + e, u(z2) - 8 - e, y2_ - 12 - e), fill=f) for e, f in ((0, (96, 97, 99)), (2, (206, 207, 208)), (5, (60, 60, 62)))]
    for z in (.225, .765): d.line((u(z), 0, u(z), h), fill=(150, 151, 153), width=2)
    d.line((0, h - 3, w, h - 3), fill=(140, 141, 143), width=2)
    put('skin', np.asarray(im2) / 255.)
    def scr(d, w, h, b):                                                              # what a display may look like: no figures that mean anything
        d.rectangle((0, 0, w, h), fill=(20, 24, 26)); d.rectangle((26, 26, w - 26, h - 120), fill=(58, 78, 76)); d.polygon((40, h - 126, w * .46, 150, w * .54, 150, w - 40, h - 126), fill=(92, 104, 102)); d.line((w / 2, 60, w / 2, h - 150), fill=(190, 214, 120), width=6); d.line((w * .3, h * .42, w * .7, h * .42), fill=(190, 214, 120), width=6)
        for i, c in enumerate(((190, 120, 40), (70, 150, 80), (60, 110, 190), (180, 178, 60), (170, 50, 44))): x = 60 + i * (w - 120) / 5; d.rounded_rectangle((x, h - 92, x + 92, h - 36), 14, fill=c)
    im = Image.fromarray((a * 255 + .5).astype('u1')); big('screen', scr)
    def lens(d, w, h, b): d.rectangle((0, 0, w, h), fill=(14, 17, 30)); [d.ellipse((w / 2 - r, h / 2 - r, w / 2 + r, h / 2 + r), fill=c) for r, c in ((128, (90, 94, 98)), (118, (28, 30, 34)), (86, (60, 74, 104)), (60, (30, 34, 52)), (26, (92, 78, 126)))]
    big('lens', lens)
    d = ImageDraw.Draw(im); x0, y0, x1, y1 = AT['dark']; d.rectangle((x0, y0, x1, y1), fill=(60, 64, 68)); [d.line((x0, y, x1, y), fill=(34, 36, 38), width=3) for y in range(y0 + 6, y1, 10)]
    p = os.path.join(OUT, 'cameras.webp'); im.save(p, quality=72, method=6); im.save(TMP + '/cameras.png'); print('sheet', os.path.getsize(p) // 1024, 'KB'); return im

# ---------- materials of the game: colour, rough, metal (light worked out by the game; the shade in the corners is baked below)
MAT = {'steel': ((.40, .392, .375), .46, .08), 'galv': ((.52, .53, .54), .40, .55), 'band': ((.010, .016, .050), .07, 0), 'pane': ((.012, .014, .018), .06, 0), 'concrete': ((.42, .40, .37), .92, 0), 'brick': ((.36, .20, .10), .95, 0), 'black': ((.022, .024, .026), .5, 0), 'rubber': ((.012, .012, .013), .75, 0),
    'case': ((.085, .105, .10), .55, 0), 'box': ((.170, .205, .215), .5, 0), 'shell': ((.030, .040, .046), .5, 0), 'whip': ((.62, .60, .55), .5, 0), 'tip': ((.70, .23, .08), .5, 0), 'blue': ((.020, .060, .135), .38, .1), 'board': ((.86, .86, .86), .38, 0), 'back': ((.42, .43, .44), .5, .3), 'lens': ((.9, .9, .9), .05, 0), 'screen': ((.8, .8, .8), .12, 0), 'grille': ((1, 1, 1), .6, 0)}
MB = {}
def mat(k):
    if k in MB: return MB[k]
    m = bpy.data.materials.new(k); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']; c, r, mt = MAT[k]; b.inputs['Roughness'].default_value = r; b.inputs['Metallic'].default_value = mt; t = m.node_tree.nodes.new('ShaderNodeTexImage'); t.image = IMG; q = m.node_tree.nodes.new('ShaderNodeMix'); q.data_type = 'RGBA'; q.blend_type = 'MULTIPLY'; q.inputs[0].default_value = 1; q.inputs[7].default_value = (*c, 1); m.node_tree.links.new(t.outputs[0], q.inputs[6]); m.node_tree.links.new(q.outputs[2], b.inputs['Base Color']); MB[k] = m; return m
OBJ = {}; cur = None
def part(n):
    global cur; cur = n; OBJ[n] = []
def add(me, m, M=None, uv='white', smooth=40, bevel=0, seg=2):
    """one piece: mesh -> object with a material, corners rounded, picture square"""
    o = bpy.data.objects.new(cur, me); sc.collection.objects.link(o)
    if bevel: q = o.modifiers.new('b', 'BEVEL'); q.width = bevel; q.segments = seg; q.limit_method = 'ANGLE'; q.angle_limit = math.radians(35); q.harden_normals = False; dg = bpy.context.evaluated_depsgraph_get(); n = bpy.data.meshes.new_from_object(o.evaluated_get(dg)); o.modifiers.clear(); o.data = n; me = n
    if M is not None: me.transform(M)
    if not me.uv_layers: me.uv_layers.new()
    if isinstance(uv, str): x0, y0, x1, y1 = AT[uv]; [setattr(l, 'uv', ((x0 + x1) / 2 / N, 1 - (y0 + y1) / 2 / N)) for l in me.uv_layers[0].data]
    elif uv: [setattr(me.uv_layers[0].data[l], 'uv', uv(me.vertices[me.loops[l].vertex_index].co, p)) for p in me.polygons for l in p.loop_indices]
    me.materials.clear(); me.materials.append(mat(m)); me.polygons.foreach_set('use_smooth', [True] * len(me.polygons)); me.set_sharp_from_angle(angle=math.radians(smooth)); OBJ[cur].append(o); return o
def T(x=0, y=0, z=0, rx=0, ry=0, rz=0): return Matrix.Translation((x, y, z)) @ Matrix.Rotation(rz, 4, 'Z') @ Matrix.Rotation(ry, 4, 'Y') @ Matrix.Rotation(rx, 4, 'X')
def box(x, y, z, m, M=None, bevel=.004, seg=1, **k):
    if min(x, y, z) < .03 and bevel < .008: bevel = 0                                # small flat pieces: no rounding, it would not be seen
    b = bmesh.new(); bmesh.ops.create_cube(b, size=1, matrix=Matrix.Diagonal((x, y, z, 1))); me = bpy.data.meshes.new(cur); b.to_mesh(me); return add(me, m, M, bevel=bevel, seg=seg, **k)
def lathe(prof, m, n=32, M=None, uv='white', smooth=40):
    """turn a line of (radius, height) round z; the seam lies behind (x < 0)"""
    v, f = [], []; k = len(prof)
    for i in range(n):
        a = PI + 2 * PI * i / n; v += [(r * math.cos(a), r * math.sin(a), z) for r, z in prof]
    for i in range(n):
        for j in range(k - 1):
            a, b, c, d = i * k + j, (i + 1) % n * k + j, (i + 1) % n * k + j + 1, i * k + j + 1; q = [a, b, c, d]
            if prof[j][0] < 1e-6: q = [a, c, d]
            if prof[j + 1][0] < 1e-6: q = [a, b, c]
            f.append(q)
    me = bpy.data.meshes.new(cur); me.from_pydata(v, [], f); me.validate(); b = bmesh.new(); b.from_mesh(me); bmesh.ops.remove_doubles(b, verts=b.verts, dist=1e-6); b.to_mesh(me); return add(me, m, M, uv=uv, smooth=smooth)
def rod(a, b, r, m, n=12, r2=None, caps=True, **k):
    a, b = Vector(a), Vector(b); L = (b - a).length; r2 = r if r2 is None else r2; p = ([(0, 0)] if caps else []) + [(r, 0), (r2, L)] + ([(0, L)] if caps else []); return lathe(p, m, n, Matrix.Translation(a) @ (b - a).to_track_quat('Z', 'Y').to_matrix().to_4x4(), **k)
def bend(pts, r, m, n=8, sub=6):
    """cable: a soft curve through points"""
    P = [Vector(p) for p in pts]; o = []
    for i in range(len(P) - 1):
        a, b = P[i], P[i + 1]; z = P[i - 1] if i else a * 2 - b; c = P[i + 2] if i + 2 < len(P) else b * 2 - a
        for t in range(sub): t /= sub; o.append(.5 * (2 * a + (b - z) * t + (2 * z - 5 * a + 4 * b - c) * t * t + (3 * a - z - 3 * b + c) * t ** 3))
    o.append(P[-1]); v, f = [], []; up = Vector((0, 0, 1))
    for i, p in enumerate(o):
        d = (o[min(i + 1, len(o) - 1)] - o[max(i - 1, 0)]).normalized(); u = d.cross(up if abs(d.z) < .95 else Vector((1, 0, 0))).normalized(); w = u.cross(d); v += [p + (u * math.cos(2 * PI * j / n) + w * math.sin(2 * PI * j / n)) * r for j in range(n)]
    for i in range(len(o) - 1): f += [(i * n + j, i * n + (j + 1) % n, (i + 1) * n + (j + 1) % n, (i + 1) * n + j) for j in range(n)]
    me = bpy.data.meshes.new(cur); me.from_pydata([tuple(q) for q in v], [], f); return add(me, m)
def flat(k, w, h): x0, y0, x1, y1 = AT[k]; return lambda c, p: ((x0 + 1 + (.5 + min(.5, max(-.5, c.y / w))) * (x1 - x0 - 2)) / N, 1 - (y0 + 1 + (.5 - min(.5, max(-.5, c.z / h))) * (y1 - y0 - 2)) / N)   # looked at from +x: left of the reader is -y
def con(c, p): n = p.normal; a, b = (c.x, c.y) if abs(n.z) > .6 else (c.y, c.z) if abs(n.x) > .6 else (c.x, c.z); x0, y0, x1, y1 = AT['concrete']; return ((x0 + 4 + ((a + .7) / 1.4 % 1.0) * (x1 - x0 - 8)) / N, 1 - (y0 + 4 + ((b + .7) / 1.4 % 1.0) * (y1 - y0 - 8)) / N)

# ---------- the fixed column
R = .207; BANDS = ((.74, .905), (1.22, 1.385), (1.70, 1.865), (2.18, 2.345)); S_ = .47
def skin(c, p):
    a = math.atan2(c.y, c.x); m = math.atan2(p.center.y, p.center.x); a = m + (a - m + PI) % (2 * PI) - PI; x0, y0, x1, y1 = AT['skin']
    return ((x0 + 2 + (c.z - H0) / (H1 - H0) * (x1 - x0 - 4)) / N, 1 - (y0 + 2 + (.5 + a / (2 * PI)) * (y1 - y0 - 4)) / N)
def sophia(far=False):
    part('sophia_' + ('far' if far else 'near')); n = 12 if far else 24; z = .24
    box(1.24, 1.24, .60, 'concrete', T(0, 0, -.26), bevel=0 if far else .018, uv=con); box(.52, .52, .20, 'brick', T(0, 0, .14), bevel=0 if far else .012, uv=con)
    lathe([(R + .015, .20), (R + .015, .245), (R, .25)] if not far else [(R, .2), (R, .25)], 'steel', n, uv=skin)
    for a, b in BANDS:
        lathe([(R, z), (R, a)], 'steel', n, uv=skin); e = R + .003
        if far: lathe([(R, a), (R, b)], 'band', n)
        else: lathe([(R, a), (e, a + .002), (e, b - .002), (R, b)], 'band', n)
        z = b
    r = .236; lathe([(R, z), (R, 2.55)], 'steel', n, uv=skin)
    if far: lathe([(R, 2.55), (r, 2.55), (r, 3.0), (0, 3.02)], 'steel', n, uv=skin)
    else:
        lathe([(R, 2.555), (r - .012, 2.555)], 'black', n); lathe([(r - .012, 2.545), (r, 2.55), (r, 2.572)], 'black', n); q = 2.572        # the wider head: three rings with dark joints
        for t in (2.722, 2.858, 2.985):
            lathe([(r, q), (r, t)], 'steel', n, uv=skin)
            if t < 2.98: lathe([(r, t), (r - .012, t + .003), (r - .012, t + .013), (r, t + .016)], 'band', n)
            q = t + .016
        lathe([(r, 2.985), (r + .013, 2.988), (r + .013, 3.004), (r - .01, 3.014), (0, 3.026)], 'steel', n, uv=skin); rod((.02, .03, 3.02), (.02, .03, 3.085), .013, 'whip', 8)
        for (a, b), z_, w, h in (((BANDS[3]), 2.27, .070, .076), (BANDS[2], 1.79, .050, .05)):                        # behind the glass: a lamp above, a lens below, both turned to the traffic
            k = 5; v = []; f = []; e = R + .0045
            for i in range(k + 1): t = (i / k - .5) * w / R + (.25 if z_ > 2 else -.1); v += [(e * math.cos(t), e * math.sin(t), z_ - h / 2), (e * math.cos(t), e * math.sin(t), z_ + h / 2)]
            f = [(i * 2, i * 2 + 2, i * 2 + 3, i * 2 + 1) for i in range(k)]; me = bpy.data.meshes.new('x'); me.from_pydata(v, [], f); x0, y0, x1, y1 = AT['lens']; c0 = (.25 if z_ > 2 else -.1) * R
            add(me, 'lens', uv=lambda c, p, x0=x0, y0=y0, x1=x1, y1=y1: ((x0 + 2 + min(1, max(0, .5 + (math.atan2(c.y, c.x) * R - c0) / w)) * (x1 - x0 - 4)) / N, 1 - (y0 + 2 + (.5 - (c.z - z_) / h) * (y1 - y0 - 4)) / N))
    m = (-.05, -.292)                                                              # the thin mast beside it, with its clamp and whip
    rod((*m, .0), (*m, 2.97), .017 if not far else .022, 'galv', 5 if far else 10, caps=False); rod((*m, 2.97), (*m, 3.42), .009 if not far else .014, 'tip', 4 if far else 8, r2=.006)
    if not far: box(.03, .09, .03, 'black', T(m[0], -.25, 2.965), bevel=.004); box(.05, .05, .045, 'galv', T(m[0], m[1], 2.955), bevel=.005); rod((m[0], m[1], .10), (m[0], -.2, .10), .012, 'rubber', 8)
    for i, (x, y) in enumerate(((1, 1), (1, -1), (-1, -1), (-1, 1))):                # four round posts and the crossed tubes between them
        r = .088; q = [(r, 0), (r, .955)] + ([(r * .92, .985), (r * .7, 1.004), (r * .35, 1.014)] if not far else []) + [(0, 1.018)]; lathe(q, 'galv', 6 if far else 14, T(x * S_, y * S_, 0))
        if not far: lathe([(r + .022, .035), (r + .022, .052), (r, .054)], 'concrete', 14, T(x * S_, y * S_, 0))
        x2, y2 = ((1, -1), (-1, -1), (-1, 1), (1, 1))[i]; e = .012 * (1 if i % 2 else -1)
        for a, b in ((.86, .34), (.34, .86)): rod((x * S_ + (0 if x == x2 else 0), y * S_, a), (x2 * S_, y2 * S_, b), .028, 'galv', 4 if far else 8, caps=False)

# ---------- the camera on a tripod, with its case, aerial and cable
def tripod(far=False):
    part('tripod_' + ('far' if far else 'near')); b = 0 if far else .010; n = 8 if far else 14; z = 1.20
    box(.30, .335, .345, 'box', T(0, 0, z), bevel=b, seg=2)
    if far: box(.36, .375, .03, 'shell', T(.02, 0, z + .185), bevel=0); [box(.36, .02, .36, 'shell', T(.02, s * .178, z), bevel=0) for s in (1, -1)]
    else:
        # dark hood: top and two sides that reach over the front, cut back below
        for s in (1, -1):
            pr = [(-.17, -.17), (.185, -.13), (.215, .02), (.225, .19), (-.17, .19)]; v = [(x, s * .170, y) for x, y in pr] + [(x, s * .192, y) for x, y in pr]; f = [(0, 1, 2, 3, 4), (9, 8, 7, 6, 5)] + [(i, (i + 1) % 5, (i + 1) % 5 + 5, i + 5) for i in range(5)]; me = bpy.data.meshes.new('h'); me.from_pydata(v, [], f); bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(me); add(me, 'shell', T(0, 0, z), bevel=.006)
        box(.40, .384, .022, 'shell', T(.027, 0, z + .189), bevel=.008); box(.32, .345, .02, 'shell', T(0, 0, z - .18), bevel=.006)
        x = .152; box(.012, .285, .118, 'box', T(x, 0, z + .092), bevel=.006); box(.010, .285, .012, 'shell', T(x + .008, 0, z + .024), bevel=.003)
        for s in (.056, -.056):                                                          # two lenses in deep rims
            M = T(x + .004, s, z + .098, ry=PI / 2); lathe([(.047, 0), (.047, .022), (.043, .026), (.037, .026), (.034, .008)], 'black', 18, M); lathe([(.034, .008), (0, .012)], 'lens', 18, M, uv=lambda c, p, s=s: ((AT['lens'][0] + 32 + (c.y - s) / .036 * 30) / N, 1 - (AT['lens'][1] + 32 - (c.z - z - .098) / .036 * 30) / N))
        box(.010, .305, .135, 'box', T(x, 0, z - .045), bevel=.005); box(.006, .128, .082, 'pane', T(x + .007, -.052, z - .040), bevel=.002); box(.016, .295, .052, 'box', T(x + .002, 0, z - .135), bevel=.006); box(.006, .20, .022, 'box', T(x + .010, 0, z - .135), bevel=.003)      # window and the plain ledge below it
        [box(.022, .03, .012, 'shell', T(x, s * .10, z - .100), bevel=.003) for s in (1, -1)]; bend([(-.07, .075, z + .20), (-.065, .072, z + .232), (0, .07, z + .240), (.065, .072, z + .232), (.07, .075, z + .20)], .009, 'black', 6, 3); bend([(-.07, -.075, z + .20), (-.065, -.072, z + .232), (0, -.07, z + .240), (.065, -.072, z + .232), (.07, -.075, z + .20)], .009, 'black', 6, 3); box(.16, .14, .012, 'black', T(0, 0, z + .240), bevel=.005)
        box(.01, .16, .12, 'grille', T(-.155, 0, z + .05), bevel=.003, uv='dark')
    lathe([(.082, .865), (.086, .87), (.086, .925), (.078, .935), (.078, 1.0), (.092, 1.006), (.092, 1.03)] if not far else [(.085, .865), (.085, 1.03)], 'black', n)
    if not far: rod((.0, -.085, .90), (0, -.125, .90), .012, 'black', 10); rod((0, -.12, .90), (0, -.15, .90), .024, 'black', 12)
    box(.11, .11, .085, 'black', T(0, 0, .825), bevel=b * .6); foot = []
    for i in range(3):                                                               # three legs in two pieces, a star of struts below
        a = i * 2 * PI / 3; c, s = math.cos(a), math.sin(a); top = Vector((c * .075, s * .075, .835)); e = Vector((c * .47, s * .47, .0)); m = top.lerp(e, .72); d = (e - top).normalized(); side = Vector((-s, c, 0)) * .020; foot.append(e)
        if far: rod(top, e, .021, 'black', 5); rod((0, 0, .30), top.lerp(e, .66), .012, 'black', 4); continue
        box(.075, .075, .07, 'black', T(c * .085, s * .085, .825, rz=a), bevel=.008); rod(top, m, .0215, 'black', 10); rod(m - d * .02, e, .0145, 'galv', 8); rod(m - d * .045, m + d * .035, .029, 'black', 10); rod(e, e + d * .03, .018, 'rubber', 7, r2=.008); rod(e - d * .03, e + d * .004, .021, 'rubber', 8)
        rod((0, 0, .30), top.lerp(e, .69), .010, 'black', 6)
    if not far: lathe([(.0, .27), (.026, .272), (.026, .322), (0, .325)], 'black', 12); rod((0, 0, .32), (0, 0, .80), .013, 'black', 10)
    q = T(-.42, .33, 0, rz=.35)                                                        # the strong case behind it
    box(.20, .44, .235, 'case', q @ T(0, 0, .1175), bevel=b * 1.6, seg=2); box(.20, .44, .125, 'case', q @ T(0, 0, .305), bevel=b * 1.6, seg=2)
    if not far:
        box(.208, .45, .016, 'black', q @ T(0, 0, .239), bevel=.004)
        for s in (.15, -.15): box(.022, .055, .085, 'black', q @ T(.105, s, .235), bevel=.005)
        for s in (.21, .07, -.07, -.21): box(.212, .014, .30, 'case', q @ T(0, s, .18), bevel=.004)
        bend([q @ Vector((0, y, h)) for y, h in ((-.10, .365), (-.095, .405), (0, .415), (.095, .405), (.10, .365))], .013, 'black', 6, 3)
        rod(q @ Vector((-.02, -.17, .36)), q @ Vector((-.02, -.17, .40)), .013, 'galv', 10); rod(q @ Vector((-.02, -.17, .40)), q @ Vector((-.02, -.17, .72)), .017, 'whip', 14); rod(q @ Vector((-.02, -.17, .69)), q @ Vector((-.02, -.17, .735)), .0195, 'whip', 14)
        bend([q @ Vector((.02, -.23, .12)), (-.30, .02, .14), (-.18, -.10, .06), (.03, -.24, .015), (.20, -.30, .02), (.16, -.18, .10), (.03, -.03, .33), (-.03, -.02, .80), (-.10, -.02, 1.02)], .0075, 'rubber', 5, 5)
        bend([q @ Vector((.02, .23, .10)), q @ Vector((.03, .36, .16)), q @ Vector((.02, .34, .34)), q @ Vector((0, .20, .40)), q @ Vector((0, .05, .37))], .0075, 'rubber', 5, 5)
    else: rod(q @ Vector((-.02, -.17, .36)), q @ Vector((-.02, -.17, .73)), .02, 'whip', 5)

# ---------- the radar in the hand of the officer: zero at the grip, x is where it points
def hand(far=False):
    part('hand_' + ('far' if far else 'near')); b = 0 if far else .006; n = 8 if far else 16; M = lambda x, z: T(x, 0, z, ry=PI / 2)
    box(.085, .135, .150, 'shell', T(-.045, 0, .135), bevel=b * 1.6, seg=2); lathe([(.047, 0), (.047, .13), (.053, .135), (.053, .185), (.046, .19), (.044, .172)] if not far else [(.05, 0), (.05, .185)], 'blue', n, M(-.005, .135)); lathe([(.044, .176), (0, .180)], 'pane', n, M(-.005, .135))
    if far: box(.045, .034, .13, 'blue', T(0, 0, .0), bevel=0); return
    box(.006, .108, .066, 'screen', T(-.089, 0, .158), bevel=0, uv=lambda c, p: ((AT['screen'][0] + 2 + (.5 - c.y / .108) * 196) / N, 1 - (AT['screen'][1] + 2 + (.5 - (c.z - .158) / .066) * 108) / N)); box(.004, .118, .078, 'black', T(-.0885, 0, .158), bevel=.001)
    for i, c in enumerate(('tip', 'case', 'blue', 'whip')): rod((-.086, -.042 + i * .026, .092), (-.092, -.042 + i * .026, .092), .0065, c, 8)
    lathe([(.014, 0), (.018, .004), (.018, .05), (.014, .054), (.013, .16), (.021, .175), (.021, .21), (.016, .211), (0, .209)], 'black', 12, M(-.075, .232)); box(.05, .03, .02, 'black', T(-.03, 0, .215), bevel=.004); box(.03, .028, .022, 'black', T(.05, 0, .205), bevel=.004)       # the small telescope on top
    v = [(-.030, -.075), (.012, -.080), (.030, .02), (.034, .070), (-.034, .070), (-.022, .0)]; k = len(v); P = [(x, .017, z) for x, z in v] + [(x, -.017, z) for x, z in v]; f = [tuple(range(k)), tuple(range(2 * k - 1, k - 1, -1))] + [(i, (i + 1) % k, (i + 1) % k + k, i + k) for i in range(k)]; me = bpy.data.meshes.new('g'); me.from_pydata(P, [], f); bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(me); add(me, 'blue', bevel=.007, seg=2)
    box(.055, .038, .025, 'black', T(-.010, 0, -.083), bevel=.006); bend([(.034, 0, .052), (.056, 0, .035), (.054, 0, .005), (.030, 0, -.005)], .0035, 'black', 6, 4); box(.008, .010, .026, 'black', T(.036, 0, .030, ry=.2), bevel=.002)

# ---------- the board under a round limit sign, one part for every limit
def sign(lim):
    part('sign%d_near' % lim); D = .30; ZD = 2.60; W_, H_ = .92, .62; ZB = 1.98; x = .040
    rod((0, 0, -.3), (0, 0, 2.86), .030, 'galv', 10); lathe([(.14, -.3), (.14, .02), (.11, .045), (.03, .05)], 'concrete', 12)
    lathe([(D, 0), (D, .004)], 'back', 28, T(x, 0, ZD, ry=PI / 2)); lathe([(0, 0), (D, 0)], 'back', 28, T(x, 0, ZD, ry=PI / 2)); lathe([(D, .004), (0, .004)], 'board', 28, T(x, 0, ZD, ry=PI / 2), uv=lambda c, p: flat('lim%d' % lim, D * 2, D * 2)(Vector((0, c.y, c.z - ZD)), p))
    r = .05; pts = [(sy * (W_ / 2 - r) + r * math.cos(a), sz * (H_ / 2 - r) + r * math.sin(a)) for sy, sz, a0 in ((1, 1, 0), (-1, 1, PI / 2), (-1, -1, PI), (1, -1, 1.5 * PI)) for a in (a0, a0 + PI / 4, a0 + PI / 2)]; k = len(pts)
    for dx, m, u in ((.004, 'board', lambda c, p: flat('board', W_, H_)(Vector((0, c.y, c.z - ZB)), p)), (0, 'back', 'white')): me = bpy.data.meshes.new('b'); me.from_pydata([(x + dx, a, ZB + b) for a, b in pts], [], [tuple(range(k)) if dx else tuple(range(k - 1, -1, -1))]); add(me, m, uv=u)
    me = bpy.data.meshes.new('e'); me.from_pydata([(x + d, a, ZB + b) for d in (0, .004) for a, b in pts], [], [(i, (i + 1) % k, (i + 1) % k + k, i + k) for i in range(k)]); add(me, 'back')
    for z in (2.42, 2.76, 2.12, 1.80): box(.05, .11, .028, 'galv', T(.014, 0, z), bevel=0)

# ---------- shade in the corners, then the file
def corners(o):
    me = o.data; me.calc_loop_triangles(); nm = me.corner_normals; uv = me.uv_layers[0].data; m = me.materials[0].name
    return [[(tuple(me.vertices[me.loops[l].vertex_index].co), tuple(nm[l].vector), tuple(uv[l].uv), m) for l in t.loops] for t in me.loop_triangles]
def export():
    K = 48; G = 2.399963; DIR = [(math.sqrt((i + .5) / K) * math.cos(i * G), math.sqrt((i + .5) / K) * math.sin(i * G), math.sqrt(1 - (i + .5) / K)) for i in range(K)]
    bin_ = b''; views, acc, meshes, nodes, mats, mi = [], [], [], [], [], {}
    def view(b, st=None):
        nonlocal bin_; bin_ += b'\0' * (-len(bin_) % 4); views.append(dict(buffer=0, byteOffset=len(bin_), byteLength=len(b), **({'byteStride': st} if st else {}))); bin_ += b; return len(views) - 1
    def put(a, ct, ty, norm=False, st=None, mm=False): acc.append(dict(bufferView=view(a.tobytes(), st), componentType=ct, count=len(a), type=ty, **(dict(normalized=True) if norm else {}), **(dict(min=a[:, :3].min(0).tolist(), max=a[:, :3].max(0).tolist()) if mm else {}))); return len(acc) - 1
    for name, l in OBJ.items():
        tri = [t for o in l for t in corners(o)]; V = [v[0] for t in tri for v in t]; F = [(i * 3, i * 3 + 1, i * 3 + 2) for i in range(len(tri))]; g = len(V); held = name[:4] == 'hand'
        if not held: V += [(-9, -9, .035), (9, -9, .035), (9, 9, .035), (-9, 9, .035)]; F += [(g, g + 1, g + 2), (g, g + 2, g + 3)]
        B = BVHTree.FromPolygons(V, F, all_triangles=True); C = {}; rng = .35 if held else .8
        def ao(p, n):
            k = (tuple(round(x, 3) for x in p), tuple(round(x, 1) for x in n))
            if k in C: return C[k]
            q = Vector(n); t = q.cross(Vector((0, 0, 1)) if abs(q.z) < .9 else Vector((1, 0, 0))).normalized(); u = q.cross(t); o = Vector(p) + q * .006; s = 0
            for a, b, c in DIR:
                h = B.ray_cast(o, t * a + u * b + q * c, rng); s += 1 if h[0] is None else min(1, h[3] / rng) ** .8
            C[k] = max(.30, s / K); return C[k]
        ext = max(abs(x) for v in V[:g] for x in v) * 1.001; s_ = ext / 32000; prim = []
        for m in sorted({t[0][3] for t in tri}):
            vs, ix = {}, []
            for t in tri:
                if t[0][3] != m: continue
                for p, n, u, _ in t:
                    c = round(ao(p, n) * 31) * 8; ix.append(vs.setdefault((*(round(x / s_) for x in (p[0], p[2], -p[1])), *(round(x * 127) for x in (n[0], n[2], -n[1])), round(u[0] * 65535), round((1 - u[1]) * 65535), c), len(vs)))
            k = np.array(list(vs)); P = lambda a, t, n=1: np.pad(a.astype(t), ((0, 0), (0, n))); at = dict(POSITION=put(P(k[:, :3], '<i2'), 5122, 'VEC3', st=8, mm=True), NORMAL=put(P(k[:, 3:6], 'i1'), 5120, 'VEC3', True, 4), TEXCOORD_0=put(k[:, 6:8].astype('<u2'), 5123, 'VEC2', True), COLOR_0=put(P(np.repeat(k[:, 8:9], 3, 1), 'u1'), 5121, 'VEC3', True, 4))
            if m not in mi: mi[m] = len(mats); c, r, me = MAT[m]; mats.append(dict(name=m, doubleSided=True, extras=dict(kind='lit', map='cameras.webp', rough=r, metal=me), pbrMetallicRoughness=dict(baseColorFactor=[*c, 1], roughnessFactor=r, metallicFactor=me)))
            prim.append(dict(attributes=at, indices=put(np.array(ix, '<u2').reshape(-1, 1), 5123, 'SCALAR'), material=mi[m]))
        nodes.append(dict(name=name, mesh=len(meshes), scale=[s_] * 3, extras=dict(axis=[0, 1, 0]))); meshes.append(dict(name=name, primitives=prim)); print(name, len(tri), 'triangles', sum(acc[p['attributes']['POSITION']]['count'] for p in prim), 'corners')
    bin_ += b'\0' * (-len(bin_) % 4); J = dict(asset=dict(version='2.0', generator='world_cameras.py'), extensionsUsed=['KHR_mesh_quantization'], extensionsRequired=['KHR_mesh_quantization'], scene=0, scenes=[dict(nodes=list(range(len(nodes))))], nodes=nodes, meshes=meshes, materials=mats, accessors=acc, bufferViews=views, buffers=[dict(byteLength=len(bin_))])
    j = json.dumps(J, separators=(',', ':')).encode(); j += b' ' * (-len(j) % 4); f = OUT + '/cameras.glb'; open(f, 'wb').write(struct.pack('<III', 0x46546C67, 2, 28 + len(j) + len(bin_)) + struct.pack('<II', len(j), 0x4E4F534A) + j + struct.pack('<II', len(bin_), 0x004E4942) + bin_); print('cameras.glb', os.path.getsize(f) // 1024, 'KB')

# ---------- still pictures for the page
def cards(only=None):
    sc.render.engine = 'CYCLES'; sc.cycles.samples = 40; sc.cycles.use_denoising = True; sc.render.threads_mode = 'FIXED'; sc.render.threads = 1; sc.cycles.max_bounces = 4; sc.view_settings.view_transform = 'AgX'; sc.view_settings.look = 'AgX - Medium High Contrast'
    w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; nt = w.node_tree; sky = nt.nodes.new('ShaderNodeTexSky'); sky.sky_type = 'NISHITA'; sky.sun_elevation = math.radians(48); sky.sun_rotation = math.radians(-60); sky.sun_disc = False; nt.links.new(sky.outputs[0], nt.nodes['Background'].inputs[0]); nt.nodes['Background'].inputs[1].default_value = .22
    L = bpy.data.lights.new('s', 'SUN'); L.energy = 3.2; L.angle = .03; L.color = (1, .95, .88); lo = bpy.data.objects.new('s', L); lo.rotation_mode = 'QUATERNION'; lo.rotation_quaternion = Vector((.62, .45, .80)).to_track_quat('Z', 'Y'); sc.collection.objects.link(lo)
    def plain(n, c, r=.9): m = bpy.data.materials.new(n); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value = (*c, 1); b.inputs['Roughness'].default_value = r; x = m.node_tree.nodes.new('ShaderNodeTexNoise'); x.inputs['Scale'].default_value = 9; x.inputs['Detail'].default_value = 8; v = m.node_tree.nodes.new('ShaderNodeMix'); v.data_type = 'RGBA'; v.inputs[6].default_value = (*[q * .55 for q in c], 1); v.inputs[7].default_value = (*[q * 1.35 for q in c], 1); m.node_tree.links.new(x.outputs[0], v.inputs[0]); m.node_tree.links.new(v.outputs[2], b.inputs['Base Color']); return m
    def slab(x0, x1, y0, y1, z, m): me = bpy.data.meshes.new('g'); me.from_pydata([(x0, y0, z), (x1, y0, z), (x1, y1, z), (x0, y1, z)], [], [(0, 1, 2, 3)]); me.materials.append(m); o = bpy.data.objects.new('g', me); sc.collection.objects.link(o)
    slab(-60, 60, -60, 1.6, -.02, plain('grass', (.10, .17, .04))); slab(-60, 60, 1.6, 40, -.10, plain('road', (.055, .057, .06))); slab(-60, 60, 1.6, 1.78, .02, plain('kerb', (.45, .44, .42)))
    c = bpy.data.cameras.new('c'); co = bpy.data.objects.new('c', c); sc.collection.objects.link(co); sc.camera = co; c.dof.use_dof = True; c.dof.aperture_fstop = 2.0
    for name, p, e, t, lens in (('sophia', 'sophia_near', (4.6, 2.3, 1.55), (0, 0, 1.62), 34), ('tripod', 'tripod_near', (2.15, .85, 1.25), (-.10, .06, .72), 36), ('hand', 'hand_near', (.55, .46, .28), (.02, 0, .085), 50), ('sign', 'sign60_near', (4.4, 1.0, 1.65), (0, 0, 1.75), 48), ('base', 'sophia_near', (2.0, 1.35, 1.25), (0, 0, .42), 34)):
        if only and name not in only: continue
        for k, l in OBJ.items():
            for o in l: o.hide_render = k != p; o.location.z = 1.2 if p == 'hand_near' else 0
        dz = 1.2 if p == 'hand_near' else 0; e, t = Vector(e) + Vector((0, 0, dz)), Vector(t) + Vector((0, 0, dz)); co.location = e; co.rotation_euler = (t - e).to_track_quat('-Z', 'Y').to_euler(); c.lens = lens; c.dof.focus_distance = (t - e).length; sc.render.resolution_x, sc.render.resolution_y = 640, 480; sc.render.filepath = f'{TMP}/cam-{name}.png'; bpy.ops.render.render(write_still=True)
        im = Image.open(sc.render.filepath).convert('RGB').resize((480, 360), Image.LANCZOS); f = f'{OUT}/cam-{name}.webp'; im.save(f, quality=84, method=6); print(f, os.path.getsize(f) // 1024, 'KB')

if __name__ == '__main__':
    im = sheet(); IMG = bpy.data.images.load(TMP + '/cameras.png')
    sophia(); sophia(True); tripod(); tripod(True); hand(); hand(True); [sign(k) for k in LIMS]; export(); bpy.ops.wm.save_as_mainfile(filepath=TMP + '/cameras.blend')
    if 'cards' in sys.argv: cards(sys.argv[2:] if sys.argv[1] == 'cards' else None)
