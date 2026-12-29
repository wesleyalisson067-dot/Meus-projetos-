// Pose em espaço do modelo sobre o esqueleto do jogo: FK, IK de dois ossos, dedos, rosto, torção distribuída.
import { NB, O, PAI } from './anim_banco.js';
import { mul, invMul, rot, rotInv, eixo, entre, slerp, lim, deVetor } from './anim_mat.js';
const NM = ['pelvis', 'spine_01', 'spine_02', 'spine_03', 'neck_01', 'Head', ...['l', 'r'].flatMap(s => ['clavicle_', 'upperarm_', 'lowerarm_', 'hand_'].map(x => x + s)), ...['l', 'r'].flatMap(s => ['thigh_', 'calf_', 'foot_', 'ball_'].map(x => x + s))];
export const DEDOS = ['thumb', 'index', 'middle', 'ring', 'pinky'];
const T = new Float64Array(64), g2r = Math.PI / 180;
// curvas em graus: polegar, indicador, médio, anelar, mínimo x 3 juntas; a = abertura lateral
export const MAOS = {
  apoiada: { c: [2, 6, 6, 12, 16, 10, 14, 18, 11, 16, 20, 12, 18, 22, 13], a: 5 },
  relaxada: { c: [6, 8, 8, 14, 20, 10, 20, 26, 14, 26, 31, 17, 30, 34, 19], a: 0 }, aberta: { c: [-6, 2, 2, 2, 4, 2, 2, 4, 2, 2, 5, 3, 3, 6, 4], a: 5 }, espalmada: { c: [-14, -4, 0, -6, 2, 0, -6, 2, 0, -5, 2, 0, -4, 3, 0], a: 9 },
  punho: { c: [26, 34, 30, 74, 92, 58, 80, 95, 60, 84, 95, 60, 84, 92, 58], a: -2 }, pega: { c: [24, 28, 22, 52, 78, 40, 60, 80, 42, 66, 80, 42, 70, 78, 42], a: -1 }, pegaLeve: { c: [16, 18, 14, 38, 58, 30, 46, 62, 32, 54, 64, 34, 58, 64, 34], a: 0 },
  garra: { c: [4, 26, 20, 12, 52, 38, 14, 54, 40, 16, 54, 40, 18, 52, 38], a: 7 }, apontar: { c: [22, 30, 24, 2, 6, 4, 66, 88, 50, 74, 90, 52, 78, 88, 50], a: 0 }, pinca: { c: [22, 14, 26, 40, 46, 20, 34, 40, 22, 28, 34, 18, 24, 30, 16], a: 2 }, corda: { c: [2, 6, 6, 34, 72, 22, 38, 74, 24, 40, 72, 24, 66, 80, 40], a: -1 }, magia: { c: [-4, 10, 8, 4, 16, 10, 12, 22, 14, 18, 26, 16, 8, 18, 12], a: 8 },
};
export class Rig {
  constructor(esq) { this.G = new Float64Array(NB * 4); this.P = new Float64Array(NB * 3); this.loc = new Float64Array(NB * 3); this.add = new Float64Array(NB * 4); this.L = new Float64Array(NB * 4); this.nm = NM; this.dedo = { l: new Float64Array(15), r: new Float64Array(15) }; this.dedoA = { l: 0, r: 0 }; this.ligar(esq); }
  ligar(esq) {
    this.esq = esq; this.corpo = esq.corpo; this.b = NM.map(n => esq.o[n]); const J = n => esq.corpo.junta(n), v = (a, b) => [b.x - a.x, b.y - a.y, b.z - a.z], len = v => Math.hypot(...v), un = v => { const l = len(v) || 1; return v.map(x => x / l); }, cx = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
    NM.forEach((n, i) => { const r = esq.repouso[n]; this.loc.set([r.x, r.y, r.z], i * 3); });
    this.l = {}; for (const s of ['l', 'r']) { this.l['coxa' + s] = len(v(J('thigh_' + s), J('calf_' + s))); this.l['canela' + s] = len(v(J('calf_' + s), J('foot_' + s))); this.l['braco' + s] = len(v(J('upperarm_' + s), J('lowerarm_' + s))); this.l['ante' + s] = len(v(J('lowerarm_' + s), J('hand_' + s))); }
    this.perna = this.l.coxal + this.l.canelal; this.yTorn = J('foot_l').y; this.yBola = J('ball_l').y; this.altura = esq.corpo.alt || 1.75; this.quadril = Math.abs(J('thigh_l').x);
    // mãos: normal da palma, eixo da pega e eixos dos dedos
    this.mao = {}; for (const s of ['l', 'r']) {
      const h = J('hand_' + s), i1 = J('index_01_' + s), p1 = J('pinky_01_' + s), m1 = J('middle_01_' + s); let n = un(cx(v(h, i1), v(h, p1))); const dm = un(v(h, m1)); { const d3 = v(J('middle_01_' + s), J('middle_03_' + s)); if (n[0] * d3[0] + n[1] * d3[1] + n[2] * d3[2] < 0) n = n.map(x => -x); }
      const ex = []; for (const f of DEDOS) for (let k = 1; k <= 3; k++) { const a = J(`${f}_0${k}_${s}`), b = k < 3 ? J(`${f}_0${k + 1}_${s}`) : null, d = b ? un(v(a, b)) : ex._d; ex._d = d; if (f === 'thumb') { const c = [(i1.x + p1.x) / 2 + n[0] * .045 - a.x, (i1.y + p1.y) / 2 + n[1] * .045 - a.y, (i1.z + p1.z) / 2 + n[2] * .045 - a.z]; ex.push(un(cx(d, un(c)))); } else ex.push(un(cx(d, n))); }
      const e = un(v(p1, i1)), tam = len(v(h, m1)), pos = [0, 1, 2].map(k => dm[k] * tam * .86 + n[k] * tam * .33), ob = DEDOS.flatMap(f => [1, 2, 3].map(k => esq.o[`${f}_0${k}_${s}`]));
      this.mao[s] = { n, dir: dm, eixo: e, pos, ex, ob, tam };
    }
    this.dirB = {}; for (const s of ['l', 'r']) { this.dirB['u' + s] = un(v(J('upperarm_' + s), J('lowerarm_' + s))); this.dirB['l' + s] = un(v(J('lowerarm_' + s), J('hand_' + s))); }
    this.extra = {}; for (const n of ['jaw', 'eye_l', 'eye_r', 'lid_up_l', 'lid_up_r', 'lid_lo_l', 'lid_lo_r', 'upperarm_twist_l', 'upperarm_twist_r', 'lowerarm_twist_l', 'lowerarm_twist_r']) this.extra[n] = esq.o[n];
    this.limparAdd();
  }
  limparAdd() { const a = this.add; a.fill(0); for (let i = 3; i < NB * 4; i += 4)a[i] = 1; }
  // soma rotação em espaço do modelo ao osso (os filhos acompanham)
  girar(o, x, y, z) { deVetor(T, 60, x, y, z); mul(this.add, o * 4, T, 60, this.add, o * 4); }
  fk(pose, px, py, pz) {
    const { G, P, loc, add } = this, q = pose.q; for (let i = 0; i < NB; i++) { const a = PAI[i], k = i * 4; if (a < 0) { mul(G, k, add, k, q, k); P[0] = px; P[1] = py; P[2] = pz; } else { mul(T, 0, G, a * 4, q, k); mul(G, k, add, k, T, 0); rot(P, i * 3, G, a * 4, loc[i * 3], loc[i * 3 + 1], loc[i * 3 + 2]); for (let c = 0; c < 3; c++)P[i * 3 + c] += P[a * 3 + c]; } }
  }
  refazer(o) { const { G, P, loc } = this, a = PAI[o]; rot(P, o * 3, G, a * 4, loc[o * 3], loc[o * 3 + 1], loc[o * 3 + 2]); for (let c = 0; c < 3; c++)P[o * 3 + c] += P[a * 3 + c]; }
  /* IK de dois ossos: a=raiz (coxa/braço), b=a+1, c=a+2 vai a (x,y,z). polo soma ao plano atual do joelho/cotovelo. w peso */
  ik(a, x, y, z, w = 1, polo = null, kp = .08, gc = null) {
    const { G, P, loc } = this, b = a + 1, c = a + 2, A = a * 3, B = b * 3, D = c * 3; if (w <= 0) return; if (w < 1) { x = P[D] + (x - P[D]) * w; y = P[D + 1] + (y - P[D + 1]) * w; z = P[D + 2] + (z - P[D + 2]) * w; }
    const l1 = Math.hypot(loc[B], loc[B + 1], loc[B + 2]), l2 = Math.hypot(loc[D], loc[D + 1], loc[D + 2]), M = l1 + l2; let dx = x - P[A], dy = y - P[A + 1], dz = z - P[A + 2], L = Math.hypot(dx, dy, dz) || 1e-5; const pe = c === O.fl || c === O.fr, ini = M * (pe ? .985 : .965), fo = M * (pe ? .013 : .033); let N = L > ini ? ini + fo * (1 - Math.exp(-(L - ini) / fo)) : L; N = Math.max(N, Math.abs(l1 - l2) + .03); dx /= L; dy /= L; dz /= L;
    let mx = P[B] - (P[A] + P[D]) / 2, my = P[B + 1] - (P[A + 1] + P[D + 1]) / 2, mz = P[B + 2] - (P[A + 2] + P[D + 2]) / 2; if (polo) { mx = mx * (1 - kp) + polo[0] * kp; my = my * (1 - kp) + polo[1] * kp; mz = mz * (1 - kp) + polo[2] * kp; } let k = mx * dx + my * dy + mz * dz; mx -= k * dx; my -= k * dy; mz -= k * dz; k = 1 / (Math.hypot(mx, my, mz) || 1e-6); mx *= k; my *= k; mz *= k;
    const u = (l1 * l1 - l2 * l2 + N * N) / (2 * N), h = Math.sqrt(Math.max(0, l1 * l1 - u * u)), bx = P[A] + dx * u + mx * h, by = P[A + 1] + dy * u + my * h, bz = P[A + 2] + dz * u + mz * h, ex = P[A] + dx * N, ey = P[A + 1] + dy * N, ez = P[A + 2] + dz * N;
    entre(T, 0, P[B] - P[A], P[B + 1] - P[A + 1], P[B + 2] - P[A + 2], bx - P[A], by - P[A + 1], bz - P[A + 2]); mul(G, a * 4, T, 0, G, a * 4); mul(G, b * 4, T, 0, G, b * 4);
    rot(T, 8, G, b * 4, loc[D], loc[D + 1], loc[D + 2]); entre(T, 4, T[8], T[9], T[10], ex - bx, ey - by, ez - bz); mul(G, b * 4, T, 4, G, b * 4); P[B] = bx; P[B + 1] = by; P[B + 2] = bz; P[D] = ex; P[D + 1] = ey; P[D + 2] = ez;
    if (!gc) { /* mantém rotação global da ponta */ } if (c === O.fl || c === O.fr) this.refazer(c + 1);
  }
  // ponto da pega (palma) e eixo da arma em espaço do modelo
  pegaPos(s, o, oi) { const h = s === 'l' ? O.hl : O.hr, m = this.mao[s]; rot(o, oi, this.G, h * 4, m.pos[0], m.pos[1], m.pos[2]); for (let c = 0; c < 3; c++)o[oi + c] += this.P[h * 3 + c]; }
  pegaEixo(s, o, oi) { const h = s === 'l' ? O.hl : O.hr, e = this.mao[s].eixo; rot(o, oi, this.G, h * 4, e[0], e[1], e[2]); }
  dedos(s, nome, k) { const m = MAOS[nome] || MAOS.relaxada, d = this.dedo[s]; for (let i = 0; i < 15; i++)d[i] += (m.c[i] - d[i]) * k; this.dedoA[s] += (m.a - this.dedoA[s]) * k; }
  /* ombro de verdade: acima de ~50 graus a clavícula sobe junto com o braço (um terço do caminho) e a mão fica onde estava.
     Sem isto o braço erguido dobra só na junta e afunda o deltoide. */
  _claviculas() {
    const { G, P, loc } = this; for (const s of ['l', 'r']) {
      const c = s === 'l' ? O.cl : O.cr, u = c + 1, f = c + 2, h = c + 3, lado = s === 'l' ? 1 : -1, S = O.s3 * 4; rotInv(T, 40, G, S, P[f * 3] - P[u * 3], P[f * 3 + 1] - P[u * 3 + 1], P[f * 3 + 2] - P[u * 3 + 2]); const L = Math.hypot(T[40], T[41], T[42]) || 1, alto = Math.asin(lim(T[41] / L, -1, 1)); // -90 caído, 0 na horizontal
      rotInv(T, 44, G, S, P[u * 3] - P[c * 3], P[u * 3 + 1] - P[c * 3 + 1], P[u * 3 + 2] - P[c * 3 + 2]); const r = loc, ja = Math.atan2(T[45], Math.hypot(T[44], T[46])) - Math.atan2(r[u * 3 + 1], Math.hypot(r[u * 3], r[u * 3 + 2])); const t = lim((alto + .7) / 2.1, 0, 1), quer = t * t * (3 - 2 * t) * .62 - Math.max(0, ja); if (quer < .01) continue;
      const hx = P[h * 3], hy = P[h * 3 + 1], hz = P[h * 3 + 2]; rot(T, 40, G, S, 0, 0, lado); eixo(T, 48, T[40], T[41], T[42], quer); mul(G, c * 4, T, 48, G, c * 4); const ex = P[f * 3] - P[u * 3], ey = P[f * 3 + 1] - P[u * 3 + 1], ez = P[f * 3 + 2] - P[u * 3 + 2]; this.refazer(u); P[f * 3] = P[u * 3] + ex; P[f * 3 + 1] = P[u * 3 + 1] + ey; P[f * 3 + 2] = P[u * 3 + 2] + ez; this.refazer(h); this.ik(u, hx, hy, hz);
    }
  }
  /* grava nos ossos do Three. cima=true não mexe em quadril e pernas */
  gravar(cima, rosto, vivo = 0) {
    const { G, P, L, b } = this; this._claviculas(); for (let i = cima ? 1 : 0; i < NB; i++) { if (cima && i >= O.tl) break; const a = PAI[i]; if (a < 0) L.set(G.subarray(0, 4), 0); else invMul(L, i * 4, G, a * 4, G, i * 4); }
    // distribui a torção do braço e do antebraço
    for (const s of ['l', 'r']) {
      const u = s === 'l' ? O.ul : O.ur, f = u + 1, h = u + 2, du = this.dirB['u' + s], dl = this.dirB['l' + s], E = this.extra;
      let tw = 2 * Math.atan2(L[u * 4] * du[0] + L[u * 4 + 1] * du[1] + L[u * 4 + 2] * du[2], L[u * 4 + 3]); tw = tw > Math.PI ? tw - 2 * Math.PI : tw < -Math.PI ? tw + 2 * Math.PI : tw; tw = lim(tw, -2.4, 2.4); eixo(T, 0, du[0], du[1], du[2], -tw * .5); mul(L, u * 4, L, u * 4, T, 0); eixo(T, 0, du[0], du[1], du[2], tw * .5); mul(L, f * 4, T, 0, L, f * 4); E['upperarm_twist_' + s].quaternion.set(0, 0, 0, 1).set(du[0] * Math.sin(tw * .2), du[1] * Math.sin(tw * .2), du[2] * Math.sin(tw * .2), Math.cos(tw * .2));
      let th = 2 * Math.atan2(L[h * 4] * dl[0] + L[h * 4 + 1] * dl[1] + L[h * 4 + 2] * dl[2], L[h * 4 + 3]); th = th > Math.PI ? th - 2 * Math.PI : th < -Math.PI ? th + 2 * Math.PI : th; const a = lim(th, -2, 2) * .3; E['lowerarm_twist_' + s].quaternion.set(dl[0] * Math.sin(a), dl[1] * Math.sin(a), dl[2] * Math.sin(a), Math.cos(a));
    }
    for (let i = cima ? 1 : 0; i < NB; i++) { if (cima && i >= O.tl) break; b[i].quaternion.set(L[i * 4], L[i * 4 + 1], L[i * 4 + 2], L[i * 4 + 3]); } if (!cima) b[0].position.set(P[0], P[1], P[2]);
    for (const s of ['l', 'r']) { const m = this.mao[s], d = this.dedo[s], A = this.dedoA[s] * g2r * (s === 'l' ? 1 : 1); for (let f = 0; f < 5; f++)for (let k = 0; k < 3; k++) { const i = f * 3 + k, e = m.ex[i], q = m.ob[i].quaternion; let an = d[i] * g2r; if (vivo) an += Math.sin(vivo * (.7 + f * .13) + f * 1.7 + (s === 'l' ? 0 : 2)) * .025; const sn = Math.sin(an / 2); q.set(e[0] * sn, e[1] * sn, e[2] * sn, Math.cos(an / 2)); if (k === 0 && f > 0 && A) { eixo(T, 0, m.n[0], m.n[1], m.n[2], A * (f - 2.5) * (s === 'l' ? 1 : -1) * .8); T[4] = q.x; T[5] = q.y; T[6] = q.z; T[7] = q.w; mul(T, 8, T, 0, T, 4); q.set(T[8], T[9], T[10], T[11]); } } }
  }
}
