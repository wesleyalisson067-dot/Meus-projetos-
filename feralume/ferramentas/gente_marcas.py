"""Cicatrizes (R), pinturas (G) e tatuagens (B) no recorte da cabeça. uso: python -I gente_marcas.py <raiz> <pasta com posmap.npy/posok.npy>
Desenhos originais, feitos no espaço do rosto (x para o lado, y para cima, em mm a partir dos olhos)."""
import sys,os,numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter as gf
R,T=sys.argv[1:3]; pm=np.load(T+'/posmap.npy'); ok=np.load(T+'/posok.npy'); E=np.array([.0291,.7506,.1210]); X=pm[...,0]*1000; Y=(pm[...,1]-E[1])*1000; Z=(pm[...,2]-E[2])*1000; fr=(Z>-55)&ok
rng=np.random.default_rng(4); n1=gf(rng.normal(size=X.shape),2.5)*9; n2=gf(rng.normal(size=X.shape),9)*30
S=lambda a,b,x:np.clip((x-a)/(b-a),0,1)**2*(3-2*np.clip((x-a)/(b-a),0,1))
def traco(p,w,treme=.6): # distância a uma polilinha, afinando nas pontas
    d=np.full(X.shape,1e9); L=len(p)-1
    for i in range(L):
        a,b=np.array(p[i],float),np.array(p[i+1],float); v=b-a; t=np.clip(((X-a[0])*v[0]+(Y-a[1])*v[1])/(v@v),0,1); u=(i+t)/L; ww=w*(.35+.65*np.sin(np.clip(u,.04,.96)*3.14159)**.6) if treme is not None else w; d=np.minimum(d,np.hypot(X-a[0]-v[0]*t,Y-a[1]-v[1]*t)-ww-n1*(treme or 0)*.25)
    return (1-S(-.35,.45,d))*fr
Zr=np.zeros_like(X); M={}
M['cicatriz_sobrancelha']=(traco([(38,31),(35,20),(33,14)],1.1)+traco([(31,-11),(28,-20),(26,-27)],1.0),0,0)
M['cicatriz_rosto']=(np.maximum.reduce([traco([(-50,6),(-40,-14),(-24,-34),(-14,-47)],1.5),traco([(-42,-6),(-37,-13)],.8),traco([(-30,-22),(-33,-31)],.7)]),0,0)
M['cicatriz_labio']=(np.maximum(traco([(11,-52),(9,-61),(12,-76),(10,-84)],1.1),traco([(52,-30),(44,-47)],.9)),0,0)
M['garras']=(np.maximum.reduce([traco([(58-k*9,24-k*3),(40-k*10,-8-k*3),(18-k*8,-48-k*4)],1.4) for k in range(3)]),0,0)
sa=np.zeros_like(X); W=X.shape
f=np.exp(-((np.abs(X)-26)/24)**2-((Y+20)/16)**2)+.8*np.exp(-(X/13)**2-((Y+18)/16)**2)
pr=rng.random((5200,2)); 
for y_,x_ in (pr*[W[0],W[1]]).astype(int):
    if fr[y_,x_] and rng.random()<f[y_,x_]*.75:
        r=.55+rng.random()*.75; y0,y1,x0,x1=max(0,y_-9),y_+10,max(0,x_-9),x_+10; d=np.hypot(X[y0:y1,x0:x1]-X[y_,x_],Y[y0:y1,x0:x1]-Y[y_,x_]); sa[y0:y1,x0:x1]=np.maximum(sa[y0:y1,x0:x1],(1-S(r*.5,r*1.25,d))*(.35+.5*rng.random()))
M['sardas']=(0,0,sa)
des=S(-.9,.5,n2+n1*.4)
M['pintura_olhos']=(0,(1-S(11,14.5,np.abs(Y-1+n1*1.2+.0015*X*X*0)+np.maximum(0,np.abs(X)-52)*.6))*fr*(.55+.45*des),0)
M['pintura_metade']=(0,(1-S(-1,1.5,X-1+n1*1.5))*S(-105,-85,Y)*(1-S(62,72,Y))*fr*(.5+.5*des),0)
M['pintura_garras']=(0,np.maximum.reduce([traco([(s*(18+k*13),-9-k*2),(s*(15+k*12),-46-k*3)],3.0,1.6) for s in(1,-1) for k in range(3)])*(.6+.4*des),0)
M['pintura_caveira']=(0,np.clip((np.exp(-(((np.abs(X)-30)/19)**2+((Y-1)/16)**2)**3)+(1-S(5,8,np.abs(X)+(Y+42)*.30))*(np.abs(Y+38)<9)+np.maximum.reduce([traco([(x,-56),(x,-80)],.9,1.2) for x in range(-34,35,7)])),0,1)*fr*(.6+.4*des),0)
M['pintura_tres']=(0,np.maximum.reduce([traco([(x,62),(x*.8,18 if x else 24)],2.6,1.4) for x in(-13,0,13)]+[traco([(0,-79),(0,-103)],3,1.4)])*(.6+.4*des),0)
def runa(cx,cy,h,t): 
    g={'T':[[(0,-1),(0,1)],[(-.5,.45),(0,1),(.5,.45)]],'R':[[(-.35,-1),(-.35,1),(.4,.5),(-.35,.05),(.4,-1)]],'M':[[(-.45,-1),(-.45,1),(.45,.3),(.45,-1)],[(-.45,.3),(.45,1),(.45,.3)]],'N':[[(0,-1),(0,1)],[(-.45,.3),(.45,-.3)]],'S':[[(.35,1),(-.3,.25),(.3,-.2),(-.35,-1)]],'A':[[(-.3,-1),(-.3,1),(.4,.5)],[(-.3,.4),(.4,-.1)]]}[t]; return np.maximum.reduce([traco([(cx+a*h*.5,cy+b*h*.5) for a,b in l],.55,.2) for l in g])
M['runas_tempora']=(0,0,np.maximum.reduce([runa(-56-.0*k,34-k*13,10,t) for k,t in enumerate('TRNS')]+[runa(56,34-k*13,10,t) for k,t in enumerate('AMST')]))
M['tatuagem_queixo']=(0,0,np.maximum.reduce([traco([(x,-81-abs(x)*.15),(x*.85,-103+abs(x)*.5)],.8,.3) for x in(-9,-4.5,0,4.5,9)]+[traco([(-15,-110),(0,-107),(15,-110)],.7,.3)]+[(1-S(1.0,1.6,np.hypot(X-x,Y-14)))*fr for x in(-6,0,6)]))
esp=[(s*(34+a*3.2*np.cos(a*1.05+.6)),-31+a*3.0*np.sin(a*1.05+.6)) for s in(1,) for a in np.linspace(.3,6.5,40)]
M['tatuagem_espiral']=(0,0,np.maximum.reduce([traco(esp,.8,.2),traco([(-x,y) for x,y in esp],.8,.2),traco([(-14,41),(0,30),(14,41)],.9,.2),traco([(-10,48),(0,39),(10,48)],.7,.2)]))
M['cicatriz_olho']=(np.maximum.reduce([traco([(41,44),(35,26),(32,12)],1.5),traco([(30,-9),(25,-24),(24,-40),(19,-50)],1.6),traco([(27,-20),(33,-26)],.7)]),0,0)
M['cicatriz_queixo']=(np.maximum.reduce([traco([(-22,-80),(-10,-90),(4,-95)],1.4),traco([(-14,-84),(-11,-94)],.7),traco([(44,10),(52,-6)],.9)]),0,0)
qm=np.exp(-(((X+46)/26)**2+((Y+26)/44)**2)**2)*(X<4); qr=np.abs(gf(rng.normal(size=X.shape),6)*21); M['queimadura']=(np.clip(S(.30,.62,qm+n2*.16)*(.28+.85*S(.05,.75,qr)),0,1)*fr*(1-np.exp(-(((np.abs(X)-31)/17)**2+((Y-0)/9)**2)**2)),0,0)
def pontos(n,den,r0,r1,k0):
    o=np.zeros_like(X)
    for y_,x_ in (rng.random((n,2))*X.shape).astype(int):
        if fr[y_,x_] and rng.random()<den[y_,x_]:
            r=r0+rng.random()**2*(r1-r0); w=int(r*9)+4; y0,y1,x0,x1=max(0,y_-w),y_+w+1,max(0,x_-w),x_+w+1; el=.75+rng.random()*.5; d=np.hypot((X[y0:y1,x0:x1]-X[y_,x_])*el,(Y[y0:y1,x0:x1]-Y[y_,x_])/el)+n1[y0:y1,x0:x1]*.10; o[y0:y1,x0:x1]=np.maximum(o[y0:y1,x0:x1],(1-S(r*.45,r*1.25,d))*(k0+(1-k0)*rng.random()))
    return o
M['sardas_fortes']=(0,0,pontos(26000,np.clip(.75*np.exp(-((np.abs(X)-24)/30)**2-((Y+16)/24)**2)+.55*np.exp(-(X/42)**2-((Y-34)/22)**2)+.10,0,1),.45,1.5,.25)*.8)
M['pintas']=(0,0,pontos(900,np.full(X.shape,.05),.6,1.3,.8))
def fixa(p): # pintas de lugar certo
    return np.maximum.reduce([(1-S(r*.6,r*1.1,np.hypot(X-x,Y-y)))*fr for x,y,r in p])
M['pintas']=(0,0,np.maximum(M['pintas'][2],fixa([(-21,-52,1.5),(38,-34,1.1),(-47,-12,1.0),(14,-86,1.0)])))
M['fuligem']=(0,np.clip(S(.0,1.1,n2*1.1+.25+.5*np.exp(-((np.abs(X)-45)/22)**2-((Y+20)/30)**2)+.35*S(20,60,Y)),0,1)*fr*.8,0)
for k,v in M.items():
    a=np.stack([np.zeros_like(X)+c for c in v],-1); Image.fromarray((np.clip(a,0,1)*255).astype(np.uint8)).resize((512,1024),Image.LANCZOS).save(f'{R}/assets/corpo/pele/marca_{k}.webp',quality=84,method=6)
print(len(M),sum(os.path.getsize(f'{R}/assets/corpo/pele/marca_{k}.webp') for k in M)//1024,'kb')
