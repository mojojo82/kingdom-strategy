from PIL import Image,ImageDraw,ImageFont
import sys
F=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',30)
L=[('O','Now'),('R1','1: navy'),('R2','2: brown + cream'),('R3','3: all brown')]
for t in ('hd_stats','hd_skills'):
  im=Image.new('RGB',(4*720+10,1510),'#555'); d=ImageDraw.Draw(im)
  for i,(n,l) in enumerate(L):
    a=Image.open(f'/tmp/scan/bg/{n}/{t}.png').convert('RGB'); a=a.resize((710,int(a.height*710/a.width))); im.paste(a,(10+i*720,58)); d.text((14+i*720,13),l,font=F,fill='white')
  im.save('/mnt/user-data/outputs/hero_card_restyle_'+t[3:]+'.jpg',quality=91)
