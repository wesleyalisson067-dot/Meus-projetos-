"""Gera assets/anim/anim.bin.gz.  uso: python -I anim_gerar.py <pasta com UAL*.npz, style/, cmu/> [saida]
UAL*.npz sai de ferramentas/anim_ual.py (Blender). Trechos, laços e limpeza de cada clipe ficam aqui; poses próprias em anim_poses_*.py."""
import sys,os,csv,warnings;sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)));warnings.filterwarnings('ignore')
from anim_base import *; from anim_base import _abre; from anim_poses import fazer,espP,eul,pchip
D=sys.argv[1]+'/';SAI=sys.argv[2] if len(sys.argv)>2 else RAIZ+'/assets/anim';B=Banco()
C100={r['STYLE_NAME']:r for r in csv.DictReader(open(D+'style/Frame_Cuts.csv'))}
CACHE={}
def st(n,k):
    if (n,k) not in CACHE:r=C100[n];CACHE[n,k]=fonte(D+f'style/{n}_{k}.bvh',int(r[k+'_START']),int(r[k+'_STOP']))
    return recorte(CACHE[n,k],0,None)
def cmu(n,a=0,b=None):m=fonte(D+f'cmu/{n}.bvh');dt=m['dt'];m=coluna(m);return recorte(m,round(a/dt),None if b is None else round(b/dt))
def ual(n,a=0,b=None):
    f='UAL1' if n+'/P' in U1 else 'UAL2';m=fonte(D+f'{f}.npz#{n}');dt=m['dt'];return recorte(m,round(a/dt),None if b is None else round(b/dt)+1)
U1=np.load(D+'UAL1.npz').files
def coluna(m):  # CMU: distribui a curvatura da coluna por igual (tira a barriga projetada)
    G,_=fk(m['q'],m['p']);T=len(G)
    G[:,1]=qslerp(G[:,0],G[:,3],np.full(T,.3));G[:,2]=qslerp(G[:,0],G[:,3],np.full(T,.64));m['q']=locais(G);return m
def junta(*ms):
    q=np.concatenate([x['q'] for x in ms]);p=np.concatenate([x['p'] for x in ms]);return dict(ms[0],q=conti(q),p=p)
def somar(m,osso,p=0,y=0,r=0):  # rotação extra em espaço do osso pai
    from anim_poses import eul
    m['q'][:,IX[osso]]=qm(eul(p,y,r),m['q'][:,IX[osso]]);return m
def erguer(m,g):  # tira parte da inclinação do tronco
    for o,w in(('spine_01',.4),('spine_02',.35),('spine_03',.25)):somar(m,o,-g*w)
    somar(m,'neck_01',g*.35);somar(m,'Head',g*.4);return m
def baixar(m,dy,inc=0):  # agacha: desce o quadril mantendo os pés
    G,P=fk(m['q'],m['p']);al={s:P[:,IX['foot_'+s]].copy() for s in 'lr'};Gf={s:(G[:,IX['foot_'+s]].copy(),G[:,IX['ball_'+s]].copy()) for s in 'lr'};m['p'][:,1]-=dy;m['p'][:,2]-=dy*.18
    if inc:
        from anim_poses import eul
        for o,w in((1,.4),(2,.35),(3,.25)):m['q'][:,o]=qm(eul(inc*w,0,0),m['q'][:,o])
        m['q'][:,4]=qm(eul(-inc*.4,0,0),m['q'][:,4]);m['q'][:,5]=qm(eul(-inc*.45,0,0),m['q'][:,5])
    G,P=fk(m['q'],m['p'])
    for s in 'lr':
        a,b,c=[IX[x+'_'+s] for x in('thigh','calf','foot')];Ga,Gb,_,_=ik2(G,P,a,b,c,al[s]);G[:,a]=Ga;G[:,b]=Gb;G[:,c]=Gf[s][0];G[:,c+1]=Gf[s][1]
    m['q']=locais(G);return m
def parado(m,seg=8,pula=1.,trava=True):  # laço longo sem passada, no trecho mais fácil de fechar
    dt=m['dt'];nivelar(m);f=qr(m['q'][:,0],np.array([0,0,1.])).mean(0);rodar(m,-np.arctan2(f[0],f[2]));n=len(m['q']);k=min(round(seg/dt),n-round(.7/dt));best=(1e9,0,k)
    for a in range(0,n-k,6):
        for b in range(a+int(k*.8),min(a+k,n-1),6):
            e=np.linalg.norm(qlog(qm(qi(m['q'][a]),m['q'][b])),axis=1).sum()+np.linalg.norm(m['p'][a]-m['p'][b])*6-(b-a)/k*.3
            if e<best[0]:best=(e,a,b)
    _,a,b=best;m=recorte(m,a,b+1);n=b-a;t=np.linspace(0,1,n+1);w=t*t*(3-2*t);E=qlog(qm(qi(m['q'][-1]),m['q'][0]));m['q']=qm(m['q'],qexp(E[None]*w[:,None,None]));m['p']+=(m['p'][0]-m['p'][-1])*w[:,None];m=recorte(m,0,n);m['p']-=m['p'].mean(0)*[1,0,1];m['loop']=True
    if trava:travar(m,c={k:np.ones(n,bool) for k in('cl','bl','cr','br')},circ=True)
    m['cont']=np.ones((n,2),bool);return m
def lado(n,k,v0,v1,a,**x):  # anda de lado; se a fonte só tem um sentido, espelha
    try:return ciclo(st(n,k),v0,v1,a,**x)
    except IndexError:return ciclo(espelhar(st(n,k)),v0,v1,a,**x)
LIMC=np.radians(140)
def anatomia(m,nome):  # cotovelo no máximo 140 graus (com folga suave); joelho nunca dobra para a frente
    G,X=fk(m['q'],m['p']);mu=False
    for s in 'lr':
        u,l,h=[IX[k+'_'+s] for k in('upperarm','lowerarm','hand')];a=X[:,l]-X[:,u];b=X[:,h]-X[:,l];a=a/np.linalg.norm(a,axis=1,keepdims=True);b=b/np.linalg.norm(b,axis=1,keepdims=True);th=np.arccos(np.clip((a*b).sum(1),-1,1));e=np.maximum(th-LIMC+.12,0);alvo=np.where(e>0,LIMC-.12+.12*(1-np.exp(-e/.12)),th);d=th-alvo
        if d.max()>1e-3:
            k=np.cross(b,a);k/=np.maximum(np.linalg.norm(k,axis=1,keepdims=True),1e-6);d=suave(d[:,None],2)[:,0];G[:,l]=qm(qexp(k*d[:,None]),G[:,l]);mu=True
        t,c,f=[IX[k+'_'+s] for k in('thigh','calf','foot')];a=X[:,c]-X[:,t];b=X[:,f]-X[:,c];ex=qr(G[:,t],np.array([1.,0,0]));k=np.cross(a,b);sg=(k*ex).sum(1)/(np.linalg.norm(a,axis=1)*np.linalg.norm(b,axis=1));r=np.linalg.norm(k,axis=1)/(np.linalg.norm(a,axis=1)*np.linalg.norm(b,axis=1))
        if sg.min()<-.03:
            d=X[:,f]-X[:,t];fr=np.cross(d,ex);fr/=np.linalg.norm(fr,axis=1,keepdims=True);md=X[:,c]-(X[:,t]+X[:,f])/2;md/=np.maximum(np.linalg.norm(md,axis=1,keepdims=True),1e-6);w=suave(np.clip((sg-.05)/.2,0,1)[:,None],2);A_,B_,_,_=ik2(G,X,t,c,f,X[:,f],polo=md*w+fr*(1-w));G[:,t]=A_;G[:,c]=B_;mu=True
    if mu:m['q']=conti(locais(G))
    return m
def P(nome,m,hz=60,**e):
    if m.get('loop'):
        if nome in POST:postura(m,**POST[nome])
        if nome in POST or nome in DOBRA:dobrar(m)
        mpost(nome,m)
    anatomia(m,nome);B.por(nome,m,hz,**e);print('%-22s %.2fs v=%.2f desl=%s'%(nome,B.c[nome]['d'],m.get('vel',0) or 0,np.round(deslize(m),1) if 'cont' in m else '-'))
def tenta(nome,f,hz=60,**e):
    try:P(nome,f(),hz,**e)
    except Exception as x:print('!!',nome,repr(x)[:120])
# ---------------- postura: tronco ereto, ombros para trás, cabeça no horizonte
def _rx(a): return qe([1,0,0],a)
def medpost(m):
    G,X=fk(m['q'],m['p']);d=X[:,IX['neck_01']]-X[:,0];h=X[:,IX['Head']]-X[:,IX['neck_01']];f=qr(G[:,IX['Head']],np.array([0,0,1.]))
    return np.degrees(np.arctan2(d[:,2],d[:,1])),np.degrees(np.arctan2(h[:,2],np.hypot(h[:,0],h[:,1]))),np.degrees(np.arcsin(np.clip(f[:,1],-1,1)))
CAD=[('spine_01',.35),('spine_02',.68),('spine_03',1.)]
def postura(m,tronco=2,cabeca=0,pescoco=19,bacia=.45,bracos=.6,abre=0,ombro=5,osc=.6,reta=0,frente=0,gira=0):
    """tronco/pescoco: inclinação média para a frente em graus; cabeca: média do olhar (0 = horizonte); osc: quanto sobra do balanço da cabeça; reta: estica as pernas (parado)"""
    B_=[[IX[k+'_'+s] for k in('clavicle','upperarm','lowerarm','hand')] for s in 'lr']
    G,X=fk(m['q'],m['p']);G0=G.copy();tot=0
    for _ in range(4):
        t=medpost(m)[0].mean();d=np.radians(tronco-t);tot+=d
        G=G0.copy();G[:,0]=qm(_rx(tot*bacia),G[:,0])
        for n,w in CAD:G[:,IX[n]]=qm(_rx(tot*(bacia+(1-bacia)*w)),G[:,IX[n]])
        m['q']=locais(G)
    for k,(c,u,l,h) in enumerate(B_):
        sg=1-2*k;G[:,c]=qm(qe([0,1,0],sg*np.radians(ombro)),qm(_rx(tot),G[:,c]));R=qm(qe([0,0,1],sg*np.radians(abre)),_rx(tot*bracos-np.radians(frente)))
        for b in(u,l,h):G[:,b]=qm(R,G[:,b])
    n,h=IX['neck_01'],IX['Head']
    if gira:  # cabeça virada para o lado volta para a frente
        y=np.unwrap(giroY(G[:,h]));y0=np.arctan2(np.sin(y).mean(),np.cos(y).mean());G[:,n]=qm(ry(-y0*gira*.5),G[:,n]);G0[:,h]=qm(ry(-y0*gira),G0[:,h])
    m['q']=locais(G);_,pn,_=medpost(m);G[:,n]=qm(_rx(np.radians(pescoco-pn.mean()-(1-osc)*(pn-pn.mean()))),G[:,n]);G[:,h]=G0[:,h];m['q']=locais(G);_,_,ph=medpost(m)
    al=cabeca+(ph-ph.mean())*osc
    for _ in range(3):  # em torno do eixo lateral da própria cabeça
        f=qr(G[:,h],np.array([0,0,1.]));e=np.stack([f[:,2],0*f[:,0],-f[:,0]],1);e/=np.maximum(np.linalg.norm(e,axis=1,keepdims=True),1e-6);G[:,h]=qm(qexp(e*np.radians(medpost(m)[2]-al)[:,None]),G[:,h]);m['q']=locais(G)
    if reta:
        G,X=fk(m['q'],m['p']);f=[IX['foot_'+s] for s in 'lr'];Gf=G.copy();al={x:X[:,x].copy() for x in f};mz=(X[:,f[0],2]+X[:,f[1],2])/2;L=np.linalg.norm(LOC[IX['calf_l']])+np.linalg.norm(LOC[IX['foot_l']]);dz=(mz+.035-X[:,0,2]).mean()*reta;m['p'][:,2]+=dz
        G,X=fk(m['q'],m['p']);sob=[]
        for s in 'lr':
            t=X[:,IX['thigh_'+s]];a=al[IX['foot_'+s]];hd=np.linalg.norm((t-a)[:,[0,2]],axis=1);sob.append(a[:,1]+np.sqrt((L*.998)**2-hd**2)-t[:,1])
        m['p'][:,1]+=np.minimum(*sob).mean()*reta;G,X=fk(m['q'],m['p'])
        for s in 'lr':
            a,b,c=[IX[x+'_'+s] for x in('thigh','calf','foot')];ex=qr(Gf[:,a],np.array([1.,0,0]));Ga,Gb,_,_=ik2(G,X,a,b,c,al[c],polo=np.cross(X[:,c]-X[:,a],ex)*-1.);G[:,a]=Ga;G[:,b]=Gb;G[:,c]=Gf[:,c];G[:,c+1]=Gf[:,c+1]
        m['q']=locais(G)
    m['q']=conti(m['q']);return m
def corrida(m,alvo=None):  # apoio de corrida: pela bola do pé; acerta a velocidade nominal e prende a bola no chão
    dt=m['dt'];n=len(m['q']);G,X,o=pontos(m);c={};vs=[];dr=m['vraiz']/np.linalg.norm(m['vraiz'])
    for s in 'lr':
        y=o['b'+s][:,1];V=velo(o['b'+s],dt,True);z=-(V*dr).sum(1);lo=y<y.min()+.045;top=np.percentile(z[lo],70);k=lo&(z>top*.72);c['b'+s]=_abre(k,max(1,round(.04/dt)),True);c['c'+s]=np.zeros(n,bool);vs.append(z[c['b'+s]])
    v=alvo or np.median(np.concatenate(vs));print('   corrida: v %.2f -> %.2f apoio %.2f/%.2f s'%(m['vel'],v,c['bl'].sum()*dt,c['br'].sum()*dt));m['vraiz']=dr*v;m['vel']=v;travar(m,c=c,circ=True,raiz=np.arange(n)[:,None]*dt*m['vraiz']);m['cc']=c;return m
def dobrar(m,mini=36,solta=8):  # cotovelo sempre um pouco dobrado: mínimo suave em graus; a mão vai para a frente e o braço recua um pouco
    G,X=fk(m['q'],m['p']);f=qr(G[:,IX['spine_03']],np.array([0,0,1.]))
    for s in 'lr':
        u,l,h=[IX[k+'_'+s] for k in('upperarm','lowerarm','hand')];a=X[:,l]-X[:,u];b=X[:,h]-X[:,l];a/=np.linalg.norm(a,axis=1,keepdims=True);b/=np.linalg.norm(b,axis=1,keepdims=True)
        th=np.degrees(np.arccos(np.clip((a*b).sum(1),-1,1)));alvo=solta*np.logaddexp(th/solta,mini/solta);d=np.radians(alvo-th)
        k=np.cross(a,b);n=np.linalg.norm(k,axis=1,keepdims=True);k/=np.maximum(n,1e-6);e=np.cross(a,f);e/=np.maximum(np.linalg.norm(e,axis=1,keepdims=True),1e-6);w=np.clip((th-8)/20,0,1)[:,None]*((k*e).sum(1)>0)[:,None];w=suave(w,2);k=k*w+e*(1-w);k/=np.maximum(np.linalg.norm(k,axis=1,keepdims=True),1e-6)
        R0=qexp(-k*d[:,None]*.4);R1=qexp(k*d[:,None]*.6);G[:,u]=qm(R0,G[:,u]);G[:,l]=qm(R1,G[:,l]);G[:,h]=qm(R1,G[:,h])
    m['q']=conti(locais(G));return m
DOBRA='vigiar encostado cavalgar_parado cavalgar_passo cavalgar_trote cavalgar_galope porte_espada porte_adagas porte_arco porte_lanca porte_cajado porte_duas'.split()
def _t(ns,**k):return {n:k for n in ns.split()}
POST={**_t('parado',tronco=1.5,bracos=.35,abre=3,ombro=7,reta=1),**_t('andar_lento andar',tronco=2.5,bracos=.5,abre=3),**_t('andar_rapido',tronco=4,abre=3),
 **_t('trotar',tronco=8,bracos=.5,abre=4,osc=.5),**_t('correr',tronco=11,bracos=.5,abre=4,osc=.5),**_t('disparar',tronco=15,bracos=.5,abre=2,osc=.5,cabeca=-1),
 **_t('andar_tras trotar_tras',gira=1,tronco=1,cabeca=-2,abre=3,bracos=.5),**_t('andar_esq andar_dir',gira=.8,tronco=3,abre=3,bracos=.5),**_t('trotar_esq trotar_dir',gira=.8,tronco=6,abre=3,bracos=.5),
 **_t('guarda_andar guarda_tras guarda_esq guarda_dir',gira=1,tronco=9,cabeca=-2,pescoco=23,ombro=2),**_t('guarda_trotar guarda_trotar_tras guarda_trotar_esq guarda_trotar_dir',gira=1,tronco=11,cabeca=-2,pescoco=24,ombro=2),
 **_t('guarda_pes guarda_espada guarda_nenhuma guarda_duas guarda_machado guarda_adagas guarda_lanca guarda_cajado',tronco=8,cabeca=-2,pescoco=22,ombro=0,bracos=0),
 **_t('agachar_parado agachar_andar agachar_tras agachar_esq agachar_dir',gira=1,frente=20,tronco=36,cabeca=-3,pescoco=44,ombro=2,bracos=.3),**_t('agachar_correr',frente=12,tronco=40,cabeca=-3,pescoco=46,ombro=2,bracos=.3),
 **_t('pesado_parado',tronco=2,abre=3,bracos=.4,reta=.6),**_t('pesado_andar',tronco=4,abre=3),**_t('pesado_trotar',tronco=9,abre=3),**_t('mancar_andar',tronco=9,cabeca=-6,pescoco=24,ombro=1),**_t('mancar_correr',tronco=14,cabeca=-6,pescoco=27,ombro=1),
 **_t('equilibrar_parado equilibrar_andar',tronco=7,cabeca=-14,pescoco=24,ombro=0),**_t('equilibrar_correr',tronco=16,cabeca=-10,pescoco=28,ombro=0),**_t('velho_andar velho_parado',tronco=24,cabeca=-10,pescoco=48,ombro=0),**_t('bebado_andar bebado_parado',tronco=7,cabeca=-10,pescoco=28,ombro=0,osc=1),
 **_t('conversar segurar_tocha segurar_lampiao escudo_parado',tronco=1.5,reta=1),**_t('bracos_cruzados',tronco=0,reta=1,ombro=0,bracos=1),**_t('sentado sentado_conversar',tronco=7,cabeca=-2),**_t('carregar_andar',tronco=-3,cabeca=0,pescoco=16,ombro=0,bracos=1),
 **_t('algemado_parado',tronco=7,cabeca=-8,pescoco=25,ombro=0,bracos=1),**_t('cavalgar_galope',tronco=24,cabeca=-2,pescoco=33,ombro=0,bracos=0)}
def bracos_de(m,b):  # braços de uma caminhada para a frente, com o tempo invertido, casados pela posição das pernas
    n=len(m['q']);b=recorte(b,0,None);k=len(b['q']);b=reamostrar(dict(q=np.concatenate([b['q'],b['q'][:1]]),p=np.concatenate([b['p'],b['p'][:1]]),dt=b['dt']),np.linspace(k,0,n,endpoint=False));z=lambda x:(lambda P:P[:,FL,2]-P[:,FR,2])(fk(x['q'],x['p'])[1])
    a,c=z(m),z(b);a=a-a.mean();c=c-c.mean();d=max(range(n),key=lambda i:(a*np.roll(c,i)).sum())
    for s in 'lr':
        for o in('clavicle','upperarm','lowerarm','hand'):i=IX[o+'_'+s];r=np.zeros(3);x=np.roll(b['q'][:,i],d,0);x=conti(x);md=qn(x.mean(0));m['q'][:,i]=conti(qm(np.broadcast_to(md,x.shape),qexp(qlog(qm(qi(np.broadcast_to(md,x.shape)),x))*.7)))
    return m
def mpost(n,m):print('   %-20s tronco %5.1f pescoco %5.1f cabeca %5.1f'%((n,)+tuple(x.mean() for x in medpost(m))))
# ---------------- locomoção
PARADO=parado(st('Neutral','ID'),9);P('parado',PARADO,30)
P('andar_lento',ciclo(st('Neutral','FW'),.75,.98));P('andar',ciclo(cmu('35_01'),1.1,1.5));P('andar_rapido',ciclo(cmu('91_17'),1.6,2.));P('trotar',corrida(ciclo(cmu('02_03'),2.3,3.2)));P('correr',corrida(ciclo(cmu('127_06'),3.5,5)));P('disparar',corrida(lugar(ual('Sprint_Loop')),6.6))
ANDAR=postura(ciclo(cmu('35_01'),1.1,1.5),**POST['andar']);dobrar(ANDAR);P('andar_tras',bracos_de(ciclo(st('Neutral','BW'),.5,.95,np.pi),ANDAR));P('trotar_tras',bracos_de(corrida(ciclo(st('Neutral','BR'),.9,1.9,np.pi)),ANDAR));P('andar_esq',lado('Neutral','SW',.4,.9,np.pi/2));P('andar_dir',lado('Neutral','SW',.4,.9,-np.pi/2));P('trotar_esq',lado('Neutral','SR',.9,2.2,np.pi/2));P('trotar_dir',lado('Neutral','SR',.9,2.2,-np.pi/2))
G_='ShieldedLeft'
P('guarda_andar',baixar(ciclo(st(G_,'FW'),.7,1.2),.05));P('guarda_trotar',baixar(corrida(ciclo(st(G_,'FR'),1.1,2)),.05));P('guarda_tras',baixar(ciclo(st(G_,'BW'),.45,.9,np.pi),.05));P('guarda_trotar_tras',baixar(corrida(ciclo(st(G_,'BR'),.9,1.8,np.pi)),.05))
for d,a in(('esq',np.pi/2),('dir',-np.pi/2)):P('guarda_'+d,baixar(lado(G_,'SW',.4,.9,a),.05));P('guarda_trotar_'+d,baixar(lado(G_,'SR',.85,2,a),.05))
P('agachar_parado',baixar(parado(st('Crouched','ID'),7),.2,22),30);P('agachar_andar',baixar(ciclo(st('Crouched','FW'),.6,1.1),.17,18));P('agachar_correr',baixar(ciclo(st('Crouched','FR'),1.1,2.2),.15,16));P('agachar_tras',baixar(ciclo(st('Crouched','BW'),.4,.8,np.pi),.17,18))
for d,a in(('esq',np.pi/2),('dir',-np.pi/2)):P('agachar_'+d,baixar(lado('Crouched','SW',.35,.9,a),.17,18))
P('pesado_parado',parado(st('Heavyset','ID'),7),30);P('pesado_andar',ciclo(st('Heavyset','FW'),.8,1.3));P('pesado_trotar',corrida(ciclo(st('Heavyset','FR'),1.2,2.4)));P('mancar_andar',ciclo(st('LimpLeft','FW'),.45,.9));P('mancar_correr',ciclo(st('LimpLeft','FR'),1.1,2))
P('equilibrar_parado',parado(st('Balance','ID'),7),30);P('equilibrar_andar',ciclo(st('Balance','FW'),.3,.6));P('equilibrar_correr',ciclo(st('Balance','FR'),1,1.8));P('velho_andar',ciclo(st('Old','FW'),.2,.8));P('velho_parado',parado(st('Old','ID'),7),30);tenta('bebado_andar',lambda:ciclo(st('Drunk','FW'),.4,1.3));P('bebado_parado',parado(st('Drunk','ID'),7),30)
# ---------------- saltos, chão
P('saltar_obstaculo',acao(cmu('127_25',.38,1.3)));P('rolar',acao(cmu('127_23',.28,1.75)));P('passar_por_baixo',acao(cmu('127_29',.3,1.4)))
P('pular',acao(cmu('118_01',3.02,3.45),raiz=True));P('pousar',acao(cmu('118_01',3.42,4.1)));P('pousar_forte',acao(cmu('81_12',1.62,2.75)))
P('deslizar',acao(ual('Slide_Loop'),nivel=False,trava=False),30,);B.c['deslizar']['l']=1
# ---------------- espada
P('morte_frente',acao(ual('Death01')))
P('dano_peito',acao(ual('Hit_Chest')));P('dano_cabeca',acao(ual('Hit_Head')))
for f in sorted(os.listdir(AQUI)):
    if f.startswith('anim_poses_') and f.endswith('.py'):exec(compile(open(AQUI+'/'+f).read(),f,'exec'))
B.gravar(SAI)
