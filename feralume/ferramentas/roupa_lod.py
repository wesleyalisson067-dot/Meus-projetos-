"""Refaz os LODs (tri1, tri2) de todas as peças de roupa. Rode DEPOIS de roupa_pecas.py.  python roupa_lod.py [peca...]"""
import sys,os,glob,gzip,json,struct,numpy as np,meshoptimizer as mo
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__))); import roupa_base as RB
RZ=RB.RZ; D=glob.glob(RZ+'/assets/pecas/roupa/*.peca.gz'); P0=RB.Corpo().P
TY={'float32':'<f4','int16':'<i2','uint16':'<u2','uint8':'u1'}
def enx(P,T,n,seco):
    """n = triângulos desejados"""
    P=np.ascontiguousarray(P,np.float32); I=np.ascontiguousarray(T.reshape(-1),np.uint32); O=np.zeros_like(I); e=np.zeros(1,np.float32)
    if not seco:
        k=mo.simplify(O,I,P,target_index_count=n*3,target_error=.08,result_error=e); k=int(k)
        if k<=n*4.5: return O[:k].reshape(-1,3)
    u,a,inv=np.unique(np.round(P,5),axis=0,return_index=True,return_inverse=True); I=a[inv.reshape(-1)[I]].astype(np.uint32); O=np.zeros_like(I)
    k=int(mo.simplify(O,I,P,target_index_count=n*3,target_error=.2,result_error=e))
    if k>n*4.5: k=int(mo.simplify_sloppy(O,I,P,target_index_count=n*3,target_error=.3,result_error=e))
    return O[:k].reshape(-1,3) if k else T[:0]
tot=[0,0,0]
for f in sorted(D):
    nome=os.path.basename(f)[:-8]
    if len(sys.argv)>1 and nome not in sys.argv[1:]: continue
    b=gzip.open(f).read(); n=struct.unpack('<I',b[:4])[0]; h=json.loads(b[4:4+n]); o=4+n; B={k:np.frombuffer(b,TY[t],c,o+a) for k,(a,c,t) in h['blocos'].items()}
    if 'tri' not in B or not len(B['tri']): continue
    q=h['extra'].get('q') or [1,1]; nv=h['nv']; w=B['w'].reshape(-1,3)*(q[0]); of=B['off'].reshape(-1,3)*q[1]; P=(P0[B['ref'].reshape(-1,3)]*w[...,None]).sum(1)+of; T=B['tri'].reshape(-1,3); Pr=P[B['rv']]
    t1=enx(Pr,T,max(40,int(len(T)*.17)),False); t2=enx(Pr,T,max(16,int(len(T)*.08)),True); ty=h['blocos']['tri'][2]
    B['tri1']=t1.reshape(-1).astype(TY[ty]); B['tri2']=t2.reshape(-1).astype(TY[ty]); bl=bytearray(); no={}
    for k,x in B.items(): bl+=b'\0'*(-len(bl)%4); no[k]=[len(bl),int(x.size),ty if k in('tri1','tri2') else h['blocos'][k][2]]; bl+=x.tobytes()
    h['blocos']=no; H=json.dumps(h,separators=(',',':')).encode(); H+=b' '*(-len(H)%4); open(f,'wb').write(gzip.compress(struct.pack('<I',len(H))+H+bytes(bl),9,mtime=0)); print(nome,len(T),len(t1),len(t2))
