import assert from 'node:assert/strict';import * as C from './core.js';import * as M from './manobras.js';
const DT=1/120,ok=n=>console.log('ok -',n),I=o=>({mx:0,mz:0,fx:0,fz:-1,run:11,hold:false,jump:false,poder:false,...o});
const ar=o=>Object.assign(C.create(),{x:22,z:22,y:60,ground:false},o),roda=(s,q,n)=>{const e=[];for(let k=0;k<n;k++){C.step(s,q,DT);e.push(...s.events);s.events.length=0}return e};
{for(const[q,n]of[[{},'Pirueta'],[{mz:-1},'Mortal'],[{mz:1},'Mortal de costas'],[{mx:1},'Parafuso']]){const s=ar(),e=roda(s,I({...q,jump:true}),90);assert(e.includes('manobra')&&e.includes('girou'));assert.equal(s.girou,n)}ok('quatro manobras, conforme a direção')}
{const s=ar({y:3,vy:-3}),e=roda(s,I({jump:true}),1);assert(e.includes('manobra'));assert(roda(s,I(),60).includes('tombo'));ok('cair no meio da manobra derruba')}
{const s=ar({y:2.2,vy:-10}),q=I({jump:true}),e=roda(s,q,40);assert(!e.includes('manobra')&&e.includes('pulo'));ok('pulo apertado cedo sai ao tocar o chão')}
{const b=C.building(0,0),s=C.create();s.x=b.cx+b.hx-.1;const q=I({mx:1});let k=0;while(s.ground&&k++<200)roda(s,q,1);roda(s,q,6);q.jump=true;const e=roda(s,q,1);assert(e.includes('pulo')&&s.vy>10);ok('ainda dá para pular logo depois da beirada')}
{const a={x:22,y:50,z:22};const s=ar({y:40,vx:0,vz:-18,vy:12,rope:{a,L:20}}),v=Math.hypot(18,12);const e=roda(s,I({hold:false}),1);assert(e.includes('perfeita')&&Math.hypot(s.vx,s.vy,s.vz)>v*1.08);
 const p=ar({y:40,vz:-18,vy:-12,rope:{a,L:20}});assert(!roda(p,I(),1).includes('perfeita'));ok('soltar subindo dá impulso; descendo, não')}
{const f=r=>{const s=ar({y:C.HALF+.05,vz:-25,vy:-12});roda(s,I({mz:-1}),3);assert(s.ground);if(!r)s.rola=0;roda(s,I({mz:-1}),24);return-s.vz};assert(f(true)>f(false)+4);ok('rolar no pouso mantém a velocidade')}
{const c=M.novo(),s=ar(),o=[];M.soma(c,'Mortal',o);M.soma(c,'Mortal',o);assert(o[1].p<o[0].p);M.soma(c,'Raspão',o);M.soma(c,'Pirueta',o);assert.equal(c.mult,2);const pts=c.pts;s.ground=true;let r=[];for(let k=0;k<600&&!r.length;k++)r=M.tick(c,s,[],DT);assert.equal(r[0].t,'combo');assert.equal(r[0].p,pts*2);assert.equal(c.n,0);assert.equal(c.melhor,pts*2);ok('variar multiplica, repetir vale menos, e o combo fecha sozinho')}
{const c=M.novo(),s=ar();M.tick(c,s,['cabo'],DT);const o=M.tick(c,s,['tombo'],DT);assert.equal(o[0].t,'tombo');assert.equal(o[0].p,5);ok('tombo fica com metade')}
{const b=C.building(0,0),c=M.novo(),n=[];const s={...ar(),x:b.cx+b.hx+C.RAD+.7,z:b.cz,y:15,vz:-25};for(let k=0;k<60;k++){if(k>30)s.x+=.1;n.push(...M.tick(c,s,[],DT))}assert(n.some(x=>x.nome==='Raspão'));
 const c2=M.novo(),m=[],r={...ar(),y:3,vz:-22};for(let k=0;k<90;k++)m.push(...M.tick(c2,r,[],DT));assert.equal(m.filter(x=>x.nome==='Rasante').length,1);ok('raspão na parede e rasante na rua')}
