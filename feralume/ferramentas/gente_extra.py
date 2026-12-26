"""Oclusão por vértice, espessura, expressões do rosto e boca simplificada.
uso: python -I gente_extra.py <raiz> <makehuman/data> <pasta mhs> <tmp>  -> assets/corpo/extra.bin.gz + <tmp>/lod_in.json"""
import sys,json,gzip,struct,os
import numpy as np
import bpy
from mathutils.bvhtree import BVHTree
from mathutils import Vector
from PIL import Image
R,MH,MHS,TMP=sys.argv[1:5]; CP=R+'/assets/corpo/'
j=json.load(open(CP+'corpo.json')); b=gzip.open(CP+'corpo.bin.gz').read()
g=lambda n:np.frombuffer(b,j['blocos'][n][2],j['blocos'][n][1],j['blocos'][n][0])
P=g('pos').reshape(-1,3).copy(); uv=g('uv').reshape(-1,2); rv=g('rv'); tri=g('tri').reshape(-1,3); NC=13380
def soma(n,w):
    ix=np.cumsum(g('m:'+n).astype(np.int64)); P[ix]+=g('d:'+n).reshape(3,-1).T*j['formas'][n][1]*w
for s in('male','female'): soma('raca-caucasian-'+s,.5); soma(f'fisico-{s}-average-average',.5)
T=rv[tri].astype(int); V=[Vector(p) for p in P[:NC].tolist()]; bv=BVHTree.FromPolygons(V,T.tolist())
fn=np.cross(P[T[:,1]]-P[T[:,0]],P[T[:,2]]-P[T[:,0]]); N=np.zeros((NC,3))
for k in range(3): np.add.at(N,T[:,k],fn)
N/=np.linalg.norm(N,axis=1,keepdims=True)+1e-12
n=48; i=np.arange(n)+.5; ph=np.arccos(1-2*i/n); th=np.pi*(1+5**.5)*i; D=np.stack([np.cos(th)*np.sin(ph),np.sin(th)*np.sin(ph),np.cos(ph)],1)
ao=np.zeros(NC); fino=np.zeros(NC)
for v in range(NC):
    o=Vector(P[v]+N[v]*.0008); d=D+N[v]; d/=np.linalg.norm(d,axis=1,keepdims=True)+1e-9; a=0
    for q in d:
        h=bv.ray_cast(o,Vector(q),.12)
        if h[0] is not None: a+=1-(h[3]/.12)**.7
    ao[v]=1-a/n; h=bv.ray_cast(Vector(P[v]-N[v]*.0004),Vector(-N[v]),.05); fino[v]=np.clip(1-(h[3]-.001)/.009,0,1) if h[0] is not None else 0
B={};bl=bytearray()
def put(k,a):
    while len(bl)%4: bl.append(0)
    B[k]=[len(bl),int(a.size),a.dtype.name]; bl.extend(a.tobytes())
fino[(P[:NC,2]>.095)&(P[:NC,1]>.655)&~((np.abs(P[:NC,0])<.02)&(P[:NC,1]<.725)&(P[:NC,1]>.70))]*=.12; fino[(P[:NC,1]>.66)&(P[:NC,1]<.705)&(P[:NC,2]>.1)]=0
put('ao',(np.clip(ao,0,1)*255).astype(np.uint8)); put('fino',(fino*255).astype(np.uint8))
# expressões
U=MH+'/targets/expression/units/caucasian/'
def load(ns):
    d=np.zeros((19158,3),np.float32)
    for n_,w in ns:
        for l in open(U+n_+'.target',errors='ignore'):
            if l[0]=='#' or not l.strip(): continue
            a=l.split()
            if int(a[0])<19158: d[int(a[0])]+=[float(x)*.1*w for x in a[1:4]]
    return d
LR=lambda n:[(n%'left',1),(n%'right',1)]
EX={'piscar_e':[('eye-left-closure',1)],'piscar_d':[('eye-right-closure',1)],'arregalar':LR('eye-%s-opened-up'),'apertar':LR('eye-%s-slit'),'sob_cima':LR('eyebrows-%s-up'),'sob_baixo':LR('eyebrows-%s-down'),'sob_triste':LR('eyebrows-%s-inner-up'),
'sorriso':[('mouth-corner-puller',1)],'triste':[('mouth-depression',1)],'bico':[('mouth-pursing',1)],'esticar':[('mouth-retraction',1)],'rosnar':LR('nose-%s-elevation')+[('mouth-upward-retraction',.7),('nose-compression',.6)],'labio':[('mouth-part-later',1)],'comprimir':[('mouth-compression',1)]}
ex={}
for k,ns in EX.items():
    d=load(ns); ix=np.where(np.abs(d).max(1)>3e-5)[0]; s=float(np.abs(d).max())/32767; put('m:'+k,np.diff(ix,prepend=0).astype(np.uint16)); put('d:'+k,np.round(d[ix]/s).astype(np.int16).T.copy()); ex[k]=[len(ix),s]; print(k,len(ix),np.abs(d).max())
json.dump({'blocos':B,'expr':ex,'len':len(bl)},open(TMP+'/extra.json','w')); open(TMP+'/extra.raw','wb').write(bytes(bl))
np.savez(TMP+'/base.npz',P=P)
json.dump({'P':P[:NC][rv].ravel().round(6).tolist(),'N':N[rv].ravel().round(4).tolist(),'uv':uv.ravel().round(5).tolist(),'tri':tri.ravel().tolist(),'rv':rv.tolist()},open(TMP+'/lod_in.json','w'))
print('ao',np.percentile(ao,[1,10,50,90]))
