// Gatos 3D no mesmo estilo dos bonecos (toon em 3 tons + contorno preto do InkPass, rosto em canvas na camada NOINK).
// Um gato de 4 patas que também fica de pé em duas (pose.stand 0..1): o tronco gira em volta do quadril de trás,
// a cabeça compensa e as patas da frente viram braços. Jaleco de cientista e óculos de proteção opcionais.
import * as THREE from "three";
import { NOINK } from "../pisa/ink";
import { toon } from "./chars";

export type CatFace = "cute" | "happy" | "open" | "shock" | "sleep" | "evil" | "angry" | "meow" | "proud" | "think";
const INKC = "#241726";
const cache = new Map<string, THREE.CanvasTexture>();
export const catFaceTex = (expr: CatFace, blink = 0, glow = false) => {
  const key = `${expr}|${blink}|${glow}`;
  const hit = cache.get(key);
  if (hit) return hit;
  const cv = document.createElement("canvas");
  cv.width = cv.height = 512;
  const g = cv.getContext("2d")!;
  g.lineCap = "round"; g.lineJoin = "round";
  g.strokeStyle = INKC; g.fillStyle = INKC;
  const shut = blink >= 1 || expr === "happy" || expr === "sleep";
  const ey = 218, ex = 128;
  // olhos
  for (const s of [-1, 1]) {
    const x = 256 + s * ex;
    if (shut) {
      g.lineWidth = 18; g.beginPath();
      if (expr === "sleep") { g.moveTo(x - 46, ey + 6); g.quadraticCurveTo(x, ey + 34, x + 46, ey + 6); }
      else { g.moveTo(x - 46, ey + 16); g.quadraticCurveTo(x, ey - 40, x + 46, ey + 16); }
      g.stroke(); continue;
    }
    const big = expr === "shock" ? 1.25 : expr === "cute" ? 1.15 : 1;
    const ry = (blink > 0 ? 0.45 : 1) * 62 * big, rx = 46 * big;
    if (expr === "evil" || expr === "angry") {
      // olho bravo: amarelo/vermelho com pupila de fenda, cortado pela sobrancelha
      g.fillStyle = expr === "evil" ? (glow ? "#ff2a2a" : "#ffcf3a") : "#ffe07a";
      g.beginPath(); g.ellipse(x, ey + 8, rx, ry * 0.8, 0, 0, Math.PI * 2); g.fill();
      g.fillStyle = INKC; g.beginPath(); g.ellipse(x, ey + 10, 11, ry * 0.7, 0, 0, Math.PI * 2); g.fill();
      g.lineWidth = 14; g.beginPath(); g.ellipse(x, ey + 8, rx, ry * 0.8, 0, 0, Math.PI * 2); g.stroke();
      // pálpebra de cima cortando em diagonal
      g.beginPath(); g.moveTo(x - rx - 20, ey - 70 + (s < 0 ? -10 : 40)); g.lineTo(x + rx + 20, ey - 70 + (s < 0 ? 40 : -10)); g.lineTo(x + rx + 20, ey - 140); g.lineTo(x - rx - 20, ey - 140); g.closePath();
      g.save(); g.globalCompositeOperation = "destination-out"; g.fill(); g.restore();
      g.lineWidth = 22; g.beginPath(); g.moveTo(x - rx - 10, ey - 52 + (s < 0 ? -12 : 30)); g.lineTo(x + rx + 10, ey - 52 + (s < 0 ? 30 : -12)); g.stroke();
      g.fillStyle = INKC;
      continue;
    }
    g.fillStyle = INKC; g.beginPath(); g.ellipse(x, ey, rx, ry, 0, 0, Math.PI * 2); g.fill();
    g.fillStyle = "#ffffff";
    g.beginPath(); g.arc(x + rx * 0.32, ey - ry * 0.38, rx * 0.36, 0, Math.PI * 2); g.fill();
    if (expr === "cute" || expr === "shock") { g.beginPath(); g.arc(x - rx * 0.35, ey + ry * 0.4, rx * 0.16, 0, Math.PI * 2); g.fill(); }
    g.fillStyle = INKC;
  }
  // sobrancelhas
  g.lineWidth = 16;
  if (expr === "shock") for (const s of [-1, 1]) { g.beginPath(); g.moveTo(256 + s * 80, 110); g.lineTo(256 + s * 170, 96); g.stroke(); }
  if (expr === "think") { g.beginPath(); g.moveTo(256 - 170, 130); g.lineTo(256 - 80, 120); g.stroke(); g.beginPath(); g.moveTo(256 + 80, 140); g.lineTo(256 + 170, 146); g.stroke(); }
  if (expr === "proud") for (const s of [-1, 1]) { g.beginPath(); g.moveTo(256 + s * 80, 132); g.lineTo(256 + s * 170, 118); g.stroke(); }
  // focinho
  const ny = 312;
  g.fillStyle = "#ff8aa6"; g.beginPath(); g.moveTo(256 - 26, ny - 12); g.lineTo(256 + 26, ny - 12); g.lineTo(256, ny + 14); g.closePath(); g.fill();
  g.lineWidth = 8; g.strokeStyle = INKC; g.stroke();
  g.fillStyle = INKC; g.lineWidth = 13;
  const my = ny + 30;
  if (expr === "shock" || expr === "meow" || expr === "angry" || expr === "evil") {
    const open = expr === "shock" ? 1 : expr === "evil" ? 0.55 : 0.8;
    g.beginPath(); g.moveTo(256 - 52, my - 6); g.quadraticCurveTo(256, my + 110 * open, 256 + 52, my - 6); g.closePath(); g.fill();
    g.fillStyle = "#e05a62"; g.beginPath(); g.ellipse(256, my + 42 * open, 26, 14 * open + 4, 0, 0, Math.PI * 2); g.fill();
    if (expr === "evil" || expr === "angry") {
      g.fillStyle = "#ffffff";
      for (const s of [-1, 1]) { g.beginPath(); g.moveTo(256 + s * 40, my - 4); g.lineTo(256 + s * 26, my - 4); g.lineTo(256 + s * 33, my + 26); g.closePath(); g.fill(); }
    }
    g.fillStyle = INKC;
  } else {
    // boquinha em "w"
    g.beginPath(); g.moveTo(256, ny + 14); g.lineTo(256, my); g.stroke();
    g.beginPath(); g.moveTo(256 - 44, my - 4); g.quadraticCurveTo(256 - 22, my + 26, 256, my); g.quadraticCurveTo(256 + 22, my + 26, 256 + 44, my - 4); g.stroke();
  }
  // bigodes
  g.lineWidth = 6;
  for (const s of [-1, 1]) for (let k = -1; k <= 1; k++) {
    g.beginPath(); g.moveTo(256 + s * 84, ny + 8 + k * 18); g.lineTo(256 + s * 238, ny - 6 + k * 34); g.stroke();
  }
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  cache.set(key, t);
  return t;
};

export type CatLook = { fur: string; belly?: string; ear?: string; stripes?: string; patch?: string; scale?: number; kitten?: boolean; fat?: number };
export type CatPose = {
  t?: number; walk?: number; stand?: number;
  armL?: number; armR?: number;     // patas da frente pra frente (+) quando de pé / passo quando de quatro
  spreadL?: number; spreadR?: number;
  headY?: number; headX?: number; headZ?: number;
  tail?: number; crouch?: number; hop?: number; squash?: number;
  face?: CatFace; blink?: number; glow?: boolean;
};

const SPH = new THREE.SphereGeometry(1, 32, 20);
const leg = (len: number, r: number) => { const g = new THREE.CapsuleGeometry(r, len, 4, 10); g.translate(0, -len / 2, 0); return g; };

export class Cat {
  root = new THREE.Group();
  torso = new THREE.Group();
  head = new THREE.Group();
  faceMat: THREE.MeshBasicMaterial;
  legs: THREE.Group[] = [];   // 0,1 frente (E, D) | 2,3 trás
  tail: THREE.Group[] = [];
  coat = new THREE.Group(); goggles = new THREE.Group();
  sleeves: THREE.Mesh[] = [];
  hold = new THREE.Group();
  look: CatLook;
  legH: number;
  furMat: THREE.Material;
  constructor(look: CatLook) {
    this.look = look;
    const kit = !!look.kitten;
    const fur = toon(look.fur), belly = toon(look.belly ?? look.fur);
    this.furMat = fur;
    const add = (m: THREE.Mesh, p: THREE.Object3D) => { m.castShadow = true; m.receiveShadow = false; p.add(m); return m; };
    const L = (this.legH = kit ? 0.09 : 0.12);
    const hipY = L + 0.04;
    this.torso.position.set(0, hipY, -0.12);
    this.root.add(this.torso);
    const fat = look.fat ?? 1;
    // corpo
    const body = add(new THREE.Mesh(SPH, fur), this.torso);
    body.scale.set(0.11 * fat, 0.1 * fat, kit ? 0.16 : 0.19); body.position.set(0, 0.04, 0.13);
    const bib = add(new THREE.Mesh(SPH, belly), this.torso);
    bib.scale.set(0.07, 0.075, 0.06); bib.position.set(0, 0.02, kit ? 0.24 : 0.27);
    if (fat > 1.05) { const bl = add(new THREE.Mesh(SPH, belly), this.torso); bl.scale.set(0.1 * fat, 0.07 * fat, 0.14); bl.position.set(0, -0.015 - 0.02 * fat, 0.14); }
    for (const s of [-1, 1]) { const hh = add(new THREE.Mesh(SPH, fur), this.torso); hh.scale.set(0.055, 0.07, 0.075); hh.position.set(s * 0.06, 0.01, 0.03); }
    if (look.patch) { const p = add(new THREE.Mesh(SPH, toon(look.patch)), this.torso); p.scale.set(0.085, 0.07, 0.1); p.position.set(0.04, 0.085, 0.1); }
    if (look.stripes) {
      for (let i = 0; i < 4; i++) { const st = add(new THREE.Mesh(new THREE.TorusGeometry(1, 0.08, 6, 24, Math.PI), toon(look.stripes)), this.torso); st.scale.set(0.112 * fat, 0.104 * fat, 0.1); st.position.set(0, 0.04, 0.03 + i * 0.065); }
    }
    // cabeça
    const hs = kit ? 1.3 : 1;
    this.head.position.set(0, 0.13, kit ? 0.27 : 0.3);
    this.torso.add(this.head);
    const hg = new THREE.Group(); hg.scale.setScalar(hs); this.head.add(hg);
    const sk = add(new THREE.Mesh(SPH, fur), hg); sk.scale.set(0.113, 0.1, 0.1);
    const mz = add(new THREE.Mesh(SPH, belly), hg); mz.scale.set(0.055, 0.038, 0.035); mz.position.set(0, -0.035, 0.075);
    for (const s of [-1, 1]) {
      const e = add(new THREE.Mesh(new THREE.ConeGeometry(0.042, 0.08, 4), fur), hg);
      e.position.set(s * 0.065, 0.085, -0.01); e.rotation.set(-0.15, 0, -s * 0.38);
      const ei = new THREE.Mesh(new THREE.ConeGeometry(0.024, 0.05, 4), toon(look.ear ?? "#f2a0b4"));
      ei.position.set(s * 0.062, 0.078, 0.012); ei.rotation.set(-0.15, 0, -s * 0.38); hg.add(ei);
    }
    if (look.stripes) for (let i = 0; i < 3; i++) { const st = add(new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.006, 0.05), toon(look.stripes)), hg); st.position.set((i - 1) * 0.03, 0.098, 0.02); st.rotation.x = 0.3; }
    this.faceMat = new THREE.MeshBasicMaterial({ map: catFaceTex("cute"), transparent: true, depthWrite: false });
    const face = new THREE.Mesh(new THREE.PlaneGeometry(0.2, 0.2), this.faceMat);
    face.position.set(0, -0.005, 0.103); face.layers.set(NOINK); face.renderOrder = 2; hg.add(face);
    // óculos de proteção (cientista)
    const gm = toon("#3a3550"), lens = new THREE.MeshBasicMaterial({ color: "#bfe8ff", transparent: true, opacity: 0.45 });
    for (const s of [-1, 1]) {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.032, 0.008, 8, 20), gm); ring.position.set(s * 0.042, 0.03, 0.098); this.goggles.add(ring);
      const gl = new THREE.Mesh(new THREE.CircleGeometry(0.031, 20), lens); gl.position.set(s * 0.042, 0.03, 0.1); gl.layers.set(NOINK); this.goggles.add(gl);
    }
    const strap = new THREE.Mesh(new THREE.TorusGeometry(0.108, 0.01, 6, 32), gm); strap.rotation.x = Math.PI / 2; strap.position.y = 0.03; strap.scale.set(1.04, 1.0, 0.92); this.goggles.add(strap);
    this.goggles.visible = false; hg.add(this.goggles);
    // jaleco: tubo branco em volta do corpo, gola e bolso
    const wm = toon("#fbfbf6");
    const c = new THREE.Mesh(new THREE.CylinderGeometry(0.118 * fat, 0.15 * fat, 0.27, 28, 1, true), wm); c.rotation.x = -Math.PI / 2; c.position.set(0, 0.03, 0.08); c.castShadow = true;
    const cap = new THREE.Mesh(new THREE.TorusGeometry(0.105 * fat, 0.022, 8, 28), wm); cap.position.set(0, 0.03, 0.215);
    const tie = new THREE.Mesh(new THREE.ConeGeometry(0.02, 0.1, 4), toon("#3b78c9")); tie.position.set(0, 0.125 * fat + 0.005, 0.17); tie.rotation.set(-Math.PI / 2, 0, 0); tie.rotation.x = Math.PI / 2;
    const pocket = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.004, 0.04), toon("#c9d2e4")); pocket.position.set(0.06, 0.135 * fat, 0.12); pocket.rotation.z = -0.4;
    const pen = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.005, 0.05, 6), toon("#e0322c")); pen.position.set(0.065, 0.14 * fat, 0.14); pen.rotation.x = Math.PI / 2;
    this.coat.add(c, cap, tie, pocket, pen); this.coat.visible = false; this.torso.add(this.coat);
    // patas
    const lg = leg(L + 0.02, kit ? 0.022 : 0.026);
    const paw = new THREE.SphereGeometry(kit ? 0.03 : 0.034, 14, 10);
    const mk = (parent: THREE.Object3D, x: number, y: number, z: number, front: boolean) => {
      const gp = new THREE.Group(); gp.position.set(x, y, z); parent.add(gp);
      const m = add(new THREE.Mesh(lg, fur), gp);
      if (front) this.sleeves.push(m);
      const p = add(new THREE.Mesh(paw, belly), gp); p.position.set(0, -(L + 0.02), 0.012); p.scale.set(1, 0.7, 1.25);
      this.legs.push(gp);
      return gp;
    };
    for (const s of [-1, 1]) mk(this.torso, s * 0.06, -0.0, kit ? 0.23 : 0.25, true);
    for (const s of [-1, 1]) mk(this.root, s * 0.06, hipY, -0.1, false);
    this.legs[1].add(this.hold); this.hold.position.set(0, -(L + 0.04), 0.02);
    // rabo: corrente de 6 gomos
    let parent: THREE.Object3D = this.torso;
    const sl = kit ? 0.026 : 0.05;
    const tl = new THREE.CapsuleGeometry(kit ? 0.016 : 0.02, sl, 4, 8); tl.translate(0, sl / 2, 0);
    for (let i = 0; i < 6; i++) {
      const gp = new THREE.Group(); gp.position.set(0, i === 0 ? (kit ? 0.03 : 0.06) : sl, i === 0 ? -0.04 : 0);
      const m = add(new THREE.Mesh(tl, i === 5 && look.belly ? belly : (look.stripes && i % 2 ? toon(look.stripes) : fur)), gp); void m;
      parent.add(gp); this.tail.push(gp); parent = gp;
    }
    this.root.scale.setScalar(look.scale ?? 1);
    this.coatOn(false);
  }
  coatOn(on: boolean) {
    this.coat.visible = on;
    this.sleeves.forEach((m) => (m.material = on ? toon("#fbfbf6") : this.furMat));
  }
  pose(p: CatPose) {
    const t = p.t ?? 0, st = p.stand ?? 0, w = p.walk;
    const ph = w === undefined ? 0 : w * Math.PI * 2;
    const crouch = p.crouch ?? 0;
    // tronco: deitado -> em pé
    this.torso.rotation.x = -st * Math.PI * 0.47 + Math.sin(t * 2.6) * 0.01;
    this.torso.position.y = this.legH + 0.04 - crouch * 0.05 + (p.hop ?? 0) + (w === undefined ? 0 : Math.abs(Math.cos(ph)) * 0.012);
    const sq = p.squash ?? 0;
    this.torso.scale.set(1 + sq * 0.4, 1 - sq * 0.5, 1 + sq * 0.2);
    // cabeça olha pra frente mesmo em pé
    this.head.rotation.set(st * Math.PI * 0.47 + (p.headX ?? 0), p.headY ?? 0, p.headZ ?? 0);
    const kit = !!this.look.kitten;
    this.head.position.set(0, (kit ? 0.13 : 0.13) - st * 0.1, (kit ? 0.27 : 0.3) + st * 0.07);
    // patas
    const sw = w === undefined ? 0 : Math.sin(ph) * 0.55;
    const [fl, fr, bl, br] = this.legs;
    fl.rotation.set(sw + (p.armL ?? 0) - st * 0.2, 0, -(p.spreadL ?? 0));
    fr.rotation.set(-sw + (p.armR ?? 0) - st * 0.2, 0, p.spreadR ?? 0);
    bl.rotation.set(-sw * (1 - st) - crouch * 0.6, 0, 0);
    br.rotation.set(sw * (1 - st) - crouch * 0.6, 0, 0);
    // rabo balança em onda
    const tw = p.tail ?? 1;
    this.tail.forEach((g, i) => {
      g.rotation.x = i === 0 ? (this.look.kitten ? -1.6 : -0.9) + st * 1.2 : -0.18 + Math.sin(t * 3 - i * 0.7) * 0.06 * tw;
      g.rotation.z = Math.sin(t * 2.4 - i * 0.6) * 0.22 * tw;
    });
    this.faceMat.map = catFaceTex(p.face ?? "cute", p.blink ?? 0, !!p.glow);
  }
}
