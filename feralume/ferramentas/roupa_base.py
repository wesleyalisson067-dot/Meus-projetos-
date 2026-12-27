"""Ateliê: molda peças sobre o corpo CC0 do MakeHuman, amarra nos vértices e grava .peca (mesmo formato de converter_peca.py, com blocos a mais).
Convenções: metros, y para cima, frente +z, esquerda +x. UV em metros (v cresce para baixo). Ângulo th: 0=frente, +90=esquerda(+x)."""
import json,gzip,struct,os,sys
import numpy as np, trimesh
from scipy import ndimage as nd, sparse as sp
from scipy.sparse.linalg import spsolve
from scipy.spatial import cKDTree
RZ=os.path.abspath(os.path.dirname(os.path.abspath(__file__))+'/..'); SCR=os.environ.get('SCR','/tmp/claude-0/s/637253342454/scratchpad')
CAM={n:i for i,n in enumerate('linho la veludo brocado matelasse couro couro_grao pele malha aco ferro latao madeira enfeite brunea escama'.split())}
CANAL={n:i for i,n in enumerate(['pano','pano2','couro','metal','detalhe','couro2','forro','gema'])}
ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((np.asarray(x,float)-a)/(b-a),0,1))
un=lambda v:v/np.maximum(np.linalg.norm(v,axis=-1,keepdims=True),1e-9)
mix=lambda a,b,t:a+(b-a)*t
# ---------- corpo
class Dados:
    def __init__(s):
        s.j=json.load(open(RZ+'/assets/corpo/corpo.json')); s.b=gzip.open(RZ+'/assets/corpo/corpo.bin.gz').read()
        s.pos=s.g('pos').reshape(-1,3).astype(float); s.si=s.g('si').reshape(-1,4); s.sw=s.g('sw').reshape(-1,4)/255.; s.rv=s.g('rv'); s.tri=s.rv[s.g('tri').astype(int).reshape(-1,3)].astype(int)
        s.ossos=[o[0] for o in s.j['ossos']]; s.io={n:i for i,n in enumerate(s.ossos)}; G={};g=None
        for l in open(SCR+'/dl/mh/makehuman-master/makehuman/data/3dobjs/base.obj'):
            if l[:2]=='g ': g=l.split()[1]
            elif l[:2]=='f ' and g in('helper-tights','helper-skirt'): G.setdefault(g,[]).append([int(x.split('/')[0])-1 for x in l.split()[1:]])
        q=lambda Q:np.array([[f[0],f[1],f[2]] for f in Q]+[[f[0],f[2],f[3]] for f in Q if len(f)>3 and f[3]!=f[2]])
        s.malhaT=q(G['helper-tights']); s.saia=q(G['helper-skirt']); s.quadT=G['helper-tights']
    def g(s,n): o,c,t=s.j['blocos'][n]; return np.frombuffer(s.b,t,c,o)
D=Dados()
PAR=[('-decr','-incr'),('-down','-up'),('-in','-out')]
class Corpo:
    def __init__(s,**p):
        s.p=p=dict(fem=0,musculo=.6,peso=.45,altura=.5,prop=.6,idade=.1,busto=.5,**{})|p; P=D.pos.copy()
        def add(n,w):
            if abs(w)<1e-3 or n not in D.j['formas']: return
            k,sc=D.j['formas'][n]; ix=np.cumsum(D.g('m:'+n).astype(int)); d=D.g('d:'+n).reshape(3,-1).T; P[ix]+=d*sc*w
        tri=lambda v:(1-2*v,2*v,0) if v<.5 else (0,2-2*v,2*v-1); nm=['min','average','max']; M,Q=tri(p['musculo']),tri(p['peso'])
        for g,G in(('male',1-p['fem']),('female',p['fem'])):
            if G<.001: continue
            add(f'raca-caucasian-{g}',G)
            for a in range(3):
                for b in range(3): add(f'fisico-{g}-{nm[a]}-{nm[b]}',G*M[a]*Q[b])
            add(f'velho-caucasian-{g}',G*p['idade']); add(f'velho-fisico-{g}',G*p['idade']*.6); a=p['altura']; add(f'altura-{g}-'+('max' if a>.5 else 'min'),G*abs(a-.5)*2); add(f'prop-{g}-ideal',G*(p['prop']-.5)*2)
        if p['fem']>.01: add('busto-max' if p['busto']>.5 else 'busto-min',p['fem']*abs(p['busto']-.5)*2)
        P[:,1]-=P[:13380,1].min(); s.P=P; s.J={n:P[l].mean(0) for n,l in zip(D.ossos,D.j['juntas'])}; s.alt=P[:13380,1].max()
        s.T=trimesh.Trimesh(P,D.malhaT,process=False); s.B=trimesh.Trimesh(P,D.tri,process=False); s.S=trimesh.Trimesh(P,D.saia,process=False); s._r={}
    def raio(s,nome,F):
        if nome not in s._r: s._r[nome]=trimesh.ray.ray_pyembree.RayMeshIntersector(trimesh.Trimesh(s.P,F,process=False))
        return s._r[nome]
# ---------- superfície radial em volta de um eixo (membros, tronco, cabeça)
class Radial:
    """r(th,t) amostrado por raios do eixo para fora; eixo = linha quebrada suavizada; frente = direção de th=0"""
    def __init__(s,c,pts,frente=(0,0,1),malha='T',filtro=None,nt=72,na=96,suave=(1.5,1.5),convexo=0,rmax=None,ext=(0,0),emax=None):
        pts=np.array(pts,float); L=np.r_[0,np.cumsum(np.linalg.norm(np.diff(pts,axis=0),axis=1))]; s.L=L[-1]; s.t0=-ext[0]/s.L; s.t1=1+ext[1]/s.L
        s.ts=np.linspace(s.t0,s.t1,nt); d=s.ts*s.L; ex=np.stack([np.interp(d,L,pts[:,k]) for k in range(3)],1)
        ex+=np.where(d<0,d,0)[:,None]*un(pts[1]-pts[0])+np.where(d>s.L,d-s.L,0)[:,None]*un(pts[-1]-pts[-2]); s.ex=nd.gaussian_filter1d(ex,nt*.05,axis=0,mode='nearest') if len(pts)>2 else ex
        T=un(np.gradient(s.ex,axis=0)); f=np.array(frente,float); F=un(f-(T@f)[:,None]*T); s.T=T; s.F=F; s.S=np.cross(F,T) # s = lado: th=90
        if s.S[0]@np.array([1,0,0])<0 and abs(s.S[0][0])>.3: s.S=-s.S
        s.na=na; A=np.arange(na)/na*2*np.pi; s.A=A; dirs=(np.cos(A)[None,:,None]*s.F[:,None]+np.sin(A)[None,:,None]*s.S[:,None]).reshape(-1,3); org=np.repeat(s.ex,na,0)
        F_={'T':D.malhaT,'B':D.tri,'S':D.saia}[malha]
        if filtro is not None: F_=F_[filtro(c.P[F_].mean(1))]
        nome=(malha,id(filtro)); r=c.raio(nome,F_); loc,ir,_=r.intersects_location(org,dirs,multiple_hits=True); dist=np.linalg.norm(loc-org[ir],axis=1); R=np.full(len(org),np.nan)
        lim=rmax if rmax else 1e9; ok=dist<lim
        for i,q in zip(ir[ok],dist[ok]): R[i]=q if np.isnan(R[i]) or q>R[i] else R[i]
        R=R.reshape(nt,na)
        if np.isnan(R).any():
            m=np.isnan(R); idx=nd.distance_transform_edt(np.concatenate([m,m,m],1),return_distances=False,return_indices=True); R=np.concatenate([R]*3,1)[tuple(idx)][:,na:2*na]
        if convexo:
            for i in range(nt):
                p=np.stack([np.cos(A)*R[i],np.sin(A)*R[i]],1); from_=p[trimesh.convex.ConvexHull(p).vertices] if hasattr(trimesh.convex,'ConvexHull') else p
                k=len(from_); q=np.roll(from_,-1,0); rr=np.full(na,1e9)
                n=np.stack([q[:,1]-from_[:,1],-(q[:,0]-from_[:,0])],1); h=(n*from_).sum(1); dn=np.stack([np.cos(A),np.sin(A)],1)@n.T; rr=np.where(dn>1e-9,h/np.where(dn>1e-9,dn,1),1e9).min(1); R[i]=mix(R[i],np.maximum(rr,R[i]),convexo)
        s.R=nd.gaussian_filter(R,suave,mode=('nearest','wrap')); rm=s.R.mean(0); s.arc=np.r_[0,np.cumsum(np.hypot(np.gradient(rm)*na/(2*np.pi),rm)*2*np.pi/na)]
    def r(s,th,t):
        th=np.asarray(th,float); t=np.asarray(t,float); return nd.map_coordinates(np.concatenate([s.R,s.R[:,:1]],1),[np.clip((t-s.t0)/(s.t1-s.t0),0,1)*(len(s.ts)-1),(th%(2*np.pi))/(2*np.pi)*s.na],order=1,mode='nearest')
    def _i(s,X,t): q=np.clip((np.asarray(t,float)-s.t0)/(s.t1-s.t0),0,1)*(len(s.ts)-1); return np.stack([nd.map_coordinates(X[:,k],[q],order=1,mode='nearest') for k in range(3)],-1)
    def p(s,th,t,off=0):
        """ponto na superfície; off afasta (metros) pela normal radial"""
        th=np.asarray(th,float); r=s.r(th,t)+off; return s._i(s.ex,t)+(np.cos(th)*r)[...,None]*s._i(s.F,t)+(np.sin(th)*r)[...,None]*s._i(s.S,t)
    def u(s,th):  # comprimento de arco médio
        a=np.asarray(th,float)/(2*np.pi); k=np.floor(a); return np.interp((a-k)*s.na,np.arange(s.na+1),s.arc)+k*s.arc[-1]
    def de(s,P):  # ponto -> (th,t,dist ao eixo)
        k=cKDTree(s.ex).query(P)[1]; d=P-s.ex[k]; t=s.ts[k]+(d*s.T[k]).sum(1)/s.L; e=s._i(s.ex,t); f=s._i(s.F,t); l=s._i(s.S,t); q=P-e; return np.arctan2((q*l).sum(1),(q*f).sum(1)),t,np.linalg.norm(q,axis=1)
# ---------- componentes
class Comp:
    """P posições; rv/uv vértices de desenho; tri índices em rv; camada/canal por vértice de desenho; gasto por posição"""
    def __init__(s,P,rv,uv,tri,cam,can='pano',osso=None,rig=False,amarra=None,macro=1.,**k):
        s.P=np.asarray(P,float); s.rv=np.asarray(rv,int); s.uv=np.asarray(uv,float); s.tri=np.asarray(tri,int); n=len(s.rv); s.cam=np.full(n,CAM[cam]) if isinstance(cam,str) else np.asarray(cam); s.can=np.full(n,CANAL[can]) if isinstance(can,str) else np.asarray(can)
        s.osso=osso; s.rig=rig; s.amarra=amarra; s.gasto=np.zeros(len(s.P)); s.macro=macro; s.pesos=k.get('pesos'); s.dens=k.get('dens',1.); s.livre=k.get('livre',False)
    @property
    def F(s): return s.rv[s.tri]
    def N(s): F=s.F; n=np.cross(s.P[F[:,1]]-s.P[F[:,0]],s.P[F[:,2]]-s.P[F[:,0]]); N=np.zeros_like(s.P); [np.add.at(N,F[:,k],n) for k in range(3)]; return un(N)
    def move(s,f): s.P=f(s.P); return s
    def copia(s): import copy; return copy.deepcopy(s)
    def espelha(s,troca=True):
        c=s.copia(); c.P=c.P*[-1,1,1]; c.tri=c.tri[:,::-1]; es=lambda n:n[:-2]+('_r' if n.endswith('_l') else '_l') if n[-2:] in('_l','_r') else n
        if c.osso: c.osso=es(c.osso)
        if c.pesos is not None: c.pesos=c.pesos[:,[D.io[es(n)] for n in D.ossos]]
        return c
def junta(L):
    L=[c for c in L]; P=[];rv=[];uv=[];tri=[];cam=[];can=[];g=[];a=b=0
    for c in L: P.append(c.P);rv.append(c.rv+a);uv.append(c.uv);tri.append(c.tri+b);cam.append(c.cam);can.append(c.can);g.append(c.gasto);a+=len(c.P);b+=len(c.rv)
    r=Comp(np.concatenate(P),np.concatenate(rv),np.concatenate(uv),np.concatenate(tri),np.concatenate(cam),np.concatenate(can),L[0].osso,L[0].rig,L[0].amarra,L[0].macro); r.gasto=np.concatenate(g); r.dens=L[0].dens; return r
def grade(P,UV,cam,can='pano',fecha=False,vira=False,**k):
    """P (m,n,3) linhas x colunas; fecha=True une a última coluna com a primeira"""
    m,n=P.shape[:2]; nn=n-1 if fecha else n; Q=P[:,:nn].reshape(-1,3); rv=(np.arange(m)[:,None]*nn+(np.arange(n)%nn)[None]).ravel(); i=np.arange(m-1)[:,None]*n+np.arange(n-1)[None]; a=i.ravel()
    t=np.concatenate([np.stack([a,a+n,a+1],1),np.stack([a+1,a+n,a+n+1],1)]); t=t[:,::-1] if vira else t; return Comp(Q,rv,UV.reshape(-1,2),t,cam,can,**k)
def orienta(c,centro=None):
    """garante faces para fora do ponto/linha dado"""
    F=c.F; n=np.cross(c.P[F[:,1]]-c.P[F[:,0]],c.P[F[:,2]]-c.P[F[:,0]]); m=c.P[F].mean(1); ce=c.P.mean(0) if centro is None else centro
    if (n*(m-ce)).sum()<0: c.tri=c.tri[:,::-1]
    return c
def placa(R,ths,ts,cam='aco',can='metal',nu=14,nv=12,off=.012,esp=.0022,borda=.004,rolo=0,relevo=None,ponta=None,faixa=None,faixa_can='detalhe',**k):
    """chapa curva sobre um Radial. ths=(th0,th1) ou funções de v; ts=(t0,t1) ou funções de u (0..1). rolo=raio do filete na borda; faixa=(largura m, camada de enfeite k)"""
    f=lambda x:x if callable(x) else (lambda q:np.full_like(q,x,dtype=float)); L=R.L; w=max(float(np.abs(R.u(np.float64(f(ths[1])(np.array(.5))))-R.u(np.float64(f(ths[0])(np.array(.5)))))),.02); hh=max(float(np.abs(f(ts[1])(np.array(.5))-f(ts[0])(np.array(.5)))*L),.02)
    def eixo(n,comp): b=min(borda/comp,.2); fx=[b*1.6+ (faixa[0]/comp)] if faixa else []; ini=[0,0,b*.5,b]+fx; mio=np.linspace(ini[-1],1-ini[-1],n)[1:-1]; fim=[1-x for x in ini[::-1]]; q=np.r_[ini,mio,fim]; e=np.zeros(len(q)); e[0]=e[-1]=1; return q,e
    U,eu=eixo(nu,w); V,ev=eixo(nv,hh); uu,vv=np.meshgrid(U,V); e=np.maximum(eu[None],ev[:,None]); th=mix(f(ths[0])(vv),f(ths[1])(vv),uu); t=mix(f(ts[0])(uu),f(ts[1])(uu),vv)
    db=np.minimum(np.minimum(uu,1-uu)*w,np.minimum(vv,1-vv)*hh); o=np.full_like(uu,off,dtype=float)+esp; 
    if relevo is not None: o=o+relevo(uu,vv)
    if rolo: o=o+rolo*np.exp(-((db-rolo*.9)/(rolo*.9))**2)
    o=o-e*esp*1.0-(db<borda*.3)*esp*.35; o=np.where(e>0,o-esp,o); P=R.p(th,t,o)
    uvw=np.stack([R.u(th),t*L],-1); c=grade(P,uvw,cam,can,**k); orienta(c,None)
    ax=R._i(R.ex,np.clip(t,R.t0,R.t1)).reshape(-1,3); F=c.F; n=np.cross(c.P[F[:,1]]-c.P[F[:,0]],c.P[F[:,2]]-c.P[F[:,0]])
    if (n*(c.P[F].mean(1)-ax[F].mean(1))).sum()<0: c.tri=c.tri[:,::-1]
    c.gasto=np.exp(-(db/.006)**2).ravel()*.9
    if faixa: # borda com enfeite: anel de triângulos com UV próprio
        fw,fk=faixa; iu=len(U);iv=len(V); T=c.tri; cu=T%iu; cv=T//iu; ku=3; q=lambda a,n:((a.max(1)<=4)&(a.min(1)>=ku))|((a.min(1)>=n-5)&(a.max(1)<=n-1-ku)); mu=q(cu,iu)&(cv.min(1)>=ku)&(cv.max(1)<=iv-1-ku); mv=q(cv,iv)&(cu.min(1)>=ku)&(cu.max(1)<=iu-1-ku)
        novo_rv=[];novo_uv=[];nt=c.tri.copy();base=len(c.rv)
        for ms,lado in((mu,0),(mv,1)):
            for i in np.where(ms)[0]:
                for j in range(3):
                    r_=T[i,j]; a=r_%iu if lado==0 else r_//iu; n_=iu if lado==0 else iv; fora=a<=ku or a>=n_-1-ku; s_=uvw.reshape(-1,2)[r_][1 if lado==0 else 0]; novo_rv.append(c.rv[r_]); novo_uv.append((s_,(fk+(.04 if fora else .96))/8)); nt[i,j]=base+len(novo_rv)-1
        c.rv=np.r_[c.rv,np.array(novo_rv,int)]; c.uv=np.concatenate([c.uv,np.array(novo_uv)]); c.tri=nt; m=len(novo_rv); c.cam=np.r_[c.cam,np.full(m,CAM['enfeite'])]; c.can=np.r_[c.can,np.full(m,CANAL[faixa_can])]; solda(c)
    return c
def solda(c):
    """funde vértices de desenho iguais"""
    k=np.c_[c.rv,np.round(c.uv*1e5),c.cam,c.can]; _,i,inv=np.unique(k,axis=0,return_index=True,return_inverse=True); inv=inv.ravel(); c.tri=inv[c.tri]; c.rv=c.rv[i];c.uv=c.uv[i];c.cam=c.cam[i];c.can=c.can[i]; c.tri=c.tri[(c.tri[:,0]!=c.tri[:,1])&(c.tri[:,1]!=c.tri[:,2])&(c.tri[:,0]!=c.tri[:,2])]; return c
def tubo(R,t0,t1,cam='la',can='pano',n=40,m=14,off=.01,forma=None,bainha=.02,esp=.002,rolo=.0,lados=(1,1),faixa=None,faixa_can='detalhe',**k):
    """tubo fechado (manga, cano, saia). forma(th,v)->afastamento extra. bainha dobra para dentro nas pontas; faixa=(largura,k) borda enfeitada na ponta de baixo"""
    f=lambda x:x if callable(x) else (lambda q:np.full_like(q,x,dtype=float)); th=np.linspace(-np.pi,np.pi,n+1); v=np.linspace(0,1,m); v=v if not faixa else np.sort(np.r_[v[v<1-faixa[0]/(abs(f(t1)(0.)-f(t0)(0.))*R.L)-.01],1-faixa[0]/(abs(f(t1)(0.)-f(t0)(0.))*R.L),1.]); T,V=np.meshgrid(th,v); t=mix(f(t0)(T),f(t1)(T),V); o=f(off)(V)*1.
    if forma is not None: o=o+forma(T,V)
    if rolo: o=o+rolo*(np.exp(-((1-V)*abs(f(t1)(0.)-f(t0)(0.))*R.L/(rolo*1.6))**2))
    P=R.p(T,t,o); uv=np.stack([R.u(T),t*R.L],-1); L=[P];U=[uv]; ps=np.sign(f(t1)(0.)-f(t0)(0.))
    if lados[1]: L+= [R.p(T[-1:],t[-1:]+ps*esp*.4/R.L,o[-1:]-esp),R.p(T[-1:],t[-1:]-ps*bainha/R.L,o[-1:]-esp*1.6)]; U+=[uv[-1:]+[0,esp],uv[-1:]+[0,bainha]]
    if lados[0]: L=[R.p(T[:1],t[:1]+ps*bainha/R.L,o[:1]-esp*1.6),R.p(T[:1],t[:1]-ps*esp*.4/R.L,o[:1]-esp)]+L; U=[uv[:1]-[0,bainha],uv[:1]-[0,esp]]+U
    P=np.concatenate(L);uv=np.concatenate(U); c=grade(P,uv,cam,can,fecha=True,**k); ax=R._i(R.ex,np.concatenate([t[:1]]*(2*lados[0])+[t]+[t[-1:]]*(2*lados[1])))[:,:n].reshape(-1,3); F=c.F
    if (np.cross(c.P[F[:,1]]-c.P[F[:,0]],c.P[F[:,2]]-c.P[F[:,0]])*(c.P[F].mean(1)-ax[F].mean(1))).sum()<0: c.tri=c.tri[:,::-1]
    if faixa:
        nl=n+1; r1=2*lados[0]+len(v)-2; T_=c.tri; ln=T_//nl; ms=(ln.min(1)==r1)&(ln.max(1)==r1+1); nr=[];nu_=[];b=len(c.rv)
        for i in np.where(ms)[0]:
            for j in range(3): r_=T_[i,j]; nr.append(c.rv[r_]); nu_.append((c.uv[r_][0],(faixa[1]+(.04 if r_//nl==r1 else .96))/8)); c.tri[i,j]=b+len(nr)-1
        c.rv=np.r_[c.rv,nr]; c.uv=np.concatenate([c.uv,np.array(nu_)]); c.cam=np.r_[c.cam,np.full(len(nr),CAM['enfeite'])]; c.can=np.r_[c.can,np.full(len(nr),CANAL[faixa_can])]; solda(c)
    return c
def correia(pts,nrm,larg=.035,esp=.004,k=0,can='couro',cam='enfeite',fecha=False,fator=1,dob=0,**kk):
    """tira de seção retangular chanfrada seguindo pts (n,3) com normais nrm"""
    p=np.asarray(pts,float); N=un(np.asarray(nrm,float)); T=un(np.gradient(p,axis=0)) if not fecha else un(np.roll(p,-1,0)-np.roll(p,1,0)); B=un(np.cross(T,N)); N=np.cross(B,T); s=np.r_[0,np.cumsum(np.linalg.norm(np.diff(p,axis=0),axis=1))]; L=[];U=[]; w=larg/2
    if fecha: p=np.concatenate([p,p[:1]]);N=np.concatenate([N,N[:1]]);B=np.concatenate([B,B[:1]]);s=np.r_[s,s[-1]+np.linalg.norm(p[-1]-p[-2])]; s=s*max(round(s[-1]/.16),1)*.16/s[-1]
    for a,h,v in((-1,-.3,0.),(-1,.7,.02),(-.86,1,.09),(0,1.15,.5),(.86,1,.91),(1,.7,.98),(1,-.3,1.)): L.append(p+B*a*w+N*h*esp); U.append(np.stack([s*fator,np.full(len(p),(k+.03+v*.94)/8)],1))
    c=grade(np.stack(L,0),np.stack(U,0),cam,can,fecha=fecha,**kk); F=c.F
    n=np.cross(c.P[F[:,1]]-c.P[F[:,0]],c.P[F[:,2]]-c.P[F[:,0]]); q=c.F[:,0]%(len(p)-(1 if fecha else 0)); 
    if (n*N[q]).sum()<0: c.tri=c.tri[:,::-1]
    c.gasto=np.repeat([.3,.9,.6,0,.6,.9,.3],len(p)-(1 if fecha else 0)).astype(float); return c
def aro(P0,X,Y,Z,perfil,n=20,cam='latao',can='metal',**k):
    """varre uma seção circular ao longo de uma curva fechada no plano XY: perfil(a)->(x,y,raio)"""
    m=6; a=np.arange(n+1)/n*2*np.pi; q=np.array([perfil(x) for x in a]); C=P0+q[:,:1]*X+q[:,1:2]*Y; T=un(np.roll(C[:-1],-1,0)-np.roll(C[:-1],1,0)); T=np.concatenate([T,T[:1]]); O=np.cross(T,Z); b=np.arange(m+1)/m*2*np.pi; P=C[None]+(np.cos(b)[:,None,None]*O[None]+np.sin(b)[:,None,None]*Z)*q[None,:,2:3]; s=np.r_[0,np.cumsum(np.linalg.norm(np.diff(C,axis=0),axis=1))]
    nn=n; Q=P[:m,:n].reshape(-1,3); rv=((np.arange(m+1)%m)[:,None]*n+(np.arange(n+1)%n)[None]).ravel(); uv=np.stack([np.repeat(s[None],m+1,0),np.repeat((b*q[0,2])[:,None],n+1,1)],-1).reshape(-1,2); i=(np.arange(m)[:,None]*(n+1)+np.arange(n)[None]).ravel(); t=np.concatenate([np.stack([i,i+n+1,i+1],1),np.stack([i+1,i+n+1,i+n+2],1)]); c=Comp(Q,rv,uv,t,cam,can,rig=True,**k); F=c.F; ce=C[:-1][F[:,0]%n]
    if (np.cross(Q[F[:,1]]-Q[F[:,0]],Q[F[:,2]]-Q[F[:,0]])*(Q[F].mean(1)-ce)).sum()<0: c.tri=c.tri[:,::-1]
    c.gasto[:]=.5; return c
def fivela(P0,T,N,larg=.04,cam='latao',can='metal',tipo='d'):
    """fivela com aro, pino e passador; T=direção da correia, N=para fora"""
    N=un(N);T=un(T-(T@N)*N);B=np.cross(N,T); w=larg*.72; r=larg*.075; P0=P0+N*.005
    def pf(a):
        c,s=np.cos(a),np.sin(a); 
        if tipo=='redonda': return (c*w*.95,s*w*.95,r)
        e=.45 if tipo=='quadrada' else (.42 if c<0 else .8); return (np.sign(c)*abs(c)**e*w*.72,np.sign(s)*abs(s)**e*w,r*(1.25 if c<-.5 else 1))
    L=[aro(P0,T,B,N,pf,24,cam,can)]; p=np.stack([P0-T*w*.72+N*r,P0-T*w*.2+N*r*1.9,P0+T*w*.8+N*r*1.5]); q=np.stack([np.interp(np.linspace(0,2,5),[0,1,2],p[:,i]) for i in range(3)],1); L.append(correia(q,np.repeat(N[None],5,0),r*1.6,r*1.1,6,can,cam,rig=True)); L[-1].cam[:]=CAM[cam]; L[-1].uv[:,1]*=.1
    q=np.stack([P0-T*w*1.55+B*x*w*.98+N*(r*.9-(abs(x)>.95)*r*1.6) for x in np.linspace(-1,1,7)]); c=correia(q,np.repeat(N[None],7,0),larg*.26,r*.8,0,'couro','enfeite',rig=True); L.append(c); return L
def rebite(P,N,r=.004,cam='latao',can='metal',alt=.55,lados=6):
    """vários rebites abaulados de uma vez"""
    P=np.asarray(P,float).reshape(-1,3);N=un(np.asarray(N,float).reshape(-1,3)); L=[]
    for p,n in zip(P,N):
        a=np.array([0,0,1.]) if abs(n[2])<.9 else np.array([1.,0,0]); X=un(np.cross(n,a));Y=np.cross(n,X); an=np.arange(lados)/lados*2*np.pi; b=p+(np.cos(an)[:,None]*X+np.sin(an)[:,None]*Y)*r; m=p+(np.cos(an)[:,None]*X+np.sin(an)[:,None]*Y)*r*.66+n*r*alt*.75; Q=np.concatenate([b,m,[p+n*r*alt]]); t=[]
        for i in range(lados): j=(i+1)%lados; t+=[[i,j,lados+j],[i,lados+j,lados+i],[lados+i,lados+j,2*lados]]
        c=Comp(Q,np.arange(len(Q)),(Q-p)@np.stack([X,Y],1)+.1,t,cam,can,rig=True); F=c.F
        if (np.cross(Q[F[:,1]]-Q[F[:,0]],Q[F[:,2]]-Q[F[:,0]])*n).sum()<0: c.tri=c.tri[:,::-1]
        c.gasto[-1]=.8; L.append(c)
    return L
def revol(perfil,P0,Y,X,n=16,cam='latao',can='metal',fx=1,fz=1,torce=0,**k):
    """sólido de revolução: perfil [(raio,altura)], eixo Y; aresta viva onde o ponto se repete"""
    q=np.array(perfil,float); Y=un(Y);X=un(X-(X@Y)*Y);Z=np.cross(X,Y); a=np.arange(n+1)/n*2*np.pi; A=a[None]+torce*np.arange(len(q))[:,None]; P=P0+(np.cos(A)*q[:,:1])[...,None]*X*fx+(np.sin(A)*q[:,:1])[...,None]*Z*fz+q[:,1][:,None,None]*Y; s=np.r_[0,np.cumsum(np.hypot(*np.diff(q,axis=0).T))]; uv=np.stack([np.broadcast_to(a[None]*max(q[:,0].max()*.8,.004),P.shape[:2]),np.broadcast_to(s[:,None],P.shape[:2])],-1); c=grade(P,uv,cam,can,fecha=True,**k); F=c.F; ce=P0+((c.P-P0)@Y)[:,None]*Y; m=c.P[F].mean(1); d=np.cross(c.P[F[:,1]]-c.P[F[:,0]],c.P[F[:,2]]-c.P[F[:,0]]); dq=np.gradient(q,axis=0); fora=np.sign((d*(m-ce[F].mean(1))).sum())
    if fora<0: c.tri=c.tri[:,::-1]
    return c
# ---------- casca de pano a partir das malhas auxiliares
def corta(P,F,f,extra=()):
    """mantém f>0, cortando triângulos na linha f=0. extra: atributos por vértice"""
    f=np.where(np.abs(f)<1e-6,1e-6,f); X=[np.asarray(e,float) for e in extra]; novo={};Pn=list(P);Xn=[list(x) for x in X]; T=[]
    def m(a,b):
        k=(min(a,b),max(a,b))
        if k not in novo:
            t=f[a]/(f[a]-f[b]); novo[k]=len(Pn); Pn.append(P[a]+(P[b]-P[a])*t); [x.append(o[a]+(o[b]-o[a])*t) for x,o in zip(Xn,X)]
        return novo[k]
    s=f>0
    for t in F:
        k=s[t].sum()
        if k==3: T.append(t)
        elif k==1: i=int(np.argmax(s[t])); a,b,c=t[i],t[(i+1)%3],t[(i+2)%3]; T.append([a,m(a,b),m(a,c)])
        elif k==2: i=int(np.argmin(s[t])); a,b,c=t[i],t[(i+1)%3],t[(i+2)%3]; q=m(a,b);r=m(a,c); T+=[[q,b,c],[q,c,r]]
    T=np.array(T,int); u,inv=np.unique(T,return_inverse=True); return np.array(Pn)[u],inv.reshape(-1,3),[np.array(x)[u] for x in Xn]
def limpa(P,F):
    u,inv=np.unique(F,return_inverse=True); return P[u],inv.reshape(-1,3),u
def beiras(F):
    e=np.concatenate([F[:,[0,1]],F[:,[1,2]],F[:,[2,0]]]); k=np.sort(e,1); _,i,c=np.unique(k,axis=0,return_index=True,return_counts=True); b=e[i[c==1]]; nx=dict(map(tuple,b)); L=[]
    while nx:
        a=next(iter(nx)); l=[a]; q=nx.pop(a)
        while q in nx: l.append(q); q=nx.pop(q)
        L.append(np.array(l))
    return sorted(L,key=len,reverse=True)
def lapl(F,n,peso=None):
    e=np.concatenate([F[:,[0,1]],F[:,[1,2]],F[:,[2,0]]]); A=sp.coo_matrix((np.ones(len(e)),(e[:,0],e[:,1])),(n,n)); A=((A+A.T)>0).astype(float).tocsr(); return sp.diags(1/np.maximum(np.asarray(A.sum(1)).ravel(),1))@A
def alisa(P,F,it=5,k=.5,fixo=None):
    A=lapl(F,len(P)); P=P.copy(); b=np.zeros(len(P),bool); [b.__setitem__(l,True) for l in beiras(F)]; m=np.where(b,0,1.)[:,None] if fixo is None else (1-fixo)[:,None]
    for _ in range(it): P+=(A@P-P)*k*m
    return P
def lscm(P,F):
    """desdobra um pedaço de pano sem rasgar (LSCM); escala em metros"""
    n=len(P); a,b,c=P[F[:,0]],P[F[:,1]],P[F[:,2]]; x=un(b-a); l=np.linalg.norm(b-a,axis=1); N=np.cross(b-a,c-a); A2=np.maximum(np.linalg.norm(N,axis=1),1e-10); y=un(np.cross(N,x)); cx=((c-a)*x).sum(1);cy=((c-a)*y).sum(1); w=1/np.sqrt(A2); m=len(F)
    W=[((cx-l)*w,(cy)*w),((-cx)*w,(-cy)*w),(l*w,0*w)]; I=np.arange(m); r=[];cc=[];v=[]
    for j,(re,im) in enumerate(W):
        r+=[I,I,I+m,I+m]; cc+=[F[:,j],F[:,j]+n,F[:,j],F[:,j]+n]; v+=[re,-im,im,re]
    M=sp.coo_matrix((np.concatenate(v),(np.concatenate(r),np.concatenate(cc))),(2*m,2*n)).tocsc(); i0=int(np.argmin(P@[.3,1,.1])); i1=int(np.argmax(np.linalg.norm(P-P[i0],axis=1))); fx=np.array([i0,i1,i0+n,i1+n]); val=np.array([0,1.,0,0]); lv=np.setdiff1d(np.arange(2*n),fx); z=np.zeros(2*n); z[fx]=val; b_=-M[:,fx]@val; Q=M[:,lv]; z[lv]=spsolve((Q.T@Q+sp.eye(len(lv))*1e-12).tocsc(),Q.T@b_); uv=np.stack([z[:n],z[n:]],1); d1=uv[F[:,1]]-uv[F[:,0]];d2=uv[F[:,2]]-uv[F[:,0]]; ar=np.abs(d1[:,0]*d2[:,1]-d1[:,1]*d2[:,0]).sum(); return uv*np.sqrt(A2.sum()/max(ar,1e-12))
def costura_uv(P,F,mapa,desce,cam,can='pano',corte=None,**k):
    """mapa: rótulo de molde por face; desce: vetor 'para baixo' por rótulo; corte: ângulo por face p/ abrir mangas. Devolve Comp com UV de molde"""
    rv=[];uv=[];tri=np.zeros_like(F); base=0
    for m in np.unique(mapa):
        ix=np.where(mapa==m)[0]; f=F[ix].copy(); Pm=P; extra=None
        if corte is not None and np.isfinite(corte[ix]).all():
            a=corte[ix]; hi=a>2.0; lo=a<-2.0; vh=np.unique(f[hi]);vl=np.unique(f[lo]); dup=np.intersect1d(vh,vl); mp={v:len(P)+i for i,v in enumerate(dup)}
            for i in np.where(lo)[0]:
                for j in range(3): f[i,j]=mp.get(f[i,j],f[i,j])
            Pm=np.concatenate([P,P[dup]]); extra=dup
        # um molde pode ter pedaços soltos
        g=trimesh.graph.connected_component_labels(trimesh.graph.face_adjacency(f),node_count=len(f)); 
        for q in np.unique(g):
            ff=f[g==q]; u,inv=np.unique(ff,return_inverse=True); t=inv.reshape(-1,3); X=Pm[u]
            try: z=lscm(X,t)
            except Exception: z=X[:,[0,1]]
            if not np.isfinite(z).all(): z=X[:,[0,1]]
            d=np.asarray(desce[m],float); h=X@d; A=np.c_[z,np.ones(len(z))]; gr=np.linalg.lstsq(A,h,rcond=None)[0][:2]; an=np.arctan2(gr[0],gr[1]); z=z@np.array([[np.cos(an),np.sin(an)],[-np.sin(an),np.cos(an)]])
            d1=z[t[:,1]]-z[t[:,0]];d2=z[t[:,2]]-z[t[:,0]]
            if (d1[:,0]*d2[:,1]-d1[:,1]*d2[:,0]).sum()>0: z[:,0]*=-1
            z-=[np.median(z[:,0]),z[:,1].min()]; o=np.where(u<len(P),u,0) if extra is None else np.array([v if v<len(P) else extra[v-len(P)] for v in u]); rv.append(o); uv.append(z); tri[ix[g==q]]=t+base; base+=len(u)
    return Comp(P,np.concatenate(rv),np.concatenate(uv),tri,cam,can,**k)
def bainha(c,esp=.003,larg=.018,rolo=.0015,faixa=None,faixa_can='detalhe',so=None):
    """acabamento das beiras: dobra para dentro; opcional galão aplicado por cima (faixa=(largura,k))"""
    N=c.N(); F=c.F; L=beiras(F); uvp=np.zeros((len(c.P),2)); uvp[c.rv]=c.uv; camp=np.zeros(len(c.P),int); camp[c.rv]=c.cam; canp=np.zeros(len(c.P),int); canp[c.rv]=c.can; ex=[]; viz=lapl(F,len(c.P))
    den=un(viz@c.P-c.P)
    for l in L:
        if len(l)<8 or (so is not None and not so(c.P[l])): continue
        n=len(l); q=c.P[l]; T=un(np.roll(q,-1,0)-np.roll(q,1,0)); nn=N[l]; ins=un(np.cross(nn,T)); s0=(ins*den[l]).sum(); ins*=1 if s0>0 else -1; ins=un(sum(np.roll(ins,k,0) for k in(-1,0,1))); s=np.r_[0,np.cumsum(np.linalg.norm(np.roll(q,-1,0)-q,axis=1))]
        A=np.stack([q,q-ins*rolo-nn*esp*.5,q-nn*esp,q-nn*esp*1.3+ins*larg]); A=np.concatenate([A,A[:,:1]],1); U=np.stack([np.repeat(s[None],4,0),np.repeat(np.array([0,.002,.004,.004+larg])[:,None],n+1,1)],-1); b=grade(A,U,'linho','pano',fecha=True); b.cam[:]=camp[l[0]]; b.can[:]=canp[l[0]]; ff=b.F; d=np.cross(b.P[ff[:,1]]-b.P[ff[:,0]],b.P[ff[:,2]]-b.P[ff[:,0]]); k=ff.max(1)<2*n
        if (d[k]*(-ins[ff[k][:,0]%n])).sum()<0: b.tri=b.tri[:,::-1]
        b.gasto[:]=.7; b.macro=c.macro; ex.append(b)
        if c.pesos is not None: b.pesos=np.tile(c.pesos[l],(4,1))
        if faixa:
            w,fk=faixa; q2=c.P[l]+ins*w*.5+nn*.0016; g=correia(q2,nn,w,.0016,fk,faixa_can,fecha=True); ex.append(g)
            if c.pesos is not None: g.pesos=np.tile(c.pesos[l],(7,1))
    return ex
# ---------- simulação de pano no Blender
def simula(P,F,corpoP,corpoF,pino,quadros=50,massa=.25,rig=8,dobra=.4,encolhe=0.,dist=.004,atrito=6,pressao=None,grav=1.,amort=3.,rest=None):
    import bpy; bpy.ops.wm.read_factory_settings(use_empty=True); sc=bpy.context.scene; X=lambda A:np.stack([A[:,0],-A[:,2],A[:,1]],1)
    def ob(n,V,T): m=bpy.data.meshes.new(n); m.from_pydata(X(V).tolist(),[],T.tolist()); m.update(); o=bpy.data.objects.new(n,m); sc.collection.objects.link(o); return o
    b=ob('corpo',corpoP,corpoF); b.modifiers.new('c','COLLISION'); b.collision.thickness_outer=dist; b.collision.cloth_friction=atrito; b.collision.use_culling=False
    o=ob('pano',P,F); g=o.vertex_groups.new(name='pino')
    for i in np.where(pino>0)[0]: g.add([int(i)],float(pino[i]),'REPLACE')
    
    if rest is not None:
        o.shape_key_add(name='b'); k=o.shape_key_add(name='r'); k.data.foreach_set('co',X(rest).ravel()); k.value=0
    md=o.modifiers.new('p','CLOTH'); s=md.settings; s.quality=7
    if rest is not None: s.rest_shape_key=k
    s.use_dynamic_mesh=False; s.mass=massa; s.tension_stiffness=s.compression_stiffness=s.shear_stiffness=rig; s.bending_stiffness=dobra; s.tension_damping=s.compression_damping=amort; s.bending_damping=.5; s.shrink_min=encolhe; s.vertex_group_mass='pino'; s.pin_stiffness=1; s.effector_weights.gravity=grav; s.air_damping=1.5
    md.collision_settings.distance_min=dist; md.collision_settings.collision_quality=3; md.collision_settings.use_self_collision=False; md.point_cache.frame_end=quadros+2; sc.frame_end=quadros+2
    for f in range(1,quadros+1): sc.frame_set(f)
    dg=bpy.context.evaluated_depsgraph_get(); e=o.evaluated_get(dg); m=e.to_mesh(); V=np.empty(len(m.vertices)*3); m.vertices.foreach_get('co',V); V=V.reshape(-1,3); return np.stack([V[:,0],V[:,2],-V[:,1]],1)
# ---------- amarração, AO e gravação
def pesos_ref(ref,w):
    W=np.zeros((len(ref),len(D.ossos))); 
    for j in range(3):
        for k in range(4): np.add.at(W,(np.arange(len(ref)),D.si[ref[:,j],k]),D.sw[ref[:,j],k]*np.maximum(w[:,j],0))
    return W/np.maximum(W.sum(1,keepdims=True),1e-9)
def amarrar(c,P,onde='T',filtro=None):
    F={'T':D.malhaT,'B':D.tri,'S':D.saia,'TB':np.concatenate([D.malhaT,D.tri])}[onde]
    if filtro is not None: F=F[filtro(c.P[F].mean(1))]
    m=trimesh.Trimesh(c.P,F,process=False); q,_,fi=trimesh.proximity.closest_point(m,P); t=F[fi]; w=trimesh.triangles.points_to_barycentric(c.P[t],q); w=np.clip(np.nan_to_num(w,nan=1/3),0,1); w/=w.sum(1,keepdims=True); return t,w,P-(c.P[t]*w[...,None]).sum(1)
def ao(P,N,alvos,n=40,dist=.22):
    """oclusão por raios em toda a roupa + corpo"""
    r=trimesh.ray.ray_pyembree.RayMeshIntersector(alvos); g=np.random.default_rng(3); i=np.arange(n)+.5; ph=np.arccos(np.sqrt(1-i/n)); th=np.pi*(1+5**.5)*i; d=np.stack([np.cos(th)*np.sin(ph),np.sin(th)*np.sin(ph),np.cos(ph)],1); a=np.where(np.abs(N[:,2:3])<.9,[[0,0,1.]],[[1.,0,0]]); X=un(np.cross(N,a)); Y=np.cross(N,X); O=np.zeros(len(P))
    for q in d:
        di=X*q[0]+Y*q[1]+N*q[2]; loc,ir,_=r.intersects_location(P+N*.0025,di,multiple_hits=False); h=np.zeros(len(P)); L=np.linalg.norm(loc-P[ir],axis=1); h[ir]=np.clip(1-L/dist,0,1)**.7; O+=h
    return 1-O/n
def curvatura(P,F,N):
    A=lapl(F,len(P)); e=np.linalg.norm(P[F[:,0]]-P[F[:,1]],axis=1).mean(); return -(((A@P)-P)*N).sum(1)/e
def simplifica(P,rv,uv,cam,tri,alvo,erro=.02):
    import meshoptimizer as mo
    V=np.c_[P[rv]].astype(np.float32); at=np.c_[uv*.0].astype(np.float32); T=tri.astype(np.uint32).ravel(); out=np.zeros(len(T),np.uint32); n=mo.simplify(out,T,V,target_index_count=int(alvo*3),target_error=erro); return out[:n].reshape(-1,3).astype(int)
class Peca:
    def __init__(s,corpo): s.c=corpo; s.L=[]; s.panos=[]; s.meta={}
    def add(s,*cs):
        for c in cs: s.L+= c if isinstance(c,list) else [c]
        return s
    def par(s,*cs):
        for c in cs:
            for x in (c if isinstance(c,list) else [c]): s.L+=[x,x.espelha()]
        return s
    def pano(s,P,UV,cam,can,pino,fecha=False,**k):
        s.panos.append((np.asarray(P,float),np.asarray(UV,float),cam,can,np.asarray(pino,float),fecha,k)); return s
    def grava(s,nome,esconde=True,alvo=None,lod=(.3,.08),margem=.022,fundo=None,prof=.07,serve=None,meta=None,esc_min=None,esc_max=None):
        c=s.c; P=[];R=[];W=[];O=[];SI=[];rv=[];uv=[];tri=[];MT=[];gs=[];os_=[];a=b=0; NN=[]; partes=[]
        for x in s.L:
            x.tri=x.tri[np.linalg.norm(np.cross(x.P[x.F[:,1]]-x.P[x.F[:,0]],x.P[x.F[:,2]]-x.P[x.F[:,0]]),axis=1)>1e-10]; n=len(x.P)
            if x.rig: # peça rígida: uma só referência; gira e acompanha sem deformar
                ce=x.P.mean(0,keepdims=True); t,w,_=amarrar(c,ce,x.amarra or 'TB'); t=np.repeat(t,n,0);w=np.repeat(w,n,0);o=x.P-(c.P[t]*w[...,None]).sum(1)
            else: t,w,o=amarrar(c,x.P,x.amarra or 'T')
            Q=pesos_ref(t,w)
            if x.pesos is not None: Q=x.pesos
            elif x.osso: Q[:]=0; Q[:,D.io[x.osso]]=1
            elif not x.rig:
                A=lapl(x.F,n)
                for _ in range(4): Q=Q*.5+(A@Q)*.5
            SI.append(Q); P.append(x.P);R.append(t);W.append(w);O.append(o);rv.append(x.rv+a);uv.append(x.uv);tri.append(x.tri+b); N=x.N();NN.append(N)
            g=np.clip(x.gasto+np.clip(curvatura(x.P,x.F,N)*1.2,0,.8),0,1); gs.append(g); MT.append(np.stack([x.cam,x.can,np.full(len(x.rv),x.macro)],1)); partes.append((b,len(x.rv),len(x.tri),x.dens)); a+=n;b+=len(x.rv)
        P=np.concatenate(P) if P else np.zeros((0,3)); rec={}
        if len(s.L):
            R,W,O,SI,rv,uv,NN,gs=[np.concatenate(q) for q in(R,W,O,SI,rv,uv,NN,gs)]; MT=np.concatenate(MT); F=rv[np.concatenate(tri)]; alv=trimesh.util.concatenate([trimesh.Trimesh(P,F,process=False),trimesh.Trimesh(c.P,np.concatenate([D.tri]),process=False)]+([trimesh.Trimesh(q.P,q.F,process=False) for q in fundo] if fundo else [])); A=ao(P,NN,alv)
            T0=np.concatenate(tri)
            if alvo: f=alvo/len(T0); T0=np.concatenate([t if len(t)<60 else simplifica(P,rv,uv,None,t,len(t)*min(f*d,1),.004) for t,(_,_,_,d) in zip(tri,partes)]) if f<1 else T0
            u,inv=np.unique(T0,return_inverse=True); T0=inv.reshape(-1,3); rv=rv[u];uv=uv[u];MT=MT[u]; up,ip=np.unique(rv,return_inverse=True); rv=ip; P,R,W,O,SI,NN,gs,A=[q[up] for q in(P,R,W,O,SI,NN,gs,A)]
        else: T0=np.zeros((0,3),int); R=np.zeros((0,3),int);W=O=np.zeros((0,3));SI=np.zeros((0,len(D.ossos)));rv=np.zeros(0,int);uv=np.zeros((0,2));MT=np.zeros((0,3));gs=A=np.zeros(0); F=np.zeros((0,3),int)
        # vértices do corpo escondidos: raio para fora bate na peça, longe da beira
        es=np.zeros(0,int); SK=set(np.unique(D.tri))
        if esconde and len(T0):
            Fg=rv[T0]; g=trimesh.Trimesh(P,Fg,process=False); rr=trimesh.ray.ray_pyembree.RayMeshIntersector(g); al=np.arange(18002); BN=np.zeros_like(c.P); 
            for M in(c.B,c.T):
                vn=np.zeros_like(c.P); n_=np.cross(c.P[M.faces[:,1]]-c.P[M.faces[:,0]],c.P[M.faces[:,2]]-c.P[M.faces[:,0]]); [np.add.at(vn,M.faces[:,k],n_) for k in range(3)]; BN+=un(vn)*(np.linalg.norm(BN,axis=1,keepdims=True)<.1)
            BN=un(BN); pb=c.P[al]-BN[al]*.012; loc,ir,_=rr.intersects_location(pb,BN[al],multiple_hits=False); ds=np.linalg.norm(loc-pb[ir],axis=1); ok=np.zeros(len(al),bool); ok[ir[ds<prof+.012]]=True
            be=np.concatenate([l for l in beiras(Fg) if len(l)>10] or [np.zeros(0,int)]) if esconde is True else np.zeros(0,int)
            if len(be) and ok.any(): hit=np.zeros((len(al),3)); hit[ir]=loc; d,_=cKDTree(P[be]).query(hit); ok&=(d>margem)
            usa=np.zeros(len(c.P),bool); usa[np.unique(D.tri)]=usa[np.unique(D.malhaT)]=True; ok&=usa[al]
            if esc_min: ok&=c.P[al,1]>esc_min
            if esc_max: ok&=c.P[al,1]<esc_max
            es=al[ok]
        # panos dinâmicos
        pj=[]
        for (Q,U,cam,can,pin,fe,k) in s.panos:
            m,n=Q.shape[:2]; X=Q.reshape(-1,3); t,w,o=amarrar(c,X,k.get('amarra','TB'),k.get('filtro')); q=k.get('pesos'); q=pesos_ref(t,w) if q is None else q; i0=len(R); R=np.concatenate([R,t]);W=np.concatenate([W,w]);O=np.concatenate([O,o]);SI=np.concatenate([SI,q]); j={kk:v for kk,v in k.items() if kk not in('amarra','filtro','pesos')}; pj.append(dict(ini=i0,m=m,n=n,fecha=int(fe),cam=CAM[cam],can=CANAL[can],uv=[round(float(x),3) for x in (U.reshape(-1,2).min(0).tolist()+U.reshape(-1,2).max(0).tolist())],pino=[round(float(x),2) for x in pin.ravel()] if pin.size<=n*m else [],**j))
        nv=len(R); so=np.argsort(-SI,1)[:,:4]; sw=np.take_along_axis(SI,so,1); sw/=np.maximum(sw.sum(1,keepdims=True),1e-9); sq=np.round(sw*255).astype(int); sq[:,0]+=255-sq.sum(1)
        def refer(k): # par de vértices para escalar o afastamento em cada eixo
            A_=[D.io['clavicle_l'],D.io['clavicle_r']] if k==0 else None; ks=[(np.argmax(c.P[:13380,0]*(abs(c.P[:13380,1]-c.J['spine_03'][1])<.1)*(abs(c.P[:13380,0])<.25)),None)]; return None
        pt=c.P; v=np.arange(13380); band=v[(np.abs(pt[v,1]-c.J['spine_02'][1])<.02)&(np.abs(pt[v,0])<.2)]; x1,x0=band[np.argmax(pt[band,0])],band[np.argmin(pt[band,0])]; z1,z0=band[np.argmax(pt[band,2])],band[np.argmin(pt[band,2])]; y1=D.j['juntas'][D.io['Head']][0]; y0=D.j['juntas'][D.io['pelvis']][0]
        esc=[[int(x1),int(x0),float(abs(pt[x1,0]-pt[x0,0]))],[int(y1),int(y0),float(abs(pt[y1,1]-pt[y0,1]))],[int(z1),int(z0),float(abs(pt[z1,2]-pt[z0,2]))]]
        bl=bytearray();B={}
        def put(k,x):
            while len(bl)%4: bl.append(0)
            B[k]=[len(bl),int(x.size),x.dtype.name]; bl.extend(x.tobytes())
        eo=float(np.abs(O).max())/32767 if nv else 1; put('ref',R.astype(np.uint16)); put('w',np.round(W*16384).astype(np.int16)); put('off',np.round(O/max(eo,1e-9)).astype(np.int16)); put('si',so.astype(np.uint8)); put('sw',sq.astype(np.uint8)); ql=lambda x:np.clip(np.round(x*255),0,255).astype(np.uint8)
        uo=uv.min(0) if len(uv) else np.zeros(2); us=max(float((uv-uo).max()),1e-6)/65535 if len(uv) else 1; put('rv',rv.astype(np.uint16)); put('uvq',np.round((uv-uo)/us).astype(np.uint16)); put('mt',np.c_[MT[:,0],MT[:,1],ql(MT[:,2])].astype(np.uint8)); put('ao',ql(A)); put('gs',ql(gs)); put('tri',T0.astype(np.uint16)); put('esconde',es.astype(np.uint16)); info=[len(T0)]
        for i,f in enumerate(lod):
            if not len(T0): put(f'tri{i+1}',T0.astype(np.uint16)); continue
            L_=[]; 
            t=simplifica(P,rv,uv,None,T0,max(len(T0)*f,60),.03 if i==0 else .12); put(f'tri{i+1}',t.astype(np.uint16)); info.append(len(t))
        assert len(rv)<65536 and nv<65536,(len(rv),nv)
        ex=dict(q=[1/16384,eo,us,float(uo[0]),float(uo[1])],panos=pj)
        if serve: ex['serve']=serve
        if meta: ex.update(meta)
        h=json.dumps({'nv':nv,'escala':esc,'extra':ex,'blocos':B},separators=(',',':')).encode(); h+=b' '*(-len(h)%4); f=f'{RZ}/assets/pecas/roupa/{nome}.peca.gz'; os.makedirs(os.path.dirname(f),exist_ok=True); open(f,'wb').write(gzip.compress(struct.pack('<I',len(h))+h+bytes(bl),9,mtime=0)); print(f'{nome:22s} v{len(rv)} t{info} esc{len(es)} panos{len(pj)} {os.path.getsize(f)//1024}kB',flush=True)
