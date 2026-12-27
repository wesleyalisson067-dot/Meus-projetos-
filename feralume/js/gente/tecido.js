// Tecido: capas, saias, estolas e faixas com Verlet leve, colisão em cápsulas do corpo, vento e LOD.
// nivel 0 = simulado e desenhado com malha fina; 1 = simulado grosso; 2 = só acompanha os ossos, poucas vezes por segundo.
import * as THREE from 'three';
import { dados } from './corpo.js';
import { posicoes } from './roupas.js';
const G = 9.8, H = 1 / 60, _v = new THREE.Vector3();
const PAR = [['thigh_l', 'calf_l'], ['calf_l', 'foot_l'], ['thigh_r', 'calf_r'], ['calf_r', 'foot_r'], ['pelvis', 'spine_03'], ['spine_03', 'neck_01'], ['upperarm_l', 'lowerarm_l'], ['upperarm_r', 'lowerarm_r']];
// raio de cada cápsula medido no próprio corpo
function capsulas(corpo) {
  if (corpo._caps && corpo._capsP === corpo.pos) return corpo._caps; const D = dados(), P = corpo.pos, C = PAR.map(([a, b]) => ({ a: D.io[a], b: D.io[b], d: [] })), por = new Map();
  C.forEach(c => { const l = por.get(c.a) || []; l.push(c); por.set(c.a, l); }); por.set(D.io.spine_01, [C[4]]); por.set(D.io.spine_02, [C[4]]); por.set(D.io.upperarm_twist_l, [C[6]]); por.set(D.io.upperarm_twist_r, [C[7]]);
  for (let i = 0; i < 13380; i += 3) { let k = 0; for (let j = 1; j < 4; j++) if (D.sw[i * 4 + j] > D.sw[i * 4 + k]) k = j; for (const c of por.get(D.si[i * 4 + k]) || []) { const A = corpo.juntas[c.a], B = corpo.juntas[c.b], ux = B.x - A.x, uy = B.y - A.y, uz = B.z - A.z, l = ux * ux + uy * uy + uz * uz, x = P[i * 3] - A.x, y = P[i * 3 + 1] - A.y, z = P[i * 3 + 2] - A.z, t = (x * ux + y * uy + z * uz) / l; if (t < 0 || t > 1) continue; c.d.push([t, Math.hypot(x - ux * t, y - uy * t, z - uz * t)]); } }
  for (const c of C) { const q = f => { const s = c.d.filter(f).map(x => x[1]).sort((a, b) => a - b); return s[s.length * .7 | 0] || .06; }; c.r0 = q(x => x[0] < .4); c.r1 = q(x => x[0] > .6); c.p = new Float32Array(8); delete c.d; } corpo._caps = C; corpo._capsP = corpo.pos; return C;
}
export class Tecido {
  constructor(pessoa, panos, { material, paleta, q } = {}) {
    Object.assign(this, { pessoa, nivel: pessoa.nivelRoupa || 0, acc: 0, quadro: Math.random() * 8 | 0, novo: true, vento: new THREE.Vector3(), org: new THREE.Vector3() }); const D = dados(), corpo = pessoa.corpo; this.yq = corpo.juntas[D.io.pelvis].y * .92; this.is3 = D.io.spine_03; this.C = capsulas(corpo).map(c => ({ ...c, p: new Float32Array(8) }));
    let n = 0; this.L = panos.map(p => { const o = { ...p, i0: n, N: p.m * p.n }; n += o.N; return o; }); this.n = n;
    this.R = new Float32Array(n * 3); this.X = new Float32Array(n * 3); this.V = new Float32Array(n * 3); this.T = new Float32Array(n * 3); this.pin = new Float32Array(n); this.SI = new Uint8Array(n * 4); this.SW = new Float32Array(n * 4); this.fol = new Float32Array(n); this.capa = new Uint8Array(n); const lig = [], len = [], rig = [];
    for (const p of this.L) {
      const Q = p.peca.Q ||= posicoes(corpo, p.peca.pc), a = p.i0, id = (i, j) => a + i * p.n + j;
      for (let k = 0; k < p.N; k++) { const s = p.ini + k, d = a + k; for (let c = 0; c < 3; c++) this.R[d * 3 + c] = Q[s * 3 + c]; for (let c = 0; c < 4; c++) { this.SI[d * 4 + c] = p.peca.pc.si[s * 4 + c]; this.SW[d * 4 + c] = p.peca.pc.sw[s * 4 + c] / 255; } this.pin[d] = p.pino[k] ?? 0; this.fol[d] = p.tipo === 'capa' ? .045 : .022; this.capa[d] = p.tipo === 'capa' ? 1 : 0; }
      if (p.tipo === 'capa') { const o = D.io[p.osso]; for (let k = 0; k < p.N; k++) if (k >= p.n * 2) { const d = a + k; this.SI.fill(0, d * 4, d * 4 + 4); this.SW.fill(0, d * 4, d * 4 + 4); this.SI[d * 4] = o; this.SW[d * 4] = 1; } }
      const li = (x, y, r) => { lig.push(x, y); len.push(Math.hypot(this.R[x * 3] - this.R[y * 3], this.R[x * 3 + 1] - this.R[y * 3 + 1], this.R[x * 3 + 2] - this.R[y * 3 + 2])); rig.push(r); };
      for (let i = 0; i < p.m; i++) for (let j = 0; j < p.n; j++) { if (i) li(id(i - 1, j), id(i, j), 1); if (j) li(id(i, j - 1), id(i, j), .85); if (i && j) { li(id(i - 1, j - 1), id(i, j), .3); li(id(i - 1, j), id(i, j - 1), .3); } if (i > 1) li(id(i - 2, j), id(i, j), .16); if (j > 1) li(id(i, j - 2), id(i, j), .14); }
      p.fino = this.#fina(p, paleta);
    }
    this.lig = Uint16Array.from(lig); this.len = Float32Array.from(len); this.rig = Float32Array.from(rig); this.M = this.#malha(material);
    this.malha = new THREE.Mesh(this.M[0], material); const m = this.malha; m.name = 'tecido'; m.castShadow = m.receiveShadow = true; m.frustumCulled = false; m.matrixAutoUpdate = false; m.updateMatrixWorld = function () { }; m.updateWorldMatrix = function () { };
  }
  // vértices finos: 16 pesos de Catmull-Rom sobre a grade grossa (barra rasgada = coluna mais curta)
  #fina(p, paleta) {
    const cr = t => [(-t + 2 * t * t - t * t * t) / 2, (2 - 5 * t * t + 3 * t * t * t) / 2, (t + 4 * t * t - 3 * t * t * t) / 2, (t * t * t - t * t) / 2], sem = p.i0 * 7 + 3, rnd = k => { const x = Math.sin(k * 127.1 + sem * 31.7) * 43758.5; return x - Math.floor(x); }, pal = paleta(p.peca.cores), can = p.can, res = [];
    for (const f of [2, 1]) {
      const M = (p.m - 1) * f + 1, N = (p.n - 1) * f + 1, id = [], w = [], src = [], uv = [], cam = [], cn = [], ed = [], tri = []; const [u0, v0, u1, v1] = p.uv;
      for (let i = 0; i < M; i++) for (let j = 0; j < N; j++) { let s = i / f; const r = (p.rasga || 0) * (.25 + 1.6 * rnd(j) ** 2) * (f > 1 ? 1 : .5); s *= 1 - r * (i / (M - 1)) ** 5; const a = Math.min(s | 0, p.m - 2), b = Math.min(j / f | 0, p.n - 2), A = cr(s - a), B = cr(j / f - b); for (let k = 0; k < 4; k++) for (let l = 0; l < 4; l++) { id.push(p.i0 + Math.min(Math.max(a + k - 1, 0), p.m - 1) * p.n + Math.min(Math.max(b + l - 1, 0), p.n - 1)); w.push(A[k] * B[l]); } src.push(i * N + j); uv.push(u0 + (u1 - u0) * j / (N - 1), v0 + (v1 - v0) * s / (p.m - 1)); cam.push(p.cam); cn.push(can); ed.push(i === M - 1 || j === 0 || j === N - 1 ? .8 : .1); }
      const bk = p.borda, bi = i => bk && (i >= M - 1 - (f > 1 ? 1 : 0)), seg = [], add = (i, j, vv, uu) => { src.push(i * N + j); uv.push(uu, (bk[1] + .03 + vv * .94) / 8); cam.push(13); cn.push(4); ed.push(.4); return src.length - 1; };
      for (let i = 0; i < M - 1; i++) for (let j = 0; j < N - 1; j++) { const q = i * N + j; if (bk && !p.rasga && f > 1) { const U = uv[(M - 1) * N * 2 + j * 2], U2 = uv[(M - 1) * N * 2 + j * 2 + 2], V0 = uv[q * 2 + 1], V1 = uv[(q + N) * 2 + 1]; if (i === M - 2) { const a = add(i, j, 0, U), b = add(i, j + 1, 0, U2), c = add(i + 1, j, 1, U), d = add(i + 1, j + 1, 1, U2); tri.push(a, c, b, b, c, d); continue; } if (p.tipo !== 'capa' && (j === 0 || j === N - 2)) { const z = j === 0, a = add(i, j, z ? 1 : 0, V0), b = add(i, j + 1, z ? 0 : 1, V0), c = add(i + 1, j, z ? 1 : 0, V1), d = add(i + 1, j + 1, z ? 0 : 1, V1); tri.push(a, c, b, b, c, d); continue; } } tri.push(q, q + N, q + 1, q + 1, q + N, q + N + 1); }
      res.push({ M, N, id: Uint16Array.from(id), w: Float32Array.from(w), src, uv, cam, cn, ed, tri, pal });
    } return res;
  }
  #malha() {
    return [0, 1].map(f => {
      let nv = 0, nf = 0, nt = 0; for (const p of this.L) { const q = p.fino[f]; q.v0 = nv; q.f0 = nf; nv += q.src.length; nf += q.M * q.N; nt += q.tri.length; } const g = new THREE.BufferGeometry(), at = (n, a, k, z) => { const b = new THREE.BufferAttribute(a, k, z); g.setAttribute(n, b); return b; };
      const uv = new Float32Array(nv * 2), c1 = new Uint8Array(nv * 4), c2 = new Uint8Array(nv * 4), de = new Uint8Array(nv * 4), ix = new Uint16Array(nt), src = new Uint16Array(nv); let o = 0; const e = x => Math.round(Math.max(x, 0) ** (1 / 2.2) * 255);
      for (const p of this.L) { const q = p.fino[f]; q.src.forEach((s, k) => { const v = q.v0 + k, i = s / q.N | 0, [a, b] = q.pal(q.cam[k], q.cn[k]); src[v] = q.f0 + s; uv[v * 2] = q.uv[k * 2]; uv[v * 2 + 1] = q.uv[k * 2 + 1]; c1.set([...a.map(e), q.cam[k]], v * 4); c2.set([...b.map(e), 175 + 70 * Math.min(1, i / q.M * 3)], v * 4); const bx = p.R0 ?? 0; de.set([q.ed[k] * 255, 200, 255 * Math.min(1, (p.peca.suj ?? .3) * (.3 + (i / q.M) ** 3 * 1.3)), 100], v * 4); }); for (const t of q.tri) ix[o++] = q.v0 + t; }
      g.pos = at('position', new Float32Array(nv * 3), 3); g.nor = at('normal', new Float32Array(nv * 3), 3); g.pos.usage = g.nor.usage = THREE.DynamicDrawUsage; at('uv', uv, 2); at('cor', c1, 4, true); at('cor2', c2, 4, true); at('det', de, 4, true); g.setIndex(new THREE.BufferAttribute(ix, 1)); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 1, 0), 3); g.src = src; g.F = new Float32Array(nf * 3); g.FN = new Float32Array(nf * 3); return g;
    });
  }
  #alvos() { // posições presas aos ossos (mundo)
    const { n, R, T, SI, SW } = this, os = this.pessoa.esq.lista, J = this.pessoa.corpo.juntas; for (let i = 0; i < n; i++) { let x = 0, y = 0, z = 0; for (let k = 0; k < 4; k++) { const w = SW[i * 4 + k]; if (!w) continue; const b = SI[i * 4 + k], e = os[b].matrixWorld.elements, j = J[b], a = R[i * 3] - j.x, c = R[i * 3 + 1] - j.y, d = R[i * 3 + 2] - j.z; x += w * (e[0] * a + e[4] * c + e[8] * d + e[12]); y += w * (e[1] * a + e[5] * c + e[9] * d + e[13]); z += w * (e[2] * a + e[6] * c + e[10] * d + e[14]); } T[i * 3] = x; T[i * 3 + 1] = y; T[i * 3 + 2] = z; }
    this.fr = os[this.is3].matrixWorld.elements; const s = os[0].matrixWorld.getMaxScaleOnAxis(); for (const c of this.C) { const a = os[c.a].matrixWorld.elements, b = os[c.b].matrixWorld.elements, p = c.p; p[0] = a[12]; p[1] = a[13]; p[2] = a[14]; p[3] = b[12] - a[12]; p[4] = b[13] - a[13]; p[5] = b[14] - a[14]; p[6] = 1 / (p[3] * p[3] + p[4] * p[4] + p[5] * p[5] || 1); p[7] = s; }
  }
  reiniciar() { this.novo = true; }
  atualizar(dt, vento, chao) {
    if (typeof chao !== "number") chao = undefined; // pessoa.js manda a física inteira: o pé do dono serve de chão
    const nv = this.nivel; this.quadro++; if (nv >= 2) { if (this.quadro % 8 && !this.novo) return; } if (!this.malha.visible) return;
    this.pessoa.esq.raiz.updateWorldMatrix(true, true); this.#alvos(); const { n, X, V, T, pin } = this, r = os0(this); if (Math.hypot(T[0] - X[0], T[1] - X[1], T[2] - X[2]) > 1.2) this.novo = true;
    if (this.novo || nv >= 2) { X.set(T); V.fill(0); if (this.novo && nv < 2) { this.novo = false; for (let k = 0; k < 20; k++) this.#passo(vento, chao ?? r); } this.novo = false; }
    else { this.acc = Math.min(this.acc + dt, .05); while (this.acc >= H) { this.acc -= H; this.#passo(vento, chao ?? r); } }
    this.#desenha(nv ? 1 : 0);
  }
  #passo(vento, chao) {
    const { n, X, V, T, pin, lig, len, rig, C, fol, capa } = this, t = this.tt = (this.tt || 0) + H, wx = vento?.x || 0, wy = vento?.y || 0, wz = vento?.z || 0, am = Math.exp(-1.6 * H);
    for (let i = 0; i < n; i++) { const a = i * 3; if (pin[i] >= 1) { V[a] = (T[a] - X[a]) / H; V[a + 1] = (T[a + 1] - X[a + 1]) / H; V[a + 2] = (T[a + 2] - X[a + 2]) / H; X[a] = T[a]; X[a + 1] = T[a + 1]; X[a + 2] = T[a + 2]; continue; } const s = .55 + .45 * Math.sin(t * 2.3 + X[a] * 2.1 + X[a + 2] * 1.7) + .3 * Math.sin(t * 5.7 + i * .37), k = (capa[i] ? 1.5 : .8) * s; V[a] = V[a] * am + (wx * k - V[a] * .25) * H; V[a + 1] = V[a + 1] * am + (wy * k - G) * H; V[a + 2] = V[a + 2] * am + (wz * k - V[a + 2] * .25) * H; }
    const Y = this.Y ||= new Float32Array(n * 3); Y.set(X); for (let i = 0; i < n; i++) if (pin[i] < 1) { const a = i * 3; let vx = V[a], vy = V[a + 1], vz = V[a + 2]; const l = Math.hypot(vx, vy, vz); if (l > 9) { const s = 9 / l; vx *= s; vy *= s; vz *= s; } X[a] += vx * H; X[a + 1] += vy * H; X[a + 2] += vz * H; const k = pin[i] * .5 + (capa[i] ? .004 : .05); X[a] += (T[a] - X[a]) * k; X[a + 1] += (T[a + 1] - X[a + 1]) * k; X[a + 2] += (T[a + 2] - X[a + 2]) * k; }
    const nl = len.length, es = C[0].p[7]; for (let it = 0; it < 5; it++) {
      for (let k = 0; k < nl; k++) { const a = lig[k * 2] * 3, b = lig[k * 2 + 1] * 3, x = X[b] - X[a], y = X[b + 1] - X[a + 1], z = X[b + 2] - X[a + 2], l = Math.sqrt(x * x + y * y + z * z) || 1e-6, L = len[k] * es, pa = 1 - Math.min(pin[a / 3], 1), pb = 1 - Math.min(pin[b / 3], 1), s = pa + pb; if (!s) continue; const f = (l - L) / l * (l > L ? rig[k] : rig[k] * .45) / s, fa = f * pa, fb = f * pb; X[a] += x * fa; X[a + 1] += y * fa; X[a + 2] += z * fa; X[b] -= x * fb; X[b + 1] -= y * fb; X[b + 2] -= z * fb; }
      if (it === 1 || it === 4) for (let i = 0; i < n; i++) { if (pin[i] >= 1) continue; const a = i * 3; for (let c = 0; c < C.length; c++) { if (c > 5 && !capa[i]) break; const p = C[c].p, x = X[a] - p[0], y = X[a + 1] - p[1], z = X[a + 2] - p[2]; let u = (x * p[3] + y * p[4] + z * p[5]) * p[6]; u = u < 0 ? 0 : u > 1 ? 1 : u; const dx = x - p[3] * u, dy = y - p[4] * u, dz = z - p[5] * u, R = (C[c].r0 + (C[c].r1 - C[c].r0) * u + fol[i]) * es, d = dx * dx + dy * dy + dz * dz; if (d < R * R && d > 1e-9) { const q = Math.sqrt(d), e = (R - q) / q; X[a] += dx * e; X[a + 1] += dy * e; X[a + 2] += dz * e; const vx = Y[a] - X[a], vz = Y[a + 2] - X[a + 2]; X[a] += vx * .12; X[a + 2] += vz * .12; } } if (capa[i] && this.R[a + 1] > this.yq) { const e = this.fr, d = (X[a] - T[a]) * e[8] + (X[a + 1] - T[a + 1]) * e[9] + (X[a + 2] - T[a + 2]) * e[10]; if (d > 0) { X[a] -= d * e[8]; X[a + 1] -= d * e[9]; X[a + 2] -= d * e[10]; } } if (X[a + 1] < chao + .012) X[a + 1] = chao + .012; }
    }
    for (let i = 0; i < n * 3; i++) if (pin[i / 3 | 0] < 1) V[i] = (X[i] - Y[i]) / H;
  }
  #desenha(f) {
    const g = this.M[f], { F, FN, src } = g, X = this.X, m = this.malha; if (m.geometry !== g) m.geometry = g; const e = this.pessoa.esq.raiz.matrixWorld.elements, ox = e[12], oy = e[13], oz = e[14];
    for (const p of this.L) {
      const q = p.fino[f], { id, w, M, N, f0 } = q; for (let v = 0, k = 0; v < M * N; v++) { let x = 0, y = 0, z = 0; for (let c = 0; c < 16; c++, k++) { const h = w[k]; if (!h) continue; const i = id[k] * 3; x += X[i] * h; y += X[i + 1] * h; z += X[i + 2] * h; } const d = (f0 + v) * 3; F[d] = x - ox; F[d + 1] = y - oy; F[d + 2] = z - oz; }
      for (let i = 0; i < M; i++) for (let j = 0; j < N; j++) { const c = f0 + i * N + j, l = (j ? c - 1 : c) * 3, r = (j < N - 1 ? c + 1 : c) * 3, u = (i ? c - N : c) * 3, b = (i < M - 1 ? c + N : c) * 3, ax = F[r] - F[l], ay = F[r + 1] - F[l + 1], az = F[r + 2] - F[l + 2], bx = F[b] - F[u], by = F[b + 1] - F[u + 1], bz = F[b + 2] - F[u + 2], x = by * az - bz * ay, y = bz * ax - bx * az, z = bx * ay - by * ax, s = 1 / (Math.sqrt(x * x + y * y + z * z) || 1); FN[c * 3] = x * s; FN[c * 3 + 1] = y * s; FN[c * 3 + 2] = z * s; }
    }
    const P = g.pos.array, Q = g.nor.array; for (let v = 0; v < src.length; v++) { const s = src[v] * 3, d = v * 3; P[d] = F[s]; P[d + 1] = F[s + 1]; P[d + 2] = F[s + 2]; Q[d] = FN[s]; Q[d + 1] = FN[s + 1]; Q[d + 2] = FN[s + 2]; } g.pos.needsUpdate = g.nor.needsUpdate = true; m.matrixWorld.makeTranslation(ox, oy, oz); m.matrix.copy(m.matrixWorld);
  }
  dispose() { this.malha.removeFromParent(); this.M.forEach(g => g.dispose()); }
}
const os0 = t => t.pessoa.g.matrixWorld.elements[13];
