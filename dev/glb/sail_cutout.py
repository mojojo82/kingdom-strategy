"""v1964 (Harley 2 Dec 2026: "the next thing to do was your fix for the sails to be cutout properly"): see-through torn sails for a Meshy ship.
Meshy has no transparency - the torn parts of the sails (and the empty space round the rigging ropes) are painted flat grey (128,128,128) in the
texture. This cuts that grey out into the texture's alpha channel; the game's textured-model shader drops pixels with alpha < 0.5 (alpha test).
  python3 dev/glb/sail_cutout.py IN.glb OUTDIR/NAME [--check CHECK.png]
  -> NAME.webp (2048, RGBA) and NAME_1k.webp (1024, RGBA)    e.g. ... art/models/dragon_ship   (json files are unchanged)
Steps (on the 2048 original):
  1. grey = nearly neutral (channels within 4 of each other) and 118..138 bright;
  2. tidy: drop 1-px lines (open 3x3) and specks (< 200 px) so nothing outside the painted grey patches is cut;
  3. the grey carries faint reddish stain streaks (they'd float as threads once the grey is gone): low-colour (max-min <= 22) mid-light (luma 95..150)
     pixels joined to a cut patch are cut too; then the light fringe (sails_check_v1.png): pixels up to 2 px from the cut that are low-colour and
     luma >= 72 (part grey, part cloth) go as well; brown ropes (colourful) and the dark sail cloth stay;
  4. every cut pixel gets the colour of the nearest kept pixel (so smoothing / smaller copies never pull grey back into the edges);
  5. alpha 255 / 0, saved as RGBA webp (quality 88, alpha lossless) at 2048 and 1024."""
import sys, os, numpy as np
from PIL import Image
from scipy import ndimage as nd
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from load import load

IN, OUT = sys.argv[1], sys.argv[2]
J, P, N, UV, I, mat, imgs = load(IN)
a = np.asarray(imgs[0].convert("RGB")).astype(np.int32)
r, g, b = a[..., 0], a[..., 1], a[..., 2]
mx, mn = a.max(2), a.min(2); luma = (r * 299 + g * 587 + b * 114) // 1000
grey = (mx - mn <= 4) & (r >= 118) & (r <= 138)
k3 = np.ones((3, 3), bool)
cut = nd.binary_opening(grey, k3)
lab, n = nd.label(cut); sizes = nd.sum(cut, lab, range(1, n + 1)); keep = np.zeros(n + 1, bool); keep[1:] = sizes >= 200; cut = keep[lab]
sat = mx - mn
greyish = (sat <= 22) & (luma >= 95) & (luma <= 150)   # the grey with Meshy's faint reddish stain streaks on it (they read as floating threads once the grey is cut)
lab2, n2 = nd.label(greyish | cut, structure=k3); hit = np.zeros(n2 + 1, bool); hit[np.unique(lab2[cut])] = True; hit[0] = False
grown = hit[lab2] & ~cut
cut = cut | grown
near = nd.binary_dilation(cut, k3, iterations=2) & ~cut
fringe = near & (sat <= 22) & (luma >= 72)
cut = cut | fringe
_, (iy, ix) = nd.distance_transform_edt(cut, return_indices=True)
rgb = a[iy, ix].astype(np.uint8)
alpha = np.where(cut, 0, 255).astype(np.uint8)
img = Image.fromarray(np.dstack([rgb, alpha]), "RGBA")
os.makedirs(os.path.dirname(os.path.abspath(OUT)), exist_ok=True)
img.save(OUT + ".webp", "WEBP", quality=88, alpha_quality=100, method=6)
img.resize((1024, 1024), Image.LANCZOS).save(OUT + "_1k.webp", "WEBP", quality=88, alpha_quality=100, method=6)
print("grey px", int(grey.sum()), "grown px", int(grown.sum()), "cut px", int(cut.sum()), "(%.1f%%)" % (cut.mean() * 100), "fringe px", int(fringe.sum()), "patches", int(keep.sum()),
      "| 2K KB", os.path.getsize(OUT + ".webp") // 1024, "1K KB", os.path.getsize(OUT + "_1k.webp") // 1024)
if "--check" in sys.argv:
    C = sys.argv[sys.argv.index("--check") + 1]; v = np.asarray(imgs[0].convert("RGB")).copy(); v[cut] = (255, 0, 255)
    Image.fromarray(v).resize((1024, 1024), Image.NEAREST).save(C)
