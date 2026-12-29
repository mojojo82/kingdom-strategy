"""Arena VS smoke: real 3D puffs. Each is a cloud of 3D noise, lit from the upper left with its own shadowing, seen through (ray-marched), in 6 stages from dense to torn-up.
4 puffs x 6 stages, 160 px cells -> art/ui/arena_vs_smoke.webp (6 wide, 4 high). python3 dev/ui/build_arena_vs_smoke.py"""
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter, map_coordinates
N=112; C=160; S=6; V=4; ax=np.linspace(-1,1,N); Z,Y,X=np.meshgrid(ax,ax,ax,indexing='ij')
def fbm(rng):
    o=np.zeros((N,)*3)
    for sig,a in ((13,1),(6.5,.62),(3.2,.36),(1.6,.17)):
        n=gaussian_filter(rng.standard_normal((N,)*3),sig,mode='wrap'); o+=a*n/n.std()
    return o/1.25
sheet=Image.new('RGBA',(C*S,C*V))
for v in range(V):
    rng=np.random.default_rng(40+v); n1,wx,wy=fbm(rng),gaussian_filter(rng.standard_normal((N,)*3),11,mode='wrap'),gaussian_filter(rng.standard_normal((N,)*3),11,mode='wrap'); wx/=wx.std(); wy/=wy.std()
    for s in range(S):
        u=s/(S-1); g=np.meshgrid(*[np.arange(N)]*3,indexing='ij'); k=3+13*u                      # the noise is dragged about more and more: it curls as it ages
        n=map_coordinates(n1,[g[0],g[1]+wy*k,g[2]+wx*k],order=1,mode='wrap')
        r=np.sqrt(X**2*1.02+Y**2*1.12+Z**2)/(.56+.2*u); d=np.clip(1.05-r+n*(.36+.12*u)-.30*u,0,None); d*=np.clip((1-np.sqrt(X**2+Y**2+Z**2))/.16,0,1); d=np.clip(d*1.9,0,1)*(1-.45*u)
        dens=d*(.062-.042*u)
        # light: how much smoke stands between each point and the lamp (upper left, a bit in front)
        L=np.zeros_like(dens); acc=np.zeros((N,N)); sh=np.zeros_like(dens)
        for y in range(N):                                                                       # walk down from the top, sliding sideways / forwards = a slanted lamp
            acc=.985*(.45*acc+.30*np.roll(acc,1,1)+.25*np.roll(acc,1,0))+dens[:,y,:]; sh[:,y,:]=acc
        L=np.exp(-sh*2.3); T=np.ones((N,N)); col=np.zeros((N,N)); 
        for z in range(N):                                                                       # front to back
            a=1-np.exp(-dens[z]*1.35); col+=T*a*(.30+.95*L[z]); T*=1-a
        al=1-T; lum=np.clip(col/np.maximum(al,1e-3),0,1.15)
        hi=np.array([255,247,222])*(1-u)+np.array([255,200,112])*u; lo=np.array([206,140,66])*(1-u)+np.array([206,116,42])*u   # white-gold when fresh, warm orange-brown as it thins
        m=np.clip((lum-.3)/.72,0,1)[...,None]; rgb=lo*(1-m)+hi*m
        im=Image.fromarray(np.dstack([rgb,al*255]).clip(0,255).astype('uint8'),'RGBA').resize((C,C),Image.LANCZOS); sheet.paste(im,(C*s,C*v))
sheet.save('art/ui/arena_vs_smoke.webp',quality=82,alpha_quality=90); bg=Image.new('RGBA',sheet.size,(26,22,54,255)); bg.alpha_composite(sheet); bg.convert('RGB').save('/tmp/smoke.jpg')
