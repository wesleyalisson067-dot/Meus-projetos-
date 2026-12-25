// Efeitos leves com objetos reaproveitados: traçantes, clarões, estilhaços.
import * as THREE from 'three';
const V = new THREE.Vector3(), U = new THREE.Vector3(), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), S = new THREE.Vector3(), K = new THREE.Color(), Z = new THREE.Vector3(0, 0, 1);

export class Fx {
  constructor(scene) {
    const geo = new THREE.BoxGeometry(1, 1, 1);
    this.tr = Array.from({ length: 48 }, () => {
      const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: '#fff3c4', transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
      m.visible = false; m.userData = { t: 0 }; scene.add(m); return m;
    });
    this.fl = Array.from({ length: 6 }, () => {
      const m = new THREE.Mesh(new THREE.IcosahedronGeometry(0.13, 0), new THREE.MeshBasicMaterial({ color: '#ffd873', transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
      m.visible = false; m.userData = { t: 0 }; scene.add(m); return m;
    });
    this.n = 420; this.k = 0; this.p = Array.from({ length: this.n }, () => ({ t: 0 }));
    this.mesh = new THREE.InstancedMesh(geo, new THREE.MeshLambertMaterial(), this.n);
    this.mesh.frustumCulled = false; this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    for (let i = 0; i < this.n; i++) { this.mesh.setMatrixAt(i, M.makeScale(0, 0, 0)); this.mesh.setColorAt(i, K.set('#fff')); }
    scene.add(this.mesh);
    this.ti = 0; this.fi = 0; this.live = 0;
  }

  tracer(from, to, size = 0.03) {
    const m = this.tr[this.ti++ % this.tr.length], len = V.subVectors(to, from).length();
    if (len < 0.3) return;
    m.position.copy(from).addScaledVector(V, 0.5);
    m.quaternion.setFromUnitVectors(Z, V.normalize());
    m.scale.set(size, size, len);
    m.userData.t = m.userData.max = 0.09; m.visible = true;
  }
  flash(at, k = 1) {
    const m = this.fl[this.fi++ % this.fl.length];
    m.position.copy(at); m.scale.setScalar(k); m.rotation.set(Math.random() * 6, Math.random() * 6, 0); m.userData.t = 0.05; m.userData.k = k; m.visible = true;
  }
  burst(x, y, z, n, color, { speed = 3, size = 0.07, life = 0.5, spread = 0.05, up = 1.5 } = {}) {
    const colors = Array.isArray(color) ? color : [color];
    for (let i = 0; i < n; i++) {
      const id = this.k++ % this.n, p = this.p[id];
      U.set(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).normalize().multiplyScalar(speed * (0.4 + Math.random() * 0.8));
      Object.assign(p, {
        x: x + (Math.random() - 0.5) * spread, y: y + (Math.random() - 0.5) * spread, z: z + (Math.random() - 0.5) * spread,
        vx: U.x, vy: U.y + up, vz: U.z, t: life * (0.6 + Math.random() * 0.6), s: size * (0.5 + Math.random()), r: Math.random() * 6, max: life,
      });
      this.mesh.setColorAt(id, K.set(colors[i % colors.length]));
    }
    this.mesh.instanceColor.needsUpdate = true;
  }

  update(dt) {
    for (const m of this.tr) if (m.visible) { m.userData.t -= dt; m.material.opacity = Math.max(0, m.userData.t / 0.09) * 0.8; if (m.userData.t <= 0) m.visible = false; }
    for (const m of this.fl) if (m.visible) { m.userData.t -= dt; if (m.userData.t <= 0) m.visible = false; }
    let any = false;
    for (let i = 0; i < this.n; i++) {
      const p = this.p[i];
      if (p.t <= 0) continue;
      any = true; p.t -= dt;
      p.vy -= 14 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
      if (p.y < 0.03) { p.y = 0.03; p.vy *= -0.35; p.vx *= 0.7; p.vz *= 0.7; }
      const s = p.t <= 0 ? 0 : p.s * Math.min(1, p.t * 5);
      Q.setFromAxisAngle(V.set(0.6, 0.64, 0.48), p.r + p.t * 9);
      this.mesh.setMatrixAt(i, M.compose(U.set(p.x, p.y, p.z), Q, S.setScalar(s)));
    }
    if (any || this.live) this.mesh.instanceMatrix.needsUpdate = true;
    this.live = any;
  }
}
