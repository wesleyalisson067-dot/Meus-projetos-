// Boneco de pano simplificado: pontos de massa com distâncias fixas (Verlet), chão pela Fisica; os ossos seguem os pontos.
import { NB, O, PAI } from './anim_banco.js'; import { mul, invMul, rot, entre, slerp } from './anim_mat.js';
const PT = [O.pelvis, O.s3, O.head, O.ul, O.ll, O.hl, O.ur, O.lr, O.hr, O.tl, O.kl, O.fl, O.tr, O.kr, O.fr], RAIO = [.11, .12, .1, .07, .045, .04, .07, .045, .04, .1, .06, .06, .1, .06, .06], N = PT.length;
const LIG = [[0, 1], [1, 2], [1, 3], [1, 6], [3, 6], [3, 4], [4, 5], [6, 7], [7, 8], [0, 9], [0, 12], [9, 12], [9, 10], [10, 11], [12, 13], [13, 14], [0, 3], [0, 6], [1, 9], [1, 12], [2, 3], [2, 6]], MIN = [[2, 0, .5], [5, 3, .16], [8, 6, .16], [11, 9, .3], [14, 12, .3], [10, 13, .13], [11, 14, .14], [4, 0, .2], [7, 0, .2]], T = new Float64Array(32);
export class Boneco {
  constructor(a, imp, o = {}) { this.a = a; this.imp = imp; this.o = o; this.t = 0; this.p = null; this.par = 0; }
  _iniciar(g) { const r = this.a.rig, P = r.P, m = g.matrixWorld.elements, w = (i, k) => m[k] * P[i * 3] + m[4 + k] * P[i * 3 + 1] + m[8 + k] * P[i * 3 + 2] + m[12 + k]; this.p = new Float64Array(N * 3); PT.forEach((b, i) => { for (let k = 0; k < 3; k++)this.p[i * 3 + k] = w(b, k); }); this.v = new Float64Array(this.p); const I = this.imp || { x: 0, y: 0, z: 0 }, h = 1 / 60; for (let i = 0; i < N; i++) { const f = (i === 1 || i === 2 ? 1.25 : i > 8 ? .55 : 1) * h; this.v[i * 3] -= (I.x || 0) * f; this.v[i * 3 + 1] -= (I.y || 0) * f; this.v[i * 3 + 2] -= (I.z || 0) * f; } this.d = LIG.map(([a, b]) => this._dist(a, b)); this.G0 = new Float64Array(r.G); this.P0 = new Float64Array(P); this.ry = Math.atan2(m[8], m[10]); }
  _dist(a, b) { const p = this.p; return Math.hypot(p[a * 3] - p[b * 3], p[a * 3 + 1] - p[b * 3 + 1], p[a * 3 + 2] - p[b * 3 + 2]); }
  costas() { const G = this.a.rig.G; rot(T, 0, G, O.s3 * 4, 0, 0, 1); return T[1] > 0; }
  get posicao() { return this.p && { x: this.p[0], y: this.p[1], z: this.p[2] }; }
  atualizar(dt, F, g) {
    if (!g) return; g.updateWorldMatrix(true, false); if (!this.p) this._iniciar(g); const p = this.p, v = this.v; this.t += dt; const n = Math.min(4, Math.max(1, Math.round(dt * 60))), h2 = (1 / 60) ** 2 * -11;
    if (this.par < 1.2) for (let s = 0; s < n; s++) {
      let mov = 0; for (let i = 0; i < N; i++) for (let k = 0; k < 3; k++) { const j = i * 3 + k, x = p[j]; let d = (x - v[j]) * .985; v[j] = x; p[j] = x + d + (k === 1 ? h2 : 0); mov = Math.max(mov, Math.abs(d)); }
      for (let it = 0; it < 8; it++) {
        LIG.forEach(([a, b], q) => this._lig(a, b, this.d[q], .5)); for (const [a, b, m] of MIN) if (this._dist(a, b) < m) this._lig(a, b, m, .35);
        // joelho e cotovelo não invertem: joelho à frente do meio da perna em relação ao quadril
        this._frente(); for (let i = 0; i < N; i++) { const j = i * 3, c = F ? F.chao(p[j], p[j + 2], p[j + 1] + .35, .1, .02).y : 0, r = RAIO[i]; if (p[j + 1] < c + r) { p[j + 1] = c + r; const at = .45; v[j] += (p[j] - v[j]) * at / 8 * 3; v[j + 2] += (p[j + 2] - v[j + 2]) * at / 8 * 3; } }
      } if (this.t > .5) this.par = mov < .004 ? this.par + 1 / 60 : 0;
    }
    this._ossos(g);
  }
  _lig(a, b, d, k) { const p = this.p, x = p[b * 3] - p[a * 3], y = p[b * 3 + 1] - p[a * 3 + 1], z = p[b * 3 + 2] - p[a * 3 + 2], l = Math.hypot(x, y, z) || 1e-5, f = (l - d) / l * k; p[a * 3] += x * f; p[a * 3 + 1] += y * f; p[a * 3 + 2] += z * f; p[b * 3] -= x * f; p[b * 3 + 1] -= y * f; p[b * 3 + 2] -= z * f; }
  _eixos() { const p = this.p, q = (a, b, k) => p[a * 3 + k] - p[b * 3 + k], u = [q(1, 0, 0), q(1, 0, 1), q(1, 0, 2)], x = [q(9, 12, 0), q(9, 12, 1), q(9, 12, 2)], c = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], un = a => { const l = Math.hypot(...a) || 1; return a.map(v => v / l); }; const X = un(x), Z = un(c(X, un(u))); return { X, Z, Y: c(Z, X) }; }
  _frente() { const { Z } = this._eixos(), p = this.p; for (const [a, b, c, s] of [[9, 10, 11, 1], [12, 13, 14, 1], [3, 4, 5, -1], [6, 7, 8, -1]]) { let d = 0; for (let k = 0; k < 3; k++)d += (p[b * 3 + k] - (p[a * 3 + k] + p[c * 3 + k]) / 2) * Z[k] * s; if (d < .012) for (let k = 0; k < 3; k++) { const f = (.012 - d) * Z[k] * s; p[b * 3 + k] += f * .6; p[a * 3 + k] -= f * .2; p[c * 3 + k] -= f * .2; } } }
  _ossos(g) { // pontos -> rotações globais no espaço do modelo
    const r = this.a.rig, G = r.G, P = r.P, m = g.matrixWorld.elements, L = new Float64Array(N * 3), p = this.p; for (let i = 0; i < N; i++) { const x = p[i * 3] - m[12], y = p[i * 3 + 1] - m[13], z = p[i * 3 + 2] - m[14]; for (let k = 0; k < 3; k++) { const e = k * 4, s = m[e] ** 2 + m[e + 1] ** 2 + m[e + 2] ** 2; L[i * 3 + k] = (x * m[e] + y * m[e + 1] + z * m[e + 2]) / s; } }
    const pg = i => [L[i * 3], L[i * 3 + 1], L[i * 3 + 2]], sub = (a, b) => a.map((v, k) => v - b[k]), cr = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], un = a => { const l = Math.hypot(...a) || 1; return a.map(v => v / l); };
    const base = (o, x, y) => { const X = un(x), Z = un(cr(X, un(y))), Y = cr(Z, X), t = X[0] + Y[1] + Z[2]; let q; if (t > 0) { const s = Math.sqrt(t + 1) * 2; q = [(Y[2] - Z[1]) / s, (Z[0] - X[2]) / s, (X[1] - Y[0]) / s, s / 4]; } else if (X[0] > Y[1] && X[0] > Z[2]) { const s = Math.sqrt(1 + X[0] - Y[1] - Z[2]) * 2; q = [s / 4, (Y[0] + X[1]) / s, (Z[0] + X[2]) / s, (Y[2] - Z[1]) / s]; } else if (Y[1] > Z[2]) { const s = Math.sqrt(1 + Y[1] - X[0] - Z[2]) * 2; q = [(Y[0] + X[1]) / s, s / 4, (Z[1] + Y[2]) / s, (Z[0] - X[2]) / s]; } else { const s = Math.sqrt(1 + Z[2] - X[0] - Y[1]) * 2; q = [(Z[0] + X[2]) / s, (Z[1] + Y[2]) / s, s / 4, (X[1] - Y[0]) / s]; } G.set(q, o * 4); };
    base(0, sub(pg(9), pg(12)), sub(pg(1), pg(0))); base(3, sub(pg(3), pg(6)), sub(pg(1), pg(0))); slerp(G, 4, G, 0, G, 12, .33); slerp(G, 8, G, 0, G, 12, .67); P.set(pg(0), 0); for (const i of [1, 2, 3]) r.refazer(i); for (const i of [O.neck, O.cl, O.cr]) { G.copyWithin(i * 4, 12, 16); r.refazer(i); }
    const seg = (o, a, b, pai, ref) => { const l = r.loc.subarray((o + 1) * 3, (o + 1) * 3 + 3); G.copyWithin(o * 4, pai * 4, pai * 4 + 4); r.refazer(o); rot(T, 0, G, o * 4, l[0], l[1], l[2]); const d = sub(pg(b), pg(a)); entre(T, 4, T[0], T[1], T[2], ...d); mul(G, o * 4, T, 4, G, o * 4); };
    seg(O.neck, 1, 2, 3); G.copyWithin(O.head * 4, O.neck * 4, O.neck * 4 + 4); r.refazer(O.head); seg(O.ul, 3, 4, O.cl); seg(O.ll, 4, 5, O.ul); seg(O.ur, 6, 7, O.cr); seg(O.lr, 7, 8, O.ur); seg(O.tl, 9, 10, 0); seg(O.kl, 10, 11, O.tl); seg(O.tr, 12, 13, 0); seg(O.kr, 13, 14, O.tr); for (const o of [O.hl, O.hr, O.fl, O.bl, O.fr, O.br]) { G.copyWithin(o * 4, PAI[o] * 4, PAI[o] * 4 + 4); if (o === O.fl || o === O.fr) { T[0] = Math.sin(.3); T[1] = T[2] = 0; T[3] = Math.cos(.3); mul(G, o * 4, G, o * 4, T, 0); } r.refazer(o); }
    r.dedos('l', 'relaxada', .1); r.dedos('r', 'relaxada', .1); r.gravar(false);
  }
}
