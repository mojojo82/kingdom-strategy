"""Feather a landmark's ground patch OUTWARDS: keeps all of its dirt and grows a ragged, fading dirt fringe out into the grass
(the original is kept whole; the fringe sits behind it). Building / fence / roof untouched.
usage: python3 feather_ground_out.py IN.png OUT.png [band_px=140] [lip_px=40]"""
import sys, numpy as np
from PIL import Image, ImageFilter
from scipy import ndimage
src, out = sys.argv[1], sys.argv[2]
band = float(sys.argv[3]) if len(sys.argv) > 3 else 140
lip = float(sys.argv[4]) if len(sys.argv) > 4 else 40
K = 0.695  # iso flattening (sin 44): outward band is an ellipse, not a circle
im = Image.open(src).convert('RGBA'); a = np.array(im).astype(np.float32)
H, W = a.shape[:2]; A = a[..., 3] / 255; solid = A > 0.5
r, g, b = a[..., 0], a[..., 1], a[..., 2]; lum = (r + g + b) / 3
din = ndimage.distance_transform_edt(solid, sampling=(1 / K, 1))
sand = (r > g) & (g > b) & (r - b > 25) & (lum > 95) & solid
sand = ndimage.binary_opening(sand, iterations=2)
lipm = solid & (din < lip) & (r >= g) & (g >= b) & (lum < 140)     # dark disc rim
ground = sand | lipm
# colour source: nearest real sand pixel, a little way in from the edge so the rim colour isn't copied
core = sand & (din > lip + 6)
base = np.median(a[core][:, :3], axis=0)                              # the disc's dirt colour
src_rgb = np.broadcast_to(base, (H, W, 3)).astype(np.float32)
rng = np.random.default_rng(11)
def noise(cell, blur=0):
    n = rng.random((H // cell + 2, W // cell + 2)).astype(np.float32)
    m = np.array(Image.fromarray((n * 255).astype(np.uint8)).resize((W + 2 * cell, H + 2 * cell), Image.BICUBIC))[:H, :W] / 255.0
    return m
big, mid = noise(48), noise(14)
grain = np.array(Image.fromarray((rng.random((H, W)) * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(1.2))) / 255.0
pebble = (rng.random((H, W)) < 0.004); pebble = ndimage.binary_dilation(pebble, iterations=1)
tex = src_rgb * (0.84 + 0.30 * grain[..., None]) * (0.90 + 0.20 * mid[..., None]) * np.where(pebble, 0.75, 1.0)[..., None]
# outward distance measured from the GROUND DISC itself (an ellipse fitted to the patch), not from the silhouette:
# so dirt only spreads out across the ground plane, never up round towers / roofs that rise above the back of the disc
ys, xs = np.nonzero(sand)
cx = (xs.min() + xs.max()) / 2; ax = (xs.max() - xs.min()) / 2
ybot = ys.max(); ay = ax * K; cy = ybot - ay                            # flattened circle, bottom touching the patch's lowest dirt
yy, xx = np.mgrid[0:H, 0:W]
rr = np.sqrt(((xx - cx) / ax) ** 2 + ((yy - cy) / ay) ** 2)            # 1 = disc edge
dout = np.maximum(rr - 1, 0) * ax                                       # px outward along the ground
d = dout + (big - 0.5) * band * 0.9 + (mid - 0.5) * band * 0.35
fa = np.clip(1 - d / band, 0, 1) ** 1.4
fa[rr <= 1] = 1
fa = ndimage.gaussian_filter(fa, 1.0)
# little dirt flecks scattered beyond the fringe
fleck = (rng.random((H, W)) < 0.006) & (dout < band * 1.5) & (dout > band * 0.4)
fleck = ndimage.binary_dilation(fleck, iterations=2)
fa = np.maximum(fa, fleck * 0.85 * np.clip(1 - dout / (band * 1.5), 0, 1))
layer = np.zeros_like(a); layer[..., :3] = tex; layer[..., 3] = fa * 255
# repaint the dark rim as dirt, then put the original (minus its rim) on top
orig = a.copy()  # original kept whole (fence rails sit right on the rim); the fringe behind softens the rim
L = Image.fromarray(np.clip(layer, 0, 255).astype(np.uint8)); L.alpha_composite(Image.fromarray(np.clip(orig, 0, 255).astype(np.uint8)))
L.save(out); print('ok', out)
