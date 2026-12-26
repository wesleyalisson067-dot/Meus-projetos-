"""Base da linha de animação do Feralume: quaternions (w,x,y,z), leitura de BVH, transferência para o nosso esqueleto, IK e limpeza de pé.
Eixos: metros, y para cima, frente +z, esquerda +x. Ossos com rotação identidade no repouso (js/gente/corpo.js)."""
import json,os,numpy as np
AQUI=os.path.dirname(os.path.abspath(__file__)); RAIZ=os.path.dirname(AQUI)
# ---------- quaternions
def qn(q): return q/np.maximum(np.linalg.norm(q,axis=-1,keepdims=True),1e-12)
def qm(a,b):
    aw,ax,ay,az=np.moveaxis(np.asarray(a),-1,0); bw,bx,by,bz=np.moveaxis(np.asarray(b),-1,0)
    return np.stack([aw*bw-ax*bx-ay*by-az*bz,aw*bx+ax*bw+ay*bz-az*by,aw*by-ax*bz+ay*bw+az*bx,aw*bz+ax*by-ay*bx+az*bw],-1)
def qi(q): return np.asarray(q)*np.array([1,-1,-1,-1.])
def qr(q,v):
    q=np.asarray(q);v=np.asarray(v);u=q[...,1:];t=2*np.cross(u,v);return v+q[...,:1]*t+np.cross(u,t)
def qe(eixo,ang):
    ang=np.asarray(ang,float)[...,None]*.5;e=np.asarray(eixo,float);e=e/np.linalg.norm(e,axis=-1,keepdims=True);return np.concatenate([np.cos(ang),np.sin(ang)*e],-1)
def qlog(q):
    q=np.where(q[...,:1]<0,-q,q);v=q[...,1:];s=np.linalg.norm(v,axis=-1,keepdims=True);a=2*np.arctan2(s,q[...,:1]);return np.where(s>1e-9,v/np.maximum(s,1e-9)*a,2*v)
def qexp(r):
    r=np.asarray(r,float);a=np.linalg.norm(r,axis=-1,keepdims=True);return np.concatenate([np.cos(a/2),np.where(a>1e-9,np.sin(a/2)/np.maximum(a,1e-9),.5)*r],-1)
def qslerp(a,b,t): return qm(a,qexp(qlog(qm(qi(a),b))*np.asarray(t)[...,None]))
def qentre(a,b):  # menor rotação que leva a em b
    a=np.asarray(a,float);b=np.asarray(b,float);a=a/np.linalg.norm(a,axis=-1,keepdims=True);b=b/np.linalg.norm(b,axis=-1,keepdims=True);w=1+(a*b).sum(-1,keepdims=True);return qn(np.concatenate([np.maximum(w,1e-8),np.cross(a,b)],-1))
def qmat(M):
    M=np.asarray(M,float);t=M.shape[:-2];m=M.reshape(-1,3,3);K=np.zeros((len(m),4,4))
    a,b,c=m[:,0],m[:,1],m[:,2]
    K[:,0,0]=a[:,0]+b[:,1]+c[:,2];K[:,1,1]=a[:,0]-b[:,1]-c[:,2];K[:,2,2]=b[:,1]-a[:,0]-c[:,2];K[:,3,3]=c[:,2]-a[:,0]-b[:,1]
    K[:,0,1]=K[:,1,0]=c[:,1]-b[:,2];K[:,0,2]=K[:,2,0]=a[:,2]-c[:,0];K[:,0,3]=K[:,3,0]=b[:,0]-a[:,1];K[:,1,2]=K[:,2,1]=a[:,1]+b[:,0];K[:,1,3]=K[:,3,1]=a[:,2]+c[:,0];K[:,2,3]=K[:,3,2]=b[:,2]+c[:,1]
    return np.linalg.eigh(K)[1][:,:,-1].reshape(t+(4,))
def base2(d,n):  # base ortonormal (3x3) com x=d e y~n
    d=np.asarray(d,float);d=d/np.linalg.norm(d,axis=-1,keepdims=True);z=np.cross(d,n);z=z/np.linalg.norm(z,axis=-1,keepdims=True);return np.stack([d,np.cross(z,d),z],-1)
def alinhar(d1,n1,d2,n2): return qmat(base2(d2,n2)@np.swapaxes(base2(d1,n1),-1,-2))
def conti(q):  # mesmo hemisfério ao longo do tempo
    q=q.copy()
    for i in range(1,len(q)):
        s=(q[i]*q[i-1]).sum(-1)<0;q[i][s]*=-1
    return q
def suave(x,s):  # gaussiana ao longo do tempo
    if s<=0:return x
    r=int(3*s+1);k=np.exp(-.5*(np.arange(-r,r+1)/s)**2);k/=k.sum();y=np.concatenate([np.repeat(x[:1],r,0),x,np.repeat(x[-1:],r,0)]);return np.apply_along_axis(lambda c:np.convolve(c,k,'valid'),0,y)
# ---------- nosso esqueleto (só o corpo; dedos, rosto e torção são feitos no jogo)
OSSOS=['pelvis','spine_01','spine_02','spine_03','neck_01','Head']+[f'{b}_{s}' for s in 'lr' for b in('clavicle','upperarm','lowerarm','hand')]+[f'{b}_{s}' for s in 'lr' for b in('thigh','calf','foot','ball')]
IX={n:i for i,n in enumerate(OSSOS)}
_J=json.load(open(RAIZ+'/ferramentas/anim_repouso.json')) if os.path.exists(RAIZ+'/ferramentas/anim_repouso.json') else None
if _J:
    J={k:np.array(v) for k,v in _J['juntas'].items()};PAIS_T=_J['pais'];PAI=[-1 if n=='pelvis' else IX[PAIS_T[n]] for n in OSSOS]
    LOC=np.array([J[n]-(J[PAIS_T[n]] if PAIS_T[n] else 0) for n in OSSOS]);PERNA=np.linalg.norm(J['calf_l']-J['thigh_l'])+np.linalg.norm(J['foot_l']-J['calf_l'])
    ALT_TORN=J['foot_l'][1];ALT_BOLA=J['ball_l'][1]
    def _dir(n):
        s=n[-1]
        if n.startswith('hand'):return J['middle_01_'+s]-J[n]
        if n.startswith('ball'):return np.array([0,0,1.])
        f={'clavicle':'upperarm','upperarm':'lowerarm','lowerarm':'hand','thigh':'calf','calf':'foot','foot':'ball'}[n[:-2]]
        return J[f+'_'+s]-J[n]
    DIR={n:_dir(n) for n in OSSOS[6:]}
    def _palma(s):
        n=np.cross(J['index_01_'+s]-J['hand_'+s],J['pinky_01_'+s]-J['hand_'+s]);n/=np.linalg.norm(n);return n if n[1]<0 else -n
    PALMA={s:_palma(s) for s in 'lr'}
def fk(q,p):  # q local [T,B,4], p pélvis [T,3] -> globais
    G=np.zeros_like(q);P=np.zeros(q.shape[:-1]+(3,))
    for i,a in enumerate(PAI):
        if a<0:G[:,i]=q[:,i];P[:,i]=p
        else:G[:,i]=qm(G[:,a],q[:,i]);P[:,i]=P[:,a]+qr(G[:,a],LOC[i])
    return G,P
def locais(G):
    q=G.copy()
    for i,a in enumerate(PAI):
        if a>=0:q[:,i]=qm(qi(G[:,a]),G[:,i])
    return conti(qn(q))
def ik2(G,P,a,b,c,alvo,polo=None,estica=.998):
    """IK de dois ossos em rotações globais G; a,b,c índices (coxa,canela,pé). Mantém o plano atual do joelho ou usa polo (direção)."""
    pa,pb,pc=P[:,a],P[:,b],P[:,c];l1=np.linalg.norm(LOC[b]);l2=np.linalg.norm(LOC[c]);d=alvo-pa;L=np.linalg.norm(d,axis=-1,keepdims=True);Lc=np.clip(L,abs(l1-l2)+.02,(l1+l2)*estica);u=d/np.maximum(L,1e-6)
    m=(pb-(pa+pc)/2) if polo is None else np.broadcast_to(polo,d.shape);m=m-(m*u).sum(-1,keepdims=True)*u;m/=np.maximum(np.linalg.norm(m,axis=-1,keepdims=True),1e-6)
    x=(l1*l1-l2*l2+Lc*Lc)/(2*Lc);h=np.sqrt(np.maximum(l1*l1-x*x,0));nb=pa+u*x+m*h;nc=pa+u*Lc
    # rotação com eixo do joelho para não torcer
    def rot(G0,v0,v1):return qm(qentre(qr(G0,v0),v1),G0)
    Ga=rot(G[:,a],LOC[b],nb-pa);Gb=rot(qm(Ga,qm(qi(G[:,a]),G[:,b])),LOC[c],nc-nb);return Ga,Gb,nb,nc
# ---------- BVH
def bvh(arq):
    T=open(arq).read().split('MOTION');nomes=[];pais=[];off=[];can=[];pilha=[];ends={}
    fim=None
    for l in T[0].split('\n'):
        t=l.split()
        if not t:continue
        if t[0] in('ROOT','JOINT'):nomes.append(t[1]);pais.append(pilha[-1] if pilha else -1);pilha.append(len(nomes)-1);can.append([]);off.append(None);fim=None
        elif t[0]=='End':pilha.append(pilha[-1]);fim=pilha[-1]
        elif t[0]=='OFFSET':
            v=[float(x) for x in t[1:4]]
            if fim is None:off[pilha[-1]]=v
            else:ends[nomes[fim]]=np.array(v)
        elif t[0]=='CHANNELS':can[pilha[-1]]=t[2:]
        elif t[0]=='}':pilha.pop();fim=None
    L=T[1].strip().split('\n');dt=float(L[1].split()[-1]);import io
    D=np.array(' '.join(L[2:]).split(),float);nc=sum(map(len,can));D=D[:len(D)//nc*nc].reshape(-1,nc);F=len(D);E={'X':[1,0,0],'Y':[0,1,0],'Z':[0,0,1]}
    G=[];P=[];k=0
    for i,n in enumerate(nomes):
        q=np.tile([1.,0,0,0],(F,1));o=np.tile(np.array(off[i]),(F,1))
        for c in can[i]:
            if c.endswith('position'):o[:,'XYZ'.index(c[0])]=(0 if pais[i]<0 else o[:,'XYZ'.index(c[0])])+D[:,k]
            else:q=qm(q,qe(E[c[0]],np.radians(D[:,k])))
            k+=1
        a=pais[i]
        if a<0:G.append(q);P.append(o)
        else:G.append(qm(G[a],q));P.append(P[a]+qr(G[a],o))
    return dict(nomes=nomes,G=np.stack(G,1),P=np.stack(P,1),dt=dt,off={n:np.array(o) for n,o in zip(nomes,off)},ends=ends)
EIXO_COT={'cmu':np.array([-.12,-.86,.5]),'outro':np.array([0,-1.,0])}
M100={'pelvis':'Hips','spine_01':'Chest','spine_02':'Chest2','spine_03':'Chest4','neck_01':'Neck','Head':'Head'}
MCMU={'pelvis':'Hips','spine_01':'LowerBack','spine_02':'Spine','spine_03':'Spine1','neck_01':'Neck1','Head':'Head'}
for s,S in(('l','Left'),('r','Right')):
    M100.update({f'clavicle_{s}':S+'Collar',f'upperarm_{s}':S+'Shoulder',f'lowerarm_{s}':S+'Elbow',f'hand_{s}':S+'Wrist',f'thigh_{s}':S+'Hip',f'calf_{s}':S+'Knee',f'foot_{s}':S+'Ankle',f'ball_{s}':S+'Toe'})
    MCMU.update({f'clavicle_{s}':S+'Shoulder',f'upperarm_{s}':S+'Arm',f'lowerarm_{s}':S+'ForeArm',f'hand_{s}':S+'Hand',f'thigh_{s}':S+'UpLeg',f'calf_{s}':S+'Leg',f'foot_{s}':S+'Foot',f'ball_{s}':S+'ToeBase'})
def fonte(arq,a=0,b=None,hz=60):
    """abre um trecho (quadros da fonte) e devolve o movimento cru já no nosso esqueleto: dict(q,p,dt). Aceita 100STYLE, CMU e .npz do Quaternius"""
    if arq.endswith('.npz') or '#' in arq:
        f,c=arq.split('#');Z=np.load(f);G=qmat(Z[c+'/Gm']);P=Z[c+'/P'].astype(float);nm=list(Z['ossos']);R=qmat(Z['Rm']);RP=Z['RP'];dt=1/30;mp={n:n for n in OSSOS};dt=1/30
    else:
        B=bvh(arq);nm=B['nomes'];G=B['G'];P=B['P'];dt=B['dt']
        if 'LHipJoint' in nm:mp=MCMU;P=P*.0564444;R=G[0];RP=P[0];G=G[1:];P=P[1:];dt=1/60 if os.path.basename(arq)[:3] in('140','141','142','143','144') else 1/120
        else:mp=M100;P=P*.01;R=np.tile([1.,0,0,0],(len(nm),1));RP=_rp(B)*.01
    G=G[a:b];P=P[a:b];passo=max(1,round(1/hz/dt));G=G[::passo];P=P[::passo];dt*=passo
    I=[nm.index(mp[n]) for n in OSSOS];G=conti(G[:,I]);P=P[:,I];R=R[I];RP=RP[I];out=np.zeros((len(G),len(OSSOS),4))
    for i,n in enumerate(OSSOS):
        C=np.array([1.,0,0,0])
        if n[-2:] in('_l','_r'):
            s=n[-1];t=n[:-2];f={'upperarm':'lowerarm','lowerarm':'hand','thigh':'calf','calf':'foot','foot':'ball'}.get(t)
            if t in('thigh','calf'):C=qentre(DIR[n],RP[IX[f+'_'+s]]-RP[i])
            elif t in('upperarm','lowerarm'):  # alinha direção e eixo do cotovelo
                e=EIXO_COT['cmu' if mp is MCMU else 'outro']*(1 if s=='l' else np.array([1,-1,-1]));C=alinhar(DIR[n],np.cross(DIR['upperarm_'+s],DIR['lowerarm_'+s]),RP[IX[f+'_'+s]]-RP[i],e)
            elif t=='hand':C=alinhar(DIR[n],PALMA[s],RP[i]-RP[IX['lowerarm_'+s]],np.array([0,-1.,0]))
            elif t in('foot','ball'):
                d=RP[IX['ball_'+s]]-RP[IX['foot_'+s]];C=qentre(DIR['foot_'+s]*[1,0,1],d*[1,0,1])
        out[:,i]=qm(qm(G[:,i],qi(R[i])),C)
    perna=np.linalg.norm(RP[IX['calf_l']]-RP[IX['thigh_l']])+np.linalg.norm(RP[IX['foot_l']]-RP[IX['calf_l']]);e=PERNA/perna
    # pélvis: usa o ponto médio dos quadris da fonte, na escala da perna
    q=(P[:,IX['thigh_l']]+P[:,IX['thigh_r']])/2;meio=(J['thigh_l']+J['thigh_r'])/2-J['pelvis'];p=q*e-qr(out[:,0],meio)
    return dict(q=locais(out),p=p,dt=dt,esc=e)
def _rp(B):
    nm=B['nomes'];r={}
    pai=dict(Chest='Hips',Chest2='Chest',Chest3='Chest2',Chest4='Chest3',Neck='Chest4',Head='Neck')
    for S in('Left','Right'):pai.update({S+'Collar':'Chest4',S+'Shoulder':S+'Collar',S+'Elbow':S+'Shoulder',S+'Wrist':S+'Elbow',S+'Hip':'Hips',S+'Knee':S+'Hip',S+'Ankle':S+'Knee',S+'Toe':S+'Ankle'})
    for n in nm:r[n]=(r[pai[n]]+B['off'][n]) if n in pai else np.zeros(3)
    return np.array([r[n] for n in nm])

# ---------- limpeza e recorte
CALC=np.array([0,-ALT_TORN,-.045]) if _J else None  # calcanhar visto do tornozelo
FL,BL,FR,BR=[IX[n] for n in('foot_l','ball_l','foot_r','ball_r')]
def giroY(q):  # guinada de uma rotação global
    f=qr(q,np.array([0,0,1.]));return np.arctan2(f[...,0],f[...,2])
def ry(a): return qe([0,1,0],a)
def rodar(m,a):  # gira o movimento inteiro em torno de y
    r=ry(np.array(a));m['p']=qr(r,m['p']);m['q'][:,0]=qm(r,m['q'][:,0]);return m
def recorte(m,a,b): return dict(m,q=m['q'][a:b].copy(),p=m['p'][a:b].copy())
def espelhar(m):
    q=m['q'].copy();o=[IX[n[:-2]+('_r' if n[-2:]=='_l' else '_l')] if n[-2:] in('_l','_r') else i for i,n in enumerate(OSSOS)];q=q[:,o]*np.array([1,1,-1,-1.]);return dict(m,q=q,p=m['p']*np.array([-1,1,1.]))
def reamostrar(m,t):  # t em quadros (fracionários)
    t=np.clip(np.asarray(t,float),0,len(m['q'])-1);i=np.minimum(t.astype(int),len(m['q'])-2);f=t-i;q=qslerp(m['q'][i],m['q'][i+1],np.repeat(f[:,None],m['q'].shape[1],1));p=m['p'][i]*(1-f[:,None])+m['p'][i+1]*f[:,None];return dict(m,q=conti(qn(q)),p=p)
def pontos(m):
    G,P=fk(m['q'],m['p']);o={}
    for s,F,B in(('l',FL,BL),('r',FR,BR)):o['c'+s]=P[:,F]+qr(G[:,F],CALC);o['b'+s]=P[:,B]
    return G,P,o
def velo(x,dt,circ=False):
    if circ:d=(np.roll(x,-1,0)-np.roll(x,1,0))/(2*dt);return d
    return np.gradient(x,dt,axis=0)
def nivelar(m,altpe=True):  # corrige inclinação fixa do pé e altura do chão usando o apoio médio
    G,P,o=pontos(m);dt=m['dt']
    for s,F,B in(('l',FL,BL),('r',FR,BR)):
        v=np.maximum(np.linalg.norm(velo(P[:,F],dt),axis=1),np.linalg.norm(velo(P[:,B],dt),axis=1));y=P[:,F,1];k=(v<np.percentile(v,20)+.02)&(y<np.percentile(y,35)+.03)
        if k.sum()<3:continue
        d=qr(G[k,F],DIR['foot_'+s]);inc=np.arcsin(d[:,1]/np.linalg.norm(DIR['foot_'+s]))-np.arcsin(DIR['foot_'+s][1]/np.linalg.norm(DIR['foot_'+s]));c=np.median(inc)
        if abs(c)<.6:
            m['q'][:,F]=qm(m['q'][:,F],qe([1,0,0],c))
    G,P,o=pontos(m);ys=np.concatenate([o['bl'][:,1]-ALT_BOLA,o['br'][:,1]-ALT_BOLA,o['cl'][:,1],o['cr'][:,1]]);m['p'][:,1]-=np.percentile(ys,8) if altpe else 0;return m
def contatos(m,vmax=.55,hmax=.05,circ=False,raiz=None):
    """apoio por ponto: calcanhar e bola de cada pé, no espaço do mundo (raiz já somada)"""
    G,P,o=pontos(m);c={}
    for k,x in o.items():
        X=x+(raiz if raiz is not None else 0);V=velo(X,m['dt'],False);
        if circ and raiz is not None:V=velo(x,m['dt'],True)*1.; V+=m.get('vraiz',0)
        h=x[:,1]-(ALT_BOLA if k[0]=='b' else 0);c[k]=(np.linalg.norm(V[:,[0,2]],axis=1)<vmax)&(h<hmax)
        c[k]=_abre(c[k],max(1,round(.05/m['dt'])),circ)
    return c
def _abre(k,n,circ):  # tira buracos e ilhas curtas
    k=k.copy();T=len(k)
    for val in(False,True):
        i=0;K=np.concatenate([k,k]) if circ else k
        ini=None;R=[]
        for j in range(len(K)+1):
            if j<len(K) and K[j]==val:
                if ini is None:ini=j
            elif ini is not None:R.append((ini,j));ini=None
        for a,b in R:
            if b-a<n and not(not circ and(a==0 or b==len(K))) :
                for j in range(a,b):k[j%T]=not val
    return k
def travar(m,c=None,circ=False,raiz=None,mist=.12,chao=True):
    """prende os pés no apoio com IK. raiz: deslocamento xz acumulado [T,3] somado ao movimento no lugar"""
    T=len(m['q']);raiz=np.zeros((T,3)) if raiz is None else raiz;c=c or contatos(m,circ=circ,raiz=raiz);G,P,o=pontos(m);dt=m['dt'];tot=raiz[-1]*T/(T-1) if circ else 0;alvo={}
    for s,F,B in(('l',FL,BL),('r',FR,BR)):
        cor=np.zeros((T,3));tem=np.zeros(T,bool);som=np.zeros(T)
        for k,hy in(('c'+s,0.),('b'+s,ALT_BOLA)):
            K=c[k];x=o[k]+raiz
            if not K.any():continue
            # intervalos (com volta)
            idx=[];st=np.where(K&~np.roll(K,1))[0] if circ else np.where(K&~np.concatenate([[False],K[:-1]]))[0]
            if K.all():idx=[np.arange(T)]
            for a in ([] if K.all() else st):
                j=a;I=[]
                while (j<T or circ) and K[j%T] and len(I)<T:I.append(j);j+=1
                idx.append(np.array(I))
            for I in idx:
                w=I%T;X=x[w]+(I//T)[:,None]*tot;anc=np.median(X,0);
                if chao:anc[1]=hy
                cor[w]+=anc-X;som[w]+=1;tem[w]=True
        cor[tem]/=som[tem][:,None]
        if tem.any() and not tem.all():  # fora do apoio, espalha a correção
            t=np.arange(T);tt=np.where(tem)[0]
            if circ:tt=np.concatenate([tt-T,tt,tt+T])
            for j in np.where(~tem)[0]:
                a=tt[tt<j];b=tt[tt>j];ca=cor[a[-1]%T] if len(a) else None;cb=cor[b[0]%T] if len(b) else None
                da=(j-a[-1])*dt if len(a) else 9;db=(b[0]-j)*dt if len(b) else 9;f=lambda d:(lambda u:u*u*(3-2*u))(max(0,1-d/mist))
                if len(a) and len(b) and da+db<2*mist:u=da/(da+db);u=u*u*(3-2*u);cor[j]=ca*(1-u)+cb*u
                else:cor[j]=(ca*f(da) if ca is not None else 0)+(cb*f(db) if cb is not None else 0)
        # chão: calcanhar e bola nunca abaixo do piso
        cor=_suavec(cor,.012/dt,circ)
        if chao:
            baixo=np.minimum(o['c'+s][:,1]+cor[:,1],o['b'+s][:,1]-ALT_BOLA+cor[:,1]);cor[:,1]+=np.maximum(0,-baixo)
        alvo[s]=P[:,F]+cor
    # abaixa o quadril se a perna não alcança
    q0=np.zeros(T);l=PERNA*.995
    for s,h in(('l',IX['thigh_l']),('r',IX['thigh_r'])):
        d=alvo[s]-P[:,h];hx=(d[:,[0,2]]**2).sum(1);need=np.sqrt(np.maximum(l*l-hx,.01));q0=np.minimum(q0,-(P[:,h,1]-alvo[s][:,1]-need)*(P[:,h,1]-alvo[s][:,1]>need))
    if q0.min()<-1e-4:
        q0=_suavec(_minloc(q0,round(.06/dt),circ)[:,None],.04/dt,circ)[:,0];m['p'][:,1]+=q0
    G,P,_=pontos(m)
    for s in 'lr':
        a,b,f=IX['thigh_'+s],IX['calf_'+s],IX['foot_'+s];Ga,Gb,_,_=ik2(G,P,a,b,f,alvo[s]);Gb0=G[:,f].copy();G[:,a]=Ga;G[:,b]=Gb;Bl=IX['ball_'+s];K=c['b'+s].astype(float)
        # dedos do pé deitados quando a bola está no chão
        yaw=giroY(Gb0);plano=ry(yaw);w=_suavec(K[:,None],.03/dt,circ)[:,0];G[:,Bl]=qslerp(qm(Gb0,m['q'][:,Bl]),plano,np.clip(w,0,1));G[:,f]=Gb0
    m['q']=locais(G);m['cont']=np.stack([c['cl']|c['bl'],c['cr']|c['br']],1);return m
def _suavec(x,s,circ):
    if not circ:return suave(x,s)
    n=len(x);return suave(np.concatenate([x,x,x]),s)[n:2*n]
def _minloc(x,r,circ):
    n=len(x);y=np.concatenate([x,x,x]) if circ else np.pad(x,(r,r),mode='edge');o=n if circ else r;return np.array([y[o+i-r:o+i+r+1].min() for i in range(n)])
def _raros(st,x,d):  # só o pico mais alto em cada janela
    o=[]
    for i in st:
        if o and i-o[-1]<d:
            if x[i]>x[o[-1]]:o[-1]=i
        else:o.append(i)
    return o
def ciclo(m,vmin,vmax,dirv=0,ciclos=1,curva=.12,mostra=0,qual=0,fase=True,foco=None):
    """acha o melhor ciclo de passada (apoio do pé esquerdo a apoio do esquerdo) andando reto. dirv: direção do deslocamento relativa ao corpo (0 frente, pi trás, +-pi/2 lados)"""
    dt=m['dt'];nivelar(m);G,P=fk(m['q'],m['p']);R=suave(m['p']*[1,0,1],.25/dt);V=velo(R,dt);vv=np.linalg.norm(V,axis=1);rumo=np.unwrap(np.arctan2(V[:,0],V[:,2]))
    u=V/np.maximum(vv[:,None],1e-6);rel=((P[:,FL]-m['p'])*u).sum(1);rel=suave(rel[:,None],.02/dt)[:,0];T=len(rel)
    relr=suave(((P[:,FR]-m['p'])*u).sum(1)[:,None],.02/dt)[:,0]
    pico=lambda x,w:[i for i in range(2,T-2) if x[i]>x[i-1] and x[i]>=x[max(0,i-w):i+w+1].max() and x[i]-x[max(0,i-3*w):i+3*w+1].min()>.12]
    st=pico(rel,round((.17 if vmin>2 else .24)/dt))
    out=[];Vq=velo(m['q'],dt);face=np.unwrap(giroY(m['q'][:,0]))
    for k in range(len(st)-ciclos):
        a,b=st[k],st[k+ciclos];
        if (b-a)*dt>3.2*ciclos or (b-a)*dt<.3:continue
        d=m['p'][b]-m['p'][a];d[1]=0;v=np.linalg.norm(d)/((b-a)*dt)
        if not vmin<=v<=vmax:continue
        if np.ptp(rumo[a:b+1])>curva*3:continue
        ang=np.arctan2(d[0],d[2]);df=(ang-np.mean(face[a:b])-dirv+np.pi)%(2*np.pi)-np.pi
        if abs(df)>(.85 if abs(abs(dirv)-np.pi/2)<.1 else .45):continue
        e=np.linalg.norm(qlog(qm(qi(m['q'][a]),m['q'][b])),axis=1).sum()+.12*np.linalg.norm(Vq[a]-Vq[b],axis=1).sum()+abs(m['p'][a,1]-m['p'][b,1])*8+np.ptp(rumo[a:b+1])*2+abs(vv[a:b+1].max()-vv[a:b+1].min())*.4+abs(df)
        if foco:e+=abs(v-foco)*3
        out.append((e,a,b,v,ang))
    if not out and curva<1:return ciclo(m,vmin*.6,vmax*1.5,dirv,ciclos,curva*2.2,mostra,qual,fase,foco)
    out.sort();
    if mostra:print('   candidatos',len(out),[(round(e,2),a,b,round(v,2)) for e,a,b,v,_ in out[:mostra]])
    e,a,b,v,ang=out[qual]
    meio=[i for i in pico(relr,round(.1/dt)) if a+1<i<b-1]
    face0=np.arctan2(np.sin(face[a:b]).mean(),np.cos(face[a:b]).mean());m=recorte(m,a,b+1);rodar(m,-(ang-dirv))
    n=b-a
    if fase and ciclos==1 and meio:
        mm=min(meio,key=lambda i:abs(i-a-n/2))-a;t=np.linspace(0,1,n+1);mf=np.clip(mm/n,.38,.62);w=t+(mf-.5)*(1-np.cos(2*np.pi*t))/2;m=reamostrar(m,w*n)
    # fecha o ciclo
    t=np.linspace(0,1,n+1);D=qlog(qm(qi(m['q'][-1]),m['q'][0]));m['q']=qm(m['q'],qexp(D[None]*(t[:,None,None]-.5*0)*1.))
    dp=m['p'][-1]-m['p'][0];vel=dp*[1,0,1]/(n*dt);m['p']=m['p']-m['p'][0]*[1,0,1]-t[:,None]*dp;m=recorte(m,0,n);m['p']-=(m['p'].mean(0))*[1,0,1];m['vraiz']=vel;m['vel']=v
    raiz=np.arange(n)[:,None]*dt*vel;travar(m,circ=True,raiz=raiz);m['loop']=True;return m
def deslize(m):  # mede o deslize do pé em cm por apoio, na velocidade nominal
    G,P,o=pontos(m);dt=m['dt'];r=[]
    c=contatos(m,circ=m.get('loop',False),raiz=0 if 'vraiz' not in m else np.arange(len(P))[:,None]*dt*m['vraiz']) if 'raiz' not in m else contatos(m,raiz=m['raiz'])
    for k,x in o.items():
        X=x+(np.arange(len(x))[:,None]*dt*m['vraiz'] if 'vraiz' in m else m.get('raiz',0));K=c[k]
        a=None
        for i in range(len(K)+1):
            if i<len(K) and K[i]:a=i if a is None else a
            elif a is not None:
                if i-a>3:r.append(np.linalg.norm(np.ptp(X[a+1:i-1][:,[0,2]],axis=0))*100)
                a=None
    return (np.mean(r),max(r)) if r else (0,0)
def lugar(m,dirv=0,loop=True):  # laço feito no lugar (Quaternius): descobre a velocidade pela passada
    nivelar(m);dt=m['dt'];n=len(m['q'])-1;m=recorte(m,0,n);G,P,o=pontos(m);v=[]
    for s,F,B in(('l',FL,BL),('r',FR,BR)):
        y=o['b'+s][:,1];V=velo(P[:,B],dt,True);k=y<np.percentile(y,28);v.append(V[k][:,[0,2]])
    v=np.concatenate(v);vz=-np.median(v,0);m['vraiz']=np.array([vz[0] if abs(vz[0])>.15 else 0,0,vz[1]]);m['vel']=np.linalg.norm(m['vraiz']);m['loop']=True
    travar(m,circ=True,raiz=np.arange(n)[:,None]*dt*m['vraiz']);return m
def acao(m,raiz=True,giro=False,frente=None,trava=True,sigma=.1,nivel=True,chao=True,vmax=.45,ini=.1):
    """clipe solto: separa deslocamento (raiz) do corpo; frente em rad soma ao rumo inicial"""
    dt=m['dt'];
    if nivel:nivelar(m)
    n0=max(1,round(ini/dt));f=qr(m['q'][:n0,0],np.array([0,0,1.])).mean(0);rodar(m,-np.arctan2(f[0],f[2])+(frente or 0));m['p']-=m['p'][0]*[1,0,1]
    T=len(m['q']);R=np.zeros((T,3));A=np.zeros(T)
    if raiz:R=_suavec(m['p'],sigma/dt,False)*[1,0,1];R-=R[0]
    if giro:A=_suavec(np.unwrap(giroY(m['q'][:,0]))[:,None],sigma*1.5/dt,False)[:,0];A-=A[0]
    if trava:
        c=contatos(m,vmax=vmax);travar(m,c=c,chao=chao)
    m['p']=m['p']-R
    if giro:g=ry(-A);m['p']=qr(g,m['p']);m['q'][:,0]=qm(g,m['q'][:,0]);m['q']=conti(m['q'])
    m['raiz']=R;m['rgiro']=A;return m
# ---------- gravação do banco
class Banco:
    def __init__(s):s.b=bytearray();s.c={}
    def por(s,nome,m,hz=60,**ex):
        dt=m['dt'];n=len(m['q']);D=(n if m.get('loop') else n-1)*dt;N=max(2,round(D*hz)+(0 if m.get('loop') else 1));esc=D*hz/(N if m.get('loop') else N-1)
        q=m['q'];p=m['p'];rz=m.get('raiz');rg=m.get('rgiro')
        if m.get('loop'):q=np.concatenate([q,q[:1]]);p=np.concatenate([p,p[:1]])
        t=np.arange(N)*(D/(N if m.get('loop') else N-1))/dt;k=reamostrar(dict(q=conti(q),p=p,dt=dt),t);q=k['q'];p=k['p'];q=np.where(q[...,:1]<0,-q,q)
        h={'n':N,'d':round(float(D),4)}
        if m.get('loop'):h['l']=1
        tr=[];co=[];blo=[]
        for i in range(q.shape[1]):
            v=np.round(q[:,i,1:]*8191).astype(np.int16)
            if np.ptp(v,axis=0).max()<=24:co.append([i]+[int(x) for x in np.round(q[:,i,1:].mean(0)*8191)])
            else:tr.append(i);blo.append(v)
        P=np.round(p*4000).astype(np.int16);blo.append(P)
        if rz is not None and (np.abs(rz).max()>.02 or np.abs(rg).max()>.02):
            tt=np.interp(t,np.arange(n),np.arange(n));R=np.stack([np.interp(tt,np.arange(n),rz[:,0]),np.interp(tt,np.arange(n),rz[:,2]),np.interp(tt,np.arange(n),rg)*1.],1);blo.append(np.round(R*2000).astype(np.int16));h['r']=1
        X=np.concatenate(blo,1);d=np.diff(X.astype(np.int32),axis=0,prepend=0).astype(np.int16).T.copy();u=d.view(np.uint8).reshape(-1,2);h['o']=len(s.b);s.b+=u[:,0].tobytes()+u[:,1].tobytes()
        h['t']=tr;h['c']=co
        if 'cont' in m:  # apoio dos pés em intervalos de fase
            K=m['cont'];h['pe']=[_interv(K[:,j]) for j in(0,1)]
        if 'vraiz' in m:h['v']=[round(float(m['vraiz'][0]),3),round(float(m['vraiz'][2]),3)]
        h.update(ex);s.c[nome]=h
    def gravar(s,pasta):
        import gzip;os.makedirs(pasta,exist_ok=True);j=json.dumps({'ossos':OSSOS,'perna':round(float(PERNA),4),'pelvis':[round(float(x),4) for x in J['pelvis']],'clipes':s.c},separators=(',',':')).encode();b=len(j).to_bytes(4,'little')+j+bytes((-len(j))%4)+bytes(s.b);z=gzip.compress(b,9,mtime=0);open(pasta+'/anim.bin.gz','wb').write(z);print('clipes',len(s.c),'bruto',round(len(b)/1e6,2),'MB gz',round(len(z)/1e6,2),'MB, segundos',round(sum(c['d'] for c in s.c.values()),1))
def _interv(k):
    r=[];n=len(k);a=None
    for i in range(n+1):
        if i<n and k[i]:a=i if a is None else a
        elif a is not None:r.append([round(a/n,3),round(i/n,3)]);a=None
    return r
