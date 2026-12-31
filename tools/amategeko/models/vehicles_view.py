"""The picture on the card of a vehicle to choose: python vehicles_view.py <jeep|hatch|pickup> <its .pkl file>  (left by the script of that model)"""
import sys, pickle, tempfile, importlib
name, file = sys.argv[1:3]; sys.argv = sys.argv[:1]
importlib.import_module('vehicles_' + name)
from vehicles_lib import *
from PIL import Image
SIZE = dict(jeep=(4.95, 1.90, 1.10, (.80, .81, .82)), hatch=(3.70, 1.50, .66, (.42, .015, .02)), pickup=(5.33, 1.80, 1.20, (.045, .10, .20)))
L, H, ro, c = SIZE[name]; cx = L / 2 - ro; k = L / 4.88 * (1.08 if name == 'jeep' else 1.); MATS['paint']['map'] = name + '-ao.webp'
gr, sd, piv = pickle.load(open(file, 'rb'))[:3]
if name == 'jeep':                                   # its file keeps one wheel, at the origin: put five in place
    J = sys.modules['vehicles_jeep']; one = [(k, v) for k, v in gr.items() if k[0] == 'wheel']; gr = {k: v for k, v in gr.items() if k[0] != 'wheel'}
    for i, (x, y, z, a) in enumerate(((J.WB, J.TRK, J.R, 0), (J.WB, -J.TRK, J.R, 180), (0, J.TRK, J.R, 0), (0, -J.TRK, J.R, 180), (J.SPX, J.SPY, J.SPZ, 90))):
        M = rotm('z', a)
        for kk, (P, N, U) in one: gr[('w%d' % i, kk[1])] = (P @ M.T + [x, y, z], N @ M.T, U); sd[('w%d' % i, kk[1])] = sd[kk]
reset(); g = world(1., 4.2, (.55, .62, 1.), ground=True, gcol=(.33, .30, .26)); g.is_shadow_catcher = True
to_scene(gr, sd, c, skip=()); t = tempfile.mktemp('.png'); shoot(t, (cx + 5.6 * k, 5. * k, 1.5 + .35 * (H - 1.4)), (cx, 0, H * .47), 53, (1280, 800), 40, film=True)
im = Image.open(t).convert('RGBA').resize((640, 400), Image.LANCZOS); out = f'{OUT}/view-{name}.webp'
for q in (88, 78, 68, 58, 48):
    im.save(out, quality=q, method=6, alpha_quality=90)
    if os.path.getsize(out) < 45000: break
print(out, os.path.getsize(out))
