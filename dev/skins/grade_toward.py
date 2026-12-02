# Values grade part of the way toward a reference look (Harley 3 Dec 2026: "use the no lines versions ... adjust the values. but don't take it
# as far as chatgpt. between base and chatgpt somewhere"). The reference is the same model restyled (ChatGPT's contrast pass): its brightness
# spread is matched (Lab L histogram, opaque pixels only) and its colour strength (Lab chroma) measured; the base moves STRENGTH of the way there.
# Shapes, textures and edges stay the base's own - only the values change. Alpha untouched.
#   python3 dev/skins/grade_toward.py BASE.png REFERENCE.png OUT.png [STRENGTH=0.5]
import sys, numpy as np
from PIL import Image
from skimage import color, exposure
base_p, ref_p, out_p = sys.argv[1], sys.argv[2], sys.argv[3]
s = float(sys.argv[4]) if len(sys.argv) > 4 else 0.5
def load(p):
    im = np.asarray(Image.open(p).convert('RGBA')).astype(np.float32) / 255
    return im[..., :3], im[..., 3]
b_rgb, b_a = load(base_p); r_rgb, r_a = load(ref_p)
b_lab = color.rgb2lab(b_rgb); r_lab = color.rgb2lab(r_rgb)
bm = b_a > 0.5; rm = r_a > 0.5
# brightness: match the base's L distribution to the reference's
Lm = exposure.match_histograms(b_lab[..., 0][bm], r_lab[..., 0][rm])
L = b_lab[..., 0].copy(); L[bm] = L[bm] + s * (Lm - L[bm])
# where alpha is partial (edges) use the same curve via a lookup on L
xs = np.sort(b_lab[..., 0][bm]); ys = np.sort(Lm)
edge = (b_a > 0.02) & ~bm
L[edge] = L[edge] + s * (np.interp(L[edge], xs, ys) - L[edge])
# colour strength: scale chroma by the measured ratio, part of the way
cb = np.hypot(b_lab[..., 1][bm], b_lab[..., 2][bm]).mean(); cr = np.hypot(r_lab[..., 1][rm], r_lab[..., 2][rm]).mean()
k = 1 + s * (cr / cb - 1)
lab = np.dstack([L, b_lab[..., 1] * k, b_lab[..., 2] * k])
rgb = np.clip(color.lab2rgb(lab), 0, 1)
out = np.dstack([rgb, b_a]); Image.fromarray((out * 255 + 0.5).astype(np.uint8), 'RGBA').save(out_p)
print(out_p, 'strength', s, 'chroma x%.3f' % k)
