# Renderiza um plano do filme. python3 filme.py plano f0 f1 passo largura altura amostras pasta
import sys,math,os,json,subprocess
SHOT,F0,F1,STEP,RW,RH,SM,DIR=sys.argv[1],*map(int,sys.argv[2:8]),sys.argv[8]
exec(open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'cidade.py')).read())
from mathutils import Vector
FPS=24;DUR=dict(A=10.,B=14.,C=9.,D=8.,E=12.)[SHOT];os.makedirs(DIR,exist_ok=True)
sm=lambda a,b,u:a+(b-a)*u
ease=lambda u:u*u*(3-2*u)*.5+u*.5       # quase constante, sem tranco
def path(s,u):                           # posicao, alvo, lente
    if s=='A':return (sm(-420,120,u),sm(-900,-560,ease(u)),sm(26,96,ease(u))),(sm(-60,60,u),700,sm(200,255,u)),27
    if s=='B':return (-104+3*math.sin(u*5),sm(-150,470,u),sm(150,205,ease(u))),(-104+10*math.sin(u*4+.6),sm(-150,470,u)+300,sm(165,235,u)),24
    if s=='C':a=math.radians(sm(-128,-62,u));return (60+400*math.cos(a),560+400*math.sin(a),sm(430,610,ease(u))),(60,600,sm(400,520,u)),26
    if s=='D':return (sm(980,1230,u),sm(330,560,u),610),(sm(1120,1330,u),sm(960,1190,u),0),28
    if s=='E':return (sm(-820,-1000,u),sm(-420,-760,ease(u)),sm(260,640,ease(u))),(250,1300,sm(240,150,u)),25
cam.rotation_mode='QUATERNION';prev=None;CAMS={}
sc.render.fps=FPS;sc.frame_start,sc.frame_end,sc.frame_step=F0,F1,STEP
for f in range(F0-1,F1+2):
    p,q,l=path(SHOT,f/(FPS*DUR));cam.location=p;r=(Vector(q)-Vector(p)).to_track_quat('-Z','Y')
    if prev and r.dot(prev)<0:r.negate()
    prev=r;cam.rotation_quaternion=r;cam.keyframe_insert('location',frame=f);cam.keyframe_insert('rotation_quaternion',frame=f);CAMS[f]=p;cd.lens=l
# carros voadores proximos (plano B): um guia na frente da camera e outros nas faixas ao lado
def drive(o,fn):
    pv=None
    for f in range(F0-1,F1+2):
        x,y,z,yaw,roll=fn(f/(FPS*DUR));o.location=(x,y,z);o.rotation_euler=(0,roll,yaw);o.keyframe_insert('location',frame=f);o.keyframe_insert('rotation_euler',frame=f)
if SHOT=='B':
    cols=[(.62,.63,.64),(.02,.05,.11),(.25,.02,.02),(.03,.03,.035),(.45,.42,.36)];P_=[paintm(q) for q in cols]
    B0=lambda u:path('B',u)[0]
    def hero(u):
        p=B0(u);sw=math.sin(u*7.);return p[0]+1.3+1.9*sw,p[1]+13.5+3*u,p[2]-2.0+.5*math.sin(u*9),-.045*math.cos(u*7.),.13*math.cos(u*7.+.5)
    drive(car('guia',P_[0]),hero)
    for k in range(9): # mesmo sentido, faixas laterais
        a,b,h_,v=R.choice((-8.5,8.5)),R.uniform(25,330),R.uniform(-9,9),R.uniform(-22,14)
        drive(car('s%d'%k,R.choice(P_)),lambda u,a=a,b=b,h_=h_,v=v:(-104+a,-150+b+620*u+v*u*2,150+55*u+h_,0,0))
    for k in range(14): # sentido contrario
        a,b,h_=R.choice((-9,-6,7,10)),k*95+R.uniform(0,40),R.uniform(6,16)*R.choice((-1,1))
        drive(car('o%d'%k,R.choice(P_)),lambda u,a=a,b=b,h_=h_:(-104+a,b-560*u,163+38*u*0+h_+25*(b/1300),math.pi,0))
def lin(idb):
    ad=idb.animation_data
    try:cs=[fc for ly in ad.action.layers for st in ly.strips for cb in st.channelbags for fc in cb.fcurves]
    except AttributeError:cs=ad.action.fcurves
    for fc in cs:
        for k in fc.keyframe_points:k.interpolation='LINEAR'
for o,vx,vy in MOV:
    for f in (-2,FPS*int(DUR)+2):t=f/FPS-DUR/2;o.location=(vx*t,vy*t,0);o.keyframe_insert('location',frame=f)
    lin(o)
for nd in WATER.node_tree.nodes:
    if nd.type=='TEX_NOISE':
        for f in (-2,FPS*int(DUR)+2):nd.inputs['W'].default_value=f/FPS*.32;nd.inputs['W'].keyframe_insert('default_value',frame=f)
lin(WATER.node_tree)
sc.render.use_motion_blur=True;sc.render.motion_blur_shutter=.45;sc.render.use_persistent_data=True;c.seed=3
im=sc.render.image_settings
if hasattr(im,'media_type'):im.media_type='MULTI_LAYER_IMAGE'
im.file_format='OPEN_EXR_MULTILAYER';sc.render.use_file_extension=False
here=os.path.dirname(os.path.abspath(__file__));jobs=[]
for f in range(F0,F1+1,STEP):
    png=f'{DIR}/{SHOT}{f:04d}.png'
    if os.path.exists(png):continue        # retoma de onde parou
    exr=f'{DIR}/{SHOT}{f:04d}.exr';t0=time.time();sc.frame_set(f);sc.render.filepath=exr;bpy.ops.render.render(write_still=True)
    subprocess.run([sys.executable,here+'/grade.py',exr,png+'.tmp.png',dict(A='1.3',B='1.3',C='1.0',D='.95',E='1.0')[SHOT],','.join(map(str,CAMS[f])),str(f+1)],check=True);os.remove(exr);os.rename(png+'.tmp.png',png)
    print('QUADRO',SHOT,f,round(time.time()-t0,1),flush=True)
