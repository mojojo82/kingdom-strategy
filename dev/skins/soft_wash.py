"""Gently 'wash' a city-skin picture so it sits in the map like the Bonewake Dock and the Sentinels (Harley 1 Dec 2026: the two Titan candidates
looked darker / punchier than those and stood out from the ground). Lifts the darkest shadows a little and mixes in a touch of soft light haze;
transparency untouched.   python3 dev/skins/soft_wash.py IN OUT [haze=0.10] [gamma=0.92] [sat=0.95]"""
import sys, numpy as np, cv2
from PIL import Image
IN, OUT = sys.argv[1], sys.argv[2]
haze = float(sys.argv[3]) if len(sys.argv) > 3 else 0.10
gamma = float(sys.argv[4]) if len(sys.argv) > 4 else 0.92
sat = float(sys.argv[5]) if len(sys.argv) > 5 else 0.95
im = np.asarray(Image.open(IN).convert("RGBA")).astype(np.float32) / 255
rgb = np.clip(im[:, :, :3], 0, 1) ** gamma
grey = rgb @ np.array([0.299, 0.587, 0.114], np.float32)
rgb = grey[:, :, None] + (rgb - grey[:, :, None]) * sat
H = np.array([0.74, 0.74, 0.70], np.float32)  # soft warm-grey daylight haze
rgb = rgb * (1 - haze) + H * haze
out = np.dstack([np.clip(rgb, 0, 1), im[:, :, 3:]])
Image.fromarray((out * 255 + 0.5).astype(np.uint8), "RGBA").save(OUT, **({"quality": 92, "method": 6} if OUT.endswith(".webp") else {}))
