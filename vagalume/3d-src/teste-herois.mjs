import assert from 'node:assert/strict';import * as C from './core.js';import * as M from './modos.js';import * as V from './vida.js';import {HEROIS} from './herois.js';
const DT=1/120,ok=n=>console.log('ok -',n),I=o=>({mx:0,mz:0,fx:0,fz:-1,run:11,hold:false,jump:false,poder:false,...o});
const novo=(h,o={})=>{const s=C.create();C.setHeroi(s,h);Object.assign(s,o);return s},anda=(s,q,n)=>{for(let k=0;k<n;k++)C.step(s,q,DT);return s};
const dentro=s=>{const b=C.building(Math.round(s.x/44),Math.round(s.z/44)),r=C.RAD*s.k-.02;return Math.abs(s.x-b.cx)<b.hx+r&&Math.abs(s.z-b.cz)<b.hz+r&&s.y-C.HALF*s.k<b.h-.5};
const rua={x:22,z:22,y:C.HALF};
{const s=anda(novo('parafuso',rua),I({poder:true}),240);assert(s.y>12);anda(s,I({poder:true}),500);assert.equal(s.en,0);assert(!s.ativo);anda(s,I(),1200);assert(s.ground);assert.equal(s.en,1);ok('Turbina voa, a bateria acaba e recarrega')}
{const a=anda(novo('vagalume',rua),I({mz:-1}),240),b=anda(novo('mare',rua),I({mz:-1,poder:true}),240);assert((22-b.z)>(22-a.z)*2.3);ok('Rajada corre mais que o dobro');
 const s=novo('mare',{x:0,z:18,y:C.HALF});let k=0;for(;k<900&&!(s.ground&&s.y>20);k++)C.step(s,I({mz:-1,poder:true}),DT);assert(k<500);ok('Rajada sobe a parede correndo')}
{const s=novo('novela',rua),q=I({poder:true});anda(s,q,1);assert(s.k<1);q.poder=false;anda(s,q,60);assert(s.ground&&Math.abs(s.y-C.HALF*s.k)<.01);q.jump=true;anda(s,q,40);const v=s.vy;q.jump=true;anda(s,q,1);assert(s.vy>v+3);q.jump=true;anda(s,q,1);assert(s.vy<10.5);
 assert(!V.esbarra(s,[{x:s.x,z:s.z,dx:0,dz:1}]));anda(s,q,400);q.poder=true;anda(s,q,1);assert(s.k===1);q.poder=false;anda(s,q,30);assert(s.ground&&s.y===C.HALF);ok('Miniatura encolhe, dá pulo duplo e volta ao tamanho')}
{const p={x:22,z:22,y:60,ground:false},a=anda(novo('vagalume',p),I({mz:-1}),180),b=anda(novo('dobra',p),I({mz:-1,poder:true}),180);assert(b.y>a.y+20&&b.z<a.z-5);ok('Planadora plana longe');
 const s=novo('dobra',{x:22,z:11,y:C.HALF}),q=I({hold:true,jump:true});let sobe=0;for(let k=0;k<400;k++){C.step(s,q,DT);sobe=Math.max(sobe,s.y)}assert(sobe>17);ok('o cabo da Planadora puxa até o alvo')}
for(let b=0;b<5;b++){C.setBioma(b);M.refazFases();assert.equal(M.FASES.length,12);
 for(let i=-15;i<15;i++)for(let j=-15;j<15;j++){assert(C.pick({x:i*44+22,y:.9,z:j*44},0,1),'sem ponto');const c=C.building(i,j);assert(c.h>=26&&c.anchors.length>4)}
 for(const f of M.FASES){assert(f.arcos.length>=3&&f.ouro<f.prata);for(const a of f.arcos){const c=C.building(Math.round(a.x/44),Math.round(a.z/44));assert(Math.abs(a.x-c.cx)>c.hx+4||Math.abs(a.z-c.cz)>c.hz+4)}}
 for(const{id}of HEROIS){const s=novo(id),q=I();let r=b*977+id.length;const R=()=>(r=(r*16807)%2147483647)/2147483647;
  for(let k=0;k<120*25;k++){if(k%45===0){const a=R()*6.28;q.mx=Math.cos(a);q.mz=Math.sin(a);q.fx=q.mx;q.fz=q.mz;q.hold=R()<.5;q.poder=R()<.5;q.jump=R()<.6}
   C.step(s,q,DT);s.events.length=0;assert(Number.isFinite(s.x+s.y+s.z)&&s.y>=C.HALF*s.k-.01,'fora do mundo');assert(!dentro(s),`${id} entrou na parede no bioma ${b}`)}}}
ok('5 biomas com 12 fases cada e ponto ao alcance');ok('os 5 heróis, com comandos ao acaso, nunca entram em paredes nem somem');
C.setBioma(1);assert(C.naAgua(22,22)&&!C.naAgua(15,0));{const a=anda(novo('vagalume',rua),I({mz:-1}),240),b=anda(novo('mare',rua),I({mz:-1,poder:true}),240);assert(22-a.z<9&&22-b.z>40);ok('no Porto, nada devagar; Rajada corre sobre a água')}
{for(const[id,p]of[['parafuso',{x:22,z:22,y:60,ground:false}],['mare',rua]]){const q=I({mz:id==='mare'?-1:0,poder:true}),a=novo(id,p),b=novo(id,p);b.livre=true;anda(a,q,120*12);anda(b,q,120*12);assert(a.en<1&&b.en===1&&b.ativo)}
 const s=novo('parafuso',{x:22,z:22,y:60,ground:false});s.livre=true;anda(s,I({poder:true}),120*60);assert(s.ativo&&s.y>150&&s.y<200);ok('no Passeio livre a energia não acaba, e o voo tem teto')}
