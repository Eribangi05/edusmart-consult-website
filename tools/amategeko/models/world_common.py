"""Shared helpers for the pictures of the training ground (world_*.py). Run with a Python that has bpy, numpy and Pillow."""
import os, numpy as np
from PIL import Image
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '../../..'))
OUT = os.path.join(ROOT, 'amategeko/assets/world'); TMP = os.environ.get('WORLD_TMP', '/tmp/world'); os.makedirs(TMP, exist_ok=True); os.makedirs(OUT, exist_ok=True)

def fbm(h, w, beta=2.0, seed=0, lo=0, hi=1e9, ax=1.0):
    """Tileable noise 0..1: power spectrum 1/f^beta between lo and hi cycles per picture. ax stretches it sideways."""
    r = np.random.default_rng(seed); f = np.hypot(np.fft.fftfreq(h)[:, None] * h, np.fft.fftfreq(w)[None, :] * w * ax)
    a = np.where((f >= max(lo, .5)) & (f <= hi), np.maximum(f, .5) ** (-beta / 2), 0); x = np.fft.ifft2(np.fft.fft2(r.standard_normal((h, w))) * a).real
    x = (x - x.mean()) / x.std(); return np.clip(x * .18 + .5, 0, 1)

def blur(a, s):
    """Tileable gaussian blur, s in pixels."""
    h, w = a.shape[:2]; g = np.exp(-2 * (np.pi * s) ** 2 * (np.fft.fftfreq(h)[:, None] ** 2 + np.fft.fftfreq(w)[None, :] ** 2))
    f = lambda c: np.fft.ifft2(np.fft.fft2(c) * g).real
    return f(a) if a.ndim == 2 else np.dstack([f(a[..., i]) for i in range(a.shape[2])])

def sm(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def save(name, a, q=80, **k):
    im = Image.fromarray((np.clip(a, 0, 1) * 255 + .5).astype('uint8')) if not isinstance(a, Image.Image) else a
    p = os.path.join(OUT, name); im.save(p, quality=q, method=6, **k); print(name, im.size, os.path.getsize(p) // 1024, 'KB'); return im
