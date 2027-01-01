"""The parked cars of the Kigali drive: puts simple forms of the traffic (assets/models/traffic-*.glb) into street.bin in the place of car1 .. car5.
    python world_parked.py          run after world_street.py and vehicles_far.py. Needs numpy only"""
import json, math, os, struct, numpy as np
A = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../../amategeko/assets/'); F = A + 'world/street.bin'
FROM = {'car1': ('traffic-far-car', 'lod2'), 'car2': ('traffic-hatch', 'lod2'), 'car3': ('traffic-suv', 'lod2'), 'car4': ('traffic-pickup', 'lod2'), 'car5': ('traffic-wagon', 'lod2')}
D = {5120: 'i1', 5121: 'u1', 5122: '<i2', 5123: '<u2', 5125: '<u4', 5126: '<f4'}; WD = dict(SCALAR=1, VEC2=2, VEC3=3, VEC4=4)
FLAT = dict(dark=((.075, .08, .085), 9), black=((.075, .08, .085), 9), gloss=((.05, .055, .06), 1), pane=((.09, .12, .15), 1), glass=((.09, .12, .15), 1), tyre2=((.11, .11, .12), 0), alloy=((.62, .64, .66), 3), chrome=((.75, .77, .8), 3), steel=((.5, .52, .54), 3), bed=((.12, .12, .13), 9), head=((.88, .92, .95), 1), tail=((.55, .06, .06), 1), left=((.75, .42, .1), 1), right=((.75, .42, .1), 1), reverse=((.85, .87, .88), 1), plate_f=((.92, .92, .9), 0), plate_r=((.9, .76, .23), 0))
def read(name, node):
    b = open(A + 'models/%s.glb' % name, 'rb').read(); n = struct.unpack('<I', b[12:16])[0]; J = json.loads(b[20:20 + n]); B = b[28 + n:]
    def acc(i):
        a = J['accessors'][i]; v = J['bufferViews'][a['bufferView']]; t = np.dtype(D[a['componentType']]); w = WD[a['type']]; r = np.ndarray((a['count'], w), t, B, v.get('byteOffset', 0) + a.get('byteOffset', 0), (v.get('byteStride', t.itemsize * w), t.itemsize)).astype(float)
        return r / np.iinfo(t).max if a.get('normalized') else r
    P, N, C, M, I, k, wh, al = [], [], [], [], [], 0, [], []
    for o in J['nodes']:
        if o.get('name') != node: continue
        for p in J['meshes'][o['mesh']]['primitives']:
            m = J['materials'][p['material']]; a = p['attributes']; q = acc(a['POSITION'])[:, :3] * o.get('scale', [1, 1, 1]) + o.get('translation', [0, 0, 0]); paint = m['name'].startswith('paint'); c, mat = ((1, 1, 1), 1) if paint else FLAT.get(m['name'], (m['pbrMetallicRoughness']['baseColorFactor'][:3], 0))
            if m['name'] in ('tyre2', 'alloy'): wh.append(q); (al.append(q) if m['name'] == 'alloy' else 0); continue
            sh = np.clip(np.sqrt(acc(a['COLOR_0'])[:, :1]) if 'COLOR_0' in a else np.ones((len(q), 1)), .25, 1); P.append(q); N.append(acc(a['NORMAL'])[:, :3]); C.append(np.array([c]) * sh); M += [(mat, 1 if paint else 0)] * len(q); I.append(acc(p['indices']).astype(int).ravel() + k); k += len(q)
            if m['name'] not in FLAT and not paint: print(name, m['name'], c)
    P = np.concatenate(P); N = np.concatenate(N); C = np.concatenate(C); I = np.concatenate(I); P, N, C, M, I = wheels(P, N, C, M, I, wh, al); P[:, 0] += 2.2 - (P[:, 0].min() + P[:, 0].max()) / 2; P[:, 1] -= P[:, 1].min(); return P, N, C, M, I
def wheels(P, N, C, M, I, wh, al):
    """Round wheels of 12 corners in the place of those that lost their shape at the simplest level."""
    W = np.concatenate(al); g = min(P[:, 1].min(), min(q[:, 1].min() for q in wh)); mx = (W[:, 0].min() + W[:, 0].max()) / 2; P, N, C, I = [P], [N], [C], [I]; M = list(M); k = len(P[0])
    for fr in (0, 1):
        for sd in (-1, 1):
            w = W[((W[:, 0] > mx) == fr) & (W[:, 2] * sd > .3)]; x = (w[:, 0].min() + w[:, 0].max()) / 2; y = (w[:, 1].min() + w[:, 1].max()) / 2; r = max(.30, y - g); z = abs(w[:, 2]).max() * sd; a = np.arange(12) * math.pi / 6; ca, sa = np.cos(a), np.sin(a)
            t = I[0].reshape(-1, 3); q = P[0][t]; old = (np.hypot(q[..., 0] - x, q[..., 1] - y) < r + .035).all(1) & (q[..., 2] * sd > .3).all(1) & (np.array(M[:len(P[0])])[t[:, 0], 1] == 0); I[0] = t[~old].ravel(); print('  wheel', round(x, 2), round(y, 2), round(r, 2), 'old', old.sum())
            for rad, zz, nr, c, mat in ((r, z - .19 * sd, 1, .09, 0), (r, z, 1, .11, 0), (r, z, 0, .11, 0), (r * .66, z, 0, .11, 0), (r * .64, z + .004 * sd, 0, .55, 3), (.02, z - .03 * sd, 0, .32, 3)):
                P.append(np.c_[x + rad * ca, y + rad * sa, np.full(12, zz)]); N.append(np.c_[ca, sa, 0 * a] if nr else np.tile([[0, 0, sd]], (12, 1))); C.append(np.full((12, 3), c)); M += [(mat, 0)] * 12
            for lo, hi in ((0, 1), (2, 3), (4, 5)):
                for i in range(12): j = (i + 1) % 12; q = [lo * 12 + i, lo * 12 + j, hi * 12 + j, hi * 12 + i]; q = q if (sd > 0) else q[::-1]; I.append(np.array([q[0], q[1], q[2], q[0], q[2], q[3]]) + k)
            k += 72
    return np.concatenate(P), np.concatenate(N), np.concatenate(C), M, np.concatenate(I)
def main():
    b = open(F, 'rb').read(); n = struct.unpack('<I', b[:4])[0]; h = json.loads(b[4:4 + n]); o = 4 + n; tot = max(v[0] + v[1] for v in h.values()); V, I = b[o:o + tot * 16], np.frombuffer(b, '<u2', offset=o + tot * 16); H, vb, ib, nv, ni = {}, [], [], 0, 0
    for k, (a, c, d, e) in h.items():
        if k in FROM:
            P, N, C, M, ix = read(*FROM[k]); v = b''.join(struct.pack('<hhhBBbbbBBBBB', *[round(float(x) * 500) for x in p], m, q, *[max(-127, min(127, round(float(x) * 127))) for x in w], 0, *[round(float(x) * 255) for x in s], 0) for p, w, s, (m, q) in zip(P, N, C, M)); ix = ix.astype('<u2')
        else: v, ix = V[a * 16:(a + c) * 16], I[d:d + e]
        H[k] = [nv, len(v) // 16, ni, len(ix)]; nv += len(v) // 16; ni += len(ix); vb.append(v); ib.append(ix); print(k, len(ix) // 3, 'triangles')
    j = json.dumps(H, separators=(',', ':')).encode(); j += b' ' * (-len(j) % 4); open(F, 'wb').write(struct.pack('<I', len(j)) + j + b''.join(vb) + np.concatenate(ib).astype('<u2').tobytes()); print(os.path.getsize(F), 'bytes')
main()
