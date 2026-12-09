// The whole place as one three.js scene: the courtyard of Escola Boa Vista (concrete tiles, the two-storey school
// front with its sign, trees, benches, the 2 L bottle on the ground), the classroom (DX: blackboard, desks, the door),
// the diagram studio (the big cut-away bottle at DX2, the candy and the microscope surface at DXL, the normal and
// diet bottles at DX4).
import * as THREE from "three";
import { Batch, boxGeo, V, lam, prop, Kit } from "../bridge/build";
import { ctex, rep, cloudHD } from "../bridge/paint";
import { LIGHTS, LOOK, LightPreset } from "../bridge/lights";
import { TONE, CHAR, untone } from "../bridge/shade";
import { NOINK } from "../bridge/ink";
import { Pool, Actor, Fx } from "../bridge/cast";
import { FPS, SHOTS, ShotDef, camAt, V3, DX, DX2, DXL, DX4, SCHOOL_Z, ROOF_Y, P, BIG, capAt, MOUTH_Y as MOUTH } from "./story";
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
const tilesTex = () => ctex("courtTiles", 512, 512, (g, r) => {
  for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) {
    const v = 0.92 + 0.08 * r(); g.fillStyle = `rgb(${Math.round(206 * v)},${Math.round(200 * v)},${Math.round(188 * v)})`; g.fillRect(x * 128, y * 128, 128, 128);
  }
  g.strokeStyle = "rgba(120,110,100,.5)"; g.lineWidth = 3;
  for (let i = 0; i <= 4; i++) { g.beginPath(); g.moveTo(i * 128, 0); g.lineTo(i * 128, 512); g.stroke(); g.beginPath(); g.moveTo(0, i * 128); g.lineTo(512, i * 128); g.stroke(); }
});
const woodFloor = () => ctex("woodFloorM", 256, 256, (g, r) => {
  for (let i = 0; i < 8; i++) { const v = 0.9 + 0.12 * r(); g.fillStyle = `rgb(${Math.round(186 * v)},${Math.round(132 * v)},${Math.round(84 * v)})`; g.fillRect(0, i * 32, 256, 32); }
  g.strokeStyle = "rgba(80,50,30,.5)"; g.lineWidth = 2; for (let i = 0; i <= 8; i++) { g.beginPath(); g.moveTo(0, i * 32); g.lineTo(256, i * 32); g.stroke(); }
});
const boardTex = () => ctex("blackboard", 1024, 512, (g) => {
  g.fillStyle = "#2f4a3a"; g.fillRect(0, 0, 1024, 512);
  g.strokeStyle = "#8a5a34"; g.lineWidth = 24; g.strokeRect(12, 12, 1000, 488);
  g.strokeStyle = "rgba(245,245,235,.9)"; g.fillStyle = "rgba(245,245,235,.9)"; g.lineWidth = 6; g.lineCap = "round";
  // left: the bottle with its gas already inside
  const bx = 220, by = 430;
  g.beginPath(); g.moveTo(bx - 70, by); g.lineTo(bx - 70, by - 200); g.quadraticCurveTo(bx - 70, by - 250, bx - 22, by - 280); g.lineTo(bx - 22, by - 330);
  g.lineTo(bx + 22, by - 330); g.lineTo(bx + 22, by - 280); g.quadraticCurveTo(bx + 70, by - 250, bx + 70, by - 200); g.lineTo(bx + 70, by); g.closePath(); g.stroke();
  for (let i = 0; i < 14; i++) { const x = bx - 50 + ((i * 37) % 100), y = by - 20 - ((i * 53) % 190); g.beginPath(); g.arc(x, y, 7, 0, 7); g.stroke(); }
  g.font = "bold 44px 'DejaVu Sans', sans-serif"; g.textAlign = "center"; g.fillText("CO₂", bx, by + 50 > 500 ? 470 : 70);
  // right: the promise
  g.font = "bold 70px 'DejaVu Sans', sans-serif"; g.fillText("A MAIOR", 700, 120); g.fillText("EXPLOSÃO!", 700, 200);
  for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2; g.beginPath(); g.moveTo(700 + 50 * Math.cos(a), 360 + 50 * Math.sin(a)); g.lineTo(700 + 110 * Math.cos(a), 360 + 110 * Math.sin(a)); g.stroke(); }
  g.beginPath(); g.arc(700, 360, 34, 0, 7); g.stroke();
});
const studioTex = () => ctex("studio", 1024, 1024, (g) => {
  const gr = g.createRadialGradient(512, 420, 60, 512, 512, 720); gr.addColorStop(0, "#fbf3e2"); gr.addColorStop(1, "#d9c9ad");
  g.fillStyle = gr; g.fillRect(0, 0, 1024, 1024);
});
/** the candy surface under the microscope: a pale porous plain full of craters (positions shared with the cast) */
export const CRATERS: [number, number, number][] = (() => {
  const out: [number, number, number][] = [];
  for (let i = 0; i < 46; i++) {
    const v = Math.sin(i * 91.7) * 43758.5453, u = v - Math.floor(v), w2 = Math.sin(i * 37.3 + 4) * 43758.5453, u2 = w2 - Math.floor(w2);
    const w3 = Math.sin(i * 11.1 + 9) * 43758.5453, u3 = w3 - Math.floor(w3);
    out.push([u * 2 - 1, u2 * 2 - 1, 0.04 + 0.07 * u3]); // x, y in -1..1 of the 3 m patch; radius in units of the patch half-width
  }
  return out;
})();
const surfaceTex = () => ctex("candySurface", 1024, 1024, (g, r) => {
  g.fillStyle = "#efe9dc"; g.fillRect(0, 0, 1024, 1024);
  for (let i = 0; i < 3000; i++) { g.fillStyle = r() < 0.5 ? "rgba(200,190,170,.35)" : "rgba(255,255,250,.5)"; g.beginPath(); g.arc(r() * 1024, r() * 1024, 2 + r() * 6, 0, 7); g.fill(); }
  for (const [x, y, rr] of CRATERS) {
    const cx = 512 + x * 512, cy = 512 - y * 512, R = rr * 512;
    const gr = g.createRadialGradient(cx + R * 0.2, cy + R * 0.25, R * 0.1, cx, cy, R);
    gr.addColorStop(0, "#8f8270"); gr.addColorStop(0.7, "#b8ab94"); gr.addColorStop(1, "#f6f2e8");
    g.fillStyle = gr; g.beginPath(); g.arc(cx, cy, R, 0, 7); g.fill();
    g.strokeStyle = "rgba(90,75,60,.6)"; g.lineWidth = 5; g.beginPath(); g.arc(cx, cy, R * 0.95, Math.PI * 1.05, Math.PI * 1.95); g.stroke();
  }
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

/** a soda bottle lathe profile (height h, body radius r) */
const bottleProfile = (r: number, h: number) => {
  const pts: THREE.Vector2[] = [];
  const neck = r * 0.3;
  pts.push(new THREE.Vector2(0.001, 0), new THREE.Vector2(r * 0.85, 0), new THREE.Vector2(r, h * 0.04));
  pts.push(new THREE.Vector2(r, h * 0.62));
  for (let i = 1; i <= 8; i++) { const u = i / 8; pts.push(new THREE.Vector2(r - (r - neck) * (1 - Math.cos(u * Math.PI / 2)) ** 0.8, h * 0.62 + h * 0.22 * Math.sin(u * Math.PI / 2))); }
  pts.push(new THREE.Vector2(neck, h * 0.95), new THREE.Vector2(neck * 1.15, h * 0.955), new THREE.Vector2(neck * 1.15, h * 0.97), new THREE.Vector2(neck, h * 0.975), new THREE.Vector2(neck, h));
  return pts;
};

export class World {
  root = new THREE.Group();
  private pool = new Pool();
  private actors: Actor[] = [];
  private fxs: Fx[] = [];
  private hemi: THREE.HemisphereLight; private sun: THREE.DirectionalLight;
  private sky: THREE.Mesh; private skyM: THREE.ShaderMaterial; private fog = new THREE.Fog("#bccbec", 25, 420);
  private sunCache = new Map<number, THREE.Vector3>();
  private clouds: THREE.Mesh[] = [];
  private cap: THREE.Mesh; private banSign: THREE.Group;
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
    const white = lam("whiteM", () => ({ color: "#f8f4ec" })), wood = lam("woodM", () => ({ color: "#a8754a" })), woodD = lam("woodDM", () => ({ color: "#6a3e24" }));
    const glassBlue = lam("winGlass", () => ({ color: "#8fc4e8" }));

    // ================= the courtyard (origin) =================
    b.add(boxGeo(V(-60, -0.01, -60), V(60, 0.0, 60)), lam("grassM", () => ({ color: "#86b956" })));
    b.add(boxGeo(V(-9, 0, SCHOOL_Z), V(9, 0.01, 6)), lam("courtTiles", () => ({ map: rep(tilesTex(), 6, 5) })));
    const wallS = lam("schoolWall", () => ({ color: "#f2d48a" })), trimS = lam("schoolTrim", () => ({ color: "#e8eef2" })), roofS = lam("schoolRoof", () => ({ color: "#c4623e" }));
    b.add(boxGeo(V(-9, 0, SCHOOL_Z - 7), V(9, ROOF_Y, SCHOOL_Z)), wallS);
    b.add(boxGeo(V(-9.1, 0, SCHOOL_Z - 0.02), V(9.1, 0.45, SCHOOL_Z + 0.05)), lam("schoolBase", () => ({ color: "#5aa0a8" })));
    b.add(boxGeo(V(-9.2, 3.45, SCHOOL_Z - 0.02), V(9.2, 3.6, SCHOOL_Z + 0.1)), trimS);
    b.add(boxGeo(V(-9.4, ROOF_Y, SCHOOL_Z - 7.3), V(9.4, ROOF_Y + 0.25, SCHOOL_Z + 0.5)), roofS);
    const roofP = new THREE.Shape([new THREE.Vector2(-9.4, 0), new THREE.Vector2(9.4, 0), new THREE.Vector2(0, 2.0)]);
    b.add(new THREE.ExtrudeGeometry(roofP, { depth: 7.8, bevelEnabled: false }).translate(0, ROOF_Y + 0.25, SCHOOL_Z - 7.3), roofS);
    for (const fl of [0, 1]) for (let i = -3; i <= 3; i++) {
      if (fl === 0 && i === 0) continue;
      const x = i * 2.4, y0 = fl ? 4.3 : 1.1;
      b.add(boxGeo(V(x - 0.6, y0, SCHOOL_Z), V(x + 0.6, y0 + 1.5, SCHOOL_Z + 0.02)), glassBlue);
      for (const [a0, a1, c0, c1] of [[-0.66, 0.66, -0.06, 0], [-0.66, 0.66, 1.5, 1.56], [-0.66, -0.6, 0, 1.5], [0.6, 0.66, 0, 1.5], [-0.03, 0.03, 0, 1.5]])
        b.add(boxGeo(V(x + a0, y0 + c0, SCHOOL_Z), V(x + a1, y0 + c1, SCHOOL_Z + 0.06)), trimS);
    }
    b.add(boxGeo(V(-1.0, 0, SCHOOL_Z), V(1.0, 2.5, SCHOOL_Z + 0.04)), lam("schoolDoor", () => ({ color: "#3f6fb5" })));
    b.add(boxGeo(V(-0.02, 0, SCHOOL_Z + 0.04), V(0.02, 2.5, SCHOOL_Z + 0.06)), trimS);
    b.add(boxGeo(V(-1.15, 2.5, SCHOOL_Z), V(1.15, 2.62, SCHOOL_Z + 0.1)), trimS);
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 0.7), new THREE.MeshBasicMaterial({ map: textTex("school", [{ s: "ESCOLA BOA VISTA", c: "#ffffff" }], "#2f6fa5", 1024, 200) }));
    sign.position.set(0, 2.98, SCHOOL_Z + 0.07); R.add(sign);
    const clock = new THREE.Mesh(new THREE.CircleGeometry(0.45, 32), new THREE.MeshBasicMaterial({ map: ctex("clock", 256, 256, (g) => {
      g.fillStyle = "#fbf8f0"; g.beginPath(); g.arc(128, 128, 124, 0, 7); g.fill(); g.strokeStyle = "#2a2230"; g.lineWidth = 12; g.stroke();
      g.lineWidth = 10; g.beginPath(); g.moveTo(128, 128); g.lineTo(128, 50); g.stroke(); g.beginPath(); g.moveTo(128, 128); g.lineTo(185, 128); g.stroke();
    }) }));
    clock.position.set(0, ROOF_Y + 1.0, SCHOOL_Z + 0.52); R.add(clock);
    // the ban sign (only in the last shot)
    this.banSign = new THREE.Group();
    const bs = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 1.0), new THREE.MeshBasicMaterial({ map: textTex("ban", [{ s: "PROIBIDO", c: "#ffffff", k: 1.2 }, { s: "REFRIGERANTE", c: "#ffffff" }], "#d8302c", 1024, 760, "#ffffff", "'DejaVu Sans', sans-serif") }));
    bs.position.set(P.sign[0], 1.55, P.sign[2] + 0.04); this.banSign.add(bs);
    for (const dx of [-0.5, 0.5]) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.55, 0.06), lam("signPost", () => ({ color: "#6a6f78" }))); m.position.set(P.sign[0] + dx, 0.78, P.sign[2]); this.banSign.add(m); }
    R.add(this.banSign);
    // trees, benches, a flagpole, the low side walls
    for (const [x, z, h] of [[-6.5, -6, 4.6], [6.8, -5.5, 4.2], [-7.5, 2, 4.4], [7.2, 3, 4.8]] as V3[]) prop(b, {}, "tree_default", x, 0, z, h);
    for (const [x, z] of [[-4.2, -6.6], [4.2, -6.6]] as [number, number][]) {
      b.add(boxGeo(V(x - 0.8, 0.42, z - 0.2), V(x + 0.8, 0.48, z + 0.2)), wood);
      b.add(boxGeo(V(x - 0.8, 0.48, z - 0.22), V(x + 0.8, 0.85, z - 0.16)), wood);
      for (const dx of [-0.7, 0.66]) b.add(boxGeo(V(x + dx, 0, z - 0.18), V(x + dx + 0.05, 0.42, z + 0.18)), woodD);
    }
    b.add(new THREE.CylinderGeometry(0.04, 0.05, 6, 8).translate(-3.0, 3, -7.2), lam("pole", () => ({ color: "#d9dde0" })));
    const flag = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 0.7), new THREE.MeshBasicMaterial({ map: ctex("flagSchool", 128, 80, (g) => { g.fillStyle = "#2f6fa5"; g.fillRect(0, 0, 128, 80); g.fillStyle = "#f2c94a"; g.beginPath(); g.arc(64, 40, 22, 0, 7); g.fill(); }), side: THREE.DoubleSide }));
    flag.position.set(-2.42, 5.55, -7.2); R.add(flag);
    for (const s of [-1, 1]) b.add(boxGeo(V(s * 9 - 0.15, 0, SCHOOL_Z), V(s * 9 + 0.15, 1.2, 6)), lam("lowWall", () => ({ color: "#e8d6b0" })));
    // the 2 L bottle on the ground
    const [px, , pz] = P.bottle;
    const prof = bottleProfile(0.055, MOUTH);
    b.add(new THREE.LatheGeometry(prof, 24).translate(px, 0, pz), lam("colaGlass", () => ({ color: "#4a2a1e" })));
    b.add(new THREE.CylinderGeometry(0.0565, 0.0565, 0.09, 24).translate(px, 0.15, pz), lam("colaLabel", () => ({ color: "#e2453c" })));
    this.cap = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.025, 14), lam("capW", () => ({ color: "#f4f4f0" })));
    this.cap.position.set(px, MOUTH + 0.01, pz); this.cap.castShadow = true; R.add(this.cap);

    // ================= the classroom (DX) =================
    b.add(boxGeo(V(DX - 4, 0, -3), V(DX + 4, 0.01, 4.2)), lam("woodFloorM", () => ({ map: rep(woodFloor(), 6, 6) })));
    const cw = lam("classWall", () => ({ color: "#e8f0e4" })), cwBase = lam("classBase", () => ({ color: "#5a8f78" }));
    bn.add(boxGeo(V(DX - 4.2, 0, -3.2), V(DX + 4.2, 3.2, -3)), cw);
    bn.add(boxGeo(V(DX - 4.2, 0, -3.2), V(DX - 4, 3.2, 4.4)), cw);
    bn.add(boxGeo(V(DX + 4, 0, -3.2), V(DX + 4.2, 3.2, 4.4)), cw);
    bn.add(boxGeo(V(DX - 4.2, 0, 4.2), V(DX + 4.2, 3.2, 4.4)), cw);
    bn.add(boxGeo(V(DX - 4.2, 3.2, -3.2), V(DX + 4.2, 3.4, 4.4)), lam("classCeil", () => ({ color: "#f6f2ea" })));
    bn.add(boxGeo(V(DX - 4, 0, -3.0), V(DX + 4, 0.9, -2.98)), cwBase);
    const board = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 1.3), new THREE.MeshBasicMaterial({ map: boardTex() }));
    board.position.set(DX - 0.9, 1.65, -2.97); R.add(board);
    // the door on the back wall: a dark corridor seen through it
    bn.add(boxGeo(V(DX + 1.45, 0, -2.995), V(DX + 2.55, 2.3, -2.985)), lam("corridor", () => ({ color: "#4a4a5a" })));
    for (const [a0, a1, c0, c1] of [[1.38, 1.45, 0, 2.38], [2.55, 2.62, 0, 2.38], [1.38, 2.62, 2.3, 2.38]]) b.add(boxGeo(V(DX + a0, c0, -3.0), V(DX + a1, c1, -2.92)), woodD);
    for (const z of [-1.0, 0.2, 1.4, 2.6]) for (const x of [-1.6, -0.55, 0.55, 1.6]) {
      b.add(boxGeo(V(DX + x - 0.35, 0.68, z - 0.25), V(DX + x + 0.35, 0.73, z + 0.2)), lam("deskTop", () => ({ color: "#d8b07a" })));
      b.add(boxGeo(V(DX + x - 0.35, 0.3, z - 0.24), V(DX + x + 0.35, 0.68, z - 0.2)), lam("deskFront", () => ({ color: "#5a8fc2" })));
      for (const dx of [-0.32, 0.29]) b.add(boxGeo(V(DX + x + dx, 0, z + 0.1), V(DX + x + dx + 0.03, 0.68, z + 0.13)), lam("deskLeg", () => ({ color: "#6a6f78" })));
    }
    b.add(boxGeo(V(DX - 2.6, 0, -2.6), V(DX - 1.4, 0.76, -2.0)), wood);
    b.add(new THREE.CylinderGeometry(0.05, 0.04, 0.1, 12).translate(DX - 2.2, 0.81, -2.3), lam("mugM", () => ({ color: "#e2453c" })));

    // ================= the studio (DX2 big bottle, DXL candy + microscope patch, DX4 two bottles) =================
    const st = new THREE.MeshBasicMaterial({ map: studioTex() });
    for (const X of [DX2, DXL, DX4]) {
      const back = new THREE.Mesh(new THREE.PlaneGeometry(18, 14), st); back.position.set(X, 6, -4.5); back.layers.set(NOINK); R.add(back);
      b.add(boxGeo(V(X - 9, -0.01, -4.5), V(X + 9, 0.0, 14)), lam("studioFloor", () => ({ color: "#e6d6b8" })));
    }
    {
      const [bx, , bz] = P.big;
      const prof = bottleProfile(BIG.r, BIG.mouth);
      const glass = new THREE.Mesh(new THREE.LatheGeometry(prof, 48), new THREE.MeshLambertMaterial({ color: "#d8f0e8", transparent: true, opacity: 0.22, depthWrite: false }));
      glass.position.set(bx, 0, bz); glass.renderOrder = 2; R.add(glass);
      const lp = prof.filter((p) => p.y <= BIG.liquid).map((p) => new THREE.Vector2(p.x * 0.96, p.y));
      lp.push(new THREE.Vector2(0.001, BIG.liquid));
      const liq = new THREE.Mesh(new THREE.LatheGeometry(lp, 48), new THREE.MeshLambertMaterial({ color: "#7a3a1e", transparent: true, opacity: 0.38, depthWrite: false }));
      liq.position.set(bx, 0, bz); liq.renderOrder = 1; R.add(liq);
    }
    // the candy on a little plate and the microscope patch
    b.add(new THREE.SphereGeometry(1, 32, 16).scale(0.42, 0.13, 0.42).translate(P.candy[0], 0.13, P.candy[2]), lam("candyW", () => ({ color: "#f6f2e8" })));
    b.add(new THREE.CylinderGeometry(0.75, 0.7, 0.03, 40).translate(P.candy[0], 0.015, P.candy[2]), lam("plateM", () => ({ color: "#bfd8e8" })));
    const patch = new THREE.Mesh(new THREE.PlaneGeometry(3, 3), new THREE.MeshBasicMaterial({ map: surfaceTex() }));
    patch.position.set(DXL + 10, 1.6, -1.5); R.add(patch);
    // two bottles: normal and diet
    const labelTex = (txt: string, bg: string, fg: string) => textTex("lbl" + txt, [{ s: txt, c: fg }], bg, 1024, 256, fg, "'DejaVu Sans', sans-serif");
    for (const [p, txt, bg, fg, liqC] of [[P.b1, "NORMAL", "#e2453c", "#ffffff", "#4a2a1e"], [P.b2, "DIET", "#d9dde0", "#2a2a30", "#4a2a1e"]] as [V3, string, string, string, string][]) {
      const prof = bottleProfile(0.22, 1.3);
      b.add(new THREE.LatheGeometry(prof, 40).translate(p[0], 0, p[2]), lam("bigCola" + txt, () => ({ color: liqC })));
      const lab = new THREE.Mesh(new THREE.CylinderGeometry(0.225, 0.225, 0.3, 40, 1, true), new THREE.MeshLambertMaterial({ map: labelTex(txt, bg, fg) }));
      (lab.material as THREE.MeshLambertMaterial).map!.wrapS = THREE.RepeatWrapping; (lab.material as THREE.MeshLambertMaterial).map!.repeat.set(2, 1);
      lab.position.set(p[0], 0.5, p[2]); lab.rotation.y = -Math.PI / 2; R.add(lab);
    }
    b.build(R); bn.build(R, false);
    void white;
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
    // ---- the cap flies off on "abriu"; the ban sign only at the end ----
    const k = id === 5 ? capAt(t) : id === 6 || id === 1 || id === 13 ? 1 : 0;
    const [px, , pz] = P.bottle;
    this.cap.visible = k < 1 || id === 5;
    this.cap.position.set(px + 0.5 * k, MOUTH + 0.01 + 0.9 * Math.sin(Math.PI * Math.min(1, k)) * (k < 1 ? 1 : 0) - (k >= 1 ? MOUTH - 0.01 : 0), pz + 0.3 * k);
    this.cap.rotation.set(k * 9, 0, k * 5);
    this.banSign.visible = id === 13;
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
