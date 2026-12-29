"""Cabeças de fera: funde a cabeça do animal ao pescoço do corpo do povo (remalha), abre a boca, retopologiza, assa e grava a peça.
uso: python povos_cabecas.py <povo> [so_forma]"""
import sys,os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from povos_base import *
rx=lambda a:np.array([[1,0,0],[0,math.cos(a),-math.sin(a)],[0,math.sin(a),math.cos(a)]])
ry=lambda a:np.array([[math.cos(a),0,math.sin(a)],[0,1,0],[-math.sin(a),0,math.cos(a)]])
rz=lambda a:np.array([[math.cos(a),-math.sin(a),0],[math.sin(a),math.cos(a),0],[0,0,1]])
G=math.radians
from povos_base import _j
# origem: ponto do modelo entre os olhos (coord. crua do jogo); vira/pitch/rola; esc; pos: onde esse ponto cai em relacao ao olho humano
CAB={
'leonino':dict(f='obja/84d56e6c.glb',cru=1,partes=['Object_7'],origem=(0,90.125,-38.79),esc=.98,pitch=2,pos=(0,.035,.02),corte=((0,.02,-.13),(0,.45,1)),meio=1,
   enche=[((0,-.05,-.10),(0,-.26,-.13),.09,.108),((0.017,-0.11,-0.13),(0.11,-0.235,-0.12),0.065,0.045),((-0.017,-0.11,-0.13),(-0.11,-0.235,-0.12),0.065,0.045)]),
'chacal':dict(f='obja/b21b97.glb',partes=['Object_2'],origem=(.376,8.66,4.69),esc=.105,giro=-14,pitch=8,pos=(0,.03,.0),corte=((0,.0,-.12),(0,.75,1)),meio=1,
   enche=[((0,-.045,-.085),(0,-.25,-.125),.063,.08)]),
'lupino':dict(f='obja/7a7b3f.glb',partes=None,origem=(.18,-6.49,-102.765),esc=.82,giro=0,pitch=4,pos=(0,.03,.01),corte=((0,-.12,-.05),(0,1,.35)),meio=1,
   enche=[((0,-.05,-.09),(0,-.25,-.13),.09,.105),((0.017,-0.11,-0.12),(0.11,-0.235,-0.12),0.065,0.045),((-0.017,-0.11,-0.12),(-0.11,-0.235,-0.12),0.065,0.045)]),
'minotauro':dict(f='dl/bull_head/bull_head.gltf',partes=None,origem=(.004,.275,.02),esc=1.18,pitch=-14,pos=(0,-.01,.03),corte=((0,-.10,-.13),(0,.9,.6)),meio=0,
   enche=[((0,-.06,-.10),(0,-.32,-.13),.108,.14),((0.022,-0.1,-0.15),(0.15,-0.27,-0.13),0.085,0.06),((-0.022,-0.1,-0.15),(-0.15,-0.27,-0.13),0.085,0.06),((0,-.10,-.15),(0,-.30,-.17),.08,.09)]),
'draconato':dict(f='obja/e590e148.glb',partes=['Plane.001_DragonMain_0'],origem=(0,.9,1.2),esc=.14,pitch=0,pos=(0,.03,.02),corte=((0,.0,-.14),(0,.5,1)),meio=0,enche=[((0,-.04,-.09),(0,-.25,-.125),.075,.09)]),
}
def capsula(a,b,ra,rb,n=20):
    a,b=np.array(a,float),np.array(b,float); V=[];F=[]; d=(b-a);L=np.linalg.norm(d);d/=L; u=np.cross(d,[1,0,0]);u/=np.linalg.norm(u);w=np.cross(d,u); an=[]
    for t in np.linspace(-90,0,7): an.append((a+d*ra*math.sin(G(t)),ra*math.cos(G(t))))
    for t in np.linspace(0,90,7): an.append((b+d*rb*math.sin(G(t)),rb*math.cos(G(t))))
    for c,r in an: V+=[c+max(r,1e-4)*(u*math.cos(k*2*math.pi/n)+w*math.sin(k*2*math.pi/n)) for k in range(n)]
    for i in range(len(an)-1):
        for k in range(n): q=[i*n+k,i*n+(k+1)%n,(i+1)*n+(k+1)%n,(i+1)*n+k]; F+=[[q[0],q[1],q[2]],[q[0],q[2],q[3]]]
    F+=[[0,k+1,k] for k in range(1,n-1)]; m=(len(an)-1)*n; F+=[[m,m+k,m+k+1] for k in range(1,n-1)]; return np.array(V),np.array(F)
def fonte(povo,olho):
    """cabeça do animal já no lugar (coord. do jogo), com material original"""
    c=CAB[povo]; r=bruto(TMP+c['f'],c['partes']); 
    for o in [o for o in bpy.data.objects if o not in r]: bpy.data.objects.remove(o)
    if not c['partes']: r=[max(r,key=lambda o:len(o.data.vertices))]; [bpy.data.objects.remove(o) for o in list(bpy.data.objects) if o not in r]
    o=r[0]; V=verts(o) if c.get('cru') else np.array([o.matrix_world@x.co for x in o.data.vertices]); o.matrix_world.identity(); o.parent=None
    V=b2j(V)-np.array(c['origem']); M=rx(-G(c['pitch']))@ry(G(c.get('giro',0)))@rz(G(c.get('rola',0))); V=V@M.T*c['esc']; V=V+olho+np.array(c['pos']); poe(o,j2b(V)); so(o); b=bmesh.new(); b.from_mesh(o.data); bmesh.ops.remove_doubles(b,verts=b.verts,dist=.0004); b.to_mesh(o.data); b.free(); return o,c
def altar(povo):
    P,J=corpo(CORPOS[povo]); return P,J,(J[IO['eye_l']]+J[IO['eye_r']])/2
def meio(o):
    """fica com o lado +x e espelha"""
    b=bmesh.new();b.from_mesh(o.data); bmesh.ops.bisect_plane(b,geom=b.verts[:]+b.edges[:]+b.faces[:],plane_co=(0,0,0),plane_no=(1,0,0),clear_inner=True); b.to_mesh(o.data);b.free(); return aplica(o,'MIRROR',use_axis=(True,False,False),use_clip=True,merge_threshold=.0008)
def fundir(povo,vox=.0022,tronco=True):
    P,J,olho=altar(povo); o,c=fonte(povo,olho); pc,n=np.array(c['corte'][0])+olho,np.array(c['corte'][1]); n=n/np.linalg.norm(n)
    corta(o,lambda V:(V-pc)@n>0); maior(o); 
    if c['meio']: meio(o)
    if povo=='minotauro': # tira os chifres da estátua (entram chifres com variação no jogo)
        corta(o,lambda V:~((np.abs(V[:,0])>.088)&(V[:,1]-olho[1]>.022-(np.abs(V[:,0])-.088)*.0))); maior(o)
    orig=o.copy(); orig.data=o.data.copy(); bpy.context.scene.collection.objects.link(orig); orig.name='orig'
    o.data.materials.clear(); tapa(o); ps=[o]
    for a,b,ra,rb in c['enche']: V,F=capsula(np.array(a)+olho,np.array(b)+olho,ra,rb); ps.append(malha('c',V,F))
    N=normais(P,FC); t=malha('t',P+N*.0015,FC); hy=J[IO['neck_01']][1]+.02; corta(t,lambda V:(V[:,1]<hy)&(V[:,1]>hy-.6)&(np.abs(V[:,0])<.27*CORPOS[povo]['escala'])); maior(t); tapa(t); ps.append(t)
    h=remalha(junta(ps),vox); maior(h); V=b2j(verts(h)); F=faces(h); import scipy.spatial as sp
    ov=b2j(verts(orig)); dO=cKDTree(ov).query(V)[0]; dB=cKDTree(P[np.unique(FC)]+N[np.unique(FC)]*.0015).query(V)[0]; e=CORPOS[povo]['escala']
    prof=(V-pc)@n; w=np.maximum(ss(.012,.03,dO)*ss(.012,.05,dB),ss(.05,.0,np.abs(prof))*.9*(V[:,1]<olho[1]+.12)); w=w*(np.abs(V[:,0])<.15*e)
    V=suaviza(V,F,w,int(420*(.0022/vox)**2)+20); poe(h,j2b(V)); return h,orig,c,P,J,olho
# medidas relativas ao olho humano (m): linha da boca (z,y) do canto para a ponta; pivo da mandibula (y,z); fecha = graus p/ fechar no repouso
D3=dict(
leonino=dict(boca=((.04,-.115),(.14,-.122)),pivo=(-.05,-.05),fecha=26,corta=0,olho=(.0615,.031,.031,.0185),nariz=(0,-.035,.155,.021),orelha=((.085,.085,-.075),(.055,.085,.0)),dente=1.15),
chacal=dict(boca=((.02,-.073),(.105,-.060)),pivo=(-.045,-.06),corta=1,olho=(.0385,.030,.0075,.0125),fecha=3,nariz=(0,-.010,.129,.019),orelha=((.055,.06,-.095),(-.02,.1,0)),dente=.75),
lupino=dict(boca=((.03,-.113),(.13,-.106)),pivo=(-.055,-.06),corta=1,olho=(.044,-.017,.0255,.0155),fecha=3.6,nariz=(0,-.066,.143,.02),orelha=((.078,.018,-.05),(.02,.08,0)),dente=1.05),
minotauro=dict(boca=((.02,-.104),(.085,-.120)),pivo=(-.06,-.07),corta=1,olho=(.064,.012,-.010,.019),fecha=2.6,nariz=(0,-.075,.105,.03),orelha=((.09,.035,-.075),(.1,.0,0)),dente=0),
)
def linha(d,z): (a,b),(c,e)=d['boca']; return b+(e-b)*(z-a)/(c-a)
def mascaras(povo,d,R,N):
    """R=pos relativa ao olho. devolve marca,claro,pele,boca,pelo(m)"""
    x=np.abs(R[:,0]);y=R[:,1];z=R[:,2]; n1=ruido(R,45,1)-.5; n2=ruido(R,140,2)-.5; r=n1*.6+n2*.4; ex,ey,ez,er=d['olho']; de=np.linalg.norm(np.stack([x-ex,y-ey,z-ez],1),axis=1); nz=np.array(d['nariz']); dn=np.linalg.norm((np.stack([x,y,z],1)-nz[:3])*[.9,1.05,1],axis=1)
    db=np.abs(y-linha(d,z)); zc=d['boca'][0][0]; labio=ss(.0036,.0018,db)*ss(zc-.004,zc+.012,z) if d['corta'] else 0*x
    o,dr=np.array(d['orelha'][0]),np.array(d['orelha'][1]); L=np.linalg.norm(dr); t=(np.stack([x,y,z],1)-o)@(dr/L)/L; on=ss(.05,.35,t)*(z<ez-.02)*(np.linalg.norm(np.stack([x,y,z],1)-o-dr*.6,axis=1)<L*1.25); dentro=on*ss(-.05,.45,N[:,2]*.8+N[:,0]*np.sign(R[:,0])*(.3 if povo!='minotauro' else -.2))
    pele=np.maximum.reduce([ss(nz[3]*1.1,nz[3]*.8,dn+r*.006),labio,ss(er*1.32,er*1.08,de+r*.002)]); boca=0*x
    if povo=='lupino':
        claro=np.maximum(ss(.0,.022,-.052-y+z*.10+r*.035)*ss(-.13,-.02,z),ss(.03,.012,np.hypot(x-.03,y-.012)+r*.02)*.7); claro=np.maximum(claro,dentro*.75); marca=np.maximum(ss(.035,-.015,x-.012-r*.05)*ss(-.055,.0,y+.35*z*0+r*.03),ss(-.05,-.11,z+r*.04)*ss(-.12,-.02,y)); marca=np.maximum(marca,on*(1-dentro)*.8)*(1-claro)
        comp=.0045+.012*ss(.09,.02,z)*ss(.03,-.02,y+z*.0)+.006*ss(.05,-.02,z)+.026*ss(.0,-.09,z)*ss(.09,.0,y)+.014*ss(-.08,-.15,y)*ss(.02,-.05,z)
    elif povo=='minotauro':
        claro=np.maximum(ss(.052,.085,z+r*.02)*(1-pele),ss(er*2.1,er*1.4,de+r*.008)*.8); marca=np.maximum(ss(.03,.09,y+r*.05)*ss(.09,.02,x)*ss(.05,.0,z),ss(-.06,-.14,z+r*.06)*.8)*(1-claro); comp=.0025+.004*ss(.03,-.05,z)+.022*ss(.045,.085,y+r*.02)*ss(.085,.05,x)
    elif povo=='leonino':
        claro=np.maximum.reduce([ss(.02,.0,y+.035+r*.02)*ss(.03,.06,z),ss(.0,.03,-.115-y+r*.03),ss(.032,.016,np.hypot(x-ex,y-ey+.022)+r*.01)*.55,ss(.03,.014,np.hypot(x-ex+.008,y-ey-.03)+r*.012)*.4,dentro*.8]); marca=np.maximum(on*(1-dentro),ss(.011,.004,np.abs(x-(.04-(ey-y)*.25))+r*.004)*ss(.03,.0,ey-y)*ss(-.05,-.0,ey-y+.0)*0)*(1-claro); comp=.003+.006*ss(.08,.0,z)+.010*ss(.0,-.09,z)
    else:
        claro=np.maximum.reduce([ss(.012,-.004,y+.018-z*.05+r*.02)*ss(-.055,-.03,z+r*.01),ss(.011,.007,np.hypot(x-.025,y-.053)+r*.004),ss(-.085,-.10,y+r*.01)*ss(.06,.035,x)*ss(-.10,-.05,z),dentro*.55])*(y<.06+.2*dentro); marca=0*x; comp=.0022+.0035*ss(.05,-.05,z)
    comp=comp*(1-pele)*(1-.75*on)*(1-.5*dentro); return marca,claro*(1-pele),pele,boca,comp
def dentes(d,meia):
    """dentes+lingua: V,F,uv-cor(tipo 0 marfim 1 lingua),mandibula(0/1). meia(z)=meia largura do focinho"""
    V=[];F=[];C=[];M=[]; k=d['dente']; za,zb=d['boca'][0][0],d['boca'][1][0]
    def cone(p,h,r,s,curva=0,ach=1.):
        n=7; b=len(V)
        for i,(t,q) in enumerate(((0,1),(.35,.9),(.7,.55),(.92,.22))):
            for a in range(n): V.append([p[0]+r*q*math.cos(a*2*math.pi/n)*ach,p[1]+s*h*t,p[2]+r*q*math.sin(a*2*math.pi/n)-curva*t*t]);C.append(t);M.append(s>0)
        V.append([p[0],p[1]+s*h,p[2]-curva]);C.append(1);M.append(s>0)
        for i in range(3):
            for a in range(n): q=[b+i*n+a,b+i*n+(a+1)%n,b+(i+1)*n+(a+1)%n,b+(i+1)*n+a]; F.extend([[q[0],q[2],q[1]],[q[0],q[3],q[2]]] if s>0 else [[q[0],q[1],q[2]],[q[0],q[2],q[3]]])
        for a in range(n): q=[b+3*n+a,b+3*n+(a+1)%n,b+4*n]; F.append([q[0],q[2],q[1]] if s>0 else q)
    if k:
        for s in(-1,1): # -1 de cima aponta para baixo
            zf=zb-(.010 if s<0 else .015); y0=-s*.0045
            for i in range(3):
                for l in(-1,1): z=zf-.0012*i*i; cone([l*(.0030+.0044*i)*k,linha(d,z)+y0,z],.0075*k,.0026*k,s,.001)
            zc=zf-(.013 if s<0 else .006)*k; w=max(meia(zc)-.0115,.011)
            for l in(-1,1): cone([l*w,linha(d,zc)+y0,zc],(.019 if s<0 else .017)*k,.0052*k,s,.006*k)
            for i in range(5):
                z=zc-.016*k-i*.0115*k
                if z<za+.004: break
                w=max(meia(z)-.013,.011)
                for l in(-1,1): cone([l*w,linha(d,z)+y0,z],(.008+.0022*(i%3))*k,.0052*k,s,.001,.5)
    # lingua
    b=len(V); n=8; m=9; zt=zb-.018; zr=za-.03
    for i in range(m+1):
        t=i/m; z=zr+(zt-zr)*t; w=(.55*max(meia(z),.02))*(1-.55*t**4)*(math.sqrt(max(0,1-t**6)) if t<1 else 0)+.001
        for a in range(n+1): q=a/n*2-1; V.append([q*w,linha(d,max(z,za))-.0075+.004*(1-q*q)-.0015*(1-min(1,abs(q)*5)),z]);C.append(-1);M.append(True)
    for i in range(m):
        for a in range(n): q=[b+i*(n+1)+a,b+i*(n+1)+a+1,b+(i+1)*(n+1)+a+1,b+(i+1)*(n+1)+a]; F+=[[q[0],q[2],q[1]],[q[0],q[3],q[2]]]
    return np.array(V),np.array(F),np.array(C),np.array(M)
def final(povo):
    d=D3[povo]; bpy.ops.wm.open_mainfile(filepath=TMP+f'alta_{povo}.blend'); z=np.load(TMP+f'alta_{povo}.npz'); P,J,olho=z['P'],z['J'],z['olho']; h=max([o for o in bpy.data.objects if o.type=='MESH' and o.name!='orig' and not o.name.startswith('orig')],key=lambda o:len(o.data.vertices)); [bpy.data.objects.remove(o) for o in list(bpy.data.objects) if o!=h]; h.data.materials.clear(); e=CORPOS[povo]['escala']; c=CAB[povo]
    pc,n=np.array(c['corte'][0])+olho,np.array(c['corte'][1]); n=n/np.linalg.norm(n); yn,yH=J[IO['neck_01']][1],J[IO['Head']][1]
    # aspereza esculpida do lobo: tira os planos duros
    V=b2j(verts(h)); F=faces(h); 
    if povo=='lupino': R=V-olho; de=np.linalg.norm(np.stack([np.abs(R[:,0])-d['olho'][0],R[:,1]-d['olho'][1],R[:,2]-d['olho'][2]],1),axis=1); dn=np.linalg.norm(R-np.array(d['nariz'][:3]),axis=1); V=suaviza(V,F,.95*ss(.018,.035,de)*ss(.02,.035,dn)*ss(.11,.07,R[:,1]+.0)*(.35+.65*ss(.0,-.02,R[:,2]-.09)),45); poe(h,j2b(V))
    # esporão da garganta do chacal
    if povo=='chacal': R=V-olho; k=(np.abs(R[:,0])<.05)&(R[:,1]<-.10)&(R[:,1]>-.18); lz=-.008+(R[:,1]+.10)*.55-R[:,0]**2*6; V[k,2]=np.minimum(R[k,2],lz[k])+olho[2]; R=V-olho; V=suaviza(V,F,ss(.075,.045,np.linalg.norm(R-[0,-.135,-.025],axis=1)),500); poe(h,j2b(V))
    # orelhas do minotauro
    if povo=='minotauro':
        ps=[h]
        for s in(1,-1):
            U,T=[],[]; o,dr=np.array(d['orelha'][0]),np.array([.155,-.012,-.01])
            for i in range(15):
                t=i/14; w=.036*math.sin(math.pi*min(1,.12+t*.88)**.75)+.001
                for a in range(16): g=a/16*2*math.pi; U.append(olho+(o-[.03,0,0]+dr*t+np.array([0,w*math.cos(g)-.02*t*t,(w*.55*math.sin(g) if math.sin(g)<0 else .003-w*.28*math.sin(g))]))*[s,1,1])
            for i in range(14):
                for a in range(16): q=[i*16+a,i*16+(a+1)%16,(i+1)*16+(a+1)%16,(i+1)*16+a]; T+=[[q[0],q[1],q[2]],[q[0],q[2],q[3]]]
            T+=[[0,a+1,a] for a in range(1,15)]+[[224,224+a,225+a] for a in range(1,15)]; ps.append(malha('ore',U,T))
        h=remalha(junta(ps),.0024); maior(h); V=b2j(verts(h)); R=V-olho; q=np.abs(np.abs(R[:,0])-.09)<.03; V=suaviza(V,faces(h),q*ss(.05,.03,np.hypot(R[:,1]-.03,R[:,2]+.075)),14); poe(h,j2b(V))
    if d['corta']: # fenda da boca
        (za,_),(zb,_)=d['boca']; U=[];zs=np.linspace(za,zb+.12,14)
        for k,z0 in enumerate(zs):
            for q in(-1,1):
                for l in(-1,1): U.append(olho+[l*.12,linha(d,min(z0,zb+.02))+q*(.0009 if k else .0002),z0])
        T=[]
        for k in range(13): a=k*4;b=a+4; T+=[[a,a+1,b+1],[a,b+1,b],[a+2,b+2,b+3],[a+2,b+3,a+3],[a,b,b+2],[a,b+2,a+2],[a+1,a+3,b+3],[a+1,b+3,b+1]]
        T+=[[0,2,3],[0,3,1],[52,53,55],[52,55,54]]; k=malha('fenda',U,T); aplica(h,'BOOLEAN',operation='DIFFERENCE',object=k,solver='EXACT'); bpy.data.objects.remove(k); aplica(h,'TRIANGULATE')
    # corta o colar junto ao corpo
    import trimesh; cab=np.unique(RV[(UVC[:,0]>.64)&(UVC[:,1]>.1486)&(UVC[:,1]<.83)]).astype(int); cp=np.setdiff1d(np.unique(FC),cab); ok=np.zeros(len(P),bool); ok[cp]=1; Nb=normais(P,FC); FF=FC[ok[FC].all(1)]; am=trimesh.sample.sample_surface(trimesh.Trimesh(P+Nb*.0015,FF[P[FF][:,0,1]>yn-.5],process=False),700000,seed=1)[0]; V=b2j(verts(h)); dB=cKDTree(am).query(V)[0]; prof=(V-pc)@n; lon=(dB>.0042)&(V[:,1]>yn-.32)&(np.abs(V[:,0])<.2*e)|(prof>.0)|(V[:,1]>yn+.03); dl=cKDTree(V[lon]).query(V)[0]; mant=dl<.014; corta(h,lambda V:mant); maior(h); V=b2j(verts(h)); F=faces(h); N=normais(V,F)
    ed=np.sort(np.concatenate([F[:,[0,1]],F[:,[1,2]],F[:,[2,0]]]),1); u,ct=np.unique(ed,axis=0,return_counts=True); bd=np.unique(u[ct==1]); bd=V[bd[V[bd][:,1]<yn+.1]]; print('##borda',(bd[:,1].min()-yn).round(3),(bd[:,1].max()-yn).round(3)); print('##alta',len(V),len(F))
    l=h.copy(); l.data=h.data.copy(); bpy.context.scene.collection.objects.link(l); R=V-olho; de=np.linalg.norm(np.stack([np.abs(R[:,0])-d['olho'][0],R[:,1]-d['olho'][1],R[:,2]-d['olho'][2]],1),axis=1); imp=np.clip(.15+.75*ss(.05,.02,de)+.7*ss(d['nariz'][3]*2,d['nariz'][3],np.linalg.norm(R-np.array(d['nariz'][:3]),axis=1))+.5*(R[:,2]>.03),0,1)
    decima(l,6500); print('##baixa',len(faces(l)))
    ma,cl,pe,_,_=mascaras(povo,d,R,N); interno=(np.abs(R[:,1]-linha(d,R[:,2]))<.0024)&(R[:,2]>d['boca'][0][0]-.002)&(np.abs(N[:,1])>.8) if d['corta'] else None
    if interno is not None:
        fx=(np.abs(R[:,1]-linha(d,R[:,2]))>.004)&(np.abs(R[:,1]-linha(d,R[:,2]))<.012); zs=np.arange(d['boca'][0][0]-.004,.16,.004); hw=np.array([np.percentile(np.abs(R[fx&(np.abs(R[:,2]-q)<.003)][:,0]),90) if (fx&(np.abs(R[:,2]-q)<.003)).sum()>5 else 0 for q in zs]); zm=zs[hw>.012].max(); interno&=(np.abs(R[:,0])<np.interp(R[:,2],zs,hw)-.0055)&(R[:,2]<zm-.004)
    if povo=='leonino': # boca do original: rosa da textura
        o2=bruto(TMP+c['f'],c['partes'])[0]; Vo=b2j(verts(o2))-np.array(c['origem']); Vo=Vo@rx(-G(c['pitch'])).T*c['esc']+np.array(c['pos']); im=next(x for x in o2.data.materials[0].node_tree.nodes if x.type=='TEX_IMAGE').image; A=np.empty(im.size[0]*im.size[1]*4,np.float32); im.pixels.foreach_get(A); A=A.reshape(im.size[1],im.size[0],4); lu=o2.data.uv_layers[0].data; Cv=np.zeros((len(Vo),3))
        for lp in o2.data.loops: q=lu[lp.index].uv; Cv[lp.vertex_index]=A[int(q[1]%1*(im.size[1]-1)),int(q[0]%1*(im.size[0]-1)),:3]
        Cv=Cv[cKDTree(Vo).query(R)[1]]; rosa=ss(.12,.3,Cv[:,0]-1.6*Cv[:,1])*(R[:,2]>.02)*(R[:,1]<-.05); pe=np.maximum(pe,rosa); interno=rosa>.4; [bpy.data.objects.remove(x) for x in list(bpy.data.objects) if x not in(h,l)]
    aplica(l,'TRIANGULATE'); Fl=faces(l); Vl=b2j(verts(l)); fc=(Vl[Fl].mean(1)-olho); fn=np.cross(Vl[Fl[:,1]]-Vl[Fl[:,0]],Vl[Fl[:,2]]-Vl[Fl[:,0]]); fn/=np.maximum(np.linalg.norm(fn,axis=1,keepdims=True),1e-9)
    din=(np.abs(fc[:,1]-linha(d,fc[:,2]))<.0055)&(fc[:,2]>d['boca'][0][0]-.004)&(np.abs(fn[:,1])>.6)&((fn[:,1]*(linha(d,fc[:,2])-fc[:,1]))>0) if d['corta'] else rosa[cKDTree(R).query(fc)[1]]>.35
    desdobra2(l,din)
    cl=np.where(interno,1,cl); pe=np.where(interno,1,pe); ma=np.where(interno,0,ma); cor_v(h,np.stack([ma,cl,pe],1))
    nr=assa(l,[h],'NORMAL',1024,.006,8); ao=assa(l,[h],'AO',1024,.006,24); mk=assa(l,[h],'EMIT',1024,.006,1,atrib='c'); from PIL import Image; tam=lambda a,t:np.asarray(Image.fromarray((np.clip(a,0,1)*255).astype(np.uint8)).resize((t,t),3))/255
    webp(f'cab_{povo}_n.webp',np.stack([nr[...,0],nr[...,1],ao[...,0]],2),86); webp(f'cab_{povo}_m.webp',tam(mk,512),84)
    # malha final
    V=b2j(verts(l)); F=faces(l); N=normais(V,F); R=V-olho; iv,uv,tri=cantos(l); prof=(V-pc)@n; yy=V[:,1]
    wH=np.maximum(ss(yn+.02*e,yH+.03*e,yy),ss(-.05,.005,prof)); db=cKDTree(bd).query(V)[0]; wN=ss(.0,.09,db)*ss(yn-.10*e,yn+.02*e,yy); kS=(1-ss(.0,.10,db))*(1-ss(-.03,.01,prof))
    ref,w,off=amarra(V,P,3,cp); W=np.zeros((len(V),70))
    for a in range(3):
        for b in range(4): np.add.at(W,(np.arange(len(V)),SI[ref[:,a],b]),SW[ref[:,a],b]*w[:,a])
    W*=((1-wH)*(1-wN))[:,None]; W[:,IO['neck_01']]+=(1-wH)*wN
    za=d['boca'][0][0]; dd=linha(d,R[:,2])-R[:,1]; py,pz=d['pivo']; wj=np.where(R[:,2]>za,(dd>0)*1.,ss(pz+.0,za,R[:,2])*ss(-.012,.03,dd)); wj=wj*ss(-.22,-.17,R[:,1]) if povo!='leonino' else wj*ss(-.24,-.19,R[:,1])
    o,dr=np.array(d['orelha'][0]),np.array(d['orelha'][1]); L=np.linalg.norm(dr); Rx=np.abs(R)*[1,0,0]+R*[0,1,1]; t=(Rx-o)@(dr/L)/L; wo=ss(-.05,.3,t)*(np.linalg.norm(Rx-o-dr*.6,axis=1)<L*1.3)*(R[:,2]<d['olho'][2]-.02)
    W[:,IO['jaw']]+=wH*wj; H=wH*(1-wj); W[:,63]+=H*wo*(R[:,0]>0); W[:,64]+=H*wo*(R[:,0]<=0); W[:,IO['Head']]+=H*(1-wo)
    si=np.argsort(-W,1)[:,:4]; sw=np.take_along_axis(W,si,1); sw/=sw.sum(1,keepdims=True); qs=np.round(sw*255).astype(int); qs[:,0]+=255-qs.sum(1)
    ma,cl,pe,_,co=mascaras(povo,d,R,N)
    if povo=='leonino': co*=1-np.clip(rosa[cKDTree(b2j(verts(h))).query(V)[1]]*3,0,1)
    elif d['corta']: co*=ss(.0025,.006,np.abs(dd)+.05*(R[:,2]<za-.004))
    if d['corta']: dentroB=(np.abs(dd)<.0045)&(np.abs(N[:,1])>.55)&(R[:,2]>za-.004)&(np.abs(R[:,0])<np.interp(R[:,2],zs,hw)-.004)&(R[:,2]<zm-.002)
    else: dentroB=np.zeros(len(V),bool)
    nz=np.array(d['nariz'][:3]); fl=(R-nz)*[1,1,1]+np.array([0,-.10,-.02]); fl=fl/np.linalg.norm(fl,axis=1,keepdims=True); fl=fl*(1-wo[:,None])+np.stack([np.sign(R[:,0])*dr[0],0*yy+dr[1],0*yy+dr[2]],1)/L*wo[:,None]; fl-=N*(fl*N).sum(1,keepdims=True); fl/=np.maximum(np.linalg.norm(fl,axis=1,keepdims=True),1e-6)
    # mandíbula fechada no repouso
    def fecha(X,k):
        a=G(-d.get('fecha',0))*k; y0,z0=X[:,1]-py,X[:,2]-pz; Y=X.copy(); Y[:,1]=py+y0*np.cos(a)-z0*np.sin(a); Y[:,2]=pz+y0*np.sin(a)+z0*np.cos(a); return Y
    meia=lambda z0:float(np.percentile(np.abs(R[(np.abs(R[:,2]-z0)<.006)&(np.abs(dd)<.012)][:,0]),92)) if ((np.abs(R[:,2]-z0)<.006)&(np.abs(dd)<.012)).any() else .02
    if povo=='leonino': # dentes do próprio sculpt
        o2=bruto(TMP+c['f'],['Object_12'])[0]; X=b2j(verts(o2))-np.array(c['origem']); so(o2); poe(o2,j2b(X)); b=bmesh.new(); b.from_mesh(o2.data); bmesh.ops.remove_doubles(b,verts=b.verts,dist=.0002); b.to_mesh(o2.data); b.free(); corta(o2,lambda X:(X[:,2]>.0)&(np.abs(X[:,0])<.05)&(X[:,1]<.0)); decima(o2,2200); X=b2j(verts(o2)); T=faces(o2); from scipy.sparse import coo_matrix; from scipy.sparse.csgraph import connected_components as cc; ed=np.array([q.vertices[:] for q in o2.data.edges]); _,lb=cc(coo_matrix((np.ones(len(ed)),(ed[:,0],ed[:,1])),(len(X),)*2),False); C=np.full(len(X),.5); mj=np.zeros(len(X),bool); X=X@rx(-G(c['pitch'])).T*c['esc']+np.array(c['pos'])
        for i in range(lb.max()+1):
            q=lb==i; cx=X[q].mean(0); mj[q]=cx[1]<linha(d,cx[2]); ext=np.ptp(X[q],axis=0)
            if ext.max()>.045: C[q]=-1
            else: yy0=X[q][:,1]; C[q]=(yy0-yy0.min())/max(np.ptp(yy0),1e-6) if mj[q].any() else (yy0.max()-yy0)/max(np.ptp(yy0),1e-6)
    else: X,T,C,mj=dentes(d,meia)
    X=np.where(mj[:,None],fecha(X,np.ones(len(X))),X); NX=normais(X,T); V=fecha(R,wj*wH)+olho; N=normais(V,F)
    ref,w,off=amarra(V,P,3,cp); ho=J[IO['Head']]; bones=[b[0] for b in _j['ossos']]+['ear_l','ear_r']
    pel=np.concatenate([np.round(fl*127),np.where(dentroB,-127,np.round(np.clip(co/.08,0,1)*127))[:,None]],1).astype(np.int8)
    grava('cab_'+povo,dict(rig=(V-ho).astype(np.float32),nor=np.round(N*32767).astype(np.int16),ref=ref.astype(np.uint16),w=w.astype(np.float32),off=off.astype(np.float32),k=np.round(kS*255).astype(np.uint8),si=si.astype(np.uint8),sw=qs.astype(np.uint8),pelo=pel,rv=iv.astype(np.uint16),uv=uv.astype(np.float32),tri=tri.astype(np.uint16),
      dp=(X+olho-ho).astype(np.float32),dn=np.round(NX*32767).astype(np.int16),dt=T.astype(np.uint16),dc=np.round(C*127).astype(np.int8),dm=mj.astype(np.uint8)),
      dict(ossos=bones,altura=float(P[np.unique(FC)][:,1].max()),olho=[float(x) for x in (olho+[d['olho'][0],d['olho'][1],d['olho'][2]]-ho)]+[d['olho'][3]],jaw=[float(x) for x in (olho+[0,py,pz]-ho)],orelha=[float(x) for x in olho+o-ho]))
    bpy.ops.wm.save_as_mainfile(filepath=TMP+f'final_{povo}.blend')
if __name__=='__main__':
    for p in sys.argv[1].split(','): final(p)
