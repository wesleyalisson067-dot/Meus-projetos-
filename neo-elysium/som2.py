# trilha e ambiencia do filme completo (cidade + ruas). python3 som2.py saida.wav
import sys,numpy as np
from scipy.signal import fftconvolve,butter,sosfilt
from scipy.io import wavfile
SR=48000;D=94.5;N=int(SR*D);t=np.arange(N)/SR;rg=np.random.default_rng(5)
cuts=[0,9.5,20,33.5,40.5,49,57.5,68.5,76,82]
RUA=[(9.5,20),(33.5,40.5),(40.5,49),(57.5,68.5),(76,82)]
bp=lambda x,a,b:sosfilt(butter(2,[a,b],'band',fs=SR,output='sos'),x)
lp=lambda x,f:sosfilt(butter(2,f,'low',fs=SR,output='sos'),x)
env=lambda pts:np.interp(t,*zip(*pts))
hz=lambda m:440*2**((m-69)/12)
mix=np.zeros((N,2));wet=np.zeros((N,2))
def note(m,t0,d,amp,pan=0,att=1.2,rel=1.8,br=6,det=.12):
    i0=int(t0*SR);n=min(int((d+rel)*SR),N-i0)
    if n<=0:return
    x=np.arange(n)/SR;e=np.minimum(1,x/att)*np.clip((d+rel-x)/rel,0,1);e=e*e*(3-2*e);o=np.zeros((n,2))
    for k in range(5):
        f=hz(m+det*(k-2)/2);ph=rg.uniform(0,6.28);s=sum(np.sin(2*np.pi*f*h*x+ph*h)/h**1.7 for h in range(1,br) if f*h<9000);p=np.clip(pan+(k-2)*.3,-1,1);o[:,0]+=s*np.sqrt((1-p)/2);o[:,1]+=s*np.sqrt((1+p)/2)
    wet[i0:i0+n]+=o*(e*amp)[:,None]
B=4.75;prog=[(38,[50,57,62,65]),(34,[50,53,58,65]),(41,[48,57,60,65]),(36,[48,55,64,67])]
lvl=env([(0,.4),(8,.6),(10.5,.42),(19,.45),(20.5,.95),(32.5,.95),(34.5,.42),(48,.5),(49.5,.9),(57,.85),(59,.42),(68,.5),(69,.85),(76,.6),(81,.8),(82.5,1.15),(90,1.1),(94.5,.3)])
for k in range(20):
    root,ch=prog[k%4];t0=k*B;a=float(np.interp(t0+1,t,lvl))
    if t0>92:break
    d=min(B,D-2-t0);note(root,t0,d,.05*a,0,.6,1.5,5);note(root-12,t0,d,.05*a,0,.5,1.5,3)
    for i,m in enumerate(ch):note(m,t0,d,.020*a,(i-1.5)*.4)
    if t0>9:
        for i,m in enumerate(ch[1:]):note(m+12,t0,d,.011*a,(1-i)*.6,1.6)
    if 18<t0<91: # arpejo discreto
        for s in range(8):
            q=t0+s*B/8;i0=int(q*SR);n=min(int(1.4*SR),N-i0)
            if n<=0:continue
            x=np.arange(n)/SR;f=hz(ch[[0,2,1,3,2,1,3,2][s]]+24);v=np.sin(2*np.pi*f*x+1.2*np.exp(-x*7)*np.sin(4*np.pi*f*x))*np.exp(-x*3.4)*np.minimum(1,x/.006)*.016*a;p=.5+.35*np.sin(s*2.1+k);wet[i0:i0+n,0]+=v*(1-p);wet[i0:i0+n,1]+=v*p
for i,m in enumerate([74,72,77,76,74]): # melodia larga no final
    note(m,82+i*2.1,2.0,.02,.1,.5,1.4,6)
for c,a in zip(cuts[1:],(.0,.5,.0,.12,.4,.0,.3,.12,.65)): # impacto grave + subida antes do corte
    if a==0:continue
    i0=int(c*SR);x=np.arange(min(4*SR,N-i0))/SR;v=np.sin(2*np.pi*(34*x+16*(1-np.exp(-x*9))/9*3))*np.exp(-x*1.5)*a;mix[i0:i0+len(x)]+=v[:,None]*.55
    n=int(2.2*SR);r=bp(rg.normal(0,1,n),500,5000)*np.linspace(0,1,n)**3*.05*a;wet[i0-n:i0]+=np.stack([r,np.roll(r,300)],1)
for ch_ in (0,1): # vento e murmurio da cidade
    w=bp(rg.normal(0,1,N),120,700);g=lp(rg.normal(0,1,N),.5);g=g/np.abs(g).max();mix[:,ch_]+=w/w.std()*.018*(.6+.6*g)*env([(0,1.3),(9,1),(10,.35),(19.5,.35),(20.5,1.1),(33,1),(34,.12),(40,.15),(41,.35),(48.6,.35),(49.5,1.2),(57,1.2),(58,.35),(68,.35),(69,1.1),(75.5,1),(77,.45),(82,1.2),(94,1.2)])
    h=lp(rg.normal(0,1,N),170);mix[:,ch_]+=h/h.std()*.022
    wa=bp(rg.normal(0,1,N),900,3500);sw=np.clip(np.sin(2*np.pi*t*.21+ch_),0,1)**2;mix[:,ch_]+=wa/wa.std()*.010*sw*env([(0,1),(8,.8),(9.6,0),(94,0)])
def fly(tc,f0,a,direc,w=.35): # veiculo passando com efeito doppler
    x=t-tc;dist=np.sqrt(x**2+w**2);f=f0*(1-.13*x/dist);ph=2*np.pi*np.cumsum(f)/SR;s=sum(np.sin(ph*h+h)/h for h in (1,2,3,5));s+=bp(rg.normal(0,1,N),300,2600)*2.2;v=s*a*(w/dist)**1.7;p=np.clip(.5+direc*x/(2*w)*.35,.05,.95);mix[:,0]+=v*(1-p);mix[:,1]+=v*p
for tc,f0,a,d in ((4.2,130,.012,1),(11.2,95,.022,1),(13.8,105,.02,-1),(17,98,.022,1),(22,170,.03,-1),(24.3,210,.024,1),(26.8,150,.03,1),(29,190,.028,-1),(31.5,230,.024,1),(44.6,92,.030,1),(47.4,100,.034,1),(42,110,.014,-1),(53,140,.012,1),(60,100,.016,1),(63.5,96,.018,-1),(66.5,104,.016,1),(72,120,.01,-1),(77.5,150,.018,1),(79.6,165,.018,-1),(87,135,.012,1)):fly(tc,f0,a,d)
def put(x,t0,a,p=.5):
    i0=int(t0*SR);n=min(len(x),N-i0)
    if n>0 and i0>=0:mix[i0:i0+n,0]+=x[:n]*a*(1-p)*1.4;mix[i0:i0+n,1]+=x[:n]*a*p*1.4
def step_(hard=1.): # passo na pedra: batida surda + raspada
    n=int(.22*SR);x=np.arange(n)/SR;v=np.sin(2*np.pi*(95+60*np.exp(-x*60))*x)*np.exp(-x*38)*.8+bp(rg.normal(0,1,n),700,3800)*np.exp(-x*55)*.55*hard;return v*np.minimum(1,x/.002)
def metal(): # passo do robo: batida + servo curto
    n=int(.30*SR);x=np.arange(n)/SR;f=620+240*np.sin(np.pi*x/.3);sv=np.sin(2*np.pi*np.cumsum(f)/SR)*np.sin(np.pi*x/.3)**2*.10;v=sv;v[:int(.22*SR)]+=step_(.7)*.7;return v+np.sin(2*np.pi*1850*x)*np.exp(-x*60)*.06
gate=lambda a,b,f=.4:env([(0,0),(a,0),(a+f,1),(b,1),(b+f,0),(D,0)])
for a,b,v in ((9.6,20.2,1.05),(57.6,68.8,1.0),(76.1,82.2,.8)): # quem anda (camera)
    q=a+.1;k=0
    while q<b:put(step_(),q,.075*rg.uniform(.8,1.15),.45+.1*(k%2));q+=.66/v*rg.uniform(.97,1.03);k+=1
for a,b,g0,g1,p0,p1,per in ((9.6,20.2,.05,.035,.3,.4,.50),(15,20.1,.012,.09,.6,.95,.52),(40.6,49,.05,.02,.7,.2,.52),(41,49.2,.02,.045,.1,.3,.5),(64.5,69,.02,.09,.65,.95,.545)): # robos andando
    q=a
    while q<b:u=(q-a)/(b-a);put(metal(),q,g0+(g1-g0)*u,p0+(p1-p0)*u);q+=per
q=9.7
while q<20.1: # patas do cao
    n=int(.05*SR);x=np.arange(n)/SR;put(np.sin(2*np.pi*1100*x)*np.exp(-x*120)+rg.normal(0,1,n)*np.exp(-x*200)*.4,q,.022,.55);q+=.175
t1=t;br=bp(rg.normal(0,1,N),1500,6500);mix+=(br/br.std()*np.abs(np.sin(1.3*(t1-9.5)))**3*.030*env([(0,0),(9.5,.05),(19,1),(20.3,0),(D,0)]))[:,None]*np.array([1.3,.7]) # vassoura
sq=bp(rg.normal(0,1,N),2200,5200);mix+=(sq/sq.std()*np.abs(np.sin(.75*(t1-57.5)))**4*.010*gate(63,68.5))[:,None]*np.array([.6,1.3]) # rodo
for a,b,g in ((33.4,40.6,.030),(9.5,20,.006),(57.5,68.5,.012)): # murmurio de ambiente
    z=np.zeros(N)
    for k in range(7):
        c0=rg.uniform(260,900);y=bp(rg.normal(0,1,N),c0*.85,c0*1.15);m=np.clip(lp(rg.normal(0,1,N),4),0,None);z+=y/y.std()*m/m.std()
    mix+=(z/z.std()*g*gate(a,b))[:,None]
for q in (34.2,35.1,36.3,37.0,38.4,39.2,39.9): # xicaras
    n=int(.5*SR);x=np.arange(n)/SR;f=rg.uniform(2300,3600);put(sum(np.sin(2*np.pi*f*h*x)*np.exp(-x*(16+9*h))/h for h in (1,1.52,2.3)),q,rg.uniform(.010,.022),rg.uniform(.3,.7))
n=int(3*SR);x=np.arange(n)/SR;put(bp(rg.normal(0,1,n),2500,9000)*np.minimum(1,x/.3)*np.clip((3-x)/1,0,1),35.3,.03,.35) # vapor da maquina
for q in (41.5,43.6,45.7,47.8): # sinal do robo de transito
    n=int(.45*SR);x=np.arange(n)/SR;put((np.sin(2*np.pi*880*x)+.4*np.sin(2*np.pi*1320*x))*np.sin(np.pi*x/.45)**.5,q,.018,.55)
on=env([(19.9,0),(20.4,1),(32.9,1),(33.6,0)]);ph=2*np.pi*np.cumsum(88+3*np.sin(2*np.pi*.3*t))/SR;hum=(np.sin(ph)+.5*np.sin(2*ph)+.25*np.sin(3.01*ph))*.012*on;mix+=hum[:,None] # motor do carro guia
L=int(3.6*SR);ir=rg.normal(0,1,(L,2))*np.exp(-np.arange(L)/SR*1.9)[:,None];ir=np.stack([lp(ir[:,c],5200) for c in (0,1)],1);ir/=np.sqrt((ir**2).sum(0))
rv=np.stack([fftconvolve(wet[:,c]+.4*mix[:,c],ir[:,c])[:N] for c in (0,1)],1)
o=mix+wet+rv*.55;o*=env([(0,0),(1.2,1),(91.6,1),(94,0)])[:,None];o=np.tanh(o/np.abs(o).max()*1.5)*.8
wavfile.write(sys.argv[1],SR,(o*32767).astype(np.int16));print('ok',np.sqrt((o**2).mean()))
