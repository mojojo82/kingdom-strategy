"""v2164 Shop > Gems art: cut the GPT sheet (magenta, 3 x 2) into the six packs and crop the header.  python3 dev/shop/cut_gems.py"""
import numpy as np, os
from PIL import Image
from scipy import ndimage as nd
R=os.path.join(os.path.dirname(os.path.abspath(__file__)),"../.."); O=R+"/art/originals/shop/gems/"; A=R+"/art/shop/"
a=np.asarray(Image.open(O+"sheet_gpt.webp").convert("RGB")).astype(float); r,g,b=a[...,0],a[...,1],a[...,2]
m=np.clip((np.minimum(r,b)-g)/255,0,1); purple=(r<205)            # magenta-ness; the chest's purple is far darker than the background
al=np.where(purple,1,1-np.clip((m-.12)/.62,0,1)); near=nd.binary_dilation(m>.8,iterations=5); al=np.where(near,1-np.clip((m-.08)/.7,0,1),np.where(purple,1,al)); al[m>.86]=0
rgb=a.copy(); e=near&(al>0); k=np.minimum(r,b)-g; f=np.clip(k,0,None)*e; rgb[...,0]-=f; rgb[...,2]-=f*.55   # no pink rim
im=Image.fromarray(np.dstack([rgb.clip(0,255),al*255]).astype("uint8"),"RGBA")
for n in range(6):
    X=[0,512,1000,1536] if n<3 else [0,435,917,1536]; c=im.crop((X[n%3],0 if n<3 else 470,X[n%3+1],470 if n<3 else 1024)); # the real gaps between the packs q=np.asarray(c)[...,3]>40; l,nn=nd.label(q); sz=nd.sum(q,l,range(1,nn+1)); keep=np.isin(l,[i+1 for i,s in enumerate(sz) if s>150]); z=np.asarray(c).copy(); z[~nd.binary_dilation(keep,iterations=2)]=0; c=Image.fromarray(z); bb=c.getbbox(); c=c.crop(bb); print(n+1,bb,c.size)
    c.save(O+"pack_%d.png"%(n+1)); c.thumbnail((556,466),Image.LANCZOS); cv=Image.new("RGBA",(560,470)); cv.alpha_composite(c,((560-c.width)//2,(470-c.height)//2 if n<3 else 470-c.height)); cv.resize((336,282),Image.LANCZOS).save(A+"gems_%d.webp"%(n+1),quality=90)
Image.open(O+"banner_gpt.webp").convert("RGB").crop((0,262,1536,892)).resize((1000,410),Image.LANCZOS).save(A+"gems_banner.webp",quality=86)
