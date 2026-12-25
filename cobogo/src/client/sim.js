// Lado cliente da rede, sem DOM: previsão do próprio jogador, reconciliação com a
// autoridade e interpolação dos demais. Funciona igual com latência zero (contra bot).
import { World, pieceKey } from '../shared/world.js';
import { createState, copyState, stepPlayer, computeShot, heightOf } from '../shared/player.js';
import { unpackPiece } from '../shared/match.js';
import { PLAYER, DT } from '../shared/config.js';

function sameState(a, b) {
  for (const k in b) {
    if (k === 'hp' || k === 'sh') continue;
    if (k === 'ammo' || k === 'res') { for (let i = 0; i < 5; i++) if (a[k][i] !== b[k][i]) return false; } else if (Math.abs(a[k] - b[k]) > 1e-6) return false;
  }
  return true;
}

export class ClientSim {
  /** @param delay atraso de interpolação dos adversários, em ticks */
  constructor(link, { delay = 3 } = {}) {
    this.link = link;
    this.delay = delay;
    this.world = new World();
    this.on = {};             // callbacks da interface: init, event, shot, placed, removed, left...
    this.seq = 0;
    this.tick = 0;
    this.corrections = 0;
    this.ping = 0;
    this.#reset();
    link.onmessage = (m) => this.#receive(m);
    link.onclose = () => this.on.closed?.();
  }

  #reset() {
    this.id = 0; this.me = createState(); this.prev = { x: 0, y: 0, z: 0, eye: PLAYER.eye, ads: 0 };
    this.err = { x: 0, y: 0, z: 0 };
    this.pending = []; this.ghosts = new Map(); this.players = new Map(); this.off = null;
    this.snap = null; this.ep = -1;
  }

  #receive(m) {
    if (m.t === 'init') this.#init(m);
    else if (m.t === 's') this.#snapshot(m);
    else if (m.t === 'e') for (const e of m.ev) this.#event(e);
    else if (m.t === 'pong') this.ping = this.ping ? this.ping * 0.7 + (performance.now() - m.c) * 0.3 : performance.now() - m.c;
    else this.on.message?.(m);
  }

  #init(m) {
    this.#reset();
    this.id = m.id; this.mode = m.mode; this.rules = m.rules;
    for (const p of m.players) this.players.set(p.id, { ...p, buf: [], cur: null });
    this.team = this.players.get(m.id).team;
    for (const k of [...this.world.pieces.keys()]) this.#drop(k, true);
    for (const a of m.pieces) this.#put(a);
    this.on.init?.(m);
  }

  #put(a) {
    const { desc, owner, team, hp } = unpackPiece(a);
    const p = this.world.place(desc, owner, team, hp);
    p.grow = 2.2;
    this.on.placed?.(p);
    return p;
  }
  #drop(k, silent, fall) {
    const p = this.world.remove(k);
    this.ghosts.delete(k);
    if (p) this.on.removed?.(p, silent, fall);
  }

  #event(e) {
    const w = this.world;
    if (e.e === 'b') {
      const k = pieceKey(unpackPiece(e.p).desc), old = w.pieces.get(k), mine = e.p[7] === this.id;
      if (old && mine && this.ghosts.has(k) && old.type === e.p[0] && old.rot === e.p[5]) this.ghosts.delete(k);
      else { if (old) this.#drop(k, true); this.#put(e.p); }
    } else if (e.e === 'x') this.#drop(e.k, false, e.fall);
    else if (e.e === 'pd') { const p = w.pieces.get(e.k); if (p) { p.hp = e.hp; this.on.damaged?.(p); } } else if (e.e === 'ed') this.#edit(e.k, e.m, e.r);
    else if (e.e === 'sync') { this.#drop(e.k, true); if (e.p) this.#put(e.p); } else if (e.e === 'clear') for (const k of [...w.pieces.keys()]) this.#drop(k, true);
    if (e.e === 's' && e.i === this.id) return; // o próprio disparo já foi previsto
    this.on.event?.(e);
  }

  #edit(k, m, r) {
    const p = this.world.pieces.get(k);
    if (!p || (p.mask === m && p.rot === r)) return;
    this.on.removed?.(p, true);
    this.on.placed?.(this.world.edit(k, m, r), true);
  }

  #snapshot(m) {
    this.snap = m;
    const diff = m.n - (this.tick + (this.off ?? 0));
    if (this.off === null) this.off = m.n - this.tick;
    else if (Math.abs(diff) > 15) this.off += diff;
    else this.off += diff * 0.05;

    for (const a of m.ps) {
      const p = this.players.get(a[0]);
      if (!p) continue;
      const f = a[8], q = {
        n: m.n, x: a[1], y: a[2], z: a[3], yaw: a[4], pitch: a[5], vx: a[6], vz: a[7],
        gr: f & 1, cr: f & 2 ? 1 : 0, sl: f & 4 ? 1 : 0, alive: f & 8 ? 1 : 0, rl: f & 16 ? 1 : 0, ads: f & 32 ? 1 : 0,
        wpn: a[9], tool: a[10], ep: a[11], eye: a[12],
      };
      const l = p.buf[p.buf.length - 1];
      if (l && l.ep !== q.ep) p.buf.length = 0;
      p.buf.push(q);
      if (p.buf.length > 40) p.buf.shift();
    }

    // Reconciliação: parte do estado confirmado e refaz os inputs ainda não processados
    const s = this.me, ox = s.x, oy = s.y, oz = s.z;
    let guess = null;
    while (this.pending.length && this.pending[0].inp.s <= m.a) { const e = this.pending.shift(); if (e.inp.s === m.a) guess = e.after; }
    for (const [k, seq] of this.ghosts) if (seq <= m.a) this.#drop(k, true); // construção recusada
    if (guess && m.me.ep === this.ep && sameState(guess, m.me)) { // previsão certa: nada a refazer
      s.hp = m.me.hp; s.sh = m.me.sh;
      return;
    }
    copyState(s, m.me);
    if (m.me.ep !== this.ep) {
      this.ep = m.me.ep;
      Object.assign(this.prev, { x: s.x, y: s.y, z: s.z, eye: s.eye, ads: 0 });
      this.err.x = this.err.y = this.err.z = 0;
      this.on.spawn?.(s.yaw);
      return;
    }
    for (const q of this.pending) {
      stepPlayer(s, q.inp, this.world, { replay: true, built: q.built });
      copyState(q.after, s);
    }
    const dx = s.x - ox, dy = s.y - oy, dz = s.z - oz, d = Math.hypot(dx, dy, dz);
    if (d > 1e-4) {
      if (d > 0.02) this.corrections++;
      this.prev.x += dx; this.prev.y += dy; this.prev.z += dz;
      if (d < 3) { this.err.x -= dx; this.err.y -= dy; this.err.z -= dz; }
    }
  }

  get renderTick() { return this.tick + (this.off ?? 0) - this.delay; }

  /** Avança um tick local com o comando do jogador. */
  step(cmd) {
    if (!this.snap) return;
    this.tick++;
    const s = this.me, inp = { t: 'i', s: ++this.seq, b: cmd.b, y: cmd.y, p: cmd.p, w: cmd.w, r: cmd.r, rt: Math.round(this.renderTick * 100) / 100 };
    const entry = { inp: { ...inp, t: cmd.t }, built: false, after: createState() };
    Object.assign(this.prev, { x: s.x, y: s.y, z: s.z, eye: s.eye, ads: s.ads });
    for (const p of this.players.values()) if (p.id !== this.id) p.cur = this.sample(p, this.renderTick);
    stepPlayer(s, entry.inp, this.world, {
      fire: () => this.on.shot?.(s.wpn, computeShot(s, inp.s * 7919 + this.id * 104729, this.world, this.targets())),
      build: (d) => {
        const p = this.world.place(d, this.id, this.team);
        this.ghosts.set(p.key, inp.s);
        entry.built = true;
        this.on.placed?.(p, false, true);
      },
    });
    copyState(entry.after, s);
    const k = Math.exp(-DT * 12);
    this.err.x *= k; this.err.y *= k; this.err.z *= k;
    this.world.growPieces(DT);
    this.pending.push(entry);
    if (this.pending.length > 180) this.pending.shift();
    this.link.send({ ...inp, t: 'i', tl: cmd.t });
  }

  targets() {
    const out = [];
    for (const p of this.players.values()) if (p.cur && p.cur.alive && p.team !== this.team) out.push({ id: p.id, x: p.cur.x, y: p.cur.y, z: p.cur.z, h: heightOf(p.cur) });
    return out;
  }

  sample(p, t) {
    const b = p.buf;
    if (!b.length) return null;
    let i = b.length - 1;
    while (i > 0 && b[i].n > t) i--;
    const a = b[i], c = b[i + 1];
    if (!c) { // sem amostra nova: extrapola no máximo 100 ms
      const k = Math.min(6, Math.max(0, t - a.n)) * DT;
      return { ...a, x: a.x + a.vx * k, z: a.z + a.vz * k };
    }
    const k = Math.min(1, Math.max(0, (t - a.n) / (c.n - a.n))), l = (u, v) => u + (v - u) * k;
    const dy = Math.atan2(Math.sin(c.yaw - a.yaw), Math.cos(c.yaw - a.yaw));
    return { ...a, x: l(a.x, c.x), y: l(a.y, c.y), z: l(a.z, c.z), yaw: a.yaw + dy * k, pitch: l(a.pitch, c.pitch), eye: l(a.eye, c.eye) };
  }

  /** Estado visual do próprio jogador entre dois ticks. */
  view(alpha, out) {
    const s = this.me, p = this.prev, l = (a, b) => a + (b - a) * alpha;
    copyState(out, s);
    out.x = l(p.x, s.x) + this.err.x; out.y = l(p.y, s.y) + this.err.y; out.z = l(p.z, s.z) + this.err.z;
    out.eye = l(p.eye, s.eye); out.ads = l(p.ads, s.ads);
    return out;
  }

  edit(key, mask, rot) {
    this.#edit(key, mask, rot);
    this.link.send({ t: 'edit', k: key, m: mask, r: rot });
  }
  demolish(key) { this.link.send({ t: 'demolish', k: key }); }
  send(m) { this.link.send(m); }
}
