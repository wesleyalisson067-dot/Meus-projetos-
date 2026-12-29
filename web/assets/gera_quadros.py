# Gera os quadros de andar e correr do herói a partir dos desenhos originais:
# o corpo de cima fica igual; pernas e braços são recortados e movidos com os próprios pixels
# (o que fica atrás do braço é pintado com a cor do tronco).
from PIL import Image, ImageDraw
import math, os, json
D=os.path.join(os.path.dirname(os.path.abspath(__file__)),'heroi')
PAD=6
load=lambda n:Image.open(f'{D}/{n}.png').convert('RGBA')

def split_col(img,hip):
    # coluna vazia (ou mais vazia) entre as duas pernas
    a=img.getchannel('A'); w,h=img.size
    cnt=[sum(1 for y in range(hip+4,h) if a.getpixel((x,y))>0) for x in range(w)]
    xs=[x for x in range(w) if cnt[x]]; lo,hi=xs[0],xs[-1]; mid=(lo+hi)/2
    return min(range(lo+4,hi-3),key=lambda x:(cnt[x],abs(x-mid)))

def leg(img,hip,x0,x1,swing,lift,dark):
    w,h=img.size; out=Image.new('RGBA',(w+PAD*2,h),(0,0,0,0)); src=img.load(); dst=out.load()
    for y in range(h-1,hip-3,-1):
        k=max(0,(y-hip))/(h-1-hip)
        dx=round(swing*k); dy=-round(lift*min(1,k*1.6))
        for x in range(x0,x1):
            p=src[x,y]
            if p[3]<128: continue
            if dark: p=(int(p[0]*.8),int(p[1]*.8),int(p[2]*.8),255)
            nx,ny=x+PAD+dx,y+dy
            if 0<=nx<out.width and 0<=ny<h: dst[nx,ny]=p
    return out

def upper(img,cut,dy,lean):
    w,h=img.size; out=Image.new('RGBA',(w+PAD*2,h),(0,0,0,0))
    for y in range(cut):
        row=img.crop((0,y,w,y+1)); dx=round((cut-y)*lean)
        if 0<=y+dy<h: out.alpha_composite(row,(PAD+dx,y+dy))
    return out

def frame(top,cut,legs,hip,col,a,amp,lift,bob,lean,off=0):
    w,h=top.size; out=Image.new('RGBA',(w+PAD*2,h),(0,0,0,0))
    s,c=math.sin(a),math.cos(a)
    lw=legs.width
    back=leg(legs,hip,0,col,amp*s,lift*max(0,c),c<0)
    front=leg(legs,hip,col,lw,-amp*s,lift*max(0,-c),c>0)
    for part in (back,front): out.paste(part,(off,h-part.height),part)
    dy=-round(bob*abs(c))
    out.alpha_composite(upper(top,cut,dy,lean))
    return out,dy

# cabeça de cada desenho original: [cabelo esq, cabelo dir, topo, rosto esq, rosto dir, olhos, queixo]
HEAD={'idle_01':[10,27,1,15,24,11,17],'run_01':[16,32,5,20,28,13,20],'attack_01':[24,38,7,27,36,13,19],'attack_02':[13,31,2,17,27,10,15],
 'attack_03':[11,28,4,15,25,14,20],'attack_04':[21,37,1,26,34,10,15],'jump_01':[9,26,10,16,22,19,24],'jump_02':[10,25,15,15,22,22,27],'jump_03':[11,26,11,15,22,20,25]}
frames=[]  # (nome, imagem, cabeça)
def add(name,img,base,dx=0,dy=0):
    l,r,t,fl,fr,ey,ch=HEAD[base]
    frames.append((name,img,[l+PAD+dx,r+PAD+dx,t+dy,fl+PAD+dx,fr+PAD+dx,ey+dy,ch+dy]))

def pad(img):
    out=Image.new('RGBA',(img.width+PAD*2,img.height),(0,0,0,0)); out.paste(img,(PAD,0)); return out
def red(p): return p[3]>127 and p[0]>95 and p[1]<p[0]*.5 and p[2]<p[0]*.55
def flutter(img,head,k):
    # a ponta do cachecol (atrás da cabeça) sobe e desce um ponto
    if not k: return img
    out=img.copy(); src=img.load(); dst=out.load(); limit=head[3]-4
    pts=[(x,y,src[x,y]) for x in range(0,max(0,limit)) for y in range(head[5],min(img.height,head[6]+14)) if red(src[x,y])]
    for x,y,_ in pts: dst[x,y]=(0,0,0,0)
    for x,y,p in pts:
        if 0<=y+k<img.height: dst[x,y+k]=p
    return out
def blink(img,head):
    out=img.copy(); d=out.load(); fl,fr,ey=head[3],head[4],head[5]
    skin=d[(fl+fr)//2,ey+3]
    for x in range(fl+1,fr):
        for y in (ey-1,ey,ey+1):
            p=d[x,y]
            if p[3]>127 and (sum(p[:3])<260 or min(p[:3])>170): d[x,y]=skin if y<ey else ((150,100,80,255) if y==ey else skin)
    return out
def shifted(img,cut,dy,lean):
    # corpo de cima desloca; as pernas ficam no chão
    out=Image.new('RGBA',img.size,(0,0,0,0))
    out.alpha_composite(img.crop((0,cut-2,img.width,img.height)),(0,cut-2))
    for y in range(cut):
        row=img.crop((0,y,img.width,y+1)); dx=round((cut-y)*lean)
        if 0<=y+dy<img.height: out.alpha_composite(row,(max(0,dx),y+dy),(max(0,-dx),0))
    return out

def cycle(name,n,topn,cut,legsn,hip,amp,lift,bob,off=0):
    top,legs=load(topn),load(legsn); col=split_col(legs,hip)
    for k in range(n):
        f,dy=frame(top,cut,legs,hip,col,2*math.pi*k/n,amp,lift,bob,0,off)
        h=HEAD[topn]; hd=[h[0]+PAD,h[1]+PAD,h[2]+dy,h[3]+PAD,h[4]+PAD,h[5]+dy,h[6]+dy]
        f=flutter(f,hd,[0,-1,-1,0,0,1,1,0][k%8])
        add(f'{name}{k+1}',f,topn,0,dy)

# ---------- braços: recorte, preenchimento atrás e giro (ombro e cotovelo)
OUT=(28,14,16,255)
def red_any(p): return p[0]>95 and p[1]<p[0]*.5 and p[2]<p[0]*.55
def cut_arm(img,poly,inner):
    # tira o braço do desenho; 'inner' = colunas que têm tronco por baixo (são repintadas)
    m=Image.new('1',img.size,0); ImageDraw.Draw(m).polygon(poly,fill=1)
    body=img.copy(); arm=Image.new('RGBA',img.size,(0,0,0,0)); b=body.load(); a=arm.load(); src=img.load(); mm=m.load()
    for y in range(img.height):
        cols=[x for x in range(img.width) if mm[x,y] and src[x,y][3]>127 and not red_any(src[x,y])]
        for x in cols: a[x,y]=src[x,y]; b[x,y]=(0,0,0,0)
        fill=[x for x in cols if inner[0]<=x<inner[1]]
        if not fill: continue
        # cor do tronco: o primeiro ponto claro fora do recorte, do lado de dentro
        step=1 if inner[2]>0 else -1; x=(max(fill) if step>0 else min(fill))+step; base=None
        while 0<=x<img.width:
            p=src[x,y]
            if p[3]>127 and sum(p[:3])>110 and not mm[x,y]: base=p; break
            x+=step
        if base is None: base=(88,80,76,255)
        edge=min(fill) if step>0 else max(fill)
        for x in fill: b[x,y]=OUT if x==edge else (int(base[0]*.86),int(base[1]*.86),int(base[2]*.86),255)
    return body,arm

def scale2x(im):
    w,h=im.size; o=Image.new('RGBA',(w*2,h*2)); s=im.load(); d=o.load()
    g=lambda x,y:s[min(w-1,max(0,x)),min(h-1,max(0,y))]
    for y in range(h):
        for x in range(w):
            P=s[x,y]; A=g(x,y-1); B=g(x+1,y); C=g(x-1,y); D2=g(x,y+1)
            d[2*x,2*y]=A if C==A and C!=D2 and A!=B else P
            d[2*x+1,2*y]=B if A==B and A!=C and B!=D2 else P
            d[2*x,2*y+1]=C if D2==C and D2!=B and C!=A else P
            d[2*x+1,2*y+1]=D2 if B==D2 and B!=A and D2!=C else P
    return o
M=24  # margem de trabalho
class Arm:
    def __init__(s,arm,sh,el,hand):
        s.sh,s.el,s.hand=sh,el,hand
        W,H=arm.width+M*2,arm.height+M*2
        big=[]
        for part in (0,1):
            c=Image.new('RGBA',(W,H),(0,0,0,0))
            y0,y1=(0,int(el[1])+1) if part==0 else (int(el[1]),arm.height)
            c.paste(arm.crop((0,y0,arm.width,y1)),(M,M+y0))
            big.append(scale2x(scale2x(scale2x(c))))
        s.up,s.fore=big; s.size=(W,H)
    def _rot(s,v,a):
        r=math.radians(a); return (v[0]*math.cos(r)+v[1]*math.sin(r), -v[0]*math.sin(r)+v[1]*math.cos(r))
    def pose(s,a,bend=0):
        # a: giro do braço (positivo = para a frente/cima); bend: dobra extra do antebraço
        sh,el,hand=s.sh,s.el,s.hand
        e=s._rot((el[0]-sh[0],el[1]-sh[1]),a); ne=(sh[0]+e[0],sh[1]+e[1])
        h=s._rot((hand[0]-el[0],hand[1]-el[1]),a+bend); nh=(ne[0]+h[0],ne[1]+h[1])
        up=s.up.rotate(a,Image.NEAREST,center=((sh[0]+M)*8,(sh[1]+M)*8))
        fo=s.fore.rotate(a+bend,Image.NEAREST,center=((el[0]+M)*8,(el[1]+M)*8),translate=((ne[0]-el[0])*8,(ne[1]-el[1])*8))
        up.alpha_composite(fo)
        out=Image.new('RGBA',s.size,(0,0,0,0)); d=out.load(); u=up.load()
        for y in range(s.size[1]):
            for x in range(s.size[0]):
                p=u[x*8+4,y*8+4]
                if p[3]>127: d[x,y]=p
        return out,nh

def clean(img,n=6):
    # apaga pontinhos soltos que sobram do recorte
    d=img.load(); seen=set()
    for y in range(img.height):
        for x in range(img.width):
            if (x,y) in seen or not d[x,y][3]: continue
            comp=[(x,y)]; seen.add((x,y))
            for cx,cy in comp:
                for ox in (-1,0,1):
                    for oy in (-1,0,1):
                        X,Y=cx+ox,cy+oy
                        if 0<=X<img.width and 0<=Y<img.height and (X,Y) not in seen and d[X,Y][3]: seen.add((X,Y)); comp.append((X,Y))
            if len(comp)<n:
                for c in comp: d[c]=(0,0,0,0)
    return img
def put_arm(canvas,arm,a,bend,dx,dy,outline=True,grow=1.0,light=1.0):
    lay,nh=arm.pose(a,bend)
    cx,cy=arm.sh[0]+M,arm.sh[1]+M
    if grow!=1.0:  # o braço que vem para a frente fica um pouco mais comprido (perspectiva)
        lay=lay.transform(lay.size,Image.AFFINE,(1/grow,0,cx-cx/grow,0,1/grow,cy-cy/grow),Image.NEAREST)
        nh=(arm.sh[0]+(nh[0]-arm.sh[0])*grow, arm.sh[1]+(nh[1]-arm.sh[1])*grow)
    if light!=1.0:
        l=lay.load()
        for y in range(lay.height):
            for x in range(lay.width):
                p=l[x,y]
                if p[3] and sum(p[:3])>90 and not (p[0]>150 and p[1]>90): l[x,y]=tuple(min(255,int(v*light)) for v in p[:3])+(255,)
    d=canvas.load(); l=lay.load(); W,H=canvas.size
    pts=[(x,y) for y in range(lay.height) for x in range(lay.width) if l[x,y][3]]
    S=set(pts)
    if outline and (a or bend):
        for x,y in pts:
            for ox,oy in ((1,0),(-1,0),(0,1),(0,-1)):
                if (x+ox,y+oy) not in S:
                    X,Y=x+ox-M+dx,y+oy-M+dy
                    if 0<=X<W and 0<=Y<H and d[X,Y][3]: d[X,Y]=(52,30,28,255)
    for x,y in pts:
        X,Y=x-M+dx,y-M+dy
        if 0<=X<W and 0<=Y<H: d[X,Y]=l[x,y]
    return (nh[0]+dx,nh[1]+dy)

idle0=load('idle_01')
NEAR=[(7,22.6),(12,22.6),(14.4,26),(14.4,38),(7,38)]
body,armA=cut_arm(idle0,NEAR,(12,15,1))
near=Arm(armA,(11.5,24.5),(11,30),(10.8,34.6))
body2,armB=cut_arm(body,[(23.6,24),(30,24),(30,37.5),(22.6,37.5),(22.6,31)],(20,25,-1))
far=Arm(armB,(23.5,25),(24.5,30),(25,34.5))
run0=load('run_01')
r_body,r_back=cut_arm(run0,[(-1,20),(11.5,19.5),(11.5,22),(9,24.5),(7.5,31),(-1,31)],(10,13,1))
run_back=Arm(r_back,(11.5,21.5),(7,23.5),(4,28))
r_body,r_front=cut_arm(r_body,[(24,22.5),(28,22),(30,19.5),(37,19.5),(37,29),(28,29.5),(24,27)],(23,27,-1))
run_front=Arm(r_front,(24.5,24.5),(30,26),(33,23))
clean(body); clean(body2); clean(r_body)

# parado: respira e pisca
base=pad(load('idle_01'))
for k,(dy,sc,bl) in enumerate([(0,0,0),(0,-1,0),(1,-1,0),(1,0,0),(1,1,0),(0,1,0),(0,0,1),(0,0,0)]):
    hd=[v for v in HEAD['idle_01']]; h=[hd[0]+PAD,hd[1]+PAD,hd[2],hd[3]+PAD,hd[4]+PAD,hd[5],hd[6]]
    f=flutter(base,h,sc)
    if bl: f=blink(f,h)
    if k==7: f=shifted(f,36,0,.03)
    if dy: f=shifted(f,36,dy,0)
    add(f'idle{k+1}',f,'idle_01',0,dy)
def swing_cycle(name,n,topimg,topn,cut,legsn,hip,amp,lift,bob,arms,off=0):
    legs=load(legsn); col=split_col(legs,hip)
    for k in range(n):
        ph=2*math.pi*k/n; sw=math.sin(ph)
        f,dy=frame(topimg,cut,legs,hip,col,ph,amp,lift,bob,0,off)
        h=HEAD[topn]; hd=[h[0]+PAD,h[1]+PAD,h[2]+dy,h[3]+PAD,h[4]+PAD,h[5]+dy,h[6]+dy]
        f=flutter(f,hd,[0,-1,-1,0,0,1,1,0][k%8])
        for arm,base,A,bend,behind in arms:
            a=base*1+A*sw
            if behind:  # braço de trás: desenhado por baixo do corpo
                lay=Image.new('RGBA',f.size,(0,0,0,0)); put_arm(lay,arm,a,bend,PAD,dy,False); lay.alpha_composite(f); f=lay
            else: put_arm(f,arm,a,bend,PAD,dy)
        add(f'{name}{k+1}',f,topn,0,dy)
swing_cycle('walk',8,body2,'idle_01',36,'idle_01',35,4.6,3,1,[(far,0,-18,5,True),(near,4,30,12,False)])
swing_cycle('run',8,r_body,'run_01',35,'idle_01',35,7.5,5,2,[(run_back,8,-32,0,False),(run_front,-10,28,0,False)],off=4)
cycle('arm',8,'attack_04',31,'attack_04',31,4,2,1)
# golpe: prepara, sobe, desce e volta
for k,(src,lean,dy) in enumerate([('attack_01',0,0),('attack_01',-.06,0),('attack_02',-.04,0),('attack_02',.04,1),('attack_03',.05,1),('attack_03',.09,1),('attack_04',.04,0),('attack_04',0,0)]):
    img=pad(load(src)); cut=31
    if lean or dy: img=shifted(img,cut,dy,lean)
    add(f'atk{k+1}',img,src,round((cut-HEAD[src][5])*lean),dy)
# esquiva: agacha, salta, encolhe e aterrissa
for k,(src,dy,lean) in enumerate([('jump_01',1,.05),('jump_01',0,.1),('jump_02',0,.14),('jump_02',1,.18),('jump_03',0,.1),('jump_03',2,.04)]):
    img=shifted(pad(load(src)),36,dy,lean)
    add(f'dodge{k+1}',img,src,round((36-HEAD[src][5])*lean),dy)
# apanhando: tranco para trás
for k,(lean,dy) in enumerate([(-.08,0),(-.14,1),(-.05,0)]):
    img=shifted(base,36,dy,lean)
    add(f'hurt{k+1}',img,'idle_01',round(25*lean),dy)

# ---------- ações: corte, mineração, coleta, construção, magia, comer, beber, dormir e morrer
EXTRA={}  # nome -> [giro da folha, mão x, mão y, ângulo da ferramenta]
legs_top=35
def crouch(img,d):
    # dobra os joelhos: tira d linhas das pernas e tudo que está acima desce
    if d<=0: return img
    drop={38+round(i*11/d) for i in range(d)}
    rows=[y for y in range(img.height) if y not in drop]
    out=Image.new('RGBA',img.size,(0,0,0,0))
    for i,y in enumerate(reversed(rows)):
        out.paste(img.crop((0,y,img.width,y+1)),(0,img.height-1-i))
    return out
def lean_body(img,dx_at,cut=37):
    out=Image.new('RGBA',img.size,(0,0,0,0))
    out.alpha_composite(img.crop((0,cut,img.width,img.height)),(0,cut))
    for y in range(cut):
        x=round((cut-y)*dx_at)
        out.alpha_composite(img.crop((0,y,img.width,y+1)),(max(0,x),y),(max(0,-x),0))
    return out
def pose(a,bend=0,lean=0,cr=0,closed=False,item=None,farA=None):
    b=body if farA is None else body2
    c=Image.new('RGBA',(31+PAD*2,52),(0,0,0,0)); c.paste(b,(PAD,0))
    if closed: c=shut(c,6+PAD*0)
    c=crouch(lean_body(c,lean),cr)
    if farA is not None:
        lay=Image.new('RGBA',c.size,(0,0,0,0)); put_arm(lay,far,farA,0,PAD+round(12*lean),cr,False,grow=1.15,light=1.15); lay.alpha_composite(c); c=lay
    fwd=max(0,math.sin(math.radians(a))); up=max(0,-math.cos(math.radians(a)))
    sx=round(7*fwd+4*up) if a>0 else 0; sy=-round(3*up)   # o ombro acompanha o movimento
    hx,hy=put_arm(c,near,a,bend,PAD+round(13*lean)+sx,cr+sy,grow=1.22 if a>35 else 1.0,light=1.18 if abs(a)>20 else 1.0)
    if item: item(c,round(hx),round(hy))
    return c,[hx,hy],round(14*lean),cr
def shut(img,_=0,dx=PAD):
    out=img.copy(); d=out.load(); skin=(232,172,128,255); line=(96,52,40,255)
    for x in range(17+dx,25+dx):
        for y in (10,11,12):
            p=d[x,y]
            if p[3]>127 and (min(p[:3])>150 and abs(p[0]-p[2])<60 or (y==11 and sum(p[:3])<200 and 19+dx<=x)): d[x,y]=line if y==12 else skin
    return out
def action(name,keys,tool=False):
    for k,(kw,ang) in enumerate(keys):
        img,hand,dx,dy=pose(**kw)
        add(f'{name}{k+1}',img,'idle_01',dx,dy)
        EXTRA[f'{name}{k+1}']=[0,round(hand[0],1),round(hand[1],1),ang]
def K(a,bend=0,lean=0,cr=0,ang=0,**kw): return (dict(a=a,bend=bend,lean=lean,cr=cr,**kw),ang)
action('chop',[K(35,15,0,0,60),K(-55,-15,-.05,0,-45),K(-105,-25,-.09,0,-70),K(-130,-30,-.11,0,-95),K(135,15,0,1,10),K(95,5,.09,3,80),K(55,5,.14,4,120),K(45,15,.07,2,100)])
action('mine',[K(50,30,.02,2,60,farA=30),K(-70,-20,-.05,1,-55,farA=45),K(-125,-30,-.09,0,-90,farA=70),K(-145,-35,-.09,0,-115,farA=75),K(140,20,.02,2,5,farA=55),K(70,5,.15,5,105,farA=40),K(45,0,.19,6,145,farA=30),K(50,20,.1,4,110,farA=30)])
action('pickup',[K(15,10,.04,1),K(30,10,.11,3),K(38,8,.18,5),K(34,0,.24,8),K(30,5,.25,8),K(50,45,.17,6),K(55,75,.08,3),K(30,60,.02,1)])
action('build',[K(100,35,.03,2,20),K(130,35,0,2,-15),K(148,30,-.02,2,-35),K(115,25,.04,2,30),K(75,15,.09,3,95),K(62,10,.1,4,110),K(85,30,.07,3,70),K(100,35,.04,2,40)])
action('cast',[K(30,40,-.02,0,40,farA=10),K(55,70,-.07,1,10,farA=30),K(65,75,-.09,1,0,farA=45),K(95,5,.05,1,75,farA=55),K(100,0,.11,2,85,farA=60),K(96,0,.11,2,85,farA=55),K(75,15,.06,1,70,farA=35),K(35,25,.01,0,45,farA=10)])
def bread(c,x,y):
    d=ImageDraw.Draw(c); d.ellipse((x-1,y-4,x+4,y),fill=(150,92,40,255),outline=OUT); d.point((x+1,y-3),fill=(120,70,30,255))
def flask(tilt):
    def f(c,x,y):
        d=ImageDraw.Draw(c)
        if tilt: d.polygon([(x-1,y-1),(x+3,y-5),(x+6,y-3),(x+3,y+1)],fill=(60,130,200,255),outline=OUT); d.line((x-1,y-1,x-3,y),fill=(190,200,210,255))
        else: d.rectangle((x,y-5,x+4,y+1),fill=(60,130,200,255),outline=OUT); d.rectangle((x+1,y-7,x+2,y-6),fill=(190,200,210,255))
    return f
action('eat',[K(30,45,item=bread),K(45,80,item=bread),K(55,108,item=bread),K(62,122,item=bread),K(62,122,0,1,closed=True,item=bread),K(58,116,closed=True),K(62,120,0,1,closed=True),K(35,55,item=bread)])
action('drink',[K(30,45,item=flask(False)),K(45,80,item=flask(False)),K(58,112,-.02,item=flask(True)),K(66,120,-.06,closed=True,item=flask(True)),K(70,122,-.09,closed=True,item=flask(True)),K(66,120,-.06,closed=True,item=flask(True)),K(48,85,0,item=flask(False)),K(25,35,item=flask(False))])

def rows_shift(img,fn):
    out=Image.new('RGBA',(img.width+24,img.height),(0,0,0,0))
    for y in range(img.height): out.alpha_composite(img.crop((0,y,img.width,y+1)),(12+fn(y),y))
    return out
def lying(name,up,rot,headdx=0,headdy=0):
    # gira o desenho em pé (90 graus, sem perda); o jogo desgira, pinta a aparência e gira de volta
    x0,y0,x1,y1=up.getbbox()
    up=up.crop((x0,0,x1,up.height))
    h=HEAD['idle_01']; dx=headdx-x0
    hd=[h[0]+dx,h[1]+dx,h[2]+headdy,h[3]+dx,h[4]+dx,h[5]+headdy,h[6]+headdy]
    final=up.transpose(Image.ROTATE_90 if rot==90 else Image.ROTATE_270)
    frames.append((name,final,hd)); EXTRA[name]=[rot,0,0,0]
# dormir: de lado, cabeça no braço, joelhos dobrados e respiração
for k in range(8):
    br=[0,0,1,1,2,1,1,0][k]
    img,_,_,_=pose(52,105,closed=True)
    img=rows_shift(img,lambda y:0 if y<37 else round((y-37)*.9) if y<44 else 6-round((y-44)*.9))
    if br:  # o peito enche (lado da frente)
        o=img.copy(); seg=img.crop((12+PAD+16,25,img.width-br,35)); o.paste(seg,(12+PAD+16+min(br,2),25),seg); img=o
    lying(f'sleep{k+1}',img,90,12+PAD)
# morrer: leva o golpe, cambaleia, cai de joelhos e tomba de frente
for k,kw in enumerate([dict(a=-25,lean=-.1),dict(a=-50,bend=-10,lean=-.16,cr=1,closed=True),dict(a=-10,lean=-.05,cr=4,closed=True),
                       dict(a=10,lean=.05,cr=9,closed=True),dict(a=25,lean=.17,cr=10,closed=True),dict(a=60,lean=.34,cr=12,closed=True)]):
    img,hand,dx,dy=pose(**kw); add(f'die{k+1}',img,'idle_01',dx,dy); EXTRA[f'die{k+1}']=[0,0,0,0]
for k,(a,lift) in enumerate([(70,4),(150,1),(155,0)]):
    img,_,_,_=pose(a,10,closed=True)
    if lift: 
        t=Image.new('RGBA',(img.width+lift,img.height),(0,0,0,0)); t.paste(img,(0,0)); img=t  # ainda no ar (vira altura depois de girar)
    lying(f'die{k+7}',img,270,PAD)

# folha única
W=512; x=y=rh=0; rects={}
for name,img,hd in frames:
    if x+img.width>W: x=0; y+=rh+1; rh=0
    rects[name]=[x,y,img.width,img.height]+hd+EXTRA.get(name,[]); x+=img.width+1; rh=max(rh,img.height)
sheet=Image.new('RGBA',(W,y+rh),(0,0,0,0))
for name,img,hd in frames: sheet.paste(img,tuple(rects[name][:2]))
sheet.save(f'{D}/quadros.png',optimize=True)
json.dump(rects,open(f'{D}/quadros.json','w'),separators=(',',':'))
print(len(frames),'quadros; diferentes:',len({img.tobytes()+str(img.size).encode() for _,img,_ in frames}))
