import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import * as Core from './core.js';
import * as Modos from './modos.js';
import * as Vida from './vida.js';
const {CELL,HALF,rnd}=Core,$=id=>document.getElementById(id),V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),mix=(a,b,t)=>a+(b-a)*t,coarse=matchMedia('(pointer:coarse)').matches;
const s=Core.create(),inp={mx:0,mz:0,fx:0,fz:-1,run:7,hold:false,jump:false};
let playing=false,started=false,time=.29,clock=0,acc=0,last=0,yaw=.7,pitch=-.12,lookIdle=9;
const prev=V(s.x,s.y,s.z),pos=prev.clone();

/* ---------- opções ---------- */
const opt={cam:'tras',vis:'simples',ctl:'joystick',calm:'nao',sens:1};
try{const o=JSON.parse(localStorage.getItem('vagalume3d')||'{}');for(const k in opt)if(typeof o[k]===typeof opt[k])opt[k]=o[k]}catch(e){}
const save=()=>{try{localStorage.setItem('vagalume3d',JSON.stringify(opt))}catch(e){}};
const OPTS=[['cam','Câmera',[['tras','Atrás do herói'],['olhos','Primeira pessoa']]],['vis','Visual',[['simples','Simples'],['detalhado','Detalhado']]],
 ...(coarse?[['ctl','Controle',[['joystick','Joystick'],['auto','Quase automático']]]]:[]),['calm','Movimento',[['nao','Normal'],['sim','Reduzido']]]];
for(const[k,name,vals]of OPTS){const r=document.createElement('div');r.className='row';r.innerHTML=`<span>${name}</span><div class="seg" role="group" aria-label="${name}"></div>`;
  for(const[v,t]of vals){const b=document.createElement('button');b.textContent=t;b.dataset.k=k;b.dataset.v=v;b.onclick=()=>{opt[k]=v;save();apply()};r.lastChild.append(b)}$('opts').append(r)}
$('sens').value=opt.sens;$('sens').oninput=e=>{opt.sens=+e.target.value;save()};

/* ---------- cena ---------- */
const renderer=new T.WebGLRenderer({canvas:$('c'),antialias:true,powerPreference:'high-performance'});renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap;
const scene=new T.Scene(),camera=new T.PerspectiveCamera(65,1,.08,700);scene.add(camera);scene.fog=new T.Fog(0xffffff,110,330);
const hemi=new T.HemisphereLight(0xffffff,0x8a7a6a,1.5),sun=new T.DirectionalLight(0xfff0d0,2);scene.add(hemi,sun,sun.target);
sun.shadow.mapSize.set(2048,2048);Object.assign(sun.shadow.camera,{left:-75,right:75,top:75,bottom:-75,near:10,far:330});sun.shadow.bias=-.0006;sun.shadow.normalBias=.12;
const U={uNight:{value:0},uDetail:{value:0},uTop:{value:new T.Color()},uLow:{value:new T.Color()},uSun:{value:V(0,1,0)},uTime:{value:0}};
const sky=new T.Mesh(new T.SphereGeometry(500,32,20),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,fog:false,uniforms:U,
 vertexShader:'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:`varying vec3 d;uniform vec3 uTop,uLow,uSun;uniform float uNight,uTime,uDetail;
 float h(vec3 p){return fract(sin(dot(p,vec3(12.9,78.2,37.7)))*43758.5);}
 float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i.xyy),h((i+vec2(1,0)).xyy),f.x),mix(h((i+vec2(0,1)).xyy),h((i+1.).xyy),f.x),f.y);}
 void main(){vec3 v=normalize(d);vec3 c=mix(uLow,uTop,pow(clamp(v.y,0.,1.),.55));
 float a=dot(v,uSun);c=mix(c,vec3(1.,.87,.5),smoothstep(.9975,.9983,a));c+=vec3(1.,.6,.3)*pow(max(a,0.),24.)*.25*(1.-uNight);
 float m=dot(v,normalize(vec3(-uSun.x,abs(uSun.y)+.25,-uSun.z)));c=mix(c,vec3(.9,.88,.75),smoothstep(.9986,.999,m)*uNight);
 vec3 g=floor(v*130.);float st=step(.9965,h(g))*smoothstep(.6,.1,length(fract(v*130.)-.5));c+=st*uNight*step(.02,v.y);
 if(v.y>.04){vec2 p=v.xz/(v.y+.15)*2.2+uTime*.012;float k=n2(p)*.6+n2(p*2.3)*.3+uDetail*n2(p*5.)*.12;c=mix(c,mix(vec3(1.),vec3(.16,.17,.32),uNight),smoothstep(.52,.72,k)*.6*smoothstep(.04,.25,v.y));}
 gl_FragColor=vec4(c,1.);
 #include <colorspace_fragment>
 }`}));sky.renderOrder=-1;sky.frustumCulled=false;scene.add(sky);

const lambert=(o={})=>new T.MeshLambertMaterial(o);
const groundMat=lambert({color:0xffffff});
groundMat.onBeforeCompile=q=>{Object.assign(q.uniforms,U);
 q.vertexShader=q.vertexShader.replace('#include <common>','#include <common>\nvarying vec2 vP;').replace('#include <project_vertex>','#include <project_vertex>\nvP=(modelMatrix*vec4(transformed,1.)).xz;');
 q.fragmentShader=q.fragmentShader.replace('#include <common>','#include <common>\nvarying vec2 vP;uniform float uDetail;\nfloat gH(vec2 p){p=mod(p,997.);return fract(sin(dot(p,vec2(12.98,78.23)))*43758.5);}float gN(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(gH(i),gH(i+vec2(1,0)),f.x),mix(gH(i+vec2(0,1)),gH(i+1.),f.x),f.y);}').replace('#include <color_fragment>',`
 vec2 a=abs(mod(vP+22.,44.)-22.);float d=max(a.x,a.y),lo=min(a.x,a.y);vec3 k=vec3(.075,.085,.15);
 float gn=gN(vP*.35)*.6+gN(vP*1.7)*.4,gf=gN(vP*9.),gw=fwidth(vP.x)+fwidth(vP.y);
 if(d<17.){k=vec3(.44,.40,.34);if(d>16.7)k*=1.3;else{vec2 g=abs(fract(vP/2.)-.5);k*=1.-.22*smoothstep(.47-gw*.3,.49,max(g.x,g.y))*(1.-smoothstep(.1,.6,gw));}k*=.86+.24*gn;k*=mix(.62,1.,smoothstep(12.5,15.5,d));}
 else{k*=.8+.4*gn+.3*(gf-.5)*(1.-smoothstep(.05,.4,gw));k*=1.-.22*smoothstep(.55,.0,abs(abs(d-22.)-1.9))*step(lo,17.);k*=mix(.7,1.,smoothstep(17.,17.7,d));float al=a.x>a.y?a.y:a.x;if(lo<13.&&d>21.86&&fract(al/5.)<.5)k=vec3(.75,.6,.32);
 if(lo>13.8&&lo<16.4&&d>17.5&&fract(d*.9)<.5)k=vec3(.68,.64,.55);}
 diffuseColor.rgb*=k;`)};
const ground=new T.Mesh(new T.PlaneGeometry(1000,1000),groundMat);ground.rotation.x=-Math.PI/2;ground.receiveShadow=true;ground.frustumCulled=false;scene.add(ground);

const buildMat=lambert();
buildMat.onBeforeCompile=q=>{Object.assign(q.uniforms,U);
 q.vertexShader=q.vertexShader.replace('#include <common>','#include <common>\nattribute vec4 aB;varying vec3 vL,vNn,vW;varying vec4 vB;')
  .replace('#include <project_vertex>','#include <project_vertex>\nvec3 sc=vec3(instanceMatrix[0][0],instanceMatrix[1][1],instanceMatrix[2][2]);vL=vec3(position.x*sc.x,(position.y+.5)*sc.y,position.z*sc.z);vNn=normal;vB=aB;vW=(modelMatrix*instanceMatrix*vec4(position,1.)).xyz;');
 q.fragmentShader=q.fragmentShader.replace('#include <common>',`#include <common>
 varying vec3 vL,vNn,vW;varying vec4 vB;uniform float uNight,uDetail;uniform vec3 uTop,uLow,uSun;
 float hh(vec3 p){return fract(sin(dot(p,vec3(12.98,78.23,37.71)))*43758.5453);}`)
 .replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
 if(abs(vNn.y)<.5){float u=abs(vNn.x)>.5?vL.z:vL.x,w=abs(vNn.x)>.5?vB.z:vB.y,y=vL.y;
  float pw=fwidth(u)+fwidth(y);
  if(vB.x<.5){float r0=floor(y/.32);vec2 t=vec2(fract(u/.9+mod(r0,2.)*.5),fract(y/.32));float jt=max(1.-smoothstep(.03,.07,t.x),1.-smoothstep(.06,.16,t.y));diffuseColor.rgb*=mix(.9,mix(.88+.22*hh(vec3(floor(u/.9+mod(r0,2.)*.5),r0,1.)),.68,jt),1.-smoothstep(.06,.28,pw));}
  else if(vB.x<1.5){vec2 t=abs(fract(vec2(u/3.5+.5,(y-5.6)/3.8))-.5);diffuseColor.rgb*=1.-.3*smoothstep(.485,.497,max(t.x,t.y))*(1.-smoothstep(.1,.7,pw));}
  float ms=hh(vec3(floor(u*1.3),floor(vB.w+.5),2.));diffuseColor.rgb*=1.-.16*ms*smoothstep(vB.w-9.,vB.w,y);
  diffuseColor.rgb*=mix(.62,1.,smoothstep(0.,14.,y))*mix(1.,.72,smoothstep(vB.w-1.3,vB.w,y));
  if(y<5.){float st=step(.5,fract(u/2.4));vec3 aw=vB.x<.5?vec3(.6,.09,.11):vB.x<1.5?vec3(.75,.36,.04):vec3(.05,.3,.22);
   if(y>3.9)diffuseColor.rgb=mix(aw,vec3(1.,.9,.7),st);
   else if(abs(u)<w-1.5&&fract((u+50.)/5.)>.08&&y>.5){diffuseColor.rgb=vec3(.12,.25,.3);totalEmissiveRadiance+=vec3(1.,.62,.25)*uNight*.8;}
   else diffuseColor.rgb*=.45;}
  else if(y<vB.w-1.6&&abs(u)<w-1.){float n=floor((2.*w-2.)/3.5),cw=(2.*w-2.)/n;vec2 g=vec2((u+w-1.)/cw,(y-5.6)/3.8),id=floor(g),f=(fract(g)-.5)*vec2(cw,3.8);
   vec2 r=abs(f)-vec2(.85,1.15);float dd=vB.x>1.5?length(max(abs(f)-vec2(.1,.35),0.))-.8:max(r.x,r.y);
   float fw=fwidth(u)+fwidth(y),fr=1.-smoothstep(.2-fw,.2+fw,dd),gl=1.-smoothstep(-fw,fw,dd);
   diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.82,.74,.58),fr*.75);
   vec3 gc=vec3(.035,.055,.12)*(.7+.9*hh(vec3(id,floor(vB.w+.5))));float cr=hh(vec3(id.yx,floor(vB.w+.5)+3.));if(cr>.62)gc=mix(gc,vec3(.42,.36,.28),step(.85-(cr-.62)*3.,abs(f.x))*.7);if(cr<.2)gc=mix(gc,vec3(.45,.42,.36),step(.2,f.y)*.7);gc=mix(gc,mix(uLow,uTop,.4),.16);gc*=mix(.45,1.,smoothstep(1.15,.75,f.y));float bar=smoothstep(.05,.05+fw,abs(f.x));
   if(uDetail>.5){vec3 vd=normalize(vW-cameraPosition),rf=reflect(vd,vNn);gc=mix(gc,mix(uLow,uTop,clamp(rf.y*1.6+.15,0.,1.)),.55);totalEmissiveRadiance+=vec3(1.,.75,.4)*pow(max(dot(rf,uSun),0.),60.)*gl*(1.-uNight);}
   diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.7,.62,.5),gc,bar),gl);
   float q=hh(vec3(id,floor(vB.w+.5)*7.+floor(vNn.x*2.+vNn.z*5.+.5)));
   if(q<.45)totalEmissiveRadiance+=mix(vec3(1.,.55,.16),vec3(1.,.8,.45),q*2.2)*gl*bar*uNight*.95;}
  else if(uDetail>.5&&y>vB.w-1.)diffuseColor.rgb*=.8;
 }else diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.3,.29,.31),.72);`)};

/* ---------- peças repetidas ---------- */
const dummy=new T.Object3D(),col=new T.Color();
class Pool{constructor(geo,cap,mat=lambert(),shadow=true){this.m=new T.InstancedMesh(geo,mat,cap);this.m.frustumCulled=false;this.m.castShadow=this.m.receiveShadow=shadow;this.m.setColorAt(0,col);this.cap=cap;this.n=0;scene.add(this.m)}
 begin(){this.n=0}
 add(x,y,z,sx,sy,sz,c,rx=0,ry=0,rz=0){if(this.n>=this.cap)return-1;dummy.position.set(x,y,z);dummy.scale.set(sx,sy,sz);dummy.rotation.set(rx,ry,rz);dummy.updateMatrix();this.m.setMatrixAt(this.n,dummy.matrix);this.m.setColorAt(this.n,col.set(c));return this.n++}
 end(){this.m.count=this.n;this.m.instanceMatrix.needsUpdate=this.m.instanceColor.needsUpdate=true}}
const RINGS=7,bGeo=new T.BoxGeometry(1,1,1),aB=new T.InstancedBufferAttribute(new Float32Array(4*300),4);bGeo.setAttribute('aB',aB);
const P={b:new Pool(bGeo,300,buildMat),box:new Pool(new T.BoxGeometry(1,1,1),5000),cyl:new Pool(new T.CylinderGeometry(.5,.5,1,8),2500),cone:new Pool(new T.ConeGeometry(.5,1,10),400),ball:new Pool(new T.IcosahedronGeometry(.5,1),2500),lamp:new Pool(new T.IcosahedronGeometry(.5,1),900,new T.MeshBasicMaterial(),false)};
const glowC=document.createElement('canvas');glowC.width=glowC.height=64;{const g=glowC.getContext('2d'),r=g.createRadialGradient(32,32,0,32,32,32);r.addColorStop(0,'rgba(255,215,120,.9)');r.addColorStop(.3,'rgba(255,190,90,.3)');r.addColorStop(1,'rgba(255,170,70,0)');g.fillStyle=r;g.fillRect(0,0,64,64)}
const glowTex=new T.CanvasTexture(glowC);glowTex.colorSpace=T.SRGBColorSpace;
const glowMat=(size,o)=>new T.PointsMaterial({map:glowTex,size,transparent:true,opacity:o,depthWrite:false,blending:T.AdditiveBlending,fog:false});
class Glows{constructor(cap,size){this.g=new T.BufferGeometry();this.a=new T.BufferAttribute(new Float32Array(cap*3),3);this.g.setAttribute('position',this.a);this.m=new T.Points(this.g,glowMat(size,1));this.m.frustumCulled=false;this.n=0;this.cap=cap;scene.add(this.m)}
 add(x,y,z){if(this.n<this.cap)this.a.setXYZ(this.n++,x,y,z)}end(){this.g.setDrawRange(0,this.n);this.a.needsUpdate=true}}
const lampGlow=new Glows(1200,9),litGlow=new Glows(300,16);
/* ---------- carros e pessoas ---------- */
const pinta=(g,c)=>{g=g.index?g.toNonIndexed():g;g.deleteAttribute('uv');const k=new T.Color(c),n=g.attributes.position.count,a=new Float32Array(n*3);for(let i=0;i<n;i++)k.toArray(a,i*3);g.setAttribute('color',new T.BufferAttribute(a,3));return g};
const caixa=(w,h,l,x,y,z,c,topo=1)=>{const g=new T.BoxGeometry(w,h,l,1,1,1),p=g.attributes.position;if(topo!==1)for(let i=0;i<p.count;i++)if(p.getY(i)>0){p.setX(i,p.getX(i)*(topo*.5+.5));p.setZ(i,p.getZ(i)*topo)}g.translate(x,y,z);g.computeVertexNormals();return pinta(g,c)};
function carroGeo(van){const L=van?4.7:4.3,r=[];r.push(caixa(1.8,.5,L,0,.58,0,'#ffffff',.97),caixa(1.74,.22,L*.97,0,.92,0,'#ffffff',.93));
  if(van){r.push(caixa(1.7,.85,3.6,0,1.42,.45,'#ffffff',.93),caixa(1.72,.42,3.2,0,1.5,.35,'#161c2c',.95))}
  else r.push(caixa(1.6,.56,2.35,0,1.28,.2,'#161c2c',.72),caixa(1.36,.06,1.6,0,1.58,.2,'#ffffff'));
  r.push(caixa(1.84,.16,L+.08,0,.42,0,'#262a33'));for(const x of[-.62,.62])r.push(caixa(.38,.17,.08,x,.76,-L/2-.01,'#fff6d8'),caixa(.38,.17,.08,x,.76,L/2+.01,'#c4241c'));
  for(const x of[-.82,.82])for(const z of[-1.35,1.35]){r.push(pinta(new T.CylinderGeometry(.34,.34,.24,10).rotateZ(Math.PI/2).translate(x,.34,z),'#15171d'),pinta(new T.CylinderGeometry(.17,.17,.26,8).rotateZ(Math.PI/2).translate(x,.34,z),'#9aa1ab'))}
  return mergeGeometries(r)}
const vc=()=>lambert({vertexColors:true}),geoCarro=[carroGeo(false),carroGeo(true)];
const parados=geoCarro.map(g=>new Pool(g,120,vc())),andando=geoCarro.map(g=>new Pool(g,90,vc()));P.p0=parados[0];P.p1=parados[1];
const tronco=new Pool(mergeGeometries([caixa(.44,.56,.25,0,1.16,0,'#ffffff',1),caixa(.36,.16,.23,0,.86,0,'#8a8a90')]),120,vc());
const cabeca=new Pool(mergeGeometries([pinta(new T.IcosahedronGeometry(.15,1).translate(0,1.62,0),'#ffffff'),pinta(new T.CylinderGeometry(.055,.06,.12,6).translate(0,1.46,0),'#ffffff')]),120,vc());
const cabelo=new Pool(new T.SphereGeometry(.165,8,5,0,Math.PI*2,0,1.75),120),membro=new Pool(new T.CylinderGeometry(.062,.05,1,6).translate(0,-.5,0),480);
const sombraC=document.createElement('canvas');sombraC.width=sombraC.height=64;{const g=sombraC.getContext('2d'),r=g.createRadialGradient(32,32,4,32,32,32);r.addColorStop(0,'rgba(0,0,0,.62)');r.addColorStop(.55,'rgba(0,0,0,.34)');r.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=r;g.fillRect(0,0,64,64)}
const sombraM=()=>new T.MeshBasicMaterial({map:new T.CanvasTexture(sombraC),transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2}),plano=new T.PlaneGeometry(1,1).rotateX(-Math.PI/2);
const sombras=new Pool(plano,900,sombraM(),false),sombrasV=new Pool(plano,320,sombraM(),false);
const farol=new Glows(200,3.2),lanternaT=new Glows(200,1.6);lanternaT.m.material.color.set('#ff3a2a');
const TINTA=['#e9e7e1','#23262d','#8d949c','#a3262b','#264f86','#c9ccd0','#3e5a4a','#d9a62e','#5a3a34'],PELE=['#8d5a3c','#c98f68','#e8b892','#5f3b28','#b5794f'],ROUPA=['#3d5a80','#b84a4a','#e0d8c6','#4f7a5b','#2c2f3a','#d08a3c','#7a5b8c','#8fb0c0'],CALCA=['#2a3045','#4a4038','#6b7280','#1f2229'],PELO=['#1c1512','#3a2418','#6b4a2c','#8c8c8c'];
let vidaT=0;const de=(a,h)=>a[Math.min(a.length-1,Math.floor(h*a.length))];
function desenhaVida(){
  const det=opt.vis==='detalhado',Rc=(det?135:105)*(nivel>1?.7:1),Rp=(det?62:46)*(nivel>1?.7:1),n=U.uNight.value;
  for(const p of[...andando,tronco,cabeca,cabelo,membro,sombrasV])p.begin();farol.n=lanternaT.n=0;
  for(const c of Vida.carros(pos.x,pos.z,vidaT,Rc)){const yw=Math.atan2(-c.dx,-c.dz);andando[c.tipo].add(c.x,Math.sin(vidaT*9+c.h*50)*.012,c.z,1,1,1,de(TINTA,c.h),0,yw);sombrasV.add(c.x,.05,c.z,2.7,1,5.6,'#ffffff',0,yw);
    if(n>.03)for(const e of[-.62,.62]){farol.add(c.x+c.dx*2.3+c.dz*e,.78,c.z+c.dz*2.3-c.dx*e);lanternaT.add(c.x-c.dx*2.35+c.dz*e,.78,c.z-c.dz*2.35-c.dx*e)}}
  if(pos.y<75)for(const p of Vida.pessoas(pos.x,pos.z,vidaT,Rp,det?6:4)){const yw=Math.atan2(-p.dx,-p.dz),k=p.alt,sw=Math.sin(p.passo)*.5,b=Math.abs(Math.cos(p.passo))*.03,rx=-p.dz,rz=p.dx,ola=Math.hypot(p.x-pos.x,p.z-pos.z)<13&&p.h(8)<.6,ro=de(ROUPA,p.h(4)),ca=de(CALCA,p.h(5)),pe=de(PELE,p.h(6));
    tronco.add(p.x,b,p.z,k,k,k,ro,0,yw);cabeca.add(p.x,b,p.z,k,k,k,pe,0,yw);cabelo.add(p.x-p.dx*.02,b+1.645*k,p.z-p.dz*.02,k,k*(1+p.h(7)*.25),k,de(PELO,p.h(9)),0,yw);
    for(const e of[1,-1]){membro.add(p.x+rx*.11*e*k,b+.86*k,p.z+rz*.11*e*k,1.25*k,.84*k,1.25*k,ca,sw*e,yw);
      if(ola&&e>0)membro.add(p.x+rx*.26*k,b+1.4*k,p.z+rz*.26*k,k,.58*k,k,ro,0,yw,Math.PI-.45+Math.sin(vidaT*9)*.3);else membro.add(p.x+rx*.26*e*k,b+1.4*k,p.z+rz*.26*e*k,k,.58*k,k,ro,-sw*e*.8,yw)}
    sombrasV.add(p.x,.05,p.z,1,1,1,'#ffffff')}
  if(opt.cam!=='olhos'){const b=Core.building(Math.round(pos.x/CELL),Math.round(pos.z/CELL)),em=Math.abs(pos.x-b.cx)<b.hx&&Math.abs(pos.z-b.cz)<b.hz,y=em?b.h:0,a=pos.y-HALF-y;if(a>-.3&&a<25){const z=1.3+a*.06;sombrasV.add(pos.x,y+.07,pos.z,z,1,z,'#ffffff')}}
  for(const p of[...andando,tronco,cabeca,cabelo,membro,sombrasV])p.end();farol.end();lanternaT.end();farol.m.visible=lanternaT.m.visible=n>.03;farol.m.material.opacity=n;lanternaT.m.material.opacity=n}
const PAL=[['#d9785f','#e0a15e','#c9626b','#c9a184'],['#5d7f99','#7a8fa3','#4f6f86','#8c9aa0'],['#7fae8b','#d8c79a','#a3b77c','#6f9f9a']],CLOTH=['#fff3d8','#7fb7c9','#e5a13c','#c9626b'];
function rebuild(ci,cj){
  sombras.begin();const det=opt.vis==='detalhado',{b,box,cyl,cone,ball,lamp}=P;for(const k in P)P[k].begin();lampGlow.n=litGlow.n=0;
  for(let i=ci-RINGS;i<=ci+RINGS;i++)for(let j=cj-RINGS;j<=cj+RINGS;j++){
    const q=Core.building(i,j),{cx,cz,hx,hz,h,d}=q,far=Math.max(Math.abs(i-ci),Math.abs(j-cj)),R=k=>rnd(i,j,k),dark='#33405f';
    const n=b.add(cx,h/2,cz,hx*2,h,hz*2,PAL[d][Math.floor(R(20)*4)]);aB.setXYZW(n,d,hx,hz,h);
    for(const e of[-1,1]){box.add(cx+e*hx,h+.25,cz,.7,1,hz*2+.7,'#fff3d8');box.add(cx,h+.25,cz+e*hz,hx*2+.7,1,.7,'#fff3d8')}
    if(q.mast){const m=q.mast;cyl.add(m.x,h+7,m.z,.32,14,.32,dark);cyl.add(m.x,h+11.5,m.z,.18,2.6,.18,dark,0,0,Math.PI/2);lamp.add(m.x,h+14,m.z,.8,.8,.8,'#ffd34d');lampGlow.add(m.x,h+14,m.z)}
    if(q.crane){const k=q.crane,ry=k.dx?0:Math.PI/2,Y='#e9a227';for(const a of[-.8,.8])for(const e of[-.8,.8])box.add(cx+a,h+8.5,cz+e,.25,17,.25,Y);
      for(let y=1;y<17;y+=2.6)box.add(cx,h+y,cz,1.8,.2,1.8,Y);box.add(cx+k.dx*7.5,h+17,cz+k.dz*7.5,31,.7,.9,Y,0,ry);box.add(cx-k.dx*7,h+16,cz-k.dz*7,3,2.4,2.2,'#4a5672',0,ry);
      box.add(cx,h+19,cz,.4,4,.4,Y);cyl.add(cx+k.dx*22,h+16,cz+k.dz*22,.1,2,.1,dark);lamp.add(cx+k.dx*22,h+15,cz+k.dz*22,.9,.9,.9,'#ffd34d');lampGlow.add(cx+k.dx*22,h+15,cz+k.dz*22)}
    if(q.tank){const t=q.tank;for(const a of[-1,1])for(const e of[-1,1])cyl.add(t.x+a,h+1.5,t.z+e,.25,3,.25,'#5b4a52');cyl.add(t.x,h+4.8,t.z,4,3.8,4,d===1?'#c96f4a':'#8a6f63');cone.add(t.x,h+7.5,t.z,4.6,1.8,4.6,'#4a5672')}
    if(q.lantern){const l=q.lantern,on=s.lit.has(q.k);cyl.add(l.x,h+.8,l.z,.18,1.7,.18,dark);lamp.add(l.x,l.y,l.z,.9,1.15,.9,on?'#ffe9a0':'#7d86a5');box.add(l.x,l.y+.65,l.z,1.1,.15,1.1,dark);if(on)litGlow.add(l.x,l.y,l.z)}
    if(far<=5)for(const w of q.strands){const len=w.q-w.p,x=w.ax==='x',mid=(w.p+w.q)/2,y=w.a.y;
      cyl.add(x?mid:cx,y+.5,x?cz:mid,.09,len,.09,dark,x?0:Math.PI/2,0,x?Math.PI/2:0);lamp.add(w.a.x,y,w.a.z,1,1,1,'#ffd98a');cone.add(w.a.x,y+.55,w.a.z,1.7,.8,1.7,dark);lampGlow.add(w.a.x,y,w.a.z);
      if(d===0&&far<=3&&y<30)for(let e=0;e<6;e++){const t=w.p+len*(.1+e*.16);if(Math.abs(t-mid)>1.6)box.add(x?t:cx,y-.25,x?cz:t,x?.95:.06,1.4,x?.06:.95,CLOTH[Math.floor(R(40+e)*4)])}}
    if(d===2&&far<=4)for(let e=0;e<9;e++){const a=R(50+e)*2-1,k=R(60+e)*2-1,z=1.6+R(70+e)*1.8;cyl.add(cx+a*(hx-3),h+.8,cz+k*(hz-3),.3,1.8,.3,'#7a5238');ball.add(cx+a*(hx-3),h+2+z*.3,cz+k*(hz-3),z*1.3,z*1.3,z*1.3,e%2?'#4f9463':'#6bb06e')}
    if(far<=3)for(let e=0;e<4;e++){const sx=e&1?1:-1,sz=e&2?1:-1,x=cx+sx*16.2,z=cz+sz*16.2;cyl.add(x,2.4,z,.18,4.8,.18,dark);lamp.add(x,4.9,z,.55,.55,.55,'#ffe0a0');lampGlow.add(x,4.9,z)}
    if(far<=(det?3:2)){
      for(let e=0;e<6;e++){const sx=e%2?1:-1,t=(Math.floor(e/2)-1)*9+2;if(R(80+e)<(det?.7:.45)){const x=e<3?cx+t:cx+sx*15.6,z=e<3?cz+sx*15.6:cz+t;cyl.add(x,1.3,z,.35,2.6,.35,'#6b4a35');sombras.add(x,.045,z,3.4,1,3.4,'#ffffff');const v=.85+R(120+e)*.4;ball.add(x,3.4,z,2.3*v,2.5*v,2.3*v,'#4f8a55');ball.add(x+.65,2.9,z+.45,1.6*v,1.5*v,1.6*v,'#639c5c');ball.add(x-.6,3,z-.4,1.5*v,1.5*v,1.5*v,'#457a4c')}}
      for(let e=0;e<4;e++)if(R(90+e)<.6){const sg=e&1?1:-1,ox=e<2,t=(R(95+e)-.5)*18,x=ox?cx+t:cx+sg*18,z=ox?cz+sg*18:cz+t;
        parados[R(105+e)<.25?1:0].add(x,0,z,1,1,1,de(TINTA,R(100+e)),0,ox?Math.PI/2:0);sombras.add(x,.045,z,ox?5.6:2.7,1,ox?2.7:5.6,'#ffffff')}
      for(let e=0;e<4;e++){const x=cx+(R(110+e)-.5)*hx,z=cz+(R(114+e)-.5)*hz;box.add(x,h+.7,z,2,1.4,1.6,'#aab0b6');cyl.add(x,h+1.45,z,1.1,.15,1.1,'#5d6676')}}
  }
  sombras.end();aB.needsUpdate=true;for(const k in P)P[k].end();lampGlow.end();litGlow.end();
}

/* ---------- Vagalume ---------- */
const mat=c=>lambert({color:c}),M={y:mat('#ffc42e'),y2:mat('#d99a1c'),n:mat('#33427a'),n2:mat('#24305a'),w:mat('#fff3d8'),t:mat('#2f7f86'),d:mat('#1b2348'),g:mat('#3f8f7d'),r:lambert({color:'#ef6a5b',side:T.DoubleSide}),i:mat('#8f9bb0'),l:new T.MeshBasicMaterial({color:'#fff6cf'})};
const mesh=(g,m,p,x=0,y=0,z=0)=>{const o=new T.Mesh(g,m);o.position.set(x,y,z);o.castShadow=true;p.add(o);return o};
const hero=new T.Group(),body=new T.Group();hero.add(body);scene.add(hero);
mesh(new T.CapsuleGeometry(.23,.3,6,14),M.y,body,0,.12);mesh(new T.CylinderGeometry(.238,.238,.07,16),M.w,body,0,.02);
mesh(new T.TorusGeometry(.17,.07,8,16),M.r,body,0,.4).rotation.x=Math.PI/2;
mesh(new T.SphereGeometry(.27,20,14),M.t,body,0,.62);{const v=mesh(new T.SphereGeometry(.275,20,10,0,Math.PI*2,1.05,.65),M.d,body,0,.62,-.012);v.scale.set(.96,1,1.02);
 mesh(new T.SphereGeometry(.05,8,6),M.l,body,.1,.64,-.262);mesh(new T.BoxGeometry(.08,.04,.5),M.y,body,0,.88,.02);mesh(new T.CylinderGeometry(.284,.284,.05,20,1,false),M.y,body,0,.5)}
mesh(new T.BoxGeometry(.38,.42,.2),M.g,body,0,.14,.3);mesh(new T.BoxGeometry(.39,.06,.21),M.w,body,0,.22,.3);
function limb(x,y,l,r,m,end,em){const a=new T.Group();a.position.set(x,y,0);body.add(a);mesh(new T.CapsuleGeometry(r,l/2-r,4,8),m,a,0,-l/4);const k=new T.Group();k.position.y=-l/2;a.add(k);mesh(new T.CapsuleGeometry(r*.95,l/2-r,4,8),m,k,0,-l/4);mesh(end,em,k,0,-l/2,end.type==='BoxGeometry'?-.05:0);return{a,k}}
const boot=new T.BoxGeometry(.17,.13,.3),hand=new T.SphereGeometry(.095,10,8);
const magnet=(l,y,z,sx,sz)=>{mesh(new T.BoxGeometry(sx,.05,sz),M.i,l.k,0,y,z);mesh(new T.BoxGeometry(sx*.45,.055,sz*1.04),M.l,l.k,0,y,z)};
const legL=limb(-.12,-.18,.66,.09,M.n2,boot,M.w),legR=limb(.12,-.18,.66,.09,M.n,boot,M.w),armL=limb(-.29,.28,.6,.075,M.y2,hand,M.w),armR=limb(.29,.28,.6,.075,M.y,hand,M.w);
for(const l of[legL,legR])magnet(l,-.4,-.03,.19,.32);for(const l of[armL,armR])magnet(l,-.22,0,.19,.19);
// cachecol: corda simulada desenhada como fita
const SN=14,sc=Array.from({length:SN},(_,i)=>({p:V(s.x,s.y+.4,s.z+i*.14),o:V(s.x,s.y+.4,s.z+i*.14)})),sg=new T.BufferGeometry(),sa=new T.BufferAttribute(new Float32Array(SN*6),3);sg.setAttribute('position',sa);
{const ix=[];for(let i=0;i<SN-1;i++){const a=i*2;ix.push(a,a+1,a+2,a+1,a+3,a+2)}sg.setIndex(ix)}const scarf=new T.Mesh(sg,M.r);scarf.frustumCulled=false;scarf.castShadow=true;scene.add(scarf);
const tmp=V(),tmp2=V(),q1=new T.Quaternion(),q2=new T.Quaternion(),UP=V(0,1,0);let face=yaw;
function simScarf(dt){tmp.set(.05,.4,.2).applyQuaternion(body.quaternion).applyAxisAngle(UP,face).add(tmp2.set(s.x,s.y,s.z));sc[0].p.copy(tmp);
  for(let i=1;i<SN;i++){const a=sc[i],x=a.p.x,y=a.p.y,z=a.p.z;a.p.x+=(a.p.x-a.o.x)*.95+(Math.sin(clock*4+i*.6)*4+Math.sin(face)*4)*dt*dt;a.p.y+=(a.p.y-a.o.y)*.95+(-7+Math.sin(clock*7+i)*5)*dt*dt;a.p.z+=(a.p.z-a.o.z)*.95+(Math.cos(clock*3+i*.5)*4+Math.cos(face)*4)*dt*dt;a.o.set(x,y,z)}
  for(let n=0;n<4;n++)for(let i=1;i<SN;i++){const a=sc[i-1].p,b=sc[i].p;tmp.subVectors(b,a);const d=tmp.length()||1;tmp.multiplyScalar((d-.14)/d*(i===1?1:.5));b.sub(tmp);if(i>1)a.add(tmp)}
  const f=s.ground?s.y-HALF+.08:-1;for(const a of sc)if(a.p.y<f)a.p.y=f}
const ropeGeo=new T.CylinderGeometry(1,1,1,6,1,true),rope=new T.Mesh(ropeGeo,new T.MeshBasicMaterial({color:'#fff3b8'})),ropeG=new T.Mesh(ropeGeo,new T.MeshBasicMaterial({color:'#ffc640',transparent:true,opacity:.35,blending:T.AdditiveBlending,depthWrite:false}));
rope.frustumCulled=ropeG.frustumCulled=false;scene.add(rope,ropeG);
const handGlow=new T.Sprite(new T.SpriteMaterial({map:glowTex,blending:T.AdditiveBlending,depthWrite:false,transparent:true}));scene.add(handGlow);
const torch=new T.PointLight('#ffc870',0,22,1.6);scene.add(torch);
const glove=new T.Group();glove.scale.setScalar(.6);camera.add(glove);{const a=mesh(new T.CylinderGeometry(.055,.1,1.9,12),M.y,glove,0,0,.99);a.rotation.x=-Math.PI/2;a.castShadow=false;mesh(new T.SphereGeometry(.07,12,10),M.w,glove).castShadow=false;const r=mesh(new T.TorusGeometry(.062,.018,6,14),M.l,glove,0,0,.07);r.castShadow=false}
// faíscas dos ímãs
const SP=Array.from({length:48},()=>({p:V(0,-99,0),v:V(),t:0})),spG=new T.BufferGeometry(),spA=new T.BufferAttribute(new Float32Array(SP.length*3),3);spG.setAttribute('position',spA);
const sparks=new T.Points(spG,glowMat(.5,1));sparks.frustumCulled=false;scene.add(sparks);let spI=0;
function spark(){const n=s.wall;if(!n)return;const e=Math.floor(s.walk)%2?1:-1;for(let i=0;i<8;i++){const q=SP[spI++%SP.length],up=i<5?.75:-.75;
  q.p.set(s.x-n.x*.42-n.z*.26*e,s.y+up,s.z-n.z*.42+n.x*.26*e);q.v.set(n.x*2+(Math.random()-.5)*4,Math.random()*3,n.z*2+(Math.random()-.5)*4);q.t=.4}}
function simSparks(dt){SP.forEach((q,i)=>{if(q.t>0){q.t-=dt;q.v.y-=9*dt;q.p.addScaledVector(q.v,dt)}else q.p.y=-99;spA.setXYZ(i,q.p.x,q.p.y,q.p.z)});spA.needsUpdate=true}
const setLimb=(l,ax,az,k)=>{l.a.rotation.x+=(ax-l.a.rotation.x)*.22;l.a.rotation.z+=(az-l.a.rotation.z)*.22;l.k.rotation.x+=(k-l.k.rotation.x)*.22};
function pose(){
  const sp=Math.hypot(s.vx,s.vz);let want=face;
  if(sp>1.5)want=Math.atan2(-s.vx,-s.vz);if(s.wall&&!s.rope)want=Math.atan2(s.wall.x,s.wall.z);
  face+=Math.atan2(Math.sin(want-face),Math.cos(want-face))*.14;hero.position.copy(pos);hero.rotation.y=face;q2.identity();
  if(s.rope){tmp.set(s.rope.a.x-pos.x,s.rope.a.y-pos.y,s.rope.a.z-pos.z).normalize().applyAxisAngle(UP,-face);if(tmp.y>-.3)q2.setFromUnitVectors(UP,tmp)}
  else if(!s.ground&&!s.wall)q2.setFromAxisAngle(tmp.set(1,0,0),-clamp(sp/32,0,.8));
  body.quaternion.slerp(q2,.14);
  const ph=s.walk*Math.PI,run=s.ground&&sp>.6,a=run?Math.sin(ph)*clamp(sp/9,.4,1):0;
  if(s.ground){setLimb(legL,a,0,run?-Math.max(0,-Math.cos(ph))*1.3:0);setLimb(legR,-a,0,run?-Math.max(0,Math.cos(ph))*1.3:0);setLimb(armL,-a,-.12,.5*!!run);setLimb(armR,a,.12,.5*!!run)}
  else if(s.rope){setLimb(armR,Math.PI,-.12,0);setLimb(armL,-.5,-.5,.6);setLimb(legL,-.35,0,-.9);setLimb(legR,.45,0,-.5)}
  else if(s.climb){const c=Math.sin(ph)*.45;setLimb(armL,2.3+c,-.25,.5);setLimb(armR,2.3-c,.25,.5);setLimb(legL,.95-c,-.2,-1.3);setLimb(legR,.95+c,.2,-1.3)}
  else if(s.wall){setLimb(armL,1.5,-.3,.4);setLimb(armR,1.5,.3,.4);setLimb(legL,.9,0,-1.2);setLimb(legR,.3,0,-.7)}
  else{setLimb(armL,-.4,-1.4,.3);setLimb(armR,-.4,1.4,.3);setLimb(legL,-.5,0,-.8);setLimb(legR,.6,0,-1)}
  body.position.y=s.ground&&!run?Math.sin(clock*2.4)*.012:0;
  for(let i=0;i<SN;i++){const p=sc[i].p,n=sc[Math.min(i+1,SN-1)].p,m=sc[Math.max(i-1,0)].p;tmp.subVectors(n,m).normalize();tmp2.set(0,1,0).addScaledVector(tmp,-tmp.y);if(tmp2.lengthSq()<.05)tmp2.set(1,0,0);tmp2.normalize().multiplyScalar(.11);sa.setXYZ(i*2,p.x+tmp2.x,p.y+tmp2.y,p.z+tmp2.z);sa.setXYZ(i*2+1,p.x-tmp2.x,p.y-tmp2.y,p.z-tmp2.z)}
  sa.needsUpdate=true;sg.computeVertexNormals();
}
function drawRope(){const on=!!s.rope;rope.visible=ropeG.visible=handGlow.visible=on;if(!on)return;
  hero.updateMatrixWorld(true);const h=V();if(opt.cam==='olhos')glove.getWorldPosition(h);else armR.k.localToWorld(h.set(0,-.3,0));
  const a=V(s.rope.a.x,s.rope.a.y,s.rope.a.z),d=a.clone().sub(h),l=d.length();
  const z=opt.cam==='olhos'?.22:1;for(const[m,r]of[[rope,.025*z],[ropeG,.11*z]]){m.position.copy(h).addScaledVector(d,.5);m.quaternion.setFromUnitVectors(UP,tmp.copy(d).normalize());m.scale.set(r,l,r)}
  handGlow.position.copy(opt.cam==='olhos'?a:h);handGlow.scale.setScalar(opt.cam==='olhos'?3:.9)}

/* ---------- céu do dia ---------- */
const SKY=[[0,'#0d1236','#2b2f66',1],[.19,'#171d4a','#4a4380',.95],[.25,'#5d83bd','#ffc79a',.3],[.33,'#4ba6dc','#cfeaf0',0],[.62,'#4299d6','#dcedde',0],[.73,'#7d7fc0','#ffb27a',.12],[.79,'#5b3f86','#ff8066',.45],[.87,'#171d4a','#513f7c',.95],[1,'#0d1236','#2b2f66',1]].map(k=>[k[0],new T.Color(k[1]),new T.Color(k[2]),k[3]]);
function daylight(){let i=0;while(SKY[i+1][0]<time)i++;const a=SKY[i],b=SKY[i+1],k=(time-a[0])/(b[0]-a[0]),n=mix(a[3],b[3],k);
  U.uTop.value.lerpColors(a[1],b[1],k);U.uLow.value.lerpColors(a[2],b[2],k);U.uNight.value=n;U.uTime.value=clock;scene.fog.color.copy(U.uLow.value);
  const g=(time-.21)/.62*Math.PI;U.uSun.value.set(Math.cos(g),Math.sin(g),.45).normalize();
  sun.color.set('#fff0d0').lerp(col.set('#ff9a5c'),clamp(1-Math.sin(g)*2,0,1)*.7);sun.intensity=2.4*(1-n);tmp.copy(U.uSun.value);tmp.y=Math.max(tmp.y,.22);
  if(n>.8){sun.color.set('#8fa4ff');sun.intensity=(n-.8)*3.2;tmp.set(.4,.8,.35)}tmp.normalize();
  sun.target.position.set(Math.round(pos.x/4)*4,pos.y*.5,Math.round(pos.z/4)*4);sun.position.copy(sun.target.position).addScaledVector(tmp,160);
  hemi.intensity=mix(1.75,.62,n);hemi.color.set('#ffffff').lerp(U.uTop.value,.35+n*.3);if(n>.5)hemi.color.lerp(col.set('#7f8bd8'),.6);
  lampGlow.m.material.opacity=n*.75;lampGlow.m.visible=n>.03;litGlow.m.material.opacity=mix(.45,1,n);torch.intensity=n*22;torch.position.copy(pos).add(tmp2.set(0,opt.cam==='olhos'?3.5:1.2,0))}

/* ---------- câmera ---------- */
const eye=V(),fwd=V();let dist=7,fov=65,roll=0;
function moveCamera(dt){
  const sp=Math.hypot(s.vx,s.vy,s.vz),calm=opt.calm==='sim',auto=coarse&&opt.ctl==='auto',hs=Math.hypot(s.vx,s.vz);
  // acompanha o sentido do movimento; se a pessoa mexer na câmera, espera um instante
  if(playing&&(auto||lookIdle>.8)){
    const slow=calm?.5:1,go=(h,k)=>{yaw+=Math.atan2(Math.sin(h-yaw),Math.cos(h-yaw))*(1-Math.exp(-k*slow*dt))},tilt=(p,k)=>{pitch+=(p-pitch)*(1-Math.exp(-k*slow*dt))};
    const ahead=hs>.1?(-Math.sin(yaw)*s.vx-Math.cos(yaw)*s.vz)/hs:0;
    if(s.climb){go(Math.atan2(s.climb.x,s.climb.z),3);tilt(clamp(s.vy*.07,-.45,.4),1.6)}
    else if(auto){if(hs>5)go(heading,3.5)}
    // no vaivém do cabo (e andando de costas em primeira pessoa) não vira para trás
    else if(hs>(s.ground?1.5:4)&&(ahead>-.2||!(s.rope||(s.ground&&opt.cam==='olhos'))))go(Math.atan2(-s.vx,-s.vz),s.ground?2.4:2.8);
    if(!s.climb&&hs>1.5)tilt(s.ground?-.12:clamp(s.vy*.012,-.35,.2)-.05,1.2)}
  fwd.set(-Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),-Math.cos(yaw)*Math.cos(pitch));
  const first=opt.cam==='olhos';hero.visible=scarf.visible=!first;glove.visible=first;
  if(first){eye.copy(pos);eye.y+=.68+(s.ground&&!calm?Math.abs(Math.sin(s.walk*Math.PI))*Math.min(.06,hs*.008):0);camera.position.copy(eye);
    const e=s.rope?tmp.set(.3,-.04,-.66):tmp.set(.36,-.36,-.66);if(s.climb)e.set(.24,-.12+Math.sin(s.walk*Math.PI)*.1,-.42);if(s.ground&&hs>1)e.y+=Math.sin(s.walk*Math.PI)*.03;glove.position.lerp(e,.2);glove.rotation.x+=((s.rope?.7:.15)-glove.rotation.x)*.2}
  else{const base=tmp.copy(pos);base.y+=1.1;const want=calm?7:7+sp*.07;tmp2.copy(base).addScaledVector(fwd,-want);tmp2.y+=.6;
    const k=Core.clear(base,tmp2,Core.near(pos.x,pos.z,30),.35);let t=Math.max(.12,k);if(tmp2.y<.4)t=Math.min(t,Math.max(.12,(base.y-.4)/(base.y-tmp2.y)));
    dist=t<dist?t:mix(dist,t,1-Math.exp(-5*dt));camera.position.copy(base).lerp(tmp2,Math.min(1,dist))}
  const r=calm||!first?0:clamp((s.vx*Math.cos(yaw)-s.vz*Math.sin(yaw))*-.008,-.14,.14);roll+=(r-roll)*.06;
  camera.rotation.set(pitch,yaw,roll,'YXZ');const f=(first?76:66)+(calm?0:clamp(sp-10,0,30)*.45)+(camera.aspect<1?8:0);fov+=(f-fov)*(1-Math.exp(-4*dt));camera.fov=fov;camera.updateProjectionMatrix();sky.position.copy(camera.position)}

/* ---------- som ---------- */
let ac=null,wind=null,master=null,muted=false;try{muted=localStorage.getItem('vagalume-mudo')==='1'}catch(e){}
function initAudio(){if(ac){ac.resume();return}const A=window.AudioContext||window.webkitAudioContext;if(!A)return;ac=new A();master=ac.createGain();master.gain.value=muted?0:1;master.connect(ac.destination);
  const buf=ac.createBuffer(1,ac.sampleRate*2,ac.sampleRate),d=buf.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;const n=ac.createBufferSource(),f=ac.createBiquadFilter(),g=ac.createGain();n.buffer=buf;n.loop=true;f.type='bandpass';f.Q.value=.7;g.gain.value=0;n.connect(f).connect(g).connect(master);n.start();wind={f,g}}
function tone(type,a,b,dur,vol,delay=0){if(!ac)return;const o=ac.createOscillator(),g=ac.createGain(),t=ac.currentTime+delay;o.type=type;o.frequency.setValueAtTime(a,t);o.frequency.exponentialRampToValueAtTime(b,t+dur);g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.0001,t+dur);o.connect(g).connect(master);o.start(t);o.stop(t+dur)}
const SND={cabo:()=>tone('triangle',420,1250,.13,.12),solta:()=>tone('sine',700,330,.11,.07),buzina:()=>{tone('square',392,390,.22,.05);tone('square',494,492,.22,.05)},passo:()=>tone('sine',130,70,.06,.1),pulo:()=>tone('sine',220,420,.12,.07),pouso:()=>tone('sine',140,50,.14,.2),parede:()=>tone('sine',170,90,.1,.1),ima:()=>{tone('square',900,520,.035,.03);tone('sine',240,130,.07,.12)},
 lanterna:()=>{const n=[392,440,523,587,659][Math.floor(Math.random()*5)];tone('sine',n,n,.9,.12);tone('sine',n*1.5,n*1.5,1.1,.07,.1)}};
function setMute(m){muted=m;if(master)master.gain.value=m?0:1;$('mutep').setAttribute('d',m?'M17 9l5 6M22 9l-5 6':'M16.5 9a4 4 0 010 6M19 6.5a8 8 0 010 11');$('mute').setAttribute('aria-label',m?'Ligar som':'Desligar som');try{localStorage.setItem('vagalume-mudo',m?'1':'0')}catch(e){}}

/* ---------- controles ---------- */
const keys=new Set(),K=(...c)=>c.some(k=>keys.has(k)),look={id:null,x:0,y:0},stick={id:null,x:0,y:0,cx:0,cy:0},autoP={id:null,x:0};let mouse=false,ropeBtn=null,heading=0,locked=false,skipMove=0,moveYaw=0,moveA=0,moveOn=false;
const cv=$('c'),jump=()=>{if(s.ground||(s.wall&&!s.rope))inp.jump=true},isAuto=()=>coarse&&opt.ctl==='auto';
const turn=(dx,dy,k)=>{yaw-=dx*k*opt.sens;pitch=clamp(pitch-dy*k*opt.sens,-1.35,1.25);if(Math.abs(dx)+Math.abs(dy)>1)lookIdle=0};
addEventListener('keydown',e=>{
  if(!playing){if(e.code==='Escape'&&!e.repeat){if(tela==='pausa')start();else volta()}return}
  if(e.code==='Escape'||e.code==='KeyP'){if(!e.repeat)pause();return}
  if(e.repeat)return;if(e.code==='KeyM')setMute(!muted);if(e.code==='KeyV'){opt.cam=opt.cam==='tras'?'olhos':'tras';save();apply()}
  if(['Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code))e.preventDefault();keys.add(e.code);if(e.code==='Space'||e.code==='KeyE')jump()});
addEventListener('keyup',e=>keys.delete(e.code));
document.addEventListener('pointerlockchange',()=>{const l=document.pointerLockElement===cv;if(locked&&!l&&playing)pause();locked=l;skipMove=1});
addEventListener('mousemove',e=>{if(!playing||coarse)return;if(skipMove){skipMove=0;return}turn(e.movementX,e.movementY,.0024)});
cv.addEventListener('pointerdown',e=>{if(!playing)return;e.preventDefault();
  if(e.pointerType==='mouse'){if(e.button)return;lock();mouse=true;jump();return}
  try{cv.setPointerCapture(e.pointerId)}catch(_){}
  if(isAuto()){if(autoP.id===null){autoP.id=e.pointerId;autoP.x=e.clientX;if(s.climb)heading+=Math.PI/2;jump()}return}
  if(e.clientX<innerWidth*.42&&stick.id===null){const r=$('stick').getBoundingClientRect();stick.id=e.pointerId;stick.cx=r.left+r.width/2;stick.cy=r.top+r.height/2;stickMove(e)}
  else if(look.id===null){look.id=e.pointerId;look.x=e.clientX;look.y=e.clientY}});
function stickMove(e){let x=(e.clientX-stick.cx)/52,y=(e.clientY-stick.cy)/52;const m=Math.hypot(x,y);if(m>1){x/=m;y/=m}stick.x=m<.12?0:x;stick.y=m<.12?0:y;$('knob').style.transform=`translate(${x*36}px,${y*36}px)`}
addEventListener('pointermove',e=>{if(e.pointerType==='mouse')return;if(e.pointerId===stick.id)stickMove(e);
  if(e.pointerId===autoP.id){heading-=(e.clientX-autoP.x)*.007*opt.sens;autoP.x=e.clientX}
  if(e.pointerId===look.id){turn(e.clientX-look.x,e.clientY-look.y,.0055);look.x=e.clientX;look.y=e.clientY}});
function up(e){if(e.pointerType==='mouse')mouse=false;if(e.pointerId===stick.id){stick.id=null;stick.x=stick.y=0;$('knob').style.transform=''}if(e.pointerId===look.id)look.id=null;if(e.pointerId===autoP.id)autoP.id=null;if(e.pointerId===ropeBtn)ropeBtn=null}
addEventListener('pointerup',up);addEventListener('pointercancel',up);
$('rope').addEventListener('pointerdown',e=>{e.preventDefault();$('rope').setPointerCapture(e.pointerId);ropeBtn=e.pointerId;jump();if(look.id===null){look.id=e.pointerId;look.x=e.clientX;look.y=e.clientY}});
$('jump').addEventListener('pointerdown',e=>{e.preventDefault();jump()});
addEventListener('contextmenu',e=>e.preventDefault());
function clearInput(){keys.clear();mouse=false;ropeBtn=look.id=stick.id=autoP.id=null;stick.x=stick.y=0;$('knob').style.transform='';inp.jump=false}
function readInput(dt){
  if(isAuto()){
    if(s.climb)heading=Math.atan2(s.climb.x,s.climb.z);else if(s.wall){const n=Math.atan2(-s.wall.x,-s.wall.z),d=Math.atan2(Math.sin(heading-n),Math.cos(heading-n));if(Math.abs(d)>1.5708)heading+=0;if(Math.cos(d)<.2)heading+=(d>=0?-1:1)*2.6*dt} // vira para longe da parede
    let hx=-Math.sin(heading),hz=-Math.cos(heading);inp.fx=hx;inp.fz=hz;
    if(Math.abs(hx)>.8||Math.abs(hz)>.8){const c=v=>{const r=((v%CELL)+CELL)%CELL-CELL/2;return clamp(-r*.05,-.5,.5)};if(Math.abs(hx)>Math.abs(hz))hz+=c(s.z);else hx+=c(s.x)} // mantém no meio da rua
    const on=autoP.id!==null||!s.ground,m=Math.max(1,Math.hypot(hx,hz));inp.mx=on?hx/m:0;inp.mz=on?hz/m:0;inp.hold=autoP.id!==null;inp.run=8;return}
  let x=stick.x+K('KeyD','ArrowRight')-K('KeyA','ArrowLeft'),y=stick.y+K('KeyS','ArrowDown')-K('KeyW','ArrowUp');const m=Math.hypot(x,y);if(m>1){x/=m;y/=m}
  // a direção vale em relação à câmera de quando foi apertada: assim ela pode girar sem entortar o caminho
  const on=m>.01,an=Math.atan2(x,y),da=Math.abs(Math.atan2(Math.sin(an-moveA),Math.cos(an-moveA)));if(!on||!moveOn||da>.35||lookIdle<.8){moveYaw=yaw;moveA=an}moveOn=on;
  const c=Math.cos(moveYaw),q=Math.sin(moveYaw);inp.mx=x*c+y*q;inp.mz=-x*q+y*c;inp.fx=-Math.sin(yaw);inp.fz=-Math.cos(yaw);inp.run=coarse||K('ShiftLeft','ShiftRight')?11:7;inp.hold=mouse||K('KeyE')||ropeBtn!==null}
const help=()=>{const r=!coarse?[['Andar','W A S D ou setas; Shift corre'],['Olhar','mova o mouse'],['Pular','Espaço, também na parede'],['Escalar','ande contra a parede; Espaço solta'],['Cabo de luz','segure o botão do mouse ou E; solte para voar'],['Câmera','V']]
  :opt.ctl==='auto'?[['Balançar','segure a tela; solte para voar'],['Virar','arraste o dedo enquanto segura'],['Escalar','voe de frente para a parede, sem tocar na tela']]:[['Andar','joystick à esquerda'],['Olhar','arraste o lado direito'],['Cabo de luz','segure o botão Cabo; solte para voar'],['Pular','botão Pulo, também na parede'],['Escalar','ande contra a parede; Pulo solta']];
  $('help').innerHTML=r.map(a=>`<dt>${a[0]}</dt><dd>${a[1]}</dd>`).join('')};
function lock(){if(coarse||document.pointerLockElement===cv||!cv.requestPointerLock)return;try{const p=cv.requestPointerLock();if(p&&p.catch)p.catch(()=>{})}catch(e){}}
let cell='';
function apply(){document.querySelectorAll('.seg button').forEach(b=>b.setAttribute('aria-pressed',String(opt[b.dataset.k]===b.dataset.v)));
  const d=opt.vis==='detalhado';U.uDetail.value=+d;sun.castShadow=d;cell='';clearInput();heading=Math.round(yaw/(Math.PI/2))*Math.PI/2;help();$('touch').hidden=!(coarse&&playing&&opt.ctl==='joystick');resize()}
function resize(){renderer.setPixelRatio(Math.min(opt.vis==='detalhado'?2:1.5,devicePixelRatio||1)*[1,.82,.66,.54][nivel]);renderer.setSize(innerWidth,innerHeight,false);camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix()}
addEventListener('resize',resize);
let nivel=0,modo=null,ultimo=['passeio',0],tela='inicio',anterior='inicio',avisoT=0,adapta=true,qT=0,qN=0;const passeioLit=s.lit;
const prog={recorde:0,estrelas:Array(12).fill(0),tempos:Array(12).fill(0)};
try{const p=JSON.parse(localStorage.getItem('vagalume3d-progresso')||'{}');if(p.recorde>0)prog.recorde=Math.floor(p.recorde);for(let i=0;i<12;i++){prog.estrelas[i]=clamp(Math.floor(p.estrelas?.[i])||0,0,3);prog.tempos[i]=Math.max(0,+p.tempos?.[i]||0)}}catch(e){}
const grava=()=>{try{localStorage.setItem('vagalume3d-progresso',JSON.stringify(prog))}catch(e){}},EST=n=>'★'.repeat(n)+'☆'.repeat(3-n),seg=t=>`${Math.floor(t/60)}:${String(Math.floor(t%60)).padStart(2,'0')}`;
const NAMES=['Varais','Guindastes','Jardins Altos'],TEXTO={inicio:['Vagalume 3D','Balance entre os prédios de uma cidade que não acaba.'],fases:['Fases','Passe pelos arcos de luz e entregue a encomenda no telhado marcado.'],ajustes:['Ajustes',''],pausa:['Pausa','A cidade espera por você.']};
function mostra(t,titulo,sub){if(t!=='ajustes')anterior=t;tela=t;document.querySelectorAll('[data-tela]').forEach(e=>e.hidden=e.dataset.tela!==t);const x=TEXTO[t]||[titulo,sub];$('title').textContent=x[0];$('sub').textContent=x[1];$('sub').hidden=!x[1];$('menu').hidden=false;$('menu').scrollTop=0;
  if(t==='inicio'){modo=null;$('rec').textContent=prog.recorde?`Seu recorde: ${prog.recorde} pontos`:'Entregue antes que a luz acabe. Não caia na rua!';$('tot').textContent=`${prog.estrelas.reduce((a,b)=>a+b,0)} de 36 estrelas`}
  if(t==='pausa')$('denovo').hidden=!modo;
  if(t==='fases'){$('grade').replaceChildren(...Modos.FASES.map((f,i)=>{const b=document.createElement('button'),ab=!i||prog.estrelas[i-1]>0;b.disabled=!ab;b.innerHTML=`<b>${i+1}. ${f.nome}</b><span class="est" aria-label="${prog.estrelas[i]} de 3 estrelas">${EST(prog.estrelas[i])}</span><span>${ab?(prog.tempos[i]?'Melhor: '+seg(prog.tempos[i]):NAMES[f.d]):'Termine a anterior'}</span>`;b.onclick=()=>jogar('fase',i);return b}))}}
function volta(){if(playing){pause();return 1}if(tela==='ajustes'){mostra(anterior);return 1}if(tela!=='inicio'){mostra('inicio');return 1}return 0}
document.querySelectorAll('[data-ir]').forEach(b=>b.onclick=()=>b.dataset.ir==='volta'?volta():mostra(b.dataset.ir));
function aviso(t){$('aviso').textContent=t;$('aviso').style.opacity=1;avisoT=1.4}
function jogar(tipo,n=0){ultimo=[tipo,n];modo=tipo==='corrida'?Modos.corrida(Math.floor(Math.random()*1e6)):tipo==='fase'?Modos.fase(n):null;
  const[i,j]=modo?modo.inicio:[0,0],b=Core.building(i,j);Object.assign(s,{x:b.cx,y:b.h+HALF,z:b.cz,vx:0,vy:0,vz:0,ground:true,rope:null,climb:null,wall:null,wallT:0,lock:0,push:0,lit:modo?new Set():passeioLit});s.events.length=0;acc=0;
  prev.set(s.x,s.y,s.z);pos.copy(prev);sc.forEach((a,k)=>{a.p.set(s.x,s.y+.4,s.z+k*.14);a.o.copy(a.p)});if(modo)yaw=Math.atan2(-(modo.alvo.x-s.x),-(modo.alvo.z-s.z));face=yaw;pitch=-.12;moveOn=false;start();
  if(modo)aviso(tipo==='fase'?`Fase ${n+1}: ${modo.f.nome}`:'Entregue antes que a luz acabe!')}
function acontece(r){
  if(r==='arco'){SND.lanterna();return}
  if(r==='entrega'){SND.lanterna();tone('triangle',523,784,.25,.12,.12);aviso(`Entrega! +${100*modo.mult}`);return}
  playing=false;avisoT=0;$('aviso').style.opacity=0;$('pause').hidden=true;if(wind)wind.g.gain.value=0;const v=r==='vitoria';$('prox').hidden=true;$('outra').className='pri';
  if(v){[523,659,784].forEach((f,i)=>tone('triangle',f,f,.35,.12,i*.13));const n=modo.n,novo=!prog.tempos[n]||modo.tempo<prog.tempos[n];prog.estrelas[n]=Math.max(prog.estrelas[n],modo.estrelas);if(novo)prog.tempos[n]=modo.tempo;grava();
    $('res').innerHTML=`<span class="est">${EST(modo.estrelas)}</span><b>${seg(modo.tempo)}</b>${modo.estrelas<3?`Para 3 estrelas: até ${seg(modo.f.ouro)}`:'Tempo perfeito!'}`;$('prox').hidden=n>=11;if(n<11)$('outra').className='sec';mostra('fim','Entrega feita!',`Fase ${n+1}: ${modo.f.nome}`)}
  else{tone('sine',330,90,.5,.16);const p=Math.floor(modo.pontos),rec=p>prog.recorde;if(rec){prog.recorde=p;grava()}$('res').innerHTML=`<b>${p} pontos</b>${modo.entregas} ${modo.entregas===1?'entrega':'entregas'} em ${seg(modo.tempo)}<br>${rec?'Novo recorde!':'Recorde: '+prog.recorde}`;mostra('fim',modo.fim==='rua'?'Caiu na rua!':'A luz acabou!','')}
  apply();if(document.pointerLockElement)document.exitPointerLock()}
$('bcorrida').onclick=()=>jogar('corrida');$('bfases').onclick=()=>mostra('fases');$('denovo').onclick=$('outra').onclick=()=>jogar(...ultimo);$('prox').onclick=()=>jogar('fase',ultimo[1]+1);$('cont').onclick=()=>start();
// destino, arcos e placar
const coluna=new T.Mesh(new T.CylinderGeometry(2.6,2.6,130,20,1,true),new T.MeshBasicMaterial({color:'#ffc845',transparent:true,opacity:.3,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide,fog:false}));
const caixaE=new T.Mesh(mergeGeometries([caixa(1.5,1.1,1.5,0,0,0,'#c08a52'),caixa(1.54,1.12,.28,0,0,0,'#fff3d8'),caixa(.28,1.13,1.54,0,0,0,'#fff3d8')]),vc());
const aneis=[0,1,2].map(i=>new T.Mesh(new T.TorusGeometry(6.3,.2-i*.04,8,40),new T.MeshBasicMaterial({color:i?'#7fd6cc':'#ffd34d',transparent:true,opacity:[1,.6,.3][i],fog:false})));scene.add(coluna,caixaE,...aneis);
function desenhaModo(dt){avisoT-=dt;if(avisoT<=0)$('aviso').style.opacity=0;const m=modo,on=!!m&&playing;$('hud').hidden=!on;const tel=!!m&&!m.fim&&(m.tipo==='corrida'||m.passo>=m.f.arcos.length);
  coluna.visible=caixaE.visible=tel;if(tel){coluna.position.set(m.alvo.x,m.alvo.y+65,m.alvo.z);coluna.material.opacity=.24+Math.sin(clock*3)*.06;caixaE.position.set(m.alvo.x,m.alvo.y+2+Math.sin(clock*2)*.25,m.alvo.z);caixaE.rotation.y=clock}
  aneis.forEach((a,i)=>{const r=m?.tipo==='fase'&&!m.fim?m.f.arcos[m.passo+i]:null;a.visible=!!r;if(r){a.position.set(r.x,r.y,r.z);a.rotation.y=r.ax==='x'?Math.PI/2:0;a.scale.setScalar(i?1:1+Math.sin(clock*4)*.025)}});
  const g=$('goal');g.hidden=!on||!!m.fim;if(!on)return;
  if(m.tipo==='corrida'){$('h1').textContent=`${Math.floor(m.pontos)} pontos  x${m.mult}`;$('h2').textContent=`Luz: ${Math.ceil(m.luz)} s`;$('bar').hidden=false;$('bar').firstChild.style.transform=`scaleX(${m.luz/Modos.LUZ_MAX})`;$('bar').className=m.luz<12?'fim':''}
  else{$('h1').textContent=seg(m.tempo);$('h2').textContent=m.passo<m.f.arcos.length?`Arcos: ${m.passo} de ${m.f.arcos.length}`:'Entregue no telhado!';$('bar').hidden=true}
  if(!m.fim){tmp.set(m.alvo.x,m.alvo.y+(tel?3:0),m.alvo.z);const d=tmp.distanceTo(pos);tmp.applyMatrix4(camera.matrixWorldInverse);const tras=tmp.z>-.1;tmp.applyMatrix4(camera.projectionMatrix);let x=tras?-tmp.x:tmp.x,y=tras?-tmp.y:tmp.y;const k=Math.max(Math.abs(x)/.86,Math.abs(y)/.72);if(tras||k>1){x/=k||1;y/=k||1}
    g.style.transform=`translate(${(x+1)/2*innerWidth}px,${(1-y)/2*innerHeight}px)`;g.lastChild.textContent=`${Math.round(d)} m`}}
function start(){initAudio();started=playing=true;$('menu').hidden=true;$('pause').hidden=false;document.activeElement?.blur();apply();lock()}
function pause(){if(!playing)return;playing=false;mostra('pausa');$('pause').hidden=true;apply();if(wind)wind.g.gain.value=0;if(document.pointerLockElement)document.exitPointerLock()}
$('play').onclick=()=>jogar('passeio');$('pause').onclick=pause;$('mute').onclick=()=>{setMute(!muted);$('mute').blur()};setMute(muted);
addEventListener('blur',pause);document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()});

/* ---------- instalação pelo navegador (só quando publicado num link) ---------- */
if(location.protocol.startsWith('http')&&window.isSecureContext){
  const l=document.createElement('link');l.rel='manifest';l.href='app.webmanifest';document.head.append(l);
  navigator.serviceWorker?.register('sw.js').catch(()=>{});
  let ask=null;addEventListener('beforeinstallprompt',e=>{e.preventDefault();ask=e;$('install').hidden=false});
  $('install').onclick=()=>{ask?.prompt();$('install').hidden=true};addEventListener('appinstalled',()=>$('install').hidden=true);
  const apple=/iPhone|iPad/.test(navigator.userAgent)||(/Macintosh/.test(navigator.userAgent)&&navigator.maxTouchPoints>1);
  if(apple&&!navigator.standalone)$('ios').hidden=false}

/* ---------- quadro ---------- */
let shown=-1,label=0;
function update(dt){
  clock+=dt;lookIdle+=dt;if(look.id!==null)lookIdle=0;
  if(playing){time=(time+dt/300)%1;readInput(dt);acc+=dt;
    while(acc>=1/120){prev.set(s.x,s.y,s.z);const n0=s.events.length;Core.step(s,inp,1/120);vidaT+=1/120;if(s.y<2.2)Vida.esbarra(s,Vida.carros(s.x,s.z,vidaT,8));if(modo)for(const r of Modos.tick(modo,s,s.events.slice(n0),1/120))acontece(r);simScarf(1/120);acc-=1/120;if(!playing){acc=0;break}}
    for(const e of s.events){SND[e]?.();if(e==='lanterna')cell='';if(e==='ima')spark()}s.events.length=0;
    const d=Core.building(Math.round(s.x/CELL),Math.round(s.z/CELL)).d;if(d!==shown){shown=d;label=3;$('place').textContent=NAMES[d]}
    if(wind){const v=s.ground?0:Math.hypot(s.vx,s.vy,s.vz)/Core.VMAX;wind.g.gain.setTargetAtTime(.012+v*.16,ac.currentTime,.12);wind.f.frequency.setTargetAtTime(260+v*900,ac.currentTime,.12)}}
  label=Math.max(0,label-dt);$('place').style.opacity=playing&&!modo&&label>0?1:0;
  pos.lerpVectors(prev,tmp.set(s.x,s.y,s.z),playing?acc*120:1);
  const ci=Math.round(s.x/CELL),cj=Math.round(s.z/CELL),k=ci+','+cj;if(k!==cell){cell=k;rebuild(ci,cj);ground.position.set(ci*CELL,0,cj*CELL)}
  simSparks(dt);pose();moveCamera(dt);daylight();camera.updateMatrixWorld(true);drawRope();desenhaVida();desenhaModo(dt);
  const a=playing&&!s.rope?Core.pick(s,inp.fx,inp.fz):null,m=$('mark');let show=false;if(a){tmp.set(a.x,a.y,a.z).project(camera);show=tmp.z<1&&Math.abs(tmp.x)<1&&Math.abs(tmp.y)<1;if(show)m.style.transform=`translate(${(tmp.x+1)/2*innerWidth}px,${(1-tmp.y)/2*innerHeight}px)`}m.hidden=!show}
function frame(now){const dt=Math.min(.05,(now-last)/1000||0);last=now;update(dt);renderer.render(scene,camera);
  // se ficar lento por alguns segundos, diminui a resolução e a quantidade de gente
  if(playing&&adapta&&dt>0){qT+=dt;qN++;if(qT>2.5){if(qN/qT<40&&nivel<3){nivel++;resize()}qT=qN=0}}else qT=qN=0;
 requestAnimationFrame(frame)}
apply();mostra('inicio');requestAnimationFrame(frame);
window.vagalume={s,pause,back:volta,jogar,prog,get modo(){return modo},get tela(){return tela},get nivel(){return nivel},gente:()=>Vida.pessoas(s.x,s.z,vidaT,60,4),set adapta(v){adapta=v;nivel=0;resize()},inp,opt,update,get playing(){return playing},get started(){return started},set time(v){time=v},get yaw(){return yaw},set yaw(v){yaw=v},set pitch(v){pitch=v},draw:()=>renderer.render(scene,camera),info:()=>renderer.info.render};
