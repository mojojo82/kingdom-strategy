from PIL import Image, ImageFilter, ImageDraw
import numpy as np, math, os, sys
S=3; bg=Image.open('map_bg.png').convert('RGB'); print(bg.size)
os.makedirs('out',exist_ok=True); cx,fy=215*S+20,(405.5+149)*S   # feet bottom
foot=(385*800/600, 502*800/600)
ox,oy=int(cx-foot[0]),int(fy-foot[1]-10)
FEET=[(350,540,54),(462,577,56)]
rng=[int(x) for x in sys.argv[1].split(',')] if len(sys.argv)>1 else range(156)
B=np.asarray(bg.crop((ox,oy,ox+800,oy+800))).astype(float)
for f in rng:
    a=np.asarray(Image.open(f'fr/{f:03d}.png').convert('RGBA')).astype(float); m=np.asarray(Image.open(f'mk/{f:03d}.png').convert('RGB')).astype(float)/255
    rgb=a[...,:3]; al=a[...,3]/255; low=m[...,0]*0; dep=low; band=low; g=rgb.mean(-1,keepdims=True); rgb=np.clip((g+(rgb-g)*1.12)*1.28+4,0,255)
    t=f/156*2*math.pi; yy,xx=np.mgrid[0:800,0:800]
    rip=.5+.5*np.sin(yy*.22+np.sin(xx*.06+2*t)*1.4-4*t)
    water=np.array([26,104,150]); tint=(.45+.5*dep)*low
    rgb=rgb*(1-tint[...,None])+ (water+12*rip[...,None])*tint[...,None]; al2=al*(1-low*(.25+.7*dep))
    # shadow on the water, up-left
    sh=Image.fromarray((al*255).astype('uint8')).resize((800,int(800*.62))); sc=Image.new('L',(800,800)); sc.paste(sh,(-46,int(foot[1]-10-(foot[1])*.62))); sc=sc.transform((800,800),Image.AFFINE,(1,-.30,.30*foot[1]-8,0,1,0)).filter(ImageFilter.GaussianBlur(5)); s_=np.asarray(sc)/255*.38
    o=B*(1-s_[...,None])
    # foam rings round each shin
    fo=Image.new('L',(800,800)); d=ImageDraw.Draw(fo)
    for (px,py,rx) in []:
        for k in range(2):
            p=((f/52+k/2)%1); r=rx*(1+.55*p); d.ellipse((px-r,py-r*.62,px+r,py+r*.62),outline=int(150*(1-p)),width=3)
        d.ellipse((px-rx,py-rx*.62,px+rx,py+rx*.62),outline=190,width=5)
    fo=np.asarray(fo.filter(ImageFilter.GaussianBlur(1.6)))/255*(.75+.25*rip); o=o*(1-fo[...,None]*.8)+235*fo[...,None]*.8
    o=o*(1-al2[...,None])+rgb*al2[...,None]
    b2=np.asarray(Image.fromarray((band*al*255).astype('uint8')).filter(ImageFilter.GaussianBlur(1.3)))/255*.75; o=o*(1-b2[...,None])+240*b2[...,None]
    im=bg.copy(); im.paste(Image.fromarray(o.clip(0,255).astype('uint8')),(ox,oy)); im.crop((105,760,1185,1960)).save(f'out/{f:03d}.png')
