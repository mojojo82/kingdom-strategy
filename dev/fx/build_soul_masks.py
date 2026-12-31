"""Fear's souls (v2185): the crumble pattern, painted once. python3 dev/fx/build_soul_masks.py -> art/fx/soul_masks.webp
6 columns of 168 x 132 cells = the soul picture's own shape (2.6 x 2.025 hero heights, feet at 1.3): cells 0-11 what is left of him at each step, 12-23 the burning red edge at each step,
24 the see-through streaks, 25 the flakes (8 shapes x 4 reds, 12 px each). A picture, because Unity's canvas can't make masks from numbers."""
import numpy as np
from PIL import Image, ImageDraw
CW, CH, N, C = 168, 132, 12, 6
r = np.random.default_rng(7)
def noise(sc, seed):
    g = np.random.default_rng(seed).random((int(CH * sc) + 3, int(CW * sc) + 3)); y, x = np.mgrid[:CH, :CW] * sc; i, j = x.astype(int), y.astype(int); f, h = x - i, y - j; f = f * f * (3 - 2 * f); h = h * h * (3 - 2 * h)
    return (g[j, i] * (1 - f) + g[j, i + 1] * f) * (1 - h) + (g[j + 1, i] * (1 - f) + g[j + 1, i + 1] * f) * h
yy = (np.arange(CH) / CH * 2.025 - 0.25) / 1.05                              # 0 = top of his head, 1 = feet
th = np.clip(0.62 * (1 - np.clip(yy, 0, 1.1))[:, None] + 0.62 * (0.6 * noise(.16, 1) + 0.4 * noise(.55, 2)) - 0.1, 0, 1)
S = np.zeros((CH * 5, CW * C, 4), "uint8")
def put(n, rgb, a): y, x = n // C * CH, n % C * CW; S[y:y + CH, x:x + CW, :3] = rgb; S[y:y + CH, x:x + CW, 3] = np.clip(a, 0, 1) * 255
for q in range(N):
    d = th - q / (N - 1) * 1.04; put(q, (0, 0, 0), d / .02 if q else np.ones_like(d)); put(N + q, (255, 40, 36), 1 - (d - .02) / .13 if q else np.zeros_like(d))
w = np.asarray(Image.open("art/fx/wake_wisp.png").convert("L").rotate(90, expand=True).resize((CW, CH), Image.LANCZOS), float) / 255; put(24, (0, 0, 0), .66 + .34 * np.clip(w * 1.3, 0, 1))
im = Image.fromarray(S, "RGBA"); K = 8; fl = Image.new("RGBA", (CW * K, CH * K)); D = ImageDraw.Draw(fl)
for c, col in enumerate(((255, 30, 50), (224, 16, 38), (150, 10, 26), (255, 104, 80))):
    for s in range(8):
        cx, cy, a0, ra = (s * 12 + 6) * K, (c * 12 + 6) * K, r.random() * 6.28, .45 + .55 * r.random(); n = 4 if s < 5 else 3
        D.polygon([(cx + np.cos(a0 + k * 6.283 / n) * 4.6 * K * (1 if k % 2 else ra), cy + np.sin(a0 + k * 6.283 / n) * 4.6 * K * (1 if k % 2 else ra)) for k in range(n)], fill=col + (255,))
im.paste(fl.resize((CW, CH), Image.LANCZOS), (25 % C * CW, 25 // C * CH)); im.save("art/fx/soul_masks.webp", quality=88, alpha_quality=90, method=6)
import os; print(im.size, os.path.getsize("art/fx/soul_masks.webp"))
