// Desafios especiais, drones, vento e clima. Só regras, sem desenho.
import {CELL,HALF,rnd,building,rua,cidade,near} from './core.js';
export const LISTA=[
 {id:'manobras',nome:'Show no ar',txt:'90 segundos para somar pontos de combo',un:'pontos',tempo:90,m:[800,2500,6000]},
 {id:'lava',nome:'O chão é lava',txt:'Vá o mais longe que puder sem pousar. Sem cabo, toques curtos valem',un:'metros',tempo:120,m:[300,900,1800]},
 {id:'luzes',nome:'Caça-luzes',txt:'Noite de neblina: cada luz dá mais tempo',un:'luzes',tempo:40,m:[4,10,18],clima:'nevoa',noite:1},
 {id:'vento',nome:'Ventania',txt:'Entregas com chuva e vento que muda de lado',un:'entregas',tempo:120,m:[3,6,10],clima:'chuva',vento:7},
 {id:'drones',nome:'Céu cheio',txt:'Entregas entre drones. Três batidas e acabou',un:'entregas',tempo:150,m:[3,7,12]},
 {id:'pendulo',nome:'Pêndulo perfeito',txt:'60 segundos de solturas perfeitas, com o Vagalume',un:'solturas perfeitas',so:'vagalume',tempo:60,m:[5,11,18]}];
export const medalha=(d,v)=>d.m.filter(x=>v>=x).length;
// O desafio do dia depende só da data: igual para todo mundo.
export function doDia(d){const n=Math.round(Date.parse(d+'T00:00:00Z')/864e5)||0;return{k:n%LISTA.length,mapa:(n*5+Math.floor(n/14))%14}}
const reto=(a,b)=>{const t=((a/b)%2+2)%2;return t<1?t*2-1:3-t*2};
const telhado=(i,j)=>{const b=building(i,j);return!b.aberto&&!b.vao?{x:b.topo.cx,y:b.h,z:b.topo.cz,cel:[i,j]}:null};
export function novo(k,seed){const c=LISTA[k],m={tipo:'desafio',c,k,seed,inicio:[0,0],valor:0,resta:c.tempo,tempo:0,andou:false,fim:null,alvo:null,mult:1,invul:0,vidas:3,passo:0};if(c.id==='luzes')luz(m,{x:0,z:0});if(c.un==='entregas')entrega(m,[0,0]);return m}
function entrega(m,de){for(let t=0;t<90;t++){const a=Math.floor(rnd(m.seed,m.passo,400+t*3)*4),k=2+(t>40?t%3:0),d=[[1,0],[0,1],[-1,0],[0,-1]][a],l=t%3-1,q=telhado(de[0]+d[0]*k+d[1]*l,de[1]+d[1]*k+d[0]*l);if(q){m.de=de;m.alvo=q;m.passo++;return}}m.alvo=telhado(0,0)}
export const livre=(q,f=1.2)=>!near(q.x,q.z,14).some(n=>n.partes.some(p=>Math.abs(q.x-p.cx)<p.hx+f&&Math.abs(q.z-p.cz)<p.hz+f&&q.y<p.h+f&&q.y>(p.y0||0)-f));
function luz(m,de){let q;for(let t=0;t<120;t++){const r=e=>rnd(m.seed,m.passo,500+t*4+e),a=r(0)*6.283,d=30+r(1)*(20+Math.min(50,m.valor*4)+t*.4),i=Math.round((de.x+Math.cos(a)*d-22)/CELL),j=Math.round((de.z+Math.sin(a)*d-22)/CELL);q={x:i*CELL+22,y:8+r(2)*9,z:j*CELL+22};if(Math.hypot(q.x-de.x,q.z-de.z)>20&&rua(q.x,q.z)&&livre(q))break}m.alvo=q;m.passo++}
// Drones patrulham ruas entre a saída e o destino, sempre no mesmo vai e vem.
export function quantos(m){return m.tipo==='corrida'?Math.min(5,Math.max(0,m.entregas-2)):m.c?.id==='drones'?Math.min(8,3+Math.floor(m.valor/2)):0}
export function drones(m){const n=m.alvo?quantos(m):0,L=[];if(!n)return L;const etapa=m.entregas??m.valor,de=m.de||m.inicio,a={x:de[0]*CELL,z:de[1]*CELL};
  for(let k=0;k<n;k++){const r=e=>rnd(m.seed+k*13,etapa,600+e),t=(k+1)/(n+1),i=Math.round((a.x+(m.alvo.x-a.x)*t-22)/CELL+(r(0)-.5)*1.6),j=Math.round((a.z+(m.alvo.z-a.z)*t-22)/CELL+(r(1)-.5)*1.6),x=i*CELL+22,z=j*CELL+22;if(!rua(x,z))continue;
    const eixo=r(2)<.5,Y=10+r(5)*13;if([-18,-9,0,9,18].some(o=>{const p={x:x+(eixo?o:0),y:Y,z:z+(eixo?0:o)};return!rua(p.x,p.z)||!livre(p,1.8)}))continue;
    const o=reto(m.tempo+r(3)*20,3.4+r(4)*2)*18,q={k,x:x+(eixo?o:0),y:Y+Math.sin(m.tempo*1.3+k*2)*1.2,z:z+(eixo?0:o)};L.push(q)}
  return L}
// Bater no drone solta o cabo, freia e custa luz (ou uma vida). Passar rente vale pontos.
export function bate(m,s,dt){m.invul=Math.max(0,(m.invul||0)-dt);const out=[];if(!quantos(m))return out;if(m.raspou?.e!==(m.entregas??m.valor))m.raspou={e:m.entregas??m.valor,l:[]};
  for(const q of drones(m)){const d=Math.hypot(q.x-s.x,q.y-s.y,q.z-s.z);if(d<1.9&&m.invul<=0){m.invul=2;const x=(s.x-q.x)/(d||1),z=(s.z-q.z)/(d||1);s.rope=null;s.giro=null;s.lock=.35;s.vx=s.vx*-.25+x*5;s.vz=s.vz*-.25+z*5;s.vy=Math.max(4,s.vy*.3);m.raspou.l.push(q.k);if(m.tipo==='corrida')m.luz=Math.max(0,m.luz-4);else m.vidas--;out.push('choque')}
    else if(d<4.2&&m.invul<=0&&!s.ground&&!m.raspou.l.includes(q.k)){m.raspou.l.push(q.k);out.push('rente')}}
  return out}
export function vento(m){const f=m?.c?.vento||(m?.tipo==='corrida'&&m.entregas>=7?Math.min(5,1.5+(m.entregas-7)*.4):0);if(!f)return null;const a=m.seed%7+m.tempo*.12+Math.sin(m.tempo*.21)*1.4,g=f*(.55+.45*Math.sin(m.tempo*.8));return{x:Math.cos(a)*g,z:Math.sin(a)*g}}
export function tick(m,s,ev,dt){if(m.fim)return[];const c=m.c,fim=x=>{m.fim=x;return['desafio']};
  if(!m.andou){if(s.ground&&Math.hypot(s.vx,s.vz)<.5)return[];m.andou=true}m.tempo+=dt;m.resta-=dt;const out=[];
  if(c.id==='lava'){m.toque=s.ground?(m.toque||0)+dt:0;if(!s.ground)m.saiu=true;else if(m.saiu&&m.toque>(s.heroi==='vagalume'?0:.6))return fim('lava');if(!s.ground&&!s.climb)m.valor+=Math.hypot(s.vx,s.vz)*dt}
  if(c.id==='pendulo')for(const e of ev)if(e==='perfeita'){m.valor++;out.push('ponto')}
  if(c.id==='luzes'&&Math.hypot(s.x-m.alvo.x,s.y-m.alvo.y,s.z-m.alvo.z)<7){m.valor++;const g=Math.max(3,8-m.valor*.18);m.resta=Math.min(60,m.resta+g);m.ganho=g;luz(m,m.alvo);out.push('luz')}
  if(c.un==='entregas'){const a=m.alvo;for(const e of bate(m,s,dt)){out.push(e);if(m.vidas<=0)return[...out,...fim('drones')]}if(Math.hypot(s.x-a.x,s.z-a.z)<7&&s.y>a.y&&s.y<a.y+35){m.valor++;m.invul=1.5;entrega(m,a.cel);out.push('ponto')}}
  if(m.resta<=0){m.resta=0;out.push(...fim('tempo'))}
  return out}
// Clima que muda sozinho, em trechos de dois minutos e meio.
export function clima(t,mapa){const n=Math.floor(t/150),r=rnd(n,mapa,960);if(!n)return'limpo';if(mapa===2)return r<.35?'nevoa':'limpo';if(mapa===3)return'limpo';return r<.3?'chuva':r<.45?'nevoa':'limpo'}
// Objetivo extra de cada fase, guardado à parte das estrelas.
export const extra=(n,heroi='vagalume')=>n%3===2&&heroi!=='vagalume'?{id:'combo',v:300+n*40,txt:`Combo de ${300+n*40} pontos`}:[{id:'rua',txt:'Sem pisar na rua'},{id:'combo',v:250+n*40,txt:`Combo de ${250+n*40} pontos`},{id:'perfeitas',v:3+Math.floor(n/3),txt:`${3+Math.floor(n/3)} solturas perfeitas`}][n%3];
export const cumpriu=(m,combo,heroi)=>{const e=extra(m.n,heroi);return e.id==='rua'?!m.pisou:e.id==='combo'?combo>=e.v:(m.perf||0)>=e.v};
