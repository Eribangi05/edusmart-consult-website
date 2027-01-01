"""The small models of shops.js, written to shops.bin by  python world_shops.py models  (see there for the form of the file). Axes: x along the road or the wall, y away from
the one who looks (the front is at -y), z up; shops.js turns them. Low in triangles; the shade between the parts is worked out by ray casting and kept in the colours."""
import world_shops as X, world_street as S
from world_shops import *
from world_street import P, hexc, bm_faces
import bmesh
S.PARTS.clear(); C = S.C
C.update({k: (hexc(h), m, p) for k, (h, m, p) in {'yel': ('#d9ad27', 9, 0), 'jer': ('#cfa62e', 9, 0), 'red2': ('#a8322a', 9, 0), 'teal': ('#3b8a94', 9, 0), 'pink': ('#b5647c', 9, 0), 'grn': ('#3a7a4b', 9, 0), 'blu': ('#2d5796', 9, 0), 'wht': ('#dcdad2', 9, 0), 'chr': ('#c9ccce', 3, 0), 'eng': ('#80858a', 3, 0), 'seat': ('#17181a', 9, 0), 'rub': ('#1b1c1e', 0, 0), 'plm': ('#5a4a72', 0, 0), 'strw': ('#a8854a', 0, 0), 'pwood': ('#8a6846', 0, 0), 'poly': ('#8fa9b5', 9, 0), 'mach': ('#1c1f24', 1, 0), 'gold2': ('#b08a3c', 3, 0), 'canv': ('#ffffff', 0, 1), 'coat': ('#ffffff', 9, 1), 'globe': ('#f4ecd4', 1, 0), 'jean': ('#3a4a66', 0, 0)}.items()})
class Q(P):
    def tex(s, p, cell, u=(0, 0, 1, 1), flag=0, sh=1.):
        """a face with a piece of the sheet: p from the lower left corner on, against the clock; u part of the cell, left low right top"""
        f = s.poly(p, 'tex%d_%d' % (flag, round(sh * 100))); L = s.bm.loops.layers.uv.get('uv') or s.bm.loops.layers.uv.new('uv'); f = s.bm.faces[-1] if not f.is_valid else f; x, y, w, h = CELL[cell]; x += 3; y += 3; w -= 6; h -= 6; c = [(u[0], u[1]), (u[2], u[1]), (u[2], u[3]), (u[0], u[3])] if len(p) == 4 else u
        for l, (a, b) in zip(f.loops, c): l[L].uv = ((x + w * a) / 2048, (y + h * (1 - b)) / 1024)
        return f
def crate(p, x, y, z, k=0, w=.56, d=.36, h=.20):
    """slatted crate, its fruit heaped up; the kind of fruit is chosen in shops.js"""
    p.box((x, y, z), (x + w, y + d, z + h), 'pwood', 0, False); i = .02; m = [(x + i, y + i, z + h + .004), (x + w - i, y + i, z + h + .004), (x + w - i, y + d - i, z + h + .004), (x + i, y + d - i, z + h + .004)]; t = [(a + (x + w / 2 - a) * .42, b + (y + d / 2 - b) * .42, z + h + .075) for a, b, _ in m]; U = [(0, 0), (1, 0), (1, 1), (0, 1)]; V = [(a + (.5 - a) * .42, b + (.5 - b) * .42) for a, b in U]
    p.tex(t, 'crate%d' % k, V[0] + V[2], 2); [p.tex([m[a], m[(a + 1) % 4], t[(a + 1) % 4], t[a]], 'crate%d' % k, (0, 0, 1, .30), 2) for a in range(4)]
    [p.box((x - .006, y - .008, z + h * q), (x + w + .006, y, z + h * q + .012), 'wood', 0, False) for q in (.30, .64)]
def sack(p, x, y, r, h, k=0, full=None):
    n = 7; R = [(0, .82), (.45, 1.04), (.86, .97), (1, .80)]
    for (h0, q0), (h1, q1) in zip(R, R[1:]):
        for i in range(n): a, b = i * 2 * math.pi / n, (i + 1) * 2 * math.pi / n; u = (.5 * (i % 2), h0, .5 * (i % 2) + .5, h1); p.tex([(x + r * q * math.cos(t), y + r * q * math.sin(t), h * e) for t, q, e in ((a, q0, h0), (b, q0, h0), (b, q1, h1), (a, q1, h1))], 'sack%d' % k, u)
    c = [(x + r * .80 * math.cos(i * 2 * math.pi / n), y + r * .80 * math.sin(i * 2 * math.pi / n), h * .985) for i in range(n)]; f = p.tex(c, full or 'sack%d' % k, [(.5 + .5 * math.cos(i * 2 * math.pi / n), .5 + .5 * math.sin(i * 2 * math.pi / n)) for i in range(n)])
def jerry(p, x, y, z, m='jer', a=0):
    c, s = math.cos(a), math.sin(a); n0 = len(p.bm.verts); p.box((-.17, -.09, 0), (.17, .09, .34), m, .025, False); p.box((-.10, -.018, .335), (.05, .018, .40), m, 0, False); p.tube((.11, 0, .34), (.11, 0, .39), .03, .03, 6, 'red2'); p.bm.verts.ensure_lookup_table()
    for v in p.bm.verts[n0:]: u, w = v.co.x, v.co.y; v.co.x, v.co.y, v.co.z = x + u * c - w * s, y + u * s + w * c, v.co.z + z
def legs(p, x1, x2, y1, y2, h, m='wood', t=.025): [p.box((x - t, y - t, 0), (x + t, y + t, h), m, 0, False) for x in (x1, x2) for y in (y1, y2)]
def umbrella(p, x, y, h=2.35, R=1.2, m='canv', z0=0):
    n = 8; p.tube((x, y, z0), (x, y, h + .05), .02, .02, 5, 'chr'); K = [(1., 0), (.62, .24), (.0, .40)]; f = lambda i, q: (x + R * q[0] * math.cos((i + .5) * 2 * math.pi / n), y + R * q[0] * math.sin((i + .5) * 2 * math.pi / n), h - .40 + q[1])
    for i in range(n):
        a, b = f(i, K[0]), f(i + 1, K[0]); p.poly([a, b, f(i + 1, K[1]), f(i, K[1])], m); p.poly([f(i, K[1]), f(i + 1, K[1]), f(0, K[2])], m); p.poly([(a[0], a[1], a[2] - .15), (b[0], b[1], b[2] - .15), b, a], m)
def chair(p, x, y, m='coat', a=0):
    n0 = len(p.bm.verts); p.box((-.21, -.21, .41), (.21, .21, .45), m, 0); [p.poly([(X_, Y_, 0), (X_ + .045 * dx, Y_, 0), (X_ * .86 + .045 * dx, Y_ * .86, .41), (X_ * .86, Y_ * .86, .41)], m) for X_, Y_, dx in ((-.23, -.23, 1), (.23, -.23, -1), (-.23, .25, 1), (.23, .25, -1))]; p.poly([(-.20, .20, .45), (.20, .20, .45), (.18, .30, .86), (-.18, .30, .86)], m); [p.box((d * .23 - .02, -.17, .60), (d * .23 + .02, .24, .635), m) for d in (-1, 1)]; [p.box((d * .23 - .015, -.17, .43), (d * .23 + .015, -.13, .60), m, 0, False) for d in (-1, 1)]; p.bm.verts.ensure_lookup_table(); c, s = math.cos(a), math.sin(a)
    for v in p.bm.verts[n0:]: u, w = v.co.x, v.co.y; v.co.x, v.co.y = x + u * c - w * s, y + u * s + w * c
# ---- goods before a shop. The wall is at y = 0, the street at -y
p = Q('fruit3')      # three crates on a slanted stand and three on the ground before it
for i in range(3): crate(p, -.88 + i * .59, -.40, .50, i); crate(p, -.88 + i * .59, -.80, .10, i + 3)
p.box((-.92, -.42, .44), (.92, -.02, .49), 'pwood'); legs(p, -.88, .88, -.38, -.06, .44)
p = Q('fruit2'); crate(p, -.58, -.46, .32, 4); crate(p, .02, -.46, .32, 0); p.box((-.62, -.48, .26), (.62, -.06, .31), 'pwood'); legs(p, -.56, .56, -.44, -.10, .26)
p = Q('sacks'); sack(p, -.42, -.32, .22, .52, 0, 'crate7'); sack(p, .06, -.30, .23, .60, 3, 'crate5'); sack(p, .48, -.34, .20, .46, 1, 'crate7')
p = Q('bags')      # full bags, lying
for k, (x, z) in enumerate(((-.36, 0), (.36, 0), (-.34, .15), (.38, .15), (.0, .30))): p.box((x - .34, -.52, z), (x + .34, -.08, z + .15), 'sack', .04, False); p.tex([(x - .27, -.522, z + .02), (x + .27, -.522, z + .02), (x + .27, -.522, z + .13), (x - .27, -.522, z + .13)], 'sack2', (0, .1, 1, .3)); p.tex([(x - .28, -.48, z + .152), (x + .28, -.48, z + .152), (x + .28, -.12, z + .152), (x - .28, -.12, z + .152)], 'sack2')
p = Q('jerry'); [jerry(p, x, y, z, m, a) for x, y, z, m, a in ((-.42, -.18, 0, 'jer', .1), (-.02, -.20, 0, 'jer', -.05), (.38, -.18, 0, 'wht', .06), (-.22, -.18, .37, 'jer', 0), (.18, -.19, .37, 'jer', .12), (-.40, -.46, 0, 'jer', .5), (.06, -.50, 0, 'blu', -.3))]
p = Q('basins')
for x, y, ms in ((-.34, -.30, ('teal', 'red2', 'yel', 'grn', 'pink')), (.18, -.26, ('blu', 'yel', 'teal', 'red2')), (.62, -.32, ('pink', 'grn', 'blu'))): [p.tube((x, y, i * .075), (x, y, i * .075 + .15), .16, .22, 9, m, i == len(ms) - 1) for i, m in enumerate(ms)]
[p.box((x - .11, -.62, 0), (x + .11, -.44, .24), m, .02, False) for x, m in ((-.1, 'red2'), (.30, 'teal'))]
p = Q('brooms'); p.tube((0, -.2, 0), (0, -.2, .34), .15, .19, 9, 'blu', False)
for i in range(7): a = i * .9; x, y = .10 * math.cos(a), .08 * math.sin(a); p.tube((x * .6, -.2 + y * .6, .05), (x * 2.4, -.2 + y * 1.6, 1.12), .011, .011, 4, ('wood2', 'red2', 'wood2', 'grn')[i % 4], False, False); p.tube((x * 2.4, -.2 + y * 1.6, 1.10), (x * 3.1, -.2 + y * 2, 1.40), .03, .085, 5, ('strw', 'strw', 'teal', 'strw', 'red2')[i % 5])
p = Q('mattress')
for i in range(3): y = -.10 - i * .19; t = .10; p.box((-.95 + i * .10, y - .16, 0), (.95 + i * .10, y, 1.02), 'plm', .02, False); p.tex([(-.93 + i * .10, y - .163, .02), (.93 + i * .10, y - .163, .02), (.93 + i * .10, y - .163, 1.0), (-.93 + i * .10, y - .163, 1.0)], 'mat%d' % (i % 2)); 
p = Q('rack')      # clothes on a rail
p.tex([(-.92, -.30, .62), (.92, -.30, .62), (.92, -.27, 1.52), (-.92, -.27, 1.52)], 'cloth', (0, 0, .54, 1)); p.tex([(.92, -.22, .62), (-.92, -.22, .62), (-.92, -.25, 1.52), (.92, -.25, 1.52)], 'cloth', (.46, 0, 1, 1)); p.tube((-1.0, -.26, 1.53), (1.0, -.26, 1.53), .016, .016, 5, 'chr', False); [p.tube((x, -.26, 0), (x, -.26, 1.53), .016, .016, 5, 'chr', False) for x in (-.97, .97)]; [p.box((x - .02, -.50, 0), (x + .02, -.02, .03), 'chr', 0, False) for x in (-.97, .97)]
p = Q('tailor')      # the tailor at the door: a machine with a treadle, cloth, a stool, a dress on a stand
p.box((-.55, -.62, .72), (.45, -.20, .76), 'pwood'); [p.poly([(x, -.60, 0), (x + .04, -.60, 0), (x + .04, -.24, .72), (x, -.24, .72)], 'mach') for x in (-.48, .36)]; [p.poly([(x, -.24, 0), (x + .04, -.24, 0), (x + .04, -.60, .72), (x, -.60, .72)], 'mach') for x in (-.48, .36)]; p.box((-.36, -.55, .10), (.26, -.30, .13), 'mach'); p.box((-.30, -.47, .76), (.22, -.33, .80), 'mach', .012); p.box((.12, -.45, .80), (.21, -.35, 1.0), 'mach', .02); p.box((-.27, -.44, .96), (.21, -.36, 1.05), 'mach', .02); p.box((-.27, -.43, .82), (-.20, -.37, .97), 'mach', .01); p.tube((.21, -.40, .93), (.245, -.40, .93), .075, .075, 9, 'chr'); p.box((-.55, -.64, .765), (-.18, -.30, .79), 'red2', .01); p.poly([(-.55, -.645, .40), (-.24, -.645, .43), (-.20, -.645, .785), (-.55, -.645, .785)], 'red2'); p.box((-.16, -.98, .40), (.18, -.74, .44), 'wood2'); legs(p, -.13, .15, -.95, -.77, .40)
p.tube((.86, -.30, 0), (.86, -.30, .75), .015, .015, 4, 'chr', False); p.tube((.86, -.30, .55), (.86, -.30, 1.05), .25, .13, 8, 'teal', False); p.tube((.86, -.30, 1.05), (.86, -.30, 1.36), .13, .17, 8, 'teal'); p.tube((.86, -.30, 1.36), (.86, -.30, 1.46), .05, .045, 6, 'wht')
p = Q('bench2'); p.box((-.85, -.36, .40), (.85, -.08, .445), 'wood2'); [p.box((x - .03, -.34, 0), (x + .03, -.10, .40), 'wood', 0, False) for x in (-.66, .66)]; p.box((-.66, -.24, .18), (.66, -.20, .24), 'wood', 0, False)
p = Q('tele')      # airtime and money: a painted box under an umbrella, a chair behind
umbrella(p, .12, .10); p.box((-.36, -.34, .06), (.36, .06, .86), 'coat', .015, False); p.box((-.40, -.38, .86), (.40, .08, .90), 'coat', .01); p.tex([(-.31, -.357, .36), (.31, -.357, .36), (.31, -.357, .72), (-.31, -.357, .72)], 'inite'); p.box((-.34, -.32, 0), (.34, .04, .06), 'mach', 0, False); chair(p, .02, .52, 'wht', math.pi * .94); p.box((-.2, -.2, .90), (.02, -.04, .93), 'wht', 0, False)
for n, c in (('amenu', 'menu'), ('aopen', 'open'), ('ahair', 'hair')): p = Q(n); [p.poly(q, 'pwood') for q in ([(-.29, .02, 0), (-.29, -.22, 0), (-.29, -.02, .86), (-.29, .0, .86)], [(.29, -.22, 0), (.29, .02, 0), (.29, 0, .86), (.29, -.02, .86)])]; p.tex([(-.29, -.24, .04), (.29, -.24, .04), (.29, -.03, .88), (-.29, -.03, .88)], c); p.poly([(.29, .22, .04), (-.29, .22, .04), (-.29, .0, .88), (.29, 0, .88)], 'pwood')
# ---- standing free beside the road; the front is at -y
p = Q('stall2'); umbrella(p, 0, .15, 2.45, 1.45)
for i in range(3): crate(p, -.90 + i * .61, -.52, .52, i); crate(p, -.90 + i * .61, -.12, .62, 3 + i); 
p.box((-.95, -.55, .46), (.95, -.14, .51), 'pwood'); p.box((-.95, -.14, .56), (.95, .28, .61), 'pwood'); legs(p, -.9, .9, -.5, .24, .5); crate(p, -.95, -.98, .02, 6); crate(p, -.30, -.98, .02, 3); sack(p, .72, -.80, .20, .48, 0, 'crate7'); chair(p, .15, .72, 'coat', math.pi)
p = Q('kiosk2'); p.box((-1.2, -.80, 0), (1.2, .85, .12), 'conc'); [p.poly(q, 'coat') for q in ([(-1.12, .78, .12), (1.12, .78, .12), (1.12, .78, 2.2), (-1.12, .78, 2.2)][::-1], [(-1.12, -.72, .12), (-1.12, .78, .12), (-1.12, .78, 2.2), (-1.12, -.72, 2.2)][::-1], [(1.12, .78, .12), (1.12, -.72, .12), (1.12, -.72, 2.2), (1.12, .78, 2.2)][::-1], [(-1.12, -.72, .12), (1.12, -.72, .12), (1.12, -.72, .98), (-1.12, -.72, .98)], [(-1.12, -.72, 1.92), (1.12, -.72, 1.92), (1.12, -.72, 2.2), (-1.12, -.72, 2.2)])]; [p.box((x - .05, -.73, .98), (x + .05, -.68, 1.92), 'coat', 0, False) for x in (-1.07, 1.07)]
p.tex([(-1.02, -.35, .98), (1.02, -.35, .98), (1.02, -.35, 1.92), (-1.02, -.35, 1.92)], 'in0', (0, .30, 1, .80), 0, .75); [p.poly(q, 'pwood') for q in ([(-1.02, -.72, .985), (1.02, -.72, .985), (1.02, -.35, .985), (-1.02, -.35, .985)], [(-1.02, -.35, .98), (-1.02, -.72, .98), (-1.02, -.72, 1.92), (-1.02, -.35, 1.92)], [(1.02, -.72, .98), (1.02, -.35, .98), (1.02, -.35, 1.92), (1.02, -.72, 1.92)])]; p.box((-1.10, -.98, .95), (1.10, -.70, .985), 'pwood'); [p.box((-1.0 + i * .5, -.735, .22), (-.6 + i * .5, -.72, .86), 'coat', 0, False) for i in range(5 - 1)]
p.poly([(-1.08, -.74, 1.95), (1.08, -.74, 1.95), (1.08, -1.42, 2.16), (-1.08, -1.42, 2.16)], 'coat'); p.poly([(-1.35, -1.05, 2.18), (1.35, -1.05, 2.18), (1.35, 1.0, 2.44), (-1.35, 1.0, 2.44)], 'tin'); p.box((-1.35, -1.07, 2.12), (1.35, -1.04, 2.20), 'dark'); p.poly([(-1.12, -.72, 2.2), (-1.12, .78, 2.2), (-1.12, .78, 2.41)], 'coat'); p.poly([(1.12, -.72, 2.2), (1.12, .78, 2.41), (1.12, .78, 2.2)], 'coat'); [p.bottle for _ in ()]; jerry(p, 1.40, -.5, 0, 'jer', .2)
p = Q('shelter2')      # bus shelter: steel frame, bent roof, bench, clear back, a panel for a board at the end
[p.box((x - .045, .62, 0), (x + .045, .71, 2.45), 'dark', 0, False) for x in (-1.95, -.65, .65, 1.95)]; K = [(-.95, 2.40), (-.55, 2.56), (0, 2.62), (.50, 2.56), (.90, 2.40)]
for (y0, z0), (y1, z1) in zip(K, K[1:]): p.poly([(-2.3, y0, z0), (2.3, y0, z0), (2.3, y1, z1), (-2.3, y1, z1)], 'poly', True); p.poly([(-2.3, y1, z1 - .04), (2.3, y1, z1 - .04), (2.3, y0, z0 - .04), (-2.3, y0, z0 - .04)], 'steel', True)
[[p.box((x - .03, y0, min(z0, z1) - .10), (x + .03, y1, max(z0, z1) - .04), 'dark', 0) for (y0, z0), (y1, z1) in zip(K, K[1:])] for x in (-1.95, .0, 1.95)]; p.box((-2.3, -.98, 2.28), (2.3, -.94, 2.46), 'blu'); [p.box((a, .655, .55), (b, .675, 2.05), 'poly') for a, b in ((-1.9, -.70), (-.60, .60), (.70, 1.9))]; [p.box((-1.95, .64, z), (1.95, .69, z + .05), 'dark', 0) for z in (.50, 2.05)]
[p.box((-1.6, .22 + i * .11, .44), (1.0, .30 + i * .11, .47), 'pwood') for i in range(4)]; [p.box((x - .025, .24, 0), (x + .025, .62, .44), 'dark', 0, False) for x in (-1.35, .75)]; p.box((-2.35, -.95, -.25), (2.35, .95, .10), 'conc', .02); [p.box((1.93, y - .04, 0), (2.01, y + .04, 2.35), 'dark', 0, False) for y in (-.52,)]; p.box((1.95, -.48, .55), (1.99, .60, 2.0), 'dark'); p.tube((-2.12, -.62, .10), (-2.12, -.62, .75), .16, .19, 8, 'grn'); p.tube((-2.12, -.62, .75), (-2.12, -.62, .80), .20, .20, 8, 'dark')
for n, c in (('busp', 'bus'), ('motop', 'moto')): p = Q(n); p.tube((0, 0, -.2), (0, 0, 2.75), .032, .032, 6, 'steel'); p.box((-.27, -.045, 1.98), (.27, -.03, 2.72), 'steel'); p.tex([(-.26, -.047, 1.99), (.26, -.047, 1.99), (.26, -.047, 2.71), (-.26, -.047, 2.71)], c); p.tex([(.26, -.028, 1.99), (-.26, -.028, 1.99), (-.26, -.028, 2.71), (.26, -.028, 2.71)], c); p.tube((0, 0, -.1), (0, 0, .06), .16, .13, 7, 'conc')
def bike(p, far=0):      # a motorcycle on its stand, front at +x, 2.0 m long
    n = 8 if far else 12; ends = ((-.66, .30, .055), (.66, .31, .045))
    for x, r, w in ends:
        A = [(x + r * math.cos(i * 2 * math.pi / n), r + r * math.sin(i * 2 * math.pi / n)) for i in range(n)]; I = [(x + r * .74 * math.cos(i * 2 * math.pi / n), r + r * .74 * math.sin(i * 2 * math.pi / n)) for i in range(n)]
        for i in range(n):
            j = (i + 1) % n; p.poly([(A[i][0], -w, A[i][1]), (A[j][0], -w, A[j][1]), (A[j][0], w, A[j][1]), (A[i][0], w, A[i][1])][::-1], 'rub', True); [p.poly([(A[i][0], d * w, A[i][1]), (A[j][0], d * w, A[j][1]), (I[j][0], d * w * .7, I[j][1]), (I[i][0], d * w * .7, I[i][1])][::d], 'rub') for d in (1, -1)]
            if not far and i % 2 == 0: p.box((I[i][0] - .006, -.006, min(r, I[i][1])), (I[i][0] + .006, .006, max(r, I[i][1])), 'chr', 0, False) if abs(I[i][0] - x) < .02 else p.poly([(x, -.008, r), (I[i][0], 0, I[i][1] - .01), (I[i][0], 0, I[i][1] + .01), (x, .008, r + .01)], 'chr')
        p.tube((x, -.075, r), (x, .075, r), .06, .06, 7, 'eng')
    B = lambda pts, m, sm=True: [[p.poly([(x0, d0 * w0, z0) if 0 else q for q in ((xa, -wa, za), (xb, -wb, zb), (xb, wb, zb), (xa, wa, za))], m, sm) for (xa, wa, za), (xb, wb, zb) in zip(pts, pts[1:])]]
    def body(sec, m):      # sections along x: x, half width, low, high, edge
        R_ = [[p.bm.verts.new((x, y * w, z)) for y, z in ((-.75, lo), (-1, (lo + hi) / 2), (-.62, hi - .03), (0, hi), (.62, hi - .03), (1, (lo + hi) / 2), (.75, lo))] for x, w, lo, hi in sec]
        for a, b in zip(R_, R_[1:]): p._m([p.bm.faces.new((a[i], b[i], b[i + 1], a[i + 1])) for i in range(6)] + [p.bm.faces.new((a[6], b[6], b[0], a[0]))], m, True)
        p._m([p.bm.faces.new(R_[0][::-1]), p.bm.faces.new(R_[-1])], m)
    body([(-.02, .09, .72, .82), (.10, .135, .68, .93), (.30, .15, .68, .955), (.42, .10, .74, .92)], 'canv' if 0 else 'coat'); body([(-.86, .07, .80, .86), (-.70, .115, .76, .85), (-.30, .125, .74, .83), (.06, .10, .74, .81)], 'seat'); body([(-.88, .05, .70, .80), (-.55, .10, .58, .74), (-.12, .09, .56, .72)], 'coat'); body([(-.02, .13, .22, .58), (.12, .15, .20, .62), (.28, .11, .26, .60)], 'eng'); p.box((-.18, -.10, .26), (.10, .10, .52), 'mach', .02)
    [p.tube((.655, d * .085, .31), (.46, d * .085, .92), .022, .026, 6, 'chr', False) for d in (-1, 1)]; [p.tube((-.66, d * .10, .30), (-.10, d * .09, .40), .018, .018, 4, 'mach', False) for d in (-1, 1)]; [p.tube((-.62, d * .12, .32), (-.44, d * .12, .72), .03, .03, 6, 'chr', False) for d in (-1, 1)]; p.tube((.30, 0, .56), (.44, 0, .88), .03, .03, 5, 'mach', False); p.tube((.30, 0, .24), (.33, 0, .58), .022, .022, 5, 'mach', False)
    p.tube((.44, -.10, .95), (.36, -.36, 1.04), .013, .013, 5, 'chr', False); p.tube((.44, .10, .95), (.36, .36, 1.04), .013, .013, 5, 'chr', False); p.tube((.37, -.30, 1.02), (.34, -.41, 1.055), .02, .02, 6, 'rub'); p.tube((.37, .30, 1.02), (.34, .41, 1.055), .02, .02, 6, 'rub'); p.tube((.44, 0, .92), (.60, 0, .90), .06, .095, 9, 'mach'); p.tube((.60, 0, .90), (.615, 0, .90), .088, .08, 9, 'lamp'); p.box((.42, -.07, .96), (.50, .07, 1.04), 'mach', .015)
    F_ = [(.66 + .36 * math.cos(a), .31 + .36 * math.sin(a)) for a in (2.5, 2.0, 1.5, 1.0, .55)]; [p.poly([(a[0], -.055, a[1]), (b[0], -.055, b[1]), (b[0], .055, b[1]), (a[0], .055, a[1])][::-1], 'coat', True) for a, b in zip(F_, F_[1:])]; F_ = [(-.66 + .37 * math.cos(a), .30 + .37 * math.sin(a)) for a in (3.0, 2.4, 1.8)]; [p.poly([(a[0], -.07, a[1]), (b[0], -.07, b[1]), (b[0], .07, b[1]), (a[0], .07, a[1])][::-1], 'mach', True) for a, b in zip(F_, F_[1:])]
    p.tube((.20, -.13, .30), (.02, -.17, .20), .025, .03, 6, 'chr', False); p.tube((.02, -.17, .20), (-.74, -.17, .34), .035, .05, 7, 'chr'); p.box((-.98, -.09, .60), (-.96, .09, .74), 'plate'); p.box((-.97, -.05, .75), (-.90, .05, .82), 'red'); p.box((-1.0, -.10, .86), (-.66, .10, .885), 'chr', 0); [p.tube((.42, d * .16, 1.04), (.36, d * .24, 1.20), .006, .006, 3, 'chr', False) for d in (-1, 1)]; [p.box((.32, d * .26 - .05, 1.17), (.345, d * .26 + .05, 1.25), 'mach') for d in (-1, 1)]; p.tube((-.12, .10, .28), (-.20, .26, 0), .012, .012, 4, 'mach', False); [p.tube((-.05, d * .1, .30), (-.05, d * .28, .30), .012, .012, 4, 'rub', False) for d in (-1, 1)]
p = Q('bike'); bike(p); p = Q('helm'); p.tube((0, 0, 0), (0, 0, .13), .125, .135, 9, 'coat', False); p.tube((0, 0, .13), (0, 0, .22), .135, .07, 9, 'coat'); p.box((.08, -.09, .04), (.145, .09, .14), 'mach', .01)
# ---- for gates
p = Q('lglobe'); p.tube((0, 0, 0), (0, 0, .10), .055, .035, 7, 'mach', False); p.tube((0, 0, .10), (0, 0, .17), .05, .12, 8, 'globe', False); p.tube((0, 0, .17), (0, 0, .27), .12, .115, 8, 'globe', False); p.tube((0, 0, .27), (0, 0, .35), .115, .03, 8, 'globe')
p = Q('lcyl'); p.tube((0, 0, 0), (0, 0, .05), .09, .09, 8, 'mach'); p.tube((0, 0, .05), (0, 0, .24), .065, .065, 8, 'globe', False); [p.tube((0, 0, z), (0, 0, z + .025), .09, .09, 8, 'mach') for z in (.10, .165)]; p.tube((0, 0, .24), (0, 0, .30), .10, .04, 8, 'mach')
[(q := Q('no%d' % i), q.box((-.17, -.012, 0), (.17, 0, .20), 'steel'), q.tex([(-.16, -.014, .005), (.16, -.014, .005), (.16, -.014, .185), (-.16, -.014, .185)], 'no%d' % i)) for i in range(4)]
def out():
    bpy.ops.wm.read_factory_settings(use_empty=True); head, vb, ib, nv, ni = {}, [], [], 0, 0; rnd = np.random.default_rng(1); D = rnd.normal(size=(72, 3)); D /= np.linalg.norm(D, axis=1)[:, None]; D = [Vector(d) for d in D]; px = 0
    for name, p in S.PARTS.items():
        bm = p.bm; bm.normal_update(); bm.verts.index_update(); bm.faces.index_update(); L = bm.loops.layers.uv.get('uv'); me = bpy.data.meshes.new(name); bm.to_mesh(me); tree = BVHTree.FromBMesh(bm); o = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(o); o.location = (px % 24, px // 24 * -4, 0); px += 4; idx, V, I, ao = {}, [], [], {}
        for k in p.mt: m = bpy.data.materials.get(k) or bpy.data.materials.new(k); m.diffuse_color = (*[c * c for c in (C[k][0] if k in C else (.6, .5, .4))], 1); me.materials.append(m)
        def shade(co, n):
            k = tuple(round(c, 3) for c in (*co, *n))
            if k in ao: return ao[k]
            hit = w = 0; s = Vector(co) + Vector(n) * .012
            for d in D:
                c = d.dot(n)
                if c < 0: d = -d; c = -c
                w += c
                if (d.z < -.01 and s.z / -d.z < 1.5 and s.z > -.05) or tree.ray_cast(s, d, 1.5)[0]: hit += c
            ao[k] = r = 1 - .72 * hit / w; return r
        for t in bm.calc_loop_triangles():
            f = t[0].face; mt = p.mt[f.material_index]; tx = mt.startswith('tex')
            if tx: fl, sh = map(int, mt[3:].split('_')); col, mat, paint = (.87 * math.sqrt(sh / 100),) * 3, 32, fl
            else: col, mat, paint = C[mt]
            for l in t:
                n = f.normal.copy()
                if f.smooth:
                    a = Vector()
                    for g in l.vert.link_faces:
                        if g.smooth and g.normal.dot(f.normal) > .5: a += g.normal * g.calc_area()
                    n = a.normalized() if a.length else n
                co = l.vert.co; uv = tuple(round(min(1, max(0, q)) * 65535) for q in l[L].uv) if tx else (0, 0); k = (l.vert.index, mat, col, tuple(round(c, 2) for c in n), uv)
                if k not in idx: s = math.sqrt(shade(co, n)); idx[k] = len(V); V.append(struct.pack('<hhhBBbbbBBBBBHH', round(co.x * 500), round(co.z * 500), round(-co.y * 500), mat, paint, round(n.x * 127), round(n.z * 127), round(-n.y * 127), 0, *[round(c * s * 255) for c in col], 0, *uv))
                I.append(idx[k])
        head[name] = [nv, len(V), ni, len(I)]; vb += V; ib += I; nv += len(V); ni += len(I); print(name, len(I) // 3, 'triangles', len(V), 'corners')
    h = json.dumps(head, separators=(',', ':')).encode(); h += b' ' * (-len(h) % 4); q = os.path.join(OUT, 'shops.bin'); open(q, 'wb').write(struct.pack('<I', len(h)) + h + b''.join(vb) + struct.pack(f'<{len(ib)}H', *ib)); print('shops.bin', os.path.getsize(q), 'bytes', ni // 3, 'triangles')
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(TMP, 'shops.blend'))
out()
