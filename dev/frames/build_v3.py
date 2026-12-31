# Builds the v3 frames for the game: key (key_frame_v3.py) -> thin the outer line to ~3 px at Kingshot's size (232 px picture) -> picture box -> art/frames/v3 webp 420 px wide.
# python3 dev/frames/build_v3.py   (prints hx hy hw hh for AVATAR_FRAME_ART; needs /tmp space only)
import subprocess, json, os
import numpy as np
from PIL import Image
from scipy import ndimage as nd
R = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))) + '/'; V = R + 'art/originals/frames/v3/'
SRC = dict(coronation='coronation_gpt_v1', kaiju='kaiju_gpt_v1', arena='arena_gpt_v2', festival='festival_gpt_v1', pathfinder='pathfinder_gpt_v1', boss='boss_gpt_v1', siege='siege_gpt_v1', spotlight='spotlight_gpt_v1')
def regions(a):
    p = np.pad(a, 2); lab, _ = nd.label(p < 40); out = lab == lab[0, 0]
    cy, cx = p.shape[0] // 2, p.shape[1] // 2; hole = lab == lab[cy, cx]; return out[2:-2, 2:-2], hole[2:-2, 2:-2]
def line(rgb, a, s):  # median width of the dark outer line, in px at a 232 px picture
    o, _ = regions(a); L = rgb.astype(float).mean(2); v = []
    for M, O in ((L, o), (L[:, ::-1], o[:, ::-1]), (L.T, o.T), (L[::-1].T, o[::-1].T)):
        for r in range(0, M.shape[0], 3):
            i = int(np.argmax(~O[r])); j = i
            if O[r].all(): continue
            while j < M.shape[1] and M[r, j] < 80: j += 1
            if 0 < j - i < 40: v.append(j - i)
    return float(np.median(v)) * 232 / s
res = {}
for k, f in SRC.items():
    out = f'{V}{k}_cut.png'; subprocess.run(['python3', R + 'dev/frames/key_frame_v3.py', V + f + '.webp', out, 'green'], check=True, stdout=subprocess.DEVNULL)
    A = np.array(Image.open(out)); rgb, a = A[..., :3], A[..., 3]
    o, h = regions(a); ys, xs = np.where(h); s0 = max(np.ptp(xs), np.ptp(ys)) + 9
    w0 = line(rgb, a, s0); cut = max(0, (w0 - 3) * s0 / 232)
    if k in ('arena', 'kaiju') and cut > .4:  # (the others were drawn thin; festival's dark wood fools the measure) shave the outside of the line evenly, soft edge kept
        d = nd.distance_transform_edt(np.pad(a, 1) > 127)[1:-1, 1:-1]; a = np.minimum(a, np.clip((d - cut + .5) * 255, 0, 255)).astype(np.uint8)
    w1 = line(rgb, a, s0)
    # square picture box: covers the whole opening, shows nowhere outside the frame
    o, h = regions(a); ys, xs = np.where(h); x0, x1, y0, y1 = xs.min() - 4, xs.max() + 5, ys.min() - 4, ys.max() + 5; s = max(x1 - x0, y1 - y0); I = np.pad(o.astype(int).cumsum(0).cumsum(1), ((1, 0), (1, 0)))
    best = min(((I[y + s, x + s] - I[y, x + s] - I[y + s, x] + I[y, x], abs(x - (x0 + x1 - s) / 2) + abs(y - (y0 + y1 - s) / 2), x, y) for x in range(max(0, x1 - s), x0 + 1) for y in range(max(0, y1 - s), y0 + 1)))
    leak, _, x, y = best
    A = np.dstack([rgb, a]); H, W = a.shape; im = Image.fromarray(A); im.save(out)
    # premultiplied downscale so no colour from the see-through part bleeds into the edge
    tw = 420; th = round(H * tw / W); P = np.dstack([rgb * (a[..., None] / 255.), a]).astype(np.float32)
    ch = [np.asarray(Image.fromarray(P[..., c]).resize((tw, th), Image.LANCZOS)) for c in range(4)]; al = np.clip(ch[3], 0, 255)
    C = np.dstack([np.clip(ch[c] * 255 / np.maximum(al, 1), 0, 255) for c in range(3)] + [al]).round().astype(np.uint8)
    Image.fromarray(C).save(f'{R}art/frames/{k}.webp' if os.environ.get('LIVE') else f'{V}{k}_420.webp', quality=88, method=6)
    res[k] = dict(hx=round(x / W, 4), hy=round(y / H, 4), hw=round(s / W, 4), hh=round(s / H, 4)); print(k, res[k], f'line {w0:.1f} -> {w1:.1f}px', 'leak', int(leak), 'opening', int(x1 - x0), int(y1 - y0))
json.dump(res, open(V + 'boxes.json', 'w'), indent=1)
