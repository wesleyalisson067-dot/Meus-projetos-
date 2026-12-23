# "camera": neblina por altura, halo das luzes, curva de filme, grao. python3 grade.py entrada.exr saida.png [exposicao]
import sys,numpy as np,OpenEXR
from PIL import Image
from scipy.ndimage import gaussian_filter as gf
ch={k:v for p in OpenEXR.File(sys.argv[1],separate_channels=True).parts for k,v in p.channels.items()}
def g(p,ks):
    return np.stack([next(v.pixels for k,v in ch.items() if k.endswith(p+'.'+c)) for c in ks],-1).astype(np.float32)
a=g('Combined','RGB');P=g('Position','XYZ');h,w=a.shape[:2];S=w/1920
bad=~np.isfinite(a).all(-1);P=np.nan_to_num(P,posinf=0,neginf=0)
if bad.any(): # pixel invalido: preenche com a media dos vizinhos validos
    print('PIXEL_RUIM',int(bad.sum()));ok=(~bad).astype(np.float32);a=np.where(bad[...,None],0,np.nan_to_num(a,posinf=0,neginf=0));q=gf(ok,3)+1e-4;a=np.where(bad[...,None],np.stack([gf(a[...,c],3)/q for c in range(3)],-1),a)
cam=np.array([float(v) for v in sys.argv[4].split(',')] if len(sys.argv)>4 else [-60,-830,92],np.float32);d=np.linalg.norm(P-cam,axis=-1);sky=np.abs(P).sum(-1)<1e-6;d[sky]=0
Hf=230.;z0,z1=cam[2]/Hf,np.maximum(P[...,2],0)/Hf;dz=z1-z0;dz=np.where(np.abs(dz)<1e-3,1e-3,dz)
av=np.where(np.abs(z1-z0)<2e-3,np.exp(-z0),(np.exp(-z0)-np.exp(-z1))/dz);tau=.00022*d*av+(d/9500.)**2;T=np.exp(-tau)[...,None]
blur=lambda im,s:np.stack([gf(im[...,c],s*S) for c in range(3)],-1)
clip=np.minimum(a,12.);glow=blur(clip,90)*.75+np.array([.05,.045,.05],np.float32)
o=a*T+glow*(1-T)
o=np.minimum(o,30.);b=np.zeros_like(o)
for s,k in ((1.2,.05),(4,.03),(14,.018),(50,.012),(150,.008)):b+=k*blur(o,s)
o=o*.89+b*1.0
m_=np.percentile(o.reshape(-1,3),[35,60,80],axis=0).mean(0);wb=(m_.mean()/np.maximum(m_,1e-4))**.32;o*=np.clip(wb,.7,1.5)*1.  # balanco de branco parcial, como camera
l_=o@np.array([.2126,.7152,.0722],np.float32);o=np.maximum(l_[...,None]+(o-l_[...,None])*.86,0)
o*=float(sys.argv[3]) if len(sys.argv)>3 else 2.6
o=(o*(2.51*o+.03))/(o*(2.43*o+.59)+.14)         # curva ACES
o=np.clip(o,0,1);o=np.clip(o+.55*(o-np.stack([gf(o[...,k_],1.6*S) for k_ in range(3)],-1)),0,1)  # nitidez de lente
yy,xx=np.mgrid[0:h,0:w];o*=(1-.38*(((xx/w-.5)*1.1)**2+((yy/h-.5)*.9)**2)*2)[...,None]
o=np.clip(o,0,1)**(1/2.2)
gr=np.random.default_rng(int(sys.argv[5]) if len(sys.argv)>5 else 1).normal(0,1,(h,w));gr=gf(gr,.7*S);gr/=gr.std();o+=(gr*.013*(1-o.mean(-1)*.6))[...,None]
Image.fromarray((np.clip(o,0,1)*255+.5).astype(np.uint8)).save(sys.argv[2])
