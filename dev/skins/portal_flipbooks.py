# Build the 4 Frost Gate V portal ideas as in-game style flip-books (like the Royal Castle II flags, v1933): N frames of only the area that changes,
# side by side in one strip, played with a CSS steps() translate. Prints each one's size + memory.  python3 dev/skins/portal_flipbooks.py OUT_DIR [FPS=12]
import sys, os, json, importlib.util, numpy as np
from PIL import Image
OUT = sys.argv[1]; os.makedirs(OUT, exist_ok=True); FPS = int(sys.argv[2]) if len(sys.argv) > 2 else 12
os.environ["PORTAL_IDEAS_LIB"] = "1"
spec = importlib.util.spec_from_file_location("pi", os.path.join(os.path.dirname(__file__), "portal_anim_ideas.py")); pi = importlib.util.module_from_spec(spec)
try: spec.loader.exec_module(pi)
except SystemExit: pass
NF = int(pi.T * FPS); info = {}
for key, (name, fn) in zip(["vortex", "ripples", "liquid", "crackle"], pi.IDEAS):
    frames = []
    for f in range(NF):
        rgb, a = fn(f / FPS); frames.append(np.dstack([np.clip(rgb, 0, 1), np.clip(a, 0, 1)]))
    base = np.dstack([pi.rgb0, pi.A])
    diff = np.zeros(pi.A.shape, bool)
    for fr in frames: diff |= (np.abs(fr - base).max(axis=2) > 2 / 255)
    ys, xs = np.where(diff); x0, x1, y0, y1 = xs.min() - 1, xs.max() + 2, ys.min() - 1, ys.max() + 2
    w, h = x1 - x0, y1 - y0
    strip = np.zeros((h, w * NF, 4), np.float32)
    for i, fr in enumerate(frames): strip[:, i * w:(i + 1) * w] = fr[y0:y1, x0:x1]
    im = Image.fromarray((strip * 255 + 0.5).astype(np.uint8), "RGBA"); p = os.path.join(OUT, "portal-%s.webp" % key); im.save(p, quality=88, method=6)
    info[key] = { "x": int(x0), "y": int(y0), "w": int(w), "h": int(h), "n": NF, "dur": pi.T, "file": os.path.basename(p), "kb": round(os.path.getsize(p) / 1024), "decodedMB": round(w * NF * h * 4 / 1e6, 2) }
    print(key, info[key])
json.dump({ "pic": [pi.W, pi.H], "ideas": info }, open(os.path.join(OUT, "portal-flipbooks.json"), "w"), indent=1)
