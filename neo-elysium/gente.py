# pessoas em movimento: usa as mesmas poses dos robos (gait/stand), adaptadas ao esqueleto humano, sem keyframes (um gancho aplica a cada quadro)
import bpy,math,random
import numpy as np
from mathutils import Vector as V,Matrix as M,Quaternion as Q
import pessoas as P
from robo import ik,basis,T
RX,RY,RZ=[(lambda a,e=e:M.Rotation(a,3,e)) for e in'XYZ']
VIRA=RZ(math.pi) # a pessoa olha para -Y; o robo para +Y
TODOS=[]
def _aplica(cena,*a):
    f=cena.frame_current
    for g in TODOS:g.aplica(f)
class Gente:
    def __init__(s,nome,semente=1,fino=1.):
        for col in(bpy.data.materials,bpy.data.meshes,bpy.data.node_groups,bpy.data.images,bpy.data.curves,bpy.data.objects): # o MPFB apaga dados sem uso
            for d in col:
                if not d.use_fake_user and not d.library:d.use_fake_user=True
        b,obs=P.pessoa(nome,fino=fino);s.b=b;s.r=r=b.parent;s.obs=obs;s.nome=nome;s.q={};s.extra=[];s.rn=random.Random(semente);s.fase=s.rn.random()*9
        s.R={x.name:x.matrix_local.copy() for x in r.data.bones};s.ordem=[x.name for x in r.data.bones];s.pai={x.name:(x.parent.name if x.parent else None) for x in r.data.bones} # ordem pai->filho
        h=lambda n:s.R[n].translation.copy();s.h=h;s.quad=(h('upperleg01.L')+h('upperleg01.R'))/2;s.coxa=(h('lowerleg01.L')-h('upperleg01.L')).length;s.perna=(h('foot.L')-h('lowerleg01.L')).length;s.torn=h('foot.L').z
        s.bra=(h('lowerarm01.L')-h('upperarm01.L')).length;s.ant=(h('wrist.L')-h('lowerarm01.L')).length;s.ped=0
        dg=bpy.context.evaluated_depsgraph_get();zs=[]
        for o in obs:
            if o.type=='MESH' and any(k in o.name for k in('shoes','flats','boots')):
                e=o.evaluated_get(dg);m=e.to_mesh();zs+=[(o.matrix_world@v.co).z for v in m.vertices];e.to_mesh_clear()
        s.sola=min(zs) if zs else 0
        for pb in r.pose.bones:pb.rotation_mode='QUATERNION'
        s.dedos={}
        for l in'LR':
            mc=(h('finger5-1.'+l)-h('finger2-1.'+l))
            for f in(1,2,3,4,5):
                d=(s.R[f'finger{f}-2.{l}'].translation-s.R[f'finger{f}-1.{l}'].translation).normalized();n=d.cross(mc).normalized();n=n if n.z<0 else -n;s.dedos[f,l]=d.cross(n).normalized();s.dedos['n',l]=n if f==3 else s.dedos.get(('n',l),n);s.dedos['d',f,l]=d
            for f in(2,3,4,5):s.dedos['a',f,l]=Q().slerp(s.dedos['d',f,l].rotation_difference(s.dedos['d',3,l]),.72+.06*(f==2)).to_matrix()
        TODOS.append(s)
        if _aplica not in bpy.app.handlers.frame_change_pre:bpy.app.handlers.frame_change_pre.append(_aplica)
    def attach(s,o,osso,m=M()):o.rotation_mode='QUATERNION';s.extra.append((o,osso,m));return o
    def key(s,p,f):s.q[f]=dict(p)
    def aplica(s,f):
        if f not in s.q:return
        p=s.q[f];t=f/24.;r=s.r;h=s.h;W=T((p['x'],p['y'],p.get('z0',0)-s.sola),RZ(p.get('yaw',0))@VIRA)
        c=lambda m:VIRA.inverted()@m@VIRA;cv=lambda v:VIRA.inverted()@V(v) # do referencial do robo para o da pessoa
        tw,le=p.get('twist',0)*1.0,p.get('lean',.04);Dp=c(RZ(tw)@RY(p.get('tilt',0)*1.2)@RX(-le*.3));Dt=Dp@c(RZ(-tw*1.9+p.get('turn',0))@RX(-le*.8)@RY(p.get('side',0)-p.get('tilt',0)*1.6))
        fz=.108 # FOOTZ do robo
        pz=p['quad'] if 'quad' in p else s.quad.z-.022+(p.get('pz',.905)-.895)*1.0
        C=cv((p.get('sway',0),p.get('py',0),0))+V((0,s.quad.y,pz));D={};pos={};an={}
        lado={'E':'R','D':'L'} if cv((1,0,0)).x*h('foot.L').x>0 else {'E':'L','D':'R'}
        for n,l in lado.items():
            a,fr=p['feet'][n];q=c(fr);x0=cv(a);piso=x0.z-(a.z if hasattr(a,'z') else a[2])+a[2]-fz+s.torn;an[l]=(V((x0.x*.95,x0.y+s.quad.y+.0,piso)),q)
        for l in'LR':
            q_=C+Dp@(h('upperleg01.'+l)-s.quad);d=an[l][0]-q_;mx=(s.coxa+s.perna)*.997;hz=math.hypot(d.x,d.y)
            if d.length>mx:C.z-=(-d.z)-math.sqrt(max(mx*mx-hz*hz,0))
        for l in'LR':
            q_=C+Dp@(h('upperleg01.'+l)-s.quad);sx=1 if l=='L' else -1;sen=p.get('senta');k,a2=ik(q_,an[l][0],s.coxa,s.perna,V((sx*(p.get('abre',.10)),-1,.6 if sen else 0)))
            fo=V((sx*.10,-1,0));u0=h('lowerleg01.'+l)-h('upperleg01.'+l);l0=h('foot.'+l)-h('lowerleg01.'+l)
            D['upperleg01.'+l]=D['upperleg02.'+l]=gir(k-q_,u0,V((sx*.10,0,1)) if sen else fo);D['lowerleg01.'+l]=D['lowerleg02.'+l]=gir(a2-k,l0,fo);D['foot.'+l]=an[l][1]
        D['root']=Dp;esp=['spine05','spine04','spine03','spine02','spine01'];a_,b_=Dp.to_quaternion(),Dt.to_quaternion()
        for i,n in enumerate(esp):D[n]=a_.slerp(b_,(i+.6)/4.6).to_matrix()
        ly,lp=p.get('look',(0,0));hd=c(RZ(ly)@RX(lp+.02)@RY(p.get('nod',0)));hq=hd.to_quaternion()
        for n,k in(('neck01',.2),('neck02',.4),('neck03',.65)):D[n]=b_.slerp(hq,k).to_matrix()
        D['head']=hd
        # bracos: angulos em relacao ao tronco; mao pode ter alvo (m, referencial da pessoa de frente para +Y)
        for n,l in lado.items():
            sx=1 if l=='L' else -1;alvo=p.get('alvo',{}).get(n);u0=(h('lowerarm01.'+l)-h('upperarm01.'+l)).normalized();f0=(h('wrist.'+l)-h('lowerarm01.'+l)).normalized()
            if alvo is None:
                g=p.get('balanco',{}).get(n,0) # frente +, tras -
                ud=Dt@V((sx*.12,.03-.27*g,-1)).normalized();fd=Dt@V((sx*(.02-.05*max(g,0)),-.17-.36*g-.16*max(g,0),-1)).normalized()
            else:
                # posicao do ombro depois do tronco
                om=s._cadeia(C,D,'upperarm01.'+l);w=cv(alvo[0]);w=V((w.x,w.y,w.z+s.sola*0));e,w2=ik(om,w,s.bra,s.ant,cv(alvo[1]));ud=(e-om).normalized();fd=(w2-e).normalized()
            Du=(Dt@u0).rotation_difference(ud).to_matrix()@Dt;Df=(Du@f0).rotation_difference(fd).to_matrix()@Du
            D['upperarm01.'+l]=D['upperarm02.'+l]=Du;D['lowerarm01.'+l]=Df
            tor=alvo;pd=cv(tor[2]) if tor and len(tor)>2 and tor[2] else Dt@V((-sx,.45,0)) # para onde a palma olha
            n0=Df@s.dedos['n',l];n1=(pd-fd*pd.dot(fd));n0=n0-fd*n0.dot(fd);gi=math.atan2(fd.dot(n0.cross(n1)),n0.dot(n1)) if n1.length>.05 else 0;gi=max(-2.3,min(2.3,gi))
            D['lowerarm02.'+l]=M.Rotation(gi*.55,3,fd)@Df;Dw=M.Rotation(gi,3,fd)@Df;D['wrist.'+l]=Dw
            if tor and len(tor)>3:q=tor[3];ax=Dw@s.dedos[3,l];Dw=M.Rotation(q,3,ax)@Dw;D['wrist.'+l]=Dw
            cu=p.get('dedos',{}).get(n,1.)
            for f_ in(2,3,4,5):
                k0=(.26+.05*(f_-2))*cu
                for j,m_ in((1,1.),(2,2.1),(3,2.9)):D[f'finger{f_}-{j}.{l}']=Dw@M.Rotation(k0*m_,3,s.dedos[3,l])@s.dedos['a',f_,l]
            for j,m_ in((1,.12),(2,.3),(3,.55)):D[f'finger1-{j}.{l}']=Dw@M.Rotation(.6*m_*cu,3,s.dedos[1,l])
        # olhos: pequenos saltos; piscar
        kk=int((t+s.fase)/1.35);rr=random.Random(kk*7+int(s.fase*999));ey,ep=rr.uniform(-.16,.16),rr.uniform(-.06,.05)
        for l in'LR':D['eye.'+l]=hd@M.Rotation(ey,3,'Z')@M.Rotation(ep,3,'X')
        u=(t+s.fase*1.7)%(2.9+s.fase%1.7);pk=max(0,1-abs(u-.10)/.09)
        for l in'LR':
            if pk>0:D['orbicularis03.'+l]=hd@M.Rotation(P.PISCA*pk,3,'X')
        s._solta(C,D,W)
        for o,osso,m in s.extra:
            if osso.startswith('*'):o.location=(W@s.PM[osso[1:]]).translation+m.translation;o.rotation_quaternion=Q((0,0,1),p.get('yaw',0)+.06*math.sin(t*5));continue
            q=(W@s.PM[osso] if osso else W)@m;o.location=q.translation;o.rotation_quaternion=q.to_quaternion()
    def _cadeia(s,C,D,alvo):
        L_=[];n=alvo
        while n:L_.append(n);n=s.pai[n]
        PM=None;Dn=None
        for n in L_[::-1]:
            Dn=D.get(n,Dn);pi=s.pai[n];o=(C+Dn@(s.R[n].translation-s.quad)) if pi is None else PM@(s.R[pi].inverted()@s.R[n].translation);PM=M.Translation(o)@(Dn@s.R[n].to_3x3()).to_4x4()
        return PM.translation
    def _solta(s,C,D,W):
        s.r.matrix_world=W;PM={};DD={};pb=s.r.pose.bones
        for n in s.ordem:
            pi=s.pai[n];d=D.get(n,DD.get(pi,D['root']));DD[n]=d;R=s.R[n]
            if pi is None:o=C+d@(R.translation-s.quad);rep=R
            else:rep=PM[pi]@(s.R[pi].inverted()@R);o=rep.translation
            m=M.Translation(o)@(d@R.to_3x3()).to_4x4();PM[n]=m;bm=rep.inverted()@m;x=pb[n];x.rotation_quaternion=bm.to_quaternion()
            if pi is None:x.location=bm.translation
        s.PM=PM
def gir(d,d0,fr): # rotacao que leva o osso d0 (frente -Y) para d (frente fr)
    def B(d,f):d=d.normalized();x=d.cross(f).normalized();return M((x,d,x.cross(d))).transposed()
    return B(d,fr)@B(d0,V((0,-1,0))).inverted()
def anda(p): # transforma os bracos do robo em balanco natural
    p['balanco']={n:(p['hands'][n][0][1]-.05)/.20 for n in'ED'};return p
def sentado(t,alt=.46,fase=0,cruza=False,**k): # sentado numa cadeira; alt = altura do assento
    b=.004*math.sin(t*1.6+fase);p=dict(feet={'E':(V((-.11,.44,.108)),RZ(.10)),'D':(V((.13,.50,.108)),RZ(-.16))},quad=alt+.105,lean=.02+b,turn=.03*math.sin(t*.45+fase),twist=0,senta=True,look=(.18*math.sin(t*.5+fase),-.10+.04*math.sin(t*.8+fase)));p.update(k);return p
