// uso: node teste-cidades.mjs [mapa 5-15]; sem número, testa as onze cidades
import assert from 'node:assert/strict';import * as C from './core.js';import * as M from './modos.js';import * as V from './vida.js';import {HEROIS} from './herois.js';import {CIDADES} from './cidades.js';
const DT=1/120,so=process.argv[2],mapas=so?[+so]:CIDADES.map((_,i)=>i+5),ok=n=>console.log('ok -',n);
const dentro=(x,z,y0,y1,f=.1)=>C.building(Math.round(x/44),Math.round(z/44)).partes.find(p=>Math.abs(x-p.cx)<p.hx-f&&Math.abs(z-p.cz)<p.hz-f&&y0<p.h-f&&y1>(p.y0||0)+f);
assert.equal(CIDADES.length,11);assert.equal(new Set(CIDADES.map(c=>c.nome)).size,11);
// o Poti só encontra o Parnaíba no parque do Encontro dos Rios
C.setBioma(13);assert(C.naAgua(-5*44,-9*44)&&C.naAgua(-4*44,-9*44)&&!C.naAgua(-4*44,-8*44));
for(const n of mapas){C.setBioma(n);M.refazFases();const c=C.cidade;let ruas=0;
 // mapa: sem monumento por cima de outro, e o começo num telhado
 assert.equal(c.mapa.size,c.marcos.reduce((s,m)=>s+m.n*m.n,0));assert(!C.building(0,0).aberto||C.building(0,0).marco,c.nome+' começa em terreno aberto');
 for(const m of c.marcos)for(const p of m.partes)assert(Math.abs(p.x)+p.hx<=m.n*22+.01&&Math.abs(p.z)+p.hz<=m.n*22+.01,m.nome+' sai do terreno');
 for(let a=-14;a<14;a++)for(let b=-14;b<14;b++)for(const[x,z]of[[a*44+22,b*44],[a*44,b*44+22]])if(C.rua(x,z)){ruas++;assert([[1,0],[-1,0],[0,1],[0,-1]].some(([p,q])=>C.pick({x,y:3,z},p,q)),`${c.nome}: rua sem ponto ${x/44},${z/44}`)}
 assert(ruas>300);
 // trânsito e pedestres
 let nc=0,np=0;for(const[x,z]of[[0,0],...c.marcos.map(m=>[(m.i+(m.n-1)/2)*44,(m.j+(m.n-1)/2)*44])])for(let t=0;t<20;t+=2.3){
  for(const o of V.carros(x,z,t,130)){nc++;assert(!C.cidade||C.rua(o.x,o.z),c.nome+': carro fora da rua');assert(!dentro(o.x,o.z,.3,2),`${c.nome}: carro dentro de ${C.area(Math.round(o.x/44),Math.round(o.z/44))}`)}
  for(const o of V.pessoas(x,z,t,60,40)){np++;assert(!dentro(o.x,o.z,.3,1.7),`${c.nome}: pedestre dentro de ${C.area(Math.round(o.x/44),Math.round(o.z/44))}`);assert(!C.naAgua(o.x,o.z),c.nome+': pedestre na água')}}
 assert(nc>50&&np>20,c.nome+' vazia');
 // entregas da corrida só em telhado ou monumento
 for(const seed of[1,2,3]){const m=M.corrida(seed),s=C.create();for(let k=0;k<60;k++){const a=m.alvo,b=C.building(...a.cel);assert(!b.aberto||b.marco||b.casas?.[0].tipo===9,c.nome+': entrega em terreno aberto');Object.assign(s,{x:a.x,y:a.y+5,z:a.z,ground:false});M.tick(m,s,[],DT)}}
 // comandos ao acaso em volta de cada monumento: nunca dentro da parede, nunca fora do mundo
 for(const m of c.marcos)for(const{id}of HEROIS)for(let v=0;v<2;v++){const o=(m.n-1)/2*44,s=C.create();C.setHeroi(s,id);const X=m.i*44+o,Z=m.j*44+o;Object.assign(s,v?{x:X+m.pouso[0],y:m.pouso[1]+4,z:Z+m.pouso[2]}:{x:X+m.n*22-.5,y:C.HALF,z:Z});s.ground=false;
  const q={mx:0,mz:0,fx:0,fz:-1,run:11,hold:false,jump:false,poder:false};let r=n*977+id.length*31+m.i*7+v+500;const R=()=>(r=(r*16807)%2147483647)/2147483647;
  for(let k=0;k<120*20;k++){if(k%45===0){const g=Math.atan2(X-s.x,Z-s.z)+(R()-.5)*3;q.mx=q.fx=Math.sin(g);q.mz=q.fz=Math.cos(g);q.hold=R()<.4;q.poder=R()<.4;q.jump=R()<.4}
   C.step(s,q,DT);s.events.length=0;assert(Number.isFinite(s.x+s.y+s.z)&&s.y>=C.HALF*s.k-.01,'fora do mundo');const p=dentro(s.x,s.z,s.y-C.HALF*s.k,s.y+C.HALF*s.k,.25);assert(!p,`${id} dentro de ${m.nome} ${JSON.stringify(p)} em ${[s.x-X,s.y,s.z-Z].map(v=>v.toFixed(1))} passo ${k}`)}}
 ok(`${c.nome}: ${c.marcos.length} pontos famosos, ruas com cabo, trânsito livre e ninguém dentro das paredes`)}
