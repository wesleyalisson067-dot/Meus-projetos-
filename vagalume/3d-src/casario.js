// Quarteirões de casas baixas das cidades do Nordeste: telha de barro, platibanda pintada, sobrado com loja e laje com caixa-d'água.
import * as T from 'three';import {FUNDO,CELL,rua} from './core.js';
const de=(a,h)=>a[Math.min(a.length-1,Math.floor(h*a.length))];
// Água de telha: a cumeeira corre em x. Os canais e as fiadas saem da medida real de cada telhado.
export function geoTelha(){const v=[],n=[],f=(...p)=>v.push(...p.flat()),a=[-.5,0,-.5],b=[.5,0,-.5],c=[.5,1,0],d=[-.5,1,0],e=[-.5,0,.5],g=[.5,0,.5];f(a,d,c,a,c,b,g,c,d,g,d,e,a,e,d,b,c,g,a,b,g,a,g,e);const q=new T.BufferGeometry();q.setAttribute('position',new T.Float32BufferAttribute(v,3));q.computeVertexNormals();return q}
export function matTelha(G,U){const m=G.registra(new T.MeshStandardMaterial({roughness:.92}));m.onBeforeCompile=q=>{Object.assign(q.uniforms,U);
  q.vertexShader=q.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vT;varying float vA;').replace('#include <begin_vertex>','#include <begin_vertex>\n{vec3 e=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));vT=vec3(position.x*e.x,(1.-position.y)*length(vec2(e.y,e.z*.5)),instanceMatrix[3].x*.7+instanceMatrix[3].z*1.3);vA=abs(normal.x)<.5&&normal.y>0.?1.:0.;}');
  q.fragmentShader=q.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vT;varying float vA;\nfloat th(vec2 p){return fract(sin(dot(p,vec2(12.98,78.23)))*43758.5);}').replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
   if(vA>.5){float u=vT.x/.26,v=vT.y/.38,w=1.-smoothstep(.35,1.1,fwidth(u)+fwidth(v)),c=abs(fract(u)-.5)*2.,r=fract(v),t=th(floor(vec2(u,v))+floor(vT.z));
    diffuseColor.rgb*=mix(.86,(.52+.62*sqrt(max(0.,1.-c*c)))*(.78+.3*smoothstep(0.,.25,r))*(.8+.36*t),w)*(.84+.3*th(floor(vec2(vT.x*.22,vT.y*.3)+vT.z)));}`)};return m}
// Vidro e portas: algumas janelas acendem à noite.
export function matJanela(G,U){const m=G.registra(new T.MeshStandardMaterial({roughness:.3}));m.onBeforeCompile=q=>{Object.assign(q.uniforms,U);
  q.vertexShader=q.vertexShader.replace('#include <common>','#include <common>\nvarying float vH;').replace('#include <begin_vertex>','#include <begin_vertex>\nvH=fract(sin(dot(floor(instanceMatrix[3].xyz*3.),vec3(12.98,78.23,37.7)))*4375.5);');
  q.fragmentShader=q.fragmentShader.replace('#include <common>','#include <common>\nvarying float vH;').replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance+=vec3(1.,.72,.36)*step(vH,.62)*uNight*.95;')};return m}
const PORTA=['#6b4226','#2f5f7a','#7a3328','#3f6a4a','#8a6a3a'],BARRA=['#8a4a3a','#3f6f8f','#6a7a4a','#a8763a','#7a7a78'],TEL=['#955037','#874630','#a05c40','#7d432f','#98583f'];
export function cria({P,arvore,parados,placaL,lampGlow,sombras,tinta}){
  function casa(q,c,cd,far,gr,R,dark,perto){const v=q.vira,{box,cyl,telha,jan}=P,n=c.e*7+Math.round(c.a),r=k=>{const s=Math.sin((c.r*91.7+k*17.3+n)*12.9898)*43758.5453;return s-Math.floor(s)};
    // (a: ao longo da rua, f: profundidade, já para fora da casa)
    const X=(a,f)=>v?c.x+f*c.e:c.x+a,Z=(a,f)=>v?c.z+a:c.z+f*c.e,poe=(o,a,y,f,la,h,lf,cor)=>o.add(X(a,f),y,Z(a,f),v?lf:la,h,v?la:lf,cor),F=FUNDO/2,cor=de(cd.cal,c.r),bar=de(BARRA,r(1)),alt=c.h;
    const parede=c.tipo===1?alt-1.1:alt;poe(box,0,parede/2,0,c.l,parede,FUNDO,cor);
    const tel=(y,f,lf,h)=>telha.add(X(0,f),y,Z(0,f),c.l+.3,h,lf,de(TEL,r(2)),0,v?Math.PI/2:0,0);
    if(c.tipo===0||c.tipo===2)tel(alt-.12,0,FUNDO+1.1,1.75);
    if(c.tipo===1){tel(parede-.05,-.35,FUNDO-.4,1.05);poe(box,0,alt-.62,F-.14,c.l,1.24,.3,cor);poe(box,0,alt+.05,F-.14,c.l+.12,.16,.42,'#f6f1e4');if(r(3)<.55){poe(box,0,alt+.4,F-.14,c.l*.46,.62,.3,cor);poe(box,0,alt+.75,F-.14,c.l*.5,.14,.4,'#f6f1e4')}}
    if(c.tipo===3){poe(box,0,alt+.08,0,c.l+.3,.18,FUNDO+.5,'#c9c3b6');for(const e of[-1,1])poe(box,e*(c.l/2),alt+.5,0,.16,.9,FUNDO,cor);poe(box,0,alt+.5,F,c.l,.9,.16,cor);if(far<=gr+3){const a=(r(4)-.5)*(c.l-2.4);cyl.add(X(a,-2),alt+1.15,Z(a,-2),1.7,1.5,1.7,r(5)<.7?'#2f6fb8':'#8fa3b0');cyl.add(X(a,-2),alt+1.98,Z(a,-2),1.8,.18,1.8,'#265a96')}}
    if(far>gr+3)return;
    // portas, janelas e a loja do térreo; o lado do quintal só ganha uma janela
    const loja=c.tipo===2||(q.d===0&&r(6)<.4),m=Math.max(2,Math.round(c.l/2.3)),pt=Math.floor(r(7)*m),passo=c.l/m,mold='#f3ecdc';
    if(c.tipo!==3||c.andar>1)poe(box,0,.36,F+.03,c.l-.02,.72,.08,bar);
    for(let k=0;k<c.andar;k++){const y=k*3.3;if(!k&&loja){const b=r(8)<.4?1:2,w=(c.l-.7)/b;for(let a=0;a<b;a++){const x=(a-(b-1)/2)*w,ab=r(9+a)<.72;poe(ab?jan:box,x,1.35,F+.05,w-.45,2.6,.1,ab?'#1e2226':'#8d9498');if(ab&&perto){poe(box,x,.55,F+.16,w-1.1,.9,.24,de(['#c94f3a','#e0a93a','#3f8a6a','#3a6f9f'],r(12+a)));for(let z=0;z<3;z++)poe(box,x+(z-1)*(w-1.6)*.32,1.25,F+.18,.42,.5,.3,de(['#e8c35a','#d9623a','#6fae5a','#e9e4d6','#8f5a9a'],r(20+a*3+z)))}}
        const tc=de([cd.aw,'#2f6f8f','#c9992f','#a8382f','#3f7a4f'],r(15));if(perto)for(let z=0;z<5;z++)box.add(X((z-2)*c.l*.19,F+.62),2.95,Z((z-2)*c.l*.19,F+.62),v?1.35:c.l*.19,.06,v?c.l*.19:1.35,z%2?'#f4efe2':tc,v?0:c.e*.34,0,v?-c.e*.34:0);else poe(box,0,2.95,F+.6,c.l*.95,.08,1.3,tc);
        if(perto)placaL(Math.floor(r(16)*16),X(0,F+.14),3.48,Z(0,F+.14),Math.min(3.5,c.l-.8),.72,v?c.e*Math.PI/2:c.e>0?0:Math.PI);continue}
      for(let a=0;a<m;a++){const x=(a-(m-1)/2)*passo,porta=!k&&a===pt;if(porta){poe(box,x,1.12,F+.05,1.02,2.24,.1,de(PORTA,r(30)));if(perto){poe(box,x,2.32,F+.06,1.24,.14,.14,mold);for(const e of[-1,1])poe(box,x+e*.57,1.15,F+.06,.12,2.3,.14,mold);poe(box,x,.09,F+.3,1.2,.18,.6,'#bdb5a6')}}
        else{poe(jan,x,y+1.85,F+.04,.98,1.2,.08,'#26323c');if(perto){poe(box,x,y+2.52,F+.07,1.22,.12,.16,mold);poe(box,x,y+1.2,F+.1,1.26,.1,.22,mold);poe(box,x,y+1.85,F+.07,.07,1.2,.08,mold);if(r(32+a)<.5)for(const e of[-1,1])poe(box,x+e*.78,y+1.85,F+.06,.5,1.24,.07,de(PORTA,r(30)))}else poe(box,x,y+1.2,F+.09,1.2,.1,.18,mold)}
        if(k&&perto&&c.tipo===2&&a===pt){poe(box,x,y+.12,F+.4,1.9,.14,.9,'#c9c3b6');poe(box,x,y+1,F+.82,1.9,.07,.07,dark);for(let z=0;z<5;z++)poe(box,x+(z-2)*.44,y+.6,F+.82,.05,.8,.05,dark)}}}
    if(perto){poe(jan,(r(40)-.5)*2,1.9,-F-.03,1,1,.08,'#26323c');
      if(r(41)<.35){const a=(r(42)-.5)*(c.l-2),y=c.tipo===3?alt+.4:alt+1.1;cyl.add(X(a,1.6),y+.9,Z(a,1.6),.06,2.2,.06,dark);box.add(X(a,1.6),y+1.8,Z(a,1.6),v?.05:1,.05,v?1:.05,dark);box.add(X(a,1.6),y+1.55,Z(a,1.6),v?.05:.7,.05,v?.7:.05,dark)}
      if(r(43)<.3&&c.andar>1)poe(box,c.l*.3,4.1,F+.28,.8,.5,.5,'#dcdcd6');
      // cadeira na calçada, costume de fim de tarde
      if(!loja&&r(44)<.45)for(const e of[-.45,.45]){const a=(pt-(m-1)/2)*passo+(r(45)<.5?1.5:-1.5)+e,cc=r(46)<.5?'#c9483a':'#2f7fa8';poe(box,a,.44,F+.75,.44,.05,.44,cc);poe(box,a,.78,F+.55,.44,.62,.05,cc);for(const g of[-.18,.18])for(const h of[-.18,.18])poe(box,a+g,.22,F+.75+h,.03,.44,.03,'#e4e0d6')}
      if(loja&&r(47)<.6){const a=(r(48)-.5)*(c.l-2),t=de(['#a8231f','#1f2a33','#2f5f9f'],r(49));poe(box,a,.62,F+1.5,.3,.26,1.2,t);poe(box,a,.86,F+1.35,.26,.12,.6,'#17191c');poe(box,a,1,F+1.95,.6,.05,.06,'#2b2f33');for(const e of[-.62,.62])cyl.add(X(a,F+1.5+e),.3,Z(a,F+1.5+e),.6,.12,.6,'#17191c',v?Math.PI/2:0,0,v?0:Math.PI/2)}}}
  return function casario(q,far,gr,R,cd,dark){const{box,cyl,cone,lamp,ball}=P,{cx,cz,vira:v}=q,perto=far<=[1,2,2,3][gr];
    for(const c of q.casas)casa(q,c,cd,far,gr,R,dark,perto);
    if(far<=[3,4,5,6][gr]){const cor=de(['#a5835c','#9a7a54','#b39468'],R(300));box.add(cx,.03,cz,v?9.4:26.6,.05,v?26.6:9.4,cor);
      // quintais: mangueira, coqueiro, muro e varal
      for(let e=0;e<4;e++){const a=(e-1.5)*6.6+(R(310+e)-.5)*2,x=v?cx+(R(315+e)-.5)*3:cx+a,z=v?cz+a:cz+(R(315+e)-.5)*3;if(R(320+e)<.62)arvore(R(325+e)<.35?'palma':'copa',x,0,z,.85+R(330+e)*.35,R(335+e));if(perto&&e){const m=a-3.3;box.add(v?cx:cx+m,.95,v?cz+m:cz,v?9.2:.16,1.9,v?.16:9.2,'#cfc4ae')}}
      if(perto&&R(340)<.6){const y=2;for(let e=0;e<5;e++)box.add(v?cx+2.4:cx-3+e*1.1,y-.4,v?cz-3+e*1.1:cz+2.4,v?.04:.8,.85,v?.8:.04,de(['#f4efe2','#c9626b','#6fa8c4','#e5b13c','#7fae8b'],R(341+e)));cyl.add(v?cx+2.4:cx-.8,y+.05,v?cz-.8:cz+2.4,.03,6,.03,dark,v?Math.PI/2:0,0,v?0:Math.PI/2)}}
    // coqueiros altos e postes: é neles que o fio do Vagalume se prende onde não há prédio
    q.postes?.forEach((p,k)=>{if(k%2){cyl.add(p.x,13.4,p.z,.36,26.8,.36,'#99958b');for(const y of[25.4,8.4]){box.add(p.x,y,p.z,v?.14:2.2,.14,v?2.2:.14,'#8d897f');for(const e of[-.9,.9])cyl.add(p.x+(v?0:e),y+.2,p.z+(v?e:0),.12,.28,.12,'#5a3a30')}lamp.add(p.x,27,p.z,.5,.5,.5,'#ffd34d');lampGlow.add(p.x,27,p.z);box.add(p.x+(p.x>cx?.9:-.9),7.2,p.z,1.9,.12,.24,'#8d897f');lamp.add(p.x+(p.x>cx?1.7:-1.7),7.05,p.z,.6,.14,.3,'#ffe6ae');if(far<=5)lampGlow.add(p.x+(p.x>cx?1.7:-1.7),7,p.z);
        if(perto)for(const e of[-.9,0,.9])cyl.add(v?p.x:p.x+(p.x>cx?-1:1)*0+e,8.6,v?p.z+e:p.z,.035,v?0:.01,.035,dark)}
      else{cyl.add(p.x,12.6,p.z,.46,25.2,.46,'#8f8270');cyl.add(p.x,.5,p.z,1,1,1,'#8a7d6a');for(let a=0,m=far<=4?9:5;a<m;a++){const g=a*6.283/m+R(350+k);cone.add(p.x+Math.cos(g)*1.7,25.4+(a%3)*.25,p.z+Math.sin(g)*1.7,.95,3.9,.3,a%2?'#4f8f44':'#3f7c3a',0,-g,-1.9+(a%3)*.14)}ball.add(p.x,25.1,p.z,1,.8,1,'#6a4f30');lamp.add(p.x,26.3,p.z,.42,.42,.42,'#ffd34d');lampGlow.add(p.x,26.6,p.z)}});
    if(far<=[2,3,4,4][gr]){for(let e=0;e<4;e++){const s=e&1?1:-1,t=(R(90+e)-.5)*18,ox=e<2;if(R(95+e)<.5){const x=ox?cx+t:cx+s*18,z=ox?cz+s*18:cz+t;if(rua(x,z)){parados[R(105+e)<.3?1:0].add(x,0,z,1,1,1,tinta(R(100+e),0),0,ox?Math.PI/2:0);sombras.add(x,.045,z,ox?5.6:2.7,1,ox?2.7:5.6,'#ffffff')}}
        if(R(80+e)<.55){const x=ox?cx+(R(84+e)-.5)*22:cx+s*15.7,z=ox?cz+s*15.7:cz+(R(84+e)-.5)*22,k=.75+R(120+e)*.3;arvore('copa',x,0,z,k,R(125+e));sombras.add(x,.045,z,3.2,1,3.2,'#ffffff')}}}}
}
