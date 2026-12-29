"""Draw reveal effect sheet (29 Dec 2026, Harley: "I prefer how the heroes reveal/appear in high seas hero"): art/ui/draw_fx.webp.
5 rows = colours (white, green, blue, purple, gold), 4 columns = flash block, bright ring, light rays, soft rim glow. Cell 192 px, the tile is 108 px wide in it.
python3 dev/ui/build_draw_fx.py"""
import numpy as np, os
from PIL import Image
C, T = 192, 54.0
COL = [((214, 222, 232), (255, 255, 255)), ((64, 210, 96), (226, 255, 206)), ((54, 164, 255), (214, 244, 255)), ((150, 52, 255), (246, 206, 255)), ((255, 196, 40), (255, 250, 200))]
y, x = np.mgrid[0:C, 0:C] + 0.5; x -= C / 2; y -= C / 2
def sd(r, h): qx, qy = np.abs(x) - h + r, np.abs(y) - h + r; return np.hypot(np.maximum(qx, 0), np.maximum(qy, 0)) + np.minimum(np.maximum(qx, qy), 0) - r
d, rad, ang = sd(17, T), np.hypot(x, y), np.arctan2(y, x); cl = lambda v: np.clip(v, 0, 1); rng = np.random.default_rng(7)
def streaks(n, lo, hi, sharp): # light streaks round the middle
    a = np.zeros((C, C))
    for i in range(n):
        c, w, L, k = (i + rng.uniform(-.35, .35)) / n * 2 * np.pi - np.pi, rng.uniform(.035, .1), rng.uniform(lo, hi), rng.uniform(.45, 1)
        da = np.abs((ang - c + np.pi) % (2 * np.pi) - np.pi); a = np.maximum(a, k * cl(1 - da / w) ** sharp * cl(1 - rad / L) ** .8)
    return a
inside, st, ray = cl(.5 - d), streaks(26, 60, 96, 1.2), streaks(22, 62, 96, 1.4)
def cell(col, hot, a, h):
    h = cl(h); rgb = np.array(col)[None, None] * (1 - h[..., None]) + np.array(hot)[None, None] * h[..., None]; return np.dstack([rgb, cl(a) * 255]).round().astype(np.uint8)
sheet = np.zeros((C * 5, C * 4, 4), np.uint8); fade = cl((95 - np.maximum(np.abs(x), np.abs(y))) / 22)
for r, (c, hot) in enumerate(COL):
    glow = np.exp(-np.maximum(d, 0) / 13) * fade
    cells = [cell(c, hot, np.maximum(inside, glow * .55), (.04 + .8 * np.exp(-(rad / 34) ** 2) + .5 * st) * inside),
             cell(c, hot, np.maximum(cl(1 - np.abs(d + 2) / 5.5) ** .7, np.exp(-np.abs(d + 2) / 9) * .75 * fade), cl(1 - np.abs(d + 2) / 6)),
             cell(c, hot, ray * cl((96 - rad) / 26) * cl(rad / 14), cl(.75 - rad / 110)),
             cell(c, hot, np.maximum(cl(1 - np.abs(d + 1) / 2.6) * .95, np.exp(-np.abs(d) / 6.5) * .62 * fade), cl(1 - np.abs(d + 1) / 4) * .85)]
    for i, m in enumerate(cells): sheet[r * C:(r + 1) * C, i * C:(i + 1) * C] = m
out = os.path.join(os.path.dirname(__file__), "../../art/ui/draw_fx.webp"); Image.fromarray(sheet).save(out, quality=88, alpha_quality=92, method=6); print(os.path.getsize(out))
b = Image.new("RGBA", (C * 4, C * 5), (20, 32, 62, 255)); b.alpha_composite(Image.fromarray(sheet)); b.convert("RGB").save("/tmp/fx.jpg")

# the soft light behind the key / ticket (a picture: Unity draws a CSS round gradient with a hard edge)
yy, xx = np.mgrid[0:220, 0:360]; q = np.hypot((xx - 179.5) / 180, (yy - 200) / 200); a = np.clip(1 - q, 0, 1) ** 1.7 * .8
g = np.dstack([np.full(q.shape, 255), 226 - 30 * np.clip(q, 0, 1), 150 - 60 * np.clip(q, 0, 1), a * 255]).round().astype(np.uint8); Image.fromarray(g).save(out.replace("draw_fx", "draw_glow"), quality=90, alpha_quality=95, method=6)
