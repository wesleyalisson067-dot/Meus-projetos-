// Tudo o que aparece tem corpo: ninguém atravessa, ninguém fica preso, e dá para subir no que é baixo.
import * as C from './core.js';import {forma} from './solidos.js';import {CIDADES} from './cidades.js';import {carros} from './vida.js';
const D=1/120,ok=(c,m)=>{if(!c)throw Error('FALHOU: '+m);console.log('ok - '+m)};
const novo=(x,y,z,h='vagalume')=>{const s=C.create();C.setHeroi(s,h);Object.assign(s,{x,y,z,vx:0,vy:0,vz:0,ground:y<1});return s},ent=o=>({mx:0,mz:0,fx:1,fz:0,run:14,hold:false,jump:false,poder:false,...o});
const poe=m=>{const M=new Map();for(let i=0;i<3;i++)for(let j=-1;j<2;j++)M.set(i+','+j,[m]);C.poeSoltos(M)};
C.setBioma(0);const X=44,Z=22; // meio de uma rua
for(const[nome,m,alto]of[['tronco',forma('c',X,Z,.22,.22,0,4),0],['carro parado',forma('b',X,Z,.93,2.2,0,.97,.4),1],['poste',forma('c',X,Z,.09,.09,0,4.8),0],['muro baixo',forma('b',X,Z,.3,6,0,2.4),1]]){poe(m);
  const s=novo(X-7,C.HALF,Z+.05),q=ent({mx:1});let dentro=0,top=0;for(let k=0;k<360;k++){C.step(s,q,D);top=Math.max(top,s.y);const dx=s.x-m.x,dz=s.z-m.z,u=dx*m.c-dz*m.s,v=dx*m.s+dz*m.c;if(s.y-C.HALF<m.y1-.6&&Math.abs(u)<m.a&&Math.abs(v)<m.b)dentro++}
  ok(!dentro&&(s.x>X+2||!alto||s.ground),`${nome}: não atravessa${alto?' e passa por cima':''} (x ${(s.x-X).toFixed(1)}, altura ${top.toFixed(1)})`)}
{poe(forma('b',X,Z,.93,2.2,0,1.4));const s=novo(X,8,Z);const q=ent();for(let k=0;k<240;k++)C.step(s,q,D);ok(s.ground&&Math.abs(s.y-C.HALF-1.4)<.05,'cair em cima do carro para no teto dele');s.events.length=0;q.jump=true;C.step(s,q,D);ok(s.events.includes('pulo'),'e dá para pular dali')}
{poe(forma('c',X,Z,.1,.1,0,9));const s=novo(X-10,5,Z);s.vx=26;s.vy=4;const q=ent();for(let k=0;k<70;k++)C.step(s,q,D);ok(Math.hypot(s.vx,s.vz)>15,'poste no meio do voo desvia sem parar o herói')}
C.poeSoltos(new Map());
// monumentos: anda e cai de todo jeito; nunca fica dentro de uma peça, sempre consegue sair
const so=process.argv[2];let nm=0,np=0,pres=0,dentroT=0;const ruins=new Set();
for(let c=0;c<CIDADES.length;c++){if(so&&+so!==c+5)continue;C.setBioma(c+5);for(const m of CIDADES[c].marcos){const o=(m.n-1)/2*C.CELL,x=m.i*C.CELL+o,z=m.j*C.CELL+o,L=C.miudos(m.i,m.j);nm++;np+=L.length;let r=nm*77+5;const rd=()=>(r=(r*16807)%2147483647)/2147483647;
  for(let t=0;t<4;t++){const p=L.length?L[Math.floor(rd()*L.length)]:null,s=novo(p?p.x+(rd()-.5)*4:x,p?p.y1+6:80,p?p.z+(rd()-.5)*4:z,['vagalume','mare','mola'][t%3]),q=ent();for(const P=C.building(Math.round(s.x/44),Math.round(s.z/44)).partes;P.some(w=>Math.abs(s.x-w.cx)<w.hx+.6&&Math.abs(s.z-w.cz)<w.hz+.6&&s.y<w.h+1&&s.y>(w.y0||0)-1);)s.y+=2;let ox=s.x,oy=s.y,oz=s.z,an=0;
    for(let k=0;k<1100;k++){if(k%90===0){const a=rd()*6.28;q.mx=q.fx=Math.cos(a);q.mz=q.fz=Math.sin(a);q.jump=rd()<.5}C.step(s,q,D);an=Math.max(an,Math.hypot(s.x-ox,s.y-oy,s.z-oz));if(k%275===274){if(an<.4){pres++;ruins.add(m.nome)}ox=s.x;oy=s.y;oz=s.z;an=0}
      if(![s.x,s.y,s.z].every(Number.isFinite))throw Error('posição inválida em '+m.nome);
      for(const w of C.miudos(Math.round(s.x/44),Math.round(s.z/44)))if(w.t==='b'&&w.ka===1&&w.kb===1&&Math.abs((s.x-w.x)*w.c-(s.z-w.z)*w.s)<w.a-.3&&Math.abs((s.x-w.x)*w.s+(s.z-w.z)*w.c)<w.b-.3&&s.y>w.y0+.3&&s.y<w.y1-.3&&!s.climb&&!s.wall){dentroT++;ruins.add(m.nome+'*')}}}}}
console.log(nm,'monumentos,',np,'peças com corpo; presos',pres,'dentro',dentroT,[...ruins].join(', '));ok(pres===0&&dentroT<nm*3,'monumentos: ninguém fica preso nem dentro');
// carros: nunca na água, nunca em algo sólido, nunca somem de repente
for(let c=0;c<CIDADES.length;c++){if(so&&+so!==c+5)continue;C.setBioma(c+5);let ag=0,pulo=0,n=0;const v=new Map();for(let k=0;k<200;k++){const a=new Set();for(const q of carros(0,0,k*.1,500)){n++;a.add(q.id);if(C.naAgua(q.x+q.dx*2.2,q.z+q.dz*2.2))ag++;const p=v.get(q.id);if(p&&Math.hypot(p.x-q.x,p.z-q.z)>1.2)pulo++;v.set(q.id,q)}for(const[id,p]of v)if(!a.has(id)){if(Math.hypot(p.x,p.z)<480)pulo++;v.delete(id)}}if(ag||pulo)throw Error(`carros em ${CIDADES[c].nome}: água ${ag}, saltos ${pulo}`)}
ok(true,'carros fazem o retorno na beira da água, sem sumir nem saltar');
