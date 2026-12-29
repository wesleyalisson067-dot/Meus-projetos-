// Quatro áreas secretas por mapa: salas dentro de prédios comuns, com uma entrada só. Refazer sempre depois das fases.
import {CELL,building,obra,rnd,temObra} from './core.js';
export const POR_MAPA=4,RAIO=3.2;
const NOMES=['Oficina dos Lampiões','Biblioteca Esquecida','Jardim de Inverno','Sala dos Relógios','Depósito de Cartas','Ateliê do Último Andar','Observatório Escondido','Cinema Abandonado','Estufa Suspensa','Rádio Clandestina','Museu dos Brinquedos','Cofre das Medalhas','Refúgio do Carteiro','Sala de Música','Arquivo da Cidade','Ninho de Luzes'];
export function refaz(){const L=[],r=(k,e)=>rnd(k*29+5,k*13+3,800+e);
  for(let k=0;L.length<POR_MAPA&&k<600;k++){const a=(L.length+r(k,1))/POR_MAPA*6.283,d=2+L.length*1.3+r(k,2)*2.5+k*.01,i=Math.round(Math.cos(a)*d),j=Math.round(Math.sin(a)*d),b=building(i,j);
    if(b.aberto||b.vao||temObra(i,j)||b.h<30||L.some(q=>Math.hypot(q.i-i,q.j-j)<2))continue;
    const y=Math.round(11+r(k,3)*Math.max(0,b.h-28));let lado=Math.floor(r(k,4)*4);
    // passarela na frente da porta: vira a entrada para outro lado
    const tapa=l=>{const[dx,dz]=[[1,0],[-1,0],[0,1],[0,-1]][l];return(b.pontes||[]).some(p=>p.h>y-1.5&&p.y0<y+7&&(p.cx-b.cx)*dx+(p.cz-b.cz)*dz>4)};for(let e=0;e<3&&tapa(lado);e++)lado=(lado+1)%4;if(tapa(lado))continue;
    if(!obra(i,j,{tipo:'sala',y,g:6,lado}))continue;
    const q=building(i,j).sala;L.push({i,j,...q,nome:NOMES[(L.length*5+Math.floor(rnd(1,2,810)*16))%16]})}
  return L}
export const achou=(L,lista,s)=>L.findIndex((q,i)=>!lista.includes(i)&&Math.hypot(q.x-s.x,q.y-s.y,q.z-s.z)<RAIO);
