# Robos humanoides (1,74 m) e robo-cao: malhas por osso + poses por cinematica inversa. Frente = +Y.
import bpy,math,random
import numpy as np
from mathutils import Vector as V,Matrix as M,Quaternion as Q
PI=math.pi
def mat(name,col,rough=.5,metal=0,em=None,es=0,coat=0,bump=0,bs=400,trans=0):
    m=bpy.data.materials.new(name);m.use_nodes=True;t=m.node_tree;p=t.nodes['Principled BSDF'].inputs
    p['Base Color'].default_value=(*col,1);p['Roughness'].default_value=rough;p['Metallic'].default_value=metal;p['Coat Weight'].default_value=coat;p['Coat Roughness'].default_value=.06;p['Transmission Weight'].default_value=trans
    if em:p['Emission Color'].default_value=(*em,1);p['Emission Strength'].default_value=es
    if bump:
        tc=t.nodes.new('ShaderNodeTexCoord');n=t.nodes.new('ShaderNodeTexNoise');n.inputs['Scale'].default_value=bs;b=t.nodes.new('ShaderNodeBump');b.inputs['Strength'].default_value=bump;b.inputs['Distance'].default_value=.0006
        t.links.new(tc.outputs['Object'],n.inputs['Vector']);t.links.new(n.outputs[0],b.inputs['Height']);t.links.new(b.outputs[0],p['Normal'])
    return m
def paint(name,col,rough=.40): # casca pintada: textura fina, riscos, po embaixo, quina gasta e costura do molde
    m=mat(name,col,rough,0,coat=.12);t=m.node_tree;p=t.nodes['Principled BSDF'].inputs;N=t.nodes.new;L=t.links.new;p['Coat Roughness'].default_value=.18
    def M_(op,a,b=0.,c=0.):
        n=N('ShaderNodeMath');n.operation=op
        for i,v in enumerate((a,b,c)):
            if isinstance(v,(int,float)):n.inputs[i].default_value=v
            else:L(v,n.inputs[i])
        return n.outputs[0]
    def R_(v,a,b,c=0.,d=1.):
        n=N('ShaderNodeMapRange');L(v,n.inputs[0])
        for i,q in enumerate((a,b,c,d)):n.inputs[i+1].default_value=q
        return n.outputs[0]
    def X_(f,a,cc):
        n=N('ShaderNodeMix');n.data_type='RGBA';L(f,n.inputs[0]);L(a,n.inputs[6]);n.inputs[7].default_value=(*cc,1);return n.outputs[2]
    tc=N('ShaderNodeTexCoord').outputs['Object'];oi=N('ShaderNodeObjectInfo').outputs['Random'];va=N('ShaderNodeVectorMath');L(tc,va.inputs[0]);cb=N('ShaderNodeCombineXYZ');L(M_('MULTIPLY',oi,37.),cb.inputs[0]);L(cb.outputs[0],va.inputs[1]);co=va.outputs[0]
    def noise(sc,det=4,st=(1,1,1),rg=.5):
        mp=N('ShaderNodeMapping');mp.inputs['Scale'].default_value=st;L(co,mp.inputs[0]);n=N('ShaderNodeTexNoise');n.inputs['Scale'].default_value=sc;n.inputs['Detail'].default_value=det;n.inputs['Roughness'].default_value=rg;L(mp.outputs[0],n.inputs['Vector']);return n.outputs[0]
    big=noise(5,8,rg=.62);mid=noise(38,6,rg=.65);sc1=noise(26,3,(1,9,.35));sc2=noise(30,3,(8,1,.6));pt=N('ShaderNodeNewGeometry').outputs['Pointiness']
    scr=M_('MAXIMUM',R_(sc1,.665,.70),R_(sc2,.675,.71))
    rgb=N('ShaderNodeRGB');rgb.outputs[0].default_value=(*col,1);cc=X_(M_('MULTIPLY',R_(big,.42,.72),.38),rgb.outputs[0],[q*.55+.012 for q in col])
    cc=X_(M_('MULTIPLY',R_(mid,.60,.74),.40),cc,(.05,.042,.034))                      # manchas de sujeira
    cc=X_(M_('MULTIPLY',R_(pt,.495,.44),.65),cc,(.02,.018,.016))                       # po nas frestas
    cc=X_(M_('MULTIPLY',M_('MULTIPLY',R_(pt,.515,.56),R_(mid,.44,.56)),.75),cc,(.20,.20,.205)) # quina gasta
    cc=X_(M_('MULTIPLY',scr,.35),cc,[min(1,q*.5+.16) for q in col])
    L(cc,p['Base Color']);L(M_('ADD',M_('ADD',R_(big,.35,.75,rough-.10,rough+.16),M_('MULTIPLY',scr,.18)),R_(mid,.35,.8,-.05,.12)),p['Roughness'])
    b=N('ShaderNodeBump');b.inputs['Strength'].default_value=.35;b.inputs['Distance'].default_value=.0005;L(M_('SUBTRACT',M_('MULTIPLY',noise(700,2),.6),scr),b.inputs['Height']);L(b.outputs[0],p['Normal']);return m
W,D,RB,AL,GL,LED,EYE,JO=range(8) # casca, grafite, borracha, aluminio, visor, led, olho, junta
def mats(col,led=(.45,.8,1)):
    g=globals().setdefault('_mc',{})
    if not g:g.update(d=paint('r_grafite',(.024,.025,.027),.50),rb=mat('r_borracha',(.012,.012,.013),.62,bump=.3,bs=900),al=mat('r_aluminio',(.62,.63,.65),.26,1,bump=.15,bs=250),gl=mat('r_visor',(.006,.007,.008),.07,0,coat=1),jo=mat('r_junta',(.11,.11,.115),.38,.95,bump=.3,bs=500))
    k=(tuple(col),tuple(led))
    if k not in g:g[k]=(paint('r_casca',col),mat('r_led',(1,1,1),.4,0,led,.8),mat('r_olho',(1,1,1),.4,0,led,.9))
    a=g[k];return [a[0],g['d'],g['rb'],g['al'],g['gl'],a[1],a[2],g['jo']]
class B: # construtor de malha
    def __init__(s):s.v=[];s.f=[];s.m=[]
    def grid(s,rows,m,closed=True,cap=True):
        n=len(rows[0]);b=len(s.v)
        for r in rows:s.v+=[tuple(p) for p in r]
        for k in range(len(rows)-1):
            for i in range(n if closed else n-1):j=(i+1)%n;s.f.append((b+k*n+i,b+k*n+j,b+(k+1)*n+j,b+(k+1)*n+i));s.m.append(m)
        if cap:s.f.append(tuple(range(b+n-1,b-1,-1)));s.m.append(m);t=b+(len(rows)-1)*n;s.f.append(tuple(range(t,t+n)));s.m.append(m)
    @staticmethod
    def prof(P,k=5): # (z,cx,cy,rx,ry,p) -> Catmull-Rom
        A=np.array(P,float);o=[]
        for i in range(len(A)-1):
            a,b,c,d=A[max(i-1,0)],A[i],A[i+1],A[min(i+2,len(A)-1)]
            for u in np.arange(k)/k:o.append(.5*((2*b)+(c-a)*u+(2*a-5*b+4*c-d)*u*u+(3*b-a-3*c+d)*u**3))
        return o+[A[-1]]
    @staticmethod
    def pt(q,t,off=0):
        z,cx,cy,rx,ry,p=q;c,s_=math.cos(t),math.sin(t);e=2/p;return V((cx+(rx+off)*math.copysign(abs(c)**e,c),cy+(ry+off)*math.copysign(abs(s_)**e,s_),z))
    def shell(s,P,m,n=40,r=.012,k=5): # corpo fechado de bordas arredondadas
        q=s.prof(P,k);rows=[];lo,hi=q[0],q[-1];sg=1 if hi[0]>lo[0] else -1
        for a in (0,.35,.7,1):
            d=r*(1-math.sin(a*PI/2));w=lo.copy();w[0]-=sg*r*(-math.cos(a*PI/2)*-1)*0+sg*r*math.cos(a*PI/2);w[3]-=d;w[4]-=d;rows.append(w)
        rows+=list(q[1:-1])
        for a in (1,.7,.35,0):
            d=r*(1-math.sin(a*PI/2));w=hi.copy();w[0]+=sg*r*math.cos(a*PI/2);w[3]-=d;w[4]-=d;rows.append(w)
        R=[[s.pt(w,2*PI*i/n) for i in range(n)] for w in rows]
        if sg<0:R=R[::-1]
        s.grid(R,m)
    def plate(s,P,a0,a1,m,off=.004,th=.007,n=26,k=5,round_=.18): # painel que acompanha o corpo, com cantos arredondados e espessura
        q=s.prof(P,k);N=len(q)-1;a0,a1=math.radians(a0),math.radians(a1);out=[];inn=[]
        for i,w in enumerate(q):
            u=i/N*2-1;ed=max(0,abs(u)-(1-round_))/round_;sh=(1-math.sqrt(max(0,1-ed*ed)))*round_*.55;A0=a0+(a1-a0)*sh;A1=a1-(a1-a0)*sh
            ro=[];ri=[]
            for j in range(n+1):
                t=A0+(A1-A0)*j/n;b=min(1,min(j,n-j)/1.5,min(i,N-i)/1.2);o=off+th*(math.sin(b*PI/2)*.45+.55);ro.append(s.pt(w,t,o));ri.append(s.pt(w,t,off-.002))
            out.append(ro);inn.append(ri)
        s.grid(out,m,False,False);ed=lambda g:g[0]+[r[-1] for r in g[1:-1]]+g[-1][::-1]+[r[0] for r in g[1:-1]][::-1]
        s.grid([ed(inn),ed(out)],m,True,False)
    def lathe(s,c,ax,P,m,n=32): # (r,t) girado em torno do eixo
        ax=V(ax).normalized();u=ax.orthogonal().normalized();w=ax.cross(u);c=V(c);s.grid([[c+ax*t+(u*math.cos(2*PI*i/n)+w*math.sin(2*PI*i/n))*r for i in range(n)] for r,t in P],m)
    def cyl(s,c,ax,r,h,m,b=.003,n=32):s.lathe(c,ax,[(r-b,-h/2),(r-b*.3,-h/2+b*.3),(r,-h/2+b),(r,h/2-b),(r-b*.3,h/2-b*.3),(r-b,h/2)],m,n)
    def rod(s,a,b,r0,r1,m,n=14):
        a,b=V(a),V(b);L=(b-a).length;P=[(r0*math.sin(t*PI/8),r0-r0*math.cos(t*PI/8)-0) for t in (.5,1.5,2.7,4)]+[(r1*math.sin(t*PI/8),L-r1+r1*math.cos(t*PI/8)) for t in (4,2.7,1.5,.5)];s.lathe(a,b-a,P,m,n)
    def ell(s,c,r,m,n=32):
        c=V(c);s.grid([[c+V((r[0]*math.sin(a)*math.cos(2*PI*i/n),r[1]*math.sin(a)*math.sin(2*PI*i/n),-r[2]*math.cos(a))) for i in range(n)] for a in np.linspace(.04,PI-.04,22)],m)
    def box(s,x0,x1,y0,y1,z0,z1,m,b=.004):
        cx,cy=(x0+x1)/2,(y0+y1)/2;q=lambda z,d:[(cx+sx*(x1-x0)/2-d*sx*ex,cy+sy*(y1-y0)/2-d*sy*(1-ex),z) for sx,sy,ex in ((-1,-1,1),(1,-1,1),(1,-1,0),(1,1,0),(1,1,1),(-1,1,1),(-1,1,0),(-1,-1,0))]
        def rr(z,i):
            o=[];X0,X1,Y0,Y1=x0+i,x1-i,y0+i,y1-i
            for (px,py,a) in ((X1-b,Y1-b,0),(X0+b,Y1-b,1),(X0+b,Y0+b,2),(X1-b,Y0+b,3)):
                for t in (0,.5,1):o.append((px+b*math.cos((a+t)*PI/2),py+b*math.sin((a+t)*PI/2),z))
            return o
        s.grid([rr(z0,b),rr(z0+b*.3,b*.3),rr(z0+b,0),rr(z1-b,0),rr(z1-b*.3,b*.3),rr(z1,b)],m)
    def data(s,name,mm,ang=38):
        me=bpy.data.meshes.new(name);me.from_pydata(s.v,[],s.f)
        for m in mm:me.materials.append(m)
        me.polygons.foreach_set('material_index',s.m);me.polygons.foreach_set('use_smooth',[True]*len(s.f));me.validate();me.update();me.set_sharp_from_angle(angle=math.radians(ang));return me
def mesh_pelvis():
    b=B();P=[(-.075,0,0,.085,.07,2.6),(-.02,0,-.004,.128,.088,2.8),(.05,0,-.004,.132,.09,2.8),(.085,0,0,.118,.083,2.6)]
    b.shell(P,D);b.plate(P,35,145,W);b.plate(P,215,325,W)
    for i in range(6):b.lathe((0,0,.088+i*.0125),(0,0,1),[(.082,0),(.098,.003),(.1,.006),(.098,.009),(.082,.012)],RB,40)
    for x in (-1,1):b.cyl((x*.098,0,0),(1,0,0),.056,.10,JO);b.cyl((x*.151,0,0),(1,0,0),.04,.012,AL);b.cyl((x*.158,0,0),(1,0,0),.027,.004,JO)
    return b
CH=[(.03,0,0,.118,.082,2.5),(.12,0,.002,.142,.098,2.7),(.22,0,.006,.168,.112,2.9),(.31,0,.002,.176,.108,2.9),(.38,0,-.008,.14,.088,2.6),(.415,0,-.012,.085,.066,2.3)]
def mesh_torso():
    b=B();b.shell(CH,D)
    q=[CH[1],CH[2],CH[3],(.362,0,-.004,.152,.094,2.7)]
    b.plate(q,97,158,W,.004,.009);b.plate(q,22,83,W,.004,.009);b.plate([CH[0],(.07,0,.001,.13,.09,2.6),(.112,0,.002,.14,.097,2.7)],40,140,W)
    b.plate([(.09,0,.002,.136,.094,2.6),CH[2],CH[3],(.37,0,-.006,.146,.091,2.6)],205,335,W,.004,.012)
    b.box(-.004,.004,.112,.1235,.15,.31,LED,.0015);b.box(-.075,.075,-.137,-.112,.14,.33,D,.012)
    for i in range(7):b.box(-.055,.055,-.142,-.135,.17+i*.018,.177+i*.018,RB,.002)
    for x in (-1,1):b.cyl((x*.172,0,.345),(1,0,0),.05,.05,JO)
    for i in range(5):b.lathe((0,-.01,.415+i*.013),(0,0,1),[(.038,0),(.047,.004),(.047,.009),(.038,.013)],RB,32)
    for x in (-1,1):b.rod((x*.045,-.05,.40),(x*.032,-.045,.50),.006,.006,AL)
    return b
HD=[(-.105,0,.022,.036,.046,2.2),(-.075,0,.014,.058,.076,2.3),(-.02,0,.004,.074,.096,2.35),(.04,0,0,.079,.103,2.3),(.09,0,-.004,.069,.09,2.2),(.122,0,-.008,.043,.058,2.1),(.136,0,-.01,.016,.022,2)]
def mesh_head(style=0): # origem: centro da cabeca
    b=B();b.shell(HD,W,48,.004,7);vz=[(-.068,0,.013,.061,.079,2.3),(-.02,0,.004,.074,.096,2.35),(.035,0,0,.0788,.1028,2.3),(.066,0,-.002,.0755,.098,2.25)]
    b.plate(vz,14,166,GL,.0005,.005,40,6,.5)
    if style==0:
        for x in (-1,1):
            t=math.radians(90-x*21);w=(.012,0,.002,.077,.1012,2.3);c=B.pt(w,t,.0052);nn=V((math.cos(t),math.sin(t)*1.0,0));b.lathe(c,nn,[(.0125,-.002),(.0125,.0006),(.0105,.0008)],JO,28);b.lathe(c,nn,[(.0068,.0008),(.0066,.0013),(.004,.0015)],GL,24)
    else:
        b.plate([(.004,0,.002,.0768,.1005,2.3),(.012,0,.001,.0775,.1015,2.3)],48,132,EYE,.0045,.0012,40,3,.3)
    for x in (-1,1):b.cyl((x*.078,-.012,0),(1,0,0),.03,.02,D);b.cyl((x*.0885,-.012,0),(1,0,0),.022,.004,AL);b.cyl((x*.0905,-.012,0),(1,0,0),.012,.003,JO)
    b.plate([(-.03,0,.003,.072,.094,2.3),(.04,0,0,.079,.103,2.3),(.1,0,-.005,.063,.083,2.2)],250,290,D,0,.004)
    b.shell([(-.15,0,-.012,.034,.034,2),(-.06,0,-.008,.042,.05,2)],D,28);return b
def mesh_uarm(x):
    b=B();b.ell((0,0,0),(.05,.05,.05),JO);S=[(.045,x*.004,0,.03,.034,2.2),(.02,x*.008,0,.052,.054,2.3),(-.03,x*.006,0,.055,.056,2.4),(-.075,x*.002,0,.047,.05,2.4)]
    b.plate(S[::-1],-100 if x>0 else 80,100 if x>0 else 280,W,.002,.008,34)
    P=[(-.07,0,0,.038,.042,2.3),(-.13,0,0,.043,.047,2.5),(-.2,0,0,.039,.042,2.5),(-.235,0,0,.03,.033,2.3)];b.shell(P,D);b.plate(P,20,160,W);b.plate(P,200,340,W)
    b.cyl((0,0,-.28),(1,0,0),.036,.066,JO);b.cyl((x*.036,0,-.28),(1,0,0),.025,.008,AL);return b
def mesh_farm(x):
    b=B();P=[(-.015,0,0,.03,.036,2.3),(-.06,0,.002,.041,.046,2.5),(-.13,0,0,.037,.041,2.5),(-.205,0,0,.027,.029,2.4)]
    b.shell(P,D);b.plate(P[1:],15,165,W);b.plate(P[1:],195,345,W);b.lathe((0,0,-.212),(0,0,1),[(.022,-.012),(.028,-.009),(.028,.006),(.022,.009)],AL,28);b.lathe((0,0,-.2),(0,0,1),[(.029,-.002),(.0305,0),(.029,.002)],RB,28);return b
def mesh_hand(x,curl=.35,spread=1.,pinch=0): # palma voltada para dentro (-x*); dedos para -Z
    b=B();b.shell([(-.004,0,0,.013,.02,2.3),(-.03,0,.002,.0155,.036,3),(-.075,0,.002,.0145,.041,3.2),(-.092,0,.002,.012,.039,3)],D,32,.006);b.plate([(-.02,0,.002,.0155,.032,3),(-.05,0,.002,.0155,.039,3),(-.084,0,.002,.0135,.04,3.1)],(-58 if x>0 else 122),(58 if x>0 else 238),W,.001,.004,16)
    for i in range(4):
        y=.0315-i*.0202;L=(.036,.040,.038,.031)[i];p=V((0,y,-.095));a=0;r=.0088-.0006*(i==3)
        for k,(l,c) in enumerate(((L,.8),(L*.72,1.1),(L*.58,.8))):
            a+=curl*c*(1+.12*i);d=V((-x*math.sin(a),spread*(.05-.035*i)*(k==0),-math.cos(a))).normalized();q=p+d*l;b.cyl(p,(0,1,0),r*1.02,r*1.75,JO,.0015,18);b.rod(p+d*.004,q-d*.001,r*.95,r*.86,D if k<2 else RB);p=q;r*=.93
    p=V((-x*.006,.036,-.03));d=V((-x*(.45+pinch*.3),.75-pinch*.5,-.62)).normalized();b.ell(p,(.013,.013,.013),JO,18);q=p+d*.04;b.rod(p,q,.0115,.0095,D);d2=V((-x*(.55+curl*.4),.2,-.85)).normalized();b.cyl(q,d.cross(d2) if d.cross(d2).length>.01 else (0,1,0),.0098,.016,JO,.0015,18);b.rod(q,q+d2*.034,.0092,.008,RB);return b
def mesh_thigh(x):
    b=B();P=[(-.035,x*.004,0,.055,.062,2.3),(-.09,x*.004,.004,.072,.082,2.5),(-.18,x*.002,.006,.069,.08,2.6),(-.29,0,.004,.055,.063,2.5),(-.355,0,0,.045,.05,2.3)]
    b.shell(P,D);b.plate(P[1:],25,155,W,.004,.009);b.plate(P[1:],205,335,W,.004,.009);b.cyl((0,-.0,-.42),(1,0,0),.05,.094,JO)
    for s in (-1,1):b.cyl((s*.049,0,-.42),(1,0,0),.036,.01,AL);b.box(s*.046-.007,s*.046+.007,-.028,.028,-.42,-.33,D,.005)
    b.cyl((x*.056,0,-.42),(1,0,0),.02,.004,JO);b.rod((0,-.058,-.25),(0,-.05,-.37),.009,.007,AL);return b
def mesh_shank():
    b=B();P=[(-.045,0,-.002,.042,.046,2.3),(-.11,0,-.01,.054,.062,2.5),(-.18,0,-.012,.052,.06,2.5),(-.28,0,-.004,.04,.044,2.4),(-.345,0,0,.032,.034,2.3)]
    b.shell(P,D);b.plate(P,28,152,W,.004,.009);b.plate(P[1:],210,330,W,.004,.007);b.plate([(-.055,0,0,.044,.052,2.3),(0,0,0,.047,.054,2.3),(.045,0,-.002,.041,.046,2.2)],35,145,W,.003,.009,22);b.cyl((0,0,-.42),(1,0,0),.032,.062,JO)
    for s in (-1,1):b.rod((s*.022,-.03,-.3),(s*.022,-.035,-.4),.006,.006,AL)
    return b
FOOTZ=.085
def mesh_foot():
    b=B();so=[(-.085,0,.045,.044,.128,2.8),(-.066,0,.045,.047,.132,2.8)];b.shell(so,RB,44,.004);b.shell([(-.062,0,.045,.044,.127,2.7),(-.045,0,.035,.043,.112,2.6),(-.02,0,.01,.037,.072,2.4),(.012,0,-.004,.03,.036,2.2)],W,44,.004)
    b.box(-.0475,.0475,.05,.054,-.075,-.036,D,.0015);b.cyl((0,0,0),(1,0,0),.03,.078,JO);b.cyl((.041,0,0),(1,0,0),.02,.004,AL);b.cyl((-.041,0,0),(1,0,0),.02,.004,AL);return b
_L={}
def lib(k,fn):
    if k not in _L:_L[k]=fn().data('rb_'+str(k),mats((.8,.8,.8)))
    return _L[k]
def basis(d,pole): # -Z ao longo de d, +Y perto de pole
    z=-V(d).normalized();p=V(pole);y=(p-z*p.dot(z)).normalized();x=y.cross(z);return M((x,y,z)).transposed()
def ik(a,t,l1,l2,pole):
    d=V(t)-V(a);L=min(max(d.length,abs(l1-l2)+.02),(l1+l2)*.9995);u=d.normalized();p=V(pole);p=(p-u*p.dot(u)).normalized();c=(l1*l1+L*L-l2*l2)/(2*l1*L);k=V(a)+u*(l1*c)+p*(l1*math.sqrt(max(0,1-c*c)));return k,V(a)+u*L
def T(o,r=M.Identity(3)):return M.Translation(V(o))@r.to_4x4()
RX=lambda a:M.Rotation(a,3,'X');RY=lambda a:M.Rotation(a,3,'Y');RZ=lambda a:M.Rotation(a,3,'Z')
class Robo:
    """pose(t) devolve dict: root(x,y,yaw), pz, lean, twist, feet, hands, look ..."""
    def __init__(s,name,col=(.78,.78,.76),led=(.45,.8,1),head=0,curl=(.35,.35),acc=None):
        s.o={};mm=mats(col,led);A=mats(acc,led) if acc else mm;s.name=name
        def ob(k,me,mt=mm):
            o=bpy.data.objects.new(name+'_'+k,me);bpy.context.collection.objects.link(o);o.rotation_mode='QUATERNION'
            for i,m in enumerate(mt):o.material_slots[i].link='OBJECT';o.material_slots[i].material=m
            s.o[k]=o
        ob('pel',lib('pel',mesh_pelvis));ob('tor',lib('tor',mesh_torso),A);ob('head',lib(('h',head),lambda:mesh_head(head)))
        for x,n in ((-1,'E'),(1,'D')):
            ob('ua'+n,lib('ua'+n,lambda:mesh_uarm(x)),A);ob('fa'+n,lib('fa'+n,lambda:mesh_farm(x)));cu=curl[(x+1)//2];ob('ha'+n,lib(('ha',n,cu),lambda:mesh_hand(x,cu)))
            ob('th'+n,lib('th'+n,lambda:mesh_thigh(x)));ob('sh'+n,lib('sh',mesh_shank));ob('ft'+n,lib('ft',mesh_foot))
        s.extra=[]
    def attach(s,o,bone,m=M()):o.rotation_mode='QUATERNION';s.extra.append((o,bone,m,o.scale.copy()));return o
    def solve(s,p):
        X=T((p['x'],p['y'],p.get('z0',0)),RZ(p.get('yaw',0)));r={};pz=p.get('pz',.905);tw=p.get('twist',0);le=p.get('lean',.04);sl=p.get('side',0)
        Pel=T((p.get('sway',0),p.get('py',0),pz),RZ(tw)@RY(p.get('tilt',0))@RX(-le*.4));r['pel']=Pel
        Tor=Pel@T((0,0,.15),RZ(-tw*2+p.get('turn',0))@RX(-le)@RY(sl));r['tor']=Tor
        nk=Tor@V((0,-.008,.565));ly,lp=p.get('look',(0,0));r['head']=T(nk,RZ(ly)@RX(lp-.03)@RY(p.get('nod',0)))
        for x,n in ((-1,'E'),(1,'D')):
            hip=Pel@V((x*.098,0,0));an,fr=p['feet'][n];k,a=ik(hip,an,.42,.42,(p['kp'][n] if 'kp' in p else (x*.06,1,0)));r['th'+n]=T(hip,basis(k-hip,(0,1,0) if abs((k-hip).normalized().y)<.95 else (0,0,1)));r['sh'+n]=T(k,basis(a-k,V((0,1,.0))+ (k-hip).normalized()*0));r['ft'+n]=T(a,fr)
            sh=Tor@V((x*.215,0,.345));h=p['hands'][n];t=V(h[0]);pole=h[2] if len(h)>2 else (x*.35,-1,-.15);e,w=ik(sh,t,.28,.225,pole)
            u=(e-sh).normalized();f=(w-e).normalized();hx=u.cross(f);hx=hx if hx.length>.04 else V((x*1.,0,0)).cross(u).cross(u)*-1
            bend=(f-u*f.dot(u));fw=bend if bend.length>.05 else V((0,1,0));r['ua'+n]=T(sh,basis(u,fw));r['fa'+n]=T(e,basis(f,-u if bend.length>.05 else V((0,1,0))) if 0 else basis(f,fw if abs(fw.normalized().dot(f))<.98 else -u));r['ha'+n]=T(w,h[1] if len(h)>1 and h[1] is not None else basis(f,fw if abs(fw.normalized().dot(f))<.98 else -u))
        r['root']=M()
        for k,m in p.get('props',{}).items():r[k]=m
        return {k:X@m for k,m in r.items()}
    def key(s,p,f):
        r=s.solve(p)
        for k,o in s.o.items():s._k(o,r[k],f)
        for o,b,m,sc in s.extra:s._k(o,r[b]@m,f)
        return r
    def _k(s,o,m,f):
        l,q,_=m.decompose();pq=o.get('_q')
        if pq and Q(pq).dot(q)<0:q.negate()
        o['_q']=list(q);o.location=l;o.rotation_quaternion=q
        if f is not None:o.keyframe_insert('location',frame=f);o.keyframe_insert('rotation_quaternion',frame=f)
sm=lambda u:(lambda u:u*u*(3-2*u))(min(1,max(0,u)))
def gait(s,step=.60,arms=1.,amp=1.): # s=distancia percorrida; pe de apoio fica parado no chao
    cy=2*step;p={};feet={}
    for x,n,off in ((-1,'E',0),(1,'D',.5)):
        ph=s/cy+off;k=math.floor(ph);u=ph-k;st=.60
        # posicao de apoio (centro) relativa ao corpo: apoio vai de +a ate -a
        y0=(k-off+st/2)*cy-s # ponto de contato, relativo a pelve (meio do apoio sob o corpo)
        if u<st:
            v=u/st;pit=.30*(1-sm(v/.16))-.62*sm((v-.58)/.42);y=y0;z=0
        else:
            v=(u-st)/(1-st);y=y0+cy*sm(v*.97+.015);z=.05*math.sin(PI*v)**1.0*amp;pit=-.62+(.92)*sm(v*1.15)
        # rotacao em torno do calcanhar ou da ponta
        piv=V((0,-.075,-.085)) if pit>0 else V((0,.115,-.085));fr=RX(pit);an=V((x*.082,y,z+FOOTZ))+piv-fr@piv;feet[n]=(an,fr@RZ(-x*.07))
    ph=2*PI*s/cy;c=math.cos(ph-.15*2*PI*0-PI*.6);p.update(feet=feet,pz=.889+.013*math.cos(2*(ph-PI*.6)),sway=-.018*math.cos(ph-PI*.6),twist=-.09*math.sin(ph-PI*.1),tilt=.03*math.cos(ph-PI*.6),lean=.05)
    sw=math.sin(ph+PI*.5-PI*.6+PI*.5)
    p['hands']={n:((x*(.275-.02*g),.05+.20*g*arms,.87+.05*abs(g)*arms+.03*max(0,g)),None,(x*.25,-1,0)) for x,n,g in ((-1,'E',-sw),(1,'D',sw))}
    return p
def stand(sp=.1,yaw=.12,t=0): # parado, com respiracao/equilibrio sutil
    b=.004*math.sin(t*1.7);return dict(feet={'E':(V((-sp,0,FOOTZ)),RZ(yaw)),'D':(V((sp,.03,FOOTZ)),RZ(-yaw))},pz=.895+b*.5,sway=.012*math.sin(t*.8),lean=.03+b,twist=.015*math.sin(t*.6),hands={'E':((-.27,.06,.86),None),'D':((.27,.06,.86),None)})

# ---- maos: orientacoes uteis (referencial do robo)
def R3(x,z):x=V(x).normalized();z=V(z).normalized();return M((x,z.cross(x),z)).transposed()
PALMA_CIMA={'D':R3((0,0,-1),(0,-1,0)),'E':R3((0,0,1),(0,-1,0))}
PALMA_DENTRO={'D':R3((1,0,0),(0,-1,0)),'E':R3((1,0,0),(0,-1,0))}
PALMA_BAIXO={'D':R3((0,0,1),(0,-1,0)),'E':R3((0,0,-1),(0,-1,0))}
def grip(n,axis,fing): # mao fechada em volta de um cabo: polegar ao longo de axis, dedos para fing
    a=V(axis).normalized();f=V(fing);f=(f-a*f.dot(a)).normalized();z=-f;y=a;x=y.cross(z);return M((x,y,z)).transposed()
class Cao: # robo-cao de patrulha
    def __init__(s,name,col=(.75,.45,.04)):
        mm=mats(col,(.45,.8,1));s.o={}
        def ob(k,b):
            o=bpy.data.objects.new(name+k,b.data('cao_'+k,mm));bpy.context.collection.objects.link(o);o.rotation_mode='QUATERNION';s.o[k]=o
        b=B();P=[(-.36,0,0,.075,.055,3),(-.28,0,0,.1,.075,3.4),(0,0,0,.095,.07,3.4),(.28,0,0,.1,.075,3.4),(.38,0,0,.07,.05,3)];b.shell(P,D);b.plate(P[1:4],25,155,W,.003,.008);b.plate(P[1:4],205,335,W,.003,.008);b.v=[(x,z,y) for x,y,z in b.v];b.f=[f[::-1] for f in b.f]
        b.ell((0,.44,.03),(.062,.1,.05),W);b.ell((0,.475,.03),(.055,.082,.036),GL);b.box(-.03,.03,.548,.555,.028,.034,EYE,.001);b.cyl((0,.02,.12),(0,0,1),.05,.05,D);b.cyl((0,.02,.135),(0,0,1),.052,.008,LED);b.box(-.06,.06,-.3,-.1,.07,.11,D,.01);ob('corpo',b)
        for i in range(4):
            x=1 if i%2 else -1;b=B();b.cyl((0,0,0),(1,0,0),.055,.075,JO);b.cyl((x*.04,0,0),(1,0,0),.036,.006,AL);b.shell([(-.02,x*.012,0,.032,.05,2.5),(-.12,x*.012,0,.03,.04,2.5),(-.23,x*.01,0,.022,.028,2.4)],W,28);b.cyl((0,0,-.25),(1,0,0),.027,.05,JO);ob('c%d'%i,b)
            b=B();b.rod((0,0,0),(0,0,-.24),.019,.012,D);b.ell((0,0,-.25),(.02,.022,.022),RB,18);ob('p%d'%i,b)
    def key(s,x,y,yaw,d,f,step=.42):
        X=T((x,y,0),RZ(yaw));cy=step*2;ph=d/cy;bz=.47+.006*math.cos(4*PI*ph);Bd=T((0,0,bz),RX(.015*math.sin(4*PI*ph)));Robo._k(s,s.o['corpo'],X@Bd,f)
        for i in range(4):
            sx=1 if i%2 else -1;sy=.27 if i<2 else -.27;u=ph+(.5 if i in(1,2) else 0);k=math.floor(u);u-=k;st=.58
            if u<st:yy=(st/2-u)*cy;zz=0
            else:v=(u-st)/(1-st);yy=-st/2*cy+st*cy*sm(v);zz=.07*math.sin(PI*v)
            h=Bd@V((sx*.13,sy,0));t=V((sx*.135,sy-.02+yy,.025+zz));a,b=ik(h,t,.25,.25,(0,-1,0));Robo._k(s,s.o['c%d'%i],X@T(h,basis(a-h,(0,1,0))),f);Robo._k(s,s.o['p%d'%i],X@T(a,basis(b-a,(0,1,0))),f)
