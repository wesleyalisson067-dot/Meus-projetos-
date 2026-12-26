"""Moldes de pano: tronco com manga e barra, calça, capuz; com caimento simulado."""
from roupa_base import *
import functools
@functools.lru_cache(8)
def eixos(c):
    J=c.J; e={}
    e['tronco']=Radial(c,[J['pelvis']*[0,1,0]+[0,-.02,.012],J['spine_02']*[0,1,0]+[0,0,.012],J['neck_01']*[0,1,0]+[0,.03,.03]],nt=80,rmax=.215,suave=(1.2,1.2))
    e['baixo']=Radial(c,[[0,J['pelvis'][1]+.16,.01],[0,.02,.03]],nt=80,rmax=.42,suave=(2,2.5),convexo=1)
    e['braco']=Radial(c,[J['upperarm_l'],J['lowerarm_l'],J['hand_l']],nt=90,rmax=.10,suave=(1.5,1.5),ext=(.0,.03))
    e['perna']=Radial(c,[J['thigh_l']-[0,.02,0],J['calf_l'],J['foot_l']],nt=110,rmax=.13,suave=(1.5,1.5),filtro=ladoE)
    e['cabeca']=Radial(c,[J['neck_01']+[0,.0,.02],J['Head']+[0,.03,.0],[0,c.alt+.0,J['Head'][2]+.01]],nt=60,malha='B',rmax=.16,suave=(2,2))
    return e
def ladoE(m): return m[:,0]>.0
def pesoBraco(c):
    W=np.zeros(len(c.P)); b=np.array([any(k in n for k in('arm_','hand_','thumb','index','middle','ring','pinky')) for n in D.ossos]); W=(b[D.si]*D.sw).sum(1); return W
def subdiv(P,F,ex=()):
    """subdivisão de Loop com atributos interpolados"""
    m=trimesh.Trimesh(P,F,process=False); n=len(P); e=np.sort(np.concatenate([F[:,[0,1]],F[:,[1,2]],F[:,[2,0]]]),1); u,inv=np.unique(e,axis=0,return_inverse=True); inv=inv.ravel(); mid=n+inv.reshape(3,-1).T
    P2=np.concatenate([P,(P[u[:,0]]+P[u[:,1]])/2]); F2=np.concatenate([np.c_[F[:,0],mid[:,0],mid[:,2]],np.c_[F[:,1],mid[:,1],mid[:,0]],np.c_[F[:,2],mid[:,2],mid[:,1]],mid]); X=[np.concatenate([a,(a[u[:,0]]+a[u[:,1]])/2]) for a in ex]; P2=alisa(P2,F2,2,.5); return P2,F2,X
def fora(c,P,N=None,d=.004,malha='T',it=2):
    """empurra para fora do corpo o que ficou a menos de d"""
    M=trimesh.Trimesh(c.P,np.concatenate([D.malhaT,D.tri]) if malha=='TB' else D.malhaT,process=False)
    for _ in range(it):
        q,ds,fi=trimesh.proximity.closest_point(M,P); n=M.face_normals[fi]; s=((P-q)*n).sum(1); m=s<d; P=P.copy(); P[m]+=n[m]*(d-s[m])[:,None]
    return P
CX=SCR+'/roupas/cache'; os.makedirs(CX,exist_ok=True)
def guarda(nome,c): np.savez(f'{CX}/{nome}.npz',P=c.P,F=c.F)
def inflado(c,q,fora_=True):
    """corpo engordado: colisor para roupa que vai por cima"""
    m=trimesh.Trimesh(c.P,D.malhaT,process=False); n=np.zeros_like(c.P); fn=np.cross(c.P[D.malhaT[:,1]]-c.P[D.malhaT[:,0]],c.P[D.malhaT[:,2]]-c.P[D.malhaT[:,0]]); [np.add.at(n,D.malhaT[:,k],fn) for k in range(3)]; P=c.P+un(n)*q; u,i=np.unique(D.malhaT,return_inverse=True); i=i.reshape(-1,3); return alisa(P[u],i,4,.5),i
def baixo(c,sobre):
    """malha de colisão: corpo + peças já feitas (nome) ou corpo engordado (número)"""
    P=[c.P];F=[D.malhaT]; a=len(c.P)
    for x in (sobre or []): 
        if isinstance(x,str): z=np.load(f'{CX}/{x}.npz'); p,f=z['P'],z['F']
        else: p,f=inflado(c,x)
        P.append(p);F.append(f+a);a+=len(p)
    return np.concatenate(P),np.concatenate(F)
def fora2(PF,P,d,it=3,maxd=.09):
    """empurra para fora de qualquer camada de baixo, pela normal do ponto mais próximo"""
    Q,F=PF; lo=[]; lb=None; i=0; ini=[]; 
    comp=trimesh.graph.connected_component_labels(trimesh.graph.face_adjacency(F),node_count=len(F)); P=P.copy()
    for g in np.unique(comp):
        f=F[comp==g]
        if len(f)<200: continue
        M=trimesh.Trimesh(Q,f,process=False)
        for _ in range(it):
            q,ds,fi=trimesh.proximity.closest_point(M,P); n=M.face_normals[fi]; s_=((P-q)*n).sum(1); m=(s_<d)&(ds<maxd); P[m]+=n[m]*np.minimum(d-s_[m],.05)[:,None]
    return P
def molde_tronco(c,manga=.97,barra=.62,gola=(.075,.105,.03),folga=.014,manga_folga=.012,comp=1.07,cinto=1.05,roda=.06,sub=1,fenda=0,frente=None,quadros=45,rig=6,dobra=.15,massa=.3,cam='la',can='pano',desce_manga=1.09,liso=1,sim=True,semente=0,ombro=0,rasga=0,cava=None,pregas=(11,.012),sobre=None,dc=.004,**k):
    """camisa/túnica/cota. manga em fração do braço (0 = regata); barra altura em metros; gola=(raio lateral, queda na frente, queda atrás); cinto altura da cintura marcada (None = solta);
    roda = abertura extra da barra; fenda = altura do corte frontal/lateral; cava(P,arm)->campo extra de corte"""
    e=eixos(c); P=c.P; F=D.malhaT; W=pesoBraco(c); P0,F0,u=limpa(P,F); W=W[u]
    for _ in range(sub): P0,F0,(W,)=subdiv(P0,F0,(W,))
    B=e['braco']; J=c.J; ax=np.abs(P0[:,0]); Pm=P0*[1,1,1]; Pm[:,0]=ax; tb=B.de(Pm)[1]; arm=(W>.5)&(ax>J['upperarm_l'][0]*.8)
    y0=J['pelvis'][1]+.015; hip=y0 if barra<y0 else barra
    nk=J['neck_01']; gx,gf,gt=gola; d=np.sqrt((P0[:,0]/gx)**2+((P0[:,2]-nk[2]-.01)/.085)**2); az=ss(-.06,.09,P0[:,2]-nk[2]); topo=nk[1]+.055-mix(gt,gf,az)+.055*np.clip(d-1,-.4,1.2)**1.
    f_gola=np.where((P0[:,1]>nk[1]-.25)&(ax<.21),np.maximum(topo-P0[:,1],(d-1.45)*.06),1.); f_gola=np.where(ax<.3,f_gola,1)
    f_m=np.where(arm|(ax>J['upperarm_l'][0]*1.06)&(P0[:,1]>J['pelvis'][1]+.2)&(W>.2),(manga-tb)*B.L,.3); f_b=np.where((ax<.24)&(W<.5)|(P0[:,1]<hip+.05)&(W<.5),P0[:,1]-hip,1)
    f=np.minimum(np.minimum(f_gola,f_m),f_b)
    if cava is not None: f=np.minimum(f,cava(P0,W,tb))
    N0=trimesh.Trimesh(P0,F0,process=False).vertex_normals.copy(); X=np.c_[N0,W,tb]
    P1,F1,(X,)=corta(P0,F0,f,(X,)); N1,W1,tb1=un(X[:,:3]),X[:,3],X[:,4]; ok=np.ones(len(F1),bool); lb=trimesh.graph.connected_component_labels(trimesh.graph.face_adjacency(F1),node_count=len(F1)); ok=lb==np.bincount(lb).argmax(); P1,F1,u=limpa(P1,F1[ok]); N1,W1,tb1=N1[u],W1[u],tb1[u]
    P1=alisa(P1,F1,1,.3); nt=len(P1)
    # barra: estende linhas para baixo a partir da beira do quadril
    if barra<hip-.01:
        l=min((q for q in beiras(F1) if P1[q][:,1].max()<hip+.01 and len(q)>30),key=lambda q:P1[q][:,1].mean()); pl=P1[l]; R=e['baixo']; th,t0,r0=R.de(pl+N1[l]*folga); n=int(round((hip-barra)/.017)); L=[]; 
        for i in range(1,n+1):
            y=hip-(hip-barra)*i/n; t=(R.ex[0][1]-y)/R.L if R.ex[0][1]>R.ex[-1][1] else 0; q=R.p(th,np.full(len(th),t),folga+roda*(i/n)**1.0); rr=np.hypot(q[:,0]-0,q[:,2]-.01); w=ss(0,.3,i/n); base=pl+N1[l]*folga; dr=un((base-[0,0,.01])*[1,0,1]); q0=base+dr*roda*(i/n); q=np.stack([mix(q0[:,0],np.where(np.hypot(q[:,0],q[:,2])>np.hypot(q0[:,0],q0[:,2]),q[:,0],q0[:,0]),w),np.full(len(th),y),mix(q0[:,2],np.where(np.hypot(q[:,0],q[:,2])>np.hypot(q0[:,0],q0[:,2]),q[:,2],q0[:,2]),w)],1); q=q+dr*(np.cos(th*pregas[0]+1.3*np.sin(th*2))*pregas[1]*ss(0,.9,i/n))[:,None]; L.append(q)
        Q=np.concatenate(L); m=len(l); idx=np.concatenate([l[None],nt+np.arange(n*m).reshape(n,m)]); a=idx[:-1].ravel();b=np.roll(idx[:-1],-1,1).ravel();c_=idx[1:].ravel();d_=np.roll(idx[1:],-1,1).ravel(); T=np.concatenate([np.c_[a,c_,b],np.c_[b,c_,d_]]); Fa=F1
        tn=np.cross((np.concatenate([P1,Q]))[T[:,1]]-np.concatenate([P1,Q])[T[:,0]],np.concatenate([P1,Q])[T[:,2]]-np.concatenate([P1,Q])[T[:,0]]); ce=np.concatenate([P1,Q])[T].mean(1)*[1,0,1]
        if (tn*ce).sum()<0: T=T[:,::-1]
        P1=np.concatenate([P1,Q]); F1=np.concatenate([F1,T]); N1=np.concatenate([N1,un(Q*[1,0,1])]); W1=np.r_[W1,np.zeros(len(Q))]; tb1=np.r_[tb1,np.zeros(len(Q))]
        if fenda: # abre cortes na barra (frente e costas)
            ce=P1[F1].mean(1); lados=[0,np.pi] if frente in(None,'fc') else ([np.pi/2,-np.pi/2] if frente=='lados' else [0]); top=np.arctan2(P1[:,0],P1[:,2]); ed=set()
            col=np.arange(m); 
            for la in lados:
                j=int(np.argmin(np.abs(np.angle(np.exp(1j*(th-la)))))); linha=idx[[i for i in range(n+1) if hip-(hip-barra)*i/n<=barra+fenda],j]
                if len(linha)<2: continue
                dup={int(v):len(P1)+i for i,v in enumerate(linha[1:])}; dl=np.angle(np.exp(1j*(np.arctan2(P1[F1].mean(1)[:,0],P1[F1].mean(1)[:,2])-np.arctan2(P1[linha].mean(0)[0],P1[linha].mean(0)[2])))); 
                for k_ in np.where((dl>0)&(dl<.8)&(P1[F1].mean(1)[:,1]<hip+.02))[0]: F1[k_]=[dup.get(int(v),v) for v in F1[k_]]
                P1=np.concatenate([P1,P1[linha[1:]]]);N1=np.concatenate([N1,N1[linha[1:]]]);W1=np.r_[W1,W1[linha[1:]]];tb1=np.r_[tb1,tb1[linha[1:]]]
    arm1=ss(.35,.75,W1); y=P1[:,1]; T_=e['tronco']; fl=mix(folga,manga_folga,arm1)
    Pi=P1.copy(); k0=np.arange(len(P1))<nt; Pi[k0]+=N1[k0]*fl[k0][:,None]
    # cintura menos cavada que o corpo + cinto
    rest=Pi.copy(); s=np.sign(rest[:,0]); dirb=un(J['hand_l']-J['upperarm_l']); am=arm1*np.clip(tb1,0,1.2)*B.L*(desce_manga-1); rest+= (dirb*[1,1,1])[None]*am[:,None]*np.c_[s,np.ones(len(s)),np.ones(len(s))]; ec=B._i(B.ex,np.clip(tb1,0,1)); ec=ec*np.c_[np.where(s==0,1,s),np.ones(len(s)),np.ones(len(s))]; rest+=un(rest-ec)*(arm1*manga_folga*.5)[:,None]
    yt=nk[1]-.12; rest[:,1]-=(np.maximum(yt-y,0)*(comp-1))*(1-arm1); 
    pino=np.zeros(len(P1)); pino[(y>nk[1]-.16+ombro)&(np.abs(P1[:,0])<.12)&(W1<.3)]=1; perto=np.exp(-((tb1-manga)/.02)**2)*(arm1>.5); 
    if cinto: 
        z=np.abs(y-cinto); m=z<.012; pino[m&(W1<.3)]=1; th,t,r=T_.de(Pi); q=T_.p(th,t,.006); w=np.exp(-(z/.03)**2)*(1-arm1); Pi=mix(Pi,q,w[:,None]); 
    if manga>.8: pino[(np.abs(tb1-manga)<.02)&(arm1>.6)]=1
    if sim: 
        PF=baixo(c,sobre); Pi=fora2(PF,Pi,dc+.002) if sobre else Pi; Pi=alisa(Pi,F1,2,.4,pino) if sobre else Pi; P2=simula(Pi,F1,*PF,pino,quadros,massa,rig,dobra,rest=rest,dist=dc); P2=fora2(PF,P2,dc) if sobre else fora(c,P2,d=min(folga,.006)*.8)
    else: P2=fora(c,mix(Pi,rest,.0),d=min(folga,.006)*.8)
    if liso: P2=alisa(P2,F1,liso,.35)
    if sobre: P2=fora2(PF,P2,dc*.9,1)
    # moldes de costura
    ce=P1[F1].mean(1); wa=W1[F1].mean(1)>.5; s=np.sign(ce[:,0]); mp=np.where(wa,np.where(s>0,2,3),np.where(ce[:,2]>T_._i(T_.ex,T_.de(ce)[1])[:,2]+.0,0,1)); ab=np.abs(ce)*[1,1,0]+ce*[0,0,1]; cor=np.where(wa,B.de(ab)[0],np.nan); cor=np.angle(np.exp(1j*(cor-np.pi*.5)))  # abre por dentro do braço
    desce={0:[0,-1,0],1:[0,-1,0],2:dirb,3:dirb*[-1,1,1]}; r=costura_uv(P2,F1,mp,desce,cam,can,cor); r.W=W1; r.tb=tb1; r.P1=P1; r.mp=mp; r.pesos=pesos_saia(c,r.P,hip,W1) ; return r
def pesos_saia(c,P,hip,W=None,rigido=.94):
    """pesos de osso: tronco vem do corpo; abaixo do quadril a barra acompanha as coxas sem rasgar no meio"""
    t,w,_=amarrar(c,P,'T'); Q=pesos_ref(t,w); J=c.J; y=P[:,1]; b=ss(hip+.04,hip-.16,y); 
    if W is not None: b=b*(W<.4)
    l=ss(-.075,.075,P[:,0]); jo=ss(J['calf_l'][1]+.06,J['calf_l'][1]-.12,y)*.45; k=ss(hip+.05,J['thigh_l'][1]-.12,y)*rigido; S=np.zeros_like(Q); io=D.io; S[:,io['pelvis']]=1-k
    S[:,io['thigh_l']]=k*l*(1-jo);S[:,io['calf_l']]=k*l*jo;S[:,io['thigh_r']]=k*(1-l)*(1-jo);S[:,io['calf_r']]=k*(1-l)*jo; return Q*(1-b[:,None])+S*b[:,None]
def alisa_pesos(c,it=6):
    A=lapl(c.F,len(c.P))
    for _ in range(it): c.pesos=c.pesos*.5+(A@c.pesos)*.5
    return c
def molde_calca(c,cintura=1.0,perna=.96,folga=.007,folga_coxa=.014,comp=1.05,sub=1,sim=True,quadros=35,rig=6,dobra=.12,massa=.3,cam='la',can='pano',liso=1,perna_fn=None):
    """calça/braies/meias: tights do umbigo ao tornozelo; perna em fração (1=tornozelo)"""
    e=eixos(c); P0,F0,u=limpa(c.P,D.malhaT); W=pesoBraco(c)[u]
    for _ in range(sub): P0,F0,(W,)=subdiv(P0,F0,(W,))
    G=e['perna']; A=P0*[1,1,1]; A[:,0]=np.abs(A[:,0]); tp=G.de(A)[1]; J=c.J; f=np.minimum(cintura-P0[:,1],np.where(P0[:,1]<J['pelvis'][1]-.05,(perna-tp)*G.L,1)); f=np.where(W>.4,-1,f)
    N=trimesh.Trimesh(P0,F0,process=False).vertex_normals.copy(); P1,F1,(X,)=corta(P0,F0,f,(np.c_[N,tp],)); lb=trimesh.graph.connected_component_labels(trimesh.graph.face_adjacency(F1),node_count=len(F1)); P1,F1,u=limpa(P1,F1[lb==np.bincount(lb).argmax()]); X=X[u]; N=un(X[:,:3]); tp=X[:,3]; P1=alisa(P1,F1,1,.3); y=P1[:,1]; w=ss(0,.12,cintura-y); Pi=P1+N*mix(folga*.5,folga,w)[:,None]
    rest=Pi+N*(folga_coxa*w*ss(1.05,.5,tp))[:,None]; rest[:,1]-=np.maximum(cintura-.05-y,0)*(comp-1); pino=((cintura-y<.02)|((np.abs(tp-perna)*G.L<.02)&(y<J['pelvis'][1]-.06))).astype(float)
    P2=simula(Pi,F1,c.P,D.malhaT,pino,quadros,massa,rig,dobra,rest=rest) if sim else Pi; P2=alisa(fora(c,P2,d=folga*.6),F1,liso,.35); ce=P1[F1].mean(1); t=np.clip((G.ex[0][1]-ce[:,1])/max(G.ex[0][1]-G.ex[-1][1],1e-6),0,1); fr=ce[:,2]>G._i(G.ex,t)[:,2]; mp=(ce[:,0]>0)*2+fr
    r=costura_uv(P2,F1,mp,{i:[0,-1,0] for i in range(4)},cam,can); r.tp=tp; return r
def faixa_corpo(c,y0,y1,folga=.006,cam='linho',can='pano',sub=1,mov=None):
    """faixa enrolada no tronco"""
    P0,F0,u=limpa(c.P,D.malhaT); W=pesoBraco(c)[u]
    for _ in range(sub): P0,F0,(W,)=subdiv(P0,F0,(W,))
    N=trimesh.Trimesh(P0,F0,process=False).vertex_normals.copy(); f=np.minimum(P0[:,1]-y0,y1-P0[:,1]); f=np.where(W>.45,-1,f); P1,F1,(N,)=corta(P0,F0,f,(N,)); lb=trimesh.graph.connected_component_labels(trimesh.graph.face_adjacency(F1),node_count=len(F1)); P1,F1,u=limpa(P1,F1[lb==np.bincount(lb).argmax()]); N=un(N[u]); y=P1[:,1]; th=np.arctan2(P1[:,0],P1[:,2]); on=np.abs(np.sin((y*22+th*.35+np.sin(th*2)*.12)*np.pi))**.5*.0028; P2=alisa(P1,F1,1,.3)+N*(folga+on)[:,None]; ce=P1[F1].mean(1); return costura_uv(P2,F1,(ce[:,2]>.02).astype(int),{0:[0,-1,0],1:[0,-1,0]},cam,can)
# ---------- peças prontas e atalhos
def mhclo(c,cam_,nome,camada='couro',can='couro',alvo=None,esc=None,dens=1.,filtro=None,pe=False,mexe=None):
    """converte uma peça CC0 do MakeHuman; UV reescalada para metros"""
    import glob
    d=glob.glob(f'{SCR}/roupas/packs/x_{cam_}/clothes/{nome}')[0]; f=glob.glob(d+'/*.mhclo')[0]; V=[];md=None;hd={}
    for l in open(f,errors='ignore'):
        p=l.split()
        if not p or p[0][0]=='#': continue
        if p[0]=='verts': md='v';continue
        if p[0]=='delete_verts': md='d';continue
        if md=='v' and p[0].lstrip('-').isdigit(): V.append([float(x) for x in p]);continue
        if md!='d': md=None
        hd[p[0]]=p[1:]
    s=[abs(c.P[int(hd[k][0])][i]-c.P[int(hd[k][1])][i])/float(hd[k][2]) if k in hd else .1 for i,k in enumerate(('x_scale','y_scale','z_scale'))]; P=np.array([c.P[int(p[0])] if len(p)==1 else sum(c.P[int(p[j])]*p[3+j] for j in range(3))+np.array(p[6:9] if len(p)>8 else (0,0,0))*s for p in V]); uv=[];F=[]
    for l in open(d+'/'+hd['obj_file'][0],errors='ignore'):
        p=l.split()
        if not p: continue
        if p[0]=='vt': uv.append([float(p[1]),1-float(p[2])])
        elif p[0]=='f': q=[tuple(int(x)-1 for x in (a.split('/')+['1'])[:2]) for a in p[1:]]; F+=[[q[0],q[i],q[i+1]] for i in range(1,len(q)-1)]
    if filtro: F=[t for t in F if filtro(P[[a[0] for a in t]].mean(0))]
    uv=np.array(uv); key={}; T=np.array([[key.setdefault(a,len(key)) for a in t] for t in F]); K=np.array(list(key)); u,inv=np.unique(K[:,0],return_inverse=True); r=Comp(P[u],inv.ravel(),uv[K[:,1]],T,camada,can,amarra='TB',dens=dens); A=np.linalg.norm(np.cross(r.P[r.F[:,1]]-r.P[r.F[:,0]],r.P[r.F[:,2]]-r.P[r.F[:,0]]),axis=1).sum(); d1=r.uv[T[:,1]]-r.uv[T[:,0]];d2=r.uv[T[:,2]]-r.uv[T[:,0]]; r.uv*=esc or np.sqrt(A/np.abs(d1[:,0]*d2[:,1]-d1[:,1]*d2[:,0]).sum())
    if mexe: r.P=mexe(r.P)
    if pe: # tira o forro de dentro do calçado
        J=c.J; ce=r.P[r.F].mean(1); s_=np.sign(ce[:,0]); a=ce*np.c_[s_,s_*0+1,s_*0+1]; L=np.array([J['calf_l'],J['foot_l']+[0,.02,0],J['ball_l']+[0,.02,.0]]); d=[];o=[]
        for i in(0,1): v=L[i+1]-L[i]; t=np.clip(((a-L[i])@v)/(v@v),0,1); q=L[i]+t[:,None]*v; o.append(q); d.append(np.linalg.norm(a-q,axis=1))
        q=np.where((d[0]<d[1])[:,None],o[0],o[1]); di=un(a-q)*np.c_[s_,s_*0+1,s_*0+1]; rr=trimesh.ray.ray_pyembree.RayMeshIntersector(trimesh.Trimesh(r.P,r.F,process=False)); _,ir,_=rr.intersects_location(ce+di*.0008,di,multiple_hits=False); k=np.ones(len(ce),bool); k[ir]=False; nf=np.cross(r.P[r.F[:,1]]-r.P[r.F[:,0]],r.P[r.F[:,2]]-r.P[r.F[:,0]]); k|=(nf*di).sum(1)>0; lon=(a[:,1]>.0); r.tri=r.tri[k|(a[:,1]<.025)]
    if alvo and len(r.tri)>alvo:
        t=simplifica(r.P,r.rv,r.uv,None,r.tri,alvo,.01); a,b=np.unique(t,return_inverse=True); r.tri=b.reshape(-1,3); r.rv=r.rv[a];r.uv=r.uv[a];r.cam=r.cam[a];r.can=r.can[a]; a,b=np.unique(r.rv,return_inverse=True); r.P=r.P[a];r.rv=b;r.gasto=r.gasto[a]
    return r
def cinto(c,y=1.03,larg=.045,off=.022,k=0,can='couro',cam_f='latao',tipo='d',cai=.0,ponta=True,xf=.0,fiv=True):
    """cinto com fivela e ponta pendurada"""
    p=eixos(c)['tronco']; n=56; th=np.linspace(-np.pi,np.pi,n+1)[:-1]; Y=y-cai*np.cos(th)*.5; t=(Y-p.ex[0][1])/(p.ex[-1][1]-p.ex[0][1]); R=np.maximum(p.r(th,t),p.r(th,t+.05)*.98)+off; ce=p._i(p.ex,t); q=ce+np.c_[np.sin(th)*R,0*R,np.cos(th)*R]; q[:,1]=Y; q=nd.gaussian_filter1d(q,1.2,axis=0,mode='wrap'); N=(q-ce)*[1,0,1]; L=[correia(q,N,larg,.0045,k,can,fecha=True)]
    i=n//2+int(xf*8); P0=q[i];n0=un(N[i]); T=un(q[i+1]-q[i-1])
    if fiv: L+=fivela(P0,T,n0,larg*1.25,cam_f,tipo=tipo)
    if ponta: a=P0+T*larg*1.0+n0*.004; s=np.linspace(0,1,8); L.append(correia(a+np.outer(s,[0,-.19,0])+np.outer(np.sin(s*2.2)*.012,n0)+np.outer(np.minimum(s*4,1)*.016,T),np.repeat(n0[None],8,0),larg*.8,.004,k,can))
    return L
def banda(c,pa,pb,larg=.045,off=.02,k=0,can='couro',fiv=.35,cam_f='latao',tipo='d'):
    """correia cruzada: passa por pa (ombro) e pb (quadril oposto), dando a volta no tronco"""
    pa=np.array(pa,float);pb=np.array(pb,float); X=un(pb-pa); nrm=un(np.cross(X,[0,0,1.])); W=pesoBraco(c); F=D.malhaT[(W[D.malhaT].mean(1)<.55)]; m=trimesh.Trimesh(c.P,F,process=False); sg=trimesh.intersections.mesh_plane(m,nrm,pa).reshape(-1,3); Zx=np.cross(nrm,X); q=np.c_[(sg-pa)@X,(sg-pa)@Zx]; h=trimesh.convex.ConvexHull(q).vertices if hasattr(trimesh.convex,'ConvexHull') else __import__('scipy.spatial',fromlist=['x']).ConvexHull(q).vertices; h=q[h]; h=np.r_[h,h[:1]]; s=np.r_[0,np.cumsum(np.linalg.norm(np.diff(h,axis=0),axis=1))]; n=60; u=np.linspace(0,s[-1],n+1)[:-1]; g=np.stack([np.interp(u,s,h[:,i]) for i in(0,1)],1); T=un(np.roll(g,-1,0)-np.roll(g,1,0)); N=np.c_[T[:,1],-T[:,0]]; N*=np.sign((N*(g-g.mean(0))).sum()); g=nd.gaussian_filter1d(g+N*off,1.5,axis=0,mode='wrap'); P=pa+g[:,:1]*X+g[:,1:]*Zx; N3=N[:,:1]*X+N[:,1:]*Zx; L=[correia(P,N3,larg,.004,k,can,fecha=True)]
    if fiv is not None: fr=np.where(P[:,2]>.02)[0]; al=pa+(pb-pa)*fiv; i=fr[np.argmin(np.linalg.norm(P[fr]-al,axis=1)*1+0)]; L+=fivela(P[i]+un(N3[i])*.003,un(P[(i+1)%n]-P[i-1]),N3[i],larg*1.2,cam_f,tipo=tipo)
    return L
def bolsa(P0,N,T,l=.10,a=.11,p=.045,cam='couro',can='couro2'):
    """bolsa de cinto com aba"""
    N=un(N);T=un(T);B=np.array([0,1.,0]); L=[]
    U=np.linspace(-1,1,11);V=np.linspace(0,1,8); P=np.array([[P0+T*u*l*.5*(1+.10*np.sin(v*np.pi)-.12*(v<.05))-B*v*a*(1-.10*abs(u)**4)+N*(p*np.sqrt(max(1-abs(u)**4,0))*(np.sin((.12+v*.88)*np.pi*.97)**.55)+.002) for u in U] for v in V]); c=grade(P,np.stack(np.meshgrid(U*l*.5,V*a),-1),cam,can,rig=True); L.append(orienta(c,P0-B*a*.5))
    V=np.linspace(0,1,6); P=np.array([[P0+T*u*l*.53+B*.004-B*v*a*.62*(1-.35*abs(u)**2.2)+N*(p*np.sqrt(max(1-abs(u)**6,0))*(np.sin((.2+v*.5)*np.pi)**.6)*1.05+.006) for u in U] for v in V]); c=grade(P,np.stack(np.meshgrid(U*l*.5,V*a),-1),cam,'couro',rig=True); L.append(orienta(c,P0-B*a*.5)); L+=rebite([P0-B*a*.50+N*(p*1.06+.005)],[N],.007); return L
def capa_pano(c,comp=.16,largo=.36,cam='la',can='pano2',m=14,n=13,ang=(98,262),y0=1.385,rasga=0,dobras=5,amp=.02,off=.05,recuo=.10,**k):
    """capa: linha de cima em arco nas costas, na altura y0 (a gola/manto cobre a emenda)"""
    rr=trimesh.ray.ray_pyembree.RayMeshIntersector(trimesh.Trimesh(c.P,D.malhaT,process=False)); th=np.linspace(ang[0],ang[1],n)*np.pi/180; a=np.linspace(-1,1,n); d=np.c_[np.sin(th),0*th,np.cos(th)]; Q=np.zeros((m,n,3)); r=[]
    def rai(y,lim): 
        l,ir,_=rr.intersects_location(np.repeat([[0,y,.0]],n,0),d,multiple_hits=True); R=np.full(n,.09); e=np.linalg.norm(l-[0,y,0],axis=1)
        for i,q in zip(ir,e):
            if q<lim: R[i]=max(R[i],q)
        return nd.gaussian_filter1d(R,1.,mode='nearest')
    ys=np.linspace(y0,comp,m); v=np.linspace(0,1,m); R0=rai(y0,.215); R1=rai(y0-.10,.2); fx=lambda i:np.maximum(mix(R0,np.maximum(R1,R0*.96),min(v[i]*4,1)),0)+off
    for i in range(m): s_=v[i]; P=d*fx(i)[:,None]; P[:,0]*=mix(1,largo/np.abs(d[0,0]*fx(0)[0]),ss(0,1.1,s_)); P[:,2]=np.minimum(P[:,2]-recuo*s_,-.02-.10*s_); P[:,2]-=(np.cos(a*np.pi*dobras)*.5+.5)*amp*2*ss(.1,1,s_); P[:,1]=ys[i]; Q[i]=P
    UV=np.stack(np.meshgrid(a*largo*1.15,ys[0]-ys),-1); pino=np.zeros((m,n)); pino[:2]=1; pino[2]=.3; return dict(P=Q,UV=UV,cam=cam,can=can,pino=pino,rasga=rasga,tipo='capa',osso='spine_03',**k)
def painel(c,ths,y0,y1,off0=.03,off1=.06,m=8,n=5,cam='la',can='pano',R='baixo',rasga=0,larg1=1.,amp=.0,dobras=2,pino_l=1,**k):
    """pano pendurado na cintura entre dois ângulos; volta inteira se cobrir 2pi"""
    B=eixos(c)[R]; a=np.linspace(0,1,n); t=lambda y:(B.ex[0][1]-y)/(B.ex[0][1]-B.ex[-1][1]); fecha=abs(ths[1]-ths[0])>6.2; Q=[]
    for i in range(m):
        s=i/(m-1); y=mix(y0,y1,s); md=(ths[0]+ths[1])/2; th=md+(np.linspace(ths[0],ths[1],n)-md)*mix(1,larg1,s); o=mix(off0,off1,s)+amp*s*np.cos(np.linspace(0,1,n)*np.pi*2*dobras); q=B.p(th,np.full(n,t(y)),o); r0=B.p(th,np.full(n,t(y0)),off0); 
        fr=un((r0-B._i(B.ex,np.full(n,t(y0))))*[1,0,1]); 
        e=np.linalg.norm((q-r0)*[1,0,1],axis=1); q[:,1]=y; Q.append(q)
    Q=np.array(Q); s=np.r_[0,np.cumsum(np.linalg.norm(np.diff(Q[0],axis=0),axis=1))]; UV=np.stack(np.meshgrid(s*mix(1,larg1,.5),np.linspace(0,y0-y1,m)),-1); pino=np.zeros((m,n)); pino[:pino_l]=1; return dict(P=Q,UV=UV,cam=cam,can=can,pino=pino,fecha=fecha,rasga=rasga,tipo='painel',osso='pelvis',pesos=pesos_saia(c,Q.reshape(-1,3),y0-.02),**k)
