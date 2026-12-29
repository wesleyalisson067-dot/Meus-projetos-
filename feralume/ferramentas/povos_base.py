"""Base comum dos povos: corpo MakeHuman em numpy (igual a js/gente/corpo.js), leitura de malhas, remalha, assar e gravar peças.
Coordenadas do jogo: metros, y para cima, rosto +z, esquerda +x. No Blender: (x,-z,y)."""
import bpy,bmesh,json,gzip,struct,os,math
import numpy as np
from scipy.spatial import cKDTree
AQ=os.path.dirname(os.path.abspath(__file__)); RAIZ=os.path.dirname(AQ); SAIDA=RAIZ+'/assets/povos/'
TMP=os.environ.get('POVOS_TMP','/tmp/claude-0/s/637253342454/scratchpad/povos/')
_j=json.load(open(RAIZ+'/assets/corpo/corpo.json')); _b=gzip.open(RAIZ+'/assets/corpo/corpo.bin.gz').read()
def bl(n): o,c,t=_j['blocos'][n]; return np.frombuffer(_b,t,c,o)
IO={o[0]:i for i,o in enumerate(_j['ossos'])}; SI=bl('si').reshape(-1,4); SW=bl('sw').reshape(-1,4)/255; RV=bl('rv'); TRI=bl('tri').reshape(-1,3); UVC=bl('uv').reshape(-1,2)
CORPOS=json.load(open(SAIDA+'corpos.json'))
def corpo(p,extra=None):
    p={**dict(fem=0,musculo=.55,peso=.45,altura=.5,prop=.6,idade=.1,busto=.5,escala=1,raca={'caucasian':1},fino={}),**p}; P=bl('pos').reshape(-1,3).astype(float).copy()
    def add(n,w):
        if abs(w)<1e-3 or n not in _j['formas']: return
        ix=np.cumsum(bl('m:'+n).astype(int))&65535; P[ix]+=(bl('d:'+n).reshape(3,-1).T*_j['formas'][n][1])*w
    def tri(v): v=min(max(v,0),1)*2; return (1-v,v,0) if v<1 else (0,2-v,v-1)
    M=tri(p['musculo']);Q=tri(p['peso']);nm=['min','average','max'];rs=sum(p['raca'].values())
    for g,G in(('male',1-p['fem']),('female',p['fem'])):
        if G<.001: continue
        for r in p['raca']: add(f'raca-{r}-{g}',G*p['raca'][r]/rs)
        for a in range(3):
            for b in range(3): add(f'fisico-{g}-{nm[a]}-{nm[b]}',G*M[a]*Q[b])
        add(f'velho-caucasian-{g}',G*p['idade']);add(f'velho-fisico-{g}',G*p['idade']*.6)
        h=p['altura'];add(f'altura-{g}-max',G*(h-.5)*2) if h>.5 else add(f'altura-{g}-min',G*(.5-h)*2)
        h=p['prop'];add(f'prop-{g}-ideal',G*(h-.5)*2) if h>.5 else add(f'prop-{g}-uncommon',G*(.5-h)*2)
    if p['fem']>.01: h=p['busto'];add('busto-max',p['fem']*(h-.5)*2) if h>.5 else add('busto-min',p['fem']*(.5-h)*2)
    for k,v in p['fino'].items():
        if k in _j['formas']: add(k,v); continue
        for a,b in(('-decr','-incr'),('-down','-up'),('-in','-out'),('-backward','-forward'),('-concave','-convex'),('-compress','-uncompress')):
            if k+a in _j['formas'] or k+b in _j['formas']: add(k+(a if v<0 else b),abs(v)); break
    if extra: extra(P)
    P[:,1]-=P[:13380,1].min(); P*=p['escala']; J=np.array([P[l].mean(0) for l in _j['juntas']]); return P,J
def normais(P,F):
    N=np.zeros_like(P);n=np.cross(P[F[:,1]]-P[F[:,0]],P[F[:,2]]-P[F[:,0]])
    for k in range(3): np.add.at(N,F[:,k],n)
    return N/np.maximum(np.linalg.norm(N,axis=1,keepdims=True),1e-12)
FC=RV[TRI].astype(int) # triangulos do corpo em vertices originais
b2j=lambda v:np.stack([v[:,0],v[:,2],-v[:,1]],1)
j2b=lambda v:np.stack([v[:,0],-v[:,2],v[:,1]],1)
def limpa(): bpy.ops.wm.read_factory_settings(use_empty=True)
def bruto(f,nomes=None):
    """importa e devolve lista de objetos do Blender já em coordenadas cruas, sem armadura"""
    a=set(bpy.data.objects); (bpy.ops.wm.obj_import if f.endswith('.obj') else bpy.ops.import_scene.gltf)(filepath=f); r=[]
    for o in [o for o in bpy.data.objects if o not in a]:
        if o.type=='MESH' and (nomes is None or any(o.name==n or o.name.startswith(n+'.') for n in nomes)): r.append(o)
    for o in r: o.modifiers.clear(); m=o.matrix_world.copy(); o.parent=None; o.matrix_world=m
    return r
def verts(o): v=np.empty(len(o.data.vertices)*3); o.data.vertices.foreach_get('co',v); return v.reshape(-1,3)
def poe(o,v): o.data.vertices.foreach_set('co',np.asarray(v,np.float32).ravel()); o.data.update()
def malha(nome,V,F):
    """V em coordenadas do jogo"""
    m=bpy.data.meshes.new(nome); m.from_pydata(j2b(np.asarray(V,float)).tolist(),[],np.asarray(F).tolist()); m.update(); o=bpy.data.objects.new(nome,m); bpy.context.scene.collection.objects.link(o); return o
def so(o):
    bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active=o; return o
def aplica(o,tipo,**k):
    so(o); m=o.modifiers.new('m',tipo); [setattr(m,a,b) for a,b in k.items()]; bpy.ops.object.modifier_apply(modifier=m.name); return o
def junta(obs):
    so(obs[0]); [o.select_set(True) for o in obs]; bpy.context.view_layer.objects.active=obs[0]; bpy.ops.object.join(); return obs[0]
def remalha(o,vox): return aplica(o,'REMESH',mode='VOXEL',voxel_size=vox,adaptivity=0,use_smooth_shade=True)
def faces(o):
    o.data.calc_loop_triangles(); f=np.empty(len(o.data.loop_triangles)*3,int); o.data.loop_triangles.foreach_get('vertices',f); return f.reshape(-1,3)
def corta(o,manter):
    """apaga vertices onde manter(V jogo)==False; tapa=False"""
    k=manter(b2j(verts(o))); b=bmesh.new(); b.from_mesh(o.data); b.verts.ensure_lookup_table(); bmesh.ops.delete(b,geom=[v for v in b.verts if not k[v.index]],context='VERTS'); b.to_mesh(o.data); b.free(); return o
def maior(o,n=1):
    """mantem as n maiores partes soltas"""
    from scipy.sparse import coo_matrix; from scipy.sparse.csgraph import connected_components as cc
    e=np.array([x.vertices[:] for x in o.data.edges]); N=len(o.data.vertices); _,l=cc(coo_matrix((np.ones(len(e)),(e[:,0],e[:,1])),(N,N)),False); c=np.bincount(l); ok=np.isin(l,np.argsort(-c)[:n]); return corta(o,lambda V:ok)
def suaviza(V,F,peso,it):
    """laplaciano com peso por vertice"""
    from scipy.sparse import coo_matrix,diags
    e=np.concatenate([F[:,[0,1]],F[:,[1,2]],F[:,[2,0]]]); e=np.unique(np.sort(np.concatenate([e,e[:,::-1]]),1),axis=0); n=len(V); A=coo_matrix((np.ones(len(e)),(e[:,0],e[:,1])),(n,n)).tocsr(); A=A+A.T; D=diags(1/np.maximum(np.asarray(A.sum(1)).ravel(),1)); A=D@A; V=V.copy(); w=np.clip(peso,0,1)[:,None]
    for i in range(it): V+=w*(.5*(A@V-V)); V+=w*(-.2*(A@V-V)) if i%3==2 else 0
    return V
def tapa(o):
    b=bmesh.new(); b.from_mesh(o.data); vis=set()
    for e0 in [e for e in b.edges if e.is_boundary]:
        if e0 in vis: continue
        pil=[e0]; vis.add(e0); comp=[]
        while pil:
            e=pil.pop(); comp.append(e)
            for v in e.verts:
                for q in v.link_edges:
                    if q.is_boundary and q not in vis: vis.add(q); pil.append(q)
        vs={v for e in comp for v in e.verts}; c=b.verts.new(sum((v.co for v in vs),comp[0].verts[0].co*0)/len(vs))
        for e in comp:
            l=e.link_loops[0]; b.faces.new((l.link_loop_next.vert,l.vert,c))
    b.to_mesh(o.data); b.free(); return o
def ss(a,b,x): t=np.clip((x-a)/(b-a),0,1); return t*t*(3-2*t)
def ruido(P,f,sem=0):
    """ruido de valor suave 3D"""
    r=np.random.RandomState(sem); T=r.rand(32,32,32); q=np.asarray(P)*f+100; i=np.floor(q).astype(int); t=q-i; t=t*t*(3-2*t); s=0
    for a in(0,1):
        for b in(0,1):
            for c in(0,1): s=s+T[(i[:,0]+a)%32,(i[:,1]+b)%32,(i[:,2]+c)%32]*np.where(a,t[:,0],1-t[:,0])*np.where(b,t[:,1],1-t[:,1])*np.where(c,t[:,2],1-t[:,2])
    return s
def desdobra(o,ang=62,margem=.006):
    so(o); [o.data.uv_layers.remove(u) for u in list(o.data.uv_layers)]; o.data.uv_layers.new(name='uv'); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=math.radians(ang),island_margin=margem,area_weight=.2); bpy.ops.object.mode_set(mode='OBJECT'); return o
def desdobra2(o,dentro,ang=62):
    """desdobra em separado as faces de dentro da boca (normais iguais se sobrepunham) e empacota tudo junto"""
    desdobra(o,ang); me=o.data; dentro=np.asarray(dentro,bool)
    for v in (dentro,~dentro):
        if not v.any(): continue
        bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_mode(type='FACE'); bpy.ops.mesh.select_all(action='DESELECT'); bpy.ops.object.mode_set(mode='OBJECT'); me.polygons.foreach_set('select',v); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.uv.smart_project(angle_limit=math.radians(ang),island_margin=.004,area_weight=.2); bpy.ops.object.mode_set(mode='OBJECT')
    u=np.empty(len(me.loops)*2); me.uv_layers[0].data.foreach_get('uv',u); u=u.reshape(-1,2); lt=np.repeat(dentro,[p.loop_total for p in me.polygons]); u[lt]=u[lt]*.35+[1.2,0]; me.uv_layers[0].data.foreach_set('uv',u.ravel())
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.select_all(action='SELECT'); bpy.ops.uv.pack_islands(margin=.006,rotate=True); bpy.ops.object.mode_set(mode='OBJECT'); u=np.empty(len(me.loops)*2); me.uv_layers[0].data.foreach_get('uv',u); print('##uv',u.min().round(3),u.max().round(3)); return o
def assa(baixo,altos,tipo,tam=1024,dist=.02,amostras=16,margem=12,atrib=None,imagem=False):
    """assa de altos->baixo. tipo: NORMAL, AO, EMIT (usa atributo de cor ou imagem do material)"""
    S=bpy.context.scene; S.render.engine='CYCLES'; S.cycles.samples=amostras; S.cycles.use_denoising=False; im=bpy.data.images.new('b',tam,tam,float_buffer=True); im.colorspace_settings.name='Non-Color'
    m=bpy.data.materials.new('alvo'); m.use_nodes=True; n=m.node_tree.nodes.new('ShaderNodeTexImage'); n.image=im; m.node_tree.nodes.active=n; baixo.data.materials.clear(); baixo.data.materials.append(m)
    if tipo=='EMIT' and atrib:
        for a in altos:
            q=bpy.data.materials.new('e'); q.use_nodes=True; t=q.node_tree; t.nodes.clear(); e=t.nodes.new('ShaderNodeEmission'); c=t.nodes.new('ShaderNodeAttribute'); c.attribute_name=atrib; s=t.nodes.new('ShaderNodeOutputMaterial'); t.links.new(c.outputs['Color'],e.inputs[0]); t.links.new(e.outputs[0],s.inputs[0]); a.data.materials.clear(); a.data.materials.append(q)
    if tipo=='EMIT' and imagem:
        for a in altos:
            for mt in a.data.materials:
                t=mt.node_tree; im0=next((x for x in t.nodes if x.type=='BSDF_PRINCIPLED'),None); s=next(x for x in t.nodes if x.type=='OUTPUT_MATERIAL'); e=t.nodes.new('ShaderNodeEmission')
                if im0 and im0.inputs['Base Color'].links: t.links.new(im0.inputs['Base Color'].links[0].from_socket,e.inputs[0])
                t.links.new(e.outputs[0],s.inputs[0])
    if S.world is None: S.world=bpy.data.worlds.new('w')
    bpy.ops.object.select_all(action='DESELECT'); [a.select_set(True) for a in altos]; baixo.select_set(True); bpy.context.view_layer.objects.active=baixo
    bpy.ops.object.bake(type=tipo,use_selected_to_active=bool(altos),cage_extrusion=dist,max_ray_distance=dist*2.2,margin=margem,normal_space='TANGENT'); a=np.empty(tam*tam*4,np.float32); im.pixels.foreach_get(a); return a.reshape(tam,tam,4)[::-1,:,:3].copy()
def cor_v(o,C,nome='c'):
    a=o.data.color_attributes.get(nome) or o.data.color_attributes.new(nome,'FLOAT_COLOR','POINT'); a.data.foreach_set('color',np.concatenate([C,np.ones((len(C),1))],1).astype(np.float32).ravel())
def webp(arq,a,q=88):
    from PIL import Image; Image.fromarray((np.clip(a,0,1)*255+.5).astype(np.uint8)).save(SAIDA+arq,quality=q,method=6)
def cantos(o):
    """malha -> vertices de desenho (pos,uv) unicos"""
    F=faces(o); lt=np.empty(len(o.data.loop_triangles)*3,int); o.data.loop_triangles.foreach_get('loops',lt); u=np.empty(len(o.data.loops)*2); o.data.uv_layers[0].data.foreach_get('uv',u); u=u.reshape(-1,2)[lt]; k=np.concatenate([F.reshape(-1,1),np.round(u*65535)],1); q,i,inv=np.unique(k,axis=0,return_index=True,return_inverse=True); return q[:,0].astype(int),u[i],inv.reshape(-1,3)
def grava(arq,blocos,extra):
    bl=bytearray(); B={}
    for k,a in blocos.items():
        a=np.ascontiguousarray(a)
        while len(bl)%4: bl.append(0)
        B[k]=[len(bl),int(a.size),a.dtype.name]; bl.extend(a.tobytes())
    h=json.dumps({'blocos':B,'extra':extra,'nv':0,'escala':[]},separators=(',',':')).encode(); h+=b' '*(-len(h)%4); d=gzip.compress(struct.pack('<I',len(h))+h+bytes(bl),9,mtime=0); open(SAIDA+arq+'.peca.gz','wb').write(d); print('##',arq,len(d)//1024,'kb')
def amarra(V,P,k=3,lim=None):
    """referencias no corpo: 3 vertices mais proximos (peso inverso) para seguir a superficie"""
    ok=np.unique(FC) if lim is None else lim; t=cKDTree(P[ok]); d,i=t.query(V,k); w=1/np.maximum(d,1e-5)**2; w/=w.sum(1,keepdims=True); r=ok[i]; return r,w,V-(P[r]*w[...,None]).sum(1)
def decima(o,alvo,peso=None):
    n=len(faces(o)); r=alvo/n
    if r>=1: return o
    so(o)
    if peso is not None:
        g=o.vertex_groups.new(name='p'); [g.add([i],float(w),'REPLACE') for i,w in enumerate(peso)]
        return aplica(o,'DECIMATE',ratio=r,vertex_group='p',vertex_group_factor=1.0,use_symmetry=False,use_collapse_triangulate=True)
    return aplica(o,'DECIMATE',ratio=r,use_collapse_triangulate=True)
