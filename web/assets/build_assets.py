import numpy as np, json
from PIL import Image
from collections import deque
SRC='/root/.claude/uploads/372c355f-c64a-507f-946d-5e2acff61444/0d26d5a6-image.png'
img=Image.open(SRC).convert('RGB');A=np.array(img).astype(int)
B=json.load(open('seg/boxes.json'))
def box(reg,i):return B[reg]['boxes'][i]
def key_out(x0,y0,x1,y1,bg,tol=24,pad=3,src=None):
    x0-=pad;y0-=pad;x1+=pad;y1+=pad
    a=(A if src is None else src)[y0:y1+1,x0:x1+1];H,W,_=a.shape
    bord=np.concatenate([a[0],a[-1],a[:,0],a[:,-1]]);bg=np.median(bord,axis=0)
    d=np.sqrt(((a-np.array(bg))**2).sum(-1));near=d<tol
    vis=np.zeros((H,W),bool);q=deque()
    for y in range(H):
        for x in (0,W-1):
            if near[y,x] and not vis[y,x]:vis[y,x]=1;q.append((y,x))
    for x in range(W):
        for y in (0,H-1):
            if near[y,x] and not vis[y,x]:vis[y,x]=1;q.append((y,x))
    while q:
        y,x=q.popleft()
        for dy,dx in((1,0),(-1,0),(0,1),(0,-1)):
            ny,nx=y+dy,x+dx
            if 0<=ny<H and 0<=nx<W and near[ny,nx] and not vis[ny,nx]:vis[ny,nx]=1;q.append((ny,nx))
    rgba=np.dstack([a,np.where(vis,0,255)]).astype(np.uint8)
    im=Image.fromarray(rgba,'RGBA');bb=im.getbbox();return im.crop(bb)
def split(reg,i,part):
    x0,y0,x1,y1=box(reg,i);bg=B[reg]['bg']
    a=A[y0:y1+1,x0:x1+1];m=np.sqrt(((a-np.array(bg))**2).sum(-1))>34;cs=m.sum(0);W=len(cs)
    lo,hi=int(W*.3),int(W*.7);cut=lo+int(np.argmin(cs[lo:hi]))
    return (x0,y0,x0+cut,y1) if part==0 else (x0+cut,y0,x1,y1)
def get(reg,i,part=None,tol=24):
    b=box(reg,i) if part is None else split(reg,i,part)
    return key_out(*b,B[reg]['bg'],tol)
def clean(im,frac=.1):
    a=np.array(im);al=a[...,3]>0;H,W=al.shape;lab=np.zeros((H,W),int);sizes=[0]
    for y in range(H):
        for x in range(W):
            if al[y,x] and not lab[y,x]:
                n=len(sizes);q=deque([(y,x)]);lab[y,x]=n;c=0
                while q:
                    cy,cx=q.popleft();c+=1
                    for dy in(-1,0,1):
                        for dx in(-1,0,1):
                            ny,nx=cy+dy,cx+dx
                            if 0<=ny<H and 0<=nx<W and al[ny,nx] and not lab[ny,nx]:lab[ny,nx]=n;q.append((ny,nx))
                sizes.append(c)
    mx=max(sizes);keep=[i for i,c in enumerate(sizes) if i and c>=mx*frac]
    a[...,3]=np.where(np.isin(lab,keep),a[...,3],0);r=Image.fromarray(a,'RGBA');return r.crop(r.getbbox())
def fit(im,h=None,w=None,box_=None):
    W,H=im.size
    if box_:s=min(box_/W,box_/H)
    elif h:s=h/H
    else:s=w/W
    nw,nh=max(1,round(W*s)),max(1,round(H*s))
    r=im.resize((nw,nh),Image.LANCZOS);a=np.array(r);a[...,3]=np.where(a[...,3]>110,255,0);return Image.fromarray(a,'RGBA')
S={}
# herói: mesma escala para todas as poses (Parado = 52 px)
poses={'idle':0,'walk':1,'run':2,'jump':3,'attack':4,'gather':9,'build':10,'hurt':11,'dead':12,'sleep':13}
raw={k:get('anim',i) for k,i in poses.items()};sc=52/raw['idle'].size[1]
for k,im in raw.items():S['hero_'+k]=fit(im,h=round(im.size[1]*sc))
S['hero_big']=fit(get('hero',0),h=150)
ux0,uy0,ux1,uy1=box('ui',0);side=uy1-uy0;p=key_out(ux0,uy0,ux0+side,uy1,B['ui']['bg']);pw,ph=p.size;d=min(pw,ph);p=p.crop((0,(ph-d)//2,d,(ph-d)//2+d))
pa=np.array(p);yy,xx=np.mgrid[:d,:d];pa[...,3]=np.where((xx-d/2+.5)**2+(yy-d/2+.5)**2<(d/2-1)**2,pa[...,3],0);S['portrait']=fit(Image.fromarray(pa,'RGBA'),h=56)
# criaturas
C={'slime':('creatures',0,None,24),'wolf':('creatures',1,None,30),'boar':('creatures',2,None,30),'spider':('creatures',3,None,26),
 'skeleton':('creatures',4,None,46),'zombie':('creatures',5,None,46),'snake':('creatures',6,None,30),'fox':('creatures',7,None,22),
 'panther':('creatures',8,None,32),'golem':('creatures',10,None,64),'cow':('creatures',11,None,36),'deer':('creatures',12,None,50),
 'chicken':('creatures',13,None,20),'bear':('creatures',14,1,44),'dragon':('creatures',15,None,84),'shroom':('creatures',16,None,30),
 'ghost':('creatures',17,None,36),'spider_boss':('bosses',0,0,58),'serpent':('bosses',0,1,80),'lava_golem':('bosses',1,None,80),'lich':('bosses',2,None,78)}
for k,(r,i,p,h) in C.items():S['c_'+k]=fit(clean(get(r,i,p)),h=h)
A5=np.array(Image.open('/root/.claude/uploads/372c355f-c64a-507f-946d-5e2acff61444/db7f0c3c-image.png').convert('RGB')).astype(int)
B5=json.load(open('seg/boxes5.json'))['cre5']
for k,i,h in [('boar2',2,30),('demon',8,48),('blood_spider',9,40),('bat',10,30),('bone_golem',7,58)]:
    S['c_'+k]=fit(clean(key_out(*B5['boxes'][i],B5['bg'],src=A5)),h=h)
S['c_eagle']=fit(clean(get('creatures',14,0)),h=34)
# itens (ícones 32)
I={'wood':('items',0),'plank':('items',1),'stone':('items',2),'crystal':('items',3),'herb':('items',4),'fiber':('items',5),'blueberry':('items',6),
 'berry':('items',7),'diamond':('items',8),'clay':('items',9),'cooked_meat':('items',10),'raw_meat':('items',11),'flower':('items',13),
 'quartz':('items',14),'iron_ore':('items',15),'gold_ore':('items',17),'copper_ore':('items',18),'ice':('items',19),'coin':('items',20),
 'gold':('items',25),'clover':('items',26),'mushroom':('items',27),
 'sword_i':('weapons',0),'axe_i':('weapons',1),'pickaxe_i':('weapons',2),'bow':('weapons',3),'crossbow':('weapons',4),'spear':('weapons',6),
 'club':('weapons',7),'dagger':('weapons',8),'hammer':('weapons',9),'book':('weapons',10),
 'helm_leather':('armor',1),'helm_iron':('armor',3),'helm_gold':('armor',5),'helm_magic':('armor',6),'helm_shadow':('armor',8),
 'body_leather':('armor',9),'body_iron':('armor',10),'body_gold':('armor',11),'body_magic':('armor',12),'body_shadow':('armor',13),
 'potion_red':('fx',0),'potion_blue':('fx',1),'potion_green':('fx',2),'potion_purple':('fx',3),'fx_fire':('fx',4),'fx_heart':('fx',5),'fx_shield':('fx',6),
 'fx_ice':('fx',7),'fx_bolt':('fx',8),'fx_skull':('fx',9),'fx_leaf':('fx',10),'fx_swirl':('fx',11)}
for k,(r,i) in I.items():S['i_'+k]=fit(get(r,i),box_=32)
# móveis e construções (altura/largura no mundo, px internos)
F={'workbench':('craft',0,'w',36),'anvil':('craft',1,'w',32),'furnace':('craft',2,'h',46),'chest':('craft',3,'w',30),'wall':('craft',4,'h',40),
 'stonewall':('craft',5,'h',40),'door':('craft',6,'h',44),'spikes':('craft',7,'w',32),'fence':('craft',8,'w',36),'campfire':('craft',9,'w',30),'bed':('craft',10,'w',40),
 'cabin':('struct',0,'w',112),'house':('struct',1,'w',112),'tower':('struct',2,'w',72),'watchtower':('struct',3,'w',44),'farm':('struct',4,'w',96),'hut':('struct',5,'w',76),'windmill':('struct',6,'w',64)}
for k,(r,i,m,v) in F.items():S['s_'+k]=fit(get(r,i),**({'w':v} if m=='w' else {'h':v}))
# empacota em um atlas (prateleiras)
items=sorted(S.items(),key=lambda kv:-kv[1].size[1]);W=1024;x=y=rowh=0;meta={}
for k,im in items:
    w,h=im.size
    if x+w>W:x=0;y+=rowh+2;rowh=0
    meta[k]=[x,y,w,h];x+=w+2;rowh=max(rowh,h)
atlas=Image.new('RGBA',(W,y+rowh+2),(0,0,0,0))
for k,im in S.items():atlas.paste(im,tuple(meta[k][:2]))
atlas.save('atlas.png',optimize=True);json.dump(meta,open('atlas.json','w'))
# folha do herói (arquivo do personagem)
order=list(poses);fw=max(S['hero_'+k].size[0] for k in order);fh=max(S['hero_'+k].size[1] for k in order)
sheet=Image.new('RGBA',(fw*len(order),fh),(0,0,0,0));hm={}
for n,k in enumerate(order):
    im=S['hero_'+k];ox=n*fw+(fw-im.size[0])//2;oy=fh-im.size[1];sheet.paste(im,(ox,oy));hm[k]=[ox,oy,im.size[0],im.size[1]]
sheet.save('heroi_spritesheet.png');json.dump({'frame_w':fw,'frame_h':fh,'poses':hm},open('heroi_spritesheet.json','w'),ensure_ascii=False,indent=1)
print('atlas',atlas.size,'sprites',len(S),'heroi',sheet.size)
# prévia ampliada sobre fundo de grama
prev=Image.new('RGBA',(atlas.size[0],atlas.size[1]),(64,120,58,255));prev.alpha_composite(atlas);prev.resize((atlas.size[0]*2//1,atlas.size[1]*2//1),Image.NEAREST).save('atlas_preview.png')
