"""Animação própria por poses-chave: parâmetros em espaço da raiz (frente +z, esquerda +x, metros, graus), curvas monótonas, IK de braços e pernas."""
from anim_base import *
R3=np.radians
def eul(p,y,r):  # inclina à frente (p+), gira à esquerda (y+), tomba para a direita (r+)
    return qm(qm(qe([0,1,0],R3(y)),qe([1,0,0],R3(p))),qe([0,0,1],-R3(r)))
def pchip(tk,Y,t,circ=None):
    tk=np.asarray(tk,float);Y=np.asarray(Y,float)
    if len(tk)==1:return np.repeat(Y,len(t),0)
    if circ:tk=np.concatenate([tk-circ,tk,tk+circ]);Y=np.concatenate([Y]*3)
    h=np.diff(tk)[:,None];d=np.diff(Y,axis=0)/h;m=np.zeros_like(Y)
    if len(tk)>2:
        a,b=d[:-1],d[1:];w=(h[:-1]/(h[:-1]+h[1:]));mm=a*(1-w)+b*w;m[1:-1]=np.where(a*b>0,np.sign(mm)*np.minimum(np.abs(mm),2.2*np.minimum(np.abs(a),np.abs(b))),0)
    i=np.clip(np.searchsorted(tk,t,side='right')-1,0,len(tk)-2);u=((t-tk[i])/np.diff(tk)[i])[:,None];H=np.diff(tk)[i][:,None]
    return (2*u**3-3*u**2+1)*Y[i]+(u**3-2*u**2+u)*H*m[i]+(-2*u**3+3*u**2)*Y[i+1]+(u**3-u**2)*H*m[i+1]
PQ=J['pelvis'][1];TX=J['thigh_l'][0]
PAD=dict(pel=(0,-.03,0),pr=(0,0,0),col=(4,0,0),cab=(0,0,0),pe=(TX+.03,0,.02,8,0),pd=(-TX-.03,0,-.02,-8,0),me=(.27,.82,.08),md=(-.27,.82,.08),ce=(.5,-.7,-.6),cd=(-.5,-.7,-.6),oe=(0,-.5,1),od=(0,-.5,1),ne=(-1,0,0),nd=(1,0,0),je=(.12,0,1),jd=(-.12,0,1),ombro=(0,0))
def grip(s):
    e=J['index_01_'+s]-J['pinky_01_'+s];e/=np.linalg.norm(e);n=PALMA[s];d=DIR['hand_'+s]/np.linalg.norm(DIR['hand_'+s]);t=np.linalg.norm(DIR['hand_'+s]);return e,n,d,d*t*.86+n*t*.33
def pelo_arco(tk,K):
    """direções giram pelo arco: entre chaves muito afastadas entra uma no meio (quase opostas passam por cima), senão o vetor cruza o zero e a mão pula 180°"""
    u=lambda v:v/max(np.linalg.norm(v),1e-6);K=[u(x) for x in K];t=[tk[0]];o=[K[0]]
    for i in range(1,len(tk)):
        a,b=K[i-1],K[i];c=float(a@b)
        if c<-.2:
            h=np.array([0,1.,0]) if abs(a[1]+b[1])<1.2 else np.array([0,0,1.]);w=max(0,-c-.55)*3
            t.append((tk[i-1]+tk[i])/2);o.append(u(a+b+h*w))
        t.append(tk[i]);o.append(b)
    return t,o
def mansa(q,mx,loop):
    """nenhum osso do braço gira mais que mx por quadro (ida e volta, sem atrasar o golpe): troca de lado do cotovelo vira um giro curto em vez de um salto"""
    def passa(x):
        o=x.copy()
        for i in range(1,len(x)):
            d=qlog(qm(qi(o[i-1]),x[i]));a=np.linalg.norm(d);o[i]=qm(o[i-1],qexp(d*min(1,mx/max(a,1e-9))))
        return o
    n=len(q);x=np.concatenate([q]*3) if loop else q;f=passa(x);b=passa(x[::-1])[::-1];o=qslerp(f,b,np.full(len(x),.5));return o[n:2*n] if loop else o
def fazer(ch,dur,loop=False,hz=60,modo='pega',modoe=None,atr=.025,sig=.018,vraiz=None,raiz=None,trava=False,base=None,relativo=False,dedo=None):
    """ch: lista de (t, dict de parâmetros); o que faltar herda da chave anterior. pel = desvio do quadril; pr = rotação do quadril; col = curvatura somada da coluna;
    cab = cabeça em relação à raiz (olhar); pe/pd = (x,y,z,guinada,inclinação do pé, + = ponta para baixo) ponto da bola no chão;
    me/md = posição da pega da mão; oe/od = direção da arma (modo pega) ou dos dedos (modo plana); ne/nd = normal da palma (plana); ce/cd = polo do cotovelo; je/jd = polo do joelho"""
    modoe=modoe or modo;cur=dict(PAD);cur.update(base or {});K={k:[] for k in PAD};tk=[]
    for t,c in ch:cur.update(c);tk.append(t);[K[k].append(np.array(cur[k],float)) for k in PAD]
    n=round(dur*hz)+(0 if loop else 1);t=np.arange(n)/hz;V={}
    for k in PAD:
        lag=atr if k in('me','md','oe','od') else atr*1.6 if k=='cab' else 0;tt=t-lag
        tc,Kc=(pelo_arco(tk,K[k]) if k in('oe','od','ne','nd') else (tk,K[k]))
        if loop:v=pchip(tc,Kc,np.mod(tt-tk[0],dur)+tk[0],dur)
        else:v=pchip(tc,Kc,np.clip(tt,tk[0],tk[-1]))
        V[k]=_suavec(v,sig*hz,loop) if len(tk)>1 else v
    q=np.tile([1.,0,0,0],(n,len(OSSOS),1));G=q.copy();p=J['pelvis']+V['pel'];Gp=eul(*V['pr'].T);G[:,0]=Gp;col=V['col'];cw=[.28,.32,.40];acc=np.zeros((n,3))
    for i,w in zip((1,2,3),cw):acc=acc+col*w;G[:,i]=qm(Gp,eul(*acc.T))
    cb=eul(*V['cab'].T);G[:,5]=cb;G[:,4]=qslerp(G[:,3],cb,np.full(n,.5))
    for i in range(6,len(OSSOS)):G[:,i]=G[:,PAI[i]]
    for s,k in(('l','e'),('r','d')):  # braços
        c,u,l,h=[IX[x+'_'+s] for x in('clavicle','upperarm','lowerarm','hand')];g,nn,dd,gp=grip(s);md=modoe if s=='l' else modo
        for it in range(3):
            q_=locais(G);G_,P=fk(q_,p);alvo=V['m'+k]
            if it==0:
                dv=alvo-P[:,u];rest=qr(G[:,3],DIR['upperarm_'+s]);sw=qlog(qentre(rest,dv));ang=np.linalg.norm(sw,axis=1,keepdims=True);f=np.where(ang>.35,(ang-.35)*.26/np.maximum(ang,1e-6),0);G[:,c]=qm(qexp(sw*f),G[:,3]);om=V['ombro'][:,0 if s=='l' else 1];G[:,c]=qm(qe([0,0,1],R3(om)*(1 if s=='l' else -1)),G[:,c]);G[:,u]=qm(qexp(sw*f),G[:,u]);G[:,l]=qm(qexp(sw*f),G[:,l]);G[:,h]=qm(qexp(sw*f),G[:,h]);continue
            fd=P[:,h]-P[:,l] if it>1 else alvo-P[:,l]
            if md=='pega':
                e=V['o'+k]/np.linalg.norm(V['o'+k],axis=1,keepdims=True);fu=fd/np.maximum(np.linalg.norm(fd,axis=1,keepdims=True),1e-6);fu=semvirar(fu+np.array([0,-.05,.12]),e);G[:,h]=qm(alinhar(np.broadcast_to(g,e.shape),np.broadcast_to(dd,e.shape),e,fu),[1.,0,0,0])
            elif md=='plana':
                e=V['o'+k];G[:,h]=alinhar(np.broadcast_to(dd,e.shape),np.broadcast_to(nn,e.shape),e,V['n'+k])
            else:  # solta: mão segue o antebraço
                G[:,h]=qm(G[:,l],qexp(np.tile([0,0,0.],(n,1))))
            pul=alvo-qr(G[:,h],gp)
            v=pul-P[:,u];L=np.linalg.norm(v,axis=1,keepdims=True);mn=(np.linalg.norm(LOC[l])+np.linalg.norm(LOC[h]))*.5  # mão colada no ombro: o cotovelo fica sem plano e gira
            falta=np.clip(1-L/mn,0,1);pul=pul+np.array([0,-.35,1.])*(falta*mn)
            v=pul-P[:,u];L=np.linalg.norm(v,axis=1,keepdims=True);pul=P[:,u]+v*np.maximum(1,mn/np.maximum(L,1e-6))
            pole=V['c'+k];q_=locais(G);G_,P=fk(q_,p);Ga,Gb,_,_=ik2(G_,P,u,l,h,pul,polo=pole,estica=.985)
            # rola o braço para o eixo do cotovelo combinar com o plano
            Ga,Gb=rolar(Ga,Gb,s,P[:,u],G_);Gh=G[:,h].copy();G[:,u]=Ga;G[:,l]=Gb;G[:,h]=Gh if md!='solta' else Gb
    for s,k in(('l','e'),('r','d')):  # pernas
        a,b,f,bl=[IX[x+'_'+s] for x in('thigh','calf','foot','ball')];F=V['p'+k];gy=qe([0,1,0],R3(F[:,3]));dq=0;pit=R3(F[:,4]);G[:,f]=qm(gy,qe([1,0,0],pit));tq=np.clip(pit,0,.6);G[:,bl]=qm(gy,qe([1,0,0],np.where(pit>0,pit-tq,pit)))
        bola=F[:,:3]+np.array([0,ALT_BOLA,0]);alvo=bola-qr(G[:,f],LOC[bl]);q_=locais(G);G_,P=fk(q_,p);Ga,Gb,_,_=ik2(G_,P,a,b,f,alvo,polo=qr(gy,V['j'+k])if 1 else None,estica=.992);
        Gf=G[:,f].copy();Gb_=G[:,bl].copy();G[:,a]=roljoe(Ga,Gb,b);G[:,b]=Gb if 0 else roljoe2(G[:,a],Ga,Gb);G[:,f]=Gf;G[:,bl]=Gb_
    for s in 'lr':
        for o in('clavicle','upperarm','lowerarm','hand'):i=IX[o+'_'+s];G[:,i]=mansa(G[:,i],np.radians(26)*60/hz,loop)
    m=dict(q=locais(G),p=p,dt=1/hz,loop=loop)
    if vraiz is not None:m['vraiz']=np.array(vraiz,float)
    if raiz is not None:
        rk,ry_=zip(*raiz);r=pchip(rk,np.array(ry_,float),t);r=_suavec(r,sig*hz,False);m['raiz']=np.stack([r[:,0],0*r[:,0],r[:,1]],1);m['rgiro']=R3(r[:,2]) if r.shape[1]>2 else np.zeros(n)
    F={s:V['p'+k] for s,k in(('l','e'),('r','d'))};m['cont']=np.stack([F[s][:,1]<.012 for s in 'lr'],1);return m
from anim_base import _suavec
HJ={s:np.cross(DIR['upperarm_'+s],DIR['lowerarm_'+s])/np.linalg.norm(np.cross(DIR['upperarm_'+s],DIR['lowerarm_'+s])) for s in 'lr'}
def semvirar(f,e,k=.3):  # parte de f perpendicular à arma, com memória do quadro anterior: sem ela a mão gira 180° quando a lâmina alinha com o antebraço
    o=np.zeros_like(f);ant=None
    for i in range(len(f)):
        v=f[i]-e[i]*(f[i]@e[i])
        if ant is not None:
            a=ant-e[i]*(ant@e[i]);v=v+a/max(np.linalg.norm(a),1e-6)*k
        o[i]=v/max(np.linalg.norm(v),1e-6);ant=o[i]
    return o
def rolar(Ga,Gb,s,ps,G_):
    ua=qr(Ga,DIR['upperarm_'+s]);la=qr(Gb,DIR['lowerarm_'+s]);h=np.cross(ua,la);n=np.linalg.norm(h,axis=1,keepdims=True);h=np.where(n>1e-3,h,qr(Ga,HJ[s])*1e-3)
    ant=h[0]/max(np.linalg.norm(h[0]),1e-6)  # o eixo do cotovelo não troca de lado de um quadro para o outro
    for i in range(len(h)):
        v=h[i]+ant*.18;v=v/max(np.linalg.norm(v),1e-6);h[i]=v;ant=v
    return alinhar(np.broadcast_to(DIR['upperarm_'+s],ua.shape),np.broadcast_to(HJ[s],ua.shape),ua,h),alinhar(np.broadcast_to(DIR['lowerarm_'+s],ua.shape),np.broadcast_to(HJ[s],ua.shape),la,h)
def roljoe(Ga,Gb,b):  # joelho dobra no eixo x da coxa
    s='l' if b==IX['calf_l'] else 'r';ua=qr(Ga,DIR['thigh_'+s]);la=qr(Gb,DIR['calf_'+s]);h=np.cross(la,ua);h=np.cross(ua,la);n=np.linalg.norm(h,axis=1,keepdims=True);ex=np.array([1.,0,0]);h=np.where(n>.02,h/np.maximum(n,1e-6),qr(Ga,ex));roljoe.h=h;roljoe.la=la;roljoe.s=s
    return alinhar(np.broadcast_to(DIR['thigh_'+s],ua.shape),np.broadcast_to(ex,ua.shape),ua,h)
def roljoe2(Gt,Ga,Gb):
    s=roljoe.s;return alinhar(np.broadcast_to(DIR['calf_'+s],roljoe.la.shape),np.broadcast_to(np.array([1.,0,0]),roljoe.la.shape),roljoe.la,roljoe.h)
def espP(c):  # espelha uma chave
    o={}
    for k,v in c.items():
        k2=k[:-1]+{'e':'d','d':'e'}[k[-1]] if k in('pe','pd','me','md','ce','cd','oe','od','ne','nd','je','jd') else k;v=list(v)
        if k in('pr','col','cab'):v=[v[0],-v[1],-v[2]]
        elif k=='ombro':v=v[::-1]
        elif k in('pe','pd'):v=[-v[0],v[1],v[2],-v[3],v[4]]
        else:v[0]=-v[0]
        o[k2]=tuple(v)
    return o
