// Habilidades da Turbina. Tudo gasta a bateria que já existia (s.en); nada aqui usa cabo.
// Turbo: acelera na direção do joystick. Voo parado: o mesmo botão, com o joystick solto.
// Mergulho propulsado: Deslizar segurado no ar. Retomada: Voar logo depois, e a queda vira subida.
import {CELL,HALF,G,building,piso_,corrente,ehMetal} from './core.js';
export const V_TURBO=38,V_PICADA=44,GASTO={turbo:.25,parado:.06};
export const zera=s=>{s.turbo=s.parado=s.picada=s.metal=s.atrai=false;s.segD=s.retoma=s.vPicada=0};
export const gastando=s=>s.turbo||s.parado;
export function botoes(s,inp,dt){
  const m=Math.hypot(inp.mx,inp.mz),sobra=s.en>0&&!s.seco,ar=!s.ground&&!s.climb,era=s.turbo||s.parado;
  // bateria no fim: precisa carregar um pouco antes de ligar de novo, como no voo
  let quer=!!inp.especial&&sobra&&!s.picada&&(era||s.en>.12);
  if(quer&&s.ground&&m>.3){s.ground=false;s.y+=.03;s.vy=7;s.desliza=null}
  else if(quer&&s.climb){const n=s.climb;s.climb=s.wall=null;s.wallT=0;s.vx=n.x*8;s.vz=n.z*8;s.vy=6;s.lock=.25}
  else if(quer&&!ar)quer=false;
  const t=quer&&m>.3,p=quer&&!t&&!s.ativo;if(t&&!s.turbo)s.events.push('turbo');if(p&&!s.parado)s.events.push('parou');s.turbo=t;s.parado=p;
  if(!s.livre){if(t)s.en=Math.max(0,s.en-GASTO.turbo*dt);else if(p)s.en=Math.max(0,s.en-GASTO.parado*dt)}
  s.segD=ar&&inp.desliza?s.segD+dt:0;const alt=s.y-HALF-piso_(s),era2=s.picada;s.picada=s.segD>.22&&alt>(era2?2.5:7);
  if(s.picada&&!era2)s.events.push('picada');if(s.picada)s.vPicada=Math.hypot(s.vx,s.vy,s.vz);
  s.retoma=era2&&!s.picada&&ar?.9:s.picada?0:Math.max(0,(s.retoma||0)-dt);
  if(s.retoma>0&&s.ativo&&s.vPicada>14&&ar){s.vy=Math.min(30,8+s.vPicada*.5);if(!s.livre)s.en=Math.max(0,s.en-.06);s.retoma=0;s.vPicada=0;s.impulsoT=.5;s.events.push('retomada')}
  s.impulsoT=Math.max(0,(s.impulsoT||0)-dt);
}
// No ar: aplica o voo que já existia, o turbo, o voo parado, o mergulho e o ímã dos pés.
export function voa(s,inp,dt,TETO){const{mx,mz}=inp,q=Math.min(1,2.2*dt),puxa=(vx,vz,k)=>{s.vx+=(vx-s.vx)*k;s.vz+=(vz-s.vz)*k},m=Math.hypot(mx,mz)||1;s.atrai=false;
  if(s.picada){s.vy+=(-V_PICADA*.9-s.vy)*Math.min(1,3.2*dt);puxa(mx*20,mz*20,Math.min(1,1.6*dt));return}
  const sobe=s.y>TETO?0:s.corrente?20:12;
  if(s.turbo||s.parado)s.vy+=G*dt; // a hélice segura o peso
  if(s.turbo){puxa(mx/m*V_TURBO,mz/m*V_TURBO,Math.min(1,3.4*dt));s.vy+=((s.ativo?sobe:0)-s.vy)*Math.min(1,8*dt);return}
  if(s.parado){puxa(0,0,Math.min(1,5*dt));s.vy+=((s.corrente&&s.y<TETO?4:0)-s.vy)*Math.min(1,9*dt);return}
  if(s.ativo){if(!(s.impulsoT>0&&s.vy>sobe))s.vy+=(sobe-s.vy)*Math.min(1,14*dt);puxa(mx*22,mz*22,q);return}
  if(s.corrente&&s.y<TETO){s.vy+=G*dt+(7-s.vy)*Math.min(1,3*dt);return} // hélice solta: a corrente segura e sobe de graça
  if(s.vy<-3){const a=pertoDeMetal(s);if(a){s.atrai=true;s.vx+=((a.x-s.x)*2.6-s.vx)*Math.min(1,5*dt);s.vz+=((a.z-s.z)*2.6-s.vz)*Math.min(1,5*dt)}}
}
// Superfície de metal logo abaixo, até 3 m para o lado: devolve o ponto de pouso.
export function pertoDeMetal(s){let r=null,q=12;for(const p of building(Math.round(s.x/CELL),Math.round(s.z/CELL)).partes){if(!ehMetal(p))continue;const d=s.y-HALF-p.h;if(d<0||d>q)continue;
    const ex=Math.max(0,Math.abs(s.x-p.cx)-p.hx),ez=Math.max(0,Math.abs(s.z-p.cz)-p.hz);if(ex>3||ez>3)continue;q=d;const mg=Math.min(1,p.hx*.6),mz=Math.min(1,p.hz*.6);
    r={x:Math.max(p.cx-p.hx+mg,Math.min(p.cx+p.hx-mg,s.x)),z:Math.max(p.cz-p.hz+mz,Math.min(p.cz+p.hz-mz,s.z))}}return r}
export const emMetal=s=>{if(s.climb)return ehMetal(s.climb.p);if(!s.ground)return false;const f=s.y-HALF;return building(Math.round(s.x/CELL),Math.round(s.z/CELL)).partes.some(p=>ehMetal(p)&&Math.abs(p.h-f)<.2&&Math.abs(s.x-p.cx)<=p.hx+.5&&Math.abs(s.z-p.cz)<=p.hz+.5)};
