"""Halo-6 stone golem march model (called Halo-7 until v2043) (Harley 4 Dec 2026: "this is a test to see what we can achieve with a larger model on worldmap", no triangle reduction).
Meshy GLB (3,158 triangles, 2048 px texture) -> art/models/golem_halo6.json + .webp: every triangle kept; positions int16 per face corner (feet at y 0, facing +z),
uv uint16 per corner, j = bone index per corner (uint8; whole triangles follow one bone - a rigid "stone chunks" rig), bones = name / parent / pivot.
Bones are found by growing 13 seed areas over the mesh surface (dev/models/golem_rig_segment.py); pivots = where two parts meet (tidied to be symmetric).
python3 dev/models/golem_export.py GLB OUT_DIR"""
import sys, os, json, struct, base64, io, numpy as np
from PIL import Image
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from golem_rig_segment import BONES, segment
F, O = sys.argv[1], sys.argv[2]
d = open(F, "rb").read(); L = struct.unpack("<I", d[12:16])[0]; J = json.loads(d[20:20 + L]); B = 20 + L + 8
def acc(i):
    a = J["accessors"][i]; bv = J["bufferViews"][a["bufferView"]]; off = B + bv.get("byteOffset", 0) + a.get("byteOffset", 0)
    n = {"SCALAR": 1, "VEC2": 2, "VEC3": 3}[a["type"]]; dt = {5126: np.float32, 5125: np.uint32, 5123: np.uint16}[a["componentType"]]
    return np.frombuffer(d, dtype=dt, count=a["count"] * n, offset=off).reshape(-1, n)
p = J["meshes"][0]["primitives"][0]
P = acc(p["attributes"]["POSITION"]).astype(np.float64); UV = acc(p["attributes"]["TEXCOORD_0"]).astype(np.float64); I = acc(p["indices"]).reshape(-1, 3).astype(np.int64)
lab = segment(P, I)
YAW = float(os.environ.get("YAW", "13"))  # v2038 (Harley 5 Dec: "bit of angle when he walks ... front of his body needs to stay straight"): Meshy's golem stands turned ~15 deg
# (left side forward: legs ~18, arms ~12, chest front ~9, whole-body widest axis 15). Turned back by YAW degrees round the up axis, pivots too, so he faces +z square.
_a = np.radians(YAW); _ca, _sa = np.cos(_a), np.sin(_a)
def _turn(x, z): return x * _ca - z * _sa, x * _sa + z * _ca
P[:, 0], P[:, 2] = _turn(P[:, 0].copy(), P[:, 2].copy())
ymin = P[:, 1].min(); P[:, 1] -= ymin
PARENT = {"hips": None, "torso": "hips", "head": "torso", "thighL": "hips", "shinL": "thighL", "footL": "shinL", "thighR": "hips", "shinR": "thighR", "footR": "shinR", "upperL": "torso", "foreL": "upperL", "upperR": "torso", "foreR": "upperR"}
PIV = {"hips": [0, -0.06, 0], "torso": [0.0, -0.035, 0.0], "head": [0.0, 0.248, 0.05], "thighL": [-0.10, -0.12, 0.025], "shinL": [-0.148, -0.218, 0.052], "footL": [-0.166, -0.34, 0.053],
       "thighR": [0.10, -0.12, -0.042], "shinR": [0.148, -0.218, -0.056], "footR": [0.166, -0.34, -0.058], "upperL": [-0.20, 0.17, 0.034], "foreL": [-0.30, 0.075, 0.045], "upperR": [0.20, 0.17, -0.062], "foreR": [0.30, 0.075, -0.121]}
corner = P[I].reshape(-1, 3); uvc = UV[I].reshape(-1, 2); jc = np.repeat(lab, 3).astype(np.uint8)
lo, hi = corner.min(0), corner.max(0); c = (lo + hi) / 2; h = (hi - lo) / 2
q = np.round((corner - c) / h * 32767).astype(np.int16); uq = np.round(np.clip(uvc, 0, 1) * 65535).astype(np.uint16)
bones = [{"n": b, "p": BONES.index(PARENT[b]) if PARENT[b] else -1, "v": [round(float(_turn(PIV[b][0], PIV[b][2])[0]), 4), round(PIV[b][1] - ymin, 4), round(float(_turn(PIV[b][0], PIV[b][2])[1]), 4)]} for b in BONES]
os.makedirs(O, exist_ok=True)
json.dump({"c": c.round(5).tolist(), "h": h.round(5).tolist(), "p": base64.b64encode(q.tobytes()).decode(), "uv": base64.b64encode(uq.tobytes()).decode(), "j": base64.b64encode(jc.tobytes()).decode(),
           "n": int(len(I)), "H": round(float(hi[1] - lo[1]), 4), "bones": bones}, open(os.path.join(O, "golem_halo6.json"), "w"))
im = J["images"][0]; bv = J["bufferViews"][im["bufferView"]]; o = B + bv.get("byteOffset", 0)
Image.open(io.BytesIO(d[o:o + bv["byteLength"]])).convert("RGB").save(os.path.join(O, "golem_halo6.webp"), "WEBP", quality=90)
print("triangles", len(I), "json", os.path.getsize(os.path.join(O, "golem_halo6.json")), "webp", os.path.getsize(os.path.join(O, "golem_halo6.webp")))
