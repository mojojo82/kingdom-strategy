import sys,os; sys.path.insert(0,'/tmp/mechw')
from rig import *
FPS=24; N=156   # 6.5 s loop
# keys: frame -> pose (slash block), idle is sines on top
K=[(0,{}),(66,{}),
 (76,dict(aL=62,sL=10,tw=-8,lean=7,hy=6,pz=-.012)),                 # settle down, saw revs
 (92,dict(aL=48,sL=-140,bL=-10,tw=20,lean=-6,pz=.006,py=.018,ptw=5,roll=-3,hy=-16,sR=6,aR=50,bR=50,jaw=12)),  # wind up
 (97,dict(aL=47,sL=-146,bL=-10,tw=22,lean=-7,pz=.008,py=.02,ptw=6,roll=-3,hy=-18,sR=8,aR=49,bR=52,jaw=14)),
 (102,dict(aL=44,sL=-52,bL=12,tw=-20,lean=14,pz=-.016,py=-.018,px=.0,ptw=-7,roll=3,hy=10,sR=-22,aR=52,bR=30,jaw=-4,bob=-.014)), # cut
 (106,dict(aL=40,sL=-6,bL=22,tw=-31,lean=16,pz=-.022,py=-.022,ptw=-10,roll=4,hy=18,sR=-28,aR=54,bR=28,jaw=-5,bob=-.018)),
 (112,dict(aL=42,sL=-2,bL=22,tw=-32,lean=15,pz=-.02,py=-.021,ptw=-10,roll=4,hy=18,sR=-28,aR=54,bR=28,jaw=-4,bob=-.016)),
 (132,{}),(156,{})]
SP=[(0,5),(60,5),(80,30),(112,34),(140,5),(156,5)]
def smooth(t): return t*t*(3-2*t)
def at(f):
    for (a,p),(b,q) in zip(K,K[1:]):
        if a<=f<=b:
            t=(f-a)/(b-a); t= t**1.7 if (a==97) else (1-(1-t)**2 if a==102 else smooth(t))
            P={**REST,**p}; Q={**REST,**q}; r={k:P[k]+(Q[k]-P[k])*t for k in REST}; break
    w=2*math.pi*f/N
    br=math.sin(2*w); r['bob']+=.003*br; r['pz']+=.005*br; r['px']+=.006*math.sin(w); r['lean']+=.9*br; r['aL']+=1.6*math.sin(2*w-.6); r['aR']+=2*math.sin(2*w-.8); r['sL']+=2*math.sin(w+.4); r['sR']+=3*math.sin(w+2); r['tw']+=1.6*math.sin(w)
    look=math.exp(-((f-32)/13)**2)*14; r['hy']+=look-4*math.sin(w)
    r['jaw']+=max(0,math.sin(2*math.pi*(f-14)/26))*11 if 14<=f<=53 else 0
    return r
o=build(); ang=0; tot=0
rate=lambda f: next(a[1]+(b[1]-a[1])*(f-a[0])/(b[0]-a[0]) for a,b in zip(SP,SP[1:]) if a[0]<=f<=b[0])
tot=sum(rate(f) for f in range(N)); fix=(round(tot/360)*360)/tot
objs=[v for k,v in o.items() if k!='_n']
for f in range(-1,N+2):
    g=f%N; a=sum(rate(i) for i in range(g))*fix + (360*round(tot/360) if f>=N else 0) - (360*round(tot/360) if f<0 else 0)
    p=at(g); p['saw']=a; pose(o,**p)
    for ob in objs:
        q=ob.rotation_quaternion
        if 'pq' in globals() and ob.name in pq and pq[ob.name].dot(q)<0: ob.rotation_quaternion=-q
        globals().setdefault('pq',{})[ob.name]=ob.rotation_quaternion.copy()
        ob.keyframe_insert('rotation_quaternion',frame=f)
        if ob.name in('torso','legs') or ob.name[:4] in('thig','shin','foot','guar'): ob.keyframe_insert('location',frame=f)
s,c=scene(800,14); s.render.fps=FPS; s.render.film_transparent=True; s.render.use_motion_blur=True; s.render.motion_blur_shutter=.3
s.render.image_settings.color_mode='RGBA'; s.render.threads_mode='FIXED'; s.render.threads=1
aim(c,V((0.045,0.03,0.08)),float(os.environ['AZ']),44,1.36)
os.makedirs('fr',exist_ok=True); i,n=int(sys.argv[1]),int(sys.argv[2])
rng=[int(x) for x in sys.argv[3].split(',')] if len(sys.argv)>3 else range(i,N,n)
for f in rng:
    s.frame_set(f); s.render.filepath='/tmp/mechw/fr%s/%03d.png'%(os.environ['AZ'],f); bpy.ops.render.render(write_still=True)
