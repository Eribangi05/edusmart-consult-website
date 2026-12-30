"""Light trail motorcycle with rider, after the training motorcycles seen on the ground in Busanza (blue, high front mudguard, wire wheels, a number on the tank, no maker's name). Wheelbase 1.35, length 2.05."""
from vehicles_lib import *
from vehicles_car import face_to, face_dir, flipg, Sub, Patch
MATS['alloyb'] = dict(kind='lit', color=(.035, .036, .038), rough=.35)
MATS['engine'] = dict(kind='lit', color=(.33, .34, .345), rough=.5, metal=.5)

MATS['paint2'] = dict(MATS['paint2'], color=(.010, .055, .36))
MATS['gaiter'] = dict(kind='lit', color=(.012, .012, .013), rough=.9)
MATS['disc4'] = dict(kind='lit', color=(.095, .055, .28), rough=.4)
RF = .335                                                        # the front wheel is larger than the rear one
AX = unit(V3(-.436, 0, .90)); PIV = V3(1.022, 0, .86)          # steering axis
R = .305
def ellip(c, r, rot=None, seg=16):
    n = seg // 2; g = lathe([(math.sin(math.pi * k / n), -math.cos(math.pi * k / n)) for k in range(n + 1)], (0, 0, 0), (0, 0, 1), seg, 'cloth', 180)
    M = np.diag(np.array(r, float)); M = (rotm(*rot) @ M) if rot else M; return orient(g.xf(M).move(*c))
def caps(a, b, r, r2=None, seg=12):
    a, b = np.array(a, float), np.array(b, float); r2 = r2 or r; L = np.linalg.norm(b - a); p = [(r * math.sin(t), -r * math.cos(t)) for t in np.linspace(0, math.pi / 2, 5)] + [(r2 * math.cos(t), L + r2 * math.sin(t)) for t in np.linspace(0, math.pi / 2, 5)]
    return orient(lathe(p, a, b - a, seg, 'cloth', 180))
def limb(pts, rs): return [caps(pts[i], pts[i + 1], rs[i], rs[i + 1]) for i in range(len(pts) - 1)]
def folds(s=.004, f=1.):
    def fn(A): x, y, z = A.T * f; return s * (np.sin(38 * z + 14 * x + 9 * np.sin(11 * y + 5 * z)) * .6 + np.sin(61 * x - 33 * z + 7 * np.sin(17 * y)) * .4)
    return fn

def wheel(r, w, rim, drum=.075, spokes=32):
    o = [tyre(r - .006, w, rim, 30)]; h = w / 2
    n = 34 if r > .32 else 30                                    # blocks of the trail tyre
    for k in range(n):
        for y, l in (((-.42, .30), (.42, .30)) if k % 2 else ((0, .36), (-.86, .22), (.86, .22))):
            o.append(box((0, h * y, r - .004 - .012 * (abs(y) > .8)), (.030, w * l * .62, .018), 0, 0, 'tyre').rot('y', 360 * k / n))
    o.append(face_to(lathe([(rim + .006, h * .60), (rim - .004, h * .62), (rim - .012, h * .30), (rim - .014, 0), (rim - .012, -h * .30), (rim - .004, -h * .62), (rim + .006, -h * .60)], (0, 0, 0), (0, 1, 0), 34, 'alloy', 30), (0, 0, 0)))
    for k in range(spokes):
        sd = 1 if k % 2 else -1; t = 1 if k % 4 < 2 else -1; a0 = rad(360 * k / spokes); a1 = a0 + t * .42; o.append(tube([(.042 * math.cos(a1), sd * .036, .042 * math.sin(a1)), ((rim - .010) * math.cos(a0), sd * .004, (rim - .010) * math.sin(a0))], .0019, 3, 'steel', caps=False))
    o.append(orient(lathe([(0, .055), (.018, .055), (.022, .050), (drum * .8, .046), (drum, .036), (drum, -.036), (drum * .8, -.046), (.022, -.050), (0, -.055)], (0, 0, 0), (0, 1, 0), 18, 'engine', 30))); return o

def fender(c, r, w, a0, a1, mat, n=14, drop=.03):
    """Curved mudguard round the wheel, angles from +x upward."""
    ys = [(-1, -drop), (-.92, -.006), (-.5, .006), (0, .010), (.5, .006), (.92, -.006), (1, -drop)]; S = []
    for a in np.linspace(rad(a0), rad(a1), n): S.append([V3(c[0] + (r + d) * math.cos(a), c[1] + y * w / 2, c[2] + (r + d) * math.sin(a)) for y, d in ys] + [V3(c[0] + (r + d - .004) * math.cos(a), c[1] + y * w / 2 * .96, c[2] + (r + d - .004) * math.sin(a)) for y, d in ys[::-1]])
    return loft(S, mat, angle=45)

def spring(a, b, r, coils=8, mat='chrome'):
    p = []; L = np.linalg.norm(np.array(b) - np.array(a))
    for k in range(coils): p += [(r * .72, L * (k + .0) / coils), (r, L * (k + .5) / coils)]
    return orient(lathe([(0, 0)] + p + [(r * .72, L), (0, L)], a, np.array(b, float) - np.array(a, float), 8, mat, 25))

def bar_half():
    return spline([(.955, 0, 1.055), (.955, .06, 1.058), (.935, .125, 1.105), (.895, .20, 1.128), (.835, .29, 1.118), (.775, .385, 1.108)], 4)

def hand(c, d):
    """Left glove closed round the grip; c grip centre, d grip direction (outward)."""
    d = unit(np.array(d)); f = unit(np.cross(d, V3(0, 0, 1))); f = f if f[0] > 0 else -f; up = unit(np.cross(f, d)); up = up if up[2] > 0 else -up
    P = lambda a, y, r: np.array(c) + d * y + (f * math.cos(rad(a)) + up * math.sin(rad(a))) * r
    parts = []
    for k, (y, L) in enumerate(((-.033, .95), (-.011, 1.), (.011, .97), (.032, .85))):
        q = [P(128, y * .9, .056), P(72, y, .043 * (.95 + .05 * L)), P(12, y, .036), P(-48, y, .031), P(-85, y * .95, .028)]; parts += limb(q, [.0125, .0118, .0108, .0098, .0088])
    kn = [P(133, y, .054) for y in (-.031, .031)]; wr = [np.array(c) - f * .118 + up * .010 + d * y for y in (-.016, .020)]
    parts += [caps(kn[0], wr[0], .0175, .021), caps(kn[1], wr[1], .0165, .019), caps((kn[0] + kn[1]) / 2, (wr[0] + wr[1]) / 2, .019, .023), caps(P(160, -.02, .040), P(160, .02, .040), .017)]
    parts += limb([np.array(c) - f * .070 - d * .022 - up * .004, P(-150, -.050, .036), P(-95, -.052, .031), P(-40, -.040, .031)], [.017, .0145, .0125, .010])
    return organic(parts, .0036, 3, 560, 'glove'), (wr[0] + wr[1]) / 2

def moto():
    st = []; bd = []; rd = []; hn = []
    # =============== steering group
    on = lambda x, h: PIV + AX * h + V3(.90, 0, .436) * x    # x ahead of the axis, h along it
    axle = V3(1.35, 0, RF)
    for s in (1, -1):
        y = .088 * s; top = on(.045, .17); st.append(cyl(top + V3(0, y, 0), axle + (top - axle) * .52 + V3(0, y, 0), .0165, seg=12, mat='chrome'))
        a = axle + (top - axle) * .56; st.append(cyl(a + V3(0, y, 0), axle - unit(top - axle) * .02 + V3(0, y, 0), .0225, .021, 12, 'engine', .004)); u = unit(top - axle); st.append(orient(lathe([(.027 if k % 2 else .034, -.02 + k * .0155) for k in range(15)], a + V3(0, y, 0), u, 12, 'gaiter', 20)))
    st.append(cyl(axle - V3(0, .105, 0), axle + V3(0, .105, 0), .010, seg=8, mat='steel')); st.append(cyl(on(0, -.10), on(0, .12), .026, seg=12, mat='black'))
    M = np.stack([V3(.90, 0, .436), V3(0, 1, 0), AX], 1)
    for h, t in ((-.045, .036), (.13, .024)): st.append(box((0, 0, 0), (.095, .235, t), .012, 1, 'black').xf(M, on(.026, h)))
    # high mudguard under the lower bridge, pointed forward
    fg = []
    for q in np.linspace(0, 1, 9): x = 1.06 + .66 * q; z = .760 + .035 * math.sin(q * 2.2) - .085 * q * q; w = (.060 + .022 * math.sin(min(1, q * 1.4) * math.pi)) * (1 - .55 * max(0, q - .75) * 4 * .8); fg.append([V3(x, y * w, z + h) for y, h in ((-1, -.030), (-.96, -.006), (-.55, .008), (0, .014), (.55, .008), (.96, -.006), (1, -.030), (.93, -.032), (.5, .003), (0, .009), (-.5, .003), (-.93, -.032))])
    st.append(loft(fg, 'paint2', angle=45)); st.append(box((1.13, 0, .765), (.10, .10, .03), .008, 1, 'black'))
    # head lamp with chrome ring and clear glass
    hc = V3(1.165, 0, .955); hd = unit(V3(1, 0, -.06)); hl = [(0, -.125), (.030, -.120), (.062, -.085), (.082, -.030), (.086, .008), (.084, .014)]
    st.append(orient(lathe(hl[:-1] + [(.080, .010), (.07, -.012), (0, -.016)], hc, hd, 18, 'paint2', 50))); st.append(face_dir(lathe([(.086, .006), (.090, .012), (.088, .022), (.079, .024), (.077, .016)], hc, hd, 18, 'chrome', 60), hd))
    st.append(face_dir(lathe([(.012, -.0), (.045, .013), (.077, .017)], hc, hd, 18, 'chrome', 60), hd)); st.append(face_dir(lathe([(0, .014), (.020, .010), (.030, .0145)], hc, hd, 12, 'head', 60), hd)); st.append(face_dir(lathe([(0, .036), (.04, .032), (.079, .021)], hc, hd, 18, 'clear', 60), hd))
    st += both(cyl(hc + V3(-.02, .080, 0), on(.045, .06) + V3(0, .088, 0), .009, seg=8, mat='black'))
    st.append(pad((1.088, 0, 1.040), (.13, .19, .045), .015, 'black', shape=lambda a, b, c: (a, b * (1 - .15 * (a > 0)), c - .16 * a)))
    # round speedometer and a small fuel gauge
    sc = V3(1.060, .0, 1.098); sn = unit(V3(-.62, 0, .785)); b = lathe([(0, -.060), (.040, -.056), (.054, -.030), (.058, .006), (.0585, .010)], sc, sn, 26, 'black', 45); st.append(orient(b))
    st.append(face_dir(lathe([(.0585, .006), (.0600, .013), (.0565, .016), (.0525, .012), (.0515, .004)], sc, sn, 26, 'chrome', 60), sn))
    sv = unit(V3(.785, 0, .62)); P = np.array([(.052 * math.cos(a), .052 * math.sin(a)) for a in np.linspace(0, 2 * math.pi, 28, endpoint=False)])
    fc = plate(P, (sc + sn * .004, V3(0, -1, 0), sv), 0, 'face', uvfit=True).on('moto_face'); st.append(fc)
    st += both(cyl(sc - sn * .035 + V3(0, .02, 0), on(.03, .145) + V3(0, .02, 0), .008, seg=6, mat='black'))
    st.append(box(sc - sv * .083 + sn * -.004, (.012, .096, .026), .005, 1, 'black').rot(V3(0, 1, 0), -38, sc - sv * .083))
    for i, m in enumerate(('left', 'chrome', 'right')): st.append(face_dir(lathe([(0, .004), (.0055, .002), (.007, 0)], sc - sv * .083 + sn * .005 + V3(0, .028 * (1 - i), 0), sn, 8, m, 60), sn))
    # handlebar, grips, levers, switches, cables, mirrors, indicators
    H = bar_half(); ge = H[-1]; gd = unit(H[-1] - H[-5]); gc = ge - gd * .062
    st += both(tube(H, .0112, 8, 'chrome')); st += both(cyl(ge - gd * .125, ge + gd * .004, .0165, seg=14, mat='rubber', bevel=.002), cyl(ge - gd * .127, ge - gd * .121, .0225, seg=14, mat='rubber'), cyl(ge + gd * .003, ge + gd * .016, .0165, .012, 12, 'steel'))
    for k in range(0): st += both(cyl(ge - gd * (.012 + k * .013), ge - gd * (.018 + k * .013), .0174, seg=12, mat='rubber'))
    for t in (.0,): st += both(box(H[1], (.036, .030, .040), .006, 1, 'black'))
    f = unit(np.cross(gd, V3(0, 0, 1))); f = f if f[0] > 0 else -f; sw = ge - gd * .155
    st += both(box((0, 0, 0), (.040, .046, .042), .009, 1, 'black').xf(np.stack([f, gd, V3(0, 0, 1)], 1), sw), cyl(sw - f * .018 + V3(0, 0, .010), sw - f * .026 + V3(0, 0, .011), .007, seg=8, mat='grey'), box((0, 0, 0), (.006, .016, .008), .002, 1, 'grey').xf(np.stack([f, gd, V3(0, 0, 1)], 1), sw - f * .022 - V3(0, 0, .008)))
    lv = ge - gd * .19; lp = spline([lv + f * .020, lv + f * .050 + gd * .010, lv + f * .068 + gd * .06, lv + f * .064 + gd * .13, lv + f * .078 + gd * .185], 3); st += both(tube(lp, [.0075, .0065, .0055, .0055, .0065], 6, 'alloy', sect=[(math.cos(a) * .75, math.sin(a) * 1.25) for a in np.linspace(0, 2 * math.pi, 6, endpoint=False)], up=(0, 0, 1))); st += both(box(lv + f * .018, (.040, .034, .024), .007, 1, 'black'))
    st.append(cyl(lv * [1, -1, 1] + V3(.02, 0, .040), lv * [1, -1, 1] + V3(.02, 0, .008), .021, seg=14, mat='black', bevel=.004))    # brake fluid pot on the right
    for s, e in ((1, V3(1.10, .05, .90)), (-1, V3(1.10, -.05, .90))):
        q = lv * [1, s, 1] + f * [1, s, 1] * .045; st.append(tube(spline([q, q + V3(.10, -s * .06, .02), (q + e) / 2 + V3(.10, 0, .06), e + V3(.03, 0, .04), e], 5), .0040, 5, 'rubber'))
    q = sw * [1, -1, 1]; st.append(tube(spline([q + V3(.01, 0, 0), q + V3(.08, .07, .035), V3(1.12, -.08, 1.05), V3(1.06, -.04, .86)], 5), .0040, 5, 'rubber'))
    mb = ge - gd * .175 + V3(0, 0, .012); mc = V3(.885, .400, 1.300); st += both(tube(spline([mb, mb + V3(.004, .004, .05), mb + V3(.018, .035, .10), mc + V3(.022, -.03, -.045), mc + V3(.018, 0, -.004)], 4), .0052, 6, 'chrome'), cyl(mb - V3(0, 0, .02), mb + V3(0, 0, .014), .010, seg=8, mat='black'))
    n = unit(V3(.18, 0, 1.52) - mc); mu = unit(np.cross(V3(0, 0, 1), n)); mu = mu if mu[1] < 0 else -mu; mv = np.cross(n, mu); mv = mv if mv[2] > 0 else -mv
    P = ccw(rpoly([(-.062, -.034, .03), (.058, -.040, .03), (.064, .034, .035), (-.052, .040, .035)], .03, 5)); rg = [[mc + n * h + mu * a + mv * b for a, b in P * k] for h, k in ((.004, 1.0), (.001, 1.09), (-.010, 1.08), (-.022, .82), (-.028, .4))]
    g = loft(rg, 'black', angle=60); st += both(g); mg = plate(P, (mc + n * .0046, mu, mv), 0, 'mirror', uvfit=True); mg = face_dir(mg, n).on('mirror_left'); st += [mg, mg.mirrored()]
    ind = lambda c, node: [cyl(V3(c[0], c[1] - .055, c[2]), V3(c[0], c[1] - .01, c[2]), .007, seg=6, mat='black'), ellip((0, 0, 0), (.034, .024, .022), seg=8).paint('left').move(*c), ellip((0, 0, 0), (.026, .0255, .0235), seg=6).paint('black').move(c[0] + (-.018 if node else .018), c[1], c[2])]
    st += both(ind((1.115, .165, .935), 1))
    # hands and fore-arms
    h, w = hand(gc, gd); el = V3(.455, .335, 1.105); w2 = w + unit(el - w) * .035
    sl = organic(limb([w + unit(el - w) * .018, w * .6 + el * .4, el], [.034, .042, .052]), .009, 2, 300, 'jacket', folds(.0035)); cu = tube([w + unit(w - el) * .012, w + unit(el - w) * .006, w + unit(el - w) * .030], [.030, .034, .037], 12, 'glove')
    kn = [box((0, 0, 0), (.02, .015, .004), .002, 1, 'grey')]; hn += both(h, sl, cu)
    st = [g if g.node in ('moto_face', 'mirror_left', 'mirror_right') else g.on('steer') for g in flat(st)]; hn = [g.on('moto_hands') for g in hn]
    # =============== frame and engine
    t = lambda p, r=.016, m='black', n=3: tube(spline(p, n), r, 7, m)
    bd += [t([(1.03, 0, .86), (.80, 0, .80), (.50, 0, .72), (.38, 0, .66)], .024), t([(1.055, 0, .80), (.93, 0, .55), (.80, 0, .30), (.72, 0, .235)], .019), cyl(PIV - AX * .075, PIV + AX * .075, .034, seg=14, mat='black')]
    bd += both(t([(.40, .07, .68), (.10, .11, .70), (-.22, .10, .74), (-.36, .05, .765)], .012), t([(.38, .08, .66), (.33, .10, .46), (.34, .10, .30)], .016), t([(.72, .06, .235), (.52, .10, .215), (.34, .10, .28)], .014), t([(.33, .11, .44), (.12, .12, .62), (.02, .11, .69)], .010))
    bd += both(tube([(.36, .095, .335), (0, .10, R)], .018, sect=[(-.6, -1), (.6, -1), (.6, 1), (-.6, 1)], mat='black', up=(0, 0, 1)), cyl((0, .085, R), (0, .125, R), .012, seg=8, mat='steel'))
    for s in (1, -1): a = V3(-.015, .125 * s, R + .02); b = V3(.095, .125 * s, .675); d = b - a; bd += [spring(a + d * .28, a + d * .86, .026), cyl(a, a + d * .40, .014, seg=8, mat='engine'), cyl(a + d * .80, b, .023, seg=10, mat='black'), cyl(a - V3(0, .012, 0), a + V3(0, .012, 0), .017, seg=8, mat='steel')]
    # engine
    E_ = lambda c, s, r=.02, m='engine': box(c, s, r, 1, m, 50)
    bd += [E_((.60, 0, .355), (.34, .17, .19), .045), E_((.50, 0, .43), (.16, .15, .10), .03), E_((.60, 0, .262), (.26, .14, .05), .015)]
    bd += [orient(lathe([(0, .0), (.062, 0), (.072, -.008), (.078, -.03), (.078, -.07)], (.685, .135, .355), (0, 1, 0), 20, 'engine', 35)), orient(lathe([(0, .0), (.076, 0), (.088, -.010), (.092, -.03), (.092, -.07)], (.655, -.140, .350), (0, -1, 0), 20, 'engine', 35)), E_((.51, -.105, .345), (.17, .06, .13), .025), E_((.52, .100, .355), (.16, .05, .13), .02), cyl((.685, .137, .355), (.685, .130, .355), .030, seg=12, mat='steel')]
    cy = unit(V3(.30, 0, .95)); c0 = V3(.70, 0, .44); Mx = np.stack([V3(.95, 0, -.30), V3(0, 1, 0), cy], 1)
    bd.append(E_((0, 0, .085), (.095, .095, .17), .01).xf(Mx, c0))
    for k in range(7): w = .150 if k < 6 else .160; bd.append(box((0, 0, .018 + k * .0225), (w, w + .012, .0065), .003, 1, 'engine').xf(Mx, c0))
    bd.append(E_((0, 0, .190), (.125, .125, .05), .015).xf(Mx, c0)); bd.append(cyl(c0 + cy * .185 + V3(.03, .05, 0), c0 + cy * .215 + V3(.05, .10, 0), .008, seg=6, mat='rubber'))
    bd += [cyl((.62, 0, .60), (.52, 0, .60), .026, seg=10, mat='engine'), box((.44, 0, .585), (.13, .15, .15), .03, 1, 'black')]
    # exhaust on the right
    ex = spline([(.795, -.03, .575), (.86, -.06, .54), (.875, -.10, .42), (.84, -.135, .30), (.72, -.15, .235), (.50, -.16, .235), (.30, -.165, .255)], 4); bd.append(tube(ex, .0165, 7, 'chrome'))
    a = V3(.33, -.168, .252); d = unit(V3(-1, -.03, .13)); bd.append(orient(lathe([(0, 0), (.018, 0), (.040, .05), (.044, .08), (.045, .46), (.041, .50), (.024, .515), (.022, .505), (0, .50)], a, d, 14, 'chrome', 35))); bd.append(box((0, 0, 0), (.22, .006, .045), .002, 1, 'black').move(.12, -.216, .285).rot('y', 7.4, (.12, -.216, .285)))
    # tank: closed cage
    ring = lambda x, w, zb, zt, k=.5: [(x, 0, zt), (x, w * .62, zt - .008), (x, w * .98, zt - .055 - .02 * k), (x, w, (zb + zt) / 2 - .01), (x, w * .80, zb + .012), (x, w * .35, zb)]
    rs = [ring(.425, .055, .775, .835), ring(.44, .088, .765, .865), ring(.54, .118, .745, .925), ring(.68, .148, .735, .972), ring(.82, .150, .74, .985), ring(.925, .125, .765, .962), ring(.962, .078, .79, .915)]
    V = []; F = []; m = 11
    for r in rs: V += [p for p in r] + [(x, -y, z) for x, y, z in r[:0:-1]]
    V = np.array(V); 
    for i in range(len(rs) - 1):
        for k in range(m): l = (k + 1) % m; F.append((i * m + k, i * m + l, (i + 1) * m + l, (i + 1) * m + k))
    F += [tuple(range(m))[::-1], tuple((len(rs) - 1) * m + k for k in range(m))]; bd.append(blob(V, F, 2, 'paint2', fit=True))
    bd += [orient(lathe([(0, .016), (.022, .015), (.030, .010), (.032, 0), (.032, -.02)], (.775, 0, .982), (.0, 0, 1), 18, 'chrome', 40)), cyl((.775, 0, .990), (.775, 0, 1.0), .008, seg=8, mat='black')]
    # a number on a square, on both sides of the tank (training number, not a plate)
    NM = V3(.735, .1555, .868); nn = unit(V3(.02, 1, .20)); K4 = 1.15
    for sg in (1, -1):
        q = V3(NM[0], NM[1] * sg, NM[2]); no = V3(nn[0], nn[1] * sg, nn[2]); ri = unit(np.cross(V3(0, 0, 1), no)); up = np.cross(no, ri); bd.append(plate(rpoly([(-.056, -.050), (.050, -.054), (.056, .046), (-.050, .050)], .012, 3) * K4, (q + no * .003, ri, up), .012, 'disc4'))
        four = [[(-.030, -.016), (.030, -.016), (.030, -.004), (-.030, -.004)], [(.006, -.034), (.019, -.034), (.019, .034), (.006, .034)], [(-.030, -.006), (-.017, -.006), (.012, .034), (-.004, .034)]]
        for k, P4 in enumerate(four): bd.append(plate(np.array(P4, float) * K4, (q + no * (.0042 + k * .0002), ri, up), .001, 'white'))
    # seat, side covers, tail
    def sect(x, w, zb, zt): return [(x, 0, zt), (x, w * .7, zt - .004), (x, w, zt - .028), (x, w * .96, zb + .008), (x, w * .7, zb)]
    def closed(rs, mat, lv=2):
        V = []; F = []; m = 2 * len(rs[0]) - 1
        for r in rs: V += list(r) + [(x, -y, z) for x, y, z in r[:0:-1]]
        for i in range(len(rs) - 1):
            for k in range(m): l = (k + 1) % m; F.append((i * m + k, i * m + l, (i + 1) * m + l, (i + 1) * m + k))
        F += [tuple(range(m))[::-1], tuple((len(rs) - 1) * m + k for k in range(m))]; return blob(np.array(V), F, lv, mat, fit=True)
    bd.append(closed([sect(-.375, .070, .795, .845), sect(-.35, .098, .785, .868), sect(-.18, .122, .765, .862), sect(-.02, .130, .75, .832), sect(.15, .128, .74, .800), sect(.34, .100, .745, .802), sect(.455, .066, .765, .826), sect(.475, .050, .775, .820)], 'black', 1))
    bd += both(tube(spline([(-.36, .098, .795), (-.18, .124, .772), (0, .132, .756), (.2, .124, .748), (.36, .098, .756)], 3), .0035, 4, 'steel'))
    side_ = rpoly([(.40, .735), (.10, .725), (.02, .66), (.12, .55), (.30, .52), (.385, .60)], .03, 3); bd += both(plate(side_[:, :] * [-1, 1], ((0, .128, 0), (-1, 0, 0), (0, 0, 1)), .02, 'black', .010), plate(rpoly([(-.36, .665), (-.10, .655), (-.06, .69), (-.38, .705)], .01, 2), ((0, .1295, 0), (-1, 0, 0), (0, 0, 1)), .003, 'paint2'))
    tl = [(.06, .735), (-.18, .745), (-.40, .80), (-.44, .845), (-.38, .86), (-.18, .80), (.02, .765)]; bd += both(plate(rpoly([(-x, z) for x, z in tl], .02, 3), ((0, .115, 0), (-1, 0, 0), (0, 0, 1)), .02, 'paint2', .007)); bd.append(pad((-.385, 0, .800), (.12, .21, .080), .03, 'paint2'))
    bd += both(tube(spline([(.02, .140, .70), (-.14, .148, .845), (-.22, .150, .885), (-.42, .140, .900), (-.50, .10, .905), (-.515, .0, .905)], 4), .0085, 6, 'alloy'), tube([(-.24, .150, .885), (-.24, .0, .885)], .006, 5, 'alloy'), tube([(-.34, .146, .893), (-.34, .0, .893)], .006, 5, 'alloy'), tube([(-.44, .135, .900), (-.44, .0, .900)], .006, 5, 'alloy'), tube([(-.42, .140, .900), (-.36, .10, .79)], .0065, 5, 'alloy'))
    bd.append(fender((0, 0, R), R + .062, .125, 62, 176, 'paint2', 10)); bd += [box((-.362, 0, .72), (.04, .11, .16), .01, 1, 'black').rot('y', 12, (-.372, 0, .72)), box((-.345, 0, .37), (.010, .13, .17), .003, 1, 'rubber').rot('y', -4, (-.345, 0, .37))]
    bd += [box((-.440, 0, .790), (.05, .12, .065), .015, 1, 'black'), box((-.464, 0, .790), (.022, .105, .052), .010, 2, 'tail')]
    bd += [plate(rpoly([(-.095, -.065), (.095, -.065), (.095, .065), (-.095, .065)], .01, 2), ((-.405, 0, .645), (0, -1, 0), unit(V3(.22, 0, 1))), .004, 'plate_r'), box((-.392, 0, .645), (.014, .20, .14), .004, 1, 'black').rot('y', 12, (-.392, 0, .645))]
    bd += both(ind((-.40, .150, .742), 0))
    # chain guard, pegs, pedals, stand
    bd += [tube([(.50, .118, .40), (.25, .122, .385), (.0, .125, .365), (-.06, .125, .345)], .024, sect=[(-.35, -1), (.35, -1), (.35, 1), (-.35, 1)], mat='alloy', up=(0, 0, 1)), tube([(.50, .112, .30), (.0, .112, .245)], .006, 4, 'steel'), cyl((0, .10, R), (0, .128, R), .098, .090, 22, 'alloy', .004)]
    bd += both(cyl((.335, .10, .30), (.335, .165, .295), .009, seg=8, mat='steel'), cyl((.335, .165, .295), (.335, .255, .295), .0145, seg=10, mat='rubber', bevel=.003), cyl((.02, .12, .36), (.02, .20, .37), .010, seg=8, mat='rubber'))
    bd += [tube([(.42, .155, .285), (.56, .17, .275)], .007, 6, 'steel'), cyl((.57, .15, .278), (.57, .205, .278), .009, seg=8, mat='rubber'), tube([(.335, -.155, .28), (.47, -.20, .265), (.565, -.205, .285)], .008, 6, 'steel'), box((.575, -.21, .29), (.05, .05, .012), .004, 1, 'steel'), tube([(.40, .13, .24), (.22, .22, .185), (.10, .24, .175)], .009, 6, 'black')]
    # =============== rider
    hip = V3(.075, 0, .925); ch = V3(.165, 0, 1.25)
    tor = [ellip((.07, 0, .93), (.135, .165, .115)), ellip((.10, 0, 1.06), (.120, .158, .15)), ellip((.150, 0, 1.225), (.125, .180, .15)), caps((.185, .135, 1.335), (.185, -.135, 1.335), .058), caps((.19, 0, 1.33), (.215, 0, 1.43), .055)]
    vt = organic(tor, .014, 5, 560, 'vest', folds(.005, .6)); pt = Patch(None, *weld(vt)); sb = Sub(pt, type('q', (), dict(A=None, T=None, AN=None, tree=None)))
    vx = unit(V3(.22, 0, 1.)); bands = ((1.005, 1.045), (1.125, 1.165))
    for lo, hi in bands:
        for z in (lo, hi): sb.cut((0, 0, z), (-.12, 0, 1))
        sb.retag(lambda c, lo=lo, hi=hi: ((c[:, 2] - .12 * c[:, 0]) > lo) & ((c[:, 2] - .12 * c[:, 0]) < hi), 'strip')
    for s in (1, -1):
        for y in (.085, .120): sb.cut((0, s * y, 0), (0, 1, 0))
        sb.retag(lambda c, s=s: (c[:, 1] * s > .085) & (c[:, 1] * s < .120) & (c[:, 2] > 1.17), 'strip')
    sb.cut((0, 0, 1.385), (0, 0, 1)); sb.retag(lambda c: c[:, 2] > 1.385, 'jacket'); sb.cut((0, 0, .885), (0, 0, 1)); sb.retag(lambda c: c[:, 2] < .885, 'jacket')
    rd += [sb.geo('paint', 'jacket'), sb.geo('strip'), sb.geo('jacket')]
    rd += both(organic(limb([(.185, .172, 1.325), (.30, .265, 1.235), el], [.057, .052, .048]), .011, 3, 250, 'jacket', folds(.004)))
    leg = limb([(.075, .085, .905), (.30, .170, .885), (.535, .205, .800)], [.098, .088, .064]) + limb([(.535, .205, .800), (.455, .215, .60), (.335, .220, .375)], [.063, .060, .046])
    rd += both(organic(leg, .012, 4, 500, 'jeans', folds(.004, 1.1)))
    boot = [caps((.315, .220, .42), (.31, .222, .345), .044, .046), caps((.29, .222, .335), (.46, .232, .325), .038, .030), ellip((.475, .233, .322), (.055, .042, .030))]; rd += both(organic(boot, .009, 3, 260, 'boot'), plate(rpoly([(.245, .186), (.52, .195), (.53, .27), (.25, .262)], .03, 3), ((0, 0, .294), (1, 0, 0), (0, 1, 0)), .018, 'rubber'))
    # helmet
    hc = V3(.225, 0, 1.545); hp = [ellip(hc, (.142, .122, .136), seg=24), ellip(hc + V3(.050, 0, -.060), (.105, .098, .082), seg=24), ellip(hc + V3(-.02, 0, -.05), (.12, .108, .10), seg=24)]
    hel = organic(hp, .012, 4, 700, 'helmet'); pt = Patch(None, *weld(hel)); sb = Sub(pt, type('q', (), dict(A=None, T=None, AN=None, tree=None)))
    vis = lambda e: rpoly([(-.150 - e, 1.505 - e), (.150 + e, 1.505 - e), (.150 + e, 1.598 + e), (-.150 - e, 1.598 + e)], .03, 4); fx = (V3(0, 1, 0), V3(0, 0, 1))
    front = lambda c: c[:, 0] > hc[0] + .030
    sb.cut((hc[0] + .030, 0, 0), (1, 0, 0)); sb.cut((0, 0, 1.500), (0, 0, 1)); sb.cut((0, 0, 1.600), (0, 0, 1)); sb.retag(lambda c: (c[:, 0] > hc[0] + .030) & (c[:, 2] > 1.500) & (c[:, 2] < 1.600), 'visor')
    rd += [sb.geo('paint', 'helmet'), sb.geo('visor')]; rd += both(cyl(hc + V3(.02, .112, .004), hc + V3(.02, .132, .004), .022, seg=12, mat='black', bevel=.004)); rd.append(tube([hc + V3(.1 * math.cos(a) * 1.1, .098 * math.sin(a), -.128) for a in np.linspace(0, 2 * math.pi, 16, endpoint=False)], .012, 6, 'black', closed=True))
    rd += [box((.192, 0, 1.40), (.13, .12, .07), .03, 1, 'jacket')]
    rd = [g.on('rider') for g in flat(rd)]
    wf = [g.move(1.35, 0, RF).on('wheel_f') for g in wheel(RF, .078, .268)]; wr = [g.move(0, 0, R).on('wheel_r') for g in wheel(R, .104, .225, .085)]
    piv = dict(steer=PIV, moto_hands=PIV, moto_face=PIV, mirror_left=PIV, mirror_right=PIV, wheel_f=(1.35, 0, RF), wheel_r=(0, 0, R)); return flat(bd) + st + hn + rd + wf + wr, piv

if __name__ == '__main__':
    import pickle
    reset(); g, piv = moto(); gr = gather(g); sh = ao_colors(gr, ()); a = (GL @ AX).round(5).tolist()
    ex = {k: dict(axis=a) for k in ('steer', 'moto_hands', 'moto_face', 'mirror_left', 'mirror_right')}
    write_glb(os.path.join(OUT, 'moto.glb'), gr, sh, piv, ex); pickle.dump((gr, sh, piv), open(WORK + '/moto.pkl', 'wb'))
