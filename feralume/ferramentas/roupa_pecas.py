"""Gera as peças de roupa. uso: python roupa_pecas.py [nome ...] (sem nome = todas)"""
import sys; from roupa_moldes import *
M=Corpo(); H=Corpo(fem=1,musculo=.5,altura=.5); J=M.J; REG={}
def peca(f): REG[f.__name__]=f; return f
def feito(L,nome,c=M,panos=(),**k):
    p=Peca(c); p.add(*L); [p.pano(**q) for q in panos]; p.grava(nome,**k); return p
E=eixos(M); PI=np.pi; g_=lambda *a:[x*PI/180 for x in a]; ESQ=lambda L:[x for c in L for x in (c if isinstance(c,list) else [c])]
par=lambda *cs:ESQ([[x,x.espelha()] for x in ESQ(cs)])
def tr(nome=None,**k):
    t=molde_tronco(M,**k); alisa_pesos(t)
    if nome: guarda(nome,t)
    return t
@peca
def intima_baixo():
    t=molde_calca(M,1.0,.36,folga_coxa=.012,cam='linho'); e=eixos(M); p=e['tronco']; y=.99; T=(y-p.ex[0][1])/(p.ex[-1][1]-p.ex[0][1]); th=np.linspace(-np.pi,np.pi,41)[:-1]; q=p.p(th,np.full(40,T),.007); g=correia(q,q-p._i(p.ex,np.full(40,T)),.012,.003,4,'pano',fecha=True); feito([t,bainha(t,faixa=(.012,7),faixa_can='pano',so=lambda q:q[:,1].mean()<.9),g],'intima_baixo',alvo=2200)
@peca
def intima_faixa(): j=H.J; b=j['spine_03'][1]; t=faixa_corpo(H,b+.03,b+.175); feito([t,bainha(t,larg=.006)],'intima_faixa',H,alvo=1500)
# ================= tronco =================
@peca
def camisa_linho(): t=tr('camisa_linho',manga=.98,barra=.76,folga=.016,manga_folga=.02,comp=1.09,cinto=1.03,roda=.035,cam='linho',gola=(.07,.13,.025),pregas=(9,.008),semente=1); feito([t,bainha(t,larg=.012)],'camisa_linho',alvo=4600,esc_min=.98)
@peca
def tunica_la(): t=tr('tunica_la',manga=.99,barra=.56,folga=.02,manga_folga=.016,comp=1.08,cinto=1.03,roda=.085,cam='la',pregas=(11,.02),semente=2); feito([t,bainha(t,faixa=(.024,1))],'tunica_la',alvo=6500,esc_min=.98)
@peca
def tunica_curta(): t=tr(sobre=['camisa_linho'],manga=.6,barra=.68,folga=.024,manga_folga=.022,comp=1.07,cinto=1.03,roda=.06,cam='la',gola=(.08,.12,.03),pregas=(9,.014),semente=3); feito([t,bainha(t,faixa=(.018,7),faixa_can='pano')],'tunica_curta',alvo=5200,esc_min=.98)
@peca
def gambeson():
    t=tr('gambeson',manga=.98,barra=.66,folga=.024,manga_folga=.017,comp=1.0,desce_manga=1.03,cinto=1.03,roda=.045,cam='matelasse',gola=(.068,.045,.0),pregas=(3,.004),rig=25,dobra=6,quadros=25,liso=2); t.macro=.5; q=[]; p=E['tronco']
    th=np.zeros(18); y=np.linspace(1.045,1.44,18); tt=(y-p.ex[0][1])/(p.ex[-1][1]-p.ex[0][1]); P=p.p(th,tt,.030); m=trimesh.Trimesh(t.P,t.F,process=False); z=trimesh.ray.ray_pyembree.RayMeshIntersector(m).intersects_location(P*[0,1,0]+[0,0,.6],np.repeat([[0,0,-1.]],18,0),multiple_hits=False); P[z[1],2]=z[0][:,2]+.002; P=P[z[1]]; P[:,2]=nd.gaussian_filter1d(P[:,2],1.); q.append(correia(P,np.gradient(P,axis=0)[:,[0,2,1]]*[0,-1,1],.032,.003,5,'couro')); feito([t,bainha(t,rolo=.003,faixa=(.016,7),faixa_can='pano')]+q,'gambeson',alvo=6000,esc_min=.98)
def _malha(nome,**k): t=tr(nome,cam='malha',can='metal',massa=.9,rig=12,dobra=.05,**k); t.macro=.25; feito([t,bainha(t,esp=.004,larg=.01)],nome,alvo=6000,esc_min=.98)
@peca
def cota_malha(): _malha('cota_malha',manga=.97,barra=.57,folga=.027,manga_folga=.02,comp=1.05,cinto=1.03,roda=.06,gola=(.072,.04,.0),pregas=(8,.012),semente=5)
@peca
def cota_curta(): _malha('cota_curta',sobre=['tunica_la'],manga=.42,barra=.72,folga=.029,manga_folga=.024,comp=1.04,cinto=1.03,roda=.05,gola=(.072,.04,.0),pregas=(8,.01),semente=6)
def _cava(y=0,x=.205):
    return lambda P,W,tb:np.where((P[:,1]>1.15),(x-.02*ss(1.25,1.4,P[:,1])-np.abs(P[:,0])),1.)
def _sobre(nome,barra,cam='la',can='pano',faixa=(.026,2),**k): t=tr(manga=.3,barra=barra,folga=k.pop('folga',.036),comp=1.03,cinto=1.03,roda=k.pop('roda',.10),dc=.006,sobre=k.pop('sobre',['cota_malha']),cam=cam,can=can,gola=(.078,.09,.02),cava=_cava(),**k); feito([t,bainha(t,faixa=faixa)],nome,alvo=5200,esc_min=.98)
@peca
def sobrecota(): _sobre('sobrecota',.46,pregas=(8,.024),semente=7)
@peca
def brunea(): t=tr(sobre=['cota_malha'],dc=.007,manga=.3,barra=.74,folga=.036,comp=1.0,cinto=None,roda=.035,cam='brunea',gola=(.075,.05,.01),cava=_cava(x=.19),pregas=(4,.003),rig=40,dobra=15,quadros=12,liso=2,fenda=.16,frente='lados'); t.macro=.3; feito([t,bainha(t,rolo=.003,faixa=(.02,0),faixa_can='couro')],'brunea',alvo=4200,esc_min=.98)
@peca
def gibao_couro():
    t=tr(sobre=['tunica_la','camisa_linho'],dc=.006,manga=.3,barra=.72,folga=.03,comp=1.0,cinto=1.04,roda=.04,cam='couro',can='couro',gola=(.075,.09,.01),cava=_cava(x=.195),pregas=(5,.005),rig=30,dobra=8,quadros=18,liso=2); t.macro=.8; feito([t,bainha(t,rolo=.002,faixa=(.018,0),faixa_can='couro2')],'gibao_couro',alvo=4200,esc_min=.98)
@peca
def trapo():
    rg=np.random.default_rng(4); fz=lambda P:np.sin(P[:,0]*61+P[:,1]*7)*.012+np.sin(P[:,2]*83)*.012+np.sin(P[:,0]*23+1)*.02
    t=tr(manga=.34,barra=.70,folga=.02,manga_folga=.02,comp=1.10,cinto=1.0,roda=.075,cam='linho',gola=(.085,.17,.03),pregas=(7,.012),semente=8,cava=lambda P,W,tb:np.where((W>.4),(.30+fz(P)*1.6-tb)*.5,1.)); y=t.P[:,1]; m=ss(.86,.70,y); t.P[:,1]+=m*(np.abs(np.sin(np.arctan2(t.P[:,0],t.P[:,2])*4.5+.6))**3*.11+fz(t.P)*.9); feito([t,bainha(t,larg=.006,rolo=.0005)],'trapo',alvo=4200,esc_min=.98)
@peca
def corda_cinto():
    L=[correia(*_volta(1.005,.026),.014,.006,4,'pano',fecha=True)]; q=_volta(1.005,.032)[0][28]; s=np.linspace(0,1,10)
    for dx,c in((.012,.22),(-.014,.17)): L.append(correia(q+np.c_[dx*np.sin(s*2),-s*c,np.sin(s*3)*.012],np.repeat([[0,0,1.]],10,0),.011,.005,4,'pano'))
    feito(L,'corda_cinto',esconde=False)
def _volta(y,off,n=56,cai=0):
    p=E['tronco']; th=np.linspace(-PI,PI,n+1)[:-1]; Y=np.full(n,y)-cai*np.cos(th); t=(Y-p.ex[0][1])/(p.ex[-1][1]-p.ex[0][1]); q=p.p(th,t,off); q[:,1]=Y; q=nd.gaussian_filter1d(q,1,axis=0,mode='wrap'); return q,(q-p._i(p.ex,t))*[1,0,1]
# ================= pernas =================
@peca
def calca_la(): t=molde_calca(M,1.0,.97,folga=.008,folga_coxa=.014,comp=1.06,cam='la',can='pano2'); feito([t,bainha(t)],'calca_la',alvo=5000,esc_max=1.0)
@peca
def calca_couro(): t=molde_calca(M,1.0,.97,folga=.008,folga_coxa=.007,comp=1.03,cam='couro_grao',can='couro',rig=20,dobra=2); feito([t,bainha(t)],'calca_couro',alvo=4600,esc_max=1.0)
@peca
def calca_trapo(): t=molde_calca(M,1.0,.72,folga=.009,folga_coxa=.02,comp=1.08,cam='linho',can='pano2'); m=ss(.42,.3,t.P[:,1]); t.P[:,1]+=m*np.abs(np.sin(np.arctan2(np.abs(t.P[:,0])-.15,t.P[:,2])*2.5+t.P[:,0]*3))**3*.06; feito([t,bainha(t,larg=.006,rolo=.0005)],'calca_trapo',alvo=4000,esc_max=1.0)
G=E['perna']
@peca
def faixas_perna():
    L=[]
    for q in range(1): 
        n=330; s=np.linspace(0,1,n); th=s*2*PI*9; t=1.0-s*.46; P=G.p(th,t,.013+.002*(s*9%1)); Nn=P-G._i(G.ex,t); L.append(correia(P,Nn,.058,.0022,7,'pano')); L[-1].cam[:]=CAM['linho']; L[-1].uv[:,1]*=.4
    feito(par(*L),'faixas_perna',esconde=False,alvo=5400)
@peca
def joelheira_placa():
    # copo oval justo no joelho, aba redonda do lado e uma correia atrás; meio peso em cada osso para dobrar junto
    tj=(M.J['thigh_l'][1]-M.J['calf_l'][1])/(M.J['thigh_l'][1]-M.J['foot_l'][1]); th=g_(-72,72)
    o=lambda u:np.sin(PI*np.clip(u,0,1))**.7
    L=[placa(G,(th[0],th[1]),(lambda u:tj-.024-.030*o(u),lambda u:tj+.024+.030*o(u)),nu=17,nv=13,off=.006,relevo=lambda u,v:.012*np.sin(PI*u)**.9*np.sin(PI*v)**.9+.003*np.exp(-((u-.5)/.05)**2)*np.sin(PI*v),rolo=.0017)]
    a=np.array(g_(*np.linspace(66,294,25))); P=G.p(a,np.full(25,tj),.0065); L.append(correia(P,P-G._i(G.ex,np.full(25,tj)),.022,.003,0,'couro'))
    p=G.p(np.array(g_(78)),np.array([tj]),.010)[0]; n=un(p-G._i(G.ex,np.array([tj]))[0]); L.append(revol([(0,.009),(.010,.0075),(.016,.004),(.024,.0035),(.026,0)],p,n,[0,1,0],18,'aco'))
    L+=rebite([p+n*.009],[n],.0055,'latao')
    q=G.p(np.array(g_(-52,52)),np.array([tj]*2),.012); L+=rebite(q,q-G._i(G.ex,np.array([tj]*2)),.0045,'latao')
    for x in L:
        x.osso=None; x.pesos=np.zeros((len(x.P),len(D.ossos))); x.pesos[:,D.io['thigh_l']]=.5; x.pesos[:,D.io['calf_l']]=.5
    feito(par(*L),'joelheira_placa',esconde=False)
@peca
def grevas():
    tj=.5; L=[]; f=placa(G,g_(-100,100),(.60,.93),nu=15,nv=12,off=.013,relevo=lambda u,v:.006*np.exp(-((u-.5)/.035)**2)*(1-v)**.3+.004*np.sin(PI*v),rolo=.002,osso='calf_l'); b=placa(G,g_(104,256),(.60,.93),nu=11,nv=10,off=.013,rolo=.002,osso='calf_l'); L+=[f,b]
    for t in(.67,.86): th=g_(*np.linspace(95,265,14)); P=G.p(np.array(th),np.full(14,t),.0185); L.append(correia(P,P-G._i(G.ex,np.full(14,t)),.018,.003,0,'couro',osso='calf_l'))
    L+=[[setattr(x,'osso','calf_l'),x][1] for x in rebite(np.concatenate([G.p(np.array(g_(-92,92,-92,92)),np.array([.63,.63,.90,.90]),.0165)]),np.concatenate([G.p(np.array(g_(-92,92,-92,92)),np.array([.63,.63,.90,.90]),.1)-G.p(np.array(g_(-92,92,-92,92)),np.array([.63,.63,.90,.90]),0)]),.0045)]
    feito(par(*L),'grevas')
@peca
def coxotes(): L=[placa(G,g_(-95,110),(.10,.40),nu=15,nv=10,off=.024,relevo=lambda u,v:.004*np.exp(-((u-.5)/.03)**2)+.004*np.sin(PI*v),rolo=.002,osso='thigh_l')]+[correia(G.p(np.array(g_(*np.linspace(105,270,14))),np.full(14,t),.03),G.p(np.array(g_(*np.linspace(105,270,14))),np.full(14,t),.1)-G.p(np.array(g_(*np.linspace(105,270,14))),np.full(14,t),0),.02,.003,0,'couro',osso='thigh_l') for t in(.17,.33)]; feito(par(*L),'coxotes',esconde=False)
# ================= pés e mãos =================
@peca
def botas_curtas(): feito([mhclo(M,'suits02','rehmanpolanski_viking_boots','couro','couro',4200,pe=True)],'botas_curtas')
@peca
def botas_altas(): feito([mhclo(M,'shoes01','culturalibre_male_boots','couro','couro',4600,pe=True)],'botas_altas')
@peca
def sapatos(): feito([mhclo(M,'shoes01','toigo_ankle_boots_male','couro_grao','couro',2600,pe=True)],'sapatos')
@peca
def forro_bota():
    # couro por dentro do bico: a bota convertida tem furos no peito do pé
    Rf=Radial(M,[J['foot_l']+[0,-.01,-.03],J['ball_l']+[0,.0,.0],J['ball_l']+[0,-.008,.065]],frente=(0,1,0),nt=40,malha='B',rmax=.085,suave=(1.5,2))
    c=placa(Rf,g_(-135,135),(.05,.93),'couro_grao','couro',nu=22,nv=16,off=.0045,esp=.001,borda=.002)
    feito(par(c),'forro_bota',esconde=False)
@peca
def luvas(): feito([mhclo(M,'gloves01','toigo_gloves_short','couro_grao','couro',3600)],'luvas')
A_=E['braco']
@peca
def bracais_couro():
    t0,t1=.60,.93; L=[placa(A_,g_(-140,170),(t0,t1),'couro','couro',nu=20,nv=9,off=.013,esp=.003,faixa=(.012,0),faixa_can='couro2',osso='lowerarm_l')]
    for t in(.67,.76,.85): th=np.array(g_(*np.linspace(-165,195,25))); P=A_.p(th,np.full(25,t),.0175); N=P-A_._i(A_.ex,np.full(25,t)); L.append(correia(P,N,.014,.0025,0,'couro2',osso='lowerarm_l')); i=12; L+=[[setattr(x,'osso','lowerarm_l'),x][1] for x in fivela(P[i],P[i+1]-P[i-1],N[i],.019)[:1]]
    feito(par(*L),'bracais_couro')
@peca
def bracais_aco():
    L=[placa(A_,g_(-60,240),(.58,.93),nu=20,nv=10,off=.016,relevo=lambda u,v:.004*np.exp(-((u-.5)/.03)**2)+.005*(v<.12),rolo=.002,faixa=(.011,3),osso='lowerarm_l')]+[correia(A_.p(np.array(g_(*np.linspace(230,310,9))),np.full(9,t),.018),A_.p(np.array(g_(*np.linspace(230,310,9))),np.full(9,t),.1)-A_.p(np.array(g_(*np.linspace(230,310,9))),np.full(9,t),0),.016,.003,0,'couro',osso='lowerarm_l') for t in(.68,.84)]
    te=.5; L.append(placa(A_,g_(100,260),(.42,.56),nu=11,nv=8,off=.026,relevo=lambda u,v:.014*np.sin(PI*u)*np.sin(PI*v),rolo=.002,osso='lowerarm_l')); feito(par(*L),'bracais_aco')
O_=Radial(M,[M.J['upperarm_l']-[.075,-.03,0],M.J['upperarm_l']+[.02,0,0],M.J['lowerarm_l']],nt=60,rmax=.12,suave=(3,3))
def _ombro(cam,can,n=4,larg=(-55,215),off=.036,faixa=None,rolo=.002,t0=.02,dt=.15,**k):
    L=[]
    for i in range(n):
        a=t0+i*dt*.72; L.append(placa(O_,g_(larg[0]+i*6,larg[1]-i*6),((lambda u,a=a,i=i:a-(.06*np.sin(PI*u) if i==0 else 0)),(lambda u,a=a:a+dt+.02*np.sin(PI*u))),cam,can,nu=16,nv=6 if i else 8,off=off-i*.0032,esp=.0025,rolo=rolo,faixa=faixa,relevo=lambda u,v,i=i:(.006*np.sin(PI*u)*(1-v) if i else .004*np.sin(PI*v)),osso='upperarm_l' if i else None,**k))
        if not i: L[-1].osso='clavicle_l' if n>2 else 'upperarm_l'
        P=O_.p(np.array(g_(larg[0]+i*6+9,larg[1]-i*6-9)),np.array([a+dt*.55]*2),off-i*.0032+.004); L+=[[setattr(x,'osso',L[-1 if False else -1].osso if False else ('upperarm_l' if i else ('clavicle_l' if n>2 else 'upperarm_l'))),x][1] for x in rebite(P,P-O_._i(O_.ex,np.array([a+dt*.55]*2)),.0045)]
    return L
@peca
def ombreiras_aco(): feito(par(*_ombro('aco','metal',3,(-35,180),.056,(.010,3),.0022,faixa_can='detalhe')),'ombreiras_aco',esconde=False)
@peca
def ombreiras_couro(): feito(par(*_ombro('couro','couro',3,(-30,190),.037,(.012,0),0,faixa_can='couro2')),'ombreiras_couro',esconde=False)
# ================= cintura =================
@peca
def cinto_simples(): feito(cinto(M,1.03,.04,.030),'cinto_simples',esconde=False)
def _q(y,ang,off): p=E['tronco']; t=np.array([(y-p.ex[0][1])/(p.ex[-1][1]-p.ex[0][1])]); th=np.array([ang*PI/180]); q=p.p(th,t,off)[0]; q[1]=y; n=np.array([np.sin(th[0]),0,np.cos(th[0])]); return q,n,np.array([n[2],0,-n[0]])
def faca(ang,c=1.0):
    q,n,t=_q(1.0,ang,.036); Y=un(np.array([0,-1.,0])+n*.10); L=[revol([(0,0),(.022,0),(.023,.012),(.019,.11*c),(.008,.19*c),(0,.20*c)],q,Y,t,10,'couro','couro2',fz=.42)]
    L.append(revol([(0,0),(.024,.002),(.024,.012),(0,.014)],q-Y*.010,Y,t,10,'latao','metal',fz=.55))
    L.append(revol([(0,0),(.0095,0),(.0085,.055),(.013,.064),(.012,.078),(0,.082)],q-Y*.008,-Y,t,8,'madeira','couro2',fz=.8))
    L+=rebite([q+Y*.02+n*.012,q+Y*.17*c+n*.008],[n,n],.0055,'latao'); return L
@peca
def cinto_bolsas(): L=cinto(M,1.03,.048,.030,tipo='quadrada'); q,n,t=_q(1.01,-48,.028); L+=bolsa(q,n,t,.105,.115,.045); q,n,t=_q(1.01,62,.028); L+=bolsa(q,n,t,.075,.085,.035,can='couro'); L+=faca(100,.95); q,n,t=_q(1.0,-95,.032); L+=bolsa(q,n,t,.06,.075,.032); feito(L,'cinto_bolsas',esconde=False)
@peca
def cinto_cavaleiro(): L=cinto(M,1.035,.05,.040,can='couro2',cam_f='latao',tipo='quadrada'); q,_=_volta(1.035,.0455); i=[k for k in range(0,56,3) if abs(k-28)>4]; L+=rebite(q[i],_volta(1.035,.045)[1][i],.007); L+=faca(78,1.15); b,n,t=_q(1.01,-70,.032); L+=bolsa(b,n,t,.085,.095,.038); feito(L,'cinto_cavaleiro',esconde=False)
# ================= cabeça =================
@peca
def capuz_cima(): _capuz('capuz_cima','donitz_monk_robe_hood')
@peca
def capuz_baixo(): _capuz('capuz_baixo','donitz_monk_robe_hood_off')
def _manto(barra=1.27,manga=.24,cam='la',can='pano2',folga=.043,**k): t=tr(sobre=[k.pop('base',.032)],dc=.005,manga=manga,barra=barra,folga=folga,manga_folga=.036,comp=1.0,cinto=None,cam=cam,can=can,gola=(.07,.05,-.01),rig=10,dobra=.8,quadros=22,**k); t.pesos=None; return t
def _capuz(nome,o): h=mhclo(M,'suits02',o,'la','pano2',2600,mexe=lambda P:np.where((P[:,1:2]>1.45),P+np.array([0,.03,-.016])*ss(1.45,1.62,P[:,1])[:,None],P)+([0,0,0] if 'down' not in o else [0,.012,-.01])); t=_manto(); feito([h,t,bainha(t,faixa=(.016,7),faixa_can='pano2')],nome,alvo=5200)
C0=np.array([0,M.J['Head'][1]+.085,M.J['Head'][2]+.012])
def casco(f,cam='aco',can='metal',n=36,v0=.0,v1=1.,m=14,esp=.0025,corte=None,beira=True,**k):
    """casco em volta da cabeça: f(th,v)->(raio x, raio z, altura) com v=0 topo e v=1 beira"""
    th=np.linspace(-PI,PI,n+1); V=np.linspace(0,1,m)**.9; V=V*(v1-v0)+v0; L=[]
    def P(th,v,e=0): rx,rz,h=f(th,v); return C0+np.stack([np.sin(th)*(rx-e),h-(e if False else 0),np.cos(th)*(rz-e)],-1)
    T,W=np.meshgrid(th,V); Q=P(T,W); 
    if beira: Q=np.concatenate([Q,P(T[-1:],W[-1:],esp*.5)-[0,esp*.4,0],P(T[-1:],W[-1:],esp),P(T[-1:],W[-1:]*.93+v0*.07,esp)]); 
    s=np.r_[0,np.cumsum(np.linalg.norm(np.diff(Q[:,n//2],axis=0),axis=1))]; c=grade(Q,np.stack([np.broadcast_to(th*.1,Q.shape[:2]),np.broadcast_to(s[:,None],Q.shape[:2])],-1),cam,can,fecha=True,osso='Head',amarra='B',**k); F=c.F; nn=np.cross(c.P[F[:,1]]-c.P[F[:,0]],c.P[F[:,2]]-c.P[F[:,0]]); 
    if (nn*(c.P[F].mean(1)-C0)).sum()<0: c.tri=c.tri[:,::-1]
    return c
cab=lambda L:[[setattr(x,'osso','Head'),setattr(x,'amarra','B'),x][2] for x in ESQ(L)]
def _domo(rx=.098,rz=.122,h=.135,p=1.7,b=-.02): return lambda th,v:(rx*np.sin(np.clip(v,0,1)*PI/2)**(1.),rz*np.sin(np.clip(v,0,1)*PI/2),b+(h-b)*np.cos(np.clip(v,0,1)*PI/2)**(2/p))
def _aroelmo(y,rx,rz,larg=.02,k=6,off=.002,cam='enfeite'): th=np.linspace(-PI,PI,49)[:-1]; P=C0+np.stack([np.sin(th)*(rx+off),0*th+y,np.cos(th)*(rz+off)],1); return correia(P,(P-C0)*[1,0,1],larg,.003,k,'metal',cam,fecha=True)
def justa(q,off):
    q=np.asarray(q,float); p,_,fi=trimesh.proximity.closest_point(M.B,q); n=M.B.face_normals[fi]; n=n*np.where((n*(p-(C0+[0,-.04,0]))).sum(1)<0,-1,1)[:,None]; return p+n*off,n
def jugular(off=.006,topo=.0,larg=.011):
    # da têmpora, à frente da orelha, por baixo do queixo até o outro lado
    K=np.array([[.090,topo,.016],[.082,-.050,.028],[.062,-.092,.055],[.032,-.122,.082],[0,-.132,.090]]); K=np.r_[K,(K[:-1]*[-1,1,1])[::-1]]; u=np.linspace(0,len(K)-1,41); Q=C0+np.stack([np.interp(u,np.arange(len(K)),K[:,i]) for i in range(3)],1)
    P,N=justa(Q,off); P=nd.gaussian_filter1d(P,1.2,axis=0,mode='nearest'); N=un(nd.gaussian_filter1d(N,2,axis=0,mode='nearest')); L=[correia(P,N,larg,.0022,0,'couro2')]
    i=9; L+=fivela(P[i],P[i+1]-P[i-1],N[i],larg*1.25)[:1]; return L
def recorta(c,f):
    P=c.P[c.rv]; P2,F2,(uv,)=corta(P,c.tri,f(P),(c.uv,)); d=Comp(P2,np.arange(len(P2)),uv,F2,'aco','metal',amarra='B'); d.cam=np.full(len(P2),c.cam[0]); d.can=np.full(len(P2),c.can[0]); return d
@peca
def coifa_malha():
    B=D.tri; P0,F0,u=limpa(M.P,B[(M.P[B].mean(1)[:,1]>1.36)]); P0,F0,_=subdiv(*limpa(alisa(P0,F0,6,.6),F0)[:2]) if False else (P0,F0,0); R=E['cabeca']; th=np.linspace(-PI,PI,45); t=np.linspace(.0,.985,26); T,V=np.meshgrid(th,t); 
    Rr=Radial(M,[M.J['neck_01']+[0,-.0,.015],M.J['Head']+[0,.03,.0],[0,M.alt,M.J['Head'][2]+.01]],nt=60,malha='B',rmax=.13,suave=(4,4),convexo=.85); Q=Rr.p(T,V,.012); top=Q[-1].mean(0)+[0,.004,0]; Q=np.concatenate([Q,(Q[-1:]*.5+top*.5)+[0,.004,0],np.repeat(top[None,None],45,1)]); s=np.r_[0,np.cumsum(np.linalg.norm(np.diff(Q[:,22],axis=0),axis=1))]; c=grade(Q,np.stack([np.broadcast_to(Rr.u(th),Q.shape[:2]),np.broadcast_to(-s[:,None],Q.shape[:2])],-1),'malha','metal',fecha=True); F=c.F; nn=np.cross(c.P[F[:,1]]-c.P[F[:,0]],c.P[F[:,2]]-c.P[F[:,0]]); ce=[0,1.6,.03]
    if (nn*(c.P[F].mean(1)-ce)*[1,.2,1]).sum()<0: c.tri=c.tri[:,::-1]
    c=Comp(c.P,c.rv,c.uv,c.tri,'malha','metal',amarra='B'); d=np.sqrt((c.P[:,0]/.062)**2+((c.P[:,1]-(C0[1]-.045))/.088)**2); f=np.where(c.P[:,2]>.05,(d-1)*.06,.05); X=np.zeros((len(c.P),2)); X[c.rv]=c.uv; X[c.rv[c.rv%44==0]]*=1; F3,=[c.F]; f=np.where(np.abs(f)<1e-6,1e-6,f); rr=trimesh.ray.ray_pyembree.RayMeshIntersector(trimesh.Trimesh(c.P,c.F,process=False)); c=recorta(c,lambda P:np.where(P[:,2]>.045,np.sqrt((P[:,0]/.062)**2+((P[:,1]-(C0[1]-.045))/.088)**2)-1,.05)); a=np.linspace(0,2*PI,49)[:-1]; o=np.c_[np.cos(a)*.0635,C0[1]-.045+np.sin(a)*.0895,0*a+.6]; l,ir,_=rr.intersects_location(o,np.repeat([[0,0,-1.]],48,0),multiple_hits=False); l=l[np.argsort(ir)]; l[:,2]=nd.gaussian_filter1d(l[:,2],1.5,mode='wrap'); orla=correia(l+[0,0,.003],np.c_[np.cos(a)*.3,np.sin(a)*.3,0*a+1],.013,.0045,0,'couro',fecha=True,amarra='B'); t=_manto(1.30,.2,'malha','metal',.036); t.macro=.2; feito([c,orla,t,bainha(t,larg=.008)],'coifa_malha',alvo=5200,margem=.045)
@peca
def elmo_nasal():
    c=casco(_domo(.099,.123,.155,1.45,-.01)); L=[c,_aroelmo(-.004,.099,.123,.026)]; s=np.linspace(0,1,9)
    N=C0+np.c_[0*s,-.0-s*.075,.128+.010*np.sin(s*2.2)]; w=correia(N,np.repeat([[0,.1,1.]],9,0),.024,.003,6,'metal'); w.cam[:]=CAM['aco']; w.uv[:,1]*=.03*8; L.append(w)
    for a in(0,90,180,270): v=np.linspace(.08,1,10); f=_domo(.1005,.1245,.157,1.45,-.01); x,z,h=f(0,v); t=a*PI/180; P=C0+np.c_[np.sin(t)*x,h,np.cos(t)*z]; L.append(correia(P,un(P-C0+[0,.02,0]),.018,.0025,6,'metal'))
    L+=[revol([(.010,0),(.007,.006),(.003,.014),(0,.018)],C0+[0,.152,0],[0,1,0],[1,0,0],8,'aco')]; feito(cab(L),'elmo_nasal',serve=['humano','elfo','anao','banshee','celestial'],esc_min=C0[1]+.01)
@peca
def chapeu_ferro():
    f0=_domo(.095,.117,.128,1.9,.0)
    def f(th,v): a=np.clip(v/.64,0,1); x,z,h=f0(th,a); b=np.clip((v-.64)/.36,0,1); return x+b*.045,z+b*.048,h-b**1.2*.030
    L=[casco(f,m=20,n=44),_aroelmo(.009,.096,.118,.022)]; th=np.linspace(-PI,PI,49)[:-1]; t=th; L.append(correia(C0+np.stack([np.sin(t)*.1405,0*t-.030,np.cos(t)*.165],1),np.stack([np.sin(t),0*t+.45,np.cos(t)],1),.007,.003,6,'metal',fecha=True)); L[-1].cam[:]=CAM['aco']
    for a0 in(0,180): v=np.linspace(.04,1,10); x,z,h=f0(0,v); r=a0*PI/180; P=C0+np.c_[np.sin(r)*x,h,np.cos(r)*(z+.001)]; L.append(correia(P,un(P-C0+[0,.02,0]),.014,.002,6,'metal'))
    a=np.arange(16)/16*2*PI; n=np.c_[np.sin(a),0*a,np.cos(a)]; L+=rebite(C0+n*[.098,1,.120]+[0,.009,0],n,.005,'latao')
    feito(cab(L),'chapeu_ferro',serve=['humano','elfo','anao','banshee','celestial'],esc_min=C0[1]+.01)
@peca
def chapeu_feltro():
    f0=_domo(.100,.122,.115,2.3,.01)
    def f(th,v): a=np.clip(v/.5,0,1); x,z,h=f0(th,a); b=np.clip((v-.5)/.5,0,1); return x*(1+.04*np.sin(th*3+a*3))+b*.085,z+b*(.10+.02*np.cos(th)),h-.012*np.exp(-((a)/.3)**2)-b*.018+b*b*.022*np.sin(th*2+.7)+b*.014*np.cos(th)
    c=casco(f,'la','pano2',m=18,esp=.004); feito(cab([c,_aroelmo(.018,.101,.123,.016,0,.002)])[:1]+cab([[setattr(x:=_aroelmo(.018,.103,.125,.014,0,.002),'can',np.full(len(x.rv),2)),x][1]]),'chapeu_feltro',esc_min=C0[1]+.03)
# ================= costas =================
def _gola_capa(barra=1.345,manga=.1,**k): t=_manto(barra,manga,folga=.05,base=.038,**k); return [t,bainha(t,rolo=.003,faixa=(.016,7),faixa_can='pano2')]
def _broche(z=.052):
    L=[]
    for s in(1,-1): m=trimesh.proximity.closest_point(M.T,[[s*.075,1.425,.12]])[0][0]; L+=[revol([(.0,.008),(.010,.007),(.013,.003),(.019,.003),(.022,.0),(.021,-.008)],m+[0,.004,z],[0,.25,1],[1,0,0],16,'latao',rig=True)]
    s_=np.linspace(-1,1,14); m=trimesh.proximity.closest_point(M.T,np.c_[s_*.07,1.425+0*s_,.12+0*s_])[0]+[0,0,z+.003]; m[:,1]-=.02*(1-s_**2); m[:,2]=np.linspace(m[0,2],m[-1,2],14)+.003*(1-s_**2); L.append(correia(m,np.repeat([[0,.2,1.]],14,0),.012,.005,4,'detalhe')); return L
@peca
def capa_pesada(): feito(_gola_capa()+_broche(),'capa_pesada',panos=[capa_pano(M,.13,.40,'la','pano2',15,15,rasga=.05)],esconde=False,alvo=2600)
@peca
def capa_curta(): feito(_gola_capa()+_broche(),'capa_curta',panos=[capa_pano(M,.62,.30,'la','pano2',10,13,rasga=.03,recuo=.05)],esconde=False,alvo=2600)
@peca
def aljava_costas():
    X=un(np.array([-.42,.9,0.])); b=np.array([.10,1.02,-.165]); L=[revol([(.0,0),(.036,.0),(.040,.006),(.040,.02),(.041,.022),(.047,.40),(.050,.402),(.052,.425),(.050,.43),(.046,.425),(.044,.38)],b,X,[0,0,1],16,'couro','couro',osso='spine_03')]; Z=np.array([0,0,1.])
    for h in(.05,.21,.40): a=np.linspace(0,2*PI,25)[:-1]; r=.041+.006*h/.4+.001; S_=np.cross(X,Z); P=b+X*h+np.outer(np.cos(a)*r,Z)+np.outer(np.sin(a)*r,S_); L.append(correia(P,P-b-X*h,.022,.003,0,'couro2',fecha=True,osso='spine_03'))
    rg=np.random.default_rng(2)
    for i in range(11):
        a=rg.uniform(0,6.28);r=rg.uniform(.004,.034); p=b+X*.30+Z*np.cos(a)*r+S_*np.sin(a)*r; d=un(X+Z*np.cos(a)*r*1.5+S_*np.sin(a)*r*1.5); h=rg.uniform(.22,.27); L.append(revol([(.0035,0),(.0035,h),(.0045,h+.002),(.0045,h+.014),(.001,h+.013)],p,d,Z,5,'madeira','detalhe',osso='spine_03'))
        for k in range(3): t=a+k*2.094; e=np.cos(t)*Z+np.sin(t)*S_; e=un(e-(e@d)*d); q=p+d*(h-.085); Q=np.array([[q+e*.0035,q+d*.07+e*.0035],[q+e*.010+d*.012,q+d*.078+e*.015]]); L.append(grade(Q,np.array([[[0,0],[.07,0]],[[0,.012],[.07,.012]]]),'linho','forro',osso='spine_03'))
    L+=banda(M,[.12,1.45,0],[-.17,1.05,0],.036,.035,fiv=.45); feito(L,'aljava_costas',esconde=False)
# ================= mago =================
@peca
def manto_mago():
    t=tr(manga=.93,barra=1.0,folga=.026,manga_folga=.02,comp=1.05,desce_manga=1.12,cinto=1.03,cam='la',gola=(.07,.10,.0),roda=.0,semente=11); G2=lambda V:np.maximum(V,0); s=A_
    m=tubo(s,.62,1.0,'la','pano',28,9,off=lambda v:.02+.022*v**1.6,forma=lambda T,V:.03*V**1.5*(np.cos(T)*.0+np.clip(-np.sin(T),0,1)),faixa=(.028,1)); m2=m.espelha()
    p1=painel(M,(.12,2*PI-.12),1.045,.10,.034,.15,13,25,'la','pano',amp=.018,dobras=7,borda=(.05,1),grupo='saia'); feito([t,bainha(t,larg=.01,so=lambda q:q[:,1].mean()>1.3,faixa=(.03,1)),m,m2],'manto_mago',panos=[p1],alvo=6500,esc_min=1.0)
@peca
def estola(): feito([],'estola',panos=[painel(M,(-.36,.36),1.05,.24,.045,.10,10,5,'brocado','pano2',borda=(.03,3),grupo='frente')],esconde=False)
# ================= prisioneiro =================
@peca
def algemas():
    L=[]
    for R,t,o,b in((A_,.93,.006,'lowerarm_l'),(G,.955,.008,'calf_l')):
        q=tubo(R,t-.06 if R is A_ else t-.045,t,'ferro','metal',24,4,off=o+.004,esp=.004,bainha=.012,rolo=.002,osso=b); L.append(q); P=R.p(np.array(g_(170,190)),np.array([t-.03]*2),o+.007); L+=[[setattr(x,'osso',b),x][1] for x in rebite(P,P-R._i(R.ex,np.array([t-.03]*2)),.006,'ferro')]; p=R.p(np.array(g_(90)),np.array([t-.028]),o+.016)[0]; n=un(p-R._i(R.ex,np.array([t-.028]))[0]); T=un(np.cross(n,[0,0,1])); el=lambda P0,X,Y,Z:aro(P0,X,Y,Z,lambda a:(np.cos(a)*.015,np.sin(a)*.010,.0032),12,'ferro',osso=b)
        d=np.array([0,-1,0.]); 
        for i in range(5): c=p+d*(.021*i); L.append(el(c,d,(n if i%2 else np.cross(d,n)),un(np.cross(d,(n if i%2 else np.cross(d,n))))))
    feito(par(*L),'algemas',esconde=False)
# ================= segunda leva =================
CAB=['humano','elfo','anao','banshee','celestial']; TES=CAB+['satiro','demonio','harpia','naga','sereia','centauro']
def tufos(c,n=500,comp=.035,larg=.008,semente=0,cam='pele',can='pano2',desce=(0,-1,0)):
    """mechas de pelo espetadas na superfície"""
    rg=np.random.default_rng(semente); F=c.F; ar=np.linalg.norm(np.cross(c.P[F[:,1]]-c.P[F[:,0]],c.P[F[:,2]]-c.P[F[:,0]]),axis=1); f=rg.choice(len(F),n,p=ar/ar.sum()); w=rg.dirichlet([1,1,1],n); p=(c.P[F[f]]*w[...,None]).sum(1); N=un((c.N()[F[f]]*w[...,None]).sum(1)); d=np.array(desce,float)+rg.normal(0,.35,(n,3)); d=un(d-(d*N).sum(1,keepdims=True)*N); s=np.cross(N,d); L=comp*rg.uniform(.6,1.4,n)[:,None]; W=larg*rg.uniform(.6,1.3,n)[:,None]
    Q=np.stack([p-s*W-N*.004,p+s*W-N*.004,p+d*L*.5+N*L*.28-s*W*.8,p+d*L*.5+N*L*.28+s*W*.8,p+d*L+N*L*.22],1).reshape(-1,3); i=np.arange(n)[:,None]*5; T=np.concatenate([i+[0,2,1],i+[1,2,3],i+[2,4,3]]); u0=rg.random((n,1,2))*.3; uv=(u0+np.stack([np.c_[-W,0*L],np.c_[W,0*L],np.c_[-W,L*.5],np.c_[W,L*.5],np.c_[0*W,L]],1)).reshape(-1,2); r=Comp(Q,np.arange(len(Q)),uv,T,cam,can); r.gasto=np.tile([0,0,.3,.3,.9],n).astype(float); r.pesos=c.pesos; 
    if c.pesos is not None: k=cKDTree(c.P).query(Q)[1]; r.pesos=c.pesos[k]
    r.osso=c.osso; r.dens=9; return r
def folhas(P,N,Dn,comp,larg,cam='pele',can='pano',curva=.25,**k):
    """penas/tiras em folha: P base, N para fora, Dn direção"""
    L=[]
    for p,n,d,c,l in zip(P,N,Dn,comp,larg):
        n=un(n);d=un(d-(d@n)*n);s=np.cross(n,d); v=np.array([0,.25,.6,.88,1.]); w=np.array([.55,.95,1.,.6,.05])*l*.5; g=np.array([[p+d*c*a+n*(curva*c*(a-a*a)+.002)+s*b*x+n*(0 if x else l*.08) for x in(-1,0,1)] for a,b in zip(v,w)]); q=grade(g,np.stack([np.repeat((w[:,None]*[-1,0,1])[None],1,0)[0],np.repeat((v*c)[:,None],3,1)],-1),cam,can,**k); F=q.F
        if (np.cross(q.P[F[:,1]]-q.P[F[:,0]],q.P[F[:,2]]-q.P[F[:,0]])@n).sum()<0: q.tri=q.tri[:,::-1]
        L.append(q)
    r=junta(L); r.osso=k.get('osso'); return r
def saiafy(L,hip=1.0):
    for x in ESQ(L): x.pesos=pesos_saia(M,x.P,hip)
    return ESQ(L)
@peca
def panos_pe():
    L=[mhclo(M,'shoes01','toigo_ankle_boots_male','linho','pano',2000,pe=True)]; Rf=Radial(M,[J['foot_l']+[0,.0,-.02],J['ball_l']+[0,.03,.03]],frente=(0,1,0),nt=30,malha='B',rmax=.09,suave=(2,2)); W=[]
    for t in(.25,.5,.75): th=np.linspace(-PI,PI,21)[:-1]; P=Rf.p(th+0*t,t+.10*np.sin(th),.013); W.append(correia(P,P-Rf._i(Rf.ex,np.full(20,t)),.026,.002,7,'pano2',fecha=True))
    for t in(.88,.93): th=np.linspace(-PI,PI,21)[:-1]; P=G.p(th,t+.02*np.sin(th),.014); W.append(correia(P,P-G._i(G.ex,np.full(20,t)),.022,.003,7,'pano2',fecha=True))
    feito(L+par(*W),'panos_pe')
T_=E['tronco']; ty=lambda y:(np.asarray(y)-T_.ex[0][1])/(T_.ex[-1][1]-T_.ex[0][1])
def _peito(cam,can,off,faixa=None,faixa_can='couro2',quilha=.0,y0=1.035,rolo=.0025,esp=.004,**k):
    fr=placa(T_,g_(-84,84),(lambda u:ty(1.415-.055*np.exp(-((u-.5)/.17)**2)-.12*ss(.34,.5,np.abs(u-.5))),lambda u:ty(y0-.03*np.cos((u-.5)*PI)**2)),cam,can,nu=22,nv=20,off=off,esp=esp,rolo=rolo,faixa=faixa,faixa_can=faixa_can,relevo=lambda u,v:.010*np.exp(-((v-.32)/.22)**2)*np.cos((u-.5)*PI)+quilha*np.exp(-((u-.5)/.035)**2)*(1-v*.3),**k)
    ba=placa(T_,g_(96,264),(lambda u:ty(1.43-.02*np.exp(-((u-.5)/.2)**2)-.12*ss(.34,.5,np.abs(u-.5))),lambda u:ty(y0)),cam,can,nu=18,nv=16,off=off,esp=esp,rolo=rolo,faixa=faixa,faixa_can=faixa_can,**k); return [fr,ba]
def _lados(off,can='couro2',ys=(1.10,1.17,1.24)):
    L=[]
    for y in ys: th=np.array(g_(*np.linspace(68,112,8))); P=T_.p(th,np.full(8,ty(y)),off); N=P-T_._i(T_.ex,np.full(8,ty(y))); L.append(correia(P,N,.020,.003,0,can)); L+=fivela(P[2],P[3]-P[1],N[2],.024)[:1]
    z=np.linspace(0,1,10); a=M.T; 
    q=np.c_[np.linspace(.115,.118,10),np.zeros(10),mix(.085,-.075,z)]; rr=trimesh.ray.ray_pyembree.RayMeshIntersector(a); l,ir,_=rr.intersects_location(q+[0,1.7,0],np.repeat([[0,-1,0]],10,0),multiple_hits=False); P=l[np.argsort(ir)]+[0,off*.9,0]; P=nd.gaussian_filter1d(P,1.,axis=0,mode='nearest'); L.append(correia(P,np.repeat([[.25,1,0]],10,0),.045,.004,0,can)); return par(*L)
@peca
def peitoral_couro(): p=_peito('couro','couro',.024,(.018,0),esp=.004); feito(p+_lados(.030)+rebite(ESQ([[T_.p(np.array(g_(a)),np.array([ty(y)]),.031)[0]] for a in(-70,70) for y in(1.08,1.14,1.20)]),[[np.sin(a*PI/180),0,np.cos(a*PI/180)] for a in(-70,70) for y in range(3)],.006)+[x for y,r in((1.27,.030),) for n_ in[np.array([0,0,1.])] for p_ in[T_.p(np.array([0.]),np.array([ty(y)]),.038)[0]] for x in[revol([(0,.010),(r*.35,.009),(r*.55,.004),(r*.85,.005),(r,.0),(r,-.006)],p_,n_,[1,0,0],20,'latao','detalhe')]+rebite(p_+np.array([[np.cos(a)*.045,np.sin(a)*.045,-.001] for a in np.arange(8)*PI/4]),[n_]*8,.0055,'latao')],'peitoral_couro',esc_min=1.0,margem=.03)
@peca
def peitoral_placas():
    p=_peito('aco','metal',.040,None,quilha=.010,y0=1.12,rolo=.003,esp=.003); L=p+_lados(.047,'couro',(1.17,1.24))
    for i in range(3): L.append(placa(T_,g_(-100+i,100-i),(ty(1.135-i*.042),ty(1.082-i*.042)),nu=18,nv=5,off=.036-.001*i,rolo=.0018,esp=.003,relevo=lambda u,v:.006*np.exp(-((u-.5)/.04)**2))); L.append(placa(T_,g_(104,256),(ty(1.135-i*.042),ty(1.082-i*.042)),nu=14,nv=5,off=.036-.001*i,rolo=.0018,esp=.003))
    # escarcelas
    B=E['baixo']; tb=lambda y:(B.ex[0][1]-y)/(B.ex[0][1]-B.ex[-1][1])
    for i in range(3): c=placa(B,g_(12,76),(tb(1.0-i*.055),tb(.93-i*.055)),nu=11,nv=5,off=.045+.004*i,rolo=.0018,esp=.003); c.pesos=pesos_saia(M,c.P,1.0); L.append(c); L.append(c.espelha())
    feito(L,'peitoral_placas',esc_min=1.02,margem=.03)
def _escamado(nome,sobre): 
    t=tr(manga=.3,barra=.72,folga=.034,comp=1.0,cinto=1.03,roda=.05,sobre=sobre,dc=.007,cam='escama',can='metal',gola=(.075,.07,.01),cava=_cava(x=.195),pregas=(4,.003),rig=40,dobra=15,quadros=12,liso=3); t.macro=.2; feito([t,bainha(t,rolo=.003,faixa=(.022,0),faixa_can='couro')],nome,alvo=4200,esc_min=.98)
@peca
def lamelar(): _escamado('lamelar',['gambeson'])
@peca
def escamas_torso(): _escamado('escamas_torso',None)
@peca
def sobrecota_brocado(): _sobre('sobrecota_brocado',.42,cam='brocado',faixa=(.03,3),pregas=(8,.02),sobre=['camisa_linho'],semente=12)
@peca
def manoplas_aco():
    L=[]; ga=mhclo(M,'gloves01','toigo_gloves_short','couro_grao','couro',2400); W=[]
    W.append(tubo(A_,.80,.985,'aco','metal',26,6,off=lambda v:.016+.022*(1-v)**1.5,rolo=0,esp=.0025,bainha=.02,osso='lowerarm_l',faixa=None)); th=np.linspace(-PI,PI,27)[:-1]; P=A_.p(th,np.full(26,.80),.0385); W.append(correia(P,P-A_._i(A_.ex,np.full(26,.80)),.007,.004,6,'metal',fecha=True,osso='lowerarm_l')); W[-1].cam[:]=CAM['aco']
    h=J['hand_l']; m=J['middle_01_l']; ax=un(m-h); lat=un(J['index_01_l']-J['pinky_01_l']); lat=un(lat-(lat@ax)*ax); up=np.cross(ax,lat); up*=np.sign(up@np.array([1,.6,0])); Lh=np.linalg.norm(m-h)
    for i in range(3):
        a0=.02+i*.31; g=np.array([[h+ax*Lh*(a0+v*.40)+lat*u*(.043+.004*v)+up*(.026+.004*(2-i)*.6-.018*abs(u)**2.2+.002*np.sin(v*PI)-(.004 if v in(0,1.) else 0)) for u in np.linspace(-1,1,9)] for v in(0,.06,.5,.94,1.)]); W.append(orienta(grade(g,np.stack(np.meshgrid(np.linspace(-.043,.043,9),np.array([0,.06,.5,.94,1])*Lh*.4),-1),'aco','metal',osso='hand_l'),h))
    for f in('index','middle','ring','pinky'):
        for k in(1,2,3):
            a=J[f'{f}_0{k}_l']; b=J[f'{f}_0{k+1}_l'] if k<3 else a+(a-J[f'{f}_02_l'])*.9; d=un(b-a); s=un(lat-(lat@d)*d); u_=np.cross(d,s); u_*=np.sign(u_@up); r=.0118-.0012*k-(.0012 if f=='pinky' else 0); l=np.linalg.norm(b-a); g=np.array([[a+d*l*v+s*np.sin(t)*r+u_*np.cos(t)*(r+.001*(v<.2)) for t in np.linspace(-1.45,1.45,6)] for v in(-.08,.05,.55,.9)]); W.append(orienta(grade(g,np.stack(np.meshgrid(np.linspace(-.015,.015,6),np.array([-.08,.05,.55,.9])*l),-1),'aco','metal',osso=f'{f}_0{k}_l'),(a+b)/2-u_*.01))
    feito([ga]+par(*W),'manoplas_aco')
@peca
def braceletes(): L=[tubo(A_,t0,t1,'enfeite','metal',24,3,off=.007,esp=.002,bainha=.004,osso='lowerarm_l') for t0,t1 in((.86,.94),(.60,.64))]+[tubo(A_,.20,.25,'enfeite','metal',24,3,off=.007,esp=.002,bainha=.004,osso='upperarm_l')]; [c.uv.__setitem__((slice(None),1),(3.05+.9*(c.uv[:,1]-c.uv[:,1].min())/np.ptp(c.uv[:,1]))/8) for c in L]; feito(par(*L),'braceletes',esconde=False)
@peca
def punhos_linho():
    n=170; s=np.linspace(0,1,n); th=s*2*PI*7; t=.60+s*.37; P=A_.p(th,t,.010+.002*((s*7)%1)); c=correia(P,P-A_._i(A_.ex,t),.034,.002,7,'pano'); c.cam[:]=CAM['linho']; c.uv[:,1]*=.3; feito(par(c),'punhos_linho',esconde=False,alvo=3600)
# ---- cabeça
def _aba_olho(y=.0): pass
@peca
def elmo_fechado():
    def f(th,v): a=np.clip(v/.22,0,1);b=np.clip((v-.22)/.78,0,1); k=np.sin(a*PI/2)**.55; rx=.106*k*(1-.03*b); rz=.128*k*(1-.02*b)+.014*b*np.clip(np.cos(th),0,1)**2; return rx,rz,.135-.02*(a**4)-b*.262-.03*b*np.clip(np.cos(th),0,1)**2
    L=[casco(f,m=20,n=44)]; an=lambda y,larg,off=.002:[(lambda P:correia(P,(P-C0)*[1,0,1],larg,.003,6,'metal','enfeite',fecha=True))(C0+np.stack([np.sin(t)*(.1055+off),0*t+y,np.cos(t)*(.128+off+.006*np.clip(np.cos(t),0,1)**2)],1)) for t in[np.linspace(-PI,PI,49)[:-1]]]
    L+=an(.112,.018,-.001)+an(.030,.016)+an(-.030,.016); s=np.linspace(.118,-.150,14); L.append(correia(C0+np.c_[0*s,s,.1335+.010*np.clip((.05-s)/.15,0,1)],np.repeat([[0,0,1.]],14,0),.020,.004,6,'metal'))
    for sg in(1,-1):
        t=np.linspace(.12,1.05,10)*sg; P=C0+np.stack([np.sin(t)*.1075,0*t+.0005,np.cos(t)*.1335],1); q=correia(P,(P-C0)*[1,0,1],.013,.0012,0,'couro2'); q.cam[:]=CAM['couro_grao']; q.can[:]=CANAL['couro2']; q.gasto[:]=0; L.append(q)
        for i in range(4):
            for j in range(3): t=sg*(.25+.16*i+.05*(j%2)); p=C0+[np.sin(t)*.108,-.075-j*.018,np.cos(t)*.1385]; L.append(aro(p,[1,0,0],[0,1,0],[0,0,1],lambda a:(np.cos(a)*.003,np.sin(a)*.003,.0022),6,'couro_grao','couro2'))
    feito(cab(L),'elmo_fechado',serve=CAB,esc_min=C0[1]-.12)
HR=E['cabeca']; hy=lambda y:(np.asarray(y)-HR.ex[0][1])/(HR.ex[-1][1]-HR.ex[0][1])
@peca
def mascara_ferro():
    c=placa(HR,g_(-72,72),(lambda u:hy(C0[1]+.045-.02*np.abs(u-.5)),lambda u:hy(C0[1]-.125+.05*(np.abs(u-.5)*2)**2)),'ferro','metal',nu=20,nv=18,off=.012,esp=.003,rolo=.002,relevo=lambda u,v:.014*np.exp(-((u-.5)/.07)**2)*np.exp(-((v-.48)/.2)**2)+.005*np.exp(-((v-.14)/.06)**2)); L=[c]
    for s in(1,-1): p=HR.p(np.array(g_(s*19)),np.array([hy(C0[1]+.0)]),.0165)[0]; t=np.linspace(-1,1,7); P=np.array([HR.p(np.array(g_(s*19+a*11)),np.array([hy(C0[1]+.004-.004*a*a)]),.0168)[0] for a in t]); q=correia(P,P-HR._i(HR.ex,np.full(7,hy(C0[1]))),.013,.001,0,'couro2'); q.cam[:]=CAM['couro_grao']; q.gasto[:]=0; L.append(q)
    L+=rebite([HR.p(np.array(g_(a)),np.array([hy(C0[1]+y)]),.0155)[0] for a in(-62,62) for y in(-.05,0,.03)],[[np.sin(a*PI/180),0,np.cos(a*PI/180)] for a in(-62,62) for y in range(3)],.004,'ferro'); feito(cab(L),'mascara_ferro',serve=CAB+['demonio','satiro'],esconde=False)
@peca
def veu_rosto(): c=placa(HR,g_(-125,125),(lambda u:hy(C0[1]-.018-.012*np.cos((u-.5)*4*PI)*0-.018*np.abs(u-.5)),lambda u:hy(C0[1]-.18)),'linho','pano',nu=26,nv=12,off=.007,esp=.002,relevo=lambda u,v:.0035*np.sin(v*22+u*9)*np.sin(u*13)); feito([c],'veu_rosto',serve=CAB,esc_min=1.45)
@peca
def bacinete():
    def f(th,v):
        a=np.clip(v/.55,0,1); b=np.clip((v-.55)/.45,0,1); k=np.sin(a*PI/2)**.85
        return .108*k*(1-.04*b),.130*k*(1-.03*b)+.004*b,.178-.150*a**1.25-.138*b
    c=recorta(casco(f,m=34,n=72,beira=False),lambda P:np.maximum(np.where(P[:,1]>C0[1]-.045,np.sqrt((P[:,0]/.068)**2+((P[:,1]-C0[1]+.045)/.070)**2)-1,np.abs(P[:,0])/.068-1)*.06,(.035-P[:,2])*2)); c.osso='Head'
    zs=lambda x,y:.131*np.sqrt(max(1-(x/.108)**2,0))+.004
    K=[(.068,y) for y in np.linspace(-.108,-.05,6)]+[(.068*np.cos(a),-.045+.070*np.sin(a)) for a in np.linspace(0,PI,25)]+[(-.068,y) for y in np.linspace(-.05,-.108,6)]
    P=C0+np.array([[x,y,zs(x,y)] for x,y in K]); orla=correia(P,(P-C0)*[1,0,1],.012,.004,3,'metal'); L=[c,orla]
    a=np.arange(22)/22*2*PI; a=a[np.abs(np.angle(np.exp(1j*a)))>.75]; n=np.c_[np.sin(a),0*a,np.cos(a)]; L+=rebite(C0+n*[.108,1,.131]+[0,-.088,0],n,.0055,'latao')
    L.append(revol([(.012,0),(.008,.008),(.004,.022),(.007,.028),(0,.038)],C0+[0,.170,0],[0,1,0],[1,0,0],10,'latao','detalhe'))
    def g(th,v): return .104+.070*v**1.4,.128+.040*v**1.3,-.082-.135*v
    m=recorta(casco(g,'malha','metal',n=60,m=14,beira=False),lambda P:np.where(P[:,2]>.04,np.maximum(np.abs(P[:,0])-.064,(C0[1]-.118-P[:,1])),.05)); m.macro=.2
    feito(cab(L)+[m],'bacinete',serve=['humano','elfo','anao','banshee','celestial'],esc_min=C0[1]+.01,margem=.03)
@peca
def barbuta():
    # elmo de peça única com abertura em T: olhos e boca
    def f(th,v):
        a=np.clip(v/.5,0,1); b=np.clip((v-.5)/.5,0,1); k=np.sin(a*PI/2)**.85
        return .105*k*(1-.10*b+.12*b**3),.128*k*(1-.07*b+.08*b**3),.160-.165*a**1.4-.128*b
    yo=C0[1]-.036
    def corte(P):
        x=np.abs(P[:,0]); y=P[:,1]; h=np.maximum(x-.060,np.abs(y-yo)-.017); vt=np.maximum(x-.019,y-yo)
        return np.where(P[:,2]>.04,np.minimum(h,vt),.05)
    c=recorta(casco(f,m=44,n=80),corte); c.osso='Head'; L=[c]
    def zf(x,y):
        v=np.linspace(0,1,200); X,Z,H=f(0,v); i=np.argmin(np.abs(C0[1]+H-y)); return Z[i]*np.sqrt(max(1-(x/max(X[i],.01))**2,0))+.0015
    K=[(.019,-.165),(.019,-.053),(.060,-.053),(.060,-.019),(-.060,-.019),(-.060,-.053),(-.019,-.053),(-.019,-.165)]
    Q=[]
    for (x0,y0),(x1,y1) in zip(K,K[1:]): Q+=[(mix(x0,x1,t),mix(y0,y1,t)) for t in np.linspace(0,1,9)[:-1]]
    P=np.array([[x,C0[1]+y,zf(x,C0[1]+y)+C0[2]] for x,y in Q]); L.append(correia(P,(P-C0)*[1,0,1],.008,.003,0,'metal','aco'))
    s=np.linspace(-1,1,21); v=np.abs(s)*.95+.02; X,Z,H=f(0,v); P=C0+np.c_[0*s,H+.002,np.sign(s)*Z*1.005]; L.append(correia(P,un(P-C0+[0,.03,0]),.012,.006,6,'metal','aco'))
    a=np.arange(20)/20*2*PI; a=a[np.abs(np.angle(np.exp(1j*a)))>.4]; x,z,h=f(0,.92); n=np.c_[np.sin(a),0*a,np.cos(a)]; L+=rebite(C0+n*[x,1,z]+[0,h,0],n,.0055,'latao')
    feito(cab(L),'barbuta',serve=['humano','elfo','anao','banshee','celestial'],esc_min=C0[1]+.01)
@peca
def mascara_couro():
    c=placa(HR,g_(-78,78),(lambda u:hy(C0[1]+.034-.012*np.abs(u-.5)+.008*np.exp(-((u-.5)/.06)**2)),lambda u:hy(C0[1]-.050-.022*np.exp(-((u-.5)/.09)**2))),'couro','couro',nu=24,nv=12,off=.010,esp=.0028,rolo=.0022,faixa=(.007,0),faixa_can='couro2',relevo=lambda u,v:.017*np.exp(-((u-.5)/.075)**2)*np.clip(v*1.4-.2,0,1)); L=[c]
    for s in(1,-1):
        t=np.linspace(-PI,PI,17); P=np.array([HR.p(np.array(g_(s*20+np.cos(a)*11)),np.array([hy(C0[1]-.004+np.sin(a)*.012)]),.016)[0] for a in t[:-1]]); q=correia(P,P-HR._i(HR.ex,np.full(16,hy(C0[1]))),.0065,.0022,0,'couro2',fecha=True); L.append(q)
        d=HR.p(np.array(g_(s*20)),np.array([hy(C0[1]-.004)]),.0135)[0]; L.append(revol([(0,.002),(.008,.001),(.012,-.001)],d,[np.sin(s*.35),0,np.cos(s*.35)],[0,1,0],10,'couro','forro',fz=1.3))
    a=np.array(g_(*np.linspace(76,284,24))); P=HR.p(a,np.full(24,hy(C0[1]+.008)),.008); L.append(correia(P,P-HR._i(HR.ex,np.full(24,hy(C0[1]))),.013,.0022,0,'couro2'))
    L+=rebite([HR.p(np.array(g_(a)),np.array([hy(C0[1]+y)]),.016)[0] for a in(-66,66) for y in(.008,-.026)],[[np.sin(a*PI/180),0,np.cos(a*PI/180)] for a in(-66,66) for y in range(2)],.0048,'latao')
    feito(cab(L),'mascara_couro',serve=CAB+['demonio','satiro'],esconde=False)
@peca
def coifa_linho():
    # touca de linho justa que cobre as orelhas e a nuca, sem tira no rosto
    f0=_domo(.0925,.114,.124,1.95,.0)
    def f(th,v):
        a=np.clip(v/.66,0,1); x,z,h=f0(th,a); b=np.clip((v-.66)/.34,0,1); l=ss(.75,1.45,np.abs(th)); nuca=ss(2.2,2.9,np.abs(th))
        return x+b*.004*(1-nuca)-b*.012*nuca,z-b*.014*nuca,h+.022*np.clip(np.cos(th),0,1)*a**3-b*(.012+.088*l-.012*nuca)
    c=casco(f,'linho','forro',m=22,n=48,esp=.002); c.macro=1; L=[c]
    v=np.linspace(0,1,24); th=(v*2-1)*PI; x,z,h=f(th,0*v+1); P=C0+np.c_[np.sin(th)*x,h,np.cos(th)*z]; L.append(correia(P,(P-C0)*[1,0,1],.010,.0025,7,'forro'))
    feito(cab(L),'coifa_linho',serve=CAB,esc_min=C0[1]+.03)
@peca
def gorro_la(): c=casco(_domo(.100,.122,.135,1.7,.0),'la','pano2',m=14,esp=.004); L=[c]+[_aroelmo(y,.102-abs(y-.012)*.1,.124-abs(y-.012)*.1,.026,4,.002) for y in(.002,.022)]; [setattr(x,'can',np.full(len(x.rv),CANAL['pano2'])) for x in L]; feito(cab(L),'gorro_la',serve=CAB,esc_min=C0[1]+.03)
def _aro2(y,off,larg,k,can='metal',cam='enfeite',cai=.012): th=np.linspace(-PI,PI,49)[:-1]; P=HR.p(th,hy(C0[1]+y-.024-cai*np.cos(th+PI)),off); return correia(P,P-HR._i(HR.ex,np.full(48,hy(C0[1]+y))),larg,.003,k,can,cam,fecha=True)
_f=lambda a,y,off:HR.p(np.array(g_(a)),np.array([hy(C0[1]+y-.024)]),off)[0]
@peca
def diadema(): L=[_aro2(.045,.007,.014,3)]; p=_f(0,.058,.013); L+=[revol([(0,.007),(.006,.005),(.009,0)],p,[0,.2,1],[1,0,0],10,'aco','gema',fz=1.4),revol([(.009,.003),(.012,.002),(.012,-.002)],p,[0,.2,1],[1,0,0],12,'latao',fz=1.4)]; L+=[x for a in(-24,24,-48,48) for x in[revol([(0,.004),(.004,.003),(.006,0)],_f(a,.055-abs(a)*.0001,.011),[np.sin(a*PI/180),0,np.cos(a*PI/180)],[0,1,0],8,'latao')]]; feito(cab(L),'diadema',serve=TES,esconde=False)
@peca
def faixa_testa(): L=[_aro2(.042,.007,.024,2,'pano2')]; L+=rebite([_f(a,.030,.012) for a in range(-60,61,12)],[[np.sin(a*PI/180),0,np.cos(a*PI/180)] for a in range(-60,61,12)],.0045,'latao','detalhe',1.2); s=np.linspace(0,1,8); L+=[correia(np.array([_f(172+d,.03,.012)+[0,-.17*v,-.03*np.sin(v*2)] for v in s]),np.repeat([[0,0,-1.]],8,0),.018,.002,2,'pano2') for d in(0,14)]; feito(cab(L),'faixa_testa',serve=TES,esconde=False)
@peca
def tiara_ossos():
    L=[_aro2(.042,.007,.022,0,'couro')]
    for a in range(-50,51,14): p=_f(a,.045,.011); n=np.array([np.sin(a*PI/180),0,np.cos(a*PI/180)]); h=.052-.0005*abs(a); L.append(revol([(.0068,0),(.0062,h*.35),(.0038,h*.75),(.0006,h)],p-[0,.008,0],un([n[0]*.4,1,n[2]*.4]),n,7,'madeira','detalhe')); L.append(correia(p+np.array([[0,.003,0]])+n*.006+np.cross(n,[0,1,0])*np.linspace(-.007,.007,5)[:,None],np.repeat(n[None],5,0),.007,.002,4,'couro2'))
    feito(cab(L),'tiara_ossos',serve=TES,esconde=False)
@peca
def testeira_ferro(): L=[_aro2(.040,.008,.034,6,'metal'),placa(HR,g_(-34,34),(lambda u:hy(C0[1]+.095-.05*np.abs(u-.5)*2),hy(C0[1]+.022)),'ferro','metal',nu=12,nv=7,off=.014,rolo=.002,relevo=lambda u,v:.004*np.exp(-((u-.5)/.06)**2))]; feito(cab(L),'testeira_ferro',serve=TES+['minotauro'],esconde=False)
@peca
def coroa():
    L=[_aro2(.044,.016,.030,3,'detalhe')]; L[0].uv[:,1]=L[0].uv[:,1]
    for i,a in enumerate(range(0,360,30)):
        p=_f(a,.055,.018); n=np.array([np.sin(a*PI/180),0,np.cos(a*PI/180)]); h=.075 if i%2==0 else .045; s=np.cross(n,[0,1.,0]); w=.0125; g=np.array([[p+[0,h*v,0]+n*(.012*v*v+.0025*(abs(u)<.5))+s*u*w*(1-v**1.6)*(1+.35*np.sin(v*PI)) for u in(-1,0,1)] for v in np.linspace(0,1,7)]); c=grade(g,np.stack(np.meshgrid([-w,0,w],np.linspace(0,h,7)),-1),'ferro','metal'); c.can[:]=CANAL['metal' if i%2 else 'detalhe']; c.cam[:]=CAM['latao' if i%2==0 else 'ferro']; L.append(orienta(c,C0)); L.append(revol([(0,.005),(.004,.004),(.006,0)],p-[0,.011,0]+n*.004,n,[0,1,0],8,'aco','gema' if i%4==0 else 'metal'))
    feito(cab(L),'coroa',serve=TES,esconde=False)
@peca
def pano_vigilia():
    c=casco(_domo(.097,.119,.126,1.9,.0),'linho','pano',m=12,esp=.003); L=[c,_aroelmo(.018,.098,.120,.020,2,.002)]; L[1].can[:]=CANAL['couro']
    B2=placa(HR,g_(62,298),(hy(C0[1]+.03),lambda u:hy(C0[1]-.26+.05*np.cos((u-.5)*2*PI))),'brocado','pano',nu=30,nv=14,off=.012,esp=.003,relevo=lambda u,v:.055*v**1.3*(1-.4*np.abs(u-.5))+.004*np.cos(u*60)); L.append(B2); feito(cab(L),'pano_vigilia',serve=CAB+['chacal'],esc_min=C0[1]+.02)
# ---- quadril e saias
B_=E['baixo']; by=lambda y:(B_.ex[0][1]-np.asarray(y))/(B_.ex[0][1]-B_.ex[-1][1])
@peca
def saiote_couro():
    L=[]
    for fl,(n,y1,off,w) in enumerate(((16,.62,.030,.072),(16,.72,.038,.066))):
        for i in range(n):
            a=(i+.5*fl)*2*PI/n; ys=np.linspace(1.005,y1,8); P=np.array([B_.p(np.array([a]),np.array([by(y)]),off+.045*(1.0-y)/.35)[0] for y in ys]); P[:,1]=ys; nn=un(np.array([np.sin(a),.05,np.cos(a)])); c=correia(P,np.repeat(nn[None],8,0),w,.004,0,'couro' if fl else 'couro2'); L.append(c); e=P[-1]+nn*.006+[0,.018,0]; r=rebite([e],[nn],.009,'latao',lados=7)[0]; r.rig=False; L.append(r)
    q,N=_volta(1.01,.040); L.append(correia(q,N,.045,.004,0,'couro',fecha=True)); feito(saiafy(L),'saiote_couro',esconde=False,alvo=5000)
@peca
def saiote_penas():
    rg=np.random.default_rng(5); P=[];N=[];Q=[];C=[];W=[]
    for k,(y,n,c) in enumerate(((.88,20,.24),(.95,20,.22),(1.0,18,.19))):
        for i in range(n): a=(i+.5*(k%2)+rg.uniform(-.15,.15))*2*PI/n; p=B_.p(np.array([a]),np.array([by(y)]),.030+.006*k+.02*(1-y)/.2)[0]; nn=np.array([np.sin(a),.15,np.cos(a)]); P.append(p);N.append(nn);Q.append([np.sin(a)*.22+rg.normal(0,.08),-1,np.cos(a)*.22]);C.append(c*rg.uniform(.85,1.2));W.append(.05*rg.uniform(.85,1.2))
    q,N0=_volta(1.01,.038); feito(saiafy([folhas(np.array(P),np.array(N),np.array(Q,float),C,W),correia(q,N0,.035,.004,0,'couro',fecha=True)]),'saiote_penas',esconde=False)
@peca
def ombreiras_penas():
    rg=np.random.default_rng(6); P=[];N=[];Q=[];C=[];W=[]
    for k in range(4):
        n=9
        for i in range(n): th=(-30+240*(i+.5*(k%2))/n)*PI/180; t=.36-k*.095; p=O_.p(np.array([th]),np.array([t]),.018+.004*k)[0]; nn=p-O_._i(O_.ex,np.array([t]))[0]; P.append(p);N.append(nn);Q.append(O_.T[30]+rg.normal(0,.1,3));C.append(.12*rg.uniform(.85,1.2));W.append(.042)
    c=folhas(np.array(P),np.array(N),np.array(Q),C,W); feito(par(c),'ombreiras_penas',esconde=False)
@peca
def saiote_malha(): c=tubo(B_,by(1.02),by(.60),'malha','metal',44,16,off=lambda v:.022+.045*v,forma=lambda T,V:.006*np.cos(T*8)*V,esp=.004,bainha=.01); c.macro=.2; feito(saiafy([c]),'saiote_malha',esconde=False)
@peca
def saiote_linho(): c=tubo(B_,by(1.02),by(.56),'linho','pano',88,14,off=lambda v:.016+.05*v,forma=lambda T,V:.0055*np.sign(np.sin(T*22))*np.abs(np.sin(T*22))**.5*ss(0,.1,V),esp=.002,bainha=.01,faixa=(.018,2)); feito(saiafy([c]),'saiote_linho',esconde=False)
@peca
def saia_longa(): t=molde_calca(M,1.0,.30,folga_coxa=.010,cam='linho',can='pano'); feito([t,bainha(t)],'saia_longa',panos=[painel(M,(-PI,PI),1.03,.10,.026,.12,13,27,'la','pano',amp=.016,dobras=8,borda=(.04,2))],alvo=1800,esc_max=.98)
@peca
def avental_couro(): feito([],'avental_couro',panos=[painel(M,(-.75,.75),1.04,.42,.05,.09,9,7,'couro','couro',rasga=.06)],esconde=False)
# ---- costas, peles e correntes
def _pele(barra,manga,n=420,**k): t=_manto(barra,manga,'pele','pano2',.05,**k); t.macro=.6; return [t,bainha(t,rolo=.004),tufos(t,n,.045,.010)]
@peca
def pele_ombro(): t=_pele(1.24,.34,520); feito(t,'pele_ombro',alvo=5200)
@peca
def capa_pele(): feito(_pele(1.33,.14,520)+_broche(.066),'capa_pele',panos=[capa_pano(M,.16,.38,'pele','pano2',14,13,rasga=.07,off=.058)],esconde=False,alvo=4600)
@peca
def capa_penas():
    rg=np.random.default_rng(9); g=_gola_capa(1.36,.12); t=g[0]; N=t.N(); P=[];Nn=[]; k=rg.choice(len(t.P),130,replace=False); k=k[np.argsort(-0*t.P[k,1])]; feito(g+[folhas(t.P[k]+N[k]*.004,N[k],np.repeat([[0,-1.,0]],len(k),0)+N[k]*[.7,0,.7]+rg.normal(0,.12,(len(k),3)),rg.uniform(.09,.15,len(k)),rg.uniform(.03,.045,len(k)),can='pano')],'capa_penas',panos=[capa_pano(M,.30,.36,'pele','pano2',13,13,rasga=.12,off=.055)],esconde=False)
def _corrente(P,e=.011,cam='ferro',N=None):
    P=np.asarray(P,float); s=np.r_[0,np.cumsum(np.linalg.norm(np.diff(P,axis=0),axis=1))]; n=int(s[-1]/(e*1.55)); u=np.linspace(0,s[-1],n); q=np.stack([np.interp(u,s,P[:,i]) for i in range(3)],1); T=un(np.gradient(q,axis=0)); L=[]
    for i in range(n): b=un(np.cross(T[i],[0.2,.3,1.])); c=np.cross(T[i],b); y=b if i%2 else c; z=np.cross(T[i],y); L.append(aro(q[i],T[i],y,z,lambda a:(np.cos(a)*e,np.sin(a)*e*.62,e*.20),8,cam))
    return L
@peca
def correntes_cinto():
    L=[]
    for a0,a1,c in((-75,-15,.09),(-80,-10,.15),(20,80,.10)): v=np.linspace(0,1,14); a=mix(a0,a1,v)*PI/180; p=T_.p(a,np.full(14,ty(1.02)),.046); p[:,1]=1.02-c*4*(v-v*v); p+=np.c_[np.sin(a),0*a,np.cos(a)]*(.03*4*(v-v*v))[:,None]; L+=_corrente(p)
    feito(L,'correntes_cinto',esconde=False)
@peca
def correntes_ombro(): b=banda(M,[.12,1.45,0],[-.15,1.08,0],.02,.052,fiv=None)[0]; q=b.P[3*60:4*60]; feito(_corrente(np.r_[q,q[:1]],.019),'correntes_ombro',esconde=False)
@peca
def correias_x(): feito(banda(M,[.12,1.45,0],[-.16,1.06,0],.040,.032,fiv=.35)+banda(M,[-.12,1.45,0],[.16,1.06,0],.040,.036,fiv=.6),'correias_x',esconde=False)
@peca
def gola_contas(): t=_manto(1.31,.07,'brocado','couro',.046,base=.036); feito([t,bainha(t,rolo=.003,faixa=(.024,3),faixa_can='metal')],'gola_contas',esconde=False,alvo=2600)
@peca
def sandalias():
    P=M.P[np.unique(D.tri)]; f=P[(P[:,1]<.05)&(P[:,0]>0)&(P[:,2]>-.15)]; from scipy.spatial import ConvexHull; h=f[ConvexHull(f[:,[0,2]]).vertices][:,[0,2]]; h=np.r_[h,h[:1]]; s=np.r_[0,np.cumsum(np.linalg.norm(np.diff(h,axis=0),axis=1))]; u=np.linspace(0,s[-1],29); h=np.stack([np.interp(u,s,h[:,i]) for i in(0,1)],1); ce=h[:-1].mean(0); g=[]
    for y,k in((-.004,.0),(-.004,1.03),(.006,1.05),(.008,1.0),(.008,0.)): q=ce+(h-ce)*k; g.append(np.c_[q[:,0],np.full(29,y+.001),q[:,1]])
    g=np.array(g); L=[orienta(grade(g,g[...,[0,2]],'couro','couro',fecha=True),[ce[0],.002,ce[1]])]; Rf=Radial(M,[J['foot_l']+[0,.0,-.02],J['ball_l']+[0,.02,.02]],frente=(0,1,0),nt=30,malha='B',rmax=.09,suave=(1.5,2))
    for t,w in((.92,.022),(.62,.018),(.35,.018)): th=np.linspace(-2.2,2.2,17); q=Rf.p(th,np.full(17,t),.004); L.append(correia(q,q-Rf._i(Rf.ex,np.full(17,t)),w,.003,0,'couro'))
    for t in(.86,.92,.975): th=np.linspace(-PI,PI,25)[:-1]; q=G.p(th,np.full(24,t),.006); L.append(correia(q,q-G._i(G.ex,np.full(24,t)),.016,.003,0,'couro',fecha=True))
    feito(par(*L),'sandalias',esconde=False)
if __name__=='__main__':
    for n in sys.argv[1:] or REG: 
        try: REG[n]()
        except Exception as ex: import traceback; print('ERRO',n); traceback.print_exc()
