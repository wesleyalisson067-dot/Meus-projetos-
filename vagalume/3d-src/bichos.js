// O que os bichos fazem com a rua: o Esquilo rói sapatos, a Galinha assusta todo mundo e o Pintinho arremessa carros.
// É comédia: a pessoa dá um pulo e sai correndo, o carro cai mais adiante e some. Ninguém se machuca.
import {CELL,HALF,G,building} from './core.js';import {pessoas,carros,sustos,longe} from './vida.js';
export const VOO=3.6,SUMIDO=16,DENTE=1.7,GRITO=26,SOCO=10;
// só vale quem aparece na tela: a quantidade de gente depende do nível gráfico
let povo=5;export const gente=n=>{povo=n};
export const limpa=()=>{sustos.clear();longe.clear()};
export function susta(p,s,t,forte=1){const u=sustos.get(p.id);if(u&&t-u.t<1.2)return false;const fuga=(p.x-s.x)*p.bx+(p.z-s.z)*p.bz>=0?1:-1;sustos.set(p.id,{t,s:fuga,d:u?u.d+u.s*corre(t-u.t):0,forte});return true}
export const corre=a=>Math.max(0,Math.min(3.6,a-.45))*4.2;
// um carro sai voando: guarda a trajetória; o carro da rua fica escondido até ter ido embora
export function lanca(c,s,t){if(longe.has(c.id))return false;const dx=c.x-s.x,dz=c.z-s.z,m=Math.hypot(dx,dz)||1;longe.set(c.id,{t,tipo:c.tipo,h:c.h,yw:Math.atan2(-c.dx,-c.dz),x:c.x,y:.1,z:c.z,vx:dx/m*13,vy:19,vz:dz/m*13,g:0});return true}
const parede=(x,y,z)=>building(Math.round(x/CELL),Math.round(z/CELL)).partes.some(p=>y<p.h&&y>(p.y0||0)-2&&Math.abs(x-p.cx)<p.hx+1.6&&Math.abs(z-p.cz)<p.hz+1.6);
// antes da física: mostra ao Esquilo a pessoa mais próxima à frente
export function mira(s,inp,t){s.presa=null;if(s.heroi!=='esquilo'||s.y>9)return;let q=17;const[fx,fz]=inp.mx||inp.mz?[inp.mx,inp.mz]:[inp.fx||0,inp.fz||0];
  for(const p of pessoas(s.x,s.z,t,18,povo)){const dx=p.x-s.x,dz=p.z-s.z,d=Math.hypot(dx,dz);if(p.medo)continue;const e=d*(1.35-.35*(dx*fx+dz*fz)/(d||1));if(e<q){q=e;s.presa={id:p.id,x:p.x,z:p.z}}}}
// depois da física: devolve o que aconteceu ('roeu', 'susto', 'carro')
export function tick(s,ev,t,dt){const out=[],h=s.heroi,usou=ev.includes('poder');
  for(const[id,u]of sustos)if(sustos.size>150&&t-u.t>60)sustos.delete(id);
  for(const[id,c]of longe){if(t-c.t>SUMIDO){longe.delete(id);continue}if(t-c.t>VOO)continue;const x=c.x+c.vx*dt,z=c.z+c.vz*dt;if(parede(x,c.y,z)){c.vx*=-.35;c.vz*=-.35}else{c.x=x;c.z=z}c.vy-=G*dt;c.y+=c.vy*dt;if(c.y<.1){c.y=.1;c.vy=Math.abs(c.vy)>3?-c.vy*.38:0;c.vx*=.6;c.vz*=.6;c.g*=.5}else c.g+=dt*7}
  if(h==='esquilo'&&s.ativo&&s.y<3.4)for(const p of pessoas(s.x,s.z,t,4,povo))if(!p.medo&&Math.hypot(p.x-s.x,p.z-s.z)<DENTE&&susta(p,s,t)){s.ground=false;s.y+=.03;s.vy=25;s.en=1;s.bote=null;s.saltou=.45;out.push('roeu');break}
  if(h==='galinha'&&usou&&s.y<34){let n=0;for(const p of pessoas(s.x,s.z,t,GRITO,povo))if(Math.hypot(p.x-s.x,p.z-s.z)<GRITO&&susta(p,s,t,.7))n++;if(n)out.push('susto');if(carros(s.x,s.z,t,GRITO).length)out.push('buzinaco')}
  if(h==='pintinho'){const perto=usou&&s.y<9;let n=0;if(s.y<3||perto)for(const c of carros(s.x,s.z,t,12)){const d=Math.hypot(c.x-s.x,c.z-s.z);if(d<(perto?SOCO:2.6)&&lanca(c,s,t))n++}
    if(n)out.push('carro');if(perto)for(const p of pessoas(s.x,s.z,t,SOCO,povo))susta(p,s,t,.6)}
  return out}
