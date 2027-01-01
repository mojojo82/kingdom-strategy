import bpy, math, mathutils, numpy as np
D='/tmp/mech/'
def load():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.fbx(filepath=D+'mech.fbx')
    obs=[o for o in bpy.data.objects if o.type=='MESH']
    for o in list(bpy.data.objects):
        if o.type!='MESH': print('other',o.name,o.type)
    o=obs[0]; 
    bpy.context.view_layer.objects.active=o
    for x in obs: x.select_set(True)
    o.parent=None if o.parent is None else o.parent
    bpy.ops.object.transform_apply(location=True,rotation=True,scale=True)
    m=bpy.data.materials.new('M'); m.use_nodes=True; nt=m.node_tree; b=nt.nodes['Principled BSDF']
    def tex(f,nc):
        t=nt.nodes.new('ShaderNodeTexImage'); t.image=bpy.data.images.load(D+f)
        if nc: t.image.colorspace_settings.name='Non-Color'
        return t
    nt.links.new(tex('color.webp',0).outputs[0],b.inputs['Base Color'])
    nt.links.new(tex('metallic.webp',1).outputs[0],b.inputs['Metallic'])
    nt.links.new(tex('roughness.webp',1).outputs[0],b.inputs['Roughness'])
    n=nt.nodes.new('ShaderNodeNormalMap'); nt.links.new(tex('normal.webp',1).outputs[0],n.inputs['Color']); nt.links.new(n.outputs[0],b.inputs['Normal'])
    o.data.materials.clear(); o.data.materials.append(m)
    return o,obs
def scene(res=700,samples=24):
    s=bpy.context.scene; s.render.engine='CYCLES'; s.cycles.device='CPU'; s.cycles.samples=samples; s.cycles.use_denoising=True
    s.render.resolution_x=s.render.resolution_y=res; s.view_settings.view_transform='Standard'
    w=bpy.data.worlds.new('W'); s.world=w; w.use_nodes=True; w.node_tree.nodes['Background'].inputs[0].default_value=(.55,.6,.68,1); w.node_tree.nodes['Background'].inputs[1].default_value=.9
    l=bpy.data.objects.new('L',bpy.data.lights.new('L','SUN')); l.data.energy=3.2; l.data.angle=.15; l.rotation_euler=(math.radians(48),0,math.radians(35)); s.collection.objects.link(l)
    c=bpy.data.objects.new('C',bpy.data.cameras.new('C')); c.data.type='ORTHO'; s.collection.objects.link(c); s.camera=c
    return s,c
def aim(c,center,az,el,scale):
    a,e=math.radians(az),math.radians(el); d=mathutils.Vector((math.sin(a)*math.cos(e),-math.cos(a)*math.cos(e),math.sin(e)))
    c.location=center+d*10*scale; c.rotation_euler=(-d).to_track_quat('-Z','Y').to_euler(); c.data.ortho_scale=scale; c.data.clip_end=100*scale
