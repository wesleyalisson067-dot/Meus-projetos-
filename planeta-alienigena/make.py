# Monta o vídeo a partir dos quadros-chave.
#   python make.py cena PASTA N [LARGURAxALTURA] [QUADROS a,b,c -> imagens de conferência]
#   python make.py final PASTA TRILHA.wav SAIDA.mp4
from common import *; import sys,subprocess,glob,re,cv2,time
FD=.5
def nf(s): return round(DUR[s]*FPS)
# ---------- criaturas aladas (corpo de arraia, asas que batem, cauda longa)
def creature(p,h,size,ph,col,bank=0.):
    f=np.array(h,float);f/=np.linalg.norm(f);r=np.cross(f,[0,0,1]);r/=np.linalg.norm(r);u=np.cross(r,f);r,u=r*math.cos(bank)+u*math.sin(bank),u*math.cos(bank)-r*math.sin(bank)
    X=lambda a,b,c:np.array(p)+size*(r*a+f*b+u*c); T=[]; dark=np.array(col)*.55
    def tri(a,b,c,k): T.append(np.r_[a,b,c,k])
    n=7; fl=lambda x:(.46*math.sin(ph-1.5*x)*x**1.35+.07*x*(1-x))  # a ponta da asa bate com atraso
    for sd in(-1,1):
        L_=[];B_=[]
        for i in range(n+1):
            x=i/n; ch=.30*(1-x)**.75+.018; sw=.10-.36*x**1.7; z=fl(x)*1.; a=x*(1-.10*abs(math.sin(ph)))
            L_.append(X(sd*(.05+a),sw+ch*.55,z)); B_.append(X(sd*(.05+a),sw-ch*(.75+.12*math.sin(i*2.4)),z-.015))
        for i in range(n):
            k=np.array(col)*(1-.45*(i/n)); tri(L_[i],L_[i+1],B_[i],k); tri(L_[i+1],B_[i+1],B_[i],k*.92)
    ring=[(.52,.0),(.40,.05),(.12,.085),(-.18,.06),(-.42,.02),(-1.15,.004)]
    for (y0,r0),(y1,r1) in zip(ring,ring[1:]):
        w0,w1=[.05*math.sin(ph*.5+y*3)*(y<-.2)*abs(y) for y in(y0,y1)]
        for q in range(6):
            a,b=q/6*2*math.pi,(q+1)/6*2*math.pi; P_=lambda y,rr,t,w:X(rr*math.cos(t),y,rr*.75*math.sin(t)+w); k=dark if math.sin((a+b)/2)>0 else np.array(col)*1.15
            tri(P_(y0,r0,a,w0),P_(y1,r1,a,w1),P_(y1,r1,b,w1),k); tri(P_(y0,r0,a,w0),P_(y1,r1,b,w1),P_(y0,r0,b,w0),k)
    return T
def fish(p,h,size,ph,col): # peixe: corpo achatado que ondula, cauda e nadadeiras
    f=np.array(h,float);f/=np.linalg.norm(f);r=np.cross(f,[0,0,1]);r/=np.linalg.norm(r);u=np.cross(r,f);p=np.array(p);T=[];col=np.array(col)
    ys=[.5,.36,.12,-.15,-.36,-.46];rs=[.01,.12,.20,.15,.055,.03];X=lambda y,a,rr:p+size*(f*y+r*(rr*.42*math.cos(a)+.07*math.sin(ph-(.5-y)*3.4)*(.62-y)*1.4)+u*rr*math.sin(a))
    yn=np.linspace(.5,-.46,13); rs=list(np.interp(yn,ys[::-1],rs[::-1])*np.interp(yn,[-.46,0,.42,.5],[1,1.04,1.12,1])); ys=list(yn)
    for i in range(12):
        for q in range(14):
            a,b=q/14*2*math.pi,(q+1)/14*2*math.pi;ym=(ys[i]+ys[i+1])/2;k=col*(.98-.34*math.sin((a+b)/2))*(1-.5*math.exp(-((ym-.13)/.035)**2)-.4*math.exp(-((ym+.16)/.03)**2))*(.12 if i==1 and abs(math.sin((a+b)/2)-.25)<.25 else 1.);A,B,C_,D=X(ys[i],a,rs[i]),X(ys[i+1],a,rs[i+1]),X(ys[i+1],b,rs[i+1]),X(ys[i],b,rs[i]);T+=[np.r_[A,B,C_,k],np.r_[A,C_,D,k]]
    e=X(-.44,0,0);w=r*.16*math.sin(ph-3.6)*size;T+=[np.r_[e,p+size*(f*-.74+u*.20)+w,p+size*f*-.60+w*.7,col*1.2],np.r_[e,p+size*(f*-.74-u*.20)+w,p+size*f*-.60+w*.7,col*1.2],np.r_[X(.18,1.57,.18),X(-.22,1.57,.10),p+size*(f*-.18+u*.33),col*.9]]
    return T
def _asa(P,n=28): # contorno suave (Catmull-Rom fechada)
    P=np.array(P,float);k=len(P);O=[]
    for j in range(n):
        u=j/n*k;i=int(u);f=u-i;a,b,c,d=P[(i-1)%k],P[i%k],P[(i+1)%k],P[(i+2)%k];O.append(.5*(2*b+(c-a)*f+(2*a-5*b+4*c-d)*f*f+(3*b-a-3*c+d)*f**3))
    return np.array(O)
ASAS=((_asa([(.02,.10),(.22,.36),(.52,.60),(.84,.70),(.92,.58),(.80,.34),(.66,.14),(.36,.02),(.06,.0)]),np.array([.22,.14]),1.),(_asa([(.03,.03),(.32,.03),(.58,-.08),(.68,-.28),(.58,-.46),(.44,-.54),(.40,-.80),(.32,-.56),(.14,-.36),(.04,-.14)]),np.array([.16,-.08]),.8))
def butterfly(p,h,size,ph,col): # borboleta: asas com contorno proprio, nervuras e borda escura
    f=np.array(h,float);f/=np.linalg.norm(f);r=np.cross(f,[0,0,1]);r/=np.linalg.norm(r);u=np.cross(r,f);p=np.array(p);T=[];col=np.array(col);an=.25+.95*math.sin(ph);esc=np.array([.035,.022,.03])
    for sd in(-1,1):
        o=r*sd*math.cos(an)+u*math.sin(an)
        for O,c,ks in ASAS:
            n=len(O);rr=(0,.35,.62,.80,.90,1.);V3=[[p+size*(o*q[0]+f*q[1]) for q in c+(O-c)*k] for k in rr]
            for m,k_ in enumerate((.20,.34,.48,.30,None)):
                for i in range(n):
                    kc=esc if k_ is None else col*ks*k_*(.60 if i%4==0 else 1.);j=(i+1)%n;T.append(np.r_[V3[m][i],V3[m+1][i],V3[m+1][j],kc])
                    if m: T.append(np.r_[V3[m][i],V3[m+1][j],V3[m][j],kc])
    for i in range(6):
        v=lambda q:p+size*.032*(r*math.cos(q)+u*math.sin(q));q0,q1=i*1.0472,(i+1)*1.0472;T.append(np.r_[v(q0),v(q1),p+size*f*.26,esc]);T.append(np.r_[v(q0),v(q1),p-size*f*.40,esc])
    for sd in(-1,1): e=p+size*(f*.46+r*sd*.14+u*.05);T.append(np.r_[p+size*f*.22,e,e+size*(r*.012+f*.012),esc])
    return T
KIND={(8,0):fish,(8,1):fish,(8,2):fish,(10,0):butterfly,(10,1):butterfly,(5,0):butterfly}
MULTI={10:[(1.,.30,.55),(.15,.75,1.),(1.,.70,.10),(.75,.35,1.)],5:[(1.,.55,.75),(.65,.55,1.)]}
FLOCK={ # n, centro no início, velocidade, espalhamento, tamanho, cor
 2:[(9,(-34,88,40),(5.2,3.0,.25),(17,24,7),3.6,(.30,.24,.22)),(1,(20,8,14.5),(-4.6,6.5,.75),(0,0,0),2.7,(.36,.24,.17))],
 3:[(11,(-95,-190,95),(13,9,1.0),(42,50,16),11.,(.34,.22,.20)),(2,(80,-300,118),(-15,12,1),(16,12,6),8.5,(.38,.25,.2))],
 7:[(16,(-75,60,118),(9,5,.9),(38,60,16),8.,(.26,.20,.24)),(3,(40,-85,92),(-10,8,2.2),(11,12,5),6.,(.34,.22,.20))],
 5:[(7,(1.5,-1,2.6),(.25,.3,.03),(3.2,6,1.1),.34,(1,1,1))],
 8:[(46,(-7,4,5.2),(1.5,.55,.03),(3.6,2.2,1.1),.55,(1.,.62,.10)),(34,(9,9,4.0),(-1.3,-.2,.05),(3.4,2.4,1.0),.50,(.20,.65,1.)),(9,(-3,-5,2.5),(.75,.8,.02),(1.5,1.3,.5),.36,(1.,.30,.45)),(3,(9,20,9.6),(-1.5,-.9,-.10),(4.,4.,1.4),3.2,(.10,.16,.22))],
 9:[(9,(-70,150,62),(9,5,.8),(30,30,12),7.5,(.16,.13,.15))],
 10:[(11,(.8,-1,4.6),(.2,.45,.06),(3.6,6.5,1.5),.62,(1,1,1)),(14,(3,22,8.5),(.1,.4,.05),(12,14,3.5),1.5,(1,1,1)),(7,(-30,110,48),(6,3,.4),(18,20,8),4.5,(.30,.22,.24))]}
def flock(s,t):
    T=[]
    for g,(n,c,v,sp,sz,col) in enumerate(FLOCK.get(s,[])):
        r=np.random.default_rng(s*10+g); v=np.array(v,float)
        for i in range(n):
            o=r.uniform(-1,1,3)*sp; w=r.uniform(.8,1.25); a=r.uniform(0,6.28); fq=r.uniform(2.6,3.5)*(1.25 if sz<3 else .85)
            wob=np.array([math.sin(t*.5*w+a),math.cos(t*.43*w+a),.6*math.sin(t*.9*w+a)])*np.array(sp)*.12; dv=np.array([math.cos(t*.5*w+a)*.5*w,-math.sin(t*.43*w+a)*.43*w,.54*w*math.cos(t*.9*w+a)])*np.array(sp)*.12
            fn=KIND.get((s,g))
            if fn: cl_=np.array(MULTI[s][i%len(MULTI[s])]) if s in MULTI else np.array(col); amp=1. if fn is fish else 2.4; T+=fn(np.array(c)+o+v*t+wob*amp,v+dv*(.5 if fn is fish else 1.6),sz*r.uniform(.75,1.2),(9*w if fn is fish else 11*w)*t+a,cl_*r.uniform(.8,1.15)); continue
            glide=.35+.65*max(0,min(1,1.5*math.sin(t*.7+a*2)+.8)); ph=fq*2*t+a
            T+=creature(np.array(c)+o+v*t+wob,v+dv,sz*r.uniform(.8,1.15),ph,np.array(col)*r.uniform(.8,1.2),.25*math.sin(t*.5*w+a))
            _=glide
    return np.ascontiguousarray(np.array(T,np.float32)) if T else None
# ---------- partículas: caixa que acompanha a câmera
PART={4:(190,(9,13,6),.0045,(1.8,1.6,1.1),.45),5:(170,(9,13,6),.0045,(2.2,1.4,1.0),.45),6:(260,(9,14,6),.006,(.9,1.9,.7),1.0),9:(430,(16,26,14),.014,(5.5,1.5,.22),1.5),10:(170,(10,15,7),.0050,(1.8,1.6,1.1),.40)}
def parts(s,t,c):
    if s not in PART: return None
    n,B,sz,col,k=PART[s]; r=np.random.default_rng(900+s); B=np.array(B,float); p0=r.random((n,3))*B; a=r.random((n,3))*6.28; w=r.uniform(.25,.8,(n,3))
    p=p0+np.array({9:[1.1,.3,2.3]}.get(s,[.16,-.05,.07]))*t+.22*np.sin(w*t+a); ce=c[:3]+c[9:12]*B[1]*.5; p=ce+(p-ce)%B-B/2
    tw=(.55+.45*np.sin(t*r.uniform(.8,2.6,n)+a[:,0]))*k*r.uniform(.3,1.,n)**1.5; col=np.array(col)*np.ones((n,1))
    d=np.linalg.norm(p-c[:3],axis=1); f=np.clip((d-.5)/1.,0,1)*np.clip((B[1]*.62-d)/2,0,1)
    if s in(4,5,6,8,10): f*=(p[:,2]>heights(s,p[:,:2])+.05)
    return np.ascontiguousarray(np.c_[p,sz*r.uniform(.5,1.5,n),col*(tw*f)[:,None]].astype(np.float32))
class Keys:
    def __init__(s,d,n):
        s.d=d
        s.f={int(re.findall(r'_(\d+)\.npz',x)[0]):x for x in glob.glob(f'{d}/k{n}_*.npz') if '.tmp.' not in x}; s.k=sorted(s.f); s.c={}
    def get(s,i):
        if i not in s.c:
            k=np.load(s.f[i]); c=np.nan_to_num(k['c'].astype(np.float32),nan=0,posinf=50); s.c={j:v for j,v in s.c.items() if abs(j-i)<30 and len(s.c)<4}; s.c[i]=(np.ascontiguousarray(c),np.ascontiguousarray(k['z']),np.ascontiguousarray(k['cam']),float(k['wat']))
        return s.c[i]
def render(s,fr,W,H,K,fade=1.):
    if s>1: luz(s)
    t=fr/FPS; c=cam(s,t); o=np.empty((H,W,3),np.uint8)
    if s==1: z=np.full((8,8),1e9,np.float32); A=B=(np.zeros((8,8,4),np.float32),z,c,-999.); w=0.
    else:
        a=max([k for k in K.k if k<=fr],default=K.k[0]); b=min([k for k in K.k if k>=fr],default=K.k[-1]); w=0. if a==b else (fr-a)/(b-a); w=w*w*(3-2*w); A,B=K.get(a),K.get(b)
    CM=[f'{K.d}/{x}{s}_{fr:04d}.npz' for x in 'da'] if K else []; CM=[f for f in CM if os.path.exists(f)]
    if CM: # camadas dos dragões e dos astronautas, juntadas pela distância
        LR=np.zeros((H,W,4),np.float32); LZ=np.full((H,W),1e9,np.float32)
        for f in CM:
            q=np.load(f); dc=q['c'].astype(np.float32); x0,y0=q['b']; h_,w_=dc.shape[:2]; h_=min(h_,H-y0); w_=min(w_,W-x0); n,nz=dc[:h_,:w_],q['z'][:h_,:w_]; sl=np.s_[y0:y0+h_,x0:x0+w_]; v,vz=LR[sl],LZ[sl]
            fr_=(nz<vz)[...,None]; LR[sl]=np.where(fr_,n+v*(1-n[...,3:]),v+n*(1-v[...,3:])); LZ[sl]=np.where(n[...,3]<.02,vz,np.where(v[...,3]<.02,nz,np.minimum(nz,vz)))
        L.layer(P(LR),P(LZ))
    else: L.layer(None,None)
    p=parts(s,t,c); T=flock(s,t) if os.environ.get('CRIATURAS') else None
    L.frame(s,F(t),W,H,P(c),A[1].shape[1],A[1].shape[0],P(A[0]),P(A[1]),P(A[2]),P(B[0]),P(B[1]),P(B[2]),F(w),F(A[3]),0 if p is None else len(p),None if p is None else P(p),0 if T is None else len(T),None if T is None else P(T),F(fade),fr+1+s*1000,P(o)); return o
if __name__=='__main__':
    if sys.argv[1]=='cena':
        d,s=sys.argv[2],int(sys.argv[3]); W,H=map(int,sys.argv[4].split('x')) if len(sys.argv)>4 else(1080,1920); K=Keys(d,s) if s>1 else None
        if len(sys.argv)>5:
            for fr in map(int,sys.argv[5].split(',')): t0=time.time(); cv2.imwrite(f'{d}/q{s}_{fr:04d}.png',render(s,fr,W,H,K)[:,:,::-1]); print(s,fr,round(time.time()-t0,2))
            sys.exit()
        out=f'{d}/cena{s}.mp4'; pr=subprocess.Popen(['ffmpeg','-v','error','-y','-f','rawvideo','-pix_fmt','rgb24','-s',f'{W}x{H}','-r',str(FPS),'-i','-','-c:v','libx264','-preset','medium','-crf','11','-pix_fmt','yuv420p','-vf','scale=out_color_matrix=bt709:out_range=tv','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709',out+'.tmp.mp4'],stdin=subprocess.PIPE)
        t0=time.time()
        for fr in range(nf(s)): pr.stdin.write(render(s,fr,W,H,K).tobytes())
        pr.stdin.close(); assert pr.wait()==0; os.rename(out+'.tmp.mp4',out); print('CENA',s,nf(s),'quadros',round(time.time()-t0),'s')
    if sys.argv[1]=='final':
        d,a,out=sys.argv[2:5]; I=[];fl='';off=0.;prev='0:v'
        for s in ORDEM: I+=['-i',f'{d}/cena{s}.mp4']
        for s,a_ in enumerate(ORDEM[:-1],1): off+=nf(a_)/FPS-FD; fl+=f'[{prev}][{s}:v]xfade=transition=fade:duration={FD}:offset={off:.4f}[x{s}];'; prev=f'x{s}'
        end=off+nf(ORDEM[-1])/FPS; fl+=f'[{prev}]fade=t=in:st=0:d=0.8,fade=t=out:st={end-1.2:.3f}:d=1.2,format=yuv420p[v]'
        subprocess.check_call(['ffmpeg','-v','error','-y',*I,'-i',a,'-filter_complex',fl,'-map','[v]','-map',f'{len(ORDEM)}:a','-c:v','libx264','-preset','slow','-crf','17','-maxrate','28M','-bufsize','50M','-profile:v','high','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-c:a','aac','-b:a','256k','-t',f'{end:.3f}','-movflags','+faststart',out]); print('FINAL',out,end)
