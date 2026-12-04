# v2042: how straight the golem beam is - run after: node dev/tests/golem_beam.js OUTDIR ; python3 dev/tests/golem_beam_straight.py OUTDIR
import sys, json, numpy as np
from PIL import Image
# measure how straight the beam's white-hot core is: brightest-core pixels between the chest flare and the base burst, line fit, distance of each column's core centre from the line
d=sys.argv[1]; F=json.load(open(d+'/beam_frames.json')); out=[]
for f in F:
    if not (1200 < f['tau'] < 4600): continue
    a=np.array(Image.open(f['f']).convert('RGB')).astype(int)
    core=(a.min(2)>235)&(a[:,:,0]>245)
    ys,xs=np.where(core[400:1500])
    if len(xs)<50: continue
    ys=ys+400
    # keep the main streak: cluster along a robust line
    best=None
    for _ in range(200):
        i,j=np.random.choice(len(xs),2,replace=False)
        if abs(xs[i]-xs[j])+abs(ys[i]-ys[j])<40: continue
        nx,ny=-(ys[j]-ys[i]),(xs[j]-xs[i]); L=np.hypot(nx,ny); dist=np.abs((xs-xs[i])*nx+(ys-ys[i])*ny)/L
        inl=dist<6; 
        if best is None or inl.sum()>best[0]: best=(inl.sum(),inl)
    inl=best[1]; X=xs[inl]; Y=ys[inl]
    # trim the two ends (flare / burst): middle 70% along the streak
    t=(X-X.mean())*np.cos(0)+0; dirv=np.polyfit(Y,X,1) if np.ptp(Y)>np.ptp(X) else None
    if np.ptp(Y)>=np.ptp(X):
        lo,hi=np.percentile(Y,15),np.percentile(Y,85); k=(Y>=lo)&(Y<=hi); X,Y=X[k],Y[k]
        rows=np.unique(Y); cx=np.array([X[Y==r].mean() for r in rows]); p=np.polyfit(rows,cx,1); res=cx-np.polyval(p,rows)
    else:
        lo,hi=np.percentile(X,15),np.percentile(X,85); k=(X>=lo)&(X<=hi); X,Y=X[k],Y[k]
        cols=np.unique(X); cy=np.array([Y[X==c].mean() for c in cols]); p=np.polyfit(cols,cy,1); res=cy-np.polyval(p,cols)
    out.append((f['tau'], round(float(np.abs(res).max()),2), round(float(np.sqrt((res**2).mean())),2), len(res)))
for o in out: print('tau %5d  max off-line %.2f px  rms %.2f px  (%d samples)'%o)
