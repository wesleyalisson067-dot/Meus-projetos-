import cv2,numpy as np
D='/tmp/claude-0/s/365565264877/scratchpad/luta/'
def pinta(a,sat=1.35,gam=.85):
    b=cv2.resize(a,(1080,1920),interpolation=cv2.INTER_AREA)
    # kuwahara: 4 quadrantes
    for r in (5,3):
        f=b.astype(np.float32); g=cv2.cvtColor(b,cv2.COLOR_BGR2GRAY).astype(np.float32); m=cv2.boxFilter(f,-1,(r+1,r+1)); g1=cv2.boxFilter(g,-1,(r+1,r+1)); g2=cv2.boxFilter(g*g,-1,(r+1,r+1))-g1*g1
        best=np.full(g.shape,1e9,np.float32); o=np.zeros_like(f); h=(r+1)//2
        for dx,dy in((-h,-h),(h,-h),(-h,h),(h,h)):
            M=np.float32([[1,0,-dx],[0,1,-dy]]); v=cv2.warpAffine(g2,M,(1080,1920),borderMode=cv2.BORDER_REFLECT); c=cv2.warpAffine(m,M,(1080,1920),borderMode=cv2.BORDER_REFLECT); k=v<best; best=np.where(k,v,best); o[k]=c[k]
        b=o.clip(0,255).astype(np.uint8)
    h=cv2.cvtColor(b,cv2.COLOR_BGR2HSV).astype(np.float32); h[...,1]=(h[...,1]*sat).clip(0,255); h[...,2]=255*(h[...,2]/255)**gam
    return cv2.cvtColor(h.astype(np.uint8),cv2.COLOR_HSV2BGR)
for s,n in ((3,'cratera'),(7,'ilhas'),(9,'vulcao'),(10,'campo')): cv2.imwrite(D+f'bg/{n}.png',pinta(cv2.imread(D+f'kbg/q{s}_0040.png'),*((1.3,.62) if s==9 else (1.4,.8))))
cv2.imwrite(D+'rec/bg.jpg',np.hstack([cv2.resize(cv2.imread(D+f'bg/{n}.png'),(500,889)) for n in('cratera','ilhas','vulcao','campo')]))
