"""Relevo de músculos, veias e tendões do corpo. uso: python -I gente_musculo.py <raiz> <Aksel_Skin_NRM.png>
Fonte: 'mindfront_aksel_skin', de Mindfront, CC0 (pacote skins02 do MakeHuman). RG = normal, B = altura/cavidade (0.5 = plano)."""
import sys,os,numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter as gf
R,F=sys.argv[1:3]; a=np.asarray(Image.open(F).convert('RGB'),np.float32)/255; n=a[...,:2]*2-1; n-=np.median(n.reshape(-1,2),0)
H,W=n.shape[:2]
# integra a normal (Frankot-Chellappa) para ter altura, daí a cavidade
gx,gy=-n[...,0],n[...,1]; wx=np.fft.fftfreq(W)*2*np.pi; wy=np.fft.fftfreq(H)*2*np.pi; X,Y=np.meshgrid(wx,wy); D=X*X+Y*Y; D[0,0]=1; Z=(-1j*X*np.fft.fft2(gx)-1j*Y*np.fft.fft2(gy))/D; Z[0,0]=0; h=np.real(np.fft.ifft2(Z))
c=(h-gf(h,14)); c2=(h-gf(h,4)); c=c/np.percentile(np.abs(c),99.3)*.8+c2/np.percentile(np.abs(c2),99.5)*.35
o=np.stack([n[...,0]*.5+.5,n[...,1]*.5+.5,np.clip(c*.5+.5,0,1)],-1); p=R+'/assets/corpo/pele/normal_musculo.webp'; Image.fromarray((np.clip(o,0,1)*255+.5).astype(np.uint8)).save(p,quality=84,method=6); print(os.path.getsize(p)//1024,'kb')
