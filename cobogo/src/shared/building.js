// Escolha do encaixe de construção a partir da posição e da mira.
import { CELL, LEVEL, WALL, RAMP, FLOOR, ROOF } from './config.js';
import { cellOf, gx, slopeHeight, pieceKey } from './world.js';

/** Direção horizontal dominante: 0:+x 1:+z 2:-x 3:-z */
export function facing(yaw) {
  const x = -Math.sin(yaw), z = -Math.cos(yaw);
  return Math.abs(x) > Math.abs(z) ? (x > 0 ? 0 : 2) : z > 0 ? 1 : 3;
}
const DX = [1, 0, -1, 0], DZ = [0, 1, 0, -1];

function rampUnder(world, x, y, z) {
  const i = cellOf(x), k = cellOf(z);
  for (const l of [Math.floor((y + 0.2) / LEVEL), Math.floor((y - 1.2) / LEVEL)]) {
    const p = world.pieces.get(`c${i},${l},${k}`);
    if (p && p.type === RAMP) {
      const h = slopeHeight(p.cols[0] || { faces: [] }, x, z);
      if (y >= h - 0.6 && y - h < 1.7) return p;
    }
  }
  return null;
}

/** Retorna { desc, ok, taken }: a peça da vez, se cabe ali e se o encaixe já está ocupado. */
export function buildTarget(s, type, yaw, pitch, rotOffset, world) {
  const ci = cellOf(s.x), ck = cellOf(s.z), dir = facing(yaw);
  const base = Math.max(0, Math.floor((s.y + 0.75) / LEVEL));
  const up = pitch > 0.62 ? 1 : 0;
  const tries = [];
  let forward = null; // alternativa um passo à frente, só se o encaixe próximo não tiver apoio

  if (type === WALL) {
    const wall = (i, k, l) => (dir % 2 === 0
      ? { type, x: i + (dir === 0 ? 1 : 0), y: l, z: k, a: 0 }
      : { type, x: i, y: l, z: k + (dir === 1 ? 1 : 0), a: 1 });
    const under = rampUnder(world, s.x, s.y, s.z);
    let l = base;
    if (under && under.rot === dir) l = under.y + 1;       // subindo: parede protege o topo da rampa
    tries.push(wall(ci, ck, l + up));
    if (under && under.rot === dir) tries.push(wall(ci, ck, l + up - 1));
    if (up) tries.push(wall(ci, ck, l));
    forward = wall(ci + DX[dir], ck + DZ[dir], l);
  } else {
    const reach = 2.3 * Math.cos(pitch);
    const px = s.x - Math.sin(yaw) * reach, pz = s.z - Math.cos(yaw) * reach;
    const i = cellOf(px), k = cellOf(pz);
    const under = rampUnder(world, s.x, s.y, s.z);
    let l = base;
    const next = i !== ci || k !== ck;
    if (under && next) {
      const moveDir = i > ci ? 0 : i < ci ? 2 : k > ck ? 1 : 3;
      l = under.y + (moveDir === under.rot ? 1 : 0);
      if (type === RAMP && moveDir === (under.rot + 2) % 4 && under.y > 0) l = under.y - 1;
    }
    const rot = (dir + rotOffset) % 4;
    if (type === RAMP) tries.push({ type, x: i, y: l + up, z: k, rot }, { type, x: i, y: l, z: k, rot });
    else if (type === FLOOR) {
      const f = Math.max(0, Math.floor((s.y + 0.35) / LEVEL));
      const fl = under && next ? l : f;
      tries.push({ type, x: i, y: fl + up, z: k }, { type, x: i, y: fl, z: k });
    } else tries.push({ type, x: i, y: l + 1, z: k, rot: 0 }, { type, x: i, y: l, z: k, rot: 0 });
  }
  let taken = false;
  for (const d of tries) {
    if (world.canPlace(d)) return { desc: d, ok: true };
    if (world.pieces.has(pieceKey(d))) { taken = true; if (type !== WALL) break; }
  }
  if (forward && !taken && world.canPlace(forward)) return { desc: forward, ok: true };
  return { desc: tries[0], ok: false, taken };
}

export function pieceCenter(p) {
  let x = gx(p.x) + CELL / 2, z = gx(p.z) + CELL / 2, y = p.y * LEVEL;
  if (p.type === WALL) { y += LEVEL / 2; if (p.a === 0) x = gx(p.x); else z = gx(p.z); } else if (p.type === RAMP) y += LEVEL / 2;
  else if (p.type === ROOF) y += 0.7;
  return { x, y, z };
}
