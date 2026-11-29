import sys,json,numpy as np
from PIL import Image
src,out=sys.argv[1],sys.argv[2]
im=Image.open(src).convert('RGBA');a=np.array(im)[:,:,3]
ys,xs=np.where(a>10);im=im.crop((xs.min(),ys.min(),xs.max()+1,ys.max()+1))
a=np.array(im)[:,:,3].astype(float);H,W=a.shape
# foot = centroid of the bottom 8% of the picture (ground patch / roots)
b=int(H*0.92);sub=a[b:];yy,xx=np.mgrid[b:H,0:W];
fx=(xx*sub).sum()/sub.sum()/W
# trunk base: lowest row band, use y at 96% of height minus small
fy=((yy*sub).sum()/sub.sum())/H
im.thumbnail((400,800));im.save(out)
print(json.dumps({"fx":round(fx,4),"fy":round(fy,4),"aspect":round(H/W,4)}))
