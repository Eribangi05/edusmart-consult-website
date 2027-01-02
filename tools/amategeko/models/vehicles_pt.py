"""The passenger coaster of the bus missions (transit.js): the same body as the learner's coaster (vehicles_big.py), with a real inside.
   python vehicles_pt.py [nobake]  ->  amategeko/assets/models/pt-coaster.glb   (the baked shading of the body is the learner coaster's: coaster-ao.webp)
   The seats, the door and the steps are the numbers of Transit.plan('coaster') in transit.js; tests/amategeko/transit.test.js compares them with this file.
   Parts that move: door_a and door_b (two leaves that fold inwards), jump_N and jumpb_N (the folding seats in the aisle, N = number of the seat).
   Colours that are set by the app: paint, coband, cotrim. decal: pictures with the company's name, drawn by the app. No maker's name anywhere."""
import sys, os, json, subprocess, math
import numpy as np
sys.argv, ARGS = sys.argv[:1], sys.argv[1:]
import vehicles_big as B
from vehicles_lib import *
from vehicles_big import coach, COASTER, map_big, SIDE, RSIDE, FRONT, REAR

ROOT = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../..'))
PLAN = json.loads(subprocess.check_output(['node', '-e', "const T=require('%s/amategeko/transit.js');console.log(JSON.stringify(T.plan('coaster')))" % ROOT]))
MATS.update({
    'coband': dict(kind='paint', color=(.01, .15, .05), rough=.32, map='coaster-ao.webp'), 'cotrim': dict(kind='paint', color=(.85, .45, .01), rough=.32, map='coaster-ao.webp'),
    'decal': dict(kind='decal', color=(1, 1, 1), rough=.4), 'ptfloor': dict(kind='lit', color=(.13, .135, .14), rough=.75), 'nosing': dict(kind='lit', color=(.72, .47, .02), rough=.6),
    'rail': dict(kind='lit', color=(.74, .50, .03), rough=.35), 'seatA': dict(kind='lit', color=(.045, .10, .16), rough=.95), 'seatB': dict(kind='lit', color=(.10, .17, .22), rough=.95), 'wall': dict(kind='lit', color=(.46, .46, .44), rough=.7),
    'tube': dict(kind='lamp', lamp='cabin', color=(.85, .87, .84), rough=.4), 'glass': dict(kind='glass', color=(.030, .042, .045), rough=.02, alpha=.26)})

def part(g, mask):
    return Geo(g.V, g.F[mask], g.mat, N=g.N[mask], uv=g.uv[mask]) if mask.any() else None

def seat(s, fl):
    """One place of a bench: cushion, back, side bar. The person looks forward (+x)."""
    x, y, w = s['x'], -s['y'], .36; top = PLAN['seat']; k = 'seatA'; o = []
    if s['fold']:
        n, m = 'jump_%d' % s['i'], 'jumpb_%d' % s['i']; w = .34
        o += [pad((x, y, fl + top - .03), (.36, w, .06), .02, k).on(n), box((x, y, fl + top - .075), (.30, w - .05, .03), .006, 1, 'plastic').on(n), pad((x - .17, y, fl + top + .23), (.05, w, .40), .02, k).on(m), box((x - .20, y, fl + top + .20), (.02, w - .06, .38), .006, 1, 'plastic').on(m)]
        return o
    o += [pad((x - .01, y, fl + top - .055), (.44, w - .012, .11), .035, k), pad((x - .235, y, fl + top + .28), (.09, w - .012, .60), .035, k, lambda a, b, c: (a - c * .18, b * (1 - .08 * (c > .25)), c)), pad((x - .305, y, fl + top + .63), (.07, w * .62, .16), .03, 'seatB')]
    o.append(box((x - .012, y, fl + top + .30), (.0, .0, .0), 0, 1, 'grey')) if 0 else None
    return [q for q in o if q is not None]

def build():
    v = dict(COASTER); v['seats'] = []; v['stripe'] = (.93, 1.27); fl = v['floor']; hw = v['W'] / 2; X = v['L'] - v['ro']; ro = v['ro']; d = PLAN['door']; x0, x1 = 2.62, 3.50; z0 = v['z0']
    MATS.setdefault('livery', dict(kind='paint', color=(.01, .15, .05), rough=.32, map='coaster-ao.webp')); pg, o, lines, piv, sh = coach(v); o = flat(o); out = []
    for g in o:
        if g.node == 'livery' or g.mat in ('brown', 'violet', 'white') or g.mat in ('floor', 'grey') and g.V[:, 0].max() - g.V[:, 0].min() > 4: continue
        if g.mat == 'livery': g.mat = 'coband'; pg.append(g); continue
        if g.mat == 'under' and g.V[:, 0].max() - g.V[:, 0].min() > 4: continue
        if g.mat == 'plastic' and abs(g.V[:, 0].mean() - (X - .42)) < .12 and g.V[:, 1].max() - g.V[:, 1].min() > 1.4: g.V = g.V.copy()
        c = g.V[g.F].mean(1); dm = (c[:, 1] < -.80) & (c[:, 0] > x0 - .002) & (c[:, 0] < x1 + .002) & (c[:, 2] > .415) & (c[:, 2] < 2.185)
        if g.mat in ('gloss', 'glass') and dm.any():
            a = c[:, 0] > (x0 + x1) / 2
            for m, n in ((dm & a, 'door_a'), (dm & ~a, 'door_b')):
                q = part(g, m)
                if q is not None: out.append(q.on(n))
            g = part(g, ~dm)
        if g is not None: out.append(g)
    o = out; xm = (x0 + x1) / 2; yd = -hw + .02
    # rubber edges and a handle on the leaves, seen from inside too
    for n, a, b in (('door_a', xm, x1), ('door_b', x0, xm)):
        o += [box((t, yd + .012, 1.30), (.035, .030, 1.74), .006, 1, 'black').on(n) for t in (a + .022, b - .022)] + [box(((a + b) / 2, yd + .012, z), (b - a - .02, .030, .05), .006, 1, 'black').on(n) for z in (.46, 2.14)] + [tube([((a + b) / 2, yd + .03, .95), ((a + b) / 2, yd + .075, .98), ((a + b) / 2, yd + .075, 1.52), ((a + b) / 2, yd + .03, 1.55)], .013, 6, 'rail').on(n)]
    piv['door_a'] = (x1 - .005, yd + .01, .4); piv['door_b'] = (xm, yd + .01, .4)
    # ---- floor with the step well: 0.42 and 0.61 above the road, then the floor at 0.80
    s1, s2, s3 = (-q[0] for q in PLAN['steps']); wl = hw - .09; mid = lambda a, b: (a + b) / 2
    def slab(xa, xb, ya, yb, z, t=.04, m='ptfloor'): return box((mid(xa, xb), mid(ya, yb), z - t / 2), (xb - xa, abs(yb - ya), t), 0, 1, m)
    a, b = x0 - .01, x1 + .01
    o += [slab(-ro + .14, a, -wl, wl, fl), slab(a, b, s3, wl, fl), slab(b, 4.62, -wl, wl, fl), slab(a, b, s2, s3, .61), slab(a, b, -hw + .03, s2, .42, .05)]
    o += [box((mid(a, b), s3 - .002, mid(.61, fl) - .02), (b - a, .012, fl - .61 - .02), 0, 1, 'wall'), box((mid(a, b), s2 - .002, mid(.42, .61) - .02), (b - a, .012, .17), 0, 1, 'wall')]
    o += [box((mid(a, b), y - .008, z + .004), (b - a - .02, .045, .012), .003, 1, 'nosing') for y, z in ((s3 + .012, fl), (s2 + .012, .61), (-hw + .065, .42))]
    o += [box((x, mid(-hw + .04, s3), .60), (.02, hw - .04 + s3, .42), 0, 1, 'wall') for x in (a, b)]
    o += [box((mid(-ro, X) - .1, 0, z0 + .02), (v['L'] - .7, 1.5, .03), 0, 1, 'under')]
    # covers over the rear wheels, the engine between the front seats
    o += [box((0, s * (hw - .33), fl + .035), (.98, .56, .09), .03, 2, 'ptfloor') for s in (1, -1)]
    o += [softbox((4.52, -.20, fl + .02), (.36, 1.5, .24), 1, 'plastic', .9)]
    # walls up to the windows, a rail of trim over them, ceiling with two light strips
    zb, zt = v['win']; yi = hw - .045
    for s in (1, -1):
        for p, q in (((-ro + .12, 3.60),) if s > 0 else ((-ro + .12, x0 - .05),)) + ((3.60, 4.72),):
            o += [box((mid(p, q), s * yi, mid(fl, zb)), (q - p, .025, zb - fl + .02), 0, 1, 'wall'), box((mid(p, q), s * (yi - .012), zb - .01), (q - p, .05, .035), .01, 1, 'grey')]
        o += [box((mid(-ro + .2, 4.5), s * (yi - .085), zt + .09), (4.5 + ro - .2, .10, .14), .03, 1, 'cream')]
        o += [box((mid(-ro + .5, 3.9), s * .44, v['H'] - .112), (3.9 + ro - .5, .07, .018), .005, 1, 'tube')]
    o += [box((-ro + .13, 0, 1.15), (.03, W_ := 2 * wl, .70), 0, 1, 'wall')]
    # poles and rails: on both sides of the door, along the ceiling
    top = v['H'] - .13
    o += [tube([(x0 - .045, s3 - .02, fl), (x0 - .045, s3 - .02, top)], .017, 8, 'rail'), tube([(x0 - .045, s3 - .02, 1.52), (x0 - .045, -hw + .09, 1.52)], .015, 8, 'rail'), box((x0 - .045, mid(s3, -hw + .05), 1.16), (.02, hw - .07 + s3, .68), .006, 1, 'wall')]
    o += [tube([(x1 + .05, s3 - .08, fl), (x1 + .05, s3 - .08, 1.66), (x1 + .05, -hw + .10, 1.66)], .016, 8, 'rail')]
    o += [tube([(-1.1, y, top - .07), (2.5, y, top - .07)], .014, 7, 'rail') for y in (.06, -.46)] + [tube([(x, y, top - .07), (x, y, top + .03)], .010, 5, 'rail') for y in (.06, -.46) for x in (-1.0, .2, 1.4, 2.45)]
    # seats with their legs and the grab bars on the aisle
    for s in PLAN['seats']:
        o += seat(s, fl); x, y = s['x'], -s['y']
        if s['fold']: piv['jump_%d' % s['i']] = (x, y + .19, fl + PLAN['seat'] - .05); piv['jumpb_%d' % s['i']] = (x - .17, y + .0, fl + PLAN['seat'] + .01)
        elif s['x'] > -1 and s['x'] < 4: o += [box((x + .02, y, fl + .17), (.05, .05, .34), 0, 1, 'steel'), box((x + .02, y, fl + .015), (.26, .05, .03), .005, 1, 'steel')]
        elif s['x'] < -1: o += [box((x, y, fl + .17), (.34, .36, .34), 0, 1, 'plastic')]
        else: o += [box((x, y, fl + .17), (.34, .34, .34), .01, 1, 'plastic')]
    rows = sorted({s['row'] for s in PLAN['seats']})
    for r in rows:
        l = [s for s in PLAN['seats'] if s['row'] == r and not s['fold']]; x = l[0]['x']
        if x < -1 or x > 4: continue
        for lo, hi in [(min(s['y'] for s in l if s['y'] < 0) - .18, max(s['y'] for s in l if s['y'] < 0) + .18)] + ([(.52, .88)] if any(s['y'] > .5 for s in l) else []): z = fl + PLAN['seat'] + .56; o.append(tube(spline([(x - .36, -lo - .03, z - .10), (x - .37, -lo - .03, z + .02), (x - .37, -hi + .03, z + .02), (x - .36, -hi + .03, z - .10)], 3), .011, 6, 'rail'))
    # a small bell button on the poles
    o += [box((x0 - .045 + .024, s3 - .02, 1.42), (.02, .045, .06), .006, 1, 'plastic'), cyl((x0 - .01, s3 - .02, 1.42), (x0 + .002, s3 - .02, 1.42), .013, seg=10, mat='tail')]
    # ---- company: a thin line under the band, and the plates for the pictures. uv: left and right 0..1 x .5..1, back 0....5 x 0...5, board over the windscreen .5..1 x 0...5
    def decal(F, pts, n, uv, lift=.006):
        """n by m patch lying on the body; pts (u0, u1, v0, v1) in the view F"""
        u0, u1, w0, w1 = pts; nx, ny = n; G = [(u0 + (u1 - u0) * i / nx, w0 + (w1 - w0) * j / ny) for j in range(ny + 1) for i in range(nx + 1)]; P, N = sh.lift(F, G, 12); V = np.array([p + k * lift for p, k in zip(P, N)])
        f = [(j * (nx + 1) + i, j * (nx + 1) + i + 1, (j + 1) * (nx + 1) + i + 1, (j + 1) * (nx + 1) + i) for j in range(ny) for i in range(nx)]; g = Geo(V, f, 'decal', 180); T = np.array([(uv[0] + (uv[1] - uv[0]) * (i / nx), uv[2] + (uv[3] - uv[2]) * (j / ny)) for j in range(ny + 1) for i in range(nx + 1)]); g.uv = T[g.F]; return g
    o += [decal(SIDE, (-2.95, -.72, .95, 1.25), (6, 2), (0, 1, .5, 1)), decal(RSIDE, (.62, 2.50, .95, 1.25), (6, 2), (0, 1, .5, 1)), decal(REAR, (-.60, .60, .98, 1.28), (4, 2), (0, .5, 0, .5))]
    g = Geo([(4.86, .55, 2.07), (4.86, -.55, 2.07), (4.76, -.55, 2.22), (4.76, .55, 2.22)], [(0, 1, 2, 3)], 'decal'); g.uv = np.array([(1, 0), (.5, 0), (.5, .5), (1, .5)])[g.F]; o.append(g)
    b0 = box((4.79, 0, 2.145), (.05, 1.16, .19), .01, 1, 'black'); o.append(b0.rot('y', -33, (4.79, 0, 2.145)))
    return pg, o, piv

def run():
    reset(); MATS['paint']['map'] = 'coaster-ao.webp'; pg, o, piv = build(); pm = map_big(7, 1.8, 2.05, .32, 2.62); pg = [pm.uv(g) for g in pg]; gr = gather(pg + flat(o)); sh = ao_colors(gr, ()); write_glb(os.path.join(OUT, 'pt-coaster.glb'), gr, sh, piv); return gr, sh

if __name__ == '__main__':
    gr, sh = run()
    if 'look' in ARGS:
        reset(); MATS['decal'] = dict(kind='lit', color=(.9, .9, .9), rough=.4); to_scene(gr, sh, (.85, .86, .84), skip=('door_a', 'door_b') if 'open' in ARGS else ()); world()
        shoot('/tmp/w/pa.png', (8.5, -6.5, 2.6), (1.7, 0, 1.2), 38); shoot('/tmp/w/pb.png', (3.05, -3.4, 1.55), (2.9, 0, 1.3), 26); shoot('/tmp/w/pc.png', (4.0, -.15, 2.1), (-1, 0, 1.35), 20, exposure=1.2); shoot('/tmp/w/pd.png', (1.7, -.01, 9), (1.7, 0, 0), 40); sheet(['/tmp/w/p%s.png' % k for k in 'abcd'], '/tmp/w/p.jpg')
