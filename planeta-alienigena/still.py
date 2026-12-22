# Finaliza quadros-chave para conferir: python still.py PASTA SAIDA.jpg [LARGURAxALTURA] 2_60 4_60 ...
from common import *; import cv2,sys
a=sys.argv[3:]; W,H=(720,1280)
if 'x' in a[0]: W,H=map(int,a.pop(0).split('x'))
o_=[]
for q in a:
    s,fr=map(int,q.split('_')); o=np.empty((H,W,3),np.uint8)
    if s==1: z=np.full((8,8),1e9,np.float32); c=np.zeros((8,8,4),np.float32); q=cam(1,fr/FPS); w=-999
    else: k=np.load(f'{sys.argv[1]}/k{s}_{fr:04d}.npz'); c=np.ascontiguousarray(k['c'].astype(np.float32)); z=np.ascontiguousarray(k['z']); q=k['cam']; w=float(k['wat'])
    L.frame(s,F(fr/FPS),W,H,P(q),z.shape[1],z.shape[0],P(c),P(z),P(q),P(c),P(z),P(q),F(0),F(w),0,None,0,None,F(1),1,P(o)); o_.append(o[:,:,::-1])
cv2.imwrite(sys.argv[2],np.hstack(o_),[1,93])
