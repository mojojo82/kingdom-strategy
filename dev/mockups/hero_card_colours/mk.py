import re,base64,io,numpy as np
from PIL import Image
s=open('/home/claude/kingdom-strategy/test/index.html',encoding='utf8').read()
H='html body:not(#s1):not(#s2):not(#s3):not(#s4):not(#s5) #heroDetailOverlay '
src={}
for c in ('.hc-top','.hc-mid','.hc-bot','.hc-row'):
  m=re.search(r'\n  '+re.escape(c)+r' \{[^}]*?url\(data:image/webp;base64,([^)]+)\)',s); src[c]=Image.open(io.BytesIO(base64.b64decode(m.group(1)))).convert('RGBA'); print(c,src[c].size)
t=np.asarray(src['.hc-mid'])[:, 300:800,:3].reshape(-1,3); print('mid median',np.median(t,0)); base=np.median(t,0)
def rec(im,new):
  a=np.asarray(im).astype(float); p=a[...,:3]; lo=base.max()+6; k=np.clip((p.max(-1)-lo)/(150-lo),0,1)[...,None]
  F=np.where(k>0.02,(p-(1-k)*base)/np.maximum(k,.02),p); F=np.clip(F,0,255)
  out=(1-k)*np.array(new)+k*F; r=np.dstack([np.clip(out,0,255),a[...,3]]).astype('uint8'); b=io.BytesIO(); Image.fromarray(r).save(b,'WEBP',quality=90); return base64.b64encode(b.getvalue()).decode()
hx=lambda h:[int(h[i:i+2],16) for i in (1,3,5)]
OPT={'A':('#4a3728','#5b4634','#3a2a1e'),'B':('#1d2b4d','#2a3b63','#14203b'),'C':('#2b2b31','#3a3a42','#1e1e23'),'D':('#3a2350','#4b3166','#2a183b')}
for n,(bg,box,sq) in OPT.items():
  css=''.join(f'{H}{c}{{background-image:url(data:image/webp;base64,{rec(im,hx(bg))}) !important}}\n' for c,im in src.items())
  css+=f'{H}.hc-sk{{background:{box} !important}} {H}.hc-sk .sq{{background:{sq} !important}} {H}.hd-tabs{{border-bottom-color:{box} !important}} {H}.hd-tab:not(.active){{color:#bfa777 !important}} {H}.hc-sk .ds{{color:#efe3c8 !important}}'
  js='(()=>{game.state.idle.valor=9e6;game.state.heroes.kessa=Object.assign({},game.state.heroes.kessa,{owned:true,level:38,fragments:40,stars:12});const s=document.createElement("style");s.textContent=`'+css+'`;document.head.appendChild(s);})()'
  open(n+'.js','w').write(js)
open('O.js','w').write('(()=>{game.state.idle.valor=9e6;game.state.heroes.kessa=Object.assign({},game.state.heroes.kessa,{owned:true,level:38,fragments:40,stars:12});})()')
