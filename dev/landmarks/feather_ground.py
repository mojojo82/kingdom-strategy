"""Feather the outer edge of a landmark's ground patch so it blends into the grass.
Fades only ground-coloured (sandy / dirt) pixels near the outer silhouette, with a ragged noisy edge; buildings, fences and roofs stay solid.
usage: python3 feather_ground.py IN.png OUT.png [band_px=90]"""
import sys, numpy as np
from PIL import Image, ImageFilter
from scipy import ndimage
src, out = sys.argv[1], sys.argv[2]; band = float(sys.argv[3]) if len(sys.argv) > 3 else 90
im = Image.open(src).convert('RGBA'); a = np.array(im).astype(np.float32)
A = a[..., 3] / 255; solid = A > 0.5
dist = ndimage.distance_transform_edt(solid)                       # px from the outer edge
rng = np.random.default_rng(7); n = rng.random((a.shape[0] // 16 + 2, a.shape[1] // 16 + 2)).astype(np.float32)
noise = np.array(Image.fromarray((n * 255).astype(np.uint8)).resize((a.shape[1] + 32, a.shape[0] + 32), Image.BICUBIC))[:a.shape[0], :a.shape[1]] / 255
fine = np.array(Image.fromarray((rng.random(a.shape[:2]) * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(2))) / 255
r, g, b = a[..., 0], a[..., 1], a[..., 2]; lum = (r + g + b) / 3
sand = (r > g) & (g > b) & (r - b > 25) & (lum > 95)
# the disc's dark outer lip counts as ground too: dark, brownish pixels within ~lip px of the edge
lip = float(sys.argv[4]) if len(sys.argv) > 4 else 40
ground = sand | ((dist < lip) & (r >= g) & (g >= b) & (lum < 140))
ground = ndimage.binary_opening(ground, iterations=2)
gw = ndimage.gaussian_filter(ground.astype(np.float32), 3)          # soft weight so no hard seam at props
d = dist + (noise - 0.5) * band * 0.9 + (fine - 0.5) * band * 0.25  # ragged edge
f = np.clip(d / band, 0, 1) ** 1.6
newA = A * (1 - gw * (1 - f))
a[..., 3] = np.clip(newA * 255, 0, 255)
Image.fromarray(a.astype(np.uint8)).save(out); print('ok', out)
