"""Alliance flags (Harley, 31 Dec 2026): cut the 12 ChatGPT flags (art/originals/ui/banner/flags_gpt_v2.webp, all royal blue) off the magenta and
recolour the cloth + pale border into every banner colour (gold borders stay gold).   python3 dev/ui/alliance/build_flags.py OUTDIR [cell px]
Writes one sheet per colour: 4 x 3 flags, same cell for all, so they line up.
The game's files (v2173): build_flags.py art/ui/flags 288 _l   and   build_flags.py art/ui/flags 144 _s"""
import sys, os, numpy as np
from PIL import Image
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../.."); SRC = os.path.join(ROOT, "art/originals/ui/banner/flags_gpt_v2.webp")
# cloth, border
COL = {"navy": ("#2f63c4", "#a9c8f7"), "crimson": ("#d23c42", "#ffc2b8"), "emerald": ("#2f9a56", "#aee6bd"), "purple": ("#8147d2", "#d6bdfb"), "black": ("#4a4f5e", "#b9c0ce"), "teal": ("#1c98a3", "#a5e8e6"),
       "orange": ("#ee7d2b", "#ffd6a4"), "gold": ("#e6a821", "#fff0b0"), "silver": ("#c3ccd9", "#f3f6fb"), "brown": ("#96643c", "#e2c3a2"), "pink": ("#de62a4", "#ffcce4"), "sky": ("#45a6ec", "#c4e6ff")}
hx = lambda h: np.array([int(h[i:i + 2], 16) for i in (1, 3, 5)], float)
def key(im):
    a = np.asarray(im.convert("RGB"), float); m = np.clip(np.minimum(a[..., 0], a[..., 2]) - a[..., 1], 0, 255) / 255; al = np.clip((1 - m - .06) / .9, 0, 1)
    fg = np.clip((a - (1 - al)[..., None] * np.array([255, 0, 255.])) / np.maximum(al, .05)[..., None], 0, 255); return fg, al
def recol(fg, name):
    c, t = map(hx, COL[name]); mx, mn = fg.max(-1), fg.min(-1); S = (mx - mn) / np.maximum(mx, 1); blue = fg[..., 2] >= np.maximum(fg[..., 0], fg[..., 1]) - 6
    k = np.clip((S - .42) / .33, 0, 1); L = fg @ np.array([.3, .59, .11]); base = t * (1 - k)[..., None] + c * k[..., None]
    ref = 198 * (1 - k) + 88 * k; f = L / ref; out = np.where((f <= 1)[..., None], base * np.power(np.clip(f, 0, 1), .85)[..., None], base + (255 - base) * np.clip((f - 1) * .8, 0, 1)[..., None])
    return np.where(blue[..., None], np.clip(out, 0, 255), fg)
def main(out, cell=160, suf=""):
    os.makedirs(out, exist_ok=True); im = Image.open(SRC).convert("RGB"); fg, al = key(im); W, H = im.size
    boxes = [(int(W * (.13 + .2444 * c)) - 147, [62, 440, 826][r]) for r in range(3) for c in range(4)]
    for n in COL:
        rgb = recol(fg, n); full = Image.fromarray(np.dstack([rgb, al * 255]).astype("uint8"), "RGBA"); ch = round(cell * 352 / 294); sh = Image.new("RGBA", (cell * 4, ch * 3))
        for i, (x, y) in enumerate(boxes): sh.paste(full.crop((x, y, x + 294, y + 352)).resize((cell, ch), Image.LANCZOS), ((i % 4) * cell, (i // 4) * ch))
        sh.save(os.path.join(out, "flags_%s%s.webp" % (n, suf)), quality=88, method=6)
if __name__ == "__main__": main(sys.argv[1], int(sys.argv[2]) if len(sys.argv) > 2 else 160, sys.argv[3] if len(sys.argv) > 3 else "")
