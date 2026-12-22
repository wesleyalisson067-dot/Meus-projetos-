import ctypes as ct, numpy as np, math, os
L=ct.CDLL(os.path.join(os.path.dirname(os.path.abspath(__file__)),'lib.so')); F=ct.c_float
def P(a): return a.ctypes.data_as(ct.c_void_p)
def heights(s,xy):
    xy=np.ascontiguousarray(xy,np.float32); o=np.empty(len(xy),np.float32); L.heights(s,P(xy),P(o),len(xy)); return o
def noise(p,f,oct=5,kind=0,sd=0.):
    p=np.ascontiguousarray(p,np.float32); o=np.empty(len(p),np.float32); L.noise3(P(p),P(o),len(p),F(f),oct,kind,F(sd)); return o
def sun(s): o=np.empty(9,np.float32); L.sunof(s,P(o)); return o
def equi(s,W=2048,H=1024): o=np.empty((H,W,4),np.float32); L.equi(s,P(o),W,H); return o
FPS=24
DUR={1:5.0,2:6.5,3:6.5,4:7.5,5:6.5,6:7.0,7:7.5,8:6.5,9:6.5,10:6.5}
ORDEM=[1,2,8,3,9,4,10,5,6,7]  # 8 recife, 9 vale de lava, 10 campo de flores
FOV={1:52,2:62,3:62,4:64,5:62,6:64,7:60,8:66,9:60,10:62}   # vertical
ASP=9/16
def h1(s,x,y): return float(heights(s,np.array([[x,y]]))[0])
def lerp(a,b,t): return np.array(a,float)*(1-t)+np.array(b,float)*t
def cam(s,t):
    u=t/DUR[s]; e=u*u*(3-2*u)*.35+u*.65
    if s==1: p=lerp((1.05,-3.6,.95),(.55,-2.35,.62),e); q=lerp((.02,0,.42),(-.10,0,.52),e)
    if s==2: p=lerp((-4,-60,7.5),(4,0,4.6),e); q=lerp((-6,60,20),(1,110,24),e)
    if s==3: p=lerp((-70,-640,200),(20,-390,138),e); q=lerp((0,-60,10),(10,60,34),e)
    if s==4: p=lerp((.2,-14,2.5),(.5,-4.5,2.2),e); q=lerp((.8,6,4.2),(1.6,16,5.0),e)
    if s==5: p=lerp((-1.0,-16,1.5),(.7,-8,1.15),e); q=lerp((1.0,4,2.4),(2.0,14,2.6),e)
    if s==6: p=lerp((5.2,-14,1.7),(6.0,-5,2.3),e); q=lerp((5.0,4,3.9),(3.6,14,5.4),e)
    if s==7: p=lerp((-30,-260,58),(12,-170,92),e); q=lerp((8,100,82),(0,160,104),e)
    if s==8: p=lerp((-.6,-17,3.3),(1.1,-6.5,2.7),e); q=lerp((.8,4,4.6),(1.8,15,6.2),e)
    if s==9: p=lerp((-8,-76,4.2),(5.5,-26,9.5),e); q=lerp((17,60,9),(36,300,34),e)
    if s==10: p=lerp((-.4,-17,1.7),(1.2,-7,5.6),e); q=lerp((.8,6,4.3),(2.2,30,7.2),e)
    p=p.copy()
    if s in(4,5,6,8,10): p+= [.03*math.sin(t*1.7),0,.025*math.sin(t*2.3)]
    f=(q-p)/np.linalg.norm(q-p); r=np.cross(f,[0,0,1]); r/=np.linalg.norm(r); k=np.cross(r,f)
    ty=math.tan(math.radians(FOV[s]/2)); return np.array([*p,*r,*k,*f,ty,ty*ASP],np.float32)
