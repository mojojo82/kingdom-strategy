"""Bake the game's cast shadow into a landmark picture (v1921, Royal Stables): same sun as castShadowGet (MAP_ELEV_DEG 44, CAST_SUN_ELEV 53.6,
CAST_SUN_AZ 32.5; rgb(20,32,8) at 50%, soft edge), like dev/decor/bake_forest.py. Only the building casts (the dirt disc + fringe are ground):
mask = the un-feathered render minus its dirt (same test as feather_ground_out.py). Ground line = the middle of the fitted ground ellipse, so the
middle of the building gets its true height. The canvas grows to the left for the shadow; prints the DECOR_SPRITES values.
usage: python3 bake_landmark_shadow.py ART_FEATHERED.png ART_PLAIN.png CROP(x0,y0,x1,y1) OUT_W FY_FULL OUT_DIR [preview.png]"""
import sys, math, io, hashlib, numpy as np
from PIL import Image, ImageFilter
from scipy import ndimage
art_f, art_p, crop, OUTW, FYF, OUTD = sys.argv[1], sys.argv[2], tuple(int(v) for v in sys.argv[3].split(',')), int(sys.argv[4]), float(sys.argv[5]), sys.argv[6]
K = 0.695
P = Image.open(art_p).convert('RGBA'); a = np.array(P).astype(np.float32); H0, W0 = a.shape[:2]
A = a[..., 3] / 255; solid = A > 0.5; r, g, b = a[..., 0], a[..., 1], a[..., 2]; lum = (r + g + b) / 3
din = ndimage.distance_transform_edt(solid, sampling=(1 / K, 1))
sand = ndimage.binary_opening((r > g) & (g > b) & (r - b > 25) & (lum > 95) & solid, iterations=2)
lipm = solid & (din < 40) & (r >= g) & (g >= b) & (lum < 140)
ys, xs = np.nonzero(sand); cx = (xs.min() + xs.max()) / 2; ax = (xs.max() - xs.min()) / 2; ay = ax * K; cy = ys.max() - ay
yy, xx = np.mgrid[0:H0, 0:W0]; rr = np.sqrt(((xx - cx) / ax) ** 2 + ((yy - cy) / ay) ** 2)
ground = (sand | lipm) & (rr <= 1.02)
mask = np.where(ground, 0, A); mask = ndimage.grey_opening(mask, size=(3, 3))  # building, roof, tower, fence (not the dirt)
x0, y0, x1, y1 = crop; s = OUTW / (x1 - x0); OH = round((y1 - y0) * s)
art = Image.open(art_f).convert('RGBA').crop(crop).resize((OUTW, OH), Image.LANCZOS)
m = np.array(Image.fromarray((mask * 255).astype(np.uint8)).crop(crop).resize((OUTW, OH), Image.LANCZOS)).astype(np.float32) / 255
by = (cy - y0) * s
E_ = math.radians(44); L = 1 / math.cos(E_) / math.tan(math.radians(53.6)); az = math.radians(32.5); KX = L * math.sin(az); KY = L * math.cos(az) * math.sin(E_)
mx = int(math.ceil(KX * by)) + 6; OW = OUTW + mx
sh = np.zeros((OH, OW), np.float32)
py, px = np.nonzero(m > 0.02); v = m[py, px]; up = py <= by; h = np.where(up, by - py, 0)
nx = np.round(px + mx - KX * h).astype(int); ny = np.round(np.where(up, by - KY * h, py)).astype(int)
ok = (nx >= 0) & (nx < OW) & (ny >= 0) & (ny < OH); np.maximum.at(sh, (ny[ok], nx[ok]), v[ok])
shi = Image.fromarray((sh * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(5)).filter(ImageFilter.GaussianBlur(3.5))
shadow = Image.new('RGBA', (OW, OH), (20, 32, 8, 0)); shadow.putalpha(shi.point(lambda q: int(q * 0.5)))
canvas = Image.new('RGBA', (OW, OH), (0, 0, 0, 0)); canvas.alpha_composite(shadow); canvas.alpha_composite(art, (mx, 0))
# the building's shadow mostly falls on its own dirt yard: lay it over the ground parts of the picture too (not over the building / fence)
bm = np.zeros((OH, OW), np.float32); bm[:, mx:] = np.clip((m - 0.3) / 0.4, 0, 1)
oy, ox = np.mgrid[0:OH, 0:OW]; orr = np.sqrt((((ox - mx) / s + x0 - cx) / ax) ** 2 + ((oy / s + y0 - cy) / ay) ** 2)
ring = np.clip((orr - 0.72) / 0.12, 0, 1)   # only the outer yard + beyond: the flat 'one ground line' guess is wrong for the inner courtyard
over = np.array(shadow).astype(np.float32); over[..., 3] *= (1 - bm) * ring
canvas.alpha_composite(Image.fromarray(over.astype(np.uint8)))
cv = np.array(canvas); cv[..., 3] = np.maximum(np.array(canvas)[..., 3], 0); canvas = Image.fromarray(cv)
bb = io.BytesIO(); canvas.save(bb, 'WEBP', quality=90, method=6); data = bb.getvalue()
name = f"decor-lm-royal-stables-{hashlib.md5(data).hexdigest()[:8]}.webp"; open(f'{OUTD}/{name}', 'wb').write(data)
if len(sys.argv) > 7: canvas.save(sys.argv[7])
fy = (FYF - y0) * s / OH
print(f'{name} {len(data)} size {OW}x{OH} fx {(mx + 0.5 * OUTW) / OW:.4f} fy {fy:.4f} fw {0.92 * OUTW / OW:.4f} aspect {OH / OW:.4f} groundline_y {by:.0f}')
