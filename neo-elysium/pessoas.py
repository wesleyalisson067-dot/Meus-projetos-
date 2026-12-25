# Pessoas realistas (MPFB + pacotes CC0 da MakeHuman): corpo, pele em camadas, olhos, cabelo fio a fio e roupa
import bpy,os,math,random,glob
import numpy as np
from scipy.spatial import cKDTree
from mathutils import Vector as V,Quaternion as Q,Matrix
import addon_utils;addon_utils.enable('bl_ext.user_default.mpfb',default_set=True)
from bl_ext.user_default.mpfb.services.humanservice import HumanService as H
from bl_ext.user_default.mpfb.services.targetservice import TargetService as T
from bl_ext.user_default.mpfb.services.modifierservice import ModifierService as MS
from bl_ext.user_default.mpfb.services.nodeservice import NodeService as NS
from bl_ext.user_default.mpfb.services.locationservice import LocationService as L
D=L.get_user_data()
def ach(sub,n):return sorted(glob.glob(f'{D}/{sub}/{n}/*.mhclo'))[0]
# sexo(0 f,1 m) idade(.5=25a,1=90a) musculo peso altura raca pele cabelo(estilo,cor RGB) roupas{nome:cor ou None} rosto semente
G=dict(
 bruno=dict(g=1,age=.58,mus=.62,w=.50,h=.53,r=(0,.8,.2),skin='young_caucasian_male',tom=(.96,.88,.82),hair=[('short_cap',(.030,.018,.011),dict(n=55000,comp=1.)),('short_hedgehog',(.030,.018,.011),dict(n=45000,comp=.6)),('wild_thick_beard',(.036,.021,.012),dict(n=16000,comp=.42))],cl=['male_casualsuit05','shoes01'],seed=3),
 marina=dict(g=0,age=.50,mus=.45,w=.45,h=.54,r=(.05,.7,.25),skin='young_caucasian_female2',tom=(.96,.90,.86),hair=[('straight_hair_to_shoulder',(.050,.024,.013),dict(n=75000,onda=.0035,volume=.010,abre=.058))],cl=['toigo_female_suit','toigo_ballet_flats'],iris='mel',seed=8),
 davi=dict(g=1,age=.53,mus=.60,w=.48,h=.55,r=(0,.05,.95),skin='young_african_male',tom=(1.25,1.15,1.1),hair=[('short_hedgehog',(.007,.006,.005),dict(n=70000,comp=.42)),('wild_thick_beard',(.007,.006,.005),dict(n=12000,comp=.16))],cl=['toigo_male_suit_3','shoes04'],iris='preto',seed=12),
 akemi=dict(g=0,age=.51,mus=.42,w=.42,h=.55,r=(1,0,0),eb='eyebrow001',skin='young_asian_female',tom=(1,.95,.90),hair=[('straight_hair_to_shoulder',(.009,.007,.006),dict(n=70000,volume=.006,abre=.058))],cl=['toigo_fisherman_sweater','toigo_wool_pants','toigo_ballet_flats'],cor={'toigo_fisherman_sweater':((.60,.54,.45),False,.5)},fora={'toigo_fisherman_sweater':.009},sob=('toigo_wool_pants','toigo_fisherman_sweater',.022),iris='preto',seed=21),
 joao=dict(g=1,age=.80,mus=.45,w=.62,h=.52,r=(0,.85,.15),skin='middleage_caucasian_male',tom=(1,.90,.84),hair=[('short_cap',(.32,.31,.30),dict(n=42000,comp=.9)),('short_hedgehog',(.30,.29,.28),dict(n=30000,comp=.6)),('wild_thick_beard',(.36,.35,.34),dict(n=12000,comp=.18))],cl=['namuhekam_male_polo_shirt','toigo_wool_pants','shoes03'],cor={'namuhekam_male_polo_shirt':((.13,.20,.30),)},fora={'namuhekam_male_polo_shirt':.005},sob=('toigo_wool_pants','namuhekam_male_polo_shirt',.022),iris='verde',seed=33),
 luana=dict(g=0,age=.52,mus=.48,w=.50,h=.58,r=(0,.25,.75),skin='callharvey3d_midtoned_female',tom=(.98,.92,.88),hair=[('straight_hair_to_shoulder',(.012,.008,.006),dict(n=60000,comp=.95,cacho=.0075,voltas=7,volume=.026,abre=.050,raio=.00007,solto=.06))],cl=['female_casualsuit01','shoes05'],cor={'female_casualsuit01':((.80,.79,.76),True)},iris='castanho',seed=45),
)
def _v(b,**k):g=dict(G[b]);g.update(k);return g
G.update(
 rafael=_v('bruno',age=.51,mus=.52,w=.46,h=.56,r=(.15,.35,.5),skin='young_caucasian_male2',tom=(.78,.66,.58),hair=[('short_hedgehog',(.010,.007,.005),dict(n=70000,comp=.75)),('short_cap',(.010,.007,.005),dict(n=45000,comp=.9)),('wild_thick_beard',(.010,.007,.005),dict(n=9000,comp=.13))],cl=['male_casualsuit01','shoes05'],iris='castanho',seed=52),
 carla=_v('luana',age=.55,w=.47,h=.53,r=(.05,.75,.2),skin='young_caucasian_female',tom=(.90,.82,.76),hair=[('straight_hair_to_shoulder',(.085,.040,.018),dict(n=65000,volume=.014,abre=.058,onda=.006))],cl=['male_casualsuit05','toigo_ankle_boots_female'],cor={},iris='verde',seed=61),
 sergio=_v('joao',age=.72,w=.55,h=.56,r=(.25,.7,.05),skin='middleage_asian_male',tom=(.95,.86,.80),hair=[('short_cap',(.07,.06,.055),dict(n=50000,comp=1.)),('short_hedgehog',(.07,.06,.055),dict(n=36000,comp=.6))],cl=['male_elegantsuit01','shoes03'],cor={},fora={},iris='castanho',seed=74),
 nina=_v('luana',age=.54,h=.60,r=(0,.05,.95),skin='young_african_female',tom=(1.25,1.15,1.1),hair=[('short_hedgehog',(.007,.006,.005),dict(n=70000,comp=.75,cacho=.004,voltas=4,volume=.006))],cl=['toigo_female_double-breasted_suit','toigo_ballet_flats'],cor={},iris='preto',seed=88),
)
def rosto(b,seed,mulher=False): # pequenas diferencas de rosto, para ninguem ser igual
    r=random.Random(seed);R=os.path.join(L.get_mpfb_data('targets'))
    for d,q in(('nose',5),('chin',3),('mouth',4),('cheek',2),('head',3),('forehead',2)):
        f=[x for x in sorted(glob.glob(f'{R}/{d}/*.target.gz')) if not any(k in x for k in('age','l-','r-','trans-in','trans-out'))]
        for x in r.sample(f,min(q,len(f))):T.load_target(b,x,weight=r.uniform(.12,.38))
    for x,w in(('mouth/mouth-angles-up',.45),('eyebrows/eyebrows-angle-up',.55),('eyebrows/eyebrows-trans-up',.35),('eyes/l-eye-height2-decr',.35),('eyes/r-eye-height2-decr',.35)):T.load_target(b,f'{R}/{x}.target.gz',weight=w)
    for x,w in((('torso/measure-shoulder-dist-decr',.55),('torso/torso-scale-horiz-decr',.30),('neck/neck-scale-horiz-decr',.25)) if mulher else (('torso/measure-shoulder-dist-decr',.25),)):T.load_target(b,f'{R}/{x}.target.gz',weight=w)
REF=None
def base(b,mix=True): # pontos do corpo na forma final (soma das shape keys, sem modificadores)
    k=b.data.shape_keys.key_blocks;n=len(b.data.vertices);g=lambda q:(lambda c:(q.data.foreach_get('co',c),c.reshape(-1,3))[1])(np.zeros(n*3,np.float32))
    B=g(k[0]);o=B.copy()
    if mix:
        for q in k[1:]:
            if abs(q.value)>1e-5 and not q.mute:o+=q.value*(g(q)-g(q.relative_key))
    return o
def referencia():
    global REF
    if REF is None:
        a=set(bpy.data.objects);b=H.create_human(scale=.1);REF=base(b,False)
        for o in [o for o in bpy.data.objects if o not in a]:bpy.data.objects.remove(o)
    return REF
def mat_fio(nome,cor,rg=.30):
    m=bpy.data.materials.new('fio_'+nome);m.use_nodes=True;t=m.node_tree;t.nodes.clear();N=t.nodes.new;h=N('ShaderNodeBsdfHairPrincipled');u=N('ShaderNodeOutputMaterial')
    i=N('ShaderNodeHairInfo');r=N('ShaderNodeMapRange');r.inputs[3].default_value=.65;r.inputs[4].default_value=1.45;t.links.new(i.outputs['Random'],r.inputs[0]);c=N('ShaderNodeVectorMath');c.operation='SCALE';c.inputs[0].default_value=cor;t.links.new(r.outputs[0],c.inputs['Scale'])
    h.parametrization='COLOR';t.links.new(c.outputs[0],h.inputs['Color']);h.inputs['Roughness'].default_value=rg;h.inputs['Radial Roughness'].default_value=.4;h.inputs['Random Roughness'].default_value=.3;t.links.new(h.outputs[0],u.inputs[0]);return m
_FIO={}
def _estilo(est,K=12): # fios do estilo na cabeca padrao, ja com ondas e frizz: (n,K,3)
    if est in _FIO:return _FIO[est]
    with bpy.data.libraries.load(D+'/hair/haireditor/hair.blend') as(x,y):y.objects=[est]
    o=y.objects[0];bpy.context.scene.collection.objects.link(o);o.modifiers.remove(o.modifiers['Surface Deform']);bpy.context.view_layer.update()
    c=o.evaluated_get(bpy.context.evaluated_depsgraph_get()).data;n=len(c.curves);p=np.zeros(len(c.points)*3,np.float32);c.points.foreach_get('position',p);p=p.reshape(-1,3)+np.array(o.location,np.float32)
    q=np.zeros(n+1,np.int32);c.curve_offset_data.foreach_get('value',q);L_=np.diff(q);u=np.linspace(0,1,K)[None]*(L_[:,None]-1);i=np.minimum(u.astype(int),np.maximum(L_[:,None]-2,0));f=(u-i)[...,None];z=q[:-1,None]+i
    r=p[z]*(1-f)+p[np.minimum(z+1,q[1:,None]-1)]*f;bpy.data.objects.remove(o);_FIO[est]=r;return r
def fio(b,est,cor=(.01,.007,.005),n=0,raio=.00006,comp=1.,onda=.0,cacho=0,voltas=6,volume=0,abre=0,solto=.03,seed=1,k=14): # cabelo fio a fio, na forma desta cabeca; n = quantos fios (0 = os do estilo)
    R=referencia();rn=np.random.default_rng(seed);P=_estilo(est,40 if cacho else 12);N,K=P.shape[:2]
    if n>N: # fios novos entre um fio e o vizinho, sempre nascendo na pele
        d,j=cKDTree(P[:,0]).query(P[:,0],7);a=rn.integers(0,N,n-N);e=rn.integers(1,7,n-N);t=rn.random(n-N);t[d[a,e]>.02]*=.15;B_=P[j[a,e]];A_=P[a];mau=np.linalg.norm(A_[:,-1]-B_[:,-1],axis=1)>.05;t[mau]*=.2;t=t[:,None,None]
        P=np.concatenate([P,A_*(1-t)+B_*t+0])
    elif n and n<N:P=P[rn.permutation(N)[:n]]
    P=P.copy();N=len(P);u=np.linspace(0,1,K)[None,:,None]
    P=P[:,:1]+(P-P[:,:1])*(comp*rn.uniform(.82,1.05,(N,1,1)));P+=rn.normal(0,.0016,(N,1,3))*u**1.5
    if onda:f=rn.uniform(0,6.28,(N,1,3))*.35;P+=onda*u*np.sin(u*rn.uniform(9,13,(N,1,1))+f+P[:,:1]*60)
    if abre: # cabelo repartido: afasta do rosto comprimindo para os lados, sem perder a espessura
        sg=np.where(P[:,:1,0]+rn.normal(0,.006,(N,1))>=0,1,-1);x=P[...,0]*sg;ss=lambda a:np.clip(a,0,1)**2*(3-2*np.clip(a,0,1));w_=ss((1.655-P[...,2])/.11)*ss((-.02-P[...,1])/.07)*rn.uniform(.78,1.,(N,1));L_=.112;nx=np.where(x<L_,abre+(x-0)*(1-abre/L_),x);P=P.copy();P[...,0]=sg*(x+(nx-x)*w_);P[...,1]+=np.maximum(-.125-P[...,1],0)*w_*.7
    if volume:c0=P[:,:1]-np.array([0,.02,1.56],np.float32);c0/=np.linalg.norm(c0,axis=2,keepdims=True)+1e-9;P=P+c0*volume*np.sin(np.minimum(u*1.6,1)*1.57)
    if cacho: # cachos: mechas de fios que giram juntos
        ce=P[rn.permutation(N)[:max(N//140,1)],0];_,g=cKDTree(ce).query(P[:,0]);G_=len(ce);fa=rn.uniform(0,6.28,G_)[g][:,None]+rn.normal(0,.35,(N,1));vo=(voltas*rn.uniform(.75,1.25,G_))[g][:,None];an=fa+vo*6.28*u[...,0];ra=cacho*np.minimum(u[...,0]*3,1)*rn.uniform(.8,1.2,(N,1))
        mc=np.zeros((G_,K,3));np.add.at(mc,g,P);mc/=np.bincount(g,minlength=G_)[:,None,None]+1e-9;P=P*(1-.55*u)+mc[g]*.55*u
        t=np.gradient(P,axis=1);t/=np.linalg.norm(t,axis=2,keepdims=True)+1e-9;e1=np.cross(t,np.array([0,1,.01]));e1/=np.linalg.norm(e1,axis=2,keepdims=True)+1e-9;e2=np.cross(t,e1);P=P+(e1*np.cos(an)[...,None]+e2*np.sin(an)[...,None])*ra[...,None]
    if solto:q_=rn.random(N)<solto;P[q_]+=rn.normal(0,.007,(int(q_.sum()),1,3))*u**1.2
    F=base(b);p=P.reshape(-1,3);d,i=cKDTree(R[:13380]).query(p,k);w=1/(d+.004)**2;w/=w.sum(1,keepdims=True);p=p+((F-R)[:13380][i]*w[...,None]).sum(1)
    c=bpy.data.hair_curves.new(f'{b.name}.{est}');c.add_curves([K]*N);c.points.foreach_set('position',p.astype(np.float32).ravel())
    c.points.foreach_set('radius',np.broadcast_to((raio*(1-.75*u[0,:,0]**2)),(N,K)).astype(np.float32).ravel());c.materials.append(mat_fio(est,cor))
    o=bpy.data.objects.new(f'{b.name}.{est}',c);bpy.context.scene.collection.objects.link(o)
    if raio and est.find('lash')<0: # couro cabeludo escuro onde nascem fios
        z=b.data.attributes.get('couro') or b.data.attributes.new('couro','FLOAT','POINT');v=np.zeros(len(b.data.vertices),np.float32);z.data.foreach_get('value',v);d,_=cKDTree(p.reshape(N,K,3)[:,0]).query(F,6);v=np.maximum(v,np.clip(1.25-d[:,-1]/.006,0,1)*.8);v[13380:]=0;z.data.foreach_set('value',v.astype(np.float32))
    return o
def pele(b,skin,tom=(1,1,1),oleo=0,cab=(.03,.02,.012)): # foto da pele + poros, manchas e brilho desigual + luz entrando na pele
    f=[x for x in glob.glob(f'{D}/skins/{skin}/*') if x.lower().endswith(('png','jpg','jpeg')) and not any(k in os.path.basename(x).lower() for k in('norm','spec','bump','sss'))];f=max(f,key=os.path.getsize)
    m=bpy.data.materials.new(b.name+'.pele');m.use_nodes=True;t=m.node_tree;N=t.nodes.new;K=t.links.new;p=t.nodes['Principled BSDF'].inputs
    uv=N('ShaderNodeTexCoord').outputs['UV'];im=N('ShaderNodeTexImage');im.image=bpy.data.images.load(f,check_existing=True);K(uv,im.inputs[0])
    def noi(sc,d=3,r=.55):n=N('ShaderNodeTexNoise');n.inputs['Scale'].default_value=sc;n.inputs['Detail'].default_value=d;n.inputs['Roughness'].default_value=r;K(uv,n.inputs['Vector']);return n.outputs[0]
    def rg(v,a,b_,c,d_):n=N('ShaderNodeMapRange');K(v,n.inputs[0]);[setattr(n.inputs[i+1],'default_value',q) for i,q in enumerate((a,b_,c,d_))];return n.outputs[0]
    def mx(modo,fa,A,B_):
        n=N('ShaderNodeMix');n.data_type='RGBA';n.blend_type=modo
        for i,v in((0,fa),(6,A),(7,B_)):
            if hasattr(v,'node'):K(v,n.inputs[i])
            else:n.inputs[i].default_value=v
        return n.outputs[2]
    c=mx('MULTIPLY',1.,im.outputs[0],(*tom,1));c=mx('MULTIPLY',rg(noi(26,5,.6),.42,.72,0,.55),c,(.88,.66,.60,1));c=mx('MULTIPLY',rg(noi(420,2),.58,.74,0,.35),c,(.62,.40,.30,1))
    at=N('ShaderNodeAttribute');at.attribute_name='couro';c=mx('MIX',at.outputs['Fac'],c,(*[q*.9+.01 for q in cab],1))
    F=base(b)[:13380];cb=F[F[:,2]>F[:,2].max()-.24];nz=cb[np.argmin(cb[:,1])];X=np.abs(F[:,0]);d3=lambda x,y,z,r:np.exp(-(((X-x)**2+(F[:,1]-nz[1]-y)**2+(F[:,2]-nz[2]-z)**2)/r**2))
    v=np.zeros(len(b.data.vertices),np.float32);v[:13380]=np.clip(.85*d3(0,.004,0,.016)+.65*d3(.036,.030,.000,.024)+.6*d3(.075,.105,.012,.030)+.25*d3(0,.02,-.075,.02),0,1);z=b.data.attributes.new('rosado','FLOAT','POINT');z.data.foreach_set('value',v)
    ro=N('ShaderNodeAttribute');ro.attribute_name='rosado';c=mx('MULTIPLY',ro.outputs['Fac'],c,(1,.70,.64,1));c=mx('MULTIPLY',rg(noi(9,4,.6),.35,.7,0,.30),c,(.95,.80,.74,1))
    vo=N('ShaderNodeTexVoronoi');vo.inputs['Scale'].default_value=950;K(uv,vo.inputs['Vector']);po=rg(vo.outputs[0],.0,.45,0,1)
    K(c,p['Base Color']);K(rg(noi(60,4),.3,.7,.36-oleo,.58-oleo),p['Roughness']);p['Specular IOR Level'].default_value=.42;p['Subsurface Weight'].default_value=1;p['Subsurface Radius'].default_value=(1,.32,.16);p['Subsurface Scale'].default_value=.0028;t.nodes['Principled BSDF'].subsurface_method='BURLEY'
    p['Coat Weight'].default_value=.05;p['Coat Roughness'].default_value=.35
    b1=N('ShaderNodeBump');b1.inputs['Strength'].default_value=.55;b1.inputs['Distance'].default_value=.00035;K(po,b1.inputs['Height']);b2=N('ShaderNodeBump');b2.inputs['Strength'].default_value=.35;b2.inputs['Distance'].default_value=.0007;K(noi(300,6,.65),b2.inputs['Height']);K(b1.outputs[0],b2.inputs['Normal']);K(b2.outputs[0],p['Normal'])
    b.data.materials.clear();b.data.materials.append(m);b.data.polygons.foreach_set('material_index',[0]*len(b.data.polygons));return m
IRIS=dict(castanho=((.085,.032,.010),(.030,.011,.004)),mel=((.20,.090,.025),(.07,.028,.008)),verde=((.13,.15,.055),(.055,.06,.025)),azul=((.13,.20,.27),(.05,.08,.12)),preto=((.030,.014,.007),(.012,.006,.003)))
def tinge(o,cor,camiseta=False,forca=2.2): # troca a cor do tecido mantendo a trama; camiseta=True: so a parte de cima (tira a estampa)
    t=o.material_slots[0].material.node_tree;p=[n for n in t.nodes if n.type=='BSDF_PRINCIPLED'][0];n=p.inputs['Base Color'].links[0].from_node
    while n.type!='TEX_IMAGE':n=[l.from_node for i in n.inputs for l in i.links][0]
    im=n.image;w,h=im.size;a=np.zeros(w*h*4,np.float32);im.pixels.foreach_get(a);a=a.reshape(h,w,4)
    import cv2
    l=a[...,:3].mean(2);d=l-cv2.GaussianBlur(l,(0,0),25)
    m=np.ones((h,w),bool)
    if camiseta:Y,X=np.mgrid[0:h,0:w];Y=h-1-Y;m=(Y<h*.43)|((X>w*.725)&(Y>h*.56)&(Y<h*.87)&~((X<w*.76)&(Y<h*.60)));d[:]=0
    a[...,3]=1;a[m,:3]=(np.array(cor)[None]*(1+forca*np.clip(d,-.25,.25))[m][:,None]).clip(0,1);g=bpy.data.images.new(o.name+'.cor',w,h);g.pixels.foreach_set(a.ravel());g.pack();n.image=g
    for k in list(p.inputs['Alpha'].links):t.links.remove(k)
    p.inputs['Alpha'].default_value=1;p.inputs['Roughness'].default_value=.85
def tecido(o,trama=900,dobra=.0022): # relevo certo (normal map), trama do pano, dobras e maciez
    t=o.material_slots[0].material.node_tree;N=t.nodes.new;K=t.links.new;P_=[n for n in t.nodes if n.type=='BSDF_PRINCIPLED'][0];p=P_.inputs
    for b_ in [n for n in t.nodes if n.type=='BUMP']:
        l=b_.inputs['Height'].links
        if l and l[0].from_node.type=='TEX_IMAGE' and 'norm' in l[0].from_node.image.name.lower():
            i=l[0].from_node;i.image.colorspace_settings.name='Non-Color';m=N('ShaderNodeNormalMap');m.inputs['Strength'].default_value=2.2 if 'sweater' in o.name else 1;K(i.outputs[0],m.inputs['Color']);[K(m.outputs[0],q.to_socket) for q in list(b_.outputs[0].links)]
    ant=p['Normal'].links[0].from_socket if p['Normal'].links else None;co=N('ShaderNodeTexCoord')
    n1=N('ShaderNodeTexNoise');n1.inputs['Scale'].default_value=7;n1.inputs['Detail'].default_value=2.5;n1.inputs['Distortion'].default_value=1.6;mp=N('ShaderNodeMapping');mp.inputs['Scale'].default_value=(1,1,.55);mp.inputs['Rotation'].default_value=(.3,.5,.2);K(co.outputs['Object'],mp.inputs[0]);K(mp.outputs[0],n1.inputs['Vector'])
    d=N('ShaderNodeBump');d.inputs['Strength'].default_value=.55;d.inputs['Distance'].default_value=dobra*6;K(n1.outputs[0],d.inputs['Height'])
    if ant:K(ant,d.inputs['Normal'])
    w=N('ShaderNodeTexNoise');w.inputs['Scale'].default_value=trama;w.inputs['Detail'].default_value=2;K(co.outputs['Object'],w.inputs['Vector']);e=N('ShaderNodeBump');e.inputs['Strength'].default_value=.35;e.inputs['Distance'].default_value=.0006;K(w.outputs[0],e.inputs['Height']);K(d.outputs[0],e.inputs['Normal']);K(e.outputs[0],p['Normal'])
    for k in list(p['Roughness'].links):t.links.remove(k)
    p['Roughness'].default_value=.82;p['Specular IOR Level'].default_value=.25;p['Sheen Weight'].default_value=.18;p['Sheen Roughness'].default_value=.4
def esconde(b,roupas,dist=.045,dentro=.030): # pele coberta por roupa some (senao atravessa o tecido)
    from mathutils.bvhtree import BVHTree
    dg=bpy.context.evaluated_depsgraph_get();ts=[BVHTree.FromObject(o,dg) for o in roupas];F=base(b)[:13380];me=b.data
    fs=np.zeros(len(me.polygons)*4,np.int32) if all(len(p.vertices)==4 for p in me.polygons) else None
    N=np.zeros((13380,3));
    for p in me.polygons:
        v=list(p.vertices)
        if max(v)<13380:N[v]+=np.cross(F[v[2]]-F[v[0]],F[v[-1]]-F[v[1]])
    N/=np.linalg.norm(N,axis=1)[:,None]+1e-9;c=np.zeros(13380,bool)
    for i in range(13380):
        p,n=V(F[i]),V(N[i]);c[i]=any(t.ray_cast(p-n*dentro,n,dist+dentro)[0] is not None for t in ts)
    viz=[[] for _ in range(13380)]
    for e in me.edges:
        x,y=e.vertices
        if x<13380 and y<13380:viz[x].append(y);viz[y].append(x)
    dom={} # osso quase todo coberto (cotovelo, joelho): some inteiro, senao fura a manga quando dobra
    for v in me.vertices[:13380]:
        if v.groups:g=max(v.groups,key=lambda g:g.weight);dom.setdefault(g.group,[]).append(v.index)
    cheio=np.zeros(13380,bool)
    for g,vs in dom.items():
        if any(k in b.vertex_groups[g].name for k in('arm','leg','shoulder','spine','breast','clavicle','pelvis')) and c[vs].mean()>.82:cheio[vs]=True
    for _ in range(2):c=np.array([c[i] and all(c[j] for j in viz[i]) for i in range(13380)])
    c|=cheio;g=b.vertex_groups.new(name='coberta');g.add([int(i) for i in np.where(c)[0]],1,'REPLACE');m=b.modifiers.new('coberta','MASK');m.vertex_group='coberta';m.invert_vertex_group=True;b.modifiers.move(len(b.modifiers)-1,0)
def por_baixo(calca,blusa,quanto): # a parte da calca debaixo da blusa encolhe (senao fura a barra quando o quadril mexe)
    dg=bpy.context.evaluated_depsgraph_get()
    def g(o):e=o.evaluated_get(dg);return np.array([(e.matrix_world@v.co)[:] for v in e.data.vertices])
    def cru(o):return np.array([(o.matrix_world@v.co)[:] for v in o.data.vertices])
    B=g(blusa);C=cru(calca);k=B[B[:,2]<B[:,2].min()+.25];c0=k[:,:2].mean(0);an=lambda P:((np.arctan2(P[:,1]-c0[1],P[:,0]-c0[0])+math.pi)/(2*math.pi)*36).astype(int)%36
    ab=an(k);barra=np.array([k[ab==i,2].min() if (ab==i).any() else k[:,2].min() for i in range(36)]);barra=np.maximum(barra,np.maximum(np.roll(barra,1),np.roll(barra,-1)))
    w=np.clip((C[:,2]-barra[an(C)]-.003)/.015,0,1);d=c0-C[:,:2];r=np.linalg.norm(d,axis=1,keepdims=True)+1e-9;d=d/r*np.minimum(quanto,r*.5)*w[:,None];M3=np.array(calca.matrix_world.to_3x3().inverted());L=np.c_[d,np.zeros(len(d))]@M3.T
    ks=calca.data.shape_keys # para o centro do corpo, nao pela normal: os bolsos sao pecas soltas, com normal virada
    for q in ([k.data for k in ks.key_blocks] if ks else [calca.data.vertices]):
        a=np.zeros(len(C)*3,np.float32);q.foreach_get('co',a);q.foreach_set('co',(a.reshape(-1,3)+L).astype(np.float32).ravel())
    calca.data.update();print('SOB',calca.name,int((w>0).sum()),len(w),bool(ks))
PISCA=.55
def pessoa(nome,rig='default',sub=1,fino=1.): # fino<1: menos fios (mais grossos) para quem aparece longe
    s=G[nome];mi=T.get_default_macro_info_dict();mi.update(gender=s['g'],age=s['age'],muscle=s['mus'],weight=s['w'],height=s['h'],proportions=.62);mi['race']=dict(zip(('asian','caucasian','african'),s['r']))
    a=set(bpy.data.objects);b=H.create_human(macro_detail_dict=mi,scale=.1);b.name=nome;rosto(b,s['seed'],not s['g'])
    bpy.context.view_layer.objects.active=b
    if rig:H.add_builtin_rig(b,rig)
    m=b.modifiers.new('sub','SUBSURF');m.levels=0;m.render_levels=sub
    pele(b,s['skin'],s.get('tom',(1,.94,.90)),cab=s['hair'][0][1])
    H.add_mhclo_asset(ach('eyes','high-poly'),b,asset_type='Eyes',material_type=s.get('eye','PROCEDURAL_EYES'));H.add_mhclo_asset(ach('teeth','teeth_base'),b,asset_type='Teeth')
    e=[o for o in bpy.data.objects if o not in a and 'high-poly' in o.name][0];g=[n for n in e.material_slots[0].material.node_tree.nodes if n.type=='GROUP'][0];i=IRIS[s.get('iris','castanho')]
    NS.set_socket_default_values(g,dict(IrisMajorColor=[*i[0],1],IrisMinorColor=[*i[1],1],IrisSection4Color=[*[q*.4 for q in i[1]],1],EyeWhiteColor=[.66,.60,.565,1]))
    H.add_mhclo_asset(ach('eyebrows',s.get('eb','eyebrow001' if s['g']else 'eyebrow010')),b,asset_type='Eyebrows')
    rs=[]
    for c in s['cl']:
        x=set(bpy.data.objects);H.add_mhclo_asset(ach('clothes',c),b,asset_type='Clothes',subdiv_levels=1);o=[o for o in bpy.data.objects if o not in x][0];rs.append(o)
        if c in s.get('cor',{}):tinge(o,*s['cor'][c])
        if not any(k in c for k in('shoes','flats','boots')):tecido(o)
        if c in s.get('fora',{}):q=o.modifiers.new('fora','DISPLACE');q.strength=s['fora'][c];q.mid_level=0
    bpy.context.view_layer.update();esconde(b,rs)
    if 'sob' in s and s['sob'][0] in s['cl'] and s['sob'][1] in s['cl']:
        c_,b_,q=s['sob'];por_baixo(rs[s['cl'].index(c_)],rs[s['cl'].index(b_)],q)
    fio(b,'basic_lashes_upper');fio(b,'basic_lashes_lower')
    for h in s['hair']:
        k=dict(h[2] if len(h)>2 else {});k['n']=int(k.get('n',40000)*fino);k['raio']=k.get('raio',.00006)/math.sqrt(fino);fio(b,h[0],h[1],**k)
    ob=[o for o in bpy.data.objects if o not in a]
    if rig:cabeca_presa(b,ob)
    return b,ob

def mira(rig,osso,dire,peso=1): # aponta um osso para uma direcao do mundo (frente do personagem = -Y)
    bpy.context.view_layer.update();p=rig.pose.bones[osso];M_=rig.matrix_world@p.matrix;q=(M_.to_3x3()@V((0,1,0))).normalized().rotation_difference(V(dire).normalized())
    q=Q().slerp(q,peso);h=M_.translation.copy();p.matrix=rig.matrix_world.inverted()@(Matrix.Translation(h)@q.to_matrix().to_4x4()@Matrix.Translation(-h)@M_);bpy.context.view_layer.update()
POSE=dict(bruno=(1,.10,.05),marina=(-1,.03,.05),davi=(1,-.08,.02),akemi=(-1,.14,-.07),joao=(1,.06,-.04),luana=(-1,.05,.06))
def gira(r,osso,eixo,ang): # gira um osso em torno de um eixo do mundo
    bpy.context.view_layer.update();p=r.pose.bones[osso];M_=r.matrix_world@p.matrix;h=M_.translation.copy();p.matrix=r.matrix_world.inverted()@(Matrix.Translation(h)@Matrix.Rotation(ang,4,V(eixo))@Matrix.Translation(-h)@M_);bpy.context.view_layer.update()
def pose_repouso(b): # peso numa perna, ombros e cabeca levemente inclinados, bracos diferentes
    r=b.parent;q,gc,tc=POSE.get(b.name,(1,0,0));k=lambda s:s==q # q = lado da perna de apoio
    gira(r,'spine05',(0,1,0),q*.045);gira(r,'spine03',(0,1,0),-q*.055);gira(r,'spine01',(0,1,0),-q*.03)
    for s,l in((1,'L'),(-1,'R')):
        a=(s*.0-q*.05,.0,-1) if k(s) else (s*.10,-.12,-1);c=(-q*.04,.04,-1) if k(s) else (s*.05,.12,-1)
        for o in('upperleg01','upperleg02'):mira(r,f'{o}.{l}',a)
        for o in('lowerleg01','lowerleg02'):mira(r,f'{o}.{l}',c)
        d=.0 if k(s) else .16;mira(r,'clavicle.'+l,(s,.10,.02 if k(s) else -.03),.5)
        mira(r,'upperarm01.'+l,(s*.17,.09-d*.3,-1));mira(r,'upperarm02.'+l,(s*.15,.06-d*.3,-1));mira(r,'lowerarm01.'+l,(s*.03,-.20-d,-1));mira(r,'lowerarm02.'+l,(s*.0,-.24-d,-1));mira(r,'wrist.'+l,(-s*.05,-.12-d,-1))
        for i,f in enumerate((2,3,4,5)):x=.12*i+(.0 if k(s) else .12);mira(r,f'finger{f}-1.{l}',(-s*(.10+x),-.22,-1),.8);mira(r,f'finger{f}-2.{l}',(-s*(.45+x*1.6),-.12,-1),.85);mira(r,f'finger{f}-3.{l}',(-s*(.75+x*2),-.02,-.8),.8)
        gira(r,'finger1-1.'+l,(0,1,0),s*.25)
    for o,w in(('neck02',.35),('head',.65)):gira(r,o,(0,0,1),gc*w*2);gira(r,o,(0,1,0),tc*w)
    gira(r,'head',(1,0,0),.03)
    for l in'LR':gira(r,'eye.'+l,(0,0,1),.10-gc)
    if 'high-poly' in ' '.join(o.name for o in bpy.data.objects):bpy.context.view_layer.update()
    ps=[(r.matrix_world@r.pose.bones['foot.'+l].tail).z for l in'LR'];r.location.z-=min(ps)-min((r.matrix_world@r.data.bones['foot.'+l].tail_local).z for l in'LR');bpy.context.view_layer.update()
def cabeca_presa(b,obs): # cabelo segue o osso da cabeca
    r=b.parent;h=r.data.bones['head']
    for o in obs:
        if o.type=='CURVES' and not o.parent:
            m=o.matrix_world.copy();o.parent=r;o.parent_type='BONE';o.parent_bone='head';o.matrix_parent_inverse=(r.matrix_world@r.pose.bones['head'].bone.matrix_local@Matrix.Translation((0,h.length,0))).inverted();o.matrix_basis=m
