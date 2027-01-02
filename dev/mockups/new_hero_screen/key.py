import cv2,numpy as np,sys
def key(src,out,tol,holes):
  a=cv2.imread(src); hh,w=a.shape[:2]; m=np.zeros((hh+2,w+2),np.uint8); im=cv2.GaussianBlur(a,(3,3),0)
  P=[(x,y) for x in range(0,w,8) for y in (0,hh-1)]+[(x,y) for y in range(0,hh,8) for x in (0,w-1)]
  for x,y in P:
    if not m[y+1,x+1]: cv2.floodFill(im.copy(),m,(x,y),0,(tol,)*3,(tol,)*3,4|(255<<8)|cv2.FLOODFILL_MASK_ONLY)
  bg=m[1:-1,1:-1]>0
  hsv=cv2.cvtColor(im,cv2.COLOR_BGR2HSV); c=((hsv[...,1]<32)&(hsv[...,2]>140)&~bg).astype('uint8'); c=cv2.morphologyEx(c,cv2.MORPH_OPEN,np.ones((7,7),np.uint8)); k,l,st,_=cv2.connectedComponentsWithStats(c)
  for i in range(1,k):
    if st[i,4]>holes:
      sd=im[l==i].astype(float).std(0).max(); print(st[i],round(sd,1),im[l==i].mean(0).round())
      if sd<14: bg|=cv2.dilate((l==i).astype('uint8'),np.ones((9,9),np.uint8))>0
  al=np.where(bg,0,255).astype('uint8'); n,l,st,_=cv2.connectedComponentsWithStats((al>0).astype('uint8'))
  for i in range(1,n):
    if st[i,4]<3000: al[l==i]=0
  al=cv2.GaussianBlur(cv2.erode(al,np.ones((3,3),np.uint8)),(3,3),0); ys,xs=np.where(al>30); o=np.dstack([a,al])[ys.min():ys.max()+1,xs.min():xs.max()+1]; print(o.shape); cv2.imwrite(out,o)
  g=np.full(o.shape[:2]+(3,),(255,0,255),np.uint8); t=o[...,3:]/255.; cv2.imwrite('chk.png',(o[...,:3]*t+g*(1-t)).astype('uint8'))
key('/home/claude/kingdom-strategy/art/originals/heroes/halo7/halo7_design_v1.png','a/halo7.png',3,10**9)
