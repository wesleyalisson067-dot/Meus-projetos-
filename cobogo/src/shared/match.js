// Regras da partida: fases, dano, construção, pontuação. É a única autoridade do jogo.
import {
  DT, WEAPONS, PIECES, RAMP, MAX_PIECES, EDIT_RANGE,
} from './config.js';
import { MAP } from './map.js';
import { World } from './world.js';
import { pieceCenter } from './building.js';
import { createState, stepPlayer, heightOf, computeShot, damageAt, idleInput } from './player.js';
import { Bot, Dummy } from './bot.js';

export const MODES = {
  duel: { name: 'Duelo 1v1', rounds: 5, time: 120, respawn: 0 },
  training: { name: 'Treino contra bots', kills: 15, time: 300, respawn: 2.5, infinite: true },
  free: { name: 'Modo livre', time: 0, respawn: 1.4, infinite: true },
};
const COUNTDOWN = 3, ROUND_END = 3.2, MAX_ROUNDS = 15, HISTORY = 40;

const FREE_DUMMIES = [
  { x: -6, z: -10, move: 0 }, { x: 0, y: 3, z: 0, move: 0 }, { x: 6, z: -22, move: 0 },
  { x: -10, z: -4, move: 3 }, { x: 12, z: -20, move: 5 }, { x: -20, z: -24, move: 4 },
];

export class Match {
  constructor({ mode = 'duel', diff = 'normal', rounds, time } = {}) {
    this.mode = mode;
    this.rules = { ...MODES[mode] };
    if (rounds) this.rules.rounds = rounds;
    if (time) this.rules.time = time;
    this.diff = diff;
    this.world = new World();
    this.players = new Map();
    this.events = [];
    this.n = 0;
    this.phase = 'wait';
    this.timer = 0;
    this.round = 0;
    this.nextId = 1;
    this.result = null;
  }

  emit(e) { this.events.push(e); }

  addPlayer({ name = 'Jogador', team, kind = 'human', spec = null }) {
    const id = this.nextId++;
    const p = {
      id, name, kind, team: team ?? id, s: createState(), queue: [], ack: 0, budget: 4, idle: 0,
      hist: [], score: 0, epoch: 0, respawn: 0, gone: false,
      stats: { shots: 0, hits: 0, heads: 0, dmg: 0, kills: 0, deaths: 0, builds: 0 },
      brain: null, spec,
    };
    this.players.set(id, p);
    if (kind === 'bot') p.brain = new Bot(this, p, this.diff);
    if (kind === 'dummy') p.brain = new Dummy(this, p, spec);
    return p;
  }

  /** Preenche os adversários do modo e começa. */
  start() {
    if (this.mode === 'duel' && this.players.size < 2) this.addPlayer({ name: BOT_NAMES[this.diff] || 'Bot', kind: 'bot', team: 2 });
    if (this.mode === 'training') for (const n of ['Taipa', 'Ladrilho', 'Vitral']) this.addPlayer({ name: n, kind: 'bot', team: 2 });
    if (this.mode === 'free') for (const d of FREE_DUMMIES) this.addPlayer({ name: 'Alvo', kind: 'dummy', team: 2, spec: d });
    if (this.mode === 'duel') this.#startRound();
    else {
      for (const p of this.players.values()) this.spawn(p);
      this.phase = 'live';
      this.timer = this.rules.time;
      this.emit({ e: 'phase', ph: 'live' });
    }
  }

  spawn(p) {
    let sp;
    if (p.spec) sp = { ...p.spec, yaw: Math.PI };
    else if (this.mode === 'duel') {
      const i = [...this.players.keys()].indexOf(p.id);
      sp = MAP.spawns[(i + this.round) % 2];
    } else if (this.mode === 'free') [sp] = MAP.spawns;
    else {
      const foes = [...this.players.values()].filter((q) => q !== p && q.s.alive && q.epoch);
      let best = -1;
      for (const c of MAP.spawns) {
        const d = foes.length ? Math.min(...foes.map((q) => Math.hypot(q.s.x - c.x, q.s.z - c.z))) + Math.random() * 6 : Math.random();
        if (d > best) { best = d; sp = c; }
      }
    }
    const y = sp.y ?? this.world.supportAt(sp.x, sp.z, 99);
    const wpn = p.s.wpn, seq = p.s.pb;
    p.s = createState(sp.x, y, sp.z, sp.yaw);
    p.s.wpn = wpn; p.s.pb = seq;
    p.s.ep = ++p.epoch;
    p.s.frz = this.phase === 'countdown' ? 1 : 0;
    if (p.kind === 'dummy') { p.s.sh = 0; }
    p.hist.length = 0;
    p.brain?.reset?.();
    this.emit({ e: 'spawn', id: p.id, yaw: sp.yaw });
  }

  #startRound() {
    this.round++;
    this.world.clear();
    this.emit({ e: 'clear' });
    this.phase = 'countdown';
    // Online, a primeira contagem é maior: dá tempo de clicar e capturar o mouse.
    this.timer = this.round === 1 && [...this.players.values()].filter((p) => p.kind === 'human').length > 1 ? COUNTDOWN * 2 : COUNTDOWN;
    for (const p of this.players.values()) this.spawn(p);
    this.emit({ e: 'phase', ph: 'countdown', round: this.round });
  }

  #endRound(winner, reason) {
    if (this.phase !== 'live') return;
    if (winner) winner.score++;
    this.phase = 'roundEnd';
    this.timer = ROUND_END;
    this.emit({ e: 'phase', ph: 'roundEnd', winner: winner?.id || 0, reason });
  }

  finish(winnerTeam, reason) {
    if (this.phase === 'over') return;
    this.phase = 'over';
    this.timer = 0;
    this.result = { team: winnerTeam, reason };
    for (const p of this.players.values()) p.s.frz = 1;
    this.emit({
      e: 'over', team: winnerTeam, reason,
      board: [...this.players.values()].map((p) => ({ id: p.id, name: p.name, team: p.team, score: p.score, ...p.stats })),
    });
  }

  leave(id) {
    const p = this.players.get(id);
    if (!p) return;
    p.gone = true;
    const other = [...this.players.values()].find((q) => q !== p && !q.gone);
    if (this.mode === 'duel' && this.phase !== 'over' && other) this.finish(other.team, 'left');
  }

  input(id, inp) {
    const p = this.players.get(id);
    if (!p || p.kind !== 'human') return;
    if (inp.s <= (p.queue.length ? p.queue[p.queue.length - 1].s : p.ack)) return;
    p.queue.push(inp);
    if (p.queue.length > 60) p.queue.splice(0, p.queue.length - 60);
  }

  #ctx(p, inp) {
    return {
      fire: (w) => this.#fire(p, inp, w),
      build: (d) => this.#build(p, d),
    };
  }

  tick() {
    this.n++;
    if (this.phase === 'over') { for (const p of this.players.values()) if (p.queue.length) { p.ack = p.queue[p.queue.length - 1].s; p.queue.length = 0; } return; }
    this.#phases();
    for (const p of this.players.values()) {
      if (p.kind !== 'human') {
        const inp = p.brain.think();
        stepPlayer(p.s, inp, this.world, this.#ctx(p, inp));
      } else {
        // Orçamento de inputs: impede que um cliente acelere o próprio tempo.
        p.budget = Math.min(20, p.budget + 1);
        let did = false;
        while (p.queue.length && p.budget > 0) {
          const inp = p.queue.shift();
          p.budget--;
          p.ack = inp.s;
          stepPlayer(p.s, inp, this.world, this.#ctx(p, inp));
          did = true;
        }
        p.idle = did ? 0 : p.idle + 1;
        if (p.idle > 20) stepPlayer(p.s, { ...idleInput(p.s), t: p.s.tool, r: p.s.rot }, this.world);
      }
      if (this.rules.infinite) { for (let i = 1; i <= 4; i++) if (p.s.res[i] >= 0) p.s.res[i] = WEAPONS[i].reserve; }
      p.hist.push({ n: this.n, x: p.s.x, y: p.s.y, z: p.s.z, h: heightOf(p.s) });
      if (p.hist.length > HISTORY) p.hist.shift();
      if (!p.s.alive && p.respawn > 0) { p.respawn -= DT; if (p.respawn <= 0) this.spawn(p); }
    }
    this.world.growPieces(DT);
  }

  #phases() {
    if (this.phase === 'wait') return;
    if (this.phase === 'live' && !this.rules.time) return;
    this.timer -= DT;
    if (this.timer > 0) return;
    if (this.phase === 'countdown') {
      this.phase = 'live';
      this.timer = this.rules.time;
      for (const p of this.players.values()) p.s.frz = 0;
      this.emit({ e: 'phase', ph: 'live', round: this.round });
    } else if (this.phase === 'live') {
      if (this.mode === 'duel') {
        const [a, b] = [...this.players.values()], ha = a.s.hp + a.s.sh, hb = b.s.hp + b.s.sh;
        this.#endRound(Math.abs(ha - hb) < 0.5 ? null : ha > hb ? a : b, 'time');
      } else this.#finishTraining();
    } else if (this.phase === 'roundEnd') {
      const ps = [...this.players.values()], best = ps.reduce((m, p) => (p.score > m.score ? p : m));
      if (best.score >= this.rules.rounds) this.finish(best.team, 'score');
      else if (this.round >= MAX_ROUNDS) {
        const tie = ps.filter((p) => p.score === best.score).length > 1;
        this.finish(tie ? 0 : best.team, 'rounds');
      } else this.#startRound();
    }
  }

  teamScore(team) {
    let n = 0;
    for (const p of this.players.values()) if (p.team === team) n += p.score;
    return n;
  }
  #finishTraining() {
    const a = this.teamScore(1), b = this.teamScore(2);
    this.finish(a === b ? 0 : a > b ? 1 : 2, 'time');
  }

  // ---------- Combate ----------

  /** Posição do alvo no tick que o atirador estava vendo (compensação de lag). */
  rewind(p, rt) {
    const h = p.hist, s = p.s;
    if (!rt || !h.length || rt >= h[h.length - 1].n) return { id: p.id, x: s.x, y: s.y, z: s.z, h: heightOf(s) };
    const t = Math.max(rt, h[0].n);
    let i = h.length - 1;
    while (i > 0 && h[i].n > t) i--;
    const a = h[i], b = h[Math.min(i + 1, h.length - 1)], k = Math.min(1, Math.max(0, t - a.n));
    return { id: p.id, x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k, z: a.z + (b.z - a.z) * k, h: a.h };
  }

  #fire(p, inp, w) {
    p.stats.shots++;
    const targets = [];
    const rt = inp.rt ? Math.max(inp.rt, this.n - 26) : 0;
    for (const q of this.players.values()) if (q.team !== p.team && q.s.alive) targets.push(this.rewind(q, rt));
    const wpn = p.s.wpn;
    const rays = computeShot(p.s, inp.s * 7919 + p.id * 104729, this.world, targets);
    const dmg = new Map(), pieces = new Map();
    for (const r of rays) {
      if (r.target) {
        const d = dmg.get(r.target) || { d: 0, head: false, r };
        d.d += damageAt(w, r.dist, r.head);
        d.head ||= r.head;
        dmg.set(r.target, d);
      } else if (r.piece) pieces.set(r.piece.key, (pieces.get(r.piece.key) || 0) + w.build);
    }
    const q2 = (v) => Math.round(v * 100) / 100;
    this.emit({ e: 's', i: p.id, w: wpn, q: rays.map((r) => [q2(r.x), q2(r.y), q2(r.z), r.kind ? (r.target ? 2 : 1) : 0]) });
    for (const [k, d] of pieces) this.damagePiece(k, d, p);
    if (dmg.size) p.stats.hits++;
    for (const [id, d] of dmg) {
      if (d.head) p.stats.heads++;
      this.hurt(this.players.get(id), d.d, p, { head: d.head, w: wpn, x: q2(d.r.x), y: q2(d.r.y), z: q2(d.r.z) });
    }
  }

  hurt(q, amount, by, info = {}) {
    if (!q || !q.s.alive || this.phase !== 'live') return;
    const d = Math.max(1, Math.round(amount)), absorbed = Math.min(q.s.sh, d), dealt = Math.min(d - absorbed, q.s.hp);
    q.s.sh -= absorbed;
    q.s.hp -= dealt;
    if (by) by.stats.dmg += absorbed + dealt;
    q.brain?.onHurt?.(by);
    this.emit({ e: 'hit', by: by?.id || 0, id: q.id, d, sh: absorbed > 0 ? 1 : 0, brk: absorbed > 0 && q.s.sh === 0 ? 1 : 0, ...info });
    if (q.s.hp <= 0) this.#kill(q, by, info);
  }

  #kill(q, by, info) {
    q.s.hp = 0; q.s.alive = 0;
    q.stats.deaths++;
    if (by) by.stats.kills++;
    this.emit({ e: 'kill', id: q.id, by: by?.id || 0, w: info.w || 0, head: !!info.head });
    if (this.mode === 'duel') { this.#endRound(by || null, 'kill'); return; }
    if (by) by.score++;
    q.respawn = this.rules.respawn;
    if (this.mode === 'training' && by && this.teamScore(by.team) >= this.rules.kills) this.finish(by.team, 'score');
  }

  // ---------- Construção ----------

  #build(p, d) {
    if (this.phase !== 'live' || !this.world.canPlace(d)) return;
    const mine = [...this.world.pieces.values()].filter((q) => q.owner === p.id);
    if (mine.length >= MAX_PIECES) this.breakPiece(mine.reduce((m, q) => (q.order < m.order ? q : m)).key);
    if (!this.world.canPlace(d)) return;
    const q = this.world.place(d, p.id, p.team);
    p.stats.builds++;
    this.emit({ e: 'b', p: packPiece(q) });
  }

  damagePiece(key, dmg) {
    const q = this.world.pieces.get(key);
    if (!q) return;
    q.hp -= dmg;
    if (q.hp <= 0) this.breakPiece(key);
    else this.emit({ e: 'pd', k: key, hp: Math.round(q.hp) });
  }

  breakPiece(key) {
    if (!this.world.remove(key)) return;
    this.emit({ e: 'x', k: key });
    this.collapse();
  }
  collapse() {
    for (const q of this.world.unsupported()) { this.world.remove(q.key); this.emit({ e: 'x', k: q.key, fall: 1 }); }
  }

  #reach(p, q) {
    const c = pieceCenter(q);
    return Math.hypot(c.x - p.s.x, c.y - p.s.y - p.s.eye, c.z - p.s.z) <= EDIT_RANGE;
  }

  edit(id, key, mask, rot) {
    const p = this.players.get(id), q = this.world.pieces.get(key);
    const fail = () => { this.emit({ e: 'sync', to: id, k: key, p: q ? packPiece(q) : null }); return false; };
    if (!p || !q || !p.s.alive || this.phase !== 'live' || q.team !== p.team || !this.#reach(p, q)) return fail();
    const full = PIECES[q.type].full;
    if (!Number.isInteger(mask) || mask < 1 || mask > full || (mask & full) !== mask) return fail();
    if (!Number.isInteger(rot) || rot < 0 || rot > 3 || (q.type !== RAMP && rot !== q.rot)) return fail();
    this.world.edit(key, mask, rot);
    this.emit({ e: 'ed', k: key, m: mask, r: rot, i: id });
    this.collapse();
    return true;
  }

  demolish(id, key) {
    const p = this.players.get(id), q = this.world.pieces.get(key);
    if (!p || !q || !p.s.alive || this.phase !== 'live' || q.team !== p.team || !this.#reach(p, q)) return false;
    this.breakPiece(key);
    return true;
  }

  resetBuilds() {
    if (this.mode !== 'free') return;
    this.world.clear();
    this.emit({ e: 'clear' });
  }

  // ---------- Rede ----------

  snapshot(forId) {
    const r = (v) => Math.round(v * 1000) / 1000;
    const me = this.players.get(forId), ps = [];
    for (const p of this.players.values()) {
      if (p.id === forId) continue;
      const s = p.s;
      ps.push([p.id, r(s.x), r(s.y), r(s.z), r(s.yaw), r(s.pitch), r(s.vx), r(s.vz),
        (s.gr ? 1 : 0) | (s.cr ? 2 : 0) | (s.sl > 0 ? 4 : 0) | (s.alive ? 8 : 0) | (s.rl > 0 ? 16 : 0) | (s.ads > 0.5 ? 32 : 0),
        s.wpn, s.tool, s.ep, r(s.eye)]);
    }
    return {
      t: 's', n: this.n, a: me ? me.ack : 0, me: me ? me.s : null, ps,
      ph: this.phase, tm: Math.max(0, Math.round(this.timer * 10) / 10), rd: this.round,
      sc: [...this.players.values()].map((p) => [p.id, p.score, p.stats.kills, p.stats.deaths]),
      st: me ? me.stats : null, rs: me ? Math.max(0, r(me.respawn)) : 0,
    };
  }

  init(forId) {
    return {
      t: 'init', id: forId, mode: this.mode, rules: this.rules, n: this.n, ph: this.phase, rd: this.round,
      players: [...this.players.values()].map((p) => ({ id: p.id, name: p.name, team: p.team, kind: p.kind })),
      pieces: [...this.world.pieces.values()].map(packPiece),
    };
  }
}

const BOT_NAMES = { easy: 'Bot Barro', normal: 'Bot Azulejo', hard: 'Bot Concreto' };

export const packPiece = (p) => [p.type, p.x, p.y, p.z, p.a, p.rot, p.mask, p.owner, p.team, Math.round(p.hp)];
export const unpackPiece = (a) => ({
  desc: { type: a[0], x: a[1], y: a[2], z: a[3], a: a[4], rot: a[5], mask: a[6] }, owner: a[7], team: a[8], hp: a[9],
});
