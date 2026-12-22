# O que cresce e o que está pousado em cada cena (executado dentro de real.py)
def pedras(l=1): return A('namaqualand_boulder_03',lod=l+1)+A('namaqualand_boulder_06',lod=l+1)+A('namaqualand_boulder_02',lod=l+1)+A('boulder_01',lod=l+1)
def musgo(): return A('rock_moss_set_01')+A('rock_moss_set_02')
def mato(cor=None,f=.6,sd=0,emi=None,n=95,tam=1.7):
    g=A('grass_medium_01','_tall_|_medium_|_large_|_mix','1' and 1,cor,f,emi); g+=A('grass_medium_02','_a|_b|_c',None,cor,f,emi); return [tapete(g,n,tam,.8,1.6,sd+q) for q in range(4)]
if s in(2,7):
    jac=A('jacaranda_tree','jacaranda_tree_LOD1'); roxa=[tinge(j.copy(),(.42,.16,.50),.85) for j in jac[:1]]; verde=jac[1:2] or jac[:1]
    arv=A('island_tree_01','tree_01_LOD1')[:1]+A('tree_small_02','small_02_LOD1')[:1]
    arb=A('searsia_lucida',lod=1)+A('shrub_04',lod=1); pe=pedras()
if s==2:
    ark=foto('ark','aerial_rocks_02','cliff_side',7,11,topo='leafy_grass',et=3,molh=0)
    obj(build('arch',arch(3,th=.19),[ark]),(5,88,-7),(0,0,.12),(37,37,40)); obj(build('arch2',arch(8,th=.24),[ark]),(-48,235,-8),(0,0,-.35),56)
    mt=A('mountainside',lod=1)+A('rock_face_01')
    for x,y,g,rz in((-60,60,3.4,1.2),(64,95,4.2,-1.3),(-58,130,4.2,1.1),(60,170,4.6,-1.4),(72,40,3.8,-1.5)): poe(mt[int(abs(x))%len(mt)],x,y,g,rz,-6)
    planta(roxa,900,(-190,190,-20,420),(.7,1.2),lambda p,z,l:(z>3)&(l<.9),maxn=190); planta(verde,1500,(-190,190,-20,420),(.5,.95),lambda p,z,l:(z>3)&(l<.9),maxn=190); planta(arv,4500,(-190,190,-20,420),(1.2,2.6),lambda p,z,l:(z>1.6)&(l<1.2),maxn=700)
    for x,y,g,k in((-9.5,4,2.6,0),(10.5,16,3.0,1),(-15,30,3.6,1),(17,40,3.4,0),(9,-14,1.3,None),(-6.5,-9,1.,None)): 
        obj(pe[int(abs(x))%4],(x,y,-.35*g),(0,0,x),(g*1.5,g*1.4,g)); 
        if k is not None: obj(arv[k],(x,y,g*.72),(0,0,x),g*.42); [obj(arb[int(q_*7)%len(arb)],(x+g*.8*math.cos(q_),y+g*.8*math.sin(q_),g*.45),(0,0,q_),g*.75) for q_ in(0.,1.3,2.6,4.,5.2)]
    planta(arb,16000,(-160,160,-50,300),(1.5,3.6),lambda p,z,l:(z>1.)&(l<1.8),maxn=3600); planta(pe,3500,(-120,120,-60,260),(.8,4.5),lambda p,z,l:(z>-2)&(z<4),sink=.25,tilt=.4,maxn=900)
if s==3:
    pe=pedras(); arb=A('searsia_lucida',lod=2,cor=(.42,.30,.12),f=.5); qv=A('quiver_tree_01',lod=2)+A('quiver_tree_02',lod=2)
    planta(pe,30000,(-420,420,-660,300),(.8,9),lambda p,z,l:(z>-60),sink=.2,tilt=.5,dens=(.02,-.04,3),maxn=6500); planta(arb,40000,(-420,420,-640,260),(2.,6.),lambda p,z,l:(z>-55)&(l<1.),dens=(.022,.02,7),maxn=4200); planta(qv,2500,(-420,420,-640,200),(3,6.5),lambda p,z,l:(z>-55)&(l<.8),dens=(.02,.02,9),maxn=240)
    mt=A('namaqualand_cliff_02',lod=1)
    planta(mt,900,(-330,330,-420,240),(1.5,4.5),lambda p,z,l:(l>.9)&(z>-50),sink=.6,tilt=.1,maxn=90)
if s in(4,6):
    ni=s==6; tn=lambda c:dict(cor=c,f=.8) if ni else {}
    arv=A('island_tree_01','tree_01_LOD1')[:1]+A('tree_small_02','small_02_LOD1')[:1]; jac=A('jacaranda_tree','jacaranda_tree_LOD1')[:1]; rj=[tinge(jac[0].copy(),(.50,.20,.58),.85,.25 if ni else None)]
    fe=A('fern_02',**(dict(cor=(.05,.62,.55),f=.75,emi=.5) if ni else {})); an=A('anthurium_botany_01',**(dict(cor=(.25,.14,.75),f=.7,emi=.45) if ni else {})); ca=A('calathea_orbifolia_01',**(dict(cor=(.05,.50,.65),f=.75,emi=.6) if ni else {})); pa=A('periwinkle_plant',lod=0,**(dict(cor=(.30,.30,1.),f=.5,emi=.5) if ni else {})); ce=A('celandine_01','_e_LOD0|_d_LOD0|_c_LOD0|_b_LOD0|_a_LOD0'); ne=A('shrub_02',lod=1); mu=musgo(); gr=mato(sd=s*10)
    tr=A('dead_tree_trunk_02',lod=1); st=A('tree_stump_01'); rc_=A('root_cluster_01')
    X=lambda x:x+(5 if ni else 0)
    for x,y,g,k in((-6.2,3.5,2.0,0),(7.2,7,2.5,1),(-9.5,14,3.1,1),(10.5,18,3.4,0),(-6.5,27,3.2,0),(13,33,3.8,1)): poe(arv[k],X(x),y,g,x,-.25)
    for x,y,g in((-15,10,1.0),(17,14,1.05),(-20,34,1.3),(22,44,1.4)): poe((rj if x<0 else jac)[0],X(x),y,g,x,-.4)
    for me,x,y,g,rz in((tr[0],-3.9,-3.,1.25,.7),(st[0],4.2,-1.,1.3,0),(mu[0],-3.1,-7.2,.55,1),(mu[3],3.5,-6.5,.6,2),(mu[1],5.4,3,1.1,.5),(mu[4],-5.,6,1.3,2)): poe(me,X(x),y,g,rz,-.18*g)
    land=lambda p,z,l:(z>-.25)&(l<2.); far=lambda p,z,l:(np.abs(p[:,0]-(6 if ni else 1.5))>8+.10*np.maximum(p[:,1],0))
    planta(arv,1600,(-80,85,14,170),(2.4,4.6),far,maxn=210); planta(jac,500,(-90,95,30,170),(.9,1.6),far,maxn=40); planta(rj,300,(-90,95,30,170),(.9,1.6),far,maxn=16); planta(ne,3500,(-50,55,0,100),(1.,2.2),lambda p,z,l:land(p,z,l)&(np.abs(p[:,0]-(5 if ni else .5))>4.5),maxn=600)
    planta(gr,26000,(-24,28,-17,48),(.75,1.35),land,maxn=5200,perto=16,normal=True); planta(fe,9000,(-22,26,-16,44),(1.1,2.6),land,avoid=.8,dens=(.16,-.14,4),maxn=2000); planta(an,3000,(-18,22,-15,32),(1.2,2.6),land,avoid=.9,dens=(.2,-.02,8),maxn=520); planta(ca,3000,(-18,22,-15,30),(1.4,3.),land,avoid=.9,dens=(.2,.02,3),maxn=460); planta(pa,9000,(-18,22,-15,30),(1.6,3.2),land,avoid=.6,dens=(.22,.02,2),maxn=1500); planta(ce,9000,(-18,22,-15,30),(1.4,2.6),land,dens=(.25,.0,5),maxn=1500); planta(mu,1400,(-25,30,-15,50),(.12,.8),sink=.2,tilt=.5,avoid=1.,maxn=300)
if s==5:
    arv=A('island_tree_01','tree_01_LOD1')[:1]+A('tree_small_02','small_02_LOD1')[:1]; jac=A('jacaranda_tree','jacaranda_tree_LOD1')[:1]; rj=[tinge(jac[0].copy(),(.60,.20,.42),.85)]
    gr=mato(sd=50); gd=mato((.62,.42,.20),.55,55); fe=A('fern_02'); ur=A('flower_ursinia',lod=0); pa=A('periwinkle_plant',lod=0); ne=A('shrub_02',lod=1)+A('searsia_lucida',lod=1); mu=musgo(); pe=pedras(0)
    for x,y,g,k in((-8.5,2,2.2,0),(11,6,2.6,1),(-11,17,3.3,1),(15.5,20,3.6,0)): poe(arv[k],x,y,g,x,-.25)
    for x,y,g in((-17,9,1.05),(23,30,1.4),(-24,38,1.4)): poe(rj[0],x,y,g,x,-.4)
    for me,x,y,g,rz in((mu[0],-3.4,-7.5,.6,1),(mu[2],4.6,-4.5,.9,2),(pe[0],-3.6,2.5,.8,.4),(pe[2],6.2,9,1.3,1),(mu[5],2.9,-9.6,.35,0),(pe[3],-2.3,-1.2,.45,2)): poe(me,x,y,g,rz,-.2*g)
    land=lambda p,z,l:(z>-.22)&(l<2.2)
    planta(arv,1500,(-90,95,30,190),(2.4,4.6),lambda p,z,l:land(p,z,l)&(np.abs(p[:,0]-4)>11+.14*p[:,1]),maxn=170); planta(rj,400,(-90,95,40,190),(1.,1.6),lambda p,z,l:land(p,z,l)&(np.abs(p[:,0]-4)>13+.14*p[:,1]),maxn=22)
    planta(gd,20000,(-24,27,-19,60),(.9,1.9),lambda p,z,l:land(p,z,l)&(z<1.2),maxn=3600,perto=16,normal=True); planta(gr,14000,(-24,27,-19,60),(.8,1.5),land,maxn=2600,perto=16,normal=True); planta(fe,4000,(-20,22,-17,40),(1.,2.2),land,avoid=.9,dens=(.16,.02,4),maxn=650); planta(ur,9000,(-18,20,-18,34),(1.8,3.6),land,dens=(.2,-.02,2),maxn=1800); planta(pa,7000,(-18,20,-18,34),(1.6,3.),land,dens=(.2,.02,9),maxn=1100); planta(ne,2500,(-45,50,0,90),(1.,2.4),lambda p,z,l:land(p,z,l)&(np.abs(p[:,0]-2)>6),maxn=420); planta(pe+mu,3000,(-16,19,-18,60),(.08,.7),lambda p,z,l:(z>-.9)&(z<.4),sink=.2,tilt=.5,avoid=.8,maxn=700)
if s==7:
    ark=foto('ark','aerial_grass_rock','cliff_side',11,17,topo='leafy_grass',et=3,ti=(1.0,.95,.9)); isl=[island(q,7) for q in(4,9,15)]; im=[build('i%d'%q,x,[ark]) for q,x in enumerate(isl)]
    I=[(-26,-62,74,22,0),(48,20,112,34,1),(-62,92,126,40,2),(16,190,100,46,0),(88,250,178,60,1),(-120,310,172,66,1),(34,430,205,70,2),(30,-105,70,7,2),(74,-28,86,9,0),(-150,560,230,95,0),(150,640,240,100,2)]
    ILHA=None
    for x,y,z,g,k in I:
        a=R.random()*6.28; iq=obj(im[k],(x,y,z),(0,0,a),g); ILHA=iq if x==-26 else ILHA; v=np.concatenate(isl[k].v); r=np.hypot(v[:,0],v[:,1]); top=np.where((v[:,2]>.05)&(r<.88))[0]
        def pl(ms,n,g0,g1,sink=0):
            for q in R.choice(top,min(int(n),len(top)),replace=False): p=v[q]*g; ca_,sa=math.cos(a),math.sin(a); obj(ms[R.integers(len(ms))],(x+p[0]*ca_-p[1]*sa,y+p[0]*sa+p[1]*ca_,z+p[2]-.15-sink),(0,0,R.random()*6.28),g0*(g1/g0)**R.random())
        b=g<12; pl(roxa+verde,2+g*.22,.22 if b else .5,.34 if b else 1.0); pl(arv,6+g*1.6,.6 if b else 1.3,1.1 if b else 2.8); pl(arb,60+g*9,1.,2.8)
    planta(verde,3000,(-420,420,-160,900),(.7,1.3),lambda p,z,l:(z>-4)&(l<.7),dens=(.008,-.02,3),maxn=420); planta(roxa,1200,(-420,420,-160,900),(.7,1.2),lambda p,z,l:(z>-4)&(l<.7),dens=(.008,-.02,3),maxn=130); planta(arv,14000,(-420,420,-160,900),(2.,4.5),lambda p,z,l:(z>-4)&(l<.8),dens=(.010,-.06,3),maxn=2600); planta(arb,16000,(-250,250,-180,420),(2.,4.5),lambda p,z,l:(z>-5)&(l<1.),dens=(.014,-.10,5),maxn=2600); planta(pe,6000,(-250,250,-180,420),(1.5,9),lambda p,z,l:z>-8,sink=.25,tilt=.4,dens=(.02,.05,5),maxn=800)
if s==8:
    pe=pedras(0); arb=A('searsia_lucida',lod=1)+A('shrub_04',lod=1); arv=A('island_tree_01','tree_01_LOD1')[:1]+A('tree_small_02','small_02_LOD1')[:1]; cr=A('coast_rocks_05',lod=2)
    planta(pe+cr,14000,(-60,90,-110,420),(1.,7.),lambda p,z,l:(z>-4)&(z<3.5),sink=.25,tilt=.5,maxn=2600); planta(arb,22000,(-170,200,-80,520),(1.5,4.),lambda p,z,l:(z>9)&(l<1.3),maxn=4200); planta(arv,3500,(-170,220,-60,560),(1.3,2.6),lambda p,z,l:(z>18)&(l<.7),maxn=420)
    ro=foto('ro','aerial_grass_rock','cliff_side',7,15,ti=(.80,.82,.84),sat=.62,topo='aerial_grass_rock',et=6,molh=1.5)
    TORRE=None
    for q,(x,y,r_,h_) in enumerate(((-34,150,10,42),(-62,240,15,66),(-9,98,5,19),(-125,420,24,98),(-30,330,13,52),(-150,250,11,34),(-52,170,6,22))):
        tm=torre(q+1,r_,h_+7,ro); tq=obj(tm,(x,y,-7),(0,0,0),1.); TORRE=tq if q==2 else TORRE; v=np.empty(len(tm.vertices)*3,np.float32); tm.vertices.foreach_get('co',v); v=v.reshape(-1,3); tp=v[v[:,2]>np.percentile(v[:,2],93)]
        for w_ in tp[R.integers(len(tp),size=int(10+r_*5))]: obj((arb if R.random()<.8 else arv)[R.integers(2)],(x+w_[0],y+w_[1],w_[2]-7.3),(0,0,R.random()*6.28),(1.3+R.random()*2) if R.random()<.8 else 1.4)
        for _ in range(9): a_=R.random()*6.28; g=r_*(.12+.25*R.random()); obj(pe[R.integers(4)],(x+math.cos(a_)*r_*1.35,y+math.sin(a_)*r_*1.35,-.4),(R.normal()*.4,R.normal()*.4,a_),g*.6)
if s==9:
    pe=pedras(0); q_=foto('rq','dark_rock_02','dark_rock_02',2.,2.,tp=(.6,.55,.55),ti=(.6,.55,.55),sat=.6)
    for m_ in pe: m_.materials.clear(); m_.materials.append(q_)
    planta(pe,16000,(-130,150,-90,420),(.6,6.5),lambda p,z,l:(z>-3.9),sink=.25,tilt=.6,dens=(.05,-.16,3),maxn=5200)
if s==10:
    gr=mato(sd=100,n=80); ur=A('flower_ursinia',lod=0); em=A('flower_empodium',lod=0); ce=A('celandine_01','_e_LOD0|_d_LOD0|_c_LOD0|_b_LOD0|_a_LOD0'); pa=A('periwinkle_plant',lod=0); da=A('dandelion_01',lod=0); he=A('flower_heliophila',lod=1); fe=A('fern_02')
    arv=A('island_tree_01','tree_01_LOD1')[:1]+A('tree_small_02','small_02_LOD1')[:1]; jac=A('jacaranda_tree','jacaranda_tree_LOD1')[:1]; rj=[tinge(jac[0].copy(),(.50,.18,.58),.85)]; mu=musgo(); pe=pedras(0)
    dry=lambda p,z,l:(z>-.80)&(l<1.4); FT=[tapete(ur,60,1.8,1.5,2.6,1),tapete(ur,60,1.8,1.5,2.6,2),tapete(pa,46,1.8,1.5,2.4,3),tapete(pa,46,1.8,1.5,2.4,4),tapete(em+ce,70,1.8,1.6,2.8,5),tapete(em+ce,70,1.8,1.6,2.8,6)]
    n=60000; p=np.c_[R.uniform(-60,70,n),R.uniform(-19,130,n)]; k=R.random(n)<np.clip(15/(np.hypot(p[:,0]-C1[0],p[:,1]-C1[1])+1),0,1)**1.5; z=hz(p); ok=k&(z>-.75)&vis(np.c_[p,z]); p,z=p[ok],z[ok]; c=noise(np.c_[p,0*z],.075,3,0,4); ki=(np.clip((c+.35)/.70*3+R.normal(size=len(c))*.5,0,2.99)).astype(int)
    for (x,y),h,q in list(zip(p,z,ki))[:6500]: obj(FT[2*q+R.integers(2)],(x,y,h-.02),(0,0,R.random()*6.28),.9+.5*R.random()+.010*max(y,0))
    print('flores',len(p)); planta(gr,22000,(-26,28,-19,60),(.6,1.15),dry,maxn=3600,perto=15,normal=True); planta(fe,1800,(-20,22,-16,34),(1.,2.),dry,avoid=.9,dens=(.16,.05,4),maxn=260)
    for x,y,g in((-10,9,1.0),(15,24,1.35)): poe(rj[0],x,y,g,x,-.4)
    for x,y,g,k in((9.5,8,2.6,1),(-15,24,3.4,0)): poe(arv[k],x,y,g,x,-.3)
    planta(arv,1800,(-150,160,36,330),(2.6,5.),lambda p,z,l:dry(p,z,l)&(np.abs(p[:,0]-5)>13+.10*p[:,1]),maxn=260); planta(rj,500,(-150,160,40,330),(1.1,1.8),lambda p,z,l:dry(p,z,l)&(np.abs(p[:,0]-5)>13+.10*p[:,1]),maxn=50); planta(mu+pe,1500,(-40,46,-16,90),(.15,1.3),lambda p,z,l:(z<.6)&(z>-1.6),sink=.2,tilt=.4,avoid=1.,maxn=280)
