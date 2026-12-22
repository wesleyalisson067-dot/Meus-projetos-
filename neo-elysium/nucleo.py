# Base: Blender (bpy), materiais e malhas. AMB (padrão /opt/bl) guarda o bpy, os recursos e os renders.
import sys,os,math
AMB=os.environ.get('NEO','/opt/bl'); sys.path[:0]=[AMB+'/bpy']
import bpy,numpy as np
AT=AMB+'/at/'; LIB=AMB+'/lib/'; OUT=AMB+'/out/'
def limpar():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    for a in list(bpy.context.preferences.addons.keys()):
        if 'cycles' not in a: pass
class NT:
    """Atalho para montar materiais por código."""
    def __init__(s,t): s.t=t; s.n=t.nodes; s.x=0
    def no(s,tipo,ins=None,**kw):
        n=s.n.new('ShaderNode'+tipo); s.x+=1; n.location=(s.x%40*180,-(s.x//40)*300)
        for k,v in kw.items(): setattr(n,k,v)
        for k,v in (ins or {}).items(): s.lig(n.inputs[k],v)
        return n
    def lig(s,e,v):
        if isinstance(v,bpy.types.Node): v=next(o for o in v.outputs if o.enabled)
        if isinstance(v,bpy.types.NodeSocket): s.t.links.new(v,e)
        elif e.type=='RGBA' and not hasattr(v,'__len__'): e.default_value=(v,v,v,1)
        elif e.type=='RGBA' and len(v)==3: e.default_value=(*v,1)
        elif e.type=='VECTOR' and not hasattr(v,'__len__'): e.default_value=(v,v,v)
        else: e.default_value=v
    def m(s,op,a,b=0,c=0,clamp=False):
        n=s.n.new('ShaderNodeMath'); n.operation=op; n.use_clamp=clamp; s.lig(n.inputs[0],a)
        if len(n.inputs)>1: s.lig(n.inputs[1],b)
        if len(n.inputs)>2: s.lig(n.inputs[2],c)
        return n.outputs[0]
    def v(s,op,a,b=(0,0,0),sc=None):
        n=s.n.new('ShaderNodeVectorMath'); n.operation=op; s.lig(n.inputs[0],a)
        if len(n.inputs)>1 and n.inputs[1].enabled: s.lig(n.inputs[1],b)
        if sc is not None: s.lig(n.inputs['Scale'],sc)
        return next(o for o in n.outputs if o.enabled)
    def mix(s,f,a,b,modo='MIX'):
        n=s.n.new('ShaderNodeMix'); n.data_type='RGBA'; n.blend_type=modo; s.lig(n.inputs[0],f); s.lig(n.inputs[6],a); s.lig(n.inputs[7],b); return n.outputs[2]
    def sep(s,v): return s.no('SeparateXYZ',{0:v}).outputs
    def com(s,x=0,y=0,z=0): return s.no('CombineXYZ',{0:x,1:y,2:z}).outputs[0]
    def ruido(s,v,esc,det=3,rug=.5,dim='3D'): return s.no('TexNoise',{'Vector':v,'Scale':esc,'Detail':det,'Roughness':rug},noise_dimensions=dim).outputs[0]
    def rnd(s,v): n=s.no('TexWhiteNoise',{'Vector':v},noise_dimensions='3D'); return n.outputs[0],n.outputs[1]
    def rampa(s,f,pts):
        n=s.no('ValToRGB',{0:f}); e=n.color_ramp.elements
        while len(e)<len(pts): e.new(.5)
        for q,(p,c) in zip(e,pts): q.position=p; q.color=(*c,1) if hasattr(c,'__len__') else (c,c,c,1)
        return n.outputs[0]
    def fx(s,v,a,b,c=0.,d=1.,suave=False):
        n=s.no('MapRange',{0:v,1:a,2:b,3:c,4:d}); n.interpolation_type='SMOOTHSTEP' if suave else 'LINEAR'; return n.outputs[0]
    def img(s,p,vec=None,cor=True,proj='FLAT'):
        im=bpy.data.images.load(p,check_existing=True); n=s.no('TexImage',{'Vector':vec} if vec else {},image=im,projection=proj)
        if proj=='BOX': n.projection_blend=.2
        if not cor: im.colorspace_settings.name='Non-Color'
        return n
    def saida(s,sh):
        s.no('OutputMaterial',{0:sh})
        # velocidade do objeto (cor do objeto), usada para interpolar quadros e borrar o movimento
        if s.t.nodes and True:
            oi=s.no('ObjectInfo'); s.no('OutputAOV',{0:oi.outputs['Color']},aov_name='vel')
def novo(nome):
    m=bpy.data.materials.new(nome); m.use_nodes=True; m.node_tree.nodes.clear(); return m,NT(m.node_tree)
def princ(t,cor,rug=.5,met=0.,**k):
    d={'Base Color':cor,'Roughness':rug,'Metallic':met}; d.update({a.replace('_',' '):b for a,b in k.items()}); return t.no('BsdfPrincipled',d)
def simples(nome,cor,rug=.5,met=0.,**k):
    if nome in bpy.data.materials: return bpy.data.materials[nome]
    m,t=novo(nome); t.saida(princ(t,cor,rug,met,**k)); return m
def luzmat(nome,cor,forca):
    if nome in bpy.data.materials: return bpy.data.materials[nome]
    m,t=novo(nome); t.saida(t.no('Emission',{0:cor,1:forca})); return m
class Malha:
    """Acumula faces (quads) em numpy, com material e UV por face."""
    def __init__(s): s.V=[];s.F=[];s.M=[];s.U=[];s.S=[];s.n=0;s.mats=[]
    def mat(s,m):
        if m not in s.mats: s.mats.append(m)
        return s.mats.index(m)
    def add(s,v,f,m,uv=None,suave=False):
        v=np.asarray(v,np.float32).reshape(-1,3); f=np.asarray(f,np.int32).reshape(-1,4)
        s.V.append(v);s.F.append(f+s.n);s.M.append(np.full(len(f),s.mat(m),np.int32));s.n+=len(v); s.S.append(np.full(len(f),suave))
        s.U.append(np.zeros((len(f),4,2),np.float32) if uv is None else np.asarray(uv,np.float32).reshape(-1,4,2))
    def grade(s,P,m,uv=None,fecha=False,suave=False,inv=False):
        """P: (linhas, colunas, 3). uv: (linhas, colunas[+1], 2)."""
        P=np.asarray(P,np.float32); a,b=P.shape[:2]; c=b if fecha else b-1
        i,j=np.meshgrid(np.arange(a-1),np.arange(c),indexing='ij'); i=i.ravel();j=j.ravel(); k=(j+1)%b
        f=np.stack([i*b+j,i*b+k,(i+1)*b+k,(i+1)*b+j],1); u=None
        if uv is not None: uv=np.asarray(uv,np.float32); u=np.stack([uv[i,j],uv[i,j+1],uv[i+1,j+1],uv[i+1,j]],1)
        if inv: f=f[:,::-1]; u=None if u is None else u[:,::-1]
        s.add(P,f,m,u,suave)
    def tampa(s,p,m,inv=False):
        """Polígono convexo/estrelado: leque de quads a partir do centro."""
        p=np.asarray(p,np.float32); n=len(p); v=np.vstack([p,p.mean(0)]); i=np.arange(0,n,2) if n%2==0 else np.arange(n)
        f=np.stack([i,(i+1)%n,(i+2)%n,np.full(len(i),n)],1) if n%2==0 else np.stack([i,(i+1)%n,np.full(n,n),np.full(n,n)],1)
        if inv: f=f[:,::-1]
        s.add(v,f,m,v[f][:,:,:2])
    def caixas(s,c,d,m,rot=None):
        """Várias caixas: centros (n,3), tamanhos (n,3), giro em z (n)."""
        c=np.atleast_2d(np.asarray(c,np.float32)); d=np.broadcast_to(np.asarray(d,np.float32),c.shape); n=len(c)
        q=np.array([[-1,-1,-1],[1,-1,-1],[1,1,-1],[-1,1,-1],[-1,-1,1],[1,-1,1],[1,1,1],[-1,1,1]],np.float32)*.5
        v=q[None]*d[:,None]
        if rot is not None:
            r=np.broadcast_to(np.asarray(rot,np.float32),(n,)); C,S=np.cos(r)[:,None],np.sin(r)[:,None]; v=np.stack([v[...,0]*C-v[...,1]*S,v[...,0]*S+v[...,1]*C,v[...,2]],-1)
        v=v+c[:,None]; f=np.array([[0,3,2,1],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]]); F=(f[None]+np.arange(n)[:,None,None]*8).reshape(-1,4)
        uv=np.zeros((n,6,4,2),np.float32); L=np.array([[0,1],[0,1],[0,2],[1,2],[0,2],[1,2]])
        for k in range(6): uv[:,k]=v[:,f[k]][:,:,L[k]]
        s.add(v.reshape(-1,3),F,m,uv.reshape(-1,4,2))
    def tubo(s,p,r,m,k=8):
        p=np.asarray(p,np.float32); r=np.broadcast_to(np.asarray(r,np.float32),(len(p),)); t=np.gradient(p,axis=0); t/=np.linalg.norm(t,axis=1,keepdims=True)+1e-9
        up=np.where(np.abs(t[:,2:3])>.95,[[1,0,0]],[[0,0,1]]); a=np.cross(t,up); a/=np.linalg.norm(a,axis=1,keepdims=True); b=np.cross(a,t); g=np.arange(k)*2*np.pi/k
        s.grade(p[:,None]+r[:,None,None]*(a[:,None]*np.cos(g)[None,:,None]-b[:,None]*np.sin(g)[None,:,None])*np.array([1,1,1]),m,fecha=True,suave=True,inv=True)
    def obj(s,nome,colecao=None,link=True):
        me=bpy.data.meshes.new(nome); V=np.concatenate(s.V); F=np.concatenate(s.F); U=np.concatenate(s.U); M=np.concatenate(s.M); S=np.concatenate(s.S)
        me.vertices.add(len(V)); me.vertices.foreach_set('co',V.ravel()); tri=F[:,2]==F[:,3]; cont=np.where(tri,3,4); keep=np.ones(F.shape,bool); keep[tri,3]=False
        me.loops.add(int(cont.sum())); me.loops.foreach_set('vertex_index',F[keep]); me.polygons.add(len(F)); me.polygons.foreach_set('loop_start',np.concatenate([[0],np.cumsum(cont)[:-1]]))
        me.polygons.foreach_set('material_index',M); me.polygons.foreach_set('use_smooth',S); u=me.uv_layers.new(name='UV'); u.data.foreach_set('uv',U[keep].ravel())
        for m in s.mats: me.materials.append(m)
        me.update(); me.validate(); o=bpy.data.objects.new(nome,me)
        if link: (colecao or bpy.context.scene.collection).objects.link(o)
        return o
def salvar(nome,dados):
    bpy.data.libraries.write(LIB+nome+'.blend',set(dados),fake_user=True,compress=False)
def carregar(nome,tipo='meshes',filtro=''):
    with bpy.data.libraries.load(LIB+nome+'.blend') as (a,b): setattr(b,tipo,[n for n in getattr(a,tipo) if n.startswith(filtro)])
    return getattr(b,tipo)
