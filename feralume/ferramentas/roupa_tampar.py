"""Tampa furos pequenos do bico/sola das botas convertidas. uso: python roupa_tampar.py [pasta das peças]"""
import gzip,json,struct,numpy as np,sys,os
AQ=os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0,AQ)
from roupa_base import D
for n in ['botas_curtas','botas_altas']:
    fn=f'{AQ}/../assets/pecas/roupa/{n}.peca.gz'; b=gzip.open(fn).read(); L=struct.unpack('<I',b[:4])[0]; h=json.loads(b[4:4+L]); d=b[4+L:]
    g=lambda k:np.frombuffer(d,h['blocos'][k][2],h['blocos'][k][1],h['blocos'][k][0])
    rv=g('rv').astype(int); q=h['extra']['q']; P=(D.pos[g('ref').reshape(-1,3).astype(int)]*g('w').reshape(-1,3,1)*q[0]).sum(1)+g('off').reshape(-1,3)*q[1]
    chao=D.pos[:13380,1].min(); novos={}
    for k in ('tri','tri1','tri2'):
        T=g(k).astype(int).reshape(-1,3); F=rv[T]; dono={}
        for t,f_ in zip(T,F):
            for i in range(3): dono[(f_[i],f_[(i+1)%3])]=(t[i],t[(i+1)%3])
        prox={a:(bb,dono[(a,bb)]) for a,bb in dono if (bb,a) not in dono}; visto=set(); extra=[]
        for a in list(prox):
            l=[]; x=a
            while x in prox and x not in visto: visto.add(x); l.append(prox[x][1][0]); x=prox[x][0]
            if 3<=len(l)<=120 and P[rv[l],1].mean()<chao+.15:
                extra+=[(l[0],l[i+1],l[i]) for i in range(1,len(l)-1)]
        novos[k]=np.r_[T,np.array(extra,int).reshape(-1,3)].astype(np.uint16); print(n,k,len(extra))
    bl=bytearray(); B={}
    for k,(o,c,t) in h['blocos'].items():
        x=novos.get(k,g(k))
        while len(bl)%4: bl.append(0)
        B[k]=[len(bl),int(x.size),x.dtype.name]; bl.extend(x.tobytes())
    h['blocos']=B; j=json.dumps(h,separators=(',',':')).encode(); j+=b' '*(-len(j)%4); open(fn,'wb').write(gzip.compress(struct.pack('<I',len(j))+j+bytes(bl),9,mtime=0))
