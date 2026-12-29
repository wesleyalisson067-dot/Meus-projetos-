// Aves: bandos que ciscam no chão, levantam voo quando alguém chega perto e circulam no céu. Uma só chamada de desenho.
//   const a = new Aves(J); a.atualizar(dt)
import * as THREE from 'three';
const N = 36, POR = 9, BANDOS = N / POR;
// cor, tamanho (envergadura ~ m), altura de voo, vontade de pousar
const TIPOS = { campina: ['#3a322c', .55, 16, .7], floresta: ['#2b2724', .6, 26, .5], picos: ['#141416', .95, 38, .3], brasas: ['#241a18', 1.6, 48, .1], deserto: ['#5a4634', 1.8, 52, .1], pantano: ['#e6e4dc', 1.3, 14, .6], costa: ['#eceef0', 1.15, 18, .5] };
function corpo() { // frente +z; asa em duas dobras; atributo 'dobra' = distância do ombro (0..1), lado no sinal de x
  const P = [], D = [], T = (a, b, c) => { for (const v of [a, b, c]) { P.push(v[0], v[1], v[2]); D.push(v[3] || 0); } };
  const anel = (z, r, y = 0) => [0, 1, 2, 3, 4, 5].map(i => { const a = i / 6 * 6.283; return [Math.cos(a) * r, Math.sin(a) * r * .9 + y, z]; }), A = [anel(.27, .012, .015), anel(.21, .042, .02), anel(.13, .038, .012), anel(.0, .062), anel(-.14, .04), anel(-.2, .018)];
  for (let i = 0; i < A.length - 1; i++) for (let k = 0; k < 6; k++) { const q = (k + 1) % 6; T(A[i][k], A[i + 1][k], A[i][q]); T(A[i][q], A[i + 1][k], A[i + 1][q]); }
  T([0, .01, -.16], [.07, .005, -.36], [-.07, .005, -.36]);
  for (const s of [-1, 1]) { const o1 = [.03 * s, .02, .1, 0], o2 = [.03 * s, .02, -.08, 0], m1 = [.24 * s, .03, .13, .48], m2 = [.22 * s, .02, -.07, .46], p1 = [.42 * s, .02, .06, .84], p = [.5 * s, .02, -.06, 1]; T(o1, o2, m1); T(m1, o2, m2); T(m1, m2, p1); T(p1, m2, p); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('dobra', new THREE.Float32BufferAttribute(D, 1)); g.computeVertexNormals(); return g;
}
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(0, 0, 0, 'YXZ'), _p = new THREE.Vector3(), _s = new THREE.Vector3();
export class Aves {
  constructor(J) {
    this.J = J; const geo = corpo(); this.asa = new THREE.InstancedBufferAttribute(new Float32Array(N * 2), 2); this.asa.setUsage(THREE.DynamicDrawUsage); geo.setAttribute('asa', this.asa); // x = ângulo, y = aberta 0..1
    const mat = new THREE.MeshStandardMaterial({ roughness: .8, side: THREE.DoubleSide });
    mat.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float dobra; attribute vec2 asa;').replace('#include <begin_vertex>', `vec3 transformed = position;
      if (dobra > 0.) { float l = sign(position.x), a = asa.x * (1. + dobra * .7), x = abs(position.x); transformed = mix(vec3(l * (.05 + x * .06), .035 + .01 * dobra, position.z * .8 - x * .55), vec3(l * x * cos(a), position.y + x * sin(a), position.z), asa.y); }`); };
    mat.customProgramCacheKey = () => 'aves1';
    const m = this.malha = new THREE.InstancedMesh(geo, mat, N); m.frustumCulled = false; m.name = 'aves'; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); J.cena.add(m);
    this.b = Array.from({ length: BANDOS }, (_, i) => ({ i, vivo: false, t: i * 2, aves: Array.from({ length: POR }, () => ({ x: 0, y: 0, z: 0, ry: 0, v: 0, f: Math.random() * 6.28, ox: (Math.random() - .5) * 9, oy: (Math.random() - .5) * 3, oz: (Math.random() - .5) * 9, atraso: Math.random(), esc: .85 + Math.random() * .3 })) }));
    const cor = new THREE.Color('#fff'); for (let i = 0; i < N; i++) m.setColorAt(i, cor);
  }
  por(b, P) {
    const T = this.J.terreno, a = Math.random() * 6.283, r = 45 + Math.random() * 60, x = P.x + Math.sin(a) * r, z = P.z + Math.cos(a) * r, tipo = TIPOS[T.bioma(x, z)] || TIPOS.campina, h = T.altura(x, z), seco = !(T.agua?.(x, z) > h);
    Object.assign(b, { vivo: true, x, z, tipo, chao: seco && Math.random() < tipo[3], t: 0, ang: Math.random() * 6.283, raio: 14 + Math.random() * 16, sent: Math.random() < .5 ? -1 : 1, base: h }); const c = new THREE.Color(tipo[0]);
    b.aves.forEach((v, k) => { v.x = x + v.ox * .6; v.z = z + v.oz * .6; v.y = b.chao ? T.altura(v.x, v.z) : h + tipo[2]; v.ry = Math.random() * 6.283; v.no = b.chao; this.malha.setColorAt(b.i * POR + k, c); }); this.malha.instanceColor.needsUpdate = true;
  }
  atualizar(dt) {
    const { J } = this, P = J.jogador.pos, T = J.terreno, fora = P.x < 2500, noite = J.ceu?.noite || 0; this.malha.visible = fora && !/tempestade|areia/.test(J.ceu?.clima || ''); if (!this.malha.visible) return;
    for (const b of this.b) {
      const D = Math.hypot(b.x - P.x, b.z - P.z); if (!b.vivo || D > 150) this.por(b, P); b.t += dt; const [, tam, alt] = b.tipo;
      if (b.chao) { const espanta = D < 13 || J.feras.some(f => f.vivo && Math.hypot(f.vel.x, f.vel.z) > 4 && Math.hypot(f.pos.x - b.x, f.pos.z - b.z) < 9); if (espanta || b.t > 50 && noite < .6) { b.chao = false; b.t = 0; if (espanta) { b.ang = Math.atan2(b.x - P.x, b.z - P.z) - b.sent * 1.57; J.som?.tocar?.('revoada', { pos: { x: b.x, y: b.base + 1, z: b.z } }); } } }
      else if (b.t > 45 && (b.tipo[3] > .4 || noite > .6)) { const h = T.altura(b.x, b.z); if (!(T.agua?.(b.x, b.z) > h) && D > 25) { b.chao = true; b.t = 0; b.base = h; } }
      b.ang += dt * b.sent * 7 / b.raio; const cx = b.x + Math.sin(b.ang) * b.raio, cz = b.z + Math.cos(b.ang) * b.raio;
      for (let k = 0; k < POR; k++) {
        const v = b.aves[k], i = b.i * POR + k; let ang = 0, aberta = 1, pit = 0, rol = 0; v.f += dt;
        const pousa = b.chao, ax = pousa ? b.x + v.ox * .6 : cx + v.ox * .5, az = pousa ? b.z + v.oz * .6 : cz + v.oz * .5, ch = T.altura(v.x, v.z), ay = pousa ? ch : b.base + alt + v.oy + Math.sin(v.f * .5) * .8;
        if (v.no && !pousa && b.t > v.atraso * .9) v.no = false;
        if (v.no) { // cisca: anda aos pulinhos e bica o chão
          aberta = 0; const c = (v.f * .7 + v.atraso * 5) % 5; if (c < .6) { v.x += Math.sin(v.ry) * dt * .5; v.z += Math.cos(v.ry) * dt * .5; v.y = T.altura(v.x, v.z) + Math.abs(Math.sin(c * 15)) * .04; } else { v.y = T.altura(v.x, v.z); if (c > 3) pit = Math.max(0, Math.sin(v.f * 9)) * .8; else if (c > 2.9) v.ry += dt * 9 * (v.atraso - .5); } v.y += .05 * tam;
        } else {
          const dx = ax - v.x, dy = ay - v.y, dz = az - v.z, d = Math.hypot(dx, dz), vel = Math.min(11, 4 + d * .6) * (pousa ? Math.min(1, .15 + d * .3) : 1), al = Math.atan2(dx, dz); let g = (al - v.ry) % 6.2832; if (g > 3.1416) g -= 6.2832; if (g < -3.1416) g += 6.2832; const gi = Math.max(-2.6, Math.min(2.6, g * 2.5)); v.ry += gi * dt; rol = -gi * .3;
          v.x += Math.sin(v.ry) * vel * dt; v.z += Math.cos(v.ry) * vel * dt; const vy = Math.max(-3.5, Math.min(5, dy * .9)); v.y = Math.max(ch + .05 * tam, v.y + vy * dt); pit = -vy * .1; const bate = vy > .6 || tam < .8 || Math.sin(v.f * .6 + v.atraso * 6) > .3; ang = bate ? Math.sin(v.f * (tam > 1.4 ? 7 : tam > .9 ? 11 : 17)) * .75 : .14; if (pousa && v.y - ch < .12 * tam + .05 && d < 1.6) v.no = true;
        }
        this.asa.setXY(i, ang, aberta); const e = tam * v.esc; _m.compose(_p.set(v.x, v.y, v.z), _q.setFromEuler(_e.set(pit, v.ry, rol)), _s.set(e, e, e)); this.malha.setMatrixAt(i, _m);
      }
    }
    this.asa.needsUpdate = true; this.malha.instanceMatrix.needsUpdate = true;
  }
}
