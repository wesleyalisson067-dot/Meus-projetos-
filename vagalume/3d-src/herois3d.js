// Os heróis em detalhe: roupa com costura, mãos com dedos, botas, rostos e acessórios. Só o Vagalume tem ímãs e carretel.
// Cada parte vira uma malha por material, para o desenho continuar leve. A frente é −z.
import * as T from 'three';import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
const V=(x,y,z)=>new T.Vector3(x,y,z),PI=Math.PI,mix=(a,b,t)=>a+(b-a)*t;
/* ---------- formas ---------- */
const esf=(r,a=18,b=12)=>new T.SphereGeometry(r,a,b),cil=(a,b,h,n=18,o=false)=>new T.CylinderGeometry(a,b,h,n,1,o),cx=(w,h,d,r=.02,s=2)=>new RoundedBoxGeometry(w,h,d,s,Math.min(r,w/2.01,h/2.01,d/2.01)),toro=(r,t,a=8,b=24,arco=PI*2)=>new T.TorusGeometry(r,t,a,b,arco),cap=(r,l,a=5,b=12)=>new T.CapsuleGeometry(r,l,a,b),cone=(r,h,n=14)=>new T.ConeGeometry(r,h,n);
// Tubo com raio que muda ao longo do caminho: mangas, tiras, trança, dedos.
function tubo(pts,r,n=14,m=9,fecha=true){const c=new T.CatmullRomCurve3(pts.map(p=>V(...p))),F=c.computeFrenetFrames(n,false),v=[],ix=[],raio=t=>Array.isArray(r)?(()=>{const u=t*(r.length-1),i=Math.min(r.length-2,Math.floor(u));return mix(r[i],r[i+1],u-i)})():r,p=V();
  for(let i=0;i<=n;i++){c.getPointAt(i/n,p);const R=raio(i/n);for(let j=0;j<m;j++){const a=j/m*PI*2,q=F.normals[i].clone().multiplyScalar(Math.cos(a)).addScaledVector(F.binormals[i],Math.sin(a));v.push(p.x+q.x*R,p.y+q.y*R,p.z+q.z*R)}}
  for(let i=0;i<n;i++)for(let j=0;j<m;j++){const a=i*m+j,b=i*m+(j+1)%m;ix.push(a,b,a+m,b,b+m,a+m)}
  if(fecha)for(const[i,s]of[[0,1],[n,-1]]){c.getPointAt(i/n,p);const k=v.length/3;v.push(p.x,p.y,p.z);for(let j=0;j<m;j++){const a=i*m+j,b=i*m+(j+1)%m;s>0?ix.push(k,b,a):ix.push(k,a,b)}}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(v,3));g.setIndex(ix);g.computeVertexNormals();return g}
// Volume de costura: perfil suave girado, com dobras (f recebe altura 0–1 e ângulo e devolve o fator do raio).
export function torno(perfil,{sx=1,sz=1,n=24,m=20,f}={}){const c=new T.CatmullRomCurve3(perfil.map(([r,y])=>V(r,y,0))),v=[],ix=[];for(let i=0;i<=m;i++){const p=c.getPoint(i/m);for(let j=0;j<n;j++){const a=j/n*PI*2,k=Math.max(0,p.x)*(f?f(i/m,a,p.y):1);v.push(Math.sin(a)*k*sx,p.y,Math.cos(a)*k*sz)}}
  for(let i=0;i<m;i++)for(let j=0;j<n;j++){const a=i*n+j,b=i*n+(j+1)%n;ix.push(a,b,a+n,b,b+n,a+n)}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(v,3));g.setIndex(ix);g.computeVertexNormals();if(perfil[0][1]>perfil.at(-1)[1]){const q=g.index.array;for(let i=0;i<q.length;i+=3)[q[i],q[i+1]]=[q[i+1],q[i]];g.computeVertexNormals()}return g}
const mola=(r,h,voltas,t,n=voltas*14)=>tubo(Array.from({length:n+1},(_,i)=>[Math.cos(i/14*PI*2)*r,h*(i/n-.5),Math.sin(i/14*PI*2)*r]),t,n*1.2|0,5);
/* ---------- materiais ---------- */
// 1 tecido, 2 couro, 3 metal, 4 pelo, 5 pele, 6 malha, 7 papel, 8 pele de sapo, 9 acolchoado, 10 borracha
export const TIPO={liso:0,tecido:1,couro:2,metal:3,pelo:4,pele:5,malha:6,papel:7,sapo:8,acolchoado:9,borracha:10};export const RUG=[.5,.86,.5,.34,.95,.6,.95,.9,.42,.72,.38];
export function veste3d(G,U){return(c,tipo=0,o={})=>{const m=G.registra(new T.MeshStandardMaterial({color:c,roughness:RUG[tipo],metalness:tipo===3?.72:0,...o}));m.defines.TIPO=tipo;m.onBeforeCompile=q=>{Object.assign(q.uniforms,U);
  q.vertexShader=q.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vO,vNo;').replace('#include <begin_vertex>','#include <begin_vertex>\nvO=position;vNo=normal;');
  q.fragmentShader=q.fragmentShader.replace('#include <common>',`#include <common>
  varying vec3 vO,vNo;float hh(vec3 p){return fract(sin(dot(p,vec3(12.98,78.23,37.71)))*43758.5);}
  float hn(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(hh(i),hh(i+vec3(1,0,0)),f.x),mix(hh(i+vec3(0,1,0)),hh(i+vec3(1,1,0)),f.x),f.y),mix(mix(hh(i+vec3(0,0,1)),hh(i+vec3(1,0,1)),f.x),mix(hh(i+vec3(0,1,1)),hh(i+1.),f.x),f.y),f.z);}
  float alto3(vec3 p){float u=abs(vNo.x)>abs(vNo.z)?p.z:p.x;
  #if TIPO==1
  return (sin(u*430.)*sin(p.y*430.))*.0005+hn(p*vec3(9.,5.,9.))*.012;
  #elif TIPO==2
  return hn(p*95.)*.0022+hn(p*14.)*.004;
  #elif TIPO==3
  return hn(p*vec3(30.,240.,30.))*.0006;
  #elif TIPO==4
  return hn(p*vec3(120.,26.,120.))*.007+hn(p*vec3(38.,11.,38.))*.007;
  #elif TIPO==5
  return hn(p*70.)*.0012;
  #elif TIPO==6
  return abs(fract(u*24.+abs(fract(p.y*30.)-.5)*.9)-.5)*.014+abs(fract(p.y*30.)-.5)*.006;
  #elif TIPO==7
  return hn(p*30.)*.0025;
  #elif TIPO==8
  return hn(p*42.)*.004+hn(p*15.)*.005;
  #elif TIPO==9
  return -pow(abs(cos(p.y*31.4)),14.)*.014+hn(p*vec3(16.,10.,16.))*.010;
  #elif TIPO==10
  return hn(p*24.)*.0012;
  #else
  return 0.;
  #endif
  }`).replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
  #if NIVEL>0&&TIPO>0
  {float h=alto3(vO),lod=1.-smoothstep(.004,.02,length(fwidth(vO)));vec3 px=dFdx(-vViewPosition),py=dFdy(-vViewPosition),r1=cross(py,normal),r2=cross(normal,px);float d=dot(px,r1);normal=normalize(abs(d)*normal-sign(d)*(dFdx(h)*r1+dFdy(h)*r2)*lod);}
  #endif`).replace('#include <color_fragment>',`#include <color_fragment>
  #if NIVEL>0
  {vec3 p=vO;float n=hn(p*6.);
  #if TIPO==1||TIPO==9
  diffuseColor.rgb*=.88+.2*n;
  #elif TIPO==2
  diffuseColor.rgb*=.78+.34*hn(p*22.);
  #elif TIPO==3
  diffuseColor.rgb*=.84+.26*hn(p*vec3(12.,60.,12.));
  #elif TIPO==4
  diffuseColor.rgb*=.74+.34*hn(p*vec3(90.,22.,90.))+.14*n;
  #elif TIPO==5
  diffuseColor.rgb*=mix(vec3(.96,.9,.88),vec3(1.05,1.02,1.),n);
  #elif TIPO==6
  diffuseColor.rgb*=.86+.22*hn(p*40.);
  #elif TIPO==8
  diffuseColor.rgb*=mix(1.,.62,smoothstep(.62,.7,hn(p*13.+4.))*smoothstep(-.35,.2,vNo.y+.35*vNo.z))*(.9+.18*n);
  #endif
  }
  #endif`).replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
  #if NIVEL>0
  {float fr=pow(1.-clamp(dot(normalize(vViewPosition),normal),0.,1.),3.);
  #if TIPO==4||TIPO==6||TIPO==1
  totalEmissiveRadiance+=diffuseColor.rgb*fr*.22*(1.-uNight*.75);
  #elif TIPO==5||TIPO==8
  totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.,.45,.3)*(.05+.16*fr)*(1.-uNight*.8);
  #endif
  }
  #endif`)};return m}}
/* ---------- montagem ---------- */
class Monte{constructor(pai){this.pai=pai;this.m=new Map()}
  // r: giro [x,y,z]; e: escala [x,y,z] ou número
  add(g,mt,p=[0,0,0],r=[0,0,0],e=1){const q=g.clone();if(!q.index)q.setIndex([...Array(q.attributes.position.count).keys()]);for(const k in q.attributes)if(k!=='position'&&k!=='normal')q.deleteAttribute(k);const s=typeof e==='number'?[e,e,e]:e;q.applyMatrix4(new T.Matrix4().compose(V(...p),new T.Quaternion().setFromEuler(new T.Euler(...r)),V(...s)));
    if(s[0]*s[1]*s[2]<0){const a=q.index.array;for(let i=0;i<a.length;i+=3)[a[i],a[i+1]]=[a[i+1],a[i]]}const l=this.m.get(mt);l?l.push(q):this.m.set(mt,[q]);return this}
  par(g,mt,[x,y,z],r=[0,0,0],e=1){const s=typeof e==='number'?[e,e,e]:e;return this.add(g,mt,[x,y,z],r,s).add(g,mt,[-x,y,z],[r[0],-r[1],-r[2]],[-s[0],s[1],s[2]])}
  fim(){for(const[mt,l]of this.m){const o=new T.Mesh(mergeGeometries(l),mt);o.castShadow=!mt.isMeshBasicMaterial;this.pai.add(o)}this.m.clear();return this.pai}}
/* ---------- os heróis ---------- */
export function criaHerois({body,GH,HEROIS,M,novo}){
  const luz=c=>new T.MeshBasicMaterial({color:c}),membro=(x,y,l)=>{const a=new T.Group();a.position.set(x,y,0);body.add(a);const k=new T.Group();k.position.y=-l/2;a.add(k);a.pele={};k.pele={};for(const h of HEROIS){a.add(a.pele[h.id]=new T.Group());k.add(k.pele[h.id]=new T.Group())}return{a,k}};
  const legL=membro(-.12,-.18,.66),legR=membro(.12,-.18,.66),armL=membro(-.27,.27,.6),armR=membro(.27,.27,.6),lados=[[legL,armL,-1],[legR,armR,1]],palpebras={},extra={};
  const preto=novo('#14161c',0,{roughness:.16}),branco=novo('#ffffff',0,{roughness:.22}),brilho=luz('#ffffff');
  // olho de verdade: globo, íris, pupila e um ponto de luz; a pálpebra fecha para piscar
  const olho=(g,id,iris,x,y,z,r,pele,{pup=[1,1],ang=.2}={})=>{for(const s of[-1,1]){g.add(esf(r,16,12),branco,[s*x,y,z],[0,0,0],[1,1.06,.8]);const w=s*ang;g.add(esf(r*.6,14,10),iris,[s*x-Math.sin(w)*r*.1,y,z-r*.4],[0,0,0],[1,1,.72]);g.add(esf(r*.34,12,8),preto,[s*x-Math.sin(w)*r*.1,y,z-r*.7],[0,0,0],[pup[0],pup[1],.5]);g.add(esf(r*.13,6,5),brilho,[s*x+r*.2,y+r*.26,z-r*.86])}
    const P=palpebras[id]??=new T.Group();if(!P.parent){P.visible=false;g.pai.add(P)}const m=new Monte(P);for(const s of[-1,1])m.add(esf(r*1.09,14,10),pele,[s*x,y,z-r*.03],[0,0,0],[1,1.06,.86]);m.fim()};
  // mão com quatro dedos e polegar, meio fechada
  const mao=(g,mt,s,{y=-.3,k=1,pad,dedos=4,gordo=1}={})=>{g.add(cx(.115*k,.12*k,.07*k,.03,3),mt,[0,y-.045*k,0],[0,0,0],[.62,1,1.35]);for(let i=0;i<dedos;i++){const z=(i-(dedos-1)/2)*(.108/dedos)*k,l=(i===0||i===dedos-1?.062:.074)*k,r=.0155*k*gordo*(4/dedos)**.5;g.add(tubo([[0,0,0],[-s*.004,-l*.55,0],[-s*.028*k,-l*1.05,0],[-s*.05*k,-l*1.2,0]],[r,r,r*.95,r*.8],7,7),mt,[s*.002,y-.092*k,z]);if(pad)g.add(esf(r*1.55,8,6),pad,[-s*.052*k,y-.092*k-l*1.2,z])}
    g.add(tubo([[0,0,0],[-s*.012,-.025*k,-.03*k],[-s*.02,-.062*k,-.042*k]],[.02*k,.02*k,.015*k],6,7),mt,[-s*.012*k,y-.025*k,-.045*k]);if(pad)g.add(esf(.024*k,8,6),pad,[-s*.034*k,y-.09*k,-.088*k])};
  // bota: cano, peito do pé, bico, sola com salto e cadarço
  const bota=(g,mt,sola,{alto=.13,cano=.082,cad,bico=1,larg=1}={})=>{const y=-.395;g.add(torno([[cano*.98,y+.05],[cano*.93,y+.1],[cano*1.0,y+alto],[cano*1.06,y+alto+.012],[cano*.9,y+alto+.016]],{n:18,m:10}),mt);g.add(tubo([[0,y+.062,.045],[0,y+.082,-.02],[0,y+.062,-.09],[0,y+.048,-.15]],[.07,.075,.066,.05],12,12),mt,[0,0,0],[0,0,0],[1.08*larg,1,1]);g.add(esf(.06,14,9),mt,[0,y+.045,-.145],[0,0,0],[1.18*larg*bico,.75,1.05]);
    g.add(cx(.152*larg,.034,.315,.016,2),sola,[0,y+.017,-.052]);g.add(cx(.142*larg,.05,.085,.014,2),sola,[0,y+.025,.072]);if(cad)for(let i=0;i<4;i++)g.add(tubo([[-.036,0,.01],[0,.012,0],[.036,0,.01]],.0065,6,5),cad,[0,y+.139-i*.017,-.035-i*.026],[-.5,0,0])};
  const manga=(a,k,mt,r0,r1,r2,l=.6,f)=>{a.add(torno([[.004,r0*.95],[r0*.5,r0*.84],[r0*.86,r0*.5],[r0,-.0],[r0*1.01,-.05],[mix(r0,r1,.5)*1.02,-l*.25],[r1,-l*.47],[r1*.93,-l*.53]],{n:16,m:12,f}),mt);k.add(torno([[r1*.7,.035],[r1*.98,.01],[r1,-.03],[mix(r1,r2,.5)*1.03,-l*.22],[r2,-l*.42],[r2*.9,-l*.45]],{n:16,m:12,f}),mt)};
  const dobra=(t,a)=>1+.022*Math.sin(a*3+t*9)+.02*Math.sin(t*24+a);
  const membros=(id,fn)=>{for(const[l,b,s]of lados){const g=[l.a,l.k,b.a,b.k].map(o=>new Monte(o.pele[id]));fn(...g,s);g.forEach(o=>o.fim())}};
  const costura=(g,mt,y,r,sz=1,t=.004)=>g.add(toro(r,t,5,30),mt,[0,y,0],[PI/2,0,0],[1,sz,1]);

  { // Vagalume: jaqueta acolchoada, capacete com farol, mochila com carretel, luvas e botas de ímã
    const id='vagalume',g=new Monte(GH[id]),v=novo('#1b2348',0,{roughness:.07,metalness:.35}),esc=novo('#2a2f3a',2),zip=novo('#8f9bb0',3),mt=M.i;
    g.add(torno([[0,-.235],[.14,-.235],[.215,-.2],[.232,-.12],[.24,0],[.243,.1],[.235,.2],[.2,.29],[.13,.355],[.09,.38]],{sz:.84,n:32,m:46,f:(t,a,y)=>1+.022*Math.abs(Math.cos(y*31.4))**.5}),M.y);
    g.add(cx(.022,.5,.02,.008),zip,[0,.06,-.208],[.02,0,0]);g.add(cx(.03,.04,.016,.006),zip,[0,.23,-.196],[-.3,0,0]);
    g.add(torno([[.238,-.045],[.25,-.035],[.25,.025],[.238,.035]],{sz:.85,n:32,m:6}),M.w);g.add(cx(.09,.066,.026,.012),zip,[0,-.005,-.219]);g.add(cx(.055,.036,.03,.008),esc,[0,-.005,-.222]);
    for(const s of[-1,1]){g.add(cx(.1,.1,.03,.014),M.y2,[s*.125,-.125,-.175],[-.12,-s*.5,0]);g.add(cx(.104,.034,.036,.01),M.y,[s*.127,-.083,-.18],[-.12,-s*.5,0]);g.add(esf(.009,6,5),zip,[s*.133,-.092,-.2]);
      g.add(tubo([[s*.12,.3,.17],[s*.135,.345,.04],[s*.13,.29,-.12],[s*.135,.14,-.19],[s*.17,-.0,-.165],[s*.215,-.05,-.02],[s*.17,-.02,.17]],.017,26,7),M.g,[0,0,0],[0,0,0],[1,1,1]);g.add(cx(.05,.034,.02,.007),zip,[s*.134,.15,-.203],[.1,0,0]);
      g.add(torno([[.07,.02],[.088,.01],[.092,-.03],[.08,-.045]],{n:16,m:6}),M.y2,[s*.225,.27,0],[0,0,s*.5])}
    // cachecol de tricô em duas voltas
    g.add(toro(.158,.056,10,30),M.r,[0,.375,.005],[PI/2+.1,0,0],[1,.94,1.05]);g.add(toro(.148,.046,10,30),M.r,[.008,.43,0],[PI/2-.12,.06,0]);
    // capacete: casco, friso, viseira espelhada, respiros, farol e protetores
    g.add(esf(.27,34,24),M.t,[0,.62,0],[0,0,0],[1,1.02,1.03]);g.add(new T.SphereGeometry(.276,34,14,PI*1.12,PI*.76,1.0,.76),v,[0,.622,-.006],[0,0,0],[1,1,1.04]);g.add(tubo(Array.from({length:21},(_,i)=>{const a=PI*1.12+i/20*PI*.76;return[-Math.cos(a)*.274*Math.sin(1.0),.622+.276*Math.cos(1.0),Math.sin(a)*.285*Math.sin(1.0)]}),.011,30,6),esc);
    g.add(tubo([[0,.79,-.215],[0,.885,-.1],[0,.905,.02],[0,.87,.15],[0,.76,.245],[0,.62,.285]],[.024,.036,.038,.036,.03,.02],22,8),M.y,[0,0,0],[0,0,0],[1.1,1,1]);g.add(torno([[.268,.472],[.29,.484],[.292,.515],[.274,.53]],{n:34,m:6,sz:1.03}),M.y);
    for(const s of[-1,1]){g.add(cil(.062,.07,.045,18),M.y,[s*.272,.61,.01],[0,0,PI/2]);g.add(cil(.036,.036,.055,14),zip,[s*.277,.61,.01],[0,0,PI/2]);for(let i=0;i<3;i++)g.add(cx(.012,.016,.07,.005),esc,[s*(.12+i*.034),.845-i*.022,.03],[0,0,-s*(.45+i*.12)]);g.add(tubo([[s*.262,.56,-.02],[s*.215,.46,-.12],[s*.09,.42,-.2]],.012,10,6),esc)}
    g.add(cil(.052,.044,.06,18),zip,[.11,.725,-.262],[PI/2-.32,0,-.12]);g.add(toro(.047,.01,7,20),M.y,[.112,.735,-.292],[-.32,-.12,0]);g.add(esf(.041,16,10),M.l,[.112,.735,-.288],[-.32,-.12,0],[1,1,.45]);
    // mochila, saco de dormir e o carretel de onde sai o cabo
    g.add(cx(.36,.4,.18,.06,3),M.g,[0,.12,.29]);g.add(cx(.375,.13,.2,.05,3),M.g,[0,.27,.292]);g.add(cx(.2,.16,.05,.025,3),M.g,[0,.02,.39]);g.add(cx(.21,.05,.056,.02,3),M.w,[0,.095,.392]);for(const s of[-1,1]){g.add(cx(.026,.3,.02,.006),M.w,[s*.11,.17,.386]);g.add(cx(.042,.03,.022,.007),zip,[s*.11,.2,.396]);g.add(cx(.06,.17,.12,.028,3),M.g,[s*.2,.03,.28])}
    g.add(cil(.056,.056,.36,16),M.r,[0,.375,.3],[0,0,PI/2]);for(const s of[-1,1]){g.add(toro(.057,.008,6,16),esc,[s*.11,.375,.3],[0,PI/2,0]);g.add(toro(.036,.012,6,16),M.w,[s*.181,.375,.3],[0,PI/2,0])}
    g.add(cil(.058,.058,.012,18),mt,[.236,.02,.28],[0,0,PI/2]);g.add(cil(.058,.058,.012,18),mt,[.286,.02,.28],[0,0,PI/2]);for(let i=0;i<4;i++)g.add(toro(.036,.007,6,18),M.l,[.246+i*.01,.02,.28],[0,PI/2,0]);
    g.fim();
    membros(id,(la,lk,aa,ak,s)=>{const calca=s<0?M.n:M.n;manga(la,lk,calca,.098,.084,.078,.66,dobra);lk.add(cx(.115,.12,.05,.022,3),M.n2,[0,-.015,-.066]);lk.add(cx(.075,.075,.02,.01,2),mt,[0,-.012,-.092]);la.add(cx(.012,.3,.11,.02),M.n2,[s*.086,-.16,.02]);la.add(cx(.02,.29,.012,.005),M.y,[s*.093,-.16,-.012]);
      bota(lk,M.w,esc,{cad:M.y2,alto:.155});lk.add(cx(.16,.014,.3,.006),mt,[0,-.396,-.05]);lk.add(cx(.075,.017,.24,.006),M.l,[0,-.397,-.05]);
      manga(aa,ak,M.y,.084,.075,.068,.6,(t,a,y)=>1+.035*Math.abs(Math.cos(y*31.4))**.5);aa.add(cx(.03,.09,.09,.02,3),M.y2,[s*.077,-.05,0]);ak.add(torno([[.066,-.195],[.082,-.2],[.09,-.25],[.074,-.262]],{n:18,m:8}),M.n2);ak.add(torno([[.078,-.206],[.1,-.21],[.1,-.246],[.078,-.25]],{n:18,m:6}),mt);ak.add(toro(.099,.0075,6,22),M.l,[0,-.228,0],[PI/2,0,0]);mao(ak,M.w,s,{y:-.262});ak.add(cx(.014,.05,.066,.007),mt,[s*.042,-.3,0])})}

  { // Turbina: robô de lata pintada, com painel, rebites, pistões e hélice de verdade
    const id='parafuso',g=new Monte(GH[id]),o=novo('#f08a2c',3,{metalness:.25,roughness:.36}),c=novo('#e9e4d6',3,{metalness:.2,roughness:.38}),a=novo('#7d8794',3),esc=novo('#2b3038',10),tela=novo('#1b2348',0,{roughness:.08}),l=luz('#7df3ff'),am=luz('#ffd36a');
    g.add(torno([[0,-.18],[.12,-.175],[.24,-.12],[.33,0],[.362,.13],[.35,.27],[.28,.4],[.18,.47],[.12,.485]],{n:40,m:30}),o);g.add(torno([[.352,.075],[.382,.085],[.388,.12],[.382,.155],[.352,.165]],{n:40,m:8}),c);for(let i=0;i<16;i++){const q=i*PI/8+.1;g.add(esf(.0125,7,5),a,[Math.sin(q)*.388,.12,Math.cos(q)*.388])}
    for(const q of[.5,-.5,PI-.55,PI+.55])g.add(tubo(Array.from({length:9},(_,i)=>{const y=-.13+i*.069,r=.366*Math.sqrt(Math.max(.02,1-((y-.15)/.36)**2));return[Math.sin(q+PI)*r,y,Math.cos(q+PI)*r]}),.0055,14,5),esc);
    g.add(cil(.095,.1,.03,24),c,[0,.29,-.318],[PI/2+.38,0,0]);g.add(cil(.078,.078,.034,24),tela,[0,.292,-.322],[PI/2+.38,0,0]);g.add(cx(.012,.06,.008,.003),am,[.012,.305,-.342],[.38,0,-.6]);for(let i=0;i<5;i++){const q=-1+i*.5;g.add(esf(.007,5,4),l,[Math.sin(q)*.06,.296+Math.cos(q)*.052,-.343+Math.cos(q)*.02])}
    for(let i=0;i<3;i++)g.add(esf(.02,10,8),i?i>1?l:am:o,[-.07+i*.07,-.02,-.33],[0,0,0],[1,1,.6]);g.add(cx(.18,.035,.02,.01),esc,[0,-.075,-.302],[-.25,0,0]);
    g.add(torno([[.15,.44],[.13,.455],[.145,.47],[.125,.485],[.14,.5],[.12,.515]],{n:22,m:16}),esc);
    g.add(cx(.6,.42,.46,.17,6),c,[0,.655,0]);g.add(cx(.46,.25,.06,.055,4),esc,[0,.655,-.222]);g.add(cx(.43,.22,.05,.05,4),tela,[0,.655,-.236]);g.add(cx(.4,.02,.02,.01),c,[0,.79,-.242]);
    for(const s of[-1,1]){g.add(cil(.085,.085,.05,22),o,[s*.316,.655,0],[0,0,PI/2]);g.add(cil(.058,.066,.04,20),a,[s*.35,.655,0],[0,0,PI/2]);g.add(cil(.022,.022,.05,10),am,[s*.356,.655,0],[0,0,PI/2]);g.add(tubo([[s*.31,.73,.04],[s*.29,.84,.08],[s*.18,.9,.06]],.012,10,6),esc);for(let i=0;i<4;i++)g.add(esf(.011,6,5),a,[s*(.265),.51+i*.095,-.17+Math.abs(i-1.5)*.02]);
      g.add(cil(.075,.09,.12,20),a,[s*.345,.27,0],[0,0,PI/2])}
    g.add(cil(.09,.12,.05,20),a,[0,.885,0]);g.add(cil(.026,.034,.14,12),a,[0,.96,0]);g.add(cil(.05,.05,.045,16),o,[0,.985,0]);
    // motor e escapes nas costas
    g.add(cx(.3,.3,.14,.05,3),a,[0,.2,.36]);for(let i=0;i<5;i++)g.add(cx(.24,.016,.03,.006),esc,[0,.1+i*.045,.432]);for(const s of[-1,1]){g.add(cil(.045,.034,.15,14),esc,[s*.11,.01,.4],[-.5,0,0]);g.add(toro(.043,.009,6,16),o,[s*.11,-.055,.437],[PI/2-.5,0,0]);g.add(esf(.03,10,6),l,[s*.11,-.05,.434],[0,0,0],[1,.5,1])}g.add(cx(.09,.05,.02,.01),o,[0,.31,.434]);
    g.fim();
    const olhos=new T.Group();GH[id].add(olhos);{const m=new Monte(olhos);for(const s of[-1,1])m.add(cx(.08,.115,.012,.03,3),l,[s*.105,0,0]);m.fim()}olhos.position.set(0,.66,-.265);extra.olhosTurbina=olhos;const boca=new Monte(GH[id]);boca.add(tubo([[-.05,.59,-.264],[0,.578,-.266],[.05,.59,-.264]],.007,8,5),l);boca.fim();
    const H=new T.Group();H.position.y=1.02;GH[id].add(H);extra.helice=H;const h=new Monte(H);h.add(torno([[.055,-.03],[.06,0],[.045,.045],[.001,.075]],{n:18,m:10}),o);for(let i=0;i<3;i++){const q=i*PI*2/3,p=[];const b=new T.BoxGeometry(.5,.016,.13,10,1,4),P=b.attributes.position;for(let k=0;k<P.count;k++){const x=P.getX(k)+.25,u=x/.5,w=(.55+.75*Math.sin(Math.min(1,u*1.15)*2.4))*(u>.92?.75:1),z=P.getZ(k)*w,t=.55-.38*u,y=P.getY(k)*(1-u*.5)+.012*(1-(z/.09)**2);P.setXYZ(k,.05+x,y*Math.cos(t)-z*Math.sin(t),y*Math.sin(t)+z*Math.cos(t))}b.computeVertexNormals();h.add(b,a,[0,.005,0],[0,q,0]);h.add(cx(.07,.018,.11,.006),o,[Math.cos(q)*.53,.0,-Math.sin(q)*.53],[.17,q,0])}h.fim();
    membros(id,(la,lk,aa,ak,s)=>{const junta=(m,r,y=0)=>{m.add(esf(r,16,12),esc,[0,y,0]);m.add(cil(r*.62,r*.62,r*2.15,14),a,[0,y,0],[0,0,PI/2]);m.add(cil(r*.25,r*.25,r*2.3,6),o,[0,y,0],[0,0,PI/2])};
      junta(la,.082);junta(lk,.07);la.add(torno([[.07,-.06],[.095,-.075],[.092,-.24],[.066,-.262]],{n:20,m:10}),M.n);la.add(toro(.094,.007,6,20),esc,[0,-.155,0],[PI/2,0,0]);lk.add(torno([[.062,-.055],[.088,-.07],[.096,-.2],[.078,-.25]],{n:20,m:10}),M.n);for(const z of[-.075,.075]){lk.add(cil(.013,.013,.12,8),a,[s*.075,-.03,z]);la.add(cil(.018,.018,.1,8),o,[s*.075,-.23,z])}
      lk.add(torno([[.085,-.25],[.1,-.262],[.115,-.33],[.12,-.36]],{n:22,m:8}),M.w);lk.add(cx(.19,.08,.31,.035,3),M.w,[0,-.348,-.05]);lk.add(cx(.2,.026,.33,.01),esc,[0,-.384,-.05]);lk.add(cx(.1,.02,.012,.005),l,[0,-.345,-.206]);for(const x of[-.05,.05])lk.add(esf(.01,6,5),a,[x,-.305,-.15]);
      junta(aa,.078);junta(ak,.062);aa.add(torno([[.06,-.05],[.082,-.065],[.078,-.21],[.056,-.235]],{n:20,m:10}),M.y);aa.add(cx(.05,.05,.01,.01),o,[s*.078,-.12,0],[0,PI/2,0]);ak.add(torno([[.054,-.045],[.07,-.06],[.086,-.17],[.088,-.215],[.066,-.235]],{n:20,m:12}),M.y);ak.add(toro(.088,.009,6,22),M.w,[0,-.205,0],[PI/2,0,0]);
      ak.add(esf(.058,16,12),esc,[0,-.255,0]);ak.add(cil(.068,.06,.05,18),M.w,[0,-.28,0]);for(let i=0;i<3;i++){const q=i*PI*2/3+(s>0?0:PI);ak.add(tubo([[Math.cos(q)*.045,-.29,Math.sin(q)*.045],[Math.cos(q)*.078,-.325,Math.sin(q)*.078],[Math.cos(q)*.07,-.365,Math.sin(q)*.07],[Math.cos(q)*.036,-.388,Math.sin(q)*.036]],[.02,.021,.018,.013],10,8),M.w);ak.add(esf(.019,8,6),a,[Math.cos(q)*.079,-.326,Math.sin(q)*.079])}})}

  // cabeça de gente: crânio, maçãs do rosto, queixo, nariz, orelhas, boca e sobrancelhas
  const rosto=(g,id,pele,labio,iris,sobr,{y=.62}={})=>{g.add(esf(.2,28,22),pele,[0,y+.015,.005],[0,0,0],[.94,1.04,.97]);g.add(esf(.145,22,16),pele,[0,y-.085,-.035],[0,0,0],[.98,.82,.98]);g.par(esf(.062,14,10),pele,[.086,y-.046,-.108],[0,0,0],[.95,.85,.72]);g.add(esf(.046,12,9),pele,[0,y-.165,-.122],[0,0,0],[1.1,.7,.8]);
    g.add(tubo([[0,y+.045,-.183],[0,y+.005,-.206],[0,y-.028,-.222]],[.014,.018,.022],8,9),pele);g.par(esf(.015,8,6),pele,[.019,y-.032,-.207]);g.par(torno([[0,-.045],[.02,-.036],[.032,0],[.03,.028],[.012,.045]],{n:12,m:10,sz:.42}),pele,[.192,y-.0,.012],[0,.35,-.12]);
    g.add(tubo([[-.05,y-.088,-.176],[-.024,y-.1,-.193],[0,y-.103,-.197],[.024,y-.1,-.193],[.05,y-.088,-.176]],[.004,.0095,.011,.0095,.004],12,7),labio);g.add(tubo([[-.03,y-.112,-.186],[0,y-.119,-.19],[.03,y-.112,-.186]],[.004,.0095,.004],8,7),labio);g.par(tubo([[.042,y+.092,-.178],[.075,y+.105,-.168],[.112,y+.09,-.142]],[.007,.0095,.004],8,6),sobr,[0,0,0]);
    olho(g,id,iris,.074,y+.03,-.152,.038,pele);g.par(tubo([[.036,y+.055,-.18],[.074,y+.073,-.183],[.115,y+.05,-.158]],[.004,.0065,.004],8,5),sobr,[0,0,0]);g.add(torno([[.075,.36],[.07,.42],[.078,.5]],{n:16,m:6}),pele)};

  { // Rajada: capa de chuva com caimento, chapéu, trança, galochas e a bolsa de cartas
    const id='mare',g=new Monte(GH[id]),z=novo('#2f6fb5',1),z2=novo('#24588f',1),p=novo('#b5794f',5),b=novo('#f4efe2',1),k=novo('#3a2418',4),co=novo('#c98a4b',2),co2=novo('#8a5a30',2),lab=novo('#96503f',5),ir=novo('#5a3418',0),me=novo('#d9b25a',3),bot=novo('#f4efe2',0);
    const pr=(t,a)=>1+(t<.62?(.62-t)*.16*Math.sin(a*7+.6)+(.62-t)*.07*Math.sin(a*13):0);
    g.add(torno([[.37,-.335],[.345,-.24],[.295,-.1],[.245,.04],[.222,.14],[.215,.24],[.18,.33],[.1,.385]],{n:56,m:30,sz:.9,f:pr}),z);g.add(torno([[.36,-.352],[.382,-.348],[.376,-.312],[.352,-.305]],{n:56,m:6,sz:.9,f:(t,a)=>pr(.02,a)}),b);
    g.add(torno([[.15,.31],[.225,.29],[.262,.235],[.245,.2],[.215,.22]],{n:32,m:10,sz:.92}),z2);g.par(cx(.13,.06,.022,.012),z2,[.07,.365,-.115],[-.5,-.35,-.5]);g.add(torno([[.115,.34],[.128,.38],[.12,.43],[.1,.42]],{n:22,m:8}),z2);
    g.add(cx(.034,.62,.014,.005),z2,[0,-.01,-.2],[-.235,0,0]);for(let i=0;i<4;i++){const y=.21-i*.145,zz=-.206-i*.033;g.add(cil(.021,.021,.012,14),bot,[.03,y,zz],[PI/2-.22,0,0]);g.add(esf(.006,5,4),co2,[.03,y,zz-.008])}g.par(cx(.12,.05,.022,.012),z2,[.17,-.09,-.215],[-.24,-.62,0]);g.par(cil(.012,.012,.01,10),bot,[.172,-.098,-.23],[PI/2-.24,0,-.6]);
    rosto(g,id,p,lab,ir,k);
    // cabelo: franja, laterais e a trança comprida
    g.add(new T.SphereGeometry(.212,28,14,0,PI*2,0,1.5),k,[0,.64,.022],[.34,0,0]);g.add(esf(.19,20,14),k,[0,.59,.05]);g.par(tubo([[.05,.77,-.16],[.13,.73,-.155],[.182,.65,-.09],[.19,.55,-.02]],[.02,.03,.026,.01],12,8),k,[0,0,0]);
    for(let i=0;i<8;i++)for(const s of[-1,1])g.add(esf(.046-i*.0028,10,8),k,[.115+s*.017,.47-i*.062,.17+.025*Math.sin(i*.8)+i*.012+s*(i%2?.012:-.012)],[.4,0,s*.6],[1,1.25,.9]);g.add(toro(.026,.01,6,14),M.w,[.115,-.01,.245],[PI/2-.2,0,0]);g.add(cone(.03,.09,10),k,[.115,-.065,.252],[PI+.1,0,0]);
    // chapéu de aba, com a aba levemente ondulada
    {const w=torno([[.2,.755],[.3,.742],[.4,.735],[.435,.744],[.43,.758],[.3,.765],[.2,.79]],{n:48,m:16}),P=w.attributes.position;for(let i=0;i<P.count;i++){const x=P.getX(i),y=P.getY(i),q=P.getZ(i),r=Math.hypot(x,q),a=Math.atan2(x,q);P.setY(i,y+(r>.22?(r-.22)*(.1*Math.cos(a*2)-.1*Math.cos(a)):0))}w.computeVertexNormals();g.add(w,z2,[0,0,.02],[-.05,0,0])}
    g.add(torno([[.222,.76],[.222,.81],[.205,.88],[.185,.925],[.12,.945],[.001,.93]],{n:36,m:18,f:(t,a)=>t>.6?1-.05*Math.cos(a)**2:1}),z,[0,0,.02],[-.05,0,0]);g.add(torno([[.222,.772],[.231,.778],[.229,.822],[.217,.828]],{n:36,m:6}),b,[0,0,.02],[-.05,0,0]);g.add(tubo([[.2,.8,.12],[.26,.86,.15],[.27,.97,.2],[.24,1.05,.27]],[.006,.022,.024,.003],14,7),M.w,[0,0,0],[0,0,0],[1,1,1]);
    // bolsa de cartas a tiracolo
    g.add(tubo([[.16,.35,.02],[.09,.27,-.18],[-.08,.12,-.226],[-.25,-.0,-.17],[-.33,-.06,.0]],.016,24,6),co2);g.add(tubo([[.16,.35,.02],[.06,.28,.2],[-.12,.1,.24],[-.33,-.06,.06]],.016,20,6),co2);g.add(cx(.35,.25,.12,.035,3),co,[-.36,-.13,.06],[0,PI/2+.1,0]);g.add(cx(.36,.15,.03,.014,3),co2,[-.427,-.07,.055],[0,PI/2+.1,-.0]);g.add(cx(.04,.05,.02,.008),me,[-.446,-.14,.05],[0,PI/2+.1,0]);for(let i=0;i<4;i++)g.add(cx(.2,.13,.008,.003),i%2?b:branco,[-.34-i*.012,.02+i*.006,.05+(i-1.5)*.02],[0,PI/2+.1,(i-1.5)*.14]);g.add(cx(.05,.04,.01,.003),M.w,[-.381,.06,.0],[0,PI/2+.1,.2]);
    g.fim();
    membros(id,(la,lk,aa,ak,s)=>{manga(la,lk,M.n,.088,.074,.066,.66);const y=-.395;lk.add(torno([[.07,y+.02],[.076,y+.08],[.08,y+.2],[.088,y+.225],[.088,y+.24],[.072,y+.238]],{n:20,m:14}),M.w);lk.add(toro(.087,.009,6,20),b,[0,y+.232,0],[PI/2,0,0]);lk.add(tubo([[0,y+.06,.04],[0,y+.075,-.03],[0,y+.055,-.1],[0,y+.048,-.15]],[.072,.076,.07,.056],12,12),M.w,[0,0,0],[0,0,0],[1.1,1,1]);lk.add(esf(.064,14,10),M.w,[0,y+.048,-.15],[0,0,0],[1.18,.78,1]);lk.add(cx(.16,.03,.32,.014),b,[0,y+.015,-.05]);
      manga(aa,ak,z,.09,.086,.092,.6,dobra);ak.add(torno([[.088,-.205],[.104,-.21],[.106,-.255],[.086,-.262]],{n:20,m:7}),z2);ak.add(cil(.012,.012,.012,10),bot,[s*.1,-.232,-.03],[0,0,PI/2]);ak.add(cil(.05,.045,.05,14),M.w,[0,-.262,0]);mao(ak,M.w,s,{y:-.272})})}

  { // Miniatura: gata malhada, pelo com listras, bigodes, macacão com bolso e novelo nas costas
    const id='novela',g=new Monte(GH[id]),pe=novo('#a3978f',4),pc=novo('#efe6da',4),li=novo('#6f645f',4),v=novo('#3f9a5f',1),v2=novo('#35824f',1),ro=novo('#e0459b',6),ro2=novo('#ffb3dc',6),na=novo('#d9788f',5),ir=novo('#f0d24a',0,{roughness:.15}),me=novo('#d9b25a',3),big=novo('#ffffff',0),bo=novo('#6b3a3a',5);
    g.add(torno([[0,-.22],[.13,-.22],[.205,-.17],[.222,-.06],[.21,.06],[.198,.18],[.18,.28],[.13,.36],[.1,.42]],{n:30,m:26,sz:.92}),pe);g.add(esf(.13,16,12),pc,[0,.26,-.085],[0,0,0],[.95,1.1,.85]);
    g.add(torno([[0,-.235],[.14,-.235],[.215,-.18],[.236,-.06],[.226,.05],[.218,.1],[.206,.104]],{n:32,m:20,sz:.93,f:dobra}),v);g.add(cx(.25,.23,.035,.02,3),v,[0,.2,-.2],[.12,0,0]);g.add(cx(.15,.1,.024,.012,3),v2,[0,.185,-.222],[.12,0,0]);g.add(cx(.152,.014,.03,.005),me,[0,.232,-.218],[.12,0,0]);costura(g,v2,.09,.219,.93,.008);
    for(const s of[-1,1]){g.add(tubo([[s*.095,.3,-.19],[s*.115,.37,-.1],[s*.12,.385,.02],[s*.1,.27,.16],[s*.07,.08,.21]],.0195,20,7),v,[0,0,0],[0,0,0],[1,1,1]);g.add(cil(.023,.023,.014,14),me,[s*.098,.295,-.213],[PI/2-.12,0,0]);g.add(cx(.09,.1,.02,.012),v2,[s*.115,-.09,.2],[0,s*.45,0]);g.add(cil(.012,.012,.01,8),me,[s*.212,.0,-.06],[0,0,PI/2])}
    // cabeça
    const y=.62;g.add(esf(.268,32,24),pe,[0,y,0],[0,0,0],[1.07,.9,.98]);g.par(esf(.105,16,12),pe,[.17,y-.085,-.09],[0,0,0],[1.1,.8,1]);for(const s of[-1,1])for(let i=0;i<3;i++)g.add(cone(.032,.12,7),i%2?li:pe,[s*(.285-i*.012),y-.05-i*.045,-.02+i*.01],[0,0,-s*(1.75+i*.22)],[1,1,.6]);
    g.par(esf(.078,16,12),pc,[.052,y-.095,-.226],[0,0,0],[1.05,.84,.9]);g.add(esf(.052,12,9),pc,[0,y-.15,-.2],[0,0,0],[1.1,.8,.9]);g.add(esf(.03,12,9),na,[0,y-.043,-.297],[0,0,0],[1.15,.72,.7]);g.add(tubo([[0,y-.06,-.3],[0,y-.092,-.302]],.0045,4,5),bo);g.par(tubo([[0,y-.092,-.302],[.024,y-.112,-.3],[.055,y-.1,-.284]],[.0055,.006,.003],8,5),bo,[0,0,0]);
    for(const s of[-1,1])for(let i=0;i<3;i++)g.add(tubo([[s*.075,y-.085-i*.018,-.27],[s*.19,y-.075-i*.032,-.262],[s*.31,y-.06-i*.052,-.2]],[.0032,.0026,.0008],8,4),big);
    olho(g,id,ir,.112,y+.045,-.205,.066,pe,{pup:[.5,1.5],ang:.3});g.par(tubo([[.05,y+.09,-.242],[.112,y+.122,-.236],[.178,y+.075,-.196]],[.007,.012,.005],9,6),li,[0,0,0]);
    for(let i=-1;i<2;i++)g.add(tubo([[i*.045,y+.12,-.232+Math.abs(i)*.004],[i*.055,y+.19,-.165],[i*.06,y+.236,-.06],[i*.055,y+.24,.05],[i*.045,y+.19,.17]],[.008,.017,.019,.017,.006],18,6),li,[0,0,0],[0,0,0],[1,1,1]);for(const s of[-1,1])for(let i=0;i<3;i++)g.add(tubo([[s*.2,y+.03-i*.055,-.165],[s*.268,y+.02-i*.055,-.08],[s*.282,y+.01-i*.055,.02],[s*.24,y-i*.055,.12]],[.005,.014,.014,.005],12,6),li);
    for(const s of[-1,1]){const e=torno([[.105,0],[.1,.06],[.075,.14],[.035,.215],[.002,.25]],{n:16,m:12,sz:.5});g.add(e,pe,[s*.17,y+.165,-.01],[.05,s*.25,-s*.3]);g.add(torno([[.07,0],[.064,.05],[.045,.115],[.002,.18]],{n:12,m:9,sz:.4}),na,[s*.17,y+.185,-.045],[.05,s*.25,-s*.3]);for(let i=0;i<3;i++)g.add(cone(.012,.08,5),pc,[s*(.13+i*.02),y+.22,-.075],[-.35,0,s*(.5-i*.35)]);g.add(esf(.02,7,6),li,[s*.243,y+.395,-.01],[0,0,0],[.7,1.5,.6])}
    // novelo com o fio enrolado (é só mochila: não prende em nada)
    g.add(esf(.165,24,18),ro,[0,.14,.33]);for(let i=0;i<9;i++)g.add(toro(.166,.0095,6,34),i%3?ro:ro2,[0,.14,.33],[i*.7,i*1.13,i*.4]);for(const s of[-1,1])g.add(tubo([[s*.1,.27,.17],[s*.16,.2,.28],[s*.14,.02,.34],[s*.09,-.02,.2]],.013,14,6),me);g.add(tubo([[.1,.02,.42],[.15,-.1,.4],[.11,-.2,.36],[.14,-.27,.33]],.008,14,5),ro2);
    g.fim();
    membros(id,(la,lk,aa,ak,s)=>{manga(la,lk,v,.1,.088,.094,.66,dobra);lk.add(cx(.1,.1,.016,.014,2),v2,[0,-.03,-.082]);lk.add(torno([[.088,-.255],[.104,-.262],[.103,-.31],[.084,-.316]],{n:20,m:7}),v2);lk.add(cil(.062,.058,.08,14),pe,[0,-.335,0]);const y=-.395;lk.add(tubo([[0,y+.05,.05],[0,y+.062,-.04],[0,y+.05,-.12]],[.062,.074,.066],10,12),pc,[0,0,0],[0,0,0],[1.15,1,1]);for(let i=-1;i<2;i++)lk.add(esf(.032,10,8),pc,[i*.045,y+.034,-.17+Math.abs(i)*.016],[0,0,0],[1,.95,1.25]);lk.add(esf(.04,10,6),na,[0,y+.012,-.05],[0,0,0],[1.1,.3,1.3]);
      manga(aa,ak,pe,.074,.066,.062);for(let i=0;i<3;i++)aa.add(toro(.073-i*.0025,.0105,6,18),li,[0,-.07-i*.075,0],[PI/2,0,0]);for(let i=0;i<2;i++)ak.add(toro(.067,.0105,6,18),li,[0,-.06-i*.075,0],[PI/2,0,0]);ak.add(torno([[.058,-.2],[.072,-.23],[.07,-.27],[.045,-.29]],{n:16,m:8}),pc);mao(ak,pc,s,{y:-.262,k:1.02,dedos:3,gordo:1.25,pad:null});ak.add(esf(.026,8,6),na,[-s*.034,-.315,0],[0,0,0],[.35,1,1.1])})}

  { // Planadora: túnica cruzada com faixa, coque com tsuru, óculos e asas de papel com nervuras
    const id='dobra',g=new Monte(GH[id]),t=novo('#8a6fc9',1),t2=novo('#6a51a8',1),p=novo('#e8b892',5),k=novo('#221c26',4,{roughness:.55}),lab=novo('#c56a62',5),ir=novo('#5a3a72',0),ou=novo('#d9a62e',3),b=novo('#fbf8ff',7,{side:T.DoubleSide,flatShading:true}),l=novo('#cdbcf2',7,{side:T.DoubleSide,flatShading:true}),bl=novo('#fbf8ff',1),vin=novo('#b9a8dc',7);
    g.add(torno([[.0,-.05],[.19,-.05],[.205,.02],[.2,.12],[.208,.22],[.18,.31],[.11,.37],[.08,.39]],{n:32,m:24,sz:.86,f:dobra}),t);g.add(torno([[.325,-.3],[.31,-.24],[.27,-.12],[.225,-.01],[.205,.05]],{n:56,m:18,sz:.92,f:(q,a)=>1+(1-q)*.075*Math.sin(a*9)+(1-q)*.03*Math.sin(a*4+1)}),t);g.add(torno([[.318,-.312],[.336,-.306],[.332,-.276],[.314,-.27]],{n:56,m:5,sz:.92,f:(q,a)=>1+.075*Math.sin(a*9)+.03*Math.sin(a*4+1)}),t2);
    // gola cruzada, faixa e laço
    g.add(tubo([[.1,.375,.05],[.112,.36,-.06],[.03,.25,-.175],[-.09,.1,-.186]],[.022,.026,.028,.024],18,7),bl);g.add(tubo([[-.1,.375,.05],[-.112,.36,-.06],[-.03,.26,-.168],[.04,.17,-.176]],[.022,.026,.026,.018],18,7),t2);g.add(torno([[.202,-.01],[.219,.0],[.222,.05],[.219,.1],[.203,.11]],{n:32,m:10,sz:.88,f:(q,a)=>1+.014*Math.sin(q*22)}),t2);g.add(toro(.22,.007,6,32),ou,[0,.05,0],[PI/2,0,0],[1,.885,1]);
    g.add(esf(.034,12,9),t2,[.1,.05,-.19]);for(const s of[-1,1])g.add(torno([[.004,0],[.034,.045],[.042,.09],[.004,.12]],{n:12,m:9,sz:.4}),t2,[.1,.05,-.195],[0,0,s*1.35-.2]);for(const s of[-1,1])g.add(cx(.036,.19,.012,.005),t2,[.1+s*.028,-.055,-.222-s*.004],[-.2,0,s*.14]);
    rosto(g,id,p,lab,ir,k,{y:.625});
    // cabelo preso com mechas, coque, palito e o tsuru
    g.add(new T.SphereGeometry(.211,30,18,0,PI*2,0,1.52),k,[0,.648,.022],[.42,0,0]);g.add(esf(.187,20,14),k,[0,.61,.052]);g.par(tubo([[.0,.832,-.1],[.09,.79,-.155],[.165,.71,-.125],[.19,.61,-.06],[.186,.52,-.03]],[.014,.028,.028,.016,.004],16,8),k,[0,0,0]);for(let i=0;i<7;i++){const a=(i-3)*.32;g.add(tubo([[Math.sin(a)*.1,.835,-.08],[Math.sin(a)*.12,.872,.02],[Math.sin(a)*.06,.875,.08]],[.004,.0085,.004],9,5),k)}
    g.add(esf(.105,22,16),k,[0,.895,.085],[0,0,0],[1.05,.95,1]);for(let i=0;i<4;i++)g.add(toro(.088-i*.012,.013,7,22),k,[0,.9+i*.024,.085],[PI/2+.12*Math.sin(i*2),.12*Math.cos(i*2),0]);g.add(toro(.085,.013,7,22),t2,[0,.828,.075],[PI/2-.1,0,0]);g.add(tubo([[-.19,.945,.1],[.19,.87,.07]],.0075,4,6),ou);g.add(esf(.017,9,7),ou,[-.195,.946,.1]);
    const tri=(m,a,mat)=>{const q=new T.BufferGeometry();q.setAttribute('position',new T.Float32BufferAttribute(a,3));q.computeVertexNormals();m.add(q,mat)},C=[0,1.0,.08];
    for(const s of[-1,1]){tri(g,[...C,s*.17,1.13,.13,0,1.045,.02],b);tri(g,[...C,s*.17,1.13,.13,0,1.035,.16],l);tri(g,[0,.985,.03,s*.025,1.02,.08,0,1.02,.17],b);tri(g,[0,.99,.12,s*.02,1.02,.12,0,1.13,.24],b);tri(g,[0,.99,.04,s*.02,1.02,.05,0,1.12,-.06],b);tri(g,[0,1.12,-.06,s*.012,1.105,-.045,0,1.075,-.1],l)}
    // óculos redondos
    for(const s of[-1,1]){g.add(toro(.057,.0075,8,28),ou,[s*.076,.653,-.204],[0,s*-.16,0]);g.add(tubo([[s*.132,.66,-.194],[s*.185,.665,-.1],[s*.196,.655,.01]],.005,8,5),ou)}g.add(tubo([[-.022,.66,-.212],[0,.67,-.216],[.022,.66,-.212]],.0055,6,5),ou);
    g.fim();
    // mochila de papel dobrado (as asas guardadas)
    const mo=new T.Group();GH[id].add(mo);extra.mochila=mo;{const m=new Monte(mo);for(const s of[-1,1]){tri(m,[0,.36,.2,s*.2,.34,.22,0,-.16,.34],b);tri(m,[0,.36,.36,s*.2,.34,.22,0,-.16,.34],l);tri(m,[0,.36,.2,s*.2,.34,.22,0,.36,.36],b);tri(m,[0,.28,.37,s*.13,.2,.3,0,-.08,.37],b);for(let i=0;i<3;i++)m.add(tubo([[s*(.05+i*.05),.35,.3-i*.03],[s*(.03+i*.03),.1,.325-i*.012],[0,-.13,.345]],.003,6,4),vin);m.add(tubo([[s*.12,.34,.2],[s*.14,.35,.02],[s*.125,.25,-.16],[s*.16,.1,-.15],[s*.19,.05,.1]],.011,18,6),t2)}m.fim()}
    // asas: cinco panos por lado, com vincos e nervuras
    const as=new T.Group();as.position.set(0,.3,.22);GH[id].add(as);extra.asas=as;{const m=new Monte(as);for(const s of[-1,1]){const topo=[0,.75,0],pt=[[1.7,-.25,.1],[1.32,-.36,.02],[.98,-.2,.09],[.62,-.4,.01],[.3,-.35,.02],[0,-.35,.2]];for(let i=0;i<5;i++)tri(m,[...topo,s*pt[i][0],pt[i][1],pt[i][2],s*pt[i+1][0],pt[i+1][1],pt[i+1][2]],i%2?l:b);for(let i=0;i<5;i++)m.add(tubo([topo,[s*pt[i][0]*.5,(topo[1]+pt[i][1])/2+.015,pt[i][2]*.5-.006],[s*pt[i][0],pt[i][1],pt[i][2]]],[.011,.008,.004],8,5),i?vin:ou);m.add(tubo([[s*.0,.2,.1],[s*.5,.18,.04],[s*.98,.1,.05]],.004,8,4),vin);tri(m,[s*1.7,-.25,.1,s*1.52,.02,.06,s*1.45,-.32,.04],l)}m.add(cx(.09,.2,.06,.02,2),t2,[0,.1,.02]);m.fim()}
    membros(id,(la,lk,aa,ak,s)=>{manga(la,lk,M.n,.086,.073,.062,.66);for(let i=0;i<3;i++)lk.add(toro(.066-i*.002,.007,6,18),M.n2,[0,-.17-i*.032,0],[PI/2,0,0]);bota(lk,M.w,t2,{alto:.105,cano:.07});lk.add(tubo([[-.05,-.315,-.035],[0,-.305,-.065],[.05,-.315,-.035]],.01,8,6),t2);
      aa.add(torno([[.004,.078],[.045,.066],[.076,.034],[.085,-.02],[.082,-.15],[.08,-.29],[.07,-.31]],{n:18,m:14,f:dobra}),t);ak.add(torno([[.06,.03],[.08,.0],[.088,-.08],[.108,-.17],[.128,-.225],[.12,-.235],[.07,-.2]],{n:26,m:18,f:(q,a)=>1+q*.05*Math.sin(a*6)}),t);ak.add(toro(.124,.008,6,26),t2,[0,-.226,0],[PI/2,0,0]);ak.add(cil(.045,.042,.1,14),M.w,[0,-.225,0]);mao(ak,M.w,s,{y:-.265,k:.95})})}

  { // Mola: sapo de óculos de aviador, molas nas costas e nas botas
    const id='mola',g=new Monte(GH[id]),v=novo('#5fae3c',8),v2=novo('#3f7f2a',8),c=novo('#e9f2c8',8,{roughness:.5}),o=novo('#f0a63a',2),a=novo('#8f9bb0',3),bo=novo('#2f4a22',5),ir=novo('#d98a1c',0,{roughness:.12}),esc=novo('#33302e',2),vid=novo('#bfe6ff',0,{roughness:.05,metalness:.2,transparent:true,opacity:.22});
    g.add(torno([[0,-.24],[.14,-.24],[.235,-.19],[.265,-.08],[.262,.05],[.245,.18],[.215,.28],[.17,.36],[.12,.42]],{n:36,m:28,sz:.93}),v);g.add(esf(.215,26,18),c,[0,.1,-.09],[0,0,0],[.9,1.18,.86]);for(let i=0;i<4;i++)g.add(tubo([[-.13+i*.012,-.02+i*.075,-.232-Math.sin(i*.8)*.012],[0,-.03+i*.075,-.272],[.13-i*.012,-.02+i*.075,-.232-Math.sin(i*.8)*.012]],[.001,.004,.001],10,4),v2);
    g.add(torno([[.258,-.115],[.277,-.105],[.279,-.045],[.26,-.035]],{n:36,m:7,sz:.96}),o);g.add(cx(.1,.08,.03,.014),a,[0,-.076,-.272]);g.add(cx(.06,.04,.036,.01),esc,[0,-.076,-.276]);for(const s of[-1,1]){g.add(cx(.09,.1,.06,.022,3),o,[s*.215,-.1,-.13],[0,-s*.95,0]);g.add(cx(.094,.035,.066,.012),esc,[s*.217,-.066,-.132],[0,-s*.95,0]);
      g.add(tubo([[s*.13,.36,-.1],[s*.17,.24,-.2],[s*.19,.05,-.215],[s*.2,-.06,-.19]],.015,16,6),esc);g.add(tubo([[s*.13,.36,-.1],[s*.15,.37,.05],[s*.13,.26,.2]],.015,12,6),esc)}
    // cabeça larga, papo, bocão e narinas
    g.add(esf(.29,36,24),v,[0,.56,0],[0,0,0],[1.17,.72,1]);g.add(esf(.265,30,18),c,[0,.485,-.045],[0,0,0],[1.1,.5,.97]);g.add(tubo([[-.31,.565,-.07],[-.245,.523,-.195],[-.12,.503,-.285],[0,.5,-.31],[.12,.503,-.285],[.245,.523,-.195],[.31,.565,-.07]],[.004,.0085,.0095,.0095,.0095,.0085,.004],30,6),bo);g.par(esf(.03,9,7),v,[.305,.572,-.07],[0,0,0],[.8,1,1]);g.par(esf(.0115,7,5),bo,[.034,.637,-.281]);g.par(esf(.02,8,6),v,[.036,.632,-.272]);
    for(let i=0;i<9;i++){const q=i*2.39,r=.12+.09*((i*7)%5)/5;g.add(esf(.02+.012*(i%3),9,7),v2,[Math.sin(q)*r*1.35,.56+.205*Math.sqrt(Math.max(.05,1-(r/.29)**2)),.05+Math.cos(q)*r*.75],[0,0,0],[1.3,.35,1.2])}
    for(const s of[-1,1]){g.add(esf(.122,20,16),v,[s*.152,.745,-.03]);g.add(torno([[.102,0],[.122,.012],[.124,.05],[.108,.066]],{n:28,m:8}),o,[s*.155,.79,-.1],[-PI/2-.02,0,s*.1]);g.add(toro(.104,.011,8,28),a,[s*.157,.792,-.163],[0,-s*.1,0]);g.add(esf(.1,18,10),vid,[s*.156,.791,-.145],[0,0,0],[1,1,.3]);g.add(tubo([[s*.255,.79,-.06],[s*.29,.76,.06],[s*.2,.73,.2],[0,.72,.235]],.021,16,7),esc,[0,0,0],[0,0,0],[1,1,1])}g.add(tubo([[-.055,.79,-.15],[0,.8,-.165],[.055,.79,-.15]],.015,8,7),o);
    olho(g,id,ir,.153,.79,-.09,.082,v,{pup:[1.55,.62],ang:.25});
    // reservatórios de mola
    g.add(cx(.34,.26,.07,.03,3),esc,[0,.12,.265]);for(const s of[-1,1]){g.add(cil(.062,.062,.05,18),o,[s*.115,-.07,.325]);g.add(cil(.062,.062,.05,18),o,[s*.115,.29,.325]);g.add(cone(.055,.08,16),o,[s*.115,.355,.325]);g.add(cil(.026,.026,.34,10),esc,[s*.115,.11,.325]);g.add(mola(.05,.3,7,.0095),a,[s*.115,.11,.325])}g.add(cx(.09,.05,.05,.015),a,[0,.16,.32]);
    g.fim();
    membros(id,(la,lk,aa,ak,s)=>{const cal=M.n;manga(la,lk,cal,.106,.09,.086,.66,dobra);lk.add(cx(.105,.11,.03,.02,3),M.n2,[0,-.02,-.078]);la.add(cx(.07,.1,.03,.014),M.n2,[s*.1,-.16,0],[0,PI/2,0]);
      const y=-.395;lk.add(torno([[.084,-.235],[.1,-.24],[.104,-.268],[.09,-.28]],{n:20,m:7}),M.w);lk.add(tubo([[0,y+.095,.045],[0,y+.108,-.03],[0,y+.092,-.1],[0,y+.085,-.15]],[.066,.072,.066,.05],12,12),M.w,[0,0,0],[0,0,0],[1.16,.9,1]);lk.add(cx(.165,.022,.3,.01),esc,[0,y+.058,-.05]);for(const z of[-.135,.04])lk.add(mola(.05,.045,2,.009),a,[0,y+.033,z]);lk.add(cx(.16,.018,.31,.008),M.w,[0,y+.009,-.05]);lk.add(cx(.17,.014,.05,.006),a,[0,y+.13,-.04],[.15,0,0]);
      manga(aa,ak,v,.08,.068,.062);aa.add(esf(.018,7,6),v2,[s*.07,-.09,-.03],[0,0,0],[.5,1.2,1]);aa.add(esf(.022,7,6),v2,[s*.068,-.17,.02],[0,0,0],[.5,1.2,1]);ak.add(torno([[.056,-.185],[.082,-.195],[.086,-.245],[.062,-.26]],{n:20,m:8}),M.w);ak.add(cx(.02,.03,.07,.008),a,[s*.084,-.22,0]);mao(ak,M.w,s,{y:-.262,k:1.08,dedos:3,gordo:1.1,pad:M.w})})}
  // pé de ave: três dedos para a frente e um para trás
  const pata=(g,mt,k=1)=>{const y=-.39;for(const a of[-.55,0,.55])g.add(tubo([[0,y+.05,0],[-Math.sin(a)*.08*k,y+.03,-Math.cos(a)*.09*k],[-Math.sin(a)*.15*k,y+.008,-Math.cos(a)*.17*k]],[.024*k,.022*k,.012*k],7,7),mt);g.add(tubo([[0,y+.05,0],[0,y+.02,.05*k],[0,y+.008,.1*k]],[.024*k,.02*k,.01*k],6,7),mt)};
  // asa: braço de penas em três camadas; pena é uma gota achatada
  const pena=(l,r)=>torno([[.001,0],[r*.8,-l*.2],[r,-l*.55],[r*.7,-l*.85],[.001,-l]],{n:9,m:8,sz:1}),asa=(aa,ak,s,c1,c2,k=1)=>{aa.add(esf(.1*k,14,10),c1,[0,-.02,0],[0,0,0],[.75,1.05,1.15]);aa.add(torno([[.03,.04],[.085*k,-.05],[.1*k,-.18],[.085*k,-.31]],{n:16,m:10,sz:1.35}),c1,[0,0,0],[0,0,0],[.62,1,1]);for(let i=0;i<4;i++)aa.add(pena(.17*k,.042*k),c2,[s*.035,-.12-i%2*.03,(i-1.5)*.055*k],[0,0,0],[.35,1,1]);
    ak.add(torno([[.085*k,.03],[.092*k,-.06],[.07*k,-.17],[.02,-.23]],{n:16,m:9,sz:1.4}),c1,[0,0,0],[0,0,0],[.55,1,1]);for(let i=0;i<5;i++)ak.add(pena((.26-Math.abs(i-2)*.025)*k,.04*k),i%2?c1:c2,[s*.012,-.07,(i-2)*.045*k],[(i-2)*-.13,0,0],[.35,1,1])};
  { // Esquilo: pelo castanho, barriga creme, dentões, orelhas com tufo e o rabão enrolado nas costas
    const id='esquilo',g=new Monte(GH[id]),pe=M.y,pc=novo('#f6e3c4',4),es=M.y2,na=novo('#2b1a12',5,{roughness:.3}),ro=novo('#d9918a',5),de=novo('#fffbee',0,{roughness:.2}),ir=novo('#4a2a12',0,{roughness:.12}),ca=novo('#2f6b4f',1),me=novo('#d9b25a',3),no=novo('#8a5a2c',2),ch=novo('#5a3a1c',2);
    g.add(torno([[0,-.235],[.15,-.235],[.235,-.18],[.25,-.06],[.225,.08],[.2,.2],[.17,.3],[.12,.37],[.09,.42]],{n:32,m:26,sz:.93}),pe);g.add(esf(.185,22,16),pc,[0,.04,-.095],[0,0,0],[.92,1.35,.8]);
    // colete de carteiro com botões e bolsa de nozes
    for(const s of[-1,1]){g.add(torno([[.244,-.13],[.262,-.06],[.238,.08],[.213,.2],[.18,.3],[.13,.36]],{n:32,m:14,sz:.95}),ca,[s*.012,0,.02],[0,0,0],[1,1,.98])}g.add(tubo([[-.13,.36,-.05],[-.02,.2,-.215],[.13,.02,-.225],[.235,-.09,-.06],[.2,-.02,.16]],.016,24,7),ch);g.add(cx(.13,.13,.08,.03,3),ch,[.245,-.13,-.02],[0,.2,0]);g.add(esf(.04,12,9),no,[.235,-.05,-.035],[0,0,0],[1,1.2,1]);g.add(esf(.036,12,9),no,[.265,-.052,.01],[0,0,0],[1,1.2,1]);g.add(cil(.012,.012,.01,9),me,[.312,-.13,-.03],[0,0,PI/2]);
    const y=.61;g.add(esf(.245,32,24),pe,[0,y,0],[0,0,0],[1.02,.95,1]);g.par(esf(.12,18,12),pc,[.095,y-.085,-.13],[0,0,0],[1,.82,.9]);g.add(torno([[.15,0],[.12,.07],[.07,.125],[.02,.15]],{n:20,m:10,sz:.85}),pc,[0,y-.045,-.16],[-PI/2,0,0],[.85,1,.8]);g.add(esf(.034,14,10),na,[0,y+.0,-.315],[0,0,0],[1.2,.8,.8]);
    for(const s of[-1,1]){g.add(cx(.036,.075,.018,.008),de,[s*.0195,y-.125,-.275],[.08,0,0]);for(let i=0;i<3;i++)g.add(tubo([[s*.06,y-.05-i*.018,-.275],[s*.17,y-.045-i*.03,-.27],[s*.27,y-.03-i*.045,-.21]],[.003,.0025,.0008],7,4),es)}g.add(tubo([[-.07,y-.075,-.275],[-.03,y-.095,-.295],[0,y-.075,-.302],[.03,y-.095,-.295],[.07,y-.075,-.275]],.005,12,5),na);
    olho(g,id,ir,.118,y+.055,-.185,.06,pe,{ang:.35,pup:[1.35,1.35]});g.par(tubo([[.06,y+.12,-.2],[.115,y+.142,-.196],[.17,y+.11,-.165]],[.005,.01,.004],8,6),es,[0,0,0]);
    for(const s of[-1,1]){g.add(torno([[.07,0],[.078,.05],[.06,.12],[.025,.17],[.002,.19]],{n:16,m:11,sz:.5}),pe,[s*.14,y+.185,.01],[.05,s*.3,-s*.22]);g.add(torno([[.045,0],[.048,.05],[.032,.1],[.002,.14]],{n:12,m:8,sz:.4}),ro,[s*.14,y+.2,-.022],[.05,s*.3,-s*.22]);for(let i=0;i<4;i++)g.add(cone(.014,.11,6),es,[s*(.178+i*.006),y+.385-i*.012,.01+(i-1.5)*.014],[(i-1.5)*.16,0,-s*(.15+i*.12)])}
    // rabo: sobe pelas costas e enrola na ponta, com listra clara
    const cam=[[0,-.16,.2],[0,-.13,.4],[0,.08,.52],[0,.38,.5],[0,.66,.44],[0,.86,.52],[0,.87,.7],[0,.74,.74]];g.add(tubo(cam,[.05,.12,.175,.2,.2,.18,.135,.03],34,18),pe,[0,0,0],[0,0,0],[1.05,1,1]);g.add(tubo(cam.map(([a,b,c],i)=>[a,b+(i>4?.03:0),c+(i<5?.07:.03)]),[.02,.08,.12,.15,.155,.14,.11,.02],30,12),es,[0,0,0],[0,0,0],[.72,1,1]);
    g.fim();
    membros(id,(la,lk,aa,ak,s)=>{la.add(esf(.135,18,14),pe,[0,-.06,0],[0,0,0],[.85,1.25,1.1]);manga(la,lk,pe,.11,.08,.062,.66);lk.add(tubo([[0,-.35,.06],[0,-.338,-.04],[0,-.352,-.15],[0,-.362,-.2]],[.052,.062,.056,.035],12,12),pc,[0,0,0],[0,0,0],[1.1,1,1]);for(let i=-1;i<2;i++){lk.add(esf(.026,9,7),pc,[i*.036,-.366,-.2+Math.abs(i)*.012],[0,0,0],[.9,.9,1.3]);lk.add(cone(.008,.03,6),na,[i*.036,-.372,-.24+Math.abs(i)*.012],[-PI/2,0,0])}
      manga(aa,ak,pe,.074,.064,.052);ak.add(torno([[.052,-.2],[.064,-.225],[.06,-.265],[.04,-.285]],{n:16,m:8}),es);mao(ak,es,s,{y:-.262,k:.92,dedos:4,gordo:.9})})}
  // corpo de ave: usado pela Galinha
  { // Galinha: penas brancas, crista e barbela vermelhas, bico aberto para o grito e megafone no peito
    const id='galinha',g=new Monte(GH[id]),b=M.y,b2=M.y2,ve=novo('#d9333a',5),bi=novo('#eda02e',0,{roughness:.35}),ir=novo('#d9691a',0,{roughness:.12}),li=novo('#8a1f28',5),fi=novo('#2f6fb5',1),me=novo('#d9b25a',3);
    g.add(torno([[0,-.27],[.13,-.26],[.25,-.19],[.3,-.05],[.285,.1],[.225,.24],[.165,.36],[.14,.48]],{n:36,m:30,sz:1.06}),b);for(let f=0;f<5;f++)for(let i=0;i<11;i++){const a=PI+(i-5)*.3+(f%2)*.15,q=[.27,.3,.295,.262,.21][f];g.add(pena(.13,.05),(i+f)%3?b:b2,[Math.sin(a)*q,-.06+f*.09,Math.cos(a)*q*1.06],[-.16*Math.cos(a),0,.16*Math.sin(a)],[1,1,.4])}
    // rabo em leque
    for(let i=0;i<9;i++){const a=(i-4)*.2;g.add(pena(.42-Math.abs(i-4)*.02,.065),i%2?b2:b,[Math.sin(a)*.08,.0,.23],[-2.35,0,0].map((v,j)=>j===2?a*1.5:v),[1,1,.35])}
    const y=.62;g.add(esf(.19,28,22),b,[0,y,0],[0,0,0],[1,1.06,1]);g.add(torno([[.2,-.1],[.21,-.03],[.185,.06],[.16,.12]],{n:28,m:9}),b2,[0,.46,0]);for(let i=0;i<14;i++){const a=i/14*PI*2;g.add(pena(.12,.042),i%2?b:b2,[Math.sin(a)*.165,.5,Math.cos(a)*.165],[-.42*Math.cos(a),0,.42*Math.sin(a)],[1,1,.45])}
    for(const[z,r,h]of[[-.12,.045,.79],[-.05,.058,.835],[.03,.06,.845],[.1,.05,.81],[.15,.035,.76]])g.add(esf(r,14,10),ve,[0,h,z],[0,0,0],[.42,1.25,.95]);g.add(tubo([[0,.75,-.14],[0,.8,-.05],[0,.79,.08],[0,.73,.16]],.03,14,8),ve,[0,0,0],[0,0,0],[.7,1,1]);
    // bico aberto, língua e barbelas
    g.add(torno([[.066,0],[.056,.05],[.034,.105],[.002,.15]],{n:16,m:9,sz:.62}),bi,[0,y+.012,-.165],[-PI/2-.06,0,0]);g.add(torno([[.052,0],[.044,.04],[.024,.08],[.002,.105]],{n:14,m:8,sz:.45}),bi,[0,y-.055,-.158],[-PI/2-.42,0,0]);g.add(esf(.036,10,8),li,[0,y-.025,-.17],[0,0,0],[1,.5,1.3]);g.par(esf(.042,14,10),ve,[.036,y-.14,-.155],[.1,0,0],[.62,1.45,.5]);
    olho(g,id,ir,.1,y+.05,-.125,.052,b,{ang:.5});g.par(esf(.04,10,8),ve,[.145,y-.02,-.085],[0,.9,0],[1,1.2,.4]);
    // lenço azul com medalha de despertador
    g.add(toro(.186,.026,8,30),fi,[0,.4,-.005],[PI/2+.12,0,0]);g.add(cil(.045,.045,.02,20),me,[0,.32,-.245],[PI/2-.25,0,0]);g.add(toro(.045,.007,6,20),fi,[0,.32,-.257],[-.25,0,0]);
    g.fim();
    membros(id,(la,lk,aa,ak,s)=>{la.add(torno([[.04,.1],[.115,.02],[.12,-.09],[.085,-.2],[.05,-.27]],{n:18,m:12}),b);for(let i=0;i<7;i++){const a=i/7*PI*2;la.add(pena(.12,.036),i%2?b:b2,[Math.sin(a)*.07,-.15,Math.cos(a)*.07],[-.12*Math.cos(a),0,.12*Math.sin(a)],[1,1,.5])}la.add(cil(.03,.028,.12,12),M.w,[0,-.3,0]);lk.add(cil(.027,.026,.36,12),M.w,[0,-.17,0]);for(let i=0;i<6;i++)lk.add(toro(.0275,.005,5,14),M.w,[0,-.06-i*.045,0],[PI/2,0,0]);pata(lk,M.w,1);asa(aa,ak,s,b,b2,1)})}
  { // Pintinho: bola de penugem, topete, bico curto, faixa de lutador e braceletes
    const id='pintinho',g=new Monte(GH[id]),b=M.y,b2=M.y2,bi=novo('#f08a2c',0,{roughness:.35}),ir=novo('#2b1a12',0,{roughness:.1}),fx=novo('#d9333a',1),fx2=novo('#a8242c',1),me=novo('#d9b25a',3),es=novo('#2a2f3a',2),bo=novo('#c56a62',5);
    g.add(esf(.33,34,26),b,[0,.02,0],[0,0,0],[1,.98,.98]);g.add(esf(.3,34,26),b,[0,.5,0],[0,0,0],[1.04,.98,1]);for(let i=0;i<64;i++){const t=Math.acos(1-2*(i+.5)/64),p=i*2.39996,c=i%2,q=c?.3:.32,X=Math.sin(t)*Math.cos(p),Y=Math.cos(t),Z=Math.sin(t)*Math.sin(p);if(Z<-.35||(!c&&Y>.6))continue;g.add(cone(.026,.075,5),i%3?b:b2,[X*q*1.02,(c?.5:.02)+Y*q,Z*q],[Z*1.2,0,-X*1.2])}
    for(let i=0;i<4;i++)g.add(tubo([[0,.77,.0],[(i-1.5)*.03,.85,.0+i%2*.02],[(i-1.5)*.07,.9,.05+i*.01]],[.016,.013,.002],7,6),b2);for(let i=0;i<4;i++)g.add(pena(.13,.04),i%2?b:b2,[(i-1.5)*.045,.06,.3],[-2.4,0,(i-1.5)*.3],[1,1,.5]);
    const y=.52;olho(g,id,ir,.125,y+.045,-.245,.062,b,{ang:.35,pup:[1.2,1.2]});g.add(torno([[.07,0],[.058,.04],[.03,.085],[.002,.115]],{n:16,m:9,sz:.62}),bi,[0,y-.03,-.28],[-PI/2-.05,0,0]);g.add(torno([[.055,0],[.04,.04],[.002,.075]],{n:14,m:7,sz:.45}),bi,[0,y-.075,-.275],[-PI/2-.3,0,0]);g.par(esf(.04,10,8),bo,[.205,y-.05,-.2],[0,.8,0],[1,.7,.35]);
    // sobrancelhas bravas e faixa de lutador com nó atrás
    g.par(tubo([[.06,y+.115,-.272],[.12,y+.14,-.25],[.19,y+.16,-.205]],[.014,.013,.005],8,6),es,[0,0,0]);g.add(torno([[.292,-.028],[.303,-.018],[.3,.02],[.288,.03]],{n:36,m:6}),fx,[0,y+.13,0],[.06,0,0],[1.0,1,.965]);g.add(esf(.035,10,8),fx2,[0,y+.115,.295]);for(const s of[-1,1])g.add(tubo([[0,y+.11,.3],[s*.05,y+.04,.37],[s*.1,y-.08,.38],[s*.11,y-.17,.42]],[.012,.026,.03,.02],12,8),fx,[0,0,0],[0,0,0],[1,1,1]);
    // cinturão de campeão
    g.add(torno([[.318,-.17],[.332,-.16],[.33,-.09],[.336,-.08]],{n:36,m:7}),es,[0,.03,0],[0,0,0],[.98,1,.97]);g.add(cil(.085,.085,.03,24),me,[0,-.095,-.315],[PI/2,0,0]);g.add(toro(.066,.008,6,22),fx,[0,-.095,-.332]);g.add(cone(.03,.06,5),fx,[0,-.09,-.33],[0,0,0],[1,1,.4]);
    g.fim();
    membros(id,(la,lk,aa,ak,s)=>{la.add(esf(.1,14,10),b,[0,-.08,0],[0,0,0],[1,1.1,1]);la.add(cil(.036,.034,.24,12),M.w,[0,-.24,0]);lk.add(cil(.034,.032,.36,12),M.w,[0,-.17,0]);lk.add(torno([[.034,-.09],[.05,-.1],[.05,-.17],[.034,-.18]],{n:14,m:6}),fx);pata(lk,M.w,1.25);
      aa.add(torno([[.03,.05],[.1,0],[.115,-.12],[.09,-.27],[.06,-.31]],{n:16,m:10}),b,[0,0,0],[0,0,0],[.7,1,1.1]);ak.add(esf(.09,14,10),b,[0,-.06,0],[0,0,0],[.75,1.2,1.05]);ak.add(torno([[.066,-.08],[.08,-.09],[.08,-.15],[.066,-.16]],{n:18,m:6}),es,[0,0,0],[0,0,0],[.9,1,1.15]);for(let i=0;i<4;i++)ak.add(pena(.15,.036),i%2?b:b2,[0,-.12,(i-1.5)*.042],[(i-1.5)*-.16,0,0],[.6,1,1])})}
  const OMBRO={esquilo:.225,galinha:.29,pintinho:.33,vagalume:.285,parafuso:.4,mare:.236,novela:.232,dobra:.232,mola:.262};
  const mostra=id=>{armL.a.position.x=-OMBRO[id];armR.a.position.x=OMBRO[id];for(const o of[legL,legR,armL,armR])for(const g of[o.a,o.k])for(const h in g.pele)g.pele[h].visible=h===id};
  // todas as malhas de um herói, para o traje recolorir
  const cada=(id,f)=>{GH[id].traverse(o=>o.material&&f(o.material));for(const o of[legL,legR,armL,armR])for(const g of[o.a,o.k])g.pele[id].traverse(o=>o.material&&f(o.material))};
  const vive=(id,t)=>{const f=(t*.31+id.length*.37)%1,g=(t*.31)%4<1&&f>.05&&f<.09,fecha=f<.035||g;if(palpebras[id])palpebras[id].visible=fecha;extra.olhosTurbina.scale.y=fecha?.12:1};
  return{legL,legR,armL,armR,mostra,cada,vive,mao,Monte,extra,novo}}
