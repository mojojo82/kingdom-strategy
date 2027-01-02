"""The sounds the game uses outside battle (v2147): out/*.mp3 -> one line `var UI_SFX_SRC = {...};` in test/index.html (mono 80 kb/s, embedded like the other sounds; Unity's build_engine.sh takes them from there).
python3 dev/sound/synth.py && python3 dev/sound/build_ui_sfx.py"""
import os, re, base64, subprocess, json
H = os.path.dirname(os.path.abspath(__file__)); G = os.path.join(H, "../../test/index.html")
USE = {"hero": "hero_pick", "click": "click_soft", "wood": "click_wood", "popup": "popup", "coin": "coin", "coins": "coin_pile", "reward": "reward", "chest": "reward_c", "done": "reward_d", "up": "up", "stamp": "stamp", "levelA": "level_a", "levelB": "level_b", "whoosh": "whoosh", "shield": "shield", "alarm": "alarm", "kaijuBreath": "kaiju_breath", "kaijuStomp": "kaiju_stomp", "vs": "vs", "vsCut": "vs_cut", "defeat": "defeat", "treasure": "../../../sfx/treasure_chime"}  # treasure = Harley's own file (sfx/originals/treasure_chime_original.wav)
o = {}
for k, f in USE.items():
    t = f"/tmp/ui_{k}.mp3"; subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", f"{H}/out/{f}.mp3", "-ac", "1", "-b:a", "80k", "-map_metadata", "-1", "-id3v2_version", "0", t], check=True); o[k] = "data:audio/mpeg;base64," + base64.b64encode(open(t, "rb").read()).decode()
line = "var UI_SFX_SRC = " + json.dumps(o, separators=(",", ":")) + ";"; s = open(G, encoding="utf8").read(); n = len(re.findall(r"^var UI_SFX_SRC = .*$", s, re.M)); assert n == 1, n
open(G, "w", encoding="utf8").write(re.sub(r"^var UI_SFX_SRC = .*$", lambda m: line, s, flags=re.M)); print(len(line) // 1024, "KB,", len(o), "sounds")
subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", f"{H}/out/reward.mp3", "-b:a", "128k", H + "/../../sfx/reward_popup.mp3"], check=True)
