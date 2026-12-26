// Corpo humano paramétrico (MakeHuman CC0): formas, ossos, roupas que vestem qualquer corpo.
// Ossos têm rotação IDENTIDADE no repouso; as posições de repouso mudam com a forma do corpo.
import * as THREE from 'three';
const BASE = new URL('../../assets/', import.meta.url).href;
const TA = { float32: Float32Array, uint16: Uint16Array, int16: Int16Array, uint8: Uint8Array };
export async function gz(url) {
  const r = await fetch(url); if (!r.ok) throw Error(url + ' ' + r.status);
  const b = await r.arrayBuffer(), u = new Uint8Array(b, 0, 2);
  if (u[0] !== 0x1f || u[1] !== 0x8b) return b; // servidor já descompactou
  return new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
}
let D = null, pr = null;
export const dados = () => D;
export function carregarCorpo() {
  return pr ||= (async () => {
    const [j, b] = await Promise.all([fetch(BASE + 'corpo/corpo.json').then(r => r.json()), gz(BASE + 'corpo/corpo.bin.gz')]);
    const g = n => { const [o, c, t] = j.blocos[n]; return new TA[t](b, o, c); };
    D = { ...j, g, pos: g('pos'), si: g('si'), sw: g('sw'), rv: g('rv'), uv: g('uv'), tri: g('tri'), io: Object.fromEntries(j.ossos.map((o, i) => [o[0], i])), cache: {} };
    try { const l = await fetch(BASE + 'corpo/lod.bin.gz'); if (l.ok) D.temLod = true; } catch { }
    return D;
  })();
}
export const FORMAS = () => D.grupos; // grupos de controles finos (nose, mouth, eyes...)
function forma(n) {
  return D.cache[n] ||= (() => { const m = D.formas[n]; if (!m) return null; const di = D.g('m:' + n), ix = new Uint16Array(di.length); let s = 0; for (let i = 0; i < di.length; i++) ix[i] = s += di[i]; return { ix, d: D.g('d:' + n), s: m[1], n: di.length }; })();
}
const cl = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x;
const tri = v => { v = cl(v) * 2; return v < 1 ? [1 - v, v, 0] : [0, 2 - v, v - 1]; }; // min, média, max
/* params: { fem:0..1, musculo:0..1, peso:0..1, altura:0..1, prop:0..1, idade:0..1 (0 jovem, 1 velho),
   raca:{caucasian,african,asian}, busto:0..1, escala:1, fino:{'nose-hump':-1..1,'ear-shape-pointed':0..1,...} }
   em fino, 'x' com par x-decr/x-incr (ou down/up, in/out, etc) aceita -1..1; nome exato da forma aceita 0..1 */
const PARES = [['-decr', '-incr'], ['-down', '-up'], ['-in', '-out'], ['-backward', '-forward'], ['-concave', '-convex'], ['-compress', '-uncompress']];
export class Corpo {
  constructor(p = {}) { this.ajustar(p); }
  ajustar(p) {
    this.p = p = { fem: 0, musculo: .55, peso: .45, altura: .5, prop: .6, idade: .1, busto: .5, escala: 1, raca: { caucasian: 1 }, fino: {}, ...p };
    const P = this.pos = new Float32Array(D.pos), add = (n, w) => { if (Math.abs(w) < 1e-3) return; const f = forma(n); if (!f) return; const k = w * f.s, { ix, d, n: N } = f; for (let i = 0; i < N; i++) { const v = ix[i] * 3; P[v] += d[i] * k; P[v + 1] += d[N + i] * k; P[v + 2] += d[2 * N + i] * k; } };
    const rs = Object.values(p.raca).reduce((a, b) => a + b, 0) || 1, M = tri(p.musculo), Q = tri(p.peso), nm = ['min', 'average', 'max'];
    for (const [g, G] of [['male', 1 - p.fem], ['female', p.fem]]) {
      if (G < .001) continue;
      for (const r in p.raca) add(`raca-${r}-${g}`, G * p.raca[r] / rs);
      for (let a = 0; a < 3; a++) for (let b = 0; b < 3; b++) add(`fisico-${g}-${nm[a]}-${nm[b]}`, G * M[a] * Q[b]);
      add(`velho-caucasian-${g}`, G * p.idade); add(`velho-fisico-${g}`, G * p.idade * .6);
      p.altura > .5 ? add(`altura-${g}-max`, G * (p.altura - .5) * 2) : add(`altura-${g}-min`, G * (.5 - p.altura) * 2);
      p.prop > .5 ? add(`prop-${g}-ideal`, G * (p.prop - .5) * 2) : add(`prop-${g}-uncommon`, G * (.5 - p.prop) * 2);
    }
    if (p.fem > .01) p.busto > .5 ? add('busto-max', p.fem * (p.busto - .5) * 2) : add('busto-min', p.fem * (.5 - p.busto) * 2);
    for (const k in p.fino) { const v = p.fino[k]; if (D.formas[k]) { add(k, v); continue; } for (const [a, b] of PARES) if (D.formas[k + a] || D.formas[k + b]) { add(v < 0 ? k + a : k + b, Math.abs(v)); break; } }
    this.extra?.(P); // deformação de povos (centauro, sátiro...) antes das juntas
    let y0 = 1e9; for (let i = 0; i < 13380 * 3; i += 3) if (P[i + 1] < y0) y0 = P[i + 1];
    const e = p.escala; for (let i = 0; i < P.length; i += 3) { P[i] *= e; P[i + 1] = (P[i + 1] - y0) * e; P[i + 2] *= e; }
    let y1 = 0; for (let i = 1; i < 13380 * 3; i += 3) if (P[i] > y1) y1 = P[i]; this.alt = y1;
    this.juntas = D.juntas.map(l => { const v = new THREE.Vector3(); for (const i of l) { v.x += P[i * 3]; v.y += P[i * 3 + 1]; v.z += P[i * 3 + 2]; } return v.divideScalar(l.length); });
    return this;
  }
  junta(n) { return this.juntas[D.io[n]]; }
}
// ---- esqueleto
export class Esqueleto {
  constructor(corpo) {
    this.o = {}; this.lista = D.ossos.map(([n]) => { const b = new THREE.Bone(); b.name = n; this.o[n] = b; return b; });
    D.ossos.forEach(([n, p]) => p && this.o[p].add(this.o[n])); this.raiz = this.lista[0]; this.reajustar(corpo);
  }
  reajustar(c) {
    this.corpo = c; this.repouso = {}; D.ossos.forEach(([n, p], i) => { this.lista[i].quaternion.identity(); this.lista[i].position.copy(c.juntas[i]); if (p) this.lista[i].position.sub(c.juntas[D.io[p]]); this.repouso[n] = this.lista[i].position.clone(); });
    const inv = c.juntas.map(j => new THREE.Matrix4().makeTranslation(-j.x, -j.y, -j.z));
    if (this.skel) this.skel.boneInverses = inv; else this.skel = new THREE.Skeleton(this.lista, inv);
  }
}
export function vestirMalha(geo, mat, esq) { const m = new THREE.SkinnedMesh(geo, mat); m.bind(esq.skel, new THREE.Matrix4()); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; return m; }
// normais suaves calculadas nos vértices originais (sem costura de uv)
function normais(P, nv, tri, rv) {
  const N = new Float32Array(nv * 3); for (let i = 0; i < tri.length; i += 3) {
    const a = rv[tri[i]] * 3, b = rv[tri[i + 1]] * 3, c = rv[tri[i + 2]] * 3, ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], vx = P[c] - P[a], vy = P[c + 1] - P[a + 1], vz = P[c + 2] - P[a + 2], x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx;
    for (const q of [a, b, c]) { N[q] += x; N[q + 1] += y; N[q + 2] += z; }
  }
  for (let i = 0; i < N.length; i += 3) { const l = Math.hypot(N[i], N[i + 1], N[i + 2]) || 1; N[i] /= l; N[i + 1] /= l; N[i + 2] /= l; } return N;
}
function geometria(P, N, rv, uv, idx, SI, SW) {
  const n = rv.length, p = new Float32Array(n * 3), q = new Float32Array(n * 3), si = new Uint8Array(n * 4), sw = new Uint8Array(n * 4);
  for (let i = 0; i < n; i++) { const v = rv[i]; for (let k = 0; k < 3; k++) { p[i * 3 + k] = P[v * 3 + k]; q[i * 3 + k] = N[v * 3 + k]; } for (let k = 0; k < 4; k++) { si[i * 4 + k] = SI[v * 4 + k]; sw[i * 4 + k] = SW[v * 4 + k]; } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(q, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4, true)); g.setIndex(new THREE.BufferAttribute(idx, 1)); g.computeBoundingSphere(); return g;
}
/* geometria do corpo; esconder = Set de vértices cobertos por roupa */
export function geoCorpo(corpo, { esconder, indices } = {}) {
  let idx = indices || D.tri; const N = corpo.normais ||= normais(corpo.pos, D.nv, D.tri, D.rv); corpo._np === corpo.pos || (corpo.normais = normais(corpo.pos, D.nv, D.tri, D.rv), corpo._np = corpo.pos);
  if (esconder?.size) { const o = []; for (let i = 0; i < idx.length; i += 3) if (!(esconder.has(D.rv[idx[i]]) && esconder.has(D.rv[idx[i + 1]]) && esconder.has(D.rv[idx[i + 2]]))) o.push(idx[i], idx[i + 1], idx[i + 2]); idx = new Uint16Array(o); }
  return geometria(corpo.pos, corpo.normais, D.rv, D.uv, idx, D.si, D.sw);
}
// ---- peças (roupa, cabelo, olhos, dentes...) geradas por ferramentas/converter_peca.py
const PC = new Map();
export function carregarPeca(id) { // id relativo a assets/pecas/
  if (!PC.has(id)) PC.set(id, gz(BASE + 'pecas/' + id + '.peca.gz').then(b => { const n = new DataView(b).getUint32(0, true), h = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, n))), o = 4 + n, r = { id, nv: h.nv, escala: h.escala, ...h.extra }; for (const k in h.blocos) { const [a, c, t] = h.blocos[k]; r[k] = new TA[t](b.slice(o + a, o + a + c * TA[t].BYTES_PER_ELEMENT)); } return r; })); return PC.get(id);
}
/* veste a peça: posições seguem o corpo e os pesos vêm dos vértices de referência. folga em metros afasta pela normal */
export function geoPeca(corpo, pc, { folga = 0, osso } = {}) {
  const P = corpo.pos, n = pc.nv, Q = new Float32Array(n * 3), s = pc.escala.map(([a, b, d], k) => d ? Math.abs(P[a * 3 + k] - P[b * 3 + k]) / (d) : corpo.p.escala * .1), SI = new Uint8Array(n * 4), SW = new Uint8Array(n * 4), acc = new Map();
  for (let i = 0; i < n; i++) {
    acc.clear(); for (let j = 0; j < 3; j++) { const v = pc.ref[i * 3 + j], w = pc.w[i * 3 + j]; if (!w) continue; for (let k = 0; k < 3; k++)Q[i * 3 + k] += P[v * 3 + k] * w; for (let k = 0; k < 4; k++) { const x = D.sw[v * 4 + k]; if (x) acc.set(D.si[v * 4 + k], (acc.get(D.si[v * 4 + k]) || 0) + x * Math.max(w, 0)); } }
    for (let k = 0; k < 3; k++)Q[i * 3 + k] += pc.off[i * 3 + k] * s[k];
    if (osso) { SI[i * 4] = D.io[osso]; SW[i * 4] = 255; continue; }
    const t = [...acc].sort((a, b) => b[1] - a[1]).slice(0, 4), S = t.reduce((a, b) => a + b[1], 0) || 1; let r = 255; t.forEach(([b, w], k) => { SI[i * 4 + k] = b; r -= SW[i * 4 + k] = Math.floor(w / S * 255); }); SW[i * 4] += r;
  }
  const N = normais(Q, n, pc.tri, pc.rv); if (folga) for (let i = 0; i < Q.length; i++)Q[i] += N[i] * folga;
  return geometria(Q, N, pc.rv, pc.uv, pc.tri, SI, SW);
}
