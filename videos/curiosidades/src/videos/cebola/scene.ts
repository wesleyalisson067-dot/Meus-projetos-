// "O chef que chorou": the sets (contest stage, jurors' table, the diagram studio), the props that move (knives,
// the cell's shelf and molecules, the siren, the cold onion), and the cast + 2D effects per shot.
import * as THREE from "three";
import { Batch, boxGeo, V, lam } from "../bridge/build";
import { ctex, rep } from "../bridge/paint";
import { NOINK } from "../bridge/ink";
import { Pen, SKINS, Outfit } from "../bridge/toon";
import { BaseWorld, Stage, CamInfo, textTex, studioTex, glassMat, glowMat } from "../common/world";
import { director, tearD, steamD, lidAt, person, talk } from "../common/castkit";
import { V3, clamp01, lerp, hh, ramp } from "../common/engine";
import { W, P, DX, ONION_R, CELL, tearsAt, chopAt, slashAt, breakAt, mixAt, gasAt, rednessAt, cryAt } from "./story";

// ---------------- textures ----------------
const tilesTex = () => ctex("stageTiles", 512, 512, (g) => {
  for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { g.fillStyle = (x + y) % 2 ? "#e9e4da" : "#2f3550"; g.fillRect(x * 64, y * 64, 64, 64); }
});
const ringsTex = () => ctex("onionRings", 1024, 1024, (g) => {
  g.fillStyle = "#b4733c"; g.beginPath(); g.arc(512, 512, 510, 0, 7); g.fill();
  for (let i = 0; i < 9; i++) {
    const r = 490 - i * 52;
    g.fillStyle = i % 2 ? "#fbf3dc" : "#f2e6c2"; g.beginPath(); g.arc(512, 512 + i * 6, r, 0, 7); g.fill();
    g.strokeStyle = "rgba(170,140,90,.75)"; g.lineWidth = 7; g.beginPath(); g.arc(512, 512 + i * 6, r, 0, 7); g.stroke();
  }
  // tiny cells on the layers (honeycomb hint)
  g.strokeStyle = "rgba(190,160,110,.35)"; g.lineWidth = 3;
  for (let i = 0; i < 260; i++) { const a = (i * 2.399) % (Math.PI * 2), r = 40 + ((i * 53) % 430); const x = 512 + r * Math.cos(a), y = 540 + r * Math.sin(a); g.strokeRect(x - 9, y - 6, 18, 12); }
});
const eyeTex = (red: number, wet: number) => ctex(`eye${red}${wet}`, 1024, 800, (g) => {
  // a big cartoon eye with lids; red veins with `red`, a wet glint line with `wet`
  g.clearRect(0, 0, 1024, 800);
  g.fillStyle = "#ffe2c2"; g.beginPath(); g.ellipse(512, 400, 500, 380, 0, 0, 7); g.fill();
  g.fillStyle = red > 0 ? `rgb(255,${Math.round(250 - 70 * red)},${Math.round(250 - 80 * red)})` : "#ffffff";
  g.beginPath(); g.ellipse(512, 410, 380, 250, 0, 0, 7); g.fill();
  g.strokeStyle = "#241726"; g.lineWidth = 16; g.stroke();
  if (red > 0) { g.strokeStyle = `rgba(220,40,50,${0.8 * red})`; g.lineWidth = 6;
    for (let i = 0; i < 9; i++) { const a = (i / 9) * Math.PI * 2; g.beginPath(); g.moveTo(512 + 370 * Math.cos(a) * 0.95, 410 + 240 * Math.sin(a) * 0.95); g.lineTo(512 + 250 * Math.cos(a + 0.1), 410 + 160 * Math.sin(a + 0.1)); g.lineTo(512 + 200 * Math.cos(a - 0.05), 410 + 130 * Math.sin(a - 0.05)); g.stroke(); } }
  g.fillStyle = "#5a3a22"; g.beginPath(); g.arc(512, 410, 150, 0, 7); g.fill(); g.strokeStyle = "#241726"; g.lineWidth = 12; g.stroke();
  g.fillStyle = "#16101a"; g.beginPath(); g.arc(512, 410, 70, 0, 7); g.fill();
  g.fillStyle = "#ffffff"; g.beginPath(); g.arc(470, 365, 30, 0, 7); g.fill();
  // upper lid (squints a little when red)
  g.fillStyle = "#f5c9a0"; g.beginPath(); g.ellipse(512, 410 - 250 * (1 - 0.35 * red), 420, 120 + 70 * red, 0, Math.PI, 0); g.fill();
  g.strokeStyle = "#241726"; g.lineWidth = 16; g.beginPath(); g.ellipse(512, 410 - 250 * (1 - 0.35 * red) + 2, 420, 120 + 70 * red, 0, Math.PI, 0); g.stroke();
  for (let i = 0; i < 7; i++) { const x = 220 + i * 98; g.lineWidth = 12; g.beginPath(); g.moveTo(x, 410 - 250 * (1 - 0.35 * red) - 10); g.lineTo(x - 18 + i * 6, 120 + 60 * red - 30); g.stroke(); }
  // the tear gland bump at the outer corner + wet line on the lower lid
  if (wet > 0) { g.fillStyle = `rgba(143,212,255,${wet})`; g.beginPath(); g.ellipse(512, 655, 360, 26, 0, 0, Math.PI); g.fill(); }
});

// ---------------- props ----------------
const onionMesh = (r: number, cold = false) => {
  const gr = new THREE.Group();
  const body = new THREE.Mesh(new THREE.SphereGeometry(r, 32, 20), lam(cold ? "onionCold" : "onionSkin", () => ({ color: cold ? "#a9c8e8" : "#c78a4c" })));
  body.scale.set(1, 0.88, 1); body.castShadow = true; gr.add(body);
  const top = new THREE.Mesh(new THREE.ConeGeometry(r * 0.22, r * 0.5, 12), lam(cold ? "onionTopC" : "onionTop", () => ({ color: cold ? "#c8dcf0" : "#a8703c" })));
  top.position.y = r * 0.95; gr.add(top);
  for (let i = 0; i < 5; i++) { const l = new THREE.Mesh(new THREE.TorusGeometry(r * (0.98 - i * 0.003), r * 0.012, 4, 40, Math.PI), lam("onionLine", () => ({ color: "#8a5a30" })));
    l.rotation.set(0, (i / 5) * Math.PI, 0); l.scale.set(1, 0.88, 1); if (!cold) gr.add(l); }
  return gr;
};
const knife = () => {
  const g = new THREE.Group();
  const blade = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.07, 0.008), lam("blade", () => ({ color: "#d9dee6" })));
  blade.position.x = 0.16; g.add(blade);
  const handle = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.035, 0.03), lam("knifeH", () => ({ color: "#3a2a22" })));
  handle.position.x = -0.065; g.add(handle);
  return g;
};

export const build = (R: THREE.Group, b: Batch, bn: Batch, w: BaseWorld) => {
  // ================= the contest stage (origin) =================
  b.add(boxGeo(V(-9, -0.01, -6), V(9, 0, 6)), lam("stageTiles", () => ({ map: rep(tilesTex(), 6, 4) })));
  b.add(boxGeo(V(-9, 0, -5.4), V(9, 6, -5.0)), lam("stageBack", () => ({ color: "#2a3f8a" })));
  for (const x of [-6, -3, 0, 3, 6]) b.add(boxGeo(V(x - 0.08, 0, -5.0), V(x + 0.08, 6, -4.92)), lam("stageStripe", () => ({ color: "#3d57b0" })));
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 0.9), new THREE.MeshBasicMaterial({ map: textTex("superchef", [{ s: "SUPER CHEF", c: "#ffd84a" }], "#c2453c", 1024, 256, "#ffd84a") }));
  sign.position.set(0, 3.05, -4.9); R.add(sign);
  for (let i = 0; i < 9; i++) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 8), glowMat(i % 2 ? "#ffd84a" : "#ffffff", 1.8)); m.position.set(-1.8 + i * 0.45, 2.48, -4.88); R.add(m); }
  // side flats so wide shots never see the sky
  for (const s of [-1, 1]) b.add(boxGeo(V(s * 9 - 0.2, 0, -5.4), V(s * 9 + 0.2, 6, 6)), lam("stageSide", () => ({ color: "#24356f" })));
  // Brutus's station: counter, board, onions, a pot
  const steel = lam("steel", () => ({ color: "#c9ced6" })), wood = lam("boardWood", () => ({ color: "#d9a86a" }));
  b.add(boxGeo(V(-1.25, 0, -2.85), V(1.25, 0.9, -2.15)), lam("counterFront", () => ({ color: "#3b4766" })));
  b.add(boxGeo(V(-1.3, 0.9, -2.9), V(1.3, 0.93, -2.1)), steel);
  b.add(boxGeo(V(-0.3, 0.93, -2.62), V(0.3, 0.96, -2.28)), wood);
  b.add(new THREE.CylinderGeometry(0.17, 0.15, 0.22, 24).translate(-0.85, 1.04, -2.55), steel);
  b.add(new THREE.CylinderGeometry(0.11, 0.11, 0.01, 24).translate(0.85, 0.94, -2.5), lam("plateW", () => ({ color: "#f4f4ee" })));
  const pile = new THREE.Group();
  for (let i = 0; i < 5; i++) { const o = onionMesh(0.055); o.position.set(0.8 + 0.07 * Math.cos(i * 1.3), 0.99 + (i > 3 ? 0.06 : 0), -2.5 + 0.06 * Math.sin(i * 1.3)); pile.add(o); }
  w.add("pile", pile);
  const pileC = new THREE.Group();
  for (let i = 0; i < 5; i++) { const o = onionMesh(0.055, true); o.position.set(0.8 + 0.07 * Math.cos(i * 1.3), 0.99 + (i > 3 ? 0.06 : 0), -2.5 + 0.06 * Math.sin(i * 1.3)); pileC.add(o); }
  for (let i = 0; i < 6; i++) { const c = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.04, 0.04), glassMat("#e8f6ff", 0.6)); c.position.set(0.72 + 0.05 * i, 0.955, -2.38 - 0.02 * (i % 2)); c.rotation.y = i; pileC.add(c); }
  w.add("pileC", pileC);
  const board1 = onionMesh(0.06); board1.position.set(0.05, 1.0, -2.45); w.add("boardOnion", board1);
  const kn = knife(); kn.position.set(-0.12, 1.0, -2.42); w.add("knife", kn);
  // the jurors' table
  b.add(boxGeo(V(2.0, 0, -1.05), V(4.6, 0.76, -0.95)), lam("jurFront", () => ({ color: "#c2453c" })));
  b.add(boxGeo(V(1.95, 0.76, -1.4), V(4.65, 0.8, -0.9)), lam("jurTop", () => ({ color: "#f4f4ee" })));
  const jt = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 0.4), new THREE.MeshBasicMaterial({ map: textTex("jurados", [{ s: "JURADOS", c: "#ffffff" }], "#c2453c", 1024, 256, null) }));
  jt.position.set(3.3, 0.42, -0.94); R.add(jt);
  // ================= the diagram studio (DX..) =================
  const st = new THREE.MeshBasicMaterial({ map: studioTex("cebola", "#fff6e2", "#e6cfa6") });
  for (const X of [DX, DX + 10, DX + 20, DX + 30]) {
    const back = new THREE.Mesh(new THREE.PlaneGeometry(18, 14), st); back.position.set(X, 6, -4.5); back.layers.set(NOINK); R.add(back);
    b.add(boxGeo(V(X - 9, -0.01, -4.5), V(X + 9, 0.0, 14)), lam("studioFloor", () => ({ color: "#ead8b6" })));
  }
  // the cut-away onion: a back half-shell of skin + the cut face with rings, on a stand
  const O = P.onion;
  const shell = new THREE.Mesh(new THREE.SphereGeometry(ONION_R, 48, 32, Math.PI, Math.PI), lam("onionSkin", () => ({ color: "#c78a4c" })));
  shell.scale.set(1, 0.9, 1); shell.position.set(...O); shell.castShadow = true; R.add(shell);
  const face = new THREE.Mesh(new THREE.CircleGeometry(ONION_R, 64), new THREE.MeshLambertMaterial({ map: ringsTex() }));
  face.scale.set(1, 0.9, 1); face.position.set(O[0], O[1], O[2] + 0.001); R.add(face);
  const tip = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.35, 16, 1, false, Math.PI, Math.PI), lam("onionTop", () => ({ color: "#a8703c" })));
  tip.position.set(O[0], O[1] + ONION_R * 0.9 + 0.12, O[2]); R.add(tip);
  b.add(new THREE.CylinderGeometry(0.5, 0.6, 0.1, 40).translate(O[0], 0.05, O[2]), lam("stand", () => ({ color: "#5a8fc2" })));
  // the siren on top of the onion (shot 11)
  const siren = new THREE.Group();
  siren.add(new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.18, 0.08, 24), lam("sirenBase", () => ({ color: "#3a3d47" }))));
  const dome = new THREE.Mesh(new THREE.SphereGeometry(0.15, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), glowMat("#ff3b30", 1.0)); dome.position.y = 0.04; siren.add(dome);
  siren.position.set(O[0], O[1] + ONION_R * 0.9 + 0.32, O[2]); w.add("siren", siren); w.mats.dome = dome.material as THREE.Material;
  // the cell: a tall glass box with a shelf = two drawers; molecules as spheres
  const C = P.cell;
  const box = new THREE.Mesh(new THREE.BoxGeometry(CELL.w, CELL.h, CELL.d), glassMat("#d8f0d8", 0.18));
  box.position.set(...C); box.renderOrder = 3; R.add(box);
  const edges = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(CELL.w, CELL.h, CELL.d)), new THREE.LineBasicMaterial({ color: "#3f8a4a" }));
  edges.position.set(...C); R.add(edges);
  b.add(new THREE.CylinderGeometry(0.75, 0.85, 0.1, 40).translate(C[0], 0.05, C[2]), lam("stand", () => ({ color: "#5a8fc2" })));
  b.add(boxGeo(V(C[0] - 0.12, 0.1, C[2] - 0.12), V(C[0] + 0.12, C[1] - CELL.h / 2, C[2] + 0.12)), lam("stand", () => ({ color: "#5a8fc2" })));
  for (const s of [-1, 1]) { const half = new THREE.Mesh(new THREE.BoxGeometry(CELL.w / 2 - 0.02, 0.05, CELL.d - 0.04), lam("shelf", () => ({ color: "#7fb86a" }))); half.position.set(C[0] + s * CELL.w / 4, C[1], C[2]); w.add("shelf" + s, half); }
  const mols = new THREE.Group();
  for (let i = 0; i < 28; i++) {
    const enz = i < 14;
    const m = new THREE.Mesh(new THREE.SphereGeometry(0.055, 16, 10), lam(enz ? "molA" : "molB", () => ({ color: enz ? "#ff8a3d" : "#d6e04a" })));
    m.userData.i = i; mols.add(m);
  }
  w.add("mols", mols);
  const sk = knife(); sk.scale.setScalar(4.2); w.add("slashKnife", sk);
  // the giant eye (a card) is drawn by the cast; the two onions (normal x cold)
  const oN = onionMesh(0.32); oN.position.set(...P.oN); R.add(oN);
  const oG = onionMesh(0.32, true); oG.position.set(...P.oG); R.add(oG);
  for (let i = 0; i < 7; i++) { const c = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, 0.12), glassMat("#e8f6ff", 0.55)); c.position.set(P.oG[0] - 0.35 + 0.12 * i, 0.06, P.oG[2] + 0.25 + 0.06 * (i % 2)); c.rotation.y = i * 0.7; R.add(c); }
  for (const p of [P.oN, P.oG]) b.add(new THREE.CylinderGeometry(0.42, 0.45, 0.03, 32).translate(p[0], 0.015, p[2]), lam("plateW", () => ({ color: "#f4f4ee" })));
  const lk = knife(); lk.scale.setScalar(1.3); w.add("bigKnife", lk);
  void bn;
};

export const frame = (id: number, t: number, w: BaseWorld) => {
  const o = w.obj;
  const late = id === 14;
  o.pile.visible = !late; o.pileC.visible = late;
  // the station knife: chops in shot 3, rests otherwise
  const k = o.knife;
  if (id === 3) { const c = chopAt(t); k.position.set(-0.05, 1.0 + 0.09 * (1 - c), -2.42); k.rotation.set(0, 0, 0.35 * (1 - c)); }
  else { k.position.set(-0.12, 0.965, -2.36); k.rotation.set(Math.PI / 2, 0, 0.3); }
  o.boardOnion.visible = id !== 3 && id !== 14;
  // the cell
  const C = P.cell, br = id === 8 ? breakAt(t) : id > 8 ? 1 : 0, mx = id === 8 ? mixAt(t) : 0, gs = id === 8 ? gasAt(t) : 0;
  for (const s of [-1, 1]) {
    const sh = o["shelf" + s];
    sh.position.set(C[0] + s * (CELL.w / 4 + 0.06 * br), C[1] - 0.25 * br * br, C[2]);
    sh.rotation.set(0, 0, s * -0.6 * br);
  }
  o.mols.children.forEach((m) => {
    const i = m.userData.i as number, enz = i < 14;
    const x0 = (hh(i, 1) - 0.5) * (CELL.w - 0.2), y0 = enz ? 0.12 + hh(i, 2) * 0.6 : -0.12 - hh(i, 2) * 0.6, z0 = (hh(i, 3) - 0.5) * 0.3;
    const x1 = (hh(i, 4) - 0.5) * (CELL.w - 0.25), y1 = (hh(i, 5) - 0.5) * 1.3;
    const wob = 0.02 * Math.sin(t * 4 + i * 1.7);
    m.position.set(C[0] + lerp(x0, x1, mx) + wob, C[1] + lerp(y0, y1, mx) + wob, C[2] + z0);
    m.visible = gs < 0.6 + 0.4 * hh(i, 6);
    m.scale.setScalar(1 - 0.6 * gs);
  });
  const sk = o.slashKnife, sl = id === 8 ? slashAt(t) : 0;
  sk.visible = id === 8 && sl > 0 && sl < 1;
  sk.position.set(C[0] + 1.3 - 2.6 * sl, C[1] + 0.9 - 0.9 * sl, C[2] + 0.32); sk.rotation.set(0, 0, -0.5);
  // the siren flashes (shot 11)
  o.siren.visible = id === 11;
  const on = id === 11 && Math.floor((t - W.alarme) * 6) % 2 === 0 && t > W.alarme - 0.1;
  ((w.mats.dome as THREE.MeshBasicMaterial).color).set(on ? "#ff4a3a" : "#8a1a14").multiplyScalar(on ? 2.2 : 1);
  o.siren.rotation.y = t * 6;
  // the big knife slices the cold onion (shot 13)
  const bk = o.bigKnife, u = clamp01((t - (W.corta - 0.2)) / 0.5);
  bk.visible = id === 13;
  bk.position.set(P.oG[0] - 0.35, P.oG[1] + 0.55 - 0.5 * u, P.oG[2] + 0.12); bk.rotation.set(0, 0, -0.1);
};

// ---------------- cast ----------------
const BRUTUS = (tears = 0, flush = 0): Outfit => ({ jacket: "#f4f4ee", pants: "#2e3340", boots: "#241c18", hat: "toque", moustache: "#3a2418", skin: SKINS[2], buttons: "#2e3340", build: "stout", tears, flush });
const JUR: Outfit[] = [
  { jacket: "#7a4fb5", pants: "#2e3340", boots: "#3a2a22", hat: "hair", hair: "#c0502a", dress: "#8a5fc5", skin: SKINS[0] },
  { jacket: "#2f6fa5", pants: "#2e3340", boots: "#241c18", hat: "hair", hair: "#2a1e18", skin: SKINS[3], glasses: 0 },
  { jacket: "#c2453c", pants: "#2e3340", boots: "#241c18", hat: "hair", hair: "#b8b8c0", skin: SKINS[1], moustache: "#d0d0d8" },
];
const scoreCard = (n: string, bad = false) => (p: Pen) => {
  p.poly([[20, 20], [180, 20], [180, 150], [20, 150]], "#ffffff", 9);
  p.stroke([[100, 150], [100, 200]], 14);
  const g = p.g; g.fillStyle = bad ? "#c2453c" : "#241726"; g.font = "900 100px 'DejaVu Sans', sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(n, 100, 90);
};
const gasPuff = (k: number) => (p: Pen) => { const g = p.g; g.save(); g.globalAlpha = 0.8; p.ell(100, 100, 74 + 8 * (k % 3), 62, "#e2ec7a", 0); p.ell(70, 80, 40, 34, "#f0f6a8", 0); g.restore(); };
const slice = (p: Pen) => { p.ell(100, 100, 80, 50, "#fbf3dc", 7); p.ell(100, 100, 56, 34, null, 5); p.ell(100, 100, 30, 18, null, 4); };
const eyeCard = (red: number, wet: number) => (p: Pen) => { p.g.drawImage((eyeTex(red, wet).image as HTMLCanvasElement), 0, 0, 1024, 800); };

export const stage = (id: number, t: number, cam: CamInfo): Stage => {
  const { out, put, fx, burst } = director(t, cam);
  const brutus = (fo: Parameters<typeof put>[2], tears = 0, flush = 0) => put({ i: 1, o: BRUTUS(tears, flush) }, P.chef, fo, 1, false);
  const jurors = (expr: "laugh" | "grin" | "neutral" | "stern" | "shock" | "relief", tears: number, card: string | null, bad = false) => {
    P.jur.forEach((at, i) => {
      put({ i: 5 + i, o: { ...JUR[i], tears, flush: tears ? 0.6 : 0 } }, at, { expr: i === 1 && expr === "relief" ? "relief_open" : expr, tilt: tears ? 3 * Math.sin(t * 9 + i) : 0 }, 1, false);
      if (card) fx("score" + card + bad, scoreCard(card, bad), [at[0] + 0.18, 1.32 + 0.03 * Math.sin(t * 6 + i), at[2] + 0.5], 0.28, 0.35);
    });
  };
  switch (id) {
    case 1: {
      brutus({ expr: "pained", tilt: 4 * Math.sin(t * 10), wave: 0.4 }, 1, 0.8);
      jurors("relief", 0.6, null);
      for (let i = 0; i < 6; i++) { const u = ((t * 1.6 + i / 6) % 1); fx("tear", tearD, [P.eye[0] + (i % 2 ? 0.07 : -0.07) * (1 + u), P.eye[1] - 0.02 + 0.08 * u - 0.5 * u * u, P.eye[2] + 0.12], 0.035, 0.035, { cw: 100, ch: 100 }); }
      break;
    }
    case 2: brutus({ expr: t > W.lagrima - 0.2 ? "smile_closed" : "stern" }); break;
    case 3: {
      brutus({ expr: "stern", wave: 0.5 });
      for (let i = 0; i < 16; i++) { const u = ((t * 2 + hh(i, 1)) % 1); fx("slice", slice, [0.08 + 0.18 * hh(i, 2) + 0.04 * u, 0.965 + 0.02 * Math.sin(u * 3), -2.5 + 0.12 * hh(i, 3)], 0.06, 0.04); }
      break;
    }
    case 4: {
      const tr = tearsAt(t);
      brutus({ expr: t > W.quinta ? "pained" : t > W.terceira ? "nervous" : "stern", tilt: t > W.solucava - 0.1 ? 5 * Math.sin(t * 14) : 0 }, tr, tr * 0.8);
      if (t > W.solucava - 0.2) for (let i = 0; i < 8; i++) { const u = ((t * 1.8 + i / 8) % 1); fx("tear", tearD, [P.eye[0] + (i % 2 ? 1 : -1) * (0.06 + 0.18 * u), P.eye[1] + 0.12 * u - 0.6 * u * u, P.eye[2] + 0.1], 0.03, 0.03, { cw: 100, ch: 100 }); }
      break;
    }
    case 5: jurors(t > W.emocionaram - 0.1 ? "relief" : "neutral", t > W.emocionaram - 0.1 ? 1 : 0, t > W.nota - 0.15 ? "10" : null); break;
    case 9: {
      brutus({ expr: "nervous", wave: 0.5 }, 0.3, 0.3);
      for (let i = 0; i < 6; i++) { const u = ((t * 0.9 + i / 6) % 1); fx("gas" + (i % 3), gasPuff(i), [lerp(0.05, P.eye[0], u) + 0.05 * Math.sin(u * 8 + i), lerp(1.02, P.eye[1], u), lerp(-2.45, P.eye[2] + 0.1, u)], 0.12 + 0.1 * u, 0.1 + 0.08 * u, { soft: true }); }
      break;
    }
    case 8: {
      const gs = gasAt(t), C = P.cell;
      if (gs > 0) for (let i = 0; i < 10; i++) { const u = ((t - W.gas) * 0.5 + hh(i, 4)) % 1; fx("gas" + (i % 3), gasPuff(i), [C[0] + (hh(i, 5) - 0.5) * 0.8, C[1] - 0.4 + 1.6 * u, C[2] + 0.3], 0.25 * gs, 0.2 * gs, { soft: true }); }
      burst(W.rompe, [C[0], C[1], C[2] + 0.35], 0.9, "#ffffff");
      break;
    }
    case 10: {
      const r = rednessAt(t), c = cryAt(t);
      fx(`eye${Math.round(r * 4)}${Math.round(c * 2)}`, eyeCard(Math.round(r * 4) / 4, Math.round(c * 2) / 2), P.bigEye, 1.25, 0.98, { cw: 1024, ch: 800 });
      for (let i = 0; i < 6; i++) { const u = ((t * 0.6 + i / 6) % 1); fx("gas" + (i % 3), gasPuff(i), [P.bigEye[0] - 0.9 + 0.75 * u, P.bigEye[1] - 0.7 + 0.6 * u, P.bigEye[2] + 0.05], 0.22, 0.18, { soft: true }); }
      if (c > 0) for (let i = 0; i < 12; i++) { const u = ((t - W.abre) * 1.2 + i / 12) % 1; fx("tear", tearD, [P.bigEye[0] + (hh(i, 2) - 0.5) * 0.7, P.bigEye[1] - 0.32 - 0.9 * u * u, P.bigEye[2] + 0.06], 0.1, 0.1, { cw: 100, ch: 100 }); }
      break;
    }
    case 12: {
      // steam of gas: thick from the normal onion, a wisp from the cold one
      for (let i = 0; i < 8; i++) { const u = ((t * 0.7 + i / 8) % 1); fx("gas" + (i % 3), gasPuff(i), [P.oN[0] + 0.1 * Math.sin(u * 7 + i), 0.55 + 1.6 * u, P.oN[2] + 0.1], 0.25 + 0.15 * u, 0.2 + 0.12 * u, { soft: true }); }
      if (t > W.frio - 0.2) for (let i = 0; i < 2; i++) { const u = ((t * 0.4 + i / 2) % 1); fx("gas" + i, gasPuff(i), [P.oG[0], 0.6 + 0.25 * u, P.oG[2] + 0.1], 0.12, 0.09, { soft: true }); }
      for (let i = 0; i < 5; i++) fx("snow", (p: Pen) => { p.stroke([[100, 30], [100, 170]], 14, "#ffffff"); p.stroke([[40, 65], [160, 135]], 14, "#ffffff"); p.stroke([[160, 65], [40, 135]], 14, "#ffffff"); }, [P.oG[0] + (hh(i, 1) - 0.5) * 0.8, 0.5 + 0.5 * hh(i, 2) + 0.05 * Math.sin(t * 2 + i), P.oG[2] + 0.3], 0.07, 0.07);
      break;
    }
    case 13: {
      if (t > W.corta) for (let i = 0; i < 3; i++) fx("slice", slice, [P.oG[0] - 0.3 + 0.03 * i, 0.08 + 0.01 * i, P.oG[2] + 0.25], 0.1, 0.06);
      break;
    }
    case 14: brutus({ expr: t > W.levou - 0.1 ? "grin" : "smile_closed", wave: 0.6 }); jurors("neutral", 0, null); break;
    case 15: {
      if (cam.pos.x > 1.5) jurors(t > W.perdeu ? "stern" : "neutral", 0, "4", true);
      else brutus({ expr: "shock", tilt: -3 });
      break;
    }
  }
  void steamD; void lidAt; void person; void talk; void ramp;
  return out;
};
export type { V3 };
