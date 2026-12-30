"""Pictures of the finished models: python vehicles_shots.py [name ...]  (needs the .pkl files that the model scripts leave in WORK)"""
import sys, pickle
from vehicles_lib import *
import vehicles_car, vehicles_big, vehicles_moto
from PIL import Image
SIZE = dict(car=(4.88, 1.48, 1.13), moto=(2.05, 1.65, .35), truck=(8.5, 2.75, 2.2), coaster=(7., 2.6, 1.8), bus=(9.6, 3., 2.6))

def save(png, out, kb, size=None):
    im = Image.open(png).convert('RGBA'); im = im.resize(size, Image.LANCZOS) if size else im
    for q in (90, 84, 78, 70, 62, 54, 46, 38, 30):
        im.save(out, quality=q, method=6, alpha_quality=90)
        if os.path.getsize(out) < kb * 1024: break
    print(os.path.basename(out), im.size, os.path.getsize(out) // 1024, 'KB', q, flush=True)

def scene(name, colour=None, skip=(), shadow=True, sun=(.55, .62, 1.)):
    MATS['paint2']['color'] = (.010, .055, .36) if name == 'moto' else (.80, .81, .82); MATS['paint']['map'] = name + '-ao.webp'
    gr, sh, piv = pickle.load(open(f'{WORK}/{name}.pkl', 'rb')); reset(); g = world(1.0, 4.2, sun, ground=True, gcol=(.33, .30, .26))
    if shadow: g.is_shadow_catcher = True
    else: g.visible_camera = False
    to_scene(gr, sh, colour, skip=skip)

def go(name):
    L, H, ro = SIZE[name]; cx = L / 2 - ro; t = f'{WORK}/_t.png'; k = L / 4.88
    # portrait, three-quarter front
    scene(name); f = (cx + 5.6 * k, 5.0 * k, 1.5 + .35 * (H - 1.4)); look = (cx, 0, H * (.50 if name == 'car' else .46)); lens = dict(car=55, moto=36, truck=50, coaster=50, bus=47)[name]
    shoot(t, f, look, lens, (1280, 800), 48, film=True); save(t, f'{OUT}/view-{name}.webp', 45, (640, 400)); Image.open(t).save(f'{WORK}/final-{name}.png')
    if name == 'car':
        os.makedirs(OUT + '/shots', exist_ok=True); save(t, f'{OUT}/shots/car-front.webp', 160, (1000, 625))
        shoot(t, (cx, 13, 1.25), (cx, 0, .80), 86, (1280, 640), 48, film=True); save(t, f'{OUT}/shots/car-side.webp', 160, (1000, 500)); Image.open(t).save(f'{WORK}/final-car-side.png')
        scene(name, sun=(-.55, .45, 1.)); shoot(t, (cx - 7.2, 3.4, 1.75), (cx - .1, 0, .76), 56, (1280, 800), 48, film=True); save(t, f'{OUT}/shots/car-rear.webp', 160, (1000, 625)); Image.open(t).save(f'{WORK}/final-car-rear.png')
        scene(name, sun=(.55, -.62, 1.)); shoot(t, (cx + 5.6, -5.0, 1.5), look, 55, (1280, 800), 48, film=True); save(t, f'{OUT}/view-auto.webp', 45, (640, 400))
    for out, c, sk in ([('car', None, ()), ('car-white', None, ('livery', 'roofsign')), ('car-red', (.50, .012, .015), ('livery', 'roofsign')), ('car-blue', (.02, .10, .42), ('livery', 'roofsign'))] if name == 'car' else [(name, None, ())]):
        scene(name, c, sk, shadow=False, sun=(.25, .45, 1.)); shoot(t, (cx, 0, 30), (cx, 0, 0), 50, (400, 840), 48, ortho=L * 1.045, up=(1, 0, 0), film=True); save(t, f'{OUT}/top-{out}.webp', 30, (200, 420))
        if out == 'car': shoot(t, (cx, 0, 30), (cx, 0, 0), 50, (1000, 480), 48, ortho=L * 1.045, up=(0, 1, 0), film=True); save(t, f'{OUT}/shots/car-top.webp', 160)

if __name__ == '__main__':
    for n in sys.argv[1:] or SIZE: go(n)
