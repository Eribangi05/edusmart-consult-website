"""One road network for every place of the app.  python network.py <folder of fetch.py wide> <out.pkl>
Reads the open map once for the whole country strip, joins the roads at their real junctions, chooses the main roads that link the towns, and works out the
height of every road along its length. build.py takes roads, closed ends and heights from here, so that two pieces of the map always agree at their border.
REAL (Overture Maps / OpenStreetMap): where roads run, how they meet, one way, bridges. Heights: Copernicus GLO-30, a 30 m grid of the surface, not a survey.
ESTIMATED: the profile between. Each road is the smoothest line that stays within the error of the height grid: see solve().
Metres of the first map: x east, y south, from 30.1 E 1.9548 S."""
import collections, functools, json, math, os, pickle, subprocess, sys
import numpy as np, pyarrow.parquet as pq, shapely, networkx as nx
from scipy import ndimage, sparse
from scipy.sparse.linalg import spsolve
from scipy.spatial import cKDTree
from shapely import wkb
from shapely.geometry import LineString, Point, box
from shapely.ops import substring, unary_union
from shapely.strtree import STRtree
LON0, LAT0 = 30.1, -1.9548; KX, KY = 111320 * math.cos(math.radians(LAT0)), 110574.0
CLS = ['trunk', 'primary', 'secondary', 'tertiary', 'residential', 'unclassified', 'living_street', 'service']
PRICE = dict(trunk=1, primary=1, secondary=1.15, tertiary=1.5, residential=3, unclassified=2.5, living_street=3, service=5)
APP = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../../amategeko')
LINKS = [('umujyi', 'shyorongi'), ('shyorongi', 'musanze'), ('umujyi', 'muhanga'), ('kicukiro', 'nyamata'), ('kigali', 'rwamagana'), ('rwamagana', 'kayonza')]
def flat(lon, lat):
    """Degrees to metres. A degree is a little shorter further south: each town outside Kigali was made with its own measure (up to 0.4 m at its edge), and keeps it; between the towns the difference fades away."""
    x, y = (np.asarray(lon) - LON0) * KX, -(np.asarray(lat) - LAT0) * KY; o = x.copy()
    for id, (cx, cy), (hx, hy), _ in parts():
        if id in ('kigali', 'umujyi', 'nyamirambo', 'kacyiru', 'kicukiro', 'kanombe'): continue
        d = np.maximum(0, np.maximum(abs(x - cx) - hx, abs(y - cy) - hy)); o += (x - cx) * (math.cos(math.radians(LAT0 - cy / KY)) / math.cos(math.radians(LAT0)) - 1) * np.clip(1 - d / 400, 0, 1)
    return o, y
def loc(g): return shapely.transform(g, lambda a: np.column_stack(flat(a[:, 0], a[:, 1])))
@functools.lru_cache(None)
def parts():
    s = "const R=require(process.argv[1]);console.log(JSON.stringify(R.LIST.map(q=>[q.id,q.at,q.half,q.id==='kigali'?[]:(q.spots||[]).map(s=>[s.at[0]-q.at[0],s.at[1]-q.at[1]])])))"
    return json.loads(subprocess.check_output(['node', '-e', s, APP + '/regions.js']))
def roads(src):
    raw, use = [], collections.Counter()
    for r in pq.read_table(f'{src}/segment.parquet').to_pylist():
        if r['subtype'] != 'road' or r['class'] not in CLS or r['subclass'] in ('parking_aisle', 'driveway'): continue
        raw.append((r, loc(wkb.loads(r['geometry']))))
        for c in r['connectors']: use[c['connector_id']] += 1
    E = []
    for r, g in raw:
        cs = sorted(r['connectors'], key=lambda c: c['at']); cut = [c for i, c in enumerate(cs) if i in (0, len(cs) - 1) or use[c['connector_id']] > 1]
        no = lambda d: any(a['access_type'] == 'denied' and (a['when'] or {}).get('heading') == d and not (a['when'] or {}).get('mode') for a in r['access_restrictions'] or [])
        back, fwd = no('backward'), no('forward'); lim = next((x['max_speed']['value'] for x in r['speed_limits'] or [] if x['max_speed']), 0); link = any('is_link' in x['values'] for x in r['road_flags'] or [])
        for a, b in zip(cut, cut[1:]):
            l = substring(g, a['at'], b['at'], normalized=True); ids = (a['connector_id'], b['connector_id'])
            if l.geom_type != 'LineString' or l.length < .01: continue
            if fwd and not back: l = LineString(l.coords[::-1]); ids = ids[::-1]
            br = any('is_bridge' in x['values'] and (x['between'] or [0, 1])[0] < b['at'] - 1e-9 and (x['between'] or [0, 1])[1] > a['at'] + 1e-9 for x in r['road_flags'] or [])
            E.append(dict(a=ids[0], b=ids[1], l=l, c=r['class'], ow=int(back or fwd), bridge=br, name=(r['names'] or {}).get('primary') or '', id=r['id'], lim=lim if lim >= 20 else 0, link=link, surf=sorted({x['value'] for x in r['road_surface'] or []})))
    return E
def graph(E):
    G = nx.MultiDiGraph()
    for i, e in enumerate(E):
        w = e['l'].length * PRICE[e['c']] * (1.6 if set(e['surf']) & {'unpaved', 'dirt', 'gravel'} else 1); G.add_edge(e['a'], e['b'], i=i, k=1, w=w)
        if not e['ow']: G.add_edge(e['b'], e['a'], i=i, k=-1, w=w)
    return G
def way(G, a, b): n = nx.dijkstra_path(G, a, b, weight='w'); return [(q['i'], q['k']) for u, v in zip(n, n[1:]) for q in [min(G[u][v].values(), key=lambda q: q['w'])]]
def line(E, w):
    P = []
    for i, k in w: c = list(E[i]['l'].coords)[::k]; P += c[1:] if P else c
    return LineString(P)

# ---------------------------------------------------------------- heights
class Land:
    """The height grid; raw as it is, soft with the noise of single trees and houses taken out."""
    def __init__(s, src):
        d = np.load(f'{src}/dem.npz'); s.t = d['t']; s.raw = d['z'].astype(float); s.soft = ndimage.gaussian_filter(s.raw, 1.5); gy, gx = np.gradient(s.soft, 30.8); s.slope = np.hypot(gx, gy)
    def at(s, x, y, A=None, order=3):
        lon, lat = np.asarray(x) / KX + LON0, -np.asarray(y) / KY + LAT0; t = s.t
        r, c = (lat - t[5]) / t[4] - .5, (lon - t[2]) / t[0] - .5; A = s.soft if A is None else A
        if not r.size: return np.zeros(r.shape)
        r0, c0 = max(0, int(r.min()) - 12), max(0, int(c.min()) - 12); return ndimage.map_coordinates(A[r0:int(r.max()) + 13, c0:int(c.max()) + 13], [r - r0, c - c0], order=order, mode='nearest')
TIGHT = [1 / 900, 1 / 800, 1 / 600, 1 / 400, 1 / 250, 1 / 250, 1 / 200, 1 / 150]     # change of slope in a metre that looks natural, by kind of road (our choice, no standard)
STEEP = [.08, .085, .10, .13, .24, .24, .24, .24]                                      # above this a slope must be well supported by the grid (our choice, no standard)
FLAT = .035                                                                            # a roundabout leans no more than this (our choice, no standard)
STEP = 12.0
def solve(E, use, land, fixed=None):
    """For every road i in use: points every 12 m with a height. Least squares: stay near the grid (its error grows with the steepness of the hillside, because a place
    12 m beside the road is already higher or lower), change slope gently, do not climb more than is usual unless the grid insists, roads side by side lie level."""
    idn, P, S = {}, [], {}
    def node(k, p):
        if k not in idn: idn[k] = len(P); P.append(p)
        return idn[k]
    for i in use:
        l = E[i]['l']; n = max(1, round(l.length / STEP)); a, b = node(E[i]['a'], l.coords[0]), node(E[i]['b'], l.coords[-1]); q = [a]
        for j in range(1, n): p = l.interpolate(j / n, normalized=True); q.append(len(P)); P.append((p.x, p.y))
        S[i] = np.array(q + [b])
    P = np.array(P); N = len(P); d = land.at(P[:, 0], P[:, 1]); sl = land.at(P[:, 0], P[:, 1], land.slope, 1); sig = 2.0 + 8 * sl; wd = np.zeros(N)
    R, C, V, B = [], [], [], []; n = 0
    def row(c, v, b): nonlocal n; c = np.atleast_2d(c); k = c.shape[0]; R.append(np.repeat(np.arange(n, n + k), c.shape[1])); C.append(c.ravel()); V.append(np.broadcast_to(v, c.shape).ravel()); B.append(np.broadcast_to(b, k)); n += k
    gi, gj, gl, gc = [], [], [], []; over = np.zeros(N, bool)
    for i in use:
        q, L = S[i], E[i]['l'].length; h = L / (len(q) - 1); c = CLS.index(E[i]['c']); np.add.at(wd, q[:-1], h / 2); np.add.at(wd, q[1:], h / 2)
        if E[i]['bridge']: over[q[1:-1]] = True                                        # the grid shows the river or the other road, not the bridge
        if len(q) > 2: row(np.column_stack([q[:-2], q[1:-1], q[2:]]), np.array([1, -2, 1]) / h / h / TIGHT[c] * math.sqrt(h / 30), 0)
        gi.append(q[:-1]); gj.append(q[1:]); gl.append(np.full(len(q) - 1, h)); gc.append(np.full(len(q) - 1, STEEP[c]))
    gi, gj, gl, gc = map(np.concatenate, (gi, gj, gl, gc)); w = np.where(over, .02, 1) * np.sqrt(np.maximum(wd, 4) / 30) / sig; row(np.arange(N)[:, None], w[:, None], d * w)
    # straight on over a junction: the two arms that line up best
    arms = collections.defaultdict(list)
    for i in use: arms[E[i]['a']].append((i, 1)); arms[E[i]['b']].append((i, -1))
    for k, l in arms.items():
        m = idn[k]; D = []
        for i, s in l: q = S[i][::s]; v = P[q[1]] - P[m]; r = np.hypot(*v); D.append((i, q[1], v / max(r, 1e-6), max(r, 1)))
        done = set()
        for cos, a, b in sorted((float(D[a][2] @ D[b][2]), a, b) for a in range(len(D)) for b in range(a)):
            if cos > -.8 or a in done or b in done: continue
            done |= {a, b}; c = max(CLS.index(E[D[a][0]]['c']), CLS.index(E[D[b][0]]['c'])); h1, h2 = D[a][3], D[b][3]; h = (h1 + h2) / 2; row([[D[a][1], m, D[b][1]]], np.array([[1 / h1, -1 / h1 - 1 / h2, 1 / h2]]) / h / TIGHT[c] * math.sqrt(h / 30), 0)
    # roads side by side (two carriageways, ramps): level across
    T = STRtree(shapely.points(P)); a, b = T.query(shapely.points(P), 'dwithin', 17.0); k = a < b; a, b = a[k], b[k]; r = np.hypot(*(P[a] - P[b]).T); k = r > .5; a, b, r = a[k], b[k], r[k]; ok = ~(over[a] ^ over[b]); a, b, r = a[ok], b[ok], r[ok]
    v = 1 / (.15 + .05 * r) * .35; row(np.column_stack([a, b]), np.column_stack([v, -v]), 0)
    if fixed is not None:
        f = fixed(P); k = np.flatnonzero(~np.isnan(f)); row(k[:, None], 1 / .05, f[k] / .05)
    A = sparse.csr_matrix((np.concatenate(V), (np.concatenate(R), np.concatenate(C))), (n, N)); b_ = np.concatenate(B).astype(float); M, rhs = (A.T @ A).tocsc(), A.T @ b_; z = spsolve(M, rhs)
    # roundabouts: one even surface that leans no more than FLAT. The grid is too coarse for a ring of 20 to 90 m and leans with the roofs and trees round it
    k = [i for i in use if E[i]['ow']]; L = [E[i]['l'] for i in k]; T = STRtree(L); held_ = set(np.flatnonzero(~np.isnan(fixed(P))).tolist()) if fixed is not None else set(); nr, r_, g_ = 0, [], []
    for f in shapely.polygonize(L).geoms:
        o_ = 4 * math.pi * f.area / f.length ** 2
        if not 120 < f.area < 9000 or o_ < (.8 if f.area < 1300 else .9): continue      # a ring, not a block of houses or the island of a fork
        q = sorted({int(x) for j in T.query(f.exterior.buffer(.3), 'contains') for x in S[k[j]]}); X = P[q] - P[q].mean(0)
        if len(q) < 4 or held_ & set(q): continue
        c = np.linalg.lstsq(np.column_stack([X, np.ones(len(q))]), z[q], rcond=None)[0]; lean = math.hypot(c[0], c[1])
        if lean < FLAT: continue
        nr += 1; print('  made even', np.round(P[q].mean(0)).tolist(), 'area', round(f.area), 'round', round(o_, 2), 'leaned %', round(lean * 100, 1), sorted({E[k[j]]['name'] or E[k[j]]['c'] for j in T.query(f.exterior.buffer(.3), 'contains')})[:2]); r_ += q; g_ += list(c[2] + X @ c[:2] * min(1, FLAT / max(lean, 1e-9)))
    if r_: row(np.array(r_)[:, None], 1 / .05, np.array(g_) / .05); A = sparse.csr_matrix((np.concatenate(V), (np.concatenate(R), np.concatenate(C))), (n, N)); b_ = np.concatenate(B).astype(float); M, rhs = (A.T @ A).tocsc(), A.T @ b_; z = spsolve(M, rhs); print('roundabouts made even', nr)
    for it in range(7):
        g = (z[gj] - z[gi]) / gl; ex = np.abs(g) - gc; k = np.flatnonzero(ex > -.002); ww = np.sqrt(gl[k] / 30) / gl[k] / (.011 if it else .03)
        Q = sparse.csr_matrix((np.concatenate([-ww, ww]), (np.tile(np.arange(len(k)), 2), np.concatenate([gi[k], gj[k]]))), (len(k), N)); z = spsolve(M + Q.T @ Q, rhs + Q.T @ (np.sign(g[k]) * gc[k] * gl[k] * ww))
    return {i: z[S[i]] for i in use}, dict(far={c: (round(float(np.abs(q).max()), 1), round(float(np.percentile(np.abs(q), 99)), 1)) for k, c in enumerate(CLS) for q in [np.concatenate([(z - d)[S[i]] for i in use if CLS.index(E[i]['c']) == k] or [np.zeros(1)])]}, rms=float(np.sqrt(np.mean(((z - d) / sig)[~over] ** 2))), off=float(np.percentile(np.abs(z - d)[~over], 95)), points=N)
def over(E, use):
    """Places where two roads cross without meeting: [(upper, lower, x, y)]"""
    L = [E[i]['l'] for i in use]; a, b = STRtree(L).query(L, 'crosses'); o = []
    for p, q in zip(a, b):
        i, j = use[p], use[q]
        if p < q and not {E[i]['a'], E[i]['b']} & {E[j]['a'], E[j]['b']}: c = E[i]['l'].intersection(E[j]['l']).centroid; o.append((i, j, c.x, c.y) if E[i]['bridge'] else (j, i, c.x, c.y))
    return o
def pieces(E, use, zone):
    """The roads inside the zone. Where the zone ends the road ends. Nodes: the real junctions, and e<road>_<metres> where a road is cut."""
    o = []
    for i in use:
        e = E[i]; l = e['l']
        for q in ([l] if zone.contains(l) else [g for g in getattr(l.intersection(zone), 'geoms', [l.intersection(zone)]) if g.geom_type == 'LineString' and g.length > .05]):
            s = sorted((l.project(Point(q.coords[0])), l.project(Point(q.coords[-1])))); s = (0 if s[0] < .02 else s[0], l.length if s[1] > l.length - .02 else s[1]); o.append((i, *s, e['a'] if s[0] == 0 else f'e{i}_{s[0]:.1f}', e['b'] if s[1] == l.length else f'e{i}_{s[1]:.1f}'))
    return o
KIND = dict(kigali='', umujyi='', nyamirambo='', kacyiru='', kicukiro='', kanombe='', shyorongi='rural')      # '' = Kigali: a small road the map knows nothing of is paved there; elsewhere it is earth
def width(c, ow, link, paved):
    """ESTIMATED, metres from kerb to kerb. The map has no widths for Rwanda."""
    if link: return 5.0
    if c in ('trunk', 'primary'): return 7.4 if ow else 11
    if c == 'secondary': return 7.0 if ow else 8.0
    if c == 'tertiary': return 5.5 if ow else 7.4
    if c == 'service': return 4.2 if ow else 5.0
    return 4.8 if ow else (6.4 if paved else 5.6)
def say(E, use, R):
    """Surface and width of every road: by the town it touches, so that it is the same road on both sides of a border."""
    T = STRtree(list(R.values())); K = list(R)
    for i in use:
        e = E[i]; h = sorted(int(k) for k in T.query(e['l'], 'intersects')); away = KIND.get(K[h[0]], 'town') if h else 'rural'; f = set(e['surf'])
        e['paved'] = not f & {'unpaved', 'dirt', 'gravel'} if f - {'unknown'} else not away or e['c'] not in ('residential', 'unclassified', 'living_street', 'service'); e['w'] = width(e['c'], e['ow'], e['link'], e['paved'])
def rounds(E, use):
    """Roundabouts the map leaves two-way: traffic keeps to the right, so everybody goes round against the clock."""
    ends = collections.Counter(x for i in use for x in (E[i]['a'], E[i]['b'])); k = 0; T = STRtree([E[i]['l'] for i in use])
    for f in shapely.polygonize([E[i]['l'] for i in use]).geoms:
        if not 90 < f.area < 7000 or 4 * math.pi * f.area / f.length ** 2 < .8: continue
        rim = f.exterior.buffer(.3); q = [E[use[j]] for j in T.query(rim, 'contains')]
        if len(q) < 2 or any(e['c'] == 'service' for e in q) or all(e['ow'] for e in q) or sum(ends[x] > 2 for x in {x for e in q for x in (e['a'], e['b'])}) < 3: continue
        c = f.centroid; k += 1
        for e in q:
            a, b = e['l'].coords[0], e['l'].coords[1]
            if (a[0] - c.x) * (b[1] - c.y) - (a[1] - c.y) * (b[0] - c.x) > 0: e['l'] = LineString(e['l'].coords[::-1]); e['a'], e['b'] = e['b'], e['a']
            e['ow'] = 1; e['w'] = 8 if e['c'] in CLS[:3] else 6
    print('roundabouts made one-way', k)
def curves(E, use, U):
    """Between two towns the map gives a bend as a few straight pieces. A curve through the same points (Catmull-Rom, centripetal): it passes every point of the map and
    leaves the straight line between two of them by less than 1.5 m, else less rounding is taken. Inside the towns the lines stay as they are."""
    ends = collections.defaultdict(list); shapely.prepare(U); worst = 0; n = 0
    for i in use: c = E[i]['l'].coords; ends[E[i]['a']].append((i, c[0], c[1])); ends[E[i]['b']].append((i, c[-1], c[-2]))
    def ghost(i, k, p, q):                                   # the road that goes straight on behind the junction
        b, o = -.8, None; d = math.hypot(q[0] - p[0], q[1] - p[1])
        for j, _, r in ends[k]:
            if j == i: continue
            m = math.hypot(r[0] - p[0], r[1] - p[1]); c = ((q[0] - p[0]) * (r[0] - p[0]) + (q[1] - p[1]) * (r[1] - p[1])) / max(d * m, 1e-9)
            if c < b: b, o = c, r
        return o or (2 * p[0] - q[0], 2 * p[1] - q[1])
    for i in use:
        e = E[i]; c = list(e['l'].coords)
        if e['c'] not in CLS[:6] or len(c) < 2 or e['l'].length < 8: continue
        P = np.array([ghost(i, e['a'], c[0], c[1])] + c + [ghost(i, e['b'], c[-1], c[-2])]); o = [tuple(P[1])]; hit = False
        for j in range(1, len(P) - 2):
            p0, p1, p2, p3 = P[j - 1:j + 3]; d = np.hypot(*(p2 - p1)); m = max(1, int(d / 5))
            if m < 2 or U.intersects(LineString([p1, p2])): o.append(tuple(p2)); continue
            d0, d2 = max(np.hypot(*(p1 - p0)), 1e-3), max(np.hypot(*(p3 - p2)), 1e-3); a, b, g = d0 ** .5, d ** .5, d2 ** .5
            t1 = ((p1 - p0) / a - (p2 - p0) / (a + b) + (p2 - p1) / b) * b; t2 = ((p2 - p1) / b - (p3 - p1) / (b + g) + (p3 - p2) / g) * b; u = np.arange(1, m)[:, None] / m
            q = (2 * u ** 3 - 3 * u ** 2 + 1) * p1 + (u ** 3 - 2 * u ** 2 + u) * t1 + (3 * u ** 2 - 2 * u ** 3) * p2 + (u ** 3 - u ** 2) * t2; s = p1 + (p2 - p1) * u; off = np.hypot(*(q - s).T).max(); f = min(1, 1.5 / max(off, 1e-9)); q = s + (q - s) * f
            worst = max(worst, off * f); o += [tuple(v) for v in q] + [tuple(p2)]; hit = True
        if hit: l = LineString(o); e['l'] = l if l.is_simple or not e['l'].is_simple else e['l']; n += 1
    print('roads between the towns with round bends', n, 'furthest from the map line', round(worst, 2), 'm')
def strips(E, ways, U, R):
    """The land beside the roads between two towns: whole squares of 200 m, in chunks of about 8 km of road."""
    got, out = set(), []
    for k in LINKS:
        l = line(E, ways[k]); g = unary_union([E[i]['l'] for w in (ways[k], ways[k[::-1]]) for i, _ in w]).difference(U); C = collections.defaultdict(set)
        if g.is_empty: continue
        z = g.buffer(NEAR); shapely.prepare(z); x0, y0, x1, y1 = (int(math.floor(v / T_)) for v in z.bounds)
        for i in range(x0, x1 + 1):
            for j in range(y0, y1 + 1):
                b = box(i * T_, j * T_, i * T_ + T_, j * T_ + T_)
                if (i, j) in got or not z.intersects(b) or b.difference(U).area < 50: continue
                got.add((i, j)); C[l.project(b.centroid)].add((i, j))
        s = sorted(C); n = max(1, round((s[-1] - s[0]) / 8000)); L = (s[-1] - s[0] + 1) / n
        for m in range(n): q = sorted(t for v in s if m * L <= v - s[0] < (m + 1) * L for t in C[v]); out.append((f'{k[0][:3]}-{k[1][:3]}-{m + 1}', k, q))
    return out
T_, NEAR = 200, 70
def main(src, out):
    E, land = roads(src), Land(src); G = graph(E); core = max(nx.strongly_connected_components(G), key=len); Q = parts(); R = {q[0]: box(q[1][0] - q[2][0], q[1][1] - q[2][1], q[1][0] + q[2][0], q[1][1] + q[2][1]) for q in Q}; U = unary_union(list(R.values()))
    big = [i for i, e in enumerate(E) if e['c'] in CLS[:3] and e['a'] in core and e['b'] in core]; T = STRtree([E[i]['l'] for i in big]); near = lambda p: E[big[T.nearest(Point(p))]]['a']
    at = {q[0]: near((q[1][0] + q[3][0][0], q[1][1] + q[3][0][1]) if q[3] else q[1]) for q in Q}; ways = {}
    for a, b in LINKS: ways[a, b], ways[b, a] = way(G, at[a], at[b]), way(G, at[b], at[a])
    chunks = strips(E, ways, U, R); print('pieces of road between towns', len(chunks), 'squares', sum(len(c[2]) for c in chunks), {c[0]: len(c[2]) for c in chunks})
    zone = unary_union([U] + [box(i * T_, j * T_, i * T_ + T_, j * T_ + T_) for c in chunks for i, j in c[2]]); shapely.prepare(zone)
    use = sorted({int(i) for i in STRtree([e['l'] for e in E]).query(zone.buffer(90), 'intersects')}); say(E, use, R); rounds(E, use); curves(E, use, U); X = over(E, use); print('one road over another', [(E[i]['name'] or E[i]['c'], E[j]['name'] or E[j]['c'], round(x), round(y)) for i, j, x, y in X])
    for i, j, x, y in X: E[i]['bridge'] = E[j]['bridge'] = False
    held = json.load(open(src + '/held.json')) if os.path.exists(src + '/held.json') else []     # places with a model of their own on the first map: [x, y, height]
    HT = np.array(held) if held else None
    def fixed(P):
        f = np.full(len(P), np.nan)
        if HT is not None: d, k = cKDTree(HT[:, :2]).query(P, distance_upper_bound=4); ok = np.isfinite(d); f[ok] = HT[k[ok], 2]
        return f
    z, rep = solve(E, use, land, fixed); print('roads', len(use), 'km', round(sum(E[i]['l'].length for i in use) / 1000), rep)
    PC = pieces(E, use, zone); H = nx.DiGraph()
    for i, s0, s1, a, b in PC:
        H.add_edge(a, b)
        if not E[i]['ow']: H.add_edge(b, a)
    whole = max(nx.weakly_connected_components(H), key=len); ring = max(nx.strongly_connected_components(H), key=len); km = lambda f: round(sum(s1 - s0 for i, s0, s1, a, b in PC if f(a, b)) / 1000, 1)
    print('inside km', km(lambda a, b: 1), 'hangs together', km(lambda a, b: a in whole), 'can be driven both there and back', km(lambda a, b: a in ring and b in ring), 'loose pieces', nx.number_weakly_connected_components(H) - 1)
    for c in CLS:
        g = np.concatenate([np.abs(np.diff(z[i])) / (E[i]['l'].length / (len(z[i]) - 1)) for i in use if E[i]['c'] == c]); print(c.ljust(14), 'km', round(sum(E[i]['l'].length for i in use if E[i]['c'] == c) / 1000), 'slope % half below', round(np.percentile(g, 50) * 100, 1), '95 of 100 below', round(np.percentile(g, 95) * 100, 1), 'steepest', round(g.max() * 100, 1))
    pickle.dump(dict(E=E, use=use, z=z, ways=ways, chunks=chunks, R=R, at=at, PC=[p for p in PC if p[3] in whole], ring=ring, over=X, zone=zone, held=HT, dem={k: getattr(land, k) for k in ('t', 'raw', 'soft', 'slope')}), open(out, 'wb'))
if __name__ == '__main__': main(*sys.argv[1:3])
