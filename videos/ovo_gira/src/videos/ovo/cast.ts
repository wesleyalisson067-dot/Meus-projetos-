// The cast of "O ovo que voltou a girar" as lit flat cards (same drawing kit as the bridge short):
// dona Zefa (grey hair, blue dress), seu Juvenal (red cap, moustache, white coat), market folk, plus the 2D effects
// (Zefa's finger, speed lines, the liquid swirl and flecks of the diagram, labels, coffee swirl, fire and steam,
// the free dozen). stage(id, t, cam) lists every card and effect for shot `id` at time t.
import * as THREE from "three";
import { Pen, bodyFront, fxBurst, fxShadow, fxContact, Outfit, Expr, FrontOpts, SKINS } from "../bridge/toon";
import { FPS, P, W, V3, smooth, clamp01, COUNTER_Y, SPIN_Z, BASKET, POT, eggsAt, fingerAt, eggSpeed, diagAt, liquidOn, cupAt,
  DX, DX2, EGG_A, EGG_B, SHELL_H } from "./story";
import { FxPlace, Place } from "../bridge/cast";

export type Stage = { places: Place[]; fx: FxPlace[] };
export type CamInfo = { pos: THREE.Vector3; right: THREE.Vector3; sun: THREE.Vector3; light: "day" | "golden" };

// ---------------- outfits ----------------
const ZEFA: Outfit = { jacket: "#3f6fb5", pants: "#3b3f52", boots: "#5a3b2a", hat: "hair", hair: "#b9b6be", dress: "#5a8fd8", build: "stout", skin: SKINS[3], buttons: "#f4efe6" };
const JUVENAL: Outfit = { jacket: "#f1eee4", pants: "#4a5a6a", boots: "#4a3426", hat: "cap", cap: "#c0353a", moustache: "#3a2a1e", skin: SKINS[1], buttons: "#c0353a", build: "stout" };
const FOLK: Outfit[] = [
  { jacket: "#e8a43a", pants: "#3b3f52", boots: "#4a3426", hat: "cap", cap: "#3f6fb5", skin: SKINS[0] },
  { jacket: "#c25a7a", pants: "#3b3f52", boots: "#4a3426", hat: "hair", hair: "#2a1e18", dress: "#e07a9a", skin: SKINS[2] },
  { jacket: "#2f9a4f", pants: "#5a4a3a", boots: "#4a3426", hat: "hair", hair: "#3a2a1e", skin: SKINS[3] },
  { jacket: "#d9a441", pants: "#3b3f52", boots: "#4a3426", hat: "bonnet", dress: "#d9a441", skin: SKINS[1] },
  { jacket: "#7b5ac9", pants: "#3b3f52", boots: "#4a3426", hat: "cap", cap: "#e8c45a", skin: SKINS[2] },
  { jacket: "#5a8fc2", pants: "#3b3f52", boots: "#4a3426", hat: "hair", hair: "#6a4a2a", dress: "#8fc25a", skin: SKINS[0] },
];

// ---------------- helpers (as in the bridge cast) ----------------
const tmp = new THREE.Vector3();
const hh = (i: number, s = 0) => { const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); };
const q = (v: number, n = 120) => Math.round(v * n) / n;
const tier = (d: number): [number, number, number] =>
  d < 3.2 ? [1800, 3000, 3.0] : d < 6.5 ? [1080, 1800, 1.8] : d < 16 ? [480, 800, 0.8] : [240, 400, 0.4];
let SUN = new THREE.Vector3(0.5, 0.75, -0.4).normalize();
let LNAME: "day" | "golden" = "day";
const light2D = (cam: CamInfo) => {
  const sx = SUN.dot(cam.right), sy = -SUN.y;
  return Math.round(Math.atan2(sy, sx) / (Math.PI / 4)) * (Math.PI / 4);
};
const LEAD = 2 / FPS;
const LID = [0.5, 1, 1, 0.5];
const lidAt = (t: number, i: number) => {
  const f = Math.round(t * FPS);
  let s = Math.round(-60 * hh(i, 9));
  for (let n = 0; s <= f && n < 400; n++) {
    const k = f - s;
    if (k >= 0 && k < 4) return LID[k];
    s += Math.round(15 + 54 * hh(i * 31 + n, 13));
  }
  return 0;
};
const fkey = (o: object) => JSON.stringify(o, (_k, v) => (typeof v === "number" ? q(v) : v));
type Who = { i: number; o: Outfit; okey: string };
const person = (cam: CamInfo, who: Who, x: number, y: number, z: number, fo: FrontOpts, scale = 1): Place => {
  const d = cam.pos.distanceTo(tmp.set(x, y + 1.2, z)) / scale;
  const [w, h, k] = tier(d);
  const f2: FrontOpts = { ...fo, light: light2D(cam), seed: (who.i % 7) + 1 };
  return { key: `F|${who.okey}|${fkey(f2)}`, x, y, z, scale, draw: (p) => bodyFront(p, who.o, f2), size: [w, h, k] } as Place;
};
const CONTACT: Record<"day" | "golden", [number, number, number]> = { day: [0.2, 0.21, 0.33], golden: [0.24, 0.2, 0.33] };
const TAIL: [number, number, number] = [0.42, 0.44, 0.62];
const toSrgb = (v: number) => { const c = clamp01(v); return c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055; };
const hexOf = (c: [number, number, number], k: number) => "#" + c.map((v) => Math.round(255 * toSrgb(1 - (1 - v) * k)).toString(16).padStart(2, "0")).join("");
const blob = (out: Stage, x: number, y: number, z: number, sc = 1, k = 1) => {
  const hl = Math.hypot(SUN.x, SUN.z) || 1, ox = -SUN.x / hl, oz = -SUN.z / hl, rot = Math.atan2(-ox, -oz);
  if (LNAME === "day") {
    const el = Math.asin(Math.min(0.99, Math.max(0.1, SUN.y)));
    const len = Math.min(2.4, Math.max(0.5, 1.6 / Math.tan(el))) * sc, h = len + 0.55 * sc, c = 0.3 * h;
    const tc = hexOf(TAIL, k);
    out.fx.push({ key: `blob|shadow|${tc}`, cw: 128, ch: 256, draw: (p) => fxShadow(p, tc), x: x + ox * c, y: y + 0.018, z: z + oz * c, w: 0.72 * sc, h, flat: true, rot });
  }
  const cc = hexOf(CONTACT[LNAME], k);
  out.fx.push({ key: `blob|contact|${cc}`, cw: 128, ch: 128, draw: (p) => fxContact(p, cc), x: x + ox * 0.03 * sc, y: y + 0.022, z: z + oz * 0.03 * sc, w: 0.52 * sc, h: 0.4 * sc, flat: true, rot });
};
const stand = (out: Stage, cam: CamInfo, who: Who, at: V3, fo: FrontOpts, shadow = true) => {
  const { phase, ...rest } = fo;
  out.places.push(person(cam, who, at[0], at[1], at[2], { mode: "stand", blink: lidAt(phase ?? 0, who.i), ...rest }));
  if (shadow) blob(out, at[0], at[1], at[2]);
};
const talk = (t: number, a: number, b: number, open: Expr, shut: Expr) => (t > a && t < b && Math.floor(t * 8) % 2 ? open : shut);

// ---------------- effect drawings ----------------
const SKIN_Z = SKINS[3];
/** Zefa's hand from above, index finger pointing down; fingertip at (150, 585) of a 300 x 600 card */
const finger = (p: Pen) => {
  p.poly([[95, -10], [205, -10], [200, 250], [100, 250]], "#5a8fd8", 9);
  p.stroke([[100, 230], [200, 230]], 8, "#3f6fb5");
  p.ell(150, 320, 72, 78, SKIN_Z, 9);
  p.line([[110, 330], [92, 395]], SKIN_Z, 30);
  p.line([[150, 360], [150, 575]], SKIN_Z, 42);
  p.ell(150, 540, 13, 9, "#e9b98f", 0);
  p.stroke([[128, 300], [175, 296]], 5, "rgba(36,23,38,.6)");
};
/** speed arcs around a spinning egg (600 x 300) */
const speedFx = (u: number, a: number) => (p: Pen) => {
  const g = p.g;
  g.lineCap = "round";
  for (let k = 0; k < 2; k++) {
    const ph = u * Math.PI * 2 + k * Math.PI;
    g.strokeStyle = `rgba(36,23,38,${(0.8 * a).toFixed(2)})`; g.lineWidth = 30;
    g.beginPath(); g.ellipse(300, 160, 270, 95, 0, ph, ph + 1.3); g.stroke();
    g.strokeStyle = `rgba(255,255,255,${a.toFixed(2)})`; g.lineWidth = 18;
    g.beginPath(); g.ellipse(300, 160, 270, 95, 0, ph, ph + 1.3); g.stroke();
    g.strokeStyle = `rgba(36,23,38,${(0.6 * a).toFixed(2)})`; g.lineWidth = 6;
    g.beginPath(); g.ellipse(300, 160, 285, 108, 0, ph + 0.15, ph + 1.15); g.stroke();
  }
};
/** circular arrows (counter-clockwise), 600 x 600, for the liquid / coffee swirl */
const swirl = (col: string, r = 210, n = 2, w = 34) => (p: Pen) => {
  for (let k = 0; k < n; k++) {
    const a0 = (k * 2 * Math.PI) / n, a1 = a0 + (2 * Math.PI) / n - 0.7, pts: [number, number][] = [];
    for (let i = 0; i <= 24; i++) { const a = a0 + ((a1 - a0) * i) / 24; pts.push([300 + r * Math.cos(a), 300 - r * Math.sin(a)]); }
    p.line(pts, col, w);
    const ax = 300 + r * Math.cos(a1), ay = 300 - r * Math.sin(a1), tx = -Math.sin(a1), ty = -Math.cos(a1);
    const nx = Math.cos(a1), ny = -Math.sin(a1);
    p.poly([[ax + tx * 60, ay + ty * 60], [ax + nx * 46, ay + ny * 46], [ax - nx * 46, ay - ny * 46]], col, 9);
  }
};
const fleck = (col: string) => (p: Pen) => { p.ell(64, 64, 50, 36, col, 7); p.ell(50, 54, 14, 9, "rgba(255,255,255,.85)", 0); };
const text = (s: string, col: string, size = 150) => (p: Pen) => {
  const g = p.g; g.font = `900 ${size}px Inter, 'DejaVu Sans', sans-serif`;
  const fit = Math.min(size, (size * 540) / Math.max(1, g.measureText(s).width)); size = fit;
  g.font = `900 ${size}px Inter, 'DejaVu Sans', sans-serif`; g.textAlign = "center"; g.textBaseline = "middle";
  g.lineJoin = "round"; g.lineWidth = size * 0.16; g.strokeStyle = "#000"; g.strokeText(s, 300, 150); g.fillStyle = col; g.fillText(s, 300, 150);
};
const steamFx = (u: number) => (p: Pen) => {
  for (let k = 0; k < 2; k++) {
    const pts: [number, number][] = [];
    for (let i = 0; i <= 18; i++) pts.push([110 + k * 80 + 18 * Math.sin(i * 0.7 + u * 6.28 + k * 2), 290 - i * 14]);
    p.line(pts, `rgba(255,255,255,${(0.75 * (1 - Math.abs(u - 0.5) * 1.2)).toFixed(3)})`, 14, false);
  }
};
const flame = (u: number) => (p: Pen) => {
  const w = 1 + 0.12 * Math.sin(u * 6.28 * 2), h = 1 + 0.15 * Math.sin(u * 6.28 * 3 + 1);
  const tongue = (cx: number, s: number, c: string) => p.poly([[cx - 70 * s * w, 290], [cx - 40 * s * w, 190], [cx - 10 * s, 120 - 60 * s * h + 30], [cx + 10 * s, 70 * h + 40 * (1 - s)], [cx + 45 * s * w, 180], [cx + 70 * s * w, 290]], c, 8);
  tongue(150, 1.5, "#ff7a2a"); tongue(110, 0.8, "#ffb43a"); tongue(195, 0.9, "#ffb43a"); tongue(150, 0.6, "#ffe27a");
};
const sweat = (p: Pen) => { p.poly([[64, 10], [92, 70], [84, 100], [64, 112], [44, 100], [36, 70]], "#9fd8ff", 7); p.ell(56, 80, 8, 12, "#ffffff", 0); };
const dozen = (p: Pen) => {
  p.ell(150, 150, 120, 40, "#7a5228", 8);
  for (let i = 0; i < 12; i++) { const row = i < 5 ? 0 : i < 9 ? 1 : 2, n = [5, 4, 3][row], j = i - [0, 5, 9][row]; p.ell(150 + (j - (n - 1) / 2) * 44, 150 - row * 30, 22, 28, i % 3 ? "#f3dcc0" : "#f8f2e8", 6); }
  p.poly([[30, 160], [270, 160], [245, 270], [55, 270]], "#b07a3e", 8);
  for (let k = 0; k < 4; k++) p.stroke([[38 + k * 4, 185 + k * 22], [262 - k * 4, 185 + k * 22]], 6, "#7a5228");
  p.line([[45, 165], [70, 40], [230, 40], [255, 165]], "#b07a3e", 16);
};

// ---------------- groups ----------------
const steamOver = (out: Stage, x: number, y: number, z: number, t: number, sc = 1) => {
  for (let k = 0; k < 2; k++) {
    const u = q((t * 0.7 + k * 0.5 + hh(x * 10) * 0.3) % 1, 24);
    out.fx.push({ key: `steam${u}`, cw: 300, ch: 300, draw: steamFx(u), x, y: y + (0.12 + 0.12 * u) * sc, z, w: 0.22 * sc, h: 0.22 * sc, soft: true });
  }
};
const burst = (out: Stage, t: number, t0: number, at: V3, size: number, col = "#fff3b0") => {
  if (t >= t0 && t < t0 + 6 / FPS) {
    const u = q((t - t0) / (6 / FPS), 30);
    out.fx.push({ key: `burst${col}${u}`, cw: 500, ch: 500, draw: (p) => fxBurst(p, u, col), x: at[0], y: at[1], z: at[2], w: size, h: size });
  }
};
/** egg effects on the counter: speed arcs, Zefa's finger */
const eggFx = (out: Stage, id: number, t: number) => {
  for (const e of eggsAt(id, t)) {
    const v = Math.abs(eggSpeed(id, t, e.x));
    if (v > 2.5) {
      const a = q(clamp01((v - 2.5) / 5), 8), u = q((t * 2.2) % 1, 24);
      out.fx.push({ key: `spd${a}_${u}`, cw: 600, ch: 300, draw: speedFx(u, a), x: e.x, y: e.y + 0.004, z: e.z, w: 0.17, h: 0.085, soft: true });
    }
  }
  const f = fingerAt(id, t);
  if (f) {
    const h = 0.2, w = 0.1, tip = f.y + (1 - smooth(f.down)) * 0.3;
    out.fx.push({ key: "finger", cw: 300, ch: 600, draw: finger, x: f.x, y: tip + h * (0.5 - 15 / 600), z: f.z, w, h });
  }
};
const crowd = (out: Stage, cam: CamInfo, t: number, spots: V3[], mood: "laugh" | "watch", i0 = 30) => {
  spots.forEach((at, i) => {
    const expr: Expr = mood === "laugh" ? (Math.floor(t * 6 + i) % 2 ? "laugh" : "grin") : (["smile", "neutral", "smile_closed", "grin"] as Expr[])[i % 4];
    const wave = mood === "laugh" && i % 2 === 0 ? q(0.55 + 0.25 * Math.sin(t * 10 + i), 20) : undefined;
    out.places.push(person(cam, { i: i0 + i, o: FOLK[i % FOLK.length], okey: `f${i % FOLK.length}` }, at[0], 0, at[2],
      { mode: "stand", expr, wave, tilt: mood === "laugh" ? q(4 * Math.sin(t * 9 + i * 1.3), 4) : 0, blink: lidAt(t, i0 + i) }));
    blob(out, at[0], 0, at[2]);
  });
};
const walkers = (out: Stage, cam: CamInfo, t: number) => {
  for (let i = 0; i < 9; i++) {
    const dir = i % 2 ? 1 : -1, z = -1.6 + (i % 5) * 0.8, x = -9 + ((i * 3.7 + dir * 1.2 * t) % 18 + 18) % 18;
    const at: V3 = [x, 0, z];
    out.places.push(person(cam, { i: 50 + i, o: FOLK[i % FOLK.length], okey: `f${i % FOLK.length}` }, at[0], 0, at[2],
      { mode: "stroll", phase: t * 1.7 + i * 0.37, expr: (["smile", "neutral", "smile_closed"] as Expr[])[i % 3], blink: lidAt(t, 50 + i), facing: dir as 1 | -1 }));
    blob(out, at[0], 0, at[2]);
  }
};

/** everything with a face (and the 2D effects) in shot `id` at time t */
export const stage = (id: number, t: number, cam: CamInfo): Stage => {
  const out: Stage = { places: [], fx: [] };
  LNAME = cam.light; SUN = cam.sun.clone().normalize();
  const zefa = (at: V3, fo: FrontOpts, shadow = true) => stand(out, cam, { i: 1, o: ZEFA, okey: "zefa" }, at, { phase: t, ...fo }, shadow);
  const juvenal = (at: V3, fo: FrontOpts, shadow = false) => stand(out, cam, { i: 2, o: JUVENAL, okey: "juv" }, at, { phase: t + 3, ...fo }, shadow);
  switch (id) {
    case 1: zefa(P.zefa, { expr: t < 2.3 ? "smile_closed" : t < 3.2 ? "smile" : "grin" }); break;
    case 2: walkers(out, cam, t); juvenal(P.juvenal, { expr: "grin", wave: 0.6 }); break;
    case 3: juvenal(P.juvenal, { expr: talk(t, W.seu, W.barato + 0.5, "laugh", "grin"), wave: q(0.55 + 0.3 * Math.sin(t * 6), 20) }); crowd(out, cam, t, [[-2.2, 0, -1.2], [2.4, 0, -1.0]], "watch"); break;
    case 4: {
      const sly = t > W.segredo - LEAD;
      juvenal(P.juvenal, { expr: sly ? (t > W.misturava - 0.3 ? "whistle" : "smile_closed") : "grin", look: sly ? -0.6 : 0, wave: t > W.misturava - 0.4 && t < W.cesto + 0.3 ? 0.9 : 0.4 });
      break;
    }
    case 5: {
      zefa(P.zefa, { expr: t < W.girou ? "smile_closed" : "smile", wave: t > W.pegou - 0.1 && t < W.girou + 0.25 ? 0.85 : 0.3 });
      juvenal(P.juvenal, { expr: t > W.girou ? "grin" : "smile" });
      eggFx(out, id, t);
      break;
    }
    case 6: {
      juvenal(P.juvenal, { expr: t < W.vai ? (Math.floor(t * 7) % 2 ? "laugh" : "grin") : talk(t, W.vai, W.piao + 0.4, "laugh", "grin"), tilt: q(4 * Math.sin(t * 9), 4), wave: q(0.6 + 0.3 * Math.sin(t * 8), 20) });
      eggFx(out, id, t);
      break;
    }
    case 7: {
      zefa(P.zefa, { expr: t < W.voltou ? "smile_closed" : "grin" });
      eggFx(out, id, t);
      burst(out, t, W.parou, [0, COUNTER_Y + 0.06, SPIN_Z], 0.16);
      break;
    }
    case 8: zefa(P.zefa, { expr: talk(t, W.cru1 - 0.05, W.cru1 + 0.32, "laugh", "grin"), wave: 0.5 }); eggFx(out, 7, t); break;
    case 9: {
      zefa(P.zefa, { expr: t < W.ficou ? "smile_closed" : "smile" });
      juvenal(P.juvenal, { expr: t > W.ficou ? "nervous" : "smile" });
      eggFx(out, id, t);
      burst(out, t, W.parou2, [0.24, COUNTER_Y + 0.06, SPIN_Z], 0.16);
      break;
    }
    case 10: {
      zefa(P.zefa, { expr: talk(t, W.cozido - 0.05, W.cozido + 0.4, "laugh", t > W.cru2 - 0.1 ? talk(t, W.cru2 - 0.05, W.cru2 + 0.3, "laugh", "grin") : "smile"), wave: t > W.cru2 - 0.1 ? 0.7 : 0.4 });
      juvenal(P.juvenal, { expr: t < W.voltou3 ? "nervous" : "pained" });
      if (t > W.voltou3) out.fx.push({ key: "sweat", cw: 128, ch: 128, draw: sweat, x: P.juvenal[0] + 0.24, y: 1.78 - 0.08 * ((t * 1.5) % 1), z: P.juvenal[2] + 0.05, w: 0.1, h: 0.1 });
      eggFx(out, id, t);
      break;
    }
    case 11: case 13: {
      const d = diagAt(id, t)!;
      const on = liquidOn(id, t), yT = SHELL_H - 0.07 + 0.012;
      if (!d.cooked) {
        // swirl arrows on the white and flecks carried by the liquid
        out.fx.push({ key: "swirlL", cw: 600, ch: 600, draw: swirl("#ff7a3a", 225, 2, 30), x: DX, y: yT + 0.01, z: 0, w: 1.15, h: 1.15, flat: true, rot: d.liquid });
        for (let i = 0; i < 10; i++) {
          const r = 0.38 + 0.25 * hh(i, 2), a = d.liquid + (i / 10) * Math.PI * 2 + hh(i, 5);
          out.fx.push({ key: "fleckW", cw: 128, ch: 128, draw: fleck("#fff8d8"), x: DX + r * Math.cos(a), y: yT, z: -r * Math.sin(a) * (EGG_B / EGG_A + 0.15), w: 0.07, h: 0.05, flat: true, rot: a });
        }
        out.fx.push({ key: "swirlY", cw: 600, ch: 600, draw: swirl("#ffd27a", 170, 2, 40), x: DX - 0.06, y: SHELL_H - 0.07 + 0.11, z: 0, w: 0.5, h: 0.5, flat: true, rot: d.liquid * 1.0 });
        if (t > W.clara - LEAD) out.fx.push({ key: "tClara", cw: 600, ch: 300, draw: text("CLARA", "#fff8d8", 120), x: DX + 0.55, y: 0.75, z: 0.55, w: 0.62, h: 0.31 });
        if (t > W.gema - LEAD) out.fx.push({ key: "tGema", cw: 600, ch: 300, draw: text("GEMA", "#ffb43a", 120), x: DX - 0.4, y: 0.85, z: 0.15, w: 0.55, h: 0.27 });
        if (t > W.liquido - LEAD && t < W.puxa) out.fx.push({ key: "tGira", cw: 600, ch: 300, draw: text("CONTINUA GIRANDO", "#ff7a3a", 120), x: DX, y: 0.7, z: 1.05, w: 1.15, h: 0.57 });
        if (t > W.puxa - LEAD && t < W.volta + 0.6) out.fx.push({ key: "tPuxa", cw: 600, ch: 300, draw: text("PUXA A CASCA", "#ffd84a", 120), x: DX, y: 0.7, z: 1.05, w: 1.1, h: 0.55 });
      } else {
        if (on > 0.5) out.fx.push({ key: "swirlC", cw: 600, ch: 600, draw: swirl("#7cc8ff", 280, 3, 26), x: DX, y: SHELL_H + 0.03, z: 0, w: 1.7, h: 1.7, flat: true, rot: d.shell });
        if (t > W.duro - LEAD && t < W.parouC - 0.1) out.fx.push({ key: "tDuro", cw: 600, ch: 300, draw: text("TUDO DURO", "#ffffff", 120), x: DX, y: 1.35, z: -0.2, w: 1.15, h: 0.57 });
        if (t > W.parouC - 0.1) out.fx.push({ key: "tParou", cw: 600, ch: 300, draw: text("PAROU TUDO", "#ffd84a", 120), x: DX, y: 1.35, z: -0.2, w: 1.15, h: 0.57 });
      }
      if (d.finger > 0.001) {
        const h = 1.1, tipY = SHELL_H + (1 - smooth(d.finger)) * 1.4, zf = -EGG_B + 0.02;
        out.fx.push({ key: "finger", cw: 300, ch: 600, draw: finger, x: DX + 0.05, y: tipY + h * (0.5 - 15 / 600), z: zf, w: h / 2, h });
      }
      void EGG_A;
      break;
    }
    case 12: {
      const c = cupAt(t), y = 0.5 + 0.008;
      out.fx.push({ key: "swirlCafe", cw: 600, ch: 600, draw: swirl("#c9905a", 200, 3, 24), x: DX2, y, z: 0, w: 0.9, h: 0.9, flat: true, rot: c.coffee });
      for (let i = 0; i < 9; i++) {
        const r = 0.08 + 0.38 * hh(i, 7), a = c.coffee * (1.15 - 0.4 * r) + (i / 9) * Math.PI * 2;
        out.fx.push({ key: "fleckC", cw: 128, ch: 128, draw: fleck("#e3b98a"), x: DX2 + r * Math.cos(a), y: y + 0.002, z: -r * Math.sin(a), w: 0.07, h: 0.05, flat: true, rot: a });
      }
      steamOver(out, DX2 - 0.15, 0.62, 0, t, 2.6);
      if (t > W.para2 - LEAD && t < W.mexer + 0.5) out.fx.push({ key: "tPara", cw: 600, ch: 300, draw: text("PAROU DE MEXER", "#ffffff", 120), x: DX2, y: 1.45, z: -0.3, w: 1.1, h: 0.55 });
      if (t > W.continua - LEAD) out.fx.push({ key: "tCont", cw: 600, ch: 300, draw: text("CONTINUA GIRANDO", "#ffd84a", 120), x: DX2, y: 1.45, z: -0.3, w: 1.2, h: 0.6 });
      break;
    }
    case 14: {
      zefa(P.zefa, { expr: t < W.pe ? "smile" : "grin" });
      eggFx(out, id, t);
      burst(out, t, W.pe, [-0.075, COUNTER_Y + 0.09, SPIN_Z], 0.14, "#ffffff");
      break;
    }
    case 15: {
      juvenal([POT[0] - 0.8, 0, POT[2] - 0.45], { expr: Math.floor(t * 3) % 2 ? "pained" : "nervous", wave: 0.8 }, true);
      zefa([POT[0] + 1.0, 0, POT[2] + 0.2], { expr: "grin" });
      crowd(out, cam, t, [[-2.2, 0, -0.3], [-1.6, 0, 0.5], [1.9, 0, -0.6], [2.6, 0, 0.1], [-2.8, 0, -1.2], [3.0, 0, -1.4], [0.6, 0, -2.0]], "laugh");
      for (let k = 0; k < 3; k++) {
        const u = q((t * 2.4 + k * 0.33) % 1, 24), a = (k / 3) * Math.PI * 2;
        out.fx.push({ key: `flame${u}`, cw: 300, ch: 300, draw: flame(u), x: POT[0] + 0.22 * Math.cos(a), y: 0.2, z: POT[2] + 0.22 * Math.sin(a), w: 0.42, h: 0.42 });
      }
      steamOver(out, POT[0] - 0.12, 0.85, POT[2], t, 2.6); steamOver(out, POT[0] + 0.14, 0.9, POT[2] + 0.05, t + 0.43, 2.2);
      break;
    }
    case 16: {
      juvenal(P.juvenal16, { expr: "pained", wave: 0.85 }, true);
      zefa(P.zefa16, { expr: t > W.duzia - LEAD ? "laugh" : "grin", wave: 0.85 });
      const held = t > W.ganhou - 0.1, k = smooth((t - (W.ganhou - 0.1)) / 0.4);
      const x = held ? P.juvenal16[0] + 0.3 + (P.zefa16[0] - 0.25 - P.juvenal16[0] - 0.3) * k : P.juvenal16[0] + 0.3;
      out.fx.push({ key: "dozen", cw: 300, ch: 300, draw: dozen, x, y: 1.02 + 0.06 * Math.sin(k * Math.PI), z: P.zefa16[2] + 0.12, w: 0.42, h: 0.42 });
      break;
    }
    case 17: {
      juvenal(P.juvenal, { expr: t > W.girar - 0.2 ? "angry" : "stern", wave: t > W.nunca ? 0.75 : undefined });
      const walk = smooth((t - 54.2) / 2.5), x = P.zefa17[0] + 1.6 * walk;
      out.places.push(person(cam, { i: 1, o: ZEFA, okey: "zefa" }, x, 0, P.zefa17[2], { mode: walk > 0.02 && walk < 0.98 ? "stroll" : "stand", phase: t * 1.7, expr: "grin", blink: lidAt(t, 1), facing: 1 }));
      blob(out, x, 0, P.zefa17[2]);
      out.fx.push({ key: "dozen", cw: 300, ch: 300, draw: dozen, x: x + 0.25, y: 1.0, z: P.zefa17[2] + 0.12, w: 0.4, h: 0.4 });
      break;
    }
  }
  void BASKET;
  return out;
};
export { ZEFA, JUVENAL };
