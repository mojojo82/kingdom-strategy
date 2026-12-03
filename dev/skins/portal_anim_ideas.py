# Frost Gate V portal - animation ideas mockup (Harley 3 Dec 2026: "Can you mockup some animation ideas for the portal part on the gate").
# Four code-drawn ideas on the real in-game picture (953 px = full map zoom on a 3x phone), each a seamless 3 s loop, in a 2x2 grid video.
#   python3 dev/skins/portal_anim_ideas.py OUT_DIR [PICTURE.webp]       (env ZOOMS="1.2,0.9": the whole gate at those map zooms instead)
import sys, os, math, subprocess, numpy as np
from PIL import Image, ImageDraw, ImageFont
from scipy import ndimage
OUT = sys.argv[1] if not os.environ.get("PORTAL_IDEAS_LIB") else None
if OUT: os.makedirs(OUT, exist_ok=True)
SRC = sys.argv[2] if len(sys.argv) > 2 and not os.environ.get("PORTAL_IDEAS_LIB") else os.environ.get("PORTAL_SRC") or os.path.join(os.path.dirname(__file__), "../../test/assets/city-skins-frostgate5-53104d32.webp")
K = float(os.environ.get("PORTAL_K", "1"))   # the picture's size vs the 953 px one everything below was traced on (Frost Gate IV: 1059 / 953)
P = np.asarray(Image.open(SRC).convert("RGBA")).astype(np.float32) / 255
H, W = P.shape[:2]
FPS, T = 24, 3.0; NF = int(FPS * T)
# portal opening (picture px), traced on the 953 px picture: arch under the keystone gem, slanted bottom (the portal faces front-left)
poly = [(352, 300), (358, 272), (368, 254), (380, 242), (392, 238), (408, 233), (422, 236), (432, 246), (436, 262), (436, 392), (430, 398), (356, 458), (349, 452), (348, 322)]
poly = [(x * K, y * K) for x, y in poly]
mi = Image.new("L", (W, H), 0); ImageDraw.Draw(mi).polygon(poly, fill=255)
M = ndimage.gaussian_filter(np.asarray(mi).astype(np.float32) / 255, 1.0 * K)
yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
CX, CY = 394.0 * K, 345.0 * K
u = (xx - CX) / (42.0 * K); v = ((yy - CY) + 0.81 * (xx - CX)) / (95.0 * K)          # the portal's own plane (circles there = slanted ellipses on screen)
R = np.sqrt(u * u + v * v); TH = np.arctan2(v, u)
rgb0, A = P[..., :3], P[..., 3]
lum0 = rgb0 @ np.array([0.2126, 0.7152, 0.0722], np.float32)
def screen(b, add): return 1 - (1 - b) * (1 - np.clip(add, 0, 1))
def tile_noise(n, scale, seed):                                            # periodic smooth noise (wraps at n)
    rng = np.random.default_rng(seed); f = np.fft.fftfreq(n)[:, None] ** 2 + np.fft.fftfreq(n)[None, :] ** 2
    z = np.fft.ifft2(np.fft.fft2(rng.standard_normal((n, n))) * np.exp(-f * (n / scale) ** 2 * 4)).real
    return (z - z.mean()) / z.std()
N1, N2, N3 = tile_noise(256, 18, 1), tile_noise(256, 18, 2), tile_noise(256, 10, 3)
def scroll(N, dx, dy):                                                     # sample periodic noise at (xx+dx, yy+dy)
    n = N.shape[0]; return N[((yy + dy).astype(int)) % n, ((xx + dx).astype(int)) % n]
def warp(img, dx, dy):
    out = np.empty_like(img)
    for c in range(img.shape[2]): out[..., c] = ndimage.map_coordinates(img[..., c], [yy + dy, xx + dx], order=1, mode="nearest")
    return out
ICE = np.array([0.62, 0.90, 1.0], np.float32); WHITE = np.array([0.92, 0.98, 1.0], np.float32)
# idea 1 - vortex: three spiral arms turning slowly + a breathing core
def swirl(t):
    ph = 2 * math.pi * t / T
    s = np.cos(3 * TH + 9 * R - ph)
    arms = np.clip(s, 0, 1) ** 2.5 * np.clip(1 - R, 0, 1) ** 1.0
    core = np.clip(1 - R * 1.6, 0, 1) ** 2 * (0.55 + 0.25 * math.sin(2 * ph))
    rgb = rgb0 * (1 - M[..., None] * 0.18 * (1 - np.clip(s, 0, 1)[..., None]))
    rgb = screen(rgb, (M * (arms * 0.75))[..., None] * ICE + (M * core)[..., None] * WHITE)
    return rgb, A
# idea 2 - ripples: a ring rolls out from the centre every second, bending the portal's own picture as it passes
def ripple(t):
    rgb, ring, disp = rgb0, np.zeros_like(R), np.zeros_like(R)
    for k in range(3):
        rho = ((t / T * 3 + k) % 3) / 3 * 1.25
        d = R - rho; g = np.exp(-(d / 0.09) ** 2) * max(0.0, 1 - rho / 1.25)
        ring += g; disp += -d / 0.09 * g
    du = np.where(R > 1e-3, u / np.maximum(R, 1e-3), 0); dv = np.where(R > 1e-3, v / np.maximum(R, 1e-3), 0)
    dx = disp * du * 3.2 * M; dy = disp * (dv - 0.81 * du) * 3.2 * M          # push along the plane's radial direction
    rgb = warp(rgb0, dx, dy) * M[..., None] + rgb0 * (1 - M[..., None])
    rgb = screen(rgb, (M * ring * 0.95)[..., None] * ICE)
    return rgb, A
# idea 3 - liquid surface: the portal's own picture flows like water, the light breathes and spills onto the floor in front
HALO = ndimage.gaussian_filter(ndimage.shift(np.asarray(mi).astype(np.float32) / 255, (10, -6)), 9) * (1 - M)
def liquid(t):
    ph = 2 * math.pi * t / T; sp = 256 / NF
    fi = t * FPS
    dx = (scroll(N1, 0, -fi * sp) * 2.4) * M; dy = (scroll(N2, fi * sp, 0) * 2.4) * M
    rgb = warp(rgb0, dx, dy) * M[..., None] + rgb0 * (1 - M[..., None])
    pulse = 0.5 + 0.5 * math.sin(ph)
    rgb = rgb * (1 + M[..., None] * 0.22 * pulse)
    glow = (HALO * (0.35 + 0.35 * pulse) * A)[..., None] * np.array([0.35, 0.65, 1.0], np.float32)
    return screen(np.clip(rgb, 0, 1), glow), A
# idea 4 - crackle + frost motes: the lightning veins flare in moving patches with two quick flashes per loop; ice sparks drift out
VEIN = np.clip((lum0 - ndimage.gaussian_filter(lum0, 3)) * 6, 0, 1) * M
rng = np.random.default_rng(7); NP = 34
pts = [(rng.uniform(0, 1), rng.uniform(-0.8, 0.8), rng.uniform(-0.9, 0.6), rng.uniform(0.7, 1.3), rng.uniform(2.4, 4.2)) for _ in range(NP)]
def crackle(t):
    fi = t * FPS; sp = 256 / NF
    patch = np.clip(scroll(N3, fi * sp, fi * sp * 0.5) * 0.9 + 0.2, 0, 1)
    flash = sum(math.exp(-((t - c) % T) * 9) for c in (0.55, 2.05))
    rgb = screen(rgb0, (VEIN * (patch * 0.9 + flash * 1.2))[..., None] * WHITE)
    add = np.zeros_like(R)
    for off, pu, pv, spd, size in pts:
        a = (t / T + off) % 1.0                                             # life 0..1, wraps -> seamless
        x0 = CX + pu * 42; y0 = CY + pv * 95 - 0.81 * pu * 42
        x = x0 - 22 * a * spd; y = y0 - 70 * a * spd + 16 * a * a          # drift out (towards the viewer, down-left) and up
        fade = math.sin(math.pi * a) * (0.6 + 0.4 * math.sin(2 * math.pi * (a * 3 + off)))
        add += fade * np.exp(-(((xx - x) ** 2 + (yy - y) ** 2) / (size ** 2)))
    rgb = screen(rgb, np.clip(add, 0, 1)[..., None] * ICE)
    return rgb, np.maximum(A, np.clip(add, 0, 1))
IDEAS = [("1  Vortex", swirl), ("2  Ripples", ripple), ("3  Liquid + glow", liquid), ("4  Crackle + frost sparks", crackle)]
if os.environ.get("PORTAL_IDEAS_LIB"): raise SystemExit  # imported for its effects only (portal_flipbooks.py)
grass = np.ones((H, W, 3), np.float32) * np.array([140, 155, 62], np.float32) / 255
grass *= (1 + 0.04 * ndimage.gaussian_filter(np.random.default_rng(5).standard_normal((H, W)), 6)[..., None] * 8)
font = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf", 26)
GAP, TOP = 12, 44
ZOOMS = [float(z) for z in os.environ.get("ZOOMS", "").split(",") if z]   # MAP zoom levels (full zoom = 2.5 = the picture 1:1)
if not ZOOMS:
    # close-up: crop around the gate at real size (full zoom), 2x2 grid
    CROP = (190, 100, 690, 560); PW, PH = CROP[2] - CROP[0], CROP[3] - CROP[1]
    for f in range(NF):
        t = f / FPS
        sheet = Image.new("RGB", (PW * 2 + GAP, (PH + TOP) * 2 + GAP), (20, 24, 38)); d = ImageDraw.Draw(sheet)
        for i, (name, fn) in enumerate(IDEAS):
            rgb, a = fn(t)
            img = rgb * a[..., None] + grass * (1 - a[..., None])
            tile = Image.fromarray((np.clip(img, 0, 1) * 255 + 0.5).astype(np.uint8)).crop(CROP)
            X = (i % 2) * (PW + GAP); Y = (i // 2) * (PH + TOP + GAP)
            sheet.paste(tile, (X, Y + TOP)); d.text((X + 14, Y + 8), name, fill=(240, 201, 95), font=font)
        sheet.save(os.path.join(OUT, "f%03d.png" % f))
    name_out = "frostgate_portal_ideas.mp4"
else:
    # zoomed out: the whole gate at each map zoom (columns), one row per idea; 1290 px wide = a 3x phone's width, so seen full-width on
    # the phone everything is the size it is in the game
    SW = 1290; CW = (SW - GAP * (len(ZOOMS) - 1)) // len(ZOOMS)
    sizes = [max(8, round(W * z / 2.5)) for z in ZOOMS]; RH = round(H * max(ZOOMS) / 2.5) + 30
    for f in range(NF):
        t = f / FPS
        sheet = Image.new("RGB", (SW, (RH + TOP) * len(IDEAS) + GAP * (len(IDEAS) - 1)), (20, 24, 38)); d = ImageDraw.Draw(sheet)
        for i, (name, fn) in enumerate(IDEAS):
            rgb, a = fn(t)
            img = Image.fromarray((np.clip(rgb * a[..., None] + grass * (1 - a[..., None]), 0, 1) * 255 + 0.5).astype(np.uint8))
            Y = i * (RH + TOP + GAP)
            for j, z in enumerate(ZOOMS):
                X = j * (CW + GAP); cell = Image.new("RGB", (CW, RH), (140, 155, 62))
                sw = sizes[j]; sh = round(H * sw / W); cell.paste(img.resize((sw, sh), Image.LANCZOS), ((CW - sw) // 2, RH - sh - 12))
                sheet.paste(cell, (X, Y + TOP)); d.text((X + 14, Y + 8), name + ("   (map zoom %.1f)" % z if i == 0 else ""), fill=(240, 201, 95), font=font)
        sheet.save(os.path.join(OUT, "f%03d.png" % f))
    name_out = "frostgate_portal_ideas_zoomed_out.mp4"
print("frames", NF, "size", sheet.size)
mp4 = os.path.join(OUT, name_out)
subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-stream_loop", "3", "-framerate", str(FPS), "-i", os.path.join(OUT, "f%03d.png"),
                "-c:v", "libx264", "-preset", "veryfast", "-crf", "20", "-pix_fmt", "yuv420p", "-movflags", "+faststart", mp4], check=True)
print(mp4)
