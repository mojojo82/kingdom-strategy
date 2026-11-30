"""Manual colour / contrast touch-up of a keyed city-skin picture (Harley 1 Dec 2026: "lets work with candidate 1. can you try manually touching up
the colours/contrast"). Works in Lab so brightness and colour are changed separately; the alpha stays as it is.
  python3 dev/skins/touchup_castle.py IN.png OUT.png contrast clarity chroma blue gold warm shadow [mid]
contrast: L stretch round the middle (1 = none) | clarity: local contrast (0 = none) | chroma: all colours stronger | blue / gold: extra for the roof
blues / the gold trim | warm: pushes light low-colour stone towards warm (Lab b+) | shadow: >1 deepens the dark end | mid: shifts mid-tones (L units)"""
import sys, numpy as np, cv2
from PIL import Image
a = sys.argv
src, dst = a[1], a[2]
contrast, clarity, chroma, blue, gold, warm, shadow = map(float, a[3:10]); mid = float(a[10]) if len(a) > 10 else 0.0
im = np.asarray(Image.open(src).convert("RGBA")).astype(np.float32)
rgb, al = im[:, :, :3] / 255.0, im[:, :, 3:]
lab = cv2.cvtColor(rgb, cv2.COLOR_RGB2LAB)  # L 0..100, a/b about -128..127
L, A, B = lab[:, :, 0], lab[:, :, 1], lab[:, :, 2]
m = al[:, :, 0] > 8
piv = float(np.median(L[m]))
L2 = piv + (L - piv) * contrast + mid
blur = cv2.GaussianBlur(L2, (0, 0), sigmaX=L.shape[1] / 100.0)
L2 = L2 + clarity * (L2 - blur)
t = np.clip(L2 / 100.0, 0, 1); L2 = 100.0 * np.where(t < 0.5, 0.5 * (2 * t) ** shadow, t)  # deepen only the darker half
C = np.sqrt(A * A + B * B) + 1e-6; hue = np.degrees(np.arctan2(B, A)) % 360
isblue = np.clip(1 - np.abs(((hue - 265 + 180) % 360) - 180) / 45.0, 0, 1)   # roof blues
isgold = np.clip(1 - np.abs(((hue - 80 + 180) % 360) - 180) / 30.0, 0, 1) * np.clip((C - 15) / 20.0, 0, 1)  # saturated golds
k = chroma * (1 + (blue - 1) * isblue) * (1 + (gold - 1) * isgold)
A2, B2 = A * k, B * k
stone = np.clip(1 - C / 18.0, 0, 1) * np.clip((L - 45) / 30.0, 0, 1)  # light, low-colour areas
B2 = B2 + warm * stone; A2 = A2 * (1 - 0.5 * stone * (warm > 0))  # warm = more yellow, and the stone's pink cast halved
out = cv2.cvtColor(np.dstack([np.clip(L2, 0, 100), A2, B2]).astype(np.float32), cv2.COLOR_LAB2RGB)
res = np.dstack([np.clip(out, 0, 1) * 255.0, al]).astype(np.uint8)
Image.fromarray(res, "RGBA").save(dst)
print(dst, "median L", round(piv, 1), "->", round(float(np.median(np.clip(L2, 0, 100)[m])), 1))
