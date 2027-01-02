from PIL import Image,ImageDraw,ImageFont
F=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',30)
L=[('O','Now'),('A','A: cocoa brown'),('B','B: navy blue'),('C','C: charcoal grey'),('D','D: deep purple')]
for t in ('hd_stats','hd_skills'):
  im=Image.new('RGB',(5*620+10,1320),'#555'); d=ImageDraw.Draw(im)
  for i,(n,l) in enumerate(L):
    a=Image.open(f'/tmp/scan/bg/{n}/{t}.png').convert('RGB'); a=a.resize((610,int(a.height*610/a.width))); im.paste(a,(10+i*620,60)); d.text((14+i*620,14),l,font=F,fill='white')
  im.save('/mnt/user-data/outputs/hero_card_colours_'+t[3:]+'.jpg',quality=91)
