# Gera os quadros de andar e correr do herói a partir dos desenhos originais:
# o corpo de cima fica igual e cada perna é movida com os próprios pixels (nada é redesenhado).
from PIL import Image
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

# parado: respira e pisca
base=pad(load('idle_01'))
for k,(dy,sc,bl) in enumerate([(0,0,0),(0,-1,0),(1,-1,0),(1,0,0),(1,1,0),(0,1,0),(0,0,1),(0,0,0)]):
    hd=[v for v in HEAD['idle_01']]; h=[hd[0]+PAD,hd[1]+PAD,hd[2],hd[3]+PAD,hd[4]+PAD,hd[5],hd[6]]
    f=flutter(base,h,sc)
    if bl: f=blink(f,h)
    if k==7: f=shifted(f,36,0,.03)
    if dy: f=shifted(f,36,dy,0)
    add(f'idle{k+1}',f,'idle_01',0,dy)
cycle('walk',8,'idle_01',36,'idle_01',35,4.6,3,1)
cycle('run',8,'run_01',35,'idle_01',35,7.5,5,2,off=4)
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

# folha única
W=512; x=y=rh=0; rects={}
for name,img,hd in frames:
    if x+img.width>W: x=0; y+=rh+1; rh=0
    rects[name]=[x,y,img.width,img.height]+hd; x+=img.width+1; rh=max(rh,img.height)
sheet=Image.new('RGBA',(W,y+rh),(0,0,0,0))
for name,img,hd in frames: sheet.paste(img,tuple(rects[name][:2]))
sheet.save(f'{D}/quadros.png',optimize=True)
json.dump(rects,open(f'{D}/quadros.json','w'),separators=(',',':'))
print(len(frames),'quadros; diferentes:',len({img.tobytes()+str(img.size).encode() for _,img,_ in frames}))
