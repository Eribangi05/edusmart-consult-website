"""The third picture sheet of the landmark buildings: lm-atlas3.webp, 2048 x 1024, for the houses round the KCC roundabout (kcc, radisson, kbc,
heights in world_landmarks.py). The four rooms behind glass are built and rendered in Blender (Cycles), straight from the front, with their own warm
lamps; the other squares are drawn from noise. All invented: no photograph is used, the words are common words.
    python world_landmarks_atlas3.py [draw | names of rooms]          (needs bpy, numpy, Pillow; the rooms take about a minute each on one thread)"""
import os, sys, math, numpy as np
from PIL import Image, ImageDraw, ImageFont
from world_common import *
C3, W3, H3 = 256, 2048, 1024
# name: (column, row, cells across, cells down, metres across). Read by world_landmarks_lib.py too
TILES3 = dict(hall=(0, 0, 2, 2, 4.8), guest=(2, 0, 2, 2, 3.6), store=(4, 0, 2, 2, 4.4), desk=(6, 0, 2, 2, 3.6),
    etfe=(0, 2, 1, 1, 4.0), sand=(1, 2, 1, 1, 4.8), clad=(2, 2, 1, 1, 4.8), terra=(3, 2, 1, 1, 2.4), signs=(4, 2, 2, 1, 1.0), slab=(6, 2, 1, 1, 4.8), leaf=(7, 2, 1, 1, 2.0),
    fins3=(0, 3, 2, 1, 17.0), veil0=(2, 3, 1, 1, 7.2), veil1=(3, 3, 1, 1, 7.2), veil2=(4, 3, 1, 1, 7.2), cloth=(5, 3, 1, 1, 1.0), grid=(6, 3, 1, 1, 7.2), bloom=(7, 3, 1, 1, 2.0))
SIGNS = ['IKAWA', 'ISOKO', 'BOOKS', 'BAKERY', 'PHARMACY', 'BANK', 'RESTAURANT', 'SHOPS']   # two columns, four rows in the square 'signs'
SHOP = [(.10, .13, .16), (.46, .10, .07), (.09, .24, .20), (.52, .30, .10), (.07, .30, .16), (.08, .17, .34), (.30, .12, .09), (.16, .16, .17)]
# the fins of the hotel, after the photograph of the day: cream, rose and sand, with groups of brick red, orange, amber and olive between them
FIN = [((.86, .72, .60), 8), ((.84, .52, .44), 8), ((.80, .62, .44), 5), ((.60, .11, .085), 5), ((.76, .29, .12), 4.5), ((.80, .50, .16), 3.5), ((.66, .58, .20), 3), ((.45, .50, .20), 2)]
T = os.path.join(TMP, 'bay3')
def rooms(names):
    import bpy
    os.makedirs(T, exist_ok=True)
    for name in names:
        W, H, D = dict(hall=(4.8, 4.2, 8), guest=(3.6, 3.1, 4.6), store=(4.4, 4.0, 5), desk=(3.6, 3.3, 7))[name]; r = np.random.default_rng(len(name) * 7 + 3)
        bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene
        def mat(c, rough=.7, em=0, metal=0):
            m = bpy.data.materials.new('m'); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value = (*c, 1); b.inputs['Roughness'].default_value = rough; b.inputs['Metallic'].default_value = metal
            if em: b.inputs['Emission Color'].default_value = (*c, 1); b.inputs['Emission Strength'].default_value = em
            return m
        def box(a, b, m): bpy.ops.mesh.primitive_cube_add(size=1, location=[(p + q) / 2 for p, q in zip(a, b)]); o = bpy.context.object; o.scale = [max(1e-3, abs(q - p)) for p, q in zip(a, b)]; o.data.materials.append(m)
        def rod(x, y, z0, z1, ra, m): bpy.ops.mesh.primitive_cylinder_add(radius=ra, depth=z1 - z0, location=(x, y, (z0 + z1) / 2), vertices=32); bpy.context.object.data.materials.append(m)
        def ball(x, y, z, ra, m): bpy.ops.mesh.primitive_uv_sphere_add(radius=ra, location=(x, y, z)); bpy.context.object.data.materials.append(m)
        warm = (1, .80, .54); cool = (1, .93, .82); white = mat((.78, .77, .74)); wood = mat((.36, .20, .10), .5); dark = mat((.05, .05, .055), .5)
        floor = dict(hall=mat((.52, .47, .40), .22), guest=mat((.20, .13, .09)), store=mat((.50, .48, .45), .3), desk=mat((.24, .25, .27)))[name]
        back = dict(hall=wood, guest=mat((.60, .46, .32)), store=mat((.66, .60, .50)), desk=mat((.60, .60, .58)))[name]
        box((-4, D, -1), (W + 4, D + .1, H + 1), back); box((-4, 0, -.1), (W + 4, D, 0), floor); box((-4, 0, H), (W + 4, D, H + .1), white)
        side = 3 if name in ('hall', 'desk') else .02; box((-side - .1, .3, 0), (-side, D, H), back); box((W + side, .3, 0), (W + side + .1, D, H), back)
        fr = mat((.74, .75, .75), .35) if name in ('hall', 'desk') else mat((.10, .105, .11), .35); t = .05
        if name == 'hall':
            for i in range(28): x = -2.6 + i * .36; box((x, D - .16, 0), (x + .13, D, H), mat((.50, .29, .15), .5))                # wooden slats on the back wall
            for x in (.3, 4.5): rod(x, 3.4, 0, H, .26, mat((.74, .72, .68), .4))
            box((1.2, 5.2, 0), (3.9, 5.9, 1.05), mat((.62, .58, .52), .3)); box((1.2, 5.15, .08), (3.9, 5.2, .16), mat(warm, em=12)); box((1.1, 5.1, 1.05), (4.0, 6, 1.12), dark)
            for x in (1.6, 2.5, 3.4): rod(x, 4.6, H - 1.5, H, .008, dark); ball(x, 4.6, H - 1.6, .17, mat(warm, em=14))
            for x in np.arange(-2, 7, 1.1):
                for y in (1.2, 2.8, 4.4, 6.4): rod(x, y, H - .012, H - .004, .085, mat(cool, em=60))
            box((.5, 1.7, .0), (2.0, 2.4, .42), mat((.22, .24, .27))); box((.5, 2.3, .4), (2.0, 2.45, .8), mat((.22, .24, .27))); box((2.6, 1.8, 0), (3.1, 2.3, .38), wood); rod(3.9, 2.1, 0, .5, .17, white); [ball(3.9 + r.uniform(-.2, .2), 2.1 + r.uniform(-.2, .2), .75 + r.uniform(0, .5), .2, mat((.05, .13, .03))) for _ in range(9)]
        if name == 'guest':
            box((.5, D - .12, .5), (2.7, D, 1.35), mat((.30, .17, .10))); box((.7, 2.5, .1), (2.5, D - .1, .6), mat((.80, .77, .70))); [box((x, D - .55, .6), (x + .7, D - .2, .78), white) for x in (.8, 1.7)]
            for x in (.32, 2.9): box((x - .2, D - .5, 0), (x + .2, D - .1, .55), wood); rod(x, D - .3, .75, 1.05, .14, mat(warm, em=16)); rod(x, D - .3, .55, .75, .02, dark)
            rod(1.7, 2.0, H - .03, H - .01, .16, mat(warm, em=26)); box((-.5, .5, H - .05), (W + .5, .62, H - .02), mat(warm, em=5))
            for s in (0, 1):
                for k in range(11): a = .04 + k * .075; x = a if not s else W - a; box((x - .036, .16 + .05 * (k % 2), .02), (x + .036, .2 + .05 * (k % 2), H - .03), mat((.80, .70, .55), .9))
        if name == 'store':
            for z in (.35, .95, 1.55, 2.15):
                box((.2, D - .45, z), (W - .2, D - .05, z + .04), wood); x = .3
                while x < W - .5: w = r.uniform(.10, .34); c = [(.62, .16, .10), (.12, .28, .45), (.72, .62, .30), (.16, .40, .22), (.75, .73, .68), (.45, .22, .34)][int(r.integers(6))]; box((x, D - .4, z + .04), (x + w, D - .1, z + r.uniform(.2, .48)), mat(c)); x += w + r.uniform(.02, .12)
            for x, w in ((.25, .9), (3.3, .9)): box((x, .5, 0), (x + w, 1.0, .75), white); [box((x + .08 + i * .27, .6, .75), (x + .28 + i * .27, .85, .75 + r.uniform(.15, .5)), mat([(.65, .20, .12), (.15, .32, .48), (.78, .66, .28)][i])) for i in range(3)]
            for x in np.arange(.4, W, .72): rod(x, 1.1, H - .14, H - .02, .05, dark); rod(x, 1.1, H - .15, H - .141, .045, mat(cool, em=130)); rod(x, 3.4, H - .15, H - .141, .06, mat(cool, em=110))
        if name == 'desk':
            for x in (.9, 2.7):
                for y in (1, 2.8, 4.6): box((x - .6, y, H - .03), (x + .6, y + .28, H - .01), mat(cool, em=9))
            for x, y in ((.2, 1.4), (1.9, 1.7), (.6, 3.4), (2.2, 3.7)): box((x, y, .7), (x + 1.4, y + .7, .74), mat((.70, .66, .58))); box((x + .45, y + .3, .82), (x + 1.0, y + .33, 1.2), dark); box((x + .5, y - .5, .42), (x + .95, y - .1, .95), mat((.12, .16, .20)))
            x0 = 0
            for i, drop in enumerate((.18, .42, .10)):
                z = H; a, b = W * i / 3 + .04, W * (i + 1) / 3 - .04
                while z > H * (1 - drop): box((a, .15, z - .035), (b, .18, z), mat((.76, .75, .70), .8)); z -= .055
        mul, tra = dict(hall=([1.6, 3.2], [3.1]), guest=([1.8], []), store=([1.35, 3.05], [2.75]), desk=([1.2, 2.4], [.8]))[name]
        for x in [0] + mul + [W]: box((x - t / 2, -.05, 0), (x + t / 2, .09, H), fr)
        for z in [0] + tra + [H]: box((0, -.04, z - t / 2), (W, .09, z + t / 2), fr)
        if name == 'store': box((2.17, -.05, 0), (2.23, .05, 2.75), fr); [box((2.2 + s * .15 - .015, -.10, .8), (2.2 + s * .15 + .015, -.07, 1.5), mat((.8, .8, .8), .2, metal=1)) for s in (-1, 1)]; box((1.35, -.04, 0), (3.05, .03, .12), fr)
        if name == 'desk': box((0, .0, .03), (W, .04, .78), mat((.50, .57, .60), .3))
        w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; bg = next(q for q in w.node_tree.nodes if q.type == 'BACKGROUND'); bg.inputs[0].default_value = (.62, .78, 1, 1); bg.inputs[1].default_value = .55
        c = bpy.data.cameras.new('c'); c.type = 'ORTHO'; c.ortho_scale = W; co = bpy.data.objects.new('c', c); sc.collection.objects.link(co); co.location = (W / 2, -6, H / 2); co.rotation_euler = (math.pi / 2, 0, 0); sc.camera = co
        # a little perspective in the depth of the room, without moving the frame: the room is seen from the height of a person, in the middle
        c.type = 'PERSP'; c.lens_unit = 'FOV'; dist = 11.; co.location = (W / 2, -dist, H / 2); c.angle = 2 * math.atan(W / 2 / dist)
        sc.render.engine = 'CYCLES'; sc.render.threads_mode = 'FIXED'; sc.render.threads = 1; sc.cycles.samples = 48; sc.cycles.use_denoising = True; sc.cycles.max_bounces = 5; sc.view_settings.view_transform = 'Standard'; sc.render.resolution_x = 512; sc.render.resolution_y = round(512 * H / W); sc.render.filepath = f'{T}/{name}.png'; bpy.ops.render.render(write_still=True)
def ton(c): return np.clip(c, 0, 1) ** .4545
def draw():
    S = C3; A = np.ones((H3, W3, 3)) * .8; f_ = os.path.join(OUT, 'lm-atlas3.webp'); old = np.asarray(Image.open(f_).convert('RGB')) / 255. if os.path.exists(f_) else None; X, Y = np.meshgrid((np.arange(S) + .5) / S, (np.arange(S) + .5) / S)
    def put(k, a):
        c, r, w, h, _ = TILES3[k]; a = np.dstack([a] * 3) if a.ndim == 2 else a
        if a.shape[:2] != (h * S, w * S): a = np.asarray(Image.fromarray((np.clip(a, 0, 1) * 255).astype('uint8')).resize((w * S, h * S), Image.LANCZOS)) / 255.
        A[r * S:(r + h) * S, c * S:(c + w) * S] = a
    for k, gain in (('hall', 1.0), ('guest', .95), ('store', 1.0), ('desk', 1.0)):
        c, r, w, h, _ = TILES3[k]
        if not os.path.exists(f'{T}/{k}.png') and old is None: continue
        if not os.path.exists(f'{T}/{k}.png'): A[r * S:(r + h) * S, c * S:(c + w) * S] = old[r * S:(r + h) * S, c * S:(c + w) * S]; continue
        a = (np.asarray(Image.open(f'{T}/{k}.png').convert('RGB')) / 255.) ** (.74 if k == 'guest' else .88); h5 = a.shape[0]; sky = np.linspace(1, .25, h5)[:, None] * (.8 + .5 * (fbm(h5, 512, 2.6, 40 + len(k), .5, 5, ax=.6) - .5)); put(k, 1 - (1 - a * gain) * (1 - sky[..., None] * np.array((.13, .20, .26))))
    N = lambda s, b=2., lo=0, ax=1., h=S, w=S: fbm(h, w, b, s, lo, ax=ax); fine = N(7, .6, 20); dirt = N(6, 2.2); streak = N(5, 1.4, 1, ax=.10); g3 = lambda a, c: a[..., None] * np.array(c)
    # half an air cushion of the dome (its mirror image stands beside it): a taut pale skin, fuller in the middle, the steel net seen through it, the welded seam at the side
    pil = np.sin(np.clip(Y, 0, 1) * math.pi) ** .45 * (.5 + .5 * np.sin(X * math.pi / 2) ** .6); e = .80 + .20 * pil; d1, d2 = abs(X - Y), abs(X - (1 - Y)); e -= .085 * np.exp(-(np.minimum(d1, d2) / .020) ** 2); e -= .14 * np.exp(-(X / .014) ** 2); e -= .06 * np.exp(-((X - 1) / .012) ** 2); e += .05 * np.exp(-((Y - .30 - .10 * X) / .10) ** 2) - .02 * N(51, 1.8); put('etfe', np.clip(e, 0, 1))
    # pale stone in long courses of changing height; white sheets with shadow joints; pressed clay in narrow upright bars; large concrete slabs with grass joints
    rs = np.random.default_rng(4); st = np.ones((S, S, 3)); y = 0
    for hh in (22, 14, 30, 18, 14, 26, 20, 16, 28, 14, 22, 32):
        x = -int(rs.integers(60))
        while x < S: w_ = int(rs.integers(50, 120)); v = rs.uniform(.84, 1); st[y:y + hh, max(0, x):x + w_] = v * np.array((1, rs.uniform(.955, .985), rs.uniform(.86, .93))); st[y:y + hh, max(0, x):max(0, x) + 1] *= .72; x += w_
        st[y:y + 1] *= .62; y += hh
    put('sand', st * (1 - .10 * N(14, 1.3, 2) - .06 * fine)[..., None]); cl = 1 - .03 * dirt - .035 * sm(.5, .8, streak); cl[:3] *= .60; cl[:, :2] *= .66; cl[:, S // 2:S // 2 + 2] *= .66; put('clad', cl)
    bx = X * 24 % 1; tr = (.55 + .45 * sm(0, .30, bx) * sm(1, .80, bx)) * np.random.default_rng(6).uniform(.86, 1, 24)[(X * 24).astype(int)]; tr[::S // 4] *= .6; tr[1::S // 4] *= .6; put('terra', g3(tr * (1 - .10 * dirt), (1, .80, .70)))
    sl = np.random.default_rng(9).uniform(.88, 1, (4, 2))[(Y * 4).astype(int), (X * 2).astype(int)] * (1 - .16 * dirt - .05 * fine); ej = np.minimum(np.minimum(X * 2 % 1, 1 - X * 2 % 1) / 2, np.minimum(Y * 4 % 1, 1 - Y * 4 % 1) / 4); put('slab', g3(sl * (.66 + .34 * sm(.002, .008, ej)), (1, .975, .93)))
    lf, l2 = N(31, .9, 7), N(32, .5, 24); h = .42 + .85 * lf * (.4 + l2); put('leaf', np.dstack([h * .72, h * .98, h * .40])); fl = np.dstack([h * .60, h * .86, h * .34]); rr = np.random.default_rng(5)
    for i in range(300):
        x, y = rr.integers(0, S, 2); q = rr.uniform(2.4, 6); c0 = np.array([(.98, .80, .16), (.93, .30, .22), (.96, .92, .84)][int(rr.integers(3))]) * rr.uniform(.8, 1); fl[(np.minimum(abs(X * S - x), S - abs(X * S - x)) ** 2 + np.minimum(abs(Y * S - y), S - abs(Y * S - y)) ** 2) < q * q] = c0
    put('bloom', fl); fo = .84 + .16 * np.sin(X * 14 + Y * 2.5) - .05 * fine; put('cloth', fo)
    font = lambda s: ImageFont.truetype(os.environ.get('SIGN_FONT', '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'), s); im = Image.new('RGB', (1024, 512)); d = ImageDraw.Draw(im)
    for i, (t, c) in enumerate(zip(SIGNS, SHOP)):
        x, y = i % 2 * 512, i // 2 * 128; d.rectangle((x, y, x + 511, y + 127), fill=tuple(int(v * 255) for v in ton(np.array(c)))); s = 84
        while d.textlength(t, font(s)) > 440: s -= 4
        d.text((x + 256, y + 64), t, font=font(s), fill=(246, 243, 234), anchor='mm')
    put('signs', np.asarray(im) / 255.)
    def tones(rb, n, floors):
        k = np.array([p[1] for p in FIN], 'f8'); o = np.zeros((floors, n, 3)); ph = rb.uniform(0, 6.28, 8)
        for i in range(n):
            w = k * np.array([1.05 + .8 * math.sin(i * .2 + ph[q]) for q in range(8)]); c = np.array(FIN[rb.choice(8, p=w / w.sum())][0])
            for f in range(floors):
                if rb.random() < .22: c = np.array(FIN[rb.choice(8, p=w / w.sum())][0])
                o[f, i] = c * rb.uniform(.93, 1.05)
        return np.clip(o, 0, 1)
    t = tones(np.random.default_rng(12), 32, 5); b = np.zeros((S, 512, 3))
    for f in range(5):
        for i in range(32): b[f * S // 5:(f + 1) * S // 5, i * 16:i * 16 + 16] = ton(t[f, i])
    put('fins3', b * (1 - .05 * N(83, 1.4, w=512))[..., None])
    for v in range(3):                                                              # the hotel from afar: the fins of two bays and two floors before warm dark rooms
        rb = np.random.default_rng(90 + v); t = tones(rb, 13, 2); b = np.ones((S, S, 3)) * np.array((.44, .40, .36)); 
        for f in range(2):
            for i in range(13): x0 = int((i + .5 + rb.uniform(-.2, .2)) * S / 13) - 5; b[f * S // 2 + 9:(f + 1) * S // 2, max(0, x0):x0 + 11] = ton(t[f, i])
            b[f * S // 2:f * S // 2 + 9] = .88
        put('veil%d' % v, b)
    # offices from afar: two bays, two floors of the picture 'desk' between white bands
    q = A[0:512, 1536:2048].reshape(128, 4, 128, 4, 3).mean((1, 3)); b = np.tile(q, (2, 2, 1)); [b.__setitem__((slice(i * 128, i * 128 + 24), slice(None)), .90) for i in (0, 1)]; put('grid', b)
    save('lm-atlas3.webp', A, 82)
if __name__ == '__main__':
    a = sys.argv[1:]
    if a != ['draw']: rooms(a or ['hall', 'guest', 'store', 'desk'])
    draw()
