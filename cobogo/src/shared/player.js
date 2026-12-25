// Simulação determinística de um jogador. O mesmo código roda na previsão do cliente
// e na autoridade (servidor ou anfitrião), por isso aqui não entra nada de renderização.
import {
  DT, B, PLAYER as P, HALF, CEILING, WEAPONS, SWITCH_TIME, SHOT_RANGE, CAMERA,
  BUILD_INTERVAL, SNIPER,
} from './config.js';
import { slopeHeight } from './world.js';
import { buildTarget } from './building.js';

export function createState(x = 0, y = 0, z = 0, yaw = 0) {
  return {
    x, y, z, vx: 0, vy: 0, vz: 0, yaw, pitch: 0,
    gr: 1, coy: 0, jb: 0, cr: 0, sl: 0, slcd: 0, eye: P.eye, ads: 0,
    hp: P.hp, sh: P.shield, alive: 1, frz: 0,
    wpn: 1, ammo: [0, 30, 6, 5, 12], res: [0, 150, 36, 20, -1],
    cd: 0, rl: 0, sw: 0, bloom: 0, tool: 0, rot: 0, bcd: 0, pb: 0,
  };
}
export function copyState(a, b) {
  for (const k in b) if (k !== 'ammo' && k !== 'res') a[k] = b[k];
  for (let i = 0; i < 5; i++) { a.ammo[i] = b.ammo[i]; a.res[i] = b.res[i]; }
  return a;
}
export function refillAmmo(s) {
  for (let i = 1; i <= 4; i++) {
    s.ammo[i] = WEAPONS[i].mag;
    s.res[i] = WEAPONS[i].reserve === Infinity ? -1 : WEAPONS[i].reserve;
  }
}

export const heightOf = (s) => (s.sl > 0 ? P.slideHeight : s.cr ? P.crouchHeight : P.height);
export const canScope = (s) => s.wpn === SNIPER && s.ads > 0.85;

// ---------- Colisão ----------

const near = [];
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

/** Altura da superfície inclinada sob a base do jogador, ou -Infinity se não houver contato. */
function slopeUnder(c, x, z, r) {
  let best = -Infinity;
  for (const q of c.rects) {
    if (x + r <= q[0] || x - r >= q[2] || z + r <= q[1] || z - r >= q[3]) continue;
    best = Math.max(best, slopeHeight(c, clamp(x, q[0], q[2]), clamp(z, q[1], q[3])));
  }
  return best;
}

function blocked(world, x, y, z, h) {
  const r = P.radius;
  world.query(x - r, z - r, x + r, z + r, near);
  for (const c of near) {
    if (!c.slope) { if (c.maxy > y + 0.001 && c.miny < y + h - 0.001) return true; continue; }
    const s = slopeUnder(c, x, z, r);
    if (s === -Infinity) continue;
    const bottom = c.solid ? c.miny : s - 0.2;
    if (s > y + 0.001 && bottom < y + h - 0.001) return true;
  }
  return false;
}

/** Move num eixo horizontal; sobe degraus e rampas até P.step. */
function slide(world, s, nx, nz, h) {
  if (!blocked(world, nx, s.y, nz, h)) { s.x = nx; s.z = nz; return true; }
  let top = s.y;
  const r = P.radius;
  world.query(nx - r, nz - r, nx + r, nz + r, near);
  for (const c of near) {
    const t = c.slope ? slopeUnder(c, nx, nz, r) : c.maxy;
    const bottom = c.slope && !c.solid ? t - 0.2 : c.miny;
    if (t > top && bottom < s.y + h && t <= s.y + P.step) top = t;
  }
  if (top > s.y && !blocked(world, nx, top, nz, h)) {
    s.x = nx; s.z = nz; s.y = top;
    if (s.vy < 0) s.vy = 0;
    return true;
  }
  return false;
}

/** Superfície mais alta entre `from` e `to` (to < from). */
function floorBelow(world, x, z, from, to) {
  const r = P.radius;
  let best = to <= 0 && from >= 0 ? 0 : -Infinity;
  world.query(x - r, z - r, x + r, z + r, near);
  for (const c of near) {
    const t = c.slope ? slopeUnder(c, x, z, r) : c.maxy;
    if (t <= from && t >= to && t > best) best = t;
  }
  return best;
}
function ceilingAbove(world, x, z, from, to) {
  const r = P.radius;
  let best = Infinity;
  world.query(x - r, z - r, x + r, z + r, near);
  for (const c of near) {
    const b = c.slope ? (c.solid ? c.miny : slopeUnder(c, x, z, r) - 0.2) : c.miny;
    if (b >= from && b <= to && b < best) best = b;
  }
  return best;
}

/** Tira o jogador de dentro de peças colocadas sobre ele (parede, piso ou rampa). */
export function depenetrate(world, s) {
  const h = heightOf(s), r = P.radius;
  if (!blocked(world, s.x, s.y, s.z, h)) return;
  world.query(s.x - r, s.z - r, s.x + r, s.z + r, near);
  const options = [];
  let top = 0;
  for (const c of [...near]) {
    if (c.slope) {
      const t = slopeUnder(c, s.x, s.z, r);
      if (t > s.y) options.push([s.x, t + 0.002, s.z]);
    } else if (c.maxy > s.y && c.miny < s.y + h) {
      const e = r + 0.002;
      options.push([c.minx - e, s.y, s.z], [c.maxx + e, s.y, s.z], [s.x, s.y, c.minz - e], [s.x, s.y, c.maxz + e], [s.x, c.maxy + 0.002, s.z]);
      if (c.miny - h - 0.002 >= 0) options.push([s.x, c.miny - h - 0.002, s.z]);
    }
  }
  for (const c of near) top = Math.max(top, c.miny < s.y + h ? (c.slope ? slopeUnder(c, s.x, s.z, r) : c.maxy) : 0);
  options.push([s.x, top + 0.002, s.z]);
  const lim = HALF - r;
  let best = null, bd = 3.3;
  for (const o of options) {
    const d = Math.hypot(o[0] - s.x, o[1] - s.y, o[2] - s.z);
    if (d < bd && Math.abs(o[0]) <= lim && Math.abs(o[2]) <= lim && !blocked(world, o[0], o[1], o[2], h)) { bd = d; best = o; }
  }
  if (best) {
    if (best[1] > s.y && s.vy < 0) s.vy = 0;
    [s.x, s.y, s.z] = best;
  }
}

function approach(v, target, d) { return v < target ? Math.min(target, v + d) : Math.max(target, v - d); }

function stepMovement(s, b, pressed, world) {
  const frozen = s.frz;
  if (frozen) b &= B.ADS;
  const fwd = (b & B.FWD ? 1 : 0) - (b & B.BACK ? 1 : 0), side = (b & B.RIGHT ? 1 : 0) - (b & B.LEFT ? 1 : 0);
  const sin = Math.sin(s.yaw), cos = Math.cos(s.yaw), l = Math.hypot(fwd, side) || 1;
  const wx = (-sin * fwd + cos * side) / l, wz = (-cos * fwd - sin * side) / l;
  const moving = fwd !== 0 || side !== 0;

  // Agachar e deslizar
  s.slcd = Math.max(0, s.slcd - DT);
  const speed = Math.hypot(s.vx, s.vz);
  if (!frozen && pressed & B.CROUCH && s.gr && s.slcd <= 0 && s.sl <= 0 && speed > P.walk + 0.6) {
    s.sl = P.slideTime;
    const k = P.slideSpeed / speed;
    s.vx *= k; s.vz *= k;
  }
  if (s.sl > 0) {
    s.sl -= DT;
    if (!(b & B.CROUCH) || s.sl <= 0) { s.sl = 0; s.slcd = P.slideCooldown; }
  }
  const wantCrouch = !!(b & B.CROUCH);
  if (wantCrouch) s.cr = 1;
  else if (s.cr && s.sl <= 0 && !blocked(world, s.x, s.y, s.z, P.height)) s.cr = 0;

  // Velocidade desejada
  if (s.sl > 0) {
    const d = Math.exp(-1.15 * DT);
    s.vx *= d; s.vz *= d;
    if (moving) { s.vx += wx * 7 * DT; s.vz += wz * 7 * DT; }
  } else {
    let max = P.walk;
    if (s.cr) max = P.crouch;
    else if (s.ads > 0.4) max = P.ads;
    else if (b & B.SPRINT && fwd > 0) max = P.sprint;
    if (s.gr) {
      const a = (moving ? P.groundAccel : P.friction) * DT;
      s.vx = approach(s.vx, moving ? wx * max : 0, a * Math.max(0.35, Math.abs(moving ? wx : 1)));
      s.vz = approach(s.vz, moving ? wz * max : 0, a * Math.max(0.35, Math.abs(moving ? wz : 1)));
    } else if (moving) {
      // No ar conserva o embalo: só acelera até o maior entre a velocidade atual e a máxima.
      const cap = Math.max(max, Math.hypot(s.vx, s.vz));
      s.vx += wx * P.airAccel * DT; s.vz += wz * P.airAccel * DT;
      const n = Math.hypot(s.vx, s.vz);
      if (n > cap) { s.vx *= cap / n; s.vz *= cap / n; }
    }
  }

  // Pulo com tolerância de borda e memória de tecla
  s.coy = s.gr ? P.coyote : Math.max(0, s.coy - DT);
  s.jb = pressed & B.JUMP ? P.jumpBuffer : Math.max(0, s.jb - DT);
  let jumped = false;
  if (!frozen && (s.jb > 0 || (b & B.JUMP && s.gr)) && s.coy > 0) {
    s.vy = P.jump; s.gr = 0; s.coy = 0; s.jb = 0; jumped = true;
    if (s.sl > 0) { s.sl = 0; s.slcd = P.slideCooldown; }
  }
  if (!s.gr) s.vy = Math.max(-P.terminal, s.vy - P.gravity * DT);

  // Integração em subpassos para não atravessar peças finas
  depenetrate(world, s);
  const dx = s.vx * DT, dy = s.vy * DT, dz = s.vz * DT;
  const n = Math.max(1, Math.ceil(Math.max(Math.abs(dx), Math.abs(dy), Math.abs(dz)) / 0.12));
  const lim = HALF - P.radius;
  const wasGround = s.gr && !jumped;
  const h = heightOf(s);
  for (let i = 0; i < n; i++) {
    const nx = clamp(s.x + dx / n, -lim, lim), nz = clamp(s.z + dz / n, -lim, lim);
    if (nx !== s.x && !slide(world, s, nx, s.z, h)) s.vx = 0;
    if (nz !== s.z && !slide(world, s, s.x, nz, h)) s.vz = 0;
    if (wasGround && s.vy <= 0) continue;
    const ny = s.y + dy / n;
    if (s.vy <= 0) {
      const f = floorBelow(world, s.x, s.z, s.y + 0.02, ny);
      if (f > -Infinity) { s.y = f; s.vy = 0; s.gr = 1; break; }
      s.y = ny;
    } else {
      const c = ceilingAbove(world, s.x, s.z, s.y + h - 0.02, ny + h);
      if (c < Infinity || ny > CEILING) { s.y = Math.max(s.y, Math.min(c, CEILING + h) - h - 0.001); s.vy = 0; break; }
      if (blocked(world, s.x, ny, s.z, h)) { // rampa inclinada subindo contra os pés
        const f = floorBelow(world, s.x, s.z, ny + 0.4, ny);
        if (f > -Infinity) { s.y = f; s.vy = 0; s.gr = 1; }
        break;
      }
      s.y = ny;
    }
  }
  if (wasGround) { // cola no chão ao descer rampas; cai se não houver apoio
    const f = floorBelow(world, s.x, s.z, s.y + 0.02, s.y - 0.42);
    if (f > -Infinity) { s.y = f; s.vy = 0; s.gr = 1; } else { s.gr = 0; }
  }

  const targetEye = s.sl > 0 ? P.slideEye : s.cr ? P.crouchEye : P.eye;
  s.eye += (targetEye - s.eye) * 0.25;
}

// ---------- Câmera e mira (iguais no cliente e na autoridade) ----------

const v = (x, y, z) => ({ x, y, z });
export function aimDir(yaw, pitch) {
  const c = Math.cos(pitch);
  return v(-Math.sin(yaw) * c, Math.sin(pitch), -Math.cos(yaw) * c);
}

export function cameraPose(s, world) {
  const w = WEAPONS[s.wpn], a = s.tool ? 0 : s.ads;
  const dist = CAMERA.dist + (w.adsDist - CAMERA.dist) * a;
  const scoped = w.adsDist === 0 ? a : 0;
  const side = CAMERA.side * (1 - scoped), up = CAMERA.up * (1 - scoped);
  const d = aimDir(s.yaw, s.pitch);
  const o = v(s.x, s.y + s.eye, s.z);
  const rx = Math.cos(s.yaw), rz = -Math.sin(s.yaw);
  const sl = Math.hypot(side, up);
  if (sl > 0.01) {
    const sd = v((rx * side) / sl, up / sl, (rz * side) / sl);
    const hit = world.raycast(o, sd, sl + 0.25);
    const len = hit ? Math.max(0, hit.t - 0.25) : sl;
    o.x += sd.x * len; o.y += sd.y * len; o.z += sd.z * len;
  }
  let back = dist;
  if (dist > 0.01) {
    const hit = world.raycast(o, v(-d.x, -d.y, -d.z), dist + 0.25);
    if (hit) back = Math.max(0, hit.t - 0.25);
  }
  return { x: o.x - d.x * back, y: o.y - d.y * back, z: o.z - d.z * back, back, d };
}

export function spreadOf(s) {
  const w = WEAPONS[s.wpn];
  let k = 1;
  const sp = Math.hypot(s.vx, s.vz);
  if (!s.gr) k = 1.9; else if (s.sl > 0) k = 1.25; else if (sp > P.walk + 0.5) k = 1.6; else if (sp > 0.6) k = 1.2;
  if (s.cr && s.sl <= 0) k *= 0.7;
  const base = w.spread + (w.adsSpread - w.spread) * s.ads;
  return base * k + s.bloom * (1 - 0.45 * s.ads);
}

/** Gerador pseudoaleatório semeado: a mesma sequência no cliente e no servidor. */
export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function rayAabb(o, d, x0, y0, z0, x1, y1, z1, max) {
  let t0 = 0, t1 = max;
  for (const [p, q, a, b] of [[o.x, d.x, x0, x1], [o.y, d.y, y0, y1], [o.z, d.z, z0, z1]]) {
    if (Math.abs(q) < 1e-9) { if (p < a || p > b) return -1; continue; }
    let u = (a - p) / q, w = (b - p) / q;
    if (u > w) { const k = u; u = w; w = k; }
    if (u > t0) t0 = u;
    if (w < t1) t1 = w;
    if (t0 > t1) return -1;
  }
  return t0;
}

/** Alvos: [{ id, x, y, z, h }]. Cabeça = 0,42 m superiores. */
export function rayTargets(o, d, max, targets) {
  let best = null, bt = max;
  for (const p of targets) {
    const top = p.y + p.h, neck = top - 0.42;
    const th = rayAabb(o, d, p.x - 0.23, neck, p.z - 0.23, p.x + 0.23, top + 0.04, p.z + 0.23, bt);
    const tb = rayAabb(o, d, p.x - 0.37, p.y, p.z - 0.37, p.x + 0.37, neck, p.z + 0.37, bt);
    if (th >= 0 && (tb < 0 || th <= tb)) { bt = th; best = { id: p.id, head: true, t: th }; } else if (tb >= 0) { bt = tb; best = { id: p.id, head: false, t: tb }; }
  }
  return best;
}

/** Calcula os projéteis de um disparo: câmera acha o ponto mirado, o olho dispara até ele. */
export function computeShot(s, seed, world, targets) {
  const w = WEAPONS[s.wpn], cam = cameraPose(s, world), d = cam.d;
  const start = v(cam.x + d.x * cam.back, cam.y + d.y * cam.back, cam.z + d.z * cam.back);
  const wh = world.raycast(start, d, SHOT_RANGE), th = rayTargets(start, d, wh ? wh.t : SHOT_RANGE, targets);
  const at = th ? th.t : wh ? wh.t : SHOT_RANGE;
  const eye = v(s.x, s.y + s.eye, s.z);
  let ax = start.x + d.x * at - eye.x, ay = start.y + d.y * at - eye.y, az = start.z + d.z * at - eye.z;
  const l = Math.hypot(ax, ay, az);
  if (l < 0.8) { ax = d.x; ay = d.y; az = d.z; } else { ax /= l; ay /= l; az /= l; }
  // Base ortonormal para o cone de dispersão
  const rl = Math.hypot(ax, az) || 1, rx = -az / rl, rz = ax / rl;
  const ux = -rz * ay, uy = rz * ax - rx * az, uz = rx * ay;
  const rand = rng(seed), sp = spreadOf(s), out = [];
  for (let i = 0; i < w.pellets; i++) {
    const r = sp * Math.sqrt(rand()), a = rand() * Math.PI * 2, q = Math.cos(a) * r, k = Math.sin(a) * r;
    let x = ax + rx * q + ux * k, y = ay + uy * k, z = az + rz * q + uz * k;
    const n = Math.hypot(x, y, z);
    const dir = v(x / n, y / n, z / n);
    const h = world.raycast(eye, dir, SHOT_RANGE), t = rayTargets(eye, dir, h ? h.t : SHOT_RANGE, targets);
    const dist = t ? t.t : h ? h.t : SHOT_RANGE;
    out.push({
      x: eye.x + dir.x * dist, y: eye.y + dir.y * dist, z: eye.z + dir.z * dist, dist,
      target: t ? t.id : null, head: t ? t.head : false, piece: !t && h ? h.piece : null,
      kind: t ? 'player' : h ? h.kind || 'piece' : null, nx: h ? h.nx : 0, ny: h ? h.ny : 1, nz: h ? h.nz : 0,
    });
  }
  return out;
}

export function damageAt(w, dist, head) {
  const k = clamp((dist - w.near) / (w.far - w.near), 0, 1);
  return w.dmg * (1 - (1 - w.minMul) * k) * (head ? w.head : 1);
}

// ---------- Armas e construção ----------

function startReload(s, w) {
  if (s.rl > 0 || s.ammo[s.wpn] >= w.mag || s.res[s.wpn] === 0) return;
  s.rl = w.reload;
}

function stepGear(s, inp, b, pressed, world, ctx) {
  s.cd = Math.max(-DT, s.cd - DT);
  s.bcd = Math.max(-DT, s.bcd - DT);
  if (inp.w !== s.wpn && WEAPONS[inp.w]) { s.wpn = inp.w; s.sw = SWITCH_TIME; s.rl = 0; s.cd = Math.min(s.cd, 0.1); s.bloom = 0; }
  if (inp.t !== s.tool) { if (!inp.t) s.sw = Math.max(s.sw, 0.08); else s.rl = 0; s.tool = inp.t; }
  s.rot = inp.r;
  s.sw = Math.max(0, s.sw - DT);
  const w = WEAPONS[s.wpn];
  s.bloom = Math.max(0, s.bloom - w.bloomMax * 2.6 * DT);
  const ads = b & B.ADS && !s.tool && s.rl <= 0 && s.sw <= 0;
  s.ads = clamp(s.ads + (ads ? DT / 0.14 : -DT / 0.11), 0, 1);

  if (s.rl > 0) {
    s.rl -= DT;
    if (s.rl <= 0) {
      s.rl = 0;
      const need = w.mag - s.ammo[s.wpn], got = s.res[s.wpn] < 0 ? need : Math.min(need, s.res[s.wpn]);
      s.ammo[s.wpn] += got;
      if (s.res[s.wpn] > 0) s.res[s.wpn] -= got;
    }
  }
  if (s.frz) return;

  if (s.tool) {
    if (ctx.replay) { if (ctx.built) s.bcd += BUILD_INTERVAL; } else if (b & B.FIRE && s.bcd <= 0) {
      const t = buildTarget(s, s.tool, s.yaw, s.pitch, s.rot, world);
      if (t.ok && ctx.build) { ctx.build(t.desc); s.bcd += BUILD_INTERVAL; }
    }
    return;
  }
  if (pressed & B.RELOAD) startReload(s, w);
  if (b & B.FIRE && s.cd <= 0 && s.sw <= 0 && s.rl <= 0) {
    if (s.ammo[s.wpn] > 0) {
      s.ammo[s.wpn]--;
      s.cd += w.interval;
      if (ctx.fire) ctx.fire(w);
      s.bloom = Math.min(w.bloomMax, s.bloom + w.bloom);
      if (s.ammo[s.wpn] === 0) startReload(s, w);
    } else startReload(s, w);
  }
}

/** Avança um jogador em um tick. `ctx.fire(arma)` e `ctx.build(desc)` recebem as ações. */
export function stepPlayer(s, inp, world, ctx = {}) {
  s.yaw = inp.y; s.pitch = inp.p;
  const pressed = inp.b & ~s.pb;
  s.pb = inp.b;
  if (!s.alive) return;
  stepMovement(s, inp.b, pressed, world);
  stepGear(s, inp, inp.b, pressed, world, ctx);
}

export const idleInput = (s) => ({ s: 0, b: 0, y: s.yaw, p: s.pitch, w: s.wpn, t: 0, r: 0, rt: 0 });
