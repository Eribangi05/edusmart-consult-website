"""Truck, minibus (coaster), city bus and the shared driver's cab."""
from vehicles_lib import *
from vehicles_car import shell_from, face_to, face_dir, flipg, fr, on, HL, RL, dens, Sub, door_mirror, text3d, FONT
RSIDE = ((1, 0, 0), (0, 0, 1))
MATS['board'] = dict(kind='lit', color=(.10, .16, .24), rough=.55)
MATS['frame'] = dict(kind='lit', color=(.035, .037, .04), rough=.7)
MATS['wood'] = dict(kind='lit', color=(.20, .13, .075), rough=.9)
MATS['livery'] = dict(kind='lit', color=(.015, .10, .30), rough=.22)
MATS['silver'] = dict(kind='lit', color=(.42, .43, .44), rough=.4, metal=.3)
MATS['seat'] = dict(kind='lit', color=(.05, .075, .14), rough=.95)
MATS['floor'] = dict(kind='lit', color=(.07, .07, .072), rough=.9)
MATS['dashtop'] = dict(kind='lit', color=(.034, .036, .040), rough=.85)
MATS['dashlow'] = dict(kind='lit', color=(.13, .132, .135), rough=.8)
MATS['pillar'] = dict(kind='lit', color=(.36, .355, .34), rough=.9)
MATS['knob_face'] = dict(kind='face', color=(.02, .02, .022), rough=.4)

MATS['brown'] = dict(kind='lit', color=(.062, .034, .022), rough=.4)
MATS['violet'] = dict(kind='lit', color=(.034, .026, .20), rough=.35)

class Plane:
    """Flat stand-in for a shell, so that lettering can also be laid on boards."""
    def __init__(s, axis, at): s.a = axis; s.at = at
    def lift(s, F, pts, far=6):
        u, v = (np.array(q, float) for q in F); d = unit(np.cross(u, v)); P = []
        for a, b in pts: p = u * a + v * b; p[s.a] = s.at; P.append(p)
        return P, [d] * len(P)

def number(sh, F, c, r, lift=.003, num='8'):
    P, N = sh.lift(F, [tuple(c)] + [(c[0] + r * math.cos(a), c[1] + r * math.sin(a)) for a in np.linspace(0, 2 * math.pi, 28, endpoint=False)], 12); V = np.array([p + n * lift for p, n in zip(P, N)])
    g = Geo(V, [(0, i + 1, (i + 1) % 28 + 1) for i in range(28)], 'violet', 180).on('livery'); return [g, text3d(num, r * 1.12, r * .72, F, sh, c, lift + .007, 'white')]

def steel_wheel(R, W, rim, dish=.03, dual=False, seg=28):
    """Outer side +y, with hand holes and nuts; dual adds the inner tyre."""
    h = W / 2; o = [tyre(R, W, rim, seg)]
    o.append(turn([(rim - .03, -h * .8), (rim - .028, h * .45), (rim - .016, h * .82), (rim + .006, h * .86), (rim + .010, h * .7)], seg, 'silver'))
    y0 = -dish if dual else h * .55 ; rr = rim - .028
    o.append(turn([(0, y0 + .02), (rim * .30, y0 + .02), (rim * .42, y0 + .012), (rim * .62, y0 + .03), (rim * .80, y0), (rr, y0 - .03)], seg, 'silver', angle=60))
    for k in range(8): a = 2 * math.pi * k / 8; c = V3(math.cos(a) * rim * .74, y0 + .0165, math.sin(a) * rim * .74); o.append(plate(rpoly([(-.026, -.02), (.026, -.02), (.026, .02), (-.026, .02)], .018, 2), (c, V3(-math.sin(a), 0, math.cos(a)), unit(V3(-math.cos(a), .55, -math.sin(a)))), 0, 'under')); g = o[-1]; o[-1] = face_dir(g, (0, 1, 0))
    for k in range(8): a = 2 * math.pi * (k + .5) / 8; c = V3(math.cos(a) * rim * .5, y0 + .018, math.sin(a) * rim * .5); o.append(cyl(c, c + V3(0, .022, 0), .013, seg=6, mat='steel'))
    o.append(turn([(0, y0 + .085), (rim * .22, y0 + .080), (rim * .27, y0 + .06), (rim * .28, y0 + .01)], 14, 'steel'))
    if dual: o.append(tyre(R, W, rim, seg).move(0, -W * 1.12, 0))
    return o

def boxcage(zs, half, xf, xr, H, rt, rc, xs, bow=.03, crown=.02, rr=None):
    """Rounded box: zs heights of the band rows, half(z), xf(z), xr(z), roof H, roof radius rt, corner radius rc."""
    rr = rr or rc; rows = []; zz = list(zs) + [H - rt, H - rt * .293]
    def row(z, k, ins):
        w = half(min(z, H - rt)) - ins; f = xf(z) - ins * 1.; b = xr(z) + ins; wf = lambda y: f - bow * (y / w) ** 2; wb = lambda y: b + bow * .5 * (y / w) ** 2
        ys = [*np.linspace(0, w - rc - .10, 4), w - rc]; ysr = [*np.linspace(0, w - rr - .10, 4), w - rr]
        F = [(wf(y), y, z) for y in ys] + [(wf(w - rc * .293) - rc * .293, w - rc * .293, z)]
        a_, b_ = wf(w) - rc, wb(w) + rr; m_ = len(xs); S = [(a_, w, z)] + [(a_ - .12 if i == 0 else b_ + .12 if i == m_ - 1 else a_ - .4 - (a_ - b_ - .8) * (i - 1) / max(1, m_ - 3), w, z) for i in range(m_)] + [(b_, w, z)]
        Rr = [(wb(w - rr * .293) + rr * .293, w - rr * .293, z)] + [(wb(y), y, z) for y in ysr[::-1]]; return dict(f=F, s=S, r=Rr)
    for i, z in enumerate(zz): rows.append(row(z, 0, rt * .293 if i == len(zz) - 1 else 0))
    top = rows[-1]; w = half(H - rt); cap = []; f = xf(H) - rt; b = xr(H) + rt; n = len(top['s'])
    for j in range(1, 6):
        q = [w - rt, *np.linspace(w - max(rc, rt) - .10, 0, 4)][j - 1]; r = []
        for i in range(n): x = (f if i == 0 else b if i == n - 1 else top['s'][i][0]); r.append((x - (bow * (q / w) ** 2 if i == 0 else 0), q, H + crown * (1 - (q / w) ** 2)))
        cap.append(r)
    return rows, cap

class BigMap(PaintMap):
    """Left, right, front and rear shown once each; the roof has no picture of its own."""
    def classes(s, N):
        w = np.stack([np.maximum(N[:, 1], 0), np.maximum(-N[:, 1], 0), np.maximum(N[:, 0], 0), np.maximum(-N[:, 0], 0), np.maximum(N[:, 2], 0) * .75], 1); return np.array(['left', 'right', 'front', 'rear', 'top'])[w.argmax(1)]
    def uv(s, g):
        n = unit(g.N.mean(1)); k = s.classes(n); P = g.V[g.F]; uv = np.zeros((len(g.F), 3, 2)); uv[:] = s.white
        for q in s.isl:
            m = k == q
            if m.any(): uv[m] = s.px(q, P[m]) / np.array(s.size)
        g.uv = np.clip(uv, 0, 1); return g

def bigbake(pm, paint, others, name, lines):
    """Same as PaintMap.bake but for two different sides."""
    from PIL import Image, ImageDraw, ImageFilter
    reset(); P, N, U = corner_table(paint); me = bpy.data.meshes.new('b'); me.from_pydata(P.tolist(), [], np.arange(len(P)).reshape(-1, 3).tolist()); uv = me.uv_layers.new(name='UV'); uv.data.foreach_set('uv', U.astype('f4').ravel()); me.shade_smooth(); me.normals_split_custom_set(N.tolist())
    ob = bpy.data.objects.new('b', me); bpy.context.scene.collection.objects.link(ob); im = bpy.data.images.new('b', *pm.size, float_buffer=True); m = bpy.data.materials.new('b'); m.use_nodes = True; t = m.node_tree.nodes.new('ShaderNodeTexImage'); t.image = im; m.node_tree.nodes.active = t; me.materials.append(m)
    w = bpy.data.worlds.new('w'); bpy.context.scene.world = w; w.light_settings.distance = 1.5; to_scene({k: v for k, v in gather(others).items() if MATS[k[1]]['kind'] != 'glass'})
    q = bpy.data.meshes.new('g'); q.from_pydata([(-20, -20, 0), (20, -20, 0), (20, 20, 0), (-20, 20, 0)], [], [(0, 1, 2, 3)]); bpy.context.scene.collection.objects.link(bpy.data.objects.new('g', q))
    bpy.context.scene.cycles.samples = 32; bpy.context.view_layer.objects.active = ob; ob.select_set(True); bpy.ops.object.bake(type='AO', margin=6, use_clear=True)
    a = np.array(im.pixels[:]).reshape(pm.size[1], pm.size[0], 4)[..., 0]; a = np.asarray(Image.fromarray((np.clip(a, 0, 1) * 255).astype('u1')).filter(ImageFilter.MedianFilter(5)).filter(ImageFilter.GaussianBlur(1.6)), float) / 255; a = .25 + .75 * a ** .85
    S = 3; W, H = pm.size; L = Image.new('L', (W * S, H * S), 0); d = ImageDraw.Draw(L)
    for P3, N3, wd in lines:
        for i in range(len(P3) - 1):
            if P3[i] is None or P3[i + 1] is None: continue
            n = N3[i]
            for k, z in (('left', n[1]), ('right', -n[1]), ('front', n[0]), ('rear', -n[0])):
                if z < .35: continue
                p, r = pm.px(k, P3[i]), pm.px(k, P3[i + 1])
                if np.hypot(*(p - r)) < 90: d.line([tuple(p * S), tuple(r * S)], fill=255, width=max(2, int(round((wd * pm.isl[k][4] + .3) * S))))
    soft = np.asarray(L.filter(ImageFilter.GaussianBlur(7)).resize((W, H), Image.LANCZOS), float) / 255; hard = np.asarray(L.resize((W, H), Image.LANCZOS), float) / 255
    a = a * (1 - .2 * soft) * (1 - .85 * hard); wx, wy = int(pm.white[0] * W), int(pm.white[1] * H); a[max(0, wy - 8):wy + 9, max(0, wx - 8):wx + 9] = 1
    f = os.path.join(OUT, name); Image.fromarray((np.repeat(a[::-1, :, None], 3, 2).clip(0, 1) * 255).round().astype('u1')).save(f, quality=88, method=6); print(name, os.path.getsize(f) // 1024, 'KB')

def recess(sh, tag, vec, wall='black', floor='black', cover=None, push=0):
    p = sh.patch(tag); q = p.moved(vec, push); o = [p.wall(q, wall, flip=True, skip_mid=False), q.geo(floor)]
    if cover: o.append(p.geo(cover))
    return o

def reflector(c, r, d, lens='head', seg=14, dep=.05):
    d = unit(np.array(d, float)); return [face_dir(lathe([(.012, -dep), (r * .6, -dep * .7), (r * .9, -dep * .25), (r, 0), (r + .005, 0)], c, d, seg, 'chrome', 60), d), face_dir(lathe([(0, -dep * .2), (r * .25, -dep * .3), (r * .42, -dep * .7)], c, d, 10, lens, 60), d)]

def lens(c, n, w, h, mat, r=.012, dep=.02, u=None, bez='black'):
    """Rectangular lamp with a dark frame; n outward."""
    n = unit(np.array(n, float)); u = unit(np.cross((0, 0, 1), n)); v = np.cross(n, u); P = rpoly([(-w / 2, -h / 2), (w / 2, -h / 2), (w / 2, h / 2), (-w / 2, h / 2)], r, 2); c = np.array(c, float)
    o = [plate(P, (c + n * dep, u, v), dep, mat, .006)]
    if bez: o.append(plate(offset(P, -.010), (c + n * dep * .35, u, v), dep, bez))
    return o

def big_mirror(c, h=.36, w=.19, node='body', arm=None):
    """Upright lorry mirror; c = glass centre, looks back."""
    c = np.array(c, float); P = rpoly([(-w / 2, -h / 2), (w / 2, -h / 2), (w / 2, h / 2), (-w / 2, h / 2)], .04, 3); P = ccw(P); r = []
    for x, k in ((-.004, .97), (.0, 1.05), (.03, 1.06), (.065, .92), (.085, .6)): r.append([c + V3(x, 0, 0) + V3(0, a, b) for a, b in P * k])
    o = [loft(r, 'black', angle=60)]; g = plate(P * .97, (c + V3(-.0055, 0, 0), (0, -1, 0), (0, 0, 1)), 0, 'mirror', uvfit=True).on(node); o.append(g)
    if arm is not None:
        for a in arm: o.append(tube(spline([a, (np.array(a) + c + V3(.03, 0, 0)) / 2 + V3(.02, 0, (a[2] - c[2]) * .4), c + V3(.05, 0, (a[2] - c[2]) * .55)], 3), .013, 6, 'black'))
    return o

def big_wiper(sh, F, p0, p1, a, b):
    a, b = np.array(a, float), np.array(b, float); P, N = sh.lift(F, [p0, p1] + [tuple(a + (b - a) * t) for t in (0, .33, .67, 1)], 12)
    if any(p is None for p in P): return []
    f = lambda i, h: P[i] + N[i] * h; return [cyl(f(0, -.01), f(0, .03), .02, .016, 8, 'black'), tube([f(0, .025), (f(0, 0) + f(1, 0)) / 2 + N[0] * .035, f(1, .02)], [.013, .010, .007], 5, 'black'), tube([f(k, .009) for k in range(2, 6)], .008, 4, 'rubber')]

def coach(v):
    """Minibus and bus share this construction."""
    L, W, wb, ro, H, z0, Rw = (v[k] for k in ('L', 'W', 'wb', 'ro', 'H', 'z0', 'R')); X = L - ro; hw = W / 2; o = []; lines = []; bus = v['bus']
    half = lambda z: hw - .010 - (.018 if z < z0 + .1 else 0) - v['tumble'] * max(0, z - v['belt']) ** 1.5
    xs = list(np.linspace(X - v['rc'] - .35, -ro + v['rc'] + .35, 7)); xs = [X - v['rc'] - .12] + xs + [-ro + v['rc'] + .12]
    rows, cap = boxcage([z0, z0 + .16, v['belt'] - .25, v['belt'], v['belt'] * .67 + H * .33, v['belt'] * .33 + H * .67], half, v['xf'], lambda z: -ro + .012 + .05 * max(0, z - 1.2), H, v['rt'], v['rc'], xs, v['bow'], .025, .16)
    sh = shell_from(rows, cap, half=False, ratio=1, high=4, low=1, fit=False); sh.mindot = .34
    # ------- cuts
    S = lambda P: [(-p[0],) + tuple(p[1:]) for p in P]; ra = Rw + .075
    for cx, t in ((wb, 'af'), (0., 'ar')):
        A = [(ra * math.cos(a), Rw + ra * math.sin(a)) for a in np.linspace(-.35, math.pi + .35, 22)]; ex = [(-ra, -.2), (ra, -.2)]
        sh.knife(SIDE, [(-cx + a, z) for a, z in A] + [(-cx + a, z) for a, z in ex], t); sh.knife(RSIDE, [(cx + a, z) for a, z in A] + [(cx + a, z) for a, z in ex], t)
    sh.cut((0, 0, z0 + .13), (0, 0, 1)); sh.retag(lambda c: c[:, 2] < z0 + .13, 'plastic', only=['paint'])
    if v.get('stripe'):
        a, b = v['stripe']; sh.cut((0, 0, a), (0, 0, 1), only=['paint']); sh.cut((0, 0, b), (0, 0, 1), only=['paint']); sh.retag(lambda c: (c[:, 2] > a) & (c[:, 2] < b), 'livery', only=['paint'])
    zb, zt = v['win']; bx0, bx1 = v['band']; gap = .03
    band = rpoly([(bx0, zb), (bx1 - v['rake'] * .1, zb), (bx1 - v['rake'], zt), (bx0, zt)], .06, 4)
    sh.knife(SIDE, S(band)[::-1], 'frame'); sh.knife(RSIDE, band, 'frame')
    sk = lambda x, z: x - v['rake'] * (z - zb) / (zt - zb) if x > bx1 - .1 else x
    def panes(P, frame, sg):
        for a, b in P:
            q = rpoly([(a + gap, zb + gap), (sk(b, zb) - gap, zb + gap), (sk(b, zt) - gap, zt - gap), (a + gap, zt - gap)], .035, 1); sh.knife(frame, q * [sg, 1], 'pane', only=['frame'])
    panes(v['panesL'], SIDE, -1); panes(v['panesR'], RSIDE, 1)
    # entrance doors on the right: two tall leaves of glass
    for (a, b, z1, z2) in v['doors']:
        sh.knife(RSIDE, rpoly([(a, z1), (b, z1), (b, z2), (a, z2)], .03, 3), 'frame', only=['paint', 'livery', 'plastic', 'frame', 'pane']); m = (a + b) / 2
        for p, q in ((a, m), (m, b)): sh.knife(RSIDE, rpoly([(p + .045, z1 + .10), (q - .045, z1 + .10), (q - .045, z2 - .07), (p + .045, z2 - .07)], .04, 1), 'pane', only=['frame'])
    # windscreen and destination panel
    y1 = hw - v['rc'] * .55; zs0, zs1 = v['screen']
    sh.knife(FRONT, rpoly([(-y1, zs0), (y1, zs0), (y1 - .02, zs1), (-y1 + .02, zs1)], .07, 4), 'wframe'); zt2 = zs1 - v['dest']
    sh.knife(FRONT, rpoly([(-y1 + .04, zs0 + .05), (y1 - .04, zs0 + .05), (y1 - .055, zt2 - .02), (-y1 + .055, zt2 - .02)], .06, 4), 'ws', only=['wframe'])
    if bus: sh.knife(FRONT, rpoly([(-.72, zt2 + .03), (.72, zt2 + .03), (.72, zs1 - .05), (-.72, zs1 - .05)], .02, 2), 'dest', only=['wframe'])
    # rear window
    zr0, zr1 = v['rear']; yr = hw - .20; sh.knife(REAR, rpoly([(-yr, zr0), (yr, zr0), (yr - .03, zr1), (-yr + .03, zr1)], .08, 4), 'rframe'); sh.knife(REAR, rpoly([(-yr + .05, zr0 + .05), (yr - .05, zr0 + .05), (yr - .08, zr1 - .05), (-yr + .08, zr1 - .05)], .06, 4), 'rg', only=['rframe'])
    # front lamps (diagonal view), grille, bumper
    d = v['lamp']; hl = lambda s: fr((.93, .37 * s, 0))
    for s in (1, -1):
        F = hl(s); xa = v['xf'](d[2]); P = on(F, [(xa - .02, s * d[0], d[2]), (xa - .02 - v['rc'] * .5, s * d[1], d[2] + .01), (xa - .02 - v['rc'] * .55, s * d[1], d[3] + .02), (xa - .02, s * d[0], d[3])]); P = rpoly([p[:2] for p in P], .035, 4); sh.knife(F, P, 'hl' + str(s))
    g = v['grille']; sh.knife(FRONT, rpoly([(-g[0], g[1]), (g[0], g[1]), (g[0] * 1.04, g[2]), (-g[0] * 1.04, g[2])], .03, 3), 'grille')
    k = v['intake']; sh.knife(FRONT, rpoly([(-k[0], k[1]), (k[0], k[1]), (k[0] * 1.05, k[2]), (-k[0] * 1.05, k[2])], .03, 3), 'intake')
    # rear lamps
    q = v['tail']
    for s in (1, -1): sh.knife(REAR, rpoly([(-s * q[0], q[2]), (-s * q[1], q[2]), (-s * q[1], q[3]), (-s * q[0], q[3])], .03, 3), 'tl' + str(s))
    # ------- pieces
    pg = [sh.geo('paint')]; o += [sh.geo('plastic')]
    if v.get('stripe'): o.append(sh.geo('livery'))
    for t in ('af', 'ar'): sh.patch(t)
    for cx in (wb, 0.):
        for s in (1, -1):
            a = np.linspace(-.35, math.pi + .35, 22); ys = hw - .012
            r0 = [V3(cx + ra * math.cos(t), s * (half(Rw + ra * math.sin(t))) , Rw + ra * math.sin(t)) for t in a]; r1 = [p * [1, 0, 1] + V3(0, s * (hw - .62), 0) for p in r0]; n = len(a)
            o += [face_to(Geo(np.array(r0 + r1), [(i, i + 1, n + i + 1, n + i) for i in range(n - 1)], 'under', 60), (cx, s * .9, Rw)), face_to(Geo(np.array([V3(cx, s * (hw - .62), Rw)] + r1), [(0, i + 1, i + 2) for i in range(n - 1)], 'under', 60), (cx, s * 9, Rw))]
            rim_ = [V3(cx + (ra + .004) * math.cos(t), s * (half(.8) + .006), Rw + (ra + .004) * math.sin(t)) for t in a if Rw + ra * math.sin(t) > z0 + .02]; o.append(tube(rim_, .014, 4, 'plastic'))
    o.append(sh.patch('frame').geo('gloss')); p = sh.patch('pane'); q_ = p.moved(push=-.008); o += [p.wall(q_, 'gloss', flip=True, skip_mid=False), q_.geo('glass')]
    o += [sh.patch('wframe').geo('gloss'), sh.patch('ws').geo('glass'), sh.patch('rframe').geo('gloss'), sh.patch('rg').geo('glass')]
    if bus: o += recess(sh, 'dest', (-.02, 0, 0), 'black', 'gloss', 'clear')
    for s in (1, -1):
        o += recess(sh, 'hl' + str(s), (-.07, -.02 * s, 0), 'plastic', 'gloss', 'clear'); zc = (d[2] + d[3]) / 2; r = min((d[3] - d[2]) * .36, .075); x = v['xf'](zc) - .045; y0, y9 = d[0], d[1] - .02
        o += reflector((x, s * (y0 + r + .02), zc), r, (1, 0, -.02)) + reflector((x - .012, s * (y0 + 3 * r + .035), zc), r * .9, (1, .05 * s, -.02))
        o += [box((x - .045 - v['rc'] * .10, s * (y9 - .055), zc), (.05, .07, (d[3] - d[2]) * .7), .015, 1, 'left' if s > 0 else 'right').rot('z', 28 * s, (x - .045 - v['rc'] * .10, s * (y9 - .055), zc))]
        o += recess(sh, 'tl' + str(s), (.015, 0, 0), 'black', 'gloss'); ym = (q[0] + q[1]) / 2 * s; h = (q[3] - q[2]); xr = -ro + .03
        for i, (m, f) in enumerate((('left' if s > 0 else 'right', .84), ('tail', .60), ('tail', .37), ('reverse', .13))):
            c = V3(xr + .05 * max(0, q[2] + h * f - 1.2), ym, q[2] + h * f); w_ = (q[1] - q[0]) * .78; o += lens(c, (-1, 0, .02), w_, h * .19, m, .015, .022, bez=None)
    x = v['xf']((g[1] + g[2]) / 2); o += recess(sh, 'grille', (-.03, 0, 0), 'gloss', 'gloss')
    for z in np.linspace(g[1] + .025, g[2] - .025, v.get('slats', 3)): Q, N = sh.lift(FRONT, [(y, z) for y in np.linspace(-g[0] + .01, g[0] - .01, 7)], 12); Q = [a for a in Q if a is not None]; o.append(tube([a - V3(.012, 0, 0) for a in Q], .009, 4, 'steel'))
    p = sh.patch('intake'); q_ = p.moved((-.05, 0, 0)); g_ = q_.geo('mesh'); w = g_.V[g_.F]; g_.uv = np.stack([(w[..., 1] + 1.1) / 2.3, (w[..., 2] - k[1]) * .9 + .01], -1).clip(.002, .41 if 0 else .998); g_.uv[..., 1] = g_.uv[..., 1].clip(.01, .41); o += [p.wall(q_, 'black', flip=True, skip_mid=False), g_]
    zp = v['plate']; xp = v['xf'](zp) + .004; o += [box((xp, 0, zp), (.016, .54, .125), .004, 1, 'black'), plate(rpoly([(-.255, -.052), (.255, -.052), (.255, .052), (-.255, .052)], .008, 2), ((xp + .0095, 0, zp), (0, 1, 0), (0, 0, 1)), .003, 'plate_f')]
    zq = v['plate_r']; o += [box((-ro + .008, 0, zq), (.016, .54, .125), .004, 1, 'black'), plate(rpoly([(-.255, -.052), (.255, -.052), (.255, .052), (-.255, .052)], .008, 2), ((-ro - .0015, 0, zq), (0, -1, 0), (0, 0, 1)), .003, 'plate_r')]
    # rear bumper, high lamps, steps, fog
    o.append(softbox((-ro + .06, 0, z0 + .13), (.14, W - .06, .22), 1, 'plastic', .9))
    for s in (1, -1): o += lens((-ro + .05 * (H - .25 - 1.2) + .012, s * (hw - .35), H - .20), (-1, 0, .1), .12, .045, 'tail', .01, .02); o += lens((-ro - .008, s * (hw - .30), z0 + .15), (-1, 0, 0), .16, .04, 'tail', .008, .008, bez=None); o += [box((X * t - ro * (1 - t), s * (hw - .004), z0 + .22), (.09, .016, .03), .004, 1, 'left' if s > 0 else 'right') for t in (.30, .62)]
    o += lens((-ro + .05 * (H - .25 - 1.2) + .012, 0, H - .20), (-1, 0, .1), .30, .03, 'tail', .01, .02)
    # wipers
    zs = zs0 + .045
    if bus: o += big_wiper(sh, FRONT, (.02, zs - .02), (.50, zs + .20), (.50, zs + .02), (.50, zs + .88)) + big_wiper(sh, FRONT, (-.95, zs - .02), (-.45, zs + .20), (-.45, zs + .02), (-.45, zs + .88))
    else: o += big_wiper(sh, FRONT, (.10, zs - .02), (.45, zs + .10), (.15, zs + .06), (.80, zs + .13)) + big_wiper(sh, FRONT, (-.62, zs - .02), (-.27, zs + .10), (-.55, zs + .06), (.02, zs + .13))
    o += big_wiper(sh, REAR, (0, zr0 + .03), (.22, zr0 + .13), (.05, zr0 + .10), (.48, zr0 + .16)) if not bus else []
    # roof: air unit and hatches
    if bus: o += [softbox((.9, 0, H + .09), (2.3, 1.55, .24), 1, 'paint2', .86), pad((4.2, 0, H + .035), (.75, .75, .07), .02, 'paint2'), pad((-1.5, 0, H + .035), (.75, .75, .07), .02, 'paint2')] + [box((.9 + dx, 0, H + .205), (.34, 1.1, .02), .006, 1, 'plastic') for dx in (-.55, 0, .55)]
    else: o += [softbox((1.2, 0, H + .055), (1.25, 1.05, .16), 1, 'paint2', .86), pad((3.2, 0, H + .03), (.6, .6, .06), .02, 'paint2')] + both(tube([(4.0, .72, H + .02), (-1.2, .72, H + .02)], .012, 4, 'paint2'))
    # inside
    fl = v['floor']; o += [box(((X - ro) / 2 - .05, 0, fl - .02), (L - .5, W - .16, .04), 0, 1, 'floor'), box(((X - ro) / 2, 0, z0 + .03), (L - .5, W - .3, .04), 0, 1, 'under')]
    o += [box(((X - ro) / 2 - .1, s * (hw - .055), (Rw + ra + .02 + zb) / 2), (L - .7, .03, zb - Rw - ra - .02), 0, 1, 'grey') for s in (1, -1)]
    zc = H - .10; xc = v['xf'](zc) - .16; g = Geo([(xc, -hw + .22, zc), (xc, hw - .22, zc), (-ro + .3, hw - .22, zc), (-ro + .3, -hw + .22, zc)], [(0, 1, 2, 3)], 'cream'); o.append(face_dir(g, (0, 0, -1)))
    for x in v['seats']:
        for s in (1, -1):
            if s < 0 and any(a - .25 < x < b + .45 for a, b, _, _ in v['doors']): continue
            y = s * (hw - .13 - v['sw'] / 2); o += [pad((x, y, fl + .42), (.42, v['sw'], .11), .03, 'seat'), pad((x - .27, y, fl + .78), (.10, v['sw'], .70), .035, 'seat', lambda a, b, c: (a - c * .22, b * (1 - .10 * (c > .3)), c)), box((x, y, fl + .19), (.05, .05, .38), 0, 1, 'steel')]
    ex, ey, ez = v['eye']; o += [pad((ex - .05, ey, ez - .78), (.48, .50, .13), .04, 'cloth'), pad((ex - .30, ey, ez - .40), (.12, .48, .68), .04, 'cloth', lambda a, b, c: (a - c * .2, b, c)), pad((ex - .38, ey, ez + .02), (.09, .26, .18), .03, 'cloth')]
    o += [pad((X - .42 - .0, 0, zs0 - .10), (.55, W - .24, .30), .06, 'plastic'), box((ex + .55, ey, zs0 + .03), (.12, .46, .13), .03, 1, 'plastic')]
    Rm = rotm('y', 62); c = V3(ex + .40, ey, ez - .52); o += [tube([c + Rm @ V3(0, 0, 0) + rotm('y', -58) @ V3(0, .225 * math.cos(a), .225 * math.sin(a)) for a in np.linspace(0, 2 * math.pi, 18, endpoint=False)], .015, 5, 'rubber', closed=True), cyl(c, c + V3(.18, 0, -.35), .03, seg=6, mat='plastic'), box((0, 0, 0), (.03, .40, .05), .01, 1, 'plastic').xf(rotm('y', -58), c)]
    # lettering
    a, b, z, h = v['txtL']; o += [text3d('DRIVING TEST', h, b - a, SIDE, sh, (-(a + b) / 2, z), .003, 'brown')]; a, b, z, h = v['txtR']; o += [text3d('DRIVING TEST', h, b - a, RSIDE, sh, ((a + b) / 2, z), .003, 'brown')]
    r = v['numr']; x, z = v['numL']; o += number(sh, SIDE, (-x, z), r); x, z = v['numR']; o += number(sh, RSIDE, (x, z), r); y, z = v['numB']; o += number(sh, REAR, (y, z), r); y, z = v['numF']; o += number(sh, FRONT, (y, z), r * .8)
    a, z, h = v['txtB']; o.append(text3d('DRIVING TEST', h, a, REAR, sh, (0, z), .003, v['txtBm']))
    # wheels
    piv = {}; tr = v['track']; ws = steel_wheel(Rw, v['tw'], v['rim']); wd = steel_wheel(Rw, v['tw'], v['rim'], dual=True)
    for n_, x, y in (('wheel_fl', wb, tr), ('wheel_fr', wb, -tr), ('wheel_rl', 0, tr), ('wheel_rr', 0, -tr)): o += place_wheel(wd if x == 0 else ws, x, y, Rw, n_, 13 if x else 31); piv[n_] = (x, y, Rw)
    o += [cyl((x, -tr + .1, Rw), (x, tr - .1, Rw), .07, seg=8, mat='under') for x in (0, wb)]
    # mirrors
    M = v['mir']; m = big_mirror((M[0], M[1], M[2]), .34, .19, arm=[(M[0] + v['marm'], hw - .10, M[2] + .28), (M[0] + v['marm'], hw - .06, M[2] - .30)]); o += both(m)
    # gaps
    def ln(F, P, w=.007, sm=False): P = spline(P, 6) if sm else dens(P, 24); a, b = sh.lift(F, [tuple(p) for p in P], 12); lines.append((a, b, w))
    for F, sg, kk in ((SIDE, -1, 'L'), (RSIDE, 1, 'R')):
        for pl in v['gaps' + kk]: ln(F, [(sg * x, z) for x, z in pl])
    for pl in v['gapsF']: ln(FRONT, pl)
    for pl in v['gapsB']: ln(REAR, pl)
    for x, z in v['handles']: Q, N = sh.lift(SIDE, [(-x, z)], 12); from vehicles_car import handle; o += handle(x, Q[0][1], z)
    return pg, o, lines, piv, sh

def flapset(x0, x1, za, zb, n):
    r = [[(x0, za), (x1, za)], [(x0, zb), (x1, zb)]]; return r + [[(x, za), (x, zb)] for x in np.linspace(x0, x1, n + 1)]

COASTER = dict(txtL=(.62, 3.05, 1.08, .27), txtR=(.62, 2.50, 1.08, .21), numr=.165, numL=(4.15, 1.12), numR=(4.15, 1.12), numB=(0, .62 + .42), numF=(-.62, 1.17), txtB=(1.05, 1.53, .12), txtBm='white', bus=False, L=7.0, W=2.05, wb=3.95, ro=1.8, H=2.58, z0=.34, R=.385, tw=.20, rim=.215, track=.87, rc=.17, rt=.13, bow=.07, belt=1.32, tumble=.10, ratio=.20,
    xf=lambda z: 5.2 - .045 * max(0, z - .75) ** 1.2 - .42 * max(0, z - 1.28) ** 1.35 + (-.03 if z < .5 else 0), band=(-1.60, 4.93), rake=.36, win=(1.36, 2.16), screen=(1.30, 2.26), dest=0.02, rear=(1.40, 2.18),
    panesL=[(-1.60, -.55), (-.55, .50), (.50, 1.55), (1.55, 2.60), (2.60, 3.58), (3.66, 4.93)], panesR=[(-1.60, -.55), (-.55, .50), (.50, 1.55), (1.55, 2.55), (3.62, 4.93)], doors=[(2.62, 3.50, .42, 2.18)],
    lamp=(.50, .93, .80, 1.02), grille=(.44, .84, 1.00), slats=3, intake=(.55, .46, .60), plate=.70, tail=(.80, .97, .78, 1.32), plate_r=.80, floor=.80, seats=[-1.1, -.35, .4, 1.15, 1.9, 2.75], sw=.80, eye=(4.15, .55, 1.83), mir=(4.93, 1.20, 1.62), marm=-.12,
    gapsL=[[(3.62, 1.33), (3.62, .47)], [(4.60, 1.33), (4.60, 1.10), (4.42, .92), (4.42, .47)], [(3.62, .47), (3.50, .47)], [(-1.2, .60), (-.62, .60), (-.62, 1.0), (-1.2, 1.0), (-1.2, .60)], [(1.1, .56), (2.3, .56), (2.3, .88), (1.1, .88), (1.1, .56)]], gapsR=[[(-1.2, .60), (-.62, .60), (-.62, 1.0), (-1.2, 1.0), (-1.2, .60)], [(4.60, 1.33), (4.60, 1.10), (4.42, .92), (4.42, .47)], [(1.1, .56), (2.3, .56), (2.3, .88), (1.1, .88), (1.1, .56)]],
    gapsF=[[(-.97, .76), (.97, .76)], [(-.90, 1.08), (.90, 1.08)], [(-.90, 1.08), (-.95, 1.26)], [(.90, 1.08), (.95, 1.26)]], gapsB=[[(-.70, 2.25), (.70, 2.25), (.73, .60), (-.73, .60), (-.70, 2.25)]], handles=[(3.80, 1.18)])
BUS = dict(txtL=(.75, 3.85, 1.00, .28), txtR=(2.80, 3.98, 1.00, .17), numr=.18, numL=(4.20, 1.00), numR=(4.25, 1.00), numB=(0, .775), numF=(-.86, 1.00), txtB=(1.3, 1.88, .13), txtBm='white', bus=True, L=9.6, W=2.45, wb=5.1, ro=2.6, H=2.98, z0=.32, R=.48, tw=.27, rim=.292, track=1.04, rc=.18, rt=.13, bow=.06, belt=1.25, tumble=.045, ratio=.18,
    xf=lambda z: 7.0 - .03 * max(0, z - .8) - .115 * max(0, z - 1.2) ** 1.4 + (-.03 if z < .45 else 0), band=(-2.35, 6.72), rake=.16, win=(1.28, 2.42), screen=(1.12, 2.84), dest=.34, rear=(1.75, 2.62),
    panesL=[(-2.35, -.95), (-.95, .50), (.50, 1.95), (1.95, 3.40), (3.40, 4.75), (4.83, 5.60), (5.60, 6.72)], panesR=[(-2.35, -.95), (-.95, .50), (.50, 1.38), (2.72, 3.40), (3.40, 4.75), (4.75, 5.60)], doors=[(5.68, 6.62, .40, 2.44), (1.42, 2.68, .40, 2.44)],
    lamp=(.62, 1.12, .62, .82), grille=(.52, .74, .84), slats=2, intake=(.70, .42, .54), plate=.62, tail=(.94, 1.12, .72, 1.40), plate_r=1.05, floor=.62, seats=[-2.0, -1.2, -.4, .4, 1.2, 2.0, 2.8, 3.6, 4.5], sw=.86, eye=(6.0, .68, 2.02), mir=(7.02, 1.36, 1.92), marm=-.20,
    gapsL=flapset(.68, 4.40, .48, .76, 4) + flapset(-2.3, -.72, .48, 1.10, 2) + [[(4.40, 1.2), (4.40, .48)], [(-.72, 1.1), (-.72, 1.26)]], gapsR=flapset(2.75, 4.40, .48, .76, 2) + flapset(-2.3, -.72, .48, 1.10, 2), gapsF=[[(-1.1, .58), (1.1, .58)], [(-1.05, .90), (1.05, .90)], [(-1.05, .90), (-1.05, 1.10)], [(1.05, .90), (1.05, 1.10)]], gapsB=[[(-.85, .62), (.85, .62), (.85, 1.62), (-.85, 1.62), (-.85, .62)]] + [[(-.7, z), (.7, z)] for z in (1.20, 1.26, 1.32, 1.38, 1.44, 1.50)], handles=[])

def map_big(L, ro, W, z0, H, size=(2048, 1024)):
    sc = min(1600 / L, 500 / (H - z0 + .05)); m = BigMap(size, dict(left=(0, -ro - .03, 2, z0 - .03, sc, 4, 4, 0), right=(0, -ro - .03, 2, z0 - .03, sc, 4, 516, 0))); sf = min(420 / (W + .06), 500 / (H - z0 + .05))
    m.isl['front'] = (1, -W / 2 - .02, 2, z0 - .03, sf, 1620, 4, 0); m.isl['rear'] = (1, -W / 2 - .02, 2, z0 - .03, sf, 1620, 516, 0); m.white = (2038 / 2048, .5); return m

def truck():
    X = 6.3; hw = 1.14; o = []; lines = []; H = 2.82; z0 = .52; ro = 2.2; wb = 4.9; Rw = .50; xb = 4.42
    half = lambda z: hw - .045 * max(0, z - 1.55) ** 1.4 - (.02 if z < .62 else 0); xf = lambda z: X - .015 - .02 * max(0, z - .9) - .17 * max(0, z - 1.55) ** 1.5 + (-.02 if z < .62 else 0)
    rows, cap = boxcage([z0, .66, 1.10, 1.52, 2.05], half, xf, lambda z: xb, H, .16, .20, [5.98, 5.6, 5.2, 4.8, 4.58], .05, .03, .10); sh = shell_from(rows, cap, half=False, ratio=.55, high=4, low=2); sh.mindot = .34
    S = lambda P: [(-p[0],) + tuple(p[1:]) for p in P]; ra = .59
    A = [(wb + ra * math.cos(a), Rw + ra * math.sin(a)) for a in np.linspace(-.3, math.pi + .3, 24)] + [(wb - ra, -.2), (wb + ra, -.2)]; sh.knife(RSIDE, A, 'arch'); sh.knife(SIDE, S(A), 'arch')
    win = rpoly([(4.72, 1.60), (5.72, 1.56, .03), (6.02, 1.72, .08), (5.86, 2.44, .05), (4.74, 2.46)], .06, 4); wi = offset(win, .03)
    for F, f in ((RSIDE, lambda P: P), (SIDE, S)): sh.knife(F, np.array(f(win)), 'frame'); sh.knife(F, np.array(f(wi)), 'pane', only=['frame'])
    ys = hw - .10; sh.knife(FRONT, rpoly([(-ys, 1.52), (ys, 1.52), (ys - .05, 2.52), (-ys + .05, 2.52)], .08, 4), 'wframe'); sh.knife(FRONT, rpoly([(-ys + .045, 1.565), (ys - .045, 1.565), (ys - .09, 2.475), (-ys + .09, 2.475)], .06, 4), 'ws', only=['wframe'])
    sh.knife(FRONT, rpoly([(-.80, 1.12), (.80, 1.12), (.84, 1.38), (-.84, 1.38)], .04, 3), 'grille')
    sh.cut((0, 0, .98), (0, 0, 1)); sh.cut((5.62, 0, 0), (1, 0, 0)); sh.retag(lambda c: (c[:, 2] < .98) & (c[:, 0] > 5.62), 'silver', only=['paint'])     # bumper
    sh.knife(FRONT, rpoly([(-.52, .70), (.52, .70), (.52, .82), (-.52, .82)], .02, 2), 'intake')
    for s in (1, -1): F = fr((.93, .37 * s, 0)); sh.knife(F, rpoly([p[:2] for p in on(F, [(6.27, s * .60, .70), (6.14, s * 1.07, .70), (6.12, s * 1.07, .90), (6.27, s * .60, .90)])], .03, 3), 'hl' + str(s))
    pg = [sh.geo('paint')]; o.append(sh.geo('silver')); sh.patch('arch'); o.append(sh.patch('frame').geo('gloss')); p = sh.patch('pane'); q = p.moved(push=-.008); o += [p.wall(q, 'gloss', flip=True, skip_mid=False), q.geo('glass'), sh.patch('wframe').geo('gloss'), sh.patch('ws').geo('glass')]
    for s in (1, -1):
        a = np.linspace(-.05, math.pi - .28, 20); r0 = [V3(wb + ra * math.cos(t), s * (hw - .012), Rw + ra * math.sin(t)) for t in a]; r1 = [q * [1, 0, 1] + V3(0, s * .62, 0) for q in r0]; n = len(a)
        o += [face_to(Geo(np.array(r0 + r1), [(i, i + 1, n + i + 1, n + i) for i in range(n - 1)], 'under', 60), (wb, s * .9, Rw)), tube(r0, .022, 5, 'plastic')]
        o += recess(sh, 'hl' + str(s), (-.06, -.02 * s, 0), 'plastic', 'gloss', 'clear'); o += reflector((6.215, s * .70, .80), .072, (1, 0, -.02)) + reflector((6.20, s * .865, .80), .062, (1, .05 * s, -.02)); o += [box((6.10, s * 1.00, .80), (.05, .09, .13), .015, 1, 'left' if s > 0 else 'right').rot('z', 28 * s, (6.10, s * 1.0, .80))]
        # steps, handles, corner deflector, side lamp
        o += [box((5.72, s * (hw - .06), .60), (.42, .16, .04), .012, 1, 'steel'), tube([(4.60, s * (hw - .02), 1.56), (4.58, s * (hw + .045), 1.62), (4.58, s * (hw + .040), 2.10), (4.60, s * (hw - .03), 2.16)], .012, 5, 'black'), box((6.02, s * (hw + .002), 1.20), (.09, .02, .035), .006, 1, 'left' if s > 0 else 'right')]
    o += recess(sh, 'grille', (-.05, 0, 0), 'black', 'black')
    for z in (1.165, 1.22, 1.275, 1.33): Q, N = sh.lift(FRONT, [(y, z) for y in np.linspace(-.80, .80, 7)], 12); o.append(tube([a - V3(.018, 0, 0) for a in Q], .016, 5, 'plastic', sect=[(.5, -1), (.5, 1), (-.5, 1), (-.5, -1)], up=(0, 0, 1)))
    Q, N = sh.lift(FRONT, [(y, 1.40) for y in np.linspace(-.84, .84, 7)], 12); o.append(tube(Q, .010, 5, 'chrome'))
    p = sh.patch('intake'); q = p.moved((-.04, 0, 0)); o += [p.wall(q, 'black', flip=True, skip_mid=False), q.geo('black')]
    o += [box((6.292, 0, .90), (.016, .54, .125), .004, 1, 'black'), plate(rpoly([(-.255, -.052), (.255, -.052), (.255, .052), (-.255, .052)], .008, 2), ((6.3015, 0, .90), (0, 1, 0), (0, 0, 1)), .003, 'plate_f')]
    o += big_wiper(sh, FRONT, (.05, 1.54), (.50, 1.66), (.12, 1.62), (.88, 1.70)) + big_wiper(sh, FRONT, (-.80, 1.54), (-.35, 1.66), (-.72, 1.62), (.04, 1.70))
    from vehicles_car import handle
    for s in (1, -1):
        F = SIDE if s > 0 else RSIDE; Q, N = sh.lift(F, [(-s * 4.86, 1.44)], 12); g = handle(4.86, abs(Q[0][1]), 1.44); o += g if s > 0 else [q.mirrored() for q in g]
        for P in ([(4.62, 1.18), (4.62, 2.52), (5.0, 2.55), (5.80, 2.53), (5.92, 2.44), (6.08, 1.72), (6.05, 1.45), (5.74, 1.02), (5.5, 1.0)],): a, b = sh.lift(F, [(-s * x, z) for x, z in dens(P, 16)], 12); lines.append((a, b, .007))
    for P in ([(-1.0, 1.44), (1.0, 1.44)], [(-1.0, 1.06), (1.0, 1.06)], [(-1.0, 1.44), (-1.0, 1.06)], [(1.0, 1.44), (1.0, 1.06)]): a, b = sh.lift(FRONT, dens(P, 20), 12); lines.append((a, b, .007))
    o += both(big_mirror((6.02, 1.40, 2.02), .42, .20, arm=[(6.02, 1.08, 2.45), (6.10, 1.10, 1.62)]))
    o += [pad((4.95, 0, H + .05), (.5, .5, .06), .02, 'paint2')] + both(*lens((6.02, .55, H - .005), (.5, 0, .9), .10, .05, 'left', .01, .02))
    # cab inside
    o += [box((5.25, 0, .99), (1.55, 2.15, .04), 0, 1, 'floor'), pad((6.0, 0, 1.40), (.42, 2.10, .34), .07, 'plastic'), box((4.50, 0, 1.60), (.04, 2.1, 1.2), 0, 1, 'grey'), box((5.85, .62, 1.62), (.12, .46, .12), .03, 1, 'plastic')]
    for y, w in ((.62, .52), (-.42, .95)): o += [pad((5.15, y, 1.38), (.50, w, .14), .04, 'cloth'), pad((4.86, y, 1.78), (.12, w, .68), .04, 'cloth', lambda a, b, c: (a - c * .15, b, c)), pad((4.79, y, 2.20), (.09, w * .5, .18), .03, 'cloth')]
    c = V3(5.65, .62, 1.66); o += [tube([c + rotm('y', -58) @ V3(0, .23 * math.cos(a), .23 * math.sin(a)) for a in np.linspace(0, 2 * math.pi, 18, endpoint=False)], .016, 5, 'rubber', closed=True), box((0, 0, 0), (.03, .42, .05), .01, 1, 'plastic').xf(rotm('y', -58), c), cyl(c, c + V3(.18, 0, -.35), .03, seg=6, mat='plastic')]
    # ------------ chassis
    o += both(box((1.85, .42, .80), (8.0, .08, .24), 0, 1, 'frame'), box((1.02, .42, 1.02), (6.4, .09, .20), 0, 1, 'frame')); o += [box((x, 0, .80), (.08, .80, .16), 0, 1, 'frame') for x in (-2.0, 1.2, 2.6, 4.0)]
    o += [cyl((3.9, 0, .72), (.2, 0, .55), .05, seg=8, mat='frame'), cyl((0, -.95, Rw), (0, .95, Rw), .08, seg=8, mat='frame'), orient(lathe([(0, -.17), (.10, -.14), (.19, 0), (.10, .14), (0, .17)], (0, 0, Rw), (1, 0, 0), 14, 'frame', 60)), cyl((wb, -.9, Rw), (wb, .9, Rw), .05, seg=8, mat='frame'), box((5.2, 0, .74), (1.0, .7, .45), .08, 1, 'under')]
    for x in (0, wb): o += both(*[tube([(x - .7, .52, Rw + .32), (x - .35, .52, Rw + .16), (x, .52, Rw + .10 + k * .02), (x + .35, .52, Rw + .16), (x + .7, .52, Rw + .32)], .04, 4, 'frame', sect=[(1, .25), (1, -.25), (-1, -.25), (-1, .25)], up=(0, 0, 1)) for k in (0,)])
    t = softbox((2.95, .86, .74), (.95, .50, .50), 1, 'silver', .82); o += [t, cyl((3.25, .86, .97), (3.25, .86, 1.02), .05, seg=10, mat='black')] + [box((x, .86, .74), (.04, .52, .52), .03, 1, 'black') for x in (2.65, 3.25)]
    o += [box((3.05, -.84, .76), (.62, .46, .40), .03, 1, 'black'), cyl((2.2, -.80, .72), (1.55, -.80, .72), .13, seg=14, mat='steel', bevel=.03), box((3.95, -.70, .85), (.22, .22, .70), .04, 1, 'plastic')]
    # side guards, mud flaps
    for s in (1, -1): o += [box((1.72, s * 1.12, z), (1.45, .03, .09), .008, 1, 'silver') for z in (.62, .84)] + [box((x, s * 1.09, .84), (.05, .03, .55), 0, 1, 'frame') for x in (1.15, 2.30)] + [box((-.66, s * .92, .52), (.012, .52, .50), 0, 1, 'rubber')]
    # ------------ dropside body
    x0, x1, w2, zf, zs = -2.2, 4.20, 1.2, 1.20, 1.74; o += [box(((x0 + x1) / 2, 0, zf - .05), (x1 - x0, 2 * w2 - .04, .06), 0, 1, 'frame'), box(((x0 + x1) / 2, 0, zf - .012), (x1 - x0 - .08, 2 * w2 - .1, .024), 0, 1, 'wood')]
    o += [box((x, 0, 1.12), (.07, 2 * w2 - .08, .10), 0, 1, 'frame') for x in np.linspace(x0 + .3, x1 - .3, 8)]
    # corrugated boards: a folded profile gives real ribs
    prof = [(-.02, zf - .06), (.0, zf - .04), (.0, zf + .06), (-.018, zf + .08), (-.018, zf + .19), (0, zf + .21), (0, zf + .30), (-.018, zf + .32), (-.018, zf + .43), (0, zf + .45), (0, zs - .01), (-.012, zs), (-.035, zs), (-.04, zs - .02), (-.04, zf - .06)]
    def board(a, b, y): return loft([[(a, y + p, z) for p, z in prof], [(b, y + p, z) for p, z in prof]], 'board', angle=25)
    m = 1.0; xs_ = [(x0 + .05, m - .03), (m + .03, x1 - .05)]
    for a, b in xs_:
        g = board(a, b, w2 - .002); o += both(g)
        for x in (a + .35, b - .35): o += both(box((x, w2 + .001, zf + .02), (.05, .016, .16), .004, 1, 'steel'))
    g = board(-w2 + .05, w2 - .05, 0).xf(rotm('z', 90)).move(x0 + .002, 0, 0); g = orient(g); o.append(g if g.V[:, 0].min() > x0 - .01 else g)
    o += [box((x, s * (w2 - .024), (zf + zs) / 2 + .01), (.07, .055, zs - zf + .12), .008, 1, 'steel') for s in (1, -1) for x in (x0 + .03, m, x1 - .03)]
    for s, F in ((1, SIDE), (-1, RSIDE)):
        o.append(box((1.0 - .0, s * (w2 + .012), 1.475), (3.6, .012, .40), .003, 1, 'white')); pl = Plane(1, s * (w2 + .018)); o.append(text3d('DRIVING TEST', .27, 3.2, F, pl, (-s * 1.0, 1.475), .002, 'brown')); o += number(sh, F, (-s * 5.32, 1.27), .15)
    o.append(box((x0 - .010, 0, 1.475), (.012, 1.75, .36), .003, 1, 'white')); pl = Plane(0, x0 - .016); o.append(text3d('DRIVING TEST', .16, 1.22, REAR, pl, (.17, 1.475), .002, 'brown')); o += number(pl, REAR, (-.66, 1.475), .14)
    # head board with ladder rack
    o += [box((x1 - .02, 0, 1.72), (.05, 2 * w2 - .08, 1.04), .008, 1, 'board')] + [box((x1 + .015, y, 1.72), (.03, .06, 1.04), 0, 1, 'steel') for y in (-.75, 0, .75)] + [tube([(x1, -1.1, 2.2), (x1, -1.1, 2.62), (x1, 1.1, 2.62), (x1, 1.1, 2.2)], .024, 6, 'steel'), tube([(x1, -1.1, 2.42), (x1, 1.1, 2.42)], .018, 6, 'steel')] + [cyl((x1, y, 2.24), (x1, y, 2.62), .016, seg=6, mat='steel') for y in (-.55, 0, .55)]
    # rear: under-run bar, lamps, plate
    o += [box((-2.14, 0, .62), (.06, 2.2, .13), .01, 1, 'silver')] + both(box((-2.10, .55, .85), (.06, .06, .5), 0, 1, 'frame'), box((-2.165, .85, .98), (.05, .56, .15), .012, 1, 'black'))
    for s in (1, -1):
        for y, mt in ((1.05, 'left' if s > 0 else 'right'), (.91, 'tail'), (.77, 'tail'), (.65, 'reverse')): o.append(face_dir(lathe([(0, .012), (.03, .010), (.048, .002), (.05, -.01)], (-2.195, s * y, .98), (-1, 0, 0), 14, mt, 60), (-1, 0, 0)))
        o.append(box((-2.172, s * .80, .62), (.012, .30, .06), .003, 1, 'tail'))
    o += [box((-2.165, 0, .98), (.02, .56, .14), .004, 1, 'black'), plate(rpoly([(-.255, -.052), (.255, -.052), (.255, .052), (-.255, .052)], .008, 2), ((-2.1765, 0, .98), (0, -1, 0), (0, 0, 1)), .003, 'plate_r')]
    piv = {}; ws = steel_wheel(Rw, .26, .292); wd = steel_wheel(Rw, .26, .292, dual=True)
    for n_, x, y in (('wheel_fl', wb, .99), ('wheel_fr', wb, -.99), ('wheel_rl', 0, 1.02), ('wheel_rr', 0, -1.02)): o += place_wheel(wd if x == 0 else ws, x, y, Rw, n_, 13 if x else 31); piv[n_] = (x, y, Rw)
    return pg, o, lines, piv, sh

# ================================================================= driver's cab, origin = eye point
def cab():
    o = []; yl, yr = .50, -1.60; mid = (yl + yr) / 2
    N = lambda n, *g: [q.on(n) for q in flat(g)]
    # dashboard: one swept section, the hood over the instruments is raised in front of the driver
    ys = [yl, .36, .30, .22, 0, -.22, -.30, -.36, -.60, -1.0, -1.35, yr]
    def sec(y):
        k = float(sst_(.34, .27, abs(y))); h = -.565 + .222 * k; x = .70 + .005 * k + .06 * (abs(y) > .8)
        return [(1.16, y, -.60), (1.02, y, -.555), (.90, y, -.545 + .155 * k), (x + .06, y, h + .012), (x + .012, y, h), (x, y, h - .022), (x + .03 + .06 * k, y, h - .05), (x + .075 + .05 * k, y, -.60), (x + .02, y, -.625), (x + .015, y, -.68), (x + .05, y, -.84), (x + .16, y, -.93), (1.16, y, -.95)]
    S = [sec(y) for y in ys]; m = 13; V = np.concatenate([np.array(s) for s in S]); F = [(i * m + k, i * m + k + 1, (i + 1) * m + k + 1, (i + 1) * m + k) for i in range(len(S) - 1) for k in range(m - 1)]
    top = Geo(V, [f for f in F if f[0] % m < 7], 'dashtop', 50); low = Geo(V, [f for f in F if f[0] % m >= 7], 'dashlow', 40)
    for g in (top, low):
        c = g.V[g.F].mean(1); 
        if (g.N.mean(1) * (V3(0, mid, 0) - c)).sum() < 0: flipg(g)
        o.append(g)
    # instrument face
    cu = unit(V3(0, -1, 0)); cv = unit(V3(.22, 0, 1)); c = V3(.745, 0, -.475); o += N('cluster', plate(rpoly([(-.19, -.070), (.19, -.070), (.19, .070), (-.19, .070)], .035, 4), (c, cu, cv), 0, 'cluster', uvfit=True)); o.append(plate(rpoly([(-.215, -.09), (.215, -.09), (.215, .085), (-.215, .085)], .04, 4), (c - np.cross(cu, cv) * .006, cu, cv), 0, 'gloss'))
    # vents, switches, radio panel, glove box
    def vent(c, w=.15, h=.075):
        r = [box(c, (.012, w, h), .004, 1, 'black')]; r += [box((c[0] - .008, c[1], c[2] + dz), (.012, w - .02, .006), .002, 1, 'plastic') for dz in np.linspace(-h * .32, h * .32, 5)]; return r + [box((c[0] - .014, c[1], c[2]), (.008, .022, .012), .002, 1, 'grey')]
    o += vent((.725, .425, -.735), .12) + vent((.725, -.45, -.735)) + vent((.785, -.95, -.735)) + vent((.785, -1.42, -.735))
    o += [box((.725, -.72, -.735), (.02, .30, .155), .008, 1, 'gloss'), box((.712, -.72, -.705), (.008, .19, .055), .002, 1, 'screen')] + [cyl((.715, -.72 + d, -.705), (.695, -.72 + d, -.705), .017, .015, 14, 'grey', .003) for d in (-.122, .122)] + [box((.713, -.72 + (k - 3) * .038, -.768), (.010, .032, .022), .004, 1, 'plastic') for k in range(7)]
    for r in range(2):
        for k in range(5): o.append(box((.727, .30 - k * .034 - (0 if k < 5 else 0), -.745 - r * .055), (.016, .028, .042), .005, 1, 'black'))
    o += [box((.7185, .30 - k * .034, -.734), (.003, .010, .004), 0, 1, m) for k, m in enumerate(('left', 'strip', 'strip', 'tail', 'strip'))]
    o += [plate(rpoly([(-.24, -.085), (.24, -.085), (.24, .085), (-.24, .085)], .02, 3), ((.795, -1.18, -.80), (0, -1, 0), unit(V3(-.10, 0, 1))), .012, 'dashlow', .006), box((.782, -1.18, -.745), (.012, .09, .018), .004, 1, 'black')]
    # steering wheel, big and flat
    sc = V3(.44, 0, -.47); ax = unit(V3(-.50, 0, .866)); up = unit(V3(.866, 0, .50)); W_ = np.stack([V3(0, -1, 0), up, ax], 1); on_ = lambda p: sc + W_ @ np.array(p, float); st = []
    n = 44; T = [on_((.235 * math.cos(a), .235 * math.sin(a), .045)) for a in np.linspace(0, 2 * math.pi, n, endpoint=False)]; st.append(tube(T, .0165, 10, 'rubber', closed=True))
    for a, w in ((-20, 1), (200, 1), (-90, 1.25)):
        d = V3(math.cos(rad(a)), math.sin(rad(a)), 0); p = V3(-d[1], d[0], 0); s_ = [[on_(d * r + p * x * ww + V3(0, 0, z + h * .010)) for x, h in ((-1, 0), (-.8, 1), (.8, 1), (1, 0), (.8, -1), (-.8, -1))] for r, ww, z in ((.05, .040 * w, .012), (.13, .025 * w, .016), (.19, .021 * w, .032), (.230, .024 * w, .045))]; st.append(loft(s_, 'dashtop', caps=False, angle=50))
    hub = rpoly([(-.082, -.062, .04), (.082, -.062, .04), (.092, .045, .04), (-.092, .045, .04)], .04, 5); st.append(plate(hub, (on_((0, 0, .034)), W_[:, 0], W_[:, 1]), .05, 'dashtop', .016, seg=3)); st.append(plate(offset(hub, .022), (on_((0, 0, .0505)), W_[:, 0], W_[:, 1]), 0, 'plastic'))
    o += N('steering', st); o += [cyl(on_((0, 0, 0)), on_((0, 0, -.32)), .036, .045, 12, 'plastic'), pad(on_((0, 0, -.07)), (.14, .12, .11), .03, 'dashtop').rot('y', -30, on_((0, 0, -.07)))]
    for s, n_ in ((1, 'stalk_left'), (-1, 'stalk_right')): a = on_((-.03 * s, 0, -.03)); b = on_((-.17 * s, .02, -.015)); e = on_((-.215 * s, .024, -.008)); o += N(n_, cyl(a, b, .008, .009, 8, 'plastic'), cyl(b, e, .0115, .010, 10, 'plastic', .003))
    # gear lever on the console right of the driver
    kb = V3(.36, -.34, -1.03); kt = V3(.30, -.31, -.60); o += [pad((.42, -.36, -1.05), (.46, .24, .14), .04, 'dashlow'), orient(lathe([(.075, 0), (.070, .02), (.050, .035), (.056, .05), (.036, .068), (.041, .082), (.020, .10), (.0, .10)], kb + V3(0, 0, -.01), kt - kb, 14, 'rubber', 60))]
    kn = unit(kt - kb); lv = [cyl(kb, kt - kn * .02, .0085, .0075, 8, 'steel'), orient(lathe([(0, -.045), (.013, -.045), (.017, -.03), (.024, -.012), (.0275, .006), (.0255, .020), (.0205, .026), (0, .027)], kt, kn, 18, 'gloss', 60))]
    ku = V3(0, -1, 0); kv = unit(np.cross(kn, ku)); o += N('lever_manual', lv) + N('knob_face', plate([(.0195 * math.cos(a), .0195 * math.sin(a)) for a in np.linspace(0, 2 * math.pi, 20, endpoint=False)], (kt + kn * .0278, ku, kv), 0, 'knob_face', uvfit=True))
    o += [box((.10, -.30, -1.02), (.26, .05, .05), .015, 1, 'black').rot('y', -14, (.1, -.3, -1.02))]
    # pedals on arms
    for n_, y, w, h, x in (('pedal_clutch', .19, .075, .075, .70), ('pedal_brake', .0, .085, .075, .70), ('pedal_gas', -.17, .060, .17, .72)):
        nn = unit(V3(-.80, 0, .60)); v = unit(V3(.60, 0, .80)); c = V3(x, y, -1.02); g = [plate(rpoly([(-w / 2, -h / 2), (w / 2, -h / 2), (w / 2, h / 2), (-w / 2, h / 2)], .012, 2), (c, V3(0, -1, 0), v), .014, 'rubber', .003)] + [box((0, 0, 0), (w * .8, .006, .004), 0, 1, 'grey').xf(np.stack([V3(0, -1, 0), v, nn], 1), c + v * t + nn * .004) for t in np.linspace(-h * .34, h * .34, 4 if h < .1 else 7)]
        g.append(tube([c - nn * .012, c + V3(.10, 0, .05), c + V3(.17, 0, .22)], .010, 6, 'steel')); o += N(n_, g)
    # floor, engine cover, seat edge kept out of view
    o += [box((.35, mid, -1.22), (1.7, yl - yr + .16, .04), 0, 1, 'floor')] + [box((x, 0, -1.197), (.02, .7, .006), 0, 1, 'rubber') for x in np.linspace(-.1, .6, 8)]
    # toe board
    o.append(face_dir(Geo([(1.0, yl, -.93), (1.0, yr, -.93), (.92, yr, -1.2), (.92, yl, -1.2)], [(0, 1, 2, 3)], 'dashlow'), (-1, 0, 0)))
    # front frame: scuttle, pillars, header with sun visors
    def bar(a, b, w, d, mat='pillar', rr=.02, inw=(0, 0, 1)): a, b = np.array(a, float), np.array(b, float); q = rpoly([(-w, -d), (w, -d), (w, d), (-w, d)], rr, 3); return tube([a, (a + b) / 2, b], 1., mat=mat, sect=[tuple(p) for p in q], up=inw, angle=60)
    for s, y in ((1, yl), (-1, yr)): 
        o.append(bar((1.12, y, -.62), (.86, y - s * .015, .62), .030, .045, 'pillar', .02, (0, 1, 0))); o.append(bar((1.145, y - s * .034, -.60), (.885, y - s * .049, .60), .012, .012, 'black', .005, (0, 1, 0)))
        o.append(bar((.28, y + s * .01, -.62), (.24, y, .62), .035, .025, 'pillar', .015, (0, 1, 0)))                                  # rear edge of the door window
        # door: sill, card, arm rest, handle, window winder
        o += [bar((1.10, y, -.63), (-.55, y, -.60), .045, .035, 'dashtop', .03, (0, 0, 1)), box((.27, y + s * .045, -.92), (1.70, .05, .60), .01, 1, 'dashlow'), pad((.22, y - s * .005, -.78), (.46, .07, .06), .02, 'dashtop'), box((.62, y + s * .012, -.74), (.12, .02, .035), .008, 1, 'steel'), cyl((.50, y + s * .02, -.92), (.50, y - s * .025, -.92), .012, seg=8, mat='black'), box((.45, y - s * .02, -.90), (.12, .012, .02), .004, 1, 'black')]
        o.append(bar((.88, y, .60), (-.55, y, .60), .04, .05, 'pillar', .02, (0, 0, 1)))
    # small quarter light bar on the driver's door and the big mirrors
    o.append(bar((.80, yl + .012, -.60), (.72, yl + .010, .58), .010, .012, 'black', .004, (0, 1, 0)))
    o += [box((.93, mid, .63), (.20, yl - yr, .12), .04, 1, 'pillar'), box((.60, mid, .70), (.9, yl - yr, .03), 0, 1, 'cream'), bar((1.13, yl, -.60), (1.13, yr, -.60), .02, .03, 'black', .008, (0, 0, 1))]
    o += [box((.83, y, .545), (.018, w, .15), .008, 1, 'grey').rot('y', 18, (.83, y, .60)) for y, w in ((.02, .62), (-1.0, .62))]
    for s, y, n_ in ((1, yl + .27, 'mirror_left'), (-1, yr - .27, 'mirror_right')):
        c = V3(1.02, y, -.12); g = big_mirror((0, 0, 0), .40, .20, node='mirror_left', arm=None); a = 22 * s if s > 0 else -38
        # turn the glass to the eye like a set mirror
        for q in g: q = q.rot('z', a).move(*c); o.append(q.on(n_) if q.mat == 'mirror' else q)
        o += [tube(spline([(1.05, y - s * .24, .50), (1.09, y - s * .05, .42), (1.08, y, .22), (1.07, y, -.36), (1.08, y - s * .06, -.52), (1.06, y - s * .25, -.58)], 4), .013, 7, 'black')]
    # wipers seen through the glass
    for y in (.05, -.95): o += [tube([(1.165, y - .32, -.575), (1.16, y - .05, -.545), (1.14, y + .12, -.50)], [.010, .008, .006], 5, 'black'), tube([(1.155, y - .20, -.555), (1.135, y + .40, -.47)], .007, 4, 'rubber')]
    keep = ('steering', 'cluster', 'mirror_left', 'mirror_right', 'lever_manual', 'knob_face', 'pedal_clutch', 'pedal_brake', 'pedal_gas', 'stalk_left', 'stalk_right')
    for g in o:
        if g.node not in keep: g.node = 'cab_glass' if g.mat == 'clear' else 'cab_dash' if g.mat in ('dashtop', 'dashlow', 'plastic', 'gloss', 'screen') else 'cab_frame' if g.mat in ('pillar', 'cream') else 'cab_parts'
    piv = dict(steering=sc, lever_manual=kb, knob_face=kb, cluster=c * 0 + V3(.745, 0, -.475), mirror_left=(1.02, yl + .27, -.12), mirror_right=(1.02, yr - .27, -.12), stalk_left=on_((0, 0, -.03)), stalk_right=on_((0, 0, -.03)), pedal_clutch=(.87, .19, -.80), pedal_brake=(.87, 0, -.80), pedal_gas=(.89, -.17, -.80))
    g = lambda a: (GL @ a).round(5).tolist(); ex = dict(steering=dict(axis=g(ax)), pedal_clutch=dict(axis=[0, 0, 1]), pedal_brake=dict(axis=[0, 0, 1]), pedal_gas=dict(axis=[0, 0, 1])); return o, piv, ex
def sst_(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)

def run(name):
    import pickle
    reset()
    if name == 'cab':
        o, piv, ex = cab(); gr = gather(o); sh = ao_colors(gr, (), dist=.6, floor=.22, ground=False); write_glb(os.path.join(OUT, 'cab.glb'), gr, sh, piv, ex)
    else:
        MATS['paint']['map'] = name + '-ao.webp'; pg, o, lines, piv, s = truck() if name == 'truck' else coach(dict(coaster=COASTER, bus=BUS)[name]); o = flat(o)
        L, ro, W, z0, H = dict(truck=(1.95, -4.40, 2.4, .5, 2.86), coaster=(7, 1.8, 2.05, .32, 2.62), bus=(9.6, 2.6, 2.45, .30, 3.02))[name]; pm = map_big(L, ro, W, z0, H)
        pg = [pm.uv(g) for g in pg]; bigbake(pm, pg, o, name + '-ao.webp', lines) if 'nobake' not in sys.argv else None
        gr = gather(pg + o); sh = ao_colors(gr, ()); write_glb(os.path.join(OUT, name + '.glb'), gr, sh, piv)
    pickle.dump((gr, sh, piv), open(f'{WORK}/{name}.pkl', 'wb'))

if __name__ == '__main__':
    import sys
    for n in [a for a in sys.argv[1:] if a != 'nobake'] or ['truck', 'coaster', 'bus', 'cab']: run(n)
