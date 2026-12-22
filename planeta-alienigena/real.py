# Cenas com material escaneado (Poly Haven, CC0) e luz de céu fotografado.  python real.py CENA QUADROS LxAxSPP PASTA
import sys,time,os; from assets import *; import mathutils,OpenEXR
s=int(sys.argv[1]); frames=[int(x) for x in sys.argv[2].split(',')]; W,H,SPP=[int(x) for x in sys.argv[3].split('x')]; out=sys.argv[4]
R=np.random.default_rng(100+s); sc=bpy.context.scene; T0=time.time(); col=sc.collection
for o in list(bpy.data.objects): bpy.data.objects.remove(o)
SD,SC,SE=luz(s)
def obj(me,loc=(0,0,0),rot=(0,0,0),sca=1.):
    o=bpy.data.objects.new('o',me);o.location=loc;o.rotation_euler=rot;o.scale=(sca,)*3 if np.isscalar(sca) else sca;col.objects.link(o);return o
# ---------- modelos escaneados
def tinge(me,cor,f=1.,emi=None):
    """muda a cor das folhas (não do tronco) mantendo a foto; emi = brilho próprio à noite"""
    for i,m in enumerate(me.materials):
        if not m or any(k in m.name.lower() for k in('trunk','bark','rock')): continue
        k=f'{m.name}_{cor}_{emi}'; q=bpy.data.materials.get(k[:60])
        if q is None:
            q=m.copy(); q.name=k[:60]; N,K=q.node_tree.nodes,q.node_tree.links
            for p in [n for n in N if n.type in('BSDF_PRINCIPLED','BSDF_TRANSLUCENT','BSDF_DIFFUSE')]:
                e=p.inputs.get('Base Color') or p.inputs[0]
                if e.links:
                    a=e.links[0].from_socket; bw=N.new('ShaderNodeRGBToBW');K.new(a,bw.inputs[0]); g=N.new('ShaderNodeMapRange');g.inputs[1].default_value=0;g.inputs[2].default_value=.35;g.inputs[3].default_value=0;g.inputs[4].default_value=1.;K.new(bw.outputs[0],g.inputs[0])
                    c=N.new('ShaderNodeMix');c.data_type='RGBA';c.blend_type='MULTIPLY';c.inputs[0].default_value=1;c.inputs[6].default_value=(*cor,1);K.new(g.outputs[0],c.inputs[7]); x=N.new('ShaderNodeMix');x.data_type='RGBA';x.inputs[0].default_value=f;K.new(a,x.inputs[6]);K.new(c.outputs[2],x.inputs[7]);K.new(x.outputs[2],e)
                    if emi and p.type=='BSDF_PRINCIPLED': K.new(x.outputs[2],p.inputs['Emission Color']);p.inputs['Emission Strength'].default_value=emi
        me.materials[i]=q
    return me
_g=0
def A(n,pad=None,lod=None,cor=None,f=1.,emi=None,junto=False):
    """malhas do modelo n cujo nome contém pad; base em z=0 e centro em x,y"""
    global _g
    c=bpy.data.collections.new(n) # só carrega o que vai usar (os modelos completos não cabem na memória)
    with bpy.data.libraries.load(f'{AT}/{n}/{n}.blend') as (a,b): b.objects=[o for o in a.objects if (pad is None or any(p in o for p in pad.split('|'))) and (lod is None or o.endswith('LOD%d'%lod))]
    for o in b.objects:
        if o: c.objects.link(o)
    col.children.link(c); bpy.context.view_layer.update(); L_=[o for o in c.objects if o.type=='MESH' and (pad is None or any(p in o.name for p in pad.split('|'))) and (lod is None or o.name.endswith('LOD%d'%lod))]; r=[]; dg=bpy.context.evaluated_depsgraph_get()
    for o in L_:
        me=bpy.data.meshes.new_from_object(o.evaluated_get(dg),depsgraph=dg); M=o.matrix_world.copy(); v=np.empty(len(me.vertices)*3,np.float32); 
        if not len(v): continue
        M.translation=(0,0,0); me.transform(M); me.vertices.foreach_get('co',v); v=v.reshape(-1,3); ct=(v.min(0)+v.max(0))/2; ct[2]=np.percentile(v[:,2],.5) if len(v)>50 else v[:,2].min(); me.transform(mathutils.Matrix.Translation((-float(ct[0]),-float(ct[1]),-float(ct[2])))); 
        if cor: tinge(me,cor,f,emi)
        r.append(me)
    assert r,(n,pad,lod,[o.name for o in c.objects][:40])
    for o in list(c.objects): bpy.data.objects.remove(o)
    bpy.data.collections.remove(c); return r
def limpa(): 
    for c in list(bpy.data.collections):
        for o in list(c.objects): bpy.data.objects.remove(o)
        bpy.data.collections.remove(c)
    bpy.data.orphans_purge(do_recursive=True)
def tapete(ms,n,tam,g0,g1,sd,tilt=.12):
    """junta n plantas pequenas num quadrado de 'tam' metros (uma malha só, instanciada depois)"""
    r=np.random.default_rng(sd); O=[]
    for q in range(n):
        a=r.random()*6.28; o=obj(ms[r.integers(len(ms))],((r.random()-.5)*tam,(r.random()-.5)*tam,0),(r.normal()*tilt,r.normal()*tilt,a),g0*(g1/g0)**r.random()); O.append(o)
    bpy.ops.object.select_all(action='DESELECT')
    for o in O: o.data=o.data.copy() if o is O[0] else o.data; o.select_set(True)
    bpy.context.view_layer.objects.active=O[0]; bpy.ops.object.join(); o=O[0]; bpy.ops.object.transform_apply(location=True,rotation=True,scale=True); me=o.data; bpy.data.objects.remove(o); return me
def lados(M_): return max(max(v.co[i] for v in M_.vertices)-min(v.co[i] for v in M_.vertices) for i in range(3))
# ---------- chão com textura fotografada (projeção em caixa, duas escalas para não repetir)
def foto(name,plano,ingreme,ep,ei,corte=(.62,.80),tp=(1,1,1),ti=(1,1,1),topo=None,et=4,molh=None,rel=.5,sat=1.):
    x,t,N,K=mat(name); g=N.new('ShaderNodeNewGeometry'); pos=g.outputs['Position']; sp=N.new('ShaderNodeSeparateXYZ');K.new(g.outputs['Normal'],sp.inputs[0]); pz=N.new('ShaderNodeSeparateXYZ');K.new(pos,pz.inputs[0])
    def cam_(tx,esc):
        r=[]
        for tipo in('Diffuse','Rough','Displacement'):
            fn=f'{AT}/tex/{tx}_{tipo}.jpg'; im=bpy.data.images.load(fn,check_existing=True)
            if tipo!='Diffuse': im.colorspace_settings.name='Non-Color'
            S_=[]
            for k,(e,of) in enumerate(((esc,0),(esc*4.7,.37))):
                mp=N.new('ShaderNodeMapping');mp.inputs['Scale'].default_value=(1/e,)*3;mp.inputs['Location'].default_value=(of,of*1.7,of*.6);mp.inputs['Rotation'].default_value=(0,0,.5*k);K.new(pos,mp.inputs[0]); i=N.new('ShaderNodeTexImage');i.image=im;i.projection='BOX';i.projection_blend=.25;K.new(mp.outputs[0],i.inputs[0]);S_.append(i.outputs[0])
            r.append(mixc(N,K,mk,S_[0],S_[1]))
        return r
    n1=noi(N,K,pos,.9/ep,4,.6); mk=mr(N,K,n1,.40,.60,.12,.80); n0=noi(N,K,pos,.12/ep,5,.6)
    a,b=cam_(plano,ep),cam_(ingreme,ei)
    nz=mth(N,K,'ADD',sp.outputs[2],mth(N,K,'MULTIPLY',mth(N,K,'SUBTRACT',b[2],.5),.35)); fl=mr(N,K,nz,*corte)
    a[0]=mixc(N,K,1.,a[0],tp,'MULTIPLY'); b[0]=mixc(N,K,1.,b[0],ti,'MULTIPLY')
    c,ro,h=[mixc(N,K,fl,v,u) for u,v in zip(a,b)]
    if topo: q=cam_(topo,et); ft=mth(N,K,'MULTIPLY',mr(N,K,nz,.72,.9),mr(N,K,n0,.42,.55)); c,ro,h=[mixc(N,K,ft,v,u) for u,v in zip(q,(c,ro,h))]
    c=mixc(N,K,1.,c,mixc(N,K,mr(N,K,n0,.3,.7),(.72,.72,.74),(1.2,1.17,1.12)),'MULTIPLY')
    if sat!=1: hs=N.new('ShaderNodeHueSaturation');hs.inputs['Saturation'].default_value=sat;K.new(c,hs.inputs['Color']);c=hs.outputs[0]
    p=N.new('ShaderNodeBsdfPrincipled')
    if molh is not None: w=mr(N,K,mth(N,K,'ADD',pz.outputs[2],mth(N,K,'MULTIPLY',n1,-ep*.3)),molh,molh+ep*.25,1,0);c=mixc(N,K,mth(N,K,'MULTIPLY',w,.62),c,(.01,.01,.01));ro=mixc(N,K,mth(N,K,'MULTIPLY',w,.8),ro,(.12,.12,.12))
    K.new(c,p.inputs['Base Color']);K.new(ro,p.inputs['Roughness']);p.inputs['Specular IOR Level'].default_value=.35
    bp=N.new('ShaderNodeBump');bp.inputs['Strength'].default_value=rel;bp.inputs['Distance'].default_value=.12*ep;K.new(h,bp.inputs['Height']);K.new(bp.outputs[0],p.inputs['Normal']); o=N.new('ShaderNodeOutputMaterial');K.new(p.outputs[0],o.inputs[0]);return x
def agua(name,fundo,raso,onda,esc,espuma=0.,rug=.03,rep=.55):
    x,t,N,K=mat(name);g=N.new('ShaderNodeNewGeometry');pos=g.outputs['Position'];mp=N.new('ShaderNodeMapping');mp.inputs['Scale'].default_value=(1,.6,1);mp.inputs['Rotation'].default_value=(0,0,.4);K.new(pos,mp.inputs[0]);cd=N.new('ShaderNodeCameraData');vd=cd.outputs['View Distance']
    n=mth(N,K,'ADD',mth(N,K,'ADD',noi(N,K,mp.outputs[0],.22/esc,3,.5,.4),mth(N,K,'MULTIPLY',noi(N,K,mp.outputs[0],1.3/esc,4,.55,.6),.30)),mth(N,K,'MULTIPLY',noi(N,K,mp.outputs[0],6./esc,4,.6),mr(N,K,vd,10,120,.07,.0)))
    a=N.new('ShaderNodeAttribute');a.attribute_name='a';d=a.outputs['Fac'];c=mixc(N,K,mr(N,K,mth(N,K,'ADD',d,mth(N,K,'MULTIPLY',noi(N,K,pos,.05/esc,5),.25)),.12,1.05),raso,fundo);p=N.new('ShaderNodeBsdfPrincipled');p.inputs['IOR'].default_value=1.33;ro=rug
    if espuma: 
        f=noi(N,K,pos,.45/esc,9,.68,1.2);e=mth(N,K,'MULTIPLY',mr(N,K,mth(N,K,'ADD',d,mth(N,K,'MULTIPLY',f,-.55)),-.30,.02,1,0),espuma);e=mth(N,K,'MAXIMUM',e,mth(N,K,'MULTIPLY',mr(N,K,mth(N,K,'MULTIPLY',f,noi(N,K,mp.outputs[0],.05/esc,3)),.33,.42),.55*espuma));c=mixc(N,K,e,c,(.80,.83,.84));K.new(mr(N,K,e,0,1,rug,.8),p.inputs['Roughness'])
    else: K.new(mr(N,K,vd,20,400,rug,rug+.09),p.inputs['Roughness'])
    K.new(c,p.inputs['Base Color']);b=N.new('ShaderNodeBump');b.inputs['Strength'].default_value=rep;b.inputs['Distance'].default_value=onda;K.new(n,b.inputs['Height']);K.new(b.outputs[0],p.inputs['Normal'])
    tp=N.new('ShaderNodeBsdfTransparent');tp.inputs[0].default_value=(*[min(1,.35+q) for q in raso],1);m=N.new('ShaderNodeMixShader');K.new(mr(N,K,d,0,.40,.25,1),m.inputs[0]);K.new(tp.outputs[0],m.inputs[1]);K.new(p.outputs[0],m.inputs[2]);o=N.new('ShaderNodeOutputMaterial');K.new(m.outputs[0],o.inputs[0]);return x
def lava(name): # crosta escura com fendas finas em duas escalas e canais abertos
    x,t,N,K=mat(name);g=N.new('ShaderNodeNewGeometry');pos=g.outputs['Position'];nt=N.new('ShaderNodeTexNoise');nt.inputs['Scale'].default_value=.22;nt.inputs['Detail'].default_value=7;nt.inputs['Roughness'].default_value=.62;K.new(pos,nt.inputs['Vector']);sv=N.new('ShaderNodeVectorMath');sv.operation='SCALE';sv.inputs['Scale'].default_value=5.;K.new(nt.outputs[1],sv.inputs[0]);ad=N.new('ShaderNodeVectorMath');K.new(pos,ad.inputs[0]);K.new(sv.outputs[0],ad.inputs[1])
    def cel(e,l): v=N.new('ShaderNodeTexVoronoi');v.feature='DISTANCE_TO_EDGE';v.inputs['Scale'].default_value=e;K.new(ad.outputs[0],v.inputs['Vector']);return mr(N,K,v.outputs[0],0,l,1,0)
    reg=noi(N,K,pos,.045,5,.6,1.);n2=noi(N,K,pos,1.6,9,.68);a=mth(N,K,'MULTIPLY',cel(.20,.045),mr(N,K,reg,.35,.6,.25,1.));b=mth(N,K,'MULTIPLY',cel(.75,.05),mr(N,K,reg,.48,.66,0,.6));ch=mr(N,K,mth(N,K,'ADD',noi(N,K,pos,.07,8,.6,2.2),mth(N,K,'MULTIPLY',n2,.10)),.60,.72)
    h=mth(N,K,'MULTIPLY',mth(N,K,'MAXIMUM',mth(N,K,'MAXIMUM',a,b),ch),mr(N,K,n2,.30,.62,.30,1.),clamp=True);cor=rampn(N,K,h,[(.05,(0,0,0)),(.30,(.10,.004,.0005)),(.60,(.55,.05,.003)),(.85,(1.,.22,.02)),(1.,(1.,.45,.10))])
    p=N.new('ShaderNodeBsdfPrincipled');im=bpy.data.images.load(f'{AT}/tex/dark_rock_02_Diffuse.jpg',check_existing=True);mp=N.new('ShaderNodeMapping');mp.inputs['Scale'].default_value=(.16,)*3;K.new(pos,mp.inputs[0]);i=N.new('ShaderNodeTexImage');i.image=im;i.projection='BOX';i.projection_blend=.2;K.new(mp.outputs[0],i.inputs[0]);K.new(mixc(N,K,1.,i.outputs[0],(.28,.26,.27),'MULTIPLY'),p.inputs['Base Color']);p.inputs['Roughness'].default_value=.55;K.new(cor,p.inputs['Emission Color']);p.inputs['Emission Strength'].default_value=5.5
    x.cycles.emission_sampling='NONE'
    b_=N.new('ShaderNodeBump');b_.inputs['Strength'].default_value=.9;b_.inputs['Distance'].default_value=.6;K.new(mth(N,K,'SUBTRACT',n2,mth(N,K,'MULTIPLY',h,.8)),b_.inputs['Height']);K.new(b_.outputs[0],p.inputs['Normal']);o=N.new('ShaderNodeOutputMaterial');K.new(p.outputs[0],o.inputs[0]);return x
# ---------- relevo e água
WAT={2:0.,3:-62.,4:-999.,5:-.35,6:-.35,7:-6.,8:0.,9:-3.2,10:-1.}[s]
CEN={2:(0,20),3:(0,-300),4:(0,0),5:(0,0),6:(4,0),7:(0,-60),8:(-20,0),9:(0,0),10:(0,0)}[s]; RAD={2:2200,3:5200,4:420,5:420,6:420,7:5200,8:4200,9:4200,10:620}[s]; NEAR={2:.10,3:.13,4:.07,5:.05,6:.05,7:.13,8:.07,9:.06,10:.05}[s]
M_={2:lambda:foto('ter','aerial_grass_rock','cliff_side',9,14,topo='leafy_grass',et=3,molh=0),
 3:lambda:foto('ter','rocky_terrain_02','rock_face_03',26,38,tp=(1.15,.86,.66),ti=(1.25,.84,.62),topo='red_laterite_soil_stones',et=9,molh=-62),
 4:lambda:foto('ter','forrest_ground_01','cliff_side',2.4,15,ti=(.72,.80,.74),sat=.8,topo='leafy_grass',et=1.6),
 5:lambda:foto('ter','forrest_ground_01','rock_face_03',2.4,6,topo='leafy_grass',et=1.8,molh=-.35),
 6:lambda:foto('ter','forrest_ground_01','mossy_rock',2.4,3.,topo='leafy_grass',et=1.6,molh=-.35),
 7:lambda:foto('ter','aerial_grass_rock','cliff_side',22,30,tp=(1.05,1,.8),topo='leafy_grass',et=6,molh=-6),
 8:lambda:foto('ter','coast_sand_rocks_02','cliff_side',6,17,ti=(.80,.82,.84),sat=.62,topo='aerial_grass_rock',et=9,molh=1.2),
 9:lambda:foto('ter','burned_ground_01','dark_rock_02',9,15,tp=(.55,.5,.5),ti=(.6,.55,.55),sat=.7),
 10:lambda:foto('ter','leafy_grass','cliff_side',2.2,13,topo='forrest_ground_01',et=2.4,molh=-1)}
ter=M_[s]()
N=int(os.environ.get('MALHA',1700)); u=np.linspace(-1,1,N); w=RAD*(NEAR*u+(1-NEAR)*np.sign(u)*np.abs(u)**4.2); X,Y=np.meshgrid(w+CEN[0],w+CEN[1],indexing='xy'); XY=np.c_[X.ravel(),Y.ravel()].astype(np.float32); Z=heights(s,XY)
cx=np.gradient(w); CX,CY=np.meshgrid(cx,cx,indexing='xy'); cel=np.maximum(CX,CY).ravel(); far_=np.where(cel>.9)[0]; jr=np.random.default_rng(1); ac=Z[far_].copy()
for _ in range(9): ac+=heights(s,XY[far_]+(jr.uniform(-.75,.75,(len(far_),2))*np.c_[CX.ravel()[far_],CY.ravel()[far_]]).astype(np.float32))
Z[far_]=ac/10
i=(np.arange(N-1)[:,None]*N+np.arange(N-1)[None]).ravel(); Q=np.stack([i,i+1,i+N+1,i+N],1); lv=0
if s==9:
    dx,dy=XY[:,0]-55,XY[:,1]-1150; rc=np.hypot(dx,dy); an=np.arctan2(dx,-dy); lv=np.zeros(len(XY)); wb=.30*noise(np.c_[rc,rc*0,rc*0],1/150.,3)+.16*noise(np.c_[XY,rc*0],1/70.,4)
    for a0,wd,rl in((-.42,3.5,700),(-.10,6,960),(.22,3,520),(.55,4,760),(-.85,3,560)): lv=np.maximum(lv,np.clip(1.6-np.abs(an-a0-wb)*rc/(wd+rc*.006),0,1)*(rc<rl)*np.clip((rl-rc)/160,0,1))
    lv=np.maximum(lv,np.clip((92-rc)/12,0,1)); streams(ter); ter.cycles.emission_sampling='NONE'
# paredes de rocha: empurra a malha para os lados com ruído 3D, para o penhasco ter saliências e fendas
ZG=Z.reshape(N,N); gx=np.gradient(ZG,axis=1)/cx[None]; gy=np.gradient(ZG,axis=0)/cx[:,None]; sl=np.hypot(gx,gy); st_=np.clip((sl-.9)/1.6,0,1).ravel(); am,lg={2:(4.,24.),3:(9.,60.),4:(4.5,22.),5:(3.,20.),6:(3.,20.),7:(7.,45.),8:(5.,26.),9:(4.,26.),10:(4.5,24.)}[s]; P3=np.c_[XY,Z]
dv=(noise(P3*np.array([1,1,1.9]),1/lg,7,1)-.5)*am*1.6+noise(P3*np.array([1,1,3.5]),3.2/lg,6)*am*.8; nx,ny=(-gx/np.maximum(sl,1e-3)).ravel(),(-gy/np.maximum(sl,1e-3)).ravel(); lim=np.maximum(am,CX.ravel()*1.5); dv=np.clip(dv,-lim,lim)*st_
P3[:,0]+=nx*dv; P3[:,1]+=ny*dv
m=M(); m.add(P3,Q,lv); obj(build('ter',m,[ter]))
if WAT>-900:
    wm={2:lambda:agua('w',(.004,.045,.060),(.05,.30,.27),.30,2.2),3:lambda:agua('w',(.004,.07,.085),(.06,.36,.31),.25,3.),5:lambda:agua('w',(.012,.016,.016),(.05,.05,.035),.035,.8),6:lambda:agua('w',(.004,.010,.014),(.02,.05,.05),.025,.8),7:lambda:agua('w',(.010,.045,.060),(.06,.20,.19),.5,7),8:lambda:agua('w',(.006,.040,.055),(.05,.21,.20),1.5,6.,espuma=1.,rug=.05,rep=.8),9:lambda:lava('w'),10:lambda:agua('w',(.008,.035,.04),(.05,.15,.12),.04,.8)}[s]()
    d=np.clip((WAT-Z)/{2:7.,3:30.,5:1.,6:1.,7:8.,8:7.5,9:3.5,10:1.4}[s],0,1); keep=(Z[Q].min(1)<WAT+.5); m=M(); m.add(np.c_[XY,np.full(len(XY),WAT)],Q[keep],d); obj(build('wat',m,[wm]))
def hz(p): return heights(s,np.asarray(p,np.float32))
def vis(P,mar=1.25,near=6):
    ok=np.zeros(len(P),bool)
    for t in np.linspace(0,DUR[s],5):
        c=cam(s,t);q=P-c[:3];z=q@c[9:12];ok|=(z>-near)&(np.abs(q@c[3:6])<np.maximum(z,0)*c[13]*mar+near)&(np.abs(q@c[6:9])<np.maximum(z,0)*c[12]*mar+near*2)
    return ok
def planta(meshes,n,area,sc_,cond=None,sink=0.,tilt=.08,avoid=0.,dens=None,maxn=4000,perto=None,normal=False):
    x0,x1,y0,y1=area; p=np.c_[R.uniform(x0,x1,n),R.uniform(y0,y1,n)]; z=hz(p); e=.6; gx,gy=(hz(p+[e,0])-z)/e,(hz(p+[0,e])-z)/e; sl=np.hypot(gx,gy)
    k=np.ones(n,bool) if cond is None else cond(p,z,sl)
    if dens: k&=(noise(np.c_[p,0*z],dens[0],3,0,dens[2])>dens[1]+.10*R.normal(size=n))
    if perto: k&=R.random(n)<np.clip(perto/(np.hypot(p[:,0]-C1[0],p[:,1]-C1[1])+1e-3),0,1)**1.6
    if avoid:
        for t in np.linspace(0,DUR[s],12): c=cam(s,t); f=c[9:11]/np.linalg.norm(c[9:11]); q=p-c[:2]; a=np.clip(q@f,0,3.5); k&=np.hypot(*(q-a[:,None]*f).T)>avoid
    k&=vis(np.c_[p,z]); p,z,gx,gy=[v[k][:maxn] for v in(p,z,gx,gy)]
    for (x,y),h,a,b in zip(p,z,gx,gy):
        g=sc_[0]*(sc_[1]/sc_[0])**R.random(); q=(R.normal()*tilt,R.normal()*tilt,R.random()*6.28)
        if normal: q=(mathutils.Euler((0,0,q[2])).to_matrix().to_4x4()); q=(mathutils.Vector((-a,-b,1)).to_track_quat('Z','Y').to_matrix().to_4x4()@q).to_euler()
        obj(meshes[R.integers(len(meshes))],(x,y,h-sink*g),q,g)
    print('planta',len(p),flush=True); return p
def poe(me,x,y,g,rz=0,dz=0,tx=0,ty=0): return obj(me,(x,y,h1(s,x,y)+dz),(tx,ty,rz),g)
C0,C1=cam(s,0),cam(s,DUR[s])
def torre(seed,Rr,Hh,mt,n=420,k=380): # pilar de rocha com camadas, fendas verticais e topo irregular
    th=np.arange(n)/n*2*np.pi; v=np.linspace(0,1,k); T_,V_=np.meshgrid(th,v); u_=np.c_[np.cos(T_).ravel(),np.sin(T_).ravel()]; z=(V_.ravel()*Hh); p=np.c_[u_*Rr,z]+seed*31.7
    f=1+.30*noise(p*[1,1,.25],1.1/Rr,4)+.34*(noise(p*[1,1,.30],2.2/Rr,7,1)-.5)+.12*noise(p*[.25,.25,3.],3./Rr,5)+.10*noise(p,8./Rr,6); base=1+.30*np.exp(-z/(Hh*.10)); q=V_.ravel(); cap=np.sqrt(np.clip(1-np.clip((q-.90)/.10,0,1)**2,0,1)); r_=Rr*f*base*cap; zz=np.where(q>.90,Hh*.90+(q-.90)*Hh*.55,z)+noise(np.c_[u_*r_[:,None],z*0+seed],2./Rr,6)*Hh*.12*q
    m=M(); i=np.arange(k-1)[:,None]*n; j=np.arange(n)[None]; m.add(np.c_[u_*r_[:,None],zz],np.stack([i+j,i+(j+1)%n,i+n+(j+1)%n,i+n+j],-1).reshape(-1,4),0); return build('torre%d'%seed,m,[mt])
exec(open(os.path.join(RAIZ,'cenas.py')).read())
# ---------- dragão pousado: aqui só a sombra e o reflexo; o corpo animado vem de dragao.py
import dragao as DG
if s in DG.POUSO:
    px,py,pg=DG.onde(s); e_,pd=DG.POUSO[s][2],DG.POUSO[s][5]; zp=h1(s,px,py)
    if isinstance(pd,tuple): base=torre(60+s,pd[0],pd[1],ark if s==2 else q_ if s==9 else foto('ped','mossy_rock','rock_face_03',3,4,molh=max(WAT,-90)),200,140); z0=max(zp,WAT)-pd[1]*.35; alvo=obj(base,(px,py,z0))
    elif pd=='torre': alvo=TORRE
    elif pd=='ilha': alvo=ILHA
    else: alvo=None
    if alvo:
        bpy.context.view_layer.update(); mi=alvo.matrix_world.inverted(); zs=[]
        for ax,ay in((0,0),(.2,-.45),(-.2,-.45),(.2,.3),(-.2,.3)):
            wx,wy=px+(ax*math.cos(pg)-ay*math.sin(pg))*e_,py+(ax*math.sin(pg)+ay*math.cos(pg))*e_; a_=mi@mathutils.Vector((wx,wy,900)); b_=mi@mathutils.Vector((wx,wy,-900)); ok_,lc,_,_=alvo.ray_cast(a_,(b_-a_).normalized())
            if ok_: zs.append((alvo.matrix_world@lc).z)
        zp=float(np.median(zs))
    for o in list(col.objects): # abre espaço em volta
        if o is not alvo and o.type=='MESH' and o.data not in(None,) and o.name[0]=='o' and math.hypot(o.location.x-px,o.location.y-py)<e_*(1.9 if s==7 else 1.35) and o.data.name[:3] not in('ter','wat') and (alvo is None or o.location.z>zp-e_*1.2) and max(o.dimensions)<160: bpy.data.objects.remove(o)
    open(f'{out}/pouso{s}.txt','w').write(str(zp)); pp,pm=DG.pousado(s,zp); sc.frame_set(80); dg=bpy.context.evaluated_depsgraph_get()
    for o in pm: k_=obj(bpy.data.meshes.new_from_object(o.evaluated_get(dg),depsgraph=dg)); k_.matrix_world=o.evaluated_get(dg).matrix_world.copy(); k_.visible_camera=False
    for o in list(bpy.data.objects):
        if o==pp or o.parent==pp or o.type=='ARMATURE': o.hide_render=True
    for o in pm: o.hide_render=True
    print('POUSO',px,py,zp,flush=True)
limpa()
# ---------- luz e câmera
w=bpy.data.worlds.new('w');sc.world=w;w.use_nodes=True;t=w.node_tree;e=equi(s,4096,2048);im=bpy.data.images.new('e',e.shape[1],e.shape[0],float_buffer=True,alpha=False);im.colorspace_settings.name='Linear Rec.709';im.pixels.foreach_set(e.ravel());im.update()
en=t.nodes.new('ShaderNodeTexEnvironment');en.image=im;bg=next(n for n in t.nodes if n.type=='BACKGROUND');t.links.new(en.outputs[0],bg.inputs[0]);bg.inputs[1].default_value=CEUF.get(s,1.)
l=bpy.data.lights.new('s','SUN');l.color=SC.tolist();l.energy=SE;l.angle=.012;o=bpy.data.objects.new('s',l);o.rotation_euler=mathutils.Vector(SD.tolist()).to_track_quat('Z','Y').to_euler();col.objects.link(o)
cd=bpy.data.cameras.new('c');co=bpy.data.objects.new('c',cd);col.objects.link(co);sc.camera=co;cd.sensor_fit='VERTICAL';cd.clip_start=.05;cd.clip_end=20000
sc.render.engine='CYCLES';y=sc.cycles;y.samples=SPP;y.use_adaptive_sampling=True;y.adaptive_threshold=.06;y.use_denoising=True;y.denoiser='OPENIMAGEDENOISE';y.denoising_prefilter='FAST';y.max_bounces=4;y.diffuse_bounces=2;y.glossy_bounces=3;y.transmission_bounces=4;y.transparent_max_bounces=10;y.caustics_reflective=False;y.caustics_refractive=False;y.sample_clamp_indirect=4;y.sample_clamp_direct=20;y.seed=1
sc.render.film_transparent=True;sc.render.resolution_x=W;sc.render.resolution_y=H;sc.render.use_persistent_data=True;vl=sc.view_layers[0];vl.use_pass_z=True
f=sc.render.image_settings;f.media_type='MULTI_LAYER_IMAGE';f.file_format='OPEN_EXR_MULTILAYER';f.color_depth='32';f.exr_codec='ZIP'
print('BUILD',round(time.time()-T0),len(bpy.data.objects),flush=True)
for fr in frames:
    fn=f'{out}/k{s}_{fr:04d}.npz'
    if os.path.exists(fn): continue
    t1=time.time();c=cam(s,min(fr/FPS,DUR[s]+.3));c[12:]*=1.04;cd.angle_y=2*math.atan(float(c[12]));co.matrix_world=mathutils.Matrix([[c[3],c[6],-c[9],c[0]],[c[4],c[7],-c[10],c[1]],[c[5],c[8],-c[11],c[2]],[0,0,0,1]])
    ex=os.path.abspath(f'{out}/k{s}.exr');sc.render.filepath=ex;bpy.ops.render.render(write_still=True)
    with OpenEXR.File(ex) as F_: ch={k:v.pixels for p_ in F_.parts for k,v in p_.channels.items()}
    ck=[k for k in ch if 'Combined' in k][0];zk=[k for k in ch if 'Depth' in k or k.endswith('.Z')];zz=ch[zk[0]];zz=zz[...,0] if zz.ndim==3 else zz
    np.savez(fn[:-4]+'.tmp.npz',c=ch[ck].astype(np.float16),z=np.minimum(zz,1e9).astype(np.float32),cam=c,wat=WAT);os.rename(fn[:-4]+'.tmp.npz',fn);print('KEY',s,fr,round(time.time()-t1,1),flush=True)
