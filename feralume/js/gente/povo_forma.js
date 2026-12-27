// Formas próprias de cada povo, aplicadas ao corpo antes das juntas (roupa, cabelo e pesos acompanham): orelha longa do elfo, anão atarracado, cernelha do minotauro e do lobo.
import { dados } from './corpo.js';
import { suav } from './povo_pelo.js';
const J = (P, n) => { const D = dados(), l = D.juntas[D.io[n]], o = [0, 0, 0]; for (const i of l) for (let k = 0; k < 3; k++) o[k] += P[i * 3 + k] / l.length; return o; };
let WC; function pesoCabeca() { if (WC) return WC; const D = dados(), s = new Set(['Head', 'jaw', 'eye_l', 'eye_r', 'lid_up_l', 'lid_up_r', 'lid_lo_l', 'lid_lo_r'].map(n => D.io[n])); WC = new Float32Array(D.nv); for (let v = 0; v < D.nv; v++) for (let k = 0; k < 4; k++) if (s.has(D.si[v * 4 + k])) WC[v] += D.sw[v * 4 + k] / 255; return WC; }
let OR; function vertsOrelha() { // vértices que a forma da orelha move, com o peso de cada um
  if (OR) return OR; const D = dados(), m = new Map(); for (const f of ['ear-scale-incr', 'ear-scale-vert-incr']) { const di = D.g('m:' + f), d = D.g('d:' + f), n = di.length; let s = 0, mx = 0; const L = []; for (let i = 0; i < n; i++) { s = (s + di[i]) & 65535; const q = Math.hypot(d[i], d[n + i], d[2 * n + i]); mx = Math.max(mx, q); L.push([s, q]); } for (const [v, q] of L) m.set(v, Math.max(m.get(v) || 0, q / mx)); } return OR = [...m.keys()];
}
/* comp 0..1, abre 0..1. Mexe numa cópia: o cabelo é preso ao corpo original e não pode ir junto com a orelha */
export function orelhaElfo(P, comp, abre) {
  const V = vertsOrelha(), L = .050 + comp * .085; for (const l of [1, -1]) {
    const S = V.filter(v => P[v * 3] * l > 0); let y0 = 9, y1 = -9, zm = 0; for (const v of S) { y0 = Math.min(y0, P[v * 3 + 1]); y1 = Math.max(y1, P[v * 3 + 1]); } const topo = S.filter(v => P[v * 3 + 1] > y1 - .012); for (const v of topo) zm += P[v * 3 + 2] / topo.length; let xm = 0; for (const v of topo) xm += P[v * 3] / topo.length;
    for (const v of S) { const h = (P[v * 3 + 1] - y0) / (y1 - y0), k = suav(.42, 1, h), t = k * k * .55 + k * .45, a = .80 * k; P[v * 3 + 2] += (zm - P[v * 3 + 2]) * a; P[v * 3] += (xm - P[v * 3]) * a * .6; P[v * 3] += l * t * L * (.45 + abre * .7); P[v * 3 + 1] += t * L * (.78 - .2 * abre); P[v * 3 + 2] -= t * L * .50; } }
}
/* largo 0..1: cabeça grande, perna curta e grossa, braço de ferreiro */
export function anao(P, largo) {
  const D = dados(), W = pesoCabeca(), c = J(P, 'Head'), q = J(P, 'thigh_l')[1]; let y0 = 9; for (let i = 0; i < 13380; i++) y0 = Math.min(y0, P[i * 3 + 1]); const kc = 1.20, kp = .80, eixo = {}; for (const s of ['l', 'r']) for (const [a, b] of [['upperarm', 'lowerarm'], ['lowerarm', 'hand'], ['thigh', 'calf'], ['calf', 'foot']]) { const A = J(P, a + '_' + s), B = J(P, b + '_' + s), d = [0, 1, 2].map(k => B[k] - A[k]), n = Math.hypot(...d); eixo[a + '_' + s] = eixo[a + '_twist_' + s] = [A, d.map(x => x / n), a]; }
  const ex = D.ossos.map(o => eixo[o[0]]), mao = D.ossos.map(o => /^(hand|thumb|index|middle|ring|pinky)/.test(o[0]) ? J(P, 'hand' + o[0].slice(-2)) : null), G = { upperarm: .08 + .08 * largo, lowerarm: .15 + .10 * largo, thigh: .05 + .07 * largo, calf: .03 + .05 * largo };
  for (let v = 0; v < D.nv; v++) { const i = v * 3, x = P[i], y = P[i + 1], z = P[i + 2]; let dx = 0, dy = 0, dz = 0; for (let k = 0; k < 4; k++) { const w = D.sw[v * 4 + k] / 255, b = D.si[v * 4 + k]; if (!w) continue; const E = ex[b]; if (E) { const [A, d, n] = E, t = (x - A[0]) * d[0] + (y - A[1]) * d[1] + (z - A[2]) * d[2], g = G[n] * w; dx += (x - A[0] - d[0] * t) * g; dy += (y - A[1] - d[1] * t) * g; dz += (z - A[2] - d[2] * t) * g; } else if (mao[b]) { const m = mao[b], g = .13 * w; dx += (x - m[0]) * g; dy += (y - m[1]) * g; dz += (z - m[2]) * g; } }
    P[i] = x + dx; P[i + 1] = y + dy; P[i + 2] = z + dz; const w = W[v]; if (w) for (let k = 0; k < 3; k++) P[i + k] += (P[i + k] - c[k]) * (kc - 1) * w * (k === 1 ? .92 : 1);
    if (P[i + 1] < q) P[i + 1] = q + (P[i + 1] - q) * kp; }
}
/* massa de touro ou lobo: cernelha alta, trapézio cheio, peito fundo */
export function cernelha(P, { alto = .04, peito = .02, larg = .10 }) {
  const D = dados(), n = J(P, 'neck_01'), s = J(P, 'spine_03'), o = J(P, 'upperarm_l'); for (let v = 0; v < D.nv; v++) { const i = v * 3, x = P[i], y = P[i + 1], z = P[i + 2]; if (y < s[1] - .12 || Math.abs(x) > Math.abs(o[0])) continue; const gx = Math.exp(-((x / larg) ** 2)), gt = Math.exp(-(((Math.abs(x) - .075) / .06) ** 2)), gy = Math.exp(-(((y - n[1] + .035) / .085) ** 2)), tr = z < n[2] + .02 ? suav(n[2] + .02, n[2] - .05, z) : 0; P[i + 2] -= alto * gx * gy * tr; P[i + 1] += alto * .55 * Math.max(gx * .6, gt) * gy * suav(n[2] + .07, n[2] - .02, z); if (peito) P[i + 2] += peito * suav(n[2] + .03, n[2] + .11, z) * Math.exp(-((x / .16) ** 2)) * Math.exp(-(((y - n[1] + .20) / .10) ** 2)); }
}
let MR; function doRosto(g) { if (MR) return MR; const D = dados(), H = new Map(), u = g.attributes.uv.array, k = (a, b) => Math.fround(a) + '_' + Math.fround(b); for (let i = 0; i < D.rv.length; i++) H.set(k(D.uv[i * 2], D.uv[i * 2 + 1]), D.rv[i]); MR = new Int32Array(u.length / 2); for (let i = 0; i < MR.length; i++) MR[i] = H.get(k(u[i * 2], u[i * 2 + 1])) ?? -1; return MR; }
/* leva a orelha comprida para a malha do rosto já pronta */
export function vestirOrelha(p, comp, abre) { const e = p.corpo.p.escala, P = p.corpo.pos.slice(), g = p._gR, m = doRosto(g), a = g.attributes.position.array, S = new Set(vertsOrelha()); for (let i = 0; i < P.length; i++) P[i] /= e; orelhaElfo(P, comp, abre); for (let i = 0; i < m.length; i++) if (m[i] >= 0 && S.has(m[i])) for (let k = 0; k < 3; k++) a[i * 3 + k] += P[m[i] * 3 + k] * e - p.corpo.pos[m[i] * 3 + k]; g.attributes.position.needsUpdate = true; }
/* feição da cabeça de bicho: devolve cópia da peça com malha, dentes, olhos e orelhas remodelados */
export function cabecaBruta(c, id) {
  const [ex, ey, ez] = c.olho, g = (a, s) => Math.exp(-((a / s) ** 2)); let f; if (id === 'minotauro') f = (x, y, z) => { const k = suav(ez - .02, ez + .07, z), y0 = ey - .072, s = g(Math.abs(x) - ex * .92, .024) * g(y - ey - .026, .017) * suav(ez - .05, ez, z); return [x * (1.08 + .20 * k) + Math.sign(x) * .003 * s, y0 + (y - y0) * (1 + .15 * k) - .007 * s, z + .013 * s - .012 * k]; };
  else if (id === 'lupino') f = (x, y, z) => { const k = suav(ez, ez + .06, z), s = g(Math.abs(x) - ex * .8, .018) * g(y - ey - .018, .012) * suav(ez - .04, ez, z); return [x * (1.04 + .06 * k), y - .005 * s, z + .008 * s + .010 * k]; }; else return c;
  const mapa = A => { const B = Float32Array.from(A); for (let i = 0; i < B.length; i += 3) { const q = f(B[i], B[i + 1], B[i + 2]); B[i] = q[0]; B[i + 1] = q[1]; B[i + 2] = q[2]; } return B; }, o = f(ex, ey, ez); return { ...c, rig: mapa(c.rig), dp: mapa(c.dp), olho: [o[0], ey, c.olho[2], c.olho[3]], orelha: f(...c.orelha) };
}
