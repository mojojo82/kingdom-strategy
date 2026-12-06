"""Small textured .glb (already low-poly, e.g. a Meshy 'smart topology' map monster) -> game model files, no decimation or baking:
art/models/<name>.json { c, h, p (int16 xyz per face corner, b64), uv (uint16 per corner, b64), n, pivot } + <name>.webp (texture, TEX px).
python3 dev/glb/glb_to_model.py IN.glb NAME [TEX=512] [--npz OUT.npz] [--ship]   (the npz is for dev/glb/prev_tex.py / prev_tex.js previews;
--ship = a march ship: no "pivot", so the game lines the hull up with the route and centres the keel - bow must point to -x like galleon_tx)
Harley 1 Dec 2026: the Ironclaw Lobster as a ~1.5k-triangle Meshy model for the 3D map monster test; the Meshy dragon pirate ship (2,750 tris, 2K) as a march ship.
Note "n" = triangles."""
import sys, os, json, base64, numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from load import load
from PIL import Image
IN, NAME = sys.argv[1], sys.argv[2]; TEX = int(sys.argv[3]) if len(sys.argv) > 3 and sys.argv[3].isdigit() else 512
J, P, N, UV, I, mat, imgs = load(IN)
pos = P[I].reshape(-1, 3); uv = UV[I].reshape(-1, 2).astype(np.float64)
lo, hi = pos.min(0), pos.max(0); c = (lo + hi) / 2; h = (hi - lo) / 2
O = os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../art/models/"); os.makedirs(O, exist_ok=True)
q = np.round((pos - c) / h * 32767).astype(np.int16); uvq = np.round(np.clip(uv, 0, 1) * 65535).astype(np.uint16)
json.dump({"c": c.round(5).tolist(), "h": h.round(5).tolist(), "p": base64.b64encode(q.tobytes()).decode(), "uv": base64.b64encode(uvq.tobytes()).decode(), "n": int(len(pos) // 3), **({} if "--ship" in sys.argv else {"pivot": True})}, open(O + NAME + ".json", "w"))
# v2053: use the material's base-colour picture (Meshy's alien spire GLB lists its normal map FIRST - images[0] would be the bump map)
_bc = (mat.get("pbrMetallicRoughness") or {}).get("baseColorTexture")
_src = J["textures"][_bc["index"]].get("source", 0) if _bc and J.get("textures") else 0
imgs[_src].convert("RGB").resize((TEX, TEX), Image.LANCZOS).save(O + NAME + ".webp", "WEBP", quality=88)
if "--npz" in sys.argv: np.savez(sys.argv[sys.argv.index("--npz") + 1], pos=pos.astype(np.float32), uv=uv.astype(np.float32))
print(NAME, "triangles", len(pos) // 3, "c", c.round(3), "h", h.round(3), "json KB", os.path.getsize(O + NAME + ".json") // 1024, "webp KB", os.path.getsize(O + NAME + ".webp") // 1024)
