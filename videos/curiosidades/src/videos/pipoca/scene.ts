// "O piruá do seu Ademar": the square (popcorn cart, benches, trees, a lamp post), the diagram studio (x-ray kernel
// with the water drop and steam inside, a pressure cooker for comparison, the flame, the popped flake) and the two
// piruás (dry, cracked); cast + 2D effects.
import * as THREE from "three";
import { Batch, boxGeo, V, lam, prop } from "../bridge/build";
import { NOINK } from "../bridge/ink";
import { Pen, SKINS, Outfit } from "../bridge/toon";
import { BaseWorld, Stage, CamInfo, textTex, studioTex, glassMat, glowMat } from "../common/world";
import { director, steamD } from "../common/castkit";
import { V3, hh, lerp, clamp01 } from "../common/engine";
import { W, P, DX, KH, KR, fireAt, steamAt, pressAt, popAt } from "./story";

// ---------------- props ----------------
/** a corn kernel profile (tooth shape: round crown, pointed tip at the bottom), lathed */
const kernelGeo = (h: number, r: number) => {
  const pts: THREE.Vector2[] = [];
  for (let i = 0; i <= 24; i++) {
    const u = i / 24, y = u * h;
    const w = u < 0.15 ? r * 0.25 + (r * 0.55) * (u / 0.15) : u < 0.75 ? r * (0.8 + 0.2 * Math.sin(((u - 0.15) / 0.6) * Math.PI * 0.5)) : r * Math.sqrt(Math.max(0, 1 - ((u - 0.75) / 0.25) ** 2));
    pts.push(new THREE.Vector2(Math.max(0.001, w), y));
  }
  return new THREE.LatheGeometry(pts, 40);
};
const flakeMesh = (s: number) => {
  // a popped kernel: a cluster of white puffs with a few hull bits
  const g = new THREE.Group();
  for (let i = 0; i < 9; i++) {
    const m = new THREE.Mesh(new THREE.SphereGeometry(s * (0.42 + 0.18 * hh(i, 1)), 18, 12), lam("flake", () => ({ color: "#fff6e0" })));
    const a = (i / 9) * Math.PI * 2;
    m.position.set(Math.cos(a) * s * 0.45 * hh(i, 2), s * (0.3 + 0.5 * hh(i, 3)), Math.sin(a) * s * 0.45 * hh(i, 4)); g.add(m);
  }
  for (let i = 0; i < 3; i++) { const h = new THREE.Mesh(new THREE.SphereGeometry(s * 0.2, 10, 8, 0, Math.PI), lam("hullBit", () => ({ color: "#e8a42a" }))); h.position.set((i - 1) * s * 0.4, s * 0.1, s * 0.3); h.rotation.set(1, i, 0); g.add(h); }
  return g;
};
const cartMesh = () => {
  const g = new THREE.Group(), red = lam("cartRed", () => ({ color: "#d8413a" })), white = lam("cartWhite", () => ({ color: "#f6f1e6" }));
  const add = (geo: THREE.BufferGeometry, m: THREE.Material, x: number, y: number, z: number) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = true; g.add(o); return o; };
  add(new THREE.BoxGeometry(1.5, 0.75, 0.8), red, 0, 0.62, 0);
  add(new THREE.BoxGeometry(1.56, 0.08, 0.86), white, 0, 1.0, 0);
  // the glass box full of popcorn
  const glass = add(new THREE.BoxGeometry(1.1, 0.6, 0.6), glassMat("#eaf6ff", 0.25), 0, 1.34, 0); glass.renderOrder = 3; glass.castShadow = false;
  const edges = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(1.1, 0.6, 0.6)), new THREE.LineBasicMaterial({ color: "#c2453c" })); edges.position.set(0, 1.34, 0); g.add(edges);
  for (let i = 0; i < 60; i++) { const f = flakeMesh(0.045); f.position.set((hh(i, 1) - 0.5) * 1.0, 1.05 + 0.25 * hh(i, 2) * hh(i, 5), (hh(i, 3) - 0.5) * 0.5); g.add(f); }
  // roof (striped canopy) on two poles
  for (const x of [-0.7, 0.7]) add(new THREE.CylinderGeometry(0.025, 0.025, 1.1, 8), white, x, 2.0, -0.3);
  for (let i = 0; i < 6; i++) add(new THREE.BoxGeometry(0.3, 0.05, 1.0), i % 2 ? white : red, -0.75 + 0.3 * i + 0.15, 2.56, -0.1);
  // wheels
  for (const x of [-0.55, 0.55]) { const wh = add(new THREE.CylinderGeometry(0.24, 0.24, 0.06, 20), lam("wheel", () => ({ color: "#2a2a30" })), x, 0.24, 0.43); wh.rotation.x = Math.PI / 2; }
  // the sign
  const sg = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 0.32), new THREE.MeshBasicMaterial({ map: textTex("pipocaSign", [{ s: "PIPOCA DO ADEMAR", c: "#ffd84a" }], "#c2453c", 1024, 240, "#ffd84a") }));
  sg.position.set(0, 0.62, 0.405); g.add(sg);
  return g;
};
const cookerMesh = () => {
  const g = new THREE.Group(), steel = lam("cooker", () => ({ color: "#c9ced6" }));
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.4, 0.55, 32), steel); body.position.y = 0.38; body.castShadow = true; g.add(body);
  const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.44, 0.44, 0.06, 32), steel); lid.position.y = 0.68; g.add(lid);
  const knob = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.12, 12), lam("cookerKnob", () => ({ color: "#241c18" }))); knob.position.y = 0.77; g.add(knob);
  const handle = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.05, 0.08), lam("cookerKnob", () => ({ color: "#241c18" }))); handle.position.set(0.62, 0.68, 0); g.add(handle);
  return g;
};

export const build = (R: THREE.Group, b: Batch, bn: Batch, w: BaseWorld) => {
  // ================= the square (origin) =================
  b.add(boxGeo(V(-40, -0.01, -40), V(40, 0, 20)), lam("plaza", () => ({ color: "#d8c8a8" })));
  for (let i = -6; i <= 6; i++) b.add(boxGeo(V(i * 2 - 0.02, 0, -40), V(i * 2 + 0.02, 0.003, 20)), lam("plazaLine", () => ({ color: "#c4b28e" })));
  b.add(boxGeo(V(-40, 0, -14), V(40, 0.15, -9)), lam("grass", () => ({ color: "#7cb552" })));
  for (const [x, z, h] of [[-7, -11, 6], [-2.5, -12, 5], [3.5, -11.5, 6.5], [8, -12, 5.5], [-11, -10, 5]] as V3[]) prop(b, {}, "tree_default", x, 0.15, z, h);
  // houses behind the trees
  const cols = ["#e8c27a", "#d98a6a", "#9ec7d8", "#f0e2c4", "#c9a0c0"];
  for (let i = 0; i < 9; i++) {
    const x = -20 + i * 5, h = 5 + 2 * hh(i, 2);
    b.add(boxGeo(V(x - 2.3, 0, -22), V(x + 2.3, h, -17)), lam("house" + (i % 5), () => ({ color: cols[i % 5] })));
    b.add(boxGeo(V(x - 2.4, h, -22.1), V(x + 2.4, h + 0.3, -16.9)), lam("roofTrim", () => ({ color: "#a8543a" })));
    for (let k = 0; k < 2; k++) b.add(boxGeo(V(x - 1.4 + 1.8 * k, 1.6, -16.98), V(x - 0.6 + 1.8 * k, 2.8, -16.95)), lam("window", () => ({ color: "#4f6f8f" })));
  }
  // benches + lamp
  for (const x of [-3.6, 3.8]) {
    b.add(boxGeo(V(x - 0.8, 0.42, -4.9), V(x + 0.8, 0.48, -4.5)), lam("bench", () => ({ color: "#a8703c" })));
    b.add(boxGeo(V(x - 0.8, 0.5, -4.95), V(x + 0.8, 0.9, -4.9)), lam("bench", () => ({ color: "#a8703c" })));
    for (const s of [-0.7, 0.7]) b.add(boxGeo(V(x + s - 0.04, 0, -4.9), V(x + s + 0.04, 0.42, -4.5)), lam("benchLeg", () => ({ color: "#2e3340" })));
  }
  b.add(new THREE.CylinderGeometry(0.06, 0.08, 3.6, 10).translate(-1.9, 1.8, -4.2), lam("lamp", () => ({ color: "#2e3340" })));
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.18, 16, 10), glowMat("#fff1c4", 1.2)); bulb.position.set(-1.9, 3.7, -4.2); R.add(bulb);
  const cart = cartMesh(); cart.position.set(...P.cart); R.add(cart);
  // ================= the diagram studio (DX, DX+10) =================
  const st = new THREE.MeshBasicMaterial({ map: studioTex("pipoca", "#fff4e0", "#f2d4a8") });
  for (const X of [DX, DX + 10]) {
    const back = new THREE.Mesh(new THREE.PlaneGeometry(18, 14), st); back.position.set(X, 6, -4.5); back.layers.set(NOINK); R.add(back);
    b.add(boxGeo(V(X - 9, -0.01, -4.5), V(X + 9, 0.0, 14)), lam("studioFloor", () => ({ color: "#ead8b6" })));
  }
  const K = P.kernel;
  // the x-ray kernel: a translucent amber hull, the white starch core, the water drop (a blue sphere) that turns to steam
  const hull = new THREE.Mesh(kernelGeo(KH, KR), glassMat("#f0a020", 0.5)); hull.position.set(K[0], K[1], K[2]); hull.renderOrder = 4; w.add("hull", hull);
  const rim = new THREE.LineSegments(new THREE.EdgesGeometry(kernelGeo(KH, KR), 25), new THREE.LineBasicMaterial({ color: "#7a4208" })); rim.position.set(K[0], K[1], K[2]); w.add("hullRim", rim);
  const starch = new THREE.Mesh(new THREE.SphereGeometry(KR * 0.62, 28, 18), lam("starch", () => ({ color: "#fbf0c8" }))); starch.scale.set(1, 1.25, 1); starch.position.set(K[0], K[1] + KH * 0.58, K[2]); w.add("starch", starch);
  const germ = new THREE.Mesh(new THREE.SphereGeometry(KR * 0.28, 16, 10), lam("germ", () => ({ color: "#e8c46a" }))); germ.scale.set(1, 1.5, 0.6); germ.position.set(K[0], K[1] + KH * 0.25, K[2] + KR * 0.35); w.add("germ", germ);
  const drop = new THREE.Mesh(new THREE.SphereGeometry(0.11, 20, 14), lam("drop", () => ({ color: "#4aa8f0" }))); drop.position.set(K[0] + 0.05, K[1] + KH * 0.55, K[2] + KR * 0.45); w.add("drop", drop);
  // stove ring under the kernel
  b.add(new THREE.CylinderGeometry(0.6, 0.65, 0.12, 40).translate(K[0], 0.06, K[2]), lam("stove", () => ({ color: "#3a3d47" })));
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.03, 8, 40), lam("stoveRing", () => ({ color: "#1e2028" }))); ring.rotation.x = Math.PI / 2; ring.position.set(K[0], 0.13, K[2]); R.add(ring);
  // the popped flake (big)
  const fl = flakeMesh(0.75); fl.position.set(K[0], K[1] + 0.2, K[2]); w.add("flake", fl);
  // the pressure cooker (comparison)
  const ck = cookerMesh(); ck.position.set(...P.cooker); w.add("cooker", ck);
  // the two piruás at DX+10: dry (shrivelled, darker) and cracked (a split in the hull)
  for (const [p, key] of [[P.dry, "dry"], [P.cracked, "cracked"]] as [V3, string][]) {
    const k = new THREE.Mesh(kernelGeo(KH * 0.55, KR * 0.55), glassMat(key === "dry" ? "#b8761a" : "#f0a020", 0.55)); k.position.set(...p); k.renderOrder = 4; R.add(k);
    const kr = new THREE.LineSegments(new THREE.EdgesGeometry(kernelGeo(KH * 0.55, KR * 0.55), 25), new THREE.LineBasicMaterial({ color: "#8a500e" })); kr.position.set(...p); R.add(kr);
    const s = new THREE.Mesh(new THREE.SphereGeometry(KR * 0.55 * 0.6, 20, 12), lam("starch", () => ({ color: "#fbf0c8" }))); s.scale.set(1, 1.25, 1); s.position.set(p[0], p[1] + KH * 0.55 * 0.58, p[2]); R.add(s);
    b.add(new THREE.CylinderGeometry(0.42, 0.45, 0.08, 32).translate(p[0], 0.04, p[2]), lam("standP", () => ({ color: "#3a3d47" })));
    if (key === "cracked") { const d = new THREE.Mesh(new THREE.SphereGeometry(0.06, 14, 10), lam("drop", () => ({ color: "#4aa8f0" }))); d.position.set(p[0] - 0.05, p[1] + 0.48, p[2] + 0.2); w.add("drop2", d); }
  }
  // the "crocante" bag on the cart for the ending
  const bag = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 0.46), new THREE.MeshBasicMaterial({ map: textTex("crocante", [{ s: "CROCANTE", c: "#c2453c", k: 0.8 }, { s: "R$ 10", c: "#241726", k: 0.9 }], "#fff6e0", 512, 640, "#c2453c") }));
  bag.position.set(P.cart[0] + 0.45, 1.27, P.cart[2] + 0.42); w.add("bag", bag);
  void bn;
};

export const frame = (id: number, t: number, w: BaseWorld) => {
  const o = w.obj, K = P.kernel;
  const studio = id >= 4 && id <= 9;
  const pop = id === 8 ? popAt(t) : id === 9 ? 1 : 0;
  const swell = id === 7 || id === 8 ? 1 + 0.08 * pressAt(t) + 0.02 * Math.sin(t * 40) * pressAt(t) : 1;
  for (const k of ["hull", "hullRim", "starch", "germ"]) { o[k].visible = studio && pop < 0.15; o[k].scale.set(swell, swell, swell); }
  o.starch.scale.set(swell, 1.25 * swell, swell);
  o.germ.scale.set(swell, 1.5 * swell, 0.6 * swell);
  o.hull.position.y = K[1]; o.hullRim.position.y = K[1];
  // the drop shrinks into steam
  const st = steamAt(t);
  o.drop.visible = studio && id >= 5 && pop < 0.15 && st < 0.95;
  o.drop.scale.setScalar(id === 5 ? 1 + 0.06 * Math.sin(t * 5) : 1 - 0.9 * st);
  // the flake grows out of the pop
  o.flake.visible = studio && pop > 0;
  const fs = id === 9 ? 1 : 0.3 + 0.7 * Math.min(1, pop * 1.3);
  o.flake.scale.setScalar(fs); o.flake.rotation.y = id === 9 ? t * 0.3 : 0;
  o.flake.position.set(K[0], K[1] + 0.25 + 0.15 * Math.sin(Math.min(1, pop) * Math.PI), K[2]);
  o.cooker.visible = id === 4;
  o.drop2.visible = id === 10 || id === 11;
  o.bag.visible = id >= 13;
  void lerp; void clamp01; void KH;
};

// ---------------- cast ----------------
const ADEMAR: Outfit = { jacket: "#f4f4ee", pants: "#3b5b9a", boots: "#3a2a22", hat: "cap", cap: "#d8413a", moustache: "#5a4030", skin: SKINS[2], buttons: "#d8413a", build: "stout" };
const CLIENT: Outfit = { jacket: "#3f8a6a", pants: "#2e3340", boots: "#241c18", hat: "hair", hair: "#2a1e18", skin: SKINS[1], glasses: 0 };
const KIDS: Outfit[] = [
  { jacket: "#f2c94a", pants: "#3f6fb5", boots: "#2a2a30", hat: "hair", hair: "#2a1e18", skin: SKINS[3], build: "kid" },
  { jacket: "#c59bff", pants: "#2e3340", boots: "#f4f1ea", hat: "hair", hair: "#7a4a24", dress: "#d8a8ff", skin: SKINS[0], build: "kid" },
  { jacket: "#5ec2e0", pants: "#2e3340", boots: "#2a2a30", hat: "cap", cap: "#f08a2c", skin: SKINS[2], build: "kid" },
];
const bagD = (n: number) => (p: Pen) => {
  // a paper popcorn bag (red and white stripes) with n flakes on top
  p.poly([[40, 60], [160, 60], [150, 195], [50, 195]], "#ffffff", 8);
  for (let i = 0; i < 3; i++) p.poly([[55 + i * 36, 62], [72 + i * 36, 62], [70 + i * 34, 193], [56 + i * 34, 193]], "#d8413a", 0);
  for (let i = 0; i < n; i++) p.ell(55 + (i * 23) % 95, 52 - 8 * (i % 2), 18, 15, "#fff6e0", 5);
};
const kernelD = (cracked = false) => (p: Pen) => {
  p.poly([[100, 190], [60, 120], [55, 60], [80, 20], [120, 20], [145, 60], [140, 120]], "#e8a42a", 9);
  p.ell(92, 60, 14, 22, "#f8d880", 0);
  if (cracked) p.stroke([[90, 40], [105, 75], [92, 110]], 7, "#241726");
};
const flameD = (k: number) => (p: Pen) => {
  const s = 1 + 0.08 * Math.sin(k * 2.1);
  p.poly([[100, 195], [40, 140], [55 + 10 * (k % 2), 70], [80, 110], [100, 15 + 20 * (1 - s)], [125, 100], [148 - 8 * (k % 2), 65], [160, 140]], "#ff7a2a", 0);
  p.poly([[100, 195], [65, 150], [85, 100], [100, 70], [118, 110], [138, 150]], "#ffd84a", 0);
};
const steamRiseD = steamD;
const qmD = (p: Pen) => {
  const g = p.g; g.fillStyle = "#ffd84a"; g.strokeStyle = "#241726"; g.lineWidth = 12; g.font = "900 150px 'DejaVu Sans', sans-serif";
  g.textAlign = "center"; g.textBaseline = "middle"; g.strokeText("?", 100, 105); g.fillText("?", 100, 105);
};
const bulbD = (p: Pen) => { p.ell(100, 85, 60, 62, "#fff3a8", 9); p.poly([[75, 140], [125, 140], [120, 180], [80, 180]], "#c9ced6", 8); const g = p.g; g.save(); g.globalAlpha = 0.5; p.ell(100, 85, 85, 85, "#fff3a8", 0); g.restore(); };

export const stage = (id: number, t: number, cam: CamInfo): Stage => {
  const { out, put, fx, burst } = director(t, cam);
  const ademar = (fo: Parameters<typeof put>[2]) => put({ i: 1, o: ADEMAR }, P.ademar, fo);
  const client = (fo: Parameters<typeof put>[2]) => put({ i: 2, o: CLIENT }, P.client, fo);
  const kids = (expr: "grin" | "laugh" | "smile" | "shock") => P.kids.forEach((at, i) => { put({ i: 5 + i, o: KIDS[i] }, at, { expr, wave: 0.6, look: at[0] < 0 ? 0.4 : -0.4 }, 0.82); fx("kbag", bagD(4), [at[0] + 0.18, 0.78, at[2] + 0.2], 0.18, 0.18); });
  const flames = (at: V3, k: number, size: number) => { for (let i = 0; i < 5; i++) { const kk = Math.floor(t * 12 + i * 3) % 4; fx("flame" + kk, flameD(kk), [at[0] - 0.36 + 0.18 * i, 0.12 + size * 0.45, at[2] + 0.42 * Math.sin(i * 1.3)], size * 0.55, size * 0.9 * (0.8 + 0.2 * hh(i, 1))); } void k; };
  const K = P.kernel;
  switch (id) {
    case 1: {
      ademar({ expr: "grin", wave: 0.7, look: 0.3 });
      kids("grin");
      for (let i = 0; i < 6; i++) { const u = (t * 0.9 + i / 6) % 1; fx("steam" + (i % 3), steamRiseD(i), [P.cart[0] - 0.3 + 0.12 * i, 1.7 + 0.8 * u, P.cart[2]], 0.18 + 0.15 * u, 0.15 + 0.12 * u, { soft: true }); }
      break;
    }
    case 2: {
      ademar({ expr: "smile", wave: 0.4 });
      client({ expr: t > W.pirua - 0.2 ? "stern" : "neutral", look: -0.3 });
      fx("bag", bagD(2), [P.client[0] - 0.25, 1.05, P.client[2] + 0.25], 0.32, 0.32);
      // the stubborn kernels at the bottom of the bag
      if (t > W.graos - 0.1) for (let i = 0; i < 4; i++) fx("kernelS", kernelD(), [P.client[0] - 0.33 + 0.05 * i, 0.94 + 0.01 * (i % 2), P.client[2] + 0.38], 0.05, 0.05);
      break;
    }
    case 3: {
      const angry = t > W.exigiu - 0.1;
      ademar({ expr: angry ? "nervous" : "smile", look: 0.4 });
      client({ expr: angry ? "angry_talk" : "stern", wave: angry ? 0.9 : 0.3, tilt: angry ? 3 : 0, look: -0.4 });
      fx("bag", bagD(0), [P.client[0] - 0.4 + (angry ? -0.15 : 0), 1.2 + (angry ? 0.1 : 0), P.client[2] + 0.2], 0.3, 0.3);
      if (t > W.explicacao - 0.2) fx("qm", qmD, [P.ademar[0] + 0.3, 2.35 + 0.04 * Math.sin(t * 5), P.ademar[2] + 0.1], 0.35, 0.35);
      break;
    }
    case 4: case 5: case 6: case 7: case 8: {
      const fire = fireAt(t);
      if (id >= 6 && fire > 0) flames(K, fire, 0.3 + 0.25 * fire + (id >= 7 ? 0.1 * pressAt(t) : 0));
      // steam swirling inside the hull
      if (id >= 6 && id <= 8 && popAt(t) < 0.15) {
        const st = steamAt(t), pr = pressAt(t);
        for (let i = 0; i < 9; i++) { if (hh(i, 3) > st) continue; const a = t * (1.5 + 3 * pr) + i * 0.7; fx("steam" + (i % 3), steamRiseD(i), [K[0] + 0.25 * Math.cos(a), K[1] + KH * (0.45 + 0.25 * Math.sin(a * 1.3)), K[2] + KR * 0.5 + 0.02 * i], 0.16 + 0.05 * pr, 0.13 + 0.04 * pr, { soft: true }); }
      }
      if (id === 4) for (let i = 0; i < 3; i++) { const u = (t * 1.1 + i / 3) % 1; fx("steam" + i, steamRiseD(i), [P.cooker[0] + 0.05, 0.85 + 0.6 * u, P.cooker[2]], 0.15 + 0.2 * u, 0.12 + 0.15 * u, { soft: true }); }
      if (id === 8) burst(W.poc - 0.05, [K[0], K[1] + KH * 0.55, K[2] + 0.6], 2.6, "#ffffff");
      break;
    }
    case 9: {
      // bits of hull flying off
      const u = clamp01((t - W.o3) / 0.8);
      for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2; fx("hullBit", kernelD(), [K[0] + Math.cos(a) * (0.9 + 0.4 * u), K[1] + 0.6 + Math.sin(a) * 0.7 * (1 + 0.3 * u) - 0.3 * u * u, K[2] + 0.5], 0.12, 0.12, { rot: a + t }); }
      break;
    }
    case 10: break;
    case 11: {
      // the leak: a thin stream of steam escaping the crack, puff by puff
      const C = P.cracked;
      for (let i = 0; i < 6; i++) { const u = (t * 0.8 + i / 6) % 1; fx("steam" + (i % 3), steamRiseD(i), [C[0] - 0.06 + 0.25 * u, C[1] + 0.55 + 0.45 * u, C[2] + 0.25], 0.07 + 0.12 * u, 0.06 + 0.1 * u, { soft: true }); }
      flames([C[0], 0, C[2]], 1, 0.28);
      break;
    }
    case 12: {
      ademar({ expr: t > W.resolveu - 0.1 ? "grin" : "neutral", wave: 0.5, look: 0.2 });
      if (t > W.resolveu - 0.1) fx("bulb", bulbD, [P.ademar[0] + 0.05, 2.45 + 0.03 * Math.sin(t * 6), P.ademar[2] + 0.1], 0.38, 0.38);
      break;
    }
    case 13: case 14: {
      ademar({ expr: id === 14 ? "laugh" : "grin", wave: 0.8, look: 0.4 });
      kids(id === 14 ? "shock" : "smile");
      if (id === 14) client({ expr: "shock", look: -0.4 });
      break;
    }
  }
  return out;
};
export type { V3 };
