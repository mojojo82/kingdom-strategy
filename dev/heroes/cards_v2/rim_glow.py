# Hero cards: the coloured edge glow ("rim light") added by code, in the card's own colour - so the keyed hero pictures stay clean for animations.
# A thin band just inside the hero's outline is brightened (screen blend) in a light tint of the card colour, strongest on the edges facing away
# from the main light (light comes from the upper left, so the right and top edges glow most). Edges cut by the card's border don't glow.
# python3 dev/heroes/cards_v2/rim_glow.py CARD_IN.webp CARD_OUT.webp Epic|Rare|Legendary [WIDTH_PX=22] [STRENGTH=2.2] [LIGHTEN=0.2] [LINE=0.35]
# LIGHTEN = how much lighter than the card colour (0 = the card colour itself); LINE = share of the thin bright line on the very edge (the rest is the soft band)
import sys, numpy as np
from PIL import Image
from scipy import ndimage
src, out, rar = sys.argv[1], sys.argv[2], sys.argv[3]; R = float(sys.argv[4]) if len(sys.argv) > 4 else 22; ST = float(sys.argv[5]) if len(sys.argv) > 5 else 2.2
LI = float(sys.argv[6]) if len(sys.argv) > 6 else 0.2; LN = float(sys.argv[7]) if len(sys.argv) > 7 else 0.35
CARD = {'Epic': ((0x9b, 0x59, 0xd6), (0x6a, 0x35, 0xa8)), 'Rare': ((0x4f, 0x8f, 0xd9), (0x2f, 0x5f, 0xa3)), 'Legendary': ((0xf0, 0xc9, 0x5f), (0xc9, 0x8f, 0x1e)), 'Common': ((0x9a, 0x9a, 0x9a), (0x5a, 0x5a, 0x5a))}[rar]
col = np.array(CARD[0], float) / 255; col = col + (1 - col) * LI  # a lighter tint of the card's top colour
im = np.asarray(Image.open(src).convert('RGBA')).astype(float) / 255; rgb, A = im[..., :3], im[..., 3]
solid = A > 0.5
pad = np.pad(solid, 1, constant_values=True)  # the card's border counts as "more hero", so cut edges get no glow
d = ndimage.distance_transform_edt(pad)[1:-1, 1:-1]
band = (LN * np.exp(-(d - 0.5) / 2.2) + (1 - LN) * np.clip(1 - (d - 0.5) / R, 0, 1) ** 1.5) * A  # a bright thin line on the very edge + a soft wider glow
Ab = ndimage.gaussian_filter(A, 3); gy, gx = np.gradient(Ab); n = np.hypot(gx, gy) + 1e-6; nx, ny = -gx / n, -gy / n  # outward normal
w = 0.3 + 0.7 * np.clip(nx * 0.85 + (-ny) * 0.53, 0, 1)  # facing right / up = away from the upper-left light
g = (band * w * ST)[..., None] * col
outc = 1 - (1 - rgb) * (1 - g)
Image.fromarray((np.dstack([outc, A]) * 255).clip(0, 255).astype(np.uint8), 'RGBA').save(out, quality=90, method=6); print(out)
