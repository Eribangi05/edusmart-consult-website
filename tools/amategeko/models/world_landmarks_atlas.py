"""The picture sheet of the landmark buildings (world_landmarks.py): lm-atlas.webp, 2048 x 2048. Window bays are small rooms behind glass, built
and rendered in Blender (Cycles) straight from the front; the other squares are drawn from noise. All invented: no photograph is used.
    python world_landmarks_atlas.py [draw | names of bays]            (needs bpy, numpy, Pillow; about three minutes on two threads)"""
import os, sys, math, numpy as np
from PIL import Image
from world_common import *
CELL = 256
# name: (column, row, size in cells, metres across). Read by world_landmarks.py too
TILES = dict(office=(0, 0, 2, 3.6), office2=(2, 0, 2, 3.6), lobby=(4, 0, 2, 4.4), shop=(6, 0, 2, 4.4), room=(0, 2, 2, 3.6), room2=(2, 2, 2, 3.6), ribbon=(4, 2, 2, 3.6), gravel=(6, 2, 2, 8.0),
    plaster=(0, 4, 1, 4.0), concrete=(1, 4, 1, 4.0), stone=(2, 4, 1, 2.4), paving=(3, 4, 1, 2.4), brick=(4, 4, 1, 1.6), metal=(5, 4, 1, 2.4), louvre=(6, 4, 1, 1.6), soffit=(7, 4, 1, 3.6),
    hedge=(0, 5, 1, 1.6), flowers=(1, 5, 1, 1.6), grass=(2, 5, 1, 4.0), water=(3, 5, 1, 6.0), mosaic=(4, 5, 1, 1.2), dome=(5, 5, 1, 4.0), plain=(6, 5, 1, 4.0), membrane=(7, 5, 1, 6.0),
    spray=(0, 6, 1, 2.0), plant=(1, 6, 1, 2.4), cream=(2, 6, 1, 4.0), wood=(3, 6, 1, 2.4), terrace=(4, 6, 1, 3.0),
    blades0=(5, 6, 1, 7.2), blades1=(6, 6, 1, 7.2), blades2=(7, 6, 1, 7.2),
    perfo=(0, 7, 1, 12.0), lattice0=(1, 7, 1, 11.0), lattice1=(2, 7, 1, 11.0), fabric=(3, 7, 1, 12.0), cushion=(4, 7, 1, 4.0), fins=(5, 7, 1, 17.0), city=(6, 7, 1, 24.0), pitch=(7, 7, 1, 170.0))
# the narrow fins of the hotel: most are pale (cream, rose, sand), the strong tones stand between them
BLADES = [((.66, .56, .45), 9), ((.66, .43, .36), 8), ((.60, .47, .33), 5), ((.44, .065, .050), 5), ((.58, .17, .070), 4), ((.60, .30, .085), 3), ((.55, .44, .12), 3), ((.27, .35, .12), 3)]
def bays():
    import bpy
    from mathutils import Vector
    T = os.path.join(TMP, 'bay'); os.makedirs(T, exist_ok=True)
    def scene(name, W, H, muls, trans, frame, tint, back, blinds=0, curtain=0, lights=2, door=0, seed=0, spandrel=0):
        if len(sys.argv) > 1 and name not in sys.argv[1:]: return                    # only the bays that were asked for
        bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; r = np.random.default_rng(seed); n = [0]
        def mat(col, rough=.7, em=0, metal=0, mix=0):
            n[0] += 1; m = bpy.data.materials.new('m%d' % n[0]); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value = (*col, 1); b.inputs['Roughness'].default_value = rough; b.inputs['Metallic'].default_value = metal
            if em: b.inputs['Emission Color'].default_value = (1, .92, .78, 1); b.inputs['Emission Strength'].default_value = em
            return m
        def box(a, b, m):
            c = [(p + q) / 2 for p, q in zip(a, b)]; bpy.ops.mesh.primitive_cube_add(size=1, location=c); o = bpy.context.object; o.scale = [max(1e-3, abs(q - p)) for p, q in zip(a, b)]; o.data.materials.append(m); return o
        wall, floor, ceil, fr = mat(back), mat((.18, .15, .12)), mat((.62, .61, .58)), mat(frame, .35, metal=.3); D = 5
        box((-3, D, -1), (W + 3, D + .1, H + 1), wall); box((-3, 0, -.1), (W + 3, D, 0), floor); box((-3, 0, H), (W + 3, D, H + .1), ceil); box((-.6, 0, 0), (-.5, D, H), wall); box((W + .5, 0, 0), (W + .6, D, H), wall)
        for i in range(lights): x = W * (i + .5) / lights; box((x - .45, 1.2, H - .06), (x + .45, 1.45, H - .03), mat((1, 1, 1), em=4)); box((x - .45, 3.2, H - .06), (x + .45, 3.45, H - .03), mat((1, 1, 1), em=4))
        for i in range(0 if name == 'lobby' else 5):                                                        # furniture and people-high things in the dark of the room
            x, y = r.uniform(.2, W - .5), r.uniform(1.0, 3.6); h = r.uniform(.5, 1.1); g_ = r.uniform(.06, .22); box((x, y + .8, 0), (x + r.uniform(.4, 1.3), y + 1.3, h), mat((g_ * 1.15, g_, g_ * .85), .6))
        if curtain:
            for s in (0, 1):
                for k in range(9): a = .1 + k * .085; x = a if not s else W - a; box((x - .04, .22 + .04 * (k % 2), .02), (x + .04, .26 + .04 * (k % 2), H - .04), mat((.72, .66, .55), .9))
        for i in range(blinds):
            lo = W * i / blinds; hi = W * (i + 1) / blinds; drop = r.choice([.0, .25, .45, .8, 1.0]); z = H
            while z > H * (1 - drop): box((lo + .04, .16, z - .035), (hi - .04, .19, z), mat((.70, .69, .64), .8)); z -= .06
        g = mat(tint, .02); g.node_tree.nodes['Principled BSDF'].inputs['Transmission Weight'].default_value = 1; g.node_tree.nodes['Principled BSDF'].inputs['IOR'].default_value = 1.35; bpy.ops.mesh.primitive_plane_add(size=1, location=(W / 2, .06, H / 2), rotation=(math.pi / 2, 0, 0)); o = bpy.context.object; o.scale = (W, H, 1); o.data.materials.append(g)
        if spandrel: box((0, .02, 0), (W, .05, spandrel), mat(tuple(v * .35 for v in tint), .2)); box((0, -.02, spandrel - .03), (W, .1, spandrel + .03), fr)
        t = .055
        for x in [0] + muls + [W]: box((x - t / 2, -.06, 0), (x + t / 2, .1, H), fr)
        for z in [0] + trans + [H]: box((0, -.045, z - t / 2), (W, .1, z + t / 2), fr)
        if door: x0, x1 = muls[0], muls[1]; box((x0 + .02, -.05, 0), (x1 - .02, .02, .22), fr); box(((x0 + x1) / 2 - .05, -.06, 0), ((x0 + x1) / 2 + .05, .02, trans[-1]), fr); [box(((x0 + x1) / 2 + s * .14 - .015, -.12, .8), ((x0 + x1) / 2 + s * .14 + .015, -.09, 1.5), mat((.8, .8, .8), .2, metal=1)) for s in (-1, 1)]
        w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; N, L = w.node_tree.nodes, w.node_tree.links; bg = next(q for q in N if q.type == 'BACKGROUND'); tc = N.new('ShaderNodeTexCoord'); sp = N.new('ShaderNodeSeparateXYZ'); L.new(tc.outputs['Generated'], sp.inputs[0]); rp = N.new('ShaderNodeValToRGB'); e = rp.color_ramp.elements; e[0].position = .49; e[0].color = (.16, .15, .11, 1); e[1].position = .53; e[1].color = (.78, .86, .95, 1); q = e.new(.8); q.color = (.30, .50, .85, 1); mp = N.new('ShaderNodeMapRange'); mp.inputs[1].default_value = -1; L.new(sp.outputs[2], mp.inputs[0]); L.new(mp.outputs[0], rp.inputs[0]); L.new(rp.outputs[0], bg.inputs[0]); bg.inputs[1].default_value = .55
        c = bpy.data.cameras.new('c'); c.type = 'ORTHO'; c.ortho_scale = max(W, H); co = bpy.data.objects.new('c', c); sc.collection.objects.link(co); co.location = (W / 2, -6, H / 2); co.rotation_euler = (math.pi / 2, 0, 0); sc.camera = co
        sc.render.engine = 'CYCLES'; sc.render.threads_mode = 'FIXED'; sc.render.threads = 1; sc.cycles.samples = 40; sc.cycles.use_denoising = True; sc.cycles.max_bounces = 6; sc.render.resolution_x = sc.render.resolution_y = 512; sc.view_settings.view_transform = 'Standard'; sc.render.pixel_aspect_x = 1; sc.render.filepath = f'{T}/{name}.png'
        if W != H: sc.render.resolution_y = round(512 * H / W)
        bpy.ops.render.render(write_still=True)
    al, dk = (.62, .64, .65), (.10, .11, .12)
    scene('office', 3.6, 3.2, [1.2, 2.4], [2.4], al, (.50, .68, .74), (.42, .40, .36), blinds=3, lights=2, seed=1)
    scene('office2', 3.6, 3.2, [1.2, 2.4], [2.4], al, (.50, .68, .74), (.34, .32, .30), blinds=0, lights=1, seed=2)
    scene('lobby', 4.4, 4.2, [1.1, 2.2, 3.3], [2.9], dk, (.60, .74, .76), (.50, .47, .41), lights=3, seed=3)
    scene('shop', 4.4, 4.2, [1.2, 3.2], [2.5], dk, (.66, .78, .78), (.60, .56, .50), lights=3, door=1, seed=4)
    scene('room', 3.6, 3.1, [1.8], [], dk, (.62, .74, .76), (.54, .50, .43), curtain=1, lights=1, seed=5)
    scene('room2', 3.6, 3.1, [1.8], [], dk, (.62, .74, .76), (.45, .38, .30), curtain=1, blinds=0, lights=0, seed=6)
    scene('ribbon', 3.6, 3.2, [.9, 1.8, 2.7], [], al, (.45, .66, .78), (.40, .39, .36), blinds=4, lights=2, seed=7, spandrel=.75)
def tone_(c): return np.clip(c, 0, 1) ** .4545
def draw():
    S = CELL; A = np.ones((8 * S, 8 * S, 3), 'f8') * .8; T = os.path.join(TMP, 'bay'); X, Y = np.meshgrid(np.arange(S) / S, np.arange(S) / S)
    old = np.asarray(Image.open(os.path.join(OUT, 'lm-atlas.webp')).convert('RGB')).astype('f8') / 255 if os.path.exists(os.path.join(OUT, 'lm-atlas.webp')) else A * 1
    def put(k, a):
        c, r, n, _ = TILES[k]; a = np.asarray(a, 'f8'); a = np.dstack([a] * 3) if a.ndim == 2 else a
        if a.shape[0] != n * S: a = np.asarray(Image.fromarray((np.clip(a, 0, 1) * 255).astype('uint8')).resize((n * S, n * S), Image.LANCZOS)) / 255.
        A[r * S:(r + n) * S, c * S:(c + n) * S] = a
    for k in ('office', 'office2', 'lobby', 'shop', 'room', 'room2', 'ribbon'):
        if not os.path.exists(f'{T}/{k}.png'): c, r, n, _ = TILES[k]; A[r * S:(r + n) * S, c * S:(c + n) * S] = old[r * S:(r + n) * S, c * S:(c + n) * S]; continue     # not rendered this time: keep it as it is
        a = np.asarray(Image.open(f'{T}/{k}.png').convert('RGB')).astype('f8') / 255; h5 = a.shape[0]; sky = np.linspace(1, .45, h5)[:, None] * (.80 + .45 * (fbm(h5, a.shape[1], 2.6, 40 + len(k), .5, 5, ax=.6) - .5)); dull = a.mean(2, keepdims=True); a = dull + (a - dull) * .8
        put(k, 1 - (1 - a * .95) * (1 - sky[..., None] * np.array((.20, .30, .37))))                       # the sky lies faintly on every pane
    N = lambda s, b=2., lo=0, ax=1., h=S: fbm(h, h, b, s, lo, ax=ax); g3 = lambda a, c: a[..., None] * np.array(c)
    streak = N(5, 1.4, 1, ax=.10); dirt = N(6, 2.2); fine = N(7, .6, 20)
    wall = 1 - .05 * sm(.5, .8, streak) - .06 * dirt - .02 * fine
    put('plaster', g3(wall, (1, .992, .97))); put('plain', .955 + .05 * (N(9, 1.6) - .5))
    c = 1 - .22 * N(11, 1.8) - .16 * sm(.45, .8, N(12, 1.4, 1, ax=.12)) - .10 * fine; c[:2] *= .8; put('concrete', g3(c, (1, .985, .955)))
    st = np.ones((S, S)); r = np.random.default_rng(3); nst = (4, 2)
    for i in range(nst[0]):
        for j in range(nst[1]):
            y0, y1 = i * S // nst[0], (i + 1) * S // nst[0]; o = (i % 2) * S // 4; xs = (np.arange(S // nst[1]) + j * S // nst[1] + o) % S; st[y0:y1, xs] = r.uniform(.80, .98); st[y0:y0 + 2] *= .55; st[y0:y1, xs[:2]] *= .55
    put('stone', g3(st * (1 - .18 * N(14, 1.3, 2) - .10 * fine), (1, .97, .92)))
    pv = np.ones((S, S)); k = 4
    for i in range(k):
        for j in range(k): pv[i * S // k:(i + 1) * S // k, j * S // k:(j + 1) * S // k] = r.uniform(.82, 1)
    e = np.minimum(np.minimum(X * k % 1, 1 - X * k % 1), np.minimum(Y * k % 1, 1 - Y * k % 1)); put('paving', g3(pv * (.62 + .38 * sm(.0, .035, e)) * (1 - .22 * dirt), (1, .975, .93)))
    bw, bh = 8, 16; row = np.floor(Y * bh); bx = X * bw + .5 * (row % 2); ID = np.random.default_rng(8).uniform(.70, 1.0, (bh, bw + 1)); b = ID[row.astype(int), np.floor(bx).astype(int) % bw]; e = np.minimum(np.minimum(bx % 1, 1 - bx % 1) / bw, np.minimum(Y * bh % 1, 1 - Y * bh % 1) / bh); put('brick', g3(b * (.62 + .38 * sm(.002, .008, e)) * (1 - .2 * dirt) * 1.1, (1, .72, .55)))
    m = 1 - .05 * N(21, 1.5) - .05 * fine; m[:, :2] *= .72; m[:2] *= .72; put('metal', m)
    put('louvre', .50 + .5 * sm(.12, .55, Y * 16 % 1) - .06 * dirt); so = 1 - .05 * dirt; so[:, ::S // 6] *= .86; so = so * 1.; [so.__setitem__((slice(S // 2 - 5, S // 2 + 5), slice(x - 5, x + 5)), 1.0) for x in (S // 4, 3 * S // 4)]; put('soffit', so * .97)
    lf = N(31, .9, 6); l2 = N(32, .5, 24); h = .55 + .75 * lf * (.4 + l2); put('hedge', np.dstack([h * .80, h * .96, h * .46]))
    fl = np.dstack([h * .50, h * .62, h * .24]); rr = np.random.default_rng(5)
    for i in range(520):
        x, y = rr.integers(0, S, 2); q = rr.uniform(1.8, 4.6); c0 = np.array([.98, .78 + rr.random() * .12, .10]) * rr.uniform(.8, 1); D = (np.minimum(abs(X * S - x), S - abs(X * S - x)) ** 2 + np.minimum(abs(Y * S - y), S - abs(Y * S - y)) ** 2) < q * q; fl[D] = c0 * (.8 + .2 * l2[D][:, None])
    put('flowers', fl); g = .55 + .6 * N(33, 1.0, 3) * (.5 + l2); put('grass', np.dstack([g * .80, g * .86, g * .44]))
    w = N(41, 2.4, 2); put('water', np.dstack([.30 + .5 * sm(.55, .8, w), .72 + .3 * sm(.5, .8, w), .86 + .2 * sm(.5, .8, w)]))
    mo = np.random.default_rng(6).uniform(.72, 1, (16, 16)); mo = mo[(Y * 16).astype(int), (X * 16).astype(int)] * (.75 + .25 * sm(0, .1, np.minimum(np.minimum(X * 16 % 1, 1 - X * 16 % 1), np.minimum(Y * 16 % 1, 1 - Y * 16 % 1)))); put('mosaic', mo)
    # one panel of the dome: a diamond net of thin bars over a pale skin, light where the skin is thin
    d1, d2 = (X + Y) * 3 % 1, (X - Y) * 3 % 1; ln = np.minimum(np.minimum(d1, 1 - d1), np.minimum(d2, 1 - d2)); p = .80 + .16 * sm(0, .5, ln) * 2 - .07 * N(51, 1.8); p *= .60 + .40 * sm(.025, .07, ln); ed = np.minimum(np.minimum(X, 1 - X), np.minimum(Y, 1 - Y)); p *= .55 + .45 * sm(.006, .02, ed); put('dome', p)
    mb = 1 - .30 * N(61, 2.0) - .12 * sm(.5, .7, N(62, 2.5)); mb[:2] *= .8; put('membrane', g3(mb, (1, .99, .97)))
    gr = 1 - .35 * N(63, 2.2, h=512) - .25 * fbm(512, 512, .3, 64, 60); x5, y5 = np.meshgrid(np.arange(512) / 512, np.arange(512) / 512); gr *= 1 - .12 * ((x5 * 4 % 1) < .012); put('gravel', g3(gr, (1, .99, .965)))
    sp = .82 + .5 * N(71, 1.2, 2, ax=.2) - .25; put('spray', sp); pl = .35 + .45 * sm(.1, .6, (X * 12) % 1); pl[:20] = .8; pl[-20:] = .5; put('plant', pl)
    put('cream', g3(1 - .06 * sm(.4, .8, streak) - .07 * dirt - .02 * fine, (1, .97, .90))); wd = 1 - .35 * N(81, 1.5, 2, ax=.06); wd[:, ::S // 10] *= .55; put('wood', g3(wd, (1, .86, .66)))
    # which tones stand together changes slowly along the wall and from floor to floor; W_ gives the chance of each fin
    def tones(rb, n, floors, v):
        k = np.array([p[1] for p in BLADES], 'f8'); o = np.zeros((floors, n, 3)); hold = None; ph = rb.uniform(0, 6.28, 8)
        for f in range(floors):
            for i in range(n):
                w = k * np.array([1.05 + math.sin(i * .16 * (1 + .2 * q) + ph[q] + v * 2 + f * .5) for q in range(8)]) ** 1.3; c = hold if hold is not None and rb.random() < .3 else np.array(BLADES[rb.choice(8, p=w / w.sum())][0]); hold = c; o[f, i] = c * rb.uniform(.86, 1.08)
        return np.clip(o, 0, 1)
    for v in range(3):                                                              # the hotel from afar: 32 fins to a square, two floors, dark glass between them
        rb = np.random.default_rng(90 + v); t = tones(rb, 32, 2, v); b = np.ones((S, S, 3)) * .36
        for f in range(2):
            for i in range(32): x0 = i * 8; w_ = rb.integers(4, 7); b[f * S // 2 + 6:(f + 1) * S // 2, x0:x0 + w_] = tone_(t[f, i] * 1.5)
            b[f * S // 2:f * S // 2 + 6] = .80
        put('blades%d' % v, b)
    t = tones(np.random.default_rng(12), 32, 5, 0); b = np.zeros((S, S, 3))                    # 32 whole fins of 8 dots, five floors high
    for f in range(5):
        for i in range(32): b[f * S // 5:(f + 1) * S // 5, i * 8:i * 8 + 8] = tone_(t[f, i] * 1.5)
    put('fins', b * (1 - .07 * N(83, 1.4))[..., None])
    # the stadium: sheets with diamond holes in changing sizes, held by a fine frame; the arena: brown slats in rings and zigzags after the manner of imigongo
    q = 28; gx, gy = X * q % 1 - .5, (Y * q + .5 * (np.floor(X * q) % 2)) % 1 - .5; big = .30 + .13 * np.sin(np.floor(X * q) / q * 12.566) * np.sin(np.floor(Y * q) / q * 6.283); hole = sm(-.05, .05, big - (abs(gx) + abs(gy))); pf = (.93 - .07 * dirt) * (1 - .80 * hole); fr_ = np.minimum(X * 2 % 1, 1 - X * 2 % 1) < .012; pf = np.where(fr_ | ((Y * 3 % 1) < .018), .70, pf); put('perfo', g3(pf, (1, .97, .90)))
    def slats(d, k): t = d * k % 1; return sm(.0, .10, t) * sm(.60, .50, t)
    cx_, cy_ = abs(X - .5), abs(Y - .5); rr_ = np.hypot(X - .5, Y - .5); zig = slats(Y + abs(X * 4 % 1 - .5) * .28, 13); z2 = slats(Y - abs(X * 4 % 1 - .5) * .28, 13)
    def brown(a, e): a = np.maximum(a, (e < .012) * .8); c = np.array((.62, .52, .43)) * a[..., None] + np.array((.115, .10, .085)) * (1 - a[..., None]); return c * (1 - .12 * dirt)[..., None]
    ed = np.minimum(X * 2 % 1, 1 - X * 2 % 1); put('lattice0', brown(np.where(rr_ < .455, slats(rr_, 14), zig), ed)); put('lattice1', brown(np.where(Y > .5, zig, z2), ed))
    fb_ = .95 - .10 * N(91, 1.8) - .05 * sm(.5, .8, N(92, 1.4, 1, ax=.12)); fb_ *= 1 - .10 * (abs(X * 4 % 1 - .5) > .485); fb_ *= 1 - .05 * ((Y * 6 % 1) < .02); put('fabric', g3(fb_, (1, .965, .89)))
    # one stretch of the dome: air cushions, bright in the middle, with thin bars crossing before them
    u1, u2 = (X + Y) % 1, (X - Y) % 1; ln = np.minimum(np.minimum(u1, 1 - u1), np.minimum(u2, 1 - u2)); cu = .80 + .20 * sm(0, .42, ln) - .04 * N(51, 1.8); cu *= .80 + .20 * sm(.008, .035, ln); cu *= .90 + .10 * sm(.0, .03, np.minimum(X, 1 - X)); put('cushion', cu)
    # towers of the town from afar; the running track with its field
    wx, wy = X * 10 % 1, Y * 8 % 1; ci = np.random.default_rng(15).uniform(.24, .46, (8, 10))[(Y * 8).astype(int), (X * 10).astype(int)]; w_ = sm(.12, .2, wx) * sm(.88, .8, wx) * sm(.25, .33, wy) * sm(.86, .78, wy); put('city', (.93 - .06 * dirt)[..., None] * (1 - w_[..., None]) + (ci[..., None] * np.array((.86, 1, 1.12))) * w_[..., None])
    px, py = (X - .5) * 97, (Y - .5) * 171; ey = np.maximum(abs(py) - 48, 0); dd = np.hypot(px, ey); tk = np.ones((S, S, 3)) * np.array((.56, .47, .38)); tk[dd < 46] = (.60, .30, .25); tk[dd < 36] = (.30, .42, .18); st_ = ((py + 90) // 9) % 2; g_ = (abs(px) < 33) & (abs(py) < 52); tk[g_] = np.where(st_[g_][:, None] > 0, (.30, .47, .18), (.25, .41, .15)); tk[(abs(dd - 36) < .5) | (abs(dd - 45.6) < .5)] = .78; put('pitch', tk)
    tr = 1 - .2 * dirt; tr[::S // 6] *= .7; tr[:, ::S // 6] *= .7; put('terrace', g3(tr, (1, .95, .88)))
    save('lm-atlas.webp', A, 74)
if __name__ == '__main__':
    if len(sys.argv) < 2 or sys.argv[1] != 'draw': bays()
    draw()
