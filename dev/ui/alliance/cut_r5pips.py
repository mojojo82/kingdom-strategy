# v2020: key the ChatGPT R5 pip ideas sheet (magenta) and cut it into the 9 badges, in reading order.
# python3 dev/ui/alliance/cut_r5pips.py art/originals/ui/r5pip/r5pip_ideas_gpt_v1.webp OUT_DIR
import sys, os, numpy as np
from PIL import Image
from scipy import ndimage
sys.path.insert(0, '/home/claude/kingdom-strategy/dev/levels')
from build_graveyard import key
src, out = sys.argv[1], sys.argv[2]; os.makedirs(out, exist_ok=True)
im = key(Image.open(src).convert('RGB')); a = np.asarray(im.getchannel('A')) > 40
lab, n = ndimage.label(ndimage.binary_dilation(a, iterations=6))
boxes = [s for s in ndimage.find_objects(lab) if (s[0].stop - s[0].start) * (s[1].stop - s[1].start) > 4000]
boxes.sort(key=lambda s: (int((s[0].start + s[0].stop) / 2 // 418), (s[1].start + s[1].stop) / 2))
for i, s in enumerate(boxes):
    c = im.crop((s[1].start, s[0].start, s[1].stop, s[0].stop)); bb = c.getchannel('A').point(lambda v: 255 if v > 20 else 0).getbbox(); c = c.crop(bb)
    c.save(os.path.join(out, 'pip%d.png' % (i + 1))); print(i + 1, c.size)
