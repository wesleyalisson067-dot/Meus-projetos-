"""Assa as peles (cabeça e corpo separados), máscaras e normais.
uso: python -I gente_pele.py <raiz do jogo> <pasta mhs> <pasta com skins01..03> [previa.png]
Cabeça usa recorte próprio do uv para ganhar resolução: hu=(u-.636)/.362 hv=(v-.143)/.681"""
import sys,json,gzip,os
import numpy as np
from PIL import Image,ImageFilter,ImageDraw
R,MHS,PK=sys.argv[1:4]; CP=R+'/assets/corpo/'; OUT=CP+'pele/'
j=json.load(open(CP+'corpo.json')); b=gzip.open(CP+'corpo.bin.gz').read()
g=lambda n:np.frombuffer(b,j['blocos'][n][2],j['blocos'][n][1],j['blocos'][n][0])
pos=g('pos').reshape(-1,3).copy(); uv=g('uv').reshape(-1,2); rv=g('rv'); tri=g('tri').reshape(-1,3)
W,H=1024,2048
hu=np.stack([(uv[:,0]-.636)/.362,(uv[:,1]-.143)/.681],1)
cab=(uv[:,0]>.64)&(uv[:,1]>.1486)&(uv[:,1]<.83)&(pos[rv][:,1]>.6)
def raster(vals,w,h,U,mask):
    out=np.zeros((h,w,vals.shape[1]),np.float32); ok=np.zeros((h,w),bool)
    for t in tri[mask[tri].all(1)]:
        p=U[t]*[w,h]; p=np.stack([p[:,0],h-p[:,1]],1)-.5; x0,y0=np.floor(p.min(0)).astype(int)-1; x1,y1=np.ceil(p.max(0)).astype(int)+2
        x0=max(x0,0);y0=max(y0,0);x1=min(x1,w);y1=min(y1,h)
        if x1<=x0 or y1<=y0: continue
        X,Y=np.meshgrid(np.arange(x0,x1),np.arange(y0,y1)); a,b_,c=p; d=(b_[1]-c[1])*(a[0]-c[0])+(c[0]-b_[0])*(a[1]-c[1])
        if abs(d)<1e-9: continue
        l0=((b_[1]-c[1])*(X-c[0])+(c[0]-b_[0])*(Y-c[1]))/d; l1=((c[1]-a[1])*(X-c[0])+(a[0]-c[0])*(Y-c[1]))/d; l2=1-l0-l1
        m=(l0>-.02)&(l1>-.02)&(l2>-.02); s=out[y0:y1,x0:x1]; s[m]=(l0[...,None]*vals[t[0]]+l1[...,None]*vals[t[1]]+l2[...,None]*vals[t[2]])[m]; ok[y0:y1,x0:x1]|=m
    return out,ok
# posições do corpo médio (os alvos de raça/físico dão a cara humana)
P=pos.copy()
def soma(n,w):
    ix=np.cumsum(g('m:'+n).astype(np.int64)); d=g('d:'+n).reshape(3,-1).T*j['formas'][n][1]; P[ix]+=d*w
for s in('male','female'):
    soma('raca-caucasian-'+s,.5); soma(f'fisico-{s}-average-average',.5)
PV=P[rv]; pm,ok=raster(PV,W//2,H//2,hu,cab); np.save(sys.argv[3]+'/posmap.npy',pm); np.save(sys.argv[3]+'/posok.npy',ok)
X,Y,Z=pm[...,0],pm[...,1],pm[...,2]; ss=lambda a,b,x:np.clip((x-a)/(b-a),0,1)**2*(3-2*np.clip((x-a)/(b-a),0,1))
def dilata(im,ok,n=24):
    im=im.copy(); o=ok.copy()
    for _ in range(n):
        if o.all(): break
        s=np.zeros_like(im);c=np.zeros(o.shape,np.float32)
        for dy,dx in((0,1),(0,-1),(1,0),(-1,0)):
            s+=np.roll(im*(o[...,None] if im.ndim==3 else o),(dy,dx),(0,1)); c+=np.roll(o,(dy,dx),(0,1))
        n_=(~o)&(c>0); im[n_]=(s[n_].T/c[n_]).T; o|=n_
    return im
from scipy.ndimage import gaussian_filter
blur=lambda a,r:gaussian_filter(np.asarray(a,np.float32),r)
# marcos do rosto (vértices do MakeHuman): topo, queixo, lábios, olhos, orelhas
ey=j['juntas'][[o[0] for o in j['ossos']].index('eye_l')]; E=P[ey].mean(0); top=PV[cab][:,1].max(); chin=P[(np.abs(P[:13380,0])<.004).nonzero()[0]]; 
zf=PV[cab][:,2].max(); print('olho',E,'topo',top,'nariz z',zf)
import cv2
def fora(h,o):  # estende a borda da ilha para fora
    o=o.astype(np.float32); r=h.copy(); feito=o>0
    for s in (3,8,24,80):
        w=blur(o,s); q=np.stack([blur(h[...,k]*o,s) for k in range(3)],-1)/(w[...,None]+1e-6); m=(~feito)&(w>.02); r[m]=q[m]; feito|=m
    return r
if __name__=='__main__':
    rng=np.random.default_rng(3)
    # linha do cabelo: testa sobe, têmporas recuam, desce atrás da orelha até a nuca
    ax=np.abs(X); dz=Z-E[2]
    testa=E[1]+.062-.010*ss(.02,.055,ax)
    lat=E[1]+.045-ss(.02,-.055,dz)*.0; # não usado
    # limite inferior do couro em função da profundidade
    lim=np.interp(dz.ravel(),[-.16,-.115,-.085,-.07,-.05,-.03,-.012,.01,.03],[-.092,-.086,-.062,-.034,.002,.02,.045,.052,.056]).reshape(dz.shape)+E[1]
    lim=np.where(dz>.0,np.maximum(lim,testa),lim); lim+=.0012*np.sin(X*190+1)+.0008*np.sin(X*430+Z*300)
    couro=ss(-.006,.010,Y-lim)
    couro=couro*(1-ss(.0755,.0785,ax)*(Y<E[1]+.026)*(dz<-.03)*(dz>-.12)) # orelha sem cabelo
    M={}
    M['couro']=couro
    # boca pela cor (avermelhado) num retângulo perto da linha média
    def abre(n):
        im=Image.open(n).convert('RGB'); w,h=im.size
        return im
    def cabeca(im,w=W,h=H):
        iw,ih=im.size; return im.transform((w,h),Image.EXTENT,(.636*iw,(1-.143-.681)*ih,.998*iw,(1-.143)*ih),Image.BICUBIC)
    D=lambda d,f:f'{MHS}/skins/{d}/{f}_diffuse'; peles={
     'm_jovem':D('young_caucasian_male','young_lightskinned_male')+'.png','m_meia':D('middleage_caucasian_male','middleage_lightskinned_male')+'.png','m_velho':D('old_caucasian_male','old_lightskinned_male')+'.png',
     'm_oriente':D('young_asian_male','young_lightskinned_male')+'3.png','m_oriente_meia':D('middleage_asian_male','middleage_lightskinned_male')+'2.png','m_oriente_velho':D('old_asian_male','old_lightskinned_male')+'2.png',
     'm_negro':D('young_african_male','young_darkskinned_male')+'.png','m_negro_meia':D('middleage_african_male','middleage_darkskinned_male')+'.png','m_negro_velho':D('old_african_male','old_darkskinned_male')+'.png',
     'f_jovem':D('young_caucasian_female2','young_lightskinned_female')+'2.png','f_jovem2':D('young_caucasian_female','young_lightskinned_female')+'.png','f_meia':D('middleage_caucasian_female','middleage_lightskinned_female')+'.png','f_velha':D('old_caucasian_female','old_lightskinned_female')+'.png',
     'f_oriente':D('young_asian_female','young_lightskinned_female')+'3.png','f_oriente_meia':D('middleage_asian_female','middleage_lightskinned_female')+'2.png','f_oriente_velha':D('old_asian_female','old_lightskinned_female')+'2.png',
     'f_negra':D('young_african_female','young_darkskinned_female')+'.png','f_negra_meia':D('middleage_african_female','middleage_darkskinned_female')+'.png','f_negra_velha':D('old_african_female','old_darkskinned_female')+'.png'}
    # sarapintado da pele viva: melanina (escurece) e sangue (avermelha), em três tamanhos
    rm=np.random.default_rng(9); no=lambda r,k:blur(rm.normal(size=(H,W)),r)*r*k
    mel=np.clip(no(1.1,2.2)*.35+no(3.2,3)*.40+no(11,3.4)*.35,-1.6,1.6); san=np.clip(no(2.2,2.6)*.35+no(7,3)*.45+no(26,3.4)*.4,-1.6,1.6)
    vivo=1+mel[...,None]*np.array([-.026,-.040,-.046])+san[...,None]*np.array([.010,-.036,-.030])
    up=lambda a:np.asarray(Image.fromarray((np.clip(a,0,1)*255).astype(np.uint8)).resize((W,H),Image.BICUBIC),np.float32)/255
    C=up(couro); CR=np.clip(blur(up(ss(-.030,-.008,Y-lim)*ss(-.02,-.05,dz)+ss(-.008,.004,Y-lim)*ss(-.05,-.02,dz)),4),0,1)[...,None]; ok2=np.asarray(Image.fromarray(ok).resize((W,H)))
    meta={}; prev=[]
    for n,f in peles.items():
        im=abre(f); a=np.asarray(cabeca(im),np.float32)/255
        # pele sem cabelo: baixa frequência da testa/bochecha + poros da testa espalhados
        ref=((up(ss(.0,.012,Z-E[2]-.0)*(Y<E[1]+.052)*(Y>E[1]+.030)*(np.abs(X)<.045)))>.5)&ok2; cor=a[ref].mean(0)
        tb=np.stack([blur(a[...,k]*(1-CR[...,0])*ok2,30)/(blur((1-CR[...,0])*ok2,30)+1e-3) for k in range(3)],-1); lw=np.clip(blur((1-CR[...,0])*ok2,30)*3,0,1)[...,None]; base=tb*lw+cor*(1-lw)
        nz=rng.normal(size=(H,W)).astype(np.float32); nz=(blur(nz,1.2)*2.2+blur(nz,4)*5+blur(nz,14)*10); base=base*(1+nz[...,None]*.022*np.array([.8,1,1.1]))
        h=a*(1-CR)+base*CR; ok3=cv2.erode(ok2.astype(np.uint8),np.ones((9,9)))>0; h=np.where(ok3[...,None],h,fora(h,ok3)); g1=np.stack([blur(h[...,k],2.6) for k in range(3)],-1); h=np.clip(h+(h-g1)*(.55 if 'vel' in n else .85),0,1)*(1+(vivo-1)*(.45 if n[0]=='f' else .7)*(1.5 if 'vel' in n else 1.2 if 'meia' in n else 1))
        che=((up((np.abs(np.abs(X)-.036)<.012)*(np.abs(Y-E[1]+.035)<.012)*(Z>E[2]-.01)))>.5)&ok2; med=h[che].mean(0); lin=lambda c:np.where(c<=.04045,c/12.92,((c+.055)/1.055)**2.4)
        Image.fromarray((np.clip(h,0,1)*255).astype(np.uint8)).save(f'{OUT}{n}_rosto.webp',quality=88,method=6)
        bd=np.asarray(im.resize((1024,1024),Image.LANCZOS),np.float32)/255
        # apaga detalhes íntimos (roupa de baixo sempre cobre)
        yy,xx=np.mgrid[0:1024,0:1024]/1024.
        cobre=[(.378,.545,.062,.075,1)]
        if n[0]=='f': cobre+=[(.323,.300,.030,.030,1),(.437,.300,.030,.030,1)]
        for cx,cy,rx,ry,k in cobre:
            d=np.sqrt(((xx-cx)/rx)**2+((yy-cy)/ry)**2); m=(1-ss(.55,1.0,d))[...,None]; an=(d>1)&(d<1.25); q=bd[an].mean(0)*(1+np.asarray(nz[:1024,:1024])[...,None]*.02); bd=bd*(1-m)+q*m
        Image.fromarray((np.clip(bd,0,1)*255).astype(np.uint8)).save(f'{OUT}{n}_corpo.webp',quality=82,method=6)
        meta[n]=[round(float(x),4) for x in lin(med)]; prev.append(np.asarray(Image.fromarray((np.clip(h,0,1)*255).astype(np.uint8)).resize((256,512))))
        print(n,meta[n],os.path.getsize(f'{OUT}{n}_rosto.webp')//1024,os.path.getsize(f'{OUT}{n}_corpo.webp')//1024)
        if n=='m_jovem': HJ=h.copy()
        if n=='f_jovem': HF=h.copy()
        if n=='m_velho': HV=h.copy()
        if n=='m_meia': HM=h.copy()
    # ---- máscaras: R couro, G barba, B lábio
    verm=HF[...,0]/(HF.mean(-1)+1e-3); vm=verm-blur(verm,60); reg=up((np.abs(X)<.034)*(Y<E[1]-.045)*(Y>E[1]-.092)*(Z>E[2]+.004)); lab=np.clip(blur(ss(.02,.09,vm)*reg,2.0),0,1)
    lab=np.maximum(lab,lab[::-1]*0)
    labc=np.array([(X[(up(np.ones_like(X))[::2,::2]>0)&(lab[::2,::2]>.6)]).mean() if (lab>.6).any() else 0, Y[lab[::2,::2]>.6].mean()]); print('boca',labc)
    by=labc[1]; barba=ss(E[1]-.030,E[1]-.048,Y+.25*np.clip(ax-.045,0,1)*-1)*ss(-.075,-.045,dz)*ss(E[1]-.150,E[1]-.125,Y)
    cost=ss(-.070,-.060,dz)*ss(-.040,-.052,dz)*ss(E[1]+.012,E[1]-.005,Y)*(ax>.05); barba=np.maximum(barba,cost)
    barba*=1-np.exp(-((X/.030)**2+((Y-by)/.0125)**2)**2)*(Z>E[2])  # em volta da boca
    barba=blur(barba*ok,4); B=up(barba)*(1-lab)
    m=np.stack([C,B,lab],-1); Image.fromarray((np.clip(m,0,1)*255).astype(np.uint8)).resize((512,1024),Image.LANCZOS).save(OUT+'mascara.webp',quality=90,method=6)
    # ---- normais por luminância (jovem R,G / velho em outro arquivo)
    def normal(h,forca,arq):
        L=h.mean(-1); L=L*(1-C)+blur(L,3)*C; hp=(L-blur(L,2.2))*.9+(blur(L,2.2)-blur(L,9))*1.0; hp=np.clip(hp,-.09,.09)*(1-.6*lab); sob=up((np.abs(np.abs(X)-.031)<.028)*(np.abs(Y-E[1]-.001)<.010)*(Z>E[2]-.02)); hp*=1-.85*blur(sob,8)
        gx=(np.roll(hp,-1,1)-np.roll(hp,1,1))*forca; gy=(np.roll(hp,-1,0)-np.roll(hp,1,0))*forca; n=np.stack([-gx,gy,np.ones_like(gx)],-1); n/=np.linalg.norm(n,axis=-1,keepdims=True)
        Image.fromarray(((n*.5+.5)*255).round().astype(np.uint8)).save(OUT+arq,quality=88,method=6); print(arq,os.path.getsize(OUT+arq)//1024)
    normal(HJ*.5+HM*.5,16,'normal_jovem.webp'); normal(HV,22,'normal_velho.webp')
    # ---- poros em ladrilho 512: pontos escuros afundados (voronoi) + linhas finas
    N=512; from math import pi
    def ladr(n,seed):
        r=np.random.default_rng(seed); q=r.random((n*n,2)); gx,gy=np.meshgrid(np.arange(n),np.arange(n)); pts=(np.stack([gx.ravel(),gy.ravel()],1)+.5+(q-.5)*.95)/n*N
        yy,xx=np.mgrid[0:N,0:N]; d1=np.full((N,N),1e9);d2=d1.copy(); rr=r.random(n*n)
        id_=np.zeros((N,N),int)
        for i,(px,py) in enumerate(pts):
            R_=int(N/n*2.2); xs=(np.arange(int(px)-R_,int(px)+R_)); ys=(np.arange(int(py)-R_,int(py)+R_)); d=np.hypot(xs[None]-px,ys[:,None]-py); I=np.ix_(ys%N,xs%N); a1=d1[I];a2=d2[I]
            m=d<a1; a2=np.where(m,a1,np.minimum(a2,d)); a1=np.where(m,d,a1); d1[I]=a1;d2[I]=a2; t=id_[I];t[m]=i;id_[I]=t
        return d1,d2,rr[id_]
    d1,d2,rr=ladr(40,1); c=N/40; poro=-np.exp(-(d1/(c*.20))**2)*(.35+.65*rr); placa=ss(0,c*.45,d2-d1)*.35; d3,d4,_=ladr(84,5); h=poro+placa+ss(0,3,d4-d3)*.13
    h=np.asarray(h,np.float32); gx=(np.roll(h,-1,1)-np.roll(h,1,1))*1.6; gy=(np.roll(h,-1,0)-np.roll(h,1,0))*1.6; n=np.stack([-gx,gy,np.ones_like(gx)],-1); n/=np.linalg.norm(n,axis=-1,keepdims=True)
    o=np.concatenate([n[...,:2]*.5+.5,((h-h.min())/(h.max()-h.min()))[...,None]],-1); Image.fromarray((o*255).round().astype(np.uint8)).save(OUT+'poros.webp',quality=90,method=6); print('poros',os.path.getsize(OUT+'poros.webp')//1024)
    json.dump(meta,open(OUT+'peles.json','w'))
    if len(sys.argv)>4:
        prev.append(np.asarray(Image.fromarray((np.clip(m,0,1)*255).astype(np.uint8)).resize((256,512)))); prev.append(np.asarray(Image.open(OUT+'normal_velho.webp').resize((256,512)))); Image.fromarray(np.concatenate(prev,1)).save(sys.argv[4])
