// Cenários, movimento dos props e elenco de cada plano do capítulo dos emus.
import * as THREE from "three";
import { Batch, boxGeo, V, lam } from "../bridge/build";
import { ctex, rep } from "../bridge/paint";
import { NOINK } from "../bridge/ink";
import { Pen, SKINS, Outfit } from "../bridge/toon";
import { BaseWorld, Stage, CamInfo, textTex, studioTex } from "../common/world";
import { director } from "../common/castkit";
import { V3, clamp01, lerp, hh, smooth } from "../common/engine";
import { W, T, DX, PX, P } from "./story";
import { makeEmu, poseEmu, makeGun, makeTruck, makeFence, makeShip } from "./props";

const N = 40; // emus in the pool

const soilTex = () => ctex("outbackSoil", 1024, 1024, (g) => {
  g.fillStyle = "#c98a4e"; g.fillRect(0, 0, 1024, 1024);
  for (let i = 0; i < 2600; i++) { g.fillStyle = i % 3 ? "rgba(150,90,45,.35)" : "rgba(240,190,120,.3)"; g.beginPath(); g.ellipse(hh(i, 1) * 1024, hh(i, 2) * 1024, 3 + 9 * hh(i, 3), 2 + 4 * hh(i, 4), 0, 0, 7); g.fill(); }
});

export const build = (R: THREE.Group, b: Batch, bn: Batch, w: BaseWorld) => {
  // ---------------- the field (origin) ----------------
  b.add(boxGeo(V(-90, -0.2, -90), V(90, 0, 40)), lam("soil", () => ({ map: rep(soilTex(), 14, 10) })));
  // wheat: tufts in front-left, right and far behind, leaving the middle lane clear
  const stalk = lam("wheat", () => ({ color: "#e7b94a" })), head = lam("wheatHead", () => ({ color: "#f6d470" }));
  const cone = new THREE.ConeGeometry(0.035, 0.62, 5), seed = new THREE.SphereGeometry(0.045, 6, 5);
  for (let i = 0; i < 1100; i++) {
    const x = -16 + 32 * hh(i, 11), z = -24 + 26 * hh(i, 12);
    if (Math.abs(x) < 2.6 && z > -7) continue;
    const s = 0.7 + 0.5 * hh(i, 13);
    b.add(cone.clone().scale(s, s, s).translate(x, 0.3 * s, z), stalk);
    b.add(seed.clone().scale(1, 2.1, 1).translate(x, 0.66 * s, z), head);
  }
  // a few gum trees and the farm house far away
  for (let i = 0; i < 16; i++) {
    const x = -38 + i * 5 + 3 * hh(i, 21), z = -38 - 14 * hh(i, 22);
    b.add(new THREE.CylinderGeometry(0.18, 0.3, 3.4, 8).translate(x, 1.7, z), lam("gumTrunk", () => ({ color: "#d9c4a4" })));
    for (let k = 0; k < 3; k++) b.add(new THREE.SphereGeometry(1.3 + 0.4 * hh(i, 23 + k), 12, 9).scale(1, 0.7, 1).translate(x + (k - 1) * 1.1, 3.8 + 0.5 * (k % 2), z), lam("gumLeaf", () => ({ color: "#6f8f5a" })));
  }
  b.add(boxGeo(V(-12, 0, -24), V(-7.5, 2.6, -21)), lam("houseWall", () => ({ color: "#e9dcc0" })));
  b.add(new THREE.ConeGeometry(3.6, 1.6, 4).rotateY(Math.PI / 4).scale(1, 1, 0.75).translate(-9.75, 3.4, -22.5), lam("houseRoof", () => ({ color: "#a8443a" })));
  b.add(boxGeo(V(-10.2, 0, -21.02), V(-9.2, 1.7, -20.95)), lam("houseDoor", () => ({ color: "#5a3a26" })));
  // windmill
  b.add(new THREE.CylinderGeometry(0.1, 0.6, 6, 4).translate(10, 3, -22), lam("millTower", () => ({ color: "#7d848f" })));
  const mill = new THREE.Group(); mill.position.set(10, 6.2, -21.7);
  for (let i = 0; i < 10; i++) { const blade = new THREE.Mesh(new THREE.BoxGeometry(0.22, 1.1, 0.05), lam("millBlade", () => ({ color: "#c9ced6" }))); const a = (i / 10) * Math.PI * 2; blade.position.set(-Math.sin(a) * 0.75, Math.cos(a) * 0.75, 0); blade.rotation.z = a; mill.add(blade); }
  w.add("mill", mill);

  for (let i = 0; i < N; i++) w.add("emu" + i, makeEmu());
  for (const n of ["gunA", "gunB", "gunT"]) w.add(n, makeGun());
  w.add("truck", makeTruck());
  const fLow = makeFence(9, 1.1, 8); w.add("fenceLow", fLow);
  const fOk = makeFence(11, 1.9, 12); w.add("fenceOk", fOk);
  // ammo crates
  const crates = new THREE.Group();
  for (let i = 0; i < 4; i++) {
    const c = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.35, 0.4), lam("crate", () => ({ color: "#6d7a42" })));
    c.position.set(1.7 + (i % 2) * 0.62 - (i > 1 ? -0.3 : 0), 0.18 + (i > 1 ? 0.36 : 0), 1.1); c.castShadow = true; crates.add(c);
  }
  const sg = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.24), new THREE.MeshBasicMaterial({ map: textTex("balas", [{ s: "10.000 BALAS", c: "#ffffff" }], "#4d5a2c", 1024, 270, null) }));
  sg.position.set(2.15, 0.55, 1.33); crates.add(sg); w.add("crates", crates);

  // ---------------- studios (marbles on a floor; the major's desk) ----------------
  const st = new THREE.MeshBasicMaterial({ map: studioTex("emu", "#fff1d8", "#e3bf90") });
  for (const X of [DX, DX + 30]) {
    const back = new THREE.Mesh(new THREE.PlaneGeometry(26, 20), st); back.position.set(X, 7, -6); back.layers.set(NOINK); R.add(back);
    b.add(boxGeo(V(X - 13, -0.05, -6), V(X + 13, 0, 14)), lam("studioWood", () => ({ color: "#b98455" })));
    for (let k = -12; k <= 12; k += 1) b.add(boxGeo(V(X + k - 0.012, 0, -6), V(X + k + 0.012, 0.004, 14)), lam("plankLine", () => ({ color: "#8c5f3a" })));
  }
  const cols = ["#e8463c", "#2f7fd6", "#38a868", "#f2b134", "#8a5fc5", "#19b5c4"];
  for (let i = 0; i < 46; i++) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.15, 18, 14), lam("marble" + (i % 6), () => ({ color: cols[i % 6] }))); m.castShadow = true; w.add("marble" + i, m); }
  const bag = new THREE.Group();
  const sack = new THREE.Mesh(new THREE.SphereGeometry(0.55, 24, 16), lam("sack", () => ({ color: "#c2a06a" }))); sack.scale.set(1, 0.9, 1); bag.add(sack);
  const mouth = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.08, 8, 24), lam("sackRim", () => ({ color: "#8c6b3c" }))); mouth.rotation.x = Math.PI / 2; mouth.position.y = 0.48; bag.add(mouth);
  w.add("bag", bag);
  const D = P.desk;
  b.add(boxGeo(V(D[0] - 1.35, 0.82, D[2] + 0.2), V(D[0] + 1.35, 0.9, D[2] + 1.0)), lam("deskTop", () => ({ color: "#7c4a2a" })));
  b.add(boxGeo(V(D[0] - 1.25, 0, D[2] + 0.75), V(D[0] + 1.25, 0.82, D[2] + 0.85)), lam("deskFront", () => ({ color: "#633a20" })));
  for (let i = 0; i < 6; i++) b.add(boxGeo(V(D[0] - 1.0 + 0.012 * i, 0.9 + i * 0.022, D[2] + 0.4), V(D[0] - 0.55 + 0.012 * i, 0.915 + i * 0.022, D[2] + 0.75)), lam("paper", () => ({ color: "#f6f1e2" })));
  const rp = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 0.6), new THREE.MeshBasicMaterial({ map: textTex("relatorio", [{ s: "RELATÓRIO DE GUERRA", c: "#2a1c14" }, { s: "Major Meredith, 1932", c: "#7a5a40", k: 0.7 }], "#f2e6c8", 1024, 360, "#7a5a40") }));
  rp.position.set(D[0], 2.28, D[2] - 1.2); R.add(rp);

  // ---------------- the harbour (PX) ----------------
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(400, 300), lam("sea", () => ({ color: "#3f7fa8" }))); sea.rotation.x = -Math.PI / 2; sea.position.set(PX, 0, -100); R.add(sea);
  for (let i = 0; i < 90; i++) { const x = PX - 24 + 48 * hh(i, 31), z = -34 + 44 * hh(i, 32); b.add(boxGeo(V(x, 0.005, z), V(x + 0.6 + hh(i, 33), 0.02, z + 0.06)), lam("foam", () => ({ color: "#bfe6f5" }))); }
  for (let i = 0; i < 12; i++) { const x = PX - 33 + i * 6; b.add(boxGeo(V(x, 0, -46), V(x + 4.6, 3 + 3 * hh(i, 34), -42)), lam(i % 2 ? "townA" : "townB", () => ({ color: i % 2 ? "#c8694a" : "#d9a55a" }))); b.add(new THREE.ConeGeometry(3.4, 2.2, 4).rotateY(Math.PI / 4).translate(x + 2.3, 4.1 + 3 * hh(i, 34), -44), lam("townRoof", () => ({ color: "#7a3b34" }))); }
  w.add("ship", makeShip());
  void bn;
};

// ---------------- per frame ----------------
type Pose = { x: number; z: number; yaw: number; run: number; peck?: number; s?: number; y?: number };
/** where each emu of the pool is, for a shot; null = hidden */
const flock = (id: number, t: number, i: number): Pose | null => {
  const u = hh(i, 1), v = hh(i, 2), k = hh(i, 3);
  switch (id) {
    case 1: return i < 22 ? { x: -6 + 12 * u, z: -3.2 - 9 * v, yaw: (k - 0.5) * 0.5, run: 0 } : null;
    case 2: { if (t < W.quando - 0.3) return null; const a = t - (W.quando - 0.3);
      return { x: -10 + 20 * u, z: -40 + 13 * v + Math.min(15, a * 5.5), yaw: (k - 0.5) * 0.4, run: a < 3 ? 0.9 : 0 }; }
    case 3: {
      if (t < W.mas - 0.15) return i === 0 ? { x: -0.55, z: 0, yaw: 0.45, run: 0, s: 1 } : i < 6 ? { x: -5 + 2.4 * i, z: -9 - 3 * v, yaw: (k - 0.5), run: 0, peck: 1 } : null;
      const a = t - (W.mas - 0.15);
      return i < 5 ? { x: ((-4 - 2.2 * i + a * 6.5 + 60) % 14) - 7, z: -0.4 - 1.1 * i, yaw: Math.PI / 2, run: 1 } : null;
    }
    case 4: {
      const a = Math.max(0, t - (W.derrubando - 0.6));
      if (i < 8) return { x: -3.8 + 1.1 * i + 0.3 * u, z: -1.2 - 2.4 * v, yaw: (k - 0.5) * 2.4, run: 0, peck: 1 };
      if (i < 16) return { x: -4.5 + 1.2 * (i - 8), z: -6.5 + Math.min(6.5, a * 3) - v, yaw: (k - 0.5) * 0.4, run: a > 0 && a < 2.2 ? 1 : 0, peck: a > 2.2 ? 1 : 0 };
      return null;
    }
    case 6: {
      if (t < W.quando2 - 0.2) return null;
      const scatter = clamp01((t - W.abriram - 0.15) / 1.2);
      const x = -4.5 + 9 * u, z = -11 - 6 * v;
      return i < 24 ? { x: x + (x < 0 ? -9 : 9) * scatter * (0.4 + k), z: z - 4 * scatter * v, yaw: scatter > 0 ? (x < 0 ? -1.9 : 1.9) + (k - 0.5) : (k - 0.5) * 0.8, run: scatter > 0 ? 1 : 0, peck: scatter > 0 ? 0 : 1 } : null;
    }
    case 8: { const a = t - T.truck; return i < 7 ? { x: ((13 - 2.6 * i - a * 2.2 + 80) % 20) - 10, z: -5 - 3 * v, yaw: -Math.PI / 2, run: 1 } : null; }
    case 9: {
      // the flock from above: one blob, then it breaks into little groups on "estouro"
      const gi = i % 5, ang = [-2.6, -1.5, -0.5, 0.9, 2.4][gi];
      const k2 = smooth(clamp01((t - (W.estouro - 0.1)) / 2.2));
      const cx = (u - 0.5) * 5.2, cz = (v - 0.5) * 6 - 1.5;
      const tx = Math.cos(ang) * 5.2 + (u - 0.5) * 2.0, tz = Math.sin(ang) * 8 - 1.5 + (v - 0.5) * 2.0;
      return { x: lerp(cx, tx, k2), z: lerp(cz, tz, k2), yaw: k2 > 0.02 ? Math.atan2(tx - cx, tz - cz) : k * 6.28, run: k2 > 0.01 && k2 < 0.99 ? 1 : 0, s: 1.05 };
    }
    case 12: return i < 14 ? { x: -7 + 14 * u, z: -3 - 8 * v, yaw: (k - 0.5) * 3, run: 0, peck: i % 3 ? 1 : 0 } : null;
    case 13: { const a = Math.min(1, Math.max(0, (t - T.fence) / 2)); return i < 8 ? { x: -4.2 + 1.2 * i, z: -5 + 3.3 * a - 0.8 * v * (i % 2), yaw: 0, run: a < 1 ? 0.7 : 0 } : null; }
    default: return null;
  }
};

export const frame = (id: number, t: number, w: BaseWorld) => {
  const o = w.obj;
  o.mill.rotation.z = t * 0.9;
  for (let i = 0; i < N; i++) {
    const e = o["emu" + i], p = flock(id, t, i);
    e.visible = !!p;
    if (!p) continue;
    e.position.set(p.x, p.y ?? 0, p.z); e.rotation.y = p.yaw; e.scale.setScalar(p.s ?? 0.92 + 0.16 * hh(i, 7));
    poseEmu(e, t, i, p.run, p.peck ?? 0);
  }
  // guns
  const showGuns = id === 1 || id === 5 || id === 6 || id === 7;
  for (const [n, at] of [["gunA", P.gun], ["gunB", P.gun2]] as const) {
    const g = o[n]; g.visible = showGuns && !(id === 1 && n === "gunB" && false);
    const firing = id === 6 && t > W.abriram && t < W.abriram + 0.5;
    g.position.set(at[0], 0, at[2] + (firing ? 0.05 * Math.sin(t * 90) : 0));
  }
  o.crates.visible = id === 5;
  // truck: bounces hard from "pulava"
  const tr = o.truck, gt = o.gunT;
  tr.visible = gt.visible = id === 8;
  if (id === 8) {
    const hard = t > W.pulava - 0.1 ? 1 : 0.25, hop = Math.abs(Math.sin(t * 9)) * 0.42 * hard, roll = Math.sin(t * 9) * 0.09 * hard;
    tr.position.set(0, hop, 0); tr.rotation.z = roll;
    (tr.userData.wheels as THREE.Group[]).forEach((wh) => (wh.rotation.z = -t * 8));
    gt.position.set(-0.55, 0.72 + hop * 1.25, 0); gt.rotation.set(Math.sin(t * 11) * 0.3 * hard, -Math.PI / 2 + Math.sin(t * 7) * 0.35 * hard, 0);
  }
  // fences
  o.fenceLow.visible = id === 4;
  if (id === 4) { const fall = smooth(clamp01((t - (W.derrubando - 0.1)) / 0.45)); o.fenceLow.position.set(-0.3, 0, 0.9); o.fenceLow.rotation.x = fall * 1.45; }
  o.fenceOk.visible = id === 13;
  o.fenceOk.position.set(0, 0, -0.6);
  // marbles spill from the sack on "derrubou"
  const ks = clamp01((t - W.derrubou) / 0.9);
  o.bag.visible = id === 10;
  o.bag.position.set(DX - 0.55, 0.55 - 0.1 * ks, -1.7); o.bag.rotation.z = -1.5 * smooth(clamp01((t - W.derrubou + 0.25) / 0.3));
  for (let i = 0; i < 46; i++) {
    const m = o["marble" + i];
    const tt = Math.max(0, t - W.derrubou - 0.35 * hh(i, 8));
    m.visible = id === 10 && tt > 0;
    const a = -0.5 + Math.PI * 1.0 * hh(i, 5) + Math.PI * 0.0, sp = 0.7 + 2.3 * hh(i, 6), d = sp * (1 - Math.exp(-1.1 * tt)) * 1.25;
    const bounce = Math.abs(Math.sin(tt * 9)) * 0.45 * Math.exp(-2.6 * tt);
    m.position.set(DX + 0.0 + Math.cos(a) * d * 0.62 * (i % 2 ? 1 : -0.75), 0.15 + bounce, -1.5 + (0.25 + Math.abs(Math.sin(a))) * d);
  }
  // ship bobbing
  o.ship.position.set(PX + 0.6 * Math.sin((t - T.ship) * 0.4) - 0.5, -0.1 + 0.08 * Math.sin(t * 1.8), -14);
  o.ship.rotation.set(0.025 * Math.sin(t * 1.5), -0.35, t > W.porto - 0.3 ? -0.12 * smooth(clamp01((t - W.porto + 0.3) / 0.6)) : 0);
};

// ---------------- cast ----------------
const SOLDIER = (v: number): Outfit => ({ jacket: "#8a7a45", pants: "#6f6236", boots: "#3a2a1c", belt: "#5a4426", buttons: "#d8c070", hat: "cap", cap: "#76683a", skin: SKINS[v % 4] });
const MAJOR: Outfit = { jacket: "#76663a", pants: "#55492a", boots: "#241c18", belt: "#3a2a1c", buttons: "#e8c45a", sash: "#8a3030", hat: "cap", cap: "#5f5230", moustache: "#4a3020", build: "stout", skin: SKINS[1] };
const FARMERS: Outfit[] = [
  { jacket: "#b0553a", pants: "#3f5b86", boots: "#5a3b2a", hat: "cap", cap: "#8a6a3a", skin: SKINS[1], moustache: "#5a3b2a" },
  { jacket: "#5a7fb0", pants: "#6b5236", boots: "#4a3426", hat: "hair", hair: "#a85a2a", dress: "#c9704a", skin: SKINS[0] },
  { jacket: "#7a8a4a", pants: "#4a4238", boots: "#3a2a1c", hat: "cap", cap: "#6a4a2a", skin: SKINS[2], build: "stout" },
];
const GOV: Outfit = { jacket: "#2f3550", pants: "#22263a", boots: "#1a1418", hat: "tophat", collar: true, skin: SKINS[0], build: "stout" };

const rainD = (p: Pen) => { p.line([[118, 10], [84, 190]], "#cfe4ff", 9, false); };
const muzzle = (p: Pen) => { p.poly([[100, 20], [122, 78], [185, 100], [122, 122], [100, 180], [78, 122], [15, 100], [78, 78]], "#ffd23a", 8); p.ell(100, 100, 34, 34, "#fff6c0", 0); };
const dust = (p: Pen) => { const g = p.g; g.save(); g.globalAlpha = 0.75; p.ell(100, 110, 74, 56, "#e2b886", 0); p.ell(66, 80, 40, 34, "#efd0a4", 0); g.restore(); };
const bang = (s: string, c: string) => (p: Pen) => { const g = p.g; g.font = "900 120px 'DejaVu Sans', sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.lineWidth = 18; g.strokeStyle = "#241726"; g.strokeText(s, 100, 100); g.fillStyle = c; g.fillText(s, 100, 100); };

export const stage = (id: number, t: number, cam: CamInfo): Stage => {
  const { out, put, fx, burst } = director(t, cam);
  const who = (i: number, o: Outfit, at: V3, fo: Parameters<typeof put>[2], s = 1) => put({ i, o }, at, fo, s);
  const smoke = (at: V3, n: number, size: number) => { for (let i = 0; i < n; i++) { const u = (t * 0.9 + i / n) % 1; fx("dust", dust, [at[0] + (hh(i, 3) - 0.5) * 1.6, at[1] + 0.5 * u, at[2] + (hh(i, 4) - 0.5)], size * (0.6 + u), size * 0.7 * (0.6 + u), { soft: true }); } };
  switch (id) {
    case 1: {
      const lost = t > W.perdeu - 0.1;
      who(1, SOLDIER(0), [-0.85, 0, 1.9], { expr: lost ? "shock" : "stern" }, 0.92);
      who(2, SOLDIER(1), [0.9, 0, 2.1], { expr: lost ? "nervous" : "stern" }, 0.92);
      break;
    }
    case 2: {
      const scared = t > W.quando;
      FARMERS.forEach((o, i) => who(3 + i, o, [-1.15 + 1.15 * i, 0, 1.4 - 0.5 * (i % 2)], { expr: scared ? "shock" : "nervous", tilt: scared ? 0 : 3 * Math.sin(t * 2 + i) }));
      break;
    }
    case 3: if (t < W.mas - 0.15) who(1, SOLDIER(2), [0.75, 0, 0], { expr: t > W.pessoa ? "shock" : "neutral", look: -1 }, 1); break;
    case 4: if (t > W.derrubando - 0.1) smoke([0, 0.1, 0.9], 9, 0.8); break;
    case 5: {
      if (t < W.governo - 0.3) FARMERS.forEach((o, i) => who(3 + i, o, [-1.5 + 1.5 * i, 0, 0.2 * (i % 2)], { expr: "pained", wave: i === 1 ? 0.8 : 0.4 }));
      else if (t < W.duas - 0.15) {
        who(9, GOV, [-1.15, 0, -0.3], { expr: "smile" , wave: 0.6 });
        if (t > W.major - 0.1) who(10, MAJOR, [0.55, 0, 0.3], { expr: "grin" }, 1.02);
        if (t > W.soldados - 0.1) { who(1, SOLDIER(1), [1.55, 0, -0.9], { expr: "stern" }); who(2, SOLDIER(3), [-0.1, 0, -1.4], { expr: "stern" }); }
      } else {
        who(10, MAJOR, [0, 0, -0.4], { expr: t > W.parecia ? "laugh" : "grin" });
        who(1, SOLDIER(1), [-1.35, 0, -0.2], { expr: t > W.parecia ? "laugh" : "stern" });
        who(2, SOLDIER(3), [1.4, 0, -0.5], { expr: t > W.parecia ? "grin" : "stern" });
      }
      break;
    }
    case 6: {
      if (t < W.quando2 - 0.2) for (let i = 0; i < 90; i++) { const u = (t * 1.7 + hh(i, 2)) % 1; fx("rain", rainD, [-6 + 12 * hh(i, 1), 7 - 7.5 * u, -4 + 10 * hh(i, 3)], 0.14, 0.7, { flat: false }); }
      const fire = t > W.abriram && t < W.emperrou;
      who(1, SOLDIER(0), [-1.45, 0, 2.2], { expr: t > W.abriram ? "angry" : "stern" }, 0.8);
      who(2, SOLDIER(2), [1.5, 0, 2.3], { expr: t > W.abriram ? "angry" : "stern" }, 0.8);
      if (fire) for (const [i, g] of [P.gun, P.gun2].entries()) if (Math.floor(t * 18 + i) % 2) fx("muzzle", muzzle, [g[0], 0.55, g[2] - 1.15], 0.45, 0.45);
      if (t > W.abriram + 0.3) smoke([0, 0.2, -10], 10, 1.8);
      break;
    }
    case 7: {
      who(1, SOLDIER(0), [-1.25, 0, 0.7], { expr: t > W.emperrou ? "shock" : "angry" }, 0.9);
      burst(W.emperrou, [-0.9, 0.75, 1.4], 0.9);
      if (t > W.emperrou) { fx("clac", bang("CLAC!", "#ffd23a"), [-0.62, 1.12 + 0.02 * Math.sin(t * 20), 1.0], 0.32, 0.32); smoke([-0.9, 0.55, 1.4], 4, 0.25); }
      break;
    }
    case 8: smoke([-1.9, 0.15, 0], 8, 0.9); smoke([1.9, 0.15, 0.4], 4, 0.6); break;
    case 10: break;
    case 11: who(10, MAJOR, [P.desk[0] + 0.15, 0, P.desk[2] - 0.1], { expr: t > W.umas - 0.1 ? "nervous" : t > W.menos - 0.1 ? "pained" : "stern" }, 1.02); break;
    case 12: {
      const a = Math.max(0, t - T.leave);
      for (let i = 0; i < 4; i++) who(1 + i, i === 3 ? MAJOR : SOLDIER(i), [0.2 + 0.85 * i + a * 0.75, 0, 2.0 - 0.3 * i], { expr: "pained", mode: "march", phase: (t * 1.4 + i * 0.25) % 1 }, 0.92);
      break;
    }
    case 13: {
      FARMERS.forEach((o, i) => who(3 + i, o, [-1.1 + 1.1 * i, 0, 1.3 - 0.4 * (i % 2)], { expr: t > W.cerca - 0.1 ? "laugh" : "smile", wave: t > W.cerca ? 0.8 : 0 }, 0.95));
      burst(W.cerca, [0, 1.6, -0.5], 1.6, "#fff3b0");
      break;
    }
    case 14: {
      for (let i = 0; i < 7; i++) { const u = (t * 0.5 + i / 7) % 1; fx("gull", (p: Pen) => { p.stroke([[20, 110], [65, 70], [100, 108], [135, 70], [180, 110]], 14, "#241726"); }, [PX - 7 + 2.2 * i + 2 * u, 9 + 2 * hh(i, 1) + 0.3 * Math.sin(t * 5 + i), -12], 0.8, 0.55); }
      break;
    }
  }
  return out;
};
export type { V3 };
