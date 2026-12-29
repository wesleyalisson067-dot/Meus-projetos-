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
        if(k&&perto&&(c.tipo===2&&a===pt||cd.est==='bahia'&&r(50+k)<.6)){poe(box,x,y+.12,F+.4,1.9,.14,.9,'#c9c3b6');poe(box,x,y+1,F+.82,1.9,.07,.07,dark);for(let z=0;z<5;z++)poe(box,x+(z-2)*.44,y+.6,F+.82,.05,.8,.05,dark)}}}
    if(perto){poe(jan,(r(40)-.5)*2,1.9,-F-.03,1,1,.08,'#26323c');
      if(r(41)<.35){const a=(r(42)-.5)*(c.l-2),y=c.tipo===3?alt+.4:alt+1.1;cyl.add(X(a,1.6),y+.9,Z(a,1.6),.06,2.2,.06,dark);box.add(X(a,1.6),y+1.8,Z(a,1.6),v?.05:1,.05,v?1:.05,dark);box.add(X(a,1.6),y+1.55,Z(a,1.6),v?.05:.7,.05,v?.7:.05,dark)}
      if(r(43)<.3&&c.andar>1)poe(box,c.l*.3,4.1,F+.28,.8,.5,.5,'#dcdcd6');
      // cadeira na calçada, costume de fim de tarde
      if(!loja&&r(44)<.45)for(const e of[-.45,.45]){const a=(pt-(m-1)/2)*passo+(r(45)<.5?1.5:-1.5)+e,cc=r(46)<.5?'#c9483a':'#2f7fa8';poe(box,a,.44,F+.75,.44,.05,.44,cc);poe(box,a,.78,F+.55,.44,.62,.05,cc);for(const g of[-.18,.18])for(const h of[-.18,.18])poe(box,a+g,.22,F+.75+h,.03,.44,.03,'#e4e0d6')}
      if(loja&&r(47)<.6){const a=(r(48)-.5)*(c.l-2),t=de(['#a8231f','#1f2a33','#2f5f9f'],r(49));poe(box,a,.62,F+1.5,.3,.26,1.2,t);poe(box,a,.86,F+1.35,.26,.12,.6,'#17191c');poe(box,a,1,F+1.95,.6,.05,.06,'#2b2f33');for(const e of[-.62,.62])cyl.add(X(a,F+1.5+e),.3,Z(a,F+1.5+e),.6,.12,.6,'#17191c',v?Math.PI/2:0,0,v?0:Math.PI/2)}}}
  // Casas com fachada de prédio (Nova York, Paris, Londres e Neônia) e as lâminas de Brasília.
  function fachadaCasa(q,c,cd,far,gr,dark,perto,bloco){const v=q.vira,{box,cyl,telha,jan,cone,lamp,ball}=P,n=c.e*7+Math.round(c.a),r=k=>{const s=Math.sin((c.r*91.7+k*17.3+n)*12.9898)*43758.5453;return s-Math.floor(s)},F=c.F/2,H=c.h,est=cd.est,
    X=(a,f)=>v?c.x+f*c.e:c.x+a,Z=(a,f)=>v?c.z+a:c.z+f*c.e,poe=(o,a,y,f,la,h,lf,cor)=>o.add(X(a,f),y,Z(a,f),v?lf:la,h,v?la:lf,cor),pau=(o,a,y,f,d,h,cor)=>o.add(X(a,f),y,Z(a,f),d,h,d,cor),cor=de(cd.cal,c.r),hx=v?F:c.l/2,hz=v?c.l/2:F;
    if(est==='superquadra'){const claro=de(cd.cal,c.r),det=de(['#8fb0b8','#c9a878','#7f9a84','#a8b4bc'],r(1));poe(box,0,3.3+9.3,0,c.l,18.6,c.F,claro);poe(box,0,H+.04,0,c.l-.8,.12,c.F-.8,'#85898a');poe(box,0,H+.5,0,c.l*.5,1.2,4,'#b4b8b6');
      for(const a of[-7.4,7.4])poe(box,a,1.65,0,3.2,3.3,c.F*.36,det);if(far>gr+3)return;
      for(let k=0;k<6;k++){const y=3.3+k*3.1;if(perto)for(let a=0;a<8;a++)poe(jan,(a-3.5)*3.24,y+1.75,F+.04,2.9,1.5,.08,'#2a3a44');else poe(jan,0,y+1.75,F+.04,c.l-.8,1.5,.08,'#2a3a44');poe(box,0,y+.5,F+.12,c.l,.9,.22,k%2?det:claro);poe(box,0,y+1.6,-F-.06,c.l-1,1.9,.12,k%2?'#cfd3cc':'#bfc6c0')}
      if(perto){for(let k=0;k<6;k++)for(let a=0;a<13;a++)poe(box,(a-6)*2,3.3+k*3.1+1.6,-F-.14,.14,1.9,.1,'#8f9690');for(let a=0;a<6;a++)for(const f of[-1,1])pau(cyl,(a-2.5)*4.9,1.65,f*(F-1),.6,3.3,'#d9dcd8')}
      return}
    const st=est==='brownstone'?[r(2)<.7?1:0,r(3)<.8?0:2]:est==='paris'?[1,2]:est==='londres'?[r(2)<.6?1:0,r(3)<.8?0:2]:[2,4];
    bloco({cx:c.x,cz:c.z,hx,hz},0,H,cor,st[0],st[1],c.r);
    if(est==='londres'){telha.add(X(0,0),H-.1,Z(0,0),c.l+.1,1.75,c.F+.5,'#4d565e',0,v?Math.PI/2:0,0);poe(box,c.l/2-.3,H+1.4,1.2,.7,2.6,1.8,'#8a5a48');if(perto)for(let k=0;k<4;k++)pau(cyl,c.l/2-.3,H+3,.6+k*.42,.24,.7,'#b5683f')}
    if(est==='brownstone'){poe(box,0,H-.25,F+.22,c.l,.7,.5,de(['#4a3a30','#5b4a3c','#3a4a44'],r(4)));if(r(5)<.12){const a=0;for(const x of[-.7,.7])for(const z of[-3.7,-2.3])pau(cyl,x,H+1,z,.12,2,'#4a3a2c');pau(cyl,a,H+3.1,-3,2.3,2.4,'#8a5f3e');pau(cone,a,H+4.8,-3,2.7,1.1,'#5a4032')}}
    if(est==='neonia'){const nz=de(['#46f0ff','#ff5fd2','#ffd34d','#7dffb0'],r(4));poe(P.placa,0,H-.15,F+.08,c.l-.3,.16,.12,nz);if(far<=gr+3){poe(P.placa,-c.l/2+.15,H/2,F+.08,.1,H-1,.1,nz);for(let k=0;k<3;k++){const x=(k-1)*c.l*.28;ball.add(X(x,-1),H+.5,Z(x,-1),1.5,1.3,1.5,de(['#5fd0a0','#ff9fe0','#6fa8ff'],r(6+k)))}}}
    if(far>gr+2)return;const loja=c.l/2>3.2,m=Math.max(2,Math.round(c.l/2));
    if(est==='paris'){for(let k=0;k<c.andar+1;k++)if(k===0||k===c.andar-1){const y=5.7+k*3.8;poe(box,0,y,F+.3,c.l-.7,.12,.6,'#cfc2a0');if(perto){poe(box,0,y+.95,F+.56,c.l-.7,.06,.06,'#22262b');for(let a=0;a<Math.round(c.l*2.4);a++)poe(box,(a+.5)/2.4-c.l/2+.2>c.l/2-.4?0:(a+.5)/2.4-c.l/2+.2,y+.5,F+.56,.045,.9,.045,'#22262b')}}
      for(const e of[-1,1])if(r(8+e)<.7){poe(box,e*(c.l/2-.45),H+.9,0,.7,1.9,2.6,'#d2c4a0');if(perto)for(let k=0;k<4;k++)pau(cyl,e*(c.l/2-.45),H+2.1,(k-1.5)*.6,.26,.6,'#b5683f')}
      if(loja){const t=de(['#7a1f2b','#1f4a3a','#22406a','#a86a1f','#3a2a4a'],r(10));poe(box,0,4,F+.8,c.l-1,.12,1.6,t);poe(box,0,3.72,F+1.58,c.l-1,.5,.06,t);if(perto&&r(11)<.6)for(let k=0;k<3;k++){const x=(k-1)*2.3;pau(cyl,x,.75,F+1.9,.75,.05,'#e9e2d0');pau(cyl,x,.38,F+1.9,.08,.75,'#22262b');for(const e of[-.62,.62]){poe(box,x+e,.48,F+1.9,.4,.05,.4,'#8a5a36');poe(box,x+e*1.3,.8,F+1.9,.05,.6,.4,'#8a5a36')}}}return}
    if(est==='neonia'){if(perto){placaL(Math.floor(r(16)*16),X(0,F+.16),4.6,Z(0,F+.16),Math.min(3.6,c.l-.8),.8,v?c.e*Math.PI/2:c.e>0?0:Math.PI);poe(box,0,3.9,F+.7,c.l-.6,.1,1.4,'#6d6a9c')}return}
    // térreo de Nova York e Londres: escada, porta colorida e janelas
    if(!loja){const pt=(r(12)<.5?-1:1)*(c.l/2-1.1),ny=est==='brownstone',y0=ny?1.1:.35,pc=de(ny?['#3a2418','#6a2f24','#24403a','#1f2f4a']:['#a8231f','#1f3f6a','#1f4a34','#17191c','#d9b23a','#6a3f7a'],r(13));
      poe(box,pt,y0+1.2,F+.08,1.1,2.4,.16,pc);poe(box,pt,y0+2.75,F+.09,1.1,.5,.12,'#cfe0e6');for(const e of[-1,1])poe(box,pt+e*.72,y0+1.4,F+.2,.22,2.9,.3,'#efe9da');poe(box,pt,y0+3.1,F+.35,1.9,.26,.7,'#efe9da');
      for(let k=0;k<(ny?5:2);k++)poe(box,pt,(ny?1.1:.35)*(1-k/(ny?5:2))/2,F+.35+k*.32,1.5,(ny?1.1:.35)*(1-k/(ny?5:2)),.34,'#a89a86');if(ny&&perto)for(const e of[-.8,.8])poe(box,pt+e,1.35,F+.9,.06,.9,1.5,'#22262b');
      const x=-Math.sign(pt)*(c.l/2-1.7);if(!ny&&r(14)<.65){poe(box,x,2,F+.45,2.3,3.4,.9,'#efe9da');poe(jan,x,2.3,F+.92,1.8,1.9,.08,'#26323c');for(const e of[-1,1])poe(jan,x+e*1.16,2.3,F+.45,.06,1.9,.55,'#26323c');poe(box,x,3.85,F+.5,2.6,.3,1.1,'#d9d2c0')}else{poe(jan,x,2.6,F+.05,1.5,2,.1,'#26323c');poe(box,x,1.5,F+.14,1.9,.16,.3,'#efe9da');poe(box,x,3.7,F+.12,1.9,.24,.26,'#efe9da')}
      if(perto&&!ny)for(let k=0;k<Math.round(c.l*2);k++){const a=k/2-c.l/2+.25;if(Math.abs(a-pt)>.9)poe(box,a,.5,F+1.5,.05,1,.05,'#17191c')}
      if(ny&&c.andar>0&&r(15)<.42)for(let k=0;k<c.andar+1&&k<3;k++){const y=5.5+k*3.8,x=-pt*.35;poe(box,x,y,F+.55,2.6,.08,1.1,'#2b2422');if(perto){for(const h of[.5,.95])poe(box,x,y+h,F+1.08,2.6,.05,.05,'#2b2422');for(const e of[-1,1])poe(box,x+e*1.28,y+.5,F+.55,.05,.95,1.1,'#2b2422');if(k)for(let s=0;s<7;s++)poe(box,x-.9+s*.28,y-3.5+s*.52,F+.75,.3,.05,.5,'#2b2422')}}}
    else if(perto){placaL(Math.floor(r(16)*16),X(0,F+.16),4.55,Z(0,F+.16),Math.min(3.6,c.l-.8),.7,v?c.e*Math.PI/2:c.e>0?0:Math.PI)}}
  // Sobradinho japonês: telhado escuro, janela de correr, varanda, pano na porta e máquina de bebidas.
  function casaJp(q,c,cd,far,gr,dark,perto){const v=q.vira,{box,cyl,telha,jan,lamp}=P,n=c.e*7+Math.round(c.a),r=k=>{const s=Math.sin((c.r*91.7+k*17.3+n)*12.9898)*43758.5453;return s-Math.floor(s)},F=c.F/2,H=c.h,X=(a,f)=>v?c.x+f*c.e:c.x+a,Z=(a,f)=>v?c.z+a:c.z+f*c.e,poe=(o,a,y,f,la,h,lf,cor)=>o.add(X(a,f),y,Z(a,f),v?lf:la,h,v?la:lf,cor),cor=de(cd.cal,c.r);
    poe(box,0,H/2,0,c.l,H,c.F,cor);const tc=de(['#3a444c','#46505a','#39424a','#5a4a44'],r(1));if(c.tipo===0)telha.add(X(0,0),H-.1,Z(0,0),c.l+.5,1.75,c.F+1.3,tc,0,v?Math.PI/2:0,0);else{poe(box,0,H+.35,F-.1,c.l,.7,.2,cor);poe(box,0,H+.35,-F+.1,c.l,.7,.2,cor);if(far<=gr+3){poe(box,(r(2)-.5)*c.l*.4,H+.6,-1,1.2,1.1,.7,'#d9dcd8');poe(box,(r(3)-.5)*c.l*.4,H+.9,1.2,1.8,1.6,1.8,'#b8bcc0')}}
    if(far>gr+3)return;const loja=r(4)<(q.d===2?.35:.7);
    for(let k=0;k<c.andar;k++){const y=k*3;if(k&&far<=gr+2)telha.add(X(0,F+.1),y+.05,Z(0,F+.1),c.l+.2,.5,1.3,tc,0,v?Math.PI/2:0,0);
      if(!k&&loja){poe(jan,0,1.3,F+.04,c.l-.9,2.3,.08,'#2c343a');const p=de(['#22406a','#a8231f','#2f5a3a','#5a2f4a','#c9742f'],r(5));if(perto){for(let a=0;a<4;a++)poe(box,(a-1.5)*c.l*.15,2.2,F+.16,c.l*.14,.7,.05,p);for(let a=0;a<4;a++)poe(jan,(a-1.5)*c.l*.2,1.3,F+.09,.06,2.3,.06,'#8a6a4a')}poe(box,0,2.85,F+.35,c.l*.96,.42,.7,p);if(r(6)<.75){const e=c.l/2-.3;poe(P.placa,e,H*.55+1,F+.55,.14,Math.min(4.4,H*.6),.9,de(['#ff4f6a','#f4f1e8','#37b8ff','#ffd13d','#6cf08a'],r(7)))}}
      else{poe(jan,-.2,y+1.6,F+.04,c.l*.62,1.4,.08,'#2c343a');if(perto){for(let a=-1;a<2;a++)poe(box,-.2+a*c.l*.2,y+1.6,F+.09,.07,1.4,.06,'#6a5440');if(!k)poe(box,c.l*.38,1.1,F+.05,.9,2.2,.1,'#5a4232');if(k){poe(box,-.2,y+.55,F+.5,c.l*.7,.9,.08,'#d6d2c6');poe(box,-.2,y+.12,F+.3,c.l*.7,.12,.6,'#b8b4a8');if(r(20+k)<.5)for(let a=0;a<4;a++)poe(box,-c.l*.22+a*.55,y+1.5,F+.42,.42,.7,.04,de(['#f4efe2','#8fb0d0','#e5b8b0'],r(22+a)))}}}}
    if(perto){if(r(8)<.3){const a=c.l/2-.7,cc=de(['#d83a34','#2f6fd0','#f0f2f0'],r(9));poe(box,a,.95,F+.5,1,1.9,.75,cc);poe(P.placa,a,1.3,F+.89,.8,.8,.04,'#dff4ff');for(let k=0;k<4;k++)poe(box,a-.3+k*.2,1.3,F+.92,.12,.36,.03,de(['#e8453f','#3fa66b','#f2c53d','#8a4a2f'],r(30+k)))}
      if(r(10)<.5)poe(box,-c.l/2+.6,.6,F+.45,.8,.6,.35,'#dfe2de');for(let k=0;k<3;k++)if(r(40+k)<.5){const a=(k-1)*.7-c.l*.1;cyl.add(X(a,F+.45),.2,Z(a,F+.45),.4,.4,.4,'#9a5a3e');P.ball.add(X(a,F+.45),.65,Z(a,F+.45),.6,.7,.6,'#4f7f42')}}}
  const PATIO={brownstone:'#6f7566',paris:'#a89c84',londres:'#5f7a48',neonia:'#3f4468',toquio:'#8a877e',superquadra:'#6a8a48'};
  function cidadeDe(q,far,gr,R,cd,dark,bloco){const{box,cyl,lamp}=P,{cx,cz,vira:v}=q,perto=far<=[1,2,2,3][gr],est=cd.est,fundo=q.casas[0].F,vao=26.8-fundo*2;
    for(const c of q.casas)est==='toquio'?casaJp(q,c,cd,far,gr,dark,perto):fachadaCasa(q,c,cd,far,gr,dark,perto,bloco);
    if(far<=[3,4,5,6][gr]){const sq=est==='superquadra';box.add(cx,.03,cz,sq?33:v?vao:26.6,.05,sq?33:v?26.6:vao,PATIO[est]);if(sq)box.add(cx,.05,cz,v?2:33,.05,v?33:2,'#c9c2b0');
      const tipo=est==='superquadra'?(R(309)<.5?'ipe':'copa'):cd.arv;for(let e=0;e<4;e++)if(R(320+e)<(sq?.95:.6)){const a=(e-1.5)*6.6+(R(310+e)-.5)*2;arvore(tipo,v?cx+(R(315+e)-.5)*3:cx+a,0,v?cz+a:cz+(R(315+e)-.5)*3,.7+R(330+e)*.35,R(335+e))}
      if(perto&&!sq)for(let e=0;e<4;e++){const m=(e-1.5)*6.6+3.3;box.add(v?cx:cx+m,.8,v?cz+m:cz,v?vao:.14,1.6,v?.14:vao,est==='londres'||est==='brownstone'?'#8a6452':'#a89c88')}}
    // postes altos nas duas esquinas: ali o fio do Vagalume se prende
    const cp=est==='toquio'?'#a5a298':'#2e343a';q.postes?.forEach(p=>{const s=p.x>cx?1:-1,t=p.z>cz?1:-1;cyl.add(p.x,13.4,p.z,.34,26.8,.34,cp);cyl.add(p.x,.6,p.z,.8,1.2,.8,cp);lamp.add(p.x,27,p.z,.5,.5,.5,'#ffd34d');lampGlow.add(p.x,27,p.z);box.add(p.x+s*.9,7.2,p.z,1.9,.12,.2,cp);lamp.add(p.x+s*1.7,7.05,p.z,.6,.14,.3,'#ffe6ae');if(far<=5)lampGlow.add(p.x+s*1.7,7,p.z);
      if(est==='toquio'&&far<=gr+3){for(const y of[9,10.4]){box.add(p.x,y,p.z,v?.14:2,.14,v?2:.14,cp);if(perto)for(const e of[-.8,0,.8])cyl.add(v?p.x+e*0+.0:p.x-s*15.4,y+.15,v?p.z-t*15.4:p.z+e,.035,30.8,.035,'#17191c',v?Math.PI/2:0,0,v?0:Math.PI/2)}cyl.add(p.x-s*.5,8,p.z,.6,1.2,.6,'#8a8d90')}});
    rua_(q,far,gr,R,est==='superquadra'?'ipe':cd.arv)}
  // carros parados e árvores da calçada
  function rua_(q,far,gr,R,tipo){const{cx,cz}=q;if(far<=[2,3,4,4][gr])for(let e=0;e<4;e++){const s=e&1?1:-1,t=(R(90+e)-.5)*18,ox=e<2;if(R(95+e)<.6){const x=ox?cx+t:cx+s*18,z=ox?cz+s*18:cz+t;if(rua(x,z)){parados[0].add(x,0,z,1,1,1,tinta(R(100+e),0),0,ox?Math.PI/2:0);sombras.add(x,.045,z,ox?5.6:2.7,1,ox?2.7:5.6,'#ffffff')}}
      if(R(80+e)<.6){const x=ox?cx+(R(84+e)-.5)*22:cx+s*15.7,z=ox?cz+s*15.7:cz+(R(84+e)-.5)*22,k=.7+R(120+e)*.3;arvore(tipo,x,0,z,k,R(125+e));sombras.add(x,.045,z,3.2,1,3.2,'#ffffff')}}}
  return function casario(q,far,gr,R,cd,dark,bloco){if(cd.est&&!['carioca','paulista','bahia'].includes(cd.est)){cidadeDe(q,far,gr,R,cd,dark,bloco);return}
const{box,cyl,cone,lamp,ball}=P,{cx,cz,vira:v}=q,perto=far<=[1,2,2,3][gr];
    for(const c of q.casas)casa(q,c,cd,far,gr,R,dark,perto);
    if(far<=[3,4,5,6][gr]){const cor=de(['#a5835c','#9a7a54','#b39468'],R(300));box.add(cx,.03,cz,v?9.4:26.6,.05,v?26.6:9.4,cor);
      // quintais: mangueira, coqueiro, muro e varal
      for(let e=0;e<4;e++){const a=(e-1.5)*6.6+(R(310+e)-.5)*2,x=v?cx+(R(315+e)-.5)*3:cx+a,z=v?cz+a:cz+(R(315+e)-.5)*3;if(R(320+e)<.62)arvore(R(325+e)<.35?'palma':'copa',x,0,z,.85+R(330+e)*.35,R(335+e));if(perto&&e){const m=a-3.3;box.add(v?cx:cx+m,.95,v?cz+m:cz,v?9.2:.16,1.9,v?.16:9.2,'#cfc4ae')}}
      if(perto&&R(340)<.6){const y=2;for(let e=0;e<5;e++)box.add(v?cx+2.4:cx-3+e*1.1,y-.4,v?cz-3+e*1.1:cz+2.4,v?.04:.8,.85,v?.8:.04,de(['#f4efe2','#c9626b','#6fa8c4','#e5b13c','#7fae8b'],R(341+e)));cyl.add(v?cx+2.4:cx-.8,y+.05,v?cz-.8:cz+2.4,.03,6,.03,dark,v?Math.PI/2:0,0,v?0:Math.PI/2)}}
    // coqueiros altos e postes: é neles que o fio do Vagalume se prende onde não há prédio
    q.postes?.forEach((p,k)=>{if(k%2||cd.est==='paulista'){cyl.add(p.x,13.4,p.z,.36,26.8,.36,'#99958b');for(const y of[25.4,8.4]){box.add(p.x,y,p.z,v?.14:2.2,.14,v?2.2:.14,'#8d897f');for(const e of[-.9,.9])cyl.add(p.x+(v?0:e),y+.2,p.z+(v?e:0),.12,.28,.12,'#5a3a30')}lamp.add(p.x,27,p.z,.5,.5,.5,'#ffd34d');lampGlow.add(p.x,27,p.z);box.add(p.x+(p.x>cx?.9:-.9),7.2,p.z,1.9,.12,.24,'#8d897f');lamp.add(p.x+(p.x>cx?1.7:-1.7),7.05,p.z,.6,.14,.3,'#ffe6ae');if(far<=5)lampGlow.add(p.x+(p.x>cx?1.7:-1.7),7,p.z);
        if(perto)for(const e of[-.9,0,.9])cyl.add(v?p.x:p.x+(p.x>cx?-1:1)*0+e,8.6,v?p.z+e:p.z,.035,v?0:.01,.035,dark)}
      else{cyl.add(p.x,12.6,p.z,.46,25.2,.46,'#8f8270');cyl.add(p.x,.5,p.z,1,1,1,'#8a7d6a');for(let a=0,m=far<=4?9:5;a<m;a++){const g=a*6.283/m+R(350+k);cone.add(p.x+Math.cos(g)*1.7,25.4+(a%3)*.25,p.z+Math.sin(g)*1.7,.95,3.9,.3,a%2?'#4f8f44':'#3f7c3a',0,-g,-1.9+(a%3)*.14)}ball.add(p.x,25.1,p.z,1,.8,1,'#6a4f30');lamp.add(p.x,26.3,p.z,.42,.42,.42,'#ffd34d');lampGlow.add(p.x,26.6,p.z)}});
    if(far<=[2,3,4,4][gr]){for(let e=0;e<4;e++){const s=e&1?1:-1,t=(R(90+e)-.5)*18,ox=e<2;if(R(95+e)<.5){const x=ox?cx+t:cx+s*18,z=ox?cz+s*18:cz+t;if(rua(x,z)){parados[R(105+e)<.3?1:0].add(x,0,z,1,1,1,tinta(R(100+e),0),0,ox?Math.PI/2:0);sombras.add(x,.045,z,ox?5.6:2.7,1,ox?2.7:5.6,'#ffffff')}}
        if(R(80+e)<.55){const x=ox?cx+(R(84+e)-.5)*22:cx+s*15.7,z=ox?cz+s*15.7:cz+(R(84+e)-.5)*22,k=.75+R(120+e)*.3;arvore('copa',x,0,z,k,R(125+e));sombras.add(x,.045,z,3.2,1,3.2,'#ffffff')}}}}
}
