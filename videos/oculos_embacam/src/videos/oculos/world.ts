// The whole place as one three.js scene: the church of Serra Fria inside (stone floor, red carpet, pews, the altar
// with candles and flowers, stained-glass windows, the front doors that open onto the snow), the frozen street with
// the church front far east (DX), the diagram studio (edge-on lens at DX2, face-on lens at DXL) and the kitchen (DX3).
import * as THREE from "three";
import { Batch, boxGeo, V, lam, house, prop, Kit } from "../bridge/build";
import { ctex, rep, cloudHD } from "../bridge/paint";
import { LIGHTS, LOOK, LightPreset } from "../bridge/lights";
import { TONE, CHAR, untone } from "../bridge/shade";
import { NOINK } from "../bridge/ink";
import { Pool, Actor, Fx } from "../bridge/cast";
import { FPS, SHOTS, ShotDef, camAt, V3, DX, DX2, DXL, DX3, DOOR_Z, ALTAR_Y, ALTAR_Z, P, doorAt } from "./story";
import { stage } from "./cast";

export const loadKit = async (): Promise<Kit> => ({});

// ---------------- painted textures ----------------
const tileTex = () => ctex("stoneTiles", 512, 512, (g, r) => {
  for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) {
    const v = 0.9 + 0.1 * r();
    g.fillStyle = `rgb(${Math.round(214 * v)},${Math.round(200 * v)},${Math.round(178 * v)})`; g.fillRect(x * 128, y * 128, 128, 128);
  }
  g.strokeStyle = "rgba(90,70,60,.55)"; g.lineWidth = 4;
  for (let i = 0; i <= 4; i++) { g.beginPath(); g.moveTo(i * 128, 0); g.lineTo(i * 128, 512); g.stroke(); g.beginPath(); g.moveTo(0, i * 128); g.lineTo(512, i * 128); g.stroke(); }
});
const carpetTex = () => ctex("carpet", 128, 512, (g) => {
  g.fillStyle = "#b8303a"; g.fillRect(0, 0, 128, 512);
  g.fillStyle = "#e8c45a"; g.fillRect(8, 0, 8, 512); g.fillRect(112, 0, 8, 512);
});
const glassTex = (k: number) => ctex("stained" + k, 256, 512, (g) => {
  const cols = [["#3f6fb5", "#e2453c", "#f2c94a", "#2f9a4f"], ["#7b5ac9", "#f2c94a", "#3fa9d8", "#e2453c"]][((k % 2) + 2) % 2];
  g.fillStyle = "#2a2230"; g.fillRect(0, 0, 256, 512);
  g.save(); g.beginPath(); g.moveTo(20, 500); g.lineTo(20, 140); g.arc(128, 140, 108, Math.PI, 0); g.lineTo(236, 500); g.closePath(); g.clip();
  for (let y = 0; y < 8; y++) for (let x = 0; x < 4; x++) { g.fillStyle = cols[(x + y * 3) % 4]; g.fillRect(x * 64 + 3, y * 64 + 3, 58, 58); }
  g.fillStyle = "rgba(255,255,255,.18)"; g.beginPath(); g.arc(128, 150, 60, 0, 7); g.fill();
  g.restore();
});
const roseTex = () => ctex("rose", 512, 512, (g) => {
  g.fillStyle = "#2a2230"; g.beginPath(); g.arc(256, 256, 250, 0, 7); g.fill();
  const cols = ["#3f6fb5", "#e2453c", "#f2c94a", "#2f9a4f", "#7b5ac9", "#3fa9d8"];
  for (let i = 0; i < 12; i++) {
    g.fillStyle = cols[i % 6]; g.beginPath(); g.moveTo(256, 256); g.arc(256, 256, 225, (i * Math.PI) / 6 + 0.04, ((i + 1) * Math.PI) / 6 - 0.04); g.closePath(); g.fill();
  }
  g.fillStyle = "#f2c94a"; g.beginPath(); g.arc(256, 256, 60, 0, 7); g.fill();
  g.strokeStyle = "#2a2230"; g.lineWidth = 14; g.beginPath(); g.arc(256, 256, 60, 0, 7); g.stroke();
});
const studioTex = () => ctex("studio", 1024, 1024, (g) => {
  const gr = g.createRadialGradient(512, 420, 60, 512, 512, 720); gr.addColorStop(0, "#fbf3e2"); gr.addColorStop(1, "#d9c9ad");
  g.fillStyle = gr; g.fillRect(0, 0, 1024, 1024);
});
const snowTex = () => ctex("snowG", 512, 512, (g, r) => {
  g.fillStyle = "#eef3fa"; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 900; i++) { g.fillStyle = r() < 0.5 ? "rgba(170,190,225,.35)" : "rgba(255,255,255,.7)"; g.fillRect(r() * 512, r() * 512, 3, 3); }
});
const cobbleTex = () => ctex("cobbleSnow", 512, 512, (g, r) => {
  g.fillStyle = "#8d8a92"; g.fillRect(0, 0, 512, 512);
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
    const v = 0.85 + 0.25 * r(); g.fillStyle = `rgb(${Math.round(150 * v)},${Math.round(146 * v)},${Math.round(156 * v)})`;
    g.beginPath(); g.ellipse(x * 32 + 16 + (y % 2) * 16, y * 32 + 16, 13, 12, 0, 0, 7); g.fill();
  }
  for (let i = 0; i < 60; i++) { g.fillStyle = "rgba(245,248,255,.85)"; g.beginPath(); g.ellipse(r() * 512, r() * 512, 10 + r() * 30, 6 + r() * 14, r() * 3, 0, 7); g.fill(); }
});
const kTileTex = () => ctex("kitchenTiles", 256, 256, (g) => {
  g.fillStyle = "#e8f0ee"; g.fillRect(0, 0, 256, 256);
  g.strokeStyle = "#a9c4c0"; g.lineWidth = 4;
  for (let i = 0; i <= 4; i++) { g.beginPath(); g.moveTo(i * 64, 0); g.lineTo(i * 64, 256); g.stroke(); g.beginPath(); g.moveTo(0, i * 64); g.lineTo(256, i * 64); g.stroke(); }
});
const checkTex = () => ctex("kitchenFloor", 256, 256, (g) => {
  for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { g.fillStyle = (x + y) % 2 ? "#d8c9b0" : "#a8746a"; g.fillRect(x * 64, y * 64, 64, 64); }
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
  private doors: THREE.Object3D[] = [];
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
    const cm = [0, 1, 2, 3].map((k) => cloudHD(k, LOOK.day.cloud));
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * Math.PI * 2 + 0.3, d = 640 + (i % 3) * 60;
      const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: cm[i % 4], color: new THREE.Color(1.1, 1.1, 1.1), transparent: true, depthWrite: false, fog: false }));
      const w = 140 + (i % 4) * 30;
      m.position.set(Math.cos(a) * d, 110 + (i % 4) * 40, Math.sin(a) * d); m.scale.set(w, w / 2, 1);
      m.layers.set(NOINK); m.userData.x0 = m.position.x; this.clouds.push(m); R.add(m);
    }
    const b = new Batch(), bn = new Batch();
    const snow = lam("snowG", () => ({ map: rep(snowTex(), 30, 30) }));
    const wood = lam("pewWood", () => ({ color: "#8a5634" })), woodD = lam("pewWoodD", () => ({ color: "#6a3e24" }));
    const plaster = lam("churchWall", () => ({ color: "#efe3c8" })), stoneT = lam("churchTrim", () => ({ color: "#c9b48e" }));
    const white = lam("clothW", () => ({ color: "#fbf8f0" })), gold = lam("goldC", () => ({ color: "#e8c45a" }));
    const flame = new THREE.MeshBasicMaterial({ color: "#ffd25a" });
    const lampGlow = new THREE.MeshBasicMaterial({ color: "#fff1b8" });

    // ================= the church interior (origin) =================
    const X0 = -4.5, X1 = 4.5, ZB = -9.5;
    b.add(boxGeo(V(-60, -0.02, -60), V(60, -0.01, 80)), snow); // snow around (seen through the door)
    b.add(boxGeo(V(X0, 0, ZB), V(X1, 0.005, DOOR_Z)), lam("stoneTiles", () => ({ map: rep(tileTex(), 4, 8) })));
    b.add(boxGeo(V(-0.65, 0.005, ALTAR_Z + 0.3), V(0.65, 0.016, DOOR_Z - 0.1)), lam("carpet", () => ({ map: rep(carpetTex(), 1, 6) })));
    // shell (no shadows, so the sun lights the inside like a cartoon)
    bn.add(boxGeo(V(X0 - 0.2, 0, ZB - 0.2), V(X0, 6.2, DOOR_Z + 0.2)), plaster);
    bn.add(boxGeo(V(X1, 0, ZB - 0.2), V(X1 + 0.2, 6.2, DOOR_Z + 0.2)), plaster);
    bn.add(boxGeo(V(X0, 0, ZB - 0.2), V(X1, 6.2, ZB)), plaster);
    bn.add(boxGeo(V(X0, 0, DOOR_Z), V(-0.85, 6.2, DOOR_Z + 0.2)), plaster);
    bn.add(boxGeo(V(0.85, 0, DOOR_Z), V(X1, 6.2, DOOR_Z + 0.2)), plaster);
    bn.add(boxGeo(V(-0.85, 2.7, DOOR_Z), V(0.85, 6.2, DOOR_Z + 0.2)), plaster);
    bn.add(boxGeo(V(X0 - 0.2, 6.2, ZB - 0.2), V(X1 + 0.2, 6.4, DOOR_Z + 0.2)), lam("ceilingW", () => ({ color: "#d9c3a0" })));
    for (let z = ZB + 1.5; z < DOOR_Z; z += 2.5) for (const x of [X0, X1 - 0.18]) bn.add(boxGeo(V(x, 0, z - 0.18), V(x + 0.18, 6.2, z + 0.18)), stoneT);
    bn.add(boxGeo(V(X0, 0, ZB), V(X1, 0.35, ZB + 0.04)), stoneT);
    // door frame
    for (const [a0, a1, c0, c1] of [[-1.0, -0.85, 0, 2.85], [0.85, 1.0, 0, 2.85], [-1.0, 1.0, 2.7, 2.85]]) bn.add(boxGeo(V(a0, c0, DOOR_Z - 0.04), V(a1, c1, DOOR_Z + 0.24)), woodD);
    // stained glass + rose window + cross
    for (const z of [-7, -3.5, 0, 3.5, 6.5]) for (const side of [-1, 1]) {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 1.8), new THREE.MeshBasicMaterial({ map: glassTex(Math.round(z + side)) }));
      m.position.set(side * (X1 - 0.01), 3.0, z); m.rotation.y = -side * Math.PI / 2; R.add(m);
    }
    const rose = new THREE.Mesh(new THREE.CircleGeometry(1.0, 48), new THREE.MeshBasicMaterial({ map: roseTex() }));
    rose.position.set(0, 4.6, ZB + 0.02); R.add(rose);
    b.add(boxGeo(V(-0.07, ALTAR_Y + 1.5, ZB + 0.04), V(0.07, ALTAR_Y + 3.6, ZB + 0.14)), woodD);
    b.add(boxGeo(V(-0.5, ALTAR_Y + 2.85, ZB + 0.04), V(0.5, ALTAR_Y + 2.99, ZB + 0.14)), woodD);
    // altar platform, step, table, candles, flowers
    b.add(boxGeo(V(-3.6, 0, ZB), V(3.6, ALTAR_Y, ALTAR_Z)), stoneT);
    b.add(boxGeo(V(-3.6, 0, ALTAR_Z), V(3.6, ALTAR_Y / 2, ALTAR_Z + 0.3)), stoneT);
    b.add(boxGeo(V(-0.9, ALTAR_Y, -8.7), V(0.9, ALTAR_Y + 0.95, -8.1)), white);
    b.add(boxGeo(V(-0.92, ALTAR_Y + 0.95, -8.72), V(0.92, ALTAR_Y + 1.0, -8.08)), gold);
    for (const x of [-0.6, -0.3, 0.3, 0.6]) {
      b.add(new THREE.CylinderGeometry(0.03, 0.03, 0.32, 8).translate(x, ALTAR_Y + 1.16, -8.4), white);
      const fl = new THREE.Mesh(new THREE.SphereGeometry(0.025, 6, 6), flame); fl.scale.set(1, 1.7, 1); fl.position.set(x, ALTAR_Y + 1.36, -8.4); fl.layers.set(NOINK); R.add(fl);
    }
    const flowers = (x: number, z: number) => {
      b.add(new THREE.CylinderGeometry(0.05, 0.12, 1.0, 10).translate(x, ALTAR_Y + 0.5, z), gold);
      for (let i = 0; i < 9; i++) {
        const a = i * 2.4, r = 0.18 * Math.sqrt((i + 1) / 9);
        b.add(new THREE.SphereGeometry(0.11, 10, 8).translate(x + r * Math.cos(a), ALTAR_Y + 1.12 + 0.1 * Math.sin(i), z + r * Math.sin(a)), lam("flw" + (i % 3), () => ({ color: ["#fbf5ee", "#f6b6c8", "#fbe7a8"][i % 3] })));
      }
    };
    flowers(-1.9, -6.3); flowers(1.9, -6.3);
    // pews
    for (let i = 0; i < P.PEW_N; i++) {
      const r = P.PEW0 + i * P.PEW_DZ;
      for (const [a0, a1] of [[-3.9, -0.85], [0.85, 3.9]]) {
        b.add(boxGeo(V(a0, 0.4, r - 0.22), V(a1, 0.47, r + 0.18)), wood);
        b.add(boxGeo(V(a0, 0.47, r + 0.18), V(a1, 0.98, r + 0.26)), wood);
        for (const x of [a0, a1 - 0.07]) b.add(boxGeo(V(x, 0, r - 0.24), V(x + 0.07, 1.0, r + 0.28)), woodD);
        if (i % 2 === 0 && a0 > 0) {
          // white bow on the aisle end
          b.add(new THREE.SphereGeometry(0.08, 8, 6).translate(a0 - 0.02, 0.85, r), white);
        } else if (i % 2 === 0) b.add(new THREE.SphereGeometry(0.08, 8, 6).translate(a1 + 0.02, 0.85, r), white);
      }
    }
    // wall lamps
    for (const z of [-5.25, -1.75, 1.75, 5.0]) for (const side of [-1, 1]) {
      const m = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), lampGlow); m.position.set(side * (X1 - 0.15), 2.4, z); m.layers.set(NOINK); R.add(m);
      b.add(boxGeo(V(side * (X1 - 0.02) - 0.02, 2.2, z - 0.03), V(side * (X1 - 0.02) + 0.02, 2.32, z + 0.03)), gold);
    }
    // the doors: two panels hinged on the frame, swinging inward
    const doorM = lam("doorWood", () => ({ color: "#7a4a2c" }));
    for (const side of [-1, 1]) {
      const piv = new THREE.Group(); piv.position.set(side * 0.85, 0, DOOR_Z + 0.08);
      const pan = new THREE.Mesh(new THREE.BoxGeometry(0.85, 2.7, 0.07), doorM); pan.position.set(-side * 0.425, 1.35, 0); pan.castShadow = true;
      const knob = new THREE.Mesh(new THREE.SphereGeometry(0.035, 8, 6), lam("knobC", () => ({ color: "#e8c45a" }))); knob.position.set(-side * 0.75, 1.15, -0.06);
      piv.add(pan, knob); piv.userData.side = side; R.add(piv); this.doors.push(piv);
    }
    // outside the door: snowy trees and a lamp
    prop(b, {}, "tree_default", -3.5, 0, 15, 3.6); prop(b, {}, "tree_default", 2.8, 0, 19, 4.0);
    b.add(new THREE.CylinderGeometry(0.05, 0.06, 3.0, 8).translate(1.8, 1.5, 12.5), lam("ironD", () => ({ color: "#2e2c34" })));
    { const m = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), lampGlow); m.position.set(1.8, 3.1, 12.5); m.layers.set(NOINK); R.add(m); }

    // ================= the frozen street (DX) =================
    b.add(boxGeo(V(DX - 40, 0, -40), V(DX + 40, 0.01, 40)), lam("cobbleSnow", () => ({ map: rep(cobbleTex(), 14, 14) })));
    const [fx0, , fz0] = P.facade;
    const facade = lam("facadeW", () => ({ color: "#f2e6cc" }));
    b.add(boxGeo(V(fx0 - 4.5, 0, fz0 - 9), V(fx0 + 4.5, 7, fz0)), facade);
    const gable = new THREE.Shape([new THREE.Vector2(-4.7, 0), new THREE.Vector2(4.7, 0), new THREE.Vector2(0, 2.4)]);
    b.add(new THREE.ExtrudeGeometry(gable, { depth: 9.2, bevelEnabled: false }).translate(fx0, 7, fz0 - 9.1), lam("roofC", () => ({ color: "#b85a3c" })));
    b.add(boxGeo(V(fx0 - 4.7, 6.9, fz0 - 0.1), V(fx0 + 4.7, 7.1, fz0 + 0.15)), stoneT);
    b.add(boxGeo(V(fx0 - 1.1, 7, fz0 - 2.0), V(fx0 + 1.1, 11.5, fz0 - 0.2)), facade);
    b.add(new THREE.ConeGeometry(1.6, 2.2, 4).rotateY(Math.PI / 4).translate(fx0, 12.6, fz0 - 1.1), lam("roofC", () => ({ color: "#b85a3c" })));
    b.add(boxGeo(V(fx0 - 0.06, 13.6, fz0 - 1.15), V(fx0 + 0.06, 14.5, fz0 - 1.05)), gold);
    b.add(boxGeo(V(fx0 - 0.3, 14.05, fz0 - 1.15), V(fx0 + 0.3, 14.17, fz0 - 1.05)), gold);
    b.add(boxGeo(V(fx0 - 0.5, 9.0, fz0 - 0.21), V(fx0 + 0.5, 10.4, fz0 - 0.19)), lam("bellHole", () => ({ color: "#3a2e34" })));
    b.add(boxGeo(V(fx0 - 0.95, 0, fz0 - 0.02), V(fx0 + 0.95, 2.9, fz0 + 0.05)), lam("doorWood", () => ({ color: "#7a4a2c" })));
    b.add(boxGeo(V(fx0 - 0.02, 0, fz0 + 0.05), V(fx0 + 0.02, 2.9, fz0 + 0.07)), woodD);
    for (let i = 0; i < 3; i++) b.add(boxGeo(V(fx0 - 2 + i * 0.1, 0, fz0 + 0.0), V(fx0 + 2 - i * 0.1, 0.12 * (3 - i), fz0 + 0.35 * (3 - i))), stoneT);
    const roseF = new THREE.Mesh(new THREE.CircleGeometry(0.8, 40), new THREE.MeshBasicMaterial({ map: roseTex() })); roseF.position.set(fx0, 4.6, fz0 + 0.02); R.add(roseF);
    // snow on the facade ledges and piles by the walls
    b.add(boxGeo(V(fx0 - 4.75, 7.1, fz0 - 0.1), V(fx0 + 4.75, 7.22, fz0 + 0.18)), snow);
    for (const [x, z, w] of [[-3.2, -5.6, 1.4], [3.0, -5.5, 1.2], [-6.5, 0, 2.5], [6.5, 3, 2.2], [-6.4, 8, 2], [6.2, 10, 2.4]] as [number, number, number][])
      b.add(new THREE.SphereGeometry(1, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2).scale(w, 0.35, w * 0.5).translate(fx0 + x, 0, z), snow);
    // the houses along the street (side rows facing it)
    let si = 0;
    for (let z = -2; z <= 26; z += 7.6) for (const side of [-1, 1]) {
      house(b, DX + side * 8.6, z, side > 0 ? -Math.PI / 2 : Math.PI / 2, 7.0, 6.4, [6.0, 6.8, 7.4][si % 3], si % 8, 0); si++;
    }
    for (const [x, z] of [[-4.6, -3], [4.6, 2], [-4.6, 7], [4.6, 11]] as [number, number][]) {
      b.add(new THREE.CylinderGeometry(0.05, 0.06, 3.2, 8).translate(DX + x, 1.6, z), lam("ironD", () => ({ color: "#2e2c34" })));
      const m = new THREE.Mesh(new THREE.SphereGeometry(0.17, 10, 8), lampGlow); m.position.set(DX + x, 3.3, z); m.layers.set(NOINK); R.add(m);
    }
    prop(b, {}, "tree_default", DX - 5.5, 0, -8, 4.4); prop(b, {}, "tree_default", DX + 6, 0, -9, 4.8);

    // ================= the diagram studio (DX2 edge-on, DXL face-on) =================
    const st = new THREE.MeshBasicMaterial({ map: studioTex() });
    for (const X of [DX2, DXL]) {
      const back = new THREE.Mesh(new THREE.PlaneGeometry(30, 18), st); back.position.set(X, 7, -4.5); back.layers.set(NOINK); R.add(back);
      b.add(boxGeo(V(X - 9, -0.01, -4.5), V(X + 9, 0.0, 14)), lam("studioFloor", () => ({ color: "#e6d6b8" })));
    }
    const frame = lam("frameBlack", () => ({ color: "#2b2730" }));
    const glassM = new THREE.MeshLambertMaterial({ color: "#bfe4ff", transparent: true, opacity: 0.45, depthWrite: false });
    {
      const [lx, ly, lz] = P.lens;
      const gl = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 24), glassM); gl.scale.set(0.085, 0.98, 0.4); gl.position.set(lx, ly, lz); R.add(gl);
      b.add(boxGeo(V(lx - 0.05, ly + 0.95, lz - 0.2), V(lx + 0.05, ly + 1.05, lz + 0.2)), frame);
      b.add(boxGeo(V(lx - 0.05, ly - 1.05, lz - 0.2), V(lx + 0.05, ly - 0.95, lz + 0.2)), frame);
      b.add(boxGeo(V(lx + 0.05, ly + 0.97, lz - 0.03), V(lx + 1.3, ly + 1.03, lz + 0.03)), frame); // temple toward the eye
    }
    {
      const [lx, ly, lz] = P.lensF;
      const disc = new THREE.Mesh(new THREE.CircleGeometry(0.95, 64), new THREE.MeshLambertMaterial({ color: "#d6eeff", transparent: true, opacity: 0.18, depthWrite: false }));
      disc.position.set(lx, ly, lz); R.add(disc);
      b.add(new THREE.TorusGeometry(0.97, 0.06, 12, 72).translate(lx, ly, lz), frame);
      b.add(new THREE.TorusGeometry(0.97, 0.06, 12, 72).translate(lx + 2.25, ly, lz), frame);
      b.add(new THREE.TorusGeometry(0.2, 0.05, 8, 24, Math.PI).translate(lx + 1.125, ly + 0.25, lz), frame);
    }

    // ================= the kitchen (DX3) =================
    b.add(boxGeo(V(DX3 - 4, -0.01, -3.2), V(DX3 + 4, 0.0, 6)), lam("kitchenFloor", () => ({ map: rep(checkTex(), 8, 8) })));
    bn.add(boxGeo(V(DX3 - 4, 0, -3.4), V(DX3 + 4, 3.0, -3.2)), lam("kitchenTiles", () => ({ map: rep(kTileTex(), 10, 4) })));
    bn.add(boxGeo(V(DX3 - 4, 3.0, -3.4), V(DX3 + 4, 3.2, 1)), lam("ceilingK", () => ({ color: "#f4efe6" })));
    const fridgeM = lam("fridge", () => ({ color: "#f4f6f6" })), steel = lam("steel", () => ({ color: "#b9c2c8" }));
    b.add(boxGeo(V(DX3 - 2.1, 0, -3.2), V(DX3 - 1.3, 1.9, -2.5)), fridgeM);
    b.add(boxGeo(V(DX3 - 2.1, 1.28, -2.52), V(DX3 - 1.3, 1.3, -2.49)), steel);
    b.add(boxGeo(V(DX3 - 1.42, 0.7, -2.5), V(DX3 - 1.38, 1.2, -2.44)), steel);
    b.add(boxGeo(V(DX3 - 1.42, 1.42, -2.5), V(DX3 - 1.38, 1.75, -2.44)), steel);
    b.add(boxGeo(V(DX3 - 1.2, 0, -3.2), V(DX3 + 2.4, 0.86, -2.6)), lam("cabinet", () => ({ color: "#5aa0a8" })));
    b.add(boxGeo(V(DX3 - 1.25, 0.86, -3.2), V(DX3 + 2.45, 0.92, -2.55)), lam("counterTop", () => ({ color: "#efe8da" })));
    b.add(boxGeo(V(DX3 - 0.55, 0.85, -3.05), V(DX3 + 0.25, 0.925, -2.7)), steel);
    b.add(new THREE.CylinderGeometry(0.025, 0.025, 0.32, 8).translate(DX3 - 0.15, 1.08, -3.08), steel);
    b.add(new THREE.CylinderGeometry(0.02, 0.02, 0.2, 8).rotateX(Math.PI / 2).translate(DX3 - 0.15, 1.23, -2.98), steel);
    // window over the sink
    const win = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 0.9), new THREE.MeshBasicMaterial({ color: "#bcd8f0" })); win.position.set(DX3 - 0.15, 1.85, -3.19); R.add(win);
    for (const [a0, a1, c0, c1] of [[-0.72, 0.72, 1.36, 1.42], [-0.72, 0.72, 2.28, 2.34], [-0.72, -0.66, 1.4, 2.3], [0.66, 0.72, 1.4, 2.3], [-0.03, 0.03, 1.4, 2.3]])
      b.add(boxGeo(V(DX3 - 0.15 + a0, c0, -3.2), V(DX3 - 0.15 + a1, c1, -3.14)), white);
    // the table with the bottle
    const [bx, by, bz] = P.bottle;
    b.add(boxGeo(V(bx - 0.5, by - 0.04, bz - 0.35), V(bx + 0.5, by, bz + 0.35)), lam("tableK", () => ({ color: "#c08a5a" })));
    for (const [x, z] of [[-0.45, -0.3], [0.42, -0.3], [-0.45, 0.28], [0.42, 0.28]]) b.add(boxGeo(V(bx + x, 0, bz + z), V(bx + x + 0.04, by - 0.04, bz + z + 0.04)), woodD);
    const bottleM = lam("bottleG", () => ({ color: "#3f9a5a" }));
    b.add(new THREE.CylinderGeometry(0.055, 0.055, 0.2, 20).translate(bx, by + 0.1, bz), bottleM);
    b.add(new THREE.SphereGeometry(0.055, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.9, 1).translate(bx, by + 0.2, bz), bottleM);
    b.add(new THREE.CylinderGeometry(0.02, 0.026, 0.1, 12).translate(bx, by + 0.29, bz), bottleM);
    b.add(new THREE.CylinderGeometry(0.023, 0.023, 0.025, 12).translate(bx, by + 0.35, bz), lam("capR", () => ({ color: "#e2453c" })));
    b.add(new THREE.CylinderGeometry(0.057, 0.057, 0.07, 20).translate(bx, by + 0.11, bz), lam("labelB", () => ({ color: "#f2c94a" })));
    b.add(new THREE.CylinderGeometry(0.11, 0.11, 0.01, 20).translate(bx - 0.25, by + 0.005, bz + 0.1), lam("plate", () => ({ color: "#f4f6f6" })));
    b.build(R); bn.build(R, false);
    void DXL;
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
    // ---- the church doors ----
    const k = doorAt(id, t);
    for (const d of this.doors) d.rotation.y = d.userData.side * 1.75 * k;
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
