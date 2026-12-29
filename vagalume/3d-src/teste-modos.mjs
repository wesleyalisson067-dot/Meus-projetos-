import assert from 'node:assert/strict';import * as C from './core.js';import * as M from './modos.js';import {HEROIS} from './herois.js';
// uso: node teste-modos.mjs [mapa 0-15] [herói]
const BIO=+(process.argv[2]||0),HEROI=process.argv[3]||'vagalume';C.setBioma(BIO);M.refazFases();
assert(HEROIS.some(h=>h.id===HEROI),'herói desconhecido: '+HEROI);
const DT=1/120,ok=n=>console.log('ok -',n),I=()=>({mx:0,mz:0,fx:0,fz:-1,run:11,hold:false,jump:false});
const at=([i,j])=>{const b=C.building(i,j),s=C.create();Object.assign(s,{x:b.cx,y:b.h+C.HALF,z:b.cz});return s};
assert.equal(M.FASES.length,12);assert(M.FASES.every(f=>C.cidade?!C.building(...f.inicio).aberto&&C.building(...f.fim).marco:C.building(...f.inicio).d===f.d));ok('12 fases com começo e destino certos');
if(C.cidade)for(const f of M.FASES)for(const a of f.arcos)assert(C.rua(a.x,a.z));else for(const f of M.FASES)for(const a of f.arcos){const b=C.building(Math.round(a.x/44),Math.round(a.z/44));assert(Math.abs(a.x-b.cx)>b.hx+4||Math.abs(a.z-b.cz)>b.hz+4)}ok('os arcos ficam no meio da rua');
// robô: corre pela rua, lança o cabo perto dos arcos e escala até o destino
// monumentos abertos por baixo: por onde se sobe (de onde sair, para onde ir e até que altura)
const VIA={'Teleférico do Horto':[0,21,0,12.6,13.2],'Porto dos Dirigíveis':[0,15,0,0,39.5],'Jardins no Ar':[0,19,0,3,59.5],'Aro Suspenso':[33,24,20,24,36],'Torre de TV':[13,7,7,7,14],'Torre Eiffel':[31,21,14,14,24],'Torre de Tóquio':[17,11,4,4,33],'MASP':[18,5.2,12,5.2,21],'Arco do Triunfo':[18,0,0,0,27],'Portal de Meiji':[14,0,0,0,16],'Skytree':[14,0,0,0,94],'Ponte JK':[-43,0,-30,0,8],'Ponte do Brooklyn':[-43,0,-30,0,12],'Mirante da Ponte Estaiada':[-43,0,-30,0,12],'Ponte Metálica':[-43,0,-30,0,9],'Tower Bridge':[0,20,0,0,9],'Ponte Estaiada':[0,20,0,0,10],'Cristo Redentor':[0,64,0,0,70]};
const T=[];for(const f of M.FASES){let chegou=false;const m=M.fase(f.n),s=at(f.inicio),q=I();C.setHeroi(s,HEROI);let prev=null,passo=0,k=0,melhor=1e9,desde=0,volta=null,desce=null,t0=0,lanca=16,sorte=f.n+7;const R=()=>(sorte=(sorte*16807)%2147483647)/2147483647;
  for(;k<120*400&&!m.fim;k++){if(m.passo!==passo){prev=f.arcos[passo];passo=m.passo;t0=k;lanca=16}if((C.cidade||C.bioma)&&k-t0>1200){t0=k;lanca=8+R()*18}const a=m.alvo;let tx=a.x,tz=a.z;
    if(prev&&passo<f.arcos.length&&Math.abs(a.x-prev.x)>1&&Math.abs(a.z-prev.z)>1){const cx=prev.ax==='z'?prev.x:a.x,cz=prev.ax==='z'?a.z:prev.z;if(prev.ax==='z'?Math.abs(s.z-cz)>3:Math.abs(s.x-cx)>3){tx=cx;tz=cz}}
    const dx=tx-s.x,dz=tz-s.z,d=Math.hypot(dx,dz)||1;q.mx=dx/d;q.mz=dz/d;q.fx=q.mx;q.fz=q.mz;
    const perto=passo<f.arcos.length&&tx===a.x&&tz===a.z&&d<lanca&&s.y<6;const cabo=HEROI==='vagalume';if(perto&&s.ground&&s.y<2&&(cabo||HEROI==='mare'))q.jump=true;q.hold=perto&&(!s.ground||!cabo)&&(!['dobra','galinha'].includes(HEROI)||k%30>6);
    const mc=C.building(...f.fim).marco,via=mc&&VIA[mc.nome];
    if(via&&passo>=f.arcos.length&&s.y<via[4]){const o=(mc.n-1)/2*44,cx=mc.i*44+o,cz=mc.j*44+o,X=cx+via[chegou?2:0]-s.x,Z=cz+via[chegou?3:1]-s.z,l=Math.hypot(X,Z)||1;if(l<1.5)chegou=true;q.mx=q.fx=X/l;q.mz=q.fz=Z/l}
    // embaixo de uma plataforma: dá a volta por um lado qualquer e tenta de novo, como uma pessoa faria
    if(C.cidade&&passo>=f.arcos.length){const falta=Math.max(0,a.y-s.y)+Math.hypot(a.x-s.x,a.z-s.z)*.3;if(falta<melhor-.5){melhor=falta;desde=k}
      if(volta&&k>volta.ate){volta=null;desde=k;melhor=1e9;if(s.y<3)chegou=false}if(!volta&&k-desde>720){const g=R()*6.28,r=6+R()*(C.building(...f.fim).marco.n*22);volta={x:a.x+Math.cos(g)*r,z:a.z+Math.sin(g)*r,ate:k+120*(2+R()*5)};if(s.climb&&R()<.6)q.jump=true}
      if(volta){const X=volta.x-s.x,Z=volta.z-s.z,l=Math.hypot(X,Z)||1;q.mx=q.fx=X/l;q.mz=q.fz=Z/l;if(l<1)volta.ate=0}}
    // parou numa passarela bem em cima do caminho: sai pela lateral e continua pela rua
    if(s.ground&&s.y>20&&d<6&&passo<f.arcos.length){const c=C.building(Math.round(s.x/44),Math.round(s.z/44)),p=(c.pontes||[]).find(p=>Math.abs(s.x-p.cx)<p.hx+.6&&Math.abs(s.z-p.cz)<p.hz+.6);if(p)desce={k:k+90,x:p.cz===c.cz?0:1}}
    if(desce&&k<desce.k){q.mx=q.fx=desce.x;q.mz=q.fz=1-desce.x}
    const n=s.events.length;C.step(s,q,DT);M.tick(m,s,s.events.slice(n),DT);s.events.length=0}
  assert.equal(m.fim,'vitoria',`fase ${f.n+1} (${f.nome}) travou no passo ${m.passo}`);T.push(`${f.n+1}: ${m.tempo.toFixed(0)}s (3★ ${f.ouro}, 2★ ${f.prata})`)}
console.log('  ',T.join(' | '));ok('todas as 12 fases têm como terminar');
assert.equal(M.estrelas(M.FASES[0],1),3);assert.equal(M.estrelas(M.FASES[0],M.FASES[0].prata),2);assert.equal(M.estrelas(M.FASES[0],999),1);ok('estrelas pelo tempo');
{const m=M.corrida(5),s=at([0,0]);for(let i=0;i<1200;i++)M.tick(m,s,[],DT);assert.equal(m.luz,45);ok('a luz só começa a gastar quando você sai');
 s.ground=false;for(let i=0;i<120*46;i++)M.tick(m,s,[],DT);assert.equal(m.fim,'luz');ok('sem luz, a corrida acaba')}
{const m=M.corrida(5),s=at([0,0]);s.ground=true;s.y=C.HALF;s.vx=5;M.tick(m,s,[],DT);assert.equal(m.fim,'rua');ok('cair na rua acaba a corrida')}
{const m=M.corrida(9),s=at([0,0]);s.ground=false;for(let e=0;e<6;e++)M.tick(m,s,['cabo'],DT);assert.equal(m.mult,3);
 for(let n=0;n<40;n++){const a=m.alvo,p=m.pontos;assert(m.ganho>=m.dist/12+4.9);assert(a.cel.some(Number.isInteger));Object.assign(s,{x:a.x,y:a.y+5,z:a.z});assert.deepEqual(M.tick(m,s,[],DT),['entrega']);assert.equal(m.pontos-p,300);assert(m.luz<=M.LUZ_MAX);assert(Math.hypot(m.alvo.x-a.x,m.alvo.z-a.z)>40)}
 assert.equal(m.dist,6*44);ok('entregas dão pontos com bônus, recarregam a luz e ficam mais longe');s.ground=true;s.y=30;M.tick(m,s,[],DT);assert.equal(m.mult,1);ok('pousar no telhado zera o bônus, sem perder')}
