"""Things along the streets of the Kigali drive, modelled in Blender: utility poles, stall with parasol, kiosk, bench, bin, bus shelter,
guard rail, canopy and pumps of a fuel station, and parked cars of no make. Low in triangles; the light under and between the
parts (ambient occlusion) is worked out here by ray casting and kept in the colours of the corners.
    python world_street.py          writes street.bin (read by yards.js) and, for looking, $WORLD_TMP/street.blend and street.png
street.bin: 4 bytes length of the head, head (JSON: name -> [first corner, corners, first index, indices]), padding to 4, corners of 16 bytes
(x y z in 2 mm as int16, material uint8, paint uint8, normal 3 x int8, 0, colour 3 x uint8, 0), then indices (uint16, counted from the first corner of the piece).
Axes in the file: x along, y up, z to the right. Materials as in ground3d.js: 0 matt, 1 paint, 3 metal, 8 concrete, 9 plastic, 23 iron sheet."""
import bpy, bmesh, json, math, os, random, struct, sys, numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree
from world_common import OUT, TMP
hexc = lambda h: tuple(int(h[i:i + 2], 16) / 255 for i in (1, 3, 5))
C = {k: (hexc(h), m, p) for k, (h, m, p) in {'paint': ('#ffffff', 1, 1), 'glass': ('#1b242c', 1, 0), 'black': ('#202226', 9, 0), 'tyre': ('#1c1d1f', 0, 0), 'hub': ('#a9adb2', 3, 0), 'lamp': ('#e9edf0', 1, 0), 'red': ('#9c1a1c', 1, 0), 'amber': ('#c97a1e', 1, 0), 'plate': ('#e6c13a', 0, 0), 'platew': ('#ecece6', 0, 0),
     'conc': ('#b6b1a6', 8, 0), 'conc2': ('#a29c90', 8, 0), 'wood': ('#6d5138', 0, 0), 'wood2': ('#8a6a48', 0, 0), 'steel': ('#9da2a6', 3, 0), 'dark': ('#3b3f43', 9, 0), 'ins': ('#5a3a2c', 9, 0), 'green': ('#2f6a45', 9, 0), 'yellow': ('#e4b322', 0, 0), 'yellow2': ('#f0cf5c', 0, 0), 'tin': ('#7e9098', 23, 0), 'blue': ('#2f5f92', 9, 0), 'white': ('#e9e8e2', 0, 0), 'cloth': ('#b9b4a5', 0, 0),
     'tom': ('#b8321f', 9, 0), 'ban': ('#8fa53a', 9, 0), 'org': ('#d9811f', 9, 0), 'avo': ('#3f5a2a', 9, 0), 'sack': ('#d5cbb0', 0, 0), 'light': ('#fff3cf', 1, 0), 'orange': ('#d8662a', 9, 0)}.items()}
PARTS = {}
class P:
    def __init__(s, name): s.name = name; s.bm = bmesh.new(); s.mt = []; PARTS[name] = s
    def _m(s, fs, m, sm=False):
        if m not in s.mt: s.mt.append(m)
        for f in fs: f.material_index = s.mt.index(m); f.smooth = sm
    def poly(s, p, m, sm=False): v = [s.bm.verts.new(q) for q in p]; f = s.bm.faces.new(v); s._m([f], m, sm); return f
    def box(s, a, b, m, bev=0, bottom=True):
        x1, y1, z1 = a; x2, y2, z2 = b; V = [s.bm.verts.new(q) for q in ((x1, y1, z1), (x2, y1, z1), (x2, y2, z1), (x1, y2, z1), (x1, y1, z2), (x2, y1, z2), (x2, y2, z2), (x1, y2, z2))]
        fs = [s.bm.faces.new([V[i] for i in q]) for q in ((4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)) + (((3, 2, 1, 0),) if bottom else ())]; s._m(fs, m)
        if bev: r = bmesh.ops.bevel(s.bm, geom=list({e for f in fs for e in f.edges}), offset=bev, segments=1, affect='EDGES'); s._m(r['faces'], m, True)
        return s
    def tube(s, a, b, r1, r2, n, m, cap=True, sm=True):
        a, b = Vector(a), Vector(b); d = (b - a).normalized(); u = d.orthogonal().normalized(); w = d.cross(u); A, B = [], []
        for i in range(n): t = i / n * 2 * math.pi; o = u * math.cos(t) + w * math.sin(t); A.append(s.bm.verts.new(a + o * r1)); B.append(s.bm.verts.new(b + o * r2))
        s._m([s.bm.faces.new((A[i], A[(i + 1) % n], B[(i + 1) % n], B[i])) for i in range(n)], m, sm)
        if cap: s._m([s.bm.faces.new(B)] , m)
        return s
def car(name, L, wd, belt, roof, cab, hood, trunk, bed=0, cl=.24):
    """cab: x of the foot of the rear window, the rear and the front end of the roof, the foot of the windscreen; x counts from the rear"""
    p = P(name); w = wd / 2; X = [0, .10, .32, L * .20, L * .40, L * .62, L - .78, L - .25, L - .06, L]; zt = lambda x: trunk + (belt - trunk) * min(1, max(0, (x - .1) / .4)) if x < cab[0] else belt if x < cab[3] else belt + (hood - belt) * min(1, (x - cab[3]) / max(.3, L - .3 - cab[3])); rows = []
    for x in X:
        e = min(x, L - x); k = .86 if e < .02 else .95 if e < .15 else 1; lo = cl + (.16 if e < .02 else .05 if e < .15 else 0); top = zt(x) - (.13 if e < .02 else .04 if e < .15 else 0)
        rows.append([p.bm.verts.new((x, y, z)) for y, z in ((w * .88 * k, lo), (w * k, lo + .14), (w * k, (lo + top) / 2 + .1), (w * .975 * k, top - .07), (w * .86 * k, top), (-w * .86 * k, top), (-w * .975 * k, top - .07), (-w * k, (lo + top) / 2 + .1), (-w * k, lo + .14), (-w * .88 * k, lo))])
    for i in range(len(X) - 1): p._m([p.bm.faces.new((rows[i][j], rows[i + 1][j], rows[i + 1][j + 1], rows[i][j + 1])) for j in range(9)], 'paint', True)
    for r, q in ((rows[0], 1), (rows[-1], -1)): p._m([p.bm.faces.new(r[::q])], 'paint')
    a, b, c, d = cab; wb, wt = w * .86, w * .70; B = [(a, belt - .02), (b, roof - .05), (b + .18, roof), (c - .15, roof), (c, roof - .05), (d, belt - .02)]; W_ = [wb, wt * 1.03, wt * .95, wt * .95, wt * 1.03, wb]
    Lf = [p.bm.verts.new((x, y, z)) for (x, z), y in zip(B, W_)]; Rt = [p.bm.verts.new((x, -y, z)) for (x, z), y in zip(B, W_)]; p._m([p.bm.faces.new((Lf[i], Lf[i + 1], Rt[i + 1], Rt[i])) for i in range(5)], 'paint', True); p._m([p.bm.faces.new(Lf[::-1]), p.bm.faces.new(Rt)], 'paint')
    # the glass lies 1 cm before the pillars
    def on(sd, x, h): t = (h - belt) / (roof - .05 - belt); return (x, sd * (wb + (wt * 1.03 - wb) * t + .012), h)
    z1, z2 = belt + .05, roof - .11; xa = lambda h: a + (b - a) * (h - belt) / (roof - .05 - belt); xd = lambda h: d + (c - d) * (h - belt) / (roof - .05 - belt); mid = (b + c) / 2 - .12
    for sd in (1, -1):
        for q in ([(xa(z1) + .16, z1), (mid - .05, z1), (mid - .05, z2), (xa(z2) + .13, z2)], [(mid + .05, z1), (xd(z1) - .22, z1), (xd(z2) - .13, z2), (mid + .05, z2)]): p.poly([on(sd, *e) for e in (q[::-1] if sd > 0 else q)], 'glass')
        for x in (L * .215, L * .80): p.tube((x, sd * (w - .20), .33), (x, sd * (w + .012), .33), .325, .315, 9, 'tyre', False); p.poly([(x + .20 * math.cos(t), sd * (w + .02), .33 + .20 * math.sin(t)) for t in [-sd * i * math.pi / 4 for i in range(8)]], 'hub'); p.poly([(x + .39 * math.cos(t), sd * (w + .004), .33 + .39 * math.sin(t)) for t in [-sd * (i * math.pi / 7 - .12 * (3.5 - i) / 3.5) for i in range(8)][::1]] if sd < 0 else [(x + .39 * math.cos(t), sd * (w + .004), .33 + .39 * math.sin(t)) for t in [i * math.pi / 7 for i in range(8)][::-1]], 'black')
        p.box((L * .60 - .05, min(sd * (w - .02), sd * (w + .15)), belt - .02), (L * .60 + .07, max(sd * (w - .02), sd * (w + .15)), belt + .12), 'paint', 0, True); p.box((L * .33, min(sd * w, sd * (w + .012)), belt - .16), (L * .33 + .16, max(sd * w, sd * (w + .012)), belt - .13), 'black')
        y = sorted((sd * w * .52, sd * w * .90)); p.box((L - .16, y[0], hood - .30), (L - .015, y[1], hood - .15), 'lamp'); y = sorted((sd * w * .60, sd * w * .93)); p.box((.01, y[0], trunk - .33), (.10, y[1], trunk - .13), 'red')
    def slant(x1, h1, y1, x2, h2, y2, o): p.poly([(x1 + o, y1, h1), (x2 + o, y2, h2), (x2 + o, -y2, h2), (x1 + o, -y1, h1)][::1 if o < 0 else -1], 'glass')
    n = lambda q, z: q(z); slant(xa(z1), z1 + .02, wb * .86, xa(z2 + .03), z2 + .04, wt * .9, -.016); slant(xd(z1), z1 + .02, wb * .88, xd(z2 + .03), z2 + .04, wt * .92, .016)
    p.box((L - .10, -w * .84, cl + .04), (L + .02, w * .84, cl + .25), 'black'); p.box((-.02, -w * .84, cl + .04), (.10, w * .84, cl + .22), 'black'); p.box((L - .03, -w * .45, hood - .28), (L + .005, w * .45, hood - .16), 'black'); p.box((-.035, -.26, cl + .30), (.01, .26, cl + .42), 'plate'); p.box((L + .01, -.26, cl + .09), (L + .03, .26, cl + .21), 'platew'); p.box((.3, -w * .86, .20), (L - .3, w * .86, cl + .06), 'tyre')
    if bed: p.poly([(.14, -w * .78, belt + .012), (a - .08, -w * .78, belt + .012), (a - .08, w * .78, belt + .012), (.14, w * .78, belt + .012)], 'black')
car('car1', 4.35, 1.72, .92, 1.45, (.35, 1.0, 2.35, 3.15), .86, .92)
car('car2', 4.55, 1.70, .90, 1.42, (.72, 1.25, 2.55, 3.35), .84, .93)
car('car3', 4.65, 1.84, 1.10, 1.78, (.10, .32, 2.75, 3.45), 1.06, 1.08, 0, .32)
car('car4', 5.20, 1.82, 1.08, 1.74, (1.95, 2.10, 3.25, 3.95), 1.05, 1.06, 1, .36)
car('car5', 4.70, 1.70, 1.05, 1.96, (.05, .18, 3.60, 4.30), .96, 1.04, 0, .24)
def pole(name, conc):
    p = P(name); h = 8.6 if conc else 7.8
    if conc:
        V = []; [V.append([p.bm.verts.new((sx * a, sy * b, z)) for sx, sy in ((1, 1), (-1, 1), (-1, -1), (1, -1))]) for z, a, b in ((-.5, .15, .11), (h, .085, .07))]; p._m([p.bm.faces.new((V[0][i], V[0][(i + 1) % 4], V[1][(i + 1) % 4], V[1][i])) for i in range(4)] + [p.bm.faces.new(V[1])], 'conc2')
        [p.box((-.08, .098 - .006 * k, 1.6 + k * 1.2), (.08, .112 - .006 * k, 2.3 + k * 1.2), 'dark', 0, False) for k in range(1)]
    else: p.tube((0, 0, -.5), (0, 0, h), .135, .095, 6, 'wood', False)
    p.box((-.05, -.95, h - .42), (.05, .95, h - .32), 'steel' if conc else 'wood'); [p.tube((0, y, h - .32), (0, y, h - .16), .045, .03, 3, 'ins', False) for y in (-.85, -.35, .35, .85)]; p.tube((0, -.7, h - .37), (0, 0, h - .95), .02, .02, 3, 'steel', False); p.tube((0, .7, h - .37), (0, 0, h - .95), .02, .02, 3, 'steel', False); p.box((-.2, .09, h - 1.9), (.2, .26, h - 1.45), 'dark') if conc else 0
pole('pole1', 1); pole('pole2', 0)
p = P('trafo'); p.box((-.42, .16, 5.2), (.42, .85, 6.15), 'steel', .05); [p.box((-.5, .24 + i * .11, 5.3), (-.42, .27 + i * .11, 6.0), 'dark') for i in range(5)]; [p.box((.42, .24 + i * .11, 5.3), (.5, .27 + i * .11, 6.0), 'dark') for i in range(5)]; [p.tube((x, .5, 6.15), (x, .5, 6.45), .05, .03, 6, 'ins') for x in (-.25, 0, .25)]; p.box((-.3, -.1, 5.1), (.3, .85, 5.2), 'steel')
p = P('bench'); [p.box((x - .06, -.24, 0), (x + .06, .22, .42), 'conc', .02) for x in (-.72, .72)]; [p.box((-.92, -.22 + i * .15, .42), (.92, -.10 + i * .15, .47), 'wood2') for i in range(3)]; [p.box((-.92, .24 + i * .02, .60 + i * .17), (.92, .28 + i * .02, .72 + i * .17), 'wood2') for i in range(2)]; [p.box((x - .03, .20, .40), (x + .03, .25, .92), 'dark') for x in (-.72, .72)]
p = P('bin'); [p.tube((x, 0, 0), (x, 0, 1.0), .025, .025, 5, 'dark') for x in (-.24, .24)]; p.tube((0, 0, .28), (0, 0, .86), .17, .20, 9, 'green', False); p.tube((0, 0, .86), (0, 0, .92), .215, .215, 9, 'dark')
p = P('stall'); n = 8; R = 1.35; z0 = 2.05; p.tube((0, 0, 0), (0, 0, 2.6), .022, .022, 5, 'steel')
for i in range(n):
    a, b = i / n * 2 * math.pi, (i + 1) / n * 2 * math.pi; A, B = (R * math.cos(a), R * math.sin(a)), (R * math.cos(b), R * math.sin(b)); m = 'yellow' if i % 2 else 'yellow2'; p.poly([(*A, z0), (*B, z0), (0, 0, 2.52)], m); p.poly([(*A, z0 - .14), (*B, z0 - .14), (*B, z0), (*A, z0)], m)
p.box((-.75, -.45, .66), (.75, .35, .71), 'wood2'); [p.box((x - .03, y - .03, 0), (x + .03, y + .03, .66), 'wood') for x in (-.68, .68) for y in (-.38, .28)]; r = random.Random(4)
for k, m in enumerate(('tom', 'avo', 'org', 'ban')):
    x = -.56 + k * .37; p.box((x - .16, -.38, .71), (x + .16, .22, .78), 'wood')
    for i in range(3): p.tube((x + r.uniform(-.05, .05), -.24 + i * .19, .76), (x, -.24 + i * .19, .90), .13, .045, 6, m)
p.tube((.95, .1, 0), (.95, .1, .42), .15, .17, 7, 'blue'); p.tube((-1.05, 0, 0), (-1.05, 0, .55), .22, .16, 7, 'sack')
p = P('kiosk'); p.box((-1.15, -.75, .12), (1.15, .75, 2.25), 'green', .02); p.box((-1.0, -.78, 1.05), (1.0, -.74, 1.95), 'black'); p.box((-1.1, -1.05, .98), (1.1, -.75, 1.04), 'wood2'); p.poly([(-1.35, -1.45, 2.22), (1.35, -1.45, 2.22), (1.35, .95, 2.48), (-1.35, .95, 2.48)], 'tin'); p.poly([(-1.35, .95, 2.45), (1.35, .95, 2.45), (1.35, -1.45, 2.19), (-1.35, -1.45, 2.19)], 'dark'); p.box((-1.2, -.8, 0), (1.2, .8, .12), 'conc'); [p.box((-.9 + i * .30, -.80, 1.06), (-.72 + i * .30, -.775, 1.30 + .08 * (i % 3)), ('tom', 'white', 'org', 'blue', 'yellow', 'ban')[i % 6]) for i in range(6)]
p = P('shelter'); [p.tube((x, .65, 0), (x, .65, 2.5), .05, .05, 6, 'steel') for x in (-1.9, 0, 1.9)]; [p.poly(q, 'tin') for q in ([(-2.2, -.75, 2.42), (2.2, -.75, 2.42), (2.2, .1, 2.62), (-2.2, .1, 2.62)], [(-2.2, .1, 2.62), (2.2, .1, 2.62), (2.2, .95, 2.55), (-2.2, .95, 2.55)], [(-2.2, .95, 2.50), (2.2, .95, 2.50), (2.2, .1, 2.57), (-2.2, .1, 2.57)], [(-2.2, .1, 2.57), (2.2, .1, 2.57), (2.2, -.75, 2.37), (-2.2, -.75, 2.37)])]; p.box((-2.2, -.79, 2.32), (2.2, -.74, 2.46), 'blue'); p.box((-1.7, .28, .43), (1.7, .62, .48), 'steel'); [p.box((x - .03, .55, .2), (x + .03, .62, .45), 'steel') for x in (-1.6, 0, 1.6)]; [p.box((x1, .66, 1.0), (x2, .68, 2.2), 'glass') for x1, x2 in ((-1.82, -.08), (.08, 1.82))]; p.box((-2.2, -.7, 0), (2.2, .9, .06), 'conc')
p = P('rail'); [p.box((x - .05, .04, -.3), (x + .05, .16, .74), 'steel') for x in (-1, 1)]; PR = [(.0, .42), (-.07, .47), (-.07, .53), (0, .57), (0, .59), (-.07, .63), (-.07, .69), (0, .74)]; [p.poly([(-2, y1, z1), (2, y1, z1), (2, y2, z2), (-2, y2, z2)], 'steel') for (y1, z1), (y2, z2) in zip(PR, PR[1:])]; p.poly([(2, .03, .42), (-2, .03, .42), (-2, .03, .74), (2, .03, .74)], 'steel')
p = P('fuel'); [p.box((x - .2, -.2, 0), (x + .2, .2, 4.4), 'white', .03) for x in (-3, 3)]; p.box((-5.5, -3.4, 4.4), (5.5, 3.4, 5.1), 'white', .06); [p.box(a, b, 'orange') for a, b in (((-5.53, -3.43, 4.52), (5.53, -3.38, 4.80)), ((-5.53, 3.38, 4.52), (5.53, 3.43, 4.80)), ((-5.53, -3.4, 4.52), (-5.48, 3.4, 4.80)), ((5.48, -3.4, 4.52), (5.53, 3.4, 4.80)))]; [p.box((x - 1.3, -.55, 0), (x + 1.3, .55, .18), 'conc', .04) for x in (-3, 3)]
for x in (-3.8, 3.8): p.box((x - .35, -.25, .18), (x + .35, .25, 1.65), 'white', .03); p.box((x - .30, -.27, 1.05), (x + .30, .27, 1.50), 'black'); p.box((x - .36, -.26, 1.65), (x + .36, .26, 1.88), 'orange'); [p.tube((x + .37, y, 1.3), (x + .48, y, .55), .02, .02, 4, 'black') for y in (-.12, .12)]
[p.box((x - .5, y - .3, 4.36), (x + .5, y + .3, 4.40), 'light') for x in (-1.6, 1.6) for y in (-1.8, 1.8)]
def out():
    bpy.ops.wm.read_factory_settings(use_empty=True); head, vb, ib, nv, ni = {}, [], [], 0, 0; rnd = np.random.default_rng(1); D = rnd.normal(size=(72, 3)); D /= np.linalg.norm(D, axis=1)[:, None]; D = [Vector(d) for d in D]; tot = 0; px = 0
    for name, p in PARTS.items():
        bm = p.bm; bm.normal_update(); me = bpy.data.meshes.new(name); bm.to_mesh(me); tree = BVHTree.FromBMesh(bm); o = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(o); o.location = (px, 0, 0); px += 6
        for k in p.mt: m = bpy.data.materials.get(k) or bpy.data.materials.new(k); m.diffuse_color = (*[c * c for c in C[k][0]], 1); me.materials.append(m)
        me.calc_loop_triangles(); idx, V, I = {}, [], []; car_ = name.startswith('car')
        ao = {}
        def shade(co, n):
            k = tuple(round(c, 3) for c in (*co, *n))
            if k in ao: return ao[k]
            hit = w = 0; s = Vector(co) + Vector(n) * .012
            for d in D:
                c = d.dot(n)
                if c < 0: d = -d; c = -c
                w += c
                if (d.z < -.01 and s.z / -d.z < 1.5 and s.z > -.05) or tree.ray_cast(s, d, 1.5)[0]: hit += c
            ao[k] = r = 1 - .75 * hit / w; return r
        for t in me.loop_triangles:
            mt = p.mt[t.material_index]; col, mat, paint = C[mt]; f = me.polygons[t.polygon_index]
            for vi in t.vertices:
                n = f.normal.copy()
                if f.use_smooth:   # soft where the faces meet at less than 40 degrees
                    a = Vector()
                    for g in bm_faces(bm, vi):
                        if g.smooth and g.normal.dot(f.normal) > .76: a += g.normal * g.calc_area()
                    n = a.normalized() if a.length else n
                co = me.vertices[vi].co; k = (vi, mat, col, tuple(round(c, 2) for c in n))
                if k not in idx: s = math.sqrt(shade(co, n)); idx[k] = len(V); V.append(struct.pack('<hhhBBbbbBBBBB', round(co.x * 500), round(co.z * 500), round(-co.y * 500), mat, paint, round(n.x * 127), round(n.z * 127), round(-n.y * 127), 0, *[round(c * s * 255) for c in col], 0))
                I.append(idx[k])
        head[name] = [nv, len(V), ni, len(I)]; vb += V; ib += I; nv += len(V); ni += len(I); print(name, len(I) // 3, 'triangles', len(V), 'corners')
    h = json.dumps(head, separators=(',', ':')).encode(); h += b' ' * (-len(h) % 4); q = os.path.join(OUT, 'street.bin'); open(q, 'wb').write(struct.pack('<I', len(h)) + h + b''.join(vb) + struct.pack(f'<{len(ib)}H', *ib)); print('street.bin', os.path.getsize(q), 'bytes', ni // 3, 'triangles')
    try: bpy.ops.wm.save_as_mainfile(filepath=os.path.join(TMP, 'street.blend'))
    except Exception as e: print(e)
def bm_faces(bm, vi): bm.verts.ensure_lookup_table(); return bm.verts[vi].link_faces
if __name__ == '__main__': out()
