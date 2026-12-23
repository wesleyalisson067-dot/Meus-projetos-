# NEO ELYSIUM - construcao da cidade (usado por filme.py)
import bpy,math,random,sys,time
import numpy as np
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
    cr=n.n('ShaderNodeValToRGB');e=cr.color_ramp.elements;e[0].color=(1,.47,.17,1);e[1].color=(.72,.86,1,1);x=e.new(.36);x.color=(1,.66,.37,1);x=e.new(.66);x.color=(1,.87,.72,1);n.set(cr.inputs[0],tone)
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
FA=facade();ROOF=simple('telhado',(.16,.16,.165),.75);STEEL=simple('aco',(.5,.5,.52),.28,1);WHITE=simple('claro',(.55,.54,.5),.5)
def water():
    n=NT('agua');n.p.inputs['Base Color'].default_value=(.003,.008,.012,1);n.p.inputs['Roughness'].default_value=.06;n.p.inputs['IOR'].default_value=1.33
    g=n.n('ShaderNodeNewGeometry');h=None
    for scl,st,amp in ((.035,(1,1.9,1),1.),(.16,(1,1.6,1),.34),(.7,(1,1.3,1),.09)):
        mp=n.n('ShaderNodeMapping');n.set(mp.inputs[0],g.outputs['Position']);mp.inputs['Scale'].default_value=st;t=n.n('ShaderNodeTexNoise',noise_dimensions='4D');n.set(t.inputs['Vector'],mp.outputs[0]);t.inputs['Scale'].default_value=scl;t.inputs['Detail'].default_value=3
        q=n.m('MULTIPLY',t.outputs[0],amp);h=q if h is None else n.m('ADD',h,q)
    b=n.n('ShaderNodeBump');n.set(b.inputs['Height'],h);b.inputs['Distance'].default_value=2.4;b.inputs['Strength'].default_value=.55;n.set(n.p.inputs['Normal'],b.outputs[0]);return n.mat
PX,PY=104,96 # passo dos quarteiroes
def ground(): # ruas com pocas de luz dos postes
    n=NT('chao');m=n.m;g=n.n('ShaderNodeNewGeometry');s=n.n('ShaderNodeSeparateXYZ');n.set(s.inputs[0],g.outputs['Position']);x,y=s.outputs[0],s.outputs[1]
    dx=m('ABSOLUTE',m('SUBTRACT',m('FRACT',m('DIVIDE',x,float(PX))),.5));dy=m('ABSOLUTE',m('SUBTRACT',m('FRACT',m('DIVIDE',y,float(PY))),.5))
    rx,ry=m('GREATER_THAN',dx,.39),m('GREATER_THAN',dy,.39)
    def pools(al,across):
        p=m('POWER',m('ABSOLUTE',m('SINE',m('MULTIPLY',al,math.pi/26))),5.);side=m('SUBTRACT',1.,m('MULTIPLY',m('ABSOLUTE',m('SUBTRACT',across,.44)),12.));return m('ADD',.16,m('MULTIPLY',p,m('MAXIMUM',side,.15)))
    v=m('MAXIMUM',m('MULTIPLY',rx,pools(y,dx)),m('MULTIPLY',ry,pools(x,dy)))
    ns=n.n('ShaderNodeTexNoise');n.set(ns.inputs['Vector'],g.outputs['Position']);ns.inputs['Scale'].default_value=.004;v=m('MULTIPLY',v,m('ADD',.35,m('MULTIPLY',ns.outputs[0],1.3)))
    n.p.inputs['Base Color'].default_value=(.045,.045,.045,1);n.p.inputs['Roughness'].default_value=.35;n.p.inputs['Emission Color'].default_value=(1,.66,.38,1);n.set(n.p.inputs['Emission Strength'],m('MULTIPLY',v,.34));return n.mat

# ---------------- cidade
def shape(cx,cy,w,d,z,n,p,rot):
    r=[]
    for i in range(n):
        a=2*math.pi*(i+.5)/n;ca,sa=math.cos(a),math.sin(a);x=w/2*math.copysign(abs(ca)**p,ca);y=d/2*math.copysign(abs(sa)**p,sa);r.append((cx+x*math.cos(rot)-y*math.sin(rot),cy+x*math.sin(rot)+y*math.cos(rot),z))
    return r
C=G();ST=G();BEA=G();LAMP=G();WARM=G()
centers=[(-250,520,250,360),(620,900,230,330),(-1250,1100,260,300),(1650,1500,300,320),(150,1900,300,430),(-2300,2300,380,300),(2700,2700,400,320)]
SUPER=[(-330,430,62,640,'twist'),(60,560,74,880,'needle'),(420,480,58,520,'lens'),(-760,760,66,560,'steps'),(830,820,64,700,'twist'),(-1330,1050,70,610,'needle'),(1500,1250,72,650,'lens'),(300,1500,80,980,'needle'),(-480,1700,76,760,'steps'),(2150,2000,80,720,'twist'),(-2100,1900,80,690,'lens')]
def hmap(x,y):return 26+sum(A*math.exp(-((x-a)**2+(y-b)**2)/(2*s*s)) for a,b,s,A in centers)*.62
TREES=[]
def tree(x,y,z,h):TREES.append((x,y,z,h))
def plant(mats):
    base=[]
    for k in range(4):
        g=G();blobs=[(R.uniform(-.2,.2),R.uniform(-.2,.2),R.uniform(.42,.82),R.uniform(.16,.27)) for _ in range(9)]
        for _ in range(620):
            a,b,q,rr=R.choice(blobs);t=R.uniform(0,6.283);u=R.uniform(-1,1);e=rr*R.uniform(.7,1.05);w=math.sqrt(1-u*u);p=(a+e*w*math.cos(t),b+e*w*math.sin(t),q+e*u*.8);l=.034
            d1=[R.gauss(0,1) for _ in range(3)];d2=[R.gauss(0,1) for _ in range(3)];n1=math.sqrt(sum(v*v for v in d1));n2=math.sqrt(sum(v*v for v in d2));o=len(g.v)
            for sa,sb in ((-1,-1),(1,-1),(1,1),(-1,1)):g.v.append(tuple(p[i]+l*(sa*d1[i]/n1+sb*d2[i]/n2) for i in range(3)));g.a.append((0,0,0,0))
            g.f.append((o,o+1,o+2,o+3));g.uv+=[(0,0)]*4;g.m.append(0)
        g.loft([[(.02*math.cos(i*1.05)*q,.02*math.sin(i*1.05)*q,zz) for i in range(6)] for zz,q in ((0,1),(.55,.6))],(0,0,0,0),1);g.m[-7:]=[1]*7
        ob=g.make('arv%d'%k,mats);base.append(ob.data);bpy.data.objects.remove(ob)
    for x,y,z,h in TREES:
        o=bpy.data.objects.new('t',R.choice(base));o.location=(x,y,z);o.scale=(h*1.05,h*1.05,h);o.rotation_euler=(0,0,R.uniform(0,6.28));bpy.context.collection.objects.link(o)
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
                if R.random()<.3 and bw>12:
                    for _ in range(5):u,v=R.uniform(-.38,.38)*bw,R.uniform(-.38,.38)*bd;WARM.box(x+u-.35,x+u+.35,y+v-.35,y+v+.35,h+.2,h+.7)
                if h>40 and R.random()<.25:u,v=bw*.22,bd*.22;C.box(x-u,x+u,y-v,y+v,h,h+4.2,(at[0]*.7,.9,.8,.0042),1)
                if h<90 and R.random()<.22:
                    for _ in range(7):tree(x+R.uniform(-.35,.35)*bw,y+R.uniform(-.35,.35)*bd,h,R.uniform(3,6))
                if h>150 and R.random()<.5:
                    q=R.uniform(18,45);ST.box(x-.5,x+.5,y-.5,y+.5,h,h+q);BEA.box(x-.8,x+.8,y-.8,y+.8,h+q,h+q+1.4)
for i in range(-95,96):
    for j in range(0,125):
        X=i*PX+PX/2;Y=(j+1)*PY
        if j<58 and abs(X)<=1400+Y*.75:continue
        for sx in (-1,1):
            h=max(10,30*math.exp(R.gauss(0,.55)));C.box(X+sx*20-17,X+sx*20+17,Y-36,Y+R.uniform(5,36),0,h,(R.random(),R.uniform(.05,.3),R.random(),h/1000),1)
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
MOV=[] # (objeto, vx, vy)
MBODY=simple('pintura',(.6,.6,.62),.18,.6);MH=simple('farol',(1,1,1),.5,0,(1,.93,.82),16);MT=simple('lanterna',(1,0,0),.5,0,(1,.06,.03),9)
class Grp:
    def __init__(s):s.b,s.h,s.t=G(),G(),G()
    def done(s,name,vx,vy):
        for g,m,k in ((s.b,MBODY,'b'),(s.h,MH,'h'),(s.t,MT,'t')):
            if g.v:MOV.append((g.make(name+k,[m]),vx,vy))
def craft(g,x,y,z,ux,uy,s): # casco liso apontando para (ux,uy)
    P=lambda u,v,w:(x+ux*u-uy*v,y+uy*u+ux*v,z+w)
    g.b.loft([[P(u*s,s*v*.42*math.cos(a*.785),s*v*.2*math.sin(a*.785)+s*.03*v) for a in range(8)] for u,v in ((-1,.35),(-.6,.85),(-.1,1),(.45,.8),(.85,.4),(1,.08))],(0,0,0,0),0)
    q=.05*s
    for sg in (-1,1):
        for gg,u,v in ((g.h,.9,.18),(g.t,-1,.14)):
            a,b,cc=P(u*s,sg*v*s,0);gg.box(a-q,a+q,b-q,b+q,cc-q*.7,cc+q*.7)
for ux,uy in ((1,0),(-1,0),(0,1),(0,-1)): # ruas
    g=Grp()
    for _ in range(2600):
        lane=R.choice((3,6.2))
        if uy:x=round(R.uniform(-26,26))*PX+uy*lane;y=R.uniform(40,4300)
        else:y=round(R.uniform(.5,34))*PY+PY/2-ux*lane;x=R.uniform(-2600,2600)
        for gg,u in ((g.h,2.1),(g.t,-2.1)):gg.box(x+ux*u-.75*abs(uy)-.1,x+ux*u+.75*abs(uy)+.1,y+uy*u-.75*abs(ux)-.1,y+uy*u+.75*abs(ux)+.1,.6,1.1)
    g.done('rua%d%d'%(ux,uy),ux*13,uy*13)
AIR=[(1,0,20,95,60),(-1,0,34,112,60),(1,0,PY*3.5,175,75),(-1,0,PY*3.5+14,192,75),(1,0,PY*9.5,300,90),(-1,0,PY*9.5+16,320,90),(1,0,-190,60,210),(-1,0,-230,74,190),(1,0,PY*16.5,380,80),(-1,0,PY*16.5+16,400,80)]
for k in (-10,-6,-3,3,6,10):AIR+=[(0,1,k*PX+5,150+12*(k%4),75),(0,-1,k*PX-5,165+12*(k%4),75)]
for n_,(ux,uy,off,lz,sp) in enumerate(AIR):
    g=Grp();q=-2900 if ux else -1100;v=42+R.uniform(-5,8)
    while q<(2900 if ux else 4200):
        q+=sp*R.uniform(.45,1.6);x,y=(q,off) if ux else (off,q);craft(g,x+R.uniform(-1.5,1.5)*abs(uy),y+R.uniform(-1.5,1.5)*abs(ux),lz+R.uniform(-3,3),ux,uy,R.choice((2.5,2.8,3.2,6.)))
    g.done('ar%d'%n_,ux*v,uy*v)
C.make('cidade',[FA,ROOF]);ST.make('estrutura',[STEEL]);BR.make('pontes',[FA]);MOV.append((TR.make('trem',[FA]),55,0));
plant([simple('folhas',(.05,.10,.025),.7),simple('tronco',(.05,.035,.02),.9)])
WARM.make('telh_luz',[simple('telh_luz',(1,1,1),.5,0,(1,.7,.4),5)]);EDGE.make('quinas',[simple('fio',(.8,.8,.8),.5,0,(1,.84,.66),2.2)]);BEA.make('sinal',[simple('sinal',(.3,0,0),.5,0,(1,.05,.02),14)]);LAMP.make('postes',[simple('poste',(1,1,1),.5,0,(1,.74,.45),60)])
def plane(x0,x1,y0,y1,z,mat):
    g=G();g.v=[(x0,y0,z),(x1,y0,z),(x1,y1,z),(x0,y1,z)];g.f=[(0,1,2,3)];g.uv=[(0,0)]*4;g.a=[(0,0,0,0)]*4;g.m=[0];g.make('p',[mat])
plane(-14000,14000,0,16000,0,ground());WATER=water();plane(-14000,14000,-9000,0,-3,WATER)
# ceu: noite com clarao urbano no horizonte e nuvens tenues
w=bpy.data.worlds.new('w');sc.world=w;w.use_nodes=True;t=w.node_tree;bg=t.nodes['Background'];tc=t.nodes.new('ShaderNodeTexCoord');s=t.nodes.new('ShaderNodeSeparateXYZ');t.links.new(tc.outputs['Generated'],s.inputs[0])
cr=t.nodes.new('ShaderNodeValToRGB');e=cr.color_ramp.elements;e[0].position=0;e[0].color=(.15,.105,.095,1);e[1].position=.6;e[1].color=(.007,.016,.042,1);q=e.new(.12);q.color=(.062,.062,.092,1);q=e.new(.3);q.color=(.022,.036,.075,1);t.links.new(s.outputs[2],cr.inputs[0])
mp=t.nodes.new('ShaderNodeMapping');mp.inputs['Scale'].default_value=(1.6,1.6,7);t.links.new(tc.outputs['Generated'],mp.inputs[0]);no=t.nodes.new('ShaderNodeTexNoise');no.inputs['Scale'].default_value=1.7;no.inputs['Detail'].default_value=7;t.links.new(mp.outputs[0],no.inputs[0])
rr=t.nodes.new('ShaderNodeMapRange');rr.inputs[1].default_value=.42;rr.inputs[2].default_value=.75;rr.inputs[3].default_value=.7;rr.inputs[4].default_value=2.3;t.links.new(no.outputs[0],rr.inputs[0]);t.links.new(cr.outputs[0],bg.inputs[0]);t.links.new(rr.outputs[0],bg.inputs[1])
L=bpy.data.lights.new('lua','SUN');L.energy=.07;L.color=(.6,.72,1);lo=bpy.data.objects.new('lua',L);lo.rotation_euler=(.9,.35,.3);bpy.context.collection.objects.link(lo)
cd=bpy.data.cameras.new('cam');cam=bpy.data.objects.new('cam',cd);bpy.context.collection.objects.link(cam);sc.camera=cam;cd.lens=27;cd.clip_end=30000

def smooth(o):o.data.polygons.foreach_set('use_smooth',[True]*len(o.data.polygons));return o
def car(name,paint):
    grp=[];sup=lambda a,p:(math.copysign(abs(math.cos(a))**p,math.cos(a)),math.copysign(abs(math.sin(a))**p,math.sin(a)))
    def body(prof,p,mat,n=36,capz=None):
        g=G();rings=[]
        for yy,w_,z0,z1 in prof:rings.append([(w_*sup(2*math.pi*i/n,p)[0],yy,(z0+z1)/2+(z1-z0)/2*sup(2*math.pi*i/n,p)[1]) for i in range(n)])
        g.loft(rings[::-1],(0,0,0,0),0);g.f.append(tuple(range(n)));g.uv+=[(0,0)]*n;g.m.append(0);o=smooth(g.make(name,[mat]));grp.append(o)
        md=o.modifiers.new('s','SUBSURF');md.levels=md.render_levels=1
    def sp(pts,n): # interpola perfil com suavidade
        a=np.array(pts,float);t=np.linspace(a[0,0],a[-1,0],n);out=[]
        for x in t:
            k=min(np.searchsorted(a[:,0],x,side='right')-1,len(a)-2);u=(x-a[k,0])/(a[k+1,0]-a[k,0]);u=u*u*(3-2*u);out.append((x,*(a[k,1:]*(1-u)+a[k+1,1:]*u)))
        return out
    body(sp([(-2.75,.8,.1,.4),(-2.5,.95,-.06,.47),(-1.2,1.,-.2,.46),(.6,.93,-.22,.36),(1.9,.8,-.17,.21),(2.6,.58,-.09,.1),(2.95,.3,-.03,.04)],26),.72,paint)
    body(sp([(-2.5,.35,.3,.46),(-1.5,.66,.22,.72),(-.2,.7,.18,.84),(.9,.62,.12,.62),(2.0,.34,.05,.24)],20),.85,GLASS)
    for sx in (-1,1): # naceles de sustentacao
        for y0 in (-1.55,1.25):
            g=G();n=24;rings=[[(sx*1.06+(.27*q)*math.cos(6.2832*i/n),y0+(.55*q)*math.sin(6.2832*i/n),z) for i in range(n)] for z,q in ((-.2,.8),(-.16,1),(-.06,1),(-.01,.8))];g.loft(rings,(0,0,0,0),0);grp.append(smooth(g.make(name+'n',[DARK])))
            g=G();g.loft([[(sx*1.06+.19*q*math.cos(6.2832*i/n),y0+.4*q*math.sin(6.2832*i/n),z) for i in range(n)] for z,q in ((-.215,.9),(-.205,1))],(0,0,0,0),0);g.f.append(tuple(range(n)));g.uv+=[(0,0)]*n;g.m.append(0);grp.append(g.make(name+'j',[JET]))
        g=G();g.box(sx*.62-.16,sx*.62+.16,2.42,2.47,.0,.035);grp.append(g.make(name+'f',[HEAD]))
    g=G();n=28
    for i in range(n): # lanterna traseira continua
        x0,x1=-.7+1.4*i/n,-.7+1.4*(i+1)/n;yy=-2.775+.05*((x0+x1)/2/.8)**4;g.box(x0,x1+.002,yy-.03,yy+.02,.27,.315)
    grp.append(g.make(name+'t',[TAIL]))
    root=bpy.data.objects.new(name,None);bpy.context.collection.objects.link(root)
    for o in grp:o.parent=root
    return root
def paintm(col):
    n=NT('laca');p=n.p.inputs;p['Base Color'].default_value=(*col,1);p['Metallic'].default_value=.35;p['Roughness'].default_value=.3;p['Coat Weight'].default_value=1;p['Coat Roughness'].default_value=.03;return n.mat
GLASS=simple('vidro_carro',(.006,.008,.01),.03);DARK=simple('grafite',(.03,.03,.034),.35,.6);JET=simple('jato',(1,1,1),.5,0,(.62,.85,1),5);HEAD=simple('led',(1,1,1),.5,0,(1,.96,.9),40);TAIL=simple('led_v',(1,0,0),.5,0,(1,.03,.015),7)
