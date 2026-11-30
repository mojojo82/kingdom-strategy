"""Royal Castle II (touch-up A) - cut the 4 flag cloths out so the game can wave them in code (Harley 1 Dec 2026).

How a flag is found (v2, colour grow - the first polygon version left flag bits behind and took castle bits with it):
  1. a few seed points on the cloth (each snapped to the nearest smooth pixel),
  2. grow over pixels of nearly the same colour (Lab distance < 20) that are smooth (5x5 lightness std < 4), inside the flag's box,
  3. close small gaps, add the gold border (gold pixels within 5 px) and the soft edge pixels next to empty background,
  4. everything right of the pole is cut off (the pole stays on the castle).
Behind each flag: where it lay over empty background the base becomes empty; where it lay over the castle the castle is
continued in (the alpha is inpainted too, so the castle's outline carries on naturally behind the cloth).

python3 dev/skins/castle_flags_split.py SRC.png OUT_DIR
Writes OUT_DIR/base_noflags.png, flag_N.png (same size as SRC so they stack), flags.json, masks_check.png, base_check.png."""
import sys, json, numpy as np, cv2
from PIL import Image

SRC, OUT = sys.argv[1], sys.argv[2]
im = np.asarray(Image.open(SRC).convert("RGBA")).copy(); H, W = im.shape[:2]
FLAGS = [  # seed points on the cloth, pole x, search box (x0, y0, x1, y1), pole attach top / bottom
    dict(seeds=[(500, 272), (530, 248), (460, 318), (550, 236)], pole=568, box=(420, 214, 567, 360), open=True),
    dict(seeds=[(680, 262), (725, 240), (630, 305), (705, 248), (725, 205)], pole=741, box=(598, 188, 740, 342), open=True),
    dict(seeds=[(320, 512), (395, 432), (290, 520)], pole=418, box=(258, 405, 417, 556)),
    dict(seeds=[(540, 646), (600, 580), (515, 660)], pole=632, box=(486, 552, 631, 696)),
]

rgb = im[:, :, :3].astype(np.float32) / 255
lab = cv2.cvtColor(rgb, cv2.COLOR_RGB2LAB); L, A, B = cv2.split(lab)
alpha = im[:, :, 3] > 8
def std(x, k=5):
    m = cv2.blur(x, (k, k)); m2 = cv2.blur(x * x, (k, k)); return np.sqrt(np.maximum(m2 - m * m, 0))
sL = std(L)
hue = np.degrees(np.arctan2(B, A)) % 360; C = np.sqrt(A * A + B * B)
gold = (np.abs(((hue - 75 + 180) % 360) - 180) < 30) & (C > 20) & alpha
nearbg = cv2.dilate((~alpha).astype(np.uint8), np.ones((5, 5), np.uint8)) > 0

masks = []
for f in FLAGS:
    x0, y0, x1, y1 = f["box"]
    box = np.zeros((H, W), bool); box[y0:y1, x0:x1] = True
    c = np.zeros((H, W), bool)
    for sx, sy in f["seeds"]:
        best = None
        for r in range(8):
            for dy in range(-r, r + 1):
                for dx in range(-r, r + 1):
                    if best is None and alpha[sy + dy, sx + dx] and sL[sy + dy, sx + dx] < 3: best = (sx + dx, sy + dy)
        if best is None: continue
        bx, by = best
        d = np.sqrt(((lab - lab[by, bx]) ** 2).sum(2))
        cloth = (d < 20) & (sL < 4) & alpha & box
        n, lm = cv2.connectedComponents(cloth.astype(np.uint8), connectivity=4); k = lm[by, bx]
        if k > 0 and (lm == k).sum() < 20000: c |= lm == k
    c = cv2.morphologyEx(c.astype(np.uint8), cv2.MORPH_CLOSE, np.ones((5, 5), np.uint8)) > 0
    near = cv2.dilate(c.astype(np.uint8), np.ones((11, 11), np.uint8)) > 0
    edge = cv2.dilate(c.astype(np.uint8), np.ones((5, 5), np.uint8)) > 0
    m = (c | (near & gold) | (edge & alpha & nearbg)) & box
    m[:, f["pole"] - 1:] = False
    m = cv2.morphologyEx(m.astype(np.uint8), cv2.MORPH_CLOSE, np.ones((3, 3), np.uint8)) > 0
    # the cloth right next to the pole is in shadow and the colour grow stops a few px short: fill each row up to the pole
    xr = f["pole"] - 2
    for y in range(y0, y1):
        xs = np.where(m[y, xr - 9:xr])[0]
        if len(xs): m[y, xr - 9 + xs.max():xr] = alpha[y, xr - 9 + xs.max():xr]
    # fill pin holes inside the cloth
    inv = (~m).astype(np.uint8); ff = inv.copy(); cv2.floodFill(ff, None, (0, 0), 0); m |= ff > 0
    masks.append(m)

base = im.copy(); out = {"size": [W, H], "flags": []}
hole = np.zeros((H, W), bool)
for i, (f, m) in enumerate(zip(FLAGS, masks), 1):
    soft = np.clip(cv2.GaussianBlur(m.astype(np.float32), (0, 0), 0.6) * 1.4, 0, 1)
    fl = np.zeros_like(im); fl[:, :, :3] = im[:, :, :3]; fl[:, :, 3] = (im[:, :, 3] * soft).astype(np.uint8)
    Image.fromarray(fl, "RGBA").save(f"{OUT}/flag_{i}.png")
    ys, xs = np.where(fl[:, :, 3] > 0); bb = [int(xs.min()), int(ys.min()), int(xs.max()) + 1, int(ys.max()) + 1]
    col = np.where(m[:, f["pole"] - 3])[0]  # where the cloth meets the pole
    out["flags"].append({"file": f"flag_{i}.png", "bbox": bb, "pole": f["pole"] - 1, "top": [f["pole"] - 1, int(col.min())], "bot": [f["pole"] - 1, int(col.max())], "pixels": int(m.sum())})
    hole |= cv2.dilate(m.astype(np.uint8), np.ones((5, 5), np.uint8)) > 0
# don't eat the poles: pixels right of each pole x stay
for f in FLAGS:
    x0, y0, x1, y1 = f["box"]; hole[y0 - 6:y1 + 6, f["pole"] - 1:f["pole"] + 8] = False

# alpha behind the flags: inpaint the alpha from the surroundings (castle -> stays, background -> empty)
a8 = im[:, :, 3].copy(); a_in = cv2.inpaint(a8, hole.astype(np.uint8) * 255, 9, cv2.INPAINT_TELEA)
newA = np.where(hole, np.where(a_in > 140, 255, 0), a8).astype(np.uint8)
for f, m in zip(FLAGS, masks):  # flags that only had empty sky behind them: nothing to fill
    if f.get("open"): newA[(cv2.dilate(m.astype(np.uint8), np.ones((5, 5), np.uint8)) > 0) & hole] = 0
# soften the new outline a little
sA = cv2.GaussianBlur(newA.astype(np.float32), (0, 0), 0.7)
newA = np.where(cv2.dilate(hole.astype(np.uint8), np.ones((3, 3), np.uint8)) > 0, sA, newA).astype(np.uint8)
# colour behind the flags: inpaint from opaque castle pixels only (empty pixels are marked unknown so they don't bleed in)
unknown = hole | (im[:, :, 3] < 200)
bgr = cv2.cvtColor(im[:, :, :3], cv2.COLOR_RGB2BGR)
ys, xs = np.where(hole); X0, Y0, X1, Y1 = max(xs.min() - 40, 0), max(ys.min() - 40, 0), min(xs.max() + 40, W), min(ys.max() + 40, H)
crop = cv2.inpaint(bgr[Y0:Y1, X0:X1], unknown[Y0:Y1, X0:X1].astype(np.uint8) * 255, 6, cv2.INPAINT_TELEA)
fillrgb = bgr.copy(); fillrgb[Y0:Y1, X0:X1] = crop
fillrgb = cv2.cvtColor(fillrgb, cv2.COLOR_BGR2RGB)
base[:, :, :3] = np.where(hole[:, :, None], fillrgb, base[:, :, :3])
base[:, :, 3] = newA
Image.fromarray(base, "RGBA").save(f"{OUT}/base_noflags.png")
json.dump(out, open(f"{OUT}/flags.json", "w"), indent=1)

# checks
ov = im.copy().astype(np.float32)
for m, cc in zip(masks, [(255, 0, 0), (0, 255, 255), (255, 0, 255), (255, 255, 0)]): ov[m, :3] = ov[m, :3] * 0.4 + np.array(cc) * 0.6
g = Image.new("RGBA", (W, H), (40, 40, 40, 255)); g.alpha_composite(Image.fromarray(ov.astype(np.uint8), "RGBA"))
g.crop((240, 190, 780, 720)).save(f"{OUT}/masks_check.png")
g = Image.new("RGBA", (W, H), (110, 120, 70, 255)); g.alpha_composite(Image.fromarray(base, "RGBA"))
g.crop((240, 190, 780, 720)).save(f"{OUT}/base_check.png")
print(json.dumps(out))
