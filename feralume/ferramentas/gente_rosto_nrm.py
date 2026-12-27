"""Relevo do rosto: RG = normal, B = cavidade (0.5 = plano). Rodar depois de gente_pele.py, que gera a base por luminância.
uso: python -I gente_rosto_nrm.py <raiz> <Aksel_Skin_NRM.png> <skin_male_african_middleage_NRM.png> <previa.png>
Fontes: 'mindfront_aksel_skin' e 'mindfront_skin_male_african_middleage', de Mindfront, CC0 (skins02 do MakeHuman).
O lado ferido do Aksel é trocado pelo espelho do lado são."""
import sys,os,numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter as gf
R,A,M,PV=sys.argv[1:5]; O=R+'/assets/corpo/pele/'; W,H=1024,2048
def ler(f):
    im=Image.open(f).convert('RGB'); w,h=im.size; return np.asarray(im.transform((W,H),Image.EXTENT,(.636*w,(1-.143-.681)*h,.998*w,(1-.143)*h),Image.BICUBIC),np.float32)/255*2-1
def rot(n): # rotacional da normal com verde para cima / para baixo: o certo é o menor
    gx,gy=-n[...,0],n[...,1]; c=lambda s:np.abs(np.gradient(gx,axis=0)-s*np.gradient(gy,axis=1))[600:1400,400:850].mean(); return c(1),c(-1)
def altura(n): # integra (Frankot-Chellappa); linhas descem
    gx,gy=-n[...,0],n[...,1]; X,Y=np.meshgrid(np.fft.fftfreq(W)*2*np.pi,np.fft.fftfreq(H)*2*np.pi); D=X*X+Y*Y; D[0,0]=1; Z=(-1j*X*np.fft.fft2(gx)-1j*Y*np.fft.fft2(gy))/D; Z[0,0]=0; return np.real(np.fft.ifft2(Z))
a=ler(A)[...,:2]; m=ler(M)[...,:2]
for nome,x in(('aksel',a),('meia',m)):
    r=rot(x); print(nome,'verde p/ cima %.5f, p/ baixo %.5f'%r)
    if r[1]<r[0]: x[...,1]*=-1
for x in(a,m): x-=np.median(x.reshape(-1,2),0)
# metade sã: a ferida fica em um dos lados (linhas); mede e espelha
q=[np.abs(a[s,380:760]).mean() for s in(slice(700,1000),slice(1048,1348))]; print('agito por lado',q); e=a[::-1].copy(); e[...,1]*=-1
k=1/(1+np.exp((np.arange(H)-1023.5)/14.)); k=k if q[0]<q[1] else 1-k; a=a*k[:,None,None]+e*(1-k[:,None,None])
ok=np.asarray(Image.fromarray(np.load(os.environ['POSOK'])).resize((W,H)),np.float32); ok=gf(ok,6)
pm=np.load(os.environ['POSOK'].replace('posok','posmap')); up=lambda x:np.asarray(Image.fromarray(x.astype(np.float32)).resize((W,H),Image.BICUBIC))
X,Y,Z=(up(pm[...,i])*1000 for i in range(3)); EY,EZ=750.6,121.
# perto dos olhos e da boca a malha já tem a forma: menos relevo pintado
olho=np.exp(-(((np.abs(X)-31)/19)**2+((Y-EY)/9)**2)**2); boca=np.exp(-((X/27)**2+((Y-684)/6)**2)**2); peso=(1-.8*olho)*(1-.45*boca)*np.clip(ok*2-1,0,1)
def lum(n): return (np.asarray(Image.open(O+n).convert('RGB'),np.float32)/255*2-1)[...,:2]
if not os.path.exists(os.environ['BASES']): os.makedirs(os.environ['BASES'])
for n in('normal_jovem','normal_velho'):
    b=f"{os.environ['BASES']}/{n}.webp"
    if not os.path.exists(b): open(b,'wb').write(open(O+n+'.webp','rb').read())
def base(n): return (np.asarray(Image.open(f"{os.environ['BASES']}/{n}.webp").convert('RGB'),np.float32)/255*2-1)[...,:2]
ESC=[]
def sai(n,arq,q): # cavidade com escala fixa, para a do jovem ficar leve
    n=n*peso[...,None]; n=np.clip(n,-.85,.85); h=altura(n); ES=ESC or [np.percentile(np.abs((h-gf(h,3))[ok>.9]),98),np.percentile(np.abs((h-gf(h,14))[ok>.9]),98.5)]; ESC[:]=ES; c=(h-gf(h,3))/ES[0]*.42+(h-gf(h,14))/ES[1]*.5
    o=np.stack([n[...,0]*.5+.5,n[...,1]*.5+.5,np.clip(c*.5+.5,0,1)],-1); Image.fromarray((np.clip(o,0,1)*255+.5).astype(np.uint8)).save(O+arq,quality=q,method=6); print(arq,os.path.getsize(O+arq)//1024,'kb'); return o
af=a-np.stack([gf(a[...,i],26) for i in(0,1)],-1); mf=m-np.stack([gf(m[...,i],26) for i in(0,1)],-1)
print('força',np.abs(af[700:1348,400:800]).mean(),np.abs(mf[700:1348,400:800]).mean(),np.abs(base('normal_jovem')[700:1348,400:800]).mean(),np.abs(base('normal_velho')[700:1348,400:800]).mean())
fino=lambda n,r:n-np.stack([gf(n[...,i],r) for i in(0,1)],-1)
v=sai(base('normal_velho')*.62+af*1.25+mf*.6,'normal_velho.webp',84)
j=sai(fino(af,3.2)*.95+af*.16+mf*1.15+fino(base('normal_jovem'),3)*.25,'normal_jovem.webp',86)
P=[np.rot90(x[520:1530,330:980],1) for x in(j,v,np.repeat(j[...,2:],3,-1),np.repeat(v[...,2:],3,-1))]; P=np.concatenate([np.concatenate(P[:2],1),np.concatenate(P[2:],1)],0); Image.fromarray((np.clip(P,0,1)*255).astype(np.uint8)).save(PV)
