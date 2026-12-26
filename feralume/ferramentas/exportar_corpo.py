"""Exporta o corpo do MakeHuman (CC0) para o jogo.  uso: python -I exportar_corpo.py <pasta makehuman/data> <pasta saida>
corpo.json (metadados) + corpo.bin.gz (blocos). Unidades: metros, y para cima, rosto para +z, esquerda = +x."""
import sys,json,gzip,glob,os,re
import numpy as np
M,OUT=sys.argv[1:3]; NV=19158; SC=.1
pos=[];uv=[];faces=[];grp=None
for l in open(M+'/3dobjs/base.obj'):
    p=l.split()
    if not p: continue
    if p[0]=='v': pos.append([float(x) for x in p[1:4]])
    elif p[0]=='vt': uv.append([float(x) for x in p[1:3]])
    elif p[0]=='g': grp=p[1]
    elif p[0]=='f' and grp=='body': faces.append([tuple(int(q)-1 for q in x.split('/')[:2]) for x in p[1:]])
pos=np.array(pos,np.float32)*SC; assert len(pos)==NV
# ---- ossos do jogo <- ossos do MakeHuman
B=[('pelvis',None,'joint-pelvis',['root','pelvis.L','pelvis.R','spine05']),('spine_01','pelvis','spine04',['spine04']),('spine_02','spine_01','spine03',['spine03']),('spine_03','spine_02','spine02',['spine02','spine01','breast.L','breast.R']),
('neck_01','spine_03','neck01',['neck01','neck02','neck03']),('Head','neck_01','head',[]),('jaw','Head','jaw',['jaw'])]
for s,S in (('l','L'),('r','R')):
    B+=[('eye_'+s,'Head','eye.'+S,['eye.'+S]),('lid_up_'+s,'Head','orbicularis03.'+S,['orbicularis03.'+S]),('lid_lo_'+s,'Head','orbicularis04.'+S,['orbicularis04.'+S]),
    ('clavicle_'+s,'spine_03','clavicle.'+S,['clavicle.'+S,'shoulder01.'+S]),('upperarm_'+s,'clavicle_'+s,'upperarm01.'+S,['upperarm01.'+S]),('upperarm_twist_'+s,'upperarm_'+s,'upperarm02.'+S,['upperarm02.'+S]),
    ('lowerarm_'+s,'upperarm_'+s,'lowerarm01.'+S,['lowerarm01.'+S]),('lowerarm_twist_'+s,'lowerarm_'+s,'lowerarm02.'+S,['lowerarm02.'+S]),('hand_'+s,'lowerarm_'+s,'wrist.'+S,['wrist.'+S]+[f'metacarpal{i}.{S}' for i in range(1,5)])]
    for f,n in (('thumb',1),('index',2),('middle',3),('ring',4),('pinky',5)):
        for k in (1,2,3): B.append((f'{f}_0{k}_{s}',f'hand_{s}' if k==1 else f'{f}_0{k-1}_{s}',f'finger{n}-{k}.{S}',[f'finger{n}-{k}.{S}']))
    B+=[('thigh_'+s,'pelvis','upperleg01.'+S,['upperleg01.'+S,'upperleg02.'+S]),('calf_'+s,'thigh_'+s,'lowerleg01.'+S,['lowerleg01.'+S,'lowerleg02.'+S]),('foot_'+s,'calf_'+s,'foot.'+S,['foot.'+S]),('ball_'+s,'foot_'+s,'toe2-1.'+S,[f'toe{a}-{b}.{S}' for a in range(1,6) for b in range(1,4)])]
sk=json.load(open(M+'/rigs/default.mhskel')); idx={b[0]:i for i,b in enumerate(B)}
mh2={}
for b in B:
    for m in b[3]: mh2[m]=idx[b[0]]
def up(n):  # sobe até achar osso mapeado; rosto cai na cabeça
    while n and n not in mh2: n=sk['bones'][n]['parent'] if n!='head' else None
    return mh2[n] if n else idx['Head']
for n in sk['bones']:
    if n not in mh2: mh2[n]=idx['Head'] if n=='head' else up(n)
for n in sk['bones']:            # lábio de baixo e língua acompanham a mandíbula
    if n.startswith(('tongue','special04','oris06','oris07')) and not n.startswith('oris06.'): mh2[n]=idx['jaw']
joints=[]
for name,par,j,_ in B:
    if j=='joint-pelvis':
        a=sk['joints']['upperleg01.L____head']; b=sk['joints']['upperleg01.R____head']; joints.append(list(a)+list(b))
    else: joints.append(list(sk['joints'][sk['bones'][j]['head']]))
W=np.zeros((NV,len(B)),np.float64)
for n,ws in json.load(open(M+'/rigs/default_weights.mhw'))['weights'].items():
    for v,w in ws: W[int(v),mh2[n]]+=w
miss=np.where(W.sum(1)<1e-6)[0]; have=np.where(W.sum(1)>=1e-6)[0]
for v in miss: W[v]=W[have[np.argmin(((pos[have]-pos[v])**2).sum(1))]]
si=np.argsort(-W,1)[:,:4]; sw=np.take_along_axis(W,si,1); sw/=sw.sum(1,keepdims=True); q=np.round(sw*255).astype(int); q[:,0]+=255-q.sum(1)
# ---- vértices de desenho (posição+uv) e triângulos
key={};rv=[];tris=[]
for f in faces:
    ids=[]
    for c in f:
        if c not in key: key[c]=len(rv); rv.append(c)
        ids.append(key[c])
    tris.append([ids[0],ids[1],ids[2]]); 
    if len(ids)==4: tris.append([ids[0],ids[2],ids[3]])
rvv=np.array([c[0] for c in rv],np.uint16); ruv=np.array([uv[c[1]] for c in rv],np.float32)
# ---- formas
T=M+'/targets/'
def load(p):
    d=np.zeros((NV,3),np.float32)
    for l in open(p,errors='ignore'):
        if l[0]=='#' or not l.strip(): continue
        a=l.split(); i=int(a[0])
        if i<NV: d[i]+=[float(x)*SC for x in a[1:4]]
    return d
morphs={}
for g in ('male','female'):
    for r in ('caucasian','african','asian'):
        morphs[f'raca-{r}-{g}']=load(f'{T}macrodetails/{r}-{g}-young.target')
        morphs[f'velho-{r}-{g}']=load(f'{T}macrodetails/{r}-{g}-old.target')-morphs[f'raca-{r}-{g}'] if r=='caucasian' else None
    for m in ('min','average','max'):
        for w in ('min','average','max'): morphs[f'fisico-{g}-{m}-{w}']=load(f'{T}macrodetails/universal-{g}-young-{m}muscle-{w}weight.target')
    morphs[f'velho-fisico-{g}']=load(f'{T}macrodetails/universal-{g}-old-averagemuscle-averageweight.target')-morphs[f'fisico-{g}-average-average']
    for h in ('min','max'): morphs[f'altura-{g}-{h}']=load(f'{T}macrodetails/height/{g}-young-averagemuscle-averageweight-{h}height.target')
    for q2 in ('ideal','uncommon'):
        ps=glob.glob(f'{T}macrodetails/proportions/{g}-young-averagemuscle-averageweight-{q2}proportions.target'); morphs[f'prop-{g}-{q2}']=load(ps[0]) if ps else None
morphs={k:v for k,v in morphs.items() if v is not None}
skip=re.compile(r'trans-(in|out)$|asym|image|expression|genital|helper|pregnant|height-incr-x')
pares={}
for d in ('head','forehead','eyebrows','eyes','nose','mouth','chin','cheek','ears','neck','torso','armslegs','stomach','hip','buttocks','pelvis'):
    for p in sorted(glob.glob(f'{T}{d}/*.target')):
        n=os.path.basename(p)[:-7]
        if skip.search(n): continue
        m=re.match(r'([lr])-(.*)',n); base=m.group(2) if m else n
        v=load(p); 
        if np.abs(v).max()<1e-6: continue
        morphs[base]=morphs[base]+v if base in morphs else v
        pares.setdefault(d,[]); 
        if base not in pares[d]: pares[d].append(base)
for f in glob.glob(T+'breast/female-young-averagemuscle-averageweight-maxcup-averagefirmness.target'): morphs['busto-max']=load(f)
for f in glob.glob(T+'breast/female-young-averagemuscle-averageweight-mincup-averagefirmness.target'): morphs['busto-min']=load(f)
# ---- gravação
blob=bytearray(); blocos={}
def put(n,a):
    while len(blob)%4: blob.append(0)
    blocos[n]=[len(blob),int(a.size),a.dtype.name]; blob.extend(a.tobytes())
put('pos',pos.astype(np.float32)); put('si',si.astype(np.uint8)); put('sw',q.astype(np.uint8)); put('rv',rvv); put('uv',ruv); put('tri',np.array(tris,np.uint16))
ml={}
for n,d in morphs.items():
    ix=np.where(np.abs(d).max(1)>2e-5)[0]; s=float(np.abs(d).max())/32767 or 1
    put('m:'+n,np.concatenate([np.diff(ix,prepend=0).astype(np.uint16)])); put('d:'+n,np.round(d[ix]/s).astype(np.int16).T.copy()); ml[n]=[len(ix),s]
os.makedirs(OUT,exist_ok=True)
json.dump({'nv':NV,'ossos':[[b[0],b[1]] for b in B],'juntas':joints,'blocos':blocos,'formas':ml,'grupos':pares},open(OUT+'/corpo.json','w'),separators=(',',':'))
open(OUT+'/corpo.bin.gz','wb').write(gzip.compress(bytes(blob),9,mtime=0))
print('ossos',len(B),'verts',len(rv),'tris',len(tris),'formas',len(morphs),'bin',len(blob)/1e6,'gz',os.path.getsize(OUT+'/corpo.bin.gz')/1e6)
