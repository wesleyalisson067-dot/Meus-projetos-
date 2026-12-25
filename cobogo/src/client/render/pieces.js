// Desenho das construções com InstancedMesh: um lote por formato e dono.
import * as THREE from 'three';
import { WALL, RAMP, FLOOR, ROOF, CELL, LEVEL } from '../../shared/config.js';
import { C, tiles, chevrons } from './palette.js';
import { pieceGeometry, pieceOrigin } from './geometry.js';

const M = new THREE.Matrix4(), V = new THREE.Vector3(), S = new THREE.Vector3(), Q = new THREE.Quaternion(), K = new THREE.Color();

export class PieceLayer {
  constructor(scene) {
    this.scene = scene;
    this.pools = new Map();
    this.anim = new Set();
    const bg = '#f8f2e4', make = (map) => new THREE.MeshLambertMaterial({ map });
    this.mats = [[C.coral, C.coralSoft, C.coralDeep], [C.blue, C.blueSoft, C.blueDeep]].map(([m, s, d], i) => ({
      [WALL]: make(tiles(4, 3, m, s, bg, 21 + i, d)), [FLOOR]: make(tiles(4, 4, m, bg, s, 33 + i, d)),
      [RAMP]: make(chevrons(m, bg, d)), [ROOF]: make(tiles(4, 4, m, s, bg, 47 + i, d)),
    }));
    const ghost = (color) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.36, depthWrite: false });
    this.ok = ghost('#3f8cff'); this.bad = ghost('#ff3b26');
    this.preview = new THREE.Mesh(new THREE.BufferGeometry(), this.ok);
    this.preview.visible = false; this.preview.renderOrder = 4;
    scene.add(this.preview);
    this.tiles = Array.from({ length: 9 }, () => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.5, depthWrite: false, depthTest: false }));
      m.visible = false; m.renderOrder = 6; scene.add(m); return m;
    });
  }

  #pool(p, mine) {
    const key = `${mine ? 1 : 0}|${p.type}|${p.a}|${p.rot}|${p.mask}`;
    let q = this.pools.get(key);
    if (!q) {
      q = { items: [], mesh: null, cap: 0, geo: pieceGeometry(p.type, p.a, p.rot, p.mask), mat: this.mats[mine ? 1 : 0][p.type] };
      this.pools.set(key, q);
    }
    return q;
  }
  #grow(q) {
    const cap = Math.max(16, q.cap * 2), m = new THREE.InstancedMesh(q.geo, q.mat, cap);
    m.castShadow = m.receiveShadow = true; m.frustumCulled = false;
    m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    m.setColorAt(0, K.set('#fff'));
    if (q.mesh) { this.scene.remove(q.mesh); q.mesh.dispose(); }
    q.mesh = m; q.cap = cap;
    this.scene.add(m);
    q.items.forEach((p, i) => { p.gfx.i = i; this.#write(p); });
  }

  add(p, mine, instant) {
    const q = this.#pool(p, mine);
    p.gfx = { q, i: q.items.length, t: instant ? 1 : 0 };
    q.items.push(p);
    if (q.items.length > q.cap) this.#grow(q);
    q.mesh.count = q.items.length;
    this.#write(p);
    if (!instant) this.anim.add(p);
  }

  remove(p) {
    const g = p.gfx;
    if (!g) return;
    const { items, mesh } = g.q, last = items.pop();
    if (last !== p) { items[g.i] = last; last.gfx.i = g.i; this.#write(last); }
    mesh.count = items.length;
    p.gfx = null;
    this.anim.delete(p);
  }

  #write(p) {
    const { q, i, t } = p.gfx, k = t >= 1 ? 1 : 1 - (1 - t) ** 3 * Math.cos(t * 5);
    q.mesh.setMatrixAt(i, M.compose(pieceOrigin(p, V), Q, S.setScalar(Math.max(0.05, k))));
    q.mesh.instanceMatrix.needsUpdate = true;
    this.tint(p);
  }
  tint(p) {
    if (!p.gfx) return;
    const d = 0.42 + 0.58 * Math.min(1, p.hp / (p.max * 0.9));
    p.gfx.q.mesh.setColorAt(p.gfx.i, K.setRGB(d, d * (0.86 + 0.14 * d), d * (0.8 + 0.2 * d)));
    p.gfx.q.mesh.instanceColor.needsUpdate = true;
  }

  update(dt) {
    for (const p of this.anim) {
      p.gfx.t = Math.min(1, p.gfx.t + dt / 0.18);
      this.#write(p);
      if (p.gfx.t >= 1) this.anim.delete(p);
    }
  }

  showPreview(t) {
    this.preview.visible = !!t && !t.taken;
    if (!this.preview.visible) return;
    const d = t.desc;
    this.preview.geometry = pieceGeometry(d.type, d.a || 0, d.rot || 0, d.type === WALL ? 511 : 15);
    this.preview.material = t.ok ? this.ok : this.bad;
    pieceOrigin(d, this.preview.position);
    this.preview.scale.setScalar(1.004);
  }

  /** Quadros da edição: azul = presente, vermelho = removido, claro = sob a mira. */
  showEdit(p, mask, hover) {
    const n = p ? (p.type === WALL ? 9 : 4) : 0;
    this.tiles.forEach((m, i) => {
      m.visible = i < n;
      if (i >= n) return;
      const on = mask & (1 << i);
      m.material.color.set(i === hover ? '#ffffff' : on ? '#3f8cff' : '#ff3b26');
      m.material.opacity = i === hover ? 0.62 : on ? 0.42 : 0.26;
      const c = tileCenter(p, i, V);
      m.position.copy(c);
      if (p.type === WALL) { const w = CELL / 3 - 0.08, h = LEVEL / 3 - 0.08; m.scale.set(p.a === 0 ? 0.24 : w, h, p.a === 0 ? w : 0.24); } else m.scale.set(CELL / 2 - 0.12, 0.24, CELL / 2 - 0.12);
    });
  }
}

export function tileCenter(p, i, out) {
  pieceOrigin(p, out);
  if (p.type === WALL) {
    const s = ((i % 3) - 1) * (CELL / 3);
    out.y += (Math.floor(i / 3) - 1) * (LEVEL / 3);
    if (p.a === 0) out.z += s; else out.x += s;
  } else {
    out.x += i & 1 ? 1 : -1; out.z += i & 2 ? 1 : -1;
    if (p.type === RAMP) out.y += LEVEL / 2 + [i & 1 ? 1 : -1, i & 2 ? 1 : -1, i & 1 ? -1 : 1, i & 2 ? -1 : 1][p.rot] * LEVEL / 4;
    else if (p.type === ROOF) out.y += 0.8;
  }
  return out;
}
