import ctypes as ct, numpy as np, math, os
L=ct.CDLL(os.path.join(os.path.dirname(os.path.abspath(__file__)),'lib.so')); F=ct.c_float
def P(a): return a.ctypes.data_as(ct.c_void_p)
def heights(s,xy):
    xy=np.ascontiguousarray(xy,np.float32); o=np.empty(len(xy),np.float32); L.heights(s,P(xy),P(o),len(xy)); return o
def noise(p,f,oct=5,kind=0,sd=0.):
    p=np.ascontiguousarray(p,np.float32); o=np.empty(len(p),np.float32); L.noise3(P(p),P(o),len(p),F(f),oct,kind,F(sd)); return o
def sun(s): o=np.empty(9,np.float32); L.sunof(s,P(o)); return o
def equi(s,W=2048,H=1024): o=np.empty((H,W,4),np.float32); L.equi(s,P(o),W,H); return o
FPS=24
DUR={1:5.0,2:6.5,3:6.5,4:7.5,5:6.5,6:7.0,7:7.5,8:6.5,9:6.5,10:6.5}
ORDEM=[1,2,8,3,9,4,10,5,6,7]  # 8 litoral, 9 vale de lava, 10 campo de flores
FOV={1:52,2:62,3:62,4:64,5:62,6:64,7:60,8:62,9:60,10:62}   # vertical
ASP=9/16
def h1(s,x,y): return float(heights(s,np.array([[x,y]]))[0])
def lerp(a,b,t): return np.array(a,float)*(1-t)+np.array(b,float)*t
def cam(s,t):
    u=t/DUR[s]; e=u*u*(3-2*u)*.35+u*.65
    if s==1: p=lerp((1.05,-3.6,.95),(.55,-2.35,.62),e); q=lerp((.02,0,.42),(-.10,0,.52),e)
    if s==2: p=lerp((-4,-60,7.5),(4,0,4.6),e); q=lerp((-6,60,20),(1,110,24),e)
    if s==3: p=lerp((-70,-640,200),(20,-390,138),e); q=lerp((0,-60,10),(10,60,34),e)
    if s==4: p=lerp((.2,-14,2.5),(.5,-4.5,2.2),e); q=lerp((.8,6,4.2),(1.6,16,5.0),e)
    if s==5: p=lerp((-1.0,-16,1.5),(.7,-8,1.15),e); q=lerp((1.0,4,2.4),(2.0,14,2.6),e)
    if s==6: p=lerp((5.2,-14,1.7),(6.0,-5,2.3),e); q=lerp((5.0,4,3.9),(3.6,14,5.4),e)
    if s==7: p=lerp((-30,-260,58),(12,-170,92),e); q=lerp((8,100,82),(0,160,104),e)
    if s==8: p=lerp((-30,-95,13),(-22,-22,7.5),e); q=lerp((-18,40,18),(-14,130,21),e)
    if s==9: p=lerp((-8,-76,4.2),(5.5,-26,9.5),e); q=lerp((17,60,9),(36,300,34),e)
    if s==10: p=lerp((-.4,-17,1.7),(1.2,-7,5.6),e); q=lerp((.8,6,4.3),(2.2,30,7.2),e)
    p=p.copy()
    if s in(4,5,6,10): p+= [.03*math.sin(t*1.7),0,.025*math.sin(t*2.3)]
    f=(q-p)/np.linalg.norm(q-p); r=np.cross(f,[0,0,1]); r/=np.linalg.norm(r); k=np.cross(r,f)
    ty=math.tan(math.radians(FOV[s]/2)); return np.array([*p,*r,*k,*f,ty,ty*ASP],np.float32)

# ---------- céu fotografado: qual foto, azimute do sol, luminância do branco ao sol, brilho do planeta
RAIZ=os.path.dirname(os.path.abspath(__file__)); AT=os.path.join(RAIZ,'ativos')
CEU={2:('kloofendal_48d_partly_cloudy_puresky',-58,.36,.55,4.2,None),3:('drakensberg_solitary_mountain_puresky',-62,.42,.40,5.0,(1,.80,.56)),4:('table_mountain_2_puresky',24,.42,.45,7.0,(1,.90,.70)),5:('belfast_sunset_puresky',7,.40,.32,2.6,(1,.60,.34)),6:('kloppenheim_02_puresky',-64,.030,.16,.75,None),7:('kloppenheim_06_puresky',-30,.40,.42,4.2,(1,.72,.45)),8:('evening_road_01_puresky',-34,.40,.38,4.2,(1,.82,.60)),9:('industrial_sunset_puresky',-40,.16,.22,1.6,(1,.58,.34)),10:('kloofendal_48d_partly_cloudy_puresky',-42,.36,.5,4.2,None)}  # foto, azimute do sol, luminância do céu no quadro, planeta, energia do sol, cor do sol
NEV={2:(.0008,.012,0,1.05,.5),3:(.00030,.004,-60,.92,.4),4:(.0022,.035,0,1.05,.7),5:(.0026,.05,0,1.05,.5),6:(.0035,.06,0,2.6,0),7:(.00038,.006,0,1.12,.6),8:(.0009,.010,0,1.0,.5),9:(.0008,.006,0,1.15,.4),10:(.0012,.02,0,.95,.5)}
PLA={2:(8,27,.19),3:(9,16,.17),4:(-8,30,.15),5:(12,27,.15),6:(-5,27,.17),7:(10,25,.24),8:(12,27,.20),9:(-8,27,.17),10:(8,27,.17)}
SOL={2:(-96,42),10:(-108,38),6:(-80,46),3:(-52,30),4:(48,47),5:(4,11),7:(-38,22),8:(-48,34),9:(-40,24)}  # azimute, altura da luz direta quando a foto tem o sol baixo ou encoberto
CEUF={4:2.3,5:2.6,6:4.5,7:1.7,8:1.3,9:1.7,10:1.8,3:1.35,2:1.5}  # quanto o céu preenche as sombras
_C={}
def luz(s): # direção do sol, cor da luz direta, energia (W/m2), carregando a foto na lib
    if s in _C: return _C[s][1:]
    import cv2
    nome,az,alvo,plk,en,cor=CEU[s]; ca=f'{AT}/ceu/{s}_{nome}_{az}.npz'
    if not os.path.exists(ca):
        im=cv2.imread(f'{AT}/ceu/{nome}.hdr',cv2.IMREAD_UNCHANGED)[:,:,::-1].astype(np.float32); H,W=im.shape[:2]; im=im[:H//2]; h=H//2
        el=(1-(np.arange(h)+.5)/h)*np.pi/2; dO=np.cos(el)*(2*np.pi/W)*(np.pi/2/h); lu=im@np.array([.2126,.7152,.0722],np.float32)
        Y,X=np.unravel_index(np.argmax(cv2.GaussianBlur(lu,(0,0),6)),lu.shape); xx=(np.arange(W)-X+W//2)%W-W//2
        ang=np.hypot((np.arange(h)[:,None]-Y)*90/h,(xx*np.cos(el[Y])*360/W)[None]); lim=np.percentile(lu[(ang>4)&(ang<7)],70)*1.5; m=(ang<4)&(lu>lim)
        ex=np.where(m[...,None],im*(1-lim/np.maximum(lu,1e-6))[...,None],0); E=(ex*dO[:,None,None]).sum((0,1)); im=im-ex
        rb=im[...,0]/np.maximum(im[...,2],1e-5); q=np.roll(rb,0,1); f=(el>.12)&(el<1.); lo=np.percentile(rb[f],15); cl=np.clip((rb-lo-.10)/.30,0,1); cl=cv2.GaussianBlur(cl.astype(np.float32),(0,0),3)
        # gira: coluna do sol -> azimute pedido (az medido de +Y para +X)
        im=np.roll(im,int(round((az/360+.5)*W))-X,1); cl=np.roll(cl,int(round((az/360+.5)*W))-X,1); a,b=int(.42*W),int(.58*W); fr=(el>.015)&(el<.10); fg=im[fr][:,a:b].mean((0,1)); vis=(el>.10)&(el<.75); ref=float(np.median(im[vis][:,a:b]@np.array([.2126,.7152,.0722],np.float32)))
        ar=np.radians(az); d=np.array([np.sin(ar)*np.cos(el[Y]),np.cos(ar)*np.cos(el[Y]),np.sin(el[Y])],np.float32)
        np.savez(ca+'.tmp.npz',im=(np.dstack([im,cl])*np.array([1/ref]*3+[1],np.float32)).astype(np.float16),d=d,E=E.astype(np.float32),f=fg.astype(np.float32),ref=ref); os.rename(ca+'.tmp.npz',ca)
    q=np.load(ca); im=np.ascontiguousarray(q['im'].astype(np.float32)); im[...,:3]*=alvo; E=q['E']; cor=np.array(cor if cor else E/max(E.max(),1e-6),np.float32); fg=np.ascontiguousarray(q['f']/q['ref']*alvo,np.float32); m=float(fg.max()); fg*=min(1,1.6*alvo/m); c1=np.ascontiguousarray(cor*en*.55,np.float32)
    # o clarão em volta do sol não pode estourar o quadro todo
    lu=im[...,:3].max(-1); k=np.where(lu>1.2,(1.2+np.log1p(np.maximum(lu-1.2,0)*.6)/.6*.8)/np.maximum(lu,1e-6),1); im[...,:3]*=k[...,None]
    sd=q['d'].copy()
    if s in SOL: a_,b_=map(math.radians,SOL[s]); sd=np.array([math.sin(a_)*math.cos(b_),math.cos(a_)*math.cos(b_),math.sin(b_)],np.float32)
    L.ceu(s,P(im),im.shape[1],im.shape[0],P(sd),P(c1),P(fg),F(plk)); L.nevoa(s,*map(F,NEV[s])); L.planeta(s,*map(F,PLA[s])); _C[s]=(im,sd,cor,en); return _C[s][1:]
