// Testes do núcleo: node vagalume/teste.mjs
import fs from 'node:fs';import assert from 'node:assert/strict';
const html=fs.readFileSync(new URL('./index.html',import.meta.url),'utf8');
const Core=new Function(html.match(/<script id="core">([\s\S]*?)<\/script>/)[1]+';return Core')();
const DT=1/120,ok=n=>console.log('ok -',n);
{const a=JSON.stringify([-900,-1,0,5,900].map(Core.building));Core.clear();assert.equal(JSON.stringify([-900,-1,0,5,900].map(Core.building)),a);ok('a cidade é sempre a mesma')}
{for(let x=-60000;x<60000;x+=37)for(const d of[-1,1]){const s=Core.create();s.x=x;s.y=-Core.FOOT;assert(Core.pick(s,d),'sem ponto em '+x)}ok('sempre há ponto ao alcance da rua')}
{const s=Core.create();for(let i=0;i<600;i++)Core.step(s,{dir:0},DT);assert(s.ground&&s.y<-400);ok('fica parado no telhado')}
{const s=Core.create();s.ground=false;s.x=Core.building(0).x-30;for(let i=0;i<600;i++)Core.step(s,{dir:0},DT);assert(s.ground&&s.y===-Core.FOOT);
 const x=s.x;for(let i=0;i<120;i++)Core.step(s,{dir:1},DT);assert(s.x>x+200);ok('cai na rua sem perder e anda')
 const inp={dir:1,hold:true,jump:true};for(let i=0;i<60;i++)Core.step(s,inp,DT);assert(s.rope);
 for(let i=0;i<1200;i++){Core.step(s,inp,DT);assert(s.y<=-Core.FOOT+.01);if(s.rope)assert(Math.hypot(s.x-s.rope.a.x,s.y-s.rope.a.y)<=s.rope.L+15)}ok('sobe da rua com o cabo, e o cabo não estica');
 const v=[s.vx,s.vy];inp.hold=false;inp.dir=0;Core.step(s,inp,DT);assert(Math.abs(s.vx-v[0])<1&&Math.abs(s.vy-v[1])<20);ok('soltar conserva a velocidade')}
for(const d of[-1,1]){const s=Core.create();const inp={dir:d,hold:false,jump:false};const x0=s.x;let ropes=0;
 for(let i=0;i<120*60;i++){if(s.ground)inp.jump=true;
  if(s.rope){const f=(s.x-s.rope.a.x)*d;if(f>s.rope.L*.55||(f>0&&s.vx*d<80))inp.hold=false}else if(s.vy>-50)inp.hold=true;
  Core.step(s,inp,DT);ropes+=s.events.filter(e=>e==='cabo').length;s.events.length=0;assert(Number.isFinite(s.x+s.y))}
 const dist=(s.x-x0)*d;console.log('  ',d,'distância em 60 s:',Math.round(dist),'cabos:',ropes,'lanternas:',s.lit.size);assert(dist>12000&&ropes>15);}
{for(let i=-300;i<300;i++)for(const d of[-1,1]){const b=Core.building(i),s=Core.create();s.x=b.x+b.w/2;s.y=b.top-Core.FOOT;s.ground=true;const inp={dir:d,hold:true,jump:true};let got=false;for(let k=0;k<96&&!got;k++){Core.step(s,inp,DT);got=!!s.rope}assert(got,'sem cabo no telhado '+i)}ok('dá para lançar o cabo pulando de qualquer telhado')}
ok('atravessa a cidade balançando nos dois sentidos');
