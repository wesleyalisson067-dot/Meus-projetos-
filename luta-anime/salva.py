import cv2,numpy as np
from scipy import ndimage as nd
for n in ('h1','h2'):
    a=cv2.imread(f'arte/{n}.png',-1); al=a[...,3]; m=nd.binary_opening(al>200)
    lb,k=nd.label(m,np.ones((3,3))); sz=np.bincount(lb.ravel()); big=[i for i in range(1,k+1) if sz[i]>=9000]
    sm=[i for i in range(1,k+1) if 25<=sz[i]<9000]
    d,(iy,ix)=nd.distance_transform_edt(~np.isin(lb,big),return_indices=True); own=lb[iy,ix]
    for i in big:
        s=nd.find_objects((lb==i).astype(int))[0]; p=70 if (n,i) in (('h1',18),('h1',17),('h1',22),('h1',19),('h2',37),('h2',39),('h2',17),('h2',19)) else 3
        y0,y1,x0,x1=max(s[0].start-p,0),s[0].stop+p,max(s[1].start-p,0),s[1].stop+p
        c=a[y0:y1,x0:x1].copy(); keep=(own==i)[y0:y1,x0:x1]&(d[y0:y1,x0:x1]<(p if p>3 else 2.5)); c[~keep,3]=0
        cv2.imwrite(f'rec/{n}_{i}.png',c)
