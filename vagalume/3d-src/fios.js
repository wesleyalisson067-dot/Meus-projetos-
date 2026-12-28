// Fios do Vagalume além do balanço: puxão, lançamento com tensão, mergulho. Só regras, sem desenho.
import {REACH,VMAX,near,clear,face} from './core.js';
const lim=(v,a,b)=>Math.max(a,Math.min(b,v));
// A velocidade do puxão é proporcional à distância até o ponto escolhido: 10 m saem a 6 m/s, 68 m a 42 m/s.
export const PUXA=68,VPUXA_M=.62,TENSAO=1.1,VMERGULHO=54;
// Direção escolhida: câmera e joystick juntos, um pouco acima do horizonte.
function mirada(s,inp){let x=inp.fx+inp.mx*1.2,z=inp.fz+inp.mz*1.2,l=Math.hypot(x,z);if(l<.15){x=inp.fx;z=inp.fz;l=Math.hypot(x,z)||1}const y=(inp.fy||0)+.3,m=Math.hypot(1,y);return[x/l/m,y/m,z/l/m]}
// Alvo do puxão: beiradas de telhado primeiro, depois paredes, dentro de um cone em volta da direção.
export function alvo(s,inp){const[ax,ay,az]=mirada(s,inp),list=near(s.x,s.z,PUXA),c=[];
  for(const b of list)for(const p of b.partes){if(p.h<3||p.hx+p.hz<2)continue;
    for(const t of[12,24,38,54]){const f=face(s,p,s.x+ax*t,s.z+az*t);if(!f)continue;const Y=s.y+ay*t;
      for(const borda of[true,false]){const y=borda?p.h-.1:lim(Y,(p.y0||0)+.8,p.h-1.5);if(!borda&&p.h-(p.y0||0)<3)continue;
        const dx=f.x-s.x,dy=y-s.y,dz=f.z-s.z,d=Math.hypot(dx,dy,dz);if(d<7||d>PUXA||y<2)continue;
        const an=Math.acos(lim((dx*ax+dy*ay+dz*az)/d,-1,1));if(an>.85)continue;c.push([an*40+Math.abs(d-30)*.25+(borda?0:7),{x:f.x,y,z:f.z,nx:f.nx,nz:f.nz,borda,kind:'puxao'}])}}}
  c.sort((a,b)=>a[0]-b[0]);for(const[,a]of c.slice(0,40))if(clear(s,a,list)>=.999)return a;return null}
// Os dois pontos que seguram a tensão: um de cada lado, à frente. Com um só, os dois fios vão para ele.
export function apoios(s,inp){const[ax,,az]=mirada(s,inp),list=near(s.x,s.z,REACH),r=[];
  for(const e of[-1,1]){const x=ax*.75-az*e*.75,z=az*.75+ax*e*.75;let m=null,q=1e9;for(const b of list){const P=b.partes.flatMap(p=>{if(p.hx+p.hz<2)return[];const f=face(s,p,s.x+x*20,s.z+z*20);return f?[{...f,y:lim(s.y+9,(p.y0||0)+.5,p.h-.2)}]:[]});
      for(const a of[...P,...b.anchors]){const dx=a.x-s.x,dy=a.y-s.y,dz=a.z-s.z,d=Math.hypot(dx,dy,dz);if(d<3||d>REACH||dy<1)continue;const c=Math.abs(d-20)+(1-(dx*x+dz*z)/d)*18;if(c<q&&clear(s,a,list)>=.999){q=c;m=a}}}
    if(m)r.push(m)}
  return r.length?[r[0],r[1]||r[0]]:null}
function comeca(s,inp){s.climb0=!!s.climb;const a=alvo(s,inp);if(!a){s.events.push('nada');return}s.rope=null;s.giro=null;s.mergulho=false;s.climb=s.wall=null;s.wallT=0;const chao=s.ground||s.climb0;if(s.ground)s.y+=.05;s.ground=false;const D=Math.hypot(a.x-s.x,a.y-s.y,a.z-s.z)||1,ar=chao?0:Math.max(0,(s.vx*(a.x-s.x)+s.vy*(a.y-s.y)+s.vz*(a.z-s.z))/D);s.puxao={a,t:0,perto:1e9,preso:0,D,v:Math.min(VMAX,Math.max(D*VPUXA_M,ar))};s.events.push('puxa')}
function lanca(s,inp){const q=s.tensao.q,n=s.climb;s.tensao=null;let x=inp.mx,z=inp.mz,l=Math.hypot(x,z);if(l<.2){x=inp.fx;z=inp.fz;l=Math.hypot(x,z)||1}x/=l;z/=l;
  if(n){const k=x*n.x+z*n.z;if(k<.3){x+=n.x*(.3-k);z+=n.z*(.3-k)}}
  const e=lim(.95+((inp.fy||0)+.12)*.9,.45,1.35),v=16+26*q;s.climb=s.wall=null;s.wallT=0;s.ground=false;s.y+=.05;s.vx=x*v*Math.cos(e);s.vz=z*v*Math.cos(e);s.vy=v*Math.sin(e);s.lock=.2;s.events.push('lanca')}
export function solta(s){s.puxao=s.tensao=null;s.mergulho=s.correndo=false;s.apT=s.agarra=s.corre=s.segPulo=s.engate=0;s.lim=VMAX}
// Um botão: toque puxa; segurando com apoio (chão ou parede), estica e, ao soltar, lança. Pulo cancela.
export function botoes(s,inp,dt){
  const ap=!!inp.puxa,novo=ap&&!s.puxaA,largou=!ap&&s.puxaA,base=s.ground||s.climb,cabo=inp.hold&&!s.holdA;s.puxaA=ap;s.holdA=!!inp.hold;s.agarra=Math.max(0,(s.agarra||0)-dt);s.engate=Math.max(0,(s.engate||0)-dt);
  if(s.puxao&&s.ground)s.puxao=null;
  if(s.puxao){if(inp.jump){inp.jump=false;s.puxao=null;s.vy=Math.max(s.vy*.6+8,9);s.events.push('pulo')}else if(cabo){s.puxao=null;s.lock=0}else if(novo)comeca(s,inp)}
  else if(s.tensao){if(inp.jump||!base){inp.jump=false;s.tensao=null;s.apT=9;s.events.push('solta')}else if(largou)lanca(s,inp);else s.tensao.q=Math.min(1,s.tensao.q+dt/TENSAO)}
  else if(novo&&!base)comeca(s,inp);
  else if(novo)s.apT=0;
  else if(ap&&base&&s.apT<9){s.apT+=dt;if(s.apT>.2){const r=apoios(s,inp);if(r){s.tensao={a:r[0],b:r[1],q:0};s.giro=null;s.events.push('estica')}else{s.apT=9;s.events.push('nada')}}}
  else if(largou&&base&&s.apT<=.2)comeca(s,inp);
  // mergulho: segurar Pulo quando já estava no ar
  const livre=!base&&!s.rope&&!s.wall&&!s.puxao,p=!!inp.pulo;if(p&&!s.puloA)s.segPulo=livre&&s.coiote<=0?0:-99;s.puloA=p;if(p&&livre)s.segPulo+=dt;
  const m=p&&livre&&s.segPulo>.28;if(m&&!s.mergulho){s.giro=null;s.events.push('mergulha')}
  if(s.mergulho&&!m){s.engate=.7;if(livre&&s.vy<-12){const v=Math.hypot(s.vx,s.vz),l=Math.hypot(inp.mx,inp.mz),x=l>.2?inp.mx/l:v>1?s.vx/v:inp.fx,z=l>.2?inp.mz/l:v>1?s.vz/v:inp.fz,g=-s.vy*.35;s.vx+=x*g;s.vz+=z*g;s.vy*=.6;s.events.push('saida')}} // sair do mergulho troca queda por velocidade
  s.mergulho=m;s.lim=m?VMERGULHO:Math.max(VMAX,(s.lim||VMAX)-9*dt)}
// Voo do puxão. Joystick desvia para os lados e regula a velocidade.
export function voa(s,inp,dt){const p=s.puxao,a=p.a,X=a.x+a.nx*.75-s.x,Y=a.y+(a.borda?2:0)-s.y,Z=a.z+a.nz*.75-s.z,d=Math.hypot(X,Y,Z)||1,h=Math.hypot(X,Z)||1,f=(inp.mx*X+inp.mz*Z)/h,l=(inp.mz*X-inp.mx*Z)/h*9*Math.min(1,d/16),sp=Math.min(VMAX,p.v*(1+.2*f));
  p.t+=dt;p.preso=d<p.perto-.01?0:p.preso+dt;p.perto=Math.min(p.perto,d);
  if(d<1+sp*dt*1.5||(d<3&&p.preso>.03)){s.puxao=null;s.events.push('chegou');if(a.borda){s.vx=-a.nx*8+inp.mx*5;s.vz=-a.nz*8+inp.mz*5;s.vy=6.5;s.lock=.15}else{s.agarra=.4;s.vx=-a.nx*9;s.vz=-a.nz*9;s.vy=3}return}
  if(p.t>4||p.preso>.3){s.puxao=null;s.agarra=.25;s.events.push('solta');return}
  const k=p.t<=dt*1.5?1:Math.min(1,14*dt);s.vx+=(X/d*sp-Z/h*l-s.vx)*k;s.vy+=(Y/d*sp-s.vy)*k;s.vz+=(Z/d*sp+X/h*l-s.vz)*k}
export function cai(s,inp,dt){s.vy-=(s.vy>0?34:15)*dt;const l=Math.hypot(inp.mx,inp.mz);if(l>.1){s.vx+=inp.mx*20*dt;s.vz+=inp.mz*20*dt;const q=Math.min(1,2.4*dt)*(s.vz*inp.mx-s.vx*inp.mz)/l;s.vz-=q*inp.mx/l;s.vx+=q*inp.mz/l}const v=Math.hypot(s.vx,s.vz);if(v>28){s.vx*=28/v;s.vz*=28/v}}
