"""v1979 Trade Route river background: make the ChatGPT picture tile seamlessly from bottom to top (the river scrolls).
The bottom K rows are cross-faded into the top K rows and then cut off, so the last row runs straight into the first.
  python3 dev/trade/make_river_tile.py IN OUT.webp [K=160] [WIDTH=1024]"""
import sys
import numpy as np
from PIL import Image
src, out = sys.argv[1], sys.argv[2]; K = int(sys.argv[3]) if len(sys.argv) > 3 else 160; WD = int(sys.argv[4]) if len(sys.argv) > 4 else 1024
a = np.asarray(Image.open(src).convert("RGB")).astype(np.float64); H = a.shape[0]
w = (np.arange(K) / K)[:, None, None]
w = w * w * (3 - 2 * w)                                       # smoothstep
top = (1 - w) * a[H - K:] + w * a[:K]
b = np.concatenate([top, a[K:H - K]], axis=0)
im = Image.fromarray(np.clip(b + 0.5, 0, 255).astype(np.uint8))
if im.width != WD: im = im.resize((WD, round(im.height * WD / im.width)), Image.LANCZOS)
im.save(out, quality=88, method=6); print(out, im.size, "seam row diff", float(np.abs(b[0] - b[-1]).mean()))
