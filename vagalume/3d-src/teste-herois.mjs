import assert from 'node:assert/strict';import * as C from './core.js';import * as M from './modos.js';import * as V from './vida.js';import {HEROIS} from './herois.js';import {piloto} from './piloto.mjs';
const DT=1/120,ok=n=>console.log('ok -',n),I=o=>({mx:0,mz:0,fx:0,fz:-1,run:11,hold:false,jump:false,poder:false,...o});
const novo=(h,o={})=>{const s=C.create();C.setHeroi(s,h);Object.assign(s,o);return s},anda=(s,q,n)=>{for(let k=0;k<n;k++)C.step(s,q,DT);return s};
const dentro=s=>{const b=C.building(Math.round(s.x/44),Math.round(s.z/44)),r=C.RAD*s.k-.02;return b.partes.some(p=>Math.abs(s.x-p.cx)<p.hx+r&&Math.abs(s.z-p.cz)<p.hz+r&&s.y-C.HALF*s.k<p.h-.5&&s.y+C.HALF*s.k>(p.y0||0)+.15)};
const rua={x:22,z:22,y:C.HALF};
{const s=anda(novo('parafuso',rua),I({poder:true}),240);assert(s.y>12);for(let k=0;k<1000&&s.en>0;k++)C.step(s,I({poder:true}),DT);assert.equal(s.en,0);anda(s,I({poder:true}),90);assert(!s.ativo);anda(s,I(),1600);assert(s.ground);assert.equal(s.en,1);ok('Turbina voa, a bateria acaba e recarrega')}
{const a=anda(novo('vagalume',rua),I({mz:-1}),240),b=anda(novo('mare',rua),I({mz:-1,poder:true}),240);assert((22-b.z)>(22-a.z)*2.3);ok('Rajada corre mais que o dobro');
 const s=novo('mare',{x:0,z:18,y:C.HALF});let k=0;for(;k<900&&!(s.ground&&s.y>20);k++)C.step(s,I({mz:-1,poder:true}),DT);assert(k<500);ok('Rajada sobe a parede correndo')}
{const s=novo('novela',rua),q=I({poder:true});anda(s,q,1);assert(s.k<1);q.poder=false;anda(s,q,60);assert(s.ground&&Math.abs(s.y-C.HALF*s.k)<.01);q.jump=true;anda(s,q,40);const v=s.vy;q.jump=true;anda(s,q,1);assert(s.vy>v+3);q.jump=true;anda(s,q,1);assert(s.vy<13);
 assert(!V.esbarra(s,[{x:s.x,z:s.z,dx:0,dz:1}]));anda(s,q,400);q.poder=true;anda(s,q,1);q.poder=false;anda(s,q,1);assert(s.k===1);anda(s,q,30);assert(s.ground&&s.y===C.HALF);ok('Miniatura encolhe, dá pulo duplo e volta ao tamanho')}
{const p={x:22,z:22,y:60,ground:false},a=anda(novo('vagalume',p),I({mz:-1}),180),b=anda(novo('dobra',p),I({mz:-1,poder:true}),180);assert(b.y>a.y+20&&b.z<a.z-5);ok('Planadora plana longe');
 const s=novo('dobra',rua),q=I({poder:true});let sobe=0;for(let k=0;k<120*7;k++){q.poder=k%100<92;C.step(s,q,DT);sobe=Math.max(sobe,s.y)}assert(sobe>20,'subiu '+sobe);ok('Planadora sobe com golpes de ar, saindo da rua')}
{const s=novo('novela',rua),q=I({poder:true}),A=[];let m=0,g=0;for(let k=0;k<120*8;k++){C.step(s,q,DT);m=Math.max(m,s.y);if(s.quica>g){A.push(m);g=s.quica;m=0}}assert(m>13&&s.k<1,'quicou '+m);q.poder=false;anda(s,q,2);assert(s.k===1);ok('Miniatura segura o botão e quica cada vez mais alto; soltou, cresce')}
{const s=novo('mola',rua),q=I({poder:true});let m=0,a=0;for(let k=0;k<120*2;k++){C.step(s,q,DT);a=Math.max(a,s.y)}for(let k=0;k<120*7;k++){C.step(s,q,DT);m=Math.max(m,s.y)}assert(a>12&&m>a+6);ok('Mola emenda os pulos e sobe mais')}
{const s=novo('mare',rua),q=I({mz:-1,poder:true});anda(s,q,60);q.jump=true;let m=0;for(let k=0;k<120;k++){C.step(s,q,DT);m=Math.max(m,s.y)}assert(m>6);ok('Rajada salta longe durante a corrida')}
for(const{id}of HEROIS)if(id!=='vagalume'){const s=novo(id),q=I();for(let k=0;k<120*20;k++){q.hold=k%70<40;q.jump=k%90===0;q.mx=Math.sin(k/200);q.mz=Math.cos(k/200);C.step(s,q,DT);assert(!s.rope)}assert(!s.events.includes('cabo')&&s.events.includes('poder'));assert.equal(C.mira(s,q),null)}ok('só o Vagalume lança cabo; nos outros, o mesmo botão usa o poder');
// cada herói atravessa a cidade e sobe da rua ao telhado só com o poder
for(const{id}of HEROIS){for(const[x,z]of[[1,0],[0,-1]]){const s=novo(id,rua),q=I(),p=piloto();for(let k=0;k<120*30;k++){p(s,q,[x,z]);C.step(s,q,DT);s.events.length=0}assert((s.x-22)*x+(s.z-22)*z>500,id+' lento')}
 const b=C.building(-4,5),s=novo(id,{x:b.cx+22,z:b.cz,y:C.HALF}),q=I(),p=piloto();let k=0;for(;k<120*12&&!(s.ground&&s.y>b.h);k++){const X=b.cx-s.x,Z=b.cz-s.z,l=Math.hypot(X,Z)||1;p(s,q,[X/l,Z/l],{longe:l,topo:b.h});C.step(s,q,DT)}assert(k<120*11,id+' não subiu')}ok('os seis atravessam a cidade e sobem ao telhado sem ajuda');
for(let b=0;b<5;b++){C.setBioma(b);M.refazFases();assert.equal(M.FASES.length,12);
 for(let i=-15;i<15;i++)for(let j=-15;j<15;j++){assert(C.pick({x:i*44+22,y:.9,z:j*44},0,1),'sem ponto');const c=C.building(i,j);assert(c.h>=26&&c.anchors.length>4)}
 for(const f of M.FASES){assert(f.arcos.length>=3&&f.ouro<f.prata);for(const a of f.arcos){const c=C.building(Math.round(a.x/44),Math.round(a.z/44));assert(Math.abs(a.x-c.cx)>c.hx+4||Math.abs(a.z-c.cz)>c.hz+4)}}
 for(const{id}of HEROIS){const s=novo(id),q=I();let r=b*977+id.length;const R=()=>(r=(r*16807)%2147483647)/2147483647;
  for(let k=0;k<120*25;k++){if(k%45===0){const a=R()*6.28;q.mx=Math.cos(a);q.mz=Math.sin(a);q.fx=q.mx;q.fz=q.mz;q.hold=R()<.5;q.poder=R()<.5;q.jump=R()<.6}
   C.step(s,q,DT);s.events.length=0;assert(Number.isFinite(s.x+s.y+s.z)&&s.y>=C.HALF*s.k-.01,'fora do mundo');assert(!dentro(s),`${id} entrou na parede no bioma ${b}`)}}}
ok('5 biomas com 12 fases cada e ponto ao alcance');ok('os 5 heróis, com comandos ao acaso, nunca entram em paredes nem somem');
C.setBioma(1);assert(C.naAgua(22,22)&&!C.naAgua(15,0));{const a=anda(novo('vagalume',rua),I({mz:-1}),240),b=anda(novo('mare',rua),I({mz:-1,poder:true}),240);assert(22-a.z<9&&22-b.z>40);ok('no Porto, nada devagar; Rajada corre sobre a água')}
{for(const[id,p]of[['parafuso',{x:22,z:22,y:60,ground:false}],['mare',rua]]){const q=I({mz:id==='mare'?-1:0,poder:true}),a=novo(id,p),b=novo(id,p);b.livre=true;anda(a,q,120*9.5);anda(b,q,120*9.5);assert(a.en<1&&b.en===1&&b.ativo)}
 const s=novo('parafuso',{x:22,z:22,y:60,ground:false});s.livre=true;anda(s,I({poder:true}),120*60);assert(s.ativo&&s.y>200&&s.y<250);ok('no Passeio livre a energia não acaba, e o voo tem teto')}
