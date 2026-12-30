"""Concrete, grass, stains (macro) and sky pictures, made with numpy only. All tile."""
import numpy as np, sys
from PIL import Image, ImageDraw
from world_common import *
R = np.random.default_rng(5)

def stones(n, count, r0, r1, seed):
    """Aggregate: little rounded stones, nearest one wins. Returns height and a random value for each stone."""
    r = np.random.default_rng(seed); p = r.random((count, 2)) * n; rad = r.uniform(r0, r1, count); val = r.random(count); H = np.zeros((n, n)); V = np.full((n, n), .5)
    k = int(r1 + 2); yy, xx = np.mgrid[-k:k + 1, -k:k + 1]
    for (cx, cy), q, v in zip(p, rad, val):
        a = r.random() * 3.14; dx, dy = xx - cx % 1, yy - cy % 1; u, w = dx * np.cos(a) + dy * np.sin(a), (dy * np.cos(a) - dx * np.sin(a)) * 1.35
        h = np.clip(1 - (u * u + w * w) / (q * q), 0, 1); iy, ix = (int(cy) + yy) % n, (int(cx) + xx) % n; m = h > H[iy, ix]; H[iy, ix] = np.where(m, h, H[iy, ix]); V[iy, ix] = np.where(m, v, V[iy, ix])
    return H, V

def concrete(n=1024):
    """Beige-brown brushed concrete, 5 m of it: ripples left by the broom, pores, a joint along two edges."""
    y, x = np.mgrid[0:n, 0:n] / n; w = (fbm(n, n, 2.2, 61, 2, 30) - .5) * .05; r = fbm(n, n, .5, 62, 24, 190, 14); r2 = fbm(n, n, .3, 63, 60, 400, 9); row = (np.arange(n) + (w * n)) .astype(int) % n; r = np.take_along_axis(r.T, row.T, 0).T if False else r
    a = .53 + (r - .5) * .11 + (r2 - .5) * .10 + (fbm(n, n, .4, 64, 40) - .5) * .10 + (fbm(n, n, 1.8, 65, 2, 30) - .5) * .13; H, V = stones(n, 5200, .8, 2.3, 6); a -= H * .10 * (V > .45); a += H * .09 * (V < .2)
    e = np.minimum(np.minimum(x, 1 - x), np.minimum(y, 1 - y)) * n; a -= .13 * np.exp(-(e / 1.4) ** 2)
    c = np.dstack([a * 1.17, a * 1.02, a * .845]); tint = (fbm(n, n, 2.0, 66, 1, 12) - .5)[..., None] * np.array([.03, .01, -.02]); save('concrete.webp', c + tint, 60)

def macro(n=1024):
    """Big changes over about 24 m: worn wheel paths, patches, oil, hairline cracks. 0.5 = no change."""
    a = .5 + (fbm(n, n, 2.4, 11, 1, 40) - .5) * .42 + (fbm(n, n, 1.2, 12, 20, 200) - .5) * .12
    im = Image.new('L', (n * 2, n * 2), 0); d = ImageDraw.Draw(im)
    def crack(x, y, a, l, w):
        for i in range(l):
            a += R.normal(0, .23); x2, y2 = x + np.cos(a) * 9, y + np.sin(a) * 9
            for ox in (-2 * n, 0, 2 * n):
                for oy in (-2 * n, 0, 2 * n): d.line([x + ox, y + oy, x2 + ox, y2 + oy], fill=int(130 + R.random() * 110), width=w)
            x, y = x2, y2
            if R.random() < .035 and l > 25: crack(x, y, a + R.choice([-1, 1]) * R.uniform(.6, 1.3), l // 3, max(1, w - 1))
    for i in range(9): crack(R.random() * 2 * n, R.random() * 2 * n, R.random() * 6.3, int(R.uniform(40, 120)), 2)
    c = np.asarray(im.resize((n, n), Image.LANCZOS)) / 255.; a = a * (1 - .55 * c)
    im = Image.new('L', (n, n), 0); d = ImageDraw.Draw(im)
    for i in range(60): x, y = R.random(2) * (n - 40) + 20; q = R.uniform(1.5, 9); d.ellipse([x - q, y - q * .8, x + q, y + q * .8], fill=int(R.uniform(60, 190)))
    a -= blur(np.asarray(im) / 255., 2.2) * .22
    for x, y, w, h in ((120, 700, 150, 90), (640, 180, 90, 210)):                                    # repaired patches with a sealed edge
        m = np.zeros((n, n)); m[y:y + h, x:x + w] = 1; e = np.zeros((n, n)); e[y - 2:y + h + 2, x - 2:x + w + 2] = 1; e -= np.where(m > 0, 1, 0) * 0; m = blur(m, 1.2); ring = np.clip(blur(e, 1) - m, 0, 1); a = a - m * .055 - ring * .16
    save('macro.webp', a, 58)

def grass(n=1024):
    im = np.zeros((n, n, 3)); base = fbm(n, n, 1.6, 21, 2, 60); g0 = np.array([.23, .29, .10]); g1 = np.array([.37, .44, .16]); im[:] = g0 * .55
    pil = Image.fromarray((im * 255).astype('uint8')); d = ImageDraw.Draw(pil)
    for i in range(62000):                                                                          # blades, darker ones first
        t = i / 62000; x, y = R.random(2) * n; a = R.normal(-1.57, .75) + (R.random() < .3) * R.random() * 6; l = R.uniform(8, 22); b = base[int(y) % n, int(x) % n]
        c = g0 * (1 - b) + g1 * b; c = c * (.5 + .8 * t + R.normal(0, .12)); dry = R.random() < .10 + .25 * (b > .62); c = np.array([.60, .54, .30]) * (.55 + .5 * t) if dry else c; c = tuple(int(v * 255) for v in np.clip(c, 0, 1))
        x2, y2 = x + np.cos(a) * l, y + np.sin(a) * l
        for ox in (-n, 0, n):
            for oy in (-n, 0, n):
                if -30 < x + ox < n + 30 and -30 < y + oy < n + 30: d.line([x + ox, y + oy, x2 + ox, y2 + oy], fill=c, width=1 + (l > 15))
    a = np.asarray(pil) / 255.; a = blur(a, .55); save('grass.webp', a, 55)

def sky(w=2048, h=512):
    """The upper half of the sky: across = round the compass, up = height from the horizon (0) to overhead (1), v = (height/90)^0.6"""
    v = 1 - (np.arange(h) + .5) / h; el = (v ** (1 / .6)) * np.pi / 2; az = (np.arange(w) + .5) / w * 2 * np.pi; EL, AZ = np.meshgrid(el, az, indexing='ij')
    t = np.sin(EL)[..., None]; hor, mid, top = np.array([.80, .885, .955]), np.array([.47, .70, .93]), np.array([.17, .42, .78])
    c = hor + (mid - hor) * sm(0, .30, t) + (top - mid) * sm(.18, 1, t)
    n = 2048; X = np.cos(AZ) / (np.tan(EL) + .16); Y = np.sin(AZ) / (np.tan(EL) + .16)                    # a cloud layer seen in perspective
    def smp(f, s, ox=0, oy=0): return f[((Y * s + oy) * n).astype(int) % n, ((X * s + ox) * n).astype(int) % n]
    big = fbm(n, n, 2.2, 31, 2, 14); det = blur(fbm(n, n, 2.9, 32, 6, 500), 2.2); wis = fbm(n, n, 2.6, 33, 3, 500, .25)
    dens = lambda ox, oy: smp(big, .17, ox, oy) * .55 + smp(det, .17, ox, oy) * .62
    D = dens(0, 0); L = dens(-.0035, .003); a = sm(.63, .90, D); shade = np.clip(.5 + (D - L) * 5.5, 0, 1) - .22 * sm(.75, 1.0, D)
    thin = sm(.55, .95, smp(wis, .10)) * .34; fade = sm(.02, .16, EL)
    c = c * (1 - (thin * fade)[..., None]) + np.array([.97, .98, 1.]) * (thin * fade)[..., None]
    col = np.array([.74, .80, .88]) + (np.array([1., .995, .98]) - np.array([.74, .80, .88])) * np.clip(shade + .35, 0, 1)[..., None]
    A = (a * .93 * sm(.015, .10, EL))[..., None]; c = c * (1 - A) + col * A
    save('sky.webp', np.clip(blur(np.pad(c, ((40, 40), (0, 0), (0, 0)), 'edge'), .7)[40:-40], 0, 1), 78)
def env(n=256):
    """What shiny things reflect: sky and hills on a disc, straight up in the middle, the horizon at the rim. Needs sky.webp and hills.webp."""
    S = np.asarray(Image.open(OUT + '/sky.webp').convert('RGB')) / 255.; H = np.asarray(Image.open(OUT + '/hills.webp').convert('RGBA')) / 255.
    q = (np.arange(n) + .5) / n * 2 - 1; X, Z = np.meshgrid(q, q); r2 = np.minimum(X * X + Z * Z, 1); y = (1 - r2) / (1 + r2); el = np.degrees(np.arcsin(y)); az = (np.arctan2(Z, X) / (2 * np.pi)) % 1
    c = S[np.clip(((1 - (el / 90) ** .6) * S.shape[0]).astype(int), 0, S.shape[0] - 1), (az * S.shape[1]).astype(int) % S.shape[1]]
    h = H[np.clip(((14 - el) / 18 * H.shape[0]).astype(int), 0, H.shape[0] - 1), (az * H.shape[1]).astype(int) % H.shape[1]]; a = h[..., 3:] * (el < 14)[..., None]
    save('env.webp', c * (1 - a) + h[..., :3] * a, 80)
for f in (sys.argv[1:] or ['concrete', 'macro', 'grass', 'sky', 'env']): globals()[f]()
