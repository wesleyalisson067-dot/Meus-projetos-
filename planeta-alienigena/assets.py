import bpy, numpy as np, math
from common import *
rng=np.random.default_rng(5)
class M:  # mesh accumulator: verts, quads/tris, 'a' attribute, material index
    def __init__(s): s.v=[];s.f=[];s.a=[];s.m=[];s.n=0
    def add(s,v,f,a,mat=0):
        v=np.asarray(v,float).reshape(-1,3); f=np.asarray(f,int)
        if f.shape[1]==3: f=np.c_[f,-np.ones(len(f),int)-s.n]
        s.v.append(v); s.f.append(f+s.n); s.a.append(np.broadcast_to(np.asarray(a,float),(len(v),))); s.m.append(np.full(len(f),mat)); s.n+=len(v)
    def merge(s,o,off=0):
        s.v+=o.v
def build(name,m,mats,smooth=True):
    v=np.concatenate(m.v);f=np.concatenate(m.f);a=np.concatenate(m.a);mi=np.concatenate(m.m)
    tri=f[:,3]<0; cnt=np.where(tri,3,4); fl=f.reshape(-1); fl=fl[fl>=0]
    me=bpy.data.meshes.new(name); me.vertices.add(len(v)); me.vertices.foreach_set('co',v.astype(np.float32).ravel())
    me.loops.add(len(fl)); me.loops.foreach_set('vertex_index',fl.astype(np.int32)); me.polygons.add(len(f))
    st=np.r_[0,np.cumsum(cnt)[:-1]]; me.polygons.foreach_set('loop_start',st.astype(np.int32))
    for x in mats: me.materials.append(x)
    me.update(calc_edges=True); me.polygons.foreach_set('material_index',mi.astype(np.int32)); me.polygons.foreach_set('use_smooth',np.full(len(f),smooth))
    at=me.attributes.new('a','FLOAT','POINT'); at.data.foreach_set('value',a.astype(np.float32)); me.update(); return me
def tube(m,pts,rad,k=8,mat=0,a=None,cap=True):
    pts=np.asarray(pts,float);n=len(pts);rad=np.broadcast_to(rad,(n,)); T=np.gradient(pts,axis=0);T/=np.linalg.norm(T,axis=1)[:,None]+1e-9
    ref=np.array([.31,.95,.05]); U=np.cross(T,ref);U/=np.linalg.norm(U,axis=1)[:,None]+1e-9;W=np.cross(T,U);th=np.arange(k)/k*2*np.pi
    v=pts[:,None]+rad[:,None,None]*(np.cos(th)[None,:,None]*U[:,None]+np.sin(th)[None,:,None]*W[:,None])
    i=np.arange(n-1)[:,None]*k;j=np.arange(k)[None];q=np.stack([i+j,i+(j+1)%k,i+k+(j+1)%k,i+k+j],-1).reshape(-1,4)
    m.add(v,q,np.repeat(np.linspace(0,1,n) if a is None else a,k),mat)
def ico(sub):
    import bmesh; b=bmesh.new(); bmesh.ops.create_icosphere(b,subdivisions=sub,radius=1); v=np.array([x.co[:] for x in b.verts]); f=np.array([[x.index for x in p.verts] for p in b.faces]); b.free(); return v,f
# ---- materials
def mat(name): 
    x=bpy.data.materials.new(name); x.use_nodes=True; t=x.node_tree; t.nodes.clear(); return x,t,t.nodes,t.links
def rampn(N,L,fac,stops):
    r=N.new('ShaderNodeValToRGB'); e=r.color_ramp.elements
    while len(e)<len(stops): e.new(.5)
    for el,(p,c) in zip(e,stops): el.position=p; el.color=(*c,1)
    L.new(fac,r.inputs[0]); return r.outputs[0]
def noi(N,L,co,sc,det=6,rough=.55,dist=0):
    n=N.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value=sc;n.inputs['Detail'].default_value=det;n.inputs['Roughness'].default_value=rough;n.inputs['Distortion'].default_value=dist; L.new(co,n.inputs['Vector']); return n.outputs[0]
def mth(N,L,op,a,b=None,c=None,clamp=False):
    m=N.new('ShaderNodeMath'); m.operation=op; m.use_clamp=clamp
    for i,x in enumerate((a,b,c)):
        if x is None: continue
        if isinstance(x,(int,float)): m.inputs[i].default_value=x
        else: L.new(x,m.inputs[i])
    return m.outputs[0]
def mr(N,L,x,a,b,c=0,d=1):
    m=N.new('ShaderNodeMapRange'); m.interpolation_type='SMOOTHSTEP'; L.new(x,m.inputs[0])
    for i,v in enumerate((a,b,c,d)): m.inputs[i+1].default_value=v
    return m.outputs[0]
def mixc(N,L,f,a,b,mode='MIX'):
    m=N.new('ShaderNodeMix'); m.data_type='RGBA'; m.blend_type=mode
    for s,x in ((m.inputs[0],f),(m.inputs[6],a),(m.inputs[7],b)):
        if isinstance(x,(int,float)): s.default_value=x
        elif isinstance(x,tuple): s.default_value=(*x,1)
        else: L.new(x,s)
    return m.outputs[2]
def rockmat(name,cols,moss,mosslo=.55,scale=1.,strata=.5,mossn=.5,wetz=None,glow=None):
    x,t,N,K=mat(name); g=N.new('ShaderNodeNewGeometry'); co=g.outputs['Position']; sp=N.new('ShaderNodeSeparateXYZ');K.new(g.outputs['Normal'],sp.inputs[0]);nz=sp.outputs[2]
    pz=N.new('ShaderNodeSeparateXYZ');K.new(co,pz.inputs[0]);z=pz.outputs[2]
    n1=noi(N,K,co,.11*scale,8,.6); n2=noi(N,K,co,1.1*scale,9,.65); n3=noi(N,K,co,9*scale,5,.6)
    b=mth(N,K,'ADD',mth(N,K,'MULTIPLY',z,.055*scale),mth(N,K,'MULTIPLY',n1,1.6)); w=N.new('ShaderNodeTexNoise');w.noise_dimensions='1D';w.inputs['Scale'].default_value=3.;w.inputs['Detail'].default_value=7;K.new(b,w.inputs['W'])
    f=mth(N,K,'ADD',mth(N,K,'MULTIPLY',w.outputs[0],strata),mth(N,K,'MULTIPLY',n2,1-strata))
    c=rampn(N,K,f,cols); c=mixc(N,K,mr(N,K,n3,.3,.7,.35,0),c,(.02,.018,.02))
    ms=mth(N,K,'ADD',nz,mth(N,K,'MULTIPLY',mth(N,K,'ADD',n1,mth(N,K,'ADD',n2,-1.)),mossn*2)); mf=mr(N,K,ms,mosslo-.09,mosslo+.09)
    mc=rampn(N,K,mth(N,K,'ADD',mth(N,K,'MULTIPLY',n3,.6),mth(N,K,'MULTIPLY',n1,.4)),[(.3,moss[0]),(.5,moss[1]),(.68,moss[2])]); c=mixc(N,K,mf,c,mc)
    p=N.new('ShaderNodeBsdfPrincipled'); rough=.88
    if wetz is not None:
        wt=mr(N,K,mth(N,K,'ADD',z,mth(N,K,'MULTIPLY',n2,-.5)),wetz,wetz+.7,1,0); c=mixc(N,K,mth(N,K,'MULTIPLY',wt,.65),c,(.012,.012,.014)); K.new(mth(N,K,'SUBTRACT',.88,mth(N,K,'MULTIPLY',wt,.6)),p.inputs['Roughness'])
    else: p.inputs['Roughness'].default_value=rough
    K.new(c,p.inputs['Base Color']); bp=N.new('ShaderNodeBump');cdn=N.new('ShaderNodeCameraData');K.new(mr(N,K,cdn.outputs['View Distance'],14/scale,150/scale,.85,.06),bp.inputs['Strength']);bp.inputs['Distance'].default_value=.35/scale
    K.new(mth(N,K,'ADD',n2,mth(N,K,'MULTIPLY',n3,.22)),bp.inputs['Height']);K.new(bp.outputs[0],p.inputs['Normal'])
    if glow: 
        v=mr(N,K,mth(N,K,'ABSOLUTE',mth(N,K,'SUBTRACT',noi(N,K,co,.5*scale,4,.5,.6),.5)),0,.018,1,0); K.new(mixc(N,K,v,(0,0,0),glow),p.inputs['Emission Color']);K.new(mr(N,K,cdn.outputs['View Distance'],12,45,1.6,0),p.inputs['Emission Strength'])
    o=N.new('ShaderNodeOutputMaterial');K.new(p.outputs[0],o.inputs[0]);return x
def leafmat(name,c0,c1,tip,trans=.45,glow=None,gs=0,rough=.45):
    x,t,N,K=mat(name); a=N.new('ShaderNodeAttribute');a.attribute_name='a'; oi=N.new('ShaderNodeObjectInfo'); g=N.new('ShaderNodeNewGeometry')
    n=noi(N,K,g.outputs['Position'],1.3,2); f=mth(N,K,'ADD',mth(N,K,'MULTIPLY',oi.outputs['Random'],.55),mth(N,K,'MULTIPLY',n,.5),clamp=True)
    c=mixc(N,K,f,c0,c1); c=mixc(N,K,mr(N,K,a.outputs['Fac'],.55,1),c,tip); c=mixc(N,K,mr(N,K,a.outputs['Fac'],0,.35,.75,0),c,(.01,.015,.01))
    p=N.new('ShaderNodeBsdfPrincipled');K.new(c,p.inputs['Base Color']);p.inputs['Roughness'].default_value=rough
    tr=N.new('ShaderNodeBsdfTranslucent');K.new(mixc(N,K,1.,c,(1.6,1.6,1.1),'MULTIPLY'),tr.inputs[0]);m=N.new('ShaderNodeMixShader');m.inputs[0].default_value=trans;K.new(p.outputs[0],m.inputs[1]);K.new(tr.outputs[0],m.inputs[2])
    if glow: K.new(mixc(N,K,mr(N,K,a.outputs['Fac'],.6,1),(0,0,0),glow),p.inputs['Emission Color']);p.inputs['Emission Strength'].default_value=gs/(1-trans)
    o=N.new('ShaderNodeOutputMaterial');K.new(m.outputs[0],o.inputs[0]);return x
def capmat(name,c0,c1,rim,glow=None,gs=0):
    x,t,N,K=mat(name); a=N.new('ShaderNodeAttribute');a.attribute_name='a';tc=N.new('ShaderNodeTexCoord');co=tc.outputs['Object']
    v=N.new('ShaderNodeTexVoronoi');v.inputs['Scale'].default_value=3.2;K.new(co,v.inputs['Vector']);sp=mr(N,K,v.outputs[0],.16,.24,1,0);n=noi(N,K,co,2.2,7)
    c=mixc(N,K,mr(N,K,n,.3,.7),c0,c1);c=mixc(N,K,mth(N,K,'MULTIPLY',sp,.8),c,rim);c=mixc(N,K,mr(N,K,a.outputs['Fac'],.72,1),c,rim)
    p=N.new('ShaderNodeBsdfPrincipled');K.new(c,p.inputs['Base Color']);p.inputs['Roughness'].default_value=.42;p.inputs['Subsurface Weight'].default_value=0
    b=N.new('ShaderNodeBump');b.inputs['Strength'].default_value=.6;b.inputs['Distance'].default_value=.08;K.new(noi(N,K,co,9,6),b.inputs['Height']);K.new(b.outputs[0],p.inputs['Normal'])
    if glow: e=mth(N,K,'MAXIMUM',mth(N,K,'MULTIPLY',sp,.8),mr(N,K,a.outputs['Fac'],.72,1));K.new(mixc(N,K,e,(0,0,0),glow),p.inputs['Emission Color']);p.inputs['Emission Strength'].default_value=gs
    tr=N.new('ShaderNodeBsdfTranslucent');K.new(c,tr.inputs[0]);m=N.new('ShaderNodeMixShader');m.inputs[0].default_value=.3;K.new(p.outputs[0],m.inputs[1]);K.new(tr.outputs[0],m.inputs[2])
    o=N.new('ShaderNodeOutputMaterial');K.new(m.outputs[0],o.inputs[0]);return x
def gillmat(name,c0,c1,gs):
    x,t,N,K=mat(name);a=N.new('ShaderNodeAttribute');a.attribute_name='a';c=mixc(N,K,a.outputs['Fac'],c0,c1)
    p=N.new('ShaderNodeBsdfPrincipled');K.new(c,p.inputs['Base Color']);p.inputs['Roughness'].default_value=.6;K.new(c,p.inputs['Emission Color']);p.inputs['Emission Strength'].default_value=gs
    tr=N.new('ShaderNodeBsdfTranslucent');K.new(c,tr.inputs[0]);m=N.new('ShaderNodeMixShader');m.inputs[0].default_value=.4;K.new(p.outputs[0],m.inputs[1]);K.new(tr.outputs[0],m.inputs[2])
    o=N.new('ShaderNodeOutputMaterial');K.new(m.outputs[0],o.inputs[0]);return x
def crysmat(name,c,gs):
    x,t,N,K=mat(name);a=N.new('ShaderNodeAttribute');a.attribute_name='a';tc=N.new('ShaderNodeTexCoord');n=noi(N,K,tc.outputs['Object'],2.4,8,.65,1.2)
    p=N.new('ShaderNodeBsdfPrincipled');p.inputs['Base Color'].default_value=(*[.55+.45*q for q in c],1);p.inputs['Transmission Weight'].default_value=.82;p.inputs['IOR'].default_value=1.52;K.new(mr(N,K,n,.45,.8,.015,.22),p.inputs['Roughness'])
    fr=mr(N,K,mth(N,K,'ABSOLUTE',mth(N,K,'SUBTRACT',n,.5)),0,.03,1,.25);e=mth(N,K,'MULTIPLY',mr(N,K,a.outputs['Fac'],0,.9,1,.12),fr);K.new(mixc(N,K,e,(0,0,0),c),p.inputs['Emission Color']);p.inputs['Emission Strength'].default_value=gs
    b=N.new('ShaderNodeBump');b.inputs['Strength'].default_value=.12;b.inputs['Distance'].default_value=.05;K.new(n,b.inputs['Height']);K.new(b.outputs[0],p.inputs['Normal'])
    o=N.new('ShaderNodeOutputMaterial');K.new(p.outputs[0],o.inputs[0]);return x
def watermat(name,deep,shal,gs=0.,wave=.12):
    x,t,N,K=mat(name);g=N.new('ShaderNodeNewGeometry');mp=N.new('ShaderNodeMapping');mp.inputs['Scale'].default_value=(1,.55,1);K.new(g.outputs['Position'],mp.inputs[0]);n=mth(N,K,'ADD',noi(N,K,mp.outputs[0],.35,3),mth(N,K,'MULTIPLY',noi(N,K,mp.outputs[0],2.2,4),.22))
    a=N.new('ShaderNodeAttribute');a.attribute_name='a';c=mixc(N,K,a.outputs['Fac'],shal,deep);p=N.new('ShaderNodeBsdfPrincipled');K.new(c,p.inputs['Base Color']);p.inputs['Roughness'].default_value=.045;p.inputs['IOR'].default_value=1.33
    if gs: K.new(c,p.inputs['Emission Color']);p.inputs['Emission Strength'].default_value=gs
    b=N.new('ShaderNodeBump');b.inputs['Strength'].default_value=.55;b.inputs['Distance'].default_value=wave;K.new(n,b.inputs['Height']);K.new(b.outputs[0],p.inputs['Normal'])
    tp=N.new('ShaderNodeBsdfTransparent');tp.inputs[0].default_value=(.55,.9,.88,1);m=N.new('ShaderNodeMixShader');K.new(mr(N,K,a.outputs['Fac'],0,.55,.35,1),m.inputs[0]);K.new(tp.outputs[0],m.inputs[1]);K.new(p.outputs[0],m.inputs[2])
    o=N.new('ShaderNodeOutputMaterial');K.new(m.outputs[0],o.inputs[0]);return x
def barkmat(name,c0,c1,moss):
    return rockmat(name,[(.3,c0),(.6,c1),(.75,tuple(q*1.3 for q in c1))],moss,mosslo=.75,scale=3.,strata=.2,mossn=.7)
# ---- geometry
def rock(seed,sub=5,flat=.8):
    v,f=ico(sub); q=v.copy()
    for k in range(9):
        r=np.random.default_rng(seed*31+k); n=r.normal(size=3);n/=np.linalg.norm(n);d=.62+.25*r.random();s=q@n;q-=np.maximum(s-d,0)[:,None]*n*.93
    q*=(1+.22*noise(v,1.3,4,0,seed)+.09*(noise(v,3.1,6,1,seed)-.5)+.03*noise(v,11,4,0,seed))[:,None]; q[:,2]*=flat; m=M(); m.add(q,f,0); return m
def arch(seed,w=1,th=.3,n=260,k=120):
    m=M(); s=np.linspace(-.12,1.12,n); an=np.pi*(1-s); c=np.c_[w*np.cos(an),np.zeros(n),1.05*np.sin(an)]; c[:,2]=np.where((s<0)|(s>1),-np.abs(np.sin(an))*1.3,c[:,2]); c[:,1]+=.12*np.sin(s*5+seed)
    r=th*(1+.75*np.abs(2*s-1)**2.2); T=np.gradient(c,axis=0);T/=np.linalg.norm(T,axis=1)[:,None];Y=np.array([0,1.,0]);U=np.cross(T,Y);U/=np.linalg.norm(U,axis=1)[:,None];t=np.arange(k)/k*2*np.pi
    v=c[:,None]+r[:,None,None]*(np.cos(t)[None,:,None]*U[:,None]+1.15*np.sin(t)[None,:,None]*Y); nr=v-c[:,None]; vv=v.reshape(-1,3);nr=nr.reshape(-1,3)
    d=.62*noise(vv,2.2,6,0,seed)+.55*(noise(vv*[1,1,.45],3.6,8,1,seed)-.45)+.10*noise(vv*[.3,.3,1],14,4,0,seed); vv=vv+nr*d[:,None]
    i=np.arange(n-1)[:,None]*k;j=np.arange(k)[None];q=np.stack([i+j,i+k+j,i+k+(j+1)%k,i+(j+1)%k],-1).reshape(-1,4);m.add(vv,q,0);return m
def island(seed,sub=7):
    v,f=ico(sub);z=v[:,2];q=v.copy();rr=1+.45*noise(np.c_[v[:,:2],0*z],1.4,4,0,seed);q[:,:2]*=rr[:,None];lo=np.maximum(-z,0);up=np.maximum(z,0)
    taper=(1-lo)**.62;h=np.hypot(v[:,0],v[:,1])+1e-6;q[:,0]*=np.minimum(1,taper/h*1.02)*np.where(z<0,1,1);q[:,1]*=np.minimum(1,taper/h*1.02)
    q[:,2]=np.where(z>0,up**.6*.16+.10*noise(q*[1,1,0],2.2,5,0,seed),-lo*1.25-.55*lo*(noise(np.c_[q[:,:2]*1.0,0*z],3.2,6,1,seed)-.4))
    side=np.where(z<.25,1,0)*np.minimum(1,(.25-np.minimum(z,.25))*4);d=.30*(noise(q*[1,1,.5],2.7,8,1,seed)-.45)+.12*noise(q*[.4,.4,1],7,5,0,seed);q[:,:2]*=(1+d*side)[:,None];m=M();m.add(q,f,0);return m
def leafset(m,P,Dn,L,W,mat,droop=.25,seg=2):
    n=len(P);Dn=Dn/np.linalg.norm(Dn,axis=1)[:,None];S=np.cross(Dn,rng.normal(size=(n,3)));S/=np.linalg.norm(S,axis=1)[:,None]+1e-9
    L=np.broadcast_to(L,(n,))[:,None];W=np.broadcast_to(W,(n,))[:,None];mid=P+Dn*L*.45;tip=P+Dn*L;tip[:,2]-=L[:,0]*droop
    v=np.stack([P,mid-S*W,tip,mid+S*W],1).reshape(-1,3);q=np.arange(4*n).reshape(-1,4);m.add(v,q,np.tile([.35,.6,1,.6],n),mat)
def branches(m,p,d,l,r,dep,tips,spread,up,k=8):
    n=5;pts=[p];dd=d.copy()
    for i in range(n): dd=dd+rng.normal(size=3)*.10+np.array([0,0,up*.06]);dd/=np.linalg.norm(dd);pts.append(pts[-1]+dd*l/n)
    tube(m,pts,np.linspace(r,r*.72,n+1),k,0)
    if dep==0: tips.append((pts[-1],dd));return
    c=2 if rng.random()<.7 else 3
    for i in range(c):
        o=np.cross(dd,rng.normal(size=3));o/=np.linalg.norm(o);nd=dd*math.cos(spread)+o*math.sin(spread);branches(m,pts[-1],nd,l*(.78+.12*rng.random()),r*.68,dep-1,tips,spread,up,max(4,k-1))
def umbrella(seed,dep=7,nl=70):
    global rng;rng=np.random.default_rng(seed);m=M();tips=[];s=np.linspace(0,1,14);x=.5*np.sin(s*4+seed);pts=np.c_[x-x[0],.4*np.sin(s*3+2*seed)-.4*math.sin(2*seed),s*4.2-.4]
    tube(m,pts,.34*(1+1.6*np.exp(-s*9))*(1-.35*s),18,0)
    for i in range(7): a=i/7*6.28+rng.random();t=np.linspace(0,1,8);tube(m,np.c_[np.cos(a)*t*1.7,np.sin(a)*t*1.7,.45*(1-t)**2-.25*t-.05],.17*(1-t*.8),7,0)
    for i in range(5):
        a=i/5*6.28+rng.random()*.6;d=np.array([math.cos(a)*.8,math.sin(a)*.8,.75]);branches(m,pts[-1],d/np.linalg.norm(d),1.25,.17,dep-3,tips,.52,.6)
    for p,d in tips:
        n=nl;o=rng.normal(size=(n,3))*[.42,.42,.13];D=o*[1,1,1.5]+[0,0,.35];leafset(m,p+o,D,.26+.2*rng.random(n),.055,1,.2)
    return m
def shroom(seed,flat=.35,stem=5.,R=2.6):
    r=np.random.default_rng(seed);m=M();s=np.linspace(0,1,24);b=.7*r.normal(size=2);pts=np.c_[b[0]*s**2,b[1]*s**2,s*stem-.3];tube(m,pts,.30*R/2.6*(1+1.7*np.exp(-s*7)+.9*np.maximum(s-.75,0)*3),20,0)
    top=pts[-1];nr,k=42,128;u=np.linspace(0,1,nr);th=np.arange(k)/k*2*np.pi;UU,TT=np.meshgrid(u,th,indexing='ij');wob=1+.10*np.sin(TT*3+seed)*UU+.05*np.sin(TT*7+2*seed)*UU**2+.02*np.sin(TT*23)*UU**3
    rad=UU*R*wob;zt=R*flat*(1-UU**2.4)+R*.10*np.sin(TT*2+seed)*UU**2-.0*UU;V=np.stack([np.cos(TT)*rad,np.sin(TT)*rad,zt],-1)+top;i=np.arange(nr-1)[:,None]*k;j=np.arange(k)[None];q=np.stack([i+j,i+k+j,i+k+(j+1)%k,i+(j+1)%k],-1).reshape(-1,4);m.add(V,q,UU.ravel(),1)
    g=84;tg=np.arange(g)/g*2*np.pi;uu=np.linspace(.1,.985,14)
    ug,tt=np.meshgrid(uu,tg,indexing='xy');w=1+.10*np.sin(tt*3+seed)*ug+.05*np.sin(tt*7+2*seed)*ug**2;rr=ug*R*w;zz=R*flat*(1-ug**2.4)+R*.10*np.sin(tt*2+seed)*ug**2-.02;dp=R*.20*np.sin(np.pi*np.clip(ug,0,1))**.7+.01
    A=np.stack([np.cos(tt)*rr,np.sin(tt)*rr,zz],-1)+top;B=A.copy();B[...,2]-=dp;v=np.stack([A,B],2).reshape(-1,3);n=len(uu);i=np.arange(g)[:,None]*n*2;j=np.arange(n-1)[None]*2;q=np.stack([i+j,i+j+2,i+j+3,i+j+1],-1).reshape(-1,4);m.add(v,q,np.repeat(ug.ravel(),2),2)
    for i in range(26):  # hanging threads from the rim
        a=r.random()*6.28;w=1+.10*np.sin(a*3+seed)+.05*np.sin(a*7+2*seed);l=(.3+r.random())*R*.35;t=np.linspace(0,1,6);p=np.c_[np.full(6,math.cos(a)*R*w*.97),np.full(6,math.sin(a)*R*w*.97),R*.10*math.sin(a*2+seed)-l*t]+top;tube(m,p,.012*R/2.6+.02*(t>.9),5,2)
    return m
def fern(seed,nf=13,L=1.2):
    r=np.random.default_rng(seed);m=M()
    for i in range(nf):
        a=i*2.4+r.random()*.5;l=L*(.65+.5*r.random());e=.75+.5*r.random();t=np.linspace(0,1,24);R=l*(t*.8);z=l*(e*t-1.05*e*t**2.3);p=np.c_[np.cos(a)*R,np.sin(a)*R,z];tube(m,p,.009*L*(1-.8*t)+.001,4,0,t*.3)
        T=np.gradient(p,axis=0);T/=np.linalg.norm(T,axis=1)[:,None];S=np.array([-math.sin(a),math.cos(a),0])
        for sd in(-1,1):
            tt=np.linspace(.12,.99,34);P=np.stack([np.interp(tt,t,p[:,q]) for q in range(3)],1);TT=np.stack([np.interp(tt,t,T[:,q]) for q in range(3)],1);w=l*.27*np.sin(np.pi*tt**.75)**.8+.01
            d=S*sd*.9+TT*.55;d/=np.linalg.norm(d,axis=1)[:,None];tip=P+d*w[:,None];tip[:,2]-=w*.28;mid=P+d*w[:,None]*.4;h=TT*(l*.0145);v=np.stack([P,mid-h,tip,mid+h],1).reshape(-1,3);m.add(v,np.arange(len(v)).reshape(-1,4),np.stack([tt*0+.3,.4+.2*tt,.6+.4*tt,.4+.2*tt],1).ravel(),0)
    return m
def broad(seed,nl=11,L=.9,wd=.22):
    r=np.random.default_rng(seed);m=M()
    for i in range(nl):
        a=i*2.4+r.random()*.6;l=L*(.6+.6*r.random());e=.5+.8*r.random();n,k=14,7;t=np.linspace(0,1,n);R=l*t*.85;z=l*(e*t-.95*e*t**2.2);w=l*wd*np.sin(np.pi*np.clip(t*.93+.04,0,1)**.8);s=np.linspace(-1,1,k)
        c=np.c_[np.cos(a)*R,np.sin(a)*R,z];S=np.array([-math.sin(a),math.cos(a),0]);v=c[:,None]+S*(w[:,None]*s)[...,None];v[...,2]+=w[:,None]*(np.abs(s)*.55)+.012*l*np.sin(t*38)[:,None]*np.abs(s)
        i0=np.arange(n-1)[:,None]*k;j=np.arange(k-1)[None];m.add(v,np.stack([i0+j,i0+j+1,i0+k+j+1,i0+k+j],-1).reshape(-1,4),(np.repeat(t,k)*.6+.25*np.tile(np.abs(s),n)+.2),0)
    return m
def grass(seed,n=900,S=1.4,L=.34):
    r=np.random.default_rng(seed);m=M();P=np.c_[r.uniform(-S,S,(n,2)),np.full(n,-.12)];P=P[np.hypot(P[:,0],P[:,1])<S];n=len(P);a=r.random(n)*6.28;l=L*(.4+r.random(n)*.9);b=l*(.2+.6*r.random(n));w=.008+.006*r.random(n);D=np.c_[np.cos(a),np.sin(a),0*a];S_=np.c_[-np.sin(a),np.cos(a),0*a]*w[:,None];V=[]
    ts=[0,.4,.75]; 
    for t in ts: c=P+D*(b*t*t)[:,None]+np.c_[0*l,0*l,(l+.12)*t*(1-.25*t)];V+=[c-S_*(1-t*.7),c+S_*(1-t*.7)]
    c=P+D*b[:,None]+np.c_[0*l,0*l,(l+.12)*.78];V.append(c);v=np.stack(V,1);o=np.arange(n)[:,None]*7
    q=np.concatenate([o+[0,1,3,2],o+[2,3,5,4]]);m.add(v,q,np.tile([.2,.2,.5,.5,.75,.75,1],n),0);v2=v[:,4:7].reshape(-1,3);m.add(v2,np.arange(len(v2)).reshape(-1,3),np.tile([.75,.75,1],n),0);return m
def crystal(seed,n=11,sp=.55):
    r=np.random.default_rng(seed);m=M()
    for i in range(n):
        k=6;a=r.random()*6.28;tl=(i/n)**.7*sp*1.4;h=(1.25-.85*i/n)*(.7+.6*r.random())*2.;w=h*(.10+.05*r.random());D=np.array([math.cos(a)*math.sin(tl),math.sin(a)*math.sin(tl),math.cos(tl)]);U=np.cross(D,[.3,.9,.1]);U/=np.linalg.norm(U);W=np.cross(D,U);b=np.array([math.cos(a),math.sin(a),0])*tl*.35
        th=np.arange(k)/k*2*np.pi+r.random();rd=w*(.8+.4*r.random(k));ring=lambda z,s:b+D*z+(np.cos(th)*rd*s)[:,None]*U+(np.sin(th)*rd*s)[:,None]*W
        A=ring(-.3,.75);B=ring(h*.8,1.);B=B+D*(r.random(k)*.10*h)[:,None];T=b+D*h*1.05+U*w*.3*r.normal()
        for j in range(k):
            j2=(j+1)%k;m.add([A[j],A[j2],B[j2],B[j]],[[0,1,2,3]],[0,0,.85,.85]);m.add([B[j],B[j2],T],[[0,1,2]],[.85,.85,1])
    return m
def bulbs(seed,n=9):
    r=np.random.default_rng(seed);m=M();v,f=ico(3)
    for i in range(n):
        a=r.random()*6.28;h=.35+r.random()*.9;b=.15+.35*r.random();t=np.linspace(0,1,12);p=np.c_[np.cos(a)*b*t**2+.2*r.normal()*0,np.sin(a)*b*t**2,h*np.sin(t*2.0)/1.0];tube(m,p,.012*(1-.5*t),6,0,t*.4);s=.045+.05*r.random();m.add(v*[s,s,s*1.35]+p[-1]-[0,0,s],f,.5+.5*v[:,2]*-1*.5+.25,1)
    return m
def vine(p,q,sag,seed,r0=.05,leaves=60):
    r=np.random.default_rng(seed);global rng;rng=r;m=M();t=np.linspace(0,1,60);P=np.asarray(p)[None]*(1-t)[:,None]+np.asarray(q)[None]*t[:,None];P[:,2]-=sag*4*t*(1-t);P+=.12*np.c_[noise(P,.8,3,0,seed),noise(P,.8,3,0,seed+3),noise(P,.8,3,0,seed+5)]*4*r0*8
    tube(m,P,r0*(1+.3*np.sin(t*50)),8,0)
    for s in range(2): ph=t*40+s*3;tube(m,P+r0*1.3*np.c_[np.cos(ph),np.sin(ph)*.4,np.sin(ph)],r0*.35,5,0)
    if leaves: 
        i=r.integers(0,60,leaves);leafset(m,P[i],r.normal(size=(leaves,3))+[0,0,-1.2],.22+.2*r.random(leaves),.05,1,.3)
    for i in r.integers(3,57,14): l=.5+r.random()*2.2;tt=np.linspace(0,1,8);tube(m,P[i]+np.c_[.06*np.sin(tt*6),0*tt,-l*tt],.017,5,0)
    return m
# ==== áreas novas: recife (8), lava (9), flores (10)
def lavamat(name):
    x,t,N,K=mat(name);g=N.new('ShaderNodeNewGeometry');co=g.outputs['Position'];a=N.new('ShaderNodeAttribute');a.attribute_name='a'
    n=noi(N,K,co,.10,6,.55,1.5);n2=noi(N,K,co,.9,7,.6);vm=N.new('ShaderNodeVectorMath');vm.operation='ADD';sc_=N.new('ShaderNodeVectorMath');sc_.operation='SCALE';sc_.inputs['Scale'].default_value=3.2;nt=N.new('ShaderNodeTexNoise');nt.inputs['Scale'].default_value=.35;nt.inputs['Detail'].default_value=5;K.new(co,nt.inputs['Vector']);K.new(nt.outputs[1],sc_.inputs[0]);K.new(co,vm.inputs[0]);K.new(sc_.outputs[0],vm.inputs[1])
    v=N.new('ShaderNodeTexVoronoi');v.feature='DISTANCE_TO_EDGE';v.inputs['Scale'].default_value=.42;K.new(vm.outputs[0],v.inputs['Vector'])
    crack=mr(N,K,v.outputs[0],.0,.11,1,0);flow=mr(N,K,mth(N,K,'ADD',n,mth(N,K,'MULTIPLY',a.outputs['Fac'],.10)),.56,.80)
    h=mth(N,K,'ADD',mth(N,K,'MULTIPLY',crack,.62),mth(N,K,'MULTIPLY',flow,.62));h=mth(N,K,'MULTIPLY',h,mr(N,K,n2,.25,.7,.65,1.1),clamp=True)
    c=rampn(N,K,h,[(.10,(0,0,0)),(.34,(.22,.008,.001)),(.62,(.75,.075,.005)),(.96,(1.,.34,.05))]);p=N.new('ShaderNodeBsdfPrincipled');p.inputs['Base Color'].default_value=(.014,.011,.012,1);p.inputs['Roughness'].default_value=.5;K.new(c,p.inputs['Emission Color']);p.inputs['Emission Strength'].default_value=3.4
    b=N.new('ShaderNodeBump');b.inputs['Strength'].default_value=.8;b.inputs['Distance'].default_value=.5;K.new(mth(N,K,'SUBTRACT',mth(N,K,'MULTIPLY',n2,.6),mth(N,K,'MULTIPLY',h,.7)),b.inputs['Height']);K.new(b.outputs[0],p.inputs['Normal'])
    o=N.new('ShaderNodeOutputMaterial');K.new(p.outputs[0],o.inputs[0]);return x
def streams(x):  # lava escorrendo no vulcão: usa o atributo 'a' do relevo
    t=x.node_tree;N,K=t.nodes,t.links;p=next(n for n in N if n.type=='BSDF_PRINCIPLED');a=N.new('ShaderNodeAttribute');a.attribute_name='a';g=N.new('ShaderNodeNewGeometry')
    h=mth(N,K,'MULTIPLY',a.outputs['Fac'],mr(N,K,noi(N,K,g.outputs['Position'],.05,7,.65),.3,.62,.45,1.15),clamp=True);K.new(rampn(N,K,h,[(.12,(0,0,0)),(.38,(.4,.015,.002)),(.70,(.9,.10,.008)),(.98,(1,.38,.06))]),p.inputs['Emission Color']);p.inputs['Emission Strength'].default_value=3.0
def coral(seed,plane=False,dep=6,L0=.42,r0=.085,sp=.5):
    r=np.random.default_rng(seed);m=M()
    def go(p,d,l,rad,k):
        n=4;pts=[p]
        for i in range(n):
            d=d+r.normal(size=3)*.12*([1,.12,1] if plane else [1,1,1])+[0,0,.05];d=d/np.linalg.norm(d);pts.append(pts[-1]+d*l/n)
        a=1-k/dep;tube(m,pts,np.linspace(rad,rad*.8,n+1)*(1 if k else np.array([1,1,1.05,.9,.35])),7 if k>1 else 5,0,np.linspace(.36+.5*a,.36+.5*a+.5/dep+(.12 if k==0 else 0),n+1).clip(0,1))
        if k==0: return
        for q in range(2 if r.random()<.75 else 3):
            o=np.array([r.choice((-1,1)),0,0.]) if plane else np.cross(d,r.normal(size=3));o/=np.linalg.norm(o);s=sp*r.uniform(.6,1.25);nd=d*math.cos(s)+o*math.sin(s);go(pts[-1],nd/np.linalg.norm(nd),l*r.uniform(.76,.95),rad*.78,k-1)
    for i in range(3 if plane else 5):
        a=i*2.1+r.random();go(np.array([.05*math.cos(a),.05*math.sin(a),-.1]),np.array([.5*math.cos(a),0 if plane else .5*math.sin(a),1.]),L0,r0,dep-1)
    return m
def sponge(seed,n=9):
    r=np.random.default_rng(seed);m=M()
    for i in range(n):
        a=r.random()*6.28;d=.42*r.random()**.6*1.2;h=.5+1.1*r.random();w=.09+.08*r.random();t=np.r_[np.linspace(0,1,12),1.02,.99,.7,.3];wd=np.r_[.65+.45*np.linspace(0,1,12)**.8,1.02,.78,.70,.5]*w
        lean=np.array([math.cos(a),math.sin(a)])*(.15+.5*d);p=np.c_[math.cos(a)*d+lean[0]*t*h,math.sin(a)*d+lean[1]*t*h,t*h-.12];k=22;th=np.arange(k)/k*2*np.pi;rr=wd[:,None]*(1+.07*np.sin(th*7)[None]+.10*noise(np.c_[np.cos(th),np.sin(th),0*th],1.5,3,0,seed+i)[None])
        v=np.stack([p[:,0:1]+rr*np.cos(th),p[:,1:2]+rr*np.sin(th),np.repeat(p[:,2:3],k,1)],-1);nn=len(t);i0=np.arange(nn-1)[:,None]*k;j=np.arange(k)[None];m.add(v,np.stack([i0+j,i0+(j+1)%k,i0+k+(j+1)%k,i0+k+j],-1).reshape(-1,4),np.repeat(np.r_[np.linspace(.4,.85,12),1,.9,.3,.0],k),0)
    return m
def brain(seed):
    v,f=ico(6);m=M();n=noise(v,2.4,3,0,seed)*9+noise(v,6,2,0,seed)*2;g=np.sin(n*2.6);q=v*(1+.045*g+.18*noise(v,1.1,3,0,seed))[:,None];q[:,2]=np.maximum(q[:,2],-.3)*.75;m.add(q,f,.6+.4*g,0);return m
def anemone(seed,n=95):
    r=np.random.default_rng(seed);m=M()
    for i in range(n):
        a=i*2.4;d=.34*math.sqrt((i+.5)/n);h=.5+.35*r.random();t=np.linspace(0,1,9);o=.25+1.1*d;c=.12*np.sin(t*5+r.random()*6);p=np.c_[math.cos(a)*(d+o*t**1.7)+c*t,math.sin(a)*(d+o*t**1.7)-c*t,h*t*(1.2-.4*t)];tube(m,p,.022*(1-.35*t)+.018*(t>.95),6,0,.3+.7*t**1.5)
    return m
def kelp(seed,h=9.):
    global rng;r=rng=np.random.default_rng(seed);m=M()
    for i in range(4):
        a=r.random()*6.28;t=np.linspace(0,1,40);hh=h*r.uniform(.6,1.);p=np.c_[.5*math.cos(a)+.5*np.sin(t*5+a)*t,.5*math.sin(a)+.4*np.cos(t*4+a)*t,hh*t-.3];tube(m,p,.035*(1-.6*t),5,0,.4+.3*t);k=r.integers(2,40,130);leafset(m,p[k],r.normal(size=(130,3))*[1,1,.3]+[0,0,.55],.75*r.uniform(.6,1.2,130),.085,0,.12)
    return m
def flower(seed,npt=9,stem=4.,R=1.5,cup=.55,layers=2):
    r=np.random.default_rng(seed);m=M();s=np.linspace(0,1,22);b=r.normal(size=2)*.28*stem*.5;pts=np.c_[b[0]*s**2,b[1]*s**2,s*stem-.2];tube(m,pts,.075*R/1.5*(1+1.2*np.exp(-s*8)-.25*s),12,0,.45+.2*s);top=pts[-1]
    for i in range(5):
        a=i*2.4+r.random();z=stem*(.08+.13*i);l=R*r.uniform(.7,1.15);n,k=12,5;t=np.linspace(0,1,n);q=np.linspace(-1,1,k);w=l*.17*np.sin(np.pi*(t*.94+.03)**.8);c=np.c_[np.cos(a)*l*t*.8,np.sin(a)*l*t*.8,z+l*(.75*t-.8*t**2.2)]+np.r_[b*(z/stem)**2,0];S_=np.array([-math.sin(a),math.cos(a),0]);v=c[:,None]+S_*(w[:,None]*q)[...,None];v[...,2]+=w[:,None]*np.abs(q)*.6;i0=np.arange(n-1)[:,None]*k;j=np.arange(k-1)[None];m.add(v,np.stack([i0+j,i0+j+1,i0+k+j+1,i0+k+j],-1).reshape(-1,4),np.repeat(.4+.4*t,k),0)
    for L_ in range(layers):
        Rl=R*(1-.27*L_);cu=cup+.35*L_
        for i in range(npt):
            a=(i+.5*L_)/npt*2*np.pi+r.normal()*.05;n,k=18,11;t=np.linspace(0,1,n);q=np.linspace(-1,1,k);l=Rl*r.uniform(.92,1.08);w=l*(2.3/npt)*np.sin(np.pi*np.clip(t*.80+.10,0,1)**1.15)**.8;rad=l*(t*.95);z=l*(cu*t**.8*1.1-(.55+.2*r.random())*t**2.6)
            c=np.c_[np.cos(a)*rad,np.sin(a)*rad,z]+top;S_=np.array([-math.sin(a),math.cos(a),0]);v=c[:,None]+S_*(w[:,None]*q)[...,None];v[...,2]+=(w[:,None]*q**2*.38)+(.030*l*np.sin(q*9+i)[None]*t[:,None]**3)+.012*l*np.cos(q*np.pi*4)[None]*t[:,None];i0=np.arange(n-1)[:,None]*k;j=np.arange(k-1)[None]
            m.add(v,np.stack([i0+j,i0+j+1,i0+k+j+1,i0+k+j],-1).reshape(-1,4),np.repeat(.30+.70*t,k),1)
    for i in range(70):
        a=i*2.4;d=.26*R*math.sqrt((i+.5)/70);h=R*(.18+.16*(1-d/(.26*R))+.06*r.random());t=np.linspace(0,1,5);p=np.c_[np.cos(a)*d*(.7+.6*t),np.sin(a)*d*(.7+.6*t),h*t]+top;tube(m,p,.010*R+.020*R*(t>.8),5,2,.2+.8*t)
    return m
def carpet(seed,n=230,S=1.35,h=.42):
    r=np.random.default_rng(seed);m=M();P_=r.uniform(-S,S,(n,2));P_=P_[np.hypot(*P_.T)<S];n=len(P_);H=h*r.uniform(.55,1.25,n);tp=np.c_[P_+r.normal(size=(n,2))*.05,H];b=np.c_[P_,np.full(n,-.1)];w=np.array([.006,0,0]);m.add(np.stack([b-w,b+w,tp+w,tp-w],1).reshape(-1,3),np.arange(4*n).reshape(-1,4),.5,0)
    for q in range(6):
        a=q/6*2*np.pi+r.random(n)*.2;l=.060*r.uniform(.7,1.3,n);D=np.c_[np.cos(a),np.sin(a),.35+0*a];S_=np.c_[-np.sin(a),np.cos(a),0*a];mi=tp+D*(l*.6)[:,None];e=tp+D*l[:,None]*[1,1,.6];m.add(np.stack([tp,mi-S_*(l*.42)[:,None],e,mi+S_*(l*.42)[:,None]],1).reshape(-1,3),np.arange(4*n).reshape(-1,4),np.tile([.36,.8,1,.8],n),1)
    return m
