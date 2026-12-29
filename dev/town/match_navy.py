"""Bring the navy of a redrawn building back to the navy of its v1 picture (only blue-navy pixels change, softly masked).
python3 dev/town/match_navy.py academy v3   changes art/originals/town/academy_v3.png in place, run it ONCE before key_town.py"""
import sys, os, numpy as np
from PIL import Image
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../art/originals/town/")
def hsv(a):
    mx, mn = a.max(-1), a.min(-1); d = np.maximum(mx - mn, 1e-6); r, g, b = a[..., 0], a[..., 1], a[..., 2]
    h = np.where(mx == r, ((g - b) / d) % 6, np.where(mx == g, (b - r) / d + 2, (r - g) / d + 4)) * 60; return h, (mx - mn) / np.maximum(mx, 1e-6), mx
def rgb(h, s, v): f = lambda n: v - v * s * np.clip(np.minimum((n + h / 60) % 6, 4 - (n + h / 60) % 6), 0, 1); return np.dstack([f(5), f(3), f(1)])
def med(h, s, v): m = (h > 205) & (h < 250) & (s > .33) & (v > .22) & (v < .62); return np.array([np.median(x[m]) for x in (h, s, v)])
if __name__ == "__main__":
    n, ver = sys.argv[1:3]; L = lambda k: np.asarray(Image.open(k).convert("RGB")).astype(np.float64) / 255
    t = med(*hsv(L(R + n + "_v1.png"))); a = L(R + n + f"_{ver}.png"); h, s, v = hsv(a); c = med(h, s, v)
    w = np.clip(np.minimum(h - 208, 246 - h) / 8, 0, 1) * np.clip((s - .2) / .15, 0, 1) * np.clip((.85 - v) / .15, 0, 1)
    o = rgb(h + (t[0] - c[0]) * w, np.clip(s * (1 + (t[1] / c[1] - 1) * w), 0, 1), np.clip(v * (1 + (t[2] / c[2] - 1) * w), 0, 1))
    Image.fromarray((o * 255).round().clip(0, 255).astype(np.uint8)).save(R + n + f"_{ver}.png"); print(n, "v1", t.round(3), "was", c.round(3), "now", med(*hsv(o)).round(3))
