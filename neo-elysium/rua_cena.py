# ---- continua rua.py: layout, robos, cameras e render
FPS=24
# chao
def quad(x0,x1,y0,y1,z,m):
    me=bpy.data.meshes.new('q');me.from_pydata([(x0,y0,z),(x1,y0,z),(x1,y1,z),(x0,y1,z)],[],[(0,1,2,3)]);me.materials.append(MT[m]);LINK(bpy.data.objects.new('q',me))
quad(-14,14,43,520,.012,'road');quad(-90,90,137,151,.0125,'road')
for k in range(-0,5):
    a,b=53+96*k,139+96*k
    for sd in (-1,1):
        x0,x1=sorted((sd*8.25,sd*36));bx(x0,x1,a,b,-.1,.15,'side',.004);x0,x1=sorted((sd*8,sd*8.25));bx(x0,x1,a,b,-.1,.155,'curb',.02)
    for y in np.arange(a+3,b-8,6):
        for x in (-.08,):bx(x-.07,x+.07,y,y+3,.01,.017,'paint',.001)
    for x in (-7.6,7.6):bx(x-.05,x+.05,a+3,b-6,.01,.016,'paint',.001)
    for q in (b-3.6,a+.6):
        for i in range(16):bx(-7.6+i*.98,-7.1+i*.98,q,q+3,.01,.018,'paint',.001)
    bx(-7.6,-.2,a+5,a+5.4,.01,.017,'paint',.001);bx(.2,7.6,b-5.2,b-4.8,.01,.017,'paint',.001)
for sd in (-1,1):
    for i in range(10):bx(sd*(9+i*.0)-.0,sd*(9+0)+.0+sd*4,139.4+i*.98,139.9+i*.98,.01,.018,'paint',.001)
# predios
SH=[(1,58.5,76,'LIVRARIA',1,'wood','neutral',34),(1,76,96,'CAFÉ AURORA',3,'bronze','warm',47),(1,96,114,'ROBÓTICA',0,'metal','cool',62),(1,114,133.5,'FLORA',2,'stone','neutral',38),
 (-1,58.5,80,'MERCADO',0,'conc','neutral',55),(-1,80,98,'PADARIA',1,'stone','warm',36),(-1,98,116,'LUMEN ÓPTICA',3,'metal','cool',44),(-1,116,133.5,'CHÁ & CIA',2,'wood','warm',58),
 (1,154.5,174,'MERCADO CENTRAL',1,'stone','neutral',40),(1,174,192,'JOALHERIA',3,'marb','neutral',56),(1,192,210,'ESTÚDIO NOVA',0,'metal','cool',70),(1,210,229.5,'HOTEL ELYSIUM',2,'stone','warm',44),
 (-1,154.5,172,'VINHOS',3,'wood','warm',48),(-1,172,192,'CASA & DESIGN',2,'conc','neutral',36),(-1,192,212,'TEATRO',1,'marb','warm',50),(-1,212,229.5,'GALERIA',0,'metal','neutral',64)]
for sd,y0,y1,nm,sty,wall,lum,h in SH:
    shopfront(sd,y0,y1,nm,wall,20.5,lum);F,P=frame(sd*14,y0,(0,1),(-sd,0));H=upper(F,P,y1-y0,5.05,h,sty,.26,sd>0);bx(sd*14.36,sd*36,y0,y1,5.05,H,'dark')
    for ye,dn in ((y0,-1),(y1,1)): # empenas (esquinas e recortes entre predios)
        F2,P2=frame(sd*14.1,ye,(sd,0),(0,dn));cor=ye in(58.5,133.5,154.5,229.5)
        if cor:upper(F2,P2,21.5,5.05,h,sty,.26,(sd*dn)<0);F2(-.1,22,-.3,.05,0,5.05,wall);F2(.8,21,.05,.09,3.2,3.26,'strip',.002)
    bx(sd*22,sd*30,y0+3,y1-4,H,H+3.2,'conc')
# interiores
def counter(sd,x,y0,y1,front='wood'):bx(x-.35,x+.35,y0,y1,.17,1.02,front,.01);bx(x-.42,x+.42,y0-.05,y1+.05,1.02,1.07,'marb',.008);bx(x-sd*.36,x-sd*.352,y0+.1,y1-.1,.22,.25,'fraca',.001);[bx(x-sd*.35,x-sd*.385,yy,yy+.05,.27,1.0,front,.004) for yy in np.arange(y0+.05,y1-.05,.085)]
IN={n:(s,a,b) for s,a,b,n,*_ in SH}
for n in ('LIVRARIA','MERCADO','VINHOS','CASA & DESIGN','MERCADO CENTRAL','CHÁ & CIA'):
    s,a,b=IN[n];kd={'LIVRARIA':'book','VINHOS':'bot'}.get(n,'box');shelf(s*20.4,s,a+.6,b-.6,kd,7)
    for y in np.arange(a+3,b-3,3.4):
        table(s*16.6,y,.9,1.7,.95);goods(s*16.3,s*16.6,y-.75,y+.75,.95,kd);goods(s*16.65,s*16.95,y-.75,y+.75,.95,'box' if kd!='book' else 'book')
s,a,b=IN['CAFÉ AURORA'];shelf(20.4,1,a+5,b-3,'bot',6);bx(20.42,20.5,a+.3,b-.3,.17,4.4,'tile');put('CashRegister_01',(17.4,84.95,1.07),-PI/2,1);counter(1,17.4,a+6,b-4)
put('CoffeeCart_01',(17.45,90.6,1.07),-PI/2,.62,'props');CUP=B();CUP.lathe((0,0,0),(0,0,1),[(.022,0),(.026,.004),(.038,.05),(.042,.085),(.0395,.085),(.034,.05),(.02,.01)],0,24);CUP=CUP.data('xicara',[mat('louca',(.75,.74,.71),.18,coat=1)])
def ob(me,loc,yaw=0,s=1):o=bpy.data.objects.new('ob',me);o.location=loc;o.rotation_euler=(0,0,yaw);o.scale=(s,)*3;LINK(o);return o
for y in np.arange(83.6,91,.62):
    if abs(y-88)>.7:ob(CUP,(17.3+RR.uniform(-.1,.1),y,1.07),RR.random()*6)
bx(17.15,17.75,83.0,84.6,1.07,1.10,'white');bx(17.15,17.16,83,84.6,1.1,1.42,'glass',.001);bx(17.15,17.75,83,84.6,1.42,1.43,'glass',.001)
for i in range(12):put('croissant',(17.3+.17*(i%3),83.15+.33*(i//3)+.05,1.10),RR.uniform(-.4,.4),1)
for y in np.arange(a+7,b-4,1.7):put('modern_ceiling_lamp_01',(17.0,y,3.45),0,1.15);bx(16.94,17.06,y-.06,y+.06,3.55,3.67,'warm',.03);light((17,y,3.4),75,.09,(1,.80,.58),(17.1,y,1),1.9)
text('ESPRESSO   CAPUCCINO   CHÁ',.20,(20.0,87,3.62),(PI/2,0,-PI/2),'strip',.004)
for y in (79.5,82):table(16.0,y,.7,.7,.92);put('bar_chair_round_01',(16.0,y+.75,.17),0);ob(CUP,(15.95,y,.92))
s,a,b=IN['ROBÓTICA'];SHOWCOL=[(.55,.55,.54),(.03,.035,.045),(.20,.20,.205),(.42,.41,.39),(.03,.03,.033)]
for i,y in enumerate(np.arange(a+2.2,b-1,3.3)):bx(15.1,16.5,y-.7,y+.7,.17,.42,'white',.02);bx(15.06,16.54,y-.74,y+.74,.2,.23,'strip',.002);light((15.4,y,4.2),45,.25,(.95,.97,1),(15.8,y,1))
bx(20.3,20.4,a+2,b-2,1.2,3.4,'dark');text('o futuro caminha com você',.5,(20.25,(a+b)/2,2.4),(PI/2,0,-PI/2),'cool',.004,font='r')
for n in ('FLORA','HOTEL ELYSIUM'):
    s,a,b=IN[n]
    for i in range(16):y=RR.uniform(a+1,b-1);put('potted_plant_01',(s*RR.uniform(14.9,19.5),y,.17),RR.random()*6,RR.uniform(.7,1.25))
    for i in range(7):put('pachira_aquatica_01',(s*RR.uniform(15,19),RR.uniform(a+1,b-1),.17),RR.random()*6,RR.uniform(1,1.5),'_d')
    table(s*16.2,(a+b)/2,.9,5,.8)
    for i in range(9):put(RR.choice(('ceramic_vase_01','fern_02')),(s*16.2,(a+b)/2-2.2+i*.55,.8),RR.random()*6,.8,RR.choice(('_a','_b')) if 0 else None) if i%2 else put('ceramic_vase_01',(s*16.2,(a+b)/2-2.2+i*.55,.8),0,.9)
s,a,b=IN['PADARIA'];counter(s,s*16.9,a+2,b-2);shelf(s*20.4,s,a+1,b-1,'box',5)
for i in range(40):put('croissant',(s*(16.7+.2*(i%3)),a+2.4+.33*(i//3),1.07),RR.random(),1)
for n in ('LUMEN ÓPTICA','JOALHERIA','GALERIA','ESTÚDIO NOVA','TEATRO'):
    s,a,b=IN[n]
    for y in np.arange(a+2,b-1.5,2.6):bx(s*15.6-.3,s*15.6+.3,y-.3,y+.3,.17,1.1,'marb',.01);bx(s*15.6-.28,s*15.6+.28,y-.28,y+.28,1.1,1.55,'glass',.002);ob(CUP,(s*15.6,y,1.1),0,1.6);light((s*15.6,y,4.2),20,.15,(1,.9,.75),(s*15.6,y,1))
    for y in np.arange(a+1.5,b-2.5,3.6):bx(s*20.3,s*20.42,y,y+2.4,1.1,3,RR.choice(('wood','bronze','cream')),.01);bx(s*20.28,s*20.3,y+.12,y+2.28,1.22,2.88,RR.choice(('holo','cream','red')),.004)
for sd,y0,y1,nm,sty,wall,lum,h in SH:
    for y in np.arange(y0+3,y1-1,5):light((sd*16.6,y,4.35),(150 if nm!='CAFÉ AURORA' else 26),1.6,{'warm':(1,.74,.48),'neutral':(1,.87,.7),'cool':(.86,.93,1)}[lum],sy=.5)
# mobiliario urbano
pole=B();pole.lathe((0,0,0),(0,0,1),[(.13,0),(.13,.05),(.085,.08),(.075,.5),(.05,6.4)],1,24)
for i in range(13):
    a0,a1=i/12*PI/2,(i+1)/12*PI/2
    if i<12:pole.rod((0,-0,6.4) if i==0 else (1.1-1.1*math.cos(a0),0,6.4+.9*math.sin(a0)),(1.1-1.1*math.cos(a1),0,6.4+.9*math.sin(a1)),.048,.046,1,12)
pole.box(1.0,2.3,-.11,.11,7.27,7.34,1,.02);pole.box(1.1,2.24,-.075,.075,7.255,7.272,0,.002);pole.box(-.62,.0,-.05,.05,4.1,4.15,1,.015);pole.box(-.58,-.1,-.035,.035,4.09,4.102,0,.001);pole.box(-.077,-.07,-.012,.012,1.2,2.9,2,.001);pole=pole.data('poste',[MT['lamp'],MT['metal'],MT['strip']])
def planter(x0,x1,y0,y1,h=.5):
    bx(x0,x1,y0,y1,.12,.15+h,'conc',.03);bx(x0+.07,x1-.07,y0+.07,y1-.07,.15+h-.05,.15+h+.012,'soil',.01);bx(x0-.01,x1+.01,y0+.05,y1-.05,.17,.19,'strip',.002);n=int((y1-y0)/.42)
    for i in range(n):put('fern_02',((x0+x1)/2+RR.uniform(-.1,.1),y0+.3+i*.42,.15+h),RR.random()*6,RR.uniform(.85,1.4),'_'+RR.choice('abcd'))
def tree1(x,y,s,yaw):
    put('tree_small_02',(x,y,.12),yaw,s,raw=True);bx(x-.65,x+.65,y-.65,y+.65,.14,.165,'dark',.01)
    for q in range(-5,6):bx(x-.6,x+.6,y+q*.115-.03,y+q*.115+.03,.16,.176,'metal',.003)
    light((x-.45,y-.3,.25),16,.08,(1,.85,.62),(x+.4,y,6),1.1)
def bench(x,y,l=2.2):
    for q in (-1,1):bx(x-.24,x+.24,y+q*(l/2-.25)-.07,y+q*(l/2-.25)+.07,.15,.56,'conc',.02)
    for i in range(6):bx(x-.25+i*.085,x-.25+i*.085+.07,y-l/2,y+l/2,.56,.60,'wood',.008)
    bx(x-.2,x+.2,y-l/2+.35,y+l/2-.35,.548,.553,'strip',.001)
def binx(x,y):bx(x-.2,x+.2,y-.2,y+.2,.15,1.05,'metal',.05);bx(x-.205,x+.205,y-.12,y+.12,.82,.94,'dark',.01);bx(x-.19,x+.19,y-.19,y+.19,1.05,1.075,'steel',.02)
for k in range(5):
    for j in range(5):
        y=60+96*k+j*17.5
        for sd in (-1,1):
            o=ob(pole,(sd*8.75,y,.15),0 if sd<0 else PI)
            if k<2:light((sd*(8.75-1.7),y,7.2),520,.5,(1,.80,.58),(sd*7,y,0),2.5);light((sd*9.1,y,4.05),150,.2,(1,.80,.58),(sd*9.6,y,0),2.4)
    for j in range(5):
        y=68.7+96*k+j*17.5
        if y>132+96*k:continue
        for sd in (-1,1):
            if k<3:tree1(sd*9.0,y,RR.uniform(1.45,1.8),RR.random()*6)
for sd in (-1,1):
    for y in (64,73.5,99,107,160.4,166.8,196,214):planter(*sorted((sd*8.75,sd*9.3)),y-1.4,y+1.4)
    for y in (90.5,117,183,200):bench(sd*9.3,y)
    for y in (76.3,112,157,187):binx(sd*9.0,y)
for x,y in ((3.2,75),(-3.1,112),(10.6,120),(4,162),(-4,88)):put('water_manhole_cover',(x,y,-.045 if abs(x)<8 else .088),RR.random()*3)
# totem informativo
bx(9.05,9.17,126.4,127.6,.15,2.7,'dark',.02);bx(9.17,9.18,126.5,127.5,.9,2.5,'holo',.002);bx(9.04,9.05,126.5,127.5,.9,2.5,'dark',.002);text('NEO ELYSIUM',.13,(9.03,127,2.3),(PI/2,0,-PI/2),'cool',.002)
for i,tt in enumerate(('Estação Central  300 m','Parque Suspenso  450 m','Museu da Cidade  600 m')):text(tt,.072,(9.03,127,1.95-i*.2),(PI/2,0,-PI/2),'strip',.002,font='r')
# varanda do cafe
for y in (79.2,82.6,86.2,94.0):
    put('outdoor_table_chair_set_01',(12.95,y,.15),RR.choice((0,PI)));ob(CUP,(12.95,y+.12,.90),1,.9)
    if SHOT!='R2' or y!=86.2:bx(12.9,12.96,y-.1,y-.04,.9,1.0,'warm',.02) # no R2 essa vela aparecia refletida no vidro, por cima do cliente
# banca de frutas
BANCA=SHOT!="R4"
if BANCA:
    bx(11.9,13.0,157.6,162.6,.15,.7,'wood',.01);CR=[('food_apple_01',.098,1.0),('lemon',.085,1.2),('food_pomegranate_01',.112,1.0)]
    for i in range(6):
        y=157.7+i*.81;nm,dd,sc_=CR[i%3]
        for r_ in range(2):
            x0=11.92+r_*.54;z=.72+r_*.17
            for q in ((x0,x0+.02,y,y+.76),(x0+.5,x0+.52,y,y+.76),(x0,x0+.52,y,y+.02),(x0,x0+.52,y+.74,y+.76)):bx(*q,z,z+.15,'wood',.003)
            bx(x0,x0+.52,y,y+.76,z-.1,z+.02,'wood',.003);nn,d2,s2=CR[(i+r_)%3]
            for lay in range(2):
                for a_ in range(int(.47/d2)-lay):
                    for b_ in range(int(.71/d2)-lay):put(nn,(x0+.045+d2/2+(a_+lay*.5)*d2+RR.uniform(-.006,.006),y+.03+d2/2+(b_+lay*.5)*d2,z+.02+lay*d2*.72),RR.random()*6,s2,rx=RR.uniform(-.5,.5))
else:
    for i in range(6):
        for r_ in range(2):
            d2=(.098,.085,.112)[(i+r_)%3]
            for lay in range(2):
                for _ in range(max(0,int(.47/d2)-lay)*max(0,int(.71/d2)-lay)):RR.uniform(0,1);RR.random();RR.uniform(0,1)
    # banca de frutas: caixas de ripa e frutas empilhadas uma apoiada na outra
    import numpy as _np
    from mathutils import Euler
    bx(11.9,13.0,157.6,162.6,.15,.7,'wood',.01);CR=[('food_apple_01',1.0),('lemon',1.2),('food_pomegranate_01',.92)];RF=random.Random(77)
    PINHO=[tex('pinho%d'%k,'natural_walnut_veneer',(1.6,1.9,1.4)[k],.6,.42,tint=c_,bump=.5,rot=(0,PI/2,0)[k]) for k,c_ in enumerate(((1.75,1.5,1.2),(1.5,1.28,1.0),(1.95,1.68,1.35)))];PAPEL=mat('papel_seda',(.16,.24,.15),.85,bump=.5,bs=60)
    def ripa(b,x0,x1,y0,y1,z0,z1):b.box(x0+RF.uniform(-.0015,.0015),x1+RF.uniform(-.0015,.0015),y0,y1,z0+RF.uniform(-.002,.002),z1,RF.randrange(3),.0025)
    def caixote(x,y,z,w,l,h): # w em x, l em y
        b=B();e=.009
        for q in range(6):ripa(b,x+.01+q*(w-.02)/6,x+.01+(q+1)*(w-.02)/6-.008,y,y+l,z,z+e)
        for xx in (x,x+w-e):
            for q in range(2):ripa(b,xx,xx+e,y,y+l,z+.012+q*(h*.5),z+.012+q*(h*.5)+h*.42)
        for yy in (y-e,y+l):
            for q in range(2):ripa(b,x-.002,x+w+.002,yy,yy+e,z+.012+q*(h*.5),z+.012+q*(h*.5)+h*.42)
        for xx in (x+e,x+w-e-.022):
            for yy in (y+.001,y+l-.023):ripa(b,xx,xx+.022,yy,yy+.022,z+e,z+h+.012)
        b.box(x+.011,x+w-.011,y+.002,y+l-.002,z+.0095,z+.012,3,.0005)
        LINK(bpy.data.objects.new('caixote',b.data('caixote',PINHO+[PAPEL])))
    def fruta(nn,c_,s_):
        me,dim=asset(nn);R_=Euler((RF.gauss(0,.7),RF.gauss(0,.7),RF.random()*6.3)).to_matrix().to_4x4();X=M.Translation(V(c_))@R_@M.Scale(s_,4)@M.Translation(V((0,0,-dim.z/2)))
        for m_,mw in me:o=bpy.data.objects.new('fruta',m_);o.matrix_world=X@mw;LINK(o)
    for i in range(6):
        y=157.7+i*.81
        for r_ in range(2):
            x0=11.92+r_*.54;z=.70+r_*.17;nn,s2=CR[(i+r_)%3];dim=asset(nn)[1];rr=max(dim.x,dim.y)*s2*.485
            if r_:bx(x0,x0+.52,y-.02,y+.78,.70,z,'wood',.004)
            caixote(x0,y+.012,z,.51,.735,.135);pl=[];x_0,x_1,y_0,y_1=x0+.012+rr,x0+.498-rr,y+.018+rr,y+.741-rr;topo=z+.135+rr*.75
            for k in range(140):
                bst=None
                for _ in range(160): # solta a fruta e fica com o ponto mais baixo que achar
                    px,py=RF.uniform(x_0,x_1),RF.uniform(y_0,y_1);pz=z+.012+rr
                    for q in pl:
                        d_=(px-q[0])**2+(py-q[1])**2
                        if d_<4*rr*rr:pz=max(pz,q[2]+math.sqrt(4*rr*rr-d_))
                    if bst is None or pz<bst[2]:bst=(px,py,pz)
                if bst[2]>topo:break
                pl.append(bst)
            for q in pl:fruta(nn,q,s2*RF.uniform(.93,1.04))
for x in (11.8,13.6):
    for y in (157.4,162.8):bx(x-.025,x+.025,y-.025,y+.025,.15,2.55 if x<12 else 2.95,'metal',.008)
for i in range(18):
    y=157.3+i*.31;b_=B();b_.grid([[(11.45,y,2.46),(11.45,y+.31,2.46)],[(13.75,y,3.0),(13.75,y+.31,3.0)]],0,False,False);LINK(bpy.data.objects.new('toldo',b_.data('toldo',[MT['cream' if i%2 else 'red']])))
for y in (158.6,161.6):bx(12.3,12.34,y-.04,y+.04,2.35,2.45,'warm',.015);light((12.3,y,2.4),32,.12,(1,.78,.5))
text('FRUTAS',.24,(11.78,160.1,2.38),(PI/2,0,-PI/2),'strip',.01)
# plataforma do robo de transito
b_=B();b_.cyl((0,0,.06),(0,0,1),.75,.12,0,.02,48);b_.cyl((0,0,.075),(0,0,1),.758,.02,1,.002,48);o=bpy.data.objects.new('plat',b_.data('plat',[MT['metal'],MT['strip']]));o.location=(0,144,0);LINK(o)
# folhas caidas
lf=B()
for i in range(420):
    sd=RR.choice((-1,1,1));x=sd*(8.4+abs(RR.gauss(0,.9)));y=RR.uniform(58,180);a=RR.random()*6;r=RR.uniform(.02,.04);z=.158;c1,s1=math.cos(a)*r,math.sin(a)*r;lf.v+=[(x-c1*1.6,y-s1*1.6,z),(x+s1*.7,y-c1*.7,z+.01),(x+c1*1.6,y+s1*1.6,z+.004),(x-s1*.7,y+c1*.7,z+.012)];q=len(lf.v);lf.f.append((q-4,q-3,q-2,q-1));lf.m.append(RR.randrange(3))
LINK(bpy.data.objects.new('folhas',lf.data('folhas',[mat('f1',(.25,.13,.03),.7),mat('f2',(.12,.14,.03),.7),mat('f3',(.3,.08,.03),.7)])))
LINK(bpy.data.objects.new('estatico',ST_.data('estatico',[MT[k] for k in KEYS],30)));LINK(bpy.data.objects.new('prod',GO.data('prod',pal)))
gm=bpy.data.meshes.new('vidros');gm.from_pydata([v for q in GQ for v in q],[],[tuple(range(4*i,4*i+4)) for i in range(len(GQ))]);gm.materials.append(MT['glass']);LINK(bpy.data.objects.new('vidros',gm))
me=bpy.data.meshes.new('janelas');me.from_pydata(WIN['v'],[],WIN['f']);me.uv_layers.new(name='UVMap').data.foreach_set('uv',np.array(WIN['uv'],np.float32).ravel());me.attributes.new('win','FLOAT_COLOR','POINT').data.foreach_set('color',np.array(WIN['a'],np.float32).ravel());me.materials.append(winmat());LINK(bpy.data.objects.new('janelas',me))
print('CENA',round(time.time()-T00,1),len(bpy.data.objects),flush=True)
# ================= robos
def prop(b,mm):o=bpy.data.objects.new('prop',b.data('prop',mm));LINK(o);return o
def label(r,s,size=.045,z=.235,back=True,m=None):
    o=text(s,size,(0,0,0),(0,0,0),m or MT['dark'],.0008);r.attach(o,'tor',T((0,-.152 if back else .126,.36 if back else .33),M.Rotation(PI/2,3,'X') if back else M.Rotation(PI,3,'Z')@M.Rotation(PI/2,3,'X')))
def body_at(p,x,y,yaw,z=.15):p.update(x=x,y=y,yaw=yaw,z0=z);return p
ACT=[]
def walker(name,col,x,y,yaw,v,z=.15,off=0,step=.60,head=1,mod=None,acc=None,curl=(.35,.35)):
    r=Robo(name,col,head=head,acc=acc,curl=curl)
    def f(t):
        s=v*t+off;p=gait(s,step);dx,dy=-math.sin(yaw),math.cos(yaw);zz=z(x+dx*v*t,y+dy*v*t) if callable(z) else z;body_at(p,x+dx*v*t,y+dy*v*t,yaw,zz);p['look']=(.12*math.sin(t*.5+off),.03*math.sin(t*.9))
        if mod:mod(p,t)
        return p
    ACT.append((r,f));return r
import gente as GT
def pedestre(quem,x,y,yaw,v,z=.15,off=0,fino=.35,mod=None): # pessoa andando
    r=GT.Gente(quem,int(abs(x*7+y)),fino);passo=.745*r.quad.z
    def f(t):
        s=v*t+off;p=GT.anda(gait(s,passo));dx,dy=-math.sin(yaw),math.cos(yaw);zz=z(x+dx*v*t,y+dy*v*t) if callable(z) else z;body_at(p,x+dx*v*t,y+dy*v*t,yaw,zz);p['look']=(.16*math.sin(t*.55+off*5)+.05*math.sin(t*1.3),-.04+.03*math.sin(t*.9+off));p['twist']*=1.3
        if mod:mod(p,t)
        return p
    ACT.append((r,f));return r
def parado(quem,x,y,yaw,z=.15,fino=1.,off=0,**k): # pessoa de pe; k: funcoes de t que completam a pose
    r=GT.Gente(quem,int(abs(x*5+y)),fino)
    def f(t):
        p=stand(.09,.16,t+off);p['sway']=.022*math.sin(t*.55+off);p['tilt']=.03*math.sin(t*.55+off);p.update({a:b(t) for a,b in k.items()});return body_at(p,x,y,yaw,z)
    ACT.append((r,f));return r
def cadeira(quem,x,y,yaw,z=.15,fino=1.,off=0,**k):
    r=GT.Gente(quem,int(abs(x*5+y)),fino);ACT.append((r,lambda t:body_at({**GT.sentado(t,fase=off),**{a:b(t) for a,b in k.items()}},x,y,yaw,z)));return r
WHITE=(.64,.64,.63);NAVY=(.022,.026,.034);ORG=(.50,.125,.018);YEL=(.46,.40,.03);GRN=(.028,.062,.034);SAND=(.30,.29,.275);GREY=(.13,.133,.138);RED=(.055,.056,.06)
def shaft(p,top,bot,r=0): # cabo entre dois pontos: devolve matriz da ferramenta com -Z descendo o cabo
    d=(V(bot)-V(top)).normalized();return T(top,basis(d,(0,1,0)))
def hold(p,m,l1,l2): # duas maos no cabo
    a=(m.to_3x3()@V((0,0,1)))
    for n,l in (('D',l1),('E',l2)):
        q=m@V((0,0,-l));x=1 if n=='D' else -1;g=grip(n,a,(-x*.5,.9,0));p['hands'][n]=(q-g@V((-x*.028,0,-.085)),g,(x*.6,-1,-.3))
if SHOT=='R1':
    # varredor
    r=Robo('varredor',GREY,acc=ORG,curl=(1.05,1.05),head=1);b=B();b.rod((0,0,.1),(0,0,-1.32),.013,.013,0);b.box(-.21,.21,-.035,.035,-1.38,-1.31,1,.01)
    for i in range(130):x=-.2+.4*RR.random();y=RR.uniform(-.03,.03);b.rod((x,y,-1.37),(x*1.08,y*1.5,-1.475),.0035,.002,2,5)
    br=prop(b,[MT['steel'],MT['wood'],mat('cerda',(.20,.13,.055),.8)]);r.attach(br,'cabo');label(r,'LIMPEZA')
    def f(t):
        u=t*2.6;a=math.sin(u);p=stand(.13,.15,t);bot=V((-.05+.5*a,.62+.06*math.cos(u*2),.035+.05*max(0,-math.cos(u))));top=V((-.02-.10*a,.30,1.42));m=shaft(p,top,top+(bot-top).normalized()*1.475);m=T(m.translation,basis(bot-top,(0,1,0)));p.update(twist=.12*a,turn=-.16*a,lean=.16,look=(.25*a,-.42),pz=.875,props={'cabo':m});hold(p,m,.17,.55);return body_at(p,9.55,84.9,2.45)
    ACT.append((r,f))
    # entregador
    bxo=B();bxo.box(-.19,.19,-.15,.15,-.13,.13,0,.006);bxo.box(-.03,.03,-.151,.151,-.131,.131,1,.004);bo=prop(bxo,[mat('papelao',(.36,.23,.12),.8,bump=.3,bs=120),mat('fita_ad',(.55,.45,.3),.3)])
    def carry(p,t):
        z=1.10+(p['pz']-.889);p['props']={'cx':T((p['sway']*.6,.36,z),RZ(.0))};p['turn']=-p['twist']*0;p['lean']=.0
        for n,x in (('D',1),('E',-1)):p['hands'][n]=((x*.212+p['sway']*.6,.26,z-.03),PALMA_DENTRO[n],(x*.5,-1,-.5))
    e=walker('entregador',WHITE,11.85,95.5,PI,1.15,off=.2,mod=carry,acc=(.03,.045,.075),head=0,curl=(.12,.12));e.attach(bo,'cx');label(e,'ENTREGA',.05)
    # patrulha com robo-cao
    from cachorro import Cachorro
    MG=lambda t:(.27+.008*math.sin(t*4.1),.20+.02*math.sin(t*3.7),.93+.012*math.sin(t*7.4))
    def leva(p,t):h=p['hands']['D'];p['hands']['D']=(MG(t),)+tuple(h[1:]) # mao direita segura a guia
    g=walker('guarda',NAVY,10.3,73.6,0,1.2,off=.5,head=1,mod=leva);label(g,'SEGURANÇA',.042,m=MT['cool'])
    cao=Cachorro();ACT.append((cao,lambda t:(10.95+.03*math.sin(t*.6),74.75+1.2*t,0.0,1.2*t,.15,(10.3+MG(t)[0],73.6+1.2*t+MG(t)[1]+.03,.15+MG(t)[2]-.07))))
    pedestre('bruno',11.2,108,PI,1.15,off=.7,fino=.6);pedestre('marina',10.6,113,PI,1.1,off=.2);pedestre('rafael',-11,70,0,1.25,off=.3,fino=.25);pedestre('carla',-11.6,97,PI,1.15,fino=.25);pedestre('nina',-10.8,104,PI,1.2,off=.9,fino=.25)
    cadeira('akemi',12.95,83.16,PI,off=1,alvo=lambda t:{'D':((.10,.36,.745),(.6,-.4,-1),(-1,0,-.2)),'E':((-.16,.34,.74),(-.6,-.4,-1),(.2,0,-1))},look=lambda t:(.22+.20*math.sin(t*.4),-.12+.05*math.sin(t*.7)))
    cadeira('davi',12.95,82.02,0,off=4,alvo=lambda t:{'D':((.17,.34,.76+.02*max(0,math.sin(t*1.1))),(.6,-.4,-1),(-.6,0,-1)),'E':((-.13,.36,.60),(-.6,-.4,-.6),(0,0,-1))},look=lambda t:(-.12+.12*math.sin(t*.5),-.05+.03*math.sin(t*1.6)))
    cadeira('joao',12.95,86.76,PI,off=2,fino=.6,alvo=lambda t:{'D':((.13,.36,.60),(.6,-.4,-.6),(0,0,-1)),'E':((-.12,.36,.60),(-.6,-.4,-.6),(0,0,-1))},look=lambda t:(-.35+.25*math.sin(t*.35),-.06))
if SHOT in('R1','R2'):
    # barista
    r=Robo('barista',(.54,.53,.51),acc=(.05,.03,.02),head=0,curl=(.75,.2));cp=ob(CUP,(0,0,0));r.attach(cp,'haE',T((.045,.0,-.10),R3((1,0,0),(0,0,1))@RX(PI/2*0)));cl=prop((lambda b:(b.box(-.09,.09,-.07,.07,-.008,.008,0,.006),b)[1])(B()),[mat('pano',(.55,.5,.42),.95,bump=.6)]);r.attach(cl,'pano');label(r,'CAFÉ',.06,back=False,m=MT['strip'])
    def f(t):
        p=stand(.12,.1,t);a=t*2.4;x,y=.20+.13*math.cos(a),.44+.05*math.sin(a);p.update(lean=.10,twist=.04*math.cos(a),look=(.18*math.sin(t*.7),-.25+.2*math.sin(t*.45)),props={'pano':T((x,y+.05,1.085-.17),RZ(.2*math.cos(a)))});p['hands']={'D':((x,y-.03,1.13-.17),PALMA_BAIXO['D'],(.8,-.6,.1)),'E':((-.20,.33,1.16+.04*math.sin(t*.9)-.05),grip('E',(0,0,1),(.6,.8,0)),(-.6,-1,-.4))};return body_at(p,18.15,87.6,PI/2,.17)
    ACT.append((r,f))
    parado('davi' if SHOT=='R2' else 'sergio',16.76 if SHOT=='R2' else 16.60,85.9,-PI/2+.30,.17,1. if SHOT=='R2' else .3,3,look=lambda t:(.28+.16*math.sin(t*.6),-.04+.05*math.sin(t*1.3)),alvo=lambda t:{'E':((-.20,.37,.945),(-.7,-.6,-.6),(0,0,-1))},dedos=lambda t:{'E':.2 if SHOT=='R2' else .45})
    if SHOT=='R2':parado('luana',16.76,90.0,-PI/2-.35,.17,1.,1,look=lambda t:(-.35+.12*math.sin(t*.5),-.06+.04*math.sin(t*1.1)),alvo=lambda t:{'D':((.17,.36,.945),(.7,-.6,-.6),(-.3,0,-1))},dedos=lambda t:{'D':.2})
    # garcom
    r=Robo('garcom',(.72,.72,.70),acc=(.03,.03,.035),head=1,curl=(.35,.10));tr=B();tr.cyl((0,0,0),(0,0,1),.19,.012,0,.004,48);tr.lathe((0,0,.012),(0,0,1),[(.185,-.006),(.198,.012),(.194,.013),(.182,-.004)],0,48);BD=[mat('bandeja',(.035,.022,.014),.42,bump=.35,bs=120),mat('cafe_liq',(.018,.007,.003),.12)] if SHOT=='R2' else [MT['steel']]*2;r.attach(prop(tr,BD),'band')
    XC=CUP
    if SHOT=='R2': # xicara com asa, pires e cafe dentro
        b_=B();b_.lathe((0,0,0),(0,0,1),[(.0,.002),(.03,.002),(.062,.010),(.064,.012),(.030,.006),(.0,.006)],0,40);b_.lathe((0,0,.006),(0,0,1),[(.020,0),(.024,.003),(.036,.028),(.041,.058),(.0395,.059),(.034,.030),(.02,.008)],0,40);b_.lathe((0,0,.054),(0,0,1),[(.0375,-.0005),(.02,0),(.0005,0)],1,40)
        pa=[(.036+.024*math.sin(a_),0,.036-.018*math.cos(a_)) for a_ in np.linspace(0,PI,9)]
        for p_,q_ in zip(pa,pa[1:]):b_.rod(p_,q_,.0042,.0042,0,10)
        XC=b_.data('xicara2',[mat('louca2',(.72,.70,.66),.24,coat=.6),BD[1]])
    for x,y in ((-.09,.03),(.07,.075),(.03,-.10)):r.attach(ob(XC,(0,0,0)),'band',T((x,y,.008),RZ(1+x*9)))
    def f(t):
        t0=99.;v=.92;tt=min(t,t0) if SHOT=='R2' else 0;q=max(0,t-t0);k=1.2*v if 0 else 0;s=v*tt
        if SHOT=='R2' and t<t0-0:p=gait(s+.1,.52,.5)
        else:p=stand(.1,.12,t)
        z=1.13+(p['pz']-.889)-.05*sm(q/1.2);p['props']={'band':T((.27,.36,z),RZ(.0))};p['hands']['D']=((.27,.27,z-.028),PALMA_CIMA['D'],(.7,-1,-.5));p['turn']=0;p['lean']=.03+.12*sm(q/1.2);p['look']=(-.5*sm(q/1),-.1-.25*sm(q/1))
        return body_at(p,14.98 if SHOT=='R2' else 11.95,(92.3 if SHOT=='R2' else 91)-s,PI,.17 if SHOT=='R2' else .15)
    ACT.append((r,f))
if SHOT=='R2':pedestre('bruno',10.9,79,0,1.15,off=.7,fino=.25);pedestre('carla',-11,70,0,1.2,off=.3,fino=.2)
if SHOT=='R3':
    r=Robo('transito',(.72,.72,.70),acc=YEL,head=1,led=(1,.55,.15),curl=(1.1,1.1));label(r,'TRÂNSITO',.05);label(r,'TRÂNSITO',.036,back=False)
    bt=B();bt.rod((0,0,-.02),(0,0,.12),.016,.016,1);bt.rod((0,0,.115),(0,0,.47),.019,.017,0);BT=[E('bastao',(1,.16,.04),7),MT['dark']]
    for n,x in (('D',1),('E',-1)):r.attach(prop(bt,BT),'ha'+n,T((-x*.028,0,-.085),RX(-PI/2+.0)))
    def f(t): # ciclo: chama o fluxo da transversal com um braco, segura a avenida com o outro
        p=stand(.13,.2,t);w=.5+.5*math.sin(t*3.1);cyc=sm((math.sin(t*.42)+.35)/.5)
        a=V((.52,.30,1.16));b=V((.30,.36,1.52));q=a.lerp(b,w);e=V((-.30,.50,1.42+.03*math.sin(t*1.3)))
        p['hands']={'D':(q,grip('D',(.15,.35*(1-w),1),(-.4,.6,0)),(.8,-.5,-.7)),'E':(e,grip('E',(-.05,.1,1),(.5,.6,0)),(-.8,-.5,-.6))}
        p.update(look=(.7*math.sin(t*.8),.0),twist=.05*math.sin(t*3.1),turn=.1*math.sin(t*.8),lean=.02);return body_at(p,0,144,PI+.62+.12*math.sin(t*.5),.12)
    ACT.append((r,f));zz=lambda x,y:.15*sm((abs(x)-7.75)/.5)
    pedestre('rafael',9.4,136.9,PI/2,1.2,zz,.1,1.);pedestre('marina',7.0,135.9,PI/2,1.1,zz,.6,1.);pedestre('nina',-9.6,136.3,-PI/2,1.2,zz,.35,.5);pedestre('sergio',-7.2,137.5,-PI/2,1.12,zz,.8,.5);pedestre('akemi',11.9,138.1,PI/2,1.12,zz,.4,.8)
    g=pedestre('luana',-12.0,135.4,-PI/2,1.15,zz,.2,.5);b=B();b.box(-.05,.05,-.17,.17,-.18,.14,0,.02);b.rod((0,-.08,.13),(0,-.03,.21),.008,.008,1);b.rod((0,.08,.13),(0,.03,.21),.008,.008,1);b.rod((0,-.03,.21),(0,.03,.21),.008,.008,1);g.attach(prop(b,[mat('sacola',(.35,.16,.07),.6),MT['dark']]),'*finger3-1.R',T((0,0,-.215)))
    pedestre('bruno',-11.5,152,PI,1.1,.15,.4,.3)
if SHOT=='R4':
    # feirante
    r=Robo('feirante',(.70,.68,.62),acc=GRN,head=0,curl=(.45,.6));me_,_=asset('food_apple_01')[0][0],0;ap=bpy.data.objects.new('maca',me_[0]);LINK(ap);r.attach(ap,'haE',T((.05,0,-.09)));label(r,'FRUTAS',.045,back=False,m=MT['dark'])
    def f(t):
        p=stand(.13,.12,t);u=sm((math.sin(t*.9-.6)+.5));e=V((-.22,.34,1.06)).lerp(V((-.12,.52,1.30)),u);d=V((.30+.08*math.sin(t*1.7),.42,1.00+.03*math.sin(t*2.2)));p['hands']={'E':(e,PALMA_CIMA['E'],(-.7,-1,-.4)),'D':(d,PALMA_BAIXO['D'],(.8,-.8,.1))};p.update(lean=.06+.08*u,look=(.45-.2*u,-.12),twist=.05*math.sin(t*.9));return body_at(p,13.62,159.4,PI/2+.15,.15)
    ACT.append((r,f))
    # jardineiro ajoelhado
    r=Robo('jardineiro',(.70,.68,.62),acc=GRN,head=1,curl=(.8,.8));label(r,'JARDINS',.05);b=B();b.rod((0,0,.05),(0,0,-.06),.014,.014,0);b.box(-.028,.028,-.004,.004,-.19,-.06,1,.003);r.attach(prop(b,[MT['wood'],MT['steel']]),'pa')
    def f(t):
        a=t*1.9;p=dict(pz=.50,lean=.30+.04*math.sin(a),twist=.05*math.sin(a),look=(.15*math.sin(t*.6),-.45),kp={'E':(-.15,1,.35),'D':(.1,.35,-1)});p['feet']={'E':(V((-.13,.30,FOOTZ)),RZ(.1)),'D':(V((.12,-.40,.135)),RX(-1.15))}
        h=V((.13,.50+.05*math.sin(a),.80+.05*math.cos(a)));m=T(h,basis((0,.35,-1),(0,1,0)));p['props']={'pa':m};g=grip('D',(0,-.35,1),(-.5,.8,.3));p['hands']={'D':(h-g@V((-.028,0,-.085)),g,(.8,-.8,.2)),'E':((-.16+.03*math.sin(t*1.1),.50,.80),PALMA_BAIXO['E'],(-.8,-.8,.2))};return body_at(p,9.88,166.7,PI/2,.15)
    ACT.append((r,f))
    # limpador de vidros
    r=Robo('vidros',(.70,.70,.68),acc=(.03,.045,.075),head=1,curl=(1.05,1.05));label(r,'VIDROS',.05);b=B();b.rod((0,0,2.1),(0,0,-.3),.013,.015,0);b.box(-.23,.23,-.012,.03,2.08,2.12,1,.006);b.box(-.235,.235,.028,.04,2.085,2.115,2,.002);r.attach(prop(b,[MT['steel'],MT['dark'],MT['white']]),'rodo')
    def f(t):
        a=.5-.5*math.cos(t*1.5);xs=.32*math.sin(t*.42);tip=V((xs*1.5,.80,2.35+1.05*a));base=V((.05+xs*.4,.30,1.0+.42*a));d=(tip-base).normalized();m=T(tip-d*2.1,basis(-d,(0,1,0)));p=stand(.16,.1,t);k=(base-(tip-d*2.1)).dot(d);p['props']={'rodo':m};hold(p,m,-(k+.34),-(k-.02));p.update(lean=-.03+.05*a,look=(.1*math.sin(t),.32+.2*a),pz=.89);return body_at(p,13.05,172.2,-PI/2,.15)
    ACT.append((r,f))
    pedestre('davi',11.75,180,PI,1.15,off=.3,fino=.7);pedestre('carla',10.4,172,0,1.0,off=.8,fino=.6);pedestre('rafael',-11,160,0,1.2,off=.5,fino=.25)
    parado('joao',11.30,161.2,-PI/2+.35,.15,1.,1,look=lambda t:(.10+.14*math.sin(t*.7),-.20+.10*math.sin(t*.45)),lean=lambda t:.07+.02*math.sin(t*.5),alvo=lambda t:{'D':((.15+.05*math.sin(t*.8),.40+.03*math.sin(t*1.1),1.03+.04*max(0,math.sin(t*.8+1))),(.8,-.5,-.5),(-.2,0,-1))})
    parado('akemi',11.28,162.9,-PI/2-.25,.15,.8,5,look=lambda t:(.25+.2*math.sin(t*.5),-.14),alvo=lambda t:{'E':((-.10,.24,1.05),(-.8,-.5,-.6),(1,.3,0))})
if SHOT=='R5':pedestre('marina',-10.2,92,0,1.1,off=.3,fino=.8);pedestre('bruno',-11.4,104,PI,1.15,off=.6,fino=.8);pedestre('luana',10.5,90,0,1.1,fino=.3);pedestre('sergio',10.9,110,PI,1.2,fino=.3)
s,a,b=IN['ROBÓTICA']
if SHOT in('R1','R5','R2'):
    for i,y in enumerate(np.arange(a+2.2,b-1,3.3)):r=Robo('vit%d'%i,SHOWCOL[i%5],head=i%2);p=stand(.1,.15,i);body_at(p,15.8,y,PI/2+.3*(i%2)-.15,.42);r.key(p,None)
# ================= veiculos
CARC=[paintm(q) for q in ((.55,.56,.57),(.02,.05,.11),(.25,.02,.02),(.02,.02,.024),(.40,.37,.31),(.05,.16,.13))]
def vehicle(i,fn):
    o=car('v%d'%i,CARC[i%6]);o.rotation_mode='XYZ'
    for f in ((F0-1,F1+1)):
        x,y,z,yaw=fn(f/FPS);o.location=(x,y,z);o.rotation_euler=(0,0,yaw);o.keyframe_insert('location',frame=f);o.keyframe_insert('rotation_euler',frame=f)
    lin_.append(o)
lin_=[];vi=0
def V_(x,y,z,yaw,v):
    global vi;dx,dy=-math.sin(yaw)*v,math.cos(yaw)*v;vehicle(vi,lambda t:(x+dx*t,y+dy*t,z,yaw));vi+=1
HOV=.52
if SHOT=='R3':
    for i in range(2):V_(-24-i*36,141.4,HOV,-PI/2,7.5)
    for i in range(5):V_(14+i*17,146.8,HOV,PI/2,7)
    for x in (2.2,5.6):V_(x,129.0,HOV,0,0);V_(x-.1,121.5,HOV,0,0)
    for x in (-2.4,-5.8):V_(x,157.5,HOV,PI,0);V_(x,165.5,HOV,PI,0)
else:
    for i in range(4):V_(2.6,58+i*31-10,HOV,0,8.5);V_(-2.8,96+i*34,HOV,PI,8)
    if SHOT=='R4':
        for i in range(3):V_(2.6,130+i*31,HOV,0,8.5)
for y in (79,103,170,206):V_(6.6,y,.40,0,0)
for y in (70,95,122,176):V_(-6.6,y,.40,PI,0)
for i in range(7):V_(3.5+(i%2)*3,20+i*38,25+(i*7)%16,0,16);V_(-3.5-(i%2)*3,90+i*41,29+(i*5)%15,PI,15)
def lin(idb):
    for ly in idb.animation_data.action.layers:
        for st in ly.strips:
            for cb in st.channelbags:
                for fc in cb.fcurves:
                    for k in fc.keyframe_points:k.interpolation='LINEAR'
for o in lin_:lin(o)
for o,vx,vy in MOV:
    if o.name.startswith('rua'):o.hide_render=True;continue
    for f in (F0-2,F1+2):t=f/FPS-6;o.location=(vx*t,vy*t,0);o.keyframe_insert('location',frame=f)
    lin(o)
for f in range(F0-1,F1+2):
    t=f/FPS
    for r,fn in ACT:
        q=fn(t)
        if type(r).__name__=='Cachorro':r.key(*q[:4],f,*q[4:])
        else:r.key(q,f)
for f_ in bpy.data.actions:
    pass
# ================= camera em primeira pessoa
DUR=dict(R1=11.,R2=7.5,R3=9.,R4=11.5,R5=6.5)[SHOT];sm1=lambda u:.5*u+.5*sm(u);mixv=lambda a,b,u:V(a).lerp(V(b),u)
def view(t):
    u=t/DUR
    if SHOT=='R1':v=1.05;p=V((11.0,69.8+v*t,0));tg=mixv((10.3,84,1.35),(12.2,97,1.7),sm(u*1.5-.45))+V((0,v*t*.35,0));tg=tg.lerp(V((9.8,p.y+6,1.15)),.75*sm(1-abs(u-.55)/.28));walk=v
    if SHOT=='R2':v=.16;p=V((11.35+.3*sm(u),85.6+v*t,0));tg=mixv((17.6,88.3,1.32),(17.6,87.3,1.30),sm(u));walk=v
    if SHOT=='R3':v=.30;p=V((10.4-.12*t,131.8+v*t*.8,0));tg=mixv((1.6,142.2,1.3),(.1,143.6,1.35),sm(u));walk=v
    if SHOT=='R4':v=1.0;p=V((10.2+.6*sm((t-7.3)/3.2),154.3+v*t,0));tg=mixv((13.0,160.6,1.2),(9.9,168.5,1.0),sm(u*1.75-.42)).lerp(V((12.6,173.5,1.75)),sm(u*1.9-.95));walk=v
    if SHOT=='R5':v=.8;p=V((-10.9,86+v*t,0));tg=mixv((-4,120,3),(26,190,78),sm(u*1.15-.1));walk=v
    s=walk*t;k=min(1,walk/1.0)*.8+.12
    b=V((.012*k*math.sin(2*PI*s/1.32),0,1.66+.15+.013*k*math.cos(4*PI*s/1.32)))
    n=lambda a,o:math.sin(t*a+o)*.6+math.sin(t*a*2.3+o*2)*.3
    d=(tg-(p+b));q=d.to_track_quat('-Z','Y');j=.0035
    q=q@Q((1,0,0),j*n(1.3,0)+.0016*k*math.cos(4*PI*s/1.32+1))@Q((0,1,0),j*n(1.1,2))@Q((0,0,1),j*.8*n(.9,4)+.003*k*math.sin(2*PI*s/1.32))
    return p+b,q
cam.rotation_mode='QUATERNION';pv=None;CAMS={};cd.lens={'R1':25,'R2':38,'R3':44,'R4':27,'R5':22}[SHOT];cd.clip_start=.05;cd.shift_y=0
cd.dof.use_dof=True;cd.dof.aperture_fstop=5.6;cd.dof.focus_distance={'R1':7,'R2':6.8,'R3':12,'R4':5,'R5':60}[SHOT]
for f in range(F0-1,F1+2):
    p,q=view(f/FPS)
    if pv and q.dot(pv)<0:q.negate()
    pv=q;cam.location=p;cam.rotation_quaternion=q;cam.keyframe_insert('location',frame=f);cam.keyframe_insert('rotation_quaternion',frame=f);CAMS[f]=tuple(p)
sc.render.fps=FPS;sc.render.use_motion_blur=os.environ.get('BLUR','1')=='1';sc.render.motion_blur_shutter=.4;sc.render.use_persistent_data=True;c.seed=3;c.use_light_tree=True
im=sc.render.image_settings
if hasattr(im,'media_type'):im.media_type='MULTI_LAYER_IMAGE'
im.file_format='OPEN_EXR_MULTILAYER';sc.render.use_file_extension=False;os.makedirs(DIR,exist_ok=True)
if SHOT in os.environ.get('DBG',''):pass
print('PRONTO',round(time.time()-T00,1),flush=True)
for f in range(F0,F1+1,STEP):
    png=f'{DIR}/{SHOT}_{f:04d}.png'
    if os.path.exists(png):continue
    exr=f'{DIR}/{SHOT}_{f:04d}.exr';t0=time.time();sc.frame_set(f);sc.render.filepath=exr;bpy.ops.render.render(write_still=True)
    subprocess.run([sys.executable,here+'/grade.py',exr,png+'.tmp.png',os.environ.get('EXPO','1.6'),','.join(map(str,CAMS[f])),str(f+1)],check=True);os.remove(exr);os.rename(png+'.tmp.png',png);print('QUADRO',SHOT,f,round(time.time()-t0,1),flush=True)
