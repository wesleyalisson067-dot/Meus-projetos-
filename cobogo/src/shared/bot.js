// Inteligência dos bots. Eles geram os mesmos inputs que um humano, sem atalhos nas regras.
import {
  DT, B, WALL, RAMP, RIFLE, SHOTGUN, SNIPER, PISTOL, WEAPONS, CELL, HALF,
} from './config.js';
import { cameraPose, heightOf } from './player.js';
import { buildTarget, facing } from './building.js';
import { gx, cellOf, pieceKey } from './world.js';

export const LEVELS = {
  easy: { react: 0.42, turn: 4.2, error: 0.085, build: 0.15, head: 0.05, burst: 0.45, aggro: 0.45, edits: false },
  normal: { react: 0.26, turn: 7, error: 0.048, build: 0.55, head: 0.15, burst: 0.7, aggro: 0.7, edits: true },
  hard: { react: 0.15, turn: 12, error: 0.024, build: 0.92, head: 0.32, burst: 0.92, aggro: 0.9, edits: true },
};

const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const DX = [1, 0, -1, 0], DZ = [0, 1, 0, -1];
const dirYaw = (d) => Math.atan2(-DX[d], -DZ[d]);

export class Bot {
  constructor(match, player, level) {
    this.m = match; this.p = player; this.k = LEVELS[level] || LEVELS.normal;
    this.seq = 0;
    this.reset();
  }

  reset() {
    this.seen = 0; this.lost = 9; this.strafe = Math.random() < 0.5 ? 1 : -1; this.strafeT = 0;
    this.stuck = 0; this.climb = 0; this.wallT = 0; this.hurtT = 9; this.ex = 0; this.ey = 0; this.errT = 0;
    this.last = null; this.head = false; this.jump = 0; this.crouch = 0; this.hold = 0; this.wpn = RIFLE; this.wpnT = 0;
    this.detour = 0; this.detourDir = 1;
  }

  onHurt(by) {
    this.hurtT = 0;
    if (by && !this.last) this.last = { x: by.s.x, y: by.s.y, z: by.s.z };
    if (this.wallT <= 0 && Math.random() < this.k.build * 0.45) this.wallT = 0.22;
  }

  /** Yaw/pitch para que o raio da câmera do bot passe por um ponto. */
  aimAt(x, y, z) {
    const s = this.p.s, t = { ...s };
    for (let i = 0; i < 2; i++) {
      const c = cameraPose(t, this.m.world), dx = x - c.x, dy = y - c.y, dz = z - c.z;
      t.yaw = Math.atan2(-dx, -dz);
      t.pitch = Math.atan2(dy, Math.hypot(dx, dz));
    }
    return t;
  }

  visible(q) {
    const s = this.p.s, o = { x: s.x, y: s.y + s.eye, z: s.z };
    for (const h of [heightOf(q.s) * 0.55, heightOf(q.s) - 0.2]) {
      const dx = q.s.x - o.x, dy = q.s.y + h - o.y, dz = q.s.z - o.z, l = Math.hypot(dx, dy, dz) || 1;
      if (!this.m.world.raycast(o, { x: dx / l, y: dy / l, z: dz / l }, l - 0.4)) return true;
    }
    return false;
  }

  think() {
    const { m, p, k } = this, s = p.s;
    const out = { s: ++this.seq, b: 0, y: s.yaw, p: s.pitch, w: this.wpn, t: 0, r: 0, rt: 0 };
    if (!s.alive || m.phase !== 'live') return out;
    let foe = null, fd = 1e9;
    for (const q of m.players.values()) if (q.team !== p.team && q.s.alive) {
      const d = Math.hypot(q.s.x - s.x, q.s.y - s.y, q.s.z - s.z);
      if (d < fd) { fd = d; foe = q; }
    }
    this.hurtT += DT; this.wallT -= DT; this.climb -= DT; this.jump -= DT; this.hold -= DT; this.wpnT -= DT; this.detour -= DT;
    if (!foe) return out;

    // Percepção com atraso de reação
    const see = this.visible(foe);
    if (see) { this.seen += DT; this.lost = 0; } else { this.lost += DT; if (this.lost > 0.35) this.seen = 0; }
    if (see || this.lost < 1.2 || !this.last || Math.random() < 0.02) this.last = { x: foe.s.x, y: foe.s.y, z: foe.s.z };
    const goal = this.last, ready = this.seen > k.react;
    const gxz = Math.hypot(goal.x - s.x, goal.z - s.z);

    this.#chooseWeapon(fd, see, out);

    // Ponto de mira: posição do alvo há `react` segundos, com erro que oscila
    this.errT -= DT;
    if (this.errT <= 0) {
      this.errT = 0.18 + Math.random() * 0.35;
      const e = k.error * (1 + Math.min(1, Math.hypot(foe.s.vx, foe.s.vz) / 9)) * (s.gr ? 1 : 1.5);
      const a = Math.random() * 6.283, r = e * (0.35 + Math.random() * 0.9);
      this.ex = Math.cos(a) * r; this.ey = Math.sin(a) * r * 0.6;
      this.head = Math.random() < k.head;
    }
    let yaw, pitch;
    if (see) {
      const h = foe.hist, d = h[Math.max(0, h.length - 1 - Math.round(k.react * 22))] || foe.s;
      const aim = this.aimAt(d.x, d.y + (this.head ? heightOf(foe.s) - 0.2 : heightOf(foe.s) * 0.55), d.z);
      yaw = aim.yaw + this.ex; pitch = aim.pitch + this.ey;
    } else {
      yaw = Math.atan2(-(goal.x - s.x), -(goal.z - s.z));
      pitch = Math.atan2(goal.y + 1.2 - (s.y + s.eye), Math.max(3, gxz)) * 0.7;
    }

    // Movimento desejado em coordenadas do mundo
    let wx = 0, wz = 0, tool = 0, fire = false, b = 0;
    const tx = (goal.x - s.x) / (gxz || 1), tz = (goal.z - s.z) / (gxz || 1);
    const want = { [SHOTGUN]: 5, [SNIPER]: 26, [RIFLE]: 13, [PISTOL]: 10 }[s.wpn];
    this.strafeT -= DT;
    if (this.strafeT <= 0) { this.strafeT = 0.35 + Math.random() * 0.9; if (Math.random() < 0.7) this.strafe *= -1; }
    if (see) {
      const push = gxz > want + 3 ? 1 : gxz < want * 0.5 ? -0.8 : 0.2 * k.aggro;
      wx = tx * push - tz * this.strafe * 0.9; wz = tz * push + tx * this.strafe * 0.9;
      if (this.jump <= 0 && s.gr && Math.random() < 0.012 * k.aggro) { b |= B.JUMP; this.jump = 1; }
      if (this.crouch <= 0 && Math.random() < 0.006 * k.aggro) this.crouch = 0.4;
    } else { wx = tx; wz = tz; }
    if (this.detour > 0) { const c = this.detourDir; [wx, wz] = [tx * 0.2 - tz * c, tz * 0.2 + tx * c]; }
    // Não encostar nas bordas da arena
    if (Math.abs(s.x) > HALF - 1.5 && Math.sign(wx) === Math.sign(s.x)) { wx = 0; this.strafe *= -1; }
    if (Math.abs(s.z) > HALF - 1.5 && Math.sign(wz) === Math.sign(s.z)) { wz = 0; this.strafe *= -1; }

    if (this.crouch > 0) { this.crouch -= DT; b |= B.CROUCH; }

    // Preso em algo: decide entre atirar na peça, editar a própria, contornar ou subir
    const speed = Math.hypot(s.vx, s.vz);
    this.stuck = (wx || wz) && speed < 1.4 && s.gr ? this.stuck + DT : Math.max(0, this.stuck - DT * 2);
    const ahead = !see || this.stuck > 0.2 ? this.#probe(tx, tz) : null;
    let breaking = null;
    if (ahead?.piece && this.climb <= 0) {
      const q = ahead.piece;
      if (q.team === p.team) {
        if (k.edits && q.type === WALL && this.hurtT > 0.9 && s.rl <= 0) m.edit(p.id, q.key, q.mask & ~0b010010010 || q.mask, q.rot);
        else if (this.stuck > 0.5) m.demolish(p.id, q.key);
      } else if (Math.random() < 0.02 * k.build) this.climb = 1.2;
      else breaking = ahead;
    } else if (ahead && this.stuck > 0.3 && this.climb <= 0 && this.detour <= 0) {
      if (Math.random() < 0.35 + k.build * 0.4) this.climb = 1;
      else { this.detour = 0.8; this.detourDir = Math.random() < 0.5 ? 1 : -1; }
      this.stuck = 0;
    }
    if (!see && this.lost > 3 && this.detour <= 0 && this.climb <= 0 && Math.random() < 0.012) {
      if (Math.random() < k.build) this.climb = 1; else { this.detour = 1.1; this.detourDir = Math.random() < 0.5 ? 1 : -1; }
    }
    // Alvo num nível acima: sobe construindo rampas
    if (this.climb <= 0 && foe.s.y > s.y + 2.2 && gxz < 26 && this.hurtT > 0.4 && (!see || Math.random() < 0.02 * k.build)) this.climb = 0.9;

    if (this.climb > 0 && s.wpn) {
      const d = this.climbDir ?? (this.climbDir = facing(Math.atan2(-tx, -tz)));
      const cx = gx(cellOf(s.x)) + CELL / 2, cz = gx(cellOf(s.z)) + CELL / 2;
      wx = DX[d] || (cx - s.x) * 0.5; wz = DZ[d] || (cz - s.z) * 0.5;
      yaw = dirYaw(d); pitch = 0;
      tool = RAMP; fire = true;
      // Encostado num muro alto a rampa da frente não cabe: ergue uma sob os próprios pés.
      const spot = buildTarget(s, RAMP, yaw, 0, 0, m.world);
      if (!spot.ok && !m.world.pieces.has(pieceKey(spot.desc)) && buildTarget(s, RAMP, yaw, -1.4, 0, m.world).ok) pitch = -1.4;
      if (this.k.build > 0.8 && buildTarget(s, WALL, yaw, 0, 0, m.world).ok && (this.seq & 4)) tool = WALL;
      if (s.y > goal.y + 1.5 && s.gr) this.climb = 0;
      b |= B.SPRINT;
    } else this.climbDir = undefined;

    // Parede de emergência ao levar dano
    if (this.wallT > 0) { tool = WALL; fire = true; pitch = 0; yaw = Math.atan2(-tx, -tz); }

    if (breaking && !see) {
      // A peça está colada no bot: basta encará-la de frente.
      yaw = Math.atan2(breaking.nx, breaking.nz); pitch = -0.05;
      if (!breaking.nx && !breaking.nz) yaw = Math.atan2(-tx, -tz);
      if (Math.abs(wrap(yaw - s.yaw)) < 0.3) fire = true;
      if (gxz > 2) { wx *= 0.1; wz *= 0.1; }
      this.stuck = 0;
    }

    // Giro com velocidade limitada
    const rate = k.turn * (tool ? 2.6 : 1) * DT, dy = wrap(yaw - s.yaw), dp = pitch - s.pitch;
    const step = (d) => Math.sign(d) * Math.min(Math.abs(d), Math.max(rate * 0.12, Math.min(rate, Math.abs(d) * 0.28)));
    out.y = wrap(s.yaw + step(dy));
    out.p = Math.max(-1.5, Math.min(1.5, s.pitch + step(dp)));

    if (!tool && see && ready) {
      const off = Math.hypot(wrap(yaw - out.y), pitch - out.p), w = WEAPONS[s.wpn];
      const tol = s.wpn === SHOTGUN ? 0.12 : s.wpn === SNIPER ? 0.018 : 0.07;
      if (s.wpn !== SHOTGUN && fd > 7) b |= B.ADS;
      const scoped = s.wpn !== SNIPER || s.ads > 0.9;
      if (off < tol && scoped && this.hold <= 0 && !(s.wpn === SHOTGUN && fd > w.far * 0.8)) {
        fire = true;
        if (Math.random() > 0.94 + k.burst * 0.055) this.hold = (1 - k.burst) * 0.9; // pausa entre rajadas
      }
    }
    if (tool && Math.abs(wrap(yaw - out.y)) > 0.5) fire = false;

    if (wx || wz) {
      // Converte a direção do mundo para teclas relativas à mira
      const sy = Math.sin(out.y), cy = Math.cos(out.y), l = Math.hypot(wx, wz);
      const f = (-sy * wx - cy * wz) / l, r = (cy * wx - sy * wz) / l;
      if (f > 0.38) b |= B.FWD; else if (f < -0.38) b |= B.BACK;
      if (r > 0.38) b |= B.RIGHT; else if (r < -0.38) b |= B.LEFT;
      if (!see || gxz > want + 6) b |= B.SPRINT;
    }
    if (this.stuck > 0.25 && s.gr && this.jump <= 0) { b |= B.JUMP; this.jump = 0.6; }
    if (s.rl <= 0 && !tool && (s.ammo[s.wpn] === 0 || (!see && this.lost > 0.6 && s.ammo[s.wpn] < WEAPONS[s.wpn].mag * 0.45)) && !(s.pb & B.RELOAD)) b |= B.RELOAD;
    if (fire) b |= B.FIRE;
    out.b = b; out.t = tool;
    return out;
  }

  #probe(dx, dz) {
    const s = this.p.s, w = this.m.world, d = { x: dx, y: 0, z: dz };
    for (const h of [0.6, 1.5]) {
      const hit = w.raycast({ x: s.x, y: s.y + h, z: s.z }, d, 1.7);
      if (hit && Math.abs(hit.ny) < 0.5) return hit;
    }
    return null;
  }

  #chooseWeapon(d, see, out) {
    const s = this.p.s;
    if (this.wpnT > 0 && s.ammo[s.wpn] > 0) { out.w = this.wpn; return; }
    const has = (i) => s.ammo[i] > 0 || (s.res[i] !== 0 && !see);
    let w = RIFLE;
    if (d < 8 && has(SHOTGUN)) w = SHOTGUN;
    else if (d > 30 && has(SNIPER)) w = SNIPER;
    else if (has(RIFLE)) w = RIFLE;
    else if (has(PISTOL) || s.res[PISTOL]) w = PISTOL;
    if (w !== this.wpn) { this.wpn = w; this.wpnT = 1.1; }
    out.w = this.wpn;
  }
}

/** Alvo de treino: parado ou andando de um lado para o outro. */
export class Dummy {
  constructor(match, player, spec) { this.p = player; this.spec = spec; this.dir = 1; }
  think() {
    const s = this.p.s, m = this.spec.move;
    let b = 0;
    if (m) {
      if (s.x > this.spec.x + m) this.dir = -1; else if (s.x < this.spec.x - m) this.dir = 1;
      if (this.last !== undefined && Math.abs(s.x - this.last) < 0.005 && Math.random() < 0.05) this.dir *= -1;
      this.last = s.x;
      b = this.dir > 0 ? B.LEFT : B.RIGHT; // yaw = PI: esquerda é +x
    }
    return { s: 0, b, y: Math.PI, p: 0, w: 4, t: 0, r: 0, rt: 0 };
  }
}
