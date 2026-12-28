// Rastros de caça: pegadas dos bichos soltos e pingos de sangue dos feridos, num só desenho instanciado.
// Sangue aparece sempre por perto; pegadas aparecem agachado, com o Olho de Fera (ação 'olhoFera') ou com a habilidade 'rastro_visivel'.
//   new Rastros(J) · atualizar(dt, bichos, especies) · perto(pos, raio) -> marca · examinar(marca, nome)
import * as THREE from 'three';

const N = 260, VIDA = 150, DUR_OLHO = 14;
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _p = new THREE.Vector3(), _s = new THREE.Vector3(), _c = new THREE.Color(), CIMA = new THREE.Vector3(0, 1, 0);

function casco() { // duas unhas lado a lado, no chão, apontando para +z
  const gota = x => { const g = new THREE.CircleGeometry(.5, 8).rotateX(-Math.PI / 2); g.scale(.42, 1, 1); g.translate(x, 0, 0); return g.toNonIndexed(); };
  const a = gota(-.25), b = gota(.25), g = new THREE.BufferGeometry(), pa = a.getAttribute('position').array, pb = b.getAttribute('position').array, p = new Float32Array(pa.length + pb.length);
  p.set(pa); p.set(pb, pa.length); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); return g;
}

export class Rastros {
  constructor(J) { this.J = J; this.L = []; this.ult = new WeakMap(); this.t = 0; this.tDesenho = 0; this.olho = 0; this.m = null; }
  get alcance() { const R = this.J.regras; let r = 14; const faro = R?.e ? R.atributos().faro || 0 : 0; if (this.olho > 0) r = 34; if (R?.e && R.tem('rastro_visivel')) r *= 1.5; return r * (1 + faro); }
  get visivel() { const R = this.J.regras; return this.olho > 0 || !!this.J.jogador?.agachado || !!(R?.e && R.tem('rastro_visivel')); }
  marcar(s, sangue) {
    const y = this.J.terreno?.altura?.(s.pos.x, s.pos.z) ?? s.pos.y; if (Math.abs(y - s.pos.y) > 1.5) return; // dentro de construção
    if (this.L.length >= N) this.L.shift();
    this.L.push({ x: s.pos.x, y: y + .035, z: s.pos.z, a: s.ry || 0, t: this.t, especie: s.especie, tam: Math.max(.09, (s.raio || .4) * .38), sangue, bicho: s });
  }
  atualizar(dt, bichos) {
    this.t += dt; this.olho -= dt; const J = this.J;
    if (J.controles?.apertou?.('olhoFera')) { this.olho = DUR_OLHO; J.ui?.aviso?.('Olho de Fera: os rastros acendem.'); }
    for (const s of bichos) {
      if (!s.vivo || s.domada || s.montadoPor) continue;
      const u = this.ult.get(s), ferido = s.vida < s.vidaMax; if (!u) { this.ult.set(s, { x: s.pos.x, z: s.pos.z }); continue; }
      if (Math.hypot(s.pos.x - u.x, s.pos.z - u.z) < (ferido ? 1.1 : 1.7)) continue;
      u.x = s.pos.x; u.z = s.pos.z; this.marcar(s, ferido);
    }
    if ((this.tDesenho -= dt) <= 0) { this.tDesenho = .25; this.desenhar(); }
  }
  desenhar() {
    const J = this.J, P = J.jogador?.pos; if (!P || !J.cena) return;
    while (this.L.length && this.t - this.L[0].t > VIDA) this.L.shift();
    if (!this.m) { this.m = new THREE.InstancedMesh(casco(), new THREE.MeshBasicMaterial({ transparent: true, opacity: .85, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, side: THREE.DoubleSide }), N); this.m.frustumCulled = false; this.m.count = 0; J.cena.add(this.m); }
    const r = this.alcance, ve = this.visivel; let n = 0;
    for (const k of this.L) {
      const d = Math.hypot(k.x - P.x, k.z - P.z); if (d > (ve ? r : k.sangue ? 26 : 0)) continue;
      const novo = 1 - (this.t - k.t) / VIDA, e = k.tam * (.65 + .35 * novo) * (this.olho > 0 ? 1.5 : 1);
      _q.setFromAxisAngle(CIMA, k.a); this.m.setMatrixAt(n, _m.compose(_p.set(k.x, k.y, k.z), _q, _s.set(e, 1, e * 1.25)));
      if (k.sangue) _c.setRGB(.28 + .2 * novo, .01, .01); else if (this.olho > 0) _c.setRGB(1, .5 + .25 * novo, .08); else _c.setRGB(.09, .055, .03);
      this.m.setColorAt(n++, _c);
    }
    this.m.material.depthTest = !(this.olho > 0); this.m.renderOrder = 2; // com o Olho de Fera os rastros aparecem através do mato
    this.m.count = n; this.m.instanceMatrix.needsUpdate = true; if (this.m.instanceColor) this.m.instanceColor.needsUpdate = true;
  }
  perto(P, raio) { let m = null, M = raio; for (const k of this.L) { const d = Math.hypot(k.x - P.x, k.z - P.z); if (d < M && Math.abs(k.y - P.y) < 1.5) { M = d; m = k; } } return m; }
  texto(k, nome) {
    const J = this.J, s = Math.round(this.t - k.t), yaw = J.camera3?.yaw ?? J.jogador?.ry ?? 0, d = Math.atan2(Math.sin(k.a - yaw), Math.cos(k.a - yaw));
    const rumo = Math.abs(d) < .8 ? 'em frente' : Math.abs(d) > 2.35 ? 'para trás de você' : d > 0 ? 'para a esquerda' : 'para a direita';
    const b = k.bicho, longe = b?.vivo && b.pos ? Math.round(Math.hypot(b.pos.x - k.x, b.pos.z - k.z) / 10) * 10 : 0;
    return `${nome}${k.sangue ? ' ferido' : ''}: passou há ${s < 60 ? s + ' s' : Math.round(s / 60) + ' min'}, seguiu ${rumo}${longe ? `, a uns ${longe} m` : ''}.`;
  }
  examinar(k, nome) { this.olho = Math.max(this.olho, 8); this.J.jogador?.tocar?.(['colher', 'abrir_bau'], { camada: 'corpo', dur: .8 }); this.J.ui?.aviso?.(this.texto(k, nome)); this.J.regras?.emitir?.('rastreou', { alvo: k.especie }); }
}
