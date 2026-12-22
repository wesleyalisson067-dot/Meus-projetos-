# Dragões: modelo com esqueleto animado (modelos/dragao.glb), renderizado quadro a quadro no Cycles com o sol e o céu da cena.
#   python dragao.py CENA QUADROS LxAxSPP PASTA      -> PASTA/d{cena}_{quadro}.npz (recorte RGBA + profundidade)
import cv2,bpy,sys,os,math,time,numpy as np,mathutils,OpenEXR
from common import *
V3=mathutils.Vector; AQUI=os.path.dirname(os.path.abspath(__file__))
# por dragão: q = pontos (x,y,distância) no quadro da câmera em tempos iguais (x,y de -1 a 1), escala, ritmo da asa, fase, tom da pele
E_=(.42,.38,.38); V_=(1,.86,.78); B_=(.62,.66,.70)
VOO={
 2:[dict(q=[(1.7,.42,20),(.42,.14,33),(-.12,.02,60),(-.22,.16,120)],esc=3.3,rit=1.05,fase=52,tom=V_),dict(q=[(-.9,.52,190),(-.6,.55,200),(-.2,.62,215),(.1,.7,230)],esc=3.4,rit=1.1,fase=90,tom=B_)],
 3:[dict(q=[(-1.7,.22,62),(-.45,.10,88),(.18,.14,140),(.5,.27,230)],esc=7.5,rit=.8,fase=10,tom=V_),dict(q=[(.9,.44,330),(.5,.42,340),(.15,.43,350),(-.2,.46,370)],esc=7,rit=.85,fase=80,tom=E_),dict(q=[(1.15,.36,380),(.8,.36,390),(.45,.38,400),(.1,.41,420)],esc=6.5,rit=.9,fase=140,tom=E_)],
 4:[dict(q=[(.6,1.9,15),(.25,.82,27),(.0,.45,52),(-.08,.34,100)],esc=2.9,rit=1.05,fase=40,tom=V_)],
 5:[dict(q=[(-1.5,.75,48),(-.5,.46,62),(.12,.36,85),(.42,.42,120)],esc=3.8,rit=.9,fase=0,tom=E_),dict(q=[(.75,.62,190),(.5,.58,200),(.25,.56,210),(.0,.56,225)],esc=3.8,rit=.95,fase=100,tom=E_)],
 6:[dict(q=[(1.6,.52,42),(.55,.50,54),(-.12,.56,74),(-.6,.74,105)],esc=3.7,rit=.9,fase=30,tom=B_)],
 7:[dict(q=[(-1.7,.50,40),(-.5,.40,58),(.15,.42,95),(.55,.55,160)],esc=4.6,rit=.9,fase=60,tom=V_),dict(q=[(1.1,.50,260),(.7,.52,270),(.3,.56,285),(-.1,.62,300)],esc=5,rit=.95,fase=0,tom=E_),dict(q=[(1.35,.42,300),(.95,.44,310),(.55,.48,325),(.15,.54,340)],esc=4.6,rit=1.,fase=120,tom=B_),dict(q=[(-.2,.35,420),(-.35,.36,420),(-.5,.38,420),(-.65,.41,420)],esc=5,rit=.95,fase=170,tom=E_)],
 8:[dict(q=[(-.12,.16,190),(-.02,.15,112),(.10,.22,52),(.95,.80,13)],esc=3.5,rit=1.,fase=10,tom=B_),dict(q=[(.5,.42,330),(.42,.44,320),(.34,.46,310),(.24,.48,300)],esc=4,rit=.95,fase=110,tom=E_)],
 9:[dict(q=[(-1.8,.10,20),(-.45,.12,33),(.05,.20,62),(-.02,.36,130)],esc=3.4,rit=.95,fase=0,tom=E_),dict(q=[(.6,.66,300),(.4,.64,310),(.2,.63,320),(.0,.64,330)],esc=4.4,rit=1.,fase=70,tom=E_)],
 10:[dict(q=[(.10,.20,170),(.04,.17,100),(-.10,.22,46),(-1.0,.85,12)],esc=3.2,rit=1.05,fase=50,tom=V_),dict(q=[(-.6,.5,300),(-.35,.5,300),(-.1,.52,300),(.15,.55,300)],esc=4,rit=1.,fase=140,tom=B_)],
}
# dragões pousados: x na tela, distância, escala, giro em relação à câmera, fase, pedestal (raio, altura) ou 'torre'/'ilha' (em cima de algo da cena)
POUSO={2:(-.36,42,4.6,.8,0,(5.5,4.5)),3:(.30,222,17.,-.7,30,(19.,16.)),4:(.0,23,2.6,.75,60,(2.7,2.6)),5:(.10,34,3.3,-.9,10,(3.4,2.2)),6:(.10,24,2.9,.8,40,(2.9,2.2)),7:(0,0,13.,.9,20,'ilha'),8:(0,0,5.4,.75,50,'torre'),9:(.16,42,4.6,-.8,0,(5.,4.5)),10:(.13,26,3.3,-.8,70,(3.4,3.2))}
TOM2={2:(2.0,1.25,.95),3:(2.2,1.3,.85),4:(1.3,1.5,1.0),5:(1.7,1.3,1.2),6:(1.3,1.6,1.8),7:(2.0,1.35,1.0),8:(1.3,1.5,1.6),9:(1.7,1.0,.85),10:(1.7,1.4,1.2)}
def onde(s): # posição (x,y) e giro do dragão pousado
    x,d,e,g,_,_=POUSO[s]; c=cam(s,DUR[s]*.5); f=c[9:11]/np.linalg.norm(c[9:11]); r=c[3:5]/np.linalg.norm(c[3:5]); p=c[:2]+f*d+r*x*d*c[13]
    if s==8: p=np.array([-9.,98.])
    if s==7: p=np.array([-26.,-62.])
    v=c[:2]-p; return float(p[0]),float(p[1]),math.atan2(v[0],-v[1])+g
def pousado(s,z): # modelo com esqueleto, respirando; olha para -Y
    a0=set(bpy.data.objects); ac0=set(bpy.data.actions); bpy.ops.import_scene.gltf(filepath=AQUI+'/modelos/dragao-pousado.glb'); nv=[o for o in bpy.data.objects if o not in a0]
    for o in list(nv):
        if o.name.startswith('Icosphere'): nv.remove(o); bpy.data.objects.remove(o)
    arm=[o for o in nv if o.type=='ARMATURE'][0]; act=[a for a in bpy.data.actions if a not in ac0 and 'Idle Stand' in a.name][0]; pai=bpy.data.objects.new('pouso',None); bpy.context.scene.collection.objects.link(pai)
    for o in nv:
        if o.parent is None: o.parent=pai
    ad=arm.animation_data or arm.animation_data_create(); ad.action=None
    for tr in list(ad.nla_tracks): ad.nla_tracks.remove(tr)
    st=ad.nla_tracks.new().strips.new('v',0,act); st.use_animated_time=False
    if act.slots: st.action_slot=act.slots[0]
    st.repeat=8; st.frame_start=-(POUSO[s][4]+100); st.extrapolation='HOLD'
    for m in {m for o in nv if o.type=='MESH' for m in o.data.materials if m}:
        N,K=m.node_tree.nodes,m.node_tree.links
        for p in [n for n in N if n.type=='BSDF_PRINCIPLED']:
            i=p.inputs['Base Color']
            if i.links: q=N.new('ShaderNodeMix');q.data_type='RGBA';q.blend_type='MULTIPLY';q.inputs[0].default_value=1;K.new(i.links[0].from_socket,q.inputs[6]);q.inputs[7].default_value=(*TOM2[s],1);K.new(q.outputs[2],i)
    x,y,g=onde(s); e=POUSO[s][2]; pai.location=(x,y,z-.02*e); pai.rotation_euler=(0,0,g); pai.scale=(e,)*3; bpy.context.view_layer.update(); return pai,[o for o in nv if o.type=='MESH']
def mundo(s,q): # pontos da tela -> mundo, seguindo a câmera
    r=[]
    for k,(x,y,d) in enumerate(q): c=cam(s,DUR[s]*k/(len(q)-1)); r.append(tuple(c[:3]+c[9:12]*d+c[3:6]*(x*d*c[13])+c[6:9]*(y*d*c[12])))
    return r
def curva(P,u): # Catmull-Rom
    P=[np.array(q,float) for q in P]; P=[2*P[0]-P[1]]+P+[2*P[-1]-P[-2]]; n=len(P)-3; x=min(max(u,-.2),1.2)*n; i=int(min(max(math.floor(x),0),n-1)); f=x-i; a,b,c,d=P[i:i+4]
    return .5*(2*b+(c-a)*f+(2*a-5*b+4*c-d)*f*f+(3*b-a-3*c+d)*f**3)
def pele(m,tom):
    N,K=m.node_tree.nodes,m.node_tree.links; p=[n for n in N if n.type=='BSDF_PRINCIPLED'][0]; out=[n for n in N if n.type=='OUTPUT_MATERIAL'][0]
    bc=p.inputs['Base Color']; src=bc.links[0].from_socket
    mx=N.new('ShaderNodeMix');mx.data_type='RGBA';mx.blend_type='MULTIPLY';mx.inputs[0].default_value=1;K.new(src,mx.inputs[6]);mx.inputs[7].default_value=(*tom,1)
    uv=N.new('ShaderNodeUVMap'); v=N.new('ShaderNodeTexVoronoi');v.feature='DISTANCE_TO_EDGE';v.inputs['Scale'].default_value=150;K.new(uv.outputs[0],v.inputs['Vector'])  # escamas finas
    nz=N.new('ShaderNodeTexNoise');nz.inputs['Scale'].default_value=24;nz.inputs['Detail'].default_value=8;K.new(uv.outputs[0],nz.inputs['Vector'])
    r=N.new('ShaderNodeMapRange');r.inputs[2].default_value=.28;K.new(v.outputs[0],r.inputs[0]); 
    vr=N.new('ShaderNodeMapRange');vr.inputs[1].default_value=.3;vr.inputs[2].default_value=.7;vr.inputs[3].default_value=.62;vr.inputs[4].default_value=1.22;K.new(nz.outputs[0],vr.inputs[0])
    m2=N.new('ShaderNodeMix');m2.data_type='RGBA';m2.blend_type='MULTIPLY';m2.inputs[0].default_value=1;K.new(mx.outputs[2],m2.inputs[6]);K.new(vr.outputs[0],m2.inputs[7]);K.new(m2.outputs[2],bc)
    b=N.new('ShaderNodeBump');b.inputs['Strength'].default_value=.35;b.inputs['Distance'].default_value=.02;K.new(r.outputs[0],b.inputs['Height']); nl=p.inputs['Normal'].links
    if nl: K.new(nl[0].from_socket,b.inputs['Normal'])
    K.new(b.outputs[0],p.inputs['Normal'])
    for q in list(p.inputs['Roughness'].links): K.remove(q)
    rr=N.new('ShaderNodeMapRange');rr.inputs[3].default_value=.42;rr.inputs[4].default_value=.72;K.new(nz.outputs[0],rr.inputs[0]);K.new(rr.outputs[0],p.inputs['Roughness'])
    for q in list(p.inputs['Metallic'].links): K.remove(q)
    p.inputs['Metallic'].default_value=0
    # membrana: só onde a pele é fina (atributo) a luz atravessa
    at=N.new('ShaderNodeAttribute');at.attribute_name='fina'; tr=N.new('ShaderNodeBsdfTranslucent'); m3=N.new('ShaderNodeMix');m3.data_type='RGBA';m3.blend_type='MULTIPLY';m3.inputs[0].default_value=1;K.new(m2.outputs[2],m3.inputs[6]);m3.inputs[7].default_value=(2.2,1.15,.75,1);K.new(m3.outputs[2],tr.inputs[0])
    mu=N.new('ShaderNodeMath');mu.operation='MULTIPLY';mu.inputs[1].default_value=.45;K.new(at.outputs['Fac'],mu.inputs[0]); ms=N.new('ShaderNodeMixShader');K.new(mu.outputs[0],ms.inputs[0]);K.new(p.outputs[0],ms.inputs[1]);K.new(tr.outputs[0],ms.inputs[2])
    # recorte das pontas rasgadas
    a=p.inputs['Alpha']; fin=ms.outputs[0]
    if a.links: tp=N.new('ShaderNodeBsdfTransparent');m4=N.new('ShaderNodeMixShader');K.new(a.links[0].from_socket,m4.inputs[0]);K.remove(a.links[0]);a.default_value=1;K.new(tp.outputs[0],m4.inputs[1]);K.new(fin,m4.inputs[2]);fin=m4.outputs[0]
    K.new(fin,out.inputs[0])
def dragao(k,d):
    a0=set(bpy.data.objects); ac0=set(bpy.data.actions); bpy.ops.import_scene.gltf(filepath=AQUI+'/modelos/dragao.glb'); nv=[o for o in bpy.data.objects if o not in a0]
    for o in list(nv):
        if o.name.startswith('Icosphere'): nv.remove(o); bpy.data.objects.remove(o)
    arm=[o for o in nv if o.type=='ARMATURE'][0]; act=[a for a in bpy.data.actions if a not in ac0][0]
    pai=bpy.data.objects.new(f'voo{k}',None); bpy.context.scene.collection.objects.link(pai); pai.rotation_mode='QUATERNION'
    aj=bpy.data.objects.new(f'aj{k}',None); bpy.context.scene.collection.objects.link(aj); aj.parent=pai; aj.location=(0,0,-3.6)
    for o in nv:
        if o.parent is None: o.parent=aj
    for o in nv:
        if o.type=='MESH':
            me=o.data
            # espessura: raio para dentro da malha; onde é fino é membrana
            bv=mathutils.bvhtree.BVHTree.FromPolygons([v.co for v in me.vertices],[p.vertices for p in me.polygons]); lim=max(o.dimensions)/max(o.scale)*.0; L_=[]
            dim=max((max(v.co[i] for v in me.vertices)-min(v.co[i] for v in me.vertices)) for i in range(3))
            for v in me.vertices: h=bv.ray_cast(v.co-v.normal*dim*2e-4,-v.normal,dim*.2); L_.append(1. if h[0] is not None and h[3]<dim*.006 else 0.)
            at=me.attributes.new('fina','FLOAT','POINT'); at.data.foreach_set('value',L_); print('fina',sum(L_)/len(L_))
            sb=o.modifiers.new('s','SUBSURF');sb.levels=1;sb.render_levels=1;sb.boundary_smooth='PRESERVE_CORNERS';bpy.context.view_layer.objects.active=o;bpy.ops.object.modifier_move_to_index(modifier='s',index=0);bpy.ops.object.modifier_apply(modifier='s')
            for m in me.materials: pele(m,d['tom'])
    ad=arm.animation_data or arm.animation_data_create(); ad.action=None
    for tr in list(ad.nla_tracks): ad.nla_tracks.remove(tr)
    tk=ad.nla_tracks.new(); st=tk.strips.new('v',0,act); st.use_animated_time=False
    if act.slots: st.action_slot=act.slots[0]
    f0,f1=act.frame_range; st.scale=1/d['rit']; st.repeat=8; st.frame_start=-(d['fase']+200)/d['rit']; st.extrapolation='HOLD'
    return pai
def pose(pai,d,s,fr):
    u=fr/FPS/DUR[s]; e=.004; p=curva(d['p'],u); v=(curva(d['p'],u+e)-curva(d['p'],u-e))/(2*e); w=curva(d['p'],u+.04)-2*p+curva(d['p'],u-.04)
    f=V3(v).normalized(); r=f.cross(V3((0,0,1))).normalized(); la=float(np.dot(w,r))/.0016/np.dot(v,v)*np.linalg.norm(v)
    ang=math.atan(d.get('incl',1.1)*la/max(np.linalg.norm(v),1e-3)); up=r.cross(f); up=(up*math.cos(ang)+r*math.sin(ang)).normalized(); x=f.cross(up)
    M=mathutils.Matrix((x,f,up)).transposed()@mathutils.Matrix.Rotation(math.pi,3,'Z')  # o modelo olha para -Y
    pai.location=V3(p); pai.rotation_quaternion=M.to_quaternion(); pai.scale=(d['esc'],)*3
if __name__=='__main__':
    s=int(sys.argv[1]); FR=[int(x) for x in sys.argv[2].split(',')]; W,H,SPP=map(int,sys.argv[3].split('x')); out=sys.argv[4]
    sc=bpy.context.scene
    for o in list(bpy.data.objects): bpy.data.objects.remove(o)
    sc.render.fps=FPS; DS=[dict(d,p=mundo(s,d['q'])) for d in VOO[s]]; PA=[dragao(k,d) for k,d in enumerate(DS)]; zp=f'{out}/pouso{s}.txt'; os.path.exists(zp) and pousado(s,float(open(zp).read())); N=round(DUR[s]*FPS)
    co=bpy.data.objects.new('c',bpy.data.cameras.new('c')); sc.collection.objects.link(co); sc.camera=co; cd=co.data; cd.sensor_fit='VERTICAL'; cd.clip_start=.05; cd.clip_end=20000; co.rotation_mode='QUATERNION'; cd.angle_y=math.radians(FOV[s])
    def camera(fr):
        c=cam(s,fr/FPS); return mathutils.Matrix([[c[3],c[6],-c[9],c[0]],[c[4],c[7],-c[10],c[1]],[c[5],c[8],-c[11],c[2]],[0,0,0,1]])
    for fr in range(-2,N+3):
        for q,d in zip(PA,DS):
            pose(q,d,s,fr)
            for c in('location','rotation_quaternion'): q.keyframe_insert(c,frame=fr)
        m=camera(fr); co.location=m.to_translation(); co.rotation_quaternion=m.to_quaternion()
        for c in('location','rotation_quaternion'): co.keyframe_insert(c,frame=fr)
    # mesma luz da cena
    sd_,sc_,se_=luz(s); w=bpy.data.worlds.new('w');sc.world=w;w.use_nodes=True;t=w.node_tree;e=equi(s);im=bpy.data.images.new('e',e.shape[1],e.shape[0],float_buffer=True,alpha=False);im.colorspace_settings.name='Linear Rec.709';im.pixels.foreach_set(e.ravel());im.update()
    en=t.nodes.new('ShaderNodeTexEnvironment');en.image=im;bg=next(n for n in t.nodes if n.type=='BACKGROUND');t.links.new(en.outputs[0],bg.inputs[0]);bg.inputs[1].default_value=CEUF.get(s,1.)
    l=bpy.data.lights.new('s','SUN');l.color=sc_.tolist();l.energy=se_;l.angle=.02;o=bpy.data.objects.new('s',l);o.rotation_euler=V3(sd_.tolist()).to_track_quat('Z','Y').to_euler();sc.collection.objects.link(o)
    ch=bpy.data.materials.new('chao');ch.use_nodes=True;pb=[n for n in ch.node_tree.nodes if n.type=='BSDF_PRINCIPLED'][0];pb.inputs['Base Color'].default_value={2:(.02,.12,.14,1),3:(.22,.12,.07,1),7:(.05,.10,.08,1),8:(.02,.09,.11,1),9:(.03,.02,.02,1),10:(.10,.07,.06,1)}.get(s,(.05,.06,.03,1))
    if s==9: pb.inputs['Emission Color'].default_value=(1,.22,.03,1);pb.inputs['Emission Strength'].default_value=1.1  # a lava ilumina a barriga
    me=bpy.data.meshes.new('g');z0={2:0,3:-62,9:-3.2,7:-6,8:0}.get(s,-.5);me.from_pydata([(-3e3,-3e3,z0),(3e3,-3e3,z0),(3e3,3e3,z0),(-3e3,3e3,z0)],[],[(0,1,2,3)]);me.materials.append(ch);go=bpy.data.objects.new('g',me);go.visible_camera=False;sc.collection.objects.link(go)
    sc.render.engine='CYCLES';y=sc.cycles;y.samples=SPP;y.use_adaptive_sampling=True;y.adaptive_threshold=.05;y.use_denoising=True;y.denoiser='OPENIMAGEDENOISE';y.denoising_prefilter='FAST';y.max_bounces=4;y.transparent_max_bounces=12;y.sample_clamp_indirect=4
    sc.render.film_transparent=True;sc.render.resolution_x=W;sc.render.resolution_y=H;sc.render.use_persistent_data=True;sc.render.use_motion_blur=True;sc.render.motion_blur_shutter=.5;sc.view_layers[0].use_pass_z=True
    f=sc.render.image_settings;f.media_type='MULTI_LAYER_IMAGE';f.file_format='OPEN_EXR_MULTILAYER';f.color_depth='32';f.exr_codec='ZIP'
    for fr in FR:
        fn=f'{out}/d{s}_{fr:04d}.npz'
        if os.path.exists(fn): continue
        t1=time.time(); sc.frame_set(fr); dg=bpy.context.evaluated_depsgraph_get(); mi=co.matrix_world.inverted(); ty=math.tan(cd.angle_y/2); P=[]
        for o in sc.objects:
            if o.type=='MESH' and o.name!='g':
                ev=o.evaluated_get(dg); m_=ev.to_mesh(); a=np.empty(len(m_.vertices)*3,np.float32); m_.vertices.foreach_get('co',a); M=np.array(mi@ev.matrix_world); a=a.reshape(-1,3)@M[:3,:3].T+M[:3,3]; P.append(a); ev.to_mesh_clear()
        P=np.concatenate(P); P=P[P[:,2]<-.3]; bx=None
        if len(P): x=P[:,0]/-P[:,2]/(ty*W/H)*.5+.5; yy=P[:,1]/-P[:,2]/ty*.5+.5; k_=(x>-.3)&(x<1.3)&(yy>-.3)&(yy<1.3); x,yy=x[k_],yy[k_]; bx=(max(0,x.min()-.03),max(0,yy.min()-.02),min(1,x.max()+.03),min(1,yy.max()+.02)) if len(x) else None
        if bx is None or bx[2]<=bx[0] or bx[3]<=bx[1]: np.savez(fn,c=np.zeros((1,1,4),np.float16),z=np.full((1,1),1e9,np.float32),b=(0,0)); continue
        r=sc.render; r.use_border=True;r.use_crop_to_border=True;r.border_min_x,r.border_min_y,r.border_max_x,r.border_max_y=bx
        ex=os.path.abspath(f'{out}/d{s}_{os.getpid()}.exr'); r.filepath=ex; bpy.ops.render.render(write_still=True)
        with OpenEXR.File(ex) as F_: chs={k:v.pixels for p_ in F_.parts for k,v in p_.channels.items()}
        c=chs[[k for k in chs if 'Combined' in k][0]]; z=chs[[k for k in chs if 'Depth' in k or k.endswith('.Z')][0]]; z=z[...,0] if z.ndim==3 else z; os.remove(ex)
        # bordas borradas ficam sem profundidade: usa a do vizinho
        zz=np.where(z>1e8,0,z).astype(np.float32); kk=np.ones((3,3)); 
        for _ in range(40): g=cv2.dilate(zz,np.ones((3,3),np.uint8)); zz=np.where(zz==0,g,zz)
        zz[zz==0]=np.median(z[z<1e8]) if (z<1e8).any() else 1e9
        h_,w_=z.shape; x0=round(bx[0]*W); y0=H-round(bx[1]*H)-h_; np.savez(fn[:-4]+'.tmp.npz',c=c.astype(np.float16),z=zz,b=(max(0,min(x0,W-w_)),max(0,min(y0,H-h_)))); os.rename(fn[:-4]+'.tmp.npz',fn); print('DRAGAO',s,fr,c.shape,round(time.time()-t1,1),flush=True)
