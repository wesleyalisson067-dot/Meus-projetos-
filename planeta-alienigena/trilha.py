# Trilha original sintetizada em código, sincronizada com o roteiro. python trilha.py SAIDA.wav
import numpy as np, sys
from scipy.signal import butter, sosfilt, fftconvolve
from scipy.io import wavfile
from common import DUR as D_, ORDEM
SR=48000; FD=.5; DUR=[D_[i] for i in range(1,len(D_)+1)]; ST=[0.]*len(DUR); t_=0.
for s in ORDEM: ST[s-1]=t_; t_+=D_[s]-FD
END=t_+FD; N=int((END+.0)*SR); T=np.arange(N)/SR; R=np.random.default_rng(3)
dry=np.zeros((N,2)); wet=np.zeros((N,2))
hz=lambda m:440*2**((m-69)/12)
def filt(x,f,kind='low',o=2): return sosfilt(butter(o,np.array(f)/(SR/2),kind,output='sos'),x,axis=0)
def pink(n): 
    X=np.fft.rfft(R.normal(size=n)); f=np.maximum(np.arange(len(X)),20); y=np.fft.irfft(X/np.sqrt(f),n); return y/np.abs(y).max()
def add(x,t,g=1.,pan=0.,rev=.4,ref=1.):
    i=int(t*SR); 
    if i<0: x=x[-i:]; i=0
    n=min(len(x),N-i); 
    if n<=0: return
    x=x[:n]; x=x if x.ndim==2 else np.c_[x*np.cos((pan+1)*np.pi/4),x*np.sin((pan+1)*np.pi/4)]*1.41
    dry[i:i+n]+=x*g; wet[i:i+n]+=x*g*rev
def env(n,a,r): 
    t=np.arange(n)/SR; L=n/SR; e=np.clip(t/a,0,1); e=e*e*(3-2*e); q=np.clip((L-t)/r,0,1); return e*q*q*(3-2*q)
def strings(notes,L,a=1.2,r=1.5,bright=1.,swell=None): # naipe: serra aditiva desafinada, vibrato
    n=int(L*SR); t=np.arange(n)/SR; o=np.zeros((n,2)); br=np.ones(n) if swell is None else np.interp(t/L,*zip(*swell))
    for m in notes:
        for v in range(5):
            f=hz(m)*2**(R.normal()*6/1200); ph=2*np.pi*np.cumsum(f*(1+.0022*np.sin(2*np.pi*(4.6+.8*R.random())*t+R.random()*6)*np.clip(t/1.5,0,1)))/SR+R.random()*6; s=np.zeros(n)
            for h in range(1,17):
                if f*h>9000: break
                s+=np.sin(ph*h+h)*h**-1.05*np.exp(-h*f/(1500*bright)*(1.6-br*.9))
            p=R.uniform(-.8,.8); o+=s[:,None]*[np.cos((p+1)*np.pi/4),np.sin((p+1)*np.pi/4)]*.05
    return o*env(n,a,r)[:,None]*br[:,None]
def choir(notes,L,a=1.5,r=2.): # vogal "u/a" por formantes
    n=int(L*SR); t=np.arange(n)/SR; o=np.zeros((n,2)); mo=.5-.5*np.cos(2*np.pi*t/L)
    for m in notes:
        for v in range(6):
            f=hz(m)*2**(R.normal()*8/1200); ph=2*np.pi*np.cumsum(f*(1+.004*np.sin(2*np.pi*(5+.7*R.random())*t+R.random()*6)))/SR+R.random()*6; s=np.zeros(n)
            for h in range(1,26):
                q=f*h
                if q>5000: break
                a1=np.exp(-((q-420)/160)**2)+.35*np.exp(-((q-900)/200)**2); a2=np.exp(-((q-750)/190)**2)+.6*np.exp(-((q-1150)/220)**2)+.18*np.exp(-((q-2800)/400)**2)
                s+=np.sin(ph*h+h*1.7)*(a1*(1-mo)+a2*mo+.02/h)
            p=R.uniform(-.9,.9); o+=s[:,None]*[np.cos((p+1)*np.pi/4),np.sin((p+1)*np.pi/4)]*.045
    br=filt(R.normal(size=(n,2)),[600,3500],'band')*.012
    return (o+br*mo[:,None])*env(n,a,r)[:,None]
def bell(m,L=4.,vel=1.): # vidro: parciais inarmônicos
    n=int(L*SR); t=np.arange(n)/SR; f=hz(m); s=sum(a*np.sin(2*np.pi*f*k*t+R.random()*6)*np.exp(-t*d) for k,a,d in((1,1,1.1),(1.003,.6,1.0),(2.756,.45*vel,2.4),(5.404,.25*vel,4.5),(8.93,.12*vel,8),(.5,.18,1.2)))
    return s*np.clip(t/.003,0,1)*np.clip((L-t)/.3,0,1)*.16
def pluck(m,L=2.6,b=.45): # Karst.-Strong vetorizado por harmônicos
    n=int(L*SR); t=np.arange(n)/SR; f=hz(m); s=sum(np.sin(2*np.pi*f*h*t*(1+.00012*h*h))*h**-1.3*abs(np.sin(h*b*np.pi))*np.exp(-t*(1.1+.55*h)) for h in range(1,14) if f*h<9000)
    return s*np.clip(t/.002,0,1)*.22
def drum(L=3.,f0=46,g=1.): 
    n=int(L*SR); t=np.arange(n)/SR; ph=2*np.pi*np.cumsum(f0*(1+1.3*np.exp(-t*28)))/SR; s=np.sin(ph)*np.exp(-t*2.3)+.5*np.sin(ph*1.59)*np.exp(-t*5); return (s+filt(R.normal(size=n),900)*np.exp(-t*34)*.9)*g*.75
def sub(m,L,a,r): n=int(L*SR); t=np.arange(n)/SR; f=hz(m); return (np.sin(2*np.pi*f*t)+.35*np.sin(4*np.pi*f*t+.4)+.12*np.sin(6*np.pi*f*t))*env(n,a,r)*.3
def whoosh(L=2.2,pk=.62,lo=250,hi=3200): # sopro com filtro que sobe e desce
    n=int(L*SR); t=np.arange(n)/SR/L; e=np.where(t<pk,(t/pk)**2.6,((1-t)/(1-pk))**1.7); x=np.c_[pink(n),pink(n)]; a=filt(x,lo); b=filt(x,[lo,hi],'band'); return (a*(1-e)[:,None]*.6+b*e[:,None])*e[:,None]
def riser(L=2.): n=int(L*SR); x=np.c_[R.normal(size=n),R.normal(size=n)]; e=(np.arange(n)/n)**3; return filt(x,[900,7000],'band')*e[:,None]*.12
def amb(s,x,g,a=.8,r=.8,rev=.15): n=int(DUR[s-1]*SR); add(x[:n]*env(n,a,r).reshape((-1,1)) if x.ndim==2 else x[:n]*env(n,a,r),ST[s-1],g,0,rev)
def stereo_noise(s): n=int(DUR[s-1]*SR); return np.c_[pink(n),pink(n)]
def lfo(n,f,p=0): return .5+.5*np.sin(2*np.pi*f*np.arange(n)/SR+p)
# ---- 1 Chegada: grave profundo e sopro
s1=ST[0]; add(sub(26,7.0,2.0,2.2),0,.95,0,.3); add(strings([38,45],7.2,2.6,2.,.45),0,.8,0,.7); add(choir([57,62],5.6,2.6,1.8),.8,.30,0,1.); amb(1,filt(stereo_noise(1),320),.30,2.2,1.)
for t,m in((1.5,86),(2.4,81),(3.3,90)): add(bell(m),t,.20,R.uniform(-.7,.7),1.4)
add(whoosh(3.0,.80),ST[1]+.25-2.4,.9,0,.5)
# ---- 2 Costa: acorde que abre, vento e água
s=ST[1]; add(drum(3.5,40),s+.25,.55,0,.5); add(strings([38,45,50,57,62,66,69,76],7.0,1.1,1.2,1.15,((0,.35),(.45,1),(1,.7))),s-.1,.72,0,.6); add(sub(38,6.8,.4,1.2),s,.55,0,.1)
for i,m in enumerate((62,69,74,76,78,81,86)): add(pluck(m),s+.5+i*.75,.45,(-1)**i*.5,.9)
for t,m in((2.2,74),(3.7,78),(4.8,81)): add(strings([m],1.9,.35,.9,1.5),s+t,.42,.1,.8)
n=int(DUR[1]*SR); w=stereo_noise(2); amb(2,filt(w,[180,900],'band')*(.5+.5*lfo(n,.21))[:,None],.75); amb(2,filt(w,[1200,6500],'band')*(.35+.65*lfo(n,.34,2)**2)[:,None],.55)
# ---- 3 Cratera: tambor na passagem da borda, tensão
s=ST[2]; add(riser(1.8),s+.2-1.6,.8,0,.3); add(whoosh(2.4,.7,150,1600),s-1.1,.9,0,.4)
for t,g in((.25,1.0),(1.75,.5),(2.0,.65),(3.25,.95),(4.75,.5),(5.0,.65),(5.5,.35),(5.75,.5)): add(drum(3.2,44),s+t,g*.95,0,.45)
add(strings([35,42,47,54,59,62,66],7.0,.5,1.2,1.1,((0,.75),(.5,.6),(1,1))),s,.70,0,.6); add(sub(35,6.8,.15,1.2),s+.2,.75,0,.1)
for i,(t,m) in enumerate(((.25,66),(1.75,69),(3.25,73),(4.75,74))): add(strings([m,m-12],2.2,.18,.9,1.9),s+t,.55,-.2,.7)
amb(3,filt(stereo_noise(3),[90,600],'band'),.9); amb(3,choir([47,54],6.5,1,1),.35,rev=.9)
# ---- 4 Selva: insetos, folhas, notas suaves
s=ST[3]; n=int(DUR[3]*SR); t4=np.arange(n)/SR; add(whoosh(1.8,.6,400,5000),s-.9,.45,0,.4)
add(strings([43,50,55,59,62,66],8.0,1.3,1.4,.6),s-.1,.52,0,.7); add(sub(31,7.6,.8,1.3),s,.38,0,.1)
for i,m in enumerate((67,74,78,71,81,79,74,83,78,86,74,81)): add(pluck(m,2.4,.37),s+.45+i*.55+R.normal()*.015,.46,.6*np.sin(i*1.9),1.0)
for f,r_,p,g in((4300,17,-.8,.030),(5200,23,.75,.024),(3600,11,.3,.020),(6700,31,-.3,.012)): add(np.sin(2*np.pi*f*t4+2*np.sin(2*np.pi*r_*t4))*(lfo(n,r_)**3)*(lfo(n,.37+p*.1,p*5)>.35)*env(n,.9,.8),s,g,p,.5)
w=stereo_noise(4); amb(4,filt(w,[1800,8500],'band')*(.25+.75*lfo(n,.42,1)**3)[:,None],.42); amb(4,filt(w,[150,500],'band'),.4)
for t in np.sort(R.uniform(.6,6.8,9)): # pios e estalos de madeira
    L=int(.16*SR); q=np.arange(L)/SR; add(np.sin(2*np.pi*np.cumsum(R.uniform(1500,2900)*(1+.5*q/.16*R.choice((-1,1))))/SR)*env(L,.02,.1),s+t,.055,R.uniform(-1,1),2.); add(filt(R.normal(size=1200),[500,1600],'band')*np.exp(-np.arange(1200)/160),s+t+.3,.22,R.uniform(-1,1),1.4)
# ---- 5 Rio dos cristais: sinos de vidro
s=ST[4]; add(whoosh(2.,.6,900,7000),s-1.0,.35,0,.6); add(strings([42,49,54,57,61,64],7.0,1.2,1.3,.55),s-.1,.55,0,.8); add(sub(30,6.8,.8,1.2),s,.42,0,.1)
for i,(t,m) in enumerate(((.3,85),(.8,88),(1.3,92),(1.55,97),(2.3,83),(2.8,88),(3.3,90),(3.55,95),(4.3,81),(4.8,85),(5.3,92),(5.55,100))): add(bell(m-12*(i%4==0),4.5,.8),s+t,.62,.7*np.cos(i*2.3),1.1)
n=int(DUR[4]*SR); w=stereo_noise(5); amb(5,filt(w,[500,2600],'band')*(.6+.4*lfo(n,.8))[:,None],.30)
for t in R.uniform(.2,6,26): L=int(.09*SR); q=np.arange(L)/SR; f=R.uniform(500,1300); add(np.sin(2*np.pi*(f*q+f*3*q*q))*np.exp(-q*45),s+t,.05,R.uniform(-.8,.8),.8)
# ---- 6 Noite viva: pulsos e coro
s=ST[5]; add(whoosh(2.4,.6,200,2400),s-1.2,.5,0,.7); add(choir([55,59,62,66,71],7.6,1.4,1.4),s-.2,.62,0,1.); add(strings([31,43,50],7.6,1.4,1.3,.4),s-.2,.6,0,.6)
for i in range(13): m=(43,50,55,50)[i%4]; L=int(.7*SR); q=np.arange(L)/SR; add((np.sin(2*np.pi*hz(m)*q)+.4*np.sin(4*np.pi*hz(m)*q)*np.exp(-q*6))*np.exp(-q*5)*np.clip(q/.012,0,1),s+.25+i*.5,.26,.35*(-1)**i,.6)
for i,(t,m) in enumerate(((.6,90),(1.6,86),(2.35,95),(3.1,93),(4.1,98),(4.85,90),(5.6,102))): add(bell(m,3.5,.4),s+t,.30,.8*np.sin(i*2),1.8)
n=int(DUR[5]*SR); t6=np.arange(n)/SR; amb(6,filt(stereo_noise(6),[120,420],'band'),.45); add(np.sin(2*np.pi*3100*t6)*(lfo(n,14)**4)*(lfo(n,.5)>.5)*env(n,1,1),s,.016,.6,1.)
add(riser(2.6),ST[6]+.25-2.6,.95,0,.5); [add(drum(1.2,50,.5+.12*i),ST[6]+.25-1.25+.25*i,.35+.07*i,0,.4) for i in range(5)]
# ---- 7 Ilhas flutuantes: clímax e eco final
s=ST[6]+.25; L=END-s; add(drum(4.5,38),s,1.15,0,.6); add(filt(np.c_[R.normal(size=4*SR),R.normal(size=4*SR)],[2500,11000],'band')*np.exp(-np.arange(4*SR)/SR*1.5)[:,None],s,.075,0,.6)
add(strings([38,45,50,54,57,62,66,69,74],3.3,.12,.9,1.7),s,.80,0,.6); add(strings([43,50,55,59,62,67,71,74,78],2.2,.25,.8,1.7),s+2.75,.78,0,.6); add(strings([38,45,50,57,62,66,69,74,81],L-4.5+.3,.25,1.9,1.5,((0,1),(.4,.75),(1,.4))),s+4.45,.86,0,.8)
add(choir([62,66,69,74],3.4,.3,.9),s,.55,0,.9); add(choir([62,67,71,74],2.3,.3,.8),s+2.75,.55,0,.9); add(choir([62,66,69,74,81],L-4.4,.3,2.),s+4.4,.55,0,1.1)
for t,m in((0,38),(2.75,31),(4.45,26)): add(sub(m,2.95,.08,.6),s+t,.75,0,.1)
for t,m,d in((0,78,1.2),(1.1,81,1.0),(1.95,83,.95),(2.75,86,1.5),(4.1,85,.6),(4.5,86,2.4)): add(strings([m,m-12],d+.5,.12,.6,2.4),s+t,.62,.1,.8)
for t,g in((1.1,.5),(1.4,.6),(2.75,.95),(4.0,.5),(4.25,.65),(4.5,1.1)): add(drum(3.4,42),s+t,g*.9,0,.5)
n=int(DUR[6]*SR); amb(7,filt(stereo_noise(7),[150,900],'band')*(.5+.5*lfo(n,.25))[:,None],.6,.5,1.5)
for i,m in enumerate((86,93,98)): add(bell(m,3),s+5.2+i*.4,.35,(-.5,.5,0)[i],1.8)
# ---- 8 Costa: ondas, vento, cordas largas
s=ST[7]; n=int(DUR[7]*SR); w=stereo_noise(8); add(whoosh(2.2,.45,90,1800),s-.7,.9,0,.6); amb(8,filt(w,[60,500],'band')*(.55+.45*lfo(n,.23))[:,None],.9,.4,.7,.3); amb(8,filt(w,[700,7000],'band')*(.12+.88*lfo(n,.23,-.9)**3)[:,None],.75,.4,.7,.3)
add(strings([43,50,57,62,66,71],7.0,.9,1.2,.42),s-.1,.66,0,.9); add(choir([62,66,71,74],6.6,1.6,1.4),s+.2,.34,0,1.2); add(sub(31,6.6,.5,1.2),s,.5,0,.1)
for i,m in enumerate((74,78,81,86,83,78,81,90)): x=pluck(m,2.8,.5); add(filt(np.c_[x,x],4200),s+.6+i*.7,.55,.6*np.cos(i*1.7),1.6)
# ---- 9 Vale de lava: percussão, metais graves, crepitar
s=ST[8]; n=int(DUR[8]*SR); w=stereo_noise(9); add(riser(1.6),s+.2-1.5,.7,0,.3); amb(9,filt(w,140)*(.6+.4*lfo(n,.7))[:,None],2.0,.4,.7,.2); amb(9,filt(w,[300,1800],'band')*(lfo(n,1.1,1)**2)[:,None],.35)
for t,g in((.2,1.15),(1.2,.45),(1.45,.6),(1.7,.8),(2.7,.5),(3.2,1.1),(4.2,.5),(4.45,.65),(4.7,.85),(5.2,.5),(5.45,.6),(5.7,.8)): add(drum(3.,41),s+t,g*.95,.15*np.sin(t*9),.45)
add(strings([28,40,47,52,55,59],3.4,.15,.8,1.5,((0,1),(.4,.65),(1,.9))),s+.2,.80,0,.5); add(strings([36,43,48,55,60,64],3.6,.15,.9,1.8,((0,.9),(.5,.7),(1,1))),s+3.2,.84,0,.6); add(sub(28,3.2,.05,.6),s+.2,.8,0,.1); add(sub(36,3.4,.05,.9),s+3.2,.6,0,.1)
for t,m,d in((.2,64,1.4),(1.7,67,1.3),(3.2,72,1.4),(4.7,71,1.6)): add(strings([m,m-12,m-24],d+.4,.09,.6,2.3),s+t,.55,.2,.7)
for t in R.uniform(0,6.3,90): L=int(R.uniform(.004,.02)*SR); add(filt(R.normal(size=L+200),[900,6500],'band')*np.exp(-np.arange(L+200)/(L*.4)),s+t,R.uniform(.03,.16),R.uniform(-1,1),.5)
# dragão: batidas de asa e rugido grave
for t,g in((.45,1.),(2.5,.75),(4.3,.7)): add(whoosh(1.1,.42,60,700),s+t-.45,1.5*g,-.4+.2*t,.35); add(drum(1.6,34),s+t,.55*g,-.2,.3)
L=int(2.3*SR); q=np.arange(L)/SR; f=72*(1+.35*np.sin(np.pi*q/2.3))*(1+.05*filt(R.normal(size=L),18)/.02*.02); ph=2*np.pi*np.cumsum(f)/SR; x=sum(np.sin(ph*k+k)/k**.8 for k in range(1,16))*(.6+.4*np.sin(2*np.pi*27*q+2*np.sin(9*q)))
x=np.tanh(1.6*x+1.2*filt(R.normal(size=L),[120,1800],'band'))*np.sin(np.pi*np.clip(q/2.3,0,1))**.7; add(filt(np.c_[x,x],[55,2200],'band'),s+1.25,.42,-.2,1.3)
# ---- 10 Campo de flores: luminoso, cordas em arco e passarinhos
s=ST[9]; n=int(DUR[9]*SR); add(whoosh(2.,.6,500,5000),s-1.,.45,0,.5); add(strings([45,52,57,61,64,69,73],3.6,.7,.9,1.2),s-.1,.66,0,.7); add(strings([38,50,57,62,66,69,74,78],4.0,.5,1.2,1.4),s+3.0,.72,0,.7); add(sub(33,3.2,.3,.6),s,.45,0,.1); add(sub(38,3.6,.2,1.),s+3.1,.5,0,.1)
for i,m in enumerate((69,73,76,81,80,76,85,83,81,78,74,78,81,86,85,81,90)): add(pluck(m,2.2,.42),s+.3+i*.36,.46,.6*np.sin(i*1.3),.9)
for t,m,d in((.3,76,1.3),(1.5,81,1.4),(3.1,78,1.),(4.0,81,.8),(4.7,86,1.7)): add(strings([m],d+.4,.18,.6,1.9),s+t,.55,-.15,.9)
amb(10,filt(stereo_noise(10),[900,6000],'band')*(.3+.7*lfo(n,.4)**2)[:,None],.30)
for t in np.sort(R.uniform(.3,5.8,8)):
    p_=R.uniform(-.9,.9); f0=R.uniform(2200,3600)
    for j in range(R.integers(2,5)): L=int(.085*SR); q=np.arange(L)/SR; add(np.sin(2*np.pi*np.cumsum(f0*(1+.35*np.sin(q*37+j)))/SR)*env(L,.015,.05),s+t+j*.11,.050,p_,1.6)
# dragões: asas quando passam perto da câmera e rugidos ao longe
def rugido(t0,g,pan,d=2.0,f0=80,lp=1500):
    L=int(d*SR); q=np.arange(L)/SR; f=f0*(1+.35*np.sin(np.pi*q/d)); ph=2*np.pi*np.cumsum(f)/SR; x=sum(np.sin(ph*k+k)/k**.8 for k in range(1,16))*(.6+.4*np.sin(2*np.pi*25*q+2*np.sin(9*q)))
    x=np.tanh(1.5*x+1.2*filt(R.normal(size=L),[120,1800],'band'))*np.sin(np.pi*np.clip(q/d,0,1))**.7; add(filt(np.c_[x,x],[60,lp],'band'),t0,g,pan,1.9)
for c,ts in {2:((.25,1.1,.7),(1.4,.8,.3),(2.5,.45,0)),3:((.5,.8,-.6),(1.8,.6,-.2),(3.2,.35,.1)),4:((1.1,1.1,.3),(2.3,.8,.1),(3.4,.4,0)),5:((.6,.8,-.6),(1.9,.6,-.2),(3.3,.35,.1)),6:((.7,.7,.6),(2.,.6,.3),(3.3,.5,-.1)),7:((.8,.9,-.7),(2.1,.65,-.3),(3.4,.4,.1)),8:((3.4,.4,.1),(4.5,.7,.2),(5.5,1.2,.7)),10:((3.4,.4,0),(4.5,.75,-.1),(5.5,1.2,-.7))}.items():
    for t,g,p in ts: add(whoosh(1.1,.42,60,750),ST[c-1]+t-.45,1.3*g,p,.4); add(drum(1.5,35),ST[c-1]+t,.40*g,p*.5,.3)
rugido(ST[1]+3.6,.16,-.4); rugido(ST[2]+3.9,.20,.3,2.3,70); rugido(ST[5]+4.4,.12,.2,2.2,64,900); rugido(ST[6]+5.0,.18,-.4,2.3,72); rugido(ST[7]+2.0,.17,.1,2.1,76)
# reverberação por convolução com ruído decaindo (sala enorme) e masterização
L=int(4.2*SR); t=np.arange(L)/SR; ir=np.stack([filt(R.normal(size=L),5200)*np.exp(-t*1.75)*np.clip(t/.02,0,1) for _ in(0,1)],1); ir=filt(ir,120,'high'); ir/=np.sqrt((ir**2).sum(0))
rv=np.stack([fftconvolve(wet[:,c],ir[:,c])[:N] for c in(0,1)],1); x=filt(dry+rv*.55,24,'high'); x=x/np.quantile(np.abs(x),.999)*.95
gr=np.sqrt(filt((x**2).mean(1),6,o=1).clip(1e-9)); x*=(np.minimum(1,(.24/gr)**.35))[:,None]; x=np.tanh(x*1.25)
x*=(np.clip(T/.6,0,1)*np.clip((END-T)/1.3,0,1)**1.3)[:,None]; x*=.89/np.abs(x).max(); wavfile.write(sys.argv[1],SR,(x*32767).astype(np.int16)); print('trilha',END,'s; rms por cena',[round(float(20*np.log10(np.sqrt((x[int(a*SR):int((a+d)*SR)]**2).mean()))),1) for a,d in zip(ST,DUR)])
