# Default avatars: cut ChatGPT's 4 x 4 grid into 16 square pictures (finds the lines between tiles), each saved at OUT_PX (256 = the size an
# uploaded avatar is saved at, v1001).  python3 dev/ui/avatars/cut_avatar_grid.py GRID OUT_DIR [OUT_PX] [PREFIX]
import sys, os, numpy as np
from PIL import Image
src, out = sys.argv[1], sys.argv[2]; px = int(sys.argv[3]) if len(sys.argv) > 3 else 256; pre = sys.argv[4] if len(sys.argv) > 4 else 'av'
os.makedirs(out, exist_ok=True)
im = Image.open(src).convert('RGB'); a = np.asarray(im).astype(float); H, W = a.shape[:2]
def seams(axis, n):
    # a line between tiles = a run where neighbouring pixels change sharply all along it; pick the strongest near each expected spot
    d = np.abs(np.diff(a.mean(axis=2), axis=1 - axis)).mean(axis=axis)  # mean gradient per column (axis=0) / row (axis=1)
    L = W if axis == 0 else H; cuts = [0]
    for k in range(1, n):
        c = round(L * k / n); lo, hi = c - 24, c + 24; seg = d[lo:hi]; cuts.append(lo + int(np.argmax(seg)))
    return cuts + [L]
xs, ys = seams(0, 4), seams(1, 4); print('x', xs, 'y', ys)
I = 9; k = 0
for r in range(4):
    for c in range(4):
        x0, x1, y0, y1 = xs[c] + I, xs[c + 1] - I, ys[r] + I, ys[r + 1] - I; s = min(x1 - x0, y1 - y0)
        cx, cy = (x0 + x1) // 2, (y0 + y1) // 2
        t = im.crop((cx - s // 2, cy - s // 2, cx - s // 2 + s, cy - s // 2 + s)).resize((px, px), Image.LANCZOS)
        k += 1; t.save(os.path.join(out, '%s%02d.webp' % (pre, k)), quality=88, method=6)
print(k, 'pictures ->', out)
