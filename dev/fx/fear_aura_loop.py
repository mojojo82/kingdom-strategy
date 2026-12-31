"""Energy ribbons coiling up round a hero (Fear's targets), in the Dread wake's look: the same wisp + noise pictures (art/fx/wake_wisp.png, wake_noise.png) and the same shading as marchWakeDraw's
shader, on ribbons bent in 3D (a rising coil), seen from slightly above. The far half and the near half of every ribbon go in separate pictures, so the hero stands inside it.
Seamless loop: N frames.   python3 dev/fx/fear_aura_loop.py OUT.webp [N=40]   sheet = 8 columns; first the N back frames, then the N front frames."""
import sys, numpy as np
from PIL import Image
OUT = sys.argv[1]; N = int(sys.argv[2]) if len(sys.argv) > 2 else 40
CW, CH, SS = 220, 250, 2
wisp = np.asarray(Image.open("art/fx/wake_wisp.png").convert("L"), float) / 255; noise = np.asarray(Image.open("art/fx/wake_noise.png").convert("RGB"), float) / 255
def tex(T, u, v):
    h, w = T.shape[:2]; x = (u % 1) * w - .5; y = (v % 1) * h - .5; x0 = np.floor(x).astype(int); y0 = np.floor(y).astype(int); fx = x - x0; fy = y - y0
    if T.ndim == 3: fx = fx[..., None]; fy = fy[..., None]
    g = lambda a, b: T[b % h, a % w]
    return (g(x0, y0) * (1 - fx) + g(x0 + 1, y0) * fx) * (1 - fy) + (g(x0, y0 + 1) * (1 - fx) + g(x0 + 1, y0 + 1) * fx) * fy
sm = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
NEAR, FAR, EDGE, SHADE = np.array([1, .74, .58]), np.array([1, .5, .38]), np.array([1, .07, .10]), np.array([.10, 0, .02])
# start angle, turns, width, radius, opacity, seed
R = [(0.0, .95, 52, 58, 1, .13), (2.1, 1.05, 44, 66, .95, .41), (4.2, .9, 56, 54, 1, .67), (1.1, 1.2, 30, 74, .8, .29), (3.4, 1.15, 32, 46, .8, .83)]
s, c = np.meshgrid(np.linspace(0, 1, 1700), np.linspace(0, 1, 190), indexing="ij"); W, H = CW * SS, CH * SS
def frame(t):  # t = 0..1 through the loop
    lay = [np.zeros((H, W, 4)), np.zeros((H, W, 4))]
    for th0, turns, wd, rad, op, sd in R:
        th = th0 + 2 * np.pi * (turns * s - t); wob = np.sin(2 * np.pi * (s * .9 - t) + sd * 6.28)
        r = rad * (.80 + .28 * np.sin(np.pi * np.clip(s * 1.05, 0, 1))) * (1 + .07 * wob); w = wd * (.45 + .55 * sm(0, .3, s)) * (1 - .25 * s)
        tilt = .30 + .22 * np.sin(2 * np.pi * (s * .5 - t) + sd * 9)
        r2 = r + (c - .5) * w * np.sin(tilt); y3 = 8 + s * 178 + 5 * wob * s + (c - .5) * w * np.cos(tilt)
        X = CW / 2 + r2 * np.cos(th); Y = CH - 26 - y3 + r2 * np.sin(th) * .27; z = np.sin(th)
        n = tex(noise, s * .9 - t + sd, c * .7 + sd * 1.7)[..., :2] ** 2.2 - .5
        u = s * 1.5 - 2 * t + sd * 3.1 + n[..., 0] * .27 * (.4 + s); v = c + sd * .61 + n[..., 1] * .27 * (.4 + s)
        w1 = tex(wisp, u, v); w2 = tex(wisp, (s * 1.5 + sd * 3.1) * .55 - t + n[..., 0] * .1, v * 1.35 + .37 + sd)
        wi = sm(.18, .95, np.clip(.1 + w1 * .8 + w2 * .55, 0, 1)); ed = sm(0, .38, c) * (1 - sm(.62, 1, c)); tail = np.clip(1 - s, 0, 1) ** .55; root = sm(0, .1, s)
        a = np.clip(wi * ed * tail * root * op * 2.9, 0, 1); side = (c if sd > .5 else 1 - c) + n[..., 0] * .35; k = np.clip(sm(.25, .58, side) + (w2 - w1) * .7, 0, 1)[..., None]
        col = ((NEAR + (FAR - NEAR) * np.clip(s * 2.2, 0, 1)[..., None]) * (1 - k) + EDGE * k) * (.85 + .45 * wi[..., None]) + (.12 * np.clip(w1 + w2 - .6, 0, 1) ** 3 * ed)[..., None]
        dim = (.72 + .28 * sm(-1, .6, z)); aa = a * .9; sh = np.clip(.8 * ed * tail * root * op * (1 - .7 * wi), 0, 1) * (1 - aa)
        o = np.clip(col * a[..., None] * dim[..., None] + SHADE * sh[..., None], 0, 1); al = np.maximum(aa + sh, o.max(-1))
        xi = np.round(X * SS).astype(int); yi = np.round(Y * SS).astype(int); ok = (xi >= 0) & (xi < W) & (yi >= 0) & (yi < H); ix = (yi * W + xi)[ok]; fr = sm(-.12, .12, z)[ok]
        for L, m in ((0, 1 - fr), (1, fr)):
            cnt = np.bincount(ix, minlength=W * H).reshape(H, W); px = np.stack([np.bincount(ix, (q[ok] * m), minlength=W * H).reshape(H, W) for q in (o[..., 0], o[..., 1], o[..., 2], al)], -1) / np.maximum(cnt, 1)[..., None]
            lay[L] = px + lay[L] * (1 - px[..., 3:4])
    return [l.reshape(CH, SS, CW, SS, 4).mean((1, 3)) for l in lay]
sheet = np.zeros((CH * 2 * -(-N // 8), CW * 8, 4)); half = -(-N // 8)
for f in range(N):
    for L, p in enumerate(frame(f / N)):
        y = (f // 8 + L * half) * CH; x = (f % 8) * CW; q = p.copy(); q[..., :3] = np.where(q[..., 3:4] > 1e-4, q[..., :3] / np.maximum(q[..., 3:4], 1e-4), 0); sheet[y:y + CH, x:x + CW] = q
im = Image.fromarray((np.clip(sheet, 0, 1) * 255 + .5).astype("uint8"), "RGBA"); im.save(OUT, quality=88, method=5); print(im.size)
