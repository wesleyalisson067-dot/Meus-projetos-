// Trânsito e pessoas, sem tela. Tudo é função do tempo: nada para guardar, e é sempre igual.
import {CELL,building,rnd,bioma,cidade,rua,terreno} from './core.js';
// carros, barcos, carros na neve, bolas de mato e caracóis gigantes
export const VEL=[8,4.5,6,5,1.1],FAIXA=1.9;
// Nas ruas de uma direção os carros cruzam a esquina quando os da outra estão no meio do quarteirão.
// marcas deixadas pelos bichos (bichos.js): quem correu de susto e que carro saiu voando
export const sustos=new Map(),longe=new Map();
export function carros(x,z,t,R,dens=.5){
  const out=[];
  for(const eixo of[0,1]){const lat=eixo?z:x,lon=eixo?x:z;
    for(let r=Math.ceil((lat-R-22)/CELL);r*CELL+22<=lat+R;r++)for(const dir of[1,-1]){
      const fase=dir*(VEL[bioma]||8)*t+(eixo?22:0);
      for(let n=Math.ceil((lon-R-fase)/CELL);n*CELL+fase<=lon+R;n++){const h=rnd(r*2+(dir>0?1:0),n,400+eixo);if(h>dens)continue;const id=eixo+'_'+r+'_'+dir+'_'+n;if(longe.has(id))continue;
        const a=n*CELL+fase,l=r*CELL+22+(eixo?dir:-dir)*FAIXA*(cidade?.mao||1);if(cidade&&!rua(eixo?a:l,eixo?l:a))continue;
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
