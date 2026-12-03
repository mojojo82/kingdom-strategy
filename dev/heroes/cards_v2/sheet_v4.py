# Contact sheet of the v4 hero card pictures on their card colour (rarity gradient, like the CSS): python3 sheet_v4.py OUT.png [glow|plain] [hero ...]
import sys, os, glob
from PIL import Image, ImageDraw, ImageFont
V = __import__('os').environ.get('V', 'v4'); OUT = sys.argv[1]; KIND = sys.argv[2] if len(sys.argv) > 2 else 'glow'; HS = sys.argv[3:]
RAR = dict(gareth='Epic', lyra='Epic', roran='Legendary', kessa='Legendary', sera='Epic', torvald='Rare', hanzo='Legendary', bram='Epic', pip='Rare', juno='Epic', vesper='Epic', aurek='Epic', seraphine='Epic', halo7='Legendary', caelum='Legendary', ironlily='Legendary', baelgor='Legendary', tom='Legendary', zarek='Legendary')
CARD = {'Epic': ((0x9b, 0x59, 0xd6), (0x6a, 0x35, 0xa8)), 'Rare': ((0x4f, 0x8f, 0xd9), (0x2f, 0x5f, 0xa3)), 'Legendary': ((0xf0, 0xc9, 0x5f), (0xc9, 0x8f, 0x1e))}
ORDER = list(RAR)
if not HS: HS = [h for h in ORDER if os.path.exists('art/originals/heroes/cards_%s_card/%s/%s.webp' % (V, KIND, h))]
f = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', 20)
W, H, P, N = 240, 320, 12, 7
rows = (len(HS) + N - 1) // N
o = Image.new('RGB', (P + N * (W + P), P + rows * (H + P + 28)), (22, 30, 52)); d = ImageDraw.Draw(o)
for i, h in enumerate(HS):
    im = Image.open('art/originals/heroes/cards_%s_card/%s/%s.webp' % (V, KIND, h)).convert('RGBA').resize((W, H), Image.LANCZOS)
    c0, c1 = CARD[RAR[h]]; bg = Image.new('RGBA', (W, H))
    for y in range(H):
        t = y / (H - 1); bg.paste(tuple(int(a + (b - a) * t) for a, b in zip(c0, c1)) + (255,), (0, y, W, y + 1))
    bg.alpha_composite(im); x, y = P + (i % N) * (W + P), P + (i // N) * (H + P + 28)
    o.paste(bg.convert('RGB'), (x, y + 26)); d.text((x + 2, y + 2), h, fill=(255, 236, 190), font=f)
o.save(OUT); print(OUT, o.size)
