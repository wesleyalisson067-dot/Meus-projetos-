# tira o pisca-pisca e passa de 24 para 60 fps, um plano por vez:
#   python3 suave60.py prefixo_quadros n_quadros saida.mp4 [ini] [fim]
# 1) fluxo optico entre quadros seguidos  2) cada quadro vira a media dos 4 anteriores e 4 seguintes, alinhados pelo movimento
# 3) quadros novos nos tempos do 60 fps   4) mesma nitidez em todos e grao novo por cima
import sys,os,subprocess,numpy as np,cv2
P,N,O=sys.argv[1],int(sys.argv[2]),sys.argv[3];A=int(sys.argv[4]) if len(sys.argv)>4 else 0;B=int(sys.argv[5]) if len(sys.argv)>5 else N
if os.path.exists(O):print('JA',O);sys.exit()
cv2.setNumThreads(1);R=int(os.environ.get('RAIO','4'));C=float(os.environ.get('COR','.2'))
dis=cv2.DISOpticalFlow_create(cv2.DISOPTICAL_FLOW_PRESET_MEDIUM);dis.setFinestScale(1);dis.setVariationalRefinementIterations(5)
im={};fl={};lim={};H=W=0;X=Y=None
def rd(n):
    global H,W,X,Y
    if n not in im:
        a=cv2.imread(f'{P}{n:04d}.png').astype(np.float32)/255
        im[n]=a
        if X is None:H,W=a.shape[:2];Y,X=np.mgrid[0:H,0:W].astype(np.float32)
    return im[n]
def smp(a,f):return cv2.remap(a,X+f[...,0],Y+f[...,1],cv2.INTER_CUBIC if a.ndim==3 else cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE)
sf=lambda g,f:cv2.remap(g,X+f[...,0],Y+f[...,1],cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE)
gray=lambda a:cv2.GaussianBlur((cv2.cvtColor(np.clip(a,0,1),cv2.COLOR_BGR2GRAY)*255),(0,0),.8).astype(np.uint8)
def flow(a,b,src):
    if (a,b,src is lim) not in fl:fl[a,b,src is lim]=dis.calc(gray(src(a) if callable(src) else src[a]),gray(src(b) if callable(src) else src[b]),None)
    return fl[a,b,src is lim]
def fw(a,b):return flow(a,b,rd)
def ok(f,g,tol=1.):  # ida e volta tem de fechar
    e=np.linalg.norm(f+sf(g,f),axis=-1);m=np.linalg.norm(f,axis=-1);return np.exp(-(e/(tol+.06*m))**2)
def limpo(n):
    if n in lim:return lim[n]
    c=rd(n);s=c.copy();w=np.ones((H,W),np.float32)
    for d in (1,-1):
        F=None;conf=1.
        for k in range(1,R+1):
            m=n+d*k
            if not 0<=m<N:break
            f1,b1=fw(m-d,m),fw(m,m-d);cf=ok(f1,b1)
            if F is None:F=f1;conf=cf
            else:conf=conf*sf(cf,F);F=F+sf(f1,F)
            q=smp(rd(m),F);e=np.abs(cv2.GaussianBlur(q-c,(0,0),1.5)).max(-1)
            v=conf*np.exp(-(e/C)**2)*(1-.12*(k-1));out=(X+F[...,0]<0)|(X+F[...,0]>W-1)|(Y+F[...,1]<0)|(Y+F[...,1]>H-1);v[out]=0
            s+=q*v[...,None];w+=v
    lim[n]=np.clip(s/w[...,None],0,1);return lim[n]
def meio(n,t):
    a=limpo(n)
    if n+1>=N:return a
    b=limpo(n+1);f,g=flow(n,n+1,lim),flow(n+1,n,lim)
    p=-t*f;q=-(1-t)*g
    for _ in range(4):p=-t*sf(f,p);q=-(1-t)*sf(g,q)
    ca=sf(ok(f,g),p);cb=sf(ok(g,f),q);wa=(1-t)*(ca+.02);wb=t*(cb+.02)
    r=np.where(((ca+cb)<.04)[...,None],0,1);k=(wa/(wa+wb))[...,None]
    return smp(a,p)*k+smp(b,q)*(1-k)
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
