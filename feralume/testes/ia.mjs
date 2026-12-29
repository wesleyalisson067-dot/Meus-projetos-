import assert from 'assert'; import { register } from 'module';
register('data:text/javascript,' + encodeURIComponent(`export async function resolve(s,c,n){return s==='three'?{url:new URL('../vendor/three/three.module.js','${import.meta.url}').href,shortCircuit:true}:n(s,c)}`));
const { Ser, Fichas } = await import('../js/ia.js'), { Fisica } = await import('../js/fisica.js'), T = await import('three');
const J = { fisica: new Fisica({ altura: () => 0, solo: () => 'grama' }), inimigos: [], feras: [], combate: new Fichas(1) }; let danos = 0;
const jg = J.jogador = { pos: new T.Vector3(0, 0, 0), vel: new T.Vector3(), vivo: true, raio: .35, time: 'jogador', receberDano: i => { danos += i.dano; return {}; } };
const novo = (x, z, o = {}) => { const s = new Ser(J, { x, y: 0, z, time: 'rei', ...o }); J.inimigos.push(s); return s; }, roda = t => { for (let i = 0; i < t * 30; i++) for (const s of J.inimigos) s.atualizar(1 / 30, 10); };
let g = novo(0, 15, { ry: Math.PI }); roda(12); assert.equal(g.estado, 'combate'); assert(danos > 0, 'deve golpear'); assert(g.dist(jg) < 5);
J.inimigos.length = 0; danos = 0; g = novo(0, 12, { ry: 0 }); roda(4); assert.equal(g.estado, 'parado', 'de costas não vê'); jg.ruido = 1.2; roda(4); assert.notEqual(g.estado, 'parado', 'ouve barulho'); jg.ruido = 0;
J.inimigos.length = 0; J.fisica.caixa(0, 0, 6, 30, 4, .5); g = novo(0, 12, { ry: Math.PI }); roda(6); assert.equal(g.estado, 'parado', 'muro tapa a visão');
const a = novo(3, 3, { ry: 0 }), b = novo(-3, 3, { ry: 0 }); a.alvo = b.alvo = jg; a.mudar('combate'); b.mudar('combate'); for (let i = 0; i < 300; i++) { for (const s of [a, b]) s.atualizar(1 / 30, 5); assert(!(a.atacando && b.atacando), 'um de cada vez'); }
a.receberDano({ dano: 999, de: jg, quebra: true }); assert(!a.vivo && a.estado === 'morto'); const p = new Ser(J, { x: 5, y: 0, z: 0, time: 'fera', d: { comportamento: 'presa' } }); p.alerta = 1; p.alvo = jg; for (let i = 0; i < 90; i++) p.atualizar(1 / 30, 5); assert(p.dist(jg) > 9, 'presa foge'); console.log('ia ok');
// corredor de 2,2 m com 5 guardas: ninguém se sobrepõe, todos ficam dentro, há fila
{ const { Combate, golpesDe } = await import('../js/combate.js'), { ITENS } = await import('../js/rpg/itens.js');
  const C = { fisica: new Fisica({ altura: () => 0, solo: () => 'pedra' }), inimigos: [], feras: [] }; new Combate(C);
  C.fisica.caixa(-1.4, 0, 6, .6, 3, 30); C.fisica.caixa(1.4, 0, 6, .6, 3, 30);
  const al = { pos: new T.Vector3(0, 0, 0), raio: .32, vivo: true, time: 'jogador', receberDano: () => ({ dano: 1 }) }; C.jogador = al;
  const L = [0, 1, 2, 3, 4].map(i => { const g = new Ser(C, { x: (i % 2) * .4 - .2, y: 0, z: 4 + i * .7, ry: Math.PI, time: 'rei' }); C.inimigos.push(g); g.alvo = al; g.p = 1; g.mudar('combate'); return g; });
  for (let i = 0; i < 360; i++) { const dt = C.combate.tempo.passo(1 / 30); for (const g of L) g.atualizar(dt, 5); C.combate.atualizar(dt); }
  let perto = 9; for (const a of L) for (const b of L) if (a !== b) perto = Math.min(perto, a.dist(b)); const z = L.map(g => g.pos.z).sort((a, b) => a - b);
  assert(perto > .6, 'amontoados ' + perto); assert(L.every(g => Math.abs(g.pos.x) < .9), 'atravessou parede'); assert(z[4] - z[0] > 3, 'sem fila ' + z);
  assert(golpesDe('martelo_korrun', 'machado').leves[0].dur > golpesDe('machado_lenha', 'machado').leves[0].dur); assert(golpesDe('escudo_guarda', 'nenhuma').bloqueio < 1); assert(ITENS.escudo_guarda && ITENS.martelo_korrun.vel < 1);
  console.log('ia corredor ok', perto.toFixed(2), z.map(v => v.toFixed(1)).join(' '));
  // bloqueador apara com escudo; arqueiro sem espaço atrás não fica preso andando contra a parede
  const e = L[0]; e.tipoRpg = 'escudeiro'; assert.equal(e.jeito, 'bloqueador'); e.est.guarda = true; e.postura = 1; e.ry = Math.PI; assert(e.receberDano({ dano: 20, de: al, forca: .5, dir: { x: 0, z: 1 } }).bloqueado);
  const w = new Ser(C, { x: 0, y: 0, z: 9, time: 'rei', d: { hab: 'investida' } }); C.inimigos.length = 0; C.inimigos.push(w); w.alvo = al; w.p = 1; w.mudar('combate'); w.ry = Math.PI; w.tHab = 0; let bateu = 0; al.receberDano = () => (bateu++, { dano: 1 }); C.combate.fichas.clear(); C.combate.ultima = -9;
  for (let i = 0; i < 120; i++) { w.p = 1; w.atualizar(1 / 30, 5); C.combate.atualizar(1 / 30); } assert(bateu > 0, 'investida não acertou'); console.log('habilidade ok'); }
