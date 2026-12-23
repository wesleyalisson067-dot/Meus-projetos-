import sys,numpy as np
from PIL import Image,ImageFilter
im=Image.open(sys.argv[1]).convert('RGB');a=np.asarray(im).astype(np.float32)/255
lum=a.max(2,keepdims=True);br=np.clip((a-.55)*1.8,0,1)*(lum>.5)
g=np.zeros_like(a)
for r,w in [(3,.5),(10,.6),(28,.7)]:
    b=Image.fromarray((br*255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(r*im.width/1280));g+=np.asarray(b).astype(np.float32)/255*w
o=1-(1-a)*(1-np.clip(g,0,1)*.9)
h,w_=a.shape[:2];yy,xx=np.mgrid[0:h,0:w_];v=1-.35*(((xx/w_-.5)**2+(yy/h-.5)**2)*2.2);o*=v[...,None]
o=np.clip(o,0,1)**.95
Image.fromarray((o*255).astype(np.uint8)).save(sys.argv[2])
