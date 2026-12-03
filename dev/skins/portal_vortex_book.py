# Frost Gate V portal - the vortex (idea 1, Harley 3 Dec 2026: "Use vortex") as the in-game flip-book: 36 frames over 3 s of only the portal,
# transparent outside it (soft edge), side by side in one strip. Played like the Royal Castle II flags (CITY_PORTALS in test/index.html).
#   python3 dev/skins/portal_vortex_book.py OUT.webp      -> prints the CITY_PORTALS box
import sys, os, importlib.util, numpy as np
from PIL import Image
from scipy import ndimage
OUT = sys.argv[1]; FPS = 12
os.environ["PORTAL_IDEAS_LIB"] = "1"
spec = importlib.util.spec_from_file_location("pi", os.path.join(os.path.dirname(__file__), "portal_anim_ideas.py")); pi = importlib.util.module_from_spec(spec)
try: spec.loader.exec_module(pi)
except SystemExit: pass
NF = int(pi.T * FPS)
alpha = np.minimum(np.clip(pi.M * 2.0, 0, 1), pi.A)                      # the portal, soft 1-2 px edge
ys, xs = np.where(alpha > 0.002); x0, x1, y0, y1 = xs.min(), xs.max() + 1, ys.min(), ys.max() + 1; w, h = x1 - x0, y1 - y0
strip = np.zeros((h, w * NF, 4), np.float32)
for f in range(NF):
    rgb, a = pi.swirl(f / FPS)
    strip[:, f * w:(f + 1) * w, :3] = rgb[y0:y1, x0:x1]; strip[:, f * w:(f + 1) * w, 3] = alpha[y0:y1, x0:x1]
Image.fromarray((np.clip(strip, 0, 1) * 255 + 0.5).astype(np.uint8), "RGBA").save(OUT, quality=90, method=6)
print("picture", pi.W, pi.H, "box", [int(x0), int(y0), int(w), int(h)], "frames", NF, "dur", pi.T, "kb", round(os.path.getsize(OUT) / 1024))
