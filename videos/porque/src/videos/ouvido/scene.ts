// "Por que o ouvido tampa no avião?": the cabin (you in the front-row window seat, the window with clouds sliding up
// on the way down), the airliner flying high, and the studio: the ear cross-section (painted panel + the eardrum as a
// bendable chain, the Eustachian tube that opens, air dots on both sides), the 2000 m mountain and the drum.
import * as THREE from "three";
import { Batch } from "../bridge/build";
import { ctex } from "../bridge/paint";
import { Pen, fxCloud } from "../bridge/toon";
import { NOINK } from "../bridge/ink";
import { BaseWorld, Stage, CamInfo, glowMat, textTex } from "../common/world";
import { director, sparkD } from "../common/castkit";
import { V3, clamp01, hh, ramp } from "../common/engine";
import { cabin, airliner, studio, own, hl, panel, col, cyl, mesh, CABIN } from "../common/sets";
import { VOCE, FRIENDS, zD, clapD, textD } from "../common/people";
import { W, DX, EAR, MOUNT, DRUM, SEAT, NEIGH, PL, planeAt, earW, bowAt, outAt, inAt, tubeAt, flowAt, dentAt } from "./story";

const INK = "#241726";
// ---------------- the ear cross-section (1024 x 1024 canvas -> 3.2 x 3.2 m panel) ----------------
const earTex = () => ctex("xear", 1024, 1024, (g) => {
  g.lineJoin = "round"; g.lineCap = "round";
  const path = (pts: number[][], close = true) => { g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); if (close) g.closePath(); };
  // the side of the head (skin) with the outer ear sticking out on the left
  path([[160, 120], [1024, 60], [1024, 1024], [300, 1024], [260, 860], [180, 720], [150, 560], [150, 300]]);
  g.fillStyle = "rgba(245,201,160,0.96)"; g.fill(); g.lineWidth = 14; g.strokeStyle = INK; g.stroke();
  path([[175, 250], [60, 230], [20, 380], [40, 560], [95, 720], [175, 760]], false);
  g.fillStyle = "rgba(240,180,140,1)"; g.fill(); g.lineWidth = 14; g.stroke();
  // the skull bone around the middle ear
  g.fillStyle = "#efdcbc"; path([[440, 330], [800, 300], [900, 420], [880, 640], [760, 700], [560, 700], [440, 640]]); g.fill(); g.lineWidth = 8; g.stroke();
  // the ear canal (outside air) up to the eardrum
  g.fillStyle = "#c96a6a"; path([[30, 470], [485, 455], [485, 555], [30, 545]]); g.fill(); g.lineWidth = 8; g.stroke();
  g.fillStyle = "#ffd9c8"; path([[40, 480], [478, 466], [478, 544], [40, 536]]); g.fill();
  // the middle ear: the little closed room full of air
  g.fillStyle = "#fff6ec"; g.beginPath(); g.ellipse(575, 505, 95, 115, 0, 0, 7); g.fill(); g.lineWidth = 10; g.stroke();
  // the three little bones
  g.fillStyle = "#ffffff"; g.lineWidth = 6;
  path([[500, 470], [540, 440], [560, 470], [520, 500]]); g.fill(); g.stroke();
  path([[560, 470], [600, 455], [610, 500], [575, 505]]); g.fill(); g.stroke();
  path([[610, 500], [640, 520], [650, 560], [620, 545]]); g.fill(); g.stroke();
  // the cochlea (snail)
  g.strokeStyle = "#d86a8a"; g.lineWidth = 18; g.beginPath();
  for (let i = 0; i < 80; i++) { const a = i * 0.16, r = 70 - i * 0.75; const x = 760 + r * Math.cos(a), y = 470 + r * Math.sin(a); i ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke();
  g.strokeStyle = INK; g.lineWidth = 6; g.stroke();
  // the Eustachian tube (channel) down to the throat, and the throat
  g.strokeStyle = INK; g.lineWidth = 44; path([[600, 610], [700, 760], [800, 905], [840, 1024]], false); g.stroke();
  g.strokeStyle = "#e9a0a8"; g.lineWidth = 30; g.stroke();
  g.fillStyle = "#c96a6a"; path([[790, 880], [1024, 860], [1024, 1024], [800, 1024]]); g.fill(); g.lineWidth = 8; g.strokeStyle = INK; g.stroke();
});
/** canvas point -> world, just in front of the panel */
const EP = (cx: number, cy: number, dz = 0.06) => earW(cx, cy, dz);
const TUBE: [number, number][] = [[600, 612], [650, 686], [700, 760], [750, 832], [800, 905], [830, 990]];
const chain = (w: BaseWorld, name: string, n: number, r: number, mat: THREE.Material) => {
  const g = new THREE.Group();
  for (let i = 0; i < n; i++) { const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 1, 10), mat); m.castShadow = true; g.add(m); }
  w.add(name, g); return g;
};
const up = new THREE.Vector3(0, 1, 0);
const placeChain = (g: THREE.Object3D, pts: V3[], thick = 1) => g.children.forEach((m, i) => {
  const a = new THREE.Vector3(...pts[i]), b = new THREE.Vector3(...pts[i + 1]), d = b.clone().sub(a), L = d.length();
  m.position.copy(a.add(b).multiplyScalar(0.5)); m.quaternion.setFromUnitVectors(up, d.normalize()); m.scale.set(thick, L * 1.1, thick);
});
const drumPts = (bow: number): V3[] => Array.from({ length: 11 }, (_, i) => { const s = i / 10; return EP(485 + bow * (1 - (2 * s - 1) ** 2), 450 + 110 * s, 0.07); });
const tubePts = (): V3[] => { const out: V3[] = []; for (let i = 0; i <= 20; i++) { const u = (i / 20) * (TUBE.length - 1), k = Math.min(TUBE.length - 2, Math.floor(u)), f = u - k; out.push(EP(TUBE[k][0] + (TUBE[k + 1][0] - TUBE[k][0]) * f, TUBE[k][1] + (TUBE[k + 1][1] - TUBE[k][1]) * f, 0.05)); } return out; };
const TPTS = tubePts();
const tubeAtU = (u: number): V3 => { const x = clamp01(u) * 19.999, k = Math.floor(x), f = x - k, a = TPTS[k], b = TPTS[k + 1]; return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + 0.04]; };

const winSkyTex = () => {
  const t = ctex("winSkyClouds", 256, 512, (g) => {
    const gr = g.createLinearGradient(0, 0, 0, 512); gr.addColorStop(0, "#5f9be0"); gr.addColorStop(1, "#bcd8f4"); g.fillStyle = gr; g.fillRect(0, 0, 256, 512);
    g.fillStyle = "#ffffff";
    for (let i = 0; i < 9; i++) { const x = hh(i, 1) * 256, y = hh(i, 2) * 512, r = 30 + 30 * hh(i, 3); for (const [dx, dy, k] of [[0, 0, 1], [r * 0.8, 6, 0.8], [-r * 0.8, 8, 0.75]]) { g.beginPath(); g.ellipse(x + dx, y + dy, r * k, r * 0.6 * k, 0, 0, 7); g.fill(); g.beginPath(); g.ellipse(x + dx, y + dy - 512, r * k, r * 0.6 * k, 0, 0, 7); g.fill(); g.beginPath(); g.ellipse(x + dx, y + dy + 512, r * k, r * 0.6 * k, 0, 0, 7); g.fill(); } }
  });
  t.wrapT = THREE.RepeatWrapping; t.wrapS = THREE.RepeatWrapping; return t;
};

export const build = (R: THREE.Group, b: Batch, _bn: Batch, w: BaseWorld) => {
  cabin(R, b, w);
  // the window next to you: clouds that slide up while the plane comes down
  const wm = new THREE.MeshBasicMaterial({ map: winSkyTex() });
  const win = new THREE.Mesh(new THREE.CircleGeometry(0.17, 24), wm); win.scale.set(0.8, 1.15, 1); win.position.set(1.733, 1.12, -8.1); win.rotation.y = -Math.PI / 2; win.layers.set(NOINK);
  w.add("winSky", win); w.mats.winSky = wm;
  airliner(w, "plane");
  studio(R, b, DX, "#f2f6ff", "#cfe0f4", "#d8e4f2");
  panel(R, earTex(), EAR, 3.2, 3.2, true);
  // the eardrum (bendable chain), the middle-ear glow, the tube, the air dots
  chain(w, "drum", 10, 0.035, own(w, "drumHL", "#f6e2d2"));
  const glow = new THREE.Mesh(new THREE.CircleGeometry(1, 40), new THREE.MeshBasicMaterial({ color: "#ffe66a", transparent: true, opacity: 0, depthWrite: false }));
  glow.scale.set(0.3, 0.36, 1); glow.position.set(...EP(575, 505, 0.02)); glow.layers.set(NOINK); w.add("chamberGlow", glow);
  const tg = chain(w, "tube", 20, 0.045, own(w, "tubeHL", "#e88a9a")); placeChain(tg, TPTS);
  for (const [name, n] of [["airOut", 16], ["airIn", 12], ["airFlow", 8]] as const) {
    const g = new THREE.Group();
    for (let i = 0; i < n; i++) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.045, 12, 10), glowMat("#8fd8ff", 1.5)); m.userData.i = i; m.layers.set(NOINK); g.add(m); }
    w.add(name, g);
  }
  // the 2000 m mountain with its sign
  const M = MOUNT;
  const rock = mesh(new THREE.ConeGeometry(1.5, 2.8, 7), col("#8a9a7a"), [M[0], 1.4, M[2]]); R.add(rock);
  const snow = mesh(new THREE.ConeGeometry(0.55, 1.02, 7), col("#ffffff"), [M[0], 2.3, M[2]]); R.add(snow);
  cyl(b, M[0] + 1.15, 0, M[2] + 0.9, 0.03, 0.03, 1.5, col("#5a4636"));
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 0.42), new THREE.MeshBasicMaterial({ map: textTex("mont2000", [{ s: "2.000 m", c: "#14101c" }], "#ffffff", 768, 320, "#14101c") }));
  sign.position.set(M[0] + 1.15, 1.55, M[2] + 0.93); R.add(sign);
  // the drum: body, rims, the skin (a shallow cap that can dent)
  const D = DRUM;
  cyl(b, D[0], 0, D[2], 0.5, 0.5, 0.85, col("#e2453c"));
  for (const y of [0.0, 0.8]) cyl(b, D[0], y, D[2], 0.53, 0.53, 0.07, col("#f4f1ea"));
  const skinG = new THREE.Group(); skinG.position.set(D[0], 0.87, D[2]);
  const capR = 0.75, th = Math.asin(0.5 / capR);
  const cap = new THREE.Mesh(new THREE.SphereGeometry(capR, 32, 8, 0, Math.PI * 2, 0, th), new THREE.MeshLambertMaterial({ color: "#f6ecd8", side: THREE.DoubleSide }));
  cap.position.y = -capR * Math.cos(th); cap.receiveShadow = true; skinG.add(cap); w.add("skin", skinG);
  void R;
};

export const frame = (id: number, t: number, w: BaseWorld) => {
  const o = w.obj;
  // the plane
  const pl = planeAt(t);
  o.plane.position.set(...pl.p); o.plane.rotation.set(pl.pitch, 0, 0);
  // the window: clouds slide up on the way down; warm at the end
  const desc = t > W.comeca ? (t - W.comeca) * 0.18 : 0;
  (w.mats.winSky as THREE.MeshBasicMaterial).map!.offset.y = -0.02 * t - desc;
  (w.mats.winSky as THREE.MeshBasicMaterial).color.set(id === 19 ? "#ffc890" : "#ffffff");
  // the eardrum
  placeChain(o.drum, drumPts(bowAt(id, t)));
  hl(w, "drumHL", id === 5 ? ramp(t, W.timpano - 0.2, 0.25) * (1 - ramp(t, W.salinha - 0.2, 0.3)) : id === 13 && t > W.volta - 0.1 && t < W.esse ? 1 : 0);
  const gl = id === 5 ? ramp(t, W.salinha - 0.2, 0.3) : id === 6 ? 1 : 0;
  ((o.chamberGlow as THREE.Mesh).material as THREE.MeshBasicMaterial).opacity = 0.35 * gl * (0.85 + 0.15 * Math.sin(t * 6));
  // the tube: highlight + opening
  const op = tubeAt(id, t);
  hl(w, "tubeHL", id === 12 || id === 13 || id === 17 ? Math.max(op, id === 13 ? 0.5 : 0) : 0);
  o.tube.children.forEach((m, i) => { const k = 1 + 0.9 * op * Math.sin(Math.PI * clamp01(i / 19)); m.scale.x = k; m.scale.z = k; });
  // air: outside (canal), inside (middle ear), flowing up the tube
  const studioEar = [5, 6, 9, 12, 13, 17].includes(id);
  const dots = (g: THREE.Object3D, n: number, at: (i: number) => V3) => g.children.forEach((m, i) => { m.visible = studioEar && i < n; if (m.visible) m.position.set(...at(i)); });
  const nOut = Math.round(16 * outAt(id, t)), nIn = Math.round(12 * inAt(id, t));
  dots(o.airOut, nOut, (i) => EP(80 + 380 * hh(i, 1) + 14 * Math.sin(t * 3 + i), 485 + 50 * hh(i, 2) + 8 * Math.cos(t * 4 + i), 0.08));
  dots(o.airIn, nIn, (i) => { const a = hh(i, 3) * 6.28 + t * (0.6 + hh(i, 4)), r = 0.75 * Math.sqrt(hh(i, 5)); return EP(575 + 80 * r * Math.cos(a), 505 + 95 * r * Math.sin(a), 0.08); });
  const fl = flowAt(id, t);
  o.airFlow.children.forEach((m, i) => { m.visible = studioEar && fl > 0.05; if (m.visible) m.position.set(...tubeAtU(1 - (((t * 0.7 + i / 8) % 1)))); });
  // the drum skin
  o.skin.scale.y = 1 - 1.9 * dentAt(id, t);
};

// ---------------- effect drawings ----------------
export const corkD = (p: Pen) => { p.poly([[50, 40], [150, 40], [135, 160], [65, 160]], "#c98a52", 9); for (const [x, y] of [[80, 80], [115, 100], [90, 130]]) p.ell(x, y, 8, 6, "#8a5a3c", 0); };
export const painD = (p: Pen) => { for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; p.stroke([[100 + 40 * Math.cos(a), 100 + 40 * Math.sin(a)], [100 + 88 * Math.cos(a), 100 + 88 * Math.sin(a)]], 13, "#ff3b30"); } };
const airD = (p: Pen) => p.ell(100, 100, 70, 70, "#8fd8ff", 10);
const gumD = (p: Pen) => { p.ell(100, 100, 88, 88, "#ff8ac0", 9); p.ell(70, 70, 18, 14, "#ffd0e8", 0); };
const glupD = textD("GLUP!", "#ffffff", 120, 14);
const bookD = (p: Pen) => { p.poly([[20, 40], [100, 60], [180, 40], [180, 160], [100, 180], [20, 160]], "#4a7ad0", 9); p.stroke([[100, 60], [100, 180]], 8, INK); };

export const stage = (id: number, t: number, cam: CamInfo): Stage => {
  const { out, put, fx, burst } = director(t, cam);
  const you = (fo: Parameters<typeof put>[2]) => put({ i: 1, o: VOCE }, SEAT, { mode: "sit", ...fo }, 0.92, false);
  const R = cam.right;
  const ear: V3 = [SEAT[0] - R.x * 0.27, 1.25, SEAT[2] - R.z * 0.27 - 0.03];
  const mouth: V3 = [SEAT[0] + R.x * 0.02, 1.14, SEAT[2] - 0.08];
  const cabinShot = [2, 4, 7, 11, 14, 15, 16, 19].includes(id);
  if (cabinShot) {
    // the neighbour (reading), the passengers across the aisle and in the row behind
    put({ i: 2, o: FRIENDS[0] }, NEIGH, { mode: "sit", expr: id === 19 ? "grin" : id === 15 ? "sleep" : "neutral", look: -0.6 }, 0.9, false);
    if (id !== 19 && id !== 15) fx("book", bookD, [NEIGH[0], 0.98, NEIGH[2] - 0.12], 0.3, 0.3);
    for (const [k, s] of [[0, -1], [1, -1]] as const) { const p = CABIN.seat(8, s, k as 0 | 1); put({ i: 3 + k, o: FRIENDS[3 + k] }, [p[0] + (k ? 0.09 : -0.09) * s, 0.46, p[2] - 0.24], { mode: "sit", expr: id === 19 ? "laugh" : id === 15 ? "sleep" : k ? "smile" : "neutral", look: 0.4 }, 0.9, false); }
    for (const [k, s] of [[0, 1], [1, 1], [0, -1]] as const) { const p = CABIN.seat(7, s, k as 0 | 1); put({ i: 6 + k + (s < 0 ? 2 : 0), o: FRIENDS[(5 + k + (s < 0 ? 2 : 0)) % 8] }, [p[0] + (k ? 0.09 : -0.09) * s, 0.46, p[2] - 0.24], { mode: "sit", expr: id === 19 ? "grin" : "neutral", look: 0.2 * k }, 0.88, false); }
    if (id === 19) for (let k = 0; k < 4; k++) { const u = (t * 3 + k * 0.25) % 1; fx("clap" + (u < 0.5 ? 0 : 1), clapD, [-0.8 + 0.55 * k, 1.5 + 0.06 * Math.sin(t * 9 + k), -7.6], 0.22, 0.22); }
  }
  switch (id) {
    case 1: case 3: case 18: {
      // clouds streaming past the plane
      const p = planeAt(t).p;
      for (let k = 0; k < 14; k++) {
        const z0 = PL[2] - 40 * k - 20, x = PL[0] + (hh(k, 1) - 0.5) * 50 + (hh(k, 1) > 0.5 ? 8 : -8), y = p[1] + (hh(k, 2) - 0.5) * 18 - (id === 18 ? 6 : 0);
        if (Math.abs(z0 - p[2]) < 120) fx("cloud" + (k % 3), (pp) => fxCloud(pp, k % 3), [x, y, z0], 16 + 10 * hh(k, 3), 8 + 5 * hh(k, 3), { cw: 600, ch: 300 });
      }
      break;
    }
    case 2: you({ expr: "smile", look: 0.7 }); break;
    case 4: {
      const hurt = t > W.doi - 0.1;
      you({ expr: hurt ? "pained" : t > W.tampa - 0.1 ? "worried" : "smile", look: t > W.tampa ? -0.6 : 0.6, wave: hurt ? 0.6 : undefined, tilt: hurt ? 6 * Math.sin(t * 14) : 0 });
      if (t > W.tampa - 0.1) { const u = clamp01((t - W.tampa + 0.1) / 0.15); fx("cork", corkD, ear, 0.16 * u, 0.16 * u, { rot: -0.4 }); }
      if (hurt) { const u = 0.8 + 0.2 * Math.sin(t * 20); fx("pain", painD, ear, 0.42 * u, 0.42 * u); }
      break;
    }
    case 7: {
      you({ expr: "neutral", look: 0.5 });
      for (let k = 0; k < 7; k++) fx("air", airD, [-1.3 + 2.6 * hh(k, 7), 1.0 + 1.2 * hh(k, 8) + 0.06 * Math.sin(t * 2 + k), -8.6 + 1.6 * hh(k, 9)], 0.07, 0.07);
      break;
    }
    case 8: {
      // thin air up high, dense air down low
      for (let k = 0; k < 40; k++) {
        const y = 0.15 + 2.6 * Math.pow(hh(k, 11), 2.2), r = 2.2 + 1.2 * hh(k, 12), a = -0.2 + 3.5 * hh(k, 13);
        fx("air", airD, [MOUNT[0] + r * Math.cos(a), y + 0.05 * Math.sin(t * 2 + k), MOUNT[2] + 0.6 + r * 0.35 * Math.sin(a)], 0.08, 0.08);
      }
      break;
    }
    case 11: {
      const g = t > W.engole - 0.15 && t < W.engole + 0.35;
      you({ expr: g ? "whistle" : t > W.engole ? "smile_closed" : "worried", look: 0 });
      if (t > W.engole - 0.05) { const u = clamp01((t - W.engole + 0.05) / 0.15); fx("glup", glupD, [mouth[0] - R.x * 0.45, 1.2 + 0.2 * u, mouth[2] - R.z * 0.45], 0.42 * u, 0.42 * u, { rot: 0.15 }); }
      break;
    }
    case 14: {
      you({ expr: t > W.estalo - 0.1 ? "relief_open" : "relief", look: 0.3, wave: t > W.estalo ? 0.8 : undefined });
      burst(W.esse + 0.05, ear, 0.5, "#fff3b0");
      for (let k = 0; k < 3; k++) { const u = ((t - W.esse) * 1.2 + k / 3) % 1; fx("spark", sparkD("#ffe66a"), [ear[0] - R.x * 0.2 * u, 1.3 + 0.4 * u, ear[2] - R.z * 0.2 * u], 0.12 * (1 - u), 0.12 * (1 - u)); }
      break;
    }
    case 15: {
      const awake = t > W.nada + 0.25;
      you({ expr: awake ? "pained" : "sleep", look: 0, tilt: awake ? 6 * Math.sin(t * 14) : -4, wave: awake ? 0.6 : undefined });
      if (!awake) for (let k = 0; k < 3; k++) { const u = ((t - W.mas2) * 0.7 + k / 3) % 1; fx("z" + k, zD, [SEAT[0] - R.x * (0.2 + 0.15 * u), 1.45 + 0.45 * u, SEAT[2] - 0.1], 0.08 + 0.1 * u, 0.08 + 0.1 * u); }
      else { fx("cork", corkD, ear, 0.16, 0.16, { rot: -0.4 }); fx("pain", painD, ear, 0.42, 0.42); }
      break;
    }
    case 16: {
      const chew = Math.floor(t * 5) % 2 === 0;
      you({ expr: chew ? "smile_closed" : "whistle", look: 0.3 });
      // the gum bubble grows and pops at "chiclete"
      const g = clamp01((t - W.masca) / (W.chiclete + 0.5 - W.masca));
      if (t < W.chiclete + 0.5) fx("gum", gumD, [mouth[0], 1.1, mouth[2] - 0.05], 0.05 + 0.25 * g, 0.05 + 0.25 * g);
      burst(W.chiclete + 0.5, [mouth[0], 1.1, mouth[2] - 0.05], 0.5, "#ff8ac0");
      break;
    }
    case 19: {
      const j = Math.abs(Math.sin((t - W.parabens) * 5));
      you({ expr: j > 0.5 ? "laugh" : "grin", wave: 0.9, tilt: 4 * Math.sin(t * 6) });
      break;
    }
  }
  void DX; void EAR; void DRUM;
  return out;
};
