// Ajuste automático da qualidade: cai quando precisa, volta quando dá e não se assusta com um engasgo.
import assert from 'assert';import {cria} from './ritmo.js';const ok=t=>console.log('ok  '+t);
// fps(r) diz quantos quadros por segundo o aparelho faz no estado atual
const roda=(r,seg,nivel,fps)=>{const ev=[];let t=0;while(t<seg){const d=1/fps(r,t);t+=d;const m=r.quadro(d,nivel);if(m)ev.push(m)}return ev};
{const r=cria();assert.deepEqual(roda(r,120,2,()=>60),[]);ok('60 estável não muda nada')}
{const r=cria();let n=0;const ev=[];for(let i=0;i<3600;i++){const m=r.quadro(i===300||i===1500?1:i%400<3?.05:1/60,2);if(m)ev.push(m)}assert.deepEqual(ev,[]);ok('engasgos isolados não baixam a qualidade')}
{const r=cria();const ev=roda(r,60,2,()=>30);assert.equal(ev.at(-1),'limite');assert.deepEqual([r.passo,r.queda],[0,0]);ok('aparelho preso em 30: mantém o nível escolhido')}
{const r=cria();const ev=roda(r,60,3,()=>45);assert.deepEqual([r.passo,r.queda],[0,0]);ok('preso em 45: idem')}
{const r=cria(),peso=r=>(2-r.queda)*10+(3-r.passo)*2;const ev=roda(r,200,2,r=>r.queda>=1?60:14);assert.equal(r.queda,1);assert(ev.includes('efeitos')&&ev.includes('nivel'));
 assert.equal(r.passo,0);r.quente();assert(r.tenta());assert.equal(r.queda,0);roda(r,60,2,r=>r.queda>=1?60:14);assert.equal(r.queda,1);roda(r,100,2,()=>60);assert(!r.tenta());ok('fraco demais para o Alto: cai um nível, tenta voltar uma vez e para de insistir')}
{const r=cria();roda(r,14,2,()=>20);assert(r.passo||r.queda);roda(r,200,2,()=>60);while(r.tenta())roda(r,200,2,()=>60);assert.deepEqual([r.passo,r.queda],[0,0]);ok('lentidão passageira: volta tudo sozinho')}
{const r=cria();roda(r,120,2,r=>r.queda>=1?60:32);assert.equal(r.queda,1);ok('limitado pela quantidade de coisas, não pela resolução: desce o nível')}
{const r=cria();roda(r,120,3,r=>r.queda>=3?60:32);assert.equal(r.queda,3);ok('idem quando só o Baixo resolve')}
{const r=cria();roda(r,60,2,()=>30);const n=cria();assert(r.teto>0);n.teto=r.teto;assert.deepEqual(roda(n,60,2,()=>30),[]);ok('limite do aparelho lembrado: não testa de novo ao abrir')}
{const r=cria();const ev=roda(r,900,2,r=>r.passo?60:40);assert(ev.length<16,'oscilou '+ev.length);ok('não fica indo e voltando ('+ev.length+' mudanças em 15 minutos)')}
{const r=cria();roda(r,60,2,()=>8);assert(r.queda>0);r.zera();assert.deepEqual([r.passo,r.queda],[0,0]);ok('escolher de novo nos ajustes recomeça')}
