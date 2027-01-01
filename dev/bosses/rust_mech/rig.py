from base import *
import bmesh
V=mathutils.Vector
def build():
    o,_=load(); me=o.data
    # part id per vertex (weld only for grouping)
    vs=np.array([v.co[:] for v in me.vertices]); key={}; par=list(range(len(vs)))
    def f(i):
        while par[i]!=i: par[i]=par[par[i]]; i=par[i]
        return i
    for i,v in enumerate(np.round(vs/2e-5).astype(int)):
        k=tuple(v)
        if k in key: par[f(i)]=f(key[k])
        else: key[k]=i
    for e in me.edges: par[f(e.vertices[0])]=f(e.vertices[1])
    root=np.array([f(i) for i in range(len(vs))]); grp={}
    saw=None
    for r in np.unique(root):
        p=vs[root==r]; c=(p.min(0)+p.max(0))/2; x,y,z=c; n=len(p)
        if n>1100 and x>.3: g='saw'; saw=r
        elif z>.25 and abs(x-.0315)<.045 and y<.15 and not(.05<abs(x-.0315)) and n!=60: g='head'
        elif p.max(0)[2]<.1: g='legs'
        elif x>.3 : g='foreL' if p.min(0)[0]>.3 else 'upL'
        elif x<-.3: g='foreR'
        elif z>.28 and x>.1 : g='padL'
        elif z>.28 and x<-.05: g='padR'
        elif x>.18: g='upL'
        elif x<-.118: g='upR'
        else: g='torso'
        if n>400 and x>.3 and g=='upL': g='foreL'
        if g=='foreR' and x<-.36 and z>.2 and y<.15: g='jawU'
        if g=='foreR' and x<-.36 and z<.155 and y<.15: g='jawD'
        grp[r]=g
    print({g:sum(1 for a in grp.values() if a==g) for g in set(grp.values())})
    sp=vs[root==saw]; c=sp.mean(0)
    # disc: fit plane on far rim points
    u,s,vt=np.linalg.svd(sp-c,full_matrices=False); nrm=vt[2]; ctr=c
    q=(sp-c)@vt.T; ctr=c+vt.T@np.array([(q[:,0].min()+q[:,0].max())/2,(q[:,1].min()+q[:,1].max())/2,0]); print('saw',ctr,nrm,s)
    piv=dict(legs=(.0315,.14,-.05),torso=(.0315,.14,.06),head=(.0315,.13,.26),padL=(.178,.14,.215),padR=(-.115,.14,.215),upL=(.188,.14,.205),upR=(-.125,.14,.205),foreL=(.319,.14,.207),foreR=(-.257,.14,.207),jawU=(-.345,.07,.2),jawD=(-.345,.07,.165),saw=tuple(ctr))
    parent=dict(torso='legs',head='torso',padL='torso',padR='torso',upL='torso',upR='torso',foreL='upL',foreR='upR',jawU='foreR',jawD='foreR',saw='foreL')
    obs={}
    for g,pv in piv.items():
        m=me.copy(); bm=bmesh.new(); bm.from_mesh(m); bm.verts.ensure_lookup_table()
        bmesh.ops.delete(bm,geom=[v for v in bm.verts if grp[root[v.index]]!=g],context='VERTS'); bmesh.ops.translate(bm,verts=bm.verts,vec=-V(pv)); bm.to_mesh(m); bm.free()
        ob=bpy.data.objects.new(g,m); bpy.context.scene.collection.objects.link(ob); obs[g]=ob; ob.rotation_mode='QUATERNION'
    for g,ob in obs.items():
        if g in parent: ob.parent=obs[parent[g]]; ob.location=V(piv[g])-V(piv[parent[g]])
        else: ob.location=V(piv[g])
        ob['loc0']=tuple(ob.location)
    bpy.data.objects.remove(o); obs['_n']=V(nrm)
    return obs
def R(ax,d): return mathutils.Quaternion(ax,math.radians(d))
X,Y,Z=(1,0,0),(0,1,0),(0,0,1)
REST=dict(bob=0,lean=0,tw=0,roll=0,hy=0,hp=0, aL=62,sL=-8,bL=0, aR=60,sR=-10,bR=35, jaw=0, saw=0)
def pose(o,**k):
    p=dict(REST); p.update(k)
    o['torso'].location=V(o['torso']['loc0'])+V((0,0,p['bob'])); o['torso'].rotation_quaternion=R(Z,p['tw'])@R(X,p['lean'])@R(Y,p['roll'])
    o['head'].rotation_quaternion=R(Z,p['hy'])@R(X,p['hp'])
    o['upL'].rotation_quaternion=R(X,p['sL'])@R(Y,p['aL']); o['upR'].rotation_quaternion=R(X,p['sR'])@R(Y,-p['aR'])
    o['padL'].rotation_quaternion=R(X,p['sL']*.35)@R(Y,p['aL']*.12); o['padR'].rotation_quaternion=R(X,p['sR']*.35)@R(Y,-p['aR']*.12)
    o['foreL'].rotation_quaternion=R(Z,-p['bL']); o['foreR'].rotation_quaternion=R(Z,p['bR'])
    o['jawU'].rotation_quaternion=R(Y,p['jaw']); o['jawD'].rotation_quaternion=R(Y,-p['jaw'])
    o['saw'].rotation_quaternion=mathutils.Quaternion(o['_n'],math.radians(p['saw']))
