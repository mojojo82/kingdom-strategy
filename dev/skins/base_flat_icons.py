"""v1943 (Harley 1 Dec 2026: "Shared castle image with different colours like kingshot"): the flat one-colour castle the map shows for every base once
zoomed out past the resource cut-off. Made from the Royal Castle skin (same look as the approved mockup, dev/tests/zoom_lod_mock.js):
brightness of each pixel -> that shade of the side's colour. The soft drop shadow is baked into the picture (a CSS filter on ~100 icons tripled the
headless raster time). Writes the full-size copies to art/originals/map_icons/base_flat/ and 128 px game copies
to test/assets/map-base-flat-<side>-<sha1 8>.webp (prints the names for MAP_BASE_FLAT in test/index.html).
python3 dev/skins/base_flat_icons.py"""
import hashlib, os
from PIL import Image, ImageFilter
ROOT = os.path.join(os.path.dirname(__file__), "../..")
SRC = os.path.join(ROOT, "test/assets/city-skins-castle-b6975037.webp")
COL = {"mine": (255, 200, 70), "ally": (80, 150, 255), "other": (175, 182, 192)}
def tint(im, rgb):
    im = im.convert("RGBA"); px = im.load(); w, h = im.size
    for y in range(h):
        for x in range(w):
            r, g, b, a = px[x, y]
            if not a: continue
            L = (0.3 * r + 0.59 * g + 0.11 * b) / 255; k = 0.42 + 0.95 * L ** 0.8
            px[x, y] = (min(255, int(rgb[0] * k)), min(255, int(rgb[1] * k)), min(255, int(rgb[2] * k)), a)
    return im
src = Image.open(SRC).convert("RGBA"); bb = src.getbbox(); src = src.crop(bb)
for side, rgb in COL.items():
    big = tint(src.copy(), rgb); big.save(os.path.join(ROOT, "art/originals/map_icons/base_flat/base_flat_%s.png" % side))
    small = src.resize((128, round(128 * src.height / src.width)), Image.LANCZOS); small = tint(small, rgb)
    P = 10; cv = Image.new("RGBA", (small.width + 2 * P, small.height + 2 * P), (0, 0, 0, 0))
    sh = Image.new("RGBA", small.size, (0, 0, 0, 0)); sh.putalpha(small.getchannel("A").point(lambda a: int(a * 0.62)))
    lay = Image.new("RGBA", cv.size, (0, 0, 0, 0)); lay.paste(sh, (P, P + 4)); lay = lay.filter(ImageFilter.GaussianBlur(3.2))
    cv = Image.alpha_composite(cv, lay); cv.alpha_composite(small, (P, P)); 
    print("  anchor: icon width %.4f of the picture, base line at %.4f of its height" % (128 / cv.width, (P + 0.8 * small.height) / cv.height)); small = cv
    tmp = os.path.join(ROOT, "test/assets/_tmp.webp"); small.save(tmp, "WEBP", quality=90, method=6)
    hsh = hashlib.sha1(open(tmp, "rb").read()).hexdigest()[:8]; out = os.path.join(ROOT, "test/assets/map-base-flat-%s-%s.webp" % (side, hsh))
    os.replace(tmp, out); print(side, os.path.basename(out), small.size, os.path.getsize(out), "bytes")
