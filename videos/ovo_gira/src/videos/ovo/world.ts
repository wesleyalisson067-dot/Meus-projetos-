// The whole place as one three.js scene: the open-air market of a small town (cobbled street, striped stalls with
// fruit crates, bunting, houses behind), seu Juvenal's egg stall (counter, basket heap, egg trays, sign), the
// spinning eggs, the boiling pot, the "PROIBIDO GIRAR OS OVOS" board, and the diagram studio far east (the big
// cut-open egg with its shell, white and yolk; the giant coffee cup with the spoon).
import * as THREE from "three";
import { Batch, boxGeo, V, lam, house, prop, Kit, quad } from "../bridge/build";
import { ctex, rep, cloudHD, cobbleHD } from "../bridge/paint";
import { LIGHTS, LOOK, LightPreset } from "../bridge/lights";
import { TONE, CHAR, twoTone, untone } from "../bridge/shade";
import { NOINK } from "../bridge/ink";
import { Pool, Actor, Fx } from "../bridge/cast";
import { FPS, SHOTS, ShotDef, camAt, V3, eggsAt, EggState, dropsAt, diagAt, DiagState, cupAt, CupState, DX, DX2, COUNTER_Y, BASKET, POT,
  EGG_A, EGG_B, SHELL_T, SHELL_H } from "./story";
import { stage } from "./cast";

export const loadKit = async (): Promise<Kit> => ({});

// ---------------- painted textures ----------------
const signTex = (key: string, lines: string[], bg: string, fg: string, w = 1024, h = 256) => ctex("sign" + key, w, h, (g) => {
  g.fillStyle = bg; g.fillRect(0, 0, w, h);
  g.strokeStyle = fg; g.lineWidth = 12; g.strokeRect(14, 14, w - 28, h - 28);
  g.fillStyle = fg; g.textAlign = "center"; g.textBaseline = "middle";
  const n = lines.length;
  lines.forEach((s, i) => {
    let size = (h * 0.62) / n;
    g.font = `bold ${size}px Georgia, serif`;
    size = Math.min(size, (size * (w - 90)) / Math.max(1, g.measureText(s).width));
    g.font = `bold ${size}px Georgia, serif`;
    g.fillText(s, w / 2, (h * (i + 0.5)) / n + (n > 1 ? (i === 0 ? 8 : -8) : 4));
  });
});
const stripeTex = (a: string, b2: string) => ctex("awn" + a + b2, 256, 64, (g) => {
  for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? b2 : a; g.fillRect(i * 32, 0, 32, 64); }
});
const eggTex = (base: string) => ctex("eggShell" + base, 256, 128, (g, r) => {
  g.fillStyle = base; g.fillRect(0, 0, 256, 128);
  for (let i = 0; i < 70; i++) { g.fillStyle = `rgba(150,96,60,${(0.15 + 0.3 * r()).toFixed(2)})`; g.beginPath(); g.arc(r() * 256, 10 + r() * 108, 0.8 + r() * 1.8, 0, 7); g.fill(); }
  // pencil mark on one side (shows the spin)
  g.strokeStyle = "rgba(70,50,60,.75)"; g.lineWidth = 5; g.beginPath(); g.moveTo(52, 40); g.lineTo(80, 88); g.moveTo(80, 40); g.lineTo(52, 88); g.stroke();
});
const flagTexF = (col: string) => ctex("bunt" + col, 64, 64, (g) => { g.fillStyle = col; g.beginPath(); g.moveTo(0, 0); g.lineTo(64, 0); g.lineTo(32, 64); g.closePath(); g.fill(); });
const studioTex = () => ctex("studio", 1024, 1024, (g) => {
  const gr = g.createRadialGradient(512, 420, 60, 512, 512, 720); gr.addColorStop(0, "#fbf3e2"); gr.addColorStop(1, "#d9c9ad");
  g.fillStyle = gr; g.fillRect(0, 0, 1024, 1024);
});
const clothTex = () => ctex("cloth", 256, 256, (g) => {
  g.fillStyle = "#f4efe6"; g.fillRect(0, 0, 256, 256);
  g.fillStyle = "rgba(200,70,60,.55)"; for (let i = 0; i < 8; i += 2) { g.fillRect(i * 32, 0, 32, 256); g.fillRect(0, i * 32, 256, 32); }
});
const trayTex = () => ctex("eggTray", 256, 256, (g) => {
  g.fillStyle = "#b9a58a"; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { g.fillStyle = "#f2dcc0"; g.beginPath(); g.ellipse(32 + i * 64, 32 + j * 64, 24, 26, 0, 0, 7); g.fill(); g.strokeStyle = "#7a6650"; g.lineWidth = 4; g.stroke(); }
});

const skyMat = () => new THREE.ShaderMaterial({
  uniforms: { c0: { value: new THREE.Color() }, c1: { value: new THREE.Color() }, c2: { value: new THREE.Color() },
    c3: { value: new THREE.Color() }, c4: { value: new THREE.Color() }, e: { value: new THREE.Vector4() } },
  vertexShader: "varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
  fragmentShader: `uniform vec3 c0, c1, c2, c3, c4; uniform vec4 e; varying vec3 vP;
    void main(){ float el = asin(clamp(normalize(vP).y, -1.0, 1.0));
      vec3 c = mix(c0, c1, smoothstep(0.0, e.x, el)); c = mix(c, c2, smoothstep(e.x, e.y, el));
      c = mix(c, c3, smoothstep(e.y, e.z, el)); c = mix(c, c4, smoothstep(e.z, e.w, el)); gl_FragColor = vec4(c, 1.0); }`,
  side: THREE.BackSide, depthWrite: false, fog: false,
});

// ---------------- eggs ----------------
const EA = 0.0375, EB = 0.028;
/** egg solid along x (pointy end at +x), centred at the origin */
const eggGeo = (A: number, B: number, seg = 32) => {
  const pts: THREE.Vector2[] = [];
  for (let i = 0; i <= 24; i++) {
    const th = (i / 24) * Math.PI, y = -A * Math.cos(th), r = B * Math.sin(th) * (1 - 0.1 * (y / A));
    pts.push(new THREE.Vector2(Math.max(1e-4, r), y));
  }
  const g = new THREE.LatheGeometry(pts, seg);
  g.rotateZ(-Math.PI / 2); // lathe axis y -> x (y = +A goes to +x)
  return g;
};
const EGG_GEO = eggGeo(EA, EB);
const eggMat = twoTone(new THREE.MeshLambertMaterial({ map: eggTex("#f3dcc0") }), 0.12);
const eggPlain = lam("eggPlain", () => ({ color: "#f0d6b6" }));
const eggWhite = lam("eggWhiteShell", () => ({ color: "#f6efe4" }));

class Egg {
  g = new THREE.Group(); private tilt = new THREE.Group(); private mesh: THREE.Mesh;
  constructor(parent: THREE.Object3D) {
    this.mesh = new THREE.Mesh(EGG_GEO, eggMat); this.mesh.castShadow = true; this.mesh.receiveShadow = true;
    this.tilt.add(this.mesh); this.g.add(this.tilt); parent.add(this.g);
  }
  set(s: EggState) {
    this.g.visible = true;
    this.g.position.set(s.x, s.y, s.z);
    this.g.rotation.set(0, s.yaw, 0);
    this.tilt.rotation.set(0, 0, s.stand * Math.PI / 2);
    this.mesh.rotation.set(s.roll, 0, 0);
    const k = s.scale ?? 1; this.g.scale.setScalar(k);
  }
}

// ---------------- the diagram egg ----------------
const outline = (A: number, B: number, n = 72) => {
  const p: THREE.Vector2[] = [];
  for (let i = 0; i < n; i++) { const th = (i / n) * Math.PI * 2, c = Math.cos(th); p.push(new THREE.Vector2(A * c, B * Math.sin(th) * (1 - 0.1 * c))); }
  return p;
};
class DiagEgg {
  g = new THREE.Group(); private white: THREE.Mesh; private yolk: THREE.Mesh;
  private wRaw = twoTone(new THREE.MeshLambertMaterial({ color: "#efe3a8" }), 0.12);
  private wCooked = twoTone(new THREE.MeshLambertMaterial({ color: "#fbfaf2" }), 0.12);
  private yRaw = twoTone(new THREE.MeshLambertMaterial({ color: "#ff9a1f" }), 0.12);
  private yCooked = twoTone(new THREE.MeshLambertMaterial({ color: "#f5cf55" }), 0.12);
  constructor(parent: THREE.Object3D) {
    const out = new THREE.Shape(outline(EGG_A, EGG_B));
    out.holes.push(new THREE.Path(outline(EGG_A - SHELL_T, EGG_B - SHELL_T).reverse()));
    const shellG = new THREE.ExtrudeGeometry(out, { depth: SHELL_H, bevelEnabled: false, curveSegments: 4 }).rotateX(-Math.PI / 2);
    const top = twoTone(new THREE.MeshLambertMaterial({ color: "#eecda2" }), 0.12), side = twoTone(new THREE.MeshLambertMaterial({ color: "#e2b98a" }), 0.12);
    const shell = new THREE.Mesh(shellG, [top, side]); shell.castShadow = true; shell.receiveShadow = true; this.g.add(shell);
    const inner = new THREE.Shape(outline(EGG_A - SHELL_T + 0.004, EGG_B - SHELL_T + 0.004));
    this.white = new THREE.Mesh(new THREE.ExtrudeGeometry(inner, { depth: SHELL_H - 0.07, bevelEnabled: false, curveSegments: 4 }).rotateX(-Math.PI / 2), this.wRaw);
    this.white.receiveShadow = true; this.g.add(this.white);
    this.yolk = new THREE.Mesh(new THREE.SphereGeometry(0.3, 40, 20, 0, Math.PI * 2, 0, Math.PI / 2), this.yRaw);
    this.yolk.scale.set(1, 0.32, 1); this.yolk.position.set(-0.06, SHELL_H - 0.07, 0); this.yolk.receiveShadow = true; this.g.add(this.yolk);
    // speckles on the shell rim (they show the shell turning)
    const dot = lam("diagDot", () => ({ color: "#a0643c" }));
    for (const [th, s] of [[0.3, 1], [1.6, 0.7], [2.5, 1.2], [3.6, 0.8], [4.4, 1], [5.5, 0.6]] as const) {
      const c = Math.cos(th), A = EGG_A - SHELL_T / 2, B = EGG_B - SHELL_T / 2;
      const m = new THREE.Mesh(new THREE.CylinderGeometry(0.022 * s, 0.022 * s, 0.006, 12), dot);
      m.position.set(A * c, SHELL_H + 0.003, -B * Math.sin(th) * (1 - 0.1 * c)); this.g.add(m);
    }
    parent.add(this.g);
  }
  set(d: DiagState) {
    this.g.visible = true; this.g.position.set(DX, 0.0, 0);
    this.g.rotation.y = d.shell;
    this.white.material = d.cooked ? this.wCooked : this.wRaw;
    this.yolk.material = d.cooked ? this.yCooked : this.yRaw;
    // the raw yolk floats: it stays put in the world while the shell turns (its swirl is drawn by the cast)
    this.yolk.position.set(-0.06 * Math.cos(d.cooked ? 0 : d.liquid - d.shell), SHELL_H - 0.07, 0.06 * Math.sin(d.cooked ? 0 : d.liquid - d.shell));
  }
}

// ---------------- the coffee cup ----------------
class Cup {
  g = new THREE.Group(); private spoon = new THREE.Group();
  constructor(parent: THREE.Object3D) {
    const china = twoTone(new THREE.MeshLambertMaterial({ color: "#f7f3ec" }), 0.12);
    const band = twoTone(new THREE.MeshLambertMaterial({ color: "#3f6fb5" }), 0.12);
    const coffee = twoTone(new THREE.MeshLambertMaterial({ color: "#5a321c" }), 0.12);
    const steel = twoTone(new THREE.MeshLambertMaterial({ color: "#c9d0d8" }), 0.12);
    const saucer = new THREE.Mesh(new THREE.CylinderGeometry(0.98, 0.8, 0.07, 48).translate(0, 0.035, 0), china); saucer.castShadow = saucer.receiveShadow = true;
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.9, 0.025, 6, 48).rotateX(Math.PI / 2).translate(0, 0.07, 0), band);
    const R = 0.56, H = 0.62, w = 0.045;
    const prof = [V(0.0001, 0.07, 0), V(R * 0.78, 0.07, 0), V(R, 0.2, 0), V(R, H, 0), V(R - w, H, 0), V(R - w, 0.2, 0), V(R * 0.74, 0.12, 0), V(0.0001, 0.12, 0)].map((p) => new THREE.Vector2(p.x, p.y));
    const cup = new THREE.Mesh(new THREE.LatheGeometry(prof, 48), china); cup.castShadow = cup.receiveShadow = true;
    const cupBand = new THREE.Mesh(new THREE.CylinderGeometry(R + 0.004, R + 0.004, 0.06, 48, 1, true).translate(0, H - 0.1, 0), band);
    const handle = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.045, 10, 24, Math.PI * 1.25).rotateZ(-Math.PI * 0.62).translate(R + 0.06, 0.38, 0), china);
    const surf = new THREE.Mesh(new THREE.CircleGeometry(R - w - 0.002, 48).rotateX(-Math.PI / 2).translate(0, H - 0.12, 0), coffee);
    surf.receiveShadow = true;
    this.g.add(saucer, ring, cup, cupBand, handle, surf);
    const bowl = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 12), steel); bowl.scale.set(0.12, 0.035, 0.085);
    const stick = new THREE.Mesh(new THREE.BoxGeometry(0.04, 1.0, 0.025).translate(0, 0.5, 0), steel);
    stick.rotation.z = -0.38; stick.position.set(0.1, 0.0, 0);
    bowl.castShadow = stick.castShadow = true;
    this.spoon.add(bowl, stick); this.g.add(this.spoon);
    this.g.position.set(DX2, 0, 0);
    parent.add(this.g);
  }
  static LEVEL = 0.62 - 0.12;
  set(c: CupState) {
    this.g.visible = true;
    const r = 0.24 + 0.25 * c.lift, a = c.spoon;
    this.spoon.position.set(r * Math.cos(a), Cup.LEVEL + 0.01 + 1.1 * c.lift, -r * Math.sin(a));
    this.spoon.rotation.set(0, a, 0);
  }
}

export class World {
  root = new THREE.Group();
  private pool = new Pool();
  private actors: Actor[] = [];
  private fxs: Fx[] = [];
  private hemi: THREE.HemisphereLight; private sun: THREE.DirectionalLight;
  private sky: THREE.Mesh; private skyM: THREE.ShaderMaterial; private fog = new THREE.Fog("#bccbec", 25, 420);
  private sunCache = new Map<number, THREE.Vector3>();
  private clouds: THREE.Mesh[] = []; private cloudMaps: Record<"day" | "golden", THREE.Texture[]>;
  private eggs: Egg[] = []; private drops: Egg[] = [];
  private diag: DiagEgg; private cup: Cup;
  private pot = new THREE.Group(); private board = new THREE.Group(); private heap = new THREE.Group();
  private frustum = new THREE.Frustum(); private m4 = new THREE.Matrix4(); private v = new THREE.Vector3(); private sph = new THREE.Sphere();

  constructor(_kit: Kit) {
    const R = this.root;
    // ---- sky + lights ----
    this.skyM = skyMat();
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(1100, 48, 24), this.skyM);
    this.sky.renderOrder = -1; this.sky.frustumCulled = false; this.sky.layers.set(NOINK); R.add(this.sky);
    this.hemi = new THREE.HemisphereLight("#cfe6ff", "#6c5c8c", 1.1);
    this.sun = new THREE.DirectionalLight("#fff0d6", 2.6);
    this.sun.castShadow = true; this.sun.shadow.mapSize.set(4096, 4096);
    R.add(this.hemi, this.sun, this.sun.target);
    this.cloudMaps = { day: [0, 1, 2, 3].map((k) => cloudHD(k, LOOK.day.cloud)), golden: [0, 1, 2, 3].map((k) => cloudHD(k, LOOK.golden.cloud)) };
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2 + 0.3, d = 640 + (i % 3) * 60;
      const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: this.cloudMaps.day[i % 4], color: new THREE.Color(1.1, 1.1, 1.1), transparent: true, depthWrite: false, fog: false }));
      const w = 140 + (i % 4) * 30;
      m.position.set(Math.cos(a) * d, 110 + (i % 4) * 40, Math.sin(a) * d); m.scale.set(w, w / 2, 1);
      m.layers.set(NOINK); this.clouds.push(m); R.add(m);
    }
    // ---- materials ----
    const b = new Batch(), bn = new Batch(); // bn: no shadows (awnings: they would shade the counters)
    const street = lam("streetC", () => ({ map: rep(cobbleHD(), 30, 30) }));
    const walk = lam("walkC", () => ({ color: "#d9cbb2" }));
    const curb = lam("curbC", () => ({ color: "#bfb39e" }));
    const wood = lam("woodC", () => ({ color: "#8a5a3c" }));
    const woodL = lam("woodL", () => ({ color: "#c08a5a" }));
    const woodTop = lam("woodTop", () => ({ color: "#d9a874" }));
    const crate = lam("crate", () => ({ color: "#c9a06a" }));
    const wicker = lam("wicker", () => ({ color: "#b07a3e" }));
    const wickerD = lam("wickerD", () => ({ color: "#7a5228" }));
    const hill = lam("hillC", () => ({ color: "#7fa65a" }));
    const fruit = [
      lam("orange", () => ({ color: "#f08a2c" })), lam("tomato", () => ({ color: "#d8453c" })), lam("lime", () => ({ color: "#7fb04a" })),
      lam("banana", () => ({ color: "#f2cf4a" })), lam("grape", () => ({ color: "#7a4a8a" })), lam("cabbage", () => ({ color: "#9cc46a" })),
    ];
    const AWN: [string, string][] = [["#d8453c", "#f4efe6"], ["#3f6fb5", "#f4efe6"], ["#2f9a4f", "#f4efe6"], ["#e8a43a", "#f4efe6"], ["#c25a7a", "#f4efe6"]];
    const awnMat = (i: number) => lam("awnM" + i, () => ({ map: rep(stripeTex(...AWN[i % AWN.length]), 4, 1), side: THREE.DoubleSide }));
    const cloth = lam("clothM", () => ({ map: rep(clothTex(), 2, 1) }));

    // ---- ground: street (cobbles), sidewalks ----
    const gnd = new THREE.PlaneGeometry(400, 400); gnd.rotateX(-Math.PI / 2);
    b.add(gnd, street);
    b.add(boxGeo(V(-200, 0, -12), V(200, 0.02, -4.6)), walk);
    b.add(boxGeo(V(-200, 0, 4.6), V(200, 0.02, 12)), walk);
    b.add(boxGeo(V(-200, 0, -4.75), V(200, 0.035, -4.6)), curb);
    b.add(boxGeo(V(-200, 0, 4.6), V(200, 0.035, 4.75)), curb);

    // ---- stalls: front edge at zf, facing s (+1 = +z) ----
    const M = (x: number, s: number) => new THREE.Matrix4().makeTranslation(x, 0, 0).multiply(new THREE.Matrix4().makeRotationY(s < 0 ? Math.PI : 0));
    const stall = (x: number, zf: number, s: number, ci: number, goods: number, egg = false) => {
      const m = M(x, s), Z = (z: number) => zf + z; // local z from the front edge; s = -1 turns the stall to face -z
      b.add(boxGeo(V(-1.1, 0, Z(-0.65)), V(1.1, 0.95, Z(0))), egg ? woodL : (ci % 2 ? woodL : wood), m);
      b.add(boxGeo(V(-1.15, 0.95, Z(-0.7)), V(1.15, 1.0, Z(0.05))), woodTop, m);
      if (!egg) b.add(boxGeo(V(-1.12, 0.3, Z(0.0)), V(1.12, 0.95, Z(0.02))), cloth, m);
      for (const px of [-1.08, 1.02]) for (const pz of [Z(0.02), Z(-1.5)]) b.add(boxGeo(V(px, 0, pz), V(px + 0.06, 2.45, pz + 0.06)), wood, m);
      bn.add(quad(V(1.3, 2.35, Z(0.55)), V(-1.3, 2.35, Z(0.55)), V(-1.3, 2.7, Z(-1.6)), V(1.3, 2.7, Z(-1.6)), 3, 1), awnMat(ci), m);
      bn.add(quad(V(-1.3, 2.35, Z(0.55)), V(1.3, 2.35, Z(0.55)), V(1.3, 2.15, Z(0.6)), V(-1.3, 2.15, Z(0.6)), 3, 0.3), awnMat(ci), m);
      if (egg) return;
      // three crates of goods on the counter
      for (let k = 0; k < 3; k++) {
        const cx = -0.72 + k * 0.72, cz = Z(-0.32), f = fruit[(goods + k) % fruit.length];
        b.add(boxGeo(V(cx - 0.3, 1.0, cz - 0.22), V(cx + 0.3, 1.14, cz + 0.22)), crate, m);
        for (let i = 0; i < 5; i++) for (let j = 0; j < 4; j++) {
          const r = (goods + k) % fruit.length === 3 ? 0.045 : 0.052;
          const sph = new THREE.SphereGeometry(r, 10, 7).translate(cx - 0.24 + i * 0.12, 1.16 + r * 0.6 + ((i + j) % 2) * 0.02, cz - 0.16 + j * 0.105);
          b.add(sph, f, m);
        }
      }
      // crates stacked on the ground beside it
      b.add(boxGeo(V(1.2, 0, Z(-0.6)), V(1.75, 0.32, Z(-0.15))), crate, m);
      b.add(boxGeo(V(1.25, 0.32, Z(-0.55)), V(1.7, 0.6, Z(-0.2))), crate, m);
    };
    // Juvenal's stall (front edge z = -2.75) and the others
    stall(0, -2.75, 1, 0, 0, true);
    let gi = 1;
    for (const x of [-5, 5, -10, 10, -15, 15, -20, 20]) stall(x, -2.75, 1, gi, gi * 2, false), gi++;
    for (const x of [-7.5, -2.5, 2.5, 7.5, -12.5, 12.5, -17.5, 17.5]) stall(x, -2.75, -1, gi, gi * 2 + 1, false), gi++;
    // Juvenal's counter extras: trays of eggs on a back shelf, his sign
    b.add(boxGeo(V(-1.0, 1.0, -4.6), V(1.0, 1.06, -4.25)), wood);
    b.add(boxGeo(V(-1.0, 0, -4.6), V(-0.94, 1.0, -4.25)), wood); b.add(boxGeo(V(0.94, 0, -4.6), V(1.0, 1.0, -4.25)), wood);
    const tray = lam("trayM", () => ({ map: trayTex() }));
    for (let k = 0; k < 3; k++) for (let j = 0; j < 2; j++) b.add(boxGeo(V(-0.9 + k * 0.62, 1.06 + j * 0.05, -4.58), V(-0.36 + k * 0.62, 1.1 + j * 0.05, -4.27)), tray);
    const jsign = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 0.55), new THREE.MeshBasicMaterial({ map: signTex("juv", ["OVOS DO JUVENAL", "COZIDO É MAIS BARATO"], "#f4e2b0", "#7a2a1e", 1024, 256) }));
    jsign.position.set(0, 2.72, -2.12); R.add(jsign);
    // the egg basket on the counter (heap of eggs, kept in its own group for shot 5)
    b.add(new THREE.CylinderGeometry(0.24, 0.19, 0.2, 24, 1, true).translate(BASKET[0], COUNTER_Y + 0.1, BASKET[2]), wicker);
    b.add(new THREE.TorusGeometry(0.24, 0.018, 6, 28).rotateX(Math.PI / 2).translate(BASKET[0], COUNTER_Y + 0.2, BASKET[2]), wickerD);
    b.add(new THREE.CircleGeometry(0.19, 20).rotateX(-Math.PI / 2).translate(BASKET[0], COUNTER_Y + 0.01, BASKET[2]), wickerD);
    for (let i = 0; i < 26; i++) {
      const a = i * 2.39996, rr = 0.035 + 0.17 * Math.sqrt((i % 13) / 13), lay = i < 13 ? 0 : 1;
      const e = new THREE.Mesh(EGG_GEO, i % 3 ? eggPlain : eggWhite);
      e.position.set(BASKET[0] + rr * Math.cos(a) * (lay ? 0.7 : 1), COUNTER_Y + 0.17 + lay * 0.045 + 0.01 * Math.sin(i), BASKET[2] + rr * Math.sin(a) * (lay ? 0.7 : 1));
      e.rotation.set(0.3 * Math.sin(i * 1.7), a, 0.4 * Math.cos(i * 2.3)); e.castShadow = true;
      this.heap.add(e);
    }
    R.add(this.heap);

    // ---- houses on both sides ----
    let si = 0;
    for (let x = -46; x <= 46; x += 8.2) { house(b, x, -9.2, 0, 7.4, 7, [5.4, 6.4, 7.2][si % 3], si % 8, 0); si++; }
    for (let x = -46; x <= 46; x += 8.2) { house(b, x + 2, 9.4, Math.PI, 7.4, 7, [5.8, 6.6, 7.4][(si * 5) % 3], si % 8, 0); si++; }
    for (const x of [-24, 24, -34, 34]) { prop(b, {}, "tree_default", x, 0, -4.9, 4.2); prop(b, {}, "tree_default", x + 4, 0, 5.0, 4.0); }
    // far hills
    for (let i = 0; i < 22; i++) {
      const a = (i / 22) * Math.PI * 2, d = 300 + (i % 4) * 40, hgt = 30 + ((i * 37) % 5) * 10, r = 70 + ((i * 13) % 4) * 20;
      const cg = new THREE.ConeGeometry(r, hgt, 7); cg.translate(0, hgt / 2 - 2, 0);
      b.add(cg, hill, new THREE.Matrix4().makeTranslation(Math.cos(a) * d, 0, Math.sin(a) * d));
    }

    // ---- diagram studio: floor + backdrop ----
    const st = new THREE.MeshBasicMaterial({ map: studioTex() });
    for (const X of [DX, DX2]) {
      const back = new THREE.Mesh(new THREE.PlaneGeometry(26, 16), st); back.position.set(X, 6, -4.5); back.layers.set(NOINK); R.add(back);
      b.add(boxGeo(V(X - 13, -0.01, -4.5), V(X + 13, 0.0, 14)), lam("studioFloor", () => ({ color: "#e6d6b8" })));
    }
    // a round tablecloth under the cup
    b.add(new THREE.CylinderGeometry(1.7, 1.7, 0.01, 48).translate(DX2, 0.005, 0), cloth);
    b.build(R); bn.build(R, false);

    // ---- bunting across the market ----
    const cols = ["#e2453c", "#e8c45a", "#3f6fb5", "#2f9a4f", "#f1eee4"];
    const festa = new THREE.Group();
    for (const z of [-1.4, 1.6]) for (let k = -3; k < 3; k++) {
      const x0 = k * 4, x1 = x0 + 4, y = 3.6;
      for (let j = 0; j < 12; j++) {
        const u = (j + 0.5) / 12, x = x0 + (x1 - x0) * u, sag = 0.5 * 4 * u * (1 - u);
        const m = new THREE.Mesh(new THREE.PlaneGeometry(0.26, 0.3), new THREE.MeshBasicMaterial({ map: flagTexF(cols[(j + k + 9) % 5]), transparent: true, alphaTest: 0.5, side: THREE.DoubleSide }));
        m.position.set(x, y - sag - 0.15, z); m.layers.set(NOINK); festa.add(m);
      }
    }
    R.add(festa);

    // ---- the boiling pot (shot 15) ----
    const potM = twoTone(new THREE.MeshLambertMaterial({ color: "#56606c" }), 0.12);
    const water = twoTone(new THREE.MeshLambertMaterial({ color: "#d6e8ee" }), 0.12);
    const stone = twoTone(new THREE.MeshLambertMaterial({ color: "#8a8478" }), 0.12);
    const log = twoTone(new THREE.MeshLambertMaterial({ color: "#6a4a30" }), 0.12);
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.4, 0.55, 32, 1, true).translate(0, 0.62, 0), potM);
    (body.material as THREE.Material).side = THREE.DoubleSide;
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.025, 6, 32).rotateX(Math.PI / 2).translate(0, 0.9, 0), potM);
    const wsurf = new THREE.Mesh(new THREE.CircleGeometry(0.44, 32).rotateX(-Math.PI / 2).translate(0, 0.84, 0), water);
    const bottom = new THREE.Mesh(new THREE.CircleGeometry(0.4, 32).rotateX(Math.PI / 2).translate(0, 0.35, 0), potM);
    this.pot.add(body, rim, wsurf, bottom);
    for (let i = 0; i < 9; i++) {
      const e = new THREE.Mesh(EGG_GEO, i % 3 ? eggPlain : eggWhite), a = i * 2.4, r = 0.08 + 0.28 * Math.sqrt(i / 9);
      e.position.set(r * Math.cos(a), 0.85, r * Math.sin(a)); e.rotation.y = a; e.scale.setScalar(1.6); this.pot.add(e);
    }
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2 + 0.5, s = new THREE.Mesh(new THREE.DodecahedronGeometry(0.17), stone);
      s.position.set(0.36 * Math.cos(a), 0.16, 0.36 * Math.sin(a)); s.castShadow = true; this.pot.add(s);
      const l = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.8, 8).rotateZ(Math.PI / 2), log);
      l.position.set(0, 0.07, 0); l.rotation.y = a + 0.4; this.pot.add(l);
    }
    body.castShadow = true;
    this.pot.position.set(...POT); R.add(this.pot);

    // ---- the board: PROIBIDO GIRAR OS OVOS (shot 17) ----
    const bm = new THREE.Mesh(new THREE.PlaneGeometry(0.78, 0.6), new THREE.MeshBasicMaterial({ map: signTex("proib", ["PROIBIDO", "GIRAR", "OS OVOS!"], "#fdf6e4", "#b8262a", 1024, 788) }));
    const frame = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.68, 0.03), twoTone(new THREE.MeshLambertMaterial({ color: "#6a4026" }), 0.12));
    frame.position.z = -0.018; bm.position.z = 0.001;
    this.board.add(frame, bm); this.board.position.set(0.0, 0.62, -2.72); this.board.rotation.z = 0.03; R.add(this.board);

    // ---- pooled story objects ----
    for (let i = 0; i < 4; i++) this.eggs.push(new Egg(R));
    for (let i = 0; i < 3; i++) this.drops.push(new Egg(R));
    this.diag = new DiagEgg(R);
    this.cup = new Cup(R);
  }

  private actor(i: number) { while (this.actors.length <= i) this.actors.push(new Actor(this.root)); return this.actors[i]; }
  private fx(i: number) { while (this.fxs.length <= i) this.fxs.push(new Fx(this.root)); return this.fxs[i]; }

  private shotSun(id: number, s: ShotDef, L: LightPreset) {
    let v = this.sunCache.get(id);
    if (v) return v;
    let fx = 0, fz = 0;
    for (let f = s.a; f < s.b; f += 3) {
      const c = camAt(id, f), x = c.look[0] - c.pos[0], z = c.look[2] - c.pos[2], n = Math.hypot(x, z) || 1;
      fx += x / n; fz += z / n;
    }
    const n = Math.hypot(fx, fz) || 1; fx /= n; fz /= n;
    const az = THREE.MathUtils.degToRad(s.sunAz ?? L.az), el = THREE.MathUtils.degToRad(s.sunEl ?? L.el);
    const hx = fx * Math.cos(az) - fz * Math.sin(az), hz = fz * Math.cos(az) + fx * Math.sin(az);
    v = new THREE.Vector3(hx * Math.cos(el), Math.sin(el), hz * Math.cos(el)).normalize();
    this.sunCache.set(id, v);
    return v;
  }

  update(id: number, f: number, cam: THREE.PerspectiveCamera, scene: THREE.Scene) {
    const t = f / FPS, s = SHOTS[id - 1], L = LIGHTS[s.light], K = LOOK[s.light];
    const c = camAt(id, f);
    cam.position.set(...c.pos); cam.up.set(0, 1, 0); cam.lookAt(...c.look); cam.rotateZ(c.roll);
    cam.fov = c.fov; cam.near = 0.02; cam.far = 1500; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    cam.layers.enable(NOINK);
    const focus = V(...c.look), dist = cam.position.distanceTo(focus);
    // ---- light rig ----
    const sunDir = this.shotSun(id, s, L);
    this.hemi.color.set(L.sky); this.hemi.groundColor.set(L.ground); this.hemi.intensity = L.hemiI;
    this.sun.color.set(L.sunCol); this.sun.intensity = L.sunI;
    const Rr = THREE.MathUtils.clamp(dist * 1.15 + 4, 3, 60);
    this.sun.position.copy(focus).addScaledVector(sunDir, 120); this.sun.target.position.copy(focus);
    const sc = this.sun.shadow.camera;
    sc.left = -Rr; sc.right = Rr; sc.top = Rr; sc.bottom = -Rr; sc.near = 10; sc.far = 260; sc.updateProjectionMatrix();
    this.sun.shadow.bias = L.bias; this.sun.shadow.normalBias = L.normalBias * (Rr / 12);
    TONE.uLitCol.value.set(...L.lit); TONE.uShadeCol.value.set(...L.shade); TONE.uShadeLift.value.set(...L.lift);
    TONE.uLambert.value = L.lambert; TONE.uSideK.value = L.sideK; TONE.uTerm.value = L.term; TONE.uBounce.value.set(...K.bounce); TONE.uSat.value = K.sat;
    CHAR.uCharTint.value.set(...L.charTint); CHAR.uCharShade.value = L.charShade; CHAR.uGrad.value = L.charGrad;
    CHAR.uBodyGrad.value = L.bodyGrad; CHAR.uSideTint.value.set(...L.sideTint);
    // ---- sky, fog, clouds ----
    const su = this.skyM.uniforms;
    K.sky.c.forEach((h, i) => untone(h, su["c" + i].value));
    const e = K.sky.e.map((deg) => THREE.MathUtils.degToRad(deg));
    su.e.value.set(e[1], e[2], e[3], e[4]);
    this.sky.position.copy(cam.position);
    untone(L.fog, this.fog.color); this.fog.near = L.fogNear; this.fog.far = L.fogFar * 1.6;
    scene.fog = this.fog; scene.background = null;
    for (const m of this.clouds) m.lookAt(cam.position.x, m.position.y, cam.position.z);
    // ---- story props ----
    this.pot.visible = id === 15;
    this.board.visible = id === 17;
    this.heap.visible = id !== 15 && id !== 16 && id !== 17;
    const eg = eggsAt(id, t);
    this.eggs.forEach((o, i) => { if (eg[i]) o.set(eg[i]); else o.g.visible = false; });
    const dr = dropsAt(id, t);
    this.drops.forEach((o, i) => { const p = dr[i]; if (p) o.set({ x: p[0], y: p[1], z: p[2], yaw: i * 1.3 + t * 3, stand: 0.3 + 0.2 * i, roll: t * 4, cooked: false }); else o.g.visible = false; });
    const d = diagAt(id, t);
    if (d) this.diag.set(d); else this.diag.g.visible = false;
    if (id === 12) this.cup.set(cupAt(t)); else this.cup.g.visible = false;
    // ---- cast ----
    const right = V(0, 0, 0).setFromMatrixColumn(cam.matrixWorld, 0);
    const stg = stage(id, t, { pos: cam.position, right, sun: sunDir, light: s.light });
    this.frustum.setFromProjectionMatrix(this.m4.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
    let ai = 0;
    const usedA: Actor[] = [];
    for (const p of stg.places) {
      const sc2 = p.scale ?? 1, sx = (p as unknown as { sx?: number }).sx ?? 1;
      if (!this.frustum.intersectsSphere(this.sph.set(this.v.set(p.x, p.y + 1.1 * sc2, p.z), 3.5))) continue;
      const a = this.actor(ai++);
      const [w, h, k] = p.size ?? [300, 500, 0.5];
      a.r = this.pool.req(p.key, w, h, k, p.draw);
      a.mesh.visible = true;
      a.mesh.position.set(p.x, p.y, p.z);
      a.mesh.rotation.set(0, p.yaw ?? Math.atan2(cam.position.x - p.x, cam.position.z - p.z), p.roll ?? 0);
      a.mesh.scale.set((p.mirror ? -sc2 : sc2) * sx, sc2, sc2);
      a.mesh.castShadow = L.actorShadow;
      usedA.push(a);
    }
    for (let i = ai; i < this.actors.length; i++) this.actors[i].mesh.visible = false;
    let fi = 0;
    const fused: Fx[] = [];
    for (const p of stg.fx) {
      if (!this.frustum.intersectsSphere(this.sph.set(this.v.set(p.x, p.y, p.z), Math.max(p.w, p.h)))) continue;
      const e2 = this.fx(fi++);
      e2.r = this.pool.req(p.key, p.cw, p.ch, 1, p.draw);
      e2.use(!!p.soft);
      e2.mesh.visible = true;
      e2.mesh.position.set(p.x, p.y, p.z);
      if (p.flat) e2.mesh.rotation.set(-Math.PI / 2, 0, p.rot ?? 0);
      else { e2.mesh.quaternion.copy(cam.quaternion); e2.mesh.rotateZ(p.rot ?? 0); }
      e2.mesh.scale.set(p.w, p.h, 1);
      fused.push(e2);
    }
    for (let i = fi; i < this.fxs.length; i++) this.fxs[i].mesh.visible = false;
    this.pool.flush();
    for (const a of usedA) a.bind();
    for (const e2 of fused) e2.bind();
    return focus;
  }
}
export type { V3 };
