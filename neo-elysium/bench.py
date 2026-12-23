import bpy,random,time,math
random.seed(3)
bpy.ops.wm.read_factory_settings(use_empty=True)
sc=bpy.context.scene
sc.render.engine='CYCLES';sc.cycles.device='CPU';sc.cycles.samples=24;sc.cycles.use_denoising=True
sc.render.resolution_x=1920;sc.render.resolution_y=1080
sc.cycles.max_bounces=4
w=bpy.data.worlds.new('w');sc.world=w;w.use_nodes=True
bg=w.node_tree.nodes['Background'];bg.inputs[0].default_value=(0.02,0.04,0.12,1);bg.inputs[1].default_value=1
def mat(name,col,met,rough,em=0):
    m=bpy.data.materials.new(name);m.use_nodes=True;b=m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value=col;b.inputs['Metallic'].default_value=met;b.inputs['Roughness'].default_value=rough
    if em:b.inputs['Emission Color'].default_value=col;b.inputs['Emission Strength'].default_value=em
    return m
glass=mat('g',(.1,.2,.3,1),1,.05);lit=mat('l',(1,.8,.5,1),0,.5,4)
for i in range(900):
    x=random.uniform(-400,400);y=random.uniform(0,900);h=random.uniform(20,300)**1
    bpy.ops.mesh.primitive_cube_add(size=1,location=(x,y,h/2));o=bpy.context.object
    o.scale=(random.uniform(8,22),random.uniform(8,22),h);o.data.materials.append(glass if random.random()>.25 else lit)
bpy.ops.mesh.primitive_plane_add(size=3000,location=(0,400,0))
bpy.ops.object.light_add(type='SUN',location=(0,0,500));sun=bpy.context.object;sun.data.energy=1.5;sun.rotation_euler=(1.2,0,.5)
bpy.ops.object.camera_add(location=(0,-60,180),rotation=(math.radians(80),0,0));sc.camera=bpy.context.object
t=time.time();sc.render.filepath='/tmp/claude-0/s/606887859580/scratchpad/bench.png';bpy.ops.render.render(write_still=True);print('TIME',time.time()-t)
