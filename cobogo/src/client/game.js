// Uma partida em andamento: liga simulação, visão, som, HUD e entrada.
import { DT, WEAPONS, SHOTGUN, SNIPER, WALL, RAMP, FLOOR, PIECES, EDIT_RANGE } from '../shared/config.js';
import { createState, cameraPose, aimDir, rayTargets } from '../shared/player.js';
import { buildTarget, pieceCenter } from '../shared/building.js';
import { ClientSim } from './sim.js';
import { tileCenter } from './render/pieces.js';
import { C } from './render/palette.js';
import { Vector3 } from 'three';
import { settings } from './settings.js';
import * as audio from './audio.js';

const V = new Vector3(), W = new Vector3();
const v3 = (a) => new Vector3(a[0], a[1], a[2]);

export class Game {
  /** opts: { link, session?, start?, early?, online } */
  constructor(app, opts) {
    this.app = app; this.view = app.view; this.hud = app.hud; this.input = app.input; this.online = !!opts.online;
    this.session = opts.session || null;
    this.sim = new ClientSim(opts.link, { delay: this.online ? 6 : 3 });
    this.vs = createState();
    this.acc = 0; this.paused = false; this.ready = false; this.over = false; this.editing = null;
    this.hurtFlash = 0; this.onFoe = false; this.muzzleBlocked = false; this.steps = new Map(); this.count = -1; this.pingT = 0; this.killer = '';
    this.wasGround = 1; this.wasSlide = 0; this.wasReload = 0; this.fallV = 0;
    const on = this.sim.on;
    on.init = () => this.#init();
    on.spawn = (yaw) => { this.input.yaw = yaw; this.input.pitch = 0; this.stopEdit(); };
    on.placed = (p, silent, mine) => {
      this.view.pieces.add(p, p.team === this.sim.team, silent);
      if (!silent) audio.play('build', pieceCenter(p), mine ? 0.8 : 1);
    };
    on.removed = (p, silent, fall) => {
      this.view.pieces.remove(p);
      if (this.editing?.key === p.key && !silent) this.stopEdit();
      if (silent) return;
      const c = pieceCenter(p), mine = p.team === this.sim.team;
      audio.play('break', c);
      this.view.fx.burst(c.x, c.y, c.z, fall ? 9 : 16, ['#f8f2e4', mine ? C.blue : C.coral, mine ? C.blueSoft : C.coralSoft], { speed: 3.4, size: 0.24, life: 0.8, spread: 2.4 });
    };
    on.damaged = (p) => this.view.pieces.tint(p);
    on.shot = (w, rays) => this.#shot(w, rays);
    on.event = (e) => this.#event(e);
    on.message = (m) => { if (m.t === 'left') this.#left(); if (m.t === 'rematch') app.onRematch(); };
    on.closed = () => this.#left();
    this.input.on = {
      edit: () => this.toggleEdit(), demolish: () => this.demolish(), clear: () => { if (this.sim.mode === 'free') this.sim.send({ t: 'clear' }); },
      mouse: (b, down) => this.#mouse(b, down), reload: () => this.#editReload(), board: (d) => this.ready && this.hud.board(d, this.sim),
      pause: () => app.pause(), tool: () => { this.stopEdit(); audio.play('switch'); },
    };
    for (const m of opts.early || []) opts.link.onmessage(m);
    opts.start?.();
  }

  #init() {
    this.ready = true; this.over = false; this.count = -1;
    this.view.clearChars(); this.steps.clear();
    this.input.reset();
    this.stopEdit();
    this.hud.show(true);
    this.app.onStart(this);
  }

  #left() {
    if (this.closed) return;
    if (this.over) { this.app.onOpponentGone(); return; }
    if (!this.ready) return;
    // O servidor manda o resultado; se a conexão caiu de vez, encerra aqui mesmo.
    setTimeout(() => { if (!this.over && !this.closed) { this.over = true; this.app.onEnd({ team: 0, reason: 'lost', board: [] }, this); } }, 700);
  }

  close() {
    this.closed = true;
    this.stopEdit();
    this.sim.link.close();
    this.view.pieces.showPreview(null);
    for (const p of [...this.sim.world.pieces.values()]) this.view.pieces.remove(p);
    this.view.clearChars();
    this.hud.show(false);
    this.input.on = {};
  }

  // ---------- Quadro ----------

  frame(dt) {
    if (!this.ready) return;
    const sim = this.sim, s = sim.me;
    if (!this.paused) {
      this.acc = Math.min(this.acc + dt, 0.12);
      while (this.acc >= DT) {
        this.acc -= DT;
        const c = this.input.command(!!this.editing);
        if (!this.input.active) c.b = 0;
        this.fallV = s.vy;
        sim.step(c);
        this.session?.tick();
        this.#feel();
      }
    }
    if (this.closed || !sim.snap) return;
    const view = this.view, vs = sim.view(this.acc / DT, this.vs);
    vs.yaw = this.input.yaw; vs.pitch = this.input.pitch;

    if (this.online) { this.pingT -= dt; if (this.pingT <= 0) { this.pingT = 1; sim.send({ t: 'ping', c: performance.now() }); } }
    this.hurtFlash = Math.max(0, this.hurtFlash - dt * 1.6);

    // Personagens
    const me = view.char(sim.id, true);
    me.update(vs, dt);
    const rt = sim.renderTick + this.acc / DT;
    for (const p of sim.players.values()) {
      if (p.id === sim.id) continue;
      const q = sim.sample(p, rt);
      if (!q) continue;
      view.char(p.id, p.team === sim.team).update(q, dt);
      this.#remoteSteps(p.id, q, dt);
    }
    const pose = view.follow(vs, sim.world, settings.fov, dt);
    me.group.visible = pose.back > 0.95 || !vs.alive;
    Object.assign(audio.ear, { x: vs.x, y: vs.y + vs.eye, z: vs.z, yaw: vs.yaw });

    // Prévia de construção e edição
    if (this.editing) this.#updateEdit(pose);
    view.pieces.showPreview(vs.tool && vs.alive && sim.snap.ph === 'live' && !this.editing ? buildTarget(s, vs.tool, vs.yaw, vs.pitch, this.input.rot, sim.world) : null);
    this.#crosshair(vs, pose);
    this.#tips(vs);
    this.#phase();
    this.hud.update(this, vs, dt);
  }

  #crosshair(s, pose) {
    const start = { x: pose.x + pose.d.x * pose.back, y: pose.y + pose.d.y * pose.back, z: pose.z + pose.d.z * pose.back }, w = this.sim.world;
    const hit = w.raycast(start, pose.d, 140), t = rayTargets(start, pose.d, hit ? hit.t : 140, this.sim.targets());
    this.onFoe = !!t && !s.tool;
    // Obstáculo entre o corpo e o ponto mirado: o tiro pararia antes
    this.muzzleBlocked = false;
    if (s.tool || !s.alive) return;
    const at = t ? t.t : hit ? hit.t : 140, eye = { x: s.x, y: s.y + s.eye, z: s.z };
    const d = { x: start.x + pose.d.x * at - eye.x, y: start.y + pose.d.y * at - eye.y, z: start.z + pose.d.z * at - eye.z }, l = Math.hypot(d.x, d.y, d.z);
    if (l < 2) return;
    d.x /= l; d.y /= l; d.z /= l;
    const b = w.raycast(eye, d, l - 0.6);
    this.muzzleBlocked = !!b && b.t < l - 1;
  }

  /** Sons e tremores do próprio corpo. */
  #feel() {
    const s = this.sim.me;
    if (!s.alive) { this.wasGround = 1; return; }
    if (s.gr && !this.wasGround) { audio.play('land', null, Math.min(1, -this.fallV / 16)); if (this.fallV < -14) this.view.shake = 0.6; } else if (!s.gr && this.wasGround && s.vy > 2) audio.play('jump', null, 0.7);
    if (s.sl > 0 && !this.wasSlide) audio.play('slide', null, 0.8);
    if (s.rl > 0 && !this.wasReload) audio.play('reload', null, 0.8);
    if (s.rl <= 0 && this.wasReload && s.ammo[s.wpn] > 0) audio.play('ready', null, 0.8);
    this.wasGround = s.gr; this.wasSlide = s.sl > 0; this.wasReload = s.rl > 0;
    const v = Math.hypot(s.vx, s.vz);
    if (s.gr && s.sl <= 0 && v > 1) { this.walked = (this.walked || 0) + v * DT; if (this.walked > (s.cr ? 1.6 : 2.3)) { this.walked = 0; audio.play('step', null, s.cr ? 0.15 : 0.35); } }
  }
  #remoteSteps(id, q, dt) {
    const v = Math.hypot(q.vx, q.vz); let d = this.steps.get(id) || 0;
    if (q.gr && q.alive && v > 1) { d += v * dt; if (d > 2.3) { d = 0; audio.play('step', q, q.cr ? 0.4 : 1.3); } }
    this.steps.set(id, d);
  }

  #phase() {
    const sn = this.sim.snap;
    if (sn.ph === 'countdown') {
      const n = Math.ceil(sn.tm);
      if (n !== this.count && n > 0) { this.count = n; this.hud.notice(String(n), `Rodada ${sn.rd}`, 1.1); audio.play('count'); }
    } else this.count = -1;
    if (!this.sim.me.alive && sn.rs > 0) this.hud.notice('Eliminado', `${this.killer ? `por ${this.killer} · ` : ''}volta em ${Math.ceil(sn.rs)}`, 0.2);
  }

  #tips(s) {
    const t = this.input.touch, k = (a) => `<b>${a}</b>`;
    let tip = '';
    if (this.editing) tip = t ? 'Toque em Fogo sobre os quadros e em Editar para confirmar' : `${k('Clique')} marca quadros · ${k('R')} ${this.editing.type === RAMP ? 'gira' : 'restaura'} · ${k('F')} confirma`;
    else if (this.sim.mode === 'free' && !t) tip = s.tool ? `${k('Z X V B')} peça · ${k('F')} editar · ${k('G')} demolir · ${k('K')} limpar tudo · ${k('Q')} arma` : `${k('Q')} construir · ${k('1–4')} armas · ${k('C')} correndo desliza`;
    else if (s.tool === RAMP && !t) tip = `${k('R')} gira a rampa`;
    this.hud.tip(tip);
  }

  // ---------- Eventos ----------

  #trace(from, x, y, z, kind, size) {
    const to = V.set(x, y, z);
    this.view.fx.tracer(from, to, size);
    if (kind === 1) this.view.fx.burst(x, y, z, 3, ['#f8f2e4', '#d8cbb0'], { speed: 2, size: 0.05, life: 0.3 });
  }

  #shot(w, rays) {
    const def = WEAPONS[w], from = this.view.muzzle(this.sim.id) || v3([this.sim.me.x, this.sim.me.y + 1.4, this.sim.me.z]), s = this.sim.me;
    const scoped = w === SNIPER && s.ads > 0.85;
    if (scoped) from.set(s.x, s.y + s.eye - 0.25, s.z);
    for (const r of rays) this.#trace(from, r.x, r.y, r.z, r.kind && !r.target ? 1 : 0, w === SNIPER ? 0.06 : 0.028);
    if (!scoped) this.view.fx.flash(from, w === SHOTGUN ? 1.7 : 1);
    const c = this.view.chars.get(this.sim.id); if (c) c.kick = 1;
    audio.play(`shot${w}`, null, 0.55);
    if (rays.some((r) => r.piece)) audio.play('crack', rays.find((r) => r.piece), 0.7);
    const k = 1 - 0.35 * s.ads;
    this.input.kick(def.recoil * k, (Math.random() - 0.5) * def.recoil * 0.7 * k);
    this.view.shake = Math.min(1, this.view.shake + def.recoil * 12);
  }

  #event(e) {
    const { sim, view, hud } = this, name = (id) => sim.players.get(id)?.name || '';
    switch (e.e) {
      case 's': {
        const c = view.chars.get(e.i), from = view.muzzle(e.i);
        if (!from) break;
        c.kick = 1;
        for (const q of e.q) this.#trace(from, q[0], q[1], q[2], q[3], e.w === SNIPER ? 0.06 : 0.028);
        view.fx.flash(from, 1.1);
        audio.play(`shot${e.w}`, from, 0.95);
        break;
      }
      case 'hit': {
        const col = sim.players.get(e.id)?.team === sim.team ? [C.blue, '#f8f2e4'] : [C.coral, C.yellow];
        view.fx.burst(e.x, e.y, e.z, 7, e.sh ? ['#9cc9ff', '#ffffff'] : col, { speed: 2.6, size: 0.06, life: 0.4 });
        if (e.by === sim.id) {
          hud.hitmark(e.head ? 'head' : ''); audio.play(e.brk ? 'shield' : e.head ? 'head' : 'hit');
          hud.number(view.project(e.x, e.y + 0.25, e.z), e.d, e.head ? 'head' : e.sh ? 'sh' : '');
        }
        if (e.id === sim.id) {
          this.hurtFlash = Math.min(1, 0.35 + e.d / 80); view.shake = Math.min(1, view.shake + e.d / 60); audio.play(e.brk ? 'shield' : 'hurt');
          const a = sim.players.get(e.by)?.cur;
          if (a) hud.hurtFrom(this.input.yaw - Math.atan2(-(a.x - sim.me.x), -(a.z - sim.me.z)));
        }
        break;
      }
      case 'kill': {
        const mine = e.by === sim.id, dead = e.id === sim.id;
        const target = sim.players.get(e.id);
        if (target?.kind !== 'dummy') hud.feed(e.by ? `${name(e.by)} eliminou ${name(e.id)}${e.head ? ' na cabeça' : ''}` : `${name(e.id)} caiu`, mine ? 'good' : dead ? 'bad' : '');
        if (mine) { hud.hitmark('kill'); audio.play('kill'); }
        if (dead) { audio.play('death'); this.killer = name(e.by); this.stopEdit(); }
        const p = dead ? sim.me : target?.cur;
        if (p) view.fx.burst(p.x, p.y + 1, p.z, 26, ['#f8f2e4', dead ? C.blue : C.coral, C.yellow], { speed: 4.5, size: 0.13, life: 0.9, spread: 0.5, up: 3 });
        break;
      }
      case 'phase':
        if (e.ph === 'live' && sim.mode === 'duel') { hud.notice('Já!', '', 0.8); audio.play('go'); }
        if (e.ph === 'live' && sim.mode !== 'duel') hud.notice(sim.mode === 'free' ? 'Modo livre' : 'Treino', sim.mode === 'free' ? 'Munição infinita, sem tempo' : 'Primeiro time a 15 abates vence', 2);
        if (e.ph === 'roundEnd') {
          const won = e.winner === sim.id;
          hud.notice(!e.winner ? 'Empate' : won ? 'Ponto seu' : 'Ponto do rival', e.reason === 'time' ? (e.winner ? 'Tempo esgotado: vence quem tem mais vida' : 'Tempo esgotado com vida igual') : '', 2.8);
          audio.play(won ? 'go' : 'count');
        }
        break;
      case 'over': this.over = true; this.stopEdit(); this.app.onEnd(e, this); break;
      default:
    }
  }

  // ---------- Edição ----------

  /** Construção própria sob a mira, dentro do alcance (atravessa buracos já editados). */
  aimedPiece() {
    const { sim } = this, s = sim.me, d = aimDir(this.input.yaw, this.input.pitch), pose = cameraPose({ ...s, yaw: this.input.yaw, pitch: this.input.pitch }, sim.world);
    const hit = sim.world.raycast({ x: pose.x + d.x * pose.back, y: pose.y + d.y * pose.back, z: pose.z + d.z * pose.back }, d, 12);
    const near = (p) => { const c = pieceCenter(p); return p.team === sim.team && Math.hypot(c.x - s.x, c.y - s.y - s.eye, c.z - s.z) <= EDIT_RANGE - 0.2; };
    let best = null, bd = hit ? hit.t + pose.back + 0.3 : 14;
    if (hit?.piece && near(hit.piece)) return hit.piece;
    for (const p of sim.world.pieces.values()) {
      if ((p.type !== WALL && p.type !== FLOOR) || p.mask === PIECES[p.type].full || !near(p)) continue;
      const c = pieceCenter(p), ax = p.type === FLOOR ? 'y' : p.a === 0 ? 'x' : 'z';
      if (Math.abs(d[ax]) < 1e-4) continue;
      const t = (c[ax] - pose[ax]) / d[ax], x = pose.x + d.x * t, y = pose.y + d.y * t, z = pose.z + d.z * t;
      if (t < pose.back || t > bd) continue;
      if (Math.abs(x - c.x) <= 2.05 && Math.abs(z - c.z) <= 2.05 && Math.abs(y - c.y) <= 1.55) { bd = t; best = p; }
    }
    return best;
  }

  toggleEdit() {
    if (this.editing) { this.#confirmEdit(); return; }
    if (this.sim.snap?.ph !== 'live' || !this.sim.me.alive) return;
    const p = this.aimedPiece();
    if (!p) { audio.play('empty'); return; }
    this.editing = { key: p.key, type: p.type, mask: p.mask, rot: p.rot, hover: -1, paint: null };
    audio.play('edit');
  }
  stopEdit() { if (this.editing) { this.editing = null; this.view.pieces.showEdit(null, 0, -1); } }
  #confirmEdit() {
    const e = this.editing, p = this.sim.world.pieces.get(e.key);
    this.stopEdit();
    if (!p || (p.mask === e.mask && p.rot === e.rot)) return;
    this.sim.edit(e.key, e.mask, e.rot);
    audio.play('edit');
  }
  #updateEdit(pose) {
    const e = this.editing, p = this.sim.world.pieces.get(e.key), s = this.sim.me;
    const c = p && pieceCenter(p);
    if (!p || !s.alive || Math.hypot(c.x - s.x, c.y - s.y - s.eye, c.z - s.z) > EDIT_RANGE) { this.stopEdit(); return; }
    let best = -1, bd = 0.72;
    const ghost = { ...p, rot: e.rot }, n = p.type === WALL ? 9 : 4;
    for (let i = 0; i < n; i++) {
      tileCenter(ghost, i, W); W.x -= pose.x; W.y -= pose.y; W.z -= pose.z;
      const k = (W.x * pose.d.x + W.y * pose.d.y + W.z * pose.d.z) / W.length();
      if (k > bd) { bd = k; best = i; }
    }
    if (best !== e.hover) { e.hover = best; if (e.paint !== null) this.#paint(); }
    this.view.pieces.showEdit(ghost, e.mask, e.hover);
  }
  #paint() {
    const e = this.editing;
    if (e.hover < 0) return;
    const bit = 1 << e.hover, next = e.paint ? e.mask | bit : e.mask & ~bit;
    if (next === e.mask || next === 0) return; // sempre sobra um quadro
    e.mask = next; audio.play('tick');
  }
  #editReload() {
    const e = this.editing;
    if (!e) return false;
    if (e.type === RAMP) e.rot = (e.rot + 1) % 4; else e.mask = PIECES[e.type].full;
    audio.play('tick');
    return true;
  }
  /** Consome o mouse durante a edição. */
  #mouse(button, down) {
    const e = this.editing;
    if (!e) return false;
    if (button === 0) {
      if (down && e.hover >= 0) { e.paint = !(e.mask & (1 << e.hover)); this.#paint(); } else e.paint = null;
    } else if (button === 2 && down) e.mask = PIECES[e.type].full;
    return true;
  }
  demolish() { const p = this.editing ? this.sim.world.pieces.get(this.editing.key) : this.aimedPiece(); if (p) { this.stopEdit(); this.sim.demolish(p.key); } else audio.play('empty'); }
}
