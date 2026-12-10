// "O pão de pedra da dona Neide": the kitchen (fridge with two hinged doors and shelves, table, oven with a glowing
// window), the studio (the x-ray bread with water pockets, the starch chains and water drops, the bar chart, the
// dance floor with a disco ball); cast + 2D effects.
import * as THREE from "three";
import { Batch, boxGeo, V, lam } from "../bridge/build";
import { ctex, rep } from "../bridge/paint";
import { NOINK } from "../bridge/ink";
import { Pen, SKINS, Outfit } from "../bridge/toon";
import { BaseWorld, Stage, CamInfo, textTex, studioTex, glassMat, glowMat } from "../common/world";
import { director, steamD } from "../common/castkit";
import { V3, hh, lerp, clamp01 } from "../common/engine";
import { W, P, DX, SPOTS, rowsAt, waterIn, heatAt, barAt, lineAt, lowerDoor, upperDoor } from "./story";

const breadMesh = (s = 1, stale = false) => {
  const g = new THREE.Group();
  const b = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 14), lam(stale ? "breadStale" : "bread", () => ({ color: stale ? "#b88a4a" : "#d9963c" })));
  b.scale.set(0.16 * s, 0.075 * s, 0.085 * s); b.castShadow = true; g.add(b);
  for (let i = 0; i < 3; i++) { const c = new THREE.Mesh(new THREE.BoxGeometry(0.05 * s, 0.01 * s, 0.03 * s), lam("breadCut", () => ({ color: "#f4d8a0" }))); c.position.set((i - 1) * 0.08 * s, 0.07 * s, 0); c.rotation.y = 0.5; g.add(c); }
  return g;
};
const crumbTex = (wet: boolean) => ctex("crumb" + wet, 512, 512, (g) => {
  g.fillStyle = "#f4e2b8"; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 140; i++) { g.fillStyle = "rgba(200,160,100,.45)"; g.beginPath(); g.ellipse(hh(i, 1) * 512, hh(i, 2) * 512, 6 + 14 * hh(i, 3), 4 + 10 * hh(i, 4), hh(i, 5) * 3, 0, 7); g.fill(); }
  if (wet) for (let i = 0; i < 26; i++) { g.fillStyle = "#4aa8f0"; g.beginPath(); g.ellipse(60 + hh(i, 6) * 390, 80 + hh(i, 7) * 350, 10, 13, 0, 0, 7); g.fill(); g.fillStyle = "#ffffff"; g.beginPath(); g.arc(56 + hh(i, 6) * 390, 75 + hh(i, 7) * 350, 3, 0, 7); g.fill(); }
});

export const build = (R: THREE.Group, b: Batch, bn: Batch, w: BaseWorld) => {
  // ================= the kitchen =================
  const tiles = ctex("paoTiles", 512, 512, (g) => { for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { g.fillStyle = (x + y) % 2 ? "#efe6d2" : "#c98a6a"; g.fillRect(x * 64, y * 64, 64, 64); } });
  b.add(boxGeo(V(-4.5, -0.01, -4.2), V(4.5, 0, 4)), lam("paoFloor", () => ({ map: rep(tiles, 6, 6) })));
  b.add(boxGeo(V(-4.5, 0, -4.2), V(4.5, 3.2, -4.0)), lam("paoWall", () => ({ color: "#bfe0c8" })));
  for (const s of [-1, 1]) b.add(boxGeo(V(s * 4.4 - 0.1, 0, -4.2), V(s * 4.4 + 0.1, 3.2, 4)), lam("paoWallS", () => ({ color: "#a8d0b4" })));
  b.add(boxGeo(V(-4.5, 3.2, -4.2), V(4.5, 3.3, 4)), lam("kitCeil", () => ({ color: "#f6ecd8" })));
  const win = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 0.9), new THREE.MeshBasicMaterial({ color: "#9fd0f4" })); win.position.set(-0.3, 1.95, -3.98); win.layers.set(NOINK); R.add(win);
  b.add(boxGeo(V(-0.95, 1.47, -3.99), V(0.35, 1.52, -3.9)), lam("winFrame", () => ({ color: "#ffffff" })));
  // fridge: hollow body, shelves, two doors on hinges at the right edge
  const F0 = P.fridge, white = lam("fridge", () => ({ color: "#f6f6f2" })), inner = lam("fridgeIn", () => ({ color: "#dbe8f0" }));
  b.add(boxGeo(V(F0[0] - 0.42, 0, F0[2] - 0.35), V(F0[0] + 0.42, 1.9, F0[2] - 0.3)), inner);
  for (const s of [-1, 1]) b.add(boxGeo(V(F0[0] + s * 0.42 - 0.03, 0, F0[2] - 0.35), V(F0[0] + s * 0.42 + 0.03, 1.9, F0[2] + 0.3)), white);
  b.add(boxGeo(V(F0[0] - 0.42, 1.84, F0[2] - 0.35), V(F0[0] + 0.42, 1.9, F0[2] + 0.3)), white);
  b.add(boxGeo(V(F0[0] - 0.42, 0, F0[2] - 0.35), V(F0[0] + 0.42, 0.1, F0[2] + 0.3)), white);
  b.add(boxGeo(V(F0[0] - 0.42, 1.31, F0[2] - 0.35), V(F0[0] + 0.42, 1.36, F0[2] + 0.3)), white);
  for (const y of [0.5, 0.92]) b.add(boxGeo(V(F0[0] - 0.39, y, F0[2] - 0.3), V(F0[0] + 0.39, y + 0.015, F0[2] + 0.25)), glassMat("#eaf6ff", 0.5));
  const doorOf = (y0: number, y1: number) => {
    const d = new THREE.Group(); d.position.set(F0[0] + 0.42, (y0 + y1) / 2, F0[2] + 0.3);
    const m = new THREE.Mesh(new THREE.BoxGeometry(0.84, y1 - y0, 0.06), white); m.position.set(-0.42, 0, 0.03); m.castShadow = true; d.add(m);
    const h = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.25, 0.05), lam("handle", () => ({ color: "#9aa4b0" }))); h.position.set(-0.78, 0, 0.08); d.add(h);
    return d;
  };
  w.add("doorL", doorOf(0.02, 1.33)); w.add("doorU", doorOf(1.36, 1.9));
  const fb = breadMesh(); fb.position.set(F0[0], 0.97, F0[2] - 0.05); w.add("fridgeBread", fb);
  const fzb = breadMesh(); w.add("freezerBread", fzb);
  // the table with a cloth, a basket and bread
  const T0 = P.table;
  b.add(boxGeo(V(T0[0] - 0.85, 0.72, T0[2] - 0.5), V(T0[0] + 0.85, 0.77, T0[2] + 0.5)), lam("tableTop", () => ({ color: "#c98a4a" })));
  b.add(boxGeo(V(T0[0] - 0.8, 0.77, T0[2] - 0.45), V(T0[0] + 0.8, 0.775, T0[2] + 0.45)), lam("cloth", () => ({ color: "#e86a5a" })));
  for (const [x, z] of [[-0.75, -0.42], [0.75, -0.42], [-0.75, 0.42], [0.75, 0.42]]) b.add(boxGeo(V(T0[0] + x - 0.04, 0, T0[2] + z - 0.04), V(T0[0] + x + 0.04, 0.72, T0[2] + z + 0.04)), lam("tableLeg", () => ({ color: "#8a5a34" })));
  const tb = breadMesh(1.0, true); tb.position.set(T0[0] - 0.35, 0.86, T0[2] - 0.1); w.add("tableBread", tb);
  const plate = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.18, 0.02, 24), lam("plate", () => ({ color: "#f4f4ee" }))); plate.position.set(T0[0] + 0.2, 0.79, T0[2]); R.add(plate);
  // the oven: body, door window that glows when hot, bread inside
  const O0 = P.oven;
  b.add(boxGeo(V(O0[0] - 0.42, 0, O0[2] - 0.35), V(O0[0] + 0.42, 0.92, O0[2] + 0.32)), lam("ovenBody", () => ({ color: "#e8e4dc" })));
  b.add(boxGeo(V(O0[0] - 0.44, 0.92, O0[2] - 0.37), V(O0[0] + 0.44, 0.96, O0[2] + 0.34)), lam("ovenTop", () => ({ color: "#3a3d47" })));
  for (let i = 0; i < 4; i++) b.add(new THREE.CylinderGeometry(0.03, 0.03, 0.04, 12).rotateX(Math.PI / 2).translate(O0[0] - 0.3 + 0.2 * i, 0.84, O0[2] + 0.34), lam("ovenKnob", () => ({ color: "#3a3d47" })));
  const ow = new THREE.Mesh(new THREE.PlaneGeometry(0.6, 0.36), new THREE.MeshBasicMaterial({ color: "#2a2a30" })); ow.position.set(O0[0], 0.45, O0[2] + 0.325); w.add("ovenWin", ow); w.mats.ovenWin = ow.material as THREE.Material;
  // ================= the studio =================
  const st = new THREE.MeshBasicMaterial({ map: studioTex("pao", "#fff4e4", "#f0d8b4") });
  for (const X of [DX, DX + 10, DX + 20, DX + 30]) {
    const back = new THREE.Mesh(new THREE.PlaneGeometry(22, 14), st); back.position.set(X, 6, -4.5); back.layers.set(NOINK); R.add(back);
    b.add(boxGeo(V(X - 5, -0.01, -4.5), V(X + 5, 0.0, 14)), lam("studioFloorP", () => ({ color: "#ead8b6" })));
  }
  // x-ray bread: back crust shell + cut face showing water pockets
  const XB = P.xbread;
  const shell = new THREE.Mesh(new THREE.SphereGeometry(1, 40, 24, Math.PI, Math.PI), lam("bread", () => ({ color: "#d9963c" }))); shell.scale.set(0.95, 0.46, 0.5); shell.position.set(...XB); R.add(shell);
  const face = new THREE.Mesh(new THREE.CircleGeometry(1, 48), new THREE.MeshLambertMaterial({ map: crumbTex(true) })); face.scale.set(0.92, 0.43, 1); face.position.set(XB[0], XB[1], XB[2] + 0.001); R.add(face);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(1, 0.03, 8, 64), lam("crust", () => ({ color: "#a8642a" }))); rim.scale.set(0.94, 0.45, 1); rim.position.set(XB[0], XB[1], XB[2] + 0.01); R.add(rim);
  b.add(boxGeo(V(XB[0] - 1.15, 0, XB[2] - 0.6), V(XB[0] + 1.15, 0.08, XB[2] + 0.6)), lam("standP2", () => ({ color: "#c08a4a" })));
  // starch chains + water drops (positions set per frame)
  const chains = new THREE.Group(), bead = lam("starchBead", () => ({ color: "#f6e6b0" })), geo = new THREE.SphereGeometry(0.072, 12, 8);
  for (let c = 0; c < 10; c++) for (let k = 0; k < 14; k++) { const m = new THREE.Mesh(geo, bead); m.userData.ck = [c, k]; chains.add(m); }
  w.add("chains", chains);
  const drops = new THREE.Group(), dg = new THREE.SphereGeometry(0.07, 14, 10), dm = lam("waterDrop", () => ({ color: "#4aa8f0" }));
  for (let i = 0; i < 16; i++) { const m = new THREE.Mesh(dg, dm); m.userData.i = i; drops.add(m); }
  w.add("drops", drops);
  const glow = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 2.8), new THREE.MeshBasicMaterial({ color: new THREE.Color("#ff8a3a").multiplyScalar(1.1), transparent: true, opacity: 0, depthWrite: false }));
  glow.position.set(P.chains[0], P.chains[1], P.chains[2] - 0.4); glow.layers.set(NOINK); w.add("heat", glow);
  // bar chart
  const C0 = P.chart, cols = ["#d9963c", "#5aa8e8", "#c8e8ff"], labels = ["ARMÁRIO", "GELADEIRA", "FREEZER"];
  for (let k = 0; k < 3; k++) {
    const x = C0[0] - 1.1 + 1.1 * k;
    const bar = new THREE.Mesh(new THREE.BoxGeometry(0.7, 1, 0.5), lam("bar" + k, () => ({ color: cols[k] }))); bar.geometry.translate(0, 0.5, 0); bar.position.set(x, 0, C0[2]); w.add("bar" + k, bar);
    const lab = new THREE.Mesh(new THREE.PlaneGeometry(0.95, 0.24), new THREE.MeshBasicMaterial({ map: textTex("lab" + k, [{ s: labels[k], c: "#241726" }], "#ffffff", 1024, 256, "#241726") })); lab.position.set(x, 0.18, C0[2] + 0.35); R.add(lab);
  }
  b.add(boxGeo(V(C0[0] - 1.8, 0, C0[2] - 0.35), V(C0[0] + 1.8, 0.04, C0[2] + 0.3)), lam("chartBase", () => ({ color: "#3a3d47" })));
  // dance floor + disco ball
  const D0 = P.party;
  const floor = ctex("danceFloor", 512, 512, (g) => { const cs = ["#ff5a7a", "#ffd84a", "#5ec2e0", "#9a6aff", "#5ee08a"]; for (let y = 0; y < 6; y++) for (let x = 0; x < 6; x++) { g.fillStyle = cs[(x * 3 + y * 2) % 5]; g.fillRect(x * 85 + 2, y * 85 + 2, 81, 81); } });
  const df = new THREE.Mesh(new THREE.PlaneGeometry(6, 5), new THREE.MeshBasicMaterial({ map: floor })); df.rotation.x = -Math.PI / 2; df.position.set(D0[0], 0.01, D0[2] + 1.0); w.add("danceFloor", df); w.mats.danceFloor = df.material as THREE.Material;
  const ball = new THREE.Group();
  ball.add(new THREE.Mesh(new THREE.SphereGeometry(0.35, 24, 16), lam("disco", () => ({ color: "#c9ced6" }))));
  for (let i = 0; i < 40; i++) { const s = new THREE.Mesh(new THREE.PlaneGeometry(0.07, 0.07), glowMat("#ffffff", 1.5)); const th = hh(i, 1) * Math.PI * 2, ph = Math.acos(2 * hh(i, 2) - 1); s.position.set(0.36 * Math.sin(ph) * Math.cos(th), 0.36 * Math.cos(ph), 0.36 * Math.sin(ph) * Math.sin(th)); s.lookAt(s.position.clone().multiplyScalar(2)); ball.add(s); }
  ball.position.set(D0[0], 3.4, D0[2]); w.add("disco", ball);
  b.add(new THREE.CylinderGeometry(0.01, 0.01, 1.2, 6).translate(D0[0], 4.15, D0[2]), lam("string", () => ({ color: "#3a3d47" })));
  const ice = new THREE.Group();
  for (let i = 0; i < 6; i++) { const box = new THREE.Mesh(new THREE.BoxGeometry(0.75, 1.95, 0.6), glassMat("#cfeeff", 0.42)); box.renderOrder = 5; box.userData.i = i; ice.add(box); }
  w.add("ice", ice);
  void bn;
};

export const linePos = (i: number): V3 => [P.party[0] - 2.0 + 0.8 * i, 0, P.party[2] - 0.3];
export const dancePos = (i: number): V3 => [P.party[0] + SPOTS[i][0], 0, P.party[2] + 0.6 + SPOTS[i][2]];

export const frame = (id: number, t: number, w: BaseWorld) => {
  const o = w.obj;
  o.doorL.rotation.y = 1.7 * lowerDoor(id, t);
  o.doorU.rotation.y = 1.7 * upperDoor(id, t);
  o.fridgeBread.visible = id === 2 || (id === 1 && t > 1.4);
  o.freezerBread.visible = id === 15;
  const fz = clamp01((t - W.agora) / 1.0);
  o.freezerBread.position.set(P.fridge[0] - 0.1 + 0.1 * fz, 1.62, P.fridge[2] + 0.6 - 0.65 * fz);
  o.tableBread.visible = id === 4 || id === 3;
  // the bread knocks the table
  if (id === 4) {
    const k = Math.max(Math.exp(-((t - W.toc) ** 2) / 0.006), Math.exp(-((t - W.toc2) ** 2) / 0.006));
    o.tableBread.position.set(P.neto[0] + 0.3, 0.86 + 0.25 * (1 - k) * clamp01((t - W.bateu) * 3), P.table[2] - 0.15);
  } else o.tableBread.position.set(P.neide[0] + 0.25, 1.15, P.neide[2] + 0.25);
  ((w.mats.ovenWin as THREE.MeshBasicMaterial).color).set(id === 12 ? "#ff8a3a" : "#2a2a30").multiplyScalar(id === 12 ? 1.4 + 0.1 * Math.sin(t * 9) : 1);
  // starch chains
  const C = P.chains, rw = rowsAt(id, t), wi = waterIn(id, t), studioC = id === 6 || id === 7 || id === 13;
  o.chains.visible = studioC; o.drops.visible = studioC;
  o.chains.children.forEach((m) => {
    const [c, k] = m.userData.ck as [number, number];
    // spread: wavy chains filling the box; rows: straight, packed
    const sx = -1.1 + 0.17 * k, sy = -0.95 + 0.21 * c + 0.13 * Math.sin(k * 0.7 + c * 1.7 + t * 1.3), sz = 0.12 * Math.sin(k * 0.9 + c);
    const rx = -0.6 + 0.092 * k, ry = -0.5 + 0.11 * c, rz = 0;
    m.position.set(C[0] + lerp(sx, rx, rw), C[1] + lerp(sy, ry, rw), C[2] + lerp(sz, rz, rw));
  });
  o.drops.children.forEach((m) => {
    const i = m.userData.i as number;
    const inX = -1.1 + 2.2 * hh(i, 1), inY = -0.85 + 1.7 * hh(i, 2);
    const a = (i / 16) * Math.PI * 2, outX = 1.45 * Math.cos(a), outY = 1.1 * Math.sin(a) - 0.3 * (1 - wi) * hh(i, 3);
    m.position.set(C[0] + lerp(outX, inX, wi), C[1] + lerp(outY, inY, wi) + 0.03 * Math.sin(t * 3 + i), C[2] + 0.2);
    m.visible = id !== 6 || wi > 0.02 || t > W.assa;
  });
  const ht = heatAt(id, t);
  o.heat.visible = ht > 0.01; ((o.heat as THREE.Mesh).material as THREE.MeshBasicMaterial).opacity = 0.35 * ht;
  // chart
  for (let k = 0; k < 3; k++) o["bar" + k].scale.set(1, Math.max(0.02, (k === 0 ? 0.6 : k === 1 ? 1.8 : 0.06) * (id === 8 ? barAt(t, k) : 0)), 1);
  // party
  o.disco.rotation.y = t * 1.5;
  const party = id >= 9 && id <= 11;
  ((w.mats.danceFloor as THREE.MeshBasicMaterial).color).set(id === 9 ? "#ffffff" : id === 10 ? "#9a9aa8" : "#b8d8f0");
  o.ice.visible = id === 11;
  o.ice.children.forEach((bx) => { const p = linePos(bx.userData.i); bx.position.set(p[0], 0.98, p[2]); });
  void party;
};

// ---------------- cast ----------------
const NEIDE: Outfit = { jacket: "#c26a8a", pants: "#5a3a5a", boots: "#3a2a22", hat: "hair", hair: "#d8d8de", dress: "#d88aa8", skin: SKINS[2], glasses: 0 };
const NETO: Outfit = { jacket: "#5ec27a", pants: "#3f6fb5", boots: "#f4f1ea", hat: "hair", hair: "#2a1e18", skin: SKINS[2], build: "kid" };
const DANCERS: Outfit[] = [
  { jacket: "#e2453c", pants: "#2e3340", boots: "#241c18", hat: "hair", hair: "#2a1e18", skin: SKINS[3] },
  { jacket: "#f2c94a", pants: "#2e3340", boots: "#241c18", hat: "hair", hair: "#c0502a", dress: "#f2d46a", skin: SKINS[0] },
  { jacket: "#5ec27a", pants: "#2e3340", boots: "#241c18", hat: "cap", cap: "#3f6fb5", skin: SKINS[2] },
  { jacket: "#c59bff", pants: "#2e3340", boots: "#241c18", hat: "hair", hair: "#1a1410", dress: "#d8b0ff", skin: SKINS[1] },
  { jacket: "#f08a2c", pants: "#2e3340", boots: "#241c18", hat: "hair", hair: "#b8b8c0", skin: SKINS[2], moustache: "#d0d0d8" },
  { jacket: "#5ec2e0", pants: "#2e3340", boots: "#241c18", hat: "hair", hair: "#7a4a24", dress: "#8ad8f0", skin: SKINS[3] },
];
const breadD = (stone: boolean) => (p: Pen) => {
  p.ell(100, 100, 85, 42, stone ? "#a89a8a" : "#d9963c", 8);
  for (let i = 0; i < 3; i++) p.stroke([[60 + 35 * i, 80], [80 + 35 * i, 110]], 7, stone ? "#7a6e64" : "#f4d8a0");
};
const toastD = (p: Pen) => { p.poly([[30, 40], [170, 40], [175, 170], [25, 170]], "#c9782a", 8); p.poly([[45, 55], [155, 55], [158, 155], [42, 155]], "#e8a85a", 0); p.ell(100, 105, 30, 18, "#ffd84a", 0); };
const noteD = (k: number) => (p: Pen) => { p.ell(70, 150, 32, 24, "#241726", 0); p.stroke([[100, 150], [100, 30], [150, 50]], 12); if (k % 2) p.stroke([[100, 70], [150, 90]], 10); };
const snowD = (p: Pen) => { p.stroke([[100, 30], [100, 170]], 14, "#ffffff"); p.stroke([[40, 65], [160, 135]], 14, "#ffffff"); p.stroke([[160, 65], [40, 135]], 14, "#ffffff"); };
const bulbD = (p: Pen) => { p.ell(100, 85, 60, 62, "#fff3a8", 9); p.poly([[75, 140], [125, 140], [120, 180], [80, 180]], "#c9ced6", 8); };
const heatWaveD = (p: Pen) => { const g = p.g; g.save(); g.globalAlpha = 0.6; for (let i = 0; i < 3; i++) p.stroke([[50 + 50 * i, 190], [70 + 50 * i, 140], [40 + 50 * i, 90], [65 + 50 * i, 30]], 9, "#ff9f43"); g.restore(); };

export const stage = (id: number, t: number, cam: CamInfo): Stage => {
  const { out, put, fx, burst } = director(t, cam);
  const neide = (fo: Parameters<typeof put>[2], at: V3 = P.neide) => put({ i: 1, o: NEIDE }, at, fo);
  const neto = (fo: Parameters<typeof put>[2]) => put({ i: 2, o: NETO }, P.neto, fo, 0.82);
  switch (id) {
    case 1: neide({ expr: "smile", look: 0.6, wave: 0.6 }, [1.0, 0, -2.6]); if (t < 1.4) fx("bread", breadD(false), [1.35, 1.15, -2.4], 0.3, 0.16); break;
    case 2: for (let i = 0; i < 5; i++) fx("snow", snowD, [P.fridge[0] - 0.3 + 0.15 * i, 1.12 + 0.08 * Math.sin(t * 2 + i), P.fridge[2] + 0.05], 0.06, 0.06); break;
    case 3: neide({ expr: t > W.pedra - 0.2 ? "shock" : "neutral", look: 0.2, wave: 0.7 }); break;
    case 4: {
      neto({ expr: t > W.toc ? "grin" : "smile", wave: 0.9, look: 0.5 });
      neide({ expr: "nervous", look: -0.5 });
      burst(W.toc, [P.neto[0] + 0.3, 0.82, P.table[2] - 0.05], 0.4, "#ffffff");
      burst(W.toc2, [P.neto[0] + 0.3, 0.82, P.table[2] - 0.05], 0.4, "#ffffff");
      break;
    }
    case 6: {
      const ht = heatAt(6, t);
      if (ht > 0.2) for (let i = 0; i < 4; i++) fx("heatw", heatWaveD, [P.chains[0] - 1.2 + 0.8 * i, P.chains[1] - 1.2 + 0.1 * Math.sin(t * 3 + i), P.chains[2] + 0.4], 0.3, 0.35);
      break;
    }
    case 9: case 10: case 11: {
      const ln = id === 9 ? 0 : id === 10 ? lineAt(t) : 1;
      DANCERS.forEach((o, i) => {
        const a = dancePos(i), b = linePos(i), p: V3 = [lerp(a[0], b[0], ln), 0, lerp(a[2], b[2], ln)];
        const dancing = id === 9, running = id === 10 && ln > 0.05 && ln < 0.95;
        put({ i: 5 + i, o }, [p[0], dancing ? 0.06 * Math.abs(Math.sin(t * 6 + i)) : 0, p[2]], {
          expr: id === 11 ? "shock" : dancing ? (i % 2 ? "laugh" : "grin") : running ? "nervous" : "neutral",
          wave: dancing ? 0.5 + 0.5 * Math.sin(t * 6 + i * 1.3) : 0, tilt: dancing ? 8 * Math.sin(t * 6 + i) : 0,
          mode: running ? "stroll" : "stand", phase: (t * 2.2 + i * 0.3) % 1,
        });
      });
      if (id === 9) for (let i = 0; i < 6; i++) { const u = (t * 0.5 + i / 6) % 1; fx("note" + (i % 2), noteD(i), [P.party[0] - 2.4 + 0.9 * i, 1.8 + 1.4 * u, P.party[2] + 0.5], 0.2, 0.2); }
      if (id === 11) for (let i = 0; i < 10; i++) fx("snow", snowD, [P.party[0] - 2.6 + 0.58 * i, 2.3 + 0.3 * Math.sin(t * 1.4 + i * 2), P.party[2] + 0.3], 0.08, 0.08);
      break;
    }
    case 12: {
      fx("bread", breadD(false), [P.oven[0], 0.43, P.oven[2] + 0.345], 0.32, 0.17);
      for (let i = 0; i < 3; i++) { const u = (t * 0.8 + i / 3) % 1; fx("steam" + i, steamD(i), [P.oven[0] - 0.2 + 0.2 * i, 1.0 + 0.6 * u, P.oven[2] + 0.1], 0.15 + 0.15 * u, 0.12 + 0.12 * u, { soft: true }); }
      break;
    }
    case 13: {
      const ht = heatAt(13, t);
      if (ht > 0.2) for (let i = 0; i < 4; i++) fx("heatw", heatWaveD, [P.chains[0] - 1.2 + 0.8 * i, P.chains[1] - 1.2 + 0.1 * Math.sin(t * 3 + i), P.chains[2] + 0.4], 0.3, 0.35);
      break;
    }
    case 14: {
      neide({ expr: t > W.aprendeu - 0.1 ? "grin" : "neutral", look: 0.3, wave: 0.6 });
      if (t > W.aprendeu - 0.1) fx("bulb", bulbD, [P.neide[0] + 0.05, 2.15 + 0.03 * Math.sin(t * 6), P.neide[2] + 0.1], 0.3, 0.3);
      break;
    }
    case 15: neide({ expr: "smile", look: 0.6, wave: 0.7 }, [0.75, 0, -2.9]); break;
    case 16: {
      neto({ expr: "laugh", wave: 0.8, look: 0.4 });
      neide({ expr: "grin", look: -0.4, wave: 0.5 });
      for (let i = 0; i < 3; i++) fx("toast", toastD, [P.table[0] - 0.3 + 0.3 * i, 0.83, P.table[2] + 0.05 * (i % 2)], 0.2, 0.2, { flat: true, rot: i });
      fx("toastH", toastD, [P.neto[0] + 0.28, 1.0 + 0.04 * Math.sin(t * 5), P.neto[2] + 0.3], 0.18, 0.18);
      break;
    }
  }
  return out;
};
export type { V3 };
