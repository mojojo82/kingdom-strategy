"""v2218: the hero card's gold frame with another inside colour. Takes the clean art in art/originals/ui/hero_card (dark brown inside), lifts the gold off the brown and lays it on a new colour. Writes top / mid / bot _navy.webp next to it and puts them into test/index.html (.hc-top, .hc-mid, .hc-bot). python3 dev/heroes/card_navy.py '#1d2b4d'"""
import sys,re,io,base64,numpy as np
from PIL import Image
D='art/originals/ui/hero_card/'; new=[int(sys.argv[1][i:i+2],16) for i in (1,3,5)]
src={k:Image.open(D+k+'.webp').convert('RGBA') for k in ('top','mid','bot')}
base=np.median(np.asarray(src['mid'])[:,300:800,:3].reshape(-1,3),0)
p='test/index.html'; s=open(p,encoding='utf8').read()
for k,im in src.items():
    a=np.asarray(im).astype(float); q=a[...,:3]; lo=base.max()+6; w=np.clip((q.max(-1)-lo)/(150-lo),0,1)[...,None]
    gold=np.clip(np.where(w>.02,(q-(1-w)*base)/np.maximum(w,.02),q),0,255); out=(1-w)*np.array(new)+w*gold
    im2=Image.fromarray(np.dstack([np.clip(out,0,255),a[...,3]]).astype('uint8')); b=io.BytesIO(); im2.save(b,'WEBP',quality=92,method=6); open(D+k+'_navy.webp','wb').write(b.getvalue()); print(k,len(b.getvalue()))
    s,n=re.subn(r'(\n  \.hc-'+k+r' \{[^}]*?url\(data:image/webp;base64,)[^)]+\)',lambda m:m.group(1)+base64.b64encode(b.getvalue()).decode()+')',s,count=1); assert n==1
open(p,'w',encoding='utf8').write(s)
