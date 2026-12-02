# Painted-style highlights on a city-skin render (Harley 3 Dec 2026: "can you try adding manual highlights to these or improving highlights that
# are there"). Four passes, all in the render's own light direction (key light from the LOWER RIGHT of the picture):
#  1. pop     - existing highlights lifted: details lighter than their surroundings get lighter (positive local contrast only)
#  2. edges   - thin light on the edges that face the light: a pixel brighter than its neighbour towards the shadow side (upper left)
#  3. spec    - specular on the shiny materials: the brightest part of the gold goes warm-white, of the ice / glow cool-white
#  4. rim     - a soft rim light along the outline where it faces the light (right and bottom-right)
# Screen-blended (never darkens, never clips hard), transparency untouched.
#   python3 dev/skins/highlights.py IN.png OUT.png [STRENGTH=1.0]
import sys, numpy as np
from PIL import Image
from scipy import ndimage
from skimage import color
src, out = sys.argv[1], sys.argv[2]
K = float(sys.argv[3]) if len(sys.argv) > 3 else 1.0
im = np.asarray(Image.open(src).convert('RGBA')).astype(np.float32) / 255
rgb, a = im[..., :3], im[..., 3]
H = rgb.shape[0]; px = H / 2000.0                     # tuned on 2000 px renders
L = rgb @ np.array([0.2126, 0.7152, 0.0722], np.float32)
solid = a > 0.5
def screen(base, add):                                # add >= 0, per channel
    return 1 - (1 - base) * (1 - np.clip(add, 0, 1))
add = np.zeros_like(rgb)
# 1. pop
hp = L - ndimage.gaussian_filter(L, 3 * px)
pop = np.clip(hp, 0, None) * 1.6 * K
add += pop[..., None] * np.array([1.0, 0.97, 0.9])
# 2. light-facing edges: compare with the pixel towards the upper left (the shadow side)
s = max(1, int(round(2 * px)))
up_left = np.roll(np.roll(L, s, axis=0), s, axis=1)
e = np.clip(L - up_left - 0.04, 0, None)
e = ndimage.gaussian_filter(e, 0.7 * px) * solid
add += (e * 1.3 * K)[..., None] * np.array([1.0, 0.96, 0.86])
# 3. specular on gold and ice / glow
hsv = color.rgb2hsv(np.clip(rgb, 0, 1)); h, sat, v = hsv[..., 0] * 360, hsv[..., 1], hsv[..., 2]
gold = solid & (h > 28) & (h < 58) & (sat > 0.35) & (v > 0.3)
ice = solid & (h > 180) & (h < 225) & (sat > 0.25) & (v > 0.35)
def topband(mask, lo_q=70, hi_q=99):
    if mask.sum() < 50: return np.zeros_like(L)
    lo, hi = np.percentile(L[mask], [lo_q, hi_q]); t = np.clip((L - lo) / max(hi - lo, 1e-3), 0, 1)
    return (t * t * (3 - 2 * t)) * mask
add += (topband(gold) * 0.45 * K)[..., None] * np.array([1.0, 0.93, 0.72])
add += (topband(ice) * 0.40 * K)[..., None] * np.array([0.85, 0.97, 1.0])
# 4. rim along the outline facing the light (outward normal pointing right / down)
ab = ndimage.gaussian_filter(a, 1.5 * px)
gy, gx = np.gradient(ab)
nx, ny = -gx, -gy                                     # outward normal (alpha falls off outwards)
nn = np.hypot(nx, ny) + 1e-6
facing = np.clip((nx + ny) / (np.sqrt(2) * nn), 0, 1)
inner = a * (1 - ndimage.grey_erosion(a, size=(int(6 * px) | 1, int(6 * px) | 1)))   # a thin band just inside the outline
rim = ndimage.gaussian_filter(inner * (facing ** 1.5) * (nn > 0.002), 1.2 * px)
add += (rim * 0.55 * K)[..., None] * np.array([1.0, 0.95, 0.85])
outrgb = screen(rgb, add)
res = np.dstack([outrgb, a]); Image.fromarray((np.clip(res, 0, 1) * 255 + 0.5).astype(np.uint8), 'RGBA').save(out)
print(out, 'strength', K, 'gold px', int(gold.sum()), 'ice px', int(ice.sum()))
