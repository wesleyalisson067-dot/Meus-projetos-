// Regras dos modos, sem tela: Corrida infinita e Fases.
import {CELL,HALF,building,rnd,bioma} from './core.js';
export const LUZ_MAX=60,RAIO=7;
const NOMES=[['Primeira entrega','Roupa no varal','Esquina da padaria','Volta dos Varais'],['Turno da noite','Entre guindastes','Carga frágil','Hora extra'],['Flores frescas','Terraço verde','Chuva de folhas','A última carta']];
export const AREAS=[['Varais','Guindastes','Jardins Altos'],['Cais Velho','Docas','Farol'],['Vilarejo','Pinheiral','Pico Branco'],['Terra Vermelha','Pontes','Mirante'],['Raízes','Cogumelos','Copas']];
const DIRS=[[1,0],[0,1],[-1,0],[0,-1]];
function criarFases(){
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
    let L=22;for(let i=1;i<arcos.length;i++)L+=Math.abs(arcos[i].x-arcos[i-1].x)+Math.abs(arcos[i].z-arcos[i-1].z);L+=40+building(...fim).h;
    out.push({n,d,nome:bioma?`${AREAS[bioma][d]} ${k+1}`:NOMES[d][k],inicio:[ci,cj],arcos,fim,ouro:Math.round(L/8+8),prata:Math.round(L/5+15)})}
  return out}
export let FASES=criarFases();
export const refazFases=()=>{FASES=criarFases()}; // depois de trocar de bioma
const alvo=([i,j])=>{const b=building(i,j);return{x:b.cx,y:b.h,z:b.cz,cel:[i,j]}};
export function corrida(seed){const m={tipo:'corrida',seed,inicio:[0,0],entregas:0,pontos:0,cabos:0,mult:1,luz:45,tempo:0,andou:false,fim:null};proxima(m,[0,0]);return m}
function proxima(m,de){const k=2+Math.min(4,Math.floor(m.entregas/3)),r=e=>rnd(m.seed,m.entregas,300+e);
  const a=Math.floor(r(0)*(k+1)),i=de[0]+a*(r(1)<.5?-1:1),j=de[1]+(k-a)*(r(2)<.5?-1:1);
  m.alvo=alvo([i,j]);m.dist=k*CELL;m.ganho=m.dist/Math.min(12,6+m.entregas*.3)+5}
export function fase(n){const f=FASES[n];return{tipo:'fase',n,f,inicio:f.inicio,passo:0,tempo:0,andou:false,fim:null,alvo:f.arcos[0]}}
export const estrelas=(f,t)=>t<=f.ouro?3:t<=f.prata?2:1;
// Avança as regras; devolve o que aconteceu: 'arco', 'entrega', 'vitoria' ou 'derrota'.
export function tick(m,s,ev,dt){
  if(m.fim)return[];
  if(!m.andou){if(s.ground&&Math.hypot(s.vx,s.vz)<.5)return[];m.andou=true}
  m.tempo+=dt;const a=m.alvo,h=Math.hypot(s.x-a.x,s.z-a.z)<RAIO,noTelhado=h&&s.y>a.y&&s.y<a.y+35;
  if(m.tipo==='corrida'){
    if(s.ground||s.climb){m.cabos=0}for(const e of ev){if(e==='cabo')m.cabos++;if(e==='lanterna')m.pontos+=25*m.mult}
    m.mult=Math.min(5,1+Math.floor(m.cabos/3));m.luz-=dt;
    if(s.ground&&s.y<=HALF+.01){m.fim='rua';return['derrota']}
    if(noTelhado){m.pontos+=100*m.mult;m.entregas++;m.luz=Math.min(LUZ_MAX,m.luz+m.ganho);proxima(m,a.cel);return['entrega']}
    if(m.luz<=0){m.luz=0;m.fim='luz';return['derrota']}
    return[]}
  const A=m.f.arcos;
  if(m.passo<A.length){if(h&&Math.abs(s.y-a.y)<8){m.passo++;m.alvo=m.passo<A.length?A[m.passo]:alvo(m.f.fim);return['arco']}}
  else if(noTelhado){m.fim='vitoria';m.estrelas=estrelas(m.f,m.tempo);return['vitoria']}
  return[]}
