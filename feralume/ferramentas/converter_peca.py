"""Converte uma peça .mhclo (roupa, cabelo, bota, olho, arma vestida) para o formato do jogo.
uso: python -I converter_peca.py <arquivo.mhclo> <saida sem extensao>   -> gera <saida>.peca.gz
A peça guarda a amarração nos vértices do corpo, por isso veste qualquer forma."""
import sys,json,gzip,os,struct
import numpy as np
src,out=sys.argv[1:3]; hd={}; V=[]; dele=[]; mode=None
for l in open(src,errors='ignore'):
    p=l.split()
    if not p or p[0][0]=='#': continue
    if p[0]=='verts': mode='v'; continue
    if p[0]=='delete_verts': mode='d'; continue
    if mode=='v' and (p[0].lstrip('-').isdigit()): V.append(p); continue
    if mode=='d' and p[0].isdigit():
        i=0
        while i<len(p):
            if i+2<len(p) and p[i+1]=='-': dele+=range(int(p[i]),int(p[i+2])+1); i+=3
            else: dele.append(int(p[i])); i+=1
        continue
    mode=None if mode=='d' else mode; hd[p[0]]=p[1:]
n=len(V); ref=np.zeros((n,3),np.uint16); w=np.zeros((n,3),np.float32); off=np.zeros((n,3),np.float32)
for i,p in enumerate(V):
    if len(p)==1: ref[i]=int(p[0]); w[i]=(1,0,0)
    else: ref[i]=[int(x) for x in p[:3]]; w[i]=[float(x) for x in p[3:6]]; off[i]=[float(x) for x in p[6:9]] if len(p)>=9 else 0
esc=[[int(hd[k][0]),int(hd[k][1]),float(hd[k][2])] if k in hd else [0,0,0] for k in('x_scale','y_scale','z_scale')]
obj=os.path.join(os.path.dirname(src),hd['obj_file'][0]); uv=[];faces=[];nv=0
for l in open(obj,errors='ignore'):
    p=l.split()
    if not p: continue
    if p[0]=='v': nv+=1
    elif p[0]=='vt': uv.append([float(x) for x in p[1:3]])
    elif p[0]=='f': faces.append([tuple(int(q)-1 if q else 0 for q in (x.split('/')+[''])[:2]) for x in p[1:]])
assert nv==n,(nv,n)
key={};rv=[];tri=[]
for f in faces:
    ids=[key.setdefault(c,len(key)) for c in f]
    for k in range(1,len(ids)-1): tri.append([ids[0],ids[k],ids[k+1]])
rv=list(key); assert len(rv)<65536
bl=bytearray(); B={}
def put(k,a):
    while len(bl)%4: bl.append(0)
    B[k]=[len(bl),int(a.size),a.dtype.name]; bl.extend(a.tobytes())
put('ref',ref);put('w',w);put('off',off);put('rv',np.array([c[0] for c in rv],np.uint16));put('uv',np.array([uv[c[1]] if uv else (0,0) for c in rv],np.float32));put('tri',np.array(tri,np.uint16));put('esconde',np.array(sorted(set(d for d in dele if d<19158)),np.uint16))
h=json.dumps({'nv':n,'escala':esc,'blocos':B},separators=(',',':')).encode(); h+=b' '*(-len(h)%4)
os.makedirs(os.path.dirname(out) or '.',exist_ok=True); open(out+'.peca.gz','wb').write(gzip.compress(struct.pack('<I',len(h))+h+bytes(bl),9,mtime=0))
print(out,'verts',len(rv),'tris',len(tri),'esconde',len(dele),'kb',os.path.getsize(out+'.peca.gz')//1024)
