import sys,re; D='/tmp/claude-0/s/365565264877/scratchpad/luta/'; sys.path.insert(0,D)
from filme import S as PL,INI,TOTAL
import numpy as np
src=open('/home/user/Meus-projetos-/planeta-alienigena/trilha.py').read().split('\n')
SR=48000; END=TOTAL; N=int(END*SR); from scipy.signal import butter,sosfilt,fftconvolve; from scipy.io import wavfile
R=np.random.default_rng(3); dry=np.zeros((N,2)); wet=np.zeros((N,2)); hz=lambda m:440*2**((m-69)/12)
exec('\n'.join(src[10:57]))
I={f.__name__:a for (f,d,e),a in zip(PL,INI)}
n_=lambda L:np.arange(int(L*SR))/SR
def kick(): t=n_(.35); return np.sin(2*np.pi*np.cumsum(48+130*np.exp(-t*45))/SR)*np.exp(-t*9)*.9+filt(R.normal(size=len(t)),4000)*np.exp(-t*250)*.3
def snare(): t=n_(.28); return filt(R.normal(size=len(t)),[900,9000],'band')*np.exp(-t*17)*.5+np.sin(2*np.pi*190*t)*np.exp(-t*24)*.45
def hat(): t=n_(.07); return filt(R.normal(size=len(t)),8000,'high')*np.exp(-t*70)*.16
def crash(): t=n_(2.2); return filt(R.normal(size=(len(t),2)),4500,'high')*np.exp(-t*2.2)[:,None]*.2
def guit(m,L,mute=False): # power chord com distorção
    t=n_(L); o=np.zeros((len(t),2))
    for c in (0,1):
        x=sum(((f*2**(R.normal()*5/1200)*t+R.random())%1)*2-1 for f in (hz(m),hz(m+7),hz(m+12))); x=np.tanh(x*2.4); x=filt(filt(x,3600 if not mute else 1500),90,'high'); o[:,c]=x
    e=np.exp(-t*(14 if mute else 1.1))*np.clip(t/.003,0,1)*np.clip((L-t)/.02,0,1); return o*e[:,None]*.20
def lead(m,L):
    t=n_(L); v=1+.006*np.sin(2*np.pi*5.8*t)*np.clip(t*4-.5,0,1); ph=np.cumsum(hz(m)*v)/SR; x=np.tanh(3*((ph%1)*2-1)+1.2*np.sin(2*np.pi*ph)); return filt(x,4200)*np.clip(t/.01,0,1)*np.clip((L-t)/.05,0,1)*.13
def musica(a,b,bpm,raiz,forte=True,mel=True):
    q=60/bpm; prog=[0,-4,3,-2]; M=[[12,15,19,17],[20,19,15,12],[15,19,22,24],[22,19,17,14]]; k=0; t=a
    while t<b-.02:
        s=k%16; c=prog[(k//16)%4]; r=raiz+c
        if s in((0,3,6,10,12) if forte else (0,8)): add(kick(),t,.9,0,.05)
        if s in(4,12): add(snare(),t,.75,0,.25)
        add(hat(),t,.8 if s%2==0 else .5,.3,.1)
        if s in(0,6,12): add(guit(r,min(q*(1.4 if s<12 else .95),b-t)),t,.9,0,.12)
        elif s%2==0: add(guit(r,q/2,True),t,.8,0,.05)
        add(strings([r+24+[0,7,12,7][s%4]],q/3,.005,.06,1.4),t,1.4,-.3,.35)
        if s==0: add(sub(r-12,min(16*q/4,b-t),.02,.1),t,.5,0,0)
        if mel and s%4==0: add(lead(raiz+24+M[(k//16)%4][s//4],min(q*.98,b-t)),t,.9,.15,.5)
        t+=q/4; k+=1
RZ=38
# abertura tensa -> explode na corrida -> pausa no olho -> luta -> queda -> aura -> silencio -> epilogo
add(strings([RZ,RZ+12,RZ+15,RZ+19],I['corrida']+.1,1.,.1,.8,[(0,.3),(1,1)]),0,.9,0,.6); add(sub(RZ,I['corrida'],.6,.1),0,.7)
for i in range(4): add(drum(1.6,50),.2+i*.8,.45+.1*i,0,.5)
add(riser(1.6),I['corrida']-1.6,1.4)
musica(I['corrida'],I['olho'],172,RZ); add(crash(),I['corrida'],1,0,.4)
add(choir([RZ+24,RZ+27],I['soco1']-I['olho']+.27,.05,.05),I['olho'],1.1,0,.6)
musica(I['soco1']+.27,I['volta'],172,RZ); add(strings([RZ,RZ+7,RZ+13,RZ+24],2.6,.1,.2,1),I['volta'],.8,0,.5)
for i in range(5): add(drum(1,55),I['volta']+i*.35,.5,0,.4)
musica(I['quebra']+.63,I['queda']+.2,178,RZ); add(crash(),I['combo'],1,0,.4); add(crash(),I['ceu'],1,0,.4)
add(strings([RZ-2,RZ+10,RZ+13,RZ+17],3.6,.4,.6,.7),I['levanta']-.3,.8,0,.6); add(riser(2.2),I['explode']-2.2,1.9); add(choir([RZ+12,RZ+19,RZ+24],1.5,.3,.1),I['furia'],1,0,.6)
musica(I['explode'],I['corte_final'],178,RZ+2); add(choir([RZ+14,RZ+21,RZ+26,RZ+29],I['corte_final']-I['explode'],.1,.1),I['explode'],1.5,0,.6); add(crash(),I['explode'],1.3,0,.5)
fa=I['cai']+1.; add(strings([RZ+2,RZ+14,RZ+21,RZ+26],TOTAL-fa,1.2,1.2,.8),fa,.9,0,.7); add(choir([RZ+26,RZ+33],TOTAL-fa,1.4,1.2),fa,.6,0,.7)
for i,m in enumerate((26,33,38,36,33,31)): add(pluck(RZ+m,2.),I['fim']+.2+i*.5,.9,0,.7)
# efeitos
def soco(g=1.,L=.5): t=n_(L); x=np.sin(2*np.pi*np.cumsum(42+170*np.exp(-t*30))/SR)*np.exp(-t*7)+filt(R.normal(size=len(t)),[300,5200],'band')*np.exp(-t*30)*1.1; return np.tanh(x*2.2*g)*.8
def metal(L=.9,f=900): t=n_(L); return sum(np.sin(2*np.pi*f*k*t+R.random()*6)*np.exp(-t*d) for k,d in((1,7),(1.51,9),(2.33,8),(3.71,14),(5.13,18),(7.7,25)))*.13+filt(R.normal(size=len(t)),5000,'high')*np.exp(-t*60)*.3
def corte(): t=n_(.3); e=np.exp(-((t-.09)/.05)**2); x=R.normal(size=len(t)); return (filt(x,[2500,9000],'band')*e+filt(x,[600,2200],'band')*np.exp(-((t-.13)/.06)**2))*.6
def booom(L=2.6): t=n_(L); x=np.sin(2*np.pi*np.cumsum(30+70*np.exp(-t*9))/SR)*np.exp(-t*1.7)*1.2; r=np.c_[pink(len(t)),pink(len(t))]; return np.tanh(1.6*(x[:,None]+filt(r,900)*np.exp(-t*2.4)[:,None]*3))*.85
def pedra(L=1.6): 
    o=np.zeros((int(L*SR),2))
    for _ in range(45): i=int(R.beta(1.1,3)*L*SR*.85); t=n_(.09); x=filt(R.normal(size=len(t)),[R.uniform(200,700),R.uniform(1200,3500)],'band')*np.exp(-t*R.uniform(30,80)); j=min(len(x),len(o)-i); p=R.random(); o[i:i+j]+=x[:j,None]*[p,1-p]
    return o*.9
def eletr(L=.5): t=n_(L); x=filt(R.normal(size=len(t)),1800,'high')*(R.random(len(t)//400+1).repeat(400)[:len(t)]>.55); return x*np.exp(-t*6)*.35
fx=dict(vento=lambda t:add(whoosh(2.4,.5,300,1500),t,.5,0,.3),espada=lambda t:(add(corte(),t,.7),add(metal(1.6,1700),t+.1,.6,0,.5)),sting=lambda t:add(drum(2,44),t,.9,0,.6),whoosh=lambda t:add(whoosh(.5,.5,400,5000),t,1.6),brilho=lambda t:add(bell(96,1.6),t,1.3,0,.7),
 corre=lambda t:[add(soco(.5,.15),t+i*.13,.35,0,.05) for i in range(7)],corte=lambda t:add(corte(),t,1.1,R.uniform(-.4,.4),.2),passo=lambda t:add(filt(soco(.5,.2),900),t,.5,0,.15),punho=lambda t:add(filt(soco(.8,.25),1500),t,.6),
 SOCO=lambda t:(add(soco(1.6,.7),t,1.5,0,.25),add(booom(1.6),t,.9,0,.2)),metal=lambda t:add(metal(),t,.8,0,.4),voo=lambda t:add(whoosh(.7,.35,300,4500),t,1.5),MURO=lambda t:(add(booom(),t,1.3,0,.3),add(pedra(),t,1.3,0,.3)),
 escudo=lambda t:add(metal(1.4,520),t,1.1,0,.4),ESCUDO=lambda t:(add(soco(1.6,.7),t,1.4),add(metal(1.8,430),t,1.6,0,.5),add(booom(1.5),t,.8)),vidro=lambda t:[add(metal(.5,R.uniform(900,2600)),t+R.random()*.8,.4,R.uniform(-.8,.8),.4) for _ in range(9)],
 QUEDA=lambda t:(add(booom(3),t,1.6,0,.4),add(pedra(1.4),t+.1,1.2,0,.3)),metal2=lambda t:add(metal(.5,700),t,.4,-.3,.3),carga=lambda t:(add(whoosh(1.3,.95,200,3000),t,1.6),add(eletr(1.),t,.7)),AURA=lambda t:(add(booom(3),t,1.6,0,.5),add(eletr(1.2),t,1.)),raio=lambda t:add(eletr(.6),t,1.2,R.uniform(-.6,.6),.4),
 CORTE=lambda t:(add(corte(),t,2.),add(metal(2.2,2100),t,1.1,0,.8)),silencio=lambda t:add(bell(98,2.),t,.35,0,.8),FINAL=lambda t:(add(booom(3),t,1.8,0,.5),add(soco(1.6,.8),t,1.5),add(pedra(1.),t+.1,.8)),joelho=lambda t:(add(filt(soco(.8,.4),900),t,.9),add(metal(.6,600),t,.5)),tombo=lambda t:(add(filt(soco(1.2,.6),700),t,1.3,0,.3),add(metal(.9,480),t,.9,0,.4)),cravada=lambda t:(add(corte(),t-.12,.8),add(metal(1.8,1300),t,1.,-.4,.6)))
for i in range(3): fx['soco%d'%i]=lambda t,i=i:(add(soco(1.3+.15*i,.45),t,1.25,[-.2,.2,0][i],.15),add(metal(.4,700+200*i),t,.4,0,.2))
mus=(dry.copy(),wet.copy()); dry[:]=0; wet[:]=0
imp=[]
for (f,d,ev),a in zip(PL,INI):
    for t,n in ev:
        fx[n](a+t)
        if n in('SOCO','MURO','ESCUDO','QUEDA','AURA','FINAL') or n[:4]=='soco': imp.append((a+t,.6 if n.isupper() else .3))
duck=np.ones(N); tt=np.arange(N)/SR
for a,g in imp: duck*=1-g*np.exp(-np.clip(tt-a,0,9)*7)*(tt>=a-.01)
t=np.arange(int(1.8*SR))/SR; ir=filt(R.normal(size=(len(t),2)),[180,6500],'band')*np.exp(-t*3.6)[:,None]; ir/=np.sqrt((ir**2).sum(0))
rv=lambda w:np.c_[fftconvolve(w[:,0],ir[:,0])[:N],fftconvolve(w[:,1],ir[:,1])[:N]]
m=mus[0]+rv(mus[1])*.5; f=dry+rv(wet)*.5
rm=lambda x:np.sqrt((x**2).mean())
m*=.13/rm(m); x=m*duck[:,None]+f*.55; x=filt(x,28,'high'); x=np.tanh(x*1.25); x*=.9/np.abs(x).max(); x[-int(.7*SR):]*=np.linspace(1,0,int(.7*SR))[:,None]
print('rms',rm(x),'dur',len(x)/SR,[round(float(rm(x[int(i*SR):int((i+2)*SR)])),3) for i in range(0,int(END)-1,2)])
wavfile.write(D+'som.wav',SR,(x*32767).astype(np.int16))
