"""Gera cabelos e barbas em cartões (guias simuladas com pente, gravidade, cacho e colisão) + atlas de fios.
uso: python -I gente_cabelo.py <raiz> <tmp com base.npz e cil01.peca.gz> <pasta mhs> [ids separados por vírgula | atlas]
Formato .pelo.gz: cartões presos ao vértice-raiz, por isso servem em qualquer cabeça."""
import sys,json,gzip,struct,os
import numpy as np
import bpy
from mathutils.bvhtree import BVHTree
from mathutils import Vector
from PIL import Image,ImageDraw
R,TMP,MHS=sys.argv[1:4]; SO=sys.argv[4].split(',') if len(sys.argv)>4 else None
CP=R+'/assets/corpo/'; OUT=R+'/assets/pecas/cabelo/'; OB=R+'/assets/pecas/rosto/'; os.makedirs(OUT,exist_ok=True)
j=json.load(open(CP+'corpo.json')); b=gzip.open(CP+'corpo.bin.gz').read()
g=lambda n:np.frombuffer(b,j['blocos'][n][2],j['blocos'][n][1],j['blocos'][n][0])
P=np.load(TMP+'/base.npz')['P'].astype(np.float64); rv=g('rv'); uv=g('uv').reshape(-1,2); tri=g('tri').reshape(-1,3); io={o[0]:i for i,o in enumerate(j['ossos'])}
T=rv[tri].astype(int); inter=(uv[tri[:,0],0]<.2)&(uv[tri[:,0],1]>.545)&(uv[tri[:,0],1]<.635); T2=T[~inter]; bv=BVHTree.FromPolygons([Vector(p) for p in P[:13380].tolist()],T2.tolist())
E=P[j['juntas'][io['eye_l']]].mean(0); CEN=np.array([0,E[1]+.022,E[2]-.062]) # centro da cabeça
from scipy.ndimage import gaussian_filter
M=np.asarray(Image.open(CP+'pele/mascara.webp').convert('RGB'),np.float32)/255
hu=np.stack([(uv[:,0]-.636)/.362,(uv[:,1]-.143)/.681],1)
cab=(uv[:,0]>.64)&(uv[:,1]>.1486)&(uv[:,1]<.83)&(P[rv][:,1]>.6)
def amostra(canal,n,rng,minimo=.5,filtro=None,peso=None):
    F=np.where(cab[tri].all(1))[0]; p=P[rv[tri[F]]]; cr=np.cross(p[:,1]-p[:,0],p[:,2]-p[:,0]); A=np.linalg.norm(cr,axis=1); out=[]
    N=cr/(A[:,None]+1e-12); w=A.copy()
    if peso is not None: w=w*np.array([peso(c) for c in p.mean(1)])
    w/=w.sum(); cand=[]; tent=0
    while len(cand)<n*14 and tent<60:
        tent+=1; k=rng.choice(len(F),n*8,p=w); r=rng.random((len(k),2)); s=np.sqrt(r[:,0]); B=np.stack([1-s,s*(1-r[:,1]),s*r[:,1]],1); u=(hu[tri[F[k]]]*B[...,None]).sum(1); m=M[np.clip(((1-u[:,1])*M.shape[0]).astype(int),0,M.shape[0]-1),np.clip((u[:,0]*M.shape[1]).astype(int),0,M.shape[1]-1),canal]
        q=(p[k]*B[...,None]).sum(1); ok=m>minimo
        if filtro is not None: ok&=np.array([filtro(x) for x in q])
        cand+= [(q[i],N[k[i]],rv[tri[F[k[i]]]],B[i]) for i in np.where(ok)[0]]
    # espalha: escolha do mais distante (disco de Poisson aproximado)
    Q=np.array([c[0] for c in cand]); 
    if not len(Q): return []
    if peso is None:
        d=np.full(len(Q),1e9); s=[int(rng.integers(len(Q)))]
        for _ in range(min(n,len(Q))-1): d=np.minimum(d,((Q-Q[s[-1]])**2).sum(1)); s.append(int(d.argmax()))
    else: s=rng.choice(len(Q),min(n,len(Q)),replace=False)
    nv=[]
    for i in s: c=cand[i]; nn=c[1]; nv.append((c[0],nn*(1 if nn@(c[0]-CEN)>0 else -1),c[2],c[3]))
    return nv
def fora(p,h):
    a=bv.find_nearest(Vector(p)); 
    if a[0] is None: return p,None,9
    q=np.array(a[0]);n=np.array(a[1]);d=(p-q)@n
    if d<h: 
        p=p+n*(h-d) if d>-.03 else q+n*h
    return p,n,d
nz=lambda v:v/(np.linalg.norm(v)+1e-9)
def ruido(p,s,f): return np.array([np.sin(p[1]*f+s)+np.sin(p[2]*f*1.7+s*2.3),np.sin(p[0]*f*1.3+s*1.7)+np.sin(p[2]*f+s),np.sin(p[0]*f+s*3.1)+np.sin(p[1]*f*1.9+s)])*.5
class Pelo:
    def __init__(s,seed=1): s.C=[];s.rng=np.random.default_rng(seed)
    def guia(s,r,comp,pente,n=8,h=.004,grav=.5,cola=.8,ruid=.0,freq=30,levanta=.5,cacho=(0,0),rig=.35):
        p,nn=r[0].copy(),r[1]; pz=np.ones(n) if comp<.07 else np.clip(.22+.3*np.arange(n),0,1.); segs=comp*pz/pz.sum(); tac=np.cumsum(segs)/comp; pts=[p-nn*(.002 if comp<.05 else .0002)]; d=nz(nn*levanta+pente(p,0)*(1-levanta*.6)); sd=s.rng.random()*6.28; p=p+d*0
        for i in range(n):
            t=tac[i]; seg=segs[i]; c=pente(p,t); d=nz(d*rig+c*cola*(1-rig)+np.array([0,-1,0])*grav*(.25+t)+ruido(p,sd,freq)*ruid); q=p+d*seg; q,nq,di=fora(q,max(.0022,h*(.35+.65*min(1,t*3))) if comp>=.05 else h*(.35+.65*min(1,t*3))); 
            if nq is not None and di<h*1.5: d=nz(d-nq*min(0,d@nq))
            p=q; pts.append(p)
        pts=np.array(pts)
        if cacho[0]:
            tg=np.gradient(pts,axis=0); L=np.linspace(0,1,len(pts)); 
            for i in range(1,len(pts)):
                tt=nz(tg[i]); a=nz(np.cross(tt,[.3,.1,1])); bb=np.cross(tt,a); f=cacho[1]*comp*L[i]*6.283+sd; k=cacho[0]*min(1,L[i]*2.5); pts[i]=pts[i]+(a*np.cos(f)+bb*np.sin(f))*k
        return pts
    def cartao(s,r,pts,larg,faixa,camada=0,torce=0,ponta=.55,flex=1,v0=None,v1=1,largf=None):
        n=len(pts)-1; L0=np.linalg.norm(np.diff(pts,axis=0),axis=1).sum()
        if L0<.046 and v0 is None and faixa!=6: q_=int(s.rng.integers(4)); v0,v1,faixa=q_*.25+.004,q_*.25+.246,7; larg=min(larg*1.35,.004+L0*.85); ponta=1.1
        v0=max(0,v1-min(1,L0/larg*.094*1.15)) if v0 is None else v0; tg=np.gradient(pts,axis=0); V=[]; ln=np.r_[0,np.cumsum(np.linalg.norm(np.diff(pts,axis=0),axis=1))]; ln/=ln[-1]; wa=None
        for i in range(n+1):
            t=nz(tg[i]); a=bv.find_nearest(Vector(pts[i])); nn=nz(pts[i]-np.array(a[0])) if a[3]>.004 else np.array(a[1]); nn=nz(nn*.7+nz(pts[i]-CEN)*.3) if pts[i][1]>E[1]-.08 else nn
            w=nz(np.cross(t,nn)); 
            if wa is not None and w@wa<0: w=-w
            if wa is not None: w=nz(w*.5+wa*.5)
            wa=w; no=nz(np.cross(w,t)); ang=torce*(.3+.7*ln[i]); w2=w*np.cos(ang)+no*np.sin(ang); L=larg*(1-(1-ponta)*ln[i]**1.5) if largf is None else larg*largf(ln[i])
            vol=pts[i]-CEN; vol[1]*=.6; sh=nz(nz(vol)*.65+nn*.5) if pts[i][1]>E[1]-.1 else nz(nn*.7+vol*3)
            for k in(-1,1): V.append((pts[i]+w2*L*.5*k,nz(sh+w2*k*.35),t,(faixa+ (.5+k*.46))/8,v0+(v1-v0)*ln[i],ln[i]))
        s.C.append(dict(r=r,V=V,n=n,cam=camada,id=s.rng.random(),flex=flex))
    def tubo(s,r,pts,raio,faixa,lados=5,camada=.8,flex=.5,rep=1,ref=None):
        n=len(pts)-1; tg=np.gradient(pts,axis=0); V=[]; a=None; ln=np.linspace(0,1,n+1)
        for i in range(n+1):
            t=nz(tg[i]); a=nz(np.cross(t,[0,.2,1]) if a is None else a-t*(a@t)); bb=np.cross(t,a); ra=raio(ln[i]) if callable(raio) else raio
            for k in range(lados+1): f=k/lados*6.283; o=a*np.cos(f)+bb*np.sin(f)*.75; V.append((pts[i]+o*ra,nz(o),t,(faixa+.08+.84*k/lados)/8,(.08+.70*((ln[i]*rep)%1.0001)),ln[i]))
        s.C.append(dict(r=r,V=V,n=n,cam=camada,id=s.rng.random(),flex=flex,lados=lados+1))
    def salva(s,arq,lod1=.34,extra=None):
        C=s.C; s.rng.shuffle(C); vs=[];ca=[];t0=[];t1=[];t2=[]; RA=[];BA=[]
        def poe(c,passo,esc,dest):
            m=c.get('lados',2); o=len(vs); rows=list(range(0,c['n']+1,passo)); 
            if rows[-1]!=c['n']: rows.append(c['n'])
            for i in rows:
                L=c['V'][i*m:(i+1)*m]; ce=np.mean([v[0] for v in L],0)
                for v in L: vs.append(((ce+(v[0]-ce)*esc),v[1],v[2],v[3],v[4],v[5],c)); ca.append(c['k'])
            for i in range(len(rows)-1):
                for k in range(m-1): a=o+i*m+k; dest.extend([a,a+1,a+m,a+1,a+m+1,a+m])
        for k,c in enumerate(C): c['k']=k; RA.append(c['r'][2]);BA.append(c['r'][3]); poe(c,1,1,t0)
        ordem=sorted(C,key=lambda c:-(c.get('lados',0)>0)); q1=[c for c in ordem if c.get('lados') or s.rng.random()<lod1]
        for c in q1: poe(c,2,1 if c.get('lados') else 1/lod1**.62,t1)
        for c in q1:
            if c.get('lados') or s.rng.random()<.45: poe(c,4,1 if c.get('lados') else 1/lod1**1.15,t2)
        n=len(vs); RA=np.array(RA,np.uint16);BA=np.array(BA); base=(P[RA.astype(int)]*BA[...,None]).sum(1); ca=np.array(ca); off=np.array([v[0] for v in vs])-base[ca]; q=float(np.abs(off).max())/32767
        B={};bl=bytearray()
        def put(k,a):
            while len(bl)%4: bl.append(0)
            B[k]=[len(bl),int(a.size),a.dtype.name]; bl.extend(a.tobytes())
        put('raiz',RA); put('bar',np.round(BA*65535).clip(0,65535).astype(np.uint16)); put('car',ca.astype(np.uint16)); put('off',np.round(off/q).astype(np.int16)); put('nor',np.round(np.array([v[1] for v in vs])*127).astype(np.int8)); put('tan',np.round(np.array([v[2] for v in vs])*127).astype(np.int8)); put('uv',np.round(np.array([[v[3]*.75,v[4]] for v in vs]).clip(0,1)*65535).astype(np.uint16))
        put('dado',np.array([[v[5]*255,v[6]['id']*255,min(1,v[6]['cam'])*255,min(1,v[6]['flex'])*255] for v in vs]).clip(0,255).astype(np.uint8)); 
        for k,t in(('tri0',t0),('tri1',t1),('tri2',t2)): put(k,np.array(t,np.uint16 if n<65536 else np.uint32))
        ref=[abs(P[5399,0]-P[11998,0]),abs(P[791,1]-P[881,1]),abs(P[962,2]-P[5320,2])]
        h=json.dumps({'n':n,'q':q,'ref':ref,'comp':float(np.abs(off[:,1]).max()),**(extra or {}),'blocos':B},separators=(',',':')).encode(); h+=b' '*(-len(h)%4)
        f=arq+'.pelo.gz'; open(f,'wb').write(gzip.compress(struct.pack('<I',len(h))+h+bytes(bl),9,mtime=0)); print(os.path.basename(arq),'cartoes',len(C),'verts',n,'tris',len(t0)//3,len(t1)//3,len(t2)//3,'kb',os.path.getsize(f)//1024,flush=True)
# ---------------- penteados
Y=lambda p:p-CEN
def tang(p,d): # projeta na superfície da cabeça
    n=nz((p-CEN)*[1,1.0,.85]); return nz(d-n*(d@n))
def radial(c): return lambda p,t:tang(p,Y(p)-np.array(c))
def divide(lado=0.,frente=.25,tras=0.): # risca em x=lado, cai para os dois lados
    def f(p,t):
        q=Y(p); s=1 if q[0]>lado else -1; at=float(np.clip((-.015-q[2])/.05,0,1)); return nz(tang(p,np.array([s*(1.0-.86*at),-.35-.65*at,frente*np.clip(q[2]*12,-1,1)-tras]))) if q[1]>-.0 or abs(q[0])<.06 else np.array([0,-1.,-.1-tras*.3])
    return f
def varre(v,k=0): return lambda p,t:tang(p,np.array(v,float)+np.array([np.sign(Y(p)[0])*k,0,0]))
def junta(alvo): return lambda p,t:nz(np.array(alvo)-p)
faixas_curto=[0,1,2,3]
DENS=1.3
def camadas(s,n,comp,pente,larg=.016,var=.25,fx=(1,2,2,3,3),h=(.003,.012),nseg=8,filtro=None,peso=None,compf=None,torce=.25,mecha=.55,**k):
    for cam,(fr,hh) in enumerate(((.45,h[0]),(.35,(h[0]+h[1])/2),(.20,h[1]))):
        R_=amostra(0,int(n*DENS*fr),s.rng,filtro=filtro,peso=peso)
        if not R_: continue
        G=[]
        for r in R_:
            c=comp*(compf(r[0]) if compf else 1)*(1+var*(s.rng.random()*2-1))
            G.append(s.guia(r,c,pente,n=nseg,h=hh*(.7+.6*s.rng.random()),**k) if c>=.006 else None)
        vivos=[i for i,g in enumerate(G) if g is not None]; chefes=vivos[::9]; Q=np.array([R_[i][0] for i in chefes]) if chefes else None
        for i in vivos:
            pts=G[i]; r=R_[i]
            if mecha and comp>.06:
                j=chefes[int(((Q-r[0])**2).sum(1).argmin())]; cp=G[j]; L=np.linalg.norm(np.diff(pts,axis=0),axis=1).sum()
                if j!=i and np.linalg.norm(R_[j][0]-r[0])<.03:
                    t=np.linspace(0,1,len(pts))[:,None]; w=mecha*min(1,(comp-.06)/.08)*np.clip(t*1.4-.15,0,1); pts=pts*(1-w)+(cp+(pts[0]-cp[0])*.25)*w
            s.cartao(r,pts,larg*.92*(1.15-.25*cam)*(.8+.4*s.rng.random()),fx[int(s.rng.integers(len(fx)))] if cam<2 else [3,4,4,5][int(s.rng.integers(4))],camada=cam/2,torce=s.rng.normal()*torce)
lateral=lambda y0,k=1:(lambda p:np.clip((Y(p)[1]-y0)/.045,0,1)**k) # curto dos lados
H={}
FR=lambda p,k=.5:1-(1-k)*float(np.clip((Y(p)[2]-.03)/.03,0,1))-.45*float(np.clip((-.03-Y(p)[1])/.03,0,1)) # frente e nuca mais curtas
def pen(f): H[f.__name__]=f; return f
@pen
def curto(s): camadas(s,880,.042,lambda p,t:tang(p,[Y(p)[0]*2.,-.35,1.0 if Y(p)[1]>.03 else -.7]),larg=.0125,grav=.18,levanta=.75,ruid=.35,h=(.003,.013),nseg=5,compf=lambda p:.32+.68*lateral(0.)(p),peso=None)
@pen
def risca_lado(s):
    nuca(s,300,.045)
    risca(s,.030,.085,lambda p,t:tang(p,[-1.0 if Y(p)[0]<.030 else 1.,-.1 if Y(p)[0]<.030 else -.6,.3-.8*(Y(p)[2]<.0)]),n=110,grav=.25,levanta=.4,ruid=.08,nseg=7)
    camadas(s,560,.085,lambda p,t:(tang(p,[ -1.0,-.1,.35-.9*(Y(p)[2]<.0)]) if Y(p)[0]<.030 and Y(p)[1]>.02 else tang(p,[np.sign(Y(p)[0])*.4,-1,-.45])),larg=.015,grav=.25,levanta=.45,ruid=.12,h=(.003,.017),nseg=7,compf=lambda p:.22+.78*lateral(.025)(p))
@pen
def tras_medio(s): nuca(s,220,.075); camadas(s,520,.15,lambda p,t:nz(tang(p,[Y(p)[0]*3.,-.05-.75*float(np.clip((.045-Y(p)[1])/.05,0,1))*float(np.clip((.02-Y(p)[2])/.06,0,1)),-1.0])),larg=.019,grav=.35,levanta=.5,ruid=.16,h=(.004,.018),nseg=9,compf=lambda p:.62+.38*lateral(.0)(p))
def nuca(s,n,comp,y=.035): # camada extra atrás, que é o lado que a câmera mais vê
    camadas(s,n,comp,lambda p,t:nz(tang(p,[Y(p)[0]*2.5,-1,-.25])),larg=.0145,var=.35,grav=.35,levanta=.28,ruid=.12,h=(.0035,.012),nseg=6,filtro=lambda p:Y(p)[2]<.02 and Y(p)[1]<y,compf=lambda p:1-.55*float(np.clip((-.045-Y(p)[1])/.04,0,1)),cacho=(.002,1.5))
@pen
def desgrenhado(s): nuca(s,330,.062); camadas(s,560,.088,lambda p,t:tang(p,Y(p)*[1.3,.0,1.1]+[.02,-.05,-.005]),larg=.014,grav=.45,levanta=.45,ruid=.24,freq=45,h=(.003,.015),nseg=8,compf=lambda p:(.6+.4*lateral(0)(p))*FR(p,.72),cacho=(.0035,2.0))
@pen
def tigela(s):
    nuca(s,240,.045)
    borda=E[1]+.034
    def comp(p): q=Y(p); r=max(.0,(p[1]-borda)); return np.clip((r*1.25+.35*np.hypot(q[0],q[2])*(q[1]>.05)+.018)/.12,.12,1.25)
    camadas(s,430,.12,lambda p,t:tang(p,Y(p)*[1.,0,1.]+[0,-.03,0]),larg=.018,var=.06,grav=.35,levanta=.35,ruid=.06,h=(.004,.014),nseg=8,compf=lambda p:comp(p) if p[1]>borda else .10,ponta=1) if 0 else camadas(s,430,.12,lambda p,t:tang(p,Y(p)*[1.,0,1.]+[0,-.03,0]),larg=.018,var=.05,grav=.35,levanta=.35,ruid=.06,h=(.004,.014),nseg=8,compf=lambda p:comp(p) if p[1]>borda else .10)
@pen
def tonsura(s): camadas(s,820,.036,lambda p,t:tang(p,Y(p)*[1.,0,1.]+[0,-.05,.0]),larg=.012,grav=.4,levanta=.5,ruid=.25,h=(.003,.012),nseg=5,filtro=lambda p:np.hypot(Y(p)[0],Y(p)[2]+.018)>.052+.004*np.sin(p[0]*300) or Y(p)[1]<.03)
@pen
def calvo_coroa(s): camadas(s,680,.045,lambda p,t:tang(p,[np.sign(Y(p)[0])*.3,-1,-.7]),larg=.012,grav=.4,levanta=.35,ruid=.3,h=(.003,.011),nseg=5,filtro=lambda p:Y(p)[1]<.030+.012*np.clip(-Y(p)[2]*10,-1,1))
def risca(s,lado,comp,pente,n=130,larg=.015,**k): # fileiras junto à risca, para não abrir clareira no topo
    camadas(s,n,comp,pente,larg=larg,h=(.0045,.011),filtro=lambda p:abs(Y(p)[0]-lado)<.017 and Y(p)[1]>.022,**k)
@pen
def ombro(s): risca(s,.0,.27,divide(.0,.15,.35),grav=.55,levanta=.4,ruid=.05,nseg=11); camadas(s,560,.27,divide(.0,.15,.35),larg=.017,grav=.55,levanta=.35,ruid=.10,h=(.004,.020),nseg=10,cacho=(.0045,1.4))
@pen
def longo_liso(s): risca(s,.004,.46,divide(.004,.05,.45),grav=.6,levanta=.4,ruid=.03,nseg=12); camadas(s,560,.46,divide(.004,.05,.45),larg=.019,var=.20,grav=.62,levanta=.3,ruid=.05,h=(.004,.018),nseg=11,cacho=(.003,1.0))
@pen
def longo_ondulado(s): risca(s,-.018,.42,divide(-.018,.15,.4),n=150,grav=.55,levanta=.45,ruid=.07,nseg=13,cacho=(.007,2.8)); camadas(s,540,.42,divide(-.018,.15,.4),larg=.020,var=.25,grav=.55,levanta=.42,ruid=.12,h=(.005,.027),nseg=14,cacho=(.0095,2.8))
@pen
def cacheado(s): nuca(s,240,.07); camadas(s,600,.115,lambda p,t:tang(p,Y(p)*[1.4,.1,1.2]+[0,-.03,-.02]),larg=.020,var=.35,fx=(6,6,2,3),grav=.38,levanta=.8,ruid=.3,h=(.004,.026),nseg=11,cacho=(.0080,2.6),compf=lambda p:(.75+.25*lateral(0)(p))*FR(p))
@pen
def crespo(s):
    for cam,h_ in enumerate((.012,.024,.034)):
        for r in amostra(0,[240,260,240][cam],s.rng): 
            pts=s.guia(r,h_+.012,lambda p,t:nz(Y(p)),n=5,h=0,grav=.05,levanta=1,ruid=.7,freq=140,cacho=(.0035,1.6)); s.cartao(r,pts,.024,6,camada=cam/2,torce=s.rng.normal()*1.5,ponta=1.25,flex=.1)
def topo(G,cola=1.): 
    def f(p,t):
        d=np.array(G)-p; L=np.linalg.norm(d); return nz(tang(p,d)*min(1,L*14)+d/L*max(0,1-L*14))
    return f
def presa(s,G,n,filtro=None,larg=.020,h=.006,folga=1.0):
    for r in amostra(0,n,s.rng,filtro=filtro):
        L=np.linalg.norm(np.array(G)-r[0])*1.22*folga; pts=s.guia(r,L,topo(G),n=8,h=h*(.6+.8*s.rng.random()),grav=0,levanta=.15,ruid=.03,rig=.15); k=np.linspace(0,1,len(pts))[:,None]**3; pts=pts*(1-k*.75)+np.array(G)*k*.75; s.cartao(r,pts,larg,int(s.rng.integers(3)),camada=.5,torce=.1*s.rng.normal(),flex=.05,ponta=.45,v1=.8)
def rabo(s,G,dirc,comp,n,raio=.012,larg=.02,cacho=(.004,1.2),grav=.55):
    r0=min(amostra(0,60,s.rng),key=lambda r:np.linalg.norm(r[0]-G)); G=np.array(G)
    for _ in range(n):
        o=s.rng.normal(size=3)*raio*.6; r=(G+o*.4,nz(np.array(dirc)),r0[2],r0[3]); pts=s.guia(r,comp*(.75+.4*s.rng.random()),lambda p,t:nz(np.array(dirc)*max(0,1-t*3)+np.array([0,-1,0])*t+o*18*(1-t)),n=11,h=.008+.014*s.rng.random(),grav=grav,levanta=1,ruid=.08,cacho=cacho,rig=.5); s.cartao(r,pts,larg*(.7+.6*s.rng.random()),int(s.rng.integers(5)),camada=.5+.5*s.rng.random(),torce=s.rng.normal()*.6)
def tranca(s,pts,raio,voltas,r0,flex=.6):
    n=int(voltas*7); L=np.linspace(0,1,n+1); idx=np.linspace(0,len(pts)-1,n+1); C=np.stack([np.interp(idx,np.arange(len(pts)),pts[:,k]) for k in range(3)],1); tg=np.gradient(C,axis=0); a=None; Q=[[],[],[]]
    for i in range(n+1):
        t=nz(tg[i]); nr=bv.find_nearest(Vector(C[i])); nn=nz(C[i]-np.array(nr[0])); w=nz(np.cross(t,nn)); w=w if a is None or w@a>0 else -w; a=w; k=raio*(1-.45*L[i]**2)
        for m in range(3): f=L[i]*voltas*6.283/1.5+m*2.0944; Q[m].append(C[i]+w*np.sin(f)*k*.95+np.cross(w,t)*np.sin(2*f)*k*.42)
    for m in range(3): s.tubo(r0,np.array(Q[m]),lambda t:raio*.66*(1-.45*t*t)*(1 if t<.95 else .6),int([0,1,0][m]),camada=.9,rep=voltas/2.,flex=flex)
    for _ in range(9): # ponta solta
        o=s.rng.normal(size=3)*raio*.35; e=C[-1]; p2=np.array([e+o+(np.array([0,-1,0])+s.rng.normal(size=3)*.18)*.045*k for k in np.linspace(0,1,4)]); s.cartao((e,None,r0[2],r0[3]),p2,raio*1.3,3+int(s.rng.integers(2)),camada=.9,flex=flex)
def raizp(s,G): return min(amostra(0,80,s.rng),key=lambda r:np.linalg.norm(r[0]-np.array(G)))
def cai(G,d0,comp,h=.014,n=16,lado=0): # linha central de trança que escorre pelas costas/ombro
    p=np.array(G,float); d=nz(np.array(d0,float)); o=[p]; 
    for i in range(n): d=nz(d*.55+np.array([lado*.25,-1,0])*.45); p=p+d*comp/n; p,_,_=fora(p,h); o.append(p)
    return np.array(o)
FT=lambda s,n=60,comp=.05: camadas(s,n,comp,divide(0,.6,-.2),larg=.007,fx=(4,5),grav=.4,levanta=.4,ruid=.2,h=(.004,.010),nseg=6,filtro=lambda p:Y(p)[2]>.045 or (abs(Y(p)[0])>.05 and Y(p)[1]<.02 and Y(p)[2]>.0))
@pen
def coque(s): G=CEN+[0,.098,-.045]; presa(s,G,330); s_=s; FT(s,40,.06); 
@pen
def rabo_cavalo(s): G=CEN+[0,.052,-.118]; presa(s,G,330); rabo(s,G,[0,.1,-1],.30,95); FT(s,55,.09)
@pen
def tranca_costas(s): G=CEN+[0,-.012,-.112]; presa(s,G,330); tranca(s,cai(G,[0,-.4,-.7],.36,.016),.017,9,raizp(s,G)); FT(s,60,.10)
@pen
def trancas_duas(s):
    for l in(1,-1): G=CEN+[l*.072,-.045,-.055]; presa(s,G,170,filtro=lambda p,l=l:Y(p)[0]*l>-.001); tranca(s,cai(G,[l*.3,-1,.1],.33,.015,lado=l*.1),.0135,10,raizp(s,G))
    FT(s,50,.09)
@pen
def coroa_tranca(s):
    G=CEN+[0,-.02,-.105]; presa(s,G,300); a=np.linspace(-2.75,2.75,34); L=[]
    for t in a: p=CEN+np.array([np.sin(t)*.080,.066-.030*(1-np.cos(t))*.6,np.cos(t)*.085]); q=bv.find_nearest(Vector(p)); L.append(np.array(q[0])+np.array(q[1])*.010)
    tranca(s,np.array(L),.0125,13,raizp(s,CEN+[0,.08,.04]),flex=0); rabo(s,G,[0,-.5,-.6],.30,95,raio=.02,cacho=(.008,2.4)); FT(s,50,.13)
@pen
def meio_preso(s): # longo, frente presa atrás com duas tranças finas (élfico)
    camadas(s,420,.47,lambda p,t:nz(tang(p,[np.sign(Y(p)[0])*.45,-.7,-.75])) if Y(p)[1]>-.03 and abs(Y(p)[0])<.075 else np.array([0,-1,-.25]),larg=.018,var=.18,grav=.6,levanta=.2,ruid=.05,h=(.003,.014),nseg=11,cacho=(.003,1))
    G=CEN+[0,.018,-.112]; presa(s,G,150,filtro=lambda p:Y(p)[2]>-.02 and Y(p)[1]>.0,h=.014,folga=1.05)
    for l in(1,-1):
        L=[];
        for t in np.linspace(.62,3.0,22): p=CEN+np.array([l*np.sin(t)*.085,.050-.032*(t-.62)/2.4,np.cos(t)*.095]); q=bv.find_nearest(Vector(p)); L.append(np.array(q[0])+np.array(q[1])*.016)
        tranca(s,np.array(L),.0065,11,raizp(s,L[0]),flex=0)
@pen
def viking(s): # lados raspados, topo trançado
    G=CEN+[0,.030,-.118]; f=lambda p:abs(Y(p)[0])<.050+.010*np.clip(-Y(p)[2]*10,0,1) and Y(p)[1]>.012; presa(s,G,230,filtro=f,h=.012); tranca(s,cai(G,[0,-.2,-.9],.25,.016),.0165,7,raizp(s,G))
@pen
def moicano(s): camadas(s,330,.085,lambda p,t:nz(tang(p,[-Y(p)[0]*8,0,-.35])+nz(Y(p))*.9*(1-t*.6)),larg=.017,grav=.05,levanta=1,ruid=.18,h=(.004,.02),nseg=7,filtro=lambda p:abs(Y(p)[0])<.027 and Y(p)[1]>-.01,compf=lambda p:.75+.4*np.clip(Y(p)[2]*8,-.5,1))
@pen
def dreads(s):
    for r in amostra(0,92,s.rng):
        pts=s.guia(r,.30*(.8+.35*s.rng.random()),divide(0,.0,.7),n=13,h=.010+.014*s.rng.random(),grav=.6,levanta=.45,ruid=.12,cacho=(.004,1.2)); s.tubo(r,pts,lambda t:.0062*(1-.25*t) if t>.05 else .0045,6,lados=4,camada=s.rng.random(),rep=3,flex=.8)
@pen
def franja_longa(s):
    risca(s,.0,.40,divide(.0,-.1,.5),grav=.6,levanta=.4,ruid=.03,nseg=12)
    camadas(s,520,.40,lambda p,t:(tang(p,[Y(p)[0]*3,-.2,1.]) if Y(p)[2]>.035 and Y(p)[1]>.05 and abs(Y(p)[0])<.045 else divide(0,-.1,.4)(p,t)),larg=.018,var=.16,grav=.6,levanta=.3,ruid=.05,h=(.004,.018),nseg=11,cacho=(.0025,1),compf=lambda p:.30 if Y(p)[2]>.035 and Y(p)[1]>.05 and abs(Y(p)[0])<.045 else 1)
@pen
def pajem(s): # corte de pajem: franja reta e pontas viradas para dentro na altura do queixo
    risca(s,0,.17,divide(.0,.1,.2),grav=.55,levanta=.4,ruid=.03,nseg=11)
    fr=lambda p:Y(p)[2]>.035 and Y(p)[1]>.04 and abs(Y(p)[0])<.055
    camadas(s,640,.19,lambda p,t:(tang(p,[Y(p)[0]*.8,-.25,1.]) if fr(p) else nz(divide(0,.0,.15)(p,t)+np.array([0,0,0]) - nz(np.array([p[0],0,p[2]-CEN[2]]))*max(0,t-.6)*1.3)),larg=.018,var=.07,grav=.5,levanta=.5,ruid=.03,h=(.004,.022),nseg=11,compf=lambda p:.42 if fr(p) else 1)
@pen
def no_guerreiro(s): # lados raspados, topo puxado num nó alto
    G=CEN+[0,.092,-.060]; f=lambda p:abs(Y(p)[0])<.056 and Y(p)[1]>.012 or (Y(p)[2]<-.03 and Y(p)[1]>.01 and abs(Y(p)[0])<.065); presa(s,G,330,filtro=f,h=.010)
    a=np.linspace(0,1,20); C_=np.array([G+np.array([.030*np.cos(t*9.4)*(1-.3*t),.008+.026*np.sin(np.pi*t)+.008*t,.030*np.sin(t*9.4)*(1-.3*t)]) for t in a]); tranca(s,C_,.015,7,raizp(s,G),flex=0); rabo(s,G+[0,.01,-.022],[0,-.2,-1],.13,45,raio=.012,larg=.017)
@pen
def trancas_guerra(s): # solto, com várias tranças finas
    risca(s,.004,.34,divide(.004,.0,.6),grav=.6,levanta=.4,ruid=.05,nseg=12); camadas(s,480,.34,divide(.004,.0,.6),larg=.019,var=.3,grav=.6,levanta=.35,ruid=.1,h=(.004,.018),nseg=12,cacho=(.005,2.0))
    for l in(1,-1):
        for z,c_ in((.040,.30),(-.005,.36),(-.050,.33)):
            G=CEN+[l*.085,.040,z]; q=bv.find_nearest(Vector(G)); G=np.array(q[0])+np.array(q[1])*.016; tranca(s,cai(G,[l*.5,-1,0],c_,.026,lado=l*.12),.0068,13,raizp(s,G),flex=.75)
@pen
def rabo_baixo(s): G=CEN+[0,-.055,-.100]; presa(s,G,380,h=.008); rabo(s,G,[0,-.8,-.5],.26,100,raio=.014,cacho=(.005,1.6),grav=.7); FT(s,45,.12)
@pen
def camponesa(s): # trança grossa jogada sobre o ombro
    risca(s,-.02,.15,divide(-.02,-.1,.7),grav=.4,levanta=.35,ruid=.03,nseg=9)
    G=CEN+[.070,-.065,-.055]; presa(s,G,360,h=.008); L=[G,G+[.016,-.075,.040],G+[.014,-.15,.090],G+[.006,-.23,.120],G+[0,-.31,.128]]; P_=[fora(np.array(q,float),.024)[0] for q in L]; a=np.linspace(0,4,22); tranca(s,np.stack([np.interp(a,np.arange(5),[q[k] for q in P_]) for k in range(3)],1),.021,9,raizp(s,G),flex=.4); FT(s,70,.12)
# ---------------- barbas (canal 1 da máscara)
BOCA=E[1]-.067
def barba(s,n,comp,compf=None,filtro=None,larg=.009,fx=(1,2,2,3,3,4),h=(.0012,.006),grav=.38,ruid=.14,cacho=(.0011,1.3),nseg=6,frente=.22,levanta=.36,minimo=.35,var=.3,penugem=.45):
    def pt(p,t): q=p-E; return nz(np.array([p[0]*5*(1-.6*t),-1.,frente if p[2]>E[2]-.03 else .1]))
    for cam,(fr,hh) in enumerate(((.5,h[0]),(.35,sum(h)/2),(.15,h[1]))):
        for r in amostra(1,int(n*1.3*fr),s.rng,minimo=minimo,filtro=filtro):
            c=comp*(compf(r[0]) if compf else 1)*(1+var*(s.rng.random()*2-1))
            if c<.003: continue
            pts=s.guia(r,c,pt,n=nseg,h=hh*(.7+.6*s.rng.random()),grav=grav,levanta=levanta,ruid=ruid,freq=90,cacho=cacho); s.cartao(r,pts,larg*(.8+.4*s.rng.random()),fx[int(s.rng.integers(len(fx)))] if cam<2 else 5,camada=cam/2,torce=s.rng.normal()*.35,flex=min(1,c*8))
    for r in amostra(1,int(n*penugem),s.rng,minimo=.12,filtro=filtro): # penugem: a barba não termina num degrau
        pts=s.guia(r,.007+.006*s.rng.random(),pt,n=2,h=.0007+.0012*s.rng.random(),grav=grav,levanta=.3,ruid=.3,freq=90); s.cartao(r,pts,.008,4,camada=.35,flex=0)
acima=lambda p:p[1]>BOCA+.004 and abs(p[0])<.036
queixo=lambda p:abs(p[0])<.024 and p[1]<BOCA-.008
def bigode(s,n=110,comp=.020,sobe=0.,larg=.0045):
    for r in amostra(1,n,s.rng,minimo=.22,filtro=lambda p:BOCA+.005<p[1]<BOCA+.024 and abs(p[0])<.030 and p[2]>E[2]+.012):
        sg=np.sign(r[0][0]) or 1; pts=s.guia(r,comp*(.8+.4*s.rng.random())*(.75+abs(r[0][0])*18*(.6+sobe)),lambda p,t:nz(np.array([sg*(.75+.3*abs(p[0])*30),-.75+sobe*t*2.0,.1])),n=6,h=.0022+.003*s.rng.random(),grav=.12*(1-min(1,sobe)),levanta=.35,ruid=.10); s.cartao(r,pts,larg*(.8+.5*s.rng.random()),1+int(s.rng.integers(4)),camada=s.rng.random(),torce=s.rng.normal()*.25,flex=.1)
BB={}
def bar(f): BB[f.__name__]=f; return f
@bar
def curta(s): barba(s,1500,.0085,larg=.0085,nseg=2,h=(.0006,.0018),ruid=.3,levanta=.3,var=.4,penugem=.3); bigode(s,170,.009)
@bar
def cheia(s): barba(s,820,.032,larg=.0085,nseg=5,compf=lambda p:.45+.55*np.clip((BOCA+.02-p[1])/.05,0,1)); bigode(s,190,.016)
@bar
def longa(s): barba(s,720,.12,larg=.011,var=.4,nseg=8,compf=lambda p:.22+.78*np.clip((BOCA+.005-p[1])/.045,0,1)*np.clip(1.25-abs(p[0])*9,.35,1),grav=.5,cacho=(.004,2.),h=(.002,.012)); bigode(s,130,.032)
@bar
def ancia(s): barba(s,740,.19,larg=.012,var=.4,nseg=10,compf=lambda p:.18+.82*np.clip((BOCA+.005-p[1])/.045,0,1)*np.clip(1.3-abs(p[0])*10,.3,1),grav=.55,cacho=(.005,2.2),h=(.002,.014)); bigode(s,150,.05)
@bar
def trancada(s):
    barba(s,700,.050,larg=.010,nseg=5,compf=lambda p:.35+.65*np.clip((BOCA+.005-p[1])/.045,0,1),h=(.002,.010)); bigode(s,150,.045)
    base=[r for r in amostra(1,300,s.rng,filtro=lambda p:p[1]<BOCA-.02 and p[2]>E[2]-.005)]
    for x in(-.019,0,.019): r=min(base,key=lambda r:abs(r[0][0]-x)+abs(r[0][1]-(BOCA-.036))); G=r[0]+np.array([0,-.014,.012]); pts=np.array([G+np.array([x*.35*t,-.135*t if x==0 else -.105*t,.010*np.sin(t*2)]) for t in np.linspace(0,1,10)]); tranca(s,pts,.0105 if x==0 else .008,6,r,flex=.6)
@bar
def cavanhaque(s): barba(s,330,.030,larg=.008,nseg=5,filtro=queixo,h=(.0015,.006)); bigode(s,120,.020)
@bar
def so_bigode(s): bigode(s,190,.038,sobe=.55,larg=.006)
@bar
def costeletas(s): barba(s,700,.024,larg=.009,nseg=4,filtro=lambda p:not queixo(p) and p[2]<E[2]+.028 and not acima(p),h=(.0015,.007)); bigode(s,120,.020)
@bar
def bifurcada(s): # duas pontas
    def cf(p): k=np.clip((BOCA+.005-p[1])/.045,0,1); lado=np.clip(abs(p[0])*40,.25,1) if p[1]<BOCA-.02 else 1; return .28+.72*k*lado*np.clip(1.6-abs(p[0])*14,.4,1)
    barba(s,760,.085,compf=cf,larg=.010,nseg=7,h=(.0018,.010),grav=.45); bigode(s,150,.040)
    base=amostra(1,300,s.rng,filtro=lambda p:p[1]<BOCA-.02 and p[2]>E[2]-.005)
    for x in(-.022,.022):
        r=min(base,key=lambda r:abs(r[0][0]-x)+abs(r[0][1]-(BOCA-.036))); G=r[0]+np.array([0,-.020,.014]); tranca(s,np.array([G+np.array([x*1.1*t,-.085*t,.008*np.sin(t*2)]) for t in np.linspace(0,1,10)]),.0095,5,r,flex=.6)
@bar
def pontuda(s): # nobre: bigode virado e cavanhaque em ponta, com faces limpas
    barba(s,420,.060,filtro=lambda p:abs(p[0])<.028 and p[1]<BOCA-.006,compf=lambda p:max(.2,(1-abs(p[0])*32))*np.clip((BOCA-p[1])/.03,.25,1),larg=.0085,nseg=7,h=(.001,.006),penugem=.2); bigode(s,170,.030,sobe=.8,larg=.0045)
@bar
def bigodao(s): # bigode de ferradura, longo, com o queixo por fazer
    bigode(s,230,.034,larg=.0065)
    for r in amostra(1,170,s.rng,minimo=.2,filtro=lambda p:BOCA-.008<p[1]<BOCA+.018 and .018<abs(p[0])<.036 and p[2]>E[2]+.005):
        sg=np.sign(r[0][0]); pts=s.guia(r,.055*(.6+.6*s.rng.random()),lambda p,t:nz(np.array([sg*.12,-1,.12])),n=7,h=.003+.004*s.rng.random(),grav=.6,levanta=.25,ruid=.08); s.cartao(r,pts,.007,1+int(s.rng.integers(4)),camada=s.rng.random(),flex=.3)
# ---------------- atlas de fios 1024x1024
def olhos_(im,MHS):
    def pelinhos(D,k): # a mancha do MakeHuman vira densidade; os fios são riscados em 4x e reduzidos
        Rn=np.random.default_rng(40+k); D=D/max(D.max(),1e-3); W_,H_=256,100; F=4; A4=Image.new('L',(W_*F,H_*F)); V4=Image.new('L',(W_*F,H_*F),110); dA,dV=ImageDraw.Draw(A4),ImageDraw.Draw(V4)
        for metade in(0,1):
            y0=metade*50; M=D[y0:y0+50].copy(); M[M<.10]=0; ys,xs=np.nonzero(M); 
            if len(xs)==0: continue
            x0,x1=xs.min(),xs.max(); dirx=1 if metade==0 else -1 # de dentro para fora
            pr=M[ys,xs]**.7; pr/=pr.sum(); N_=int(230*min(1.6,(M>.25).sum()/1900+.45))
            for q in Rn.choice(len(xs),N_,p=pr):
                x,y=xs[q]+Rn.random(),ys[q]+y0+Rn.random(); u=(x-x0)/(x1-x0); u=u if dirx>0 else 1-u; col=M[:,xs[q]]; cy=(col*np.arange(50)).sum()/col.sum()+y0; cima=(y-cy)
                ang=(1.05-1.15*min(1,u*2.2))-(.35 if cima<0 else -.25)*min(1,u*2.5)+Rn.normal()*.16; L_=(11+7*Rn.random())*(1-.25*u); dx,dy=np.cos(ang)*dirx,-np.sin(ang)*.62
                x-=dx*L_*.4; y-=dy*L_*.4; pts=[((x+dx*L_*s_)*F,(y+dy*L_*s_+1.5*s_*s_)*F) for s_ in np.linspace(0,1,6)]; br=int(60+150*Rn.random()); al=int(135+120*Rn.random())
                for i in range(5): w_=max(1,int(round((1.05-.16*i)*F*.95))); dA.line(pts[i:i+2],fill=al,width=w_); dV.line(pts[i:i+2],fill=br,width=w_)
        A=np.asarray(A4.resize((W_,H_),Image.LANCZOS),np.float32)/255; V=np.asarray(V4.resize((W_,H_),Image.LANCZOS),np.float32)/255; return np.stack([V,V*0+.5,V*0+1,np.maximum(A,.0)],-1)
    # sobrancelhas (8 x 256x100) e cílios do MakeHuman (CC0)
    for k,n in enumerate((1,2,3,4,5,8,10,12)):
        a=Image.open(f'{MHS}/eyebrows/eyebrow{n:03d}/eyebrow{n:03d}.png').convert('RGBA'); w,h=a.size; a=np.asarray(a.crop((0,int(.27*h),w,int(.90*h))).resize((256,100),Image.LANCZOS),np.float32)/255; L=a[...,:3].mean(-1); im[k*100:k*100+100,768:]=pelinhos(a[...,3],k)
    a=Image.open(f'{MHS}/eyelashes/eyelashes02/eyelashes02.png').convert('RGBA'); a=np.asarray(a.resize((256,224),Image.LANCZOS),np.float32)/255; im[800:,768:,0]=.35; im[800:,768:,1]=.5; im[800:,768:,2]=1; im[800:,768:,3]=a[...,3]*.78
def atlas(arq):
    W=H_=1024; SW=96; im=np.zeros((H_,W,4),np.float32); rng=np.random.default_rng(7); y=np.arange(H_)/(H_-1); x=np.arange(SW)+.5
    conf=[(170,1.45,.95,.04,1.2),(140,1.4,.86,.12,2.0),(108,1.35,.80,.18,2.6),(72,1.3,.72,.24,3.5),(40,1.25,.66,.30,5),(18,1.15,.60,.35,7),(100,1.2,.94,.05,0),(0,0,0,0,0)]
    for f,(n,w,fim,var,on) in enumerate(conf):
        A=np.zeros((H_,SW));V=np.zeros((H_,SW));I=np.zeros((H_,SW));Z=np.full((H_,SW),0.)
        for k in range(n):
            x0=6+(rng.random() if f==6 else (rng.random()+rng.random())/2 if k%2 else rng.random())*(SW-12); z=k/n; tip=np.clip(fim+rng.normal()*var*.6+.05,.2,1.02); w0=w*(.75+.5*rng.random()); conv=(SW/2-x0)*(.0 if f<2 else .25)*y**2
            cx=x0+conv+on*np.sin(y*(3+4*rng.random())+rng.random()*6.3)*(.3+y)+on*.6*np.sin(y*(11+9*rng.random())+rng.random()*6.3)*y
            if f==6: cx=x0*.72+13+(9+7*rng.random())*np.sin(y*(34+16*rng.random())+rng.random()*6.3)+3*np.sin(y*90+k)
            cx=np.clip(cx,2.5,SW-2.5); lw=w0*np.clip((tip-y)/(.30*tip),0,1)**.65*np.clip(.55+y*8,0,1); a=np.clip(lw[:,None]*.5+.5-np.abs(x[None]-cx[:,None]),0,1)*(y<tip)[:,None]; br=.52+.36*z+rng.normal()*.07+(.14 if rng.random()<.05 else 0); sh=1-.22*np.clip(np.abs(x[None]-cx[:,None])/(lw[:,None]*.5+.4),0,1)
            m=a; V=V*(1-m)+m*np.clip(br*sh,0,1); I=I*(1-m)+m*rng.random(); A=np.maximum(A,a)+(1-np.maximum(A,a))*np.minimum(A,a)*.6
        if f==7: # pelos soltos, 4 ladrilhos de 256 linhas
            yy,xx=np.mgrid[0:256,0:SW]+.5
            for q in range(4):
                for k in range(40):
                    x0=8+rng.random()*(SW-16); y0=rng.random()*120; L=(110+75*rng.random())*(1-y0/260); cv=rng.normal()*16; u=(yy-y0)/L; cx=x0+cv*u*u+rng.normal()*7*u; cx=np.clip(cx,3,SW-3); lw=1.75*np.clip(1-u,0,1)**.55*np.clip(.5+u*6,0,1); a=np.clip(lw*.5+.5-np.abs(xx-cx),0,1)*((u>0)&(u<1)); sl=slice(q*256,q*256+256); br=.35+.5*rng.random(); V[sl]=V[sl]*(1-a)+a*br; I[sl]=I[sl]*(1-a)+a*rng.random(); A[sl]=np.maximum(A[sl],a)
        # espalha cor para fora do fio
        for C_ in(V,I):
            bl=gaussian_filter(C_*A,(6,3))/(gaussian_filter(A,(6,3))+1e-3); C_[:]=np.where(A>.02,C_/np.maximum(1,1),bl)
        s_=slice(f*SW,(f+1)*SW); im[:,s_,0]=V;im[:,s_,1]=I;im[:,s_,2]=0;im[:,s_,3]=A
    if MHS=='-': im[:,768:]=np.asarray(Image.open(arq).convert('RGBA'),np.float32)[:,768:]/255
    else: olhos_(im,MHS)
    Image.fromarray((np.clip(im,0,1)*255).astype(np.uint8)).save(arq,quality=88,alpha_quality=88,method=6,exact=True); print('atlas',os.path.getsize(arq)//1024,'kb')
if not SO or 'atlas' in SO: atlas(OUT+'fios.webp')
for k,(n,f) in enumerate(H.items()):
    if SO and n not in SO: continue
    s=Pelo(k+11); f(s); s.salva(OUT+n)
for k,(n,f) in enumerate(BB.items()):
    if SO and n not in SO: continue
    s=Pelo(k+71); f(s); s.salva(OB+'barba_'+n)
