# Hero cards candidate 2 (painted background, no key): crop ChatGPT's tall picture to a 360x480 card framed like candidate 1 -
# the crop is W/FITW wide (FITW 1.15 = candidate 1's "further out" size), the top of the head TOP below the card's top, the head centred.
# The head is found where the smooth painted background stops: the first row (middle 70% of the width) with enough sharp detail.
# python3 dev/heroes/cards_v2/crop_painted.py IN OUT.webp [FITW=1.15] [TOP=0.03] [HEAD_X]
import sys, numpy as np
from PIL import Image, ImageFilter
src, out = sys.argv[1], sys.argv[2]; FITW = float(sys.argv[3]) if len(sys.argv) > 3 else 1.15; TOP = float(sys.argv[4]) if len(sys.argv) > 4 else 0.03
im = Image.open(src).convert('RGB'); Wd, Hd = im.size
g = np.asarray(im.convert('L').filter(ImageFilter.GaussianBlur(2))).astype(float)
gx = np.abs(np.diff(g, axis=1))[:-1, :]; gy = np.abs(np.diff(g, axis=0))[:, :-1]; gr = gx + gy
bgref = np.concatenate([gr[5:120, 5:120].ravel(), gr[5:120, -120:-5].ravel()]); T = max(6.0, np.percentile(bgref, 99) * 2)
x0, x1 = int(Wd * 0.15), int(Wd * 0.85); hot = gr[:, x0:x1] > T
frac = hot.mean(axis=1); rows = np.nonzero(np.convolve(frac > 0.03, np.ones(6), 'same') >= 6)[0]
top = int(rows[0]) if len(rows) else 0
band = hot[top + int(Wd * 0.06):top + int(Wd * 0.26)]; ys, xs = np.nonzero(band); cx = x0 + (np.median(xs) if len(xs) else (x1 - x0) / 2)  # the face band, under hats / antennas
if len(sys.argv) > 5: cx = float(sys.argv[5])  # or set by hand
cw = Wd / FITW; ch = cw * 4 / 3
left = min(max(0, cx - cw / 2), Wd - cw); up = max(0, top - TOP * ch); up = min(up, Hd - ch)
card = im.crop((round(left), round(up), round(left + cw), round(up + ch))).resize((360, 480), Image.LANCZOS)
card.save(out, quality=90, method=6); print(out, 'head top %d, head x %.0f, crop %dx%d at %d,%d' % (top, cx, cw, ch, left, up))
