// The whole place as one three.js scene: the Edificio Primavera as a dollhouse cut-away (three floors, bathrooms on
// the left with toilet and flush valve, Marta's living room with picture frames, the bedroom with the wardrobe, the
// kitchen with sink and tap; the iron riser pipe with its branches and elbows), its closed facade for the dusk hook,
// the street and the houses around, and the diagram studio far east (the cut-open pipe with the water wagons, the
// gate valve, the gauge stub and the air chamber; the zigzag pipe with the travelling pressure ring; the corridor).
import * as THREE from "three";
import { Batch, boxGeo, V, lam, house, prop, Kit, quad } from "../bridge/build";
import { ctex, rep, cloudHD, cobbleHD } from "../bridge/paint";
import { LIGHTS, LOOK, LightPreset } from "../bridge/lights";
import { TONE, CHAR, twoTone, untone } from "../bridge/shade";
import { NOINK } from "../bridge/ink";
import { Pool, Actor, Fx } from "../bridge/cast";
import { FPS, SHOTS, ShotDef, camAt, V3, DX, DX2, DX3, FLOOR_H, BACK_Z, RISER_X, RISER_Z, PIPE_R, TOILET_X, SINK_X, TAP_Y, fy,
  WARDROBE, shakeAt, frameTilt, tapFlow, tapHandle, PIPE_Y, PIPE_R2, GATE_X, WAG_L, STUB_X, wagonsAt, wagonsCushion, gateAt,
  stubAt, ZIG, waveS, zigPoint, cornerT, clamp01 } from "./story";
import { stage } from "./cast";

export const loadKit = async (): Promise<Kit> => ({});

// ---------------- painted textures ----------------
const tiles = (a: string, b2: string, n = 8) => ctex("tiles" + a + b2, 512, 512, (g) => {
  const s = 512 / n;
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { g.fillStyle = (i + j) % 2 ? a : b2; g.fillRect(i * s, j * s, s, s); }
  g.strokeStyle = "rgba(90,90,110,.35)"; g.lineWidth = 3;
  for (let i = 0; i <= n; i++) { g.beginPath(); g.moveTo(0, i * s); g.lineTo(512, i * s); g.stroke(); g.beginPath(); g.moveTo(i * s, 0); g.lineTo(i * s, 512); g.stroke(); }
});
const paper = (bg: string, fg: string) => ctex("paper" + bg + fg, 512, 512, (g) => {
  g.fillStyle = bg; g.fillRect(0, 0, 512, 512);
  g.fillStyle = fg; for (let i = 0; i < 8; i++) { g.fillRect(i * 64 + 24, 0, 16, 512); }
  for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { g.beginPath(); g.arc(i * 64 + 56, j * 64 + 32, 7, 0, 7); g.fill(); }
});
const planks = () => ctex("planks", 512, 512, (g, r) => {
  for (let i = 0; i < 8; i++) { g.fillStyle = ["#b07a4a", "#a8703f", "#ba8452"][i % 3]; g.fillRect(0, i * 64, 512, 64); g.fillStyle = "rgba(60,30,10,.5)"; g.fillRect(0, i * 64, 512, 4); g.fillRect(((i * 197) % 400) + 40 * r(), i * 64, 4, 64); }
});
const facadeTex = () => ctex("facadePrim", 768, 1024, (g) => {
  g.fillStyle = "#e9c98f"; g.fillRect(0, 0, 768, 1024);
  g.fillStyle = "#c98a5a"; g.fillRect(0, 980, 768, 44);
  for (let f = 0; f < 3; f++) for (let k = 0; k < 3; k++) {
    const x = 70 + k * 240, y = 90 + (2 - f) * 320;
    g.fillStyle = "#6a3a2a"; g.fillRect(x - 10, y - 10, 160, 210);
    g.fillStyle = f === 1 && k === 2 ? "#ffe9a8" : "#3b5a86"; g.fillRect(x, y, 140, 190);
    g.strokeStyle = "#f4efe6"; g.lineWidth = 8; g.strokeRect(x, y, 140, 190); g.beginPath(); g.moveTo(x + 70, y); g.lineTo(x + 70, y + 190); g.moveTo(x, y + 80); g.lineTo(x + 140, y + 80); g.stroke();
    g.fillStyle = "#7a4a2a"; g.fillRect(x - 18, y + 196, 176, 16);
  }
  g.fillStyle = "#5a2c18"; g.fillRect(234, 20, 300, 56); g.fillStyle = "#f8e2b8"; g.font = "bold 30px Georgia, serif"; g.textAlign = "center"; g.fillText("EDIFÍCIO PRIMAVERA", 384, 58);
});
const pictureTex = (k: number) => ctex("pic" + k, 256, 200, (g) => {
  g.fillStyle = "#6a3a1e"; g.fillRect(0, 0, 256, 200); g.fillStyle = "#f4efe6"; g.fillRect(14, 14, 228, 172);
  if (k === 0) { g.fillStyle = "#8fc8f0"; g.fillRect(22, 22, 212, 100); g.fillStyle = "#6aa84a"; g.fillRect(22, 110, 212, 68); g.fillStyle = "#f2c94c"; g.beginPath(); g.arc(190, 55, 18, 0, 7); g.fill(); }
  else if (k === 1) { g.fillStyle = "#e8d8c0"; g.fillRect(22, 22, 212, 156); g.fillStyle = "#a0643c"; g.beginPath(); g.ellipse(128, 90, 36, 44, 0, 0, 7); g.fill(); g.fillStyle = "#3a2a5a"; g.fillRect(70, 130, 116, 48); }
  else { g.fillStyle = "#f0e2c6"; g.fillRect(22, 22, 212, 156); g.fillStyle = "#c0353a"; for (let i = 0; i < 5; i++) { g.beginPath(); g.arc(60 + i * 34, 110 + 20 * Math.sin(i), 16, 0, 7); g.fill(); } g.fillStyle = "#2f9a4f"; g.fillRect(40, 140, 176, 10); }
});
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
const T2 = (c: string) => twoTone(new THREE.MeshLambertMaterial({ color: c }), 0.12);

/** cylinder between two points */
const tube = (a: THREE.Vector3, b: THREE.Vector3, r: number, seg = 14) => {
  const d = b.clone().sub(a), L = d.length();
  const g = new THREE.CylinderGeometry(r, r, L, seg, 1);
  const q = new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d.normalize());
  g.applyQuaternion(q); const m = a.clone().add(b).multiplyScalar(0.5); g.translate(m.x, m.y, m.z);
  return g;
};

export class World {
  root = new THREE.Group();
  private pool = new Pool();
  private actors: Actor[] = [];
  private fxs: Fx[] = [];
  private hemi: THREE.HemisphereLight; private sun: THREE.DirectionalLight;
  private sky: THREE.Mesh; private skyM: THREE.ShaderMaterial; private fog = new THREE.Fog("#bccbec", 25, 420);
  private sunCache = new Map<number, THREE.Vector3>();
  private clouds: THREE.Mesh[] = []; private cloudMaps: Record<"day" | "golden", THREE.Texture[]>;
  private bld = new THREE.Group(); private pipes = new THREE.Group(); private facade: THREE.Mesh;
  private frames: THREE.Mesh[] = []; private tapStream: THREE.Mesh; private tapLever = new THREE.Group();
  private wagons: THREE.Mesh[] = []; private gate: THREE.Mesh; private stub = new THREE.Group(); private stubWater: THREE.Mesh; private stubAir: THREE.Mesh;
  private gaugeStub = new THREE.Group();
  private zig = new THREE.Group(); private elbows: THREE.Mesh[] = []; private ring: THREE.Mesh;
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
    // ---- outside: street, sidewalk, houses ----
    const b = new Batch();
    const gnd = new THREE.PlaneGeometry(400, 400); gnd.rotateX(-Math.PI / 2);
    b.add(gnd, lam("streetC", () => ({ map: rep(cobbleHD(), 30, 30) })));
    b.add(boxGeo(V(-200, 0, -30), V(200, 0.03, 3.2)), lam("walkC", () => ({ color: "#d9cbb2" })));
    b.add(boxGeo(V(-200, 0, 3.2), V(200, 0.05, 3.35)), lam("curbC", () => ({ color: "#bfb39e" })));
    let si = 0;
    for (const x of [-11.5, -19.7, 11.5, 19.7, -27.9, 27.9]) { house(b, x, -3.6, 0, 7.4, 7, [6.4, 7.2, 5.8][si % 3], si % 8, 0); si++; }
    for (let x = -42; x <= 42; x += 8.2) { house(b, x, 14.5, Math.PI, 7.4, 7, [5.8, 6.6, 7.4][si % 3], si % 8, 0); si++; }
    for (let x = -30; x <= 30; x += 8.2) { house(b, x, -16, 0, 7.4, 7, [8.4, 9.6, 7.6][si % 3], si % 8, 0); si++; }
    for (const x of [-6, 6]) prop(b, {}, "tree_default", x, 0, 2.4, 4.4);
    const hill = lam("hillC", () => ({ color: "#7fa65a" }));
    for (let i = 0; i < 22; i++) {
      const a = (i / 22) * Math.PI * 2, d = 300 + (i % 4) * 40, hgt = 30 + ((i * 37) % 5) * 10, r = 70 + ((i * 13) % 4) * 20;
      const cg = new THREE.ConeGeometry(r, hgt, 7); cg.translate(0, hgt / 2 - 2, 0);
      b.add(cg, hill, new THREE.Matrix4().makeTranslation(Math.cos(a) * d, 0, Math.sin(a) * d));
    }
    // ---- diagram studio floors + backdrops ----
    const st = new THREE.MeshBasicMaterial({ map: studioTex() });
    for (const X of [DX, DX2]) {
      const back = new THREE.Mesh(new THREE.PlaneGeometry(30, 18), st); back.position.set(X, 7, -3.0); back.layers.set(NOINK); R.add(back);
      b.add(boxGeo(V(X - 15, -0.01, -3.0), V(X + 15, 0.0, 14)), lam("studioFloor", () => ({ color: "#e6d6b8" })));
    }
    b.build(R);

    // ---- the building (its own group: it shakes) ----
    const ib = new Batch();
    const X0 = -3.5, X1 = 3.5, Z0 = BACK_Z, H = FLOOR_H, NF = 3, PART = -1.0;
    const ext = lam("bldExt", () => ({ color: "#e9c98f" })), slab = lam("slab", () => ({ color: "#d8cfc2" })), slabCut = lam("slabCut", () => ({ color: "#a89a8a" }));
    const roofM = lam("bldRoof", () => ({ color: "#b8553a" })), trim = lam("bldTrim", () => ({ color: "#7a4a2a" }));
    const wallMats = [
      [lam("bathT0", () => ({ map: rep(tiles("#dff0f6", "#a9d4e6"), 3, 2) })), lam("kitch", () => ({ map: rep(tiles("#fdf6e4", "#e8c45a", 10), 4, 2) }))],
      [lam("bathT1", () => ({ map: rep(tiles("#f4e6ee", "#e0b4c8"), 3, 2) })), lam("living", () => ({ map: rep(paper("#d9e8c8", "#b8d0a0"), 3, 2) }))],
      [lam("bathT2", () => ({ map: rep(tiles("#e6f4e0", "#b4d8a4"), 3, 2) })), lam("bedroom", () => ({ map: rep(paper("#f2dcc8", "#e6bfa0"), 3, 2) }))],
    ];
    const floorM = [lam("fl0", () => ({ map: rep(tiles("#efe6d6", "#c9b9a0", 6), 3, 3) })), lam("fl1", () => ({ map: rep(planks(), 2, 2) })), lam("fl2", () => ({ map: rep(planks(), 2, 2) }))];
    for (let k = 0; k < NF; k++) {
      const y = k * H;
      ib.add(boxGeo(V(X0, y, Z0), V(X1, y + 0.02, 0)), floorM[k]);
      ib.add(quad(V(X0, y, Z0 + 0.01), V(PART, y, Z0 + 0.01), V(PART, y + H, Z0 + 0.01), V(X0, y + H, Z0 + 0.01), 1, 1), wallMats[k][0]);
      ib.add(quad(V(PART, y, Z0 + 0.01), V(X1, y, Z0 + 0.01), V(X1, y + H, Z0 + 0.01), V(PART, y + H, Z0 + 0.01), 1, 1), wallMats[k][1]);
      // side walls inside
      ib.add(quad(V(X0 + 0.01, y, 0), V(X0 + 0.01, y, Z0), V(X0 + 0.01, y + H, Z0), V(X0 + 0.01, y + H, 0), 1, 1), wallMats[k][0]);
      ib.add(quad(V(X1 - 0.01, y, Z0), V(X1 - 0.01, y, 0), V(X1 - 0.01, y + H, 0), V(X1 - 0.01, y + H, Z0), 1, 1), wallMats[k][1]);
      // partition with a doorway (z -2.6..-1.6)
      ib.add(boxGeo(V(PART - 0.06, y, Z0), V(PART + 0.06, y + H, -2.6)), slab);
      ib.add(boxGeo(V(PART - 0.06, y, -1.6), V(PART + 0.06, y + H, -0.2)), slab);
      ib.add(boxGeo(V(PART - 0.06, y + 2.2, -2.6), V(PART + 0.06, y + H, -1.6)), slab);
      // slab above (ceiling) with a darker cut face toward the viewer
      ib.add(boxGeo(V(X0 - 0.2, y + H - 0.12, Z0 - 0.2), V(X1 + 0.2, y + H + 0.12, 0.0)), slab);
      ib.add(boxGeo(V(X0 - 0.2, y + H - 0.12, 0.0), V(X1 + 0.2, y + H + 0.12, 0.04)), slabCut);
    }
    // outer shell: side walls, back wall, roof, cut faces of the walls
    ib.add(boxGeo(V(X0 - 0.2, -0.05, Z0 - 0.2), V(X0, NF * H + 0.12, 0.0)), ext); ib.add(boxGeo(V(X1, -0.05, Z0 - 0.2), V(X1 + 0.2, NF * H + 0.12, 0.0)), ext);
    ib.add(boxGeo(V(X0 - 0.2, -0.05, Z0 - 0.2), V(X1 + 0.2, NF * H + 0.12, Z0)), ext);
    ib.add(boxGeo(V(X0 - 0.2, -0.05, 0.0), V(X0, NF * H + 0.12, 0.04)), slabCut); ib.add(boxGeo(V(X1, -0.05, 0.0), V(X1 + 0.2, NF * H + 0.12, 0.04)), slabCut);
    ib.add(boxGeo(V(X0 - 0.35, NF * H + 0.12, Z0 - 0.35), V(X1 + 0.35, NF * H + 0.35, 0.15)), trim);
    ib.add(quad(V(X0 - 0.35, NF * H + 0.35, 0.15), V(X1 + 0.35, NF * H + 0.35, 0.15), V(X1 - 1.0, NF * H + 1.9, Z0 / 2), V(X0 + 1.0, NF * H + 1.9, Z0 / 2)), roofM);
    ib.add(quad(V(X1 + 0.35, NF * H + 0.35, Z0 - 0.35), V(X0 - 0.35, NF * H + 0.35, Z0 - 0.35), V(X0 + 1.0, NF * H + 1.9, Z0 / 2), V(X1 - 1.0, NF * H + 1.9, Z0 / 2)), roofM);
    // ---- furniture ----
    const white = lam("porcelain", () => ({ color: "#f8f6f0" })), chrome = lam("chrome", () => ({ color: "#c9d0d8" })), wood = lam("furnW", () => ({ color: "#8a5a3c" }));
    const woodL = lam("furnWL", () => ({ color: "#c08a5a" })), sofa = lam("sofaM", () => ({ color: "#c25a7a" })), bedM = lam("bedM", () => ({ color: "#5a8fc2" })), sheet = lam("sheetM", () => ({ color: "#f4efe6" }));
    for (let k = 0; k < NF; k++) {
      const y = k * H;
      // toilet + flush valve (on the wall above it)
      ib.add(boxGeo(V(TOILET_X - 0.2, y, -3.95), V(TOILET_X + 0.2, y + 0.42, -3.45)), white);
      ib.add(new THREE.CylinderGeometry(0.24, 0.18, 0.38, 20).scale(1, 1, 1.25).translate(TOILET_X, y + 0.2, -3.25), white);
      ib.add(new THREE.TorusGeometry(0.2, 0.04, 8, 20).rotateX(Math.PI / 2).scale(1, 1, 1.25).translate(TOILET_X, y + 0.41, -3.25), white);
      ib.add(new THREE.CylinderGeometry(0.07, 0.07, 0.22, 14).rotateX(Math.PI / 2).translate(TOILET_X, y + 1.15, -3.88), chrome);
      ib.add(new THREE.CylinderGeometry(0.05, 0.05, 0.03, 14).rotateX(Math.PI / 2).translate(TOILET_X, y + 1.15, -3.76), lam("valveBtn", () => ({ color: "#e2453c" })));
      ib.add(tube(V(TOILET_X, y + 1.15, -3.88), V(TOILET_X, y + 0.45, -3.88), 0.035), chrome);
      // a small sink in each bathroom
      ib.add(boxGeo(V(-3.4, y + 0.8, -2.6), V(-3.0, y + 0.95, -2.0)), white);
    }
    // ground floor kitchen: counter with sink, cabinets, plates, window frame
    ib.add(boxGeo(V(-0.9, 0, -3.95), V(3.4, 0.9, -3.35)), woodL);
    ib.add(boxGeo(V(-0.92, 0.9, -3.97), V(3.42, 0.96, -3.3)), lam("counterTop", () => ({ color: "#e8e2d8" })));
    ib.add(boxGeo(V(SINK_X - 0.35, 0.78, -3.85), V(SINK_X + 0.35, 0.965, -3.4)), lam("sinkIn", () => ({ color: "#9aa3ab" })));
    for (let i = 0; i < 5; i++) ib.add(boxGeo(V(-0.8 + i * 0.85, 0.12, -3.34), V(-0.1 + i * 0.85, 0.8, -3.32)), wood);
    for (let i = 0; i < 4; i++) ib.add(new THREE.CylinderGeometry(0.16, 0.14, 0.025, 20).translate(2.4, 0.98 + i * 0.03, -3.65), white);
    ib.add(boxGeo(V(0.2, 1.9, -3.96), V(2.0, 2.65, -3.4)), woodL); // upper cabinet
    // Marta's living room (floor 2): sofa, side table, radio, lamp
    ib.add(boxGeo(V(1.0, fy(1), -3.9), V(3.0, fy(1) + 0.45, -3.2)), sofa);
    ib.add(boxGeo(V(1.0, fy(1), -3.95), V(3.0, fy(1) + 0.95, -3.75)), sofa);
    ib.add(boxGeo(V(0.85, fy(1), -3.9), V(1.05, fy(1) + 0.6, -3.2)), sofa); ib.add(boxGeo(V(2.95, fy(1), -3.9), V(3.15, fy(1) + 0.6, -3.2)), sofa);
    ib.add(boxGeo(V(-0.6, fy(1), -3.9), V(0.2, fy(1) + 0.7, -3.4)), wood);
    ib.add(boxGeo(V(-0.45, fy(1) + 0.7, -3.8), V(0.05, fy(1) + 1.0, -3.5)), lam("radioM", () => ({ color: "#c9a06a" })));
    // bedroom (floor 3): bed, wardrobe
    ib.add(boxGeo(V(-0.5, fy(2), -3.9), V(1.4, fy(2) + 0.45, -1.9)), bedM); ib.add(boxGeo(V(-0.45, fy(2) + 0.45, -3.85), V(1.35, fy(2) + 0.55, -2.0)), sheet);
    ib.add(boxGeo(V(-0.5, fy(2), -3.98), V(1.4, fy(2) + 1.0, -3.88)), wood);
    ib.add(boxGeo(V(WARDROBE[0] - 0.65, WARDROBE[1], WARDROBE[2] - 0.5), V(WARDROBE[0] + 0.65, WARDROBE[1] + 2.0, WARDROBE[2] + 0.42)), wood);
    ib.add(boxGeo(V(WARDROBE[0] - 0.02, WARDROBE[1] + 0.1, WARDROBE[2] + 0.42), V(WARDROBE[0] + 0.02, WARDROBE[1] + 1.9, WARDROBE[2] + 0.44)), lam("furnDark", () => ({ color: "#4a2e1e" })));
    ib.build(this.bld);
    this.bld.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) m.receiveShadow = false; });
    R.add(this.bld);
    // picture frames in Marta's living room
    for (let k = 0; k < 3; k++) {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.48), new THREE.MeshBasicMaterial({ map: pictureTex(k) }));
      m.position.set(1.2 + k * 0.8, fy(1) + 1.75 + (k % 2) * 0.15, Z0 + 0.03); this.frames.push(m); this.bld.add(m);
    }
    // ---- the riser and its branches (they shake more) ----
    const iron = T2("#8a959e"), elbowM = T2("#6f7a84");
    const pb = new Batch();
    pb.add(tube(V(RISER_X, -0.3, RISER_Z), V(RISER_X, NF * H + 0.5, RISER_Z), PIPE_R), iron);
    for (let k = 0; k < NF; k++) {
      const y = k * H + 1.6;
      pb.add(tube(V(RISER_X, y, RISER_Z), V(TOILET_X, y, RISER_Z), PIPE_R * 0.8), iron);
      pb.add(tube(V(TOILET_X, y, RISER_Z), V(TOILET_X, k * H + 1.2, RISER_Z), PIPE_R * 0.8), iron);
      pb.add(new THREE.SphereGeometry(PIPE_R * 1.25, 12, 8).translate(RISER_X, y, RISER_Z), elbowM);
      pb.add(new THREE.SphereGeometry(PIPE_R * 1.15, 12, 8).translate(TOILET_X, y, RISER_Z), elbowM);
      for (const yy of [k * H + 0.4, k * H + 2.5]) pb.add(boxGeo(V(RISER_X - 0.1, yy, RISER_Z - 0.12), V(RISER_X + 0.1, yy + 0.06, RISER_Z + 0.09)), elbowM);
    }
    // kitchen branch to the tap, the tap and its spout
    pb.add(tube(V(RISER_X, 0.6, RISER_Z), V(SINK_X, 0.6, RISER_Z), PIPE_R * 0.8), iron);
    pb.add(tube(V(SINK_X, 0.6, RISER_Z), V(SINK_X, TAP_Y, RISER_Z), PIPE_R * 0.8), iron);
    pb.add(new THREE.SphereGeometry(PIPE_R * 1.2, 12, 8).translate(SINK_X, 0.6, RISER_Z), elbowM);
    pb.add(new THREE.SphereGeometry(PIPE_R * 1.2, 12, 8).translate(RISER_X, 0.6, RISER_Z), elbowM);
    const chromeT = T2("#d4dae0");
    pb.add(tube(V(SINK_X, TAP_Y, RISER_Z), V(SINK_X, TAP_Y, -3.62), 0.035), chromeT);
    pb.add(tube(V(SINK_X, TAP_Y, -3.62), V(SINK_X, TAP_Y - 0.12, -3.6), 0.03), chromeT);
    pb.build(this.pipes);
    this.pipes.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) m.receiveShadow = false; });
    const lever = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.16, 0.03).translate(0, 0.08, 0), chromeT);
    const knob = new THREE.Mesh(new THREE.SphereGeometry(0.035, 10, 8).translate(0, 0.16, 0), T2("#e2453c"));
    this.tapLever.add(lever, knob); this.tapLever.position.set(SINK_X, TAP_Y + 0.03, -3.74); this.pipes.add(this.tapLever);
    this.tapStream = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.024, 1, 10).translate(0, -0.5, 0), new THREE.MeshLambertMaterial({ color: "#8fd0f0", transparent: true, opacity: 0.85 }));
    this.tapStream.position.set(SINK_X, TAP_Y - 0.12, -3.6); this.tapStream.scale.y = TAP_Y - 0.12 - 0.8; this.pipes.add(this.tapStream);
    this.bld.add(this.pipes);
    // the facade (hook only)
    this.facade = new THREE.Mesh(new THREE.PlaneGeometry(7.4, NF * H + 0.4), new THREE.MeshLambertMaterial({ map: facadeTex() }));
    this.facade.position.set(0, (NF * H + 0.4) / 2 - 0.1, 0.06); R.add(this.facade);

    // ---- diagram: the cut-open pipe, the wagons, the gate valve, gauge stub, air chamber ----
    const pipeOut = new THREE.MeshLambertMaterial({ color: "#8a959e", side: THREE.DoubleSide });
    const half = new THREE.Mesh(new THREE.CylinderGeometry(PIPE_R2, PIPE_R2, 12, 40, 1, true, Math.PI / 2, Math.PI).rotateZ(Math.PI / 2).translate(GATE_X - 6, PIPE_Y, 0), twoTone(pipeOut, 0.12));
    half.receiveShadow = true; R.add(half);
    const trough = new THREE.Mesh(new THREE.CylinderGeometry(PIPE_R2, PIPE_R2, 12, 20, 1, true, Math.PI * 1.5, Math.PI * 0.42).rotateZ(Math.PI / 2).translate(GATE_X - 6, PIPE_Y, 0), twoTone(pipeOut, 0.12));
    trough.receiveShadow = true; R.add(trough);
    const rimM = T2("#6f7a84");
    for (const z of [-1, 1]) void z;
    const lip = new THREE.Mesh(new THREE.BoxGeometry(12, 0.04, 0.05).translate(GATE_X - 6, PIPE_Y, PIPE_R2), rimM); void lip;
    const lip2 = new THREE.Mesh(new THREE.BoxGeometry(12, 0.04, 0.05).translate(GATE_X - 6, PIPE_Y, -PIPE_R2), rimM); void lip2;
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(PIPE_R2 + 0.05, PIPE_R2 + 0.05, 0.12, 40).rotateZ(Math.PI / 2).translate(GATE_X + 0.35, PIPE_Y, 0), rimM); R.add(cap);
    const vbody = new THREE.Mesh(new THREE.BoxGeometry(0.34, 1.0, 0.9).translate(GATE_X, PIPE_Y + 0.75, 0), T2("#3f6fb5")); vbody.castShadow = true; R.add(vbody);
    const wheel = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.04, 8, 24).rotateX(Math.PI / 2).translate(GATE_X, PIPE_Y + 1.35, 0), T2("#e2453c")); R.add(wheel);
    const spindle = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.3).translate(GATE_X, PIPE_Y + 1.25, 0), T2("#c9d0d8")); R.add(spindle);
    this.gate = new THREE.Mesh(new THREE.BoxGeometry(0.08, PIPE_R2 * 2, PIPE_R2 * 1.9), T2("#2f4f8a")); this.gate.position.set(GATE_X, PIPE_Y + 0.9, 0); R.add(this.gate);
    const wagM = T2("#3f9ae0");
    for (let i = 0; i < 9; i++) {
      const w = new THREE.Mesh(new THREE.BoxGeometry(WAG_L, PIPE_R2 * 1.55, PIPE_R2 * 1.4), wagM);
      const top = new THREE.Mesh(new THREE.BoxGeometry(WAG_L * 0.96, 0.05, PIPE_R2 * 1.3).translate(0, PIPE_R2 * 0.8, 0), T2("#9fd8ff")); w.add(top);
      for (const sgn of [-1, 1]) w.add(new THREE.Mesh(new THREE.BoxGeometry(0.04, PIPE_R2 * 1.5, PIPE_R2 * 1.42).translate(sgn * WAG_L * 0.49, 0, 0), T2("#1f5f9e")));
      this.wagons.push(w); R.add(w);
    }
    // gauge stub (shot 13): a short riser with the dial (the dial itself is a 2D card from the cast)
    this.gaugeStub.add(new THREE.Mesh(tube(V(GATE_X - 0.45, PIPE_Y + PIPE_R2 - 0.02, 0), V(GATE_X - 0.45, PIPE_Y + 0.85, 0), 0.05), T2("#8a959e")));
    R.add(this.gaugeStub);
    // air chamber (shot 15): glass column on a T above the pipe
    const glass = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 1.4, 28, 1, true).translate(0, 0.7, 0), new THREE.MeshLambertMaterial({ color: "#d8f3f2", transparent: true, opacity: 0.35, depthWrite: false, side: THREE.DoubleSide }));
    glass.renderOrder = 2;
    const top = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.1, 28).translate(0, 1.42, 0), rimM);
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.22, 20).translate(0, -0.08, 0), rimM);
    this.stubWater = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.19, 1, 28).translate(0, 0.5, 0), T2("#3f9ae0"));
    this.stubAir = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.19, 1, 28).translate(0, -0.5, 0), new THREE.MeshLambertMaterial({ color: "#f4fbff", transparent: true, opacity: 0.55, depthWrite: false }));
    this.stubAir.renderOrder = 1;
    this.stub.add(glass, top, neck, this.stubWater, this.stubAir); this.stub.position.set(STUB_X, PIPE_Y + PIPE_R2 + 0.1, 0); R.add(this.stub);
    // ---- zigzag pipe with elbows (shot 14) ----
    const zp = new Batch(), zr = 0.11;
    for (let i = 1; i < ZIG.length; i++) zp.add(tube(V(ZIG[i - 1][0], ZIG[i - 1][1], 0), V(ZIG[i][0], ZIG[i][1], 0), zr, 18), lam("zigIron", () => ({ color: "#8a959e" })));
    zp.build(this.zig);
    for (let i = 1; i < ZIG.length - 1; i++) {
      const e = new THREE.Mesh(new THREE.SphereGeometry(zr * 1.45, 16, 10), elbowM); e.position.set(ZIG[i][0], ZIG[i][1], 0); e.castShadow = true;
      this.elbows.push(e); this.zig.add(e);
    }
    for (const [x, y] of [[0.95, 0.7], [-0.95, 1.7], [0.95, 2.7], [-0.95, 3.7]]) { const c = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.08, 0.3).translate(x, y, -0.12), T2("#5a646e")); this.zig.add(c); }
    const valveTop = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.3, 0.3).translate(-0.95, 4.3, 0), T2("#3f6fb5")); this.zig.add(valveTop);
    this.zig.position.set(DX2, 0, 0); R.add(this.zig);
    const wallZ = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 5.2), lam("zigWall", () => ({ map: rep(tiles("#efe6d6", "#e2d6c0", 8), 2, 2) }))); wallZ.position.set(DX2, 2.4, -0.3); R.add(wallZ);
    this.ring = new THREE.Mesh(new THREE.TorusGeometry(zr * 1.6, 0.05, 10, 28), new THREE.MeshBasicMaterial({ color: new THREE.Color(3.0, 2.6, 1.2) }));
    this.ring.layers.set(NOINK); R.add(this.ring);
    // ---- corridor (shot 12) ----
    const cb = new Batch(), cw = lam("corrWall", () => ({ map: rep(paper("#e8dcc8", "#d8c8ac"), 4, 2) })), door = lam("corrDoor", () => ({ color: "#8a5a3c" }));
    cb.add(boxGeo(V(DX3 - 1.3, 0, -14), V(DX3 + 1.3, 0.01, 8)), lam("corrFloor", () => ({ map: rep(tiles("#c9b9a0", "#efe6d6", 8), 2, 8) })));
    cb.add(quad(V(DX3 - 1.3, 0, 8), V(DX3 - 1.3, 0, -14), V(DX3 - 1.3, 3, -14), V(DX3 - 1.3, 3, 8), 6, 1), cw);
    cb.add(quad(V(DX3 + 1.3, 0, -14), V(DX3 + 1.3, 0, 8), V(DX3 + 1.3, 3, 8), V(DX3 + 1.3, 3, -14), 6, 1), cw);
    cb.add(boxGeo(V(DX3 - 1.3, 3, -14), V(DX3 + 1.3, 3.1, 8)), lam("corrCeil", () => ({ color: "#f4efe6" })));
    cb.add(quad(V(DX3 - 1.3, 0, -13.9), V(DX3 + 1.3, 0, -13.9), V(DX3 + 1.3, 3, -13.9), V(DX3 - 1.3, 3, -13.9)), cw);
    for (let k = 0; k < 5; k++) { const z = -11 + k * 3.4; cb.add(boxGeo(V(DX3 - 1.3, 0, z), V(DX3 - 1.25, 2.1, z + 0.9)), door); cb.add(boxGeo(V(DX3 + 1.25, 0, z + 1.4), V(DX3 + 1.3, 2.1, z + 2.3)), door); }
    cb.build(R);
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
    const sh = shakeAt(t);
    this.bld.position.set(0.035 * sh, 0.012 * Math.abs(sh), 0);
    this.pipes.position.set(0.03 * sh, 0, 0.02 * sh);
    this.frames.forEach((m, k) => { m.rotation.z = frameTilt(t, k) + 0.1 * sh * (k % 2 ? 1 : -1); });
    this.facade.visible = id === 1;
    const fl = tapFlow(t);
    this.tapStream.visible = fl > 0.02; this.tapStream.scale.x = this.tapStream.scale.z = 0.3 + 0.7 * fl;
    this.tapLever.rotation.z = -tapHandle(t);
    const wg = id === 11 ? wagonsAt(t) : id === 15 ? wagonsCushion(t) : id === 13 ? wagonsAt(32.9) : null;
    this.wagons.forEach((m, i) => {
      const w = wg?.[i];
      if (!w || w.x < GATE_X - 9) { m.visible = false; return; }
      m.visible = true; m.position.set(w.x, PIPE_Y - 0.02, 0); m.scale.set(w.sx, 1 + (1 - w.sx) * 0.6, 1);
    });
    const gt = gateAt(id, t);
    this.gate.position.y = PIPE_Y + 0.9 - 0.9 * gt;
    const sb = stubAt(t);
    this.stub.visible = id === 15 && sb.show > 0.01; this.stub.scale.set(1, Math.max(0.01, sb.show), 1);
    const hgt = 1.4, lvl = clamp01(sb.level) * hgt;
    this.stubWater.scale.y = Math.max(0.001, lvl); this.stubAir.position.y = hgt; this.stubAir.scale.y = Math.max(0.001, hgt - lvl);
    this.gaugeStub.visible = id === 13 || id === 11;
    // zigzag: the ring runs back, each elbow jolts as it passes
    const ws = id === 14 ? waveS(t) : -1;
    this.ring.visible = ws >= 0;
    if (ws >= 0) { const [x, y, a] = zigPoint(ws); this.ring.position.set(DX2 + x, y, 0); this.ring.rotation.set(0, Math.PI / 2, 0); this.ring.rotateX(-a); }
    this.elbows.forEach((m, i) => {
      const u = t - cornerT(i + 1), j = u > 0 && u < 0.5 ? Math.sin(u * 70) * Math.exp(-u * 8) : 0;
      m.position.set(ZIG[i + 1][0] + 0.05 * j, ZIG[i + 1][1] + 0.03 * j, 0); m.scale.setScalar(1 + 0.25 * Math.abs(j));
    });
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
      a.mesh.position.set(p.x + (p.y < 9.5 && p.x > -4 && p.x < 4 ? 0.035 * sh : 0), p.y, p.z);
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
