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
