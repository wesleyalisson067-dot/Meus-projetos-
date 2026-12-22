from common import *; import cv2,time,sys
W,H=270,480; z=np.full((8,8),1e9,np.float32); c0=np.zeros((8,8,4),np.float32); row=[]
for s in range(1,8):
    c=cam(s,DUR[s]*.5); o=np.empty((H,W,3),np.uint8); t=time.time()
    L.frame(s,F(3),W,H,P(c),8,8,P(c0),P(z),P(c),P(c0),P(z),P(c),F(0),F(-999),0,None,0,None,F(1),1,P(o)); print(s,time.time()-t); row.append(o[:,:,::-1])
cv2.imwrite('sky.jpg',np.hstack(row))
