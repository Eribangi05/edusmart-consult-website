"""Number plates for the vehicles, one sheet: assets/models/plates-own.webp (1024 x 1024).
Layout as published for Rwanda: black on white in front, black on yellow behind, R + two letters, three digits, one letter, 520 x 110 mm.
Ten rows. Every sign has its own fixed place, so ground3d.js can take each sign from another row and give every vehicle a number of its own.
Only the series RAV to RAZ and RV to RZ occur. They are ahead of what is issued (lists of the revenue authority of 2026 reach RAI and RJ), so no picture shows the plate of a
real vehicle. No emblem, no security mark. Motorcycles (two lines) are an approximation. When the layout changes, give the file a new name too:
a phone may still keep the old picture, and signs cut from it would be broken. Run: python world_plates.py"""
import os, random
from PIL import Image, ImageDraw, ImageFont, ImageFilter, ImageChops
OUT = os.path.join(os.path.dirname(__file__), '../../../amategeko/assets/models/plates-own.webp')
FONT = os.environ.get('PLATE_FONT', '/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf'); K = 4; random.seed(4)
THIRD, LAST = 'VWXYZVWXYZ', 'ACDFBHKLMP'
def word(txt, w, h):
    f = ImageFont.truetype(FONT, h * 2); a = f.getbbox(txt); im = Image.new('L', (a[2] - a[0], a[3] - a[1])); ImageDraw.Draw(im).text((-a[0], -a[1]), txt, 255, font=f); return im.resize((w, h), Image.LANCZOS)
DIRT = {}      # the same on every row, or the parts would not fit together
def sheet(w, h, base, words):
    W, H = w * K, h * K; im = Image.new('RGB', (W, H), base); d = ImageDraw.Draw(im); r = K * 9; im.paste((22, 22, 24), (0, 0, W, H)); d.rounded_rectangle((K, K, W - K, H - K), r, base); d.rounded_rectangle((K * 4, K * 4, W - K * 4, H - K * 4), r - K * 3, None, (24, 24, 26), int(K * 2.4))
    m = Image.new('L', (W, H))
    for t, x, y, a, b in words:
        if t in '1I': x, a = x + a * .2, a * .6
        m.paste(word(t, int(a * K), int(b * K)), (int(x * K), int(y * K)))
    lift = m.filter(ImageFilter.GaussianBlur(K * .9)); hi = ImageChops.subtract(ImageChops.offset(lift, -K, -K), lift); lo = ImageChops.subtract(ImageChops.offset(lift, K, K), lift)      # pressed letters: light above, shade below
    im.paste(tuple(min(255, c + 34) for c in base), (0, 0), hi); im.paste(tuple(int(c * .52) for c in base), (0, 0), lo); im.paste((20, 20, 22), (0, 0), m)
    dirt = DIRT.setdefault((w, h), Image.effect_noise((W // 24, H // 24), 60)).resize((W, H), Image.BICUBIC).filter(ImageFilter.GaussianBlur(K * 5)); shade = Image.linear_gradient('L').resize((W, H)); mask = ImageChops.multiply(dirt, shade).point(lambda v: int(v * .34)); im.paste((112, 74, 48), (0, 0), mask)
    d = ImageDraw.Draw(im)
    if w > 300:
        for x in (.31, .69): cx, cy, q = W * x, H * .14, K * 4; d.ellipse((cx - q, cy - q, cx + q, cy + q), (150, 152, 155), (70, 72, 75), K // 2); d.line((cx - q * .6, cy, cx + q * .6, cy), (80, 82, 85), K // 2)
    return im.resize((w, h), Image.LANCZOS)
im = Image.new('RGB', (1024, 1024), (30, 30, 32)); WH, YE = (232, 233, 228), (240, 180, 20)
for i in range(10):
    n = str(i); car = [('R', 34, 21, 52, 70), ('A', 88, 21, 54, 70), (THIRD[i], 148, 21, 54, 70), (n, 226, 21, 48, 70), (n, 282, 21, 48, 70), (n, 338, 21, 48, 70), (LAST[i], 416, 21, 54, 70)]
    for k, col in enumerate((WH, YE)): im.paste(sheet(508, 108, col, car).resize((424, 98), Image.LANCZOS), (k * 428 + 2, i * 101 + 2))
    im.paste(sheet(140, 96, YE, [('R', 41, 11, 26, 33), (THIRD[i], 73, 11, 26, 33), (n, 17, 52, 19, 34), (n, 41, 52, 19, 34), (n, 65, 52, 19, 34), (LAST[i], 97, 52, 24, 34)]).resize((160, 98), Image.LANCZOS), (860, i * 101 + 2))
im.save(OUT, quality=80, method=6); print(os.path.getsize(OUT) // 1024, 'KB')
