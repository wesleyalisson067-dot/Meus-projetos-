// Banco de clipes: lê assets/anim/anim.bin.gz (gerado por ferramentas/anim_gerar.py) e amostra poses sem alocar.
import { gz } from './corpo.js';
export const NB = 22; // pelvis spine1-3 neck head | l: clav up low hand | r | l: thigh calf foot ball | r
export const O = { pelvis: 0, s1: 1, s2: 2, s3: 3, neck: 4, head: 5, cl: 6, ul: 7, ll: 8, hl: 9, cr: 10, ur: 11, lr: 12, hr: 13, tl: 14, kl: 15, fl: 16, bl: 17, tr: 18, kr: 19, fr: 20, br: 21 };
export const PAI = [-1, 0, 1, 2, 3, 4, 3, 6, 7, 8, 3, 10, 11, 12, 0, 14, 15, 16, 0, 18, 19, 20];
export class Pose {
  constructor() { this.q = new Float64Array(NB * 4); this.p = new Float64Array(3); this.w = 0; }
  zerar() { this.q.fill(0); this.p.fill(0); this.w = 0; return this; }
  copiar(a) { this.q.set(a.q); this.p.set(a.p); this.w = a.w; return this; }
  // soma ponderada com correção de hemisfério; depois normalizar()
  somar(a, w) {
    const q = this.q, b = a.q; if (w <= 0) return this;
    for (let i = 0; i < NB * 4; i += 4) { const s = q[i] * b[i] + q[i + 1] * b[i + 1] + q[i + 2] * b[i + 2] + q[i + 3] * b[i + 3] < 0 ? -w : w; q[i] += b[i] * s; q[i + 1] += b[i + 1] * s; q[i + 2] += b[i + 2] * s; q[i + 3] += b[i + 3] * s; }
    for (let k = 0; k < 3; k++)this.p[k] += a.p[k] * w; this.w += w; return this;
  }
  normalizar() { const q = this.q; for (let i = 0; i < NB * 4; i += 4) { const l = 1 / (Math.hypot(q[i], q[i + 1], q[i + 2], q[i + 3]) || 1); q[i] *= l; q[i + 1] *= l; q[i + 2] *= l; q[i + 3] *= l; } if (this.w > 0) for (let k = 0; k < 3; k++)this.p[k] /= this.w; this.w = 1; return this; }
  // mistura b por cima com máscara por osso (Float32Array NB) vezes w; pm = peso da posição do quadril
  sobre(b, m, w, pm = 0) { const q = this.q, c = b.q; for (let i = 0, j = 0; i < NB * 4; i += 4, j++) { const k = m[j] * w; if (k <= 0) continue; const s = q[i] * c[i] + q[i + 1] * c[i + 1] + q[i + 2] * c[i + 2] + q[i + 3] * c[i + 3] < 0 ? -k : k, h = 1 - k; let x = q[i] * h + c[i] * s, y = q[i + 1] * h + c[i + 1] * s, z = q[i + 2] * h + c[i + 2] * s, u = q[i + 3] * h + c[i + 3] * s, l = 1 / Math.hypot(x, y, z, u); q[i] = x * l; q[i + 1] = y * l; q[i + 2] = z * l; q[i + 3] = u * l; } if (pm) for (let k = 0; k < 3; k++)this.p[k] += (b.p[k] - this.p[k]) * pm * w; }
}
export class Clipe {
  constructor(nome, h, dado) {
    this.nome = nome; Object.assign(this, { n: h.n, dur: h.d, loop: !!h.l, vel: h.v || [0, 0], pe: h.pe || null, ev: h.e || {}, raiz: !!h.r, meta: h }); const nt = h.t.length, C = nt * 3 + 3 + (h.r ? 3 : 0), n = h.n, N = C * n, a = dado.subarray(h.o, h.o + N * 2), X = this.X = new Int16Array(N); this.C = C; // intercalado por quadro
    for (let c = 0; c < C; c++) { let s = 0; for (let f = 0; f < n; f++) { const i = c * n + f; s = (s + (a[i] | a[N + i] << 8)) << 16 >> 16; X[f * C + c] = s; } }
    this.t = h.t; this.k = new Float64Array(NB * 4); for (const [i, x, y, z] of h.c) { const a = x / 8191, b = y / 8191, c = z / 8191; this.k.set([a, b, c, Math.sqrt(Math.max(0, 1 - a * a - b * b - c * c))], i * 4); }
    this.velo = Math.hypot(...this.vel); this.passada = this.velo * this.dur;
  }
  // t em segundos (loop dá a volta). r = [x,z,giro] acumulado opcional
  amostrar(t, P, r) {
    const n = this.n, X = this.X, C = this.C, q = P.q; let f = this.loop ? t / this.dur * n : t / this.dur * (n - 1), i, j; if (this.loop) { f = (f % n + n) % n; i = Math.floor(f); if (i >= n) i = 0; j = (i + 1) % n; } else { f = f < 0 ? 0 : f > n - 1 ? n - 1 : f; i = Math.min(Math.floor(f), n - 2); j = i + 1; } f -= Math.floor(i); if (f > 1) f = 1; const g = 1 - f, a = i * C, b = j * C, S = 1 / 8191; q.set(this.k);
    let c = 0; for (const o of this.t) { let x = X[a + c] * S, y = X[a + c + 1] * S, z = X[a + c + 2] * S, w = Math.sqrt(Math.max(0, 1 - x * x - y * y - z * z)), u = X[b + c] * S, v = X[b + c + 1] * S, s = X[b + c + 2] * S, h = Math.sqrt(Math.max(0, 1 - u * u - v * v - s * s)); const k = x * u + y * v + z * s + w * h < 0 ? -f : f; x = x * g + u * k; y = y * g + v * k; z = z * g + s * k; w = w * g + h * k; const l = 1 / Math.hypot(x, y, z, w), d = o * 4; q[d] = x * l; q[d + 1] = y * l; q[d + 2] = z * l; q[d + 3] = w * l; c += 3; }
    for (let k = 0; k < 3; k++, c++)P.p[k] = (X[a + c] * g + X[b + c] * f) / 4000; P.w = 1;
    if (r) if (this.raiz) for (let k = 0; k < 3; k++, c++)r[k] = (X[a + c] * g + X[b + c] * f) / 2000; else r[0] = r[1] = r[2] = 0; return P;
  }
  apoio(p, u) { const v = this.pe?.[p]; if (!v) return false; for (const [a, b] of v) if (u >= a && u < b) return true; return false; }
}
let B = null, pr = null;
export const banco = () => B;
export function carregarBanco(url = new URL('../../assets/anim/anim.bin.gz', import.meta.url).href) {
  return pr ||= gz(url).then(b => { const n = new DataView(b).getUint32(0, true), h = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, n))), d = new Uint8Array(b, 4 + n + (4 - n % 4) % 4); B = { perna: h.perna, pelvis: h.pelvis, c: {} }; for (const k in h.clipes) B.c[k] = new Clipe(k, h.clipes[k], d); return B; });
}
