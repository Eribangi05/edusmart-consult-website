"""People on foot in the Kigali drive (amategeko/figures3d.js): invented people, no real person, no brand, no school badge.
The wardrobe is made once in Blender and shared: heads, hair, shirts, dresses, trousers, bags ... figures3d.js puts a person together from the pieces,
gives skin and cloth their colours and moves the bones. Smooth solids (signed distances, people_lib.py) -> light meshes in three sizes; the picture is
painted point by point from the place on the solid, with folds and soft shade. Skin and plain cloth are neutral in the picture and coloured in the app.
   python world_walkers.py [look] [blend]     writes assets/world/walkers.bin and walkers.webp;  look: pictures in WORLD_TMP;  blend: walkers.blend in WORLD_TMP
x forward, y left, z up, metres. A man of 1.77 m; the women and children get other joints (SKEL), the app moves the pieces onto them."""
import bpy, os, sys, json, struct, time, numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from world_common import OUT, TMP, Image
from people_lib import *
from people_lib import _q
T0 = time.time()
# ---------- joints. Arms a little away from the body
HIP, KNEE, ANK, TOE = V3(0, .090, .930), V3(.010, .096, .500), V3(-.016, .100, .085), V3(.125, .110, .02)
SH, EL, WR = V3(-.012, .183, 1.405), V3(-.022, .290, 1.141), V3(-.004, .374, .902)
B_ = dict(pelvis=0, chest=1, head=2, upR=3, foR=4, upL=5, foL=6, thR=7, shR=8, ftR=9, thL=10, shL=11, ftL=12, sFL=13, sFR=14, sBL=15, sBR=16, prop=17)
JM = [(0, 0, .96), (0, 0, 1.08), (-.02, 0, 1.485)] + [None] * 15
for s, z in ((-1, 'R'), (1, 'L')):
    for n, J in (('up', SH), ('fo', EL), ('th', HIP), ('sh', KNEE), ('ft', ANK)): JM[B_[n + z]] = (J[0], J[1] * s, J[2])
for n in ('sFL', 'sFR', 'sBL', 'sBR'): JM[B_[n]] = (0, .02 * (1 if n[2] == 'L' else -1), .96)
JM[17] = (0, 0, 0)
def skel(**k):                                                         # the same joints in other places; S: how thick the limbs are
    J = [list(q) for q in JM]
    for n, dy, z in (('up', k['sh'], k['shz']), ('fo', k['el'], k['elz']), ('th', k['hip'], k['hipz']), ('sh', k['kn'], k['knz']), ('ft', k['an'], .085 * k['ft'])):
        for z_, s in (('R', -1), ('L', 1)): j = J[B_[n + z_]]; j[1] = dy * s; j[2] = z
    J[0][2] = k['pel']; J[1][2] = k['ch']; J[2][2] = k['nk']
    for n in ('sFL', 'sFR', 'sBL', 'sBR'): J[B_[n]][2] = k['pel']
    return J
JF = skel(sh=.160, shz=1.330, el=.258, elz=1.082, hip=.088, hipz=.885, kn=.088, knz=.475, an=.086, ft=.92, pel=.915, ch=1.025, nk=1.405)
JC = skel(sh=.128, shz=.990, el=.204, elz=.808, hip=.066, hipz=.655, kn=.070, knz=.355, an=.072, ft=.78, pel=.680, ch=.765, nk=1.050)
mr = lambda P: np.c_[P[:, 0], np.abs(P[:, 1]), P[:, 2]]                 # left and right alike
def cyl(P, r0, f, k=1): return waves(P * V3(1, 1, k), r0, f)
# ---------- bodies
def trunk(P):
    Q = mr(P); d = ell(P, (0, 0, .950), (.106, .152, .110)); d = smin(d, ell(P, (.004, 0, 1.090), (.098, .136, .150)), .06); d = smin(d, ell(P, (-.004, 0, 1.275), (.114, .156, .170)), .06)
    d = smin(d, cap(Q, (-.014, .050, 1.462), (-.014, .166, 1.412), .046, .052), .05); d = smin(d, cap(Q, (-.022, .030, 1.515), (-.016, .125, 1.448), .040, .034), .04); d = smin(d, ell(Q, (.052, .070, 1.310), (.052, .072, .062)), .05); d = smin(d, ell(Q, (-.055, .080, 1.345), (.045, .070, .095)), .05); return smin(d, ell(Q, (-.052, .064, .925), (.066, .072, .085)), .05)
def trunkF(P):                                                          # a woman, in her own joints
    Q = mr(P); d = ell(P, (-.004, 0, .905), (.112, .166, .120)); d = smin(d, ell(P, (.0, 0, 1.055), (.086, .118, .120)), .06); d = smin(d, ell(P, (-.006, 0, 1.225), (.098, .132, .145)), .06); d = smin(d, cap(Q, (-.014, .045, 1.385), (-.014, .145, 1.338), .038, .044), .045); d = smin(d, cap(Q, (-.022, .025, 1.430), (-.016, .105, 1.372), .034, .029), .04)
    d = smin(d, ell(Q, (.062, .064, 1.215), (.054, .058, .056)), .035); d = smin(d, ell(Q, (-.050, .066, .885), (.076, .080, .092)), .05); return smin(d, ell(Q, (-.012, .112, .845), (.082, .062, .110)), .05)
AX = (EL - SH) / np.linalg.norm(EL - SH); SHF, ELF = V3(*JF[5]), V3(*JF[6]); AXF = (ELF - SHF) / np.linalg.norm(ELF - SHF)
def chain(Q, a, b, c, r): L = smin(cap(Q, a, b, r[0], r[1]), cap(Q, b, c, r[1] * .985, r[2]), .012); return L
def arm(Q): d = chain(Q, SH, EL, WR, (.046, .0385, .0265)); d = smin(d, ell(Q, tuple(SH * .62 + EL * .38 + V3(.010, .002, 0)), (.038, .034, .080)), .03); return smin(d, ell(Q, tuple(EL * .72 + WR * .28), (.040, .038, .062)), .03)
HDIR = V3(.12, .24, -1); CURL = (.34, .42, .50, .58)
def hand(Q): return smin(arm(Q), fingers(Q, WR, HDIR, (-.35, 1, .10), CURL, 1, .98, .95), .008)
def leg(Q):
    d = smin(cap(Q, HIP, KNEE, .080, .053), cap(Q, KNEE, ANK, .050, .0345), .03); d = smin(d, ell(Q, (-.036, .100, .365), (.040, .044, .105)), .035); d = smin(d, ell(Q, (.040, .094, .505), (.022, .032, .036)), .02); d = smin(d, ell(Q, (.022, .092, .74), (.066, .064, .16)), .03); d = smin(d, ell(Q, (-.018, .128, .092), (.014, .010, .013)), .008); d = smin(d, ell(Q, (-.018, .070, .098), (.014, .010, .013)), .008)
    f = smin(ell(Q, (.040, .104, .050), (.075, .034, .034)), ell(Q, (.105, .108, .030), (.052, .043, .022)), .03); f = smin(f, ell(Q, (-.045, .100, .042), (.032, .029, .034)), .02); return smin(d, f, .03)
# ---------- clothes. fl: a fold where cloth hangs, gathers or is pulled
def sleeveN(Q, S, A, n, r): t = (Q - S) @ A; return t, np.linalg.norm(Q - S - t[:, None] * A, axis=1)
def hang(P, sd, a=.0045): return a * (waves(P * V3(1, 1, .28), sd, 34) + .6 * waves(P * V3(1, 1, 1.5), sd + 1, 22))
def ruck(z, z0, w, f=150, a=.004): return a * np.sin(z * f + 1.2 * np.sin(z * f * .37)) * np.exp(-((z - z0) / w) ** 2)
def tee(P):
    Q = mr(P); hem = .845; b = trunk(P) - .011; k = (np.hypot(P[:, 0] / .121, P[:, 1] / .166) - 1) * .13; low = smax(k, np.abs(P[:, 2] - 1.02) - .20, .03); d = smin(b, low, .05); d -= hang(P, 4) * sst(1.36, 1.05, P[:, 2]) + .003 * waves(P * V3(1, 1, 2.4), 6, 20) * near(Q, (.03, .15, 1.30), .12)
    t, _ = sleeveN(Q, SH, AX, 0, 0); s = cap(Q, SH - AX * .02, SH + AX * .22, .063, .070, (1.06, 1, 1)) - .0035 * waves(Q, 7, 34); d = smin(d, smax(s, t - .195, .006), .022); d = smax(d, hem - P[:, 2] + .006 * P[:, 0] / .1, .006); return smax(d, -cap(P, (-.004, 0, 1.485), (.012, 0, 1.60), .064, .10), .006)
def shirt(P, off=.010, cuff=.030, seed=14, hem=.835):
    Q = mr(P); b = trunk(P) - off; k = (np.hypot(P[:, 0] / (.112 + off), P[:, 1] / (.157 + off)) - 1) * .13; d = smin(b, smax(k, np.abs(P[:, 2] - 1.0) - .20, .03), .05); d -= hang(P, seed, .0040) * sst(1.38, 1.05, P[:, 2])
    s = chain(Q, SH, EL, WR, (.060, .0500, .0390)) - .0045 * waves(Q * V3(1, 1, 1.6), seed + 3, 34) * (.45 + near(Q, EL, .10)) - .0035 * np.sin((Q @ AX) * 170) * near(Q, EL, .055) * (Q[:, 0] > -.03); d = smin(d, s, .020); d = smax(d, (Q - WR) @ (WR - EL) / np.linalg.norm(WR - EL) + cuff - .024, .005); return smax(d, hem - P[:, 2] - .018 * np.cos(np.arctan2(P[:, 1], P[:, 0]) * 2) * (hem < .85), .006)
def collar(P): r = np.hypot((P[:, 0] + .010) / 1.10, P[:, 1]); z = P[:, 2] - 1.505 + (P[:, 0] + .010) * .42; d = np.abs(r - .0685 + .20 * z) - .0045; return smax(smax(d, np.abs(z) - .024, .004), .010 - np.abs(P[:, 1]) - 9 * (P[:, 0] < 0) - .35 * np.maximum(0, -z + .01), .003)
def shirtC(P): return np.minimum(smax(shirt(P), -cap(P, (-.004, 0, 1.51), (.0, 0, 1.62), .060, .09), .006), collar(P))
def polo(P): return np.minimum(tee(P), collar(P))
def jacket(P):
    d = shirt(P, .021, .018, 24, .800); y = np.abs(P[:, 1]); op = .010 + .165 * np.maximum(0, P[:, 2] - 1.17) * (P[:, 2] < 1.52); d = smax(d, -np.where(P[:, 0] > .02, y - op, .05), .004); d = smax(d, -cap(P, (-.010, 0, 1.50), (.03, 0, 1.62), .070, .11), .006)
    lp = np.abs(y - op - .024) - .022; lap = smax(shirt(P, .027, .018, 24, .8), smax(lp, np.abs(P[:, 2] - 1.32) - .15, .004), .003); return np.minimum(d, np.where(P[:, 0] > .03, lap, 9))
def front(P): return np.minimum(smax(trunk(P) - .012, -cap(P, (-.004, 0, 1.51), (.0, 0, 1.62), .060, .09), .006), collar(P))
def vest(P):
    k = (np.hypot(P[:, 0] / .142, P[:, 1] / .184) - 1) * .15; d = smin(shirt(P, .020, .03, 14, .8), smax(k, np.abs(P[:, 2] - 1.02) - .18, .03), .03) - hang(P, 34, .003); Q = mr(P); d = smax(d, Q[:, 1] - .196 + .040 * sst(1.18, 1.42, P[:, 2]), .008); d = smax(d, .82 - P[:, 2], .005); return smax(d, -np.where(P[:, 0] > 0, np.abs(P[:, 1]) - .004 - .42 * np.maximum(0, P[:, 2] - 1.26), np.hypot(P[:, 0] + .01, P[:, 1]) - .075), .004)
def trouser(P, r, seed, hem=.055, fold=1.):
    Q = mr(P); d = smin(cap(Q, HIP, KNEE, r[0], r[1]), cap(Q, KNEE, ANK, r[1], r[2]), .05); d -= fold * (.0042 * waves(Q * V3(1, 1, 1.3), seed, 30) * (.35 + near(Q, KNEE, .11) + near(Q, HIP, .12)) + ruck(Q[:, 2] + .35 * Q[:, 0], .120, .075, 175, .0045) + ruck(Q[:, 2] - .5 * Q[:, 0], .515, .060, 150, .0022))
    p = smax(trunk(P) - .006, np.abs(P[:, 2] - .90) - .115, .01); p = smin(p, ell(Q, (-.050, .066, .915), (.072, .076, .092)), .02); d = smin(d, p, .030) + .0025 * np.exp(-((Q[:, 1] - .02 - 1.4 * np.maximum(0, Q[:, 2] - .85)) / .010) ** 2) * (P[:, 0] > 0) * near(Q, (.09, .05, .88), .07); return smax(d, hem - P[:, 2], .005)
def suit(P): return trouser(P, (.091, .070, .066), 20)
def jeans(P): return trouser(P, (.087, .059, .0525), 27, .065, 1.15)
def shorts(P): return smax(trouser(P, (.100, .096, .09), 41, .3, .7), .560 - P[:, 2], .005)
def blouse(P):
    Q = mr(P); d = trunkF(P) - .010; k = (np.hypot(P[:, 0] / .118, P[:, 1] / .166) - 1) * .12; d = smin(d, smax(k, np.abs(P[:, 2] - .94) - .13, .03), .06) - hang(P, 44, .0045) * sst(1.30, 1.02, P[:, 2]); t, _ = sleeveN(Q, SHF, AXF, 0, 0); d = smin(d, smax(cap(Q, SHF - AXF * .02, SHF + AXF * .20, .053, .062) - .003 * waves(Q, 47, 36), t - .165, .005), .02); d = smax(d, .800 - P[:, 2], .005); return smax(d, -cap(P, (.010, 0, 1.415), (.05, 0, 1.52), .066, .11), .006)
def cone(P, z0, z1, a, b, hem, n, amp, seed, cx=0.):
    """the skirt part: an oval that widens from z0 down to z1, with n soft pleats that grow towards the hem"""
    k = np.clip((z0 - P[:, 2]) / (z0 - z1), 0, 1); th = np.arctan2(P[:, 1], P[:, 0] - cx); q = k ** .8; rx, ry = a[0] + (b[0] - a[0]) * q, a[1] + (b[1] - a[1]) * q; f = 1 + amp * k ** 1.3 * (np.sin(n * th + 1.3 * np.sin(2 * th + seed) + 2 * k) + .45 * np.sin((2 * n + 1) * th + seed)); r = np.hypot((P[:, 0] - cx) / rx, P[:, 1] / ry); return smax((r / f - 1) * .8 * np.minimum(rx, ry), np.maximum(P[:, 2] - z0, hem - P[:, 2]), .006)
def kdress(P):
    Q = mr(P); d = trunkF(P) - .009 + .0015 * waves(P * V3(1, 1, 2), 51, 24); d = smin(d, cone(P, .99, .40, (.098, .135), (.158, .182), .400, 6, .050, 1.), .045); t, _ = sleeveN(Q, SHF, AXF, 0, 0); d = smin(d, smax(cap(Q, SHF - AXF * .03, SHF + AXF * .18, .056, .060) - .003 * waves(Q, 47, 36), t - .150, .005), .018); return smax(d, -cap(P, (.004, 0, 1.415), (.05, 0, 1.50), .072, .10), .006)
def ldress(P):
    Q = mr(P); d = trunkF(P) - .014 + .002 * waves(P * V3(1, 1, 2), 53, 22); d = smin(d, cone(P, 1.06, .07, (.104, .138), (.192, .212), .075, 7, .065, 2.4), .06); s = chain(Q, SHF, ELF, WRF, (.055, .056, .064)) - .004 * waves(Q * V3(1, 1, 1.5), 57, 30); return smin(d, smax(s, (Q - WRF) @ (WRF - ELF) / np.linalg.norm(WRF - ELF) + .006, .005), .02)
WRF = V3(-.004, .334, .858)
def pleats(P):
    th = np.arctan2(P[:, 1], P[:, 0]); k = np.clip((1.00 - P[:, 2]) / .52, 0, 1); d = cone(P, 1.005, .47, (.112, .150), (.176, .208), .475, 3, .01, 0.); return d - .0085 * k * np.abs(((th * 24 / (2 * np.pi)) % 1) - .5) * 2
def hijab(P):
    q = P + V3(0, 0, LIFT); n = cap(P, (-.034, 0, 1.44), (-.020, 0, 1.64), .078, .072); d = smin(ell(q, (-.014, 0, 1.728), (.1130, .0935, .0960)), n, .05); d = smin(d, ell(q, (-.002, 0, 1.650), (.092, .078, .090)), .04); Q = mr(P); sl = trunk(P * V3(1, 1.02, 1)) - .034; sl = smax(sl, 1.265 + .55 * np.abs(P[:, 1]) * (P[:, 0] > 0) * .3 - P[:, 2] + .05 * np.sin(P[:, 1] * 9), .01); sl = smax(sl, Q[:, 1] - .235, .02); d = smin(d, sl, .055)
    d -= .0050 * np.sin(62 * (P[:, 2] - .55 * P[:, 1]) + 2.2 * np.sin(P[:, 1] * 13 + 1)) * sst(1.62, 1.50, P[:, 2]) * sst(-.09, .02, P[:, 0]) + .0030 * waves(P * V3(1, 1, .6), 61, 32); hole = np.maximum(np.hypot(P[:, 1] / .0540, (q[:, 2] - 1.6800) / .0820) - 1, 0) * .05; hole = np.where(P[:, 0] > .012, (np.hypot(P[:, 1] / .0535, (q[:, 2] - 1.6790) / .0830) - 1) * .06, .05); return smax(d, -hole, .006)
def wrap(P):
    q = P + V3(0, 0, LIFT); d = smin(ell(q, (-.020, 0, 1.758), (.1120, .0915, .0820)), ell(q, (-.078, .008, 1.812), (.060, .064, .056)), .05); d = smin(d, ell(q, (-.035, 0, 1.835), (.060, .062, .040)), .05); d = smax(d, -(P[:, 2] - 1.668 - np.maximum(0, P[:, 0] + .02) * .62 - .02 * (P[:, 0] < -.05) * 0), .010); return d - .0042 * np.sin(95 * (P[:, 2] + .35 * np.abs(P[:, 1]) - .3 * P[:, 0]) + 1.6 * np.sin(P[:, 1] * 24))
def afro(P): q = P + V3(0, 0, LIFT); d = ell(q, (-.026, 0, 1.752), (.1120, .0980, .0960)); d = smin(d, ell(q, (-.070, 0, 1.705), (.055, .070, .055)), .03); d = smax(d, -(q[:, 2] - np.where(P[:, 0] > .02, 1.768 - .16 * np.maximum(0, np.abs(P[:, 1]) - .028), np.where(np.abs(P[:, 0] + .0) < .022, 1.712, 1.672))), .014); return d - .0022 * waves(P, 63, 120) - .0012 * waves(P, 64, 260)
def braids(P):
    q = P + V3(0, 0, LIFT); d = ell(q, (-.020, 0, 1.740), (.0985, .0815, .0835)); d = smin(d, ell(q, (-.055, 0, 1.690), (.050, .058, .055)), .03); d = smax(d, -(q[:, 2] - np.where(P[:, 0] > .02, 1.768 - .16 * np.maximum(0, np.abs(P[:, 1]) - .028), np.maximum(1.655, 1.700 + 1.2 * np.minimum(0, P[:, 0] + .02) + (np.abs(P[:, 0]) < .022) * .012))), .010); d -= .0020 * np.cos(P[:, 1] * 420) * (P[:, 0] < .06)
    b = smin(ell(P, (-.118, 0, 1.690), (.036, .044, .036)), cap(P, (-.128, 0, 1.68), (-.108, 0, 1.44), .030, .020, (1, 1.5, 1)) - .002 * np.sin(P[:, 1] * 300 + 40 * P[:, 2]), .02); return smin(d, b, .015)
def shoe(P):
    Q = mr(P); d = smin(ell(Q, (.004, .102, .058), (.076, .040, .050)), ell(Q, (.100, .110, .038), (.082, .0445, .036)), .045); d = smin(d, cap(Q, (-.018, .100, .06), (-.016, .100, .098), .044, .043), .02); d = smax(d, P[:, 2] - .108 + .10 * np.maximum(0, P[:, 0]) * 1.6, .008); d -= .0028 * np.sin(P[:, 0] * 210) * np.exp(-((Q[:, 1] - .104) / .018) ** 2) * (P[:, 0] > .025) * (P[:, 0] < .105) * (P[:, 2] > .05); so = smax(smin(ell(Q, (.0, .102, .014), (.086, .043, .05)), ell(Q, (.112, .111, .014), (.082, .049, .05)), .05), np.abs(P[:, 2] - .013) - .0135, .004); return smin(d, so, .003)
def flat(P):                                                            # a closed low shoe / ballerina
    Q = mr(P); d = smin(ell(Q, (.040, .104, .048), (.080, .0375, .038)), ell(Q, (.108, .108, .030), (.058, .0465, .026)), .03); d = smin(d, ell(Q, (-.045, .100, .044), (.038, .034, .040)), .02); d = smax(d, P[:, 2] - .052 - .5 * np.maximum(0, -P[:, 0] - .02), .004); so = smax(smin(ell(Q, (-.02, .101, .010), (.066, .036, .04)), ell(Q, (.100, .108, .010), (.070, .049, .04)), .05), np.abs(P[:, 2] - .008) - .0085, .003); return smin(d, so, .003)
def pack(P): d = box(P, (-.185, 0, 1.255), (.062, .135, .190), .045); d = smin(d, box(P, (-.250, 0, 1.180), (.026, .100, .095), .022), .014) - .003 * waves(P, 70, 22); t = trunk(P) - .020; Q = mr(P); st = np.maximum(np.maximum(t, -(t + .010)), np.abs(Q[:, 1] - .100 - .10 * np.maximum(0, 1.25 - P[:, 2])) - .017); st = np.maximum(st, 1.10 - P[:, 2]); return np.minimum(d, st)
def bag(P):
    c = V3(-.045, .228, .905); q = P - c; d = box(P, tuple(c), (.135, .034, .105), .028) - .0022 * waves(P, 81, 24); d = np.minimum(d, box(P, tuple(c + V3(0, .036, .035)), (.128, .004, .062), .004)); ss = lambda a, b: cap(P, a, b, .010, .010, (1.4, .55, 1)); return np.minimum(d, np.minimum(ss((.055, .215, 1.0), (.052, .125, 1.375)), np.minimum(ss((.052, .125, 1.375), (-.075, .120, 1.375)), ss((-.075, .120, 1.375), (-.135, .215, 1.0)))))
# ---------- colours (what stays white in the picture is given a colour by the app)
KS = V3(3., 6., 11.)                                                    # skin: how many times the skin the whitest point can be
ONE = lambda n, *c: np.ones((n, 1)) * V3(*c)
def weave(P, a=.05): return 1 + a * waves(P, 90, 900)[:, None] + a * waves(P, 91, 60)[:, None]
def line(x, w): return np.exp(-(x / w) ** 2)
def cskin(F, **k): return lambda P, n: facecolour(P, F, V3(1, 1, 1), **k) / KS if False else None
SK0 = V3(.135, .058, .031)
def chead(F, **k): return lambda P, n: facecolour(P, F, SK0, **k) / SK0 / KS
def cskinp(P, n): return ONE(len(P), 1, 1, 1) * (1 + .06 * waves(P, 54, 70)[:, None] + .05 * waves(P, 55, 300)[:, None]) / KS
def chand(P, n):
    c = cskinp(P, n); Q = mr(P); D = HDIR / np.linalg.norm(HDIR); N = V3(-.35, 1, .10); N = N - D * (N @ D); N /= np.linalg.norm(N); m = mr(n); m[:, 1] = n[:, 1] * np.sign(P[:, 1]); pal = sst(.15, .75, -(m @ N)) * sst(-.01, .03, (Q - WR) @ D); c = c * (1 - pal[:, None]) + c * V3(1.9, 1.75, 1.7) * pal[:, None]; t = (Q - WR) @ D; kn = sum(np.exp(-((t - a) / .004) ** 2) for a in (.096, .134)) * sst(.2, .8, m @ N); return c * (1 - .22 * kn[:, None])
def cleg(P, n): Q = mr(P); return cskinp(P, n) * (1 - .22 * near(Q, (.045, .094, .505), .035)[:, None])
def cplain(P, n): return ONE(len(P), .80, .80, .80) * weave(P)
def seam(P, c, x, w=.0014, k=.55): return c * (1 - k * np.exp(-(x / w) ** 2))[:, None]
def ctee(P, n):
    c = cplain(P, n); Q = mr(P); t = (Q - SH) @ AX; c = seam(P, c, (t - .178) + 9 * (t < .1), .0012, .3); c = seam(P, c, P[:, 2] - .862 + .006 * P[:, 0] / .1, .0012, .3); r = np.hypot(P[:, 0] - .004, P[:, 1]); return seam(P, c, r - .079 + 9 * (P[:, 2] < 1.42), .0014, .4)
def cshirt(P, n):
    c = cplain(P, n); fr = P[:, 0] > .03; c = seam(P, c, P[:, 1] - .015 + 9 * ~fr, .0012, .40); c = seam(P, c, P[:, 1] + .015 + 9 * ~fr, .0010, .22); b = fr & (np.hypot(P[:, 1], ((P[:, 2] - .90) % .092) - .046) < .0050) & (P[:, 2] < 1.48); c[b] = V3(.55, .55, .53)
    pk = np.maximum(np.abs(P[:, 1] - .078) - .046, np.abs(P[:, 2] - 1.300) - .055); c = seam(P, c, pk + 9 * ~fr, .0014, .30); Q = mr(P); return seam(P, c, (Q - WR) @ (WR - EL) / np.linalg.norm(WR - EL) + .062 + 9 * (Q[:, 1] < .25), .0014, .35)
def cjacket(P, n):
    c = cplain(P, n) * .95; fr = P[:, 0] > .03; Q = mr(P); op = .010 + .165 * np.maximum(0, P[:, 2] - 1.17); c = seam(P, c, Q[:, 1] - op - .046 + 9 * ~(fr & (P[:, 2] > 1.17)), .0018, .55); c = seam(P, c, P[:, 2] - .985 + 9 * ~(fr & (Q[:, 1] > .055) & (Q[:, 1] < .135)), .0022, .5); c = seam(P, c, P[:, 1] + 9 * (P[:, 0] > 0), .0016, .35); b = fr & (np.hypot(P[:, 1] + .022, ((P[:, 2] - 1.02) % .12) - .06) < .0075) & (P[:, 2] < 1.16) & (P[:, 2] > 1.0); c[b] = V3(.05, .045, .04); return c
def cfront(P, n): c = cplain(P, n); return seam(P, c, P[:, 1] - .014, .0012, .4)
def cvest(P, n):
    c = ONE(len(P), .55, .80, .035) * weave(P, .03); z = P[:, 2]; y = np.abs(P[:, 1]); b = np.minimum(np.minimum(np.abs(z - .945), np.abs(z - 1.105)), np.abs(y - .108) + 9 * (z < 1.13)); c[b < .034] = V3(.80, .30, .03); s = b < .024; c[s] = ONE(int(s.sum()), .60, .62, .63) * (1 + .10 * np.sign(np.sin(P[s, 0] * 700) * np.sin((P[s, 2] + P[s, 1]) * 700)))[:, None]; return seam(P, c, P[:, 1] + 9 * (P[:, 0] < 0), .003, .7)
def csuit(P, n): c = cplain(P, n); Q = mr(P); c = seam(P, c, Q[:, 1] - .096 + 9 * ((P[:, 0] < .02) | (P[:, 2] > .86)), .0022, -.18); c = seam(P, c, P[:, 1] + 9 * ((P[:, 2] < .82) | (P[:, 0] < 0)), .0012, .5); w = P[:, 2] > .985; c[w] = V3(.035, .030, .026); return seam(P, c, Q[:, 1] - .05 - .9 * (1.0 - P[:, 2]) + 9 * ((P[:, 2] < .86) | (P[:, 0] < 0)), .0014, .45)
def cjeans(P, n):
    Q = mr(P); c = ONE(len(P), .62, .66, .72) * (1 + .10 * waves(P, 93, 700) + .10 * waves(P * V3(1, 1, .3), 94, 90))[:, None]; f = near(Q, (.08, .098, .70), .13) + .7 * near(Q, (.07, .1, .50), .07) + .5 * near(Q, (-.10, .07, .88), .09); c = c * (1 + .42 * f)[:, None]; side = (Q[:, 1] > .10) & (np.abs(P[:, 0] + .004) < .03) ; c = seam(P, c, P[:, 0] + .004 + 9 * ~side, .0018, .35); c = seam(P, c, Q[:, 2] - .082, .0014, .35)
    gold = lambda x: np.exp(-(x / .0009) ** 2)[:, None]; bk = P[:, 0] < -.05; pk = np.maximum(np.abs(Q[:, 1] - .072) - .040 + .10 * np.maximum(0, .88 - P[:, 2]), np.abs(P[:, 2] - .885) - .048); g = gold(pk + 9 * ~bk) + gold(P[:, 2] - .972) + gold(np.hypot(P[:, 2] - .995, Q[:, 1] - .125) - .062 + 9 * ((P[:, 0] < .02) | (P[:, 2] > .975))) + gold(P[:, 1] - .016 + 9 * ((P[:, 0] < 0) | (P[:, 2] < .87))); g = np.clip(g, 0, 1); c = c * (1 - g) + V3(1.0, .62, .25) * .8 * g; return seam(P, c, P[:, 1] + 9 * (P[:, 2] < .84), .0014, .5)
def cblouse(P, n): c = cplain(P, n); fr = P[:, 0] > .02; c = seam(P, c, P[:, 1] + 9 * ~fr, .0012, .35); b = fr & (np.hypot(P[:, 1] - .006, ((P[:, 2] - .90) % .075) - .0375) < .0042) & (P[:, 2] < 1.36); c[b] = V3(.9, .88, .8); return c
def cloth_uv(P): return np.arctan2(P[:, 1], P[:, 0]) * .165, P[:, 2]
def ckitenge(P, n):
    """a print of our own: rows of round flowers in a net of diamonds"""
    u, v = cloth_uv(P); Q = mr(P); t_ = (Q - SHF) @ AXF; a = (t_ > .055) & (np.linalg.norm(Q - SHF - t_[:, None] * AXF, axis=1) < .080) & (Q[:, 1] > .13); u = np.where(a, P[:, 0], u); v = np.where(a, (Q - SHF) @ AXF + 1.3, v); s = .0865; row = np.floor(v / s); x = ((u / s + .5 * (row % 2)) % 1 - .5) * s; y = ((v / s) % 1 - .5) * s; r = np.hypot(x, y); th = np.arctan2(y, x); c = ONE(len(P), .030, .230, .300); net = np.abs(((np.abs(x) + np.abs(y)) / s * 2) - .92) < .10; c[net] = V3(.70, .66, .50); pet = r < .026 * (.72 + .28 * np.cos(th * 8)); c[pet] = V3(.72, .30, .03); c[r < .0125] = V3(.55, .035, .045); c[r < .0055] = V3(.80, .70, .35); c[(np.abs(r - .0325) < .0016)] = V3(.75, .72, .60); w = np.abs(P[:, 2] - 1.055) < .014; c[w & ~a] = V3(.02, .09, .13); c[P[:, 2] < .418] = V3(.02, .09, .13); return c * weave(P, .04)
def cfloral(P, n):
    """dark cloth with large pale leaves and flowers, of our own"""
    u, v = cloth_uv(P); Q = mr(P); t_ = (Q - SHF) @ AXF; a = (t_ > .055) & (np.linalg.norm(Q - SHF - t_[:, None] * AXF, axis=1) < .080) & (Q[:, 1] > .13); c = ONE(len(P), .011, .015, .050); R = np.random.default_rng(5); C = [V3(.55, .50, .40), V3(.02, .07, .42), V3(.62, .58, .50), V3(.32, .30, .26)]
    for i in range(96):
        cu, cv = R.uniform(-.52, .52), R.uniform(.05, 1.38); rr = R.uniform(.028, .058); k = R.integers(3, 7); ph = R.uniform(0, 6.28); du = (u - cu + .518) % 1.037 - .518; r = np.hypot(du, v - cv); th = np.arctan2(v - cv, du); m = r < rr * (.62 + .38 * np.abs(np.cos((th + ph) * k / 2))); q = C[i % 4]; c[m] = q * (.55 + .55 * np.clip(r[m] / rr, 0, 1))[:, None]; c[r < rr * .16] = V3(.50, .30, .05)
    c[a] = V3(.012, .022, .21) if True else c[a]; return c * weave(P, .04)
def cgirl(P, n): return cplain(P, n)
def chijab(P, n): return ONE(len(P), .86, .86, .86) * weave(P, .03)
def cwrap(P, n): p = P[:, 2] + .35 * np.abs(P[:, 1]) - .3 * P[:, 0]; k = np.sin(p * 190); c = ONE(len(P), .030, .230, .300); c[k > .35] = V3(.72, .30, .03); c[k > .88] = V3(.75, .70, .50); c[(k < -.72)] = V3(.55, .035, .045); return c * weave(P, .04)
def chair(P, n): return ONE(len(P), .50, .50, .50) * (1 + .5 * waves(P, 65, 420) + .3 * waves(P, 66, 900))[:, None].clip(.2, 2)
def cbraid(P, n): return ONE(len(P), .50, .50, .50) * (.55 + .45 * np.cos(P[:, 1] * 420) + .35 * np.sin(P[:, 0] * 500 + P[:, 2] * 500))[:, None].clip(.15, 2)
def cshoe(P, n): c = ONE(len(P), .55, .55, .55); so = P[:, 2] < .0262; c[so] = V3(.90, .90, .88); Q = mr(P); l = (np.abs(Q[:, 1] - .104) < .017) & (P[:, 0] > .025) & (P[:, 0] < .105) & (P[:, 2] > .05) & (np.sin(P[:, 0] * 420) > .1); c[l] = V3(.92, .92, .92); c[np.abs(P[:, 2] - .0265) < .0012] *= .4; return c
def cflat(P, n): c = ONE(len(P), .60, .60, .60); c[P[:, 2] < .0165] = V3(.18, .15, .12); return c
def cpack(P, n): c = cplain(P, n); z = np.maximum(np.abs(P[:, 1]) - .098, np.abs(P[:, 2] - 1.180) - .090); c = seam(P, c, z + 9 * (P[:, 0] > -.24), .0018, .6); a = np.abs(P[:, 2] - 1.36 + .4 * (np.abs(P[:, 1]) / .14) ** 4 * .1); return seam(P, c, a + 9 * (P[:, 0] > -.13), .0018, .6)
def cbag(P, n): c = ONE(len(P), .62, .62, .62) * (1 + .07 * waves(P, 95, 420))[:, None]; q = P - V3(-.045, .228, .905); c = seam(P, c, np.maximum(np.abs(q[:, 0]) - .120, np.abs(q[:, 2] - .035) - .055) + 9 * (q[:, 1] < .03), .0014, .5); g = (np.hypot(q[:, 0], q[:, 2] + .012) < .010) & (q[:, 1] > .036); c[g] = V3(.95, .80, .45); return c
# ---------- which bones hold a corner: (first, second, share of the first, share of the pelvis)
def pick(s, z): return np.where(s > 0, B_[z + 'L'], B_[z + 'R'])
def w_leg(P, J):
    Q = mr(P); s = P[:, 1]; k = sst(J[8][2] + .055, J[8][2] - .055, P[:, 2]); a, b, w = pick(s, 'th'), pick(s, 'sh'), 1 - k; ft = P[:, 2] < J[8][2] * .5; f = sst(.125, .075, P[:, 2]); a = np.where(ft, pick(s, 'sh'), a); b = np.where(ft, pick(s, 'ft'), b); w = np.where(ft, 1 - f, w)
    h = J[7][2]; return a, b, w, np.maximum(sst(h - .115, h + .045, P[:, 2] + .25 * np.minimum(0, P[:, 0])), sst(.045, .0, Q[:, 1]) * sst(h - .16, h - .10, P[:, 2]))
def w_trouser(P, J): a, b, w, p = w_leg(P, J); lo = P[:, 2] < J[8][2] * .5; a = np.where(lo, pick(P[:, 1], 'sh'), a); w = np.where(lo, 1., w); return a, b, w, p
def w_foot(P, J): a = pick(P[:, 1], 'ft'); return a, a, np.ones(len(P)), np.zeros(len(P))
def w_top(P, J):
    Q = mr(P); S, E_, s = V3(*J[5]), V3(*J[6]), P[:, 1]; A = (E_ - S) / np.linalg.norm(E_ - S); t = (Q - S) @ A; r = np.linalg.norm(Q - S - t[:, None] * A, axis=1); up = sst(-.050, .075, t) * sst(.112, .078, r); a = np.full(len(P), B_['chest']); b = pick(s, 'up'); w = 1 - up; el = np.linalg.norm(E_ - S); far = up > .995; k = sst(el - .05, el + .05, t); a = np.where(far, pick(s, 'up'), a); b = np.where(far, pick(s, 'fo'), b); w = np.where(far, 1 - k, w)
    o = J[0][2] - .96; z = P[:, 2] - o; p = sst(1.18, 1.00, z) * (1 - up); th = .30 * sst(.97, .83, z) * sst(.0, .07, Q[:, 1]) * (1 - up); low = (z < .97) & (up < .01); a = np.where(low, pick(s, 'th'), a); w = np.where(low, 1., w); p = np.where(low, 1 - th, p); return a, b, w, p
def w_arm(P, J): Q = mr(P); S, E_ = V3(*J[5]), V3(*J[6]); A = (E_ - S) / np.linalg.norm(E_ - S); t = (Q - S) @ A; el = np.linalg.norm(E_ - S); return pick(P[:, 1], 'up'), pick(P[:, 1], 'fo'), 1 - sst(el - .05, el + .05, t), np.zeros(len(P))
def w_head(P, J): k = sst(J[2][2] - .055, J[2][2] + .045, P[:, 2]); n = len(P); return np.full(n, B_['head']), np.full(n, B_['chest']), k, np.zeros(n)
def w_skirt(P, J):
    a, b, w, p = w_top(P, J); h = J[0][2]; th = np.degrees(np.arctan2(P[:, 1], P[:, 0])); q = ((th - 45) / 90) % 4; i = np.floor(q).astype(int) % 4; f = q - np.floor(q); ring = np.array([B_['sFL'], B_['sBL'], B_['sBR'], B_['sFR']]); lo = P[:, 2] < h + .05; lo &= np.abs(P[:, 1]) < .24; m = sst(h - .10, h + .05, P[:, 2]); return np.where(lo, ring[i], a), np.where(lo, ring[(i + 1) % 4], b), np.where(lo, 1 - f, w), np.where(lo, m, p)
def w_back(P, J): n = len(P); return np.full(n, 1), np.full(n, 1), np.ones(n), sst(1.20, .98, P[:, 2]) * .85
def w_prop(P, J): n = len(P); return np.full(n, 17), np.full(n, 17), np.ones(n), np.zeros(n)
# ---------- the picture: each piece is laid out by sums, so that the three sizes share one picture
def around(P, c, cut, R):                                              # angle about an axis; cut: turn so that the cut is out of sight
    a = np.arctan2(P[..., 1] - c[1], P[..., 0] - c[0]); return (a - cut + np.pi) % (2 * np.pi) - np.pi
def near_(a, m): return a - np.round((a - m) / (2 * np.pi)) * 2 * np.pi
def sleevechart(P, S, A, ref):                                          # along the arm and round it
    d = P - S; t = d @ A; e = V3(*ref) - A * (V3(*ref) @ A); e /= np.linalg.norm(e); g = np.cross(A, e); return t, np.arctan2(d @ g, d @ e)
def lay(kind, T, N, sk):
    """T (n,3,3) corners, N (n,3) normals -> chart number of each face, u, v in metres for each corner"""
    n = len(T); C = T.mean(1); ch = np.zeros(n, int); u = np.zeros((n, 3)); v = np.zeros((n, 3)); S, A, E_, W_ = (SH, AX, EL, WR) if sk != 'F' else (SHF, AXF, ELF, WRF)
    def cyl_(m, c, R, cut=0., stretch=0., rise=0.):
        X = T[m]; am = np.arctan2((X[..., 1] - c[1]).mean(1), (X[..., 0] - c[0]).mean(1)) - cut; am = (am + np.pi) % (2 * np.pi) - np.pi; a = near_(np.arctan2(X[..., 1] - c[1], X[..., 0] - c[0]) - cut, am[:, None]); r = np.hypot(X[..., 1] - c[1], X[..., 0] - c[0]); u[m] = (a + stretch * np.sin(a)) * R; v[m] = X[..., 2] + rise * np.maximum(0, R - r) * np.where(X[..., 2] > c[2], 1, 0)
    def arm_(m, S, A, R, ref=(-1, 0, 0)):                                  # the cut of a sleeve lies at the back
        t, a = sleevechart(T[m], S, A, ref); a = a + np.pi; tm, am = sleevechart(T[m].mean(1), S, A, ref); am = (am + np.pi + np.pi) % (2 * np.pi) - np.pi; a = near_(a, am[:, None]); u[m] = a * R; v[m] = -t
    if kind == 'head': cyl_(ch == 0, (-.014, 0, 1.66), .080, 0, .42, .9)
    elif kind == 'hair': cyl_(ch == 0, (-.03, 0, 1.66), .100, 0, 0, .8)
    elif kind in ('top', 'topS'):
        Q = mr(C); t = (Q - S) @ A; r = np.linalg.norm(Q - S - t[:, None] * A, axis=1); arm_f = (t > .035) & (r < .090) & (Q[:, 1] > S[1] - .03); ch[arm_f & (C[:, 1] > 0)] = 1; ch[arm_f & (C[:, 1] <= 0)] = 2; cyl_(ch == 0, (0, 0, 1.30), .165, np.pi * .0, 0, .75)
        A2 = (W_ - S) / np.linalg.norm(W_ - S)
        for k, s in ((1, 1), (2, -1)): f = V3(1, s, 1); arm_(ch == k, S * f, (A2 if kind == 'top' else A) * f, .055)
    elif kind == 'arm': arm_(ch == 0, S, (W_ - S) / np.linalg.norm(W_ - S), .040)
    elif kind == 'hand':
        D = HDIR / np.linalg.norm(HDIR); B = V3(-.35, 1, .10); B = B - D * (B @ D); B /= np.linalg.norm(B); G_ = np.cross(D, B); ch[(N @ B) < 0] = 1; d = T - WR; u[:] = d @ G_; v[:] = -(d @ D)
    elif kind == 'leg': cyl_(ch == 0, (.0, .098, 9), .065, np.pi / 2)
    elif kind == 'shoe': ch[N[:, 2] > .62] = 1; ch[N[:, 2] < -.7] = 2; cyl_(ch == 0, (.045, .106, 9), .075, np.pi); m = ch > 0; u[m] = T[m][..., 1]; v[m] = T[m][..., 0]
    elif kind == 'tube': cyl_(ch == 0, (0, 0, 9), .165, np.pi)
    elif kind == 'box':
        k = np.argmax(np.abs(N) * V3(1, 1, .9), axis=1); ch[:] = k * 2 + (N[np.arange(n), k] < 0); a = [(1, 2), (0, 2), (1, 0)]
        for j in range(3): m = k == j; u[m] = T[m][..., a[j][0]]; v[m] = T[m][..., a[j][1]]
    elif kind == 'umb': u[:] = T[..., 0]; v[:] = T[..., 1]; pole = np.hypot(T[..., 0], T[..., 1]).max(1) < .03; ch[pole] = 1; v[pole] = T[pole][..., 2]
    return ch, u, v
# ---------- the wardrobe: solid, box, step, triangles near / middle / far, colour, chart, bones, joints, half (made on the left, mirrored), what throws shade on it, pixels a metre
FULL = lambda z0, z1, y=.30, x0=-.24, x1=.24: ((x0, -y, z0), (x1, y, z1)); HALF = lambda z0, z1, y1=.48, x0=-.16, x1=.24, y0=-.012: ((x0, y0, z0), (x1, y1, z1))
under = lambda P: smin(trunk(P), leg(mr(P)), .03)
FH = dict(a='man', b='broad', o='old', w='woman', l='lady', c='child')
def hd(k):
    F = FACES[FH[k]]; g = .75 if k == 'o' else 0; thick = 0 if k in 'wl' else .0045
    def f(P):
        d = face(P, F)
        if thick: q, Q = _q(P, F['kid']); d = d - thick * sst(1.764, 1.782, Q[:, 2] + .9 * np.maximum(0, -.0 - Q[:, 0])) * (Q[:, 2] > 1.68) * sst(.03, .0, Q[:, 0] - .07)
        return smax(d, 1.415 - P[:, 2], .004)
    return f, chead(F, beard={'b': .75, 'o': .62}.get(k, .10 if k == 'a' else 0), grey=g, hairline=1. if k not in 'wl' else .9)
W = {}
def add_(n, fn, box_, h, tri, col, chart, bones, sk='M', half=False, occ=None, px=420, keep=None): W[n] = dict(fn=fn, box=box_, h=h, tri=tri, col=col, chart=chart, bones=bones, sk=sk, half=half, occ=occ, px=px, keep=keep)
for k in FH: f, c = hd(k); add_('head_' + k, f, ((-.15, -.115, 1.41), (.13, .115, 1.80)), .0030, (1500, 420, 90), c, 'head', w_head, px=1150 if k != 'c' else 1000, keep=lambda C, N: ~((C[:, 2] < 1.424) & (N[:, 2] < -.6)))
add_('afro', afro, ((-.20, -.12, 1.60), (.12, .12, 1.84)), .0050, (420, 150, 40), chair, 'hair', w_head, px=380, keep=lambda C, N: N @ V3(0, 0, 1) > -.75)
add_('braids', braids, ((-.20, -.10, 1.42), (.10, .10, 1.80)), .0040, (560, 170, 40), cbraid, 'hair', w_head, px=560, keep=lambda C, N: N @ V3(0, 0, 1) > -.8)
add_('wrap', wrap, ((-.18, -.12, 1.60), (.12, .12, 1.88)), .0045, (520, 170, 44), cwrap, 'hair', w_head, px=520, keep=lambda C, N: N @ V3(0, 0, 1) > -.8)
add_('hijab', hijab, ((-.20, -.26, 1.20), (.18, .26, 1.80)), .0055, (1050, 330, 80), chijab, 'hair', w_head, px=420, keep=lambda C, N: ~(C[:, 2] < 1.25))
neckhole = lambda C, N: ~((C[:, 2] > 1.46) & (np.hypot(C[:, 0], C[:, 1]) < .060)); bottom = lambda z: lambda C, N: ~((C[:, 2] < z) & (N[:, 2] < -.6)); cuffcap = lambda C, N: ~((np.abs(C[:, 1]) > .36) & (((mr(C) - WR) @ (WR - EL)) / np.linalg.norm(WR - EL) > -.022) & (N[:, 2] < -.5))
both = lambda *f: lambda C, N: np.all([q(C, N) for q in f], axis=0); slcap = lambda S, A, t: lambda C, N: ~(((mr(C) - S) @ A > t) & ((mr(N) @ A) > .75))
add_('tee', tee, FULL(.83, 1.56, .34), .0070, (900, 260, 64), ctee, 'topS', w_top, keep=both(bottom(.858), slcap(SH, AX, .185)), px=400)
add_('polo', polo, FULL(.83, 1.56, .34), .0060, (1050, 280, 64), cshirt, 'topS', w_top, keep=both(bottom(.858), slcap(SH, AX, .185)), px=400)
add_('shirt', shirtC, FULL(.80, 1.56, .42), .0060, (1500, 400, 84), cshirt, 'top', w_top, keep=both(bottom(.848), cuffcap), px=400)
add_('jacket', jacket, FULL(.78, 1.56, .43), .0060, (1500, 400, 84), cjacket, 'top', w_top, keep=both(bottom(.812), cuffcap), px=400)
add_('front', front, ((.0, -.12, 1.10), (.20, .12, 1.56)), .0060, (260, 60, 10), cfront, 'topS', w_top, keep=lambda C, N: (N[:, 0] > .0) & (C[:, 0] > .02) | (C[:, 2] > 1.47), px=400)
add_('vest', vest, FULL(.80, 1.56, .26, -.26, .26), .0065, (700, 220, 50), cvest, 'topS', w_top, keep=both(bottom(.83), lambda C, N: ~((np.abs(N[:, 1]) > .8) & (C[:, 2] > 1.2) & (np.abs(C[:, 1]) < .17))), px=420)
add_('blouse', blouse, FULL(.78, 1.48, .32), .0065, (900, 260, 64), cblouse, 'topS', w_top, 'F', keep=both(bottom(.812), slcap(SHF, AXF, .155)), px=400)
add_('kdress', kdress, FULL(.38, 1.48, .30), .0070, (1500, 420, 90), ckitenge, 'topS', w_skirt, 'F', keep=both(bottom(.412), slcap(SHF, AXF, .142)), px=430)
add_('ldress', ldress, FULL(.05, 1.48, .38), .0075, (1700, 480, 100), cfloral, 'top', w_skirt, 'F', keep=both(bottom(.088), lambda C, N: ~((np.abs(C[:, 1]) > .30) & (N[:, 2] < -.6) & (C[:, 2] < .885))), px=380)
add_('pleats', pleats, FULL(.45, 1.03, .26), .0060, (900, 260, 50), cgirl, 'tube', w_skirt, 'F', keep=lambda C, N: ~((C[:, 2] < .487) & (N[:, 2] < -.6) | (C[:, 2] > .995) & (N[:, 2] > .6)), px=300)
add_('suit', suit, HALF(.04, 1.03, .22), .0065, (900, 250, 56), csuit, 'leg', w_trouser, half=True, keep=lambda C, N: ~((C[:, 2] < .066) & (N[:, 2] < -.6) | (C[:, 2] > 1.0) & (N[:, 2] > .7)), px=380)
add_('jeans', jeans, HALF(.05, 1.03, .22), .0065, (900, 250, 56), cjeans, 'leg', w_trouser, half=True, keep=lambda C, N: ~((C[:, 2] < .076) & (N[:, 2] < -.6) | (C[:, 2] > 1.0) & (N[:, 2] > .7)), px=460)
add_('shorts', shorts, HALF(.54, 1.03, .24), .0070, (440, 140, 36), csuit, 'leg', w_trouser, half=True, keep=lambda C, N: ~((C[:, 2] < .572) & (N[:, 2] < -.6) | (C[:, 2] > 1.0) & (N[:, 2] > .7)), px=300)
add_('arm', arm, HALF(.90, 1.34, .42, -.10, .08, .19), .0050, (300, 100, 28), cskinp, 'arm', w_arm, half=True, keep=lambda C, N: ~((C[:, 2] < .912) & (N[:, 2] < -.6) | (C[:, 2] > 1.325) & (N[:, 2] > .5)), px=300, occ=tee)
add_('hand', hand, HALF(.66, .965, .54, -.08, .13, .30), .0026, (760, 170, 24), chand, 'hand', w_arm, half=True, keep=lambda C, N: ~((C[:, 2] > .957) & (N[:, 2] > .6)), px=560)
add_('leg', leg, HALF(.0, .72, .20, -.10, .19), .0055, (620, 180, 40), cleg, 'leg', w_leg, half=True, keep=lambda C, N: ~((C[:, 2] > .71) & (N[:, 2] > .6) | (C[:, 2] < .012)), px=280)
add_('shoe', shoe, HALF(-.005, .125, .18, -.10, .22, .03), .0040, (560, 150, 28), cshoe, 'shoe', w_foot, half=True, keep=lambda C, N: ~((C[:, 2] < .006) & (N[:, 2] < -.8)), px=520)
add_('flat', flat, HALF(-.005, .100, .18, -.10, .20, .03), .0038, (420, 120, 24), cflat, 'shoe', w_foot, half=True, keep=lambda C, N: ~((C[:, 2] < .006) & (N[:, 2] < -.8)), px=400)
add_('pack', pack, ((-.30, -.17, 1.02), (.16, .17, 1.54)), .0060, (560, 170, 34), cpack, 'box', w_back, px=300)
add_('bag', bag, ((-.21, .09, .78), (.12, .29, 1.42)), .0045, (420, 130, 26), cbag, 'box', w_back, px=400)
if os.environ.get('ONLY'): W = {k: v for k, v in W.items() if k in os.environ['ONLY'].split(',')}
# ---------- meshes
def mesh_(q, k=1.):
    lo, hi = q['box']; h = q['h'] * k; B8 = 8 * h; lo_ = V3(*lo); n = np.ceil((V3(*hi) - lo_) / B8).astype(int) + 1          # only where the surface can be
    g = np.stack(np.meshgrid(*[np.arange(k) for k in n], indexing='ij'), -1).reshape(-1, 3); near__ = (np.abs(q['fn'](lo_ + (g + .5) * B8)) < 11 * h).reshape(n); sg = q['fn'](lo_ + (g + .5) * B8).reshape(n)
    def f(P): i = tuple(((P - lo_) / B8 + 1e-6).astype(int).T); m = near__[i]; o = np.where(sg[i] < 0, -1., 1.); o[m] = q['fn'](P[m]); return o
    V, F = nets(f, lo, hi, h)
    if q['half']:
        V[:, 1] = np.maximum(V[:, 1], 0); F = F[(V[F][:, :, 1] > 1e-6).any(1)]
    return V, F
def tris_of(V, F, target, name, edge=False):
    me = bpy.data.meshes.new(name); me.from_pydata(V.tolist(), [], F.tolist()); me.validate(); o = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(o); md = o.modifiers.new('d', 'DECIMATE'); md.ratio = min(1, target / (len(F) * 2.))
    ev = o.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh(); ev.calc_loop_triangles(); v = np.empty(len(ev.vertices) * 3, 'f4'); ev.vertices.foreach_get('co', v); f = np.empty(len(ev.loop_triangles) * 3, 'i4'); ev.loop_triangles.foreach_get('vertices', f); bpy.data.objects.remove(o); return v.reshape(-1, 3).astype('f8'), f.reshape(-1, 3)
def settle(fn, P, k=2, e=.0008, most=.004):
    for _ in range(k): d = fn(P); g = grad(fn, P, e); P = P - np.clip(d, -most, most)[:, None] * g / np.maximum((g * g).sum(1), .25)[:, None]
    return P
def fnormal(V, F): n = np.cross(V[F[:, 1]] - V[F[:, 0]], V[F[:, 2]] - V[F[:, 0]]); return n / np.maximum(np.linalg.norm(n, axis=1), 1e-12)[:, None]
def build(name, q):
    fn = q['fn']; V0, F0 = mesh_(q); out = []; keep = q['keep'] or (lambda C, N: np.ones(len(C), bool)); Fa = np.concatenate([F0[:, [0, 1, 2]], F0[:, [0, 2, 3]]]); kp = keep(V0[F0].mean(1), fnormal(V0, F0)); F0 = F0[kp]
    for lod, target in enumerate(q['tri']):
        if lod == 2 and name != 'pleats' and q['h'] * 2.4 < .015: V0, F0 = mesh_(q, 2.4); F0 = F0[keep(V0[F0].mean(1), fnormal(V0, F0))]
        V, F = tris_of(V0, F0, target / (2 if q['half'] else 1), name)
        for _ in range(4):                                                # the reduction sometimes stops early
            if len(F) > 1.35 * target / (2 if q['half'] else 1): V, F = tris_of(V, F, target / (4 if q['half'] else 2), name)
        if q['half']: mid = V[:, 1] < .005 + .006 * lod
        V = settle(fn, V, 2, .003, .006 if lod < 2 else .012)
        if q['half']: V[mid, 1] = 0
        N = grad(fn, V, .0035 if lod == 0 else .008); N /= np.maximum(np.linalg.norm(N, axis=1), 1e-9)[:, None]
        if q['half']: N[mid, 1] = 0; N /= np.maximum(np.linalg.norm(N, axis=1), 1e-9)[:, None]
        fl = np.einsum('ij,ij->i', fnormal(V, F), N[F].mean(1)) < 0; ok = np.linalg.norm(np.cross(V[F[:, 1]] - V[F[:, 0]], V[F[:, 2]] - V[F[:, 0]]), axis=1) > 1e-9; F, fl = F[ok], fl[ok]
        ch, u, v = lay(q['chart'], V[F], N[F].mean(1) if q['chart'] not in ('hand', 'shoe', 'box') else fnormal(V, F) * np.where(fl, -1, 1)[:, None], q['sk']); out.append((V, N, F, ch, u, v))
    return out
def umbrella():
    """eight panels between ribs, a pole, a bent grip; the hand holds the origin"""
    out = []
    for n, rings in ((8, 4), (8, 2), (6, 1)):
        V, F = [(0, 0, .86)], []; m = n * 2 if rings > 1 else n
        for r in range(1, rings + 1):
            t = r / rings; R = .54 * math.sin(t * 1.16) / math.sin(1.16)
            for i in range(m): a = i / m * 2 * np.pi; mid = i % 2 if m > n else 0; k = R * (1 - .055 * mid * t); V.append((k * math.cos(a), k * math.sin(a), .60 + .26 * (1 - (t ** 2) * .98) - (.018 * mid * t * (1 - t) * 4) + (.022 * mid if r == rings else 0)))
        for i in range(m): F.append((0, 1 + i, 1 + (i + 1) % m))
        for r in range(1, rings):
            for i in range(m): a, b = 1 + (r - 1) * m + i, 1 + (r - 1) * m + (i + 1) % m; F += [(a, a + m, b + m), (a, b + m, b)]
        if rings > 1:
            s = 6 if rings > 2 else 4; pts = [(0, 0, .885, .004), (0, 0, .55, .0055), (0, 0, .05, .0065), (0, 0, .04, .013), (0, 0, -.055, .013), (.012, 0, -.075, .012), (.035, 0, -.080, .010)][0 if rings > 2 else 1:][:None if rings > 2 else 4]; b0 = len(V)
            for x, y, z, r in pts: V += [(x + r * math.cos(i / s * 2 * np.pi), y + r * math.sin(i / s * 2 * np.pi), z) for i in range(s)]
            for j in range(len(pts) - 1):
                for i in range(s): a, b = b0 + j * s + i, b0 + j * s + (i + 1) % s; F += [(a, a + s, b + s), (a, b + s, b)]
        V, F = np.array(V, 'f8'), np.array(F); N = np.zeros_like(V); fn_ = np.cross(V[F[:, 1]] - V[F[:, 0]], V[F[:, 2]] - V[F[:, 0]]); fn_[(fn_[:, 2] < 0) & (V[F][:, :, 2].min(1) > .56) & (np.hypot(*V[F][:, :, :2].mean(1).T) > .02)] *= -1; [np.add.at(N, F[:, i], fn_) for i in range(3)]; N /= np.maximum(np.linalg.norm(N, axis=1), 1e-9)[:, None]; ch, u, v = lay('umb', V[F], None, 'M'); out.append((V, N, F, ch, u, v))
    return out
def cumb(P, n):
    a = np.arctan2(P[:, 1], P[:, 0]); r = np.hypot(P[:, 0], P[:, 1]); c = ONE(len(P), .80, .80, .80) * (.90 + .10 * np.cos(a * 8))[:, None] * (1 - .35 * np.exp(-(np.abs(((a / (np.pi / 4)) + .5) % 1 - .5) * r * .78 / .0035) ** 2))[:, None]; p = r < .03; c[p & (P[:, 2] > .045)] = V3(.45, .46, .48); c[p & (P[:, 2] <= .045)] = V3(.03, .03, .03); return c
bpy.ops.wm.read_factory_settings(use_empty=True); M_ = {}
def tick(w): print('@', w, round(time.time() - T0, 1), flush=True)
import hashlib, inspect, pickle; SRC_ = open(os.path.abspath(__file__)).read(); LIB_ = open(os.path.join(HERE_, 'people_lib.py')).read(); CUT_ = SRC_[SRC_.index('# ---------- bodies'):SRC_.index('# ---------- colours')] ; MESHY = SRC_[SRC_.index('# ---------- meshes'):SRC_.index('def umbrella')] + SRC_[SRC_.index('# ---------- the picture'):SRC_.index('# ---------- the wardrobe')]
def body_(f): return inspect.getsource(f) if f else ''
def kept(n, q, tag, make, more=''):                                      # pieces that did not change are taken from the last run (WORLD_TMP)
    ent = next(l for l in SRC_.split('\n') if l.startswith("add_('" + n.split('_')[0] ) or n.startswith('head_') and l.startswith("for k in FH")) if n != 'umbrella' else ''; hh = [z for z in CUT_.split('\ndef ')[1:] if z.split('(')[0] in HELP or z.split('(')[0] == body_(q['fn'])[4:].split('(')[0]]
    k = hashlib.md5((ent + ''.join(hh) + body_(q['fn']) + MESHY + (LIB_ if n.startswith('head_') or n == 'hand' else '') + more).encode()).hexdigest()[:12]; f = f'{TMP}/{n}.{tag}'
    if os.path.exists(f): o = pickle.load(open(f, 'rb')); 
    if os.path.exists(f) and o[0] == k: return o[1]
    v = make(); pickle.dump((k, v), open(f, 'wb')); return v
HELP = ('trunk', 'trunkF', 'arm', 'chain', 'leg', 'hang', 'ruck', 'cone', 'collar', 'sleeveN', 'trouser')
for n, q in W.items(): M_[n] = kept(n, q, 'mesh', lambda: build(n, q)); print(n, [len(m[2]) * (2 if q['half'] else 1) for m in M_[n]], end='  ', flush=True)
if not os.environ.get('ONLY') or 'umbrella' in os.environ['ONLY']: M_['umbrella'] = umbrella(); W['umbrella'] = dict(fn=None, col=cumb, chart='umb', bones=w_prop, sk='M', half=False, occ=None, px=230)
tick('meshes')
# ---------- places in the picture
PX = float(os.environ.get('PXK', 1)); AW, AH = 2048, 2048; charts = []
for n, m in M_.items():
    V, N, F, ch, u, v = m[0]
    for k in np.unique(ch): s = ch == k; bb = [u[s].min(), v[s].min(), u[s].max(), v[s].max()]; charts.append([n, k, bb, W[n]['px'] * PX])
def shelves(k):
    x = y = h = 0; pos = {}; l = sorted(charts, key=lambda c: -(c[2][3] - c[2][1]) * c[3])
    for c in l:
        w_, h_ = int(math.ceil((c[2][2] - c[2][0]) * c[3] * k)) + 8, int(math.ceil((c[2][3] - c[2][1]) * c[3] * k)) + 8
        if x + w_ > AW: x = 0; y += h; h = 0
        pos[(c[0], c[1])] = (x + 4, y + 4, c[3] * k, c[2]); x += w_; h = max(h, h_)
    return pos, y + h
kf = 3.
while shelves(kf)[1] > AH: kf *= .985
POS_, used = shelves(kf); print('picture scale', round(kf, 2), 'used', used)
def place_(n, ch, u, v):
    U = np.zeros(u.shape + (2,))
    for k in np.unique(ch):
        p = POS_.get((n, k)); s = ch == k
        if p is None: k2 = min((c for (a, c) in POS_ if a == n), key=lambda c: abs(c - k)); p = POS_[(n, k2)]
        x, y, d, bb = p; U[s, :, 0] = x + (np.clip(u[s], bb[0], bb[2]) - bb[0]) * d; U[s, :, 1] = y + (bb[3] - np.clip(v[s], bb[1], bb[3])) * d
    return U
def raster(U, A, w, h, Z=None):
    """fills triangles: U (n,3,2) pixels, A (n,3,k) values; Z: nearest wins, first column of A is the depth"""
    out = np.zeros((h, w, A.shape[2])); hit = np.zeros((h, w), bool); zb = np.full((h, w), -1e9) if Z else None
    for t in range(len(U)):
        a, b, c = U[t]; x0, y0 = np.floor(U[t].min(0) - 1).astype(int); x1, y1 = np.ceil(U[t].max(0) + 1).astype(int); x0, y0, x1, y1 = max(x0, 0), max(y0, 0), min(x1, w - 1), min(y1, h - 1); D = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])
        if x1 < x0 or y1 < y0 or abs(D) < 1e-9: continue
        X, Y = np.meshgrid(np.arange(x0, x1 + 1) + .5, np.arange(y0, y1 + 1) + .5); q = ((X - a[0]) * (c[1] - a[1]) - (Y - a[1]) * (c[0] - a[0])) / D; r = ((b[0] - a[0]) * (Y - a[1]) - (b[1] - a[1]) * (X - a[0])) / D; e = -1e-6 if Z else -.75 / max(1, abs(D) ** .5); m = (q >= e) & (r >= e) & (q + r <= 1 - e)
        if not m.any(): continue
        val = A[t, 0] + q[m][:, None] * (A[t, 1] - A[t, 0]) + r[m][:, None] * (A[t, 2] - A[t, 0]); yy, xx = np.nonzero(m); yy += y0; xx += x0
        if Z: k = val[:, 0] > zb[yy, xx]; yy, xx, val = yy[k], xx[k], val[k]; zb[yy, xx] = val[:, 0]
        else: ins = (q[m] >= 0) & (r[m] >= 0) & (q[m] + r[m] <= 1); k = ins | ~hit[yy, xx]; yy, xx, val = yy[k], xx[k], val[k]
        out[yy, xx] = val; hit[yy, xx] = True
    return out, hit
PIC = np.zeros((AH, AW, 3)); DONE = np.zeros((AH, AW), bool)
def shade(q, P, n0):
    fn = q['fn']
    if fn is None: return q['col'](P, n0)
    P = settle(fn, P, 2, .0006); g = grad(fn, P, .0009); g /= np.maximum(np.linalg.norm(g, axis=1), 1e-9)[:, None]; flip = np.sign((g * n0).sum(1))[:, None]; flip[flip == 0] = 1; occ = (lambda X: np.minimum(fn(X), q['occ'](X))) if q['occ'] else fn; ao = np.ones(len(P))
    for r, k in ((.006, .16), (.018, .20), (.045, .22), (.10, .20)): ao -= np.clip(1 - occ(P + g * r) / r, 0, 1) * k
    skin = q['chart'] in ('head', 'arm', 'hand', 'leg') and q['col'] not in (csuit, cjeans); fold = ((g - n0 * flip) @ V3(.40, 0, .92)); c = q['col'](P, g); return np.clip(c * (np.clip(ao * 1.06, .22, 1.04) * np.clip(1 + (.35 if skin else .62) * fold, .55, 1.5))[:, None], 0, 1)
for n, m in M_.items():
    V, N, F, ch, u, v = m[0]; U = place_(n, ch, u, v); A = np.concatenate([V[F], N[F]], 2); outer = W[n]['chart'] in ('head', 'hair', 'top', 'topS'); od = np.argsort(np.hypot(V[F].mean(1)[:, 0] * (1.6 if outer else 0), V[F].mean(1)[:, 1]), kind='stable') if outer else slice(None); o, hit = raster(U[od], A[od], AW, AH); X = o[hit]; n0 = X[:, 3:]; n0 = n0 / np.maximum(np.linalg.norm(n0, axis=1), 1e-9)[:, None]; c = kept(n, W[n], 'paint', lambda: np.concatenate([shade(W[n], X[i:i + 60000, :3], n0[i:i + 60000]) for i in range(0, len(X), 60000)]), str(POS_) + SRC_[SRC_.index('# ---------- colours'):SRC_.index('# ---------- which bones')] + SRC_[SRC_.index('def shade'):SRC_.index('tick(\'painted\')')] + LIB_); print(n, round(time.time() - T0), end=' ', flush=True); PIC[hit] = c; DONE |= hit
tick('painted')
for _ in range(6):                                                        # colours run on past the edges
    s = np.zeros_like(PIC); w = np.zeros((AH, AW))
    for dy, dx in ((0, 1), (0, -1), (1, 0), (-1, 0)): r = np.roll(DONE, (dy, dx), (0, 1)); s += np.roll(PIC, (dy, dx), (0, 1)) * r[..., None]; w += r
    new = ~DONE & (w > 0); PIC[new] = s[new] / w[new][:, None]; DONE |= new
PIC[~DONE] = .2; im8 = Image.fromarray((np.sqrt(np.clip(PIC, 0, 1)) * 255 + .5).astype('uint8'))
# ---------- who is who. c: which colour the app gives to a piece (0 skin, 1 upper, 2 lower, 3 hair, 4 shoes, 5 bag, 6 as painted, 7 second upper)
S_ = dict(M=1., F=.935, C=.695); SHEAD = dict(M=1., F=.95, C=.86)
def scale_(sk): return [SHEAD[sk] if i == 2 else S_[sk] if i < 17 else 1. for i in range(18)]
PAL = json.load(open(os.path.join(HERE_, 'world_walkers.json')))
# ---------- out
R_ = {3: 5, 4: 6, 7: 10, 8: 11, 9: 12, 13: 14, 15: 16}; R_.update({b: a for a, b in list(R_.items())}); JS = dict(M=JM, F=JF, C=JC)
P_, N_, U_, BN, IX, mods, tot = [], [], [], [], [], {}, [0, 0]
for n, m in M_.items():
    q = W[n]; L = []
    for V, N, F, ch, u, v in m:
        uv = place_(n, ch, u, v) / V3(AW, AH)[:2]; key = np.round(uv * 16384).astype(int); full = np.concatenate([F.reshape(-1, 1), key.reshape(-1, 2)], 1); uq, inv = np.unique(full, axis=0, return_inverse=True); vi = uq[:, 0]; T = inv.reshape(-1, 3); X = V[vi]; a, b, w, p = q['bones'](X, JS[q['sk']])
        # first come first served: keeps corners that are used together together
        order = np.full(len(uq), -1); k = 0
        for i in T.ravel():
            if order[i] < 0: order[i] = k; k += 1
        back = np.argsort(order); T = order[T]; L.append([tot[0], len(uq), tot[1], T.size]); tot[0] += len(uq); tot[1] += T.size; P_.append(np.round(X[back] / 2.2 * 32767)); N_.append(np.round(N[vi][back] * 127)); U_.append(np.round(uq[back, 1:] / 16384 * 65535)); BN.append(np.stack([a[back], b[back], np.round(w[back] * 255), np.round(p[back] * 255)], 1)); IX.append(T.ravel())
    mods[n] = dict(sk=q['sk'], h=int(q['half']), l=L)
cat = np.concatenate; pos, nor, uvs, bon, idx = cat(P_).astype('<i2'), cat(N_).astype('i1'), cat(U_).astype('<u2'), cat(BN).astype('u1'), cat(IX).astype('<u2')
head_ = dict(v=1, n=tot, J=JS, S={k: scale_(k) for k in JS}, mods=mods, looks=PAL['looks'], skin=PAL['skin'], K=(np.sqrt(SK0 * KS)).round(4).tolist(), SK=np.sqrt(KS).round(4).tolist()); hj = json.dumps(head_, separators=(',', ':')).encode(); hj += b' ' * (-len(hj) % 8)
nor4 = nor.tobytes(); nor4 += b'\0' * (-len(nor4) % 4); blob = b'KWAL' + struct.pack('<I', len(hj)) + hj + pos.tobytes() + (b'\0' * (-pos.nbytes % 4)) + nor4 + uvs.tobytes() + bon.tobytes() + idx.tobytes()
out = TMP if os.environ.get('ONLY') else OUT; open(out + '/walkers.bin', 'wb').write(blob); im8.save(out + '/walkers.webp', quality=int(os.environ.get('Q', 82)), method=6); print('walkers.bin', len(blob) // 1024, 'KB', tot, '; walkers.webp', os.path.getsize(out + '/walkers.webp') // 1024, 'KB')
im8.save(TMP + '/sheet.png'); tick('written')
if 'blend' in sys.argv:
    for n, m in M_.items(): V, N, F = m[0][:3]; me = bpy.data.meshes.new(n); me.from_pydata(V.tolist(), [], F.tolist()); o = bpy.data.objects.new(n, me); bpy.context.scene.collection.objects.link(o)
    bpy.ops.wm.save_as_mainfile(filepath=TMP + '/walkers.blend')
