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
    """Mown grass, 2.4 m of it: short blades that lie every way, a few dry ones, clover; even enough that the repeat is not seen."""
    base = fbm(n, n, 1.2, 21, 5, 90); pil = Image.new('RGB', (n, n), (34, 44, 14)); d = ImageDraw.Draw(pil); N = 92000; g0, g1 = np.array([.24, .335, .085]), np.array([.40, .50, .155])
    for i in range(N):
        t = i / N; x, y = R.random(2) * n; a = R.random() * 6.283; l = R.uniform(5, 15); b = base[int(y) % n, int(x) % n]; k = R.random(); c = g0 * (1 - b) + g1 * b
        if k < .07: c = np.array([.56, .50, .27])
        elif k < .10: c = np.array([.30, .47, .16]); l *= .5
        c = tuple(int(v * 255) for v in np.clip(c * (.50 + .75 * t + R.normal(0, .10)), 0, 1)); x2, y2 = x + np.cos(a) * l, y + np.sin(a) * l
        for ox in ((-n, 0, n) if x < 20 or x > n - 20 else (0,)):
            for oy in ((-n, 0, n) if y < 20 or y > n - 20 else (0,)): d.line([x + ox, y + oy, x2 + ox, y2 + oy], fill=c, width=1 + (k > .97 or l > 13))
    save('grass.webp', blur(np.asarray(pil) / 255., .5), 50)

def soil(n=512):
    """Red-brown earth of Rwanda, 2.2 m: crumbs, small stones, dry grass."""
    a = .52 + (fbm(n, n, 1.5, 71, 2, 200) - .5) * .55 + (fbm(n, n, .3, 72, 40) - .5) * .20; H, V = stones(n, 900, 1.2, 4.2, 73); a += (H * .28 - .10 * (blur(H, 1.5) > .02)) * (V > .35); t = fbm(n, n, 1.8, 74, 1, 20)[..., None]; c = a[..., None] * (np.array([1.16, .70, .44]) * t + np.array([1.06, .76, .54]) * (1 - t)); g = (H > .1) & (V > .8); c[g] = c[g] * .4 + np.array([.55, .50, .44]) * (.5 + .4 * H[g])[:, None]
    pil = Image.fromarray((np.clip(c, 0, 1) * 255).astype('uint8')); d = ImageDraw.Draw(pil); [d.line([x, y, x + np.cos(a) * l, y + np.sin(a) * l], fill=(int(168 * q), int(146 * q), int(92 * q))) for x, y, a, l, q in zip(R.random(420) * n, R.random(420) * n, R.random(420) * 6.3, R.uniform(4, 14, 420), R.uniform(.6, 1.1, 420))]; save('soil.webp', blur(np.asarray(pil) / 255., .45), 52)

def asphalt(n=512):
    """Worn asphalt, 1.6 m: grey chippings bound in black, some polished pale, fine cracks. 0.5 = the mean."""
    H, V = stones(n, 15000, 1.6, 4.4, 81); a = .36 + H ** .5 * (.10 + .30 * V) + .22 * (V > .93) * H + (fbm(n, n, 1.4, 82, 2, 60) - .5) * .22 - .10 * (H < .05); a = blur(a, .55); a = a / a.mean() * .5; save('asphalt.webp', np.dstack([a * 1.01, a, a * .985]), 45)

def sky(w=2048, h=512):
    """The upper half of the sky: across = round the compass, up = height from the horizon (0) to overhead (1), v = (height/90)^0.6.
    Heaped clouds of fair weather over the hills: a layer of drops in space, each look goes through it in steps and asks towards the sun how much light is left."""
    v = 1 - (np.arange(h) + .5) / h; el = (v ** (1 / .6)) * np.pi / 2; az = (np.arange(w) + .5) / w * 2 * np.pi; EL, AZ = np.meshgrid(el, az, indexing='ij'); t = np.sin(EL)[..., None]
    hor, mid, top = np.array([.80, .885, .955]), np.array([.47, .70, .93]), np.array([.17, .42, .78]); c = hor + (mid - hor) * sm(0, .30, t) + (top - mid) * sm(.18, 1, t)
    n = 128; r = np.random.default_rng(77); f = np.fft.fftfreq(n) * n; q = np.sqrt(f[:, None, None] ** 2 + f[None, :, None] ** 2 + f[None, None, :] ** 2)
    a = np.where((q >= 3) & (q <= 50), np.maximum(q, 1) ** -2.35, 0); N = np.fft.ifftn(np.fft.fftn(r.standard_normal((n, n, n))) * a).real.astype('f4'); N = (N - N.mean()) / N.std()
    big = (fbm(512, 512, 2.0, 34, 3, 26).astype('f4') - .5) / .18; B0, B1, CELL, WIDE = 1.15, 2.75, 3.1, 30.             # foot and top of the layer, size of the noise block and of the map of heaps, km
    def look(x, y, z):
        k = (z - B0) / (B1 - B0); g = big[(y / WIDE * 512).astype(int) % 512, (x / WIDE * 512).astype(int) % 512]
        def tri(s, o):
            p = [(u / s * n + o) for u in (x, y, z)]; i = [np.floor(u).astype(int) for u in p]; d = [(u - j).astype('f4') for u, j in zip(p, i)]; out = 0
            for m_ in range(8): b = [(m_ >> e) & 1 for e in range(3)]; out = out + N[(i[0] + b[0]) % n, (i[1] + b[1]) % n, (i[2] + b[2]) % n] * np.prod([d[e] if b[e] else 1 - d[e] for e in range(3)], 0)
            return out
        return np.clip((g * 1.05 - 1.12 + .62 * tri(CELL, 0) + .20 * tri(CELL * .31, 40) - 2.3 * np.maximum(k, 0) ** 1.5) * 2.1, 0, 1) * sm(0, .05, k) * sm(1, .85, k)
    S = np.array([-.42, .36, .8]); S = S / np.linalg.norm(S); D = np.stack([np.cos(EL) * np.cos(AZ), np.cos(EL) * np.sin(AZ), np.sin(EL)], -1).reshape(-1, 3)          # x east, y south, z up
    on = D[:, 2] > .035; D = D[on]; T = np.ones(len(D), 'f4'); L = np.zeros(len(D), 'f4'); K = 64; jit = r.random(len(D)).astype('f4'); E = 11.; mu = D @ S; ph = .72 + .55 * np.maximum(mu, 0) ** 8
    l0, l1 = B0 / D[:, 2], B1 / D[:, 2]; st = (l1 - l0) / K
    for k in range(K):
        s = l0 + (k + jit) * st; i = np.nonzero(T > .02)[0]; x, y, z = (D[i, e] * s[i] for e in range(3)); d = look(x, y, z); j = np.nonzero(d > .003)[0]
        if not len(j): continue
        i, d, x, y, z = i[j], d[j], x[j], y[j], z[j]; o = sum(look(x + S[0] * g, y + S[1] * g, z + S[2] * g) * e for g, e in ((.06, .09), (.18, .15), (.42, .30)))
        lit = np.exp(-o * 7.5) * .78 + np.exp(-o * 1.6) * .22; hgt = np.clip((z - B0) / .9, 0, 1); light = lit * ph[i] * (1 - .45 * np.exp(-d * 9)) * 1.15 + .36 + .20 * hgt; u = np.exp(-d * np.minimum(st[i], .16) * E); L[i] += T[i] * (1 - u) * light; T[i] *= u
    A, LL = np.zeros(h * w), np.zeros(h * w); A[on] = 1 - T; LL[on] = L / np.maximum(1 - T, 1e-3); A, LL = A.reshape(h, w), LL.reshape(h, w); LL = (blur(LL * A, 1.1) / np.maximum(blur(A, 1.1), .02)).clip(0, 1.35)[..., None]; A = blur(A, .8).clip(0, 1)
    col = np.array([.62, .69, .79]) + (np.array([1.02, 1.01, .99]) - np.array([.62, .69, .79])) * sm(.30, 1.10, LL); far = sm(.02, .34, np.sin(EL))[..., None]; col = hor * (1 - far) * 1.01 + col * far
    wis = fbm(2048, 2048, 2.6, 33, 3, 400, .25); X, Y = np.cos(AZ) / (np.tan(EL) + .16), np.sin(AZ) / (np.tan(EL) + .16); thin = (sm(.56, .95, wis[(Y * .10 * 2048).astype(int) % 2048, (X * .10 * 2048).astype(int) % 2048]) * .22 * sm(.02, .16, EL))[..., None]
    c = c * (1 - thin) + np.array([.97, .98, 1.]) * thin; A = (A * sm(.03, .16, EL))[..., None]; c = c * (1 - A) + col * A
    save('sky.webp', np.clip(blur(np.pad(c, ((40, 40), (0, 0), (0, 0)), 'edge'), .6)[40:-40], 0, 1), 82)
def env(n=256):
    """What shiny things reflect: sky and hills on a disc, straight up in the middle, the horizon at the rim. Needs sky.webp and hills.webp."""
    S = np.asarray(Image.open(OUT + '/sky.webp').convert('RGB')) / 255.; H = np.asarray(Image.open(OUT + '/hills.webp').convert('RGBA')) / 255.
    q = (np.arange(n) + .5) / n * 2 - 1; X, Z = np.meshgrid(q, q); r2 = np.minimum(X * X + Z * Z, 1); y = (1 - r2) / (1 + r2); el = np.degrees(np.arcsin(y)); az = (np.arctan2(Z, X) / (2 * np.pi)) % 1
    c = S[np.clip(((1 - (el / 90) ** .6) * S.shape[0]).astype(int), 0, S.shape[0] - 1), (az * S.shape[1]).astype(int) % S.shape[1]]
    h = H[np.clip(((14 - el) / 18 * H.shape[0]).astype(int), 0, H.shape[0] - 1), (az * H.shape[1]).astype(int) % H.shape[1]]; a = h[..., 3:] * (el < 14)[..., None]
    save('env.webp', c * (1 - a) + h[..., :3] * a, 80)
for f in (sys.argv[1:] or ['concrete', 'macro', 'grass', 'soil', 'asphalt', 'sky', 'env']): globals()[f]()
