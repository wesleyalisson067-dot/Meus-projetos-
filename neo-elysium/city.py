# NEO ELYSIUM - cena noturna procedural no Blender (bpy). Uso: python3 city.py saida.png [largura altura amostras]
import bpy,bmesh,random,math,sys,time
from mathutils import Vector
OUT=sys.argv[1];RW=int(sys.argv[2]) if len(sys.argv)>2 else 1280;RH=int(sys.argv[3]) if len(sys.argv)>3 else 720;SM=int(sys.argv[4]) if len(sys.argv)>4 else 48
random.seed(11)
bpy.ops.wm.read_factory_settings(use_empty=True);sc=bpy.context.scene
sc.render.engine='CYCLES';sc.cycles.device='CPU';sc.cycles.samples=SM;sc.cycles.use_denoising=True;sc.cycles.max_bounces=5
sc.cycles.preview_samples=8;sc.render.resolution_x=RW;sc.render.resolution_y=RH;sc.render.resolution_percentage=100
sc.view_settings.view_transform='Filmic' if 'Filmic' in [v.identifier for v in sc.view_settings.bl_rna.properties['view_transform'].enum_items] else 'AgX'
sc.view_settings.look='None';sc.view_settings.exposure=-0.2
# ---------- ceu noturno
w=bpy.data.worlds.new('w');sc.world=w;w.use_nodes=True;nt=w.node_tree;nt.nodes.clear()
tc=nt.nodes.new('ShaderNodeTexCoord');sep=nt.nodes.new('ShaderNodeSeparateXYZ');ramp=nt.nodes.new('ShaderNodeValToRGB');bg=nt.nodes.new('ShaderNodeBackground');o=nt.nodes.new('ShaderNodeOutputWorld')
nt.links.new(tc.outputs['Object'],sep.inputs[0]);nt.links.new(sep.outputs['Z'],ramp.inputs[0])
ramp.color_ramp.elements[0].position=.0;ramp.color_ramp.elements[0].color=(.55,.22,.18,1);ramp.color_ramp.elements[1].position=.55;ramp.color_ramp.elements[1].color=(.006,.014,.06,1)
mid=ramp.color_ramp.elements.new(.18);mid.color=(.12,.08,.22,1)
bg.inputs[1].default_value=.6;nt.links.new(ramp.outputs[0],bg.inputs[0]);nt.links.new(bg.outputs[0],o.inputs[0])
# ---------- materiais
def mk(name):
    m=bpy.data.materials.new(name);m.use_nodes=True;return m,m.node_tree.nodes,m.node_tree.links
def principled(nodes):return nodes['Principled BSDF']
# fachada: vidro escuro + janelas acesas (grade em coordenadas do mundo)
fm,N,L=mk('fachada');P=principled(N);P.inputs['Base Color'].default_value=(.02,.03,.05,1);P.inputs['Metallic'].default_value=.9;P.inputs['Roughness'].default_value=.12
pos=N.new('ShaderNodeNewGeometry');sp=N.new('ShaderNodeSeparateXYZ');L.new(pos.outputs['Position'],sp.inputs[0])
def math_(op,a=None,b=None):
    n=N.new('ShaderNodeMath');n.operation=op
    if a is not None:
        if isinstance(a,(int,float)):n.inputs[0].default_value=a
        else:L.new(a,n.inputs[0])
    if b is not None:
        if isinstance(b,(int,float)):n.inputs[1].default_value=b
        else:L.new(b,n.inputs[1])
    return n.outputs[0]
# colunas de janelas por (x+y), andares por z
horiz=math_('ADD',sp.outputs['X'],sp.outputs['Y']);cu=math_('MULTIPLY',horiz,.55);cz=math_('MULTIPLY',sp.outputs['Z'],.27)
fu=math_('FRACT',cu);fz=math_('FRACT',cz);wu=math_('LESS_THAN',fu,.62);wz=math_('LESS_THAN',fz,.55);win=math_('MULTIPLY',wu,wz)
cell=N.new('ShaderNodeCombineXYZ');L.new(math_('FLOOR',cu),cell.inputs[0]);L.new(math_('FLOOR',cz),cell.inputs[1]);L.new(math_('FLOOR',math_('MULTIPLY',sp.outputs['X'],.0)),cell.inputs[2])
nz=N.new('ShaderNodeTexWhiteNoise');nz.noise_dimensions='3D';L.new(cell.outputs[0],nz.inputs[0])
on=math_('GREATER_THAN',nz.outputs['Value'],.46);wl=math_('MULTIPLY',win,on)
tint=N.new('ShaderNodeTexNoise');tint.inputs['Scale'].default_value=.012;L.new(pos.outputs['Position'],tint.inputs[0])
cr=N.new('ShaderNodeValToRGB');cr.color_ramp.elements[0].color=(1,.62,.28,1);cr.color_ramp.elements[1].color=(.55,.8,1,1);L.new(tint.outputs['Fac'],cr.inputs[0])
cr.color_ramp.elements[0].position=.42;cr.color_ramp.elements[1].position=.58
L.new(cr.outputs[0],P.inputs['Emission Color']);L.new(wl,P.inputs['Emission Strength'])
mul=N.new('ShaderNodeMath');mul.operation='MULTIPLY';L.new(wl,mul.inputs[0]);mul.inputs[1].default_value=2.2;L.new(mul.outputs[0],P.inputs['Emission Strength'])
def emit(name,col,s):
    m,n,l=mk(name);b=n['Principled BSDF'];b.inputs['Base Color'].default_value=col;b.inputs['Emission Color'].default_value=col;b.inputs['Emission Strength'].default_value=s;b.inputs['Roughness'].default_value=.4;return m
def plain(name,col,met=0,r=.6,em=None):
    m,n,l=mk(name);b=n['Principled BSDF'];b.inputs['Base Color'].default_value=col;b.inputs['Metallic'].default_value=met;b.inputs['Roughness'].default_value=r
    if em:b.inputs['Emission Color'].default_value=em[0];b.inputs['Emission Strength'].default_value=em[1]
    return m
M={'fach':fm,'beam':emit('beam',(.6,.85,1,1),6),'warm':emit('warm',(1,.7,.35,1),5),'metal':plain('metal',(.35,.37,.42,1),1,.25),
 'road':plain('road',(.015,.016,.02,1),0,.35),'roadlit':emit('roadlit',(1,.78,.45,1),1.0),'grass':plain('grass',(.02,.09,.03,1),0,.9,((.1,.9,.3,1),.25)),
 'tree':plain('tree',(.03,.14,.05,1),0,.8,((.2,1,.5,1),.5)),'water':plain('water',(.0,.03,.06,1),0,.04,((.1,.5,.9,1),.15)),
 'carw':emit('carw',(1,.95,.85,1),22),'carr':emit('carr',(1,.1,.08,1),14),'carb':emit('carb',(.3,.7,1,1),18),
 'tower':plain('tower',(.04,.05,.07,1),.95,.08)}
def obj_from(bm,name,mats):
    me=bpy.data.meshes.new(name);bm.to_mesh(me);bm.free();ob=bpy.data.objects.new(name,me);bpy.context.collection.objects.link(ob)
    for m in mats:ob.data.materials.append(m)
    return ob
def box(bm,x0,x1,y0,y1,z0,z1,mi=0):
    v=[bm.verts.new(p) for p in [(x0,y0,z0),(x1,y0,z0),(x1,y1,z0),(x0,y1,z0),(x0,y0,z1),(x1,y0,z1),(x1,y1,z1),(x0,y1,z1)]]
    for f in [(0,1,2,3),(4,7,6,5),(0,4,5,1),(1,5,6,2),(2,6,7,3),(3,7,4,0)]:
        fc=bm.faces.new([v[i] for i in f]);fc.material_index=mi
def cyl(bm,cx,cy,r,z0,z1,mi=0,n=20):
    ring0=[bm.verts.new((cx+r*math.cos(a*2*math.pi/n),cy+r*math.sin(a*2*math.pi/n),z0)) for a in range(n)]
    ring1=[bm.verts.new((cx+r*math.cos(a*2*math.pi/n),cy+r*math.sin(a*2*math.pi/n),z1)) for a in range(n)]
    for a in range(n):
        f=bm.faces.new([ring0[a],ring0[(a+1)%n],ring1[(a+1)%n],ring1[a]]);f.material_index=mi
    bm.faces.new(ring1[::-1]).material_index=mi
# ---------- cidade: grade de quarteiroes com 4 distritos
B=bmesh.new();Beam=bmesh.new();Warm=bmesh.new();Road=bmesh.new();RoadLit=bmesh.new();Grass=bmesh.new();Tree=bmesh.new();Water=bmesh.new();Metal=bmesh.new()
BL=64;ST=20;R=BL+ST;NX=15;NY=26
towers=[]
for i in range(-NX,NX+1):
    for j in range(0,NY):
        cx=i*R;cy=j*R+100;d=math.hypot(cx,cy-700)
        if abs(i)<2 and 5<j<11:continue            # parque/lago central
        zone='fin' if j>12 and abs(i)<7 else ('res' if i<-3 else ('com' if i>3 else 'cult'))
        base={'fin':190,'res':85,'com':60,'cult':100}[zone]
        far=max(0.,1-j/NY*0.5)
        n=random.choice([1,1,2,2,4]) if zone!='fin' else random.choice([1,1,2])
        for k in range(n):
            if n==1:bx,by,bw,bd=cx,cy,random.uniform(BL*.5,BL*.88),random.uniform(BL*.5,BL*.88)
            else:
                bx=cx+(k%2-.5)*BL*.5;by=cy+(k//2-.5)*BL*.5;bw=random.uniform(12,BL*.22);bd=random.uniform(12,BL*.22)
            h=base*random.uniform(.35,1.5)*(1+.5*(random.random()<.12)*2)
            kind=random.random()
            z=0
            tiers=random.choice([1,2,3,4])
            for t in range(tiers):
                th=h/tiers*(1.5 if t==0 else .9)
                sw=bw*(1-.22*t);sd=bd*(1-.22*t)
                if kind<.25:cyl(B,bx,by,min(sw,sd)*.6,z,z+th)
                else:box(B,bx-sw/2,bx+sw/2,by-sd/2,by+sd/2,z,z+th)
                z+=th
                if t==tiers-1:
                    if random.random()<.55:box(Beam,bx-.8,bx+.8,by-.8,by+.8,z,z+random.uniform(15,50))
                    box(Metal,bx-sw*.3,bx+sw*.3,by-sd*.3,by+sd*.3,z,z+2.5)
                    if random.random()<.5:box(Warm,bx-sw/2-.3,bx+sw/2+.3,by-sd/2-.3,by+sd/2+.3,z-1.2,z-.4)  # faixa luminosa de coroamento
            towers.append((bx,by,z))
        # rua + faixas luminosas
        box(Road,cx-R/2,cx+R/2,cy-R/2,cy+R/2,-1,-.1)
        box(RoadLit,cx-.5,cx+.5,cy-R/2,cy+R/2,0,.15) if False else None
# avenidas luminosas (faixas no chao) e pistas elevadas
for i in range(-NX,NX+1):box(RoadLit,i*R-BL/2-ST/2-.22,i*R-BL/2-ST/2+.22,0,NY*R+100,.02,.2)
for j in range(0,NY):box(RoadLit,-NX*R-50,NX*R+50,j*R+100-BL/2-ST/2-.22,j*R+100-BL/2-ST/2+.22,.02,.2)
box(Road,-1400,1400,-400,3000,-1.4,-1.0)
# parque suspenso + lago + arvores
box(Grass,-R*1.9,R*1.9,5*R+100+10,11*R+100-10,0,3)
box(Water,-60,60,6.4*R+100,9.6*R+100,3,3.4)
for _ in range(700):
    tx=random.uniform(-R*1.8,R*1.8);ty=random.uniform(5.2*R+100,10.8*R+100)
    if abs(tx)<64 and 6.3*R+100<ty<9.7*R+100:continue
    r=random.uniform(3,6);cyl(Tree,tx,ty,r,3,3+random.uniform(9,18),0,7)
# pontes aereas entre torres
random.shuffle(towers)
for a in range(0,min(len(towers)-1,260),2):
    (x1,y1,z1),(x2,y2,z2)=towers[a],towers[a+1]
    if math.hypot(x1-x2,y1-y2)<R*1.6 and min(z1,z2)>90:
        zz=min(z1,z2)*random.uniform(.45,.8)
        if abs(x1-x2)>abs(y1-y2):box(Metal,min(x1,x2),max(x1,x2),y1-1.8,y1+1.8,zz,zz+3);box(Beam,min(x1,x2),max(x1,x2),y1-1.9,y1+1.9,zz+3,zz+3.4)
        else:box(Metal,x1-1.8,x1+1.8,min(y1,y2),max(y1,y2),zz,zz+3);box(Beam,x1-1.9,x1+1.9,min(y1,y2),max(y1,y2),zz+3,zz+3.4)
# megatorres de destaque (3) com anel luminoso
for (mx,my,mh) in [(-90,1850,520),(200,1980,640),(520,1700,430)]:
    cyl(B,mx,my,26,0,mh*.7,0,24);cyl(B,mx,my,16,mh*.7,mh,0,24);cyl(Beam,mx,my,27.5,mh*.5,mh*.5+3,0,24);cyl(Beam,mx,my,17.5,mh*.85,mh*.85+3,0,24);box(Beam,mx-.6,mx+.6,my-.6,my+.6,mh,mh+70)
obj_from(B,'torres',[M['fach']]);obj_from(Beam,'feixes',[M['beam']]);obj_from(Warm,'coroas',[M['warm']]);obj_from(Road,'ruas',[M['road']]);obj_from(RoadLit,'ruaslit',[M['roadlit']])
obj_from(Grass,'parque',[M['grass']]);obj_from(Tree,'arvores',[M['tree']]);obj_from(Water,'lago',[M['water']]);obj_from(Metal,'metal',[M['metal']])
# ---------- carros voadores: faixas de trafego em varias alturas (pares de luzes)
CW=bmesh.new();CR=bmesh.new();CB=bmesh.new()
lanes=[(z,ax,off) for z in (60,110,170,240,330) for ax in (0,1) for off in (-300,-60,180,420,700,1100,1500)]
for (z,ax,off) in lanes:
    for _ in range(9):
        t=random.uniform(-1300,1300);dr=random.choice((-1,1));jit=random.uniform(-6,6);zz=z+random.uniform(-6,6)
        x,y=(t,off+jit+dr*8) if ax==0 else (off*1.1+jit+dr*8,(t+1400)*1.0+300)
        L1=random.uniform(2.5,4.5);tgt=CW if dr==1 else CR
        if ax==0:
            box(CW if dr==1 else CR,x-1,x+1,y-.9,y+.9,zz,zz+.9) if False else None
            box(CB if random.random()<.15 else (CW if dr==1 else CR),x,x+L1*dr,y-.8,y+.8,zz,zz+.8)
        else:box(CB if random.random()<.15 else (CW if dr==1 else CR),x-.8,x+.8,y,y+L1*dr,zz,zz+.8)
obj_from(CW,'carros_b',[M['carw']]);obj_from(CR,'carros_v',[M['carr']]);obj_from(CB,'carros_a',[M['carb']])
# trem magnetico (monotrilho) iluminado
TR=bmesh.new();box(TR,-1200,1200,1180,1192,128,129.5);obj_from(TR,'trilho',[M['metal']])
TL=bmesh.new()
for k in range(6):box(TL,-300+k*38,-300+k*38+34,1181,1191,129.5,135.5)
obj_from(TL,'trem',[M['beam']])
# ---------- luz de lua + camera
bpy.ops.object.light_add(type='SUN');s=bpy.context.object;s.data.energy=.9;s.data.color=(.55,.65,1);s.rotation_euler=(math.radians(52),0,math.radians(215));s.data.angle=math.radians(2)
bpy.ops.mesh.primitive_uv_sphere_add(radius=70,location=(-260,5200,980));moon=bpy.context.object;moon.data.materials.append(emit('moon',(.95,.97,1,1),12))
bpy.ops.object.camera_add(location=(70,-250,165));cam=bpy.context.object;cam.rotation_euler=(math.radians(85.5),0,math.radians(2));cam.data.lens=20;cam.data.sensor_width=36;sc.camera=cam
cam.data.dof.use_dof=True;cam.data.dof.focus_distance=1200;cam.data.dof.aperture_fstop=11
# neblina volumetrica leve
bpy.ops.mesh.primitive_cube_add(size=1,location=(0,1500,300));fog=bpy.context.object;fog.scale=(3400,4600,700)
fm2=bpy.data.materials.new('fog');fm2.use_nodes=True;n=fm2.node_tree.nodes;n.clear();vs=n.new('ShaderNodeVolumeScatter');vs.inputs['Density'].default_value=.0016;vs.inputs['Color'].default_value=(.55,.62,.95,1);oo=n.new('ShaderNodeOutputMaterial');fm2.node_tree.links.new(vs.outputs[0],oo.inputs['Volume']);fog.data.materials.append(fm2)
sc.cycles.volume_bounces=1;sc.cycles.volume_step_rate=2.0
t=time.time();sc.render.filepath=OUT;bpy.ops.render.render(write_still=True);print('TIME',time.time()-t)
