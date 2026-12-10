// "A garrafa do Juninho": the kitchen (fridge with a freezer door that bursts open, counter, sofa, window with the
// moon), the diagram studio (balloon, beaker, molecules, the line of people, the x-ray bottle, the glass with
// floating ice, the cut-away frozen lake); cast + 2D effects.
import * as THREE from "three";
import { Batch, boxGeo, V, lam, prop } from "../bridge/build";
import { ctex, rep } from "../bridge/paint";
import { NOINK } from "../bridge/ink";
import { Pen, SKINS, Outfit } from "../bridge/toon";
import { BaseWorld, Stage, CamInfo, textTex, studioTex, glassMat, glowMat } from "../common/world";
import { director, zzzD, crackD } from "../common/castkit";
import { V3, hh, lerp, clamp01 } from "../common/engine";
import { W, P, DX, LAKE, doorAt, shrinkAt, freezeAt, latticeAt, openAt, bottleIce, burstAt, lidAt2 } from "./story";

// ---------------- geometry helpers ----------------
const bottleGeo = (k = 1) => {
  const prof: [number, number][] = [[0.001, 0], [0.28, 0], [0.3, 0.04], [0.3, 0.85], [0.26, 0.98], [0.12, 1.12], [0.085, 1.22], [0.085, 1.38], [0.1, 1.4], [0.001, 1.4]];
  return new THREE.LatheGeometry(prof.map(([r, y]) => new THREE.Vector2(Math.max(0.001, r * k), y * (k < 1 ? 0.97 : 1) + (k < 1 ? 0.02 : 0))), 36);
};
const liquidGeo = (top: number) => {
  const prof: [number, number][] = [[0.001, 0.03], [0.27, 0.03], [0.27, 0.84], [0.235, 0.96], [0.105, 1.1], [0.07, 1.2], [0.07, 1.36], [0.001, 1.36]];
  return new THREE.LatheGeometry(prof.filter(([, y]) => y <= top).map(([r, y]) => new THREE.Vector2(r, y)).concat([new THREE.Vector2(0.001, top)]), 36);
};
/** honeycomb vertices (ice) and a packed jumble of the same count (water) */
const HEX: [number, number][] = (() => {
  const s = 0.34, pts: [number, number][] = [];
  for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
    const cx = (i + (j & 1 ? 0.5 : 0)) * Math.sqrt(3) * s, cy = j * 1.5 * s;
    for (let k = 0; k < 6; k++) {
      const a = Math.PI / 6 + (k * Math.PI) / 3, x = cx + s * Math.cos(a), y = cy + s * Math.sin(a);
      if (!pts.some(([px, py]) => Math.hypot(px - x, py - y) < 0.05)) pts.push([x, y]);
    }
  }
  return pts;
})();
const JUMBLE: [number, number][] = HEX.map((_, i) => [(hh(i, 1) - 0.5) * 1.45, (hh(i, 2) - 0.5) * 1.3]);
export const HEXN = HEX.length;

const molecule = () => {
  const g = new THREE.Group();
  g.add(new THREE.Mesh(new THREE.SphereGeometry(0.075, 16, 12), lam("molO", () => ({ color: "#e2453c" }))));
  for (const s of [-1, 1]) { const h = new THREE.Mesh(new THREE.SphereGeometry(0.045, 12, 8), lam("molH", () => ({ color: "#f4f4f0" }))); h.position.set(s * 0.075, -0.06, 0.02); g.add(h); }
  return g;
};
const iceMat = () => glassMat("#d8f0ff", 0.75);

export const build = (R: THREE.Group, b: Batch, bn: Batch, w: BaseWorld) => {
  // ================= the kitchen (origin) =================
  const tiles = ctex("kitTiles", 512, 512, (g) => { for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { g.fillStyle = (x + y) % 2 ? "#e8e2d4" : "#c9d6dc"; g.fillRect(x * 64, y * 64, 64, 64); } });
  b.add(boxGeo(V(-4.5, -0.01, -4.2), V(4.5, 0, 4)), lam("kitFloor", () => ({ map: rep(tiles, 6, 6) })));
  b.add(boxGeo(V(-4.5, 0, -4.2), V(4.5, 3.2, -4.0)), lam("kitWall", () => ({ color: "#f0d9a8" })));
  b.add(boxGeo(V(-4.5, 0, -4.2), V(-4.3, 3.2, 4)), lam("kitWallL", () => ({ color: "#e8cc96" })));
  b.add(boxGeo(V(4.3, 0, -4.2), V(4.5, 3.2, 4)), lam("kitWallL", () => ({ color: "#e8cc96" })));
  b.add(boxGeo(V(-4.5, 3.2, -4.2), V(4.5, 3.3, 4)), lam("kitCeil", () => ({ color: "#f6ecd8" })));
  b.add(boxGeo(V(-4.5, 0, -3.99), V(4.5, 0.12, -3.95)), lam("kitBase", () => ({ color: "#a8754a" })));
  // window with the night outside + the moon
  const win = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 1.0), new THREE.MeshBasicMaterial({ color: "#1c2a52" })); win.position.set(-0.9, 1.9, -3.98); win.layers.set(NOINK); R.add(win);
  b.add(boxGeo(V(-1.6, 1.36, -3.99), V(-0.2, 1.42, -3.9)), lam("winFrame", () => ({ color: "#ffffff" })));
  b.add(boxGeo(V(-0.93, 1.4, -3.99), V(-0.87, 2.4, -3.95)), lam("winFrame", () => ({ color: "#ffffff" })));
  const moon = new THREE.Mesh(new THREE.CircleGeometry(0.14, 24), glowMat("#fff6d0", 1.4)); moon.position.set(-0.5, 2.15, -3.97); R.add(moon);
  // the counter + sink
  b.add(boxGeo(V(-0.4, 0, -4.0), V(1.15, 0.88, -3.4)), lam("counter", () => ({ color: "#6f9cc2" })));
  b.add(boxGeo(V(-0.45, 0.88, -4.0), V(1.18, 0.93, -3.35)), lam("counterTop", () => ({ color: "#f4f4ee" })));
  b.add(boxGeo(V(0.05, 0.9, -3.85), V(0.65, 0.931, -3.5)), lam("sink", () => ({ color: "#9aa4b0" })));
  // the fridge with the freezer (top) on a hinge at its right edge
  const F0 = P.fridge, white = lam("fridge", () => ({ color: "#f6f6f2" }));
  b.add(boxGeo(V(F0[0] - 0.42, 0, F0[2] - 0.35), V(F0[0] + 0.42, 1.36, F0[2] + 0.3)), white);
  b.add(boxGeo(V(F0[0] - 0.42, 1.36, F0[2] - 0.35), V(F0[0] + 0.42, 1.9, F0[2] - 0.3)), white);
  b.add(boxGeo(V(F0[0] - 0.42, 1.84, F0[2] - 0.35), V(F0[0] + 0.42, 1.9, F0[2] + 0.3)), white);
  for (const s of [-1, 1]) b.add(boxGeo(V(F0[0] + s * 0.42 - 0.03, 1.36, F0[2] - 0.35), V(F0[0] + s * 0.42 + 0.03, 1.9, F0[2] + 0.3)), white);
  b.add(boxGeo(V(F0[0] - 0.4, 1.33, F0[2] + 0.29), V(F0[0] + 0.4, 1.36, F0[2] + 0.31)), lam("fridgeGap", () => ({ color: "#3a3d47" })));
  b.add(boxGeo(V(F0[0] - 0.36, 0.7, F0[2] + 0.3), V(F0[0] - 0.33, 1.2, F0[2] + 0.36)), lam("handle", () => ({ color: "#9aa4b0" })));
  const inside = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.48, 0.02), lam("freezerIn", () => ({ color: "#a9c8e0" }))); inside.position.set(F0[0], 1.6, F0[2] - 0.28); w.add("freezerIn", inside);
  const door = new THREE.Group(); door.position.set(F0[0] + 0.42, 1.62, F0[2] + 0.3);
  const dm = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.54, 0.06), white); dm.position.set(-0.42, 0, 0.03); dm.castShadow = true; door.add(dm);
  const dh = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.22, 0.05), lam("handle", () => ({ color: "#9aa4b0" }))); dh.position.set(-0.78, -0.05, 0.08); door.add(dh);
  w.add("door", door);
  // the frozen soda block (brown ice in the shape of the bottle) inside the freezer
  const soda = new THREE.Mesh(liquidGeo(1.36), glassMat("#8a4a22", 0.85)); soda.rotation.z = Math.PI / 2; soda.scale.setScalar(0.33); soda.position.set(F0[0] + 0.23, 1.47, F0[2] - 0.05); w.add("soda", soda);
  // the repair sign + tape
  const sg = new THREE.Mesh(new THREE.PlaneGeometry(0.6, 0.3), new THREE.MeshBasicMaterial({ map: textTex("conserto", [{ s: "EM CONSERTO", c: "#c2453c" }], "#fff6c8", 1024, 512, "#c2453c") }));
  sg.position.set(F0[0], 1.0, F0[2] + 0.32); w.add("sign", sg);
  const tape = new THREE.Group();
  for (const s of [-1, 1]) { const t = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.08, 0.01), lam("tape", () => ({ color: "#ffd84a" }))); t.rotation.z = s * 0.55; tape.add(t); }
  tape.position.set(F0[0], 1.62, F0[2] + 0.32); w.add("tape", tape);
  // the sofa
  const S0 = P.sofa, sof = lam("sofa", () => ({ color: "#7a5fb5" }));
  b.add(boxGeo(V(S0[0] - 0.9, 0, S0[2] - 0.4), V(S0[0] + 0.9, 0.45, S0[2] + 0.4)), sof);
  b.add(boxGeo(V(S0[0] - 0.9, 0.45, S0[2] - 0.45), V(S0[0] + 0.9, 1.0, S0[2] - 0.25)), sof);
  for (const s of [-1, 1]) b.add(boxGeo(V(S0[0] + s * 0.9 - 0.12, 0, S0[2] - 0.4), V(S0[0] + s * 0.9 + 0.12, 0.65, S0[2] + 0.4)), lam("sofaArm", () => ({ color: "#634a9a" })));
  b.add(new THREE.CylinderGeometry(0.03, 0.03, 0.01, 1), sof);
  const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.16, 16, 10), glowMat("#fff1c4", 1.3)); lamp.position.set(0, 3.0, -1.5); R.add(lamp);
  // ================= the diagram studio =================
  const st = new THREE.MeshBasicMaterial({ map: studioTex("gelo", "#eaf4ff", "#c4dcf2") });
  for (let k = 0; k <= 6; k++) {
    const X = DX + 10 * k;
    const back = new THREE.Mesh(new THREE.PlaneGeometry(18, 14), st); back.position.set(X, 6, -4.5); back.layers.set(NOINK); R.add(back);
    b.add(boxGeo(V(X - 5, -0.01, -4.5), V(X + 5, 0.0, 14)), lam("studioFloorC", () => ({ color: "#d6e2ee" })));
  }
  const stand = (x: number, z: number, r = 0.5) => b.add(new THREE.CylinderGeometry(r, r * 1.1, 0.08, 36).translate(x, 0.04, z), lam("standC", () => ({ color: "#3a5f8a" })));
  // balloon
  const B0 = P.balloon;
  const bal = new THREE.Group();
  const bm = new THREE.Mesh(new THREE.SphereGeometry(0.42, 32, 20), lam("balloon", () => ({ color: "#e2453c" }))); bm.scale.set(1, 1.15, 1); bal.add(bm);
  const knot = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.08, 10), lam("balloon", () => ({ color: "#e2453c" }))); knot.position.y = -0.5; knot.rotation.x = Math.PI; bal.add(knot);
  bal.position.set(...B0); w.add("balloon", bal);
  b.add(new THREE.CylinderGeometry(0.008, 0.008, 0.62, 6).translate(B0[0], 0.36, B0[2]), lam("string", () => ({ color: "#3a3d47" })));
  stand(B0[0], B0[2], 0.35);
  // beaker: glass, water that turns into (bigger) ice
  const K0 = P.beaker;
  const bk = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 1.15, 40, 1, true), glassMat("#eaf6ff", 0.22)); bk.position.set(K0[0], 0.62, K0[2]); bk.renderOrder = 4; R.add(bk);
  const bkr = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.CylinderGeometry(0.36, 0.36, 1.15, 40, 1)), new THREE.LineBasicMaterial({ color: "#5a7a9a" })); bkr.position.copy(bk.position); R.add(bkr);
  const wat = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.6, 40), new THREE.MeshLambertMaterial({ color: "#4aa8f0", transparent: true, opacity: 0.85 }));
  wat.geometry.translate(0, 0.3, 0); wat.position.set(K0[0], 0.05, K0[2]); w.add("water", wat); w.mats.water = wat.material as THREE.Material;
  stand(K0[0], K0[2], 0.5);
  // molecules
  const mols = new THREE.Group();
  for (let i = 0; i < HEXN; i++) { const m = molecule(); m.userData.i = i; mols.add(m); }
  w.add("mols", mols);
  // the line of people stands on the studio floor (cast) - a little stage line
  b.add(boxGeo(V(P.line[0] - 3.2, 0, P.line[2] - 0.4), V(P.line[0] + 3.2, 0.02, P.line[2] + 0.4)), lam("lineMat", () => ({ color: "#b8cce0" })));
  // the x-ray bottle
  const BT = P.bottle;
  const glass = new THREE.Mesh(bottleGeo(), glassMat("#c8f0d0", 0.3)); glass.position.set(...BT); glass.renderOrder = 4; w.add("bottle", glass);
  const gr = new THREE.LineSegments(new THREE.EdgesGeometry(bottleGeo(), 20), new THREE.LineBasicMaterial({ color: "#3f8a4a" })); gr.position.set(...BT); w.add("bottleRim", gr);
  const liq = new THREE.Mesh(liquidGeo(1.36), new THREE.MeshLambertMaterial({ color: "#7a3a1a", transparent: true, opacity: 0.9 })); liq.position.set(...BT); w.add("liquid", liq); w.mats.liquid = liq.material as THREE.Material;
  const plug = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.3, 20), glassMat("#d8c0a8", 0.9)); w.add("plug", plug);
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.06, 20), lam("cap", () => ({ color: "#e2453c" }))); w.add("cap", cap);
  stand(BT[0], BT[2], 0.5);
  // the glass with water + floating ice cube
  const G0 = P.glass;
  const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.24, 0.7, 36, 1, true), glassMat("#eaf6ff", 0.25)); cup.position.set(G0[0], 0.43, G0[2]); cup.renderOrder = 4; R.add(cup);
  const cupR = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.CylinderGeometry(0.28, 0.24, 0.7, 36, 1)), new THREE.LineBasicMaterial({ color: "#5a7a9a" })); cupR.position.copy(cup.position); R.add(cupR);
  const cw = new THREE.Mesh(new THREE.CylinderGeometry(0.265, 0.245, 0.45, 36), new THREE.MeshLambertMaterial({ color: "#4aa8f0", transparent: true, opacity: 0.7 })); cw.position.set(G0[0], 0.31, G0[2]); R.add(cw);
  const cube = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.2, 0.2), glassMat("#f4fbff", 0.92)); cube.renderOrder = 5;
  cube.add(new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(0.2, 0.2, 0.2)), new THREE.LineBasicMaterial({ color: "#5a8ab0" }))); w.add("cube", cube);
  stand(G0[0], G0[2], 0.45);
  // the frozen lake, cut away
  const L0 = P.lake, top = LAKE.top, bot = top - LAKE.d;
  const earth = lam("earth", () => ({ color: "#8a6a4a" })), snow = lam("snow", () => ({ color: "#f4f8ff" }));
  b.add(boxGeo(V(L0[0] - LAKE.w / 2 - 2.5, bot - 0.5, L0[2] - 1.5), V(L0[0] + LAKE.w / 2 + 2.5, bot, L0[2] + 1.0)), earth);
  for (const s of [-1, 1]) {
    b.add(boxGeo(V(L0[0] + s * (LAKE.w / 2 + 1.25) - 1.25, bot, L0[2] - 1.5), V(L0[0] + s * (LAKE.w / 2 + 1.25) + 1.25, top, L0[2] + 1.0)), earth);
    b.add(boxGeo(V(L0[0] + s * (LAKE.w / 2 + 1.25) - 1.25, top, L0[2] - 1.5), V(L0[0] + s * (LAKE.w / 2 + 1.25) + 1.25, top + 0.12, L0[2] + 1.0)), snow);
    for (let i = 0; i < 2; i++) { const tr = new THREE.Mesh(new THREE.ConeGeometry(0.35, 1.1, 10), lam("pineSnow", () => ({ color: "#5f8f6a" }))); tr.position.set(L0[0] + s * (LAKE.w / 2 + 0.8 + 0.9 * i), top + 0.65, L0[2] - 0.8 + 0.4 * i); R.add(tr); }
  }
  b.add(boxGeo(V(L0[0] - LAKE.w / 2, bot, L0[2] - 1.5), V(L0[0] + LAKE.w / 2, bot + 0.04, L0[2] + 1.0)), lam("lakeBed", () => ({ color: "#6a5238" })));
  const lw = new THREE.Mesh(new THREE.BoxGeometry(LAKE.w, LAKE.d - LAKE.ice, 2.5), new THREE.MeshLambertMaterial({ color: "#2f7fc0", transparent: true, opacity: 0.7, depthWrite: false }));
  lw.position.set(L0[0], bot + (LAKE.d - LAKE.ice) / 2, L0[2] - 0.25); lw.renderOrder = 3; R.add(lw);
  const lid = new THREE.Mesh(new THREE.BoxGeometry(LAKE.w, LAKE.ice, 2.5), lam("lakeIce", () => ({ color: "#dff2ff" }))); lid.geometry.translate(0, -LAKE.ice / 2, 0); lid.position.set(L0[0], top, L0[2] - 0.25); w.add("lid", lid);
  for (let i = 0; i < 6; i++) { const r = new THREE.Mesh(new THREE.SphereGeometry(0.14 + 0.08 * hh(i, 1), 10, 8), lam("rock", () => ({ color: "#7a7a84" }))); r.position.set(L0[0] - 1.4 + 0.55 * i, bot + 0.07, L0[2] - 0.9 + 0.4 * hh(i, 2)); R.add(r); }
  void bn; void prop;
};

export const frame = (id: number, t: number, w: BaseWorld) => {
  const o = w.obj;
  // freezer door: shut until the bang, then thrown open
  const dr = id === 3 ? doorAt(t) : id === 4 ? 1 : 0;
  o.door.rotation.y = dr * 1.9 * (1 + 0.08 * Math.sin(Math.min(1, dr) * 9) * (1 - dr));
  o.soda.visible = id === 3 || id === 4;
  o.sign.visible = id === 13; o.tape.visible = id === 13;
  // balloon shrinks
  const sh = id === 5 ? shrinkAt(t) : 0;
  o.balloon.scale.setScalar(1 - 0.32 * sh);
  ((o.balloon.children[0] as THREE.Mesh).material as THREE.MeshLambertMaterial).color.set(sh > 0.5 ? "#c4504a" : "#e2453c");
  // beaker: freeze + grow (exaggerated so the 9 % reads)
  const fz = id === 6 ? freezeAt(t) : 0;
  o.water.scale.set(1, 1 + 0.15 * fz, 1);
  const wm = w.mats.water as THREE.MeshLambertMaterial; wm.color.set("#4aa8f0").lerp(new THREE.Color("#e2f4ff"), fz); wm.opacity = 0.85 - 0.1 * fz;
  // molecules: jumble -> honeycomb
  const lt = id === 7 ? latticeAt(t) : 0, M = P.mol;
  o.mols.children.forEach((m) => {
    const i = m.userData.i as number;
    const wob = (1 - lt) * 0.06;
    const x = lerp(JUMBLE[i][0], HEX[i][0] * 1.08, lt) + wob * Math.sin(t * 5 + i * 1.9), y = lerp(JUMBLE[i][1], HEX[i][1] * 1.08, lt) + wob * Math.cos(t * 4.3 + i * 2.3);
    m.position.set(M[0] + x, M[1] + y, M[2]);
    m.rotation.set(0, 0, (1 - lt) * (t * 2 + i) + lt * (i % 2 ? Math.PI / 3 : 0));
  });
  // the bottle: liquid turns to ice, an ice plug pushes up the neck, then the glass shatters
  const BT = P.bottle, bi = id === 9 ? bottleIce(t) : 0, bu = id === 9 ? burstAt(t) : 0;
  const lm = w.mats.liquid as THREE.MeshLambertMaterial; lm.color.set("#7a3a1a").lerp(new THREE.Color("#c8a080"), bi);
  o.bottle.visible = bu === 0; o.bottleRim.visible = bu === 0;
  o.plug.visible = bi > 0.3;
  const push = clamp01((bi - 0.3) / 0.7);
  o.plug.position.set(BT[0], BT[1] + 1.28 + 0.12 * push, BT[2]);
  o.cap.position.set(BT[0] + 0.5 * bu, BT[1] + 1.44 + 0.12 * push + 1.2 * bu - 1.6 * bu * bu, BT[2] + 0.3 * bu); o.cap.rotation.z = 6 * bu;
  o.liquid.scale.set(1 + 0.04 * push, 1, 1 + 0.04 * push);
  // the ice cube bobs with ~90 % under water
  const G0 = P.glass;
  o.cube.position.set(G0[0] + 0.03 * Math.sin(t * 1.3), 0.49 + 0.01 * Math.sin(t * 2.1), G0[2]); o.cube.rotation.set(0.05 * Math.sin(t * 1.7), t * 0.4, 0.05 * Math.cos(t * 1.4));
  // the lake lid forms in shot 11
  const lk = id === 11 ? lidAt2(t) : 1;
  o.lid.scale.set(1, Math.max(0.02, lk), 1);
};

// ---------------- cast ----------------
const JUNINHO: Outfit = { jacket: "#5ec2e0", pants: "#3f6fb5", boots: "#f4f1ea", hat: "hair", hair: "#2a1e18", skin: SKINS[1], build: "kid" };
const DAD: Outfit = { jacket: "#8fb0d8", pants: "#5a7aa8", boots: "#3a2a22", hat: "hair", hair: "#3a2418", moustache: "#3a2418", skin: SKINS[2], buttons: "#ffffff", build: "stout" };
const MOM: Outfit = { jacket: "#e88ab0", pants: "#c25a8a", boots: "#f4f1ea", hat: "hair", hair: "#7a3a1a", dress: "#f0a0c0", skin: SKINS[0] };
const LINE: Outfit[] = [
  { jacket: "#e2453c", pants: "#2e3340", boots: "#241c18", hat: "hair", hair: "#2a1e18", skin: SKINS[3] },
  { jacket: "#f2c94a", pants: "#2e3340", boots: "#241c18", hat: "hair", hair: "#c0502a", dress: "#f2d46a", skin: SKINS[0] },
  { jacket: "#5ec27a", pants: "#2e3340", boots: "#241c18", hat: "cap", cap: "#3f6fb5", skin: SKINS[2] },
  { jacket: "#c59bff", pants: "#2e3340", boots: "#241c18", hat: "hair", hair: "#1a1410", dress: "#d8b0ff", skin: SKINS[1] },
  { jacket: "#f08a2c", pants: "#2e3340", boots: "#241c18", hat: "hair", hair: "#b8b8c0", skin: SKINS[2], moustache: "#d0d0d8" },
];
const bottleD = (p: Pen) => {
  p.poly([[85, 10], [115, 10], [115, 50], [140, 80], [140, 190], [60, 190], [60, 80], [85, 50]], "#7a3a1a", 8);
  p.poly([[83, 2], [117, 2], [117, 14], [83, 14]], "#e2453c", 6);
  p.poly([[64, 110], [136, 110], [136, 150], [64, 150]], "#e2453c", 0);
};
const shardD = (k: number) => (p: Pen) => { const a = k * 1.7; p.poly([[100 + 70 * Math.cos(a), 100 + 60 * Math.sin(a)], [100 + 60 * Math.cos(a + 2.2), 100 + 80 * Math.sin(a + 2.2)], [100 + 50 * Math.cos(a + 4), 100 + 40 * Math.sin(a + 4)]], "#c8f0d0", 7); };
const thermoD = (lvl: number) => (p: Pen) => {
  p.poly([[80, 10], [120, 10], [120, 150], [80, 150]], "#ffffff", 8); p.ell(100, 170, 26, 26, "#e2453c", 8);
  p.poly([[92, 150 - 130 * lvl], [108, 150 - 130 * lvl], [108, 160], [92, 160]], "#e2453c", 0);
  for (let i = 0; i < 6; i++) p.stroke([[120, 30 + 22 * i], [135, 30 + 22 * i]], 5);
};
const snowD = (p: Pen) => { p.stroke([[100, 30], [100, 170]], 14, "#ffffff"); p.stroke([[40, 65], [160, 135]], 14, "#ffffff"); p.stroke([[160, 65], [40, 135]], 14, "#ffffff"); };
const fishD = (col: string, happy: boolean, k: number) => (p: Pen) => {
  const fin = 14 * Math.sin(k);
  p.poly([[40, 60], [10, 30 + fin], [10, 90 - fin]], col, 7);
  p.ell(95, 60, 60, 36, col, 8);
  p.ell(125, 50, 9, 9, "#ffffff", 4); p.ell(127, 50, 4, 4, "#241726", 0);
  if (happy) p.arc(122, 66, 14, 9, 20, 160, 5); else p.stroke([[112, 70], [132, 70]], 5);
};
const hexD = (p: Pen) => {
  const s = 92, g = p.g; g.save(); g.globalAlpha = 0.6;
  for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
    const cx = 300 + (i + (j & 1 ? 0.5 : 0)) * Math.sqrt(3) * s, cy = 300 - j * 1.5 * s;
    const pts: [number, number][] = []; for (let k = 0; k < 6; k++) { const a = Math.PI / 6 + (k * Math.PI) / 3; pts.push([cx + s * Math.cos(a), cy - s * Math.sin(a)]); }
    p.poly(pts, null, 7);
  }
  g.restore();
};

export const stage = (id: number, t: number, cam: CamInfo): Stage => {
  const { out, put, fx, burst } = director(t, cam);
  const F0 = P.fridge;
  switch (id) {
    case 1: {
      put({ i: 1, o: JUNINHO }, P.juninho, { expr: t > W.so - 0.1 ? "grin" : "smile", look: 0.6, wave: 0.7 }, 0.82);
      if (t < W.congelador + 0.6) fx("bottle", bottleD, [P.juninho[0] + 0.3 + 0.35 * clamp01((t - 1.5) / 1), 1.05 + 0.4 * clamp01((t - 1.5) / 1), P.juninho[2] + 0.1], 0.2, 0.3);
      break;
    }
    case 2: {
      put({ i: 1, o: JUNINHO }, P.sleeper, { mode: "sit", expr: "smile_closed", blink: 1, tilt: -14, headTilt: -8 }, 0.82, false);
      for (let i = 0; i < 3; i++) { const u = (t * 0.5 + i / 3) % 1; fx("zzz", zzzD, [P.sleeper[0] + 0.2 + 0.4 * u, 1.15 + 0.6 * u, P.sleeper[2] + 0.2], 0.12 + 0.1 * u, 0.12 + 0.1 * u); }
      break;
    }
    case 3: {
      const k = t > W.pa ? 1 : 0;
      P.family.forEach((at, i) => put({ i: 2 + i, o: [DAD, MOM, JUNINHO][i] }, at, { expr: k ? "shock" : "neutral", look: 0.6, tilt: k ? -4 : 0 }, i === 2 ? 0.82 : 1));
      burst(W.pa - 0.03, [F0[0], 1.62, F0[2] + 0.5], 1.6, "#ffffff");
      for (let i = 0; i < 8; i++) { const u = clamp01((t - W.pa) / 0.7); if (u > 0 && u < 1) fx("shard" + (i % 4), shardD(i), [F0[0] + (hh(i, 1) - 0.4) * 1.6 * u, 1.62 + 0.8 * u * (hh(i, 2) - 0.2) - 1.2 * u * u, F0[2] + 0.4 + 0.9 * u * hh(i, 3)], 0.09, 0.09, { rot: 8 * u + i }); }
      break;
    }
    case 4: {
      for (let i = 0; i < 9; i++) fx("shard" + (i % 4), shardD(i), [F0[0] - 0.3 + 0.07 * i, 1.38 + 0.01 * (i % 3), F0[2] - 0.1 + 0.15 * hh(i, 4)], 0.07, 0.07, { rot: i * 1.3 });
      for (let i = 0; i < 4; i++) fx("snow", snowD, [F0[0] - 0.3 + 0.2 * i, 1.75 + 0.03 * Math.sin(t * 2 + i), F0[2] - 0.05], 0.05, 0.05);
      break;
    }
    case 5: {
      const sh = shrinkAt(t);
      fx("thermo" + Math.round((1 - sh) * 8), thermoD(0.25 + 0.6 * Math.round((1 - sh) * 8) / 8), [P.balloon[0] + 0.65, 1.05, P.balloon[2]], 0.28, 0.5);
      if (sh > 0) for (let i = 0; i < 6; i++) fx("snow", snowD, [P.balloon[0] - 0.7 + 0.28 * i, 1.6 + 0.2 * Math.sin(t * 1.5 + i * 2), P.balloon[2] + 0.4], 0.07, 0.07);
      break;
    }
    case 6: if (freezeAt(t) > 0.2) for (let i = 0; i < 5; i++) fx("snow", snowD, [P.beaker[0] - 0.6 + 0.3 * i, 1.45 + 0.08 * Math.sin(t * 2 + i), P.beaker[2] + 0.3], 0.07, 0.07); break;
    case 7: if (latticeAt(t) > 0.6) fx("hex", hexD, [P.mol[0], P.mol[1], P.mol[2] - 0.1], 2.0, 2.0, { cw: 600, ch: 600 }); break;
    case 8: {
      const op = openAt(t), n = LINE.length;
      LINE.forEach((o, i) => put({ i: 6 + i, o }, [P.line[0] + (i - (n - 1) / 2) * lerp(0.4, 0.85, op), 0, P.line[2] + 0.05 * (i % 2)], { expr: op > 0.5 ? "grin" : "neutral", wave: op > 0.3 ? 0.9 : 0, look: 0 }));
      break;
    }
    case 9: {
      const bi = bottleIce(t), bu = burstAt(t), BT = P.bottle;
      if (bi > 0.7 && bu === 0) fx("crack", crackD, [BT[0] + 0.05, BT[1] + 0.6, BT[2] + 0.32], 0.2 * (bi - 0.6) * 2.5, 0.5 * (bi - 0.6) * 2.5);
      if (bi > 0.2) for (let i = 0; i < 4; i++) fx("snow", snowD, [BT[0] - 0.55 + 0.37 * i, 1.6 + 0.06 * Math.sin(t * 2 + i), BT[2] + 0.3], 0.07, 0.07);
      burst(W.estourou - 0.04, [BT[0], BT[1] + 0.7, BT[2] + 0.4], 1.8, "#ffffff");
      if (bu > 0) for (let i = 0; i < 14; i++) { const a = (i / 14) * Math.PI * 2; fx("shard" + (i % 4), shardD(i), [BT[0] + Math.cos(a) * (0.3 + 1.5 * bu), BT[1] + 0.7 + Math.sin(a) * (0.4 + 1.2 * bu) - 1.0 * bu * bu, BT[2] + 0.35 + 0.5 * bu * hh(i, 1)], 0.1, 0.1, { rot: a + 9 * bu }); }
      break;
    }
    case 11: case 12: case 14: {
      const L0 = P.lake, bot = LAKE.top - LAKE.d;
      const fishes: [string, number][] = [["#f08a2c", 0], ["#ffd84a", 1], ["#e2453c", 2], ["#5ec2e0", 3]];
      fishes.forEach(([col, i]) => {
        const sx = Math.sin(t * 0.6 + i * 1.7), happy = id === 14 || i % 2 === 0;
        const k = Math.round((t * 4 + i) % 4);
        fx(`fish${col}${happy}${k}`, fishD(col, happy, k), [L0[0] - 1.1 + 0.72 * i + 0.25 * sx, bot + 0.4 + 0.35 * hh(i, 3) + 0.05 * Math.sin(t * 2 + i), L0[2] + 0.6], 0.5, 0.3, { cw: 200, ch: 120, rot: id === 14 && i === 1 ? 0.2 * Math.sin(t * 6) : 0 });
      });
      if (id !== 12) for (let i = 0; i < 12; i++) { const u = (t * 0.25 + hh(i, 1)) % 1; fx("snow", snowD, [L0[0] - 4 + 8 * hh(i, 2), LAKE.top + 2.4 - 2.6 * u, L0[2] + 0.4 + 0.6 * hh(i, 3)], 0.07, 0.07); }
      break;
    }
    case 13: {
      put({ i: 1, o: JUNINHO }, [0.5, 0, -2.4], { expr: "nervous", look: 0.4, tilt: 3 }, 0.82);
      put({ i: 3, o: MOM }, [0.05, 0, -3.1], { expr: "stern", look: 0.5, wave: 0.5 });
      break;
    }
  }
  void glowMat;
  return out;
};
export type { V3 };
