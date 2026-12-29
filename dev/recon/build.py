# cuts the two recon sheets into the 10 map pictures (art/recon/rc_<kind><rarity>.webp). Run from the repo root: python3 dev/recon/build.py
import sys, numpy as np
from PIL import Image
from scipy import ndimage as nd
sys.path.insert(0, 'dev/levels')
from build_graveyard import key
tiles = []
for sheet, kind in (('sheet1_scout_gpt', 'scout'), ('sheet2_bots_gpt', 'bots')):
    im = key(Image.open(f'art/originals/recon/{sheet}.png').convert('RGB')); a = np.asarray(im)[..., 3]
    lab, n = nd.label(nd.binary_dilation(a > 40, iterations=2)); obs = [(s, i + 1) for i, s in enumerate(nd.find_objects(lab)) if (lab[s] == i + 1).sum() > 8000]
    obs.sort(key=lambda o: (o[0][0].start + o[0][0].stop > 1000, o[0][1].start)); assert len(obs) == 5, len(obs)
    for k, (s, i) in enumerate(obs):
        arr = np.asarray(im)[s].copy(); arr[lab[s] != i] = 0; p = Image.fromarray(arr); p = p.crop(p.getchannel('A').point(lambda v: 255 if v > 20 else 0).getbbox())
        p.save(f'art/originals/recon/rc_{kind}{k}.png'); w = 360; p = p.resize((w, round(p.height * w / p.width)), Image.LANCZOS); p.save(f'art/recon/rc_{kind}{k}.webp', quality=88, method=6); tiles.append(p); print(kind, k, p.size)
W = Image.new('RGB', (5 * 380, 900), '#5d7a3a')
for i, p in enumerate(tiles): W.paste(p, ((i % 5) * 380 + 10, (i // 5) * 450 + 430 - p.height), p)
W.save('/tmp/rc_sheet.jpg', quality=85)
