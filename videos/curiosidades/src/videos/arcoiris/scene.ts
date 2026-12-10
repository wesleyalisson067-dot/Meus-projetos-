// "O pote de ouro do Pedrinho": the countryside (road, hill, river + bridge, puddles, trees), the rainbow anchored to
// the viewer, the cloud deck + airplane, the studio (the giant drop; the 42-degree diagram with the rain curtain);
// cast + 2D effects (the bicycle is a card).
import * as THREE from "three";
import { Batch, boxGeo, V, lam, prop } from "../bridge/build";
import { NOINK } from "../bridge/ink";
import { Pen, SKINS, Outfit } from "../bridge/toon";
import { BaseWorld, Stage, CamInfo, studioTex, glassMat, glowMat } from "../common/world";
import { director } from "../common/castkit";
import { V3, hh, clamp01 } from "../common/engine";
import { W, P, DX, DROP_R, RB, BANDS, rainbowFor, eyeOf, rideZ, riding, walkX } from "./story";

const rainbowMesh = (top: boolean) => {
  const g = new THREE.Group(), bw = 0.012;
  BANDS.forEach((c, i) => {
    const m = new THREE.Mesh(new THREE.TorusGeometry(1 - i * bw, bw * 0.55, 6, 220), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: top ? 0.8 : 0.55, depthWrite: false, depthTest: !top }));
    m.renderOrder = top ? 20 : 2; g.add(m);
  });
  g.traverse((o) => o.layers.set(NOINK));
  return g;
};
const planeMesh = () => {
  const g = new THREE.Group(), white = lam("planeW", () => ({ color: "#f4f6fa" })), blue = lam("planeB", () => ({ color: "#3a6fd0" }));
  const fus = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.6, 9, 20), white); fus.rotation.x = Math.PI / 2; g.add(fus);
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.75, 20, 12), white); nose.position.z = -4.5; nose.scale.z = 1.6; g.add(nose);
  const wing = new THREE.Mesh(new THREE.BoxGeometry(13, 0.18, 1.8), white); wing.position.set(0, -0.2, -0.4); g.add(wing);
  const tail = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.14, 1.0), white); tail.position.set(0, 0.1, 4.1); g.add(tail);
  const fin = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.8, 1.2), blue); fin.position.set(0, 1.0, 4.1); g.add(fin);
  const stripe = new THREE.Mesh(new THREE.CylinderGeometry(0.77, 0.77, 7, 20, 1, true, -0.3, 0.6), blue); stripe.rotation.set(Math.PI / 2, 0, Math.PI / 2); g.add(stripe);
  for (const s of [-1, 1]) { const en = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, 1.4, 14), blue); en.rotation.x = Math.PI / 2; en.position.set(s * 3, -0.6, -0.8); g.add(en); }
  g.traverse((o) => { if ((o as THREE.Mesh).isMesh) (o as THREE.Mesh).castShadow = true; });
  return g;
};

export const build = (R: THREE.Group, b: Batch, bn: Batch, w: BaseWorld) => {
  // ================= the countryside =================
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(3000, 3000), lam("meadow", () => ({ color: "#78b552" })));
  ground.rotation.x = -Math.PI / 2; ground.position.set(0, -0.01, -600); ground.receiveShadow = true; R.add(ground);
  b.add(boxGeo(V(-1.6, 0, -700), V(1.6, 0.02, 40)), lam("road", () => ({ color: "#8a8478" })));
  for (let z = 30; z > -700; z -= 6) b.add(boxGeo(V(-0.06, 0.02, z - 2), V(0.06, 0.025, z)), lam("roadLine", () => ({ color: "#f4efe6" })));
  // the river + bridge
  const rz = P.river;
  b.add(boxGeo(V(-900, 0.005, rz - 5), V(900, 0.03, rz + 5)), lam("river", () => ({ color: "#3d8fc8" })));
  b.add(boxGeo(V(-2.2, 0.3, rz - 7), V(2.2, 0.45, rz + 7)), lam("bridge", () => ({ color: "#a8754a" })));
  for (const s of [-1, 1]) b.add(boxGeo(V(s * 2.1 - 0.06, 0.45, rz - 7), V(s * 2.1 + 0.06, 1.2, rz + 7)), lam("rail", () => ({ color: "#6a3e24" })));
  // the hill on the left + far hills
  const hill = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), lam("hillA", () => ({ color: "#5f9a4a" }))); hill.scale.set(14, 6, 14); hill.position.set(...P.hill); R.add(hill);
  for (let i = 0; i < 22; i++) {
    const a = -Math.PI * 0.1 - Math.PI * 0.8 * (i / 21), d = 380 + 80 * hh(i, 1);
    const h = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), lam("hillFar", () => ({ color: "#6aa858" })));
    h.scale.set(60 + 40 * hh(i, 2), 14 + 16 * hh(i, 3), 50); h.position.set(Math.cos(a) * d, -0.5, Math.sin(a) * d - 60); R.add(h);
  }
  for (let i = 0; i < 70; i++) { const s = i % 2 ? 1 : -1, z = 20 - i * 9 - 4 * hh(i, 1); if (Math.abs(z - rz) < 9) continue; prop(b, {}, "tree_default", s * (4 + 8 * hh(i, 2)), 0, z, 4 + 2.5 * hh(i, 3)); }
  for (let i = 0; i < 10; i++) { const p = new THREE.Mesh(new THREE.CircleGeometry(1, 20), lam("puddle", () => ({ color: "#9ec4e8" }))); p.rotation.x = -Math.PI / 2; p.scale.set(0.5 + 0.6 * hh(i, 4), 0.3 + 0.3 * hh(i, 5), 1); p.position.set((hh(i, 6) - 0.5) * 2.6, 0.03, 10 - i * 25); R.add(p); }
  w.add("rainbow", rainbowMesh(false));
  // ================= the cloud deck + airplane (high above) =================
  const deck = new THREE.Mesh(new THREE.PlaneGeometry(4000, 4000), lam("deck", () => ({ color: "#f6f8fc" }))); deck.rotation.x = -Math.PI / 2; deck.position.set(0, P.deck, -600); R.add(deck);
  for (let i = 0; i < 90; i++) { const c = new THREE.Mesh(new THREE.SphereGeometry(1, 14, 8), lam("deckPuff", () => ({ color: "#ffffff" }))); c.scale.set(14 + 12 * hh(i, 1), 4 + 4 * hh(i, 2), 12 + 10 * hh(i, 3)); c.position.set((hh(i, 4) - 0.5) * 500, P.deck, -40 - 400 * hh(i, 5)); R.add(c); }
  const pl = planeMesh(); pl.position.set(...P.plane); w.add("plane", pl);
  w.add("ringHigh", rainbowMesh(true));
  // ================= the studio =================
  const st = new THREE.MeshBasicMaterial({ map: studioTex("arco", "#f2f6ff", "#d0dcf4") });
  for (const X of [DX, DX + 10]) {
    const back = new THREE.Mesh(new THREE.PlaneGeometry(22, 14), st); back.position.set(X, 6, -4.5); back.layers.set(NOINK); R.add(back);
    b.add(boxGeo(V(X - 5, -0.01, -4.5), V(X + 5, 0.0, 14)), lam("studioFloorA", () => ({ color: "#dfe4f0" })));
  }
  // the giant drop + the sun it is lit by
  const D0 = P.drop;
  const drop = new THREE.Mesh(new THREE.SphereGeometry(DROP_R, 48, 32), glassMat("#cfe9ff", 0.35)); drop.position.set(...D0); drop.renderOrder = 4; R.add(drop);
  const dr = new THREE.Mesh(new THREE.TorusGeometry(DROP_R, 0.012, 6, 96), lam("dropRim", () => ({ color: "#4a7ab0" }))); dr.position.set(D0[0], D0[1], D0[2] + 0.01); R.add(dr);
  const hl = new THREE.Mesh(new THREE.CircleGeometry(0.14, 20), glowMat("#ffffff", 1.2)); hl.position.set(D0[0] - 0.4, D0[1] + 0.5, D0[2] + DROP_R * 0.8); R.add(hl);
  const sun1 = new THREE.Mesh(new THREE.SphereGeometry(0.35, 24, 16), glowMat("#ffd27a", 1.8)); sun1.position.set(D0[0] - 2.9, D0[1] + 0.6 * DROP_R + 0.2, D0[2]); R.add(sun1);
  b.add(new THREE.CylinderGeometry(0.06, 0.08, D0[1] - DROP_R, 10).translate(D0[0], (D0[1] - DROP_R) / 2, D0[2]), lam("dropStand", () => ({ color: "#3a5f8a" })));
  // the 42-degree diagram: sun, rain curtain
  const sun2 = new THREE.Mesh(new THREE.SphereGeometry(0.42, 24, 16), glowMat("#ffd27a", 1.8)); sun2.position.set(...P.sun2); R.add(sun2);
  const drops = new THREE.Group();
  for (let i = 0; i < 12; i++) for (let j = 0; j < 11; j++) {
    const m = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 8), new THREE.MeshBasicMaterial({ color: "#a8c8e8" }));
    m.scale.y = 1.3; m.position.set(P.curtain + i * 0.27 + 0.05 * hh(i * 11 + j, 1), 0.3 + j * 0.27 + 0.05 * hh(i * 11 + j, 2), -1.8); m.userData.ij = [i, j]; drops.add(m);
  }
  drops.traverse((o) => o.layers.set(NOINK));
  w.add("drops", drops);
  // a rain cloud above the curtain
  for (let i = 0; i < 6; i++) { const c = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 10), lam("rainCloud", () => ({ color: "#9aa4b8" }))); c.scale.set(0.8 + 0.3 * hh(i, 1), 0.5, 0.5); c.position.set(P.curtain + 0.3 + i * 0.6, 3.55 + 0.15 * Math.sin(i * 2), -1.9); R.add(c); }
  void bn;
};

const tmpV = new THREE.Vector3();
export const frame = (id: number, t: number, w: BaseWorld) => {
  const o = w.obj;
  const rbOn = (id >= 1 && id <= 6) || id === 11 || id === 12;
  o.rainbow.visible = rbOn;
  if (rbOn) {
    const eye = eyeOf(id, t), { c, r } = rainbowFor(eye);
    o.rainbow.position.set(...c); o.rainbow.scale.setScalar(r); o.rainbow.lookAt(tmpV.set(...eye));
    // the rainbow rises from behind the hill in shot 3
    const k = id === 3 ? clamp01((t - (W.arco - 0.4)) / 1.2) : 1;
    o.rainbow.children.forEach((m) => { ((m as THREE.Mesh).material as THREE.MeshBasicMaterial).opacity = 0.55 * k; });
  }
  o.ringHigh.visible = id === 13; o.plane.visible = id === 13;
  if (id === 13) {
    const c: V3 = [0, P.deck + 1, -60];
    o.ringHigh.position.set(...c); o.ringHigh.scale.setScalar(24 + 0.6 * Math.sin(t)); o.ringHigh.lookAt(tmpV.set(0, 466, 26));
    o.plane.position.set(P.plane[0] + 0.3 * Math.sin(t * 0.7), P.plane[1] + 0.2 * Math.sin(t * 1.1), P.plane[2]); o.plane.rotation.set(0.02 * Math.sin(t), 0, 0.03 * Math.sin(t * 0.8));
  }
  // the curtain: drops at ~42 degrees from the anti-solar line shine in colour
  const ex = walkX(id, t), ey = 1.25, S2 = P.sun2;
  const a0 = Math.atan2(ey - S2[1], ex - S2[0]);
  o.drops.children.forEach((m) => {
    const dev = ((Math.atan2(m.position.y - ey, m.position.x - ex) - a0) * 180) / Math.PI;
    const k = Math.round((44 - dev) / 1.2);
    const mat = (m as THREE.Mesh).material as THREE.MeshBasicMaterial;
    if (id >= 8 && id <= 10 && k >= 0 && k < BANDS.length) { mat.color.set(BANDS[k]).multiplyScalar(1.6); m.scale.set(1.5, 1.95, 1.5); } else { mat.color.set("#a8c8e8"); m.scale.set(1, 1.3, 1); }
  });
};

/** where the anti-solar + 41 deg line hits the curtain's middle (for the overlay rays) */
export const bandPoint = (id: number, t: number, x: number): V3 => {
  const ex = walkX(id, t), ey = 1.25, S2 = P.sun2, a = Math.atan2(ey - S2[1], ex - S2[0]) + (41 * Math.PI) / 180;
  return [x, ey + (x - ex) * Math.tan(a), -1.8];
};

// ---------------- cast ----------------
const PEDRO: Outfit = { jacket: "#f2c94a", pants: "#3f6fb5", boots: "#e2453c", hat: "cap", cap: "#e2453c", skin: SKINS[1], build: "kid" };
const PILOT: Outfit = { ...PEDRO, cap: "#2e3340", jacket: "#3f6fb5", buttons: "#ffd84a" };
const BIA: Outfit = { jacket: "#c59bff", pants: "#2e3340", boots: "#f4f1ea", hat: "hair", hair: "#2a1e18", dress: "#d8b0ff", skin: SKINS[3], build: "kid" };
const bikeD = (k: number) => (p: Pen) => {
  const wheel = (cx: number) => { p.ell(cx, 190, 62, 62, null, 9); for (let s = 0; s < 4; s++) { const a = (s * Math.PI) / 4 + k * 0.5; p.stroke([[cx - 58 * Math.cos(a), 190 - 58 * Math.sin(a)], [cx + 58 * Math.cos(a), 190 + 58 * Math.sin(a)]], 3); } };
  wheel(80); wheel(320);
  p.stroke([[80, 190], [175, 105], [290, 105], [320, 190]], 12, "#e2453c");
  p.stroke([[175, 105], [205, 190], [80, 190]], 12, "#e2453c");
  p.stroke([[205, 190], [290, 105]], 12, "#e2453c");
  p.stroke([[290, 105], [282, 60], [255, 52]], 9);
  p.stroke([[160, 80], [200, 80]], 14);
  const a = k * 1.05; p.stroke([[205 + 26 * Math.cos(a), 190 + 26 * Math.sin(a)], [205 - 26 * Math.cos(a), 190 - 26 * Math.sin(a)]], 9);
};
const qmD = (p: Pen) => { const g = p.g; g.fillStyle = "#ffd84a"; g.strokeStyle = "#241726"; g.lineWidth = 12; g.font = "900 150px 'DejaVu Sans', sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.strokeText("?", 100, 105); g.fillText("?", 100, 105); };
const potD = (p: Pen) => { p.poly([[40, 90], [160, 90], [150, 180], [50, 180]], "#2e3340", 8); for (let i = 0; i < 6; i++) p.ell(55 + i * 18, 82 - 8 * (i % 2), 16, 12, "#ffd84a", 5); };
const toyPlaneD = (p: Pen) => { p.poly([[20, 100], [170, 92], [190, 100], [170, 108]], "#f4f6fa", 7); p.poly([[80, 100], [120, 40], [135, 40], [115, 100]], "#3a6fd0", 6); p.poly([[30, 98], [20, 70], [35, 70], [48, 98]], "#3a6fd0", 6); };
const shadowPlaneD = (p: Pen) => { const g = p.g; g.save(); g.globalAlpha = 0.45; p.poly([[100, 10], [110, 80], [190, 100], [110, 110], [105, 170], [130, 190], [70, 190], [95, 170], [90, 110], [10, 100], [90, 80]], "#5a6478", 0); g.restore(); };

export const stage = (id: number, t: number, cam: CamInfo): Stage => {
  const { out, put, fx } = director(t, cam);
  const k = Math.floor(t * 8) % 6;
  const rider = (z: number, expr: Parameters<typeof put>[2]["expr"], moving: boolean) => {
    const by = Math.abs(z - P.river) < 7 ? 0.45 : 0;
    fx("bike" + (moving ? k : 0), bikeD(moving ? k : 0), [0, 0.42 + by, z], 1.15, 0.75, { cw: 400, ch: 260 });
    put({ i: 1, o: PEDRO }, [0.02, 0.38 + by, z + 0.02], { mode: "sit", expr, look: -0.6, wave: 0.2, tilt: moving ? -6 : 0 }, 0.82, false);
  };
  switch (id) {
    case 1: case 2: case 4: case 5: rider(rideZ(id, t), id === 5 ? "angry" : id === 4 ? "nervous" : "grin", true); break;
    case 3: {
      const z = rideZ(3, t);
      if (t < W.saiu) { put({ i: 1, o: PEDRO }, [0.6, 0, 0.3], { expr: t > W.arco ? "shock" : "neutral", look: -0.7, wave: t > W.nascendo ? 0.9 : 0 }, 0.82); fx("bike0", bikeD(0), [-0.3, 0.42, 0.1], 1.15, 0.75, { cw: 400, ch: 260 }); }
      else rider(z, "grin", riding(3, t));
      if (t > W.arco - 0.2 && t < W.saiu) fx("pot", potD, [-0.2, 1.75 + 0.05 * Math.sin(t * 5), 0.3], 0.35, 0.35);
      break;
    }
    case 6: {
      put({ i: 1, o: PEDRO }, [0.5, 0, 0.3], { expr: "dazed", look: -0.5 }, 0.82);
      fx("bike0", bikeD(0), [-0.4, 0.42, 0.1], 1.15, 0.75, { cw: 400, ch: 260 });
      if (t > W.lugar - 0.2) fx("qm", qmD, [0.5, 1.75 + 0.05 * Math.sin(t * 4), 0.35], 0.35, 0.35);
      break;
    }
    case 8: case 9: case 10: put({ i: 1, o: PEDRO }, [walkX(id, t), 0, -1.5], { expr: id === 9 ? "grin" : "smile", look: 0.6, mode: id === 9 && t > W.anda && t < W.anda + 2 ? "stroll" : "stand", phase: (t * 1.8) % 1 }, 0.82); break;
    case 11: {
      put({ i: 1, o: PEDRO }, P.kids[0], { expr: "grin", look: -0.5 }, 0.82);
      put({ i: 2, o: BIA }, P.kids[1], { expr: "smile", look: -0.5 }, 0.82);
      break;
    }
    case 13: fx("shadowPlane", shadowPlaneD, [0, P.deck + 0.6, -60], 6, 6, { flat: true }); break;
    case 14: {
      put({ i: 1, o: PILOT }, [0.1, 0, 0], { expr: "grin", look: 0.3, wave: 0.9 }, 0.82);
      fx("toyPlane", toyPlaneD, [0.45 + 0.05 * Math.sin(t * 3), 1.42 + 0.05 * Math.sin(t * 4), 0.15], 0.45, 0.45, { rot: 0.15 * Math.sin(t * 3) });
      break;
    }
  }
  void RB;
  return out;
};
export type { V3 };
