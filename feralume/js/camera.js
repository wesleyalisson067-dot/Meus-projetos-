// Câmera em terceira pessoa. LÍDER: J.camera3 = new CameraJogador(J); a cada quadro, depois do jogador: J.camera3.atualizar(dtReal, controles).
// controles.cam {dx,dy} em radianos (dx+ direita, dy+ baixo; pixels só se cam.px) e zoom -1..1. yaw = para onde ela olha (sin,cos). Modos automáticos pelo estado do jogador.
// Extras: dialogo(a,b) / fimDialogo(), finalizar(vitima,seg), tremer(k), olharPara(pos,seg), alvoMira(out) (ponto do mundo sob a mira), opcoes{sens,inverterY,semTremor,autoSegue,ombro:±1}.
import * as THREE from 'three';
import { dang } from './combate.js';
import { livreDeTroncos, foraDeTroncos } from './mundo/troncos.js';
const cl = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x, am = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
// dist, ombro (lado), alt (altura do pivô como fração do corpo), fov
const M = {
  explorar: [3.7, .34, .86, 58], correr: [4.5, .2, .84, 64], furtivo: [2.7, .52, .62, 53], combate: [4.3, .42, .84, 60], mira: [1.55, .56, .93, 46], escalar: [4.6, .1, .78, 60], alto: [5.4, 0, .75, 63], queda: [5, 0, .7, 68],
  montado: [6, .25, 1.15, 63], galope: [7, 0, 1.1, 69], voo: [8.5, 0, .9, 70], planar: [6.2, 0, .8, 68], nadar: [4, .15, .95, 60], feno: [4.2, 0, .5, 56], quatro: [4.9, 0, .55, 67], morto: [4.6, 0, .2, 50],
};
const v = new THREE.Vector3(), w = new THREE.Vector3(), d0 = { x: 0, y: 0, z: 0 };
export class CameraJogador {
  constructor(J) {
    this.J = J; J.camera3 = this; this.yaw = 0; this.pitch = -.16; this.piv = new THREE.Vector3(); this.pv = new THREE.Vector3(); this.pos = new THREE.Vector3(); this.dir = new THREE.Vector3(0, 0, 1); this.p = [...M.explorar]; this.dist = 3.7; this.trauma = 0; this.t = 0; this.semToque = 9; this.novo = true; this.cena = null; this.modo = 'explorar'; this.lado = 1;
    this.opcoes = { sens: .0042, inverterY: false, semTremor: false, autoSegue: true, ombro: 1, afastar: 1 };
  }
  tremer(k) { if (!this.opcoes.semTremor) this.trauma = Math.min(1, this.trauma + k); }
  dialogo(a, b) { this.cena = { tipo: 'dialogo', a, b, t: 0, lado: 1 }; }
  fimDialogo() { this.cena = null; }
  finalizar(vit, seg = 1.3) { const j = this.J.jogador; if (!j) return; const a = Math.atan2(vit.pos.x - j.pos.x, vit.pos.z - j.pos.z), s = Math.abs(dang(this.yaw, a + 1.15)) < Math.abs(dang(this.yaw, a - 1.15)) ? 1 : -1; this.cena = { tipo: 'final', b: vit, t: 0, dur: seg, yaw: a + s * 1.05, s }; }
  olharPara(pos, seg = 1.5) { this.cena = { tipo: 'olhar', pos, t: 0, dur: seg }; }
  escolher(j) {
    const e = j.estado; if (!j.vivo) return 'morto'; if (j.mirando) return 'mira'; if (e === 'montado') return j.montaria?.voando ? 'voo' : j.velH > 6.5 ? 'galope' : 'montado'; if (e === 'planar') return 'planar'; if (e === 'nadar') return 'nadar'; if (e === 'feno') return 'feno';
    if (e === 'escalar' || e === 'borda' || e === 'balancar' || (e === 'manobra' && j.parede)) return j.alturaChao > 9 ? 'alto' : 'escalar'; if (e === 'ar' && (j.fe || j.queda > 3.5)) return 'queda'; if (j.travado || j.emCombate) return 'combate'; if (j.agachado) return 'furtivo'; if (j.quadrupede) return 'quatro'; if (j.velH > 5) return 'correr'; return 'explorar';
  }
  atualizar(dt, c) {
    const J = this.J, j = J.jogador, C = J.camera; if (!j) return; dt = Math.min(dt, .1); this.t += dt; const A = j.mover?.altura || j.altura || 1.8, E = Math.max(.8, A / 1.8);
    const o = this.opcoes, mira = j.mirando, k = (c?.cam?.px ? o.sens : 1) * (mira ? .55 : 1), dx = c?.cam?.dx || 0, dy = c?.cam?.dy || 0; if (dx || dy) this.semToque = 0; else this.semToque += dt; if (!this.cena) { this.yaw -= dx * k; this.pitch = cl(this.pitch - dy * k * (o.inverterY ? -1 : 1) * .85, -1.25, 1.05); }
    if (c?.cam?.zoom) o.afastar = cl(o.afastar - c.cam.zoom * dt * 3, .7, 1.5); const m = this.modo = this.escolher(j), al = M[m], vel = m === 'mira' ? 11 : m === 'queda' ? 2.2 : 3.4; for (let i = 0; i < 4; i++) this.p[i] = am(this.p[i], al[i], vel, dt);
    // rumo: alvo travado, parede, queda, ou volta devagar para trás de quem corre
    if (!this.cena) {
      const T = j.travado; if (T && !mira) { const a = Math.atan2(T.pos.x - j.pos.x, T.pos.z - j.pos.z), D = Math.hypot(T.pos.x - j.pos.x, T.pos.z - j.pos.z), df = dang(this.yaw, a), folga = .22; if (Math.abs(df) > folga) this.yaw += (df - Math.sign(df) * folga) * (1 - Math.exp(-dt * cl(D * .9, 1.5, 5))); if (this.semToque > .6) this.pitch = am(this.pitch, -.2 - cl(1.6 / Math.max(D, 1), 0, .25) - cl((j.pos.y - T.pos.y) * .06, -.3, .3), 2, dt); }
      else if ((m === 'escalar' || m === 'alto') && j.parede && this.semToque > 1.2) { const a = Math.atan2(-j.parede.nx, -j.parede.nz), df = dang(this.yaw, a); if (Math.abs(df) > .5) this.yaw += (df - Math.sign(df) * .5) * (1 - Math.exp(-dt * 1.6)); this.pitch = am(this.pitch, j.des.y > .3 ? .18 : -.12, .9, dt); }
      else if (m === 'queda' && this.semToque > .3) this.pitch = am(this.pitch, j.fe ? -.95 : -.5, j.fe ? 3 : 1.8, dt);
      else if (m === 'combate' && this.semToque > 1) this.pitch = am(this.pitch, -.24, 1.4, dt);
      else if (o.autoSegue && this.semToque > 1.1 && j.velH > 2.4 && !j.agachado && !mira) { const df = dang(this.yaw, j.ry), a = Math.abs(df); if (a < 2.5) this.yaw += df * (1 - Math.exp(-dt * .85 * cl(j.velH / 6) * Math.sin(Math.min(a, 1.57)))); this.pitch = am(this.pitch, m === 'voo' || m === 'planar' ? -.24 : -.15 + cl((j.velY || 0) * .02, -.2, .1), .5, dt); }
    }
    // pivô com mola criticamente amortecida; vertical mais mole (degraus e saltos não sacodem)
    v.set(j.pos.x, j.pos.y + A * this.p[2], j.pos.z); if (this.novo || this.piv.distanceToSquared(v) > 400) { this.piv.copy(v); this.pv.set(0, 0, 0); }
    const wx = mira ? 26 : 15, wy = mira ? 24 : j.estado === 'ar' && j.queda < 1.5 ? 4.5 : 9; for (const [e, q] of [['x', wx], ['y', wy], ['z', wx]]) { const D = this.piv[e] - v[e], x = Math.exp(-q * dt), t = (this.pv[e] + q * D) * dt; this.pv[e] = (this.pv[e] - q * t) * x; this.piv[e] = v[e] + (D + t) * x; } const lim = 1.1 * E; if (Math.abs(this.piv.y - v.y) > lim) this.piv.y = v.y + Math.sign(this.piv.y - v.y) * lim;
    let yaw = this.yaw, pit = this.pitch, dist = this.p[0], omb = this.p[1], fov = this.p[3], px = this.piv.x, py = this.piv.y, pz = this.piv.z; const T = j.travado;
    if (T && !this.cena && !mira) { const D = Math.hypot(T.pos.x - j.pos.x, T.pos.z - j.pos.z), q = cl(.28 - D * .02, .08, .28); px += (T.pos.x - px) * q; pz += (T.pos.z - pz) * q; dist += cl(D * .22 + ((T.altura || 1.8) - 1.8) * .7, 0, 4); }
    if (!mira) dist *= (pit < 0 ? 1 + pit * -.12 : 1 - pit * .45) * o.afastar; dist *= E; omb *= E; // de baixo para cima chega mais perto, de cima abre um pouco
    if (this.cena) { const q = this.cena; q.t += dt; const e = cl(q.t / .35) ** 2 * (3 - 2 * cl(q.t / .35));
      if (q.tipo === 'dialogo') { const a = q.a.pos, b = q.b.pos, ang = Math.atan2(b.x - a.x, b.z - a.z), D = Math.hypot(b.x - a.x, b.z - a.z); yaw = ang + .42 * q.lado; pit = -.06; px = a.x + (b.x - a.x) * .5; pz = a.z + (b.z - a.z) * .5; py = am(this.piv.y, (a.y + b.y) / 2 + 1.5 * E, 99, dt); dist = D * .5 + 1.25; omb = -.12 * q.lado; fov = 38; }
      else if (q.tipo === 'final') { yaw = q.yaw + q.s * q.t * .16; pit = -.1; px = (j.pos.x + q.b.pos.x) / 2; pz = (j.pos.z + q.b.pos.z) / 2; py = j.pos.y + 1.15 * E; dist = 2.7 * E; omb = 0; fov = 46; if (q.t > q.dur || !j.vivo) { this.cena = null; } }
      else if (q.tipo === 'olhar') { this.yaw += dang(this.yaw, Math.atan2(q.pos.x - j.pos.x, q.pos.z - j.pos.z)) * (1 - Math.exp(-4 * dt)); yaw = this.yaw; if (q.t > q.dur) this.cena = null; }
      const y0 = this._cy ?? this.yaw; this._cy = y0 + dang(y0, yaw) * (1 - Math.exp(-dt * 6)); yaw = this._cy; this._k = e; } else if (this._cy !== undefined) { this._cy += dang(this._cy, this.yaw) * (1 - Math.exp(-dt * 7)); if (Math.abs(dang(this._cy, this.yaw)) < .02) this._cy = undefined; else yaw = this._cy; }
    this.pv2 ||= new THREE.Vector3(px, py, pz); if (this.novo) this.pv2.set(px, py, pz); const kp = this.cena ? 7 : mira ? 60 : 22; this.pv2.x = am(this.pv2.x, px, kp, dt); this.pv2.y = am(this.pv2.y, py, kp, dt); this.pv2.z = am(this.pv2.z, pz, kp, dt); px = this.pv2.x; py = this.pv2.y; pz = this.pv2.z;
    this.lado = am(this.lado, o.ombro * (j.quinaLado ? -j.quinaLado : 1), 5, dt); omb *= this.lado; const cp = Math.cos(pit), fx = Math.sin(yaw) * cp, fy = Math.sin(pit), fz = Math.cos(yaw) * cp, rx = -Math.cos(yaw), rz = Math.sin(yaw), F = J.fisica;
    // ombro encolhe se houver parede ao lado
    if (F && Math.abs(omb) > .03) { const s = Math.sign(omb); d0.x = rx * s; d0.y = 0; d0.z = rz * s; const h = F.raio({ x: px, y: py, z: pz }, d0, Math.abs(omb) + .22, true); if (h) omb = s * Math.max(0, h.dist - .22); } const ox = px + rx * omb, oz = pz + rz * omb;
    // colisão: raio central decide na hora; bigodes laterais só avisam (aproximam aos poucos, antes de tapar)
    let livre = dist, suave = dist; if (F) { const O = { x: ox, y: py, z: oz }, cast = (a, b, L) => { const Y = yaw + a, P = pit + b, q = Math.cos(P); d0.x = -Math.sin(Y) * q; d0.y = -Math.sin(P); d0.z = -Math.cos(Y) * q; return F.raio(O, d0, L); }, h = cast(0, 0, dist + .25); if (h) livre = Math.max(.35, h.dist - .25); for (const [a, b] of [[.2, 0], [-.2, 0], [0, -.14], [.42, 0], [-.42, 0]]) { const q = cast(a, b, dist + .1); if (q) suave = Math.min(suave, Math.max(q.dist, dist * .62)); } }
    d0.x = -fx; d0.y = -fy; d0.z = -fz; livre = Math.max(.35, livreDeTroncos({ x: ox, y: py, z: oz }, d0, livre)); const al2 = Math.min(livre, suave); this.dist = this.novo ? al2 : livre < this.dist - .02 ? am(this.dist, livre, 24, dt) : am(this.dist, al2, al2 < this.dist ? 3.2 : 2.4, dt); if (this.dist > livre + .15) this.dist = livre + .15; const L = this.dist;
    this.pos.set(ox - fx * L, py - fy * L, oz - fz * L); const t = J.terreno || F?.t; if (t) { const y = t.altura(this.pos.x, this.pos.z) + .28; if (this.pos.y < y) this.pos.y = y; }
    foraDeTroncos(this.pos); this.dir.set(fx, fy, fz); this.novo = false; this.perto = L < .9; if (j.pessoa?.g) j.pessoa.g.visible = L > .55; // encostado numa parede ou tronco: some o corpo em vez de tapar a tela
    if (!C) return; C.position.copy(this.pos); C.up.set(0, 1, 0); w.copy(this.pos).add(this.dir); C.lookAt(w); this.trauma = Math.max(0, this.trauma - dt * 1.9); const s = this.trauma * this.trauma; if (s > 1e-4) { const n = (q, f) => Math.sin(this.t * f + q) * .6 + Math.sin(this.t * f * 1.73 + q * 2.1) * .4; C.rotateY(n(1, 31) * s * .035); C.rotateX(n(5, 37) * s * .03); C.rotateZ(n(9, 23) * s * .02); }
    if (Math.abs(C.fov - (this.fov = am(this.fov ?? fov, fov, 4, dt))) > .02) { C.fov = this.fov; C.updateProjectionMatrix(); }
  }
  // ponto do mundo sob o centro da tela (para arco e magia)
  alvoMira(out, max = 90) { const h = this.J.fisica?.raio(this.pos, this.dir, max); return h && h.dist > 1.5 ? out.set(h.x, h.y, h.z) : out.copy(this.pos).addScaledVector(this.dir, max); }
}
