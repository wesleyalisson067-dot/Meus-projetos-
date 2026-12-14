// Shared sets for the "Ciência Desenhada" shorts: the house (living room + bedroom side by side, dollhouse cut-away, a
// doorway in the partition), the classroom, the airplane (cabin + the plane outside), the park with the ice-cream
// cart, the diagram studio, and the painted cross-section panels. Objects that light up yellow when the narration
// names them get their own material (w.mats[name]) so frame() can recolour them (hl()).
import * as THREE from "three";
import { Batch, boxGeo, V, lam } from "../bridge/build";
import { ctex, rep } from "../bridge/paint";
import { NOINK } from "../bridge/ink";
import { BaseWorld, textTex, studioTex, glowMat } from "./world";
import { V3, hh, clamp01 } from "./engine";

export const YEL = "#ffd84a";
export const col = (hex: string) => lam("c" + hex, () => ({ color: hex }));
/** own material for an object that lights up */
export const own = (w: BaseWorld, name: string, hex: string) => { const m = lam("own_" + name, () => ({ color: hex })); w.mats[name] = m; (m as THREE.Material).userData.base = hex; return m; };
/** highlight 0..1: base colour -> bright yellow */
export const hl = (w: BaseWorld, name: string, k: number) => {
  const m = w.mats[name] as THREE.MeshLambertMaterial | undefined;
  if (!m) return;
  m.color.set(m.userData.base as string).lerp(new THREE.Color(YEL), clamp01(k));
  if (k > 0.01) m.color.multiplyScalar(1 + 0.18 * clamp01(k));
};
export const box = (b: Batch, x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, m: THREE.Material) =>
  b.add(boxGeo(V(Math.min(x0, x1), Math.min(y0, y1), Math.min(z0, z1)), V(Math.max(x0, x1), Math.max(y0, y1), Math.max(z0, z1))), m);
export const cyl = (b: Batch, x: number, y: number, z: number, r0: number, r1: number, h: number, m: THREE.Material, seg = 16) =>
  b.add(new THREE.CylinderGeometry(r1, r0, h, seg).translate(x, y + h / 2, z), m);
export const mesh = (geo: THREE.BufferGeometry, m: THREE.Material, at: V3, shadow = true) => {
  const o = new THREE.Mesh(geo, m); o.position.set(...at); o.castShadow = shadow; o.receiveShadow = true; return o;
};
export const unlit = (tex: THREE.Texture) => new THREE.MeshBasicMaterial({ map: tex });

// ---------------- painted textures ----------------
export const woodFloor = (key = "wf", c0 = "#c98a52", c1 = "#b97a46") => ctex("floor" + key, 512, 512, (g) => {
  for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? c0 : c1; g.fillRect(0, i * 64, 512, 64); g.fillStyle = "rgba(60,30,10,.55)"; g.fillRect(0, i * 64, 512, 4); g.fillRect(((i * 173) % 400) + 40, i * 64, 4, 64); }
});
export const tileFloor = (key: string, a: string, b: string) => ctex("tile" + key, 512, 512, (g) => {
  for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { g.fillStyle = (x + y) % 2 ? a : b; g.fillRect(x * 64, y * 64, 64, 64); }
});
export const skyWin = (night: boolean) => ctex("skyWin" + night, 256, 256, (g) => {
  const gr = g.createLinearGradient(0, 0, 0, 256);
  if (night) { gr.addColorStop(0, "#0f1640"); gr.addColorStop(1, "#2a3a7a"); } else { gr.addColorStop(0, "#5a9ae6"); gr.addColorStop(1, "#bfe0ff"); }
  g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
  if (night) {
    g.fillStyle = "#fff6c8"; for (let i = 0; i < 26; i++) { g.beginPath(); g.arc(hh(i, 1) * 256, hh(i, 2) * 200, 1 + 2 * hh(i, 3), 0, 7); g.fill(); }
    g.beginPath(); g.arc(190, 60, 26, 0, 7); g.fill(); g.fillStyle = "#1a2350"; g.beginPath(); g.arc(178, 52, 24, 0, 7); g.fill();
  } else {
    g.fillStyle = "#ffffff"; for (const [x, y, r] of [[60, 80, 26], [90, 70, 32], [120, 84, 22], [180, 150, 20], [205, 140, 28]]) { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }
  }
});
export const posterTex = (key: string, bg: string, draw: (g: CanvasRenderingContext2D) => void) => ctex("poster" + key, 256, 320, (g) => {
  g.fillStyle = bg; g.fillRect(0, 0, 256, 320); g.strokeStyle = "#241726"; g.lineWidth = 14; g.strokeRect(7, 7, 242, 306); draw(g);
});

// ---------------- props ----------------
const winFrame = (b: Batch, x: number, y: number, z: number, w: number, h: number, axis: "z" | "x" = "z") => {
  const f = col("#ffffff"), t = 0.06;
  if (axis === "z") {
    box(b, x - w / 2 - t, y - h / 2 - t, z, x + w / 2 + t, y - h / 2, z + 0.08, f); box(b, x - w / 2 - t, y + h / 2, z, x + w / 2 + t, y + h / 2 + t, z + 0.08, f);
    box(b, x - w / 2 - t, y - h / 2, z, x - w / 2, y + h / 2, z + 0.08, f); box(b, x + w / 2, y - h / 2, z, x + w / 2 + t, y + h / 2, z + 0.08, f);
    box(b, x - 0.02, y - h / 2, z, x + 0.02, y + h / 2, z + 0.05, f);
  } else {
    box(b, x, y - h / 2 - t, z - w / 2 - t, x + 0.08, y - h / 2, z + w / 2 + t, f); box(b, x, y + h / 2, z - w / 2 - t, x + 0.08, y + h / 2 + t, z + w / 2 + t, f);
    box(b, x, y - h / 2, z - w / 2 - t, x + 0.08, y + h / 2, z - w / 2, f); box(b, x, y - h / 2, z + w / 2, x + 0.08, y + h / 2, z + w / 2 + t, f);
  }
};
/** a window on a wall facing +z (or +x), glass = sky painting (day / night swap via w.mats[name]) */
export const windowZ = (R: THREE.Group, b: Batch, w: BaseWorld, name: string, x: number, y: number, z: number, W: number, H: number, axis: "z" | "x" = "z") => {
  const m = new THREE.MeshBasicMaterial({ map: skyWin(false) });
  const p = new THREE.Mesh(new THREE.PlaneGeometry(W, H), m);
  if (axis === "z") p.position.set(x, y, z + 0.01); else { p.position.set(x + 0.01, y, z); p.rotation.y = Math.PI / 2; }
  p.layers.set(NOINK); R.add(p); w.mats[name] = m;
  winFrame(b, x, y, z, W, H, axis);
};
export const setNight = (w: BaseWorld, name: string, night: boolean) => { const m = w.mats[name] as THREE.MeshBasicMaterial | undefined; if (m && m.userData.n !== night) { m.map = skyWin(night); m.userData.n = night; m.needsUpdate = true; } };
export const plant = (b: Batch, x: number, z: number, s = 1) => {
  cyl(b, x, 0, z, 0.16 * s, 0.2 * s, 0.34 * s, col("#c8643c"));
  const leaf = col("#4fa84a");
  for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; b.add(new THREE.SphereGeometry(0.17 * s, 10, 8).scale(1, 1.5, 1).translate(x + 0.12 * s * Math.cos(a), 0.55 * s + 0.08 * (i % 2), z + 0.12 * s * Math.sin(a)), leaf); }
  b.add(new THREE.SphereGeometry(0.2 * s, 10, 8).scale(1, 1.6, 1).translate(x, 0.75 * s, z), col("#5cbc55"));
};
export const lamp = (b: Batch, x: number, y: number, z: number, s = 1, shade = "#ffe2a0") => {
  cyl(b, x, y, z, 0.1 * s, 0.1 * s, 0.03 * s, col("#3a3d47")); cyl(b, x, y, z, 0.015 * s, 0.015 * s, 0.32 * s, col("#3a3d47"));
  cyl(b, x, y + 0.3 * s, z, 0.16 * s, 0.09 * s, 0.18 * s, col(shade));
};
export const tree = (b: Batch, x: number, z: number, s = 1, seed = 1) => {
  cyl(b, x, 0, z, 0.14 * s, 0.1 * s, 1.3 * s, col("#8a5a3c"), 8);
  const greens = ["#5cb24c", "#4fa047", "#6cc056"];
  for (let i = 0; i < 5; i++) {
    const a = hh(i, seed) * 6.28, r = 0.35 * s * hh(i, seed + 3);
    b.add(new THREE.IcosahedronGeometry(0.62 * s * (0.8 + 0.3 * hh(i, seed + 5)), 1).translate(x + r * Math.cos(a), 1.7 * s + 0.35 * s * hh(i, seed + 7), z + r * Math.sin(a)), col(greens[i % 3]));
  }
};

// ======================================================================================================
// THE HOUSE: living room (x < 0) | bedroom (x > 0), partition at x = 0 with a doorway at z in [-2.0, -1.1]
// ======================================================================================================
export const HOUSE = {
  sofa: [-1.9, 0, -3.35] as V3, sofaSeat: [-1.9, 0.42, -3.25] as V3, door: [0, 0, -1.55] as V3, stand: [1.45, 0, -3.95] as V3,
  charger: [1.45, 0.64, -3.9] as V3, bed: [2.85, 0, -3.35] as V3, pillow: [2.85, 0.62, -4.05] as V3, tv: [-3.9, 0, -4.0] as V3,
};
export const house = (R: THREE.Group, b: Batch, w: BaseWorld, o: { X?: number; Z?: number; tableDz?: number } = {}) => {
  const X = o.X ?? 0, Z = o.Z ?? 0, H = 2.75, TZ = o.tableDz ?? 0;
  const g = (x: number, z: number): [number, number] => [X + x, Z + z];
  const B = (x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, m: THREE.Material) => box(b, X + x0, y0, Z + z0, X + x1, y1, Z + z1, m);
  // floors: wood in the living room, a lighter wood in the bedroom
  b.add(boxGeo(V(X - 5, -0.02, Z - 4.6), V(X, 0, Z + 3)), lam("hfloorL", () => ({ map: rep(woodFloor("L"), 5, 4) })));
  b.add(boxGeo(V(X, -0.02, Z - 4.6), V(X + 5, 0, Z + 3)), lam("hfloorR", () => ({ map: rep(woodFloor("R", "#dcae78", "#cf9f6a"), 5, 4) })));
  // walls
  B(-5, 0, -4.7, 0, H, -4.5, col("#f1cf9a")); B(0, 0, -4.7, 5, H, -4.5, col("#a9cdee"));
  B(-5, 0, -4.7, -4.85, H, 3, col("#e8c48e")); B(4.85, 0, -4.7, 5, H, 3, col("#9cc2e6"));
  B(-5, 0, -4.5, 0, 0.12, -4.45, col("#ffffff")); B(0, 0, -4.5, 5, 0.12, -4.45, col("#ffffff"));
  // partition with the doorway
  const part = col("#efe2cc");
  B(-0.08, 0, -4.5, 0.08, H, -2.0, part); B(-0.08, 0, -1.1, 0.08, H, -0.25, part); B(-0.08, 2.15, -2.0, 0.08, H, -1.1, part);
  // the doorframe (lights up: "limite de evento")
  const fr = own(w, "doorHL", "#ffffff");
  B(-0.13, 0, -2.08, 0.13, 2.2, -2.0, fr); B(-0.13, 0, -1.1, 0.13, 2.2, -1.02, fr); B(-0.13, 2.13, -2.08, 0.13, 2.22, -1.02, fr);
  // the door leaf, open into the bedroom (hinged at z = -2.0)
  const leaf = new THREE.Group(); leaf.position.set(...[g(0.1, -2.0)[0], 0, g(0.1, -2.0)[1]] as V3);
  const lm = mesh(new THREE.BoxGeometry(0.05, 2.1, 0.88), col("#b9794a"), [0, 1.05, 0.44]); leaf.add(lm);
  const knob = mesh(new THREE.SphereGeometry(0.035, 10, 8), col("#e8c84a"), [0.05, 1.0, 0.8]); leaf.add(knob);
  leaf.rotation.y = 2.0; w.add("houseDoor", leaf);
  // ---- living room ----
  const S = HOUSE.sofa, sofa = own(w, "sofaHL", "#3fa7a0"), sofaD = own(w, "sofaHL2", "#2f8a84");
  B(S[0] - 1.05, 0.08, S[2] - 0.45, S[0] + 1.05, 0.42, S[2] + 0.42, sofa);
  B(S[0] - 1.05, 0.42, S[2] - 0.55, S[0] + 1.05, 1.05, S[2] - 0.3, sofaD);
  B(S[0] - 1.18, 0.08, S[2] - 0.55, S[0] - 1.0, 0.72, S[2] + 0.45, sofaD); B(S[0] + 1.0, 0.08, S[2] - 0.55, S[0] + 1.18, 0.72, S[2] + 0.45, sofaD);
  for (const dx of [-0.5, 0.5]) B(S[0] + dx - 0.46, 0.42, S[2] - 0.3, S[0] + dx + 0.46, 0.52, S[2] + 0.38, sofa);
  for (const [dx, dz] of [[-1.1, -0.5], [1.1, -0.5], [-1.1, 0.4], [1.1, 0.4]]) B(S[0] + dx - 0.04, 0, S[2] + dz - 0.04, S[0] + dx + 0.04, 0.08, S[2] + dz + 0.04, col("#3a2a22"));
  const cush = mesh(new THREE.BoxGeometry(0.42, 0.36, 0.14), col("#ffcf5a"), [X + S[0] - 0.75, 0.68, Z + S[2] - 0.2]); cush.rotation.z = 0.2; R.add(cush);
  // rug + coffee table
  const rug = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 1.5), new THREE.MeshLambertMaterial({ map: ctex("rugL", 256, 160, (gg) => { gg.fillStyle = "#e0685a"; gg.fillRect(0, 0, 256, 160); gg.strokeStyle = "#ffe2a8"; gg.lineWidth = 10; gg.strokeRect(14, 14, 228, 132); gg.strokeRect(34, 34, 188, 92); }) }));
  rug.rotation.x = -Math.PI / 2; rug.position.set(X + S[0], 0.005, Z + S[2] + 1.25); rug.receiveShadow = true; R.add(rug);
  B(S[0] - 0.55, 0.36, S[2] + TZ + 1.0, S[0] + 0.55, 0.42, S[2] + TZ + 1.5, col("#a8724a"));
  for (const [dx, dz] of [[-0.5, 1.05], [0.5, 1.05], [-0.5, 1.45], [0.5, 1.45]]) B(S[0] + dx - 0.03, 0, S[2] + TZ + dz - 0.03, S[0] + dx + 0.03, 0.36, S[2] + TZ + dz + 0.03, col("#7a4f33"));
  // tv on a cabinet (left), floor lamp, plant, window + pictures
  const T = HOUSE.tv;
  B(T[0] - 0.7, 0, T[2] - 0.35, T[0] + 0.7, 0.5, T[2] + 0.2, col("#8a5a3c"));
  B(T[0] - 0.62, 0.55, T[2] - 0.12, T[0] + 0.62, 1.25, T[2] - 0.05, col("#22242c"));
  B(T[0] - 0.08, 0.5, T[2] - 0.12, T[0] + 0.08, 0.56, T[2] - 0.05, col("#22242c"));
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(1.14, 0.62), new THREE.MeshBasicMaterial({ color: "#3a4a6a" })); scr.position.set(X + T[0], 0.9, Z + T[2] - 0.045); scr.layers.set(NOINK); w.add("tvScreen", scr); w.mats.tvScreen = scr.material as THREE.Material;
  lamp(b, X - 0.6, 0, Z - 4.1, 2.6, "#ffe9b0");
  plant(b, X - 4.4, Z - 1.4, 1.3);
  windowZ(R, b, w, "winL", X - 1.9, 1.75, Z - 4.5, 1.3, 0.85);
  const pic = (x: number, y: number, key: string, bg: string, dr: (g: CanvasRenderingContext2D) => void) => { const p = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.62), new THREE.MeshLambertMaterial({ map: posterTex(key, bg, dr) })); p.position.set(X + x, y, Z - 4.49); R.add(p); };
  pic(-3.6, 1.85, "sun", "#bfe8ff", (gg) => { gg.fillStyle = "#ffd84a"; gg.beginPath(); gg.arc(128, 130, 60, 0, 7); gg.fill(); gg.fillStyle = "#5cb24c"; gg.fillRect(20, 220, 216, 80); });
  pic(-0.6, 1.8, "heart", "#ffe0e8", (gg) => { gg.fillStyle = "#ff5a7a"; gg.beginPath(); gg.moveTo(128, 250); gg.bezierCurveTo(20, 170, 60, 70, 128, 130); gg.bezierCurveTo(196, 70, 236, 170, 128, 250); gg.fill(); });
  // ---- bedroom ----
  const Bd = HOUSE.bed;
  B(Bd[0] - 0.85, 0, Bd[2] - 1.15, Bd[0] + 0.85, 1.15, Bd[2] - 1.03, col("#8a5a3c"));
  B(Bd[0] - 0.8, 0.12, Bd[2] - 1.05, Bd[0] + 0.8, 0.42, Bd[2] + 1.05, col("#f4f1ea"));
  B(Bd[0] - 0.82, 0, Bd[2] - 1.05, Bd[0] + 0.82, 0.14, Bd[2] + 1.07, col("#8a5a3c"));
  const blanket = own(w, "blanket", "#5a8fe0");
  B(Bd[0] - 0.84, 0.3, Bd[2] - 0.35, Bd[0] + 0.84, 0.5, Bd[2] + 1.08, blanket);
  const pil = mesh(new THREE.BoxGeometry(1.0, 0.16, 0.4), col("#ffffff"), [X + HOUSE.pillow[0], 0.52, Z + HOUSE.pillow[2] + 0.1]); R.add(pil);
  const St = HOUSE.stand;
  B(St[0] - 0.32, 0, St[2] - 0.3, St[0] + 0.32, 0.6, St[2] + 0.3, col("#c98a52"));
  B(St[0] - 0.28, 0.32, St[2] + 0.3, St[0] + 0.28, 0.33, St[2] + 0.31, col("#7a4f33"));
  lamp(b, X + St[0] + 0.16, 0.6, Z + St[2] - 0.12, 1.0, "#ffd0e0");
  // the charger: plug on the wall socket, cable down to the nightstand, the connector lying there (lights up)
  const ch = own(w, "chargerHL", "#f4f4f0");
  B(St[0] - 0.05, 0.86, -4.5, St[0] + 0.12, 1.0, -4.44, col("#f4f4f0"));
  B(St[0] - 0.02, 0.89, -4.44, St[0] + 0.09, 0.97, -4.36, ch);
  const cable = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(X + St[0] + 0.035, 0.9, Z - 4.38), V(X + St[0] + 0.02, 0.7, Z - 4.3), V(X + St[0] - 0.05, 0.62, Z - 4.1), V(X + St[0] - 0.2, 0.62, Z - 3.9), V(X + St[0] - 0.02, 0.62, Z - 3.8), V(X + St[0] + 0.05, 0.62, Z - 3.86)]), 40, 0.013, 6);
  b.add(cable, ch);
  B(St[0] + 0.02, 0.6, St[2] + 0.06, St[0] + 0.12, 0.635, St[2] + 0.12, ch);
  // wardrobe, window, rug
  B(4.0, 0, -4.45, 4.8, 2.2, -3.6, col("#e8b07a")); B(4.38, 0.1, -3.6, 4.42, 2.1, -3.58, col("#8a5a3c"));
  for (const z of [-3.95]) { void z; }
  windowZ(R, b, w, "winR", X + 2.85, 1.85, Z - 4.5, 1.1, 0.75);
  const rug2 = new THREE.Mesh(new THREE.CircleGeometry(0.8, 32), new THREE.MeshLambertMaterial({ color: "#ffd2e0" })); rug2.rotation.x = -Math.PI / 2; rug2.position.set(X + 1.3, 0.005, Z - 1.9); rug2.receiveShadow = true; R.add(rug2);
  pic(1.0, 1.9, "star", "#2a3a7a", (gg) => { gg.fillStyle = "#ffd84a"; gg.beginPath(); for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2 - Math.PI / 2, r = i % 2 ? 40 : 90; gg.lineTo(128 + r * Math.cos(a), 160 + r * Math.sin(a)); } gg.fill(); });
  void g;
};

// ======================================================================================================
// THE CLASSROOM: board wall at z = -5 (local), students' desks face it; the door on the left wall near the front
// ======================================================================================================
export const CLASS = {
  board: [0, 1.55, -4.9] as V3, door: [-3.9, 0, -2.8] as V3, teacher: [1.6, 0, -4.0] as V3,
  seat: (r: number, c: number): V3 => [-1.9 + 1.25 * c, 0, -2.3 + 1.25 * r],
};
export const classroom = (R: THREE.Group, b: Batch, w: BaseWorld, o: { X?: number; Z?: number; board?: string } = {}) => {
  const X = o.X ?? 0, Z = o.Z ?? 0, H = 3.0;
  const B = (x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, m: THREE.Material) => box(b, X + x0, y0, Z + z0, X + x1, y1, Z + z1, m);
  b.add(boxGeo(V(X - 4, -0.02, Z - 5), V(X + 4.5, 0, Z + 4)), lam("classFloor", () => ({ map: rep(tileFloor("class", "#e6dcc6", "#d4c8ae"), 6, 6) })));
  B(-4, 0, -5.2, 4.5, H, -5.0, col("#9fd0b6"));
  B(-4.2, 0, -5.2, -4.0, H, 4, col("#8cc4a8"));
  B(4.5, 0, -5.2, 4.7, H, 4, col("#8cc4a8"));
  B(-4, 0, -5.0, 4.5, 0.12, -4.95, col("#5a8a72"));
  // the blackboard: frame + painted surface (swappable texture)
  B(-1.85, 0.85, -5.0, 1.85, 2.35, -4.94, col("#8a5a3c"));
  const bm = new THREE.MeshLambertMaterial({ map: boardTex(o.board ?? "") });
  const bp = new THREE.Mesh(new THREE.PlaneGeometry(3.5, 1.3), bm); bp.position.set(X, 1.6, Z - 4.93); R.add(bp); w.mats.board = bm;
  B(-1.85, 0.82, -4.94, 1.85, 0.86, -4.82, col("#8a5a3c"));
  // clock + posters
  const clk = new THREE.Mesh(new THREE.CircleGeometry(0.28, 32), new THREE.MeshLambertMaterial({ map: ctex("wallclock", 256, 256, (g) => { g.fillStyle = "#ffffff"; g.beginPath(); g.arc(128, 128, 120, 0, 7); g.fill(); g.strokeStyle = "#241726"; g.lineWidth = 14; g.stroke(); g.lineWidth = 10; g.beginPath(); g.moveTo(128, 128); g.lineTo(128, 50); g.moveTo(128, 128); g.lineTo(180, 150); g.stroke(); }) }));
  clk.position.set(X + 2.6, 2.45, Z - 4.94); R.add(clk);
  const post = (x: number, y: number, key: string, bg: string, dr: (g: CanvasRenderingContext2D) => void) => { const p = new THREE.Mesh(new THREE.PlaneGeometry(0.6, 0.75), new THREE.MeshLambertMaterial({ map: posterTex(key, bg, dr) })); p.position.set(X + x, y, Z - 4.94); R.add(p); };
  post(-2.7, 1.7, "abc", "#fff3c8", (g) => { g.font = "900 90px sans-serif"; g.fillStyle = "#e2453c"; g.fillText("A", 40, 140); g.fillStyle = "#3f6fb5"; g.fillText("B", 110, 200); g.fillStyle = "#5cb24c"; g.fillText("C", 170, 270); });
  post(3.4, 1.6, "planet", "#1e2a5a", (g) => { g.fillStyle = "#ffb34a"; g.beginPath(); g.arc(128, 160, 70, 0, 7); g.fill(); g.strokeStyle = "#ffe2a8"; g.lineWidth = 10; g.beginPath(); g.ellipse(128, 160, 110, 30, -0.3, 0, 7); g.stroke(); });
  // windows on the right wall
  for (const z of [-3.2, -0.6, 2.0]) windowZ(R, b, w, "winC" + z, X + 4.49, 1.75, Z + z, 1.5, 1.2, "x");
  // the door on the left wall (frame lights up for holofote)
  const D = CLASS.door, fr = own(w, "classDoorHL", "#ffffff");
  B(-4.02, 0, D[2] - 0.55, -3.94, 2.25, D[2] - 0.47, fr); B(-4.02, 0, D[2] + 0.47, -3.94, 2.25, D[2] + 0.55, fr); B(-4.02, 2.17, D[2] - 0.55, -3.94, 2.27, D[2] + 0.55, fr);
  const dl = new THREE.Mesh(new THREE.PlaneGeometry(0.94, 2.17), new THREE.MeshBasicMaterial({ color: "#2a2430" })); dl.rotation.y = Math.PI / 2; dl.position.set(X - 3.99, 1.085, Z + D[2]); R.add(dl);
  // teacher desk
  const T = CLASS.teacher;
  B(T[0] - 0.7, 0.72, T[2] - 0.4, T[0] + 0.7, 0.78, T[2] + 0.4, col("#a8724a")); B(T[0] - 0.68, 0, T[2] - 0.38, T[0] + 0.68, 0.72, T[2] - 0.3, col("#8a5a3c"));
  for (const s of [-1, 1]) B(T[0] + s * 0.68 - 0.05, 0, T[2] - 0.38, T[0] + s * 0.68 + 0.05, 0.72, T[2] + 0.38, col("#8a5a3c"));
  const apple = mesh(new THREE.SphereGeometry(0.07, 12, 10), col("#e2453c"), [X + T[0] + 0.4, 0.85, Z + T[2]]); R.add(apple);
  // student desks: 3 rows x 4 columns (desk in front of the chair, i.e. toward the board)
  for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) {
    const [sx, , sz] = CLASS.seat(r, c);
    B(sx - 0.42, 0.68, sz - 0.62, sx + 0.42, 0.73, sz - 0.22, col("#e8c48e"));
    for (const s of [-1, 1]) B(sx + s * 0.38 - 0.025, 0, sz - 0.58, sx + s * 0.38 + 0.025, 0.68, sz - 0.26, col("#5a5e6a"));
    B(sx - 0.24, 0.42, sz - 0.18, sx + 0.24, 0.46, sz + 0.22, col("#3f6fb5"));
    B(sx - 0.24, 0.46, sz + 0.18, sx + 0.24, 0.92, sz + 0.22, col("#3f6fb5"));
    for (const s of [-1, 1]) B(sx + s * 0.21 - 0.02, 0, sz - 0.15, sx + s * 0.21 + 0.02, 0.42, sz + 0.2, col("#5a5e6a"));
    const bk = mesh(new THREE.BoxGeometry(0.28, 0.04, 0.2), col(["#e2453c", "#5cb24c", "#9a6aff", "#ff9f43"][(r + c) % 4]), [X + sx - 0.1, 0.75, Z + sz - 0.42]); bk.rotation.y = 0.3 * (c - 1.5); R.add(bk);
  }
};
const boardCache: Record<string, THREE.Texture> = {};
export const boardTex = (text: string) => boardCache[text] ?? (boardCache[text] = ctex("board" + text, 1024, 380, (g) => {
  g.fillStyle = "#2f5a46"; g.fillRect(0, 0, 1024, 380);
  g.strokeStyle = "rgba(255,255,255,.12)"; g.lineWidth = 30; for (let i = 0; i < 6; i++) { g.beginPath(); g.moveTo(100 + 150 * i, 40); g.lineTo(60 + 150 * i, 340); g.stroke(); }
  g.fillStyle = "#f4f4ea"; g.textAlign = "center"; g.textBaseline = "middle";
  if (text) { g.font = "900 150px 'DejaVu Sans', sans-serif"; g.fillText(text, 512, 190); }
  else { g.font = "700 64px 'DejaVu Sans', sans-serif"; g.fillText("2 + 3 = 5", 300, 130); g.fillText("H₂O", 760, 130); g.strokeStyle = "#f4f4ea"; g.lineWidth = 8; g.beginPath(); g.arc(300, 270, 60, 0, 7); g.stroke(); g.beginPath(); g.moveTo(600, 300); g.lineTo(700, 200); g.lineTo(800, 300); g.closePath(); g.stroke(); }
}));
export const setBoard = (w: BaseWorld, text: string) => { const m = w.mats.board as THREE.MeshLambertMaterial | undefined; if (m && m.userData.t !== text) { m.map = boardTex(text); m.userData.t = text; m.needsUpdate = true; } };

// ======================================================================================================
// THE AIRPLANE: cabin (aisle along z, camera looks toward -z) and the plane outside (a low-poly airliner)
// ======================================================================================================
export const CABIN = { seat: (row: number, side: -1 | 1, k: 0 | 1): V3 => [side * (0.55 + 0.5 * k), 0, -1.0 * row] };
export const cabin = (R: THREE.Group, b: Batch, w: BaseWorld, o: { X?: number; Z?: number } = {}) => {
  const X = o.X ?? 0, Z = o.Z ?? 0;
  const B = (x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, m: THREE.Material) => box(b, X + x0, y0, Z + z0, X + x1, y1, Z + z1, m);
  b.add(boxGeo(V(X - 1.8, -0.02, Z - 12), V(X + 1.8, 0, Z + 4)), col("#5a6a8a"));
  const aisle = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 16), new THREE.MeshLambertMaterial({ color: "#c84a5a" })); aisle.rotation.x = -Math.PI / 2; aisle.position.set(X, 0.005, Z - 4); aisle.receiveShadow = true; R.add(aisle);
  // fuselage walls: a vertical lower wall + a sloped upper panel on each side, ceiling
  const wall = col("#eef0f4");
  for (const s of [-1, 1]) {
    B(s * 1.75, 0, -12, s * 1.85, 1.3, 4, wall);
    const up = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.2, 16), wall); up.position.set(X + s * 1.55, 1.85, Z - 4); up.rotation.z = s * 0.35; up.castShadow = true; up.receiveShadow = true; R.add(up);
    // overhead bins
    const bin = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.45, 15.5), col("#f6f6f8")); bin.position.set(X + s * 1.2, 2.2, Z - 4); bin.castShadow = true; R.add(bin);
    const lip = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.04, 15.5), col("#9aa4b8")); lip.position.set(X + s * 0.82, 1.98, Z - 4); R.add(lip);
    for (let i = 0; i < 9; i++) {
      const z = -1.0 * i - 0.1;
      const wm = new THREE.MeshBasicMaterial({ map: skyWin(false) });
      const win = new THREE.Mesh(new THREE.CircleGeometry(0.17, 24), wm); win.scale.set(0.8, 1.15, 1); win.position.set(X + s * 1.74, 1.12, Z + z); win.rotation.y = -s * Math.PI / 2; win.layers.set(NOINK); R.add(win);
      if (i === 2 && s === 1) w.mats.cabinWin = wm;
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.03, 6, 24), col("#c8ccd6")); ring.scale.set(0.8, 1.15, 1); ring.position.set(X + s * 1.73, 1.12, Z + z); ring.rotation.y = -s * Math.PI / 2; R.add(ring);
    }
  }
  B(-1.3, 2.62, -12, 1.3, 2.7, 4, col("#f6f6f8"));
  for (let i = 0; i < 12; i++) { const l = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.1), glowMat("#fff6e0", 1.2)); l.rotation.x = Math.PI / 2; l.position.set(X, 2.61, Z - i * 1.2); l.layers.set(NOINK); R.add(l); }
  // seats: 2 + 2 per row
  for (let row = 0; row < 9; row++) for (const s of [-1, 1] as const) for (const k of [0, 1] as const) {
    const [sx, , sz] = CABIN.seat(row, s, k);
    B(sx - 0.22, 0.38, sz - 0.2, sx + 0.22, 0.52, sz + 0.22, col("#2f5aa8"));
    B(sx - 0.22, 0.52, sz + 0.16, sx + 0.22, 1.22, sz + 0.3, col("#2f5aa8"));
    B(sx - 0.16, 1.02, sz + 0.14, sx + 0.16, 1.2, sz + 0.16, col("#ffffff"));
    B(sx - 0.24, 0, sz - 0.15, sx + 0.24, 0.38, sz + 0.25, col("#3a3d47"));
    if (k === 0) B(sx - s * 0.25 - 0.03, 0.52, sz - 0.18, sx - s * 0.25 + 0.03, 0.66, sz + 0.25, col("#3a3d47"));
  }
};
/** the airliner (for the outside shots); returns the group so frame() can fly it */
export const airliner = (w: BaseWorld, name = "plane") => {
  const g = new THREE.Group(), white = col("#f6f6f4"), blue = col("#2f6fd0");
  const body = mesh(new THREE.CylinderGeometry(1.0, 1.0, 14, 20).rotateX(Math.PI / 2), white, [0, 0, 0]); g.add(body);
  const nose = mesh(new THREE.SphereGeometry(1.0, 20, 14, 0, Math.PI * 2, 0, Math.PI / 2).rotateX(-Math.PI / 2).scale(1, 1, 1.6), white, [0, 0, -7]); g.add(nose);
  const tail = mesh(new THREE.ConeGeometry(1.0, 3.2, 20).rotateX(Math.PI / 2), white, [0, 0.25, 8.6]); tail.scale.set(1, 0.75, 1); g.add(tail);
  const stripe = mesh(new THREE.CylinderGeometry(1.01, 1.01, 13.6, 20, 1, true, Math.PI * 0.4, Math.PI * 0.2).rotateX(Math.PI / 2), blue, [0, 0, 0]); g.add(stripe);
  for (const s of [-1, 1]) {
    const wing = mesh(new THREE.BoxGeometry(6.5, 0.18, 2.2), white, [s * 3.7, -0.35, 0.6]); wing.rotation.y = s * -0.35; g.add(wing);
    const eng = mesh(new THREE.CylinderGeometry(0.42, 0.42, 1.6, 16).rotateX(Math.PI / 2), col("#c8ccd6"), [s * 2.7, -0.85, -0.1]); g.add(eng);
    const st2 = mesh(new THREE.BoxGeometry(2.4, 0.12, 1.0), white, [s * 1.3, 0.4, 8.6]); st2.rotation.y = s * -0.4; g.add(st2);
  }
  const fin = mesh(new THREE.BoxGeometry(0.16, 2.6, 2.0), blue, [0, 1.6, 8.9]); fin.rotation.x = -0.45; g.add(fin);
  const winTex = ctex("planeWins", 1024, 64, (gg) => { gg.fillStyle = "#f6f6f4"; gg.fillRect(0, 0, 1024, 64); gg.fillStyle = "#2a3550"; for (let i = 0; i < 28; i++) { gg.beginPath(); gg.ellipse(40 + i * 34, 32, 9, 13, 0, 0, 7); gg.fill(); } });
  for (const s of [-1, 1]) { const wp = new THREE.Mesh(new THREE.PlaneGeometry(11, 0.5), new THREE.MeshBasicMaterial({ map: winTex })); wp.position.set(s * 1.005, 0.25, -0.5); wp.rotation.y = s * Math.PI / 2; wp.layers.set(NOINK); g.add(wp); }
  w.add(name, g);
  return g;
};

// ======================================================================================================
// THE PARK: grass, trees, path, benches, the ice-cream cart with its umbrella
// ======================================================================================================
export const PARK = { cart: [1.6, 0, -3.2] as V3, bench: [-1.6, 0, -2.6] as V3 };
export const park = (R: THREE.Group, b: Batch, w: BaseWorld, o: { X?: number; Z?: number } = {}) => {
  const X = o.X ?? 0, Z = o.Z ?? 0;
  const grassT = ctex("parkGrass", 512, 512, (g) => { g.fillStyle = "#7cc25a"; g.fillRect(0, 0, 512, 512); for (let i = 0; i < 400; i++) { g.fillStyle = i % 2 ? "#6ab24c" : "#8ad066"; g.fillRect(hh(i, 1) * 512, hh(i, 2) * 512, 3, 9); } });
  b.add(boxGeo(V(X - 60, -0.02, Z - 60), V(X + 60, 0, Z + 30)), lam("parkGrass", () => ({ map: rep(grassT, 30, 22) })));
  const path = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 60), new THREE.MeshLambertMaterial({ map: rep(ctex("parkPath", 256, 256, (g) => { g.fillStyle = "#e8d2a8"; g.fillRect(0, 0, 256, 256); for (let i = 0; i < 90; i++) { g.fillStyle = "#d4bc90"; g.beginPath(); g.arc(hh(i, 4) * 256, hh(i, 5) * 256, 4 + 6 * hh(i, 6), 0, 7); g.fill(); } }), 1, 20) }));
  path.rotation.x = -Math.PI / 2; path.rotation.z = 0.12; path.position.set(X, 0.004, Z - 10); path.receiveShadow = true; R.add(path);
  for (let i = 0; i < 22; i++) { const a = hh(i, 11) * Math.PI - Math.PI, d = 7 + 18 * hh(i, 12); tree(b, X + Math.cos(a) * d * 1.3, Z - 4 + Math.sin(a) * d, 1.2 + 0.8 * hh(i, 13), i + 3); }
  tree(b, X - 3.4, Z - 5.2, 1.6, 41); tree(b, X + 4.2, Z - 6.5, 1.8, 42);
  // bench
  const Bn = PARK.bench, wood = col("#b9794a"), iron = col("#3a3d47");
  box(b, X + Bn[0] - 0.8, 0.42, Z + Bn[2] - 0.2, X + Bn[0] + 0.8, 0.48, Z + Bn[2] + 0.2, wood);
  box(b, X + Bn[0] - 0.8, 0.55, Z + Bn[2] - 0.26, X + Bn[0] + 0.8, 0.85, Z + Bn[2] - 0.2, wood);
  for (const s of [-1, 1]) box(b, X + Bn[0] + s * 0.7 - 0.04, 0, Z + Bn[2] - 0.22, X + Bn[0] + s * 0.7 + 0.04, 0.85, Z + Bn[2] + 0.2, iron);
  // ice-cream cart: box on wheels, striped umbrella, sign
  const C = PARK.cart;
  box(b, X + C[0] - 0.75, 0.35, Z + C[2] - 0.4, X + C[0] + 0.75, 1.05, Z + C[2] + 0.4, col("#f4f1ea"));
  box(b, X + C[0] - 0.77, 0.6, Z + C[2] + 0.4, X + C[0] + 0.77, 0.8, Z + C[2] + 0.42, col("#ff7aa8"));
  for (const s of [-1, 1]) { const wh = mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.08, 18).rotateX(Math.PI / 2), col("#3a3d47"), [X + C[0] + s * 0.5, 0.22, Z + C[2] + 0.43]); R.add(wh); }
  cyl(b, X + C[0], 1.05, Z + C[2], 0.025, 0.025, 1.2, iron);
  const umb = new THREE.Group();
  for (let i = 0; i < 8; i++) { const seg = new THREE.Mesh(new THREE.ConeGeometry(1.1, 0.45, 8, 1, true, (i / 8) * Math.PI * 2, Math.PI / 4), lam("umb" + (i % 2), () => ({ color: i % 2 ? "#ffffff" : "#ff5a7a", side: THREE.DoubleSide }))); seg.castShadow = true; umb.add(seg); }
  umb.position.set(X + C[0], 2.42, Z + C[2]); R.add(umb);
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 0.34), new THREE.MeshBasicMaterial({ map: textTex("sorvetes", [{ s: "SORVETES", c: "#e2453c" }], "#fff6d8", 1024, 256, "#e2453c") })); sign.position.set(X + C[0], 0.9, Z + C[2] + 0.425); R.add(sign);
  for (let i = 0; i < 3; i++) { const sc = mesh(new THREE.SphereGeometry(0.11, 12, 10), col(["#ff9ab8", "#fff0c0", "#8a5a3c"][i]), [X + C[0] - 0.3 + 0.3 * i, 1.12, Z + C[2]]); R.add(sc); }
  void w;
};

// ======================================================================================================
// THE STUDIO: soft radial backdrop + floor, at any X
// ======================================================================================================
export const studio = (R: THREE.Group, b: Batch, X: number, c0 = "#fff4e4", c1 = "#f0d8b4", floor = "#ead8b6", Z = 0) => {
  const back = new THREE.Mesh(new THREE.PlaneGeometry(26, 16), new THREE.MeshBasicMaterial({ map: studioTex(c0 + c1, c0, c1) }));
  back.position.set(X, 6, Z - 4.5); back.layers.set(NOINK); R.add(back);
  b.add(boxGeo(V(X - 6, -0.01, Z - 4.5), V(X + 6, 0.0, Z + 14)), col(floor));
};
/** painted panel (cross-sections, signs): a textured plane facing +z */
export const panel = (R: THREE.Group, tex: THREE.Texture, at: V3, w: number, h: number, lit = false) => {
  const p = new THREE.Mesh(new THREE.PlaneGeometry(w, h), lit ? new THREE.MeshLambertMaterial({ map: tex, transparent: true }) : new THREE.MeshBasicMaterial({ map: tex, transparent: true }));
  p.position.set(...at); R.add(p); return p;
};
/** a cartoon brain: two smooth hemispheres with winding grooves (gyri) painted on, a centre fissure, a small cerebellum and
 *  a stem. The grooves are a painted texture (dark pink on white) times `hex`, so hl() still turns it yellow. */
const gyriF = (x: number, y: number, z: number) =>
  Math.sin(7 * x + 2.4 * Math.sin(5.5 * z + 2.2 * y)) + 0.9 * Math.sin(7.4 * z + 2.1 * Math.sin(4.7 * y + 3 * x)) + 0.8 * Math.sin(6 * y + 2.5 * Math.sin(5.2 * x - 3 * z));
const gyriTex = (side: number) => ctex("gyri" + side, 1024, 512, (g) => {
  const W = 1024, H = 512, img = g.createImageData(W, H);
  for (let py = 0; py < H; py++) for (let px = 0; px < W; px++) {
    const u = px / W, v = py / H, th = Math.PI * v, ph = 2 * Math.PI * u;
    const x = -Math.cos(ph) * Math.sin(th), y = Math.cos(th), z = Math.sin(ph) * Math.sin(th);
    const n = Math.abs(gyriF(x * side + 0.3, y, z)), k = Math.min(1, Math.max(0, (n - 0.16) / 0.12));  // 0 on the groove line, 1 off it
    const e = k * k * (3 - 2 * k), c = 0.66 + 0.34 * e, i = (py * W + px) * 4;
    img.data[i] = 255 * c; img.data[i + 1] = 255 * (0.8 + 0.2 * e) * c; img.data[i + 2] = 255 * (0.85 + 0.15 * e) * c; img.data[i + 3] = 255;
  }
  g.putImageData(img, 0, 0);
});
const lobeGeo = (side: number) => {
  const geo = new THREE.SphereGeometry(1, 72, 48), pos = geo.attributes.position, v = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    const f = gyriF(v.x * side + 0.3, v.y, v.z), bump = 1 + 0.025 * Math.sin(f);       // gentle swell between grooves
    pos.setXYZ(i, side * 0.38 + v.x * 0.64 * bump, v.y * (v.y < 0 ? 0.55 : 0.7) * bump, v.z * 0.98 * bump);
  }
  geo.computeVertexNormals(); return geo;
};
export const brain = (name: string, w: BaseWorld, at: V3, s = 1, hex = "#f4a0b4") => {
  const g = new THREE.Group(), inner = new THREE.Group(), base = own(w, name + "Mat", hex) as THREE.MeshLambertMaterial;
  inner.rotation.y = 1.0; g.add(inner);       // three-quarter profile by default: reads as a brain (lobes + cerebellum + stem)
  base.map = gyriTex(1); base.needsUpdate = true;
  const geo = lobeGeo(1);
  [1, -1].forEach((side) => { const lobe = new THREE.Mesh(geo, base); lobe.position.y = 0.35; lobe.scale.x = side; lobe.castShadow = true; inner.add(lobe); });   // right hemisphere mirrored
  const cer = new THREE.Mesh(new THREE.SphereGeometry(0.42, 40, 28), base); cer.scale.set(1.2, 0.58, 0.8); cer.position.set(0, -0.08, -0.7); inner.add(cer);
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.2, 0.62, 14), col("#e88aa0")); stem.position.set(0, -0.3, -0.18); stem.rotation.x = -0.25; inner.add(stem);
  g.position.set(...at); g.scale.setScalar(s); w.add(name, g);
  return g;
};
export type { V3 };
