"""Police vehicles and the camera on a pole: models/police-moto.glb, models/police-kit.glb, models/police-marks.webp, world/watch.glb.

    python vehicles_police.py [marks] [moto] [kit] [watch] [shots [names ...]]

Needs bpy 4.5, numpy and pillow, as the other scripts here. Without a name everything is built. `kit` reads the finished car.glb and
traffic-far-car.glb, so run it again when one of those changes. `shots` renders the finished files, read back, into /tmp/police-renders/.
No maker's logo, no crest, no number and no telephone number anywhere; material plate_r is the empty plate the game writes on.

PARTS
  police-moto.glb   lod0 + wheel_f + wheel_r, lod1, lod2 (wheels are in the body of lod1 and lod2); riders pas0, pas1, pas2
  police-kit.glb    kit_near over car.glb, kit_far over traffic-far-car.glb: same origin as the car, 2 to 8 mm outside its skin
  watch.glb         watch_near, watch_far: foot of the pole at the origin on the ground, lenses look forward

POSITIONS, game coordinates [forward, up, right] in metres from the middle of the rear axle, on the ground. No lamp glows by itself: they
are plain lit materials, the game adds the halo.
  MOTORCYCLE (wheelbase 1.52, rear axle forward = 0)
    blue   front left  [1.325, 1.035, -.335]   front right [1.325, 1.035, .335]
           low left    [1.285,  .600, -.300]   low right   [1.285,  .600, .300]
           rear pole   [-.335, 1.475,  .215]   (seen from all sides)
    white  headlamps inner [1.455, .858, -+.118]   outer [1.385, .905, -+.200]
  CAR (wheelbase 2.80, rear axle forward = 0)
    roof   bar, middle [.96, 1.57, 0], 1.16 wide; lenses 1.546 to 1.594 high
           red  on the left  [.96, 1.57, -.484] [.96, 1.57, -.314] [.96, 1.57, -.151]
           blue on the right [.96, 1.57,  .484] [.96, 1.57,  .314] [.96, 1.57,  .151]   white between -.067 and .067
    blue   grille left [3.73, .667, -.253]   right [3.73, .667, .253]
    white  headlamps (of car.glb) inner [3.60, .712, -+.50]   outer [3.47, .722, -+.655]
  CAMERA ON A POLE, from the foot of the pole
    flash panel, middle [.60, 3.155, .105], .124 wide and .136 high, looks forward
    lenses [.60, 3.195, -.075] and [.60, 3.085, -.075]   amber [.60, 3.035, .105]

Work space of this script: x forward, y left, z up."""
import sys, os, json, struct, math
os.environ.setdefault('CARS_WORK', '/tmp/cars-work'); os.environ.setdefault('WORLD_TMP', '/tmp/world-tmp')
from vehicles_lib import *
import vehicles_lib as VL
import vehicles_traffic as T
import vehicles_far as FAR_
import vehicles_moto as M
from vehicles_lib import fix_out
from vehicles_car import fr, on, face_dir, face_to, flipg, Sub
ROOT = os.path.normpath(os.path.join(HERE, '../../..')); WORLD = os.path.join(ROOT, 'amategeko/assets/world')
FONTP = '/usr/share/fonts/opentype/inter/Inter-ExtraBold.otf'; MARKS = 'police-marks.webp'
WHITE, BLUE, GREEN, NAVY, YEL = (.80, .81, .82), (.010, .052, .36), (.17, .50, .035), (.010, .013, .030), (.60, .72, .02)
def lit(n, c, r, m=0, **k): MATS[n] = dict(kind='lit', color=c, rough=r, metal=m, **k)
lit('p_white', WHITE, .20); lit('p_blue', BLUE, .18); lit('p_green', GREEN, .22); lit('p_black', (.014, .015, .017), .30); lit('p_dull', (.020, .021, .023), .62); lit('p_rubber', (.013, .013, .014), .86); lit('p_seat', (.022, .022, .024), .72)
lit('p_grey', (.10, .105, .11), .5); lit('p_engine', (.20, .205, .21), .46, .45); lit('p_silver', (.46, .47, .48), .32, .60); lit('p_alloy', (.25, .255, .265), .34, .55); lit('p_disc', (.34, .345, .35), .28, .75)
lit('p_lamp', (.010, .10, .95), .08); lit('p_lampw', (.20, .42, 1.), .12); lit('p_red', (.80, .012, .010), .08); lit('p_marks', (1., 1., 1.), .20, map=MARKS)
lit('p_navy', NAVY, .88); lit('p_band', YEL, .55); lit('p_glove', (.012, .012, .013), .6); lit('p_boot', (.010, .010, .011), .28); lit('p_skin', (.085, .040, .024), .55); lit('p_shade', (.006, .006, .008), .06); lit('p_dark', (.17, .17, .17), .72)
MATS['p_screen'] = dict(kind='glass', color=(.55, .62, .68), rough=.02, alpha=.13); MATS['p_clear'] = dict(kind='glass', color=(.80, .84, .86), rough=.02, alpha=.06)
lit('p_silver2', (.20, .205, .21), .46, .45); lit('p_far', (.075, .077, .08), .5); lit('p_vest', (.007, .009, .022), .75)
DULL = ('p_vest', 'p_far', 'p_dull', 'p_rubber', 'p_seat', 'p_navy', 'p_glove', 'p_skin', 'p_grey', 'under')

# ---------------------------------------------------------------- the one picture: 1024 x 256, colours as the game reads them (square root of the light)
CELL = dict(wb=(0, 0, 512, 104), bw=(512, 0, 1024, 104), nav=(0, 108, 512, 212), chk=(0, 216, 768, 256), white=(900, 120, 1000, 200))
def marks():
    from PIL import Image, ImageDraw, ImageFont
    k = 4; im = Image.new('RGB', (1024 * k, 256 * k), (0, 0, 0)); d = ImageDraw.Draw(im); px = lambda c: tuple(int(round(255 * math.sqrt(v))) for v in c)
    def word(cell, fg, bg, pad=14):
        x0, y0, x1, y1 = [v * k for v in CELL[cell]]; d.rectangle([x0, y0, x1, y1 + 2 * k], fill=px(bg)); f = ImageFont.truetype(FONTP, 120 * k); L = Image.new('L', (900 * k, 200 * k), 0); e = ImageDraw.Draw(L); x = 20 * k
        for c in 'POLICE': e.text((x, 10 * k), c, font=f, fill=255); x += f.getlength(c) + 5 * k
        L = L.crop(L.getbbox()).resize((x1 - x0 - 2 * pad * k, y1 - y0 - 2 * pad * k), Image.LANCZOS); im.paste(px(fg), (x0 + pad * k, y0 + pad * k), L)
    word('wb', WHITE, BLUE); word('bw', BLUE, WHITE); word('nav', (.78, .79, .80), NAVY)
    x0, y0, x1, y1 = CELL['chk']; d.rectangle([x0 * k, (y0 - 1) * k, x1 * k, y1 * k], fill=px(WHITE)); n = 48; s = 768 / n
    for i in range(n):
        for j in range(3):
            if (i + j) % 2 == 0: d.rectangle([(x0 + i * s) * k, (y0 + j * 40 / 3) * k, (x0 + (i + 1) * s) * k - 1, (y0 + (j + 1) * 40 / 3) * k - 1], fill=px(BLUE))
    d.rectangle([v * k for v in (880, 110, 1023, 255)], fill=px(WHITE)); im = im.resize((1024, 256), Image.LANCZOS); p = os.path.join(OUT, MARKS); im.save(p, quality=82, method=6); print(MARKS, os.path.getsize(p), 'bytes')
def cell_uv(g, cell, O, eu, ev, w, h, flip=False):
    """Places on the picture: O middle of the word, eu reading direction, ev up."""
    x0, y0, x1, y1 = CELL[cell]; q = g.V[g.F] - np.array(O, float); a = (q @ np.array(eu, float)) / w + .5; b = (q @ np.array(ev, float)) / h + .5; a = np.clip(1 - a if flip else a, 0, 1); b = np.clip(b, 0, 1)
    g.uv = np.stack([(x0 + .5 + a * (x1 - x0 - 1)) / 1024, 1 - (y1 - .5 - b * (y1 - y0 - 1)) / 256], -1); g.mat = 'p_marks'; return g
def sided(g, cell, O, eu, ev, w, h):
    """A word on the left part g and once more on the right, both to be read from left to right."""
    r = g.copy().xf(np.diag([1, -1, 1.])); r.uv = None; a = cell_uv(g, cell, O, eu, ev, w, h); q = cell_uv(g.copy(), cell, O, eu, ev, w, h, True).xf(np.diag([1, -1, 1.])); return [a, q]
def halves(l, fw):
    """Both halves; a word across the middle is one word, not two that mirror each other."""
    o = []
    for g in flat(l):
        fm = g.mat == 'fword'
        for q in (g, g.copy().xf(np.diag([1, -1, 1.]))): o.append(cell_uv(q, 'wb', fw[0], fw[1][0], fw[1][1], fw[2], fw[3]) if fm else q)
    return o

def slim_(g, k):
    z = FAR_.thin(g.V[g.F].reshape(-1, 3), np.zeros((len(g.F) * 3, 2)), np.ones(len(g.F) * 3), k, 0, 80); return Geo(z[0], np.arange(len(z[0])).reshape(-1, 3), g.mat, N=z[1].reshape(-1, 3, 3))
def reduce(gr, want, small=0., hold=('p_marks', 'p_band')):
    """All parts of one node as one mesh -> about `want` triangles. Borders between two colours are held, the light and the smooth normals come from the full skin.
    gr {(node, mat): (P, N, U, C)}; small: pieces shorter than this fall away first."""
    ks = list(gr); P = np.concatenate([gr[k][0] for k in ks]); U = np.concatenate([gr[k][2] for k in ks]); C = np.concatenate([gr[k][3] for k in ks]); M_ = np.concatenate([np.full(len(gr[k][0]) // 3, i) for i, k in enumerate(ks)])
    V, inv = np.unique(np.round(P, 4), axis=0, return_inverse=True); F = inv.reshape(-1, 3); ok = (F[:, 0] != F[:, 1]) & (F[:, 1] != F[:, 2]) & (F[:, 0] != F[:, 2]); at = np.arange(len(P)).reshape(-1, 3)
    g = np.arange(len(V))
    while True:
        m = g[F].min(1); h = g.copy(); [np.minimum.at(h, F[:, k], m) for k in range(3)]
        if (h == g).all(): break
        g = h
    lo = np.full((len(V), 3), 1e9); hi = -lo; np.minimum.at(lo, g, V); np.maximum.at(hi, g, V); ok &= np.linalg.norm(hi - lo, axis=1)[g[F[:, 0]]] >= small; F, at, M_ = F[ok], at[ok], M_[ok]
    bm = bmesh.new(); uv = bm.loops.layers.uv.new('u'); vs = [bm.verts.new(v) for v in V]
    for f, a, m in zip(F, at, M_):
        try: q = bm.faces.new([vs[i] for i in f])
        except ValueError: continue
        q.material_index = int(m); q.smooth = True
        for l, i in zip(q.loops, a): l[uv].uv = U[i]
    bmesh.ops.delete(bm, geom=[v for v in bm.verts if not v.link_faces], context='VERTS'); bm.verts.index_update(); free = []
    for v in bm.verts:
        ms = {f.material_index for f in v.link_faces}; held = len(ms) > 1 or any(ks[i][1] in hold for i in ms); free.append(.015 if held else 1.)
    me = bpy.data.meshes.new('r'); bm.to_mesh(me); n0 = len(bm.faces); bm.free(); ob = bpy.data.objects.new('r', me); bpy.context.scene.collection.objects.link(ob); [me.materials.append(bpy.data.materials.new('x')) for _ in ks]; vg = ob.vertex_groups.new(name='w'); [vg.add([i], w, 'REPLACE') for i, w in enumerate(free)]
    md = ob.modifiers.new('d', 'DECIMATE'); md.ratio = min(1, want / n0); md.vertex_group = 'w'; md.vertex_group_factor = 1.; md.use_collapse_triangulate = True; e = ob.evaluated_get(bpy.context.evaluated_depsgraph_get()); q = bpy.data.meshes.new_from_object(e); bpy.data.objects.remove(ob); q.set_sharp_from_angle(angle=rad(45)); q.calc_loop_triangles(); out = {}
    p = np.zeros(len(q.vertices) * 3); q.vertices.foreach_get('co', p); p = p.reshape(-1, 3); u = np.zeros(len(q.loops) * 2); q.uv_layers[0].data.foreach_get('uv', u); u = u.reshape(-1, 2); nl = np.zeros(len(q.loops) * 3); q.corner_normals.foreach_get('vector', nl); nl = nl.reshape(-1, 3); T_ = [(t.material_index, t.loops[:], t.vertices[:]) for t in q.loop_triangles]
    for i, k in enumerate(ks):
        L = [(l, v) for m, l, v in T_ if m == i]
        if not L: continue
        l = np.array([a for a, _ in L]).ravel(); X = p[np.array([v for _, v in L])]; fn = unit(np.cross(X[:, 1] - X[:, 0], X[:, 2] - X[:, 0])); Pq = X.reshape(-1, 3); P0, N0, U0, C0 = gr[k]; tree = BVHTree.FromPolygons(P0.tolist(), np.arange(len(P0)).reshape(-1, 3).tolist()); N = nl[l].copy(); C1 = np.ones(len(l))
        for j, x in enumerate(Pq):
            f_ = fn[j // 3]; best = None
            for co, n_, fi, d in tree.find_nearest_range(x.tolist(), .012) or [tree.find_nearest(x.tolist())]:
                w = bary(np.array(co), *P0[fi * 3:fi * 3 + 3]); nn = w @ N0[fi * 3:fi * 3 + 3]; sc = d - .01 * float(nn @ f_)
                if best is None or sc < best[0]: best = (sc, nn, w @ C0[fi * 3:fi * 3 + 3])
            C1[j] = best[2]
            if best[1] @ f_ > .55: N[j] = best[1]
        out[k] = (Pq, unit(N), u[l], C1)
    return out
# ---------------------------------------------------------------- helpers
def box(c, size, r=.0, seg=2, mat='black', **k):
    """As in vehicles_lib.py; small flat pieces stay without rounding, it would not be seen."""
    return VL.box(c, size, 0 if min(size) < .045 else r, 1, mat, **k)
def cyl(a, b, r, r2=None, seg=8, mat='black', bevel=0, angle=38):
    """Thin dark rods get few sides, and a rounded edge only where it catches light."""
    a, b = np.array(a, float), np.array(b, float); k = min(seg, 12 if r > .025 else 7 if r > .013 else 5)
    if r <= .024 and mat in DULL + ('p_silver',): u, v, w = basis(b - a); R_ = r if r2 is None else r2; return orient(loft([[p + (u * math.cos(t) + v * math.sin(t)) * q for t in np.arange(k) * 2 * math.pi / k] for p, q in ((a, r), (b, R_))], mat, caps=False, angle=60))
    return VL.cyl(a, b, r, r2, k, mat, bevel if r > .025 else 0, angle)
def tube(path, r, seg=8, mat='black', **k):
    m = max(r) if not np.isscalar(r) else r; return VL.tube(path, r, min(seg, 7 if m > .02 else 5 if m > .009 else 4), mat, **k)
def seam(sh, c, z, h):
    """The joint of a lid: a thin dark ribbon round a closed skin, 1.5 mm outside it."""
    q = []
    for a in np.linspace(0, 2 * math.pi, 240, endpoint=False):
        d = V3(math.cos(a), math.sin(a), 0); hit = sh.tree.ray_cast(Vector(V3(c[0], c[1], z) + d * 2), Vector(-d)); q.append((np.array(hit[0]), unit(np.array(hit[1]) * [1, 1, 0])))
    k = [0]                                                                       # as few corners as keep within 1 mm of the skin
    while k[-1] < 239:
        j = k[-1] + 1
        while j < 239:
            A, B = q[k[-1]][0], q[j + 1][0]; e = unit(B - A)
            if max(np.linalg.norm(np.cross(q[i][0] - A, e)) for i in range(k[-1] + 1, j + 1)) > .0010: break
            j += 1
        k.append(j)
    q = [(q[i][0] + q[i][1] * .0022, q[i][1]) for i in k[:-1]]; n = len(q)
    V = [p + V3(0, 0, s * h) for s in (-1, 1) for p, d in q]; g = Geo(V, [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)], 'p_dull', 60); return fix_out(g, (c[0], c[1], z))
def soft(l):
    """Marks the large smooth skins: these may be reduced, the small hard parts not."""
    l = flat([l]); [setattr(g, 'soft', True) for g in l]; return l
def guard(c, r, w, a0, a1, mat, n, drop):
    """Mudguard round a wheel: one curved sheet with turned-down edges and a rounded front end."""
    S_ = []
    for i, a in enumerate(np.linspace(rad(a0), rad(a1), n)): k = (.62, .9)[i] if i < 2 else 1; S_ += [V3(c[0] + (r + d) * math.cos(a), c[1] + y * k * w / 2, c[2] + (r + d) * math.sin(a)) for y, d in ((-1, -drop), (-.95, -.004), (-.55, .008), (0, .012), (.55, .008), (.95, -.004), (1, -drop))]
    g = Geo(S_, [(i * 7 + j, i * 7 + j + 1, i * 7 + j + 8, i * 7 + j + 7) for i in range(n - 1) for j in range(6)], mat, 50); return fix_(g.move(-c[0], 0, -c[2])).move(c[0], 0, c[2])
def hull(rings, low=2, ratio=.6, crease=None, half=True, caps_=True):
    """Closed smooth body from half sections (bottom middle -> side -> top middle), y >= 0; crease {row: weight} runs along the body."""
    V = []; F = []; k = len(rings[0]); m = 2 * k - 2; cr = {}
    for r in rings: V += [tuple(p) for p in r] + [(x, -y, z) for x, y, z in r[k - 2:0:-1]]
    for i in range(len(rings) - 1):
        for a in range(m): b = (a + 1) % m; F.append((i * m + a, i * m + b, (i + 1) * m + b, (i + 1) * m + a))
        for row, w in (crease or {}).items():
            for a in {row, (m - row) % m}: cr[(i * m + a, (i + 1) * m + a)] = w
    F += [tuple(range(m))[::-1], tuple((len(rings) - 1) * m + a for a in range(m))]; V = np.array(V, float)
    a = V[[f[0] for f in F]]; vol = sum(np.dot(V[f[0]], np.cross(V[f[i]], V[f[i + 1]])) for f in F for i in range(1, len(f) - 1))
    if vol < 0: F = [f[::-1] for f in F]
    return Shell(V, F, cr, low=low, high=4, ratio=ratio, half=half)
def S(pts, r=.02, seg=3): return rpoly(side(pts), r, seg)
def panel(sh, tags, push, mat, edge='p_black'):
    """Regions of the skin lifted off as one plate with an edge; each keeps its own colour. tags {tag: material}"""
    m = np.isin(sh.tag, list(tags)); F = sh.F[m]; tg = sh.tag[m]; u, inv = np.unique(F, return_inverse=True); p = Patch(sh, sh.V[u], inv.reshape(-1, 3)); q = p.moved(push=push); o = [q.wall(p, edge, flip=False)]
    for t, mt in tags.items():
        k = tg == t
        if k.any(): o.append(Geo(q.V, q.F[k], mt, N=q.N))
    return o
def orientpatch(g, d): return face_dir(g, d)
def ring_(R, r, x, y, z, seg, mat): return tube([(x + R * math.cos(a), y, z + R * math.sin(a)) for a in np.linspace(0, 2 * math.pi, seg, endpoint=False)], r, 6, mat, closed=True)
def bolt(c, r, h, axis=(0, 1, 0), mat='p_silver', seg=6): c = np.array(c, float); return cyl(c, c + unit(np.array(axis, float)) * h, r, seg=seg, mat=mat)

WB, RF, RR = 1.52, .300, .315
RINGS = [
     [(1.500, 0, .770), (1.502, .050, .772), (1.515, .085, .795), (1.518, .098, .835), (1.502, .088, .880), (1.482, .055, .905), (1.478, 0, .912)],
     [(1.430, 0, .725), (1.432, .115, .728), (1.450, .190, .770), (1.447, .222, .845), (1.415, .208, .930), (1.392, .125, .985), (1.386, 0, .996)],
     [(1.325, 0, .660), (1.327, .155, .665), (1.345, .262, .735), (1.335, .312, .850), (1.305, .300, .970), (1.288, .195, 1.050), (1.280, 0, 1.064)],
     [(1.180, 0, .530), (1.182, .165, .535), (1.205, .288, .650), (1.195, .350, .820), (1.175, .345, .965), (1.165, .245, 1.050), (1.160, 0, 1.050)],
     [(1.030, 0, .455), (1.030, .175, .465), (1.045, .285, .590), (1.030, .338, .785), (1.015, .325, .945), (1.025, .235, 1.030), (1.025, 0, 1.030)],
     [(.880, 0, .460), (.880, .160, .475), (.885, .245, .600), (.875, .278, .775), (.865, .262, .925), (.870, .195, 1.018), (.870, 0, 1.040)],
     [(.730, 0, .500), (.730, .135, .520), (.730, .188, .620), (.720, .208, .770), (.715, .200, .900), (.720, .150, 1.000), (.720, 0, 1.038)],
     [(.580, 0, .560), (.580, .110, .580), (.575, .150, .660), (.570, .165, .760), (.565, .160, .860), (.575, .115, .950), (.580, 0, .985)],
     [(.455, 0, .640), (.455, .080, .650), (.450, .110, .700), (.445, .118, .765), (.445, .112, .820), (.455, .075, .868), (.460, 0, .880)]]
def wheel(R, W, rim, D, front):
    """Cast wheel round the y axis: round tyre, rim, five split spokes, discs."""
    n = (24, 12, 9)[D]; h = W / 2; o = []
    tp = [(rim, h * .66), ((R + rim) / 2, h * .98), (R - .028, h * .92), (R - .009, h * .56), (R, 0)]; tp = tp if D == 0 else [tp[0], tp[2], tp[4]] if D == 1 else [(rim, h * .8), (R, 0)]
    tp = tp + [(r, -y) for r, y in tp[:-1][::-1]]; o.append(fix_(lathe(tp, (0, 0, 0), (0, 1, 0), n, 'p_rubber', 75)))
    if D == 2: return o + [face_dir(lathe([(0, .03 * s_), (rim, h * .7 * s_)], (0, 0, 0), (0, 1, 0), n, 'p_far', 60), (0, s_, 0)) for s_ in (1, -1)]
    rp = [(rim + .006, h * .55), (rim - .008, h * .60), (rim - .017, h * .25), (rim - .017, -h * .25), (rim - .008, -h * .60), (rim + .006, -h * .55)]; rp = rp if D == 0 else [rp[0], rp[5]]
    g = lathe(rp, (0, 0, 0), (0, 1, 0), n, 'p_alloy', 40); o.append(face_to(g, (0, 0, 0)))
    for k in range(5):
        for s in ((-1, 1) if D == 0 else (0,)):
            secs = []
            for t in (0, 1): r = .035 + t * (rim - .047); off = s * (.012 + .030 * t); w = .0115 if D == 0 else .022; y = .030 - .008 * t; secs.append([(r, -y, off - w), (r, y, off - w), (r, y + .004, off), (r, y, off + w), (r, -y, off + w), (r, -y - .004, off)] if D == 0 else [(r, -y, off - w), (r, y, off - w), (r, y, off + w), (r, -y, off + w)])
            o.append(orient(loft(secs, 'p_alloy', caps=False, angle=40)).rot('y', 72 * k))
    o.append(cyl((0, -.05, 0), (0, .05, 0), .046, seg=(12, 5)[D], mat='p_alloy', bevel=.006 if D == 0 else 0))
    if D: return o
    for s in ((1, -1) if front else (1,)):
        y = .066 * s; rr = .160 if front else .138; a = lathe([(rr - .047, 0), (rr, 0)], (0, y, 0), (0, 1, 0), n, 'p_disc', 30); o.append(face_dir(a, (0, s, 0)))
        if D == 0: o += [cyl((0, y - .004, 0), (0, y + .004, 0), .07, seg=10, mat='p_dull')] + [tube([(.06 * math.cos(a), y, .06 * math.sin(a)), ((rr - .04) * math.cos(a), y, (rr - .04) * math.sin(a))], .006, 4, 'p_dull', caps=False) for a in np.arange(5) * math.pi * .4]
    return o
def fix_(g):
    c = g.V[g.F].mean(1); r = c * [1, 0, 1]; s = (g.N.mean(1) * unit(r)).sum(); return flipg(g) if s < 0 else g

# lamps in the space of the model (x ahead, y left, z up)
L_BIKE = dict(front_left=(1.325, .335, 1.035), front_right=(1.325, -.335, 1.035), low_left=(1.285, .300, .600), low_right=(1.285, -.300, .600), rear_pole=(-.335, -.215, 1.475))

def strobe(c, size, D_=(1, .25, 0), mount=None):
    """Oblong LED lamp: black frame, blue glass with brighter points."""
    c = np.array(c, float); d = unit(np.array(D_, float)); u = unit(np.cross((0, 0, 1), d)); v = np.cross(d, u); Mx = np.stack([d, u, v], 1); dx, w, h = size
    o = [box((-.004, 0, 0), (dx, w, h), .010, 1, 'p_black').xf(Mx, c), box((dx * .5, 0, 0), (.016, w - .016, h - .016), .006, 1, 'p_lamp').xf(Mx, c)]
    for k in (-1, 0, 1):
        o.append(plate([(-w * .11, -h * .22), (w * .11, -h * .22), (w * .11, h * .22), (-w * .11, h * .22)], (c + d * (dx * .5 + .0090) + u * k * w * .27, u, v), 0, 'p_lampw'))
    return o

def bike():
    bd = []; st = []; t = lambda p, r, m='p_dull', s=6, n=3: tube(spline(p, n), r, s, m)
    # =============== front fairing and tank: one smooth core, black; the coloured panels are plates a little outside it
    sh = hull(RINGS, 1, 1, {4: .55, 3: .25}); hl = fr((.86, .50, .12))
    # headlamps, seen from the front at a slant
    lamp = rpoly(on(hl, [(1.500, .060, .800, .012), (1.455, .165, .812, .05), (1.360, .262, .880, .02), (1.305, .292, .985, .012), (1.375, .205, .968, .05), (1.462, .078, .892, .02)]), .02, 2)
    sh.knife(hl, lamp, 'headl');
    # white cowl over the lamps and along the shoulder; blue field below the screen
    cowl = S([(1.56, .790), (1.470, .775, .03), (1.360, .800, .05), (1.285, .880, .03), (1.19, .900, .04), (1.045, .905, .03), (.955, .955, .02), (1.00, 1.15, 0), (1.56, 1.15, 0)], .02, 3); sh.knife(SIDE, cowl, 'cowl', only=['paint'])
    inn_ = lambda P_: (lambda c: np.array([inside(P_, (-q_[0], q_[2])) for q_ in c])); sh.retag(inn_(cowl), 'cowl', ['paint']); up = (V3(0, 1, 0), unit(V3(-.62, 0, .78))); pu = lambda l: [(y, float(np.dot(V3(x, 0, z), up[1]))) + tuple(r) for x, y, z, *r in l]
    bl = rpoly(pu([(1.50, -.2, .935), (1.455, .105, .935, .03), (1.345, .250, 1.010, .03), (1.235, .285, 1.030, .03), (1.165, .22, 1.055, .02), (1.165, -.2, 1.055)]), .02, 3); sh.knife(up, bl, 'cblue', only=['cowl'])
    sh.retag(lambda c: (c[:, 1] < .10) & (c[:, 0] > 1.17) & (c[:, 0] < 1.455) & (c[:, 2] > .935), 'cblue', ['cowl'])
    sh.knife(FRONT, rpoly([(-.2, .70, 0), (.050, .70, .01), (.046, .80, .02), (.058, .885, .02), (.030, .925, .02), (-.2, .930, 0)], .01, 2), 'beak', only=['cowl', 'paint'], region=lambda c: c[:, 0] > 1.25)
    O4 = V3(1.325, 0, 1.03); w4, h4 = .300, .066; c4 = float(O4 @ up[1]); sh.knife(up, [(-.2, c4 - h4 / 2), (w4 / 2, c4 - h4 / 2), (w4 / 2, c4 + h4 / 2), (-.2, c4 + h4 / 2)], 'fword', only=['cblue'])
    # the side panel with its blue sweep, green stripe and the word
    sp = S([(1.415, .760, .02), (1.335, .785, .05), (1.255, .862, .04), (1.170, .875, .05), (1.020, .880, .04), (.905, .925, .03), (.735, .915, .03), (.775, .820, .04), (.880, .720, .04), (.955, .600, .04), (1.065, .500, .03), (1.155, .505, .03), (1.215, .610, .05), (1.300, .690, .06)], .03, 4); sh.knife(SIDE, sp, 'side', only=['paint'], region=lambda c: c[:, 1] > .09)
    sw = S([(1.300, .800, .01), (1.170, .852, .05), (1.020, .857, .04), (.905, .900, .02), (.775, .898, .015), (.805, .825, .04), (.905, .715, .03), (1.190, .655, .02), (1.235, .705, .03)], .02, 3); sh.knife(SIDE, sw, 'sblue', only=['side'])
    gr = S([(1.186, .635, .008), (.930, .695, .008), (.985, .590, .012), (1.150, .548, .012)], .01, 2); sh.knife(SIDE, gr, 'green', only=['side'])
    a = rad(-11.); eu = V3(-math.cos(a), 0, -math.sin(a)); ev = V3(math.sin(a) * -1, 0, math.cos(a)); ev = np.cross(eu, V3(0, 1, 0)) * -1; ev = ev if ev[2] > 0 else -ev; wo = V3(1.030, 0, .765); ww, wh = .300, .076
    q = [wo + eu * i * ww / 2 + ev * j * wh / 2 for i, j in ((-1, -1), (1, -1), (1, 1), (-1, 1))]; sh.knife(SIDE, [(-p[0], p[2]) for p in q], 'word', only=['sblue'])
    # tank: white saddle with a blue wing, black knee pads below
    tk = S([(.930, .955, .02), (.935, 1.10, 0), (.40, 1.10, 0), (.40, .840, .01), (.520, .845, .03), (.640, .895, .05), (.780, .940, .03)], .02, 3); sh.knife(SIDE, tk, 'tank', only=['paint'])
    sh.knife(SIDE, S([(.905, .965, .01), (.800, .952, .03), (.640, .910, .04), (.545, .872, .02), (.60, .930, .03), (.700, .985, .04), (.840, 1.000, .03)], .01, 3), 'tblue', only=['tank'])
    sh.retag(inn_(tk), 'tank', ['paint']); g = sh.geo('paint', 'p_dull'); bd += soft(both(g))
    bd += soft(halves(panel(sh, {'cowl': 'p_white', 'cblue': 'p_blue', 'fword': 'fword'}, .010, None, 'p_dull'), fw=(O4, up, w4, h4))); pn = panel(sh, {'side': 'p_white', 'sblue': 'p_blue', 'green': 'p_green', 'word': 'p_marks'}, .016, None, 'p_dull')
    for g in pn: bd += soft(sided(g, 'wb', wo, eu, ev, ww, wh) if g.mat == 'p_marks' else both(g))
    bd += soft(both(panel(sh, {'tank': 'p_white', 'tblue': 'p_blue'}, .007, None, 'p_dull'), sh.geo('beak', 'p_black')))
    # headlamp: bed, two lenses, light bar, clear cover
    p = sh.patch('headl', False); d = unit(V3(.90, .42, 0)); fl = p.moved(d * -.045); bd += both(p.moved(push=.008).geo('p_clear'), p.moved(push=.010).wall(fl, 'p_black', flip=True), fl.geo('p_grey'))
    for (x, y, z), r in (((1.455, .118, .858), .040), ((1.385, .200, .905), .037)):
        P, N = sh.lift(hl, [a_[:2] for a_ in on(hl, [(x, y, z)])]); c = P[0] - d * .026; dr = unit(V3(1, .18, 0)); bd += both(face_dir(lathe([(.014, -.026), (r * .8, -.010), (r, .012), (r + .005, .010)], c, dr, 12, 'chrome', 50), dr), face_dir(lathe([(0, .012), (r * .40, .008), (r * .62, -.012)], c, dr, 10, 'head', 60), dr))
    P, N = sh.lift(hl, [a_[:2] for a_ in on(hl, [(1.478, .080, .822), (1.440, .170, .830), (1.365, .250, .893), (1.318, .283, .962)])]); bd += both(tube(spline([q_ - d * .010 for q_ in P], 2), .0065, 4, 'head'))
    # =============== windscreen: curved sheet, edge, dark foot
    def sc(t, s): b = V3(1.315, 0, 1.030); tp = V3(1.045, 0, 1.448); w = (.262 - .035 * t) * (1 - .34 * max(0, (t - .55) / .45) ** 3.2); y = s * w; back = .17 * (abs(s) ** 2.2) * (1 - .25 * t); dr = -.050 * (abs(s) ** 2.6) * t ** 3; return b + (tp - b) * t + V3(-back + .055 * math.sin(t * math.pi), y, dr + .012 * math.sin(t * math.pi))
    ns, nt = 10, 6; G = [[sc(t_, s_) for s_ in np.linspace(-1, 1, ns + 1)] for t_ in np.linspace(0, 1, nt + 1)]; V = [p_ for r in G for p_ in r]; m = ns + 1
    bd.append(face_dir(Geo(V, [(i * m + j, i * m + j + 1, (i + 1) * m + j + 1, (i + 1) * m + j) for i in range(nt) for j in range(ns)], 'p_screen', 180), (1, 0, .5)))
    edge = [G[i][0] for i in range(1, nt + 1)] + [G[nt][j] for j in range(1, ns)] + [G[i][ns] for i in range(nt, 0, -1)]; bd.append(tube(edge, .0032, 4, 'p_grey')); 
    bd.append(tube([G[0][j] + V3(.004, 0, -.006) for j in range(ns + 1)], .010, 6, 'p_dull'))
    for s in (1, -1): bd.append(tube([G[i][ns if s > 0 else 0] + V3(-.006, -s * .004, 0) for i in (0, 1, 2)], [.016, .013, .010, .004], 6, 'p_dull'))      # the arms that carry the screen
    # cockpit behind it
    bd += [pad((1.115, 0, 1.055), (.20, .40, .075), .03, 'p_dull'), box((1.075, 0, 1.105), (.05, .30, .105), .014, 2, 'p_dull').rot('y', -24, (1.075, 0, 1.105))]
    n = unit(V3(-math.cos(rad(24)), 0, math.sin(rad(24)))); v = V3(n[2], 0, -n[0]); c = V3(1.075, 0, 1.105) + n * .0262; bd += [plate(rpoly([(-.066, -.036), (.066, -.036), (.066, .036), (-.066, .036)], .008, 2), (c, (0, -1, 0), v), 0, 'p_shade')] + [face_dir(lathe([(0, .001), (.034, .001)], c + V3(0, .104 * s, 0), n, 14, 'p_shade', 60), n) for s in (1, -1)] + [face_dir(lathe([(.034, .0), (.036, .006), (.040, .0)], c + V3(0, .104 * s, 0), n, 14, 'p_silver', 60), n) for s in (1, -1)]
    # mirrors in the same bodies that guard the hands
    mr = [[(1.170, .330, .925), (1.170, .330, .990), (1.110, .330, 1.000), (1.060, .330, .985), (1.060, .330, .925), (1.110, .330, .915)], [(1.160, .385, .930), (1.160, .385, 1.005), (1.100, .385, 1.018), (1.025, .385, 1.005), (1.025, .385, .920), (1.095, .385, .910)], [(1.125, .440, .935), (1.125, .440, 1.010), (1.080, .440, 1.022), (1.015, .440, 1.012), (1.015, .440, .925), (1.070, .440, .915)], [(1.070, .470, .950), (1.070, .470, 1.000), (1.055, .470, 1.006), (1.020, .470, 1.000), (1.020, .470, .945), (1.045, .470, .940)]]
    V = [p_ for r in mr for p_ in r]; F = [(i * 6 + k, i * 6 + (k + 1) % 6, (i + 1) * 6 + (k + 1) % 6, (i + 1) * 6 + k) for i in range(3) for k in range(6)] + [tuple(range(6))[::-1], tuple(range(18, 24))]
    bd += soft(both(blob(V, F, 1, 'p_white', fit=True))); gm = plate(rpoly([(-.062, -.036), (.040, -.038), (.040, .036), (-.062, .032)], .014, 2), ((1.013, .400, .966), (0, -1, 0), (0, 0, 1)), 0, 'chrome'); bd += both(gm, plate(rpoly([(-.069, -.043), (.046, -.045), (.046, .043), (-.069, .039)], .016, 2), ((1.0145, .400, .966), (0, -1, 0), (0, 0, 1)), .02, 'p_dull'))
    bd += both(ell((1.145, .447, .972), (.022, .012, .016), 'left'))
    # warning lamps at the front
    fl_ = L_BIKE['front_left']; lo_ = L_BIKE['low_left']; bd += both(strobe(V3(*fl_) - unit(V3(1, .18, 0)) * .022, (.040, .118, .062), (1, .18, 0)), tube([V3(*fl_) + V3(-.03, -.015, -.015), V3(1.275, .285, 1.000)], .012, 6, 'p_dull'), strobe(V3(*lo_) - unit(V3(1, .35, 0)) * .020, (.036, .088, .048), (1, .35, 0)), tube([V3(*lo_) + V3(-.03, -.01, .0), V3(1.17, .24, .61)], .012, 6, 'p_dull'))
    # lower side: dark duct and the pale blade under the engine
    bd += both(loft([[(1.235, y0, .560), (1.215, y1, .570), (1.130, y1, .440), (1.150, y0, .420)] for y0, y1 in ((.10, .10), (.245, .255))], 'p_dull', angle=30))
    bl_ = S([(1.215, .300, .01), (1.140, .345, .03), (.960, .285, .05), (.800, .235, .01), (.980, .205, .05), (1.120, .225, .04)], .02, 3); bd += both(plate(bl_, ((0, .195, 0), (-1, 0, 0), (0, 0, 1)), .025, 'p_white', .008))
    bd += [loft([[(1.19, y, .31), (1.10, y * 1.05, .225), (.55, y, .215), (.55, y, .30), (1.15, y, .38)] for y in (-.170, .170)], 'p_dull', angle=30)]
    # =============== fork, front mudguard
    ax = V3(WB, 0, RF); top = V3(1.255, 0, .880); u = unit(top - ax)
    for s in (1, -1):
        y = V3(0, .098 * s, 0); st += [cyl(ax + y - u * .035, ax + y + u * .30, .0275, .026, 9, 'p_silver', 0), cyl(ax + y + u * .28, top + y, .020, seg=10, mat='p_disc'), cyl(ax + y + u * .285, ax + y + u * .315, .030, seg=12, mat='p_dull'), cyl(ax + V3(0, .05 * s, 0), ax + V3(0, .132 * s, 0), .017, seg=10, mat='p_silver')]
        st += [box(ax + V3(-.165, .078 * s, .030), (.065, .052, .115), .010, 1, 'p_dull').rot('y', 14, ax + V3(-.165, .08 * s, .03)), box(ax + V3(-.075, .105 * s, .020), (.11, .016, .035), .004, 1, 'p_silver')]
    st += [box(ax + u * .345, (.05, .24, .05), .012, 1, 'p_dull'), tube([ax + u * .345, V3(1.16, 0, .52)], .022, 7, 'p_dull')]
    st.append(guard((WB, 0, RF), RF + .020, .146, 22, 168, 'p_white', 12, .045)); st += both(loft([[V3(WB + (RF + r) * math.cos(rad(a_)), y, RF + (RF + r) * math.sin(rad(a_))) for r, y in ((.012, .073), (.012, .081), (-.075 * math.sin(rad((a_ - 60) * 180 / 90)) - .006, .088), (-.075 * math.sin(rad((a_ - 60) * 180 / 90)) - .006, .080))] for a_ in np.linspace(64, 146, 6)], 'p_dull', angle=50))
    # =============== boxer engine
    bd += [pad((.930, 0, .400), (.36, .30, .30), .05, 'p_engine'), pad((.930, 0, .335), (.44, .25, .20), .05, 'p_dull'), pad((.66, 0, .430), (.26, .26, .30), .05, 'p_dull'), pad((.58, 0, .62), (.46, .25, .30), .06, 'p_dull')]
    hexa = lambda y, a, b, cx=.985, cz=.415, k=.34: [(cx - a, y, cz - b * k), (cx - a, y, cz + b * k), (cx - a * k, y, cz + b), (cx + a * k, y, cz + b), (cx + a, y, cz + b * k), (cx + a, y, cz - b * k), (cx + a * k, y, cz - b), (cx - a * k, y, cz - b)]
    cy = [loft([hexa(.13, .068, .064), hexa(.285, .068, .064)], 'p_engine', caps=False, angle=30)] + [loft([hexa(y, .092, .086), hexa(y + .007, .092, .086)], 'p_grey', caps=True, angle=30) for y in np.linspace(.160, .256, 5)]
    cy += [loft([hexa(.283, .098, .090), hexa(.318, .104, .095), hexa(.345, .104, .095), hexa(.388, .086, .076), hexa(.398, .074, .064)], 'p_silver', angle=28), loft([hexa(.392, .052, .018, k=.6), hexa(.4035, .048, .015, k=.6)], 'p_grey', angle=30)] + [loft([hexa(.392, .050, .007, cz=.415 + e, k=.6), hexa(.4015, .047, .005, cz=.415 + e, k=.6)], 'p_grey', angle=30) for e in (.040, -.040)]
    cy += [t([(.895, .25, .45), (.80, .22, .50), (.72, .15, .56)], .024), t([(1.02, .28, .335), (1.03, .255, .265), (.93, .21, .215), (.72, .16, .215)], .019, 'p_silver')]
    bd += both(cy)
    # exhaust on the left, drive shaft on the right
    ex_ = spline([(.72, .12, .225), (.52, .15, .245), (.34, .185, .300)], 3); bd.append(tube(ex_, .022, 7, 'p_silver')); e0 = V3(.36, .182, .295); ed = unit(V3(-1, .045, .17)); bd += [orient(lathe([(0, 0), (.022, 0), (.054, .06), (.056, .44), (.050, .47), (.030, .475), (0, .44)], e0, ed, 11, 'p_silver', 35).xf(np.eye(3))), orient(lathe([(.0575, .36), (.0595, .37), (.0595, .41), (.0575, .42)], e0, ed, 11, 'p_dull', 60))]
    bd += [orient(loft([[(x, y + a_ * w, z + b_ * h) for a_, b_ in ((-1, -.5), (-.5, -1), (.5, -1), (1, -.5), (1, .5), (.5, 1), (-.5, 1), (-1, .5))] for x, y, z, w, h in ((.56, -.115, .405, .030, .050), (.30, -.125, .365, .030, .045), (.10, -.122, .325, .036, .050), (0, -.118, .315, .050, .070), (-.06, -.116, .315, .038, .050))], 'p_engine', angle=40)), cyl((0, -.172, RR), (0, .07, RR), .030, seg=12, mat='p_silver'), cyl((.57, -.15, .41), (.57, .15, .41), .035, seg=10, mat='p_grey')]
    bd += [cyl((.16, 0, .43), (.34, 0, .73), .045, seg=6, mat='p_grey')]
    # =============== seat, tail, carrier
    def sect(x, w, zb, zt, e=.030): return [(x, 0, zb), (x, w * .72, zb), (x, w * .98, zb + .012), (x, w, zt - e), (x, w * .74, zt - .004), (x, 0, zt + .002)]
    seat = hull([sect(.505, .070, .800, .850), sect(.470, .105, .785, .858), sect(.36, .150, .770, .838), sect(.20, .176, .768, .830), sect(.08, .178, .780, .842), sect(.045, .172, .800, .895), sect(.02, .168, .815, .922), sect(-.06, .165, .820, .918), sect(-.135, .150, .830, .912), sect(-.155, .135, .840, .900)], 1, .55, {3: .2}); bd += soft(both(seat.geo('paint', 'p_seat')))
    tail = hull([[(x, 0, zb), (x, w * .7, zb), (x, w, zb + .025), (x, w * 1.02, (zb + zt) / 2), (x, w * .96, zt - .01), (x, 0, zt)] for x, w, zb, zt in ((.440, .120, .700, .790), (.38, .150, .665, .790), (.20, .172, .660, .790), (0, .175, .685, .825), (-.18, .165, .730, .850), (-.32, .135, .775, .865), (-.375, .105, .795, .862))], 1, 1, {4: .5})
    tail.knife(SIDE, S([(.36, .775, .01), (.16, .720, .05), (-.05, .735, .05), (-.30, .800, .03), (-.40, .835, 0), (-.40, .90, 0), (-.18, .870, 0), (.02, .825, .02), (.06, .785, .02)], .02, 3), 'tb', only=['paint']); tail.knife(SIDE, S([(.50, .69), (.25, .60), (.10, .655, .06), (.24, .700, .05), (.50, .745, 0)], .03, 3), 'tk', only=['paint']); bd += soft(both(tail.geo('paint', 'p_white'), tail.geo('tb', 'p_blue'), tail.geo('tk', 'p_dull')))
    bd += [box((-.385, 0, .832), (.03, .19, .036), .012, 2, 'tail'), box((-.376, 0, .832), (.03, .215, .050), .012, 1, 'p_dull')]
    # mudguard behind, place for a number, lamps
    bd += [guard((0, 0, RR), RR + .030, .205, 40, 150, 'p_dull', 8, .03), orient(loft([[(x, y, z) for y in (-.075, .075)] + [(x - .012, y, z + .012) for y in (.075, -.075)] for x, z in ((-.290, .760), (-.345, .700), (-.385, .585), (-.392, .535))], 'p_dull', angle=40)), plate(rpoly([(-.095, -.065), (.095, -.065), (.095, .065), (-.095, .065)], .008, 1), ((-.392, 0, .635), (0, -1, 0), unit(V3(.22, 0, 1))), .004, 'plate_r'), box((-.386, 0, .635), (.010, .20, .14), .003, 1, 'p_dull').rot('y', 12, (-.386, 0, .635))]
    bd += both(tube([(-.35, .0, .735), (-.372, .125, .735)], .008, 5, 'p_dull'), ell((-.380, .150, .735), (.014, .034, .018), 'left'))
    # boxes: smooth shells with a blue field and the word
    def case(c, sz, tap, blue, low_, word_, lid, ang=0):
        cx, cy_, cz = c; lx, ly, lz = sz; V = []; F = []; ks = (-.5, -.37, .37, .5); idx = {}
        for i in range(4):
            for j in range(4):
                for l in range(4):
                    if i in (0, 3) or j in (0, 3) or l in (0, 3): idx[i, j, l] = len(V); V.append(tap(ks[i], ks[j], ks[l]))
        for a_ in range(3):
            for b_ in range(3):
                for e in (0, 3):
                    for axn in range(3):
                        f = []
                        for p_, q_ in ((a_, b_), (a_ + 1, b_), (a_ + 1, b_ + 1), (a_, b_ + 1)): z_ = [p_, q_]; z_.insert(axn, e); f.append(idx[tuple(z_)])
                        F.append(f[::-1] if (e == 0) ^ (axn == 1) else f)
        V = np.array(V) * [lx, ly, lz] + [cx, cy_, cz]; vol = sum(np.dot(V[f[0]], np.cross(V[f[i]], V[f[i + 1]])) for f in F for i in (1, 2)); F = F if vol > 0 else [f[::-1] for f in F]; return Shell(V, F, None, low=1, high=4, ratio=1, half=False, fit=False)
    rake = lambda a_, b_, c_: (a_ * (1 - .05 * (c_ > 0)) - .05 * c_ + .02 * (a_ > 0) * (b_ > 0), b_ * (1 - .04 * abs(a_) * 2) + (-.05 * (c_ + .5) if b_ > 0 else .10 * (c_ > .3) * 0), c_ * (1 - .10 * (a_ < 0) * (c_ < 0)))
    bx = case((-.140, .345, .640), (.520, .235, .430), rake, 0, 0, 0, 0); reg = lambda c_: c_[:, 1] > .30
    bx.knife(SIDE, S([(.085, .795, .04), (-.345, .800, .04), (-.365, .700, .03), (-.345, .470, .05), (-.02, .470, .05), (.075, .600, .05)], .04, 4), 'b', only=['paint'], region=reg)
    wo2 = V3(-.150, 0, .565); eu2 = unit(V3(-1, 0, .07)); ev2 = V3(.07, 0, 1); ev2 = unit(ev2); q = [wo2 + eu2 * i * .165 + ev2 * j * .040 for i, j in ((-1, -1), (1, -1), (1, 1), (-1, 1))]; bx.knife(SIDE, [(-p[0], p[2]) for p in q], 'w', only=['b'], region=reg)
    bx.knife(SIDE, S([(.050, .735, .008), (-.325, .762, .008), (-.325, .712, .008), (.030, .682, .008)], .008, 2), 'g', only=['b'], region=reg)
    bx.cut((0, 0, .475), (0, 0, 1), ['paint']); bx.retag(lambda c_: c_[:, 2] < .475, 'k', ['paint'])
    bd += soft(both(bx.geo('paint', 'p_white'), bx.geo('b', 'p_blue'), bx.geo('g', 'p_green'), bx.geo('k', 'p_dull')) + sided(bx.geo('w', 'p_marks'), 'wb', wo2, eu2, ev2, .330, .080))
    bd += both(seam(bx, (-.140, .345), .799, .004)); bd += both(box((-.02, .468, .800), (.05, .012, .034), .004, 1, 'p_dull'), box((-.26, .466, .800), (.05, .012, .034), .004, 1, 'p_dull'), tube([(.06, .165, .700), (.05, .235, .690)], .014, 6, 'p_dull'), tube([(-.26, .15, .76), (-.26, .24, .740)], .014, 6, 'p_dull'), t([(.34, .15, .47), (.10, .205, .440), (-.25, .235, .440)], .012, 'p_grey', 6), tube([(.06, .16, .68), (.10, .205, .440)], .011, 6, 'p_grey'))
    rk2 = lambda a_, b_, c_: (a_ * (1 - .16 * (c_ > 0)) + .03 * c_, b_ * (1 - .07 * (c_ > 0)), c_ + .03 * (a_ < 0) * (c_ > 0) * 0)
    tb = case((-.262, 0, 1.060), (.340, .480, .235), rk2, 0, 0, 0, 0); tb.cut((-.150, 0, 0), (1, 0, 0)); tb.retag(lambda c_: c_[:, 0] > -.150, 'k')
    bd.append(seam(tb, (-.262, 0), 1.014, .004)); tb.cut((0, 0, .965), (0, 0, 1)); tb.retag(lambda c_: c_[:, 2] < .965, 'k')
    wo3 = V3(-.285, 0, 1.072); wf3 = lambda F_, c0, w_, h_: [(c0[0] + i * w_ / 2, c0[1] + j * h_ / 2) for i, j in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
    for nm, F_, c0, w_, h_ in (('sl', SIDE, (.285, 1.072), .200, .052), ('sr', ((1, 0, 0), (0, 0, 1)), (-.285, 1.072), .200, .052), ('re', REAR, (0, 1.078), .300, .066)): tb.knife(F_, wf3(F_, c0, w_, h_), nm, only=['paint']); O_ = np.array(F_[0], float) * c0[0] + np.array(F_[1], float) * c0[1]; bd += soft(cell_uv(tb.geo(nm, 'p_marks'), 'bw', O_, F_[0], F_[1], w_, h_))
    bd += soft([tb.geo('paint', 'p_white'), tb.geo('k', 'p_dull')]) + [box((-.25, 0, .925), (.27, .30, .035), .010, 1, 'p_dull')] + both(tube([(-.33, .11, .84), (-.31, .11, .93)], .012, 6, 'p_dull'), tube([(-.17, .12, .84), (-.17, .12, .93)], .012, 6, 'p_dull')) + [box((-.428, .0, .990), (.008, .24, .022), .003, 1, 'tail')] + both(box((-.425, .13, 1.014), (.010, .04, .034), .003, 1, 'p_dull'))
    # the pole with its blue lamp, on the carrier behind right
    px, py, pz = L_BIKE['rear_pole']; bd += [tube([(-.30, -.150, .905), (-.335, -.255, .930), (px, -.258, .96)], .011, 6, 'p_dull'), cyl((px, -.258, .945), (px, -.258, 1.20), .011, seg=8, mat='p_grey'), tube([(px, -.258, 1.20), (px, -.250, 1.235), (px, py, 1.255)], .011, 8, 'p_grey'), cyl((px, py, 1.245), (px, py, 1.415), .0135, seg=8, mat='p_dull'), cyl((px, py, 1.405), (px, py, 1.432), .034, seg=12, mat='p_dull'), orient(lathe([(0, 0), (.036, 0), (.037, .010), (.036, .062), (.030, .078), (0, .088)], (px, py, 1.432), (0, 0, 1), 12, 'p_lamp', 50))]
    # crash bar, foot rests, pedals, stand
    bd += both(cyl((.43, .13, .315), (.43, .175, .315), .012, seg=8, mat='p_silver'), box((.43, .225, .320), (.050, .110, .022), .008, 1, 'p_rubber'), tube([(.58, .14, .40), (.50, .15, .36), (.43, .145, .315)], .014, 6, 'p_grey'), box((.115, .185, .435), (.045, .085, .020), 0, 1, 'p_rubber'), plate(rpoly([(-.56, .34), (-.40, .30), (-.34, .40), (-.50, .52)], .03, 3), ((0, .148, 0), (-1, 0, 0), (0, 0, 1)), .008, 'p_engine', .003))
    bd += [tube([(.46, .165, .285), (.58, .195, .280)], .007, 6, 'p_silver'), cyl((.585, .18, .283), (.585, .225, .283), .009, seg=8, mat='p_rubber'), tube([(.45, -.165, .285), (.55, -.205, .290), (.60, -.215, .300)], .008, 6, 'p_silver'), box((.605, -.22, .308), (.05, .05, .012), .004, 1, 'p_silver')]
    # =============== bars, grips, levers
    H = spline([(1.000, .050, 1.075), (.985, .120, 1.090), (.930, .215, 1.095), (.865, .300, 1.080), (.795, .395, 1.062)], 2); ge = H[-1]; gd = unit(H[-1] - H[-3]); gc = ge - gd * .065; st += both(tube(H, .0125, 6, 'p_dull'), cyl(ge - gd * .125, ge + gd * .004, .0165, seg=10, mat='p_rubber'), cyl(ge + gd * .003, ge + gd * .026, .0185, .015, 10, 'p_silver'))
    f = unit(np.cross(gd, V3(0, 0, 1))); f = f if f[0] > 0 else -f; sw_ = ge - gd * .155; Mx = np.stack([f, gd, V3(0, 0, 1)], 1); lv = ge - gd * .185; lp = spline([lv + f * .020, lv + f * .052 + gd * .02, lv + f * .066 + gd * .07, lv + f * .062 + gd * .17], 1)
    st += both(box((0, 0, 0), (.046, .046, .046), .006, 1, 'p_dull').xf(Mx, sw_), tube(lp, [.0085, .0075, .006, .007], 5, 'p_silver'), cyl(lv + V3(.02, 0, .0), lv + V3(.02, 0, .045), .021, seg=10, mat='p_dull', bevel=.004)); st.append(pad((1.005, 0, 1.055), (.08, .20, .05), .014, 'p_grey'))
    return flat(bd) + flat(st), (gc, gd)

def ell(c, r, m, s=6): return M.ellip((0, 0, 0), r, seg=s).paint(m).move(*c)

def rider(gc, gd):
    """Upright behind the screen, hands on the grips, feet on the rests."""
    o = []; W = 1.; fo = M.folds
    hip = V3(.215, 0, .925); sh_ = V3(.298, .183, 1.386); LB = M.limb
    tor = [M.ellip((.205, 0, .925), (.140, .172, .115)), M.ellip((.232, 0, 1.060), (.134, .172, .17)), M.ellip((.248, 0, 1.150), (.136, .176, .17)), M.ellip((.266, 0, 1.265), (.130, .186, .160)), M.caps((.290, .150, 1.392), (.290, -.150, 1.392), .060), M.caps((.240, .085, 1.33), (.240, -.085, 1.33), .095), M.caps((.295, 0, 1.38), (.318, 0, 1.47), .060)]
    h, w = M.hand(gc, gd); el = V3(.500, .345, 1.135); up_ = [sh_, (sh_ + el) / 2 + V3(-.01, .012, 0), el]
    bodyg = organic(tor, .013, 4, 640, 'p_navy', fo(.005, .7)); pt = Patch(None, *weld(bodyg)); dummy = lambda: type('q', (), dict(A=None, T=None, AN=None, tree=None)); sb = Sub(pt, dummy())
    ax_ = unit(V3(.16, 0, 1.))
    for lo, hi in ((1.045, 1.095), (1.180, 1.200)):
        for z in (lo, hi): sb.cut((0, 0, z), ax_)
        sb.retag(lambda c, lo=lo, hi=hi: (((c - V3(0, 0, lo)) @ ax_) > 0) & (((c - V3(0, 0, hi)) @ ax_) < 0) & (c[:, 2] > .9), 'band' if hi - lo > .03 else 'thin')
    # vest: a second darker layer over chest and back with the word
    for z_ in (1.020, 1.435): sb.cut((0, 0, z_), ax_)
    for y_ in (.150, -.150): sb.cut((0, y_, 0), (0, 1, 0), ['paint'])
    w_, h_ = .225, .058
    for sg, nm, zc in ((1, 'chest', 1.318), (-1, 'back', 1.315)):
        F_ = ((0, sg, 0), (0, 0, 1)); sb.knife(F_, [(i * w_ / 2, zc + j * h_ / 2) for i, j in ((-1, -1), (1, -1), (1, 1), (-1, 1))], nm, only=['paint'], mindot=.15)
    hz = lambda c: c @ ax_ - float(V3(0, 0, 1.0) @ ax_); z0_, z1_ = float(V3(0, 0, .020) @ ax_), float(V3(0, 0, .435) @ ax_); cv = sb.V[sb.F].mean(1); vest = (hz(cv) > z0_) & (hz(cv) < z1_) & (np.abs(cv[:, 1]) < .150); body_ = sb.tag == 'paint'
    F = sb.F[vest]; tg = sb.tag[vest]; u_, inv = np.unique(F, return_inverse=True); F = inv.reshape(-1, 3); vp = Patch(sb, sb.V[u_], F); vq = vp.moved(push=.014); o += [vq.wall(vp, 'p_vest', skip_mid=False)]
    for t_, m_ in (('paint', 'p_vest'), ('band', 'p_band'), ('thin', 'p_band'), ('chest', 'chest'), ('back', 'back')):
        k = tg == t_
        if k.any(): g_ = Geo(vq.V, F[k], m_, N=vq.N); o.append(g_ if t_ not in ('chest', 'back') else cell_uv(g_, 'nav', (0, 0, dict(chest=1.318, back=1.315)[t_]), (0, dict(chest=1, back=-1)[t_], 0), (0, 0, 1), w_, h_))
    sb.F = sb.F[~vest]; sb.tag = sb.tag[~vest]
    o += [sb.geo(t_, m_) for t_, m_ in (('paint', 'p_navy'), ('band', 'p_band'), ('thin', 'p_navy')) if (sb.tag == t_).any()] + [cell_uv(sb.geo(nm, 'p_marks'), 'nav', (0, 0, zc), (0, sg, 0), (0, 0, 1), w_, h_) for sg, nm, zc in ((1, 'chest', 1.318), (-1, 'back', 1.315)) if (sb.tag == nm).any()]
    # belt
    a = np.linspace(0, 2 * math.pi, 16, endpoint=False); o.append(tube([(.208 + .137 * math.cos(q), .176 * math.sin(q), .985 + .02 * math.cos(q)) for q in a], 1, sect=[(-.006, -.022), (.006, -.022), (.006, .022), (-.006, .022)], mat='p_black', closed=True, up=(0, 0, 1)))
    # arms with a band, gloves
    fa = w * .985 + el * .015; arm = organic(LB([V3(.292, .120, 1.388)] + up_, [.056, .064, .060, .052]) + LB([el, (el + w) / 2 + V3(0, .006, -.004), w + unit(el - w) * .02], [.052, .046, .037]), .010, 3, 300, 'p_navy', fo(.003)); pt = Patch(None, *weld(arm)); s2 = Sub(pt, dummy())
    d1 = unit(el - sh_); d2 = unit(w - el)
    for p0, dd, ln, nm in ((sh_ + d1 * .165, d1, .036, 'band'), (el + d2 * .120, d2, .034, 'band')):
        for q in (0, ln): s2.cut(p0 + dd * q, dd)
        s2.retag(lambda c, p0=p0, dd=dd, ln=ln: (((c - p0) @ dd) > 0) & (((c - p0) @ dd) < ln) & (np.linalg.norm(c - p0, axis=1) < .085), nm)
    cu = tube([w + unit(w - el) * .012, w + unit(el - w) * .010, w + unit(el - w) * .055], [.032, .038, .046], 10, 'p_glove'); h = slim_(h, .55); h.mat = 'p_glove'
    o += both(s2.geo('paint', 'p_navy'), s2.geo('band', 'p_band'), h, cu)
    # epaulettes: plain blue slides
    o += both(box((0, 0, 0), (.044, .070, .010), 0, 1, 'p_blue').rot('x', -14).move(.285, .140, 1.449))
    # legs, boots
    kn = V3(.610, .262, .835); an = V3(.440, .262, .440); leg = organic(LB([(.215, .095, .900), (.40, .190, .890), kn], [.102, .092, .066]) + LB([kn, (kn + an) / 2 + V3(-.022, 0, 0), an], [.066, .064, .050]), .012, 4, 280, 'p_navy', fo(.004, 1.1)); o += both(leg)
    foot = [M.caps(an + V3(.03, 0, .13), an + V3(-.004, 0, -.02), .062, .051), M.caps((.425, .255, .400), (.405, .252, .365), .050, .046), M.caps((.400, .252, .362), (.560, .268, .356), .040, .035), M.ellip((.575, .270, .356), (.058, .046, .033))]; o += both(organic(foot, .009, 3, 180, 'p_boot'), plate(rpoly([(.360, .212), (.625, .228), (.630, .308), (.360, .294)], .035, 3), ((0, 0, .330), (1, 0, 0), (0, 1, 0)), .016, 'p_rubber'))
    # head: face, dark glasses, open helmet white and blue with the visor pushed up
    hc = V3(.350, 0, 1.612); head = organic([M.ellip(hc + V3(.012, 0, -.010), (.092, .074, .112), seg=20), M.ellip(hc + V3(.048, 0, -.068), (.050, .046, .048), seg=14), M.ellip(hc + V3(.103, 0, -.022), (.016, .014, .026), seg=10), M.caps(hc + V3(-.01, 0, -.08), hc + V3(-.028, 0, -.16), .050)], .0075, 2, 260, 'p_skin'); o.append(head)
    o += [tube(spline([hc + V3(.020, s_ * .0, 0) + V3(*p_) for p_ in ((-.01, .083, .006), (.045, .070, .008), (.072, .036, .008), (.080, 0, .012), (.072, -.036, .008), (.045, -.070, .008), (-.01, -.083, .006))], 2), 1, sect=[(-.004, -.016), (.004, -.016), (.004, .014), (-.004, .014)], mat='p_shade', up=(0, 0, 1)) for s_ in (1,)]
    hp = [M.ellip(hc + V3(-.006, 0, .018), (.140, .120, .132), seg=24), M.ellip(hc + V3(-.030, 0, -.050), (.105, .112, .092), seg=24)]; hel = organic(hp, .010, 3, 520, 'p_white'); pt = Patch(None, *weld(hel)); s3 = Sub(pt, dummy())
    op = S([(.520, 1.662, .02), (.405, 1.662, .035), (.378, 1.617, .05), (.368, 1.532, .03), (.335, 1.472, .02), (.335, 1.412, 0), (.520, 1.412, 0)], .02, 4)
    for z_ in (1.484, 1.662): s3.cut((0, 0, z_), (0, 0, 1))
    s3.retag(lambda c: c[:, 2] < 1.484, 'hole'); up_z = lambda c: c[:, 2] > 1.484; RS = ((1, 0, 0), (0, 0, 1))
    for F_ in (SIDE, RS): s3.knife(F_, op if F_ is SIDE else op * [-1, 1], 'hole', only=['paint'], mindot=.06, region=up_z)
    s3.retag(lambda c: (c[:, 0] > .395) & (c[:, 2] < 1.662), 'hole', ['paint'])
    for p_, n_ in (((.30, 0, 1.566), (-.30, 0, 1)), ((.300, 0, 1.55), (1, 0, .25))): s3.cut(p_, n_, ['paint'])
    s3.retag(lambda c: ((c - V3(.30, 0, 1.566)) @ unit(V3(-.30, 0, 1)) < 0) & ((c - V3(.300, 0, 1.55)) @ unit(V3(1, 0, .25)) < 0), 'blue', ['paint'])
    for y_ in (-.022, .022): s3.cut((0, y_, 0), (0, 1, 0), ['paint'])
    s3.retag(lambda c: (np.abs(c[:, 1]) < .022) & (c[:, 2] > 1.632), 'blue', ['paint'])
    keep = s3.tag != 'hole'; F = s3.F[keep]; u_, inv = np.unique(F, return_inverse=True); p = Patch(s3, s3.V[u_], inv.reshape(-1, 3)); inn = p.moved(push=-.020); o += [s3.geo('paint', 'p_white'), s3.geo('blue', 'p_blue'), p.wall(inn, 'p_dull', skip_mid=False, flip=True)]
    o += both(cyl(hc + V3(.012, .112, .028), hc + V3(.012, .134, .028), .026, seg=12, mat='p_dull', bevel=.005))
    vz = []; R_ = np.array([.150, .128, .140]); c0 = hc + V3(-.006, 0, .020)
    for e_ in np.linspace(rad(18), rad(52), 4): vz.append([c0 + R_ * 1.03 * [math.cos(e_) * math.cos(a_), math.cos(e_) * math.sin(a_), math.sin(e_)] + V3(.014 * (1 - math.sin(e_)), 0, 0) for a_ in np.linspace(-1.25, 1.25, 9)])
    o.append(face_dir(Geo([p_ for r in vz for p_ in r], [(i * 9 + j, i * 9 + j + 1, (i + 1) * 9 + j + 1, (i + 1) * 9 + j) for i in range(3) for j in range(8)], 'p_visor', 180), (1, 0, .6))); o += [tube(vz[0], .003, 4, 'p_grey')]
    o += both(tube([hc + V3(.00, .083, -.07), hc + V3(.040, .050, -.118), hc + V3(.050, 0, -.128)], .006, 4, 'p_dull'))
    return [g.on('pas') for g in flat(o)]
MATS['p_visor'] = dict(kind='glass', color=(.10, .13, .17), rough=.02, alpha=.30)

# ---------------------------------------------------------------- the forms for some way off: built from few pieces, the same outline
def skin(rings, mats, caps_=(None, None), angle=60):
    """Rings of corners -> skin, the stretch between two rings in its own colour (a name, or a list with one name for each side)."""
    m = len(rings[0]); V = np.array([p for r in rings for p in r], float); F = []; A = []
    for i in range(len(rings) - 1):
        for k in range(m): l = (k + 1) % m; F.append((i * m + k, i * m + l, (i + 1) * m + l, (i + 1) * m + k)); A.append(mats[i] if isinstance(mats[i], str) else mats[i][k])
    for c, b in ((caps_[0], 0), (caps_[1], (len(rings) - 1) * m)):
        if c: F.append(tuple(range(b, b + m))[::1 if b else -1]); A.append(c)
    g = orient(Geo(V, F, 'x', angle)); A = [a for f, a in zip(F, A) for _ in range(len(f) - 2)]; A = A if len(A) == len(g.F) else None; o = []
    if A is None: raise ValueError('a corner lies twice in a ring')
    for a in dict.fromkeys(A): k = np.array([q == a for q in A]); o.append(Geo(g.V, g.F[k], a, N=g.N[k]))
    return o
def block(c, size, mats, top=1., shift=0.):
    """Box without rounding: mats for front, back, sides, top, bottom (None: left out)."""
    x, y, z = np.array(size) / 2; Q = np.array([(a * x * (top if d > 0 else 1) + shift * (d > 0), b * y * (top if d > 0 else 1), d * z) for a in (1, -1) for b in (1, -1) for d in (-1, 1)]) + np.array(c, float); I = dict(f=(0, 2, 3, 1), b=(4, 5, 7, 6), l=(0, 1, 5, 4), r=(2, 6, 7, 3), t=(1, 3, 7, 5), u=(0, 4, 6, 2)); o = []
    for k, m in mats.items():
        for q in (('l', 'r') if k == 's' else (k,)):
            if m: g = Geo(Q[list(I[q])], [(0, 1, 2, 3)], m, 30); o.append(face_dir(g, dict(f=(1, 0, 0), b=(-1, 0, 0), l=(0, 1, 0), r=(0, -1, 0), t=(0, 0, 1), u=(0, 0, -1))[q]))
    return o
def sign_(cell, O, eu, ev, w, h):
    O, eu, ev = V3(*O), unit(V3(*eu)), unit(V3(*ev)); return cell_uv(Geo([O + eu * i * w / 2 + ev * j * h / 2 for i, j in ((-1, -1), (1, -1), (1, 1), (-1, 1))], [(0, 1, 2, 3)], 'x', 180), cell, O, eu, ev, w, h)
def bike_far(D):
    o = []
    if D == 1:
        sh = hull(RINGS, 1, .32, {4: .55}); Q = lambda *p: np.array([(-x, z) for x, z in p]); hl = fr((.86, .50, .12))
        sh.knife(hl, np.array([q[:2] for q in on(hl, [(1.500, .060, .800), (1.440, .175, .815), (1.360, .262, .880), (1.305, .292, .985), (1.462, .078, .892)])]), 'head')
        cw, sd_, tk = Q((1.60, .790), (1.36, .800), (1.285, .885), (.955, .945), (1.00, 1.15), (1.60, 1.15)), Q((1.415, .760), (1.255, .862), (.735, .915), (.955, .600), (1.10, .495), (1.215, .610)), Q((.930, .955), (.935, 1.10), (.40, 1.10), (.40, .840), (.640, .895))
        sh.knife(SIDE, cw, 'cowl', only=['paint']); sh.retag(lambda c: np.array([inside(cw, (-q[0], q[2])) for q in c]), 'cowl', ['paint']); sh.knife(SIDE, sd_, 'side', only=['paint']); sh.knife(SIDE, Q((1.300, .800), (1.170, .852), (.775, .898), (.905, .715), (1.190, .655)), 'blue', only=['side']); sh.knife(SIDE, Q((1.186, .635), (.930, .695), (.985, .590), (1.150, .548)), 'green', only=['side']); sh.knife(SIDE, tk, 'tank', only=['paint']); sh.retag(lambda c: np.array([inside(tk, (-q[0], q[2])) for q in c]), 'tank', ['paint'])
        up = (V3(0, 1, 0), unit(V3(-.62, 0, .78))); z_ = lambda x, z: float(V3(x, 0, z) @ up[1]); sh.knife(up, [(-.2, z_(1.50, .935)), (.105, z_(1.455, .935)), (.250, z_(1.345, 1.010)), (.22, z_(1.165, 1.055)), (-.2, z_(1.165, 1.055))], 'blue', only=['cowl'])
        for t_, m_ in (('paint', 'p_dull'), ('cowl', 'p_white'), ('side', 'p_white'), ('tank', 'p_white'), ('blue', 'p_blue'), ('green', 'p_green'), ('head', 'head')):
            p = sh.patch(t_, False); o += both(p.geo(m_, 0 if t_ == 'paint' else .010))
        P, N = sh.lift(SIDE, [(-1.170, .792), (-.890, .738), (-.875, .812), (-1.155, .866)]); g = Geo([a + b * .016 for a, b in zip(P, N)], [(0, 1, 2, 3)], 'x', 180); a = rad(-11.); eu = V3(-math.cos(a), 0, -math.sin(a)); o += sided(g, 'wb', (1.030, 0, .765), eu, unit(np.cross(V3(0, 1, 0), eu)) * -1 if np.cross(V3(0, 1, 0), eu)[2] < 0 else unit(np.cross(V3(0, 1, 0), eu)), .300, .076)
        P, N = sh.lift(up, [(-.0, z_(1.325, 1.03) - .033), (.15, z_(1.325, 1.03) - .033), (.15, z_(1.325, 1.03) + .033), (0, z_(1.325, 1.03) + .033)]); g = Geo([a_ + unit(b) * .016 for a_, b in zip(P, N)], [(0, 1, 2, 3)], 'fword', 180); o += halves([g], (V3(1.325, 0, 1.03), up, .300, .066))
        fr_ = [(1.33, .27, 1.03), (1.15, .245, 1.27), (1.02, .17, 1.435), (1.045, 0, 1.452), (1.02, -.17, 1.435), (1.15, -.245, 1.27), (1.33, -.27, 1.03)]; fr_ = [(x - .17 * (abs(y) / .262) ** 2.2, y, z) for x, y, z in fr_]; o.append(tube(fr_, .006, 3, 'p_grey', caps=False)); o.append(face_dir(Geo(fr_, [(0, 1, 5, 6), (1, 2, 4, 5), (2, 3, 4)], 'p_screen', 180), (1, 0, .5)))
    else:
        rw = (0, 1, 3, 4, 6); rr = (0, 2, 4, 6, 8); half = [[RINGS[i][k] for k in rw] for i in rr]; full = [h + [(x, -y, z) for x, y, z in h[-2:0:-1]] for h in half]; md = lambda l: l + l[::-1]
        o += skin(full, [md(['p_dull', 'p_white', 'head', 'p_blue']), md(['p_dull', 'p_white', 'p_blue', 'p_white']), md(['p_dull', 'p_dull', 'p_white', 'p_white']), md(['p_dull', 'p_dull', 'p_dull', 'p_white'])], ('p_dull', None))
    # boxes, tail, seat
    for s in (1, -1):
        o += block((-.140, .345 * s, .640), (.500, .215, .410), dict(f='p_white', b='p_white', t='p_white', **({('l' if s > 0 else 'r'): 'p_blue'}), **({'u': 'p_dull', ('r' if s > 0 else 'l'): 'p_dull'} if D == 1 else {})), .96)
        if D == 1: o += [sign_('wb', (-.150, .4545 * s + .006 * s, .585), (-s, 0, 0), (0, -.02 * s, 1), .33, .08)] + [Geo([(x, s * .462, z) for x, z in ((.05, .73), (-.33, .73), (-.33, .69), (.05, .69))], [(0, 1, 2, 3)], 'p_green', 180)]
    o += block((-.262, 0, 1.055), (.335, .465, .225), dict(f='p_dull', b='p_white', s='p_white', t='p_white', u='p_dull' if D == 1 else None), .90, .015)
    o.append(sign_('bw', (-.435 + .012, 0, 1.07), (0, -1, 0), (.02, 0, 1), .30, .066)); px, py, pz = L_BIKE['rear_pole']
    o += [lathe([(.036, 1.43), (.034, 1.495), (0, 1.52)], (px, py, 0), (0, 0, 1), (6, 3)[D - 1], 'p_lamp', 50), cyl((px, py, .93), (px, py, 1.43), .014, seg=3, mat='p_dull')]
    if D == 1:
        o += skin([[(x, -w, z0), (x, w, z0), (x, w, z1), (x, -w, z1)] for x, w, z0, z1 in ((.50, .09, .70, .845), (.10, .172, .69, .835), (-.10, .17, .70, .90), (-.38, .11, .79, .86))], [['p_dull', 'p_dull', 'p_seat', 'p_dull'], ['p_dull', 'p_white', 'p_seat', 'p_white'], ['p_dull', 'p_blue', 'p_seat', 'p_blue']], (None, 'p_dull')) + [sign_('white', (-.383, 0, .832), (0, -1, 0), (0, 0, 1), .18, .034)]
        o[-1].mat = 'tail'; o.append(Geo([(-.398, .095, .57), (-.398, -.095, .57), (-.368, -.095, .70), (-.368, .095, .70)], [(0, 1, 2, 3)], 'plate_r', 180))
        for n_ in ('front_left', 'low_left', 'front_right', 'low_right'): x, y, z = L_BIKE[n_]; w, h = (.118, .062) if n_[0] == 'f' else (.088, .048); o += block((x - .02, y, z), (.045, w, h), dict(f='p_lamp', b='p_dull', s='p_dull', t='p_dull'))
        o += both(skin([[(1.16, .32, .93), (1.16, .32, 1.0), (1.06, .32, .99), (1.06, .32, .92)], [(1.09, .468, .94), (1.09, .468, 1.01), (1.02, .468, 1.00), (1.02, .468, .93)]], ['p_white'], (None, 'p_white')))
    else: o += block((.05, 0, .775), (.84, .26, .15), dict(f=None, b='tail', s='p_white', t='p_seat')) + [q for s in (1, -1) for q in block((1.315, .34 * s, 1.035), (.05, .118, .062), dict(f='p_lamp', s='p_dull'))] + [g for s in (1, -1) for g in block((1.09, .40 * s, .965), (.08, .14, .07), dict(f='p_white', b='p_dull', s='p_white', t='p_white'))]
    # engine, fork, mudguard, bars
    o += block((.82, 0, .40), (.72, .27, .36), dict(f='p_dull', b='p_dull', s='p_dull', u='p_dull' if D == 1 else None)); k = (8, 4)[D - 1]; o += [cyl((.985, .12 * s, .415), (.985, .392 * s, .415), .095, .085, k, 'p_silver') for s in (1, -1)]
    o.append(tube([(.40, .182, .295), (-.10, .205, .375)], .05, (6, 3)[D - 1], 'p_silver')); ax = V3(WB, 0, RF); top = V3(1.255, 0, .880); o += [tube([ax + V3(0, .098 * s, 0), top + V3(0, .098 * s, 0)], .024, (4, 3)[D - 1], 'p_silver', caps=False) for s in (1, -1)]
    a = np.radians((30, 62, 95, 130, 165) if D == 1 else (30, 95, 160)); V = [V3(WB + (RF + .03) * math.cos(q), y, RF + (RF + .03) * math.sin(q)) for q in a for y in (-.073, .073)]; o.append(Geo(V, [(2 * i, 2 * i + 1, 2 * i + 3, 2 * i + 2) for i in range(len(a) - 1)], 'p_white', 80)); o[-1] = face_dir(o[-1], (-.2, 0, 1))
    o += both(tube([(1.0, .05, 1.07), (.90, .25, 1.09), (.795, .395, 1.062)] if D == 1 else [(1.0, .05, 1.07), (.795, .395, 1.062)], .016, 3, 'p_dull', caps=False))
    if D == 1: o += both(tube([(.46, .15, .34), (.10, .15, .36), (0, .11, RR)], .03, 4, 'p_dull', caps=False), Geo([(.90, .195, .24), (1.20, .195, .30), (1.13, .195, .345), (.80, .195, .29)], [(0, 1, 2, 3)], 'p_white', 180))
    return [g.on('body') for g in flat(o)]
def rider_far(D, gc):
    o = []; n = (8, 5)[D - 1]; el = lambda c, a, b, t=0: [V3(*c) + V3(a * math.cos(q), b * math.sin(q), t * math.cos(q)) for q in (np.arange(n) + .5) * 2 * math.pi / n]
    N_, B_, Y_ = 'p_navy', 'p_vest', 'p_band'
    if D == 1: o += skin([el((.21, 0, .86), .13, .165), el((.215, 0, 1.00), .135, .172), el((.230, 0, 1.045), .150, .186), el((.236, 0, 1.095), .150, .188), el((.258, 0, 1.25), .150, .196), el((.285, 0, 1.40), .115, .190), el((.300, 0, 1.455), .060, .075), el((.315, 0, 1.52), .05, .05)], [N_, 'p_black', Y_, B_, B_, N_, N_], (None, None)) + [sign_('nav', (.414, 0, 1.305), (0, 1, 0), (.05, 0, 1), .225, .058), sign_('nav', (.106, 0, 1.315), (0, -1, 0), (.12, 0, 1), .225, .058)]
    else: o += skin([el((.21, 0, .86), .13, .165), el((.225, 0, 1.03), .145, .18), el((.235, 0, 1.11), .150, .19), el((.285, 0, 1.40), .12, .20), el((.31, 0, 1.50), .05, .05)], [N_, Y_, B_, N_])
    m = (5, 3)[D - 1]
    def limb_(P, R, mats): 
        r = []
        for i, (p, q) in enumerate(zip(P, R)): d = unit(V3(*P[min(i + 1, len(P) - 1)]) - V3(*P[max(i - 1, 0)])); u, v, _ = basis(d); r.append([V3(*p) + (u * math.cos(a) + v * math.sin(a)) * q for a in np.arange(m) * 2 * math.pi / m])
        return skin(r, mats, (None, mats[-1]))
    S_, E_ = V3(.300, .190, 1.395), V3(.500, .345, 1.135); H_ = gc + V3(-.05, 0, .01); mixp = lambda a, b, t: a * (1 - t) + b * t
    o += both(limb_([S_, mixp(S_, E_, .46), mixp(S_, E_, .58), E_, mixp(E_, H_, .42), mixp(E_, H_, .56), H_], [.068, .063, .062, .054, .046, .045, .036], [N_, Y_, N_, N_, Y_, N_]) if D == 1 else limb_([S_, E_, H_], [.068, .056, .040], [N_, N_]), block(gc, (.085, .10, .07), dict(f='p_glove', b='p_glove', s='p_glove', t='p_glove') if D == 1 else dict(f='p_glove', t='p_glove')))
    K_, A_ = V3(.610, .262, .835), V3(.440, .262, .440); o += both(limb_([(.24, .11, .895), K_ + V3(-.03, 0, .01), K_ + V3(-.015, 0, -.06), A_ + V3(.03, 0, .10), (.43, .255, .37)], [.10, .070, .068, .060, .050], [N_, N_, N_, 'p_boot']), block((.50, .262, .350), (.24, .085, .06), dict(f='p_boot', s='p_boot', t='p_boot', b='p_boot')))
    c = V3(.350, 0, 1.612); e = lambda z, a, b, x=0: el(c + V3(x - .006, 0, z), a, b)
    o += skin([e(-.125, .095, .095, -.03), e(-.03, .138, .120), e(.05, .139, .120), e(.115, .088, .076), e(.148, .03, .028)] if D == 1 else [e(-.12, .10, .10, -.02), e(.03, .140, .122), e(.148, .04, .04)], ['p_blue', 'p_white', 'p_white', 'p_white'] if D == 1 else ['p_white', 'p_white'], (None, 'p_white'))
    w = .07; o.append(face_dir(Geo([c + V3(x, y, z) for x, y, z in ((.118, -w, .035), (.118, w, .035), (.105, w, -.085), (.105, -w, -.085), (.148, 0, .035), (.140, 0, -.095))], [(0, 4, 5, 3), (4, 1, 2, 5)], 'p_skin', 60), (1, 0, 0)))
    if D == 1: o.append(face_dir(Geo([c + V3(x, y, z) for x, y, z in ((.120, -w, .025), (.120, w, .025), (.119, w, -.005), (.119, -w, -.005), (.153, 0, .025), (.152, 0, -.005))], [(0, 4, 5, 3), (4, 1, 2, 5)], 'p_shade', 60), (1, 0, 0)))
    return [g.on('pas%d' % D) for g in flat(o)]

# ---------------------------------------------------------------- to files
N_SOFT, N_RIDER = 2800, 2600
def dull(g, D=0):
    """All dull things in one piece with their colour in the corners; nothing here is dusty."""
    r = {}
    for (n, m), (P, N, U, c) in tidy(g).items():
        c = np.repeat(np.asarray(c, float).reshape(len(P), -1), 3, 1)[:, :3]
        m = {'p_boot': 'p_black', 'p_shade': 'p_black', 'p_engine': 'p_silver2', 'p_disc': 'p_silver', 'p_lampw': 'p_lampw'}.get(m, m)
        if D: m = {'p_silver2': 'p_silver', 'p_black': 'p_dull', 'p_boot': 'p_dull', 'p_shade': 'p_dull', 'p_alloy': 'p_silver'}.get(m, m)
        if m in DULL: c = c * np.array(MATS[m]['color']) / .17; m = 'p_dark'
        e = (P, N, U, c, np.zeros(len(P))); k = (n, m); r[k] = e if k not in r else tuple(np.concatenate([a, b]) for a, b in zip(r[k], e))
    return r
def rename(path, names, axis=(0, 0, 1)):
    """lod0, lod1 .. of the writer get other names; every part that is switched on and off needs extras.axis to stay a part of its own in ground3d.js."""
    b = open(path, 'rb').read(); n = struct.unpack('<I', b[12:16])[0]; J = json.loads(b[20:20 + n]); B = b[28 + n:]
    for o in J['nodes']:
        if o['name'] in names: o['name'] = names[o['name']]; J['meshes'][o['mesh']]['name'] = o['name']; o['extras'] = dict(axis=list(axis))
    js = json.dumps(J, separators=(',', ':')).encode(); js += b' ' * (-len(js) % 4); open(path, 'wb').write(struct.pack('<III', 0x46546C67, 2, 28 + len(js) + len(B)) + struct.pack('<II', len(js), 0x4E4F534A) + js + struct.pack('<II', len(B), 0x004E4942) + B); print(os.path.basename(path), os.path.getsize(path), 'bytes')
def count(f): r = {}; [r.__setitem__(n, r.get(n, 0) + len(v[0]) // 3) for (n, m), v in f.items()]; return r

def tidy(gr):
    """Corners that lie on one point and look nearly the same way share their normal and their light: fewer corners in the file."""
    out = {}
    for k, (P, N, U, C) in gr.items():
        lim = -.05 if k[1] in DULL else .55 if k[1] in ('p_silver', 'p_black', 'p_alloy', 'head', 'tail', 'left', 'right') else .88; _, inv = np.unique(np.round(P, 4), axis=0, return_inverse=True); inv = inv.reshape(-1); od = np.argsort(inv, kind='stable'); N, C = N.copy(), np.array(C, float); cut_ = np.flatnonzero(np.diff(inv[od])) + 1
        for l in np.split(od, cut_):
            l = list(l)
            while l:
                n = N[l[0]]; c = [i for i in l if N[i] @ n > lim]; l = [i for i in l if i not in c] if c else l[1:]
                if c: N[c] = unit(N[c].mean(0)); C[c] = C[c].mean(0)
        out[k] = (P, N, U, C)
    return out
def moto():
    gs, (gc, gd) = bike(); gs = [g.on('body') for g in flat(gs)]; rd = rider(gc, gd); g = gather(gs); num = lambda l: sum(len(q.F) for q in l); r = gather(rd); sf = [q for q in gs if getattr(q, 'soft', 0)]; hd = [q for q in gs if not getattr(q, 'soft', 0)]; print('smooth skins', num(sf), 'hard parts', num(hd), 'rider', num(rd))
    sd = ao_colors({**{('soft', k[1]): v for k, v in gather(sf).items()}, **gather(hd)}, (), rays=28, dist=.6, floor=.25); al = ao_colors({**g, **r}, (), rays=20, dist=.5, floor=.30); forms = []
    wh = lambda D: {n: gather([p.move(x, 0, R).on(n) for p in flat(wheel(R, w, rim, D, n == 'wheel_f'))]) for n, R, w, rim, x in (('wheel_f', RF, .120, .222, WB), ('wheel_r', RR, .175, .222, 0))}
    f = {k: (P, N, U, sd[k]) for k, (P, N, U) in gather(hd).items()}
    for k, v in reduce({k: (P, N, U, sd[('soft', k[1])]) for k, (P, N, U) in gather(sf).items()}, N_SOFT).items(): f[k] = v if k not in f else tuple(np.concatenate([x, y]) for x, y in zip(f[k], v))
    f.update({('pas0', k[1]): v for k, v in reduce({k: (P, N, U, al[k]) for k, (P, N, U) in r.items()}, N_RIDER, .008).items()})
    for n, w in wh(0).items(): s = ao_colors(w, (), rays=20, dist=.4, floor=.3); f.update({k: (P, N, U, s[k]) for k, (P, N, U) in w.items()})
    forms.append(dull(f)); print('lod0', count(forms[0]))
    for D in (1, 2):
        g, r = gather(bike_far(D)), gather(rider_far(D, gc)); s1 = ao_colors(g, (), rays=16, dist=.5, floor=.4); s2 = ao_colors({**g, **r}, (), rays=12, dist=.4, floor=.45); out = {k: (P, N, U, s1[k]) for k, (P, N, U) in g.items()}; out.update({k: (P, N, U, s2[k]) for k, (P, N, U) in r.items()})
        for n, w in wh(D).items():
            s = ao_colors(w, (), rays=8, dist=.4, floor=.5)
            for k, (P, N, U) in w.items(): e = ('body', k[1]); v = (P, N, U, s[k]); out[e] = v if e not in out else tuple(np.concatenate([x, y]) for x, y in zip(out[e], v))
        forms.append(dull(out, D)); print('lod%d' % D, count(forms[-1]))
    p = os.path.join(OUT, 'police-moto.glb'); T.write(p, forms, dict(wheel_f=(WB, 0, RF), wheel_r=(0, 0, RR))); print(os.path.getsize(p), 'bytes')

# ---------------------------------------------------------------- the police saloon: an overlay for car.glb
class Skin(Shell):
    """The painted skin of a finished file, cut without moving a corner: what is taken from it lies exactly on the same triangles."""
    def __init__(s, P, N):
        V, ix, inv = np.unique(np.round(P, 5), axis=0, return_index=True, return_inverse=True); F = inv.reshape(-1, 3); ok = (F[:, 0] != F[:, 1]) & (F[:, 1] != F[:, 2]) & (F[:, 0] != F[:, 2]); s.V, s.F = V, F[ok]; s.A, s.T = V.copy(), s.F.copy(); s.AN = np.zeros_like(V); np.add.at(s.AN, inv.reshape(-1), N); s.AN = unit(s.AN); s.tree = BVHTree.FromPolygons(V.tolist(), s.T.tolist()); s.half = False; s.tag = np.array(['paint'] * len(s.F), dtype=object)
    def snap(s, V): return V
RIGHT = ((1, 0, 0), (0, 0, 1))
def letters(txt, w, h, track=.06):
    """Outlines of plain heavy letters built from a few strokes: [(outer, [holes])], all within w x h round the middle; flat shapes with few corners."""
    def ell_(cx, cy, a, b, n, a0=0., a1=360.): return [(cx + a * math.cos(t), cy + b * math.sin(t)) for t in np.radians(np.linspace(a0, a1, n, endpoint=a1 - a0 < 360))]
    t = .27; G = {}
    def sq(cx, cy, a, b, n, e=.72): return [(cx + a * np.sign(math.cos(q)) * abs(math.cos(q)) ** e, cy + b * np.sign(math.sin(q)) * abs(math.sin(q)) ** e) for q in np.linspace(0, 2 * math.pi, n, endpoint=False)]
    G['P'] = (.76, [(0, 0), (t, 0), (t, .34)] + [(.44, .34), (.60, .375), (.72, .48), (.76, .67), (.72, .86), (.60, .965), (.44, 1)] + [(0, 1)], [[(t, .55), (.40, .55), (.475, .59), (.49, .67), (.475, .75), (.40, .79), (t, .79)]])
    G['O'] = (.90, sq(.45, .5, .45, .515, 20), [sq(.45, .5, .185, .285, 14)]); G['L'] = (.64, [(0, 0), (.64, 0), (.64, .22), (t, .22), (t, 1), (0, 1)], []); G['I'] = (t, [(0, 0), (t, 0), (t, 1), (0, 1)], []); G['E'] = (.66, [(0, 0), (.66, 0), (.66, .21), (t, .21), (t, .395), (.61, .395), (.61, .60), (t, .60), (t, .79), (.655, .79), (.655, 1), (0, 1)], [])
    o = ell_(.45, .5, .45, .515, 15, 38, 322); i = ell_(.45, .5, .185, .285, 11, 322, 38); G['C'] = (.86, [(.865, .665)] + o[1:-1] + [(.865, .335), (.605, .335)] + i[1:-1] + [(.605, .665)], [])
    W = sum(G[c][0] for c in txt) + track * (len(txt) - 1) * 1.6; r = []; x = 0
    for c in txt: g = G[c]; f = lambda P: np.array([((x + p[0]) / W * w - w / 2, (p[1] - .5) * h) for p in P]); r.append((f(g[1]), [f(q) for q in g[2]])); x += g[0] + track * 1.6
    return r
def on_skin(sk, F_, txt, c, w, h, tag, region=None, shear=0.):
    for o, hs in letters(txt, w, h):
        m = lambda P: np.array([(c[0] + x, c[1] + y + shear * x) for x, y in P]); sk.knife(F_, m(o), tag, only=['paint'], region=region)
        for q in hs: sk.knife(F_, m(q), 'paint', only=[tag], region=region)
BAR = dict(x=.96, z=1.560, w=1.16); GRILLE = (.250, .667)
def lightbar(D, zr_):
    """Slim bar across the roof: dark base, blue on the right half, red on the left, a clear piece in the middle."""
    o = []; x, z, W = BAR['x'], BAR['z'], BAR['w']; sec = lambda y, k, a, b, c=.0: [(x + .135 * k, y, a), (x + .145 * k, y, (a + b) / 2), (x + .115 * k, y, b), (x - .115 * k, y, b), (x - .145 * k, y, (a + b) / 2), (x - .135 * k, y, a)]
    if D:
        q = lambda y, a, b: [(x + .14, y, a), (x + .115, y, b), (x - .115, y, b), (x - .14, y, a)]
        o += skin([q(-W / 2, z - .045, z + .032), q(-.09, z - .045, z + .036), q(.09, z - .045, z + .036), q(W / 2, z - .045, z + .032)], [['p_lamp', 'p_lamp', 'p_lamp', 'p_dull'], ['p_grey', 'p_grey', 'p_grey', 'p_dull'], ['p_red', 'p_red', 'p_red', 'p_dull']], ('p_lamp', 'p_red')); return o
    o.append(loft([sec(y, k, z - .040, z - .012 - (1 - k) * .02) for y, k in ((-W / 2 + .005, .72), (-W / 2 + .05, 1), (W / 2 - .05, 1), (W / 2 - .005, .72))], 'p_black', angle=35))
    segs = [(-W / 2 + .012, -.40, 'p_lamp'), (-.392, -.235, 'p_lamp'), (-.227, -.075, 'p_lamp'), (-.067, .067, 'p_clearl'), (.075, .227, 'p_red'), (.235, .392, 'p_red'), (.40, W / 2 - .012, 'p_red')]
    for a, b, m in segs:
        k0, k1 = (.74, 1) if a < -.5 else (1, 1), 0; k0 = (.74, .95, .95) if a < -.5 else (.95, .95, .95); ys = (a, a + .05 if a < -.5 else (a + b) / 2, b); k0 = k0 if b < .5 else (.95, .95, .74); ys = ys if b < .5 else (a, b - .05, b); o.append(loft([sec(y, k, z - .014, z + .034 - (1 - k) * .05) for y, k in zip(ys, k0)], m, angle=35))
        for s in (1, -1): u_ = [(x + s * .1365, y, h) for y, h in ((a + .022 + (.03 if a < -.5 else 0), z + .001), (b - .022 - (.03 if b > .5 else 0), z + .001), (b - .022 - (.03 if b > .5 else 0), z + .019), (a + .022 + (.03 if a < -.5 else 0), z + .019))]; o.append(face_dir(Geo([(p[0] - s * .0, p[1], p[2]) for p in u_], [(0, 1, 2, 3)], {'p_lamp': 'p_lampw', 'p_red': 'p_redw', 'p_clearl': 'p_white'}[m], 180), (s, 0, 0)))
    for y in (.43, -.43):
        zt = [zr_(x + d, y + e) for d in (.055, -.055) for e in (.045, -.045)]; lo = min(zt) - .003; o += [loft([[(x + .075, y - .055, lo), (x + .075, y + .055, lo), (x - .075, y + .055, lo), (x - .075, y - .055, lo)], [(x + .045, y - .035, z - .038), (x + .045, y + .035, z - .038), (x - .045, y + .035, z - .038), (x - .045, y - .035, z - .038)]], 'p_dull', angle=30)]
    return o
lit('p_clearl', (.62, .64, .66), .10); lit('p_redw', (1., .22, .16), .12); lit('k_blue', BLUE, .30)
def cells(F_, sk, x0, x1, za, slope, h, tag, n, rows, region=None):
    """Chequer: every other field of a band of rows x n. The band goes straight from (x0, za) with this slope."""
    s = 1 if F_ is RIGHT else -1; z = lambda x, r: za + slope * (x - x0) - h / 2 + h * r / rows; sk.knife(F_, np.array([(s * x0, z(x0, 0)), (s * x1, z(x1, 0)), (s * x1, z(x1, rows)), (s * x0, z(x0, rows))]), 'band', only=['paint'], region=region)
    for x in np.linspace(x0, x1, n + 1)[1:-1]: sk.cut((x, 0, 0), (1, 0, 0), ['band'])
    for r in range(1, rows): sk.cut((x0, 0, z(x0, r)), (-slope, 0, 1), ['band'])
    def odd(c): i = np.floor((c[:, 0] - x0) / (x1 - x0) * n).astype(int); j = np.floor((c[:, 2] - z(c[:, 0], 0)) / h * rows).astype(int); return (i + j) % 2 == 0
    # a field where the skin is almost flat is one quad; only the others are cut out of the skin
    side = -s; quads = []; flat_ = set(); hit = lambda x, z_: sk.tree.ray_cast(Vector((x, side * 2, z_)), Vector((0, -side, 0)))[0]; X = np.linspace(x0, x1, n + 1)
    for i in range(n):
        for j in range(rows):
            if (i + j) % 2: continue
            G = [[hit(X[i] + (X[i + 1] - X[i]) * a, z(X[i] + (X[i + 1] - X[i]) * a, j + b)) for a in np.linspace(.001, .999, 7)] for b in np.linspace(.001, .999, 7)]
            if any(q is None for w in G for q in w): continue
            Y = np.array([[q.y * side for q in w] for w in G]); a, b = np.meshgrid(np.linspace(0, 1, 7), np.linspace(0, 1, 7)); up, lo = a >= b, a < b
            f = np.where(up, Y[0, 0] + a * (Y[0, 6] - Y[0, 0]) + b * (Y[6, 6] - Y[0, 6]), Y[0, 0] + b * (Y[6, 0] - Y[0, 0]) + a * (Y[6, 6] - Y[6, 0])); d = Y - f
            if d.max() > .0012 or d.min() < -.0030: continue
            V = np.array([G[0][0], G[0][6], G[6][6], G[6][0]]); N = sk.normals(V); flat_.add((i, j)); quads.append(Geo(V + N * .0024, [(0, 1, 2, 3) if side < 0 else (3, 2, 1, 0)], 'k_blue', N=N))
    def odd(c, all_=odd): i = np.floor((c[:, 0] - x0) / (x1 - x0) * n).astype(int); j = np.floor((c[:, 2] - z(c[:, 0], 0)) / h * rows).astype(int); return all_(c) & np.array([(a, b) not in flat_ for a, b in zip(i, j)], bool)
    print('chequer fields', n * rows // 2, 'flat', len(quads)); sk.retag(odd, tag, ['band']); sk.retag(lambda c: np.ones(len(c), bool), 'paint', ['band']); return quads
def foil(p, mat, push, deg=1.6):
    """A patch of the skin with flat neighbours joined, `push` outside the skin; every corner left is a corner of the skin with its own normal."""
    bm = bmesh.new(); vs = [bm.verts.new(v) for v in p.V];
    for f in p.F:
        try: bm.faces.new([vs[i] for i in f])
        except ValueError: pass
    tag = bm.verts.layers.int.new('i')
    for i, v in enumerate(bm.verts): v[tag] = i
    bmesh.ops.dissolve_limit(bm, angle_limit=math.radians(deg), use_dissolve_boundaries=False, verts=bm.verts[:], edges=bm.edges[:]); bmesh.ops.triangulate(bm, faces=bm.faces[:], quad_method='BEAUTY', ngon_method='BEAUTY'); F = np.array([[v[tag] for v in f.verts] for f in bm.faces]); bm.free()
    return Patch(p.sh, p.V, F, p.N).geo(mat, push)
def kit():
    c = load(os.path.join(OUT, 'car.glb')); P, N = c[('body', 'paint')][:2]; sk = Skin(P, N); near = []; roof = lambda x, y: sk.tree.ray_cast(Vector((x, y, 3)), Vector((0, 0, -1)))[0].z; flank = lambda q: np.abs(q[:, 1]) > .55
    zb = lambda x: .500 + .012 * (x - 1.4)
    for F_ in (SIDE, RIGHT):
        near += cells(F_, sk, .452, 2.348, zb(.452), .012, .186, 'chk', 30, 3, flank); near += cells(F_, sk, -.960, -.455, .596, -.05, .186, 'chk', 8, 3, flank)
        s = 1 if F_ is RIGHT else -1; on_skin(sk, F_, 'POLICE', (s * 1.690, .724), .880, .165, 'word', flank)
    TOPF = ((0, 1, 0), (-1, 0, 0)); on_skin(sk, TOPF, 'POLICE', (0, -3.055), .900, .185, 'word', lambda q: (q[:, 0] > 2.6) & (q[:, 2] > .8)); [on_skin(sk, REAR, 'POLICE', (0, z_), w_, h_, 'word', lambda q: q[:, 0] < -.85) for z_, w_, h_ in ((.9045, .400, .052), (.585, .860, .150))]
    for t_ in ('chk', 'word'): near.append(foil(sk.patch(t_, False), 'k_blue', .0020))
    near += lightbar(0, roof)
    al = [k for k in c if k[0] == 'body' and k[1] not in ('clear',)]; fr_ = BVHTree.FromPolygons(np.concatenate([c[k][0] for k in al]).tolist(), np.arange(sum(len(c[k][0]) for k in al)).reshape(-1, 3).tolist()); pos = {}
    for s in (1, -1):
        y, z = GRILLE[0] * s, GRILLE[1]; x = max(fr_.ray_cast(Vector((6, y + e, z + d)), Vector((-1, 0, 0)))[0].x for e in (-.05, 0, .05) for d in (-.02, 0, .02)); d = unit(V3(1, .22 * s, 0)); u = unit(np.cross((0, 0, 1), d)); Mx = np.stack([d, u, V3(0, 0, 1)], 1); q = V3(x + .006, y, z); pos[s] = q + d * .016
        near += [box((0, 0, 0), (.046, .126, .046), .007, 1, 'p_black').xf(Mx, q - d * .014), VL.box((0, 0, 0), (.016, .108, .030), .004, 1, 'p_lamp').xf(Mx, q + d * .010)] + [plate([(-.014, -.009), (.014, -.009), (.014, .009), (-.014, .009)], (q + d * .0185 + u * k * .034, u, (0, 0, 1)), 0, 'p_lampw') for k in (-1, 0, 1)]
    print('grille lamps', {k: v.round(3).tolist() for k, v in pos.items()})
    # some way off: one band, words as pictures, laid over the outermost of both simpler skins
    f = load(os.path.join(OUT, 'traffic-far-car.glb')); tr = [BVHTree.FromPolygons(f[k][0].tolist(), np.arange(len(f[k][0])).reshape(-1, 3).tolist()) for k in f if k[0] == 'lod1' or k[1] == 'paint'] + [fr_]; far = []
    def ray(o_, d_):
        h = [t_.ray_cast(Vector(o_), Vector(d_)) for t_ in tr]; h = [q for q in h if q[0] is not None]; return min(h, key=lambda q: q[3])[0]
    def sheet_(cell, F_, us, vs, out, U0, flip=False):
        u_, v_ = V3(*F_[0]), V3(*F_[1]); d = np.cross(u_, v_); G = [np.array(ray(u_ * a + v_ * b(a) + d * 6, -d)) + d * out for b in vs for a in us]; n = len(us); g = Geo(G, [(i * n + j, i * n + j + 1, (i + 1) * n + j + 1, (i + 1) * n + j) for i in range(len(vs) - 1) for j in range(n - 1)], 'x', 180); x0, y0, x1, y1 = CELL[cell]; q = g.V[g.F]; a = (q @ u_ - us[0]) / (us[-1] - us[0]); lo = np.array([vs[0](t_) for t_ in (q @ u_).ravel()]).reshape(a.shape); hi = np.array([vs[-1](t_) for t_ in (q @ u_).ravel()]).reshape(a.shape); b = np.clip((q @ v_ - lo) / (hi - lo), 0, 1)
        g.uv = np.stack([(x0 + .5 + (U0[0] + (U0[1] - U0[0]) * a) * (x1 - x0 - 1)) / 1024, 1 - (y1 - .5 - b * (y1 - y0 - 1)) / 256], -1); g.mat = 'p_marks'; return face_dir(g, d)
    for F_ in (SIDE, RIGHT):
        s = 1 if F_ is RIGHT else -1; X = np.array([.455, .90, 1.40, 1.90, 2.345]) * s; X = np.sort(X); far.append(sheet_('chk', F_, X, [lambda a, s=s: zb(a * s) - .093, lambda a, s=s: zb(a * s) + .093], .007, (0, .625))); X = np.sort(np.array([-.945, -.70, -.46]) * s); far.append(sheet_('chk', F_, X, [lambda a: .490, lambda a: .676], .007, (0, .1667)))
        X = np.sort(np.array([1.25, 1.70, 2.13]) * s); far.append(sheet_('bw', F_, X, [lambda a: .628, lambda a: .815], .007, (0, 1)))
    far.append(sheet_('bw', TOPF, np.linspace(-.46, .46, 5), [lambda a: -3.16, lambda a: -2.95], .007, (0, 1))); far.append(sheet_('bw', REAR, np.linspace(-.44, .44, 5), [lambda a: .495, lambda a: .675], .008, (0, 1)))
    far += lightbar(1, roof) + [g for s in (1, -1) for g in block(pos[s] - V3(.012, 0, 0), (.03, .115, .036), dict(f='p_lamp', s='p_dull', t='p_dull'))] + [g for y in (.43, -.43) for g in block((BAR['x'], y, 1.492), (.11, .08, .06), dict(f='p_dull', b='p_dull', s='p_dull'))]
    forms = []
    for l in (near, far): g = gather([q.on('body') for q in flat(l)]); sd = ao_colors(g, (), rays=16, dist=.15, floor=.5, ground=False); forms.append(dull({k: (P, N, U, sd[k] if k[1] not in ('k_blue', 'p_marks') else np.ones(len(P))) for k, (P, N, U) in g.items()}))
    print('kit', [count(q) for q in forms]); p = os.path.join(OUT, 'police-kit.glb'); T.write(p, forms, {}); rename(p, dict(lod0='kit_near', lod1='kit_far'))

# ---------------------------------------------------------------- the camera on a pole, for red lights and streets with one direction
for n_, c_, r_, m_ in (('w_galv', (.52, .53, .54), .40, .55), ('w_case', (.44, .45, .455), .42, .05), ('w_hood', (.70, .71, .71), .40, 0), ('w_dark', (.022, .024, .026), .5, 0), ('w_glass', (.012, .016, .030), .05, 0), ('w_ring', (.16, .165, .17), .35, .4), ('w_flash', (.80, .82, .84), .18, 0), ('w_amber', (.85, .30, .015), .15, 0), ('w_foot', (.42, .40, .37), .92, 0)): lit(n_, c_, r_, m_)
WATCH = dict(flash=(.60, -.105, 3.135), lens=((.60, .075, 3.195), (.60, .075, 3.085)), amber=(.60, -.105, 3.020))
def watch_(D):
    o = []; n = (12, 6)[D]; c = V3(.325, 0, 3.15); B = VL.box
    o += [B((0, 0, -.08), (.46, .46, .44), 0, 1, 'w_foot')]
    o.append(orient(lathe([(0, .12), (.058, .12), (.050, 3.38), (.046, 3.40), (0, 3.404)] if not D else [(.058, .12), (.050, 3.40), (0, 3.404)], (0, 0, 0), (0, 0, 1), n, 'w_galv', 40)))
    if not D:
        o += [B((0, 0, .150), (.25, .25, .018), 0, 1, 'w_galv')] + [VL.cyl((.095 * a, .095 * b, .155), (.095 * a, .095 * b, .195), .012, seg=4, mat='w_ring') for a in (1, -1) for b in (1, -1)]
        o += [B((.0575, 0, .62), (.012, .075, .24), 0, 1, 'w_galv'), VL.cyl((.060, .022, .62), (.067, .022, .62), .007, seg=6, mat='w_ring')]           # the small door of the pole
        for z in (3.04, 3.26): o += [orient(lathe([(.051, z - .02), (.062, z - .02), (.062, z + .02), (.051, z + .02)], (0, 0, 0), (0, 0, 1), 8, 'w_ring', 60)), B((.085, 0, z), (.06, .09, .032), 0, 1, 'w_ring')]
        o += [tube([(.03, .052, 2.93), (.10, .075, 2.90), (.16, .07, 2.95), (.17, .06, 2.99)], .010, 6, 'w_dark')]
    else: o.append(B((.08, 0, 3.15), (.08, .09, .25), 0, 1, 'w_ring'))
    # housing .50 long, hood that reaches over the front
    fx = .585; o.append(B((.340, 0, 3.140), (.48, .360, .300), 0 if D else .014, 2, 'w_case'))
    if D: o.append(B((.365, 0, 3.308), (.56, .400, .022), 0, 1, 'w_hood')); o += [B((.365, s * .192, 3.215), (.56, .014, .18), 0, 1, 'w_hood') for s in (1, -1)]
    else:
        hood = lambda x, e, low: [(x, -.200 + e, low), (x, -.200 + e, 3.300 - e), (x, -.180, 3.326 - e), (x, .180, 3.326 - e), (x, .200 - e, 3.300 - e), (x, .200 - e, low)]
        V = hood(.085, 0, 3.130) + hood(.640, 0, 3.190) + hood(.085, .010, 3.130) + hood(.640, .010, 3.190); F = [(i, i + 1, i + 7, i + 6) for i in range(5)] + [(i + 12, i + 18, i + 19, i + 13) for i in range(5)] + [(6 + i, 7 + i, 19 + i, 18 + i) for i in range(5)] + [(i, i + 12, i + 13, i + 1) for i in range(5)] + [(0, 6, 18, 12), (5, 17, 23, 11)]
        o.append(orient(Geo(V, F, 'w_hood', 35))); o.append(B((.340, 0, 2.985), (.34, .22, .016), 0, 1, 'w_ring'))
    o.append(B((fx - .002, 0, 3.135), (.012, .335, .262), 0 if D else .004, 1, 'w_dark')); X = fx + .004
    for (x, y, z), r in zip(WATCH['lens'], (.046, .036)):
        if D: o.append(face_dir(lathe([(0, .004), (r, .004)], (X, y, z), (1, 0, 0), 6, 'w_glass', 60), (1, 0, 0))); continue
        o += [face_dir(lathe([(r + .008, 0), (r + .008, .014), (r, .018), (r - .004, .004)], (X, y, z), (1, 0, 0), 14, 'w_ring', 60), (1, 0, 0)), face_dir(lathe([(r - .004, .005), (r * .55, .010), (0, .012)], (X, y, z), (1, 0, 0), 14, 'w_glass', 60), (1, 0, 0))]
    x, y, z = WATCH['flash']; q = lambda w, h: [(-w, -h), (w, -h), (w, h), (-w, h)]; o.append(plate(q(.062, .068), ((X + .006, y, z + .02), (0, 1, 0), (0, 0, 1)), .010, 'w_flash', 0 if D else .003))
    if not D: o += [B((X + .0, y, z + .02 + s * .074), (.016, .140, .008), 0, 1, 'w_ring') for s in (1, -1)] + [B((X + .0, y + s * .067, z + .02), (.016, .008, .140), 0, 1, 'w_ring') for s in (1, -1)] + [plate([(-.062, -.0012), (.062, -.0012), (.062, .0012), (-.062, .0012)], ((X + .0098, y, z + .02 + k * .034), (0, 1, 0), (0, 0, 1)), 0, 'w_ring') for k in (-1, 0, 1)]
    x, y, z = WATCH['amber']; o.append(face_dir(lathe([(0, .012), (.011, .009), (.014, 0)] if not D else [(0, .008), (.016, .006)], (X, y, z + .015), (1, 0, 0), 8 if not D else 4, 'w_amber', 60), (1, 0, 0)))
    return [g.on('body') for g in flat(o)]
def watch():
    forms = []
    for D in (0, 1): g = gather(watch_(D)); sd = ao_colors(g, (), rays=40, dist=.5, floor=.3); forms.append(dull({k: (P, N, U, sd[k]) for k, (P, N, U) in g.items()}))
    print('watch', [count(q) for q in forms]); p = os.path.join(WORLD, 'watch.glb'); T.write(p, forms, {}); rename(p, dict(lod0='watch_near', lod1='watch_far'), (0, 1, 0))

# ---------------------------------------------------------------- reading back and pictures
def load(path):
    """Everything from the finished file, as the game reads it: {(node, material): (P, N, U, C)} in the space of the model; fills MATS."""
    b = open(path, 'rb').read(); n = struct.unpack('<I', b[12:16])[0]; J = json.loads(b[20:20 + n]); B = b[28 + n:]; D = {5120: 'i1', 5121: 'u1', 5122: '<i2', 5123: '<u2', 5125: '<u4', 5126: '<f4'}; W = dict(SCALAR=1, VEC2=2, VEC3=3, VEC4=4); out = {}
    def acc(i):
        a = J['accessors'][i]; v = J['bufferViews'][a['bufferView']]; t = np.dtype(D[a['componentType']]); w = W[a['type']]; r = np.ndarray((a['count'], w), t, B, v.get('byteOffset', 0) + a.get('byteOffset', 0), (v.get('byteStride', t.itemsize * w), t.itemsize)).astype(float); return np.maximum(r / np.iinfo(t).max, -1) if a.get('normalized') else r
    for o in J['nodes']:
        for p in J['meshes'][o['mesh']]['primitives']:
            m = J['materials'][p['material']]; a = p['attributes']; i = acc(p['indices']).astype(int).ravel(); q = dict(m['extras']); f = m['pbrMetallicRoughness']['baseColorFactor']; q['color'] = f[:3]; q['alpha'] = f[3]; nm = m['name']; MATS[nm] = q; turn_ = np.array([-1, 1, -1.]) if o.get('rotation') == [0, 1, 0, 0] else 1.
            P = acc(a['POSITION'])[:, :3] * o.get('scale', [1, 1, 1]) * turn_ + o.get('translation', [0, 0, 0]); N = acc(a['NORMAL'])[:, :3] * turn_; U = acc(a['TEXCOORD_0']) if 'TEXCOORD_0' in a else np.zeros((len(P), 2)); C = acc(a['COLOR_0'])[:, :3] if 'COLOR_0' in a else np.ones((len(P), 3)); out.setdefault((o['name'], nm), []).append((P[i] @ GL, unit(N[i] @ GL), np.c_[U[:, 0], 1 - U[:, 1]][i], C[i]))
    return {k: tuple(np.concatenate(z) for z in zip(*v)) for k, v in out.items()}
def show(groups, nodes, folder=OUT, white=None, move=(0, 0, 0)):
    """Put the nodes of a file that was read into the scene."""
    for (n, m), (P, N, U, C) in groups.items():
        if n not in nodes: continue
        q = MATS[m]; P = P + np.array(move, float); me = bpy.data.meshes.new(n + m); me.from_pydata(P.tolist(), [], np.arange(len(P)).reshape(-1, 3).tolist()); uv = me.uv_layers.new(name='UV'); uv.data.foreach_set('uv', U.astype('f4').ravel()); ca = me.color_attributes.new('Col', 'FLOAT_COLOR', 'CORNER'); c = np.ones((len(P), 4), 'f4'); paint = q['kind'] == 'paint'
        c[:, :3] = (C[:, 1:2] if paint else C) ** 1.; c[:, :3] = c[:, :3] if m in ('p_dark', 'dark') else c[:, :3] ** .5; ca.data.foreach_set('color', c.ravel()); me.polygons.foreach_set('use_smooth', [True] * len(me.polygons)); me.normals_split_custom_set(N.tolist())
        mt = bl_mat(m, white if paint and white else None, ao=False, tex=folder); nt = mt.node_tree
        if q['kind'] != 'glass':
            bs = nt.nodes['Principled BSDF']; L = nt.links; N_ = nt.nodes.new; col = white if paint and white else q['color']; a = N_('ShaderNodeVertexColor'); a.layer_name = 'Col'; mu = N_('ShaderNodeMix'); mu.data_type = 'RGBA'; mu.blend_type = 'MULTIPLY'; mu.inputs[0].default_value = 1; L.new(a.outputs[0], mu.inputs[6]); mu.inputs[7].default_value = (*col, 1); last = mu.outputs[2]
            if q.get('map'):
                im = N_('ShaderNodeTexImage'); im.image = bpy.data.images.load(os.path.join(folder, q['map']), check_existing=True); im.image.colorspace_settings.name = 'Non-Color'; s2 = N_('ShaderNodeMix'); s2.data_type = 'RGBA'; s2.blend_type = 'MULTIPLY'; s2.inputs[0].default_value = 1; L.new(im.outputs[0], s2.inputs[6]); L.new(im.outputs[0], s2.inputs[7]); m2 = N_('ShaderNodeMix'); m2.data_type = 'RGBA'; m2.blend_type = 'MULTIPLY'; m2.inputs[0].default_value = 1; L.new(last, m2.inputs[6]); L.new(s2.outputs[2], m2.inputs[7]); last = m2.outputs[2]
            L.new(last, bs.inputs['Base Color'])
            if q['kind'] in ('lit',) and q['rough'] < .25 and not q.get('metal'): bs.inputs['Coat Weight'].default_value = .5; bs.inputs['Coat Roughness'].default_value = .05
            if m in ('p_lamp', 'p_lampw', 'p_red', 'w_amber'): bs.inputs['Emission Color'].default_value = (*col, 1); bs.inputs['Emission Strength'].default_value = .6
        me.materials.append(mt); ob = bpy.data.objects.new(n + m, me); bpy.context.scene.collection.objects.link(ob)
SHOTS = os.environ.get('POLICE_SHOTS', '/tmp/police-renders')
def scene(): reset(); world(1.0, 3.4, (.45, .55, 1.)); bpy.context.scene.render.threads = os.cpu_count()
def shots(only=()):
    os.makedirs(SHOTS, exist_ok=True); want = lambda n: not only or any(n.startswith(o) or o.startswith(n + '-') for o in only); V = {'front34': ((4.0, 2.25, 1.45), (.72, 0, .72)), 'side': ((.70, 5.0, 1.05), (.70, 0, .78)), 'rear34': ((-2.75, 2.35, 1.60), (.55, 0, .74)), 'right': ((3.1, -3.5, 1.3), (.72, 0, .74)), 'front': ((5.0, 0, 1.15), (.7, 0, .80))}
    f = os.path.join(OUT, 'police-moto.glb')
    if want('moto'):
        g = load(f)
        for nm, nodes in (('moto-alone', ('lod0', 'wheel_f', 'wheel_r')), ('moto-rider', ('lod0', 'wheel_f', 'wheel_r', 'pas0'))):
            if not want(nm) and not any(o.startswith(nm) for o in only): continue
            scene(); show(g, nodes)
            for v, (e, l) in V.items():
                if (not only) or any((nm + '-' + v).startswith(o) for o in only): shoot('%s/%s-%s.png' % (SHOTS, nm, v), e, l, 52, (1000, 760), 24)
    if 'detail' in only:
        g = load(f); scene(); show(g, ('lod0', 'wheel_f', 'wheel_r', 'pas0')); shoot(SHOTS + '/detail-front.png', (2.3, .75, 1.55), (.35, .05, 1.28), 50, (900, 800), 24); shoot(SHOTS + '/detail-hand.png', (.25, 1.5, 1.45), (.75, .2, 1.05), 50, (900, 700), 24); shoot(SHOTS + '/detail-nose.png', (2.7, .9, 1.0), (1.3, .1, .85), 50, (900, 700), 24)
    if want('lods'):
        g = load(f); scene(); [show(g, ('lod%d' % k, 'pas%d' % k), move=(0, 2.2 * (1 - k), 0)) for k in (1, 2)]; show(g, ('lod0', 'wheel_f', 'wheel_r', 'pas0'), move=(0, 2.4, 0)); shoot(SHOTS + '/lods.png', (6.4, 4.6, 2.2), (.4, .2, .75), 45, (1000, 600), 24)
    if want('car'):
        for nm, file, node, kit in (('car', 'car.glb', None, 'kit_near'), ('car-far', 'traffic-far-car.glb', 'lod1', 'kit_far')):
            if only and not any(o == nm or o.startswith(nm + '-') or o == 'car' for o in only): continue
            scene(); c = load(os.path.join(OUT, file)); show(c, [k for k in {n for n, m in c} if k not in ('livery', 'roofsign') and (node is None or k == node)], white=WHITE); show(load(os.path.join(OUT, 'police-kit.glb')), (kit,))
            for v, e, l in (('front34', (7.4, 3.9, 1.75), (1.35, 0, .68)), ('side', (1.3, 8.6, 1.3), (1.3, 0, .72)), ('rear34', (-4.7, 3.6, 1.8), (1.2, 0, .70)), ('right', (6.0, -5.0, 1.7), (1.35, 0, .70)), ('front', (8.5, 0, 1.9), (1.3, 0, .75)), ('rear', (-6.0, -.6, 1.6), (1.3, 0, .72)))[:6 if node is None else 2]:
                if (not only) or 'car' in only or nm in only or nm + '-' + v in only: shoot('%s/%s-%s.png' % (SHOTS, nm, v), e, l, 50, (1000, 620), 24)
    if want('watch'):
        g = load(os.path.join(WORLD, 'watch.glb')); scene(); show(g, ('watch_near',)); show(g, ('watch_far',), move=(0, 1.6, 0)); shoot(SHOTS + '/watch.png', (4.4, 1.5, 2.1), (.1, .8, 1.75), 32, (760, 1000), 24); shoot(SHOTS + '/watch-head.png', (2.0, .75, 3.0), (.3, 0, 3.15), 50, (900, 700), 24)

if __name__ == '__main__':
    a = sys.argv[1:] or ['marks', 'moto', 'kit', 'watch', 'shots']; os.makedirs(VL.WORK, exist_ok=True); reset()
    for i, k in enumerate(a):
        if k == 'shots': shots(a[i + 1:]); break
        reset(); globals()[k]()
