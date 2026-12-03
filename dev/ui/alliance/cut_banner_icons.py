# v2021: ChatGPT's 6 x 5 sheet of white banner icons on magenta -> 30 keyed icons + one game sprite (6 x 5 cells of CELL px, white on transparent,
# each icon fitted in FIT px and centred). The game draws the sprite as a CSS mask, so the icon can be any colour.
# python3 dev/ui/alliance/cut_banner_icons.py SHEET OUT_DIR SPRITE.webp
import sys, os, numpy as np
from PIL import Image
from scipy import ndimage
src, out, sprite = sys.argv[1], sys.argv[2], sys.argv[3]; os.makedirs(out, exist_ok=True)
COLS, ROWS, CELL, FIT = 6, 5, 128, 112
im = np.asarray(Image.open(src).convert('RGB')).astype(float); H, W = im.shape[:2]
r, g, b = im[..., 0], im[..., 1], im[..., 2]
# white-ness: the icon is white, the background magenta (G channel low). alpha from green channel (magenta G=0, white G=255), soft edge
a = np.clip((g - 40) / (215 - 40), 0, 1)
lab, n = ndimage.label(a > 0.35)
comps = ndimage.find_objects(lab)
cells = {}
for k, s in enumerate(comps):
    if s is None: continue
    area = (lab[s] == k + 1).sum()
    if area < 60: continue
    cy, cx = (s[0].start + s[0].stop) / 2, (s[1].start + s[1].stop) / 2
    key = (int(cy // (H / ROWS)), int(cx // (W / COLS)))
    cells.setdefault(key, []).append(s)
SP = Image.new('RGBA', (COLS * CELL, ROWS * CELL), (0, 0, 0, 0)); order = []
for rr in range(ROWS):
    for cc in range(COLS):
        ss = cells.get((rr, cc), [])
        if not ss: print('missing cell', rr, cc); continue
        y0 = min(s[0].start for s in ss); y1 = max(s[0].stop for s in ss); x0 = min(s[1].start for s in ss); x1 = max(s[1].stop for s in ss)
        al = (a[y0:y1, x0:x1] * 255).astype(np.uint8)
        ic = Image.new('RGBA', (x1 - x0, y1 - y0), (255, 255, 255, 0)); ic.putalpha(Image.fromarray(al))
        i = rr * COLS + cc; ic.save(os.path.join(out, 'icon%02d.png' % (i + 1)))
        sc = FIT / max(ic.size); t = ic.resize((max(1, round(ic.size[0] * sc)), max(1, round(ic.size[1] * sc))), Image.LANCZOS)
        SP.alpha_composite(t, (cc * CELL + (CELL - t.size[0]) // 2, rr * CELL + (CELL - t.size[1]) // 2)); order.append(i)
SP.save(sprite, quality=92, method=6); print(len(order), 'icons ->', sprite, os.path.getsize(sprite), 'bytes')
