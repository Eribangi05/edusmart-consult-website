"""Turn the road network into the driving world of the app.  python build.py <folder of fetch.py> <net.pkl of network.py> <folder for the pieces> <name> [all]
name: a place of the app (kigali2, umujyi, ...) or a piece of road between two towns (network.py prints the names).
A place that is already in <folder for the pieces> keeps its tiles (the twelve places: copies of parts/, put there first); only heights are new, and the tiles at a border where the land now goes on, or where a road was missing
(all: every tile new). A piece of road is a set of squares of 200 m beside the road.
Writes <name>.json (roads as a graph, names, where everything comes from) and <name>.bin (one row of 16-bit numbers: heights, then the tiles: surfaces, edges, buildings,
standing things). Read by join.py, which makes one network of all pieces. Roads, widths, closed ends and road heights come from net.pkl, so two neighbours always agree at their border.
REAL (from the map): where the roads run, how they join, one-way, names, paved or not, limits, crossings, outlines of buildings, heights to about 30 m.
ESTIMATED here: widths, lanes, kerbs, footpaths, lines, floors, lamps, trees, give-way signs, cuttings and banks. Never present these as measured."""
import collections, json, math, os, pickle, random, sys
import numpy as np, pyarrow.parquet as pq, shapely
from scipy import ndimage
from scipy.spatial import cKDTree
from shapely import wkb
from shapely.geometry import LineString, MultiPolygon, Point, Polygon, box
from shapely.ops import substring, unary_union
from shapely.strtree import STRtree
import network as NW
from network import CLS, KX, KY, LAT0, LON0
SRC, NET, OUT, NAME = sys.argv[1:5]; ALL = 'all' in sys.argv[5:]; random.seed(7); N_ = pickle.load(open(NET, 'rb')); T = 200; FIRST = 1358
ID = 'kigali' if NAME == 'kigali2' else NAME; PART = ID in N_['R']; MORE = ID != 'kigali'; AWAY = NW.KIND.get(ID, 'town') if PART else 'rural'
if PART: bb_ = N_['R'][ID].bounds; X0, Y0 = round(bb_[0], 3), round(bb_[1], 3); NX, NY = round((bb_[2] - bb_[0]) / T), round((bb_[3] - bb_[1]) / T); TILES = [(i, j) for j in range(NY) for i in range(NX)]
else: q = next(c[2] for c in N_['chunks'] if c[0] == NAME); a, b = min(t[0] for t in q), min(t[1] for t in q); NX, NY = max(t[0] for t in q) - a + 1, max(t[1] for t in q) - b + 1; X0, Y0 = a * T, b * T; TILES = sorted(((i - a, j - b) for i, j in q), key=lambda t: (t[1], t[0]))
XM, YM = NX * T // 2, NY * T // 2; CX, CY = X0 + XM, Y0 + YM                                   # half size, and the middle in metres of the first map. Below everything is counted from that middle
def loc(g): return shapely.transform(NW.loc(g), lambda a: a - [CX, CY])
def here(g): return shapely.transform(g, lambda a: a - [CX, CY])
def sq(t, m=0): return box(-XM + t[0] * T - m, -YM + t[1] * T - m, -XM + t[0] * T + T + m, -YM + t[1] * T + T + m)
def polys(g): return [p for p in (g.geoms if hasattr(g, 'geoms') else [g]) if p.geom_type == 'Polygon' and p.area > 0.02] if g.geom_type != 'GeometryCollection' else [q for p in g.geoms for q in polys(p)]
def pg(g): return MultiPolygon(polys(g))                       # only what has a surface
def lines(g): return [l for l in (g.geoms if hasattr(g, 'geoms') else [g]) if l.geom_type == 'LineString' and l.length > 0.05]
TOWNS = here(unary_union(list(N_['R'].values()))); RECT = box(-XM, -YM, XM, YM); WHOLE = RECT if PART else pg(unary_union([sq(t) for t in TILES]).difference(TOWNS)); ZONE = here(N_['zone']).buffer(.01, join_style='mitre')

# ---------------------------------------------------------------- roads
FOOT = {'trunk': 2.4, 'primary': 2.8, 'secondary': 2.2, 'tertiary': 2.0, 'residential': 1.4, 'unclassified': 1.4, 'living_street': 1.4, 'service': 0}
if AWAY == 'rural': FOOT.update(trunk=0, primary=0, secondary=0, tertiary=0)             # no kerb and no footpath beside a road through the hills
EE, ring_ = N_['E'], N_['ring']
for i in {p[0] for p in N_['PC']}:
    e = EE[i]; x, y, X, Y = e['l'].bounds
    if X > CX - XM - 110 and x < CX + XM + 110 and Y > CY - YM - 110 and y < CY + YM + 110: e['h'] = here(e['l'])
def take(area):                                              # the roads on this land; what goes on beyond it is cut there
    o, pos = [], {}; shapely.prepare(area)
    for i, s0, s1, a, b in N_['PC']:
        e = EE[i]
        if 'h' not in e or not area.intersects(e['h']): continue
        l = e['h'] if s0 == 0 and s1 == e['h'].length else substring(e['h'], s0, s1)
        if l.geom_type != 'LineString' or not area.intersects(l): continue
        for q in ([l] if area.contains(l) else lines(l.intersection(area))):
            at = s0 + l.project(Point(q.coords[0])); i0 = a if Point(q.coords[0]).distance(Point(l.coords[0])) < .01 else f'cut{len(o)}a'; i1 = b if Point(q.coords[-1]).distance(Point(l.coords[-1])) < .01 else f'cut{len(o)}b'
            pos.setdefault(i0, q.coords[0]); pos.setdefault(i1, q.coords[-1])
            o.append(dict(a=i0, b=i1, A=a, l=q, s=at, i=i, out=int(not (a in ring_ and b in ring_)), **{k: e[k] for k in ('c', 'ow', 'paved', 'name', 'lim', 'link', 'w')}))
    return o, pos
edges, npos = take(WHOLE.buffer(60, join_style='mitre').intersection(ZONE))
deg = collections.defaultdict(list)
for i, e in enumerate(edges): deg[e['a']].append(i); deg[e['b']].append(i)
print(NAME, 'tiles', len(TILES), 'edges', len(edges), 'km', round(sum(e['l'].length for e in edges) / 1000, 1), 'in the ring', round(sum(e['l'].length for e in edges if not e['out']) / 1000, 1))

# ---------------------------------------------------------------- which tiles are made new
OLD = None
if PART and os.path.exists(f'{OUT}/{NAME}.bin') and not ALL:
    OLD = json.load(open(f'{OUT}/{NAME}.json')); OB = np.fromfile(f'{OUT}/{NAME}.bin', dtype='<u2')
    ol = [LineString(np.array(e[9]).reshape(-1, 2)) for e in OLD['edges']]; nl = [e['l'] for e in edges]; DO = set()
    for a, b in ((ol, nl), (nl, ol)):                         # a road that is in only one of the two
        tr = STRtree(b); P = [l.interpolate(min(l.length, k * 6 + 1)) for l in a for k in range(int(l.length / 6) + 1)]; P = [p for p in P if RECT.contains(p)]; hit = set(tr.query(P, 'dwithin', 1.2)[0])
        for k, p in enumerate(P):
            if k not in hit: DO |= {(int((p.x + dx + XM) // T), int((p.y + dy + YM) // T)) for dx in (-14, 14) for dy in (-14, 14)}
    k = len(DO); out_ = ZONE.difference(RECT.buffer(.02, join_style='mitre'))
    for t in TILES:                                          # the border, where the land goes on behind it
        if (t[0] in (0, NX - 1) or t[1] in (0, NY - 1)) and sq(t, 3).intersection(out_).area > 20: DO.add(t)
    DO = [t for t in TILES if t in DO]; print('tiles made new', len(DO), 'of', len(TILES), 'because of a road', k)
else: DO = TILES
AREA0 = pg(unary_union([sq(t) for t in DO]).intersection(WHOLE)); AREA = pg(AREA0.buffer(60, join_style='mitre').intersection(ZONE))      # AREA0 is written; AREA: what is thought of beyond it, so that both sides of a border look the same
shapely.prepare(AREA0); shapely.prepare(AREA); A14 = AREA.buffer(14); shapely.prepare(A14); act = [e for e in edges if A14.intersects(e['l'])]
for e in act: e['act'] = 1

# ---------------------------------------------------------------- heights: smooth land, level across each road
class LAND_(NW.Land):
    def __init__(s): s.__dict__.update(N_['dem'])
LAND = LAND_(); G = 4; PX = 8 + (X0 - 8) % 4; PY = 8 + (Y0 - 8) % 4                            # the squares of 4 m lie the same way in the whole country (towns away from Kigali: to a few centimetres)
W_ = 48; gx, gy = np.arange(-XM - PX - W_, XM + PX + W_ + 1, G), np.arange(-YM - PY - W_, YM + PY + W_ + 1, G); XX, YY = np.meshgrid(gx, gy); H = LAND.at((XX + CX).ravel(), (YY + CY).ravel()).reshape(XX.shape)
# level ground under three large buildings that have a model of their own (x, y, radius; see regions.js)
for x, y, r in {'umujyi': [(107, -551, 30), (176, -213, 46), (112, -214, 30)], 'kanombe': [(-810, 65, 95), (-1004, 33, 18)]}.get(ID, []):
    d = np.hypot(XX - x, YY - y); k = np.clip((d - r) / 30, 0, 1); k = k * k * (3 - 2 * k); H = np.median(H[d < r]) * (1 - k) + H * k
use = [i for i in sorted({p[0] for p in N_['PC']}) if 'h' in EE[i]]
if PART: on = np.arange(XX.size)
else: land_ = WHOLE.buffer(60); shapely.prepare(land_); on = np.flatnonzero(shapely.intersects_xy(land_, XX.ravel(), YY.ravel()))
pts = shapely.points(XX.ravel()[on], YY.ravel()[on]); base = H.ravel()[on]; ls_ = np.array([EE[i]['h'] for i in use]); wid = np.array([EE[i]['w'] / 2 + 3 for i in use]); S0, S1, K1 = np.zeros(len(on)), np.zeros(len(on)), np.zeros(len(on)); tr = STRtree(ls_)
for c0 in range(0, len(pts), 200000):
    a, b = tr.query(pts[c0:c0 + 200000], 'dwithin', 52.0); a = a + c0; d = shapely.distance(ls_[b], pts[a]); s = shapely.line_locate_point(ls_[b], pts[a]); zr = np.zeros(len(a)); o = np.argsort(b, kind='stable'); cu = np.searchsorted(b[o], np.arange(len(use) + 1))
    for j in range(len(use)):
        q = o[cu[j]:cu[j + 1]]
        if len(q): z = N_['z'][use[j]]; zr[q] = np.interp(s[q], np.linspace(0, ls_[j].length, len(z)), z)
    dd = np.maximum(0, d - wid[b]); k = 1 - np.clip(dd / np.clip(1.8 * np.abs(zr - base[a]), 14, 44), 0, 1); k = k * k * (3 - 2 * k); w = k * k / (dd + .4) ** 2; np.add.at(S0, a, w); np.add.at(S1, a, w * zr); np.maximum.at(K1, a, k)      # a cutting or a bank, the broader the deeper it is (our choice: about 1 to 1.8)
ok = S0 > 0; h = base.copy(); h[ok] = base[ok] * (1 - K1[ok]) + K1[ok] * S1[ok] / S0[ok]; q = H.ravel().copy(); q[on] = h; H = ndimage.gaussian_filter(q.reshape(H.shape), .9)
c = W_ // G; H = H[c:-c, c:-c]; gx, gy = gx[c:-c], gy[c:-c]; HX, HY = XM + PX, YM + PY
# the island of a roundabout lies in the same even surface as its road, without the trees and roofs that the grid sees there
q = [e for e in (EE[i] | {'i': i} for i in {p[0] for p in N_['PC']} if 'h' in EE[i]) if e['ow']]; RT = STRtree([e['h'] for e in q] or [Point(1e6, 1e6)])
for f in shapely.polygonize([e['h'] for e in q]).geoms:
    o = 4 * math.pi * f.area / f.length ** 2; x0, y0, x1, y1 = f.bounds; a, b = (gx > x0) & (gx < x1), (gy > y0) & (gy < y1)
    if not 120 < f.area < 9000 or o < (.8 if f.area < 1300 else .9) or not a.any() or not b.any(): continue
    P = np.array([(*q[j]['h'].interpolate(k / (len(z) - 1), normalized=True).coords[0], z[k]) for j in RT.query(f.exterior.buffer(.3), 'contains') for z in [N_['z'][q[j]['i']]] for k in range(len(z))]); m = P[:, :2].mean(0)
    s = np.linalg.lstsq(np.column_stack([P[:, :2] - m, np.ones(len(P))]), P[:, 2], rcond=None)[0]; X, Y = np.meshgrid(gx[a], gy[b]); pt = shapely.points(X, Y); k = np.where(shapely.contains(f, pt), np.clip(shapely.distance(f.exterior, pt) / 6, 0, 1), 0)
    w = np.ix_(b, a); H[w] = H[w] * (1 - k) + k * (s[0] * (X - m[0]) + s[1] * (Y - m[1]) + s[2])
if ID == 'kigali' and N_['held'] is not None:                 # round the landmarks of the first map the ground stays as it was: the models stand on it
    oh = json.load(open(SRC + '/kigali-h.json')); o = np.fromfile(SRC + '/kigali-h.bin', dtype='<u2').reshape(oh['n'][::-1]) / 100 + FIRST; assert o.shape == H.shape and oh['half'] == [HX, HY]
    XX, YY = np.meshgrid(gx, gy); d, _ = cKDTree(N_['held'][:, :2]).query(np.column_stack([XX.ravel(), YY.ravel()]), distance_upper_bound=60); k = np.clip((np.minimum(d, 60) - 4) / 50, 0, 1).reshape(H.shape); k = k * k * (3 - 2 * k); H = o * (1 - k) + H * k
def inside(A):                                               # a town: the whole grid. A piece of road: 51 x 51 heights for each square, in the order of the squares
    if PART: return A.ravel()
    o = [(round((-YM + t[1] * T + HY) / G), round((-XM + t[0] * T + HX) / G)) for t in TILES]; n = T // G + 1; return np.concatenate([A[j:j + n, i:i + n].ravel() for j, i in o])
Z0 = math.floor(inside(H).min()) - 10 if MORE else FIRST; Hc = np.round((inside(H) - Z0) * 100).astype(int); assert Hc.min() >= 0 and Hc.max() < 65536, (Hc.min(), Hc.max(), Z0)
def hgt(x, y): return ndimage.map_coordinates(H, [(np.asarray(y) + HY) / G, (np.asarray(x) + HX) / G], order=1)

# ---------------------------------------------------------------- surfaces
flat = lambda l, w: l.buffer(w, cap_style='round', quad_segs=6)
pav, unp = [], []
for e in act: (pav if e['paved'] else unp).append(flat(e['l'], e['w'] / 2))
for n, l in deg.items():                                      # round the corners where roads meet
    if len(l) < 2 or not any(edges[i].get('act') for i in l): continue
    p = Point(npos[n]); z = p.buffer(22); u = unary_union([flat(edges[i]['l'].intersection(z), edges[i]['w'] / 2) for i in l]); r = 6 if any(edges[i]['c'] in CLS[:4] for i in l) else 3.5
    f = u.buffer(r, quad_segs=5).buffer(-r, quad_segs=5).intersection(p.buffer(20)); (pav if any(edges[i]['paved'] for i in l) else unp).append(f)
R = pg(unary_union(pav).intersection(AREA)).simplify(.05); U = pg(pg(unary_union(unp).intersection(AREA)).simplify(.05).difference(R)); 
def clean(g, a): return MultiPolygon([Polygon(p.exterior, [h for h in p.interiors if Polygon(h).area > a]) for p in polys(g)])
R = clean(R, 3); D = clean(R.union(U.buffer(.02)), 3); U = pg(D.difference(R))
dual = unary_union([flat(e['l'], e['w'] / 2) for e in act if e['ow'] and e['c'] in CLS[:3]])
MED = pg(clean(dual.buffer(9).buffer(-9).difference(D), 0).intersection(AREA))
isl = [Polygon(h) for p in polys(D) for h in p.interiors if Polygon(h).area < 1900 and 4 * math.pi * Polygon(h).area / Polygon(h).length ** 2 > .55]
MED = unary_union([p for p in polys(MED) if p.area > 6] + isl)
main = unary_union([e['l'].buffer(e['w'] / 2 + 3) for e in act if e['c'] in CLS[:3]]); two = unary_union([e['l'].buffer(e['w'] / 2 + FOOT[e['c']]) for e in act if e['c'] in CLS[:3]])
if AWAY == 'rural': two = shapely.Polygon()
F1 = pg(two.difference(D).difference(MED).intersection(AREA)); F2 = pg(unary_union([e['l'].buffer(e['w'] / 2 + FOOT[e['c']]) for e in act if e['paved'] and e['c'] not in CLS[:3] and FOOT[e['c']]] or [shapely.Polygon()]).difference(D).difference(MED).difference(F1).intersection(AREA))

# ---------------------------------------------------------------- buildings
B = []; hard = D.buffer(.6); prep = shapely.prepared.prep(hard); foot = unary_union([F1, F2, MED]); prf = shapely.prepared.prep(foot)
MARK = {'Convention Centre': 1, 'Radisson Blu': 2, 'Kigali Heights': 3, 'Parliament': 4, 'Simba Supermarket': 5}
if MORE: MARK = {}
def style(p, fl, near): return random.choice([0, 0, 1, 2, 3, 8, 8, 9] if fl <= 2 and not near and p.area < 420 else [4, 5, 6, 7, 10, 11, 12, 13, 14, 15] if near else [4, 5, 6, 7, 11, 12])
mainl = STRtree([e['l'] for e in act if e['c'] in CLS[:4]] or [Point(1e6, 1e6)])
# a larger map: only the piece of the roads near a house is compared with it
def near_(g, cell=100, m=90):
    C = {}
    for i in range(math.floor(-XM / cell) - 1, math.ceil(XM / cell) + 1):
        col = shapely.clip_by_rect(g, i * cell - m, -YM - m - cell, (i + 1) * cell + m, YM + m + cell)
        for j in range(math.floor(-YM / cell) - 1, math.ceil(YM / cell) + 1):
            if AREA.intersects(box(i * cell, j * cell, i * cell + cell, j * cell + cell)): C[i, j] = shapely.make_valid(shapely.clip_by_rect(col, i * cell - m, j * cell - m, (i + 1) * cell + m, (j + 1) * cell + m))
    def f(p):
        x, y, X, Y = p.bounds; i, j = math.floor(x / cell), math.floor(y / cell); return C.get((i, j), g) if X < (i + 1) * cell + m and Y < (j + 1) * cell + m else g
    return f
HARD, FOOTP = (near_(hard), near_(foot)) if MORE else (lambda p: hard, lambda p: foot)
for r in pq.read_table(f'{SRC}/building.parquet').to_pylist():
    bx = r['bbox']; x_, y_ = ((bx['xmin'] + bx['xmax']) / 2 - LON0) * KX - CX, -((bx['ymin'] + bx['ymax']) / 2 - LAT0) * KY - CY
    if abs(x_) > XM + 75 or abs(y_) > YM + 75 or not AREA.intersects(Point(x_, y_)): continue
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
VERGE = pg(unary_union([e['l'].buffer(e['w'] / 2 + FOOT[e['c']] + 7) for e in act if e['c'] in CLS[:4] and e['paved']]).difference(unary_union([D, MED, F1, F2])).intersection(AREA))
GND = pg(AREA.difference(unary_union([D, MED, F1, F2, VERGE])))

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
cross = []; WH60 = WHOLE.buffer(60); shapely.prepare(WH60)
for r in pq.read_table(f'{SRC}/infrastructure.parquet').to_pylist():
    if r['class'] not in ('crossing', 'bus_stop', 'street_lamp', 'traffic_signals'): continue
    p = loc(wkb.loads(r['geometry'])).centroid
    if WH60.contains(p): cross.append((r['class'], p))
KIS = Point((30.109 - LON0) * KX - CX, -(-1.9595 - LAT0) * KY - CY); zeb, zs = [], []
et = STRtree([e['l'] for e in edges])
for c, p in cross:
    if c != 'crossing': continue
    for i in et.query(p.buffer(9)):
        e = edges[i]; l = e['l']; s = l.project(p)
        if l.distance(p) > 7 or s < 3 or s > l.length - 3 or not e['paved'] or e['c'] == 'service' or any(z[0] == i and abs(z[1] - s) < 9 for z in zeb): continue
        zeb.append((int(i), round(s, 1)))
        if not e.get('act'): continue
        w = e['w'] / 2; red = not MORE and p.distance(KIS) < 170
        if red: paint[9].append(quad(l, s - 1.6, s + 1.6, -w + .1, w - .1))
        o = -w + .35
        while o < w - .5: paint[7].append(quad(l, s - 1.5, s + 1.5, o, o + .5)); o += 1.0
        zs.append((l, max(0, s - 3), w + .7))
rings = [p for p in isl if 4 * math.pi * p.area / p.length ** 2 > .86 and p.area > 60]
RG = STRtree(rings or [Point(1e6, 1e6)])
for e in edges: m = e['l'].interpolate(.5, normalized=True); e['ring'] = int(bool(e['ow']) and len(RG.query(m, 'dwithin', e['w'] / 2 + 1.5)) > 0)
print('roundabouts', len(rings), 'pieces', sum(e['ring'] for e in edges)); onroad = shapely.prepared.prep(D.buffer(.3))
def post(l, s, o, turn, what):                               # a sign stands beside the road, never on it
    k = 1 if o > 0 else -1
    for d in (0, .6, 1.2, 2, 3, 4.5):
        x, y, a = side(l, s, o + k * d); q = Point(x, y)
        if not onroad.contains(q) and AREA.contains(q) and not len(BT.query(q.buffer(.4), 'intersects')): things.append((5, x, y, a + turn, what)); return
signs = []
for i, e in enumerate(edges):
    if not e.get('act'): continue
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
allp = {k: unary_union(v) for k, v in paint.items()}; paint = {k: allp[k].intersection(R) for k in allp}
if 9 in paint: paint[9] = paint[9].difference(paint[7])
taken = []
def free(x, y, r): return all((x - a) ** 2 + (y - b) ** 2 > r * r for a, b in taken[-400:])
pm = shapely.prepared.prep(MED); solidp = shapely.prepared.prep(D.buffer(.45))
for p in isl:                                                # planted islands
    r = math.sqrt(p.area / math.pi); c = p.centroid
    for k in range(int(p.area / 28) + 1):
        a, q = random.random() * 6.28, r * math.sqrt(random.random()) * .8; x, y = c.x + math.cos(a) * q, c.y + math.sin(a) * q
        if p.contains(Point(x, y)) and not len(BT.query(Point(x, y).buffer(1), 'intersects')): things.append((3 if k % 4 else 7, x, y, random.random(), 40 + random.random() * 40 if k % 4 else 100))
for e in act:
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
hardall = shapely.prepared.prep(unary_union([D, F1, F2, MED]).buffer(1.6)); AT = sorted({(i + a, j + b) for i, j in DO for a in (-1, 0, 1) for b in (-1, 0, 1)}); n = 0
while n < 35000 * T * T / 9000000 * len(AT):                  # as many for every square
    t = AT[n % len(AT)]; x, y = -XM + t[0] * T + random.uniform(0, T), -YM + t[1] * T + random.uniform(0, T); q = Point(x, y); n += 1
    if not AREA.contains(q) or hardall.contains(q) or len(BT.query(q.buffer(1.4), 'intersects')): continue
    things.append((random.choice([10, 10, 11, 12, 13, 13, 14, 15, 15, 16, 7, 17, 17]), x, y, random.random(), 70 + random.random() * 90))
# borders of plants: along the kerb of the middle strip and behind the footpath. 4 day lilies, 5 strap leaves, 6 yellow hedge
strips, walls = [], []
def along(l, s0, s1, o): n = max(1, int((s1 - s0) / 4)); return LineString([side(l, s0 + (s1 - s0) * i / n, o)[:2] for i in range(n + 1)])
bigm = shapely.prepared.prep(MED); allhard = shapely.prepared.prep(unary_union([D, F1, F2, MED]).buffer(.15)); keep = shapely.prepared.prep(D.buffer(.25))
for e in act:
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
for e in act:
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
    if len(l) < 3 or not all(edges[i].get('act') for i in l) or len({edges[i]['name'] for i in l} - {''}) < 1: continue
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
for n, l in deg.items():                                      # the map ends here: closed with a barrier
    if n.startswith('e') and '_' in n: e = edges[l[0]]; bars.append((l[0], max(e['l'].length - 3, e['l'].length / 2) if e['b'] == n else min(3, e['l'].length / 2)))
def barred(i, s): e = edges[i]; g = LineString([side(e['l'], s, -e['w'] / 2 - .4)[:2], side(e['l'], s, e['w'] / 2 + .4)[:2]]); return not any(k != i and not edges[k]['out'] and edges[k]['l'].distance(g) < edges[k]['w'] / 2 + .3 for k in et.query(g.buffer(12)))
for i, e in enumerate(edges):
    if e['out'] and e['ow'] and e['A'] in ring_ and e['l'].length > 24 and not any(b[0] == i for b in bars):
        s = next((s for s in (16, 21, 27, 34, 42) if s < e['l'].length - 6 and barred(i, s)), None)
        if s: bars.append((i, s))
bars = [b for b in bars if WHOLE.contains(edges[b[0]]['l'].interpolate(b[1]))]
for i, s in bars:
    e = edges[i]; w = e['w'] / 2; k = 0; o = -w + .6
    while o < w: x, y, a = side(e['l'], s, o); things.append((6, x, y, a, 0)); o += 1.25
wall = []
for i, s in bars: e = edges[i]; a, b = side(e['l'], s, -e['w'] / 2 - .4), side(e['l'], s, e['w'] / 2 + .4); wall.append([a[0], a[1], b[0], b[1]])

# ---------------------------------------------------------------- write the tiles
from corners import smooth                                  # round corners, round noses, footpaths round the bend; everything placed above stays where it is
keepd = {n: l for n, l in deg.items() if any(edges[i].get('act') for i in l)}
D, R, U, F1, F2, MED, main, strips = smooth(edges, npos, keepd, D, R, U, F1, F2, MED, main, zeb, things, strips, walls, B, AREA, FOOT, CLS)
VERGE = pg(VERGE.difference(unary_union([D, MED, F1, F2]))); GND = pg(AREA.difference(unary_union([D, MED, F1, F2, VERGE])))
KG = {0: (R, 10), 1: (U, 10), 2: (F1, 10), 3: (F2, 10), 4: (MED, 10), 5: (GND, 20), 6: (VERGE, 20), 7: (paint.get(7), 0), 9: (paint.get(9), 0)}
u = lambda v: int(round(v)) & 0xffff
def sf(l, bb): return shapely.intersection(l, box(*bb))
bnd = []
for p in polys(D):
    p = shapely.geometry.polygon.orient(p); bnd += [p.exterior] + list(p.interiors)
rim = AREA.boundary.buffer(.3); ub = U.buffer(.05); K0 = [LineString(b.coords).difference(rim) for b in bnd]; kerb, plain, earth = [], [], []
for b in K0:
    for l in lines(b.difference(ub).intersection(main)): kerb.append(l)
    for l in lines(b.difference(ub).difference(main)): plain.append(l)
    for l in lines(b.intersection(ub)): earth.append(l)
def merge(ls): m = shapely.line_merge(shapely.MultiLineString(ls), directed=True); return lines(m)
kerb, plain, earth = merge(kerb), merge(plain), merge(earth); pt = STRtree(plain); kt, eth, buf, tiles = STRtree(kerb), STRtree(earth), [], []; SW = strips + walls; st_ = STRtree([g for k, g in SW])
bt = collections.defaultdict(list); tt = collections.defaultdict(list)
cell = lambda x, y: (int((x + XM) // T), int((y + YM) // T))
for b in B: bt[cell(b[0].centroid.x, b[0].centroid.y)].append(b)
for q in things: tt[cell(q[1], q[2])].append(q)
FRESH = {}; stat = collections.Counter()
for ty in range(NY):
    row = [t for t in DO if t[1] == ty]
    if not row: continue
    ROW = pg(box(-XM, -YM + ty * T, XM, -YM + ty * T + T).intersection(AREA0))
    KR = {k: (None if g is None else (pg(shapely.intersection(pg(shapely.make_valid(g)), ROW)) if st else shapely.intersection(shapely.make_valid(g), ROW)), st) for k, (g, st) in KG.items()}      # one row of tiles first: much quicker
    for tx, _ in row:
        x0, y0 = -XM + tx * T, -YM + ty * T; bb = (x0, y0, x0 + T, y0 + T); ox, oy = x0 + T / 2, y0 + T / 2; buf = []; gs = []; TB = pg(shapely.intersection(box(*bb), AREA0))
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
                for l in lines(shapely.intersection(src[i], TB)):
                    l = l.segmentize(8); ls.append((kd, list(l.coords)))
        for i in sorted(st_.query(box(*bb), 'intersects')):
            for l in lines(shapely.intersection(SW[i][1], TB)):
                if l.length > 1.5: ls.append((SW[i][0], list(l.coords)))
        buf.append(len(ls))
        for kd, c in ls: buf += [kd, len(c)] + [u((v - o) * 100) for p in c for v, o in ((p[0], ox), (p[1], oy))]; stat['line%d' % kd] += len(c)
        bs = [b for b in bt[(tx, ty)] if AREA0.contains(b[0].centroid)]; buf.append(len(bs))
        for p, fl, sty, mk, nm in bs:
            c = list(shapely.geometry.polygon.orient(p).exterior.coords)[:-1]; buf += [len(c), 0, 0, fl, sty + 16 * mk] + [u((v - o) * 100) for q in c for v, o in ((q[0], ox), (q[1], oy))]; stat['bpts'] += len(c)
        th = [q for q in tt[(tx, ty)] if AREA0.contains(Point(q[1], q[2])) and q[0] != 6]; buf.append(len(th))
        for kd, x, y, a, b in th: buf += [kd, u((x - ox) * 100), u((y - oy) * 100), u(a % (2 * math.pi) * 10000), u(b)]
        FRESH[tx, ty] = buf
print(dict(stat), 'things', len(things))

# ---------------------------------------------------------------- the tiles that stay, the ground under the houses, the barriers, one list of names
names = sorted({e['name'] for e in edges} | set(OLD['names'] if OLD else []) | {''}); bar = collections.defaultdict(list); S16 = lambda v: v - 65536 if v > 32767 else v
for q in things:
    if q[0] == 6: bar[cell(q[1], q[2])].append(q)
def skip(b):                                                 # where the houses begin in a tile
    p = 1
    for _ in range(b[0]): p += 3 + 2 * b[p + 1] + 3 * b[p + 2]
    n = b[p]; p += 1
    for _ in range(n): p += 2 + 2 * b[p + 1]
    return p
out, tiles = [Hc.astype('<u2')], []; at = len(Hc)
for t in TILES:
    b = FRESH.get(t); nm = NM; ox, oy = -XM + t[0] * T + T / 2, -YM + t[1] * T + T / 2
    if b is None: a, n = OLD['tiles'][t[1] * NX + t[0]]; b = OB[a:a + n].tolist(); nm = OLD['names']
    p = skip(b); n = b[p]; p += 1
    for _ in range(n): c = b[p]; z = hgt([S16(v) / 100 + ox for v in b[p + 5:p + 5 + 2 * c:2]], [S16(v) / 100 + oy for v in b[p + 6:p + 5 + 2 * c:2]]); b[p + 1], b[p + 2] = u((z.min() - Z0) * 100), u((z.max() - Z0) * 100); p += 5 + 2 * c
    th = [b[p + 1 + 5 * i:p + 6 + 5 * i] for i in range(b[p])]; th = [q[:4] + [names.index(nm[q[4]])] if q[0] == 8 else q for q in th if q[0] != 6]; th += [[6, u((x - ox) * 100), u((y - oy) * 100), u(a % (2 * math.pi) * 10000), 0] for _, x, y, a, _ in bar.get(t, [])]
    b = b[:p] + [len(th)] + [v for q in th for v in q]; tiles.append([at, len(b)]); at += len(b); out.append(np.array(b, dtype='<u2'))
arr = np.concatenate(out)
ed, pos = take(WHOLE); by = collections.defaultdict(list)
for k, e in enumerate(ed): by[e['i']].append((e['s'], e['l'].length, k))
def same(i, s): s += edges[i]['s']; return next(((k, round(s - a, 1)) for a, n, k in by[edges[i]['i']] if a <= s <= a + n), None)      # the same place on the roads as they are written
ids = {n: i for i, n in enumerate(pos)}; rt = STRtree([e['l'] for e in edges if e['ring'] and e.get('act')] + [ol[k] for k, e in enumerate(OLD['edges'] if OLD else []) if e[8] >> 1] or [Point(1e6, 1e6)])
for e in ed: e['ring'] = int(bool(e['ow']) and len(rt.query(e['l'].interpolate(.5, normalized=True), 'dwithin', .6)) > 0)
zz = [z for z in (same(*q) for q in zeb) if z]
J = dict(v=2, id=ID, data='Overture Maps 2026-12-16.0', dem='Copernicus DEM GLO-30', origin=[LON0, LAT0], k=[round(KX, 1), KY], at=[round(CX, 2), round(CY, 2)], half=[XM, YM], tile=T, z0=Z0, h=dict(step=G, half=[HX, HY], n=[len(gx), len(gy)]), tiles=tiles, names=names, cls=CLS,
    nodes=[[round(v, 1) for v in pos[n]] for n in pos],
    edges=[[ids[e['a']], ids[e['b']], rank[e['c']], round(e['w'], 1), e['ow'], int(e['paved']), names.index(e['name']), e['lim'], e['out'] + 2 * e['ring'], [round(v, 1) for p in e['l'].simplify(.1).coords for v in p]] for e in ed],
    zebra=zz, wall=[[round(v, 1) for v in w] for w in wall], places=OLD['places'] if OLD else [])
if not PART: J['grid'] = [list(t) for t in TILES]; J['h'] = dict(step=G, n=T // G + 1)        # heights square by square
arr.tofile(f'{OUT}/{NAME}.bin'); s = json.dumps(J, ensure_ascii=False, separators=(',', ':')); open(f'{OUT}/{NAME}.json', 'w').write(s); print('bin MB', round(arr.nbytes / 1e6, 2), 'json KB', len(s) // 1024, 'barriers', len(bars), 'zebras', len(zz), 'z0', Z0)
pickle.dump(dict(PART=PART, at=[CX, CY], ed=[(e['i'], e['s'], e['l'].length, e['ring']) for e in ed], zz=zz, wall=wall, H=(H, gx + CX, gy + CY)), open(f'{OUT}/{NAME}.pkl', 'wb'))
