// Personagem articulado e modelos das armas, montados por código.
import * as THREE from 'three';
import { RIFLE, SHOTGUN, SNIPER, PISTOL } from '../../shared/config.js';
import { C } from './palette.js';
import { bake } from './geometry.js';

const painted = new THREE.MeshLambertMaterial({ vertexColors: true });

const L = (color) => new THREE.MeshLambertMaterial({ color });
const dark = L('#1d2536'), steel = L('#5b6678'), wood = L('#a9683a'), white = L('#f8f2e4'), skin = L('#c98d62'), yellow = L(C.yellow);
const suits = [[L(C.coral), L(C.coralDeep)], [L(C.blue), L(C.blueDeep)]];
const box = (w, h, d, m, x = 0, y = 0, z = 0) => { const q = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); q.position.set(x, y, z); return q; };
const cyl = (r, l, m, x, y, z) => { const q = new THREE.Mesh(new THREE.CylinderGeometry(r, r, l, 8), m); q.rotation.x = Math.PI / 2; q.position.set(x, y, z); return q; };
const cap = (r, l, m, x = 0, y = 0, z = 0) => { const q = new THREE.Mesh(new THREE.CapsuleGeometry(r, l, 3, 8), m); q.position.set(x, y, z); return q; };

export function weaponModel(id) {
  const g = new THREE.Group(); let tip = -0.6;
  if (id === RIFLE) {
    g.add(box(0.07, 0.12, 0.42, dark), box(0.05, 0.07, 0.3, yellow, 0, 0.01, -0.32), cyl(0.018, 0.26, steel, 0, 0.02, -0.56), box(0.05, 0.2, 0.09, steel, 0, -0.15, -0.1), box(0.05, 0.13, 0.05, dark, 0, -0.12, 0.13), box(0.05, 0.1, 0.24, dark, 0, -0.02, 0.32), box(0.03, 0.05, 0.14, steel, 0, 0.09, -0.05));
    tip = -0.7;
  } else if (id === SHOTGUN) {
    g.add(box(0.08, 0.12, 0.34, steel), cyl(0.03, 0.6, dark, 0, 0.03, -0.42), cyl(0.025, 0.5, steel, 0, -0.03, -0.38), box(0.08, 0.07, 0.2, wood, 0, -0.03, -0.38), box(0.06, 0.12, 0.3, wood, 0, -0.05, 0.3), box(0.05, 0.12, 0.05, dark, 0, -0.1, 0.12));
    tip = -0.74;
  } else if (id === SNIPER) {
    g.add(box(0.07, 0.11, 0.5, white), cyl(0.018, 0.72, dark, 0, 0.02, -0.6), cyl(0.035, 0.12, dark, 0, 0.02, -0.96), cyl(0.036, 0.26, dark, 0, 0.13, -0.05), box(0.06, 0.13, 0.28, white, 0, -0.04, 0.36), box(0.05, 0.13, 0.05, dark, 0, -0.11, 0.14), box(0.045, 0.12, 0.1, steel, 0, -0.1, -0.08));
    tip = -1.03;
  } else if (id === PISTOL) {
    g.add(box(0.055, 0.075, 0.27, steel, 0, 0.03, -0.06), box(0.05, 0.15, 0.07, dark, 0, -0.07, 0.04), box(0.03, 0.02, 0.2, yellow, 0, 0.075, -0.06));
    tip = -0.22;
  } else { // prancheta do modo construção
    g.add(box(0.3, 0.02, 0.4, white, 0, 0, -0.1), box(0.24, 0.022, 0.3, suits[1][0], 0, 0.003, -0.1));
    tip = -0.3;
  }
  bake(g, painted);
  const muzzle = new THREE.Object3D(); muzzle.position.set(0, 0.02, tip); g.add(muzzle);
  g.userData.muzzle = muzzle;
  return g;
}

export class Character {
  constructor(mine) {
    const [suit, deep] = suits[mine ? 1 : 0], g = (this.group = new THREE.Group());
    this.hips = new THREE.Group(); g.add(this.hips);
    this.torso = new THREE.Group(); this.hips.add(this.torso);
    const chest = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.19, 0.55, 10), suit); chest.scale.z = 0.72; chest.position.y = 0.32;
    const yoke = new THREE.Mesh(new THREE.SphereGeometry(0.25, 12, 6, 0, 6.3, 0, 1.57), suit); yoke.scale.set(1, 0.45, 0.72); yoke.position.y = 0.59;
    this.torso.add(chest, yoke, box(0.36, 0.09, 0.27, deep, 0, 0.05, 0), box(0.24, 0.3, 0.13, deep, 0, 0.38, 0.2), box(0.2, 0.05, 0.02, yellow, 0, 0.42, -0.185));
    this.head = new THREE.Group(); this.head.position.y = 0.72; this.torso.add(this.head);
    const helm = new THREE.Mesh(new THREE.SphereGeometry(0.2, 14, 10), white); helm.position.y = 0.09; helm.scale.set(0.95, 1.06, 1.05);
    const crest = box(0.05, 0.1, 0.36, suit, 0, 0.27, 0.02), visor = box(0.3, 0.11, 0.12, dark, 0, 0.1, -0.15);
    this.head.add(helm, crest, visor, cyl(0.065, 0.4, suit, 0, 0.08, 0)); this.head.children[3].rotation.set(0, 0, Math.PI / 2);
    this.head.add(cap(0.08, 0.06, skin, 0, -0.09, 0));
    this.legs = [-1, 1].map((s) => {
      const hip = new THREE.Group(); hip.position.set(s * 0.11, 0, 0);
      const knee = new THREE.Group(); knee.position.y = -0.42;
      hip.add(cap(0.095, 0.26, deep, 0, -0.2, 0), knee); knee.add(cap(0.078, 0.26, suit, 0, -0.18, 0), box(0.14, 0.1, 0.27, white, 0, -0.37, -0.04));
      this.hips.add(hip); return { hip, knee };
    });
    this.aim = new THREE.Group(); this.aim.position.set(0, 0.52, 0); this.torso.add(this.aim);
    const arm = (x) => { const a = new THREE.Group(); a.position.set(x, 0, 0); a.add(cap(0.065, 0.42, suit, 0, 0, -0.26)); a.children[0].rotation.x = Math.PI / 2; const h = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 6), skin); h.position.z = -0.52; a.add(h); this.aim.add(a); return a; };
    this.right = arm(0.27); this.left = arm(-0.27);
    this.right.rotation.set(-0.12, 0.12, 0); this.left.rotation.set(-0.14, -0.62, 0);
    this.guns = [0, 1, 2, 3, 4].map((i) => { const w = weaponModel(i); w.position.set(0.18, -0.02, -0.52); w.visible = false; this.aim.add(w); return w; });
    this.gun = this.guns[1]; this.phase = 0; this.kick = 0; this.lean = 0; this.dead = 0; this.crouch = 0; this.slide = 0; this.air = 0; this.reload = 0;
    const groups = []; g.traverse((o) => { if (o.isGroup) groups.push(o); });
    for (const o of groups) bake(o, painted);
    g.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  }

  /** s: estado visual; fwd/side: velocidade local. */
  update(s, dt) {
    const g = this.group, sin = Math.sin(s.yaw), cos = Math.cos(s.yaw);
    const fwd = -(s.vx * sin + s.vz * cos), side = s.vx * cos - s.vz * sin, speed = Math.hypot(fwd, side);
    const ease = (k, to, r) => { this[k] += (to - this[k]) * Math.min(1, dt * r); };
    ease('crouch', s.cr && !s.sl ? 1 : 0, 14); ease('slide', s.sl > 0 ? 1 : 0, 16); ease('air', s.gr ? 0 : 1, 12); ease('reload', s.rl > 0 ? 1 : 0, 10);
    this.dead = s.alive ? 0 : Math.min(1, this.dead + dt * 3.5);
    this.kick = Math.max(0, this.kick - dt * 9);
    g.position.set(s.x, s.y, s.z); g.rotation.y = s.yaw;
    this.phase += dt * (3 + speed * 1.55) * (fwd < -0.5 ? -1 : 1);
    const amp = Math.min(1, speed / 6) * (1 - this.air) * (1 - this.slide), sw = Math.sin(this.phase) * amp;
    this.hips.position.y = 0.86 - this.crouch * 0.36 - this.slide * 0.5 + Math.abs(Math.cos(this.phase)) * 0.05 * amp;
    this.legs.forEach(({ hip, knee }, i) => {
      const d = i ? 1 : -1, back = Math.max(0, -d * Math.cos(this.phase)) * amp;
      hip.rotation.x = d * sw * 0.85 + this.crouch * 0.95 + this.slide * (i ? 1.45 : 1.1) + this.air * (i ? 0.7 : 0.1);
      hip.rotation.z = Math.max(-0.4, Math.min(0.4, side * 0.04)) * d * sw;
      knee.rotation.x = -back * 1.1 - this.crouch * 1.7 - this.slide * (i ? 0.15 : 0.9) - this.air * (i ? 1.1 : 0.5);
    });
    ease('lean', Math.max(-0.12, Math.min(0.12, -side * 0.018)), 8);
    this.torso.rotation.set(-Math.max(0, Math.min(0.2, fwd * 0.022)) * (1 - this.slide) + this.slide * 0.5 - this.crouch * 0.25, 0, this.lean);
    this.head.rotation.x = s.pitch * 0.7 - this.torso.rotation.x;
    this.aim.rotation.x = s.pitch - this.torso.rotation.x + this.kick * 0.12 - this.reload * 0.35;
    this.aim.position.z = this.kick * 0.07;
    this.left.rotation.x = -0.14 - this.reload * (0.5 + Math.sin(this.phase * 2) * 0.1);
    const id = s.tool ? 0 : s.wpn;
    if (this.gun !== this.guns[id]) this.gun = this.guns[id];
    for (const w of this.guns) w.visible = w === this.gun;
    this.gun.rotation.z = this.reload * 0.5;
    if (this.dead) { this.hips.rotation.x = this.dead * 1.5; this.hips.position.y = 0.86 - this.dead * 0.66; } else this.hips.rotation.x = 0;
  }
  muzzle(out) { this.group.updateMatrixWorld(true); return this.gun.userData.muzzle.getWorldPosition(out); }
}
