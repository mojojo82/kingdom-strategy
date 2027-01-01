# visibility cull (any heading, map camera 30-62 deg up) + look at the models
import sys,bpy,math,numpy as np,mathutils,bmesh
from mathutils.bvhtree import BVHTree
R='/home/claude/kingdom-strategy/art/originals/monsters3d/'
def go(n,target):
    bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=R+n+'_meshy_lowpoly.glb'); o=[x for x in bpy.data.objects if x.type=='MESH'][0]; bpy.context.view_layer.objects.active=o; o.select_set(True)
    o.parent=None; bpy.ops.object.transform_apply(location=True,rotation=True,scale=True)
    bm=bmesh.new(); bm.from_mesh(o.data)
    if n=='toad':   # Meshy left out his left back leg: keep his right half and mirror it
        geom=bm.verts[:]+bm.edges[:]+bm.faces[:]; bmesh.ops.bisect_plane(bm,geom=geom,plane_co=(0,0,0),plane_no=(1,0,0),clear_outer=True)
        for v in bm.verts:
            if abs(v.co.x)<1e-4: v.co.x=0
        d=bmesh.ops.duplicate(bm,geom=bm.verts[:]+bm.edges[:]+bm.faces[:])['geom']; nf=[f for f in d if isinstance(f,bmesh.types.BMFace)]
        for v in d:
            if isinstance(v,bmesh.types.BMVert): v.co.x*=-1
        bmesh.ops.reverse_faces(bm,faces=nf); bmesh.ops.triangulate(bm,faces=bm.faces[:]); bm.normal_update()
    bm.faces.ensure_lookup_table(); T=BVHTree.FromBMesh(bm); seen=set()
    dirs=[mathutils.Vector((math.sin(a)*math.cos(e),math.cos(a)*math.cos(e),math.sin(e))) for e in map(math.radians,(32,44,58)) for a in np.linspace(0,2*math.pi,48,endpoint=False)]
    for f in bm.faces:
        v=[x.co for x in f.verts]; pts=[v[0]*a+v[1]*b+v[2]*(1-a-b) for a,b in ((.333,.333),(.8,.1),(.1,.8),(.1,.1),(.48,.48),(.48,.04),(.04,.48))]
        for d in dirs:
            if f.normal.dot(d)<.02: continue
            if any(T.ray_cast(p+f.normal*1e-4+d*1e-4,d)[0] is None for p in pts): seen.add(f.index); break
    kill=[f for f in bm.faces if f.index not in seen]; print(n,'faces',len(bm.faces),'hidden',len(kill)); bmesh.ops.delete(bm,geom=kill,context='FACES'); bm.to_mesh(o.data); bm.free()
    if len(o.data.polygons)>target:
        m=o.modifiers.new('d','DECIMATE'); m.ratio=target/len(o.data.polygons); m.use_collapse_triangulate=True; m.use_symmetry=n=='toad'; m.symmetry_axis='X'; bpy.ops.object.modifier_apply(modifier='d')
    print(n,'now',len(o.data.polygons)); bpy.ops.export_scene.gltf(filepath='/tmp/mechw/'+n+'_cut.glb',export_format='GLB',use_selection=True,export_animations=False)
    # views
    s=bpy.context.scene; s.render.engine='CYCLES'; s.cycles.samples=12; s.cycles.use_denoising=True; s.render.resolution_x=s.render.resolution_y=420; s.view_settings.view_transform='Standard'
    w=bpy.data.worlds.new('W'); s.world=w; w.use_nodes=True; w.node_tree.nodes['Background'].inputs[0].default_value=(.8,.85,.8,1)
    c=bpy.data.objects.new('C',bpy.data.cameras.new('C')); c.data.type='ORTHO'; c.data.ortho_scale=1.35; s.collection.objects.link(c); s.camera=c
    for k,(az,el) in enumerate(((0,44),(40,44),(130,44),(90,5))):
        a,e=math.radians(az),math.radians(el); d=mathutils.Vector((math.sin(a)*math.cos(e),-math.cos(a)*math.cos(e),math.sin(e))); c.location=d*10; c.rotation_euler=(-d).to_track_quat('-Z','Y').to_euler(); s.render.filepath=f'/tmp/mechw/v_{n}_{k}.png'; bpy.ops.render.render(write_still=True)
go('toad',1540)
