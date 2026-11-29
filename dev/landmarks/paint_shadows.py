"""Deep, crisp 'painted' shadows from a Blender AO pass (like the reference games: only the crevices go deep, lit faces stay bright),
plus a warm-light / cool-shadow grade.  usage: python3 paint_shadows.py RENDER.png AO.png OUT.png [strength=0.75] [lo=0.30] [hi=0.52]
strength = how dark the deepest shadow gets; lo..hi = the AO range the shadow ramps over (narrow = crisper edge)."""
import sys, numpy as np
from PIL import Image
from scipy import ndimage
src, aop, out = sys.argv[1:4]
k = float(sys.argv[4]) if len(sys.argv) > 4 else 0.75
lo = float(sys.argv[5]) if len(sys.argv) > 5 else 0.30
hi = float(sys.argv[6]) if len(sys.argv) > 6 else 0.52
a = np.array(Image.open(src).convert('RGBA')).astype(np.float32) / 255
ao = np.array(Image.open(aop).convert('L')).astype(np.float32) / 255
ao = ndimage.gaussian_filter(ao, 0.6)
t = np.clip((hi - ao) / (hi - lo), 0, 1); s = t * t * (3 - 2 * t)          # smoothstep, crisp but not aliased
rgb = a[..., :3]
deep = np.array([0.22, 0.20, 0.34])                                        # deep cool blue-purple-brown (not black)
shade = 1 - s[..., None] * k * (1 - deep)                                  # multiply toward the deep colour
rgb = rgb * shade
lum = rgb.mean(2, keepdims=True); lit = np.clip((lum - 0.45) / 0.4, 0, 1) * (1 - s[..., None])
rgb = rgb * (1 + lit * np.array([0.06, 0.02, -0.05]))                      # warm the sunlit faces a touch
mid = np.clip(1 - np.abs(lum - 0.35) / 0.25, 0, 1) * (1 - s[..., None])
rgb = rgb * (1 + mid * np.array([-0.03, -0.01, 0.04]))                     # cool the shaded mid-tones a touch
a[..., :3] = np.clip(rgb, 0, 1)
Image.fromarray((a * 255).astype(np.uint8)).save(out); print('ok', out)
