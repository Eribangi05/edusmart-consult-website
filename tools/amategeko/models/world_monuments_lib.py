"""Figures on the islands of the roundabouts, as smooth solids (signed distances): x forward, y left, z up, metres.
Plain forms of our own after openly published photographs that were only looked at; not copies of the sculptures."""
import os, math, bpy, numpy as np
exec(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'world_examiner.py')).read().split('\n# ---------- the body')[0].replace('from world_common import *', ''))      # smin, ell, cap, nets ...
def gorilla(hx=0., hz=0., yaw=0., male=1.):
    """on its four limbs, leaning on the knuckles. hx, hz: the head further forward or up; yaw: turned to its left (degrees); male: 1 with the high crown"""
    c, s = math.cos(math.radians(yaw)), math.sin(math.radians(yaw)); N = V3(.32, 0, 1.10)
    def f(P0):
        Q = P0.copy(); Q[:, 1] = np.abs(Q[:, 1]); y = Q[:, 1]
        # body: broad shoulders, a hollow back, round hips, heavy belly
        d = smin(ell(Q, (-.60, 0, .70), (.31, .30, .30)), cap(Q, (-.48, 0, .74), (.10, 0, .90), .285, .335), .12); d = smin(d, ell(Q, (.16, 0, 1.00), (.34, .36, .32)), .12); d = smin(d, ell(Q, (-.12, 0, .60), (.40, .27, .22)), .10)
        d = smin(d, ell(Q, (-.66, .13, .70), (.24, .18, .26)), .05)
        # legs, short and bent
        l = smin(cap(Q, (-.56, .21, .66), (-.34, .30, .38), .205, .135), cap(Q, (-.34, .30, .38), (-.56, .30, .12), .125, .078), .07); l = smin(l, ell(Q, (-.45, .31, .055), (.17, .078, .058)), .05)
        for k in range(4): l = smin(l, cap(Q, (-.35, .265 + .032 * k, .045), (-.265 - .015 * k, .258 + .037 * k, .030), .026, .019), .016)
        d = smin(d, l, .07)
        # arms: long, thick at the shoulder and again below the elbow
        a = smin(cap(Q, (.20, .30, 1.02), (.25, .405, .60), .175, .118), cap(Q, (.25, .405, .60), (.36, .375, .20), .128, .080), .06); a = smin(a, ell(Q, (.265, .405, .50), (.115, .105, .17)), .05); a = smin(a, ell(Q, (.43, .37, .10), (.105, .082, .075)), .05)
        for k in range(4): a = smin(a, smin(cap(Q, (.49, .313 + .038 * k, .105), (.545 - .008 * abs(k - 1.5), .306 + .042 * k, .055), .030, .026), cap(Q, (.545 - .008 * abs(k - 1.5), .306 + .042 * k, .055), (.475, .31 + .038 * k, .026), .026, .022), .01), .014)
        a = smin(a, cap(Q, (.42, .30, .09), (.50, .275, .045), .028, .020), .02)
        fur = np.sin(Q[:, 2] * 62 + 6 * np.sin(Q[:, 0] * 31) + 5 * np.sin(Q[:, 1] * 37)); k = np.exp(-((Q[:, 0] - .13) / .10) ** 2) * (y > .30) * np.exp(-((Q[:, 2] - .55) / .30) ** 2); a = a - .007 * fur * k       # long hair at the back of the arm
        d = smin(d, a, .07)
        # head, in its own turned frame
        K = 1.30; H = P0 - N; H = np.c_[H[:, 0] * c + H[:, 1] * s, -H[:, 0] * s + H[:, 1] * c, H[:, 2]] - V3(hx, 0, hz); H = H / K; H[:, 1] = np.abs(H[:, 1]); h = H[:, 1]
        d = smin(d, cap(P0, (.16, 0, 1.10), tuple(N + V3(c * (hx + .06), s * (hx + .06), hz + .04)), .29, .225), .12)
        e = smin(ell(H, (.13, 0, .10), (.205, .172, .215)), ell(H, (.03, 0, .17 + .05 * male), (.18, .125, .13 + .04 * male)), .09)                          # skull and crown
        e = smin(e, ell(H, (.10, .10, .00), (.14, .085, .15)), .05)                                                                                        # cheeks
        e = smin(e, smin(cap(H, (.305, 0, .158), (.292, .075, .165), .030, .032), cap(H, (.292, .075, .165), (.235, .135, .140), .032, .026), .01), .030)        # the brow
        e = smin(e, ell(H, (.285, 0, -.010), (.125, .108, .082)), .045); e = smin(e, ell(H, (.265, 0, -.085), (.115, .088, .055)), .030)                           # muzzle and jaw
        e = smin(e, cap(H, (.300, 0, .125), (.365, 0, .065), .026, .032), .025)                                                                          # ridge of the nose
        e = smax(e, -ell(H, (.322, .066, .108), (.042, .036, .026)), .018); e = smin(e, ell(H, (.283, .064, .108), (.026, .026, .022)), .004)                     # eyes in their hollows
        e = smin(e, cap(H, (.392, .018, .068), (.388, .052, .038), .024, .021), .014); e = smax(e, -ell(H, (.420, .030, .046), (.024, .016, .015)), .008)               # nostrils
        lip = np.abs(H[:, 2] + .052 - .10 * h * h * 10 * .35) ; e = e + .013 * np.exp(-(lip / .0085) ** 2) * (H[:, 0] > .24) * (h < .105)                                # the closed mouth
        e = smin(e, smax(ell(H, (.055, .178, .075), (.040, .026, .052)), -ell(H, (.066, .207, .075), (.022, .020, .032)), .008), .012)                             # ears
        g = np.exp(-((H[:, 0] - .07) / .075) ** 2 - ((H[:, 2] + .03) / .13) ** 2) * (h > .09); e = e - .009 * g * np.sin(H[:, 2] * 80 + H[:, 0] * 70 + 2 * np.sin(h * 60))      # tufts on the cheeks
        return smin(d, e * K, .035) - .0035 * waves(P0 * V3(.55, 1, 1), 5, 26)
    return f, (-1.0, -.62, -.02), (1.12 + hx, .62, 1.80 + max(hz, 0))
def infant():
    """sits on the back of its mother and holds on to her head"""
    def f(P):
        Q = P.copy(); Q[:, 1] = np.abs(Q[:, 1]); h = Q[:, 1]
        d = smin(cap(Q, (-.06, 0, .12), (.10, 0, .36), .115, .100), ell(Q, (.12, 0, .37), (.09, .125, .085)), .05)
        d = smin(d, smin(cap(Q, (-.05, .09, .10), (.06, .185, .08), .072, .050), cap(Q, (.06, .185, .08), (-.03, .20, -.12), .048, .034), .03), .035); d = smin(d, ell(Q, (.01, .205, -.15), (.065, .032, .026)), .02)
        d = smin(d, smin(cap(Q, (.13, .125, .37), (.20, .185, .24), .050, .042), cap(Q, (.20, .185, .24), (.34, .135, .22), .042, .030), .025), .03); d = smin(d, ell(Q, (.37, .125, .22), (.045, .032, .022)), .015)
        e = smin(ell(Q, (.20, 0, .53), (.108, .096, .106)), ell(Q, (.285, 0, .485), (.058, .056, .044)), .025); e = smin(e, cap(Q, (.285, 0, .555), (.262, .060, .552), .015, .015), .014); e = smax(e, -ell(Q, (.300, .032, .532), (.022, .018, .013)), .008); e = smin(e, cap(Q, (.322, .010, .518), (.322, .024, .503), .012), .008)
        e = e + .006 * np.exp(-((Q[:, 2] - .470) / .005) ** 2) * (Q[:, 0] > .26) * (h < .05); e = smin(e, ell(Q, (.18, .100, .535), (.022, .016, .028)), .008)
        return smin(d, e, .035)
    return f, (-.2, -.27, -.20), (.42, .27, .66)
def mesh(part, h, tris, face=None):
    """corners, normals and triangles of a solid, made lighter; the normals come from the solid itself and stay smooth.
    face: (x, z, triangles): before x and above z the mesh is made lighter by itself, so that a face keeps its features"""
    fn, lo, hi = part; V, F = nets(fn, lo, hi, h); me = bpy.data.meshes.new('q'); me.from_pydata(V.tolist(), [], F.tolist()); o = bpy.data.objects.new('q', me); bpy.context.scene.collection.objects.link(o); bpy.context.view_layer.objects.active = o
    def lighter(k, t):                                                              # only the corners k may move; t triangles in all
        g = o.vertex_groups.new(name='w'); g.add(np.nonzero(k)[0].tolist(), 1, 'REPLACE'); md = o.modifiers.new('d', 'DECIMATE'); md.ratio = min(1, t / sum(len(p.vertices) - 2 for p in o.data.polygons)); md.use_collapse_triangulate = True; md.vertex_group = 'w'; md.vertex_group_factor = 0
        with bpy.context.temp_override(object=o, active_object=o, selected_objects=[o]): bpy.ops.object.modifier_apply(modifier='d')
        o.vertex_groups.clear()
    here = lambda: np.array([v.co[:] for v in o.data.vertices])
    if face:
        k = (V[:, 0] > face[0]) & (V[:, 2] > face[1]); n = int(k[F].all(1).sum()) * 2; lighter(~k, tris + n); V = here(); k = (V[:, 0] > face[0]) & (V[:, 2] > face[1]); lighter(k, tris + face[2])
    else: lighter(np.ones(len(V), bool), tris)
    V = here(); T = np.array([p.vertices[:] for p in o.data.polygons]); bpy.data.objects.remove(o)
    e = h * .7; G = np.stack([fn(V + np.eye(3)[i] * e) - fn(V - np.eye(3)[i] * e) for i in range(3)], 1); return V, G / np.maximum(np.linalg.norm(G, axis=1), 1e-9)[:, None], T
def cow():
    """a dairy cow, standing, 2.5 m from nose to tail"""
    def f(P):
        Q = P.copy(); Q[:, 1] = np.abs(Q[:, 1]); y = Q[:, 1]
        d = smin(ell(Q, (-.05, 0, 1.00), (.80, .30, .35)), ell(Q, (.50, 0, 1.03), (.38, .245, .36)), .12); d = smin(d, ell(Q, (-.68, 0, 1.10), (.32, .27, .28)), .10); d = smin(d, ell(Q, (-.80, .20, 1.22), (.10, .07, .07)), .08); d = smin(d, cap(Q, (-.85, 0, 1.33), (.62, 0, 1.33), .055), .12)
        d = smin(d, ell(Q, (-.50, 0, .70), (.24, .17, .16)), .07)                                                                      # udder
        for x, yy in ((-.60, .05), (-.44, .06)): d = smin(d, cap(Q, (x, yy + .03, .58), (x, yy + .035, .50), .022, .015), .015)
        for s, x0 in ((1, .55), (-1, -.72)):                                                                                           # forelegs and hind legs
            k = (x0 - .10, .17, .48) if s < 0 else (x0 + .01, .165, .48); d = smin(d, cap(Q, (x0 + .02, .15, .88), k, .155 if s < 0 else .125, .068), .07); foot = (x0 - .04 if s < 0 else x0, .17, .10); d = smin(d, cap(Q, k, foot, .060, .045), .03); d = smin(d, smax(cap(Q, foot, (foot[0] + .035, .17, .03), .055, .068), -Q[:, 2], .01), .012)
        d = smin(d, cap(Q, (.66, 0, 1.12), (1.10, 0, 1.30), .22, .135, (1, .72, 1)), .10); d = smin(d, ell(Q, (.72, 0, .82), (.17, .07, .17)), .08)        # neck and dewlap
        e = smin(ell(Q, (1.20, 0, 1.35), (.165, .125, .145)), cap(Q, (1.26, 0, 1.31), (1.50, 0, 1.17), .105, .080), .05); e = smin(e, ell(Q, (1.53, 0, 1.15), (.070, .088, .070)), .03); e = smax(e, -ell(Q, (1.595, .045, 1.165), (.020, .018, .014)), .008); e = smax(e, -ell(Q, (1.30, .118, 1.375), (.030, .016, .020)), .01); e = smin(e, ell(Q, (1.30, .104, 1.375), (.024, .020, .020)), .004)
        e = smin(e, ell((Q - V3(1.11, .215, 1.40)) @ rot_((1, 0, 0), -14), (0, 0, 0), (.055, .125, .030)), .025); e = smin(e, cap(Q, (1.14, .075, 1.46), (1.17, .135, 1.56), .026, .010), .012); d = smin(d, e, .05)
        d = smin(d, smin(cap(P, (-.97, 0, 1.30), (-1.03, 0, .95), .034, .020), cap(P, (-1.03, 0, .95), (-1.02, .02, .58), .020, .018), .02), .03); return smin(d, ell(P, (-1.02, .02, .50), (.035, .035, .11)), .02)
    return f, (-1.15, -.42, -.02), (1.68, .42, 1.64)
def rot_(ax, deg): a = V3(*ax); t = math.radians(deg); K = np.array([[0, -a[2], a[1]], [a[2], 0, -a[0]], [-a[1], a[0], 0]]); return np.eye(3) + math.sin(t) * K + (1 - math.cos(t)) * K @ K
def hide(c):                                                                        # black patches on white; the face dark with a white blaze, pink udder
    w = waves(c[None] * V3(1, .8, 1), 74, 4.3, 5)[0]
    if (.56 < c[2] < .74 and -.72 < c[0] < -.28 and abs(c[1]) < .125) or (.48 < c[2] <= .56 and -.64 < c[0] < -.40): return (.62, .42, .36)
    if c[2] < .09 or c[0] > 1.545: return (.045, .040, .040)
    if c[0] > 1.0: return (.80, .78, .73) if abs(c[1]) < .045 and c[2] > 1.2 else (.022, .022, .024)
    if c[2] < .55: return (.80, .78, .73)
    return (.022, .022, .024) if w > -.10 else (.80, .78, .73)
def miner():
    """a miner sitting on a rock, his pan on his knee, two ingots in the raised right hand. One solid for each colour; the seat is at 0"""
    HIP, KL, FL, KR, FR, SHR, ER_, HR, SHL, EL_, HL = (0, .0, .06), (.44, .17, .09), (.43, .19, -.36), (.42, -.20, -.08), (.76, -.36, -.40), (.0, -.205, .50), (.03, -.43, .60), (.10, -.45, .88), (.0, .205, .50), (.10, .34, .27), (.40, .30, .17); PAN = V3(.43, .10, .215); tilt = rot_((0, 1, 0), 10) @ rot_((1, 0, 0), 6)
    fold = lambda P, k, f: waves(P, k, f) * .008
    def trousers(P):
        d = smin(ell(P, (-.02, 0, .08), (.16, .175, .15)), ell(P, (.0, 0, .24), (.125, .155, .16)), .06)
        for s, k, f in ((1, KL, FL), (-1, KR, FR)): a = (.02, .09 * s, .05); d = smin(d, smin(cap(P, a, k, .105, .078), cap(P, k, tuple(V3(*k) + (V3(*f) - V3(*k)) * .62), .078, .070), .04), .05)
        bib = smax(smax(ell(P, (.0, 0, .33), (.135, .172, .24)), .03 - P[:, 0], .01), np.maximum(P[:, 2] - .43, np.abs(P[:, 1]) - .115), .01); d = np.minimum(d, bib)
        for s in (-1, 1):
            for a, b in (((.125, .09, .42), (.075, .115, .545)), ((.075, .115, .545), (-.02, .115, .585)), ((-.02, .115, .585), (-.115, .05, .46)), ((-.115, .05, .46), (-.125, -.06, .26))): d = np.minimum(d, cap(P, m_(a, s), m_(b, s), .024, sq=(1, 1, 1)))
        return d + fold(P, 81, 16)
    def shirt(P): d = smin(ell(P, (.0, 0, .27), (.115, .145, .20)), ell(P, (.0, 0, .42), (.118, .172, .16)), .06); return smin(d, cap(P, (-.005, -.13, .52), (-.005, .13, .52), .062), .05)
    def skin(P):
        d = cap(P, (-.005, 0, .54), (.02, 0, .66), .058, .053); d = smin(d, ell(P, (.03, 0, .745), (.088, .073, .10)), .03); d = smin(d, ell(P, (.065, 0, .695), (.048, .050, .045)), .03); Q = P.copy(); Q[:, 1] = np.abs(Q[:, 1])
        d = smin(d, cap(Q, (.118, 0, .760), (.136, 0, .722), .009, .016), .012); d = smin(d, cap(Q, (.105, .012, .775), (.095, .050, .775), .012), .012); d = smax(d, -ell(Q, (.118, .030, .752), (.016, .016, .010)), .008); d = smin(d, ell(Q, (.108, 0, .688), (.016, .024, .010)), .008); d = smin(d, ell(Q, (.02, .078, .74), (.022, .014, .030)), .008)
        for S, E, H in ((SHR, ER_, HR), (SHL, EL_, HL)): a = smin(ell(P, S, (.072, .066, .075)), cap(P, S, E, .060, .046), .04); a = smin(a, cap(P, E, H, .048, .032), .03); a = smin(a, ell(P, H, (.045, .040, .045)), .02); d = np.minimum(d, a)
        for k in range(4): d = smin(d, cap(P, (HL[0] + .02, HL[1] - .02, HL[2] + .0 - .004 * k), (HL[0] + .035 - .024 * k, HL[1] - .065, HL[2] + .055), .012), .008); d = smin(d, cap(P, (HR[0], HR[1], HR[2] + .02), (HR[0] - .03 + .022 * k, HR[1] - .045, HR[2] + .075), .012), .008)
        return d
    def beard(P): d = smax(ell(P, (.050, 0, .700), (.072, .066, .066)), P[:, 2] - .735 + .25 * np.maximum(0, .06 - P[:, 0]), .012); return smax(d, -ell(P, (.125, 0, .704), (.030, .026, .010)), .006)
    def boots(P):
        d = np.full(len(P), 9.)
        for k, f, o in ((KL, FL, (.16, .01, -.045)), (KR, FR, (.17, -.05, .0))): a = tuple(V3(*k) + (V3(*f) - V3(*k)) * .55); d = np.minimum(d, smin(cap(P, a, f, .084, .066), cap(P, tuple(V3(*f) + V3(-.03, 0, -.05)), tuple(V3(*f) + V3(*o)), .052, .046), .03))
        return d
    def helmet(P): q = P - V3(.025, 0, .80); d = smax(ell(q, (0, 0, 0), (.118, .100, .095)), -q[:, 2], .01); return np.minimum(d, smax(ell(q, (.02, 0, .0), (.150, .115, .018)), -ell(q, (0, 0, -.05), (.09, .08, .05)), .005))
    def lamp(P): return np.minimum(cap(P, (.125, 0, .845), (.160, 0, .850), .030), cap(P, (.03, .0, .895), (.10, 0, .875), .012))
    def pan(P): q = (P - PAN) @ tilt; r = np.hypot(q[:, 0], q[:, 1]); return np.maximum(np.maximum(r - .235 - q[:, 2] * .9, np.abs(q[:, 2]) - .032), -np.maximum(r - .205 - q[:, 2] * .9, -q[:, 2] - .016))
    def ore(P): q = (P - PAN) @ tilt; return ell(q, (0, 0, .0), (.20, .20, .034)) + waves(P, 84, 60) * .010
    def bars(P): c = V3(*HR) + V3(.0, -.035, .085); R = rot_((1, 0, 0), 24) @ rot_((0, 0, 1), 28); return np.minimum(box(P, c, (.085, .030, .022), .004, R), box(P, c + R @ V3(.012, .0, .050), (.085, .030, .022), .004, R))
    m_ = lambda a, s: (a[0], a[1] * s, a[2]); L = (-.24, -.62, -.50); U = (1.0, .46, .92)
    return [(trousers, L, U, 1300, (.66, .25, .025)), (shirt, (-.2, -.24, .0), (.2, .24, .64), 500, (.030, .036, .050)), (skin, (-.14, -.56, .10), (.50, .46, 1.02), 1500, (.090, .048, .030)), (beard, (-.06, -.09, .60), (.16, .09, .76), 260, (.016, .012, .011)), (boots, (.2, -.50, -.50), U, 600, (.020, .020, .024)), (helmet, (-.14, -.16, .74), (.24, .16, .93), 420, (.66, .27, .03)), (lamp, (-.02, -.06, .78), (.24, .06, .94), 130, (.05, .05, .055)), (pan, (.1, -.24, .10), (.76, .44, .34), 420, (.085, .060, .050)), (ore, (.1, -.24, .10), (.76, .44, .34), 260, (.060, .055, .060)), (bars, (-.08, -.64, .84), (.28, -.32, 1.10), 140, (.50, .47, .42))]
