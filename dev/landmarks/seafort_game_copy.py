"""Sea fort (Meshy harbor fortress, Codex 44 deg render) -> game copy + placement numbers.
python3 seafort_game_copy.py RENDER.png OUT.webp [width=1200]
Trims the transparent render, measures the hull's side corners (leftmost / rightmost opaque points in the lower part of the picture - the
footprint diamond's left / right corners, the same measure as the nodes), prints fx / fy / fw / aspect for DECOR_SPRITES, writes the webp."""
import sys, numpy as np
from PIL import Image
src, out = sys.argv[1], sys.argv[2]
W = int(sys.argv[3]) if len(sys.argv) > 3 else 1200
im = Image.open(src).convert("RGBA")
im = im.crop(im.getchannel("A").point(lambda a: 255 if a > 8 else 0).getbbox())
a = np.asarray(im.getchannel("A")) > 128
h, w = a.shape
cols = np.where(a.any(0))[0]
lo = int(h * 0.35)  # side corners are in the lower part (the gyroscope / towers are on top)
L = R = None
for y in range(lo, h):
    xs = np.where(a[y])[0]
    if not len(xs): continue
    if L is None or xs[0] < L[0]: L = (xs[0], y)
    if R is None or xs[-1] > R[0]: R = (xs[-1], y)
# the corner is a flat-ish run: average the rows within 2 px of the extreme
def rowsnear(x0, side):
    ys = [y for y in range(lo, h) if a[y].any() and abs((np.where(a[y])[0][0] if side < 0 else np.where(a[y])[0][-1]) - x0) <= 2]
    return float(np.mean(ys))
ly, ry = rowsnear(L[0], -1), rowsnear(R[0], 1)
fx = (L[0] + R[0]) / 2 / w; fy = (ly + ry) / 2 / h; fw = (R[0] - L[0]) / w; asp = h / w
print("trimmed %dx%d  left corner (%d, %.0f)  right corner (%d, %.0f)" % (w, h, L[0], ly, R[0], ry))
print("fx: %.4f, fy: %.4f, fw: %.4f, aspect: %.4f" % (fx, fy, fw, asp))
g = im.resize((W, round(W * h / w)), Image.LANCZOS)
g.save(out, "WEBP", quality=90, method=6)
print("game copy", g.size, out)
