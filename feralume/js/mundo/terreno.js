// Terreno de Feralume: relevo assado (ferramentas/terreno_gerar.py), malha CDLOD numa só chamada de desenho,
// 12 materiais escaneados misturados por altura, sombra de montanha, umidade, neve, lava. A água fica em agua.js.
import * as THREE from 'three';
import { REGIOES, LUGARES } from '../mapa.js';
import { Agua, ALT_GLSL, NG, NS } from './agua.js';
export { NG, NS };
const BASE = new URL('../../assets/mundo/terreno/', import.meta.url).href;
export const MEIO = 2048; // grade de altura (2 m), grade de materiais (4 m), meio lado
export const MATERIAIS = ['grama', 'grama_seca', 'folhas', 'terra', 'rocha', 'arenito', 'basalto', 'neve', 'areia', 'lama', 'cinza', 'seixos'];
const SOLO = ['grama', 'grama', 'terra', 'terra', 'pedra', 'pedra', 'pedra', 'neve', 'areia', 'lama', 'cinza', 'pedra'];
const COR_MAPA = [[92, 104, 52], [128, 120, 70], [58, 60, 34], [120, 98, 74], [112, 108, 102], [156, 98, 58], [58, 52, 50], [226, 231, 238], [200, 164, 112], [70, 62, 44], [66, 60, 58], [124, 118, 108]];
const DET = 256, AMP = 1.9, LADO = 8, NIV = 10; // ladrilho de detalhe (1 m), amplitude máxima, quadras por bloco, níveis
const pas = (a, b, x) => { x = (x - a) / (b - a); x = x < 0 ? 0 : x > 1 ? 1 : x; return x * x * (3 - 2 * x); };
const semente = s => () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
// ruído de gradiente que se repete em n
function ruidoLadrilho(n, cel, sem, oit, crista) {
  const o = new Float32Array(n * n), r = semente(sem); let a = 1, t = 0;
  for (let k = 0; k < oit; k++, a *= .5) {
    const c = cel << k, G = new Float32Array(c * c); for (let i = 0; i < G.length; i++) G[i] = r() * 6.2832; t += a;
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      const x = i * c / n, z = j * c / n, x0 = x | 0, z0 = z | 0, fx = x - x0, fz = z - z0, u = fx * fx * fx * (fx * (fx * 6 - 15) + 10), v = fz * fz * fz * (fz * (fz * 6 - 15) + 10); let s = 0;
      for (let b = 0; b < 4; b++) { const p = b & 1, q = b >> 1, g = G[(z0 + q) % c * c + (x0 + p) % c]; s += (Math.cos(g) * (fx - p) + Math.sin(g) * (fz - q)) * (p ? u : 1 - u) * (q ? v : 1 - v); }
      s *= 1.5; o[j * n + i] += a * (crista ? 1 - 2.6 * Math.abs(s) : s);
    }
  } for (let i = 0; i < o.length; i++) o[i] /= t; return o;
}
async function binario(u) { let b = new Uint8Array(await (await fetch(u)).arrayBuffer()); if (b[0] === 31 && b[1] === 139) b = new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()); return b; }
async function pixels(u, n, m = n) { const b = await createImageBitmap(await (await fetch(u)).blob(), { colorSpaceConversion: 'none' }), c = new OffscreenCanvas(n, m), g = c.getContext('2d', { willReadFrequently: true }); g.imageSmoothingQuality = 'high'; g.drawImage(b, 0, 0, n, m); b.close(); return g.getImageData(0, 0, n, m).data; }
function desfaz(b, o, n) { // inverso do preditor de plano
  const N = n * n, a = new Uint16Array(N); for (let j = 0, k = 0; j < n; j++) for (let i = 0; i < n; i++, k++) { const z = b[o + k] | b[o + N + k] << 8, r = z & 1 ? -(z + 1 >> 1) : z >> 1; a[k] = r + (j ? i ? a[k - 1] + a[k - n] - a[k - n - 1] : a[k - n] : i ? a[k - 1] : 0); } return a;
}
const respiro = () => new Promise(r => setTimeout(r));
export class Terreno {
  constructor({ cena, q }) {
    Object.assign(this, { cena, q, chuva: 0, neve: 0, triangulos: 0 }); this.cenaAgua = new THREE.Group(); this.cenaAgua.name = 'agua'; this._w = new Float32Array(REGIOES.length); this._f = new THREE.Frustum(); this._m = new THREE.Matrix4(); this._b = new THREE.Box3(); this._cp = new THREE.Vector3(1e9, 0, 0); this._cq = new THREE.Quaternion(); this._sd = new THREE.Vector3();
    this.u = { tCor: { value: null }, tRel: { value: null }, tMis: { value: null }, tNor: { value: null }, tAlt: { value: null }, tDet: { value: null }, tRui: { value: null }, tTom: { value: null }, tSol: { value: null }, uCam: { value: new THREE.Vector3() }, uR0: { value: { baixa: 40, media: 56, alta: 76 }[q.nivel] || 56 }, uEsc: { value: new THREE.Vector2() }, uChuva: { value: 0 }, uNeve: { value: 0 }, uTempo: { value: 0 }, uArv: { value: q.distArvores || 600 } };
  }
  async carregar(prog = () => { }) {
    const q = this.q; let f = 0; const T = 28, um = p => p.then(r => { prog(++f / T); return r; });
    const [D, B, mk] = await Promise.all([um(fetch(BASE + 'dados.json').then(r => r.json())), um(binario(BASE + 'relevo.bin')), um(pixels(BASE + 'mascaras.webp', NS, NS * 3))]); this.dados = D; this.hm = D.hm; this.hs = D.hs;
    this.H = desfaz(B, 0, NG); let o = 2 * NG * NG; const qn = this.QN = desfaz(B, o, NS); o += 2 * NS * NS; this.RG = B.slice(o, o + 7 * 16384); o += 7 * 16384;
    const es = this.EST = new Uint8Array(NG * NG); for (let i = 0; i < NG * NG / 2; i++) { const v = B[o + i]; es[2 * i] = (v & 15) * 17; es[2 * i + 1] = (v >> 4) * 17; } await respiro();
    this._relevo(); await respiro();
    // detalhe fino: o mesmo ladrilho vai para a malha e para altura()
    const d1 = ruidoLadrilho(DET, 32, 3, 3), d2 = ruidoLadrilho(DET, 12, 8, 4, true); this.D = new Float32Array(DET * DET); for (let i = 0; i < this.D.length; i++) this.D[i] = (d1[i] * .9 + d2[i] * .75) * AMP / 255;
    this.n1 = ruidoLadrilho(DET, 4, 21, 5); this.n2 = ruidoLadrilho(DET, 8, 22, 4); await respiro(); this._materiais(mk); await respiro(); this._piramide();
    this._k = new Int32Array(16384).fill(-1); this._c = new Float32Array(65536); this.pronto = true;
    await this._texturas(um); this._malha(); this.agua_ = new Agua(this); this.cenaAgua.add(...this.agua_.malhas); this.cena.add(this.malha, this.cenaAgua); prog(1); return this;
  }
  get glslVertice() { return VERT_COM; }
  // ---- altura: idêntica ao sombreador (ponto inteiro em metros; ímpar = interpolação cúbica dos vizinhos)
  _h(i, j) { if (i < 0) i = -i; if (i > 2047) i = 4094 - i; if (j < 0) j = -j; if (j > 2047) j = 2047; return this.H[j * NG + i]; }
  _p(x, z) {
    const i = x >> 1, j = z >> 1; let v;
    if (x & 1) { if (z & 1) { v = 0; for (let k = -1; k < 3; k++) { const w = k === 0 || k === 1 ? .5625 : -.0625; v += w * (9 * (this._h(i, j + k) + this._h(i + 1, j + k)) - this._h(i - 1, j + k) - this._h(i + 2, j + k)) / 16; } } else v = (9 * (this._h(i, j) + this._h(i + 1, j)) - this._h(i - 1, j) - this._h(i + 2, j)) / 16; }
    else v = z & 1 ? (9 * (this._h(i, j) + this._h(i, j + 1)) - this._h(i, j - 1) - this._h(i, j + 2)) / 16 : this._h(i, j);
    let a = i < 0 ? -i : i > 2047 ? 4094 - i : i, b = j < 0 ? -j : j > 2047 ? 2047 : j; if (a < 0 || a > 2047 || b > 2047) return v * this.hs + this.hm; return v * this.hs + this.hm + this.A[b * NG + a] * this.D[(z & 255) << 8 | x & 255];
  }
  altura(x, z) {
    x += MEIO; z += MEIO; const i = Math.floor(x), j = Math.floor(z), u = x - i, v = z - j, k = (j & 127) << 7 | i & 127, id = (j + 32768) * 65536 + i + 32768 | 0, o = k * 4, c = this._c;
    if (this._k[k] !== id) { this._k[k] = id; c[o] = this._p(i, j); c[o + 1] = this._p(i + 1, j); c[o + 2] = this._p(i, j + 1); c[o + 3] = this._p(i + 1, j + 1); }
    const a = c[o], d = c[o + 3]; return u > v ? a + u * (c[o + 1] - a) + v * (d - c[o + 1]) : a + v * (c[o + 2] - a) + u * (d - c[o + 2]);
  }
  normal(x, z, out = new THREE.Vector3()) { const e = 1; return out.set(this.altura(x - e, z) - this.altura(x + e, z), 2 * e, this.altura(x, z - e) - this.altura(x, z + e)).normalize(); }
  pesos(x, z, w = this._w) { // ordem de REGIOES
    let u = (x + 2032) / 32, v = (z + 2032) / 32; u = u < 0 ? 0 : u > 126.999 ? 126.999 : u; v = v < 0 ? 0 : v > 126.999 ? 126.999 : v; const i = u | 0, j = v | 0, a = u - i, b = v - j, R = this.RG; let s = 0;
    for (let k = 0; k < 7; k++) { const p = k * 16384 + j * 128 + i; s += w[k] = (R[p] * (1 - a) + R[p + 1] * a) * (1 - b) + (R[p + 128] * (1 - a) + R[p + 129] * a) * b; } for (let k = 0; k < 7; k++) w[k] /= s || 1; return w;
  }
  bioma(x, z) { const w = this.pesos(x, z); let m = 0; for (let k = 1; k < 7; k++) if (w[k] > w[m]) m = k; return REGIOES[m].id; }
  _cel(x, z) { const i = Math.round((x + MEIO) / 4), j = Math.round((z + MEIO) / 4); return (j < 0 ? 0 : j > 1023 ? 1023 : j) * NS + (i < 0 ? 0 : i > 1023 ? 1023 : i); }
  solo(x, z) { const a = this.agua(x, z); if (a > this.altura(x, z) + .06) return 'agua'; const k = this._cel(x, z), s = SOLO[this.dom[k]]; return this.estrada(x, z) > .5 && s !== 'areia' ? 'terra' : s; }
  material(x, z) { return MATERIAIS[this.dom[this._cel(x, z)]]; }
  umidade(x, z) { return this.fluxo[this._cel(x, z)] / 255; }
  estrada(x, z) { let u = (x + MEIO) / 2, v = (z + MEIO) / 2; if (!(u >= 0 && v >= 0 && u < 2046.9 && v < 2046.9)) return 0; const i = u | 0, j = v | 0, a = u - i, b = v - j, k = j * NG + i, E = this.EST; return ((E[k] * (1 - a) + E[k + 1] * a) * (1 - b) + (E[k + NG] * (1 - a) + E[k + NG + 1] * a) * b) / 255; }
  _nivel(x, z, lava) { let u = (x + MEIO) / 4, v = (z + MEIO) / 4; if (!(u >= 0 && v >= 0 && u < 1022.9 && v < 1022.9)) return -Infinity; const i = u | 0, j = v | 0, a = u - i, b = v - j; let s = 0, t = 0; for (let k = 0; k < 4; k++) { const n = this.QN[(j + (k >> 1)) * NS + i + (k & 1)]; if (!n || (n > 32767) !== lava) continue; const w = ((k & 1) ? a : 1 - a) * ((k >> 1) ? b : 1 - b) + 1e-4; s += w * ((n & 32767) * .01 - 5); t += w; } return t ? s / t : -Infinity; }
  agua(x, z) { const h = this.altura(x, z), n = this._nivel(x, z, false); return n > h ? n : h < 0 && z > 1300 ? 0 : -Infinity; }
  lava(x, z) { const n = this._nivel(x, z, true); return n > this.altura(x, z) - .05; }
  corrente(x, z, out) { return this.agua_.corrente(x, z, out); } // direção e força do rio
  sombraSol(x, z) { const i = Math.round((x + MEIO) / 8), j = Math.round((z + MEIO) / 8); return i < 0 || j < 0 || i > 511 || j > 511 ? 1 : this.SOL[j * 512 + i] / 255; } // 0 = atrás da montanha
  _r(A, x, z, e) { x = x / e * DET; z = z / e * DET; const i = Math.floor(x), j = Math.floor(z), u = x - i, v = z - j, a = i & 255, b = j & 255, c = i + 1 & 255, d = j + 1 & 255; return (A[b << 8 | a] * (1 - u) + A[b << 8 | c] * u) * (1 - v) + (A[d << 8 | a] * (1 - u) + A[d << 8 | c] * u) * v; }
  // ---- distribui os 12 materiais por região, altura, inclinação, fluxo de água e ruído
  _materiais(mk) {
    const H = this.H, hs = this.hs, hm = this.hm, S = this.S = new Uint8Array(NS * NS * 16), A = this.A = new Uint8Array(NG * NG), dom = this.dom = new Uint8Array(NS * NS), fl = this.fluxo = new Uint8Array(NS * NS), p = new Float32Array(12), N2 = NS * NS, AM = [22, 24, 34, 14, 215, 200, 215, 26, 10, 30, 50, 40];
    for (let j = 0, k = 0; j < NS; j++) for (let i = 0; i < NS; i++, k++) {
      const x = i * 4 - MEIO, z = j * 4 - MEIO, I = Math.min(2045, Math.max(2, i * 2)), J = Math.min(2045, Math.max(2, j * 2)), c = J * NG + I, h = H[c] * hs + hm, gx = (H[c + 2] - H[c - 2]) * hs / 8, gz = (H[c + 2 * NG] - H[c - 2 * NG]) * hs / 8, inc = Math.hypot(gx, gz), w = this.pesos(x, z), [ca, fo, pi, br, de, pa, co] = w;
      const n = this._r(this.n1, x, z, 900) * 1.6, m = this._r(this.n2, x, z, 310) * 1.7, f = mk[k * 4] / 255, ao = mk[(k + N2) * 4], sd = mk[(k + 2 * N2) * 4] / 255, est = Math.max(this.EST[c], this.EST[c + 1], this.EST[c + NG], this.EST[c + NG + 1]) / 255; p.fill(0); fl[k] = f * 255;
      const lim = ca * .62 + fo * .72 + pi * .58 + br * .42 + de * .5 + pa * .9 + co * .55, roc = pas(lim, lim + .32, inc + m * .12);
      // chão de cada região
      const seco = pas(-.25, .45, n + m * .5 + (h - 34) * .004); p[0] += ca * (1 - seco * .8); p[1] += ca * seco * .8; const cl = pas(.08, .4, m + n * .4); p[2] += fo * (1 - cl * .8); p[0] += fo * cl * .8;
      const nv = pi * pas(118 + n * 38, 172 + n * 38, h + m * 22), al = .55 * pas(215, 430, h), nr = 1 - pas(.66 + al, 1.05 + al, inc + m * .14); p[7] += nv * (.12 + .88 * nr); const pr = pi - nv; p[1] += pr * .55; p[11] += pr * .2 + nv * sd * .1; p[2] += pr * .15; p[0] += pr * .1;
      const lv = pas(-.1, .35, m); p[10] += br * (1 - lv * .55); p[6] += br * lv * .55; p[8] += de * (1 - f * .12); p[11] += de * f * .12; const pd = pas(-.2, .3, m); p[9] += pa * (.35 + .45 * pd); p[0] += pa * (1 - pd) * .45; p[2] += pa * .2;
      const cs = pas(-.1, .5, n + .15); p[0] += co * (1 - cs * .7); p[1] += co * cs * .7;
      p[9] += fo * pas(.42, .7, f) * .8; p[3] += (ca + co) * pas(.45, .75, f) * .35; p[11] += pi * pas(.4, .7, f) * .5 * (1 - nv);
      for (let a = 0; a < 12; a++) p[a] *= 1 - roc * (a === 7 ? .95 * pas(.7 + al, 1.1 + al, inc) : .97); const rn = roc * (1 - (p[7] > .3 ? .35 : 0)), ar = de + co * .3 * pas(0, .3, n); p[5] += rn * ar; p[6] += rn * br; p[4] += rn * Math.max(0, 1 - ar - br);
      const raso = pas(.1, .4, m + n * .3); if (z > 1250 && h < 9) { const s = (1 - pas(3.4, 7.5, h + m * 3)) * (1 - roc); for (let a = 0; a < 12; a++) p[a] *= 1 - s; p[8] += s * (1 - raso * .75); p[11] += s * raso * .75; }
      const q0 = this.QN[k], lv0 = q0 > 32767, nl = q0 ? (q0 & 32767) * .01 - 5 : -99; let um = 0, cal = 0; if (q0 && lv0) { cal = 1 - pas(.2, 4.5, h - nl); for (let a = 0; a < 12; a++) p[a] *= 1 - cal * .8; p[10] += cal * .5; p[6] += cal * .3; } else if (q0) { um = 1 - pas(.15, 1.1 + m * .5, h - nl); const s = um * (1 - roc), pt = Math.min(1, pa * 1.6); for (let a = 0; a < 12; a++) p[a] *= 1 - s * .9; p[9] += s * (.2 + .7 * pt); p[11] += s * (1 - pt) * .7; }
      if (h < .1 && z > 1300) um = 1; else if (z > 1400 && h < 1.3) um = Math.max(um, 1 - pas(.35, 1.3, h));
      if (est > .02) { const e = pas(.12, .75, est) * .94; for (let a = 0; a < 12; a++) p[a] *= 1 - e; p[8] += e * de * .55; p[3] += e * (1 - de * .55); }
      let t = 0, b = 0; for (let a = 0; a < 12; a++) t += p[a]; for (let a = 0; a < 12; a++) { p[a] /= t; if (p[a] > p[b]) b = a; } dom[k] = b; let am = 0;
      for (let a = 0; a < 12; a++) { S[(a >> 2) * N2 * 4 + k * 4 + (a & 3)] = p[a] * 255 + .5; am += p[a] * AM[a]; } const o = 3 * N2 * 4 + k * 4; S[o] = ao; S[o + 1] = f * 255; S[o + 2] = um * 255; S[o + 3] = cal * 255;
      am *= 1 - Math.min(1, est * 2.5); if (um > 0) am *= 1 - um * .8; if (j < NS && i < NS) { const g = (j * 2) * NG + i * 2; A[g] = A[g + 1] = A[g + NG] = A[g + NG + 1] = am; }
    }
    // platôs lisos: o piso dos lugares fica exatamente no y do mapa
    for (const l of LUGARES) { const R = l.r + 14; for (let j = Math.floor((l.z - R + MEIO) / 2); j <= (l.z + R + MEIO) / 2; j++) for (let i = Math.floor((l.x - R + MEIO) / 2); i <= (l.x + R + MEIO) / 2; i++) { const d = Math.hypot(i * 2 - MEIO - l.x, j * 2 - MEIO - l.z); if (d < R) A[j * NG + i] *= pas(l.r + 2, R, d); } }
  }
  // relevo próprio por região, somado à grade antes de tudo (malha, altura() e sombra enxergam o mesmo):
  // dunas em cristas no deserto, cristas de rocha partida nas brasas. Some perto de lugares, estradas e água.
  _relevo() {
    const C = 512, H = this.H, R = this.RG, E = this.EST, QN = this.QN, MD = new Float32Array(C * C), MB = new Float32Array(C * C), w = this._w;
    for (let j = 0; j < C; j++) for (let i = 0; i < C; i++) {
      const x = i * 8 - MEIO, z = j * 8 - MEIO; this.pesos(x, z, w); const de = pas(.35, .8, w[4]), br = pas(.35, .8, w[3]); if (!(de + br)) continue;
      let ok = 1; for (const l of LUGARES) { const d = Math.hypot(x - l.x, z - l.z); if (d < l.r * 2 + 40) ok *= pas(l.r * 1.6 + 8, l.r * 2 + 40, d); }
      for (let b = -2; b <= 2 && ok; b++) for (let a = -2; a <= 2; a++) { const I = Math.min(NS - 1, Math.max(0, i * 2 + a * 3)), J = Math.min(NS - 1, Math.max(0, j * 2 + b * 3)); if (QN[J * NS + I] || E[J * 2 * NG + I * 2] > 40) { ok *= Math.abs(a) + Math.abs(b) < 2 ? 0 : .8; } }
      MD[j * C + i] = de * ok; MB[j * C + i] = br * ok;
    }
    for (const M of [MD, MB]) for (let k = 0; k < 2; k++) { const o = M.slice(); for (let j = 1; j < C - 1; j++) for (let i = 1; i < C - 1; i++) { const c = j * C + i; M[c] = (o[c] * 4 + (o[c - 1] + o[c + 1] + o[c - C] + o[c + C]) * 2 + o[c - C - 1] + o[c - C + 1] + o[c + C - 1] + o[c + C + 1]) / 16; } }
    const h2 = (i, j) => { let h = Math.imul(i, 374761393) + Math.imul(j, 668265263) | 0; h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
    const rv = (x, z) => { const i = Math.floor(x), j = Math.floor(z); let u = x - i, v = z - j; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); return (h2(i, j) * (1 - u) + h2(i + 1, j) * u) * (1 - v) + (h2(i, j + 1) * (1 - u) + h2(i + 1, j + 1) * u) * v; };
    const bi = (M, i, j) => { const x = i / 4, z = j / 4, a = x | 0, b = z | 0, u = x - a, v = z - b, c = b * C + a, c1 = a < C - 1 ? 1 : 0, c2 = b < C - 1 ? C : 0; return (M[c] * (1 - u) + M[c + c1] * u) * (1 - v) + (M[c + c2] * (1 - u) + M[c + c2 + c1] * u) * v; };
    for (let j = 0; j < NG; j++) for (let i = 0; i < NG; i++) {
      const c = (j >> 2) * C + (i >> 2); if (!(MD[c] + MB[c] > .001)) continue;
      const x = i * 2 - MEIO, z = j * 2 - MEIO; let d = 0; const de = bi(MD, i, j), br = bi(MB, i, j);
      if (de > .001) { let t = (x * .83 + z * .56) / 46 + rv(x / 70, z / 70) * 1.7; t -= Math.floor(t); const s = t < .72 ? pas(0, .72, t) : 1 - pas(.72, 1, t); d += de * s * (1.2 + 5.5 * rv(x / 150 + 9, z / 150)); }
      if (br > .001) { const a = 1 - Math.abs(2 * rv(x / 38, z / 38) - 1), b = 1 - Math.abs(2 * rv(x / 13 + 31, z / 13) - 1); d += br * (a * a * a * 6 + b * b * 1.3 - 1.6) * (.4 + rv(x / 120, z / 120 + 7)); }
      const k = j * NG + i; H[k] = Math.max(0, Math.min(65535, H[k] + d / this.hs));
    }
  }
  _piramide() { // mínimo e máximo por bloco de 8 m, para recorte e LOD
    let n = 512, a = new Float32Array(n * n), b = new Float32Array(n * n); for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { let lo = 1e9, hi = -1e9; for (let v = 0; v < 5; v++) for (let u = 0; u < 5; u++) { const h = this.H[Math.min(2047, j * 4 + v) * NG + Math.min(2047, i * 4 + u)]; if (h < lo) lo = h; if (h > hi) hi = h; } a[j * n + i] = lo * this.hs + this.hm - 2; b[j * n + i] = hi * this.hs + this.hm + 2; }
    this.py = [[n, a, b]]; while (n > 1) { const m = n >> 1, c = new Float32Array(m * m), d = new Float32Array(m * m); for (let j = 0; j < m; j++) for (let i = 0; i < m; i++) { const k = 2 * j * n + 2 * i; c[j * m + i] = Math.min(a[k], a[k + 1], a[k + n], a[k + n + 1]); d[j * m + i] = Math.max(b[k], b[k + 1], b[k + n], b[k + n + 1]); } n = m; a = c; b = d; this.py.push([n, a, b]); }
  }
  async _texturas(um) {
    const q = this.q, u = this.u, NM = 12, tc = Math.min(1024, q.tex || 1024), tr = 512, cor = new Uint8Array(tc * tc * 4 * NM), rel = new Uint8Array(tr * tr * 4 * NM), tar = [];
    for (let k = 0; k < NM; k++) tar.push((async () => {
      const id = String(k).padStart(2, '0'), [a, b] = [await um(pixels(`${BASE}cor_${id}.webp`, tc)), await um(pixels(`${BASE}rel_${id}.webp`, tr * 2))], L = tr * 2, oc = k * tc * tc * 4, or = k * tr * tr * 4, e = tr / tc;
      for (let j = 0, p = 0; j < tr; j++) for (let i = 0; i < tr; i++, p++) { const o = or + p * 4; rel[o] = b[(j * L + i) * 4]; rel[o + 1] = b[(j * L + i + tr) * 4]; rel[o + 2] = b[((j + tr) * L + i + tr) * 4]; rel[o + 3] = 255; }
      for (let j = 0, p = 0; j < tc; j++) for (let i = 0; i < tc; i++, p++) { const o = oc + p * 4; cor[o] = a[p * 4]; cor[o + 1] = a[p * 4 + 1]; cor[o + 2] = a[p * 4 + 2]; cor[o + 3] = b[(((j * e | 0) + tr) * L + (i * e | 0)) * 4]; }
    })()); await Promise.all(tar);
    const arr = (d, n, c, srgb, w = THREE.RepeatWrapping) => { const t = new THREE.DataArrayTexture(d, n, n, c); t.format = THREE.RGBAFormat; if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = w; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = q.anis || 1; t.needsUpdate = true; t.onUpdate = () => { t.source.data.data = null; t.onUpdate = null; }; return t; };
    const dt = (d, n, w, o = {}) => { const t = new THREE.DataTexture(d, n, n, o.f || THREE.RGBAFormat, o.t || THREE.UnsignedByteType); t.wrapS = t.wrapT = w; const li = o.li !== false; t.magFilter = li ? THREE.LinearFilter : THREE.NearestFilter; t.minFilter = o.mip ? THREE.LinearMipmapLinearFilter : t.magFilter; t.generateMipmaps = !!o.mip; t.anisotropy = o.mip ? q.anis || 1 : 1; t.needsUpdate = true; return t; };
    u.tCor.value = arr(cor, tc, NM, true); u.tRel.value = arr(rel, tr, NM, false); u.tMis.value = arr(this.S, NS, 4, false, THREE.MirroredRepeatWrapping); u.tMis.value.anisotropy = 1; this.S = null;
    const H = this.H, al = new Uint8Array(NG * NG * 4), no = new Uint8Array(NG * NG * 4), e = this.hs / 4;
    for (let j = 0, k = 0; j < NG; j++) for (let i = 0; i < NG; i++, k++) { const o = k * 4, gx = (H[i < 2047 ? k + 1 : k] - H[i ? k - 1 : k]) * e, gz = (H[j < 2047 ? k + NG : k] - H[j ? k - NG : k]) * e, l = 1 / Math.sqrt(1 + gx * gx + gz * gz); al[o] = H[k] & 255; al[o + 1] = H[k] >> 8; al[o + 2] = this.A[k]; no[o] = 127.5 - gx * l * 127.5; no[o + 1] = 127.5 - gz * l * 127.5; no[o + 2] = this.EST[k]; no[o + 3] = this.A[k]; }
    u.tAlt.value = dt(al, NG, THREE.ClampToEdgeWrapping, { li: false }); u.tNor.value = dt(no, NG, THREE.MirroredRepeatWrapping, { mip: true }); for (const t of [u.tAlt.value, u.tNor.value]) t.onUpdate = () => { t.source.data.data = null; t.onUpdate = null; };
    u.tDet.value = dt(this.D, DET, THREE.RepeatWrapping, { f: THREE.RedFormat, t: THREE.FloatType, li: false }); u.uEsc.value.set(this.hs, this.hm);
    // ruído: r,g = gradiente do detalhe, b,a = manchas grandes
    const r = new Uint8Array(DET * DET * 4), D = this.D, at = (i, j) => D[(j & 255) << 8 | i & 255] * 255; for (let j = 0, k = 0; j < DET; j++) for (let i = 0; i < DET; i++, k++) { r[k * 4] = 127.5 + (at(i + 1, j) - at(i - 1, j)) * .5 * 90; r[k * 4 + 1] = 127.5 + (at(i, j + 1) - at(i, j - 1)) * .5 * 90; r[k * 4 + 2] = 127.5 + this.n1[k] * 200; r[k * 4 + 3] = 127.5 + this.n2[k] * 200; } u.tRui.value = dt(r, DET, THREE.RepeatWrapping, { mip: true });
    const TM = [[1, 1, 1], [.92, 1, .86], [.93, .98, 1.03], [.95, .9, .88], [1.05, .93, .8], [.78, .86, .7], [1.02, 1.03, 1.04]], tm = new Uint8Array(128 * 128 * 4); for (let k = 0; k < 16384; k++) { let s = 0, c = [0, 0, 0]; for (let a = 0; a < 7; a++) { const w = this.RG[a * 16384 + k]; s += w; for (let b = 0; b < 3; b++) c[b] += w * TM[a][b]; } for (let b = 0; b < 3; b++) tm[k * 4 + b] = c[b] / s * 180; tm[k * 4 + 3] = this.RG[16384 + k]; } u.tTom.value = dt(tm, 128, THREE.MirroredRepeatWrapping);
    this.SOL = new Uint8Array(512 * 512).fill(255); this._so = new Uint8Array(512 * 512); this._sj = 512; u.tSol.value = dt(this.SOL, 512, THREE.ClampToEdgeWrapping, { f: THREE.RedFormat });
    // envia já as texturas grandes para a placa (o onUpdate solta a cópia em JavaScript antes do resto carregar)
    const R = globalThis.J?.renderer; if (R) for (const k of ['tCor', 'tRel', 'tMis', 'tNor', 'tAlt']) { R.initTexture(u[k].value); await respiro(); }
  }
  _malha() {
    const g = this.geo = new THREE.InstancedBufferGeometry(), n = LADO + 1, p = new Float32Array(n * n * 3), ix = []; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { p[(j * n + i) * 3] = i; p[(j * n + i) * 3 + 2] = j; if (i < LADO && j < LADO) { const a = j * n + i; ix.push(a, a + n + 1, a + 1, a, a + n, a + n + 1); } }
    g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setIndex(ix); this.MAX = 2600; this.ins = new THREE.InstancedBufferAttribute(new Float32Array(this.MAX * 4), 4).setUsage(THREE.DynamicDrawUsage); g.setAttribute('aNo', this.ins); g.instanceCount = 0;
    const m = this.mat = new THREE.MeshStandardMaterial({ color: '#fff', roughness: 1, metalness: 0 }); const alta = this.q.nivel === 'alta', baixa = this.q.nivel === 'baixa';
    m.onBeforeCompile = s => { Object.assign(s.uniforms, this.u); s.vertexShader = VERT_COM + s.vertexShader.replace('#include <beginnormal_vertex>', VERT_NOR).replace('#include <begin_vertex>', 'vec3 transformed=pT;vP=pT;'); s.fragmentShader = `#define DUPLA ${baixa ? 0 : 1}\n#define ALTA ${alta ? 1 : 0}\n` + FRAG_COM + s.fragmentShader.replace('#include <map_fragment>', FRAG_COR).replace('#include <roughnessmap_fragment>', 'float roughnessFactor=gR;').replace('#include <normal_fragment_maps>', 'normal=normalize((viewMatrix*vec4(gN,0.)).xyz);').replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=gE;').replace('#include <lights_fragment_begin>', THREE.ShaderChunk.lights_fragment_begin.replace('getDirectionalLightInfo( directionalLight, directLight );', 'getDirectionalLightInfo( directionalLight, directLight ); directLight.color*=gSol;')).replace('#include <aomap_fragment>', 'reflectedLight.indirectDiffuse*=gAO;reflectedLight.indirectSpecular*=gAO*gAO;'); };
    m.customProgramCacheKey = () => 'terreno' + this.q.nivel; const o = this.malha = new THREE.Mesh(g, m); o.frustumCulled = false; o.receiveShadow = true; o.name = 'terreno'; o.matrixAutoUpdate = false;
  }
  // ---- escolha dos blocos (CDLOD)
  _caixa(x, z, t) { // limites verticais de um quadrado de lado t com canto (x,z)
    const k = Math.log2(t / 8) | 0; if (k > 8) { this._lo = -45; this._hi = 700; return; } const [n, a, b] = this.py[k]; let i = Math.floor((x + MEIO) / t), j = Math.floor((z + MEIO) / t); if (j >= n) j = n - 1; if (j < 0) j = -1 - j; if (i < 0) i = -1 - i; if (i >= n) i = 2 * n - 1 - i; if (i < 0 || j >= n || i >= n) { this._lo = -45; this._hi = 700; return; } this._lo = a[j * n + i]; this._hi = b[j * n + i];
    if (z + t > MEIO - 20) this._lo = Math.min(this._lo, -45);
  }
  _no(x, z, L) {
    const cel = 1 << L, t = LADO * cel, c = this._cp, R = this.u.uR0.value * (cel >> 1); for (let k = 0; k < 4; k++) {
      const X = x + (k & 1) * t, Z = z + (k >> 1) * t; this._caixa(X, Z, t); const lo = this._lo, hi = this._hi; this._b.min.set(X, lo, Z); this._b.max.set(X + t, hi, Z + t); if (!this._f.intersectsBox(this._b)) continue;
      if (L) { const dx = Math.max(X - c.x, 0, c.x - X - t), dy = Math.max(lo - c.y, 0, c.y - hi), dz = Math.max(Z - c.z, 0, c.z - Z - t); if (dx * dx + dy * dy + dz * dz < R * R) { this._no(X, Z, L - 1); continue; } }
      if (this._n < this.MAX) { const a = this.ins.array, o = this._n++ * 4; a[o] = X + MEIO; a[o + 1] = Z + MEIO; a[o + 2] = cel; a[o + 3] = 0; }
    }
  }
  atualizar(dt, camera, foco) {
    if (!this.malha) return; const u = this.u; u.uTempo.value += dt; u.uChuva.value += (this.chuva - u.uChuva.value) * Math.min(1, dt * .3); u.uNeve.value += (this.neve - u.uNeve.value) * Math.min(1, dt * .1); camera.updateMatrixWorld(); this._m.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse); const e = this._m.elements; let s = 0; for (let i = 0; i < 16; i++) s += e[i] * (i * 1.37 + 1);
    if (s !== this._s) { this._s = s; this._cp.setFromMatrixPosition(camera.matrixWorld); u.uCam.value.copy(this._cp); this._f.setFromProjectionMatrix(this._m); this._n = 0; const t = LADO * 2 << NIV; for (let j = -1; j < 1; j++) for (let i = -1; i < 1; i++) this._no(i * t, j * t, NIV); this.geo.instanceCount = this._n; this.triangulos = this._n * LADO * LADO * 2; this.ins.clearUpdateRanges(); this.ins.addUpdateRange(0, this._n * 4); this.ins.needsUpdate = true; }
    this._sombra(); this.agua_.atualizar(dt, camera);
  }
  _sombra(tudo) { // montanhas tapam o sol: varre o relevo em direção ao sol, 40 linhas por quadro
    if (!this.sol) { this.cena.traverse(o => { if (o.isDirectionalLight && !this.sol) this.sol = o; }); if (!this.sol) return; } const S = this._so, H = this.H;
    if (this._sj >= 512) { const d = this._v ||= new THREE.Vector3(); d.subVectors(this.sol.position, this.sol.target.position).normalize(); if (d.distanceToSquared(this._sd) < 6e-5) return; this._sd.copy(d); this._sj = 0; }
    const { x: dx, y: dy, z: dz } = this._sd, l = Math.hypot(dx, dz) || 1e-3, ux = dx / l, uz = dz / l, tg = dy / l, hs = this.hs, hx = 694; let n = tudo ? 512 : 40;
    for (; n-- && this._sj < 512; this._sj++) for (let i = 0, k = this._sj * 512; i < 512; i++, k++) { const x = i * 4, z = this._sj * 4, h0 = H[z * NG + x] * hs + this.hm + 2; let m = 1; if (tg < .001) m = 0; else for (let t = 5; m > 0 && t < 1500; t *= 1.13) { const X = x + ux * t | 0, Z = z + uz * t | 0; if (X < 0 || Z < 0 || X > 2047 || Z > 2047) break; const r = h0 + tg * t * 2; if (r > hx) break; const p = (r - (H[Z * NG + X] * hs + this.hm)) / (t * .07 + 1.5) + .5; if (p < m) m = p; } S[k] = m <= 0 ? 0 : m * 255; }
    if (this._sj >= 512) { this.SOL.set(S); this.u.tSol.value.needsUpdate = true; }
  }
  // ---- mapa visto de cima, com relevo sombreado
  mapa(n = 512) {
    const c = document.createElement('canvas'); c.width = c.height = n; const g = c.getContext('2d'), im = g.createImageData(n, n), d = im.data, e = 4096 / n, H = this.H, hs = this.hs; const at = (x, z) => H[Math.min(2047, Math.max(0, z)) * NG + Math.min(2047, Math.max(0, x))] * hs;
    for (let j = 0, k = 0; j < n; j++) for (let i = 0; i < n; i++, k += 4) {
      const x = (i + .5) * e - MEIO, z = (j + .5) * e - MEIO, X = (x + MEIO) / 2 | 0, Z = (z + MEIO) / 2 | 0, h = at(X, Z) + this.hm, r = Math.max(1, e / 2 | 0); let l = 0; for (const s of [r, r * 4]) { const gx = (at(X + s, Z) - at(X - s, Z)) / (s * 4), gz = (at(X, Z + s) - at(X, Z - s)) / (s * 4); l += (gx * .62 + gz * .5 + .62) / Math.sqrt(1 + gx * gx + gz * gz) * (s === r ? .6 : .4); }
      const a = this.dom[this._cel(x, z)], C = COR_MAPA[a], nv = this._nivel(x, z, false), la = this._nivel(x, z, true); let R = C[0], G = C[1], B = C[2], f = .28 + Math.max(0, l) * 1.22; const es = this.estrada(x, z); if (es > .2) { R += (214 - R) * es * .8; G += (184 - G) * es * .8; B += (140 - B) * es * .8; }
      if (la > h) { R = 255; G = 120; B = 26; f = 1.05; } else if (nv > h || h < 0) { const p = Math.min(1, (h < 0 && !(nv > h) ? -h : nv - h) / 22); R = 74 - 52 * p; G = 116 - 66 * p; B = 122 - 48 * p; f = .8 + l * .25; } else if (Math.abs(h % 50) < 1.6 * (1 + e / 8) && h > 20 && a !== 7) f *= .93;
      d[k] = R * f; d[k + 1] = G * f; d[k + 2] = B * f; d[k + 3] = 255;
    } g.putImageData(im, 0, 0); return c;
  }
}
// ================= sombreadores
const VERT_COM = `precision highp float;attribute vec4 aNo;uniform highp sampler2D tDet,tNor;uniform vec3 uCam;uniform float uR0;varying vec3 vP;` + ALT_GLSL + `
float cx(ivec2 p){return(9.*(cru(p)+cru(p+ivec2(1,0)))-cru(p-ivec2(1,0))-cru(p+ivec2(2,0)))/16.;}
float ponto(ivec2 p){ivec2 i=p>>1;float v;bool a=(p.x&1)==1,b=(p.y&1)==1;
if(a){if(b)v=.5625*(cx(i)+cx(i+ivec2(0,1)))-.0625*(cx(i-ivec2(0,1))+cx(i+ivec2(0,2)));else v=cx(i);}else if(b)v=(9.*(cru(i)+cru(i+ivec2(0,1)))-cru(i-ivec2(0,1))-cru(i+ivec2(0,2)))/16.;else v=cru(i);
return v*uEsc.x+uEsc.y+lerA(i).b*255.*texelFetch(tDet,p&255,0).r;}
`;
const VERT_NOR = `ivec2 gc=ivec2(position.xz+.5);ivec2 pi_=ivec2(aNo.xy)+gc*int(aNo.z);float y0=ponto(pi_);vec3 pT=vec3(vec2(pi_)-2048.,0.).xzy;pT.y=y0;
float dV=distance(pT,uCam),rL=uR0*aNo.z,kM=clamp((dV-.8*rL)/(.17*rL),0.,1.);ivec2 im=(gc&1)*int(aNo.z);
if(kM>0.&&(im.x|im.y)!=0)pT=mix(pT,vec3(float(pi_.x-im.x)-2048.,ponto(pi_-im),float(pi_.y-im.y)-2048.),kM); // o vértice ímpar desliza até o par: costura sem fenda

vec2 nv_=textureLod(tNor,(pT.xz+2048.)/4096.,0.).xy*2.-1.;vec3 objectNormal=normalize(vec3(nv_.x,sqrt(max(.02,1.-dot(nv_,nv_))),nv_.y));
`;
const FRAG_COM = `precision highp float;precision highp sampler2DArray;uniform sampler2DArray tCor,tRel,tMis;uniform sampler2D tNor,tRui,tTom,tSol;uniform float uChuva,uNeve,uTempo,uArv;varying vec3 vP;
vec3 gN,gE;float gR,gAO,gSol;
//            grama g.seca folhas terra rocha  aren. basal neve  areia lama  cinza seixos
const float ESC[12]=float[12](.42,.40,.45,.36,.082,.16,.15,.30,.34,.33,.36,.52);
const float FOR[12]=float[12](.75,.75,1.0,.95,1.15,1.25,1.2,.55,.55,1.0,1.0,1.0);
const mat2 GIR=mat2(.7986,.6018,-.6018,.7986);
void amostra(int i,vec2 p,vec2 dx,vec2 dy,float m,out vec4 c,out vec3 n){float s=ESC[i],l=float(i);c=vec4(0);n=vec3(0);
#if DUPLA
if(m<.98){vec4 a=textureGrad(tCor,vec3(p*s,l),dx*s,dy*s);vec3 b=textureGrad(tRel,vec3(p*s,l),dx*s,dy*s).xyz;b.xy=b.xy*2.-1.;c+=a*(1.-m);n+=b*(1.-m);}
if(m>.02){float s2=s*.29;mat2 G=GIR*s2;vec2 q=G*p+.37;vec4 a=textureGrad(tCor,vec3(q,l),G*dx,G*dy);vec3 b=textureGrad(tRel,vec3(q,l),G*dx,G*dy).xyz;b.xy=(b.xy*2.-1.)*vec2(1,-1)*GIR*vec2(1,-1);c+=a*m;n+=b*m;}
#else
float s2=m>.5?s*.29:s;c=textureGrad(tCor,vec3(p*s2,l),dx*s2,dy*s2);n=textureGrad(tRel,vec3(p*s2,l),dx*s2,dy*s2).xyz;n.xy=n.xy*2.-1.;
#endif
}
`;
const FRAG_COR = `
vec2 uM=(vP.xz+2048.)/4096.;uM.y=min(uM.y,.9994);float dist=distance(vP,cameraPosition);vec4 nm=texture2D(tNor,uM+.5/2048.);vec2 nx=nm.xy*2.-1.;
vec4 r0=texture2D(tRui,vP.xz/256.+.5/256.),r1=texture2D(tRui,vP.xz/41.),r2=texture2D(tRui,vP.xz/610.),r3=texture2D(tRui,vP.zx/9.3);
vec3 N0=normalize(vec3(nx.x,sqrt(max(.01,1.-dot(nx,nx))),nx.y));N0=normalize(N0-vec3(r0.r-.5,0.,r0.g-.5)*2.*1.42*nm.a*vec3(1,0,1));
vec2 uS=uM+.5/1024.+(vec2(r1.b,r3.a)-.5)*.0016+(vec2(r3.b,r1.a)-.5)*.0007;vec4 s0=texture(tMis,vec3(uS,0.)),s1=texture(tMis,vec3(uS,1.)),s2=texture(tMis,vec3(uS,2.)),s3=texture(tMis,vec3(uM+.5/1024.,3.));
float w[12];w[0]=s0.r;w[1]=s0.g;w[2]=s0.b;w[3]=s0.a;w[4]=s1.r;w[5]=s1.g;w[6]=s1.b;w[7]=s1.a;w[8]=s2.r;w[9]=s2.g;w[10]=s2.b;w[11]=s2.a;
float es=smoothstep(.25,.7,nm.b+(r3.b-.5)*.5);w[3]=max(w[3],es*.9*(1.-w[8]));
vec3 dX=dFdx(vP),dY=dFdy(vP);vec4 tom=texture2D(tTom,uM);float md=clamp(smoothstep(9.,70.,dist)*.85+smoothstep(.42,.72,r1.b*.6+r2.a*.4)*.4*step(.5,float(DUPLA)),0.,1.),mr=smoothstep(16.,120.,dist)*.8+.2;
vec3 cs=vec3(0),ps=vec3(0);float ts=0.,rs=0.,hS=0.;vec3 aN=abs(N0);vec3 bp=pow(aN,vec3(5.));bp/=bp.x+bp.y+bp.z;
for(int i=0;i<12;i++){float wi=w[i];if(wi<.03)continue;vec4 c=vec4(0);vec3 n;vec3 pe=vec3(0);float ru=0.;
 if(i>=4&&i<=6){vec4 a;
  if(bp.y>.12){amostra(i,vP.xz,dX.xz,dY.xz,mr,a,n);c+=a*bp.y;ru+=n.z*bp.y;pe+=vec3(n.x,0.,-n.y)*bp.y;}
  if(bp.x>.12){amostra(i,vec2(vP.z,-vP.y),vec2(dX.z,-dX.y),vec2(dY.z,-dY.y),mr,a,n);c+=a*bp.x;ru+=n.z*bp.x;pe+=vec3(0.,n.y,n.x)*bp.x;}
  if(bp.z>.12){amostra(i,vec2(vP.x,-vP.y),vec2(dX.x,-dX.y),vec2(dY.x,-dY.y),mr,a,n);c+=a*bp.z;ru+=n.z*bp.z;pe+=vec3(n.x,n.y,0.)*bp.z;}
  float tb=(bp.x>.12?bp.x:0.)+(bp.y>.12?bp.y:0.)+(bp.z>.12?bp.z:0.);c/=tb;ru/=tb;pe/=tb;float lg=smoothstep(70.,520.,dist)*.8;c.rgb=mix(c.rgb,textureLod(tCor,vec3(.5,.5,float(i)),9.).rgb*(.62+.76*(r1.b*.6+r2.a*.4)),lg);pe*=1.-lg*.55;
 }else{amostra(i,vP.xz,dX.xz,dY.xz,md,c,n);pe=vec3(n.x,0.,-n.y);ru=n.z;}
 float g=pow(wi,1.4)*exp2(clamp(c.a-.5,-.5,.5)*7.*(1.-smoothstep(60.,400.,dist)*.8));
 if(i<=1){float v=r2.b*.6+r1.a*.4;c.rgb*=mix(vec3(.70,.84,.66),vec3(1.30,1.10,.80),smoothstep(.25,.75,v));}
 if(i==4)c.rgb*=mix(vec3(.82,.84,.88),vec3(1.12,1.04,.94),r1.b);
 if(i==5)c.rgb=mix(c.rgb,vec3(dot(c.rgb,vec3(.33)))*vec3(1.25,1.02,.8),.42)*(.86+.3*sin(vP.y*.42+r1.b*5.+r2.a*7.)*.5+.14);
 if(i==8){float ds=1.-smoothstep(12.,46.,dist);if(ds>0.){float f=dot(vP.xz,vec2(.83,.56))*19.+(r3.b-.5)*15.+(r1.a-.5)*34.;pe.xz+=vec2(.83,.56)*(cos(f)+.35*cos(2.*f+.6))*.27*ds*(1.-s3.b)*smoothstep(.2,.5,r1.b+r3.a*.3);}c.rgb*=mix(vec3(.9,.86,.82),vec3(1.08,1.05,1.),r1.a);}
 cs+=c.rgb*g;ps+=pe*FOR[i]*g;rs+=mix(ru,.92,i==7?.0:.45)*g;hS+=c.a*g;ts+=g;}
cs/=ts;ps/=ts;rs/=ts;hS/=ts;
float mac=r2.b*.45+r2.a*.2+r1.b*.35;cs*=mix(1.,.72+.56*mac,.8)*tom.rgb*1.4167;cs*=mix(1.,.72,smoothstep(.35,.8,s3.g)*(1.-w[7])*.6);
// copas ao longe na floresta, onde as árvores já não são desenhadas
float cp=tom.a*smoothstep(uArv*.75,uArv*1.15,dist)*(1.-w[4]-w[5]-w[6])*(1.-es)*step(.5,1.-s3.b);if(cp>0.){float t=texture2D(tRui,vP.xz/57.).b;cs=mix(cs,mix(vec3(.018,.030,.012),vec3(.062,.082,.032),smoothstep(.3,.72,t)),clamp(cp*1.1,0.,.9));}
// neve do clima, umidade e chuva
if(uNeve>0.){float k=smoothstep(.75,.35,1.-N0.y+.4*(1.-uNeve)+(r3.b-.5)*.3)*uNeve;cs=mix(cs,vec3(.78,.82,.88),k);rs=mix(rs,.7,k);}
float um=s3.b;if(vP.z>1400.&&vP.y<3.){um=max(um,1.-smoothstep(.15,1.05,vP.y+(r1.a-.5)*.6));}um=clamp(max(um,uChuva*.75*N0.y),0.,1.)*(1.-w[7]*.7);
cs*=mix(1.,.5,um);rs=mix(rs,mix(.42,.16,smoothstep(.62,.3,hS)*max(uChuva,w[9]+w[3])),um);
if(vP.y<0.)cs*=mix(1.,.6,smoothstep(0.,-4.,vP.y));
diffuseColor.rgb=cs;gR=clamp(rs,.12,1.);float dn=1.-smoothstep(250.,1400.,dist)*.6;gN=normalize(N0+ps*dn*mix(1.,.6,um));gAO=mix(.35,1.,s3.r)*mix(.62,1.,smoothstep(.1,.6,hS));
gE=vec3(0);if(s3.a>.02){float r=smoothstep(.45,.12,hS+(1.-s3.a)*.7);gE=vec3(1.9,.34,.035)*r*r*2.2+vec3(.16,.03,.005)*s3.a*s3.a;}
gSol=texture2D(tSol,uM+.5/512.).r;`;
