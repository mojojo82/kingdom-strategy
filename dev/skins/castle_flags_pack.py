"""Royal Castle II: game-size pictures for the waving flags (Harley 1 Dec 2026).
python3 dev/skins/castle_flags_pack.py SRC_FULL.png SPLIT_DIR OUT_DIR [WIDTH=600]
SRC_FULL = touch-up A with its flags (static picture, used everywhere the skin is shown still), SPLIT_DIR = castle_flags_split.py output.
All layers get the same trim + resize, so they line up exactly. Writes OUT_DIR/full.webp, base.webp (no flags, for the map),
flags.webp (the 4 cloths packed side by side) and flags.json: skin w/h + per flag [sx, sy, w, h, dx, dy, pole]
(sprite rect, where it sits on the skin picture, pole = x of the pole inside the flag rect)."""
import sys, json, numpy as np
from PIL import Image
SRC, SPL, OUT = sys.argv[1], sys.argv[2], sys.argv[3]; WID = int(sys.argv[4]) if len(sys.argv) > 4 else 600
full = Image.open(SRC).convert("RGBA"); bb = full.split()[3].getbbox()
s = WID / (bb[2] - bb[0]); H = round((bb[3] - bb[1]) * s)
fit = lambda im: im.crop(bb).resize((WID, H), Image.LANCZOS)
fit(full).save(OUT + "/full.webp", quality=90, method=6)
fit(Image.open(SPL + "/base_noflags.png").convert("RGBA")).save(OUT + "/base.webp", quality=90, method=6)
meta = json.load(open(SPL + "/flags.json")); rows = []; tiles = []; x = 0
for f in meta["flags"]:
    fl = fit(Image.open(SPL + "/" + f["file"]).convert("RGBA"))
    a = np.asarray(fl)[:, :, 3]; ys, xs = np.where(a > 2)
    x0, y0, x1, y1 = int(xs.min()), int(ys.min()), int(xs.max()) + 1, int(ys.max()) + 1
    pole = (f["pole"] - bb[0]) * s - x0
    tiles.append(fl.crop((x0, y0, x1, y1))); rows.append([x, 0, x1 - x0, y1 - y0, x0, y0, round(pole, 2)]); x += x1 - x0 + 2
sheet = Image.new("RGBA", (x, max(t.size[1] for t in tiles)), (0, 0, 0, 0))
for t, r in zip(tiles, rows): sheet.paste(t, (r[0], 0))
sheet.save(OUT + "/flags.webp", quality=92, method=6, exact=True)
json.dump({"w": WID, "h": H, "flags": rows}, open(OUT + "/flags.json", "w"))
print(json.dumps({"w": WID, "h": H, "flags": rows}))
