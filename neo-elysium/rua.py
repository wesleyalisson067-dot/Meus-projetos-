# Cenas no nivel da rua. python3 rua.py plano f0 f1 passo largura altura amostras pasta_saida pasta_assets
import sys,math,os,time,subprocess
SHOT,F0,F1,STEP,RW,RH,SM,DIR,ASS=sys.argv[1],*map(int,sys.argv[2:8]),sys.argv[8],sys.argv[9]
here=os.path.dirname(os.path.abspath(__file__));sys.path.insert(0,here);sys.dont_write_bytecode=True
T00=time.time()
src=open(here+'/cidade.py').read()
# mesma cidade, mas so o que aparece da rua, e abrindo espaco para a rua detalhada
src=src.replace("class NT:","""_lo=G.loft
def _f(s,rings,attr,capmat=1):
    n=len(rings[0]);x=sum(p[0] for p in rings[0])/n;y=sum(p[1] for p in rings[0])/n;z=rings[0][0][2]
    if abs(x)>620 or y<-300 or y>1750 or (abs(x)<50 and 40<y<232) or (abs(x)<9 and z<3):return
    _lo(s,rings,attr,capmat)
G.loft=_f
class NT:""",1).replace("    for x,y,z,h in TREES:","    for x,y,z,h in [q for q in TREES if abs(q[0])<330 and q[1]<520 and not(abs(q[0])<50 and 40<q[1]<232)]:")
exec(compile(src,'cidade','exec'))
G.loft=_lo
from robo import *
c.max_bounces=6;c.denoising_input_passes='RGB_ALBEDO_NORMAL';c.denoising_prefilter=os.environ.get('PREF','FAST');c.glossy_bounces=4;c.diffuse_bounces=2;c.transparent_max_bounces=10;c.transmission_bounces=2;c.sample_clamp_indirect=4;c.caustics_reflective=False;c.caustics_refractive=False
RR=random.Random(21);LINK=bpy.context.collection.objects.link
# ---------------- materiais
def tex(name,folder,scale,rmul=1.,radd=0.,tint=(1,1,1),wet=0,bump=.6,rot=0):
    m=bpy.data.materials.new(name);m.use_nodes=True;t=m.node_tree;N=t.nodes.new;L=t.links.new;p=t.nodes['Principled BSDF'].inputs
    g=N('ShaderNodeNewGeometry');mp=N('ShaderNodeMapping');mp.inputs['Scale'].default_value=(scale,)*3;mp.inputs['Rotation'].default_value=(0,0,rot);L(g.outputs['Position'],mp.inputs[0])
    def im(f,cs):
        i=N('ShaderNodeTexImage');q=f'{ASS}/{folder}/{f}.jpg';i.image=bpy.data.images.load(q,check_existing=True);i.image.colorspace_settings.name=cs;i.projection='BOX';i.projection_blend=.1;L(mp.outputs[0],i.inputs[0]);return i
    d=im('Diffuse','sRGB');mu=N('ShaderNodeMix');mu.data_type='RGBA';mu.blend_type='MULTIPLY';mu.inputs[0].default_value=1;L(d.outputs[0],mu.inputs[6]);mu.inputs[7].default_value=(*tint,1)
    rv=None
    if os.path.exists(f'{ASS}/{folder}/Rough.jpg'):r=im('Rough','Non-Color').outputs[0]
    else:r=None
    ma=N('ShaderNodeMath');ma.operation='MULTIPLY_ADD';ma.inputs[0].default_value=.6;ma.inputs[1].default_value=rmul;ma.inputs[2].default_value=radd
    if r:L(r,ma.inputs[0])
    nm=N('ShaderNodeNormalMap');nm.inputs[0].default_value=bump;L(im('nor_gl','Non-Color').outputs[0],nm.inputs[1])
    if wet: # pocas: liso e escuro onde o ruido e alto
        n=N('ShaderNodeTexNoise');n.inputs['Scale'].default_value=.33;n.inputs['Detail'].default_value=5;L(g.outputs['Position'],n.inputs['Vector']);w_=N('ShaderNodeMapRange');w_.inputs[1].default_value=.50-.1*wet;w_.inputs[2].default_value=.60;L(n.outputs[0],w_.inputs[0])
        mr=N('ShaderNodeMix');L(w_.outputs[0],mr.inputs[0]);L(ma.outputs[0],mr.inputs[2]);mr.inputs[3].default_value=.045;L(mr.outputs[0],p['Roughness'])
        mc=N('ShaderNodeMix');mc.data_type='RGBA';L(w_.outputs[0],mc.inputs[0]);L(mu.outputs[2],mc.inputs[6]);m2=N('ShaderNodeMix');m2.data_type='RGBA';m2.blend_type='MULTIPLY';m2.inputs[0].default_value=1;L(mu.outputs[2],m2.inputs[6]);m2.inputs[7].default_value=(.45,.45,.48,1);L(m2.outputs[2],mc.inputs[7]);L(mc.outputs[2],p['Base Color'])
        iv=N('ShaderNodeMath');iv.operation='MULTIPLY_ADD';iv.inputs[1].default_value=-bump*.93;iv.inputs[2].default_value=bump;L(w_.outputs[0],iv.inputs[0]);L(iv.outputs[0],nm.inputs[0])
    else:L(ma.outputs[0],p['Roughness']);L(mu.outputs[2],p['Base Color'])
    L(nm.outputs[0],p['Normal']);return m
def glass(name,tint=.9,rough=0):
    m=bpy.data.materials.new(name);m.use_nodes=True;t=m.node_tree;N=t.nodes.new;L=t.links.new;tr=N('ShaderNodeBsdfTransparent');tr.inputs[0].default_value=(tint,tint,tint*1.01,1);gl=N('ShaderNodeBsdfAnisotropic');gl.inputs['Roughness'].default_value=.02;f=N('ShaderNodeFresnel');f.inputs[0].default_value=1.33;x=N('ShaderNodeMixShader');L(f.outputs[0],x.inputs[0]);L(tr.outputs[0],x.inputs[1]);L(gl.outputs[0],x.inputs[2]);L(x.outputs[0],t.nodes['Material Output'].inputs[0]);return m
def winmat():
    n=NT('janela');m=n.m;a=n.n('ShaderNodeAttribute',attribute_name='win');s=n.n('ShaderNodeSeparateColor');n.set(s.inputs[0],a.outputs['Color']);r,l,w_=s.outputs[0],s.outputs[1],s.outputs[2];uv=n.n('ShaderNodeUVMap',uv_map='UVMap');q=n.n('ShaderNodeSeparateXYZ');n.set(q.inputs[0],uv.outputs[0]);u,v=q.outputs[0],q.outputs[1]
    cur=m('MULTIPLY',m('LESS_THAN',m('ABSOLUTE',m('SUBTRACT',u,.5)),m('SUBTRACT',.5,m('MULTIPLY',r,.22))),1.) # cortina nas laterais
    vo=n.n('ShaderNodeTexVoronoi',distance='CHEBYCHEV');vo.inputs['Scale'].default_value=2.6;n.set(vo.inputs['Vector'],n.xyz(m('ADD',u,m('MULTIPLY',r,50.)),m('MULTIPLY',v,1.5),0.));vs=n.n('ShaderNodeSeparateColor');n.set(vs.inputs[0],vo.outputs['Color'])
    fur=m('MULTIPLY',m('LESS_THAN',v,m('ADD',.12,m('MULTIPLY',vs.outputs[0],.5))),.75) # moveis: silhueta
    lamp=m('MULTIPLY',m('GREATER_THAN',v,.90),1.6);b=m('MULTIPLY',m('ADD',m('ADD',.35,m('MULTIPLY',v,.75)),lamp),m('SUBTRACT',1.,fur));b=m('MULTIPLY',b,m('ADD',.45,m('MULTIPLY',cur,.55)))
    b=m('MULTIPLY',m('MULTIPLY',b,l),m('ADD',.35,m('MULTIPLY',r,1.3)));mx=n.n('ShaderNodeMix',data_type='RGBA');n.set(mx.inputs[0],w_);mx.inputs[6].default_value=(1,.63,.33,1);mx.inputs[7].default_value=(.9,.95,1,1)
    p=n.p.inputs;n.set(p['Emission Color'],mx.outputs[2]);n.set(p['Emission Strength'],b);p['Base Color'].default_value=(.012,.014,.018,1);p['Roughness'].default_value=.04;p['Coat Weight'].default_value=1;p['Coat Roughness'].default_value=.02;return n.mat
E=lambda n,cc,s:mat('e_'+n,(.8,.8,.8),.5,0,cc,s)
MT={ 'stone':tex('m_pedra','large_grey_tiles',.42,.6,.05,(.95,.9,.84)),'conc':tex('m_conc','brushed_concrete',.4,.8,.1,(.8,.8,.82)),'marb':tex('m_marm','marble_01',.5,.35,.05),
 'metal':mat('m_metal',(.12,.12,.125),.3,1,bump=.1,bs=60),'bronze':mat('m_bronze',(.30,.19,.10),.28,1,bump=.1,bs=60),'dark':mat('m_escuro',(.018,.018,.02),.4),'white':mat('m_branco',(.62,.61,.58),.5),'wood':tex('m_madeira','natural_walnut_veneer',.9,.55,.16,(.72,.60,.50)),'tile':tex('m_azulejo','long_white_tiles',1.1,.6,.05,(.62,.61,.58)),'glass':glass('m_vidro'),
 'warm':E('quente',(1,.72,.44),9),'neutral':E('neutra',(1,.88,.74),8),'cool':E('fria',(.8,.9,1),8),'strip':E('fita',(1,.76,.5),12),'fraca':E('fraca',(1,.76,.5),2.6),'lamp':E('poste',(1,.82,.62),45),'road':tex('m_asfalto','clean_asphalt',.3,.75,0,(.62,.62,.66),1.,.7),'side':tex('m_calcada','granite_tile',.45,.6,.0,(.80,.77,.74),.12,.5),'curb':tex('m_guia','brushed_concrete',.7,.8,.05,(.7,.7,.7)),
 'paint':mat('m_faixa',(.62,.62,.6),.4,bump=.5,bs=80),'plaster':tex('m_reboco','painted_plaster_wall',.5,.9,.1,(.55,.53,.50)),'floorw':tex('m_piso','herringbone_parquet',.6,.6,.10,(.50,.46,.42)),'soil':mat('m_terra',(.03,.02,.014),.95,bump=.8,bs=60),'red':mat('m_verm',(.22,.03,.022),.5),'cream':mat('m_creme',(.42,.40,.36),.6),'steel':mat('m_inox',(.6,.6,.6),.18,1),'holo':E('holo',(.35,.75,1),3)}
KEYS=list(MT);ST_=B() # geometria estatica
GQ=[]
def bx(x0,x1,y0,y1,z0,z1,m,b=.006):
    if m=='glass': # vidro: um plano so
        d=[abs(x1-x0),abs(y1-y0),abs(z1-z0)];k=d.index(min(d));x_,y_,z_=(x0+x1)/2,(y0+y1)/2,(z0+z1)/2
        GQ.append([[(x_,y0,z0),(x_,y1,z0),(x_,y1,z1),(x_,y0,z1)],[(x0,y_,z0),(x1,y_,z0),(x1,y_,z1),(x0,y_,z1)],[(x0,y0,z_),(x1,y0,z_),(x1,y1,z_),(x0,y1,z_)]][k]);return
    ST_.box(min(x0,x1),max(x0,x1),min(y0,y1),max(y0,y1),z0,z1,KEYS.index(m),b)
WIN=dict(v=[],f=[],uv=[],a=[])
def win(P,lit,w_):
    b=len(WIN['v']);WIN['v']+=P;WIN['f'].append((b,b+1,b+2,b+3));WIN['uv']+=[(0,0),(1,0),(1,1),(0,1)];WIN['a']+=[(RR.random(),lit,w_,1)]*4
FONT={}
def text(s,size,loc,rot,m,ext=.012,align='CENTER',font='b'):
    cu=bpy.data.curves.new('txt','FONT');cu.body=s;cu.size=size;cu.extrude=ext;cu.align_x=align;cu.align_y='CENTER'
    f={'b':'/usr/share/fonts/opentype/inter/InterDisplay-Medium.otf','r':'/usr/share/fonts/opentype/inter/Inter-Medium.otf'}[font]
    if os.path.exists(f):FONT[f]=FONT.get(f) or bpy.data.fonts.load(f);cu.font=FONT[f]
    o=bpy.data.objects.new('txt',cu);o.location=loc;o.rotation_euler=rot;cu.materials.append(MT[m] if isinstance(m,str) else m);LINK(o);return o
def light(loc,e,size,col,to=None,spot=None,sy=None):
    L=bpy.data.lights.new('l','SPOT' if spot else 'AREA');L.energy=e;L.color=col
    if spot:L.spot_size=spot;L.spot_blend=.8;L.shadow_soft_size=size
    else:
        L.size=size
        if sy:L.shape='RECTANGLE';L.size_y=sy
    o=bpy.data.objects.new('l',L);o.location=loc;o.rotation_euler=(V(to or (loc[0],loc[1],0))-V(loc)).to_track_quat('-Z','Y').to_euler();LINK(o);return o
# ---------------- objetos baixados (CC0, Poly Haven)
_A={}
def asset(name,only=None,raw=False):
    k=(name,only,raw)
    if k in _A:return _A[k]
    b=set(bpy.data.objects);bpy.ops.import_scene.gltf(filepath=f'{ASS}/{name}/{name}_1k.gltf' if os.path.exists(f'{ASS}/{name}/{name}_1k.gltf') else f'{ASS}/{name}/{name}_2k.gltf');bpy.context.view_layer.update();n=[o for o in bpy.data.objects if o not in b];out=[]
    for o in n:
        if o.type=='MESH' and (only is None or only in o.name):out.append((o.data,o.matrix_world.copy()))
    P=[mw@V(v.co) for me,mw in out for v in list(me.vertices)[::max(1,len(me.vertices)//3000)]];lo=V(map(min,zip(*P)));hi=V(map(max,zip(*P)));C_=M() if raw else M.Translation(-V(((lo.x+hi.x)/2,(lo.y+hi.y)/2,lo.z)))
    for o in n:bpy.data.objects.remove(o)
    _A[k]=[(me,C_@mw) for me,mw in out],hi-lo;return _A[k]
def put(name,loc,yaw=0,s=1.,only=None,rx=0,raw=False):
    X=M.Translation(V(loc))@M.Rotation(yaw,4,'Z')@M.Rotation(rx,4,'X')@M.Scale(s,4);r=[]
    for me,mw in asset(name,only,raw)[0]:o=bpy.data.objects.new('as',me);o.matrix_world=X@mw;LINK(o);r.append(o)
    return r
# ---------------- predios: fachada em coordenadas (u ao longo, d para fora, z)
def frame(ox,oy,du,dn): # du,dn = direcoes unitarias
    def f(u0,u1,d0,d1,z0,z1,m,b=.006):
        a=(ox+du[0]*u0+dn[0]*d0,oy+du[1]*u0+dn[1]*d0);e=(ox+du[0]*u1+dn[0]*d1,oy+du[1]*u1+dn[1]*d1);bx(a[0],e[0],a[1],e[1],z0,z1,m,b)
    def p(u,d,z):return (ox+du[0]*u+dn[0]*d,oy+du[1]*u+dn[1]*d,z)
    return f,p
def upper(F,P,W_,z0,h,sty,lit,flip):
    fh=(3.7,3.5,3.9,3.6)[sty];nf=int((h-z0)/fh);bay=(1.55,3.1,2.6,1.9)[sty];nb=max(1,round(W_/bay));bay=W_/nb;fr=('metal','stone','white','bronze')[sty];wt=RR.random()
    for k in range(nf):
        z=z0+k*fh;fl=RR.random()<lit*1.5;grp=0
        if sty==0:F(0,W_,-.3,.02,z,z+.55,'metal')
        elif sty==1:F(0,W_,-.3,.0,z,z+.75,'stone')
        elif sty==2:F(-.0,W_,-.3,.95 if k%1==0 else .1,z,z+.22,'white',.02);F(0,W_,.9,.93,z+.22,z+1.12,'glass',.002);F(0,W_,.88,.95,z+1.1,z+1.15,'metal')
        else:F(0,W_,-.3,.10,z,z+.38,'bronze')
        for i in range(nb):
            if i%3==0:grp=RR.random()
            on=(1 if grp<lit*1.3 and RR.random()<.9 else 0) if sty in(0,3) else (1 if RR.random()<lit else 0);d=(-.12,-.26,-.2,-.16)[sty];g=(.03,.42,.06,.05)[sty];zz0=z+(.55,.75,.22,.38)[sty];q=[P(i*bay+g,d,zz0),P((i+1)*bay-g,d,zz0),P((i+1)*bay-g,d,z+fh),P(i*bay+g,d,z+fh)]
            if flip:q=[q[1],q[0],q[3],q[2]]
            win(q,on*RR.uniform(.35,1.5),min(1,max(0,wt+RR.uniform(-.3,.3))))
    H=z0+nf*fh
    for i in range(nb+1):
        w_=(.035,.42,.05,.06)[sty];dp=(.24,.02,.0,.16)[sty];u0,u1=max(0,i*bay-w_),min(W_,i*bay+w_);F(u0,u1,-.3,dp,z0,H,fr)
    F(0,W_,-.5,.12,H,H+1.1,fr);return H
LET=[]
def shopfront(side,y0,y1,name,wall,inner,lum,sign='warm',door=.7):
    W_=y1-y0;F,P=frame(side*14,y0,(0,1),(-side,0));n=max(3,round(W_/2.35));b=(W_-1.2)/n
    F(0,.6,-.4,.06,.0,5,wall);F(W_-.6,W_,-.4,.06,0,5,wall);F(.6,W_-.6,-.3,.05,.0,.38,wall);F(0,W_,-.35,.1,4.12,5.05,wall);F(.3,W_-.3,.1,1.25,4.2,4.32,'metal',.015);F(.5,W_-.5,1.12,1.2,4.17,4.2,'strip',.002);F(.5,W_-.5,.12,.17,4.17,4.2,'strip',.002)
    di=int(n*door)
    for i in range(n+1):F(.6+i*b-.03,.6+i*b+.03,-.16,-.04,.38,4.12,'metal')
    F(.6,W_-.6,-.15,-.05,2.95,3.03,'metal')
    for i in range(n):F(.6+i*b,.6+(i+1)*b,-.105,-.095,.38 if i!=di else .02,4.12,'glass',.001)
    u=.6+di*b;F(u+.05,u+b-.05,-.3,.055,.0,.02,'steel');F(u+b/2-.02,u+b/2+.02,-.13,-.07,0,2.95,'metal')
    for q in (-.12,.12):F(u+b/2+q-.012,u+b/2+q+.012,-.05,-.025,.9,1.7,'steel')
    x0,x1=side*14.3,side*inner;ST0=lambda a,b_,cc,dd,z0,z1,m:bx(a,b_,cc,dd,z0,z1,m)
    ST0(x0,x1,y0+.2,y1-.2,.0,.17,'floorw');ST0(x1,x1+side*.2,y0,y1,0,5,'plaster');ST0(x0,x1,y0+.05,y0+.25,0,5,'plaster');ST0(x0,x1,y1-.25,y1-.05,0,5,'plaster');ST0(x0,x1,y0,y1,4.45,4.9,'white')
    for i in range(int(W_//2.6)): # luminarias do teto
        y=y0+1.6+i*2.6;ST0(side*14.9,side*(inner-.6),y-.05,y+.05,4.4,4.45,lum)
    text(name,.52,(side*13.86,(y0+y1)/2,4.6),(PI/2,0,-side*PI/2),{'warm':'strip'}.get(sign,sign),.03);LET.append(name)
# interiores
pal=[mat('cor%d'%i,cc,.55) for i,cc in enumerate([(.12,.035,.028),(.035,.045,.065),(.22,.17,.095),(.04,.06,.045),(.40,.38,.34),(.10,.06,.038),(.04,.04,.042),(.25,.22,.185)])]+[mat('gar%d'%i,cc,.06,coat=1) for i,cc in enumerate([(.006,.014,.006),(.030,.011,.003),(.008,.007,.006),(.020,.026,.012)])]+[glass('gar_claro',.80),mat('rotulo_a',(.42,.39,.32),.8,bump=.2),mat('rotulo_b',(.05,.048,.045),.7),mat('capsula',(.10,.03,.025),.35,.6),mat('capsula2',(.25,.20,.10),.35,.9)]
GO=B()
def goods(x0,x1,y0,y1,z,kind):
    y=y0
    while y<y1-.05:
        if kind=='book':w=RR.uniform(.02,.05);h=RR.uniform(.19,.29);GO.box(min(x0,x1),max(x0,x1),y,y+w,z,z+h,RR.randrange(8),.002);y+=w+.002+(RR.random()<.06)*.1
        elif kind=='box':w=RR.uniform(.1,.22);h=RR.uniform(.12,.3);GO.box(min(x0,x1)+.03,max(x0,x1)-.03,y,y+w,z,z+h,RR.choice((4,4,2,7,7,5,6,0,1,3)),.004);GO.box(min(x0,x1)+.0292,max(x0,x1)-.0292,y+w*.12,y+w*.88,z+h*.3,z+h*.62,RR.choice((13,13,14)),.0005);y+=w+(.004 if RR.random()<.8 else .1)
        else: # garrafas em grupos iguais: vidro escuro, rotulo e capsula
            r=RR.uniform(.034,.040);h=RR.uniform(.27,.325);g_=8+RR.choice((0,0,1,1,2,3,4));lb=RR.choice((13,13,14));cp=RR.choice((15,16,6));l0,l1=RR.uniform(.14,.2),RR.uniform(.40,.5)
            for _q in range(RR.randint(3,7)):
                if y>y1-.09:break
                xx=(x0+x1)/2+RR.uniform(-.012,.012);nk=r*.36
                GO.lathe((xx,y+r,z),(0,0,1),[(r*.86,0),(r,.006),(r,h*.58),(r*.93,h*.64),(r*.62,h*.70),(nk*1.1,h*.76),(nk,h*.80),(nk,h*.985),(nk*.8,h)],g_,18)
                GO.lathe((xx,y+r,z),(0,0,1),[(r+.0006,h*l0),(r+.0006,h*l1)],lb,18);GO.lathe((xx,y+r,z),(0,0,1),[(nk+.001,h*.84),(nk+.001,h*.99),(nk*.5,h*1.004)],cp,14);y+=2*r+RR.uniform(.008,.02)
            y+=RR.uniform(.02,.10)
def shelf(x,side,y0,y1,kind,lev=5): # estante encostada em x, abre para a rua
    a,b=x,x-side*.34
    for k in range(lev+1):bx(a,b,y0,y1,.17+k*.46,.2+k*.46,'wood')
    bx(b+side*.005,b-side*.0,y0,y1,.17+lev*.46+.03,.17+lev*.46+.045,'strip')
    for y in np.arange(y0,y1+.01,1.1):bx(a,b,y-.015,y+.015,.17,.2+lev*.46,'wood')
    for k in range(lev):goods(a-side*.02,b+side*.05,y0+.03,y1-.03,.2+k*.46,kind)
def table(x,y,w,d,h,m='wood'):bx(x-w/2,x+w/2,y-d/2,y+d/2,h-.05,h,m);bx(x-w/2+.08,x+w/2-.08,y-d/2+.08,y+d/2-.08,.17,h-.05,'dark')
exec(open(here+'/rua_cena.py').read())
