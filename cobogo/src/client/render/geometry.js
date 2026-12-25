// Malhas das peças de construção, com UV pela posição para que edições recortem o desenho.
import * as THREE from 'three';
import { CELL, LEVEL, WALL, RAMP, FLOOR, ROOF_RISE, THICK } from '../../shared/config.js';
import { gx } from '../../shared/world.js';

class Builder {
  constructor() { this.p = []; this.n = []; this.u = []; this.i = []; }
  /** Quadrilátero a,b,c,d em sentido anti-horário; uv por vértice. */
  quad(a, b, c, d, uv) {
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
    let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    if (Math.hypot(nx, ny, nz) < 1e-6) { // a e b coincidem: usa o outro triângulo
      const wx = d[0] - a[0], wy = d[1] - a[1], wz = d[2] - a[2];
      nx = vy * wz - vz * wy; ny = vz * wx - vx * wz; nz = vx * wy - vy * wx;
    }
    const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
    const o = this.p.length / 3;
    [a, b, c, d].forEach((q, k) => { this.p.push(...q); this.n.push(nx, ny, nz); this.u.push(...uv[k]); });
    this.i.push(o, o + 1, o + 2, o, o + 2, o + 3);
  }
  /** Hexaedro com topo e base inclináveis: h(x,z) -> [y0, y1]. */
  hexa(x0, z0, x1, z1, h, uvTop, uvSide) {
    const c = [[x0, z0], [x1, z0], [x1, z1], [x0, z1]], lo = c.map(([x, z]) => [x, h(x, z)[0], z]), hi = c.map(([x, z]) => [x, h(x, z)[1], z]);
    const t = c.map(([x, z]) => uvTop(x, z));
    this.quad(hi[0], hi[3], hi[2], hi[1], [t[0], t[3], t[2], t[1]]);
    this.quad(lo[0], lo[1], lo[2], lo[3], t);
    for (let k = 0; k < 4; k++) {
      const j = (k + 1) % 4;
      this.quad(lo[j], lo[k], hi[k], hi[j], [lo[j], lo[k], hi[k], hi[j]].map((q) => uvSide(q, k)));
    }
  }
  build() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.u, 2));
    g.setIndex(this.i);
    return g;
  }
}

/** Funde os Mesh filhos diretos de um grupo num só, com a cor gravada nos vértices. */
export function bake(group, material) {
  const parts = group.children.filter((m) => m.isMesh), p = [], n = [], c = [], idx = [], v = new THREE.Vector3(), N = new THREE.Matrix3();
  if (parts.length < 2) return;
  for (const m of parts) {
    m.updateMatrix(); N.getNormalMatrix(m.matrix);
    const g = m.geometry, o = p.length / 3, a = g.attributes.position, b = g.attributes.normal, col = m.material.color;
    for (let i = 0; i < a.count; i++) {
      v.fromBufferAttribute(a, i).applyMatrix4(m.matrix); p.push(v.x, v.y, v.z);
      v.fromBufferAttribute(b, i).applyMatrix3(N).normalize(); n.push(v.x, v.y, v.z);
      c.push(col.r, col.g, col.b);
    }
    if (g.index) for (let i = 0; i < g.index.count; i++) idx.push(g.index.getX(i) + o); else for (let i = 0; i < a.count; i++) idx.push(i + o);
    group.remove(m);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3));
  g.setIndex(idx);
  group.add(new THREE.Mesh(g, material));
}

const cache = new Map();
/** Geometria em coordenadas locais, centrada na peça (ver pieceOrigin). */
export function pieceGeometry(type, a, rot, mask) {
  const key = `${type}${a}${rot}:${mask}`;
  if (cache.has(key)) return cache.get(key);
  const b = new Builder(), H = CELL / 2, T = THICK / 2;
  if (type === WALL) {
    const w = CELL / 3, h = LEVEL / 3, uv = (s, y) => [s / CELL, y / LEVEL];
    for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) {
      if (!(mask & (1 << (r * 3 + c)))) continue;
      const s0 = c * w - H, s1 = s0 + w, y0 = r * h - LEVEL / 2, y1 = y0 + h;
      const on = (rr, cc) => rr >= 0 && rr < 3 && cc >= 0 && cc < 3 && mask & (1 << (rr * 3 + cc));
      const P = (s, y, t) => (a === 0 ? [-t, y, s] : [s, y, t]);
      const U = (s, y) => uv(s + H, y + LEVEL / 2);
      b.quad(P(s0, y0, T), P(s1, y0, T), P(s1, y1, T), P(s0, y1, T), [U(s0, y0), U(s1, y0), U(s1, y1), U(s0, y1)]);
      b.quad(P(s1, y0, -T), P(s0, y0, -T), P(s0, y1, -T), P(s1, y1, -T), [U(s1, y0), U(s0, y0), U(s0, y1), U(s1, y1)]);
      const e = [0.004, 0.004], E4 = [e, e, e, e];
      if (!on(r, c - 1)) b.quad(P(s0, y0, -T), P(s0, y0, T), P(s0, y1, T), P(s0, y1, -T), E4);
      if (!on(r, c + 1)) b.quad(P(s1, y0, T), P(s1, y0, -T), P(s1, y1, -T), P(s1, y1, T), E4);
      if (!on(r + 1, c)) b.quad(P(s0, y1, T), P(s1, y1, T), P(s1, y1, -T), P(s0, y1, -T), E4);
      if (!on(r - 1, c)) b.quad(P(s0, y0, -T), P(s1, y0, -T), P(s1, y0, T), P(s0, y0, T), E4);
    }
  } else {
    const e = [0.004, 0.004];
    for (let q = 0; q < 4; q++) {
      if (!(mask & (1 << q))) continue;
      const x0 = q & 1 ? 0 : -H, z0 = q & 2 ? 0 : -H, x1 = x0 + H, z1 = z0 + H;
      if (type === FLOOR) b.hexa(x0, z0, x1, z1, () => [-T, T], (x, z) => [(x + H) / CELL, (z + H) / CELL], () => e);
      else if (type === RAMP) {
        const t = (x, z) => [x + H, z + H, H - x, H - z][rot] / CELL, s = (x, z) => [z + H, H - x, H - z, x + H][rot] / CELL;
        b.hexa(x0, z0, x1, z1, (x, z) => { const y = t(x, z) * LEVEL; return [y - THICK, y]; }, (x, z) => [t(x, z), s(x, z)], () => e);
      } else { // telhado: cada quadrante tem duas faces triangulares da pirâmide
        const y = (x, z) => ROOF_RISE * (1 - Math.max(Math.abs(x), Math.abs(z)) / H);
        const cx = q & 1 ? H : -H, cz = q & 2 ? H : -H;
        const tri = (p, r, s) => {
          for (const [d, flip] of [[0, false], [-THICK, true]]) {
            const v = [p, r, s].map(([x, z]) => [x, y(x, z) + d, z]);
            const n = (v[1][0] - v[0][0]) * (v[2][2] - v[0][2]) - (v[1][2] - v[0][2]) * (v[2][0] - v[0][0]); // >0: normal para baixo
            const o = (n > 0) !== flip ? [v[0], v[2], v[1]] : v;
            b.quad(o[0], o[1], o[2], o[2], [o[0], o[1], o[2], o[2]].map((k) => [(k[0] + H) / CELL, (k[2] + H) / CELL]));
          }
        };
        tri([0, 0], [cx, 0], [cx, cz]); tri([0, 0], [cx, cz], [0, cz]);
        const side = (p, r) => {
          const u = [...p], w = [...r], m = [[u[0], y(...u) - THICK, u[1]], [w[0], y(...w) - THICK, w[1]], [w[0], y(...w), w[1]], [u[0], y(...u), u[1]]];
          b.quad(...m, [e, e, e, e]); b.quad(m[1], m[0], m[3], m[2], [e, e, e, e]);
        };
        side([cx, 0], [cx, cz]); side([0, cz], [cx, cz]);
        if (!(mask & (1 << (q ^ 1)))) side([0, 0], [0, cz]);
        if (!(mask & (1 << (q ^ 2)))) side([0, 0], [cx, 0]);
      }
    }
  }
  const g = b.build();
  cache.set(key, g);
  return g;
}

export function pieceOrigin(p, out) {
  out.set(gx(p.x) + CELL / 2, p.y * LEVEL, gx(p.z) + CELL / 2);
  if (p.type === WALL) { out.y += LEVEL / 2; if (p.a === 0) out.x = gx(p.x); else out.z = gx(p.z); }
  return out;
}

/** Cunha maciça para as rampas do cenário. */
export function wedge(dir) {
  const b = new Builder(), H = CELL / 2;
  const t = (x, z) => [x + H, z + H, H - x, H - z][dir] / CELL;
  b.hexa(-H, -H, H, H, (x, z) => [0, t(x, z) * LEVEL], (x, z) => [t(x, z), (dir % 2 ? x : z) / CELL + 0.5], (q) => [((dir % 2 ? q[2] : q[0]) + H) / CELL, q[1] / LEVEL]);
  return b.build();
}
