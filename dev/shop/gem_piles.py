"""v2163 Shop > Gems: six pictures built from our own gem icon and open chests (no new painting). python3 dev/shop/gem_piles.py  -> art/originals/shop/gems_N.png + art/shop/gems_N.webp"""
from PIL import Image, ImageEnhance, ImageFilter
import os
R=os.path.join(os.path.dirname(__file__),"../..")
G=Image.open(R+"/art/originals/items/ks/cut/gems.png").convert("RGBA"); G=G.crop(G.getbbox())
def chest(n):
    c=Image.open(R+"/art/events/chest_open_%d.webp"%n).convert("RGBA"); return c.crop(c.getbbox())
W,H=840,600
def gem(cv,x,y,w,a=0,b=1.0):
    g=G.resize((int(w),int(w*G.height/G.width)),Image.LANCZOS)
    if b!=1: al=g.getchannel("A"); g=ImageEnhance.Brightness(g.convert("RGB")).enhance(b).convert("RGBA"); g.putalpha(al)
    g=g.rotate(a,expand=True,resample=Image.BICUBIC); cv.alpha_composite(g,(int(x-g.width/2),int(y-g.height/2)))
def put(cv,im,cx,by,w,fill=0,rim=.5): # an open chest, gems inside it, then the chest's front again so they sit IN it
    im=im.resize((int(w),int(w*im.height/im.width)),Image.LANCZOS); x,y=int(cx-w/2),int(by-im.height); cv.alpha_composite(im,(x,y)); r=int(im.height*rim)
    if fill:
        for dx,dy,k,a,b in [(-.2,-.13,.27,16,.8),(.17,-.14,.27,-16,.82),(-.02,-.2,.29,0,.86),(-.26,-.02,.27,14,.9),(.22,-.03,.27,-14,.9),(-.02,-.05,.34,0,1)]: gem(cv,cx+dx*w,y+r+dy*w,k*w,a,b)
        cv.alpha_composite(im.crop((0,r,im.width,im.height)),(x,y+r))
S={1:[(350,300,250,14,.93),(500,350,200,-14,1)],
2:[(300,320,215,18,.9),(535,310,215,-16,.92),(420,365,270,0,1)],
3:[(420,300,200,0,.8),(320,235,175,10,.8),(500,220,180,-12,.82),(220,350,185,24,.9),(615,350,185,-22,.9),(340,400,215,8,.96),(500,405,220,-8,1)],
4:[(415,150,190,0,.76),(310,235,200,14,.8),(525,235,205,-14,.82),(235,335,205,24,.86),(420,300,220,4,.88),(605,335,205,-22,.88),(165,440,185,30,.92),(675,440,185,-30,.92),(300,430,235,10,.96),(545,435,235,-10,.96),(420,465,245,0,1)]}
def side(cv,n):
    P=[(120,470,170,28,.9),(725,470,170,-28,.9),(230,515,160,10,1),(610,515,165,-10,1)]
    if n==6: P=[(120,430,140,30,.84),(720,430,140,-30,.84),(125,515,160,22,.94),(715,515,160,-22,.94),(240,530,150,8,1),(600,530,150,-8,1)]
    for p in P: gem(cv,*p)
for n in range(1,7):
    cv=Image.new("RGBA",(W,H))
    if n<=4:
        for p in S[n]: gem(cv,*p)
    else:
        put(cv,chest(2 if n==5 else 3),420,545 if n==5 else 560,470 if n==5 else 540,1,.6); side(cv,n)
    cv.save(R+"/art/originals/shop/gems_%d.png"%n); cv.resize((336,240),Image.LANCZOS).save(R+"/art/shop/gems_%d.webp"%n,quality=88)
b=Image.new("RGBA",(900,520))
for p in [(520,110,150,10,.72),(700,90,170,-14,.74),(840,170,170,20,.78),(430,240,170,-18,.8),(600,220,200,8,.84),(770,270,210,-8,.88),(330,390,170,24,.88),(500,370,230,-6,.94),(680,410,260,6,1),(860,420,200,-24,.94)]: gem(b,*p)
b.save(R+"/art/originals/shop/gems_banner.png"); b.resize((450,260),Image.LANCZOS).save(R+"/art/shop/gems_banner.webp",quality=88)
