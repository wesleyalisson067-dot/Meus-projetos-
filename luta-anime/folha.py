import sys; sys.path.insert(0,'/tmp/claude-0/s/365565264877/scratchpad/luta')
from cav import *; from poses import G
import multiprocessing as mp
def um(n): 
    k=dict(G[n]); T=cavaleiro(1900,1700,(950,850),.42,**k); return n,T
if __name__=='__main__':
    cv2.setNumThreads(1)
    with mp.get_context('fork').Pool(4) as p: R=p.map(um,list(G),chunksize=1)
    os.makedirs(D+'gp',exist_ok=True); cel=[]
    for n,T in R:
        ys,xs=np.where(T[...,3]>.05); y0,y1,x0,x1=ys.min(),ys.max()+1,xs.min(),xs.max()+1; c=T[y0:y1,x0:x1]; cv2.imwrite(D+f'gp/{n}.png',png(c)); cel.append((n,c,(x0==0)|(y0==0)|(x1==1900)))
    d={n:c for n,c,_ in cel}
    lin=[['guarda','escudo','aponta','defende','cambaleia','joelho'],['corre','corre2','salto','corte','giro'],['estocada','soco_barriga','queixo','soco_cara','voa'],['rodopio','quique','levanta','ajoelha_fim'],['caido','de_bruco']]
    W=3000; g=36; rs=[]; Ht=g
    for l in lin:
        s=min(1.35,(W-g*(len(l)+1))/sum(d[n].shape[1] for n in l)); h=int(max(d[n].shape[0] for n in l)*s); rs.append((s,h)); Ht+=h+g
    H=Ht; yy,xx=np.mgrid[0:H,0:W].astype(np.float32); f=np.zeros((H,W,3),np.float32)+np.array([24,19,22])
    for cx,cy,r,q in ((300,.15,700,(12,5,58)),(2600,.25,800,(12,5,52)),(1500,.5,900,(34,30,34)),(500,.8,700,(14,5,58)),(2500,.85,800,(40,30,40))): f+=np.exp(-((xx-cx)**2+(yy-cy*H)**2)/r**2)[...,None]*np.array(q)
    f/=255; y=g
    for l,(s,h) in zip(lin,rs):
        folga=(W-s*sum(d[n].shape[1] for n in l))/(len(l)+1); x=folga
        for n in l:
            c=cv2.resize(d[n],None,fx=s,fy=s,interpolation=cv2.INTER_AREA if s<1 else cv2.INTER_CUBIC).clip(0,1); hh,w=c.shape[:2]; X=int(x); Y=y+h-hh; w=min(w,W-X)
            f[Y:Y+hh,X:X+w]=f[Y:Y+hh,X:X+w]*(1-c[:,:w,3:])+c[:,:w,:3]; x+=w+folga
        y+=h+g
    cv2.imwrite(D+'folha.png',(f*255).clip(0,255).astype(np.uint8)); print([n for n,_,b in cel if b])
