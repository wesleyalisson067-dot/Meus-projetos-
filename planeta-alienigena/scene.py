import sys,time,os; from assets import *; import assets as A, mathutils, OpenEXR
s=int(sys.argv[1]); frames=[int(x) for x in sys.argv[2].split(',')]; W,H,SPP=[int(x) for x in sys.argv[3].split('x')]; out=sys.argv[4]
R=np.random.default_rng(100+s); sc=bpy.context.scene
for o in list(bpy.data.objects): bpy.data.objects.remove(o)
T0=time.time(); col=sc.collection
def obj(me,loc=(0,0,0),rot=(0,0,0),sca=1.):
    o=bpy.data.objects.new('o',me);o.location=loc;o.rotation_euler=rot;o.scale=(sca,)*3 if np.isscalar(sca) else sca;col.objects.link(o);return o
SU=sun(s); C0,C1=cam(s,0),cam(s,DUR[s])
WAT={2:0.,3:-62.,4:-999.,5:-.35,6:-.35,7:-6.,8:-999.,9:-3.2,10:-1.}[s]
CEN={2:(0,20),3:(0,-300),4:(0,0),5:(0,0),6:(4,0),7:(0,-60),8:(0,0),9:(0,0),10:(0,0)}[s]; RAD={2:2200,3:5200,4:420,5:420,6:420,7:5200,8:170,9:4200,10:620}[s]; NEAR={2:.10,3:.13,4:.07,5:.05,6:.05,7:.13,8:.12,9:.06,10:.05}[s]
# palettes
MOSS={2:((.03,.09,.02),(.10,.19,.03),(.25,.30,.05)),3:((.10,.045,.02),(.16,.07,.03),(.05,.12,.09)),4:((.025,.07,.015),(.09,.17,.025),(.23,.29,.04)),5:((.05,.05,.03),(.10,.10,.035),(.20,.07,.12)),6:((.01,.05,.04),(.02,.10,.07),(.03,.16,.11)),7:((.05,.10,.03),(.15,.17,.035),(.30,.20,.05)),8:((.10,.03,.09),(.16,.07,.05),(.05,.15,.12)),9:((.012,.012,.014),(.03,.028,.03),(.05,.045,.04)),10:((.05,.15,.05),(.13,.25,.05),(.32,.34,.09))}[s]
ROCK={2:[(.25,(.05,.045,.045)),(.45,(.16,.13,.11)),(.6,(.30,.25,.20)),(.75,(.12,.10,.10))],3:[(.25,(.10,.035,.025)),(.42,(.30,.12,.065)),(.56,(.52,.27,.15)),(.72,(.20,.085,.06))],7:[(.25,(.08,.05,.05)),(.45,(.25,.15,.11)),(.6,(.42,.28,.20)),(.75,(.15,.10,.10))],8:[(.25,(.16,.12,.10)),(.45,(.42,.34,.25)),(.6,(.62,.54,.40)),(.75,(.30,.20,.20))],9:[(.25,(.012,.011,.013)),(.45,(.035,.032,.036)),(.6,(.075,.062,.060)),(.75,(.022,.020,.024))],10:[(.25,(.16,.12,.11)),(.45,(.38,.29,.23)),(.6,(.62,.52,.42)),(.75,(.25,.18,.16))]}.get(s,[(.25,(.03,.03,.034)),(.45,(.10,.09,.085)),(.6,(.20,.17,.15)),(.75,(.07,.06,.065))])
big={2:.35,3:.10,7:.12,9:.4,10:.6}.get(s,1.)
ter=rockmat('ter',ROCK,MOSS,mosslo={2:.80,3:1.05,4:.55,5:.72,6:.62,7:.88,8:1.0,9:1.3,10:.60}[s],scale=big,strata=.6,wetz=WAT if WAT>-900 else None,glow=(.0,.9,.7) if s==6 else None)
rk=rockmat('rk',ROCK,MOSS,mosslo={2:.62,3:1.2,7:.55}.get(s,.62),scale={2:.3,7:.12,3:.4}.get(s,2.2),strata=.45,mossn=.45)
N=int(os.environ.get('MALHA',1500)); u=np.linspace(-1,1,N); w=RAD*(NEAR*u+(1-NEAR)*np.sign(u)*np.abs(u)**4.2); X,Y=np.meshgrid(w+CEN[0],w+CEN[1],indexing='xy'); XY=np.c_[X.ravel(),Y.ravel()].astype(np.float32); Z=heights(s,XY)
# longe da câmera a malha é grossa: média de várias amostras por célula evita granulado
cx=np.gradient(w); CX,CY=np.meshgrid(cx,cx,indexing='xy'); cel=np.maximum(CX,CY).ravel(); far_=np.where(cel>.9)[0]; jr=np.random.default_rng(1); ac=Z[far_].copy()
for _ in range(9): ac+=heights(s,XY[far_]+(jr.uniform(-.75,.75,(len(far_),2))*np.c_[CX.ravel()[far_],CY.ravel()[far_]]).astype(np.float32))
Z[far_]=ac/10
i=(np.arange(N-1)[:,None]*N+np.arange(N-1)[None]).ravel(); Q=np.stack([i,i+1,i+N+1,i+N],1)
lv=0
if s==9: # rios de lava no cone
    dx,dy=XY[:,0]-55,XY[:,1]-1150; rc=np.hypot(dx,dy); an=np.arctan2(dx,-dy); lv=np.zeros(len(XY)); wb=.30*noise(np.c_[rc,rc*0,rc*0],1/150.,3)+.16*noise(np.c_[XY,rc*0],1/70.,4)
    for a0,wd,rl in((-.42,7,700),(-.10,14,960),(.22,6,520),(.55,8,760),(-.85,6,560)): lv=np.maximum(lv,np.clip(1.6-np.abs(an-a0-wb)*rc/(wd+rc*.010),0,1)*(rc<rl)*np.clip((rl-rc)/160,0,1))
    lv=np.maximum(lv,np.clip((92-rc)/12,0,1)); streams(ter)
m=M(); m.add(np.c_[XY,Z],Q,lv); obj(build('ter',m,[ter]))
if WAT>-900:
    wm=lavamat('w') if s==9 else watermat('w',(.0,.16,.24),(.05,.72,.66),0,.05) if s==10 else {2:watermat('w',(.0,.085,.13),(.04,.60,.52),.05,.45),3:watermat('w',(.0,.13,.16),(.05,.75,.62),.22,.35),5:watermat('w',(.02,.02,.06),(.10,.06,.12),0,.035),6:watermat('w',(.003,.02,.04),(.0,.40,.38),.10,.03),7:watermat('w',(.02,.10,.15),(.08,.45,.42),0,.6)}[s]
    d=np.clip((WAT-Z)/{2:7.,3:30.,5:1.,6:1.,7:8.,9:3.5,10:1.4}[s],0,1); keep=(Z[Q].min(1)<WAT+.5); m=M(); m.add(np.c_[XY,np.full(len(XY),WAT)],Q[keep],d); obj(build('wat',m,[wm]))
def hz(p): return heights(s,np.asarray(p,np.float32))
def vis(P,mar=1.25,near=6):
    ok=np.zeros(len(P),bool)
    for t in np.linspace(0,DUR[s],5):
        c=cam(s,t);q=P-c[:3];z=q@c[9:12];ok|=(z>-near)&(np.abs(q@c[3:6])<np.maximum(z,0)*c[13]*mar+near)&(np.abs(q@c[6:9])<np.maximum(z,0)*c[12]*mar+near)
    return ok
def scatter(meshes,n,area,sc_,cond=None,sink=0.,tilt=.12,avoid=0.,dens=None,maxn=4000,zoff=0):
    x0,x1,y0,y1=area; p=np.c_[R.uniform(x0,x1,n),R.uniform(y0,y1,n)]; z=hz(p); e=.6; sl=np.hypot(hz(p+[e,0])-z,hz(p+[0,e])-z)/e
    k=np.ones(n,bool) if cond is None else cond(p,z,sl)
    if dens: k&=(noise(np.c_[p,0*z],dens[0],3,0,dens[2])>dens[1]+.10*R.normal(size=n))
    if avoid:
        for t in np.linspace(0,DUR[s],12): c=cam(s,t); f=c[9:11]/np.linalg.norm(c[9:11]); q=p-c[:2]; a=np.clip(q@f,0,3.5); k&=np.hypot(*(q-a[:,None]*f).T)>avoid
    k&=vis(np.c_[p,z]); p,z=p[k][:maxn],z[k][:maxn]
    for (x,y),h in zip(p,z):
        g=sc_[0]*(sc_[1]/sc_[0])**R.random(); obj(meshes[R.integers(len(meshes))],(x,y,h-sink*g+zoff),(R.normal()*tilt,R.normal()*tilt,R.random()*6.28),g)
    print('scatter',len(p)); return p
G=.0
bark=barkmat('bk',(.035,.025,.022),(.15,.105,.08),MOSS)
rocks=[build('r%d'%q,rock(q+3*s,6 if q<3 else 5),[rk]) for q in range(6)]
if s==2:
    lf=leafmat('l',(.05,.13,.02),(.16,.24,.03),(.34,.36,.06)); lp=leafmat('lp',(.38,.05,.16),(.80,.20,.36),(1.,.66,.74)); lo=leafmat('lo',(.42,.13,.02),(.85,.38,.06),(1.,.74,.28)); um=[build('u%d'%q,umbrella(q+1),[bark,[lf,lp,lf,lo][q]]) for q in range(4)]
    am=build('arch',arch(3,th=.19),[rk]); obj(am,(5,88,-7),(0,0,.12),(37,37,40)); obj(build('arch2',arch(8,th=.24),[rk]),(-48,235,-8),(0,0,-.35),56)
    isl=build('isl',island(4,7),[rk])
    for x,y,g,zz in((-26,300,26,88),(34,430,40,122),(-70,560,55,150)): obj(isl,(x,y,zz),(0,0,R.random()*6),g)
    scatter(um,2600,(-190,190,-20,420),(2.2,4.6),lambda p,z,l:(z>3)&(l<1.1),dens=(.012,-.05,3),maxn=700)
    scatter(um,60,(-30,35,20,80),(1.4,2.2),lambda p,z,l:(z>1.2)&(l<.8),maxn=20)
    bu=[build('b%d'%q,umbrella(q+20,5,130),[bark,[lf,lf,lp][q]]) for q in range(3)]
    for x,y,g,t_ in((-9.5,4,3.4,1),(10.5,16,3.9,3),(-15,30,4.6,0),(9,-14,1.5,None),(-6.5,-9,1.1,None),(17,40,4.4,1)):
        obj(rocks[int(abs(x))%6],(x,y,-.25*g),(0,0,x),(g,g*.9,g*.95))
        if t_ is not None: obj(um[t_],(x,y,g*.42),(0,0,x),g*.27); [obj(bu[int(q_%3)],(x+g*.5*math.cos(q_),y+g*.5*math.sin(q_),g*.32-.9),(0,0,q_),g*.17) for q_ in (0.,1.3,2.6,4.,5.2)]
    scatter(bu,9000,(-160,160,-50,300),(.5,1.5),lambda p,z,l:(z>1.4)&(l<1.6),sink=2.6,dens=(.03,-.10,9),maxn=2600)
    scatter(rocks,2500,(-120,120,-60,260),(.6,5),lambda p,z,l:(z>-3)&(z<4),sink=.3,tilt=1,maxn=700)
    import mathutils as mu
    dg=None
if s==3:
    bu=[build('b%d'%q,umbrella(q+20,5,130),[bark,leafmat('lb%d'%q,*[((.30,.03,.12),(.70,.10,.26),(1.,.50,.55)),((.02,.18,.17),(.06,.42,.36),(.50,.90,.72)),((.42,.16,.02),(.85,.42,.05),(1.,.80,.32))][q])]) for q in range(3)]
    scatter(bu,26000,(-420,420,-640,260),(.7,2.6),lambda p,z,l:(z>-55)&(l<1.2),sink=1.7,dens=(.022,.10,7),maxn=2600)
    scatter(rocks,26000,(-420,420,-660,300),(.5,7),lambda p,z,l:(z>-60),sink=.3,tilt=1,dens=(.02,-.02,3),maxn=5200)
    cr=[build('c%d'%q,crystal(q+1,13),[crysmat('cm%d'%q,[(.05,.9,.8),(.1,.6,1.)][q%2],1.6)],False) for q in range(4)]
    scatter(cr,5000,(-190,190,-200,190),(3,17),lambda p,z,l:(z>-63)&(z<-22)&(l<1.6),sink=.1,dens=(.025,-.06,5),maxn=520)
if s in(4,6):
    ni=s==6; gc=(.0,.95,.72)
    lf=leafmat('l',(.02,.07,.03) if ni else (.05,.15,.02),(.03,.12,.10) if ni else (.19,.31,.04),(.05,.25,.2) if ni else (.42,.46,.07),glow=gc if ni else None,gs=.03)
    fm=leafmat('f',(.02,.09,.05) if ni else (.05,.18,.02),(.02,.12,.12) if ni else (.18,.34,.03),(.05,.4,.35) if ni else (.46,.54,.08),glow=gc if ni else None,gs=.12)
    bm=leafmat('b',(.02,.08,.09) if ni else (.015,.10,.06),(.06,.05,.16) if ni else (.05,.20,.10),(.3,.1,.5) if ni else (.42,.32,.06),glow=(.45,.12,1.) if ni else None,gs=.28,rough=.28)
    gm=leafmat('g',(.02,.07,.05) if ni else (.08,.17,.02),(.02,.10,.08) if ni else (.24,.32,.05),(.05,.3,.22) if ni else (.48,.50,.12),glow=(.0,.8,.6) if ni else None,gs=.03)
    cm=capmat('cap',(.03,.06,.10) if ni else (.16,.02,.03),(.05,.10,.16) if ni else (.62,.08,.05),(.1,.75,.7) if ni else (1.,.58,.16),glow=(.05,.85,.80) if ni else None,gs=.42)
    gl=gillmat('gill',(.0,.03,.10) if ni else (.55,.16,.03),(.05,.95,.80) if ni else (1.,.62,.16),(.34 if ni else .20))
    th=gillmat('thr',(.1,.6,.9) if ni else (.4,.5,.2),(.2,1.,.9) if ni else (.6,.8,.3),(2.2 if ni else .4))
    if ni: # à noite metade dos cogumelos é violeta
        cm2=capmat('cap2',(.05,.03,.12),(.10,.05,.20),(.75,.25,.95),glow=(.60,.16,1.),gs=.42); gl2=gillmat('gill2',(.04,.01,.14),(.72,.24,1.),.38); th2=gl2
    else: cm2=capmat('cap2',(.07,.03,.20),(.26,.10,.58),(.35,.85,.95)); gl2=gillmat('gill2',(.30,.08,.42),(.85,.38,.92),.20)
    shc=[build('s%d'%q,shroom(q+2,[.34,.22,.48,.28][q],[6.,4.4,5.2,7.][q],[2.7,2.4,2.0,3.1][q]),[bark,[cm,cm2,cm,cm][q] if not ni else [cm,cm2,cm2,cm][q],[gl,gl2,gl,gl][q] if not ni else [gl,gl2,gl2,gl][q]]) for q in range(4)]
    um=[build('u%d'%q,umbrella(q+1),[bark,lf]) for q in range(3)]; bu=[build('bu%d'%q,umbrella(q+20,5,130),[bark,lf]) for q in range(2)]
    fe=[build('fe%d'%q,fern(q+1),[fm]) for q in range(4)]; br=[build('br%d'%q,broad(q+1,wd=[.22,.13,.3][q]),[bm]) for q in range(3)]; gs=[build('gr%d'%q,grass(q+1),[gm]) for q in range(4)]
    bl=[build('bl%d'%q,bulbs(q+1),[bark,gillmat('bg%d'%q,*([((.1,.3,1.),(.25,.7,1.)),((.6,.1,1.),(1.,.35,.9)),((0,.7,.5),(.1,1.,.7))][q]),(2.6 if ni else .55))]) for q in range(3)]
    land=lambda p,z,l:(z>-.25)
    if not ni:
        for x,y,g,k in((-4.3,1.5,1.0,0),(4.6,3.2,.82,1),(-7.5,13,1.75,3),(6.4,14.5,1.45,2),(-4.5,30,1.9,0),(-15,34,2.6,1),(13,33,2.7,3),(-2.6,-4.5,.42,1),(3.3,-3.2,.36,2)): obj(shc[k],(x,y,h1(s,x,y)-.1),(0,0,x*3),g)
        for x,y,g,k in((-14.5,5,2.3,0),(17,9,2.4,1),(-25,22,3.6,2),(28,28,3.6,0),(-30,48,4.4,1),(36,56,4.6,2)): obj(um[k],(x,y,h1(s,x,y)-.3),(0,0,x),g)
        for a,b,g,q in(((-9,4,10),(10,8,11),1.6,1),((-8,6,12),(9,2,9.),1.0,2),((-12,17,16),(15,20,17),3,3),((-6,13,10.5),(8,15,10),1.6,4)): obj(build('v%d'%q,vine(a,b,g,q),[bark,lf]))
        obj(build('arch',arch(5,th=.22),[rk]),(5,96,-5),(0,0,.1),34)
        isl=build('isl',island(4,7),[rk]);obj(isl,(-20,120,64),(0,0,1),17);obj(isl,(34,170,82),(0,0,3),20)
    else:
        for x,y,g,k in((-2.6,3.5,.9,0),(10.6,1.5,.95,1),(-4.5,14,1.55,3),(12.5,13,1.5,2),(6.,31,2.1,0),(-9,27,2.3,1),(17,27,2.4,3),(2.6,-3.,.28,1),(8.6,-4.2,.34,2),(9.2,5.5,.4,0)): obj(shc[k],(x,y,h1(s,x,y)-.1),(0,0,x*3),g)
        for x,y,g,k in((-12.5,6,2.4,0),(22,8,2.5,1),(-23,24,3.6,2),(32,24,3.6,0)): obj(um[k],(x,y,h1(s,x,y)-.3),(0,0,x),g)
        for a,b,g,q in(((-7,6,10),(15,8,10.5),2.,1),((-12,20,15),(19,19,15),3,3)): obj(build('v%d'%q,vine(a,b,g,q),[bark,lf]))
    far=lambda p,z,l:(np.hypot(p[:,0],p[:,1]+4)>26)&(np.abs(p[:,0]-(4.5 if ni else 2.5))>9+.10*np.maximum(p[:,1],0))
    scatter(shc,900,(-70,70,20,150),(1.4,3.4),far,maxn=70); scatter(um,1500,(-90,90,20,170),(2.4,4.6),lambda p,z,l:np.abs(p[:,0]-(4.5 if ni else 2.5))>19+.12*np.maximum(p[:,1],0),maxn=110)
    scatter(bu,3000,(-60,60,0,130),(.6,1.6),lambda p,z,l:(np.abs(p[:,0]-(4 if ni else 0))>7),sink=2.4,maxn=420)
    scatter(gs,14000,(-22,24,-16,34),(.7,1.5),lambda p,z,l:land(p,z,l)&(l<1.6),maxn=4200); scatter(fe,3600,(-20,22,-15,36),(.5,1.5),land,avoid=.85,dens=(.16,-.16,4),maxn=1300)
    scatter(br,3000,(-18,20,-15,30),(.4,1.25),land,avoid=.95,dens=(.2,-.06,8),maxn=700); scatter(bl,2200,(-16,18,-14,30),(.4,1.0),land,avoid=.9,dens=(.22,.0,2),maxn=300 if ni else 240)
    scatter(rocks,1200,(-25,26,-15,45),(.15,1.3),lambda p,z,l:R.random(len(z))<.5,sink=.35,tilt=1,avoid=1.2,maxn=260)
if s==5:
    lf=leafmat('l',(.03,.10,.09),(.10,.20,.15),(.46,.24,.26)); fm=leafmat('f',(.04,.13,.07),(.10,.24,.13),(.42,.34,.18)); gm=leafmat('g',(.06,.12,.06),(.18,.20,.08),(.50,.34,.22)); bm=leafmat('b',(.06,.04,.10),(.18,.05,.15),(.5,.2,.3),rough=.28)
    cr=[build('c%d'%q,crystal(q+1,[13,9,15,7,11,12][q],[.55,.4,.7,.3,.5,.6][q]),[crysmat('cm%d'%q,[(.95,.45,.8),(.45,.6,1.),(.75,.4,1.),(.35,.85,1.),(1.,.6,.6),(.6,.45,1.)][q],.55)],False) for q in range(6)]
    for x,y,g,k,tx in((-5.4,-1.2,1.35,1,-.12),(7.2,2.0,1.45,3,.10),(-7.4,8,2.7,0,-.1),(10.6,11,2.9,2,.12),(-6.5,21,2.9,4,-.08),(14.5,25,4.6,5,.1),(-14,36,5.6,3,-.1),(5.4,-3.4,.55,4,.15),(-3.9,-6.2,.5,5,-.2),(8.6,19,1.7,0,.0),(-4.6,3.4,.7,3,.0)): obj(cr[k],(x,y,h1(s,x,y)-.15),(0,tx,x*2),g)
    um=[build('u%d'%q,umbrella(q+1),[bark,lf]) for q in range(3)]
    for x,y,g,k in((-12,3,2.2,0),(14,6,2.4,1),(-18,20,3.2,2),(21,20,3.3,0)): obj(um[k],(x,y,h1(s,x,y)-.3),(0,0,x),g)
    for a,b,g,q in(((-12,3,9.6),(14,6,10.4),2.2,1),): obj(build('v%d'%q,vine(a,b,g,q),[bark,lf]))
    fe=[build('fe%d'%q,fern(q+1),[fm]) for q in range(4)]; br=[build('br%d'%q,broad(q+1,wd=[.22,.13,.3][q]),[bm]) for q in range(3)]; gs=[build('gr%d'%q,grass(q+1),[gm]) for q in range(4)]
    land=lambda p,z,l:(z>-.2)
    bl=[build('bl%d'%q,bulbs(q+1),[bark,gillmat('bg%d'%q,*([((.9,.3,.6),(1.,.6,.8)),((.4,.4,1.),(.6,.8,1.))][q]),3.)]) for q in range(2)]
    scatter(cr,900,(-26,28,-9,70),(.2,1.1),lambda p,z,l:land(p,z,l)&(np.abs(p[:,0]-.8)>3.4),sink=.05,tilt=.2,avoid=2.6,dens=(.13,.04,6),maxn=230); scatter(gs,12000,(-20,22,-18,40),(.7,1.4),lambda p,z,l:land(p,z,l)&(l<1.8),maxn=3000)
    scatter(fe,3000,(-18,20,-17,36),(.5,1.3),land,avoid=.9,dens=(.16,.02,4),maxn=460); scatter(br,2200,(-18,20,-17,30),(.4,1.1),land,avoid=1.,dens=(.2,.05,8),maxn=280); scatter(bl,1000,(-14,16,-16,30),(.4,1.),land,avoid=.9,dens=(.2,.08,2),maxn=110)
    scatter(rocks,2600,(-16,18,-18,50),(.12,1.1),lambda p,z,l:(z>-.9),sink=.3,tilt=1,avoid=.8,maxn=700); scatter(um,900,(-80,80,34,170),(2.4,4.4),lambda p,z,l:land(p,z,l)&(np.abs(p[:,0]-3)>12+.12*p[:,1]),maxn=70)
if s==7:
    lf=leafmat('l',(.08,.16,.03),(.26,.25,.04),(.50,.36,.09)); lp=leafmat('lp',(.36,.05,.18),(.78,.18,.38),(1.,.62,.70)); um=[build('u%d'%q,umbrella(q+1),[bark,[lf,lp,lf][q]]) for q in range(3)]; bu=[build('bu%d'%q,umbrella(q+20,5,130),[bark,[lf,lf,lp][q]]) for q in range(3)]
    isl=[island(q,7) for q in(4,9,15)]; im=[build('i%d'%q,x,[rk]) for q,x in enumerate(isl)]
    I=[(-26,-62,74,22,0),(48,20,112,34,1),(-62,92,126,40,2),(16,190,100,46,0),(88,250,178,60,1),(-120,310,172,66,1),(34,430,205,70,2),(30,-105,70,7,2),(-6,-20,117,6,1),(74,-28,86,9,0),(-150,560,230,95,0),(150,640,240,100,2)]
    for x,y,z,g,k in I:
        a=R.random()*6.28; obj(im[k],(x,y,z),(0,0,a),g); v=np.concatenate(isl[k].v); r=np.hypot(v[:,0],v[:,1]); top=np.where((v[:,2]>.05)&(r<.85))[0]
        def pl(ms,n,g0,g1,sink=0):
            for q in R.choice(top,min(n,len(top)),replace=False): p=v[q]*g; ca,sa=math.cos(a),math.sin(a); obj(ms[R.integers(len(ms))],(x+p[0]*ca-p[1]*sa,y+p[0]*sa+p[1]*ca,z+p[2]-.2-sink),(0,0,R.random()*6),g0*(g1/g0)**R.random())
        pl(um,int(3+g*.35),.8 if g<12 else 1.6,1.3 if g<12 else 3.2); pl(bu,int(8+g*1.6),.4,1.3,1.2)
    scatter(um,9000,(-420,420,-160,900),(2.5,5),lambda p,z,l:(z>-4)&(l<.7),dens=(.008,-.02,3),maxn=1900); scatter(bu,16000,(-250,250,-180,420),(.8,2.4),lambda p,z,l:(z>-4)&(l<.9),sink=2,dens=(.014,-.06,5),maxn=2600)
    scatter(rocks,6000,(-250,250,-180,420),(1,8),lambda p,z,l:z>-8,sink=.3,tilt=1,dens=(.02,.05,5),maxn=700)
if s==8:
    ps=[((.45,.05,.10),(.85,.12,.22),(1.,.62,.55)),((.55,.20,.02),(.95,.42,.06),(1.,.85,.40)),((.30,.05,.42),(.58,.16,.75),(.95,.65,1.)),((.02,.30,.34),(.06,.62,.60),(.65,1.,.90)),((.55,.08,.32),(.95,.25,.58),(1.,.75,.88)),((.45,.40,.06),(.85,.78,.18),(1.,.98,.65))]
    cm=[leafmat('co%d'%q,*c,trans=.18,glow=c[1],gs=.16,rough=.55) for q,c in enumerate(ps)]; an=[leafmat('an%d'%q,c[0],c[1],c[2],trans=.35,glow=c[2],gs=.9,rough=.4) for q,c in enumerate(ps[2:5])]; kl=leafmat('kl',(.05,.13,.03),(.16,.26,.04),(.42,.42,.08))
    A1=[build('ca%d'%q,coral(q+1),[cm[q]]) for q in range(6)]; A2=[build('cb%d'%q,coral(q+30,True,8,.40,.05,.42),[cm[(q*2+2)%6]]) for q in range(4)]; A3=[build('cc%d'%q,sponge(q+1),[cm[(q+3)%6]]) for q in range(4)]; A4=[build('cd%d'%q,brain(q+1),[cm[(q*2+1)%6]]) for q in range(4)]; A5=[build('ce%d'%q,anemone(q+1),[an[q]]) for q in range(3)]
    A6=[build('cf%d'%q,shroom(q+40,.16,1.1,1.05),[bark,cm[[1,3,4][q]],cm[[1,3,4][q]]]) for q in range(3)]; kp=[build('kp%d'%q,kelp(q+1),[kl]) for q in range(3)]
    for ms,x,y,g,rz in((A6[0],-4.6,-3,1.25,0),(A2[0],4.7,-3.5,1.5,.3),(A6[1],6.2,3.5,1.7,1),(A1[0],-5.6,2.5,1.9,2),(A2[1],-3.6,7,1.7,-.3),(A3[0],3.4,1.5,1.2,0),(A1[2],7.5,9,2.6,1),(A6[2],-7,11,2.4,2),(A2[2],5,14,2.6,.2),(A4[0],-2.9,-7.5,.7,1),(A5[0],2.9,-6.8,.9,0),(A5[1],-2.5,-1.4,.85,0),(A3[2],-3.9,-9.5,.8,1),(A1[4],3.6,-9.6,.8,0)): obj(ms,(x,y,h1(s,x,y)-.12),(0,0,rz),g)
    ld=lambda p,z,l:(l<2.2)
    for ms,n,a,mx_ in((A1,2600,(.5,1.7),520),(A2,1500,(.5,1.5),240),(A3,1500,(.5,1.4),220),(A4,1500,(.18,.85),260),(A5,1500,(.35,.9),240),(A6,900,(.4,1.3),130)): scatter(ms,n,(-34,36,-15,62),a,ld,avoid=1.7,tilt=.18,maxn=mx_)
    scatter(kp,420,(-40,42,4,75),(.8,1.7),lambda p,z,l:np.abs(p[:,0]-1.5)>6.5,maxn=70); scatter(rocks,1500,(-20,22,-16,40),(.1,.8),sink=.3,tilt=1,avoid=1.2,maxn=300)
if s==9:
    scatter(rocks,9000,(-130,150,-90,420),(.4,5.5),lambda p,z,l:(z>-3.6),sink=.3,tilt=1,dens=(.05,-.12,3),maxn=3200)
    cr=[build('c%d'%q,crystal(q+1,13,.6),[crysmat('cm%d'%q,[(.10,.65,1.),(.30,.35,1.),(.55,.25,1.)][q],.7)],False) for q in range(3)]
    for x,y,g,k in((-28,-40,1.5,0),(23,-14,1.3,1),(-15,8,2.0,2),(41,34,2.6,0),(-3,58,3.2,1),(48,92,4.2,2)): obj(cr[k],(x,y,h1(s,x,y)-.3),(0,0,x),g)
    scatter(cr,2600,(-150,170,-60,420),(1.,5.5),lambda p,z,l:(z>-1)&(l<1.3),sink=.1,tilt=.2,dens=(.03,.12,5),maxn=190)
if s==10:
    gn_=leafmat('st',(.04,.16,.05),(.14,.34,.07),(.40,.52,.14)); gm=leafmat('g',(.05,.17,.05),(.18,.36,.07),(.46,.56,.16)); fm=leafmat('f',(.03,.17,.08),(.10,.36,.14),(.36,.62,.22))
    pc=[((.35,.0,.14),(.85,.03,.36),(1.,.45,.62)),((.60,.10,.0),(1.,.28,.05),(1.,.72,.25)),((.12,.04,.45),(.32,.14,.90),(.72,.62,1.)),((.0,.20,.45),(.04,.50,.88),(.55,.92,1.)),((.65,.30,.0),(1.,.66,.04),(1.,.95,.45)),((.60,.12,.24),(1.,.42,.50),(1.,.86,.82))]
    pm=[leafmat('p%d'%q,*c,trans=.5,rough=.4) for q,c in enumerate(pc)]; ce_=gillmat('ce',(.6,.22,.02),(1.,.85,.25),.5)
    FL=[build('F%d'%q,flower(q+1,[9,7,12,8,14,6][q],[4.4,3.6,5.0,4.0,3.2,4.6][q],[1.6,1.35,1.5,1.7,1.25,1.8][q],[.45,.8,.35,.6,.25,.95][q]),[gn_,pm[q],ce_]) for q in range(6)]
    CA=[build('C%d'%q,carpet(q+1),[gn_,pm[q]]) for q in range(6)]; gs=[build('gr%d'%q,grass(q+1),[gm]) for q in range(4)]; fe=[build('fe%d'%q,fern(q+1),[fm]) for q in range(4)]; um=[build('u%d'%q,umbrella(q+1),[bark,leafmat('ul%d'%q,*[((.30,.05,.16),(.75,.22,.42),(1.,.70,.78)),((.04,.16,.05),(.16,.34,.07),(.45,.52,.15)),((.40,.14,.02),(.85,.42,.08),(1.,.78,.32))][q])]) for q in range(3)]
    for k,x,y,g in((0,-2.7,-9.5,.80),(3,3.4,-8.2,.85),(1,-4.6,-4,1.15),(4,4.9,-2.5,1.2),(2,-3.2,2.5,1.15),(5,6.5,5,1.45),(0,-7.2,6,1.7),(3,-4.4,13,1.7),(1,3.8,12,1.4),(2,11.5,13,2.0),(5,-12,17,2.3),(4,1.2,-12.5,.42),(5,-1.9,-13.2,.45)): obj(FL[k],(x,y,h1(s,x,y)-.1),(0,0,x*2),g)
    dry=lambda p,z,l:(z>-.75)&(l<1.4)
    scatter(FL,2600,(-60,70,12,170),(.9,2.7),lambda p,z,l:dry(p,z,l)&((np.abs(p[:,0]-2)>3+.05*p[:,1])),maxn=520,tilt=.10); scatter(FL,1300,(-16,18,-14,22),(.25,.6),dry,avoid=1.1,maxn=210)
    # tapetes de flores em manchas de cor
    n=15000; p=np.c_[R.uniform(-60,70,n),R.uniform(-18,130,n)]; near_=R.random(n)<np.clip(24/(np.abs(p[:,0])+np.abs(p[:,1])+8),0,1); z=hz(p); ok=near_&(z>-.7)&vis(np.c_[p,z]); p,z=p[ok],z[ok]; c=noise(np.c_[p,0*z],.075,3,0,4); ki=np.clip(((c+.42)/.84*6+R.normal(size=len(c))*.35),0,5.99).astype(int)
    for (x,y),h,k in list(zip(p,z,ki))[:4200]: obj(CA[k],(x,y,h),(0,0,R.random()*6.28),.8+.6*R.random()+.010*max(y,0))
    print('tapete',len(p)); scatter(gs,9000,(-24,26,-18,36),(.6,1.2),dry,maxn=2600); scatter(fe,1500,(-20,22,-16,34),(.5,1.2),dry,avoid=.9,dens=(.16,-.02,4),maxn=300)
    scatter(um,1500,(-150,160,40,330),(2.6,5.5),lambda p,z,l:dry(p,z,l)&(np.abs(p[:,0]-5)>14+.10*p[:,1]),maxn=190); scatter(rocks,1500,(-40,46,-16,90),(.15,1.4),lambda p,z,l:(z<.6)&(z>-1.6),sink=.35,tilt=1,avoid=1.,maxn=260)
# light
w=bpy.data.worlds.new('w');sc.world=w;w.use_nodes=True;t=w.node_tree;e=equi(s);im=bpy.data.images.new('e',e.shape[1],e.shape[0],float_buffer=True,alpha=False);im.colorspace_settings.name='Linear Rec.709';im.pixels.foreach_set(e.ravel());im.update()
en=t.nodes.new('ShaderNodeTexEnvironment');en.image=im;bg=next(n for n in t.nodes if n.type=='BACKGROUND');t.links.new(en.outputs[0],bg.inputs[0]);bg.inputs[1].default_value={2:1.0,3:1.0,4:2.6,5:1.7,6:3.6,7:1.7,8:1.7,9:1.3,10:1.75}[s]
l=bpy.data.lights.new('s','SUN');cc=SU[3:6]/SU[3:6].max();l.color=cc.tolist();l.energy={2:13,3:12,4:20,5:9,6:1.1,7:13,8:9,9:9,10:13}[s];l.angle=.02;o=bpy.data.objects.new('s',l);o.rotation_euler=mathutils.Vector(SU[:3].tolist()).to_track_quat('Z','Y').to_euler();col.objects.link(o)
cd=bpy.data.cameras.new('c');co=bpy.data.objects.new('c',cd);col.objects.link(co);sc.camera=co;cd.sensor_fit='VERTICAL';cd.angle_y=math.radians(FOV[s]);cd.clip_start=.05;cd.clip_end=20000
sc.render.engine='CYCLES';y=sc.cycles;y.samples=SPP;y.use_adaptive_sampling=True;y.adaptive_threshold=.08;y.use_denoising=True;y.denoiser='OPENIMAGEDENOISE';y.denoising_prefilter='FAST';y.max_bounces=4;y.diffuse_bounces=2;y.glossy_bounces=3;y.transmission_bounces=5;y.transparent_max_bounces=6;y.caustics_reflective=False;y.caustics_refractive=False;y.sample_clamp_indirect=4;y.sample_clamp_direct=20;y.seed=1
sc.render.film_transparent=True;sc.render.resolution_x=W;sc.render.resolution_y=H;sc.render.use_persistent_data=True;vl=sc.view_layers[0];vl.use_pass_z=True
f=sc.render.image_settings;f.media_type='MULTI_LAYER_IMAGE';f.file_format='OPEN_EXR_MULTILAYER';f.color_depth='32';f.exr_codec='NONE' if 'NONE' in [q.identifier for q in f.bl_rna.properties['exr_codec'].enum_items] else 'ZIP'
print('BUILD',time.time()-T0,len(bpy.data.objects),flush=True)
for fr in frames:
    fn=f'{out}/k{s}_{fr:04d}.npz'
    if os.path.exists(fn): continue
    t1=time.time();c=cam(s,min(fr/FPS,DUR[s]+.3));c[12:]*=1.04;cd.angle_y=2*math.atan(float(c[12]));Mx=mathutils.Matrix([[c[3],c[6],-c[9],c[0]],[c[4],c[7],-c[10],c[1]],[c[5],c[8],-c[11],c[2]],[0,0,0,1]]);co.matrix_world=Mx
    ex=os.path.abspath(f'{out}/k{s}.exr');sc.render.filepath=ex;bpy.ops.render.render(write_still=True)
    with OpenEXR.File(ex) as F_: ch={k:v.pixels for p_ in F_.parts for k,v in p_.channels.items()}
    ck=[k for k in ch if 'Combined' in k][0];zk=[k for k in ch if 'Depth' in k or k.endswith('.Z')]
    if fr==frames[0]: print({k:v.shape for k,v in ch.items()})
    zz=ch[zk[0]];zz=zz[...,0] if zz.ndim==3 else zz
    np.savez(fn[:-4]+'.tmp.npz',c=ch[ck].astype(np.float16),z=np.minimum(zz,1e9).astype(np.float32),cam=c,wat=WAT);os.rename(fn[:-4]+'.tmp.npz',fn);print('KEY',s,fr,time.time()-t1,flush=True)
