import assert from 'node:assert/strict';import * as C from './core.js';import * as M from './modos.js';
// uso: node teste-modos.mjs [bioma 0-4] [herói]
const BIO=+(process.argv[2]||0),HEROI=process.argv[3]||'vagalume';C.setBioma(BIO);M.refazFases();
const DT=1/120,ok=n=>console.log('ok -',n),I=()=>({mx:0,mz:0,fx:0,fz:-1,run:11,hold:false,jump:false});
const at=([i,j])=>{const b=C.building(i,j),s=C.create();Object.assign(s,{x:b.cx,y:b.h+C.HALF,z:b.cz});return s};
assert.equal(M.FASES.length,12);assert(M.FASES.every(f=>C.building(...f.inicio).d===f.d));ok('12 fases, 4 em cada bairro');
for(const f of M.FASES)for(const a of f.arcos){const b=C.building(Math.round(a.x/44),Math.round(a.z/44));assert(Math.abs(a.x-b.cx)>b.hx+4||Math.abs(a.z-b.cz)>b.hz+4)}ok('os arcos ficam no meio da rua');
// robô: corre pela rua, lança o cabo perto dos arcos e escala até o destino
const T=[];for(const f of M.FASES){const m=M.fase(f.n),s=at(f.inicio),q=I();C.setHeroi(s,HEROI);let prev=null,passo=0,k=0;
  for(;k<120*400&&!m.fim;k++){if(m.passo!==passo){prev=f.arcos[passo];passo=m.passo}const a=m.alvo;let tx=a.x,tz=a.z;
    if(prev&&passo<f.arcos.length&&Math.abs(a.x-prev.x)>1&&Math.abs(a.z-prev.z)>1){const cx=prev.ax==='z'?prev.x:a.x,cz=prev.ax==='z'?a.z:prev.z;if(prev.ax==='z'?Math.abs(s.z-cz)>3:Math.abs(s.x-cx)>3){tx=cx;tz=cz}}
    const dx=tx-s.x,dz=tz-s.z,d=Math.hypot(dx,dz)||1;q.mx=dx/d;q.mz=dz/d;q.fx=q.mx;q.fz=q.mz;
    const perto=passo<f.arcos.length&&tx===a.x&&tz===a.z&&d<16&&s.y<6;if(perto&&s.ground&&s.y<2)q.jump=true;q.hold=perto&&!s.ground;
    const n=s.events.length;C.step(s,q,DT);M.tick(m,s,s.events.slice(n),DT);s.events.length=0}
  assert.equal(m.fim,'vitoria',`fase ${f.n+1} travou no passo ${m.passo}`);T.push(`${f.n+1}: ${m.tempo.toFixed(0)}s (3★ ${f.ouro}, 2★ ${f.prata})`)}
console.log('  ',T.join(' | '));ok('todas as 12 fases têm como terminar');
assert.equal(M.estrelas(M.FASES[0],1),3);assert.equal(M.estrelas(M.FASES[0],M.FASES[0].prata),2);assert.equal(M.estrelas(M.FASES[0],999),1);ok('estrelas pelo tempo');
{const m=M.corrida(5),s=at([0,0]);for(let i=0;i<1200;i++)M.tick(m,s,[],DT);assert.equal(m.luz,45);ok('a luz só começa a gastar quando você sai');
 s.ground=false;for(let i=0;i<120*46;i++)M.tick(m,s,[],DT);assert.equal(m.fim,'luz');ok('sem luz, a corrida acaba')}
{const m=M.corrida(5),s=at([0,0]);s.ground=true;s.y=C.HALF;s.vx=5;M.tick(m,s,[],DT);assert.equal(m.fim,'rua');ok('cair na rua acaba a corrida')}
{const m=M.corrida(9),s=at([0,0]);s.ground=false;for(let e=0;e<6;e++)M.tick(m,s,['cabo'],DT);assert.equal(m.mult,3);
 for(let n=0;n<40;n++){const a=m.alvo,p=m.pontos;assert(m.ganho>=m.dist/12+4.9);assert(a.cel.some(Number.isInteger));Object.assign(s,{x:a.x,y:a.y+5,z:a.z});assert.deepEqual(M.tick(m,s,[],DT),['entrega']);assert.equal(m.pontos-p,300);assert(m.luz<=M.LUZ_MAX);assert(Math.hypot(m.alvo.x-a.x,m.alvo.z-a.z)>40)}
 assert.equal(m.dist,6*44);ok('entregas dão pontos com bônus, recarregam a luz e ficam mais longe');s.ground=true;s.y=30;M.tick(m,s,[],DT);assert.equal(m.mult,1);ok('pousar no telhado zera o bônus, sem perder')}
