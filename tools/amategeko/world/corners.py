"""Corners, islands and footpaths made smooth, after everything has its place (build.py calls it just before the tiles are written, so nothing else moves).
All ESTIMATED: the map gives only the middle of the roads. Nothing is taken away from under a post, a tree, a wall or a house, and no asphalt grows towards one.
  smooth(...) -> D, R, U, F1, F2, MED, main, strips   surfaces with round corners; `main` = where the kerb stones are painted, whole bends at a time; a way through the islands at zebra crossings"""
import math, random
import numpy as np, shapely
from shapely.geometry import LineString, MultiPolygon, Point, Polygon
from shapely.ops import substring, unary_union
from shapely.strtree import STRtree
def polys(g): return [p for p in (g.geoms if hasattr(g, 'geoms') else [g]) if p.geom_type == 'Polygon' and p.area > .005] if g.geom_type != 'GeometryCollection' else [q for p in g.geoms for q in polys(p)]
def lines(g): return [l for l in (g.geoms if hasattr(g, 'geoms') else [g]) if l.geom_type == 'LineString' and l.length > .05]
def close(g, r, n=6): return g.buffer(r, quad_segs=n).buffer(-r, quad_segs=n)
def open_(g, r, n=6): return g.buffer(-r, quad_segs=n).buffer(r, quad_segs=n)
def ring(l, w0, w1, s0, s1): q = substring(l, max(0, s0), min(l.length, s1)); return q.buffer(w1, cap_style='flat').difference(q.buffer(w0, cap_style='flat')) if q.length else Polygon()
def rough(g, step=4.2, out=.24, inn=.34):
    """The edge of an earth road: never quite straight."""
    o = []; r = random.Random(3)
    def turn(c):
        l = LineString(c); n = max(8, int(l.length / step)); P = [l.interpolate(i / n, normalized=True) for i in range(n)]; Q = []; w = 0
        for i, p in enumerate(P): a, b = P[i - 1], P[(i + 1) % n]; d = math.hypot(b.x - a.x, b.y - a.y) or 1; w = w * .45 + r.uniform(-inn, out) * .75; Q.append((p.x + (b.y - a.y) / d * w, p.y - (b.x - a.x) / d * w))
        return Q
    for p in polys(g): p = shapely.geometry.polygon.orient(p); q = Polygon(turn(p.exterior.coords), [turn(h.coords) for h in p.interiors if Polygon(h).area > 6]).buffer(0); o.append(q)
    return unary_union(o)
def smooth(edges, npos, deg, D, R, U, F1, F2, MED, main, zeb, things, strips, walls, B, AREA, FOOT, CLS):
    BIG = CLS[:3]; hard = [Point(q[1], q[2]).buffer(.4 if q[0] in (1, 2, 5, 8) else .6) for q in things if q[0] != 6] + [b[0].buffer(.35) for b in B] + [g.buffer(.45) for k, g in walls]; HT = STRtree(hard)
    def free(p): return not len(HT.query(p, 'intersects'))
    pave = {n: [edges[i] for i in l if edges[i]['paved']] for n, l in deg.items()}; joint = {n: Point(npos[n]) for n, l in pave.items() if len(l) > 1 and (len(l) > 2 or len(deg[n]) > 2)}
    # 1. the same bends as before, with more points; small kinks along the way are rounded too
    more = []
    for n, p in joint.items():
        l = [edges[i] for i in deg[n]]; z = p.buffer(24); u = D.intersection(z); r = 7 if any(e['c'] in CLS[:4] for e in l) else 4
        more.append([[q for q in polys(close(u, r * f).difference(D).intersection(p.buffer(20))) if .03 < q.area < 26] for f in (1, .93, .87)])
    kinks = [q for r in (1.2, 2.2, 9) for q in polys(close(D, r).difference(D)) if .14 < q.area < 1.7]; MT = STRtree(polys(MED) + [LineString(g.coords).buffer(.35) for k, g in strips])
    ok = lambda q: free(q) and not len(MT.query(q.buffer(-.05), 'intersects')); add = [q for q in kinks if ok(q)]
    for a, b, c in more:                                      # the widest bend that has room; each corner of a junction for itself
        got = [q for q in a if ok(q)]; add += got; rest = [q for q in b if ok(q) and not any(q.intersects(z) for z in got)]; add += rest; add += [q for q in c if ok(q) and not any(q.intersects(z) for z in got + rest)]
    D2 = unary_union([D] + add)
    # 2. islands with a round nose instead of a needle
    M2 = []; nose = []; ST = [g.buffer(.4) for k, g in strips]; SS = STRtree(ST)
    for p in polys(MED.difference(D2)):
        for r in (1.1, .7, .4, .2):
            q = open_(p, r)
            if q.area > .72 * p.area and all(math.hypot(z.bounds[2] - z.bounds[0], z.bounds[3] - z.bounds[1]) < 6 and free(z) and not len(SS.query(z, 'intersects')) for z in polys(p.difference(q)) if z.area > .02): break
        else: q = p
        M2 += polys(q); nose += polys(p.difference(q))
    MED2 = unary_union(M2); D2 = unary_union([D2] + nose).buffer(.004, join_style='mitre').difference(MED2); D2 = unary_union([Polygon(p.exterior, [h for h in p.interiors if Polygon(h).area > 1]) for p in polys(D2)])
    # 3. the footpath goes round the corner as broad as it comes
    foot = unary_union([F1, F2]).difference(D2); near = unary_union([p.buffer(17) for p in joint.values()]); both = unary_union([D2, foot, MED2])
    C = close(both.intersection(unary_union([p.buffer(26) for p in joint.values()])), 4.4).intersection(near).difference(both.buffer(.01, join_style='mitre'))
    C = C.difference(unary_union([b[0].buffer(.5) for b in B] + [g.buffer(.45) for k, g in strips + walls])); C = [q for q in polys(open_(C, .42)) if q.area < 14 and q.buffer(.2).intersects(foot)]
    big = unary_union([e['l'].buffer(e['w'] / 2 + 3.4) for e in edges if e['c'] in BIG and e['paved']]).buffer(3); c1 = [q for q in C if q.representative_point().within(big)]; c2 = [q for q in C if not q.representative_point().within(big)]
    f1, f2 = unary_union([F1.difference(D2).buffer(.012, join_style='mitre')] + [q.buffer(.012, join_style='mitre') for q in c1]), unary_union([F2.difference(D2).buffer(.012, join_style='mitre')] + [q.buffer(.012, join_style='mitre') for q in c2])
    bit = [p for p in polys(MED2) if p.area < 14 and p.distance(foot) < .05 and not any(p.intersects(z) for z in ST)]; MED2 = MED2.difference(unary_union(bit)); f1 = unary_union([f1] + [p.buffer(.012, join_style='mitre') for p in bit])      # a last shred of green before the kerb is paving
    # 4. zebra crossings: a paved way through the island, and cuts in the footpath, so that the stones and slabs beside them can lie low (world3d.js)
    way = []
    for i, s in zeb:
        e = edges[i]; b = substring(e['l'], max(0, s - 1.7), min(e['l'].length, s + 1.7)); q = b.buffer(e['w'] / 2 + 7, cap_style='flat').intersection(MED2)
        way += [z for z in polys(q) if z.distance(b) < e['w'] / 2 + .3 and not any(math.hypot(t[1] - z.centroid.x, t[2] - z.centroid.y) < 1.2 for t in things)]
    W = unary_union(way); f1 = unary_union([f1, W.buffer(.012, join_style='mitre')]); MED2 = MED2.difference(W); strips = [(k, l) for k, g in strips for l in lines(g.difference(W.buffer(.25)))]
    cuts = [ring(edges[i]['l'], 0, edges[i]['w'] / 2 + 1.35, s - 2.6, s + 2.6) for i, s in zeb] + [ring(edges[i]['l'], 0, edges[i]['w'] / 2 + 8, s - 1.6, s + 1.6) for i, s in zeb]
    def cut(g):
        for c in cuts: a = g.intersection(c); g = [g.difference(c), a] if a.area > .02 else [g]; g = shapely.GeometryCollection([z for q in g for z in polys(q)]) if len(g) > 1 else g[0]
        return MultiPolygon(polys(g))
    # 5. paint: a whole bend of the kerb, not half of it
    main2 = unary_union([main] + [p.buffer(max(e['w'] for e in pave[n]) / 2 + 10) for n, p in joint.items() if any(e['c'] in BIG for e in pave[n])])
    pg = lambda g: MultiPolygon(polys(g)); D2 = pg(D2.intersection(AREA)); U2 = pg(D2.difference(R).intersection(U.buffer(.5))); R2 = pg(D2.difference(U2)); hole = unary_union([F1, F2, MED2, R2] + [b[0].buffer(.3) for b in B]); U2 = unary_union([rough(U2).difference(hole).intersection(AREA), U2.buffer(-.4)]).buffer(.01, join_style='mitre').difference(R2)
    U2 = unary_union([p for p in polys(U2) if p.area > .5]); D2 = unary_union([R2, U2.buffer(.02)]); D2 = unary_union([Polygon(p.exterior, [h for h in p.interiors if Polygon(h).area > .6]) for p in polys(D2)]).simplify(.045); U2 = pg(U2.simplify(.045).intersection(D2)); R2 = pg(D2.difference(U2)); MED2 = pg(MED2.difference(D2))
    own = unary_union([D2, MED2]); fit = lambda g: g.buffer(-.04, join_style='mitre').buffer(.10, join_style='mitre').simplify(.05)      # a little too large, then cut on the road itself: one common edge, no splinters
    f1 = unary_union([p for p in polys(fit(f1).difference(own)) if p.area > .15]).intersection(AREA); f2 = unary_union([p for p in polys(fit(f2).difference(unary_union([own, f1]))) if p.area > .15]).intersection(AREA)
    print('corners', len(more), 'kinks', len(kinks), 'kept', len(add), 'noses', len(nose), 'paths round corners', len(C), 'ways through islands', len(way)); return D2, R2, U2, cut(f1), cut(f2), MED2, main2, strips
