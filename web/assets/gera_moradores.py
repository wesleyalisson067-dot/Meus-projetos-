# Moradores com corpo e roupa próprios (anciã, mercador, guarda, aldeão), desenhados pixel a pixel por formas:
# contorno escuro + 3 tons, sem anti-aliasing. Gera moradores/moradores.png e moradores.json.
# As cores de roupa (TUNICA), cabelo (CABELO) e pele (PELE) são fixas para o jogo poder trocá-las.
from PIL import Image, ImageDraw
import math, os, json
D=os.path.join(os.path.dirname(os.path.abspath(__file__)),'moradores')
W,H=56,60; FLOOR=H-1
def rgb(h): return tuple(int(h[i:i+2],16) for i in (1,3,5))+(255,)
T=lambda *a:[rgb(c) for c in a]
OUT=rgb('#1c0e10')
PELE=T('#b97a52','#e6a878','#fcc997'); CABELO=T('#4a2a16','#6e4426','#946038')
TUNICA=T('#2c5a2a','#417a35','#5f9a48')
CINZA=T('#77747a','#a8a5aa','#d6d3d8'); COURO=T('#3e2414','#64401f','#8a5a36'); CALCA=T('#2e2a2c','#46403f','#5e5654')
ROXO=T('#35204a','#523270','#74509a'); VERM=T('#6e1e1c','#a0332c','#c8503c'); VINHO=T('#4a2432','#6e3848','#905060')
XALE=T('#7a5a30','#a88248','#d0aa68'); FERRO=T('#4a545e','#7a8894','#b8c6d0'); PALHA=T('#9a7422','#dcb24e','#fbe9a0')
MADEIRA=T('#4a2a12','#7c4c22','#b07a3e'); LONA=T('#6a5434','#9a7c4c','#c4a66c'); OURO=T('#a8700f','#e0b02c','#ffe880')

class Tela:
    def __init__(s): s.im=Image.new('RGBA',(W,H),(0,0,0,0))
    def paint(s,mask,t,line=True):
        m=mask.load(); d=s.im.load()
        at=lambda x,y:0<=x<W and 0<=y<H and m[x,y]
        if line:
            for y in range(H):
                for x in range(W):
                    if not at(x,y) and (at(x-1,y) or at(x+1,y) or at(x,y-1) or at(x,y+1)): d[x,y]=OUT
        for y in range(H):
            for x in range(W):
                if at(x,y): d[x,y]=t[0] if not at(x+1,y) or not at(x,y+2) or not at(x+2,y) else t[2] if not at(x-2,y) or not at(x,y-2) else t[1]
    def _m(s,fn):
        m=Image.new('1',(W,H),0); fn(ImageDraw.Draw(m)); return m
    def P(s,pts,t,line=True): s.paint(s._m(lambda d:d.polygon([(round(x),round(y)) for x,y in pts],fill=1)),t,line)
    def E(s,cx,cy,rx,ry,t,line=True): s.paint(s._m(lambda d:d.ellipse((round(cx-rx),round(cy-ry),round(cx+rx),round(cy+ry)),fill=1)),t,line)
    def L(s,pts,w,t,line=True):
        def f(d):
            d.line([(round(x),round(y)) for x,y in pts],fill=1,width=w)
            for x,y in pts: d.ellipse((round(x-w/2+.5),round(y-w/2+.5),round(x+w/2-.5),round(y+w/2-.5)),fill=1)
        s.paint(s._m(f),t,line)
    def R(s,x,y,w,h,c): ImageDraw.Draw(s.im).rectangle((round(x),round(y),round(x+w-1),round(y+h-1)),fill=c)

def seg(a,ang,n):  # ponto a n pixels de 'a'; 0 = para baixo, positivo = para a frente
    r=math.radians(ang); return (a[0]+n*math.sin(r), a[1]+n*math.cos(r))
def limb_arm(c,sh,a1,a2,cloth,l1=8,l2=8,w=5):
    el=seg(sh,a1,l1); hand=seg(el,a2,l2)
    c.L([sh,el],w,cloth); c.L([el,seg(el,a2,l2-2)],w-1,cloth)
    c.E(hand[0],hand[1],2,2,PELE)
    return hand
def legs(c,hip,ph,walk,cloth,boot,length,w=5,stride=26):
    feet=[]
    for side,off,dx in ((0,math.pi,-3),(1,0,3)):  # trás, frente
        a=math.sin(ph+off)*stride if walk else (-8 if side==0 else 8)
        lift=max(0,math.cos(ph+off))*3 if walk else 0
        h=(hip[0]+dx*.6,hip[1])
        foot=(h[0]+length*math.sin(math.radians(a))+(0 if walk else 0), FLOOR-3-lift)
        knee=((h[0]+foot[0])/2+(1.5 if walk and lift else .5),(h[1]+foot[1])/2)
        tone=cloth if side else [cloth[0],cloth[0],cloth[1]]
        c.L([h,knee,(foot[0],foot[1]-3)],w,tone)
        c.P([(foot[0]-3,foot[1]-4),(foot[0]+2,foot[1]-4),(foot[0]+5,foot[1]),(foot[0]+5,foot[1]+2),(foot[0]-3,foot[1]+2)],boot)

def face(c,x,y,old=False,shut=False,beard=None):
    # cabeça 3/4 para a direita; (x,y) = centro
    c.E(x,y,8,8,PELE)
    for ex in (x+1,x+6):
        if shut: c.R(ex,y+1,2,1,OUT)
        else: c.R(ex,y,2,3,OUT); c.R(ex,y,1,1,rgb('#ffffff'))
    c.R(x+4,y+5,2,1,PELE[0])
    if old: c.R(x,y-2,3,1,CINZA[1]); c.R(x+5,y-2,3,1,CINZA[1]); c.R(x-1,y+3,2,1,PELE[0])

def anciã(ph,mode,k):
    c=Tela(); walk=mode=='walk'; bob=round(abs(math.sin(ph))*1) if walk else 0
    base=(22,43+bob)
    # pés pequenos aparecendo sob o vestido
    for i,dx in enumerate((-4,5)):
        s=math.sin(ph+i*math.pi)*3 if walk else 0
        c.P([(base[0]+dx+s-2,FLOOR-4),(base[0]+dx+s+4,FLOOR-3),(base[0]+dx+s+4,FLOOR-1),(base[0]+dx+s-2,FLOOR-1)],COURO)
    work=mode=='work'; stir=math.sin(k/8*2*math.pi) if work else 0
    sway=round(math.sin(ph)) if walk else 0
    # vestido longo e corcunda
    c.P([(15,33+bob),(22,26+bob),(32,31+bob),(31,42+bob),(34+sway,FLOOR-4),(12+sway,FLOOR-4),(15,43+bob)],VINHO)
    for x in (18,26): c.R(x+sway,46+bob,1,9-bob,VINHO[0])
    back=(17,32+bob); c.E(19,33+bob,8,7,XALE)  # corcova sob o xale
    c.P([(17,29+bob),(28,28+bob),(34,33+bob),(28,40+bob),(24,36+bob),(14,37+bob)],XALE)
    head=(31+round(stir),27+bob)
    c.E(head[0]-5,head[1]-4,5,5,CINZA)  # coque
    c.E(head[0]-1,head[1]-2,8.5,7.5,CINZA)
    face(c,head[0]+1,head[1],old=True,shut=(mode=='walk' and k==7))
    c.P([(head[0]-8,head[1]-2),(head[0]-3,head[1]-9),(head[0]+5,head[1]-8),(head[0]+8,head[1]-4),(head[0]+1,head[1]-4),(head[0]-3,head[1]+1),(head[0]-6,head[1]+5)],CINZA)
    if work:  # mexe o caldeirão com uma colher
        cx=43
        top=(cx+stir*4,40+math.cos(k/8*2*math.pi)*1.5)
        c.L([(top[0]-1,top[1]-2),(cx+stir*2,48)],2,MADEIRA)
        c.E(cx,51,8,7,CALCA); c.E(cx,46,8,2,TUNICA); c.L([(top[0]-1,top[1]-2),(cx+stir*3,46)],2,MADEIRA)
        for i in range(3): c.R(cx-4+i*4,42-((k*2+i*5)%10),1,1,rgb('#e8f0e8'))
        h=(top[0]-1,top[1]-1); sh=(27,34+bob); el=((sh[0]+h[0])/2,max(sh[1],h[1])+4)
        c.L([sh,el,h],4,VINHO); c.E(h[0],h[1],2,2,PELE)
    else:  # apoiada na bengala
        tip=(43+(math.sin(ph)*4 if walk else 0),FLOOR-1-(max(0,math.cos(ph))*2 if walk else 0))
        grip=(tip[0]-3,39+bob)
        c.L([tip,grip,(grip[0]-1,grip[1]-3),(grip[0]-4,grip[1]-3)],2,MADEIRA)
        sh=(26,34+bob); c.L([sh,(31,42+bob),(grip[0],grip[1])],4,VINHO); c.E(grip[0],grip[1],2,2,PELE)
    return c.im,None

def mercador(ph,mode,k):
    c=Tela(); walk=mode=='walk'; bob=round(abs(math.sin(ph))*2) if walk else (1 if mode=='work' and k in (2,3,4) else 0)
    legs(c,(27,44+bob),ph,walk,CALCA,COURO,13-bob,w=6,stride=22)
    j=round(math.sin(ph*2)) if walk else 0
    # mochila grande, com manta enrolada e panela
    c.P([(5,25+bob+j),(19,23+bob+j),(22,43+bob+j),(8,45+bob+j),(4,38+bob+j)],LONA)
    c.L([(6,22+bob+j),(19,21+bob+j)],6,VERM); c.R(9,19+bob+j,1,7,COURO[0]); c.R(16,18+bob+j,1,7,COURO[0])
    c.R(7,32+bob+j,13,2,COURO[1]); c.E(8+(math.sin(ph)*1 if walk else 0),47+bob,3,3,FERRO)
    # casaco roxo e barriga
    c.P([(19,28+bob),(31,27+bob),(37,36+bob),(36,45+bob),(33,49+bob),(19,49+bob),(17,38+bob)],ROXO)
    c.R(19,42+bob,18,3,COURO[1]); c.R(30,42+bob,3,3,OURO[1]); c.R(31,30+bob,2,11,OURO[0])
    c.L([(21,29+bob),(28,42+bob)],2,COURO)
    head=(28,19+bob)
    face(c,head[0],head[1]+1,shut=(mode=='work' and k==5))
    c.P([(head[0]+1,head[1]+6),(head[0]+10,head[1]+5),(head[0]+9,head[1]+8),(head[0]+4,head[1]+7),(head[0]-2,head[1]+9)],CABELO)  # bigode
    c.P([(head[0]-8,head[1]+3),(head[0]-8,head[1]-4),(head[0]-3,head[1]-3),(head[0]-4,head[1]+5)],CABELO)
    c.E(head[0]-1,head[1]-7,10,5,VERM); c.R(head[0]-10,head[1]-5,19,2,OURO[0]); c.E(head[0]+4,head[1]-8,2,2,OURO)
    if mode=='work':  # pesa e mostra moedas
        a=[60,75,95,105,105,95,75,60][k]
        hand=limb_arm(c,(28,31+bob),a*.45,a,ROXO,7,8,5)
        c.E(hand[0]+1,hand[1]-3-(4 if k in (3,4) else 0),2,2,OURO); c.E(hand[0]-2,hand[1]-2,1.5,1.5,OURO)
    else:
        a=math.sin(ph)*28 if walk else 8
        limb_arm(c,(27,31+bob),a,a+15,ROXO,7,7,5)
    return c.im,None

def guarda(ph,mode,k):
    c=Tela(); walk=mode=='walk'; atk=mode=='work'
    bob=round(abs(math.sin(ph))*2) if walk else 0
    lunge=[0,-2,-3,2,5,5,2,0][k] if atk else 0
    legs(c,(23+lunge*.6,40+bob),ph,walk,CALCA,FERRO,17-bob,w=6)
    x=lunge
    if not atk:  # lança em pé, na mão da frente
        sx=40+(math.sin(ph) if walk else 0)
        c.L([(sx,FLOOR-1-(2 if walk and k%4==1 else 0)),(sx,6+bob)],2,MADEIRA)
        c.P([(sx-3,8+bob),(sx,0),(sx+3,8+bob),(sx,11+bob)],FERRO); c.R(sx-2,12+bob,5,2,VERM[1])
    # cota de malha + tabardo vermelho
    c.P([(15+x,22+bob),(30+x,22+bob),(32+x,32+bob),(30+x,43+bob),(17+x,43+bob),(14+x,31+bob)],FERRO)
    c.P([(19+x,24+bob),(29+x,24+bob),(30+x,46+bob),(25+x,44+bob),(19+x,47+bob)],VERM)
    c.E(25+x,30+bob,2.5,2.5,OURO); c.R(17+x,38+bob,14,2,COURO[1])
    c.E(17+x,25+bob,4,4,FERRO)
    head=(23+x,13+bob)
    face(c,head[0],head[1]+1)
    c.P([(head[0]-8,head[1]+1),(head[0]-7,head[1]+6),(head[0]-3,head[1]+5),(head[0]-3,head[1]-2)],CABELO)
    c.P([(head[0]-9,head[1]+2),(head[0]-8,head[1]-6),(head[0]-3,head[1]-10),(head[0]+4,head[1]-9),(head[0]+9,head[1]-4),(head[0]+9,head[1]-1),(head[0],head[1]-2),(head[0]-4,head[1]+3)],FERRO)
    c.R(head[0]+3,head[1]-2,2,4,FERRO[0]); c.P([(head[0]-2,head[1]-10),(head[0]-9,head[1]-13),(head[0]-8,head[1]-8)],VERM)
    if atk:  # estocada
        push=[-2,-6,-8,4,10,10,4,0][k]; gy=33+bob
        c.L([(8+push,gy+2),(44+push,gy-1)],2,MADEIRA)
        c.P([(43+push,gy-5),(52+min(push,3),gy-1),(43+push,gy+2),(41+push,gy-1)],FERRO); c.R(39+push,gy-3,2,5,VERM[1])
        h=(30+push*.7,gy); c.L([(27+x,26+bob),(25+x+push*.4,34+bob),h],4,FERRO); c.E(h[0],h[1],2,2,PELE)
    else:
        sx=40+(math.sin(ph) if walk else 0); h=(sx,31+bob)
        c.L([(27,26+bob),(31,34+bob),h],4,FERRO); c.E(h[0],h[1],2.5,2.5,PELE)
        # escudo redondo no outro braço
        ex=14+(math.sin(ph)*2 if walk else 0); c.E(ex,35+bob,6,8,VERM); c.E(ex,35+bob,2,3,OURO)
    return c.im,None

def aldeao(ph,mode,k):
    c=Tela(); walk=mode=='walk'; work=mode=='work'
    bend=[0,0,0,2,5,6,4,2][k] if work else 0
    bob=round(abs(math.sin(ph))*2) if walk else bend//2
    legs(c,(25,42+bob),ph,walk,COURO,CALCA,15-bob,w=5)
    x=round(bend*.7); y=bob+bend//3
    if not work:
        a=-math.sin(ph)*30 if walk else -6
        limb_arm(c,(20+x,29+y),a,a+12,[TUNICA[0],TUNICA[0],TUNICA[1]],7,7,4)
    c.P([(19+x,25+y),(30+x,25+y),(33+x,34+y),(34,47+bob),(18,47+bob),(18+x,33+y)],TUNICA)
    c.R(19+x//2,39+bob,15,3,COURO[2]); c.R(28+x//2,39+bob,3,3,OURO[1])
    c.P([(24+x,25+y),(30+x,25+y),(27+x,31+y)],LONA,False)
    head=(26+round(bend*1.2),17+bob+bend//2)
    face(c,head[0],head[1]+1,shut=(work and k==5))
    c.P([(head[0]-9,head[1]+4),(head[0]-8,head[1]-4),(head[0]+1,head[1]-5),(head[0]-3,head[1]-1),(head[0]-3,head[1]+7)],CABELO)
    # chapéu de palha de aba larga
    c.E(head[0],head[1]-4,13,3,PALHA); c.P([(head[0]-7,head[1]-5),(head[0]-5,head[1]-11),(head[0]+4,head[1]-11),(head[0]+7,head[1]-5)],PALHA)
    c.R(head[0]-6,head[1]-6,13,2,VERM[1])
    hand=None
    if work:  # levanta a ferramenta e bate (a ferramenta é desenhada pelo jogo, na mão)
        a=[60,100,140,155,95,45,35,50][k]
        h=limb_arm(c,(27+x,29+y),a*.6,a,TUNICA,7,8,4)
        ang=[20,-10,-45,-60,60,125,135,70][k]
        hand=[round(h[0],1),round(h[1],1),ang]
    else:
        a=math.sin(ph)*30 if walk else 8
        limb_arm(c,(25+x,29+y),a,a+14,TUNICA,7,7,4)
    return c.im,hand

QUEM={'ancia':anciã,'mercador':mercador,'guarda':guarda,'aldeao':aldeao}
def main():
    os.makedirs(D,exist_ok=True); frames=[]; meta={}
    for nome,fn in QUEM.items():
        for mode,n in (('walk',8),('work',8),('idle',4)):
            for k in range(n):
                ph=2*math.pi*k/n if mode=='walk' else 0
                if mode=='idle':
                    im,hand=fn(0,'idle',0)
                    if k in (1,2):  # respira: a parte de cima desce um ponto
                        o=im.copy(); top=im.crop((0,0,W,34)); o.paste((0,0,0,0),(0,0,W,34)); o.alpha_composite(top,(0,1)); im=o
                else: im,hand=fn(ph,mode,k)
                frames.append((f'{nome}_{mode}{k+1}',im,hand))
    cols=8
    sheet=Image.new('RGBA',(W*cols,H*16),(0,0,0,0))
    r=c=0; prev=None
    for name,im,hand in frames:
        g=name.rstrip('0123456789')
        if prev and g!=prev and c: r+=1; c=0
        sheet.paste(im,(c*W,r*H)); meta[name]=[c*W,r*H,W,H]+(hand or []); prev=g; c+=1
        if c==cols: r+=1; c=0; prev=None
    sheet=sheet.crop((0,0,W*cols,(r+(1 if c else 0))*H))
    sheet.save(f'{D}/moradores.png',optimize=True)
    pal=lambda t:['#%02x%02x%02x'%p[:3] for p in t]
    json.dump({'q':meta,'pal':{'tunica':pal(TUNICA),'cabelo':pal(CABELO),'pele':pal(PELE)}},open(f'{D}/moradores.json','w'),separators=(',',':'))
    print(len(frames),'quadros de moradores')
    b=Image.new('RGBA',sheet.size,(95,135,95,255)); b.alpha_composite(sheet)
    return b
if __name__=='__main__':
    b=main()
    import sys
    if len(sys.argv)>1: b.resize((b.width*3,b.height*3),0).save(sys.argv[1])
