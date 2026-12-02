# Cut a picture off a flat BLACK background (ChatGPT restyles of our renders come back on black) and trim it.
# Only the black that touches the picture's border is removed (flood fill), so dark parts inside the model stay; the edge is
# anti-aliased from brightness and the colour there is un-mixed from the black. Check the result over a bright colour - very dark
# parts ON the outline (shadowed stones) can be eaten; lower T if so.
# ChatGPT's black is 0-1, so T is low (4): dark gaps between stones on the outline (5-30) stay. Holes where the background shows through
# (between wings and towers) are removed too: enclosed near-black areas of HOLE px or more (default 300).
#   python3 dev/skins/key_black.py IN.png OUT.png [T=4] [HOLE=300]
import sys, numpy as np
from PIL import Image
from scipy import ndimage
src, out = sys.argv[1], sys.argv[2]
T = int(sys.argv[3]) if len(sys.argv) > 3 else 4
HOLE = int(sys.argv[4]) if len(sys.argv) > 4 else 300
im = np.asarray(Image.open(src).convert('RGB')).astype(np.float32)
mx = im.max(axis=2)
dark = mx <= T
lab, n = ndimage.label(dark)
border = set(np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))) - {0}
sizes = ndimage.sum(dark, lab, index=np.arange(n + 1))
keep = set(border) | {i for i in range(1, n + 1) if sizes[i] >= HOLE}
bg = np.isin(lab, list(keep))
# soft edge: a 3 px band around the background gets alpha from brightness (T .. T+50)
band = ndimage.binary_dilation(bg, iterations=3) & ~bg
a = np.ones(mx.shape, np.float32); a[bg] = 0
ramp = np.clip((mx - T) / 50.0, 0, 1)
a[band] = np.maximum(ramp[band], 0.0)
# un-mix the black from edge colours: c = c_seen / a
rgb = im.copy(); m = band & (a > 0.02)
rgb[m] = np.clip(im[m] / a[m][:, None], 0, 255)
outa = np.dstack([rgb, a * 255]).astype(np.uint8)
img = Image.fromarray(outa, 'RGBA')
bb = img.getchannel('A').point(lambda v: 255 if v > 20 else 0).getbbox(); img = img.crop(bb); img.save(out)
print(out, img.size, 'background px', int(bg.sum()))
