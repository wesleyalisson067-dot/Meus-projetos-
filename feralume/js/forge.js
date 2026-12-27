// Forja: esculpe corpos orgânicos (campo de distância -> malha), esqueleto e IK
import * as THREE from 'three';
export const rng = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
export const clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x;
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };
export const damp = (a, b, k, dt) => lerp(a, b, 1 - Math.exp(-k * dt));
const _c = new THREE.Color();
export const rgb = h => Array.isArray(h) ? h : (_c.set(h), [_c.r, _c.g, _c.b]);
export const mix3 = (a, b, t) => { a = rgb(a); b = rgb(b); return [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)]; };
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const flip = n => n.replace(/L(?=\d*$)/, 'R');

export class Sculpt {
  constructor(bones, o = {}) {
    this.bones = bones; this.bi = {}; bones.forEach((b, i) => this.bi[b[0]] = i);
    this.k = o.k || .05; this.cell = o.cell || .05; this.ks = o.ks || this.k * 1.6; this.kc = o.kc || this.k * .45;
    this.paint = o.paint; this.aoS = o.ao ?? .6; this.P = []; this.N = [];
    this.H = { p: [], n: [], c: [], m: [], i: [], si: [], sw: [] };
  }
  _b(n) { const i = this.bi[n]; if (i === undefined) throw Error('osso? ' + n); return i; }
  _add(p, o) { p.b = this._b(p.bone); p.c = rgb(p.col); p.m = [o.d ?? 1, o.ro ?? .72, o.e ?? 0]; (o.neg ? this.N : this.P).push(p); }
  ell(bone, c, r, col, o = {}) {
    if (typeof r === 'number') r = [r, r, r];
    const mk = (c, rot, bone) => {
      let q = null; if (rot) q = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(...rot)).elements;
      const [a, b2, d2] = r, [cx, cy, cz] = c, R = Math.max(a, b2, d2), mn = Math.min(a, b2, d2);
      const f = (x, y, z) => {
        x -= cx; y -= cy; z -= cz;
        if (q) { const X = q[0] * x + q[1] * y + q[2] * z, Y = q[4] * x + q[5] * y + q[6] * z, Z = q[8] * x + q[9] * y + q[10] * z; x = X; y = Y; z = Z; }
        const u = x / a, v = y / b2, w = z / d2, k0 = Math.sqrt(u * u + v * v + w * w), k1 = Math.sqrt((u / a) ** 2 + (v / b2) ** 2 + (w / d2) ** 2);
        return k1 < 1e-6 ? -mn : k0 * (k0 - 1) / k1;
      };
      const e = q ? [R, R, R] : [a, b2, d2];
      this._add({ bone, col, f, lo: [cx - e[0], cy - e[1], cz - e[2]], hi: [cx + e[0], cy + e[1], cz + e[2]] }, o);
    };
    mk(c, o.rot, bone);
    if (o.m) mk([-c[0], c[1], c[2]], o.rot && [o.rot[0], -o.rot[1], -o.rot[2]], flip(bone));
    return this;
  }
  cap(bone, a, b, r1, r2, col, o = {}) {
    const mk = (a, b, bone) => {
      const [ax, ay, az] = a, bx = b[0] - ax, by = b[1] - ay, bz = b[2] - az, L = bx * bx + by * by + bz * bz || 1e-9, R = Math.max(r1, r2);
      const f = (x, y, z) => { x -= ax; y -= ay; z -= az; let h = (x * bx + y * by + z * bz) / L; h = h < 0 ? 0 : h > 1 ? 1 : h; x -= bx * h; y -= by * h; z -= bz * h; return Math.sqrt(x * x + y * y + z * z) - r1 - (r2 - r1) * h; };
      this._add({ bone, col, f, lo: [0, 1, 2].map(i => Math.min(a[i], b[i]) - R), hi: [0, 1, 2].map(i => Math.max(a[i], b[i]) + R) }, o);
    };
    mk(a, b, bone);
    if (o.m) mk([-a[0], a[1], a[2]], [-b[0], b[1], b[2]], flip(bone));
    return this;
  }
  // ---- partes rígidas (chifres, garras, placas, olhos)
  geo(bone, g, mat, col, o = {}) {
    if (o.flat && g.index) g = g.toNonIndexed(); if (mat) { g = g.clone(); g.applyMatrix4(mat); } if (o.flat || !g.attributes.normal) g.computeVertexNormals();
    const put = (mx, bone) => {
      const H = this.H, base = H.p.length / 3, P = g.attributes.position, Nn = g.attributes.normal, bn = Array.isArray(bone) ? null : this._b(bone);
      for (let i = 0; i < P.count; i++) {
        const x = P.getX(i), y = P.getY(i), z = P.getZ(i); H.p.push(x * mx, y, z); H.n.push(Nn.getX(i) * mx, Nn.getY(i), Nn.getZ(i));
        const m = [o.d ?? .25, o.ro ?? .4, o.e ?? 0], c = [...(typeof col === 'function' ? rgb(col(i, x, y, z, m)) : rgb(col))]; H.c.push(...c); H.m.push(...m);
        if (o.w) { const w = o.w(i, x, y, z, mx < 0); const ids = [0, 0, 0, 0], ws = [0, 0, 0, 0]; w.slice(0, 4).forEach(([n, v], j) => { ids[j] = this._b(mx < 0 ? flip(n) : n); ws[j] = v; }); H.si.push(...ids); H.sw.push(...ws); }
        else { H.si.push(bn, 0, 0, 0); H.sw.push(1, 0, 0, 0); }
      }
      const I = g.index, n = I ? I.count : P.count; for (let i = 0; i < n; i += 3) { const a = I ? I.getX(i) : i, b = I ? I.getX(i + 1) : i + 1, c = I ? I.getX(i + 2) : i + 2; mx > 0 ? H.i.push(base + a, base + b, base + c) : H.i.push(base + a, base + c, base + b); }
    };
    put(1, bone); if (o.m) put(-1, flip(bone)); return this;
  }
  // tubo afilado por pontos (chifre, garra, dente, antena, mecha)
  horn(bone, pts, r0, r1, col, o = {}) {
    const cv = new THREE.CatmullRomCurve3(pts.map(p => V(...p))), n = o.n || Math.max(4, pts.length * 3), s = o.s || 7, pos = [], idx = [], ts = [];
    const fr = cv.computeFrenetFrames(n, false);
    for (let i = 0; i <= n; i++) {
      const t = i / n, p = cv.getPoint(t); let r = o.prof ? o.prof(t) * r0 : lerp(r0, r1, Math.pow(t, o.pw || 1)); if (o.ring) r *= 1 + o.ring * Math.sin(t * (o.rn || 40)); if (i === n && r1 < .3 * r0) r = 1e-4;
      for (let j = 0; j <= s; j++) { const a = j / s * 6.2832, x = Math.cos(a) * r * (o.fx || 1), y = Math.sin(a) * r * (o.fy || 1); pos.push(p.x + fr.normals[i].x * x + fr.binormals[i].x * y, p.y + fr.normals[i].y * x + fr.binormals[i].y * y, p.z + fr.normals[i].z * x + fr.binormals[i].z * y); ts.push(t); }
    }
    for (let i = 0; i < n; i++)for (let j = 0; j < s; j++) { const a = i * (s + 1) + j, b = a + s + 1; idx.push(a, a + 1, b, b, a + 1, b + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
    // costura
    const N = g.attributes.normal; for (let i = 0; i <= n; i++) { const a = i * (s + 1), b = a + s; const v = V(N.getX(a) + N.getX(b), N.getY(a) + N.getY(b), N.getZ(a) + N.getZ(b)).normalize(); N.setXYZ(a, v.x, v.y, v.z); N.setXYZ(b, v.x, v.y, v.z); }
    const c2 = o.tip !== undefined ? rgb(o.tip) : null, c1 = rgb(col);
    const e0 = o.e ?? 0, e1 = o.e1 ?? e0;
    const w = o.bw ? (i) => o.bw(ts[i]) : null;
    return this.geo(bone, g, null, (i, x, y, z, m) => { m[2] = lerp(e0, e1, ts[i]); return c2 ? mix3(c1, c2, ts[i]) : c1; }, { ...o, w });
  }
  // cristal / placa facetada
  shard(bone, p, dir, len, r, col, o = {}) {
    const g = new THREE.CylinderGeometry(r * .25, r, len, o.s || 5, 2); const P = g.attributes.position; const f = o.flatZ || 1;
    for (let i = 0; i < P.count; i++) { const y = P.getY(i) / len + .5; const k = y > .9 ? .05 : y > .4 ? (o.mid || 1.25) / 0.62 : 1; P.setX(i, P.getX(i) * k); P.setZ(i, P.getZ(i) * k * f); P.setY(i, (y > .4 && y < .6 ? .62 : y) * len); }
    const m = new THREE.Matrix4().compose(V(...p), new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), V(...dir).normalize()).multiply(new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), o.tw || 0)), V(1, 1, 1));
    const c1 = rgb(col), c2 = rgb(o.tip ?? col), D = V(...dir).normalize();
    return this.geo(bone, g, m, (i, x, y, z, mm) => { const t = clamp(((x - p[0]) * D.x + (y - p[1]) * D.y + (z - p[2]) * D.z) / len); mm[2] = lerp(o.e ?? 0, o.e1 ?? o.e ?? 0, t); return mix3(c1, c2, t); }, { flat: true, ...o });
  }
  // olho: esfera com pupila, íris luminosa e brilho
  eye(bone, p, r, look, col, o = {}) {
    const g = new THREE.SphereGeometry(r, 20, 18); g.rotateX(Math.PI / 2);
    const L = V(...look).normalize(), m = new THREE.Matrix4().lookAt(V(0, 0, 0), L.clone().negate(), V(0, 1, 0)); m.setPosition(...p);
    const iris = rgb(col), sl = o.slit ?? .35; const im = m.clone().invert(), q = V(0, 0, 0);
    return this.geo(bone, g, m, (i, x, y, z, mm) => {
      q.set(x, y, z).applyMatrix4(im).divideScalar(r); const a = Math.hypot(q.x / sl, q.y), b = Math.hypot(q.x, q.y); mm[0] = 0; mm[1] = .06;
      if (q.z < 0 || b > .82) { mm[2] = 0; return o.scl || [.03, .02, .02]; } if (a < .56) { mm[2] = 0; return [.004, .004, .006]; } mm[2] = o.e ?? .9; return mix3(iris, [1, 1, 1], b < .5 ? .25 : 0);
    }, { m: o.m, ro: .06 });
  }
  // membrana entre dedos: fingers=[{b:[ossos por ponto],p:[pontos]}]
  web(fingers, col, o = {}) {
    const n = fingers[0].p.length, sub = o.sub || 4, pos = [], ws = [], idx = [], uv = [];
    for (let f = 0; f < fingers.length - 1; f++) {
      const A = fingers[f], B = fingers[f + 1]; const base = pos.length / 3;
      for (let i = 0; i < n; i++)for (let j = 0; j <= sub; j++) {
        const t = j / sub, sag = Math.sin(t * Math.PI) * (o.sag ?? .12) * (i / (n - 1)); const c = [0, 1, 2].map(k => lerp(A.p[i][k], B.p[i][k], t)); const r = A.p[0]; const e = 1 - sag; pos.push(lerp(r[0], c[0], e), lerp(r[1], c[1], e) - Math.sin(t * Math.PI) * .03, lerp(r[2], c[2], e)); uv.push(i / (n - 1), t);
        ws.push(A.b[i] === B.b[i] ? [[A.b[i], 1]] : [[A.b[i], 1 - t], [B.b[i], t]]);
      }
      for (let i = 0; i < n - 1; i++)for (let j = 0; j < sub; j++) { const a = base + i * (sub + 1) + j, b = a + sub + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
    const c0 = rgb(col), c1 = rgb(o.tip ?? col); return this.geo(this.bones[0][0], g, null, (i, x, y, z, m) => { const u = uv[i * 2], v = uv[i * 2 + 1]; m[2] = lerp(o.e ?? 0, o.e1 ?? o.e ?? 0, u); const vein = .82 + .18 * Math.abs(Math.sin(v * Math.PI)); return mix3(c0, c1, u).map(q => q * vein); }, { d: .5, ro: .65, ...o, w: i => ws[i] });
  }
  // z da superfície em (x,y) visto de frente (ou de trás com s=-1)
  front(x, y, s = 1, from = .4) { let z = from * s; for (let i = 0; i < 90; i++) { let e = 0; for (const p of this.P) { const d = p.f(x, y, z); if (d < 5 * this.k) e += Math.exp(-d / this.k); } const d = e > 0 ? -this.k * Math.log(e) : 5 * this.k; if (d < .0004) break; z -= s * Math.max(d * .6, .0003); } return z; }
  // lâmina/pena plana: contorno em losango alongado com nervura
  leaf(bone, a, b, w, nrm, col, o = {}) { const A = V(...a), B = V(...b), D = B.clone().sub(A), N = V(...nrm).normalize(), S = D.clone().cross(N).normalize(), n = o.n || 8, pos = [], idx = [], ts = []; const pf = o.pf || (t => Math.sin(Math.pow(t, .7) * Math.PI) ); for (let i = 0; i <= n; i++) { const t = i / n, c = A.clone().addScaledVector(D, t).addScaledVector(N, Math.sin(t * Math.PI) * (o.arc || 0)), r = pf(t) * w; for (const [k, h] of [[-1, 0], [0, .16], [1, 0], [0, -.16]]) { const q = c.clone().addScaledVector(S, k * r).addScaledVector(N, h * r * (o.th ?? 1)); pos.push(q.x, q.y, q.z); ts.push(t); } } for (let i = 0; i < n; i++)for (let j = 0; j < 4; j++) { const u = i * 4 + j, v = i * 4 + (j + 1) % 4; idx.push(u, u + 4, v, v, u + 4, v + 4); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); const c1 = rgb(col), c2 = rgb(o.tip ?? col); return this.geo(bone, g, null, (i, x, y, z, m) => { m[2] = lerp(o.e ?? 0, o.e1 ?? o.e ?? 0, ts[i]); return mix3(c1, c2, ts[i]); }, { ...o, w: o.bw ? i => o.bw(ts[i]) : null }); }
  // estampa nítida: assa paint() numa textura frente/costas
  decal(w = 320, h = 320) { const b = this.box; if (!this.paint || !b) return null; const c = new Uint8Array(w * h * 8), m = new Uint8Array(w * h * 8); let any = 0; for (let s = 0; s < 2; s++)for (let y = 0; y < h; y++)for (let x = 0; x < w; x++) { const C = [1, 1, 1], M = [0, 0, 0], p = [lerp(b[0][0], b[1][0], (x + .5) / w), lerp(b[0][1], b[1][1], (y + .5) / h), s ? -.09 : .09]; this.paint(p, [p[0] > 0 ? .3 : -.3, 0, s ? -.9 : .9], C, M); const a = C.s || 0; if (!a) continue; any = 1; const i = ((y + s * h) * w + x) * 4; for (let k = 0; k < 3; k++)c[i + k] = Math.sqrt(clamp(C[k])) * a * 255; c[i + 3] = 255; m[i] = a * 255; m[i + 1] = M[2] * 255; } if (!any) return null; const T = d => { const t = new THREE.DataTexture(d, w, h * 2); t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true; return t; }; return { c: T(c), m: T(m), box: new THREE.Vector4(b[0][0], b[0][1], b[1][0] - b[0][0], b[1][1] - b[0][1]) }; }
  build() {
    const out = { p: [], n: [], c: [], m: [], i: [], si: [], sw: [] };
    if (this.P.length) this._mesh(out);
    const b = out.p.length / 3, H = this.H; for (const k of ['p', 'n', 'c', 'm', 'si', 'sw']) for (const v of H[k]) out[k].push(v); for (const v of H.i) out.i.push(v + b);
    const g = new THREE.BufferGeometry(), F = (n, a, s) => g.setAttribute(n, new THREE.Float32BufferAttribute(a, s));
    F('position', out.p, 3); F('normal', out.n, 3); F('color', out.c, 3); F('aM', out.m, 3); F('skinWeight', out.sw, 4); g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(out.si, 4)); g.setIndex(out.i); g.computeBoundingSphere(); g.computeBoundingBox();
    g.userData.bones = this.bones; return g;
  }
  _mesh(out) {
    const { P, N, k, cell: h } = this, mg = 4.5 * k, lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9];
    for (const p of P) for (let i = 0; i < 3; i++) { lo[i] = Math.min(lo[i], p.lo[i]); hi[i] = Math.max(hi[i], p.hi[i]); }
    for (let i = 0; i < 3; i++) { lo[i] -= 3 * h + k; hi[i] += 3 * h + k; }
    this.box = [lo, hi]; const nx = Math.ceil((hi[0] - lo[0]) / h) + 1, ny = Math.ceil((hi[1] - lo[1]) / h) + 1, nz = Math.ceil((hi[2] - lo[2]) / h) + 1, sx = 1, sy = nx, sz = nx * ny, D = new Float32Array(nx * ny * nz);
    const box = (p, m, fn) => { const a = [0, 1, 2].map(i => Math.max(0, Math.floor((p.lo[i] - m - lo[i]) / h))), b = [0, 1, 2].map(i => Math.min([nx, ny, nz][i] - 1, Math.ceil((p.hi[i] + m - lo[i]) / h))); for (let z = a[2]; z <= b[2]; z++)for (let y = a[1]; y <= b[1]; y++) { let q = a[0] + y * sy + z * sz; for (let x = a[0]; x <= b[0]; x++, q++)fn(q, p.f(lo[0] + x * h, lo[1] + y * h, lo[2] + z * h)); } };
    for (const p of P) box(p, mg, (q, d) => { if (d < mg) D[q] += Math.exp(-d / k); });
    for (let i = 0; i < D.length; i++) D[i] = D[i] > .011 ? -k * Math.log(D[i]) : mg;
    for (const p of N) box(p, k * 2, (q, d) => { const s = k * .35, a = D[q], b = -d, m = Math.max(s - Math.abs(a - b), 0) / s; D[q] = Math.max(a, b) + m * m * s * .25; });
    const S = (x, y, z) => { x = (x - lo[0]) / h; y = (y - lo[1]) / h; z = (z - lo[2]) / h; let i = Math.floor(x), j = Math.floor(y), l = Math.floor(z); i = clamp(i, 0, nx - 2); j = clamp(j, 0, ny - 2); l = clamp(l, 0, nz - 2); x = clamp(x - i); y = clamp(y - j); z = clamp(z - l); const q = i + j * sy + l * sz, a = D[q] + (D[q + 1] - D[q]) * x, b = D[q + sy] + (D[q + sy + 1] - D[q + sy]) * x, c = D[q + sz] + (D[q + sz + 1] - D[q + sz]) * x, d = D[q + sz + sy] + (D[q + sz + sy + 1] - D[q + sz + sy]) * x, e = a + (b - a) * y, f = c + (d - c) * y; return e + (f - e) * z; };
    const id = new Int32Array(D.length).fill(-1), vp = []; const cor = [0, 1, sy, sy + 1, sz, sz + 1, sz + sy, sz + sy + 1], ed = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
    for (let z = 0; z < nz - 1; z++)for (let y = 0; y < ny - 1; y++)for (let x = 0; x < nx - 1; x++) {
      const q = x + y * sy + z * sz; let m = 0; for (let c = 0; c < 8; c++)if (D[q + cor[c]] < 0) m |= 1 << c; if (!m || m === 255) continue;
      let X = 0, Y = 0, Z = 0, n = 0; for (const [a, b] of ed) { if ((m >> a & 1) === (m >> b & 1)) continue; const da = D[q + cor[a]], db = D[q + cor[b]], t = da / (da - db); X += lerp(a & 1, b & 1, t); Y += lerp(a >> 1 & 1, b >> 1 & 1, t); Z += lerp(a >> 2, b >> 2, t); n++; }
      id[q] = vp.length / 3; vp.push(lo[0] + (x + X / n) * h, lo[1] + (y + Y / n) * h, lo[2] + (z + Z / n) * h);
    }
    const I = out.i, quad = (a, b, c, d, s) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; s ? I.push(a, b, c, a, c, d) : I.push(a, c, b, a, d, c); };
    for (let z = 1; z < nz - 1; z++)for (let y = 1; y < ny - 1; y++)for (let x = 1; x < nx - 1; x++) {
      const q = x + y * sy + z * sz, s = D[q] < 0;
      if (s !== D[q + 1] < 0) quad(id[q - sy - sz], id[q - sz], id[q], id[q - sy], s); if (s !== D[q + sy] < 0) quad(id[q - sz - 1], id[q - 1], id[q], id[q - sz], s); if (s !== D[q + sz] < 0) quad(id[q - 1 - sy], id[q - sy], id[q], id[q - 1], s);
    }
    const nb = this.bones.length, W = new Float64Array(nb), e = h * .8, gr = [0, 0, 0], ds = new Float64Array(P.length);
    const grad = (x, y, z) => { const a = S(x + e, y, z) - S(x - e, y, z), b = S(x, y + e, z) - S(x, y - e, z), c = S(x, y, z + e) - S(x, y, z - e), l = Math.hypot(a, b, c) || 1; gr[0] = a / l; gr[1] = b / l; gr[2] = c / l; };
    for (let v = 0; v < vp.length; v += 3) {
      let x = vp[v], y = vp[v + 1], z = vp[v + 2]; for (let r = 0; r < 2; r++) { grad(x, y, z); const d = clamp(S(x, y, z), -h, h) * .8; x -= gr[0] * d; y -= gr[1] * d; z -= gr[2] * d; } grad(x, y, z);
      out.p.push(x, y, z); out.n.push(gr[0], gr[1], gr[2]);
      let mn = 1e9; for (let i = 0; i < P.length; i++) { const p = P[i]; const d = ds[i] = p.f(x, y, z); if (d < mn) mn = d; }
      let cw = 0, c = [0, 0, 0], m = [0, 0, 0]; W.fill(0); for (let i = 0; i < P.length; i++) { const d = ds[i] - mn, p = P[i]; if (d < this.kc * 8) { const w = Math.exp(-d / this.kc); cw += w; for (let j = 0; j < 3; j++) { c[j] += p.c[j] * w; m[j] += p.m[j] * w; } } if (d < this.ks * 7) W[p.b] += Math.exp(-d / this.ks); }
      for (let j = 0; j < 3; j++) { c[j] /= cw; m[j] /= cw; } c.v = 1; if (this.paint) this.paint([x, y, z], gr, c, m);
      let ao = 0; for (const s of [1, 2, 3.2]) { const q = s * k * .9; ao += clamp(S(x + gr[0] * q, y + gr[1] * q, z + gr[2] * q) / q); } ao = lerp(1, clamp(ao / 3 * 1.15), this.aoS); out.c.push(c[0] * ao, c[1] * ao, c[2] * ao); out.m.push(...m);
      const t = []; for (let i = 0; i < nb; i++)if (W[i] > 0) t.push([i, W[i]]); t.sort((a, b) => b[1] - a[1]); t.length = Math.min(4, t.length); let s = 0; for (const q of t) s += q[1]; for (let j = 0; j < 4; j++) { out.si.push(t[j] ? t[j][0] : 0); out.sw.push(t[j] ? t[j][1] / s : 0); }
    }
  }
}

// ---- texturas de detalhe (altura) geradas uma vez
const TX = {}, SZ = 256;
export const vnoise = (seed) => { const r = rng(seed), g = Array.from({ length: 4096 }, r); return (x, y, per) => { const i = Math.floor(x), j = Math.floor(y), f = x - i, s = y - j, u = f * f * (3 - 2 * f), v = s * s * (3 - 2 * s), G = (a, b) => g[((((a % per) + per) % per) * 57 + (((b % per) + per) % per) * 131) & 4095]; return lerp(lerp(G(i, j), G(i + 1, j), u), lerp(G(i, j + 1), G(i + 1, j + 1), u), v); }; };
export function detail(type) {
  if (TX[type]) return TX[type]; const n = vnoise(7), d = new Uint8Array(SZ * SZ * 4), r = rng(3);
  const fb = (x, y, f, o) => { let s = 0, a = .5, t = 0; for (let i = 0; i < o; i++) { s += a * n(x * f, y * f, f); t += a; a *= .5; f *= 2; } return s / t; };
  const vor = (per, jit, asp = 1) => { const pts = Array.from({ length: per * per }, () => [r() * jit + (1 - jit) / 2, r() * jit + (1 - jit) / 2]); return (x, y) => { x *= per; y *= per; const i = Math.floor(x), j = Math.floor(y); let a = 9, b = 9; for (let u = -1; u < 2; u++)for (let v = -1; v < 2; v++) { const q = pts[((i + u + per) % per) * per + (j + v + per) % per], e = Math.hypot((i + u + q[0] - x) * asp, j + v + q[1] - y); if (e < a) { b = a; a = e; } else if (e < b) b = e; } return [a, b]; }; };
  const vo = vor(type === 'scale' ? 12 : 7, type === 'scale' ? .55 : .95), v2 = vor(26, .8);
  for (let y = 0; y < SZ; y++)for (let x = 0; x < SZ; x++) {
    const u = x / SZ, v = y / SZ; let h;
    if (type === 'scale') { const [a, b] = vo(u, v); h = smooth(0, .25, b - a) * .75 + (1 - a) * .2 + fb(u, v, 16, 3) * .1; }
    else if (type === 'fur') { const w = fb(u, v, 4, 2) * .12; h = (n((u + w) * 64, v * 6, 64) * .5 + n((u + w) * 128, v * 10, 128) * .35 + n((u + w) * 24, v * 3, 24) * .3); }
    else if (type === 'rock') { const [a, b] = vo(u + fb(u, v, 6, 3) * .06, v); h = smooth(0, .12, b - a) * .45 + fb(u, v, 8, 5) * .6; }
    else if (type === 'skin') { const [a] = v2(u, v); h = .55 + a * .22 + fb(u, v, 32, 3) * .2; }
    else { const q = Math.sin(u * 6.2832 * 40), s = Math.sin(v * 6.2832 * 40); h = .45 + .2 * ((x >> 3) + (y >> 3) & 1 ? Math.abs(q) : Math.abs(s)) + fb(u, v, 8, 4) * .35; }
    const i = (y * SZ + x) * 4; d[i] = clamp(h) * 255; d[i + 1] = fb(u, v, 5, 4) * 255; d[i + 2] = fb(v, u, 20, 3) * 255; d[i + 3] = 255;
  }
  const t = new THREE.DataTexture(d, SZ, SZ); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return TX[type] = t;
}
export const G = { uTime: { value: 0 }, uRim: { value: new THREE.Color(.5, .65, .9) } };
export function skinMat(type, o = {}) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, side: o.double ? THREE.DoubleSide : THREE.FrontSide, metalness: o.metal || 0 });
  const U = m.userData.U = { uDet: { value: detail(type) }, uScale: { value: o.scale || 1 }, uBump: { value: o.bump ?? .02 }, uHit: { value: 0 }, uHitC: { value: new THREE.Color(1, 1, 1) }, uGlow: { value: o.glow ?? 1 }, uDis: { value: 0 }, uRimK: { value: o.rim ?? .35 }, uSss: { value: o.sss || 0 }, uTime: G.uTime, uRim: G.uRim, uDk: { value: 0 }, uDc: { value: null }, uDm: { value: null }, uDb: { value: new THREE.Vector4() } };
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, U);
    s.vertexShader = 'attribute vec3 aM;varying vec3 vBP,vBN,vM;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvBP=position;vBN=normal;vM=aM;');
    s.fragmentShader = `varying vec3 vBP,vBN,vM;uniform sampler2D uDet;uniform float uScale,uBump,uHit,uGlow,uDis,uRimK,uSss,uTime,uDk;uniform sampler2D uDc,uDm;uniform vec4 uDb;uniform vec3 uHitC,uRim;
vec3 tri(){vec3 w=pow(abs(normalize(vBN)),vec3(4.));w/=w.x+w.y+w.z;vec3 p=vBP*uScale;return texture2D(uDet,p.zy).rgb*w.x+texture2D(uDet,p.xz).rgb*w.y+texture2D(uDet,p.xy).rgb*w.z;}
vec3 gDet;float gDe;\n` + s.fragmentShader
        .replace('#include <color_fragment>', `#include <color_fragment>
gDet=tri();if(uDis>0.&&gDet.g+gDet.b*.3<uDis*1.4)discard;
gDe=0.;if(uDk>.5){vec2 q=(vBP.xy-uDb.xy)/uDb.zw;q.y=clamp(q.y,.002,.998)*.5+(vBN.z<0.?.5:0.);vec2 k=texture2D(uDm,q).rg*step(.05,vM.x);vec3 dc=texture2D(uDc,q).rgb;float ao=clamp(dot(vColor.rgb,vec3(.333))*3.,.55,1.);diffuseColor.rgb=mix(diffuseColor.rgb,dc*dc/max(k.r*k.r,.02)*ao,k.r);gDe=k.g;}
diffuseColor.rgb*=mix(1.,.52+.75*gDet.r,vM.x*.85)*(.82+.36*gDet.g);`)
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=clamp(vM.y+(.5-gDet.r)*.35*vM.x,.05,1.);')
        .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
{vec3 sx=dFdx(vViewPosition),sy=dFdy(vViewPosition);vec3 N=normal;vec3 r1=cross(sy,N),r2=cross(N,sx);float dt=dot(sx,r1);float h=gDet.r*uBump*vM.x;vec2 dh=vec2(dFdx(h),dFdy(h));vec3 g=sign(dt)*(dh.x*r1+dh.y*r2);normal=normalize(abs(dt)*N+clamp(g,-abs(dt)*1.2,abs(dt)*1.2));}`)
        .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
float rim=pow(1.-clamp(dot(normalize(vViewPosition),normal),0.,1.),3.);
totalEmissiveRadiance+=vColor.rgb*vM.z*uGlow*(2.6+.7*sin(uTime*2.6+vBP.z*3.+vBP.y*2.));
totalEmissiveRadiance+=diffuseColor.rgb*gDe*3.2*uGlow;
totalEmissiveRadiance+=uRim*rim*uRimK*(diffuseColor.rgb+.12);
totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.,.35,.22)*uSss*(.35+rim);
totalEmissiveRadiance+=uHitC*uHit*(.35+rim*1.5);
if(uDis>0.)totalEmissiveRadiance+=uHitC*4.*smoothstep(.12,0.,gDet.g+gDet.b*.3-uDis*1.4);`);
  };
  m.customProgramCacheKey = () => 'forja'; return m;
}

// ---- esqueleto com poses em espaço do modelo + IK de dois ossos
const q1 = new THREE.Quaternion(), q2 = new THREE.Quaternion(), e1 = new THREE.Euler(), v1 = V(), v2 = V(), v3 = V(), v4 = V();
export class Rig {
  constructor(bones) {
    this.B = {}; this.list = bones.map(([n, p, x, y, z]) => { const b = new THREE.Bone(); b.name = n; const o = { b, par: p, bind: V(x, y, z), q: new THREE.Quaternion(), p: V(x, y, z), off: V() }; this.B[n] = o; if (p) { const P = this.B[p]; o.off.copy(o.bind).sub(P.bind); P.b.add(b); } else o.off.copy(o.bind); b.position.copy(o.off); return o; });
    this.root = this.list[0].b; this.root.updateMatrixWorld(true); this.skel = new THREE.Skeleton(this.list.map(o => o.b));
  }
  _up(o) { const P = o.par && this.B[o.par]; if (P) { o.p.copy(o.b.position).applyQuaternion(P.q).add(P.p); o.q.copy(P.q).multiply(o.b.quaternion); } else { o.p.copy(o.b.position); o.q.copy(o.b.quaternion); } }
  rot(n, x = 0, y = 0, z = 0, dx = 0, dy = 0, dz = 0) { const o = this.B[n]; if (!o) return; o.b.quaternion.setFromEuler(e1.set(x, y, z, 'YXZ')); o.b.position.set(o.off.x + dx, o.off.y + dy, o.off.z + dz); this._up(o); return o; }
  qm(n, q) { const o = this.B[n], P = o.par && this.B[o.par]; o.b.quaternion.copy(P ? q1.copy(P.q).invert().multiply(q) : q); this._up(o); }
  ik(a, b, c, t, pole, endQ) {
    const A = this.B[a], B = this.B[b], C = this.B[c]; this._up(A); const l1 = B.off.length(), l2 = C.off.length(), H = v1.copy(A.p), d = v2.copy(t).sub(H); let L = clamp(d.length(), Math.abs(l1 - l2) + .001, (l1 + l2) * .999); d.normalize();
    const x = (l1 * l1 - l2 * l2 + L * L) / (2 * L), y = Math.sqrt(Math.max(0, l1 * l1 - x * x)); v3.copy(pole).addScaledVector(d, -pole.dot(d)).normalize();
    const up = v4.copy(d).multiplyScalar(x).addScaledVector(v3, y), kx = H.x + up.x, ky = H.y + up.y, kz = H.z + up.z; v3.copy(B.off).normalize(); up.normalize(); q2.setFromUnitVectors(v3, up); this.qm(a, q2);
    const e = v4.set(H.x + d.x * L - kx, H.y + d.y * L - ky, H.z + d.z * L - kz).normalize(); v3.copy(C.off).normalize(); q2.setFromUnitVectors(v3, e); this.qm(b, q2); if (endQ) this.qm(c, endQ); else { C.b.quaternion.identity(); this._up(C); }
  }
}
export function skinned(geo, mat, rig, o = {}) { const m = new THREE.SkinnedMesh(geo, mat); m.bind(rig.skel, new THREE.Matrix4()); const s = geo.boundingSphere; m.boundingSphere = new THREE.Sphere(s.center.clone(), s.radius * 1.5); m.castShadow = o.shadow !== false; m.receiveShadow = true; return m; }
