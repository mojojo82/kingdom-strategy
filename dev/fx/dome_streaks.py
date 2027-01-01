"""Deflector Dome: the Peace Shield's look C ("streaky energy", peaceGLInit style 2) turned on its side - the waves start at the nose (the point facing the enemy) and
run back over the ball - in gold, baked as a seamless loop of N frames. python3 dev/fx/dome_streaks.py OUT.webp  (facing right; the game mirrors it)"""
import sys, numpy as np
from PIL import Image
N, COLS, C, TILT, EXT = 36, 6, 288, 0.62, 1.04
def h21(x, y):
    x = (x * 123.34) % 1; y = (y * 456.21) % 1; d = x * (x + 45.32) + y * (y + 45.32); return ((x + d) * (y + d)) % 1
def pn(x, y, px, py):  # value noise, periodic both ways
    ix, iy = np.floor(x), np.floor(y); fx, fy = x - ix, y - iy; fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy); a, b, c, d = ix % px, (ix + 1) % px, iy % py, (iy + 1) % py
    return (h21(a, c) * (1 - fx) + h21(b, c) * fx) * (1 - fy) + (h21(a, d) * (1 - fx) + h21(b, d) * fx) * fy
ss = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
SS = 2; g = (np.arange(C * SS) + .5) / (C * SS) * 2 * EXT - EXT; X, Y = np.meshgrid(g, g); R2 = X * X + Y * Y; Z = np.sqrt(np.clip(1 - R2, 0, None)); inside = np.clip((1 - np.sqrt(R2)) * C * SS / (2 * EXT) / 2, 0, 1)
ax = (np.cos(TILT), np.sin(TILT)); u = X * ax[0] + Z * ax[1]; v = -X * ax[1] + Z * ax[0]; lat = np.arccos(np.clip(u, -1, 1)) / 2.03; lon = np.arctan2(Y, v) / (2 * np.pi) + .5; fr = np.clip(1 - Z, 0, 1) ** 2.2
W = COLS * C; H = (N + COLS - 1) // COLS * C; out = Image.new("RGBA", (W, H))
front = ss(-.55, .75, X)
for n in range(N):
    t = n / N
    w = pn(lon * 9, lat * 3 - t * 2, 9, 2) - .5
    ph = (lat * 1.7 - t + w * .24) % 1; env = ph ** 2.1 * (1 - ss(.93, 1, ph))
    st = 1 - np.abs(pn(lon * 26, lat * 2.2 - t * 5, 26, 5) * 2 - 1); st = st ** 2.4 * ss(.03, .4, lat)
    a = .5 * fr * front + env * (.20 + 1.15 * st); hot = np.clip(env * st * 1.25, 0, 1)[..., None]
    a = np.clip(a * (1 - .85 * ss(.55, 1.15, lat)), 0, .95) * inside
    col = np.array([255, 150, 22.]) * (1 - hot) + np.array([255, 228, 150.]) * hot
    im = Image.fromarray(np.dstack([col, a * 255]).round().astype("uint8"), "RGBA"); pm = np.asarray(im).astype(float); al = pm[..., 3:] / 255
    d = lambda q: q.reshape(C, SS, C, SS, -1).mean((1, 3)); A = d(al); rgb = d(pm[..., :3] * al) / np.maximum(A, 1e-4); rgb[A[..., 0] < .002] = (255, 170, 60)
    out.paste(Image.fromarray(np.dstack([rgb, A * 255]).round().astype("uint8"), "RGBA"), (n % COLS * C, n // COLS * C))
out.save(sys.argv[1], quality=82, method=6, alpha_quality=85)
