import test from 'node:test';
import assert from 'node:assert/strict';
import { World, pieceKey } from '../src/shared/world.js';
import { Match } from '../src/shared/match.js';
import { createState, stepPlayer, computeShot, cameraPose } from '../src/shared/player.js';
import { buildTarget } from '../src/shared/building.js';
import { B, WALL, RAMP, FLOOR, ROOF, HALF, WEAPONS, RIFLE, SHOTGUN, SNIPER, PISTOL, TICK, PIECES } from '../src/shared/config.js';

const inp = (o = {}) => ({ s: 1, b: 0, y: 0, p: 0, w: 1, t: 0, r: 0, rt: 0, ...o });
const run = (s, w, n, o, ctx) => { for (let i = 0; i < n; i++) stepPlayer(s, inp(typeof o === 'function' ? o(i) : o), w, ctx); return s; };
const near = (a, b, e = 0.05) => assert.ok(Math.abs(a - b) <= e, `${a} ≈ ${b}`);

test('andar, correr e agachar têm velocidades distintas', () => {
  const w = new World(), v = (b) => { const s = run(createState(-20, 0, 24), w, 60, { b }); return Math.hypot(s.vx, s.vz); };
  near(v(B.FWD), 5.4); near(v(B.FWD | B.SPRINT), 7.8); near(v(B.FWD | B.CROUCH), 2.9);
});

test('pulo sobe cerca de 1,5 m e volta ao chão', () => {
  const w = new World(), s = createState(-20, 0, 20); let top = 0;
  for (let i = 0; i < 80; i++) { stepPlayer(s, inp({ b: i === 0 ? B.JUMP : 0 }), w); top = Math.max(top, s.y); }
  assert.ok(top > 1.3 && top < 1.8, `altura ${top}`); assert.equal(s.y, 0); assert.equal(s.gr, 1);
});

test('deslizar dá impulso, baixa o corpo e termina', () => {
  const w = new World(), s = createState(-20, 0, 26);
  run(s, w, 40, { b: B.FWD | B.SPRINT });
  run(s, w, 1, { b: B.FWD | B.SPRINT | B.CROUCH });
  assert.ok(s.sl > 0); assert.ok(Math.hypot(s.vx, s.vz) > 10);
  run(s, w, 60, { b: B.FWD | B.SPRINT | B.CROUCH });
  assert.equal(s.sl, 0); assert.ok(Math.hypot(s.vx, s.vz) < 3.2);
});

test('limites da arena seguram o jogador em todas as direções', () => {
  for (const y of [0, 1.57, 3.14, 4.71]) {
    const w = new World(), s = run(createState(20, 0, 20), w, 900, (i) => ({ b: B.FWD | B.SPRINT | (i % 40 ? 0 : B.JUMP), y }));
    assert.ok(Math.abs(s.x) <= HALF && Math.abs(s.z) <= HALF);
  }
});

test('sobe a rampa estática até a praça e bate no bloco pela lateral', () => {
  const w = new World();
  const s = run(createState(-10, 0, 2), w, 70, { b: B.FWD, y: -Math.PI / 2 });
  near(s.y, 3, 0.02); assert.ok(s.x > -4.5);
  const q = run(createState(-10, 0, -2), w, 120, { b: B.FWD, y: -Math.PI / 2 });
  near(q.x, -4.35, 0.15); assert.equal(q.y, 0);
});

test('parede construída bloqueia; porta editada deixa passar', () => {
  const w = new World();
  const d = { type: WALL, x: 2, y: 0, z: 11, a: 1 }; // plano z = 16, célula x em [-20,-16]
  assert.ok(w.canPlace(d)); w.place(d, 1, 1);
  const s = run(createState(-18, 0, 20), w, 90, { b: B.FWD });
  near(s.z, 16.45, 0.1);
  w.edit(pieceKey(d), 511 & ~0b010010, 0);
  run(s, w, 60, { b: B.FWD });
  assert.ok(s.z < 15, `passou pela porta: z=${s.z}`);
});

test('corrida de rampas sobe sem travar e desce colado', () => {
  const w = new World(), s = createState(-18, 0, 24);
  run(s, w, 200, { b: B.FWD | B.SPRINT | B.FIRE, t: RAMP }, { build: (d) => w.place(d, 1, 1) });
  assert.ok(s.y > 9, `altura ${s.y}`);
  let air = 0; const y0 = s.y;
  run(s, w, 5, {}); for (let i = 0; i < 40; i++) { stepPlayer(s, inp({ b: B.BACK }), w); if (!s.gr) air++; }
  assert.ok(s.y < y0 - 1); assert.equal(air, 0);
});

test('piso, telhado e caixa fechada: encaixe, sustentação e desabamento', () => {
  const m = new Match({ mode: 'free' }), p = m.addPlayer({ team: 1 }); m.start();
  const w = m.world;
  assert.ok(!w.canPlace({ type: FLOOR, x: 2, y: 2, z: 11 }), 'piso no ar é recusado');
  for (const d of [{ type: WALL, x: 2, y: 0, z: 11, a: 0 }, { type: WALL, x: 3, y: 0, z: 11, a: 0 }, { type: ROOF, x: 2, y: 1, z: 11 }, { type: FLOOR, x: 1, y: 1, z: 11 }]) {
    assert.ok(w.canPlace(d), JSON.stringify(d)); w.place(d, p.id, 1);
  }
  m.breakPiece('w2,0,11,0'); assert.equal(w.pieces.size, 3);
  m.breakPiece('w3,0,11,0'); assert.equal(w.pieces.size, 0, 'tudo desaba');
});

test('construir em volta de si nas quatro direções não prende nem expulsa', () => {
  const w = new World(), s = createState(-18, 0, 22);
  for (let k = 0; k < 4; k++) run(s, w, 10, { b: B.FIRE, t: WALL, y: (k * Math.PI) / 2 }, { build: (d) => w.place(d, 1, 1) });
  assert.equal(w.pieces.size, 4);
  run(s, w, 10, { b: B.FIRE, t: ROOF, p: -1.2 }, { build: (d) => w.place(d, 1, 1) });
  assert.equal(w.pieces.size, 5);
  for (let k = 0; k < 8; k++) run(s, w, 60, { b: B.FWD | B.SPRINT | B.JUMP, y: k * 0.8 });
  assert.ok(s.x > -20 && s.x < -16 && s.z > 20 && s.z < 24, `continua dentro (${s.x}, ${s.z})`);
});

test('peça criada sobre o jogador o empurra para um lugar livre', () => {
  const w = new World(), s = createState(-18, 0, 22.5);
  w.place({ type: RAMP, x: 2, y: 0, z: 12, rot: 3 }, 1, 1);
  run(s, w, 5, {});
  near(s.y, 1.125, 0.05); assert.ok(s.gr, 'ergue o jogador sobre a rampa');
  const q = createState(-18, 0, 20.05);
  w.place({ type: WALL, x: 2, y: 0, z: 12, a: 1 }, 1, 1);
  run(q, w, 5, {});
  assert.ok(Math.abs(q.z - 20) >= 0.44, `fora da parede (${q.z})`);
});

test('movimento aleatório nunca atravessa o chão nem sai da arena', () => {
  const w = new World(), s = createState(0, 3, 0); let x = 7;
  const rnd = () => (x = (x * 16807) % 2147483647) / 2147483647; let o = {};
  for (let i = 0; i < 20000; i++) {
    if (i % 9 === 0) o = { b: Math.floor(rnd() * 128) | (rnd() < 0.5 ? B.FIRE : 0), y: rnd() * 6.28, p: rnd() * 2 - 1, t: Math.floor(rnd() * 5), w: 4 };
    stepPlayer(s, inp(o), w, { build: (d) => w.place(d, 1, 1) });
    if (w.pieces.size > 150) w.clear();
    assert.ok(Number.isFinite(s.x + s.y + s.z) && s.y >= -0.001 && Math.abs(s.x) < HALF && Math.abs(s.z) < HALF);
  }
});

const duel = () => {
  const m = new Match({ mode: 'duel' }), a = m.addPlayer({ team: 1 }), b = m.addPlayer({ team: 2 });
  m.start(); for (let i = 0; i < 6 * TICK + 2; i++) m.tick();
  assert.equal(m.phase, 'live');
  Object.assign(a.s, { x: -20, y: 0, z: 10 }); Object.assign(b.s, { x: -20, y: 0, z: 0 });
  return { m, a, b, seq: 0 };
};
/** Yaw/pitch para a câmera mirar um ponto. */
const aim = (s, w, x, y, z) => { const t = { ...s }; for (let i = 0; i < 4; i++) { const c = cameraPose(t, w); t.yaw = Math.atan2(c.x - x, c.z - z); t.pitch = Math.atan2(y - c.y, Math.hypot(x - c.x, z - c.z)); } return { y: t.yaw, p: t.pitch }; };
const send = (g, o, n = 1) => { for (let i = 0; i < n; i++) { g.m.input(g.a.id, inp({ ...o, s: ++g.seq })); g.m.input(g.b.id, inp({ s: g.seq, y: Math.PI })); g.m.tick(); } };

for (const w of [RIFLE, SHOTGUN, SNIPER, PISTOL]) test(`${WEAPONS[w].name}: dano, cadência, munição e recarga`, () => {
  const g = duel(), { a, b, m } = g, W = WEAPONS[w];
  if (w === SHOTGUN) b.s.z = 5;
  send(g, { w, ...aim(a.s, m.world, b.s.x, 0.9, b.s.z), b: B.ADS }, 40);
  const dir = aim(a.s, m.world, b.s.x, 0.9, b.s.z);
  send(g, { w, ...dir, b: B.ADS | B.FIRE });
  const lost = 150 - b.s.hp - b.s.sh;
  assert.ok(lost > 0 && lost <= W.dmg * W.pellets * W.head + 1, `dano ${lost}`);
  if (w !== SHOTGUN) assert.equal(lost, W.dmg);
  assert.equal(a.s.ammo[w], W.mag - 1);
  const n = Math.round(W.interval * TICK * 2); b.s.hp = 1e4;
  send(g, { w, ...dir, b: B.FIRE }, n);
  assert.ok(Math.abs(W.mag - 1 - a.s.ammo[w] - 2) <= 1, 'cadência');
  const left = a.s.ammo[w], res = a.s.res[w];
  send(g, { w }); send(g, { w, b: B.RELOAD }); assert.ok(a.s.rl > 0);
  send(g, { w }, Math.ceil(W.reload * TICK) + 1);
  assert.equal(a.s.ammo[w], W.mag);
  if (res >= 0) assert.equal(a.s.res[w], res - (W.mag - left));
});

test('tiro na cabeça causa mais dano e parede protege', () => {
  const g = duel(), { a, b, m } = g;
  send(g, { w: SNIPER, b: B.ADS, ...aim(a.s, m.world, -20, 1.6, 0) }, 40);
  send(g, { w: SNIPER, b: B.ADS | B.FIRE, ...aim(a.s, m.world, -20, 1.6, 0) });
  assert.equal(b.s.alive, 0); assert.equal(a.score, 1); assert.equal(m.phase, 'roundEnd');
  const h = duel(); h.m.world.place({ type: WALL, x: 1, y: 0, z: 8, a: 1 }, 2, 2, 160);
  h.m.world.place({ type: WALL, x: 2, y: 0, z: 8, a: 1 }, 2, 2, 160);
  send(h, { w: RIFLE, ...aim(h.a.s, h.m.world, -20, 0.9, 0), b: B.FIRE }, 20);
  assert.equal(h.b.s.hp + h.b.s.sh, 150);
  assert.ok([...h.m.world.pieces.values()].some((p) => p.hp < 160));
  send(h, { w: RIFLE, ...aim(h.a.s, h.m.world, -20, 0.9, 0), b: B.FIRE }, 90);
  assert.ok(h.m.world.pieces.size < 2, 'parede destruída por tiros');
});

test('compensação de lag acerta onde o atirador via o alvo', () => {
  const g = duel(), { a, b, m } = g;
  send(g, { w: SNIPER, b: B.ADS, ...aim(a.s, m.world, -20, 0.9, 0) }, 40);
  const rt = m.n, dir = aim(a.s, m.world, -20, 0.9, 0);
  for (let i = 0; i < 9; i++) { b.s.x += 0.3; send(g, { w: SNIPER, b: B.ADS, ...dir }); }
  send(g, { w: SNIPER, b: B.ADS | B.FIRE, ...dir, rt });
  assert.ok(b.s.hp + b.s.sh < 150);
});

test('edição e demolição respeitam dono, alcance e valores válidos', () => {
  const g = duel(), { a, b, m } = g; m.events.length = 0;
  m.world.place({ type: WALL, x: 2, y: 0, z: 9, a: 1 }, a.id, 1, 160); const k = 'w2,0,9,1';
  assert.ok(m.edit(a.id, k, 511 & ~16, 0)); assert.equal(m.world.pieces.get(k).cols.length, 4);
  assert.ok(!m.edit(b.id, k, 511, 0)); assert.ok(!m.edit(a.id, k, 0, 0)); assert.ok(!m.edit(a.id, k, 9999, 0));
  assert.ok(!m.demolish(b.id, k)); a.s.z = 26; assert.ok(!m.demolish(a.id, k)); a.s.z = 10;
  assert.ok(m.demolish(a.id, k)); assert.equal(m.world.pieces.size, 0);
});

test('toda peça tem malha de colisão coerente com o raio', () => {
  const w = new World();
  w.place({ type: ROOF, x: 2, y: 0, z: 11, rot: 0 }, 1, 1); w.place({ type: RAMP, x: 4, y: 0, z: 11, rot: 1 }, 1, 1);
  near(w.raycast({ x: -18, y: 9, z: 18 }, { x: 0, y: -1, z: 0 }, 20).y, 1.6, 0.01);
  near(w.raycast({ x: -10, y: 9, z: 19 }, { x: 0, y: -1, z: 0 }, 20).y, 2.25, 0.01);
  near(w.raycast({ x: -18, y: 0.5, z: 26 }, { x: 0, y: 0, z: -1 }, 20).z, 20 - 0.625, 0.01);
});

test('tempo esgotado: vence quem tem mais vida; partida termina em 5 pontos', () => {
  const g = duel(), { a, b, m } = g; b.s.hp = 40; m.timer = 0.01; send(g, {});
  assert.equal(a.score, 1); let guard = 0;
  while (m.phase !== 'over' && guard++ < 1e5) { m.tick(); if (m.phase === 'live') { b.s.hp = 1; m.timer = 0; } }
  assert.equal(m.result.team, 1); assert.equal(a.score, 5);
});

test('sair da partida dá vitória ao adversário', () => {
  const { m, b } = duel(); m.leave(b.id); assert.deepEqual(m.result, { team: 1, reason: 'left' });
});

for (const diff of ['easy', 'normal', 'hard']) test(`bot ${diff}: procura, constrói, atira e a partida termina`, () => {
  const m = new Match({ mode: 'duel', diff, rounds: 3, time: 60 });
  m.addPlayer({ kind: 'bot', team: 1 }); m.addPlayer({ kind: 'bot', team: 2 }); m.start();
  let i = 0; const reasons = [];
  while (m.phase !== 'over' && i++ < TICK * 900) { m.tick(); for (const e of m.events) if (e.e === 'phase' && e.ph === 'roundEnd') reasons.push(e.reason); m.events.length = 0; }
  const s = [...m.players.values()].map((p) => p.stats);
  console.log(diff, 'segundos', (i / TICK) | 0, reasons.join(), JSON.stringify(s));
  assert.equal(m.phase, 'over'); assert.ok(s[0].hits + s[1].hits > 5);
  assert.ok(reasons.filter((r) => r === 'kill').length >= reasons.length / 2, 'rodadas decididas por abate');
});

test('treino e modo livre: ressurgimento e munição infinita', () => {
  const m = new Match({ mode: 'training', diff: 'hard' }), p = m.addPlayer({ team: 1 }); m.start();
  let deaths = 0;
  for (let i = 0; i < TICK * 60 && m.phase === 'live'; i++) { m.input(p.id, inp({ s: i + 1 })); m.tick(); deaths = p.stats.deaths; }
  assert.ok(deaths >= 2, `mortes ${deaths}`);
  const f = new Match({ mode: 'free' }), q = f.addPlayer({ team: 1 }); f.start();
  assert.equal(f.players.size, 7); q.s.res[1] = 0; f.tick(); assert.equal(q.s.res[1], 150);
  const d = [...f.players.values()][1]; f.hurt(d, 500, q); assert.equal(d.s.alive, 0);
  for (let i = 0; i < 120; i++) f.tick(); assert.equal(d.s.alive, 1);
});
