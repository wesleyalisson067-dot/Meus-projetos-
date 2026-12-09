// The cast of "O copo mais grosso da cidade" as lit flat cards (same drawing kit as the bridge short):
// dona Cida (dress, apron colours), seu Tonico (cap, moustache), townsfolk, the man with the tight trousers,
// plus the 2D effects (steam, chocolate puddles, CREC bursts, arrows and labels of the cut-away, money bag).
// stage(id, t, cam) lists every card and effect for shot `id` at time t.
import * as THREE from "three";
import { Pen, bodyFront, bodySide, townsfolk, fxBurst, fxShadow, fxContact, fxPuff, Outfit, Expr, FrontOpts, SideOpts, INK, SKINS } from "../bridge/toon";
import { FPS, SHOTS, P, W, V3, smooth, clamp01, CRECS, GLASS3, COUNTER_Y, COUNTER_Z, STALL_Y, STALL_Z, HOOK_X, glassesAt, leakAt, wallsAt, DX, THICK_T, THIN_T, THIN_X0, THICK_X0 } from "./story";
import { FxPlace, Place } from "../bridge/cast";

export type Stage = { places: Place[]; fx: FxPlace[] };
export type CamInfo = { pos: THREE.Vector3; right: THREE.Vector3; sun: THREE.Vector3; light: "day" | "golden" };
void SHOTS;

// ---------------- outfits ----------------
const CIDA: Outfit = { jacket: "#c25a7a", pants: "#3b3f52", boots: "#5a3b2a", hat: "hair", hair: "#5a3424", dress: "#e07a9a", build: "stout", skin: SKINS[1], buttons: "#f4efe6" };
const TONICO: Outfit = { jacket: "#f1eee4", pants: "#4a5a6a", boots: "#4a3426", hat: "cap", cap: "#2f5f6a", moustache: "#3a2a1e", skin: SKINS[3], buttons: "#2f5f6a" };
const GUY: Outfit = { jacket: "#5d7a3a", pants: "#7a4a2a", boots: "#4a3426", hat: "cap", cap: "#e8c45a", skin: SKINS[2], build: "stout" };
const FOLK = [0, 1, 2, 3, 4, 5].map((v) => townsfolk(v));

// ---------------- helpers (as in the bridge cast) ----------------
const tmp = new THREE.Vector3();
const hh = (i: number, s = 0) => { const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); };
const q = (v: number, n = 120) => Math.round(v * n) / n;
const tier = (d: number): [number, number, number] =>
  d < 3.2 ? [1800, 3000, 3.0] : d < 6.5 ? [1080, 1800, 1.8] : d < 16 ? [480, 800, 0.8] : [240, 400, 0.4];
let SUN = new THREE.Vector3(0.5, 0.75, -0.4).normalize();
let LNAME: "day" | "golden" = "day";
const light2D = (cam: CamInfo, mirror: boolean) => {
  const sx = SUN.dot(cam.right) * (mirror ? -1 : 1), sy = -SUN.y;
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
type View = { side: boolean; mirror: boolean };
const FRONT: View = { side: false, mirror: false };
const person = (cam: CamInfo, who: Who, x: number, y: number, z: number, view: View, fo: FrontOpts, so: SideOpts = {}, scale = 1, sx = 1): Place => {
  const d = cam.pos.distanceTo(tmp.set(x, y + 1.2, z)) / scale;
  const [w, h, k] = tier(d);
  const mirror = view.side && view.mirror, light = light2D(cam, mirror), seed = (who.i % 7) + 1;
  const f2: FrontOpts = { ...fo, light, seed }, s2: SideOpts = { ...so, light, seed };
  const key = view.side ? `S|${who.okey}|${fkey(s2)}` : `F|${who.okey}|${fkey(f2)}`;
  return { key, x, y, z, scale, mirror, draw: (p) => (view.side ? bodySide(p, who.o, s2) : bodyFront(p, who.o, f2)), size: [w, h, k], ...(sx !== 1 ? { sx } : {}) } as Place;
};
const CONTACT: Record<"day" | "golden", [number, number, number]> = { day: [0.2, 0.21, 0.33], golden: [0.24, 0.2, 0.33] };
const TAIL: [number, number, number] = [0.42, 0.44, 0.62];
const toSrgb = (v: number) => { const c = clamp01(v); return c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055; };
const hexOf = (c: [number, number, number], k: number) => "#" + c.map((v) => Math.round(255 * toSrgb(1 - (1 - v) * k)).toString(16).padStart(2, "0")).join("");
const blob = (out: Stage, x: number, y: number, z: number, sc = 1, k = 1, tail = true) => {
  const hl = Math.hypot(SUN.x, SUN.z) || 1, ox = -SUN.x / hl, oz = -SUN.z / hl, rot = Math.atan2(-ox, -oz);
  if (LNAME === "day" && tail) {
    const el = Math.asin(Math.min(0.99, Math.max(0.1, SUN.y)));
    const len = Math.min(2.4, Math.max(0.5, 1.6 / Math.tan(el))) * sc, h = len + 0.55 * sc, c = 0.3 * h;
    const tc = hexOf(TAIL, k);
    out.fx.push({ key: `blob|shadow|${tc}`, cw: 128, ch: 256, draw: (p) => fxShadow(p, tc), x: x + ox * c, y: y + 0.018, z: z + oz * c, w: 0.72 * sc, h, flat: true, rot });
  }
  const cc = hexOf(CONTACT[LNAME], k);
  out.fx.push({ key: `blob|contact|${cc}`, cw: 128, ch: 128, draw: (p) => fxContact(p, cc), x: x + ox * 0.03 * sc, y: y + 0.022, z: z + oz * 0.03 * sc, w: 0.52 * sc, h: 0.4 * sc, flat: true, rot });
};
const stand = (out: Stage, cam: CamInfo, who: Who, at: V3, fo: FrontOpts, scale = 1, sx = 1, shadow = true) => {
  const { phase, ...rest } = fo;
  out.places.push(person(cam, who, at[0], at[1], at[2], FRONT, { mode: "stand", blink: lidAt(phase ?? 0, who.i), ...rest }, {}, scale, sx));
  if (shadow) blob(out, at[0], at[1], at[2], scale);
};
const talk = (t: number, a: number, b: number, open: Expr, shut: Expr) => (t > a && t < b && Math.floor(t * 8) % 2 ? open : shut);

// ---------------- effect drawings ----------------
const puddle = (p: Pen) => {
  p.ell(150, 150, 130, 100, "#6a3420", 8);
  p.ell(115, 125, 40, 22, "#8a4c2e", 0);
};
const moneyBag = (p: Pen) => {
  p.ell(150, 190, 95, 85, "#c9a35a", 8);
  p.poly([[110, 110], [190, 110], [205, 80], [95, 80]], "#b88f48", 7);
  p.stroke([[100, 112], [200, 112]], 9, "#7a5a2a");
  p.g.fillStyle = "#5a3e1a"; p.g.font = "bold 110px sans-serif"; p.g.textAlign = "center"; p.g.fillText("$", 150, 232);
};
const box = (p: Pen) => {
  p.poly([[20, 90], [280, 90], [280, 280], [20, 280]], "#c9a06a", 8);
  p.poly([[20, 90], [80, 30], [220, 30], [280, 90]], "#ddb882", 8);
  p.g.fillStyle = "#5a3e1a"; p.g.font = "bold 46px sans-serif"; p.g.textAlign = "center"; p.g.fillText("COPOS", 150, 200);
};
const arrow = (col: string) => (p: Pen) => p.poly([[20, 70], [180, 70], [180, 30], [280, 100], [180, 170], [180, 130], [20, 130]], col, 9);
const steamFx = (u: number) => (p: Pen) => {
  for (let k = 0; k < 2; k++) {
    const pts: [number, number][] = [];
    for (let i = 0; i <= 18; i++) pts.push([110 + k * 80 + 18 * Math.sin(i * 0.7 + u * 6.28 + k * 2), 290 - i * 14]);
    p.line(pts, `rgba(255,255,255,${(0.75 * (1 - Math.abs(u - 0.5) * 1.2)).toFixed(3)})`, 14, false);
  }
};
const rip = (u: number) => (p: Pen) => {
  fxBurst(p, u, "#fff3b0", 12, 30, 200);
  if (u > 0.2) { p.poly([[200, 230], [300, 210], [290, 290], [210, 300]], "#f4efe6", 7); for (const [x, y] of [[230, 240], [270, 265], [240, 280]]) p.ell(x, y, 9, 9, "#e2453c", 0); }
};
const text = (s: string, col: string, size = 150) => (p: Pen) => {
  const g = p.g; g.font = `900 ${size}px Inter, 'DejaVu Sans', sans-serif`;
  const fit = Math.min(size, (size * 540) / Math.max(1, g.measureText(s).width)); size = fit;
  g.font = `900 ${size}px Inter, 'DejaVu Sans', sans-serif`; g.textAlign = "center"; g.textBaseline = "middle";
  g.lineJoin = "round"; g.lineWidth = size * 0.16; g.strokeStyle = "#000"; g.strokeText(s, 300, 150); g.fillStyle = col; g.fillText(s, 300, 150);
};
const crackFx = (u: number) => (p: Pen) => { // zigzag from the right edge (outer face) inward, 600 x 600
  const pts: [number, number][] = [[600, 300]];
  const n = 9;
  for (let i = 1; i <= n; i++) pts.push([600 - (560 * i) / n, 300 + (i % 2 ? -1 : 1) * (40 + 30 * Math.sin(i * 1.7))]);
  const L = Math.max(2, Math.ceil((n + 1) * u));
  const cut = pts.slice(0, L);
  p.line(cut, "#101820", 22, false);
  p.line(cut, "#f4fbff", 7, false);
  if (u > 0.5) p.line([[430, 290], [380, 200], [330, 170]], "#101820", 12, false);
};

// ---------------- groups ----------------
const steamOver = (out: Stage, x: number, y: number, z: number, t: number, sc = 1) => {
  for (let k = 0; k < 2; k++) {
    const u = q((t * 0.7 + k * 0.5 + hh(x * 10) * 0.3) % 1, 24);
    out.fx.push({ key: `steam${u}`, cw: 300, ch: 300, draw: steamFx(u), x, y: y + (0.12 + 0.12 * u) * sc, z, w: 0.22 * sc, h: 0.22 * sc, soft: true });
  }
};
const crecBurst = (out: Stage, t: number, t0: number, at: V3, size = 0.42) => {
  if (t >= t0 && t < t0 + 6 / FPS) {
    const u = q((t - t0) / (6 / FPS), 30);
    out.fx.push({ key: `burst${u}`, cw: 500, ch: 500, draw: (p) => fxBurst(p, u, "#fff3b0"), x: at[0], y: at[1], z: at[2] + 0.06, w: size, h: size });
  }
};
const glassFx = (out: Stage, id: number, t: number) => {
  for (const g of glassesAt(id, t)) {
    const h = g.kind === "thick" ? 0.17 : 0.14;
    if (g.hot && g.level > 0.3 && g.crack < 0.5) steamOver(out, g.x, g.y + h, g.z, t, g.kind === "thick" ? 1 : 0.85);
    if (g.crack > 0) {
      const t0 = id === 1 ? 2.42 : CRECS[GLASS3.indexOf(g.x)] ?? 0;
      crecBurst(out, t, t0, [g.x, g.y + 0.1, g.z], id === 1 ? 0.3 : 0.4);
      const k = leakAt(g.crack, t, t0);
      if (k > 0) out.fx.push({ key: "puddle", cw: 300, ch: 300, draw: puddle, x: g.x + 0.03, y: g.y + 0.003, z: g.z + 0.09, w: 0.32 * k, h: 0.22 * k, flat: true });
    }
  }
};
const crowd = (out: Stage, cam: CamInfo, t: number, n: number, x0: number, z0: number, laugh: boolean, dx = 0.62, dz = 0.35) => {
  for (let i = 0; i < n; i++) {
    const x = x0 + i * dx + (hh(i, 3) - 0.5) * 0.2, z = z0 + (i % 2) * dz + (hh(i, 4) - 0.5) * 0.25;
    const expr: Expr = laugh ? (Math.floor(t * 6 + i) % 2 ? "laugh" : "grin") : (["smile", "neutral", "smile_closed", "grin"] as Expr[])[i % 4];
    const wave = laugh && i % 2 === 0 ? q(0.55 + 0.25 * Math.sin(t * 10 + i), 20) : undefined;
    out.places.push(person(cam, { i: 30 + i, o: FOLK[i % 6], okey: `f${i % 6}` }, x, 0, z, FRONT, { mode: "stand", expr, wave, tilt: laugh ? q(4 * Math.sin(t * 9 + i * 1.3), 4) : 0, blink: lidAt(t, 30 + i) }));
    blob(out, x, 0, z);
  }
};

/** everything with a face (and the 2D effects) in shot `id` at time t */
export const stage = (id: number, t: number, cam: CamInfo): Stage => {
  const out: Stage = { places: [], fx: [] };
  LNAME = cam.light; SUN = cam.sun.clone().normalize();
  const cida = (at: V3, fo: FrontOpts, shadow = true) => stand(out, cam, { i: 1, o: CIDA, okey: "cida" }, at, { phase: t, ...fo }, 1, 1, shadow);
  const tonico = (at: V3, fo: FrontOpts, shadow = true) => stand(out, cam, { i: 2, o: TONICO, okey: "tonico" }, at, { phase: t + 3, ...fo }, 1, 1, shadow);
  switch (id) {
    case 1: cida(P.cida, { expr: t < 2.5 ? "smile" : "shock" }, false); break;
    case 2: cida(P.cida, { expr: "grin", wave: q(0.5 + 0.3 * Math.sin(t * 6), 20) }, false); break;
    case 3: cida(P.cida, { expr: t < W.meio ? talk(t, W.com, W.meio, "laugh", "grin") : "grin", wave: 0.75 }, false); break;
    case 4: {
      const hold = t < 11.15;
      cida(P.cidaOut, { expr: t < W.derrubar ? talk(t, 9.9, 11.0, "laugh", "grin") : t < W.chutar ? "smile" : "laugh", wave: hold ? 0.55 : 0.85 });
      if (t >= 11.5 && t < 11.5 + 6 / FPS) crecBurst(out, t, 11.5, [P.cidaOut[0] + 0.42, 0.08, P.cidaOut[2] + 0.15], 0.35);
      break;
    }
    case 5: {
      tonico(P.tonico, { expr: t > W.copinho - 0.2 ? "whistle" : "smile", wave: 0.35 }, false);
      cida([P.cida[0], 0, P.cida[2]], { expr: "grin" }, false);
      break;
    }
    case 6: crowd(out, cam, t, 6, -1.4, 0.6, true); break;
    case 7: {
      cida(P.cida, { expr: "grin", wave: q(0.6 + 0.3 * Math.sin(t * 7), 20) }, false);
      for (let i = 0; i < 8; i++) {
        const x = -1.2 + i * 0.72, z = P.queueZ + (i % 2) * 0.12;
        out.places.push(person(cam, { i: 40 + i, o: FOLK[i % 6], okey: `f${i % 6}` }, x, 0, z, FRONT, { mode: "stand", expr: (["smile", "grin", "neutral", "smile_closed"] as Expr[])[i % 4], blink: lidAt(t, 40 + i) }));
        blob(out, x, 0, z);
      }
      break;
    }
    case 8: steamOver(out, 0.2, COUNTER_Y + 0.3, COUNTER_Z, t, 2.2); steamOver(out, 0.28, COUNTER_Y + 0.32, COUNTER_Z + 0.05, t + 0.37, 1.8); break;
    case 9: cida(P.cida, { expr: t < W.crec1 ? "smile" : t < W.crec2 ? "shock" : t < W.crec3 ? "nervous" : "pained" }, false); break;
    case 10: {
      tonico(P.tonico, { expr: t < W.nenhum ? "whistle" : "grin", wave: 0.35 }, false);
      break;
    }
    case 11: case 13: {
      for (const w of wallsAt(id, t)) {
        steamOver(out, w.x0 - 0.25, 2.5, 0.0, t, 3.5);
        if (id === 11 && t < W.esquenta) {
          out.fx.push({ key: "tChoc", cw: 600, ch: 300, draw: text("CHOCOLATE", "#ffd9b0", 110), x: w.x0 - 0.15, y: 3.1, z: 0.4, w: 1.1, h: 0.55 });
          out.fx.push({ key: "tVidro", cw: 600, ch: 300, draw: text("VIDRO", "#cdeeff", 130), x: w.x0 + w.T / 2, y: 3.6, z: 0.4, w: 1.3, h: 0.65 });
        }
        if (id === 11 && t > W.fora - LEAD) { // outer face stretched: arrows up and down
          const pulse = 0.9 + 0.1 * Math.sin(t * 14), xo = w.x0 + w.T + 0.32;
          out.fx.push({ key: "arrowB", cw: 300, ch: 200, draw: arrow("#3fa7ff"), x: xo, y: 2.85, z: 0.35, w: 0.55 * pulse, h: 0.37 * pulse, rot: Math.PI / 2 });
          out.fx.push({ key: "arrowB", cw: 300, ch: 200, draw: arrow("#3fa7ff"), x: xo, y: 0.35, z: 0.35, w: 0.55 * pulse, h: 0.37 * pulse, rot: -Math.PI / 2 });
        }
        if (id === 11 && t > W.dentro - LEAD && t < W.fora) {
          const pulse = 0.9 + 0.1 * Math.sin(t * 14), xi = w.x0 + 0.25;
          out.fx.push({ key: "arrowR", cw: 300, ch: 200, draw: arrow("#ff5a3a"), x: xi, y: 3.05, z: 0.35, w: 0.5 * pulse, h: 0.34 * pulse, rot: Math.PI / 2 });
        }
        if (id === 13) {
          out.fx.push({ key: "t90", cw: 600, ch: 300, draw: text("90°", "#ff7a4a"), x: w.x0 + 0.05, y: 3.75, z: 0.4, w: 1.3, h: 0.65 });
          out.fx.push({ key: "t50", cw: 600, ch: 300, draw: text("50°", "#7cc8ff"), x: w.x0 + w.T + 0.1, y: 3.75, z: 0.4, w: 1.3, h: 0.65 });
          if (w.crack > 0) { const u = q(w.crack, 30); out.fx.push({ key: `crack${u}`, cw: 600, ch: 600, draw: crackFx(u), x: w.x0 + w.T - THICK_T * 0.38, y: 1.5, z: 0.32, w: THICK_T * 0.76, h: THICK_T * 0.76 }); }
        }
      }
      void DX;
      break;
    }
    case 12: {
      const k = smooth((t - W.agachar + 0.25) / 0.35), ripped = t > W.rasga - LEAD;
      const so: SideOpts = { mode: "push", pose: q(k, 20), expr: ripped ? "shock" : k > 0.5 ? "pained" : "whistle", blink: lidAt(t, 60) };
      out.places.push(person(cam, { i: 60, o: GUY, okey: "guy" }, P.guy[0], 0, P.guy[2], { side: true, mirror: false }, {}, so));
      blob(out, P.guy[0], 0, P.guy[2]);
      if (ripped) {
        const u = q(Math.min(1, (t - W.rasga + LEAD) / 0.3), 20);
        out.fx.push({ key: `rip${u}`, cw: 500, ch: 500, draw: rip(u), x: P.guy[0] - 0.3, y: 0.85 - 0.12 * k, z: P.guy[2] + 0.1, w: 0.55, h: 0.55 });
      }
      break;
    }
    case 14: {
      for (const [i, w] of wallsAt(id, t).entries()) steamOver(out, w.x0 - 0.25, 2.5, 0.0, t + i * 0.4, 3.0);
      out.fx.push({ key: "tFino", cw: 600, ch: 300, draw: text("FINO", "#fff3d6"), x: THIN_X0, y: 3.35, z: 0.4, w: 1.0, h: 0.5 });
      out.fx.push({ key: "tGrosso", cw: 600, ch: 300, draw: text("GROSSO", "#fff3d6"), x: THICK_X0 + THICK_T / 2, y: 3.55, z: 0.4, w: 1.3, h: 0.65 });
      if (t > W.segundos - 0.1) out.fx.push({ key: "t3s", cw: 600, ch: 300, draw: text("3 s", "#7dff8a", 150), x: THIN_X0, y: 0.35, z: 0.6, w: 1.0, h: 0.5 });
      if (t > W.minuto - 0.1) out.fx.push({ key: "t1m", cw: 600, ch: 300, draw: text("+1 min", "#ff7a4a"), x: THICK_X0 + THICK_T / 2, y: 0.35, z: 0.6, w: 1.4, h: 0.7 });
      break;
    }
    case 15: cida(P.cida, { expr: t < W.com2 ? "smile" : "grin", wave: t > W.com2 ? 0.7 : undefined }, false); break;
    case 16: {
      tonico(P.tonico16, { expr: t > W.tonico3 - LEAD ? "laugh" : "grin", wave: 0.8 });
      cida(P.cida16, { expr: "nervous" });
      out.fx.push({ key: "bag", cw: 300, ch: 300, draw: moneyBag, x: P.tonico16[0] + 0.32, y: 1.35 + 0.03 * Math.sin(t * 5), z: P.tonico16[2] - 0.1, w: 0.42, h: 0.42 });
      out.fx.push({ key: "box", cw: 300, ch: 300, draw: box, x: P.cida16[0] - 0.05, y: 0.95, z: P.cida16[2] - 0.2, w: 0.5, h: 0.5 });
      break;
    }
    case 17: cida(P.cida17, { expr: t > W.viraram ? "grin" : "smile_closed", wave: t > W.peso ? 0.4 : undefined }); break;
  }
  if (id !== 11 && id !== 13 && id !== 14) glassFx(out, id, t);
  void HOOK_X; void STALL_Y; void STALL_Z; void INK;
  return out;
};
export { CIDA, TONICO };
