import numpy as np, sys, json
from PIL import Image, ImageDraw
from collections import deque
SRC='/root/.claude/uploads/372c355f-c64a-507f-946d-5e2acff61444/0d26d5a6-image.png'
im=np.array(Image.open(SRC).convert('RGB')).astype(int)
REG={ # x0,y0,x1,y1
 'hero':(18,330,212,572),'anim':(236,322,716,575),'armor':(744,322,1112,578),'weapons':(1140,322,1522,575),
 'items':(18,628,394,812),'craft':(416,628,794,812),'struct':(818,628,1176,812),'ui':(1198,612,1524,812),
 'creatures':(18,862,780,1012),'bosses':(804,862,1276,1012),'fx':(1298,862,1524,1012)}
def bgcolor(a):
    b=np.concatenate([a[0],a[-1],a[:,0],a[:,-1]]);return np.median(b,axis=0)
def label(mask):
    H,W=mask.shape;lab=np.zeros((H,W),int);n=0;boxes=[]
    for y in range(H):
        for x in range(W):
            if mask[y,x] and not lab[y,x]:
                n+=1;q=deque([(y,x)]);lab[y,x]=n;x0=x1=x;y0=y1=y;cnt=0
                while q:
                    cy,cx=q.popleft();cnt+=1
                    x0=min(x0,cx);x1=max(x1,cx);y0=min(y0,cy);y1=max(y1,cy)
                    for dy,dx in((1,0),(-1,0),(0,1),(0,-1)):
                        ny,nx=cy+dy,cx+dx
                        if 0<=ny<H and 0<=nx<W and mask[ny,nx] and not lab[ny,nx]:
                            lab[ny,nx]=n;q.append((ny,nx))
                boxes.append([x0,y0,x1,y1,cnt])
    return boxes
def merge(boxes,gap):
    changed=True
    while changed:
        changed=False
        for i in range(len(boxes)):
            for j in range(i+1,len(boxes)):
                a,b=boxes[i],boxes[j]
                if a[0]-gap<=b[2] and b[0]-gap<=a[2] and a[1]-gap<=b[3] and b[1]-gap<=a[3]:
                    boxes[i]=[min(a[0],b[0]),min(a[1],b[1]),max(a[2],b[2]),max(a[3],b[3]),a[4]+b[4]];boxes.pop(j);changed=True;break
            if changed:break
    return boxes
out={}
for name,(x0,y0,x1,y1) in REG.items():
    a=im[y0:y1,x0:x1];bg=bgcolor(a);d=np.sqrt(((a-bg)**2).sum(-1));mask=d>34
    bx=[b for b in label(mask) if b[4]>25]
    bx=merge(bx,3)
    bx=[b for b in bx if b[4]>120 and (b[3]-b[1])>12]
    bx.sort(key=lambda b:(round(b[1]/40),b[0]))
    out[name]={'bg':bg.tolist(),'boxes':[[b[0]+x0,b[1]+y0,b[2]+x0,b[3]+y0] for b in bx]}
json.dump(out,open('seg/boxes.json','w'))
# folha de contato
sheet=Image.open(SRC).convert('RGB');dr=ImageDraw.Draw(sheet)
for name,v in out.items():
    for i,b in enumerate(v['boxes']):
        dr.rectangle(b,outline=(255,0,255));dr.text((b[0]+1,b[1]+1),f'{i}',fill=(255,255,0))
sheet.save('seg/contact.png')
for k,v in out.items():print(k,len(v['boxes']))
