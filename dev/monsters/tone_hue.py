"""Tone ONE colour of a monster texture down, the rest untouched. python3 tone_hue.py IN OUT HUE(0-360) WIDTH SAT(0-1) [VALUE]
Mortar Toad's purple (Harley, 1 Jan 2027: "tone the purple strength down on the texture"): hue 285, width 45."""
import sys, numpy as np, colorsys
from PIL import Image
def tone(im, hue, width, sat, val=1.0):
    im = im.convert("RGBA"); a = np.asarray(im).astype(float) / 255; r = a[..., :3]; mx = r.max(-1); mn = r.min(-1); d = mx - mn + 1e-9
    h = np.where(mx == r[..., 0], (r[..., 1] - r[..., 2]) / d % 6, np.where(mx == r[..., 1], (r[..., 2] - r[..., 0]) / d + 2, (r[..., 0] - r[..., 1]) / d + 4)) * 60
    dh = np.abs((h - hue + 180) % 360 - 180); w = np.clip((width + 15 - dh) / 15, 0, 1)[..., None]
    g = (r * [0.299, 0.587, 0.114]).sum(-1, keepdims=True); o = r * (1 - w) + (g + (r - g) * sat) * val * w
    a = a.copy(); a[..., :3] = np.clip(o, 0, 1); return Image.fromarray((a * 255 + .5).astype("uint8"), "RGBA")
if __name__ == "__main__":
    i, o, h, w, s = sys.argv[1:6]; im = tone(Image.open(i), float(h), float(w), float(s), float(sys.argv[6]) if len(sys.argv) > 6 else 1); im.save(o, quality=90, method=6)
