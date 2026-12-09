// The cast of "O beijo errado" as lit flat cards (same drawing kit as the bridge short): Zé (navy suit, round
// glasses that fog up), the bride (veil), dona Lurdes (the mother-in-law, grey hair, plum dress), the priest, the
// guests; plus the 2D effects (breath puffs, snowflakes, vapour molecules, drops, rays, the eye, the fog on the lens,
// the detergent, the sweating bottle, hearts). stage(id, t, cam) lists every card and effect for shot `id` at time t.
import * as THREE from "three";
import { Pen, bodyFront, fxBurst, fxShadow, fxContact, fxPuff, Outfit, Expr, FrontOpts, SKINS } from "../bridge/toon";
import { FxPlace, Place } from "../bridge/cast";
import { FPS, P, W, V3, clamp01, smooth, ramp, lerp, DX, DX2, DXL, DX3, HEADY, ALTAR_Y, fogAt, aisleZ, runAt, VAP_N, vapourAt,
  filmAt, lensFace, DROPS_F, dropsShown, clearAt, scatterAt, sweatAt, detergentAt, hh } from "./story";

export type Stage = { places: Place[]; fx: FxPlace[] };
export type CamInfo = { pos: THREE.Vector3; right: THREE.Vector3; sun: THREE.Vector3; light: "day" | "golden" };

// ---------------- outfits ----------------
const ZE = (fog: number | undefined): Outfit => ({ jacket: "#2a3350", pants: "#23283a", boots: "#17171c", hat: "hair", hair: "#3a2a1e", skin: SKINS[1], buttons: "#f4efe6", glasses: fog });
const NOIVA: Outfit = { jacket: "#fbf8f2", pants: "#fbf8f2", boots: "#f1ece4", hat: "hair", hair: "#7a4a2a", dress: "#fbf8f2", skin: SKINS[0], veil: true };
const LURDES: Outfit = { jacket: "#8a3a6a", pants: "#3b3f52", boots: "#4a2a3a", hat: "hair", hair: "#cfcac6", dress: "#a8507e", skin: SKINS[2], buttons: "#f4efe6", build: "stout" };
const PADRE: Outfit = { jacket: "#1e1c24", pants: "#1e1c24", boots: "#141218", hat: "hair", hair: "#bdb8b2", dress: "#24222b", skin: SKINS[1], collar: true, build: "stout" };
const GUESTS: Outfit[] = [
  { jacket: "#5a8fc2", pants: "#3b3f52", boots: "#4a3426", hat: "hair", hair: "#2a1e18", skin: SKINS[0] },
  { jacket: "#c25a7a", pants: "#3b3f52", boots: "#4a3426", hat: "bonnet", dress: "#e07a9a", skin: SKINS[2] },
  { jacket: "#3b6a4a", pants: "#2e3340", boots: "#2a2420", hat: "tophat", moustache: "#3a2a1e", skin: SKINS[3], build: "stout" },
  { jacket: "#d9a441", pants: "#3b3f52", boots: "#4a3426", hat: "hair", hair: "#8a5a2a", dress: "#e8b85a", skin: SKINS[1] },
  { jacket: "#7b5ac9", pants: "#2e3340", boots: "#2a2420", hat: "cap", cap: "#3a3d47", skin: SKINS[2] },
  { jacket: "#e2453c", pants: "#3b3f52", boots: "#4a3426", hat: "hair", hair: "#e8c45a", dress: "#f07a6a", skin: SKINS[0] },
  { jacket: "#4a4f60", pants: "#2e3340", boots: "#2a2420", hat: "hair", hair: "#cfcac6", moustache: "#cfcac6", skin: SKINS[1], build: "stout" },
  { jacket: "#2f9a8a", pants: "#3b3f52", boots: "#4a3426", hat: "hair", hair: "#3a2a1e", dress: "#4ab8a8", skin: SKINS[3] },
];

// ---------------- helpers (as in the bridge cast) ----------------
const tmp = new THREE.Vector3();
const q = (v: number, n = 120) => Math.round(v * n) / n;
const tier = (d: number): [number, number, number] =>
  d < 3.2 ? [1800, 3000, 3.0] : d < 6.5 ? [1080, 1800, 1.8] : d < 16 ? [480, 800, 0.8] : [240, 400, 0.4];
let SUN = new THREE.Vector3(0.5, 0.75, -0.4).normalize();
let LNAME: "day" | "golden" = "day";
const light2D = (cam: CamInfo) => {
  const sx = SUN.dot(cam.right), sy = -SUN.y;
  return Math.round(Math.atan2(sy, sx) / (Math.PI / 4)) * (Math.PI / 4);
};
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
const fkey = (o: object) => JSON.stringify(o, (_k, v) => (typeof v === "number" ? q(v, 40) : v));
type Who = { i: number; o: Outfit };
const person = (cam: CamInfo, who: Who, x: number, y: number, z: number, fo: FrontOpts, scale = 1): Place => {
  const d = cam.pos.distanceTo(tmp.set(x, y + 1.2 * scale, z)) / scale;
  const [w, h, k] = tier(d);
  const f2: FrontOpts = { ...fo, light: light2D(cam), seed: (who.i % 7) + 1 };
  return { key: `F|${fkey(who.o)}|${fkey(f2)}`, x, y, z, scale, draw: (p) => bodyFront(p, who.o, f2), size: [w, h, k] };
};
const CONTACT: Record<"day" | "golden", [number, number, number]> = { day: [0.2, 0.21, 0.33], golden: [0.24, 0.2, 0.33] };
const toSrgb = (v: number) => { const c = clamp01(v); return c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055; };
const hexOf = (c: [number, number, number], k: number) => "#" + c.map((v) => Math.round(255 * toSrgb(1 - (1 - v) * k)).toString(16).padStart(2, "0")).join("");
const blob = (out: Stage, x: number, y: number, z: number, sc = 1) => {
  const hl = Math.hypot(SUN.x, SUN.z) || 1, ox = -SUN.x / hl, oz = -SUN.z / hl, rot = Math.atan2(-ox, -oz);
  const el = Math.asin(Math.min(0.99, Math.max(0.1, SUN.y)));
  const len = Math.min(2.4, Math.max(0.5, 1.6 / Math.tan(el))) * sc, h = len + 0.55 * sc, c = 0.3 * h, tc = hexOf([0.42, 0.44, 0.62], 1);
  out.fx.push({ key: `blob|shadow|${tc}`, cw: 128, ch: 256, draw: (p) => fxShadow(p, tc), x: x + ox * c, y: y + 0.018, z: z + oz * c, w: 0.72 * sc, h, flat: true, rot });
  const cc = hexOf(CONTACT[LNAME], 1);
  out.fx.push({ key: `blob|contact|${cc}`, cw: 128, ch: 128, draw: (p) => fxContact(p, cc), x, y: y + 0.03, z, w: 0.52 * sc, h: 0.4 * sc, flat: true, rot });
};
const talk = (t: number, a: number, b: number, open: Expr, shut: Expr) => (t > a && t < b && Math.floor(t * 8) % 2 ? open : shut);

// ---------------- effect drawings ----------------
const molecule = (p: Pen) => {
  p.ell(60, 60, 44, 44, "#4fa8e8", 7);
  p.ell(46, 44, 12, 9, "#d8f0ff", 0);
};
const dropSide = (p: Pen) => { // a drop on the lens face seen edge-on: half dome bulging left
  p.ell(130, 100, 60, 64, "#9ed8ff", 8, 90, 270);
  p.stroke([[130, 36], [130, 164]], 8);
  p.ell(108, 78, 10, 14, "#ffffff", 0);
};
const film = (p: Pen) => {
  p.poly([[8, 10], [32, 10], [32, 790], [8, 790]], "#9ed8ff", 5);
};
const ray = (col: string) => (p: Pen) => {
  p.line([[10, 30], [350, 30]], col, 14);
  p.poly([[340, 8], [392, 30], [340, 52]], col, 5);
};
const warmGlow = (p: Pen) => {
  const g = p.g, gr = g.createRadialGradient(256, 256, 20, 256, 256, 250);
  gr.addColorStop(0, "rgba(255,150,70,0.55)"); gr.addColorStop(0.6, "rgba(255,170,90,0.3)"); gr.addColorStop(1, "rgba(255,190,120,0)");
  g.fillStyle = gr; g.fillRect(0, 0, 512, 512);
};
const frost = (p: Pen) => {
  const g = p.g, gr = g.createLinearGradient(0, 0, 64, 0);
  gr.addColorStop(0, "rgba(220,240,255,0)"); gr.addColorStop(0.5, "rgba(220,240,255,0.85)"); gr.addColorStop(1, "rgba(220,240,255,0)");
  g.fillStyle = gr; g.fillRect(0, 0, 64, 512);
};
const flake = (p: Pen) => {
  for (let i = 0; i < 3; i++) { const a = (i * Math.PI) / 3; p.stroke([[100 - 70 * Math.cos(a), 100 - 70 * Math.sin(a)], [100 + 70 * Math.cos(a), 100 + 70 * Math.sin(a)]], 22, "#000"); }
  for (let i = 0; i < 3; i++) { const a = (i * Math.PI) / 3; p.stroke([[100 - 70 * Math.cos(a), 100 - 70 * Math.sin(a)], [100 + 70 * Math.cos(a), 100 + 70 * Math.sin(a)]], 12, "#bfe6ff"); }
};
const snowDot = (p: Pen) => { p.ell(32, 32, 26, 26, "rgba(255,255,255,0.95)", 0); };
const eyeBig = (p: Pen) => {
  p.poly([[20, 130], [110, 50], [290, 50], [380, 130], [290, 210], [110, 210]], "#ffffff", 10);
  p.ell(200, 130, 66, 66, "#4f8fd8", 8);
  p.ell(200, 130, 30, 30, "#1a1420", 0);
  p.ell(180, 108, 12, 12, "#ffffff", 0);
  for (let i = 0; i < 5; i++) { const x = 110 + i * 45; p.stroke([[x, 56 - Math.abs(i - 2) * 4], [x - 10 + i * 5, 22]], 7); }
};
const dropFace = (p: Pen) => {
  p.ell(50, 50, 40, 40, "rgba(225,242,255,0.95)", 5);
  p.ell(36, 36, 10, 8, "#ffffff", 0);
  p.arc(50, 50, 30, 30, 20, 110, 5, "rgba(120,160,200,0.9)");
};
const fogDisc = (a: number) => (p: Pen) => {
  const g = p.g, gr = g.createRadialGradient(256, 256, 40, 256, 256, 252);
  gr.addColorStop(0, `rgba(248,251,255,${a.toFixed(2)})`); gr.addColorStop(0.85, `rgba(244,248,252,${(a * 0.95).toFixed(2)})`); gr.addColorStop(1, `rgba(244,248,252,0)`);
  g.fillStyle = gr; g.beginPath(); g.arc(256, 256, 254, 0, 7); g.fill();
};
const heart = (p: Pen) => {
  const pts: [number, number][] = [];
  for (let i = 0; i <= 40; i++) { const t = (i / 40) * Math.PI * 2; pts.push([100 + 5.2 * 16 * Math.sin(t) ** 3, 95 - 5.2 * (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t))]); }
  p.poly(pts, "#ff5a7a", 8);
  p.ell(68, 70, 12, 9, "#ffd0da", 0);
};
const detergent = (p: Pen) => {
  p.poly([[60, 120], [140, 120], [150, 380], [50, 380]], "#f2c94a", 9);
  p.poly([[80, 70], [120, 70], [124, 120], [76, 120]], "#2f9a4f", 8);
  p.poly([[92, 20], [108, 20], [112, 70], [88, 70]], "#2f9a4f", 7);
  p.ell(100, 250, 32, 32, "#7fd0ff", 6);
  p.ell(92, 240, 8, 6, "#ffffff", 0);
};
const goldDrop = (p: Pen) => {
  p.poly([[50, 6], [80, 56], [74, 80], [50, 92], [26, 80], [20, 56]], "#bfe8a0", 6);
  p.ell(40, 60, 6, 10, "#ffffff", 0);
};
const glassesProp = (fog: number) => (p: Pen) => {
  const g = p.g;
  for (const x of [110, 290]) {
    g.save(); g.globalAlpha = 0.25 + 0.7 * fog; p.ell(x, 100, 76, 76, fog > 0 ? "#f4f7fa" : "#cfe8ff", 0); g.restore();
    p.ell(x, 100, 76, 76, null, 12);
  }
  p.arc(200, 100, 24, 14, 200, 340, 10);
};
const bottleDrop = (p: Pen) => { p.ell(30, 30, 22, 26, "rgba(220,240,255,0.95)", 4); p.ell(23, 22, 6, 7, "#ffffff", 0); };
const burst = (out: Stage, t: number, t0: number, at: V3, size: number, col = "#fff3b0") => {
  if (t >= t0 && t < t0 + 6 / FPS) {
    const u = q((t - t0) / (6 / FPS), 30);
    out.fx.push({ key: `burst${col}${u}`, cw: 500, ch: 500, draw: (p) => fxBurst(p, u, col), x: at[0], y: at[1], z: at[2], w: size, h: size });
  }
};
const rayFx = (out: Stage, a: [number, number], b: [number, number], z: number, col = "#ffd84a", th = 0.07) => {
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]);
  out.fx.push({ key: "ray" + col, cw: 400, ch: 60, draw: ray(col), x: (a[0] + b[0]) / 2, y: (a[1] + b[1]) / 2, z, w: L, h: th, rot: Math.atan2(b[1] - a[1], b[0] - a[0]) });
};

/** everything with a face (and the 2D effects) in shot `id` at time t */
export const stage = (id: number, t: number, cam: CamInfo): Stage => {
  const out: Stage = { places: [], fx: [] };
  LNAME = cam.light; SUN = cam.sun.clone().normalize();
  const put = (who: Who, at: V3, fo: FrontOpts, scale = 1, sh = true) => {
    out.places.push(person(cam, who, at[0], at[1], at[2], { mode: "stand", blink: lidAt(t, who.i), ...fo }, scale));
    if (sh) blob(out, at[0], at[1], at[2], scale);
  };
  const ze = (at: V3, fo: FrontOpts, fog: number | undefined) => put({ i: 1, o: ZE(fog) }, at, fo);
  const noiva = (at: V3, fo: FrontOpts) => put({ i: 2, o: NOIVA }, at, fo);
  const lurdes = (at: V3, fo: FrontOpts) => put({ i: 3, o: LURDES }, at, fo);
  const padre = (at: V3, fo: FrontOpts) => put({ i: 4, o: PADRE }, at, fo);
  /** the seated guests in the pews (rows from r0 to r1), looking `look` */
  const guests = (r0: number, r1: number, fo: (i: number, side: number) => FrontOpts) => {
    let n = 0;
    for (let i = r0; i <= r1; i++) {
      const r = P.PEW0 + i * P.PEW_DZ;
      for (const side of [-1, 1]) for (let j = 0; j < 2; j++) {
        if (i === 0 && side < 0) continue; // the family's front row stays free
        const k = i * 4 + (side > 0 ? 2 : 0) + j, x = side * (1.12 + j * 0.78 + 0.12 * hh(k, 3));
        if (cam.pos.distanceTo(tmp.set(x, 1.2, r)) < 1.6) continue; // never a head in the lens
        out.places.push(person(cam, { i: 20 + k, o: GUESTS[k % GUESTS.length] }, x, 0.3, r - 0.02, { mode: "sit", blink: lidAt(t, 20 + k), ...fo(k, side) }));
        n++;
      }
    }
    return n;
  };
  const puff = (at: V3, t0: number, size = 0.35) => {
    const u = (t - t0) / 0.8;
    if (u >= 0 && u < 1) out.fx.push({ key: `puff${q(u, 20)}`, cw: 300, ch: 300, draw: (p) => fxPuff(p, q(u, 20)), x: at[0], y: at[1], z: at[2], w: size, h: size, soft: true });
  };
  const HZ = ALTAR_Y + HEADY.adult;
  switch (id) {
    case 1: case 7: {
      const kiss = id === 1 ? W.beijou : W.beijou2;
      padre(P.padre, { expr: t > kiss ? "shock" : "smile_closed" });
      noiva(P.noiva, { expr: t > kiss + 0.1 ? (id === 7 && t > W.lurdes ? "angry_talk" : "shock") : "smile_closed", tilt: t > kiss ? -3 : 4 });
      lurdes(P.lurdes, { expr: t > kiss + 0.05 ? "shock" : "smile", facing: -1, tilt: t > kiss + 0.05 ? 5 : 0 });
      ze(P.zeAltar, { expr: "whistle", facing: 1, tilt: lerp(0, -9, ramp(t, kiss - 0.4, 0.35)), headTilt: -4 }, 1);
      burst(out, t, kiss, [0.42, HZ + 0.05, -6.15], 0.5, "#ff9ab0");
      if (t > kiss + 0.15) for (let i = 0; i < 3; i++) {
        const u = (t - kiss - 0.15 - i * 0.25) / 1.2;
        if (u > 0 && u < 1) out.fx.push({ key: "heart", cw: 200, ch: 200, draw: heart, x: 0.45 + 0.12 * (i - 1) + 0.05 * Math.sin(u * 7), y: HZ + 0.25 + 0.5 * u, z: -6.1, w: 0.12 * (1 - 0.4 * u), h: 0.12 * (1 - 0.4 * u) });
      }
      break;
    }
    case 2: {
      const at = runAt(t);
      ze(at, { mode: "march", phase: t * 2.4, expr: t > W.correndo ? "nervous" : "stern", lift: 80, facing: -1, tilt: -4 }, 0);
      for (let i = 0; i < 6; i++) puff([at[0] - 0.12, HEADY.adult - 0.05, at[2] - 0.12], 4.7 + i * 0.75, 0.3);
      for (let i = 0; i < 26; i++) {
        const c = cam.pos, ph = hh(i, 1), y = 3.2 - ((t * (0.35 + 0.2 * hh(i, 2)) + ph * 3) % 3.2);
        const x = c.x - 2.2 + 4.4 * hh(i, 3) + 0.15 * Math.sin(t * 1.3 + i), z = c.z - 1.2 - 4.5 * hh(i, 4);
        out.fx.push({ key: "snow", cw: 64, ch: 64, draw: snowDot, x, y, z, w: 0.035, h: 0.035, soft: true });
      }
      break;
    }
    case 3: case 4: case 16: {
      const k = clamp01((t - (id === 16 ? 51.5 : W.abriu + 0.3)) / 1.0);
      if (id === 16) {
        const z = lerp(9.6, 8.3, k), x = 0.25;
        ze([x, 0, z], { mode: k < 1 ? "stroll" : "stand", phase: t * 1.4, expr: "grin", facing: -1 }, 0);
        noiva([x - 0.48, 0, z + 0.1], { mode: k < 1 ? "stroll" : "stand", phase: t * 1.4 + 0.5, expr: "smile_closed" });
        guests(5, 8, (i, side) => ({ expr: i % 3 ? "smile" : "grin", look: side > 0 ? -0.5 : 0.5 }));
        for (let i = 0; i < 3; i++) puff([x - 0.1, HEADY.adult - 0.05, z + 0.15], 51.0 + i * 0.6, 0.28);
      } else {
        const fog = fogAt(id, t);
        const z = id === 4 ? P.zeDoor[2] : lerp(9.7, P.zeDoor[2], k);
        ze([0, 0, z], { expr: id === 4 ? (t > W.brancos ? "shock" : "smile") : t > W.gente ? "smile" : "neutral", mode: id === 3 && k > 0 && k < 1 ? "stroll" : "stand", phase: t * 1.5 }, fog);
        if (id === 3) {
          const turn = ramp(t, W.cheia - 0.3, 0.4);
          guests(4, 8, (i, side) => ({ expr: turn > 0.5 ? (i % 3 ? "smile" : "grin") : "neutral", look: turn * (side > 0 ? -0.8 : 0.8) }));
          for (let i = 0; i < 3; i++) puff([0.05, HEADY.adult - 0.05, z + 0.15], 9.7 + i * 0.6, 0.28);
        }
      }
      break;
    }
    case 5: {
      const z = aisleZ(t);
      ze([0.0, 0, z], { mode: "stroll", phase: t * 1.1, expr: "nervous", wave: 0.35 + 0.1 * Math.sin(t * 3) }, 1);
      guests(0, 7, (i, side) => ({ expr: i % 2 ? "smile" : "nervous", look: side > 0 ? -0.6 : 0.6 }));
      break;
    }
    case 6: {
      padre(P.padre, { expr: talk(t, W.padre, W.noiva + 0.4, "grin", "smile"), wave: t > W.pode - 0.2 ? 0.7 : undefined });
      noiva(P.noiva, { expr: t > W.beijar ? "smile_closed" : "smile", tilt: t > W.beijar ? 4 : 0 });
      lurdes(P.lurdes, { expr: "smile", facing: -1 });
      ze(P.zeAltar, { expr: t > W.beijar ? "grin" : "smile", facing: 1 }, 1);
      break;
    }
    case 8: case 10: case 14: {
      const L = P.lens, zf = L[2] + 0.4;
      // the eye behind the lens
      out.fx.push({ key: "eye", cw: 400, ch: 260, draw: eyeBig, x: P.eye[0] - 0.1, y: L[1], z: zf, w: 0.42, h: 0.27 });
      if (id === 8 || id === 10) out.fx.push({ key: "warm", cw: 512, ch: 512, draw: warmGlow, x: L[0] - 0.65, y: L[1], z: L[2] - 0.3, w: 1.9, h: 2.4, soft: true });
      const cold = id === 10 ? ramp(t, W.gelada - 0.15, 0.4) : id === 14 ? 1 : 0;
      if (cold > 0) {
        out.fx.push({ key: "frost", cw: 64, ch: 512, draw: frost, x: L[0], y: L[1], z: zf - 0.05, w: 0.32 * cold, h: 1.9, soft: true });
        for (let i = 0; i < 3; i++) out.fx.push({ key: "flake", cw: 200, ch: 200, draw: flake, x: L[0] + 0.2, y: L[1] + 0.55 - i * 0.55, z: zf, w: 0.12 * cold, h: 0.12 * cold, rot: t * 0.5 + i });
      }
      if (id === 14) {
        const fl = filmAt(t);
        for (let i = 0; i < VAP_N; i++) {
          const y = L[1] - 0.85 + 1.7 * ((i + 0.5) / VAP_N), s = 0.11 * (1 - fl);
          if (s > 0.01) out.fx.push({ key: "dropS", cw: 200, ch: 200, draw: dropSide, x: lensFace(y) - s * 0.2, y, z: zf, w: s, h: s });
        }
        if (fl > 0) for (let i = 0; i < 26; i++) {
          const y = L[1] - 0.9 + 1.8 * ((i + 0.5) / 26), dy = 0.07, slope = (lensFace(y + 0.01) - lensFace(y - 0.01)) / 0.02;
          out.fx.push({ key: "film", cw: 40, ch: 800, draw: film, x: lensFace(y) - 0.012, y, z: zf, w: 0.03 * fl, h: dy * 1.15, rot: Math.atan(slope) });
        }
        // rays: before the film they bounce off in all directions; after, they go straight to the eye
        const straight = ramp(t, W.lisa - 0.2, 0.3);
        for (let i = 0; i < 4; i++) {
          const y = L[1] - 0.6 + i * 0.4, u = clamp01((t - 44.6 - i * 0.12) / 0.5);
          if (u <= 0) continue;
          rayFx(out, [L[0] - 1.3, y], [lerp(L[0] - 1.3, lensFace(y) - 0.03, u), y], zf + 0.02);
          if (u < 1) continue;
          if (straight > 0) rayFx(out, [L[0] + 0.08, y], [lerp(L[0] + 0.08, P.eye[0] - 0.32, straight), lerp(y, L[1] + (y - L[1]) * 0.15, straight)], zf + 0.02, "#7dff8a");
          else { const a = 2.2 + 1.9 * hh(i, 8) + 0.3 * Math.sin(t * 3 + i); rayFx(out, [lensFace(y) - 0.05, y], [lensFace(y) - 0.05 + 0.38 * Math.cos(a), y + 0.38 * Math.sin(a)], zf + 0.02, "#ffd84a", 0.05); }
        }
      } else {
        for (let i = 0; i < VAP_N; i++) {
          const v = vapourAt(id, i, t);
          if (v.stick > 0.85) out.fx.push({ key: "dropS", cw: 200, ch: 200, draw: dropSide, x: lensFace(v.y) - 0.022, y: v.y, z: zf, w: 0.11, h: 0.11 });
          else out.fx.push({ key: "mol", cw: 120, ch: 120, draw: molecule, x: v.x, y: v.y, z: zf, w: 0.085, h: 0.085 });
        }
      }
      break;
    }
    case 9: {
      guests(0, 6, (i) => ({ expr: i % 4 === 0 ? "whistle" : i % 3 ? "smile" : "smile_closed" }));
      for (let i = 0; i <= 6; i++) for (const side of [-1, 1]) for (let j = 0; j < 2; j++) {
        if (i === 0 && side < 0) continue;
        const k = i * 4 + (side > 0 ? 2 : 0) + j, x = side * (1.12 + j * 0.78 + 0.12 * hh(k, 3)), r = P.PEW0 + i * P.PEW_DZ;
        const t0 = 24.8 + 0.9 * hh(k, 11);
        puff([x - 0.04, 0.3 + 0.86 - 0.03, r - 0.1], t0, 0.3);
        puff([x - 0.04, 0.3 + 0.86 - 0.03, r - 0.1], t0 + 0.8, 0.3);
      }
      break;
    }
    case 11: case 15: {
      const L = P.lensF, z = L[2] + 0.05;
      put({ i: 2, o: NOIVA }, [DXL - 0.25, 0, -3.4], { expr: id === 15 ? "laugh" : "smile", wave: id === 15 && t > W.transparente ? 0.85 : undefined }, 1.1);
      put({ i: 3, o: LURDES }, [DXL + 0.42, 0, -3.6], { expr: "smile_closed" }, 1.1);
      const fogA = id === 11 ? 0.35 + 0.55 * ramp(t, W.agua2 - 0.3, 1.6) : 0.9 * (1 - clearAt(t));
      if (fogA > 0.02) out.fx.push({ key: `fogD${q(fogA, 20)}`, cw: 512, ch: 512, draw: fogDisc(q(fogA, 20)), x: L[0], y: L[1], z, w: 1.92, h: 1.92, soft: true });
      const n = dropsShown(id, t), shrink = id === 15 ? 1 - clearAt(t) : 1;
      for (let i = 0; i < n; i++) {
        const a = 6.283 * hh(i, 21), r = 0.88 * Math.sqrt(hh(i, 22)), s = (0.05 + 0.06 * hh(i, 23)) * shrink;
        if (s < 0.008) continue;
        out.fx.push({ key: "dropF", cw: 100, ch: 100, draw: dropFace, x: L[0] + r * Math.cos(a), y: L[1] + r * Math.sin(a), z: z + 0.01, w: s, h: s });
      }
      if (id === 11) {
        const sc = scatterAt(t);
        if (sc > 0) for (let i = 0; i < 9; i++) {
          const a = 6.283 * hh(i * 7, 21), r = 0.7 * Math.sqrt(hh(i * 7, 22)), x0 = L[0] + r * Math.cos(a), y0 = L[1] + r * Math.sin(a);
          for (let j = 0; j < 3; j++) { const b2 = 6.283 * hh(i * 3 + j, 30); rayFx(out, [x0, y0], [x0 + 0.22 * sc * Math.cos(b2), y0 + 0.22 * sc * Math.sin(b2)], z + 0.02, "#ffd84a", 0.04); }
        }
      }
      break;
    }
    case 12: {
      const [bx, by, bz] = P.bottle, k = sweatAt(t);
      const n = Math.round(46 * k);
      for (let i = 0; i < n; i++) {
        const a = -1.2 + 2.4 * hh(i, 41), y = by + 0.03 + 0.25 * hh(i, 42) + (i % 5 === 0 ? -0.04 * clamp01((t - W.suar) / 0.6) : 0);
        const toCam = Math.atan2(cam.pos.x - bx, cam.pos.z - bz), ang = toCam + a, rr = y > by + 0.2 ? 0.045 : 0.06;
        const s = 0.008 + 0.01 * hh(i, 43) * (0.6 + 0.4 * k);
        out.fx.push({ key: "bdrop", cw: 60, ch: 60, draw: bottleDrop, x: bx + rr * Math.sin(ang), y, z: bz + rr * Math.cos(ang), w: s, h: s * 1.15 });
      }
      for (let i = 0; i < 3; i++) puff([bx + 0.02, by + 0.38, bz], W.garrafa + 0.2 + i * 0.6, 0.18);
      break;
    }
    case 13: {
      const at = P.zeSink, d = detergentAt(t);
      put({ i: 1, o: ZE(undefined) }, at, { expr: t > W.detergente ? "grin" : t > W.truque ? "smile" : "neutral", look: 0.4, wave: 0.55 });
      const hand: V3 = [at[0] + 0.36, 1.43, at[2] + 0.05];
      out.fx.push({ key: "deterg", cw: 200, ch: 400, draw: detergent, x: hand[0] + 0.02, y: hand[1] - 0.02, z: hand[2] + 0.04, w: 0.12, h: 0.24, rot: -2.5 * ramp(t, W.lavar - 0.3, 0.5) });
      const gl: V3 = [DX3 + 0.18, 0.95, -1.55];
      out.fx.push({ key: "glassP", cw: 400, ch: 200, draw: glassesProp(0.15 * (1 - d)), x: gl[0], y: gl[1], z: gl[2], w: 0.26, h: 0.13 });
      if (d > 0 && d < 1) out.fx.push({ key: "gdrop", cw: 100, ch: 100, draw: goldDrop, x: lerp(hand[0] - 0.06, gl[0] - 0.06, d), y: lerp(hand[1] - 0.12, gl[1] + 0.02, d * d), z: lerp(hand[2] + 0.06, gl[2] + 0.02, d), w: 0.04, h: 0.04 });
      if (d >= 1) burst(out, t, W.gota + 0.1, [gl[0] - 0.06, gl[1] + 0.04, gl[2] + 0.03], 0.2, "#bfe8ff");
      if (t > W.detergente - 0.1) { const u = q((t * 1.3) % 1, 20); out.fx.push({ key: `spark${u}`, cw: 300, ch: 300, draw: (p) => fxBurst(p, u, "#fff3b0", 8, 30, 120), x: gl[0], y: gl[1] + 0.06, z: gl[2] + 0.05, w: 0.3, h: 0.3, soft: true }); }
      break;
    }
    case 17: {
      put({ i: 3, o: LURDES }, P.lurdesPew, { mode: "sit", expr: t > W.hoje ? "smile_closed" : "smile", look: 0.7, facing: 1 }, 1, false);
      const r = P.PEW0;
      put({ i: 2, o: NOIVA }, [-0.95, 0.3, r - 0.02], { mode: "sit", expr: t > W.lurdes2 ? "stern" : "smile", look: -0.6, facing: -1 }, 1, false);
      put({ i: 1, o: ZE(0) }, [-2.05, 0.3, r - 0.02], { mode: "sit", expr: "nervous", look: 0.6, facing: 1 }, 1, false);
      guests(1, 4, (i) => ({ expr: i % 2 ? "smile" : "smile_closed" }));
      if (t > W.hoje - 0.1) for (let i = 0; i < 3; i++) {
        const u = ((t - W.hoje + 0.1 - i * 0.4) % 1.3) / 1.3;
        if (t - W.hoje + 0.1 - i * 0.4 > 0) out.fx.push({ key: "heart", cw: 200, ch: 200, draw: heart, x: P.lurdesPew[0] + 0.18 + 0.1 * Math.sin(u * 6 + i), y: 1.35 + 0.45 * u, z: P.lurdesPew[2] + 0.05, w: 0.1 * (1 - 0.4 * u), h: 0.1 * (1 - 0.4 * u) });
      }
      break;
    }
  }
  void smooth; void DX; void DX2; void DROPS_F;
  return out;
};
