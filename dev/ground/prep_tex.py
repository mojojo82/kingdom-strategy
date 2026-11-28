# Ground texture prep for the painted-land mockup: crop to square, resize, match the mean colour to the current land, make edges wrap seamlessly.
# python3 dev/ground/prep_tex.py IN OUT R G B [size]
import sys, numpy as np
from PIL import Image
src, out, r, g, b = sys.argv[1], sys.argv[2], *map(float, sys.argv[3:6]); N = int(sys.argv[6]) if len(sys.argv) > 6 else 1024
im = Image.open(src).convert("RGB"); w, h = im.size; s = min(w, h); im = im.crop(((w - s) // 2, (h - s) // 2, (w - s) // 2 + s, (h - s) // 2 + s)).resize((N, N), Image.LANCZOS)
a = np.asarray(im).astype(np.float32)
a += np.array([r, g, b], np.float32) - a.reshape(-1, 3).mean(0)          # same tint + brightness as the current land
# seamless: blend each edge band with the opposite side (smooth weights), so the texture wraps without a visible line
B = N // 10; wgt = (np.cos(np.linspace(0, np.pi, 2 * B)) * 0.5 + 0.5)[:B]   # 1 at the edge -> 0 inside
for axis in (0, 1):
    a2 = np.roll(a, N // 2, axis=axis)
    m = np.zeros(N, np.float32); m[:B] = wgt * 0.5; m[-B:] = wgt[::-1] * 0.5
    m = m[:, None, None] if axis == 0 else m[None, :, None]
    a = a * (1 - m) + a2 * m
Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)).save(out)
t = np.asarray(Image.open(out)).astype(float); print(out, t.reshape(-1, 3).mean(0).round(1), "seam lr", np.abs(t[:, 0] - t[:, -1]).mean().round(2), "tb", np.abs(t[0] - t[-1]).mean().round(2))
