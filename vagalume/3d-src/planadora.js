// Habilidades da Planadora: só asas de papel e vento. Nada aqui usa cabo, fio ou gancho.
// Mergulho: Deslizar no ar dobra as asas; ao soltar e planar, a queda vira velocidade (embalo).
// Curva: com direção, faz a volta fechada sem perder o embalo; sem direção, freia no ar.
// Folha: Planar e Deslizar juntos perto de um pouso: freia e desce em pé. No centro do telhado, enche o fôlego.
import {CELL,HALF,G,VMAX,piso,piso_,near} from './core.js';
export const V_PLANO=24,V_MERG=40;
export const zera=s=>{s.curva=s.freia=s.folha=false;s.embalo=s.termica=0;s.mira=null};
const vh=s=>Math.hypot(s.vx,s.vz);
export function botoes(s,inp,dt){
  const m=Math.hypot(inp.mx,inp.mz),ar=!s.ground&&!s.climb&&!s.wall,alt=s.y-HALF-piso_(s),era=s.picada;
  s.segD=ar&&inp.desliza?s.segD+dt:0;
  const folha=ar&&!!inp.desliza&&s.ativo&&!era&&alt<16;if(folha&&!s.folha)s.mira=alvo(s);s.folha=folha;
  s.picada=!folha&&s.segD>.18&&alt>(era?3.5:9);
  if(s.picada){if(!era)s.events.push('picada');s.vPicada=Math.hypot(s.vx,s.vy,s.vz);s.embalo=0}
  s.retoma=era&&!s.picada&&ar?.9:s.picada?0:Math.max(0,(s.retoma||0)-dt);
  if(s.retoma>0&&s.ativo&&s.vPicada>20){const h=vh(s),x=m>.3?inp.mx/m:h>2?s.vx/h:inp.fx,z=m>.3?inp.mz/m:h>2?s.vz/h:inp.fz,n=Math.hypot(x,z)||1;s.embalo=Math.min(VMAX-1,s.vPicada);s.vx=x/n*s.embalo;s.vz=z/n*s.embalo;s.vy=2.5;s.retoma=0;s.vPicada=0;s.events.push('embalo')}
  const usa=!!inp.especial&&ar&&s.ativo&&!folha&&!s.picada,c=usa&&m>.3,f=usa&&!c;if(c&&!s.curva)s.events.push('curva');if(f&&!s.freia)s.events.push('freia');s.curva=c;s.freia=f;
  if(c&&!s.embalo)s.embalo=Math.max(16,vh(s));
  if(!ar||!s.ativo||f||folha)s.embalo=0;
  const t=c&&s.corrente;if(t&&s.termica<1&&s.termica+dt>=1)s.events.push('termica');s.termica=t?s.termica+dt:0}
// Golpe de ar com embalo: troca velocidade por altura.
export function golpe(s,v){s.embalo=0;if(v<=V_PLANO+1)return;s.vy+=(v-V_PLANO)*.5;const h=vh(s)||1,k=Math.min(1,V_PLANO/h);s.vx*=k;s.vz*=k}
export function voa(s,inp,dt,TETO){const{mx,mz}=inp,m=Math.hypot(mx,mz),vai=(x,z,k)=>{s.vx+=(x-s.vx)*k;s.vz+=(z-s.vz)*k};
  if(s.picada){s.vy+=(-V_MERG-s.vy)*Math.min(1,2.4*dt);vai(mx*13,mz*13,Math.min(1,1.6*dt));return}
  if(!s.ativo)return;
  if(s.folha){vai(mx*7,mz*7,Math.min(1,3.4*dt));if(s.vy<-3)s.vy+=(-4.2-s.vy)*Math.min(1,26*dt);return}
  const teto=s.y<TETO;
  if(s.corrente&&teto){const q=s.curva?14:9;s.vy+=G*dt+(q-s.vy)*Math.min(1,3*dt)}
  if(s.freia){vai(0,0,Math.min(1,2.6*dt));if(s.vy<-2.6)s.vy+=(-2.4-s.vy)*Math.min(1,26*dt);return}
  if(s.embalo){let h=vh(s);if(h<s.embalo-9)s.embalo=Math.max(h,0); // bateu ou raspou: o embalo acaba junto
    s.embalo=Math.max(0,s.embalo-((s.embalo-20)*.16+(s.curva?1.5:0)+(m<.2?9:0))*dt);
    if(h>1&&s.embalo>1){let x=s.vx/h,z=s.vz/h;if(m>.2){const a=Math.atan2(x*mz-z*mx,x*mx+z*mz),w=Math.max(-1,Math.min(1,a*4))*(s.curva?3.6:1.5)*dt,c=Math.cos(w),q=Math.sin(w),X=x;x=x*c-z*q;z=X*q+z*c}
      s.vx=x*s.embalo;s.vz=z*s.embalo}
    if(s.vy<-1){const d=s.embalo>28?-.7:-2;s.vy+=(d-s.vy)*Math.min(1,26*dt)}
    if(!s.curva&&s.embalo<=V_PLANO)s.embalo=0;return}
  if(s.vy<-2.6){s.vy+=(-2-s.vy)*Math.min(1,26*dt);vai(mx*V_PLANO,mz*V_PLANO,Math.min(1,1.3*dt))}}
// Centro do telhado mais à mão, contando o embalo.
export function alvo(s){const X=s.x+s.vx*.9,Z=s.z+s.vz*.9;let r=null,b=34;for(const q of near(X,Z,b+CELL)){if(!q.topo||q.aberto||q.vao)continue;const x=q.topo.cx,z=q.topo.cz,d=Math.hypot(x-X,z-Z);if(d>=b)continue;const y=piso(x,z,s.y);if(y<4||y>s.y-HALF-1)continue;b=d;r={x,y,z}}return r}
export function pousou(s){const m=s.mira,certo=m&&Math.hypot(m.x-s.x,m.z-s.z)<2.6&&Math.abs(s.y-HALF-m.y)<1.6;s.vx*=.2;s.vz*=.2;s.pousou=.3;if(certo)s.en=1;s.events.push(certo?'certeira':'folha');s.folha=false;s.mira=null}
