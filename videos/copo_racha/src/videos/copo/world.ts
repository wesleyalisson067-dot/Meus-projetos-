// The whole place as one three.js scene: a cobbled street of a small town, dona Cida's chocolateria (open counter
// window, interior with shelves, sign, door), seu Tonico's striped stall across the street, houses on both sides,
// the glasses (thick / thin, chocolate inside, pour stream, crack lines that grow), the chocolate pot, bunting,
// and the diagram studio far east (cut-away glass walls made of layers that heat up and swell).
import * as THREE from "three";
import { Batch, boxGeo, V, lam, house, prop, Kit, quad } from "../bridge/build";
import { ctex, rep, cloudHD, cobbleHD } from "../bridge/paint";
import { LIGHTS, LOOK, LightPreset } from "../bridge/lights";
import { TONE, CHAR, twoTone, untone } from "../bridge/shade";
import { NOINK } from "../bridge/ink";
import { Pool, Actor, Fx } from "../bridge/cast";
import { FPS, SHOTS, ShotDef, camAt, V3, glassesAt, GlassState, wallsAt, Wall, DX, DX2, COUNTER_Y, COUNTER_Z, doorAngle, DOOR_HINGE, DOOR_W, clamp01 } from "./story";
import { stage } from "./cast";

export const loadKit = async (): Promise<Kit> => ({});

// ---------------- painted textures ----------------
const signTex = (text: string, sub: string, bg: string, fg: string) => ctex("sign" + text, 1024, 256, (g) => {
  g.fillStyle = bg; g.fillRect(0, 0, 1024, 256);
  g.strokeStyle = fg; g.lineWidth = 12; g.strokeRect(14, 14, 996, 228);
  g.fillStyle = fg; g.textAlign = "center"; g.font = "bold 74px Georgia, serif"; g.fillText(text, 512, sub ? 118 : 160);
  if (sub) { g.font = "bold 88px Georgia, serif"; g.fillText(sub, 512, 214); }
});
const stripeTex = () => ctex("awning", 256, 64, (g) => {
  for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? "#f4efe6" : "#d8453c"; g.fillRect(i * 32, 0, 32, 64); }
});
const tileTex = () => ctex("tileWall", 512, 512, (g) => {
  g.fillStyle = "#f0e2c6"; g.fillRect(0, 0, 512, 512);
  g.strokeStyle = "rgba(150,120,90,.45)"; g.lineWidth = 3;
  for (let i = 0; i <= 8; i++) { g.beginPath(); g.moveTo(0, i * 64); g.lineTo(512, i * 64); g.stroke(); g.beginPath(); g.moveTo(i * 64, 0); g.lineTo(i * 64, 512); g.stroke(); }
});
const flagTexF = (col: string) => ctex("bunt" + col, 64, 64, (g) => { g.fillStyle = col; g.beginPath(); g.moveTo(0, 0); g.lineTo(64, 0); g.lineTo(32, 64); g.closePath(); g.fill(); });
const studioTex = () => ctex("studio", 1024, 1024, (g) => {
  const gr = g.createRadialGradient(512, 420, 60, 512, 512, 720); gr.addColorStop(0, "#fbf3e2"); gr.addColorStop(1, "#d9c9ad");
  g.fillStyle = gr; g.fillRect(0, 0, 1024, 1024);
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

// ---------------- glasses ----------------
const GEO = {
  thick: { R: 0.058, h: 0.17, w: 0.021, b: 0.03 },
  thin: { R: 0.046, h: 0.14, w: 0.0045, b: 0.008 },
};
const glassMat = new THREE.MeshLambertMaterial({ color: "#d8f3f2", transparent: true, opacity: 0.42, depthWrite: false, side: THREE.DoubleSide });
const rimMat = twoTone(new THREE.MeshLambertMaterial({ color: "#c4ecea" }), 0.15);
const chocoSide = twoTone(new THREE.MeshLambertMaterial({ color: "#8a4626" }), 0.15);
const chocoTop = twoTone(new THREE.MeshLambertMaterial({ color: "#a65a34" }), 0.15);
const crackDark = new THREE.MeshBasicMaterial({ color: "#16242c", side: THREE.DoubleSide });
const crackLite = new THREE.MeshBasicMaterial({ color: "#ffffff", side: THREE.DoubleSide });
const streamMat = twoTone(new THREE.MeshLambertMaterial({ color: "#8a4626" }), 0.15);

class Glass {
  g = new THREE.Group(); private choco: THREE.Mesh; private cracks: THREE.Mesh[] = []; private crackN = 0; private stream: THREE.Mesh;
  kind: "thick" | "thin";
  constructor(parent: THREE.Object3D, kind: "thick" | "thin", seed: number) {
    this.kind = kind;
    const { R, h, w, b } = GEO[kind];
    // lathe profile: outer wall up, rim, inner wall down, inner bottom
    const pts = [V(0.0001, 0, 0), V(R * 0.96, 0, 0), V(R, 0.006, 0), V(R, h, 0), V(R - w, h, 0), V(R - w, b, 0), V(0.0001, b, 0)].map((p) => new THREE.Vector2(p.x, p.y));
    const shell = new THREE.Mesh(new THREE.LatheGeometry(pts, 40), glassMat);
    shell.renderOrder = 2; this.g.add(shell);
    const rim = new THREE.Mesh(new THREE.RingGeometry(R - w, R, 40).rotateX(-Math.PI / 2).translate(0, h + 0.0005, 0), rimMat); this.g.add(rim);
    const base = new THREE.Mesh(new THREE.CylinderGeometry(R * 0.97, R * 0.96, b, 40).translate(0, b / 2, 0), new THREE.MeshLambertMaterial({ color: "#bfe6e4", transparent: true, opacity: 0.7, depthWrite: false }));
    base.renderOrder = 1; this.g.add(base);
    this.choco = new THREE.Mesh(new THREE.CylinderGeometry(R - w - 0.0008, R - w - 0.0008, 1, 36).translate(0, 0.5, 0), [chocoSide, chocoTop, chocoSide]);
    this.choco.position.y = b; this.g.add(this.choco);
    this.stream = new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.006, 1, 10).translate(0, 0.5, 0), streamMat);
    this.g.add(this.stream);
    // crack network on the outer face (toward +z), as strips revealed in order of growth
    const rr = (k: number) => { const x = Math.sin(seed * 91.7 + k * 13.1) * 43758.5; return x - Math.floor(x); };
    const segs: [THREE.Vector3, THREE.Vector3, number][] = [];
    const onWall = (a: number, y: number) => V(Math.sin(a) * (R + 0.0012), y, Math.cos(a) * (R + 0.0012));
    const branch = (a0: number, y0: number, da: number, dy: number, n: number, d0: number, depth: number) => {
      let a = a0, y = y0;
      for (let i = 0; i < n; i++) {
        const a1 = a + da * (0.6 + 0.8 * rr(i + depth * 7)) * (i % 2 ? -1 : 1) + da * 0.4, y1 = Math.max(0.01, y + dy * (0.7 + 0.6 * rr(i + 3 + depth * 5)));
        segs.push([onWall(a, y), onWall(a1, y1), d0 + i]);
        if (depth < 1 && rr(i + 11) > 0.55) branch(a1, y1, -da * 1.3, dy * 0.7, 3, d0 + i + 1, depth + 1);
        a = a1; y = y1;
      }
    };
    const a0 = (rr(1) - 0.5) * 0.5;
    branch(a0, h, 0.1, -h / 7, 7, 0, 0);
    branch(a0 + 0.05, h * 0.75, -0.16, -h / 9, 4, 2, 1);
    segs.sort((p, q) => p[2] - q[2]);
    const strip = (wd: number, off: number) => {
      const pos: number[] = [];
      for (const [p, q] of segs) {
        const d = q.clone().sub(p), n = V(p.x, 0, p.z).normalize(), side = n.clone().cross(d).normalize().multiplyScalar(wd / 2);
        const o = side.clone().normalize().multiplyScalar(off), lift = n.clone().multiplyScalar(off ? 0.0003 : 0.0006);
        const A = p.clone().sub(side).add(o).add(lift), B = p.clone().add(side).add(o).add(lift), C = q.clone().add(side).add(o).add(lift), D = q.clone().sub(side).add(o).add(lift);
        pos.push(A.x, A.y, A.z, B.x, B.y, B.z, C.x, C.y, C.z, A.x, A.y, A.z, C.x, C.y, C.z, D.x, D.y, D.z);
      }
      const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
      return geo;
    };
    this.crackN = segs.length;
    for (const [geo, mat] of [[strip(0.003, 0.0026), crackLite], [strip(0.0042, 0), crackDark]] as const) {
      const m = new THREE.Mesh(geo, mat); m.layers.set(NOINK); m.frustumCulled = false; m.renderOrder = 3; this.cracks.push(m); this.g.add(m);
    }
    parent.add(this.g);
  }
  set(s: GlassState) {
    const { h, b, w } = GEO[this.kind];
    this.g.visible = true;
    this.g.position.set(s.x, s.y, s.z);
    this.g.rotation.set(s.rx ?? 0, s.ry ?? 0, s.rz ?? 0, "YXZ");
    const lv = Math.max(0.0001, s.level * (h - b));
    this.choco.visible = s.level > 0.01; this.choco.scale.y = lv;
    this.stream.visible = s.pour > 0;
    if (s.pour > 0) { this.stream.position.y = b + lv; this.stream.scale.y = 0.45; this.stream.position.x = (GEO[this.kind].R - w) * 0.2; }
    const n = Math.round(clamp01(s.crack) * this.crackN) * 6;
    for (const m of this.cracks) { m.visible = n > 0; m.geometry.setDrawRange(0, n); }
  }
}

// ---------------- cut-away walls ----------------
const NL = 14;
class CutWall {
  g = new THREE.Group(); private layers: THREE.Mesh[] = []; private mats: THREE.MeshLambertMaterial[] = []; private choco: THREE.Mesh;
  T: number;
  constructor(parent: THREE.Object3D, T: number) {
    this.T = T;
    for (let i = 0; i < NL; i++) {
      const m = twoTone(new THREE.MeshLambertMaterial({ color: "#9fd6e8" }), 0.15);
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(T / NL + 0.0005, 1, 0.6).translate(0, 0.5, 0), m);
      mesh.position.x = (i + 0.5) * (T / NL); mesh.castShadow = true; mesh.receiveShadow = true;
      this.layers.push(mesh); this.mats.push(m); this.g.add(mesh);
    }
    this.choco = new THREE.Mesh(new THREE.BoxGeometry(0.5, 2.6, 0.62).translate(-0.25, 1.3, 0), twoTone(new THREE.MeshLambertMaterial({ color: "#8a4a2a" }), 0.15));
    this.choco.receiveShadow = true; this.g.add(this.choco);
    parent.add(this.g);
  }
  set(w: Wall) {
    this.g.visible = true; this.g.position.set(w.x0, 0, 0);
    const cold = new THREE.Color("#8fd0ea"), hot = new THREE.Color("#ff6a3a");
    for (let i = 0; i < NL; i++) {
      const s = (i + 0.5) / NL, k = w.heat(s);
      this.mats[i].color.copy(cold).lerp(hot, k);
      const H = 2.9 * (1 + 0.13 * k * w.grow);
      this.layers[i].scale.y = H; this.layers[i].position.y = 0.05 - (H - 2.9) / 2;
    }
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
  private glasses: Record<"thick" | "thin", Glass[]> = { thick: [], thin: [] };
  private walls: CutWall[] = []; private wallsThin: CutWall[] = [];
  private door = new THREE.Group(); private festa = new THREE.Group(); private pot = new THREE.Group();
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
    const b = new Batch();
    const street = lam("streetC", () => ({ map: rep(cobbleHD(), 30, 30) }));
    const walk = lam("walkC", () => ({ color: "#d9cbb2" }));
    const curb = lam("curbC", () => ({ color: "#bfb39e" }));
    const shopWall = lam("shopWall", () => ({ color: "#f2c66d" }));
    const shopTrim = lam("shopTrim", () => ({ color: "#7a3b2a" }));
    const roofM = lam("shopRoof", () => ({ color: "#b8553a" }));
    const inner = lam("shopIn", () => ({ map: rep(tileTex(), 3, 2) }));
    const floorIn = lam("shopFloor", () => ({ color: "#a8744a" }));
    const wood = lam("woodC", () => ({ color: "#8a5a3c" }));
    const woodL = lam("woodL", () => ({ color: "#c08a5a" }));
    const marble = lam("marble", () => ({ color: "#f4efe6" }));
    const jarM = lam("jar", () => ({ color: "#e8a24a" }));
    const jarM2 = lam("jar2", () => ({ color: "#d86a8a" }));
    const potM = lam("pot", () => ({ color: "#c0703a" }));
    const hill = lam("hillC", () => ({ color: "#7fa65a" }));

    // ---- ground: street (cobbles), sidewalks ----
    const gnd = new THREE.PlaneGeometry(400, 400); gnd.rotateX(-Math.PI / 2);
    b.add(gnd, street);
    b.add(boxGeo(V(-200, 0, -12), V(200, 0.02, -2.6)), walk);
    b.add(boxGeo(V(-200, 0, 2.6), V(200, 0.02, 12)), walk);
    b.add(boxGeo(V(-200, 0, -2.75), V(200, 0.035, -2.6)), curb);
    b.add(boxGeo(V(-200, 0, 2.6), V(200, 0.035, 2.75)), curb);

    // ---- the chocolateria (x -3.5..3.5, facade z -4.2..-4.0) ----
    const FZ0 = -4.2, FZ1 = -4.0, X0 = -3.5, X1 = 3.5, H = 4.2;
    const fac = (x0: number, x1: number, y0: number, y1: number) => b.add(boxGeo(V(x0, y0, FZ0), V(x1, y1, FZ1)), shopWall);
    fac(X0, -2.2, 0, H); fac(-2.2, 0.6, 2.4, H); fac(-2.2, 0.6, 0, 0.05); fac(0.6, 1.4, 0, H); fac(1.4, 2.4, 2.2, H); fac(2.4, X1, 0, H);
    b.add(boxGeo(V(X0, 0, -10), V(X0 + 0.2, H, FZ0)), shopWall); b.add(boxGeo(V(X1 - 0.2, 0, -10), V(X1, H, FZ0)), shopWall);
    b.add(boxGeo(V(X0, 0, -10.2), V(X1, H, -10)), shopWall);
    b.add(boxGeo(V(X0 - 0.15, H, -10.4), V(X1 + 0.15, H + 0.25, FZ1 + 0.25)), shopTrim); // cornice / flat roof edge
    const rg = new THREE.BufferGeometry(); // low hip roof
    b.add(quad(V(X0 - 0.15, H + 0.25, FZ1 + 0.25), V(X1 + 0.15, H + 0.25, FZ1 + 0.25), V(X1 - 1, H + 1.6, -7.2), V(X0 + 1, H + 1.6, -7.2)), roofM); void rg;
    b.add(quad(V(X1 + 0.15, H + 0.25, -10.4), V(X0 - 0.15, H + 0.25, -10.4), V(X0 + 1, H + 1.6, -7.2), V(X1 - 1, H + 1.6, -7.2)), roofM);
    // trims around the window and door, pink pilasters
    b.add(boxGeo(V(-2.35, 2.4, FZ1), V(0.75, 2.55, FZ1 + 0.08)), shopTrim);
    b.add(boxGeo(V(-2.35, 0, FZ1), V(-2.2, 2.55, FZ1 + 0.08)), shopTrim); b.add(boxGeo(V(0.6, 0, FZ1), V(0.75, 2.55, FZ1 + 0.08)), shopTrim);
    b.add(boxGeo(V(1.3, 0, FZ1), V(1.4, 2.3, FZ1 + 0.08)), shopTrim); b.add(boxGeo(V(2.4, 0, FZ1), V(2.5, 2.3, FZ1 + 0.08)), shopTrim);
    b.add(boxGeo(V(1.3, 2.2, FZ1), V(2.5, 2.3, FZ1 + 0.08)), shopTrim);
    // the counter (marble top over a wooden front)
    b.add(boxGeo(V(-2.2, 0, -4.45), V(0.6, COUNTER_Y - 0.05, -3.8)), wood);
    b.add(boxGeo(V(-2.25, COUNTER_Y - 0.05, -4.5), V(0.65, COUNTER_Y, -3.75)), marble);
    for (let i = 0; i < 5; i++) b.add(boxGeo(V(-2.05 + i * 0.55, 0.15, -3.79), V(-1.65 + i * 0.55, COUNTER_Y - 0.15, -3.77)), woodL);
    // interior: floor, tiled walls, shelves with jars
    b.add(boxGeo(V(X0 + 0.2, 0, -10), V(X1 - 0.2, 0.01, FZ0)), floorIn);
    b.add(quad(V(X0 + 0.2, 0, -9.99), V(X1 - 0.2, 0, -9.99), V(X1 - 0.2, H, -9.99), V(X0 + 0.2, H, -9.99), 1, 1), inner);
    b.add(boxGeo(V(X0 + 0.2, 0, -6.4), V(X1 - 0.2, H, -6.3)), inner); // back wall close behind Cida
    for (const y of [1.45, 2.05, 2.65]) {
      b.add(boxGeo(V(-2.6, y, -6.3), V(0.9, y + 0.05, -6.0)), wood);
      for (let i = 0; i < 9; i++) {
        const x = -2.45 + i * 0.38, hj = 0.22 + ((i * 7 + y * 10) % 3) * 0.05;
        b.add(new THREE.CylinderGeometry(0.1, 0.1, hj, 14).translate(x, y + 0.05 + hj / 2, -6.15), (i + Math.round(y * 10)) % 2 ? jarM : jarM2);
      }
    }
    // the sign
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 0.85), new THREE.MeshBasicMaterial({ map: signTex("CHOCOLATERIA", "ACONCHEGO", "#5a2c18", "#f8e2b8") }));
    sign.position.set(-0.8, 3.3, FZ1 + 0.03); R.add(sign);
    b.add(boxGeo(V(-2.55, 2.82, FZ1), V(0.95, 3.78, FZ1 + 0.02)), shopTrim);
    // awning over the counter
    const aw = lam("awn", () => ({ map: rep(stripeTex(), 4, 1), side: THREE.DoubleSide }));
    b.add(quad(V(-2.4, 2.65, FZ1), V(0.8, 2.65, FZ1), V(0.8, 2.25, FZ1 + 0.9), V(-2.4, 2.25, FZ1 + 0.9), 1, 1), aw);
    // ---- door (hinged at x = 1.4, opens to the street) ----
    const dm = twoTone(new THREE.MeshLambertMaterial({ color: "#3f6a4a" }), 0.15);
    const dpan = new THREE.Mesh(new THREE.BoxGeometry(DOOR_W, 2.2, 0.06).translate(DOOR_W / 2, 1.1, 0), dm); dpan.castShadow = true; this.door.add(dpan);
    const knob = new THREE.Mesh(new THREE.SphereGeometry(0.04, 10, 8), twoTone(new THREE.MeshLambertMaterial({ color: "#d8b04a" }), 0.15)); knob.position.set(DOOR_W - 0.12, 1.05, 0.05); this.door.add(knob);
    this.door.position.set(DOOR_HINGE[0], 0, DOOR_HINGE[2] - 0.1); R.add(this.door);
    // dark doorway behind
    b.add(quad(V(1.4, 0, FZ0 - 0.6), V(2.4, 0, FZ0 - 0.6), V(2.4, 2.2, FZ0 - 0.6), V(1.4, 2.2, FZ0 - 0.6)), lam("doorDark", () => ({ color: "#5a3a2a" })));

    // ---- Tonico's stall (counter z 4.2..4.7, x -0.4..1.4) ----
    b.add(boxGeo(V(-0.4, 0, 4.2), V(1.4, 0.95, 4.7)), woodL);
    b.add(boxGeo(V(-0.45, 0.95, 4.15), V(1.45, 1.0, 4.75)), wood);
    for (const x of [-0.38, 1.32]) for (const z of [4.22, 5.6]) b.add(boxGeo(V(x, 0, z), V(x + 0.07, 2.35, z + 0.07)), wood);
    b.add(quad(V(1.55, 2.35, 4.0), V(-0.55, 2.35, 4.0), V(-0.55, 2.6, 5.8), V(1.55, 2.6, 5.8), 3, 1), aw);
    const tsign = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 0.42), new THREE.MeshBasicMaterial({ map: signTex("CHOCOLATE QUENTE", "TONICO", "#2f5f6a", "#f8e2b8") }));
    tsign.position.set(0.5, 2.62, 3.99); tsign.rotation.y = Math.PI; R.add(tsign);
    b.add(boxGeo(V(-0.4, 1.0, 5.55), V(1.4, 1.05, 5.75)), wood); // back shelf
    b.add(new THREE.CylinderGeometry(0.16, 0.14, 0.3, 16).translate(1.15, 1.15, 5.65), potM);

    // ---- houses on both sides ----
    let si = 0;
    for (let x = -46; x <= 46; x += 8.2) {
      if (x > -8 && x < 8) { si++; continue; }
      house(b, x, -7.6, 0, 7.4, 7, [5.4, 6.4, 7.2][si % 3], si % 8, 0); si++;
    }
    for (let x = -46; x <= 46; x += 8.2) {
      house(b, x + 2, 9.6, Math.PI, 7.4, 7, [5.8, 6.6, 7.4][(si * 5) % 3], si % 8, 0); si++;
    }
    house(b, 7.6, -7.6, 0, 7, 7, 6.2, 5, 0); house(b, -7.6, -7.6, 0, 7, 7, 6.8, 2, 0);
    for (const x of [-12, 12, -28, 28]) { prop(b, {}, "tree_default", x, 0, -3.3, 4.2); prop(b, {}, "tree_default", x + 4, 0, 3.4, 4.0); }
    // far hills
    for (let i = 0; i < 22; i++) {
      const a = (i / 22) * Math.PI * 2, d = 300 + (i % 4) * 40, hgt = 30 + ((i * 37) % 5) * 10, r = 70 + ((i * 13) % 4) * 20;
      const cg = new THREE.ConeGeometry(r, hgt, 7); cg.translate(0, hgt / 2 - 2, 0);
      b.add(cg, hill, new THREE.Matrix4().makeTranslation(Math.cos(a) * d, 0, Math.sin(a) * d));
    }

    // ---- diagram studio: floor + backdrop ----
    const st = new THREE.MeshBasicMaterial({ map: studioTex() });
    for (const X of [DX, DX2]) {
      const back = new THREE.Mesh(new THREE.PlaneGeometry(26, 16), st); back.position.set(X, 6, -2.5); back.layers.set(NOINK); R.add(back);
      b.add(boxGeo(V(X - 13, -0.01, -2.5), V(X + 13, 0.0, 14)), lam("studioFloor", () => ({ color: "#e6d6b8" })));
    }
    b.build(R);

    // ---- bunting over the shop front + the pot ----
    const cols = ["#e2453c", "#e8c45a", "#3f6fb5", "#2f9a4f", "#f1eee4"];
    for (let k = 0; k < 2; k++) {
      const x0 = -3.4 + k * 3.4, x1 = x0 + 3.4, y = 3.95;
      for (let j = 0; j < 12; j++) {
        const u = (j + 0.5) / 12, x = x0 + (x1 - x0) * u, sag = 0.45 * 4 * u * (1 - u);
        const m = new THREE.Mesh(new THREE.PlaneGeometry(0.26, 0.3), new THREE.MeshBasicMaterial({ map: flagTexF(cols[j % 5]), transparent: true, alphaTest: 0.5, side: THREE.DoubleSide }));
        m.position.set(x, y - sag - 0.15, -3.55); m.layers.set(NOINK); this.festa.add(m);
      }
    }
    R.add(this.festa);
    const potB = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.18, 0.26, 24).translate(0, 0.13, 0), potM); potB.castShadow = true;
    const potS = new THREE.Mesh(new THREE.CircleGeometry(0.19, 24).rotateX(-Math.PI / 2).translate(0, 0.235, 0), chocoTop);
    const potH = new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.012, 6, 16).translate(0.25, 0.2, 0), potM);
    this.pot.add(potB, potS, potH); this.pot.position.set(0.2, COUNTER_Y, COUNTER_Z); R.add(this.pot);

    // ---- glasses + walls (pooled) ----
    for (let i = 0; i < 6; i++) { this.glasses.thick.push(new Glass(R, "thick", 10 + i)); this.glasses.thin.push(new Glass(R, "thin", 20 + i)); }
    this.walls.push(new CutWall(R, 1.2), new CutWall(R, 1.2)); this.wallsThin.push(new CutWall(R, 0.22));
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
    this.door.rotation.y = -doorAngle(id);
    this.festa.visible = id >= 7 && id <= 10;
    this.pot.visible = id === 8 || id === 9;
    const used = { thick: 0, thin: 0 };
    for (const g of glassesAt(id, t)) { const gl = this.glasses[g.kind][used[g.kind]++]; if (gl) gl.set(g); }
    for (const k of ["thick", "thin"] as const) for (let i = used[k]; i < this.glasses[k].length; i++) this.glasses[k][i].g.visible = false;
    let wi = 0, wt = 0;
    for (const w of wallsAt(id, t)) { if (w.T < 0.5) this.wallsThin[wt++].set(w); else this.walls[wi++].set(w); }
    for (let i = wi; i < this.walls.length; i++) this.walls[i].g.visible = false;
    for (let i = wt; i < this.wallsThin.length; i++) this.wallsThin[i].g.visible = false;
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
