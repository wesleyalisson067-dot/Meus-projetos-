# Recorta as poses das FICHAS DO USUARIO em sprites PNG transparentes (nomes canonicos)
import numpy as np
from PIL import Image, ImageFilter
from scipy import ndimage as ndi
U='/root/.claude/uploads/39acaf6e-9d03-564f-9c21-644898f9465b/'
L=lambda f:Image.open(U+f).convert('RGBA')
S={'k1':L('5e98780b-image.webp'),'k2':L('f501daca-image.webp'),'k3':L('6ec6cfa6-image.webp'),'k5':L('37c6a828-image.webp'),'k6':L('acd86e86-image.webp'),'h1':L('67e9540c-image.png'),'h2':L('55e57685-image.png')}
def comp(im,box):
    """recorta box, mantem so o maior componente conectado (+ vizinhos proximos) e apara"""
    c=im.crop(box); a=np.array(c); m=a[...,3]>40
    d=ndi.binary_dilation(m,iterations=6); lab,n=ndi.label(d)
    if n>1:
        sizes=ndi.sum(m,lab,range(1,n+1)); keep=[i+1 for i,s in enumerate(sizes) if s>0.15*sizes.max()]
        mk=np.isin(lab,keep); mk=ndi.binary_dilation(mk,iterations=3); a[...,3]=np.where(mk,a[...,3],0)
    c=Image.fromarray(a); return c.crop(c.getbbox())
def save(name,im,up=1.0):
    if up!=1.0:
        im=im.resize((int(im.width*up),int(im.height*up)),Image.LANCZOS)
        if up>1: im=im.filter(ImageFilter.UnsharpMask(radius=2,percent=70,threshold=2))
    im.save(f'sprites/{name}.png'); print(name,im.size)
# ---- cavaleiro (fichas grandes: reduz p/ ~1100 px)
def kn(name,key,box=None,sc=.5):
    im=S[key]; box=box or (0,0,im.width,im.height); save(name,comp(im,box),sc)
kn('K_guard','k1'); kn('K_back','k2'); kn('K_shield','k3')
def auto(key,names,sc):
    im=S[key]; m=np.array(im)[...,3]>40; d=ndi.binary_dilation(m,iterations=6); lab,n=ndi.label(d)
    objs=[(sl,i+1) for i,sl in enumerate(ndi.find_objects(lab)) if (sl[0].stop-sl[0].start)*(sl[1].stop-sl[1].start)>200000]
    objs.sort(key=lambda o:o[0][1].start)
    for (sl,idx),nm in zip(objs,names):
        a=np.array(im.crop((sl[1].start,sl[0].start,sl[1].stop,sl[0].stop))); mk=ndi.binary_dilation(lab[sl]==idx,iterations=3)
        a[...,3]=np.where(mk,a[...,3],0); c=Image.fromarray(a); save(nm,c.crop(c.getbbox()),sc)
auto('k5',['K_stand','K_overhead','K_lunge'],.65)
auto('k6',['K_down','K_sword'],.5)
# ---- guerreiro (fichas 1536x1024): sobe 3x p/ nao pixelar
H=3.0
def hr(name,key,box): save(name,comp(S[key],box),H)
hr('H_stand','h2',(0,0,232,430));hr('H_side','h2',(230,0,380,430));hr('H_back','h2',(388,0,620,430))
hr('H_tpose','h2',(603,0,950,430));hr('H_cross','h2',(927,0,1140,430))
hr('H_look','h2',(654,689,900,1030));hr('H_hand','h2',(448,704,660,1030))
hr('H_crouch','h2',(0,419,268,730));hr('H_jump','h2',(262,419,530,730))
hr('H_dash','h2',(495,441,905,745))
hr('H_swordjump','h2',(839,421,1115,712));hr('H_aura','h2',(839,705,1230,1030))
hr('H_kneel','h2',(0,709,262,1030));hr('H_orb','h2',(1247,748,1536,1030))
hr('H_float','h1',(0,453,330,460+453+330)) if False else None
hr('H_floatrocks','h1',(385,723,690,1024+0));
hr('H_crouch2','h1',(868,733,1146,1024));hr('H_aurawrap','h1',(1128,729,1355,1024));hr('H_kneel2','h1',(1329,773,1536,1024))
hr('H_slashfx','h1',(0,760,430,1024))
# rostos (grade 3x3 do canto sup. dir. da ficha 2)
for i,(x0,x1) in enumerate([(1150,1282),(1282,1408),(1408,1536)]):
    for j,(y0,y1) in enumerate([(0,168),(168,308),(308,440)]):
        hr(f'F_{j}{i}','h2',(x0,y0,x1,y1))
hr('F_big0','h1',(1268,0,1536,235));hr('F_big1','h1',(1268,225,1536,460))
