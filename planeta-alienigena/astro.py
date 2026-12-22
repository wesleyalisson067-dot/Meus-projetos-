# Astronautas explorando: andam, param e acenam ao fundo, com sombra no chão da cena.
#   python astro.py CENA QUADROS LxAxSPP PASTA      -> PASTA/a{cena}_{quadro}.npz (depois de real.py, na mesma pasta)
import cv2,bpy,sys,os,math,time,glob,numpy as np,mathutils,OpenEXR
from common import *
V3=mathutils.Vector; AQUI=os.path.dirname(os.path.abspath(__file__))
# p = início (x,y[,z]), r = para onde anda ou olha (x,y), acao, e = altura/1,9 m, f = fase; com z: em cima de pedra (altura fixa ou chão visto na foto da cena)
A_='moon_walk'; I_='idle'; W_='wave'
EXP={}
exec(open(AQUI+'/astro_lugares.py').read())
LAMP={6:(5.,8.),9:(3.,6.),5:(0.,3.)}  # lanterna: luz (W), brilho
LUZ={2:(.30,.60),3:(.30,.60),4:(.35,.55),5:(.8,.6),6:(.6,.6),7:(.6,.7),8:(1.,1.),9:(.5,.7),10:(.8,.6)}  # sol e céu que chegam até eles (sombra das árvores e paredões)
def importa():
    a0=set(bpy.data.objects); ac0=set(bpy.data.actions); bpy.ops.import_scene.gltf(filepath=AQUI+'/modelos/astronauta.glb'); nv=[o for o in bpy.data.objects if o not in a0]
    for o in list(nv):
        if o.name.startswith('Icosphere'): nv.remove(o); bpy.data.objects.remove(o)
    for m in {m for o in nv if o.type=='MESH' for m in o.data.materials if m}: # tecido usado, menos branco
        N,K=m.node_tree.nodes,m.node_tree.links
        for p in [n for n in N if n.type=='BSDF_PRINCIPLED']:
            i=p.inputs['Base Color']
            if i.links: q=N.new('ShaderNodeMix');q.data_type='RGBA';q.blend_type='MULTIPLY';q.inputs[0].default_value=1;K.new(i.links[0].from_socket,q.inputs[6]);q.inputs[7].default_value=(.72,.70,.66,1);K.new(q.outputs[2],i)
    return nv,[o for o in nv if o.type=='ARMATURE'][0],{a.name.split('.')[0]:a for a in bpy.data.actions if a not in ac0}
def acao(arm,act,ini,vel):
    ad=arm.animation_data or arm.animation_data_create(); ad.action=None
    for t in list(ad.nla_tracks): ad.nla_tracks.remove(t)
    st=ad.nla_tracks.new().strips.new('v',0,act); st.use_animated_time=False
    if act.slots: st.action_slot=act.slots[0]
    st.scale=1/vel; st.repeat=12; st.frame_start=ini; st.extrapolation='HOLD'
_P=None
def passo(ms,act): # deslocamento por quadro do ciclo, tirado do pé que está no chão
    global _P
    if _P is None:
        n=int(act.frame_range[1]); pr=None; V=[]
        for f in range(0,n+1,2):
            bpy.context.scene.frame_set(f); dg=bpy.context.evaluated_depsgraph_get(); P=[]
            for o in ms: e=o.evaluated_get(dg); m=e.to_mesh(); v=np.empty(len(m.vertices)*3); m.vertices.foreach_get('co',v); M=np.array(e.matrix_world); P.append(v.reshape(-1,3)@M[:3,:3].T+M[:3,3]); e.to_mesh_clear()
            P=np.concatenate(P)
            if pr is not None: k=(P[:,2]<.12)&(pr[:,2]<.12); V.append(max(0,float(np.median((P-pr)[k,1])))/2 if k.any() else 0)
            pr=P
        _P=np.concatenate([[0],np.cumsum(np.repeat(V,2))])
    return _P
if __name__=='__main__':
    s=int(sys.argv[1]); FR=[int(x) for x in sys.argv[2].split(',')]; W,H,SPP=map(int,sys.argv[3].split('x')); out=sys.argv[4]; sc=bpy.context.scene
    for o in list(bpy.data.objects): bpy.data.objects.remove(o)
    sc.render.fps=FPS; N=round(DUR[s]*FPS); G=EXP.get(s,[])
    if not G: sys.exit()
    # superfície vista pela câmera num quadro-chave do meio: recebe a sombra e dá a altura das pedras
    K=sorted(glob.glob(f'{out}/k{s}_[0-9][0-9][0-9][0-9].npz')); kf=min(K,key=lambda f:abs(int(f[-8:-4])-N//2)); d_=np.load(kf); z_,c=d_['z'],d_['cam']; q=max(1,z_.shape[1]//540); hh,ww=z_.shape; z_=z_[q//2::q,q//2::q]; vv,uu=np.mgrid[:z_.shape[0],:z_.shape[1]]; uu=(uu*q+q//2+.5)/ww*2-1; vv=1-(vv*q+q//2+.5)/hh*2
    PT=c[:3]+z_[...,None]*(c[9:12]+c[3:6]*(uu*c[13])[...,None]+c[6:9]*(vv*c[12])[...,None])
    def chao(x,y,z,e):
        if z is None: return h1(s,x,y)
        k=(np.hypot(PT[...,0]-x,PT[...,1]-y)<.45*e+.002*np.median(z_[z_<1e8]))&(np.abs(PT[...,2]-z)<1.3*e); return float(np.percentile(PT[k][:,2],80)) if k.sum()>3 else z
    cat=[]; tudo=[]
    for i,g in enumerate(G):
        nv,arm,AC=importa(); ms=[o for o in nv if o.type=='MESH']; tudo+=ms; vel=1.55 if g['acao']==A_ else 1.; act=AC[g['acao']]
        if g['acao']==A_: acao(arm,act,0,1.); D=passo(ms,act); n=len(D)-1
        acao(arm,act,-g['f']-act.frame_range[1]/vel*2,vel); pai=bpy.data.objects.new(f'as{i}',None); sc.collection.objects.link(pai)
        for o in nv:
            if o.parent is None: o.parent=pai
        e=g['e']*1.9/2.85; pai.scale=(e,)*3; x,y=g['p'][:2]; z=g['p'][2] if len(g['p'])>2 else None; r=np.array(g['r'][:2],float)-(x,y); L0=np.linalg.norm(r); r/=L0; ang=math.atan2(r[0],-r[1]); pai.rotation_euler=(0,0,ang)
        if g['acao']==A_:
            zs=[]; ps=[]; S0=None
            for fr in range(-2,N+3):
                a=(fr+g['f'])*vel+2*n; dd=(a//n)*D[-1]+np.interp(a%n,np.arange(n+1),D); S0=dd if S0 is None else S0; p=np.array((x,y))+r*(dd-S0)*e; ps.append(p); zs.append(chao(*p,z if z is None else (zs[-1] if zs else z),g['e']))
            zs=np.convolve(np.pad(zs,12,'edge'),np.ones(25)/25,'valid')
            for fr,p,h in zip(range(-2,N+3),ps,zs): pai.location=(p[0],p[1],h-.03); pai.keyframe_insert('location',frame=fr)
            cat.append((ps[0],ps[-1],float(np.mean(zs)),g['e']))
        else: h=z if g.get('fixo') else chao(x,y,z,g['e']); pai.location=(x,y,h-.03); cat.append((np.array((x,y)),np.array((x,y)),h,g['e']))
        if s in LAMP:
            lw,br=LAMP[s]; me=bpy.data.meshes.new('lp'); import bmesh; bm=bmesh.new(); bmesh.ops.create_uvsphere(bm,u_segments=12,v_segments=8,radius=.055); bm.to_mesh(me); m=bpy.data.materials.new('lp'); m.use_nodes=True; b=[q_ for q_ in m.node_tree.nodes if q_.type=='BSDF_PRINCIPLED'][0]; b.inputs['Emission Color'].default_value=(.85,.95,1,1); b.inputs['Emission Strength'].default_value=br*3; me.materials.append(m)
            for sx in(-.30,.30): o=bpy.data.objects.new('lp',me); o.parent=pai; o.location=(sx,-.30,2.48); sc.collection.objects.link(o); tudo.append(o)
            if lw: l=bpy.data.lights.new('la','POINT'); l.energy=lw; l.color=(.85,.95,1); l.shadow_soft_size=.1; o=bpy.data.objects.new('la',l); o.parent=pai; o.location=(0,-1.3,2.2); sc.collection.objects.link(o)
    # chão que só recebe sombra
    idx=np.arange(PT.shape[0]*PT.shape[1]).reshape(PT.shape[:2]); Q=np.stack([idx[:-1,:-1],idx[1:,:-1],idx[1:,1:],idx[:-1,1:]],-1); zq=np.stack([z_[:-1,:-1],z_[1:,:-1],z_[1:,1:],z_[:-1,1:]],-1); ok=(zq.max(-1)<1e8)&(np.ptp(zq,axis=-1)<zq.min(-1)*.03); pc=PT[:-1,:-1]; pr=np.zeros(ok.shape,bool)
    for a,b,h,e in cat:
        for t in np.linspace(0,1,8): p=a+(b-a)*t; pr|=(np.hypot(pc[...,0]-p[0],pc[...,1]-p[1])<7*e)&(np.abs(pc[...,2]-h)<5*e)
    Q=Q[ok&pr]; me=bpy.data.meshes.new('ch')
    if len(Q): u_,inv=np.unique(Q,return_inverse=True); me.from_pydata(PT.reshape(-1,3)[u_].tolist(),[],inv.reshape(-1,4).tolist()); co_=bpy.data.objects.new('ch',me); co_.is_shadow_catcher=True; sc.collection.objects.link(co_)
    print('ASTRO',s,[(np.round(a,1).tolist(),np.round(b,1).tolist(),round(h,1)) for a,b,h,_ in cat],'chao',len(Q),flush=True)
    co=bpy.data.objects.new('c',bpy.data.cameras.new('c')); sc.collection.objects.link(co); sc.camera=co; cd=co.data; cd.sensor_fit='VERTICAL'; cd.clip_start=.05; cd.clip_end=20000; co.rotation_mode='QUATERNION'; cd.angle_y=math.radians(FOV[s])
    for fr in range(-2,N+3):
        c=cam(s,fr/FPS); m=mathutils.Matrix([[c[3],c[6],-c[9],c[0]],[c[4],c[7],-c[10],c[1]],[c[5],c[8],-c[11],c[2]],[0,0,0,1]]); co.location=m.to_translation(); co.rotation_quaternion=m.to_quaternion()
        for k in('location','rotation_quaternion'): co.keyframe_insert(k,frame=fr)
    sd_,sc_,se_=luz(s); w=bpy.data.worlds.new('w');sc.world=w;w.use_nodes=True;t=w.node_tree;e=equi(s,1024,512);im=bpy.data.images.new('e',e.shape[1],e.shape[0],float_buffer=True,alpha=False);im.colorspace_settings.name='Linear Rec.709';im.pixels.foreach_set(e.ravel());im.update()
    en=t.nodes.new('ShaderNodeTexEnvironment');en.image=im;bg=next(n for n in t.nodes if n.type=='BACKGROUND');t.links.new(en.outputs[0],bg.inputs[0]);bg.inputs[1].default_value=CEUF.get(s,1.)*LUZ.get(s,(.6,1))[1]
    l=bpy.data.lights.new('s','SUN');l.color=sc_.tolist();l.energy=se_*LUZ.get(s,(.6,1))[0];l.angle=.012;o=bpy.data.objects.new('s',l);o.rotation_euler=V3(sd_.tolist()).to_track_quat('Z','Y').to_euler();sc.collection.objects.link(o)
    sc.render.engine='CYCLES';y=sc.cycles;y.samples=SPP;y.use_adaptive_sampling=True;y.adaptive_threshold=.05;y.use_denoising=True;y.denoiser='OPENIMAGEDENOISE';y.denoising_prefilter='FAST';y.max_bounces=3;y.transparent_max_bounces=8;y.sample_clamp_indirect=4
    sc.render.film_transparent=True;sc.render.resolution_x=W;sc.render.resolution_y=H;sc.render.use_persistent_data=True;sc.render.use_motion_blur=True;sc.render.motion_blur_shutter=.5;sc.view_layers[0].use_pass_z=True
    f=sc.render.image_settings;f.media_type='MULTI_LAYER_IMAGE';f.file_format='OPEN_EXR_MULTILAYER';f.color_depth='32';f.exr_codec='ZIP'
    for fr in FR:
        fn=f'{out}/a{s}_{fr:04d}.npz'
        if os.path.exists(fn): continue
        t1=time.time(); sc.frame_set(fr); mi=np.array(co.matrix_world.inverted()); ty=math.tan(cd.angle_y/2); B=[]
        for i,g in enumerate(G):
            p=bpy.data.objects[f'as{i}'].matrix_world.translation; h=1.9*g['e']
            for dx in(-1.5,1.5):
                for dy in(-1.5,1.5):
                    for dz in(-.25,1.15): B.append((p.x+dx*h,p.y+dy*h,p.z+dz*h))
        P=np.array(B)@mi[:3,:3].T+mi[:3,3]; P=P[P[:,2]<-.5]; bx=None
        if len(P): x=P[:,0]/-P[:,2]/(ty*W/H)*.5+.5; yy=P[:,1]/-P[:,2]/ty*.5+.5; bx=(max(0,x.min()),max(0,yy.min()),min(1,x.max()),min(1,yy.max()))
        if bx is None or bx[2]-bx[0]<.004 or bx[3]-bx[1]<.004: np.savez(fn,c=np.zeros((1,1,4),np.float16),z=np.full((1,1),1e9,np.float32),b=(0,0)); continue
        r=sc.render; r.use_border=True;r.use_crop_to_border=True;r.border_min_x,r.border_min_y,r.border_max_x,r.border_max_y=bx
        ex=os.path.abspath(f'{out}/a{s}_{os.getpid()}.exr'); r.filepath=ex; bpy.ops.render.render(write_still=True)
        with OpenEXR.File(ex) as F_: chs={k:v.pixels for p_ in F_.parts for k,v in p_.channels.items()}
        c=chs[[k for k in chs if 'Combined' in k][0]]; z=chs[[k for k in chs if 'Depth' in k or k.endswith('.Z')][0]]; z=z[...,0] if z.ndim==3 else z; os.remove(ex)
        zz=np.where(z>1e8,0,z).astype(np.float32)
        for _ in range(12): gq=cv2.dilate(zz,np.ones((3,3),np.uint8)); zz=np.where(zz==0,gq,zz)
        zz[zz==0]=1e9; zz=zz*.992-.06 # um pouco à frente, para a sombra não brigar com o chão
        h_,w_=z.shape; x0=round(bx[0]*W); y0=H-round(bx[1]*H)-h_; np.savez(fn[:-4]+'.tmp.npz',c=c.astype(np.float16),z=zz,b=(max(0,min(x0,W-w_)),max(0,min(y0,H-h_)))); os.rename(fn[:-4]+'.tmp.npz',fn); print('AST',s,fr,c.shape,round(time.time()-t1,1),flush=True)
