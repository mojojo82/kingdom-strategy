import numpy as np
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import dijkstra
BONES=["hips","torso","head","thighL","shinL","footL","thighR","shinR","footR","upperL","foreL","upperR","foreR"]
def seeds(C):
    cx,cy,cz=C[:,0],C[:,1],C[:,2]; ax=np.abs(cx); S={}
    S["head"]=(ax<0.08)&(cy>0.25)&(cz>0.02)
    S["torso"]=((ax<0.12)&(cy>0.0)&(cy<0.15))|((ax<0.12)&(cy>0.2)&(cz<-0.1))
    S["hips"]=(ax<0.05)&(cy>-0.15)&(cy<-0.06)
    for sd,sg in (("L",cx<0),("R",cx>0)):
        S["thigh"+sd]=sg&(ax>0.08)&(ax<0.25)&(cy>-0.18)&(cy<-0.1)
        S["shin"+sd]=sg&(ax>0.1)&(ax<0.28)&(cy>-0.31)&(cy<-0.26)
        S["foot"+sd]=sg&(cy<-0.385)
        S["upper"+sd]=sg&(ax>0.25)&(ax<0.36)&(cy>0.2)&(cy<0.33)
        S["fore"+sd]=sg&(ax>0.405)&(cy>-0.2)&(cy<0.05)
    return S
def segment(P,I):
    key=np.round(P*1e4).astype(np.int64); _,weld=np.unique(key,axis=0,return_inverse=True); weld=weld.ravel(); W=weld[I]
    C=P[I].mean(axis=1); nT=len(I)
    # triangle adjacency through shared welded vertices
    rows=[];cols=[]
    from collections import defaultdict
    vt=defaultdict(list)
    for t,(a,b,c) in enumerate(W):
        vt[a].append(t); vt[b].append(t); vt[c].append(t)
    for lst in vt.values():
        for i in range(len(lst)):
            for j in range(i+1,len(lst)): rows.append(lst[i]); cols.append(lst[j])
    rows=np.array(rows); cols=np.array(cols); w=np.linalg.norm(C[rows]-C[cols],axis=1)+1e-6
    G=coo_matrix((np.concatenate([w,w]),(np.concatenate([rows,cols]),np.concatenate([cols,rows]))),shape=(nT,nT)).tocsr()
    S=seeds(C); D=np.full((len(BONES),nT),np.inf)
    for bi,b in enumerate(BONES):
        src=np.nonzero(S[b])[0]
        if len(src)==0: print('no seed',b); continue
        d=dijkstra(G,indices=src,min_only=True); D[bi]=d
    lab=D.argmin(axis=0)
    # pieces not connected to any seed (inf everywhere): nearest seed centroid in space
    bad=~np.isfinite(D.min(axis=0))
    if bad.any():
        cents=np.array([C[S[b]].mean(axis=0) for b in BONES]); lab[bad]=np.argmin(((C[bad][:,None,:]-cents[None])**2).sum(-1),axis=1)
    return lab
