from cav import *
def hd(n): return cv2.imread(D+f'hd/{n}.png',-1)
hf=hd('h1_3')[:,::-1].copy(); hs=hd('h2_1'); Q={}
def pc(n,a,poly,p,q,ink=4): im,o=corta(a,poly,ink); Q[n]=Peca(im,o,p,q)
CAB={'serio':('h2_12',[(0,0),(360,0),(360,240),(330,258),(300,240),(262,310),(235,312),(165,262),(140,250),(118,288),(80,262),(40,235),(0,200)],(165,268),(215,40),.54)}
pc('cab',hd('h2_12'),CAB['serio'][1],(165,268),(215,40),3)
ts=hf.copy(); g=np.zeros(ts.shape[:2],np.uint8); cv2.fillPoly(g,[np.array([(250,60),(430,60),(425,140),(385,178),(345,172),(300,150),(262,140)])],255); ts[(g>0),:3]=(18,14,16)
pc('torso',ts,[(214,134),(262,138),(300,146),(345,166),(388,172),(440,190),(424,216),(455,262),(466,440),(476,500),(400,512),(282,500),(277,440),(245,362),(215,338),(165,330),(160,250),(182,200)],(375,480),(350,200))
pc('pelv',hf,[(278,446),(474,446),(490,520),(474,610),(420,670),(335,640),(276,602),(284,500)],(380,470),(385,620))
pc('coxa',hf,[(352,545),(462,545),(482,700),(482,865),(470,960),(420,965),(362,945),(370,850),(362,700)],(415,570),(428,900))
pc('canela',hf,[(362,925),(412,935),(440,895),(480,858),(494,920),(474,1014),(456,1185),(473,1212),(455,1242),(388,1238),(384,1200),(395,1120),(352,1020)],(428,915),(425,1220))
pc('pe',hf,[(380,1228),(460,1226),(520,1288),(575,1335),(565,1348),(376,1343)],(415,1235),(560,1330))
pc('braco',hs,[(108,232),(165,215),(228,235),(252,330),(250,420),(238,452),(165,456),(108,402),(125,340)],(178,262),(200,440))
pc('ante',hs,[(158,448),(195,470),(225,424),(256,455),(252,545),(278,575),(296,625),(292,668),(262,682),(232,668),(222,600),(210,570),(214,540)],(212,462),(260,640))
pc('capa',hd('h1_13'),[(560,130),(650,128),(750,134),(850,78),(950,56),(1015,66),(1085,168),(1000,144),(900,150),(862,166),(990,200),(1085,312),(1012,280),(1055,455),(985,385),(925,370),(780,312),(690,278),(620,292),(585,250)],(590,210),(1050,240))
# espada do heroi (h1_10): gira para horizontal
e=hd('h1_10').astype(np.float32)
def acha():
    a=hd('h1_10'); return a
_a=e; k=np.zeros(_a.shape[:2],np.uint8)
ESPH=None
def heroi(W=1400,H=1400,raiz=(700,700),esc=.8,tr=0,cab=0,pelv=None,bp=(80,20),bl=(60,0),pp=(95,95),pl=(75,95),fp=None,fl=None,cp=(150,170),ccomp=620,onda=0.,sem=1,larg=1.2,lb=(1,1),lbl=(1,1),ll=(1,1),lll=(1,1),perto='frente',T=None):
    T=tela(W,H) if T is None else T; r=np.array(raiz,float); pelv=tr*.4 if pelv is None else pelv
    def loc(o,x,y,a): a=math.radians(a); return np.array([o[0]+esc*(x*math.cos(a)-y*math.sin(a)),o[1]+esc*(x*math.sin(a)+y*math.cos(a))])
    sp=loc(r,-150,-228,tr); sl=loc(r,55,-222,tr); nk=loc(r,-45,-318,tr); hp=loc(r,-45,75,pelv); hl=loc(r,42,75,pelv)
    # capa preta/vermelha
    c0=P['capa']; P['capa']=Q['capa']; 
    if cp: capa(T,loc(r,-125,-275,tr),loc(r,40,-275,tr),cp,ccomp,esc,sem,onda,larg)
    P['capa']=c0
    def perna(h,a,l,f,z):
        k=pt(h,a[0],Q['coxa'].L*esc*l[0]); an=pt(k,a[1],Q['canela'].L*esc*l[1]); f=a[1]-56 if f is None else f
        poe(T,Q['pe'],an,f,esc,luz=z); poe(T,Q['coxa'],h,a[0],esc,sx=l[0],luz=z); poe(T,Q['canela'],k,a[1],esc,sx=l[1],luz=z); return an
    def braco(s,a,l,z):
        k=pt(s,a[0],Q['braco'].L*esc*l[0]); poe(T,Q['ante'],k,a[1],esc*(1+.35*(max(l[1],1)-1)),sx=l[1],luz=z,flip=(90<(a[1]%360)<270)); poe(T,Q['braco'],s,a[0],esc,sx=l[0],luz=z); return pt(k,a[1],Q['ante'].L*esc*l[1])
    ml=braco(sl,bl,lbl,.75); pl_=perna(hl,pl,lll,fl,.75); pp_=perna(hp,pp,ll,fp,1.)
    poe(T,Q['pelv'],r,88+pelv,esc); poe(T,Q['torso'],r,-95+tr,esc); poe(T,Q['cab'],nk,-78+tr+cab,esc*.56); mp_=braco(sp,bp,lb,1.)
    heroi.pts=dict(ml=ml,mp=mp_,pl=pl_,pp=pp_,cab=nk); return T
