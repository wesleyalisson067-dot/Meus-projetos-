// "Dor de cabeça do sorvete": the park (you, the ice-cream cart, the bench), the studio: the head cross-section
// (painted panel + the palate vessels that close and open, the tongue that rises, the ice-cream chunk, the trigeminal
// nerve that lights up, the signal travelling to the brain) and the frozen brain; the cast and the 2D effects.
import * as THREE from "three";
import { Batch } from "../bridge/build";
import { ctex } from "../bridge/paint";
import { Pen } from "../bridge/toon";
import { NOINK } from "../bridge/ink";
import { BaseWorld, Stage, CamInfo, glowMat } from "../common/world";
import { director, sparkD } from "../common/castkit";
import { V3, clamp01, ramp, lerp } from "../common/engine";
import { park, studio, brain, own, hl, panel, col } from "../common/sets";
import { VOCE, FRIENDS, walk, sweatD, textD, qmarkD } from "../common/people";
import { W, DX, YOUP, PATH, HEAD, HP, PAL, GANG, FORE, BRAINP, ICEB, YOU_ST, vesselAt, tongueAt, warmAt, coldAt } from "./story";

const INK = "#241726";
const headTex = () => ctex("xhead", 1024, 1024, (g) => {
  g.lineJoin = "round"; g.lineCap = "round";
  const path = (pts: number[][], close = true) => { g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); if (close) g.closePath(); };
  // the head in profile (looking right) and the neck
  path([[150, 560], [150, 330], [230, 170], [380, 90], [560, 80], [700, 130], [790, 230], [820, 330], [880, 450], [915, 500], [880, 525], [875, 560],
    [895, 600], [870, 640], [890, 700], [860, 760], [820, 830], [700, 860], [600, 880], [570, 1024], [330, 1024], [300, 880], [220, 760]]);
  g.fillStyle = "rgba(245,201,160,0.97)"; g.fill(); g.lineWidth = 14; g.strokeStyle = INK; g.stroke();
  // skull + brain
  g.lineWidth = 26; g.strokeStyle = "#efdcbc"; g.beginPath(); g.ellipse(430, 300, 262, 188, -0.08, 0, 7); g.stroke();
  g.fillStyle = "#f4a0b4"; g.beginPath(); g.ellipse(430, 300, 238, 165, -0.08, 0, 7); g.fill(); g.lineWidth = 8; g.strokeStyle = INK; g.stroke();
  g.strokeStyle = "#d97a92"; g.lineWidth = 9;
  for (let i = 0; i < 7; i++) { const x = 270 + 50 * i; g.beginPath(); g.moveTo(x, 190 + 10 * (i % 2)); g.quadraticCurveTo(x + 30, 260, x - 5, 320 + 15 * (i % 3)); g.stroke(); }
  // eye
  g.fillStyle = "#ffffff"; g.beginPath(); g.ellipse(745, 330, 34, 24, 0, 0, 7); g.fill(); g.lineWidth = 7; g.strokeStyle = INK; g.stroke();
  g.fillStyle = INK; g.beginPath(); g.ellipse(762, 332, 11, 13, 0, 0, 7); g.fill();
  // nose cavity, the palate (roof of the mouth), the mouth, teeth, throat
  g.fillStyle = "#fde4d4"; path([[600, 440], [860, 452], [885, 520], [600, 532]]); g.fill(); g.lineWidth = 7; g.strokeStyle = INK; g.stroke();
  g.fillStyle = "#b85a6a"; path([[505, 600], [568, 600], [575, 1024], [500, 1024]]); g.fill(); g.stroke();
  g.fillStyle = "#7a2a3a"; path([[560, 572], [872, 580], [884, 690], [826, 722], [600, 722], [560, 686]]); g.fill(); g.stroke();
  g.fillStyle = "#e88aa0"; path([[560, 538], [872, 548], [872, 574], [560, 568]]); g.fill(); g.lineWidth = 6; g.stroke();
  g.fillStyle = "#ffffff"; path([[848, 574], [876, 576], [874, 598], [850, 596]]); g.fill(); g.lineWidth = 5; g.stroke();
  path([[842, 692], [872, 688], [870, 708], [844, 712]]); g.fill(); g.stroke();
});
/** canvas -> world just in front of the panel */
const P3 = (cx: number, cy: number, dz = 0.06) => HP(cx, cy, dz);
const VES = [610, 660, 710, 760, 810];
const NERVE: [number, number][][] = [
  [[700, 548], [672, 512], [640, 478], [610, 450]],                                   // palate -> ganglion
  [[610, 450], [628, 400], [650, 340], [676, 285], [702, 238], [720, 205]],           // -> forehead
  [[610, 450], [560, 436], [505, 418], [450, 400]],                                   // -> brain
  [[610, 450], [680, 440], [760, 420], [820, 408]],                                   // -> cheek / eye
];
const up = new THREE.Vector3(0, 1, 0);
const nerveChain = (R: THREE.Group, m: THREE.Material, pts: [number, number][], r: number) => {
  for (let i = 0; i < pts.length - 1; i++) {
    const a = new THREE.Vector3(...P3(pts[i][0], pts[i][1], 0.07)), b = new THREE.Vector3(...P3(pts[i + 1][0], pts[i + 1][1], 0.07)), d = b.clone().sub(a);
    const c = new THREE.Mesh(new THREE.CylinderGeometry(r, r, d.length() * 1.08, 10), m); c.position.copy(a.add(b).multiplyScalar(0.5)); c.quaternion.setFromUnitVectors(up, d.normalize()); R.add(c);
  }
};
/** the signal route: palate -> ganglion -> brain (world points) */
const ROUTE: V3[] = [...NERVE[0], ...NERVE[2].slice(1)].map(([x, y]) => P3(x, y, 0.11));
const along = (u: number): V3 => {
  const n = ROUTE.length - 1, x = clamp01(u) * n, k = Math.min(n - 1, Math.floor(x)), f = x - k;
  return [lerp(ROUTE[k][0], ROUTE[k + 1][0], f), lerp(ROUTE[k][1], ROUTE[k + 1][1], f), ROUTE[k][2]];
};

export const build = (R: THREE.Group, b: Batch, _bn: Batch, w: BaseWorld) => {
  park(R, b, w);
  studio(R, b, DX, "#fff6ea", "#f3dcc0", "#efdcc4");
  const pn = panel(R, headTex(), HEAD, 3.2, 3.2); pn.layers.set(NOINK);
  // the little vessels of the palate (horizontal capsules that get thin / fat)
  const vm = own(w, "vesHL", "#e2453c");
  VES.forEach((x, i) => { const v = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.11, 12).rotateZ(Math.PI / 2), vm); v.position.set(...P3(x, 556, 0.06)); w.add("ves" + i, v); });
  // warm glow + cold frost over the palate
  const warm = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 0.32), new THREE.MeshBasicMaterial({ color: new THREE.Color("#ff9a4a").multiplyScalar(1.3), transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending }));
  warm.position.set(...P3(715, 560, 0.04)); warm.layers.set(NOINK); w.add("warm", warm); w.mats.warm = warm.material as THREE.Material;
  // the tongue and the ice-cream chunk
  const tg = new THREE.Mesh(new THREE.SphereGeometry(1, 28, 18), own(w, "tongueHL", "#ff7a96")); tg.scale.set(0.46, 0.12, 0.08); w.add("tongue", tg);
  const ice = new THREE.Mesh(new THREE.SphereGeometry(0.1, 20, 14), own(w, "iceHL", "#ffc6dc")); w.add("ice", ice);
  // the trigeminal nerve: yellow cords + the knot (ganglion)
  const nm = own(w, "nerveHL", "#e6c25a");
  NERVE.forEach((pts, i) => nerveChain(R, nm, pts, i === 0 || i === 2 ? 0.024 : 0.02));
  const gk = new THREE.Mesh(new THREE.SphereGeometry(0.06, 16, 12), nm); gk.position.set(...P3(610, 450, 0.08)); R.add(gk);
  // the travelling signal
  for (let i = 0; i < 4; i++) { const s = new THREE.Mesh(new THREE.SphereGeometry(0.045, 12, 10), glowMat("#fff27a", 1.8)); s.layers.set(NOINK); w.add("sig" + i, s); }
  // the frozen brain
  brain("brainI", w, ICEB, 0.7);
  void FORE; void BRAINP;
};

const PINK = new THREE.Color("#f4a0b4"), ICY = new THREE.Color("#bfe6ff");
export const frame = (id: number, t: number, w: BaseWorld) => {
  const o = w.obj;
  const k = vesselAt(id, t);
  VES.forEach((_, i) => o["ves" + i].scale.set(1, k * (1 + 0.05 * Math.sin(t * 9 + i)), k));
  hl(w, "vesHL", id === 5 ? 0.35 * clamp01((t - W.abrirem + 0.1) / 0.3) : 0);
  (w.mats.warm as THREE.MeshBasicMaterial).opacity = 0.55 * warmAt(id, t) * (0.85 + 0.15 * Math.sin(t * 6));
  // tongue: resting on the floor of the mouth, rising to touch the palate
  const lift = tongueAt(id, t);
  o.tongue.position.set(...P3(712, lerp(676, 610, lift), 0.05));
  hl(w, "tongueHL", id === 11 ? 0.25 * clamp01((t - W.quentinha + 0.1) / 0.4) : 0);
  // the ice-cream chunk on the front of the tongue (melts away in shot 13)
  const melt = id === 13 ? clamp01((t - W.esquentar2 + 0.2) / 1.2) : 0;
  o.ice.visible = id === 4 || id === 5 || id === 13;
  o.ice.position.set(...P3(800, 628 + 10 * melt, 0.1)); o.ice.scale.set(1 + 0.3 * melt, 1 - 0.5 * melt, 1);
  // the nerve lights up
  const nv = id === 6 ? ramp(t, W.nervo - 0.15, 0.25) * (0.75 + 0.25 * Math.sin(t * 10)) : id === 7 ? 0.8 + 0.2 * Math.sin(t * 8) : id === 8 ? 0.6 : 0;
  hl(w, "nerveHL", nv);
  // the signal racing to the brain (shot 8)
  for (let i = 0; i < 4; i++) {
    const s = o["sig" + i], on = id === 8 && t > W.avisa - 0.15;
    s.visible = on;
    if (on) s.position.set(...along(((t - W.avisa + 0.15) * 0.7 + i * 0.25) % 1));
  }
  // the brain freezes
  const fr = id === 10 ? ramp(t, W.congelamento - 0.2, 0.4) : 0;
  const bm = w.mats.brainIMat as THREE.MeshLambertMaterial;
  bm.color.copy(PINK).lerp(ICY, fr);
  o.brainI.visible = id === 10;
  void HEAD;
};

// ---------------- effect drawings ----------------
const coneD = (bitten: boolean) => (p: Pen) => {
  p.poly([[60, 92], [140, 92], [100, 196]], "#e0a35a", 8);
  p.stroke([[75, 110], [118, 150]], 5, "#b9794a"); p.stroke([[125, 110], [88, 160]], 5, "#b9794a");
  if (bitten) { p.poly([[50, 92], [50, 60], [72, 30], [108, 22], [120, 48], [138, 40], [150, 62], [150, 92]], "#f7c6d9", 8); }
  else { p.ell(100, 62, 54, 46, "#f7c6d9", 8); p.ell(84, 48, 12, 9, "#ffffff", 0); }
};
const boltD = (p: Pen) => p.poly([[10, 90], [80, 70], [70, 100], [190, 60], [110, 120], [120, 95], [10, 130]], "#ffe24a", 8);
const snowD = (p: Pen) => { for (let i = 0; i < 3; i++) { const a = (i / 3) * Math.PI; p.stroke([[100 - 80 * Math.cos(a), 100 - 80 * Math.sin(a)], [100 + 80 * Math.cos(a), 100 + 80 * Math.sin(a)]], 12, "#ffffff"); } p.ell(100, 100, 16, 16, "#bfe6ff", 6); };
const noD = textD("✗", "#ff3b30", 160, 14);
const okD = textD("✓", "#5ee08a", 160, 14);
const sunD = (p: Pen) => { for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; p.stroke([[100 + 60 * Math.cos(a), 100 + 60 * Math.sin(a)], [100 + 92 * Math.cos(a), 100 + 92 * Math.sin(a)]], 10, "#ffb32b"); } p.ell(100, 100, 50, 50, "#ffd84a", 8); };

export const stage = (id: number, t: number, cam: CamInfo): Stage => {
  const { out, put, fx, burst } = director(t, cam);
  const you = (at: V3, fo: Parameters<typeof put>[2], sh = true) => put({ i: 1, o: VOCE }, at, fo, 0.92, sh);
  const R = cam.right;
  /** a point beside your head on the camera's right (where the raised hand holds the cone) */
  const side = (dx: number, y: number, p: V3 = YOUP): V3 => [p[0] + R.x * dx, y, p[2] + R.z * dx + 0.05];
  const brow: V3 = [YOUP[0], 1.86, YOUP[2] + 0.06];
  const inPark = id <= 3 || id === 9 || id >= 11;
  switch (id) {
    case 1: {
      const wk = walk(PATH, 0.1, 2.0, t, cam, 1.2);
      you(wk.p, { mode: wk.moving ? "stroll" : "stand", phase: wk.phase, facing: wk.facing, expr: "worried" });
      for (let k = 0; k < 2; k++) { const u = ((t * 0.9) + k * 0.5) % 1; fx("sw" + k, sweatD, [wk.p[0] + (k ? 0.28 : -0.28), 1.85 - 0.25 * u, wk.p[2] + 0.05], 0.1, 0.1); }
      fx("sun", sunD, [-1.2, 3.1, -3.4], 0.9, 0.9, { rot: t * 0.4 });
      break;
    }
    case 2: {
      const has = t > W.sorvete - 0.15;
      you(YOUP, { mode: "stand", expr: has ? "grin" : "smile", prop: has ? "icecream" : null, look: has ? 0 : 0.6 });
      put({ i: 4, o: FRIENDS[7] }, [1.6, 0, -3.75], { mode: "stand", expr: "smile", look: -0.5, wave: t < W.sorvete ? 0.7 : undefined }, 0.9);
      if (has) burst(W.sorvete - 0.1, side(0.25, 1.0), 0.5, "#ffffff");
      break;
    }
    case 3: case 12: {
      const bite = id === 3 ? W.mordida : W.morde, pain = id === 3 ? W.dor - 0.1 : W.morde + 0.45;
      const hurt = t > pain;
      you(YOUP, { mode: "stand", expr: hurt ? "pained" : t > bite - 0.1 ? "grin" : "smile", wave: hurt ? undefined : 0.3, look: 0 });
      if (!hurt) fx("cone", coneD(t > bite), side(0.38, 1.62), 0.34, 0.34, { rot: -0.3 });
      burst(bite, side(0.25, 1.62), 0.7, "#ffffff");
      if (hurt) {
        const u = clamp01((t - pain) / 0.15), jit = 0.02 * Math.sin(t * 40);
        fx("bolt", boltD, [brow[0] + jit, brow[1], brow[2]], 0.5 * u, 0.5 * u);
        if (id === 3 && t > W.atravessa - 0.1) burst(W.atravessa, brow, 0.8, "#ffe24a");
      }
      break;
    }
    case 9: {
      you(YOUP, { mode: "stand", expr: "pained", wave: 0.9, headTilt: -6 });
      fx("bolt", boltD, [brow[0] + 0.02 * Math.sin(t * 40), brow[1], brow[2]], 0.45, 0.45);
      if (t > W.cabeca - 0.1) { const u = clamp01((t - W.cabeca + 0.1) / 0.15); fx("ok", okD, side(-0.42, 1.95), 0.22 * u, 0.22 * u); }
      if (t > W.boca2 - 0.15) { const u = clamp01((t - W.boca2 + 0.15) / 0.15); fx("no", noD, side(-0.42, 1.42), 0.22 * u, 0.22 * u); }
      break;
    }
    case 4: case 5: {
      if (coldAt(id, t) > 0.05) for (let k = 0; k < 4; k++) { const a = t * 1.2 + k * 1.57, c = coldAt(id, t); fx("snow" + k, snowD, [PAL[0] + 0.45 * Math.cos(a), PAL[1] - 0.1 + 0.2 * Math.sin(a), PAL[2] + 0.15], 0.12 * c, 0.12 * c, { rot: t }); }
      break;
    }
    case 8: {
      if (t > W.confunde - 0.1 && t < W.testa2) { const u = clamp01((t - W.confunde + 0.1) / 0.15); fx("q", qmarkD, [GANG[0] + 0.25, GANG[1] + 0.25, GANG[2] + 0.12], 0.3 * u, 0.3 * u); }
      if (t > W.testa2 - 0.1) { const u = clamp01((t - W.testa2 + 0.1) / 0.15); fx("bolt", boltD, [FORE[0] + 0.1, FORE[1] - 0.05, FORE[2] + 0.12], 0.6 * u, 0.6 * u); burst(W.testa2, [FORE[0], FORE[1], FORE[2] + 0.12], 1.0, "#ffe24a"); }
      break;
    }
    case 10: {
      const frozen = t > W.congelamento - 0.1;
      you(YOU_ST, { mode: "stand", expr: frozen ? "laugh" : t > W.cefaleia - 0.1 ? "shock" : "smile", look: 0.7, wave: frozen ? 0.9 : undefined });
      if (frozen) for (let k = 0; k < 6; k++) { const a = t * 0.9 + k * 1.05; fx("snow" + k, snowD, [ICEB[0] + 0.95 * Math.cos(a), ICEB[1] + 0.75 * Math.sin(a), ICEB[2] + 0.6], 0.16, 0.16, { rot: t * 2 }); }
      break;
    }
    case 11: {
      const relief = t > W.dor3 - 0.15;
      you(YOUP, { mode: "stand", expr: relief ? "relief" : "smile_closed", prop: "icecream", look: 0 });
      if (relief) for (let k = 0; k < 4; k++) { const a = t * 2 + k * 1.57; fx("spk", sparkD("#fff3b0"), [YOUP[0] + 0.45 * Math.cos(a), 1.75 + 0.3 * Math.sin(a), YOUP[2] + 0.1], 0.1, 0.1); }
      break;
    }
    case 13: {
      you(YOUP, { mode: "stand", expr: Math.floor(t * 2.2) % 2 ? "lick" : "smile_closed", wave: 0.3, look: 0 });
      fx("cone", coneD(false), side(0.38, 1.62), 0.34, 0.34, { rot: -0.3 });
      put({ i: 5, o: FRIENDS[2] }, [-1.3, 0, -2.75], { mode: "stand", expr: "smile", prop: "icecream", look: 0.6 }, 0.88);
      break;
    }
    case 14: {
      const b0 = (k: number) => 0.1 * Math.abs(Math.sin((t - W.parabens) * 5 + k));
      you([YOUP[0], b0(0), YOUP[2]], { mode: "stand", expr: t > W.terminou ? "laugh" : "grin", wave: 0.9 });
      [[-1.0, -2.6], [1.5, -2.5], [-0.4, -3.6]].forEach(([x, z], k) => put({ i: 6 + k, o: FRIENDS[(k * 3 + 1) % 8] }, [x, b0(k + 1), z], { mode: "stand", expr: k % 2 ? "laugh" : "grin", prop: k === 1 ? "icecream" : null, wave: k === 1 ? undefined : 0.9 }, 0.88));
      break;
    }
  }
  void inPark; void BRAINP; void HEAD;
  return out;
};
