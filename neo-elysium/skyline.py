# NEO ELYSIUM - skyline noturno (Blender/bpy + Cycles). python3 skyline.py saida.exr largura altura amostras
import bpy,math,random,sys,time
import numpy as np
OUT,RW,RH,SM=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]),int(sys.argv[4])
R=random.Random(7)
bpy.ops.wm.read_factory_settings(use_empty=True);sc=bpy.context.scene
sc.render.engine='CYCLES';c=sc.cycles;c.device='CPU';c.samples=SM;c.use_denoising=True;c.max_bounces=4;c.glossy_bounces=3;c.diffuse_bounces=1;c.transmission_bounces=0
c.sample_clamp_indirect=6;c.use_adaptive_sampling=True;c.adaptive_threshold=.02
sc.render.resolution_x=RW;sc.render.resolution_y=RH;sc.render.resolution_percentage=100
vl=sc.view_layers[0];vl.use_pass_position=True

class G: # acumulador de malha: vertices, faces, uv por canto, atributo por vertice
    def __init__(s):s.v=[];s.f=[];s.uv=[];s.a=[];s.m=[]
    def loft(s,rings,attr,capmat=1):
        n=len(rings[0]);b=len(s.v)
        for r in rings:
            s.v.extend(r);s.a.extend([attr]*n)
        per=[0]
        r0=max(rings,key=lambda r:abs(r[0][0]-r[n//2][0])+abs(r[0][1]-r[n//2][1]))
        for i in range(n):
            p,q=r0[i],r0[(i+1)%n];per.append(per[-1]+math.hypot(p[0]-q[0],p[1]-q[1]))
        for k in range(len(rings)-1):
            z0,z1=rings[k][0][2],rings[k+1][0][2]
            for i in range(n):
                j=(i+1)%n;s.f.append((b+k*n+i,b+k*n+j,b+(k+1)*n+j,b+(k+1)*n+i));s.uv+=[(per[i],z0),(per[i+1],z0),(per[i+1],z1),(per[i],z1)];s.m.append(0)
        t=b+(len(rings)-1)*n;s.f.append(tuple(range(t,t+n)));s.uv+=[(0,0)]*n;s.m.append(capmat)
    def box(s,x0,x1,y0,y1,z0,z1,attr=(0,0,0,0),capmat=0):
        s.loft([[(x0,y0,z),(x1,y0,z),(x1,y1,z),(x0,y1,z)] for z in (z0,z1)],attr,capmat)
    def make(s,name,mats):
        me=bpy.data.meshes.new(name);me.from_pydata(s.v,[],s.f)
        u=me.uv_layers.new(name='UVMap');u.data.foreach_set('uv',np.array(s.uv,np.float32).ravel())
        at=me.attributes.new('bd','FLOAT_COLOR','POINT');at.data.foreach_set('color',np.array(s.a,np.float32).ravel())
        for m in mats:me.materials.append(m)
        me.polygons.foreach_set('material_index',s.m);me.update()
        o=bpy.data.objects.new(name,me);bpy.context.collection.objects.link(o);return o

class NT: # atalho para nos de shader
    def __init__(s,name):
        s.mat=bpy.data.materials.new(name);s.mat.use_nodes=True;s.t=s.mat.node_tree;s.p=s.t.nodes['Principled BSDF']
    def n(s,kind,**k):
        x=s.t.nodes.new(kind)
        for a,b in k.items():setattr(x,a,b)
        return x
    def set(s,sock,v):
        if hasattr(v,'links') or hasattr(v,'is_output'):s.t.links.new(v,sock)
        else:sock.default_value=v
    def m(s,op,*a):
        x=s.n('ShaderNodeMath',operation=op)
        for i,v in enumerate(a):s.set(x.inputs[i],v)
        return x.outputs[0]
    def xyz(s,a,b,c):
        x=s.n('ShaderNodeCombineXYZ')
        for i,v in enumerate((a,b,c)):s.set(x.inputs[i],v)
        return x.outputs[0]
    def rnd(s,a,b,c):
        x=s.n('ShaderNodeTexWhiteNoise',noise_dimensions='3D');s.set(x.inputs[0],s.xyz(a,b,c));return x.outputs[0],x.outputs[1]
def simple(name,col,rough=.6,metal=0,em=None,es=0):
    n=NT(name);p=n.p.inputs;p['Base Color'].default_value=(*col,1);p['Roughness'].default_value=rough;p['Metallic'].default_value=metal
    if em:p['Emission Color'].default_value=(*em,1);p['Emission Strength'].default_value=es
    return n.mat

# ---------------- fachada: bd=(semente, fracao acesa, estilo, altura/1000)
def facade():
    n=NT('fachada');m=n.m;uv=n.n('ShaderNodeUVMap',uv_map='UVMap');s=n.n('ShaderNodeSeparateXYZ');n.set(s.inputs[0],uv.outputs[0]);U,V=s.outputs[0],s.outputs[1]
    at=n.n('ShaderNodeAttribute',attribute_name='bd');sc_=n.n('ShaderNodeSeparateColor');n.set(sc_.inputs[0],at.outputs['Color']);seed,lit,sty=sc_.outputs[0],sc_.outputs[1],sc_.outputs[2];H=m('MULTIPLY',at.outputs['Alpha'],1000.)
    ofc=m('GREATER_THAN',sty,.4)                       # 0 residencial, 1 escritorio (pano de vidro)
    cw=m('ADD',2.9,m('MULTIPLY',ofc,-1.3));cu=m('DIVIDE',U,cw);cv=m('DIVIDE',V,3.7)
    iu,iv=m('FLOOR',cu),m('FLOOR',cv);fu,fv=m('FRACT',cu),m('FRACT',cv);sd=m('MULTIPLY',seed,977.)
    wu=m('LESS_THAN',m('ABSOLUTE',m('SUBTRACT',fu,.5)),m('ADD',.27,m('MULTIPLY',ofc,.19)))
    wv=m('LESS_THAN',m('ABSOLUTE',m('SUBTRACT',fv,.52)),m('ADD',.27,m('MULTIPLY',ofc,.11)));win=m('MULTIPLY',wu,wv)
    r1,rc=n.rnd(iu,iv,sd);fl,_=n.rnd(3.,iv,sd);grp,_=n.rnd(m('FLOOR',m('DIVIDE',iu,6.)),iv,m('ADD',sd,31.))
    # escritorio: andares/salas inteiras acesas; residencial: janela a janela
    po=m('MULTIPLY',m('LESS_THAN',grp,m('MULTIPLY',lit,m('MULTIPLY',m('POWER',fl,1.5),2.4))),m('LESS_THAN',r1,.86));pr=m('LESS_THAN',r1,lit)
    on=m('ADD',m('MULTIPLY',ofc,po),m('MULTIPLY',m('SUBTRACT',1.,ofc),pr))
    rs=n.n('ShaderNodeSeparateColor');n.set(rs.inputs[0],rc)
    br=m('ADD',.25,m('MULTIPLY',m('POWER',rs.outputs[1],2.5),2.6));grad=m('ADD',.45,m('MULTIPLY',fv,.9)) # teto mais claro
    E=m('MULTIPLY',m('MULTIPLY',win,on),m('MULTIPLY',br,grad))
    tone=m('ADD',m('MULTIPLY',m('SUBTRACT',1.,ofc),rs.outputs[2]),m('MULTIPLY',ofc,m('ADD',m('MULTIPLY',grp,.35),m('MULTIPLY',m('FRACT',m('MULTIPLY',seed,7.3)),.65))))
    cr=n.n('ShaderNodeValToRGB');e=cr.color_ramp.elements;e[0].color=(1,.47,.17,1);e[1].color=(.72,.86,1,1);x=e.new(.45);x.color=(1,.66,.36,1);x=e.new(.8);x.color=(1,.86,.68,1);n.set(cr.inputs[0],tone)
    # coroamento iluminado suave em alguns predios
    top=m('MULTIPLY',m('SMOOTH_MIN',1.,m('MAXIMUM',0.,m('DIVIDE',m('SUBTRACT',V,m('SUBTRACT',H,14.)),14.)),.1),m('GREATER_THAN',seed,.8))
    top=m('MULTIPLY',top,m('LESS_THAN',m('FRACT',m('MULTIPLY',cu,.5)),.8))
    n.set(n.p.inputs['Emission Color'],cr.outputs[0]);n.set(n.p.inputs['Emission Strength'],m('ADD',m('MULTIPLY',E,1.5),m('MULTIPLY',top,.45)))
    # vidro escuro x estrutura
    mx=n.n('ShaderNodeMix',data_type='RGBA');n.set(mx.inputs[0],win);fr=n.n('ShaderNodeValToRGB');fe=fr.color_ramp.elements;fe[0].color=(.05,.05,.055,1);fe[1].color=(.32,.29,.25,1);n.set(fr.inputs[0],m('FRACT',m('MULTIPLY',seed,13.7)))
    n.set(mx.inputs[6],fr.outputs[0]);mx.inputs[7].default_value=(.012,.016,.02,1);n.set(n.p.inputs['Base Color'],mx.outputs[2])
    n.set(n.p.inputs['Roughness'],m('SUBTRACT',.45,m('MULTIPLY',win,.4)));n.p.inputs['IOR'].default_value=1.7
    # cada vidro levemente torto: quebra os reflexos como em fachada real
    ge=n.n('ShaderNodeNewGeometry');va=n.n('ShaderNodeVectorMath',operation='SUBTRACT');n.set(va.inputs[0],rc);va.inputs[1].default_value=(.5,.5,.5)
    vs=n.n('ShaderNodeVectorMath',operation='SCALE');n.set(vs.inputs[0],va.outputs[0]);vs.inputs['Scale'].default_value=.018
    vd=n.n('ShaderNodeVectorMath',operation='ADD');n.set(vd.inputs[0],ge.outputs['Normal']);n.set(vd.inputs[1],vs.outputs[0]);vn=n.n('ShaderNodeVectorMath',operation='NORMALIZE');n.set(vn.inputs[0],vd.outputs[0]);n.set(n.p.inputs['Normal'],vn.outputs[0])
    return n.mat
FA=facade();ROOF=simple('telhado',(.07,.07,.075),.8);STEEL=simple('aco',(.5,.5,.52),.28,1);WHITE=simple('claro',(.55,.54,.5),.5)
def water():
    n=NT('agua');n.p.inputs['Base Color'].default_value=(.003,.008,.012,1);n.p.inputs['Roughness'].default_value=.06;n.p.inputs['IOR'].default_value=1.33
    g=n.n('ShaderNodeNewGeometry');h=None
    for scl,st,amp in ((.035,(1,1.9,1),1.),(.16,(1,1.6,1),.34),(.7,(1,1.3,1),.09)):
        mp=n.n('ShaderNodeMapping');n.set(mp.inputs[0],g.outputs['Position']);mp.inputs['Scale'].default_value=st;t=n.n('ShaderNodeTexNoise');n.set(t.inputs[0],mp.outputs[0]);t.inputs['Scale'].default_value=scl;t.inputs['Detail'].default_value=3
        q=n.m('MULTIPLY',t.outputs[0],amp);h=q if h is None else n.m('ADD',h,q)
    b=n.n('ShaderNodeBump');n.set(b.inputs['Height'],h);b.inputs['Distance'].default_value=2.4;b.inputs['Strength'].default_value=.55;n.set(n.p.inputs['Normal'],b.outputs[0]);return n.mat
PX,PY=104,96 # passo dos quarteiroes
def ground(): # ruas com pocas de luz dos postes
    n=NT('chao');m=n.m;g=n.n('ShaderNodeNewGeometry');s=n.n('ShaderNodeSeparateXYZ');n.set(s.inputs[0],g.outputs['Position']);x,y=s.outputs[0],s.outputs[1]
    dx=m('ABSOLUTE',m('SUBTRACT',m('FRACT',m('DIVIDE',x,float(PX))),.5));dy=m('ABSOLUTE',m('SUBTRACT',m('FRACT',m('DIVIDE',y,float(PY))),.5))
    road=m('MAXIMUM',m('GREATER_THAN',dx,.39),m('GREATER_THAN',dy,.39))
    p=m('ADD',.35,m('MULTIPLY',.65,m('ABSOLUTE',m('SINE',m('MULTIPLY',m('ADD',x,y),.105)))))
    n.p.inputs['Base Color'].default_value=(.05,.05,.05,1);n.p.inputs['Roughness'].default_value=.4;n.p.inputs['Emission Color'].default_value=(1,.62,.32,1);n.set(n.p.inputs['Emission Strength'],m('MULTIPLY',m('MULTIPLY',road,p),.32));return n.mat

# ---------------- cidade
def shape(cx,cy,w,d,z,n,p,rot):
    r=[]
    for i in range(n):
        a=2*math.pi*(i+.5)/n;ca,sa=math.cos(a),math.sin(a);x=w/2*math.copysign(abs(ca)**p,ca);y=d/2*math.copysign(abs(sa)**p,sa);r.append((cx+x*math.cos(rot)-y*math.sin(rot),cy+x*math.sin(rot)+y*math.cos(rot),z))
    return r
C=G();ST=G();TREE=G();BEA=G();LAMP=G()
centers=[(-250,520,250,360),(620,900,230,330),(-1250,1100,260,300),(1650,1500,300,320),(150,1900,300,430),(-2300,2300,380,300),(2700,2700,400,320)]
SUPER=[(-330,430,62,640,'twist'),(60,560,74,880,'needle'),(420,480,58,520,'lens'),(-760,760,66,560,'steps'),(830,820,64,700,'twist'),(-1330,1050,70,610,'needle'),(1500,1250,72,650,'lens'),(300,1500,80,980,'needle'),(-480,1700,76,760,'steps'),(2150,2000,80,720,'twist'),(-2100,1900,80,690,'lens')]
def hmap(x,y):return 26+sum(A*math.exp(-((x-a)**2+(y-b)**2)/(2*s*s)) for a,b,s,A in centers)*.62
def tree(x,y,z,h):
    n=6;rr=h*.38;TREE.loft([[(x+rr*k*math.cos(i*1.047+z+q)*R.uniform(.75,1.2),y+rr*k*math.sin(i*1.047+z+q)*R.uniform(.75,1.2),z+h*q) for i in range(n)] for q,k in ((.18,.25),(.35,.95),(.6,1),(.82,.7),(1,.12))],(0,0,0,0),0)
for i in range(-38,39):
    for j in range(0,58):
        X=(i+.5)*PX+0;Y=(j+.5)*PY+60-60%PY
        Y=(j+1)*PY
        X=i*PX+PX/2
        if abs(X)>900+Y*.75+500:continue
        if any(math.hypot(X-a,Y-b)<62 for a,b,_,_,_ in SUPER):continue
        W,D=PX*.76,PY*.76;hm=hmap(X,Y)
        if R.random()<.05: # praca arborizada
            for _ in range(26):tree(X+R.uniform(-.45,.45)*W,Y+R.uniform(-.45,.45)*D,0,R.uniform(7,13))
            continue
        nx,ny=R.choice([(1,1),(2,1),(1,2),(2,2),(2,2),(3,2)]) if hm<170 else R.choice([(1,1),(1,1),(2,1),(2,2)])
        for a in range(nx):
            for b in range(ny):
                bw,bd=W/nx-R.uniform(1,7),D/ny-R.uniform(1,7);x=X-W/2+W/nx*(a+.5);y=Y-D/2+D/ny*(b+.5)
                h=max(14,hm*math.exp(R.gauss(-.12,.42)));h=min(h,470);k=R.random();sty=R.random() if hm<150 else .3+.7*R.random();at=(R.random(),R.uniform(.05,.34),sty,h/1000)
                if nx*ny==1:bw*=.8;bd*=.8
                if k<.5 or h<45:
                    if h>70: # base + torre recuada
                        hb=R.uniform(14,30);C.box(x-bw/2,x+bw/2,y-bd/2,y+bd/2,0,hb,(at[0],.6,.7,hb/1000),1);f=R.uniform(.62,.85);bw*=f;bd*=f;C.box(x-bw/2,x+bw/2,y-bd/2,y+bd/2,hb,h,at,1)
                    else:C.box(x-bw/2,x+bw/2,y-bd/2,y+bd/2,0,h,at,1)
                elif k<.72:
                    z=0;f=1;q=R.randint(3,5)
                    for t in range(q):
                        z1=h*((t+1)/q)**.8;C.loft([shape(x,y,bw*f*1.05,bd*f*1.05,zz,16,.32,0) for zz in (z,z1)],at,1);z=z1;f*=R.uniform(.78,.93)
                else:
                    p=R.choice([1.,.6,.35]);C.loft([shape(x,y,bw*(1-.18*(q/7)**2),bd*(1-.18*(q/7)**2),h*q/7,24,p,0) for q in range(8)],at,1);bw*=.7;bd*=.7
                # casa de maquinas, antena, luz vermelha
                for _ in range(R.randint(1,3)):
                    u,v=R.uniform(-.22,.22)*bw,R.uniform(-.22,.22)*bd;q=R.uniform(3,8);ST.box(x+u-q/2,x+u+q/2,y+v-q/2,y+v+q/2,h,h+R.uniform(2,6))
                if h<60 and R.random()<.35:
                    for _ in range(7):tree(x+R.uniform(-.35,.35)*bw,y+R.uniform(-.35,.35)*bd,h,R.uniform(3,6))
                if h>150 and R.random()<.5:
                    q=R.uniform(18,45);ST.box(x-.5,x+.5,y-.5,y+.5,h,h+q);BEA.box(x-.8,x+.8,y-.8,y+.8,h+q,h+q+1.4)
# supertorres esculpidas
EDGE=G()
for x,y,w,h,kind in SUPER:
    at=(R.uniform(.82,1),R.uniform(.17,.27),R.uniform(.55,1),h/1000);N=40
    if kind=='steps':
        z=0;f=1.25
        for t in range(7):
            z1=h*((t+1)/7)**.88;C.loft([shape(x,y,w*f,w*f*.8,zz,32,.4,.3) for zz in (z,z1)],(at[0]-.3,*at[1:]),1)
            for q in range(22): # jardins nos terracos
                a=q*.285;tree(x+w*f*.44*math.cos(a+.3),y+w*f*.35*math.sin(a+.3),z1,6)
            z=z1;f*=.84
        top=w*f*.5
    else:
        rs=[]
        for q in range(N+1):
            t=q/N
            if kind=='twist':s,r,p=1.05-.45*t**1.5,t*1.7,.38
            elif kind=='needle':s,r,p=(1.3*(1-t)**1.25+.16),0,.7
            else:s,r,p=.55+.75*math.sin(math.pi*(.22+.72*t)),.4,1.
            rs.append(shape(x,y,w*s,w*s*(.6 if kind=='lens' else 1),h*t,40,p,r))
        C.loft(rs,at,1)
        for i in ((5,15,25,35) if kind=='twist' else (0,20) if kind=='lens' else ()): # fio de luz fino nas quinas
            line=[r[i] for r in rs]
            for a,b in zip(line,line[1:]):EDGE.loft([[(q[0]-.35,q[1]-.35,q[2]),(q[0]+.35,q[1]-.35,q[2]),(q[0]+.35,q[1]+.35,q[2]),(q[0]-.35,q[1]+.35,q[2])] for q in (a,b)],(0,0,0,0),0)
    q=h*.09;ST.loft([shape(x,y,2.6*k,2.6*k,h+q*t,8,1,0) for t,k in ((0,1),(1,.25))],(0,0,0,0),0);BEA.box(x-1,x+1,y-1,y+1,h+q,h+q+2)
def tube(g,p,q,w,h,z,sag=0,attr=(0,0,0,0),n=14):
    L=math.hypot(q[0]-p[0],q[1]-p[1]);nx,ny=-(q[1]-p[1])/L*w/2,(q[0]-p[0])/L*w/2;b=len(g.v)
    for i in range(n+1):
        t=i/n;x,y=p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t;zz=z+sag*4*t*(1-t);g.v+=[(x-nx,y-ny,zz),(x+nx,y+ny,zz),(x+nx,y+ny,zz+h),(x-nx,y-ny,zz+h)];g.a+=[attr]*4
    for i in range(n):
        for k in range(4):
            l=(k+1)%4;g.f.append((b+4*i+k,b+4*i+l,b+4*i+4+l,b+4*i+4+k));u0,u1=L*i/n,L*(i+1)/n;v0,v1=(0,0) if k in(0,2) else ((0,3.6) if k==1 else (3.6,0));g.uv+=[(u0,v0),(u0,v1),(u1,v1),(u1,v0)];g.m.append(0)
BR=G()
for a,b,z in ((0,1,230),(1,2,300),(2,4,260),(0,3,190),(1,7,420)):tube(BR,SUPER[a][:2],SUPER[b][:2],9,5,z,12,(.5,1.,1.,.9))
# orla: calcadao, postes, arvores, viaduto e trem magnetico
ST.box(-3600,3600,-6,34,-6,2.2);x=-1900
while x<1900:
    LAMP.box(x-.35,x+.35,-2,-1.3,8,8.5);ST.box(x-.1,x+.1,-1.8,-1.6,2,8);tree(x+9,R.uniform(8,26),2.2,R.uniform(8,13));tree(x+16,R.uniform(8,26),2.2,R.uniform(7,12));x+=24
tube(ST,(-3600,44),(3600,44),7,2,24,0,n=60)
for x in range(-3600,3600,48):ST.box(x-1,x+1,43,45,0,24)
TR=G()
for t0 in (-560,310):
    for k in range(7):tube(TR,(t0+k*27,44),(t0+k*27+25.6,44),4.4,3.6,26.3,0,(.3,1.,1.,.9),2)
# transito: rua (pontos) e corredores aereos
HL=G();TL=G();BODY=G()
for _ in range(9000):
    if R.random()<.55:x=round(R.uniform(-24,24))*PX+R.choice((-7,-3.5,3.5,7));y=R.uniform(50,4000);a=1
    else:y=round(R.uniform(.5,30))*PY+PY/2+R.choice((-6,-3,3,6));x=R.uniform(-2400,2400);a=0
    g=HL if R.random()<.5 else TL;g.box(x-.45,x+.45,y-.45,y+.45,.8,1.5)
def craft(x,y,z,dx,s): # veiculo voador: casco liso + luzes
    BODY.loft([[(x+dx*u*s,y+s*v*.42*math.cos(a*.785),z+s*v*.2*math.sin(a*.785)+s*.03*v) for a in range(8)] for u,v in ((-1,.35),(-.6,.85),(-.1,1),(.45,.8),(.85,.4),(1,.08))],(0,0,0,0),0)
    q=.05*s
    for sg in (-1,1):HL.box(x+dx*.9*s-q,x+dx*.9*s+q,y+sg*.18*s-q,y+sg*.18*s+q,z-q,z+q);TL.box(x-dx*s-q,x-dx*s+q,y+sg*.14*s-q,y+sg*.14*s+q,z-q*.6,z+q*.6)
for ly,lz,dx,n,sp in ((20,95,1,46,62),(34,112,-1,46,62),(PY*3.5,175,1,50,70),(PY*3.5+14,192,-1,50,70),(PY*9.5,300,1,60,80),(PY*9.5+16,320,-1,60,80),(-190,60,1,7,190),(-230,74,-1,7,210)):
    x=-n*sp/2
    for _ in range(n):x+=sp*R.uniform(.45,1.55);craft(x,ly+R.uniform(-2,2),lz+R.uniform(-3,3),dx,R.choice((2.6,3,3.4,6.5)))
C.make('cidade',[FA,ROOF]);ST.make('estrutura',[STEEL]);BR.make('pontes',[FA]);TR.make('trem',[FA]);BODY.make('naves',[simple('pintura',(.6,.6,.62),.18,.6)])
TREE.make('arvores',[simple('folhas',(.035,.075,.02),.9)])
EDGE.make('quinas',[simple('fio',(.8,.8,.8),.5,0,(1,.84,.66),2.2)]);BEA.make('sinal',[simple('sinal',(.3,0,0),.5,0,(1,.05,.02),14)]);LAMP.make('postes',[simple('poste',(1,1,1),.5,0,(1,.74,.45),60)])
HL.make('farol',[simple('farol',(1,1,1),.5,0,(1,.93,.82),16)]);TL.make('lanterna',[simple('lanterna',(1,0,0),.5,0,(1,.06,.03),9)])
def plane(x0,x1,y0,y1,z,mat):
    g=G();g.v=[(x0,y0,z),(x1,y0,z),(x1,y1,z),(x0,y1,z)];g.f=[(0,1,2,3)];g.uv=[(0,0)]*4;g.a=[(0,0,0,0)]*4;g.m=[0];g.make('p',[mat])
plane(-9000,9000,0,14000,0,ground());plane(-9000,9000,-6000,0,-3,water())
# ceu: noite com clarao urbano no horizonte e nuvens tenues
w=bpy.data.worlds.new('w');sc.world=w;w.use_nodes=True;t=w.node_tree;bg=t.nodes['Background'];tc=t.nodes.new('ShaderNodeTexCoord');s=t.nodes.new('ShaderNodeSeparateXYZ');t.links.new(tc.outputs['Generated'],s.inputs[0])
cr=t.nodes.new('ShaderNodeValToRGB');e=cr.color_ramp.elements;e[0].position=0;e[0].color=(.15,.105,.095,1);e[1].position=.6;e[1].color=(.007,.016,.042,1);q=e.new(.12);q.color=(.062,.062,.092,1);q=e.new(.3);q.color=(.022,.036,.075,1);t.links.new(s.outputs[2],cr.inputs[0])
mp=t.nodes.new('ShaderNodeMapping');mp.inputs['Scale'].default_value=(1.6,1.6,7);t.links.new(tc.outputs['Generated'],mp.inputs[0]);no=t.nodes.new('ShaderNodeTexNoise');no.inputs['Scale'].default_value=1.7;no.inputs['Detail'].default_value=7;t.links.new(mp.outputs[0],no.inputs[0])
rr=t.nodes.new('ShaderNodeMapRange');rr.inputs[1].default_value=.42;rr.inputs[2].default_value=.75;rr.inputs[3].default_value=.7;rr.inputs[4].default_value=2.3;t.links.new(no.outputs[0],rr.inputs[0]);t.links.new(cr.outputs[0],bg.inputs[0]);t.links.new(rr.outputs[0],bg.inputs[1])
L=bpy.data.lights.new('lua','SUN');L.energy=.07;L.color=(.6,.72,1);lo=bpy.data.objects.new('lua',L);lo.rotation_euler=(.9,.35,.3);bpy.context.collection.objects.link(lo)
cd=bpy.data.cameras.new('cam');cam=bpy.data.objects.new('cam',cd);bpy.context.collection.objects.link(cam);sc.camera=cam;cd.lens=27;cd.clip_end=30000;cam.location=(-60,-830,92);cam.rotation_euler=(math.radians(97.2),0,math.radians(-1.5));cd.shift_y=-.02
im=sc.render.image_settings
if hasattr(im,'media_type'):im.media_type='MULTI_LAYER_IMAGE'
im.file_format='OPEN_EXR_MULTILAYER';sc.render.filepath=OUT;sc.render.use_file_extension=False
print('faces',len(C.f));t0=time.time();bpy.ops.render.render(write_still=True);print('TIME',time.time()-t0)
