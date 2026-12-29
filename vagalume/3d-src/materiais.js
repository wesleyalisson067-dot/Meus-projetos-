// Chão, fachadas e céu. Fotos dão cor, relevo e brilho; as contas dão janelas, quartos, faixas e poças.
import {TEXG} from './grafico.js';
const RUIDO=`float hh(vec3 p){return fract(sin(dot(p,vec3(12.98,78.23,37.71)))*43758.5453);}
float gH(vec2 p){p=mod(p,997.);return fract(sin(dot(p,vec2(12.98,78.23)))*43758.5);}
float gN(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(gH(i),gH(i+vec2(1,0)),f.x),mix(gH(i+vec2(0,1)),gH(i+1.),f.x),f.y);}`;
export const CEU_F=`varying vec3 d;
 #include <common>
 uniform float uDetail;
 ${RUIDO}
 float fb(vec2 p){float s=0.,a=.5;for(int i=0;i<5;i++){s+=a*gN(p);p=p*2.07+vec2(3.1,1.7);a*=.5;}return s;}
 void main(){vec3 v=normalize(d);vec3 c=ceu(v);float a=dot(v,uSun);
 float ln=dot(v,normalize(vec3(-uSun.x,abs(uSun.y)+.25,-uSun.z)));
 vec3 g=floor(v*130.);float st=step(.9965,hh(g))*smoothstep(.6,.1,length(fract(v*130.)-.5));c+=st*uNight*step(.02,v.y)*.8;
 float nu=0.;if(v.y>.015){vec2 p=v.xz/(v.y+.22)*1.5+uTime*.006;float k=fb(p),k2=fb(p+uSun.xz*.16+vec2(.0,.03));nu=smoothstep(.47-uChuva*.3,.78-uChuva*.2,k)*smoothstep(.015,.2,v.y);float lz=clamp(.62+(k-k2)*4.2,0.,1.);
  vec3 cl=mix(uTop*.45+uLow*.32,uSolC*.26+uLow*.72+uTop*.12,lz)*(1.-uChuva*.35);cl+=uSolC*pow(max(a,0.),12.)*.35*(1.-nu);cl=mix(cl,vec3(.030,.034,.060)+uLow*.35,uNight);
  float ci=smoothstep(.52,.8,fb(p*vec2(.35,1.3)+9.))*.35*smoothstep(.05,.4,v.y)*(1.-uNight);c=mix(c,uSolC*.2+uLow*.8,ci);c=mix(c,cl,nu*.94);}
 c+=uSolC*smoothstep(.99955,.99985,a)*9.*(1.-nu*.9)*(1.-uNight);
 c=mix(c,vec3(1.5,1.45,1.25),smoothstep(.9988,.9991,ln)*smoothstep(.4,.9,uNight)*(1.-nu*.8));c+=vec3(.10,.11,.16)*pow(max(ln,0.),60.)*uNight;
 gl_FragColor=vec4(c,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`;
const NORMAL=`
#if NIVEL>0
 normal=normalize((viewMatrix*vec4(gNo,0.)).xyz);
#endif
 roughnessFactor=gR;metalnessFactor=gM;gEsp=1.-smoothstep(.06,.34,gR);`;
/* ---------- chão ---------- */
export function chao(U){return q=>{Object.assign(q.uniforms,U);
 q.vertexShader=q.vertexShader.replace('#include <common>','#include <common>\nvarying vec2 vP;').replace('#include <project_vertex>','#include <project_vertex>\nvP=(modelMatrix*vec4(transformed,1.)).xz;');
 q.fragmentShader=q.fragmentShader.replace('#include <common>',`#include <common>
 varying vec2 vP;uniform float uDetail,uBio,uCid,uAb;uniform sampler2D uMapa;uniform vec4 uCalc;float gR=.9,gM=0.;vec3 gNo=vec3(0.,1.,0.);
 ${TEXG}${RUIDO}
 float tr(vec2 c){return floor(texture2D(uMapa,(c+32.5)/64.).r*255.+.5);}float dif(float t,float n){return (t==n||((t==2.||t==8.)&&(n==2.||n==8.)))?0.:1.;}
 vec3 rel(float l,vec2 p,float f){vec3 t=relevo(l,p);gR=t.z;return normalize(vec3(t.x*f,1.,-t.y*f));}
 float onda(vec2 p){return gN(p+uTime*.35)*.55+gN(p*2.3-uTime*vec2(.5,.38))*.3+gN(p*5.1+uTime*.8)*.15;}
 // água: ondas viram relevo, e o céu e os prédios aparecem no reflexo
 vec3 agua(vec2 p,float e,vec3 fundo){gR=.07;float w=fwidth(p.x)+fwidth(p.y),k=1./(1.+w*5.);
 #if NIVEL>0
  vec3 a=texture(uNM,vec3(p*.16+uTime*vec2(.021,.013),0.)).rgb,b=texture(uNM,vec3(mat2(.6,.8,-.8,.6)*p*.413-uTime*vec2(.031,.024),0.)).rgb,c=texture(uNM,vec3(mat2(.92,-.39,.39,.92)*p*.047+uTime*.006,0.)).rgb;vec2 n=(a.xy*.9+b.xy*1.2+c.xy*.35)*2.-2.45;gNo=normalize(vec3(n.x*e*.21*k,1.,-n.y*e*.21*k));float al=a.z*.6+b.z*.4;return fundo*(.8+.45*al)+vec3(.35,.42,.42)*smoothstep(.86,1.,al)*k*e*.12;
 #else
  float a=onda(p);return mix(fundo,mix(uLow,uTop,.4)*.6,.25+.4*a);
 #endif
 }`).replace('#include <color_fragment>',`
 vec2 a=abs(mod(vP+22.,44.)-22.);float d=max(a.x,a.y),lo=min(a.x,a.y);vec3 k;vec2 linha=floor((vP+22.)/44.+.0);
 float gn=gN(vP*.35)*.6+gN(vP*1.7)*.4,gf=gN(vP*9.),gw=fwidth(vP.x)+fwidth(vP.y),lt=1.-smoothstep(.15,.9,gw);
 bool eixoZ=a.x>a.y; // rua que segue z
 float av=step(.5,abs(sin(floor((eixoZ?vP.x:vP.y)/44.)*2.1+(eixoZ?0.:1.3)))-.32); // avenidas têm faixa dupla
 if(d<17.){k=foto(7.,vP*.3)*vec3(1.02,1.,.98);gNo=rel(7.,vP*.3,.9);k*=.80+.3*gn;
  if(d>16.55){k=foto(2.,vP*.35)*.82;gNo=rel(2.,vP*.35,.5);k*=mix(1.,.55,smoothstep(16.9,17.,d));}
  k*=1.-.35*smoothstep(.62,.85,gN(vP*.8+7.))*.6;k*=mix(.55,1.,smoothstep(12.2,15.,d));gOcl*=mix(.62,1.,smoothstep(12.,15.5,d));}
 else{k=foto(6.,vP*.19)*1.45;gNo=rel(6.,vP*.19,.8);gR=.86;k*=.78+.42*gn;
  float rm=smoothstep(.62,.0,abs(abs(d-22.)-1.9))*step(lo,17.);k*=1.-.16*rm;gR-=.13*rm; // marca dos pneus
  float ra=smoothstep(.016,.0,abs(gN(vP*.32+3.)-.5))*smoothstep(.45,.6,gN(vP*.07));k*=1.-.45*ra*lt; // remendos e rachaduras
  vec2 re=floor(vP/vec2(7.,9.)),rf=fract(vP/vec2(7.,9.));if(gH(re)>.86&&rf.x>.2&&rf.x<.7&&rf.y>.25&&rf.y<.8){k*=.72;gR=.78;}
  k*=mix(.62,1.,smoothstep(17.,17.9,d));gOcl*=mix(.75,1.,smoothstep(17.,18.2,d));
  vec2 bo=(fract(vP/vec2(44.)+vec2(.5))-.5)*44.;bo=abs(bo);{vec2 bc=vec2(eixoZ?20.4:9.5,eixoZ?9.5:20.4);float bd=length(bo-bc);if(bd<.42){k=vec3(.07)*(.7+.6*step(.5,fract((bo.x+bo.y)*3.)));gR=.5;gM=.6;}}
  float al=eixoZ?a.y:a.x,ce=22.-d,gasto=smoothstep(.22,.55,gN(vP*2.6)*.6+gf*.4),tinta=0.;vec3 ct=vec3(.62,.61,.57);
  if(lo<12.6){if(av>.5){tinta=step(abs(ce-.22),.07)+0.;if(ce<.30&&ce>.14){tinta=1.;ct=vec3(.62,.42,.06);}else tinta=0.;}else if(ce<.09){tinta=step(fract(al/5.),.5);ct=vec3(.62,.42,.06);}if(abs(ce-3.35)<.06&&av>.5){tinta=step(fract(al/3.),.45);ct=vec3(.6);}}
  if(lo>13.7&&lo<16.5&&d>17.35)tinta=step(fract(d*.95+.1),.52);if(lo>12.7&&lo<13.1&&d>17.3)tinta=1.;
  if(tinta>.5){k=mix(k,ct,gasto*.9);gR=.62;}}
 if(uAb>.5){vec2 ce=floor(vP/44.+.5),q=vP-ce*44.,sg=sign(q),aq=abs(q);float t=tr(ce),e=max(aq.x,aq.y),rua=e>17.?1.:0.,ag=0.,gr=0.,ar=0.;
  if(rua>.5&&(t==2.||t>5.5)){rua=0.;if(aq.x>17.)rua=max(rua,dif(t,tr(ce+vec2(sg.x,0.))));if(aq.y>17.)rua=max(rua,dif(t,tr(ce+vec2(0.,sg.y))));if(aq.x>17.&&aq.y>17.)rua=max(rua,dif(t,tr(ce+sg)));}
  if(rua<.5){vec3 pd=foto(7.,vP*.21)*vec3(1.12,1.06,.96)*(.86+.24*gn);
   if(t<.5)k=mix(k,k*uCalc.rgb*2.6,uCalc.a*step(e,16.55));
   else if(t==1.)ag=step(e,14.2);else if(t==2.)ag=1.;else if(t==8.){ag=step(15.,e);gr=1.;}else if(t==3.)gr=step(e,16.4);else if(t==4.)ar=step(e,16.8);else if(t==5.||t==7.){if(!(t==5.&&e>14.5)){k=pd;gNo=rel(7.,vP*.21,.8);gOcl=1.;}}else gr=1.;
   bool tri=(t==6.||(t==3.&&uCid<.5))&&(min(aq.x,aq.y)<1.5||(uCid<.5&&abs(length(q)-6.)<1.1))&&gr>.5;
   if(gr>.5&&!tri){k=foto(9.,vP*.42)*mix(vec3(.75,.85,.7),vec3(1.25,1.2,.9),gn);gNo=rel(9.,vP*.42,1.3);gR=.92;gM=0.;gOcl=1.;}
   if(tri){k=foto(15.,vP*.3)*1.5;gNo=rel(15.,vP*.3,1.);gR=.95;gOcl=1.;}
   if(ar>.5){k=vec3(.62,.50,.33)*(.86+.2*gn+.12*(gf-.5))*mix(1.,foto(15.,vP*.3).g/uMed[15].g,.35);gNo=rel(13.,vP*.35,.6);gR=.95;gOcl=1.;if(uCid<1.5&&e>12.4){float al=aq.x>aq.y?vP.y:vP.x,w=(e-12.4)/4.4;k=mix(vec3(.03),vec3(.62,.61,.57),smoothstep(-.12,.12,sin(w*9.4+sin(al*1.15)*1.7)));gR=.7;}}
   if(ag>.5){gOcl=1.;gM=0.;vec3 fu=t==1.?vec3(.035,.07,.065):vec3(.008,.055,.085);if(uCid>8.5&&uCid<9.5)fu=vec3(.17,.12,.05);else if(uCid>10.5)fu=vec3(.06,.075,.035);vec3 c=agua(vP*(t==1.?.5:.32),t==1.?.55:1.,fu);if(t==1.&&e>13.6)k=mix(c,vec3(.4,.38,.34),smoothstep(13.8,14.1,e));else k=c;}
  }}
 else if(uBio>.5&&uBio<1.5){if(d<17.){k*=vec3(.82,.72,.6);}else{gOcl=mix(.6,1.,smoothstep(17.,18.5,d));gM=0.;k=agua(vP*.42,1.,vec3(.012,.062,.075));float es=smoothstep(17.5+.6*gN(vP*.8+uTime*.4),17.,d);k=mix(k,vec3(.62,.68,.68),es);gR=mix(gR,.7,es);}}
 else if(uBio>1.5&&uBio<2.5){float nv=d<17.?.95:clamp(gn*1.5-.35+.7*smoothstep(.6,1.6,abs(abs(d-22.)-1.9)),0.,.95);vec3 no=gNo;float r0=gR;vec3 sn=foto(13.,vP*.16)*(.86+.14*gn);vec3 nn=rel(13.,vP*.16,1.4);k=mix(k,sn,nv);gNo=normalize(mix(no,nn,nv));gR=mix(r0*.6,.72,nv);}
 else if(uBio>2.5&&uBio<3.5){float cr=abs(gN(vP*.45)-.5);vec3 f=foto(15.,vP*.16)/uMed[15];k=vec3(.50,.25,.12)*(.75+.45*gn)*mix(vec3(1.),f,.8);gNo=rel(15.,vP*.16,1.6);gR=.95;k*=mix(.72,1.,smoothstep(.0,.035,cr));k=mix(k,vec3(.60,.36,.19)*mix(vec3(1.),f,.6),smoothstep(17.5,21.,d)*.6);gOcl=mix(.6,1.,smoothstep(12.,17.,d));}
 else if(uBio>3.5){k=foto(9.,vP*.3)*mix(vec3(.55,.7,.5),vec3(1.05,1.1,.7),gn);gNo=rel(9.,vP*.3,1.4);vec3 te=foto(15.,vP*.22)*1.25;float tq=smoothstep(19.+gn*1.5,20.5+gn*1.5,d);k=mix(k,te,tq);gR=.93;k*=mix(.5,1.,smoothstep(12.,17.,d));gOcl=mix(.55,1.,smoothstep(12.,17.,d));}
 // chuva: tudo escurece e brilha; nas poças o céu aparece inteiro
 {float molh=max(uChuva,0.),po=smoothstep(.52,.62,gN(vP*.11)*.7+gn*.3)*step(uBio,.5);if(molh>.01&&gR>.1){k*=1.-.38*molh;gR=mix(gR,mix(.42,.05,po),molh);gNo=normalize(mix(gNo,vec3((gN(vP*4.+uTime*3.)-.5)*.06,1.,(gN(vP*4.-uTime*3.)-.5)*.06),po*molh));}}
 diffuseColor.rgb*=k;`).replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>'+NORMAL+`
 if(uNight>.03&&uBio<2.5){vec2 lp=a-16.2;float lz=exp(-dot(lp,lp)/30.)+.17*exp(-pow(d-20.,2.)/60.);totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.,.60,.28)*uNight*1.5*lz;}`)}}
/* ---------- prédios ---------- */
export function fachada(U){return q=>{Object.assign(q.uniforms,U);
 q.vertexShader=q.vertexShader.replace('#include <common>','#include <common>\nattribute vec4 aB,aC;varying vec3 vL,vNn,vW;flat varying vec4 vB,vC;')
  .replace('#include <project_vertex>','#include <project_vertex>\nvec3 sc=vec3(instanceMatrix[0][0],instanceMatrix[1][1],instanceMatrix[2][2]);vec3 iC=vec3(instanceMatrix[3]);iC.xz-=floor(iC.xz/44.+.5)*44.;vL=position*sc+iC;vNn=normal;vB=aB;vC=aC;vW=(modelMatrix*instanceMatrix*vec4(position,1.)).xyz;');
 q.fragmentShader=q.fragmentShader.replace('#include <common>',`#include <common>
 varying vec3 vL,vNn,vW;flat varying vec4 vB,vC;uniform float uDetail,uBio,uCid,uMan;uniform vec4 uTel;uniform vec3 uAw;float gR=.85,gM=0.;vec3 gNo;
 ${TEXG}${RUIDO}
 float vN2(vec2 p){return gN(p);}
 vec3 giraN(vec3 N,vec3 Tu,vec3 Bu,float l,vec2 p,float f){
 #if NIVEL>0
  vec3 t=relevo(l,p);gR=t.z;return normalize(N+(Tu*t.x+Bu*t.y)*f);
 #else
  gR=.85;return N;
 #endif
 }
 // quarto de verdade atrás do vidro: o raio do olhar bate no teto, no chão ou nas paredes de um cômodo
 vec3 quarto(vec2 p,vec2 c,vec3 V,float q){float D=3.2+q*2.5;vec2 b=c*.5;float tx=((V.x>0.?b.x:-b.x)-p.x)/(abs(V.x)<1e-4?1e-4:V.x),ty=((V.y>0.?b.y:-b.y)-p.y)/(abs(V.y)<1e-4?1e-4:V.y),tz=D/max(V.z,1e-3),t=min(min(tx,ty),tz);vec3 h=vec3(p,0.)+V*t;
  vec3 pa=q<.33?vec3(.62,.54,.42):q<.6?vec3(.46,.52,.55):q<.8?vec3(.60,.42,.33):vec3(.66,.65,.60),r;
  if(t==tz){r=pa*.85;if(h.y<-b.y+1.1&&fract(q*17.)>.3)r=vec3(.22,.15,.10)*(.7+.6*step(.5,fract(h.x*.7+q*9.)));else if(abs(h.x-b.x*.3)<.5&&abs(h.y-.2)<.4)r=mix(vec3(.5,.2,.1),vec3(.1,.25,.4),fract(q*31.));}
  else if(t==ty)r=V.y>0.?vec3(.78)+vec3(1.2)*step(abs(h.x),.35)*step(abs(h.z-1.6),.5):vec3(.28,.19,.12);else r=pa*.6;
  return r*mix(1.,.4,clamp(h.z/D,0.,1.));}`)
 .replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
 vec3 No=normalize(vNn);gNo=No;float topo=smoothstep(.55,.75,No.y);bool ladoX=abs(No.x)>abs(No.z);vec3 Tu=ladoX?vec3(0.,0.,1.):vec3(1.,0.,0.),Bu=vec3(0.,1.,0.);
 float idn=floor(vB.w+.5)+floor(vC.y*97.);
 if(uBio>.5&&uBio<1.5){float u=ladoX?vL.z:vL.x,y=vL.y,pw=fwidth(u)+fwidth(y);
  if(topo<.5){float ro=floor(y/2.9),co=floor(u/6.4+hh(vec3(ro,floor(vB.w+.5),1.))),q=hh(vec3(ro,co,floor(vB.w+.5)));vec2 f=vec2(fract(u/6.4+hh(vec3(ro,floor(vB.w+.5),1.)))*6.4,fract(y/2.9)*2.9);
   vec3 cc=q<.22?vec3(.34,.075,.05):q<.42?vec3(.035,.13,.23):q<.6?vec3(.065,.19,.14):q<.76?vec3(.46,.25,.04):q<.9?vec3(.42,.42,.40):vec3(.19,.09,.055);
   vec2 p=vec2(u,y)*.36+q*7.;vec3 ft=foto(10.,p)/uMed[10];cc*=mix(vec3(1.),ft,.75);gNo=giraN(No,Tu,Bu,10.,p,1.3);gR=.5+.2*q;gM=.25;
   float ed=min(min(f.x,6.4-f.x),min(f.y,2.9-f.y));cc*=mix(.3,1.,smoothstep(.03,.12+pw,ed));cc*=.8+.3*vN2(vec2(u*.6,y*.35+q*20.));float fe=smoothstep(.56,.8,vN2(vec2(u*1.1,y*.5)+q*9.)*.7+vN2(vec2(u*5.,y*3.))*.3)*.85;cc=mix(cc,vec3(.16,.065,.03)*(.6+.8*ft.g),fe);gR=mix(gR,.95,fe);gM*=1.-fe;
   diffuseColor.rgb=cc;gOcl*=mix(.55,1.,smoothstep(0.,12.,y));}
  else{vec2 p=vL.xz*.36;diffuseColor.rgb=foto(10.,p)*.9;gNo=giraN(No,vec3(1.,0.,0.),vec3(0.,0.,-1.),10.,p,1.2);gR=.6;gM=.4;}}
 else if(uBio>2.5&&uBio<3.5){float fx=vN2(vL.xz*.25)*2.4,b=vL.y+fx,t=fract(b/5.2),l=hh(vec3(floor(b/5.2),3.,1.));vec3 c1=mix(vec3(.34,.12,.055),vec3(.55,.26,.12),l);c1=mix(c1,vec3(.62,.42,.25),smoothstep(.72,.8,t)*.7);c1*=mix(.68,1.,smoothstep(0.,.1,t));
  vec2 p=topo>.5?vL.xz*.12:vec2(ladoX?vL.z:vL.x,vL.y)*.12;vec3 ft=foto(topo>.5?15.:11.,p)/uMed[topo>.5?15:11];Tu=abs(No.y)>.7?vec3(1.,0.,0.):normalize(cross(vec3(0.,1.,0.),No));Bu=abs(No.y)>.7?vec3(0.,0.,-1.):cross(No,Tu);
  diffuseColor.rgb=mix(c1,vec3(.52,.29,.15),topo)*mix(vec3(1.),ft,.9);gNo=giraN(No,Tu,Bu,topo>.5?15.:11.,p,topo>.5?1.2:2.1);gR=.93;gOcl*=mix(.5,1.,smoothstep(0.,16.,vL.y));}
 else if(uBio>3.5){float a=atan(vL.z,vL.x)*13.,g=vN2(vec2(a*1.6,vL.y*.16));vec2 p=topo>.5?vL.xz*.25:vec2(a*.19,vL.y*.14);vec3 ft=foto(topo>.5?9.:12.,p);vec3 c1=ft*(.75+.6*g);float ms=smoothstep(.5,.72,vN2(vec2(a*.7,vL.y*.12)+5.)+.35*smoothstep(8.,0.,vL.y)+.3*smoothstep(vB.w-6.,vB.w,vL.y));
  Tu=abs(No.y)>.7?vec3(1.,0.,0.):normalize(cross(vec3(0.,1.,0.),No));Bu=abs(No.y)>.7?vec3(0.,0.,-1.):cross(No,Tu);gNo=giraN(No,Tu,Bu,topo>.5?9.:12.,p,topo>.5?1.3:2.3);gR=.94;
  c1=mix(c1,foto(9.,vec2(a,vL.y)*.22)*vec3(.8,.9,.7),ms*.85*(1.-topo));gOcl*=mix(.45,1.,smoothstep(0.,16.,vL.y));vec2 mc=vec2(a*.55,vL.y*.32),mi=floor(mc);float mm=step(.93,hh(vec3(mi,floor(vB.w+.5))))*smoothstep(.32,.24,length((fract(mc)-.5)*vec2(1.,1.4)))*(1.-topo);
  c1=mix(c1,vec3(.25,.6,.55),mm*.8);totalEmissiveRadiance+=vec3(.10,.75,.62)*mm*(.10+uNight*1.5);diffuseColor.rgb=c1;}
 else{float est=floor(vB.x+.5),mat=floor(vC.x+.5);vec3 tin=diffuseColor.rgb;if(uCid>.5)tin=mix(vec3(dot(tin,vec3(.3,.55,.15))),tin,1.12)*.66;
  if(abs(No.y)<.5){float u=ladoX?vL.z-vC.w:vL.x-vC.z,w=ladoX?vB.z:vB.y,y=vL.y,pw=fwidth(u)+fwidth(y);
   float es=mat<.5?.52:mat<1.5?.52:mat<4.5?.27:.24;vec2 p=vec2(u,y)*es+vC.y*3.;vec3 par=foto(mat,p)*mix(vec3(1.),tin/uMed[int(mat)],uCid>.5||uBio>1.5?.85:.72);gNo=giraN(No,Tu,Bu,mat,p,mat<1.5?1.1:.7);
   if(mat>1.5){vec2 pl=mat>4.5?vec2(1.7,.95):vec2(3.2,3.8),pf=abs(fract(vec2(u/pl.x+(mat>4.5?.5*mod(floor((y-5.6)/pl.y),2.):.5),(y-5.6)/pl.y))-.5)*pl;float ju=smoothstep(.5*pl.x-.035,.5*pl.x-.01,pf.x)+smoothstep(.5*pl.y-.035,.5*pl.y-.01,pf.y);par*=1.-.45*min(ju,1.)*(1.-smoothstep(.03,.25,pw));par*=.93+.14*hh(vec3(floor(u/pl.x),floor(y/pl.y),idn));}
   // escorrido de chuva e fuligem
   par*=1.-.30*smoothstep(.45,.85,gN(vec2(u*1.9+vC.y*50.,y*.10)))*smoothstep(vB.w-26.,vB.w,y)-.18*smoothstep(.5,.8,gN(vec2(u*.35,y*.22)+vC.y*20.));
   float zi=uMan*step(vB.w-5.3,y);par=mix(par,vec3(.085,.10,.125)*(.8+.4*step(.5,fract(u*.9))),zi);if(uMan>.5&&y>5.&&y<vB.w-5.3&&abs(fract((y-5.6)/3.8)-.02)<.045)par*=.72;
   gOcl*=mix(.66,1.,smoothstep(0.,24.,y));
   vec3 V=normalize(vW-cameraPosition),Vt=vec3(dot(V,Tu),V.y,max(-dot(V,No),.02));vec3 St=vec3(dot(uSun,Tu),uSun.y,dot(uSun,No));
   float cw=3.4,rec=.22,fh=3.8;vec2 hs=vec2(.80,1.12),of=vec2(0.);float vid=0.;
   if(est<.5){cw=3.2;hs=vec2(.70,1.05);}else if(est<1.5){cw=2.5;hs=vec2(.74,1.42);rec=.38;}else if(est<2.5){cw=1.65;hs=vec2(.77,1.40);rec=.05;vid=1.;}else if(est<3.5){cw=2.1;hs=vec2(1.0,.98);rec=.18;}else if(est<4.5){cw=4.4;hs=vec2(1.80,1.42);rec=.6;}
   bool loja=y<5.&&w>3.2,emj=y>5.6&&y<vB.w-1.6&&abs(u)<w-.8;
   if(loja){cw=4.6;hs=vec2(1.95,1.55);rec=.35;fh=5.;}
   float n=max(1.,floor((2.*w-1.6)/cw));cw=(2.*w-1.6)/n;if(est>2.5&&est<3.5&&!loja)hs.x=cw*.5-.03;
   if(loja||emj){vec2 g=vec2((u+w-.8)/cw,loja?(y+.35)/5.:(y-5.6)/fh),id=floor(g),f=(fract(g)-.5)*vec2(cw,fh);if(loja)f.y+=.15;if(abs(u)>w-.8)id.x=-5.;
    float re=est>5.5&&!loja?1.:0.,s1=id.x<-1.?9.:re>.5?length(max(abs(f)-vec2(.1,.35),0.))-.85:max(abs(f.x)-hs.x,abs(f.y)-hs.y),fw=pw*.7+.004,vao=1.-smoothstep(-fw,fw,s1),lt=1.-smoothstep(.5,1.9,pw);
    // moldura, verga e peitoril em pedra
    if(vid<.5){float mo=(1.-smoothstep(.13-fw,.13+fw,s1))*(1.-vao);vec3 pe=foto(2.,p*1.3)*vec3(1.05,1.,.92);if(est<.5||est>4.5)par=mix(par,pe*.85,mo*.85);float pt=step(abs(f.x),hs.x+.16)*step(-hs.y-.24,f.y)*step(f.y,-hs.y);par=mix(par,pe,pt*(est>2.5&&est<4.5?0.:1.));par*=1.-.5*step(abs(f.x),hs.x+.1)*smoothstep(-hs.y-.75,-hs.y-.24,f.y)*step(f.y,-hs.y-.24)*lt;
     if(est>.5&&est<1.5&&!loja){float pi=abs(f.x)-hs.x;if(pi>.02){par*=1.06;gNo=normalize(gNo+Tu*sign(f.x)*-.35*smoothstep(.16,.02,pi)*lt);}else if(abs(f.y)>hs.y)par*=.52+.2*step(.5,fract(f.x*1.8));}}
    else{par=mix(vec3(.10,.12,.13),tin*.35,.4);gR=.32;gM=.7;gNo=No;}
    if(vao>.003){vec2 pa2=f+Vt.xy/Vt.z*rec;float de=re>.5?-1.:max(abs(pa2.x)-hs.x,abs(pa2.y)-hs.y);
     // a parede tem espessura: de lado, vê-se o lado de dentro do vão
     vec3 vi;if(de>0.&&lt>.05){vec3 la=par*.55;if(pa2.y<-hs.y)la=par*.95;par=mix(par,la,vao);}
     else{float q=hh(vec3(id,idn+floor(No.x*2.+No.z*5.+.5))),cr=hh(vec3(id.yx,idn+3.)),ace=step(q,loja?.8:.42);
      vec2 mu=abs(pa2);float cx=loja?abs(abs(pa2.x)-hs.x*.33):vid>.5?9.:est>3.5&&est<4.5?abs(abs(pa2.x)-hs.x*.34):mu.x,ca=min(min(hs.x-mu.x,hs.y-mu.y),min(cx,vid>.5||loja?9.:abs(pa2.y-hs.y*.30))),cai=(1.-smoothstep(.055-fw,.055+fw,ca))*(vid>.5?0.:1.);
      vec3 dn;
      #if NIVEL>1
       vec2 cm=vec2(cw,loja?4.6:3.6);dn=quarto(pa2,cm,vec3(Vt.xy,Vt.z),q);
      #else
       dn=vec3(.34,.30,.25)*(.4+.6*hh(vec3(id,idn)));
      #endif
      vec3 co=mix(vec3(.55,.50,.42),vec3(.42,.44,.46),step(.5,fract(cr*7.)));float cf=0.;if(!loja&&re<.5){if(cr>.70)cf=step(abs(f.x)*-1.+hs.x*(1.2-(cr-.7)*2.2),0.)*1.;else if(cr<.34)cf=step(hs.y*(1.-cr*4.6),pa2.y);}
      dn=mix(dn,co*(.85+.15*sin(pa2.x*22.)),cf);dn=mix(vec3(.13,.12,.11),dn,lt);
      float dia=.16*(1.-uNight),noi=ace*uNight;vec3 lz=mix(vec3(1.,.62,.28),mix(vec3(1.,.80,.52),vec3(.72,.85,1.),step(.86,fract(q*13.))),fract(q*5.));
      vec3 em=dn*(dia*(uLow*.8+.35)+lz*noi*(loja?2.1:1.25)*(cf>.5?.75:1.));
      float so=1.;if(St.z>.02&&lt>.05){vec2 ps=pa2+St.xy/St.z*rec;so=step(max(abs(ps.x)-hs.x,abs(ps.y)-hs.y),0.);}
      vec3 vd=mix(vec3(.012,.016,.018),mix(vec3(.20,.27,.30),vec3(.30,.25,.19),step(.62,vC.y)),vid);
      par=mix(par,mix(vd,vec3(.13,.13,.13),cai),vao);gR=mix(gR,mix(vid>.5?.09:.07,.5,cai),vao);gM=mix(gM,vid*.92,vao*(1.-cai));
      vec3 onj=Tu*(hh(vec3(id,idn+1.))-.5)+Bu*(hh(vec3(id,idn+2.))-.5);gNo=normalize(mix(gNo,No+onj*(vid>.5?.035:.05),vao));
      gOcl*=mix(1.,mix(.65,1.,so),vao);totalEmissiveRadiance+=em*vao*(1.-cai)*(vid>.5?.45:1.);}
     par*=mix(1.,.85,vao*(1.-lt));}
    if(loja&&(y>4.15||y<.55)){par=y<.55?foto(2.,p)*.45:foto(3.,p)*(uCid>.5?uAw*2.6+.12:vec3(1.5));gR=.6;gM=0.;gNo=No;}}
   else if(y>vB.w-1.6&&vid<.5){float cn=smoothstep(vB.w-1.6,vB.w-1.5,y);par=mix(par,foto(mat>4.5?5.:2.,p)*.85,cn*.8);par*=1.-.4*smoothstep(.12,.0,abs(y-vB.w+1.45));}
   diffuseColor.rgb=par;
   if(uBio>1.5){float n=vN2(vec2(u*.7,vB.w));float nv=max(smoothstep(vB.w-1.2-n*2.,vB.w-1.-n*2.,y),max(smoothstep(1.1*n+.3,.8*n,y),step(3.9,y)*step(y,5.)*.72));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.78,.84,.93),nv);gR=mix(gR,.75,nv);gM*=1.-nv;}}
  else{vec2 p=vL.xz*.33;float l=uBio>1.5?13.:8.;vec3 c=foto(l,p);if(uBio<1.5){c=uCid>.5?mix(c*1.2,uTel.rgb*c/uMed[8],uTel.a):c*mix(vec3(.88),vec3(1.12,1.02,.92),step(.6,vC.y));c*=1.-.35*smoothstep(.5,.75,gN(vL.xz*.25+vC.y*30.));}diffuseColor.rgb=c;gNo=giraN(No,vec3(1.,0.,0.),vec3(0.,0.,-1.),l,p,1.);}}
 {float m=uChuva*(uBio<1.5?1.:0.);diffuseColor.rgb*=1.-.22*m;gR=mix(gR,gR*.55,m);}
 if(uNight>.03&&uBio<2.5&&vL.y<16.){vec3 lp=vec3(16.2,4.9,16.2)-vec3(abs(vL.x),vL.y,abs(vL.z));vec3 na=vec3(No.x*sign(vL.x),No.y,No.z*sign(vL.z));float l2=dot(lp,lp);totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.,.60,.28)*uNight*3.2*(max(dot(na,lp)/sqrt(l2),0.)*.8+.2)*exp(-l2/46.);}
 `+NORMAL)}}
