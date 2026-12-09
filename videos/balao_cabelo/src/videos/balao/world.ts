// The whole place as one three.js scene: Luiza's backyard party (lawn, the back wall of the house with a window and a
// door, a picket fence, bunting, the cake table, tio Tonho's R$ 10 easel, balloon bunches, the neighbours' houses),
// the beach far east (sand, sea, a striped umbrella, palms), the diagram studio (backdrop and floor; the cut wall
// block), and ancient Greece (marble floor, a colonnade with its pediment, the pedestal with the feathers).
import * as THREE from "three";
import { Batch, boxGeo, V, lam, house, prop, Kit } from "../bridge/build";
import { ctex, rep, cloudHD } from "../bridge/paint";
import { LIGHTS, LOOK, LightPreset } from "../bridge/lights";
import { TONE, CHAR, twoTone, untone } from "../bridge/shade";
import { NOINK } from "../bridge/ink";
import { Pool, Actor, Fx } from "../bridge/cast";
import { FPS, SHOTS, ShotDef, camAt, V3, DX, DX2, DX3, DX4, WALL_Z, P, balloonsAt, Balloon } from "./story";
import { stage } from "./cast";

export const loadKit = async (): Promise<Kit> => ({});

// ---------------- painted textures ----------------
const signTex = (key: string, lines: string[], bg: string, fg: string[], w = 1024, h = 256) => ctex("sign" + key, w, h, (g) => {
  g.fillStyle = bg; g.fillRect(0, 0, w, h);
  g.strokeStyle = fg[0]; g.lineWidth = 14; g.strokeRect(16, 16, w - 32, h - 32);
  g.textAlign = "center"; g.textBaseline = "middle";
  const n = lines.length;
  lines.forEach((s, i) => {
    let size = (h * 0.6) / n;
    g.font = `bold ${size}px Georgia, serif`;
    size = Math.min(size, (size * (w - 100)) / Math.max(1, g.measureText(s).width));
    g.font = `bold ${size}px Georgia, serif`;
    g.fillStyle = fg[i % fg.length];
    g.fillText(s, w / 2, (h * (i + 0.5)) / n);
  });
  for (let i = 0; i < 14; i++) { g.fillStyle = "#e8c45a"; const x = 40 + ((i * 73) % (w - 80)), y = 36 + ((i * 131) % (h - 72)); g.beginPath(); g.arc(x, y, 7, 0, 7); g.fill(); }
});
const flagTexF = (col: string) => ctex("bunt" + col, 64, 64, (g) => { g.fillStyle = col; g.beginPath(); g.moveTo(0, 0); g.lineTo(64, 0); g.lineTo(32, 64); g.closePath(); g.fill(); });
const studioTex = () => ctex("studio", 1024, 1024, (g) => {
  const gr = g.createRadialGradient(512, 420, 60, 512, 512, 720); gr.addColorStop(0, "#fbf3e2"); gr.addColorStop(1, "#d9c9ad");
  g.fillStyle = gr; g.fillRect(0, 0, 1024, 1024);
});
const clothTex = () => ctex("clothB", 256, 256, (g) => {
  g.fillStyle = "#fdf3f6"; g.fillRect(0, 0, 256, 256);
  g.fillStyle = "rgba(226,90,140,.5)"; for (let i = 0; i < 8; i += 2) { g.fillRect(i * 32, 0, 32, 256); g.fillRect(0, i * 32, 256, 32); }
});
const grassTex = () => ctex("grassB", 512, 512, (g, r) => {
  g.fillStyle = "#86b956"; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 900; i++) { g.fillStyle = r() < 0.5 ? "rgba(70,130,50,.35)" : "rgba(170,210,110,.35)"; g.fillRect(r() * 512, r() * 512, 2 + r() * 3, 5 + r() * 8); }
});
const sandTex = () => ctex("sandB", 512, 512, (g, r) => {
  g.fillStyle = "#ecd6a4"; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 1400; i++) { g.fillStyle = r() < 0.5 ? "rgba(190,160,110,.35)" : "rgba(255,240,205,.4)"; g.fillRect(r() * 512, r() * 512, 2, 2); }
});
const stripeTex = (a: string, b2: string, n = 8) => ctex("str" + a + b2 + n, 256, 64, (g) => {
  for (let i = 0; i < n; i++) { g.fillStyle = i % 2 ? b2 : a; g.fillRect((i * 256) / n, 0, 256 / n, 64); }
});
const towelTex = (a: string, b2: string) => ctex("tow" + a + b2, 128, 256, (g) => {
  for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? b2 : a; g.fillRect(0, i * 32, 128, 32); }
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

// ---------------- balloons ----------------
const BMAT = new Map<string, THREE.Material>();
const bmat = (col: string) => { let m = BMAT.get(col); if (!m) { m = twoTone(new THREE.MeshLambertMaterial({ color: col }), 0.12); BMAT.set(col, m); } return m; };
const SPH = new THREE.SphereGeometry(1, 32, 20);
const KNOT = new THREE.ConeGeometry(0.12, 0.16, 10).translate(0, -1.04, 0);
const STR = new THREE.CylinderGeometry(0.004, 0.004, 1, 4).translate(0, -0.5, 0);
const shine = new THREE.MeshBasicMaterial({ color: "#ffffff" });
class BalloonM {
  g = new THREE.Group(); body = new THREE.Group(); private ball: THREE.Mesh; private knot: THREE.Mesh; private str: THREE.Mesh; private hi: THREE.Mesh;
  constructor(parent: THREE.Object3D) {
    this.ball = new THREE.Mesh(SPH, bmat("#e2453c")); this.ball.scale.set(1, 1.14, 1); this.ball.castShadow = true;
    this.knot = new THREE.Mesh(KNOT, bmat("#e2453c")); this.knot.scale.set(1, 1.14, 1);
    this.hi = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 8), shine); this.hi.scale.set(0.6, 1, 0.4);
    this.hi.layers.set(NOINK);
    this.body.add(this.ball, this.knot, this.hi);
    this.str = new THREE.Mesh(STR, lam("bString", () => ({ color: "#f4efe6" })));
    this.g.add(this.body, this.str); parent.add(this.g);
  }
  set(b: Balloon, cam: THREE.Vector3) {
    this.g.visible = true;
    this.g.position.set(...b.p);
    const sq = b.squash ?? 0;
    this.body.scale.set(b.r * (1 + sq), b.r * (1 - sq), b.r * (1 + sq));
    (this.ball.material as unknown) = bmat(b.col); (this.knot.material as unknown) = bmat(b.col);
    // the highlight faces the camera (upper left)
    const d = new THREE.Vector3().subVectors(cam, this.g.position).normalize();
    this.hi.position.set(d.x * 0.82 - 0.3, 0.45 + d.y * 0.4, d.z * 0.82);
    this.str.visible = !!b.string;
    if (b.string) { this.str.position.set(0, -b.r * 1.3, 0); this.str.scale.set(1, b.string, 1); }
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
  private balloons: BalloonM[] = [];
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
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * Math.PI * 2 + 0.3, d = 640 + (i % 3) * 60;
      const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: this.cloudMaps.day[i % 4], color: new THREE.Color(1.1, 1.1, 1.1), transparent: true, depthWrite: false, fog: false }));
      const w = 140 + (i % 4) * 30;
      m.position.set(Math.cos(a) * d, 110 + (i % 4) * 40, Math.sin(a) * d); m.scale.set(w, w / 2, 1);
      m.layers.set(NOINK); m.userData.x0 = m.position.x; this.clouds.push(m); R.add(m);
    }
    // ---- materials ----
    const b = new Batch(), bn = new Batch();
    const grass = lam("grassB", () => ({ map: rep(grassTex(), 40, 40) }));
    const wall = lam("wallB", () => ({ color: "#f1dcb0" }));
    const base = lam("baseB", () => ({ color: "#c98a5a" }));
    const roof = lam("roofB", () => ({ color: "#c4623e" }));
    const frameW = lam("frameW", () => ({ color: "#f8f4ec" }));
    const glass = lam("glassB", () => ({ color: "#8fc4e8" }));
    const door = lam("doorB", () => ({ color: "#8a5a3c" }));
    const picket = lam("picketB", () => ({ color: "#f4efe6" }));
    const wood = lam("woodB", () => ({ color: "#a8754a" }));
    const cloth = lam("clothBM", () => ({ map: rep(clothTex(), 2, 1) }));
    const cakeP = lam("cakeP", () => ({ color: "#f4a6c4" })), cakeW = lam("cakeW", () => ({ color: "#fbf5ee" })), choc = lam("chocB", () => ({ color: "#6a3a24" }));
    const candle = lam("candleB", () => ({ color: "#5aa8e8" })), flame = new THREE.MeshBasicMaterial({ color: "#ffd25a" });
    const hill = lam("hillB", () => ({ color: "#7fa65a" }));

    // ---- backyard ----
    const gnd = new THREE.PlaneGeometry(240, 240); gnd.rotateX(-Math.PI / 2); gnd.translate(0, 0, 0);
    b.add(gnd, grass);
    // the house's back wall (facing +z), baseboard, eave
    b.add(boxGeo(V(-6, 0, WALL_Z - 6), V(6, 3.3, WALL_Z)), wall);
    b.add(boxGeo(V(-6, 0, WALL_Z - 0.01), V(6, 0.32, WALL_Z + 0.03)), base);
    b.add(boxGeo(V(-6.3, 3.3, WALL_Z - 6.3), V(6.3, 3.5, WALL_Z + 0.55)), roof);
    // window (right) and door (left)
    const win = (x: number) => {
      b.add(boxGeo(V(x - 0.65, 1.0, WALL_Z), V(x + 0.65, 2.2, WALL_Z + 0.02)), glass);
      for (const [a0, a1, c0, c1] of [[-0.72, 0.72, 0.93, 1.0], [-0.72, 0.72, 2.2, 2.28], [-0.72, -0.65, 1.0, 2.2], [0.65, 0.72, 1.0, 2.2], [-0.03, 0.03, 1.0, 2.2], [-0.65, 0.65, 1.57, 1.63]])
        b.add(boxGeo(V(x + a0, c0, WALL_Z), V(x + a1, c1, WALL_Z + 0.06)), frameW);
      b.add(boxGeo(V(x - 0.8, 0.88, WALL_Z), V(x + 0.8, 0.94, WALL_Z + 0.14)), frameW);
    };
    win(1.9); win(-4.4);
    b.add(boxGeo(V(-2.95, 0, WALL_Z), V(-2.05, 2.25, WALL_Z + 0.04)), door);
    b.add(boxGeo(V(-3.03, 2.25, WALL_Z), V(-1.97, 2.33, WALL_Z + 0.07)), frameW);
    b.add(new THREE.SphereGeometry(0.04, 8, 6).translate(-2.2, 1.1, WALL_Z + 0.07), lam("knobB", () => ({ color: "#e8c45a" })));
    // picket fence on both sides and at the front far away
    const fence = (x0: number, z0: number, x1: number, z1: number) => {
      const L = Math.hypot(x1 - x0, z1 - z0), n = Math.round(L / 0.22), dx = (x1 - x0) / n, dz = (z1 - z0) / n;
      for (let i = 0; i <= n; i++) { const x = x0 + dx * i, z = z0 + dz * i; b.add(boxGeo(V(x - 0.045, 0, z - 0.045), V(x + 0.045, 1.0, z + 0.045)), picket); }
      for (const y of [0.35, 0.8]) b.add(boxGeo(V(Math.min(x0, x1) - 0.03, y, Math.min(z0, z1) - 0.03), V(Math.max(x0, x1) + 0.03, y + 0.07, Math.max(z0, z1) + 0.03)), picket);
    };
    fence(-6, WALL_Z, -6, 9); fence(6, WALL_Z, 6, 9);
    // cake table
    const tx = 2.1, tz = -3.25;
    b.add(boxGeo(V(tx - 0.75, 0.72, tz - 0.4), V(tx + 0.75, 0.78, tz + 0.4)), cloth);
    b.add(boxGeo(V(tx - 0.77, 0.45, tz + 0.4), V(tx + 0.77, 0.78, tz + 0.42)), cloth);
    for (const sx of [-0.68, 0.64]) b.add(boxGeo(V(tx + sx, 0, tz + 0.3), V(tx + sx + 0.05, 0.72, tz + 0.35)), wood);
    b.add(new THREE.CylinderGeometry(0.24, 0.24, 0.16, 32).translate(tx, 0.86, tz), cakeP);
    b.add(new THREE.CylinderGeometry(0.17, 0.17, 0.12, 32).translate(tx, 1.0, tz), cakeW);
    b.add(new THREE.CylinderGeometry(0.245, 0.245, 0.03, 32).translate(tx, 0.94, tz), choc);
    for (let i = 0; i < 4; i++) {
      const a = i * 1.57 + 0.4, x = tx + 0.09 * Math.cos(a), z = tz + 0.09 * Math.sin(a);
      b.add(new THREE.CylinderGeometry(0.012, 0.012, 0.09, 6).translate(x, 1.1, z), candle);
      const fl = new THREE.Mesh(new THREE.SphereGeometry(0.018, 6, 6), flame); fl.scale.set(1, 1.6, 1); fl.position.set(x, 1.17, z); fl.layers.set(NOINK); R.add(fl);
    }
    for (let i = 0; i < 6; i++) b.add(new THREE.CylinderGeometry(0.04, 0.03, 0.1, 10).translate(tx - 0.6 + i * 0.24, 0.83, tz + 0.25), lam("cup" + (i % 3), () => ({ color: ["#e2453c", "#3f8fe0", "#f2c94a"][i % 3] })));
    // tio Tonho's easel
    const [sx0, , sz0] = P.sign;
    for (const lx of [-0.42, 0.42]) b.add(boxGeo(V(sx0 + lx - 0.03, 0, sz0 - 0.03), V(sx0 + lx + 0.03, 1.55, sz0 + 0.03)), wood);
    b.add(boxGeo(V(sx0 - 0.03, 0, sz0 - 0.35), V(sx0 + 0.03, 1.5, sz0 - 0.29)), wood);
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 0.78), new THREE.MeshBasicMaterial({ map: signTex("tonho", ["TIO TONHO", "MÁGICAS", "R$ 10"], "#2e2a6a", ["#ffd84a", "#ffffff", "#7dff8a"], 1024, 800) }));
    sign.position.set(sx0, 1.18, sz0 + 0.05); sign.rotation.x = -0.08; R.add(sign);
    // the neighbourhood behind
    let si = 0;
    for (let x = -30; x <= 30; x += 8.4) { house(b, x, -16, 0, 7.2, 7, [5.6, 6.4, 7.2][si % 3], si % 8, 0); si++; }
    for (const x of [-9, 9, -14, 14]) prop(b, {}, "tree_default", x, 0, -8, 4.4);
    prop(b, {}, "tree_default", -8.5, 0, 2, 4.2); prop(b, {}, "tree_default", 9, 0, 3, 4.0);
    for (let i = 0; i < 22; i++) {
      const a = (i / 22) * Math.PI * 2, d = 300 + (i % 4) * 40, hgt = 30 + ((i * 37) % 5) * 10, r = 70 + ((i * 13) % 4) * 20;
      const cg = new THREE.ConeGeometry(r, hgt, 7); cg.translate(0, hgt / 2 - 2, 0);
      b.add(cg, hill, new THREE.Matrix4().makeTranslation(Math.cos(a) * d, 0, Math.sin(a) * d));
    }

    // ---- the beach (DX) ----
    const sand = lam("sandB", () => ({ map: rep(sandTex(), 20, 20) }));
    b.add(boxGeo(V(DX - 60, 0, -9), V(DX + 60, 0.02, 30)), sand);
    const sea = lam("seaB", () => ({ color: "#3fa9d8" })), foam = lam("foamB", () => ({ color: "#f4fbff" })), shallow = lam("shallowB", () => ({ color: "#7fd0e6" }));
    b.add(boxGeo(V(DX - 400, -0.05, -400), V(DX + 400, 0.0, -9)), sea);
    b.add(boxGeo(V(DX - 60, 0, -11), V(DX + 60, 0.012, -9)), shallow);
    b.add(boxGeo(V(DX - 60, 0, -9.15), V(DX + 60, 0.025, -8.95)), foam);
    const umb = (x: number, z: number, a: string, c: string) => {
      bn.add(new THREE.ConeGeometry(1.25, 0.5, 16, 1, true).translate(x, 2.25, z), lam("umb" + a, () => ({ map: rep(stripeTex(a, c, 16), 1, 1), side: THREE.DoubleSide })));
      b.add(new THREE.CylinderGeometry(0.025, 0.025, 2.3, 6).translate(x, 1.15, z), picket);
    };
    umb(DX - 1.6, -3.6, "#e2453c", "#f4efe6"); umb(DX + 2.4, -5.2, "#3f6fb5", "#f4efe6"); umb(DX - 4.5, -6.0, "#f2c94a", "#f4efe6");
    b.add(boxGeo(V(DX - 2.2, 0.02, -3.2), V(DX - 1.3, 0.03, -1.6)), lam("towA", () => ({ map: towelTex("#3f8fe0", "#ffffff") })));
    b.add(boxGeo(V(DX + 1.4, 0.02, -4.6), V(DX + 2.3, 0.03, -3.0)), lam("towB", () => ({ map: towelTex("#e2453c", "#f2c94a") })));
    const trunk = lam("palmT", () => ({ color: "#9a7046" })), frond = lam("palmF", () => ({ color: "#4c9a37", side: THREE.DoubleSide }));
    const palm = (x: number, z: number, h: number) => {
      for (let i = 0; i < 6; i++) b.add(new THREE.CylinderGeometry(0.13 - i * 0.01, 0.15 - i * 0.01, h / 6, 8).translate(x + i * 0.06, h / 12 + (i * h) / 6, z), trunk);
      for (let k = 0; k < 7; k++) {
        const a = (k / 7) * Math.PI * 2, g = new THREE.PlaneGeometry(1.8, 0.45).translate(0.9, 0, 0).rotateX(-Math.PI / 2).rotateZ(-0.45).rotateY(a);
        b.add(g.translate(x + 0.36, h, z), frond);
      }
    };
    palm(DX - 5, -7, 5.2); palm(DX + 5.5, -6.5, 4.6); palm(DX + 8, -8, 5.6);
    // ---- diagram studio (DX2 head, DX3 wall) ----
    const st = new THREE.MeshBasicMaterial({ map: studioTex() });
    for (const X of [DX2, DX3]) {
      const back = new THREE.Mesh(new THREE.PlaneGeometry(30, 18), st); back.position.set(X, 7, -4.5); back.layers.set(NOINK); R.add(back);
      b.add(boxGeo(V(X - 15, -0.01, -4.5), V(X + 15, 0.0, 14)), lam("studioFloor", () => ({ color: "#e6d6b8" })));
    }
    b.add(boxGeo(V(DX3 - 1.5, 0, -1.25), V(DX3 + 1.5, 3.4, -0.75)), lam("wallBlock", () => ({ color: "#efe0c4" })));
    b.add(boxGeo(V(DX3 - 1.5, 0, -1.26), V(DX3 + 1.5, 0.25, -0.73)), base);
    // ---- ancient Greece (DX4) ----
    const marble = lam("marbleB", () => ({ color: "#ece5d8" })), marbleD = lam("marbleD", () => ({ color: "#d8cfbe" }));
    b.add(boxGeo(V(DX4 - 20, 0, -20), V(DX4 + 20, 0.02, 20)), lam("dirtG", () => ({ color: "#d6c08a" })));
    b.add(boxGeo(V(DX4 - 7, 0, -6), V(DX4 + 7, 0.12, 3)), marble);
    b.add(boxGeo(V(DX4 - 6.5, 0.12, -5.6), V(DX4 + 6.5, 0.24, -3.6)), marbleD);
    for (let i = -4; i <= 4; i++) {
      const x = DX4 + i * 1.45;
      b.add(new THREE.CylinderGeometry(0.26, 0.3, 4.0, 20).translate(x, 2.24, -4.6), marble);
      b.add(boxGeo(V(x - 0.38, 4.24, -4.98), V(x + 0.38, 4.42, -4.22)), marbleD);
      b.add(boxGeo(V(x - 0.38, 0.24, -4.98), V(x + 0.38, 0.36, -4.22)), marbleD);
    }
    b.add(boxGeo(V(DX4 - 6.4, 4.42, -5.1), V(DX4 + 6.4, 5.0, -4.1)), marble);
    const ped = new THREE.Shape([new THREE.Vector2(-6.6, 0), new THREE.Vector2(6.6, 0), new THREE.Vector2(0, 1.5)]);
    b.add(new THREE.ExtrudeGeometry(ped, { depth: 0.9, bevelEnabled: false }).translate(DX4, 5.0, -5.05), marbleD);
    const [px, , pz] = P.pedestal;
    b.add(new THREE.CylinderGeometry(0.17, 0.2, 0.9, 16).translate(px, 0.57, pz), marble);
    b.add(boxGeo(V(px - 0.24, 1.02, pz - 0.24), V(px + 0.24, 1.08, pz + 0.24)), marbleD);
    prop(b, {}, "tree_default", DX4 - 8, 0, -1, 3.6); prop(b, {}, "tree_default", DX4 + 8.5, 0, -2, 3.2);
    b.build(R); bn.build(R, false);

    // ---- bunting across the backyard ----
    const cols = ["#e2453c", "#e8c45a", "#3f6fb5", "#2f9a4f", "#f1eee4", "#c25a7a"];
    const festa = new THREE.Group();
    for (const z of [-3.6, -1.0]) for (let k = -3; k < 3; k++) {
      const x0 = k * 2, x1 = x0 + 2, y = 3.0;
      for (let j = 0; j < 7; j++) {
        const u = (j + 0.5) / 7, x = x0 + (x1 - x0) * u, sag = 0.3 * 4 * u * (1 - u);
        const m = new THREE.Mesh(new THREE.PlaneGeometry(0.22, 0.27), new THREE.MeshBasicMaterial({ map: flagTexF(cols[(j + k + 9) % 6]), transparent: true, alphaTest: 0.5, side: THREE.DoubleSide }));
        m.position.set(x, y - sag - 0.14, z); m.layers.set(NOINK); festa.add(m);
      }
    }
    R.add(festa);
    // balloon bunches tied to the fence posts and the table
    const deco: Balloon[] = [];
    const bunch = (x: number, z: number) => ["#e2453c", "#3f8fe0", "#f2c94a"].forEach((c, i) => deco.push({ p: [x + (i - 1) * 0.2, 1.75 + 0.12 * (i % 2), z + 0.05 * i], r: 0.15, col: c, string: 0.75 + 0.1 * (i % 2) }));
    bunch(-5.8, -3.6); bunch(5.8, -3.6); bunch(2.85, -3.4);
    for (const d of deco) { const m = new BalloonM(R); m.set(d, new THREE.Vector3(0, 1.5, 5)); }

    // ---- pooled story balloons ----
    for (let i = 0; i < 4; i++) this.balloons.push(new BalloonM(R));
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
    for (const m of this.clouds) { m.position.x = cam.position.x + m.userData.x0; m.lookAt(cam.position.x, m.position.y, cam.position.z); }
    // ---- story balloons ----
    const bl = balloonsAt(id, t);
    this.balloons.forEach((o, i) => { if (bl[i]) o.set(bl[i], cam.position); else o.g.visible = false; });
    // ---- cast ----
    const right = V(0, 0, 0).setFromMatrixColumn(cam.matrixWorld, 0);
    const stg = stage(id, t, { pos: cam.position, right, sun: sunDir, light: s.light });
    this.frustum.setFromProjectionMatrix(this.m4.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
    let ai = 0;
    const usedA: Actor[] = [];
    for (const p of stg.places) {
      const sc2 = p.scale ?? 1, sx = (p as unknown as { sx?: number }).sx ?? 1;
      if (!this.frustum.intersectsSphere(this.sph.set(this.v.set(p.x, p.y + 1.1 * sc2, p.z), 3.5 * sc2))) continue;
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
