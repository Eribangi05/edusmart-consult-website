"""Facade kit for the ordinary buildings of the Kigali drive (houses.js): every picture is a piece of wall 3.2 m wide and one storey
(3.1 m) high, modelled here in true size and rendered straight on with Cycles. All invented in the manner of Kigali; no photo, no brand.
    python world_facades.py render [first last]     cells of KIT into $WORLD_TMP/facades (can be split over several runs)
    python world_facades.py sheet                   puts them together: facades.webp (colour) and facades-mask.webp
The colour holds paint x shade, the plain wall is near white and takes the colour of the house. Mask: red = takes that colour, green = glass, blue = doors and shutters, grey here, painted in the simulator.
Order of the cells: KIT below, 8 in a row, 256 px each with 8 px of the neighbouring bay all round, so small copies do not bleed. The last row holds 8 sign boards."""
import bpy, math, os, random, sys, numpy as np
from mathutils import Vector
from world_common import *
W, H, N, PAD = 3.2, 3.1, 256, 8; DIR = os.path.join(TMP, 'facades'); os.makedirs(DIR, exist_ok=True); MATS = {}; SPP = int(os.environ.get('SPP', 20))
def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True); MATS.clear(); sc = bpy.context.scene; w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; bg = next(q for q in w.node_tree.nodes if q.type == 'BACKGROUND'); bg.inputs[0].default_value = (.93, .97, 1, 1); bg.inputs[1].default_value = .62
    L = bpy.data.lights.new('s', 'SUN'); L.energy = 2.6; L.angle = .32; L.color = (1, .97, .92); o = bpy.data.objects.new('s', L); o.rotation_mode = 'QUATERNION'; o.rotation_quaternion = Vector((-.42, -.95, 1.05)).to_track_quat('Z', 'Y'); sc.collection.objects.link(o)
    sc.render.engine = 'CYCLES'; sc.render.threads_mode = 'FIXED'; sc.render.threads = 2; sc.cycles.max_bounces = 4; sc.cycles.transparent_max_bounces = 12; sc.view_settings.view_transform = 'Raw'; sc.render.image_settings.file_format = 'OPEN_EXR'; sc.render.image_settings.color_depth = '16'; return sc
def mat(name, col, kind='plain', cls=0, em=0, k=1.):
    """cls: 0 keeps its colour, 1 wall that takes the colour of the house, 2 glass (seen through), 3 paint of doors and shutters"""
    if name in MATS: return MATS[name][0]
    m = bpy.data.materials.new(name); m.use_nodes = True; t = m.node_tree; t.nodes.clear(); Nd, L = t.nodes.new, t.links.new; o = Nd('ShaderNodeOutputMaterial'); MATS[name] = (m, cls)
    if cls == 2:
        mx = Nd('ShaderNodeMixShader'); mx.inputs[0].default_value = k; a = Nd('ShaderNodeBsdfTransparent'); a.inputs[0].default_value = (*col, 1); d = Nd('ShaderNodeBsdfDiffuse'); d.inputs[0].default_value = (*[c * .16 for c in col], 1); L(d.outputs[0], mx.inputs[1]); L(a.outputs[0], mx.inputs[2]); L(mx.outputs[0], o.inputs[0]); return m
    b = Nd('ShaderNodeBsdfDiffuse'); b.inputs[0].default_value = (*col, 1); L(b.outputs[0], o.inputs[0]); c = Nd('ShaderNodeTexCoord'); g = c.outputs['Object']
    if em: e = Nd('ShaderNodeEmission'); e.inputs[0].default_value = (*col, 1); e.inputs[1].default_value = em; ad = Nd('ShaderNodeAddShader'); L(b.outputs[0], ad.inputs[0]); L(e.outputs[0], ad.inputs[1]); L(ad.outputs[0], o.inputs[0])
    def noise(sc_, det, lo, hi, a, z):
        mp = Nd('ShaderNodeMapping'); mp.inputs['Scale'].default_value = sc_; L(g, mp.inputs[0]); n = Nd('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = 1; n.inputs['Detail'].default_value = det; L(mp.outputs[0], n.inputs['Vector']); r = Nd('ShaderNodeMapRange'); r.inputs[1].default_value = lo; r.inputs[2].default_value = hi; r.inputs[3].default_value = a; r.inputs[4].default_value = z; L(n.outputs[0], r.inputs[0]); return r.outputs[0]
    def times(col_, f): mx = Nd('ShaderNodeMix'); mx.data_type = 'RGBA'; mx.blend_type = 'MULTIPLY'; mx.inputs[0].default_value = 1; (L(col_, mx.inputs[6]) if not isinstance(col_, tuple) else setattr(mx.inputs[6], 'default_value', (*col_, 1))); L(f, mx.inputs[7]); return mx.outputs[2]
    def bump(f, s, dd): bp = Nd('ShaderNodeBump'); bp.inputs['Strength'].default_value = s; bp.inputs['Distance'].default_value = dd; L(f, bp.inputs['Height']); L(bp.outputs[0], b.inputs['Normal'])
    q = None
    if kind == 'wall': q = times(times(times(times(col, noise((1.1, 1.1, 1.4), 6, .33, .68, .84, 1.05)), noise((7, 7, .40), 5, .34, .60, .86, 1.0)), noise((3.1, 3.1, 2.3), 8, .47, .53, .955, 1.0)), noise((55, 55, 55), 3, .3, .7, .92, 1.05)); bump(noise((17, 17, 17), 7, 0, 1, 0, 1), .55, .02)
    if kind == 'dirt': q = times(times(col, noise((1.7, 1.7, 1.7), 7, .3, .7, .60, 1.15)), noise((30, 30, 30), 3, .3, .7, .85, 1.1)); bump(noise((26, 26, 26), 4, 0, 1, 0, 1), .5, .02)
    if kind == 'metal': q = times(times(col, noise((3, 3, .8), 6, .30, .7, .72, 1.12)), noise((40, 40, 40), 2, .3, .7, .94, 1.05))
    if kind in ('brick', 'stone', 'tiles', 'block'):
        mp = Nd('ShaderNodeMapping'); mp.inputs['Rotation'].default_value = (-math.pi / 2, 0, 0); L(g, mp.inputs[0]); x = Nd('ShaderNodeTexBrick'); L(mp.outputs[0], x.inputs[0]); sz = dict(brick=(.2286, .0775, .009), stone=(.4, .31, .02), tiles=(.2, .155, .004), block=(.4, .2067, .012))[kind]; x.inputs['Scale'].default_value = 1; x.inputs['Brick Width'].default_value = sz[0]; x.inputs['Row Height'].default_value = sz[1]; x.inputs['Mortar Size'].default_value = sz[2]; x.inputs['Mortar Smooth'].default_value = .3; x.inputs['Bias'].default_value = 0; x.offset = 0 if kind == 'tiles' else .5
        x.inputs['Color1'].default_value = (*[c * (.74 if kind != 'tiles' else .95) for c in col], 1); x.inputs['Color2'].default_value = (*[min(1, c * 1.22) for c in col], 1); x.inputs['Mortar'].default_value = (*((.42, .38, .33) if kind == 'brick' else (.33, .31, .28)), 1); q = times(times(x.outputs[0], noise((1.3, 1.3, 1.3), 6, .3, .7, .78, 1.12)), noise((24, 24, 24), 4, .3, .7, .86, 1.12)); iv = Nd('ShaderNodeMath'); iv.operation = 'SUBTRACT'; iv.inputs[0].default_value = 1; L(x.outputs[1], iv.inputs[1]); bump(iv.outputs[0], .7, .02)
    if kind == 'net':        # woven green net, light through it
        mx = Nd('ShaderNodeMixShader'); tr = Nd('ShaderNodeBsdfTransparent'); tr.inputs[0].default_value = (.42, .72, .55, 1); f = noise((2.2, 2.2, 5), 5, .3, .72, .10, .52); L(f, mx.inputs[0]); L(tr.outputs[0], mx.inputs[1]); L(b.outputs[0], mx.inputs[2]); L(mx.outputs[0], o.inputs[0]); q = times(times(col, noise((3.2, 3.2, .7), 6, .3, .7, .66, 1.25)), noise((90, 90, 90), 1, .3, .7, .8, 1.15))
    if q is not None: L(q, b.inputs[0])
    return m
M = lambda n: mat(n, *{'wall': ((.80, .80, .79), 'wall', 1), 'trim': ((.84, .84, .82), 'wall', 1), 'white': ((.78, .78, .75), 'wall'), 'conc': ((.40, .385, .355), 'dirt'), 'slab': ((.50, .48, .44), 'dirt'), 'dark': ((.05, .05, .055),), 'room': ((.42, .37, .30), 'plain', 0, .05), 'roomd': ((.16, .16, .16), 'plain', 0, .10), 'floor': ((.30, .27, .24), 'dirt'),
    'steel': ((.36, .37, .38), 'metal'), 'alu': ((.56, .58, .60), 'metal'), 'blackfr': ((.055, .058, .065), 'metal'), 'brownfr': ((.13, .065, .035), 'metal'), 'bar': ((.10, .10, .11), 'metal'), 'barw': ((.62, .62, .60), 'metal'), 'wood': ((.20, .095, .042), 'metal'), 'doorw': ((.46, .46, .45), 'metal', 3), 'doorg': ((.46, .46, .45), 'metal', 3), 'doorb': ((.46, .46, .45), 'metal', 3), 'doorr': ((.46, .46, .45), 'metal', 3), 'doorgr': ((.46, .46, .45), 'metal', 3), 'shut': ((.46, .46, .45), 'metal', 3), 'shutb': ((.46, .46, .45), 'metal', 3), 'shutr': ((.46, .46, .45), 'metal', 3),
    'glass': ((.55, .62, .62), 'plain', 2, 0, .82), 'glassb': ((.24, .44, .50), 'plain', 2, 0, .62), 'glassd': ((.22, .27, .29), 'plain', 2, 0, .70), 'span': ((.10, .22, .26), 'plain', 2, 0, 0.), 'cur1': ((.70, .64, .52),), 'cur2': ((.42, .15, .11),), 'cur3': ((.62, .66, .70),), 'cur4': ((.20, .30, .24),), 'blind': ((.68, .67, .62),),
    'offw': ((.66, .65, .62), 'metal'), 'wall2': ((.70, .70, .695), 'wall', 1), 'gatew': ((.60, .60, .60), 'metal', 1), 'gated': ((.36, .36, .36), 'metal', 1), 'rust': ((.24, .10, .05), 'metal'),
    'brick': ((.36, .125, .062), 'brick'), 'brick2': ((.31, .12, .07), 'brick'), 'stone': ((.33, .27, .21), 'stone'), 'tile': ((.52, .49, .44), 'tiles'), 'tiled': ((.17, .15, .14), 'tiles'), 'block': ((.36, .34, .31), 'block'), 'net': ((.045, .19, .12), 'net'), 'bamboo': ((.36, .27, .13), 'metal'), 'red': ((.30, .07, .055),), 'yellow': ((.48, .34, .10),), 'blue': ((.08, .13, .24),), 'green': ((.09, .19, .10),), 'orange': ((.40, .19, .08),), 'paper': ((.72, .70, .64),), 'dirt': ((.30, .19, .12), 'dirt'), 'lampw': ((1, .95, .8), 'plain', 0, 1.2), 'grey': ((.24, .25, .27), 'wall'), 'pil': ((.52, .52, .51), 'wall', 1)}[n])
class Bay:
    def __init__(s, cut=True): s.V, s.F, s.K, s.m, s.cut = [], [], [], [], cut      # cut: nothing crosses into the next bay, or two copies would lie in one place
    def poly(s, p, m): b = len(s.V); s.V += [tuple(q) for q in p]; s.F.append(tuple(range(b, b + len(p)))); mm = M(m); (s.m.append(mm) if mm not in s.m else 0); s.K.append(s.m.index(mm)); return s
    def box(s, a, b, m):
        x1, y1, z1 = a; x2, y2, z2 = b
        if s.cut: x1, x2 = max(0, x1), min(W, x2)
        for q in ([(x1, y1, z1), (x2, y1, z1), (x2, y1, z2), (x1, y1, z2)], [(x2, y2, z1), (x1, y2, z1), (x1, y2, z2), (x2, y2, z2)], [(x1, y2, z1), (x1, y1, z1), (x1, y1, z2), (x1, y2, z2)], [(x2, y1, z1), (x2, y2, z1), (x2, y2, z2), (x2, y1, z2)], [(x1, y1, z2), (x2, y1, z2), (x2, y2, z2), (x1, y2, z2)], [(x1, y2, z1), (x2, y2, z1), (x2, y1, z1), (x1, y1, z1)]): s.poly(q, m)
        return s
    def wall(s, holes=(), m='wall', d=.18, y=0, x=(0, W), z=(0, H), rev=None):
        """front of the wall with openings and their reveals"""
        X = sorted({x[0], x[1], *[h[0] for h in holes], *[h[2] for h in holes]}); Z = sorted({z[0], z[1], *[h[1] for h in holes], *[h[3] for h in holes]})
        for i in range(len(X) - 1):
            for j in range(len(Z) - 1):
                cx, cz = (X[i] + X[i + 1]) / 2, (Z[j] + Z[j + 1]) / 2
                if not any(h[0] < cx < h[2] and h[1] < cz < h[3] for h in holes): s.poly([(X[i], y, Z[j]), (X[i + 1], y, Z[j]), (X[i + 1], y, Z[j + 1]), (X[i], y, Z[j + 1])], m)
        for a, b, c, e in holes:
            for q in ([(a, y, b), (a, y + d, b), (a, y + d, e), (a, y, e)], [(c, y + d, b), (c, y, b), (c, y, e), (c, y + d, e)], [(a, y, e), (a, y + d, e), (c, y + d, e), (c, y, e)], [(a, y + d, b), (a, y, b), (c, y, b), (c, y + d, b)]): s.poly(q, rev or m)
        return s
    def room(s, x1=-.0, x2=W, z1=0, z2=H - .25, y=.2, d=2.6, m='room'):
        for q in ([(x1, y + d, z1), (x2, y + d, z1), (x2, y + d, z2), (x1, y + d, z2)], [(x1, y, z1), (x1, y + d, z1), (x1, y + d, z2), (x1, y, z2)], [(x2, y + d, z1), (x2, y, z1), (x2, y, z2), (x2, y + d, z2)], [(x1, y + d, z2), (x2, y + d, z2), (x2, y, z2), (x1, y, z2)]): s.poly(q, m)
        return s.poly([(x1, y, z1), (x2, y, z1), (x2, y + d, z1), (x1, y + d, z1)], 'floor')
    def pane(s, x1, z1, x2, z2, y, fr='alu', g='glass', t=.05, open=0, hinge=-1):
        """one leaf: frame and glass; open > 0 turns it outwards about its side, 'top' hung when hinge is 0"""
        def P(x, yy, z):
            if not open: return (x, y + yy, z)
            if hinge == 0: r = z2 - z; return (x, y + yy - r * math.sin(open), z2 - r * math.cos(open))
            h = x1 if hinge < 0 else x2; r = abs(x - h); return (h - hinge * r * math.cos(open), y + yy - r * math.sin(open), z)
        def bar(a, b, c, e):
            q = [P(a, -.02, b), P(c, -.02, b), P(c, -.02, e), P(a, -.02, e)]; r = [P(a, .03, b), P(c, .03, b), P(c, .03, e), P(a, .03, e)]; s.poly(q, fr); [s.poly([q[i], r[i], r[(i + 1) % 4], q[(i + 1) % 4]], fr) for i in range(4)]
        bar(x1, z1, x2, z1 + t); bar(x1, z2 - t, x2, z2); bar(x1, z1 + t, x1 + t, z2 - t); bar(x2 - t, z1 + t, x2, z2 - t); s.poly([P(x1 + t, 0, z1 + t), P(x2 - t, 0, z1 + t), P(x2 - t, 0, z2 - t), P(x1 + t, 0, z2 - t)], g); return s
    def curtain(s, x1, x2, z1, z2, y, m='cur1'):
        n = max(8, int((x2 - x1) / .025)); f = lambda i: (x1 + (x2 - x1) * i / n, y + .035 * math.sin(i * 1.05 + x1 * 9) + .012 * math.sin(i * .37))
        for i in range(n): a, b = f(i), f(i + 1); s.poly([(*a, z1), (*b, z1), (*b, z2), (*a, z2)], m)
        return s
    def blind(s, x1, x2, z1, z2, y, m='blind'):
        z = z2
        while z > z1: s.poly([(x1, y + .02, z - .055), (x2, y + .02, z - .055), (x2, y - .01, z), (x1, y - .01, z)], m); z -= .06
        return s
    def bars(s, x1, z1, x2, z2, y, m='bar', step=.13, rows=2, r=.008):
        n = max(2, round((x2 - x1) / step)); [s.box((x1 + (x2 - x1) * i / n - r, y - r, z1), (x1 + (x2 - x1) * i / n + r, y + r, z2), m) for i in range(n + 1)]; [s.box((x1, y - r * 1.3, z1 + (z2 - z1) * j / (rows + 1) - r), (x2, y, z1 + (z2 - z1) * j / (rows + 1) + r), m) for j in range(rows + 2)]; return s
    def sill(s, x1, x2, z, m='trim', o=.07, h=.07):
        s.__dict__.setdefault('wet', []).append((x1 - .07, x2 + .07, z - h)); return s.box((x1 - .07, -o, z - h), (x2 + .07, .02, z), m)
    def ribs(s, x1, z1, x2, z2, y, m, p=.09, vert=False):
        n = max(1, round((x2 - x1 if vert else z2 - z1) / p))
        for i in range(n):
            for u0, u1, a, b in ((0, .4, 0, 0), (.4, .5, 0, 1), (.5, .9, 1, 1), (.9, 1, 1, 0)):
                f = lambda t: (x1 if vert else z1) + ((x2 - x1) if vert else (z2 - z1)) * (i + t) / n; ya, yb = y - a * .022, y - b * .022; s.poly([(f(u0), ya, z1), (f(u1), yb, z1), (f(u1), yb, z2), (f(u0), ya, z2)] if vert else [(x1, ya, f(u0)), (x2, ya, f(u0)), (x2, yb, f(u1)), (x1, yb, f(u1))], m)
        return s
    def door(s, x1, z1, x2, z2, y, m, leaves=1, light=False):
        w = (x2 - x1) / leaves
        for i in range(leaves):
            a, b = x1 + i * w + .012, x1 + (i + 1) * w - .012; s.box((a, y, z1), (b, y + .04, z2), m)
            for k, (u, v) in enumerate(((.08, .34), (.40, .62), (.68, .92))): zz = z2 - z1; s.box((a + .09, y - .015, z1 + zz * u), (b - .09, y, z1 + zz * v), 'glass' if light and k == 2 else m); s.box((a + .13, y - .022, z1 + zz * u + .04), (b - .13, y - .012, z1 + zz * v - .04), 'glassd' if light and k == 2 else m)
            s.box((b - .10 if i < leaves / 2 or leaves == 1 else a + .06, y - .06, z1 + 1.0), (b - .06 if i < leaves / 2 or leaves == 1 else a + .10, y - .02, z1 + 1.13), 'alu')
        return s
    def goods(s, x1, x2, z1, z2, y, seed=1):
        """shelves with boxes, bottles and sacks of no brand"""
        r = random.Random(seed); C = ['red', 'yellow', 'blue', 'green', 'orange', 'paper', 'paper', 'white', 'white', 'cur4', 'cur2', 'cur1', 'grey', 'bamboo']; z = z1
        while z < z2 - .15:
            s.box((x1, y, z - .03), (x2, y + .3, z), 'wood'); x = x1 + .02
            while x < x2 - .06: w = r.choice((.06, .07, .09, .14, .22)); h = r.uniform(.10, .31); s.box((x, y + r.uniform(0, .06), z), (min(x2, x + w), y + .25, z + h), r.choice(C)); x += w + (r.uniform(.05, .3) if r.random() < .12 else .006)
            z += .38
        return s
    def ac(s, x, z): s.box((x, -.30, z), (x + .8, -.02, z + .55), 'white'); [s.poly([(x + .27 + .2 * math.cos(a), -.303, z + .275 + .2 * math.sin(a)) for a in [i * math.pi / 10 for i in range(20)]], 'dark')]; [s.box((x + .06, -.312, z + .08 + i * .055), (x + .50, -.304, z + .09 + i * .055), 'white') for i in range(8)]; return s
    def make(s, name, x=0, z=0):
        me = bpy.data.meshes.get(name)
        if not me: me = bpy.data.meshes.new(name); me.from_pydata(s.V, [], s.F); [me.materials.append(m) for m in s.m]; me.polygons.foreach_set('material_index', s.K); me.update()
        o = bpy.data.objects.new(name, me); o.location = (x, 0, z); bpy.context.scene.collection.objects.link(o); return o

# ---------------------------------------------------------------- the pieces
def win(b, x1, z1, x2, z2, n=2, fr='alu', g='glass', cur=None, bars=None, open=(), y=.10, half=0):
    w = (x2 - x1) / n
    for i in range(n): b.pane(x1 + i * w, z1, x1 + (i + 1) * w, z2, y, fr, g, open=.95 if i in open else 0, hinge=-1 if i < n / 2 else 1)
    if cur == 'blind': b.blind(x1, x2, z1 + (z2 - z1) * half, z2, y + .10)
    elif cur and half: b.curtain(x1, x1 + (x2 - x1) * .27, z1, z2, y + .15, cur); b.curtain(x2 - (x2 - x1) * .27, x2, z1, z2, y + .15, cur)
    elif cur: b.curtain(x1, x2, z1, z2, y + .15, cur)
    if bars: b.bars(x1, z1, x2, z2, .03 if not open else .13, bars)
def eave(b): b.box((0, -.62, H + .02), (W, .1, H + .10), 'white')
def h0(b): h = (.75, .95, 2.45, 2.3); b.wall([h]).room(); win(b, *h, 2, 'brownfr', cur='cur1', bars='bar'); b.sill(h[0], h[2], h[1]); eave(b)
def h1(b): h = (.45, .9, 2.75, 2.35); b.wall([h]).room(); win(b, *h, 3, 'alu', cur='cur3', bars='barw', half=1); b.sill(h[0], h[2], h[1]); b.box((h[0] - .12, -.03, h[3]), (h[2] + .12, .01, h[3] + .12), 'trim'); eave(b)
def vents(b, x1, z1, x2, z2, m='wall', y=0):
    nx, nz = max(1, round((x2 - x1) / .2)), max(1, round((z2 - z1) / .2)); w, h = (x2 - x1) / nx, (z2 - z1) / nz; hs = []
    for i in range(nx):
        for j in range(nz): hs += [(x1 + i * w + .02, z1 + j * h + .025 + k * (h - .02) / 3, x1 + (i + 1) * w - .02, z1 + j * h + .005 + (k + .72) * (h - .02) / 3) for k in range(3)]
    return hs
def h2(b): h = (1.15, 1.45, 1.95, 2.15); b.wall([h] + vents(b, 1.15, 2.42, 1.95, 2.62), d=.16).room(m='roomd'); win(b, *h, 1, 'brownfr', 'glassd', bars='bar'); b.sill(h[0], h[2], h[1]); eave(b)
def h3(b):
    d, h = (.45, 0, 1.40, 2.35), (1.85, 1.0, 2.75, 2.3); b.wall([d, h], d=.16).room(); b.door(d[0], .02, d[2], 2.02, .08, 'doorb'); b.pane(d[0], 2.04, d[2], 2.35, .08, 'doorb'); win(b, *h, 2, 'brownfr', cur='cur2', bars='bar'); b.sill(h[0], h[2], h[1]); b.box((.86, -.10, 2.5), (.98, 0, 2.62), 'lampw'); eave(b)
def h4(b): b.wall(vents(b, 1.3, 2.4, 1.9, 2.6), d=.12); b.poly([(0, .2, 0), (W, .2, 0), (W, .2, H), (0, .2, H)], 'dark'); eave(b)
def h5(b): h = (.8, .95, 2.4, 2.3); b.wall([h]).room(m='roomd'); win(b, *h, 2, 'brownfr', cur='cur4', half=1, open=(0,), bars='bar'); b.sill(h[0], h[2], h[1]); eave(b)
def h6(b):
    d, h = (1.75, 0, 2.70, 2.3), (.4, 1.0, 1.35, 2.3); b.wall([d, h], d=.16).room(); b.door(d[0], .02, d[2], 2.26, .08, 'doorw'); win(b, *h, 2, 'brownfr', cur='cur1', bars='bar', half=1); b.sill(h[0], h[2], h[1]); b.box((1.53, -.10, 1.95), (1.63, 0, 2.1), 'lampw'); eave(b)
def h7(b): d = (.35, 0, 2.85, 2.4); b.wall([d], d=.14); b.ribs(d[0], 0, d[2], d[3], .1, 'doorgr', .10, True); [b.box((x, .05, 0), (x + .05, .1, 2.4), 'doorgr') for x in (.35, 1.55, 1.60, 2.80)]; [b.box((.35, .04, z), (2.85, .07, z + .05), 'doorgr') for z in (.12, 1.2, 2.3)]; b.poly([(.35, .2, 0), (2.85, .2, 0), (2.85, .2, 2.4), (.35, .2, 2.4)], 'dark'); eave(b)
def shop(b, z=2.62): b.box((0, -.05, 0), (.16, .25, H), 'wall'); b.box((W - .16, -.05, 0), (W, .25, H), 'wall'); b.wall([(.16, 0, W - .16, z)], d=.25); b.box((.16, -.03, z), (W - .16, .02, z + .10), 'trim'); return (.16, W - .16, z)
def shutter(b, m, up=0):
    x1, x2, z = shop(b); zz = z * up; b.ribs(x1 + .05, zz, x2 - .05, z, .13, m, .095); [b.box((a, .08, 0), (a + .06, .2, z), 'steel') for a in (x1, x2 - .06)]; b.box((x1, .06, z - .22), (x2, .22, z), 'steel'); b.box((x1 + .05, .09, zz), (x2 - .05, .14, zz + .09), 'steel')
    if up: b.room(x1, x2, 0, z, .25, 2.4, 'room'); b.goods(x1 + .1, x2 - .1, .15, z * up + .3, 1.1, 5); b.box((x1 + .2, .45, 0), (x1 + 1.7, .85, .95), 'wood')
def s0(b): shutter(b, 'shut')
def s1(b): shutter(b, 'shutb', .72)
def s2(b):
    x1, x2, z = shop(b); b.room(x1, x2, 0, z, .25, 2.2, 'room'); b.goods(x1 + .05, x2 - .05, .1, 2.35, 1.5, 9); b.box((x1 + .1, .5, 0), (x1 + 1.75, .9, .95), 'wood'); b.goods(x1 + .15, x1 + 1.7, .97, 1.3, .55, 12); rr = random.Random(4)
    for i in range(4): x = x2 - .2 - i * .28; b.box((x - .24, .15 + .1 * (i % 2), 0), (x, .5, rr.uniform(.25, .55)), rr.choice(['paper', 'orange', 'green', 'yellow']))
    b.box((x1 + .8, .5, z - .12), (x1 + 1.9, .56, z - .08), 'lampw')
def s3(b):
    x1, x2, z = shop(b); b.room(x1, x2, 0, z, .25, 2.6, 'room'); m = x1 + 1.75; b.box((x1, .05, 0), (m, .2, .35), 'tiled'); b.pane(x1, .35, x1 + .88, 2.05, .12, 'alu', t=.04); b.pane(x1 + .88, .35, m, 2.05, .12, 'alu', t=.04); b.pane(m, .02, x2, 2.05, .12, 'alu', t=.07); b.pane(x1, 2.07, x2, z, .12, 'alu', t=.04); b.goods(x1 + .1, m - .1, .5, 1.6, .9, 21); b.box((m + .12, .06, .95), (m + .16, .09, 1.35), 'alu')
def mdoor(b, m, opened):
    d = (.55, 0, 2.65, 2.35); b.wall([d], d=.2); b.room(.3, 2.9, 0, 2.6, .2, 2.2)
    if opened: b.door(d[0], .02, (d[0] + d[2]) / 2, 2.33, .10, m); b.box((d[2] - .04, -.85, .02), (d[2], .1, 2.33), m); b.goods(1.6, 2.6, .1, 2.2, 1.4, 31); b.curtain(1.62, 2.6, .5, 2.3, .5, 'cur3')
    else: b.door(d[0], .02, d[2], 2.33, .10, m, 2)
    b.box((d[0] - .1, -.02, 2.35), (d[2] + .1, .01, 2.45), 'trim')
def s4(b): mdoor(b, 'doorb', 1)
def s5(b): mdoor(b, 'doorg', 0)
def s6(b):
    x1, x2, z = shop(b); b.room(x1, x2, 0, z, .25, 2.6, 'white'); b.box((x1, .04, 0), (x2, .2, .5), 'tile'); m = x1 + 1.0; b.pane(x1, .02, m, 2.15, .10, 'white', t=.07); b.pane(m, .5, x2, 2.15, .12, 'white', t=.05); b.pane(x1, 2.17, x2, z, .12, 'white', t=.05); b.goods(m + .1, x2 - .1, .55, 2.0, .8, 17); b.box((m + .30, .10, 1.6), (m + .75, .115, 1.95), 'cur4'); b.box((m + 1.0, .10, .75), (m + 1.45, .115, 1.35), 'paper')
def s7(b): shutter(b, 'shutr')
def surround(b, h, m='trim', t=.10, o=.035): b.box((h[0] - t, -o, h[1]), (h[0], .01, h[3] + t), m); b.box((h[2], -o, h[1]), (h[2] + t, .01, h[3] + t), m); b.box((h[0], -o, h[3]), (h[2], .01, h[3] + t), m); b.sill(h[0] - .03, h[2] + .03, h[1], m, .09)
def f0(b): h = (.75, .9, 2.45, 2.35); b.wall([h]).room(); win(b, *h, 2, 'alu', cur='cur1', half=1); surround(b, h)
def f1(b): h = (.35, .06, 2.85, 2.4); b.wall([h]).room(); b.pane(.35, .06, 1.2, 2.4, .1, 'alu'); b.pane(1.2, .06, 2.03, 2.4, .13, 'alu'); b.pane(2.03, .06, 2.85, 2.4, .1, 'alu'); b.curtain(.38, 1.15, .06, 2.38, .25, 'cur3')
def f2(b): hs = [(.45, 1.3, 1.15, 2.3), (2.05, 1.3, 2.75, 2.3)]; b.wall(hs).room(m='roomd'); [win(b, *h, 1, 'alu', 'glassd', open=(0,) if i else ()) for i, h in enumerate(hs)]; [b.sill(h[0], h[2], h[1]) for h in hs]
def f3(b): h = (.65, 1.0, 2.55, 2.4); b.wall([h]).room(); win(b, *h, 2, 'alu', cur='blind', half=.35); surround(b, h); b.ac(1.2, .15)
def f4(b): h = (.35, .06, 2.85, 2.4); b.wall([h]).room(m='roomd'); b.pane(1.95, .06, 2.85, 2.4, .1, 'brownfr'); b.pane(1.1, .06, 1.97, 2.4, .1, 'brownfr', open=.0); b.curtain(.4, 1.9, .06, 2.36, .30, 'cur2')
def f5(b): b.wall(); b.box((2.60, -.10, 0), (2.70, -.0, H), 'white'); [b.box((2.57, -.11, z), (2.73, 0, z + .05), 'steel') for z in (.5, 2.0)]
def f6(b): h = (.7, .95, 2.5, 2.3); b.wall([h]).room(); win(b, *h, 2, 'alu', cur='cur3', bars='barw'); surround(b, h); b.box((0, -.03, 0), (W, .0, .55), 'tile')
def f7(b): h = (.5, 0, 2.7, 2.45); b.wall([h], d=.35, rev='tile').room(m='room', y=.35); b.pane(.5, .02, 1.6, 2.1, .3, 'blackfr', t=.08); b.pane(1.6, .02, 2.7, 2.1, .3, 'blackfr', t=.08); b.pane(.5, 2.1, 2.7, 2.45, .3, 'blackfr'); b.box((0, -.03, 0), (.5, .0, H - .35), 'tile'); b.box((2.7, -.03, 0), (W, .0, H - .35), 'tile'); [b.box((x, .2, .9), (x + .04, .28, 1.4), 'alu') for x in (1.48, 1.68)]
def rib(b, g, kinds, z1=.95, z2=2.55, fr='alu'):
    b.box((0, -.10, 0), (W, .05, z1), 'white'); b.box((0, -.10, z2), (W, .05, H), 'white'); b.box((0, -.16, z2), (W, 0, z2 + .10), 'white'); b.box((0, -.13, z1 - .07), (W, .02, z1), 'white'); b.box((0, -.11, .02), (W, -.09, .05), 'grey'); b.room(0, W, 0, H - .1, .2, 3, 'roomd'); n = len(kinds); w = W / n
    for i, k in enumerate(kinds):
        b.pane(i * w, z1, (i + 1) * w, z2, .06, fr, g, t=.035, open=.38 if k == 'o' else 0, hinge=0)
        if k == 'b': b.blind(i * w, (i + 1) * w, z1 + .5, z2, .2)
        if k == 'B': b.blind(i * w, (i + 1) * w, z1, z2, .2)
def o0(b): rib(b, 'glassb', 'bbo-B'[:4])
def o1(b): rib(b, 'glassb', '-o-b')
def o2(b):       # blind side wall: rain pipe, meter, a small grating, a patch painted later
    b.wall(vents(b, .55, 2.3, 1.15, 2.5), d=.12); b.poly([(0, .2, 0), (W, .2, 0), (W, .2, H), (0, .2, H)], 'dark'); [b.box((2.55, -.10 - .01 * i, z), (2.66, -.0, z2), 'offw' if i == 0 else 'steel') for i, z, z2 in ((0, 0, H), (1, .6, .65), (1, 2.1, 2.15))]
    b.box((1.62, -.12, 1.25), (1.94, 0, 1.72), 'steel'); b.box((1.66, -.13, 1.45), (1.90, -.1, 1.66), 'glassd'); b.box((1.76, -.03, 1.72), (1.79, 0, H), 'bar'); b.poly([(.35, -.004, .5), (1.25, -.004, .55), (1.2, -.004, 1.5), (.42, -.004, 1.42)], 'wall2')
def o3(b): b.box((0, -.10, 2.6), (W, .05, H), 'white'); b.box((0, -.16, 2.6), (W, 0, 2.7), 'white'); b.room(0, W, 0, 2.6, .25, 3.2, 'room'); [b.pane(i * .8, .32, i * .8 + .8, 2.0, .08, 'alu', 'glassb', t=.035) for i in range(4)]; [b.pane(i * 1.6, 2.0, i * 1.6 + 1.6, 2.6, .08, 'alu', 'glassb', t=.035) for i in range(2)]; b.box((0, .0, 0), (W, .15, .32), 'tiled'); b.box((-.12, -.12, 0), (.12, .1, 2.6), 'white'); b.box((W - .12, -.12, 0), (W + .12, .1, 2.6), 'white')
def o4(b): b.box((0, -.10, 2.6), (W, .05, H), 'white'); b.room(0, W, 0, 2.6, .5, 3.2, 'room'); [b.pane(i * .8, .02, i * .8 + .8, 2.15, .4, 'alu', 'glass', t=.06) for i in range(4)]; b.pane(0, 2.15, W, 2.6, .4, 'alu', 'glassb'); b.box((-.12, -.12, 0), (.14, .45, 2.6), 'white'); b.box((W - .14, -.12, 0), (W + .12, .45, 2.6), 'white'); [b.box((x, .3, .9), (x + .04, .36, 1.5), 'alu') for x in (1.5, 1.68)]
def pil(b, op, kinds='-b'):
    hs = [(.28, .95, 1.55, 2.4), (1.65, .95, 2.92, 2.4)]; b.wall(hs, m='wall', d=.3, rev='grey').room(m='roomd', y=.3); b.box((-.17, -.28, 0), (.17, .0, H), 'pil'); b.box((W - .17, -.28, 0), (W + .17, 0, H), 'pil'); b.box((0, -.05, 0), (W, 0, .16), 'grey'); b.box((0, -.05, 2.95), (W, 0, H), 'grey')
    for i, h in enumerate(hs): zc = h[1] + .52; b.pane(h[0], h[1], h[2], zc, .22, 'blackfr', 'glassd'); b.pane(h[0], zc, h[2], h[3], .22, 'blackfr', 'glassd', open=.62 if op[i] else 0, hinge=0); (b.blind(h[0], h[2], h[1] + .3, h[3], .34) if kinds[i] == 'b' else 0)
def p0(b): pil(b, (0, 1))
def p1(b): pil(b, (1, 1), '--')
def p2(b): hs = [(.28, .5, 2.92, 2.5)]; b.wall(hs, d=.3, rev='grey').room(m='room', y=.3); b.box((-.17, -.28, 0), (.17, .0, H), 'pil'); b.box((W - .17, -.28, 0), (W + .17, 0, H), 'pil'); [b.pane(.28 + i * .88, .5, 1.16 + i * .88, 2.5, .2, 'blackfr', 'glassd') for i in range(3)]; b.box((.17, -.03, 0), (W - .17, 0, .5), 'stone')
def cw(b, kinds, fin=1, gnd=0):
    n = len(kinds); w = W / n; b.room(0, W, 0, H - .1, .35, 3, 'roomd')
    for i, k in enumerate(kinds):
        a = i * w; b.poly([(a, .03, 0), (a + w, .03, 0), (a + w, .03, .62), (a, .03, .62)], 'span'); b.pane(a, .62, a + w, H, .03, 'steel', 'glassb', t=.028, open=.3 if k == 'o' else 0, hinge=0); b.box((a - .02, -.05, 0), (a + .02, .04, H), 'steel')
        if k == 'b': b.blind(a, a + w, 1.7, H, .3)
        if k == 'B': b.blind(a, a + w, .62, H, .3)
    b.box((0, -.05, .60), (W, .04, .65), 'steel'); b.box((0, -.05, -.02), (W, .04, .03), 'steel')
    if fin: b.box((-.16, -.42, 0), (.16, .03, H), 'white'); b.box((W - .16, -.42, 0), (W + .16, .03, H), 'white')
def c0(b): cw(b, '-b--')
def c1(b): cw(b, 'B-ob')
def c2(b): cw(b, '--b-', 0)
def c3(b): b.room(0, W, 0, H, .35, 3.4, 'room'); [b.pane(i * 1.6, .02, i * 1.6 + 1.6, 2.35, .15, 'steel', 'glassb', t=.04) for i in range(2)]; b.pane(0, 2.35, W, 2.85, .15, 'steel', 'glassb', t=.04); b.box((0, -.15, 2.85), (W, .2, H), 'white'); b.box((-.2, -.3, 0), (.2, .1, H), 'white'); b.box((W - .2, -.3, 0), (W + .2, .1, H), 'white'); b.box((1.0, 1.6, 0), (2.4, 1.9, 1.05), 'wood')
def c4(b): c3(b); b.pane(.75, .02, 1.6, 2.2, .02, 'alu', 'glass', t=.08); b.pane(1.6, .02, 2.45, 2.2, .02, 'alu', 'glass', t=.08); b.box((.62, -.02, 0), (.75, .14, 2.2), 'steel'); b.box((2.45, -.02, 0), (2.58, .14, 2.2), 'steel'); b.box((.62, -.02, 2.2), (2.58, .14, 2.35), 'steel')
def lint(b, h): b.box((h[0] - .18, -.02, h[3]), (h[2] + .18, .02, h[3] + .20), 'conc'); b.sill(h[0], h[2], h[1], 'conc')
def b0(b): h = (.75, .93, 2.45, 2.32); b.wall([h], 'brick', .2).room(); win(b, *h, 3, 'blackfr', 'glass', cur='cur1', half=1); lint(b, h); b.box((0, -.03, 2.85), (W, .02, H), 'conc')
def b1(b): hs = [(.5, .93, 1.4, 2.32), (1.8, .93, 2.7, 2.32)]; b.wall(hs, 'brick', .2).room(m='roomd'); win(b, *hs[0], 2, 'blackfr', 'glassd', cur='blind', half=.4); win(b, *hs[1], 2, 'blackfr', 'glassd', open=(1,)); [lint(b, h) for h in hs]; b.box((0, -.03, 2.85), (W, .02, H), 'conc')
def b2(b): b.wall((), 'brick'); b.box((-.2, -.11, 0), (.2, 0, 2.85), 'brick'); b.box((W - .2, -.11, 0), (W + .2, 0, 2.85), 'brick'); b.box((0, -.03, 2.85), (W, .02, H), 'conc')
def b3(b): h = (.95, 0, 2.25, 2.35); b.wall([h], 'brick', .25).room(); b.door(h[0], .02, h[2], 2.1, .15, 'doorw', 2, True); b.pane(h[0], 2.1, h[2], 2.35, .15, 'wood'); b.box((h[0] - .18, -.02, h[3]), (h[2] + .18, .02, h[3] + .20), 'conc'); b.box((0, -.03, 2.85), (W, .02, H), 'conc')
def b4(b): h = (.7, 1.0, 2.5, 2.32); b.wall([h], 'brick', .2).room(); win(b, *h, 3, 'brownfr', cur='cur2', bars='bar', half=1); lint(b, h); b.box((0, -.03, 2.85), (W, .02, H), 'conc'); b.box((0, -.05, 0), (W, 0, .42), 'stone')
def shed(b, holes=()): b.wall(holes, d=.14); b.box((-.15, -.10, 0), (.15, 0, H), 'wall'); b.box((W - .15, -.10, 0), (W + .15, 0, H), 'wall'); b.poly([(0, .6, 0), (W, .6, 0), (W, .6, H), (0, .6, H)], 'dark')
def d0(b): shed(b, vents(b, .5, 2.05, 2.7, 2.65))
def d1(b): shed(b); b.box((.15, -.012, 0), (W - .15, 0, 1.05), 'pil'); b.box((.15, -.02, 1.05), (W - .15, 0, 1.10), 'pil')
def d2(b): shed(b, [(.35, 0, 2.85, 2.6)]); b.ribs(.35, 0, 2.85, 2.6, .08, 'doorb', .14, True); b.box((.2, -.07, 2.58), (W - .2, .02, 2.68), 'steel'); [b.box((.35, .02, z), (2.85, .06, z + .07), 'doorb') for z in (.05, 1.25, 2.4)]; b.box((1.58, .0, 0), (1.62, .06, 2.6), 'dark')
def d3(b): h = (.55, 1.75, 2.65, 2.5); shed(b, [h]); [b.poly([(h[0], .13, h[1] + i * .125), (h[2], .13, h[1] + i * .125), (h[2], .02, h[1] + i * .125 + .07), (h[0], .02, h[1] + i * .125 + .07)][::-1], 'glassd') for i in range(6)]; b.pane(*h, .05, 'steel', 'glassd', t=.05); b.sill(h[0], h[2], h[1], 'conc')
def frame(b, inf, prop=0):
    b.box((-.17, 0, 0), (.17, .35, H), 'conc'); b.box((W - .17, 0, 0), (W + .17, .35, H), 'conc'); b.box((0, -.03, H - .42), (W, .35, H), 'conc'); b.box((0, .3, -.02), (W, 5, .02), 'slab'); b.box((0, .3, H - .16), (W, 5, H - .1), 'slab'); b.box((0, 5, 0), (W, 5.1, H), 'block')
    if inf: b.wall([(1.0, .95, 2.3, 2.3)], 'block', .18, .08, (.17, W - .17), (0, H - .42)); b.box((.85, .06, 2.3), (2.45, .09, 2.5), 'conc')
    if prop: [b.box((x, .8 + .3 * (i % 2), 0), (x + .06, .86 + .3 * (i % 2), H - .15), 'bamboo') for i, x in enumerate((.5, .95, 1.45, 1.9, 2.4, 2.75))]; b.box((.4, .5, 0), (1.3, 1.0, .35), 'block')
def u0(b): frame(b, 1)
def u1(b): frame(b, 0, 1)
def net(b, inf, s): frame(b, inf, not inf); r = random.Random(s); [b.box((x, -.62, 0), (x + .07, -.55, H), 'bamboo') for x in (.55, 2.15)]; b.box((0, -.68, 1.52), (W, -.62, 1.59), 'bamboo'); b.box((0, -.62, .03), (W, -.2, .07), 'wood'); n = 40; f = lambda x, z: -.80 + .05 * math.sin(x * 2 * math.pi / W * 2 + s) * (.4 + math.sin(z / H * math.pi)) + .02 * math.sin(x * 2 * math.pi / W * 7); [b.poly([(W * i / n, f(W * i / n, z), z), (W * (i + 1) / n, f(W * (i + 1) / n, z), z), (W * (i + 1) / n, f(W * (i + 1) / n, z + H / 8), z + H / 8), (W * i / n, f(W * i / n, z + H / 8), z + H / 8)], 'net') for i in range(n) for z in [H * j / 8 for j in range(8)]]
def u2(b): net(b, 1, 0)
def u3(b):       # side wall where the plaster has come off and the bricks show
    b.wall(); r = random.Random(4)
    for cx, cz, a, c in ((.95, .62, .62, .40), (2.45, 1.75, .30, .22)):
        for m, k, y in (('conc', 1.14, -.004), ('brick', 1., -.008)): b.poly([(cx + a * k * math.cos(t) * q, y, cz + c * k * math.sin(t) * q) for t, q in ((i * math.pi / 14, r.uniform(.78, 1.12)) for i in range(28))], m)
    b.poly([(1.6, -.004, 2.2), (2.3, -.004, 2.25), (2.28, -.004, 2.7), (1.62, -.004, 2.72)], 'wall2')
def gate2(b, z=2.0):       # steel gate of two leaves, one with a small door; drawn 2.0 m high and stretched to the cell
    b.poly([(0, .5, 0), (W, .5, 0), (W, .5, z), (0, .5, z)], 'dark')
    for x in (.03, 1.62):
        b.box((x, 0, .07), (x + 1.55, .04, 1.80), 'gatew'); [b.box((x + a, -.045, .05), (x + a + .055, 0, 1.84), 'gated') for a in (0, .75, 1.495)]; [b.box((x, -.045, q), (x + 1.55, 0, q + .055), 'gated') for q in (.05, .62, 1.28, 1.79)]
        for j in range(2): b.ribs(x + .07 + j * .75, .12, x + .74 + j * .75, .61, -.004, 'gatew', .11, True); [b.box((x + .16 + j * .75, -.03, q), (x + .64 + j * .75, 0, q + .42), 'gatew') for q in (.76,)]; [b.box((x + .30 + j * .75, -.04, .84), (x + .50 + j * .75, 0, 1.10), 'gated')]
        [b.box((x + .085 + i * .098, -.02, 1.33), (x + .10 + i * .098, 0, 1.80), 'gated') for i in range(15)]; b.poly([(x + .06, -.002, 1.34), (x + 1.5, -.002, 1.34), (x + 1.5, -.002, 1.78), (x + .06, -.002, 1.78)], 'dark'); [b.poly([(x + .06 + i * .098, -.02, 1.84), (x + .10 + i * .098, -.02, 1.84), (x + .08 + i * .098, -.02, 1.985)], 'gated') for i in range(15)]
        b.box((x, -.047, .05), (x + 1.55, -.044, .10), 'rust')
    [b.box(*q, 'dark') for q in (((2.38, -.05, .11), (2.392, -.04, 1.26)), ((1.69, -.05, 1.24), (2.38, -.04, 1.252)))]; b.box((1.74, -.09, .92), (1.80, -.03, 1.12), 'alu'); b.box((1.48, -.09, .98), (1.74, -.05, 1.02), 'alu'); [b.box((q, -.06, 1.5), (q + .05, -.02, 1.62), 'dark') for q in (.03, 3.12)]; b.V = [(x, y, q * H / z) for x, y, q in b.V]
def u4(b): gate2(b)
def m0(b): h = (.45, .95, 2.75, 2.4); b.wall([h], d=.2).room(); win(b, *h, 3, 'blackfr', 'glassb', cur='blind', half=.55); b.box((0, -.07, .72), (W, 0, .92), 'white'); b.box((0, -.07, 2.42), (W, 0, 2.58), 'white')
def m1(b):       # tall window under a round arch
    n = 14; x1, x2, z0, zc = .95, 2.25, .55, 1.75; b.room(m='roomd'); R = (x2 - x1) / 2; cx = (x1 + x2) / 2; A = [(cx + R * math.cos(math.pi * i / n), zc + R * math.sin(math.pi * i / n)) for i in range(n + 1)]
    b.wall([(x1, z0, x2, zc + R)], d=.0001); [b.poly([(A[i][0], 0, A[i][1]), (A[i][0], 0, zc + R), (A[i + 1][0], 0, zc + R), (A[i + 1][0], 0, A[i + 1][1])], 'wall') for i in range(n)]; [b.poly([(A[i][0], 0, A[i][1]), (A[i + 1][0], 0, A[i + 1][1]), (A[i + 1][0], .2, A[i + 1][1]), (A[i][0], .2, A[i][1])], 'wall') for i in range(n)]
    B_ = [(cx + (R + .13) * math.cos(math.pi * i / n), zc + (R + .13) * math.sin(math.pi * i / n)) for i in range(n + 1)]; [b.poly([(A[i][0], -.05, A[i][1]), (B_[i][0], -.05, B_[i][1]), (B_[i + 1][0], -.05, B_[i + 1][1]), (A[i + 1][0], -.05, A[i + 1][1])], 'white') for i in range(n)]
    [b.box((x, -.05, z0), (x + .13, 0, zc), 'white') for x in (x1 - .13, x2)]; b.pane(x1, z0, cx, zc, .12, 'white'); b.pane(cx, z0, x2, zc, .12, 'white'); b.pane(x1, zc, x2, zc + R, .13, 'white'); b.curtain(x1, x2, z0, zc + R, .4, 'cur1'); b.sill(x1 - .1, x2 + .1, z0, 'white')
def m2(b): b.wall([(1.15, 0, 2.05, H)], 'grey', .2, rev='grey'); b.room(m='roomd'); [b.pane(1.15, i * H / 3, 2.05, (i + 1) * H / 3, .12, 'blackfr', 'glassb') for i in range(3)]
def m3(b): b.wall((), 'stone')
def m4(b): b.wall(); b.box((0, -.03, 2.86), (W, 0, 3.0), 'trim')
KIT = [h0, h1, h2, h3, h4, h5, h6, h7, s0, s1, s2, s3, s4, s5, s6, s7, f0, f1, f2, f3, f4, f5, f6, f7, o0, o1, o2, o3, o4, p0, p1, p2, c0, c1, c2, c3, c4, b0, b1, b2, b3, b4, d0, d1, d2, d3, u0, u1, u2, u3, u4, m0, m1, m2, m3, m4]
GROUND = {h0, h1, h2, h3, h4, h5, h6, h7, s0, s1, s2, s3, s4, s5, s6, s7, f6, f7, o3, o4, p2, c3, c4, b3, b4, d0, d1, d2, d3, u4}; BARE = {c0: 0, c1: 0, c2: 0}
SIGNS = [('IDUKA', (.03, .13, .36), (1, 1, 1)), ('RESITORA', (.45, .035, .03), (1, .92, .7)), ('FARUMASI', (.82, .84, .82), (.02, .30, .09)), ('KOGOSHA', (.05, .05, .055), (1, .75, .15)), ('IDUKA', (.62, .36, .03), (.05, .04, .04)), ('RESITORA', (.05, .22, .10), (1, 1, .92)), ('GARAGE', (.80, .79, .74), (.30, .04, .03)), ('UBUBIKO', (.10, .24, .42), (1, 1, 1))]
def shoot(sc, name, rx, ry, w, x, z, spp, asp=1):
    c = bpy.data.cameras.new('c'); c.type = 'ORTHO'; c.ortho_scale = w; o = bpy.data.objects.new('c', c); o.location = (x, -30, z); o.rotation_euler = (math.pi / 2, 0, 0); c.clip_end = 100; sc.collection.objects.link(o); sc.camera = o; sc.render.resolution_x, sc.render.resolution_y = rx, ry; sc.render.pixel_aspect_x = asp; sc.render.pixel_aspect_y = 1
    def go(tag, n): sc.cycles.samples = n; sc.render.filepath = os.path.join(DIR, f'{name}{tag}.exr'); bpy.ops.render.render(write_still=True)
    sc.cycles.use_denoising = True; go('', spp); sc.cycles.use_denoising = False
    for m, cls in MATS.values():
        t = m.node_tree; o = next(q for q in t.nodes if q.type == 'OUTPUT_MATERIAL'); e = t.nodes.new('ShaderNodeEmission'); e.inputs[0].default_value = ((1, 0, 0, 1) if cls == 1 else (0, 1, 0, 1) if cls == 2 else (0, 0, 1, 1) if cls == 3 else (0, 0, 0, 1)); t.links.new(e.outputs[0], o.inputs[0])
    [bpy.data.objects.remove(q) for q in list(bpy.data.objects) if q.type == 'LIGHT']; go('m', 8)
def render(i0, i1):
    for i in range(i0, i1):
        sc = reset(); full = N / (N - 2 * PAD)
        if i >= len(KIT): return
        f = KIT[i]; random.seed(i); b = Bay(); f(b); gnd = f in GROUND
        for dx in (-1, 0, 1):
            b.make('bay', dx * W, 0)
            if not gnd: b.make('bay', dx * W, H); b.make('bay', dx * W, -H)
            else: q = Bay(); q.wall(m='wall' if f not in (b3, b4) else 'brick'); (q.make('up%d' % dx, dx * W, H) if i > 7 else 0); g = Bay(); g.box((0, -.02, -1), (W, .3, 0), 'slab'); g.make('dn%d' % dx, dx * W, 0)
        sc.render.resolution_percentage = 100; X = 2 * N; shoot(sc, f'{i:02d}', X, X, W * full, W / 2, H / 2, SPP, W / H)
        print('cell', i, f.__name__, flush=True)
def load(name):
    im = bpy.data.images.load(os.path.join(DIR, name)); w, h = im.size; a = np.empty(w * h * 4, 'f4'); im.pixels.foreach_get(a); a = a.reshape(h, w, 4)[::-1, :, :3].copy(); bpy.data.images.remove(im); return a
def weather(q, k, b, i, still=()):
    """what rain does to a wall, added to the finished picture: dirty runs below every sill and below the upper edge. Only where the mask says wall (or brick), never on glass"""
    r = np.random.default_rng(i * 7 + 3); px = (N - 2 * PAD) / W; X = (np.arange(N) - PAD + .5) / px; Z = (N - PAD - np.arange(N) - .5) / ((N - 2 * PAD) / H); D = np.zeros((N, N), 'f4'); XX, ZZ = np.meshgrid(X, Z)
    def run(x, z, w, l, a): t = (z - ZZ) / l; w_ = w * (1 - .45 * np.clip(t, 0, 1)); np.maximum(D, a * np.clip(1 - np.abs(XX - x - .012 * np.sin(ZZ * 7 + x * 9)) / w_, 0, 1) * np.clip(1 - t, 0, 1) ** 1.3 * (t > 0) * np.clip(t * 30, 0, 1), out=D)
    for x1, x2, z in getattr(b, 'wet', []):
        for x in (x1 + .03, x2 - .03): run(x, z, r.uniform(.05, .08), r.uniform(.45, .85), .42)
        for _ in range(max(2, int((x2 - x1) * 3))): run(r.uniform(x1, x2), z, r.uniform(.025, .07), r.uniform(.18, .6), r.uniform(.14, .34))
    for _ in range(11): run(r.uniform(.12, W - .12), H - .02, r.uniform(.03, .10), r.uniform(.25, 1.1), r.uniform(.08, .22))
    m = np.clip(k[..., :1] * 1.2, 0, 1)
    if any(n.name.startswith('brick') for n in b.m):       # burnt clay is browner and duller than it comes out of the lamp light
        c = np.clip((q[..., :1] / np.maximum(q[..., 2:3], .01) - 1.8) / 1.2, 0, 1) * (1 - np.clip(k.sum(-1, keepdims=True), 0, 1)); g = q.mean(-1, keepdims=True); q = q * (1 - c) + c * (g + (q - g) * .72) * np.array([1.0, 1.0, .94], 'f4') * .95; m = np.maximum(m, c * .6)
    return q * (1 - m * D[..., None] * np.array([.80, .92, 1.0], 'f4'))
def signs():
    for i, (t, bg, fg) in enumerate(SIGNS):
        sc = reset(); b = Bay(False); mat('sg', bg, 'metal'); mat('sf', fg); global M; M0 = M; M = lambda n: MATS[n][0] if n in MATS else M0(n); b.box((-1.98, -.05, -.48), (1.98, .05, .48), 'sg'); [b.box(*q, 'steel') for q in (((-2.2, -.09, .46), (2.2, .1, .6)), ((-2.2, -.09, -.6), (2.2, .1, -.46)), ((-2.2, -.088, -.46), (-1.96, .1, .46)), ((1.96, -.088, -.46), (2.2, .1, .46)))]
        if not t: b.box((-1.7, -.06, -.28), (-1.2, -.05, .28), 'steel'); [b.box((-1.0, -.06, z), (1.6 - z, -.05, z + .07), 'steel') for z in (.12, -.06, -.24)]
        b.make('sign')
        if t: c = bpy.data.curves.new('t', 'FONT'); c.body = t; c.align_x = 'CENTER'; c.align_y = 'CENTER'; c.size = .80; c.extrude = .02; c.materials.append(MATS['sf'][0]); o = bpy.data.objects.new('t', c); sc.collection.objects.link(o); bpy.context.view_layer.update(); o.rotation_euler = (math.pi / 2, 0, 0); o.location = (0, -.08, -.01); o.scale = (min(1.15, 3.5 / o.dimensions.x),) + (1, 1)
        M = M0; shoot(sc, f's{i}', 1024, 256, 4.0, 0, 0, SPP // 2)
def ref():
    sc = reset(); mat('cal', (.8, .8, .8)); global M; M0 = M; M = lambda n: MATS['cal'][0]; b = Bay(); b.poly([(-9, 0, -9), (9, 0, -9), (9, 0, 9), (-9, 0, 9)], 'cal'); b.make('r'); M = M0; shoot(sc, 'ref', 32, 32, 2, 0, 0, 256)
def sheet():
    r = load('ref.exr')[8:24, 8:24].mean((0, 1)) / .8; A = np.zeros((2048, 2048, 3), 'f4'); K = np.zeros_like(A); half = lambda a: (a[::2, ::2] + a[1::2, ::2] + a[::2, 1::2] + a[1::2, 1::2]) / 4
    for i in range(len(KIT)):
        y, x = i // 8 * N, i % 8 * N; q = lambda a: half(a); reset(); b = Bay(); random.seed(i); KIT[i](b); k = q(load(f'{i:02d}m.exr')); A[y:y + N, x:x + N] = weather(q(load(f'{i:02d}.exr') / r), k, b, i); K[y:y + N, x:x + N] = k
    for i in range(8): y, x = 7 * N + i // 4 * 128, i % 4 * 512; A[y:y + 128, x:x + 512] = half(load(f's{i}.exr') / r)
    A = np.sqrt(np.clip(A, 0, 1)); s = A - blur(A, .8); save('facades.webp', A + s * .5, 88); k = Image.fromarray((np.clip(K, 0, 1) * 255).astype('uint8')).resize((1024, 1024), Image.BOX); save('facades-mask.webp', k, 82)
if __name__ == '__main__':
    a = sys.argv[1:] or ['render']
    if a[0] == 'render': i0, i1 = (int(a[1]), int(a[2])) if len(a) > 2 else (0, len(KIT)); (ref(), signs()) if i0 == 0 else 0; render(i0, i1)
    if a[0] == 'sheet': sheet()
    if a[0] == 'signs': ref(); signs()
