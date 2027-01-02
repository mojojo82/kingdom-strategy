"""v2220 hero screen art: full-body heroes + stage pictures.
Sources: art/originals/heroes/stage/<hero>_cut.png (transparent, full size). Output: art/heroes/stage/<hero>.webp (900 px tall at most, 1000 wide). Prints each hero's feet centre (share of the width) for HS_ART."""
import glob,os
import numpy as np
from PIL import Image
R=os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
for f in sorted(glob.glob(R+'/art/originals/heroes/stage/*_cut.png')):
  k=os.path.basename(f)[:-8]; im=Image.open(f).convert('RGBA'); s=min(1,900/im.height,1000/im.width); im=im.resize((round(im.width*s),round(im.height*s)),Image.LANCZOS)
  a=np.asarray(im)[...,3]; h=a.shape[0]; xs=np.where((a[int(h*.93):]>90).any(0))[0]; out=R+'/art/heroes/stage/'+k+'.webp'; im.save(out,quality=88,method=6)
  print(k,im.size,round((xs.min()+xs.max())/2/im.width,3),os.path.getsize(out)//1024,'KB')
