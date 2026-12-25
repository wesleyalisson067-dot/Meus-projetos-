// Interface durante a partida. Só escreve no DOM quando um valor muda.
import { WEAPONS, PIECES, PLAYER, RIFLE, SHOTGUN, SNIPER, PISTOL, WALL, RAMP, FLOOR, ROOF } from '../shared/config.js';
import { spreadOf, canScope } from '../shared/player.js';

const $ = (id) => document.getElementById(id);
const svg = (d) => `<svg viewBox="0 0 48 30" aria-hidden="true"><path d="${d}"/></svg>`;
const WEAPON_ICON = {
  [RIFLE]: svg('M2 12h8l3-3h17v3h14v3H30v3h-4l1 9h-5l-2-8h-4l-2 6h-5l2-7-9 2z'), [SHOTGUN]: svg('M2 14l9-4h33v3H30v4H17l-3 2-9 4z'),
  [SNIPER]: svg('M1 14l8-3h7V6h12v4h-3v2h22v3H26l1 6h-4l-2-5h-5l-2 6h-4l1-6-10 3z'), [PISTOL]: svg('M11 8h25v7H25l-2 3h-3l-3 9h-7l3-12-2-2z'),
};
const PIECE_ICON = {
  [WALL]: svg('M8 3h32v24H8zm3 3v8h12V6zm15 0v8h11V6zM11 17v7h12v-7zm15 0v7h11v-7z'), [RAMP]: svg('M6 26h34V4zm12-3l19-12v12z'),
  [FLOOR]: svg('M14 9h28l-8 13H6zm2 3l-5 7h21l5-7z'), [ROOF]: svg('M24 4l20 20H4zm0 5L11 21h26z'),
};
const KEYS = { [WALL]: 'Z', [RAMP]: 'X', [FLOOR]: 'V', [ROOF]: 'B' };
export const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const num = (v) => Number(v) || 0; // o placar pode vir do navegador do adversário
const pct = (a, b) => (b ? Math.round((a / b) * 100) : 0);

export class Hud {
  constructor() { this.cache = {}; this.el = {}; this.noticeT = 0; for (const i of ['hud', 'cross', 'blocked', 'mark', 'ring', 'numbers', 'notice', 'tip', 'feed', 'slots', 'stats', 'net', 'vignette', 'scope', 'board', 'ammo', 'clock', 'round']) this.el[i] = $(i); }

  #set(key, value, apply) { if (this.cache[key] !== value) { this.cache[key] = value; apply(value); } }
  #text(id, v) { this.#set(id, v, () => { $(id).textContent = v; }); }

  show(on) { this.el.hud.hidden = !on; if (on) { this.cache = {}; for (const k of ['feed', 'numbers', 'ring', 'notice', 'tip', 'stats']) this.el[k].textContent = ''; this.el.board.hidden = true; } }

  update(g, s, dt) {
    const { sim } = g, snap = sim.snap, e = this.el;
    // Placar e relógio
    const me = sim.players.get(sim.id), foes = [...sim.players.values()].filter((p) => p.team !== sim.team && p.kind !== 'dummy');
    const score = (id) => snap.sc.find((q) => q[0] === id) || [0, 0, 0, 0];
    this.#text('n-me', me.name); this.#text('n-foe', sim.mode === 'free' ? 'Alvos' : foes.length > 1 ? 'Bots' : foes[0]?.name || '');
    this.#text('s-me', String(score(sim.id)[1])); this.#text('s-foe', sim.mode === 'free' ? '–' : String(foes.reduce((n, p) => n + score(p.id)[1], 0)));
    const t = Math.ceil(snap.tm);
    this.#set('clock', sim.mode === 'free' ? '∞' : snap.ph === 'live' ? `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}` : '–:––', (v) => { e.clock.firstElementChild.textContent = v; });
    this.#set('clow', snap.ph === 'live' && sim.rules.time > 0 && t <= 15, (v) => e.clock.classList.toggle('low', v));
    this.#text('round', sim.mode === 'duel' ? `Rodada ${snap.rd}` : sim.mode === 'training' ? `até ${sim.rules.kills}` : 'livre');

    // Vida e escudo
    this.#text('t-hp', String(Math.ceil(s.hp))); this.#text('t-sh', s.sh > 0 ? String(Math.ceil(s.sh)) : '');
    this.#set('hp', s.hp, (v) => { $('b-hp').style.transform = `scaleX(${v / PLAYER.hp})`; $('b-hp').parentNode.classList.toggle('low', v <= 35); });
    this.#set('sh', s.sh, (v) => { $('b-sh').style.transform = `scaleX(${v / PLAYER.shield})`; });

    // Armas e peças
    const w = WEAPONS[s.wpn];
    this.#text('a-mag', s.tool ? '' : String(s.ammo[s.wpn])); this.#text('a-res', s.tool ? '' : s.res[s.wpn] < 0 ? '∞' : String(s.res[s.wpn]));
    this.#text('a-name', s.tool ? PIECES[s.tool].name : s.rl > 0 ? 'Recarregando…' : w.name);
    this.#set('alow', !s.tool && s.ammo[s.wpn] <= w.mag * 0.25, (v) => e.ammo.classList.toggle('low', v));
    this.#set('slots', `${s.tool}|${s.wpn}|${[1, 2, 3, 4].map((i) => (s.ammo[i] || s.res[i] ? 1 : 0))}`, () => {
      e.slots.innerHTML = [1, 2, 3, 4].map((i) => (s.tool
        ? `<div data-b="p${i}" class="${i === s.tool ? 'on' : ''}"><kbd>${KEYS[i]}</kbd>${PIECE_ICON[i]}</div>`
        : `<div data-b="w${i}" class="${i === s.wpn ? 'on' : ''} ${s.ammo[i] || s.res[i] ? '' : 'dry'}"><kbd>${i}</kbd>${WEAPON_ICON[i]}</div>`)).join('');
    });

    // Mira: abre conforme a dispersão real da arma
    const scoped = !s.tool && canScope(s);
    this.#set('scope', scoped, (v) => { e.scope.hidden = !v; e.tip.style.opacity = v ? 0 : 1; });
    const spread = s.tool ? 0.012 : spreadOf(s), px = Math.round(Math.max(4, (spread / Math.tan((g.view.camera.fov * Math.PI) / 360)) * (innerHeight / 2)));
    this.#set('cross', scoped || !s.alive ? -1 : px, (v) => {
      e.cross.hidden = v < 0;
      const [l, r, u, d] = e.cross.children;
      l.style.left = `${-v - 9}px`; r.style.left = `${v}px`; u.style.top = `${-v - 9}px`; d.style.top = `${v}px`;
    });
    this.#set('cbuild', !!s.tool, (v) => e.cross.classList.toggle('build', v));
    this.#set('cfoe', g.onFoe, (v) => e.cross.classList.toggle('foe', v));
    this.#set('blk', g.muzzleBlocked, (v) => { e.blocked.style.opacity = v ? 1 : 0; });
    this.#set('vig', Math.round(Math.max(g.hurtFlash, s.hp <= 35 && s.alive ? 0.4 : 0) * 20) / 20, (v) => { e.vignette.style.opacity = v; });

    if (this.noticeT > 0) { this.noticeT -= dt; if (this.noticeT <= 0) e.notice.textContent = ''; }
    if (sim.mode === 'free') {
      const q = Object.fromEntries(Object.entries(snap.st).map(([k, v]) => [k, num(v)]));
      this.#set('stats', `${q.shots}|${q.hits}|${q.heads}|${q.kills}|${q.builds}`, () => { e.stats.innerHTML = `Precisão <b>${pct(q.hits, q.shots)}%</b><br>Acertos <b>${q.hits}/${q.shots}</b><br>Na cabeça <b>${q.heads}</b><br>Alvos <b>${q.kills}</b><br>Construções <b>${q.builds}</b>`; });
    }
    this.#set('net', `${Math.round(g.view.fps / 5) * 5} FPS${g.online ? ` · ${Math.round(sim.ping)} ms` : ''}`, (v) => { e.net.textContent = v; });
  }

  notice(text, small = '', time = 2) {
    const n = this.el.notice;
    n.textContent = text;
    if (small) { const q = document.createElement('small'); q.textContent = small; n.append(q); }
    n.classList.remove('pop'); void n.offsetWidth; n.classList.add('pop');
    this.noticeT = time;
  }
  tip(html) { this.#set('tip', html, () => { this.el.tip.innerHTML = html; }); }
  feed(text, cls = '') {
    const d = document.createElement('div'); d.textContent = text; d.className = cls;
    this.el.feed.append(d); setTimeout(() => d.remove(), 5000);
    while (this.el.feed.children.length > 5) this.el.feed.firstChild.remove();
  }
  hitmark(kind) { const m = this.el.mark; m.className = ''; void m.offsetWidth; m.className = `on ${kind}`; }
  number(p, v, cls) {
    if (!p) return;
    const b = document.createElement('b'); b.textContent = v; b.className = cls;
    b.style.left = `${p.x + (Math.random() - 0.5) * 26}px`; b.style.top = `${p.y}px`;
    this.el.numbers.append(b); setTimeout(() => b.remove(), 750);
  }
  /** Arco apontando de onde veio o dano (ângulo relativo à visão). */
  hurtFrom(a) { const i = document.createElement('i'); i.style.transform = `rotate(${a}rad)`; this.el.ring.append(i); setTimeout(() => i.remove(), 1000); }
  board(on, sim) {
    this.el.board.hidden = !on;
    if (!on) return;
    const rows = sim.snap.sc.map(([id, sc, k, d]) => ({ p: sim.players.get(id), sc, k, d })).filter((r) => r.p.kind !== 'dummy').sort((a, b) => b.sc - a.sc);
    this.el.board.innerHTML = `<table><tr><th>Jogador</th><th>Pontos</th><th>Abates</th><th>Mortes</th></tr>${rows.map((r) => `<tr><td>${esc(r.p.name)}</td><td>${num(r.sc)}</td><td>${num(r.k)}</td><td>${num(r.d)}</td></tr>`).join('')}</table>`;
  }
}
