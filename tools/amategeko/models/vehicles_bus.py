"""The outside of the two buses with cockpits of their own: busA (city bus) and coachA (intercity bus). The same construction as the bus of the examination (vehicles_big.py),
   without its words and numbers, each with its own lines. No maker's name and no operator's name anywhere; the colours are ours.
   python vehicles_bus.py [nobake] [look]  ->  amategeko/assets/models/bus-city.glb, bus-coach.glb, bus-city-ao.webp, bus-coach-ao.webp
   Parts that move: door_a, door_b the front and the rear leaf of the front door, door_c, door_d those of the rear door (they fold inwards; ground3d.js, busPart)."""
import sys, os, math
import numpy as np
sys.argv, ARGS = sys.argv[:1], sys.argv[1:]
import vehicles_big as B
from vehicles_lib import *
from vehicles_big import coach, BUS, map_big, bigbake, flapset

MATS.update({'nosing': dict(kind='lit', color=(.72, .47, .02), rough=.6), 'rail': dict(kind='lit', color=(.74, .50, .03), rough=.35), 'ptfloor': dict(kind='lit', color=(.13, .135, .14), rough=.75), 'wall': dict(kind='lit', color=(.46, .46, .44), rough=.7)})
CITY = dict(BUS, file='bus-city', stripe=(.50, .86), band_col=(.012, .17, .10), base=(.80, .82, .80))
"""the coach: higher, the windows higher up, large flaps for the luggage under them"""
TALL = dict(BUS, file='bus-coach', H=3.30, belt=1.48, win=(1.52, 2.74), screen=(1.16, 3.14), dest=.30, rear=(2.02, 2.92), stripe=(1.06, 1.20), band_col=(.02, .07, .26), base=(.78, .80, .84), sw=.90, mir=(7.02, 1.36, 2.10),
    doors=[(5.68, 6.62, .40, 2.62), (1.60, 2.50, .40, 2.62)], panesR=[(-2.35, -.95), (-.95, .50), (.50, 1.56), (2.54, 3.60), (3.60, 5.60)], panesL=[(-2.35, -.95), (-.95, .50), (.50, 1.95), (1.95, 3.40), (3.40, 4.75), (4.83, 5.60), (5.60, 6.72)],
    gapsL=flapset(.68, 4.40, .48, 1.02, 3) + flapset(-2.3, -.72, .48, 1.02, 2), gapsR=flapset(2.62, 4.40, .48, 1.02, 2) + flapset(-2.3, -.72, .48, 1.02, 2), gapsB=[[(-.85, .62), (.85, .62), (.85, 1.80), (-.85, 1.80), (-.85, .62)]])

def part(g, m): return Geo(g.V, g.F[m], g.mat, N=g.N[m], uv=g.uv[m]) if m.any() else None

def build(v):
    hw = v['W'] / 2; fl = v['floor']; X = v['L'] - v['ro']; MATS['paint'].update(map=v['file'] + '-ao.webp', color=v['base']); MATS['paint2'] = dict(MATS['paint2'], color=v['base']); MATS['coband'] = dict(kind='paint', color=v['band_col'], rough=.32, map=v['file'] + '-ao.webp')
    MATS['livery'] = dict(MATS['coband']); pg, o, lines, piv, sh = coach(v); o = flat(o); out = []; D = [('door_a', 'door_b'), ('door_c', 'door_d')]
    for g in o:
        if g.mat in ('brown', 'violet', 'white'): continue                                     # words and numbers of the examination
        if g.mat == 'livery': g.mat = 'coband'; pg.append(g); continue
        for (x0, x1, z0, z1), (na, nb) in zip(v['doors'], D):
            if g is None: break
            c = g.V[g.F].mean(1); m = (c[:, 1] < -hw + .17) & (c[:, 0] > x0 - .002) & (c[:, 0] < x1 + .002) & (c[:, 2] > z0 - .005) & (c[:, 2] < z1 + .005)
            if g.mat in ('gloss', 'glass') and m.any():
                a = c[:, 0] > (x0 + x1) / 2
                for q, n in ((part(g, m & a), na), (part(g, m & ~a), nb)):
                    if q is not None: out.append(q.on(n))
                g = part(g, ~m)
        if g is not None and g.mat == 'grey' and g.V[:, 0].max() - g.V[:, 0].min() > 4 and g.V[:, 1].mean() < 0:      # the inner wall is open where the doors are
            a, b = g.V[:, 0].min(), g.V[:, 0].max(); z, h = (g.V[:, 2].min() + g.V[:, 2].max()) / 2, g.V[:, 2].max() - g.V[:, 2].min(); y = g.V[:, 1].mean(); e = [a] + [t for d in sorted(v['doors']) for t in (d[0] - .03, d[1] + .03)] + [b]
            out += [box(((p + q) / 2, y, z), (q - p, .03, h), 0, 1, 'grey') for p, q in zip(e[::2], e[1::2]) if q - p > .05]; continue
        if g is not None: out.append(g)
    o = out; yd = -hw + .02
    for (x0, x1, z0, z1), (na, nb) in zip(v['doors'], D):
        xm = (x0 + x1) / 2
        for n, a, b in ((na, xm, x1), (nb, x0, xm)):
            o += [box((t, yd + .016, (z0 + z1) / 2), (.035, .030, z1 - z0 - .04), .006, 1, 'black').on(n) for t in (a + .022, b - .022)] + [box(((a + b) / 2, yd + .016, z), (b - a - .02, .030, .05), .006, 1, 'black').on(n) for z in (z0 + .05, z1 - .05)]
            o.append(tube([((a + b) / 2, yd + .03, .95), ((a + b) / 2, yd + .075, .98), ((a + b) / 2, yd + .075, 1.52), ((a + b) / 2, yd + .03, 1.55)], .014, 6, 'rail').on(n))
        piv[na] = (x1 - .005, yd + .012, z0); piv[nb] = (xm, yd + .012, z0)
        # a step, its yellow edge, the sides and the top of the opening, a rail on each side
        o += [box((xm, -hw + .23, z0 - .01), (x1 - x0, .36, .04), 0, 1, 'ptfloor'), box((xm, -hw + .06, z0 + .014), (x1 - x0 - .04, .05, .012), .003, 1, 'nosing'), box((xm, -hw + .41, (z0 + fl) / 2), (x1 - x0, .012, fl - z0), 0, 1, 'wall'), box((xm, -hw + .435, fl + .006), (x1 - x0 - .04, .05, .012), .003, 1, 'nosing')]
        o += [box((x, -hw + .22, (z0 + fl) / 2), (.02, .38, fl - z0 + .04), 0, 1, 'wall') for x in (x0, x1)] + [box((xm, -hw + .20, z1 + .03), (x1 - x0 + .06, .30, .05), .01, 1, 'grey')]
        o += [tube([(x, -hw + .46, fl), (x, -hw + .46, v['H'] - .13)], .017, 8, 'rail') for x in (x0 - .05, x1 + .05) if x < 6.5]
    if v['file'] == 'bus-coach':                                                                # a long low housing on the roof instead of the box of the city bus
        o += [softbox((-.9, 0, v['H'] + .05), (1.7, 1.7, .16), 1, 'paint2', .9)]
    return pg, o, lines, piv

def run(v):
    import pickle
    reset(); pg, o, lines, piv = build(v); pm = map_big(9.6, 2.6, 2.45, .30, v['H'] + .04); pg = [pm.uv(g) for g in pg]
    still = [g for g in o if not str(g.node).startswith('door_')]
    if 'nobake' not in ARGS: bigbake(pm, pg, o, v['file'] + '-ao.webp', lines)
    gr = gather(pg + o); sh = ao_colors(gr, ()); write_glb(os.path.join(OUT, v['file'] + '.glb'), gr, sh, piv); pickle.dump((gr, sh, piv), open('%s/%s.pkl' % (WORK, v['file']), 'wb')); return gr, sh

if __name__ == '__main__':
    for v in (CITY, TALL):
        if [a for a in ARGS if a in ('bus-city', 'bus-coach')] and v['file'] not in ARGS: continue
        gr, sh = run(v)
        if 'look' in ARGS:
            n = '/tmp/w/' + v['file']; reset(); to_scene(gr, sh, v['base']); world(); shoot(n + 'a.png', (11.5, -8.5, 2.8), (2.2, 0, 1.4), 38); shoot(n + 'b.png', (-7.5, 6.5, 3.2), (2.2, 0, 1.4), 36)
            reset(); to_scene(gr, sh, v['base'], skip=('door_a', 'door_b', 'door_c', 'door_d')); world(); shoot(n + 'c.png', (6.9, -4.2, 1.7), (5.9, 0, 1.3), 30); shoot(n + 'd.png', (3.2, -4.2, 1.7), (2.0, 0, 1.3), 30); sheet([n + k + '.png' for k in 'abcd'], n + '.jpg')
