# Gera as pessoas (MakeHuman, CC0): 14 personagens x 12 fases de caminhada + 12 fases parado conversando -> lib/gente.blend
import sys; from nucleo import *; import addon_utils,glob,cv2,json,random
from mathutils import Matrix,Vector
IDX=int(sys.argv[1]); FASES=12
for o in list(bpy.data.objects): bpy.data.objects.remove(o)
addon_utils.enable('bl_ext.user_default.mpfb',default_set=True)
from bl_ext.user_default.mpfb.services.humanservice import HumanService as H
A=AT+'mh/'
P=[('young_caucasian_male','male_casualsuit04','shoes02','short01',.55),('young_african_female','female_casualsuit01','shoes03','afro01',.5),('young_asian_male','male_elegantsuit01','shoes01','short02',.5),
 ('middleage_caucasian_female','female_elegantsuit01','shoes06','bob01',.45),('young_asian_female','female_casualsuit02','shoes04','long01',.45),('middleage_african_male','male_casualsuit02','shoes05','short03',.7),
 ('old_caucasian_male','male_casualsuit05','shoes01','short04',.5),('young_caucasian_female','female_sportsuit01','shoes04','ponytail01',.55),('young_african_male','male_casualsuit06','shoes04','short03',.75),
 ('middleage_asian_female','female_elegantsuit01','shoes06','bob02',.4),('middleage_caucasian_male','male_worksuit01','shoes05','short02',.6),('young_caucasian_female2','female_casualsuit01','shoes03','braid01',.6),
 ('young_caucasian_male2','male_casualsuit03','shoes02','short01',.65),('middleage_african_female','female_casualsuit02','shoes03','braid01',.5)]
sk,rp,sh,hr,alt=P[IDX]; fem='female' in sk; idade=.5 if 'young' in sk else .7 if 'middle' in sk else .9
ra={'asian':.05,'caucasian':.05,'african':.05}; [ra.__setitem__(k,.9) for k in ra if k in sk]
b=H.create_human(macro_detail_dict={'gender':0. if fem else 1.,'age':idade,'muscle':.55,'weight':.42+.12*(IDX%3),'proportions':.65,'height':alt,'cupsize':.45,'firmness':.6,'race':ra})
r=H.add_builtin_rig(b,'mixamo'); partes=[(b,glob.glob(A+f'skins/{sk}/*.png')[0],'pele')]
def veste(d,n,tipo,cl):
    f=A+f'{d}/{n}/{n}.mhclo'; o=H.add_mhclo_asset(f,b,asset_type=tipo,subdiv_levels=0,material_type='MAKESKIN'); im=[i for i in glob.glob(A+f'{d}/{n}/*.png') if 'diffuse' in i.lower() or 'diff' in i.lower()] or [i for i in glob.glob(A+f'{d}/{n}/*.png') if 'normal' not in i.lower()]
    partes.append((o,im[0] if im else None,cl))
veste('clothes',rp,'Clothes','roupa'); veste('clothes',sh,'Clothes','sapato'); veste('hair',hr,'Hair','cabelo'); veste('eyebrows','eyebrow001','Eyebrows','cabelo'); 
def reduz(p,n):
    im=cv2.imread(p,cv2.IMREAD_UNCHANGED); 
    if max(im.shape[:2])>n: im=cv2.resize(im,(n,n),interpolation=cv2.INTER_AREA)
    q=LIB+'tx/'+os.path.basename(p); os.makedirs(LIB+'tx',exist_ok=True); cv2.imwrite(q,im); return q
for o,im,cl in partes:
    m,t=novo(f'{cl}_{IDX}_{len(bpy.data.materials)}'); i=t.img(reduz(im,1024)) if im else None; c=i.outputs[0] if i else (.05,.05,.05)
    if cl=='roupa':
        q=t.rnd(t.com(t.no('ObjectInfo').outputs['Random'],3.3,IDX)); h=t.sep(q[1]); cinza=t.no('RGBToBW',{0:c}).outputs[0]
        base=t.rampa(q[0],[(0,(.75,.73,.69)),(.18,(.09,.10,.13)),(.34,(.42,.44,.47)),(.5,(.16,.22,.32)),(.62,(.62,.52,.40)),(.74,(.20,.26,.22)),(.86,(.55,.20,.13)),(1,(.80,.80,.82))]); base.node.color_ramp.interpolation='CONSTANT'
        n2=t.mix(1.,base,t.no('CombineColor',{0:t.fx(cinza,.0,.5,.35,1.35),1:t.fx(cinza,.0,.5,.35,1.35),2:t.fx(cinza,.0,.5,.35,1.35)}).outputs[0],'MULTIPLY'); c=t.mix(.68,c,n2); s=princ(t,c,.75,Sheen_Weight=.25)
    elif cl=='pele': s=princ(t,c,.48,Subsurface_Weight=.12,Subsurface_Radius=(.02,.008,.004))
    elif cl=='cabelo': s=t.no('MixShader',{0:i.outputs[1] if i else 1.,1:t.no('BsdfTransparent'),2:princ(t,t.mix(1.,c,(.6,.6,.6),'MULTIPLY'),.42)})
    else: s=princ(t,c,.4)
    t.saida(s); o.data.materials.clear(); o.data.materials.append(m); o.data.polygons.foreach_set('material_index',[0]*len(o.data.polygons))
B={x.name.split(':')[1]:x for x in r.pose.bones}
def gira(n,*rs):
    """rs: (eixo do mundo, graus); personagem olha para -Y."""
    q=B[n]; R=Matrix.Identity(3)
    for e,g in rs: R=Matrix.Rotation(math.radians(g),3,e)@R
    m=q.bone.matrix_local.to_3x3(); q.rotation_mode='QUATERNION'; q.rotation_quaternion=(m.inverted()@R@m).to_quaternion()
X=np.arange(11)/10
hip=[28,25,17,8,-2,-9,-5,10,24,30,28]; kne=[4,16,14,7,5,10,33,58,52,20,4]; ank=[0,-5,5,8,10,6,-15,-8,0,1,0]
g=lambda c,f:float(np.interp(f%1,X,c))
def dedos(k=18):
    for S,sg in(('Left',1),('Right',-1)):
        for d in('Index','Middle','Ring','Pinky'):
            for i in(1,2,3): gira(f'{S}Hand{d}{i}',('Y',sg*k))
def anda(f):
    for S,o,sg in(('Left',0,1),('Right',.5,-1)):
        gira(S+'UpLeg',('X',-g(hip,f+o)*.92)); gira(S+'Leg',('X',g(kne,f+o))); gira(S+'Foot',('X',-g(ank,f+o)))
        bal=-math.cos(2*math.pi*(f+o)); gira(S+'Arm',('Y',sg*40),('X',-bal*17-2)); gira(S+'ForeArm',('X',-22-9*bal))
    w=math.cos(2*math.pi*f); gira('Hips',('Z',-5*w),('X',2)); gira('Spine1',('Z',7*w),('X',1)); gira('Head',('Z',-3*w)); dedos()
def fala(f):
    a=2*math.pi*f; k=IDX%3
    gira('Hips',('Y',2.5+1.*math.sin(a))); gira('Spine1',('Y',-3-1.*math.sin(a)),('X',1)); gira('Head',('Z',8*math.sin(a+1)),('X',3+3*math.sin(2*a)))
    for S,sg in(('Left',1),('Right',-1)):
        gira(S+'UpLeg',('X',-3 if sg>0 else 2),('Y',-sg*3)); gira(S+'Leg',('X',5 if sg>0 else 1)); gira(S+'Foot',('X',0))
        mv=(k==0) or (k==1 and sg>0); gira(S+'Arm',('Y',sg*(36 if mv else 42)),('X',-14-8*math.sin(a+sg) if mv else 0)); gira(S+'ForeArm',('X',-(62+22*math.sin(a*2+sg*.8)) if mv else -14),('Z',0))
    dedos(12)
res=[]; pe=[]
def assa(nome):
    bpy.context.view_layer.update(); dg=bpy.context.evaluated_depsgraph_get(); V=[];tot=0; obs=[]
    for o,_,_ in partes:
        me=bpy.data.meshes.new_from_object(o.evaluated_get(dg),preserve_all_data_layers=True,depsgraph=dg); q=bpy.data.objects.new('t',me); q.matrix_world=o.matrix_world; bpy.context.scene.collection.objects.link(q); obs.append(q)
    bpy.ops.object.select_all(action='DESELECT'); [q.select_set(True) for q in obs]; bpy.context.view_layer.objects.active=obs[0]; bpy.ops.object.join(); q=obs[0]; me=q.data; me.transform(q.matrix_world)
    v=np.empty(len(me.vertices)*3,np.float32); me.vertices.foreach_get('co',v); v=v.reshape(-1,3); v[:,2]-=v[:,2].min(); me.vertices.foreach_set('co',v.ravel()); me.name=nome
    for a in [a for a in me.attributes if a.name not in('position','sharp_face','material_index') and not a.name.startswith('.') and a.domain!='CORNER']:
        try: me.attributes.remove(a)
        except Exception: pass
    if me.shape_keys: q.shape_key_clear()
    me.polygons.foreach_set('use_smooth',[True]*len(me.polygons)); me.update(); res.append(me); bpy.data.objects.remove(q); return v
for i in range(FASES):
    anda(i/FASES); assa(f'anda_{IDX:02d}_{i:02d}'); pe.append((r.matrix_world@B['LeftFoot'].head).y)
passo=abs(pe[4]-pe[1])/(3/FASES)*1.0
for i in range(FASES): fala(i/FASES); assa(f'fala_{IDX:02d}_{i:02d}')
for m in res: m['passo']=passo
print('OK',IDX,'verts',len(res[0].vertices),'passo m/ciclo',round(passo,2),[len(m.materials) for m in res[:1]]); salvar(f'gente_{IDX:02d}',res)
