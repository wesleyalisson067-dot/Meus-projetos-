// The whole place as one three.js scene: dona Zuleica's kitchen (checkered floor, counter with the sink, cabinets,
// the window, the fridge with its door, the table), the diagram studio (the big cut-away jar at DX2, the lid
// cross-section at DXL), the gym at DX4 (mirror, dumbbell rack, bench, posters).
import * as THREE from "three";
import { Batch, boxGeo, V, lam, Kit } from "../bridge/build";
import { ctex, rep, cloudHD } from "../bridge/paint";
import { LIGHTS, LOOK, LightPreset } from "../bridge/lights";
import { TONE, CHAR, untone } from "../bridge/shade";
import { NOINK } from "../bridge/ink";
import { Pool, Actor, Fx } from "../bridge/cast";
import { FPS, SHOTS, ShotDef, camAt, V3, DX2, DXL, DX4, COUNTER_Y, TABLE_Y, P, JAR, BIGJ, lidAt, gapAt, freeAt, plopAt, heatAt, growAt, weightAt, weightGone } from "./story";
import { stage } from "./cast";

export const loadKit = async (): Promise<Kit> => ({});

// ---------------- painted textures ----------------
const textTex = (key: string, lines: { s: string; c: string; k?: number }[], bg: string, w = 1024, h = 256, border = "#ffffff", font = "Georgia, serif") => ctex("txt" + key, w, h, (g) => {
  g.fillStyle = bg; g.fillRect(0, 0, w, h);
  g.strokeStyle = border; g.lineWidth = 12; g.strokeRect(14, 14, w - 28, h - 28);
  g.textAlign = "center"; g.textBaseline = "middle";
  const tot = lines.reduce((a, l) => a + (l.k ?? 1), 0);
  let y = 0;
  for (const l of lines) {
    const hh = (h * 0.8 * (l.k ?? 1)) / tot;
    let size = hh * 0.8;
    g.font = `bold ${size}px ${font}`;
    size = Math.min(size, (size * (w - 90)) / Math.max(1, g.measureText(l.s).width));
    g.font = `bold ${size}px ${font}`;
    g.fillStyle = l.c; g.fillText(l.s, w / 2, h * 0.1 + y + hh / 2);
    y += hh;
  }
});
const checkTex = () => ctex("kitchenCheck", 256, 256, (g) => {
  for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { g.fillStyle = (x + y) % 2 ? "#e9e2d2" : "#c86a4a"; g.fillRect(x * 64, y * 64, 64, 64); }
});
const tileTex = () => ctex("backsplash", 256, 256, (g) => {
  g.fillStyle = "#f6f4ee"; g.fillRect(0, 0, 256, 256); g.strokeStyle = "rgba(120,140,150,.55)"; g.lineWidth = 3;
  for (let i = 0; i <= 8; i++) { g.beginPath(); g.moveTo(i * 32, 0); g.lineTo(i * 32, 256); g.stroke(); g.beginPath(); g.moveTo(0, i * 32); g.lineTo(256, i * 32); g.stroke(); }
});
const rubberTex = () => ctex("gymFloor", 256, 256, (g, r) => {
  g.fillStyle = "#3a3d46"; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 400; i++) { g.fillStyle = r() < 0.5 ? "rgba(90,95,110,.5)" : "rgba(20,20,26,.4)"; g.fillRect(r() * 256, r() * 256, 2, 2); }
  g.strokeStyle = "rgba(10,10,14,.6)"; g.lineWidth = 3; g.strokeRect(0, 0, 256, 256);
});
const jarLabel = () => ctex("palmitoLabel", 512, 128, (g) => {
  g.fillStyle = "#3f9a4a"; g.fillRect(0, 0, 512, 128); g.fillStyle = "#ffffff"; g.font = "bold 70px 'DejaVu Sans', sans-serif";
  g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("PALMITO", 256, 66);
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

export class World {
  root = new THREE.Group();
  private pool = new Pool();
  private actors: Actor[] = [];
  private fxs: Fx[] = [];
  private hemi: THREE.HemisphereLight; private sun: THREE.DirectionalLight;
  private sky: THREE.Mesh; private skyM: THREE.ShaderMaterial; private fog = new THREE.Fog("#bccbec", 25, 420);
  private sunCache = new Map<number, THREE.Vector3>();
  private clouds: THREE.Mesh[] = [];
  private jar = new THREE.Group(); private jarLid = new THREE.Group(); private fridgeDoor = new THREE.Group();
  private bigLid = new THREE.Group(); private button: THREE.Mesh; private dent: THREE.Mesh;
  private secLid = new THREE.Group(); private secLidM: THREE.MeshLambertMaterial; private bigLidM!: THREE.MeshLambertMaterial;
  private frustum = new THREE.Frustum(); private m4 = new THREE.Matrix4(); private v = new THREE.Vector3(); private sph = new THREE.Sphere();

  constructor(_kit: Kit) {
    const R = this.root;
    this.skyM = skyMat();
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(1100, 48, 24), this.skyM);
    this.sky.renderOrder = -1; this.sky.frustumCulled = false; this.sky.layers.set(NOINK); R.add(this.sky);
    this.hemi = new THREE.HemisphereLight("#cfe6ff", "#6c5c8c", 1.1);
    this.sun = new THREE.DirectionalLight("#fff0d6", 2.6);
    this.sun.castShadow = true; this.sun.shadow.mapSize.set(4096, 4096);
    R.add(this.hemi, this.sun, this.sun.target);
    const cm = [0, 1, 2, 3].map((k) => cloudHD(k, LOOK.day.cloud));
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * Math.PI * 2 + 0.3, d = 640 + (i % 3) * 60;
      const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: cm[i % 4], color: new THREE.Color(1.1, 1.1, 1.1), transparent: true, depthWrite: false, fog: false }));
      const w = 140 + (i % 4) * 30;
      m.position.set(Math.cos(a) * d, 110 + (i % 4) * 40, Math.sin(a) * d); m.scale.set(w, w / 2, 1);
      m.layers.set(NOINK); m.userData.x0 = m.position.x; this.clouds.push(m); R.add(m);
    }
    const b = new Batch(), bn = new Batch();
    const wood = lam("woodM", () => ({ color: "#a8754a" })), woodD = lam("woodDM", () => ({ color: "#6a3e24" }));
    const white = lam("whiteK", () => ({ color: "#f6f2ea" })), steel = lam("steelM", () => ({ color: "#b8c0c8" }));
    const gold = lam("lidGold", () => ({ color: "#d4a83a" }));
    const glassM = new THREE.MeshLambertMaterial({ color: "#d8f0e8", transparent: true, opacity: 0.35, depthWrite: false });

    // ================= the kitchen (origin) =================
    b.add(boxGeo(V(-3, -0.01, -2.6), V(3, 0.0, 4)), lam("kitchenFloor", () => ({ map: rep(checkTex(), 6, 7) })));
    const wallK = lam("kitchenWall", () => ({ color: "#cfe6dc" }));
    bn.add(boxGeo(V(-3.2, 0, -2.8), V(3.2, 2.8, -2.6)), wallK);
    bn.add(boxGeo(V(-3.2, 0, -2.8), V(-3.0, 2.8, 4.2)), wallK);
    bn.add(boxGeo(V(3.0, 0, -2.8), V(3.2, 2.8, 4.2)), wallK);
    bn.add(boxGeo(V(-3.2, 0, 4.0), V(3.2, 2.8, 4.2)), wallK);
    bn.add(boxGeo(V(-3.2, 2.8, -2.8), V(3.2, 3.0, 4.2)), lam("kitchenCeil", () => ({ color: "#f8f4ec" })));
    // back counter with the sink: cabinets, worktop, backsplash, upper cabinets, the window
    const cab = lam("cabinetM", () => ({ color: "#e8a85a" })), top = lam("worktopM", () => ({ color: "#f2ede2" }));
    b.add(boxGeo(V(-2.4, 0, -2.6), V(-0.9, COUNTER_Y - 0.04, -2.0)), cab); b.add(boxGeo(V(-0.3, 0, -2.6), V(1.1, COUNTER_Y - 0.04, -2.0)), cab);
    b.add(boxGeo(V(-0.9, 0, -2.6), V(-0.3, COUNTER_Y - 0.17, -2.0)), cab); b.add(boxGeo(V(-0.9, COUNTER_Y - 0.17, -2.1), V(-0.3, COUNTER_Y - 0.04, -2.0)), cab);
    b.add(boxGeo(V(-2.45, COUNTER_Y - 0.04, -2.6), V(-0.9, COUNTER_Y, -1.96)), top);
    b.add(boxGeo(V(-0.3, COUNTER_Y - 0.04, -2.6), V(1.15, COUNTER_Y, -1.96)), top);
    b.add(boxGeo(V(-0.9, COUNTER_Y - 0.04, -2.6), V(-0.3, COUNTER_Y, -2.46)), top);
    b.add(boxGeo(V(-0.9, COUNTER_Y - 0.04, -2.1), V(-0.3, COUNTER_Y, -1.96)), top);
    for (let i = 0; i < 5; i++) { const x = -2.4 + i * 0.7; b.add(boxGeo(V(x + 0.03, 0.12, -2.0), V(x + 0.67, COUNTER_Y - 0.1, -1.98)), lam("cabDoor", () => ({ color: "#f0b86a" }))); b.add(boxGeo(V(x + 0.3, 0.62, -1.98), V(x + 0.4, 0.65, -1.95)), steel); }
    b.add(boxGeo(V(-2.4, COUNTER_Y, -2.6), V(1.1, 1.5, -2.58)), lam("backsplash", () => ({ map: rep(tileTex(), 7, 1.2) })));
    b.add(boxGeo(V(-2.4, 1.75, -2.6), V(-1.3, 2.5, -2.25)), cab); b.add(boxGeo(V(0.1, 1.75, -2.6), V(1.1, 2.5, -2.25)), cab);
    b.add(boxGeo(V(-1.1, 1.55, -2.6), V(-0.1, 2.45, -2.58)), lam("kWinGlass", () => ({ color: "#9fd0f0" })));
    for (const [a0, a1, c0, c1] of [[-1.15, -0.05, 1.5, 1.56], [-1.15, -0.05, 2.44, 2.5], [-1.15, -1.09, 1.5, 2.5], [-0.11, -0.05, 1.5, 2.5], [-0.63, -0.57, 1.5, 2.5]])
      b.add(boxGeo(V(a0, c0, -2.6), V(a1, c1, -2.54)), white);
    // the sink basin and the tap
    { // the sink basin: a floor and four thin walls (open, so the jar inside shows)
      const sk = lam("sinkM", () => ({ color: "#c9d0d8" })), y0 = COUNTER_Y - 0.16, y1 = COUNTER_Y + 0.008;
      b.add(boxGeo(V(-0.88, y0 - 0.01, -2.44), V(-0.32, y0, -2.12)), lam("sinkIn", () => ({ color: "#9aa4ae" })));
      b.add(boxGeo(V(-0.9, y0, -2.46), V(-0.3, y1, -2.44)), sk); b.add(boxGeo(V(-0.9, y0, -2.12), V(-0.3, y1, -2.1)), sk);
      b.add(boxGeo(V(-0.9, y0, -2.46), V(-0.88, y1, -2.1)), sk); b.add(boxGeo(V(-0.32, y0, -2.46), V(-0.3, y1, -2.1)), sk);
    }
    b.add(new THREE.CylinderGeometry(0.02, 0.025, 0.36, 12).translate(-0.6, COUNTER_Y + 0.18, -2.52), steel);
    b.add(new THREE.CylinderGeometry(0.018, 0.018, 0.2, 12).rotateX(Math.PI / 2).translate(-0.6, COUNTER_Y + 0.35, -2.43), steel);
    // the fridge (door on a hinge at its right edge)
    b.add(boxGeo(V(1.3, 0, -2.6), V(2.1, 1.9, -1.95)), lam("fridgeM", () => ({ color: "#f4f6f8" })));
    b.add(boxGeo(V(1.35, 0.05, -2.55), V(2.05, 1.85, -2.0)), lam("fridgeIn", () => ({ color: "#e4eef4" })));
    const door = new THREE.Mesh(new THREE.BoxGeometry(0.8, 1.88, 0.06), lam("fridgeDoor", () => ({ color: "#eef2f6" })));
    door.position.set(-0.4, 0.95, 0.03); door.castShadow = true; this.fridgeDoor.add(door);
    const handle = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.5, 0.04), steel); handle.position.set(-0.72, 1.1, 0.08); this.fridgeDoor.add(handle);
    this.fridgeDoor.position.set(2.1, 0, -1.95); R.add(this.fridgeDoor);
    for (const [y, c] of [[0.5, "#e2453c"], [1.0, "#7fd06a"], [1.4, "#f2c94a"]] as [number, string][]) b.add(boxGeo(V(1.45, y, -2.4), V(1.75, y + 0.18, -2.2)), lam("fr" + c, () => ({ color: c })));
    // the table with two chairs, a fruit bowl
    const [tx, , tz] = P.jarT;
    b.add(boxGeo(V(tx - 0.55, TABLE_Y - 0.04, tz - 0.4), V(tx + 0.55, TABLE_Y, tz + 0.4)), lam("tableTop", () => ({ color: "#f4f0e6" })));
    for (const [dx, dz] of [[-0.5, -0.35], [0.47, -0.35], [-0.5, 0.32], [0.47, 0.32]]) b.add(boxGeo(V(tx + dx, 0, tz + dz), V(tx + dx + 0.04, TABLE_Y - 0.04, tz + dz + 0.04)), wood);
    b.add(new THREE.CylinderGeometry(0.12, 0.08, 0.06, 20).translate(tx + 0.3, TABLE_Y + 0.03, tz - 0.2), lam("bowlM", () => ({ color: "#5aa0c8" })));
    for (const [dx, dz, c] of [[0.27, -0.2, "#e2453c"], [0.34, -0.17, "#f2c94a"], [0.3, -0.25, "#7fd06a"]] as [number, number, string][]) b.add(new THREE.SphereGeometry(0.04, 12, 8).translate(tx + dx, TABLE_Y + 0.08, tz + dz), lam("fruit" + c, () => ({ color: c })));
    // a clock and a calendar on the wall, a hanging lamp
    b.add(new THREE.CylinderGeometry(0.18, 0.18, 0.03, 24).rotateX(Math.PI / 2).translate(-2.0, 2.1, -2.58), white);
    b.add(new THREE.CylinderGeometry(0.02, 0.02, 0.5, 8).translate(-0.4, 2.55, -0.45), steel);
    b.add(new THREE.ConeGeometry(0.22, 0.2, 20, 1, true).translate(-0.4, 2.2, -0.45), lam("lampM", () => ({ color: "#e2453c", side: THREE.DoubleSide })));
    // the kitchen jar (moves between the table and the sink)
    const g1 = new THREE.Mesh(new THREE.CylinderGeometry(JAR.r, JAR.r, JAR.h, 28), glassM); g1.position.y = JAR.h / 2; g1.renderOrder = 2; this.jar.add(g1);
    const fill = new THREE.Mesh(new THREE.CylinderGeometry(JAR.r * 0.92, JAR.r * 0.92, JAR.h * 0.85, 24), lam("palmitoFill", () => ({ color: "#ecebc0" }))); fill.position.y = JAR.h * 0.45; this.jar.add(fill);
    const lab = new THREE.Mesh(new THREE.CylinderGeometry(JAR.r * 1.01, JAR.r * 1.01, 0.05, 28, 1, true), new THREE.MeshLambertMaterial({ map: jarLabel() })); lab.position.y = JAR.h * 0.45; lab.rotation.y = -Math.PI / 2; this.jar.add(lab);
    const l1 = new THREE.Mesh(new THREE.CylinderGeometry(JAR.r * 1.06, JAR.r * 1.06, JAR.lid, 28), gold); l1.position.y = JAR.lid / 2; l1.castShadow = true; this.jarLid.add(l1);
    const l2 = new THREE.Mesh(new THREE.CylinderGeometry(JAR.r * 0.5, JAR.r * 0.5, 0.004, 20), lam("lidBtn", () => ({ color: "#c4982e" }))); l2.position.y = JAR.lid + 0.002; this.jarLid.add(l2);
    this.jarLid.position.y = JAR.h; this.jar.add(this.jarLid); R.add(this.jar);

    // ================= the studio (DX2 big jar, DXL lid cross-section) =================
    const stM = new THREE.MeshBasicMaterial({ map: studioTex() });
    for (const X of [DX2, DXL]) {
      const back = new THREE.Mesh(new THREE.PlaneGeometry(18, 30), stM); back.position.set(X, 13, -4.5); back.layers.set(NOINK); R.add(back);
      b.add(boxGeo(V(X - 9, -0.01, -4.5), V(X + 9, 0.0, 14)), lam("studioFloor", () => ({ color: "#e6d6b8" })));
    }
    {
      const [bx, , bz] = P.big;
      const glass = new THREE.Mesh(new THREE.CylinderGeometry(BIGJ.r, BIGJ.r, BIGJ.h, 48, 1, true), new THREE.MeshLambertMaterial({ color: "#d8f0e8", transparent: true, opacity: 0.25, depthWrite: false, side: THREE.DoubleSide }));
      glass.position.set(bx, BIGJ.h / 2, bz); glass.renderOrder = 2; R.add(glass);
      b.add(new THREE.CylinderGeometry(BIGJ.r, BIGJ.r, 0.04, 48).translate(bx, 0.02, bz), lam("bigJarBase", () => ({ color: "#bfe0d8" })));
      for (const s of [-1, 1]) b.add(boxGeo(V(bx + s * BIGJ.r - 0.03, 0, bz - 0.03), V(bx + s * BIGJ.r + 0.03, BIGJ.h, bz + 0.03)), lam("bigJarEdge", () => ({ color: "#9fcfc4" })));
      this.bigLidM = new THREE.MeshLambertMaterial({ color: "#d4a83a" });
      const lidM = new THREE.Mesh(new THREE.CylinderGeometry(BIGJ.r + 0.05, BIGJ.r + 0.05, BIGJ.lid, 48), this.bigLidM); lidM.position.y = BIGJ.lid / 2; lidM.castShadow = true; this.bigLid.add(lidM);
      const rim = new THREE.Mesh(new THREE.TorusGeometry(BIGJ.r + 0.05, 0.02, 8, 48), lam("lidRim", () => ({ color: "#b88a24" }))); rim.rotation.x = Math.PI / 2; rim.position.y = BIGJ.lid; this.bigLid.add(rim);
      this.dent = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.006, 32), lam("lidDent", () => ({ color: "#9a7420" }))); this.dent.position.y = BIGJ.lid + 0.003; this.bigLid.add(this.dent);
      this.button = new THREE.Mesh(new THREE.SphereGeometry(0.2, 32, 12, 0, Math.PI * 2, 0, Math.PI / 2), lam("lidBtnBig", () => ({ color: "#e0b84a" }))); this.button.position.y = BIGJ.lid; this.bigLid.add(this.button);
      this.bigLid.position.set(bx, BIGJ.h, bz); R.add(this.bigLid);
    }
    {
      // the lid on the glass rim, cut in half: two glass walls, the lid's top plate and skirt
      const z = -1.5;
      for (const s of [-1, 1]) b.add(boxGeo(V(DXL + s * 0.55 - 0.06, 0, z - 0.3), V(DXL + s * 0.55 + 0.06, 1.0, z + 0.3)), lam("secGlass", () => ({ color: "#a8dcd2" })));
      this.secLidM = new THREE.MeshLambertMaterial({ color: "#d4a83a" });
      const plate = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.1, 0.6), this.secLidM); plate.position.set(0, 1.05, 0); plate.castShadow = true; this.secLid.add(plate);
      for (const s of [-1, 1]) { const sk = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.3, 0.6), this.secLidM); sk.position.set(s * 0.645, 0.85, 0); this.secLid.add(sk); }
      this.secLid.position.set(DXL, 0, z); R.add(this.secLid);
    }

    // ================= the gym (DX4) =================
    b.add(boxGeo(V(DX4 - 4, -0.01, -3), V(DX4 + 4, 0.0, 4)), lam("gymFloor", () => ({ map: rep(rubberTex(), 8, 7) })));
    const gw = lam("gymWall", () => ({ color: "#e8e4dc" }));
    bn.add(boxGeo(V(DX4 - 4.2, 0, -3.2), V(DX4 + 4.2, 3.2, -3)), gw);
    bn.add(boxGeo(V(DX4 - 4.2, 0, -3.2), V(DX4 - 4, 3.2, 4.2)), gw);
    bn.add(boxGeo(V(DX4 + 4, 0, -3.2), V(DX4 + 4.2, 3.2, 4.2)), gw);
    bn.add(boxGeo(V(DX4 - 4.2, 0, 4.0), V(DX4 + 4.2, 3.2, 4.2)), gw);
    bn.add(boxGeo(V(DX4 - 4.2, 3.2, -3.2), V(DX4 + 4.2, 3.4, 4.2)), lam("gymCeil", () => ({ color: "#f6f2ea" })));
    bn.add(boxGeo(V(DX4 - 4, 0, -3.0), V(DX4 + 4, 0.25, -2.98)), lam("gymBase", () => ({ color: "#e2453c" })));
    b.add(boxGeo(V(DX4 - 2.4, 0.4, -2.99), V(DX4 + 2.4, 2.4, -2.97)), lam("mirrorM", () => ({ color: "#bcd6e6" })));
    const poster = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 0.5), new THREE.MeshBasicMaterial({ map: textTex("gym", [{ s: "ACADEMIA FORÇA", c: "#ffffff" }], "#e2453c", 1024, 320, "#ffffff", "'DejaVu Sans', sans-serif") }));
    poster.position.set(DX4, 2.7, -2.96); R.add(poster);
    // dumbbell rack, a bench, kettlebells
    b.add(boxGeo(V(DX4 + 1.3, 0, -2.7), V(DX4 + 2.9, 0.5, -2.3)), lam("rackM", () => ({ color: "#2a2d34" })));
    for (let i = 0; i < 6; i++) { const x = DX4 + 1.45 + i * 0.26; for (const s of [-1, 1]) b.add(new THREE.CylinderGeometry(0.07, 0.07, 0.06, 14).rotateZ(Math.PI / 2).translate(x + s * 0.08, 0.6, -2.5), lam("dbM", () => ({ color: "#3a3d46" }))); b.add(new THREE.CylinderGeometry(0.02, 0.02, 0.16, 8).rotateZ(Math.PI / 2).translate(x, 0.6, -2.5), steel); }
    b.add(boxGeo(V(DX4 - 2.6, 0.38, -2.2), V(DX4 - 1.2, 0.48, -1.85)), lam("benchPad", () => ({ color: "#2f6fa5" })));
    for (const dx of [-2.5, -1.35]) b.add(boxGeo(V(DX4 + dx, 0, -2.1), V(DX4 + dx + 0.06, 0.38, -1.95)), steel);
    for (const [x, c] of [[-3.2, "#e2453c"], [-2.9, "#f2c94a"]] as [number, string][]) { b.add(new THREE.SphereGeometry(0.14, 16, 10).translate(DX4 + x, 0.14, -2.5), lam("kb" + c, () => ({ color: c }))); b.add(new THREE.TorusGeometry(0.08, 0.02, 6, 16).translate(DX4 + x, 0.3, -2.5), lam("kb" + c, () => ({ color: c }))); }
    b.build(R); bn.build(R, false);
    void woodD;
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
    const su = this.skyM.uniforms;
    K.sky.c.forEach((h, i) => untone(h, su["c" + i].value));
    const e = K.sky.e.map((deg) => THREE.MathUtils.degToRad(deg));
    su.e.value.set(e[1], e[2], e[3], e[4]);
    this.sky.position.copy(cam.position);
    untone(L.fog, this.fog.color); this.fog.near = L.fogNear; this.fog.far = L.fogFar * 1.6;
    scene.fog = this.fog; scene.background = null;
    for (const m of this.clouds) { m.position.x = cam.position.x + m.userData.x0; m.lookAt(cam.position.x, m.position.y, cam.position.z); }
    // ---- props: the kitchen jar, the fridge door, the big jar's lid and button, the lid cross-section ----
    this.jar.visible = id === 5 || id === 6 || id === 12;
    if (id === 12) this.jar.position.set(...P.jarS); else this.jar.position.set(...P.jarT);
    const [tw, rise] = id === 6 || id === 5 ? lidAt(t) : [0, 0];
    this.jarLid.rotation.set(0, tw, 0); this.jarLid.position.set(0, JAR.h + rise, 0);
    if (id === 6 && t > 21.47) this.jarLid.position.set(0.14, 0, 0.05);
    this.fridgeDoor.rotation.y = id === 4 ? -1.75 : 0;
    const gp = id === 10 ? gapAt(t) * (1 - freeAt(t)) : 0, fr = id === 10 ? freeAt(t) : 0;
    const squash = weightAt(id, t) >= 1 && !(id === 10 && weightGone(t) > 0.5) ? 0.02 : 0;
    this.bigLid.position.set(P.big[0] + 0.02 * Math.sin(t * 9) * fr, BIGJ.h + gp * 0.5 * BIGJ.r + 0.07 * fr - squash, P.big[2]);
    this.bigLid.rotation.set(0, fr * Math.sin(t * 3) * 0.3, gp);
    const pk = id === 11 ? plopAt(t) : id === 10 && fr > 0.5 ? 1 : id >= 12 ? 1 : 0;
    this.button.visible = pk > 0.01; this.button.scale.set(1, Math.max(0.01, pk * (1 + 0.25 * Math.sin(Math.min(1, (t - 44.2) / 0.3) * Math.PI) * (id === 11 ? 1 : 0))), 1);
    this.dent.visible = pk <= 0.01;
    const g2 = id === 12 ? growAt(t) : 0, h2 = id === 12 ? heatAt(t) : 0;
    this.secLid.visible = false;
    this.bigLid.scale.set(1 + 0.08 * g2, 1, 1 + 0.08 * g2);
    this.bigLidM.color.set("#d4a83a").lerp(new THREE.Color("#ff6a2a"), h2 * 0.7);
    // ---- cast ----
    const right = V(0, 0, 0).setFromMatrixColumn(cam.matrixWorld, 0);
    const stg = stage(id, t, { pos: cam.position, right, sun: sunDir, light: s.light });
    this.frustum.setFromProjectionMatrix(this.m4.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
    let ai = 0;
    const usedA: Actor[] = [];
    for (const p of stg.places) {
      const sc2 = p.scale ?? 1;
      if (!this.frustum.intersectsSphere(this.sph.set(this.v.set(p.x, p.y + 1.1 * sc2, p.z), 3.5 * sc2))) continue;
      const a = this.actor(ai++);
      const [w, h, kk] = p.size ?? [300, 500, 0.5];
      a.r = this.pool.req(p.key, w, h, kk, p.draw);
      a.mesh.visible = true;
      a.mesh.position.set(p.x, p.y, p.z);
      a.mesh.rotation.set(0, p.yaw ?? Math.atan2(cam.position.x - p.x, cam.position.z - p.z), p.roll ?? 0);
      a.mesh.scale.set(p.mirror ? -sc2 : sc2, sc2, sc2);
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
