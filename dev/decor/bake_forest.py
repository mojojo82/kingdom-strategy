"""Bake the forest cove pictures (v1916): common crop of the Codex renders + the game's cast shadow baked in (same sun as castShadowGet:
MAP_ELEV_DEG 44, CAST_SUN_ELEV 53.6, CAST_SUN_AZ 32.5; colour rgb(20,32,8) at 50%, soft edge). One picture per tile, no CSS filter, no extra shadow img.
Prints the DECOR_SPRITES values (fx, fy, fw, aspect) for the result."""
import math, io, hashlib, sys
import numpy as np
from PIL import Image, ImageFilter
D = 'art/originals/decor/forest_set'
ITEMS = {'single': 'art/originals/decor/pine_tree/pine-tree-44deg_v2.png'}
for i in ['grove-pair-a','grove-pair-b','grove-three-a','grove-three-b','grove-clump','bushes-ferns-a','bushes-ferns-b','log-stumps','stumps','rocks-moss-a','rocks-moss-b']:
    ITEMS[i] = f'{D}/forest-{i}.png'
BOX = (120, 60, 820, 1200); W, H = 350, 570; FOOT = (451, 1025)   # trunk base of the single pine in the 900x1200 render
E_ = math.radians(44); L = 1 / math.cos(E_) / math.tan(math.radians(53.6)); az = math.radians(32.5)
KX = L * math.sin(az); KY = L * math.cos(az) * math.sin(E_)
fx0 = (FOOT[0] - BOX[0]) / (BOX[2] - BOX[0]); fy0 = (FOOT[1] - BOX[1]) / (BOX[3] - BOX[1])
by = fy0 * H; mx = int(math.ceil(KX * by)) + 4
OW = W + mx
out = {}
for k, f in ITEMS.items():
    art = Image.open(f).convert('RGBA').crop(BOX).resize((W, H), Image.LANCZOS)
    a = np.array(art)[..., 3].astype(np.float32) / 255
    sh = np.zeros((H, OW), np.float32)
    ys, xs = np.nonzero(a > 0.02)
    for y, x in zip(ys, xs):
        if y <= by:
            h = by - y; nx = x + mx - KX * h; ny = by - KY * h
        else:
            nx = x + mx; ny = y
        ix, iy = int(round(nx)), int(round(ny))
        if 0 <= ix < OW and 0 <= iy < H: sh[iy, ix] = max(sh[iy, ix], a[y, x])
    shi = Image.fromarray((sh * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(3)).filter(ImageFilter.GaussianBlur(2.2))
    shadow = Image.new('RGBA', (OW, H), (20, 32, 8, 0)); shadow.putalpha(shi.point(lambda v: int(v * 0.5)))
    canvas = Image.new('RGBA', (OW, H), (0, 0, 0, 0)); canvas.alpha_composite(shadow); canvas.alpha_composite(art, (mx, 0))
    b = io.BytesIO(); canvas.save(b, 'WEBP', quality=88, method=6); data = b.getvalue()
    name = f"decor-fc-{k}-{hashlib.sha1(data).hexdigest()[:8]}.webp"; open('test/assets/' + name, 'wb').write(data); out[k] = (name, len(data))
    if len(sys.argv) > 1: canvas.save(f'{sys.argv[1]}/baked_{k}.png')
fx = (mx + fx0 * W) / OW; fw = 1.181 * W / OW; aspect = H / OW
print(f'fx {fx:.4f} fy {fy0:.4f} fw {fw:.4f} aspect {aspect:.4f} size {OW}x{H}')
for k, v in out.items(): print(k, v)
