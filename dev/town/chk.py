import sys
from PIL import Image
U='/mnt/user-data/uploads/outputs/'; names=sys.argv[2:]; v=sys.argv[1]
o=Image.new('RGB',(1950,650*len(names)),'#8C9B3E')
for r,n in enumerate(names):
    c=Image.open(f'/mnt/user-data/outputs/town/concepts/town-{n}-concept.png').convert('RGB').resize((650,650)); o.paste(c,(0,r*650))
    for k,s in enumerate(('lit-nolines','topdown')):
        i=Image.open(f'{U}town-{n}-{v}-{s}.png').convert('RGBA').resize((650,650),Image.LANCZOS); o.paste(i,(650*(k+1),r*650),i)
o.save('/tmp/wh/chk.jpg',quality=90)
