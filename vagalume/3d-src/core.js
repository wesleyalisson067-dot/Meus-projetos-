// Núcleo sem tela. Metros; y para cima; rua em y=0. Um prédio por quarteirão.
import {PEQUENA} from './herois.js';
export const CELL=44,HALF=.9,RAD=.5,REACH=52,G=25,VMAX=42;const SEED=9187;
export function rnd(i,j,k){let h=Math.imul(i|0,374761393)^Math.imul(j|0,668265263)^Math.imul(k+SEED+sem,2147483629);
  h=Math.imul(h^(h>>>13),1274126177);h=Math.imul(h^(h>>>16),2246822519);return((h^(h>>>14))>>>0)/4294967296}
const cache=new Map();
// 0 Cidade, 1 Porto, 2 Serra Nevada, 3 Cânion, 4 Floresta Gigante
export let bioma=0;let sem=0;
export function setBioma(n){bioma=n;sem=n*7919;cache.clear()}
export const naAgua=(x,z)=>{if(bioma!==1)return false;const a=v=>Math.abs(((v+22)%CELL+CELL)%CELL-22);return Math.max(a(x),a(z))>17};
function base(i,j){
  const k=i+','+j;let b=cache.get(k);if(b)return b;
  const d=Math.floor(rnd(Math.floor((i+2)/5),Math.floor((j+2)/5),1)*3),cx=i*CELL,cz=j*CELL;
  const h=Math.round([26,32,28][d]+rnd(i,j,2)**1.4*[26,46,32][d]);
  b={i,j,k,d,cx,cz,hx:11.5+rnd(i,j,3)*2.5,hz:11.5+rnd(i,j,4)*2.5,h,anchors:null};
  if(cache.size>4000)cache.clear();cache.set(k,b);return b}
export function building(i,j){
  const b=base(i,j);if(b.anchors)return b;
  const A=b.anchors=[],{cx,cz,hx,hz,h}=b;
  b.strands=[];
  for(const[o,ax]of[[base(i+1,j),'x'],[base(i,j+1),'z']])
    for(let y=20;y<Math.min(h,o.h)-4;y+=16){const a={x:cx+(ax==='x'?CELL/2:0),y,z:cz+(ax==='z'?CELL/2:0),kind:'luz'};
      A.push(a);b.strands.push({ax,a,p:ax==='x'?cx+hx:cz+hz,q:ax==='x'?o.cx-o.hx:o.cz-o.hz})}
  for(const sx of[-1,1])for(const sz of[-1,1])A.push({x:cx+sx*(hx+.7),y:h,z:cz+sz*(hz+.7),kind:'canto'});
  const sx=rnd(i,j,5)<.5?-1:1,sz=rnd(i,j,6)<.5?-1:1;
  if((bioma===1&&rnd(i,j,7)<.55)||(bioma===0&&b.d===1&&rnd(i,j,7)<.45)){const r=Math.floor(rnd(i,j,8)*4),dx=[1,-1,0,0][r],dz=[0,0,1,-1][r];
    b.crane={dx,dz};A.push({x:cx+dx*22,y:h+15,z:cz+dz*22,kind:'guindaste'})}
  else{b.mast={x:cx+sx*(hx-2),z:cz+sz*(hz-2)};A.push({x:b.mast.x,y:h+14,z:b.mast.z,kind:'mastro'})}
  if(bioma===0&&rnd(i,j,9)<.4)b.tank={x:cx-sx*5,z:cz+sz*4};
  if(rnd(i,j,10)<.6)b.lantern={x:cx+sx*(hx-1.5),y:h+2,z:cz-sz*(hz-1.5)};
  return b}
export function near(x,z,r){const a=[];for(let i=Math.round((x-r)/CELL);i<=Math.round((x+r)/CELL);i++)
  for(let j=Math.round((z-r)/CELL);j<=Math.round((z+r)/CELL);j++)a.push(building(i,j));return a}
// Fração livre do segmento p→q antes de bater num prédio (1 = livre).
export function clear(p,q,list,pad=0){let best=1;
  for(const b of list){let t0=0,t1=1,hit=true;
    for(const[o,d,lo,hi]of[[p.x,q.x-p.x,b.cx-b.hx-pad,b.cx+b.hx+pad],[p.y,q.y-p.y,-1,b.h+pad],[p.z,q.z-p.z,b.cz-b.hz-pad,b.cz+b.hz+pad]]){
      if(Math.abs(d)<1e-9){if(o<=lo||o>=hi){hit=false;break}continue}
      let a=(lo-o)/d,c=(hi-o)/d;if(a>c)[a,c]=[c,a];t0=Math.max(t0,a);t1=Math.min(t1,c);if(t0>=t1){hit=false;break}}
    if(hit&&t0<best)best=t0}
  return best}
export function create(){const b=building(0,0);
  return{x:b.cx,y:b.h+HALF,z:b.cz,vx:0,vy:0,vz:0,ground:true,rope:null,lock:0,wall:null,wallT:0,climb:null,push:0,heroi:'vagalume',k:1,en:1,ativo:false,duplo:false,antes:false,walk:0,lit:new Set(),events:[]}}
export function pick(s,fx,fz){
  const list=near(s.x,s.z,REACH),c=[];
  for(const b of list)for(const a of b.anchors){
    const dx=a.x-s.x,dy=a.y-s.y,dz=a.z-s.z,d=Math.hypot(dx,dy,dz);if(dy<3||d<7||d>REACH)continue;
    const f=dx*fx+dz*fz,l=Math.abs(dx*fz-dz*fx);
    c.push([Math.abs(d-27)+Math.abs(f-17)*.6+l*1.1+(f<0?40-f:0),a])}
  c.sort((a,b)=>a[0]-b[0]);
  for(const[,a]of c)if(clear(s,a,list)>=.999)return a;
  return null}
// Escalada com ímãs: anda pela parede, para, sobe no telhado ou solta com um pulo.
// Botão Poder: voar, correr e planar valem enquanto apertado; encolher liga e desliga.
export function poder(s,inp,dt){
  const h=s.heroi,ap=!!inp.poder,novo=ap&&!s.antes;s.antes=ap;const era=s.ativo;
  if(h==='novela'){if(novo){const k=s.k<1?1:PEQUENA;s.y+=HALF*(k-s.k);s.k=k;s.ativo=k<1;s.duplo=s.ativo;s.events.push('poder')}return}
  if(h==='parafuso'||h==='mare'){
    const quer=ap&&!s.rope&&(h!=='mare'||s.ground||s.climb),pode=era?s.en>0:s.en>.12;s.ativo=quer&&pode;
    if(s.ativo){s.en=Math.max(0,s.en-dt/(h==='mare'?7:6));if(h==='parafuso'){s.climb=null;if(s.ground){s.ground=false;s.vy=5;s.y+=.03}}}
    else if(h==='mare'||s.ground||s.climb||s.rope)s.en=Math.min(1,s.en+dt/3)}
  else if(h==='dobra')s.ativo=ap&&!s.ground&&!s.rope&&!s.climb;
  else s.ativo=false;
  if(s.ativo&&!era)s.events.push('poder')}
export function setHeroi(s,id){s.heroi=id;if(s.k<1)s.y+=HALF*(1-s.k);s.k=1;s.en=1;s.ativo=s.duplo=s.antes=false}
function climb(s,inp,dt){
  const n=s.climb,b=building(Math.round((s.x-n.x*2)/CELL),Math.round((s.z-n.z*2)/CELL)),H=HALF*s.k,R=RAD*s.k,sp=s.ativo&&s.heroi==='mare'?20:3+(inp.run||7)*.35;
  const into=-(inp.mx*n.x+inp.mz*n.z),tx=-n.z,tz=n.x,side=inp.mx*tx+inp.mz*tz,k=Math.min(1,14*dt);
  s.vy+=(into*sp-s.vy)*k;const v=s.vx*tx+s.vz*tz,l=v+(side*sp*.8-v)*k;s.vx=tx*l;s.vz=tz*l;
  s.x+=s.vx*dt;s.y+=s.vy*dt;s.z+=s.vz*dt;
  if(n.x){s.x=b.cx+n.x*(b.hx+R);s.z=Math.max(b.cz-b.hz+.2,Math.min(b.cz+b.hz-.2,s.z))}
  else{s.z=b.cz+n.z*(b.hz+R);s.x=Math.max(b.cx-b.hx+.2,Math.min(b.cx+b.hx-.2,s.x))}
  const w=s.walk;s.walk+=Math.hypot(s.vy,l)*dt/1.1;if(Math.floor(w)!==Math.floor(s.walk))s.events.push('ima');
  s.wall=n;s.wallT=.18;
  if(s.y-H>=b.h-.05&&s.vy>0){s.climb=s.wall=null;s.wallT=0;s.y=b.h+H+.02;s.vy=4;s.vx=-n.x*4;s.vz=-n.z*4}
  else if(s.y<=H&&s.vy<=0){s.y=H;s.vy=0;s.climb=s.wall=null;s.wallT=0;s.ground=true}
}
export function step(s,inp,dt){
  const{mx,mz}=inp;poder(s,inp,dt);const H=HALF*s.k,R=RAD*s.k,mini=s.k<1,he=s.heroi;s.lock=Math.max(0,s.lock-dt);s.wallT=Math.max(0,s.wallT-dt);if(!s.wallT)s.wall=null;
  if(inp.jump){inp.jump=false;
    if(s.ground){s.ground=false;s.vy=11.5;s.lock=.16;s.duplo=mini;s.events.push('pulo')}
    else if(s.wall&&!s.rope){s.climb=null;s.vx+=s.wall.x*11;s.vz+=s.wall.z*11;s.vy=11;s.lock=.2;s.wall=null;s.wallT=0;s.events.push('pulo')}
    else if(s.duplo&&!s.rope){s.duplo=false;s.vy=10.5;s.lock=.12;s.events.push('pulo')}}
  if(s.rope&&!inp.hold){s.rope=null;s.events.push('solta')}
  if(!s.ground&&inp.hold&&!s.rope&&s.lock<=0){const a=pick(s,inp.fx,inp.fz);
    if(a){s.rope={a,L:Math.hypot(a.x-s.x,a.y-s.y,a.z-s.z)};s.events.push('cabo')}}
  if(s.climb){climb(s,inp,dt);lanterns(s);return}
  const oldFeet=s.y-H;
  if(s.ground){
    const sp=s.ativo&&he==='mare'?30:naAgua(s.x,s.z)?Math.min(3.5,inp.run||7):inp.run||7;let ax=mx*sp-s.vx,az=mz*sp-s.vz;const m=Math.hypot(ax,az),k=Math.min(1,60*dt/(m||1));
    s.vx+=ax*k;s.vz+=az*k;const w=s.walk;s.walk+=Math.hypot(s.vx,s.vz)*dt/1.5;if(Math.floor(w)!==Math.floor(s.walk))s.events.push('passo');
  }else{
    s.vy-=G*(mini?.7:1)*dt;if(mini&&!s.rope&&s.vy<-11)s.vy=-11;
    if(s.rope){const r=s.rope,dx=s.x-r.a.x,dy=s.y-r.a.y,dz=s.z-r.a.z,d=Math.hypot(dx,dy,dz)||1;
      if(dy<0){const n=(mx*dx+mz*dz)/d;let px=mx-n*dx/d,py=-n*dy/d,pz=mz-n*dz/d;
        const go=(s.vx*mx+s.vz*mz>-1.5?10:3)*(mini?1.4:1);s.vx+=px*go*dt;s.vy+=py*go*dt;s.vz+=pz*go*dt}
      const k=1-.1*dt;s.vx*=k;s.vy*=k;s.vz*=k;
      if(he==='dobra'){r.L=Math.min(r.L,d);s.vx=-dx/d*27;s.vy=-dy/d*27;s.vz=-dz/d*27; // o cabo da Planadora puxa em linha reta
        if(d<4){s.rope=null;s.lock=.45;s.vx+=mx*3-s.vx*.45;s.vz+=mz*3-s.vz*.45;s.vy=14;s.events.push('solta')}}
      else{const goal=Math.max(6,r.a.y-HALF-2);if(r.L>goal)r.L=Math.max(goal,r.L-14*dt)}
    }else{const v=s.vx*mx+s.vz*mz;if(v<14){s.vx+=mx*13*dt;s.vz+=mz*13*dt}}
    const v=Math.hypot(s.vx,s.vy,s.vz);if(v>VMAX){const k=VMAX/v;s.vx*=k;s.vy*=k;s.vz*=k}
    if(s.ativo&&he==='parafuso'){s.vy+=(10.5-s.vy)*Math.min(1,14*dt);const q=Math.min(1,2.2*dt);s.vx+=(mx*17-s.vx)*q;s.vz+=(mz*17-s.vz)*q}
    if(s.ativo&&he==='dobra'&&s.vy<-2.6){s.vy+=(-2-s.vy)*Math.min(1,26*dt);const q=Math.min(1,1.3*dt),fx=mx||mz?mx:0,fz=mx||mz?mz:0;s.vx+=(fx*21-s.vx)*q;s.vz+=(fz*21-s.vz)*q}
    if(s.wall&&!s.rope&&s.vy<-4)s.vy+=(-4-s.vy)*Math.min(1,30*dt);
  }
  s.x+=s.vx*dt;s.z+=s.vz*dt;if(!s.ground)s.y+=s.vy*dt;
  if(s.rope){const r=s.rope,dx=s.x-r.a.x,dy=s.y-r.a.y,dz=s.z-r.a.z,d=Math.hypot(dx,dy,dz);
    if(d>r.L){const nx=dx/d,ny=dy/d,nz=dz/d,vr=s.vx*nx+s.vy*ny+s.vz*nz;
      s.x=r.a.x+nx*r.L;s.y=r.a.y+ny*r.L;s.z=r.a.z+nz*r.L;if(vr>0){s.vx-=vr*nx;s.vy-=vr*ny;s.vz-=vr*nz}}}
  // colisão com o prédio mais perto e com a rua
  let floor=s.y-H<=0?0:null;const b=building(Math.round(s.x/CELL),Math.round(s.z/CELL));
  const dx=s.x-b.cx,dz=s.z-b.cz,ox=b.hx+R-Math.abs(dx),oz=b.hz+R-Math.abs(dz),feet=s.y-H;
  if(ox>0&&oz>0&&feet<=b.h){
    if(oldFeet>=b.h-.45&&s.vy<=0.01)floor=b.h;
    else{const n={x:0,z:0};if(ox<oz){n.x=Math.sign(dx)||1;s.x+=n.x*ox;const v=s.vx*n.x;if(v<0)s.vx-=v*n.x}
      else{n.z=Math.sign(dz)||1;s.z+=n.z*oz;const v=s.vz*n.z;if(v<0)s.vz-=v*n.z}
      const into=-(mx*n.x+mz*n.z);s.push=s.ground&&into>.7?s.push+dt:0;
      if(!s.ground){if(!s.wall)s.events.push('parede');s.wall=n;s.wallT=.18}
      if(!s.rope&&s.lock<=0&&(s.ground?s.push>.15:into>.5)){s.climb=s.wall=n;s.ground=false;s.push=0;s.vy=Math.max(-3,Math.min(5,s.vy));s.y+=.02;s.events.push('ima');lanterns(s);return}}
  }else if(s.wall&&!s.rope&&!s.ground&&feet<b.h&&Math.hypot(s.vx,s.vz)<6&&(s.wall.x?ox>-.08&&oz>0:oz>-.08&&ox>0))s.wallT=.18;
  if(floor!==null){if(s.rope){s.y=Math.max(s.y,floor+H);if(s.vy<0)s.vy=0}
    else if(s.vy<=0){if(!s.ground&&s.vy<-6)s.events.push('pouso');s.y=floor+H;s.vy=0;s.ground=true;s.wall=null;s.wallT=0}}
  else if(s.ground){s.ground=false}
  lanterns(s);
}
function lanterns(s){
  for(const q of near(s.x,s.z,6)){const l=q.lantern;if(l&&!s.lit.has(q.k)&&Math.hypot(l.x-s.x,l.y-s.y,l.z-s.z)<5){s.lit.add(q.k);s.events.push('lanterna')}}
}
