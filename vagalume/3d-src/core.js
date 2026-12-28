// Núcleo sem tela. Metros; y para cima; rua em y=0. Um prédio por quarteirão.
import {PEQUENA} from './herois.js';
import {CIDADES} from './cidades.js';
export const CELL=44,HALF=.9,RAD=.5,REACH=52,G=25,VMAX=42;const SEED=9187;
export function rnd(i,j,k){let h=Math.imul(i|0,374761393)^Math.imul(j|0,668265263)^Math.imul(k+SEED+sem,2147483629);
  h=Math.imul(h^(h>>>13),1274126177);h=Math.imul(h^(h>>>16),2246822519);return((h^(h>>>14))>>>0)/4294967296}
const cache=new Map();
// 0 Cidade, 1 Porto, 2 Serra Nevada, 3 Cânion, 4 Floresta Gigante; de 5 em diante, as cidades famosas
export let bioma=0,cidade=null;let sem=0;
export function setBioma(n){bioma=n;cidade=CIDADES[n-5]||null;sem=n*7919;cache.clear()}
export const LIM=31; // fora do mapa, o terreno da borda continua
export function terreno(i,j){if(!cidade)return 0;i=Math.max(-LIM,Math.min(LIM,i));j=Math.max(-LIM,Math.min(LIM,j));const m=cidade.mapa.get(i+','+j);return m?m.ter:cidade.ter(i,j)}
const igual=(t,n)=>t===n||((t===2||t===8)&&(n===2||n===8));
// Há rua neste ponto? No mar e dentro dos blocos grandes não há. O chão desenhado usa a mesma regra.
export function rua(x,z){const i=Math.round(x/CELL),j=Math.round(z/CELL),dx=x-i*CELL,dz=z-j*CELL,ax=Math.abs(dx)>17,az=Math.abs(dz)>17;if(!ax&&!az)return false;
  const t=terreno(i,j);if(t!==2&&t<6)return true;const a=i+(dx>0?1:-1),b=j+(dz>0?1:-1);
  return(ax&&!igual(t,terreno(a,j)))||(az&&!igual(t,terreno(i,b)))||(ax&&az&&!igual(t,terreno(a,b)))}
export const naAgua=(x,z)=>{if(cidade){const i=Math.round(x/CELL),j=Math.round(z/CELL),t=terreno(i,j),d=Math.max(Math.abs(x-i*CELL),Math.abs(z-j*CELL));return t===1?d<14.2:t===2?!rua(x,z):t===8?d>15:false}
  if(bioma!==1)return false;const a=v=>Math.abs(((v+22)%CELL+CELL)%CELL-22);return Math.max(a(x),a(z))>17};
// d é o estilo; em cada cidade famosa ele vem do bairro mais perto
function bairro(i,j){let m=null,q=1e9;for(const b of cidade.bairros){const d=(b[1]-i)**2+(b[2]-j)**2;if(d<q){q=d;m=b}}return m}
export const area=(i,j)=>{if(!cidade)return'';const m=cidade.mapa.get(i+','+j);return m?m.nome:bairro(i,j)[0]};
function base(i,j){
  const k=i+','+j;let b=cache.get(k);if(b)return b;
  const cx=i*CELL,cz=j*CELL,t=terreno(i,j),m=cidade?.mapa.get(k);
  const d=cidade?bairro(i,j)[3]:Math.floor(rnd(Math.floor((i+2)/5),Math.floor((j+2)/5),1)*3);
  if(m||t){ // monumento, água, praia, parque ou praça: sem prédio comum
    b={i,j,k,d,cx,cz,hx:0,hz:0,h:0,t,aberto:true,marco:m||null,partes:[],anchors:null};
    if(m){if(i!==m.i||j!==m.j){b.dono=base(m.i,m.j);b.partes=b.dono.partes}
      else{const o=(m.n-1)/2*CELL;b.mx=cx+o;b.mz=cz+o;b.partes=m.partes.map(p=>({cx:b.mx+p.x,cz:b.mz+p.z,hx:p.hx,hz:p.hz,h:p.h,y0:p.y0}))}}
    cache.set(k,b);return b}
  const A=cidade?cidade.alt[d]:[[26,26],[32,46],[28,32]][d],h=Math.round(A[0]+rnd(i,j,2)**1.4*A[1]);
  b={i,j,k,d,cx,cz,hx:11.5+rnd(i,j,3)*2.5,hz:11.5+rnd(i,j,4)*2.5,h,y0:0,anchors:null};b.partes=[b];
  if(cache.size>4000)cache.clear();cache.set(k,b);return b}
export function building(i,j){
  const b=base(i,j);if(b.anchors)return b;
  const A=b.anchors=[],{cx,cz,hx,hz,h}=b;
  b.strands=[];
  if(b.aberto){
    if(b.marco){if(!b.dono)for(const p of b.partes)if(p.h>14&&p.hx+p.hz>2.4)for(const sx of[-1,1])for(const sz of[-1,1])A.push({x:p.cx+sx*(p.hx+.7),y:p.h,z:p.cz+sz*(p.hz+.7),kind:'canto'})}
    else if(b.t!==2){const o=b.t===6||b.t===7?11:15.4;b.postes=[[-o,-o],[o,o],[o,-o],[-o,o]].map(([x,z])=>({x:cx+x,y:27,z:cz+z,kind:'mastro'}));A.push(...b.postes)}
    else{b.postes=[[16,0],[-16,0],[0,16],[0,-16]].filter(([x,z])=>rua(cx+x*1.22,cz+z*1.22)).map(([x,z])=>({x:cx+x,y:27,z:cz+z,kind:'mastro'}));A.push(...b.postes)}
    return b}
  for(const[o,ax]of[[base(i+1,j),'x'],[base(i,j+1),'z']])
    if(!o.aberto)for(let y=20;y<Math.min(h,o.h)-4;y+=16){const a={x:cx+(ax==='x'?CELL/2:0),y,z:cz+(ax==='z'?CELL/2:0),kind:'luz'};
      A.push(a);b.strands.push({ax,a,p:ax==='x'?cx+hx:cz+hz,q:ax==='x'?o.cx-o.hx:o.cz-o.hz})}
  for(const sx of[-1,1])for(const sz of[-1,1])A.push({x:cx+sx*(hx+.7),y:h,z:cz+sz*(hz+.7),kind:'canto'});
  const sx=rnd(i,j,5)<.5?-1:1,sz=rnd(i,j,6)<.5?-1:1;
  if((bioma===1&&rnd(i,j,7)<.55)||(bioma===0&&b.d===1&&rnd(i,j,7)<.45)){const r=Math.floor(rnd(i,j,8)*4),dx=[1,-1,0,0][r],dz=[0,0,1,-1][r];
    b.crane={dx,dz};A.push({x:cx+dx*22,y:h+15,z:cz+dz*22,kind:'guindaste'})}
  else{b.mast={x:cx+sx*(hx-2),z:cz+sz*(hz-2)};A.push({x:b.mast.x,y:h+14,z:b.mast.z,kind:'mastro'})}
  if((bioma===0&&rnd(i,j,9)<.4)||(cidade?.tanque&&rnd(i,j,9)<cidade.tanque))b.tank={x:cx-sx*5,z:cz+sz*4};
  if(rnd(i,j,10)<.6)b.lantern={x:cx+sx*(hx-1.5),y:h+2,z:cz-sz*(hz-1.5)};
  return b}
export function near(x,z,r){const a=[];const add=b=>{if(b.dono)b=building(b.dono.i,b.dono.j);if(!b.marco||!a.includes(b))a.push(b)};for(let i=Math.round((x-r)/CELL);i<=Math.round((x+r)/CELL);i++)
  for(let j=Math.round((z-r)/CELL);j<=Math.round((z+r)/CELL);j++)add(building(i,j));return a}
// Altura do piso logo abaixo de y neste ponto.
export function piso(x,z,y){let f=0;for(const p of building(Math.round(x/CELL),Math.round(z/CELL)).partes)if(p.h<=y&&p.h>f&&Math.abs(x-p.cx)<p.hx&&Math.abs(z-p.cz)<p.hz)f=p.h;return f}
// Fração livre do segmento p→q antes de bater num prédio (1 = livre).
export function clear(p,q,list,pad=0){let best=1;
  for(const q0 of list)for(const b of q0.partes){let t0=0,t1=1,hit=true;
    for(const[o,d,lo,hi]of[[p.x,q.x-p.x,b.cx-b.hx-pad,b.cx+b.hx+pad],[p.y,q.y-p.y,b.y0?b.y0-pad:-1,b.h+pad],[p.z,q.z-p.z,b.cz-b.hz-pad,b.cz+b.hz+pad]]){
      if(Math.abs(d)<1e-9){if(o<=lo||o>=hi){hit=false;break}continue}
      let a=(lo-o)/d,c=(hi-o)/d;if(a>c)[a,c]=[c,a];t0=Math.max(t0,a);t1=Math.min(t1,c);if(t0>=t1){hit=false;break}}
    if(hit&&t0<best)best=t0}
  return best}
export function create(){const b=building(0,0);
  return{x:b.cx,y:b.h+HALF,z:b.cz,vx:0,vy:0,vz:0,ground:true,rope:null,lock:0,wall:null,wallT:0,climb:null,push:0,heroi:'vagalume',k:1,en:1,ativo:false,duplo:false,antes:false,giro:null,girou:'',coiote:0,rola:0,walk:0,lit:new Set(),events:[]}}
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
  // Mola: cada salto gasta metade da energia, que volta sozinha
  if(h==='mola'){s.en=s.livre?1:Math.min(1,s.en+dt/(s.ground||s.climb?2.5:6));s.saltou=Math.max(0,(s.saltou||0)-dt);s.ativo=s.saltou>0;
    if(novo&&s.en>=.5&&!s.saltou){s.en-=.5;const n=s.climb||s.wall,m=Math.hypot(inp.mx,inp.mz)||1;s.rope=null;s.climb=s.wall=null;s.wallT=0;s.giro=null;s.ground=false;s.y+=.03;s.vy=s.y>190?6:25;s.lock=.25;s.saltou=.45;
      if(n){s.vx=n.x*9;s.vz=n.z*9}else{s.vx+=inp.mx/m*8;s.vz+=inp.mz/m*8}s.events.push('poder')}return}
  if(h==='parafuso'||h==='mare'){
    const quer=ap&&!s.rope&&(h!=='mare'||s.ground||s.climb),pode=era?s.en>0:s.en>.12;s.ativo=quer&&pode;
    if(s.ativo){s.en=s.livre?1:Math.max(0,s.en-dt/(h==='mare'?7:6)); // no Passeio livre a energia não acaba
     if(h==='parafuso'){s.climb=null;if(s.ground){s.ground=false;s.vy=5;s.y+=.03}}}
    else if(h==='mare'||s.ground||s.climb||s.rope)s.en=Math.min(1,s.en+dt/3)}
  else if(h==='dobra')s.ativo=ap&&!s.ground&&!s.rope&&!s.climb;
  else s.ativo=false;
  if(s.ativo&&!era)s.events.push('poder')}
export function setHeroi(s,id){s.heroi=id;s.giro=null;s.rola=s.coiote=0;if(s.k<1)s.y+=HALF*(1-s.k);s.k=1;s.en=1;s.ativo=s.duplo=s.antes=false}
function climb(s,inp,dt){
  const n=s.climb,b=n.p,ax=s.x,ay=s.y,az=s.z,H=HALF*s.k,R=RAD*s.k,sp=s.ativo&&s.heroi==='mare'?20:3+(inp.run||7)*.35;
  const into=-(inp.mx*n.x+inp.mz*n.z),tx=-n.z,tz=n.x,side=inp.mx*tx+inp.mz*tz,k=Math.min(1,14*dt);
  s.vy+=(into*sp-s.vy)*k;const v=s.vx*tx+s.vz*tz,l=v+(side*sp*.8-v)*k;s.vx=tx*l;s.vz=tz*l;
  s.x+=s.vx*dt;s.y+=s.vy*dt;s.z+=s.vz*dt;
  if(n.x){s.x=b.cx+n.x*(b.hx+R);s.z=Math.max(b.cz-b.hz+.2,Math.min(b.cz+b.hz-.2,s.z))}
  else{s.z=b.cz+n.z*(b.hz+R);s.x=Math.max(b.cx-b.hx+.2,Math.min(b.cx+b.hx-.2,s.x))}
  // beirada acima: contorna se for curta, senão para; parede ao lado: não atravessa
  if(cidade)for(const p of building(Math.round(s.x/CELL),Math.round(s.z/CELL)).partes){if(p===b||s.y-H>=p.h-.05||s.y+H<=p.y0)continue;
    if(Math.abs(s.x-p.cx)>=p.hx+R-.02||Math.abs(s.z-p.cz)>=p.hz+R-.02)continue;
    if(ay-H>=p.h-.3){s.y=p.h+H;s.vy=0;s.climb=s.wall=null;s.wallT=0;s.ground=true;return}
    const fora=n.x?p.hx+R-(s.x-p.cx)*n.x:p.hz+R-(s.z-p.cz)*n.z;
    if(fora<4.2&&s.vy>=0&&into>.3){s.climb=s.wall={x:n.x,z:n.z,p};if(n.x)s.x+=n.x*fora;else s.z+=n.z*fora;s.y=Math.max(s.y,p.y0+.1);s.wallT=.18;return}
    s.x=ax;s.y=ay;s.z=az;s.vx=s.vz=0;s.vy=Math.min(0,s.vy)}
  const w=s.walk;s.walk+=Math.hypot(s.vy,l)*dt/1.1;if(Math.floor(w)!==Math.floor(s.walk))s.events.push('ima');
  s.wall=n;s.wallT=.18;
  if(b.y0&&s.y+H*.4<b.y0){s.climb=s.wall=null;s.wallT=0;return}
  if(s.y-H>=b.h-.05&&s.vy>0){s.climb=s.wall=null;s.wallT=0;s.y=b.h+H+.02;s.vy=4;s.vx=-n.x*4;s.vz=-n.z*4}
  else if(s.y<=H&&s.vy<=0){s.y=H;s.vy=0;s.climb=s.wall=null;s.wallT=0;s.ground=true}
}
// altura do piso logo abaixo dos pés
export function piso_(s){let f=0;const H=HALF*s.k;for(const b of building(Math.round(s.x/CELL),Math.round(s.z/CELL)).partes)if(Math.abs(s.x-b.cx)<b.hx&&Math.abs(s.z-b.cz)<b.hz&&b.h<=s.y-H+.3)f=Math.max(f,b.h);return f}
// Manobra no ar: a direção do joystick, em relação à câmera, escolhe qual.
export const DUR=.6;
function gira(s,inp){const f=inp.mx*inp.fx+inp.mz*inp.fz,l=inp.mz*inp.fx-inp.mx*inp.fz,m=Math.hypot(f,l);
  s.giro=m<.3?{e:'y',g:1,nome:'Pirueta',t:0}:Math.abs(f)>=Math.abs(l)?{e:'x',g:f>0?-1:1,nome:f>0?'Mortal':'Mortal de costas',t:0}:{e:'z',g:l>0?-1:1,nome:'Parafuso',t:0};
  if(s.vy<0)s.vy*=.55;s.events.push('manobra')}
// Os monumentos têm várias caixas: se empurrar de uma leva para dentro de outra, volta para a posição anterior e solta.
function preso(s){const H=HALF*s.k;if(s.y<H-.005)return true;
  for(const p of building(Math.round(s.x/CELL),Math.round(s.z/CELL)).partes)if(Math.abs(s.x-p.cx)<p.hx-.02&&Math.abs(s.z-p.cz)<p.hz-.02&&s.y-H<p.h-.3&&s.y+H>(p.y0||0)+.1)return true;
  return false}
export function step(s,inp,dt){
  if(s.vento&&!s.ground&&!s.climb){s.vx+=s.vento.x*dt;s.vz+=s.vento.z*dt}
  if(!cidade)return passo(s,inp,dt);
  const x=s.x,y=s.y,z=s.z,k=s.k,at=s.ativo;passo(s,inp,dt);if(!preso(s))return;
  if(s.k>k){s.k=k;s.ativo=at} // sem espaço para crescer
  s.x=x;s.y=y;s.z=z;s.vx=s.vz=0;s.vy=Math.min(0,s.vy);s.climb=s.wall=null;s.wallT=0;s.lock=.2;s.ground=s.y-HALF*s.k<.01}
function passo(s,inp,dt){
  const{mx,mz}=inp;poder(s,inp,dt);const H=HALF*s.k,R=RAD*s.k,mini=s.k<1,he=s.heroi;s.lock=Math.max(0,s.lock-dt);s.wallT=Math.max(0,s.wallT-dt);if(!s.wallT)s.wall=null;
  s.coiote=Math.max(0,s.coiote-dt);s.rola=Math.max(0,s.rola-dt);
  if(s.giro){if(s.rope||s.climb||s.wall)s.giro=null;else if((s.giro.t+=dt)>=DUR){s.girou=s.giro.nome;s.giro=null;s.events.push('girou')}}
  // apertou Pulo um instante antes de tocar o chão: o pulo sai quando tocar
  const cedo=inp.jump&&!s.ground&&!s.wall&&!s.rope&&!s.duplo&&s.coiote<=0&&s.vy<-2&&s.y-H-piso_(s)<Math.min(2.6,-s.vy*.14);
  if(inp.jump&&!cedo){inp.jump=false;
    if(s.ground||(s.coiote>0&&!s.wall&&!s.rope)){s.coiote=0;s.ground=false;s.vy=11.5;s.lock=.16;s.duplo=mini;s.events.push('pulo')}
    else if(s.wall&&!s.rope){s.climb=null;s.vx+=s.wall.x*11;s.vz+=s.wall.z*11;s.vy=11;s.lock=.2;s.wall=null;s.wallT=0;s.events.push('pulo','salto')}
    else if(s.duplo&&!s.rope){s.duplo=false;s.vy=10.5;s.lock=.12;s.events.push('pulo')}
    else if(!s.rope&&!s.giro&&!s.climb)gira(s,inp)}
  if(s.rope&&!inp.hold){s.rope=null;s.events.push('solta');
    // soltar na subida, com velocidade, dá um impulso
    const v=Math.hypot(s.vx,s.vy,s.vz);if(he!=='dobra'&&v>15&&s.vy>v*.3&&s.vy<v*.88){const k=Math.min(1.12,VMAX/v);s.vx*=k;s.vy*=k;s.vz*=k;s.events.push('perfeita')}}
  if(!s.ground&&inp.hold&&!s.rope&&s.lock<=0){const a=pick(s,inp.fx,inp.fz);
    if(a){s.rope={a,L:Math.hypot(a.x-s.x,a.y-s.y,a.z-s.z)};s.events.push('cabo')}}
  if(s.climb){climb(s,inp,dt);lanterns(s);return}
  const oldFeet=s.y-H;
  if(s.ground){
    const sp=s.ativo&&he==='mare'?30:naAgua(s.x,s.z)?Math.min(cidade?6:3.5,inp.run||7):inp.run||7;let ax=mx*sp-s.vx,az=mz*sp-s.vz;const m=Math.hypot(ax,az),k=Math.min(1,(s.rola>0&&Math.hypot(s.vx,s.vz)>sp?16:60)*dt/(m||1));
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
    if(s.ativo&&he==='parafuso'){s.vy+=((s.y>190?0:10.5)-s.vy)*Math.min(1,14*dt);const q=Math.min(1,2.2*dt);s.vx+=(mx*17-s.vx)*q;s.vz+=(mz*17-s.vz)*q}
    if(s.ativo&&he==='dobra'&&s.vy<-2.6){s.vy+=(-2-s.vy)*Math.min(1,26*dt);const q=Math.min(1,1.3*dt),fx=mx||mz?mx:0,fz=mx||mz?mz:0;s.vx+=(fx*21-s.vx)*q;s.vz+=(fz*21-s.vz)*q}
    if(s.wall&&!s.rope&&s.vy<-4)s.vy+=(-4-s.vy)*Math.min(1,30*dt);
  }
  s.x+=s.vx*dt;s.z+=s.vz*dt;if(!s.ground)s.y+=s.vy*dt;
  if(s.rope){const r=s.rope,dx=s.x-r.a.x,dy=s.y-r.a.y,dz=s.z-r.a.z,d=Math.hypot(dx,dy,dz);
    if(d>r.L){const nx=dx/d,ny=dy/d,nz=dz/d,vr=s.vx*nx+s.vy*ny+s.vz*nz;
      s.x=r.a.x+nx*r.L;s.y=r.a.y+ny*r.L;s.z=r.a.z+nz*r.L;if(vr>0){s.vx-=vr*nx;s.vy-=vr*ny;s.vz-=vr*nz}}}
  // colisão com o prédio mais perto e com a rua
  let floor=s.y-H<=0?0:null;
  for(const b of building(Math.round(s.x/CELL),Math.round(s.z/CELL)).partes){
    const dx=s.x-b.cx,dz=s.z-b.cz,ox=b.hx+R-Math.abs(dx),oz=b.hz+R-Math.abs(dz),feet=s.y-H;
    if(ox>0&&oz>0&&feet<=b.h&&(!b.y0||s.y+H>b.y0)){
      if(oldFeet>=b.h-.45&&s.vy<=0.01)floor=Math.max(floor??0,b.h);
      else if(b.y0&&oldFeet+2*H<=b.y0+.4&&s.vy>=0&&!s.ground){s.y=b.y0-H-.01;s.vy=0} // bateu a cabeça
      else{const n={x:0,z:0,p:b};if(ox<oz){n.x=Math.sign(dx)||1;s.x+=n.x*ox;const v=s.vx*n.x;if(v<0)s.vx-=v*n.x}
        else{n.z=Math.sign(dz)||1;s.z+=n.z*oz;const v=s.vz*n.z;if(v<0)s.vz-=v*n.z}
        const into=-(mx*n.x+mz*n.z);s.push=s.ground&&into>.7?s.push+dt:0;
        if(!s.ground){if(!s.wall)s.events.push('parede');s.wall=n;s.wallT=.18}
        if(!s.rope&&s.lock<=0&&(s.ground?s.push>.15:into>.5)){s.climb=s.wall=n;s.ground=false;s.push=0;s.vy=Math.max(-3,Math.min(5,s.vy));s.y+=.02;s.events.push('ima');lanterns(s);return}}
    }else if(s.wall?.p===b&&!s.rope&&!s.ground&&feet<b.h&&Math.hypot(s.vx,s.vz)<6&&(s.wall.x?ox>-.08&&oz>0:oz>-.08&&ox>0))s.wallT=.18}
  if(floor!==null){if(s.rope){s.y=Math.max(s.y,floor+H);if(s.vy<0)s.vy=0}
    else if(s.vy<=0){if(!s.ground){s.impacto=-s.vy;if(s.vy<-6)s.events.push('pouso');
      if(s.giro){if(s.giro.t>DUR*.72){s.girou=s.giro.nome;s.events.push('girou')}else{s.vx*=.35;s.vz*=.35;s.events.push('tombo')}s.giro=null}
      const vh=Math.hypot(s.vx,s.vz);if(vh>13&&s.vy<-9&&vh>.5){s.rola=.5;s.events.push('rola')}}s.y=floor+H;s.vy=0;s.ground=true;s.wall=null;s.wallT=0}}
  else if(s.ground){s.ground=false;s.coiote=.12}
  lanterns(s);
}
function lanterns(s){
  for(const q of near(s.x,s.z,6)){const l=q.lantern;if(l&&!s.lit.has(q.k)&&Math.hypot(l.x-s.x,l.y-s.y,l.z-s.z)<5){s.lit.add(q.k);s.events.push('lanterna')}}
}
