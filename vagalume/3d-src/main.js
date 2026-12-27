import * as T from 'three';
import * as Core from './core.js';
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
 q.fragmentShader=q.fragmentShader.replace('#include <common>','#include <common>\nvarying vec2 vP;uniform float uDetail;').replace('#include <color_fragment>',`
 vec2 a=abs(mod(vP+22.,44.)-22.);float d=max(a.x,a.y),lo=min(a.x,a.y);vec3 k=vec3(.075,.085,.15);
 if(d<17.){k=vec3(.52,.45,.35);if(d>16.6)k*=1.25;vec2 g=fract(vP/2.);if(uDetail>.5&&(g.x<.03||g.y<.03))k*=.8;}
 else{float al=a.x>a.y?a.y:a.x;if(lo<13.&&d>21.86&&fract(al/5.)<.5)k=vec3(.75,.6,.32);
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
  if(y<5.){float st=step(.5,fract(u/2.4));vec3 aw=vB.x<.5?vec3(.6,.09,.11):vB.x<1.5?vec3(.75,.36,.04):vec3(.05,.3,.22);
   if(y>3.9)diffuseColor.rgb=mix(aw,vec3(1.,.9,.7),st);
   else if(abs(u)<w-1.5&&fract((u+50.)/5.)>.08&&y>.5){diffuseColor.rgb=vec3(.12,.25,.3);totalEmissiveRadiance+=vec3(1.,.62,.25)*uNight*.8;}
   else diffuseColor.rgb*=.45;}
  else if(y<vB.w-1.6&&abs(u)<w-1.){float n=floor((2.*w-2.)/3.5),cw=(2.*w-2.)/n;vec2 g=vec2((u+w-1.)/cw,(y-5.6)/3.8),id=floor(g),f=(fract(g)-.5)*vec2(cw,3.8);
   vec2 r=abs(f)-vec2(.85,1.15);float dd=vB.x>1.5?length(max(abs(f)-vec2(.1,.35),0.))-.8:max(r.x,r.y);
   float fw=fwidth(u)+fwidth(y),fr=1.-smoothstep(.2-fw,.2+fw,dd),gl=1.-smoothstep(-fw,fw,dd);
   diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.82,.74,.58),fr*.75);
   vec3 gc=vec3(.035,.06,.17);float bar=smoothstep(.05,.05+fw,abs(f.x));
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
const PAL=[['#d9785f','#e0a15e','#c9626b','#c9a184'],['#5d7f99','#7a8fa3','#4f6f86','#8c9aa0'],['#7fae8b','#d8c79a','#a3b77c','#6f9f9a']],CLOTH=['#fff3d8','#7fb7c9','#e5a13c','#c9626b'];
function rebuild(ci,cj){
  const det=opt.vis==='detalhado',{b,box,cyl,cone,ball,lamp}=P;for(const k in P)P[k].begin();lampGlow.n=litGlow.n=0;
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
    if(det&&far<=3){
      for(let e=0;e<6;e++){const sx=e%2?1:-1,t=(Math.floor(e/2)-1)*9+2;if(R(80+e)<.65){const x=e<3?cx+t:cx+sx*15.6,z=e<3?cz+sx*15.6:cz+t;cyl.add(x,1.3,z,.35,2.6,.35,'#7a5238');ball.add(x,3.4,z,2.4,2.6,2.4,'#5a9d62');ball.add(x+.6,2.9,z+.4,1.6,1.6,1.6,'#6bb06e')}}
      for(let e=0;e<4;e++)if(R(90+e)<.6){const sg=e&1?1:-1,ox=e<2,t=(R(95+e)-.5)*18,x=ox?cx+t:cx+sg*18.4,z=ox?cz+sg*18.4:cz+t,c=['#c94f5c','#3f8f7d','#e8e2d0','#4f78a8'][Math.floor(R(100+e)*4)];
        box.add(x,.75,z,ox?4.2:1.9,.8,ox?1.9:4.2,c);box.add(x,1.4,z,ox?2.2:1.6,.65,ox?1.6:2.2,'#263257');for(const a of[-1.3,1.3])for(const k of[-.9,.9])cyl.add(x+(ox?a:k),.4,z+(ox?k:a),.75,.25,.75,'#1c2036',ox?Math.PI/2:0,0,ox?0:Math.PI/2)}
      for(let e=0;e<4;e++){const x=cx+(R(110+e)-.5)*hx,z=cz+(R(114+e)-.5)*hz;box.add(x,h+.7,z,2,1.4,1.6,'#aab0b6');cyl.add(x,h+1.45,z,1.1,.15,1.1,'#5d6676')}}
  }
  aB.needsUpdate=true;for(const k in P)P[k].end();lampGlow.end();litGlow.end();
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
const SND={cabo:()=>tone('triangle',420,1250,.13,.12),solta:()=>tone('sine',700,330,.11,.07),passo:()=>tone('sine',130,70,.06,.1),pulo:()=>tone('sine',220,420,.12,.07),pouso:()=>tone('sine',140,50,.14,.2),parede:()=>tone('sine',170,90,.1,.1),ima:()=>{tone('square',900,520,.035,.03);tone('sine',240,130,.07,.12)},
 lanterna:()=>{const n=[392,440,523,587,659][Math.floor(Math.random()*5)];tone('sine',n,n,.9,.12);tone('sine',n*1.5,n*1.5,1.1,.07,.1)}};
function setMute(m){muted=m;if(master)master.gain.value=m?0:1;$('mutep').setAttribute('d',m?'M17 9l5 6M22 9l-5 6':'M16.5 9a4 4 0 010 6M19 6.5a8 8 0 010 11');$('mute').setAttribute('aria-label',m?'Ligar som':'Desligar som');try{localStorage.setItem('vagalume-mudo',m?'1':'0')}catch(e){}}

/* ---------- controles ---------- */
const keys=new Set(),K=(...c)=>c.some(k=>keys.has(k)),look={id:null,x:0,y:0},stick={id:null,x:0,y:0,cx:0,cy:0},autoP={id:null,x:0};let mouse=false,ropeBtn=null,heading=0,locked=false,skipMove=0,moveYaw=0,moveA=0,moveOn=false;
const cv=$('c'),jump=()=>{if(s.ground||(s.wall&&!s.rope))inp.jump=true},isAuto=()=>coarse&&opt.ctl==='auto';
const turn=(dx,dy,k)=>{yaw-=dx*k*opt.sens;pitch=clamp(pitch-dy*k*opt.sens,-1.35,1.25);if(Math.abs(dx)+Math.abs(dy)>1)lookIdle=0};
addEventListener('keydown',e=>{
  if(!playing){if(e.code==='Escape'&&started&&!e.repeat)start();return}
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
function resize(){renderer.setPixelRatio(Math.min(opt.vis==='detalhado'?2:1.5,devicePixelRatio||1));renderer.setSize(innerWidth,innerHeight,false);camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix()}
addEventListener('resize',resize);
function start(){initAudio();started=playing=true;$('menu').hidden=true;$('pause').hidden=false;$('play').blur();apply();lock()}
function pause(){if(!playing)return;playing=false;$('title').textContent='Pausa';$('sub').textContent='A cidade espera por você.';$('play').textContent='Continuar';$('menu').hidden=false;$('pause').hidden=true;apply();if(wind)wind.g.gain.value=0;if(document.pointerLockElement)document.exitPointerLock()}
$('play').onclick=start;$('pause').onclick=pause;$('mute').onclick=()=>{setMute(!muted);$('mute').blur()};setMute(muted);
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
const NAMES=['Varais','Guindastes','Jardins Altos'];let shown=-1,label=0;
function update(dt){
  clock+=dt;lookIdle+=dt;if(look.id!==null)lookIdle=0;
  if(playing){time=(time+dt/300)%1;readInput(dt);acc+=dt;
    while(acc>=1/120){prev.set(s.x,s.y,s.z);Core.step(s,inp,1/120);simScarf(1/120);acc-=1/120}
    for(const e of s.events){SND[e]?.();if(e==='lanterna')cell='';if(e==='ima')spark()}s.events.length=0;
    const d=Core.building(Math.round(s.x/CELL),Math.round(s.z/CELL)).d;if(d!==shown){shown=d;label=3;$('place').textContent=NAMES[d]}
    if(wind){const v=s.ground?0:Math.hypot(s.vx,s.vy,s.vz)/Core.VMAX;wind.g.gain.setTargetAtTime(.012+v*.16,ac.currentTime,.12);wind.f.frequency.setTargetAtTime(260+v*900,ac.currentTime,.12)}}
  label=Math.max(0,label-dt);$('place').style.opacity=playing&&label>0?1:0;
  pos.lerpVectors(prev,tmp.set(s.x,s.y,s.z),playing?acc*120:1);
  const ci=Math.round(s.x/CELL),cj=Math.round(s.z/CELL),k=ci+','+cj;if(k!==cell){cell=k;rebuild(ci,cj);ground.position.set(ci*CELL,0,cj*CELL)}
  simSparks(dt);pose();moveCamera(dt);daylight();camera.updateMatrixWorld(true);drawRope();
  const a=playing&&!s.rope?Core.pick(s,inp.fx,inp.fz):null,m=$('mark');let show=false;if(a){tmp.set(a.x,a.y,a.z).project(camera);show=tmp.z<1&&Math.abs(tmp.x)<1&&Math.abs(tmp.y)<1;if(show)m.style.transform=`translate(${(tmp.x+1)/2*innerWidth}px,${(1-tmp.y)/2*innerHeight}px)`}m.hidden=!show}
function frame(now){const dt=Math.min(.05,(now-last)/1000||0);last=now;update(dt);renderer.render(scene,camera);requestAnimationFrame(frame)}
apply();requestAnimationFrame(frame);
window.vagalume={s,pause,inp,opt,update,get playing(){return playing},get started(){return started},set time(v){time=v},get yaw(){return yaw},set yaw(v){yaw=v},set pitch(v){pitch=v},draw:()=>renderer.render(scene,camera),info:()=>renderer.info.render};
