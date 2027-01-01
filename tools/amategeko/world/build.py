"""Turn the map data of fetch.py into the driving world of the app.  python build.py <folder> <out: amategeko/data/world>
A further part of town: python build.py <folder> <out> <name> <longitude of its middle> <latitude> <half width, metres> <half height> (both a multiple of 100).
Writes kigali2.json (roads as a graph, names, places, where everything comes from) and kigali2.bin (one row of 16-bit numbers: heights,
then the tiles: surfaces, edges, buildings, standing things). Read by amategeko/world.js.
REAL (from the map): where the roads run, how they join, one-way, names, paved or not, limits, crossings, outlines of buildings, heights to about 30 m.
ESTIMATED here: widths, lanes, kerbs, footpaths, lines, floors, lamps, trees, give-way signs. Never present these as measured."""
import collections, json, math, random, sys
import numpy as np, pyarrow.parquet as pq, shapely
from scipy import ndimage
from shapely import wkb
from shapely.geometry import LineString, MultiPolygon, Point, Polygon, box
from shapely.ops import substring, unary_union
from shapely.strtree import STRtree
SRC, OUT = sys.argv[1], sys.argv[2]; random.seed(7); MORE = len(sys.argv) > 3
NAME = sys.argv[3] if MORE else 'kigali2'; LON0, LAT0 = (float(sys.argv[4]), float(sys.argv[5])) if MORE else (30.1, -1.9548); KX, KY = 111320 * math.cos(math.radians(LAT0)), 110574.0
XM, YM, T = (int(sys.argv[6]), int(sys.argv[7]), 200) if MORE else (2500, 900, 200)                                   # half size of the area, size of a tile (metres)
AWAY = sys.argv[8] if len(sys.argv) > 8 else ''            # outside Kigali: 'town' or 'rural'. Small roads whose surface the map does not give are earth there
AREA = box(-XM, -YM, XM, YM)
def loc(g): return shapely.transform(g, lambda a: np.column_stack([(a[:, 0] - LON0) * KX, -(a[:, 1] - LAT0) * KY]))
def polys(g): return [p for p in (g.geoms if hasattr(g, 'geoms') else [g]) if p.geom_type == 'Polygon' and p.area > 0.02] if g.geom_type != 'GeometryCollection' else [q for p in g.geoms for q in polys(p)]
def lines(g): return [l for l in (g.geoms if hasattr(g, 'geoms') else [g]) if l.geom_type == 'LineString' and l.length > 0.05]

# ---------------------------------------------------------------- roads
CLS = ['trunk', 'primary', 'secondary', 'tertiary', 'residential', 'unclassified', 'living_street', 'service']
def width(c, ow, link, paved):
    if link: return 5.0
    if c in ('trunk', 'primary'): return 7.4 if ow else 11
    if c == 'secondary': return 7.0 if ow else 8.0
    if c == 'tertiary': return 5.5 if ow else 7.4
    if c == 'service': return 4.2 if ow else 5.0
    return 4.8 if ow else (6.4 if paved else 5.6)
FOOT = {'trunk': 2.4, 'primary': 2.8, 'secondary': 2.2, 'tertiary': 2.0, 'residential': 1.4, 'unclassified': 1.4, 'living_street': 1.4, 'service': 0}
if AWAY == 'rural': FOOT.update(trunk=0, primary=0, secondary=0, tertiary=0)             # no kerb and no footpath beside a road through the hills
raw, use = [], collections.Counter()
for r in pq.read_table(f'{SRC}/segment.parquet').to_pylist():
    if r['subtype'] != 'road' or r['class'] not in CLS or r['subclass'] in ('parking_aisle', 'driveway'): continue
    g = loc(wkb.loads(r['geometry']))
    if not g.intersects(AREA): continue
    raw.append((r, g))
    for c in r['connectors']: use[c['connector_id']] += 1
edges, npos = [], {}
for r, g in raw:
    cs = sorted(r['connectors'], key=lambda c: c['at']); cut = [c for i, c in enumerate(cs) if i in (0, len(cs) - 1) or use[c['connector_id']] > 1]
    dens = lambda k: next((a for a in (r[k] or [])), None)
    back = any(a['access_type'] == 'denied' and (a['when'] or {}).get('heading') == 'backward' and not (a['when'] or {}).get('mode') for a in r['access_restrictions'] or [])
    fwd = any(a['access_type'] == 'denied' and (a['when'] or {}).get('heading') == 'forward' and not (a['when'] or {}).get('mode') for a in r['access_restrictions'] or [])
    surf = {x['value'] for x in r['road_surface'] or []}; paved = not surf & {'unpaved', 'dirt', 'gravel'} if surf - {'unknown'} else not AWAY or r['class'] not in ('residential', 'unclassified', 'living_street', 'service')
    lim = next((x['max_speed']['value'] for x in r['speed_limits'] or [] if x['max_speed']), 0); lim = lim if lim >= 20 else 0
    link = any('is_link' in x['values'] for x in r['road_flags'] or [])
    for a, b in zip(cut, cut[1:]):
        l = substring(g, a['at'], b['at'], normalized=True)
        if l.length < 0.5: continue
        P = [l.coords[0], l.coords[-1]]; ids = [a['connector_id'], b['connector_id']]
        if fwd and not back: l = LineString(l.coords[::-1]); ids.reverse()
        n = 0
        for q in lines(l.intersection(AREA)):
            n += 1; e0, e1 = Point(q.coords[0]), Point(q.coords[-1]); i0 = ids[0] if e0.distance(Point(l.coords[0])) < .01 else f'cut{len(edges)}a'; i1 = ids[1] if e1.distance(Point(l.coords[-1])) < .01 else f'cut{len(edges)}b'
            npos.setdefault(i0, q.coords[0]); npos.setdefault(i1, q.coords[-1])
            edges.append(dict(a=i0, b=i1, l=q, c=r['class'], ow=int(back or fwd), paved=paved, name=(r['names'] or {}).get('primary') or '', lim=lim, link=link, w=width(r['class'], back or fwd, link, paved)))
# only what hangs together
import itertools
par = {}
def find(x):
    while par.setdefault(x, x) != x: par[x] = par[par[x]]; x = par[x]
    return x
for e in edges: par[find(e['a'])] = find(e['b'])
big = collections.Counter(find(e['a']) for e in edges); m = max(big, key=lambda k: sum(e['l'].length for e in edges if find(e['a']) == k)); edges = [e for e in edges if find(e['a']) == m]
# roundabouts that the map file leaves two-way: traffic keeps to the right, so everybody goes round against the clock
ends = collections.Counter(x for e in edges for x in (e['a'], e['b']))
for f in shapely.polygonize([e['l'] for e in edges]).geoms:
    if not 90 < f.area < 7000 or 4 * math.pi * f.area / f.length ** 2 < .8: continue
    rim_ = f.exterior.buffer(.3); q = [e for e in edges if rim_.contains(e['l'])]
    if len(q) < 2 or any(e['c'] == 'service' for e in q) or all(e['ow'] for e in q): continue
    n = {x for e in q for x in (e['a'], e['b'])}
    if sum(ends[x] > 2 for x in n) < 3: continue
    c = f.centroid
    for e in q:
        a, b = e['l'].coords[0], e['l'].coords[1]; k = (a[0] - c.x) * (b[1] - c.y) - (a[1] - c.y) * (b[0] - c.x)          # y points south: against the clock is negative
        if k > 0: e['l'] = LineString(e['l'].coords[::-1]); e['a'], e['b'] = e['b'], e['a']
        e['ow'] = 1; e['w'] = 8 if e['c'] in CLS[:3] else 6
    print('roundabout made one-way at', round(c.x), round(c.y), 'area', round(f.area), 'pieces', len(q), q[0]['name'])
# where one can always go on and come back (strongly connected); the rest leads out of the area
adj, rev = collections.defaultdict(set), collections.defaultdict(set)
for e in edges:
    adj[e['a']].add(e['b']); rev[e['b']].add(e['a'])
    if not e['ow']: adj[e['b']].add(e['a']); rev[e['a']].add(e['b'])
def reach(s, G):
    seen, st = {s}, [s]
    while st:
        for y in G[st.pop()]:
            if y not in seen: seen.add(y); st.append(y)
    return seen
core = max((reach(s, adj) & reach(s, rev) for s in random.sample(sorted(adj), 12)), key=len)
for e in edges: e['out'] = int(not (e['a'] in core and e['b'] in core))
deg = collections.defaultdict(list)
for i, e in enumerate(edges): deg[e['a']].append(i); deg[e['b']].append(i)
print('edges', len(edges), 'km', round(sum(e['l'].length for e in edges) / 1000, 1), 'in the ring', round(sum(e['l'].length for e in edges if not e['out']) / 1000, 1))

# ---------------------------------------------------------------- heights: smooth land, level across each road
d = np.load(f'{SRC}/dem.npz'); t = d['t']; Z = ndimage.gaussian_filter(d['z'].astype(float), 1.5)
def dem(x, y):
    lon, lat = np.asarray(x) / KX + LON0, -np.asarray(y) / KY + LAT0
    return ndimage.map_coordinates(Z, [(lat - t[5]) / t[4] - .5, (lon - t[2]) / t[0] - .5], order=3, mode='nearest')
G = 4; HX, HY = XM + 8, YM + 8; gx, gy = np.arange(-HX, HX + 1, G), np.arange(-HY, HY + 1, G); XX, YY = np.meshgrid(gx, gy); base = dem(XX, YY)
tree = STRtree([e['l'] for e in edges]); pts = shapely.points(XX.ravel(), YY.ravel()); ix, dist = tree.query_nearest(pts, max_distance=26, return_distance=True, all_matches=False)
H = base.ravel().copy(); L = np.array([edges[i]['l'] for i in ix[1]]); near = shapely.line_interpolate_point(L, shapely.line_locate_point(L, pts[ix[0]])); hr = dem(shapely.get_x(near), shapely.get_y(near)); w2 = np.array([edges[i]['w'] / 2 + 3 for i in ix[1]])
k = np.clip((dist - w2) / 14, 0, 1); k = k * k * (3 - 2 * k); H[ix[0]] = hr * (1 - k) + H[ix[0]] * k
H = ndimage.gaussian_filter(H.reshape(base.shape), .9); Z0 = math.floor(H.min()) - 10 if MORE else 1358; assert H.min() > Z0 + 5                    # kept fixed: the landmarks have their heights above it
FG, FX, FY = 60, math.ceil((XM + 1700) / 60) * 60, math.ceil((YM + 1800) / 60) * 60; fx, fy = np.arange(-FX, FX + 1, FG), np.arange(-FY, FY + 1, FG); FH = dem(*np.meshgrid(fx, fy))
Hc = np.round((H - Z0) * 100).astype(int); Fc = np.clip(np.round((FH - Z0) * 100), 0, 65535).astype(int); assert Hc.min() >= 0 and Hc.max() < 65536
def hgt(x, y): return ndimage.map_coordinates(H, [(np.asarray(y) + HY) / G, (np.asarray(x) + HX) / G], order=1)
gr = []
for e in edges:
    n = max(2, int(e['l'].length / 10)); q = [e['l'].interpolate(i / n, normalized=True) for i in range(n + 1)]; z = hgt([p.x for p in q], [p.y for p in q]); e['g'] = float(np.abs(np.diff(z)).max() / (e['l'].length / n)) if e['l'].length > 15 else 0; gr.append(e['g'])
print('steepest', sorted(((round(e['g'], 3), e['c'], e['name']) for e in edges), reverse=True)[:8], [max((round(e['g'], 3) for e in edges if e['c'] == c), default=0) for c in CLS])

# ---------------------------------------------------------------- surfaces
flat = lambda l, w: l.buffer(w, cap_style='round', quad_segs=6)
pav, unp = [], []
for e in edges: (pav if e['paved'] else unp).append(flat(e['l'], e['w'] / 2))
for n, l in deg.items():                                      # round the corners where roads meet
    if len(l) < 2: continue
    p = Point(npos[n]); z = p.buffer(22); u = unary_union([flat(edges[i]['l'].intersection(z), edges[i]['w'] / 2) for i in l]); r = 6 if any(edges[i]['c'] in CLS[:4] for i in l) else 3.5
    f = u.buffer(r, quad_segs=5).buffer(-r, quad_segs=5).intersection(p.buffer(20)); (pav if any(edges[i]['paved'] for i in l) else unp).append(f)
R = unary_union(pav).intersection(AREA).simplify(.05); U = unary_union(unp).intersection(AREA).simplify(.05).difference(R); 
def clean(g, a): return MultiPolygon([Polygon(p.exterior, [h for h in p.interiors if Polygon(h).area > a]) for p in polys(g)])
R = clean(R, 3); D = clean(R.union(U.buffer(.02)), 3); U = D.difference(R)
dual = unary_union([flat(e['l'], e['w'] / 2) for e in edges if e['ow'] and e['c'] in CLS[:3]])
MED = clean(dual.buffer(9).buffer(-9).difference(D), 0).intersection(AREA)
isl = [Polygon(h) for p in polys(D) for h in p.interiors if Polygon(h).area < 1900 and 4 * math.pi * Polygon(h).area / Polygon(h).length ** 2 > .55]
MED = unary_union([p for p in polys(MED) if p.area > 6] + isl)
main = unary_union([e['l'].buffer(e['w'] / 2 + 3) for e in edges if e['c'] in CLS[:3]]); two = unary_union([e['l'].buffer(e['w'] / 2 + FOOT[e['c']]) for e in edges if e['c'] in CLS[:3]])
if AWAY == 'rural': two = shapely.Polygon()
F1 = two.difference(D).difference(MED).intersection(AREA); F2 = unary_union([e['l'].buffer(e['w'] / 2 + FOOT[e['c']]) for e in edges if e['paved'] and e['c'] not in CLS[:3] and FOOT[e['c']]] or [shapely.Polygon()]).difference(D).difference(MED).difference(F1).intersection(AREA)

# ---------------------------------------------------------------- buildings
B = []; hard = D.buffer(.6); prep = shapely.prepared.prep(hard); foot = unary_union([F1, F2, MED]); prf = shapely.prepared.prep(foot)
MARK = {'Convention Centre': 1, 'Radisson Blu': 2, 'Kigali Heights': 3, 'Parliament': 4, 'Simba Supermarket': 5}
if MORE: MARK = {}
def style(p, fl, near): return random.choice([0, 0, 1, 2, 3, 8, 8, 9] if fl <= 2 and not near and p.area < 420 else [4, 5, 6, 7, 10, 11, 12, 13, 14, 15] if near else [4, 5, 6, 7, 11, 12])
mainl = STRtree([e['l'] for e in edges if e['c'] in CLS[:4]])
# a larger map: only the piece of the roads near a house is compared with it
def near_(g, cell=100, m=90):
    C = {}
    for i in range(math.floor(-XM / cell), math.ceil(XM / cell)):
        col = shapely.clip_by_rect(g, i * cell - m, -YM - m, (i + 1) * cell + m, YM + m)
        for j in range(math.floor(-YM / cell), math.ceil(YM / cell)): C[i, j] = shapely.make_valid(shapely.clip_by_rect(col, i * cell - m, j * cell - m, (i + 1) * cell + m, (j + 1) * cell + m))
    def f(p):
        x, y, X, Y = p.bounds; i, j = math.floor(x / cell), math.floor(y / cell); return C.get((i, j), g) if X < (i + 1) * cell + m and Y < (j + 1) * cell + m else g
    return f
HARD, FOOTP = (near_(hard), near_(foot)) if MORE else (lambda p: hard, lambda p: foot)
for r in pq.read_table(f'{SRC}/building.parquet').to_pylist():
    g = loc(wkb.loads(r['geometry'])); nm = (r['names'] or {}).get('primary')
    for p in polys(g):
        if not AREA.contains(p): continue
        a0 = p.area; p = p.simplify(.6)
        if prep.intersects(p): p = p.difference(HARD(p))
        if prf.intersects(p) and p.intersection(FOOTP(p)).area < .5 * p.area: p = p.difference(FOOTP(p))
        p = max(polys(p), key=lambda q: q.area, default=None)
        if p is None or p.area < 14 or p.area < .5 * a0: continue
        p = Polygon(p.simplify(.3).exterior); near = len(mainl.query_nearest(p, max_distance=30)) > 0; fl = r['num_floors']; est = not fl
        if not fl: fl = 1 if p.area < 140 else random.choice([1, 1, 2, 2, 3] if near else [1, 1, 1, 2]) if p.area < 420 else random.choice([2, 3, 4, 5] if near else [1, 2, 2, 3])
        B.append((p, min(fl, 30), style(p, fl, near), MARK.get(nm, 0), nm))
print('buildings', len(B), 'marks', [b[4] for b in B if b[3]])
BT = STRtree([b[0] for b in B])
VERGE = unary_union([e['l'].buffer(e['w'] / 2 + FOOT[e['c']] + 7) for e in edges if e['c'] in CLS[:4] and e['paved']]).difference(unary_union([D, MED, F1, F2])).intersection(AREA)
GND = AREA.difference(unary_union([D, MED, F1, F2, VERGE]))

# ---------------------------------------------------------------- lines on the road, crossings, signs, lamps, trees
paint = collections.defaultdict(list); things = []            # things: (kind, x, y, a 0..1, b)
def quad(l, s0, s1, o0, o1):
    q = []
    for s in (s0, s1):
        p, e = l.interpolate(s), l.interpolate(min(l.length, s + .3)); b = l.interpolate(max(0, s - .3)); dx, dy = e.x - b.x, e.y - b.y; n = math.hypot(dx, dy) or 1; q.append((p, -dy / n, dx / n))
    (p, nx, ny), (r, mx, my) = q; return Polygon([(p.x + nx * o0, p.y + ny * o0), (r.x + mx * o0, r.y + my * o0), (r.x + mx * o1, r.y + my * o1), (p.x + nx * o1, p.y + ny * o1)])
def side(l, s, o):                                           # a point o metres to the right, and the direction there
    b, e = l.interpolate(max(0, s - .5)), l.interpolate(min(l.length, s + .5)); n = math.hypot(e.x - b.x, e.y - b.y) or 1; p = l.interpolate(s); return p.x - (e.y - b.y) / n * o, p.y + (e.x - b.x) / n * o, math.atan2(e.y - b.y, e.x - b.x)
rank = {c: i for i, c in enumerate(CLS)}
def gap(e, n):
    o = [edges[i] for i in deg[n] if edges[i] is not e]
    if len(o) < 2 and not (o and o[0]['c'] != e['c']): return 0
    return max(x['w'] for x in o) / 2 + (5 if e['c'] in CLS[:4] else 3)
cross = []
for r in pq.read_table(f'{SRC}/infrastructure.parquet').to_pylist():
    if r['class'] not in ('crossing', 'bus_stop', 'street_lamp', 'traffic_signals'): continue
    p = loc(wkb.loads(r['geometry'])).centroid
    if AREA.contains(p): cross.append((r['class'], p))
KIS = Point((30.109 - LON0) * KX, -(-1.9595 - LAT0) * KY); zeb, zs = [], []
et = STRtree([e['l'] for e in edges])
for c, p in cross:
    if c != 'crossing': continue
    for i in et.query(p.buffer(9)):
        e = edges[i]; l = e['l']; s = l.project(p)
        if l.distance(p) > 7 or s < 3 or s > l.length - 3 or not e['paved'] or e['c'] == 'service' or any(z[0] == i and abs(z[1] - s) < 9 for z in zeb): continue
        zeb.append((int(i), round(s, 1))); w = e['w'] / 2; red = not MORE and p.distance(KIS) < 170
        if red: paint[9].append(quad(l, s - 1.6, s + 1.6, -w + .1, w - .1))
        o = -w + .35
        while o < w - .5: paint[7].append(quad(l, s - 1.5, s + 1.5, o, o + .5)); o += 1.0
        zs.append((l, max(0, s - 3), w + .7))
rings = [p for p in isl if 4 * math.pi * p.area / p.length ** 2 > .86 and p.area > 60]
for e in edges: m = e['l'].interpolate(.5, normalized=True); e['ring'] = int(bool(e['ow']) and any(p.distance(m) < e['w'] / 2 + 1.5 for p in rings))
print('roundabouts', len(rings), 'pieces', sum(e['ring'] for e in edges)); onroad = shapely.prepared.prep(D.buffer(.3))
def post(l, s, o, turn, what):                               # a sign stands beside the road, never on it
    k = 1 if o > 0 else -1
    for d in (0, .6, 1.2, 2, 3, 4.5):
        x, y, a = side(l, s, o + k * d); q = Point(x, y)
        if not onroad.contains(q) and AREA.contains(q) and not len(BT.query(q.buffer(.4), 'intersects')): things.append((5, x, y, a + turn, what)); return
signs = []
for i, e in enumerate(edges):
    l, w = e['l'], e['w']; e['g0'], e['g1'] = gap(e, e['a']), gap(e, e['b']); s0, s1 = e['g0'], l.length - e['g1']
    for n, end in ((e['a'], 0), (e['b'], 1)):                 # give way: a smaller road comes to a larger one
        o = [edges[k] for k in deg[n] if k != i]
        circ = any(x['ring'] for x in o) and not e['ring']
        if len(o) < 2 or not circ and min(rank[x['c']] for x in o) >= min(rank[e['c']], 4) or e['ring'] or (e['ow'] and not end) or l.length < 14 or not e['paved'] or e['link'] and False: continue
        g = max(x['w'] for x in o) / 2 + 2.2; s = l.length - g if end else g; k = 1 if end else -1; lo, hi = (-w / 2 + .3, w / 2 - .3) if e['ow'] else (.15, w / 2 - .3)
        q = lo
        while q < hi - .2: paint[7].append(quad(l, s - .15, s + .15, k * q, k * (q + .5))); q += .8
        post(l, s - k * 1.5, k * (w / 2 + .6), 0 if end else math.pi, 1); signs.append((i, end, round(s, 1)))
    if not e['paved'] or e['c'] == 'service' or w < 6 or e['link'] or s1 - s0 < 8: continue
    s = s0 + 1
    while s < s1 - 2:
        if not any(z[0] == i and abs(z[1] - s - 1.5) < 4 for z in zeb): paint[7].append(quad(l, s, min(s + 3, s1), -.06, .06))
        s += 7
    if e['c'] in ('trunk', 'primary'):
        for o in (-w / 2 + .3, w / 2 - .3):
            s = s0
            while s < s1 - .1: paint[7].append(quad(l, s, min(s + 10, s1), o - .06, o + .06)); s += 10
    if e['lim'] in (30, 40, 60) and l.length > 60: post(l, min(l.length / 2, s0 + 15), w / 2 + .7, 0, {30: 2, 40: 3, 60: 4}[e['lim']])
for q in zs: post(*q, 0, 5)
allp = {k: unary_union(v) for k, v in paint.items()}; paint = {k: allp[k].intersection(R) for k in allp}; 
if 9 in paint: paint[9] = paint[9].difference(paint[7])
taken = []
def free(x, y, r): return all((x - a) ** 2 + (y - b) ** 2 > r * r for a, b in taken[-400:])
pm = shapely.prepared.prep(MED); solidp = shapely.prepared.prep(D.buffer(.45))
for p in isl:                                                # planted islands
    r = math.sqrt(p.area / math.pi); c = p.centroid
    for k in range(int(p.area / 28) + 1):
        a, q = random.random() * 6.28, r * math.sqrt(random.random()) * .8; x, y = c.x + math.cos(a) * q, c.y + math.sin(a) * q
        if p.contains(Point(x, y)) and not len(BT.query(Point(x, y).buffer(1), 'intersects')): things.append((3 if k % 4 else 7, x, y, random.random(), 40 + random.random() * 40 if k % 4 else 100))
for e in edges:
    l, w = e['l'], e['w']
    if e['c'] in CLS[:3] and e['ow']:
        s = 6
        while s < l.length - 4:
            for o in (1.2, 1.8, 2.6, 3.6, 5):
                x, y, a = side(l, s, -(w / 2 + o))
                if pm.contains(Point(x, y).buffer(.5)):
                    x2, y2, _ = side(l, s, -(w / 2 + 2 * o))
                    if free(x, y, 8): taken.append((x, y)); n = len(taken); things.append((1, x, y, a, 0) if n % 4 == 1 else (4 if e['c'] != 'secondary' else 7, x, y, random.random(), 85 + random.random() * 30))
                    break
            s += 9
    if e['c'] in CLS[:4] and e['paved']:
        s, k = 14, 0
        while s < l.length - 6:
            for sg in ((1,) if e['ow'] else (1, -1)):
                x, y, a = side(l, s + (7 if sg < 0 else 0), sg * (w / 2 + FOOT[e['c']] - .4)); q = Point(x, y); k += 1
                if solidp.intersects(q) or not free(x, y, 8) or len(BT.query(q.buffer(.8), 'intersects')): continue
                if k % 3 == 1: things.append((2, x, y, a + (0 if sg > 0 else math.pi), 0)); taken.append((x, y))
                elif random.random() < .6: x, y, a = side(l, s, sg * (w / 2 + FOOT[e['c']] + 1.2)); q = Point(x, y).buffer(.6); solidp.intersects(q) or len(BT.query(q, 'intersects')) or things.append((random.choice([10, 11, 11, 16, 16, 14]), x, y, random.random(), 90 + random.random() * 60))
            s += 14
hardall = shapely.prepared.prep(unary_union([D, F1, F2, MED]).buffer(1.6)); n = 0
while n < 35000 * XM * YM / 2250000:
    x, y = random.uniform(-XM + 3, XM - 3), random.uniform(-YM + 3, YM - 3); q = Point(x, y); n += 1
    if hardall.contains(q) or len(BT.query(q.buffer(1.4), 'intersects')): continue
    things.append((random.choice([10, 10, 11, 12, 13, 13, 14, 15, 15, 16, 7, 17, 17]), x, y, random.random(), 70 + random.random() * 90))
# borders of plants: along the kerb of the middle strip and behind the footpath. 4 day lilies, 5 strap leaves, 6 yellow hedge
strips, walls = [], []
def along(l, s0, s1, o): n = max(1, int((s1 - s0) / 4)); return LineString([side(l, s0 + (s1 - s0) * i / n, o)[:2] for i in range(n + 1)])
bigm = shapely.prepared.prep(MED); allhard = shapely.prepared.prep(unary_union([D, F1, F2, MED]).buffer(.15)); keep = shapely.prepared.prep(D.buffer(.25))
for e in edges:
    l, w = e['l'], e['w']
    if not e['paved'] or e['c'] not in CLS[:4] or l.length < 24: continue
    s = 7
    while s < l.length - 12:
        t = min(l.length - 6, s + random.choice([20, 28, 36])); k = random.choice([4, 4, 5, 5, 6])
        if e['ow']:
            g = along(l, s, t, -(w / 2 + .75))
            if bigm.contains(g.buffer(.25)): strips.append((k, g))
        for sg in ((1,) if e['ow'] else (1, -1)):
            g = along(l, s, t, sg * (w / 2 + FOOT[e['c']] + .6))
            if random.random() < .55 and not allhard.intersects(g) and not len(BT.query(g, 'intersects')): strips.append((random.choice([4, 4, 5, 6]), g))
        s = t + random.choice([2, 6, 16])
# walls of the compounds beside the quiet streets, with openings for the gates
for e in edges:
    l, w = e['l'], e['w']
    if e['c'] not in ('residential', 'unclassified', 'tertiary') or l.length < 20: continue
    for sg in (1, -1):
        s = 6 + random.random() * 6; o = w / 2 + (FOOT[e['c']] if e['paved'] else .5) + (.7 if e['c'] != 'tertiary' else 1.4)
        while s < l.length - 10:
            t = min(l.length - 5, s + 9 + random.random() * 12); g = along(l, s, t, sg * o); m = g.interpolate(.5, normalized=True)
            if random.random() < .72 and not allhard.intersects(g) and not len(BT.query(g.buffer(.3), 'intersects')) and len(BT.query(m.buffer(17), 'intersects')): walls.append((3 if random.random() < .7 else 7, g))
            s = t + 3.6
if AWAY == 'rural': strips = []; walls = [q for q in walls if random.random() < .22]; things = [q for q in things if q[0] != 1]      # no street lamps, few walls, no planted borders
print('borders', len(strips), 'walls', len(walls))
WT = STRtree([g for k, g in walls]); things = [q for q in things if q[0] in (5, 6) or not len(WT.query(Point(q[1], q[2]).buffer(.5), 'intersects'))]
# name plates at the corners of the junctions, only where the map gives a name
plates = 0; NM = sorted({e['name'] for e in edges})
for n, l in deg.items():
    if len(l) < 3 or len({edges[i]['name'] for i in l} - {''}) < 1: continue
    seen = set()
    for i in l:
        e = edges[i]; at = e['a'] == n; s = max(edges[k]['w'] for k in l if k != i) / 2 + 3.2
        if not e['name'] or e['name'] in seen or e['l'].length < s + 6 or not e['paved'] and random.random() < .5: continue
        for sg in (1, -1):
            x, y, a = side(e['l'], s if at else e['l'].length - s, sg * (e['w'] / 2 + .75)); q = Point(x, y)
            if onroad.contains(q) or not AREA.contains(q) or len(BT.query(q.buffer(.4), 'intersects')) or not free(x, y, 1.2): continue
            things.append((8, x, y, a, NM.index(e['name']))); taken.append((x, y)); plates += 1; seen.add(e['name']); break
print('name plates', plates)
things = [((10 + int(random.random() * 2) if k == 0 else k), x, y, a, b) if k == 0 else (k, x, y, a, b) for k, x, y, a, b in things]
bars = []
for n, l in deg.items():                                      # the road goes on outside the area: closed with a barrier
    if n.startswith('cut'):
        e = edges[l[0]]; at = e['l'].length - 3 if e['b'] == n else 3; bars.append((l[0], at))
def barred(i, s): e = edges[i]; g = LineString([side(e['l'], s, -e['w'] / 2 - .4)[:2], side(e['l'], s, e['w'] / 2 + .4)[:2]]); return not any(k != i and not edges[k]['out'] and edges[k]['l'].distance(g) < edges[k]['w'] / 2 + .3 for k in et.query(g.buffer(12)))
for i, e in enumerate(edges):
    if e['out'] and e['ow'] and e['a'] in core and e['l'].length > 24 and not any(b[0] == i for b in bars):
        s = next((s for s in (16, 21, 27, 34, 42) if s < e['l'].length - 6 and barred(i, s)), None)
        if s: bars.append((i, s))
for i, s in bars:
    e = edges[i]; w = e['w'] / 2; k = 0; o = -w + .6
    while o < w: x, y, a = side(e['l'], s, o); things.append((6, x, y, a, 0)); o += 1.25
wall = []
for i, s in bars: e = edges[i]; a, b = side(e['l'], s, -e['w'] / 2 - .4), side(e['l'], s, e['w'] / 2 + .4); wall.append([a[0], a[1], b[0], b[1]])

# ---------------------------------------------------------------- write the tiles
from corners import smooth                                  # round corners, round noses, footpaths round the bend; everything placed above stays where it is
D, R, U, F1, F2, MED, main, strips = smooth(edges, npos, deg, D, R, U, F1, F2, MED, main, zeb, things, strips, walls, B, AREA, FOOT, CLS)
VERGE = VERGE.difference(unary_union([D, MED, F1, F2])); GND = AREA.difference(unary_union([D, MED, F1, F2, VERGE]))
KG = {0: (R, 10), 1: (U, 10), 2: (F1, 10), 3: (F2, 10), 4: (MED, 10), 5: (GND, 20), 6: (VERGE, 20), 7: (paint.get(7), 0), 9: (paint.get(9), 0)}
u = lambda v: int(round(v)) & 0xffff
def sf(l, bb): return shapely.intersection(l, box(*bb))
bnd = []
for p in polys(D):
    p = shapely.geometry.polygon.orient(p); bnd += [p.exterior] + list(p.interiors)
rim = AREA.exterior.buffer(.3); ub = U.buffer(.05); K0 = [LineString(b.coords).difference(rim) for b in bnd]; kerb, plain, earth = [], [], []
for b in K0:
    for l in lines(b.difference(ub).intersection(main)): kerb.append(l)
    for l in lines(b.difference(ub).difference(main)): plain.append(l)
    for l in lines(b.intersection(ub)): earth.append(l)
def merge(ls): m = shapely.line_merge(shapely.MultiLineString(ls), directed=True); return lines(m)
kerb, plain, earth = merge(kerb), merge(plain), merge(earth); pt = STRtree(plain); kt, eth, buf, tiles = STRtree(kerb), STRtree(earth), [], []; SW = strips + walls; st_ = STRtree([g for k, g in SW])
bt = collections.defaultdict(list); tt = collections.defaultdict(list)
cell = lambda x, y: (min(int((x + XM) // T), 2 * XM // T - 1), min(int((y + YM) // T), 2 * YM // T - 1))
for b in B: bt[cell(b[0].centroid.x, b[0].centroid.y)].append(b)
for q in things:
    if AREA.contains(Point(q[1], q[2])): tt[cell(q[1], q[2])].append(q)
buf += [u(v) for v in Hc.ravel()] + [u(v) for v in Fc.ravel()]; stat = collections.Counter()
for ty in range(2 * YM // T):
    KR = {k: (None if g is None else shapely.intersection(g, box(-XM, -YM + ty * T, XM, -YM + ty * T + T)), st) for k, (g, st) in KG.items()} if MORE else KG      # one row of tiles first: much quicker
    for tx in range(2 * XM // T):
        x0, y0 = -XM + tx * T, -YM + ty * T; bb = (x0, y0, x0 + T, y0 + T); ox, oy = x0 + T / 2, y0 + T / 2; start = len(buf); gs = []
        for kind, (g, st) in KR.items():
            if g is None: continue
            P = polys(sf(g, bb)); V, I, key = [], [], {}
            if st:
                cells = shapely.box(*np.array([(x0 + i * st, y0 + j * st, x0 + i * st + st, y0 + j * st + st) for i in range(T // st) for j in range(T // st)]).T); q = []
                for p in P: hit = STRtree(cells).query(p, 'intersects'); q += [z for c in shapely.intersection(cells[hit], p) for z in polys(c)]
                P = q
            for p in P:
                for tr in shapely.constrained_delaunay_triangles(p).geoms:
                    c = [(round((a - ox) * 100), round((b - oy) * 100)) for a, b in list(tr.exterior.coords)[:3]]
                    ar = (c[1][0] - c[0][0]) * (c[2][1] - c[0][1]) - (c[1][1] - c[0][1]) * (c[2][0] - c[0][0])
                    if abs(ar) < 40: continue
                    if ar < 0: c.reverse()
                    for q in c:
                        if q not in key: key[q] = len(V); V.append(q)
                        I.append(key[q])
            if I: gs.append((kind, V, I)); stat[kind] += len(I) // 3; assert len(V) < 65536
        buf.append(len(gs))
        for kind, V, I in gs: buf += [kind, len(V), (len(I) // 3)] + [u(c) for v in V for c in v] + I
        ls = []
        for tr_, src, kd in ((kt, kerb, 1), (pt, plain, 0), (eth, earth, 2)):
            for i in sorted(tr_.query(box(*bb), 'intersects')):
                for l in lines(sf(src[i], bb)):
                    l = l.segmentize(8); ls.append((kd, list(l.coords)))
        for i in sorted(st_.query(box(*bb), 'intersects')):
            for l in lines(sf(SW[i][1], bb)):
                if l.length > 1.5: ls.append((SW[i][0], list(l.coords)))
        buf.append(len(ls))
        for kd, c in ls: buf += [kd, len(c)] + [u((v - o) * 100) for p in c for v, o in ((p[0], ox), (p[1], oy))]; stat['line%d' % kd] += len(c)
        bs = bt[(tx, ty)]; buf.append(len(bs))
        for p, fl, sty, mk, nm in bs:
            c = list(shapely.geometry.polygon.orient(p).exterior.coords)[:-1]; z = hgt([q[0] for q in c], [q[1] for q in c]); buf += [len(c), u((z.min() - Z0) * 100), u((z.max() - Z0) * 100), fl, sty + 16 * mk] + [u((v - o) * 100) for q in c for v, o in ((q[0], ox), (q[1], oy))]; stat['bpts'] += len(c)
        th = tt[(tx, ty)]; buf.append(len(th))
        for kd, x, y, a, b in th: buf += [kd, u((x - ox) * 100), u((y - oy) * 100), u((a if kd in (1, 2, 5, 6, 8) else a) % (2 * math.pi) * 10000), u(b)]
        tiles.append([start, len(buf) - start])
print(dict(stat), 'things', len(things)); arr = np.array(buf, dtype='<u2'); arr.tofile(f'{OUT}/{NAME}.bin'); print('bin MB', round(arr.nbytes / 1e6, 2))
ids = {n: i for i, n in enumerate(deg)}; names = sorted({e['name'] for e in edges})
pl = [(r['names']['primary'], loc(wkb.loads(r['geometry'])).centroid) for r in pq.read_table(f'{SRC}/building.parquet', columns=['names', 'geometry']).to_pylist() if (r['names'] or {}).get('primary') in MARK]
J = dict(v=1, id=NAME if MORE else 'kigali', data='Overture Maps 2026-12-16.0', dem='Copernicus DEM GLO-30', origin=[LON0, LAT0], k=[round(KX, 1), KY], half=[XM, YM], tile=T, z0=Z0,
    h=dict(step=G, half=[HX, HY], n=[len(gx), len(gy)]), far=dict(step=FG, half=[FX, FY], n=[len(fx), len(fy)]), tiles=tiles, names=names, cls=CLS,
    nodes=[[round(npos[n][0], 1), round(npos[n][1], 1)] for n in deg],
    edges=[[ids[e['a']], ids[e['b']], rank[e['c']], round(e['w'], 1), e['ow'], int(e['paved']), names.index(e['name']), e['lim'], e['out'] + 2 * e['ring'], [round(v, 1) for p in e['l'].simplify(.1).coords for v in p]] for e in edges],
    zebra=zeb, give=signs, wall=[[round(v, 1) for v in w] for w in wall], places=[[n, round(p.x), round(p.y)] for n, p in pl] + ([] if MORE else [['Kisimenti', round(KIS.x), round(KIS.y)]]))
s = json.dumps(J, ensure_ascii=False, separators=(',', ':')); open(f'{OUT}/{NAME}.json', 'w').write(s); print('json KB', len(s) // 1024, J['places'], 'barriers', len(bars), 'zebras', len(zeb))
