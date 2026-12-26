"""Corpo de cavalo do centauro: tira pescoço, funde com a cintura humana, retopologiza, pesa nas 4 patas e assa. uso: python povos_cavalo.py"""
import sys,os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from povos_base import *
from povos_cabecas import capsula
import trimesh
E=.80; DZ=-.40; pv='centauro'; P,J=corpo(CORPOS[pv]); hip=J[IO['pelvis']]; DY=.47 # DY: quanto o tronco sobe
u2=lambda q:np.array([q[0]*E,(q[1]+1.2594)*E-DY,q[2]*E+DZ])
limpa(); r=bruto(TMP+'obja/725065.glb'); bpy.context.view_layer.update(); o=[x for x in r if x.name.startswith('BASE')][0]; V=np.array([o.matrix_world@x.co for x in o.data.vertices]); o.matrix_world.identity(); [bpy.data.objects.remove(x) for x in list(bpy.data.objects) if x!=o]
V=b2j(V)*[-1,1,-1]; V=np.stack([V[:,0]*E,(V[:,1]+1.2594)*E-DY,V[:,2]*E+DZ],1); poe(o,j2b(V)); so(o); b=bmesh.new(); b.from_mesh(o.data); bmesh.ops.remove_doubles(b,verts=b.verts,dist=.0002); b.to_mesh(o.data); b.free(); orig=o; orig.name='orig'
h=o.copy(); h.data=o.data.copy(); bpy.context.scene.collection.objects.link(h); h.data.materials.clear()
c0=u2([0,.62,.40]); n0=np.array([0,1.,.55]); n0/=np.linalg.norm(n0); corta(h,lambda X:(X-c0)@n0<0); maior(h); tapa(h)
N=normais(P,FC); t=malha('t',P+N*.0012,FC); corta(t,lambda X:(X[:,1]>hip[1]-.03)&(X[:,1]<hip[1]+.42)&(np.abs(X[:,0])<.24)); maior(t); tapa(t)
cin=J[IO['spine_02']]; ps=[h,t]
for q in(1,-1): A,B=capsula([.062*q,hip[1]+.02,-.012],u2([.10*q,.34,.30]),.112,.19); ps.append(malha('q',A,B))
A,B=capsula(cin+[0,-.02,0],u2([0,.38,.30]),.125,.20); ps.append(malha('a',A,B)); A,B=capsula(cin+[0,-.05,.0],u2([0,.05,.58]),.115,.17); ps.append(malha('b',A,B)); A,B=capsula(u2([0,.42,.25]),u2([0,.40,-.25]),.16,.15); ps.append(malha('c',A,B))
h=remalha(junta(ps),.0045); maior(h); V=b2j(verts(h)); F=faces(h); FF=FC[(P[FC][:,:,1]>hip[1]-.03).all(1)&(P[FC][:,:,1]<hip[1]+.42).all(1)]; am=trimesh.sample.sample_surface(trimesh.Trimesh(P+N*.0012,FF,process=False),500000,seed=1)[0]; tb=cKDTree(am)
dO=cKDTree(b2j(verts(orig))).query(V)[0]; dB=tb.query(V)[0]; w=ss(.015,.05,dO)*ss(.008,.05,dB); w=np.maximum(w,.9*ss(.24,.05,np.abs((V-c0)@n0))*ss(.008,.04,dB)); w=np.maximum(w,.95*ss(hip[1]+.085,hip[1]+.03,V[:,1])*(dO>.012)); V=suaviza(V,F,w,800)
g=(V-u2([0,-.12,-.78]))/np.array([.13,.16,.28]); V=suaviza(V,F,ss(1.2,.7,np.linalg.norm(g,axis=1)),1500) # ventre liso
poe(h,j2b(V)); dB=tb.query(V)[0]; topo=cin[1]+.03; lon=(dB>.004)|(V[:,1]<hip[1]+.05); dl=cKDTree(V[lon]).query(V)[0]; k=(dl<.02)&(V[:,1]<topo+.05); corta(h,lambda X:k); maior(h); V=b2j(verts(h)); F=faces(h); N2=normais(V,F)
l=h.copy(); l.data=h.data.copy(); bpy.context.scene.collection.objects.link(l); decima(l,9000); desdobra(l,66); print('##',len(V),len(faces(l)))
# mascaras: escuro, branco (meias), casco; textura original
im=next(x for x in orig.data.materials[0].node_tree.nodes if x.type=='BSDF_PRINCIPLED').inputs['Base Color'].links[0].from_node
while im.type!='TEX_IMAGE': im=im.inputs[0].links[0].from_node
im=im.image; A=np.empty(im.size[0]*im.size[1]*4,np.float32); im.pixels.foreach_get(A); A=A.reshape(im.size[1],im.size[0],4); lu=orig.data.uv_layers[0].data; Cv=np.zeros((len(orig.data.vertices),3))
for lp in orig.data.loops: q=lu[lp.index].uv; Cv[lp.vertex_index]=A[int(q[1]%1*(im.size[1]-1)),int(q[0]%1*(im.size[0]-1)),:3]
i=cKDTree(b2j(verts(orig))).query(V,3)[1]; C=Cv[i].mean(1); U=(V-[0,-DY,DZ])/E-[0,1.2594,0]; r1=ruido(U,6,3)-.5; r2=ruido(U,25,4)-.5
yc=-1.115+.02*r2-.05*(np.abs(U[:,2])>.9)*0; casco=ss(yc+.004,yc-.004,U[:,1]); baixo=ss(-.35,-.75,U[:,1]+r1*.15)
meia=ss(-.70,-.80,U[:,1]+r1*.25+r2*.06); marca=np.clip(baixo*.85+ss(.45,.62,U[:,1])*ss(.1,.0,np.abs(U[:,0]))*.7,0,1)
s1=np.stack([marca,meia*(1-casco),casco],1); man=ss(.02,.06,ruido(U,2.6,9)*.75+ruido(U,7,5)*.25-.56+.12*(U[:,1]<-.7)); s2=np.stack([marca*(1-man),np.maximum(man,ss(-.62,-.7,U[:,1]))*(1-casco),casco],1)
tor=np.clip((ruido(U,26,8)-.45)*3,0,1)*ss(-.5,.0,U[:,1]); s3=np.stack([np.maximum(marca*.8,.25*(1-tor)),tor*.8*(1-casco),casco],1)
from PIL import Image; tam=lambda a,t:np.asarray(Image.fromarray((np.clip(a,0,1)*255).astype(np.uint8)).resize((t,t),3))/255
nr=assa(l,[h],'NORMAL',1024,.012,8); ao=assa(l,[h],'AO',1024,.012,24)
cor_v(h,np.repeat(ss(.010,.004,cKDTree(trimesh.sample.sample_surface(trimesh.Trimesh(b2j(verts(orig)),faces(orig),process=False),600000,seed=2)[0]).query(V)[0])[:,None],3,1)); mk=assa(l,[h],'EMIT',1024,.012,1,atrib='c')[...,:1]; webp('cavalo_n.webp',np.stack([nr[...,0],nr[...,1],ao[...,0]],2),86)
for nm,sx in(('m',s1),('m1',s2),('m2',s3)): cor_v(h,sx); webp(f'cavalo_{nm}.webp',tam(assa(l,[h],'EMIT',1024,.012,1,atrib='c'),512),84)
# ossos
B=[('cv_garupa','pelvis',(0,.28,-.42))]
for s,x in(('l',1),('r',-1)):
    B+=[(f'cv_omb_{s}','pelvis',(.17*x,.12,.50)),(f'cv_cot_{s}',f'cv_omb_{s}',(.225*x,-.20,.40)),(f'cv_joe_{s}',f'cv_cot_{s}',(.235*x,-.62,.45)),(f'cv_bol_{s}',f'cv_joe_{s}',(.235*x,-1.04,.39)),(f'cv_cas_{s}',f'cv_bol_{s}',(.24*x,-1.15,.48)),
        (f'cv_qua_{s}','cv_garupa',(.19*x,.22,-.98)),(f'cv_sol_{s}',f'cv_qua_{s}',(.25*x,-.14,-.88)),(f'cv_jar_{s}',f'cv_sol_{s}',(.255*x,-.52,-1.27)),(f'cv_bot_{s}',f'cv_jar_{s}',(.25*x,-1.05,-1.35)),(f'cv_cat_{s}',f'cv_bot_{s}',(.255*x,-1.16,-1.27))]
for k in range(6): B.append((f'cv_rabo_{k}','cv_garupa' if k==0 else f'cv_rabo_{k-1}',(0,.50-.17*k-(.02 if k else 0),-1.24-.10*min(k,2)*.8)))
pos={n:u2(q) for n,_,q in B}; V=b2j(verts(l)); F=faces(l); N3=normais(V,F); iv,uv,tri=cantos(l); U=(V-[0,-DY,DZ])/E-[0,1.2594,0]
nb=63+len(B); W=np.zeros((len(V),nb)); ix={n:63+i for i,(n,_,_) in enumerate(B)}; sg=lambda a,b:(np.array(a,float),np.array(b,float))
def dseg(a,b): d=b-a; t=np.clip((U-a)@d/(d@d),0,1); return np.linalg.norm(U-a-t[:,None]*d,axis=1)
q={n:np.array(x,float) for n,_,x in B}; add=lambda i,d,r,m=1.: W.__setitem__((slice(None),i),W[:,i]+m*(r/np.maximum(d,.004))**5)
add(IO['pelvis'],dseg(*sg((0,.35,.45),(0,.15,-.25))),.40); add(ix['cv_garupa'],dseg(*sg((0,.2,-.45),(0,.3,-1.0))),.36)
for s,x in(('l',1),('r',-1)):
    m=ss(-.02,.05,U[:,0]*x)
    for a,b,rr in(('omb','cot',.15),('cot','joe',.13),('joe','bol',.09),('bol','cas',.08),('qua','sol',.21),('sol','jar',.15),('jar','bot',.09),('bot','cat',.08)): add(ix[f'cv_{a}_{s}'],dseg(q[f'cv_{a}_{s}'],q[f'cv_{b}_{s}']),rr,m*(1 if a not in('omb','qua') else .8))
    for a,z in(('cas',.12),('cat',.12)): p0=q[f'cv_{a}_{s}']; add(ix[f'cv_{a}_{s}'],dseg(p0,p0+[0,-.08,.06]),.085,m)
W[:,[ix[n] for n in ix if 'rabo' in n]]=0
# tronco humano por cima: pesos do corpo perto da cintura
cp=np.unique(FC[(P[FC][:,:,1]>hip[1]-.05).all(1)]); ref,w,off=amarra(V,P,3,cp); H=np.zeros((len(V),nb))
for a in range(3):
    for b in range(4): np.add.at(H,(np.arange(len(V)),SI[ref[:,a],b]),SW[ref[:,a],b]*w[:,a])
W/=np.maximum(W.sum(1,keepdims=True),1e-9); kh=ss(hip[1]-.02,hip[1]+.10,V[:,1])[:,None]; H[:,IO['thigh_l']]=0; H[:,IO['thigh_r']]=0; H/=np.maximum(H.sum(1,keepdims=True),1e-9); W=W*(1-kh)+H*kh
si=np.argsort(-W,1)[:,:4]; sw=np.take_along_axis(W,si,1); sw/=sw.sum(1,keepdims=True); qs=np.round(sw*255).astype(int); qs[:,0]+=255-qs.sum(1)
ed=np.sort(np.concatenate([F[:,[0,1]],F[:,[1,2]],F[:,[2,0]]]),1); ue,ct=np.unique(ed,axis=0,return_counts=True); bd=np.unique(ue[ct==1]); bd=V[bd[V[bd][:,1]>hip[1]]]; kS=1-ss(.0,.09,cKDTree(bd).query(V)[0]); print('##borda',bd.min(0).round(3),bd.max(0).round(3),hip.round(3))
fl=np.zeros_like(V)+[0,-.35,-1.]; pat=ss(-.05,-.25,U[:,1])[:,None]; fl=fl*(1-pat)+np.array([0,-1,-.1])*pat; fl-=N3*(fl*N3).sum(1,keepdims=True); fl/=np.maximum(np.linalg.norm(fl,axis=1,keepdims=True),1e-6)
co=.0035+.016*ss(-.86,-.98,U[:,1])*ss(.1,-.6,N3[:,2])+.006*ss(-.9,-1.0,U[:,1]); co*=ss(-1.115,-1.10,U[:,1])*ss(hip[1]+.16,hip[1]+.0,V[:,1]+.03*(1-ss(.0,.10,V[:,2]+.05)))
grava('cavalo',dict(rig=V.astype(np.float32),nor=np.round(N3*32767).astype(np.int16),ref=ref.astype(np.uint16),w=w.astype(np.float32),off=off.astype(np.float32),k=np.round(kS*255).astype(np.uint8),si=si.astype(np.uint8),sw=qs.astype(np.uint8),pelo=np.concatenate([np.round(fl*127),np.round(np.clip(co/.08,0,1)*127)[:,None]],1).astype(np.int8),rv=iv.astype(np.uint16),uv=uv.astype(np.float32),tri=tri.astype(np.uint16)),
  dict(ossos=[[n,p,[float(v) for v in pos[n]]] for n,p,_ in B],dy=DY,quadril=[float(v) for v in hip],topo=float(topo)))
bpy.ops.wm.save_as_mainfile(filepath=TMP+'final_cavalo.blend')
