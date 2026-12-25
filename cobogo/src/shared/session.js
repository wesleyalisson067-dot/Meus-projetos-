// Sessão anfitriã: liga uma partida a um ou dois canais de mensagens.
// Roda no navegador (contra bot ou P2P) e no servidor Node, sem alterações.
import { Match } from './match.js';

export const cleanName = (n) => String(n ?? '').replace(/[^\p{L}\p{N} _.\-]/gu, '').trim().slice(0, 14) || 'Jogador';

/** Aceita só inputs bem formados; valores fora do intervalo são descartados. */
export function cleanInput(m) {
  const f = Number.isFinite;
  if (!m || !Number.isInteger(m.s) || m.s < 1 || !f(m.y) || !f(m.p) || !Number.isInteger(m.b)) return null;
  const int = (v, a, b, d) => (Number.isInteger(v) && v >= a && v <= b ? v : d);
  return {
    s: m.s, b: m.b & 1023, y: m.y % (Math.PI * 2), p: Math.max(-1.54, Math.min(1.54, m.p)),
    w: int(m.w, 1, 4, 1), t: int(m.tl, 0, 4, 0), r: int(m.r, 0, 3, 0), rt: f(m.rt) ? m.rt : 0,
  };
}

export class HostSession {
  constructor(opts = {}) {
    this.opts = opts;
    this.humans = opts.humans || 1;
    this.snapEvery = opts.snapEvery || 2;
    this.clients = new Map(); // link -> { name, id, rematch }
    this.match = null;
    this.onEmpty = null;
  }

  get full() { return this.clients.size >= this.humans; }

  join(link, name) {
    if (this.full) return false;
    this.clients.set(link, { name: cleanName(name), id: 0, rematch: false });
    link.onmessage = (m) => this.#message(link, m);
    link.onclose = () => this.leave(link);
    if (this.full) this.begin();
    return true;
  }

  begin() {
    this.match = new Match(this.opts);
    let team = 1;
    for (const c of this.clients.values()) {
      c.id = this.match.addPlayer({ name: c.name, team: team++ }).id;
      c.rematch = false;
    }
    this.match.start();
    this.match.events.length = 0;
    for (const [link, c] of this.clients) {
      link.send(this.match.init(c.id));
      link.send(this.match.snapshot(c.id));
    }
  }

  leave(link) {
    const c = this.clients.get(link);
    if (!c) return;
    this.clients.delete(link);
    if (this.match) this.match.leave(c.id);
    for (const l of this.clients.keys()) l.send({ t: 'left' });
    if (!this.clients.size) this.onEmpty?.();
  }

  #message(link, m) {
    const c = this.clients.get(link), g = this.match;
    if (!c || !m || typeof m !== 'object') return;
    switch (m.t) {
      case 'i': {
        const inp = cleanInput(m);
        if (g && inp) g.input(c.id, inp);
        break;
      }
      case 'edit': if (g && typeof m.k === 'string') g.edit(c.id, m.k, m.m, m.r); break;
      case 'demolish': if (g && typeof m.k === 'string') g.demolish(c.id, m.k); break;
      case 'clear': if (g) g.resetBuilds(); break;
      case 'ping': link.send({ t: 'pong', c: m.c }); break;
      case 'rematch':
        if (!g || g.phase !== 'over' || c.rematch) break;
        c.rematch = true;
        if (this.clients.size === this.humans && [...this.clients.values()].every((q) => q.rematch)) this.begin();
        else for (const [l, q] of this.clients) if (q !== c) l.send({ t: 'rematch' });
        break;
      default:
    }
  }

  tick() {
    const g = this.match;
    if (!g) return;
    g.tick();
    const ev = g.events;
    if (ev.length) {
      g.events = [];
      for (const [link, c] of this.clients) {
        const mine = ev.filter((e) => !e.to || e.to === c.id);
        if (mine.length) link.send({ t: 'e', n: g.n, ev: mine });
      }
    }
    if (g.n % this.snapEvery === 0 && !(g.phase === 'over' && g.n % 30)) for (const [link, c] of this.clients) link.send(g.snapshot(c.id));
  }
}

/** Par de canais em memória. `clone` imita a serialização da rede. */
export function linkPair() {
  const mk = () => ({ onmessage: null, onclose: null, open: true });
  const a = mk(), b = mk();
  const wire = (from, to) => {
    from.send = (m) => { if (to.open) to.onmessage?.(JSON.parse(JSON.stringify(m))); };
    from.close = () => { if (!from.open) return; from.open = false; to.open = false; to.onclose?.(); };
  };
  wire(a, b); wire(b, a);
  return [a, b];
}
