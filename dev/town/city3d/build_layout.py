"""City layout + ground pictures for the 3D page, from the painted town's own layout (dev/town/compose.py).
Writes city.json (buildings, walls, roads, plots, trees, lamps - in tiles: x runs to the lower right of the screen, z to the lower left, 0,0 = the middle), img/grass.webp, img/paving.webp, img/props.webp, img/mask.png"""
import sys, os, json, numpy as np
from PIL import Image
from scipy import ndimage as nd
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
import compose as C
HERE = os.path.dirname(os.path.abspath(__file__)); IMG = HERE + "/img"
# trees, lamps ...: the painted town's scenery, written down instead of drawn
rec = []; P0 = C.props(); names = {id(v): k for k, v in P0.items()}
C.props = lambda: P0
C.prop = lambda items, sh, im, x, y, h: rec.append([names[id(im)], round(float(x), 2), round(float(y), 2), round(float(h) / (C.U * 2 ** .5), 3)])   # height in tiles as seen on the picture
C.scenery([], None)
out = {"half": C.R, "buildings": [{"id": n, "name": l, "x": x, "z": y, "size": s} for n, l, x, y, s in C.LAYOUT], "plots": [{"x": a, "z": b, "size": s} for a, b, s in C.PLOTS],
       "towers": [[-C.R, -C.R, 2.7], [C.R, -C.R, 2.7], [-C.R, C.R, 2.7], [0, -C.R, 2.3], [-C.R, 0, 2.3], [C.R, -6.6, 2.3], [-6.6, C.R, 2.3]], "gate": {"id": "gatehouse", "name": "Gatehouse", "size": C.GATE[2]}, "props": rec}
# prop atlas: 4 x 3 cells of 256, each picture standing on the bottom middle of its cell
at = Image.new("RGBA", (1024, 768)); out["atlas"] = {}
for i, (k, v) in enumerate(P0.items()):
    v = v.crop(v.getbbox()); s = min(248 / v.width, 248 / v.height); v = v.resize((round(v.width * s), round(v.height * s)), Image.LANCZOS); cx, cy = i % 4 * 256, i // 4 * 256
    at.alpha_composite(v, (cx + (256 - v.width) // 2, cy + 254 - v.height)); out["atlas"][k] = [i % 4, i // 4, round(v.width / v.height, 3), round(v.height / 256, 4)]
a = np.asarray(at).astype(np.float32); al = a[..., 3:] / 255; rgb = a[..., :3].copy()   # colour bled outwards, so small sizes get no dark rim
for s in (2, 6, 16):
    w = nd.gaussian_filter(al[..., 0], s); b = np.dstack([nd.gaussian_filter(a[..., c] * al[..., 0], s) for c in range(3)]) / np.maximum(w, 1e-4)[..., None]; m = (al < .02) & (np.abs(rgb).sum(-1, keepdims=True) < 3) & (w[..., None] > .002); rgb = np.where(m, b, rgb)
Image.fromarray(np.dstack([np.clip(rgb, 0, 255), a[..., 3]]).astype(np.uint8), "RGBA").save(IMG + "/props.webp", quality=90, exact=True)
# grass in the town's green, paving
g = np.asarray(Image.open(C.newest(C.ROOT, "ground_grass")).convert("RGB").resize((1024, 1024), Image.LANCZOS)).astype(np.float32); m = g.mean((0, 1)); g = (m + (g - m) * .8) * (np.array([128, 150, 58]) / m)
Image.fromarray(np.clip(g, 0, 255).astype(np.uint8)).save(IMG + "/grass.webp", quality=86); Image.open(C.newest(C.ROOT, "ground_paving")).convert("RGB").resize((1024, 1024), Image.LANCZOS).save(IMG + "/paving.webp", quality=86)
# mask: distance to R = streets, G = building pads, B = free plots; 0.5 = the edge, +-2 tiles
E = 26.0; N = 1024; v = (np.arange(N) + .5) / N * 2 * E - E; gz, gx = np.meshgrid(v, v, indexing="ij")
def rect(x0, y0, x1, y1, r=.25):
    cx, cy, hx, hy = (x0 + x1) / 2, (y0 + y1) / 2, (x1 - x0) / 2 - r, (y1 - y0) / 2 - r; qx, qy = np.abs(gx - cx) - hx, np.abs(gz - cy) - hy
    return np.hypot(np.maximum(qx, 0), np.maximum(qy, 0)) + np.minimum(np.maximum(qx, qy), 0) - r
R = C.R; d = np.minimum.reduce([rect(*q) for q in C.ROADS]); along = (gx + gz) / 2; across = np.abs(gx - gz) / 2 ** .5
d = np.minimum.reduce([d, np.maximum(across - 1.3, np.maximum(3 - along, along - R + .3)), np.hypot(gx - 9.2, gz - 9.2) - 2.4, np.maximum(across - 1.5, np.maximum(R - 2.5 - along, along - R - 9))])
pads = np.minimum.reduce([rect(x - s / 2 - .22, y - s / 2 - .22, x + s / 2 + .22, y + s / 2 + .22) for _, _, x, y, s in C.LAYOUT]); pl = np.minimum.reduce([rect(x - s / 2, y - s / 2, x + s / 2, y + s / 2, .5) for x, y, s in C.PLOTS])
Image.fromarray(np.dstack([np.clip(127.5 - q / 2 * 127.5, 0, 255) for q in (d, pads, pl)]).round().astype(np.uint8)).save(IMG + "/mask.png", optimize=True); out["mask"] = E
out["bytes"] = {f[:-4]: os.path.getsize(f"{HERE}/models/{f}") for f in sorted(os.listdir(HERE + "/models"))}
json.dump(out, open(HERE + "/city.json", "w"), separators=(",", ":")); print(len(rec), "props", {k: sum(r[0] == k for r in rec) for k in P0}); os.system(f"ls -la {IMG} {HERE}/city.json")
