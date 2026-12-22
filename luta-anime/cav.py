import cv2,numpy as np,math,os
D='/tmp/claude-0/s/365565264877/scratchpad/luta/'
def _rd(n): return cv2.imread(D+f'arte/{n}.png',-1)
def corta(a,poly,ink=5):
    H,W=a.shape[:2]; m=np.zeros((H,W),np.uint8); P=np.array(poly,np.int32); cv2.fillPoly(m,[P],255,cv2.LINE_AA)
    sil=a[...,3]>128; bd=np.zeros((H,W),np.uint8); cv2.polylines(bd,[P],True,255,ink,cv2.LINE_AA)
    o=a.copy().astype(np.float32); b=(bd/255.)[...,None]*sil[...,None]; o[...,:3]=o[...,:3]*(1-b)+np.array([14,11,12])*b
    o[...,3]=np.minimum(a[...,3],np.maximum(m,0)); x0,y0=P.min(0)-6; x1,y1=P.max(0)+6; x0,y0=max(x0,0),max(y0,0)
    return o[y0:y1,x0:x1].clip(0,255).astype(np.uint8),(x0,y0)
class Peca:
    def __init__(s,im,off,p,q,flip=False):
        W=im.shape[1]; p=np.array(p,float)-off; q=np.array(q,float)-off
        if flip: im=im[:,::-1].copy(); p[0]=W-1-p[0]; q[0]=W-1-q[0]
        s.im=im; s.p=p; s.q=q; v=q-p; s.L=np.hypot(*v); s.ang=math.degrees(math.atan2(v[1],v[0]))
def espelha(a,cx,xs):
    H,W=a.shape[:2]; o=a.copy()
    for x in range(xs,min(W,2*cx)): o[:,x]=a[:,2*cx-x]
    return o
c1,c2=_rd('c1'),_rd('c2')
t=espelha(c1,745,846); t[:705,846:]=c1[:705,846:]
# pescoco escuro no lugar do elmo
nk=np.zeros(t.shape[:2],np.uint8); cv2.fillPoly(nk,[np.array([(690,440),(720,505),(825,560),(930,470),(950,430)])],255); t[nk>0,:3]=(20,17,19)
torso=[(640,470),(700,455),(730,490),(840,520),(905,470),(935,445),(948,470),(940,560),(925,605),(930,660),(900,690),(905,790),(890,880),(872,960),(885,1030),(832,1065),(752,1114),(668,1065),(608,1022),(622,975),(600,880),(583,820),(590,740),(605,680),(603,610),(608,540)]
pe=espelha(c1,750,860)
pelv=[(622,1046),(750,1105),(880,1046),(905,1100),(925,1115),(940,1170),(1005,1250),(1070,1398),(1050,1418),(955,1352),(925,1392),(845,1345),(800,1412),(750,1462),(700,1412),(655,1345),(578,1392),(545,1352),(450,1418),(428,1398),(495,1250),(560,1170),(575,1115),(597,1100)]
P={}
im,o=corta(t,torso); P['torso']=Peca(im,o,(748,1080),(760,540))
im,o=corta(pe,pelv); P['pelv']=Peca(im,o,(750,1090),(750,1400))
im,o=corta(c2,[(790,192),(815,225),(842,272),(885,305),(907,360),(920,382),(917,452),(890,540),(836,624),(728,556),(712,515),(697,536),(657,500),(672,455),(663,368),(680,350),(700,300),(724,282),(738,246),(775,226)]); P['cab']=Peca(im,o,(745,560),(800,280))
b2=c2.copy(); gm=np.zeros(c2.shape[:2],np.uint8); cv2.fillPoly(gm,[np.array([(515,770),(526,738),(562,738),(610,810),(580,845)])],255)
b2[gm>0,:3]=(30,27,30); b2[...,3]=np.where(gm>0,255,b2[...,3]); im,o=corta(b2,[(523,436),(570,488),(602,478),(632,428),(680,460),(655,498),(615,560),(608,640),(560,705),(540,706),(585,760),(560,800),(530,815),(490,838),(450,835),(400,800),(330,740),(362,712),(388,675),(400,610),(440,590),(455,540),(500,505)]); P['braco']=Peca(im,o,(545,600),(385,800))
im,o=corta(c2,[(820,945),(908,975),(905,1000),(985,1018),(1025,1052),(980,1085),(950,1158),(865,1158),(818,1180),(795,1155),(750,1165),(540,1135),(515,1115),(450,1108),(372,1070),(352,1030),(372,995),(385,960),(420,945),(465,950),(530,985),(550,1005),(680,1010),(745,985),(800,985)]); P['ante']=Peca(im,o,(880,1060),(450,1030))
im,o=corta(c2,[(455,1340),(520,1335),(565,1362),(592,1436),(640,1512),(605,1540),(552,1580),(515,1610),(440,1625),(340,1560),(330,1510),(385,1435)]); P['coxa']=Peca(im,o,(545,1385),(410,1590),True)
im,o=corta(c2,[(300,1492),(345,1540),(432,1588),(440,1625),(505,1628),(520,1680),(542,1745),(520,1860),(520,1925),(548,1980),(530,2010),(488,2052),(370,1998),(400,1930),(385,1860),(330,1788),(310,1735),(268,1636),(303,1545)]); P['canela']=Peca(im,o,(390,1640),(455,2010),True)
im,o=corta(c2,[(375,1990),(485,2040),(530,1998),(553,2060),(553,2095),(480,2125),(420,2145),(300,2178),(205,2162),(300,2078),(350,2040)]); P['pe']=Peca(im,o,(460,2030),(215,2160),True)
im,o=corta(c1,[(853,712),(1184,527),(1446,648),(1480,1000),(1445,1300),(1370,1500),(1292,1645),(1110,1490),(965,1290),(900,1050)],1); P['escudo']=Peca(im,o,(1160,1000),(1160,1500))
# espada: gira para horizontal e refaz o punho escondido
ax=np.array([1430-300,192-1115],float); an=math.degrees(math.atan2(ax[1],ax[0])); L=int(np.hypot(*ax)); M=cv2.getRotationMatrix2D((300,1115),an,1); M[:,2]+=np.array([60-300,160-1115])
e=c2.astype(np.float32); al=e[...,3:]/255; e=np.concatenate([e[...,:3]*al,e[...,3:]],2)
keep=np.zeros(c2.shape[:2],np.uint8)
cv2.fillPoly(keep,[np.array([(1436,186),(1440,215),(1370,300),(700,828),(645,876),(676,910),(712,950),(700,976),(676,972),(588,862),(522,765),(530,744),(556,742),(606,805),(700,735),(1300,265)])],255,cv2.LINE_AA)
cv2.fillPoly(keep,[np.array([(262,1150),(285,1088),(330,1070),(368,1038),(402,1075),(350,1108),(320,1155)])],255,cv2.LINE_AA)
e*= (keep/255.)[...,None]; e=cv2.warpAffine(e,M,(L+90,320),flags=cv2.INTER_CUBIC)
seg=e[:,118:140].copy(); seg=cv2.resize(seg,(330,320)); 
g0,g1=138,462
e2=seg[:,:g1-g0]*(1-e[:,g0:g1,3:]/255)+e[:,g0:g1]; e[:,g0:g1]=e2
for x in range(g0,g1-14,26): cv2.line(e,(x,136),(x+12,184),(14,11,40,255),3,cv2.LINE_AA)
e[...,:3]/=np.maximum(e[...,3:]/255,.02); P['espada']=Peca(e.clip(0,255).astype(np.uint8),(0,0),(385,160),(L+50,160))
cp_=[(1085,800),(1130,835),(1200,985),(1290,1110),(1470,1230),(1560,1310),(1640,1405),(1612,1470),(1612,1600),(1528,1745),(1500,1600),(1490,1540),(1430,1430),(1440,1530),(1395,1610),(1320,1625),(1270,1610),(1255,1560),(1200,1585),(1185,1500),(1170,1440),(1165,1360),(1095,1240),(1050,1150),(1010,1020),(1060,960)]
im,o=corta(c2,cp_); P['capa']=Peca(im,o,(1085,860),(1500,1560))
def tela(W=1400,H=1400): return np.zeros((H,W,4),np.float32)
def sobre(T,L):  # premultiplicado
    T*=1-L[...,3:]; T+=L
def poe(T,pc,pos,ang,esc,sx=1.,sy=1.,luz=1.,flip=False):
    im=pc.im; p=pc.p.copy(); a0=pc.ang; H,W=T.shape[:2]
    c,s=math.cos(math.radians(-a0)),math.sin(math.radians(-a0)); R0=np.array([[c,-s],[s,c]])
    F=np.diag([sx,-sy if flip else sy]); a=math.radians(ang); R1=np.array([[math.cos(a),-math.sin(a)],[math.sin(a),math.cos(a)]])
    A=esc*R1@F@R0; M=np.hstack([A,(np.array(pos)-A@p)[:,None]])
    if '_pm' not in pc.__dict__:
        f=im.astype(np.float32)/255; f[...,:3]*=f[...,3:]; pc._pm={1:f,2:cv2.resize(f,None,fx=.5,fy=.5,interpolation=cv2.INTER_AREA)}
    if esc<.6: M=M.copy(); M[:,:2]*=2; src=pc._pm[2]
    else: src=pc._pm[1]
    l=cv2.warpAffine(src,M,(W,H),flags=cv2.INTER_LINEAR); l=l.clip(0,1)
    if luz!=1: l=l.copy(); l[...,:3]*=luz
    sobre(T,l)
def pt(p,ang,L): a=math.radians(ang); return np.array([p[0]+L*math.cos(a),p[1]+L*math.sin(a)])
def capa(T,a,b,dirs,comp,esc,sem=0,onda=0.,larg=1.0):
    """capa pintada do desenho original, dobrada como tecido ao longo do eixo"""
    pc=P['capa']; f=pc.im.astype(np.float32)/255; f[...,:3]*=f[...,3:]; f=cv2.resize(f,None,fx=.5,fy=.5,interpolation=cv2.INTER_AREA); p=pc.p/2; H,W=T.shape[:2]
    c=(np.array(a)+np.array(b))/2; k=comp*esc/pc.L
    yy,xx=np.mgrid[0:H,0:W].astype(np.float32)
    for j,(da,pp,lz,fl) in enumerate(((13,.10,.62,-1),(-9,-.05,.86,1),(3,.0,1.,-1 if sem%2 else 1))):
        o=c+(np.array(b)-np.array(a))*pp; am=math.radians((dirs[0]+dirs[1])/2+da*larg); cs,sn=math.cos(am),math.sin(am); dx,dy=xx-o[0],yy-o[1]
        u=(dx*cs+dy*sn)/(pc.L*k); v=(-dx*sn+dy*cs)/(pc.L*k)
        u0=np.clip(u,0,1.6); cur=math.radians(dirs[1]-dirs[0])*.5
        v=v-cur*(u0**2-u0*.35)-(.045*np.sin(u0*7-onda+j*1.7+sem)+.02*np.sin(u0*13-onda*1.6+j))*u0
        v=v*fl/(.62+.38*larg)/1.15
        g=math.radians(pc.ang); X=(u*math.cos(g)-v*math.sin(g))*pc.L/2+p[0]; Y=(u*math.sin(g)+v*math.cos(g))*pc.L/2+p[1]
        l=cv2.remap(f,X.astype(np.float32),Y.astype(np.float32),cv2.INTER_LINEAR,borderMode=cv2.BORDER_CONSTANT); l=l.copy(); l[...,:3]*=lz; sobre(T,l)
def cavaleiro(W=1400,H=1400,raiz=(700,760),esc=.5,tr=0,cab=0,pelv=None,bp=(110,60),bl=(110,60),pp=(75,95),pl=(105,100),fp=None,fl=None,esp=None,mao='p',escudo=None,cp=(150,170),ccomp=1150,onda=0.,sem=1,larg=1.,sx=None,lb=(1,1),ll=(1,1),lbl=(1,1),lll=(1,1)):
    """angulos em graus de tela: 0=direita, 90=baixo. *p = lado de perto, *l = de longe. tr= inclinacao do tronco"""
    T=tela(W,H); r=np.array(raiz,float); up=-90+tr; pelv=tr*.5 if pelv is None else pelv
    def loc(o,x,y,a): a=math.radians(a); return np.array([o[0]+esc*(x*math.cos(a)-y*math.sin(a)),o[1]+esc*(x*math.sin(a)+y*math.cos(a))])
    sp=loc(r,-150,-455,tr); sl=loc(r,165,-455,tr); nk=loc(r,18,-530,tr); hp=loc(r,-95,235,pelv); hl=loc(r,105,235,pelv)
    if cp: capa(T,loc(r,-150,-545,tr),loc(r,150,-545,tr),cp,ccomp,esc,sem,onda,larg)
    def perna(h,a,l,f,z):
        k=pt(h,a[0],P['coxa'].L*esc*l[0]*1.12); an=pt(k,a[1],P['canela'].L*esc*l[1])
        f=a[1]-78 if f is None else f
        poe(T,P['pe'],an,f,esc,luz=z); poe(T,P['coxa'],h,a[0],esc*1.12,sx=l[0],luz=z); poe(T,P['canela'],k,a[1],esc,sx=l[1],luz=z)
    def braco(s,a,l,z,arma,flip):
        k=pt(s,a[0],P['braco'].L*esc*l[0]); m=pt(k,a[1],P['ante'].L*esc*.86*l[1])
        fl_=flip
        def ant(): poe(T,P['ante'],k,a[1],esc*.86,sx=l[1],luz=z,flip=not (90<(a[1]%360)<270))
        if arma is not None: poe(T,P['espada'],m,arma,esc*.92,luz=1)
        ant(); poe(T,P['braco'],s,a[0],esc,sx=l[0],luz=z,flip=fl_)
        return m
    perna(hl,pl,lll,fl,.72)
    if escudo is None or escudo.get('atras'): ml=braco(sl,bl,lbl,.78,esp if mao=='l' else None,True)
    perna(hp,pp,ll,fp,1.)
    poe(T,P['pelv'],r,90+pelv,esc); poe(T,P['torso'],r,up+0,esc)
    poe(T,P['cab'],nk,-79+tr+cab,esc*1.04)
    if escudo is not None:
        ml=braco(sl,bl,lbl,.9,None,True) if not escudo.get('atras') else ml
        poe(T,P['escudo'],ml,90+escudo.get('a',0),esc*escudo.get('e',.86),sy=escudo.get('sx',1.))
    if mao!='2': braco(sp,bp,lb,1.,esp if mao=='p' else None,False)
    else:
        braco(sp,bp,lb,1.,esp,False)
    return T
def png(T): 
    o=T.copy(); o[...,:3]/=np.maximum(o[...,3:],1e-3); return (o.clip(0,1)*255).astype(np.uint8)
