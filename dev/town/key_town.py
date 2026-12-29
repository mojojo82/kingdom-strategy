"""Cut a town building off its flat magenta / green background.
python3 dev/town/key_town.py NAME [v2] [--green]   art/originals/town/NAME_v1.png (or _v2) -> art/originals/town/keyed/ same name (same canvas, not trimmed)
Soft edge only within a few px of the background, so violet / pink / green parts inside a building are never eaten."""
import sys, os, numpy as np
from PIL import Image
from scipy import ndimage as nd
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../art/originals/town")

def key(im, green=False):
    a = np.asarray(im.convert("RGB")).astype(np.float32)
    B = np.median(np.concatenate([a[:12].reshape(-1, 3), a[-12:].reshape(-1, 3)]), 0)
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    m = (g - np.maximum(r, b)) if green else (np.minimum(r, b) - g)
    M = (B[1] - max(B[0], B[2])) if green else (min(B[0], B[2]) - B[1])
    bg = m > (0.80 if green else 0.32) * M   # magenta pictures hold no violet parts: also catch gaps GPT painted a darker purple
    lab, n = nd.label(bg); size = nd.sum(bg, lab, range(n + 1)); bg = bg & (size[lab] >= 12)   # ignore specks
    near = nd.binary_dilation(bg, iterations=4)
    al = np.where(near, 1 - np.clip((m - 6) / ((0.80 if green else 0.45) * M - 6), 0, 1), 1.0); al[bg] = 0
    c = np.clip((a - (1 - al[..., None]) * B) / np.maximum(al[..., None], 0.05), 0, 255)
    # despill the rim: nothing within 6 px of the cut may lean toward the key colour
    rim = nd.binary_dilation(bg, iterations=6) & (al > 0)
    if green:
        lim = np.maximum(c[..., 0], c[..., 2]); s = rim & (c[..., 1] > lim); c[..., 1] = np.where(s, lim, c[..., 1])
    else:
        ex = np.minimum(c[..., 0], c[..., 2]) - c[..., 1]; s = rim & (ex > 0) | (ex > 14)   # and nowhere inside either: small gaps can show the background
        c[..., 0] = np.where(s, c[..., 0] - ex, c[..., 0]); c[..., 2] = np.where(s, c[..., 2] - ex, c[..., 2])
    al = np.clip((al - 0.12) / 0.88, 0, 1)
    # drop loose specks not joined to the building
    lab, n = nd.label(al > 0.05)
    if n > 1:
        size = nd.sum(al > 0.05, lab, range(n + 1)); al[(size[lab] < 200)] = 0
    c[al == 0] = 0
    return Image.fromarray(np.dstack([c, al * 255]).round().astype(np.uint8), "RGBA")

if __name__ == "__main__":
    n = sys.argv[1]; v = next((a for a in sys.argv[2:] if a[0] == 'v'), 'v1')
    im = key(Image.open(f"{ROOT}/{n}_{v}.png"), "--green" in sys.argv)
    im.save(f"{ROOT}/keyed/{n}_{v}.png"); print(n, im.size, im.getbbox())
