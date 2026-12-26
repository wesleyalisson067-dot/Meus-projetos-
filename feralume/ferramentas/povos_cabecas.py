"""Cabeças de fera: funde a cabeça do animal ao pescoço do corpo do povo (remalha), abre a boca, retopologiza, assa e grava a peça.
uso: python povos_cabecas.py <povo> [so_forma]"""
import sys,os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from povos_base import *
rx=lambda a:np.array([[1,0,0],[0,math.cos(a),-math.sin(a)],[0,math.sin(a),math.cos(a)]])
ry=lambda a:np.array([[math.cos(a),0,math.sin(a)],[0,1,0],[-math.sin(a),0,math.cos(a)]])
rz=lambda a:np.array([[math.cos(a),-math.sin(a),0],[math.sin(a),math.cos(a),0],[0,0,1]])
G=math.radians
# origem: ponto do modelo entre os olhos (coord. crua do jogo); vira/pitch/rola; esc; pos: onde esse ponto cai em relacao ao olho humano
CAB={
'leonino':dict(f='obja/84d56e6c.glb',cru=1,partes=['Object_7'],origem=(0,90.125,-38.79),esc=.98,pitch=2,pos=(0,.035,.02),corte=((0,.02,-.13),(0,.45,1)),meio=1,
   enche=[((0,-.05,-.10),(0,-.26,-.13),.088,.105)]),
'chacal':dict(f='obja/b21b97.glb',partes=['Object_2'],origem=(.376,8.66,4.69),esc=.105,giro=-14,pitch=8,pos=(0,.03,.0),corte=((0,.0,-.12),(0,.75,1)),meio=1,
   enche=[((0,-.045,-.085),(0,-.25,-.125),.063,.08)]),
'lupino':dict(f='obja/7a7b3f.glb',partes=None,origem=(.18,-6.49,-102.765),esc=.82,giro=0,pitch=4,pos=(0,.03,.01),corte=((0,-.12,-.05),(0,1,.35)),meio=1,
   enche=[((0,-.05,-.09),(0,-.25,-.13),.085,.10)]),
'minotauro':dict(f='dl/bull_head/bull_head.gltf',partes=None,origem=(.004,.275,.02),esc=1.18,pitch=-14,pos=(0,-.01,.03),corte=((0,-.10,-.13),(0,.9,.6)),meio=0,
   enche=[((0,-.06,-.10),(0,-.32,-.13),.108,.14),((0,-.09,-.17),(0,-.30,-.22),.075,.10)]),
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
    V=suaviza(V,F,w,int(90*(.0022/vox)**2*1.6)+20); poe(h,j2b(V)); return h,orig,c,P,J,olho
# boca: linha dos labios (z,y) relativa ao olho, do canto para a ponta; pivo da mandibula; fecha = graus para fechar na pose de repouso
BOCA={'leonino':dict(l=((.045,-.135),(.2,-.135)),pivo=(-.058,-.04),fecha=27,corta=0),'chacal':dict(l=((.012,-.082),(.11,-.071)),pivo=(-.05,-.07),corta=1),
'lupino':dict(l=((.02,-.085),(.14,-.075)),pivo=(-.05,-.06),corta=1),'minotauro':dict(l=((-.01,-.112),(.075,-.128)),pivo=(-.07,-.07),corta=1),'draconato':dict(l=((.0,-.06),(.15,-.06)),pivo=(-.02,-.05),fecha=20,corta=0)}
if __name__=='__main__':
    import importlib; sys.path.insert(0,TMP); import olha
    for povo in sys.argv[1].split(','):
        limpa(); h,orig,c,P,J,olho=fundir(povo,.004); orig.hide_render=True; h.data.materials.clear(); V=b2j(verts(h)); print('##',povo,len(V),V.min(0).round(3),V.max(0).round(3),olho.round(3))
        t=malha('corpo',P,FC); corta(t,lambda V:V[:,1]<J[IO['neck_01']][1]); L=BOCA[povo]['l']; malha('l',*capsula(olho+[.12,L[0][1],L[0][0]],olho+[.12,L[1][1],L[1][0]],.002,.002)); q=olho+np.array((0,-.12,0)); olha.foto(TMP+f'v/c_{povo}.png',((0,0),(90,0),(40,10),(180,10)),480,False,(q[0],-q[2],q[1]),.32)
