// Regras dos modos, sem tela: Corrida infinita e Fases.
import {CELL,HALF,obra,building,rnd,bioma,cidade,rua,area} from './core.js';
import {bate} from './desafios.js';
export const LUZ_MAX=60,RAIO=7;
const NOMES=[['Primeira entrega','Roupa no varal','Esquina da padaria','Volta dos Varais'],['Turno da noite','Entre guindastes','Carga frágil','Hora extra'],['Flores frescas','Terraço verde','Chuva de folhas','A última carta']];
export const AREAS=[['Varais','Guindastes','Jardins Altos'],['Cais Velho','Docas','Farol'],['Vilarejo','Pinheiral','Pico Branco'],['Terra Vermelha','Pontes','Mirante'],['Raízes','Cogumelos','Copas']];
const DIRS=[[1,0],[0,1],[-1,0],[0,-1]];
// Nas cidades famosas, cada fase termina num monumento. O caminho segue as ruas que existem no mapa.
function fasesCidade(){
  const alvos=cidade.marcos.filter(m=>!m.longe),M=alvos.length,out=[];
  const no=([a,b])=>rua(a*CELL+22,b*CELL+22),meio=(p,q)=>({x:(p[0]+q[0])/2*CELL+22,z:(p[1]+q[1])/2*CELL+22,ax:p[0]!==q[0]?'x':'z'});
  const livre=o=>rua(o.x,o.z)&&building(Math.round(o.x/CELL),Math.round(o.z/CELL)).partes.every(p=>p.h<5||p.y0>19||Math.abs(o.x-p.cx)>p.hx+4||Math.abs(o.z-p.cz)>p.hz+4);
  for(let n=0;n<12;n++){const m=alvos[n%M],k=Math.floor(n/M),quer=3+k*2+n%M%3,pai=new Map(),fila=[];
    for(const a of[m.i-1,m.i+m.n-1])for(const b of[m.j-1,m.j+m.n-1])if(no([a,b])&&!pai.has(a+','+b)){pai.set(a+','+b,null);fila.push([a,b,0])}
    const bons=[];while(fila.length){const[a,b,d]=fila.shift();if(d>quer&&bons.length)break;
      if(d>=2&&!building(a,b).aberto&&livre({x:a*CELL+22,z:b*CELL})){(bons[d]??=[]).push([a,b])}
      for(let e=0;e<4;e++){const o=DIRS[(e+n)%4],q=[a+o[0],b+o[1]],c=q+'';if(!pai.has(c)&&no(q)&&livre(meio([a,b],q))){pai.set(c,[a,b]);fila.push([...q,d+1])}}}
    const l=bons[Math.min(quer,bons.length-1)]||bons.findLast(v=>v);let p=l[Math.floor(rnd(n,k,210)*l.length)];const inicio=p,arcos=[{x:p[0]*CELL+22,y:12,z:p[1]*CELL,ax:'z'}];
    for(let q;(q=pai.get(p+''));p=q)arcos.push({y:12,...meio(p,q)});
    let L=22;for(let i=1;i<arcos.length;i++)L+=Math.abs(arcos[i].x-arcos[i-1].x)+Math.abs(arcos[i].z-arcos[i-1].z);L+=40+22*m.n+m.pouso[1]*1.2;
    out.push({n,d:n%3,nome:!k?m.nome:`${m.nome} ${k+1}`,local:area(...inicio),inicio,arcos,fim:[m.i,m.j],ouro:Math.round(L/8+10),prata:Math.round(L/5+18)})}
  return out}
function criarFases(){
  if(cidade)return fasesCidade();
  const reg=[[],[],[]];
  for(let r=0;r<14&&reg.some(a=>a.length<4);r++)for(let i=-r;i<=r;i++)for(let j=-r;j<=r;j++){if(Math.max(Math.abs(i),Math.abs(j))!==r)continue;
    const d=building(i*5,j*5).d;if(reg[d].length<4)reg[d].push([i*5,j*5])}
  const out=[];
  for(let d=0;d<3;d++)for(let k=0;k<4;k++){
    const[ci,cj]=reg[d][k],n=out.length,arcos=[{x:ci*CELL+22,y:12,z:cj*CELL,ax:'z'}];let p=[ci,cj],dir=1;const seen=new Set([p+'']);
    for(let e=0;e<3+k*2+d;e++){const op=[dir,dir,(dir+1)%4,(dir+3)%4].filter(o=>!seen.has([p[0]+DIRS[o][0],p[1]+DIRS[o][1]]+''));
      if(!op.length)break;dir=op[Math.floor(rnd(n,e,200)*op.length)];const q=[p[0]+DIRS[dir][0],p[1]+DIRS[dir][1]];seen.add(q+'');
      arcos.push({x:(p[0]+q[0])/2*CELL+22,y:12,z:(p[1]+q[1])/2*CELL+22,ax:DIRS[dir][0]?'x':'z'});p=q}
    const fim=[p[0]+(DIRS[dir][0]>=0?1:0),p[1]+(DIRS[dir][1]>=0?1:0)];
    let L=22;for(let i=1;i<arcos.length;i++)L+=Math.abs(arcos[i].x-arcos[i-1].x)+Math.abs(arcos[i].z-arcos[i-1].z);if(!bioma){obra(...fim,{tipo:'macico'});obra(ci,cj,{tipo:'macico'})}L+=40+building(...fim).h;
    out.push({n,d,nome:bioma?`${AREAS[bioma][d]} ${k+1}`:NOMES[d][k],inicio:[ci,cj],arcos,fim,ouro:Math.round(L/8+8),prata:Math.round(L/5+15)})}
  return out}
// Cada fase ganha até dois atalhos: na curva, o prédio de dentro tem um andar vazado na altura dos arcos.
function atalhos(F){obra(0,0,{tipo:'macico'});for(const f of F){obra(...f.inicio,{tipo:'macico'});obra(...f.fim,{tipo:'macico'})}
  for(const f of F){f.atalhos=[];for(let k=1;k<f.arcos.length&&f.atalhos.length<2;k++){const a=f.arcos[k-1],b=f.arcos[k];if(a.ax===b.ax||!Number.isInteger(a.x/CELL)&&!Number.isInteger(b.x/CELL))continue;const x=Number.isInteger(a.x/CELL)?a.x:b.x,z=Number.isInteger(a.z/CELL)?a.z:b.z,i=x/CELL,j=z/CELL;if(!Number.isInteger(i)||!Number.isInteger(j))continue;const q=building(i,j);
      if(q.vao?.tipo==='atalho'||obra(i,j,{tipo:'atalho',y:7,g:10}))f.atalhos.push([i,j])}}return F}
export let FASES=atalhos(criarFases());
export const refazFases=()=>{FASES=atalhos(criarFases())}; // depois de trocar de bioma
const alvo=([i,j])=>{const b=building(i,j),m=b.marco;if(m)return{x:(m.i+(m.n-1)/2)*CELL+m.pouso[0],y:m.pouso[1],z:(m.j+(m.n-1)/2)*CELL+m.pouso[2],cel:[i,j]};const l=lamina(b);return l?{x:l.x,y:l.h,z:l.z,cel:[i,j]}:{x:b.cx,y:b.h,z:b.cz,cel:[i,j]}};
// o bloco comprido das superquadras tem telhado bom para entrega
function lamina(b){return b.casas?.[0]?.tipo===9?b.casas[0]:null}
export function corrida(seed){const m={tipo:'corrida',seed,inicio:[0,0],entregas:0,pontos:0,cabos:0,mult:1,luz:45,tempo:0,andou:false,fim:null};proxima(m,[0,0]);return m}
function proxima(m,de){m.de=de;const k=2+Math.min(4,Math.floor(m.entregas/3)),r=e=>rnd(m.seed,m.entregas,300+e);let i,j;
  // só telhados e monumentos: nada de entregar no mar ou no meio do parque
  for(let t=0;t<200;t+=4){const a=Math.floor(r(t)*(k+1));i=de[0]+a*(r(t+1)<.5?-1:1);j=de[1]+(k-a)*(r(t+2)<.5?-1:1);const b=building(i,j);if((!b.aberto&&!b.vao)||(b.marco&&!b.marco.longe)||lamina(b))break}
  m.alvo=alvo([i,j]);m.dist=k*CELL;m.ganho=m.dist/Math.min(12,6+m.entregas*.3)+7}
export function fase(n){const f=FASES[n];return{tipo:'fase',n,f,inicio:f.inicio,passo:0,tempo:0,andou:false,fim:null,alvo:f.arcos[0]}}
export const estrelas=(f,t)=>t<=f.ouro?3:t<=f.prata?2:1;
// Avança as regras; devolve o que aconteceu: 'arco', 'entrega', 'vitoria' ou 'derrota'.
export function tick(m,s,ev,dt){
  if(m.fim)return[];
  if(!m.andou){if(s.ground&&Math.hypot(s.vx,s.vz)<.5)return[];m.andou=true}
  m.tempo+=dt;if(s.ground&&s.y<=HALF+.01)m.pisou=true;for(const e of ev)if(e==='perfeita')m.perf=(m.perf||0)+1;const a=m.alvo,h=Math.hypot(s.x-a.x,s.z-a.z)<RAIO,noTelhado=h&&s.y>a.y&&s.y<a.y+35;
  if(m.tipo==='corrida'){
    // o bônus some ao pousar; sem cabo, os outros heróis tocam o prédio o tempo todo, então só conta parar
    m.parou=(s.ground||s.climb)&&!s.ativo?(m.parou||0)+dt:0;if(m.parou>(s.heroi==='vagalume'?0:.8))m.cabos=0;for(const e of ev){if(e==='cabo'||e==='poder'||e==='chegou'||e==='lanca')m.cabos++;if(e==='lanterna')m.pontos+=25*m.mult}
    m.mult=Math.min(5,1+Math.floor(m.cabos/3));m.luz-=dt;const cho=bate(m,s,dt);if(cho.includes('rente'))m.pontos+=50*m.mult;
    if(s.ground&&s.y<=HALF+.01){m.fim='rua';return['derrota']}
    if(noTelhado){m.pontos+=100*m.mult;m.entregas++;m.luz=Math.min(LUZ_MAX,m.luz+m.ganho);m.invul=1.5;proxima(m,a.cel);return['entrega']}
    if(m.luz<=0){m.luz=0;m.fim='luz';return[...cho,'derrota']}
    return cho}
  const A=m.f.arcos;
  if(m.passo<A.length){if(h&&Math.abs(s.y-a.y)<8){m.passo++;m.alvo=m.passo<A.length?A[m.passo]:alvo(m.f.fim);return['arco']}}
  else if(noTelhado){m.fim='vitoria';m.estrelas=estrelas(m.f,m.tempo);return['vitoria']}
  return[]}
