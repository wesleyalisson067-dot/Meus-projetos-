from her import *; import poses
W,H=1080,1920
def ease(x): x=min(max(x,0),1); return x*x*(3-2*x)
def out(x,p=3): return 1-(1-min(max(x,0),1))**p
def lerp(a,b,t): return a+(b-a)*t
def mix(A,B,t):
    o={}
    for k in set(A)|set(B):
        a,b=A.get(k),B.get(k)
        if a is None or b is None or isinstance(a,(dict,str)): o[k]=a if (t<.5 and k in A) else (b if k in B else a); continue
        o[k]=tuple(x+(y-x)*t for x,y in zip(a,b)) if isinstance(a,tuple) else a+(b-a)*t
        if o[k] is None: del o[k]
    return {k:v for k,v in o.items() if v is not None}
def seq(keys,t,D_):
    """keys: [(tempo, nome/ dict)] -> pose interpolada com freada"""
    g=lambda p: dict(D_[p]) if isinstance(p,str) else dict(p)
    if t<=keys[0][0]: return g(keys[0][1])
    for (a,p),(b,q) in zip(keys,keys[1:]):
        if t<b: return mix(g(p),g(q),out((t-a)/(b-a),2.4))
    return g(keys[-1][1])
BG={n:cv2.GaussianBlur(cv2.medianBlur(cv2.imread(D+f'bg/{n}.png'),5),(0,0),1.1) for n in('cratera','ilhas','vulcao','campo')}
SP={}
def spr(n):
    if n not in SP:
        a=cv2.imread(D+f'hd/{n}.png' if n[0]=='h' else D+n,-1).astype(np.float32)/255; a[...,:3]*=a[...,3:]; SP[n]=a
    return SP[n]
CAM=dict(x=0.,y=-500.,z=1.)
def scr(p): return np.array([(p[0]-CAM['x'])*CAM['z']+W/2,(p[1]-CAM['y'])*CAM['z']+H*.56])
def fundo(n,par=.35,z0=1.,dx=0,dy=0,horiz=None,blur=0,esc=1.):
    """fundo espelhado infinito na horizontal; o chao (y=0) cai na linha certa"""
    b=BG[n]; z=esc*(1+(CAM['z']-1)*.6); hy={'campo':1290,'vulcao':1420,'cratera':1330,'ilhas':1100}[n]
    gy=scr((0,0))[1] if horiz is None else horiz
    z=max(z,gy/(hy+dy)*1.0,(H-gy)/(1920-hy-dy))
    x=(np.arange(W,dtype=np.float32)-W/2)/z+CAM['x']*par+540+dx; y=(np.arange(H,dtype=np.float32)-gy)/z+hy+dy
    if not blur: x=np.clip(x-x.mean(),-540+0*x,540)+np.clip(x.mean(),W/2/z,1080-W/2/z)
    else: x=1080-np.abs((x%2160)-1080)
    X,Y=np.meshgrid(x.astype(np.float32),y.astype(np.float32)); X=np.clip(X,0,1079)
    f=cv2.remap(b,X,Y,cv2.INTER_LINEAR,borderMode=cv2.BORDER_REFLECT).astype(np.float32)/255
    if blur: f=cv2.blur(f,(int(blur),3))
    return f
def cola(F,L,op=1.):
    if op!=1: L=L*op
    F*=1-L[...,3:]; F+=L[...,:3]
def tinge(L,cor,k): L=L.copy(); L[...,:3]=L[...,:3]*(1-k)+np.array(cor)*L[...,3:]*k; return L
def rim(L,cor,dx=-5,dy=-4,k=.8):
    a=L[...,3]; s=cv2.warpAffine(a,np.float32([[1,0,-dx],[0,1,-dy]]),(W,H)); r=np.clip(a-s,0,1)[...,None]*k; L=L.copy(); L[...,:3]=L[...,:3]*(1-r)+np.array(cor)*r*a[...,None]; return L
def _pe(P_,k,h):
    # altura da raiz ao chao
    tr=k.get('tr',0); pv=k.get('pelv',tr*(.4 if h else .5)); m=-1e9
    for hx,a,l in (((-45,75) if h else (-95,235),k.get('pp',(75,95)),k.get('ll',(1,1))),((42,75) if h else (105,235),k.get('pl',(105,100)),k.get('lll',(1,1)))):
        r=math.radians(pv); y=hx[0]*math.sin(r)+hx[1]*math.cos(r); q=1 if h else 1.12
        y+=P_['coxa'].L*q*l[0]*math.sin(math.radians(a[0])); m=max(m,y); y+=P_['canela'].L*l[1]*math.sin(math.radians(a[1])); m=max(m,y+(105 if h else 125))
    return m
KE,HE=.36,.60
def boneco(quem,pos,k,vira=False,ar=False,onda=0.,esc=1.,giro=0):
    """pos = ponto no chao (mundo); ar=True -> pos e a raiz"""
    h=quem=='h'; e=(HE if h else KE)*esc*CAM['z']; k=dict(k); P_=Q if h else P
    p=np.array(pos,float)
    if not ar: p[1]-=_pe(P_,k,h)*e/CAM['z']
    s=scr(p); s=(W-s[0],s[1]) if vira else tuple(s)
    T=(heroi if h else cavaleiro)(W,H,s,e,onda=onda,**k)
    if vira: T=T[:,::-1].copy()
    return T
def sprite(n,pos,alt,vira=False,rot=0,sx=1.):
    """pos = pe no mundo; alt = altura em unidades do mundo"""
    a=spr(n); h,w=a.shape[:2]; z=alt/h*CAM['z']; s=scr(pos); c,q=math.cos(math.radians(rot)),math.sin(math.radians(rot)); f=(-1 if vira else 1)*sx
    A=z*np.array([[c*f,-q],[q*f,c]]); M=np.hstack([A,(s-A@np.array([w/2,h]))[:,None]])
    if z<.55: a=cv2.resize(a,None,fx=.5,fy=.5,interpolation=cv2.INTER_AREA); M[:,:2]*=2
    return cv2.warpAffine(a,M,(W,H),flags=cv2.INTER_LINEAR).clip(0,1)
def tela2(n,cx,cy,alt,rot=0,vira=False):
    """sprite em coordenadas de tela, centro"""
    a=spr(n); h,w=a.shape[:2]; z=alt/h; c,q=math.cos(math.radians(rot)),math.sin(math.radians(rot)); f=-1 if vira else 1; A=z*np.array([[c*f,-q],[q*f,c]]); M=np.hstack([A,(np.array([cx,cy])-A@np.array([w/2,h/2]))[:,None]])
    return cv2.warpAffine(a,M,(W,H),flags=cv2.INTER_CUBIC).clip(0,1)
def poli(F,pts,cor,op=1.,soma=False):
    m=np.zeros((H,W),np.uint8); cv2.fillPoly(m,[np.round(np.array(pts)*8).astype(np.int32)],255,cv2.LINE_AA,3); a=(m/255.).astype(np.float32)[...,None]*op
    if soma: F+=a*np.array(cor,np.float32)
    else: F*=1-a; F+=a*np.array(cor,np.float32)
BR=(1,1,1); PT=(.02,.01,.03); RX=(1.,.25,.62); RX2=(.55,.04,.25); AM=(.35,.85,1.); LJ=(.12,.45,1.); VM=(.10,.08,.75)
def linhas_h(F,t,n=34,cor=BR,op=.75,ang=0,seed=0,esp=9):
    r=np.random.RandomState(int(t*24)*7+seed); a=math.radians(ang); d=np.array([math.cos(a),math.sin(a)]); q=np.array([-d[1],d[0]]); m=np.zeros((H,W),np.uint8)
    for _ in range(n):
        c=np.array([W/2,H/2])+d*r.uniform(-900,900)+q*r.uniform(-1100,1100); L=r.uniform(200,900); w=r.uniform(1,esp); cv2.fillPoly(m,[np.array([c-d*L,c+q*w/2,c+d*L*.4,c-q*w/2]).astype(np.int32)],255,cv2.LINE_AA)
    m=(m/255.).astype(np.float32)[...,None]*op; F*=1-m; F+=m*np.array(cor,np.float32)
def linhas_r(F,c,t,n=70,r0=420,cor=BR,op=.9,seed=0,esp=16):
    r=np.random.RandomState(int(t*24)*13+seed); m=np.zeros((H,W),np.uint8)
    for _ in range(n):
        a=r.uniform(0,6.283); b=r.uniform(.8,1.5)*r0; w=r.uniform(.2,1)*esp/1300; m0=np.array(c)+b*np.array([math.cos(a),math.sin(a)]); e1=np.array(c)+2300*np.array([math.cos(a-w),math.sin(a-w)]); e2=np.array(c)+2300*np.array([math.cos(a+w),math.sin(a+w)]); cv2.fillPoly(m,[np.array([m0,e1,e2]).astype(np.int32)],255,cv2.LINE_AA)
    m=(m/255.).astype(np.float32)[...,None]*op; F*=1-m; F+=m*np.array(cor,np.float32)
def faisca(F,p,x,tam=260,cor=AM,seed=0):
    """estrela de impacto cel: x 0..1"""
    if not 0<=x<1: return
    r=np.random.RandomState(seed+int(x*6)); s=scr(p); R=tam*CAM['z']*(.5+.7*out(x)); n=13; dentro=.36*(1-x)+.02
    for e,c in ((1.25,PT),(1.12,cor),(.72,BR)):
        pts=[]
        for i in range(2*n):
            a=math.pi*i/n+seed; q=R*e*(r.uniform(.6,1.25) if i%2==0 else dentro+.05); pts.append(s+q*np.array([math.cos(a),math.sin(a)]))
        poli(F,pts,c,1. if x<.6 else 1-(x-.6)/.4)
def anel(F,p,x,R=520,cor=BR,ach=.35,esp=26):
    if not 0<=x<1: return
    s=scr(p); q=R*CAM['z']*out(x); m=np.zeros((H,W),np.uint8); cv2.ellipse(m,(int(s[0]),int(s[1])),(int(q),int(q*ach)),0,0,360,255,max(1,int(esp*CAM['z']*(1-x))),cv2.LINE_AA); m=(m/255.).astype(np.float32)[...,None]*(1-x*.5); F*=1-m; F+=m*np.array(cor,np.float32)
def fumaca(F,p,x,tam=300,n=14,cor=((.80,.86,.90),(.55,.62,.70)),seed=0,sobe=.5,larg=1.3,op=1.):
    """nuvem cel com contorno, duas cores"""
    if not 0<=x<1: return
    r=np.random.RandomState(seed); s=scr(p); z=CAM['z']; m=[np.zeros((H,W),np.uint8) for _ in range(3)]
    for i in range(n):
        a=r.uniform(-1,1); q=tam*z*(a*larg*out(x)); y=-tam*z*(r.uniform(0,.55)*(1-abs(a)*.6)+sobe*x*r.uniform(.3,1)); R=tam*z*r.uniform(.16,.34)*(.55+.8*out(x))*(1-max(0,x-.45)/.55)
        if R<2: continue
        c=(int(s[0]+q),int(s[1]+y)); cv2.circle(m[0],c,int(R+4*z+1),255,-1,cv2.LINE_AA); cv2.circle(m[1],c,int(R),255,-1,cv2.LINE_AA); cv2.circle(m[2],(int(c[0]-R*.18),int(c[1]-R*.22)),int(R*.74),255,-1,cv2.LINE_AA)
    for k,c in zip(m,((.12,.13,.17),cor[1],cor[0])): k=(k/255.).astype(np.float32)[...,None]*op; F*=1-k; F+=k*np.array(c,np.float32)
def arco(F,c,R,a0,a1,x,cor=BR,cor2=(1,.8,.6),esp=.34,ach=1.,rot=0):
    """rastro de espada em meia-lua: a0->a1 graus, x progresso 0..1.6"""
    if not 0<x<1.7: return
    s=scr(c); z=CAM['z']; h=min(1,x*1.4); q=max(0,(x-.45)/1.2); A=np.radians(np.linspace(lerp(a0,a1,q),lerp(a0,a1,h),40)); u=np.linspace(0,1,40)
    ro=math.radians(rot); M=np.array([[math.cos(ro),-math.sin(ro)],[math.sin(ro),math.cos(ro)]])
    def f(e,g): 
        o=[s+M@(np.array([math.cos(a),math.sin(a)*ach])*R*z*(1+g)) for a in A]; i=[s+M@(np.array([math.cos(a),math.sin(a)*ach])*R*z*(1-e*math.sin(math.pi*min(1,v**.8)))) for a,v in zip(A,u)]; return o+i[::-1]
    op=1 if x<1 else max(0,1-(x-1)/.7); poli(F,f(esp*1.25,.03),cor2,op*.9); poli(F,f(esp*.7,0),cor,op)
_n=None
def ruido():
    global _n
    if _n is None:
        r=np.random.RandomState(4); _n=sum(cv2.resize(np.pad(r.rand(k,k).astype(np.float32),((0,1),(0,1)),'wrap'),(1024,1024),interpolation=cv2.INTER_CUBIC)/2**i for i,k in enumerate((7,15,31,63))); _n=(_n-_n.min())/(_n.max()-_n.min())
    return _n
def aura(F,L,t,forca=1.,cores=((.30,.02,.12),RX2,RX,(1,.85,.95)),raio=70):
    """chama cel saindo da silhueta"""
    a=cv2.resize(L[...,3],(W//4,H//4)); r=raio*CAM['z']/4*forca
    d=cv2.GaussianBlur(a,(0,0),max(r*.75,1)); up=cv2.warpAffine(d,np.float32([[1,0,0],[0,1,-r*1.4]]),(W//4,H//4)); d=np.maximum(d,up*.92)
    n=ruido(); y,x=np.mgrid[0:H//4,0:W//4]; q=n[(y*3+int(t*1500))%1024,(x*4+(12*np.sin(y/14.+t*20)).astype(int))%1024]
    v=cv2.resize(d*1.7+(q-.5)*1.15*(d>.02),(W,H),interpolation=cv2.INTER_CUBIC)
    for th,c in zip((.26,.38,.55,.80),cores):
        m=np.clip((v-th)*14,0,1)[...,None].astype(np.float32)*.95; F*=1-m; F+=m*np.array(c,np.float32)
def raio(F,a,b,t,cor=RX,esp=9,seed=0,n=12,am=60):
    r=np.random.RandomState(int(t*12)*31+seed); a,b=np.array(a,float),np.array(b,float); d=b-a; q=np.array([-d[1],d[0]])/(np.hypot(*d)+1e-6); P_=[a+d*i/n+q*r.uniform(-am,am)*math.sin(math.pi*i/n) for i in range(n+1)]
    for e,c in ((2.4,PT),(1.7,cor),(.7,BR)): 
        m=np.zeros((H,W),np.uint8); cv2.polylines(m,[np.array(P_).astype(np.int32)],False,255,max(1,int(esp*e)),cv2.LINE_AA); m=(m/255.).astype(np.float32)[...,None]; F*=1-m; F+=m*np.array(c,np.float32)
def impacto(F,c,t,inv=False,cor=None):
    """quadro de impacto preto e branco com linhas"""
    g=F.clip(0,1)@np.array([.114,.587,.299],np.float32); g=cv2.GaussianBlur(g,(0,0),1.2); b=np.clip((g-.30)*9,0,1); b=1-b if inv else b
    o=np.repeat(b[...,None],3,2).astype(np.float32); linhas_r(o,c,t,90,330,PT if not inv else BR,1.,3,22)
    if cor is not None: o=o*np.array(cor,np.float32) if not inv else np.maximum(o,np.array(cor,np.float32)*(.8))*1.
    F[:]=o
def pedras(F,p,x,n=12,v=900,g=1500,tam=60,seed=0,quente=False):
    r=np.random.RandomState(seed)
    for i in range(n):
        a=r.uniform(-2.8,-.35); s_=r.uniform(.4,1)*v; q=(p[0]+s_*math.cos(a)*x,p[1]+s_*math.sin(a)*x+.5*g*x*x)
        if q[1]>p[1]+40: continue
        c=scr(q); R=tam*r.uniform(.3,1)*CAM['z']; ro=r.uniform(0,6)+x*r.uniform(-12,12); k=[c+R*r.uniform(.65,1.1)*np.array([math.cos(ro+j*1.05),math.sin(ro+j*1.05)]) for j in range(6)]
        poli(F,[c+(u-c)*1.16 for u in k],PT); poli(F,k,(.26,.27,.33) if quente else (.33,.40,.50)); poli(F,[k[0],k[1],k[2],c],(.42,.44,.52) if quente else (.55,.64,.74))
def rachas(F,p,x,R=500,n=9,seed=0,cor=PT):
    r=np.random.RandomState(seed); s=scr(p); z=CAM['z']
    for i in range(n):
        a=6.283*i/n+r.uniform(-.2,.2); L=R*z*out(x)*r.uniform(.6,1.1); q=s.copy(); w=11*z; ps=[]
        for j in range(6): ps.append(q.copy()); q=q+np.array([math.cos(a),math.sin(a)*.32])*L/6; a+=r.uniform(-.5,.5)
        nrm=np.array([.2,1.]); poli(F,[u+nrm*w*(1-j/5)*.5 for j,u in enumerate(ps)]+[u-nrm*w*(1-j/5)*.5 for j,u in list(enumerate(ps))[::-1]],cor)
def petalas(F,t,n=26,vx=260,cor=((.85,.35,.95),(.95,.6,1.)),seed=0):
    r=np.random.RandomState(seed)
    for i in range(n):
        x=(r.uniform(0,1300)+vx*r.uniform(.6,1.4)*t)%1300-100; y=(r.uniform(0,2000)+90*t*r.uniform(.5,1.5)+40*math.sin(t*3+i))%2000-40; s=r.uniform(5,15); a=t*r.uniform(2,6)+i; d=np.array([math.cos(a),math.sin(a)])*s; q=np.array([-d[1],d[0]])*.45*abs(math.sin(t*4+i)); c=np.array([x,y]); poli(F,[c-d,c+q,c+d,c-q],cor[i%2],.95)
def brasas(F,t,n=40,seed=0,cor=(.15,.5,1.)): 
    r=np.random.RandomState(seed)
    for i in range(n):
        x=(r.uniform(0,1200)+60*math.sin(t*2+i))%1200-60; y=1960-((r.uniform(0,2000)+r.uniform(150,420)*t)%2000); s=r.uniform(2,6); cv2.circle(F,(int(x),int(y)),int(s*2),tuple(float(c*.5) for c in cor),-1,cv2.LINE_AA); cv2.circle(F,(int(x),int(y)),int(s),(.6,.9,1.),-1,cv2.LINE_AA)
def tremor(F,t,am,rot=0,zoom=1.04):
    r=np.random.RandomState(int(t*24)+99); M=cv2.getRotationMatrix2D((W/2,H/2),rot+r.uniform(-1,1)*am*.04,zoom); M[0,2]+=r.uniform(-am,am); M[1,2]+=r.uniform(-am,am); return cv2.warpAffine(F,M,(W,H),borderMode=cv2.BORDER_REFLECT)
def sombra(F,x,l=190,op=.45):
    s=scr((x,6)); m=np.zeros((H,W),np.uint8); cv2.ellipse(m,(int(s[0]),int(s[1])),(int(l*CAM['z']),int(l*.14*CAM['z'])),0,0,360,255,-1,cv2.LINE_AA); m=(m/255.).astype(np.float32)[...,None]*op; F*=1-m; F+=m*np.array((.05,.02,.06),np.float32)
def flash(F,k,cor=BR): F[:]=F*(1-k)+np.array(cor,np.float32)*k
def final(F):
    F=F.clip(0,1.2); b=cv2.GaussianBlur(cv2.resize(np.maximum(F-.78,0),(W//4,H//4)),(0,0),9); F=F+cv2.resize(b,(W,H))*.9
    y,x=np.mgrid[-1:1:H*1j,-1:1:W*1j].astype(np.float32); F=F*(1-.24*np.clip(x*x*.6+y*y*.8-.35,0,1))[...,None]; return (F.clip(0,1)*255).astype(np.uint8)

def racha_elmo():
    c=P['cab']
    if getattr(c,'rachado',0): return
    c.rachado=1; c.__dict__.pop('_pm',None); c.im=c.im.copy(); im=c.im; h,w=im.shape[:2]; r=np.random.RandomState(3); m=np.zeros((h,w),np.uint8)
    def g(p,a,L,e):
        for _ in range(5): n=p+L/5*np.array([math.cos(a),math.sin(a)]); cv2.line(m,tuple(p.astype(int)),tuple(n.astype(int)),255,e,cv2.LINE_AA); p=n; a+=r.uniform(-.7,.7)
        return p
    for a in (.3,1.7,2.6,-.7,-2.2): p=np.array([w*.48,h*.36]); q_=g(p,a,w*.42,5); g((p+q_)/2,a+.8,w*.2,3)
    k=(m/255.).astype(np.float32)[...,None]; im[...,:3]=(im[...,:3]*(1-k)+np.array((14,10,12))*k*(im[...,3:]/255. if im[...,3].max()>1.5 else im[...,3:]/1.*(1/255.))).astype(im.dtype)
