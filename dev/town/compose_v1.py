"""(VERSION 1 of the town, kept so it can be rebuilt; the current one is compose.py)
Put the town together from the keyed cut-outs. Swap one picture in art/originals/town/keyed/ (or change LAYOUT) and run again:
    python3 dev/town/compose_v1.py            -> town_map_v1.png, town_map_v1_labels.png, town_phone_v1.png, town_sheet_v1.png
Ground units are tiles: gx runs to the lower right of the picture, gy to the lower left, (0,0) = middle of the town.
Camera = the world map's: 44 deg from above, so a tile is K = sin(44) = 0.695 as tall as wide."""
import os, sys, numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter
from scipy import ndimage as nd
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.join(HERE, "../../art/originals/town"); KEYED = ROOT + "/keyed"
K = 0.695; U = 56                       # U = half a tile's width in px
W, H = 4760, 3680; OX, OY = W // 2, 1930  # picture size, where ground (0,0) sits
VER = "v1"

# name: (file, label, gx, gy, size in tiles, foundation?)
LAYOUT = [
 ("engine_generator", "Engine Generator", 0, 0, 6.6),
 ("mage_tower",       "Mage Tower",      -7.7, -7.7, 4.1),
 ("command_center",   "Command Center",   0, -7.7, 4.4),
 ("archery_range",    "Archery Range",    7.7, -7.7, 4.4),
 ("barracks",         "Barracks",         7.7, 0, 4.4),
 ("academy",          "Academy",         -7.7, 0, 4.4),
 ("warehouse",        "Warehouse",       -7.7, 7.7, 4.4),
 ("infirmary",        "Infirmary",        0, 7.7, 4.4),
 ("quarry",           "Quarry",           14.3, -1.0, 4.6),
 ("gold_mine",        "Gold Mine",        14.3, 7.2, 4.6),
 ("sawmill",          "Sawmill",         -1.0, 14.3, 4.6),
 ("farm",             "Farm",             7.2, 14.3, 4.6),
]
R = 18.6                                # the wall ring runs at +-R
GATE = ("gatehouse", "Wall (gatehouse)", 5.6)
ROADS = [  # x0, y0, x1, y1 in tiles
 (-11.4,-5.1,11.4,-3.8),(-11.4,3.8,11.4,5.1),(-5.1,-11.4,-3.8,11.4),(3.8,-11.4,5.1,11.4),      # streets round the Engine Generator
 (-11.4,-11.4,11.4,-10.3),(-11.4,10.3,11.4,11.4),(-11.4,-11.4,-10.3,11.4),(10.3,-11.4,11.4,11.4),  # outer street
 (11.2,-1.6,12.3,-.4),(11.2,6.6,12.3,7.8),(-1.6,11.2,-.4,12.3),(6.6,11.2,7.8,12.3),              # to the resource plots
]
PLOTS = [(-14.3,-8.0,4.2),(-14.3,-.2,4.2),(-14.3,7.6,4.2),(-8.0,-14.3,4.2),(-.2,-14.3,4.2),(7.6,-14.3,4.2)]  # free building plots for later

def P(gx, gy): return OX + (gx - gy) * U, OY + (gx + gy) * U * K
def load(n): return Image.open(f"{KEYED}/{n}_{VER}.png").convert("RGBA")

def foot(im):
    """left / right corner, front corner and steepness of the foundation, measured from the bottom edge of the cut-out"""
    a = np.asarray(im)[..., 3] > 128; x0, y0, x1, y1 = im.getbbox(); cols = np.arange(x0, x1)
    bot = np.array([np.nonzero(a[:, x])[0].max() if a[:, x].any() else 0 for x in cols]); f = cols[np.argmax(nd.uniform_filter1d(bot.astype(float), 9))]; w = x1 - x0
    s = []
    for lo, hi in ((x0 + .05 * w, f - .08 * w), (f + .08 * w, x1 - .05 * w)):
        m = (cols > lo) & (cols < hi); s.append(abs(np.polyfit(cols[m], bot[m], 1)[0]))
    return x0, x1, int(f), int(bot.max()), float(np.mean(s))

def noise(shape, scale, seed):
    r = np.random.default_rng(seed); n = r.random((shape[0] // scale + 3, shape[1] // scale + 3)).astype(np.float32)
    z = nd.zoom(n, scale, order=3)[:shape[0], :shape[1]]; return (z - z.min()) / (z.max() - z.min())

def ground():
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32); a = (xx - OX) / U; b = (yy - OY) / (U * K); gx = (a + b) / 2; gy = (b - a) / 2
    def tex(name, tiles):
        t = np.asarray(Image.open(f"{ROOT}/{name}_{VER}.png").convert("RGB")).astype(np.float32); n = t.shape[0]
        t = np.concatenate([np.concatenate([t, t[:, ::-1]], 1), np.concatenate([t[::-1], t[::-1, ::-1]], 1)], 0)   # mirrored so it always tiles
        u, v = gx / tiles * n, gy / tiles * n
        return np.dstack([nd.map_coordinates(t[..., c], [v % (2 * n), u % (2 * n)], order=1, mode="grid-wrap") for c in range(3)])
    g = tex("ground_grass", 11.0); m = g.mean((0, 1)); g = m + (g - m) * 0.8; g = g * (np.array([128, 150, 58]) / m)
    big = noise((H, W), 420, 3)[..., None]; g = g * (0.93 + 0.13 * big)
    pave = tex("ground_paving", 5.0)
    wob = (noise((H, W), 34, 5) - .5) * .16
    def rect(x0, y0, x1, y1, r=.25):
        cx, cy, hx, hy = (x0 + x1) / 2, (y0 + y1) / 2, (x1 - x0) / 2 - r, (y1 - y0) / 2 - r
        qx, qy = np.abs(gx - cx) - hx, np.abs(gy - cy) - hy
        return np.hypot(np.maximum(qx, 0), np.maximum(qy, 0)) + np.minimum(np.maximum(qx, qy), 0) - r
    d = np.full((H, W), 99, np.float32)
    for q in ROADS: d = np.minimum(d, rect(*q))
    # main avenue: a diagonal street from the Engine Generator's steps straight down to the gate
    along = (gx + gy) / 2; across = np.abs(gx - gy) / np.sqrt(2)
    av = np.maximum(across - 1.3, np.maximum(3.0 - along, along - (R - .3))); d = np.minimum(d, av)
    d = np.minimum(d, np.hypot(gx - 8.0, gy - 8.0) - 2.3)                                # round square on the avenue
    d = np.minimum(d, np.maximum(across - 1.5, np.maximum(R - 2.5 - along, along - (R + 9)))) # road outside the gate
    pads = np.full((H, W), 99, np.float32)
    for (n, l, x, y, s) in LAYOUT: pads = np.minimum(pads, rect(x - s / 2 - .22, y - s / 2 - .22, x + s / 2 + .22, y + s / 2 + .22))
    # free plots: packed earth
    e = np.full((H, W), 99, np.float32)
    for x, y, s in PLOTS: e = np.minimum(e, rect(x - s / 2, y - s / 2, x + s / 2, y + s / 2, .35))
    earth = np.array([168, 134, 86], np.float32) * (0.86 + 0.16 * noise((H, W), 60, 8)[..., None] + 0.12 * noise((H, W), 9, 9)[..., None])
    def sm(d, w): return np.clip(.5 - d / w, 0, 1)[..., None]
    wear = sm(np.minimum(d, pads) + wob * 2.2 - .10, .34) * .62                              # worn earth along road edges
    g = g * (1 - wear) + earth * wear
    t = sm(e + wob * 1.8, .22) * .85; g = g * (1 - t) + earth * t
    q = np.abs(e + .12); g = g * (1 - .55 * np.clip(1 - q / .05, 0, 1)[..., None]) + np.array([205, 196, 172]) * .55 * np.clip(1 - q / .05, 0, 1)[..., None]  # pale kerb line
    r = sm(d + wob * .5, .05); kerb = np.clip(1 - np.abs(d + .07) / .07, 0, 1)[..., None]
    g = g * (1 - r) + pave * r; g = g * (1 - .45 * kerb) + np.array([92, 94, 104]) * .45 * kerb
    # outside the wall a little darker and calmer
    out = np.clip((np.maximum(np.abs(gx), np.abs(gy)) - R - .4) / 5, 0, 1)[..., None]; g = g * (1 - .16 * out)
    return Image.fromarray(np.clip(g, 0, 255).astype(np.uint8)).convert("RGBA")

def shadow_layer(): return np.zeros((H, W), np.float32)
def add(dst, a, x, y):
    x, y = int(round(x)), int(round(y)); h, w = a.shape; X0, Y0 = max(0, x), max(0, y); X1, Y1 = min(W, x + w), min(H, y + h)
    if X1 > X0 and Y1 > Y0: dst[Y0:Y1, X0:X1] = np.maximum(dst[Y0:Y1, X0:X1], a[Y0 - y:Y1 - y, X0 - x:X1 - x])
def cast(sh, im, x, y, base):
    """soft cast shadow to the upper left (same fixed sun as the game's world map: 53.6 deg high, 32.5 deg left of straight up)"""
    a = np.asarray(im)[..., 3].astype(np.float32) / 255; h, w = a.shape; b = int(base); up = a[:b]; pad = int(b * .58) + 4
    out = np.zeros((b, w + pad), np.float32); yy, xx = np.mgrid[0:b, 0:w + pad].astype(np.float32); hs = (b - yy) / .60 ; sx = xx - pad + .55 * hs
    out = nd.map_coordinates(up, [b - hs, sx], order=1, cval=0); add(sh, out, x - pad, y)

def place(items, sh, im, gx, gy, s, key, label=None, foundation=True):
    x0, x1, f, bot, slope = foot(im); sc = 2 * s * U / (x1 - x0); ky = np.clip(K / slope, .92, 1.09)
    im = im.crop(im.getbbox()); bw, bh = im.size; nw, nh = round(bw * sc), round(bh * sc * ky); im = im.resize((nw, nh), Image.LANCZOS)
    cx, fy = P(gx + s / 2, gy + s / 2); X = P(gx, gy)[0] - nw / 2; Y = fy - nh + 4
    cast(sh, im, X, Y, nh - s * U * K); items.append((gx + gy, key, im, X, Y, label, (P(gx, gy)[0], Y, s)))
    print(f"{key:18s} slope {slope:.3f} -> x{ky:.2f}  {nw}x{nh}")

def prop(items, sh, im, gx, gy, h):
    im = im.crop(im.getbbox()); w = round(im.width * h / im.height); im = im.resize((w, round(h)), Image.LANCZOS); x, y = P(gx, gy)
    X, Y = x - w / 2, y - h + h * .06; cast(sh, im, X, Y, im.height * .93); items.append((gx + gy, "prop", im, X, Y, None, None))

def scene():
    items = []; sh = shadow_layer()
    for (n, l, x, y, s) in LAYOUT:
        if not os.path.exists(f"{KEYED}/{n}_{VER}.png"): print("missing", n); continue
        place(items, sh, load(n), x, y, s, n, l)
    walls(items, sh); scenery(items, sh)
    base = ground(); a = np.asarray(base).astype(np.float32).copy()
    ao = np.zeros((H, W), np.float32)                                                       # contact shade hugging every foundation
    d = Image.new("L", (W, H)); dr = ImageDraw.Draw(d)
    for (n, l, x, y, s) in LAYOUT:
        q = s / 2 + .10; dr.polygon([P(x - q, y - q), P(x + q, y - q), P(x + q, y + q), P(x - q, y + q)], fill=255)
    ao = np.asarray(d.filter(ImageFilter.GaussianBlur(9))).astype(np.float32) / 255
    S = np.maximum(nd.gaussian_filter(sh, 5) * .42, ao * .50)[..., None]
    a[..., :3] = a[..., :3] * (1 - S) + np.array([22, 34, 48]) * S * 1.0
    out = Image.fromarray(np.clip(a, 0, 255).astype(np.uint8), "RGBA")
    for it in sorted(items, key=lambda t: t[0]):
        out.alpha_composite(it[2], (max(0, int(round(it[3]))), max(0, int(round(it[4]))))) if it[3] >= 0 and it[4] >= 0 else paste_clip(out, it)
    return out.convert("RGB"), items
def paste_clip(out, it):
    x, y = int(round(it[3])), int(round(it[4])); im = it[2].crop((max(0, -x), max(0, -y), it[2].width, it[2].height)); out.alpha_composite(im, (max(0, x), max(0, y)))


# ---- the wall ring ----
RIBS = {"wall_right": (341, 1062), "wall_left": (181, 934)}   # x of the first / last steel rib in the picture: the piece between them repeats
WALL_SC = .50 * U / 70; T = .75                                # wall scale; half its thickness in tiles
def wall_tile(n, w):
    """rib-to-rib piece of the straight wall, sheared so it follows the ground grid exactly, w px wide; returns picture + y of its foot at the left edge"""
    im = load(n); x0, x1 = RIBS[n]; a = np.asarray(im)[..., 3] > 128; cols = np.arange(x0, x1); bot = np.array([np.nonzero(a[:, x])[0].max() for x in cols])
    sl, c = np.polyfit(cols, bot, 1); sc = w / (x1 - x0); want = (-K if n == "wall_right" else K); sh = want - sl * WALL_SC / sc
    piece = im.crop((x0, 0, x1 + 3, im.height)).resize((round(w) + 1, round(im.height * WALL_SC)), Image.LANCZOS); p = np.asarray(piece).astype(np.float32); h, ww = p.shape[:2]
    ext = int(abs(sh) * ww) + 2; top = ext if sh < 0 else 0; out = np.zeros((h + ext, ww, 4), np.float32); yy = np.arange(h + ext, dtype=np.float32)
    pm = p.copy(); pm[..., :3] *= p[..., 3:] / 255
    for x in range(ww):
        for ch in range(4): out[:, x, ch] = np.interp(yy - top - sh * x, np.arange(h), pm[:, x, ch], left=0, right=0)
    al = out[..., 3:]; out[..., :3] = np.where(al > 0, out[..., :3] * 255 / np.maximum(al, 1), 0)
    if n == "wall_left": out[..., :3] *= np.array([.84, .87, .96])          # its long side faces away from the sun
    return Image.fromarray(np.clip(out, 0, 255).astype(np.uint8), "RGBA"), (sl * x0 + c) * WALL_SC + top
def wall_run(items, n, g0, g1, side):
    """n = picture; the run goes from ground point g0 to g1 (left to right on screen), foot line on the outer / viewer side"""
    (xa, ya), (xb, yb) = P(*g0), P(*g1); k = max(1, round((xb - xa) / (740 * WALL_SC))); w = (xb - xa) / k; im, foot0 = wall_tile(n, w)
    for i in range(k):
        x = xa + i * w; y = ya + (yb - ya) * i / k; m = (i + .5) / k; d = (g0[0] + (g1[0] - g0[0]) * m) + (g0[1] + (g1[1] - g0[1]) * m) - T
        items.append((d, "wall", im, x, y - foot0, None, None))
def walls(items, sh):
    q = R + T; gs = GATE[2]; gc = q - gs / 2 + .25; e = gc - gs / 2 + .95
    wall_run(items, "wall_right", (-R + T, q - .3), (-R + T, -q + .3), 0)      # back left  (we see its inner side)
    wall_run(items, "wall_left", (-q + .3, -R + T), (q - .3, -R + T), 0)       # back right (inner side)
    wall_run(items, "wall_left", (-q + .3, q), (e, q), 0)                      # front left
    wall_run(items, "wall_right", (q, e), (q, -q + .3), 0)                     # front right
    im = Image.new("L", (W, H)); dr = ImageDraw.Draw(im); hs = 150 * U / 70; v = np.array([-.55 * hs, -.60 * hs])
    for a, b in (((-q, q), (e, q)), ((q, e), (q, -q)), ((-R + T, q), (-R + T, -q)), ((-q, -R + T), (q, -R + T))):
        a, b = np.array(P(*a)), np.array(P(*b)); u = np.array([0, -2 * T * U * K]); dr.polygon([tuple(z) for z in (a + u * .5, b + u * .5, b + v + u, a + v + u)], fill=235)
    np.maximum(sh, np.asarray(im).astype(np.float32) / 255, out=sh)
    place(items, sh, load(GATE[0]), gc, gc, gs, "gatehouse", GATE[1])
    ct = load("corner_tower")
    for x, y, s in ((-R, -R, 2.7), (R, -R, 2.7), (-R, R, 2.7), (0, -R, 2.3), (-R, 0, 2.3), (R, -6.6, 2.3), (-6.6, R, 2.3)): place(items, sh, ct, x, y, s, "tower"); items[-1] = (items[-1][0] + 2.4,) + items[-1][1:]

# ---- trees, lamps ... ----
def props():
    im = load("props"); a = np.asarray(im)[..., 3]; names = ["pine", "tree", "tree2", "bush", "rocks", "lamp", "crates", "barrels", "fountain", "valve", "sign", "flowers"]; ys = (0, 438, 840, 1254); out = {}
    lab, n = nd.label(nd.binary_dilation(a > 20, iterations=6)); box = nd.find_objects(lab)
    for i, b in enumerate(box):
        cy, cx = (b[0].start + b[0].stop) / 2, (b[1].start + b[1].stop) / 2
        if (b[0].stop - b[0].start) < 60: continue
        r = 0 if cy < 438 else 1 if cy < 840 else 2; nme = names[r * 4 + int(cx // 313.5)]; c = im.crop((b[1].start, b[0].start, b[1].stop, b[0].stop)); out[nme] = c
    return out
def scenery(items, sh):
    p = props(); rng = np.random.default_rng(11); u = U / 70
    H_ = dict(pine=250, tree=235, tree2=190, bush=78, rocks=95, lamp=132, crates=100, barrels=92, fountain=235, valve=90, sign=120, flowers=52)
    def put(n, x, y, k=1.0): prop(items, sh, p[n], x, y, H_[n] * u * k)
    put("fountain", 8.0, 8.0, 1.15)
    for x, y in ((6.0, 9.4), (9.4, 6.0), (10.6, 12.6), (12.6, 10.6), (13.6, 15.6), (15.6, 13.6), (3.5, 5.4), (5.4, 3.5), (-3.5, 5.4), (5.4, -3.5), (-5.4, 3.5), (3.5, -5.4)): put("lamp", x, y)
    for n, x, y in (("crates", -11.8, 6.4), ("barrels", -11.8, 5.6), ("crates", 11.7, -9.8), ("barrels", 11.8, -4.3), ("valve", -5.5, -5.5), ("valve", 5.6, -5.6), ("sign", 9.9, 11.4), ("rocks", 16.6, -4.6), ("rocks", 12.6, -4.5), ("crates", 4.4, 16.4), ("valve", 11.9, 3.0)): put(n, x, y)
    # inside: loose groups along the wall and between the plots
    for n, x, y, k in (("pine", -16.5, -16.3, 1), ("tree", -14.3, -16.6, .95), ("pine", -16.6, -13.6, .9), ("bush", -12.6, -16.6, 1), ("tree2", -13.4, -12.9, 1), ("tree", 12.6, -16.4, 1), ("pine", 14.6, -16.5, 1), ("bush", 11.0, -16.6, 1),
        ("tree2", 13.2, -13.4, 1), ("pine", 16.5, -16.3, 1), ("tree", 16.5, -13.6, .95), ("bush", 16.7, -11.6, 1), ("pine", 14.2, -10.6, .95), ("tree2", 16.6, -8.6, 1), ("tree", 13.6, -7.4, .9), ("tree", -16.4, 12.0, 1), ("pine", -16.5, 14.4, 1), ("tree2", -13.6, 13.0, 1), ("tree", -13.4, 16.4, 1), ("pine", -16.3, 16.5, .95), ("bush", -11.4, 16.6, 1),
        ("pine", -10.4, 13.8, .95), ("tree2", -8.4, 16.4, 1), ("tree", -7.2, 13.4, .9), ("bush", -5.0, 16.5, 1), ("tree2", 16.7, 11.2, 1), ("bush", 16.7, 13.0, 1), ("tree2", 11.2, 16.7, 1), ("bush", 13.0, 16.7, 1), ("tree", 13.0, 3.3, .8), ("tree", 3.2, 13.0, .8), ("bush", 12.8, 11.2, .9), ("bush", 11.2, 12.8, .9), ("bush", 5.6, 7.2, .9), ("bush", 7.2, 5.6, .9), ("tree2", 6.0, 6.0, .8) if 0 else ("bush", 9.7, 5.7, .8), ("bush", 5.7, 9.7, .8)): put(n, x, y, k)
    for _ in range(80):
        x, y = rng.uniform(-17, 17, 2)
        if min(abs(abs(x) - 4.45), abs(abs(y) - 4.45), abs(abs(x) - 10.85), abs(abs(y) - 10.85)) < 1.0 or abs(x - y) < 3.2 and x + y > 0: continue
        if any(abs(x - a) < s / 2 + .6 and abs(y - b) < s / 2 + .6 for _, _, a, b, s in LAYOUT) or any(abs(x - a) < s / 2 + .3 and abs(y - b) < s / 2 + .3 for a, b, s in PLOTS): continue
        put("flowers", x, y, rng.uniform(.8, 1.1))
    # outside the wall: forest edge, thicker away from the road
    for _ in range(900):
        x, y = rng.uniform(-34, 34, 2); X, Y = P(x, y); m = max(abs(x), abs(y))
        if m < R + 2.2 or not (-60 < X < W + 60 and 60 < Y < H + 160) or (abs(x - y) < 3.4 and x + y > 0): continue
        if rng.random() > min(.75, .12 + (m - R - 2) * .075): continue
        if x > R and y > -R and m < R + 3.2 or y > R and x > -R and m < R + 3.2: continue
        put(str(rng.choice(["pine", "pine", "tree", "tree", "tree2", "bush", "rocks", "flowers"])), x, y, rng.uniform(.85, 1.15))

# ---- finished pictures ----
def font(px): return ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf", int(px))
def tag(im, cx, y, text, px):
    d = ImageDraw.Draw(im, "RGBA"); f = font(px); w = d.textlength(text, font=f); p = px * .55; h = px * 1.6
    d.rounded_rectangle((cx - w / 2 - p, y, cx + w / 2 + p, y + h), h / 2, fill=(18, 30, 62, 235), outline=(226, 184, 92, 255), width=max(2, int(px * .09))); d.text((cx, y + h / 2), text, font=f, fill=(255, 246, 222, 255), anchor="mm")
def labels(im, items):
    im = im.copy()
    for it in items:
        if it[5]: x, y = P(*center(it)); tag(im, x, y + it[6][2] / 2 * 2 * U * K * .72, it[5], 34)
    return im
def center(it):
    for n, l, x, y, s in LAYOUT:
        if n == it[1]: return x, y
    c = R + T - GATE[2] / 2 + .25; return c, c
def badge(im, cx, cy, n, r):
    d = ImageDraw.Draw(im, "RGBA"); d.ellipse((cx - r, cy - r, cx + r, cy + r), fill=(20, 38, 84, 245), outline=(236, 196, 100, 255), width=int(r * .16)); d.text((cx, cy), str(n), font=font(r * .95), fill=(255, 248, 226), anchor="mm")
def phone(im, items, sc=.86, cx=0, cy=70):
    w, h = 1290 / sc, 2796 / sc; x0, y0 = OX + cx - w / 2, OY + cy - h / 2; y0 = min(max(0, y0), H - h)
    out = im.crop((int(x0), int(y0), int(x0 + w), int(y0 + h))).resize((1290, 2796), Image.LANCZOS).convert("RGBA"); lv = dict(engine_generator=12, gatehouse=9)
    for it in items:
        if it[5]: x, y = P(*center(it)); badge(out, (x - it[6][2] * U * .52 - x0) * sc, (y + it[6][2] * U * K * .52 - y0) * sc, lv.get(it[1], 8 + len(it[1]) % 5), 34)
    out.alpha_composite(Image.open(HERE + "/hud_overlay_v1.png").convert("RGBA")); return out.convert("RGB")
def sheet():
    c = [(n, l) for n, l, *_ in LAYOUT]; c = c[:1] + sorted(c[1:], key=lambda t: t[1]) + [("gatehouse", "Wall: gatehouse"), ("corner_tower", "Wall: corner tower"), ("wall_right", "Wall: straight (right)"), ("wall_left", "Wall: straight (left)")]
    cw, ch, n = 760, 820, 4; rows = -(-len(c) // n); im = Image.new("RGB", (cw * n, ch * rows + 110), (126, 156, 74)); ImageDraw.Draw(im).rectangle((0, 0, cw * n, 110), fill=(18, 30, 62)); ImageDraw.Draw(im).text((cw * n / 2, 55), "Town buildings - concept v1", font=font(54), fill=(255, 236, 190), anchor="mm")
    for i, (k, l) in enumerate(c):
        p = load(k); p = p.crop(p.getbbox()); s = min(690 / p.width, 690 / p.height); p = p.resize((round(p.width * s), round(p.height * s)), Image.LANCZOS); x, y = i % n * cw, 110 + i // n * ch
        ImageDraw.Draw(im).rectangle((x + 6, y + 6, x + cw - 6, y + ch - 6), fill=(140, 170, 84) if (i // n + i) % 2 else (132, 162, 78)); im.paste(p, (x + (cw - p.width) // 2, y + 20 + (690 - p.height)), p); tag(im, x + cw / 2, y + 738, l, 36)
    return im
def main():
    im, items = scene(); im.save(f"{ROOT}/town_map_{VER}.png", optimize=True); labels(im, items).save(f"{ROOT}/town_map_{VER}_labels.png", optimize=True)
    phone(im, items).save(f"{ROOT}/town_phone_{VER}.png"); sheet().save(f"{ROOT}/town_sheet_{VER}.png"); print("done", im.size)

if __name__ == "__main__": main()
