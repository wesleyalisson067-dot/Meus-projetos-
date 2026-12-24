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
 marina=dict(g=0,age=.50,mus=.45,w=.45,h=.54,r=(.05,.7,.25),skin='young_caucasian_female2',tom=(.96,.90,.86),hair=[('hair_to_shoulder',(.045,.022,.012),dict(n=60000,onda=.004))],cl=['toigo_female_suit','toigo_ballet_flats'],iris='mel',seed=8),
 davi=dict(g=1,age=.53,mus=.60,w=.48,h=.55,r=(0,.05,.95),skin='young_african_male',tom=(1.25,1.15,1.1),hair=[('short_hedgehog',(.007,.006,.005),dict(n=70000,comp=.42)),('wild_thick_beard',(.007,.006,.005),dict(n=12000,comp=.16))],cl=['toigo_male_suit_3','shoes04'],iris='preto',seed=12),
 akemi=dict(g=0,age=.51,mus=.42,w=.42,h=.55,r=(1,0,0),eb='eyebrow001',skin='young_asian_female',tom=(1,.95,.90),hair=[('straight_hair_to_shoulder',(.009,.007,.006),dict(n=55000))],cl=['toigo_fisherman_sweater','toigo_wool_pants','toigo_ballet_flats'],cor={'toigo_fisherman_sweater':((.56,.50,.41),False,0)},fora={'toigo_fisherman_sweater':.009},iris='preto',seed=21),
 joao=dict(g=1,age=.80,mus=.45,w=.62,h=.52,r=(0,.85,.15),skin='middleage_caucasian_male',tom=(1,.90,.84),hair=[('short_cap',(.32,.31,.30),dict(n=42000,comp=.9)),('short_hedgehog',(.30,.29,.28),dict(n=30000,comp=.6)),('wild_thick_beard',(.36,.35,.34),dict(n=12000,comp=.18))],cl=['namuhekam_male_polo_shirt','toigo_wool_pants','shoes03'],cor={'namuhekam_male_polo_shirt':((.13,.20,.30),)},fora={'namuhekam_male_polo_shirt':.005},iris='verde',seed=33),
 luana=dict(g=0,age=.52,mus=.48,w=.50,h=.58,r=(0,.25,.75),skin='callharvey3d_midtoned_female',tom=(.98,.92,.88),hair=[('hair_to_shoulder',(.012,.008,.006),dict(n=60000,onda=.012,comp=.85))],cl=['female_casualsuit01','shoes05'],cor={'female_casualsuit01':((.80,.79,.76),True)},iris='castanho',seed=45),
)
def rosto(b,seed): # pequenas diferencas de rosto, para ninguem ser igual
    r=random.Random(seed);R=os.path.join(L.get_mpfb_data('targets'))
    for d,q in(('nose',5),('chin',3),('mouth',4),('cheek',2),('head',3),('forehead',2)):
        f=[x for x in sorted(glob.glob(f'{R}/{d}/*.target.gz')) if not any(k in x for k in('age','l-','r-','trans-in','trans-out'))]
        for x in r.sample(f,min(q,len(f))):T.load_target(b,x,weight=r.uniform(.12,.38))
    for x,w in(('mouth/mouth-angles-up',.45),('eyebrows/eyebrows-angle-up',.55),('eyebrows/eyebrows-trans-up',.35),('eyes/l-eye-height2-decr',.35),('eyes/r-eye-height2-decr',.35)):T.load_target(b,f'{R}/{x}.target.gz',weight=w)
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
def fio(b,est,cor=(.01,.007,.005),n=0,raio=.00006,comp=1.,onda=.0,seed=1,k=14): # cabelo fio a fio, na forma desta cabeca; n = quantos fios (0 = os do estilo)
    R=referencia();rn=np.random.default_rng(seed);P=_estilo(est);N,K=P.shape[:2]
    if n>N: # fios novos entre um fio e o vizinho, sempre nascendo na pele
        d,j=cKDTree(P[:,0]).query(P[:,0],7);a=rn.integers(0,N,n-N);e=rn.integers(1,7,n-N);t=rn.random(n-N);t[d[a,e]>.02]*=.15;B_=P[j[a,e]];A_=P[a];mau=np.linalg.norm(A_[:,-1]-B_[:,-1],axis=1)>.05;t[mau]*=.2;t=t[:,None,None]
        P=np.concatenate([P,A_*(1-t)+B_*t+0])
    elif n and n<N:P=P[rn.permutation(N)[:n]]
    P=P.copy();N=len(P);u=np.linspace(0,1,K)[None,:,None]
    P=P[:,:1]+(P-P[:,:1])*(comp*rn.uniform(.82,1.05,(N,1,1)));P+=rn.normal(0,.0016,(N,1,3))*u**1.5
    if onda:f=rn.uniform(0,6.28,(N,1,3))*.35;P+=onda*u*np.sin(u*rn.uniform(9,13,(N,1,1))+f+P[:,:1]*60)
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
    vo=N('ShaderNodeTexVoronoi');vo.inputs['Scale'].default_value=950;K(uv,vo.inputs['Vector']);po=rg(vo.outputs[0],.0,.45,0,1)
    K(c,p['Base Color']);K(rg(noi(60,4),.3,.7,.40-oleo,.60-oleo),p['Roughness']);p['Specular IOR Level'].default_value=.42;p['Subsurface Weight'].default_value=1;p['Subsurface Radius'].default_value=(1,.32,.16);p['Subsurface Scale'].default_value=.0035
    p['Coat Weight'].default_value=.05;p['Coat Roughness'].default_value=.35
    b1=N('ShaderNodeBump');b1.inputs['Strength'].default_value=.38;b1.inputs['Distance'].default_value=.00035;K(po,b1.inputs['Height']);b2=N('ShaderNodeBump');b2.inputs['Strength'].default_value=.35;b2.inputs['Distance'].default_value=.0007;K(noi(300,6,.65),b2.inputs['Height']);K(b1.outputs[0],b2.inputs['Normal']);K(b2.outputs[0],p['Normal'])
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
    for _ in range(2):c=np.array([c[i] and all(c[j] for j in viz[i]) for i in range(13380)])
    g=b.vertex_groups.new(name='coberta');g.add([int(i) for i in np.where(c)[0]],1,'REPLACE');m=b.modifiers.new('coberta','MASK');m.vertex_group='coberta';m.invert_vertex_group=True;b.modifiers.move(len(b.modifiers)-1,0)
def pessoa(nome,rig='default',sub=1):
    s=G[nome];mi=T.get_default_macro_info_dict();mi.update(gender=s['g'],age=s['age'],muscle=s['mus'],weight=s['w'],height=s['h'],proportions=.62);mi['race']=dict(zip(('asian','caucasian','african'),s['r']))
    a=set(bpy.data.objects);b=H.create_human(macro_detail_dict=mi,scale=.1);b.name=nome;rosto(b,s['seed'])
    bpy.context.view_layer.objects.active=b
    if rig:H.add_builtin_rig(b,rig)
    m=b.modifiers.new('sub','SUBSURF');m.levels=0;m.render_levels=sub
    pele(b,s['skin'],s.get('tom',(1,.94,.90)),cab=s['hair'][0][1])
    H.add_mhclo_asset(ach('eyes','high-poly'),b,asset_type='Eyes',material_type=s.get('eye','PROCEDURAL_EYES'));H.add_mhclo_asset(ach('teeth','teeth_base'),b,asset_type='Teeth')
    e=[o for o in bpy.data.objects if o not in a and 'high-poly' in o.name][0];g=[n for n in e.material_slots[0].material.node_tree.nodes if n.type=='GROUP'][0];i=IRIS[s.get('iris','castanho')]
    NS.set_socket_default_values(g,dict(IrisMajorColor=[*i[0],1],IrisMinorColor=[*i[1],1],IrisSection4Color=[*[q*.4 for q in i[1]],1],EyeWhiteColor=[.80,.74,.70,1]))
    H.add_mhclo_asset(ach('eyebrows',s.get('eb','eyebrow001' if s['g']else 'eyebrow010')),b,asset_type='Eyebrows')
    rs=[]
    for c in s['cl']:
        x=set(bpy.data.objects);H.add_mhclo_asset(ach('clothes',c),b,asset_type='Clothes',subdiv_levels=1);o=[o for o in bpy.data.objects if o not in x][0];rs.append(o)
        if c in s.get('cor',{}):tinge(o,*s['cor'][c])
        if c in s.get('fora',{}):q=o.modifiers.new('fora','DISPLACE');q.strength=s['fora'][c];q.mid_level=0
    bpy.context.view_layer.update();esconde(b,rs)
    fio(b,'basic_lashes_upper');fio(b,'basic_lashes_lower')
    for h in s['hair']:fio(b,h[0],h[1],**(h[2] if len(h)>2 else {}))
    ob=[o for o in bpy.data.objects if o not in a]
    if rig:cabeca_presa(b,ob)
    return b,ob

def mira(rig,osso,dire,peso=1): # aponta um osso para uma direcao do mundo (frente do personagem = -Y)
    bpy.context.view_layer.update();p=rig.pose.bones[osso];M_=rig.matrix_world@p.matrix;q=(M_.to_3x3()@V((0,1,0))).normalized().rotation_difference(V(dire).normalized())
    q=Q().slerp(q,peso);h=M_.translation.copy();p.matrix=rig.matrix_world.inverted()@(Matrix.Translation(h)@q.to_matrix().to_4x4()@Matrix.Translation(-h)@M_);bpy.context.view_layer.update()
def pose_repouso(b):
    r=b.parent
    for s,l in((1,'L'),(-1,'R')):
        for o in('upperleg01','upperleg02','lowerleg01','lowerleg02'):mira(r,f'{o}.{l}',(s*.025,(.02 if 'upper' in o else .05),-1))
        mira(r,'upperarm01.'+l,(s*.20,.05,-1));mira(r,'upperarm02.'+l,(s*.17,.03,-1));mira(r,'lowerarm01.'+l,(s*.10,-.22,-1));mira(r,'lowerarm02.'+l,(s*.08,-.24,-1));mira(r,'wrist.'+l,(s*.02,-.20,-1))
        for f in(2,3,4,5):mira(r,f'finger{f}-1.{l}',(-s*.10,-.25,-1),.8);mira(r,f'finger{f}-2.{l}',(-s*.45,-.15,-1),.8);mira(r,f'finger{f}-3.{l}',(-s*.75,-.05,-.8),.7)
def cabeca_presa(b,obs): # cabelo segue o osso da cabeca
    r=b.parent;h=r.data.bones['head']
    for o in obs:
        if o.type=='CURVES' and not o.parent:
            m=o.matrix_world.copy();o.parent=r;o.parent_type='BONE';o.parent_bone='head';o.matrix_parent_inverse=(r.matrix_world@r.pose.bones['head'].bone.matrix_local@Matrix.Translation((0,h.length,0))).inverted();o.matrix_basis=m
