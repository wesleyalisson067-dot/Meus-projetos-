// "Seu Zé e o trovão": the lake (rowboat, buoys with distance signs, hills, the dock), the dark studio (cloud, bolt,
// glowing channel, heated air, shock wave, the sun for scale), the football field; cast and 2D effects.
import * as THREE from "three";
import { Batch, boxGeo, V, lam, prop } from "../bridge/build";
import { ctex, rep } from "../bridge/paint";
import { NOINK } from "../bridge/ink";
import { Pen, SKINS, Outfit } from "../bridge/toon";
import { BaseWorld, Stage, CamInfo, textTex, studioTex, glassMat, glowMat } from "../common/world";
import { director, q } from "../common/castkit";
import { V3, hh, lerp, clamp01 } from "../common/engine";
import { W, P, DX, DX2, boltOn, heatAt, blastAt, rowAt, kickBall, countAt } from "./story";

const boatMesh = () => {
  const g = new THREE.Group();
  const sh = new THREE.Shape([new THREE.Vector2(-1.35, -0.5), new THREE.Vector2(0.85, -0.5), new THREE.Vector2(1.5, 0), new THREE.Vector2(0.85, 0.5), new THREE.Vector2(-1.35, 0.5)]);
  const hull = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: 0.42, bevelEnabled: false }), lam("hull", () => ({ color: "#c2453c" })));
  hull.rotation.x = -Math.PI / 2; hull.position.y = -0.12; hull.castShadow = true; g.add(hull);
  const inner = new THREE.Shape([new THREE.Vector2(-1.25, -0.4), new THREE.Vector2(0.8, -0.4), new THREE.Vector2(1.3, 0), new THREE.Vector2(0.8, 0.4), new THREE.Vector2(-1.25, 0.4)]);
  const top = new THREE.Mesh(new THREE.ShapeGeometry(inner), lam("hullIn", () => ({ color: "#8a5a34" })));
  top.rotation.x = -Math.PI / 2; top.position.y = 0.305; g.add(top);
  const rim = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: 0.05, bevelEnabled: false }), lam("hullRim", () => ({ color: "#f4efe6" })));
  rim.rotation.x = -Math.PI / 2; rim.position.y = 0.3; g.add(rim);
  for (const s of [-1, 1]) {
    const oar = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 1.8, 8), lam("oar", () => ({ color: "#d9a86a" })));
    oar.rotation.set(s * 1.1, 0, 0.25); oar.position.set(-0.1, 0.3, s * 0.85); oar.userData.s = s; oar.name = "oar"; g.add(oar);
  }
  return g;
};
const signTex = (s: string) => textTex("km" + s, [{ s, c: "#241726" }], "#ffd84a", 512, 256, "#241726");

export const build = (R: THREE.Group, b: Batch, bn: Batch, w: BaseWorld) => {
  // ================= the lake =================
  const water = new THREE.Mesh(new THREE.PlaneGeometry(900, 900), lam("lake", () => ({ color: "#3d7f8f" })));
  water.rotation.x = -Math.PI / 2; water.position.set(0, -0.02, -200); water.receiveShadow = true; R.add(water);
  // far shore: a ring of low hills with trees
  for (let i = 0; i < 26; i++) {
    const a = (i / 26) * Math.PI * 2, d = 150 + 30 * hh(i, 1);
    const h = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), lam("hill", () => ({ color: "#5f9a4a" })));
    h.scale.set(40 + 25 * hh(i, 2), 12 + 14 * hh(i, 3), 30); h.position.set(Math.cos(a) * d, -0.5, Math.sin(a) * d - 40); R.add(h);
  }
  // the near shore with the dock (x ~ 14)
  b.add(boxGeo(V(15, -0.3, -30), V(60, 0.25, 30)), lam("shore", () => ({ color: "#86b956" })));
  b.add(boxGeo(V(11, 0.22, -0.9), V(15.5, 0.3, 0.9)), lam("dock", () => ({ color: "#a8754a" })));
  for (const x of [11.3, 13.2, 15]) for (const z of [-0.8, 0.8]) b.add(boxGeo(V(x - 0.08, -0.5, z - 0.08), V(x + 0.08, 0.5, z + 0.08)), lam("dockPost", () => ({ color: "#6a3e24" })));
  for (const [x, z, h] of [[19, -6, 5], [22, 4, 6], [18, 9, 4.5], [25, -12, 5.5]] as V3[]) prop(b, {}, "tree_default", x, 0.25, z, h);
  // buoys with distance signs
  P.buoys.forEach((p, i) => {
    const by = new THREE.Mesh(new THREE.SphereGeometry(0.5, 16, 10), lam("buoy", () => ({ color: "#ff7a2a" }))); by.position.set(p[0], 0.15, p[2]); R.add(by);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 2.4, 8), lam("pole", () => ({ color: "#f4efe6" }))); pole.position.set(p[0], 1.3, p[2]); R.add(pole);
    const sg = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 1.2), new THREE.MeshBasicMaterial({ map: signTex(`${i + 1} km`) })); sg.position.set(p[0], 2.9, p[2]); R.add(sg);
    w.obj["sign" + i] = sg;
  });
  w.add("boat", boatMesh());
  // a low dark storm cloud deck over the far lake
  for (let i = 0; i < 14; i++) {
    const c = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 10), lam("stormCloud", () => ({ color: "#4a5064" })));
    c.scale.set(22 + 10 * hh(i, 4), 7 + 4 * hh(i, 5), 14); c.position.set(-60 + i * 9, 62 + 6 * hh(i, 6), -110 - 20 * hh(i, 7)); R.add(c);
  }
  // ================= the dark studio =================
  const S = P.sbolt;
  const back = new THREE.Mesh(new THREE.PlaneGeometry(30, 20), new THREE.MeshBasicMaterial({ map: studioTex("night", "#33407a", "#141a36") }));
  back.position.set(S[0], 7, -9); back.layers.set(NOINK); R.add(back);
  b.add(boxGeo(V(S[0] - 15, -0.01, -9), V(S[0] + 15, 0, 12)), lam("nightFloor", () => ({ color: "#2a3156" })));
  for (let i = 0; i < 9; i++) {
    const c = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 12), lam("studioCloud", () => ({ color: "#6a7290" })));
    c.scale.set(1.1 + 0.5 * hh(i, 1), 0.7 + 0.3 * hh(i, 2), 0.9); c.position.set(S[0] - 2.4 + i * 0.6, 4.7 + 0.3 * Math.sin(i * 1.7), S[2] - 0.4); R.add(c);
  }
  const ch = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 4.4, 10), glowMat("#fff6c8", 2.4)); ch.position.set(S[0], 2.3, S[2]); w.add("channel", ch);
  const halo = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 4.4, 32, 1, true), new THREE.MeshBasicMaterial({ color: new THREE.Color("#ff8a3a").multiplyScalar(1.3), transparent: true, opacity: 0.35, depthWrite: false, side: THREE.DoubleSide }));
  halo.position.set(S[0], 2.3, S[2]); w.add("halo", halo);
  const sun = new THREE.Mesh(new THREE.SphereGeometry(0.28, 32, 16), glowMat("#ffb347", 1.5)); sun.position.set(S[0] + 1.0, 2.75, S[2] - 0.6); w.add("sun", sun);
  // ================= the football field =================
  const fieldTex = ctex("field", 512, 1024, (g) => {
    for (let i = 0; i < 16; i++) { g.fillStyle = i % 2 ? "#5fa83e" : "#6cb84a"; g.fillRect(0, i * 64, 512, 64); }
    g.strokeStyle = "#ffffff"; g.lineWidth = 8; g.strokeRect(20, 20, 472, 984); g.beginPath(); g.moveTo(20, 512); g.lineTo(492, 512); g.stroke(); g.beginPath(); g.arc(256, 512, 80, 0, 7); g.stroke();
  });
  b.add(boxGeo(V(DX2 - 22, -0.01, -60), V(DX2 + 22, 0, 8)), lam("fieldOut", () => ({ color: "#5fa83e" })));
  const field = new THREE.Mesh(new THREE.PlaneGeometry(30, 56), new THREE.MeshLambertMaterial({ map: fieldTex })); field.rotation.x = -Math.PI / 2; field.position.set(DX2, 0.005, -26); R.add(field);
  for (const x of [-1.8, 1.8]) b.add(boxGeo(V(DX2 + x - 0.06, 0, -52.05), V(DX2 + x + 0.06, 2.4, -51.95)), lam("goal", () => ({ color: "#ffffff" })));
  b.add(boxGeo(V(DX2 - 1.86, 2.34, -52.05), V(DX2 + 1.86, 2.44, -51.95)), lam("goal", () => ({ color: "#ffffff" })));
  for (const [x, z, h] of [[DX2 - 20, -40, 6], [DX2 + 19, -30, 5], [DX2 + 21, -50, 6.5], [DX2 - 19, -20, 5]] as V3[]) prop(b, {}, "tree_default", x, 0, z, h);
  void bn; void glassMat; void rep;
};

export const frame = (id: number, t: number, w: BaseWorld) => {
  const o = w.obj;
  const x = id >= 12 ? rowAt(t) : 0;
  o.boat.position.set(x, 0, 0);
  const rowing = id >= 12, sp = id === 14 ? 9 : 3;
  o.boat.children.forEach((c) => { if (c.name === "oar") { const s = c.userData.s; c.rotation.set(s * (1.1 + (rowing ? 0.15 * Math.sin(t * sp) : 0)), rowing ? 0.5 * Math.sin(t * sp) : 0, 0.25); } });
  o.boat.rotation.z = 0.02 * Math.sin(t * 1.7) + (id === 14 ? 0.06 : 0);
  // studio: channel flickers on, the halo grows (heat), then blows out (shock)
  const studio = id >= 7 && id <= 9;
  o.channel.visible = studio && (id !== 7 || boltOn(t, W.raio) || t > W.raio + 0.5);
  const r = id === 9 ? heatAt(t) + 2.2 * blastAt(t) : id === 8 ? heatAt(t) : 0.12;
  o.halo.visible = studio && id >= 8;
  o.halo.scale.set(r, 1, r);
  ((o.halo as THREE.Mesh).material as THREE.MeshBasicMaterial).opacity = id === 9 ? 0.35 * (1 - blastAt(t)) : 0.2 + 0.25 * clamp01((r - 0.12) / 0.25);
  o.sun.visible = id === 8 && t > W.cinco - 0.15;
  for (let i = 0; i < 3; i++) o["sign" + i].lookAt(o["sign" + i].position.x + 0.0, o["sign" + i].position.y, o["sign" + i].position.z + 10);
};

// ---------------- cast ----------------
const ZE: Outfit = { jacket: "#5a8a3a", pants: "#3a3a48", boots: "#3a2a22", hat: "cap", cap: "#e0c070", moustache: "#d8d8de", skin: SKINS[3], buttons: "#f4efe6", build: "stout" };
const CAIO: Outfit = { jacket: "#f2c94a", pants: "#3f6fb5", boots: "#2a2a30", hat: "hair", hair: "#2a1e18", skin: SKINS[1], build: "kid" };
const PLAYER: Outfit = { jacket: "#e2453c", pants: "#f4f4f0", boots: "#2a2a30", hat: "hair", hair: "#1a1410", skin: SKINS[3] };
const boltD = (seed: number) => (p: Pen) => {
  const pts: [number, number][] = [[260, 0]];
  let x = 260;
  for (let i = 1; i <= 9; i++) { x += (hh(i, seed) - 0.5) * 140; pts.push([x, i * 110]); }
  const g = p.g;
  g.save(); g.globalAlpha = 0.35; p.stroke(pts, 70, "#c8d8ff"); g.restore();
  p.stroke(pts, 30, "#ffffff");
  const br: [number, number][] = [pts[3], [pts[3][0] + 120, pts[3][1] + 120], [pts[3][0] + 90, pts[3][1] + 260]];
  p.stroke(br, 14, "#ffffff");
};
const ringD = (p: Pen) => { p.ell(200, 200, 180, 180, null, 22); const g = p.g; g.save(); g.strokeStyle = "#ffffff"; g.lineWidth = 12; g.beginPath(); g.arc(200, 200, 180, 0, 7); g.stroke(); g.restore(); };
const ballD = (p: Pen) => { p.ell(100, 100, 80, 80, "#ffffff", 10); p.poly([[100, 70], [125, 90], [115, 120], [85, 120], [75, 90]], "#241726", 0); };
const streakD = (p: Pen) => { const g = p.g; g.save(); g.globalAlpha = 0.6; p.stroke([[50, 0], [40, 200]], 6, "#dfe8f4"); g.restore(); };
const splashD = (k: number) => (p: Pen) => { for (let i = 0; i < 6; i++) { const a = -Math.PI * (0.15 + 0.7 * i / 5); p.ell(100 + Math.cos(a) * (40 + 10 * (k % 2)), 120 + Math.sin(a) * 60, 16, 22, "#e8f6ff", 5); } };

export const stage = (id: number, t: number, cam: CamInfo): Stage => {
  const { out, put, fx, burst } = director(t, cam);
  const bx = id >= 12 ? rowAt(t) : 0;
  const sit = (o: Outfit, i: number, at: V3, fo: Parameters<typeof put>[2], sc = 1) => put({ i, o }, [at[0] + bx, at[1], at[2]], { mode: "sit", ...fo }, sc, false);
  const both = (zeE: Parameters<typeof put>[2], caioE: Parameters<typeof put>[2]) => { sit(ZE, 1, P.ze, zeE); sit(CAIO, 2, P.caio, caioE, 0.82); };
  const bolt = (at: V3, h: number, t0: number, seed = 1) => { if (boltOn(t, t0)) fx("bolt" + seed, boltD(seed), [at[0], at[1] + h / 2, at[2]], h * 0.45, h, { cw: 520, ch: 1000 }); };
  switch (id) {
    case 1: both({ expr: "smile", wave: 0.85, look: 0.3 }, { expr: "nervous", look: -0.5 }); break;
    case 2: both({ expr: "smile_closed", wave: 0.3 }, { expr: "grin" }); break;
    case 3: both({ expr: t > W.clarao ? "shock" : "neutral" }, { expr: t > W.clarao ? "shock" : "nervous" }); bolt(P.bolt, 70, W.clarao); break;
    case 4: {
      const n = countAt(t);
      both({ expr: n ? "neutral" : "stern", wave: n ? 0.8 + 0.05 * Math.sin(t * 6) : 0.3, look: 0.4 }, { expr: "nervous", tilt: 2 * Math.sin(t * 20) });
      break;
    }
    case 5: both({ expr: "neutral" }, { expr: "shock" }); break;
    case 6: both({ expr: t > W.da ? "grin" : "smile", wave: 0.5 }, { expr: t > W.da ? "relief" : "nervous" }); break;
    case 7: {
      const S = P.sbolt;
      if (boltOn(t, W.raio) || t > W.raio + 0.5) fx("sbolt", boltD(3), [S[0], 2.3, S[2] + 0.05], 1.9, 4.4, { cw: 520, ch: 1000 });
      break;
    }
    case 9: {
      const S = P.sbolt, k = blastAt(t);
      for (let i = 0; i < 3; i++) { const u = clamp01(k * 1.4 - i * 0.2); if (u > 0 && u < 1) fx("ring", ringD, [S[0], 2.3, S[2] + 0.1], 0.6 + 6 * u, 0.6 + 6 * u, { cw: 400, ch: 400 }); }
      burst(W.explode - 0.05, [S[0], 2.3, S[2] + 0.2], 2.5, "#ffe29a");
      break;
    }
    case 10: {
      both({ expr: "neutral" }, { expr: "nervous" });
      bolt(P.bolt, 70, W.luz - 0.2, 2);
      break;
    }
    case 11: {
      const k = kickBall(t), pl = P.player;
      put({ i: 7, o: PLAYER }, pl, { expr: t > W.chutar ? "grin" : "smile", mode: k > 0 && k < 0.3 ? "stroll" : "stand", phase: 0.25, wave: 0.4 });
      put({ i: 2, o: CAIO }, P.fan, { expr: t > W.ouvir ? "shock" : "smile", look: 0.2 }, 0.82);
      fx("ball", ballD, [pl[0] + 0.3 + 3 * k, 0.12 + 6 * k * (1 - k) * 1.2, pl[2] + 6 * k], 0.24, 0.24);
      break;
    }
    case 12: case 13: case 14: {
      const fast = id === 14;
      both({ expr: fast ? "shock" : id === 13 && t > W.um2 ? "shock" : "stern", wave: 0.6 + 0.2 * Math.sin(t * (fast ? 9 : 3)) }, { expr: fast ? "shock" : "nervous", wave: fast ? 0.9 : 0.3 });
      if (id === 13) bolt(P.bolt2, 34, W.clarao2, 4);
      for (let i = 0; i < 40; i++) { const u = (t * 2.2 + hh(i, 1)) % 1; fx("rain", streakD, [cam.pos.x - 4 + 8 * hh(i, 2), 4 - 5 * u, cam.pos.z - 2 - 5 * hh(i, 3)], 0.04, 0.5, { cw: 100, ch: 200, soft: true }); }
      if (fast) for (let i = 0; i < 4; i++) { const k = Math.floor(t * 10 + i) % 3; fx("spl" + k, splashD(k), [bx - 1.3 - 0.2 * i, 0.15, (i % 2 ? 0.6 : -0.6)], 0.6, 0.45); }
      break;
    }
  }
  void q; void lerp;
  return out;
};
export type { V3 };
