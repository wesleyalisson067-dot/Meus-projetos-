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
// v2 (corte da cabeça mais fiel): perfil de verdade (testa, sobrancelha, nariz, lábios, queixo, nuca), crânio com osso
// em volta do cérebro (lobo frontal logo atrás da testa, cerebelo, tronco encefálico descendo como medula), seio frontal,
// cavidade do nariz com as conchas, céu da boca duro (osso) e mole (com a úvula), dentes, lábios, mandíbula, faringe,
// esôfago e traqueia, vértebras do pescoço. Mesmo traço chapado com contorno escuro. O nervo trigêmeo (3D, por cima)
// sai do tronco encefálico, faz o gânglio e abre os 3 ramos: V1 pra testa, V2 pro céu da boca, V3 pra mandíbula.
const headTex = () => ctex("xhead2", 1024, 1024, (g) => {
  g.lineJoin = "round"; g.lineCap = "round";
  const path = (pts: number[][], close = true) => { g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); if (close) g.closePath(); };
  const curve = (pts: number[][], close = true) => {
    // smooth closed/open curve through points (quadratic midpoints)
    g.beginPath();
    const n = pts.length, mid = (i: number) => [(pts[i % n][0] + pts[(i + 1) % n][0]) / 2, (pts[i % n][1] + pts[(i + 1) % n][1]) / 2];
    if (close) { const m0 = mid(n - 1); g.moveTo(m0[0], m0[1]); for (let i = 0; i < n; i++) { const m = mid(i); g.quadraticCurveTo(pts[i][0], pts[i][1], m[0], m[1]); } g.closePath(); }
    else { g.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < n - 1; i++) { const m = mid(i); g.quadraticCurveTo(pts[i][0], pts[i][1], m[0], m[1]); } g.lineTo(pts[n - 1][0], pts[n - 1][1]); }
  };
  const fillStroke = (fill: string, w = 7, stroke = INK) => { g.fillStyle = fill; g.fill(); if (w) { g.lineWidth = w; g.strokeStyle = stroke; g.stroke(); } };
  const SKIN = "#f5c9a0", BONE = "#f3e6c8", FLESH = "#e9a48c", MUC = "#e88aa0", DARK = "#7a2a3a", AIR = "#fde9dc";
  // ---- the head in profile (looking right) + the neck
  const head = [[330, 1024], [318, 900], [292, 820], [214, 760], [150, 640], [118, 480], [130, 330], [190, 190], [300, 95], [450, 52], [600, 62],
    [710, 112], [772, 178], [792, 250], [800, 292], [812, 318], [806, 352], [832, 410], [870, 456], [902, 488], [890, 506], [862, 510],
    [872, 530], [902, 552], [910, 578], [892, 600], [884, 640], [900, 668], [896, 700], [874, 722], [884, 760], [868, 800], [820, 828],
    [740, 846], [690, 870], [662, 920], [650, 1024]];
  curve(head, false); g.lineTo(330, 1024); g.closePath(); fillStroke(SKIN, 14);
  // ---- skull (bone) and the brain inside
  curve([[150, 430], [158, 300], [215, 180], [320, 104], [455, 76], [598, 86], [700, 132], [756, 196], [770, 262], [756, 330], [700, 392],
    [600, 420], [520, 440], [440, 470], [330, 500], [220, 500], [170, 470]]); fillStroke(BONE, 8);
  // brain (cerebrum): frontal lobe right behind the forehead bone
  curve([[186, 418], [190, 304], [240, 196], [336, 128], [458, 104], [590, 112], [684, 156], [730, 214], [738, 276], [716, 330], [660, 368],
    [590, 384], [540, 396], [470, 400], [400, 420], [320, 430], [240, 440]]); fillStroke("#f4a0b4", 8);
  // folds (gyri) + the lateral sulcus
  g.strokeStyle = "#d26f8a"; g.lineWidth = 8;
  for (const c of [
    [[250, 250], [300, 230], [330, 270], [380, 250]], [[230, 340], [280, 320], [300, 360], [350, 340]], [[360, 180], [400, 210], [450, 180], [500, 200]],
    [[520, 150], [560, 180], [610, 160], [650, 190]], [[600, 230], [650, 250], [690, 230]], [[420, 300], [470, 280], [520, 300], [560, 280]],
    [[640, 300], [680, 320], [700, 290]], [[250, 400], [290, 380], [330, 400]],
  ]) { curve(c, false); g.stroke(); }
  g.lineWidth = 10; curve([[640, 350], [560, 330], [480, 345], [420, 330]], false); g.stroke();
  // cerebellum (bottom back) with its fine leaves
  curve([[240, 452], [300, 438], [380, 446], [420, 480], [400, 526], [330, 546], [258, 530], [226, 492]]); fillStroke("#e98aa6", 7);
  g.strokeStyle = "#c86a86"; g.lineWidth = 5;
  for (let i = 0; i < 5; i++) { curve([[250, 470 + 14 * i], [320, 458 + 16 * i], [400, 476 + 12 * i]], false); g.stroke(); }
  // brainstem (pons + medulla) -> spinal cord down the neck
  curve([[438, 408], [500, 404], [520, 450], [500, 520], [478, 600], [470, 1024], [430, 1024], [436, 600], [420, 520], [424, 450]]); fillStroke("#f0b0c0", 7);
  // ---- neck: vertebrae behind the throat
  for (let y = 600; y < 1024; y += 62) { path([[392, y], [452, y - 4], [456, y + 46], [394, y + 50]]); fillStroke(BONE, 6); }
  // ---- frontal sinus (air pocket in the forehead bone) and the eye in its orbit
  curve([[738, 230], [760, 222], [768, 262], [748, 280], [732, 262]]); fillStroke(AIR, 5);
  curve([[700, 300], [770, 296], [798, 330], [776, 372], [712, 372], [690, 338]]); fillStroke(FLESH, 6);
  g.fillStyle = "#ffffff"; g.beginPath(); g.ellipse(770, 334, 26, 22, 0, 0, 7); g.fill(); g.lineWidth = 6; g.strokeStyle = INK; g.stroke();
  g.fillStyle = "#4a7fbf"; g.beginPath(); g.ellipse(786, 334, 9, 13, 0, 0, 7); g.fill(); g.fillStyle = INK; g.beginPath(); g.ellipse(789, 334, 5, 7, 0, 0, 7); g.fill();
  g.strokeStyle = INK; g.lineWidth = 9; curve([[752, 300], [785, 292], [812, 312]], false); g.stroke(); // eyebrow
  // ---- nasal cavity (above the palate) with the three conchae
  curve([[560, 418], [660, 410], [760, 400], [826, 430], [868, 478], [856, 508], [800, 518], [700, 524], [600, 526], [552, 500]]); fillStroke(AIR, 7);
  g.fillStyle = "#f2b8a8"; g.strokeStyle = INK; g.lineWidth = 5;
  for (const [x0, y0, len] of [[640, 432, 140], [626, 462, 170], [612, 494, 190]] as [number, number, number][]) {
    curve([[x0, y0], [x0 + len * 0.5, y0 - 12], [x0 + len, y0 + 4], [x0 + len * 0.55, y0 + 16], [x0 + 6, y0 + 12]]); g.fill(); g.stroke();
  }
  // nostril
  g.fillStyle = INK; g.beginPath(); g.ellipse(872, 498, 14, 7, -0.3, 0, 7); g.fill();
  // ---- throat: pharynx (air, behind nose + mouth) going down into the oesophagus (back) and the trachea (front)
  curve([[520, 440], [560, 440], [570, 560], [560, 660], [552, 760], [548, 1024], [486, 1024], [490, 760], [498, 600], [500, 480]]); fillStroke(AIR, 6);
  path([[560, 790], [632, 784], [640, 1024], [566, 1024]]); fillStroke("#f6d2c8", 6);
  g.strokeStyle = "#c99a8a"; g.lineWidth = 5; for (let y = 810; y < 1024; y += 26) { g.beginPath(); g.moveTo(566, y); g.lineTo(634, y - 3); g.stroke(); }
  curve([[568, 770], [560, 735], [572, 708], [584, 744]]); fillStroke(MUC, 5); // epiglottis
  // ---- the mouth: hard palate (bone strip + pink lining), soft palate + uvula, the cavity, teeth, lips, jaw
  path([[580, 528], [866, 532], [868, 548], [580, 546]]); fillStroke(BONE, 6);                 // hard palate (bone)
  path([[580, 544], [868, 548], [870, 572], [582, 566]]); fillStroke(MUC, 6);                  // its pink lining (céu da boca)
  curve([[600, 552], [560, 560], [532, 600], [528, 636], [548, 640], [556, 606], [590, 584], [604, 566]]); fillStroke(MUC, 6); // soft palate + uvula
  curve([[588, 576], [870, 580], [884, 628], [868, 690], [820, 720], [680, 724], [590, 704], [566, 650]]); fillStroke(DARK, 7); // mouth cavity
  // tongue root (the 3D tongue sits on top of it) going down to the hyoid
  curve([[560, 660], [640, 650], [720, 680], [760, 716], [690, 760], [620, 790], [576, 770], [556, 720]]); fillStroke("#e66d88", 6);
  g.fillStyle = BONE; g.beginPath(); g.ellipse(640, 808, 26, 12, 0.1, 0, 7); g.fill(); g.lineWidth = 5; g.strokeStyle = INK; g.stroke(); // hyoid
  // teeth
  path([[846, 572], [880, 574], [884, 606], [852, 604]]); fillStroke("#ffffff", 5);
  path([[842, 690], [876, 686], [872, 714], [844, 716]]); fillStroke("#ffffff", 5);
  // lips
  curve([[872, 560], [912, 572], [914, 600], [880, 612], [868, 590]]); fillStroke("#d9776f", 6);
  curve([[868, 680], [906, 672], [910, 704], [878, 716], [864, 700]]); fillStroke("#d9776f", 6);
  // lower jaw bone (mandible) under the tongue, front at the chin
  curve([[700, 736], [800, 724], [858, 730], [870, 772], [846, 806], [760, 812], [700, 790]]); fillStroke(BONE, 7);
});
/** canvas -> world just in front of the panel */
const P3 = (cx: number, cy: number, dz = 0.06) => HP(cx, cy, dz);
const VES = [610, 660, 710, 760, 810];
const NERVE: [number, number][][] = [
  [[700, 556], [668, 520], [640, 482], [610, 450]],                                   // V2 maxilar: céu da boca -> gânglio
  [[610, 450], [652, 410], [700, 382], [742, 300], [748, 250], [730, 208]],           // V1 oftálmico: por cima do olho -> testa
  [[610, 450], [570, 440], [530, 432], [490, 428]],                                   // raiz: gânglio -> tronco encefálico (ponte)
  [[610, 450], [596, 520], [612, 600], [660, 690], [740, 750], [810, 760]],           // V3 mandibular: -> mandíbula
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
export const boltD = (p: Pen) => p.poly([[10, 90], [80, 70], [70, 100], [190, 60], [110, 120], [120, 95], [10, 130]], "#ffe24a", 8);
export const snowD = (p: Pen) => { for (let i = 0; i < 3; i++) { const a = (i / 3) * Math.PI; p.stroke([[100 - 80 * Math.cos(a), 100 - 80 * Math.sin(a)], [100 + 80 * Math.cos(a), 100 + 80 * Math.sin(a)]], 12, "#ffffff"); } p.ell(100, 100, 16, 16, "#bfe6ff", 6); };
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
