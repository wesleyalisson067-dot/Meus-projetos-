// Bonecos 3D de verdade (modo 3D da skill desenho-animado, a partir do Char do Santos Dumont): cabeça cor de pele com
// cabelo, corpo de feijão na cor da roupa, braços e pernas de dois pedaços com cotovelo e joelho, mãozinha e sapato
// redondos, rosto desenhado em canvas na frente da cabeça (camada NOINK). Aqui ganham as 19 expressões dos bonecos 2D
// da série (bocejo, sono, tontura, alívio…), a pose sentada (com perna cruzada), a pose de queda e o sorvete na mão.
// Recebem a mesma roupa (Outfit) e as mesmas opções (FrontOpts) que os cartões 2D, então as cenas não mudam.
import * as THREE from "three";
import { NOINK } from "../bridge/ink";
import type { Outfit, Expr, FrontOpts } from "../bridge/toon";

const GRAD = (() => {
  const d = new Uint8Array([200, 236, 255]);
  const t = new THREE.DataTexture(d, 3, 1, THREE.RedFormat);
  t.minFilter = THREE.NearestFilter; t.magFilter = THREE.NearestFilter; t.needsUpdate = true;
  return t;
})();
const mats = new Map<string, THREE.MeshToonMaterial>();
export const toon = (c: string) => {
  let m = mats.get(c);
  if (!m) { m = new THREE.MeshToonMaterial({ color: c, gradientMap: GRAD }); mats.set(c, m); }
  return m;
};
const mixHex = (a: string, b: string, k: number) => "#" + new THREE.Color(a).lerp(new THREE.Color(b), k).getHexString();

// ---------------------------------------------------------------- rosto
const INKC = "#141012", BROW = "#4a2c1c", LIP = "#6e1a1e";
type EyeK = "dot" | "small" | "lid" | "slit" | "happy" | "dash" | "squeeze" | "shock" | "spiral";
type MouthK = "dash" | "frown" | "smirk" | "smile" | "smileWide" | "grin" | "laugh" | "o" | "O" | "wave" | "teeth" | "lick";
const FACE: Record<Expr, { eye: [EyeK, EyeK]; brow: [number, number]; mouth: MouthK }> = {
  neutral: { eye: ["dot", "dot"], brow: [0, -1], mouth: "dash" },
  stern: { eye: ["lid", "lid"], brow: [3, -2], mouth: "frown" },
  grin: { eye: ["happy", "happy"], brow: [-3, -3], mouth: "grin" },
  laugh: { eye: ["squeeze", "squeeze"], brow: [-4, -4], mouth: "laugh" },
  whistle: { eye: ["dash", "dash"], brow: [-2, -4], mouth: "o" },
  nervous: { eye: ["small", "small"], brow: [-3, 2], mouth: "wave" },
  shock: { eye: ["shock", "shock"], brow: [-7, -6], mouth: "O" },
  relief: { eye: ["happy", "happy"], brow: [-2, 1], mouth: "smileWide" },
  relief_open: { eye: ["happy", "happy"], brow: [-2, 1], mouth: "grin" },
  dazed: { eye: ["spiral", "spiral"], brow: [-3, 2], mouth: "wave" },
  pained: { eye: ["squeeze", "lid"], brow: [-3, 2], mouth: "teeth" },
  smile: { eye: ["dot", "dot"], brow: [0, -1], mouth: "smirk" },
  smile_closed: { eye: ["happy", "happy"], brow: [0, -1], mouth: "smile" },
  lick: { eye: ["dot", "dot"], brow: [0, -1], mouth: "lick" },
  angry: { eye: ["dot", "dot"], brow: [8, -4], mouth: "frown" },
  angry_talk: { eye: ["dot", "dot"], brow: [8, -4], mouth: "O" },
  yawn: { eye: ["squeeze", "squeeze"], brow: [3, 4], mouth: "O" },
  sleep: { eye: ["dash", "dash"], brow: [0, 0], mouth: "dash" },
  worried: { eye: ["dot", "dot"], brow: [-4, 3], mouth: "wave" },
};
const faceCache = new Map<string, THREE.CanvasTexture>();
/** rosto 512 x 512: olhos, sobrancelhas e boca por expressão; blink 0..1 fecha os olhos abertos; look move as pupilas */
export const faceTex = (expr: Expr, blink: number, look: number) => {
  const lk = Math.round(look * 2) / 2;
  const key = `${expr}|${blink}|${lk}`;
  const hit = faceCache.get(key);
  if (hit) return hit;
  const cv = document.createElement("canvas");
  cv.width = cv.height = 512;
  const g = cv.getContext("2d")!;
  g.fillStyle = INKC; g.strokeStyle = INKC; g.lineCap = "round"; g.lineJoin = "round";
  const F = FACE[expr] ?? FACE.neutral;
  const ey = 236, ex = [178, 334];
  const ell = (x: number, y: number, rx: number, ry: number) => { g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); g.fill(); };
  const shine = (_x: number, _y: number, _r: number) => {}; // low-poly: olho preto liso, sem brilho
  const eye = (kind: EyeK, x: number, side: number) => {
    const open = kind === "dot" || kind === "small" || kind === "shock" || kind === "lid";
    if (open && blink >= 1) kind = "dash";
    const px = x + lk * 10;
    g.lineWidth = 16;
    switch (kind) {
      case "dot": case "small": {
        const rx = kind === "dot" ? 34 : 25, ry = (kind === "dot" ? 36 : 27) * (blink > 0 ? 0.45 : 1);
        ell(px, ey, rx, ry); shine(px + rx * 0.3, ey - ry * 0.38, rx * 0.34); break;
      }
      case "lid": {
        const ry = 30 * (blink > 0 ? 0.5 : 1);
        g.beginPath(); g.ellipse(px, ey - 4, 25, ry, 0, 0, Math.PI); g.fill();
        g.beginPath(); g.moveTo(x - 32, ey - 6); g.lineTo(x + 32, ey - 6); g.stroke(); break;
      }
      case "slit": g.beginPath(); g.moveTo(x - 30, ey + 4); g.lineTo(x + 30, ey + 4); g.stroke(); break;
      case "shock": {
        const ry = 48 * (blink > 0 ? 0.5 : 1);
        ell(px, ey - 4, 38, ry * 0.92); break;
      }
      case "happy": g.beginPath(); g.moveTo(x - 30, ey + 10); g.quadraticCurveTo(x, ey - 36, x + 30, ey + 10); g.stroke(); break;
      case "dash": g.beginPath(); g.moveTo(x - 30, ey + 6); g.quadraticCurveTo(x, ey + 18, x + 30, ey + 6); g.stroke(); break;
      case "squeeze": g.beginPath(); g.moveTo(x - 30 * side, ey - 18); g.lineTo(x + 26 * side, ey + 2); g.lineTo(x - 30 * side, ey + 22); g.stroke(); break;
      case "spiral": {
        g.lineWidth = 8; g.beginPath();
        for (let a = 0; a < Math.PI * 5; a += 0.2) { const r = 4 + a * 2.4; const X = x + Math.cos(a * side) * r, Y = ey + Math.sin(a * side) * r; if (a === 0) g.moveTo(X, Y); else g.lineTo(X, Y); }
        g.stroke(); break;
      }
    }
  };
  // bochechas rosadas (cor viva no rosto)
  for (const x of [ex[0] - 22, ex[1] + 22]) { const gr = g.createRadialGradient(x, 318, 4, x, 318, 46); gr.addColorStop(0, "rgba(255,110,130,0.55)"); gr.addColorStop(1, "rgba(255,110,130,0)"); g.fillStyle = gr; g.fillRect(x - 50, 268, 100, 100); }
  g.fillStyle = INKC;
  eye(F.eye[0], ex[0], -1); eye(F.eye[1], ex[1], 1);
  // sobrancelhas: [interna, externa] (+ = desce), 1 u ~ 5 px
  // sobrancelhas: barrinhas retas marrons
  g.lineWidth = 26; g.lineCap = "butt"; g.strokeStyle = BROW;
  const by = expr === "shock" ? 146 : 168;
  for (const [x, s] of [[ex[0], -1], [ex[1], 1]] as [number, number][]) {
    g.beginPath(); g.moveTo(x + 44 * s, by + F.brow[1] * 5); g.lineTo(x - 40 * s, by + F.brow[0] * 5); g.stroke();
  }
  g.lineCap = "round"; g.strokeStyle = LIP; g.fillStyle = LIP;
  // boca
  const mx = 256, my = 352;
  g.lineWidth = 16;
  const red = (x: number, y: number, rx: number, ry: number) => { g.fillStyle = "#d4555c"; ell(x, y, rx, ry); g.fillStyle = LIP; };
  switch (F.mouth) {
    case "dash": g.beginPath(); g.moveTo(mx - 30, my + 4); g.lineTo(mx + 30, my + 4); g.stroke(); break;
    case "frown": g.beginPath(); g.moveTo(mx - 38, my + 22); g.quadraticCurveTo(mx, my - 14, mx + 38, my + 22); g.stroke(); break;
    case "smirk": g.beginPath(); g.moveTo(mx - 40, my - 6); g.quadraticCurveTo(mx, my + 34, mx + 44, my - 12); g.stroke(); break;
    case "smile": g.beginPath(); g.moveTo(mx - 52, my - 12); g.quadraticCurveTo(mx, my + 48, mx + 52, my - 12); g.stroke(); break;
    case "smileWide": g.beginPath(); g.moveTo(mx - 64, my - 16); g.quadraticCurveTo(mx, my + 58, mx + 64, my - 16); g.stroke(); break;
    case "grin": case "laugh": {
      const d = F.mouth === "laugh" ? 120 : 92;
      g.beginPath(); g.moveTo(mx - 64, my - 18); g.quadraticCurveTo(mx, my + d, mx + 64, my - 18); g.closePath(); g.fill();
      red(mx, my + d * 0.36, 30, 15); break;
    }
    case "o": ell(mx + 6, my + 8, 17, 19); break;
    case "O": ell(mx, my + 14, 34, 48); red(mx, my + 38, 20, 12); break;
    case "wave": {
      g.lineWidth = 13; g.beginPath();
      for (let i = 0; i <= 12; i++) { const X = mx - 48 + i * 8, Y = my + 6 + 8 * Math.sin(i * 1.3); if (i) g.lineTo(X, Y); else g.moveTo(X, Y); }
      g.stroke(); break;
    }
    case "teeth": {
      g.fillStyle = "#ffffff"; g.fillRect(mx - 46, my - 10, 92, 36); g.fillStyle = LIP;
      g.lineWidth = 9; g.strokeRect(mx - 46, my - 10, 92, 36); g.beginPath(); g.moveTo(mx - 46, my + 8); g.lineTo(mx + 46, my + 8); g.stroke();
      break;
    }
    case "lick": {
      g.beginPath(); g.moveTo(mx - 44, my - 6); g.quadraticCurveTo(mx, my + 30, mx + 44, my - 6); g.stroke();
      red(mx + 22, my + 24, 18, 22); break;
    }
  }
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  faceCache.set(key, t);
  return t;
};

// ---------------------------------------------------------------- corpo (low-poly: facetas chapadas, membros de bloco)
const lpMats = new Map<string, THREE.MeshLambertMaterial>();
/** material low-poly: cada faceta com um tom (flatShading); a geometria guarda normais lisas, então o contorno não
 *  desenha as facetas */
export const lp = (c: string, glow = 0.36, sat = true) => {
  const key = c + "|" + glow + "|" + sat;
  let m = lpMats.get(key);
  if (!m) {
    // cores vivas: satura um pouco; glow = quanto da cor ela emite sozinha (sombra mais clara, quase brilhando)
    const col = new THREE.Color(c), hsl = { h: 0, s: 0, l: 0 };
    if (sat) { col.getHSL(hsl); col.setHSL(hsl.h, Math.min(1, hsl.s * 1.18 + 0.04), hsl.l); }
    m = new THREE.MeshLambertMaterial({ color: col, flatShading: true, emissive: col.clone().multiplyScalar(glow) });
    lpMats.set(key, m);
  }
  return m;
};
/** pele: clara, viva e quase brilhando (mais luz própria que a roupa) */
export const skinMat = (c: string) => {
  const col = new THREE.Color(c), hsl = { h: 0, s: 0, l: 0 };
  col.getHSL(hsl); const kl = Math.max(0, Math.min(1, (hsl.l - 0.6) / 0.22));
  col.setHSL(hsl.h, hsl.s + (1 - hsl.s) * 0.2 * kl, Math.min(0.9, hsl.l + (1 - hsl.l) * 0.12));
  // pele clara brilha mais; pele morena brilha menos, pra não virar laranja
  return lp("#" + col.getHexString(), 0.34 + 0.4 * kl, false);
};
const prism = (len: number, r: number, sides = 7) => { const g = new THREE.CylinderGeometry(r * 0.94, r, len, sides); g.translate(0, -len / 2, 0); return g; };
const ico = (r: number, d = 1) => new THREE.IcosahedronGeometry(r, d);
const G = {
  head: ico(0.3, 2),
  upperArm: prism(0.22, 0.046), lowerArm: prism(0.22, 0.043),
  thigh: prism(0.27, 0.066, 8), shin: prism(0.27, 0.052),
  hand: ico(0.072), elbow: ico(0.046), knee: ico(0.054),
  sleeve: ico(0.096), shoe: new THREE.BoxGeometry(0.12, 0.08, 0.21),
  torso: (() => { const g = new THREE.CylinderGeometry(0.19, 0.228, 0.5, 8); g.scale(1, 1, 0.72); g.rotateY(Math.PI / 8); return g; })(),
  shorts: (() => { const g = new THREE.CylinderGeometry(0.2, 0.226, 0.2, 8); g.scale(1, 1, 0.74); g.rotateY(Math.PI / 8); return g; })(),
  face: new THREE.PlaneGeometry(0.52, 0.52),
};
class Limb {
  root = new THREE.Group(); mid = new THREE.Group(); tip = new THREE.Group();
  m1: THREE.Mesh; m2: THREE.Mesh;
  constructor(parent: THREE.Object3D, a: THREE.BufferGeometry, b: THREE.BufferGeometry, private la: number, private lb: number, mat: THREE.Material) {
    const m1 = new THREE.Mesh(a, mat), m2 = new THREE.Mesh(b, mat);
    this.m1 = m1; this.m2 = m2;
    m1.castShadow = m2.castShadow = true;
    this.root.add(m1); this.mid.position.y = -la; this.root.add(this.mid); this.mid.add(m2);
    this.tip.position.y = -lb; this.mid.add(this.tip);
    parent.add(this.root);
  }
  /** estica o membro (desenho animado): k = 1 tamanho normal */
  stretch(k: number) { this.m1.scale.y = k; this.m2.scale.y = k; this.mid.position.y = -this.la * k; this.tip.position.y = -this.lb * k; }
  /** IK de dois ossos: põe a ponta (mão/pé) em `target` (coordenadas do pai), cotovelo puxado pra `pole` */
  reach(target: THREE.Vector3, pole: THREE.Vector3) {
    const S = this.root.position, d0 = IK.d.copy(target).sub(S), d = Math.max(1e-4, d0.length());
    const L0 = this.la + this.lb, k = Math.max(1, d / (L0 * 0.97));
    this.stretch(k);
    const a = this.la * k, b = this.lb * k;
    const u = IK.u.copy(d0).divideScalar(d);
    const w = IK.w.copy(pole).addScaledVector(u, -pole.dot(u));
    if (w.lengthSq() < 1e-6) w.set(0, 0, -1).addScaledVector(u, u.z);
    w.normalize();
    const cA = Math.min(1, Math.max(-1, (a * a + d * d - b * b) / (2 * a * d))), sA = Math.sqrt(1 - cA * cA);
    const e1 = IK.e1.copy(u).multiplyScalar(cA).addScaledVector(w, sA).normalize();
    const E = IK.E.copy(S).addScaledVector(e1, a);
    const e2 = IK.e2.copy(target).sub(E).normalize();
    const cC = Math.min(1, Math.max(-1, e1.dot(e2)));
    const bend = Math.acos(cC);
    const Y = IK.Y.copy(e1).negate();
    const Z = IK.Z.copy(e2).addScaledVector(e1, -cC);
    if (Z.lengthSq() < 1e-6) Z.copy(w).negate(); 
    Z.normalize();
    const X = IK.X.crossVectors(Y, Z).normalize();
    IK.m.makeBasis(X, Y, Z);
    this.root.quaternion.setFromRotationMatrix(IK.m);
    this.mid.rotation.set(-bend, 0, 0);
  }
}
const IK = { d: new THREE.Vector3(), u: new THREE.Vector3(), w: new THREE.Vector3(), e1: new THREE.Vector3(), e2: new THREE.Vector3(), E: new THREE.Vector3(),
  X: new THREE.Vector3(), Y: new THREE.Vector3(), Z: new THREE.Vector3(), m: new THREE.Matrix4(), t: new THREE.Vector3(), p: new THREE.Vector3() };
/** sorvete de casquinha (pra mão direita) */
const iceCream = () => {
  const g = new THREE.Group();
  const cone = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.2, 14), toon("#d9a35a")); cone.rotation.x = Math.PI; cone.position.y = 0.06;
  const s1 = new THREE.Mesh(new THREE.SphereGeometry(0.075, 16, 12), toon("#ff9ab8")); s1.position.y = 0.19;
  const s2 = new THREE.Mesh(new THREE.SphereGeometry(0.06, 16, 12), toon("#fff1d6")); s2.position.y = 0.28;
  for (const m of [cone, s1, s2]) { m.castShadow = true; g.add(m); }
  return g;
};

/** pose livre: braço [pra frente, pro lado, cotovelo] (rad); legs [coxaE, joelhoE, abertura, coxaD, joelhoD] */
export type Pose3 = { armL?: [number, number, number, number?]; armR?: [number, number, number, number?]; lean?: number; hop?: number; nod?: number; legs?: [number, number, number, number, number]; yaw?: number; turn?: number;
  /** IK: mão esquerda/direita num ponto do corpo (x pro lado do braço direito, y pra cima a partir do chão, z pra frente) */
  handL?: [number, number, number]; handR?: [number, number, number]; poleL?: [number, number, number]; poleR?: [number, number, number] };
export class Char3D {
  root = new THREE.Group();
  hips = new THREE.Group();
  body = new THREE.Group();
  head = new THREE.Group();
  armL: Limb; armR: Limb; legL: Limb; legR: Limb;
  hold = new THREE.Group();
  faceMat: THREE.MeshBasicMaterial;
  cone: THREE.Group;
  constructor(o: Outfit) {
    const skin = o.skin ?? "#ffe0bf";
    const add = <T extends THREE.Mesh>(m: T, parent: THREE.Object3D) => { m.castShadow = true; m.receiveShadow = false; parent.add(m); return m; };
    // tronco de bloco na cor da camiseta + bermuda
    const torso = add(new THREE.Mesh(G.torso, lp(o.jacket)), this.body); torso.position.y = 0.33;
    const shorts = add(new THREE.Mesh(G.shorts, lp(o.pants)), this.body); shorts.position.y = 0.04;
    this.body.position.y = 0.6;
    this.hips.add(this.body);
    // cabeça facetada + rosto + nariz + cabelo de cuia
    const head = add(new THREE.Mesh(G.head, skinMat(skin)), this.head);
    head.scale.set(1.04, 0.95, 0.94);
    this.faceMat = new THREE.MeshBasicMaterial({ map: faceTex("smile", 0, 0), transparent: true, depthWrite: false });
    const face = new THREE.Mesh(G.face, this.faceMat);
    face.position.set(0, -0.015, 0.286); face.layers.set(NOINK); face.renderOrder = 2;
    this.head.add(face);
    const nose = add(new THREE.Mesh(ico(0.042), skinMat(mixHex(skin, "#e08a6a", 0.15))), this.head);
    nose.position.set(0, -0.045, 0.29); nose.scale.set(1, 0.9, 0.8);
    const hair = o.hair ?? "#6b4226";
    const cap = (c: string, theta: number, tilt: number, r = 0.318) => { const m = add(new THREE.Mesh(new THREE.SphereGeometry(r, 12, 7, 0, Math.PI * 2, 0, theta), lp(c)), this.head); m.position.y = 0.03; m.rotation.x = tilt; return m; };
    if (o.hat === "cap") {
      cap(o.cap ?? "#e2453c", Math.PI * 0.44, -0.1);
      const visor = add(new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.025, 0.16), lp(mixHex(o.cap ?? "#e2453c", "#000000", 0.3))), this.head);
      visor.position.set(0, 0.12, 0.3); visor.rotation.x = 0.12;
    } else {
      cap(hair, Math.PI * 0.5, -0.35);
    }
    // orelhas
    for (const s of [-1, 1]) { const e = add(new THREE.Mesh(ico(0.06), skinMat(skin)), this.head); e.position.set(0.305 * s, -0.04, 0.02); e.scale.set(0.5, 1, 0.75); }
    this.head.position.y = 0.6 + 0.62 + 0.24;
    this.hips.add(this.head);
    // braços: manga bufante da camiseta + braço de bloco cor de pele + punho
    this.armL = new Limb(this.hips, G.upperArm, G.lowerArm, 0.22, 0.22, skinMat(skin));
    this.armR = new Limb(this.hips, G.upperArm, G.lowerArm, 0.22, 0.22, skinMat(skin));
    for (const [a, s] of [[this.armL, -1], [this.armR, 1]] as [Limb, number][]) {
      a.root.position.set(0.19 * s, 1.1, 0);
      const sl = add(new THREE.Mesh(G.sleeve, lp(o.jacket)), a.root); sl.position.y = -0.04; sl.scale.set(1, 1.12, 1);
      add(new THREE.Mesh(G.elbow, skinMat(skin)), a.mid);
      const hand = add(new THREE.Mesh(G.hand, skinMat(skin)), a.tip); hand.position.y = -0.02;
    }
    this.hold.position.y = -0.04;
    this.armR.tip.add(this.hold);
    this.cone = iceCream(); this.cone.visible = false; this.hold.add(this.cone);
    // pernas: coxa na cor da bermuda, canela cor de pele, sapato de caixa
    this.legL = new Limb(this.hips, G.thigh, G.shin, 0.27, 0.27, lp(o.pants));
    this.legR = new Limb(this.hips, G.thigh, G.shin, 0.27, 0.27, lp(o.pants));
    for (const [l, s] of [[this.legL, -1], [this.legR, 1]] as [Limb, number][]) {
      l.root.position.set(0.09 * s, 0.62, 0);
      l.m2.material = skinMat(skin);
      add(new THREE.Mesh(G.knee, skinMat(skin)), l.mid);
      const shoe = add(new THREE.Mesh(G.shoe, lp(o.boots === "#f4f1ea" ? "#f4f1ea" : mixHex(o.boots, "#3b2418", 0.35))), l.tip);
      shoe.position.set(0, -0.035, 0.04);
    }
    this.root.add(this.hips);
    this.root.rotation.order = "YXZ";
  }

  /** mesma entrada dos cartões 2D: mode (stand / stroll / march / sit / fall), phase, expr, look, blink, tilt, wave, cross, prop */
  pose(fo: FrontOpts, t: number, seed: number) {
    const mode = fo.mode ?? "stand";
    const walking = mode === "stroll" || mode === "march";
    const st = mode === "march" ? 1.1 : 0.85;
    const ph = walking ? (fo.phase ?? 0) * Math.PI * 2 : 0;
    const tt = t + seed * 1.37;
    // reset
    for (const l of [this.legL, this.legR, this.armL, this.armR]) { l.stretch(1); l.root.rotation.set(0, 0, 0); l.mid.rotation.set(0, 0, 0); l.root.position.y = l === this.legL || l === this.legR ? 0.62 : 1.1; }
    this.hips.position.set(0, 0, 0); this.hips.rotation.set(0, 0, 0);
    this.head.rotation.set(0, 0, 0);
    const swing = walking ? Math.sin(ph) * 0.5 * st : 0;
    let blinkV = typeof fo.blink === "number" ? fo.blink : fo.blink ? 1 : 0;
    const br = 1 + Math.sin(tt * 2.4) * 0.012;
    this.body.scale.set(1, br, 1);
    if (mode === "sit") {
      // sentado: quadril na altura do assento, coxas pra frente, canelas pra baixo; cross = perna direita cruzada
      const cx = Math.max(0, Math.min(1, fo.cross ?? 0));
      this.hips.position.y = -0.56;
      this.legL.root.rotation.x = -1.5; this.legL.mid.rotation.x = 1.45;
      this.legR.root.rotation.x = -1.5 - 0.15 * cx; this.legR.mid.rotation.x = 1.45 - 0.75 * cx;
      this.legR.root.rotation.z = -0.32 * cx; this.legR.root.position.y = 0.62 + 0.11 * cx;
      this.legL.root.rotation.z = 0.06; if (!cx) this.legR.root.rotation.z = -0.06;
      this.hips.rotation.x = 0.06;
      this.armL.root.rotation.set(-0.5, 0, -0.22); this.armL.mid.rotation.x = -0.9;
      this.armR.root.rotation.set(-0.5, 0, 0.22); this.armR.mid.rotation.x = -0.9;
    } else if (mode === "fall") {
      // caído de lado: pernas abrem pra frente/trás (abrir pro lado enfiaria uma perna no chão)
      this.legL.root.rotation.set(0.55, 0, -0.06); this.legL.mid.rotation.x = 0.6;
      this.legR.root.rotation.set(-0.5, 0, 0.06); this.legR.mid.rotation.x = 0.9;
      this.armL.root.rotation.set(-0.6, 0, -2.2); this.armL.mid.rotation.x = -0.4;
      this.armR.root.rotation.set(-0.6, 0, 2.3); this.armR.mid.rotation.x = -0.4;
    } else {
      const knee = (s: number) => (walking ? Math.max(0, Math.sin(ph + s * Math.PI / 2 + Math.PI / 2)) * 0.75 * st + 0.05 : 0.04);
      this.legL.root.rotation.x = -swing; this.legL.mid.rotation.x = knee(-1);
      this.legR.root.rotation.x = swing; this.legR.mid.rotation.x = knee(1);
      this.hips.position.y = walking ? Math.abs(Math.cos(ph)) * 0.045 * st : Math.sin(tt * 2.4) * 0.006;
      this.hips.rotation.z = walking ? Math.sin(ph) * 0.05 * st : Math.sin(tt * 1.3) * 0.015;
      this.hips.rotation.y = walking ? Math.sin(ph) * 0.08 * st : 0;
      const aw = swing * 0.9;
      this.armL.root.rotation.set(aw, 0, -0.16);
      this.armR.root.rotation.set(-aw, 0, 0.16);
      this.armL.mid.rotation.x = -0.25 - (walking ? Math.max(0, -Math.sin(ph)) * 0.4 : 0);
      this.armR.mid.rotation.x = -0.25 - (walking ? Math.max(0, Math.sin(ph)) * 0.4 : 0);
    }
    // gestos
    const prop = fo.prop;
    this.cone.visible = prop === "icecream";
    if (prop === "icecream") { this.armR.root.rotation.set(-1.15, 0, 0.12); this.armR.mid.rotation.x = -1.55; }
    else if (fo.wave !== undefined && mode !== "fall") {
      const w = fo.wave;
      this.armR.root.rotation.set(-0.5 - 0.7 * w, 0, 0.35 + 0.55 * w + Math.sin(tt * 5) * 0.06 * w); this.armR.mid.rotation.x = -1.0 - 0.4 * w;
    }
    if (fo.expr === "yawn") { this.armL.root.rotation.set(-1.0, 0, -0.1); this.armL.mid.rotation.x = -1.9; this.head.rotation.x = -0.18; }
    if (fo.expr === "shock" && mode === "stand") { this.armL.root.rotation.z = -0.55; this.armR.root.rotation.z = 0.55; this.armL.mid.rotation.x = -0.6; this.armR.mid.rotation.x = -0.6; this.hips.position.y += 0.02; }
    if ((fo.expr === "laugh" || fo.expr === "grin") && mode === "stand" && fo.wave === undefined && !prop) {
      const k = fo.expr === "laugh" ? Math.abs(Math.sin(tt * 10)) : 0;
      this.hips.position.y += k * 0.03; this.hips.rotation.x = -0.08 - k * 0.05;
      if (fo.expr === "laugh") { this.armL.root.rotation.set(-0.7, 0, -0.3); this.armL.mid.rotation.x = -1.4; }
    }
    if (fo.expr === "sleep") blinkV = 0;
    // poses livres (capas): ângulos de ombro/cotovelo e corpo por cima de tudo
    const P = (fo as FrontOpts & { p3?: Pose3 }).p3;
    if (P) {
      if (P.armL) { this.armL.root.rotation.set(-P.armL[0], -(P.armL[3] ?? 0), -P.armL[1]); this.armL.mid.rotation.x = -P.armL[2]; }
      if (P.armR) { this.armR.root.rotation.set(-P.armR[0], P.armR[3] ?? 0, P.armR[1]); this.armR.mid.rotation.x = -P.armR[2]; }
      if (P.lean !== undefined) this.hips.rotation.x = -P.lean;
      if (P.hop !== undefined) this.hips.position.y += P.hop;
      if (P.nod !== undefined) this.head.rotation.x = P.nod;
      if (P.turn !== undefined) this.hips.rotation.y = P.turn;
      if (P.handL) this.armL.reach(IK.t.set(...P.handL), IK.p.set(...(P.poleL ?? [-1, -0.4, -0.5])));
      if (P.handR) this.armR.reach(IK.t.set(...P.handR), IK.p.set(...(P.poleR ?? [1, -0.4, -0.5])));
      if (P.legs) { this.legL.root.rotation.set(-P.legs[0], 0, -P.legs[2]); this.legL.mid.rotation.x = P.legs[1]; this.legR.root.rotation.set(-P.legs[3], 0, P.legs[2]); this.legR.mid.rotation.x = P.legs[4]; }
    }
    // corpo inclinado (graus, + = pra direita da tela) e cabeça
    this.hips.rotation.z += -((fo.tilt ?? 0) * Math.PI) / 180 * 0.8;
    const look = Math.max(-1, Math.min(1, fo.look ?? 0));
    this.head.rotation.y = look * 0.42;
    this.head.rotation.z = -((fo.headTilt ?? 0) * Math.PI) / 180 + Math.sin(tt * 1.7 + 1) * 0.02;
    this.head.rotation.x += walking ? Math.cos(ph * 2) * 0.03 : 0;
    if (fo.expr === "dazed") { this.head.rotation.z += Math.sin(tt * 4) * 0.12; this.hips.rotation.z += Math.sin(tt * 4 + 1) * 0.04; }
    if (fo.expr === "nervous" || fo.expr === "worried") this.hips.position.y += Math.abs(Math.sin(tt * 14)) * 0.006;
    this.faceMat.map = faceTex(fo.expr ?? "neutral", blinkV >= 0.75 ? 1 : blinkV > 0.25 ? 0.5 : 0, look);
  }
}
