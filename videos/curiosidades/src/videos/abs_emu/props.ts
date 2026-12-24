// Props 3D do capítulo dos emus: o emu (pernas e pescoço articulados), metralhadora, caminhão, cerca, navio.
import * as THREE from "three";
import { lam } from "../bridge/build";

const mesh = (g: THREE.BufferGeometry, key: string, color: string) => {
  const m = new THREE.Mesh(g, lam(key, () => ({ color })));
  m.castShadow = true;
  return m;
};
const box = (w: number, h: number, d: number, key: string, color: string, x = 0, y = 0, z = 0) => {
  const m = mesh(new THREE.BoxGeometry(w, h, d), key, color); m.position.set(x, y, z); return m;
};
const cyl = (r0: number, r1: number, h: number, key: string, color: string, seg = 14) => mesh(new THREE.CylinderGeometry(r0, r1, h, seg), key, color);

/** an emu about 1.8 m tall, facing +z. userData: legs[2], neck, head */
export const makeEmu = () => {
  const g = new THREE.Group(), body = new THREE.Group();
  const torso = mesh(new THREE.SphereGeometry(0.42, 20, 14), "emuBody", "#6b5646");
  torso.scale.set(0.85, 0.82, 1.3); body.add(torso);
  // shaggy feather fringe
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2, c = mesh(new THREE.ConeGeometry(0.11, 0.32, 7), i % 2 ? "emuFea" : "emuFea2", i % 2 ? "#57453a" : "#7b6553");
    c.position.set(Math.cos(a) * 0.27, -0.17, Math.sin(a) * 0.45); c.rotation.set(Math.PI - Math.sin(a) * 0.5, 0, Math.cos(a) * 0.5); body.add(c);
  }
  const tail = mesh(new THREE.ConeGeometry(0.24, 0.55, 10), "emuFea", "#57453a"); tail.position.set(0, -0.02, -0.6); tail.rotation.x = -2.0; body.add(tail);
  body.position.y = 1.02; g.add(body);
  const neck = new THREE.Group(); neck.position.set(0, 1.14, 0.42);
  const n = cyl(0.065, 0.1, 0.72, "emuNeck", "#5b6f80"); n.position.set(0, 0.32, 0.08); n.rotation.x = 0.24; neck.add(n);
  const head = new THREE.Group(); head.position.set(0, 0.7, 0.18);
  const h = mesh(new THREE.SphereGeometry(0.125, 16, 12), "emuHead", "#3f3430"); h.scale.set(0.9, 0.95, 1.15); head.add(h);
  const beak = mesh(new THREE.ConeGeometry(0.065, 0.22, 8), "emuBeak", "#2a2422"); beak.position.set(0, -0.02, 0.21); beak.rotation.x = Math.PI / 2; head.add(beak);
  for (const s of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.045, 10, 8), new THREE.MeshBasicMaterial({ color: "#ffd23a" })); eye.position.set(s * 0.095, 0.03, 0.08); head.add(eye);
    const pu = new THREE.Mesh(new THREE.SphereGeometry(0.022, 8, 6), new THREE.MeshBasicMaterial({ color: "#101010" })); pu.position.set(s * 0.132, 0.03, 0.095); head.add(pu);
  }
  for (let i = 0; i < 4; i++) { const tuft = mesh(new THREE.ConeGeometry(0.018, 0.12, 5), "emuFea", "#57453a"); tuft.position.set((i - 1.5) * 0.04, 0.14, -0.02); tuft.rotation.z = (i - 1.5) * -0.3; head.add(tuft); }
  neck.add(head); g.add(neck);
  const legs: THREE.Group[] = [];
  for (const s of [-1, 1]) {
    const leg = new THREE.Group(); leg.position.set(s * 0.17, 0.82, 0);
    const up = cyl(0.075, 0.05, 0.42, "emuThigh", "#57453a"); up.position.y = -0.2; leg.add(up);
    const lo = cyl(0.035, 0.03, 0.46, "emuLeg", "#8a7a66"); lo.position.y = -0.58; leg.add(lo);
    for (const a of [-0.45, 0, 0.45]) { const toe = box(0.04, 0.035, 0.2, "emuLeg", "#8a7a66", Math.sin(a) * 0.08, -0.8, Math.cos(a) * 0.09); toe.rotation.y = a; leg.add(toe); }
    legs.push(leg); g.add(leg);
  }
  g.userData = { legs, neck, head };
  return g;
};
/** run = 0 stand .. 1 full stride; peck = 0..1 head down */
export const poseEmu = (e: THREE.Object3D, t: number, i: number, run: number, peck = 0) => {
  const u = e.userData as { legs: THREE.Group[]; neck: THREE.Group; head: THREE.Group };
  const ph = t * (run > 0 ? 11 : 2) + i * 1.7;
  u.legs[0].rotation.x = Math.sin(ph) * 0.75 * run; u.legs[1].rotation.x = -Math.sin(ph) * 0.75 * run;
  e.children[0].position.y = 1.02 + Math.abs(Math.cos(ph)) * 0.07 * run + 0.008 * Math.sin(t * 3 + i);
  const pk = peck * (0.5 + 0.5 * Math.sin(t * 6 + i * 2.3)) ** 0.5;
  u.neck.rotation.x = pk * 1.95 + run * 0.35 + 0.05 * Math.sin(t * 2.2 + i);
  u.head.rotation.x = -pk * 0.9 - run * 0.3;
  u.head.rotation.y = (1 - peck) * (1 - run) * 0.45 * Math.sin(t * 1.3 + i * 4);
};

/** Lewis gun on its bipod, pointing -z */
export const makeGun = () => {
  const g = new THREE.Group();
  const barrel = cyl(0.085, 0.085, 0.95, "gunShroud", "#4a515a"); barrel.rotation.x = Math.PI / 2; barrel.position.set(0, 0.55, -0.35); g.add(barrel);
  const tip = cyl(0.04, 0.04, 0.2, "gunDark", "#22252b"); tip.rotation.x = Math.PI / 2; tip.position.set(0, 0.55, -0.9); g.add(tip);
  g.add(box(0.14, 0.18, 0.34, "gunDark", "#22252b", 0, 0.54, 0.25));
  const drum = cyl(0.19, 0.19, 0.08, "gunDrum", "#33373f", 24); drum.position.set(0, 0.69, 0.16); g.add(drum);
  g.add(box(0.09, 0.12, 0.34, "gunWood", "#8a5a30", 0, 0.5, 0.58));
  for (const s of [-1, 1]) { const l = cyl(0.022, 0.022, 0.56, "gunDark", "#22252b"); l.position.set(s * 0.14, 0.27, -0.55); l.rotation.z = s * 0.5; g.add(l); }
  return g;
};

/** an old farm truck, facing +x. userData.wheels */
export const makeTruck = () => {
  const g = new THREE.Group();
  g.add(box(2.5, 0.16, 1.5, "trkFrame", "#3a3d47", -0.35, 0.72, 0));
  g.add(box(2.2, 0.34, 0.08, "trkBed", "#8f6b3e", -0.5, 0.97, 0.72), box(2.2, 0.34, 0.08, "trkBed", "#8f6b3e", -0.5, 0.97, -0.72), box(0.08, 0.34, 1.5, "trkBed", "#8f6b3e", -1.58, 0.97, 0));
  g.add(box(0.95, 1.0, 1.4, "trkCab", "#3f6b52", 1.05, 1.3, 0), box(1.05, 0.12, 1.55, "trkRoof", "#2c4a39", 1.05, 1.86, 0));
  g.add(box(0.06, 0.45, 1.1, "trkGlass", "#bfe3f2", 1.54, 1.48, 0), box(0.6, 0.55, 1.05, "trkCab", "#3f6b52", 1.8, 1.02, 0));
  for (const s of [-1, 1]) { const l = mesh(new THREE.SphereGeometry(0.1, 12, 10), "trkLamp", "#ffe9a0"); l.position.set(2.12, 1.05, s * 0.42); g.add(l); }
  const wheels: THREE.Group[] = [];
  for (const x of [-1.05, 1.6]) for (const s of [-1, 1]) {
    const w = new THREE.Group(); w.position.set(x, 0.45, s * 0.85);
    const tire = cyl(0.45, 0.45, 0.22, "trkTire", "#1d1b20", 22); tire.rotation.x = Math.PI / 2; w.add(tire);
    const hub = cyl(0.16, 0.16, 0.25, "trkHub", "#b9bec8", 12); hub.rotation.x = Math.PI / 2; w.add(hub);
    w.add(box(0.7, 0.07, 0.26, "trkHub", "#b9bec8"));
    wheels.push(w); g.add(w);
  }
  g.userData = { wheels };
  return g;
};

/** a fence section along x, length len, height h */
export const makeFence = (len: number, h: number, n: number) => {
  const g = new THREE.Group();
  for (let i = 0; i <= n; i++) g.add(box(0.1, h, 0.1, "fencePost", "#8a5f38", -len / 2 + (len * i) / n, h / 2, 0));
  for (const y of [0.35, 0.62, 0.9]) g.add(box(len, 0.06, 0.05, "fenceRail", "#a5764a", 0, h * y, 0.04));
  return g;
};

/** a 17th century warship, seen from the side, facing +x */
export const makeShip = () => {
  const g = new THREE.Group();
  const hull = box(9, 2.0, 2.6, "shipHull", "#7a4a28", 0, 1.0, 0); g.add(hull);
  const bow = mesh(new THREE.ConeGeometry(1.35, 2.6, 4), "shipHull", "#7a4a28"); bow.rotation.z = -Math.PI / 2; bow.position.set(5.6, 1.1, 0); g.add(bow);
  g.add(box(2.8, 2.0, 2.7, "shipStern", "#8c2f2a", -3.3, 2.8, 0), box(2.9, 0.18, 2.85, "shipGold", "#e8b83a", -3.3, 3.85, 0));
  g.add(box(9.1, 0.18, 2.75, "shipGold", "#e8b83a", 0, 2.05, 0));
  for (const y of [0.55, 1.45]) for (let i = 0; i < 9; i++) {
    g.add(box(0.42, 0.4, 0.06, "shipPort", "#1c1420", -3.4 + i * 0.85, y, 1.33));
    const c = cyl(0.09, 0.09, 0.5, "gunDark", "#22252b"); c.rotation.x = Math.PI / 2; c.position.set(-3.4 + i * 0.85, y, 1.55); g.add(c);
  }
  for (const [x, h] of [[-2.2, 7], [0.8, 9], [3.6, 6.5]]) {
    const m = cyl(0.12, 0.16, h, "shipMast", "#6b4426"); m.position.set(x, 2 + h / 2, 0); g.add(m);
    for (const [fy, w] of [[0.45, 2.6], [0.78, 1.9]]) {
      const sail = mesh(new THREE.CylinderGeometry(1.4, 1.4, h * 0.26, 16, 1, true, -0.6, 1.2), "shipSail", "#f2e8cc");
      (sail.material as THREE.Material).side = THREE.DoubleSide; sail.scale.set(w / 1.6, 1, 0.45); sail.position.set(x, 2 + h * fy, -0.35); g.add(sail);
    }
    g.add(box(0.8, 0.4, 0.03, "shipFlag", "#2f5fc4", x + 0.45, 2 + h + 0.1, 0));
  }
  return g;
};
