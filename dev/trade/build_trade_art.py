"""v1979 Trade Route art from the trade ship 3D model (dev/glb/cargo_ship.py) + the ChatGPT river (art/originals/trade/river_gpt_v1.webp).
  python3 dev/trade/build_trade_art.py
writes: art/originals/trade/ship_river_<rarity>.png (big), ship_card_<rarity>.png (big) - originals
        art/trade/ship_r_<c|r|e|l>.webp (river sprite, bow up, high camera), art/trade/ship_card_<c|r|e|l>.webp (3/4 card view), art/trade/river.webp
        dev/trade/cargo_models.json (the 4 models for CARGO3D_MODELS in test/index.html)"""
import os, sys, json, subprocess
ROOT = os.path.join(os.path.dirname(__file__), "../.."); os.chdir(ROOT)
sys.path.insert(0, "dev/glb")
import cargo_ship as CS, render_ship as RS
from PIL import Image
os.makedirs("art/trade", exist_ok=True); os.makedirs("art/originals/trade", exist_ok=True)
K = {"common": "c", "rare": "r", "epic": "e", "legendary": "l"}
models = {}
for name, col in CS.RARITY.items():
    M, nv, nt = CS.encode(CS.build(col), False); models[K[name]] = M
    tmp = "/tmp/_cargo_%s.json" % name; json.dump(M, open(tmp, "w"))
    P, I, C = RS.load(tmp)
    big = RS.render(P, I, C, elev=56, yaw=0, px=600, ss=4, outline=1); big.save("art/originals/trade/ship_river_%s.png" % name)
    big.resize((round(big.width * 300 / big.height), 300), Image.LANCZOS).save("art/trade/ship_r_%s.webp" % K[name], quality=90, method=6)
    card = RS.render(P, I, C, elev=26, yaw=235, px=1200, ss=3, outline=2); card.save("art/originals/trade/ship_card_%s.png" % name)
    card.resize((600, round(card.height * 600 / card.width)), Image.LANCZOS).save("art/trade/ship_card_%s.webp" % K[name], quality=90, method=6)
    print(name, nt, "triangles", big.size, card.size)
json.dump(models, open("dev/trade/cargo_models.json", "w"), separators=(",", ":"))
subprocess.run([sys.executable, "dev/trade/make_river_tile.py", "art/originals/trade/river_gpt_v1.webp", "art/trade/river.webp", "160", "1024"], check=True)
