// Cast helpers shared by the shorts: a person card at the right texture size for its distance, blinking, the
// contact + cast shadow blobs, talking mouths, impact bursts, and a few generic effect drawings.
import * as THREE from "three";
import { Pen, bodyFront, fxBurst, fxShadow, fxContact, Outfit, Expr, FrontOpts } from "../bridge/toon";
import { Place } from "../bridge/cast";
import { FPS, V3, clamp01, hh } from "./engine";
import { Stage, CamInfo } from "./world";

export const tmp = new THREE.Vector3();
export const q = (v: number, n = 120) => Math.round(v * n) / n;
const tier = (d: number): [number, number, number] =>
  d < 3.2 ? [1800, 3000, 3.0] : d < 6.5 ? [1080, 1800, 1.8] : d < 16 ? [480, 800, 0.8] : [240, 400, 0.4];
let SUN = new THREE.Vector3(0.5, 0.75, -0.4).normalize();
let LNAME: "day" | "golden" = "day";
export const setLight = (cam: CamInfo) => { LNAME = cam.light; SUN = cam.sun.clone().normalize(); };
const light2D = (cam: CamInfo) => {
  const sx = SUN.dot(cam.right), sy = -SUN.y;
  return Math.round(Math.atan2(sy, sx) / (Math.PI / 4)) * (Math.PI / 4);
};
const LID = [0.5, 1, 1, 0.5];
export const lidAt = (t: number, i: number) => {
  const f = Math.round(t * FPS);
  let s = Math.round(-60 * hh(i, 9));
  for (let n = 0; s <= f && n < 400; n++) {
    const k = f - s;
    if (k >= 0 && k < 4) return LID[k];
    s += Math.round(15 + 54 * hh(i * 31 + n, 13));
  }
  return 0;
};
const fkey = (o: object) => JSON.stringify(o, (_k, v) => (typeof v === "number" ? q(v, 40) : v));
export type Who = { i: number; o: Outfit };
/** modo 3D: os bonecos viram Char3D (char3d.ts) no lugar dos cartões; o cartão continua calculado (chave, tamanho) */
export const USE3D = true;
export type Place3 = Place & { c3?: { o: Outfit; fo: FrontOpts; i: number } };
export const person = (cam: CamInfo, who: Who, x: number, y: number, z: number, fo: FrontOpts, scale = 1): Place => {
  const d = cam.pos.distanceTo(tmp.set(x, y + 1.2 * scale, z)) / scale;
  const [w, h, k] = tier(d);
  const f2: FrontOpts = { ...fo, light: light2D(cam), seed: (who.i % 7) + 1 };
  const pl: Place3 = { key: `F|${fkey(who.o)}|${fkey(f2)}`, x, y, z, scale, draw: (p) => bodyFront(p, who.o, f2), size: [w, h, k] };
  if (USE3D) pl.c3 = { o: who.o, fo: f2, i: who.i };
  return pl;
};
const CONTACT: Record<"day" | "golden", [number, number, number]> = { day: [0.2, 0.21, 0.33], golden: [0.24, 0.2, 0.33] };
const toSrgb = (v: number) => { const c = clamp01(v); return c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055; };
const hexOf = (c: [number, number, number], k: number) => "#" + c.map((v) => Math.round(255 * toSrgb(1 - (1 - v) * k)).toString(16).padStart(2, "0")).join("");
export const blob = (out: Stage, x: number, y: number, z: number, sc = 1) => {
  const hl = Math.hypot(SUN.x, SUN.z) || 1, ox = -SUN.x / hl, oz = -SUN.z / hl, rot = Math.atan2(-ox, -oz);
  const el = Math.asin(Math.min(0.99, Math.max(0.1, SUN.y)));
  const len = Math.min(2.4, Math.max(0.5, 1.6 / Math.tan(el))) * sc, h = len + 0.55 * sc, c = 0.3 * h, tc = hexOf([0.42, 0.44, 0.62], 1);
  out.fx.push({ key: `blob|shadow|${tc}`, cw: 128, ch: 256, draw: (p) => fxShadow(p, tc), x: x + ox * c, y: y + 0.018, z: z + oz * c, w: 0.72 * sc, h, flat: true, rot });
  const cc = hexOf(CONTACT[LNAME], 1);
  out.fx.push({ key: `blob|contact|${cc}`, cw: 128, ch: 128, draw: (p) => fxContact(p, cc), x, y: y + 0.03, z, w: 0.52 * sc, h: 0.4 * sc, flat: true, rot });
};
/** só a sombra de contato (o boneco 3D já projeta a sombra de verdade) */
export const contact = (out: Stage, x: number, y: number, z: number, sc = 1) => {
  const cc = hexOf(CONTACT[LNAME], 1);
  out.fx.push({ key: `blob|contact|${cc}`, cw: 128, ch: 128, draw: (p) => fxContact(p, cc), x, y: y + 0.03, z, w: 0.46 * sc, h: 0.36 * sc, flat: true, rot: 0 });
};
export const talk = (t: number, a: number, b: number, open: Expr, shut: Expr) => (t > a && t < b && Math.floor(t * 8) % 2 ? open : shut);

/** a director for one stage() call */
export const director = (t: number, cam: CamInfo) => {
  setLight(cam);
  const out: Stage = { places: [], fx: [] };
  const put = (who: Who, at: V3, fo: FrontOpts, scale = 1, sh = true) => {
    out.places.push(person(cam, who, at[0], at[1], at[2], { mode: "stand", blink: lidAt(t, who.i), ...fo }, scale));
    if (sh && !USE3D) blob(out, at[0], at[1], at[2], scale);
  };
  const fx = (key: string, draw: (p: Pen) => void, at: V3, w: number, h: number, extra: { cw?: number; ch?: number; rot?: number; soft?: boolean; flat?: boolean } = {}) =>
    out.fx.push({ key, cw: extra.cw ?? 200, ch: extra.ch ?? 200, draw, x: at[0], y: at[1], z: at[2], w, h, rot: extra.rot, soft: extra.soft, flat: extra.flat });
  const burst = (t0: number, at: V3, size: number, col = "#fff3b0") => {
    if (t >= t0 && t < t0 + 6 / FPS) {
      const u = q((t - t0) / (6 / FPS), 30);
      fx(`burst${col}${u}`, (p) => fxBurst(p, u, col), at, size, size, { cw: 500, ch: 500 });
    }
  };
  return { out, put, fx, burst };
};

// ---------------- generic effect drawings (canvas 200 x 200 unless noted) ----------------
export const bubbleD = (p: Pen) => {
  const g = p.g; g.save(); g.globalAlpha = 0.25; p.ell(100, 100, 80, 80, "#e8f6ff", 0); g.restore();
  p.ell(100, 100, 80, 80, null, 10);
  p.arc(100, 100, 60, 60, 200, 270, 10, "#ffffff");
};
export const dropD = (col = "#7cc4ff") => (p: Pen) => {
  p.poly([[100, 14], [150, 110], [150, 130], [130, 170], [100, 182], [70, 170], [50, 130], [50, 110]], col, 9);
  p.ell(82, 125, 12, 20, "#ffffff", 0);
};
export const steamD = (k: number) => (p: Pen) => {
  const g = p.g; g.save(); g.globalAlpha = 0.85;
  p.ell(100, 110, 70 + 6 * (k % 3), 58, "#ffffff", 0); p.ell(70, 80, 40, 36, "#ffffff", 0); p.ell(132, 84, 36, 32, "#f4f8ff", 0);
  g.restore();
};
export const sparkD = (col = "#fff3b0") => (p: Pen) => {
  p.poly([[100, 10], [120, 80], [190, 100], [120, 120], [100, 190], [80, 120], [10, 100], [80, 80]], col, 8);
};
export const crackD = (p: Pen) => {
  p.stroke([[100, 0], [90, 50], [115, 90], [95, 140], [110, 200]], 16, "#1a1420");
  p.stroke([[90, 50], [50, 70]], 10, "#1a1420"); p.stroke([[95, 140], [150, 160]], 10, "#1a1420");
};
export const zzzD = (p: Pen) => {
  const g = p.g; g.fillStyle = "#ffffff"; g.strokeStyle = "#241726"; g.lineWidth = 10; g.font = "900 110px 'DejaVu Sans', sans-serif";
  g.textAlign = "center"; g.textBaseline = "middle"; g.strokeText("Z", 100, 100); g.fillText("Z", 100, 100);
};
export const tearD = (p: Pen) => { p.poly([[50, 10], [78, 60], [78, 75], [50, 95], [22, 75], [22, 60]], "#8fd4ff", 7); p.ell(42, 62, 6, 10, "#ffffff", 0); };
