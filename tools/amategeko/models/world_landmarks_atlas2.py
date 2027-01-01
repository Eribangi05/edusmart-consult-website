"""The second picture sheet of the landmark buildings (world_landmarks2.py: stadium, arena, Parliament): lm-atlas2.webp, 2048 x 1024, squares of 256.
Three squares are small rooms behind glass, built and rendered in Blender (Cycles) straight from the front; the others are drawn from sums and
noise. All invented: no photograph is used.
    python world_landmarks_atlas2.py [draw]            (needs bpy, numpy, Pillow; draw: keep the rendered rooms as they are)"""
import os, sys, math, numpy as np
from PIL import Image
from world_common import *
S, ROWS = 256, 4
# name: (column, row, size in squares, metres across)
TILES2 = dict(weave=(0, 0, 2, 7.4), rings=(2, 0, 2, 11.0), zigzag=(4, 0, 2, 11.0), hall=(6, 0, 1, 4.4), door=(7, 0, 1, 4.4), window=(6, 1, 1, 3.9), window2=(7, 1, 1, 3.9),
    plain=(0, 2, 1, 4.0), plaster=(1, 2, 1, 4.0), paving=(2, 2, 1, 4.8), grass=(3, 2, 1, 6.0), hedge=(4, 2, 1, 1.6), seats=(5, 2, 1, 6.0), membrane=(6, 2, 1, 6.0), gravel=(7, 2, 1, 6.0),
    asphalt=(0, 3, 1, 10.0), metal=(1, 3, 1, 2.4), soffit=(2, 3, 1, 3.6), stone=(3, 3, 1, 2.4), track=(4, 3, 1, 9.76), turf=(5, 3, 1, 11.0), court=(6, 3, 1, 30.0), mesh=(7, 3, 1, 3.0))
R_ = os.path.join(TMP, 'bay2')
def rooms():
    import bpy
    os.makedirs(R_, exist_ok=True)
    def scene(name, W, H, muls, trans, frame, tint, back, floors=(), blinds=0, lamps=2, column=None, doors=0, seed=0, power=4):
        bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; r = np.random.default_rng(seed); n = [0]; D = 6
        def mat(col, rough=.7, em=0, metal=0):
            n[0] += 1; m = bpy.data.materials.new('m%d' % n[0]); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value = (*col, 1); b.inputs['Roughness'].default_value = rough; b.inputs['Metallic'].default_value = metal
            if em: b.inputs['Emission Color'].default_value = (1, .86, .62, 1); b.inputs['Emission Strength'].default_value = em
            return m
        def box(a, b, m): bpy.ops.mesh.primitive_cube_add(size=1, location=[(p + q) / 2 for p, q in zip(a, b)]); o = bpy.context.object; o.scale = [max(1e-3, abs(q - p)) for p, q in zip(a, b)]; o.data.materials.append(m); return o
        wall, floor, ceil, fr, lamp = mat(back), mat((.24, .20, .15)), mat((.66, .62, .54)), mat(frame, .35, metal=.3), mat((1, 1, 1), em=power); box((-3, D, -1), (W + 3, D + .1, H + 1), wall)
        lv = [0, *floors, H]
        for z in lv: box((-3, .9 if 0 < z < H else 0, z - .14), (W + 3, D, z), floor if z < H else ceil)
        for a in range(1, len(lv)):
            for i in range(lamps): x = W * (i + .5) / lamps; box((x - .10, 1.0, lv[a] - .22), (x + .10, 4.8, lv[a] - .18), lamp)
            for i in range(5): x, y = r.uniform(.1, W - .6), r.uniform(1.6, 4.4); g = r.uniform(.05, .25); box((x, y, lv[a - 1]), (x + r.uniform(.25, 1.1), y + .5, lv[a - 1] + r.uniform(.6, 1.5)), mat((g * 1.1, g, g * .9)))
        if column: box((W / 2 - .28, .7, 0), (W / 2 + .28, 1.2, H), mat(column, .5))
        for i in range(blinds):
            lo, hi = W * i / blinds, W * (i + 1) / blinds; z = H; drop = r.choice([0, .3, .55, .9])
            while z > H * (1 - drop): box((lo + .05, .16, z - .035), (hi - .05, .19, z), mat((.74, .73, .69), .8)); z -= .06
        g = mat(tint, .02); b = g.node_tree.nodes['Principled BSDF']; b.inputs['Transmission Weight'].default_value = 1; b.inputs['IOR'].default_value = 1.32; bpy.ops.mesh.primitive_plane_add(size=1, location=(W / 2, .06, H / 2), rotation=(math.pi / 2, 0, 0)); o = bpy.context.object; o.scale = (W, H, 1); o.data.materials.append(g); t = .06
        for x in [0] + muls + [W]: box((x - t / 2, -.10, 0), (x + t / 2, .1, H), fr)
        for z in [0] + trans + [H]: box((0, -.05, z - t / 2), (W, .1, z + t / 2), fr)
        for i in range(doors):
            x0, x1 = muls[i], muls[i + 1]; box(((x0 + x1) / 2 - .04, -.06, 0), ((x0 + x1) / 2 + .04, .02, trans[0]), fr)
            for s in (-1, 1): box(((x0 + x1) / 2 + s * .13 - .02, -.13, .8), ((x0 + x1) / 2 + s * .13 + .02, -.09, 1.5), mat((.8, .8, .8), .2, metal=1))
        w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; bg = next(q for q in w.node_tree.nodes if q.type == 'BACKGROUND'); bg.inputs[0].default_value = (.42, .56, .80, 1); bg.inputs[1].default_value = .5
        c = bpy.data.cameras.new('c'); c.type = 'ORTHO'; c.ortho_scale = max(W, H); co = bpy.data.objects.new('c', c); sc.collection.objects.link(co); co.location = (W / 2, -6, H / 2); co.rotation_euler = (math.pi / 2, 0, 0); sc.camera = co
        sc.render.engine = 'CYCLES'; sc.render.threads_mode = 'FIXED'; sc.render.threads = 2; sc.cycles.samples = 28; sc.cycles.use_denoising = True; sc.cycles.max_bounces = 6; sc.view_settings.view_transform = 'Standard'; k = 320 / max(W, H); sc.render.resolution_x = round(W * k); sc.render.resolution_y = round(H * k); sc.render.filepath = f'{R_}/{name}.png'; bpy.ops.render.render(write_still=True)
    dk, wh = (.07, .075, .08), (.70, .70, .67)
    scene('hall', 4.4, 6.4, [1.47, 2.93], [2.2, 4.3], dk, (.62, .78, .82), (.62, .50, .30), floors=(3.4,), column=(.10, .17, .27), seed=3, power=5)
    scene('door', 4.4, 5.0, [.8, 2.2, 3.6], [2.5], dk, (.74, .82, .80), (.70, .54, .30), doors=2, seed=4, power=6)
    scene('window', 3.9, 3.0, [.98, 1.95, 2.93], [2.15], wh, (.50, .64, .70), (.40, .38, .34), blinds=4, lamps=1, seed=5, power=2)
    scene('window2', 3.9, 3.0, [.98, 1.95, 2.93], [2.15], wh, (.50, .64, .70), (.34, .33, .31), blinds=2, lamps=2, seed=8, power=2)

def draw():
    A = np.ones((ROWS * S, 8 * S, 3)) * .8
    def put(k, a):
        c, r, n, _ = TILES2[k]; a = np.repeat(a[..., None], 3, 2) if a.ndim == 2 else a; assert a.shape[0] == n * S, k; A[r * S:(r + n) * S, c * S:(c + n) * S] = np.clip(a, 0, 1)
    def grid(n): return np.meshgrid((np.arange(n * S) + .5) / (n * S), (np.arange(n * S) + .5) / (n * S))
    def g3(a, t): return a[..., None] * np.array(t)
    N = lambda sd, b=1.6, lo=1, ax=1.0, n=1: fbm(n * S, n * S, b, sd, lo, 1e9, ax)
    for k in ('hall', 'door', 'window', 'window2'): put(k, np.asarray(Image.open(f'{R_}/{k}.png').convert('RGB').resize((S, S), Image.LANCZOS)).astype('f8') / 255 * 1.06)
    # the shell of the stadium: flat bands crossing over and under each other, dark gaps between them, held by a fine frame; the gaps change their size in slanting drifts
    X, Y = grid(2); q = 16; u, v = (X + Y) * q / 2, (X - Y) * q / 2 + q; iu, iv = np.floor(u), np.floor(v); fu, fv = u % 1 - .5, v % 1 - .5
    w = .300 + .022 * np.sin((X * 2 + Y) * 6.283) ; bu, bv = abs(fu) < w, abs(fv) < w; over = (iu + iv) % 2 > .5
    sh = lambda f: .80 + .20 * np.sqrt(np.clip(1 - (f / .40) ** 2, 0, 1)); du = np.where(over, 1, .70 + .30 * sm(w, .5, abs(fv))); dv = np.where(over, .70 + .30 * sm(w, .5, abs(fu)), 1)
    a = np.where(bu & (over | ~bv), sh(fu) * du, np.where(bv, sh(fv) * dv * .93, .13)); e = np.minimum(np.minimum(X, 1 - X), np.minimum(Y, 1 - Y)); a = np.where(e < .010, .96, np.where(e < .020, .34, a)); a *= 1 - .10 * N(3, 1.8, n=2); put('weave', g3(blur(a, .7), (1, .955, .86)))
    # the crown of the arena: bronze slats in rings and in zigzags, dark behind; in the manner of imigongo, drawn anew
    fr = np.minimum(X * 2 % 1, 1 - X * 2 % 1); hf = (abs(Y - .5) > .485) | (abs(Y - .33) < .006) | (abs(Y - .67) < .006); slat = lambda d, k: sm(0, .12, d * k % 1) * sm(.60, .48, d * k % 1) * (.72 + .56 * (d * k % 1))
    def bronze(a, seed): a = np.where(fr < .016, .86, np.where(hf, np.maximum(a, .62), a)); c = np.array((.74, .545, .40)) * a[..., None] + np.array((.115, .088, .068)) * (1 - a[..., None]); return blur(c * (1 - .16 * N(seed, 1.8, n=2))[..., None], .6)
    rr = np.hypot(X - .5, Y - .5); z1, z2 = slat(Y + abs(X * 4 % 1 - .5) * .42, 15), slat(Y - abs(X * 4 % 1 - .5) * .42, 15); put('rings', bronze(np.where(rr < .465, slat(rr, 16), z1), 5)); put('zigzag', bronze(np.where((X * 2 % 1 > .5) ^ (Y > .5), z1, z2), 6))
    X, Y = grid(1); n0, n1, n2 = N(11, 1.8), N(12, 1.0, 8), N(13, 1.6, 1, .12); line = lambda t, k, w: np.minimum(t * k % 1, 1 - t * k % 1) < w
    put('plain', np.ones((S, S)) * .82); put('plaster', .90 - .07 * n0 - .04 * n1 - .06 * sm(.55, .9, n2)); r = np.random.default_rng(4)
    v = r.uniform(.80, .96, (6, 6))[(Y * 6).astype(int), (X * 6).astype(int)]; a = v * (1 - .10 * n0 - .06 * n1); a[line(X, 6, .018) | line(Y, 6, .018)] *= .72; put('paving', g3(a, (1, .955, .88)))
    m = .55 + .55 * n1; put('grass', np.dstack([.50 * m + .10 * n0, .60 * m, .24 * m])); m = .35 + .75 * N(21, .8, 6); put('hedge', np.dstack([.46 * m, .62 * m, .24 * m]))
    a = np.ones((S, S, 3)) * .30; x, y = X * 12 % 1, Y * 10 % 1; seat = (x > .12) & (x < .88) & (y > .18) & (y < .72); a[seat] = (.18, .25, .44); a[(y > .88)] = .52; a[line(X, 1, .03)] = .66; put('seats', a)
    a = .95 - .08 * n0 - .04 * n1; a *= 1 - .10 * (line(Y, 4, .02)); a *= 1 - .07 * sm(.55, .9, n2); put('membrane', g3(a, (1, .955, .86))); put('gravel', .66 + .24 * n1 - .10 * n0)
    a = .50 + .16 * n1 - .10 * n0; a = g3(a, (1, .99, .97)); a[line(X, 4, .022) & (Y > .08) & (Y < .97)] = .95; put('asphalt', a)          # four parking places wide
    a = .84 - .05 * n0; a[line(X, 4, .02)] *= .72; put('metal', a); a = .88 - .05 * n0; a[line(X, 6, .03)] *= .80; a[(abs(X - .5) < .05) & (abs(Y - .5) < .30)] = 1; put('soffit', g3(a, (1, .97, .90)))
    row = (Y * 5).astype(int); xx = X * 3 + .5 * (row % 2); v = np.random.default_rng(9).uniform(.72, .95, (5, 8))[row, xx.astype(int)]; a = v * (1 - .16 * n1); a[line(xx, 1, .025) | line(Y, 5, .03)] *= .70; put('stone', g3(a, (1, .95, .87)))
    a = g3(.92 - .10 * n1, (.74, .36, .29)); a[line(X, 8, .022)] = (.92, .88, .84); put('track', a)
    a = np.where(X[..., None] < .5, (.27, .47, .16), (.20, .39, .11)) * (1 - .22 * n1)[..., None]; put('turf', a)
    a = np.ones((S, S, 3)) * np.array((.30, .44, .66)); mx, my = (X - .5) * 30, (Y - .5) * 17.5; inn = (abs(mx) < 14) & (abs(my) < 7.5); a[inn] = (.66, .42, .30); cr = np.hypot(mx, my); k3 = np.hypot(abs(mx) - 12.6, my)
    wl = (inn & ((abs(mx) > 13.7) | (abs(my) > 7.2) | (abs(mx) < .15) | (abs(cr - 1.8) < .15) | (abs(k3 - 6.7) < .15))) | ((abs(mx) > 8.2) & (abs(mx) < 14) & (abs(my) < 2.45) & ((abs(my) > 2.15) | (abs(mx) < 8.5))); a[wl] = .92; put('court', a * (1 - .10 * n0)[..., None])
    a = np.where(line(X + Y, 10, .09) | line(X - Y, 10, .09), .70, .30); put('mesh', a)
    save('lm-atlas2.webp', A, 62)
if __name__ == '__main__':
    if 'draw' not in sys.argv[1:]: rooms()
    draw()
