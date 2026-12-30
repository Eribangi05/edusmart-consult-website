"""Handlebar view of the training motorcycle (rider's eye [0.35, 1.45, 0], same hard points as vehicles_moto.py)."""
from cockpit_lib import *
import cockpit_parts as C, cockpit_hands as HD
ME = vec(.35, 0, 1.45)
PIV = vec(1.022, 0, .86); AX = unit([-.436, 0, .90])
BAR = [(.955, 0, 1.055), (.955, .06, 1.058), (.935, .125, 1.105), (.895, .20, 1.128), (.835, .29, 1.118), (.775, .385, 1.108)]
def both(P): return P+[p.mirrored() for p in P]
def tube(pts, r, mat, n=24, m=12, up=(0, 0, 1), dens=1.0, sec=None, scale=None): return sweep(bez(pts, n), up, circ(1, m)*r if sec is None else sec, mat, dens=dens, scale=scale, angle=60)
def build():
    O = {}
    def add(name, P, atlas='moto', origin=PIV, parent=None, kind='baked', **ex): O[name] = build_object(name, P, atlas, origin, parent, kind, ex); return O[name]
    ax = [round(float(AX[0]), 4), round(float(AX[2]), 4), 0.0]; H = bez(BAR, 25); ge = H[-1]; d = unit(H[-1]-H[-3]); fw = np.cross(d, (0, 0, 1)); fw = unit(fw if fw[0] > 0 else -fw); upv = unit(np.cross(d, fw)); upv = upv if upv[2] > 0 else -upv
    P = [tube([(x, -y, z) for x, y, z in BAR[::-1]]+BAR[1:], .0112, 'chrome', 49, 12)]
    c = ge-d*.062; X = Frame(c, fw, np.cross(d, fw), d); k = lambda r: circ(r, 16); G = []
    ribs = [(k(.0225), -.066), (k(.0235), -.064), (k(.0225), -.060), (k(.0168), -.058)]
    for i in range(11): z = -.054+i*.0104; ribs += [(k(.0172), z), (k(.0172), z+.0062), (k(.0160), z+.0072), (k(.0160), z+.0096)]
    G.append(stack(X, ribs+[(k(.0175), .063), (k(.0175), .068), (k(.014), .070)], 'rubber', capmat='rubber', angle=30, dens=1.1)); G.append(stack(X, [(k(.0165), .069), (k(.0170), .072), (k(.0165), .084), (k(.012), .088), (k(.007), .0885)], 'steel'))
    # switch blocks
    sw = ge-d*.158; SF_ = Frame(sw, d, unit(vec(0, 0, 1)+fw*.25)); B = [slab(SF_.at(0, 0, -.021), .052, .046, .042, .012, .004, 'plasticd', seg=4)]; face = SF_.at(0, 0, .021)
    P += both(G+B)
    # signal and horn on the left (local u points outwards), start and stop on the right
    for sg in (1, -1):
        q = [slab(face.at(-.010, .010), .022, .010, .005, .003, .001, 'button', dens=1.8), slab(face.at(.012, .010), .012, .012, .0035, .004, .001, 'yellow' if sg > 0 else 'red_', dens=1.8), slab(face.at(.0, -.010), .030, .011, .0045, .004, .001, 'button', dens=1.8)]+icon_(face.at(-.010, .010, .005), 'left')+icon_(face.at(0, -.010, .0045), 'lines')
        P += q if sg > 0 else [p.mirrored() for p in q]
    # lever perches, brake fluid pot, cables
    lv = ge-d*.185; perch = Frame(lv+fw*.016, d, np.cross(fw, d)*1.0); P += both([slab(Frame(lv, d, fw).at(0, .012, -.012), .030, .050, .026, .007, .003, 'black')])
    R_ = lv*[1, -1, 1]+vec(.026, 0, .010); P.append(stack(Frame(R_, (0, -1, 0), (1, 0, 0)), [(k(.021), 0), (k(.022), .003), (k(.022), .026), (k(.0235), .027), (k(.0235), .034), (k(.021), .037)], ['black']*3+['plasticd']*2, dens=1.2)); P.append(slab(Frame(R_+vec(0, 0, .037), (0, -1, 0), (1, 0, 0)), .012, .003, .0012, .001, .0004, 'steel'))
    for s in (1, -1):
        q = (lv+fw*.045)*[1, s, 1]; P.append(tube([q, q+vec(.09, -s*.05, .03), vec(1.10, s*.12, 1.04), vec(1.10, s*.055, .92), vec(1.06, s*.04, .82)], .0042, 'rubber', 18, 8))
    q = (sw+fw*.012)*[1, -1, 1]; P.append(tube([q, q+vec(.075, .06, .04), (1.10, -.09, 1.06), (1.05, -.045, .88)], .0038, 'rubber', 16, 7)); q = sw+fw*.012; P.append(tube([q, q+vec(.075, -.07, .03), (1.09, .10, 1.05), (1.05, .05, .88)], .0038, 'rubber', 16, 7))
    # clamp and top bridge
    T = Frame(PIV+AX*.155+vec(-.004, 0, 0), (0, -1, 0), unit(np.cross(AX, (0, -1, 0))), AX); P.append(slab(T, .215, .080, .018, .030, .004, 'plastic', seg=5))
    for s in (-1, 1):
        P.append(stack(T.at(s*.088, .018, .016), [(k(.019), 0), (k(.019), .008), (k(.017), .010), (k(.010), .010), (k(.009), .007)], 'steel')); Bc = Frame((.955, s*.042, 1.056), (0, -1, 0), unit(np.cross(AX, (0, -1, 0))), AX); P.append(slab(Bc.at(0, 0, -.020), .030, .042, .036, .008, .003, 'black'))
        for v in (-.013, .013): P.append(stack(Bc.at(0, v, .016), [(circ(.0052, 12), 0), (circ(.0052, 12), .004), (circ(.0032, 12), .004), (circ(.003, 12), .001)], 'steel'))
    P.append(stack(T.at(0, -.010, .018), [(k(.017), 0), (k(.017), .010), (k(.015), .012), (k(.011), .011), (k(.010), .008)], ['black', 'satin', 'satin', 'black'], capmat='steel'))
    # instrument pod: same layout of the picture as in the car, two dials with a display between
    sc = vec(1.052, 0, 1.128); n = unit([-.62, 0, .785]); F = Frame(sc, (0, -1, 0), unit(np.cross(n, (0, -1, 0))), n); K = .72; W, Hh = .34*K, .13*K
    def pod(g, k=1.0):
        a = np.linspace(0, 2*math.pi, 49)[:-1]; e = 3.2; return np.stack([np.sign(np.cos(a))*np.abs(np.cos(a))**(2/e)*(W/2+.004+g)*k, np.sign(np.sin(a))*np.abs(np.sin(a))**(2/e)*(Hh/2+.006+g)*k], 1)
    P.append(stack(F, [(pod(-.03), -.062), (pod(-.010), -.050), (pod(.006), -.020), (pod(.010), .004), (pod(.009), .012), (pod(.005), .015), (pod(.001), .012), (pod(-.002), .001)], ['black', 'black', 'plasticd', 'plasticd', 'plasticd', 'plasticd', 'black'], cap=False, angle=50, dens=1.3))
    for s in (-1, 1): r = C.DR*K; g = F.at(s*C.DU*K, 0); P.append(stack(g, [(circ(r+.0040, 48), .0005), (circ(r+.0036, 48), .0055), (circ(r+.0016, 48), .0072), (circ(r, 48), .0058), (circ(r-.0006, 48), .0008)], ['chrome']*3+['black'], cap=False, dens=1.5))
    # head lamp shell in front, seen from behind
    P.append(stack(Frame((1.095, 0, .965), (0, 1, 0), (0, 0, 1)), [(circ(.030, 24), -.03), (circ(.062, 24), -.005), (circ(.082, 24), .045), (circ(.088, 24), .085), (circ(.090, 24), .092), (circ(.086, 24), .10)], ['black']*3+['chrome']*2, cap=False, angle=60))
    for s in (1, -1): P.append(tube([(1.10, s*.085, .955), (1.115, s*.15, .945)], .008, 'black', 4, 8)); P.append(stack(Frame((1.095, s*.165, .945), (0, 1, 0), (0, 0, 1)), [(k(.010), -.028), (k(.022), -.022), (k(.028), -.004), (k(.028), .004)], 'black', angle=60)); P.append(stack(Frame((1.099, s*.165, .945), (0, 1, 0), (0, 0, 1)), [(k(.0275), 0), (k(.026), .010), (k(.016), .024), (k(.004), .029)], 'yellow', angle=60))
    # mirror stems and shells
    mb = ge-d*.178+vec(0, 0, .010); mc = vec(.885, .400, 1.300); P += both([tube([mb-vec(0, 0, .012), mb+vec(.004, .004, .05), mb+vec(.018, .035, .10), mc+vec(.022, -.02, -.045), mc+vec(.018, 0, -.004)], .0052, 'black', 18, 10), stack(Frame(mb-vec(0, 0, .016), (0, -1, 0), (1, 0, 0)), [(circ(.0105, 6), 0), (circ(.0105, 6), .024), (circ(.008, 6), .026)], 'steel')])
    mn = unit(ME+vec(-.4, 0, .02)-mc); MF = Frame(mc, unit(np.cross((0, 0, 1), mn)), np.cross(mn, unit(np.cross((0, 0, 1), mn))), mn); q = lambda e: rr(.124+e, .074+e, .030+e/2, 6)
    shell = [stack(MF, [(q(-.05), -.030), (q(-.015), -.022), (q(.008), -.008), (q(.010), .003), (q(.006), .006), (q(.001), .003)], 'black', cap=False, base=True, angle=60, dens=1.2)]; P += both(shell)
    add('steering', P, axis=ax); st = O['steering']
    add('cluster', [quad(F, W, Hh, 'face')], '', sc, st, 'face'); g = quad(MF.at(0, 0, .0034), .125, .075, 'mirror', .0305, 6); add('mirror_left', [g], '', mc, st, 'mirror')
    gm = g.mirrored(); gm.uv = np.array(gm.uv)*[-1, 1]+[1, 0]; add('mirror_right', [gm], '', mc*[1, -1, 1], st, 'mirror')
    # clutch (left) and front brake (right) levers
    pts = [lv+fw*.018, lv+fw*.048+d*.012, lv+fw*.066+d*.06, lv+fw*.063+d*.13, lv+fw*.072+d*.180, lv+fw*.076+d*.190]; sec = np.array([(math.cos(a)*.0072, math.sin(a)*.0052) for a in np.arange(12)*math.pi/6]); L_ = [sweep(bez(pts, 20), fw, sec, 'steel', angle=60, scale=[1.0+.35*(i > 17)+.3*max(0, 1-i/4) for i in range(20)], dens=1.2)]
    add('lever_clutch', L_, 'moto', lv+fw*.018, st, axis=[round(float(upv[0]), 4), round(float(upv[2]), 4), round(float(-upv[1]), 4)]); m = [p.mirrored() for p in L_]; add('lever_brake', m, 'moto', (lv+fw*.018)*[1, -1, 1], st, axis=[round(float(-upv[0]), 4), round(float(-upv[2]), 4), round(float(-upv[1]), 4)])
    # tank
    def tk(x, y, z):
        t = np.clip((x-.425)/.55, 0, 1); w = .062+.100*np.maximum(np.sin(np.clip(t*1.12+.06, 0, 1)*math.pi), 0)**.6; top = .838+.150*np.sin(np.clip(t*.80+.02, 0, 1)*math.pi/1.55)-.03*sstep(.80, .98, x); ay = np.abs(y)
        a = (np.maximum((ay/w)**2.6+(np.maximum(z-.86, 0)/np.maximum(top-.86, .01))**2.6, 1e-6)**(1/2.6)-1)*np.minimum(w, .10); a = smax(a, np.maximum(.425-x, x-.965), .05); a = smax(a, .74-z, .04)
        kn = sbox((x, ay, z), (.56, .172, .84), (.13, .022, .05), .02); return smax(a, -kn, .02)
    tank = [sdf_piece(tk, (.40, -.19, .72), (.99, .19, 1.01), .0045, 3000, 'blue_')]
    cap = Frame((.775, 0, .9785), (0, -1, 0), (1, 0, 0)); z = np.linspace(1.1, .9, 401); h = z[np.argmax(tk(np.full(401, .775), np.zeros(401), z) < 0)]; cap = Frame((.775, 0, h), (0, -1, 0), (1, 0, 0))
    tank += [stack(cap, [(circ(.040, 36), -.004), (circ(.040, 36), .003), (circ(.037, 36), .005), (circ(.033, 36), .005), (circ(.033, 36), .012), (circ(.030, 36), .015), (circ(.012, 36), .016)], ['chrome']*5+['steel'], dens=1.4), slab(cap.at(0, .0, .016), .020, .011, .0025, .005, .001, 'black', dens=1.6)]
    sd = [sdf_piece(lambda x, y, z: smax(sbox((x, y, z), (.22, 0, .79), (.25, .115+.0, .045), .035), z-.815-.02*sstep(.35, .1, x), .02), (-.06, -.14, .72), (.50, .14, .86), .006, 700, 'seatside')]
    add('tank', tank+sd, 'moto', (0, 0, 0))
    # gloved hands with jacket sleeves
    n0 = unit(vec(-1, 0, .30)-(vec(-1, 0, .30) @ d)*d); rt = -d; rr_ = np.cross(rt, -n0); HD.set_frame(c+d*.004, rr_, rt, n0, ('bar', 0, .0168), (-45, -165, 250), (34, -38, 80)); MATS['sleeve'] = (S(30, 31, 35), .8, 'cloth', .8, 0, .15)
    for nm, o in HD.make(st, True, 0.0, PIV, 'moto', 2600).items(): O[nm] = o
    return O
def icon_(f, k): return C.icon(f, k, .0032)
