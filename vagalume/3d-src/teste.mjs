import assert from 'node:assert/strict';import * as C from './core.js';
const DT=1/120,ok=n=>console.log('ok -',n),I=o=>({mx:0,mz:0,fx:0,fz:-1,hold:false,jump:false,...o});
const inside=s=>{const b=C.building(Math.round(s.x/C.CELL),Math.round(s.z/C.CELL));return b.partes.some(p=>Math.abs(s.x-p.cx)<p.hx+C.RAD-.02&&Math.abs(s.z-p.cz)<p.hz+C.RAD-.02&&s.y-C.HALF<p.h-.5&&s.y+C.HALF>p.y0+.1)};
for(let i=-60;i<60;i++)for(let j=-9;j<9;j++)for(const[ox,oz]of[[22,0],[22,22],[0,22],[15,9],[-15,-15],[22,11]])for(const[fx,fz]of[[1,0],[-1,0],[0,1],[0,-1]])
  assert(j===C.VIA&&oz===22||C.pick({x:i*44+ox,y:.9,z:j*44+oz},fx,fz));ok('sempre há ponto ao alcance da rua');
for(let i=-20;i<20;i++)for(let j=-20;j<20;j++){const b=C.building(i,j);if(b.aberto)continue;const s=C.create();s.x=b.topo.cx;s.z=b.topo.cz;s.y=b.h+.9;const q=I({hold:true,jump:true});let g=false;for(let k=0;k<90&&!g;k++){C.step(s,q,DT);g=!!s.rope}assert(g,'telhado '+b.k)}ok('dá para lançar o cabo de qualquer telhado');
{const s=C.create(),y=s.y;for(let k=0;k<600;k++)C.step(s,I(),DT);assert(s.ground&&s.y===y);ok('fica parado no telhado');
 const q=I({mx:1,fx:1,fz:0});for(let k=0;k<1500;k++){if(s.x>17)q.mx=0;C.step(s,q,DT);assert(!inside(s))}assert(s.ground&&s.y===C.HALF);ok('cai na rua sem perder')}
{const b=C.building(0,0),s=C.create();s.ground=false;s.x=b.hx+1;s.y=20;s.vx=-10;const q=I();for(let k=0;k<120;k++)C.step(s,q,DT);
 assert(s.wall&&s.vy>-5&&s.vy<0);ok('desliza devagar na parede');q.jump=true;q.mx=0;C.step(s,q,DT);assert(s.vx>9&&s.vy>9);ok('empurra a parede com o pulo')}
{const s=C.create();s.x=22;s.z=11;s.y=.9;const q=I({mz:-1,hold:true,jump:true});for(let k=0;k<30;k++)C.step(s,q,DT);assert(s.rope);
 for(let k=0;k<200;k++)C.step(s,q,DT);const v=Math.hypot(s.vx,s.vz);q.hold=false;q.mz=0;C.step(s,q,DT);const r=Math.hypot(s.vx,s.vz)/v;assert(r>.98&&r<1.13);ok('sobe da rua e soltar conserva a velocidade, ou dá impulso')}
{const n=[[1,0],[-1,0],[0,1],[0,-1]];for(const[x,z]of n)for(const run of[7,11]){const b=C.building(1,2),s=C.create();s.x=b.cx+x*(b.hx+1.5);s.z=b.cz+z*(b.hz+1.5);s.y=C.HALF;const q=I({mx:-x,mz:-z,run});
  let top=false;for(let k=0;k<120*20&&!top;k++){C.step(s,q,DT);assert(!inside(s),'dentro da parede');top=s.ground&&s.y>b.h}assert(top,'não chegou ao telhado')}ok('escala da rua até o telhado pelos quatro lados')}
{const b=C.building(0,0),s=C.create();s.ground=false;s.x=b.hx+1;s.y=15;const q=I({mx:-1});for(let k=0;k<120;k++)C.step(s,q,DT);assert(s.climb&&s.y>16);
 q.mx=0;for(let k=0;k<60;k++)C.step(s,q,DT);const y=s.y;for(let k=0;k<600;k++)C.step(s,q,DT);assert(s.climb&&Math.abs(s.y-y)<.01);ok('fica parado na parede');
 q.mz=1;for(let k=0;k<1200;k++)C.step(s,q,DT);assert(s.climb&&Math.abs(s.z)<b.hz);ok('anda de lado sem sair da parede');
 const t=C.create();Object.assign(t,structuredClone({...s,lit:undefined}),{lit:new Set()});const j=I({jump:true});C.step(t,j,DT);assert(!t.climb&&t.vx>9);
 const r=I({hold:true,jump:true});let g=false;for(let k=0;k<60&&!g;k++){C.step(t,r,DT);g=!!t.rope}assert(g);ok('pula da parede e lança o cabo');
 q.mz=0;q.mx=1;for(let k=0;k<1200&&!s.ground;k++)C.step(s,q,DT);assert(s.ground&&s.y===C.HALF);ok('desce até a rua')}
// o cabo prende em qualquer parte da parede, no sentido do movimento
{const P=new Set(),na=(a)=>C.near(a.x,a.z,6).some(b=>b.partes.some(p=>Math.abs(a.x-p.cx)<=p.hx+.07&&Math.abs(a.z-p.cz)<=p.hz+.07&&a.y<p.h&&a.y>=(p.y0||0)));let n=0;
 for(const[x,z]of[[1,0],[-1,0],[0,1],[0,-1]])for(let t=0;t<200;t+=1.7){const s=C.create();Object.assign(s,{x:22+x*t,z:22+z*t,y:6+t%14,ground:false,vx:x*20,vz:z*20});const a=C.mira(s,I({mx:x,mz:z,fx:-x,fz:-z}));assert(a,'sem ponto');
  const f=(a.x-s.x)*x+(a.z-s.z)*z;assert(f>4,'mirou para trás do movimento');if(a.kind==='parede'){n++;assert(na(a));P.add([a.x,a.y,a.z].map(v=>Math.round(v)).join())}}
 assert(n>400&&P.size>250,n+' '+P.size);ok('o cabo prende em centenas de pontos diferentes das paredes, à frente do movimento, mesmo com a câmera virada')}
{const mede=(v,m)=>{const s=C.create();Object.assign(s,{x:22,z:22,y:12,ground:false,vz:-v});const a=C.mira(s,I(m));return[a.x-s.x,a.z-s.z]};
 assert(-mede(30,{mz:-1})[1]>-mede(3,{mz:-1})[1]+2);const[dx,dz]=mede(15,{mx:1});assert(dx>8&&dx>Math.abs(dz)*.8);assert(mede(20,{})[1]<-4);ok('mais rápido mira mais longe; virar o joystick muda o alvo; sem joystick, segue a velocidade')}
for(const[x,z]of[[1,0],[-1,0],[0,1],[0,-1]]){const s=C.create();s.x=22;s.z=22;s.y=.9;const q=I({mx:x,mz:z,fx:x,fz:z});let n=0,w=0;
 for(let k=0;k<7200;k++){if(s.ground||(s.wall&&!s.rope))q.jump=true;
  if(s.rope){const f=(s.x-s.rope.a.x)*x+(s.z-s.rope.a.z)*z;if(f>s.rope.L*.5||(f>0&&s.vx*x+s.vz*z<2))q.hold=false}else if(s.vy<1)q.hold=true;
  C.step(s,q,DT);assert(!inside(s),'dentro do prédio');assert(Number.isFinite(s.x+s.y+s.z));n+=s.events.filter(e=>e==='cabo').length;w+=s.events.filter(e=>e==='parede').length;s.events.length=0}
 const d=(s.x-22)*x+(s.z-22)*z;console.log('  ',x,z,'metros em 60 s:',Math.round(d),'cabos',n,'paredes',w);assert(d>900&&w<6)}
ok('atravessa a cidade nas quatro direções sem entrar em prédios');
