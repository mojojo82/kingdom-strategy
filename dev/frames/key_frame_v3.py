# v3 frames (31 Dec 2026): one frame per ChatGPT picture on flat green / magenta (background AND opening).
# Keys the colour, un-mixes it from the soft edge (no coloured or white fringe), trims, prints hx hy hw hh of the opening.
# python3 dev/frames/key_frame_v3.py IN OUT.png green|magenta
import sys, json
import numpy as np
from PIL import Image
from scipy import ndimage as nd
A = np.array(Image.open(sys.argv[1]).convert('RGB')).astype(float); H, W = A.shape[:2]
bg = np.median(np.concatenate([A[:12].reshape(-1, 3), A[-12:].reshape(-1, 3)]), 0)
g = sys.argv[3] == 'green'
sp = (A[..., 1] - np.maximum(A[..., 0], A[..., 2])) if g else (np.minimum(A[..., 0], A[..., 2]) - A[..., 1])  # how much key colour
ref = (bg[1] - max(bg[0], bg[2])) if g else (min(bg[0], bg[2]) - bg[1])
a = 1 - np.clip(sp / ref, 0, 1)
a = np.where(a < .06, 0, np.where(a > .9, 1, a))
near = nd.binary_dilation(a == 0, iterations=4); a = np.where(near, a, 1)  # only edges can be see-through
C = np.where(a[..., None] > 0, (A - (1 - a[..., None]) * bg) / np.maximum(a[..., None], .05), 0)
if g: C[..., 1] = np.where(near, np.minimum(C[..., 1], np.maximum(C[..., 0], C[..., 2])), C[..., 1])
C = np.clip(C, 0, 255)
lab, n = nd.label(a > 0); sz = nd.sum(a > 0, lab, range(1, n + 1)); a = np.where(np.isin(lab, [i + 1 for i, s in enumerate(sz) if s > 300]), a, 0)
ys, xs = np.where(a > 0); x0, x1, y0, y1 = xs.min(), xs.max(), ys.min(), ys.max()
hl, _ = nd.label(a == 0); hole = hl == hl[(y0 + y1) // 2, (x0 + x1) // 2]
# opening: the straight sides = the usual edge over the middle half (decorations poke in elsewhere)
def edge(ax, first):
    m = hole if ax else hole.T; v = []
    for r in m:
        w = np.where(r)[0]
        if len(w) > .3 * m.shape[1]: v.append(w[0] if first else w[-1])
    return np.percentile(v, 25 if first else 75)
l, r, t, b = edge(1, True), edge(1, False), edge(0, True), edge(0, False)
fw, fh = x1 - x0 + 1, y1 - y0 + 1
Image.fromarray(np.dstack([C, a * 255]).round().astype(np.uint8)).crop((x0, y0, x1 + 1, y1 + 1)).save(sys.argv[2])
print(json.dumps(dict(hx=round((l - x0) / fw, 4), hy=round((t - y0) / fh, 4), hw=round((r - l) / fw, 4), hh=round((b - t) / fh, 4), w=int(fw), h=int(fh), px=[float(r - l), float(b - t)])))
