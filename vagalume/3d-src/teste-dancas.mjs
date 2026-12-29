import assert from 'node:assert/strict';import {DANCAS,quadro,passo,dur16,SOM} from './dancas.js';
for(const{id}of DANCAS){let a=quadro(id,0),mov=0;for(let k=1;k<120*20;k++){const q=quadro(id,k/120);for(const m of['aL','aR','lL','lR'])for(let i=0;i<3;i++){assert(Number.isFinite(q[m][i])&&Math.abs(q[m][i])<3.2,id);const d=Math.abs(q[m][i]-a[m][i]);assert(d<.42,`${id} dá um tranco em ${m}`);mov+=d}
  assert(q.lL[2]<=0.001&&q.lR[2]<=0.001,id+': joelho para trás');assert(Math.abs(q.x)<.5&&q.y>-.7&&q.y<.9,id);a=q}assert(mov>1,id+' parada')}
console.log('ok - sete animações, sem tranco, sem joelho virado e sem sair do lugar');
{const B=60/SOM.jamal.bpm,L=[];let ant={'-1':0,1:0};for(let k=0;k<B*8*240;k++){const p=quadro('jamal',k/240).pes;for(const f of[-1,1]){if(ant[f]>0&&p[f]===0)L.push([+(k/240/B).toFixed(1),f])}ant=p}
 assert.deepEqual(L.slice(0,9).map(x=>x[0]),[1,2,2.5,3,4,5,6,6.5,7]);for(let i=1;i<9;i++)assert.equal(L[i][1],-L[i-1][1]);assert(quadro('jamal',B*3.6).x>.25&&quadro('jamal',B*7.6).x<-.25);
 for(const b of[1,2.02,5,6.02]){const q=quadro('jamal',b*B),f=L.find(x=>Math.abs(x[0]-b)<.1)[1];assert(q.ry*f<0||Math.abs(q.ry)<.24)}console.log('ok - Passinho do Jamal: um, dois, um-dois-três, pés alternados, para lá e para cá')}
assert(passo('jamal',0).bumbo&&passo('acenar',0)===null&&dur16('jamal')>.1);console.log('ok - batidas próprias');
