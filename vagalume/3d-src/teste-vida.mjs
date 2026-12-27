import assert from 'node:assert/strict';import * as C from './core.js';import * as V from './vida.js';const ok=n=>console.log('ok -',n);
let n=0,p=0;for(let t=0;t<40;t+=.13){const l=V.carros(130,-90,t,110);n+=l.length;
  for(let i=0;i<l.length;i++){const a=l[i],b=C.building(Math.round(a.x/44),Math.round(a.z/44));assert(Math.max(Math.abs(a.x-b.cx),Math.abs(a.z-b.cz))>18);
    for(let j=i+1;j<l.length;j++){const c=l[j],ex=(a.dx?2.4:.95)+(c.dx?2.4:.95),ez=(a.dz?2.4:.95)+(c.dz?2.4:.95);assert(Math.abs(a.x-c.x)>=ex||Math.abs(a.z-c.z)>=ez,'batida')}}
  for(const q of V.pessoas(130,-90,t,70)){p++;const b=C.building(Math.round(q.x/44),Math.round(q.z/44)),d=Math.max(Math.abs(q.x-b.cx),Math.abs(q.z-b.cz));assert(d<17&&(Math.abs(q.x-b.cx)>b.hx+.3||Math.abs(q.z-b.cz)>b.hz+.3))}}
assert(n&&p);ok('carros ficam na rua e nunca batem');ok('pessoas andam só na calçada, fora dos prédios');
{const a=V.carros(0,0,10,90)[0],s=C.create();Object.assign(s,{x:a.x+.3*a.dz,z:a.z,y:C.HALF,ground:true});assert(V.esbarra(s,[a])&&s.vy>5&&!s.ground);for(let i=0;i<200;i++)C.step(s,{mx:0,mz:0,fx:0,fz:-1},1/120);assert(s.ground&&Number.isFinite(s.x));ok('carro faz o herói saltar para o lado')}
