// Ponto de contato entre o jogo e o Three.js: câmera, personagens, qualidade adaptável.
import * as THREE from 'three';
import { WEAPONS } from '../../shared/config.js';
import { cameraPose } from '../../shared/player.js';
import { buildScene } from './scene.js';
import { PieceLayer } from './pieces.js';
import { Character } from './characters.js';
import { Fx } from './fx.js';

const V = new THREE.Vector3(), W = new THREE.Vector3();

export class View {
  constructor(canvas) {
    const r = (this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }));
    r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap;
    r.toneMapping = THREE.NeutralToneMapping; r.toneMappingExposure = 0.95;
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(75, 1, 0.05, 1100);
    Object.assign(this, buildScene(this.scene));
    this.pieces = new PieceLayer(this.scene);
    this.fx = new Fx(this.scene);
    this.chars = new Map();
    this.fov = 75; this.quality = 'auto'; this.scale = 1; this.fps = 60; this.slow = 0; this.shake = 0; this.time = 0;
    this.resize();
    addEventListener('resize', () => this.resize());
  }

  setQuality(q) {
    this.quality = q;
    this.scale = q === 'low' ? 0.7 : 1;
    const shadows = q !== 'low';
    if (this.sun.castShadow !== shadows) { this.sun.castShadow = shadows; this.scene.traverse((o) => { for (const m of [o.material].flat()) if (m) m.needsUpdate = true; }); }
    this.resize();
  }
  resize() {
    const w = innerWidth || 1, h = innerHeight || 1, max = this.quality === 'high' ? 2 : this.quality === 'low' ? 1 : 1.5;
    this.renderer.setPixelRatio(Math.min(devicePixelRatio || 1, max) * this.scale);
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
  }
  /** Reduz a resolução quando o quadro fica pesado e devolve quando sobra folga. */
  adapt(dt) {
    this.fps += (1 / Math.max(dt, 0.001) - this.fps) * 0.05;
    if (this.quality !== 'auto') return;
    this.slow = this.fps < 48 ? this.slow + dt : this.fps > 57 ? this.slow - dt * 0.3 : this.slow * 0.98;
    if (this.slow > 1.5 && this.scale > 0.5) { this.scale = Math.max(0.5, this.scale - 0.15); this.slow = 0; this.resize(); } else if (this.slow < -5 && this.scale < 1) { this.scale = Math.min(1, this.scale + 0.1); this.slow = 0; this.resize(); }
  }

  char(id, mine) {
    let c = this.chars.get(id);
    if (!c) { c = new Character(mine); this.chars.set(id, c); this.scene.add(c.group); }
    return c;
  }
  clearChars() { for (const c of this.chars.values()) this.scene.remove(c.group); this.chars.clear(); }

  /** Câmera em terceira pessoa a partir da mesma função usada para validar tiros. */
  follow(s, world, fovBase, dt) {
    const pose = cameraPose(s, world), w = WEAPONS[s.wpn], cam = this.camera;
    this.shake = Math.max(0, this.shake - dt * 4);
    const k = this.shake * 0.02;
    cam.position.set(pose.x, pose.y, pose.z);
    cam.rotation.order = 'YXZ';
    cam.rotation.set(s.pitch + (Math.random() - 0.5) * k, s.yaw + (Math.random() - 0.5) * k, 0);
    const sprint = Math.min(1, Math.max(0, Math.hypot(s.vx, s.vz) - 6) / 5) * 5;
    const fov = fovBase * (1 + (w.adsFov - 1) * (s.tool ? 0 : s.ads)) + sprint * (1 - s.ads);
    this.fov += (fov - this.fov) * Math.min(1, dt * 18);
    if (Math.abs(cam.fov - this.fov) > 0.01) { cam.fov = this.fov; cam.updateProjectionMatrix(); }
    this.barrier.uniforms.p.value.set(s.x, s.y + 1, s.z);
    return pose;
  }
  orbit(t) {
    const a = t * 0.05 + 0.7;
    this.camera.position.set(Math.sin(a) * 25, 9.5 + Math.sin(t * 0.13) * 1.5, Math.cos(a) * 25);
    this.camera.lookAt(0, 2.2, 0);
    if (this.camera.fov !== 55) { this.camera.fov = this.fov = 55; this.camera.updateProjectionMatrix(); }
    this.barrier.uniforms.p.value.set(0, -99, 0);
  }
  /** Projeta um ponto do mundo na tela; null se estiver atrás da câmera. */
  project(x, y, z) {
    V.set(x, y, z).project(this.camera);
    return V.z > 1 ? null : { x: (V.x * 0.5 + 0.5) * innerWidth, y: (-V.y * 0.5 + 0.5) * innerHeight };
  }
  muzzle(id) { const c = this.chars.get(id); return c ? c.muzzle(W).clone() : null; }

  render(dt) { this.time += dt; this.pieces.update(dt); this.fx.update(dt); this.renderer.render(this.scene, this.camera); }
}
