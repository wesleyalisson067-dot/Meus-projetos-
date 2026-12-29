// Trânsito e pessoas, sem tela. Tudo é função do tempo: nada para guardar, e é sempre igual.
import {CELL,building,rnd,bioma,cidade,rua,terreno} from './core.js';
// carros, barcos, carros na neve, bolas de mato e caracóis gigantes
export const VEL=[8,4.5,6,5,1.1],FAIXA=1.9;
// Nas ruas de uma direção os carros cruzam a esquina quando os da outra estão no meio do quarteirão.
// marcas deixadas pelos bichos (bichos.js): quem correu de susto e que carro saiu voando
export const sustos=new Map(),longe=new Map();
// Nas cidades a rua pode acabar num rio, no mar ou num parque. Ali o carro faz o retorno e volta pela outra mão, em vez de seguir reto.
// Cada trecho é uma volta fechada, e o lugar de cada carro nela continua sendo só função do tempo.
const VIRA=6;let dona=null,trechos=new Map();
function trecho(e,r){if(dona!==cidade){dona=cidade;trechos=new Map()}const k=e+'_'+r;let L=trechos.get(k);if(L)return L;L=[];const lat=r*CELL+22,livre=lon=>[-FAIXA,FAIXA].every(o=>{const x=e?lon:lat+o,z=e?lat+o:lon;return rua(x,z)&&!building(Math.round(x/CELL),Math.round(z/CELL)).partes.some(p=>!(p.y0>3)&&Math.abs(x-p.cx)<p.hx+1&&Math.abs(z-p.cz)<p.hz+1)});
  let a=null;for(let n=-35;n<=35;n++){let ok=n<35;if(ok)for(let q=-22;q<=22&&ok;q+=4)ok=livre(n*CELL+q*.98);if(ok&&a===null)a=n;if(!ok&&a!==null){L.push([a*CELL-19,n*CELL-25]);a=null}}
  trechos.set(k,L);return L}
function naCidade(x,z,t,R,dens){const out=[],m=cidade.mao||1;
  for(const e of[0,1]){const lat=e?z:x,lon=e?x:z;for(let r=Math.ceil((lat-R-22)/CELL);r*CELL+22<=lat+R;r++)trecho(e,r).forEach(([A,B],g)=>{const C=B-A,V=2*C+2*VIRA,N=Math.round(V/CELL),f=VEL[0]*t+(e?22:0)-A;if(C<CELL-7||lon+R<A-2||lon-R>B+2)return;
      const faz=(u0,u1)=>{for(let n=Math.ceil((u0-f)/CELL);n*CELL+f<u1;n++){const c=((n%N)+N)%N,h=rnd(r*2+e,g*997+c,400+e);if(h>dens)continue;const id=e+'_'+r+'_'+g+'_'+c;if(longe.has(id))continue;const u=n*CELL+f;let a,l,da,dl;const o=(e?1:-1)*FAIXA*m;
          if(u<C){a=A+u;l=o;da=1;dl=0}else if(u<C+VIRA){const w=(u-C)/VIRA*Math.PI;a=B+FAIXA*Math.sin(w);l=o*Math.cos(w);da=Math.cos(w);dl=-Math.sign(o)*Math.sin(w)}
          else if(u<2*C+VIRA){a=B-(u-C-VIRA);l=-o;da=-1;dl=0}else{const w=(u-2*C-VIRA)/VIRA*Math.PI;a=A-FAIXA*Math.sin(w);l=-o*Math.cos(w);da=-Math.cos(w);dl=Math.sign(o)*Math.sin(w)}
          l+=r*CELL+22;out.push({id,x:e?a:l,z:e?l:a,dx:e?da:dl,dz:e?dl:da,h:h/dens,tipo:rnd(r*2+e,g*997+c,410+e)<.22?1:0})}},p=Math.max(0,lon-R-A),q=Math.min(C,lon+R-A);
      if(q>p){faz(p,q);faz(2*C+VIRA-q,2*C+VIRA-p)}if(lon+R>B)faz(C,C+VIRA);if(lon-R<A)faz(2*C+VIRA,V)})}
  return out}
export function carros(x,z,t,R,dens=.5){
  if(cidade)return naCidade(x,z,t,R,dens);const out=[];
  for(const eixo of[0,1]){const lat=eixo?z:x,lon=eixo?x:z;
    for(let r=Math.ceil((lat-R-22)/CELL);r*CELL+22<=lat+R;r++)for(const dir of[1,-1]){
      const fase=dir*(VEL[bioma]||8)*t+(eixo?22:0);
      for(let n=Math.ceil((lon-R-fase)/CELL);n*CELL+fase<=lon+R;n++){const h=rnd(r*2+(dir>0?1:0),n,400+eixo);if(h>dens)continue;const id=eixo+'_'+r+'_'+dir+'_'+n;if(longe.has(id))continue;
        const a=n*CELL+fase,l=r*CELL+22+(eixo?dir:-dir)*FAIXA;
        out.push({id,x:eixo?a:l,z:eixo?l:a,dx:eixo?dir:0,dz:eixo?0:dir,h:h/dens,tipo:rnd(r,n,410+eixo)<.22?1:0})}}}
  return out}
export function pessoas(x,z,t,R,max=5){
  const out=[];if(bioma===3||bioma===4)return out;for(let i=Math.round((x-R)/CELL);i<=Math.round((x+R)/CELL);i++)for(let j=Math.round((z-R)/CELL);j<=Math.round((z+R)/CELL);j++){
    if(cidade){const t=terreno(i,j);if(t===2||t>5)continue}
    const n=Math.floor(rnd(i,j,500)*(max+1));
    for(let k=0;k<n;k++){const h=e=>rnd(i*7+k,j,510+e),dir=h(0)<.5?1:-1,r=dir>0?14.7:16.7,v=1+h(1)*.6,P=r*8,id=i+'_'+j+'_'+k,u0=sustos.size?sustos.get(id):null,a0=u0?t-u0.t:99,medo=a0<4.05,d=h(2)*P+dir*v*t+(u0?dir*(u0.d+u0.s*Math.max(0,Math.min(3.6,a0-.45))*4.2):0),q=((d%P)+P)%P,l=Math.floor(q/(r*2)),u=q-l*r*2-r;
      const[px,pz,dx,dz]=[[u,-r,1,0],[r,u,0,1],[-u,r,-1,0],[-r,-u,0,-1]][l];
      if(cidade&&building(i,j).partes.some(p=>!(p.y0>2)&&Math.abs(i*CELL+px-p.cx)<p.hx+.3&&Math.abs(j*CELL+pz-p.cz)<p.hz+.3))continue;
      const g=medo&&a0>.4?u0.s:1;out.push({id,medo,pulo:medo&&a0<.45?Math.sin(a0/.45*Math.PI)*.9*u0.forte:0,bx:dx*dir,bz:dz*dir,x:i*CELL+px,z:j*CELL+pz,dx:dx*dir*g,dz:dz*dir*g,passo:d/.75*Math.PI,h,alt:.88+h(3)*.2})}}
  return out}
// Carro encostou no herói: buzina e ele salta para o lado, sem se machucar.
export function esbarra(s,lista){
  if(s.y>2.2||s.k<1)return false; // pequena, passa por baixo
  for(const c of lista){const ox=s.x-c.x,oz=s.z-c.z,lon=Math.abs(ox*c.dx+oz*c.dz),lat=ox*c.dz-oz*c.dx;
    if(lon<2.7&&Math.abs(lat)<1.45){const g=lat>=0?1:-1;s.rope=null;s.ground=false;s.vy=11;s.vx=c.dz*g*7+c.dx*4;s.vz=-c.dx*g*7+c.dz*4;s.y=Math.max(s.y,1.6);s.lock=.2;s.events.push('buzina');return true}}
  return false}
