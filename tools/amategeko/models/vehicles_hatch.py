"""A small five-door hatchback to drive in Kigali: own design, no badge, no maker's name. 3.95 x 1.70 x 1.50 m, wheelbase 2.51.
    python vehicles_hatch.py [nobake]      writes hatch.glb and hatch-ao.webp        python vehicles_hatch.py look     pictures for checking
Same axes, node names and materials as car.glb. The body is a distance field (see vehicles_traffic.py) that is meshed finely, reduced and cut.
The builder in this file (body, glass, lamps, doors, cabin, wheels) also serves vehicles_pickup.py."""
import os
SCRATCH = os.environ.get('HATCH_WORK', '/tmp/work/hatch/w'); os.environ.setdefault('CARS_WORK', SCRATCH)
from vehicles_lib import *
import vehicles_lib as VL
import vehicles_traffic as VT
from vehicles_traffic import Field, Body, smax, smin, clip, outline
from vehicles_car import fr, on, HL, RL, face_to, face_dir, flipg, Sub, zr, dens, sst
import sys, pickle
os.makedirs(SCRATCH, exist_ok=True)
_bary = VL.bary
def bary(p, a, b, c): w = _bary(p, a, b, c); return w / max(w.sum(), 1e-9)         # clipped weights of a sliver must still add up to one
VL.bary = bary
_tube, _cyl = VL.tube, VL.cyl
def tube(path, r, seg=8, mat='black', closed=False, caps=True, angle=60, sect=None, up=None): return _tube(path, r, seg, mat, closed, caps, 80 if sect is None and seg <= 6 else angle, sect, up)   # thin rods with few sides are shaded round
def cyl(a, b, r, r2=None, seg=12, mat='black', bevel=0, angle=38): return _cyl(a, b, r, r2, seg, mat, bevel, 62 if seg <= 9 else angle)
for k, v in dict(tint=dict(kind='glass', color=(.020, .028, .030), rough=.02, alpha=.62), clad=dict(kind='lit', color=(.034, .036, .038), rough=.62), bed=dict(kind='lit', color=(.36, .37, .385), rough=.22, metal=.85),
                 tail2=dict(kind='lamp', lamp='tail', color=(.80, .05, .035), rough=.22), redlens=dict(kind='lit', color=(.20, .006, .008), rough=.12), seal=dict(kind='lit', color=(.012, .012, .013), rough=.7),
                 alloy=dict(kind='lit', color=(.50, .515, .53), rough=.32, metal=.75), alloy2=dict(kind='lit', color=(.10, .105, .11), rough=.35, metal=.6), liner=dict(kind='lit', color=(.030, .031, .033), rough=.8),
                 seat=dict(kind='lit', color=(.085, .088, .095), rough=.95), seat2=dict(kind='lit', color=(.17, .175, .185), rough=.95), roofin=dict(kind='lit', color=(.36, .355, .34), rough=.95)).items(): MATS[k] = v
MATS['paint2'].pop('map', None); MATS['paint']['color'] = MATS['paint2']['color'] = (.80, .81, .82)

# ---------------------------------------------------------------- the skin
def body_field(q):
    sym = lambda P: Field(np.array([(x, y) for x, y in rpoly(P, .1, 7)] + [(x, -y) for x, y in rpoly(P, .1, 7)[::-1]]))
    lo, gr = (Field(rpoly(q[k], .05, 7)) for k in ('side', 'sideg')); pl, pg = sym(q['plan']), sym(q['plang']); zb = q['belt']; arch = q['AR']; scu = q.get('sculpt')
    def f(P):
        out = []
        for X in np.array_split(P, max(1, len(P) // 200000)):
            x, y, z = X[:, 0], np.abs(X[:, 1]), X[:, 2]; m = sst(q['wb'] * .35, q['wb'] * .72, x); kf, kr = q['warp']; y2 = y * y
            d = np.minimum(np.hypot(x, z - q['R']), np.hypot(x - q['wb'], z - q['R'])); fl = q['flare'] * sst(arch + .20, arch + .01, d); da = db = 0
            if scu: da, db = scu(x, y, z)
            a = lo(x + y2 * (kf * m - kr * (1 - m)), z + q.get('bow', .055) * y2) + da; b = pl(x, y) + q['tuck'](x, z) - fl + db; low = smax(a, b, q['r1'](x) if callable(q['r1']) else q['r1'])
            t = np.clip(z - zb, 0, None); c = gr(x + y2 * (kf * 1.35 * m - kr * (1 - m)), z + q['crown'] * y2); e = pg(x, y) + q['lean'] * t + .16 * t * t; out.append(smin(low, smax(c, e, q['r2']), q['r3']))
        return np.concatenate(out)
    return f

class Skin(Body):
    """The body in the exact outer measures; low(n) gives the reduced half that is cut."""
    def __init__(s, q, h=.0145):
        P = np.array([p[:2] for p in q['side'] + q['sideg']]); x0, x1 = P[:, 0].min() - .06, P[:, 0].max() + .06; super().__init__(body_field(q), (x0, 0, .10), (x1, q['W'] / 2 + .08, q['H'] + .08), h)
        lo, hi = s.A.min(0), s.A.max(0); print('raw body', lo.round(3), hi.round(3)); a, b = q['ends']; k = V3((b - a) / (hi[0] - lo[0]), q['W'] / 2 / hi[1], 0); A = s.A.copy(); A[:, 0] = a + (A[:, 0] - lo[0]) * k[0]; A[:, 1] *= k[1]; z = A[:, 2]; A[:, 2] = np.where(z > .5, .5 + (z - .5) * (q['H'] - .5) / (hi[2] - .5), z); s.A = A
        s.AN = vnormals(A, s.T); m = np.abs(A[:, 1]) < 1e-6; s.AN[m, 1] = 0; s.AN = unit(s.AN); s.tree = BVHTree.FromPolygons(s.A.tolist(), s.T.tolist())

def quick(q, sh, n=7000):
    """Clay picture of the bare skin on its wheels."""
    sh.low(n); g = sh.geo('paint'); w = VT.wheel_(q['R'], q['tw'], q['rim'], 0, 5); o = both(g)
    for x in (0, q['wb']): o += place_wheel(w, x, q['track'] / 2, q['R'], 'b') + place_wheel(w, x, -q['track'] / 2, q['R'], 'b')
    MATS['paint']['map'] = None; pics({k: v for k, v in gather(o).items()}, None, q, 'clay')

VIEWS = dict(front=((.80, .62), 1.30, 50), rear=((-.80, .62), 1.40, 50), side=((.0, 1.), 1.0, 52), nose=((1., .0), 1.0, 52), tail=((-1., .0), 1.1, 52), right=((.70, -.72), 1.7, 50), high=((.62, .62), 3.4, 50), rhigh=((-.70, .55), 3.6, 50))
def pics(gr, sd, q, tag, views=('front', 'rear', 'side', 'nose'), paint=(.45, .47, .50), res=(800, 480), n=16, close=None, sun=(.45, .60, 1.)):
    s = reset(); to_scene(gr, sd, paint); world(1., 3.6, sun); a, b = q['ends']; m = (a + b) / 2; r = q['L'] * 1.5; fs = []
    for v in views:
        p = f'{SCRATCH}/{q["name"]}-{tag}-{v}.png'
        if v in VIEWS: (u, w), h, l = VIEWS[v]; shoot(p, (m + u * r, w * r, h), (m, 0, q['H'] * .47), l, res, n)
        else: e, t, l = close[v]; shoot(p, e, t, l, res, n)
        fs.append(p)
    sheet(fs, f'{SCRATCH}/{q["name"]}-{tag}.png', 2 if len(fs) > 1 else 1)

# ---------------------------------------------------------------- parts that both vehicles use
FR = {'s': SIDE, 'f': FRONT, 'r': REAR, 't': TOP}
def lay(sh, pts, off=0., n=1, vec=None):
    """A smooth line through points on the skin, lifted by off along the normal (or moved by vec)."""
    P = [sh.at(*p[:3]) for p in pts]; P = [(a + b * off + (0 if vec is None else np.array(vec))) for a, b in P if a is not None]; return spline(P, n) if n > 1 else P
def ribbon(sh, pts, w, mat, lift=.0015, n=5):
    """Flat narrow band on the skin."""
    P = [sh.at(*p[:3]) for p in pts]; C = spline([a for a, b in P], n); N = unit(spline([b for a, b in P], n)); T = unit(np.gradient(C, axis=0)); S = unit(np.cross(N, T)) * w / 2; m = len(C)
    return Geo(np.vstack([C - S + N * lift, C + S + N * lift]), [(i, i + 1, m + i + 1, m + i) for i in range(m - 1)], mat, 180)
def outward(g, N): return flipg(g) if (g.N.mean((0, 1)) @ np.array(N, float)) < 0 else g

def deci(g, ratio):
    """Fewer triangles for what is hardly seen."""
    V, F, N = weld(g); me = bpy.data.meshes.new('d'); me.from_pydata(V.tolist(), [], F.tolist()); ob = bpy.data.objects.new('d', me); bpy.context.scene.collection.objects.link(ob); m = ob.modifiers.new('d', 'DECIMATE'); m.ratio = ratio
    e = ob.evaluated_get(bpy.context.evaluated_depsgraph_get()); w = e.to_mesh(); w.calc_loop_triangles(); V = np.array([v.co[:] for v in w.vertices]); F = np.array([t.vertices[:] for t in w.loop_triangles]); e.to_mesh_clear(); bpy.data.objects.remove(ob); return Geo(V, F, g.mat, 180)

def write(path, groups, shade, pivots):
    """The file form of write_glb (same nodes, extras, byte normals and colours), without pictures' corners or shade where the material has none."""
    bufs = []; views = []; acc = []; mats = []; mi = {}; nodes = []; meshes = []; off = 0; tris = {}
    def put(a, target, ct, ty, norm=False, mm=False):
        nonlocal off
        b = a.tobytes(); pd = (-len(b)) % 4; views.append(dict(buffer=0, byteOffset=off, byteLength=len(b), target=target, **({'byteStride': a.strides[0]} if target == 34962 else {}))); bufs.append(b + b'\0' * pd); off += len(b) + pd
        d = dict(bufferView=len(views) - 1, componentType=ct, count=len(a) if ty != 'SCALAR' else a.size, type=ty, **({'normalized': True} if norm else {}))
        if mm: d['min'] = a.min(0).tolist(); d['max'] = a.max(0).tolist()
        acc.append(d); return len(acc) - 1
    for n in dict.fromkeys(k[0] for k in groups):
        prims = []; pv = np.array(pivots.get(n, (0, 0, 0)), float); tc = 0
        for (nn, m), (P, N, U) in groups.items():
            if nn != n: continue
            q = MATS[m]; ku = bool(q.get('map')) or q['kind'] == 'mirror'; kc = q['kind'] in ('paint', 'lit'); pos = ((P - pv) @ GL.T).astype('<f4'); no = np.zeros((len(P), 4), 'i1'); no[:, :3] = np.round(unit(N @ GL.T) * 127); uv = np.round(np.stack([U[:, 0], 1 - U[:, 1]], 1).clip(0, 1) * 65535).astype('<u2'); col = np.full((len(P), 4), 255, 'u1'); col[:, :3] = np.round(np.clip(shade[(nn, m)], 0, 1) * 255)[:, None]
            key = np.concatenate([np.round(pos * 5000).astype('<i4').view('u1').reshape(len(P), -1), np.round(unit(N @ GL.T) * 11).astype('i1').view('u1')] + ([uv.view('u1').reshape(len(P), -1)] if ku else []), 1); kv = np.ascontiguousarray(key).view(np.dtype((np.void, key.shape[1]))).reshape(-1); _, idx, inv = np.unique(kv, return_index=True, return_inverse=True); tri = inv.reshape(-1, 3); tri = tri[(tri[:, 0] != tri[:, 1]) & (tri[:, 1] != tri[:, 2]) & (tri[:, 0] != tri[:, 2])]; tc += len(tri)
            if m not in mi:
                ex = {'kind': q['kind'], 'rough': q['rough'], 'metal': q.get('metal', 0), **{z: q[z] for z in ('map', 'lamp') if q.get(z)}}; d = dict(name=m, extras=ex, pbrMetallicRoughness=dict(baseColorFactor=list(map(float, q['color'])) + [q.get('alpha', 1)], roughnessFactor=q['rough'], metallicFactor=q.get('metal', 0)))
                if q.get('alpha', 1) < 1: d['alphaMode'] = 'BLEND'
                mi[m] = len(mats); mats.append(d)
            at = dict(POSITION=put(pos[idx], 34962, 5126, 'VEC3', mm=True), NORMAL=put(no[idx], 34962, 5120, 'VEC3', True))
            if ku: at['TEXCOORD_0'] = put(uv[idx], 34962, 5123, 'VEC2', True)
            if kc: at['COLOR_0'] = put(col[idx], 34962, 5121, 'VEC4', True)
            prims.append(dict(attributes=at, indices=put(tri.reshape(-1).astype('<u2'), 34963, 5123, 'SCALAR'), material=mi[m])); assert len(idx) < 65536
        meshes.append(dict(name=n, primitives=prims)); nodes.append(dict(name=n, mesh=len(meshes) - 1, translation=(GL @ pv).tolist())); tris[n] = tc
    J = dict(asset=dict(version='2.0', generator='amategeko vehicles'), extensionsUsed=['KHR_mesh_quantization'], extensionsRequired=['KHR_mesh_quantization'], scene=0, scenes=[dict(nodes=list(range(len(nodes))))], nodes=nodes, meshes=meshes, materials=mats, accessors=acc, bufferViews=views, buffers=[dict(byteLength=off)])
    js = json.dumps(J, separators=(',', ':')).encode(); js += b' ' * ((-len(js)) % 4); bn = b''.join(bufs); open(path, 'wb').write(struct.pack('<III', 0x46546C67, 2, 28 + len(js) + len(bn)) + struct.pack('<II', len(js), 0x4E4F534A) + js + struct.pack('<II', len(bn), 0x004E4942) + bn); print(os.path.basename(path), os.path.getsize(path), 'bytes', sum(tris.values()), 'tris', tris)

def cabin(q):
    """Two front seats, bench, dashboard with cluster and screen, wheel, console, door cards, floor, inner mirror. Left-hand drive."""
    o = []; z = q['zs']; w = q['wi']; ya = q.get('ya', .35); xf = q['seats'][0]; xr = q['seats'][1]
    def seat(x, y, b=.50):
        back = lambda a, e, c: (a - (c + .32) * .34 + .030 * (abs(e) > .15) * (a > 0), e * (1 - .20 * (c > .22)), c)
        return [pad((x + .02, y, z), (.52, b, .16), .05, 'seat', lambda a, e, c: (a, e, c + .022 * (abs(e) > .15) * (c > 0) + .03 * (a > .15) * (c > 0))), pad((x + .03, y, z + .062), (.42, b * .56, .055), .02, 'seat2', lambda a, e, c: (a, e, c + .02 * (a > .12))),
                pad((x - .27, y, z + .35), (.13, b, .64), .05, 'seat', back), pad((x - .235, y, z + .33), (.09, b * .54, .50), .03, 'seat2', lambda a, e, c: (a - (c + .30) * .34, e, c)), pad((x - .43, y, z + .735), (.085, .25, .17), .03, 'seat'), box((x - .40, y, z + .63), (.012, .11, .10), 0, 1, 'steel')]
    o += seat(xf, ya) + seat(xf, -ya); bw = w * 1.72
    o += [pad((xr, 0, z + .01), (.48, bw, .17), .05, 'seat'), pad((xr - .33, 0, z + .34), (.14, bw, .62), .05, 'seat', lambda a, b, c: (a - (c + .3) * q.get('rake', .34), b * (1 - .08 * (c > .1)), c))] + [pad((xr - .33 - .62 * q.get('rake', .34) + .02, y, z + .70), (.08, .24, .14), .03, 'seat') for y in (ya, -ya)] + [pad((xr + .02, y, z + .075), (.38, bw * .33, .05), .02, 'seat2') for y in (bw * .26, -bw * .26)]
    x, h = q['dash'], q['hd']; f = q['xw'] - x
    sec = lambda y, k, d=0: [(x + f, y, h + .015), (x + .16, y, h + .010 + k), (x + .03, y, h - .012 + k), (x - .015, y, h - .055), (x + .02, y, h - .10), (x + .015, y, h - .20), (x + .11, y, h - .33), (x + f, y, h - .36)]
    o.append(loft([sec(y, k) for y, k in ((-w * 1.03, -.015), (-w * .86, 0), (-.14, 0), (0, .006), (.12, 0), (w * .86, 0), (w * 1.03, -.015))], 'plastic'))
    o += [pad((x + .035, ya, h + .018), (.19, .34, .075), .03, 'plastic', lambda a, b, c: (a, b * (1 - .15 * (c > 0)), c + (.02 - .5 * b * b) * (c > 0))), plate(rpoly([(-.13, -.03), (.13, -.03), (.12, .035), (-.12, .035)], .02, 2), ((x - .062, ya, h + .010), (0, -1, 0), unit(V3(.25, 0, 1))), 0, 'gloss')]
    o += [box((x - .020, 0, h + .005), (.022, .24, .135), .008, 1, 'gloss').rot('y', -8, (x, 0, h)), box((x - .008, 0, h - .115), (.03, .26, .05), .006, 1, 'grey'), box((x - .012, -w * .52, h - .070), (.012, w * .62, .010), 0, 1, 'steel')] + [plate(rpoly([(-.05, -.024), (.05, -.024), (.05, .024), (-.05, .024)], .012, 1), ((x - .018, y, h - .045), (0, -1, 0), (0, 0, 1)), .0, 'black') for y in (-w * .90, w * .93)]
    R = rotm('y', -24); c = V3(x - .20, ya, h - .055); t = [c + R @ V3(0, .183 * math.cos(a), .183 * math.sin(a)) for a in np.linspace(0, 2 * math.pi, 22, endpoint=False)]
    o += [tube(t, .0145, 6, 'rubber', closed=True), pad((0, 0, 0), (.045, .13, .10), .015, 'plastic').xf(R, c), box((.004, 0, .005), (.016, .34, .032), .006, 1, 'plastic').xf(R, c), box((.004, 0, -.10), (.016, .045, .15), .006, 1, 'steel').xf(R, c), cyl(c, c + V3(.22, 0, -.10), .03, seg=8, mat='plastic')]
    o += [tube([c + R @ V3(.06, s * .02, .0), c + R @ V3(.055, s * .15, .03)], .006, 5, 'black') for s in (1, -1)]
    xc = (x + xf - .30) / 2; zf = q['zf']; o += [pad((xc, 0, (zf + z + .03) / 2), (x - xf + .32, .19, z + .03 - zf), .03, 'plastic'), pad((xf - .12, 0, z + .13), (.30, .15, .10), .03, 'seat'), cyl((xf + .42, 0, z), (xf + .40, 0, z + .13), .010, seg=6, mat='steel'), lathe([(0, .055), (.020, .048), (.026, .025), (.016, 0)], (xf + .40, 0, z + .115), (0, 0, 1), 8, 'black', 80), box((xf + .20, .045, z + .06), (.24, .028, .03), .008, 1, 'black').rot('y', -12, (xf + .1, 0, z + .05))]
    a, b = q['floor']; o.append(box(((a + b) / 2, 0, zf), (b - a, w * 2.06, .03), 0, 1, 'under')); o.append(box((x + f - .02, 0, (h + zf) / 2 - .05), (.03, w * 1.9, h - zf - .12), 0, 1, 'under'))
    for x0, x1 in q['cards']:                                       # door cards with an arm rest
        o += both(box(((x0 + x1) / 2, w * 1.085, (zf + h) / 2 + .02), (x1 - x0, .025, h - zf - .06), .01, 1, 'plastic'), pad(((x0 + x1) / 2 + .02, w * 1.05, z + .19), ((x1 - x0) * .62, .075, .06), .02, 'seat'), box((x1 - .16, w * 1.065, z + .27), (.11, .02, .022), .006, 1, 'steel'))
    m = q['inmir']; o += [pad((m[0], 0, m[1]), (.03, .24, .065), .014, 'black'), cyl((m[0] + .01, 0, m[1] + .02), (m[0] + .035, 0, m[1] + .075), .009, seg=6, mat='black')]; return o

def wheel_road(R, W, rim, spokes, seg=30, style='twin'):
    """Tyre with tread picture, barrel, brake disc and caliper, spokes with a rounded face, nuts and a plain cap. Outer side +y."""
    h = W / 2; o = [tyre(R, W, rim, seg)]
    o += [turn([(rim - .030, h * .20), (rim - .020, h * .66), (rim - .013, h * .84), (rim - .003, h * .90), (rim + .005, h * .80)], seg, 'alloy'), turn([(rim - .026, h * .55), (rim - .034, -h * .5), (.05, -h * .5)], seg // 2, 'under', inner=True)]
    d = rim * .70; o += [turn([(d, h * .04), (d, h * .16), (d * .52, h * .16), (d * .50, h * .30), (.03, h * .30)], 20, 'steel'), box((d * .80, h * .16, 0), (d * .42, h * .42, d * .62), 0, 1, 'grey')]
    for k in range(spokes):
        for s in ((-1, 1) if style == 'twin' else (0,)):
            secs = []
            for t in (0, .5, 1):
                r = .030 + t * (rim - .046)
                if style == 'twin': off = s * (.011 + (rim * .135) * t ** .85); ww = .0150 - .0035 * math.sin(t * math.pi) + .003 * t
                else: off = 0; ww = rim * (.150 - .045 * math.sin(t * math.pi) + .035 * t)
                y = h * (.60 + .24 * t ** 1.6); th = .030 - .006 * t; b = min(.007, ww * .4)
                secs.append([(r, y - th, off - ww * 1.05), (r, y - b * .6, off - ww), (r, y, off - ww + b * 1.5), (r, y, off + ww - b * 1.5), (r, y - b * .6, off + ww), (r, y - th, off + ww * 1.05)])
            o.append(loft(secs, 'alloy', caps=False, angle=52).rot('y', 360 / spokes * k + 18))
            if style != 'twin': r0, r1 = rim * .52, rim * .86; q = lambda r, z: (r, h * (.60 + .24 * ((r - .03) / (rim - .046)) ** 1.6) + .0012, z); o.append(face_dir(Geo([q(r0, -.010), q(r0, .010), q(r1, .017), q(r1, -.017)], [(0, 1, 2, 3)], 'alloy2'), (0, 1, 0)).rot('y', 360 / spokes * k + 18))
    c = .030; o.append(turn([(0, h * .72), (c * .8, h * .71), (c, h * .67), (c + .001, h * .61), (c + .022, h * .60), (c + .033, h * .54), (c + .033, h * .28)], 16, 'alloy')); n = 5 if spokes == 5 else 6
    for k in range(n): a = 2 * math.pi * (k + .5) / n; o.append(cyl(((c + .014) * math.cos(a), h * .5, (c + .014) * math.sin(a)), ((c + .014) * math.cos(a), h * .635, (c + .014) * math.sin(a)), .0065, seg=6, mat='steel'))
    return o

def bowl(c, r, d, lens='head', seg=16, dep=.030, ball=True):
    """Bright reflector with a glass ball in the middle."""
    d = unit(np.array(d, float)); o = [face_dir(lathe([(r * .28, -dep), (r * .62, -dep * .80), (r * .88, -dep * .30), (r, .004), (r + .004, .006), (r + .006, .0)], c, d, seg, 'chrome', 55), d)]
    return o + [face_dir(lathe([(0, .006), (r * .28, .003), (r * .50, -.007), (r * .58, -.020)] if ball else [(0, .008), (r * .5, .005), (r * .82, -.002), (r * .88, -.010)], c, d, seg, lens, 60), d)]

def build(q, sh):
    """Returns half skin (paint), other left parts, whole parts, panel gaps, wheel pivots."""
    sh.low(q['tris']); o = []; ex = []; lines = []; R, WB, AR, hw = q['R'], q['wb'], q['AR'], q['W'] / 2; na = 27; at = sh.at
    sgn = lambda P, s=1: [(-.2 * s, P[0][1], 0)] + [(p[0] * s,) + tuple(p[1:]) for p in P] + [(-.2 * s, P[-1][1], 0)]
    # ---------------- cuts
    for cx, t in ((WB, 'af'), (0., 'ar')): sh.knife(SIDE, [(-(cx + AR * math.cos(a)), R + AR * math.sin(a)) for a in np.linspace(-.5, math.pi + .5, na)] + [(-(cx - AR), -.1), (-(cx + AR), -.1)], t, region=lambda c: c[:, 1] > .45)
    if q.get('clad'):
        z0, k1 = q['clad']; sh.cut((0, 0, z0), (0, 0, 1), only=['paint']); sh.retag(lambda c: c[:, 2] < z0, 'clad', only=['paint'])
        if k1:
            for cx in (WB, 0.): sh.knife(SIDE, [(-(cx + (AR + k1) * math.cos(a)), R + (AR + k1) * math.sin(a)) for a in np.linspace(-.3, math.pi + .3, na)] + [(-(cx - AR), -.1), (-(cx + AR), -.1)], 'clad', only=['paint'], region=lambda c: c[:, 1] > .5)
    for F_, z, keep in ((FRONT, q['lips'][0], lambda c: c[:, 0] > WB), (REAR, q['lips'][1], lambda c: c[:, 0] < -.2)): sh.knife(F_, [(-1.2, -.1), (1.2, -.1), (1.2, z), (-1.2, z)], 'clad', only=['paint'], mindot=-.99, region=keep)
    fp = rpoly(side(q['dlo']), .03, 3); zone = lambda c: c[:, 1] > .35; sh.knife(SIDE, fp, 'frame', region=zone); inn = offset(fp, .015); xs = q['posts']; panes = []
    for i in range(len(xs) + 1):
        lo = None if i == len(xs) else (lambda z, a=xs[i]: -(a[0] - a[1] * (z - q['belt']) + a[2] )); hi = None if i == 0 else (lambda z, a=xs[i - 1]: -(a[0] - a[1] * (z - q['belt']) - a[2]))
        P = clip(inn, hi, None if lo is None else lo); t = 'pane%d' % i; sh.knife(SIDE, P, t, only=['frame']); panes.append(t)
    x0 = q['cowl']; sh.knife(TOP, spline([(x0[0] - x0[2] * (y / x0[1]) ** 2, y) for y in np.linspace(-.2, x0[1], 9)], 1).tolist() + [(x0[0] - .45, x0[1] - .02), (x0[0] - .45, -.2)], 'cowl', only=['paint'], region=lambda c: c[:, 2] > q['belt'] - .06)
    wsr = lambda c: c[:, 0] > q['wsx']; W_ = q['ws'][:3] + [(y, at('t', x, y)[0][2], r) for x, y, r in q['wst']]; ws = rpoly(sgn(W_), .03, 3); sh.knife(FRONT, ws, 'wframe', region=wsr); w2 = offset(ws, .026); w2[:, 0] = np.where(ccw(ws)[:, 0] < -.1, -.2, w2[:, 0]); sh.knife(FRONT, w2, 'ws', only=['wframe'])
    rgr = lambda c: c[:, 0] < q['rgx']; rg = rpoly(sgn(q['rg'], -1), .03, 3); sh.knife(REAR, rg, 'rframe', region=rgr); w2 = offset(rg, .022); w2[:, 0] = np.where(ccw(rg)[:, 0] > .1, .2, w2[:, 0]); sh.knife(REAR, w2, 'rg', only=['rframe'])
    sh.knife(HL, outline(sh, HL, q['head'], .02, 3), 'headl', only=['paint']); sh.knife(RL, outline(sh, RL, q['tail'], .02, 3), 'rlamp', only=['paint', 'clad'])
    for k in ('grille', 'intake'): sh.knife(FRONT, rpoly(sgn(q[k]), .02, 3), k, only=['paint', 'clad'])
    sh.knife(HL, outline(sh, HL, q['fog'], .02, 3), 'fogp', only=['paint', 'clad'])
    if q.get('gate'): sh.knife(REAR, rpoly(sgn(q['gate'], -1), .015, 4), 'prec', only=['paint'])
    if q.get('val'): sh.knife(REAR, rpoly(sgn(q['val'], -1), .03, 4), 'diff', only=['paint', 'clad'], region=lambda c: c[:, 0] < -.35)
    for f in q.get('knives', ()): f(sh)
    c = sh.V[sh.F].mean(1); dn = sh.normals(c); sh.tag[(dn[:, 2] < -.62) & (c[:, 2] < q['low']) & np.isin(sh.tag, ['clad', 'diff', 'intake'])] = 'under'
    half = [sh.geo('paint')]
    for t in ('clad', 'under', 'seal'):
        if (sh.tag == t).any(): o.append(sh.geo(t))
    # ---------------- wheel arches: rolled lip in body colour (or cladding), then the dark liner
    for cx, t in ((WB, 'af'), (0., 'ar')):
        sh.patch(t); a = np.linspace(-.30, math.pi + .30, na); P, N = sh.lift(SIDE, [(-(cx + AR * math.cos(k)), R + AR * math.sin(k)) for k in a]); k = [i for i, p in enumerate(P) if p is not None and p[1] > .4]; r0 = [P[i] for i in k]; n = len(r0)
        ra = [p + V3(0, -.006, 0) + unit(V3(p[0] - cx, 0, p[2] - R)) * -.005 for p in r0]; ri = [p - V3(0, .028, 0) + unit(V3(p[0] - cx, 0, p[2] - R)) * -.003 for p in r0]
        g = Geo(np.array(r0 + ra + ri), [(j * n + i, j * n + i + 1, j * n + n + i + 1, j * n + n + i) for j in range(2) for i in range(n - 1)], 'clad' if q.get('clad') and q['clad'][1] else 'paint2', 60); o.append(face_to(g, (cx, .5, R)))
        ro = [p + unit(V3(p[0] - cx, 0, p[2] - R)) * .018 for p in ri]; rb = [V3(p[0], .50, p[2]) for p in ro]; o += [face_to(Geo(np.array(ro + rb), [(i, i + 1, n + i + 1, n + i) for i in range(n - 1)], 'under', 60), (cx, .6, R)), face_to(Geo(np.array([V3(cx, .50, R - .1)] + rb), [(0, i + 1, i + 2) for i in range(n - 1)], 'under', 60), (cx, 9, R))]
    # ---------------- glass
    o.append(sh.patch('frame').geo('gloss'))
    for i, t in enumerate(panes): p = sh.patch(t); r = p.moved(push=-.006); o += [p.wall(r, 'seal', flip=True), r.geo('glass' if i < q['clearglass'] else 'tint')]
    p = sh.patch('cowl'); r = p.moved(push=-.012); o += [p.wall(r, 'black', flip=True), r.geo('black')]
    o += [sh.patch('wframe').geo('gloss'), sh.patch('ws').geo('glass'), sh.patch('rframe').geo('gloss'), sh.patch('rg').geo('tint')]
    dd = fp; P, N = sh.lift(SIDE, [tuple(p) for p in dd]); o.append(tube([p + n * .0015 for p, n in zip(P, N) if p is not None], .006, 3, 'seal', closed=True, angle=130))
    b = q['beltbar']; o.append(tube(lay(sh, [('s', x, z) for x, z in b], .004, 3), .006, 5, q.get('trim', 'chrome')))
    # ---------------- head lamp: deep housing, reflectors, light guide, signal, clear cover
    d = unit(np.array([.86, .50, 0])); p = sh.patch('headl'); fl = p.moved(d * -.078); mid_ = p.moved(d * -.012); o += [p.wall(mid_, 'black', flip=True), mid_.wall(fl, 'plastic', flip=True), fl.geo('gloss'), p.geo('clear')]
    for k, a, b, r, m in q['bowls']:
        P, N = at(k, a, b); o += bowl(P - d * .034, r, (1, .16, -.01) if m == 'head' else (1, .75, 0), m, 14, .030, m == 'head')
    for pts, r, m, dep in q['guides']: o.append(tube(lay(sh, pts, 0, 3, -d * dep), r, 5, m))
    # ---------------- tail lamp: clear cover, coloured fields behind it, light guides
    p = sh.patch('rlamp'); D = unit(np.array([-.8, .6, 0])); r = p.moved(D * -.022); o += [p.geo('clear', .0005), p.wall(r, 'gloss', flip=True)]; s = Sub(r, sh)
    for t, pts in q['tailf']: s.knife(RL, outline(sh, RL, pts, .006, 2), t, only=['paint'])
    for t, m in (('paint', 'tail'), ('reverse', 'reverse'), ('left', 'left'), ('gap', 'gloss'), ('red2', 'tail2')):
        if (s.tag == t).any(): o.append(s.geo(t, m))
    for pts, r, m, dep in q['tguides']: o.append(tube(lay(sh, pts, 0, 3, -D * dep), r, 5, m))
    # ---------------- grille, intake, fog lamp
    def bar(y1, z0, z1, h, dep, mat, w=.010, arc=2.): P = lay(sh, [('f', y1 * t, z0 + (z1 - z0) * t ** arc) for t in (0, .4, .75, 1)], 0, 1, (-dep, 0, 0)); return tube(P, 1, mat=mat, caps=False, up=(0, 0, 1), sect=[(w, -h * .6), (w, h * .6), (-w, h), (-w, -h)], angle=30)
    def meshuv(g, z0): w = g.V[g.F]; g.uv = np.stack([np.abs(w[..., 1]) * 1.5 + .02, ((w[..., 2] - z0) * 1.5 + .015).clip(.01, .41)], -1); return g
    for k, m, dep in (('grille', q['grillem'], .040), ('intake', 'mesh', .045)): p = sh.patch(k); r = p.moved((-dep, 0, 0)); g = r.geo(m); o += [p.wall(r, 'gloss' if k == 'grille' else 'black', flip=True), meshuv(g, q[k][0][1]) if m == 'mesh' else g]
    o += [bar(*b) for b in q['bars']]
    p = sh.patch('fogp'); r = p.moved((-.035, -.018, 0)); o += [p.wall(r, 'black', flip=True), r.geo('black')]; y, z, rr = q['fogl']; P, N = at('f', y, z); o += bowl(P - d * .024, rr, (1, .12, 0), 'fog', 14, .018, False); o.append(face_dir(lathe([(rr + .004, -.02), (rr + .006, .006), (rr + .014, .006), (rr + .018, -.02)], P - d * .024, (1, .12, 0), 14, 'black', 40), (1, 0, 0)))
    zf = q['zpf']; x = at('f', 0, zf)[0][0]; w = rpoly([(-.255, -.054), (.255, -.054), (.255, .054), (-.255, .054)], .008, 2); xb = min(at('f', .255, zf - .05)[0][0], at('f', .255, zf + .05)[0][0]); ex += [box(((x + xb) / 2 + .001, 0, zf), (x - xb + .014, .53, .122), .004, 1, 'black'), plate(w, ((x + .0095, 0, zf), (0, 1, 0), (0, 0, 1)), .003, 'plate_f')]
    # ---------------- rear: recess with the plate, valance
    if (sh.tag == 'prec').any(): p = sh.patch('prec'); r = p.moved((.022, 0, 0)); o += [p.wall(r, 'black', flip=True), r.geo('black')]
    if (sh.tag == 'diff').any(): p = sh.patch('diff'); r = p.moved((.012, 0, 0)); o += [p.wall(r, 'clad', flip=True), r.geo('clad')]
    zq = q['zpr']; P, N = (V3(q['xpr'], 0, zq), V3(-1, 0, 0)) if q.get('xpr') else at('r', 0, zq); tl = unit(V3(N[2], 0, -N[0])); tl = tl if tl[2] > 0 else -tl; ex.append(plate(w, (P + N * q.get('plout', .010), (0, -1, 0), tl), .010, 'plate_r'))
    if q.get('refl'): y, z, a, b = q['refl']; o.append(outward(ribbon(sh, [('r', y - a / 2, z), ('r', y, z), ('r', y + a / 2, z)], b, 'tail', .003, 2), (-1, 0, 0)))
    # ---------------- wheels
    tr = q['track'] / 2; piv = {}; W = wheel_road(R, q['tw'], q['rim'], q['spokes'], q.get('wseg', 30), q.get('wstyle', 'twin'))
    for nme, a, y in (('wheel_fl', WB, tr), ('wheel_fr', WB, -tr), ('wheel_rl', 0, tr), ('wheel_rr', 0, -tr)): ex += place_wheel(W, a, y, R, nme, 11 if a else 40); piv[nme] = (a, y, R)
    # ---------------- door mirrors with signal, handles, wipers
    from vehicles_car import door_mirror
    m = q['mirror']; l = door_mirror(m['c'], arm=m['arm'], gw=m['gw'], gh=m['gh'], depth=m['d']); h = l[0]; b = Sub(VL.Patch(None, *weld(h)), sh); zc = m['c'][2] - m['gh'] * .30; b.cut((0, 0, zc), (0, 0, 1)); b.retag(lambda c: c[:, 2] < zc, 'low'); o += [b.geo('paint', m.get('mat', 'paint2')), b.geo('low', 'black')] + l[1:]
    c = V3(*m['c']); a, e = m['gw'] / 2, m['d']; o.append(tube(spline([c + V3(.030, a + .017, -m['gh'] * .16), c + V3(e * .55, a + .006, -m['gh'] * .17), c + V3(e * .88, a * .45, -m['gh'] * .18), c + V3(e * .96, -a * .1, -m['gh'] * .18)], 3), .0055, 5, 'left'))
    for x, z in q['handles']:
        P, N = at('s', x, z); L = .20; y = P[1]; p = [(x + L / 2, y - .006, z), (x + L / 2 - .02, y + .020, z + .001), (x + .02, y + .030, z + .002), (x - L / 2 + .03, y + .025, z + .003), (x - L / 2, y - .006, z + .003)]
        o += [tube(spline(p, 2), .0125, mat=q.get('hmat', 'paint2'), sect=[(.0, .62), (.8, .43), (1, 0), (.8, -.43), (0, -.62), (-.6, 0)], up=(0, 0, 1), angle=70), outward(plate(rpoly([(-.058, -.027), (.058, -.027), (.058, .027), (-.058, .027)], .025, 4), (P + N * .0015 + V3(.012, 0, 0), (-1, 0, 0), unit(V3(0, -N[2], N[1]))), 0, 'black'), (0, 1, 0))]
    for (a, za), (b, zb), (y1, z1), (y2, z2) in q['wipers']:
        Q = [at('f', a, za), at('f', b, zb)] + [at('f', y1 + (y2 - y1) * t, z1 + (z2 - z1) * t) for t in (0, .33, .67, 1)]; f = lambda i, h: Q[i][0] + Q[i][1] * h
        ex += [cyl(f(0, -.015), f(0, .018), .015, .012, 8, 'black'), tube([f(0, .014), (f(0, 0) + f(1, 0)) / 2 + Q[1][1] * .026, f(1, .015)], [.010, .008, .005], 5, 'black'), tube([f(k, .007) for k in range(2, 6)], .006, 4, 'rubber')]
    # ---------------- lining behind posts and roof, cabin, floor
    g = half[0]; cc = g.V[g.F].mean(1); nn = g.N.mean(1); k = (cc[:, 2] > q['belt'] - .125) & (cc[:, 0] < q['lining'][1]) & (cc[:, 0] > q['lining'][0]) & (nn[:, 2] > -.2)
    if k.any(): u, inv = np.unique(g.F[k], return_inverse=True); o.append(flipg(deci(Geo(g.V[u] - sh.normals(g.V[u]) * .016, inv.reshape(-1, 3), 'roofin', 180), .30)))
    ex += cabin(q); u = q['belly']; ex.append(flipg(plate(u + [(x, -y) for x, y in u[::-1]], ((0, 0, q['zb']), (1, 0, 0), (0, 1, 0)), 0, 'under')))
    ex += [cyl((0, -tr, R), (0, tr, R), .040, seg=8, mat='under'), cyl((WB, -tr, R), (WB, tr, R), .028, seg=8, mat='under')]
    if q.get('exh'): x, y, z, r = q['exh']; ex += [face_dir(lathe([(r - .004, .16), (r - .004, 0), (r, -.002), (r + .002, .004), (r, .24)], (x, y, z), (1, 0, 0), 10, 'steel', 40), (-1, 0, 0)), cyl((x + .12, y, z), (x + .121, y, z), r - .003, seg=10, mat='under')]
    if q.get('more'): a, b = q['more'](q, sh, lines); o += a; ex += b
    def ln(k, pts, w=.0050, smooth=True): pts = [((-p[0], p[1]) if k in 'sr' else p) for p in pts]; P = spline(pts, 8) if smooth else dens(pts); a, b = sh.lift(FR[k], [tuple(z) for z in P]); lines.append((a, b, w))
    for l in q['lines']: ln(*l)
    return half, sides(o), ex, lines, piv

def make(q, bake=True, sh=None, samples=40):
    from PIL import Image
    name = q['name'] + '-ao.webp'; MATS['paint']['map'] = name; t0 = time.time(); sh = sh or Skin(q); half, oth, ex, lines, piv = build(q, sh); pm = PaintMap((2048, 1024), q['isl']); half = [pm.uv(g) for g in half]; print('built', round(time.time() - t0, 1))
    if bake:
        pm.bake(half, [half[0].mirrored()] + oth + [g for g in flat(ex) if g.mat != 'seal'], name, lines, samples=samples); f = os.path.join(OUT, name); im = Image.open(f).convert('L'); from PIL import ImageFilter; from PIL import ImageDraw; K = Image.new('L', (2048, 1024), 0); dr = ImageDraw.Draw(K)      # empty ground takes the shade of the nearest island: small mip levels show no dark seams
        for t in np.concatenate([g.uv for g in half]) * [2048, 1024]: dr.polygon([(x, 1024 - y) for x, y in t], fill=255, outline=255)
        full = np.asarray(K.filter(ImageFilter.MaxFilter(3))) > 0; a = np.where(full, np.asarray(im), 0).astype('u1')
        for _ in range(40): b = np.asarray(Image.fromarray(a).filter(ImageFilter.MaxFilter(3))); m = ~full & (a == 0) & (b > 0); a[m] = b[m]
        a[a == 0] = 225; im = Image.fromarray(a).convert('RGB'); im.paste((255, 255, 255), (2024, 1000, 2048, 1024))
        for k in (88, 84, 80, 76, 72, 66, 60, 52): 
            im.save(f, quality=k, method=6)
            if os.path.getsize(f) <= 39 * 1024: break
        print(name, os.path.getsize(f), 'bytes, quality', k)
    gr = gather(both(half) + oth + flat(ex)); print({m: sum(len(v[0]) // 3 for k, v in gr.items() if k[1] == m) for m in {k[1] for k in gr}}); sd = ao_colors(gr, (), rays=40 if bake else 10); print('shade', round(time.time() - t0, 1))
    for (n, m) in [k for k in gr if k[1] == 'paint2']:                                              # small painted parts join the paint (a new colour reaches them too): white spot of the picture
        P, N, U = gr.pop((n, m)); c = sd.pop((n, m)); U = np.tile([2036 / 2048, 12 / 1024], (len(P), 1)); A = gr.get((n, 'paint')); gr[(n, 'paint')] = (P, N, U) if A is None else tuple(np.concatenate(z) for z in zip(A, (P, N, U))); sd[(n, 'paint')] = c if A is None else np.concatenate([sd[(n, 'paint')], c])
    write(os.path.join(OUT, q['name'] + '.glb'), gr, sd, piv); pickle.dump((gr, sd, piv), open(f'{SCRATCH}/{q["name"]}.pkl', 'wb'))
    P = np.concatenate([v[0] for v in gr.values()]); print('outer box', P.min(0).round(3), P.max(0).round(3))

def main(q, close, argv):
    reset()
    if 'clay' in argv: quick(q, Skin(q))
    elif 'look' in argv:
        MATS['paint']['map'] = q['name'] + '-ao.webp'; gr, sd, piv = pickle.load(open(f'{SCRATCH}/{q["name"]}.pkl', 'rb')); v = [a for a in argv if a != 'look'] or ['front', 'rear', 'side', 'nose']; tag = 'a' if len(argv) < 2 else 'b'; pics(gr, sd, q, tag, v, close=close, paint=q.get('look', (.05, .16, .30)))
    else: make(q, 'nobake' not in argv)

# ---------------------------------------------------------------- the hatchback
def spec():
    q = dict(name='hatch', L=3.95, W=1.70, H=1.50, wb=2.51, ro=.66, ends=(-.648, 3.278), R=.300, rim=.198, AR=.352, tw=.185, track=1.475, belt=.965, lean=.25, crown=.055, r1=lambda x: .075 + .05 * sst(1.8, 3.0, x), r2=.13, r3=.05, warp=(.115, .125), flare=.022)
    q['side'] = [(2.98, .20, .08), (3.215, .24, .10), (3.285, .42, .09), (3.280, .60, .10), (3.215, .735, .13), (3.03, .850, .22), (2.66, .945, .6), (2.24, 1.000, .3), (1.2, .965, .3), (-.44, 1.025, .06), (-.575, .90, .08), (-.62, .72, .05), (-.66, .62, .05), (-.655, .46, .08), (-.60, .27, .06), (-.44, .22, .05)]
    q['sideg'] = [(2.46, .92, .1), (1.46, 1.420, .30), (1.18, 1.482, .5), (.85, 1.505, .6), (.45, 1.504, .6), (.05, 1.480, .6), (-.30, 1.430, .05), (-.555, 1.03, .1), (-.50, .86, .05), (2.24, .86, .05)]
    q['plan'] = [(3.30, 0, 0), (3.265, .34, .4), (3.13, .66, .25), (2.80, .828, .35), (2.2, .850, .8), (.8, .848, 1.5), (0, .85, .5), (-.36, .815, .25), (-.58, .60, .22), (-.66, 0, 0)]; q['plang'] = [(2.9, 0, 0), (2.8, .52, .3), (1.95, .735, .5), (.9, .785, 1), (-.0, .745, .5), (-.42, .635, .16), (-.66, .40, .2), (-.70, 0, 0)]
    def tuck(x, z):
        r = .055 * np.clip((.50 - z) / .25, 0, 1.3) ** 2 + .040 * np.clip((z - .72) / .25, 0, 1.5) ** 2; doors = sst(.36, .62, x) * sst(2.15, 1.90, x)
        zc = .825 - .036 * (x - .2); h = z - zc; r = r + .017 * sst(.012, -.030, h) * sst(-.30, -.06, h) * sst(-.60, -.15, x) * sst(2.9, 2.2, x)      # shoulder line, hollow below it
        return r + doors * .013 * sst(.335, .40, z) * sst(.62, .46, z)                                                                              # scoop above the sill
    q['tuck'] = tuck
    def sculpt(x, y, z):
        bon = sst(2.35, 2.85, x) * sst(3.2, 3.0, x); e = y - (.36 + .16 * (3.2 - x)); da = -.010 * bon * sst(-.09, 0, e) * sst(.10, .0, e)                                # two soft ribs on the bonnet
        nose = sst(3.0, 3.12, x); da = da + .010 * sst(-.40, -.52, x) * sst(.600, .630, z) * sst(.86, .70, z); da = da + nose * (.010 * sst(.60, .575, z) * sst(.47, .52, z) * sst(.62, .5, y))
        return da, 0
    q['sculpt'] = sculpt; q['tris'] = 3900; q['lips'] = (.258, .300); q['plout'] = -.010; q['low'] = .36; q['clad'] = (.222, 0)
    q['dlo'] = [(2.05, .995, .02), (1.44, 1.338, .16), (1.00, 1.402, .5), (.30, 1.392, .5), (-.06, 1.335, .12), (-.300, 1.140, .04), (-.20, 1.062, .06), (.5, 1.010, .5), (1.2, .990, .5)]; q['posts'] = [(1.04, .06, .036), (.10, .30, .028)]; q['clearglass'] = 1; q['beltbar'] = [(1.96, .993), (1.6, .986), (1.0, .991), (.4, 1.010), (-.02, 1.036)]
    q['cowl'] = (2.350, .695, .15); q['ws'] = [(0, 1.052, 0), (.55, 1.036, .12), (.672, 1.040, .04)]; q['wst'] = [(1.440, .552, .07), (1.462, .30, .5), (1.470, 0, 0)]; q['wsx'] = 1.2; q['rg'] = [(0, 1.085, 0), (.49, 1.085, .06), (.425, 1.335, .06), (0, 1.368, 0)]; q['rgx'] = -.2
    q['head'] = [('f', .405, .672, .015), ('f', .58, .628, .08), ('s', 3.00, .655, .05), ('s', 2.70, .835, .015), ('s', 2.95, .800, .15), ('f', .60, .772, .15), ('f', .42, .722, .015)]
    q['bowls'] = [('f', .515, .700, .034, 'head'), ('f', .615, .712, .038, 'head')]
    q['guides'] = [([('f', .425, .680), ('f', .56, .652), ('s', 3.02, .678), ('s', 2.90, .730)], .0065, 'head', .020), ([('f', .43, .714), ('f', .58, .752), ('s', 3.00, .782), ('s', 2.80, .812)], .0045, 'chrome', .018), ([('s', 2.955, .725), ('s', 2.88, .765), ('s', 2.78, .803)], .010, 'left', .026)]
    q['tail'] = [('r', .475, .985, .02), ('s', -.36, 1.000, .02), ('s', -.30, .950, .03), ('s', -.40, .770, .05), ('r', .60, .745, .05), ('r', .56, .87, .10), ('r', .47, .925, .03)]
    q['tailf'] = [('reverse', [('r', .57, .835), ('r', .665, .830), ('r', .665, .77), ('r', .57, .775)]), ('left', [('r', .67, .830), ('s', -.25, .825), ('s', -.25, .70), ('r', .67, .70)]), ('gap', [('r', .40, .852), ('s', -.25, .845), ('s', -.25, .828), ('r', .40, .838)])]
    q['tguides'] = [([('r', .495, .962), ('r', .62, .968), ('s', -.44, .972), ('s', -.36, .968)], .006, 'tail2', .010), ([('r', .60, .885), ('r', .69, .888), ('s', -.41, .892)], .005, 'tail2', .010)]
    q['grille'] = [(0, .652, 0), (.375, .664, .012), (.392, .702, .012), (0, .706, 0)]; q['grillem'] = 'black'; q['bars'] = [(.388, .679, .684, .0065, .006, 'chrome', .008), (.475, .385, .380, .0065, .014, 'black', .012), (.49, .325, .322, .0065, .014, 'black', .012)]
    q['intake'] = [(0, .262, 0), (.50, .268, .04), (.425, .438, .05), (0, .448, 0)]; q['fog'] = [('f', .575, .300, .03), ('f', .72, .350, .04), ('f', .725, .500, .04), ('f', .615, .435, .06)]; q['fogl'] = (.665, .400, .034)
    q['zpf'] = .535; q['zpr'] = .800; q['gate'] = [(0, .722, 0), (.315, .722, .02), (.325, .878, .02), (0, .884, 0)]; q['val'] = [(0, .16, 0), (.60, .16, 0), (.555, .375, .06), (0, .392, 0)]; q['refl'] = (.60, .455, .13, .026)
    q['mirror'] = dict(c=(1.80, .930, 1.050), arm=(1.86, .800, 1.005), gw=.185, gh=.120, d=.135); q['handles'] = [(1.215, .862), (.27, .893)]; q['wipers'] = [((.10, 1.044), (.38, 1.082), (.06, 1.070), (.60, 1.080)), ((-.54, 1.042), (-.24, 1.082), (-.50, 1.080), (-.02, 1.070))]
    q['track'] = 1.480; q['tw'] = .190; q['spokes'] = 5; q['rim'] = .202
    q['seats'] = (.98, .16); q['ya'] = .345; q['zs'] = .43; q['wi'] = .660; q['dash'] = 1.66; q['hd'] = .955; q['xw'] = 2.10; q['zf'] = .27; q['floor'] = (-.46, 2.12); q['cards'] = [(1.10, 1.98), (.42, 1.02)]; q['inmir'] = (1.44, 1.300); q['lining'] = (-.60, 2.15); q['rake'] = .30
    q['zb'] = .205; q['belly'] = [(-.58, 0), (-.56, .50), (-.40, .66), (-.36, .50), (.36, .50), (.37, .76), (2.14, .76), (2.15, .50), (2.87, .50), (2.90, .66), (3.08, .52), (3.18, 0)]; q['exh'] = (-.600, -.42, .245, .026)
    q['isl'] = dict(side=(0, -.68, 2, .15, 440, 4, 412, 0), front=(1, 0., 2, .15, 320, 1764, 590, 0), top=(0, -.68, 1, 0., 400, 4, 40, 0), rear=(1, 0., 2, .15, 300, 1640, 100, 0))
    q['lines'] = [('s', [(2.035, .262), (2.060, .50), (2.055, .75), (2.035, .90), (1.995, .982)]), ('s', [(1.040, .262), (1.040, .6), (1.045, .86), (1.052, .985)]), ('s', [(.428, .262), (.395, .45), (.300, .60), (.170, .72), (.085, .87), (.060, 1.030)]), ('s', [(2.035, .262), (1.2, .262), (.428, .262)], .0055, False),
                  ('s', [(2.075, 1.005), (1.72, 1.210), (1.44, 1.362), (1.00, 1.428), (.30, 1.418), (.02, 1.370)], .0035),
                  ('t', [(2.23, .735), (2.36, .742), (2.55, .725), (2.80, .665), (2.98, .560), (3.09, .42), (3.135, .20), (3.140, 0)]), ('s', [(2.985, .650), (2.90, .615), (2.750, .545)], .0045),
                  ('r', [(0, .655), (.40, .655), (.545, .668), (.585, .740)]), ('r', [(.470, .930), (.482, 1.03), (.462, 1.20), (.415, 1.385)], .0045), ('s', [(-.42, .765), (-.36, .690), (-.325, .600), (-.330, .47)], .0045)]
    def more(q, sh, lines):
        o = []; ex = []; P = [sh.at('t', -.255, y)[0] for y in (0, .15, .30, .43, .50)]                                                             # roof spoiler with the high brake lamp
        S = [[p + V3(.075, 0, .002), p + V3(-.02, 0, .013), p + V3(-.080 - .01 * (i == 0), 0, .006), p + V3(-.088 - .01 * (i == 0), 0, -.004), p + V3(-.075, 0, -.014), p + V3(-.03, 0, -.030)] for i, p in enumerate(P)]; S[-1] = [a * .55 + (P[-1] + V3(.02, .012, -.004)) * .45 for a in S[-1]]
        ex.append(loft([[a * [1, -1, 1] for a in x] for x in S[::-1]] + S[1:], 'paint2', angle=50)); ex.append(box(P[0] + V3(-.092, 0, -.004), (.010, .24, .012), .002, 1, 'tail'))
        a = sh.at('t', .10, 0)[0]; ex += [cyl(a - V3(0, 0, .01), a + V3(0, 0, .012), .020, .012, 10, 'black'), cyl(a + V3(0, 0, .008), a + V3(-.10, 0, .115), .0045, .003, 6, 'black')]
        P, N = sh.at('r', 0, 1.055); ex += [cyl(P, P + N * .022, .013, seg=8, mat='black'), tube([P + N * .018, sh.at('r', -.20, 1.115)[0] + N * .016], [.008, .005], 5, 'black'), tube([sh.at('r', y, z)[0] + N * .007 for y, z in ((-.04, 1.105), (-.17, 1.112), (-.31, 1.122))], .0055, 4, 'rubber')]     # rear wiper
        ex.append(tube(lay(sh, [('r', y, .872) for y in (-.27, -.14, 0, .14, .27)], .004, 2), .010, 6, q.get('trim', 'chrome')))                      # bright grip bar above the plate
        ex += [box((x_, 0, .895), (.012, .05, .02), 0, 1, 'black') for x_ in [sh.at('r', 0, .895)[0][0]]]
        f = [(-.13, .715), (-.13, .825), (-.255, .825), (-.255, .715), (-.13, .715)]; f = rpoly(f[:4], .022, 3); f = [('s', a, b) for a, b in np.vstack([f, f[:1]])]; ex.append(outward(ribbon(sh, f, .0045, 'seal', .0012, 1), (0, 1, 0)).mirrored())       # fuel flap, right side
        ex += [box((1.25, 0, .20), (1.9, .30, .06), 0, 1, 'under'), box((-.38, 0, .245), (.36, .62, .11), 0, 1, 'under'), box((2.72, 0, .30), (.50, .86, .16), 0, 1, 'under')]
        for x, s in ((.415, 1), (2.13, 1)): o.append(box((x - .02, .715, .235), (.008, .16, .11), 0, 1, 'rubber'))                                      # small mud flaps
        return o, ex
    q['more'] = more; return q

CLOSE = dict(seat=((.96, .345, 1.19), (3.6, .25, .95), 20), lamp=((4.35, 1.75, 1.05), (2.95, .48, .60), 50), tlamp=((-1.75, 1.75, 1.15), (-.45, .50, .80), 48), wheel=((2.9, 2.6, .75), (2.45, .8, .42), 50), cabin=((3.0, 2.0, 1.75), (1.35, .1, 1.0), 42), door=((1.3, 3.0, 1.45), (1.1, .8, .85), 48), top=((1.31, .01, 9.), (1.31, 0, 0), 62), low=((4.6, 1.9, .35), (2.7, .3, .40), 45))
if __name__ == '__main__': main(spec(), CLOSE, sys.argv[1:])
