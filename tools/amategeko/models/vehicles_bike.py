"""A bicycle of the kind seen in Kigali with a grown-up rider: roadster frame, mudguards, chain guard, carrier, bell, reflectors; no maker's name.
Writes assets/models/traffic-bike.glb: lod0, lod1 (frame, upper body, head with helmet), lod2 (everything, still), a load on the carrier for each
(pas0, pas1, pas2: jerrycans and a sack) and what moves: wheel_f, wheel_r, crank, ped_l/r, thigh_l/r, shin_l/r, foot_l/r (bent in ground3d.js, bike_).
Sizes are of a usual 28 inch roadster. Run: python vehicles_bike.py [look]"""
import vehicles_far as F
from vehicles_far import *
import vehicles_moto as M
from vehicles_moto import ellip, caps, limb, folds, hand, fender
MATS['skin'] = dict(kind='lit', color=(.075, .036, .021), rough=.62); MATS['sack'] = dict(kind='lit', color=(.52, .49, .42), rough=.95); MATS['can'] = dict(kind='lit', color=(.62, .37, .02), rough=.5); MATS['sole'] = dict(kind='lit', color=(.30, .30, .29), rough=.8)
MATS['jeans'] = dict(kind='lit', color=(.030, .036, .055), rough=.95); MATS['eye'] = dict(kind='lit', color=(.36, .33, .30), rough=.2); MATS['red_'] = dict(kind='lit', color=(.45, .012, .012), rough=.25); MATS['shell'] = dict(kind='lit', color=(.60, .61, .62), rough=.3)
R = .345; WB = 1.10; BB = V3(.445, 0, .290); CR = .170; HIP = V3(.205, .088, .975); L1 = .435; L2 = .430; FY = .128                    # wheel, wheel base, bottom bracket, crank, hip joint, thigh, shin, how far out the pedal is
SEAT = V3(.215, 0, .900); HEAD = V3(.905, 0, .880); HL = V3(.945, 0, .765)
def frame():
    o = []; t = lambda a, b, r, m='paint2', s=10: o.append(cyl(a, b, r, seg=s, mat=m)); st = unit(SEAT - BB)
    t(BB, SEAT - st * .06, .0155); t(BB, HL + V3(-.005, 0, .012), .0165); t(SEAT - st * .075, HEAD - V3(.004, 0, .022), .0145); t(HL - unit(HEAD - HL) * .012, HEAD + unit(HEAD - HL) * .012, .0205, s=12); t(BB - V3(0, .036, 0), BB + V3(0, .036, 0), .022, s=12)
    for s in (1, -1):
        o.append(tube(spline([BB + V3(-.02, .022 * s, 0), V3(.24, .040 * s, .305), V3(0, .060 * s, R)], 4), .0095, 7, 'paint2')); o.append(tube([SEAT + V3(.006, .016 * s, -.085), V3(0, .060 * s, R)], .0078, 7, 'paint2'))
        o.append(tube(spline([HL + V3(.012, .042 * s, -.03), V3(1.01, .052 * s, .60), V3(1.052, .054 * s, .43), V3(WB, .054 * s, R)], 4), [.0125, .012, .011, .0105, .010, .0098, .0095, .009, .0085, .0082, .008, .0078, .0076][:len(spline([HL, HL, HL, HL], 4))], 8, 'paint2')); o.append(cyl((0, .052 * s, R), (0, .074 * s, R), .0095, seg=7, mat='chrome')); o.append(cyl((WB, .046 * s, R), (WB, .066 * s, R), .0085, seg=7, mat='chrome'))
    o.append(box(HL + V3(.012, 0, -.022), (.046, .105, .024), .008, 1, 'chrome')); t(SEAT - st * .08, SEAT - st * .002, .0125, 'chrome')
    # saddle: wide, with springs
    o.append(softbox(SEAT + V3(-.045, 0, .022), (.17, .185, .052), 2, 'black')); o.append(softbox(SEAT + V3(.085, 0, .024), (.19, .062, .042), 2, 'black')); o += both(M.spring(SEAT + V3(-.09, .052, -.050), SEAT + V3(-.09, .052, .006), .016, 4))
    # stem, handlebar swept back, grips, brake levers, bell
    top = HEAD + unit(HEAD - HL) * .115 + V3(.02, 0, .010); t(HEAD, HEAD + unit(HEAD - HL) * .105, .0115, 'chrome'); t(HEAD + unit(HEAD - HL) * .10, top, .012, 'chrome')
    hb = spline([top, top + V3(.012, .06, .006), top + V3(.018, .15, .038), top + V3(-.025, .235, .045), GE - GD * .11, GE], 4); o.extend(both(tube(hb, .0112, 8, 'chrome'), cyl(GE - GD * .115, GE + GD * .004, .0160, seg=12, mat='rubber')))
    f = unit(np.cross(GD, V3(0, 0, 1))); f = f if f[1] > 0 else -f; lv = GE - GD * .135; o.extend(both(tube(spline([lv, lv + f * .040 - V3(0, 0, .018), lv + f * .048 + GD * .05 - V3(0, 0, .026), lv + f * .046 + GD * .115 - V3(0, 0, .026)], 3), .0050, 5, 'chrome')))
    o.append(ellip((0, 0, 0), (.026, .026, .018), seg=10).paint('chrome').move(*(top + V3(.012, .085, .028)))); o += [tube(spline([lv * [1, k, 1] + V3(.03, 0, -.01), V3(1.03, k * .10, .98), V3(1.02, 0, .86), V3(1.035, k * .02, .72)], 4), .0032, 4, 'black') for k in (1, -1)]
    # mudguards with stays, chain guard, carrier with a stand, reflectors
    o += [fender((0, 0, R), R + .020, .060, 28, 200, 'paint2', 14, .012), fender((WB, 0, R), R + .020, .060, 28, 196, 'paint2', 14, .012)]
    for x in (0, WB): o += both(tube([(x, .058, R), (x + (R + .02) * math.cos(rad(168)), .029, R + (R + .02) * math.sin(rad(168)))], .0030, 4, 'chrome'))
    o.append(tube([V3(.50, -.052, .335), V3(.44, -.052, .352), V3(.18, -.056, .385), V3(.0, -.060, .385)], .022, sect=[(-.25, -1), (.25, -1), (.25, 1), (-.25, 1)], mat='paint2', up=(0, 0, 1))); o.append(tube([(BB[0], -.046, BB[2] - .046), (0, -.058, R - .035)], .0035, 4, 'steel'))
    z = R * 2 + .075; o += both(tube([(.13, .058, z), (-.33, .062, z)], .0062, 6, 'black'), tube([(-.02, .064, R + .02), (-.05, .064, z)], .0052, 5, 'black'), tube([(.02, .064, R + .03), (-.22, .062, z)], .0045, 5, 'black')); o += [tube([(x, -.062, z), (x, .062, z)], .0055, 5, 'black') for x in (.13, .02, -.10, -.21, -.33)]
    o += [box((-.338, 0, z - .032), (.010, .078, .042), .003, 1, 'red_'), cyl((WB - .03, 0, .775), (WB - .012, 0, .775), .026, seg=12, mat='shell'), cyl((-.06, .068, .33), (-.12, .13, .055), .006, seg=6, mat='steel')]
    return o
top0 = HEAD + unit(HEAD - HL) * .115 + V3(.02, 0, .010); GE = V3(.752, .286, 1.028); GD = unit(V3(-.80, .32, -.10))
def crank():
    o = [orient(lathe([(0, -.006), (.030, -.006), (.030, .001), (.090, .0015), (.090, -.0015), (.030, -.003)], BB + V3(0, -.046, 0), (0, -1, 0), 22, 'chrome', 30))]
    for s, d in ((1, 1), (-1, -1)): p = BB + V3(CR * d, .072 * s, 0); o += [tube([BB + V3(0, .052 * s, 0), BB + V3(.03 * d, .060 * s, 0), p], [.0125, .0115, .010], 7, 'chrome'), cyl(BB + V3(0, .030 * s, 0), BB + V3(0, .064 * s, 0), .014, seg=8, mat='chrome')]
    return o
def ped(s): c = V3(0, 0, 0); return [cyl((0, 0, 0), (0, s * (FY + .042 - .072), 0), .006, seg=6, mat='steel'), box((0, s * (FY - .072 + .002), 0), (.092, .074, .022), .005, 1, 'rubber')]
def ankle(p, pit): return p + V3(-.098 * math.cos(pit) + .0 * math.sin(pit), 0, .098 * 1.0 + .098 * math.sin(pit) * .0)
def rider():
    o = []; neck = V3(.452, 0, 1.455); sh = V3(.418, .168, 1.408)
    S = []; prof = [(.165, .905, .095, .120), (.185, .950, .122, .152), (.205, 1.000, .122, .154), (.232, 1.060, .112, .144), (.262, 1.120, .108, .142), (.297, 1.185, .113, .152), (.333, 1.250, .119, .163), (.366, 1.310, .118, .170), (.393, 1.360, .104, .168), (.413, 1.398, .084, .142), (.430, 1.428, .064, .086), (.440, 1.446, .052, .058)]
    for x, z, a, b in prof: S.append([V3(x + a * math.cos(q) * .92, b * math.sin(q), z - a * math.cos(q) * .40) for q in np.linspace(0, 2 * math.pi, 28, endpoint=False)])
    tor = [orient(loft(S, 'cloth2', angle=180)), caps((.398, .125, 1.378), (.398, -.125, 1.378), .062)]
    o.append(organic(tor, .010, 4, 1100, 'cloth2', folds(.0060, .9)))
    gc = GE - GD * .055; h, w = hand(gc, GD); h.mat = 'skin'; el = V3(.565, .285, 1.185)
    o += both(organic(limb([sh - V3(.01, .02, 0), sh * .45 + el * .55], [.058, .055]), .009, 3, 260, 'cloth2', folds(.004)), organic(limb([sh * .55 + el * .45, el, w * .55 + el * .45, w], [.041, .037, .034, .026]), .008, 3, 260, 'skin'), h)
    # head: neck, skull, jaw, brow, nose, lips, ears
    c = V3(.505, 0, 1.592); E = lambda x, y, z, a, b, d, **k: ellip(c + V3(x, y, z), (a, b, d), seg=20, **k)
    hd = [caps(neck - V3(.02, 0, .02), c + V3(-.030, 0, -.075), .060, .056), E(-.018, 0, .030, .100, .077, .092), E(.030, 0, -.040, .058, .058, .070), E(.052, 0, -.078, .032, .036, .026), E(.070, 0, .012, .018, .050, .014), caps(c + V3(.084, 0, .002), c + V3(.106, 0, -.034), .009, .0135), E(.094, 0, -.036, .013, .021, .010), E(.086, 0, -.060, .014, .024, .0085), E(.084, 0, -.073, .013, .021, .0085)] + [E(.056, .036 * s, -.026, .028, .024, .024) for s in (1, -1)]
    o.append(organic(hd, .0052, 3, 1500, 'skin')); o += both(ellip((0, 0, 0), (.016, .007, .030), seg=10).paint('skin').move(*(c + V3(-.012, .078, -.012))), ellip((0, 0, 0), (.0085, .0115, .0062), seg=10).paint('eye').move(*(c + V3(.0755, .031, -.007))), ellip((0, 0, 0), (.0045, .0055, .0056), seg=8).paint('black').move(*(c + V3(.0815, .031, -.007))), tube(spline([c + V3(.086, .014, .010), c + V3(.083, .032, .016), c + V3(.070, .050, .010)], 3), .0038, 5, 'black'))
    o.append(organic([E(-.026, 0, .022, .101, .079, .090), E(-.06, 0, -.02, .062, .066, .06)], .009, 3, 260, 'hair'))
    # helmet: shell with raised ribs and dark openings, straps
    hc = c + V3(-.010, 0, .036); S = []
    for a in np.linspace(0, math.pi / 2 * .98, 9): S.append([hc + V3(.146 * math.cos(a) * math.cos(b), .108 * math.cos(a) * math.sin(b), .098 * math.sin(a) - .012 * (1 - math.cos(b)) * math.cos(a) * .9) for b in np.linspace(0, 2 * math.pi, 24, endpoint=False)])
    o.append(orient(loft(S, 'cloth2', angle=70)))
    for y in (-.052, 0, .052): o.append(tube([hc + V3(.142 * math.cos(a), y, .098 * math.sin(a) * (1 - abs(y) * 2.3) - .004) * [1, 1, 1] for a in np.linspace(.30, math.pi - .35, 9)], [.003, .009, .011, .011, .011, .011, .011, .009, .003], 6, 'black', sect=[(-1, -.35), (1, -.35), (1, .35), (-1, .35)], up=(0, 1, 0)))
    o += both(tube([c + V3(.045, .074, .036), c + V3(.030, .062, -.072), c + V3(.040, .012, -.108)], .0045, 4, 'black'), tube([c + V3(-.045, .077, .036), c + V3(.028, .064, -.068)], .0045, 4, 'black'))
    return o
MATS['hair'] = dict(kind='lit', color=(.010, .009, .009), rough=.95)
def leg(s):
    """Hanging straight down from the joint at 0,0,0; the foot points forward. A little outward from hip to pedal."""
    d = (FY - HIP[1]) / 2 * s
    th = organic(limb([(0, 0, .02), (.012, d * .4, -L1 * .45), (0, d, -L1)], [.094, .082, .062]), .010, 4, 420, 'jeans', folds(.004, 1.1))
    sh = organic(limb([(0, 0, 0), (-.022, d * .4, -L2 * .35), (-.004, d * .9, -L2 * .80)], [.061, .058, .046]), .009, 4, 380, 'jeans', folds(.0035, 1.2)); sk = cyl((-.003, d * .9, -L2 * .72), (0, d, -L2), .033, .030, 10, 'eye')
    ft = [organic([caps((-.012, 0, .008), (-.018, 0, -.040), .040, .040), caps((0, 0, -.040), (.120, s * .008, -.058), .036, .031), ellip((.150, s * .010, -.060), (.050, .038, .026))], .008, 3, 320, 'boot'), plate(rpoly([(-.062, -.034), (.13, -.040), (.198, -.018), (.198, .022), (.13, .044), (-.062, .034)], .02, 3), ((0, s * .004, -.077), (1, 0, 0), (0, 1, 0)), .016, 'sole')]
    return [th], [sh, sk], ft
def solve(p):
    """Hip to ankle p (side view): angle of thigh and shin from hanging down, forward is plus."""
    h = V3(HIP[0], 0, HIP[2]); v = p - h; D = min(L1 + L2 - .003, math.hypot(v[0], v[2])); a = math.atan2(v[0], -v[2]); b = math.acos((L1 * L1 + D * D - L2 * L2) / (2 * L1 * D)); t = a + b; k = h + V3(math.sin(t) * L1, 0, -math.cos(t) * L1); return t, math.atan2(p[0] - k[0], -(p[2] - k[2])), k
def posed(phi=0.):
    """The legs where they are at one moment, for the far form and the pictures."""
    o = []
    for s, d in ((1, 1), (-1, -1)):
        q = BB + V3(CR * math.cos(phi) * d, 0, -CR * math.sin(phi) * d); an = q + V3(-.105, 0, .098); t, u, k = solve(an); A, B, C = leg(s); y = V3(0, 1, 0)
        o += [g.copy().rot('y', -math.degrees(t)).move(HIP[0], HIP[1] * s, HIP[2]) for g in A] + [g.copy().rot('y', -math.degrees(u)).move(k[0], HIP[1] * s + (FY - HIP[1]) / 2 * s, k[2]) for g in B] + [g.copy().move(an[0], FY * s, an[2]) for g in C] + [g.copy().move(q[0], .072 * s, q[2]) for g in ped(s)]
    return o
def load():
    z = R * 2 + .085; can = lambda y: [box((0, 0, 0), (.27, .150, .345), .035, 2, 'can', 60).move(-.13, y, z - .10), cyl((-.04, y, z + .07), (-.035, y, z + .105), .022, seg=10, mat='black'), tube(spline([(-.20, y, z + .07), (-.18, y, z + .115), (-.10, y, z + .115), (-.08, y, z + .07)], 3), .011, 6, 'can')]
    return can(.150) + can(-.150) + [organic([ellip((-.10, 0, z + .115), (.25, .17, .11), seg=20), ellip((-.26, .03, z + .12), (.10, .13, .09), seg=16)], .012, 5, 520, 'sack', folds(.006, .7)), tube(spline([(-.10, -.20, z - .02), (-.10, -.17, z + .15), (-.10, 0, z + .232), (-.10, .17, z + .15), (-.10, .20, z - .02)], 4), .005, 5, 'black')]
def bike(out=None):
    MATS['paint'] = dict(kind='paint', color=(.02, .045, .12), rough=.3); MV = {}; piv = dict(wheel_f=(WB, 0, R), wheel_r=(0, 0, R), crank=tuple(BB)); ph = .9
    src = {}
    def add(k, gs, moving=True):
        g = gather([x.on('body') for x in flat(gs)]); sd = ao_colors(g, (), rays=14)
        for (n, m), (P, N, U) in g.items(): src.setdefault((k, {'paint2': 'paint'}.get(m, m)), []).append((P, U * 0, sd[(n, m)]))
    add('body', frame() + rider() + [x for x in posed(ph) if x.mat == 'none']); add('pas', load())
    for s, n in ((1, 'l'), (-1, 'r')):
        A, B, C = leg(s)
        for k, gs in (('thigh_', A), ('shin_', B), ('foot_', C), ('ped_', ped(s))): add(k + n, gs)
    add('crank', crank()); src = {k: tuple(np.concatenate(z) for z in zip(*v)) for k, v in src.items()}; print({k: len(v[0]) // 3 for k, v in src.items()})
    q = dict(wb=WB, ro=R); forms = []; W8 = dict(cloth2=1.2, skin=1.5, eye=2, paint=1.1, chrome=.7, black=.7, sole=1.5)
    for D, (a, c, small) in enumerate(((4300, 800, .012), (1900, 420, .03), (420, 170, .07))):
        out = {}; pt = lambda e, v: out.__setitem__(e, v if e not in out else tuple(np.concatenate([x, y]) for x, y in zip(out[e], v)))
        for n, cnt in (('body', a), ('pas', c)):
            for k, v in fit({k: v for k, v in src.items() if k[0] == n}, cnt, W8, small).items(): pt(('pas%d' % D if n == 'pas' else 'body', k[1]), v)
        if D == 0:
            for n in ('crank', 'ped_l', 'ped_r', 'thigh_l', 'thigh_r', 'shin_l', 'shin_r', 'foot_l', 'foot_r'):
                for k, v in fit({k: v for k, v in src.items() if k[0] == n}, 520 if n == 'crank' else 60 if n[0] == 'p' else 360, W8, 0).items(): pt((n, k[1]), v)
        if D == 2:
            g = gather([x.on('body') for x in flat(posed(ph))]); sd = ao_colors(g, (), rays=8); s2 = {k: (P, U * 0, sd[k]) for k, (P, N, U) in g.items()}
            for k, v in fit(s2, 200, W8, .05).items(): pt(('body', k[1]), v)
        if D != 1:
            for nm, x in (('wheel_f', WB), ('wheel_r', 0)):
                w_ = gather([p.move(x, 0, R) for p in spoked(R, .044, .305, D)]); sd2 = ao_colors(w_, (), rays=8)
                for k, (P, N, U) in w_.items(): pt((nm if D == 0 else 'body', k[1]), (P, N, U * 0, sd2[k]))
        forms.append(pack(out, q)); print(D, {k: len(v[0]) // 3 for k, v in forms[-1].items()})
    MATS['paint2'].pop('map', None); T.write(os.path.join(OUT, 'traffic-bike.glb'), forms, piv)
def look():
    gs = [g.on('body') for g in flat(frame() + rider() + posed(.9) + [x.rot('y', -math.degrees(.9), BB) for x in crank()] + load())] + [p.move(x, 0, R).on('body') for x in (0, WB) for p in spoked(R, .044, .305, 0)]
    s = reset(); s.render.threads = 4; gr = gather(gs); MATS['cloth2']['color'] = (.10, .20, .42); to_scene(gr, None, (.02, .045, .12)); world(); fs = []
    for i, (e, l, le) in enumerate((((2.6, 2.6, 1.5), (.45, 0, .85), 50), ((.45, 4.2, 1.1), (.45, 0, .85), 50), ((-2.6, 2.4, 1.6), (.35, 0, .85), 50), ((1.55, .75, 1.75), (.47, 0, 1.47), 60))): p = '/tmp/work/out/bk%d.png' % i; shoot(p, e, l, le, (760, 760), 12); fs.append(p)
    sheet(fs, '/tmp/work/out/bk.png', 4)
if __name__ == '__main__': reset(); look() if 'look' in sys.argv else bike()
