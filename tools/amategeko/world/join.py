"""One network for the whole app, after build.py has made every piece.  python join.py <net.pkl> <folder with the pieces> <out: amategeko/assets/world>
Writes net.json (every road once, from junction to junction, also where it runs from one piece into the next; barriers, zebra crossings, which pieces there are) and
land.bin (the far ground, one height every 80 m), and t/<piece>-<column>-<row>.bin: the near ground in blocks. Metres of the first map. Read by amategeko/atlas.js."""
import collections, glob, json, math, os, pickle, shutil, sys
import numpy as np, shapely, networkx as nx
from shapely.geometry import Point, box
from shapely.ops import substring
import network as NW
NET, SRC, OUT = sys.argv[1:4]; N = pickle.load(open(NET, 'rb')); E = N['E']; TOWN = [k if k != 'kigali' else 'kigali2' for k in N['R']]; NAMES = TOWN + [c[0] for c in N['chunks']]
S = {n: pickle.load(open(f'{SRC}/{n}.pkl', 'rb')) for n in NAMES}; J = {n: json.load(open(f'{SRC}/{n}.json')) for n in NAMES}
ids, pos, edges, by = {}, [], [], collections.defaultdict(list); names = sorted({E[p[0]]['name'] for p in N['PC']}); nix = {n: i for i, n in enumerate(names)}; rings = collections.defaultdict(list)
for s in S.values():
    for i, a, n, r in s['ed']:
        if r: rings[i].append((a, n))
def node(k, p):
    if k not in ids: ids[k] = len(pos); pos.append([round(p[0] * 10), round(p[1] * 10)])
    return ids[k]
for i, s0, s1, a, b in N['PC']:
    e = E[i]; l = e['l'] if s0 == 0 and s1 == e['l'].length else substring(e['l'], s0, s1); c = list(l.simplify(.08).coords); A, B = node(a, c[0]), node(b, c[-1]); P = [pos[A]] + [[round(x * 10), round(y * 10)] for x, y in c[1:-1]] + [pos[B]]
    Q = [P[0]] + [[p[0] - q[0], p[1] - q[1]] for q, p in zip(P, P[1:]) if p != q]; ring = int(any(a_ < s1 and a_ + n > s0 for a_, n in rings[i])); by[i].append((s0, s1, len(edges)))
    edges.append([A, B, NW.CLS.index(e['c']), round(e['w'], 1), e['ow'], int(e['paved']), nix[e['name']], e['lim'], int(not (a in N['ring'] and b in N['ring'])) + 2 * ring, [v for p in Q for v in p]])
zebra, wall = [], []
for n in NAMES:
    s = S[n]
    for k, z in s['zz']: i, a, _, _ = s['ed'][k]; zebra.append(next([q, round(a + z - s0, 1)] for s0, s1, q in by[i] if s0 <= a + z <= s1))
    wall += [[round(v + s['at'][k % 2], 1) for k, v in enumerate(w)] for w in s['wall']]
# ---------- the far ground: below every road and every piece of near ground, so that it never comes through
ST, M = 80, 40; B = N['zone'].buffer(1500).simplify(50); shapely.prepare(B); x0, y0, x1, y1 = (math.floor(v / ST / M) for v in B.bounds); land = NW.Land.__new__(NW.Land); land.__dict__.update(N['dem'])
gx, gy = np.arange(x0 * M, (x1 + 1) * M + 1), np.arange(y0 * M, (y1 + 1) * M + 1); XX, YY = np.meshgrid(gx * ST, gy * ST); F = land.at(XX.ravel(), YY.ravel()).reshape(XX.shape) - 1.0; raw = F.copy()
for it in range(6):
    worst = 0
    for n in NAMES:
        H, hx, hy = S[n]['H']; X, Y = np.meshgrid(hx, hy); ok = np.ones(H.shape, bool)
        if not S[n]['PART']: ok[:] = False; at = S[n]['at']; h = J[n]['half']; o = [(round((-h[1] + t[1] * 200 - (hy[0] - at[1])) / 4), round((-h[0] + t[0] * 200 - (hx[0] - at[0])) / 4)) for t in J[n]['grid']]; [ok.__setitem__((slice(j, j + 51), slice(i, i + 51)), True) for j, i in o]
        x, y, z = X[ok] / ST - gx[0], Y[ok] / ST - gy[0], H[ok]; i, j = np.floor(x).astype(int), np.floor(y).astype(int); u, v = x - i, y - j
        # the far ground is two triangles in each square (atlas3d): one corner too much makes it stand out, so the highest of both halves is compared
        f = np.where(u > v, F[j, i] * (1 - u) + F[j, i + 1] * (u - v) + F[j + 1, i + 1] * v, F[j, i] * (1 - v) + F[j + 1, i] * (v - u) + F[j + 1, i + 1] * u); d = np.maximum(0, f - z + .8); worst = max(worst, d.max())
        if d.max() > 0:
            dn = np.zeros(F.shape)
            for a, b in ((0, 0), (0, 1), (1, 0), (1, 1)): np.maximum.at(dn, (j + a, i + b), d)
            F -= dn
    print('far ground above the near ground', round(float(worst), 2), 'm')
    if worst <= .01: break
cells, Lb = [], []; low = math.floor(F.min())
for j in range(y0, y1 + 1):
    for i in range(x0, x1 + 1):
        if B.intersects(box(i * M * ST, j * M * ST, (i + 1) * M * ST, (j + 1) * M * ST)): cells.append([i, j]); a, b = (j - y0) * M, (i - x0) * M; Lb.append(np.round((F[a:a + M + 1, b:b + M + 1] - low) * 10).astype('<u2').ravel())
arr = np.concatenate(Lb); arr.tofile(f'{OUT}/land.bin'); print('far ground', len(cells), 'sheets', arr.nbytes // 1024, 'KB, lowered by at most', round(float((raw - F).max()), 1), 'm')
# ---------- the pieces, cut into blocks of about 1 to 2 km: the app fetches only what lies near the vehicle
# a block (16-bit numbers): [1 heights square by square | 0 one grid, number of squares, x and y of the grid before the corner in cm, its columns, its rows, 0, 0], for each square [column, row, where (high, low)], heights, squares
os.makedirs(f'{OUT}/t', exist_ok=True); ch, made = [], set()
for n in NAMES:
    j = J[n]; U = np.fromfile(f'{SRC}/{n}.bin', dtype='<u2'); hx, hy = j['half']; nx, ny = round(2 * hx / 200), round(2 * hy / 200); part = S[n]['PART']; B_ = 6 if part else 10; G = j['h']; by_ = collections.defaultdict(list); glob_ = [nix.get(t, 0) for t in j['names']]
    for k, t in enumerate([(i, r) for r in range(ny) for i in range(nx)] if part else j['grid']): by_[t[0] // B_, t[1] // B_].append((t[0], t[1], k))
    if part: gn, gm = G['n']; H_ = U[:gn * gm].reshape(gm, gn)
    blocks = []
    for (bx, by0), l in sorted(by_.items(), key=lambda q: (q[0][1], q[0][0])):
        tab, blobs, at = [], [], 0
        for i, r, k in l:
            o, m = j['tiles'][k]; b_ = U[o:o + m].copy(); p = 1                # names of the streets: the number in the list of the whole country
            for _ in range(b_[0]): p += 3 + int(b_[p + 1]) * 2 + int(b_[p + 2]) * 3
            c = b_[p]; p += 1
            for _ in range(c): p += 2 + int(b_[p + 1]) * 2
            c = b_[p]; p += 1
            for _ in range(c): p += 5 + int(b_[p]) * 2
            c = b_[p]; p += 1
            for _ in range(c):
                if b_[p] == 8: b_[p + 4] = glob_[b_[p + 4]]
                p += 5
            assert p == m, (n, i, r, p, m); tab += [i, r, at >> 16, at & 65535]; blobs.append(b_); at += m
        if part:
            x0_, y0_ = -hx + bx * B_ * 200, -hy + by0 * B_ * 200; w, h_ = (min(nx, (bx + 1) * B_) - bx * B_) * 200, (min(ny, (by0 + 1) * B_) - by0 * B_) * 200; a0, b0 = max(0, math.floor((x0_ - 8 + G['half'][0]) / 4)), max(0, math.floor((y0_ - 8 + G['half'][1]) / 4)); a1, b1 = min(gn, math.ceil((x0_ + w + 8 + G['half'][0]) / 4) + 1), min(gm, math.ceil((y0_ + h_ + 8 + G['half'][1]) / 4) + 1)
            head = [0, len(l), round((x0_ + G['half'][0] - a0 * 4) * 100), round((y0_ + G['half'][1] - b0 * 4) * 100), a1 - a0, b1 - b0, 0, 0]; hh = H_[b0:b1, a0:a1].ravel()
        else: head = [1, len(l), 0, 0, 51, 51, 0, 0]; hh = np.concatenate([U[k * 2601:(k + 1) * 2601] for _, _, k in l])
        out = np.concatenate([np.array(head + tab, dtype='<u2'), hh.astype('<u2')] + blobs); f = f'{n}-{bx}-{by0}.bin'; made.add(f); out.tofile(f'{OUT}/t/{f}'); blocks += [bx, by0, (out.nbytes + 512) // 1024]
    ch.append(dict(f=n, id=j['id'], at=j['at'], half=j['half'], z0=j['z0'], size=B_, blocks=blocks, **({} if part else {'grid': [v for t in j['grid'] for v in t]})))
old = sorted(set(os.listdir(f'{OUT}/t')) - made); print('blocks', len(made), 'no longer used, to be taken away by hand:', old)
q = dict(v=1, data='Overture Maps 2026-12-16.0', dem='Copernicus DEM GLO-30', origin=[NW.LON0, NW.LAT0], tile=200, z0=1358, land=dict(step=ST, n=M, low=low, cells=cells), pieces=ch, names=names, nodes=[v for p in pos for v in p], edges=edges, zebra=zebra, wall=wall)
s = json.dumps(q, ensure_ascii=False, separators=(',', ':')); open(f'{OUT}/net.json', 'w').write(s); print('net.json KB', len(s) // 1024, 'edges', len(edges), 'nodes', len(pos), 'names', len(names), 'zebras', len(zebra), 'barriers', len(wall), 'all pieces MB', round(sum(sum(c['blocks'][2::3]) for c in ch) / 1024, 1))
