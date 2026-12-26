"""Gera assets/anim/anim.bin.gz.  uso: python -I anim_gerar.py <pasta com UAL*.npz, style/, cmu/> [saida]
UAL*.npz sai de ferramentas/anim_ual.py (Blender). Trechos, laços e limpeza de cada clipe ficam aqui; poses próprias em anim_poses_*.py."""
import sys,os,csv,warnings;sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)));warnings.filterwarnings('ignore')
from anim_base import *; from anim_poses import fazer,espP,eul,pchip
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
def P(nome,m,hz=60,**e):anatomia(m,nome);B.por(nome,m,hz,**e);print('%-22s %.2fs v=%.2f desl=%s'%(nome,B.c[nome]['d'],m.get('vel',0) or 0,np.round(deslize(m),1) if 'cont' in m else '-'))
def tenta(nome,f,hz=60,**e):
    try:P(nome,f(),hz,**e)
    except Exception as x:print('!!',nome,repr(x)[:120])
# ---------------- locomoção
P('parado',parado(st('Neutral','ID'),9),30)
P('andar_lento',ciclo(st('Neutral','FW'),.75,.98));P('andar',ciclo(cmu('35_01'),1.1,1.5));P('andar_rapido',ciclo(cmu('91_17'),1.6,2.));P('trotar',ciclo(cmu('02_03'),2.3,3.2));P('correr',ciclo(cmu('127_06'),3.5,5));P('disparar',erguer(lugar(ual('Sprint_Loop')),13))
P('andar_tras',ciclo(st('Neutral','BW'),.5,.95,np.pi));P('trotar_tras',ciclo(st('Neutral','BR'),.9,1.9,np.pi));P('andar_esq',lado('Neutral','SW',.4,.9,np.pi/2));P('andar_dir',lado('Neutral','SW',.4,.9,-np.pi/2));P('trotar_esq',lado('Neutral','SR',.9,2.2,np.pi/2));P('trotar_dir',lado('Neutral','SR',.9,2.2,-np.pi/2))
G_='ShieldedLeft'
P('guarda_andar',baixar(ciclo(st(G_,'FW'),.7,1.2),.05));P('guarda_trotar',baixar(ciclo(st(G_,'FR'),1.1,2),.05));P('guarda_tras',baixar(ciclo(st(G_,'BW'),.45,.9,np.pi),.05));P('guarda_trotar_tras',baixar(ciclo(st(G_,'BR'),.9,1.8,np.pi),.05))
for d,a in(('esq',np.pi/2),('dir',-np.pi/2)):P('guarda_'+d,baixar(lado(G_,'SW',.4,.9,a),.05));P('guarda_trotar_'+d,baixar(lado(G_,'SR',.85,2,a),.05))
P('agachar_parado',baixar(parado(st('Crouched','ID'),7),.2,22),30);P('agachar_andar',baixar(ciclo(st('Crouched','FW'),.6,1.1),.17,18));P('agachar_correr',baixar(ciclo(st('Crouched','FR'),1.1,2.2),.15,16));P('agachar_tras',baixar(ciclo(st('Crouched','BW'),.4,.8,np.pi),.17,18))
for d,a in(('esq',np.pi/2),('dir',-np.pi/2)):P('agachar_'+d,baixar(lado('Crouched','SW',.35,.9,a),.17,18))
P('pesado_parado',parado(st('Heavyset','ID'),7),30);P('pesado_andar',ciclo(st('Heavyset','FW'),.8,1.3));P('pesado_trotar',ciclo(st('Heavyset','FR'),1.2,2.4));P('mancar_andar',ciclo(st('LimpLeft','FW'),.45,.9));P('mancar_correr',ciclo(st('LimpLeft','FR'),1.1,2))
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
