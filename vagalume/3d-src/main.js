import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import * as Core from './core.js';import {NOMES as LUGARES} from './biomas.js';import {cria as criaLugares} from './lugar3d.js';
import * as Modos from './modos.js';
import * as Vida from './vida.js';
import * as Sol from './solidos.js';import {pintura,palmeiraGeo,folhaPalma} from './superficies.js';import {HEROIS} from './herois.js';import cantoURL from './som/canto.mp3';import * as Bichos from './bichos.js';import {DANCAS,quadro,passo as compasso,dur16} from './dancas.js';import {criaHerois,veste3d,TIPO,RUG} from './herois3d.js';
import {CIDADES} from './cidades.js';
import * as Mano from './manobras.js';
import * as Aula from './aula.js';
import * as Fios from './fios.js';
import * as Fant from './fantasma.js';
import {cria as criaFios} from './fio-luz.js';
import * as Perfil from './perfil.js';
import * as Prog from './progresso.js';import * as Secretas from './secretas.js';
import {cria as criaMusica} from './musica.js';
import * as Des from './desafios.js';
import {cria as criaEfeitos} from './efeitos.js';
import * as G from './grafico.js';import {CEU_F,chao,fachada} from './materiais.js';import * as Ob from './objetos.js';import {cria as criaUrbano} from './urbano.js';
import {cria as criaCasario,geoTelha,matTelha,matJanela} from './casario.js';
const {CELL,HALF,rnd}=Core,$=id=>document.getElementById(id),V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),mix=(a,b,t)=>a+(b-a)*t,coarse=matchMedia('(pointer:coarse)').matches;
const s=Core.create(),inp={mx:0,mz:0,fx:0,fz:-1,run:7,hold:false,jump:false,poder:false};
let playing=false,started=false,time=.29,clock=0,acc=0,last=0,yaw=.7,pitch=-.12,lookIdle=9;
const prev=V(s.x,s.y,s.z),pos=prev.clone();

/* ---------- opções ---------- */
const opt={heroi:'vagalume',bio:0,cam:'tras',graf:'medio',ctl:'joystick',calm:'nao',vib:'sim',qual:'auto',tam:'normal',lado:'dir',fps:'nao',clima:'auto',musica:.7,sons:1,sens:1,fio:'segurar',bpux:'sim',fant:'sim'};
try{const o=JSON.parse(localStorage.getItem('vagalume3d')||'{}');if(o.vis==='detalhado'&&!o.graf)o.graf='alto';for(const k in opt)if(typeof o[k]===typeof opt[k])opt[k]=o[k]}catch(e){}
if(!HEROIS.some(h=>h.id===opt.heroi))opt.heroi='vagalume';if(!Number.isInteger(opt.bio)||opt.bio<0||opt.bio>4+CIDADES.length)opt.bio=0;
if(!G.NIVEIS.includes(opt.graf))opt.graf='medio';const graf=()=>G.NIVEIS.indexOf(opt.graf),CFG=()=>G.CFG[graf()];
const save=()=>{try{localStorage.setItem('vagalume3d',JSON.stringify(opt))}catch(e){}};
const OPTS=[['Jogo',[['cam','Câmera',[['tras','Atrás do herói'],['olhos','Primeira pessoa']]],['calm','Movimento',[['nao','Normal'],['sim','Reduzido']]],['fant','Fantasma nas fases',[['sim','Mostrar'],['nao','Esconder']]],['sens','Sensibilidade',[.3,2.5,.1]]]],
 ...(coarse?[['Toque',[['ctl','Controle',[['joystick','Joystick'],['auto','Quase automático']]],['tam','Botões',[['normal','Normais'],['grande','Grandes']]],['lado','Joystick',[['dir','À esquerda'],['esq','À direita']]],['fio','Botão Cabo',[['segurar','Segurar'],['tocar','Tocar e soltar']]],['bpux','Botão Puxão',[['sim','Mostrar'],['nao','Esconder']]],['vib','Vibração',[['sim','Ligada'],['nao','Desligada']]]]]]:[]),
 ['Imagem',[['graf','Gráficos',[['baixo','Baixo'],['medio','Médio'],['alto','Alto'],['ultra','Ultra']]],['qual','Nitidez',[['auto','Auto'],['baixa','Leve'],['media','Média'],['alta','Alta']]],['clima','Clima',[['auto','Muda'],['limpo','Limpo'],['chuva','Chuva'],['nevoa','Neblina']]],['fps','Quadros',[['nao','Ocultar'],['sim','Mostrar']]]]],
 ['Som',[['musica','Música',[0,1,.05]],['sons','Efeitos',[0,1,.05]],['btsom']]]];
for(const[t,L]of OPTS){const h=document.createElement('h2');h.textContent=t;$('opts').append(h);for(const[k,name,vals]of L){const r=document.createElement('div');r.className='row';
  if(name===undefined){r.innerHTML=`<span id="somdiz" role="status"></span><button class="sec" id="${k}">Testar som</button>`;$('opts').append(r);continue}
  if(typeof vals[0]==='number'){r.innerHTML=`<label for="${k}">${name}</label><input id="${k}" type="range" min="${vals[0]}" max="${vals[1]}" step="${vals[2]}">`;const e=r.lastChild;e.value=opt[k];e.oninput=()=>{opt[k]=+e.value;save();volumes()}}
  else{r.innerHTML=`<span>${name}</span><div class="seg" role="group" aria-label="${name}"></div>`;for(const[v,t]of vals){const b=document.createElement('button');b.textContent=t;b.dataset.k=k;b.dataset.v=v;b.onclick=()=>{opt[k]=v;save();apply()};r.lastChild.append(b)}}if(k==='fio'||k==='bpux')r.id='l'+k;$('opts').append(r)}}

/* ---------- cena ---------- */
const renderer=new T.WebGLRenderer({canvas:$('c'),antialias:true,powerPreference:'high-performance'});renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.18;const POS=new G.Pos(renderer),temPos=POS.ok();
const scene=new T.Scene(),camera=new T.PerspectiveCamera(65,1,.08,900);scene.add(camera);scene.fog=new T.Fog(0xffffff,110,330);
const hemi=new T.HemisphereLight(0xffffff,0x8a7a6a,1.5),sun=new T.DirectionalLight(0xfff0d0,2);scene.add(hemi,sun,sun.target);
sun.shadow.mapSize.set(2048,2048);Object.assign(sun.shadow.camera,{left:-75,right:75,top:75,bottom:-75,near:10,far:330});sun.shadow.bias=-.0006;sun.shadow.normalBias=.12;
const U={uNight:{value:0},uDetail:{value:0},uTop:{value:new T.Color()},uLow:{value:new T.Color()},uSun:{value:V(0,1,0)},uTime:{value:0},uBio:{value:0},uCid:{value:0},uMapa:{value:null},uTel:{value:new T.Vector4()},uAw:{value:new T.Color()},uCalc:{value:new T.Vector4()},uMan:{value:0},uChuva:{value:0},uAb:{value:0}};G.prepara(U);
const CD=()=>CIDADES[opt.bio-5]||null,EST_=()=>opt.bio>4?0:opt.bio;
const sky=new T.Mesh(new T.SphereGeometry(500,32,20),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,fog:false,uniforms:U,
 vertexShader:'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:CEU_F}));sky.renderOrder=-1;sky.frustumCulled=false;scene.add(sky);

const lambert=(o={})=>G.material(o,U),liso=(o={})=>G.material(o,U,true); // liso: para o que se move (a textura ficaria escorregando)
const groundMat=G.registra(new T.MeshStandardMaterial());groundMat.onBeforeCompile=chao(U);
const ground=new T.Mesh(new T.PlaneGeometry(1700,1700),groundMat);ground.rotation.x=-Math.PI/2;ground.receiveShadow=true;ground.frustumCulled=false;scene.add(ground);

const buildMat=G.registra(new T.MeshStandardMaterial());buildMat.onBeforeCompile=fachada(U);

/* ---------- peças repetidas ---------- */
const dummy=new T.Object3D(),col=new T.Color();
// O que é desenhado nos quarteirões em volta do herói também vira corpo sólido. Folhas, luzes, faixas e frisos de parede ficam de fora.
let gravaC=null;const quarto_=a=>Math.abs(Math.sin(a*2))<.02&&Math.abs(Math.cos(a))<.5,reto=a=>Math.abs(Math.sin(a))<.3&&Math.cos(a)>0;
function anota(t,x,y,z,sx,sy,sz,rx,ry,rz){const f=Sol.forma,L=gravaC;
  if(t==='tronco'){L.push(f('c',x,z,.2*sx,.2*sz,y,y+4*sy));return}
  if(t==='carro'||t==='van'){if(t==='van')L.push(f('b',x,z,.93,2.3,y,y+1.85,ry));else L.push(f('b',x,z,.93,2.2,y,y+.97,ry),f('b',x,z+0,.78,1.15,y+.9,y+1.48,ry,.85,.8));return}
  if(t==='palma'){L.push(f('c',x,z,sx*.5,sz*.5,y,y+sy));return}
  if(t==='bola'){if(sx<1||!CD()&&(EST_()!==3||y>3))return;const m=f('e',x,z,sx*.47,sz*.47,Math.max(0,y-sy*.5),y+sy*.48,ry);m.cy=y;m.ry=sy*.48;L.push(m);return}
  if(t==='cupula'){const m=f('e',x,z,sx*.5,sz*.5,y,y+sy);m.cy=y;m.ry=sy;L.push(m);return}
  if(t==='cone'){if(EST_()===2||sx<1.2||!reto(rx)||!reto(rz))return;L.push(f('c',x,z,sx*.5,sz*.5,y-sy/2,y+sy/2,0,.02));return}
  if(!reto(rx)||!reto(rz)){if(!quarto_(rx)&&!quarto_(rz))return;const e=dummy.matrix.elements,A=.5*(Math.abs(e[0])+Math.abs(e[4])+Math.abs(e[8])),B=.5*(Math.abs(e[1])+Math.abs(e[5])+Math.abs(e[9])),D=.5*(Math.abs(e[2])+Math.abs(e[6])+Math.abs(e[10]));if(Math.min(A,B,D)<.09)return;L.push(f('b',x,z,A,D,y-B,y+B));return}
  if(sy<.1||(sy<.3&&y<1)||Math.min(sx,sz)<(sy>.45?.035:.1))return;if(t==='cume'){L.push(f('b',x,z,sx*.52,sz*.52,y-sy/2,y+sy/2,ry,.76));return}const k=t==='pedra'?.97:1;L.push(f(t==='cil'?'c':'b',x,z,sx*.5*k,sz*.5*k,y-sy/2,y+sy/2,ry))}
function assenta(L){const M=new Map();for(const m of L){const c=Math.abs(m.c),q=Math.abs(m.s),A=m.a*c+m.b*q,B=m.a*q+m.b*c,i0=Math.round((m.x-A-.6)/CELL),i1=Math.round((m.x+A+.6)/CELL),j0=Math.round((m.z-B-.6)/CELL),j1=Math.round((m.z+B+.6)/CELL),P=Core.building(Math.round(m.x/CELL),Math.round(m.z/CELL)).partes;
    const sal=m.y0<3?.4:.9,friso=m.y0>3&&Math.min(A,B)<.4&&Math.max(A,B)>2.9&&m.y1-m.y0<1.6;
    if(P.some(p=>{const X=Math.abs(m.x-p.cx),Z=Math.abs(m.z-p.cz);return X+A<=p.hx+sal&&Z+B<=p.hz+sal&&(m.y1<=p.h+.3&&m.y0>=(p.y0||0)-.6||friso&&m.y0<p.h+1&&m.y1>p.h-1)})||Sol.coberta(m,P))continue;
    for(let i=i0;i<=i1;i++)for(let j=j0;j<=j1;j++){const k=i+','+j;let l=M.get(k);if(!l)M.set(k,l=[]);l.push(m)}}
  Core.poeSoltos(M)}
class Pool{constructor(geo,cap,mat=lambert(),shadow=true){this.m=new T.InstancedMesh(geo,mat,cap);this.m.frustumCulled=false;this.m.castShadow=this.m.receiveShadow=shadow;this.m.setColorAt(0,col);this.cap=cap;this.n=0;this.ns=-1;this.m.onBeforeShadow=()=>{if(this.ns>=0)this.m.count=Math.min(this.ns,this.n)};this.m.onAfterShadow=()=>{this.m.count=this.n};scene.add(this.m)}
 begin(){this.n=0;this.ns=-1}
 add(x,y,z,sx,sy,sz,c,rx=0,ry=0,rz=0){if(this.n>=this.cap)return-1;dummy.position.set(x,y,z);dummy.scale.set(sx,sy,sz);dummy.rotation.set(rx,ry,rz);dummy.updateMatrix();if(gravaC&&this.corpo)anota(this.corpo,x,y,z,sx,sy,sz,rx,ry,rz);this.m.setMatrixAt(this.n,dummy.matrix);this.m.setColorAt(this.n,col.set(c));return this.n++}
 end(){this.m.count=this.n;this.m.instanceMatrix.needsUpdate=this.m.instanceColor.needsUpdate=true}}
const CAPB=5200,bGeo=new T.BoxGeometry(1,1,1),aB=new T.InstancedBufferAttribute(new Float32Array(4*CAPB),4),aC=new T.InstancedBufferAttribute(new Float32Array(4*CAPB),4);bGeo.setAttribute('aB',aB);bGeo.setAttribute('aC',aC);
const rocha=(()=>{let g=new T.BoxGeometry(1,1,1,5,9,5);const p=g.attributes.position,h=(a,b,c)=>{const v=Math.sin(a*91.7+b*47.3+c*73.1)*43758.5;return v-Math.floor(v)};for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),q=h(Math.round(x*10),Math.round(y*18),Math.round(z*10)),k=1-(y>.49?.012:.075)*q;p.setX(i,x*k);p.setZ(i,z*k)}g=g.toNonIndexed();g.computeVertexNormals();g.setAttribute('aB',aB);g.setAttribute('aC',aC);return g})();
const casca=(()=>{const g=new T.CylinderGeometry(.5,.5,1,28,3),p=g.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),z=p.getZ(i),l=Math.hypot(x,z);if(l<.01)continue;const a=Math.atan2(z,x),k=.5/((Math.abs(Math.cos(a))**5+Math.abs(Math.sin(a))**5)**.2)*(1-.022*(1+Math.sin(a*14)));p.setX(i,Math.cos(a)*k);p.setZ(i,Math.sin(a)*k)}g.computeVertexNormals();g.setAttribute('aB',aB);g.setAttribute('aC',aC);return g})();
const GB=[bGeo,bGeo,bGeo,rocha,casca];
const P={b:new Pool(bGeo,CAPB,buildMat),box:new Pool(new T.BoxGeometry(1,1,1),26000,lambert({quina:1})),cyl:new Pool(new T.CylinderGeometry(.5,.5,1,8),9000),cone:new Pool(new T.ConeGeometry(.5,1,10),5600),ball:new Pool(new T.IcosahedronGeometry(.5,1),5120),lamp:new Pool(new T.SphereGeometry(.5,7,5),3400,new T.MeshBasicMaterial(),false),placa:new Pool(new T.BoxGeometry(1,1,1),4800,new T.MeshBasicMaterial(),false)};
// árvores com folhas de foto, moitas e letreiros
const folhaMat=G.registra(new T.MeshStandardMaterial({map:G.folhas,alphaTest:.45,side:T.DoubleSide,vertexColors:true,roughness:.75}));folhaMat.onBeforeCompile=q=>{Object.assign(q.uniforms,U);q.fragmentShader=q.fragmentShader.replace('#include <map_fragment>','vec4 fo=texture2D(map,vMapUv);diffuseColor.a*=fo.a*smoothstep(1.4,3.8,length(vViewPosition));float fl=fo.g*3.2;').replace('#include <color_fragment>','#include <color_fragment>\ndiffuseColor.rgb*=fl*mix(vec3(1.),vec3(1.15,1.,.7),clamp(fo.r*2.,0.,1.));').replace('#include <normal_fragment_maps>','normal=normalize(vNormal);').replace('#include <emissivemap_fragment>','totalEmissiveRadiance+=diffuseColor.rgb*uSolC*pow(max(dot(normalize(vFogP),uSun),0.),3.)*.35;')};
P.box.corpo='caixa';P.cyl.corpo='cil';P.ball.corpo='bola';P.cone.corpo='cone';P.telha=new Pool(geoTelha(),5600,matTelha(G,U));P.jan=new Pool(new T.BoxGeometry(1,1,1),7000,matJanela(G,U),false);
{const a=Ob.arvoreGeo(3);P.tn=new Pool(a.tronco,1100,lambert({color:'#ffffff',r:.95,camada:12}));P.fo=new Pool(a.copa,1500,folhaMat);P.tn.corpo='tronco';const p=palmeiraGeo();P.pf=new Pool(p.copa,700,folhaPalma(U));P.pt=new Pool(p.tronco,700,lambert({vertexColors:true,r:.95,camada:12}));P.pc=new Pool(p.coco,700,lambert({r:.7}));P.pt.corpo='palma'}
const folha=(x,y,z,k,c,ry=0,ky=k)=>P.fo.add(x,y-4.15*ky,z,k,ky,k,c,0,ry,0),arvoreReal=(x,y,z,k,c,r)=>{P.tn.add(x,y,z,k,k,k,'#6b5443',0,r*6.3,0);P.fo.add(x,y,z,k,k*(.92+r*.2),k,c,0,r*6.3,0)};
const aR=new T.InstancedBufferAttribute(new Float32Array(4*420),4),letra=G.registra(new T.MeshStandardMaterial({map:Ob.letreiros(),roughness:.45}));letra.onBeforeCompile=q=>{Object.assign(q.uniforms,U);q.vertexShader=q.vertexShader.replace('#include <common>','#include <common>\nattribute vec4 aR;').replace('#include <uv_vertex>','#include <uv_vertex>\nvMapUv=aR.xy+uv*aR.zw;');q.fragmentShader=q.fragmentShader.replace('#include <emissivemap_fragment>','totalEmissiveRadiance+=diffuseColor.rgb*(.05+uNight*1.5);')};
{const g=new T.PlaneGeometry(1,1);g.setAttribute('aR',aR);P.le=new Pool(g,420,letra,false)}
const placaL=(k,x,y,z,w,h,ry)=>{const n=P.le.add(x,y,z,w,h,1,'#ffffff',0,ry,0);if(n>=0)aR.setXYZW(n,...Ob.recorte(k))};
const glowC=document.createElement('canvas');glowC.width=glowC.height=64;{const g=glowC.getContext('2d'),r=g.createRadialGradient(32,32,0,32,32,32);r.addColorStop(0,'rgba(255,215,120,.9)');r.addColorStop(.3,'rgba(255,190,90,.3)');r.addColorStop(1,'rgba(255,170,70,0)');g.fillStyle=r;g.fillRect(0,0,64,64)}
const glowTex=new T.CanvasTexture(glowC);glowTex.colorSpace=T.SRGBColorSpace;
const glowMat=(size,o)=>new T.PointsMaterial({map:glowTex,size,transparent:true,opacity:o,depthWrite:false,blending:T.AdditiveBlending,fog:false});
class Glows{constructor(cap,size){this.g=new T.BufferGeometry();this.a=new T.BufferAttribute(new Float32Array(cap*3),3);this.g.setAttribute('position',this.a);this.m=new T.Points(this.g,glowMat(size,1));this.m.frustumCulled=false;this.n=0;this.cap=cap;scene.add(this.m)}
 add(x,y,z){if(this.n<this.cap)this.a.setXYZ(this.n++,x,y,z)}end(){this.g.setDrawRange(0,this.n);this.a.needsUpdate=true}}
const lampGlow=new Glows(1200,9),litGlow=new Glows(300,16);
/* ---------- carros e pessoas ---------- */
const pinta=(g,c)=>{g=g.index?g.toNonIndexed():g;g.deleteAttribute('uv');const k=new T.Color(c),n=g.attributes.position.count,a=new Float32Array(n*3);for(let i=0;i<n;i++)k.toArray(a,i*3);g.setAttribute('color',new T.BufferAttribute(a,3));return g};
const caixa=(w,h,l,x,y,z,c,topo=1)=>{const g=new T.BoxGeometry(w,h,l,1,1,1),p=g.attributes.position;if(topo!==1)for(let i=0;i<p.count;i++)if(p.getY(i)>0){p.setX(i,p.getX(i)*(topo*.5+.5));p.setZ(i,p.getZ(i)*topo)}g.translate(x,y,z);g.computeVertexNormals();return pinta(g,c)};
const carroGeo=Ob.carro;
const barco=v=>mergeGeometries([caixa(2.1,.9,v?6:4.6,0,.35,0,'#ffffff',.9),caixa(1.7,.1,v?5.4:4,0,.83,0,'#a87c4e'),caixa(1.3,1.1,1.5,0,1.35,.7,'#f2ead8',.9),caixa(1.36,.4,1.3,0,1.5,.7,'#1b2438'),pinta(new T.ConeGeometry(.95,1.5,4).rotateY(Math.PI/4).rotateX(-Math.PI/2).scale(1,.45,1).translate(0,.58,v?-3.6:-2.9),'#ffffff'),pinta(new T.CylinderGeometry(.05,.05,2.4,5).translate(0,2.4,1),'#5b4030')]);
const mato=mergeGeometries([0,1,2,3].map(i=>pinta(new T.TorusGeometry(.72,.07,4,9).rotateX(i*.8).rotateY(i*1.1).translate(0,.8,0),i%2?'#a8793f':'#8a6034')));
const caracol=mergeGeometries([pinta(new T.CapsuleGeometry(.5,2.6,4,8).rotateX(Math.PI/2).scale(1,.65,1).translate(0,.32,0),'#c9a878'),pinta(new T.SphereGeometry(1.15,14,10).scale(.72,1,1).translate(0,1.35,.35),'#ffffff'),pinta(new T.TorusGeometry(.62,.13,5,14).rotateY(Math.PI/2).scale(2.35,1,1).translate(0,1.4,.35),'#6b3f2a'),...[-.2,.2].flatMap(x=>[pinta(new T.CylinderGeometry(.05,.06,.9,5).rotateX(-.35).translate(x,.95,-1.6),'#c9a878'),pinta(new T.SphereGeometry(.12,6,5).translate(x,1.4,-1.77),'#1c1a1a')])]);
const gaivota=(()=>{const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute([0,0,-.25,0,0,.3,1.1,.5,.1, 0,0,.3,0,0,-.25,-1.1,.5,.1],3));g.computeVertexNormals();return g})();
const vc=()=>liso({vertexColors:true}),tintaCarro=pintura(U),vcC=()=>tintaCarro,geoCarro=[carroGeo(false),carroGeo(true)],onibus=mergeGeometries([caixa(2.2,3.9,7,0,2.35,0,'#ffffff',.98),caixa(2.24,.8,6.5,0,1.75,0,'#1b2438'),caixa(2.24,.8,6.5,0,3.35,0,'#1b2438'),caixa(1.8,.7,.1,0,1.8,-3.5,'#1b2438'),caixa(.4,.2,.1,-.7,.8,-3.52,'#fff6d8'),caixa(.4,.2,.1,.7,.8,-3.52,'#fff6d8'),...[-.95,.95].flatMap(x=>[-2.2,2.2].map(z=>pinta(new T.CylinderGeometry(.48,.48,.3,10).rotateZ(Math.PI/2).translate(x,.48,z),'#15171d')))]),GT=[geoCarro,[barco(0),barco(1)],geoCarro,[mato,mato],[caracol,caracol]];
const aves=new Pool(gaivota,16,liso({side:T.DoubleSide}),false);
const parados=geoCarro.map(g=>new Pool(g,200,vcC())),andando=geoCarro.map(g=>new Pool(g,120,vcC()));P.p0=parados[0];P.p1=parados[1];P.p0.corpo='carro';P.p1.corpo='van';
const tronco=new Pool(mergeGeometries([caixa(.44,.56,.25,0,1.16,0,'#ffffff',1),caixa(.36,.16,.23,0,.86,0,'#8a8a90')]),120,vc());
const cabeca=new Pool(mergeGeometries([pinta(new T.IcosahedronGeometry(.15,1).translate(0,1.62,0),'#ffffff'),pinta(new T.CylinderGeometry(.055,.06,.12,6).translate(0,1.46,0),'#ffffff')]),120,vc());
const cabelo=new Pool(new T.SphereGeometry(.165,8,5,0,Math.PI*2,0,1.75),120,liso({r:.7})),membro=new Pool(new T.CylinderGeometry(.062,.05,1,8).translate(0,-.5,0),480,liso());
const sombraC=document.createElement('canvas');sombraC.width=sombraC.height=64;{const g=sombraC.getContext('2d'),r=g.createRadialGradient(32,32,4,32,32,32);r.addColorStop(0,'rgba(0,0,0,.62)');r.addColorStop(.55,'rgba(0,0,0,.34)');r.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=r;g.fillRect(0,0,64,64)}
const sombraM=()=>new T.MeshBasicMaterial({map:new T.CanvasTexture(sombraC),transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2}),plano=new T.PlaneGeometry(1,1).rotateX(-Math.PI/2);
const sombras=new Pool(plano,900,sombraM(),false),sombrasV=new Pool(plano,320,sombraM(),false);
const farol=new Glows(200,3.2),lanternaT=new Glows(200,1.6);lanternaT.m.material.color.set('#ff3a2a');
const TINTA=['#e9e7e1','#23262d','#8d949c','#a3262b','#264f86','#c9ccd0','#3e5a4a','#d9a62e','#5a3a34'],PELE=['#8d5a3c','#c98f68','#e8b892','#5f3b28','#b5794f'],ROUPA=['#3d5a80','#b84a4a','#e0d8c6','#4f7a5b','#2c2f3a','#d08a3c','#7a5b8c','#8fb0c0'],CALCA=['#2a3045','#4a4038','#6b7280','#1f2229'],PELO=['#1c1512','#3a2418','#6b4a2c','#8c8c8c'];
let vidaT=0;const de=(a,h)=>a[Math.min(a.length-1,Math.floor(h*a.length))];
const tinta=(h,tipo)=>{const c=CD();return c?.onibus&&tipo?'#c4202a':c?.taxi&&(h*7.3)%1<c.taxis?c.taxi:de(TINTA,h)};
function desenhaVida(){
  const gr=graf(),det=gr>1,Rc=[90,115,140,165][gr]*(nivel>1?.7:1),Rp=[42,50,62,72][gr]*(nivel>1?.7:1),n=U.uNight.value;
  for(const p of[...andando,tronco,cabeca,cabelo,membro,sombrasV])p.begin();farol.n=lanternaT.n=0;
  for(const c of Vida.carros(pos.x,pos.z,vidaT,Rc)){const yw=Math.atan2(-c.dx,-c.dz);{const bi=EST_(),rola=vidaT*6;if(bi===3)andando[0].add(c.x,Math.abs(Math.sin(vidaT*3+c.h*50))*.6,c.z,1.1,1.1,1.1,'#ffffff',0,rola*.2+c.h*9,0);else andando[c.tipo].add(c.x,bi===1?-.12+Math.sin(vidaT*1.6+c.h*50)*.09:bi?0:Math.sin(vidaT*9+c.h*50)*.012,c.z,1,1,1,bi===4?de(['#b5653f','#8f6fb0','#4f8f8a','#c9973f'],c.h):tinta(c.h,c.tipo),bi===1?Math.sin(vidaT*1.3+c.h*30)*.03:0,yw)}sombrasV.add(c.x,.05,c.z,2.7,1,5.6,'#ffffff',0,yw);
    if(n>.03&&EST_()<3)for(const e of[-.62,.62]){farol.add(c.x+c.dx*2.3+c.dz*e,.78,c.z+c.dz*2.3-c.dx*e);lanternaT.add(c.x-c.dx*2.35+c.dz*e,.78,c.z-c.dz*2.35-c.dx*e)}}
  for(const c of Vida.longe.values()){const a=vidaT-c.t;if(a<Bichos.VOO){const k=Math.min(1,(Bichos.VOO-a)*3);andando[c.tipo].add(c.x,c.y+.6*Math.abs(Math.sin(c.g)),c.z,k,k,k,tinta(c.h,c.tipo),c.vy?c.g:Math.round(c.g/Math.PI/2)*Math.PI*2,c.yw+c.g*.3)}}
  if(pos.y<75)for(const p of Vida.pessoas(pos.x,pos.z,vidaT,Rp,det?6:4)){const yw=Math.atan2(-p.dx,-p.dz),k=p.alt,sw=Math.sin(p.passo)*(p.medo?.85:.5),b=Math.abs(Math.cos(p.passo))*.03+p.pulo,rx=-p.dz,rz=p.dx,ola=!p.medo&&Math.hypot(p.x-pos.x,p.z-pos.z)<13&&p.h(8)<.6,ro=de(ROUPA,p.h(4)),ca=de(CALCA,p.h(5)),pe=de(PELE,p.h(6));
    tronco.add(p.x,b,p.z,k,k,k,ro,0,yw);cabeca.add(p.x,b,p.z,k,k,k,pe,0,yw);cabelo.add(p.x-p.dx*.02,b+1.645*k,p.z-p.dz*.02,k,k*(1+p.h(7)*.25),k,de(PELO,p.h(9)),0,yw);
    for(const e of[1,-1]){membro.add(p.x+rx*.11*e*k,b+.86*k,p.z+rz*.11*e*k,1.25*k,.84*k,1.25*k,ca,sw*e,yw);
      if(p.medo)membro.add(p.x+rx*.26*e*k,b+1.4*k,p.z+rz*.26*e*k,k,.58*k,k,ro,Math.sin(vidaT*22+e)*.35,yw,(Math.PI-.5+Math.sin(vidaT*17+e)*.25)*e);else if(ola&&e>0)membro.add(p.x+rx*.26*k,b+1.4*k,p.z+rz*.26*k,k,.58*k,k,ro,0,yw,Math.PI-.45+Math.sin(vidaT*9)*.3);else membro.add(p.x+rx*.26*e*k,b+1.4*k,p.z+rz*.26*e*k,k,.58*k,k,ro,-sw*e*.8,yw)}
    sombrasV.add(p.x,.05,p.z,1,1,1,'#ffffff')}
  moveBonde();aves.begin();if(opt.bio===1||opt.bio===5||opt.bio===7)for(let e=0;e<14;e++){const a=vidaT*(.18+e*.012)+e*2.1,rr=18+e*4.5;aves.add(pos.x+Math.cos(a)*rr,38+e*2.6+Math.sin(vidaT*.7+e)*3,pos.z+Math.sin(a)*rr,1.3,.5+Math.sin(vidaT*7+e*2)*1.1,1.3,'#f6f7f4',0,-a,0)}aves.end();
  if(opt.cam!=='olhos'){const y=Core.piso(pos.x,pos.z,pos.y-HALF*s.k+.6),a=pos.y-HALF*s.k-y;if(a>-.3&&a<25){const z=(1.3+a*.06)*kv;sombrasV.add(pos.x,y+.07,pos.z,z,1,z,'#ffffff')}}
  for(const p of[...andando,tronco,cabeca,cabelo,membro,sombrasV])p.end();farol.end();lanternaT.end();farol.m.visible=lanternaT.m.visible=n>.03;farol.m.material.opacity=n*(CFG().pos?.4:1);lanternaT.m.material.opacity=n}
const PALB=[null,[['#777777'],['#777777'],['#777777']],[['#8a5a3c','#a8794f','#c9b79a'],['#6d5a4c','#97806a','#b5a48c'],['#8f4a3a','#7d8794','#b89a74']],[['#c06a3a'],['#c06a3a'],['#c06a3a']],[['#5a3b22'],['#5a3b22'],['#5a3b22']]];
const PAL=[['#d9785f','#e0a15e','#c9626b','#c9a184'],['#5d7f99','#7a8fa3','#4f6f86','#8c9aa0'],['#7fae8b','#d8c79a','#a3b77c','#6f9f9a']],CLOTH=['#fff3d8','#7fb7c9','#e5a13c','#c9626b'];
// cenário próprio de cada bioma
function enfeite(bio,q,far,det,R){
  const{h,d}=q,{box,cyl,cone,ball,lamp}=P,t0=q.topo;let{cx,cz,hx,hz}=q;const tx=t0.cx,tz=t0.cz,tw=t0.hx,td=t0.hz;
  const pinheiro=(x,y,z,k)=>{cyl.add(x,y+.7*k,z,.4*k,1.5*k,.4*k,'#5b4030');for(let a=0;a<3;a++){cone.add(x,y+(2+a*1.15)*k,z,(3-a*.75)*k,1.9*k,(3-a*.75)*k,'#2f5d4a');cone.add(x,y+(2.38+a*1.15)*k,z,(1.9-a*.5)*k,1.18*k,(1.9-a*.5)*k,'#f2f8ff')}};
  if(bio===1&&far<=3){for(let e=0;e<6;e++){const a=(R(80+e)-.5)*22,sg=e%2?1:-1,x=e<3?cx+a:cx+sg*15.7,z=e<3?cz+sg*15.7:cz+a;if(R(90+e)<.5)cyl.add(x,.55,z,.8,1.1,.8,['#2f6f8a','#b5482f','#d9a62e'][e%3]);else{box.add(x,.5,z,1.1,1,1.1,'#a87c4e',0,R(100+e));if(R(105+e)<.5)box.add(x,1.4,z,.8,.8,.8,'#8f6840',0,R(108+e))}}
    for(let e=0;e<8;e++){const a=(Math.floor(e/2)-1.5)*8,sg=e%2?1:-1;cyl.add(cx+a,.4,cz+sg*16.7,.35,.8,.35,'#2d3238');cyl.add(cx+sg*16.7,.4,cz+a,.35,.8,.35,'#2d3238')}}
  if(bio===2){if(d===1&&far<=4)for(let e=0;e<4;e++)pinheiro(tx+(R(50+e)*2-1)*(tw-3),h,tz+(R(60+e)*2-1)*(td-3),.8+R(70+e)*.7);
    if(far<=3)for(let e=0;e<6;e++)if(R(80+e)<.7){const a=(Math.floor(e/2)-1)*9+2,sg=e%2?1:-1;pinheiro(e<3?cx+a:cx+sg*15.5,0,e<3?cz+sg*15.5:cz+a,.8+R(120+e)*.4)}
    if(far<=4){box.add(tx-tw*.4,h+1.4,tz+td*.3,1.6,2.8,1.6,'#7a4a3c');box.add(tx-tw*.4,h+2.95,tz+td*.3,1.9,.4,1.9,'#f3f8ff')}}
  if(bio===3){if(far<=3)for(const w of q.strands){const x=w.ax==='x',L=w.q-w.p,y=w.a.y+1.5;for(let e=0;e<12;e++){const t=w.p+(e+.5)*L/12,c=Math.pow((e-5.5)/6,2)*.9;box.add(x?t:cx,y+c,x?cz:t,x?L/16:1.7,.12,x?1.7:L/16,'#8a5a34')}for(const g of[-.85,.85])cyl.add(x?(w.p+w.q)/2:cx+g,y+1.2,x?cz+g:(w.p+w.q)/2,.07,L,.07,'#c9a06a',x?0:Math.PI/2,0,x?Math.PI/2:0)}
    if(far<=3)for(let e=0;e<7;e++){const a=(R(80+e)-.5)*30,sg=e%2?1:-1,x=e<4?cx+a:cx+sg*15.8,z=e<4?cz+sg*15.8:cz+a,k=.7+R(90+e)*.7;if(R(100+e)<.55){cyl.add(x,1.5*k,z,.6*k,3*k,.6*k,'#4f7a45');ball.add(x,3*k,z,.6*k,.6*k,.6*k,'#4f7a45');for(const g of[-1,1]){cyl.add(x+g*.55*k,(1.5+g*.25)*k,z,.32*k,.9*k,.32*k,'#5b8a4f',0,0,Math.PI/2);cyl.add(x+g*.95*k,(2+g*.25)*k,z,.32*k,1.1*k,.32*k,'#5b8a4f')}}else ball.add(x,.3*k,z,2*k,1.2*k,1.6*k,'#a8552f')}
    if(far<=4)for(let e=0;e<3;e++)ball.add(tx+(R(50+e)*2-1)*(tw-3),h+.4,tz+(R(60+e)*2-1)*(td-3),2.6,1.8,2.2,'#b8663a')}
  if(bio===4){const n=far<=3?12:far<=5?7:4;for(let e=0;e<n;e++){const a=(e+R(50+e)*.6)/n*Math.PI*2,k=(far>5?9:5.5)+R(60+e)*3.5;ball.add(cx+Math.cos(a)*(hx+1.4),h-1.6-R(70+e)*2.5,cz+Math.sin(a)*(hz+1.4),k,k*.62,k,['#3f7a3a','#5a9440','#2f6636'][e%3])}
    const cog=(x,y,z,k,c)=>{cyl.add(x,y+.8*k,z,.45*k,1.6*k,.45*k,'#e8dcc4');ball.add(x,y+1.65*k,z,2*k,1.1*k,2*k,c);lamp.add(x,y+1.35*k,z,1.5*k,.4*k,1.5*k,'#bff5e6');lampGlow.add(x,y+1.4*k,z)};
    if(far<=3){for(let e=0;e<3;e++)cog(cx+(R(80+e)*2-1)*(hx-4),h,cz+(R(85+e)*2-1)*(hz-4),.7+R(90+e)*.9,['#c9503f','#d98a3a','#7d5bb0'][e]);for(let e=0;e<4;e++){const sx=e&1?1:-1,sz=e&2?1:-1;cog(cx+sx*16,0,cz+sz*16,1.3+R(95+e)*.9,['#c9503f','#7d5bb0','#d98a3a','#3f9aa0'][e])}
      for(let e=0;e<10;e++){const a=(R(100+e)-.5)*30,sg=e%2?1:-1,x=e<5?cx+a:cx+sg*(15.5+R(130+e)*2),z=e<5?cz+sg*(15.5+R(130+e)*2):cz+a;cone.add(x,.5,z,1.6,1.1+R(120+e),1.6,e%2?'#4f8f3c':'#3a7038',Math.PI*.04,R(e+140)*6)}}}
}
const lugar3d=criaLugares({P,Pool,G,U,lampGlow,sombras,arvoreReal,liso,lambert});P.pedra.corpo='pedra';P.cume.corpo='cume';P.cl.corpo='cil';P.cupula.corpo='cupula';
/* ---------- cidades famosas ---------- */
function arvore(tipo,x,y,z,v,r){const{cyl,cone,ball}=P;
  if(tipo==='palma'){const h=(5+r*3)*v;P.pt.add(x,y,z,.40,h,.40,'#8d7a62',0,r*6,0);P.pf.add(x,y+h-.06,z,v,v,v,r<.5?'#5c8f34':'#6d9a3a',0,r*20,0);P.pc.add(x,y+h-.05,z,v,v,v,r<.6?'#6f7a2c':'#7a5a34',0,r*9,0);return}
  const c=tipo==='cereja'?['#f7b6cf','#fbd0e0','#ee9cbd']:tipo==='ipe'?(r<.45?['#f2c12e','#f7d35a','#e0ab1f']:r<.7?['#d678b8','#e39acb','#c062a4']:['#4f8a55','#639c5c','#457a4c']):['#5c8a3a','#6f9a44','#4a7732'];
  arvoreReal(x,y,z,v*(.95+r*.25),c[Math.floor(r*2.99)],r)}
function enfeiteCidade(cd,q,far,R){const{box,cyl,cone,ball,lamp}=P,{cx,cz,hx,hz,h}=q;
  if(cd.neon&&far<=4)for(let e=0;e<5;e++){const g=e%4,t=(R(150+e)-.5)*14,a=5+R(155+e)*4,y=8+R(160+e)*8,o=.9,x=g<2?cx+(g?1:-1)*(hx+o):cx+t,z=g<2?cz+t:cz+(g>2?1:-1)*(hz+o);P.placa.add(x,y,z,g<2?1.9:.4,a,g<2?.4:1.9,de(['#ff4f7b','#37c8ff','#ffd13d','#6cf08a','#b06bff','#ff7a3d'],R(165+e)));for(let f=0;f<Math.floor(a/1.7);f++)P.placa.add(x,y-a/2+1.2+f*1.7,z,g<2?1.1:.5,.9,g<2?.5:1.1,'#fffbe8')}
  if(cd.mansarda){for(let e=0;e<4;e++){const x=cx+(e&1?1:-1)*(hx-1.6),z=cz+(R(170+e)-.5)*hz;box.add(x,h+1.2,z,1,2.4,2.6,'#c9a68c');for(const o of[-.7,0,.7])cyl.add(x,h+2.7,z+o,.35,.7,.35,'#b8613c')}}
  if(cd.onibus&&far<=2&&R(175)<.5){const x=cx+15.9,z=cz+6;box.add(x,1.3,z,.9,2.6,.9,'#c4202a');box.add(x,1.5,z,.94,1.7,.6,'#bcd4e0')}
  if(!cd.mansarda&&!cd.neon&&R(180)<.3&&far<=4)for(let e=0;e<4;e++)arvore('copa',cx+(R(181+e)-.5)*hx*1.4,h,cz+(R(185+e)-.5)*hz*1.4,.7,.9)}
const MATO={'Cristo Redentor':60,'Pão de Açúcar':18,'Estátua do Padre Cícero':27}; // até onde o mato sobe em cada morro
function terrenoAberto(q,far,det,R,cd,dark){const{box,cyl,cone,ball,lamp}=P,{cx,cz,t}=q;
  if(q.postes)for(const p of q.postes){cyl.add(p.x,13.5,p.z,.4,27,.4,dark);cone.add(p.x,.6,p.z,1.1,1.2,1.1,dark);lamp.add(p.x,27,p.z,.9,.9,.9,'#ffd34d');lampGlow.add(p.x,27,p.z)}
  if(q.marco){if(q.marco.n===1&&t===5&&far<=3)for(let e=0;e<4;e++){const x=cx+(e&1?1:-1)*16.2,z=cz+(e&2?1:-1)*16.2;cyl.add(x,2.4,z,.18,4.8,.18,dark);lamp.add(x,4.9,z,.55,.55,.55,'#ffe0a0');lampGlow.add(x,4.9,z)}
    if((t===3||t===6)&&far<=4)for(let e=0;e<(MATO[q.marco.nome]?26:14);e++){const x=cx+(R(200+e)*2-1)*(t===6?19:15.5),z=cz+(R(220+e)*2-1)*(t===6?19:15.5),y=Core.piso(x,z,90),m=q.marco.nome;if(q.partes.some(p=>p.y0<8&&p.h>(MATO[m]?1e3:0)&&Math.abs(x-p.cx)<p.hx+1.6&&Math.abs(z-p.cz)<p.hz+1.6))continue;
      if(MATO[m]){if(y>MATO[m]||q.partes.some(p=>p.h>y+1&&Math.abs(x-p.cx)<p.hx+.6&&Math.abs(z-p.cz)<p.hz+.6))continue;const k=2.6+R(240+e)*3;ball.add(x,y+k*.25,z,k,k*.9,k,['#3f7a3a','#4f8a42','#5f9a4c'][e%3])}else arvore(cd.arv,x,0,z,.9+R(240+e)*.4,R(260+e))}
    return}
  if(t===6||t===3){if(far<=5)for(let e=0;e<(far<=3?13:6);e++){const w=t===6?20:14,x=cx+(R(200+e)*2-1)*w,z=cz+(R(220+e)*2-1)*w;if(Math.min(Math.abs(x-cx),Math.abs(z-cz))<2.6)continue;const v=1+R(240+e)*.7;arvore(opt.bio===8&&e%3?'copa':cd.arv,x,0,z,v,R(260+e));if(far<=3)sombras.add(x,.045,z,4*v,1,4*v,'#ffffff')}}
  if(t===4&&far<=4){for(let e=0;e<6;e++){const a=(e-2.5)*5.4;arvore('palma',cx+a,0,cz-13.4+R(200+e)*.6,1,R(210+e));}
    if(far<=3)for(let e=0;e<9;e++){const x=cx+(R(220+e)*2-1)*14,z=cz-8+R(230+e)*22,c=['#e8453f','#f2c53d','#3a7fc4','#ffffff','#3f9a5f'][e%5];cyl.add(x,1.1,z,.08,2.2,.08,'#f4efe2');cone.add(x,2.3,z,2.6,.7,2.6,c);box.add(x+1.5,.18,z,.8,.12,1.9,['#ffffff','#e8453f','#6fb0c4'][e%3])}}
  if((t===2||t===1)&&far<=5&&R(200)<(t===1?.5:.4)){const x=cx+(R(201)-.5)*12,z=cz+(R(202)-.5)*12,a=R(203)*3,c=['#ffffff','#c9502f','#2f6f8a','#e8c35a'][Math.floor(R(204)*4)];box.add(x,.5,z,2.4,1.1,7,c,0,a);box.add(x,1.5,z,1.7,1.2,2.6,'#f4efe2',0,a);if(t===2&&!cd.rio)cone.add(x,5,z,.25,8,4.4,'#fbf8ff',0,a)}}
// Monumentos: a lista de peças vira uma malha só, com luzes à noite.
const marcoMat=G.registra(new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.72}));marcoMat.onBeforeCompile=q=>{Object.assign(q.uniforms,U);
 q.vertexShader=q.vertexShader.replace('#include <common>','#include <common>\nattribute float aK;varying float vK;varying vec3 vO,vM;').replace('#include <begin_vertex>','#include <begin_vertex>\nvK=aK;vO=position;vM=normal;');
 q.fragmentShader=q.fragmentShader.replace('#include <common>',`#include <common>
 varying float vK;varying vec3 vO,vM;
 ${G.TEXG}${G.TRI}
 float mh(vec2 p){return fract(sin(dot(p,vec2(12.98,78.23)))*43758.5);}float mn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mh(i),mh(i+vec2(1,0)),f.x),mix(mh(i+vec2(0,1)),mh(i+1.),f.x),f.y);}`)
 .replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
 {float k=floor(vK+.5);if(k!=1.&&k!=4.){float cl=max(diffuseColor.r,max(diffuseColor.g,diffuseColor.b));veste(vO,vM,k==3.?11.:k==2.?(cl>.45?4.:2.):cl>.5?5.:materia(diffuseColor.rgb),k==3.?.12:.3,diffuseColor.rgb,roughnessFactor,normal);}float u=abs(vM.x)>abs(vM.z)?vO.z:vO.x,y=vO.y,pw=fwidth(u)+fwidth(y),lado=step(abs(vM.y),.6);vec3 c0=diffuseColor.rgb;
 if(k==1.)totalEmissiveRadiance+=c0*uNight*.95;
 else if(k==2.&&lado>.5){vec2 g=vec2(u/2.5,y/3.4),f=abs(fract(g)-.5);vec2 fc=(fract(g)-.5)*vec2(2.5,3.4),af=abs(fc);float per=1.-smoothstep(.04,.35,pw),w=smoothstep(.31,.27,f.x)*smoothstep(.36,.32,f.y),q=mh(floor(g)+floor(vM.xz*3.+.5));vec3 c1=diffuseColor.rgb;w=mix(w,.42,smoothstep(.5,1.6,pw));
  
  // moldura e peitoril de pedra, sombra da verga, caixilho, cortina e vidro que reflete
  float mol=smoothstep(.98,.94,af.x)*smoothstep(1.43,1.39,af.y)*(1.-w),pei=step(af.x,1.02)*step(-1.5,fc.y)*step(fc.y,-1.22),cai=max(smoothstep(.05,.03,af.x),smoothstep(.05,.03,abs(fc.y-.42)))*w,so=smoothstep(.62,1.15,fc.y)*w,co=step(q,.62)*w*step(.30+.35*fract(q*7.),af.x);
  c1*=mix(1.,1.16,mol*per);c1*=mix(1.,1.25,pei*per);c1*=1.-.38*per*step(af.x,1.)*smoothstep(-2.0,-1.5,fc.y)*step(fc.y,-1.5);
  vec3 vi=mix(vec3(.022,.030,.040),mix(uLow,uTop,.6)*.30,.35+.45*smoothstep(-1.2,1.2,fc.y+(q-.5)*2.));vi=mix(vi,vec3(.34,.30,.24)*(.8+.2*sin(fc.x*38.)),co*.75*per);vi*=1.-.6*so*per;vi=mix(vi,vec3(.42,.40,.36),cai*per);
  diffuseColor.rgb=mix(c1,mix(mix(c0,vi,.6),vi,per),w);roughnessFactor=mix(roughnessFactor,mix(.12,.5,max(cai,co*.4)),w);normal=normalize(mix(normal,normalize(vNormal),w));totalEmissiveRadiance+=vec3(1.,.74,.38)*w*step(q,.5)*uNight*.85;}
 else if(k==3.){float n=mn(vO.xz*.22+y*.1)*.6+mn(vec2(u*.5,y*.35))*.4;diffuseColor.rgb*=.72+.55*n;if(lado>.5){diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.20,.16,.13),smoothstep(.45,.75,mn(vec2(u*.35,y*.08)))*.65);}else diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.12,.24,.06),.55);}
 else if(k==4.){if(lado>.5){float a=abs(fract((u+y)/3.)-.5),b=abs(fract((u-y)/3.)-.5),c=abs(fract(y/3.)-.5),m=max(max(a,b),c);float lim=mix(.36,.30,smoothstep(.2,.8,pw));if(m<lim)discard;}totalEmissiveRadiance+=c0*vec3(1.9,1.35,.7)*uNight*.8;}
 else if(k==5.&&lado>.5)diffuseColor.rgb*=mix(.62+.38*step(.4,fract(y/3.2)),.85,smoothstep(.6,2.,pw));
 if(k!=1.)totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.,.86,.62)*uNight*.26;}`)};
function pecaGeo(p){let g;const c=p.c;
  if(p.f==='b'){g=new T.BoxGeometry(p.w,p.h,p.d);if(p.q||p.qx){const a=g.attributes.position;for(let i=0;i<a.count;i++)if(a.getY(i)>0){a.setX(i,a.getX(i)*(p.q||p.qx));a.setZ(i,a.getZ(i)*(p.q||p.qz))}g.computeVertexNormals()}g.translate(p.x,p.y+p.h/2,p.z)}
  else if(p.f==='c'){g=new T.CylinderGeometry(p.t,p.r,p.h,p.n||(p.r<1?7:18));if(p.rx)g.rotateX(Math.PI/2);if(p.rz)g.rotateZ(Math.PI/2);if(p.ry)g.rotateY(p.ry);g.translate(p.x,p.y+(p.rx||p.rz?0:p.h/2),p.z)}
  else if(p.f==='e'){g=p.m?new T.SphereGeometry(1,22,9,0,Math.PI*2,p.m>0?0:Math.PI/2,Math.PI/2):new T.SphereGeometry(1,12,9);g.scale(p.a,p.b,p.d);g.translate(p.x,p.y,p.z)}
  else if(p.f==='m'){g=new T.CylinderGeometry(1,1,p.h,28,4);const a=g.attributes.position;for(let i=0;i<a.count;i++){const X=a.getX(i),Z=a.getZ(i),l=Math.hypot(X,Z);if(l<.01)continue;const u=Math.abs(X/l),v=Math.abs(Z/l),t=Math.atan2(Z,X),yy=a.getY(i)/p.h,r=p.w*Math.min(.5/Math.max(u,v),.046/(.06*u+.04*v),.046/(.04*u+.06*v))+(yy<.49?Math.sin(t*5+p.n*2+yy*6)*.45+Math.sin(t*11-p.n+yy*9)*.35+.3:0);a.setX(i,X/l*r);a.setZ(i,Z/l*r)}g.computeVertexNormals();g.translate(p.x,p.y+p.h/2,p.z)}
  else if(p.f==='l'){const a=V(p.x,p.y,p.z),d=V(p.X,p.Y,p.Z).sub(a),l=d.length();g=new T.CylinderGeometry(p.r,p.r,l,p.r<.3?4:7).applyQuaternion(new T.Quaternion().setFromUnitVectors(UP,d.normalize()));a.addScaledVector(d,l/2);g.translate(a.x,a.y,a.z)}
  else if(p.f==='a'){g=new T.TorusGeometry(p.r,p.t,6,p.t2?40:14,p.t2?Math.PI*2:Math.PI);if(p.rx){g=new T.TorusGeometry(p.r,p.t,6,40).rotateX(Math.PI/2);if(p.rz)g.rotateZ(p.rz)}if(p.ry)g.rotateY(Math.PI/2);g.translate(p.x,p.y,p.z)}
  else{g=new T.LatheGeometry(p.p.map(a=>new T.Vector2(a[0],a[1])),40);g.translate(p.x,p.y,p.z)}
  g=pinta(g,c);const n=g.attributes.position.count,k=new Float32Array(n).fill(p.k||0);g.setAttribute('aK',new T.BufferAttribute(k,1));return g}
const marcosG=new T.Group();scene.add(marcosG);const mapaTex=new T.DataTexture(new Uint8Array(64*64),64,64,T.RedFormat);mapaTex.minFilter=mapaTex.magFilter=T.NearestFilter;mapaTex.unpackAlignment=1;U.uMapa.value=mapaTex;
const marcoGeo=new Map();
// Teleférico: cabos e cabines que vão e voltam entre as duas estações. É só cenário.
const cabineG=mergeGeometries([caixa(1.9,1.5,1.7,0,-3,0,'#ffffff',.9),caixa(1.94,.75,1.3,0,-2.8,0,'#1f3040',.92),caixa(1.3,.75,1.74,0,-2.8,0,'#1f3040',.92),caixa(.1,2.3,.1,0,-1.1,0,'#6b7278')]),cabines=new Pool(cabineG,24,liso({vertexColors:true,r:.35}));let bonde=null;
function montaBonde(c){bonde=null;cabines.begin();cabines.end();if(!c?.bonde)return;const P0=a=>V(a[0]*CELL+a[2],a[3],a[1]*CELL+a[4]),a=P0(c.bonde.de),b=P0(c.bonde.ate),d=b.clone().sub(a),l=Math.hypot(d.x,d.z),n=V(-d.z/l,0,d.x/l),pt=(t,e)=>a.clone().addScaledVector(d,t).addScaledVector(n,e*2.2).setY(a.y+d.y*t+Math.sin(t*Math.PI)*9);
  const G_=[];for(const e of[-1,1]){const g=new T.TubeGeometry(new T.CatmullRomCurve3(Array.from({length:13},(_,i)=>pt(i/12,e))),40,.07,5);G_.push(pinta(g,'#3a4046'))}
  for(const t of[.3,.62]){const p=pt(t,0),h=p.y;G_.push(pinta(new T.CylinderGeometry(.45,.8,h,10).translate(p.x,h/2,p.z),'#d9dcd8'),pinta(new T.BoxGeometry(6,.5,.7).rotateY(-Math.atan2(n.z,n.x)).translate(p.x,h+.1,p.z),'#c9cfcc'))}
  const m=new T.Mesh(mergeGeometries(G_),liso({vertexColors:true}));m.castShadow=true;marcosG.add(m);bonde={pt,n:c.bonde.n*2,ry:-Math.atan2(d.z,d.x)}}
function moveBonde(){if(!bonde)return;cabines.begin();for(let i=0;i<bonde.n;i++){const u=((i/bonde.n+vidaT*.011)%1)*2,p=u<1?bonde.pt(u,1):bonde.pt(2-u,-1);cabines.add(p.x,p.y,p.z,1,1,1,['#f0f2f0','#e8b23a','#2f7fb0'][i%3],0,bonde.ry,Math.sin(vidaT*1.3+i)*.04)}cabines.end()}
function montaCidade(){marcosG.clear();const c=CD();U.uCid.value=c?opt.bio-4:0;U.uMan.value=c?.mansarda||0;U.uAb.value=+(!!c||opt.bio===0);if(!c&&opt.bio)return;
  for(let j=0;j<64;j++)for(let i=0;i<64;i++)mapaTex.image.data[j*64+i]=Core.terreno(i-32,j-32);mapaTex.needsUpdate=true;U.uCalc.value.set(0,0,0,0);montaBonde(c);if(!c)return;
  col.set(c.tel[0]);U.uTel.value.set(col.r,col.g,col.b,c.tel[1]);U.uAw.value.set(c.aw);if(c.calc){col.set(c.calc[0]);U.uCalc.value.set(col.r,col.g,col.b,c.calc[1])}else U.uCalc.value.set(0,0,0,0);
  for(const m of c.marcos){let g=marcoGeo.get(m);if(!g){g=mergeGeometries(m.pecas.filter(p=>p.v!==0).map(pecaGeo));marcoGeo.set(m,g)}const o=(m.n-1)/2*CELL,q=new T.Mesh(g,marcoMat);q.position.set(m.i*CELL+o,0,m.j*CELL+o);q.castShadow=q.receiveShadow=true;marcosG.add(q)}}
// Andares vazados: pilares, teto e uma faixa de luz que mostra o caminho. Salas secretas: só uma lanterna dourada na porta.
const BIO_VAO=['#d9c7a2','#5a4236','#c9d6e6','#a9673f','#5b4227'];
function desenhaVao(q,far,cor,dark){const{box,placa,lamp}=P,{cx,cz,hx,hz,vao:v}=q,t=v.y+v.g,cd=CD(),pc=cd?cor:BIO_VAO[EST_()]||cor;if(far>5)return;
  for(const p of q.partes.slice(2))if(!p.fina&&!(q.sala&&EST_()<3))box.add(p.cx,(p.y0+p.h)/2,p.cz,p.hx*2,p.h-p.y0,p.hz*2,pc);
  box.add(cx,v.y+.03,cz,hx*2-.1,.06,hz*2-.1,q.sala?'#8a5a3a':'#8f887c');
  if(!q.sala){const c=v.tipo==='atalho'?'#7ff0dc':'#ffd58a';for(const e of[-1,1]){placa.add(cx+e*(hx-.3),t-.12,cz,.35,.12,hz*1.3,c);placa.add(cx,t-.12,cz+e*(hz-.3),hx*1.3,.12,.35,c)}
    if(far<=3)for(const a of[-1,1])for(const c of[-1,1]){box.add(cx+a*(hx-3),v.y+.25,cz+c*(hz-6.6),1.2,.5,3.6,'#a07a4a')}return}
  const S=q.sala,{dx,dz}=S,X=(a,l)=>dx?dx*a:l,Z=(a,l)=>dx?l:dz*a,A=dx?hx:hz,B=(a,l,y,sa,sy,sl,c,o=box)=>o.add(cx+X(a,l),v.y+y,cz+Z(a,l),dx?sa:sl,sy,dx?sl:sa,c);
  lamp.add(cx+X(A+.35,3),v.y+3.2,cz+Z(A+.35,3),.7,.9,.7,'#ffcf5a');lampGlow.add(cx+X(A+.35,3),v.y+3.2,cz+Z(A+.35,3));if(far>2)return;
  for(const e of[-1,1])B(-2.1,e*3.97,v.g/2,A*2-4.3,v.g,.1,'#7a6a58');B(-A+4.03,0,v.g/2,.1,v.g,8,'#7a6a58');
  B(-1,0,v.g-.1,A*1.4,.1,.5,'#ffe2a0',placa);B(0,0,.1,A*1.5,.05,3.4,'#8c2f3a'); // luz e tapete
  for(let k=0;k<4;k++)for(const e of[-1,1]){const a=-A+6+k*4;B(a,e*3.6,2,2.6,4,.7,'#5a3a24');for(let y=0;y<3;y++)B(a,e*3.2,1+y*1.2,2.2,.7,.3,['#c9543f','#3f7fa8','#d9b04a','#4f8a5a'][(k+y+(e>0?1:0))%4])}
  B(-A+5.2,0,.55,1.6,1.1,1.6,'#6b4a35');B(-A+5.2,0,1.15,1.9,.12,1.9,'#d9b04a')}
// Correntes de ar: até doze colunas por perto, com riscos subindo. Um só desenho.
const ventoM=(()=>{const g=new T.CylinderGeometry(Core.CORR_R,Core.CORR_R*.8,Core.CORR_H,14,1,true),m=new T.InstancedMesh(g,new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,fog:false,uniforms:U,
  vertexShader:'varying vec2 vU;varying float vD;void main(){vU=uv;vec4 p=modelViewMatrix*instanceMatrix*vec4(position,1.);vD=-p.z;gl_Position=projectionMatrix*p;}',
  fragmentShader:'varying vec2 vU;varying float vD;uniform float uTime,uNight;void main(){float c=floor(vU.x*22.),h=fract(sin(c*91.7)*437.5),y=fract(vU.y*3.-uTime*(.35+h*.3)+h*7.),a=smoothstep(0.,.12,y)*smoothstep(.34,.12,y)*smoothstep(.5,.1,abs(fract(vU.x*22.)-.5));a*=smoothstep(0.,.03,vU.y)*smoothstep(1.,.7,vU.y)*smoothstep(4.,12.,vD)*smoothstep(260.,120.,vD);gl_FragColor=vec4(mix(vec3(.95,1.,1.),vec3(.30,.50,.62),uNight),a*.26);}'}),12);m.frustumCulled=false;m.count=0;m.renderOrder=2;scene.add(m);return m})();
function poeVento(ci,cj){const L=[];if(opt.heroi==='parafuso'||opt.heroi==='dobra')for(let i=ci-6;i<ci+6;i++)for(let j=cj-6;j<cj+6;j++)if(Core.temCorrente(i,j))L.push([Math.hypot(i+.5-ci,j+.5-cj),i,j]);L.sort((a,b)=>a[0]-b[0]);const m=new T.Matrix4();ventoM.count=Math.min(12,L.length);for(let k=0;k<ventoM.count;k++)ventoM.setMatrixAt(k,m.makeTranslation(L[k][1]*CELL+22,Core.CORR_H/2,L[k][2]*CELL+22));ventoM.instanceMatrix.needsUpdate=true}
const casario=criaCasario({P,arvore,parados,placaL,lampGlow,sombras,tinta});
const{estilo:estiloDe,urbano,praca,viaduto}=criaUrbano({P,folha,arvoreReal,placaL,lampGlow,sombras});
// do mais perto ao mais longe: o que está na frente já esconde o resto, e a placa de vídeo pula o que não se vê
const ordens={},ordem=n=>ordens[n]??=(()=>{const L=[];for(let i=-n;i<=n;i++)for(let j=-n;j<=n;j++)if(n<9||i*i+j*j<(n+.9)**2)L.push([i,j]);return L.sort((a,b)=>a[0]**2+a[1]**2-b[0]**2-b[1]**2)})();
function rebuild(ci,cj){
  poeVento(ci,cj);
  sombras.begin();const gr=graf(),det=gr>1,AN=CFG().aneis,{b,box,cyl,cone,ball,lamp}=P;for(const k in P)P[k].begin();lampGlow.n=litGlow.n=0;const corpos=[];let perto_=!CFG().area; // só o que está perto entra no mapa de sombra
  for(const[di,dj]of ordem(AN)){const i=ci+di,j=cj+dj;gravaC=Math.max(Math.abs(di),Math.abs(dj))<2?corpos:null;if(!perto_&&Math.max(Math.abs(di),Math.abs(dj))*44>CFG().area*1.42+44){perto_=true;for(const k in P)P[k].ns=P[k].n}
    const q=Core.building(i,j),{cx,cz,hx,hz,h,d}=q,far=Math.max(Math.abs(i-ci),Math.abs(j-cj)),R=k=>rnd(i,j,k),bio=EST_(),cd=CD(),dark=[cd?'#33404f':'#2b3036','#39434d','#4a3a30','#6b3f26','#4d3a22'][bio],pal=cd?cd.pal[d]:(PALB[bio]||PAL)[d];
    if(q.casas){casario(q,far,gr,R,cd,dark,(p,y0,y1,c,e,m,sm)=>{const n=b.add(p.cx,(y0+y1)/2,p.cz,p.hx*2,y1-y0,p.hz*2,c);if(n>=0){aB.setXYZW(n,e,p.hx,p.hz,y1);aC.setXYZW(n,m,sm,p.cx-i*CELL,p.cz-j*CELL)}});continue}
    if(q.lugar){const e=estiloDe(bio,cd,q,R);lugar3d(q,far,gr,(p)=>{const n=b.add(cx+p.x,p.y,cz+p.z,p.w,p.h,p.d,p.c);if(n>=0){aB.setXYZW(n,e.e,p.w/2,p.d/2,p.y+p.h/2);aC.setXYZW(n,e.m,R(27),p.x,p.z)}},(x,y,z,k,r)=>arvore('palma',x,y,z,k,r))}
    if(q.aberto){terrenoAberto(q,far,det,R,cd||{arv:'copa'},dark);if(!cd&&!bio){praca(q,far,R);viaduto(q,far,R)}continue}
    const es=estiloDe(bio,cd,q,R),tinta0=es.c||pal[Math.floor(R(20)*pal.length)],bloco=(y0,y1,p=q,H=h)=>{const n=b.add(p.cx,(y0+y1)/2,p.cz,p.hx*2,y1-y0,p.hz*2,tinta0);if(n>=0){aB.setXYZW(n,es.e,p.hx,p.hz,H);aC.setXYZW(n,es.m,R(27),p.cx-i*CELL,p.cz-j*CELL)}};
    if(q.vao){const v=q.vao,t=v.y+v.g;bloco(0,v.y);bloco(t,h);if(q.sala&&bio<3)for(const p of q.partes.slice(2))if(!p.fina)bloco(p.y0,p.h,p);desenhaVao(q,far,tinta0,dark)}else if(q.forma)for(const p of q.partes){if(!p.fina&&!p.via)bloco(p.y0,p.h,p,p.h)}else bloco(0,h);
    if(!bio&&!cd)urbano(q,es,far,gr,R,dark);
    if(far<=5)for(const p of q.pontes){const x=p.cz===cz,L=(x?p.hx:p.hz)*2;box.add(p.cx,p.h-.35,p.cz,x?L:p.hx*2,.7,x?p.hz*2:L,dark);for(const e of[-1,1]){box.add(p.cx+(x?0:e*1.75),p.h+.9,p.cz+(x?e*1.75:0),x?L:.1,.12,x?.1:L,'#c9b98f');for(const k of[-.4,0,.4])box.add(p.cx+(x?k*L:e*1.75),p.h+.45,p.cz+(x?e*1.75:k*L),.12,.9,.12,dark)}}
    const aba=cd?(cd.mansarda?'#5d6676':'#d8d2c4'):['#fff3d8','#59636b','#f3f8ff'][bio];if(bio<3&&(bio||cd)&&far<=8)for(const p of q.forma?q.partes:[q])if(!p.fina&&!p.metal)for(const e of[-1,1]){box.add(p.cx+e*p.hx,p.h+.25,p.cz,.7,1,p.hz*2+.7,aba);box.add(p.cx,p.h+.25,p.cz+e*p.hz,p.hx*2+.7,1,.7,aba)}
    if(q.mast){const m=q.mast;cyl.add(m.x,h+7,m.z,.32,14,.32,dark);cyl.add(m.x,h+11.5,m.z,.18,2.6,.18,dark,0,0,Math.PI/2);lamp.add(m.x,h+14,m.z,.8,.8,.8,'#ffd34d');lampGlow.add(m.x,h+14,m.z)}
    if(q.crane){const k=q.crane,ry=k.dx?0:Math.PI/2,Y='#e9a227';for(const a of[-.8,.8])for(const e of[-.8,.8])box.add(cx+a,h+8.5,cz+e,.25,17,.25,Y);
      for(let y=1;y<17;y+=2.6)box.add(cx,h+y,cz,1.8,.2,1.8,Y);box.add(cx+k.dx*7.5,h+17,cz+k.dz*7.5,31,.7,.9,Y,0,ry);box.add(cx-k.dx*7,h+16,cz-k.dz*7,3,2.4,2.2,'#4d4a47',0,ry);
      box.add(cx,h+19,cz,.4,4,.4,Y);cyl.add(cx+k.dx*22,h+16,cz+k.dz*22,.1,2,.1,dark);lamp.add(cx+k.dx*22,h+15,cz+k.dz*22,.9,.9,.9,'#ffd34d');lampGlow.add(cx+k.dx*22,h+15,cz+k.dz*22)}
    if(q.heli&&far<=6){const k=q.heli,t=k.h;cyl.add(k.x,(h+t)/2,k.z,2.2,t-h,2.2,'#7d8794');box.add(k.x,t-.5,k.z,9,1,9,'#9aa4b0');for(const e of[-1,1]){P.placa.add(k.x+e*4.4,t+.03,k.z,.2,.06,9,'#7df3ff');P.placa.add(k.x,t+.03,k.z+e*4.4,9,.06,.2,'#7df3ff');P.placa.add(k.x+e*1.3,t+.03,k.z,.6,.06,4,'#f4efe2');lampGlow.add(k.x+e*4.4,t+.3,k.z+e*4.4)}P.placa.add(k.x,t+.03,k.z,2.2,.06,.6,'#f4efe2');for(let y=h+3;y<t-2;y+=3)box.add(k.x,y,k.z,2.7,.25,2.7,'#5d6676')}
    if(q.tank){const t=q.tank;for(const a of[-1,1])for(const e of[-1,1])cyl.add(t.x+a,h+1.5,t.z+e,.25,3,.25,'#5b4a52');cyl.add(t.x,h+4.8,t.z,4,3.8,4,d===1?'#8f5a40':'#7a6152');cone.add(t.x,h+7.5,t.z,4.6,1.8,4.6,'#4d4a47')}
    if(q.lantern){const l=q.lantern,on=s.lit.has(q.k);cyl.add(l.x,h+.8,l.z,.18,1.7,.18,dark);lamp.add(l.x,l.y,l.z,.9,1.15,.9,on?'#ffe9a0':'#7d86a5');box.add(l.x,l.y+.65,l.z,1.1,.15,1.1,dark);if(on)litGlow.add(l.x,l.y,l.z)}
    if(far<=5)for(const w of q.strands){const len=w.q-w.p,x=w.ax==='x',mid=(w.p+w.q)/2,y=w.a.y;
      cyl.add(x?mid:cx,y+.5,x?cz:mid,.09,len,.09,dark,x?0:Math.PI/2,0,x?Math.PI/2:0);lamp.add(w.a.x,y,w.a.z,1,1,1,'#ffd98a');cone.add(w.a.x,y+.55,w.a.z,1.7,.8,1.7,dark);lampGlow.add(w.a.x,y,w.a.z);
      if(!bio&&!cd&&d===0&&far<=3&&y<30)for(let e=0;e<6;e++){const t=w.p+len*(.1+e*.16);if(Math.abs(t-mid)>1.6)box.add(x?t:cx,y-.25,x?cz:t,x?.95:.06,1.4,x?.06:.95,CLOTH[Math.floor(R(40+e)*4)])}}
    if(bio)enfeite(bio,q,far,det,R);
    if(cd&&far<=4)enfeiteCidade(cd,q,far,R);
    if(!bio&&!cd&&d===2&&far<=5)for(let e=0;e<8;e++){const t=q.topo,a=R(50+e)*2-1,k=R(60+e)*2-1,z=.5+R(70+e)*.55;folha(t.cx+a*(t.hx-2.4),h+z*1.2,t.cz+k*(t.hz-2.4),z,e%2?'#5c8a3a':'#6f9a44',R(75+e)*6)}
    if(far<=3&&bio<3)for(let e=0;e<4;e++){const sx=e&1?1:-1,sz=e&2?1:-1,x=cx+sx*16.2,z=cz+sz*16.2;cyl.add(x,2.4,z,.18,4.8,.18,dark);lamp.add(x,4.9,z,.55,.55,.55,'#ffe0a0');lampGlow.add(x,4.9,z)}
    if(far<=[2,3,4,4][gr]&&(!bio||bio===2)){
      if(!bio)for(let e=0;e<6;e++){const sx=e%2?1:-1,t=(Math.floor(e/2)-1)*9+2;if(R(80+e)<[.45,.6,.75,.8][gr]){const x=e<3?cx+t:cx+sx*15.6,z=e<3?cz+sx*15.6:cz+t;sombras.add(x,.045,z,3.4,1,3.4,'#ffffff');const v=.85+R(120+e)*.4;if(cd){arvore(cd.arv,x,0,z,v,R(125+e));continue}arvoreReal(x,0,z,v*(.95+R(126+e)*.3),['#5c8a3a','#6f9a44','#4a7732','#7d9a3e'][Math.floor(R(127+e)*4)],R(128+e))}}
      for(let e=0;e<4;e++)if(R(90+e)<.6){const sg=e&1?1:-1,ox=e<2,t=(R(95+e)-.5)*18,x=ox?cx+t:cx+sg*18,z=ox?cz+sg*18:cz+t;if(ox&&!cd&&!bio&&j===(sg>0?Core.VIA:Core.VIA+1))continue;
        parados[R(105+e)<.25?1:0].add(x,0,z,1,1,1,cd?.onibus?de(TINTA,R(100+e)):tinta(R(100+e),0),0,ox?Math.PI/2:0);sombras.add(x,.045,z,ox?5.6:2.7,1,ox?2.7:5.6,'#ffffff')}
      if(cd)for(let e=0;e<4;e++){const x=cx+(R(110+e)-.5)*hx,z=cz+(R(114+e)-.5)*hz;box.add(x,h+.7,z,2,1.4,1.6,'#aab0b6');cyl.add(x,h+1.45,z,1.1,.15,1.1,'#5d6676')}}
  }
  gravaC=null;assenta(corpos);sombras.end();aB.needsUpdate=aC.needsUpdate=aR.needsUpdate=true;for(const k in P)P[k].end();lampGlow.end();litGlow.end();
}

/* ---------- neve, poeira e vaga-lumes ---------- */
const climaG=new T.BufferGeometry();climaG.setAttribute('position',new T.BufferAttribute(Float32Array.from({length:2100},()=>Math.random()*60),3));
const clima=new T.Points(climaG,new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{...U,uCam:{value:V()},uPx:{value:1}},
 vertexShader:'uniform float uTime,uBio,uPx;uniform vec3 uCam;varying float f;void main(){vec3 v=uBio<2.5?vec3(1.2,-3.4,.6):uBio<3.5?vec3(5.,-.25,2.):vec3(.3,.12,.2);vec3 p=position+v*uTime;p+=sin(uTime*vec3(.9,.7,.8)+position.yzx)*(uBio>3.5?1.6:.6);p=mod(p-uCam+30.,60.)-30.;vec4 q=viewMatrix*vec4(p+uCam,1.);f=uBio>3.5?.5+.5*sin(uTime*2.5+position.x*9.):1.;f*=smoothstep(30.,20.,length(p));gl_PointSize=uPx*(uBio>3.5?.22:uBio>2.5?.09:.15)/max(.6,-q.z);gl_Position=projectionMatrix*q;}',
 fragmentShader:'uniform float uBio,uNight;varying float f;void main(){float d=length(gl_PointCoord-.5);float a=smoothstep(.5,uBio>3.5?.0:.2,d)*f;vec3 c=uBio<2.5?vec3(.9,.95,1.)*(1.-uNight*.45):uBio<3.5?vec3(.75,.42,.22):vec3(.85,1.,.35);a*=uBio<2.5?.9:uBio<3.5?.45:.12+uNight*.9;if(a<.02)discard;gl_FragColor=vec4(c,a);\n#include <colorspace_fragment>\n}'}));clima.frustumCulled=false;scene.add(clima);
const chuvaG=new T.BufferGeometry();{const n=520,p=new Float32Array(n*6),e=new Float32Array(n*2);for(let i=0;i<n;i++){const v=[0,1,2].map(()=>Math.random()*44);p.set([...v,...v],i*6);e[i*2+1]=1}chuvaG.setAttribute('position',new T.BufferAttribute(p,3));chuvaG.setAttribute('aE',new T.BufferAttribute(e,1))}
const chuva=new T.LineSegments(chuvaG,new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{...U,uCam:{value:V()},uV:{value:V(0,-30,0)}},
 vertexShader:'attribute float aE;uniform float uTime;uniform vec3 uCam,uV;varying float f;void main(){vec3 p=mod(position+uV*uTime-uCam+22.,44.)-22.;f=smoothstep(22.,12.,length(p))*smoothstep(1.,3.,length(p));p+=normalize(uV)*aE*.95;gl_Position=projectionMatrix*viewMatrix*vec4(p+uCam,1.);}',
 fragmentShader:'uniform float uChuva,uNight;varying float f;void main(){gl_FragColor=vec4(vec3(.80,.88,1.)*(1.-uNight*.35),f*uChuva*.6);\n#include <colorspace_fragment>\n}'}));chuva.frustumCulled=false;chuva.visible=false;scene.add(chuva);
let nevoa=0,fogB=[110,330],climaJa=true,ventoV=null;const climaAgora=()=>modo?.c?.clima||(modo?.tipo==='desafio'?'limpo':opt.clima!=='auto'?opt.clima:Des.clima(clock,opt.bio));
function tempoMuda(dt){const c=climaAgora(),q=opt.bio===2||opt.bio===3?0:1,k=climaJa?1:Math.min(1,dt*.35);climaJa=false;U.uChuva.value+=((c==='chuva'?q:0)-U.uChuva.value)*k;if(U.uChuva.value<.004)U.uChuva.value=0;nevoa+=((c==='nevoa'?1:c==='chuva'?.35:0)-nevoa)*k;
  {const e=(CFG().aneis+.4)/7.5;scene.fog.near=fogB[0]*.35*(1-nevoa*.88);scene.fog.far=fogB[1]*e*(1-nevoa*(.62+.1*(e-1)))};chuva.visible=U.uChuva.value>.02;if(chuva.visible){chuva.material.uniforms.uCam.value.copy(camera.position)}}

/* ---------- heróis ---------- */
const novo=veste3d(G,U),{tecido,couro,metal,malha,acolchoado,borracha,sapo}=TIPO,M={y:novo('#ffc42e',acolchoado),y2:novo('#d99a1c',tecido),n:novo('#33427a',tecido),n2:novo('#24305a',tecido),w:novo('#fff3d8',couro),t:novo('#2f7f86',metal,{metalness:.25,roughness:.32}),g:novo('#3f8f7d',tecido),r:novo('#ef6a5b',malha,{side:T.DoubleSide}),i:novo('#8f9bb0',metal),l:new T.MeshBasicMaterial({color:'#fff6cf'})};
const mesh=(g,m,p,x=0,y=0,z=0)=>{const o=new T.Mesh(g,m);o.position.set(x,y,z);o.castShadow=true;p.add(o);return o};
const hero=new T.Group(),body=new T.Group();hero.add(body);scene.add(hero);
const GH={};for(const h of HEROIS){GH[h.id]=new T.Group();body.add(GH[h.id])}
const H3=criaHerois({body,GH,HEROIS,M,novo}),{legL,legR,armL,armR}=H3,{helice,asas,mochila}=H3.extra;
const CORES={esquilo:{y:'#b8622c',y2:'#944a1f',n:'#b8622c',n2:'#944a1f',w:'#f6e3c4',r:'#b8622c'},galinha:{y:'#f4efe6',y2:'#dcd3c4',n:'#f4efe6',n2:'#dcd3c4',w:'#eda02e',r:'#d9333a'},pintinho:{y:'#ffc928',y2:'#f0a81c',n:'#ffc928',n2:'#f0a81c',w:'#f08a2c',r:'#d9333a'},mola:{y:'#5fae3c',y2:'#4c9430',n:'#4d4a47',n2:'#3d4862',w:'#f0a63a',r:'#e9f2c8'},vagalume:{y:'#ffc42e',y2:'#d99a1c',n:'#33427a',n2:'#24305a',w:'#fff3d8',r:'#ef6a5b'},parafuso:{y:'#9aa4b0',y2:'#7d8794',n:'#9aa4b0',n2:'#7d8794',w:'#f08a2c',r:'#f08a2c'},mare:{y:'#2f6fb5',y2:'#24588f',n:'#4a4038',n2:'#3a322c',w:'#ff7a66',r:'#2f6fb5'},novela:{y:'#a3978f',y2:'#8c817a',n:'#3f9a5f',n2:'#35824f',w:'#efe6da',r:'#8c817a'},dobra:{y:'#8a6fc9',y2:'#765cb5',n:'#e9e4f2',n2:'#d3cbe3',w:'#fbf8ff',r:'#fbf8ff'}};
// tecido de cada peça que os heróis dividem: a mesma cor vira lona, metal, couro ou pele de sapo
const PANO={vagalume:{y:acolchoado,y2:tecido,n:tecido,n2:tecido,w:couro},parafuso:{y:metal,y2:metal,n:metal,n2:metal,w:metal},mare:{y:tecido,y2:tecido,n:tecido,n2:tecido,w:borracha},novela:{y:TIPO.pelo,y2:TIPO.pelo,n:tecido,n2:tecido,w:couro},dobra:{y:tecido,y2:tecido,n:tecido,n2:tecido,w:couro},mola:{y:sapo,y2:sapo,n:tecido,n2:tecido,w:couro},...Object.fromEntries(['esquilo','galinha','pintinho'].map(k=>[k,{y:TIPO.pelo,y2:TIPO.pelo,n:TIPO.pelo,n2:TIPO.pelo,w:k==='esquilo'?TIPO.pelo:couro}]))},TAM={esquilo:.86,galinha:.84,pintinho:.52};let tam=1;
// trajes: giram ou trocam o matiz das roupas; pele, olhos e metal ficam como são
const FIXAS=new Set(['f6e3c4','2b1a12','d9918a','fffbee','eda02e','d9691a','8a1f28','4a2a12','f08a2c','b5794f','e8b892','a3978f','efe6da','ffffff','1b2348','8f9bb0','5fae3c','e9f2c8','2a2f3a','96503f','5a3418','d9b25a','14161c','f0d24a','6b3a3a','d9788f','c56a62','5a3a72','d9a62e','2b3038','3a2418','221c26','33302e','2f4a22','d98a1c','3f7f2a','bfe6ff','6f645f']),corBase=new Map(),hsl={};
function veste(c,t){c.getHSL(hsl);if(!t.id)return c;if(hsl.s<.12&&t.L===undefined&&t.l===undefined)return c;const claro=hsl.l>.86;return c.setHSL(((t.H??hsl.h+(t.h||0))%1+1)%1,clamp((claro?.12:Math.max(hsl.s,t.H!==undefined?.55:0))*(t.s??1),0,1),clamp(t.L!==undefined?mix(hsl.l,t.L,.7):hsl.l*(claro?1:t.l??1),0,1))}
// cachecol: corda simulada desenhada como fita
const SN=14,sc=Array.from({length:SN},(_,i)=>({p:V(s.x,s.y+.4,s.z+i*.14),o:V(s.x,s.y+.4,s.z+i*.14)})),sg=new T.BufferGeometry(),sa=new T.BufferAttribute(new Float32Array(SN*24),3);sg.setAttribute('position',sa);
{const ix=[];for(let i=0;i<SN-1;i++){for(let j=0;j<8;j++){const a=i*8+j,b=i*8+(j+1)%8;ix.push(a,b,a+8,b,b+8,a+8)}}sg.setIndex(ix)}const scarf=new T.Mesh(sg,(()=>{const m=liso({r:.9,side:T.DoubleSide});m.color=M.r.color;return m})());scarf.frustumCulled=false;scarf.castShadow=true;scene.add(scarf);
const tmp=V(),tmp2=V(),q1=new T.Quaternion(),q2=new T.Quaternion(),UP=V(0,1,0);let face=yaw;
function simScarf(dt){const gata=opt.heroi==='novela',el=(gata?.075:.14)*kv;tmp.set(gata?0:.05,gata?-.12:.4,.2).multiplyScalar(kv).applyQuaternion(body.quaternion).applyAxisAngle(UP,face).add(tmp2.set(s.x,s.y,s.z));sc[0].p.copy(tmp);
  for(let i=1;i<SN;i++){const a=sc[i],x=a.p.x,y=a.p.y,z=a.p.z;a.p.x+=(a.p.x-a.o.x)*.95+(Math.sin(clock*4+i*.6)*4+Math.sin(face)*4)*dt*dt;a.p.y+=(a.p.y-a.o.y)*.95+(-7+Math.sin(clock*7+i)*5)*dt*dt;a.p.z+=(a.p.z-a.o.z)*.95+(Math.cos(clock*3+i*.5)*4+Math.cos(face)*4)*dt*dt;a.o.set(x,y,z)}
  for(let n=0;n<4;n++)for(let i=1;i<SN;i++){const a=sc[i-1].p,b=sc[i].p;tmp.subVectors(b,a);const d=tmp.length()||1;tmp.multiplyScalar((d-el)/d*(i===1?1:.5));b.sub(tmp);if(i>1)a.add(tmp)}
  const f=s.ground?s.y-HALF*s.k+.08*kv:-1;for(const a of sc)if(a.p.y<f)a.p.y=f}
let kv=1;const FIO=criaFios(scene,glowTex);
const torch=new T.PointLight('#ffc870',0,22,1.6);scene.add(torch);
// luva da visão pelos olhos: manga, punho e dedos; o anel aceso do ímã é só do Vagalume
let luvaMao,luvaAsa;const glove=new T.Group();glove.scale.setScalar(.6);camera.add(glove);const anelIma=new T.Group();{const a=new T.Group();a.rotation.x=Math.PI/2;glove.add(a);const m=new H3.Monte(a);m.add(new T.CylinderGeometry(.13,.078,1.8,20,8),M.y,[0,.99,0]);m.add(new T.CylinderGeometry(.088,.075,.1,20),M.w,[0,.09,0]);H3.mao(m,M.w,1,{y:.06,k:1.15});m.fim();luvaMao=a.children.at(-1);luvaAsa=new T.Group();a.add(luvaAsa);{const p=new H3.Monte(luvaAsa);for(let i=0;i<5;i++)p.add(new T.SphereGeometry(.05,10,8),i%2?M.y:M.y2,[(i-2)*.045,-.1+Math.abs(i-2)*.03,0],[0,0,(i-2)*.22],[.75,3.2,.4]);p.fim()}a.add(anelIma);const n=new H3.Monte(anelIma);n.add(new T.TorusGeometry(.088,.012,8,24),M.i,[0,.13,0],[Math.PI/2,0,0]);n.add(new T.TorusGeometry(.092,.007,6,24),M.l,[0,.1,0],[Math.PI/2,0,0]);n.fim();a.traverse(o=>{o.castShadow=false})}
// faíscas dos ímãs
const SP=Array.from({length:48},()=>({p:V(0,-99,0),v:V(),t:0})),spG=new T.BufferGeometry(),spA=new T.BufferAttribute(new Float32Array(SP.length*3),3);spG.setAttribute('position',spA);
const sparks=new T.Points(spG,glowMat(.5,1));sparks.frustumCulled=false;scene.add(sparks);let spI=0;
function spark(){const n=s.wall;if(!n)return;const e=Math.floor(s.walk)%2?1:-1;for(let i=0;i<8;i++){const q=SP[spI++%SP.length],up=i<5?.75:-.75;
  q.p.set(s.x-n.x*.42-n.z*.26*e,s.y+up,s.z-n.z*.42+n.x*.26*e);q.v.set(n.x*2+(Math.random()-.5)*4,Math.random()*3,n.z*2+(Math.random()-.5)*4);q.t=.4}}
function simSparks(dt){SP.forEach((q,i)=>{if(q.t>0){q.t-=dt;q.v.y-=9*dt;q.p.addScaledVector(q.v,dt)}else q.p.y=-99;spA.setXYZ(i,q.p.x,q.p.y,q.p.z)});spA.needsUpdate=true}
// suavizações iguais em 30, 60 ou 120 quadros por segundo
let fk=1;const sv=k=>1-Math.pow(1-k,fk),corpoQ=new T.Quaternion(),giroQ=new T.Quaternion(),EIXO={x:V(1,0,0),y:V(0,1,0),z:V(0,0,1)};
const setLimb=(l,ax,az,k)=>{const q=sv(s.giro?.34:.22);l.a.rotation.x+=(ax-l.a.rotation.x)*q;l.a.rotation.z+=(az-l.a.rotation.z)*q;l.k.rotation.x+=(k-l.k.rotation.x)*q};let amassa=0,baixa=0;
// animações: começam com o herói parado no chão e param quando ele anda, pula ou usa o poder
let danca=null,ultimaDanca='jamal';
function dancar(id){if(danca&&(!id||danca.id===id))return paraDanca();id=id||ultimaDanca;if(!vitrine&&(!playing||!s.ground||s.desliza||s.k<1))return;ultimaDanca=id;danca={id,t:0,k:-1};abreDancas(false);if(ac)mus.gain.setTargetAtTime(dur16(id)?opt.musica*opt.musica*.25:opt.musica*opt.musica*2.3,ac.currentTime,.15);marcaDanca()}
function paraDanca(){if(!danca)return;danca=null;volumes();marcaDanca()}
function marcaDanca(){document.querySelectorAll('[data-danca]').forEach(b=>b.setAttribute('aria-pressed',String(danca?.id===b.dataset.danca)));$('dancar').setAttribute('aria-pressed',String(!!danca))}
let danAberto=false;function abreDancas(v){danAberto=v;$('dancas').hidden=!v;$('dancar').setAttribute('aria-expanded',String(v))}
function tocaDanca(dt){if(!danca)return;if(!vitrine&&(!playing||!s.ground||Math.hypot(s.vx,s.vz)>1.2||Math.abs(inp.mx)+Math.abs(inp.mz)>.2||inp.hold||inp.poder||inp.puxa||inp.desliza))return paraDanca();danca.t+=dt;const d=dur16(danca.id);if(!d)return;const k=Math.floor(danca.t/d);if(k===danca.k)return;danca.k=k;const p=compasso(danca.id,k);if(p.bumbo)tone('sine',130,42,.2,.34);if(p.caixa){sopro(.09,.2,1900,1300);tone('triangle',330,210,.06,.07)}if(p.chimbal)sopro(.035,.06,7000,7600);if(p.nota){const f=440*Math.pow(2,(p.nota-69)/12);tone('triangle',f,f,.17,.11);tone('sine',f*2,f*2,.1,.035)}}
function pose(){
  const sp=Math.hypot(s.vx,s.vz);let want=face;
  if(danca&&!vitrine)want=yaw+Math.PI;if(sp>1.5)want=Math.atan2(-s.vx,-s.vz);if(s.wall&&!s.rope&&!s.correndo)want=Math.atan2(s.wall.x,s.wall.z);
  face+=Math.atan2(Math.sin(want-face),Math.cos(want-face))*sv(s.giro?.03:.16);hero.position.copy(pos);hero.rotation.y=face;kv+=(s.k-kv)*sv(.2);hero.scale.setScalar(kv*tam);hero.position.y-=HALF*kv*(1-tam);if(s.ground&&Core.naAgua(s.x,s.z)&&!s.ativo)hero.position.y-=.8;q2.identity();
  if(s.desliza)q2.setFromAxisAngle(tmp.set(1,0,0),1.05);
  else if(s.pousou)q2.setFromAxisAngle(tmp.set(1,0,0),-.5*Math.min(1,s.pousou*4));
  else if(s.tensao){const a=s.tensao;q2.setFromAxisAngle(tmp.set(1,0,0),.35+a.q*.35)}
  else if(s.puxao){const h=Math.hypot(s.vx,s.vz);q2.setFromAxisAngle(tmp.set(1,0,0),-clamp(Math.atan2(h,s.vy),0,2.2)*.85)}
  else if(s.picada)q2.setFromAxisAngle(tmp.set(1,0,0),-clamp(Math.PI/2+Math.atan2(-s.vy,sp+4),1.5,2.85));
  else if(s.turbo)q2.setFromAxisAngle(tmp.set(1,0,0),-1.32);
  else if(s.parado)q2.setFromAxisAngle(tmp.set(1,0,0),Math.sin(clock*2.2)*.07);
  else if(s.mergulho)q2.setFromAxisAngle(tmp.set(1,0,0),-clamp(Math.PI/2+Math.atan2(-s.vy,sp+4),1.5,2.75));
  else if(s.correndo)q2.setFromAxisAngle(tmp.set(0,0,1),(s.wall?Math.sign(s.vx*s.wall.z-s.vz*s.wall.x):1)*-.45);
  else if(s.rope){tmp.set(s.rope.a.x-pos.x,s.rope.a.y-pos.y,s.rope.a.z-pos.z).normalize().applyAxisAngle(UP,-face);if(tmp.y>-.3)q2.setFromUnitVectors(UP,tmp)}
  else if(s.ativo&&opt.heroi==='dobra')q2.setFromAxisAngle(tmp.set(1,0,0),-1.15);
  else if(s.bola&&!s.climb)q2.setFromAxisAngle(tmp.set(1,0,0),-clock*13);
  else if(s.ativo&&opt.heroi==='mare'&&s.ground)q2.setFromAxisAngle(tmp.set(1,0,0),-.38);
  else if(!s.ground&&!s.wall)q2.setFromAxisAngle(tmp.set(1,0,0),-clamp(sp/32,0,.8));
  H3.vive(opt.heroi,clock);helice.rotation.y+=s.turbo||s.picada?1.7:s.ativo||s.parado?.9:s.corrente&&!s.ground?.4:.06;asas.visible=s.ativo&&opt.heroi==='dobra';mochila.visible=!asas.visible;asas.scale.x=1+Math.sin(clock*9)*.03;
  corpoQ.slerp(q2,sv(.14));body.quaternion.copy(corpoQ);
  if(s.giro){const u=clamp((s.giro.t+acc)/Core.DUR,0,1),e=u*u*(3-2*u)*.6+u*.4;body.quaternion.multiply(giroQ.setFromAxisAngle(EIXO[s.giro.e],s.giro.g*e*Math.PI*(s.giro.e==='y'?4:2)))}
  amassa+=(0-amassa)*sv(.16);body.scale.set(1+amassa*.18,1-amassa*.3,1+amassa*.18);
  const ph=s.walk*Math.PI,run=(s.ground||s.correndo)&&sp>.6,a=run?Math.sin(ph)*clamp(sp/9,.4,1):0;
  const dq=danca&&quadro(danca.id,danca.t);body.position.x+=((dq?dq.x:0)-body.position.x)*sv(.5);
  if(dq){const e=sv(.55),p=(l,[x,z,k])=>{l.a.rotation.x+=(x-l.a.rotation.x)*e;l.a.rotation.z+=(z-l.a.rotation.z)*e;l.k.rotation.x+=(k-l.k.rotation.x)*e};p(armL,dq.aL);p(armR,dq.aR);p(legL,dq.lL);p(legR,dq.lR);body.quaternion.multiply(giroQ.setFromAxisAngle(EIXO.y,dq.ry)).multiply(giroQ.setFromAxisAngle(EIXO.z,dq.rz)).multiply(giroQ.setFromAxisAngle(EIXO.x,dq.rx))}
  else if(s.desliza){setLimb(armL,-.9,-.5,.2);setLimb(armR,.9,.9,.3);setLimb(legL,.35,-.08,-.1);setLimb(legR,.9,.1,-1.5)}
  else if(s.pousou&&!run){setLimb(armL,.9,-.1,0);setLimb(armR,-1.2,.9,.1);setLimb(legL,1.5,-.2,-2.1);setLimb(legR,.1,.25,-1.7)}
  else if(s.tensao){const q=s.tensao.q;setLimb(armL,1.3-q*.2,-1.1,.1);setLimb(armR,1.3-q*.2,1.1,.1);setLimb(legL,.7+q*.4,-.15,-1-q*.6);setLimb(legR,.2+q*.5,.15,-.7-q*.6)}
  else if(s.puxao){setLimb(armR,Math.PI,-.1,0);setLimb(armL,-.3,-.35,.3);setLimb(legL,-.15,-.06,-.25);setLimb(legR,.35,.06,-.9)}
  else if(s.picada){setLimb(armL,-.5,-.25,.1);setLimb(armR,-.5,.25,.1);setLimb(legL,-.05,-.12,-.1);setLimb(legR,-.05,.12,-.1)}
  else if(s.turbo){setLimb(armL,-.75,-.4,.15);setLimb(armR,-.75,.4,.15);setLimb(legL,-.12,-.08,-.15);setLimb(legR,-.12,.08,-.15)}
  else if(s.parado){const w=Math.sin(clock*3)*.12;setLimb(armL,.1+w,-1.15,.5);setLimb(armR,.1-w,1.15,.5);setLimb(legL,.35+w,-.2,-.9);setLimb(legR,.35-w,.2,-.9)}
  else if(s.mergulho){setLimb(armL,-.35,-.35,.1);setLimb(armR,-.35,.35,.1);setLimb(legL,-.05,-.05,-.1);setLimb(legR,.05,.05,-.1)}
  else if(s.ground||s.correndo){setLimb(legL,a,0,run?-Math.max(0,-Math.cos(ph))*1.3:0);setLimb(legR,-a,0,run?-Math.max(0,Math.cos(ph))*1.3:0);setLimb(armL,-a,-.12,.5*!!run);setLimb(armR,a,.12,.5*!!run)}
  else if(s.rope){setLimb(armR,Math.PI,-.12,0);setLimb(armL,-.5,-.5,.6);setLimb(legL,-.35,0,-.9);setLimb(legR,.45,0,-.5)}
  else if(s.climb){const c=Math.sin(ph)*.45;setLimb(armL,2.3+c,-.25,.5);setLimb(armR,2.3-c,.25,.5);setLimb(legL,.95-c,-.2,-1.3);setLimb(legR,.95+c,.2,-1.3)}
  else if(s.giro){if(s.giro.e==='y'){setLimb(armL,0,-1.5,0);setLimb(armR,0,1.5,0);setLimb(legL,.1,0,-.2);setLimb(legR,.1,0,-.2)}else{setLimb(armL,1.1,-.1,1.3);setLimb(armR,1.1,.1,1.3);setLimb(legL,1.7,0,-2.1);setLimb(legR,1.7,0,-2.1)}}
  else if(s.wall){setLimb(armL,1.5,-.3,.4);setLimb(armR,1.5,.3,.4);setLimb(legL,.9,0,-1.2);setLimb(legR,.3,0,-.7)}
  else if(s.ativo&&opt.heroi==='parafuso'){setLimb(armL,.3,-.7,.3);setLimb(armR,.3,.7,.3);setLimb(legL,-.25,-.1,-.5);setLimb(legR,-.1,.1,-.7)}
  else if(s.ativo&&opt.heroi==='galinha'){const w=Math.sin(clock*26)*.75;setLimb(armL,0,-1.5+w,w*.4);setLimb(armR,0,1.5-w,w*.4);setLimb(legL,.7,0,-1.1);setLimb(legR,.9,0,-1.3)}
  else if(s.ativo&&opt.heroi==='pintinho'){setLimb(armL,2.9,-.3,0);setLimb(armR,2.9,.3,0);setLimb(legL,-.1,-.1,-.1);setLimb(legR,.1,.1,-.1)}
  else if(s.ativo&&opt.heroi==='esquilo'){setLimb(armL,1.9,-.25,.2);setLimb(armR,1.9,.25,.2);setLimb(legL,-.7,-.12,-.2);setLimb(legR,-.6,.12,-.2)}
  else if(s.ativo&&opt.heroi==='dobra'){setLimb(armL,0,-1.5,0);setLimb(armR,0,1.5,0);setLimb(legL,-.05,-.08,0);setLimb(legR,-.05,.08,0)}
  else{setLimb(armL,-.4,-1.4,.3);setLimb(armR,-.4,1.4,.3);setLimb(legL,-.5,0,-.8);setLimb(legR,.6,0,-1)}
  body.position.y=(s.ground&&!run?Math.sin(clock*2.4)*.012:0)-amassa*.2;baixa+=((s.desliza?-.5:s.pousou&&!run?-.42*Math.min(1,s.pousou*4):0)-baixa)*sv(.3);body.position.y+=baixa;if(dq)body.position.y+=dq.y;
  for(let i=0;i<SN;i++){const p=sc[i].p,n=sc[Math.min(i+1,SN-1)].p,m=sc[Math.max(i-1,0)].p;tmp.subVectors(n,m).normalize();tmp2.set(0,1,0).addScaledVector(tmp,-tmp.y);if(tmp2.lengthSq()<.05)tmp2.set(1,0,0);tmp2.normalize();tmp.cross(tmp2);const gt=opt.heroi==='novela',la=(gt?.05*(1-.35*i/SN):.1)*kv,al=(gt?la:.022*kv);for(let j=0;j<8;j++){const q=j*Math.PI/4,c=Math.cos(q)*la,d=Math.sin(q)*al*(i===SN-1?.3:1);sa.setXYZ(i*8+j,p.x+tmp2.x*c+tmp.x*d,p.y+tmp2.y*c+tmp.y*d,p.z+tmp2.z*c+tmp.z*d)}}
  sa.needsUpdate=true;sg.computeVertexNormals();
}
const maoE=V(),maoD=V(),alvosFio=[];
function drawRope(dt){alvosFio.length=0;const t=s.tensao;if(playing||s.rope){if(s.rope)alvosFio.push(s.rope.a);else if(s.puxao)alvosFio.push(s.puxao.a);else if(t)alvosFio.push(t.a,t.b)}
  if(alvosFio.length){hero.updateMatrixWorld(true);if(opt.cam==='olhos'){glove.getWorldPosition(maoD);maoE.copy(maoD)}else{armR.k.localToWorld(maoD.set(0,-.3,0));armL.k.localToWorld(maoE.set(0,-.3,0))}}
  const b=FIO.tick(dt,clock,alvosFio,t?[maoE,maoD]:[maoD,maoE],t?t.q:0,opt.cam==='olhos');if(b){tmp.set(b.x,b.y,b.z);estoura(8,'#ffe9a0',4,tmp)}}

/* ---------- céu do dia ---------- */
const SKY=[[0,'#060a1c','#1a2036',1],[.19,'#0b1230','#33304a',.95],[.25,'#3d5f94','#f0a877',.35],[.33,'#2f6fb4','#c3d3dc',0],[.5,'#2a68b4','#bdd3e2',0],[.62,'#2d69b0','#cbd6da',0],[.73,'#4a62a0','#f2a66e',.12],[.79,'#2c2c5e','#d9684c',.5],[.87,'#0b1230','#2c2a48',.95],[1,'#060a1c','#1a2036',1]].map(k=>[k[0],new T.Color(k[1]),new T.Color(k[2]),k[3]]);
function daylight(){let i=0;while(SKY[i+1][0]<time)i++;const a=SKY[i],b=SKY[i+1],k=(time-a[0])/(b[0]-a[0]),n=mix(a[3],b[3],k);
  U.uTop.value.lerpColors(a[1],b[1],k);U.uLow.value.lerpColors(a[2],b[2],k);U.uNight.value=n;U.uTime.value=clock;const tom=[null,'#a9cdd2','#d3e2f4','#f3b98c','#9fce9c'][opt.bio]||CD()?.tom;if(tom){U.uLow.value.lerp(col.set(tom),(1-n)*.5);U.uTop.value.lerp(col,(1-n)*.18)}clima.visible=opt.bio>1&&opt.bio<5;clima.material.uniforms.uCam.value.copy(camera.position);clima.material.uniforms.uPx.value=renderer.domElement.height;{const f=U.uChuva.value*.75+nevoa*.3;if(f>.01){col.set('#8d9bab').multiplyScalar(1-n*.86);U.uLow.value.lerp(col,Math.min(.85,f));U.uTop.value.lerp(col.multiplyScalar(.8),Math.min(.85,f))}}
  const g=(time-.21)/.62*Math.PI;U.uSun.value.set(Math.cos(g),Math.sin(g),.45).normalize();
  sun.color.set('#ffeed6').lerp(col.set('#ff8a45'),clamp(1-Math.sin(g)*2,0,1)*.75);sun.intensity=5.6*(1-n)*(1-U.uChuva.value*.62-nevoa*.15);tmp.copy(U.uSun.value);tmp.y=Math.max(tmp.y,.22);
  if(n>.8){sun.color.set('#8fa4ff');sun.intensity=(n-.8)*3.4;tmp.set(.4,.8,.35)}U.uSolC.value.copy(sun.color).multiplyScalar(n>.8?0:sun.intensity*.27);{const k=1+n*1.6;for(const p of[P.lamp,P.placa])p.m.material.color.setScalar(k)}renderer.toneMappingExposure=1.18+n*.45;tmp.normalize();
  sun.target.position.set(Math.round(pos.x/4)*4,pos.y*.5,Math.round(pos.z/4)*4);sun.position.copy(sun.target.position).addScaledVector(tmp,160);
  hemi.intensity=mix(2.7,EST_()>2?2.2:1.5,n);hemi.color.copy(U.uTop.value).lerp(U.uLow.value,.55).lerp(col.set('#ffffff'),.35);hemi.groundColor.copy(U.uLow.value).multiplyScalar(.42);if(n>.5)hemi.color.lerp(col.set('#7f8bd8'),.6);
  lampGlow.m.material.opacity=n*(CFG().pos?.16:.42);lampGlow.m.visible=n>.03;litGlow.m.material.opacity=mix(.45,1,n);torch.intensity=n*8;torch.position.copy(pos).add(tmp2.set(0,opt.cam==='olhos'?3.5:1.2,0))}

/* ---------- câmera ---------- */
let vitrine=false,cineT=0,cineK=-1;
// abertura: três planos que se alternam, com a cidade ao vivo
function cinema(dt){cineT+=dt;const calm=opt.calm==='sim',D=11,k=calm?0:Math.floor(cineT/D)%3,u=calm?.3:(cineT%D)/D,a=face+(calm?.6:cineT*.05);if(k!==cineK){cineK=k;dist=1}
  const c=CD(),m=c?.marcos[0],ly=pos.y;
  if(k===0){const r=50;camera.position.set(pos.x+Math.sin(a)*r,Math.max(ly+20,56)+Math.sin(cineT*.2)*3,pos.z+Math.cos(a)*r);tmp.set(pos.x,ly+4,pos.z)}
  else if(k===1){const b=face+Math.PI+.75-u*.7;camera.position.set(pos.x+Math.sin(b)*(5.2-u*1.2),ly+.7+u*.8,pos.z+Math.cos(b)*(5.2-u*1.2));tmp.set(pos.x,ly+.25,pos.z)}
  else if(m){const mx=(m.i+(m.n-1)/2)*CELL,mz=(m.j+(m.n-1)/2)*CELL,al=Math.max(40,(m.pouso?.[1]||30)+18),b=.7+u*.55,r=70+m.n*20;camera.position.set(mx+Math.sin(b)*r,al,mz+Math.cos(b)*r);tmp.set(mx,(m.pouso?.[1]||30)*.55,mz);if(Math.hypot(mx-pos.x,mz-pos.z)>260){camera.position.set(pos.x+Math.sin(a)*30,ly+34,pos.z+Math.cos(a)*30);tmp.set(pos.x,ly,pos.z)}}
  else{const z=pos.z+44*(1.6-u*3.2);camera.position.set(pos.x+22,19+Math.sin(u*3.14)*9,z);tmp.set(pos.x+22,15,z-40)}
  camera.lookAt(tmp);yaw=face;pitch=-.12;camera.fov=(k===1?46:58)+(camera.aspect<1?14:0);const w=innerWidth,h=innerHeight;if(w>h)camera.setViewOffset(w,h,-w*.2,0,w,h);else camera.setViewOffset(w,h,0,h*(k===1?.14:.1),w,h);camera.updateProjectionMatrix();sky.position.copy(camera.position);hero.visible=true;scarf.visible=opt.heroi==='vagalume'||opt.heroi==='novela';glove.visible=false}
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
  if(vitrine){yaw=face+Math.PI+.45+Math.sin(clock*.5)*.25;pitch=-.04}
  fwd.set(-Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),-Math.cos(yaw)*Math.cos(pitch));
  const first=opt.cam==='olhos'&&!vitrine;hero.visible=!first;scarf.visible=!first&&(opt.heroi==='vagalume'||opt.heroi==='novela');glove.visible=first;
  if(first){eye.copy(pos);eye.y+=.68*kv+(s.ground&&!calm?Math.abs(Math.sin(s.walk*Math.PI))*Math.min(.06,hs*.008):0);camera.position.copy(eye);
    const e=s.rope?tmp.set(.3,-.04,-.66):tmp.set(.36,-.36,-.66);if(s.climb)e.set(.24,-.12+Math.sin(s.walk*Math.PI)*.1,-.42);if(s.ground&&hs>1)e.y+=Math.sin(s.walk*Math.PI)*.03;glove.position.lerp(e,.2);glove.rotation.x+=((s.rope?.7:.15)-glove.rotation.x)*.2}
  else{const base=tmp.copy(pos),perto=Core.near(pos.x,pos.z,30);base.y+=1.1*mix(.4,1,kv);base.y=mix(pos.y,base.y,Core.clear(pos,base,perto,.25));const want=(calm?7:7+sp*.07)*mix(.3,1,kv);tmp2.copy(base).addScaledVector(fwd,-want);tmp2.y+=.6*kv;
    const k=Core.clear(base,tmp2,perto,.35);let t=Math.max(.05,k);if(tmp2.y<.4)t=Math.min(t,Math.max(.12,(base.y-.4)/(base.y-tmp2.y)));
    dist=t<dist?t:mix(dist,t,1-Math.exp(-5*dt));camera.position.copy(base).lerp(tmp2,Math.min(1,dist));if(dist*want<.8*kv)hero.visible=scarf.visible=false;if(vitrine)camera.position.copy(pos).addScaledVector(fwd,-3.6).setY(pos.y+.35)}
  const r=calm||!first?0:clamp((s.vx*Math.cos(yaw)-s.vz*Math.sin(yaw))*-.008,-.14,.14);roll+=(r-roll)*sv(.06);
  camera.rotation.set(pitch,yaw,roll,'YXZ');const f=(first?76:66)+(calm?0:clamp(sp-10,0,30)*.45)+(camera.aspect<1?8:0)+(calm?0:FX.fov);fov+=(f-fov)*(1-Math.exp(-4*dt));camera.fov=vitrine?50:fov;if(vitrine){const w=innerWidth,h=innerHeight;if(w>h)camera.setViewOffset(w,h,-w*.24,0,w,h);else camera.setViewOffset(w,h,0,h*.2,w,h)}else camera.clearViewOffset();camera.updateProjectionMatrix();sky.position.copy(camera.position)}

/* ---------- efeitos de movimento ---------- */
const FX=criaEfeitos(scene,camera),maos=[V(),V()];
const vibra=p=>{if(opt.vib==='sim'&&coarse&&navigator.vibrate)try{navigator.vibrate(p)}catch(e){}};
const estoura=(n,cor,f=5,onde=null)=>{sparks.material.color.set(cor);for(let i=0;i<n;i++){const q=SP[spI++%SP.length];const e=onde?0:.4;q.p.copy(onde||pos);q.v.set((Math.random()-.5)*f*2+s.vx*e,(Math.random()-.2)*f+s.vy*e,(Math.random()-.5)*f*2+s.vz*e);q.t=.35+Math.random()*.25}};

/* ---------- som ---------- */
let ac=null,ruido=null,sfx=null,mus=null,trilha=null,wind=null,master=null,muted=false;try{muted=localStorage.getItem('vagalume-mudo')==='1'}catch(e){}
// O aparelho pode calar o áudio sozinho: ligação, fone, outro aplicativo, economia de bateria. Todo toque confere; se ele não acordar, começa de novo.
let somT=0,somRel=-1,somErros=0;
function vigiaSom(){if(!ac||document.hidden)return;const n=performance.now();if(ac.state!=='running')ac.resume?.()?.catch?.(()=>{});if(n-somT<1200)return;const parado=ac.state!=='running'||ac.currentTime===somRel;somErros=parado&&n-somT<9000?somErros+1:0;somT=n;somRel=ac.currentTime;if(somErros>=2){somErros=0;somRel=-1;refazSom()}}
function refazSom(){const v=ac;ac=null;canto=null;cantando=null;wind=null;trilha=null;try{v.close()}catch(e){}initAudio()}
function initAudio(){if(ac)return vigiaSom();const A=window.AudioContext||window.webkitAudioContext;if(!A)return;ac=new A();master=ac.createGain();master.gain.value=muted?0:1;master.connect(ac.destination);sfx=ac.createGain();sfx.connect(master);mus=ac.createGain();mus.connect(master);abreCanto();
  const buf=ac.createBuffer(1,ac.sampleRate*2,ac.sampleRate),d=buf.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;const n=ac.createBufferSource(),f=ac.createBiquadFilter(),g=ac.createGain();n.buffer=ruido=buf;n.loop=true;f.type='bandpass';f.Q.value=.7;g.gain.value=0;n.connect(f).connect(g).connect(sfx);n.start();wind={f,g};volumes();trilha=criaMusica(ac,ruido,mus,sfx)}
function volumes(){if(!ac)return;mus.gain.setTargetAtTime(opt.musica*opt.musica*2.3,ac.currentTime,.1);sfx.gain.setTargetAtTime(opt.sons*opt.sons,ac.currentTime,.1)}
for(const e of['pointerdown','pointerup','touchend','click','keydown'])addEventListener(e,()=>{initAudio();soltaFita()},{capture:true,passive:true});document.addEventListener('click',e=>{const b=e.target.closest?.('button');if(b&&b.closest('#menu')&&!b.disabled)tone('triangle',660,880,.07,.05)});
function tone(type,a,b,dur,vol,delay=0){if(!ac)return;const o=ac.createOscillator(),g=ac.createGain(),t=ac.currentTime+delay;o.type=type;o.frequency.setValueAtTime(a,t);o.frequency.exponentialRampToValueAtTime(b,t+dur);g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.0001,t+dur);o.connect(g).connect(sfx);o.start(t);o.stop(t+dur)}
function sopro(dur,vol,f0,f1){if(!ac||!ruido)return;const n=ac.createBufferSource(),f=ac.createBiquadFilter(),g=ac.createGain(),t=ac.currentTime;n.buffer=ruido;f.type='bandpass';f.Q.value=1.4;f.frequency.setValueAtTime(f0,t);f.frequency.exponentialRampToValueAtTime(f1,t+dur);g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(vol,t+dur*.3);g.gain.exponentialRampToValueAtTime(.0001,t+dur);n.connect(f).connect(g).connect(sfx);n.start(t,Math.random());n.stop(t+dur)}
const ESC=[0,2,4,7,9,12,14,16,19,21,24],nota=i=>392*Math.pow(2,ESC[Math.min(i,10)]/12);
// canto da galinha: áudio enviado pelo dono do jogo, embutido; se o aparelho não abrir o arquivo, toca o cacarejo sintetizado
let canto=null,cantando=null;
function abreCanto(){try{const b=atob(cantoURL.split(',')[1]),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);ac.decodeAudioData(u.buffer,x=>{canto=x},()=>{})}catch(e){}}
function tocaCanto(){if(cantando){const{o,g}=cantando;g.gain.setTargetAtTime(0,ac.currentTime,.015);o.stop(ac.currentTime+.1)}const o=ac.createBufferSource(),g=ac.createGain();o.buffer=canto;g.gain.value=.9;o.connect(g).connect(sfx);o.start();const eu=cantando={o,g};o.onended=()=>{if(cantando===eu)cantando=null}}
// cacarejo: três "có" curtos e um "coóó" comprido, com garganta rouca e eco de rua
// O canto sai primeiro pelo tocador comum do aparelho, que não depende do motor de som do jogo; se ele recusar, vai pelo motor.
let fita=null,fitaOk=false,fitaDiz='';
function abreFita(){if(fita)return;try{fita=new Audio(cantoURL);fita.preload='auto';fita.setAttribute('playsinline','')}catch(e){fita=null}}
// alguns aparelhos só liberam o tocador dentro de um toque: o primeiro toque o abre em silêncio
function soltaFita(){abreFita();if(!fita||fitaOk||!fita.paused)return;fita.muted=true;fita.play().then(()=>{fitaOk=true;if(fita.muted){fita.pause();fita.currentTime=0}}).catch(()=>{}).finally(()=>{fita.muted=false})}
function cacarejo(){if(muted||!opt.sons)return;abreFita();if(!fita)return cantoMotor();fita.muted=false;fita.volume=Math.min(1,opt.sons*opt.sons);try{fita.currentTime=0}catch(e){}
  let p;try{p=fita.play()}catch(e){}if(!p)return cantoMotor();let foi=false;const motor=()=>{if(!foi){foi=true;fitaDiz='motor';cantoMotor()}};p.then(()=>{if(foi&&ac)fita.pause();else{foi=fitaOk=true;fitaDiz='tocador'}}).catch(motor);setTimeout(motor,350)}
function cantoMotor(){if(!ac)return;if(canto)return tocaCanto();const voz=(d,dur,a,b,c,vol)=>{const t=ac.currentTime+d,o=ac.createOscillator(),o2=ac.createOscillator(),l=ac.createOscillator(),lg=ac.createGain(),f1=ac.createBiquadFilter(),f2=ac.createBiquadFilter(),g=ac.createGain();o.type='sawtooth';o2.type='square';for(const[x,k]of[[o,1],[o2,1.008]]){x.frequency.setValueAtTime(a*k,t);x.frequency.exponentialRampToValueAtTime(b*k,t+dur*.45);x.frequency.exponentialRampToValueAtTime(c*k,t+dur)}l.frequency.value=38;lg.gain.value=a*.05;l.connect(lg);lg.connect(o.frequency);lg.connect(o2.frequency);f1.type=f2.type='bandpass';f1.frequency.setValueAtTime(900,t);f1.frequency.linearRampToValueAtTime(1500,t+dur*.5);f1.Q.value=3;f2.frequency.value=2700;f2.Q.value=4;g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(vol,t+.018);g.gain.setValueAtTime(vol,t+dur*.6);g.gain.exponentialRampToValueAtTime(.0001,t+dur);for(const x of[o,o2]){x.connect(f1);x.connect(f2);x.start(t);x.stop(t+dur)}f1.connect(g);f2.connect(g);g.connect(sfx);l.start(t);l.stop(t+dur)};
  for(const[e,v]of[[0,1],[.29,.22]]){voz(e,.085,430,560,400,1.9*v);voz(e+.12,.085,450,590,410,2.1*v);voz(e+.24,.5,520,980,560,3.7*v)}}
const SND={manobra:()=>sopro(.3,.22,500,1500),girou:()=>{const f=nota(mano.tipos);tone('triangle',f,f,.22,.1);tone('sine',f*2,f*2,.18,.05,.04)},perfeita:()=>{sopro(.45,.3,400,2400);tone('sine',523,1046,.18,.09)},rola:()=>sopro(.25,.2,300,140),tombo:()=>{tone('sine',240,60,.3,.2);sopro(.2,.2,200,90)},cabo:()=>{tone('triangle',420,1250,.13,.12);sopro(.12,.14,1800,5200)},puxa:()=>{tone('triangle',330,1500,.2,.13);sopro(.35,.28,500,3200)},chegou:()=>{tone('sine',300,150,.12,.14);tone('triangle',880,1180,.12,.07)},estica:()=>tone('triangle',160,210,.25,.1),lanca:()=>{tone('triangle',200,1400,.3,.16);sopro(.6,.42,300,2800)},turbo:()=>{tone('sawtooth',90,340,.45,.07);sopro(.6,.36,350,2600)},parou:()=>{tone('triangle',300,220,.25,.07);sopro(.4,.16,900,600)},picada:()=>{tone('sawtooth',420,130,.6,.05);sopro(.7,.3,1600,350)},retomada:()=>{tone('sawtooth',110,520,.4,.08);tone('triangle',523,1046,.25,.08,.05);sopro(.5,.36,300,2400)},imanta:()=>{tone('square',220,110,.09,.09);tone('sine',1320,1320,.35,.05);tone('sine',1980,1980,.28,.03,.02)},corrente:()=>sopro(1,.2,300,1300),mergulha:()=>sopro(.7,.3,900,260),saida:()=>sopro(.45,.32,300,1700),engate:()=>{tone('sine',523,1046,.18,.08);tone('triangle',784,1568,.2,.05)},partiu:()=>tone('triangle',900,200,.16,.1),nada:()=>tone('sine',240,190,.09,.06),desliza:()=>{sopro(.7,.3,1500,380);tone('sine',190,90,.25,.08)},longo:()=>{sopro(.35,.26,500,2200);tone('triangle',300,760,.18,.1)},impacto:()=>{tone('sine',95,32,.4,.36);sopro(.4,.4,420,90)},deslizou:()=>sopro(.8,.34,1300,320),cravado:()=>{sopro(.7,.32,1700,380);tone('sine',659,1318,.2,.09);tone('triangle',988,988,.22,.05,.06)},correu:()=>sopro(.3,.14,700,1100),solta:()=>tone('sine',700,330,.11,.07),buzinaco:()=>{for(let i=0;i<4;i++){const f=[392,330,440,294][i],a=.35+i*.17;tone('square',f,f-2,.2,.035,a);tone('square',f*1.26,f*1.25,.2,.03,a)}},roeu:()=>{for(let i=0;i<5;i++)tone('square',1500+i%2*500,700,.03,.05,i*.055);sopro(.3,.2,2400,3800);tone('triangle',620,1250,.22,.1,.12)},susto:()=>{for(let i=0;i<3;i++)tone('triangle',520+i*130,900+i*170,.2,.05,.25+i*.09)},carro:()=>{tone('sine',120,34,.45,.4);sopro(.5,.45,700,120);tone('square',330,90,.3,.06,.05)},canta:()=>cacarejo(),poder:()=>{if(opt.heroi==='galinha')return cacarejo();if(opt.heroi==='pintinho'){tone('sine',2300,3300,.09,.1);tone('sine',2500,3500,.09,.1,.1);tone('sine',90,36,.3,.3);return}if(opt.heroi==='esquilo'){for(let i=0;i<3;i++)tone('triangle',1700,2300,.05,.07,i*.06);return}const f={parafuso:180,mare:260,novela:880,dobra:520,mola:150}[opt.heroi]||400;tone('triangle',f,f*(s.k<1?.4:2),.22,.1)},buzina:()=>{if(opt.bio===3||opt.bio===4){SND.pulo();return}tone('square',392,390,.22,.05);tone('square',494,492,.22,.05)},passo:()=>tone('sine',130,70,.06,.1),pulo:()=>tone('sine',220,420,.12,.07),pouso:()=>tone('sine',140,50,.14,.2),parede:()=>tone('sine',170,90,.1,.1),ima:()=>{tone('square',900,520,.035,.03);tone('sine',240,130,.07,.12)},
 lanterna:()=>{const n=[392,440,523,587,659][Math.floor(Math.random()*5)];tone('sine',n,n,.9,.12);tone('sine',n*1.5,n*1.5,1.1,.07,.1)}};
$('btsom').onclick=async()=>{const d=$('somdiz');if(muted)setMute(false);if(opt.sons<.3){opt.sons=1;$('sons').value=1;save()}initAudio();volumes();if(!ac){cacarejo();d.textContent='Só o canto funciona neste aparelho: o motor de som não abriu.';return}
  d.textContent='Testando…';try{await Promise.race([ac.resume(),new Promise(r=>setTimeout(r,700))])}catch(e){}if(ac.state!=='running'){refazSom();await new Promise(r=>setTimeout(r,400))}await new Promise(r=>setTimeout(r,canto?0:350));cacarejo();for(let i=0;i<3;i++)tone('triangle',660+i*220,660+i*220,.25,.3,2.4+i*.35);await new Promise(r=>setTimeout(r,500));d.textContent=`Você deve ouvir a galinha e, depois, três bipes. Não ouviu nada? Aumente o volume de mídia. (canto: ${fitaDiz||'sem resposta'}; bipes: ${ac?.state==='running'?'ligados':'bloqueados'})`};
function setMute(m){muted=m;if(m)fita?.pause();if(master)master.gain.value=m?0:1;$('mutep').setAttribute('d',m?'M17 9l5 6M22 9l-5 6':'M16.5 9a4 4 0 010 6M19 6.5a8 8 0 010 11');$('mute').setAttribute('aria-label',m?'Ligar som':'Desligar som');try{localStorage.setItem('vagalume-mudo',m?'1':'0')}catch(e){}}

/* ---------- controles ---------- */
const pad={on:false,x:0,y:0,b:[],foi:0};const keys=new Set(),K=(...c)=>c.some(k=>keys.has(k)),look={id:null,x:0,y:0},stick={id:null,x:0,y:0,cx:0,cy:0},autoP={id:null,x:0};let mouse=false,mouse2=false,ropeBtn=null,pegou=false,puxaBtn=null,pegouP=false,puloBtn=null,desBtn=null,pegouD=false,presa=false,heading=0,locked=false,skipMove=0,moveYaw=0,moveA=0,moveOn=false;
const cv=$('c'),jump=(so)=>{if(s.ground||(s.wall&&!s.rope)||(so===true&&!s.rope))inp.jump=true},isAuto=()=>coarse&&opt.ctl==='auto'&&!pad.on,comCabo=()=>opt.heroi==='vagalume';
const turn=(dx,dy,k)=>{yaw-=dx*k*opt.sens;pitch=clamp(pitch-dy*k*opt.sens,-1.35,1.25);if(Math.abs(dx)+Math.abs(dy)>1)lookIdle=0};
addEventListener('keydown',e=>{
  if(!playing){if(e.code==='Escape'&&!e.repeat){if(tela==='pausa')start();else volta()}return}
  if(e.code==='Escape'||e.code==='KeyP'){if(!e.repeat)pause();return}
  if(e.repeat)return;if(e.code==='KeyM')setMute(!muted);if(playing&&e.code==='KeyB')danca?paraDanca():abreDancas($('dancas').hidden);{const n=+(/^Digit([1-9])$/.exec(e.code)||[])[1];if(playing&&n&&DANCAS[n-1])dancar(DANCAS[n-1].id)}if(e.code==='KeyV'){opt.cam=opt.cam==='tras'?'olhos':'tras';save();apply()}
  if(['Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code))e.preventDefault();keys.add(e.code);if(e.code==='Space')jump(true);if(e.code==='KeyE'&&comCabo())jump()});
addEventListener('keyup',e=>keys.delete(e.code));
document.addEventListener('pointerlockchange',()=>{const l=document.pointerLockElement===cv;if(locked&&!l&&playing)pause();locked=l;skipMove=1});
addEventListener('mousemove',e=>{if(!playing||coarse)return;if(skipMove){skipMove=0;return}turn(e.movementX,e.movementY,.0024)});
cv.addEventListener('pointerdown',e=>{if(!playing)return;e.preventDefault();
  if(e.pointerType==='mouse'){if(e.button===2)mouse2=true;if(e.button)return;lock();mouse=pegou=true;if(comCabo())jump();return}
  try{cv.setPointerCapture(e.pointerId)}catch(_){}
  if(isAuto()){if(autoP.id===null){autoP.id=e.pointerId;pegou=true;autoP.x=e.clientX;if(comCabo()){if(s.climb)heading+=Math.PI/2;jump()}else if(opt.heroi==='mare'&&s.ground)jump()}return}
  if((opt.lado==='esq'?innerWidth-e.clientX:e.clientX)<innerWidth*.42&&stick.id===null){const r=$('stick').getBoundingClientRect();stick.id=e.pointerId;stick.cx=r.left+r.width/2;stick.cy=r.top+r.height/2;stickMove(e)}
  else if(look.id===null){look.id=e.pointerId;look.x=e.clientX;look.y=e.clientY}});
function stickMove(e){let x=(e.clientX-stick.cx)/52,y=(e.clientY-stick.cy)/52;const m=Math.hypot(x,y);if(m>1){x/=m;y/=m}stick.x=m<.12?0:x;stick.y=m<.12?0:y;$('knob').style.transform=`translate(${x*36}px,${y*36}px)`}
addEventListener('pointermove',e=>{if(e.pointerType==='mouse')return;if(e.pointerId===stick.id)stickMove(e);
  if(e.pointerId===autoP.id){heading-=(e.clientX-autoP.x)*.007*opt.sens;autoP.x=e.clientX}
  if(e.pointerId===look.id){turn(e.clientX-look.x,e.clientY-look.y,.0055);look.x=e.clientX;look.y=e.clientY}});
function up(e){if(e.pointerType==='mouse'){if(e.button===2)mouse2=false;else mouse=false}if(e.pointerId===stick.id){stick.id=null;stick.x=stick.y=0;$('knob').style.transform=''}if(e.pointerId===look.id)look.id=null;if(e.pointerId===autoP.id)autoP.id=null;if(e.pointerId===ropeBtn)ropeBtn=null;if(e.pointerId===puxaBtn)puxaBtn=null;if(e.pointerId===puloBtn)puloBtn=null;if(e.pointerId===desBtn)desBtn=null}
addEventListener('pointerup',up);addEventListener('pointercancel',up);
$('rope').addEventListener('pointerdown',e=>{e.preventDefault();$('rope').setPointerCapture(e.pointerId);ropeBtn=e.pointerId;pegou=true;presa=opt.fio==='tocar'&&comCabo()&&!presa;if(comCabo())jump();if(look.id===null){look.id=e.pointerId;look.x=e.clientX;look.y=e.clientY}});
$('jump').addEventListener('pointerdown',e=>{e.preventDefault();$('jump').setPointerCapture(e.pointerId);puloBtn=e.pointerId;jump(true)});
$('puxa').addEventListener('pointerdown',e=>{e.preventDefault();$('puxa').setPointerCapture(e.pointerId);puxaBtn=e.pointerId;pegouP=true;if(look.id===null){look.id=e.pointerId;look.x=e.clientX;look.y=e.clientY}});
$('desliza').addEventListener('pointerdown',e=>{e.preventDefault();$('desliza').setPointerCapture(e.pointerId);desBtn=e.pointerId;pegouD=true;if(look.id===null){look.id=e.pointerId;look.x=e.clientX;look.y=e.clientY}});
addEventListener('contextmenu',e=>e.preventDefault());
function clearInput(){keys.clear();mouse=mouse2=false;presa=false;ropeBtn=puxaBtn=puloBtn=desBtn=look.id=stick.id=autoP.id=null;stick.x=stick.y=0;$('knob').style.transform='';inp.jump=false}
// Controle Bluetooth: alavancas andam e olham, A pula, gatilho direito é cabo ou poder, esquerdo ou X é o puxão, Start pausa. Nos menus: direcional, A e B.
function lePad(dt){const L=navigator.getGamepads?[...navigator.getGamepads()].filter(g=>g&&g.connected):[];if(!L.length){pad.on=false;pad.x=pad.y=0;pad.b=[];return}
  const g=L.find(g=>g.mapping==='standard')||L[0],a=k=>{const v=g.axes[k]||0;return Math.abs(v)<.16?0:(v-Math.sign(v)*.16)/.84},b=g.buttons.map(q=>q.pressed||q.value>.4),novo=k=>!!b[k]&&!pad.b[k],dir=[novo(12)||novo(14),novo(13)||novo(15)];
  if(b.some(Boolean)||[0,1,2,3].some(a))pad.on=true;else if(stick.id!==null||autoP.id!==null)pad.on=false;
  const y1=a(1);if(!playing){const v=Math.abs(y1)>.6?Math.sign(y1):0;if(v&&v!==pad.v)dir[v>0?1:0]=true;pad.v=v}
  if(playing){pad.x=a(0);pad.y=y1;if(a(2)||a(3))turn(a(2)*dt*620,a(3)*dt*430,.005);if(novo(0))jump(true);if(novo(3))dancar();if(novo(12)||novo(13)){const n=DANCAS.length,i=DANCAS.findIndex(d=>d.id===ultimaDanca);dancar(DANCAS[(i+(novo(13)?1:n-1))%n].id)}if(novo(9)){pad.b=b;pause();return}if(novo(7)||novo(5)){pegou=true;presa=opt.fio==='tocar'&&comCabo()&&!presa;if(comCabo())jump()}if(novo(6)||novo(4)||novo(2))pegouP=true;if(novo(1)){pegouD=true;pad.foi=performance.now()}}
  else{pad.x=pad.y=0;const B=[...document.querySelectorAll('#menu button,#menu input')].filter(e=>!e.disabled&&e.offsetParent),k=B.indexOf(document.activeElement),e=B[k];
    if(e?.type==='range'&&(novo(14)||novo(15))){e[novo(15)?'stepUp':'stepDown']();e.oninput()}
    else if(dir[0]||dir[1]){const q=B[k<0?0:(k+(dir[1]?1:-1)+B.length)%B.length];q?.focus({focusVisible:true});q?.scrollIntoView({block:'nearest'})}
    if(novo(0))e?.click();else if(novo(1)){pad.foi=performance.now();volta()}else if(novo(9)&&tela==='pausa'){$('cont').click()}}
  pad.b=b}
function readInput(dt){inp.poder=mouse2||K('KeyQ')||pegou&&!comCabo();pegou=false;inp.puxa=comCabo()&&(mouse2||K('KeyQ','KeyF')||puxaBtn!==null||pegouP||pad.b[6]||pad.b[4]||pad.b[2]);inp.especial=!!heroi().extra&&(K('KeyF')||puxaBtn!==null||pegouP||!!pad.b[6]||!!pad.b[4]||!!pad.b[2]);pegouP=false;inp.pulo=K('Space')||puloBtn!==null||!!pad.b[0];inp.desliza=K('KeyC','KeyX')||desBtn!==null||pegouD||!!pad.b[1];pegouD=false;inp.fy=Math.sin(pitch); // um toque curto vale mesmo entre dois quadros
 
  if(isAuto()){
    if(s.climb)heading=Math.atan2(s.climb.x,s.climb.z);else if(s.wall){const n=Math.atan2(-s.wall.x,-s.wall.z),d=Math.atan2(Math.sin(heading-n),Math.cos(heading-n));if(Math.abs(d)>1.5708)heading+=0;if(Math.cos(d)<.2)heading+=(d>=0?-1:1)*2.6*dt} // vira para longe da parede
    let hx=-Math.sin(heading),hz=-Math.cos(heading);inp.fx=hx;inp.fz=hz;
    if(Math.abs(hx)>.8||Math.abs(hz)>.8){const c=v=>{const r=((v%CELL)+CELL)%CELL-CELL/2;return clamp(-r*.05,-.5,.5)};if(Math.abs(hx)>Math.abs(hz))hz+=c(s.z);else hx+=c(s.x)} // mantém no meio da rua
    const on=autoP.id!==null||!s.ground,m=Math.max(1,Math.hypot(hx,hz));inp.mx=on?hx/m:0;inp.mz=on?hz/m:0;inp.hold=autoP.id!==null;inp.run=8;return}
  let x=stick.x+pad.x+K('KeyD','ArrowRight')-K('KeyA','ArrowLeft'),y=stick.y+pad.y+K('KeyS','ArrowDown')-K('KeyW','ArrowUp');const m=Math.hypot(x,y);if(m>1){x/=m;y/=m}
  // a direção vale em relação à câmera de quando foi apertada: assim ela pode girar sem entortar o caminho
  const on=m>.01,an=Math.atan2(x,y),da=Math.abs(Math.atan2(Math.sin(an-moveA),Math.cos(an-moveA)));if(!on||!moveOn||da>.35||lookIdle<.8){moveYaw=yaw;moveA=an}moveOn=on;
  const c=Math.cos(moveYaw),q=Math.sin(moveYaw);inp.mx=x*c+y*q;inp.mz=-x*q+y*c;inp.fx=-Math.sin(yaw);inp.fz=-Math.cos(yaw);inp.run=coarse||pad.on||K('ShiftLeft','ShiftRight')?11:7;inp.hold=mouse||K('KeyE')||(opt.fio==='tocar'&&comCabo()?presa:ropeBtn!==null||!!pad.b[7]||!!pad.b[5])}
// Só o Vagalume tem cabo: ajustes e textos de cabo não aparecem com os outros heróis.
const paraHeroi=t=>comCabo()?t.replace('o cabo ou um poder','o cabo').replace(' Sem cabo, toques curtos valem',''):t.replace('o cabo ou um poder','o poder').replace('Sem cabo, toques curtos valem','Toques curtos no chão valem');
const help=()=>{for(const k of['lfio','lbpux'])if($(k))$(k).hidden=!comCabo();const{botao:p,txt:como,poder}=heroi(),cb=!poder;const fios=c=>cb?[['Puxão',`${c}: um toque puxa até o losango; quanto mais longe, mais rápido`],['Lançamento',`no chão ou na parede, segure ${c==='botão Puxão'?'Puxão':'a mesma tecla'}, espere esticar e solte`],['Mergulho',`segure ${coarse?'Pulo':'Espaço'} no ar; solte e lance o cabo`],['Corrida na parede','passe rápido e de lado, encostando nela']]:[];const tb=(c,d,j)=>opt.heroi==='parafuso'?[['Turbo',`${c} no ar, com ${j}: acelera e gasta mais bateria`],['Voo parado',`${c} no ar, sem direção: fica no lugar`],['Mergulho e retomada',`segure ${d} no ar para mergulhar; solte e voe para subir com força`],['Metal','passarelas, helipontos e contêineres puxam o pouso e recarregam rápido'],['Correntes de ar','as colunas de vento nos cruzamentos sobem de graça e carregam a bateria']]:[];const r=!coarse?[['Andar','W A S D ou setas; Shift corre'],['Olhar','mova o mouse'],['Pular','Espaço, também na parede'],['Manobra','Espaço no ar; a direção escolhe qual'],['Escalar','ande contra a parede; Espaço solta'],cb?['Cabo de luz','segure o botão do mouse ou E; prende no prédio do seu caminho. Solte para voar']:[p,`botão do mouse, E ou Q. ${como}`],...fios('Q, F ou botão direito'),...tb('F','C ou X','uma direção'),['Deslizar e pousar','C ou X: correndo, desliza; pule durante o deslize para ir longe. No ar, aperte pouco antes do chão para um pouso perfeito'],['Câmera','V']]
  :opt.ctl==='auto'?[...(cb?[['Balançar','segure a tela; solte para voar'],['Manobra','solte na subida']]:[[p,`segure a tela. ${como}`]]),['Virar','arraste o dedo enquanto segura'],['Escalar','voe de frente para a parede, sem tocar na tela'],...tb('botão Turbo','Deslizar','a tela').slice(0,1)]:[['Andar','joystick à esquerda'],['Olhar','arraste o lado direito'],cb?['Cabo de luz','segure o botão Cabo; prende no prédio do seu caminho. Solte para voar']:[p,`segure o botão ${p}. ${como}`],['Pular','botão Pulo, também na parede'],['Manobra','Pulo no ar; o joystick escolhe qual'],['Escalar','ande contra a parede; Pulo solta'],['Deslizar e pousar','botão Deslizar: correndo, desliza; pule durante o deslize para ir longe. No ar, toque pouco antes do chão para um pouso perfeito'],...fios('botão Puxão'),...tb('botão Turbo','Deslizar','o joystick inclinado')];
  r.push(['Animações',coarse?'botão da nota musical, no alto da tela; ande ou pule para parar':'B abre a lista; de 1 a 7 faz na hora. Ande ou pule para parar']);r.push(['Controle Bluetooth',`Y dança e o direcional para cima ou para baixo troca a animação; alavancas andam e olham; A pula; gatilho direito: ${cb?'cabo':p}${cb?'; esquerdo ou X: puxão':heroi().extra?`; esquerdo ou X: ${heroi().extra.toLowerCase()}`:''}; B: deslizar; Start pausa`]);$('help').innerHTML=r.map(a=>`<dt>${a[0]}</dt><dd>${a[1]}</dd>`).join('')};
function lock(){if(coarse||document.pointerLockElement===cv||!cv.requestPointerLock)return;try{const p=cv.requestPointerLock();if(p&&p.catch)p.catch(()=>{})}catch(e){}}
let cell='';const heroi=()=>HEROIS.find(h=>h.id===opt.heroi);
function apply(){document.querySelectorAll('.seg button').forEach(b=>b.setAttribute('aria-pressed',String(opt[b.dataset.k]===b.dataset.v)));
  const g=graf(),c=G.CFG[g];U.uDetail.value=+(g>1);G.mudaNivel(g);G.carregaFotos(g,renderer.capabilities.getMaxAnisotropy());sun.castShadow=!!c.sombra;if(c.sombra&&sun.shadow.mapSize.x!==c.sombra){sun.shadow.mapSize.set(c.sombra,c.sombra);sun.shadow.map?.dispose();sun.shadow.map=null}if(c.sombra){const a=c.area;Object.assign(sun.shadow.camera,{left:-a,right:a,top:a,bottom:-a,near:10,far:400});sun.shadow.camera.updateProjectionMatrix();sun.shadow.normalBias=a/c.sombra*2.2}sombras.m.material.opacity=sombrasV.m.material.opacity=c.sombra?.5:1;cell='';clearInput();heading=Math.round(yaw/(Math.PI/2))*Math.PI/2;help();document.body.classList.toggle('grande',opt.tam==='grande');document.body.classList.toggle('canhoto',opt.lado==='esq');$('fps').hidden=opt.fps!=='sim';if(opt.qual!=='auto')nivel={baixa:3,media:1,alta:0}[opt.qual];$('touch').hidden=!(coarse&&playing&&opt.ctl==='joystick');$('rope').textContent=heroi().botao||'Cabo';$('puxa').textContent=heroi().extra||'Puxão';$('puxa').className='act';$('puxa').hidden=!(coarse&&playing&&(heroi().extra||comCabo()&&opt.bpux==='sim'));resize()}
function resize(){renderer.setPixelRatio(Math.min(CFG().dpr,devicePixelRatio||1)*[1,.82,.66,.54][nivel]);renderer.setSize(innerWidth,innerHeight,false);camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix()}
addEventListener('resize',resize);
let nivel=0,modo=null,ultimo=['passeio',0],tela='inicio',anterior='inicio',avisoT=0,adapta=true,qT=0,qN=0;const MAPAS=5+CIDADES.length,lits=Array.from({length:MAPAS},(_,i)=>i?new Set():s.lit);
const vazio=()=>({recorde:0,estrelas:Array(12).fill(0),tempos:Array(12).fill(0)}),progs=Array.from({length:MAPAS},vazio);let prog=progs[0];
try{const o=JSON.parse(localStorage.getItem('vagalume3d-progresso')||'{}'),l=Array.isArray(o.mapas)?o.mapas:[o];l.slice(0,MAPAS).forEach((p,b)=>{if(!p)return;const g=progs[b];if(p.recorde>0)g.recorde=Math.floor(p.recorde);for(let i=0;i<12;i++){g.estrelas[i]=clamp(Math.floor(p.estrelas?.[i])||0,0,3);g.tempos[i]=Math.max(0,+p.tempos?.[i]||0)}})}catch(e){}
let perfil=Perfil.carrega(localStorageSeguro(),Prog.base()),mano=Mano.novo(),aula=null,melhorRodada=0,feedT=0;const salvaPerfil=()=>Perfil.salva(perfil,localStorageSeguro());
function localStorageSeguro(){try{return localStorage}catch(e){return{getItem:()=>null,setItem(){}}}}
const grava=()=>{try{localStorage.setItem('vagalume3d-progresso',JSON.stringify({mapas:progs}))}catch(e){}},EST=n=>'★'.repeat(n)+'☆'.repeat(3-n),seg=t=>`${Math.floor(t/60)}:${String(Math.floor(t%60)).padStart(2,'0')}`;
const BIOMAS=[['Cidade','Prédios coloridos, trânsito e gente na calçada','#d9785f'],['Porto','Farol, pórticos, vila de pescadores e ruas de água','#3f93b0'],['Serra Nevada','Pico nevado, chalés, lago congelado e igreja','#dfeaf7'],['Cânion','Arcos de pedra, vila de barro, mina e oásis','#c9673a'],['Floresta Gigante','Cachoeiras, ruínas, casas na árvore e cogumelos','#5a9440']],TEXTO={herois:['Heróis',''],progresso:['Progresso',''],biomas:['Biomas','Cada bioma tem suas fases e seu recorde.'],desafios:['Desafios','Valem em qualquer mapa, com o herói que você escolher.'],cidades:['Cidades','Cada cidade tem pontos famosos, 12 fases e recorde.'],inicio:['Vagalume 3D',''],fases:['Fases','Passe pelos arcos de luz e entregue a encomenda no telhado marcado.'],ajustes:['Ajustes',''],pausa:['Pausa','A cidade espera por você.']};
const fichaDanca=(d,i)=>{const b=document.createElement('button');b.className='danca';b.dataset.danca=d.id;b.setAttribute('aria-pressed',String(danca?.id===d.id));b.innerHTML=(coarse?'':`<i>${i+1}</i> `)+d.nome;b.onclick=()=>{b.blur();dancar(d.id)};return b};
let ultimaTela='';function mostra(t,titulo,sub){if(t==='inicio'||t==='desafios')devolve();if(t!=='ajustes')anterior=t;tela=t;document.querySelectorAll('section[data-tela]').forEach(e=>e.hidden=e.dataset.tela!==t);const x=TEXTO[t]||[titulo,sub];$('title').textContent=x[0];$('sub').textContent=x[1];$('sub').hidden=!x[1];$('menu').hidden=false;if(t!==ultimaTela)$('menu').scrollTop=0;ultimaTela=t;
  if(t!=='herois')paraDanca();abreDancas(false);$('dancar').hidden=true;
  vitrine=t==='herois';$('menu').classList.toggle('claro',vitrine);if(t==='herois'){$('lher').replaceChildren(...HEROIS.map(h=>{const ok=liberado(h),b=document.createElement('button');b.className='ficha';b.disabled=!ok;b.setAttribute('aria-pressed',String(h.id===opt.heroi));b.innerHTML=`<b>${h.nome}</b><span>${ok?h.papel:'Nível '+h.nv}</span>`;b.style.borderColor=CORHEROI[h.id];b.onclick=()=>{trocaHeroi(h.id);mostra('herois')};return b}));$('txher').textContent=heroi().txt;$('lani').replaceChildren(...DANCAS.map(fichaDanca));$('lher').querySelector('[aria-pressed=true]')?.scrollIntoView({inline:'center',block:'nearest'})}if(t==='herois')mostraVisual();if(t==='progresso')mostraProgresso(aba);
  if(t==='biomas')$('lbio').replaceChildren(...BIOMAS.map((b,i)=>carta(b[0],b[1]+resumo(i),b[2],i===opt.bio,()=>{trocaBioma(i);mostra('biomas')})));
  if(t==='cidades'){$('lcid').replaceChildren(...CIDADES.map((c,i)=>{const ok=liberado(c),b=carta(c.nome,ok?c.txt+resumo(i+5):`Abre no nível ${c.nv}`,c.cor,i+5===opt.bio,()=>{trocaBioma(i+5);mostra('cidades')});b.disabled=!ok;return b}))}
  if(t==='desafios')mostraDesafios();
  document.body.dataset.tela=t;$('menu').firstElementChild.classList.remove('entra');void $('menu').offsetWidth;$('menu').firstElementChild.classList.add('entra');
  if(t==='inicio'){modo=null;const n=Prog.nivel(perfil.xp),e=prog.estrelas.reduce((a,b)=>a+b,0);$('nv').innerHTML=`<b>Nível ${n.n}</b>${barra(n.tem/n.falta)}<span>Missões: ${Prog.missoes(perfil).m.filter(a=>Prog.missao(a).ok).length} de 3</span>`;
    $('onde').textContent=`${heroi().nome} em ${nomeMapa(opt.bio)}`;$('rec').textContent=prog.recorde?`Recorde: ${nf(prog.recorde)}`:'Entregue antes que a luz acabe';$('tot').textContent=`${e} de 36 estrelas`;$('tdes').textContent=`${totalMed()} de ${Des.LISTA.length*3} medalhas`;$('ndes').hidden=diaFeito();
    $('nprog').hidden=!Prog.missoes(perfil).m.some(a=>!Prog.missao(a).ok)}
  if(t==='pausa')$('denovo').hidden=!modo;
  if(t==='fases'){$('grade').replaceChildren(...Modos.FASES.map((f,i)=>{const b=document.createElement('button'),ab=!i||prog.estrelas[i-1]>0;b.disabled=!ab;b.innerHTML=`<b>${i+1}. ${f.nome}</b><span class="est" aria-label="${prog.estrelas[i]} de 3 estrelas">${EST(prog.estrelas[i])}</span><span>${ab?(prog.tempos[i]?'Melhor: '+seg(prog.tempos[i]):f.local||Modos.AREAS[opt.bio][f.d]):'Termine a anterior'}</span>${ab?`<span class="ext${extras().includes(i)?' ok':''}">${extras().includes(i)?'✓ ':'Extra: '}${Des.extra(i,opt.heroi).txt}</span>`:''}`;b.onclick=()=>jogar('fase',i);return b}))}}
const extras=()=>perfil.medalhas[opt.bio]||[],recDes=id=>perfil.desafios[id]||0,totalMed=()=>Des.LISTA.reduce((a,d)=>a+Des.medalha(d,recDes(d.id)),0),diaFeito=()=>perfil.desafios.dia===Prog.hoje(),MED=n=>`<i class="med" aria-label="${n} de 3 medalhas">${[1,2,3].map(k=>`<u class="m${k}${k<=n?' on':''}"></u>`).join('')}</i>`;
function mostraDesafios(){const h=Des.doDia(Prog.hoje()),d=Des.LISTA[h.k],b=document.createElement('button'),cart=(d,k)=>{const v=recDes(d.id),n=Des.medalha(d,v),b=document.createElement('button');b.className='modo';b.style.borderColor=n?['','#c98a5a','#cfd8e6','#ffd34d'][n]:'#5a66a8';b.innerHTML=`<b>${d.nome}${MED(n)}</b><span>${paraHeroi(d.txt)}</span><span>${v?`Melhor: ${nf(v)} ${d.un}. `:''}${n<3?`${['Bronze','Prata','Ouro'][n]}: ${nf(d.m[n])}`:'Todas as medalhas!'}</span>`;b.onclick=()=>jogar('desafio',k);return b};
  b.className='modo dia';b.innerHTML=`<b>Desafio do dia: ${d.nome}</b><span>Mapa: ${nomeMapa(h.mapa)}. ${diaFeito()?'Feito hoje. Pode jogar de novo.':`Chegue a ${nf(d.m[0])} ${d.un} e ganhe 120 XP`}</span>`;b.onclick=()=>{if(opt.bio!==h.mapa)trocaBioma(h.mapa);jogar('desafio',h.k,true)};$('ldes').replaceChildren(b,...Des.LISTA.map(cart))}
let aba='missoes';const CORHEROI={esquilo:'#c9692f',galinha:'#e5484d',pintinho:'#ffd21f',vagalume:'#ffc42e',parafuso:'#f08a2c',mare:'#3f86d6',novela:'#3f9a5f',dobra:'#9a80dc',mola:'#7ed957'};
function bolinha(nome,cor,on,ok,nv,fn){const b=document.createElement('button');b.className='bola';b.disabled=!ok;b.setAttribute('aria-pressed',String(on));b.setAttribute('aria-label',ok?nome:`${nome}, nível ${nv}`);b.innerHTML=`<i style="background:${cor}"></i><span>${ok?nome:'Nível '+nv}</span>`;b.onclick=fn;return b}
function mostraVisual(){const id=opt.heroi,b=new T.Color(),at=perfil.traje[id]||0,ref={vagalume:'#ffc42e',parafuso:'#f08a2c',mare:'#2f6fb5',novela:'#3f9a5f',dobra:'#8a6fc9',mola:'#f0a63a'}[id]||CORHEROI[id];
  $('ltra').replaceChildren(...Prog.TRAJES.map(t=>bolinha(t.nome,'#'+veste(b.set(ref),t).getHexString(),t.id===at,liberado(t),t.nv,()=>{perfil.traje[id]=t.id;vesteHeroi(id);salvaPerfil();mostraVisual()})));
  $('lras').replaceChildren(...Prog.RASTROS.map(t=>bolinha(t.nome,t.id==='iris'?'conic-gradient(#ff6a6a,#ffd34d,#5ff0c0,#6fa8ff,#d47dff,#ff6a6a)':t.cor||heroi().corda[1],t.id===perfil.rastro,liberado(t),t.nv,()=>{perfil.rastro=t.id;vesteHeroi(id);salvaPerfil();mostraVisual()})))}
const barra=(k,cl='')=>`<i class="barra ${cl}"><u style="transform:scaleX(${clamp(k,0,1)})"></u></i>`,nomeMapa=m=>m<5?BIOMAS[m][0]:CIDADES[m-5]?.nome||'';
function mostraProgresso(q){aba=q;document.querySelectorAll('#abas button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.aba===q)));const L=$('lprog'),n=Prog.nivel(perfil.xp);$('nvp').innerHTML=`<b>Nível ${n.n}</b><span>${n.tem} de ${n.falta} XP</span>${barra(n.tem/n.falta)}`;
  if(q==='missoes'){const d=Prog.missoes(perfil);let prox='';for(let k=n.n+1;k<n.n+12&&!prox;k++){const x=Prog.premios(k);if(x.length)prox=`Nível ${k}: ${x.join(', ')}`}
    L.innerHTML=`<p>Três missões por dia, 80 XP cada. Fazendo as três, mais 100.</p>`+d.m.map(a=>{const m=Prog.missao(a);return`<div class="item${m.ok?' ok':''}"><b>${paraHeroi(m.txt)}</b><span>${m.ok?'Completa':nf(m.tem)+' de '+nf(m.n)}</span>${barra(m.tem/m.n)}</div>`}).join('')+(prox?`<div class="item"><b>Próximo prêmio</b><span>${prox}</span></div>`:'')+`<div class="item"><b>Vaga-lumes dourados</b><span>${Object.values(perfil.seg).reduce((a,b)=>a+b.length,0)} de ${MAPAS*5}, cinco em cada mapa, no Passeio livre</span></div>`}
  else if(q==='conquistas')L.innerHTML=`<p>${Object.keys(perfil.conq).length} de ${Prog.CONQUISTAS.length} conquistas</p>`+Prog.CONQUISTAS.map(c=>{const v=perfil.stats[c.stat]||0,ok=!!perfil.conq[c.id];return`<div class="item${ok?' ok':''}"><b>${c.nome}</b><span>${paraHeroi(c.txt)}${ok?'':` (${nf(Math.min(v,c.n))})`}</span>${ok?'':barra(v/c.n)}</div>`}).join('');
  else L.innerHTML=perfil.rank.length?`<p>As melhores Corridas neste aparelho.</p><ol id="rank">`+perfil.rank.map(r=>`<li><b>${nf(r.p)}</b><span>${HEROIS.find(h=>h.id===r.h)?.nome||'Vagalume'}, ${nomeMapa(+r.m||0)}</span></li>`).join('')+'</ol>':'<p>Faça uma Corrida infinita para entrar no ranking.</p>'}
document.querySelectorAll('#abas button').forEach(b=>b.onclick=()=>mostraProgresso(b.dataset.aba));
function mostraXP(){const n=Prog.nivel(perfil.xp),g=perfil.xp-xpRodada;$('resxp').innerHTML=`<div><b>Nível ${n.n}</b><span>${g>0?`+${nf(g)} XP`:''}</span></div>${barra(n.n>Prog.nivel(xpRodada).n?0:Prog.nivel(xpRodada).tem/n.falta)}`;const u=$('resxp').querySelector('u');requestAnimationFrame(()=>requestAnimationFrame(()=>u.style.transform=`scaleX(${n.tem/n.falta})`))}
// vaga-lumes dourados
const segM=Array.from({length:5},()=>{const m=new T.Sprite(new T.SpriteMaterial({map:glowTex,color:'#ffd24a',blending:T.AdditiveBlending,depthWrite:false,transparent:true,fog:false}));m.visible=false;scene.add(m);return m}),segC=new T.InstancedMesh(new T.IcosahedronGeometry(.42,0),new T.MeshBasicMaterial({color:'#fff0a8'}),5);segC.frustumCulled=false;scene.add(segC);const segMx=new T.Matrix4();let segPip=0;
function desenhaSegredos(dt){const L=achados(),on=!modo;let d=1e9;segs.forEach((q,i)=>{const v=on&&!L.includes(i);segM[i].visible=v;const y=q.y+Math.sin(clock*2+i)*.25;if(v){segM[i].position.set(q.x,y,q.z);segM[i].scale.setScalar(5+Math.sin(clock*4+i)*.8);d=Math.min(d,Math.hypot(q.x-s.x,q.y-s.y,q.z-s.z))}segMx.makeRotationY(clock*2+i).scale(tmp.setScalar(v?1:0)).setPosition(q.x,y,q.z);segC.setMatrixAt(i,segMx)});segC.instanceMatrix.needsUpdate=true;segC.visible=on;
  const p=playing&&on&&d<90;$('seg').hidden=!(playing&&on&&(p||label>0));$('seg').textContent=p?`Brilho dourado a ${Math.round(d)} m`:`Vaga-lumes dourados: ${L.length} de 5`;
  if(!playing||!on)return;segPip-=dt;if(p&&segPip<=0){segPip=.35+d/45;tone('sine',1568,1568,.12,.02)}
  const k=Prog.achou(segs,L,s);if(k>=0){L.push(k);fila.push({t:'segredo',txt:`${L.length} de 5 em ${nomeMapa(opt.bio)}`});marca('segredos');xp(40);estoura(20,'#ffd24a',7);SND.lanterna()}}
const resumo=i=>{const e=progs[i].estrelas.reduce((a,b)=>a+b,0),g=(perfil.seg[i]||[]).length,x=(perfil.sec[i]||[]).length;return e||g||x?`\n${e} estrelas, ${g} de 5 dourados, ${x} de ${Secretas.POR_MAPA} secretas`:''};
// Áreas secretas: no Passeio livre, um sussurro avisa que há uma porta por perto; entrar conta uma vez só.
const visitadas=()=>perfil.sec[opt.bio]||(perfil.sec[opt.bio]=[]),chave=new T.Sprite(new T.SpriteMaterial({map:glowTex,color:'#8fe8ff',blending:T.AdditiveBlending,depthWrite:false,transparent:true,fog:false}));chave.visible=false;scene.add(chave);let secPip=0;
function desenhaSecretas(dt){const L=visitadas(),on=playing&&!modo;let m=null,d=1e9;if(on)secs.forEach((q,i)=>{if(L.includes(i))return;const e=Math.hypot(q.x-s.x,q.y-s.y,q.z-s.z);if(e<d){d=e;m=q}});
  chave.visible=!!m&&d<70;if(!m||d>=70)return;chave.position.set(m.x,m.y+Math.sin(clock*2)*.2,m.z);chave.scale.setScalar(4+Math.sin(clock*3)*.6);
  if($('seg').hidden||label>0){$('seg').hidden=false;$('seg').textContent=`Porta escondida por perto: ${L.length} de ${Secretas.POR_MAPA} achadas`}
  if((secPip-=dt)<=0){secPip=.8+d/40;tone('triangle',392,587,.3,.02)}
  const k=Secretas.achou(secs,L,s);if(k>=0){L.push(k);fila.push({t:'secreta',nome:secs[k].nome,txt:`Área secreta ${L.length} de ${Secretas.POR_MAPA} em ${nomeMapa(opt.bio)}`});marca('secretas');xp(80);estoura(26,'#8fe8ff',7);[392,494,587,784].forEach((f,i)=>tone('triangle',f,f,.4,.1,i*.12));vibra([20,40,30]);salvaPerfil()}}
function carta(nome,txt,cor,on,fn){const b=document.createElement('button');b.className='modo';b.style.borderColor=cor;b.setAttribute('aria-pressed',String(on));const a=document.createElement('b'),c=document.createElement('span');a.textContent=nome+(on?'  ✓':'');c.textContent=txt;b.append(a,c);b.onclick=fn;return b}
const abre=()=>CIDADES[opt.bio-5]&&!liberado(CIDADES[opt.bio-5])?0:opt.bio,liberado=x=>(x.nv||1)<=Prog.nivel(perfil.xp).n;
function vesteHeroi(id){const t=Prog.TRAJES[perfil.traje[id]||0]||Prog.TRAJES[0];for(const k in CORES[id])veste(M[k].color.set(CORES[id][k]),t);for(const k in PANO[id]){const m=M[k],t=PANO[id][k];m.roughness=id==='parafuso'?.4:RUG[t];m.metalness=id==='parafuso'?.3:0;if(m.defines.TIPO!==t){m.defines.TIPO=t;m.needsUpdate=true}}if(id==='vagalume'){veste(M.t.color.set('#2f7f86'),t);veste(M.g.color.set('#3f8f7d'),t)}
  H3.cada(id,m=>{if(!m.color||Object.values(M).includes(m)||m.isMeshBasicMaterial)return;if(!corBase.has(m))corBase.set(m,m.color.getHex());const h=corBase.get(m);m.color.setHex(h);if(!FIXAS.has(h.toString(16).padStart(6,'0')))veste(m.color,t)});
  const r=Prog.RASTROS.find(x=>x.id===perfil.rastro)||Prog.RASTROS[0];FX.cor(r.id==='heroi'?HEROIS.find(h=>h.id===id).corda[1]:r.cor||'#ffffff');FX.iris=r.id==='iris'}
function trocaHeroi(id){opt.heroi=id;save();Core.setHeroi(s,id);for(const h of HEROIS)GH[h.id].visible=h.id===id;H3.mostra(id);tam=TAM[id]||1;anelIma.visible=id==='vagalume';luvaAsa.visible=id==='galinha'||id==='pintinho';luvaMao.visible=!luvaAsa.visible;vesteHeroi(id);FIO.limpa();sparks.material.color.set(id==='mare'?'#7fd0ff':'#ffffff');cell='';help()}
function trocaBioma(n){opt.bio=n;save();Core.setBioma(n);Modos.refazFases();prog=progs[n];secs=Secretas.refaz();segs=Prog.segredos();U.uBio.value=EST_();const e=EST_();P.b.m.geometry=GB[e];andando.forEach((p,i)=>p.m.geometry=i&&CD()?.onibus?onibus:GT[e][i]);montaCidade();fogB=[[110,330],[90,300],[45,220],[110,340],[40,215]][n]||[140,430];climaJa=true;aneis.forEach(a=>a.visible=false);
  const b=Core.building(0,0);Object.assign(s,{x:b.cx,y:Core.partida(b)+HALF*s.k,z:b.cz,vx:0,vy:0,vz:0,ground:true,rope:null,climb:null,wall:null,lit:lits[n]});prev.set(s.x,s.y,s.z);sc.forEach((a,k)=>{a.p.set(s.x,s.y+.4,s.z+k*.14);a.o.copy(a.p)});cell='';shown=-1}
function volta(){if(playing){pause();return 1}if(tela==='ajustes'){mostra(anterior);return 1}if(tela!=='inicio'){mostra('inicio');return 1}return 0}
document.querySelectorAll('[data-ir]').forEach(b=>b.onclick=()=>b.dataset.ir==='volta'?volta():mostra(b.dataset.ir));
function aviso(t){$('aviso').textContent=t;$('aviso').style.opacity=1;avisoT=1.4}
// um desafio pode ser de um herói só: troca para ele e devolve o escolhido na volta
let heroiAntes=null;const devolve=()=>{if(heroiAntes){const h=heroiAntes;heroiAntes=null;trocaHeroi(h)}};
function jogar(tipo,n=0,dia=false){const so=tipo==='desafio'?Des.LISTA[n].so:null;if(!so)devolve();else if(opt.heroi!==so){const h=opt.heroi;trocaHeroi(so);heroiAntes=h}ultimo=[tipo,n,dia];modo=tipo==='corrida'?Modos.corrida(Math.floor(Math.random()*1e6)):tipo==='fase'?Modos.fase(n):tipo==='desafio'?Des.novo(n,Math.floor(Math.random()*1e6)):null;if(modo&&dia)modo.dia=true;s.vento=ventoV=null;climaJa=true;if(modo?.c?.noite)time=.93;drMostra=[];
  const[i,j]=modo?modo.inicio:[0,0],b=Core.building(i,j);Object.assign(s,{x:b.cx,y:Core.partida(b)+HALF,z:b.cz,vx:0,vy:0,vz:0,ground:true,rope:null,climb:null,wall:null,wallT:0,lock:0,push:0,lit:modo?new Set():lits[opt.bio]});Core.setHeroi(s,opt.heroi);s.events.length=0;Bichos.limpa();acc=0;mano=Mano.novo();mano.melhor=perfil.melhorCombo;xpRodada=perfil.xp;if(!modo&&!perfil.visitas[opt.bio]){perfil.visitas[opt.bio]=1;marca('mapas',Object.keys(perfil.visitas).length)}melhorRodada=0;FX.limpa();FIO.limpa();preparaFant();$('combo').hidden=true;
  prev.set(s.x,s.y,s.z);pos.copy(prev);sc.forEach((a,k)=>{a.p.set(s.x,s.y+.4,s.z+k*.14);a.o.copy(a.p)});{const m=!modo&&CD()?.marcos[0];if(m)yaw=Math.atan2(-((m.i+(m.n-1)/2)*CELL-s.x),-((m.j+(m.n-1)/2)*CELL-s.z))}if(modo?.alvo)yaw=Math.atan2(-(modo.alvo.x-s.x),-(modo.alvo.z-s.z));face=yaw;pitch=-.12;moveOn=false;start();aula=!modo&&!perfil.aula?Aula.nova({toque:coarse,auto:isAuto(),heroi:heroi()}):null;mostraAula();
  if(modo)aviso(tipo==='desafio'?modo.c.nome:tipo==='fase'?`Fase ${n+1}: ${modo.f.nome}`:'Entregue antes que a luz acabe!')}
let conta_=null;const contaAte=(el,ate,f)=>{conta_={el,ate,f,t:0};el.textContent=f(0)};
function animaResultado(dt){if(!conta_)return;const c=conta_;c.t=Math.min(1,c.t+dt/1.1);const k=1-Math.pow(1-c.t,3),a=Math.floor(c.t*12);c.el.textContent=c.f(c.ate*k);if(a!==c.a&&c.t<1){c.a=a;tone('sine',500+a*45,500+a*45,.05,.04)}if(c.t>=1)conta_=null}
const nf=n=>Math.round(n).toLocaleString('pt-BR');
let xpRodada=0,fila=[],toastT=0,segs=[],secs=[],metros=0;
const MANO_STAT={'Raspão':'raspoes','Rasante':'rasantes','Mergulho':'mergulhos','Atalho':'atalhos'},achados=()=>perfil.seg[opt.bio]||(perfil.seg[opt.bio]=[]);
function marca(stat,q=1){fila.push(...Prog.conta(perfil,stat,q))}
function xp(n){const a=[];Prog.ganha(perfil,n,a);fila.push(...a)}
function mostraToast(dt){if(toastT>0){toastT-=dt;if(toastT<=.25)$('toast').classList.remove('vem');return}if(!fila.length)return;let e=fila.shift();if(e.t==='nivel'){const n=fila.filter(x=>x.t==='nivel');if(n.length){fila=fila.filter(x=>x.t!=='nivel');e={t:'nivel',n:n.at(-1).n,premios:[e,...n].flatMap(x=>x.premios)}}}if(e.txt)e.txt=paraHeroi(e.txt);$('toast').classList.toggle('menu',!playing);const T={conquista:['Conquista: '+e.nome,e.txt],missao:['Missão completa',e.txt],todas:['Missões do dia completas','Bônus de 100 XP'],nivel:['Nível '+e.n,e.premios?.length?'Liberado: '+e.premios.join(', '):'Continue assim'],segredo:['Vaga-lume dourado!',e.txt],secreta:[e.nome,e.txt]}[e.t];
  $('tt').textContent=T[0];$('ts').textContent=T[1];$('toast').dataset.t=e.t;$('toast').classList.add('vem');toastT=2.9;[0,2,4,5].forEach((k,i)=>tone('triangle',nota(k+(e.t==='nivel'?3:0)),nota(k+(e.t==='nivel'?3:0)),.4,.08,i*.09));vibra([15,40,25]);salvaPerfil()}
function mostraAula(){const d=$('dica'),on=!!aula&&!aula.fim&&playing;d.hidden=!on;if(on){$('dt').textContent=aula.L[aula.i].t;$('dn').textContent=`${aula.i+1} de ${aula.L.length}`}}
function fimAula(ok){aula=null;perfil.aula=true;salvaPerfil();mostraAula();aviso(ok?'Você já sabe tudo. Boa viagem!':'Tutorial pulado. Está nos Ajustes.')}
$('dp').onclick=e=>{fimAula(false);e.currentTarget.blur()};$('baula').onclick=()=>{perfil.aula=false;salvaPerfil();jogar('passeio')};
// o que o sistema de manobras devolve vira ponto, texto, som e vibração
function estilo(o){if(o.t==='manobra'){if(MANO_STAT[o.nome])marca(MANO_STAT[o.nome]);if((o.nome!=='Cabo'&&o.nome!=='Impulso')||mano.n<2){$('cn').textContent=o.nome;const b=$('cn');b.classList.remove('pula');void b.offsetWidth;b.classList.add('pula')}return}
  if(modo?.tipo==='corrida'&&modo.fim===null)modo.pontos+=o.p;if(modo?.c?.id==='manobras'&&modo.fim===null)modo.valor+=o.p;melhorRodada=Math.max(melhorRodada,o.p);feedT=1.5;if(o.t==='combo'){marca('nivelCombo',o.p);xp(Math.min(120,o.p/25))}const nv=Mano.nivelCombo(o.p);$('cn').textContent=o.t==='tombo'?'Desequilibrou!':nv||'Combo';$('cp').textContent=`+${nf(o.p)}`;
  if(o.t==='tombo'){perfil.quedas++;return}if(o.recorde&&o.p>perfil.melhorCombo){perfil.melhorCombo=o.p;if(o.p>=300)$('cn').textContent='Seu melhor combo!'}
  if(nv){salvaPerfil();[0,2,4].forEach((k,i)=>{const f=nota(k+(o.p>=2500?3:0));tone('triangle',f,f,.3,.09,i*.08)});vibra(25)}}
function desenhaCombo(dt){if(danAberto&&(Math.hypot(inp.mx,inp.mz)>.25||inp.hold||!s.ground))abreDancas(false); // saiu andando: o painel sai da frente
  feedT-=dt;const c=$('combo'),on=playing&&(mano.n>1||feedT>0);c.hidden=!on;if(!on)return;if(mano.n){$('cp').textContent=nf(mano.pts);$('cm').textContent='x'+mano.mult;$('cb').style.transform=`scaleX(${clamp(mano.t/Mano.TEMPO,0,1)})`;c.dataset.n=mano.mult>5?3:mano.mult>2?2:1}else{$('cm').textContent='';$('cb').style.transform='scaleX(0)'}}
const FANT=Fant.abre(localStorageSeguro());let gravaF=null,fant=null;
const fantM=(()=>{const m=new T.MeshBasicMaterial({transparent:true,opacity:.38,depthWrite:false,blending:T.AdditiveBlending}),g=new T.Group(),c=new T.Mesh(new T.CapsuleGeometry(.24,.75,3,10),m),h=new T.Mesh(new T.SphereGeometry(.24,12,9),m),l=new T.Sprite(new T.SpriteMaterial({map:glowTex,blending:T.AdditiveBlending,depthWrite:false,transparent:true,opacity:.6}));h.position.y=.72;c.position.y=-.1;l.scale.setScalar(2.4);g.add(c,h,l);g.visible=false;g.userData.m=m;scene.add(g);return g})();
function preparaFant(){gravaF=fant=null;if(modo?.tipo!=='fase')return;gravaF=Fant.grava(opt.heroi);const g=opt.fant==='sim'&&FANT.pega(opt.bio,modo.n);if(g){fant=Fant.toca(g);fantM.userData.m.color.set((HEROIS.find(h=>h.id===g.h)||HEROIS[0]).corda[1])}}
function desenhaFant(){const on=!!fant&&playing&&modo?.tipo==='fase'&&modo.andou&&modo.tempo<fant.t;fantM.visible=on;if(!on)return;const[x,y,z]=fant.em(modo.tempo),d=Math.hypot(x-camera.position.x,y-camera.position.y,z-camera.position.z);fantM.position.set(x,y,z);fantM.userData.m.opacity=.38*clamp((d-2)/3,0,1)}
function acontece(r){
  if(r==='arco'){SND.lanterna();if(gravaF){const k=gravaF.a.push(modo.tempo)-1,d=fant?.a[k]?modo.tempo-fant.a[k]:null;if(d!==null)aviso(`${Math.abs(d).toFixed(1).replace('.',',')} s ${d<=0?'na frente':'atrás'}`)}return}
  if(r==='choque'){sopro(.35,.5,900,120);tone('square',190,70,.3,.09);FX.treme(.9);vibra([40,30,60]);estoura(18,'#ff6a55',7);aviso(modo.tipo==='corrida'?'Drone! Menos 4 s de luz':`Drone! ${modo.vidas===1?'Resta 1 vida':modo.vidas>0?`Restam ${modo.vidas} vidas`:'Acabaram as vidas'}`);return}
  if(r==='rente'){tone('sine',880,1320,.14,.07);aviso(modo.tipo==='corrida'?`Rente ao drone! +${50*modo.mult}`:'Rente ao drone!');return}
  if(r==='luz'||r==='ponto'){SND.lanterna();vibra(12);if(modo.c.un==='entregas'){marca('entregas');xp(8);aviso(`Entrega ${modo.valor}!`)}else if(r==='luz'){xp(3);aviso(`Luz ${modo.valor}! Mais ${Math.round(modo.ganho)} s`)}return}
  if(r==='entrega'){marca('entregas');xp(12);SND.lanterna();tone('triangle',523,784,.25,.12,.12);aviso(`Entrega! +${100*modo.mult}`);return}
  {const o=[];Mano.fecha(mano,o);const p=modo.fim;modo.fim=null;o.forEach(estilo);modo.fim=p;salvaPerfil()}
  playing=false;mostraAula();$('combo').hidden=true;avisoT=0;$('aviso').style.opacity=0;$('pause').hidden=$('dancar').hidden=true;paraDanca();abreDancas(false);if(wind)wind.g.gain.value=0;const v=r==='vitoria';$('prox').hidden=true;$('outra').className='pri';
  if(v){[523,659,784].forEach((f,i)=>tone('triangle',f,f,.35,.12,i*.13));const n=modo.n,antes=prog.estrelas[n],novo=!prog.tempos[n]||modo.tempo<prog.tempos[n];prog.estrelas[n]=Math.max(prog.estrelas[n],modo.estrelas);if(novo)prog.tempos[n]=modo.tempo;grava();const venceu=fant&&modo.tempo<fant.t;if(gravaF){Fant.anota(gravaF,s,modo.tempo);FANT.guarda(opt.bio,n,Fant.fecha(gravaF,modo.tempo))}marca('fases');xp(15);if(modo.estrelas>antes){marca('estrelas',modo.estrelas-antes);xp(40*(modo.estrelas-antes))}const ex=Des.cumpriu(modo,melhorRodada,opt.heroi),exN=ex&&!extras().includes(n);if(exN){(perfil.medalhas[opt.bio]||=[]).push(n);marca('medalhas');xp(35)}
    $('res').innerHTML=`<span class="est anima" aria-label="${modo.estrelas} de 3 estrelas">${[1,2,3].map(k=>`<i class="${k<=modo.estrelas?'on':''}">★</i>`).join('')}</span><b>${seg(modo.tempo)}</b>${modo.estrelas<3?`Para 3 estrelas: até ${seg(modo.f.ouro)}`:'Tempo perfeito!'}<br><span class="ext${ex?' ok':''}">${ex?'✓ ':'Extra: '}${Des.extra(n,opt.heroi).txt}${exN?', medalha nova!':''}</span>${melhorRodada?`<br>Melhor combo: ${nf(melhorRodada)}`:''}${fant?`<br>${venceu?'Você venceu seu fantasma!':'O fantasma fez '+seg(fant.t)}`:''}`;$('prox').hidden=n>=11;if(n<11)$('outra').className='sec';mostra('fim','Entrega feita!',`Fase ${n+1}: ${modo.f.nome}`)}
  else if(r==='desafio'){const d=modo.c,v=Math.floor(modo.valor),antes=Des.medalha(d,recDes(d.id)),n=Des.medalha(d,v),rec=v>recDes(d.id);if(rec)perfil.desafios[d.id]=v;if(v>0)marca('desafios');xp(5+n*8);if(n>antes){marca('medalhas',n-antes);xp(35*(n-antes))}
    let dia='';if(modo.dia&&n>0&&!diaFeito()){perfil.desafios.dia=Prog.hoje();xp(120);dia='<br>Desafio do dia completo: 120 XP'}[330,392,523,659].slice(0,n+1).forEach((f,i)=>tone('triangle',f,f,.35,.12,i*.13));
    $('res').innerHTML=`${MED(n)}<b>${nf(v)} ${d.un}</b>${rec?'Seu melhor resultado!':'Seu melhor: '+nf(recDes(d.id))}<br>${n<3?`${['Bronze','Prata','Ouro'][n]}: ${nf(d.m[n])} ${d.un}`:'Medalha de ouro!'}${dia}`;mostra('fim',{lava:'Tocou na lava!',drones:'Três batidas!',tempo:'Tempo!'}[modo.fim],d.nome)}
  else{tone('sine',330,90,.5,.16);const p=Math.floor(modo.pontos),rec=p>prog.recorde;if(rec){prog.recorde=p;grava()}marca('corridas');const pos=p>0?Prog.rank(perfil,{p,h:opt.heroi,m:opt.bio,d:Prog.hoje()}):0;$('res').innerHTML=`<b>${nf(p)} pontos</b>${modo.entregas} ${modo.entregas===1?'entrega':'entregas'} em ${seg(modo.tempo)}<br>${melhorRodada?`Melhor combo: ${nf(melhorRodada)}<br>`:''}${rec?'Novo recorde!':'Recorde: '+nf(prog.recorde)}${pos?`<br>${pos}º no ranking deste aparelho`:''}`;mostra('fim',modo.fim==='rua'?'Caiu na rua!':'A luz acabou!','')}
  mostraXP();salvaPerfil();{const b=$('res').querySelector('b');if(r==='desafio')contaAte(b,Math.floor(modo.valor),v=>`${nf(v)} ${modo.c.un}`);else if(r==='derrota')contaAte(b,Math.floor(modo.pontos),v=>nf(v)+' pontos');else $('res').querySelectorAll('.est i').forEach((e,i)=>{e.style.animationDelay=.25+i*.28+'s';if(e.className)setTimeout(()=>{if(tela==='fim')tone('triangle',nota(i*2),nota(i*2),.35,.12)},250+i*280)})}apply();if(document.pointerLockElement)document.exitPointerLock()}
$('bcorrida').onclick=()=>jogar('corrida');$('bfases').onclick=()=>mostra('fases');$('bdes').onclick=()=>mostra('desafios');$('denovo').onclick=$('outra').onclick=()=>jogar(...ultimo);$('prox').onclick=()=>jogar('fase',ultimo[1]+1);$('cont').onclick=()=>start();
// destino, arcos e placar
const coluna=new T.Mesh(new T.CylinderGeometry(2.6,2.6,130,20,1,true),new T.MeshBasicMaterial({color:'#ffc845',transparent:true,opacity:.3,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide,fog:false}));
const DRG=mergeGeometries([caixa(1.1,.5,1.5,0,0,0,'#3a3f6b'),caixa(2.9,.12,.2,0,.2,.8,'#2a2f55'),caixa(2.9,.12,.2,0,.2,-.8,'#2a2f55'),caixa(.9,.1,.5,1.4,.32,.8,'#c9d2ee'),caixa(.9,.1,.5,-1.4,.32,.8,'#c9d2ee'),caixa(.9,.1,.5,1.4,.32,-.8,'#c9d2ee'),caixa(.9,.1,.5,-1.4,.32,-.8,'#c9d2ee'),caixa(.7,.34,.12,0,0,.8,'#ff5a4a'),caixa(.7,.34,.12,0,0,-.8,'#ff5a4a')]);
const drM=new T.InstancedMesh(DRG,vc(),8),drL=Array.from({length:8},()=>{const m=new T.Sprite(new T.SpriteMaterial({map:glowTex,color:'#ff5a4a',blending:T.AdditiveBlending,depthWrite:false,transparent:true,fog:false}));m.visible=false;scene.add(m);return m});drM.frustumCulled=false;drM.castShadow=true;drM.visible=false;scene.add(drM);
const luzD=new T.Sprite(new T.SpriteMaterial({map:glowTex,color:'#c8ff6a',blending:T.AdditiveBlending,depthWrite:false,transparent:true,fog:false}));luzD.visible=false;scene.add(luzD);let drMostra=[];const drMx=new T.Matrix4();
function desenhaDrones(m){const L=m&&!m.fim&&playing?Des.drones(m):[];drM.count=L.length;drM.visible=!!L.length;drL.forEach((g,i)=>{const q=L[i];g.visible=!!q;if(!q)return;g.position.set(q.x,q.y,q.z);g.scale.setScalar(4.6+Math.sin(clock*7+i)*.9);drMx.makeRotationY(clock*.8+i);drMx.setPosition(q.x,q.y,q.z);drM.setMatrixAt(i,drMx)});if(L.length)drM.instanceMatrix.needsUpdate=true;
  const lu=playing&&m?.c?.id==='luzes'&&!m.fim;luzD.visible=lu;if(lu){luzD.position.set(m.alvo.x,m.alvo.y,m.alvo.z);luzD.scale.setScalar(11+Math.sin(clock*4)*1.6)}
  const v=playing&&ventoV;$('vento').hidden=!v;if(v){const f=Math.hypot(v.x,v.z);$('vento').firstElementChild.style.transform=`rotate(${Math.atan2(v.x*Math.cos(yaw)-v.z*Math.sin(yaw),-(v.x*Math.sin(yaw)+v.z*Math.cos(yaw)))}rad) scale(${(.75+f*.06).toFixed(2)})`}
  const u=chuva.material.uniforms.uV.value;u.set(ventoV?ventoV.x>0?6:-6:2,-30,1.5)}
const caixaE=new T.Mesh(mergeGeometries([caixa(1.5,1.1,1.5,0,0,0,'#c08a52'),caixa(1.54,1.12,.28,0,0,0,'#fff3d8'),caixa(.28,1.13,1.54,0,0,0,'#fff3d8')]),vc());
const aneis=[0,1,2].map(i=>new T.Mesh(new T.TorusGeometry(6.3,.2-i*.04,8,40),new T.MeshBasicMaterial({color:i?'#7fd6cc':'#ffd34d',transparent:true,opacity:[1,.6,.3][i],fog:false})));scene.add(coluna,caixaE,...aneis);
function desenhaModo(dt){const eb=$('energia'),te=playing&&!!modo&&['parafuso','mare','mola','dobra','esquilo','galinha','pintinho'].includes(opt.heroi);eb.hidden=!te;if(te)eb.firstChild.style.transform=`scaleX(${s.en})`;avisoT-=dt;if(avisoT<=0)$('aviso').style.opacity=0;const m=modo,on=!!m&&playing;desenhaDrones(m);$('hud').hidden=!on;const tel=!!m&&!m.fim&&(m.tipo==='desafio'?m.c.un==='entregas':m.tipo==='corrida'||m.passo>=m.f.arcos.length);
  coluna.visible=caixaE.visible=tel;if(tel){coluna.position.set(m.alvo.x,m.alvo.y+65,m.alvo.z);coluna.material.opacity=.24+Math.sin(clock*3)*.06;caixaE.position.set(m.alvo.x,m.alvo.y+2+Math.sin(clock*2)*.25,m.alvo.z);caixaE.rotation.y=clock}
  aneis.forEach((a,i)=>{const r=m?.tipo==='fase'&&!m.fim?m.f.arcos[m.passo+i]:null;a.visible=!!r;if(r){a.position.set(r.x,r.y,r.z);a.rotation.y=r.ax==='x'?Math.PI/2:0;a.scale.setScalar(i?1:1+Math.sin(clock*4)*.025)}});
  const g=$('goal');g.hidden=!on||!!m.fim||!m.alvo;if(!on)return;
  if(m.tipo==='desafio'){const n=Des.medalha(m.c,m.valor);$('h1').textContent=`${nf(Math.floor(m.valor))} ${m.c.un}`;$('h2').textContent=`${seg(Math.ceil(m.resta))}${m.c.id==='drones'?`, vidas: ${m.vidas}`:''}${n<3?`, ${['bronze','prata','ouro'][n]}: ${nf(m.c.m[n])}`:', ouro!'}`;$('bar').hidden=false;$('bar').firstChild.style.transform=`scaleX(${clamp(m.resta/m.c.tempo,0,1)})`;$('bar').className=m.resta<10?'fim':''}
  else if(m.tipo==='corrida'){$('h1').textContent=`${nf(Math.floor(m.pontos))} pontos  x${m.mult}`;$('h2').textContent=`Luz: ${Math.ceil(m.luz)} s`;$('bar').hidden=false;$('bar').firstChild.style.transform=`scaleX(${m.luz/Modos.LUZ_MAX})`;$('bar').className=m.luz<12?'fim':''}
  else{$('h1').textContent=seg(m.tempo);$('h2').textContent=m.passo<m.f.arcos.length?`Arcos: ${m.passo} de ${m.f.arcos.length}`:'Entregue no telhado!';$('bar').hidden=true}
  if(!m.fim&&m.alvo){tmp.set(m.alvo.x,m.alvo.y+(tel?3:0),m.alvo.z);const d=tmp.distanceTo(pos);tmp.applyMatrix4(camera.matrixWorldInverse);const tras=tmp.z>-.1;tmp.applyMatrix4(camera.projectionMatrix);let x=tras?-tmp.x:tmp.x,y=tras?-tmp.y:tmp.y;const k=Math.max(Math.abs(x)/.86,Math.abs(y)/.72);if(tras||k>1){x/=k||1;y/=k||1}
    g.style.transform=`translate(${(x+1)/2*innerWidth}px,${(1-y)/2*innerHeight}px)`;g.lastChild.textContent=`${Math.round(d)} m`}}
function start(){initAudio();started=playing=true;vitrine=false;$('menu').hidden=true;$('pause').hidden=$('dancar').hidden=false;paraDanca();mostraAula();document.activeElement?.blur();apply();lock()}
function pause(){if(!playing)return;playing=false;fita?.pause();avisoT=0;$('aviso').style.opacity=0;mostraAula();$('combo').hidden=true;salvaPerfil();mostra('pausa');$('pause').hidden=true;apply();if(wind)wind.g.gain.value=0;if(document.pointerLockElement)document.exitPointerLock()}
$('play').onclick=()=>jogar('passeio');$('pause').onclick=pause;$('dancar').onclick=()=>{$('dancar').blur();danca?paraDanca():abreDancas($('dancas').hidden)};$('dancas').replaceChildren(...DANCAS.map(fichaDanca));$('mute').onclick=()=>{setMute(!muted);$('mute').blur()};setMute(muted);
addEventListener('blur',pause);document.addEventListener('visibilitychange',()=>{if(document.hidden){pause();ac?.suspend()}else ac?.resume()});addEventListener('focus',()=>ac?.resume());

/* ---------- instalação pelo navegador (só quando publicado num link) ---------- */
if(location.protocol.startsWith('http')&&window.isSecureContext){
  const l=document.createElement('link');l.rel='manifest';l.href='app.webmanifest';document.head.append(l);
  try{navigator.serviceWorker?.register('sw.js').catch(()=>{})}catch(e){}
  let ask=null;addEventListener('beforeinstallprompt',e=>{e.preventDefault();ask=e;$('install').hidden=false});
  $('install').onclick=()=>{ask?.prompt();$('install').hidden=true};addEventListener('appinstalled',()=>$('install').hidden=true);
  const apple=/iPhone|iPad/.test(navigator.userAgent)||(/Macintosh/.test(navigator.userAgent)&&navigator.maxTouchPoints>1);
  if(apple&&!navigator.standalone)$('ios').hidden=false}

/* ---------- quadro ---------- */
let shown=-1,label=0,fT=0,fN=0;
function update(dt){
  clock+=dt;fk=dt*60;lookIdle+=dt;lePad(dt);if(look.id!==null)lookIdle=0;
  if(playing){time=(time+dt/300)%1;readInput(dt);acc+=dt;
    while(acc>=1/120){prev.set(s.x,s.y,s.z);const n0=s.events.length;s.livre=!modo;s.vento=ventoV=modo?Des.vento(modo):null;if(s.livre)s.en=1;Bichos.gente(graf()>1?6:4);Bichos.mira(s,inp,vidaT);Core.step(s,inp,1/120);vidaT+=1/120;const bi=Bichos.tick(s,s.events.slice(n0),vidaT,1/120);s.events.push(...bi);if(s.y<2.2&&opt.heroi!=='pintinho')Vida.esbarra(s,Vida.carros(s.x,s.z,vidaT,8));if(modo)for(const r of (modo.tipo==='desafio'?Des:Modos).tick(modo,s,s.events.slice(n0),1/120))acontece(r);if(gravaF&&playing&&modo?.andou)Fant.anota(gravaF,s,modo.tempo);if(playing){const ev=s.events.slice(n0);for(const e of ev){const k={cabo:'cabos',poder:'cabos',chegou:'cabos',lanca:'cabos',lanterna:'lanternas',perfeita:'perfeitas',girou:'manobras',ima:'ima'}[e];if(k)marca(k);if(e==='lanterna')xp(4)}metros+=Math.hypot(s.vx,s.vz)/120;Mano.tick(mano,s,ev,1/120).forEach(estilo);if(aula&&Aula.tick(aula,s,ev,1/120)){if(aula.fim)fimAula(true);else{mostraAula();SND.lanterna()}}if(isAuto()&&ev.includes('perfeita')&&!s.duplo)inp.jump=true}simScarf(1/120);acc-=1/120;if(!playing){acc=0;break}}
    for(const e of s.events){SND[e]?.();if(e==='lanterna')cell='';if(e==='ima')spark();if(presa&&['solta','partiu','pouso','puxa'].includes(e))presa=false;if(e==='lanca'){FX.soco(14);FX.treme(.35);FX.anel(s.x,s.y-HALF,s.z,3.4);vibra(30);estoura(12,'#ffd66b',6)}else if(e==='puxa'){FX.soco(7);vibra(12)}else if(e==='chegou'||e==='engate')vibra(16);else if(e==='saida')FX.soco(8);else if(e==='desliza'||e==='deslizou'||e==='longo'){FX.soco(6);vibra(14)}else if(e==='cravado'){FX.soco(13);vibra([12,20,24]);FX.anel(s.x,s.y-HALF*s.k,s.z,3);estoura(14,heroi().corda[1],6)}else if(e==='impacto'){FX.treme(.75);vibra(45);FX.anel(s.x,s.y-HALF*s.k,s.z,5.5);estoura(12,'#e8dcc4',6)}else if(e==='nada'&&playing)vibra([8,30,8]);else if(e==='roeu'){FX.soco(9);vibra([10,15,10,15]);estoura(12,'#8a5a3c',5)}else if(e==='carro'){FX.treme(.8);vibra(45);estoura(14,'#ffd66b',8)}else if(e==='poder'&&opt.heroi==='galinha'){FX.anel(s.x,s.y,s.z,9);FX.anel(s.x,s.y+.3,s.z,5);FX.treme(.35);vibra([20,20,45]);estoura(14,'#ffffff',5)}else if(e==='poder'&&opt.heroi==='pintinho'){FX.anel(s.x,s.y-HALF,s.z,5);FX.treme(.45);vibra(30);estoura(8,'#e8dcc4',5)}else if(e==='turbo'){FX.soco(11);vibra(16)}else if(e==='retomada'){FX.soco(13);vibra([14,20,20]);estoura(14,'#7df3ff',6)}else if(e==='imanta'){vibra(28);FX.anel(s.x,s.y-HALF,s.z,2.6);estoura(10,'#7df3ff',4)}
      if(e==='perfeita'){FX.soco(9);vibra(18);estoura(10,heroi().corda[1])}else if(e==='girou'){vibra(8);estoura(6,'#ffe9a0',3)}
      else if(e==='pouso'){const f=clamp((s.impacto-6)/26,0,1);amassa=.35+f*.65;FX.treme(f*.8);FX.anel(s.x,s.y-HALF*s.k,s.z,1.2+f*3.2);if(f>.25)vibra(10+f*30)}else if(e==='tombo'){FX.treme(.7);amassa=1;vibra([25,30,35])}}s.events.length=0;
    const ai=Math.round(s.x/CELL),aj=Math.round(s.z/CELL),qb=Core.building(ai,aj),d=CD()?Core.area(ai,aj):qb.lugar||qb.d;if(d!==shown){shown=d;label=3;$('place').textContent=CD()?d:LUGARES[d]||Modos.AREAS[opt.bio][d]}
    if(wind){const v=s.ground?0:Math.hypot(s.vx,s.vy,s.vz)/Core.VMAX;wind.g.gain.setTargetAtTime(.012+v*.16,ac.currentTime,.12);wind.f.frequency.setTargetAtTime(260+v*900,ac.currentTime,.12)}}
  if(playing&&s.desliza){const q=SP[spI++%SP.length];q.p.set(s.x+(Math.random()-.5)*.5,s.y-HALF*s.k+.08,s.z+(Math.random()-.5)*.5);q.v.set(-s.vx*.1+(Math.random()-.5)*2,Math.random()*2.4+.6,-s.vz*.1+(Math.random()-.5)*2);q.t=.3}
  if(playing&&(s.turbo||s.picada))for(let i=0;i<2;i++){const q=SP[spI++%SP.length],v=Math.hypot(s.vx,s.vy,s.vz)||1;sparks.material.color.set('#7df3ff');q.p.set(s.x-s.vx/v*.9+(Math.random()-.5)*.4,s.y-s.vy/v*.9+(Math.random()-.5)*.4,s.z-s.vz/v*.9+(Math.random()-.5)*.4);q.v.set(s.vx*.25+(Math.random()-.5)*2,s.vy*.25+(Math.random()-.5)*2+2,s.vz*.25+(Math.random()-.5)*2);q.t=.32}
  if(playing&&s.ativo&&opt.heroi==='mare')for(let i=0;i<2;i++){const q=SP[spI++%SP.length];q.p.set(s.x+(Math.random()-.5)*.5,s.y-HALF+.15,s.z+(Math.random()-.5)*.5);q.v.set(-s.vx*.15+(Math.random()-.5)*2,Math.random()*3+1,-s.vz*.15+(Math.random()-.5)*2);q.t=.45}
  if(metros>=50){marca('metros',50);metros-=50}if(s.y>perfil.stats.altura+5&&!s.ground&&playing)marca('altura',Math.floor(s.y));
  mostraToast(dt);desenhaSegredos(dt);desenhaSecretas(dt);
  label=Math.max(0,label-dt);$('place').style.opacity=playing&&!modo&&label>0?1:0;
  pos.lerpVectors(prev,tmp.set(s.x,s.y,s.z),playing?acc*120:1);
  const ci=Math.round(s.x/CELL),cj=Math.round(s.z/CELL),k=ci+','+cj;if(k!==cell){cell=k;rebuild(ci,cj);ground.position.set(ci*CELL,0,cj*CELL)}
  simSparks(dt);tocaDanca(dt);pose();if(!playing&&!vitrine&&!['pausa','fim','ajustes'].includes(tela))cinema(dt);else moveCamera(dt);animaResultado(Math.min(dt,.05));trilha?.tick(dt,{mapa:opt.bio,jogando:playing,vel:s.ground?Math.hypot(s.vx,s.vz)*.6:Math.hypot(s.vx,s.vy,s.vz),mult:mano.mult,noite:U.uNight.value,altura:s.y,pausa:!playing&&tela==='pausa',chuva:U.uChuva.value});armL.k.localToWorld(maos[0].set(0,-.3,0));armR.k.localToWorld(maos[1].set(0,-.3,0));FX.tick(dt,maos,playing&&!s.ground&&opt.cam!=='olhos'?Math.hypot(s.vx,s.vy,s.vz):0,opt.calm==='sim');desenhaCombo(dt);tempoMuda(dt);daylight();camera.updateMatrixWorld(true);drawRope(dt);desenhaVida();desenhaModo(dt);desenhaFant();
  marcas()}
// Alvos na tela: círculo = cabo (disponível ou preso), losango = puxão. Os botões mostram se há onde prender e a tensão.
const naTela=(m,a,c='')=>{let on=!!a;if(a){tmp.set(a.x,a.y,a.z).project(camera);on=tmp.z<1&&Math.abs(tmp.x)<1&&Math.abs(tmp.y)<1;if(on)m.style.transform=`translate(${(tmp.x+1)/2*innerWidth}px,${(1-tmp.y)/2*innerHeight}px)`}m.hidden=!on;if(m.className!==c)m.className=c};let marcaN=0,mA=null,mP=null;
function marcas(){const cb=playing&&comCabo(),t=s.tensao;if(playing&&coarse){const D=$('desliza');D.classList.toggle('sem',!s.desliza&&!(opt.heroi==='parafuso'&&!s.ground&&!s.climb)&&!(s.ground?Math.hypot(s.vx,s.vz)>4:s.vy<-8&&!s.rope));D.classList.toggle('ligado',!!(s.desliza||s.picada))}if(!cb){$('mark').hidden=$('mark2').hidden=true;if(heroi().extra){const p=$('puxa');p.style.setProperty('--q',0);p.classList.toggle('ligado',!!(s.turbo||s.parado));p.classList.toggle('sem',!!s.seco)}return}
  if(marcaN++%2===0){mA=s.rope||s.puxao||t?null:Core.mira(s,inp);mP=s.puxao||t||s.rope?null:Fios.alvo(s,inp)}
  naTela($('mark'),s.rope?s.rope.a:mA,s.rope?'preso':'');naTela($('mark2'),s.puxao?s.puxao.a:mP,s.puxao?'preso':'');
  $('rope').classList.toggle('sem',!s.rope&&!s.ground&&!mA);$('rope').classList.toggle('ligado',!!s.rope);const p=$('puxa');p.classList.toggle('sem',!s.puxao&&!t&&!s.rope&&!mP);p.style.setProperty('--q',t?t.q:0);p.classList.toggle('cheio',!!t&&t.q>=1)
  if(t){const e=$('energia');e.hidden=false;e.firstChild.style.transform=`scaleX(${t.q})`}else if(!modo)$('energia').hidden=true;$('energia').classList.toggle('tensao',!!t)}
// Baixo e Médio vão direto para a tela; Alto e Ultra passam pelo acabamento (brilho, sombra de canto, cor)
function desenha(){const m=temPos?CFG().pos:0;if(!m){if(POS.w)POS.solta();renderer.setRenderTarget(null);renderer.render(scene,camera);POS.info=null;return}
  const v=Math.hypot(s.vx,s.vy,s.vz);tmp.copy(camera.position).addScaledVector(U.uSun.value,300).project(camera);camera.getWorldDirection(tmp2);const f=tmp2.dot(U.uSun.value);
  POS.desenha(scene,camera,m,{vel:playing&&opt.calm!=='sim'?clamp((v-28)/30,0,1):0,raio:clamp((f-.35)*2,0,1)*(1-U.uNight.value)*(1-U.uChuva.value),sx:tmp.x*.5+.5,sy:tmp.y*.5+.5,brilho:mix(.22,.5,U.uNight.value)})}
function frame(now){const real=Math.min(1,(now-last)/1000||0),dt=Math.min(.05,real);last=now;update(dt);desenha();
  // se ficar lento por alguns segundos, diminui a resolução e a quantidade de gente
  if(playing&&adapta&&opt.qual==='auto'&&dt>0){qT+=real;qN++;if(qT>2.5&&qN>3){if(qN/qT<40){const g=graf();if(g&&nivel>=(g>1?2:3)){opt.graf=G.NIVEIS[g-1];nivel=1;save();apply();aviso('Gráficos ajustados: '+['Baixo','Médio','Alto'][g-1])}else if(nivel<3){nivel++;resize()}}qT=qN=0}}else qT=qN=0;
 if(opt.fps==='sim'){fT+=dt;if(++fN>=30){$('fps').textContent=Math.round(fN/fT)+' fps';fN=fT=0}}
 requestAnimationFrame(frame)}
Prog.migra(perfil,progs,fila);if(!liberado(heroi()))opt.heroi='vagalume';trocaHeroi(opt.heroi);trocaBioma(abre());apply();mostra('inicio');requestAnimationFrame(frame);
window.vagalume={s,acordaSom(){ac?.resume()},refazSom,get canto(){return[canto?.duration,!!cantando,fitaDiz,fita&&!fita.paused,fita?.currentTime]},dancar,get danca(){return danca},som:()=>[ac,master,trilha],cine(k){cineT=k},get segs(){return segs},get secs(){return secs},predio:(i,j)=>Core.building(i,j),miudos:(i,j)=>Core.miudos(i,j),carros:(r=60)=>Vida.carros(s.x,s.z,vidaT,r),vaos(t){for(let r=0;r<14;r++)for(let i=-r;i<=r;i++)for(let j=-r;j<=r;j++){const b=Core.building(i,j);if(b.vao?.tipo===t)return{x:b.cx,y:b.vao.y,z:b.cz}}},get mano(){return mano},get perfil(){return perfil},get aula(){return aula},cheio:()=>Object.entries(P).filter(([k,p])=>p.n>=p.cap).map(([k])=>k),camera,pause,back:()=>performance.now()-pad.foi<400||navigator.getGamepads&&[...navigator.getGamepads()].some(g=>g?.buttons[1]?.pressed)?1:volta(),jogar,trocaHeroi,trocaBioma,mostra,get prog(){return prog},get modo(){return modo},get tela(){return tela},get nivel(){return nivel},voando:()=>Vida.longe.size,gente:()=>Vida.pessoas(s.x,s.z,vidaT,60,4),set adapta(v){adapta=v;nivel=0;resize()},inp,opt,update,get playing(){return playing},get started(){return started},set time(v){time=v},get yaw(){return yaw},set yaw(v){yaw=v},set pitch(v){pitch=v},aplica:apply,foto:G.FOTO,pesos:()=>Object.entries(P).map(([k,p])=>[k,p.n,Math.round(p.n*(p.m.geometry.index?p.m.geometry.index.count:p.m.geometry.attributes.position.count)/3)]),fotos:G.fotosProntas,draw:desenha,info:()=>POS.info||renderer.info.render,U,renderer,scene,hemi,sun};
