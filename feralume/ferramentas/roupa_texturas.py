"""Monta as camadas de material das roupas e armas (matriz de texturas) a partir de escaneados CC0 + padrões próprios.
uso: python roupa_texturas.py <pasta tex baixada> <saida assets/pecas/roupa>
matA = (luma, máscara da 2ª cor, metal)   matB = (normal x, normal y, rugosidade)   18 camadas 512² empilhadas."""
import sys,glob,os,json
import numpy as np
from PIL import Image,ImageDraw
from scipy import ndimage as nd
T,OUT=sys.argv[1:3]; N=512; rng=np.random.default_rng(7)
def le(d,k,crop=None):
    f=glob.glob(f'{T}/{d}/*{dict(cor="_Color",nor="_NormalGL",rug="_Roughness",alt="_Displacement",met="_Metalness")[k]}*') if d[0].isupper() else [f'{T}/{d}/{dict(cor="diff",nor="nor_gl",rug="rough",alt="disp",met="metal")[k]}.jpg']
    im=Image.open(f[0]); a=np.asarray(im,np.float32); a=a/(65535 if a.max()>255 else 255)
    if a.ndim==2: a=np.repeat(a[...,None],3,2)
    a=a[...,:3]
    if crop: a=a[:int(a.shape[0]*crop),:int(a.shape[1]*crop)]
    return np.stack([np.asarray(Image.fromarray(a[...,i]).resize((N,N),Image.LANCZOS)) for i in range(3)],2).clip(0,1)
luma=lambda c:c@np.array([.3,.59,.11],np.float32)
def norm(l,med=.5,k=1.): m=l.mean(); return (med+(l-m)*k*med/max(m,.02)).clip(0,1)
def g(a,s): return nd.gaussian_filter(a,s,mode='wrap')
def ruido(f,o=5,an=(1,1),s=0):
    r=np.random.default_rng(s); out=0
    fx=np.fft.fftfreq(N)*N; X,Y=np.meshgrid(fx*an[0],fx*an[1]); R=np.hypot(X,Y); R[0,0]=1
    A=np.exp(-((np.log2(R/f)).clip(0)*1.1)**1)*(R>=f*.7)*R**-.6
    z=np.fft.ifft2(np.fft.fft2(r.normal(size=(N,N)))*A).real; return (z-z.mean())/z.std()
def nmap(h,px):  # altura (em pixels) -> nx,ny (gl)
    dx=(np.roll(h,-1,1)-np.roll(h,1,1))/2*px; dy=(np.roll(h,-1,0)-np.roll(h,1,0))/2*px; l=np.sqrt(dx*dx+dy*dy+1); return -dx/l,dy/l
ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(((x-a)/(b-a)).clip(0,1))
A=[];B=[];nomes=[];esc=[]
def poe(nome,tile,l,m,met,nx,ny,r):
    f=lambda x:np.broadcast_to(np.asarray(x,np.float32),(N,N)); A.append(np.stack([f(l),f(m),f(met)],2).clip(0,1)); B.append(np.stack([f(nx)*.5+.5,f(ny)*.5+.5,f(r)],2).clip(0,1)); nomes.append(nome); esc.append(tile)
def esca(nome,d,tile,med=.5,k=1,kn=1,crop=None,rug=(0,1),masc=0,met=0,extra=None):
    c=le(d,'cor',crop); n=le(d,'nor',crop)*2-1; r=le(d,'rug',crop)[...,0]*rug[1]+rug[0]; poe(nome,tile,norm(luma(c),med,k),masc,met,n[...,0]*kn,n[...,1]*kn,r)
yy,xx=np.mgrid[0:N,0:N].astype(np.float32); u=xx/N; v=yy/N
sujo=(ruido(3,s=3)*.5+.5).clip(0,1)
# 0 linho, 1 lã, 2 veludo
esca("linho","rough_linen",.16,k=5,kn=1.5,rug=(.35,.6),masc=0)
c=luma(le('caban','cor')); n=le('caban','nor')*2-1; h=luma(le('poly_wool_herringbone','cor')); poe('la',.18,norm(h,.5,.8)*.6+norm(c,.5,3)*.4+ruido(60,s=5)*.02,0,0,n[...,0]*2,n[...,1]*2,.93)
esca('veludo','velour_velvet',.25,k=1.8,kn=1.2,rug=(.45,.45))
# 3 brocado: ogivas e florões (2ª cor = fio)
P=1024; im=Image.new('L',(P,P),0); d=ImageDraw.Draw(im)
def flor(cx,cy,R):
    for k in range(8):
        a=k*np.pi/4; w=R*(.2 if k%2 else .3); pts=[]
        for t in np.linspace(0,1,14): pts.append((t,np.sin(t**.8*np.pi)*w))
        poly=[(cx+np.cos(a)*(R*.12+t*R*(.72 if k%2 else 1))-np.sin(a)*q,cy+np.sin(a)*(R*.12+t*R*(.72 if k%2 else 1))+np.cos(a)*q) for t,q in pts]+[(cx+np.cos(a)*(R*.12+t*R*(.72 if k%2 else 1))+np.sin(a)*q,cy+np.sin(a)*(R*.12+t*R*(.72 if k%2 else 1))-np.cos(a)*q) for t,q in pts[::-1]]
        d.polygon(poly,fill=255)
    d.ellipse([cx-R*.17,cy-R*.17,cx+R*.17,cy+R*.17],fill=0); d.ellipse([cx-R*.1,cy-R*.1,cx+R*.1,cy+R*.1],fill=255)
for ox in(-1,0,1):
    for oy in(-1,0,1):
        flor(P/2+ox*P,P/2+oy*P,P*.21); flor(ox*P,oy*P,P*.21)
        for cx,cy in((.5,.5),(0,0)):
            q=[]
            for t in np.linspace(0,2*np.pi,120): 
                s,c0=np.sin(t),np.cos(t); q.append(((cx+ox+.40*np.sign(s)*abs(s)**1.35)*P,(cy+oy+.46*np.sign(c0)*abs(c0)**.8)*P))
            d.line(q+[q[0]],fill=255,width=22)
br=np.asarray(im.resize((N,N),Image.LANCZOS),np.float32)/255; ln=le('crepe_satin','nor')*2-1; h=g(br,1.2)*1.6; nx,ny=nmap(h,1.); fio=np.sin(xx*np.pi*2/4)*.5+.5; fi2=np.sin(yy*np.pi*2/4+xx*np.pi/2)*.5+.5
poe('brocado',.17,.48+.10*(fi2-.5)*(1-br)+.22*(fio-.5)*br-.12*(g(br,3)-br).clip(0),br*.92,0,nx+ (fio-.5)*.22*br,ny+(fi2-.5)*.2*(1-br),.72-.25*br)
# 4 matelassê: canais verticais costurados
c4=4; t=(u*c4)%1; perf=np.abs(np.sin(t*np.pi))**.55; pux=ruido(9,an=(.45,1.6),s=9); vinco=np.exp(-((t-.5).__abs__()*-1+.5)*9); hh=perf*13+pux*1.5*np.exp(-np.minimum(t,1-t)*7)*1.6+pux*.35
pont=(np.minimum(t,1-t)<.028)&(((v*24)%1)<.62); hh=hh-2.5*(np.minimum(t,1-t)<.028)+g(pont.astype(np.float32),.8)*2.2; nx,ny=nmap(g(hh,.8),1.); l=luma(le('rough_linen','cor')); ln=le('rough_linen','nor')*2-1
poe('matelasse',.18,norm(l,.5,1.8)*(.45+.55*perf**.7)+.12*pont,0,0,nx*.95+ln[...,0]*.8,ny*.95+ln[...,1]*.8,.88)
# 5 couro gasto, 6 couro granulado
c=luma(le('Leather033B','cor')); n=le('Leather033B','nor')*2-1; fl=luma(le('fabric_leather_02','cor',.4)); gg=le('brown_leather','nor')*2-1; ms=ss(.12,.42,c-g(c,24)+.06); r=le('Leather033B','rug')[...,0]
poe('couro',.32,(norm(c,.5,.9)*.7+.15-.10*ms),ms*.8,0,n[...,0]*2.5+gg[...,0]*.35,n[...,1]*2.5+gg[...,1]*.35,(r*.8+.22))
c=luma(le('Leather028','cor')); r=le('Leather028','rug')[...,0]; g2=luma(le('Leather028','rug')); poe('couro_grao',.22,norm(c,.5,2.0),ss(.62,.95,g2)*.35,0,gg[...,0]*.9,gg[...,1]*.9,r*.55+.33)
# 7 pele de bicho: mechas penteadas para baixo
hx=np.zeros((N,N),np.float32); cor=np.zeros((N,N),np.float32)
for i in range(5200):
    x,y=rng.random(2)*N; L=rng.uniform(26,70); a=rng.normal(0,.22)+.35*np.sin(x/N*6.283)*np.cos(y/N*6.283); cu=rng.normal(0,.012); w=rng.uniform(.8,1.9); z=i/5200; tom=rng.uniform(.55,1.)
    px,py=x,y
    for s in range(int(L)):
        a+=cu; px+=np.sin(a); py+=np.cos(a); ta=1-s/L; ww=max(w*ta**.5,.5)
        for ox in range(-int(ww),int(ww)+1):
            X=int(px+ox)%N; Y=int(py)%N; hx[Y,X]=z*4+ (1-abs(ox)/(ww+.5))*1.4+ s/L*2; cor[Y,X]=tom*(.45+.65*s/L)
hh=g(hx,.6); nx,ny=nmap(hh,.6); cv=hh-g(hh,6); poe('pele',.16,norm(g(cor,.5)+cv*.05,.5,.95),ss(.75,1.05,cor)*.6,0,nx,ny,.86)
# 8 malha de anéis
c=luma(le('Chainmail004','cor',.5)); n=le('Chainmail004','nor',.5)*2-1; r=le('Chainmail004','rug',.5)[...,0]; m=ss(.06,.2,c); f4=lambda a:np.tile(np.asarray(Image.fromarray(a.astype(np.float32)).resize((N//2,N//2),Image.LANCZOS)),(2,2))
poe('malha',.115,f4(norm(c,.5,1.05)*(.25+.75*m)),0,f4(m),f4(n[...,0]),f4(n[...,1]),f4(r*.5+.30))
# 9 aço batido, 10 ferro velho, 11 latão
def metal(nome,d,tile,mart,base,ferr,rs,esc2=None,lk=1):
    c=le(d,'cor'); l=luma(c); r=le(d,'rug')[...,0]; n=le(d,'nor')*2-1; pt=rng.random((mart*mart,2)); m=np.zeros((N,N),np.float32)
    for x,y in pt*N:
        s=rng.uniform(16,34); dx=np.minimum(abs(xx-x),N-abs(xx-x)); dy=np.minimum(abs(yy-y),N-abs(yy-y)); q=(1-(dx*dx+dy*dy)/(s*s)).clip(0); m-=q*q*rng.uniform(.5,1.4)
    nx,ny=nmap(g(m,1.5),1.1*base); 
    sc=Image.new('L',(N*2,N*2),0); dd=ImageDraw.Draw(sc)
    for i in range(150):
        x,y=rng.random(2)*N*2; a=rng.normal(.7,.9); L=rng.uniform(20,260); q=int(rng.uniform(40,170))
        for ox in(-2*N,0,2*N):
            for oy in(-2*N,0,2*N): dd.line([x+ox,y+oy,x+ox+np.cos(a)*L,y+oy+np.sin(a)*L],fill=q,width=int(rng.integers(1,3)))
    risc=np.asarray(sc.resize((N,N),Image.LANCZOS),np.float32)/255; sx,sy=nmap(-risc*1.5,1.)
    man=ss(.55,.95,r)*ferr if ferr else 0; poe(nome,tile,norm(l,.5,lk)*(1-.25*sujo)+.06+risc*.12,man,1-np.asarray(man)*.85,nx+n[...,0]+sx,ny+n[...,1]+sy,(rs+r*(.16 if nome=='aco' else .3)+risc*.12+sujo*.10))
metal('aco','Metal050C',.30,14,.55,.10,.24); metal('ferro','Metal059C',.28,18,.9,.8,.34,lk=.7); metal('latao','Metal048C',.22,11,.7,.35,.20)
# 12 madeira
c=le('wood_table_worn','cor'); n=le('wood_table_worn','nor')*2-1; vei=ruido(5,an=(6,.35),s=11); poe('madeira',.35,norm(luma(c),.5,1.1)+vei*.035,ss(.8,2,vei)*.35,0,n[...,0]*1.5+nmap(vei*.8,1)[0],n[...,1]*1.5,le('wood_table_worn','rug')[...,0]*.6+.22)
# 13 enfeites: 8 faixas de 64 px (u repete a cada 0,16 m)
S=4; W=N*S; H=64*S; ht=np.zeros((N,N),np.float32); ma=np.zeros((N,N),np.float32); me=np.zeros((N,N),np.float32); lu=np.full((N,N),.5,np.float32); ru=np.full((N,N),.8,np.float32)
def tela(): i=Image.new('L',(W,H),0); return i,ImageDraw.Draw(i)
red=lambda i:np.asarray(i.resize((N,64),Image.LANCZOS),np.float32)/255
vb=(np.arange(64)+.5)/64; vb=np.repeat(vb[:,None],N,1); ub=np.repeat(((np.arange(N)+.5)/N)[None],64,0); lc=norm(luma(le('Leather028','cor')),.5,1.5)
borda=lambda w:ss(0,w,vb)*ss(0,w,1-vb)
def faixa(k,h,m,mt,l,r): s=slice(k*64,k*64+64); ht[s]=h; ma[s]=m; me[s]=mt; lu[s]=l; ru[s]=r
# f0 correia de couro com pesponto duplo
i,d=tela(); 
for k in range(32):
    x=k*W/32
    for y in(.17,.83): d.rounded_rectangle([x+W/32*.18,H*y-H*.028,x+W/32*.8,H*y+H*.028],H*.028,fill=255)
p=red(i); suc=np.exp(-((np.abs(vb-.5)-.33)/.03)**2); faixa(0,borda(.13)*5-suc*1.6+p*1.6,p*.95+(1-borda(.07))*.5,0,lc[:64]*(.62+.38*borda(.1))-.12*suc*(1-p),.62-.1*p)
# f1 bordado: ramo ondulado com folhas
i,d=tela(); on=lambda x:H*.5+np.sin(x/W*2*np.pi*4)*H*.17
d.line([(x,on(x)) for x in range(-8,W+9,4)],fill=255,width=10*S//2)
def folha(x,y,a,L,w):
    q=[(t*L,np.sin(t**.7*np.pi)*w) for t in np.linspace(0,1,12)]; q=q+[(a0,-b0) for a0,b0 in q[::-1]]
    for ox in(-W,0,W): d.polygon([(x+ox+np.cos(a)*p0-np.sin(a)*p1,y+np.sin(a)*p0+np.cos(a)*p1) for p0,p1 in q],fill=255)
for k in range(8):
    x=(k+.5)*W/8; s=-1 if k%2 else 1
    for a,L in((-1.57*s,.40),(-.75*s,.32),(-2.35*s,.32)): folha(x,on(x)*.5+H*.25+s*H*.10,a,H*L,H*.075)
    for ox in(-W,0,W): d.ellipse([x-W/16+ox-H*.06,H*.5-H*.06,x-W/16+ox+H*.06,H*.5+H*.06],fill=255)
for y in(.07,.93): d.rectangle([0,H*(y-.035),W,H*(y+.035)],fill=255)
p=red(i); fi=np.sin((ub*N+vb*64)*np.pi*2/3.1)*.5+.5; faixa(1,g(p,.8)*2.6+fi*p*.5,p,0,.5+(fi-.5)*.35*p-.12*(g(p,2)-p).clip(0),.75-.28*p)
# f2 galão tecido em losangos
q=(np.abs(((ub*16)%1)-.5)*2+np.abs(vb-.5)*2.2); p=ss(.05,.14,np.abs(q-.8)-.08)*1.; p2=(q<.36); m=((1-p)+p2+(np.abs(np.abs(vb-.5)-.43)<.035)).clip(0,1); th=np.sin(ub*N*np.pi*2/4)*np.sin(vb*64*np.pi*2/4); faixa(2,g(m.astype(np.float32),.7)*1.5+th*.7+borda(.06)*2,m,0,.48+th*.12,.86)
# f3 friso de metal lavrado: contas nas bordas e voluta em relevo
i,d=tela(); d.line([(x,on(x)) for x in range(-8,W+9,4)],fill=255,width=7*S//2)
for k in range(8):
    x=(k+.5)*W/8; s=-1 if k%2 else 1; q=[]
    for t in np.linspace(0,5.2,60): rr=H*.2*(1-t/6.2); q.append((x+np.cos(-1.57*s+t*s)*rr,H*.5+s*H*.02+np.sin(-1.57*s+t*s)*rr))
    d.line(q,fill=255,width=6*S//2)
ct=np.sqrt((((ub*40)%1-.5)*N/40)**2+((np.minimum(vb,1-vb)-.09)*64)**2); conta=np.sqrt((1-(ct/5.2)**2).clip(0)); p=g(red(i),.9); sul=np.exp(-((np.minimum(vb,1-vb)-.2)/.018)**2); faixa(3,p*5+conta*5+borda(.04)*2-sul*2,.0,1,.44+.26*p+.2*conta-.25*sul-.15*(1-p)*(np.abs(vb-.5)<.28),.30+.22*(1-p))
# f4 cordão torcido
ph=(ub*20+vb*1.1)%1; r0=np.sqrt((1-((vb-.5)/.46)**2).clip(0)); t0=np.abs(np.sin(ph*np.pi))**.6; faixa(4,r0*14+t0*5*r0,0,0,(.25+.35*t0)*(.4+.6*r0)+np.sin((ph*7+vb*3)*6.283)*.05,.85)
# f5 cadarço em X sobre fenda
i,d=tela(); K=8
for k in range(-1,K+1):
    x=k*W/K
    d.line([x,H*.17,x+W/K,H*.83],fill=170,width=int(H*.085)); d.line([x,H*.83,x+W/K,H*.17],fill=255,width=int(H*.085))
il=Image.new('L',(W,H),0); d=ImageDraw.Draw(il)
for k in range(K+1):
    for y in(.17,.83): d.ellipse([k*W/K-H*.09,H*(y-.09),k*W/K+H*.09,H*(y+.09)],fill=255)
p=red(i); il=red(il); fenda=ss(.2,.27,np.abs(vb-.5)); faixa(5,fenda*4+g(p,.7)*4-il*(p<.2)*2,(p>.2)*.9,0,(.12+.38*fenda)*(1-.5*il*(p<.2))*(p<.2)+(p>=.2)*(.3+.3*p),.7)
# f6 cinta de ferro com rebites
ct=np.sqrt((((ub*8)%1-.5)*64)**2+((vb-.5)*64)**2); reb=np.sqrt((1-(ct/9.5)**2).clip(0)); an=np.exp(-((ct-11)/1.8)**2); faixa(6,borda(.09)*4+reb*7-an*1.3,0,1,.5+.14*reb-.2*an-.2*(1-borda(.08)),.42+.1*(1-reb))
# f7 bainha dobrada com ponto de luva
pt=np.exp(-((((ub*32+(vb)*.9)%1)-.5)/.13)**2)*(np.abs(vb-.42)<.27); rl=np.sqrt((1-((vb-.4)/.4)**2).clip(0)); faixa(7,rl*6-pt*1.8+g(pt,.8)*1.5,pt*.9,0,lc[64:128]*.0+.5*(.55+.45*rl)-.1*pt+.15*pt,.88)
nx=np.zeros((N,N));ny=np.zeros((N,N))
for k in range(8):
    s=slice(k*64,k*64+64); a=np.pad(ht[s],((1,1),(0,0)),'edge'); dx=(np.roll(a,-1,1)-np.roll(a,1,1))[1:-1]/2; dy=(a[2:]-a[:-2])/2; l=np.sqrt(dx*dx*.5+dy*dy*.5+1); nx[s]=-dx*.7/l; ny[s]=dy*.7/l
poe('enfeite',.16,lu,ma,me,nx,ny,ru)
# 14 brunea: pano com fileiras de rebites; 15 escamas
l=luma(le('velour_velvet','cor')); cx=(u*6)%1-.5; ln_=np.floor(v*3); cy=(v*3)%1; RX=[]
reb=np.zeros((N,N),np.float32); an=reb.copy()
for o in(-.0,):
    for dx0 in(-.22,0,.22):
        ct=np.hypot((((u*3+dx0)%1)-.5)*N/3,(cy-.2)*N/3-(6 if dx0==0 else 0)); reb=np.maximum(reb,np.sqrt((1-(ct/7.5)**2).clip(0))); an=np.maximum(an,np.exp(-((ct-9)/3)**2))
pl=(ss(0,.09,cy)*ss(0,.05,1-cy)); jun=ss(0,.05,np.minimum((u*3)%1,1-(u*3)%1)); nx,ny=nmap(pl*4+jun*1.0+reb*6-an*1.6,1.); m=(reb>.05).astype(np.float32); m=g(m,.5)
poe('brunea',.27,(norm(l,.5,1.8)*(.72+.28*pl)*(1-.35*an))*(1-m)+m*(.42+.2*reb),m*.98,m,nx,ny,.9*(1-m)+.38*m)
nxs=8; nys=8; H0=np.full((N,N),-1.,np.float32); idm=np.zeros((N,N)); cz=np.zeros((N,N),np.float32)
for r_ in reversed(range(nys+2)):
    for c_ in range(nxs+1):
        x0=(c_+.5*(r_%2))/nxs; y0=(r_-1)/nys; tn=rng.uniform(-.09,.09)
        for ox in(-1,0,1):
            dx=(u-x0-ox)*nxs; dy=(v-y0)*nys; ins=(np.abs(dx)<.5)&(dy>0)&(dy<1.9)&(dy<1.45+.42*np.sqrt((1-(dx/.5)**2).clip(0))); z=dy*.5+r_*.0; alt=dy*4.5+(1-(dx*2)**2)*3.5
            # a fileira de cima cobre a de baixo
            cz=np.where(ins,tn,cz); H0=np.where(ins,alt,H0); idm=np.where(ins,dy,idm)
H0=np.where(H0<0,0,H0)
E_=H0-g(H0,5); nx,ny=nmap(g(H0,.7),.8); poe('escama',.14,(.5+cz+E_*.035-.18*ss(.9,0,idm%2)).clip(.05,1),ss(.9,1.8,idm)*.25,1,nx,ny,.42+.2*sujo)
# 16 dobras de pano (macro), 17 amassados e riscos (macro)
def dobras(s,an,f): z=ruido(f,an=an,s=s); w=ruido(3,s=s+1); X=(xx+w*16)%N; Y=(yy+np.roll(w,99,0)*16)%N; z=nd.map_coordinates(z,[Y,X],order=1,mode='wrap'); return g(1-np.abs(z)*.9,2)
h=dobras(21,(1.5,.75),3)*14+dobras(33,(.9,1.3),5)*7; h=np.maximum(h,g(h,12)-3); nx,ny=nmap(g(h,2.5),.5); poe('m_pano',.75,norm(h-h.min(),.5,.5),sujo,0,nx,ny,.5+ruido(4,s=8)*.12)
h=ruido(4,s=41)*5+ruido(14,s=42)*1.1; nx,ny=nmap(g(h,2),.42); poe('m_duro',.6,.5+ruido(5,s=43)*.08,ss(.2,1.6,ruido(4,s=44)),0,nx,ny,.5+ruido(6,s=45)*.14)
os.makedirs(OUT,exist_ok=True); q=lambda a:Image.fromarray((np.concatenate(a)*255+.5).astype(np.uint8))
q(A).save(OUT+'/matA.webp',quality=86,method=6); q(B).save(OUT+'/matB.webp',quality=90,method=6); json.dump({'nomes':nomes,'metros':esc},open(OUT+'/mat.json','w'))
W=Image.new('RGB',(6*300,3*2*300)); 
for i in range(len(A)): W.paste(Image.fromarray((A[i]*255).astype(np.uint8)).resize((298,298)),(i%6*300,i//6*600)); b=B[i].copy(); W.paste(Image.fromarray((b*255).astype(np.uint8)).resize((298,298)),(i%6*300,i//6*600+300))
W.save(sys.argv[3] if len(sys.argv)>3 else OUT+'/../../prev.png'); print(len(A),os.path.getsize(OUT+'/matA.webp')//1024,os.path.getsize(OUT+'/matB.webp')//1024)
