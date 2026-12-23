# trilha e ambiencia sintetizadas. python3 som.py saida.wav
import sys,numpy as np
from scipy.signal import fftconvolve,butter,sosfilt
from scipy.io import wavfile
SR=48000;D=51.5;N=int(SR*D);t=np.arange(N)/SR;rg=np.random.default_rng(5)
cuts=[0,9.5,23,31.5,39]          # inicio de cada plano na montagem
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
lvl=env([(0,.35),(8,.55),(9.5,.85),(22,.9),(24,.6),(38,.75),(39.5,1.1),(47,1.1),(51.5,.3)])
for k in range(11):
    root,ch=prog[k%4];t0=k*B;a=float(np.interp(t0+1,t,lvl))
    if t0>49:break
    d=min(B,D-2-t0);note(root,t0,d,.05*a,0,.6,1.5,5);note(root-12,t0,d,.05*a,0,.5,1.5,3)
    for i,m in enumerate(ch):note(m,t0,d,.020*a,(i-1.5)*.4)
    if t0>9:
        for i,m in enumerate(ch[1:]):note(m+12,t0,d,.011*a,(1-i)*.6,1.6)
    if 9<t0<48: # arpejo discreto
        for s in range(8):
            q=t0+s*B/8;i0=int(q*SR);n=min(int(1.4*SR),N-i0)
            if n<=0:continue
            x=np.arange(n)/SR;f=hz(ch[[0,2,1,3,2,1,3,2][s]]+24);v=np.sin(2*np.pi*f*x+1.2*np.exp(-x*7)*np.sin(4*np.pi*f*x))*np.exp(-x*3.4)*np.minimum(1,x/.006)*.016*a;p=.5+.35*np.sin(s*2.1+k);wet[i0:i0+n,0]+=v*(1-p);wet[i0:i0+n,1]+=v*p
for i,m in enumerate([74,72,77,76,74]): # melodia larga no final
    note(m,38.6+i*2.1,2.0,.02,.1,.5,1.4,6)
for c,a in zip(cuts[1:],(.5,.28,.28,.6)): # impacto grave + subida antes do corte
    i0=int(c*SR);x=np.arange(min(4*SR,N-i0))/SR;v=np.sin(2*np.pi*(34*x+16*(1-np.exp(-x*9))/9*3))*np.exp(-x*1.5)*a;mix[i0:i0+len(x)]+=v[:,None]*.55
    n=int(2.2*SR);r=bp(rg.normal(0,1,n),500,5000)*np.linspace(0,1,n)**3*.05*a;wet[i0-n:i0]+=np.stack([r,np.roll(r,300)],1)
for ch_ in (0,1): # vento e murmurio da cidade
    w=bp(rg.normal(0,1,N),120,700);g=lp(rg.normal(0,1,N),.5);g=g/np.abs(g).max();mix[:,ch_]+=w/w.std()*.018*(.6+.6*g)*env([(0,1.3),(9,1),(31,1.2),(51,1.2)])
    h=lp(rg.normal(0,1,N),170);mix[:,ch_]+=h/h.std()*.022
    wa=bp(rg.normal(0,1,N),900,3500);sw=np.clip(np.sin(2*np.pi*t*.21+ch_),0,1)**2;mix[:,ch_]+=wa/wa.std()*.010*sw*env([(0,1),(8,.8),(9.6,0),(51,0)])
def fly(tc,f0,a,direc,w=.35): # veiculo passando com efeito doppler
    x=t-tc;dist=np.sqrt(x**2+w**2);f=f0*(1-.13*x/dist);ph=2*np.pi*np.cumsum(f)/SR;s=sum(np.sin(ph*h+h)/h for h in (1,2,3,5));s+=bp(rg.normal(0,1,N),300,2600)*2.2;v=s*a*(w/dist)**1.7;p=np.clip(.5+direc*x/(2*w)*.35,.05,.95);mix[:,0]+=v*(1-p);mix[:,1]+=v*p
for tc,f0,a,d in ((4.2,130,.012,1),(11.6,170,.03,-1),(13.9,210,.024,1),(16.4,150,.03,1),(18.8,190,.028,-1),(21.2,230,.024,1),(27,140,.012,1),(35,120,.012,-1),(43,135,.012,1)):fly(tc,f0,a,d)
on=env([(9.4,0),(9.9,1),(22.4,1),(23.1,0)]);ph=2*np.pi*np.cumsum(88+3*np.sin(2*np.pi*.3*t))/SR;hum=(np.sin(ph)+.5*np.sin(2*ph)+.25*np.sin(3.01*ph))*.012*on;mix+=hum[:,None] # motor do carro guia
L=int(3.6*SR);ir=rg.normal(0,1,(L,2))*np.exp(-np.arange(L)/SR*1.9)[:,None];ir=np.stack([lp(ir[:,c],5200) for c in (0,1)],1);ir/=np.sqrt((ir**2).sum(0))
rv=np.stack([fftconvolve(wet[:,c]+.4*mix[:,c],ir[:,c])[:N] for c in (0,1)],1)
o=mix+wet+rv*.55;o*=env([(0,0),(1.2,1),(49.2,1),(51.5,0)])[:,None];o=np.tanh(o/np.abs(o).max()*1.5)*.8
wavfile.write(sys.argv[1],SR,(o*32767).astype(np.int16));print('ok',np.sqrt((o**2).mean()))
