import sys; sys.path.insert(0,'/tmp/mechw')
from rig import *
import json,base64
o=build(); pose(o); s,c=scene(64,48)
for l in [x for x in bpy.data.objects if x.type=='LIGHT']: bpy.data.objects.remove(l)
w=s.world.node_tree; bg=w.nodes['Background']; bg.inputs[1].default_value=1
tc=w.nodes.new('ShaderNodeTexCoord'); sp=w.nodes.new('ShaderNodeSeparateXYZ'); cr=w.nodes.new('ShaderNodeValToRGB'); mr=w.nodes.new('ShaderNodeMapRange'); mr.inputs[1].default_value=-1; mr.inputs[2].default_value=1
w.links.new(tc.outputs['Generated'],sp.inputs[0]); w.links.new(sp.outputs[2],mr.inputs[0]); w.links.new(mr.outputs[0],cr.inputs[0]); w.links.new(cr.outputs[0],bg.inputs[0])
e=cr.color_ramp.elements; e[0].position=.3; e[0].color=(.16,.17,.11,1); e[1].position=.95; e[1].color=(1.0,1.02,1.08,1); x=e.new(.55); x.color=(.55,.58,.62,1)
m=bpy.data.materials['M']; nt=m.node_tree
objs=[v for k,v in o.items() if k!='_n']
for ob in objs: ob.data.materials.clear(); ob.data.materials.append(m)
def bake(name,size,**k):
    im=bpy.data.images.new(name,size,size,alpha=False,float_buffer=False); im.colorspace_settings.name='sRGB' if name=='dome' else 'Non-Color'
    n=nt.nodes.new('ShaderNodeTexImage'); n.image=im; nt.nodes.active=n
    for ob in bpy.data.objects: ob.select_set(ob in objs)
    bpy.context.view_layer.objects.active=objs[0]; bpy.ops.object.bake(margin=8,**k); im.filepath_raw=f'/tmp/mechw/{name}.png'; im.file_format='PNG'; im.save(); nt.nodes.remove(n)
s.cycles.samples=1; bake('onrm',2048,type='NORMAL',normal_space='OBJECT')
s.cycles.samples=40; bake('dome',2048,type='COMBINED')
# mesh
names=[k for k in o if k!='_n']; par={'torso':'legs','head':'torso','padL':'torso','padR':'torso','upL':'torso','upR':'torso','foreL':'upL','foreR':'upR','jawU':'foreR','jawD':'foreR','saw':'foreL'}
world={}; P=[];U=[];J=[];I=[];key={}
import importlib
piv={}
for k in names: ob=o[k]; piv[k]=V(ob['loc0']) + (piv[par[k]] if k in par else V((0,0,0)))
for j,k in enumerate(names):
    me=o[k].data; me.calc_loop_triangles(); uv=me.uv_layers.active.data
    for t in me.loop_triangles:
        for li in t.loops:
            vi=me.loops[li].vertex_index; p=me.vertices[vi].co+piv[k]; u=uv[li].uv; kk=(j,round(p.x,5),round(p.y,5),round(p.z,5),round(u.x,4),round(u.y,4))
            if kk not in key: key[kk]=len(P); P.append(p[:]); U.append((u.x,1-u.y)); J.append(j)
            I.append(key[kk])
P=np.array(P); c0=(P.max(0)+P.min(0))/2; h=(P.max(0)-P.min(0))/2; b=lambda a: base64.b64encode(a.tobytes()).decode()
M=dict(c=[round(float(x),5) for x in c0],h=[round(float(x),5) for x in h],p=b(np.round((P-c0)/h*32767).astype('<i2')),uv=b(np.round(np.clip(np.array(U),0,1)*65535).astype('<u2')),j=b(np.array(J,dtype=np.uint8)),i=b(np.array(I,dtype='<u2')),
 bones=[dict(n=k,p=names.index(par[k]) if k in par else -1,v=[round(float(x),5) for x in piv[k]]) for k in names],sawN=[round(float(x),5) for x in o['_n']])
json.dump(M,open('/tmp/mechw/rust_mech.json','w'),separators=(',',':')); print('verts',len(P),'tris',len(I)//3,names,np.array(U).min(0),np.array(U).max(0))
