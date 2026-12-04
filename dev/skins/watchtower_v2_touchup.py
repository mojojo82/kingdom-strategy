# Watchtower v2 (Codex render): paint out the black streaks on the front corner (Harley, 5 Dec 2026:
# "just manually touch up the black streaks on the static image"). Only RGB changes, alpha untouched.
# usage: python3 dev/skins/watchtower_v2_touchup.py IN.png OUT.png
import cv2, numpy as np
from PIL import Image, ImageDraw
import sys
src=sys.argv[1]  # art/originals/skins/watchtower_v2/codex_v2_nolines.png
im=np.array(Image.open(src).convert('RGBA'))
X0,Y0,X1,Y1=900,1755,1110,1885
cr=im[Y0:Y1,X0:X1].copy(); rgb=cr[:,:,:3].astype(np.float32); a=cr[:,:,3]
H,W=a.shape; yy,xx=np.mgrid[0:H,0:W]; X=xx+X0; Y=yy+Y0
r,g,b=rgb[:,:,0],rgb[:,:,1],rgb[:,:,2]
poly=np.array([(919,1771),(1095,1769),(1097,1828),(1004,1876),(917,1832)])-np.array([X0,Y0])
blk=np.zeros((H,W),np.uint8); cv2.fillPoly(blk,[poly.astype(np.int32)],1)
blk=blk.astype(bool)&(a>0)
yel=(r>140)&(g>90)&(b<120)&(r-b>60)
# --- V edge lines from the lowest yellow pixel per column (robust)
def fit_edge(xs):
    pts=[]
    for x in xs:
        col=np.where(yel[:,x-X0]&blk[:,x-X0])[0]
        if len(col): pts.append((x,col.max()+Y0))
    pts=np.array(pts,float)
    for _ in range(3):
        p=np.polyfit(pts[:,0],pts[:,1],1); res=pts[:,1]-np.polyval(p,pts[:,0])
        keep=np.abs(res)<max(1.5,2*np.median(np.abs(res))); pts=pts[keep]
    return p
pl=fit_edge(range(938,1000)); pr=fit_edge(range(1012,1076))
xt=(pr[1]-pl[1])/(pl[0]-pr[0]); yt=np.polyval(pl,xt)
print('left edge slope %.3f right %.3f tip (%.1f,%.1f)'%(pl[0],pr[0],xt,yt))
edgeY=np.where(X<xt,np.polyval(pl,X),np.polyval(pr,X))
inV=(Y<=edgeY)&blk&(Y>1762)
grey=blk&~inV
lum=rgb.mean(2)
bad=(rgb.max(2)<50)
smooth=cv2.GaussianBlur(lum,(0,0),6)
spk=(X>978)&(X<1036)&(Y>1826)
bad|=spk&(lum<smooth-9)
bad|=(Y>edgeY)&(Y<edgeY+4)&(lum<smooth-15)
bad=cv2.dilate(bad.astype(np.uint8),np.ones((3,3),np.uint8),iterations=2).astype(bool)&blk&(Y>1774)
# keep the block's own outline rim (outer 3 px) untouched unless black
rim=blk&~cv2.erode(blk.astype(np.uint8),np.ones((7,7),np.uint8)).astype(bool)
bad&=~(rim&~((rgb.max(2)<50)|((rgb.max(2)<85)&(lum<smooth-20))))
def feats(Xa,Ya):
    x=(Xa-1004)/100.; y=(Ya-1820)/100.; d=np.abs(x)
    return np.stack([np.ones_like(x),x,y,x*x,x*y,y*y,d,d*d,d*y],-1)
def fill(region,label):
    clean=region&~bad&~rim
    F=feats(X[clean],Y[clean]); out=np.zeros((H,W,3),np.float32); sd=[]
    for c in range(3):
        coef,*_=np.linalg.lstsq(F,rgb[:,:,c][clean],rcond=None)
        pred=feats(X,Y)@coef; out[:,:,c]=pred; sd.append(np.std(rgb[:,:,c][clean]-pred[clean]))
    print(label,'clean px',int(clean.sum()),'resid sd',np.round(sd,1))
    return out,float(np.mean(sd))
G,gs=fill(grey&~yel,'grey')
Yl,ys=fill(inV&yel,'yellow')
rng=np.random.default_rng(3)
grain=cv2.GaussianBlur(rng.normal(0,1,(H,W)).astype(np.float32),(0,0),0.7)
grain/=grain.std()
newrgb=rgb.copy()
gb=bad&grey; yb=bad&inV&(Y>edgeY-8)
newrgb[gb]=(G+grain[:,:,None]*1.6)[gb]
newrgb[yb]=(Yl+grain[:,:,None]*1.6)[yb]
# soften the patch border 1px
m=(gb|yb).astype(np.float32); m=cv2.GaussianBlur(m,(0,0),0.6)
fin=rgb*(1-m[:,:,None])+newrgb*m[:,:,None]
fin[gb|yb]=newrgb[gb|yb]
out=cr.copy(); out[:,:,:3]=np.clip(fin,0,255).astype(np.uint8)
im2=im.copy(); im2[Y0:Y1,X0:X1]=out

print('patched px',int((gb|yb).sum()))

# last dark smudge on the bottom rim
im=im2; x0,y0,x1,y1=1015,1840,1075,1872
cr=im[y0:y1,x0:x1].copy(); rgb=cr[:,:,:3]; a=cr[:,:,3]
lum=rgb.astype(float).mean(2); sm=cv2.GaussianBlur(lum.astype(np.float32),(0,0),5)
bad=(a>60)&((lum<75)|(lum<sm-18)); bad=(cv2.dilate(bad.astype(np.uint8),np.ones((3,3),np.uint8))>0)&(a>60)
mask=(bad|(a<60)).astype(np.uint8)*255
out=cv2.cvtColor(cv2.inpaint(cv2.cvtColor(rgb,cv2.COLOR_RGB2BGR),mask,4,cv2.INPAINT_TELEA),cv2.COLOR_BGR2RGB)
cr[:,:,:3]=np.where(bad[:,:,None],out,rgb); im[y0:y1,x0:x1]=cr
Image.fromarray(im).save(sys.argv[2])
