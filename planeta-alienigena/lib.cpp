// g++ -O3 -march=native -ffast-math -fopenmp -shared -fPIC lib.cpp -o lib.so
#include <cmath>
#include <vector>
#include <algorithm>
#include <cstdint>
#include <cstring>
#include <omp.h>
using namespace std;
struct V{float x,y,z;V(float a=0):x(a),y(a),z(a){}V(float a,float b,float c):x(a),y(b),z(c){}};
static inline V operator+(V a,V b){return V(a.x+b.x,a.y+b.y,a.z+b.z);}static inline V operator-(V a,V b){return V(a.x-b.x,a.y-b.y,a.z-b.z);}
static inline V operator*(V a,V b){return V(a.x*b.x,a.y*b.y,a.z*b.z);}static inline V operator*(V a,float b){return V(a.x*b,a.y*b,a.z*b);}
static inline float dot(V a,V b){return a.x*b.x+a.y*b.y+a.z*b.z;}static inline V cross(V a,V b){return V(a.y*b.z-a.z*b.y,a.z*b.x-a.x*b.z,a.x*b.y-a.y*b.x);}
static inline float len(V a){return sqrtf(dot(a,a));}static inline V norm(V a){return a*(1.f/max(1e-9f,len(a)));}
static inline float cl(float x,float a=0,float b=1){return x<a?a:(x>b?b:x);}static inline float ss(float a,float b,float x){x=cl((x-a)/(b-a));return x*x*(3-2*x);}
static inline float mx(float a,float b,float t){return a+(b-a)*t;}static inline V mx(V a,V b,float t){return a+(b-a)*t;}
static inline uint32_t h3(int x,int y,int z){uint32_t h=x*374761393u+y*668265263u+z*2147483647u*3u+z*1274126177u;h=(h^(h>>13))*1274126177u;h^=h>>16;h*=2654435769u;return h^(h>>15);}
static inline float r3(int x,int y,int z){return (h3(x,y,z)>>8)*(1.f/16777216.f);}
static inline float gr(uint32_t h,float x,float y,float z){h&=15;float u=h<8?x:y,v=h<4?y:(h==12||h==14?x:z);return ((h&1)?-u:u)+((h&2)?-v:v);}
static float gn(float x,float y,float z){float fx=floorf(x),fy=floorf(y),fz=floorf(z);int X=fx,Y=fy,Z=fz;x-=fx;y-=fy;z-=fz;
 auto q=[](float t){return t*t*t*(t*(t*6-15)+10);};float u=q(x),v=q(y),w=q(z);
 #define G(a,b,c) gr(h3(X+a,Y+b,Z+c),x-a,y-b,z-c)
 return mx(mx(mx(G(0,0,0),G(1,0,0),u),mx(G(0,1,0),G(1,1,0),u),v),mx(mx(G(0,0,1),G(1,0,1),u),mx(G(0,1,1),G(1,1,1),u),v),w);}
static float fbm(V p,int o,float g=.5f){float a=.5,s=0;for(int i=0;i<o;i++){s+=a*gn(p.x,p.y,p.z);p=V(p.y*1.6f+p.x*1.2f+3.1f,p.y*1.2f-p.x*1.6f+7.7f,p.z*2.f+1.3f);a*=g;}return s;}
static float rid(V p,int o){float a=.5,s=0,w=1;for(int i=0;i<o;i++){float n=1-fabsf(gn(p.x,p.y,p.z))*1.6f;n*=n;s+=a*n*w;w=cl(n*1.3f);p=V(p.y*1.6f+p.x*1.2f+3.1f,p.y*1.2f-p.x*1.6f+7.7f,p.z*2.f+1.3f);a*=.5;}return s;}
static float craters(float x,float y,float s,int sd){x/=s;y/=s;int X=floorf(x),Y=floorf(y);float h=0;for(int j=-1;j<2;j++)for(int i=-1;i<2;i++){float cx=X+i+.2f+.6f*r3(X+i,Y+j,sd),cy=Y+j+.2f+.6f*r3(X+i,Y+j,sd+1),R=.12f+.32f*r3(X+i,Y+j,sd+2);if(r3(X+i,Y+j,sd+3)<.35f)continue;
 float d=hypotf(x-cx,y-cy)/R;if(d<2){float b=d<1?(d*d*1.0f-.75f):.25f*expf(-(d-1)*3.5f);h+=b*R*(1-ss(1.6f,2,d));}}return h*s;}
static float terr(float h,float s,float k){float f=h/s,i=floorf(f),r=f-i;return mx(h,(i+ss(.25f,.85f,r))*s,k);}
static float height(int shot,float x,float y){V p(x,y,0);float r=hypotf(x,y);
 if(shot==2){float w=18*fbm(p*(1/45.f),6)+30*fbm(p*(1/170.f),4);float s=fabsf(x+35*sinf(y/120.f))+w;
  float h=-9+11*ss(30,52,s)+ss(66,92,s)*(60+70*(.5f+fbm(p*(1/260.f),3)))+ss(100,420,s)*120*rid(p*(1/330.f),7);
  h=terr(h,17,.55f*ss(8,30,h));return h+3.5f*fbm(p*(1/14.f),8)*ss(-9,2,h)+ss(500,1100,r)*(170*rid(p*(1/900.f),8)-55);}
 if(shot==3){float w=28*fbm(p*(1/120.f),7);float d=(r+w)/300.f;float b=d<1?(-120+165*powf(d,3.2f)):45*expf(-(d-1)*3.3f);
  b=terr(b,14,.6f*ss(1.02f,.9f,d)*ss(.4f,.6f,d));b+=78*expf(-r*r/(60*60))*(.45f+1.1f*rid(p*(1/60.f),7));
  float o=ss(1.05f,1.6f,d);b+=o*(craters(x,y,420,11)*.55f)+craters(x,y,110,31)*.6f*ss(.95f,1.3f,d)+craters(x+31,y+9,34,51)*.5f*ss(.95f,1.2f,d);
  return b+ (12*fbm(p*(1/70.f),9)+10*(rid(p*(1/45.f),8)-.5f)*ss(.45f,.8f,d))+ss(900,2600,r)*(520*rid(p*(1/1300.f),9)-60);}
 if(shot==4){float w=10*fbm(p*(1/40.f),5);float s=fabsf(x+3*sinf(y/14.f));float h=3.2f*fbm(p*(1/18.f),6)*ss(1,9,s)+.35f*fbm(p*(1/1.8f),5)+ss(6,40,s)*5+ss(45,85,s+w)*70*(.6f+rid(p*(1/80.f),7));
  float d=r+w*2;float nt=1-.86f*expf(-powf((atan2f(x-2,y+10)-.14f)/.20f,2.f));return h+ss(150,230,d)*(90+110*rid(p*(1/170.f),8))*nt;}
 if(shot==5||shot==6){float w=1.6f*fbm(p*(1/5.f),6)+4*fbm(p*(1/22.f),3);float c=shot==5?5*sinf(y/19.f):7*sinf(y/26.f+1.f);float s=fabsf(x-c)+w;float h=-1.6f+2.2f*ss(2.3f,5.2f,s)+ss(6,16,s)*4+ss(18,45,s)*(shot==5?26:14)*(.5f+rid(p*(1/30.f),7));
  return h+.35f*fbm(p*(1/1.7f),6)+ss(150,300,r)*(120*rid(p*(1/190.f),8))*(shot==5?1-.90f*expf(-powf((atan2f(x,y+14)-.10f)/.17f,2.f)):1.f);}
 if(shot==8){float w=16*fbm(p*(1/60.f),6)+44*fbm(p*(1/230.f),4);float s=x-18-.10f*y+w;float cf=ss(8,30,s);float h=-9+8.5f*ss(-34,6,s)+1.2f*fbm(p*(1/11.f),6)*ss(-30,0,s);h+=cf*(46+52*(.5f+fbm(p*(1/200.f),3)))+ss(60,420,s)*90*rid(p*(1/300.f),7);h=terr(h,13,.6f*cf);
  return h+1.8f*fbm(p*(1/9.f),7)*cf;}
 if(shot==9){float w=7*fbm(p*(1/18.f),6)+16*fbm(p*(1/90.f),4);float s=fabsf(x-24*sinf((y+40)/90.f))+w;float rc=hypotf(x-55,y-1150);float k=ss(560,800,rc);float h=-7+11*ss(7,16,s)+ss(16,120,s)*k*(28+95*rid(p*(1/140.f),8));h=terr(h,6,.55f*ss(-3,3,h));h+=2.4f*fbm(p*(1/7.f),7)*ss(-5,0,h);
  float c=560*expf(-rc/330.f)*(1+.16f*(rid(p*(1/120.f),6)-.5f));float rim=395+30*fbm(p*(1/60.f),4);c=min(c,rim);if(rc<95)c-=90*ss(95,30,rc);return h+c*mx(ss(950,640,rc),ss(1500,900,rc),ss(30,150,fabsf(x-24*sinf((y+40)/90.f))))+ss(1700,3300,r)*330*rid(p*(1/800.f),8);}
 if(shot==10){float w=5*fbm(p*(1/20.f),5);float s=fabsf(x-9-9*sinf(y/26.f));float h=.8f+2.6f*fbm(p*(1/26.f),6)+6*fbm(p*(1/95.f),3)*ss(20,60,r);h=mx(-2.6f,h,ss(2.2f,7.5f,s+w*.5f));float q=fabsf(x-6)+w*5;float cf=ss(75,112,q);h+=cf*(48+75*rid(p*(1/140.f),7));h=terr(h,13,.6f*cf);
  float nt=1-.80f*expf(-powf((atan2f(x,y+10)-.08f)/.20f,2.f));return h+.22f*fbm(p*(1/1.6f),5)+ss(260,520,r)*(230*rid(p*(1/260.f),8)+40)*nt;}
 float h=26*fbm(p*(1/210.f),4)+9*fbm(p*(1/60.f),7);float v=ss(120,700,fabsf(x+90*sinf(y/300.f)));h+=-14+v*(230*rid(p*(1/520.f),9)-20)+craters(x,y,360,77)*.5f*(1-v);
 return h+ss(1500,3600,r)*560*rid(p*(1/1500.f),9);}
extern "C" void heights(int shot,const float*xy,float*o,int n){
 #pragma omp parallel for schedule(dynamic,4096)
 for(int i=0;i<n;i++)o[i]=height(shot,xy[2*i],xy[2*i+1]);}
extern "C" void noise3(const float*p,float*o,int n,float f,int oct,int kind,float sd){
 #pragma omp parallel for schedule(dynamic,4096)
 for(int i=0;i<n;i++){V q(p[3*i]*f+sd,p[3*i+1]*f+sd*1.7f,p[3*i+2]*f-sd);o[i]=kind?rid(q,oct):fbm(q,oct);}}
// ---------- sky
struct Sky{V zen,mid,hor;V s1;V c1;float r1;V s2;V c2;float r2;V g;float gr,gi;V gt;float cloud;V cc;float stars,aur;V fog;float fd,fh,fb,ray,expo,mist;};
static V D(float az,float el){az*=M_PI/180;el*=M_PI/180;return V(sinf(az)*cosf(el),cosf(az)*cosf(el),sinf(el));}
static Sky K[11];static bool init_=false;static vector<float> CT;const int CN=1024;
static float pn(float x,float y,int P){int X=floorf(x),Y=floorf(y);float u=x-X,v=y-Y;auto w=[&](int a){return ((a%P)+P)%P;};auto q=[](float t){return t*t*t*(t*(t*6-15)+10);};
 auto g=[&](int i,int j){uint32_t h=h3(w(X+i),w(Y+j),P);float a=h*(6.2831853f/4294967296.f);return cosf(a)*(u-i)+sinf(a)*(v-j);};
 return mx(mx(g(0,0),g(1,0),q(u)),mx(g(0,1),g(1,1),q(u)),q(v));}
static void init(){if(init_)return;init_=true;
 //      zenith            mid               horizon            sun1 dir    col          rad   sun2            col          rad  giant dir  rad  int tint  cloud col stars aur fogcol dens hfall base ray expo mist
 K[1]={V(0),V(0),V(0),D(-112,20),V(3.2,2.9,2.6),.01,D(0,-80),V(0),0,D(-13,15),.185,1,V(1),0,V(0),1,0,V(0),0,1,0,0,1,0};
 K[2]={V(.045,.20,.54),V(.17,.47,.76),V(.74,.87,.92),D(-58,40),V(5.2,4.7,3.8),.016,D(34,44),V(1.8,.8,.5),.006,D(8,27),.19,.80,V(.9,.95,1.0),.535,V(1.0,1.0,1.0),0,0,V(.46,.70,.84),.00115,.012,0,.75,.86,1};
 K[3]={V(.05,.20,.42),V(.24,.50,.62),V(1.0,.74,.52),D(-48,24),V(5.0,3.9,2.6),.014,D(-10,9),V(2.4,.9,.5),.009,D(9,14),.17,.80,V(1,.85,.75),.52,V(1.0,.86,.74),0,0,V(.74,.58,.56),.00042,.004,-60,.5,.82,.7};
 K[4]={V(.05,.26,.60),V(.18,.52,.78),V(.72,.90,.86),D(14,31),V(4.9,4.3,3.0),.016,D(-40,50),V(1,.5,.4),.005,D(-10,27),.15,.75,V(.9,1,1),.50,V(1,1,1),0,0,V(.38,.70,.74),.0021,.035,0,.8,1.14,1};
 K[5]={V(.10,.05,.26),V(.44,.20,.56),V(1.15,.58,.46),D(6,8),V(4.4,2.3,1.5),.028,D(-10,13),V(2.6,.9,1.3),.010,D(11,25),.14,.95,V(1,.75,.95),.53,V(1.2,.55,.65),.35,0,V(.62,.36,.52),.0026,.05,0,.55,1.0,1};
 K[6]={V(.006,.012,.045),V(.012,.04,.085),V(.03,.10,.15),D(-60,28),V(.4,.6,.9),.0,D(0,-80),V(0),0,D(-5,27),.17,.75,V(.75,.85,1),.62,V(.02,.05,.08),1,1,V(.012,.040,.080),.0055,.06,0,.0,1.62,1};
 K[7]={V(.06,.13,.38),V(.42,.36,.58),V(1.30,.78,.50),D(-24,13),V(5.4,3.6,2.1),.022,D(-5,11),V(2.8,1.0,.6),.010,D(9,25),.24,.95,V(1,.84,.8),.52,V(1.25,.78,.64),.12,0,V(.82,.54,.50),.00050,.006,0,.8,.98,.7};
 CT.resize(CN*CN);
 K[8]={V(.16,.86,.90),V(.035,.42,.56),V(.012,.17,.30),D(12,50),V(3.4,4.3,4.1),.02,D(0,-80),V(0),0,D(0,-60),.1,0,V(1),9,V(.05,.5,.6),0,0,V(.010,.17,.33),.022,.004,0,.8,.78,.6};
 K[9]={V(.030,.035,.17),V(.17,.10,.30),V(1.05,.36,.16),D(-48,14),V(3.4,1.9,1.1),.01,D(-9,9),V(2.2,.6,.3),.010,D(-7,25),.15,.95,V(.85,.95,1.1),.50,V(.80,.34,.24),.7,0,V(.42,.20,.18),.00085,.006,0,.6,1.20,1};
 K[10]={V(.02,.30,.55),V(.13,.62,.72),V(1.0,.88,.74),D(-34,31),V(5.0,4.3,3.2),.016,D(0,-80),V(0),0,D(9,27),.16,.85,V(1,.92,.95),.52,V(1.15,.97,.90),0,0,V(.62,.82,.80),.0019,.02,0,.7,.92,.8};

 #pragma omp parallel for
 for(int j=0;j<CN;j++)for(int i=0;i<CN;i++){float a=.5,s=0,x=i/(float)CN*5,y=j/(float)CN*5;int P=5;for(int o=0;o<8;o++){s+=a*pn(x,y,P);x*=2;y*=2;P*=2;a*=.55f;}CT[j*CN+i]=s*1.1f+.5f;}}
static float ct(float u,float v){u=(u-floorf(u))*CN;v=(v-floorf(v))*CN;int i=(int)u,j=(int)v;float a=u-i,b=v-j;i&=CN-1;j&=CN-1;int I=(i+1)&(CN-1),J=(j+1)&(CN-1);return mx(mx(CT[j*CN+i],CT[j*CN+I],a),mx(CT[J*CN+i],CT[J*CN+I],a),b);}
static V giant(V d,V g,float R,V sun,float&al,V tint){al=0;V ax=norm(V(.42f,-.30f,.86f));V o=g*-1.f;V col(0);float b=dot(d,g),c=1-R*R,D2=b*b-c;float ts=1e9;
 float edge=ss(-.0016f,.0016f,D2);
 if(D2>-.0016f&&b>0){float t=b-sqrtf(max(0.f,D2));ts=t;V n=norm((d*t-g)*(1/R));float lat=dot(n,ax);V e1=norm(cross(ax,V(0,1,0))),e2=cross(ax,e1);V q(dot(n,e1),dot(n,e2),lat);
  float w=fbm(V(q.x*2.2f,q.y*2.2f,lat*5),6);float w2=fbm(V(q.x*5+w*3,q.y*5,lat*16+w*3),6);float l=lat*7+w*.9f+w2*.55f;float s=.5f+.5f*sinf(l*2.1f)*cosf(l*.9f+1);
  V c1=mx(V(.78f,.50f,.36f),V(.95f,.84f,.70f),s);c1=mx(c1,V(.45f,.40f,.52f),ss(.55f,.95f,fabsf(lat)+.15f*w));c1=c1*(.9f+.35f*w2);
  float st=hypotf(q.x-.45f,(lat+.28f)*2.3f);c1=mx(c1,V(.72f,.26f,.17f),ss(.30f,.12f,st)*.7f);
  float nl=dot(n,sun);float li=ss(-.12f,.75f,nl)*1.15f+.012f;float rim=powf(1-cl(dot(n,d)*-1),3);
  float rs=0;{float tt=-dot(n,ax);float dn=dot(sun,ax);if(fabsf(dn)>.01f){float k=tt/dn;if(k>0){float rr=len(n+sun*k);if(rr>1.32f&&rr<2.3f)rs=.55f*(.6f+.4f*sinf(rr*40));}}}
  col=c1*li*(1-rs*.7f)+V(.5f,.65f,.9f)*rim*li*.6f;al=edge;}
 float dn=dot(d,ax);if(fabsf(dn)>1e-4){float t=dot(g,ax)/dn;if(t>0){V p=(d*t-g)*(1/R);float r=len(p);if(r>1.30f&&r<2.32f){float x=(r-1.3f)/1.02f;float a=ss(0,.05f,x)*(1-ss(.94f,1,x))*(.55f+.45f*gn(r*30,3.3f,0)+.14f*gn(r*70,1.3f,5));a*=1-.92f*ss(.0f,.015f,.018f-fabsf(x-.66f));a*=mx(.45f,1,ss(.1f,.5f,x));a=cl(a);
   float bb=dot(p,sun),dd=dot(p,p)-bb*bb;float sh=(bb<0)?ss(.93f,1.05f,sqrtf(dd)):1;V rc=mx(V(.80f,.66f,.54f),V(.95f,.90f,.86f),.5f+.5f*gn(r*17,8,1))*(sh*.95f+.02f);
   if(t<ts||al<.5f){if(t<ts){col=mx(col,rc,al>0?a/max(.001f,a+al*(1-a)):1);al=a+al*(1-a);}else{col=mx(rc,col,al);al=al+a*(1-al);}}}}}
 col=col*tint;return col;}
static V stars(V d,float t){V c(0);for(int L=0;L<2;L++){float s=L?210:95;V p=d*s;int X=floorf(p.x),Y=floorf(p.y),Z=floorf(p.z);for(int k=0;k<2;k++)for(int j=0;j<2;j++)for(int i=0;i<2;i++){int a=X+i,b=Y+j,e=Z+k;float r=r3(a,b,e);if(r<.965f)continue;V q=norm(V(a+.5f*r3(a,b,e+99),b+.5f*r3(a,b,e+77),e+.5f*r3(a,b,e+55)));float dd=len(d-q)*(L?1500:1100);float m=powf(r3(a,b,e+33),6)*3+.12f;c=c+mx(V(.7f,.82f,1),V(1,.8f,.6f),r3(a,b,e+11))*(m*expf(-dd*dd*.8f)*(.85f+.15f*sinf(t*5+r*900)));}}return c;}
static float caus(float x,float y,float t){float wx=gn(x*.35f+3,y*.35f,t*.22f)*1.1f,wy=gn(x*.35f+9,y*.35f+5,t*.22f)*1.1f;float a=gn(x*.55f+wx,y*.55f+wy,t*.38f),b=gn(x*.62f+7-wy,y*.62f+3+wx,t*.33f+4);float v=1-cl(fabsf(a+b*.6f)*3.6f);return v*v*v*v*1.25f+.25f*v;}
// ceu fotografado (HDRI): metade de cima, RGBA (A = nuvem), ja girado para o sol da cena
static const float*HD[11];static int HW[11],HH[11];static float PLK[11];
static V hdri(int sh,V d,float&cl_){int W=HW[sh],H=HH[sh];float u=(atan2f(d.x,d.y)/(2*M_PI)+.5f);u=(u-floorf(u))*W-.5f;float v=(1-asinf(cl(d.z,0,1))/(float)(M_PI/2))*H-.5f;v=cl(v,0,H-1.001f);int X=floorf(u),Y=(int)v;float a=u-X,b=v-Y;int X1=(X+1+W)%W;X=(X+W)%W;int Y1=min(Y+1,H-1);const float*I=HD[sh];float o[4];for(int e=0;e<4;e++)o[e]=mx(mx(I[4*(Y*W+X)+e],I[4*(Y*W+X1)+e],a),mx(I[4*(Y1*W+X)+e],I[4*(Y1*W+X1)+e],a),b);cl_=o[3];return V(o[0],o[1],o[2]);}
extern "C" void ceu(int s,const float*im,int W,int H,const float*sun,const float*col,const float*fog,float plk);
static V sky(int sh,V d,float t,bool disc){const Sky&k=K[sh];V c;
 if(HD[sh]){float cw;c=hdri(sh,d,cw);float al;V g=giant(d,k.g,k.gr,norm(k.s1+V(0,-.9f,.25f)),al,k.gt);float tr=(1-cw)*ss(.0f,.16f,d.z);
  if(sh==6){V st=c;c=c*(1-al)+(st*.25f)*al+g*(al*PLK[sh]*tr);if(k.aur>0&&d.z>.05f){V s(0);float jt=r3(d.x*9000,d.y*9000,d.z*9000);for(int i=0;i<26;i++){float h=.9f+(i+jt)*.045f;float u=d.x/(d.z+.05f)*h,v=d.y/(d.z+.05f)*h;float w=ct(u*.05f+t*.0025f,v*.05f)-.5f;float n=ct(u*.10f+w*.8f+t*.004f,v*.035f+w*.5f);float l=powf(cl(1-fabsf(n-.5f)*8.5f),3);float x=i/26.f;s=s+mx(V(.05f,.95f,.50f),V(.45f,.15f,.75f),x)*(l*expf(-x*2.6f));}c=c+s*(.020f*ss(.05f,.35f,d.z)*(1-al*.9f));}}
  else c=c+g*(al*PLK[sh]*tr);
  (void)disc;
  return c;}
 if(sh==8){float z=cl(d.z*.5f+.5f);c=mx(k.hor*.55f,k.hor,ss(.2f,.5f,z));c=mx(c,k.mid,ss(.48f,.72f,z));c=mx(c,k.zen,ss(.64f,.93f,z));float p=max(dot(d,k.s1),0.f);c=c+k.c1*(.05f*powf(p,5)+.22f*powf(p,26));
  if(d.z>.12f){float u=d.x/d.z*16,v=d.y/d.z*16;float w=caus(u*.55f,v*.55f,t*1.6f);w=.16f*w+.9f*(ct(u*.045f+t*.012f,v*.045f)-.5f)+.7f*(ct(u*.17f-t*.02f,v*.15f+t*.03f)-.5f);c=c*(1+w*.55f*ss(.12f,.55f,d.z))+k.c1*(w>0?w:0)*powf(p,9)*.35f;}return c;}
 if(sh==1){c=stars(d,0)*1.1f;float n=fbm(d*2.2f+V(3),6);float band=expf(-powf(dot(d,norm(V(.6f,-.2f,.8f)))*2.6f,2));c=c+(V(.10f,.05f,.14f)*ss(-.1f,.6f,n)+V(.02f,.06f,.09f))*band*.8f;
  float al;V g=giant(d,k.g,k.gr,k.s1,al,k.gt);c=c*(1-al)+g*1.0f*al;return c;}
 float z=max(d.z,0.f);float e=1-expf(-z*3.2f);c=mx(k.hor,k.mid,ss(0,.42f,e));c=mx(c,k.zen,ss(.35f,1.0f,e));
 float a1=dot(d,k.s1),a2=dot(d,k.s2);
 if(k.stars>0)c=c+stars(d,t)*(k.stars*ss(.02f,.25f,z));
 {float al;V g=giant(d,k.g,k.gr,norm(k.s1+V(0,-.9f,.25f)),al,k.gt);if(al>0){float f=k.gi*ss(-.02f,.22f,z);if(sh==6||sh==9)c=c*(1-al)+g*(al*f);else c=c*(1-al*f*.62f)+g*(al*f*.95f);}}
 if(k.aur>0&&d.z>.05f){V s(0);float jt=r3(d.x*9000,d.y*9000,d.z*9000);for(int i=0;i<26;i++){float h=.9f+(i+jt)*.045f;float u=d.x/(d.z+.05f)*h,v=d.y/(d.z+.05f)*h;float w=ct(u*.05f+t*.0025f,v*.05f)-.5f;float n=ct(u*.10f+w*.8f+t*.004f,v*.035f+w*.5f);float l=powf(cl(1-fabsf(n-.5f)*8.5f),3);float x=i/26.f;s=s+mx(V(.05f,.95f,.50f),V(.55f,.12f,.85f),x)*(l*expf(-x*2.6f));}c=c+s*(.062f*ss(.05f,.35f,d.z));}
 if(disc&&k.r1>0){float an=acosf(cl(a1,-1,1));c=c+k.c1*(ss(k.r1,k.r1*.8f,an)*9);an=acosf(cl(a2,-1,1));c=c+k.c2*(ss(k.r2,k.r2*.8f,an)*7);}
 if(k.r1>0){float p=max(a1,0.f);c=c+k.c1*(.05f*powf(p,8)+.10f*powf(p,60)+.30f*powf(p,700));p=max(a2,0.f);c=c+k.c2*(.04f*powf(p,60)+.2f*powf(p,1500));}
 if(d.z>.0f){float q=1/(d.z+.10f);float u=d.x*q*.16f+t*.0022f,v=d.y*q*.16f+t*.0011f;float n=ct(u,v)*.62f+ct(u*2.7f+t*.001f,v*2.7f)*.26f+ct(u*8.1f,v*8.1f)*.12f;float a=ss(k.cloud,k.cloud+.17f,n);
  V l=norm(V(k.s1.x,k.s1.y,0));float n2=ct(u+l.x*.018f,v+l.y*.018f)*.62f+ct(u*2.7f+l.x*.05f,v*2.7f+l.y*.05f)*.38f;float lt=cl(.62f+(n-n2)*3.4f-.35f*a);
  V cc=mx(k.mid*.75f+k.hor*.15f,k.cc*1.05f,lt);cc=cc+k.c1*(.12f*powf(max(a1,0.f),30)*(1.2f-a));float w=ss(0,.16f,d.z)*a*.88f;c=c*(1-w)+cc*w;
  float ci=ct(u*.7f+.3f,v*2.4f+.1f);c=mx(c,k.cc,.25f*ss(.5f,.9f,ci)*ss(.05f,.3f,d.z)*(sh==6?.1f:1));}
 return c;}
extern "C" void ceu(int s,const float*im,int W,int H,const float*sun,const float*col,const float*fog,float plk){init();HD[s]=im;HW[s]=W;HH[s]=H;PLK[s]=plk;Sky&k=K[s];k.s1=V(sun[0],sun[1],sun[2]);k.c1=V(col[0],col[1],col[2]);k.fog=V(fog[0],fog[1],fog[2]);k.hor=k.fog;k.mid=k.fog;k.r2=0;}
extern "C" void nevoa(int s,float fd,float fh,float fb,float expo,float ray){init();Sky&k=K[s];k.fd=fd;k.fh=fh;k.fb=fb;k.expo=expo;k.ray=ray;}
extern "C" void planeta(int s,float az,float el,float R){init();K[s].g=D(az,el);K[s].gr=R;}
extern "C" void sunof(int s,float*o){init();const Sky&k=K[s];float v[]={k.s1.x,k.s1.y,k.s1.z,k.c1.x,k.c1.y,k.c1.z,k.fog.x,k.fog.y,k.fog.z};memcpy(o,v,36);}
extern "C" void equi(int s,float*o,int W,int H){init(); // blender equirect: u=.5 -> -Y ... handled: dir from u
 #pragma omp parallel for schedule(dynamic,8)
 for(int j=0;j<H;j++)for(int i=0;i<W;i++){float ph=-(((i+.5f)/W)*2-1)*M_PI,th=((j+.5f)/H-.5f)*M_PI;V d(cosf(ph)*cosf(th)*-1.f,sinf(ph)*cosf(th)*-1.f,sinf(th));d=V(-d.x,-d.y,d.z);
  V c;if(d.z<0){V h=d;h.z=0;c=mx(K[s].hor,K[s].fog,.5f)*(HD[s]?.22f:.45f);}else c=sky(s,d,0,false);float*q=o+4*(j*W+i);q[0]=c.x;q[1]=c.y;q[2]=c.z;q[3]=1;}}
// ---------- moon seen from space
static vector<float> PM;const int PW=6144,PH=3072;
static void bakep(){if(PM.size())return;PM.resize(PW*PH*2);
 #pragma omp parallel for schedule(dynamic,16)
 for(int j=0;j<PH;j++)for(int i=0;i<PW;i++){float ph=i/(float)PW*2*M_PI,th=(j+.5f)/PH*M_PI-M_PI/2;V n(cosf(ph)*cosf(th),sinf(ph)*cosf(th),sinf(th));float h=fbm(n*1.7f+V(11.3f),10,.53f)+.05f;h+=.22f*(rid(n*4.f+V(4),7)-.45f)*ss(-.05f,.15f,h);
  for(int s=0;s<3;s++){float f=s==0?3.f:(s==1?7.f:16.f);V p=n*f;int X=floorf(p.x),Y=floorf(p.y),Z=floorf(p.z);for(int c=-1;c<2;c++)for(int b=-1;b<2;b++)for(int a=-1;a<2;a++){int A=X+a,B=Y+b,C=Z+c;if(r3(A,B,C+s*50)<.62f)continue;V q(A+r3(A,B,C+7),B+r3(A,B,C+8),C+r3(A,B,C+9));float R=.12f+.38f*r3(A,B,C+10);float d=len(p-q)/R;if(d<1.8f)h+=(d<1?d*d*.9f-.65f:.25f*expf(-(d-1)*4))*R/f*.75f;}}
  float w=fbm(n*2.2f+V(5),5);float cl_=fbm(V(n.x*3+w*2.2f,n.y*3-w*1.8f,n.z*5+w)+V(9),9,.56f);PM[(j*PW+i)*2]=h;PM[(j*PW+i)*2+1]=cl_;}}
static void pmap(V n,float&h,float&c){float u=atan2f(n.y,n.x)/(2*M_PI);u=(u-floorf(u))*PW;float v=(asinf(cl(n.z,-1,1))/M_PI+.5f)*PH-.5f;int i=u,j=cl(v,0,PH-2);float a=u-i,b=cl(v-j);i%=PW;int I=(i+1)%PW;for(int k=0;k<2;k++){float r=mx(mx(PM[(j*PW+i)*2+k],PM[(j*PW+I)*2+k],a),mx(PM[((j+1)*PW+i)*2+k],PM[((j+1)*PW+I)*2+k],a),b);(k?c:h)=r;}}
static V space(V o,V d,float t){V bg=sky(1,d,t,false);{float a=max(0.f,dot(d,D(-13,15))),lm=dot(bg,V(.3f,.5f,.2f));(void)a;bg=bg*(.35f+.65f*ss(.02f,.12f,lm));}V L=K[1].s1;float b=dot(o,d),c=dot(o,o)-1,q=b*b-c;float ro=.0;V col=bg;float mind=sqrtf(max(0.f,dot(o,o)-b*b));
 if(b<0){if(q>0){float s=-b-sqrtf(q);V n=norm(o+d*s);float sp=t*.012f;auto rot=[&](V v){return V(v.x*cosf(sp)-v.y*sinf(sp),v.x*sinf(sp)+v.y*cosf(sp),v.z);};V m=rot(n);float h,cc;pmap(m,h,cc);
   V tx=norm(cross(V(0,0,1),n)),ty=cross(n,tx);float e=.0016f,h1,h2,c1,c2;pmap(rot(norm(n+tx*e)),h1,c1);pmap(rot(norm(n+ty*e)),h2,c2);bool sea=h<0;
   V nn=sea?n:norm(n-(tx*(h1-h)+ty*(h2-h))*(.016f/e));float nl=cl(dot(nn,L)),n0=dot(n,L);
   float fi=fbm(m*38.f,6),gi=fbm(m*150.f,4);cc+=.16f*(fi-.0f)+.07f*gi-.05f;V land=mx(V(.20f,.105f,.070f),V(.33f,.235f,.155f),ss(.02f,.25f,h))*(1+.55f*fi+.25f*gi);float v=ss(.0f,.25f,fbm(m*6.f,5)+.12f-h*.5f);land=mx(land,V(.040f,.082f,.050f)*(1+.5f*fi),v*.85f*ss(.22f,.05f,h));land=mx(land,V(.62f,.63f,.66f),ss(.36f,.46f,.10f*fi+.05f*gi+h+.25f*fabsf(n.z)));
   V se=mx(V(.018f,.17f,.19f),V(.006f,.026f,.070f),ss(0,.055f,-h+.012f*fi));V a=sea?se:land;V r=a*(nl*3.1f);if(sea){V hh=norm(L-d);r=r+V(1,.85f,.7f)*(.55f*powf(cl(dot(n,hh)),38)*ss(0,.2f,n0));}
   float cd=ss(.05f,.42f,cc),sh;float hx;pmap(rot(norm(n+L*.008f)),hx,sh);r=r*(1-.55f*ss(.02f,.3f,sh)*(1-cd));float cg=cl(1+(cc-sh)*3.f,.5f,1.4f);r=mx(r,V(1.0f,.95f,.92f)*(ss(-.05f,.6f,n0)*1.65f*cg*(.86f+.5f*fi)),cd*.94f);
   if(n0<.05f&&!sea){float g=ss(.33f,.56f,fbm(m*90.f,4)*1.2f+fbm(m*9.f,3)*.9f);r=r+V(.16f,.55f,.46f)*(g*g*ss(.05f,-.12f,n0)*.05f*(1-cd));}
   float fr=powf(1-cl(-dot(n,d)),3.2f);float lit=ss(-.22f,.45f,n0);r=mx(r,V(.26f,.50f,.95f)*(lit*1.05f),cl(fr*.80f+.06f));col=r;}
  else{float x=(mind-1)/.035f;V p=norm(o+d*(-b));float lit=ss(-.25f,.5f,dot(p,L));float a=expf(-x*4.2f);col=col*(1-.7f*a)+V(.22f,.47f,1.f)*(1.25f*a*lit)+V(.9f,.4f,.2f)*(.3f*a*lit*(1-lit)*3);}
 }
 return col;}
// ---------- frame
struct Cam{V p,r,u,f;float tanx,tany;};
static Cam C(const float*c){Cam k;k.p=V(c[0],c[1],c[2]);k.r=V(c[3],c[4],c[5]);k.u=V(c[6],c[7],c[8]);k.f=V(c[9],c[10],c[11]);k.tany=c[12];k.tanx=c[13];return k;}
static inline V ray(const Cam&c,float u,float v){return c.f+c.r*(u*c.tanx)+c.u*(v*c.tany);}
static inline bool proj(const Cam&c,V P,int W,int H,float&x,float&y,float&z){V q=P-c.p;z=dot(q,c.f);if(z<.05f)return false;x=(dot(q,c.r)/(z*c.tanx)*.5f+.5f)*W-.5f;y=(.5f-dot(q,c.u)/(z*c.tany)*.5f)*H-.5f;return true;}
static void cub(const float*im,int W,int H,float x,float y,float*o){int X=floorf(x),Y=floorf(y);float a=x-X,b=y-Y;auto w=[](float t,float*q){q[0]=((-.5f*t+1)*t-.5f)*t;q[1]=(1.5f*t-2.5f)*t*t+1;q[2]=((-1.5f*t+2)*t+.5f)*t;q[3]=(.5f*t-.5f)*t*t;};float wx[4],wy[4];w(a,wx);w(b,wy);float s[4]={0,0,0,0},mn[4]={1e9,1e9,1e9,1e9},mxx[4]={-1e9,-1e9,-1e9,-1e9};
 for(int j=0;j<4;j++){int yy=min(max(Y+j-1,0),H-1);for(int i=0;i<4;i++){int xx=min(max(X+i-1,0),W-1);const float*p=im+4*(yy*W+xx);float ww=wx[i]*wy[j];for(int k=0;k<4;k++){s[k]+=p[k]*ww;if(i>0&&i<3&&j>0&&j<3){mn[k]=min(mn[k],p[k]);mxx[k]=max(mxx[k],p[k]);}}}}for(int k=0;k<4;k++)o[k]=cl(s[k],mn[k],mxx[k]);}
static float fognoise(V p,float t){return ct(p.x*.011f+t*.004f,p.y*.011f+p.z*.02f)*.6f+ct(p.x*.037f-t*.007f,p.y*.037f+p.z*.05f)*.4f;}
static const float*LR=0,*LZ=0; // camada dos dragoes (RGBA premultiplicado linear + profundidade), do tamanho do quadro
extern "C" void layer(const float*rgba,const float*z){LR=rgba;LZ=z;}
extern "C" void frame(int sh,float t,int W,int H,const float*cc,int KW,int KH,const float*A,const float*dA,const float*cA,const float*B,const float*dB,const float*cB,float wB,float water,
  int np,const float*pp /*x y z size r g b*/,int nt,const float*tris/*9 pos,3 col*/,float fade,int seed,uint8_t*out){init();
 Cam c=C(cc);vector<float> R(W*H*3),Z(W*H,1e9f),SK(W*H,0);const Sky&k=K[sh];float pxs=c.tany*2/H;
 if(sh==1){bakep();
  #pragma omp parallel for schedule(dynamic,8)
  for(int j=0;j<H;j++)for(int i=0;i<W;i++){V s(0);for(int a=0;a<2;a++){V d=norm(ray(c,((i+.25f+.5f*a)/W)*2-1,1-((j+.25f+.5f*(a^(i&1)))/H)*2));s=s+space(c.p,d,t);}s=s*.5f;float*q=&R[3*(j*W+i)];q[0]=s.x;q[1]=s.y;q[2]=s.z;}
 }else{Cam ka=C(cA),kb=C(cB);
  // forward depth splat at key resolution
  int SW=KW,SH=KH;vector<float> sd(SW*SH,1e9f);
  for(int kk=0;kk<2;kk++){const float*d=kk?dB:dA;const Cam&q=kk?kb:ka;for(int j=0;j<KH;j++)for(int i=0;i<KW;i++){float z=d[j*KW+i];if(z>9e4f)continue;V P=q.p+ray(q,((i+.5f)/KW)*2-1,1-((j+.5f)/KH)*2)*z;float x,y,zz;if(!proj(c,P,SW,SH,x,y,zz))continue;int X=floorf(x),Y=floorf(y);for(int b=0;b<2;b++)for(int a=0;a<2;a++){int xx=X+a,yy=Y+b;if(xx<0||yy<0||xx>=SW||yy>=SH)continue;float&s=sd[yy*SW+xx];if(zz<s)s=zz;}}}
  for(int it=0;it<3;it++){vector<float> s2=sd;for(int j=1;j<SH-1;j++)for(int i=1;i<SW-1;i++)if(sd[j*SW+i]>9e4f){int n=0;float m=0;for(int b=-1;b<2;b++)for(int a=-1;a<2;a++){float v=sd[(j+b)*SW+i+a];if(v<9e4f){n++;m=max(m,v);}}if(n>=5)s2[j*SW+i]=m;}sd.swap(s2);}
  // pixels de silhueta dos quadros-chave (misturam frente e fundo): pesam menos
  vector<uint8_t> eg[2];for(int kk=0;kk<2;kk++){const float*d=kk?dB:dA;eg[kk].assign(KW*KH,0);
  #pragma omp parallel for
  for(int j=0;j<KH;j++)for(int i=0;i<KW;i++){float a=1e30f,b=0;for(int m=-1;m<2;m++)for(int n=-1;n<2;n++){float v=d[min(max(j+m,0),KH-1)*KW+min(max(i+n,0),KW-1)];a=min(a,v);b=max(b,v);}eg[kk][j*KW+i]=(b-a)>.05f*a+.05f;}}
  // buracos: sem profundidade, mas nenhum quadro-chave viu ceu nessa direcao -> preenche com o fundo vizinho
  {vector<uint8_t> ho(SW*SH,0);
  #pragma omp parallel for
  for(int j=0;j<SH;j++)for(int i=0;i<SW;i++)if(sd[j*SW+i]>9e4f){V P=c.p+ray(c,((i+.5f)/SW)*2-1,1-((j+.5f)/SH)*2)*2e5f;bool skyv=false;for(int kk=0;kk<2;kk++){const float*d=kk?dB:dA;float x,y,zz;if(!proj(kk?kb:ka,P,SW,SH,x,y,zz))continue;int X=roundf(x),Y=roundf(y);for(int b=-1;b<2;b++)for(int a=-1;a<2;a++){int xx=X+a,yy=Y+b;if(xx<0||yy<0||xx>=SW||yy>=SH)continue;if(d[yy*SW+xx]>9e4f)skyv=true;}}ho[j*SW+i]=!skyv;}
  for(int it=0;it<90;it++){vector<int> ix;vector<float> vz;for(int j=0;j<SH;j++)for(int i=0;i<SW;i++)if(ho[j*SW+i]){float m=0;for(int b=-1;b<2;b++)for(int a=-1;a<2;a++){int xx=i+a,yy=j+b;if(xx<0||yy<0||xx>=SW||yy>=SH)continue;float v=sd[yy*SW+xx];if(v<9e4f)m=max(m,v);}if(m>0){ix.push_back(j*SW+i);vz.push_back(m);}}if(ix.empty())break;for(size_t n=0;n<ix.size();n++){sd[ix[n]]=vz[n];ho[ix[n]]=0;}}}
  #pragma omp parallel for schedule(dynamic,8)
  for(int j=0;j<H;j++)for(int i=0;i<W;i++){float u=((i+.5f)/W)*2-1,v=1-((j+.5f)/H)*2;V rd=ray(c,u,v);V d=norm(rd);int si=min(SW-1,i*SW/W),sj=min(SH-1,j*SH/H);float z=sd[sj*SW+si];float al=0;V col(0);V S=sky(sh,d,t,true);
   if(z<9e4f){V P=c.p+rd*z;V Q=P;bool wt=fabsf(P.z-water)<.06f+z*.0006f;if(wt){float a=t*1.1f;float n1=ct(P.x*.045f+a*.012f,P.y*.045f+a*.02f)-ct(P.x*.05f-a*.016f,P.y*.05f+a*.011f);float m=min(.022f*z,.5f)*1.6f;Q.x+=n1*m;Q.y+=(ct(P.y*.06f+a*.013f,P.x*.06f)-.5f)*m*2.2f;}
    float s=0,o[4],ac[4]={0,0,0,0};for(int kk=0;kk<2;kk++){const Cam&q=kk?kb:ka;const float*dd=kk?dB:dA;float x,y,zz;if(!proj(q,Q,KW,KH,x,y,zz))continue;float of=max(max(-x,x-KW+1),max(max(-y,y-KH+1),0.f));if(of>KW*.12f)continue;int X=cl(roundf(x),0,KW-1),Y=cl(roundf(y),0,KH-1);float best=1e9;for(int b=-1;b<2;b++)for(int a=-1;a<2;a++){float e=fabsf(dd[min(max(Y+b,0),KH-1)*KW+min(max(X+a,0),KW-1)]-zz);best=min(best,e);}
     float w=(kk?wB:1-wB)+.002f;w*=(1/(1+powf(best/(.02f*zz+.03f),4)*50)+1e-5f)*(of>0?1e-4f:1.f);{const float*im=kk?B:A;if(!eg[kk][Y*KW+X])cub(im,KW,KH,x,y,o);else{float tw=0;o[0]=o[1]=o[2]=o[3]=0;float cl_=0;for(int b=-2;b<3;b++)for(int a=-2;a<3;a++){int xx=X+a,yy=Y+b;if(xx<0||yy<0||xx>=KW||yy>=KH)continue;int id=yy*KW+xx;float e=fabsf(dd[id]-zz)/(.02f*zz+.03f);float g=expf(-((xx-x)*(xx-x)+(yy-y)*(yy-y))*1.9f)/(1+e*e*e*e*4)*(eg[kk][id]?.30f:1.f)+1e-9f;tw+=g;for(int q_=0;q_<4;q_++)o[q_]+=im[4*id+q_]*g;}(void)cl_;for(int q_=0;q_<4;q_++)o[q_]/=tw;w*=.05f+min(1.f,tw);}}for(int e=0;e<4;e++)ac[e]+=o[e]*w;s+=w;}
    if(s>0){for(int e=0;e<4;e++)ac[e]/=s;al=cl(ac[3]);if(al>.003f)col=V(ac[0],ac[1],ac[2])*(1/al);
     float D=z*len(rd);float b=k.fh,oz=c.p.z-k.fb,dz=d.z;float I=expf(-max(oz,-20.f)*b)*(fabsf(dz)<1e-3f?D:(1-expf(-cl(D*dz*b,-30,30)))/(dz*b));float ns=(sh==3||sh==7||sh==9)?.16f:(sh==2||sh==8?.45f:1.f);float n=mx(.5f,fognoise(P*ns,t),expf(-D*ns/260.f));float gg=k.fd*(1+k.mist*(n-.5f)*1.7f);float f=0,fw=0;{float sx=(i+.5f)*SW/W-.5f,sy=(j+.5f)*SH/H-.5f;int X=floorf(sx),Y=floorf(sy);float a=sx-X,bb=sy-Y;for(int m=0;m<4;m++){int xx=min(max(X+(m&1),0),SW-1),yy=min(max(Y+(m>>1),0),SH-1);float zv=sd[yy*SW+xx];if(zv>9e4f)continue;float w=((m&1)?a:1-a)*((m>>1)?bb:1-bb)+1e-4f;float D2=zv*len(rd);float I2=expf(-max(oz,-20.f)*b)*(fabsf(dz)<1e-3f?D2:(1-expf(-cl(D2*dz*b,-30,30)))/(dz*b));f+=w*(1-expf(-max(0.f,gg*I2)));fw+=w;}f/=max(fw,1e-6f);}(void)I;
     float p1=max(dot(d,k.s1),0.f);V fc=k.fog*(k.r1>0?1.f:1.f)+k.c1*(k.r1>0?(.035f*powf(p1,5)+.07f*powf(p1,28)):.0f);if(sh==9){float hot=ss(.10f,.40f,col.x)*ss(1.8f,3.2f,col.x/(col.y+.01f));float cone=ss(300,600,P.y);float a1=ct(P.x*.045f,(P.y+t*3.2f)*.030f),a2=ct(P.x*.016f+.3f,P.z*.010f+t*.055f);float g=mx(a1,a2,cone);g=.62f+1.0f*ss(.25f,.80f,g)+.05f*sinf(t*7+P.x*.1f);col=col*mx(1.f,g,hot);}if(sh==2||sh==7||sh==3||sh==9||sh==10||sh==8){V hz=sky(sh,norm(V(d.x,d.y,.02f)),t,false);fc=mx(fc,hz,.35f*f);}
     col=mx(col,fc,f);Z[j*W+i]=z;}}
   V r=col*al+S*(1-al);SK[j*W+i]=(1-al);float*q=&R[3*(j*W+i)];q[0]=r.x;q[1]=r.y;q[2]=r.z;}
  // dragoes renderizados no Cycles: mesma nevoa da cena, atras do que estiver mais perto
  if(LR){
   #pragma omp parallel for
   for(int j=0;j<H;j++)for(int i=0;i<W;i++){const float*l=LR+4*(j*W+i);float a=cl(l[3]);if(a<.002f)continue;float z=LZ[j*W+i],zb=Z[j*W+i];if(zb<z)continue;
    V rd=ray(c,((i+.5f)/W)*2-1,1-((j+.5f)/H)*2),d=norm(rd);float D=z*len(rd),b=k.fh,oz=c.p.z-k.fb,dz=d.z;float I=expf(-max(oz,-20.f)*b)*(fabsf(dz)<1e-3f?D:(1-expf(-cl(D*dz*b,-30,30)))/(dz*b));float f=cl(1-expf(-max(0.f,k.fd*I)));
    float p1=max(dot(d,k.s1),0.f);V fc=k.fog+k.c1*(k.r1>0?(.035f*powf(p1,5)+.07f*powf(p1,28)):.0f);if(sh==2||sh==7||sh==3||sh==9||sh==10)fc=mx(fc,sky(sh,norm(V(d.x,d.y,.02f)),t,false),.35f*f);
    float*q=&R[3*(j*W+i)];V co=mx(V(l[0],l[1],l[2]),fc*a,f);q[0]=q[0]*(1-a)+co.x;q[1]=q[1]*(1-a)+co.y;q[2]=q[2]*(1-a)+co.z;SK[j*W+i]*=1-a;if(a>.5f)Z[j*W+i]=z;}}
  // creatures
  for(int n=0;n<nt;n++){const float*T=tris+12*n;V a[3];float x[3],y[3],z[3];bool ok=true;for(int m=0;m<3;m++){a[m]=V(T[3*m],T[3*m+1],T[3*m+2]);ok&=proj(c,a[m],W,H,x[m],y[m],z[m]);}if(!ok)continue;
   V nn=norm(cross(a[1]-a[0],a[2]-a[0]));if(dot(nn,a[0]-c.p)>0)nn=nn*-1.f;float nl=dot(nn,k.s1);V al(T[9],T[10],T[11]);V co=al*(k.c1*(max(nl,0.f)*.7f+max(-nl,0.f)*.35f)+k.mid*.8f+k.hor*.3f);float D=len(a[0]-c.p);float oz=max(c.p.z,0.f);float f=1-expf(-k.fd*D*expf(-min(oz,a[0].z)*k.fh*.7f));co=mx(co,k.fog,cl(f));
   int x0=max(0.f,floorf(min({x[0],x[1],x[2]}))),x1=min(W-1.f,ceilf(max({x[0],x[1],x[2]}))),y0=max(0.f,floorf(min({y[0],y[1],y[2]}))),y1=min(H-1.f,ceilf(max({y[0],y[1],y[2]})));float ar=(x[1]-x[0])*(y[2]-y[0])-(x[2]-x[0])*(y[1]-y[0]);if(fabsf(ar)<1e-4f)continue;float ia=.45f/fabsf(ar),e0=hypotf(x[1]-x[2],y[1]-y[2])*ia,e1=hypotf(x[2]-x[0],y[2]-y[0])*ia,e2=hypotf(x[0]-x[1],y[0]-y[1])*ia;
   for(int jj=y0;jj<=y1;jj++)for(int ii=x0;ii<=x1;ii++){int cv=0;for(int q=0;q<9;q++){float px=ii+(q%3-1)/3.f,py=jj+(q/3-1)/3.f;float w0=((x[1]-px)*(y[2]-py)-(x[2]-px)*(y[1]-py))/ar,w1=((x[2]-px)*(y[0]-py)-(x[0]-px)*(y[2]-py))/ar;if(w0>=-e0&&w1>=-e1&&w0+w1<=1+e2)cv++;}if(!cv||Z[jj*W+ii]<z[0])continue;float*q=&R[3*(jj*W+ii)];float a_=cv/9.f;q[0]=mx(q[0],co.x,a_);q[1]=mx(q[1],co.y,a_);q[2]=mx(q[2],co.z,a_);}}
 }
 for(int n=0;n<np;n++){const float*P=pp+7*n;float x,y,z;if(!proj(c,V(P[0],P[1],P[2]),W,H,x,y,z)||z<.25f)continue;float s0=P[3]/(z*pxs);float coc=max(0.f,(1/z-1/6.f))*W*.022f;float s=sqrtf(s0*s0+coc*coc+.5f);float am=min(1.f,(s0*s0+.25f)/(s*s))*ss(.25f,.8f,z);int r=min(90.f,s*3+1);
  int X=roundf(x),Y=roundf(y);for(int j=max(0,Y-r);j<=min(H-1,Y+r);j++)for(int i=max(0,X-r);i<=min(W-1,X+r);i++){if(Z[j*W+i]<z)continue;float dd=((i-x)*(i-x)+(j-y)*(j-y))/(s*s);float w=coc>s0*1.5f?ss(1.9f,1.3f,sqrtf(dd)):expf(-dd);if(w<.004f)continue;w*=am;float*q=&R[3*(j*W+i)];q[0]+=P[4]*w;q[1]+=P[5]*w;q[2]+=P[6]*w;}}
 // foco de lente: desfoque conforme a distancia
 if(sh!=1){float zf=sh==4||sh==5||sh==6||sh==10?9.f:sh==2||sh==8?55.f:220.f,A=(zf<20?17.f:zf<100?70.f:260.f)*W/1080.f;vector<float> R0=R;auto coc=[&](float z){return min(9.f*W/1080.f,fabsf(1/min(z,1e6f)-1/zf)*A);};
  #pragma omp parallel for schedule(dynamic,8)
  for(int j=0;j<H;j++)for(int i=0;i<W;i++){float z=Z[j*W+i],c0=coc(z);float s[3]={R0[3*(j*W+i)],R0[3*(j*W+i)+1],R0[3*(j*W+i)+2]},tw=1;float rm=max(c0,3.f*W/1080.f);for(int n=1;n<=28;n++){float r=rm*sqrtf(n/28.f),a=n*2.39996f;int x=roundf(i+r*cosf(a)),y=roundf(j+r*sinf(a));if(x<0||y<0||x>=W||y>=H)continue;float z1=Z[y*W+x],c1=coc(z1);float cc=z1<z?c1:min(c0,c1+.5f);float w=ss(r-.6f,r+.6f,cc);if(w<=0)continue;for(int e=0;e<3;e++)s[e]+=min(R0[3*(y*W+x)+e],9.f)*w;tw+=w;}for(int e=0;e<3;e++)R[3*(j*W+i)+e]=s[e]/tw;}}
 // quarter res buffers: god rays + bloom
 int w4=W/4,h4=H/4;vector<float> q4(w4*h4*3),m4(w4*h4*3);
 #pragma omp parallel for
 for(int j=0;j<h4;j++)for(int i=0;i<w4;i++){float s[3]={0,0,0},m[3]={0,0,0};for(int b=0;b<4;b++)for(int a=0;a<4;a++){int p=(j*4+b)*W+i*4+a;for(int e=0;e<3;e++){float v=min(R[3*p+e],12.f);s[e]+=v;m[e]+=min(v,3.f)*SK[p];}}for(int e=0;e<3;e++){q4[3*(j*w4+i)+e]=s[e]/16;m4[3*(j*w4+i)+e]=m[e]/16;}}
 vector<float> gr(w4*h4*3,0);float sx,sy,sz;
 if(k.ray>0&&sh!=1&&proj(c,c.p+k.s1*1000,w4,h4,sx,sy,sz)){
  #pragma omp parallel for schedule(dynamic,4)
  for(int j=0;j<h4;j++)for(int i=0;i<w4;i++){V s(0);float jit=r3(i,j,seed);float tw=0;for(int n=0;n<56;n++){float f=(n+jit)/56*.95f;float x=mx(i,sx,f),y=mx(j,sy,f);float w=1-f*.55f;tw+=w;int X=x,Y=y;if(X<0||Y<0||X>=w4||Y>=h4){X=min(max(X,0),w4-1);Y=min(max(Y,0),h4-1);w*=.7f;}float*q=&m4[3*(Y*w4+X)];s=s+V(q[0],q[1],q[2])*w;}
   float ds=hypotf(i-sx,j-sy)/h4;s=s*(k.ray*.62f*expf(-ds*1.9f)/tw);gr[3*(j*w4+i)]=s.x;gr[3*(j*w4+i)+1]=s.y;gr[3*(j*w4+i)+2]=s.z;}}
 auto blur=[&](vector<float>&a,float s){int r=ceilf(s*2.6f);vector<float> g(2*r+1),b(a.size());float t=0;for(int i=-r;i<=r;i++)t+=g[i+r]=expf(-i*i/(2*s*s));for(auto&v:g)v/=t;
  #pragma omp parallel for
  for(int j=0;j<h4;j++)for(int i=0;i<w4;i++){float x[3]={0,0,0};for(int n=-r;n<=r;n++){const float*q=&a[3*(j*w4+min(max(i+n,0),w4-1))];for(int e=0;e<3;e++)x[e]+=q[e]*g[n+r];}for(int e=0;e<3;e++)b[3*(j*w4+i)+e]=x[e];}
  #pragma omp parallel for
  for(int j=0;j<h4;j++)for(int i=0;i<w4;i++){float x[3]={0,0,0};for(int n=-r;n<=r;n++){const float*q=&b[3*(min(max(j+n,0),h4-1)*w4+i)];for(int e=0;e<3;e++)x[e]+=q[e]*g[n+r];}for(int e=0;e<3;e++)a[3*(j*w4+i)+e]=x[e];}};
 blur(gr,2.5f);vector<float> b1=q4;for(auto&v:b1)v=max(0.f,v-.55f)*(v>.55f);vector<float> b2=b1;blur(b1,2.2f);blur(b2,16);
 auto smp=[&](vector<float>&a,float x,float y,int e){x=cl(x,0,w4-1.001f);y=cl(y,0,h4-1.001f);int X=x,Y=y;float u=x-X,v=y-Y;return mx(mx(a[3*(Y*w4+X)+e],a[3*(Y*w4+X+1)+e],u),mx(a[3*((Y+1)*w4+X)+e],a[3*((Y+1)*w4+X+1)+e],u),v);};
 #pragma omp parallel for schedule(dynamic,16)
 for(int j=0;j<H;j++)for(int i=0;i<W;i++){float x=(i+.5f)/4-.5f,y=(j+.5f)/4-.5f;float vx=(i+.5f)/W*2-1,vy=(j+.5f)/H*2-1;float vg=1-.26f*powf((vx*vx*.7f+vy*vy*.8f)*.72f,1.4f);float v[3];
  for(int e=0;e<3;e++){v[e]=R[3*(j*W+i)+e]+.20f*smp(b1,x,y,e)+.24f*smp(b2,x,y,e)+smp(gr,x,y,e);v[e]*=vg*k.expo;}
  float l=.25f*v[0]+.65f*v[1]+.1f*v[2];float g=(r3(i,j,seed*7+1)+r3(i,j,seed*7+2)-1)*.030f;
  for(int e=0;e<3;e++){float a=max(0.f,mx(l,v[e],sh==1?1.05f:.90f));a*=.82f;a=(a*(2.51f*a+.03f))/(a*(2.43f*a+.59f)+.14f);a=powf(cl(a),1/2.2f);a=mx(a,a*a*(3-2*a),.20f);a=(a+g*(1-a*.6f))*fade;out[3*(j*W+i)+e]=cl(a)*255+.5f;}}
}
