"""Arena VS intro art: letters (green key, V and S cut apart), slash + burst (black -> transparent). python3 dev/ui/build_arena_vs.py"""
import numpy as np
from PIL import Image
S='art/originals/ui/arena_vs/'; O='art/ui/arena_vs_'
a=np.asarray(Image.open(S+'vs_letters_gpt_v1.webp').convert('RGB')).astype(np.float32); r,g,b=a[...,0],a[...,1],a[...,2]
k=np.clip((g-np.maximum(r,b)-20)/150,0,1); al=1-k; g2=np.minimum(g,np.maximum(r,b)+8)          # green amount -> see-through, spill off
rgb=np.dstack([r,np.where(k>0.02,g2,g),b]); im=Image.fromarray(np.dstack([rgb,al*255]).clip(0,255).astype('uint8'),'RGBA')
for n,(x0,x1) in {'v':(0,770),'s':(770,1536)}.items():
    c=im.crop((x0,0,x1,1024)); m=c.getchannel('A').point(lambda v:255 if v>24 else 0).getbbox(); c=c.crop(m); w=440; c=c.resize((w,round(c.height*w/c.width)),Image.LANCZOS); c.save(O+n+'.webp',quality=92); print(n,c.size)
for n,w in (('slash',820),('burst',600),('dust',520),('wisps',640)):
    a=np.asarray(Image.open(S+'vs_%s_gpt_v1.webp'%n).convert('RGB')).astype(np.float32); al=a.max(2); al=np.where(al<10,0,al); rgb=np.where(al[...,None]>0,a*255/np.maximum(al[...,None],1),0)
    c=Image.fromarray(np.dstack([rgb,np.minimum(255,al*1.1)]).clip(0,255).astype('uint8'),'RGBA'); c=c.resize((w,round(c.height*w/c.width)),Image.LANCZOS); c.save(O+n+'.webp',quality=90); print(n,c.size)

# --- the held pose, cut in two along the slash, + the shine that runs over it ---
# units: a letter is 150 wide; the pose is 300 x 230 units, centre 0,0. Same numbers as arenaVsDraw (VSP) in the page code.
import math
U=2.4; W,H=round(330*U),round(240*U); VP=(-47,-21); SP=(48,22); LW=150; ANG=math.radians(60)
def put(cv,name,p):
    im=Image.open(O+name+'.webp').convert('RGBA'); w=round(LW*U); im=im.resize((w,round(im.height*w/im.width)),Image.LANCZOS)
    cv.alpha_composite(im,(round(W/2+p[0]*U-im.width/2),round(H/2+p[1]*U-im.height/2)))
full=Image.new('RGBA',(W,H)); put(full,'v',VP); put(full,'s',SP); f=np.asarray(full).astype(np.float32)
yy,xx=np.mgrid[0:H,0:W]; d=(xx-W/2)*math.sin(ANG)+(yy-H/2)*math.cos(ANG)            # + = below / right of the slash
hot=np.exp(-(d/(5*U))**2)[...,None]*np.array([255,225,130])                          # glowing cut edge
for n,m in (('top',np.clip(.5-d,0,1)),('bot',np.clip(.5+d,0,1))):
    o=f.copy(); o[...,:3]=np.minimum(255,o[...,:3]+hot); o[...,3]*=m; Image.fromarray(o.astype('uint8'),'RGBA').save(O+n+'.webp',quality=90)
fr=[]; a=f[...,3]/255; e=((xx-W/2)*.94+(yy-H/2)*.34)/U; N=16; P=210                   # shine: N frames (4 x 4) of light bands running over the letters, a seamless loop (bands every P units)
wob=6*np.sin(yy/U*.05)
for i in range(N):
    q=((e+wob-P*i/N+P/2)%P)-P/2; band=.62*np.exp(-(q/17)**2)+.38*np.exp(-((q-40)/5.5)**2)+.2*np.exp(-((q+55)/11)**2)
    fr.append(Image.fromarray(np.dstack([np.full((H,W),255.),np.full((H,W),244.),np.full((H,W),200.),255*np.clip(band*a,0,1)]).astype('uint8'),'RGBA').resize((W//3,H//3),Image.LANCZOS))
sh=Image.new('RGBA',(W//3*4,H//3*4)); [sh.paste(x,(W//3*(i%4),H//3*(i//4))) for i,x in enumerate(fr)]; sh.save(O+'shine.webp',quality=70,alpha_quality=80)
n=256; y,x=np.mgrid[0:n,0:n]; r=np.hypot(x-n/2+.5,y-n/2+.5)/(n/2)                    # soft light, a light beam (lying flat), a small star
def save(name,al,hot): Image.fromarray(np.dstack([np.full(al.shape,255.),165+90*hot,50+205*hot,255*np.clip(al,0,1)]).clip(0,255).astype('uint8'),'RGBA').save(O+name+'.webp',quality=88)
g=np.clip(1-r,0,1); save('glow',g**1.7,np.clip(g*1.7-.25,0,1))
y,x=np.mgrid[0:64,0:1024]; v=np.abs(y-31.5)/32; en=np.clip(np.minimum(x,1023-x)/330,0,1)**.8; w=.1+.12*en; save('beam',(np.exp(-(v/w)**2)+.45*np.clip(1-v,0,1)**2.2)*en,np.exp(-(v/(w*.8))**2))
n=96; y,x=np.mgrid[0:n,0:n]; X=np.abs(x-n/2+.5)/(n/2); Y=np.abs(y-n/2+.5)/(n/2); st=np.exp(-Y*26)*np.clip(1-X,0,1)**1.6+np.exp(-X*26)*np.clip(1-Y,0,1)**1.6+np.exp(-(np.hypot(X,Y)/.16)**2); save('star',st,np.clip(st,0,1))
print('pose',W,H,'shine cell',W//3,H//3)
