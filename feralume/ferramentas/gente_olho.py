"""Junta esclera e íris num só mapa.  uso: python -I gente_olho.py <olho.png do MakeHuman (CC0)> <saida.webp>
Esquerda 256: esclera (cor). Direita 256: íris (R=fibras em cinza, polar já centrada)."""
import sys,numpy as np
from PIL import Image
import cv2
a=np.asarray(Image.open(sys.argv[1]).convert('RGB'),np.float32)/255; n=a.shape[0]; cx,cy=.294*n,.702*n
def crop(r,t): return cv2.resize(cv2.getRectSubPix(a,(int(2*r),int(2*r)),(cx,cy)),(t,t),interpolation=cv2.INTER_AREA if 2*r>t else cv2.INTER_CUBIC)
T=256; e=crop(.262*n,T); yy,xx=np.mgrid[0:T,0:T]; d=np.hypot(xx-T/2+.5,yy-T/2+.5)/(T/2); fr=.118/.262
an=(d>fr*1.12)&(d<fr*1.5); m=np.clip((fr*1.22-d)/(fr*.12),0,1)[...,None]; e=e*(1-m)+e[an].mean(0)*m
ex=e[(d>.8)&(d<.95)].mean(0); m=np.clip((d-.88)/.08,0,1)[...,None]; e=e*(1-m)+ex*m
i=crop(.118*n,T); L=i.max(-1); an=(d>.4)&(d<.85); L=L/L[an].mean()*.5
o=np.concatenate([e,np.repeat(L[...,None],3,-1)],1); Image.fromarray((np.clip(o,0,1)*255).astype(np.uint8)).save(sys.argv[2],quality=90,method=6)
