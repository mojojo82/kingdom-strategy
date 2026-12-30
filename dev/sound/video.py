"""All samples in one video: name on screen, each sound twice. python3 video.py OUT.mp4"""
import re, json, subprocess, sys, os, numpy as np
from PIL import Image, ImageDraw, ImageFont
D = json.loads(re.search(r"const D=(\[.*?\]),K=", open("index.html", encoding="utf8").read(), re.S).group(1)); SR = 44100; W, H = 720, 1280; F = lambda s, b=1: ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans%s.ttf" % ("-Bold" if b else ""), s)
os.makedirs("/tmp/sv", exist_ok=True); au = [np.zeros((int(.6 * SR), 2), np.float32)]; ls = []; t = 0
for i, d in enumerate(D):
    x = np.frombuffer(subprocess.run(["ffmpeg", "-loglevel", "error", "-i", f"out/{d['id']}.mp3", "-f", "f32le", "-ac", "2", "-ar", str(SR), "-"], capture_output=True, check=True).stdout, np.float32).reshape(-1, 2)
    gap = np.zeros((int(.7 * SR), 2), np.float32); seg = np.concatenate([gap, x, gap] + ([x, gap] if not d["loop"] else [x[: int(.01 * SR)] * 0])); au.append(seg); dur = len(seg) / SR + (.6 if i == 0 else 0)
    im = Image.new("RGB", (W, H), (23, 38, 79)); g = ImageDraw.Draw(im); g.text((W / 2, 300), d["group"], font=F(34), fill=(255, 217, 138), anchor="mm"); g.text((W / 2, 470), str(i + 1), font=F(170), fill=(35, 196, 221), anchor="mm")
    a, _, b = d["name"].partition(": "); g.text((W / 2, 660), a, font=F(60), fill="white", anchor="mm")
    if b: g.text((W / 2, 735), b, font=F(38), fill="white", anchor="mm")
    g.text((W / 2, 830), "For: " + d["note"], font=F(30, 0), fill=(201, 214, 245), anchor="mm"); g.rectangle((60, 1100, 660, 1112), fill=(15, 26, 58)); g.rectangle((60, 1100, 60 + 600 * (i + 1) / len(D), 1112), fill=(227, 164, 58)); g.text((W / 2, 1150), f"{i + 1} of {len(D)}", font=F(26, 0), fill=(201, 214, 245), anchor="mm")
    im.save(f"/tmp/sv/{i:02d}.png"); ls.append(f"file '/tmp/sv/{i:02d}.png'\nduration {dur:.4f}\n"); print(i + 1, d["name"], f"{int(t // 60)}:{int(t % 60):02d}"); t += dur
open("/tmp/sv/l.txt", "w").write("".join(ls) + f"file '/tmp/sv/{len(D) - 1:02d}.png'\n"); np.concatenate(au).tofile("/tmp/sv/a.f32")
subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-f", "concat", "-safe", "0", "-i", "/tmp/sv/l.txt", "-f", "f32le", "-ar", str(SR), "-ac", "2", "-i", "/tmp/sv/a.f32", "-vf", "fps=25", "-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", "22", "-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart", "-t", f"{t:.2f}", sys.argv[1]], check=True)
