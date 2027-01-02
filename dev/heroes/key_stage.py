import cv2,numpy as np,glob
B='/home/claude/kingdom-strategy/art/originals/heroes/'
def crop(o):
  a=o[...,3]; n,l,st,_=cv2.connectedComponentsWithStats((a>20).astype('uint8'))
  for i in range(1,n):
    if st[i,4]<120: a[l==i]=0
  ys,xs=np.where(a>30); return o[ys.min():ys.max()+1,xs.min():xs.max()+1]
def grey(src,out,tol=3,sat=34,lo=135,sd=7,mn=260):
  a=cv2.imread(src); h,w=a.shape[:2]; m=np.zeros((h+2,w+2),np.uint8); im=cv2.GaussianBlur(a,(3,3),0)
  for x,y in [(x,y) for x in range(0,w,8) for y in (0,h-1)]+[(x,y) for y in range(0,h,8) for x in (0,w-1)]:
    if not m[y+1,x+1]: cv2.floodFill(im.copy(),m,(x,y),0,(tol,)*3,(tol,)*3,4|(255<<8)|cv2.FLOODFILL_MASK_ONLY)
  bg=m[1:-1,1:-1]>0
  # enclosed pockets: same colour as the background around that height
  ref=np.array([np.median(im[y][bg[y]],axis=0) if bg[y].sum()>20 else [np.nan]*3 for y in range(h)]); 
  for c in range(3):
    v=ref[:,c]; ok=~np.isnan(v); ref[:,c]=np.interp(np.arange(h),np.arange(h)[ok],v[ok])
  c=(np.abs(im.astype(float)-ref[:,None]).max(-1)<14)&~bg; c=cv2.morphologyEx(c.astype('uint8'),cv2.MORPH_OPEN,np.ones((5,5),np.uint8)); k,l,st,_=cv2.connectedComponentsWithStats(c)
  P=[]
  for i in range(1,k):
    if st[i,4]>mn:
      s=im[l==i].astype(float).std(0).max()
      if s<sd: P.append([int(v) for v in st[i]]+[round(float(s),1)]); bg|=cv2.dilate((l==i).astype('uint8'),np.ones((7,7),np.uint8))>0
  al=np.where(bg,0,255).astype('uint8'); al=cv2.GaussianBlur(cv2.erode(al,np.ones((3,3),np.uint8)),(3,3),0); o=crop(np.dstack([a,al])); cv2.imwrite(out,o); print(out,o.shape[:2],P)
def chroma(src,out,green=False):
  a=cv2.imread(src).astype(float); b,g,r=a[...,0],a[...,1],a[...,2]
  k=(g-np.maximum(r,b)) if green else (np.minimum(r,b)-g)
  al=np.clip(1-(k-60)/110,0,1); lim=np.maximum(r,b) if green else None
  if green: a[...,1]=np.minimum(g,np.maximum(r,b)+8*(al>.98))
  else:
    e=al<.995; ex=np.maximum(k,0); a[...,0]=np.where(e,b-ex,b); a[...,2]=np.where(e,r-ex,r)
  o=crop(np.dstack([a.clip(0,255),al*255]).astype('uint8')); cv2.imwrite(out,o); print(out,o.shape[:2])
if __name__=='__main__':
  for h,f in dict(aurek='aurek/aurek_design_v1.png',pip='pip/pip_design_v1_gpt.png',vesper='vesper/vesper_design_v1.png',seraphine='seraphine/seraphine_design_v1.png',tom='tom/refs/initial_fullbody.png',ironlily='ironlily/recolour/lily_grey_design_v1.png',baelgor='siphon/siphon_design_v2.png',bram='bram/bram_design_v1_gpt.png').items(): grey(B+f,h+'.png')
  for h,f in dict(lyra='lyra/lyra_start_v1_magenta.png',roran='roran/roran_start_v1_magenta.png',torvald='torvald/torvald_start_v1_magenta.png').items(): chroma(B+f,h+'.png')
  chroma(B+'sera/sera_start_v1_green.png','sera.png',True)
  q=cv2.imread(sorted(glob.glob(B+'caelum/large/idle/*'))[0],-1); cv2.imwrite('caelum.png',crop(q.copy())); print(q.shape)
