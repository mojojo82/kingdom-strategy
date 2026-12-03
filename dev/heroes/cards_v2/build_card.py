# Hero card portraits v2: ChatGPT picture (flat magenta or green) -> keyed card picture 360x480, framed the SAME way for every hero:
# the top of the head (or helmet) 9% below the card's top, the bust cut at the card's bottom, the head centred left-right.
# python3 dev/heroes/cards_v2/build_card.py IN OUT.webp magenta|green [TOP=0.09] [FITW] [bottom|top] [FULL_OUT.png]
# FITW (e.g. 1.15) = zoom out instead: the square picture is FITW x the card's width, its bottom on the card's bottom (more space above the head).
# ALIGN top (with FITW, for the taller pictures): same size, but the head's top TOP below the card's top; the body runs off the bottom.
import sys, numpy as np
from PIL import Image
from scipy import ndimage
src, out, bg = sys.argv[1], sys.argv[2], sys.argv[3]; TOP = float(sys.argv[4]) if len(sys.argv) > 4 else 0.09; FITW = float(sys.argv[5]) if len(sys.argv) > 5 else 0; ALIGN = sys.argv[6] if len(sys.argv) > 6 else 'bottom'
W, H = 360, 480
a = np.asarray(Image.open(src).convert('RGB')).astype(float); r, g, b = a[..., 0], a[..., 1], a[..., 2]
if bg == 'green': m = g - np.maximum(r, b)
else: m = np.minimum(r, b) - g
al = 1 - np.clip((m - 40) / (150 - 40), 0, 1)
# keep only the figure: the biggest solid blob (drops stray specks), fill holes inside it
solid = al > 0.5; lab, n = ndimage.label(solid)
if n > 1:
    sizes = ndimage.sum(solid, lab, range(1, n + 1)); keep = 1 + int(np.argmax(sizes)); body = ndimage.binary_fill_holes(lab == keep)
    al = np.where(ndimage.binary_dilation(body, iterations=3), al, 0)
# despill: pull the key colour out of edge pixels
if bg == 'green': g = np.minimum(g, np.maximum(r, b) + 8)
else: mx = g + 10; r = np.where(al < 0.98, np.minimum(r, np.maximum(mx, r - (r - mx) * (1 - al))), r); b = np.where(al < 0.98, np.minimum(b, np.maximum(mx, b - (b - mx) * (1 - al))), b)
rgba = np.dstack([r, g, b, al * 255]).clip(0, 255).astype(np.uint8); im = Image.fromarray(rgba, 'RGBA')
if len(sys.argv) > 7: im.save(sys.argv[7]); print('full-size cut-out', sys.argv[7], im.size)  # FULL_OUT.png: uncropped, full size (source for card animations)
ys, xs = np.nonzero(al > 0.5); top, bot = ys.min(), a.shape[0]
s = (H * (1 - TOP)) / (bot - top) if not FITW else W * FITW / a.shape[1]
hb = (ys < top + (bot - top) * 0.32); cx = xs[hb].mean()  # the head: the top third of the figure
import os  # hand overrides when a prop sits above / beside the head (v4: Bram's boiler, Halo-7's back plate): source-picture pixels
if os.environ.get('HEAD_X'): cx = float(os.environ['HEAD_X'])
if os.environ.get('HEAD_TOP'): top = int(os.environ['HEAD_TOP'])
nw, nh = round(a.shape[1] * s), round(a.shape[0] * s); big = im.resize((nw, nh), Image.LANCZOS)
# paste WITHOUT a mask: the picture already carries its transparency. (Before 4 Dec it was pasted with itself as the mask, which applied the
# transparency twice - edge alpha squared and edge colours darkened, so fine hair and rim light came out thinner / darker. Spotted by dot.)
px, py = round(W / 2 - cx * s), (round(H * TOP - top * s) if (not FITW or ALIGN == 'top') else H - nh)
# 'photoshoot' framing (Harley 4 Dec: "imagine this was a photoshoot. they are all going to be photographed the same distance"): EYE_Y = the eye
# line in the source picture, put at EYE_AT of the card height, so every face sits at the same height; the picture always covers the card
if os.environ.get('EYE_Y'): py = round(H * float(os.environ.get('EYE_AT', '0.33')) - float(os.environ['EYE_Y']) * s)
px = min(0, max(W - nw, px)); py = max(py, H - nh)  # no gap at the sides or the bottom
card = Image.new('RGBA', (W, H), (0, 0, 0, 0)); card.paste(big, (px, py))
card.save(out, quality=90, method=6); print(out, 'scale %.3f head-x %.0f top %d' % (s, cx, top))
