// The cast of "O prefeito que tapou as frestas" as lit flat cards (same drawing kit as the bridge short):
// prefeito (top hat, sash, moustache), engenheiro (white cap, khaki), operários with sledgehammers, governador,
// townsfolk, the bronze statue. stage(id, t, cam) lists every card and effect for shot `id` at time t.
import * as THREE from "three";
import { Pen, bodyFront, bodySide, townsfolk, fxBurst, fxStars, fxCreak, fxShadow, fxContact, fxPuff, Outfit, Expr, FrontOpts, SideOpts, INK, SKINS } from "../bridge/toon";
import { FPS, BALLAST, RAIL_TOP, SHOTS, P, W, HAMMER1, HAMMER6, HAMMER18, V3, smooth, clamp01, trainZ, DX2, diagBuckle } from "./story";
import { FxPlace, Place } from "../bridge/cast";

export type Stage = { places: Place[]; fx: FxPlace[] };
export type CamInfo = { pos: THREE.Vector3; right: THREE.Vector3; sun: THREE.Vector3; light: "day" | "golden" };

// ---------------- outfits ----------------
const PREF: Outfit = { jacket: "#2d2b3d", pants: "#2d2b3d", boots: INK, hat: "tophat", moustache: "#3a2a1e", sash: "#2f9a4f", buttons: "#e8c45a", build: "stout", skin: "#f7d2b0" };
const PREF_RED: Outfit = { ...PREF, skin: "#f08a6c" };
const GOV: Outfit = { jacket: "#ece6d6", pants: "#ece6d6", boots: "#5a3b2a", hat: "tophat", moustache: "#e8e4dc", sash: "#d8b23a", buttons: "#c9a43a", build: "stout", skin: SKINS[1] };
const ENG: Outfit = { jacket: "#c9a86a", pants: "#5a4636", boots: "#4a3426", hat: "cap", cap: "#f1eee4", skin: SKINS[3] };
const STATUE: Outfit = { jacket: "#7d8f6c", pants: "#7d8f6c", boots: "#5f7052", hat: "tophat", moustache: "#5f7052", sash: "#6d7f5c", buttons: "#9fb08a", build: "stout", skin: "#94a580" };
const WORKER = (v: number): Outfit => ({ jacket: ["#3f6fb5", "#b5653f", "#5d7a3a", "#8c3b4a"][v % 4], pants: "#3b3f52", boots: "#4a3426", hat: "cap",
  cap: ["#e2453c", "#e8c45a", "#f1eee4", "#3f6fb5"][v % 4], skin: SKINS[(v + 1) % 4] });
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
/** 0 = hammer up, 1 = struck: 4 f wind-up, held up ~7 f, 1-frame strike on the beat */
const hammerK = (t: number, hits: number[]) => {
  let k = 1;
  for (const th of hits) {
    const n = (t - th) * FPS;
    if (n >= -11 && n < -7) k = Math.min(k, 1 - smooth((n + 11) / 4));
    else if (n >= -7 && n < 0) k = 0;
  }
  return k;
};
const bursts = (out: Stage, t: number, hits: number[], at: V3, size = 0.7, col = "#fff3b0") => {
  for (const th of hits) if (t >= th && t < th + 6 / FPS) {
    const u = q((t - th) / (6 / FPS), 30);
    out.fx.push({ key: `burst${u}${col}`, cw: 500, ch: 500, draw: (p) => fxBurst(p, u, col), x: at[0], y: at[1], z: at[2], w: size, h: size });
  }
};
const stand = (out: Stage, cam: CamInfo, who: Who, at: V3, fo: FrontOpts, scale = 1, sx = 1) => {
  const { phase, ...rest } = fo;
  out.places.push(person(cam, who, at[0], at[1], at[2], FRONT, { mode: "stand", blink: lidAt(phase ?? 0, who.i), ...rest }, {}, scale, sx));
  blob(out, at[0], at[1], at[2], scale);
};

// ---------------- money bag, arrows, steam, sparks ----------------
const moneyBag = (p: Pen) => {
  p.ell(150, 190, 95, 85, "#c9a35a", 8);
  p.poly([[110, 110], [190, 110], [205, 80], [95, 80]], "#b88f48", 7);
  p.stroke([[100, 112], [200, 112]], 9, "#7a5a2a");
  p.g.fillStyle = "#5a3e1a"; p.g.font = "bold 110px sans-serif"; p.g.textAlign = "center"; p.g.fillText("$", 150, 232);
};
const arrow = (col: string) => (p: Pen) => p.poly([[20, 70], [180, 70], [180, 30], [280, 100], [180, 170], [180, 130], [20, 130]], col, 9);
const spark = (u: number) => (p: Pen) => {
  for (let i = 0; i < 9; i++) {
    const a = -Math.PI * (0.15 + 0.7 * hh(i, 3)), r0 = 20 + 140 * u, r1 = r0 + 60;
    p.stroke([[150 + r0 * Math.cos(a), 280 + r0 * Math.sin(a)], [150 + r1 * Math.cos(a), 280 + r1 * Math.sin(a)]], 9, i % 2 ? "#ffd84a" : "#fff3b0");
  }
};
const heatWave = (u: number) => (p: Pen) => {
  for (let k = 0; k < 3; k++) {
    const pts: [number, number][] = [];
    for (let i = 0; i <= 20; i++) pts.push([60 + k * 90 + 16 * Math.sin(i * 0.8 + u * 6.28 + k), 280 - i * 12]);
    p.line(pts, "rgba(255,240,220,0.55)", 8, false);
  }
};

// ---------------- shots ----------------
const workersAt = (out: Stage, cam: CamInfo, t: number, hits: (i: number) => number[], n = 4) => {
  P.workers.slice(0, n).forEach(([x, z], i) => {
    const hs = hits(i), k = hammerK(t, hs);
    stand(out, cam, { i: 10 + i, o: WORKER(i), okey: `w${i}` }, [x, BALLAST, z],
      { expr: k < 0.5 ? "stern" : "pained", prop: ["hammer", q(k, 30)], facing: x > 0 ? -1 : 1, phase: t });
    bursts(out, t, hs, [x * 0.45, RAIL_TOP + 0.1, z - 0.35], 0.55);
  });
};

const queue = (out: Stage, cam: CamInfo, t: number) => {
  const fat = smooth((t - W.engordar + LEAD) / 1.0), pop = smooth((t - W.empurrado + LEAD) / 0.25);
  for (let i = 0; i < 7; i++) {
    const z = -2.4 + i * 0.8 * (1 + 0.28 * fat), mid = i === 3;
    const x = P.queueX - (mid ? 1.15 * pop : 0), y = 0.9 + (mid ? 0.35 * Math.sin(Math.PI * clamp01((t - W.empurrado) / 0.35)) : 0);
    const expr: Expr = mid && pop > 0.3 ? "shock" : fat > 0.5 ? "nervous" : (["neutral", "smile", "neutral", "smile_closed"] as Expr[])[i % 4];
    out.places.push(person(cam, { i: 30 + i, o: FOLK[i % 6], okey: `f${i % 6}` }, x, y, z, FRONT, { mode: "stand", expr, blink: lidAt(t, 30 + i) }, {}, 1, 1 + 0.38 * fat));
    blob(out, x, 0.9, z);
  }
};

const crowdPlatform = (out: Stage, cam: CamInfo, t: number, cheer: boolean, n = 9, z0 = -12) => {
  for (let i = 0; i < n; i++) {
    const x = 3.2 + hh(i, 4) * 1.6, z = z0 + i * 2.1 + hh(i, 5) * 0.6;
    const wave = cheer && i % 3 !== 1 ? q(Math.sin(t * 9 + i * 1.3), 30) : undefined;
    out.places.push(person(cam, { i: 50 + i, o: FOLK[i % 6], okey: `f${i % 6}` }, x, 0.9, z, FRONT,
      { mode: "stand", expr: (["grin", "laugh", "smile", "smile_closed"] as Expr[])[i % 4], wave, blink: lidAt(t, 50 + i) }));
    blob(out, x, 0.9, z);
  }
};

/** everything with a face (and the 2D effects) in shot `id` at time t */
export const stage = (id: number, t: number, cam: CamInfo): Stage => {
  const out: Stage = { places: [], fx: [] };
  LNAME = cam.light; SUN = cam.sun.clone().normalize();
  switch (id) {
    case 1: {
      workersAt(out, cam, t, (i) => HAMMER1.map((h) => h + i * 0.22), 4);
      stand(out, cam, { i: 1, o: PREF, okey: "pref" }, P.prefHook, { expr: "stern", wave: 0.6, facing: -1, phase: t });
      break;
    }
    case 2:
      stand(out, cam, { i: 1, o: PREF, okey: "pref" }, P.prefHook, { expr: t < W.erro + 0.4 ? "smile" : "grin", facing: -1, phase: t });
      workersAt(out, cam, t, (i) => [2.95, 3.6, 4.25].map((h) => h + i * 0.2), 2);
      break;
    case 3: crowdPlatform(out, cam, t, false, 8, -10); break;
    case 4: {
      const lookDown = t < W.doze;
      out.places.push(person(cam, { i: 2, o: ENG, okey: "eng" }, ...P.engGap, FRONT, { mode: "sit", expr: lookDown ? "neutral" : "smile", look: lookDown ? -1 : 0, blink: lidAt(t, 2) }));
      blob(out, ...P.engGap);
      break;
    }
    case 5: {
      const red = t > W.prefeito + 0.25;
      const ex: Expr = t < W.que - LEAD ? (red ? "angry" : "stern") : Math.floor(t * 7) % 2 ? "angry_talk" : "angry";
      stand(out, cam, { i: 1, o: red ? PREF_RED : PREF, okey: red ? "prefR" : "pref" }, P.pref5, { expr: ex, wave: t > W.que ? q(0.5 + 0.5 * Math.sin(t * 8), 20) : undefined, facing: 1, phase: t });
      stand(out, cam, { i: 2, o: ENG, okey: "eng" }, P.eng5, { expr: t < W.que - LEAD ? "smile" : "nervous", facing: -1, phase: t + 3 });
      break;
    }
    case 6: workersAt(out, cam, t, (i) => HAMMER6.map((h) => h + (i ? i * 0.17 - 0.08 : 0)), 4); break;
    case 7: {
      stand(out, cam, { i: 1, o: PREF_RED, okey: "prefR" }, P.pref5, { expr: t > W.demitido - LEAD ? "angry_talk" : "angry", wave: t > W.demitido - LEAD ? 0.9 : undefined, facing: 1, phase: t });
      if (t < W.demitido + 0.2) {
        stand(out, cam, { i: 2, o: ENG, okey: "eng" }, P.eng5, { expr: "nervous", wave: t > W.avisa - LEAD ? q(Math.sin(t * 10), 20) : undefined, facing: -1, phase: t + 3 });
      } else {
        const u = t - (W.demitido + 0.2), z = P.eng5[2] + 0.2 + u * 1.3;
        const so: SideOpts = { mode: "march", phase: q((u * 1.6) % 1), expr: "nervous", stomp: 0.4, stride: 1, blink: lidAt(t, 2) };
        out.places.push(person(cam, { i: 2, o: ENG, okey: "eng" }, P.eng5[0] + 0.3, BALLAST, z, { side: true, mirror: false }, {}, so));
        blob(out, P.eng5[0] + 0.3, BALLAST, z);
      }
      break;
    }
    case 8: crowdPlatform(out, cam, t, true, 10, -16); break;
    case 9: {
      if (t < 30.6) {
        stand(out, cam, { i: 3, o: GOV, okey: "gov" }, P.gov, { expr: "grin", wave: q(Math.sin(t * 12), 20), phase: t });
        stand(out, cam, { i: 1, o: PREF, okey: "pref" }, [P.gov[0] + 0.4, 0.9, P.gov[2] + 1.5], { expr: "laugh", phase: t });
      } else {
        out.places.push(person(cam, { i: 1, o: STATUE, okey: "statue" }, P.statue[0], 1.7, P.statue[2], FRONT, { mode: "stand", expr: "smile_closed", wave: 0.8, blink: 0 }, {}, 1.25));
        stand(out, cam, { i: 1, o: PREF, okey: "pref" }, P.prefStatue, { expr: "grin", phase: t });
      }
      break;
    }
    case 10: {
      if (t > W.sol - 0.05) {
        const u = q((t * 0.8) % 1, 20);
        out.fx.push({ key: `heat${u}`, cw: 300, ch: 300, draw: heatWave(u), x: -0.5, y: 0.85, z: 36.15, w: 0.5, h: 0.5, soft: true });
      }
      break;
    }
    case 12: {
      const u1 = q((t * 1.3) % 1, 30), u2 = q((t * 1.3 + 0.5) % 1, 30);
      out.fx.push({ key: `creak${u1}`, cw: 300, ch: 300, draw: (p) => fxCreak(p, u1), x: -0.5, y: 0.72, z: -144, w: 0.32, h: 0.32 });
      out.fx.push({ key: `creak${u2}`, cw: 300, ch: 300, draw: (p) => fxCreak(p, u2), x: -0.5, y: 0.66, z: -143.7, w: 0.22, h: 0.22, rot: 0.6 });
      break;
    }
    case 13: queue(out, cam, t); break;
    case 15: {
      const pulse = 0.85 + 0.15 * Math.sin(t * 14), bk = diagBuckle(t);
      if (t > W.sem && bk < 0.6) for (const [z, dir] of [[-1.6, 1], [1.6, -1]] as const) for (const x of [-0.5, 0.5]) {
        out.fx.push({ key: "arrowO", cw: 300, ch: 200, draw: arrow("#ff8a2a"), x: DX2 + x + 0.25, y: 0.62, z, w: 0.6 * pulse, h: 0.4 * pulse, flat: true, rot: dir > 0 ? Math.PI / 2 : -Math.PI / 2 });
      }
      break;
    }
    case 16: {
      const z = trainZ(16, t)!;
      if (t < 53.95) for (const x of [-0.5, 0.5]) {
        const u = q((t * 4) % 1, 20);
        out.fx.push({ key: `spark${u}`, cw: 300, ch: 300, draw: spark(u), x, y: RAIL_TOP + 0.25, z: z + 1.0, w: 0.8, h: 0.8 });
      }
      break;
    }
    case 17: {
      out.places.push(person(cam, { i: 1, o: PREF, okey: "pref" }, -1.12, 0.82, -126.45, FRONT, { mode: "stand", expr: "dazed", tilt: 6, blink: 0 }));
      const u = q((t * 0.9) % 1, 30);
      out.fx.push({ key: `stars${u}`, cw: 420, ch: 210, draw: (p) => fxStars(p, u), x: -1.3, y: 2.95, z: -126.45, w: 0.75, h: 0.37 });
      break;
    }
    case 18: {
      const k = hammerK(t, HAMMER18);
      stand(out, cam, { i: 2, o: ENG, okey: "eng" }, P.eng18, { expr: t > W.dobro - LEAD ? "grin" : k < 0.5 ? "smile" : "smile_closed", prop: ["hammer", q(k, 30)], facing: -1, phase: t });
      bursts(out, t, HAMMER18, [P.eng18[0] * 0.4, RAIL_TOP + 0.12, P.eng18[2] - 0.35], 0.5);
      stand(out, cam, { i: 1, o: PREF, okey: "pref" }, P.pref18, { expr: t > W.dobro - LEAD ? "shock" : "nervous", wave: 0.15, facing: 1, phase: t });
      out.fx.push({ key: "bag", cw: 300, ch: 300, draw: moneyBag, x: P.pref18[0] - 0.05, y: 1.35 + 0.02 * Math.sin(t * 3), z: P.pref18[2] + 0.62, w: 0.42 * (t > W.dobro ? 1.5 : 1), h: 0.42 * (t > W.dobro ? 1.5 : 1) });
      break;
    }
  }
  // locomotive smoke
  const tz = trainZ(id, t);
  if (tz !== null) for (let n = 0; n < 7; n++) {
    const age = ((t * 1.1 + n / 7) % 1), u = q(age, 30);
    out.fx.push({ key: `puff${u}`, cw: 300, ch: 300, draw: (p) => fxPuff(p, u), x: 0.2 * hh(n), y: 4.2 + age * 2.2, z: tz + 1.6 + age * (id === 8 ? 7 : 2), w: 2.2 + age * 2.5, h: 2.2 + age * 2.5, soft: true });
  }
  return out;
};
export { PREF, ENG };
