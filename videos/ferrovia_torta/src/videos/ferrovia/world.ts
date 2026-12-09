// The whole place as one three.js scene: sertão ground, the line (ballast, sleepers, rails with gaps / calços,
// bending into an S at the kink), Vila Sossego (station, platform, bunting, houses, praça with the statue),
// far hills, cacti and shrubs, the train, and the two diagram tracks far east. update(id, f, cam) poses it all.
import * as THREE from "three";
import { Batch, boxGeo, V, lam, house, prop, Kit, quad } from "../bridge/build";
import { ctex, rep, cloudHD } from "../bridge/paint";
import { LIGHTS, LOOK, LightPreset } from "../bridge/lights";
import { TONE, CHAR, twoTone, untone } from "../bridge/shade";
import { NOINK } from "../bridge/ink";
import { Pool, Actor, Fx } from "../bridge/cast";
import {
  FPS, SHOTS, ShotDef, camAt, BALLAST, SLEEPER, RAIL_TOP, GAUGE, SEG, GAP, ZK, DX, DX2, DSEG, kinkX, trainZ, heatAt, kinkAt, calcosAt,
  diagGap, diagBuckle, V3, P,
} from "./story";
import { stage } from "./cast";

export const loadKit = async (): Promise<Kit> => ({});

// ---------------- painted textures ----------------
const dirtTex = () => ctex("dirtF", 1024, 1024, (g, r) => {
  g.fillStyle = "#d6b27a"; g.fillRect(0, 0, 1024, 1024);
  for (let i = 0; i < 900; i++) {
    const x = r() * 1024, y = r() * 1024, s = 6 + r() * 40;
    g.fillStyle = ["rgba(196,152,96,.35)", "rgba(226,196,140,.35)", "rgba(180,136,84,.25)", "rgba(150,120,70,.18)"][i % 4];
    g.beginPath(); g.ellipse(x, y, s, s * 0.6, r() * 3, 0, 7); g.fill();
  }
  for (let i = 0; i < 260; i++) { g.fillStyle = "rgba(120,96,60,.5)"; g.fillRect(r() * 1024, r() * 1024, 3, 3); }
});
const gravelTex = () => ctex("gravelF", 512, 512, (g, r) => {
  g.fillStyle = "#8a7f74"; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 1400; i++) {
    const x = r() * 512, y = r() * 512, s = 4 + r() * 9;
    g.fillStyle = ["#a59a8e", "#776c62", "#b8ada0", "#958a7d", "#6a6058"][i % 5];
    g.beginPath(); g.moveTo(x - s, y); g.lineTo(x - s * 0.3, y - s * 0.8); g.lineTo(x + s, y - s * 0.3); g.lineTo(x + s * 0.6, y + s * 0.7); g.closePath(); g.fill();
    g.strokeStyle = "rgba(40,32,30,.55)"; g.lineWidth = 1.5; g.stroke();
  }
});
const woodTex = () => ctex("sleeperF", 256, 64, (g, r) => {
  g.fillStyle = "#7a5638"; g.fillRect(0, 0, 256, 64);
  for (let i = 0; i < 14; i++) { g.strokeStyle = `rgba(50,30,20,${0.25 + r() * 0.3})`; g.lineWidth = 2; g.beginPath(); g.moveTo(0, 4 + i * 4.3); g.lineTo(256, 4 + i * 4.3 + (r() - 0.5) * 6); g.stroke(); }
});
const signTex = (text: string, sub = "") => ctex("sign" + text, 1024, 256, (g) => {
  g.fillStyle = "#1f3b6e"; g.fillRect(0, 0, 1024, 256);
  g.strokeStyle = "#f4ead0"; g.lineWidth = 14; g.strokeRect(14, 14, 996, 228);
  g.fillStyle = "#f4ead0"; g.textAlign = "center"; g.font = "bold 92px Georgia, serif"; g.fillText(text, 512, sub ? 130 : 160);
  if (sub) { g.font = "bold 54px Georgia, serif"; g.fillText(sub, 512, 210); }
});
const carSideTex = (body: string, trim: string) => ctex("car" + body, 1024, 256, (g) => {
  g.fillStyle = body; g.fillRect(0, 0, 1024, 256);
  g.fillStyle = trim; g.fillRect(0, 20, 1024, 18); g.fillRect(0, 214, 1024, 16);
  for (let i = 0; i < 6; i++) { const x = 48 + i * 162; g.clearRect(x, 62, 110, 90); g.strokeStyle = trim; g.lineWidth = 8; g.strokeRect(x, 62, 110, 90); }
});
const flagTexF = (col: string) => ctex("bunt" + col, 64, 64, (g) => { g.fillStyle = col; g.beginPath(); g.moveTo(0, 0); g.lineTo(64, 0); g.lineTo(32, 64); g.closePath(); g.fill(); });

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
const discTex = () => ctex("sunDiscF", 128, 128, (g) => {
  const gr = g.createRadialGradient(64, 64, 58, 64, 64, 64); gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
});

/** a rail as one deformable mesh: I-profile (head, web, foot) swept along z from z0 to z1, sampled every ~0.5 m */
class Rail {
  mesh: THREE.Mesh; private base: Float32Array; private zs: Float32Array; private bend: boolean;
  constructor(parent: THREE.Object3D, mat: THREE.Material, x: number, z0: number, z1: number, bend: boolean) {
    const n = bend ? Math.max(2, Math.ceil((z1 - z0) / 0.5)) : 1;
    const parts = [
      new THREE.BoxGeometry(0.075, 0.055, z1 - z0, 1, 1, n).translate(0, RAIL_TOP - 0.0275, 0),
      new THREE.BoxGeometry(0.024, 0.09, z1 - z0, 1, 1, n).translate(0, RAIL_TOP - 0.1, 0),
      new THREE.BoxGeometry(0.13, 0.022, z1 - z0, 1, 1, n).translate(0, SLEEPER + 0.011, 0),
    ];
    const geo = new THREE.BufferGeometry();
    const merged = parts.map((p) => p.toNonIndexed());
    const pos = new Float32Array(merged.reduce((a, p) => a + p.attributes.position.array.length, 0));
    const nor = new Float32Array(pos.length);
    let o = 0;
    for (const p of merged) { pos.set(p.attributes.position.array as Float32Array, o); nor.set(p.attributes.normal.array as Float32Array, o); o += p.attributes.position.array.length; }
    geo.setAttribute("position", new THREE.BufferAttribute(pos, 3)); geo.setAttribute("normal", new THREE.BufferAttribute(nor, 3));
    geo.setAttribute("uv", new THREE.BufferAttribute(new Float32Array((pos.length / 3) * 2), 2));
    this.base = pos.slice(); this.zs = new Float32Array(pos.length / 3);
    for (let i = 0; i < this.zs.length; i++) this.zs[i] = pos[i * 3 + 2];
    this.mesh = new THREE.Mesh(geo, mat);
    this.mesh.position.set(x, 0, (z0 + z1) / 2);
    this.mesh.castShadow = true; this.mesh.receiveShadow = true; this.mesh.frustumCulled = false;
    this.bend = bend;
    parent.add(this.mesh);
  }
  /** off(zWorld) -> [dx, dy]; also stretches the rail by s about its centre */
  pose(off: ((z: number) => [number, number]) | null, s = 1) {
    if (!this.bend && !off) { this.mesh.scale.z = s; return; }
    const a = this.mesh.geometry.attributes.position.array as Float32Array, zc = this.mesh.position.z;
    for (let i = 0; i < this.zs.length; i++) {
      const zl = this.zs[i] * s, [dx, dy] = off ? off(zc + zl) : [0, 0];
      a[i * 3] = this.base[i * 3] + dx; a[i * 3 + 1] = this.base[i * 3 + 1] + dy; a[i * 3 + 2] = zl;
    }
    this.mesh.geometry.attributes.position.needsUpdate = true;
    this.mesh.geometry.computeVertexNormals();
  }
}

export class World {
  root = new THREE.Group();
  private pool = new Pool();
  private actors: Actor[] = [];
  private fxs: Fx[] = [];
  private hemi: THREE.HemisphereLight; private sun: THREE.DirectionalLight;
  private sky: THREE.Mesh; private skyM: THREE.ShaderMaterial; private fog = new THREE.Fog("#bccbec", 25, 420);
  private sunDisc: THREE.Sprite;
  private sunCache = new Map<number, THREE.Vector3>();
  private clouds: THREE.Mesh[] = []; private cloudMaps: Record<"day" | "golden", THREE.Texture[]>;
  private railMat: THREE.MeshLambertMaterial;
  private rails: Rail[] = []; private bendRails: { r: Rail; z0: number; z1: number }[] = [];
  private calcos: THREE.InstancedMesh; private sleepersK: THREE.InstancedMesh; private sleepersKz: number[] = [];
  private diagA: { r: Rail; zc: number }[] = []; private diagB: Rail[] = [];
  private train = new THREE.Group(); private lamp: THREE.MeshBasicMaterial;
  private festa = new THREE.Group();
  private frustum = new THREE.Frustum(); private m4 = new THREE.Matrix4(); private v = new THREE.Vector3(); private sph = new THREE.Sphere();

  constructor(_kit: Kit) {
    const R = this.root;
    // ---- sky + lights ----
    this.skyM = skyMat();
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(1100, 48, 24), this.skyM);
    this.sky.renderOrder = -1; this.sky.frustumCulled = false; this.sky.layers.set(NOINK); R.add(this.sky);
    this.sunDisc = new THREE.Sprite(new THREE.SpriteMaterial({ map: discTex(), color: new THREE.Color(6.0, 4.4, 2.4), fog: false, depthWrite: false }));
    this.sunDisc.frustumCulled = false; this.sunDisc.layers.set(NOINK); R.add(this.sunDisc);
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
    const dirt = lam("dirtF", () => ({ map: rep(dirtTex(), 60, 60) }));
    const gravel = lam("gravelF", () => ({ map: gravelTex() }));
    const sleeperM = lam("sleeperF", () => ({ color: "#6e4e36" })); void woodTex;
    const plat = lam("platF", () => ({ color: "#c9b38f" }));
    const platEdge = lam("platEdgeF", () => ({ color: "#e8dcc0" }));
    const hill = lam("hillF", () => ({ color: "#c79a62" }));
    const hill2 = lam("hill2F", () => ({ color: "#b8875a" }));
    const pole = lam("poleF", () => ({ color: "#6a4a32" }));
    const cactus = lam("cactusF", () => ({ color: "#5f9a4a" }));
    const stoneM = lam("pedF", () => ({ color: "#d9cfbd" }));
    const cobble = lam("cobF", () => ({ color: "#cdbb9c" }));
    this.railMat = twoTone(new THREE.MeshLambertMaterial({ color: "#7d7a80", emissive: new THREE.Color(0, 0, 0) }), 0.15);
    const calcoM = twoTone(new THREE.MeshLambertMaterial({ color: "#5a3a2c" }), 0.15);
    const plateM = twoTone(new THREE.MeshLambertMaterial({ color: "#55525a" }), 0.15);

    // ---- ground (one big plane, also under the diagram tracks) ----
    const gnd = new THREE.PlaneGeometry(2400, 2400); gnd.rotateX(-Math.PI / 2); gnd.translate(400, 0, 0);
    b.add(gnd, dirt);
    // ---- the line: ballast prism, sleepers, rails, joint plates ----
    const Z0 = -420, Z1 = 300;
    const ballast = (x0: number, z0: number, z1: number) => {
      b.add(quad(V(x0 - 0.8, BALLAST, z1), V(x0 + 0.8, BALLAST, z1), V(x0 + 0.8, BALLAST, z0), V(x0 - 0.8, BALLAST, z0), 1, (z1 - z0) / 1.6), gravel);
      b.add(quad(V(x0 - 1.5, 0.01, z1), V(x0 - 0.8, BALLAST, z1), V(x0 - 0.8, BALLAST, z0), V(x0 - 1.5, 0.01, z0), 1, (z1 - z0) / 1.6), gravel);
      b.add(quad(V(x0 + 0.8, BALLAST, z1), V(x0 + 1.5, 0.01, z1), V(x0 + 1.5, 0.01, z0), V(x0 + 0.8, BALLAST, z0), 1, (z1 - z0) / 1.6), gravel);
    };
    ballast(0, Z0, Z1);
    const KZ0 = ZK - 30, KZ1 = ZK + 30; // bendable part of the line
    const sGeo = new THREE.BoxGeometry(1.7, SLEEPER - BALLAST, 0.22); sGeo.translate(0, (SLEEPER + BALLAST) / 2, 0);
    const sTex = sGeo.attributes.uv;
    for (let i = 0; i < sTex.count; i++) sTex.setXY(i, sTex.getX(i), sTex.getY(i));
    const sl: number[] = [];
    for (let z = Z0; z < Z1; z += 0.6) if (z < KZ0 || z > KZ1) sl.push(z); else this.sleepersKz.push(z);
    const sIm = new THREE.InstancedMesh(sGeo, sleeperM, sl.length);
    sl.forEach((z, i) => sIm.setMatrixAt(i, new THREE.Matrix4().makeTranslation(0, 0, z)));
    sIm.castShadow = true; sIm.receiveShadow = true; R.add(sIm);
    this.sleepersK = new THREE.InstancedMesh(sGeo, sleeperM, this.sleepersKz.length);
    this.sleepersK.castShadow = true; this.sleepersK.receiveShadow = true; this.sleepersK.frustumCulled = false; R.add(this.sleepersK);
    const cz: number[] = [];
    for (let k = Math.ceil(Z0 / SEG); k * SEG < Z1; k++) {
      const z0 = k * SEG + GAP / 2, z1 = (k + 1) * SEG - GAP / 2, bend = z1 > KZ0 && z0 < KZ1;
      for (const x of [-GAUGE, GAUGE]) {
        const r = new Rail(R, this.railMat, x, z0, z1, bend);
        this.rails.push(r);
        if (bend) this.bendRails.push({ r, z0, z1 });
        // fishplates on the outside of each joint
        b.add(boxGeo(V(x + Math.sign(x) * 0.02, SLEEPER + 0.03, k * SEG - 0.3), V(x + Math.sign(x) * 0.045, RAIL_TOP - 0.06, k * SEG + 0.3)), plateM);
      }
      cz.push(k * SEG);
    }
    this.calcos = new THREE.InstancedMesh(new THREE.BoxGeometry(0.075, 0.05, GAP + 0.004).translate(0, RAIL_TOP - 0.024, 0), calcoM, cz.length * 2);
    cz.forEach((z, i) => [-GAUGE, GAUGE].forEach((x, j) => this.calcos.setMatrixAt(i * 2 + j, new THREE.Matrix4().makeTranslation(x, 0, z))));
    this.calcos.castShadow = true; this.calcos.frustumCulled = false; R.add(this.calcos);

    // ---- diagram tracks (short rails, top-down shots) ----
    for (const [X, gaps] of [[DX, true], [DX2, false]] as const) {
      ballast(X, -12, 12);
      for (let z = -12; z < 12; z += 0.6) b.add(boxGeo(V(X - 0.85, BALLAST, z - 0.11), V(X + 0.85, SLEEPER, z + 0.11)), sleeperM);
      for (let k = -6; k < 6; k++) for (const x of [-GAUGE, GAUGE]) {
        const z0 = k * DSEG + (gaps ? 0.08 : 0), z1 = (k + 1) * DSEG - (gaps ? 0.08 : 0);
        const r = new Rail(R, this.railMat, X + x, z0, z1, !gaps);
        if (gaps) this.diagA.push({ r, zc: (z0 + z1) / 2 }); else this.diagB.push(r);
      }
    }

    // ---- station + platform (+x side, z -14..14) ----
    b.add(boxGeo(V(1.55, 0, -16), V(6.5, 0.9, 16), 2), plat);
    b.add(boxGeo(V(1.5, 0.82, -16), V(1.75, 0.92, 16), 2), platEdge);
    house(b, 9.4, 0, -Math.PI / 2, 12, 6, 4.6, 1, 0);
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 1.05), new THREE.MeshBasicMaterial({ map: signTex("VILA SOSSEGO") }));
    sign.position.set(6.25, 3.9, 0); sign.rotation.y = -Math.PI / 2; R.add(sign);
    for (const z of [-14, -7, 7, 14]) b.add(boxGeo(V(5.0, 0.9, z - 0.1), V(5.2, 3.6, z + 0.1)), pole); // canopy posts
    b.add(boxGeo(V(4.6, 3.6, -15), V(6.6, 3.75, 15), 2), lam("canopyF", () => ({ color: "#a8462e" })));
    // ---- the town ----
    let si = 0;
    for (const [x0, x1, z0, z1, yaw] of [[16, 70, -60, 70, -Math.PI / 2], [-70, -36, -40, 70, Math.PI / 2]] as const)
      for (let x = x0; x < x1; x += 11) for (let z = z0; z < z1; z += 10.5) {
        if (Math.hypot(x - P.statue[0], z - P.statue[2]) < 16) continue;
        house(b, x + ((si * 7) % 3), z, yaw, [7, 8, 9][si % 3], 7, [5.2, 6.2, 7.4][(si * 5) % 3], si % 8, 0); si++;
      }
    // ---- praça: cobbled circle, pedestal, trees, benches ----
    const pc = new THREE.CircleGeometry(12, 40); pc.rotateX(-Math.PI / 2); b.add(pc, cobble, new THREE.Matrix4().makeTranslation(P.statue[0], 0.012, P.statue[2]));
    b.add(boxGeo(V(P.statue[0] - 0.9, 0, P.statue[2] - 0.9), V(P.statue[0] + 0.9, 1.7, P.statue[2] + 0.9)), stoneM);
    b.add(boxGeo(V(P.statue[0] - 1.1, 0, P.statue[2] - 1.1), V(P.statue[0] + 1.1, 0.35, P.statue[2] + 1.1)), stoneM);
    for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2 + 0.4; prop(b, {}, "tree_default", P.statue[0] + 9 * Math.cos(a), 0, P.statue[2] + 9 * Math.sin(a), 5.5 + (i % 2)); }
    // ---- far hills (sertão serra) ----
    for (let i = 0; i < 26; i++) {
      const a = (i / 26) * Math.PI * 2, d = 380 + (i % 4) * 50, h = 30 + ((i * 37) % 5) * 12, r = 70 + ((i * 13) % 4) * 25;
      const cg = new THREE.ConeGeometry(r, h, 7); cg.translate(0, h / 2 - 2, 0);
      b.add(cg, i % 2 ? hill : hill2, new THREE.Matrix4().makeTranslation(Math.cos(a) * d, 0, Math.sin(a) * d));
    }
    // ---- cacti, shrubs and telegraph poles along the line ----
    const rr = (k: number) => { const x = Math.sin(k * 91.7) * 43758.5; return x - Math.floor(x); };
    for (let i = 0; i < 420; i++) {
      const z = -420 + rr(i) * 700, side = rr(i + 9) < 0.5 ? -1 : 1, x = side * (4 + rr(i + 3) * 70);
      if (z > -70 && z < 80 && x > -75 && x < 75) continue; // town
      if (Math.abs(x) < 6 && Math.abs(z - ZK) < 40) continue;
      if (i % 3 === 0) {
        const h = 1.6 + rr(i + 5) * 2.2;
        b.add(new THREE.CylinderGeometry(0.22, 0.26, h, 8).translate(0, h / 2, 0), cactus, new THREE.Matrix4().makeTranslation(x, 0, z));
        for (const s of [-1, 1]) if (rr(i + s) > 0.35) {
          const ah = h * 0.35, ay = h * (0.35 + 0.2 * rr(i + s * 2));
          b.add(new THREE.CylinderGeometry(0.15, 0.15, 0.55, 6).rotateZ(Math.PI / 2).translate(s * 0.4, ay, 0), cactus, new THREE.Matrix4().makeTranslation(x, 0, z));
          b.add(new THREE.CylinderGeometry(0.15, 0.17, ah, 6).translate(s * 0.65, ay + ah / 2, 0), cactus, new THREE.Matrix4().makeTranslation(x, 0, z));
        }
      } else prop(b, {}, "plant_bush", x, 0, z, 0.8 + rr(i + 7) * 1.0);
    }
    for (let z = -400; z < 280; z += 40) if (z < -60 || z > 70) {
      b.add(boxGeo(V(-3.6, 0, z - 0.1), V(-3.4, 6, z + 0.1)), pole);
      b.add(boxGeo(V(-4.2, 5.5, z - 0.06), V(-2.8, 5.65, z + 0.06)), pole);
    }
    b.build(R);

    // ---- festa: bunting strings over the platform + flags ----
    const cols = ["#e2453c", "#e8c45a", "#3f6fb5", "#2f9a4f", "#f1eee4"];
    for (let k = 0; k < 3; k++) {
      const z0 = -14 + k * 9.3, z1 = z0 + 9.3, y = 3.5;
      for (let j = 0; j < 14; j++) {
        const u = (j + 0.5) / 14, z = z0 + (z1 - z0) * u, sag = 0.6 * 4 * u * (1 - u);
        const m = new THREE.Mesh(new THREE.PlaneGeometry(0.32, 0.36), new THREE.MeshBasicMaterial({ map: flagTexF(cols[j % 5]), transparent: true, alphaTest: 0.5, side: THREE.DoubleSide }));
        m.position.set(1.9, y - sag - 0.18, z); m.rotation.y = Math.PI / 2; m.layers.set(NOINK); this.festa.add(m);
      }
    }
    R.add(this.festa);

    // ---- the train (front at local z = 0, cars behind toward +z) ----
    const T = this.train;
    const loco = twoTone(new THREE.MeshLambertMaterial({ color: "#2f3a33" }), 0.15), red = twoTone(new THREE.MeshLambertMaterial({ color: "#b8352f" }), 0.15);
    const brass = twoTone(new THREE.MeshLambertMaterial({ color: "#d8b04a" }), 0.15);
    const tb = new Batch();
    const boiler = new THREE.CylinderGeometry(0.72, 0.72, 4.6, 20).rotateX(Math.PI / 2).translate(0, 1.85, 2.7); tb.add(boiler, loco);
    tb.add(new THREE.CylinderGeometry(0.74, 0.74, 0.12, 20).rotateX(Math.PI / 2).translate(0, 1.85, 0.42), brass);
    tb.add(new THREE.CylinderGeometry(0.22, 0.32, 1.0, 12).translate(0, 2.95, 1.2), loco);
    tb.add(new THREE.CylinderGeometry(0.45, 0.22, 0.42, 12).translate(0, 3.6, 1.2), loco);
    tb.add(new THREE.SphereGeometry(0.28, 12, 8).translate(0, 2.65, 2.9), brass);
    tb.add(boxGeo(V(-0.95, 1.1, 4.9), V(0.95, 3.3, 7.4)), red);
    tb.add(boxGeo(V(-1.05, 3.3, 4.75), V(1.05, 3.45, 7.6)), loco);
    tb.add(boxGeo(V(-0.9, 0.8, 0.5), V(0.9, 1.15, 7.6)), loco);
    tb.add(new THREE.ConeGeometry(0.85, 0.7, 4).rotateX(-Math.PI / 2).rotateZ(Math.PI / 4).translate(0, 0.75, 0.15), red);
    for (const z of [1.4, 3.0, 4.6, 6.4]) for (const x of [-0.56, 0.56]) tb.add(new THREE.CylinderGeometry(z < 2 ? 0.38 : 0.5, z < 2 ? 0.38 : 0.5, 0.1, 18).rotateZ(Math.PI / 2).translate(x, z < 2 ? 0.92 : 1.03, z), red);
    for (const k of [0, 1]) {
      const z0 = 8.4 + k * 11, side = lam("carSide" + k, () => ({ map: carSideTex(k ? "#2f6a43" : "#e8c45a", k ? "#e8c45a" : "#8c3b4a") }));
      const endM = lam("carEnd" + k, () => ({ color: k ? "#2f6a43" : "#e8c45a" }));
      tb.add(quad(V(1.25, 1.0, z0), V(-1.25, 1.0, z0), V(-1.25, 3.1, z0), V(1.25, 3.1, z0)), endM);
      tb.add(quad(V(-1.25, 1.0, z0 + 10), V(1.25, 1.0, z0 + 10), V(1.25, 3.1, z0 + 10), V(-1.25, 3.1, z0 + 10)), endM);
      tb.add(boxGeo(V(-0.95, 1.0, z0 + 0.1), V(0.95, 3.05, z0 + 9.9)), lam("carIn", () => ({ color: "#2b2a3a" })));
      void side;
      tb.add(boxGeo(V(-1.3, 0.8, z0), V(1.3, 1.0, z0 + 10)), lam("carFloor", () => ({ color: "#3a2e2a" })));
      // side walls with real window holes (so people inside show through)
      const trimM = lam("carTrim" + k, () => ({ color: k ? "#e8c45a" : "#8c3b4a" }));
      const wz: [number, number][] = [];
      for (let i = 0; i < 6; i++) wz.push([z0 + 0.47 + i * 1.58, z0 + 0.47 + i * 1.58 + 1.07]);
      for (const sx of [-1, 1]) {
        const x = sx * 1.26, wall = (za: number, zb: number, ya: number, yb: number) => {
          const A = V(x, ya, sx < 0 ? za : zb), B = V(x, ya, sx < 0 ? zb : za), C = V(x, yb, sx < 0 ? zb : za), D = V(x, yb, sx < 0 ? za : zb);
          tb.add(quad(A, B, C, D), endM);
        };
        wall(z0, z0 + 10, 1.0, 1.85); wall(z0, z0 + 10, 2.59, 3.1);
        let zc = z0;
        for (const [a2, b2] of wz) { wall(zc, a2, 1.85, 2.59); zc = b2; }
        wall(zc, z0 + 10, 1.85, 2.59);
        tb.add(boxGeo(V(x - 0.02, 2.82, z0), V(x + 0.02, 2.92, z0 + 10)), trimM);
        tb.add(boxGeo(V(x - 0.02, 1.25, z0), V(x + 0.02, 1.35, z0 + 10)), trimM);
        for (const [a2, b2] of wz) {
          tb.add(boxGeo(V(x - 0.03, 1.8, a2 - 0.05), V(x + 0.03, 1.86, b2 + 0.05)), trimM);
          tb.add(boxGeo(V(x - 0.03, 2.58, a2 - 0.05), V(x + 0.03, 2.64, b2 + 0.05)), trimM);
        }
      }
      tb.add(boxGeo(V(-1.4, 3.1, z0 - 0.15), V(1.4, 3.35, z0 + 10.15)), lam("carRoof", () => ({ color: "#6a5048" })));
      for (const z of [z0 + 1.5, z0 + 8.5]) for (const x of [-0.56, 0.56]) tb.add(new THREE.CylinderGeometry(0.4, 0.4, 0.1, 16).rotateZ(Math.PI / 2).translate(x, 0.92, z), loco);
    }
    tb.build(T);
    this.lamp = new THREE.MeshBasicMaterial({ color: new THREE.Color(4, 3.4, 2) });
    const lampM = new THREE.Mesh(new THREE.CircleGeometry(0.2, 16), this.lamp); lampM.position.set(0, 2.45, 0.3); lampM.rotation.y = Math.PI; lampM.layers.set(NOINK); T.add(lampM);
    T.add(new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.3, 14).rotateX(Math.PI / 2).translate(0, 2.45, 0.5), loco));
    T.visible = false; R.add(T);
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
    cam.fov = c.fov; cam.near = 0.05; cam.far = 1500; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    cam.layers.enable(NOINK);
    const focus = V(...c.look), dist = cam.position.distanceTo(focus);
    // ---- light rig ----
    const sunDir = this.shotSun(id, s, L);
    this.hemi.color.set(L.sky); this.hemi.groundColor.set(L.ground); this.hemi.intensity = L.hemiI;
    this.sun.color.set(L.sunCol); this.sun.intensity = L.sunI;
    let Rr = THREE.MathUtils.clamp(dist * 1.15 + 7, 10, 95);
    if (s.light === "golden") Rr = Math.max(Rr, 30);
    this.sun.position.copy(focus).addScaledVector(sunDir, 220); this.sun.target.position.copy(focus);
    const sc = this.sun.shadow.camera;
    sc.left = -Rr; sc.right = Rr; sc.top = Rr; sc.bottom = -Rr; sc.near = 20; sc.far = 480; sc.updateProjectionMatrix();
    this.sun.shadow.bias = L.bias; this.sun.shadow.normalBias = L.normalBias * (Rr / 12);
    TONE.uLitCol.value.set(...L.lit); TONE.uShadeCol.value.set(...L.shade); TONE.uShadeLift.value.set(...L.lift);
    TONE.uLambert.value = L.lambert; TONE.uSideK.value = L.sideK; TONE.uTerm.value = L.term; TONE.uBounce.value.set(...K.bounce); TONE.uSat.value = K.sat;
    CHAR.uCharTint.value.set(...L.charTint); CHAR.uCharShade.value = L.charShade; CHAR.uGrad.value = L.charGrad;
    CHAR.uBodyGrad.value = L.bodyGrad; CHAR.uSideTint.value.set(...L.sideTint);
    // ---- sky, fog, sun disc, clouds (January: hotter, paler sky) ----
    const su = this.skyM.uniforms, hot = id >= 10 && id <= 12 && s.light === "day";
    K.sky.c.forEach((h, i) => untone(hot ? new THREE.Color(h).lerp(new THREE.Color("#f3e3c0"), 0.35 - i * 0.05) : h, su["c" + i].value));
    const e = K.sky.e.map((deg) => THREE.MathUtils.degToRad(deg));
    su.e.value.set(e[1], e[2], e[3], e[4]);
    this.sky.position.copy(cam.position);
    untone(hot ? "#f0dcb4" : L.fog, this.fog.color); this.fog.near = L.fogNear; this.fog.far = L.fogFar * 1.6;
    scene.fog = this.fog; scene.background = null;
    this.sunDisc.visible = s.light === "golden" || id === 10;
    this.sunDisc.position.copy(cam.position).addScaledVector(sunDir, 900);
    this.sunDisc.scale.setScalar(2 * 900 * Math.tan(THREE.MathUtils.degToRad(id === 10 ? 3.2 : 1.7)));
    for (let i = 0; i < this.clouds.length; i++) {
      const m = this.clouds[i];
      m.lookAt(cam.position.x, m.position.y, cam.position.z);
      (m.material as THREE.MeshBasicMaterial).map = this.cloudMaps[s.light][i % 4];
      m.visible = !hot;
    }
    // ---- rails: heat glow, kink, calços, diagrams ----
    const heat = heatAt(id, t);
    this.railMat.color.set("#7d7a80").lerp(new THREE.Color("#c86a3a"), heat * 0.7);
    this.railMat.emissive.setRGB(1.6 * heat * heat, 0.55 * heat * heat, 0.08 * heat * heat);
    const kk = kinkAt(id);
    for (const br of this.bendRails) br.r.pose(kk ? (z) => [kinkX(z, kk), 0.02 * Math.abs(kinkX(z, kk))] : null);
    const m = new THREE.Matrix4();
    this.sleepersKz.forEach((z, i) => { m.makeRotationY(kk ? -0.12 * (kinkX(z + 0.3, kk) - kinkX(z - 0.3, kk)) / 0.6 : 0); m.setPosition(kk ? 0.55 * kinkX(z, kk) : 0, 0, z); this.sleepersK.setMatrixAt(i, m); });
    this.sleepersK.instanceMatrix.needsUpdate = true;
    this.calcos.visible = calcosAt(id, t);
    if (id === 12) { // squeezed rail ends rise at the joint z = -144
      for (const br of this.bendRails) br.r.pose((z) => [0, 0.05 * Math.exp(-(((z + 144) / 1.2) ** 2)) * (0.6 + 0.4 * Math.sin(t * 9))]);
    }
    const g = diagGap(t);
    for (const d of this.diagA) d.r.pose(null, (DSEG - g) / (DSEG - 0.16));
    const bk = id === 15 ? diagBuckle(t) : 0;
    for (const r of this.diagB) r.pose((z) => [bk * (0.9 * Math.exp(-((z / 1.3) ** 2)) - 0.35 * Math.exp(-(((z - 2.6) / 1.1) ** 2)) - 0.35 * Math.exp(-(((z + 2.6) / 1.1) ** 2))), 0]);
    // ---- train + festa ----
    const tz = trainZ(id, t);
    this.train.visible = tz !== null;
    if (tz !== null) this.train.position.set(0, 0, tz);
    this.festa.visible = id <= 9 || id === 13;
    // ---- cast ----
    const right = V(0, 0, 0).setFromMatrixColumn(cam.matrixWorld, 0);
    const st = stage(id, t, { pos: cam.position, right, sun: sunDir, light: s.light });
    this.frustum.setFromProjectionMatrix(this.m4.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
    let ai = 0;
    const used: Actor[] = [];
    for (const p of st.places) {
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
      used.push(a);
    }
    for (let i = ai; i < this.actors.length; i++) this.actors[i].mesh.visible = false;
    let fi = 0;
    const fused: Fx[] = [];
    for (const p of st.fx) {
      if (!this.frustum.intersectsSphere(this.sph.set(this.v.set(p.x, p.y, p.z), Math.max(p.w, p.h)))) continue;
      const e = this.fx(fi++);
      e.r = this.pool.req(p.key, p.cw, p.ch, 1, p.draw);
      e.use(!!p.soft);
      e.mesh.visible = true;
      e.mesh.position.set(p.x, p.y, p.z);
      if (p.flat) e.mesh.rotation.set(-Math.PI / 2, 0, p.rot ?? 0);
      else { e.mesh.quaternion.copy(cam.quaternion); e.mesh.rotateZ(p.rot ?? 0); }
      e.mesh.scale.set(p.w, p.h, 1);
      fused.push(e);
    }
    for (let i = fi; i < this.fxs.length; i++) this.fxs[i].mesh.visible = false;
    this.pool.flush();
    for (const a of used) a.bind();
    for (const e of fused) e.bind();
    return focus;
  }
}
export type { V3 };
