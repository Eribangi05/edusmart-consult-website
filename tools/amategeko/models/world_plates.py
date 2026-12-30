"""Number plates for the vehicles, one sheet: assets/models/plates.webp (1024 x 1024).
Layout as published for Rwanda: black on white in front, black on yellow behind, R + two letters, three digits, one letter, 520 x 110 mm.
The digits are always 000: a placeholder, so that no picture can show the plate of a real vehicle. No emblem, no security mark.
Motorcycles (two lines) are an approximation. Run: python world_plates.py"""
import os, random
from PIL import Image, ImageDraw, ImageFont, ImageFilter, ImageChops
OUT = os.path.join(os.path.dirname(__file__), '../../../amategeko/assets/models/plates.webp')
FONT = os.environ.get('PLATE_FONT', '/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf'); K = 4; random.seed(4)
CARS = ['RAA 000 A', 'RAB 000 C', 'RAC 000 F', 'RAD 000 K', 'RAE 000 M', 'RAF 000 P', 'RAG 000 S', 'RAH 000 V']      # row 0: the learner
def word(txt, w, h):
    f = ImageFont.truetype(FONT, h * 2); a = f.getbbox(txt); im = Image.new('L', (a[2] - a[0], a[3] - a[1])); ImageDraw.Draw(im).text((-a[0], -a[1]), txt, 255, font=f); return im.resize((w, h), Image.LANCZOS)
def sheet(w, h, base, words):
    W, H = w * K, h * K; im = Image.new('RGB', (W, H), base); d = ImageDraw.Draw(im); r = K * 9; im.paste((22, 22, 24), (0, 0, W, H)); d.rounded_rectangle((K, K, W - K, H - K), r, base); d.rounded_rectangle((K * 4, K * 4, W - K * 4, H - K * 4), r - K * 3, None, (24, 24, 26), int(K * 2.4))
    m = Image.new('L', (W, H))
    for t, x, y, a, b in words: m.paste(word(t, int(a * K), int(b * K)), (int(x * K), int(y * K)))
    lift = m.filter(ImageFilter.GaussianBlur(K * .9)); hi = ImageChops.subtract(ImageChops.offset(lift, -K, -K), lift); lo = ImageChops.subtract(ImageChops.offset(lift, K, K), lift)      # pressed letters: light above, shade below
    im.paste(tuple(min(255, c + 34) for c in base), (0, 0), hi); im.paste(tuple(int(c * .52) for c in base), (0, 0), lo); im.paste((20, 20, 22), (0, 0), m)
    dirt = Image.effect_noise((W // 24, H // 24), 60).resize((W, H), Image.BICUBIC).filter(ImageFilter.GaussianBlur(K * 5)); shade = Image.linear_gradient('L').resize((W, H)); mask = ImageChops.multiply(dirt, shade).point(lambda v: int(v * .34)); im.paste((112, 74, 48), (0, 0), mask)
    d = ImageDraw.Draw(im)
    if w > 300:
        for x in (.31, .69): cx, cy, q = W * x, H * .14, K * 4; d.ellipse((cx - q, cy - q, cx + q, cy + q), (150, 152, 155), (70, 72, 75), K // 2); d.line((cx - q * .6, cy, cx + q * .6, cy), (80, 82, 85), K // 2)
    return im.resize((w, h), Image.LANCZOS)
im = Image.new('RGB', (1024, 1024), (30, 30, 32)); WH, YE = (232, 233, 228), (240, 180, 20)
for i, t in enumerate(CARS):
    a, b, c = t.split()
    for k, col in enumerate((WH, YE)): im.paste(sheet(508, 108, col, [(a, 34, 21, 168, 70), (b, 226, 21, 160, 70), (c, 416, 21, 54, 70)]), (k * 512 + 2, i * 112 + 2))
for i, t in enumerate(['RE 000 A', 'RE 000 D', 'RF 000 H', 'RF 000 L', 'RG 000 N', 'RG 000 T', 'RH 000 W']): a, b, c = t.split(); im.paste(sheet(140, 96, YE, [(a, 42, 11, 56, 33), (b, 17, 52, 68, 34), (c, 97, 52, 24, 34)]), (i * 146 + 2, 908))
im.save(OUT, quality=80, method=6); print(os.path.getsize(OUT) // 1024, 'KB'); im.save('/tmp/work/w/pl.png')
