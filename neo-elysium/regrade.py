# aproxima as cenas aereas do visual novo das ruas: cor neutra, menos nevoa, nitidez, grao. python3 regrade.py pasta_entrada pasta_saida [filtro]
import sys,glob,os,numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter as gf
os.makedirs(sys.argv[2],exist_ok=True)
for i,f in enumerate(sorted(glob.glob(sys.argv[1]+'/'+(sys.argv[3] if len(sys.argv)>3 else '*')+'.png'))):
    o=sys.argv[2]+'/'+os.path.basename(f)
    if os.path.exists(o):continue
    a=(np.asarray(Image.open(f).convert('RGB'),np.float32)/255)**2.2;h,w=a.shape[:2];B=lambda x,s:np.stack([gf(x[...,k],s*w/1920) for k in range(3)],-1)
    a=np.maximum(a-.22*B(a,60),0)*1.22                       # tira parte do brilho difuso
    l=(a@np.array([.2126,.7152,.0722],np.float32))[...,None];a=np.maximum(l+(a-l)*.80,0)*np.array([.99,1.005,.96],np.float32)
    a=np.clip(a,0,1)**(1/2.2);a=np.clip(a+.45*(a-B(a,1.6)),0,1)
    g=gf(np.random.default_rng(i).normal(0,1,(h,w)),.7*w/1920);a+=(g/g.std()*.012*(1-a.mean(-1)*.6))[...,None]
    t=o+'.tmp';Image.fromarray((np.clip(a,0,1)*255+.5).astype(np.uint8)).save(t,'PNG');os.rename(t,o)
