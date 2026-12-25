# tira o pisca-pisca e passa de 24 para 60 fps, um plano por vez:
#   python3 suave60.py prefixo_quadros n_quadros saida.mp4 [ini] [fim]
# 1) fluxo optico entre quadros seguidos  2) cada quadro vira a media dos 7 anteriores e 7 seguintes, alinhados pelo movimento
# 3) quadros novos nos tempos do 60 fps   4) mesma nitidez em todos e grao novo por cima
import sys,os,subprocess,numpy as np,cv2
P,N,O=sys.argv[1],int(sys.argv[2]),sys.argv[3];A=int(sys.argv[4]) if len(sys.argv)>4 else 0;B=int(sys.argv[5]) if len(sys.argv)>5 else N
if os.path.exists(O):print('JA',O);sys.exit()
cv2.setNumThreads(1);TOL=float(os.environ.get('TOL','4'));R=int(os.environ.get('RAIO','7'));C=float(os.environ.get('COR','.2'));MACIO=float(os.environ.get('MACIO','14'))
dis=cv2.DISOpticalFlow_create(cv2.DISOPTICAL_FLOW_PRESET_MEDIUM);dis.setFinestScale(0);dis.setPatchStride(3);dis.setVariationalRefinementIterations(5)
im={};fl={};lim={};H=W=0;X=Y=None
def faisca(n): # apaga ponto claro pequeno que so existe neste quadro (nem perto dali no anterior nem no seguinte)
    a=cv2.imread(f'{P}{n:04d}.png')
    if not 0<n<N-1:return a
    v=[cv2.imread(f'{P}{m:04d}.png').max(-1) for m in (n-1,n+1)];q=np.maximum(*v)
    q=np.maximum(cv2.dilate(q,np.ones((21,21),np.uint8)),cv2.dilate(q,np.ones((7,71),np.uint8))).astype(int)
    k,l,s,_=cv2.connectedComponentsWithStats(((a.max(-1).astype(int)-q)>28).astype(np.uint8))
    bom=np.zeros(k,np.uint8);bom[1:]=(s[1:,2]<18)&(s[1:,3]<18)&(s[1:,4]>1)
    m=cv2.dilate(bom[l],np.ones((7,7),np.uint8));return cv2.inpaint(a,m,4,cv2.INPAINT_TELEA) if m.any() else a
def rd(n):
    global H,W,X,Y
    if n not in im:
        a=faisca(n).astype(np.float32)/255
        im[n]=a
        if X is None:H,W=a.shape[:2];Y,X=np.mgrid[0:H,0:W].astype(np.float32)
    return im[n]
def smp(a,f):return cv2.remap(a,X+f[...,0],Y+f[...,1],cv2.INTER_CUBIC if a.ndim==3 else cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE)
sf=lambda g,f:cv2.remap(g,X+f[...,0],Y+f[...,1],cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE)
gray=lambda a:cv2.GaussianBlur((cv2.cvtColor(np.clip(a,0,1),cv2.COLOR_BGR2GRAY)*255),(0,0),.8).astype(np.uint8)
def flow(a,b,src):
    K=(a,b,src is lim)
    if K not in fl:
        p,q=(src[a],src[b]) if src is lim else (src(a),src(b));f=dis.calc(gray(p),gray(q),None);g=glob(f)
        # padrao repetido (ripas, garrafas) engana o fluxo: se o movimento de fundo explica o ponto tao bem quanto, vale o de fundo
        er=lambda F:cv2.GaussianBlur(np.abs(smp(q,F)-p).mean(-1),(0,0),2.5)
        m=cv2.GaussianBlur((er(g)<er(f)+.012).astype(np.float32),(0,0),1.5)[...,None];fl[K]=(f*(1-m)+g*m).astype(np.float32)
    return fl[K]
def fw(a,b):return flow(a,b,rd)
def ok(f,g,tol=1.):  # ida e volta tem de fechar
    e=np.linalg.norm(f+sf(g,f),axis=-1);m=np.linalg.norm(f,axis=-1);return np.exp(-(e/(tol+.06*m))**2)
def limpo(n):
    if n in lim:return lim[n]
    c=rd(n);L=[]
    for d in (1,-1):
        F=None;conf=1.
        for k in range(1,R+1):
            m=n+d*k
            if not 0<=m<N:break
            f1,b1=fw(m-d,m),fw(m,m-d);cf=ok(f1,b1,TOL)
            if F is None:F=f1;conf=cf
            else:conf=conf*sf(cf,F);F=F+sf(f1,F)
            out=(X+F[...,0]<0)|(X+F[...,0]>W-1)|(Y+F[...,1]<0)|(Y+F[...,1]>H-1);v=np.where(out,0,conf).astype(np.float32)
            L.append((smp(rd(m),F),v,1-.12*(k-1)))
    # referencia = mediana dos quadros alinhados: clarao que so existe em um quadro (reflexo mal amostrado) perde a votacao
    # ponto sem correspondencia confiavel conta como o proprio quadro, entao o que se move de verdade fica como esta
    M=np.median(np.stack([c]+[np.where(v[...,None]>.35,q,c) for q,v,_ in L]),0).astype(np.float32)
    dif=lambda q:np.exp(-(np.abs(cv2.GaussianBlur(q-M,(0,0),1.5)).max(-1)/C)**2)
    v=np.maximum(dif(c)**3,.02);s=c*v[...,None];w=v
    for q,cf,p in L:
        v=cf*dif(q)*p;s=s+q*v[...,None];w=w+v
    lim[n]=np.clip(s/w[...,None],0,1);return lim[n]
def glob(f): # movimento de fundo (camera) como homografia
    g=f[8::16,8::16].reshape(-1,2);p=np.stack([X[8::16,8::16],Y[8::16,8::16]],-1).reshape(-1,2);M,_=cv2.findHomography(p,p+g,cv2.RANSAC,1.5)
    if M is None:return np.zeros_like(f)
    q=np.stack([X,Y,np.ones_like(X)],-1)@M.T.astype(np.float32);return (q[...,:2]/q[...,2:]-np.stack([X,Y],-1)).astype(np.float32)
GL={}
def meio(n,t):
    a=limpo(n)
    if n+1>=N:return a
    b=limpo(n+1);f,g=flow(n,n+1,lim),flow(n+1,n,lim)
    if n not in GL:GL.clear();GL[n]=glob(f)
    p=-t*f;q=-(1-t)*g
    for _ in range(4):p=-t*sf(f,p);q=-(1-t)*sf(g,q)
    # varios movimentos possiveis para cada ponto; fica o que faz os dois quadros concordarem
    cand=[sf(f,p),-sf(g,q),GL[n]]
    fm=sf(f,-t*GL[n]);gm=-sf(g,(1-t)*GL[n])
    for r in (10,24):
        for dx,dy in ((r,0),(-r,0),(0,r),(0,-r)):
            z=np.empty_like(f);z[...,0]=dx;z[...,1]=dy;cand.append(sf(fm if len(cand)%2 else gm,z))
    best=None
    for k,F in enumerate(cand):
        wa,wb=smp(a,-t*F),smp(b,(1-t)*F);e=cv2.GaussianBlur(np.abs(wa-wb).mean(-1),(0,0),2.2)+(.0 if k<2 else -.004 if k==2 else .006)
        if best is None:best=e;FF=F.copy()
        else:m=e<best;best=np.where(m,e,best);FF[m]=F[m]
    FF=cv2.GaussianBlur(np.stack([cv2.medianBlur(FF[...,c],5) for c in (0,1)],-1),(0,0),.8)
    def junta(F,macio):
        wa,wb=smp(a,-t*F),smp(b,(1-t)*F)
        ca=sf(ok(f,g),-t*F);cb=sf(ok(g,f),(1-t)*F);d=np.clip((np.abs(cv2.GaussianBlur(wa-wb,(0,0),1.5)).max(-1)-.05)/.1,0,1) # onde discordam: usa so o lado confiavel / mais proximo
        ka=(1-t)*(ca+.05);kb=t*(cb+.05);k=ka/(ka+kb)
        if macio:k=cv2.GaussianBlur(k,(0,0),macio);d=d*0
        kd=1/(1+np.exp(-(k-.5)*14));k=k*(1-d)+kd*d
        return wa*k[...,None]+wb*(1-k[...,None]),d
    o,d=junta(FF,0)
    # borda de coisa rapida (carro passando atras de alguem): o movimento muda de repente e o recorte sai rasgado
    # ali o movimento e alisado e os dois quadros se misturam aos poucos, como borrao de movimento
    G=cv2.GaussianBlur(FF,(0,0),MACIO);salto=np.linalg.norm(FF-G,axis=-1)
    m=np.clip((salto-1.5)/3,0,1)*cv2.dilate(d.astype(np.float32),np.ones((9,9),np.uint8));m=np.clip(cv2.GaussianBlur(cv2.dilate(m,np.ones((9,9),np.uint8)),(0,0),4),0,1)[...,None]
    if m.max()<.02:return o
    return o*(1-m)+junta(G,3)[0]*m
def nit(a):g=cv2.cvtColor(a,cv2.COLOR_BGR2GRAY);return float(np.abs(g-cv2.GaussianBlur(g,(0,0),1.2)).mean())
rng=np.random.default_rng(7);alvo=None;T=(B-A)*5//2;T0=A*5//2
def quadros():
    global alvo
    for i in range(T0,T0+T):
        x=min((i+.25)*.4,N-1);n=int(x);t=x-n # deslocado: nenhum quadro sai "cru", nitidez por igual
        o=meio(n,t);yield i,o
        for D in (im,lim):
            for z in [z for z in D if z<n-R-1]:del D[z]
        for z in [z for z in fl if min(z[:2])<n-R-1]:del fl[z]
if __name__=='__main__':
    rd(A);ff=subprocess.Popen(['ffmpeg','-v','error','-y','-f','rawvideo','-pix_fmt','bgr24','-s',f'{W}x{H}','-r','60','-i','-','-threads','1','-c:v','libx264','-preset','veryfast','-crf','8','-pix_fmt','yuv444p','-f','mp4',O+'.parcial'],stdin=subprocess.PIPE)
    m=None
    for i,o in quadros():
        s=nit(np.clip(o,0,1));r=nit(rd(min(int(i*.4),N-1)))*.93;m=r if m is None else m*.95+r*.05
        o=o+np.clip((m/s-1)*1.3,0,1.2)*(o-cv2.GaussianBlur(o,(0,0),1.2))
        z=cv2.GaussianBlur(rng.normal(0,1,(H,W)).astype(np.float32),(0,0),.6);z/=z.std();o=o+(z*.009*(1-o.mean(-1)*.6))[...,None]
        ff.stdin.write((np.clip(o,0,1)*255+.5).astype(np.uint8).tobytes())
    ff.stdin.close();assert ff.wait()==0;os.rename(O+'.parcial',O);print('PRONTO',O)
