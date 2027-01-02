import json,numpy as np
L=np.log;Ds=[];ys=[];olds=[];base=[]
for s in (11,23,37):
    d=json.load(open(f'/tmp/arena_power_fit_{s}.json'));P=d['P'];g=lambda k:np.array([float(p[k]) for p in P]);ft=g('ft');dep=g('dep')
    X=np.stack([L(g('hl')),L(1+g('bn')/100),g('sk')-1,g('w')/100,g('gr')/100,(ft==1)*dep,(ft==2)*dep,(ft==3)*dep,(ft==2)*1.,(ft==3)*1.,L(g('n'))],1)
    F=[f for f in d['F'] if f[2]!=.5];i=np.array([f[0] for f in F]);j=np.array([f[1] for f in F])
    Ds.append(X[i]-X[j]);ys.append([f[2] for f in F]);o=L(g('ap'));olds.append(o[i]-o[j])
D=np.concatenate(Ds);y=np.concatenate(ys);o=np.concatenate(olds);tr=np.arange(len(y))%2==0
nm=['hl','bonus','skill/lv','wpn/100lv','gear/100%','F1 res','F2 res','F3 res','F2','F3','n']
def fit(c):
    A=np.c_[D[:,c],np.ones(len(y))];w=np.zeros(A.shape[1])
    for _ in range(60):
        p=1/(1+np.exp(-np.clip(A[tr]@w,-30,30)));H=(A[tr]*(p*(1-p))[:,None]).T@A[tr]+np.eye(len(w))*1e-3;w+=np.linalg.solve(H,A[tr].T@(y[tr]-p)-1e-3*w)
    return w,((A@w>0)==(y>.5))[~tr].mean()
print(len(y),'now',((o>0)==(y>.5))[~tr].mean())
for c in ([0,1],list(range(10)),list(range(11))):
    w,a=fit(c);print([ (nm[k],round(float(w[q]/w[c.index(1)]),3)) for q,k in enumerate(c)],'acc',round(a,3))
