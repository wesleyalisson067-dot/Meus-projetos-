// The cast of "O fantasma do Edificio Primavera" as lit flat cards (same drawing kit as the bridge short):
// dona Marta (white hair, purple dress), the priest (black cassock), seu Bento the plumber (blue overalls, orange cap),
// residents, plus the 2D effects (the ghost, the cat, holy water, toolbox, impact bursts, the gauge dial, labels,
// the pillow). stage(id, t, cam) lists every card and effect for shot `id` at time t.
import * as THREE from "three";
import { Pen, bodyFront, fxBurst, fxShadow, fxContact, Outfit, Expr, FrontOpts, SKINS } from "../bridge/toon";
import { FPS, P, W, V3, smooth, clamp01, ramp, fy, BUMS, RISER_X, RISER_Z, TOILET_X, SINK_X, TAP_Y, WARDROBE, CAT_Y, shakeAt,
  DX, DX3, PIPE_Y, PIPE_R2, GATE_X, STUB_X, WAG_L, wagonsAt, hitTimes, frontX, gaugeAt, stubAt, RUN_N, runnerAt, DX2, ZIG, cornerT, tapFlow } from "./story";
import { FxPlace, Place } from "../bridge/cast";

export type Stage = { places: Place[]; fx: FxPlace[] };
export type CamInfo = { pos: THREE.Vector3; right: THREE.Vector3; sun: THREE.Vector3; light: "day" | "golden" };

// ---------------- outfits ----------------
const MARTA: Outfit = { jacket: "#8a4fb0", pants: "#3b3f52", boots: "#5a3b2a", hat: "hair", hair: "#e8e2dc", dress: "#a466c8", build: "stout", skin: SKINS[1], buttons: "#f4efe6" };
const PADRE: Outfit = { jacket: "#24222a", pants: "#24222a", boots: "#1a1a1e", hat: "hair", hair: "#3a2a1e", dress: "#2a2830", skin: SKINS[0], buttons: "#f4efe6" };
const BENTO: Outfit = { jacket: "#3f6fb5", pants: "#3f6fb5", boots: "#4a3426", hat: "cap", cap: "#e8a43a", moustache: "#2a1e18", skin: SKINS[3], buttons: "#e8c45a", build: "stout" };
const FOLK: Outfit[] = [
  { jacket: "#e8a43a", pants: "#3b3f52", boots: "#4a3426", hat: "cap", cap: "#2f9a4f", skin: SKINS[0] },
  { jacket: "#c25a7a", pants: "#3b3f52", boots: "#4a3426", hat: "hair", hair: "#2a1e18", dress: "#e07a9a", skin: SKINS[2] },
  { jacket: "#2f9a4f", pants: "#5a4a3a", boots: "#4a3426", hat: "hair", hair: "#3a2a1e", skin: SKINS[3] },
  { jacket: "#d9a441", pants: "#3b3f52", boots: "#4a3426", hat: "hair", hair: "#8a5a2a", dress: "#d9a441", skin: SKINS[1] },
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
const person = (cam: CamInfo, who: Who, x: number, y: number, z: number, fo: FrontOpts, scale = 1, sx = 1): Place => {
  const d = cam.pos.distanceTo(tmp.set(x, y + 1.2, z)) / scale;
  const [w, h, k] = tier(d);
  const f2: FrontOpts = { ...fo, light: light2D(cam), seed: (who.i % 7) + 1 };
  return { key: `F|${who.okey}|${fkey(f2)}`, x, y, z, scale, draw: (p) => bodyFront(p, who.o, f2), size: [w, h, k], ...(sx !== 1 ? { roll: (1 - sx) * 1.5 } : {}) };
};
const CONTACT: Record<"day" | "golden", [number, number, number]> = { day: [0.2, 0.21, 0.33], golden: [0.24, 0.2, 0.33] };
const toSrgb = (v: number) => { const c = clamp01(v); return c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055; };
const hexOf = (c: [number, number, number], k: number) => "#" + c.map((v) => Math.round(255 * toSrgb(1 - (1 - v) * k)).toString(16).padStart(2, "0")).join("");
/** contact blob only (indoors there is no sun shadow tail) */
const blob = (out: Stage, x: number, y: number, z: number, sc = 1, tail = false) => {
  const hl = Math.hypot(SUN.x, SUN.z) || 1, ox = -SUN.x / hl, oz = -SUN.z / hl, rot = Math.atan2(-ox, -oz);
  if (tail && LNAME === "day") {
    const el = Math.asin(Math.min(0.99, Math.max(0.1, SUN.y)));
    const len = Math.min(2.4, Math.max(0.5, 1.6 / Math.tan(el))) * sc, h = len + 0.55 * sc, c = 0.3 * h, tc = hexOf([0.42, 0.44, 0.62], 1);
    out.fx.push({ key: `blob|shadow|${tc}`, cw: 128, ch: 256, draw: (p) => fxShadow(p, tc), x: x + ox * c, y: y + 0.018, z: z + oz * c, w: 0.72 * sc, h, flat: true, rot });
  }
  const cc = hexOf(CONTACT[LNAME], 1);
  out.fx.push({ key: `blob|contact|${cc}`, cw: 128, ch: 128, draw: (p) => fxContact(p, cc), x, y: y + 0.03, z, w: 0.52 * sc, h: 0.4 * sc, flat: true, rot });
};
const talk = (t: number, a: number, b: number, open: Expr, shut: Expr) => (t > a && t < b && Math.floor(t * 8) % 2 ? open : shut);
/** a jump (y offset) right after each BUM */
const hop = (t: number) => BUMS.reduce((s, t0) => { const u = t - t0; return s + (u > 0 && u < 0.45 ? 0.22 * Math.sin((u / 0.45) * Math.PI) : 0); }, 0);
const afterBum = (t: number, d = 1.2) => BUMS.some((t0) => t > t0 - LEAD && t < t0 + d);

// ---------------- effect drawings ----------------
const text = (s: string, col: string, size = 150) => (p: Pen) => {
  const g = p.g; g.font = `900 ${size}px Inter, 'DejaVu Sans', sans-serif`;
  const fit = Math.min(size, (size * 540) / Math.max(1, g.measureText(s).width)); size = fit;
  g.font = `900 ${size}px Inter, 'DejaVu Sans', sans-serif`; g.textAlign = "center"; g.textBaseline = "middle";
  g.lineJoin = "round"; g.lineWidth = size * 0.16; g.strokeStyle = "#000"; g.strokeText(s, 300, 150); g.fillStyle = col; g.fillText(s, 300, 150);
};
const ghost = (u: number) => (p: Pen) => {
  const pts: [number, number][] = [];
  for (let i = 0; i <= 20; i++) { const a = Math.PI + (i / 20) * Math.PI; pts.push([200 + 120 * Math.cos(a), 170 + 120 * Math.sin(a)]); }
  for (let i = 0; i <= 8; i++) pts.push([320 - i * 30, 360 + (i % 2 ? -26 : 8) + 10 * Math.sin(u * 6.28 + i)]);
  p.poly(pts, "#f8fbff", 10);
  p.ell(160, 170, 20, 30, "#241726", 0); p.ell(240, 170, 20, 30, "#241726", 0);
  p.ell(200, 240, 26, 32, "#241726", 0);
  p.stroke([[85, 220], [40, 190]], 10, "#241726"); p.stroke([[315, 220], [360, 185]], 10, "#241726");
};
const bubble = (p: Pen) => {
  p.ell(200, 160, 170, 130, "#ffffff", 9); p.ell(90, 330, 30, 22, "#ffffff", 7); p.ell(50, 385, 16, 12, "#ffffff", 6);
  const g = p.g; g.save(); g.translate(110, 50); g.scale(0.45, 0.45); ghost(0.3)(p); g.restore();
};
const cat = (mode: "scared" | "sleep", u: number) => (p: Pen) => {
  const fur = "#8a8f9a", dark = "#5a5f6a";
  if (mode === "scared") {
    // arched back, fur spikes, big eyes
    const pts: [number, number][] = [];
    for (let i = 0; i <= 24; i++) { const a = Math.PI + (i / 24) * Math.PI, r = 150 + (i % 2 ? 22 : 0); pts.push([300 + 1.25 * r * Math.cos(a), 330 + r * Math.sin(a) * 0.9]); }
    pts.push([480, 330], [470, 380], [440, 380], [430, 335], [175, 335], [165, 380], [135, 380], [125, 330]);
    p.poly(pts, fur, 10);
    p.line([[460, 300], [530, 220 + 10 * Math.sin(u * 30)], [520, 130]], fur, 26);
    p.ell(170, 220, 85, 78, fur, 10);
    p.poly([[110, 175], [118, 100], [160, 155]], fur, 9); p.poly([[180, 150], [225, 92], [232, 170]], fur, 9);
    p.ell(140, 215, 26, 30, "#ffffff", 6); p.ell(200, 212, 26, 30, "#ffffff", 6); p.ell(143, 218, 8, 10, "#241726", 0); p.ell(203, 215, 8, 10, "#241726", 0);
    p.ell(172, 262, 16, 12, "#241726", 0);
    for (const s of [-1, 1]) p.stroke([[172 + s * 20, 250], [172 + s * 90, 236]], 4, dark);
  } else {
    p.ell(300, 320, 190, 90, fur, 10);
    p.ell(170, 300, 80, 70, fur, 10);
    p.poly([[115, 260], [125, 195], [165, 245]], fur, 9); p.poly([[180, 240], [220, 185], [228, 255]], fur, 9);
    p.arc(145, 300, 18, 8, 20, 160, 6); p.arc(200, 298, 18, 8, 20, 160, 6);
    p.line([[480, 340], [440, 400], [300, 405]], fur, 24);
    p.g.fillStyle = "#3f6fb5"; p.g.font = "900 70px sans-serif"; p.g.textAlign = "center";
    const k = (u * 3) % 3; p.g.globalAlpha = 0.9; p.g.fillText("z", 260 + 30 * k, 160 - 30 * k); p.g.font = "900 50px sans-serif"; p.g.fillText("z", 330 + 20 * k, 110 - 20 * k); p.g.globalAlpha = 1;
  }
};
const drops = (u: number) => (p: Pen) => {
  for (let i = 0; i < 7; i++) {
    const a = -0.9 + i * 0.28, r = 60 + 220 * u + 18 * (i % 3);
    const x = 40 + r * Math.cos(a) * 1.1, y = 260 + r * Math.sin(a) + 160 * u * u;
    p.poly([[x, y - 18], [x + 11, y + 4], [x, y + 14], [x - 11, y + 4]], "#9fd8ff", 6);
  }
};
const toolbox = (p: Pen) => {
  p.poly([[30, 120], [270, 120], [270, 270], [30, 270]], "#d8453c", 9);
  p.poly([[40, 90], [260, 90], [270, 120], [30, 120]], "#b8362e", 8);
  p.line([[110, 90], [110, 55], [190, 55], [190, 90]], "#5a5f6a", 14);
  p.stroke([[30, 175], [270, 175]], 8, "#8a2a24");
  p.ell(150, 175, 16, 12, "#e8c45a", 6);
};
const wrench = (p: Pen) => { p.line([[60, 240], [230, 70]], "#9aa3ab", 30); p.ell(240, 60, 46, 46, "#9aa3ab", 9); p.ell(252, 48, 18, 18, "#f4efe6", 0); };
const gauge = (v: number) => (p: Pen) => {
  p.ell(200, 200, 180, 180, "#5a646e", 10); p.ell(200, 200, 156, 156, "#fdf8ee", 6);
  const ang = (x: number) => Math.PI * (0.75 + 1.5 * (x / 10));
  const g = p.g;
  g.lineWidth = 22; g.strokeStyle = "#e2453c"; g.beginPath(); g.arc(200, 200, 128, ang(7.5), ang(10)); g.stroke();
  g.strokeStyle = "#2f9a4f"; g.beginPath(); g.arc(200, 200, 128, ang(0), ang(3)); g.stroke();
  g.fillStyle = "#241726"; g.font = "bold 34px sans-serif"; g.textAlign = "center"; g.textBaseline = "middle";
  for (let i = 0; i <= 10; i += 2) { const a = ang(i); g.fillText(String(i), 200 + 96 * Math.cos(a), 200 + 96 * Math.sin(a)); }
  for (let i = 0; i <= 10; i++) { const a = ang(i); p.stroke([[200 + 140 * Math.cos(a), 200 + 140 * Math.sin(a)], [200 + 154 * Math.cos(a), 200 + 154 * Math.sin(a)]], 5); }
  g.font = "bold 26px sans-serif"; g.fillText("bar", 200, 290);
  const a = ang(Math.max(0, Math.min(10.6, v)));
  p.poly([[200 + 130 * Math.cos(a), 200 + 130 * Math.sin(a)], [200 + 12 * Math.cos(a + 1.57), 200 + 12 * Math.sin(a + 1.57)], [200 - 26 * Math.cos(a), 200 - 26 * Math.sin(a)], [200 + 12 * Math.cos(a - 1.57), 200 + 12 * Math.sin(a - 1.57)]], "#c0353a", 6);
  p.ell(200, 200, 18, 18, "#241726", 0);
};
const pillow = (p: Pen) => {
  p.poly([[40, 90], [150, 70], [260, 90], [280, 150], [260, 210], [150, 230], [40, 210], [20, 150]], "#f4e2f0", 9);
  p.stroke([[90, 120], [140, 150], [90, 180]], 6, "#d8a8c8"); p.stroke([[210, 120], [160, 150], [210, 180]], 6, "#d8a8c8");
};
const swirlBowl = (u: number) => (p: Pen) => {
  for (let k = 0; k < 3; k++) {
    const pts: [number, number][] = [];
    for (let i = 0; i <= 20; i++) { const a = u * 6.28 + k * 2.09 + i * 0.16, r = 40 + i * 5; pts.push([150 + r * Math.cos(a), 150 + r * Math.sin(a) * 0.8]); }
    p.line(pts, "#6fc0f0", 12);
  }
};
const burst = (out: Stage, t: number, t0: number, at: V3, size: number, col = "#fff3b0") => {
  if (t >= t0 && t < t0 + 6 / FPS) {
    const u = q((t - t0) / (6 / FPS), 30);
    out.fx.push({ key: `burst${col}${u}`, cw: 500, ch: 500, draw: (p) => fxBurst(p, u, col), x: at[0], y: at[1], z: at[2], w: size, h: size });
  }
};

/** everything with a face (and the 2D effects) in shot `id` at time t */
export const stage = (id: number, t: number, cam: CamInfo): Stage => {
  const out: Stage = { places: [], fx: [] };
  LNAME = cam.light; SUN = cam.sun.clone().normalize();
  const put = (who: Who, at: V3, fo: FrontOpts, sh = true, scale = 1, sx = 1) => {
    out.places.push(person(cam, who, at[0], at[1], at[2], { mode: "stand", blink: lidAt(t, who.i), ...fo }, scale, sx));
    if (sh) blob(out, at[0], at[1], at[2], scale, at[2] > 0.5);
  };
  const marta = (at: V3, fo: FrontOpts, sh = true) => put({ i: 1, o: MARTA, okey: "marta" }, at, fo, sh);
  const padre = (at: V3, fo: FrontOpts, sh = true) => put({ i: 2, o: PADRE, okey: "padre" }, at, fo, sh);
  const bento = (at: V3, fo: FrontOpts, sh = true) => put({ i: 3, o: BENTO, okey: "bento" }, at, fo, sh);
  const folk = (i: number, at: V3, fo: FrontOpts) => put({ i: 20 + i, o: FOLK[i % FOLK.length], okey: `f${i % FOLK.length}` }, at, fo);
  const bumFace = (calm: Expr) => (afterBum(t) ? "shock" : calm);
  const up = (at: V3): V3 => [at[0], at[1] + hop(t), at[2]];
  const pipeBursts = () => { for (const t0 of BUMS) for (let k = 0; k < 3; k++) burst(out, t, t0 + k * 0.03, [RISER_X, fy(k) + 1.6, RISER_Z + 0.2], 0.7); };
  const residents = () => {
    folk(0, up([2.3, 0, -2.6]), { expr: bumFace("smile") });
    marta(up([1.5, fy(1), -2.2]), { expr: bumFace("smile_closed") });
    folk(3, up([-0.3, fy(1), -2.8]), { expr: bumFace("neutral") });
    folk(1, up([0.4, fy(2), -2.6]), { expr: bumFace("smile") });
    folk(2, up([-2.0, fy(2), -2.4]), { expr: bumFace("whistle") });
  };
  const catFx = (scaredNow: boolean, size = 0.62) => {
    const tr = scaredNow ? 0.012 * Math.sin(t * 70) : 0;
    out.fx.push({ key: `cat${scaredNow ? "s" : "z"}${q((t * 2) % 1, 12)}`, cw: 600, ch: 450, draw: cat(scaredNow ? "scared" : "sleep", (t * 2) % 1), x: WARDROBE[0] + tr, y: CAT_Y + size * 0.37, z: WARDROBE[2] + 0.05, w: size, h: size * 0.75 });
  };
  switch (id) {
    case 1: {
      if (t > W.fantasma - 0.15) {
        const k = smooth((t - W.fantasma + 0.15) / 0.35), u = q((t * 0.8) % 1, 24);
        out.fx.push({ key: `ghost${u}`, cw: 400, ch: 420, draw: ghost(u), x: 2.27, y: 4.7 + 0.08 * Math.sin(t * 4), z: 0.35, w: 0.95 * k, h: 1.0 * k, soft: true });
      }
      break;
    }
    case 2: {
      marta(P.marta2, { expr: talk(t, W.pelo, W.jurava + 0.4, "angry_talk", "nervous"), wave: q(0.6 + 0.3 * Math.sin(t * 7), 20) });
      folk(5, P.neighbor2, { expr: t > W.jurava ? "smile_closed" : "neutral" });
      out.fx.push({ key: "bubble", cw: 400, ch: 420, draw: bubble, x: P.marta2[0] + 0.45, y: fy(1) + 2.3, z: P.marta2[2] - 0.2, w: 0.55, h: 0.58 });
      break;
    }
    case 3: residents(); catFx(false, 0.5); break;
    case 4: {
      const press = t > W.descarga - 0.2 && t < W.descarga + 0.5;
      folk(2, P.resident4, { expr: t < W.descarga ? "whistle" : "smile_closed", wave: press ? 0.95 : 0.3 });
      if (t > W.descarga) { const u = q((t * 1.5) % 1, 24); out.fx.push({ key: `bowl${u}`, cw: 300, ch: 300, draw: swirlBowl(u), x: TOILET_X, y: fy(2) + 0.43, z: -3.25, w: 0.34, h: 0.34, flat: true }); }
      break;
    }
    case 5: residents(); catFx(afterBum(t, 9), 0.5); pipeBursts(); break;
    case 6: catFx(true, 0.7); break;
    case 7: {
      const blessing = t > W.benzeu - 0.1 && t < W.bum2;
      marta(up(P.marta7), { expr: t > W.bum2 - LEAD ? "shock" : talk(t, W.dona, W.padre + 0.3, "angry_talk", "nervous") });
      padre(up(P.padre7), { expr: t > W.bum2 - LEAD ? "shock" : blessing ? "smile_closed" : "neutral", wave: blessing ? q(0.6 + 0.35 * Math.sin(t * 12), 20) : 0.3 });
      if (blessing) { const u = q(((t - W.benzeu) * 1.6) % 1, 20); out.fx.push({ key: `drops${u}`, cw: 400, ch: 400, draw: drops(u), x: P.padre7[0] + 0.55, y: fy(1) + 1.55, z: P.padre7[2] - 0.3, w: 0.8, h: 0.8 }); }
      burst(out, t, W.bum2, [RISER_X, fy(1) + 1.6, RISER_Z + 0.2], 0.9);
      burst(out, t, W.bum2 + 0.04, [TOILET_X, fy(1) + 1.6, RISER_Z + 0.2], 0.7);
      break;
    }
    case 8: {
      const walk = 1 - smooth((t - 17.6) / 1.1), x = P.bento8[0] + 1.6 * walk;
      out.places.push(person(cam, { i: 3, o: BENTO, okey: "bento" }, x, 0, P.bento8[2], { mode: walk > 0.03 ? "stroll" : "stand", phase: t * 1.8, expr: t > W.encanador - 0.2 ? "grin" : "smile", blink: lidAt(t, 3), facing: walk > 0.03 ? -1 : 0, wave: walk < 0.03 ? 0.5 : undefined }));
      blob(out, x, 0, P.bento8[2], 1, true);
      out.fx.push({ key: "toolbox", cw: 300, ch: 300, draw: toolbox, x: x + 0.32, y: 0.62 + (walk > 0.03 ? 0.02 * Math.sin(t * 22) : 0), z: P.bento8[2] + 0.12, w: 0.42, h: 0.42 });
      break;
    }
    case 9: {
      bento(P.bento9, { expr: t > W.bum3 - LEAD ? "smile_closed" : t > W.fechou - 0.1 ? "grin" : "smile", wave: (t > W.abriu - 0.2 && t < W.abriu + 0.4) || (t > W.fechou - 0.25 && t < W.fechou + 0.35) ? 0.95 : 0.35 });
      if (tapFlow(t) > 0.05) { const u = q((t * 3) % 1, 12); out.fx.push({ key: `splash${u}`, cw: 300, ch: 300, draw: swirlBowl(u), x: SINK_X, y: 0.8, z: -3.6, w: 0.3, h: 0.3, flat: true }); }
      burst(out, t, W.bum3, [SINK_X, 0.62, RISER_Z + 0.2], 0.6);
      burst(out, t, W.bum3 + 0.03, [RISER_X, 0.62, RISER_Z + 0.2], 0.6);
      burst(out, t, W.bum3 + 0.06, [SINK_X, TAP_Y, RISER_Z + 0.25], 0.45);
      break;
    }
    case 10: {
      bento(P.bento10, { expr: talk(t, W.fantasma2 - 0.05, W.ariete + 0.45, "laugh", "grin"), wave: t > W.isso ? 0.8 : 0.4 });
      marta(P.marta10, { expr: t > W.golpe ? "shock" : "nervous" });
      padre(P.padre10, { expr: t > W.golpe ? "dazed" : "neutral" });
      out.fx.push({ key: "wrench", cw: 300, ch: 300, draw: wrench, x: P.bento10[0] - 0.35, y: 1.05, z: P.bento10[2] + 0.1, w: 0.35, h: 0.35 });
      break;
    }
    case 11: {
      if (t < W.trem + 0.8) out.fx.push({ key: "tAgua", cw: 600, ch: 300, draw: text("ÁGUA", "#9fd8ff", 140), x: frontX(t) - 0.9, y: 1.85, z: 0.3, w: 1.0, h: 0.5 });
      if (t > W.valvula - LEAD) out.fx.push({ key: "tValv", cw: 600, ch: 300, draw: text("VÁLVULA", "#ffd84a", 120), x: GATE_X - 1.1, y: PIPE_Y + 1.3, z: 0.5, w: 0.9, h: 0.45 });
      const ws = wagonsAt(t);
      hitTimes().forEach((th, i) => {
        if (i === 0) burst(out, t, th, [GATE_X - 0.05, PIPE_Y, 0.45], 0.7, "#ffffff");
        else { const w = ws[i - 1]; burst(out, t, th, [w.x - WAG_L / 2, PIPE_Y, 0.45], i === ws.length - 1 ? 1.2 : 0.6, "#ffffff"); }
      });
      break;
    }
    case 12: {
      for (let i = RUN_N - 1; i >= 0; i--) {
        const r = runnerAt(i, t), piled = r.stopped && i > 0;
        const expr: Expr = !r.stopped ? (i === 0 ? "grin" : "smile") : i === 0 ? (t > W.amassa ? "pained" : "nervous") : "shock";
        out.places.push(person(cam, { i: 40 + i, o: FOLK[i % FOLK.length], okey: `f${i % FOLK.length}` }, DX3 + (i % 2 ? 0.18 : -0.18), 0, r.z,
          { mode: r.stopped ? "stand" : "march", phase: t * 2.4 + i * 0.31, expr, blink: lidAt(t, 40 + i), tilt: piled ? -8 : 0, wave: piled ? 0.9 : undefined }, 1, piled ? 0.9 : 1));
        blob(out, DX3 + (i % 2 ? 0.18 : -0.18), 0, r.z);
        burst(out, t, r.tStop, [DX3, 1.3, r.z + 0.25], i === 0 ? 0 : 0.5 + 0.1 * i, "#ffffff");
      }
      break;
    }
    case 13: {
      const v = q(gaugeAt(t), 20);
      out.fx.push({ key: `gauge${v}`, cw: 400, ch: 400, draw: gauge(v), x: GATE_X - 0.45, y: PIPE_Y + 1.05, z: 0.12, w: 0.5, h: 0.5 });
      break;
    }
    case 14: {
      for (let i = 1; i < ZIG.length - 1; i++) burst(out, t, cornerT(i), [DX2 + ZIG[i][0], ZIG[i][1], 0.3], 0.5, "#ffffff");
      break;
    }
    case 15: {
      const s = stubAt(t);
      if (s.show > 0.9 && t > W.ar - LEAD) {
        const top = PIPE_Y + PIPE_R2 + 0.1 + 1.4, lv = PIPE_Y + PIPE_R2 + 0.1 + 1.4 * s.level;
        out.fx.push({ key: "tAr", cw: 600, ch: 300, draw: text("AR", "#ffffff", 150), x: STUB_X, y: (top + lv) / 2, z: 0.35, w: 0.36, h: 0.18 });
      }
      if (t > W.almofada - LEAD) {
        const k = smooth((t - W.almofada + LEAD) / 0.25);
        out.fx.push({ key: "pillow", cw: 300, ch: 300, draw: pillow, x: STUB_X + 0.62, y: PIPE_Y + 2.15 + 0.03 * Math.sin(t * 6), z: 0.3, w: 0.5 * k, h: 0.5 * k });
      }
      if (t > W.instalou - LEAD && t < W.ar) out.fx.push({ key: "wrench", cw: 300, ch: 300, draw: wrench, x: STUB_X + 0.5, y: PIPE_Y + 1.4 + 0.05 * Math.sin(t * 18), z: 0.3, w: 0.4, h: 0.4, rot: 0.3 * Math.sin(t * 10) });
      break;
    }
    case 16: {
      folk(0, [2.3, 0, -2.6], { expr: "smile" });
      marta([1.5, fy(1), -2.2], { expr: "grin" });
      folk(3, [-0.3, fy(1), -2.8], { expr: "smile_closed" });
      folk(2, [-2.0, fy(2), -2.4], { expr: "whistle", wave: 0.9 });
      catFx(false, 0.5);
      break;
    }
    case 17: {
      marta(P.marta17, { expr: t > W.ate ? talk(t, W.ate, W.padre2 + 0.4, "laugh", "grin") : "smile", wave: t > W.jura - 0.2 ? q(0.75 + 0.2 * Math.sin(t * 8), 20) : 0.4 });
      padre(P.padre17, { expr: t > W.jura ? "grin" : "smile_closed", tilt: t > W.jura ? 5 : 0 });
      bento([1.36, fy(1), -3.6], { expr: t > W.padre2 - 0.3 ? "dazed" : "stern" });
      break;
    }
  }
  void shakeAt; void DX; void PIPE_R2; void ramp;
  return out;
};
export { MARTA, PADRE, BENTO };
