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
