// Desenho dos lugares dos biomas: lê a lista de peças de biomas.js e reparte pelos moldes. Um desenho por molde.
import * as T from 'three';
export function cria({P,Pool,G,U,lampGlow,sombras,arvoreReal,liso}){
  // pedra: bloco lascado; no topo nasce neve, areia ou musgo, conforme o bioma
  const h3=(a,b,c)=>{const v=Math.sin(a*91.7+b*47.3+c*73.1)*43758.5;return v-Math.floor(v)};
  let g=new T.BoxGeometry(1,1,1,5,6,5);{const p=g.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),n=h3(Math.round(x*10),Math.round(y*12),Math.round(z*10)),k=1.03-(y+.5)*.07-n*.085;p.setX(i,x*k+(n-.5)*.02);p.setZ(i,z*k);if(Math.abs(y)<.49)p.setY(i,y+(n-.5)*.09)}g=g.toNonIndexed();g.computeVertexNormals()}
  const gc=g.clone();{const p=gc.attributes.position;for(let i=0;i<p.count;i++){const k=1.08-(p.getY(i)+.5)*.24;p.setX(i,p.getX(i)*k);p.setZ(i,p.getZ(i)*k)}gc.computeVertexNormals()}
  const pm=G.registra(new T.MeshStandardMaterial({roughness:.95}));pm.onBeforeCompile=q=>{Object.assign(q.uniforms,U);
    q.vertexShader=q.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vW,vG;').replace('#include <begin_vertex>','#include <begin_vertex>\nvW=(instanceMatrix*vec4(position,1.)).xyz;{vec3 e=vec3(dot(instanceMatrix[0].xyz,instanceMatrix[0].xyz),dot(instanceMatrix[1].xyz,instanceMatrix[1].xyz),dot(instanceMatrix[2].xyz,instanceMatrix[2].xyz));vG=mat3(instanceMatrix)*(normal/e);}');
    q.fragmentShader=q.fragmentShader.replace('#include <common>',`#include <common>
varying vec3 vW,vG;
float ph(vec3 p){return fract(sin(dot(p,vec3(12.98,78.23,37.71)))*43758.5);}
float pn(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(ph(i),ph(i+vec3(1,0,0)),f.x),mix(ph(i+vec3(0,1,0)),ph(i+vec3(1,1,0)),f.x),f.y),mix(mix(ph(i+vec3(0,0,1)),ph(i+vec3(1,0,1)),f.x),mix(ph(i+vec3(0,1,1)),ph(i+1.),f.x),f.y),f.z);}`)
    .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
{vec3 N=normalize(vG);float a=pn(vW*vec3(.35,.5,.35)),b=pn(vW*vec3(1.7,2.6,1.7)),c=pn(vW*6.),r=a*.5+b*.33+c*.17,alto=N.y+(b-.5)*.5;
 diffuseColor.rgb*=.5+.95*r;float veio=pn(vec3((vW.x+vW.z)*.9+a*2.,vW.y*.22,(vW.x-vW.z)*.9));diffuseColor.rgb*=.82+.3*smoothstep(.3,.6,veio);
 if(uBio>2.5&&uBio<3.5){float s=sin(vW.y*1.9+a*5.)*.5+.5;diffuseColor.rgb=mix(diffuseColor.rgb*vec3(1.02,.82,.7),diffuseColor.rgb*vec3(1.12,1.04,.94)+vec3(.02,.015,.01),smoothstep(.35,.75,s));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.42,.23,.13)*(.75+.5*r),smoothstep(.6,.85,alto)*.7);}
 else if(uBio>1.5&&uBio<2.5){float n=smoothstep(.36,.56,N.y+(a-.5)*.7+(b-.5)*.16+smoothstep(16.,56.,vW.y)*.42);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.84,.89,.96)*(.9+.12*c),n);roughnessFactor=mix(roughnessFactor,.7,n);}
 else if(uBio>3.5){float n=smoothstep(.3,.62,alto+(a-.6)*.7);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.045,.095,.02)*(.6+.9*r),n);}}`);
    if(!/uniform float uBio/.test(q.fragmentShader))q.fragmentShader='uniform float uBio;\n'+q.fragmentShader};
  // água que ondula; na vertical, escorre
  const am=G.registra(new T.MeshStandardMaterial({roughness:.12,metalness:.05}));am.onBeforeCompile=q=>{Object.assign(q.uniforms,U);
    q.vertexShader=q.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vW;varying float vQ;').replace('#include <begin_vertex>','#include <begin_vertex>\nvW=(instanceMatrix*vec4(position,1.)).xyz;vQ=step(2.,length(instanceMatrix[1].xyz));');
    q.fragmentShader=q.fragmentShader.replace('#include <common>',`#include <common>
varying vec3 vW;varying float vQ;
float ah(vec2 p){return fract(sin(dot(p,vec2(12.98,78.23)))*43758.5);}float an(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(ah(i),ah(i+vec2(1,0)),f.x),mix(ah(i+vec2(0,1)),ah(i+1.),f.x),f.y);}`)
    .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
if(vQ>.5){float f=an(vec2((vW.x+vW.z)*2.6,vW.y*.42+uTime*3.2)),k=an(vec2((vW.x+vW.z)*6.,vW.y*.9+uTime*5.));diffuseColor.rgb*=.62+.75*f*k+.25*f;roughnessFactor=.45;}
else{float f=an(vW.xz*.9+uTime*.25),k=an(vW.xz*2.3-uTime*.4);diffuseColor.rgb*=.72+.55*f*k+.2*k;}`);};
  P.pedra=new Pool(g,1800,pm);P.cume=new Pool(gc,360,pm);P.cl=new Pool(new T.CylinderGeometry(.5,.5,1,24),1600);P.agua=new Pool(new T.CylinderGeometry(.5,.5,1,28),260,am,false);P.queda=new Pool(new T.BoxGeometry(1,1,1),120,am,false);
  P.gelo=new Pool(new T.CylinderGeometry(.5,.5,1,28),300,liso({r:.16}),false);P.aro=new Pool(new T.TorusGeometry(.5,.012,5,36),260);P.cupula=new Pool(new T.SphereGeometry(.5,22,9,0,Math.PI*2,0,Math.PI/2).scale(1,2,1),260);
  const M={caixa:P.box,cil:P.cyl,cone:P.cone,bola:P.ball,nuvem:P.ball,jan:P.jan,telha:P.telha,pedra:P.pedra,cume:P.cume,cl:P.cl,agua:P.agua,queda:P.queda,gelo:P.gelo,aro:P.aro,cupula:P.cupula};
  return(q,far,gr,tronco,palma)=>{const{cx,cz}=q,corta=[1,0,0,0][gr];
    for(const p of q.pecas){if(!p.g||(p.n&&p.n<9&&far>p.n-corta))continue;const x=cx+p.x,z=cz+p.z;
      if(p.g==='casca'&&p.s){tronco(p);continue}
      if(p.g==='palma'){palma(x,p.y,z,p.w,p.r);sombras.add(x,.05,z,4,1,4,'#ffffff');continue}
      if(p.g==='arv'){arvoreReal(x,p.y,z,p.w,p.c,p.r);continue}
      if(p.g==='luz'){P.lamp.add(x,p.y,z,p.w,p.h,p.d,p.c);if(far<=6)lampGlow.add(x,p.y,z);continue}
      (M[p.g]||P.cl).add(x,p.y,z,p.w,p.h,p.d,p.c,p.rx||0,p.ry||0,p.rz||0)}}}
