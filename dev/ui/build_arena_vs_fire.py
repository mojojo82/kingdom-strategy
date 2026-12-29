"""Arena VS fire: 3D flame puffs, the fire version of build_arena_vs_smoke.py. Each is a cloud of stretched 3D noise that glows by itself (hot core white-yellow, cooler edge orange-red),
4 flames x 6 stages: a hot ball -> torn licks -> last red shreds. They fly to the RIGHT in the picture (tail to the left); the game turns them. -> art/ui/arena_vs_fire.webp"""
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter, map_coordinates
N=112; C=160; S=6; V=4; ax=np.linspace(-1,1,N); Z,Y,X=np.meshgrid(ax,ax,ax,indexing='ij')
def fbm(rng):
    o=np.zeros((N,)*3)
    for sg,a in ((9,1),(4.6,.7),(2.3,.42),(1.2,.2)):
        n=gaussian_filter(rng.standard_normal((N,)*3),(sg,sg*.8,sg*2.1),mode='wrap'); o+=a*n/n.std()     # longer along x: licks, not balls
    return o/1.35
def ramp(t):                                                                                             # heat -> colour
    k=[0,.18,.42,.68,1.0]; c=np.array([[120,14,0],[214,44,4],[255,120,14],[255,205,70],[255,252,222]],float); return np.dstack([np.interp(t,k,c[:,i]) for i in range(3)])
sheet=Image.new('RGBA',(C*S,C*V)); g=np.meshgrid(*[np.arange(N)]*3,indexing='ij')
for v in range(V):
    rng=np.random.default_rng(70+v); n1=fbm(rng); w=[gaussian_filter(rng.standard_normal((N,)*3),8,mode='wrap') for _ in (0,1)]; w=[a/a.std() for a in w]
    for s in range(S):
        u=s/(S-1); k=3+8*u; n=map_coordinates(n1,[g[0]+w[1]*k*.5,g[1]+w[0]*k,g[2]+30*u],order=1,mode='wrap')
        tail=np.clip((.35-X)/1.3,0,1); wid=(.50+.10*u)*(1-.62*tail)                                       # teardrop: round front, thin tail
        r=np.sqrt((np.where(X>.12,(X-.12)/.62,(X-.12)/1.05))**2+(Y/wid)**2*.62+(Z/wid)**2*.62)
        d=np.clip(.92-r+n*(.42+.22*u)-.52*u,0,None)*np.clip((1-np.sqrt((X*.98)**2+Y**2+Z**2))/.14,0,1)
        T=np.ones((N,N)); em=np.zeros((N,N)); al=np.zeros((N,N))
        for z in range(N): a=1-np.exp(-d[z]*.17); em+=T*d[z]*.075; T*=1-a*.6
        heat=np.clip(em*(1.12-.5*u),0,1)**1.25; al=np.clip(em*(2.6-1.0*u),0,1)
        im=Image.fromarray(np.dstack([ramp(heat*(1-.22*u)),al*255]).clip(0,255).astype('uint8'),'RGBA').resize((C,C),Image.LANCZOS); sheet.paste(im,(C*s,C*v))
sheet.save('art/ui/arena_vs_fire.webp',quality=82,alpha_quality=88); bg=Image.new('RGBA',sheet.size,(26,22,54,255)); bg.alpha_composite(sheet); bg.convert('RGB').save('/tmp/fire.jpg')
