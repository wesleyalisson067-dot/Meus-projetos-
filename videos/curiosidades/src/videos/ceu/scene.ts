// "O céu laranja da Lia": the art classroom (blackboard, desks, the easel whose painting changes), the studio (sun +
// prism, air molecules with red/blue photons, a pinball table), the meadow under the open sky, the Earth + atmosphere
// diagram, and Mars (caramel sky, blue sunset, a rover); cast + 2D effects.
import * as THREE from "three";
import { Batch, boxGeo, V, lam, prop } from "../bridge/build";
import { ctex } from "../bridge/paint";
import { NOINK } from "../bridge/ink";
import { Pen, SKINS, Outfit } from "../bridge/toon";
import { BaseWorld, Stage, CamInfo, textTex, studioTex, glassMat, glowMat } from "../common/world";
import { director } from "../common/castkit";
import { V3, hh, lerp, clamp01 } from "../common/engine";
import { W, P, DX, RE, RA, paintingAt, brushAt, scatterOn, SUN_NOON, SUN_LOW } from "./story";

const paintTex = (mars: boolean) => ctex("painting" + mars, 512, 640, (g) => {
  // sky gradient + sun + hills, on white paper with a margin
  g.fillStyle = "#fbf8f0"; g.fillRect(0, 0, 512, 640);
  const gr = g.createLinearGradient(0, 30, 0, 420);
  if (mars) { gr.addColorStop(0, "#d8a878"); gr.addColorStop(1, "#c08860"); } else { gr.addColorStop(0, "#ff8a3a"); gr.addColorStop(1, "#ffcf5a"); }
  g.fillStyle = gr; g.fillRect(30, 30, 452, 400);
  if (mars) { const s = g.createRadialGradient(256, 400, 10, 256, 400, 140); s.addColorStop(0, "#ffffff"); s.addColorStop(0.15, "#bfe0ff"); s.addColorStop(0.6, "rgba(90,150,230,.6)"); s.addColorStop(1, "rgba(90,150,230,0)"); g.fillStyle = s; g.fillRect(30, 260, 452, 170); }
  else { g.fillStyle = "#ffe25a"; g.beginPath(); g.arc(256, 390, 70, 0, 7); g.fill(); }
  g.fillStyle = mars ? "#a8502a" : "#5a8a3a"; g.beginPath(); g.moveTo(30, 610); g.lineTo(30, 420); g.quadraticCurveTo(160, 360, 280, 430); g.quadraticCurveTo(400, 380, 482, 420); g.lineTo(482, 610); g.fill();
  g.strokeStyle = "#241726"; g.lineWidth = 6; g.strokeRect(30, 30, 452, 580);
});

export const build = (R: THREE.Group, b: Batch, bn: Batch, w: BaseWorld) => {
  // ================= the classroom =================
  b.add(boxGeo(V(-4.5, -0.01, -4.2), V(4.5, 0, 4)), lam("classFloor", () => ({ color: "#c9a06a" })));
  b.add(boxGeo(V(-4.5, 0, -4.2), V(4.5, 3.2, -4.0)), lam("classWall", () => ({ color: "#f2e2b8" })));
  for (const s of [-1, 1]) b.add(boxGeo(V(s * 4.4 - 0.1, 0, -4.2), V(s * 4.4 + 0.1, 3.2, 4)), lam("classWallS", () => ({ color: "#e8d4a4" })));
  b.add(boxGeo(V(-4.5, 3.2, -4.2), V(4.5, 3.3, 4)), lam("classCeil", () => ({ color: "#f8f0dc" })));
  b.add(boxGeo(V(-2.4, 1.0, -3.99), V(1.4, 2.4, -3.93)), lam("board", () => ({ color: "#2f5a46" })));
  b.add(boxGeo(V(-2.5, 0.95, -3.99), V(1.5, 1.0, -3.85)), lam("boardTray", () => ({ color: "#a8754a" })));
  const art = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 0.45), new THREE.MeshBasicMaterial({ map: textTex("aulaArtes", [{ s: "AULA DE ARTES", c: "#ffffff" }], "#2f5a46", 1024, 288, null) }));
  art.position.set(-0.5, 2.05, -3.92); R.add(art);
  // drawings pinned on the wall
  for (let i = 0; i < 4; i++) { const d = new THREE.Mesh(new THREE.PlaneGeometry(0.45, 0.55), new THREE.MeshBasicMaterial({ map: paintTex(false) })); d.position.set(2.0 + 0.55 * i, 1.8 + 0.08 * (i % 2), -3.98); d.rotation.z = (hh(i, 1) - 0.5) * 0.12; R.add(d); }
  // desks
  for (const [x, z] of [[-2.6, -1.2], [2.4, -1.4], [-2.8, 0.6], [2.6, 0.5]]) {
    b.add(boxGeo(V(x - 0.5, 0.68, z - 0.35), V(x + 0.5, 0.72, z + 0.35)), lam("desk", () => ({ color: "#d9a86a" })));
    for (const [dx, dz] of [[-0.45, -0.3], [0.45, -0.3], [-0.45, 0.3], [0.45, 0.3]]) b.add(boxGeo(V(x + dx - 0.03, 0, z + dz - 0.03), V(x + dx + 0.03, 0.68, z + dz + 0.03)), lam("deskLeg", () => ({ color: "#5a6478" })));
  }
  // the easel + painting (two canvases, one shown)
  const E0 = P.easel, wood = lam("easel", () => ({ color: "#a8703c" }));
  for (const s of [-1, 1]) { const leg = new THREE.Mesh(new THREE.BoxGeometry(0.05, 1.8, 0.05), wood); leg.position.set(E0[0] + s * 0.32, 0.88, E0[2]); leg.rotation.z = -s * 0.12; R.add(leg); }
  const back = new THREE.Mesh(new THREE.BoxGeometry(0.05, 1.7, 0.05), wood); back.position.set(E0[0], 0.82, E0[2] - 0.35); back.rotation.x = 0.25; R.add(back);
  b.add(boxGeo(V(E0[0] - 0.4, 0.85, E0[2] - 0.02), V(E0[0] + 0.4, 0.9, E0[2] + 0.1)), wood);
  for (const m of [false, true]) { const c = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 0.875), new THREE.MeshBasicMaterial({ map: paintTex(m) })); c.position.set(E0[0], 1.33, E0[2] + 0.05); c.rotation.x = -0.06; w.add(m ? "paintMars" : "paintOrange", c); }
  const blank = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 0.875), new THREE.MeshBasicMaterial({ color: "#fbf8f0" })); blank.position.set(E0[0], 1.33, E0[2] + 0.052); blank.rotation.x = -0.06; w.add("blank", blank);
  // ================= the studio =================
  const st = new THREE.MeshBasicMaterial({ map: studioTex("ceu", "#1e2a4a", "#0e1430") });
  for (const X of [DX, DX + 10, DX + 20, DX + 50]) {
    const bk = new THREE.Mesh(new THREE.PlaneGeometry(26, 16), st); bk.position.set(X, 6, -5.5); bk.layers.set(NOINK); R.add(bk);
    b.add(boxGeo(V(X - 6, -0.01, -5.5), V(X + 6, 0.0, 14)), lam("studioFloorDark", () => ({ color: "#2a3458" })));
  }
  // sun + prism
  const s1 = new THREE.Mesh(new THREE.SphereGeometry(0.42, 24, 16), glowMat("#fff2c4", 2.0)); s1.position.set(...P.sun1); R.add(s1);
  const prism = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.8, 3), glassMat("#e8f4ff", 0.4)); prism.rotation.set(Math.PI / 2, 0, 0); prism.position.set(...P.prism); prism.renderOrder = 4; R.add(prism);
  const pe = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.CylinderGeometry(0.42, 0.42, 0.8, 3)), new THREE.LineBasicMaterial({ color: "#bfe0ff" })); pe.rotation.copy(prism.rotation); pe.position.copy(prism.position); R.add(pe);
  b.add(boxGeo(V(P.prism[0] - 0.05, 0, P.prism[2] - 0.05), V(P.prism[0] + 0.05, P.prism[1] - 0.36, P.prism[2] + 0.05)), lam("prismStand", () => ({ color: "#5a6478" })));
  // air molecules (pairs) + photons
  const A = P.air, mols = new THREE.Group(), mg = new THREE.SphereGeometry(0.07, 12, 8), mm = lam("airMol", () => ({ color: "#c8d8f0" }));
  for (let i = 0; i < 46; i++) {
    const g = new THREE.Group();
    for (const s of [-1, 1]) { const m = new THREE.Mesh(mg, mm); m.position.x = s * 0.065; g.add(m); }
    g.position.set(A[0] + (hh(i, 1) - 0.5) * 3.6, A[1] + (hh(i, 2) - 0.5) * 2.8, A[2] + (hh(i, 3) - 0.5) * 1.0); g.rotation.set(hh(i, 4) * 3, hh(i, 5) * 3, hh(i, 6) * 3); g.userData.i = i; mols.add(g);
  }
  w.add("mols", mols);
  const photons = new THREE.Group();
  for (let i = 0; i < 18; i++) { const red = i < 6; const m = new THREE.Mesh(new THREE.SphereGeometry(red ? 0.09 : 0.065, 14, 10), glowMat(red ? "#ff4a3a" : "#4a9aff", 1.8)); m.userData = { i, red }; photons.add(m); }
  photons.traverse((o) => o.layers.set(NOINK));
  w.add("photons", photons);
  // pinball table
  const PB = P.pin, tbl = new THREE.Group();
  const top = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.06, 3.4), lam("pinTop", () => ({ color: "#3a2a7a" }))); tbl.add(top);
  for (const s of [-1, 1]) { const rail = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.18, 3.4), lam("pinRail", () => ({ color: "#c2453c" }))); rail.position.set(s * 1.1, 0.1, 0); tbl.add(rail); }
  const railT = new THREE.Mesh(new THREE.BoxGeometry(2.28, 0.18, 0.08), lam("pinRail", () => ({ color: "#c2453c" }))); railT.position.set(0, 0.1, -1.7); tbl.add(railT);
  const cols = ["#ff5a7a", "#ffd84a", "#5ee08a", "#5ec2e0", "#ff9f43", "#c59bff", "#ff5a7a"];
  [[-0.5, -0.9], [0.5, -0.9], [0, -0.4], [-0.6, 0.1], [0.6, 0.1], [0, 0.55], [-0.3, -1.3]].forEach(([x, z], i) => { const bm = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.14, 20), glowMat(cols[i], 1.3)); bm.position.set(x, 0.1, z); tbl.add(bm); });
  for (const s of [-1, 1]) { const fl = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.06, 0.08), lam("flipper", () => ({ color: "#f4f4ee" }))); fl.position.set(s * 0.35, 0.08, 1.35); fl.rotation.y = s * 0.35; tbl.add(fl); }
  tbl.rotation.x = 0.18; tbl.position.set(PB[0], 0.75, PB[2] - 0.3); w.add("pinTable", tbl);
  b.add(boxGeo(V(PB[0] - 1.0, 0, PB[2] - 1.6), V(PB[0] + 1.0, 0.62, PB[2] + 1.0)), lam("pinBody", () => ({ color: "#1e1a3a" })));
  const balls = new THREE.Group();
  for (let i = 0; i < 16; i++) { const red = i < 3; const m = new THREE.Mesh(new THREE.SphereGeometry(red ? 0.13 : 0.06, 16, 10), glowMat(red ? "#ff4a3a" : "#4a9aff", 1.4)); m.userData = { i, red }; balls.add(m); }
  tbl.add(balls); w.obj.balls = balls;
  // ================= the meadow (open sky) =================
  const M0 = P.meadow, MW = new THREE.Group(); w.add("meadowWorld", MW);
  const grass = new THREE.Mesh(new THREE.PlaneGeometry(800, 800), lam("meadowG", () => ({ color: "#7cb552" }))); grass.rotation.x = -Math.PI / 2; grass.position.set(M0[0], -0.01, M0[2] - 300); MW.add(grass);
  for (let i = 0; i < 12; i++) { const h = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), lam("meadowHill", () => ({ color: "#6aa858" }))); h.scale.set(40 + 30 * hh(i, 1), 8 + 10 * hh(i, 2), 30); h.position.set(M0[0] - 200 + 40 * i, -0.5, M0[2] - 140 - 40 * hh(i, 3)); MW.add(h); }
  for (let i = 0; i < 10; i++) prop(b, {}, "tree_default", M0[0] - 14 + 3 * i + 2 * hh(i, 4), 0, M0[2] - 10 - 8 * hh(i, 5), 4 + 2 * hh(i, 6));
  const sunset = new THREE.Mesh(new THREE.CircleGeometry(9, 32), glowMat("#ffd27a", 1.6)); sunset.position.set(M0[0] - 30, 7, M0[2] - 250); sunset.layers.set(NOINK); w.add("sunset", sunset);
  // ================= the Earth diagram =================
  const E = P.earth;
  const atmo = new THREE.Mesh(new THREE.CircleGeometry(RA, 96), new THREE.MeshBasicMaterial({ color: "#4a8adc", transparent: true, opacity: 0.35, depthWrite: false })); atmo.position.set(E[0], E[1], E[2] - 0.05); atmo.layers.set(NOINK); R.add(atmo);
  const earth = new THREE.Mesh(new THREE.CircleGeometry(RE, 96), new THREE.MeshBasicMaterial({ map: ctex("earthDisc", 512, 512, (g) => {
    g.fillStyle = "#2f6fb5"; g.beginPath(); g.arc(256, 256, 256, 0, 7); g.fill();
    g.fillStyle = "#5fa83e"; for (let i = 0; i < 9; i++) { g.beginPath(); g.ellipse(100 + hh(i, 1) * 320, 80 + hh(i, 2) * 360, 40 + 50 * hh(i, 3), 25 + 40 * hh(i, 4), hh(i, 5) * 3, 0, 7); g.fill(); }
  }) })); earth.position.set(E[0], E[1], E[2]); R.add(earth);
  const er = new THREE.Mesh(new THREE.TorusGeometry(RE, 0.025, 6, 128), lam("earthRim", () => ({ color: "#241726" }))); er.position.set(E[0], E[1], E[2] + 0.01); R.add(er);
  const ar = new THREE.Mesh(new THREE.TorusGeometry(RA, 0.012, 6, 128), new THREE.MeshBasicMaterial({ color: "#8fc4ff" })); ar.position.set(E[0], E[1], E[2] - 0.04); R.add(ar);
  for (const [p, key] of [[SUN_NOON, "sunNoon"], [SUN_LOW, "sunLow"]] as [V3, string][]) { const s = new THREE.Mesh(new THREE.SphereGeometry(0.3, 24, 16), glowMat(key === "sunLow" ? "#ff9a4a" : "#fff2c4", 1.9)); s.position.set(...p); w.add(key, s); }
  // ================= Mars =================
  const M = P.mars, RW = new THREE.Group(); w.add("marsWorld", RW);
  const sand = new THREE.Mesh(new THREE.PlaneGeometry(900, 900), lam("marsSand", () => ({ color: "#b8603a" }))); sand.rotation.x = -Math.PI / 2; sand.position.set(M[0], -0.01, M[2] - 300); RW.add(sand);
  for (let i = 0; i < 10; i++) { const h = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), lam("marsHill", () => ({ color: "#a8542e" }))); h.scale.set(50 + 30 * hh(i, 1), 10 + 14 * hh(i, 2), 30); h.position.set(M[0] - 220 + 48 * i, -0.5, M[2] - 160 - 40 * hh(i, 3)); RW.add(h); }
  for (let i = 0; i < 24; i++) { const r = new THREE.Mesh(new THREE.DodecahedronGeometry(0.2 + 0.5 * hh(i, 4)), lam("marsRock", () => ({ color: "#8a4428" }))); r.position.set(M[0] - 8 + 16 * hh(i, 5), 0.05, M[2] - 2 - 20 * hh(i, 6)); r.rotation.set(hh(i, 7) * 3, hh(i, 8) * 3, 0); R.add(r); }
  const msun = new THREE.Mesh(new THREE.CircleGeometry(1.1, 32), glowMat("#f4fbff", 1.5)); msun.position.set(M[0] - 5, 4.6, M[2] - 110); msun.layers.set(NOINK); RW.add(msun);
  const halo = new THREE.Mesh(new THREE.CircleGeometry(12, 48), new THREE.MeshBasicMaterial({ map: ctex("blueHalo", 256, 256, (g) => { const s = g.createRadialGradient(128, 128, 4, 128, 128, 128); s.addColorStop(0, "rgba(220,240,255,1)"); s.addColorStop(0.2, "rgba(120,180,250,.85)"); s.addColorStop(1, "rgba(80,140,230,0)"); g.fillStyle = s; g.fillRect(0, 0, 256, 256); }), transparent: true, depthWrite: false }));
  halo.position.set(M[0] - 5, 4.6, M[2] - 111); halo.layers.set(NOINK); RW.add(halo);
  // a little rover
  const rv = new THREE.Group(), grey = lam("rover", () => ({ color: "#e8e4dc" })), dark = lam("roverDark", () => ({ color: "#3a3d47" }));
  const body = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.35, 0.8), grey); body.position.y = 0.6; rv.add(body);
  for (const x of [-0.5, 0, 0.5]) for (const z of [-0.45, 0.45]) { const wh = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.14, 16), dark); wh.rotation.x = Math.PI / 2; wh.position.set(x, 0.18, z); rv.add(wh); }
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.7, 8), grey); mast.position.set(0.4, 1.1, 0); rv.add(mast);
  const headM = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.14, 0.18), grey); headM.position.set(0.4, 1.5, 0); rv.add(headM);
  const panel = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.04, 0.9), lam("roverPanel", () => ({ color: "#3a5f9a" }))); panel.position.set(-0.1, 0.82, 0); rv.add(panel);
  rv.position.set(M[0] + 1.2, 0, M[2] - 2.5); rv.rotation.y = 0.6; w.add("rover", rv);
  void bn;
};

const tri = (x: number) => { const u = ((x % 2) + 2) % 2; return u < 1 ? u : 2 - u; };
export const frame = (id: number, t: number, w: BaseWorld) => {
  const o = w.obj;
  const mars = paintingAt(id) === 1;
  o.paintMars.visible = mars; o.paintOrange.visible = !mars;
  o.blank.visible = id === 1 && brushAt(t) < 0.98;
  if (id === 1) o.blank.scale.set(1, 1 - brushAt(t), 1), o.blank.position.y = 1.33 - 0.4375 * brushAt(t);
  // photons
  const A = P.air, sc = scatterOn(id, t);
  o.photons.visible = id === 4 || id === 5 || id === 6;
  o.photons.children.forEach((m) => {
    const { i, red } = m.userData as { i: number; red: boolean };
    const sp = red ? 0.42 : 0.42, ph = hh(i, 1), u = (t * sp + ph) % 1, cyc = Math.floor(t * sp + ph);
    const y0 = A[1] + (hh(i, 2) - 0.5) * 2.2, x0 = A[0] - 2.2, x1 = A[0] + 2.2;
    if (red || sc < 0.5 || u < 0.42) m.position.set(lerp(x0, x1, u), y0 + 0.03 * Math.sin(t * 7 + i), A[2] + 0.4);
    else { const a = hh(i * 13 + cyc, 7) * Math.PI * 2, k = (u - 0.42) * 4.4, hx = lerp(x0, x1, 0.42); m.position.set(hx + k * Math.cos(a), y0 + k * Math.sin(a), A[2] + 0.4 + 0.5 * k * Math.sin(a * 1.7)); }
    if (id === 4) m.visible = false;
  });
  o.mols.children.forEach((g) => { const i = g.userData.i; g.rotation.y = hh(i, 5) * 3 + t * (0.5 + hh(i, 6)); });
  // pinball balls: small blue ones bounce everywhere, big red ones roll straight
  o.balls.children.forEach((m) => {
    const { i, red } = m.userData as { i: number; red: boolean };
    if (red) { const u = (t * 0.25 + i / 3) % 1; m.position.set(-0.6 + 0.6 * i, 0.16, -1.5 + 3.0 * u); }
    else { const vx = 0.8 + 1.2 * hh(i, 1), vz = 0.9 + 1.3 * hh(i, 2); m.position.set(-1.0 + 2.0 * tri(hh(i, 3) * 2 + t * vx), 0.1, -1.6 + 3.1 * tri(hh(i, 4) * 2 + t * vz)); }
  });
  o.sunset.visible = id === 11;
  o.meadowWorld.visible = id === 8 || id === 11; o.marsWorld.visible = id === 14;
  o.sunNoon.visible = id === 9; o.sunLow.visible = id === 9 || id === 10;
  o.rover.visible = id === 14;
  void clamp01;
};

// ---------------- cast ----------------
const LIA: Outfit = { jacket: "#ff8a3a", pants: "#3f6fb5", boots: "#f4f1ea", hat: "hair", hair: "#3a2418", dress: "#ffa65a", skin: SKINS[3], build: "kid" };
const PROF: Outfit = { jacket: "#3f8a6a", pants: "#2e3340", boots: "#3a2a22", hat: "hair", hair: "#c0502a", dress: "#5aa88a", skin: SKINS[0], glasses: 0 };
const dotD = (p: Pen) => { p.ell(100, 100, 70, 70, "#4a9aff", 8); };
const scoreD = (p: Pen) => { p.ell(100, 100, 85, 85, "#ffffff", 9); const g = p.g; g.fillStyle = "#c2453c"; g.font = "900 100px 'DejaVu Sans', sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("10", 100, 104); };
const brushD = (p: Pen) => { p.stroke([[30, 170], [150, 50]], 12, "#a8703c"); p.poly([[140, 40], [175, 25], [165, 60]], "#ff8a3a", 6); };
const handPaintD = (p: Pen) => { p.poly([[20, 20], [180, 20], [180, 210], [20, 210]], "#fbf8f0", 7); p.poly([[30, 30], [170, 30], [170, 140], [30, 140]], "#d8a878", 0); p.ell(100, 128, 40, 14, "#9ac8ff", 0); p.poly([[30, 140], [170, 140], [170, 200], [30, 200]], "#a8502a", 0); };

export const stage = (id: number, t: number, cam: CamInfo): Stage => {
  const { out, put, fx } = director(t, cam);
  const lia = (fo: Parameters<typeof put>[2], at: V3 = P.lia) => put({ i: 1, o: LIA }, at, fo, 0.82);
  const prof = (fo: Parameters<typeof put>[2], at: V3 = P.teacher) => put({ i: 2, o: PROF }, at, fo);
  switch (id) {
    case 1: lia({ expr: "smile", wave: 0.6 + 0.2 * Math.sin(t * 8), look: -0.6 }); fx("brush", brushD, [P.lia[0] - 0.22 + 0.05 * Math.sin(t * 8), 1.2 + 0.05 * Math.cos(t * 8), P.lia[2] + 0.2], 0.2, 0.2); break;
    case 2: prof({ expr: t > W.errado - 0.1 ? "angry_talk" : "stern", wave: 0.8, look: 0.6 }); lia({ expr: "nervous", look: -0.6 }); break;
    case 3: lia({ expr: t > W.depende - 0.1 ? "smile_closed" : "neutral", look: 0.3, tilt: 4 }); break;
    case 8: put({ i: 1, o: LIA }, P.meadow, { expr: "smile", look: 0.2, headTilt: -10 }, 0.82); break;
    case 9: put({ i: 1, o: LIA }, [P.earth[0], P.earth[1] + RE, P.earth[2] + 0.1], { expr: "smile", look: 0.4 }, 0.3, false); break;
    case 10: {
      // blue light peeling off the long path, puff by puff
      if (t > W.azul4 - 0.3) for (let i = 0; i < 8; i++) { const u = (t * 0.6 + i / 8) % 1, k = i / 8; const x = lerp(SUN_LOW[0], P.earth[0] + 0.3, k), y = SUN_LOW[1] + 0.02; fx("bdot", dotD, [x + 0.1 * u, y + 0.9 * u, P.earth[2] + 0.2], 0.12, 0.12); }
      put({ i: 1, o: LIA }, [P.earth[0], P.earth[1] + RE, P.earth[2] + 0.1], { expr: "smile", look: 0.4 }, 0.3, false);
      break;
    }
    case 11: put({ i: 1, o: LIA }, [P.meadow[0] + 0.15, 0, P.meadow[2]], { expr: "smile_closed", look: -0.4 }, 0.82); break;
    case 12: {
      prof({ expr: t > W.deu - 0.1 ? "grin" : "neutral", look: 0.6, wave: 0.7 });
      lia({ expr: "grin", look: -0.6 }, [-0.35, 0, -2.3]);
      if (t > W.dez - 0.15) fx("score", scoreD, [P.teacher[0] + 0.35, 1.65 + 0.03 * Math.sin(t * 6), P.teacher[2] + 0.3], 0.3, 0.3);
      break;
    }
    case 13: {
      lia({ expr: "smile_closed", look: -0.4, wave: 0.8 }, [0.45, 0, -2.4]);
      prof({ expr: t > W.azul5 ? "shock" : "neutral", look: 0.6 }, [-1.3, 0, -2.75]);
      fx("handPaint", handPaintD, [0.2, 1.15 + 0.02 * Math.sin(t * 4), -2.2], 0.32, 0.38, { cw: 200, ch: 230 });
      break;
    }
  }
  void glassMat; void lam;
  return out;
};
export type { V3 };
