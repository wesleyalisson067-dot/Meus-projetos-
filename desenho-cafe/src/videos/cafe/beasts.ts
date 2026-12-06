// Bichos do "Café dos cinco gatos": a tartaruga anciã (e a alma dela), o javali do canino branco, o lobo da
// realidade, os quarks com rosto e o rato morto. Mesmo jeito dos bonecos: toon em 3 tons + contorno preto do InkPass,
// rosto em canvas na camada NOINK.
import * as THREE from "three";
import { NOINK } from "../pisa/ink";
import { toon, faceTex, Face } from "./chars";

const INKC = "#241726";
const SPH = new THREE.SphereGeometry(1, 32, 20);
const cap = (len: number, r: number) => { const g = new THREE.CapsuleGeometry(r, len, 4, 10); g.translate(0, -len / 2, 0); return g; };
const cvTex = (w: number, h: number, draw: (g: CanvasRenderingContext2D) => void) => {
  const cv = document.createElement("canvas"); cv.width = w; cv.height = h;
  const g = cv.getContext("2d")!; g.lineCap = "round"; g.lineJoin = "round"; draw(g);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
};
const ghostMat = new THREE.MeshBasicMaterial({ color: new THREE.Color("#9ff0ff").multiplyScalar(1.25), transparent: true, opacity: 0.55, depthWrite: false });

// ------------------------------------------------------------------ tartaruga anciã
export type TurtleFace = "old" | "talk" | "open" | "cough" | "dead" | "happy" | "glow";
const tCache = new Map<string, THREE.CanvasTexture>();
const turtleFaceTex = (e: TurtleFace, blink: number, mouth: number) => {
  const key = `${e}|${blink}|${mouth}`;
  const hit = tCache.get(key); if (hit) return hit;
  const t = cvTex(512, 512, (g) => {
    g.strokeStyle = INKC; g.fillStyle = INKC;
    const ey = 220;
    for (const s of [-1, 1]) {
      const x = 256 + s * 98;
      if (e === "dead") { g.lineWidth = 20; g.beginPath(); g.moveTo(x - 34, ey - 34); g.lineTo(x + 34, ey + 34); g.moveTo(x + 34, ey - 34); g.lineTo(x - 34, ey + 34); g.stroke(); continue; }
      if (e === "cough" || blink >= 1 || e === "happy") { g.lineWidth = 16; g.beginPath(); g.moveTo(x - 36, ey + 4); g.quadraticCurveTo(x, e === "happy" ? ey - 30 : ey + 22, x + 36, ey + 4); g.stroke(); continue; }
      const open = e === "open" || e === "glow";
      const ry = open ? 40 : 30, rx = open ? 30 : 28;
      g.fillStyle = e === "glow" ? "#7affd8" : INKC;
      g.beginPath(); g.ellipse(x, ey, rx, ry, 0, 0, Math.PI * 2); g.fill();
      g.fillStyle = "#ffffff"; g.beginPath(); g.arc(x + 9, ey - 12, 10, 0, 7); g.fill(); g.fillStyle = INKC;
      if (!open) { // pálpebra pesada de velha
        g.fillStyle = "#86a254"; g.beginPath(); g.rect(x - 44, ey - 60, 88, 52 - (blink > 0 ? -18 : 0)); g.fill();
        g.lineWidth = 12; g.beginPath(); g.moveTo(x - 36, ey - 6 + (blink > 0 ? 18 : 0)); g.lineTo(x + 36, ey - 6 + (blink > 0 ? 18 : 0)); g.stroke();
      }
    }
    // sobrancelhas brancas e cabeludas
    g.fillStyle = "#f6f3ea"; g.strokeStyle = INKC; g.lineWidth = 7;
    for (const s of [-1, 1]) {
      g.beginPath(); g.moveTo(256 + s * 40, 150); g.quadraticCurveTo(256 + s * 100, 110, 256 + s * 170, 156); g.quadraticCurveTo(256 + s * 110, 140, 256 + s * 40, 168); g.closePath(); g.fill(); g.stroke();
    }
    // rugas
    g.lineWidth = 6; g.strokeStyle = "rgba(36,23,38,.55)";
    for (const s of [-1, 1]) { g.beginPath(); g.moveTo(256 + s * 150, 250); g.quadraticCurveTo(256 + s * 170, 270, 256 + s * 160, 292); g.stroke(); }
    g.strokeStyle = INKC; g.fillStyle = INKC; g.lineWidth = 13;
    const my = 330;
    if (e === "dead") { g.beginPath(); g.moveTo(200, my); g.lineTo(312, my); g.stroke(); g.fillStyle = "#e86a7a"; g.beginPath(); g.ellipse(286, my + 24, 20, 28, 0, 0, 7); g.fill(); g.stroke(); }
    else if (e === "cough") { g.beginPath(); g.ellipse(256, my + 6, 26, 32, 0, 0, 7); g.fill(); }
    else if (e === "talk" && mouth > 0) { g.beginPath(); g.ellipse(256, my + 4, 40, 10 + 26 * mouth, 0, 0, 7); g.fill(); g.fillStyle = "#e05a62"; g.beginPath(); g.ellipse(256, my + 10 + 10 * mouth, 22, 6 + 8 * mouth, 0, 0, 7); g.fill(); }
    else if (e === "open" || e === "glow") { g.beginPath(); g.ellipse(256, my + 6, 30, 22, 0, 0, 7); g.fill(); }
    else { g.beginPath(); g.moveTo(196, my - 6); g.quadraticCurveTo(256, my + 34, 316, my - 6); g.stroke(); }
    // narinas
    g.fillStyle = INKC; g.beginPath(); g.arc(240, 282, 6, 0, 7); g.arc(272, 282, 6, 0, 7); g.fill();
  });
  tCache.set(key, t); return t;
};
const hexTex = cvTex(512, 512, (g) => {
  g.fillStyle = "#6f8a3c"; g.fillRect(0, 0, 512, 512);
  const R = 58;
  for (let j = -1; j < 7; j++) for (let i = -1; i < 7; i++) {
    const cx = i * R * 1.5, cy = j * R * 1.732 + (i % 2 ? R * 0.866 : 0);
    g.beginPath(); for (let k = 0; k < 6; k++) { const a = (k / 6) * Math.PI * 2; g.lineTo(cx + Math.cos(a) * R * 0.86, cy + Math.sin(a) * R * 0.86); } g.closePath();
    g.fillStyle = (i + j) % 3 === 0 ? "#8aa24c" : (i + j) % 3 === 1 ? "#7d9644" : "#93ab58"; g.fill();
    g.lineWidth = 9; g.strokeStyle = "#3e4f22"; g.stroke();
  }
});
hexTex.wrapS = hexTex.wrapT = THREE.RepeatWrapping; hexTex.repeat.set(2, 1);

export type TurtlePose = { t?: number; headX?: number; headY?: number; ext?: number; face?: TurtleFace; blink?: number; mouth?: number; walk?: number; shake?: number; flip?: number };
export class Turtle {
  root = new THREE.Group(); body = new THREE.Group(); neck = new THREE.Group(); head = new THREE.Group();
  legs: THREE.Group[] = [];
  faceMat: THREE.MeshBasicMaterial;
  ghost: boolean;
  constructor(ghost = false, scale = 1) {
    this.ghost = ghost;
    const M = (c: string) => (ghost ? ghostMat : toon(c));
    const add = (m: THREE.Mesh, p: THREE.Object3D) => { m.castShadow = !ghost; if (ghost) m.layers.set(NOINK); p.add(m); return m; };
    this.root.add(this.body);
    const shellMat = ghost ? ghostMat : new THREE.MeshToonMaterial({ map: hexTex, gradientMap: (toon("#fff") as THREE.MeshToonMaterial).gradientMap });
    const dome = add(new THREE.Mesh(new THREE.SphereGeometry(1, 40, 20, 0, Math.PI * 2, 0, Math.PI / 2), shellMat), this.body);
    dome.scale.set(0.46, 0.4, 0.56); dome.position.y = 0.27;
    const rim = add(new THREE.Mesh(new THREE.TorusGeometry(1, 0.07, 10, 48).rotateX(Math.PI / 2), M("#4f6428")), this.body);
    rim.scale.set(0.47, 1, 0.57); rim.position.y = 0.27;
    const pl = add(new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 0.08, 40), M("#e6d28e")), this.body);
    pl.scale.set(0.44, 1, 0.54); pl.position.y = 0.24;
    const skin = "#8fae5c";
    for (const [sx, sz] of [[-1, 1], [1, 1], [-1, -1], [1, -1]]) {
      const g = new THREE.Group(); g.position.set(sx * 0.33, 0.27, sz * 0.36); this.body.add(g);
      const l = add(new THREE.Mesh(cap(0.16, 0.09), M(skin)), g); void l;
      for (let k = -1; k <= 1; k++) { const toe = add(new THREE.Mesh(SPH, M("#f2ead2")), g); toe.scale.setScalar(0.03); toe.position.set(k * 0.045, -0.24, 0.07); }
      this.legs.push(g);
    }
    const tail = add(new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.16, 10), M(skin)), this.body); tail.position.set(0, 0.24, -0.6); tail.rotation.x = -Math.PI / 2 - 0.3;
    // pescoço + cabeça
    this.neck.position.set(0, 0.33, 0.5); this.body.add(this.neck);
    const nk = add(new THREE.Mesh(new THREE.CapsuleGeometry(0.09, 0.28, 4, 10).translate(0, 0.14, 0), M(skin)), this.neck); void nk;
    this.head.position.set(0, 0.32, 0); this.neck.add(this.head);
    const hd = add(new THREE.Mesh(SPH, M(skin)), this.head); hd.scale.set(0.17, 0.155, 0.19);
    this.faceMat = new THREE.MeshBasicMaterial({ map: turtleFaceTex("old", 0, 0), transparent: true, depthWrite: false });
    const face = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 0.3), this.faceMat); face.position.set(0, 0.0, 0.178); face.layers.set(NOINK); face.renderOrder = 3; this.head.add(face);
    if (ghost) (face.material as THREE.MeshBasicMaterial).opacity = 0.8;
    const bd = add(new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.22, 12), M("#f6f3ea")), this.head); bd.position.set(0, -0.2, 0.1); bd.rotation.x = Math.PI + 0.35;
    if (!ghost) {
      const gm = toon("#3a3550");
      for (const s of [-1, 1]) { const r = new THREE.Mesh(new THREE.TorusGeometry(0.045, 0.008, 6, 20), gm); r.position.set(s * 0.055, 0.012, 0.185); this.head.add(r); }
      const br = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.008, 0.008), gm); br.position.set(0, 0.02, 0.19); this.head.add(br);
    }
    this.root.scale.setScalar(scale);
  }
  pose(p: TurtlePose) {
    const t = p.t ?? 0, ext = p.ext ?? 0.6, w = p.walk;
    this.neck.rotation.x = 0.55 + ext * 0.45 + (p.headX ?? 0) * 0.3;
    this.neck.scale.y = 0.7 + ext * 0.4;
    this.neck.rotation.y = (p.headY ?? 0) * 0.6;
    this.head.rotation.x = -this.neck.rotation.x + (p.headX ?? 0) + Math.sin(t * 1.6) * 0.03;
    this.head.rotation.y = (p.headY ?? 0) * 0.4;
    this.head.rotation.z = (p.shake ?? 0) * Math.sin(t * 40) * 0.12;
    this.body.position.y = Math.sin(t * 1.9) * 0.004 + (w === undefined ? 0 : Math.abs(Math.sin(w * Math.PI * 2)) * 0.01);
    this.legs.forEach((l, i) => { l.rotation.x = w === undefined ? 0 : Math.sin(w * Math.PI * 2 + (i === 0 || i === 3 ? 0 : Math.PI)) * 0.4; });
    const fl = p.flip ?? 0;
    this.body.rotation.z = fl * Math.PI; this.body.position.y += fl * 0.55;
    this.faceMat.map = turtleFaceTex(p.face ?? "old", p.blink ?? 0, Math.round((p.mouth ?? 0) * 3) / 3);
  }
}

// ------------------------------------------------------------------ javali e lobo
export type BeastFace = "calm" | "angry" | "glow" | "greedy" | "shut";
const bCache = new Map<string, THREE.CanvasTexture>();
const beastFaceTex = (kind: "boar" | "wolf", e: BeastFace, blink: number) => {
  const key = `${kind}|${e}|${blink}`;
  const hit = bCache.get(key); if (hit) return hit;
  const t = cvTex(512, 512, (g) => {
    const ey = 250;
    for (const s of [-1, 1]) {
      const x = 256 + s * 110;
      if (e === "shut" || blink >= 1) { g.strokeStyle = INKC; g.lineWidth = 18; g.beginPath(); g.moveTo(x - 40, ey); g.quadraticCurveTo(x, ey + 24, x + 40, ey); g.stroke(); continue; }
      const glow = e === "glow" || (kind === "wolf" && e === "angry");
      g.fillStyle = glow ? "#ff3a2a" : e === "greedy" ? "#ffd23a" : "#ffffff";
      g.beginPath(); g.ellipse(x, ey, 44, blink > 0 ? 18 : 38, 0, 0, 7); g.fill();
      g.strokeStyle = INKC; g.lineWidth = 12; g.stroke();
      g.fillStyle = glow ? "#3a0000" : INKC; g.beginPath(); g.ellipse(x + s * -6, ey + 4, glow ? 8 : 18, blink > 0 ? 10 : 24, 0, 0, 7); g.fill();
      if (!glow) { g.fillStyle = "#fff"; g.beginPath(); g.arc(x + 2, ey - 8, 7, 0, 7); g.fill(); }
      // sobrancelha brava
      g.strokeStyle = INKC; g.lineWidth = 24;
      g.beginPath();
      if (e === "calm") { g.moveTo(x - 50, ey - 62); g.lineTo(x + 50, ey - 62); }
      else { g.moveTo(x - s * 56, ey - 76); g.lineTo(x + s * 50, ey - 40); }
      g.stroke();
    }
  });
  bCache.set(key, t); return t;
};

export type BeastPose = { t?: number; walk?: number; headX?: number; headY?: number; jaw?: number; face?: BeastFace; blink?: number; crouch?: number; rear?: number };
export class Beast {
  root = new THREE.Group(); body = new THREE.Group(); head = new THREE.Group(); jaw = new THREE.Group();
  legs: THREE.Group[] = []; tail: THREE.Group[] = [];
  faceMat: THREE.MeshBasicMaterial; eyes: THREE.Mesh[] = [];
  kind: "boar" | "wolf"; legH: number;
  constructor(kind: "boar" | "wolf", scale = 1) {
    this.kind = kind;
    const boar = kind === "boar";
    const add = (m: THREE.Mesh, p: THREE.Object3D) => { m.castShadow = true; p.add(m); return m; };
    const fur = toon(boar ? "#5e3d2c" : "#7d8594"), dark = toon(boar ? "#3a241a" : "#565d6b"), belly = toon(boar ? "#8a6048" : "#cfd4dc");
    const L = (this.legH = boar ? 0.3 : 0.5);
    this.body.position.y = L + (boar ? 0.3 : 0.28); this.root.add(this.body);
    const b = add(new THREE.Mesh(SPH, fur), this.body); b.scale.set(boar ? 0.42 : 0.33, boar ? 0.4 : 0.34, boar ? 0.66 : 0.7);
    const bl = add(new THREE.Mesh(SPH, belly), this.body); bl.scale.set(boar ? 0.34 : 0.26, 0.26, boar ? 0.5 : 0.55); bl.position.y = -0.14;
    if (boar) for (let i = 0; i < 9; i++) { const c = add(new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.18, 6), dark), this.body); const a = -0.9 + i * 0.22; c.position.set(0, Math.cos(a) * 0.4, Math.sin(a) * 0.6); c.rotation.x = a; }
    else { const ruff = add(new THREE.Mesh(SPH, belly), this.body); ruff.scale.set(0.3, 0.32, 0.25); ruff.position.set(0, 0.05, 0.5); }
    // cabeça
    this.head.position.set(0, boar ? 0.12 : 0.28, boar ? 0.66 : 0.72); this.body.add(this.head);
    const hd = add(new THREE.Mesh(SPH, fur), this.head); hd.scale.set(boar ? 0.3 : 0.25, boar ? 0.28 : 0.24, boar ? 0.3 : 0.27);
    if (boar) {
      const sn = add(new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.15, 0.26, 24).rotateX(Math.PI / 2), toon("#c98e78")), this.head); sn.position.set(0, -0.06, 0.32);
      const disc = add(new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.02, 24).rotateX(Math.PI / 2), toon("#e8a898")), this.head); disc.position.set(0, -0.06, 0.455);
      for (const s of [-1, 1]) { const n = new THREE.Mesh(SPH, toon(INKC)); n.scale.set(0.025, 0.035, 0.01); n.position.set(s * 0.045, -0.06, 0.467); this.head.add(n); }
      // os caninos brancos (presas)
      for (const s of [-1, 1]) {
        const tk = add(new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.032, 8, 20, Math.PI * 0.62), toon("#fbfaf0")), this.head);
        tk.position.set(s * 0.15, -0.02, 0.36); tk.rotation.set(0, s > 0 ? 0 : Math.PI, Math.PI * 0.95); tk.scale.set(1, 1, 1);
      }
      for (const s of [-1, 1]) { const e = add(new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.16, 4), dark), this.head); e.position.set(s * 0.2, 0.24, -0.02); e.rotation.z = -s * 0.5; }
      this.jaw.position.set(0, -0.17, 0.12); this.head.add(this.jaw);
      const jw = add(new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.06, 0.3), toon("#b07a64")), this.jaw); jw.position.set(0, 0, 0.12);
      const tongue = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.02, 0.22), toon("#e05a62")); tongue.position.set(0, 0.035, 0.12); this.jaw.add(tongue);
    } else {
      const sn = add(new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.42, 20).rotateX(Math.PI / 2), fur), this.head); sn.position.set(0, -0.04, 0.32);
      const nose = add(new THREE.Mesh(SPH, toon(INKC)), this.head); nose.scale.setScalar(0.05); nose.position.set(0, -0.01, 0.52);
      for (const s of [-1, 1]) { const e = add(new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.26, 4), fur), this.head); e.position.set(s * 0.14, 0.26, -0.02); e.rotation.z = -s * 0.25; }
      this.jaw.position.set(0, -0.12, 0.12); this.head.add(this.jaw);
      const jw = add(new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.34, 16).rotateX(Math.PI / 2), belly), this.jaw); jw.position.set(0, 0, 0.18);
      for (const s of [-1, 1]) { const fang = new THREE.Mesh(new THREE.ConeGeometry(0.02, 0.07, 6), toon("#ffffff")); fang.position.set(s * 0.06, -0.06, 0.38); fang.rotation.x = Math.PI; this.head.add(fang); }
      // olhos vermelhos que brilham (bloom)
      for (const s of [-1, 1]) { const ge = new THREE.Mesh(SPH, new THREE.MeshBasicMaterial({ color: new THREE.Color("#ff2a1a").multiplyScalar(3) })); ge.scale.setScalar(0.03); ge.position.set(s * 0.09, 0.07, 0.24); ge.layers.set(NOINK); this.head.add(ge); this.eyes.push(ge); }
    }
    this.faceMat = new THREE.MeshBasicMaterial({ map: beastFaceTex(kind, "calm", 0), transparent: true, depthWrite: false });
    const face = new THREE.Mesh(new THREE.PlaneGeometry(boar ? 0.42 : 0.36, boar ? 0.42 : 0.36), this.faceMat);
    face.position.set(0, boar ? 0.1 : 0.06, boar ? 0.265 : 0.235); face.layers.set(NOINK); face.renderOrder = 3; this.head.add(face);
    // patas
    const lg = cap(L, boar ? 0.07 : 0.06);
    for (const [sx, sz] of [[-1, 1], [1, 1], [-1, -1], [1, -1]]) {
      const g = new THREE.Group(); g.position.set(sx * (boar ? 0.24 : 0.18), -0.1, sz * (boar ? 0.38 : 0.45)); this.body.add(g);
      add(new THREE.Mesh(lg, fur), g);
      const hoof = add(new THREE.Mesh(SPH, boar ? toon("#1d1820") : belly), g); hoof.scale.set(0.08, 0.05, 0.1); hoof.position.set(0, -L - 0.12, 0.02);
      this.legs.push(g);
    }
    // rabo
    let parent: THREE.Object3D = this.body;
    for (let i = 0; i < (boar ? 3 : 5); i++) {
      const g = new THREE.Group(); g.position.set(0, i === 0 ? 0.15 : boar ? 0.08 : 0.12, i === 0 ? (boar ? -0.62 : -0.66) : 0); parent.add(g);
      const m = add(new THREE.Mesh(boar ? new THREE.CapsuleGeometry(0.02, 0.08, 4, 6).translate(0, 0.04, 0) : SPH, boar ? dark : (i > 2 ? belly : fur)), g);
      if (!boar) { m.scale.set(0.09 + i * 0.01, 0.1, 0.09 + i * 0.01); m.position.y = 0.06; }
      this.tail.push(g); parent = g;
    }
    this.root.scale.setScalar(scale);
  }
  pose(p: BeastPose) {
    const t = p.t ?? 0, w = p.walk, ph = w === undefined ? 0 : w * Math.PI * 2;
    const rear = p.rear ?? 0;
    this.body.rotation.x = -rear * 0.9 + Math.sin(t * 2.2) * 0.012;
    this.body.position.y = this.legH + (this.kind === "boar" ? 0.3 : 0.28) - (p.crouch ?? 0) * 0.12 + (w === undefined ? 0 : Math.abs(Math.cos(ph)) * 0.03) + rear * 0.35;
    this.head.rotation.set((p.headX ?? 0) + rear * 0.6, p.headY ?? 0, 0);
    this.jaw.rotation.x = (p.jaw ?? 0) * 0.7;
    const sw = w === undefined ? 0 : Math.sin(ph) * 0.5;
    this.legs.forEach((l, i) => { l.rotation.x = (i === 0 || i === 3 ? sw : -sw) + (i < 2 ? -rear * 0.8 : rear * 0.9); });
    this.tail.forEach((g, i) => { g.rotation.x = i === 0 ? (this.kind === "boar" ? -2.2 : -2.0) : -0.3 + Math.sin(t * 3 - i) * 0.1; g.rotation.z = Math.sin(t * 2.6 - i * 0.7) * 0.25; });
    this.faceMat.map = beastFaceTex(this.kind, p.face ?? "calm", p.blink ?? 0);
    this.eyes.forEach((e) => (e.visible = (p.face ?? "calm") === "glow" || (p.face ?? "calm") === "angry"));
  }
}

// ------------------------------------------------------------------ quark (bolinha com rosto) e glúon (mola)
export class Quark {
  root = new THREE.Group(); faceMat: THREE.MeshBasicMaterial;
  constructor(col: string, r = 0.3) {
    const b = new THREE.Mesh(new THREE.SphereGeometry(0.3, 36, 24), toon(col)); b.castShadow = true; this.root.add(b);
    const glow = new THREE.Mesh(new THREE.SphereGeometry(0.33, 24, 16), new THREE.MeshBasicMaterial({ color: new THREE.Color(col).multiplyScalar(0.9), transparent: true, opacity: 0.25, depthWrite: false }));
    glow.layers.set(NOINK); this.root.add(glow);
    this.faceMat = new THREE.MeshBasicMaterial({ map: faceTex("smile", false, 0), transparent: true, depthWrite: false });
    const f = new THREE.Mesh(new THREE.PlaneGeometry(0.52, 0.52), this.faceMat); f.position.z = 0.29; f.layers.set(NOINK); f.renderOrder = 3; this.root.add(f);
    this.root.scale.setScalar(r / 0.3);
  }
  face(e: Face, blink = 0, mouth = 0) { this.faceMat.map = faceTex(e, false, blink, Math.round(mouth * 3) / 3); }
}
const HELIX = (() => {
  const pts: THREE.Vector3[] = [];
  for (let i = 0; i <= 160; i++) { const u = i / 160, a = u * Math.PI * 2 * 7; pts.push(new THREE.Vector3(Math.cos(a) * 0.06, u, Math.sin(a) * 0.06)); }
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 320, 0.014, 6);
})();
export const gluon = () => {
  const m = new THREE.Mesh(HELIX, new THREE.MeshBasicMaterial({ color: new THREE.Color("#ffd84a").multiplyScalar(1.8) }));
  m.layers.set(NOINK); return m;
};
const _up = new THREE.Vector3(0, 1, 0);
export const stretch = (m: THREE.Object3D, a: THREE.Vector3, b: THREE.Vector3, thick = 1) => {
  const d = b.clone().sub(a); const len = d.length();
  m.position.copy(a); m.quaternion.setFromUnitVectors(_up, d.normalize()); m.scale.set(thick, len, thick);
};

// ------------------------------------------------------------------ rato morto (patas pro alto, olho de X, moscas)
export const deadRat = () => {
  const g = new THREE.Group();
  const fur = toon("#8d8a96"), pink = toon("#f2a0b0");
  const body = new THREE.Mesh(SPH, fur); body.scale.set(0.11, 0.075, 0.17); body.position.y = 0.075; body.castShadow = true; g.add(body);
  const head = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.16, 16).rotateX(Math.PI / 2), fur); head.position.set(0, 0.08, 0.2); head.castShadow = true; g.add(head);
  const nose = new THREE.Mesh(SPH, pink); nose.scale.setScalar(0.018); nose.position.set(0, 0.08, 0.28); g.add(nose);
  for (const s of [-1, 1]) { const e = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.012, 16).rotateX(Math.PI / 2), pink); e.position.set(s * 0.06, 0.14, 0.15); g.add(e); }
  for (const [sx, sz] of [[-1, 1], [1, 1], [-1, -1], [1, -1]]) { const l = new THREE.Mesh(new THREE.CapsuleGeometry(0.012, 0.07, 4, 6), pink); l.position.set(sx * 0.06, 0.16, sz * 0.08); l.rotation.z = sx * 0.3; g.add(l); }
  const tail = new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.01, 6, 20, Math.PI * 1.2), pink); tail.position.set(0.08, 0.04, -0.18); tail.rotation.x = Math.PI / 2; g.add(tail);
  const xs = cvTex(256, 128, (c) => { c.strokeStyle = INKC; c.lineWidth = 14; for (const x of [70, 186]) { c.beginPath(); c.moveTo(x - 26, 38); c.lineTo(x + 26, 90); c.moveTo(x + 26, 38); c.lineTo(x - 26, 90); c.stroke(); } });
  const xm = new THREE.Mesh(new THREE.PlaneGeometry(0.12, 0.06), new THREE.MeshBasicMaterial({ map: xs, transparent: true, depthWrite: false }));
  xm.position.set(0, 0.125, 0.19); xm.rotation.x = -Math.PI / 2 + 0.5; xm.layers.set(NOINK); g.add(xm);
  const flies: THREE.Group[] = [];
  for (let i = 0; i < 3; i++) {
    const fl = new THREE.Group();
    const fb = new THREE.Mesh(SPH, toon("#1d1820")); fb.scale.setScalar(0.014); fl.add(fb);
    for (const s of [-1, 1]) { const wg = new THREE.Mesh(SPH, new THREE.MeshBasicMaterial({ color: "#eaf6ff", transparent: true, opacity: 0.8 })); wg.scale.set(0.014, 0.004, 0.009); wg.position.set(s * 0.014, 0.008, 0); wg.layers.set(NOINK); fl.add(wg); }
    g.add(fl); flies.push(fl);
  }
  return { g, flies };
};
