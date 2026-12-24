# labrador de verdade: malha CC-BY "狗狗走路" (HonDaMcd, Sketchfab/Objaverse) + esqueleto, passo com patas travadas no chao, pelo fio a fio, coleira e guia
import bpy,bmesh,math,os
import numpy as np
from mathutils import Vector as V,Matrix as M
GLB=os.environ.get('CAO_GLB','/tmp/claude-0/s/606887859580/scratchpad/cao/glb/7d6d8c6b5a4a.glb')
ESC=.158;CHAO=-1.72 # metros por unidade do modelo; altura da sola
# juntas na pose de repouso (quadro 16): x para a frente, z para cima
Y=.55
DI={'R':dict(o=(1.10,1.65),c=(.72,.62),p=(.88,-.95),t=(1.0,-1.38),d=(1.42,-1.62)),'L':dict(o=(1.10,1.65),c=(.52,.55),p=(.20,-.92),t=(.28,-1.30),d=(.68,-1.48))}
TR={'R':dict(o=(-2.25,1.85),c=(-1.78,.85),p=(-2.10,-.40),t=(-1.72,-1.45),d=(-1.20,-1.72)),'L':dict(o=(-2.25,1.85),c=(-2.05,.80),p=(-2.55,-.32),t=(-1.95,-1.25),d=(-1.45,-1.38))}
TODOS=[]
def _apl(c,*a):
    for q in TODOS:q.aplica(c.frame_current)
def rot(o,a,n,extra=None): # gira 'a' em torno de y no ponto o e leva o para n
    R=M.Rotation(a,4,'Y')
    if extra is not None:R=extra@R
    return M.Translation(V(n))@R@M.Translation(-V(o))
ang=lambda d:math.atan2(-d[1],d[0]) # angulo no plano xz, rotacao +y leva x para -z
class Cachorro:
    def __init__(s,n_pelo=150000,raio=.00016):
        s.raio=raio
        a=set(bpy.data.objects);bpy.ops.import_scene.gltf(filepath=GLB);nv=[o for o in bpy.data.objects if o not in a];o=[q for q in nv if q.type=='MESH' and q.data.shape_keys][0]
        kb=o.data.shape_keys.key_blocks;n=len(o.data.vertices);b0=np.empty(n*3,np.float32);kb[0].data.foreach_get('co',b0);ac=o.data.shape_keys.animation_data.action
        k=np.empty(n*3,np.float32);sc=bpy.context.scene;f0=sc.frame_current;sc.frame_set(16);P=b0.copy()
        for q in kb[1:]:
            if abs(q.value)>1e-4:q.data.foreach_get('co',k);P+=(k-b0)*q.value
        W=np.array(o.matrix_world);P=P.reshape(-1,3)@W[:3,:3].T+W[:3,3];sc.frame_set(f0)
        me=o.data.copy();ob=bpy.data.objects.new('labrador',me);bpy.context.scene.collection.objects.link(ob)
        ob.shape_key_clear();me=ob.data;me.vertices.foreach_set('co',P.astype(np.float32).ravel())
        for q in nv:bpy.data.objects.remove(q)
        bm=bmesh.new();bm.from_mesh(me);bmesh.ops.remove_doubles(bm,verts=bm.verts,dist=.0012);bmesh.ops.triangulate(bm,faces=bm.faces);bm.to_mesh(me);bm.free();me.update()
        if 'custom_normal' in me.attributes:me.attributes.remove(me.attributes['custom_normal'])
        me.polygons.foreach_set('use_smooth',[True]*len(me.polygons));s.ob,s.me=ob,me;P=np.empty(len(me.vertices)*3,np.float32);me.vertices.foreach_get('co',P);s.P=P=P.reshape(-1,3).astype(np.float64)
        from scipy.sparse import coo_matrix # alisa as ondas do dorso e engrossa o rabo
        E=np.empty(len(me.edges)*2,np.int32);me.edges.foreach_get('vertices',E);E=E.reshape(-1,2);i=np.r_[E[:,0],E[:,1]];j=np.r_[E[:,1],E[:,0]];A=coo_matrix((np.ones(len(i)),(i,j)),(len(P),len(P))).tocsr();dg=np.asarray(A.sum(1)).ravel()[:,None]
        x,z=P[:,0],P[:,2];k=np.clip((1.9-x)/.4,0,1)*np.clip((z-.2)/.6,0,1);k=k[:,None]
        for _ in range(14):
            for lam in(.55,-.57):P=P+lam*k*(A@P/dg-P)
        ra=np.clip((-2.98-P[:,0])/.2,0,1);ex=np.interp(-P[:,2],[-2.05,-1.45,-.9,-.4,.15],[-2.95,-3.12,-3.42,-3.7,-3.95]);g=1+ra*.75*np.clip((P[:,2]+.3)/.6,.0,1);P[:,1]*=g;P[:,0]=ex+(P[:,0]-ex)*g if False else P[:,0]+(P[:,0]-ex)*(g-1)
        s.P=P;me.vertices.foreach_set('co',P.astype(np.float32).ravel());me.update()
        # esqueleto so para calcular os pesos
        ad=bpy.data.armatures.new('ca');ar=bpy.data.objects.new('ca',ad);bpy.context.scene.collection.objects.link(ar);bpy.ops.object.select_all(action='DESELECT');bpy.context.view_layer.objects.active=ar;ar.select_set(True);bpy.ops.object.mode_set(mode='EDIT')
        E=[('bacia',(-2.6,2.0),(-1.5,2.0)),('lombo',(-1.5,2.0),(-.2,1.9)),('peito',(-.2,1.9),(1.15,2.0)),('pesc',(1.15,2.0),(1.9,2.95)),('cab',(1.9,2.95),(3.2,3.25)),('rab1',(-2.95,2.05),(-3.12,1.45)),('rab2',(-3.12,1.45),(-3.42,.9)),('rab3',(-3.42,.9),(-3.7,.4)),('rab4',(-3.7,.4),(-3.95,-.15))]
        for nm,h,t in E:e=ad.edit_bones.new(nm);e.head=(h[0],0,h[1]);e.tail=(t[0],0,t[1])
        for q,J in(('F',DI),('T',TR)):
            for l,sy in(('R',-1),('L',1)):
                j=J[l]
                for i,(u,v) in enumerate((('o','c'),('c','p'),('p','t'),('t','d'))):e=ad.edit_bones.new(f'{q}{l}{i}');e.head=(j[u][0],sy*Y,j[u][1]);e.tail=(j[v][0],sy*Y,j[v][1])
        bpy.ops.object.mode_set(mode='OBJECT');ob.select_set(True);bpy.context.view_layer.objects.active=ar;bpy.ops.object.parent_set(type='ARMATURE_AUTO')
        s.B=[b.name for b in ad.bones];ix={g.index:s.B.index(g.name) for g in ob.vertex_groups if g.name in s.B};w=np.zeros((len(P),len(s.B)))
        for v in me.vertices:
            for g in v.groups:
                if g.group in ix:w[v.index,ix[g.group]]=g.weight
        for i,nm in enumerate(s.B): # perna de um lado nao puxa a do outro
            if nm[0] in'FT' and nm[1] in'LR':w[:,i]*=np.clip(.5+(P[:,1] if nm[1]=='L' else -P[:,1])/.12,0,1)
        falta=w.sum(1)<.02
        if falta.any():
            C=np.array([[(b.head_local+b.tail_local)[k]/2 for k in range(3)] for b in ad.bones])
            for i in np.where(falta)[0]:w[i,np.argmin(((C-P[i])**2).sum(1))]=1
        s.w=w/w.sum(1)[:,None];print('CACHORRO vertices',len(P),'sem peso',int(falta.sum()))
        s.H={b.name:V(b.head_local) for b in ad.bones};s.pai={b:None for b in s.B}
        ob.parent=None
        for m in list(ob.modifiers):ob.modifiers.remove(m)
        bpy.data.objects.remove(ar);ob.matrix_world=M();sb=ob.modifiers.new('s','SUBSURF');sb.levels=0;sb.render_levels=1
        s.cores();s.material();s.pelo(n_pelo);s.coleira();s.q={};s.guia=None;TODOS.append(s)
        if _apl not in bpy.app.handlers.frame_change_pre:bpy.app.handlers.frame_change_pre.append(_apl)
    def cores(s): # a foto original so e boa de lado; no dorso e no peito a cor vem dos vizinhos bons
        from scipy.sparse import coo_matrix;from scipy.sparse.linalg import spsolve
        import scipy.sparse as sp
        me=s.me;P=s.P;n=len(P);s.img=[q.image for q in me.materials[0].node_tree.nodes if q.type=='TEX_IMAGE' and q.image][0];N=np.empty(n*3,np.float32);me.vertices.foreach_get('normal',N);N=N.reshape(-1,3)
        vi=np.empty(len(me.loops),np.int32);me.loops.foreach_get('vertex_index',vi);uv=np.empty(len(me.loops)*2,np.float32);me.uv_layers.active.data.foreach_get('uv',uv);UV=np.zeros((n,2));UV[vi]=uv.reshape(-1,2)
        w,h=s.img.size;px=np.empty(w*h*4,np.float32);s.img.pixels.foreach_get(px);px=px.reshape(h,w,4)[:,:,:3];s.px=px;c=px[(UV[:,1]%1*h).astype(int)%h,(UV[:,0]%1*w).astype(int)%w]
        x,y,z=P.T;ny=np.abs(N[:,1]);cara=(x>2.35)&(z<3.55)|(x>2.95);ruim=np.clip((.66-ny)/.16,0,1)*(~cara);ruim[(z<-1.25)]*=.3
        bom=(ruim<.02)&~cara;E=np.empty(len(me.edges)*2,np.int32);me.edges.foreach_get('vertices',E);E=E.reshape(-1,2);i=np.r_[E[:,0],E[:,1]];j=np.r_[E[:,1],E[:,0]];A=coo_matrix((np.ones(len(i)),(i,j)),(n,n)).tocsr();L=sp.diags(np.asarray(A.sum(1)).ravel()+1e-6)-A;D=sp.diags(np.where(bom,1.,0.));S_=(L+D).tocsc()
        cc=np.stack([spsolve(S_,np.where(bom,c[:,k],0)) for k in range(3)],1);cc=np.clip(cc,0,1);cc=np.where(cc<=.04045,cc/12.92,((cc+.055)/1.055)**2.4);s.cor,s.ruim=cc,ruim
        a=me.attributes.new('corboa','FLOAT_COLOR','POINT');a.data.foreach_set('color',np.c_[cc,np.ones(n)].astype(np.float32).ravel());a=me.attributes.new('ruim','FLOAT','POINT');a.data.foreach_set('value',ruim.astype(np.float32))
        s.sola={}
        for q,J in(('F',DI),('T',TR)):
            for l,sy in(('R',-1),('L',1)):d=J[l];k=(y*sy>.1)&(np.abs(x-(d['t'][0]+d['d'][0])/2)<.45)&(z<d['t'][1]+.1);s.sola[q+l]=float(np.percentile(z[k],2));print('sola',q+l,round(s.sola[q+l],3))
    def material(s):
        m=bpy.data.materials.new('couro_cao');m.use_nodes=True;t=m.node_tree;p=t.nodes['Principled BSDF'].inputs;i=t.nodes.new('ShaderNodeTexImage');i.image=s.img
        g=t.nodes.new('ShaderNodeGamma');g.inputs[1].default_value=1.25;mi=t.nodes.new('ShaderNodeMix');mi.data_type='RGBA';a1=t.nodes.new('ShaderNodeAttribute');a1.attribute_name='corboa';a2=t.nodes.new('ShaderNodeAttribute');a2.attribute_name='ruim';t.links.new(a2.outputs['Fac'],mi.inputs[0]);t.links.new(i.outputs[0],mi.inputs[6]);t.links.new(a1.outputs['Color'],mi.inputs[7]);t.links.new(mi.outputs[2],g.inputs[0]);t.links.new(g.outputs[0],p['Base Color']);p['Roughness'].default_value=.62;p['Subsurface Weight'].default_value=.25;p['Subsurface Radius'].default_value=(1,.4,.25);p['Subsurface Scale'].default_value=.004;s.me.materials.clear();s.me.materials.append(m)
    def pelo(s,N,K=4):
        me=s.me;nt=len(me.polygons);T=np.empty(nt*3,np.int32);me.polygons.foreach_get('vertices',T);T=T.reshape(-1,3);P=s.P;A,B,C=P[T[:,0]],P[T[:,1]],P[T[:,2]];cr=np.cross(B-A,C-A);ar=np.linalg.norm(cr,axis=1)/2;r=np.random.default_rng(4)
        t=r.choice(nt,N,p=ar/ar.sum());u=r.random((N,2));f=u.sum(1)>1;u[f]=1-u[f];b=np.c_[1-u.sum(1),u];R=(P[T[t]]*b[:,:,None]).sum(1);n=cr[t]/(2*ar[t][:,None]+1e-12)
        uv=np.empty(len(me.loops)*2,np.float32);me.uv_layers.active.data.foreach_get('uv',uv);uv=(uv.reshape(-1,3,2)[t]*b[:,:,None]).sum(1);im=s.img;w,h=im.size;c=s.px[(uv[:,1]%1*h).astype(int)%h,(uv[:,0]%1*w).astype(int)%w]
        lin=np.where(c<=.04045,c/12.92,((c+.055)/1.055)**2.4) if im.colorspace_settings.name=='sRGB' else c
        q=(s.ruim[T[t]]*b).sum(1)[:,None];cb=(s.cor[T[t]]*b[:,:,None]).sum(1);man=1+.10*np.sin(R@np.array((3.1,4.7,2.2)))+.07*np.sin(R@np.array((-9.,6.1,7.7)));lin=lin*(1-q)+cb*man[:,None]*q;c=np.where(q>.5,np.clip(cb,0,1)**(1/2.2),c);srgb=c;claro=srgb.mean(1);rosa=(srgb[:,0]-srgb[:,1]>.12)&(srgb[:,2]>srgb[:,1]-.02);ok=(claro>.40)&~rosa;x,z=R[:,0],R[:,2]
        comp=np.full(N,.135);comp[x>1.75]=.05;comp[x>2.6]=.024;comp[z<.3]=.06;comp[(z<-1.)]=.035;comp[x<-2.9]=.20;comp[(np.abs(R[:,1])<.35)&(z<1.3)&(x>1)]=.13;comp*=r.uniform(.65,1.25,N)
        d=np.zeros((N,3));d[:]=(-1,0,-.38);lg=np.clip((.9-z)/.6,0,1)[:,None];d=d*(1-lg)+np.array((-.18,0,-1.))*lg;pe=((x>1.2)&(x<2.1)&(z>1.8));d[pe]=(-.75,0,-.75);ra=x<-2.95;d[ra]=(-.45,0,-.9);d+=.26*r.normal(0,1,(N,3))+.16*np.sin(R*np.array((5.1,7.3,4.3))+1)[:, [1,2,0]]
        d-=n*(d*n).sum(1)[:,None];d/=np.linalg.norm(d,axis=1)[:,None]+1e-9
        ok&=(~s._colar(R,.075));t,b,n,d,comp,lin=t[ok],b[ok],n[ok],d[ok],comp[ok],lin[ok];N=len(t);u=np.linspace(0,1,K)[None,:,None]
        ps=u*comp[:,None,None]*(d[:,None]*(.62+.30*u)+n[:,None]*(.55-.38*u)) # deslocamento de cada fio
        def eixos(A,B,C):e=B-A;e/=np.linalg.norm(e,axis=1)[:,None]+1e-12;m=np.cross(B-A,C-A);m/=np.linalg.norm(m,axis=1)[:,None]+1e-12;return np.stack([e,np.cross(m,e),m],1)
        s.eixos=eixos;Tt=T[t];F=eixos(P[Tt[:,0]],P[Tt[:,1]],P[Tt[:,2]]);s.loc=np.einsum('nkj,nij->nki',ps,F).astype(np.float32);s.Tt,s.bb=Tt,b;s.K=K
        c=bpy.data.hair_curves.new('pelo');c.add_curves([K]*N);c.points.foreach_set('radius',np.broadcast_to(s.raio*(1-.75*np.linspace(0,1,K)**1.5),(N,K)).astype(np.float32).ravel())
        tu=np.sin((P[Tt[:,0]]@np.array((23.,31.,17.))))*.10+np.sin(P[Tt[:,0]]@np.array((-61.,43.,57.)))*.10;co=np.clip(lin*(r.normal(1,.24,(N,1))+tu[:,None])*.95,0,1);at=c.attributes.new('cor','FLOAT_COLOR','CURVE');at.data.foreach_set('color',np.c_[co,np.ones(N)].astype(np.float32).ravel())
        m=bpy.data.materials.new('pelo');m.use_nodes=True;q=m.node_tree;pr=q.nodes['Principled BSDF'].inputs;a=q.nodes.new('ShaderNodeAttribute');a.attribute_name='cor';q.links.new(a.outputs['Color'],pr['Base Color']);pr['Roughness'].default_value=.5;pr['Specular IOR Level'].default_value=.35;c.materials.append(m)
        s.cu=c;s.po=bpy.data.objects.new('pelo',c);bpy.context.scene.collection.objects.link(s.po)
    CC=np.array((1.42,0,2.36));CN=np.array((.62,0,.785)) # plano da coleira
    def _colar(s,R,e):return (np.abs((R-s.CC)@(s.CN/np.linalg.norm(s.CN)))<e)&(R[:,0]>.6)&(R[:,2]>1.2)
    def coleira(s):
        n=s.CN/np.linalg.norm(s.CN);e2=np.array((0,1.,0));e1=np.cross(e2,n);Q=s.P[s._colar(s.P,.16)]-s.CC;a=np.arctan2(Q@e2,Q@e1);rr=np.hypot(Q@e1,Q@e2);A=np.linspace(-np.pi,np.pi,72,endpoint=False)
        ra=np.array([np.percentile(rr[np.abs((a-x+np.pi)%(2*np.pi)-np.pi)<.25],80) for x in A]);ra=np.array([ra[(np.arange(-3,4)+i)%72].mean() for i in range(72)])+.035
        v=[];pf=((-.075,0),(-.075,.03),(.075,.03),(.075,0))
        for x,q in zip(A,ra):
            for h,g in pf:v.append(s.CC+(e1*np.cos(x)+e2*np.sin(x))*(q+g)+n*h)
        me=bpy.data.meshes.new('coleira');me.from_pydata([tuple(q) for q in v],[],[(i*4+k,((i+1)%72)*4+k,((i+1)%72)*4+(k+1)%4,i*4+(k+1)%4) for i in range(72) for k in range(4)]);m=bpy.data.materials.new('coleira');m.use_nodes=True;p=m.node_tree.nodes['Principled BSDF'].inputs;p['Base Color'].default_value=(.07,.006,.006,1);p['Roughness'].default_value=.55;me.materials.append(m);s.mco=m
        s.co=bpy.data.objects.new('coleira',me);s.co.rotation_mode='QUATERNION';bpy.context.scene.collection.objects.link(s.co);top=int(np.argmax([(s.CC+(e1*np.cos(x)+e2*np.sin(x))*q)[2] for x,q in zip(A,ra)]));s.argola=V(s.CC+(e1*np.cos(A[top])+e2*np.sin(A[top]))*(ra[top]+.05))
        c=bpy.data.curves.new('guia','CURVE');c.dimensions='3D';c.bevel_depth=.0045;c.bevel_resolution=2;c.use_fill_caps=True;sp=c.splines.new('POLY');sp.points.add(27);c.materials.append(m);s.gc=c;s.go=bpy.data.objects.new('guia',c);bpy.context.scene.collection.objects.link(s.go);s.go.hide_render=True
    def key(s,x,y,yaw,d,f,z=.15,mao=None):s.q[f]=(x,y,yaw,d,z,mao)
    def pose(s,d,t):
        X={};cy=.76/ESC;ph=d/.76;R=lambda a,e='Y':M.Rotation(a,4,e)
        bz=.035*math.cos(4*math.pi*ph)-.24;bal=.035*math.sin(2*math.pi*ph)
        B0=M.Translation((0,0,bz));gx=lambda a,c:M.Translation(c)@M.Rotation(a,4,'X')@M.Translation(-V(c));gz=lambda a,c:M.Translation(c)@M.Rotation(a,4,'Z')@M.Translation(-V(c));gy=lambda a,c:M.Translation(c)@M.Rotation(a,4,'Y')@M.Translation(-V(c))
        H=s.H;X['lombo']=B0;X['bacia']=B0@gz(bal,H['lombo'])@gx(.045*math.sin(2*math.pi*ph),H['lombo']);X['peito']=B0@gz(-bal*.8,H['peito'])@gx(-.03*math.sin(2*math.pi*ph+.8),H['peito'])
        cab=.035*math.sin(4*math.pi*ph+.6);vz=.10*math.sin(t*.7)+.05*math.sin(t*1.9+1);X['pesc']=X['peito']@gz(vz*.6,H['pesc'])@gy(.06+cab,H['pesc']);X['cab']=X['pesc']@gz(vz,H['cab'])@gy(-.05-cab*.8+.03*math.sin(t*1.1),H['cab'])
        p=X['bacia']
        for i in range(4):p=X[f'rab{i+1}']=p@gz((.17+.05*i)*math.sin(2*math.pi*t*1.55-.55*i),H[f'rab{i+1}'])@gy(-.13+.02*math.sin(4*math.pi*ph-i),H[f'rab{i+1}'])
        du=.62;s.erro=0
        for q,J,cor in(('T',TR,'bacia'),('F',DI,'peito')):
            for l,sy,of in(('L',1,0 if q=='T' else .75),('R',-1,.5 if q=='T' else .25)): # passo lateral: tras-esq, frente-esq, tras-dir, frente-dir
                j=J[l];u=(ph+of)%1;meio=-1.98 if q=='T' else .92;amp=cy*du/2;o=X[cor]@V((j['o'][0],sy*Y,j['o'][1]));ox=o.x
                if u<du:
                    k=u/du;fx=meio+amp*(1-2*k);fz=0;sol=max(0,(k-.72)/.28)**1.5 # calcanhar sobe no fim do apoio
                    th=(.02+.62*k-.18 if q=='T' else -.18+.55*k)+(.35 if q=='T' else .55)*sol;td=.0;pit=.85*sol
                else:
                    k=(u-du)/(1-du);e=k*k*(3-2*k);fx=meio-amp+2*amp*e;fz=(.62 if q=='T' else .70)*math.sin(math.pi*k**.85)*(1-.35*k)
                    a0=(.46+.35 if q=='T' else .37+.55);a1=(-.16 if q=='T' else -.18);th=a0+(a1-a0)*e+(.10 if q=='T' else .85)*math.sin(math.pi*k)*(1-k*.6);pit=.85*(1-k)**2*(1)-.16*math.sin(math.pi*k)*k
                tz=j['t'][1]-s.sola[q+l]-.015 # altura do tornozelo no repouso
                dt=V((j['d'][0]-j['t'][0],0,j['d'][1]-j['t'][1]));tn=V((fx,sy*(Y-.06),CHAO+tz+fz))
                if pit>0:tn+= (V((dt.x,0,dt.z))*.75)-(M.Rotation(pit,3,'Y')@(dt*.75)) # gira sobre os dedos
                mt=V((j['t'][0]-j['p'][0],0,j['t'][1]-j['p'][1]));rs=ang((mt.x,mt.z));alvo=(math.pi/2+(-.22 if q=='T' else -.18))+th
                nm=mt.length;pn=tn-V((math.cos(alvo)*nm,0,-math.sin(alvo)*nm))
                a=V((j['c'][0]-j['o'][0],0,j['c'][1]-j['o'][1]));b=V((j['p'][0]-j['c'][0],0,j['p'][1]-j['c'][1]));dv=pn-o;dv.y=0;L=dv.length;mx=(a.length+b.length)*.995;s.erro=max(s.erro,L-mx)
                if L>mx:dv*=mx/L;L=mx
                L=max(L,abs(a.length-b.length)+.05);u_=dv.normalized();pl=V((1,0,.0)) if q=='T' else V((-1,0,-.2));pl=(pl-u_*pl.dot(u_)).normalized();c=(a.length**2+L*L-b.length**2)/(2*a.length*L);cn=o+u_*(a.length*c)+pl*(a.length*math.sqrt(max(0,1-c*c)));pr=o+dv
                A=lambda v:ang((v.x,v.z));D=lambda x,y_:(x-y_+math.pi)%(2*math.pi)-math.pi
                yo=lambda pt,yy:V((pt.x,yy,pt.z));RY_=[(f'{q}{l}0',(j['o'][0],sy*Y,j['o'][1]),D(A(cn-o),A(a)),o),(f'{q}{l}1',(j['c'][0],sy*Y,j['c'][1]),D(A(pr-cn),A(b)),yo(cn,o.y*.6+sy*Y*.4)),(f'{q}{l}2',(j['p'][0],sy*Y,j['p'][1]),D(alvo,rs),yo(pr,sy*(Y-.04))),(f'{q}{l}3',(j['t'][0],sy*Y,j['t'][1]),pit,yo(pr+(tn-pn),sy*(Y-.06)))]
                for nm_,o0,an,n0 in RY_:X[nm_]=rot(o0,an,n0)
        return X
    def aplica(s,f):
        if f not in s.q:return
        x,y,yaw,d,z,mao=s.q[f];X=s.pose(d,f/24.);A=np.array([np.array(X[b]) for b in s.B]);G=M.Translation((x,y,z))@M.Rotation(yaw+math.pi/2,4,'Z')@M.Scale(ESC,4)@M.Translation((.3,0,-CHAO));A=np.array(G)@A
        Pn=np.einsum('vb,bij,vj->vi',s.w,A[:,:3,:3],s.P)+s.w@A[:,:3,3];s.me.vertices.foreach_set('co',Pn.astype(np.float32).ravel());s.me.update();s.ob.update_tag();s.Pn=Pn
        F=s.eixos(Pn[s.Tt[:,0]],Pn[s.Tt[:,1]],Pn[s.Tt[:,2]]);r=(Pn[s.Tt]*s.bb[:,:,None]).sum(1);p=r[:,None]+np.einsum('nki,nij->nkj',s.loc,F)*ESC;s.cu.points.foreach_set('position',p.astype(np.float32).ravel());s.cu.update_tag();s.po.update_tag()
        C=G@X['pesc'];s.co.matrix_world=C
        if mao is not None:
            a,b=C@s.argola,V(mao);s.go.hide_render=False;pts=s.gc.splines[0].points
            for i,q in enumerate(pts):k=i/(len(pts)-1);w=a.lerp(b,k);w.z-=.07*4*k*(1-k)*(1+.12*math.sin(f/24*5))+0;q.co=(*w,1)
            s.gc.update_tag()
