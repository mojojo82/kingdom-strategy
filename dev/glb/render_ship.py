"""Render a flat-coloured march model (the game's c/h/p/i/fc JSON, e.g. dev/glb/cargo_ship.py's cargo_<rarity>.json) to a transparent PNG with a
small numpy rasterizer - no Blender / three.js needed. v1979 (Harley, 2 Dec 2026): the Trade Route river and its cards use pictures of the SAME 3D
model as the world map: "using the same 3d model can you snapshot a high elevated view to use on the merchant screen. not completely top down".

  python3 dev/glb/render_ship.py MODEL.json OUT.png [--elev 62] [--yaw 0] [--px 512] [--ss 4] [--outline 2] [--tex TEXTURE.webp]

v1983: textured models too (glb_to_model.py / encode_textured.py files: p + uv per face corner, no i / fc) - pass --tex with the model's texture
(e.g. art/models/dragon_ship.webp); see-through texture pixels (alpha < 128, the cut-out sail holes) are skipped. Used for the Skins list picture
of the Ghost Galleon march ship (the Meshy dragon ship).

Camera: orthographic. --yaw 0 = the bow points UP the picture, seen from behind the stern; --elev = camera height in degrees (90 = straight down,
0 = level). --yaw turns the ship clockwise on screen (e.g. --yaw 235 --elev 28 = a 3/4 card view with the bow toward the lower left).
Light from the upper left, like the game's cast shadows (they fall up-left from art lit from the lower right? no - map art is lit from the upper
left for these flat models). The picture is cropped to the ship + a margin; --px is the long side."""
import sys, json, base64, math, argparse
import numpy as np
from PIL import Image, ImageFilter


def load(path):
    M = json.load(open(path))
    q = np.frombuffer(base64.b64decode(M["p"]), dtype=np.int16).reshape(-1, 3).astype(np.float64)
    P = q / 32767.0 * np.array(M["h"]) + np.array(M["c"])
    if "uv" in M:   # textured: 3 corners per face, own texture spot each
        I = np.arange(len(P)).reshape(-1, 3)
        UV = np.frombuffer(base64.b64decode(M["uv"]), dtype=np.uint16).reshape(-1, 2).astype(np.float64) / 65535.0
        return P, I, UV
    I = np.frombuffer(base64.b64decode(M["i"]), dtype=np.uint16).reshape(-1, 3)
    C = np.frombuffer(base64.b64decode(M["fc"]), dtype=np.uint8).reshape(-1, 3).astype(np.float64)
    return P, I, C


def render(P, I, C, elev=62.0, yaw=0.0, px=512, ss=4, outline=2, light=(-0.55, 0.75, 0.6), amb=0.58, dif=0.52, margin=0.06, tex=None, UV=None):
    e, y = math.radians(elev), math.radians(yaw)
    # model: bow at -x, y up, z across. Turn about y by yaw (clockwise on screen when seen from above)
    cy, sy = math.cos(y), math.sin(y)
    R = np.array([[cy, 0, -sy], [0, 1, 0], [sy, 0, cy]])
    W = P @ R.T
    f, up = np.array([-1.0, 0, 0]), np.array([0, 1.0, 0])          # yaw 0: the bow is "forward", away from the camera
    right = np.array([0, 0, -1.0])
    v = math.cos(e) * f - math.sin(e) * up                          # camera looks forward and down
    u = math.cos(e) * up + math.sin(e) * f                          # screen up
    sx_, sy_, dz = W @ right, W @ u, W @ v
    # light (screen-ish: from the upper left and toward the camera), in world space
    L = -light[0] * (-right) + light[1] * u - light[2] * v
    L = L / np.linalg.norm(L)
    x0, x1, y0, y1 = sx_.min(), sx_.max(), sy_.min(), sy_.max()
    span = max(x1 - x0, y1 - y0) * (1 + 2 * margin)
    scale = px * ss / span
    Wpx = int(round((x1 - x0) * scale + 2 * margin * span * scale)); Hpx = int(round((y1 - y0) * scale + 2 * margin * span * scale))
    ox, oy = margin * span * scale - x0 * scale, margin * span * scale + y1 * scale
    X = sx_ * scale + ox; Y = oy - sy_ * scale
    img = np.zeros((Hpx, Wpx, 3)); zb = np.full((Hpx, Wpx), np.inf); al = np.zeros((Hpx, Wpx))
    Pw = W; ylo, yhi = float(W[:, 1].min()), float(W[:, 1].max())
    for t, (a, b, c) in enumerate(I):
        n = np.cross(Pw[b] - Pw[a], Pw[c] - Pw[a]); nl = np.linalg.norm(n)
        if nl == 0: continue
        n /= nl
        if np.dot(n, v) > 0: n = -n                                 # flat faces: light the side that faces the camera
        k = amb + dif * max(0.0, float(np.dot(n, L)))
        hy = (float(Pw[[a, b, c], 1].mean()) - ylo) / max(1e-6, yhi - ylo)
        k *= 0.80 + 0.26 * hy                                        # v1979: lower parts a little darker (soft depth), tops a little brighter
        if n[1] > 0.9: k *= 1.04
        col = None if tex is not None else np.clip(C[t] * k, 0, 255)
        xa, ya, xb, yb, xc, yc = X[a], Y[a], X[b], Y[b], X[c], Y[c]
        minx, maxx = int(max(0, math.floor(min(xa, xb, xc)))), int(min(Wpx - 1, math.ceil(max(xa, xb, xc))))
        miny, maxy = int(max(0, math.floor(min(ya, yb, yc)))), int(min(Hpx - 1, math.ceil(max(ya, yb, yc))))
        if minx > maxx or miny > maxy: continue
        gx, gy = np.meshgrid(np.arange(minx, maxx + 1) + 0.5, np.arange(miny, maxy + 1) + 0.5)
        d = (yb - yc) * (xa - xc) + (xc - xb) * (ya - yc)
        if abs(d) < 1e-9: continue
        w0 = ((yb - yc) * (gx - xc) + (xc - xb) * (gy - yc)) / d
        w1 = ((yc - ya) * (gx - xc) + (xa - xc) * (gy - yc)) / d
        w2 = 1 - w0 - w1
        m = (w0 >= -1e-6) & (w1 >= -1e-6) & (w2 >= -1e-6)
        if not m.any(): continue
        z = w0 * dz[a] + w1 * dz[b] + w2 * dz[c]
        sub = zb[miny:maxy + 1, minx:maxx + 1]
        m &= z < sub
        if tex is not None:   # texture colour at each pixel (orthographic camera, so plain barycentric UVs are exact)
            th, tw = tex.shape[:2]
            uu = w0 * UV[a, 0] + w1 * UV[b, 0] + w2 * UV[c, 0]; vv = w0 * UV[a, 1] + w1 * UV[b, 1] + w2 * UV[c, 1]
            tx = np.clip((uu * tw).astype(int), 0, tw - 1); ty = np.clip((vv * th).astype(int), 0, th - 1)
            smp = tex[ty, tx]
            m &= smp[..., 3] >= 128   # cut-out sail holes
            col = np.clip(smp[..., :3] * k, 0, 255)[m]
        sub[m] = z[m]
        img[miny:maxy + 1, minx:maxx + 1][m] = col
        al[miny:maxy + 1, minx:maxx + 1][m] = 1
    rgba = np.dstack([img, al * 255]).astype(np.uint8)
    im = Image.fromarray(rgba, "RGBA")
    if outline:   # a soft dark rim around the silhouette, so the ship reads on busy water
        a = im.split()[3].filter(ImageFilter.MaxFilter(outline * ss * 2 + 1))
        rim = Image.new("RGBA", im.size, (28, 30, 36, 0)); rim.putalpha(a)
        rim.alpha_composite(im); im = rim
    im = im.resize((max(1, im.width // ss), max(1, im.height // ss)), Image.LANCZOS)
    return im


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("model"); ap.add_argument("out")
    ap.add_argument("--elev", type=float, default=62); ap.add_argument("--yaw", type=float, default=0)
    ap.add_argument("--px", type=int, default=512); ap.add_argument("--ss", type=int, default=4); ap.add_argument("--outline", type=int, default=2)
    ap.add_argument("--tex", default=None)
    A = ap.parse_args()
    P, I, C = load(A.model)
    if A.tex:
        tex = np.asarray(Image.open(A.tex).convert("RGBA")).astype(np.float64)
        im = render(P, I, None, A.elev, A.yaw, A.px, A.ss, A.outline, tex=tex, UV=C)
    else:
        im = render(P, I, C, A.elev, A.yaw, A.px, A.ss, A.outline)
    im.save(A.out); print(A.out, im.size)
