import test from 'node:test';
import assert from 'node:assert/strict';
import { HostSession, linkPair, cleanInput, cleanName } from '../src/shared/session.js';
import { ClientSim } from '../src/client/sim.js';
import { B, RAMP, WALL, HALF } from '../src/shared/config.js';

/** Canal com atraso fixo (em ticks), ordenado, como TCP ou datachannel confiável. */
function lagged(clock, lag) {
  const [a, b] = linkPair(), q = [];
  const wrap = (l) => { const raw = l.send; l.send = (m) => { const c = structuredClone(m); q.push({ at: clock.n + lag, f: () => raw(c) }); }; return l; };
  wrap(a); wrap(b);
  return { a, b, flush: () => { while (q.length && q[0].at <= clock.n) q.shift().f(); } };
}

function setup(lag) {
  const clock = { n: 0 }, host = new HostSession({ mode: 'duel', humans: 2, snapEvery: 2 });
  const l1 = lagged(clock, lag), l2 = lagged(clock, lag);
  const c1 = new ClientSim(l1.b, { delay: 6 }), c2 = new ClientSim(l2.b, { delay: 6 });
  host.join(l1.a, 'Ana'); host.join(l2.a, 'Beto');
  const cmd = { b: 0, y: 0, p: 0, w: 1, t: 0, r: 0 };
  const run = (n, f1 = () => ({}), f2 = () => ({})) => {
    for (let i = 0; i < n; i++) {
      clock.n++; l1.flush(); l2.flush();
      c1.step({ ...cmd, ...f1(i) }); c2.step({ ...cmd, ...f2(i) });
      host.tick();
    }
  };
  return { host, c1, c2, run };
}

for (const lag of [0, 3, 9]) test(`previsão bate com a autoridade (${Math.round(lag * 2 * 16.7)} ms de ida e volta)`, () => {
  const { host, c1, c2, run } = setup(lag);
  run(400);
  assert.equal(c1.snap.ph, 'live');
  const base = c1.corrections;
  // Corre, pula, desliza e constrói sem que o servidor precise corrigir a posição
  run(150, (i) => ({ b: B.FWD | B.SPRINT | (i % 50 === 0 ? B.JUMP : 0) | (i > 100 ? B.CROUCH : 0), y: 0.4 }));
  run(60, () => ({ b: B.FIRE, t: WALL, y: 2 }));
  run(90, () => ({ b: B.FWD | B.SPRINT | B.FIRE, t: RAMP, y: Math.PI }));
  run(60);
  const auth = host.match.players.get(c1.id).s;
  assert.ok(Math.hypot(auth.x - c1.me.x, auth.y - c1.me.y, auth.z - c1.me.z) < 0.01);
  assert.ok(c1.corrections - base <= 2, `correções: ${c1.corrections - base}`);
  assert.ok(host.match.world.pieces.size >= 3);
  for (const c of [c1, c2]) assert.deepEqual([...c.world.pieces.keys()].sort(), [...host.match.world.pieces.keys()].sort());
  assert.equal(c1.ghosts.size, 0);
  const seen = c2.players.get(c1.id).cur;
  assert.ok(Math.hypot(seen.x - auth.x, seen.z - auth.z) < 0.05, 'adversário vê a posição certa');
});

test('tiro online com latência acerta o que o jogador viu e causa dano nos dois lados', () => {
  const { host, c1, c2, run } = setup(5);
  run(400);
  const m = host.match, a = m.players.get(c1.id), b = m.players.get(c2.id);
  Object.assign(a.s, { x: -20, z: 12 }); Object.assign(b.s, { x: -20, z: 0 }); run(60);
  const hits = []; c1.on.event = (e) => e.e === 'hit' && hits.push(e);
  run(80, () => ({ b: B.FIRE | B.ADS, y: Math.atan2(0.42, 14) * 0.9, p: -0.09 }), (i) => ({ b: i % 40 < 20 ? B.LEFT : B.RIGHT, y: 0 }));
  run(20);
  assert.ok(hits.length > 0, 'acertos'); assert.ok(b.s.hp + b.s.sh < 150);
  assert.equal(c2.me.hp + c2.me.sh, b.s.hp + b.s.sh);
});

test('construção disputada na mesma célula converge para a decisão da autoridade', () => {
  const { host, c1, c2, run } = setup(8); run(400);
  const m = host.match; Object.assign(m.players.get(c1.id).s, { x: -18, z: 18 }); Object.assign(m.players.get(c2.id).s, { x: -18, z: 10 }); run(40);
  run(20, () => ({ b: B.FIRE, t: WALL, y: 0 }), () => ({ b: B.FIRE, t: WALL, y: Math.PI })); run(60);
  for (const c of [c1, c2]) assert.deepEqual([...c.world.pieces.values()].map((p) => p.key + p.owner).sort(), [...m.world.pieces.values()].map((p) => p.key + p.owner).sort());
});

test('cliente adulterado não acelera nem envia lixo', () => {
  const { host, c1, run } = setup(0); run(400);
  const p = host.match.players.get(c1.id), z0 = p.s.z; let s = 1e6;
  for (let t = 0; t < 60; t++) { for (let k = 0; k < 10; k++) c1.link.send({ t: 'i', s: ++s, b: B.FWD | B.SPRINT, y: 0, p: 0, w: 1, tl: 0, r: 0, rt: 0 }); run(1); }
  assert.ok(Math.abs(p.s.z - z0) < 7.8 * 1.5, `andou ${Math.abs(p.s.z - z0)}`);
  for (const bad of [null, {}, { s: 'x' }, { s: 1, y: NaN, p: 0, b: 0 }, { s: 1, y: null, p: 0, b: 1 }]) assert.equal(cleanInput(bad), null);
  for (const m of [null, 5, 'x', { t: 'edit', k: {}, m: 1 }, { t: 'edit', k: 'w0', m: 'a' }, { t: 'zzz' }]) c1.link.send(m);
  run(5); assert.ok(Math.abs(p.s.x) < HALF);
  assert.equal(cleanName('<img src=x>'), 'img srcx'); assert.equal(cleanName(''), 'Jogador');
});

test('revanche exige os dois e reinicia; saída avisa o adversário', () => {
  const { host, c1, c2, run } = setup(1); run(10);
  host.match.finish(1, 'score'); run(5);
  c1.send({ t: 'rematch' }); run(5); assert.equal(host.match.phase, 'over');
  c2.send({ t: 'rematch' }); run(5); assert.equal(host.match.phase, 'countdown'); assert.equal(c1.snap.ph, 'countdown');
  let left = false; c1.on.message = (m) => { left ||= m.t === 'left'; };
  c2.link.close(); run(5); assert.ok(left); assert.equal(host.match.result.reason, 'left');
});
