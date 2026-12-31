"""Cuts the Fear nightmare wraith (GPT, flat green) into body + two forearms that turn at the elbow. python3 dev/fx/fear_wraith_parts.py OUT_DIR"""
import sys, os, numpy as np
from PIL import Image
from scipy import ndimage as nd
O = sys.argv[1]; os.makedirs(O, exist_ok=True)
c = np.asarray(Image.open("art/originals/heroes/siphon/fx/fear_wraith_gpt_v1.png").convert("RGB"), float) / 255
mx = np.maximum(c[..., 0], c[..., 2]); a = np.clip(1 - np.clip(c[..., 1] - mx, 0, 1) * 1.06, 0, 1); a[a < .06] = 0
F = c.copy(); k = np.maximum(a, .05); F[..., 1] = (c[..., 1] - (1 - a)) / k; F[..., 0] /= k; F[..., 2] /= k; F = np.clip(F, 0, 1); F[..., 1] = np.minimum(F[..., 1], F[..., 2] * 1.1 + F[..., 0] * .12) # only red / black / hot white: no olive left in the smoke
H, W = a.shape; yy, xx = np.mgrid[:H, :W]; arms = []
for side in (0, 1):
    half = (xx < W / 2) if side == 0 else (xx >= W / 2); lab, n = nd.label((a > .8) & half & (yy > 700)); sx = 90 if side == 0 else W - 90
    m = lab == lab[850, sx]; m = nd.binary_dilation(m, iterations=7) & half & (yy > 690); arms.append(m)
def save(al, name, box):
    im = Image.fromarray((np.dstack([F, al]) * 255 + .5).astype("uint8"), "RGBA").crop(box); im = im.convert("RGBa").resize((im.width // 2, im.height // 2), Image.LANCZOS).convert("RGBA"); im.save(f"{O}/{name}.webp", quality=90, method=6); print(name, im.size, os.path.getsize(f"{O}/{name}.webp"))
body = a.copy()
for m in arms: body[m & (yy > 745)] = 0
save(body, "wraith_body", (0, 0, W, H))
for m, n, b in ((arms[0], "wraith_armL", (0, 680, 420, 1320)), (arms[1], "wraith_armR", (604, 680, 1024, 1320))): save(a * m * np.clip((yy - 690) / 14, 0, 1), n, b)
