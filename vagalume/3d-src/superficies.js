// Pintura dos carros e palmeiras: detalhes calculados na medida da própria peça, sem imagem extra.
import * as T from 'three';import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {registra,TEXG,TRI} from './grafico.js';
export function pintura(U){const m=registra(new T.MeshStandardMaterial({vertexColors:true,roughness:.3,metalness:.12}));m.onBeforeCompile=q=>{Object.assign(q.uniforms,U);
 q.vertexShader=q.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vL,vNl,vC0,vWp;').replace('#include <project_vertex>','#include <project_vertex>\nvL=position;vNl=normal;vC0=color;vWp=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz;');
 q.fragmentShader=q.fragmentShader.replace('#include <common>',`#include <common>
 varying vec3 vL,vNl,vC0,vWp;uniform float uBio;${TEXG}${TRI}
 float li(float d,float w,float p){return 1.-smoothstep(w,w+p,abs(d));}`).replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
 if(uBio<.5||uBio>1.5&&uBio<2.5){vec3 N=normalize(vNl),a=abs(N);float pw=length(fwidth(vL))*.6+.0015,per=1.-smoothstep(.02,.09,pw),lum=max(vC0.r,max(vC0.g,vC0.b)),y=vL.y,z=vL.z,x=abs(vL.x);
  bool lata=lum>.9&&min(vC0.r,vC0.b)>.9;float zr=z<0.?z+1.32:z-1.34,rr=length(vec2(zr,y-.335));
  if(!lata)diffuseColor.rgb=vC0; // a tinta só pinta a lataria
  if(vC0.r>.95&&!lata)totalEmissiveRadiance+=vec3(1.,.9,.7)*(.06+1.6*uNight);if(vC0.r>.35&&vC0.g<.05)totalEmissiveRadiance+=vec3(.9,.03,.01)*(.10+1.3*uNight);
  if(lata){vec3 c=diffuseColor.rgb;float lado=step(.75,a.x),cima=step(.6,a.y);
   // portas, capô, porta-malas, caixa de roda, maçanetas e friso
   float s=0.;s=max(s,lado*step(.44,y)*step(y,1.02)*max(max(li(z+.92,.007,pw),li(z-.16,.007,pw)),li(z-1.02,.007,pw)*step(rr,9.)));s=max(s,lado*li(y-.45,.006,pw)*step(-.92,z)*step(z,1.02));
   s=max(s,cima*step(z,-.95)*max(li(x-.70,.006,pw),li(z+2.02,.008,pw)*step(x,.70)));s=max(s,cima*step(1.3,z)*li(x-.66,.006,pw));
   c*=1.-.72*s*per;c+=c*.5*lado*li(y-.80,.012,pw)*per*step(rr,9.);
   float ma=lado*step(abs(y-.865),.018)*max(step(abs(z+.02),.085),step(abs(z-.86),.085));c=mix(c,vec3(.32),ma*per);
   float arco=lado*(1.-smoothstep(.485,.485+pw,rr));c=mix(c,vec3(.012),arco);
   // grade e entradas de ar na frente
   if(N.z<-.55&&y>.46&&y<.79&&x<.46)c=mix(c,vec3(.015)+.10*step(.55,fract(y*22.)),.95);
   if(N.z>.55&&y<.52)c*=.35;
   float po=smoothstep(.78,.36,y);c=mix(c,vec3(.13,.105,.075),po*.42*(.55+.45*sin(vL.z*9.+vL.y*31.)*.5+.2));
   diffuseColor.rgb=c;roughnessFactor=mix(.20,.75,max(po*.8,arco));metalnessFactor=.18*(1.-arco);}
  else if(lum<.02&&y>.9){roughnessFactor=.04;metalnessFactor=0.;diffuseColor.rgb=vec3(.010,.013,.016)+vec3(.05,.06,.065)*smoothstep(1.0,1.45,y);}
  else if(lum>.25&&rr<.23&&x>.85){float g=atan(y-.335,zr),r=abs(fract(g/6.2832*5.)-.5);float raio=smoothstep(.30,.24,r)*step(.05,rr)*step(rr,.185);diffuseColor.rgb=mix(vec3(.42,.44,.46),vec3(.02),raio*per);roughnessFactor=.25;metalnessFactor=.6;}
  else if(vC0.r>.95&&vC0.b<.9)diffuseColor.rgb*=.75+.35*step(.35,fract(vL.x*16.));
  // o céu e a rua refletidos na lataria e no vidro
  vec3 V=normalize(vWp-cameraPosition),R=reflect(V,normalize((vec4(normal,0.)*viewMatrix).xyz));float fr=pow(1.-clamp(dot(-V,normalize((vec4(normal,0.)*viewMatrix).xyz)),0.,1.),4.),k=lata?.05+.5*fr:(lum<.02&&y>.9)?.16+.75*fr:0.;
  if(k>0.){float ho=smoothstep(-.02,.16,R.y);vec3 re=mix(uLow*.10,ceu(vec3(R.x,max(R.y,0.),R.z)),ho);re*=.45+.55*smoothstep(.10,.42,R.y+.05*sin(atan(R.z,R.x)*23.));totalEmissiveRadiance+=re*k*(1.-.6*uNight);}}
 else{float l=materia(diffuseColor.rgb);vec3 n0=normal;veste(vL,vNl,l,l==14.?1.1:.8,diffuseColor.rgb,roughnessFactor,n0);roughnessFactor=max(roughnessFactor,.6);if(l==14.)diffuseColor.rgb*=mix(1.,.55,smoothstep(.42,.5,abs(fract(vL.x*5.)-.5)));}`)};return m}
/* ---------- palmeira ---------- */
// copa: doze folhas curvas com folíolos recortados; tronco com anéis
export function palmeiraGeo(){const P=[],N=[],UV=[],C=[],I=[];let s=77;const r=()=>(s=(s*16807)%2147483647)/2147483647,v=new T.Vector3();
 for(let f=0;f<13;f++){const g=f*2.399+r()*.3,sob=f<5?.95:f<10?.45:.02,L=2.7+r()*.7,cg=Math.cos(g),sg=Math.sin(g),n0=P.length/3,Q=5,cl=.72+r()*.42;let x=0,y=0,an=sob;
  for(let i=0;i<=Q;i++){const u=i/Q,w=.62*Math.pow(Math.sin(Math.PI*Math.min(1,.06+u*.94)),.6)+.02,vi=.32*w;for(const e of[-1,0,1]){v.set(x*cg-e*w*sg,y-(e?vi:0),x*sg+e*w*cg);P.push(v.x,v.y,v.z);const ny=Math.cos(an),nx=-Math.sin(an);N.push(nx*cg-e*.45*-sg*-1,ny,nx*sg+e*.45*cg);UV.push(u,e);const k=cl*(.72+.4*u);C.push(k,k,k*.9)}
   if(i<Q)for(const o of[0,1]){const a=n0+i*3+o;I.push(a,a+3,a+1,a+1,a+3,a+4)}
   x+=Math.cos(an)*L/Q;y+=Math.sin(an)*L/Q;an-=(1.5+sob*.55)/Q}}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('normal',new T.Float32BufferAttribute(N,3));g.setAttribute('uv',new T.Float32BufferAttribute(UV,2));g.setAttribute('color',new T.Float32BufferAttribute(C,3));g.setIndex(I);
 const pt=[];for(let i=0;i<=14;i++){const u=i/14,b=i%2?1:.86;pt.push(new T.Vector2((.5+.34*Math.pow(1-u,6)-.12*u)*b,u))}const t=new T.LatheGeometry(pt,7),p=t.attributes.position,c=new Float32Array(p.count*3);for(let i=0;i<p.count;i++){const k=(Math.round(p.getY(i)*14)%2?1.12:.62);c.set([k,k*.97,k*.92],i*3)}t.setAttribute('color',new T.BufferAttribute(c,3));t.deleteAttribute('uv');
 const co=[];for(let i=0;i<5;i++){const a=i*1.256;co.push(new T.IcosahedronGeometry(.19,0).translate(Math.cos(a)*.24,-.2-(i%2)*.1,Math.sin(a)*.24))}
 return{copa:g,tronco:t,coco:mergeGeometries(co)}}
export function folhaPalma(U){const m=registra(new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.55}));m.defines.USE_UV='';m.onBeforeCompile=q=>{Object.assign(q.uniforms,U);
 q.fragmentShader=q.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
 {float av=abs(vUv.y),u=vUv.x,f=u*26.-av*2.6,p=fwidth(f),t=abs(fract(f)-.5)*2.,lim=mix(.86,.30,av*av);if(p<.9&&av>.07&&t>lim)discard;if(p>=.9&&av>.86)discard;
  diffuseColor.rgb*=mix(1.,.62+.5*(1.-t),1.-smoothstep(.2,.9,p));if(av<.07)diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.30,.27,.08),.7);diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(1.7,1.25,.5),smoothstep(.72,1.,u)*.55);}`)
 .replace('#include <emissivemap_fragment>','totalEmissiveRadiance+=diffuseColor.rgb*uSolC*pow(max(dot(normalize(vFogP),uSun),0.),3.)*.3;')};return m}
