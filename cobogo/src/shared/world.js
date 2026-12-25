// Mundo físico: colisores estáticos, peças construídas, raycast e sustentação estrutural.
import {
  CELL, LEVEL, GRID, HALF, MAX_LEVEL, WALL, RAMP, FLOOR, ROOF, PIECES, THICK, ROOF_RISE,
  BUILD_GROW, BUILD_START_HP,
} from './config.js';
import { MAP } from './map.js';

const EPS = 1e-6;
export const gx = (i) => -HALF + i * CELL;
export const cellOf = (v) => Math.floor((v + HALF) / CELL);

export const pieceKey = (d) => {
  if (d.type === WALL) return `w${d.x},${d.y},${d.z},${d.a}`;
  return `${d.type === FLOOR ? 'f' : 'c'}${d.x},${d.y},${d.z}`;
};

// ---------- Colisores ----------

export function boxCollider(minx, miny, minz, maxx, maxy, maxz, piece = null, kind = '') {
  return { slope: false, minx, miny, minz, maxx, maxy, maxz, piece, kind, stamp: 0 };
}

/** Superfície inclinada: y = mínimo dos planos (a*x + b*z + c). Serve a rampas e telhados. */
export function slopeCollider(minx, minz, y0, rise, dir, roof, solid, mask = 15, piece = null) {
  const maxx = minx + CELL, maxz = minz + CELL;
  const k = roof ? rise / (CELL / 2) : rise / CELL;
  const planes = [
    { a: k, b: 0, c: y0 - k * minx }, { a: 0, b: k, c: y0 - k * minz },
    { a: -k, b: 0, c: y0 + k * maxx }, { a: 0, b: -k, c: y0 + k * maxz },
  ];
  const faces = roof ? planes : [planes[dir]];
  const mx = (minx + maxx) / 2, mz = (minz + maxz) / 2;
  const rects = mask === 15 ? [[minx, minz, maxx, maxz]]
    : [0, 1, 2, 3].filter((q) => mask & (1 << q)).map((q) => [
      q & 1 ? mx : minx, q & 2 ? mz : minz, q & 1 ? maxx : mx, q & 2 ? maxz : mz]);
  return {
    slope: true, minx, minz, maxx, maxz, miny: y0 - (solid ? 0 : THICK), maxy: y0 + rise,
    y0, faces, rects, solid, piece, kind: 'slope', stamp: 0,
  };
}

export function slopeHeight(c, x, z) {
  let y = Infinity;
  for (const f of c.faces) y = Math.min(y, f.a * x + f.b * z + f.c);
  return y;
}

export function pieceColliders(p) {
  const T = THICK / 2;
  if (p.type === WALL) {
    const y0 = p.y * LEVEL, out = [];
    const make = (c0, c1, r0, r1) => {
      const u0 = (c0 * CELL) / 3, u1 = (c1 * CELL) / 3, v0 = y0 + r0 * (LEVEL / 3), v1 = y0 + r1 * (LEVEL / 3);
      out.push(p.a === 0
        ? boxCollider(gx(p.x) - T, v0, gx(p.z) + u0, gx(p.x) + T, v1, gx(p.z) + u1, p)
        : boxCollider(gx(p.x) + u0, v0, gx(p.z) - T, gx(p.x) + u1, v1, gx(p.z) + T, p));
    };
    if (p.mask === 511) make(0, 3, 0, 3);
    else for (let c = 0; c < 3; c++) {
      let start = -1;
      for (let r = 0; r <= 3; r++) {
        const on = r < 3 && p.mask & (1 << (r * 3 + c));
        if (on && start < 0) start = r;
        if (!on && start >= 0) { make(c, c + 1, start, r); start = -1; }
      }
    }
    return out;
  }
  const x = gx(p.x), z = gx(p.z), y = p.y * LEVEL;
  if (p.type === FLOOR) {
    if (p.mask === 15) return [boxCollider(x, y - T, z, x + CELL, y + T, z + CELL, p)];
    const h = CELL / 2;
    return [0, 1, 2, 3].filter((q) => p.mask & (1 << q)).map((q) => {
      const ox = q & 1 ? h : 0, oz = q & 2 ? h : 0;
      return boxCollider(x + ox, y - T, z + oz, x + ox + h, y + T, z + oz + h, p);
    });
  }
  return [slopeCollider(x, z, y, p.type === ROOF ? ROOF_RISE : LEVEL, p.rot, p.type === ROOF, false, p.mask, p)];
}

// ---------- Nós de sustentação: vértices da grade que cada peça toca ----------

const node = (i, l, k) => (i * 32 + k) * 32 + l;
export function pieceNodes(p) {
  const { x, y, z } = p;
  if (p.type === WALL) {
    return p.a === 0 ? [node(x, y, z), node(x, y, z + 1), node(x, y + 1, z), node(x, y + 1, z + 1)]
      : [node(x, y, z), node(x + 1, y, z), node(x, y + 1, z), node(x + 1, y + 1, z)];
  }
  const corner = (cx, cz) => {
    let h = 0;
    if (p.type === RAMP) h = [cx, cz, 1 - cx, 1 - cz][p.rot];
    return node(x + cx, y + h, z + cz);
  };
  return [corner(0, 0), corner(1, 0), corner(0, 1), corner(1, 1)];
}

// ---------- Raycast ----------

const ray = { t: 0, nx: 0, ny: 0, nz: 0 };

function rayBox(c, ox, oy, oz, dx, dy, dz, max) {
  let t0 = 0, t1 = max, n = -1, s = 0;
  const o = [ox, oy, oz], d = [dx, dy, dz];
  const lo = [c.minx, c.miny, c.minz], hi = [c.maxx, c.maxy, c.maxz];
  for (let i = 0; i < 3; i++) {
    if (Math.abs(d[i]) < 1e-9) { if (o[i] < lo[i] || o[i] > hi[i]) return false; continue; }
    const inv = 1 / d[i];
    let a = (lo[i] - o[i]) * inv, b = (hi[i] - o[i]) * inv;
    if (a > b) { const q = a; a = b; b = q; }
    if (a > t0) { t0 = a; n = i; s = d[i] > 0 ? -1 : 1; }
    if (b < t1) t1 = b;
    if (t0 > t1) return false;
  }
  ray.t = t0; ray.nx = n === 0 ? s : 0; ray.ny = n === 1 ? s : 0; ray.nz = n === 2 ? s : 0;
  return true;
}

function raySlope(c, ox, oy, oz, dx, dy, dz, max) {
  let hit = false, best = max;
  for (const r of c.rects) for (let i = 0; i < c.faces.length; i++) {
    let t0 = 0, t1 = best, nx = 0, ny = 0, nz = 0, ok = true;
    const clip = (a, b, e, d) => { // semi-espaço a*x + b*y + e*z <= d
      if (!ok) return;
      const den = a * dx + b * dy + e * dz, dist = d - (a * ox + b * oy + e * oz);
      if (Math.abs(den) < 1e-9) { if (dist < 0) ok = false; return; }
      const t = dist / den;
      if (den < 0) { if (t > t0) { t0 = t; nx = a; ny = b; nz = e; } } else if (t < t1) t1 = t;
      if (t0 > t1) ok = false;
    };
    const f = c.faces[i];
    clip(-1, 0, 0, -r[0]); clip(1, 0, 0, r[2]); clip(0, 0, -1, -r[1]); clip(0, 0, 1, r[3]);
    clip(-f.a, 1, -f.b, f.c);
    if (c.solid) clip(0, -1, 0, -c.y0); else clip(f.a, -1, f.b, -(f.c - THICK));
    for (let j = 0; j < c.faces.length && ok; j++) if (j !== i) {
      const g = c.faces[j];
      clip(f.a - g.a, 0, f.b - g.b, g.c - f.c);
    }
    if (ok && t0 < best) {
      best = t0; hit = true;
      const l = Math.hypot(nx, ny, nz) || 1;
      ray.nx = nx / l; ray.ny = ny / l; ray.nz = nz / l;
    }
  }
  ray.t = best;
  return hit;
}

// ---------- Mundo ----------

export class World {
  constructor() {
    this.cells = Array.from({ length: GRID * GRID }, () => []);
    this.pieces = new Map();
    this.nodes = new Map(); // nó -> Set de peças
    this.stamp = 0;
    this.order = 0;
    this.statics = [];
    for (const b of MAP.boxes) {
      this.statics.push(boxCollider(b.minx, b.miny, b.minz, b.maxx, b.maxy, b.maxz, null, b.kind));
    }
    for (const r of MAP.ramps) {
      this.statics.push(slopeCollider(r.cx - CELL / 2, r.cz - CELL / 2, r.y, LEVEL, r.dir, false, true));
    }
    this.statics.forEach((c) => this.#insert(c));
    this.staticNodes = new Set();
    for (let i = 0; i <= GRID; i++) for (let k = 0; k <= GRID; k++) {
      this.staticNodes.add(node(i, 0, k));
      for (let l = 1; l <= MAX_LEVEL; l++) {
        const x = gx(i), y = l * LEVEL, z = gx(k), e = 0.3;
        if (this.statics.some((c) => !c.slope && x >= c.minx - e && x <= c.maxx + e
          && y >= c.miny - e && y <= c.maxy + e && z >= c.minz - e && z <= c.maxz + e)) this.staticNodes.add(node(i, l, k));
      }
    }
  }

  #range(c) {
    const cl = (v) => Math.max(0, Math.min(GRID - 1, v));
    return [cl(cellOf(c.minx - 0.01)), cl(cellOf(c.maxx + 0.01)), cl(cellOf(c.minz - 0.01)), cl(cellOf(c.maxz + 0.01))];
  }
  #insert(c) {
    const [a, b, d, e] = this.#range(c);
    for (let i = a; i <= b; i++) for (let k = d; k <= e; k++) this.cells[i * GRID + k].push(c);
  }
  #remove(c) {
    const [a, b, d, e] = this.#range(c);
    for (let i = a; i <= b; i++) for (let k = d; k <= e; k++) {
      const l = this.cells[i * GRID + k], n = l.indexOf(c);
      if (n >= 0) { l[n] = l[l.length - 1]; l.pop(); }
    }
  }

  /** Colisores cuja caixa toca a região horizontal dada. */
  query(minx, minz, maxx, maxz, out) {
    out.length = 0;
    const s = ++this.stamp;
    const a = Math.max(0, cellOf(minx)), b = Math.min(GRID - 1, cellOf(maxx));
    const d = Math.max(0, cellOf(minz)), e = Math.min(GRID - 1, cellOf(maxz));
    for (let i = a; i <= b; i++) for (let k = d; k <= e; k++) for (const c of this.cells[i * GRID + k]) {
      if (c.stamp === s) continue;
      c.stamp = s;
      if (c.maxx > minx + EPS && c.minx < maxx - EPS && c.maxz > minz + EPS && c.minz < maxz - EPS) out.push(c);
    }
    return out;
  }

  /** Raio contra chão, cenário e peças. `d` normalizado. Retorna null se nada for atingido. */
  raycast(o, d, max) {
    let best = null, bt = max, nx = 0, ny = 0, nz = 0;
    if (d.y < -1e-9) {
      const t = -o.y / d.y;
      if (t >= 0 && t < bt) { bt = t; best = { ground: true, piece: null, kind: 'ground' }; ny = 1; }
    }
    const s = ++this.stamp;
    let i = cellOf(o.x), k = cellOf(o.z), t = 0;
    const si = d.x > 0 ? 1 : -1, sk = d.z > 0 ? 1 : -1;
    const di = Math.abs(d.x) > 1e-9 ? CELL / Math.abs(d.x) : Infinity;
    const dk = Math.abs(d.z) > 1e-9 ? CELL / Math.abs(d.z) : Infinity;
    let ti = di === Infinity ? Infinity : (gx(i + (si > 0 ? 1 : 0)) - o.x) / d.x;
    let tk = dk === Infinity ? Infinity : (gx(k + (sk > 0 ? 1 : 0)) - o.z) / d.z;
    while (t <= bt) {
      if (i >= 0 && k >= 0 && i < GRID && k < GRID) {
        for (const c of this.cells[i * GRID + k]) {
          if (c.stamp === s) continue;
          c.stamp = s;
          const hit = c.slope ? raySlope(c, o.x, o.y, o.z, d.x, d.y, d.z, bt) : rayBox(c, o.x, o.y, o.z, d.x, d.y, d.z, bt);
          if (hit && ray.t < bt) { bt = ray.t; best = c; nx = ray.nx; ny = ray.ny; nz = ray.nz; }
        }
      } else if ((i < 0 && si < 0) || (i >= GRID && si > 0) || (k < 0 && sk < 0) || (k >= GRID && sk > 0)) break;
      if (ti === Infinity && tk === Infinity) break;
      if (ti < tk) { t = ti; ti += di; i += si; } else { t = tk; tk += dk; k += sk; }
    }
    if (!best) return null;
    return { t: bt, piece: best.piece, kind: best.kind, nx, ny, nz, x: o.x + d.x * bt, y: o.y + d.y * bt, z: o.z + d.z * bt };
  }

  /** Altura do apoio mais alto em (x,z) que não passe de `maxY`. */
  supportAt(x, z, maxY) {
    let y = 0;
    for (const c of this.cells[Math.max(0, Math.min(GRID - 1, cellOf(x))) * GRID + Math.max(0, Math.min(GRID - 1, cellOf(z)))]) {
      if (x < c.minx || x > c.maxx || z < c.minz || z > c.maxz) continue;
      let top = c.maxy;
      if (c.slope) {
        if (!c.rects.some((r) => x >= r[0] && x <= r[2] && z >= r[1] && z <= r[3])) continue;
        top = slopeHeight(c, x, z);
      }
      if (top <= maxY && top > y) y = top;
    }
    return y;
  }

  // ----- Peças -----

  inBounds(d) {
    if (d.y < 0 || d.y >= MAX_LEVEL) return false;
    const mx = d.type === WALL && d.a === 0 ? GRID : GRID - 1, mz = d.type === WALL && d.a === 1 ? GRID : GRID - 1;
    return d.x >= 0 && d.z >= 0 && d.x <= mx && d.z <= mz;
  }

  blockedByStatic(d) {
    let x = gx(d.x) + CELL / 2, z = gx(d.z) + CELL / 2, y = d.y * LEVEL;
    if (d.type === WALL) { y += LEVEL / 2; if (d.a === 0) x = gx(d.x); else z = gx(d.z); } else if (d.type !== FLOOR) y += 0.8;
    const e = 0.05;
    return this.statics.some((c) => x > c.minx + e && x < c.maxx - e && z > c.minz + e && z < c.maxz - e
      && y > c.miny + e && y < c.maxy - e);
  }

  neighbors(d) {
    const count = new Map();
    for (const n of pieceNodes(d)) for (const p of this.nodes.get(n) || []) if (p !== d) count.set(p, (count.get(p) || 0) + 1);
    return [...count].filter(([, c]) => c >= 2).map(([p]) => p);
  }
  grounded(d) {
    let n = 0;
    for (const k of pieceNodes(d)) if (this.staticNodes.has(k)) n++;
    return n >= 2;
  }
  supported(d) { return this.grounded(d) || this.neighbors(d).length > 0; }

  canPlace(d) {
    return this.inBounds(d) && !this.pieces.has(pieceKey(d)) && !this.blockedByStatic(d) && this.supported(d);
  }

  place(d, owner, team, hp) {
    const max = PIECES[d.type].hp;
    const p = {
      key: pieceKey(d), type: d.type, x: d.x, y: d.y, z: d.z, a: d.a || 0, rot: d.rot || 0,
      mask: d.mask ?? PIECES[d.type].full, owner, team, max, hp: hp ?? max * BUILD_START_HP,
      grow: hp === undefined ? BUILD_GROW : 0, order: ++this.order, cols: null,
    };
    this.pieces.set(p.key, p);
    p.cols = pieceColliders(p);
    p.cols.forEach((c) => this.#insert(c));
    for (const n of pieceNodes(p)) {
      let s = this.nodes.get(n);
      if (!s) this.nodes.set(n, (s = new Set()));
      s.add(p);
    }
    return p;
  }

  remove(key) {
    const p = this.pieces.get(key);
    if (!p) return null;
    this.pieces.delete(key);
    p.cols.forEach((c) => this.#remove(c));
    for (const n of pieceNodes(p)) {
      const s = this.nodes.get(n);
      if (s) { s.delete(p); if (!s.size) this.nodes.delete(n); }
    }
    return p;
  }

  edit(key, mask, rot) {
    const p = this.pieces.get(key);
    if (!p) return null;
    if (rot !== p.rot) { // girar muda os nós: reinsere a peça inteira
      const keep = { hp: p.hp, grow: p.grow, order: p.order };
      this.remove(key);
      const q = this.place({ ...p, mask, rot }, p.owner, p.team, p.hp);
      Object.assign(q, keep);
      return q;
    }
    p.cols.forEach((c) => this.#remove(c));
    p.mask = mask;
    p.cols = pieceColliders(p);
    p.cols.forEach((c) => this.#insert(c));
    return p;
  }

  /** Peças que perderam ligação com o chão. */
  unsupported() {
    const seen = new Set(), stack = [];
    for (const p of this.pieces.values()) if (this.grounded(p)) { seen.add(p); stack.push(p); }
    while (stack.length) for (const n of this.neighbors(stack.pop())) if (!seen.has(n)) { seen.add(n); stack.push(n); }
    return [...this.pieces.values()].filter((p) => !seen.has(p));
  }

  growPieces(dt) {
    for (const p of this.pieces.values()) if (p.grow > 0) {
      const d = Math.min(dt, p.grow);
      p.grow -= d;
      p.hp = Math.min(p.max, p.hp + (p.max * (1 - BUILD_START_HP) * d) / BUILD_GROW);
    }
  }

  clear() { for (const k of [...this.pieces.keys()]) this.remove(k); }
}
