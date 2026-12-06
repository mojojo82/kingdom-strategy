"""Timber node (Meshy/Codex render): manual colour edit, no prompts (Harley 7 Dec 2026: "manually edit the values to brighten it up a bit and then
the grass, try to get it closer to the actual land grass"). 1) whole picture: gamma 0.80, saturation x1.10, red x1.03 / blue x0.98.
2) ground grass only (olive greens, hue .11-.245, inside the ground diamond - the pines are bluer greens and their tips stand above it): hue -> .193,
saturation and value centred on the painted land's grass (H .193 S .60 V .59, measured from the game screen), keeping half of the grass's own light/dark variation (v2)."""
import sys, numpy as np
from PIL import Image
def rgb2hsv(r):
    mx = r.max(-1); mn = r.min(-1); d = mx - mn; h = np.zeros_like(mx); m = d > 1e-6; R, G, B = r[..., 0], r[..., 1], r[..., 2]
    i = m & (mx == R); h[i] = ((G - B)[i] / d[i]) % 6
    i = m & (mx == G) & (mx != R); h[i] = (B - R)[i] / d[i] + 2
    i = m & (mx == B) & (mx != R) & (mx != G); h[i] = (R - G)[i] / d[i] + 4
    return np.stack([h / 6, np.where(mx > 0, d / np.maximum(mx, 1e-6), 0), mx], -1)
def hsv2rgb(x):
    h, s, v = (x[..., 0] % 1) * 6, x[..., 1], x[..., 2]; i = np.floor(h).astype(int) % 6; f = h - np.floor(h)
    p, q, t = v * (1 - s), v * (1 - s * f), v * (1 - s * (1 - f))
    r = np.select([i == 0, i == 1, i == 2, i == 3, i == 4, i == 5], [v, q, p, p, t, v]); g = np.select([i == 0, i == 1, i == 2, i == 3, i == 4, i == 5], [t, v, v, q, p, p]); b = np.select([i == 0, i == 1, i == 2, i == 3, i == 4, i == 5], [p, p, t, v, v, q])
    return np.stack([r, g, b], -1)
src, dst = sys.argv[1], sys.argv[2]
A = np.asarray(Image.open(src).convert("RGBA")).astype(np.float32) / 255; rgb, al = A[..., :3], A[..., 3]
out = np.clip(rgb, 0, 1) ** 0.80
hsv = rgb2hsv(out); hsv[..., 1] = np.clip(hsv[..., 1] * 1.10, 0, 1); out = hsv2rgb(hsv)
out[..., 0] = np.clip(out[..., 0] * 1.03, 0, 1); out[..., 2] = np.clip(out[..., 2] * 0.98, 0, 1)
# ground diamond from the picture's own outline: side corners (left/right-most opaque points in the lower part), bottom = lowest point
ys, xs = np.where(al > 0.15); x0, x1, y1 = xs.min(), xs.max(), ys.max(); H = A.shape[0]
lo = (ys > ys.min() + (y1 - ys.min()) * 0.4); yl = ys[lo][np.argmin(xs[lo])]; yr = ys[lo][np.argmax(xs[lo])]
cy = (yl + yr) / 2; cx = (x0 + x1) / 2; hw = (x1 - x0) / 2; hh = y1 - cy
Y, X = np.mgrid[0:H, 0:A.shape[1]]; dia = np.abs(X - cx) / hw + np.abs(Y - cy) / hh
inside = np.clip((1.20 - dia) / 0.10, 0, 1)   # generous: the grass rim runs to the outline; the pine tips stand far above it
hsv = rgb2hsv(out); h, s, v = hsv[..., 0], hsv[..., 1], hsv[..., 2]
ss = lambda e0, e1, x: np.clip((x - e0) / (e1 - e0), 0, 1)
w = ss(0.11, 0.145, h) * (1 - ss(0.215, 0.245, h)) * ss(0.15, 0.28, s) * ss(0.05, 0.12, v) * inside * (al > 0)
m = w > 0.5
# v2 (Harley: "tweak the grass" - it read a little lime): the land on screen is nearly one even colour (V spread 0.03), the render's grass
# varies a lot (0.10) so its bright blades went lime. Keep about half of the grass's own light/dark variation, centred on the land's colour.
sm, vm = s[m].mean(), v[m].mean(); KEEP = 0.5
ts = 0.60 + (s - sm) * KEEP; tv = 0.59 + (v - vm) * KEEP
nh = h + (0.193 - h) * w; ns = np.clip(s + (ts - s) * w, 0, 1); nv = np.clip(v + (tv - v) * w, 0, 1); dv = 0.59 - vm; ks = 0.60 / max(1e-3, sm)
out = hsv2rgb(np.stack([nh, ns, nv], -1))
Image.fromarray((np.dstack([np.clip(out, 0, 1), al]) * 255).astype(np.uint8), "RGBA").save(dst)
print("grass px", int(m.sum()), "value shift", round(float(dv), 3), "sat x", round(float(ks), 2), "diamond centre", (round(cx), round(cy)), "half", (round(hw), round(hh)))
