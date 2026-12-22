import sys; sys.path.insert(0,'/tmp/claude-0/s/365565264877/scratchpad/luta')
from fx import *; from poses import G,HP
import subprocess
def cam(x,y,z): CAM.update(x=x,y=y,z=z)
def q(t,n=12): return math.floor(t*n+1e-6)/n
def kn(k,pos,t,**o): return boneco('k',pos,seq(k,t,G),onda=t*9,**o)
def he(k,pos,t,vira=True,**o): return boneco('h',pos,seq(k,t,HP),vira=vira,onda=t*9,**o)
def P1(k,vira=False): return [(0,k)]
def eco(F,L,dx,n=3,cor=RX2):
    for i in range(n,0,-1): cola(F,tinge(cv2.warpAffine(L,np.float32([[1,0,dx*i],[0,1,0]]),(W,H)),cor,.75),.34*(1-i/(n+1.5)))
def fundo_acao(F,t,ang=0,c0=(.16,.02,.08),c1=(.62,.10,.30),n=60):
    y=np.linspace(0,1,H,dtype=np.float32)[:,None,None]; F[:]=np.array(c0,np.float32)*(1-y)+np.array(c1,np.float32)*y; linhas_h(F,t,n,(1,.75,.9),.55,ang,3,26); linhas_h(F,t,n//2,PT,.6,ang,8,22)
def vinh(k,t0,t,d=.10): return t0<=t<t0+d
S=[]
def plano(d,ev=()): return lambda f: S.append((f,d,list(ev)))
FR=1/24
@plano(3.2,[(.0,'vento'),(1.25,'espada'),(1.5,'sting')])
def abre(t):
    d=q(t); cam(lerp(-40,40,ease(t/3.2)),-450,lerp(.96,1.06,ease(t/3.2))); F=fundo('campo'); sombra(F,-300); sombra(F,370)
    cola(F,sprite('h1_11',(370,0),660,vira=False)); cola(F,kn([(0,'cambaleia'),(1.1,'cambaleia'),(1.4,'aponta')],(-300,0),d)); petalas(F,t)
    if 1.35<t<1.75: s=(t-1.35)/.4; faisca(F,(255,-505),s,70,(1,.9,.7),2)
    return F
@plano(1.3,[(.05,'whoosh'),(.55,'brilho')])
def olhar(t):
    F=np.zeros((H,W,3),np.float32); fundo_acao(F,q(t),0); x=out(t/.22); cola(F,tela2('h2_14',540+(1-x)*900-t*22,1230,1620+t*60)); 
    return F
@plano(1.1,[(0,'corre'),(.0,'whoosh')])
def corrida(t):
    d=q(t); cam(t*1500,-430,1.55); F=fundo('campo',par=.8,blur=46); a=kn([(0,'corre'),(.17,'corre2'),(.34,'corre'),(.51,'corre2'),(.68,'corre'),(.85,'salto')],(t*1500+lerp(-420,90,out(t/.6)),-(30*abs(math.sin(d*18)))),d); eco(F,a,-46,3,(.3,.3,.5)); cola(F,a); linhas_h(F,t,40,BR,.7,0); fumaca(F,(t*1500-330,10),(t*3)%1,170,8,seed=int(t*3))
    return tremor(F,t,7)
@plano(3.3,[(.12,'corte'),(.72,'corte'),(1.32,'corte'),(1.92,'corte'),(2.5,'corte'),(.2,'passo'),(.8,'passo'),(1.4,'passo'),(2.0,'passo')])
def esquiva(t):
    d=q(t); i=min(int(t/.6),4); u=t-i*.6; ud=q(u); base=-i*70; cam(base+35+(75*out(u/.2) if i==4 else 0)+20*math.sin(t*3),-430,1.16+.1*math.exp(-u*7)); F=fundo('campo',par=.7,dx=i*50)
    ks=[('salto','corte',-120,60),('corte','giro',80,-70),('giro','estocada',-20,10),('salto','corte',-140,70),('corre','giro',100,-100)][i]
    rot=[14,-13,8,12,-20][i]; mv=[95,130,20,150,240][i]; w=out((u-.04)/.16); hx=base+lerp(170,250+mv*.9,w); r=rot*math.sin(math.pi*min(1,u/.5)); hy=-[0,90,560,0,60][i]*math.sin(math.pi*min(1,u/.55)**(.55 if i==2 else 1))
    sombra(F,base-230); sombra(F,hx); L=sprite('h1_11',(hx,hy),660,rot=r); eco(F,L,-34 if .04<u<.22 else 0,3); cola(F,L)
    K=boneco('k',(base-260+50*out(u/.2),0),seq([(0,ks[0]),(.09,ks[0]),(.2,ks[1])],ud,G),onda=t*9); cola(F,K); 
    arco(F,(base-120,-390),400,ks[2],ks[3],(u-.08)/.2,cor2=(1,.75,.45),ach=[1,.35,.2,1,.3][i],rot=[0,-8,0,0,12][i]); petalas(F,t,14,-500); fumaca(F,(hx+40,0),u/.5,110,7,seed=i)
    return tremor(F,t,8*math.exp(-u*8))
@plano(.75,[(0,'sting'),(.35,'punho')])
def olho(t):
    F=np.zeros((H,W,3),np.float32); fundo_acao(F,q(t),-14,(.02,.0,.05),(.25,.03,.5)); cola(F,tela2('h2_12',540,1120,2500+t*260)); 
    m=np.zeros((H,W),np.float32); y=np.arange(H); m[(y<560)|(y>1400)]=1; F*=1-m[...,None]*.96
    return F
@plano(1.5,[(.26,'SOCO'),(.3,'metal')])
def soco1(t):
    d=q(t); T0=.27; cam(lerp(40,-90,ease(t)),-400,1.75 if t<T0 else 1.75+.35*math.exp(-(t-T0)*5)); F=fundo('campo',par=.7); hx=lerp(420,205,out(t/.25))
    if t<T0: K=kn([(0,'corte')],(-120,0),d); Hh=he([(0,'soco_prep'),(.12,'soco_prep'),(.25,'soco_baixo')],(hx,0),d); cola(F,K); eco(F,Hh,60); cola(F,Hh); linhas_r(F,scr((0,-400)),t,40,700,BR,.5)
    else:
        u=t-T0; dv=max(0,u-.42); kx=-150-26*out(u/.2)-dv*2600; K=boneco('k',(kx,-dv*300),G['soco_barriga'],onda=t*6); cola(F,K); cola(F,he([(0,'soco_baixo')],(205-14*out(u/.2),0),d)); faisca(F,(-55,-330),u/.36,300); anel(F,(-55,-330),u/.4,620,ach=1); linhas_r(F,scr((-60,-330)),t,60,520,BR,.8*max(0,1-u*1.6))
        if u<FR*2: impacto(F,scr((-60,-330)),t)
        elif u<FR*4: impacto(F,scr((-60,-330)),t,True)
        if dv>0: linhas_h(F,t,40,BR,.8,6); fumaca(F,(-170,0),dv/.6,300,14,seed=5)
        F=tremor(F,t,44*math.exp(-u*5))
    return F
def muro(F,x,t,qb):
    r=np.random.RandomState(8); z=CAM['z']
    for j in range(13):
        for i in range(4):
            px,py=x+(i-1.5)*150+(j%2)*70,-60-j*118; bx=r.uniform(-900,-200)-200*i; by=r.uniform(-900,200); w=r.uniform(-9,9); cen=math.hypot(px-x,(py+430)*.9)<330
            u=qb if cen else max(0,qb-.1-.02*j)
            if not cen: bx*=.25; by=0; w*=.3
            if u>0: px+=bx*u; py+=by*u+900*u*u
            if py>30: continue
            c=scr((px,py)); a=w*u; e=np.array([(-72,-56),(72,-56),(72,56),(-72,56)])*z*(1-.0*u); R_=np.array([[math.cos(a),-math.sin(a)],[math.sin(a),math.cos(a)]]); k=(e@R_.T)+c; s=r.uniform(.8,1.1); poli(F,(e*1.06@R_.T)+c,PT); poli(F,k,(.44*s,.42*s,.47*s)); poli(F,[k[2],k[3],(k[3]*3+k[0])/4,(k[2]*3+k[1])/4],(.24*s,.22*s,.28*s)); poli(F,[k[0],k[1],(k[1]*6+k[2])/7,(k[0]*6+k[3])/7],(.62*s,.62*s,.68*s))
@plano(1.7,[(0,'voo'),(.52,'MURO')])
def parede(t):
    d=q(t); T0=.55; kx=700-1500*t if t<T0 else -125-900*out((t-T0)/.5)*.55; cam(kx*.55+(-60 if t<T0 else -60),-420,1.05); F=fundo('campo',par=.8,blur=40 if t<T0 else 0); u=max(0,t-T0)
    if t>=T0: cola(F,boneco('k',(kx,-420+500*max(0,u-.1)*1.),G['voa'],ar=True,onda=t*9))
    muro(F,-260,t,u); 
    if t<T0: K=boneco('k',(kx,-420),G['voa'],ar=True,onda=t*9); eco(F,K,60,4,(.3,.3,.5)); cola(F,K); linhas_h(F,t,60,BR,.85,0,0,14)
    else:
        faisca(F,(-200,-430),u/.25,430,(.85,.95,1)); fumaca(F,(-330,0),u/1.4,620,30,seed=2,sobe=.9); pedras(F,(-250,-430),u,22,1100,1700,70,3)
        if u<FR*2: impacto(F,scr((-200,-430)),t,True)
        F=tremor(F,t,42*math.exp(-u*3.5))
    return F
@plano(2.0,[(.0,'vento'),(.75,'escudo'),(.2,'passo'),(.55,'passo')])
def volta(t):
    d=q(t); cam(-20+30*t,-420,lerp(1.35,1.6,ease(t/2))); F=fundo('campo',par=.7,dx=-300); sombra(F,-40); fumaca(F,(-160,0),.25+t*.25,560,26,seed=2,sobe=.8)
    cola(F,kn([(0,'cambaleia'),(.7,'cambaleia'),(.9,'escudo')],(-160+120*ease(t/.8),0),d)); fumaca(F,(230,20),.3+t*.3,330,12,seed=9); petalas(F,t,14,300)
    if .85<t<1.2: faisca(F,(105,-330),(t-.85)/.35,90,(1,.9,.7),2)
    return tremor(F,t,2)
@plano(2.3,[(.0,'whoosh'),(.62,'ESCUDO'),(.7,'vidro')])
def quebra(t):
    d=q(t); T0=.63; cam(lerp(40,-10,ease(t)),-400,1.32); F=fundo('campo',par=.7,dx=-300); hx=lerp(900,265,out(t/.5,2)); sombra(F,-170); u=t-T0
    if u<0:
        K=kn([(0,'escudo'),(.3,'escudo')],(-190,0),d); H_=he([(0,'corre'),(.3,'soco_prep'),(.48,'soco_prep'),(.6,'soco')],(hx,0),d); cola(F,K); eco(F,H_,70 if t<.45 else 10,4); cola(F,H_); linhas_h(F,t,26,BR,.5)
    else:
        kp=dict(G['cambaleia'] if u>.9 else G['soco_cara']); cola(F,boneco('k',(-200-90*out(u/.7),0),kp,onda=t*8)); cola(F,he([(0,'soco')],(255,0),d))
        r=np.random.RandomState(6); sl=u*.25 if u<.7 else .175+(u-.7)*1.1
        for i in range(26):
            a=r.uniform(0,6.28); v=r.uniform(300,1900); R=r.uniform(20,78)*CAM['z']; c=scr((-10+math.cos(a)*v*sl*1.3,-420+math.sin(a)*v*sl+500*sl*sl)); w=r.uniform(0,6)+r.uniform(-9,9)*sl; k=[c+R*r.uniform(.5,1.15)*np.array([math.cos(w+j*1.57+r.uniform(-.3,.3)),math.sin(w+j*1.57)*abs(math.cos(w*.5+i))+.1]) for j in range(4)]; poli(F,[c+(p-c)*1.14 for p in k],PT); poli(F,k,(.62,.60,.58)); poli(F,[k[0],k[1],c],(.93,.92,.90))
        faisca(F,(0,-420),u/.4,330,(1,.8,.9)); anel(F,(0,-420),u/.5,700,ach=1); linhas_r(F,scr((0,-420)),t,60,560,BR,.8*max(0,1-u))
        if u<FR*2: impacto(F,scr((0,-420)),t)
        elif u<FR*3: impacto(F,scr((0,-420)),t,True)
        F=tremor(F,t,40*math.exp(-u*5))
    return F
GOL=[('soco_baixo','soco_barriga',(-40,-340)),('chute','soco_barriga',(-60,-330)),('soco','soco_cara',(-30,-520)),('joelhada','soco_barriga',(-10,-300)),('chute_alto','soco_cara',(-60,-540)),('soco_baixo','soco_barriga',(-40,-340)),('chute','soco_cara',(-60,-360)),('soco','soco_cara',(-30,-520))]
CT=[0,.36,.68,.97,1.23,1.47,1.69,1.89,2.08]
@plano(3.5,[(c+.09,'soco%d'%(i%3)) for i,c in enumerate(CT[:-1])]+[(2.42,'SOCO'),(2.45,'voo')])
def combo(t):
    d=q(t,24)
    if t<CT[-1]:
        i=max(j for j,c in enumerate(CT[:-1]) if t>=c); u=t-CT[i]; b=-i*95; hp,kp,pt_=GOL[i]; L_=CT[i+1]-CT[i]; cam(b-10,-400-(80 if i%3==1 else 0),1.24+.09*(i%3)+.25*math.exp(-u*9)); F=fundo('campo',par=.9,blur=26)
        if i%4==3: fundo_acao(F,t,-10)
        w=out(u/.09); K=boneco('k',(b-190-55*out((u-.07)/.15),0),mix(G[GOL[i-1][1] if i else 'cambaleia'],G[kp],out((u-.06)/.08)),onda=t*12); H_=boneco('h',(b+lerp(330,195,w),0),mix(HP['soco_prep'],HP[hp],w),vira=True,onda=t*12); cola(F,K); eco(F,H_,38 if u<.14 else 8,3); cola(F,H_)
        p=(b+pt_[0],pt_[1]); faisca(F,p,(u-.08)/.2,230,[AM,RX,(1,.8,.5)][i%3],i); anel(F,p,(u-.08)/.22,430,ach=1); linhas_h(F,t,22,BR,.55,[-12,8,0][i%3])
        if .08<=u<.08+FR and i%2==0: impacto(F,scr(p),t,i%4==0)
        return tremor(F,t,26*math.exp(-max(0,u-.08)*9) if u>.08 else 3,rot=[-4,3,0,5][i%4])
    u=t-CT[-1]; b=-760; T0=.34; cam(b+10,-430-420*ease((u-T0)/.6),1.5-.25*ease((u-T0)/.5)); F=fundo('campo',par=.9); v=u-T0
    if v<0: cola(F,boneco('k',(b-160,0),G['cambaleia'],onda=t*8)); cola(F,boneco('h',(b+150,0),seq([(0,'soco_prep'),(.2,dict(HP['soco_prep'],tr=30)),(.33,'gancho')],u,HP),vira=True,onda=t*8)); linhas_r(F,scr((b-50,-500)),t,30,760,BR,.4)
    else:
        dv=max(0,v-.22); K=boneco('k',(b-175-dv*120,-20-dv*1500),G['queixo'],onda=t*9); eco(F,cv2.warpAffine(K,np.float32([[1,0,0],[0,1,60*min(1,dv*6)]]),(W,H)),0,2,(.3,.3,.5)); cola(F,K); cola(F,he([(0,'gancho')],(b+130,-26*out(v/.3)),d)); faisca(F,(b-80,-600),v/.36,330,RX); anel(F,(b-60,0),v/.7,700); fumaca(F,(b,0),v/1.1,380,18,seed=4); linhas_h(F,t,40,BR,.7 if dv>0 else .2,90)
        if v<FR*2: impacto(F,scr((b-80,-600)),t)
        elif v<FR*4: impacto(F,scr((b-80,-600)),t,True)
        F=tremor(F,t,40*math.exp(-v*5))
    return F
@plano(2.4,[(0,'voo'),(.55,'whoosh'),(1.02,'SOCO'),(1.1,'voo')])
def ceu(t):
    d=q(t); T0=1.04; cam(0,-500,1.15); F=fundo('ilhas',horiz=2300-t*260 if t<T0 else 2030-(t-T0)*900,blur=0)
    if t<T0:
        y=lerp(-150,-560,out(t/.8)); K=boneco('k',(-40,y),G['rodopio'],ar=True,onda=t*9,esc=.9); M=cv2.getRotationMatrix2D(tuple(scr((-40,y))),-d*330,1); cola(F,cv2.warpAffine(K,M,(W,H))); linhas_h(F,t,40,BR,.6*max(0,1-t),90)
        if t>.5: v=t-.5; H_=boneco('h',(130,lerp(-1300,-930,out(v/.25))),seq([(0,'joelhada'),(.3,dict(HP['machado'],pl=(-75,-80),fl=-150)),(.42,dict(HP['machado'],pl=(-75,-80),fl=-150)),(.53,'machado')],v,HP),vira=True,ar=True,onda=t*9); eco(F,cv2.warpAffine(H_,np.float32([[1,0,0],[0,1,0]]),(W,H)),30 if v<.2 else 0,3); cola(F,H_)
    else:
        u=t-T0; dv=max(0,u-.25); K=boneco('k',(-120-dv*150,-560+dv*1700),G['quique'],ar=True,onda=t*9,esc=.9); eco(F,cv2.warpAffine(K,np.float32([[1,0,20],[0,1,-70*min(1,dv*5)]]),(W,H)),8,2,(.3,.3,.5)); cola(F,K); cola(F,he([(0,'machado')],(130,-930),d,ar=True)); faisca(F,(-60,-640),u/.4,380); anel(F,(-60,-640),u/.5,800,ach=1); linhas_h(F,t,60,BR,.85 if dv>0 else .3,100)
        if u<FR*2: impacto(F,scr((-60,-640)),t)
        elif u<FR*4: impacto(F,scr((-60,-640)),t,True)
        F=tremor(F,t,40*math.exp(-u*5))
    return F
@plano(1.7,[(.0,'voo'),(.2,'QUEDA')])
def queda(t):
    racha_elmo(); d=q(t); T0=.21; cam(0,-420,1.0+.08*t); F=fundo('vulcao'); u=t-T0
    if u<0: K=boneco('k',(-60+120*(1-t/T0),-1500*(1-t/T0)-200),G['quique'],ar=True); eco(F,cv2.warpAffine(K,np.float32([[1,0,10],[0,1,-90]]),(W,H)),20,3,(.3,.3,.5)); cola(F,K); linhas_h(F,t,60,BR,.8,96)
    else:
        rachas(F,(0,0),u/.25,760,13,3); rachas(F,(0,0),u/.3,560,9,5,(.15,.55,1.)); yk=-230*math.sin(math.pi*min(1,u/.7)); cola(F,boneco('k',(-10-70*min(1,u/.7),yk),G['quique'] if u<.55 else G['caido'],onda=t*5)); fumaca(F,(0,10),u/1.5,640,30,((.55,.60,.72),(.30,.30,.42)),1,1.1,1.4); pedras(F,(0,0),u,26,1500,2100,80,1,True); anel(F,(0,0),u/.6,1000,(.5,.8,1.),.3,50)
        if u<FR*2: impacto(F,scr((0,-60)),t,True,(.3,.6,1.))
        F=tremor(F,t,55*math.exp(-u*3.2))
    brasas(F,t); return F
@plano(3.0,[(.3,'metal2'),(1.0,'metal2'),(1.75,'metal2'),(2.3,'espada')])
def levanta(t):
    racha_elmo(); d=q(t); cam(lerp(-40,30,t/3),-360,lerp(1.5,1.25,ease(t/3))); F=fundo('vulcao'); rachas(F,(-150,0),1,520,9,5,(.12,.45,.95)); sombra(F,-150); sombra(F,330); cola(F,sprite('h1_11',(340,0),660))
    tr=(5*math.sin(d*60) if t<2.2 else 0); cola(F,kn([(0,'caido'),(.35,'caido'),(.9,'joelho'),(1.3,'joelho'),(1.75,'levanta'),(2.1,'cambaleia'),(2.25,'cambaleia'),(2.5,'aponta')],(-170+tr,0),d)); fumaca(F,(-250,20),.35+t*.2,300,12,((.55,.60,.72),(.30,.30,.42)),7); brasas(F,t); return F
@plano(1.3,[(.0,'carga'),(.45,'brilho')])
def furia(t):
    F=np.zeros((H,W,3),np.float32); fundo_acao(F,q(t),90,(.03,0,.03),(.45,.02,.25)); L=tela2('h2_7' if t>.45 else 'h2_12',540,1230,1750+t*150); 
    aura(F,L,q(t),.7+t*.5); cola(F,rim(L,RX,-9,-8)); 
    for i in range(2): raio(F,(100+i*850,1900),(220+i*620,300),t,seed=i)
    if .45<=t<.45+2*FR: flash(F,.8)
    return tremor(F,t,4+t*14)
@plano(2.9,[(.0,'AURA'),(.9,'raio'),(1.5,'raio'),(2.1,'raio')])
def explode(t):
    d=q(t); cam(0,-430,lerp(1.5,1.02,ease(t/2.4))); F=fundo('vulcao'); F*=np.array([.62,.42,.58],np.float32); f=min(1.5,.4+t*.8); rachas(F,(0,0),t/1.2,900,13,3,RX); L=he([(0,'base'),(.35,dict(HP['base'],bp=(125,60),bl=(55,120),tr=-4,cp=(110,95)))],(0,-60*ease(t/2)),d,vira=False); L=rim(L,RX,-4,-5,.9); aura(F,L,d,f,raio=95); 
    r=np.random.RandomState(2)
    for i in range(16):
        x=r.uniform(-520,520); y=-((r.uniform(0,900)+t*r.uniform(150,420))%1250); s=r.uniform(14,52)*CAM['z']; c=scr((x,y)); k=[c+s*r.uniform(.7,1.1)*np.array([math.cos(j+i+t*2),math.sin(j+i+t*2)]) for j in range(6)]; poli(F,[c+(p-c)*1.16 for p in k],PT); poli(F,k,(.30,.24,.32)); poli(F,[k[0],k[1],k[2],c],RX2)
    cola(F,L)
    for i in range(3): 
        a=r.uniform(0,6.28)+int(t*12); raio(F,scr((0,-380)),scr((640*math.cos(a+i*2),-380+640*math.sin(a+i*2))),t,seed=i,esp=6)
    anel(F,(0,0),(t%.7)/.7,900,RX); 
    if t<FR*3: flash(F,.9-.25*t*24)
    return tremor(F,t,12)
@plano(1.2,[(0,'corre'),(.05,'whoosh'),(.6,'whoosh')])
def choque(t):
    racha_elmo()
    d=q(t); F=np.zeros((H,W,3),np.float32); cam(0,-400,1.35)
    if t<.6: fundo_acao(F,t,-8,(.05,.05,.12),(.15,.20,.55)); K=boneco('k',(lerp(-260,60,t/.6),0),G['corre' if int(t*8)%2 else 'corre2'],onda=t*9); eco(F,K,-60,4,(.4,.4,.7)); cola(F,K)
    else: v=t-.6; fundo_acao(F,t,8,(.10,.0,.08),(.55,.05,.3)); L=sprite('h1_22',(lerp(300,-60,v/.6),0),520,vira=True); aura(F,L,d,.8); eco(F,L,70,4,RX); cola(F,L)
    return tremor(F,t,12)
@plano(1.9,[(.02,'CORTE'),(.55,'silencio'),(1.05,'FINAL')])
def corte_final(t):
    racha_elmo()
    c=(540,960)
    if t<.5:
        F=np.zeros((H,W,3),np.float32)+(.0 if t<.33 else 1); x=out(t/.12); w=26*(1-t/.6)+3; a=np.array([-60,1330]); b=np.array([1140,560]); e=a+(b-a)*x; n=np.array([.54,.84]); m=(a+e)/2; poli(F,[a,m+n*w*2.2,e,m-n*w*2.2],RX if t<.33 else PT); poli(F,[a,m+n*w,e,m-n*w],BR if t<.33 else PT); return F
    d=q(t); cam(0,-400,1.25); F=fundo('vulcao'); F*=np.array([.75,.6,.72],np.float32); u=t-.5; sombra(F,-230); sombra(F,250); K=kn([(0,'estocada')],(230,0),d); cola(F,K); L=sprite('h1_12',(-260,0),430,vira=True); cola(F,L)
    if t>1.05:
        v=t-1.05; arco(F,(230,-380),460,-60,-250,v/.22,cor2=RX); arco(F,(230,-380),420,150,-30,(v-.06)/.22,cor2=RX,ach=.4,rot=-35); faisca(F,(230,-380),v/.45,430,RX); linhas_r(F,scr((230,-380)),t,70,420,(1,.8,.95),.8*max(0,1-v)); pedras(F,(230,-380),v,20,900,1300,46,12); anel(F,(230,-380),v/.5,800,RX,1)
        if v<FR*2: impacto(F,scr((230,-380)),t)
        elif v<FR*4: impacto(F,scr((230,-380)),t,True,RX)
        F=tremor(F,t,46*math.exp(-v*4))
    brasas(F,t); return F
def espada_solta(F,pos,ang,z=1.):
    s=scr(pos); T=tela(W,H); poe(T,P['espada'],tuple(s),ang,KE*CAM['z']*z); cola(F,T)
@plano(2.6,[(1.0,'joelho'),(1.72,'tombo'),(2.12,'cravada')])
def cai(t):
    racha_elmo(); d=q(t); cam(-20,-330,lerp(1.15,1.25,ease(t/2.6))); F=fundo('vulcao'); sombra(F,40,230); vb=3*math.sin(d*70) if t<.8 else 0
    k=dict(seq([(0,'cambaleia'),(.7,'cambaleia'),(1.02,'ajoelha_fim'),(1.45,'ajoelha_fim'),(1.75,'de_bruco')],d,G)); 
    if t>.7: k['esp']=None
    cola(F,boneco('k',(40+vb,0),k,onda=t*5)); fumaca(F,(60,5),(t-1.74)/.8,330,16,((.55,.60,.72),(.30,.30,.42)),3)
    if t>.7: v=min(1,(t-.7)/1.42); y=-330-1100*math.sin(math.pi*v)*1. if v<1 else -330; espada_solta(F,(-330+60*v if v<1 else -270,y),90 if v==1 else 90+720*(1-v)); 
    if t>2.12: faisca(F,(-270,-20),(t-2.12)/.3,120); fumaca(F,(-270,0),(t-2.12)/.6,120,8,((.55,.60,.72),(.30,.30,.42)),6)
    brasas(F,t); return tremor(F,t,20*math.exp(-(t-1.74)*7) if t>1.74 else 1)
@plano(3.6,[(.2,'passo'),(.75,'passo'),(1.3,'passo'),(1.85,'passo'),(0,'vento')])
def fim(t):
    racha_elmo(); d=q(t); cam(0,-330,1.12); F=fundo('vulcao'); a=560-30*t*2.2; b=abs(math.sin(d*5.7))*10; sombra(F,190,120); cola(F,sprite('h1_2',(190+3*math.sin(d*5.7),-30-b-t*22),a)); cam(0,-330,1.32); K=boneco('k',(-60,160),G['de_bruco'],onda=t*2); cola(F,K); espada_solta(F,(-330,-110),90); brasas(F,t); y=np.linspace(0,1,H,dtype=np.float32)[:,None,None]; F*=1-.3*y
    return F*(1-ease((t-2.8)/.7))
INI=[]; _t=0
for f,d,e in S: INI.append(_t); _t+=round(d*24)/24
TOTAL=_t
def quadro(i):
    t=i/24+1e-4; j=max(k for k,a in enumerate(INI) if t>=a); return final(S[j][0](t-INI[j]))
if __name__=='__main__':
    cv2.setNumThreads(1); m=sys.argv[1]
    if m=='teste': # contato: quadros espalhados, processo k de 4
        k=int(sys.argv[2]); n=int(sys.argv[3]); L=np.linspace(4,TOTAL*24-20,n).astype(int)
        for i in range(k,n,4): cv2.imwrite(D+f'rec/t{i:02d}.jpg',cv2.resize(quadro(L[i]),(360,640),interpolation=cv2.INTER_AREA))
    elif m=='lista':
        k=int(sys.argv[2]); L=[int(x) for x in sys.argv[3].split(',')]
        for i in range(k,len(L),4): cv2.imwrite(D+f'rec/t{i:02d}.jpg',cv2.resize(quadro(L[i]),(360,640),interpolation=cv2.INTER_AREA))
    else:
        a,b,o=int(sys.argv[2]),int(sys.argv[3]),sys.argv[4]; p=subprocess.Popen(['ffmpeg','-v','error','-y','-f','rawvideo','-pix_fmt','bgr24','-s','1080x1920','-r','24','-i','-','-c:v','libx264','-preset','veryfast','-crf','10','-pix_fmt','yuv420p',o],stdin=subprocess.PIPE)
        for i in range(a,min(b,round(TOTAL*24))): p.stdin.write(quadro(i).tobytes())
        p.stdin.close(); p.wait()
