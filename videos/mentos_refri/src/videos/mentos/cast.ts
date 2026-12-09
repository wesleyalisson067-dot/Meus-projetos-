// The cast of "A professora e o diretor" as lit flat cards (same drawing kit as the other shorts): professora Rosa,
// the director Olavo (with his wig, then bald), the kids; plus the 2D effects (soda foam, spray, the wig, the candies,
// the CO2 molecules, bubbles, the scratch, the sweetener, the crossed flask). stage(id, t, cam) lists every card and
// effect for shot `id` at time t.
import * as THREE from "three";
import { Pen, bodyFront, fxBurst, fxShadow, fxContact, fxPuff, Outfit, Expr, FrontOpts, SKINS } from "../bridge/toon";
import { FxPlace, Place } from "../bridge/cast";
import { FPS, P, W, V3, clamp01, ramp, lerp, hh, DX, DXL, SCHOOL_Z, ROOF_Y, HEADY, MOUTH_Y, BIG, jetAt, wigAt, rollAt,
  sinkAt, bigJetAt, dietJet, GAS_N, gasAt } from "./story";
import { CRATERS } from "./world";

export type Stage = { places: Place[]; fx: FxPlace[] };
export type CamInfo = { pos: THREE.Vector3; right: THREE.Vector3; sun: THREE.Vector3; light: "day" | "golden" };

// ---------------- outfits ----------------
const ROSA: Outfit = { jacket: "#2f9a6a", pants: "#2e3340", boots: "#5a2a2a", hat: "hair", hair: "#c0502a", dress: "#3fb07a", skin: SKINS[0], buttons: "#f4efe6" };
const OLAVO = (wig: boolean): Outfit => ({ jacket: "#7a5038", pants: "#3a3030", boots: "#241c18", hat: wig ? "hair" : null, hair: "#3a2418", moustache: "#5a4a40", skin: SKINS[2], buttons: "#e8c45a", build: "stout" });
const KIDS: Outfit[] = [
  { jacket: "#f4f4f0", pants: "#3f6fb5", boots: "#2a2a30", hat: "hair", hair: "#2a1e18", skin: SKINS[3], build: "kid" },
  { jacket: "#f4f4f0", pants: "#3f6fb5", boots: "#2a2a30", hat: "hair", hair: "#8a5a2a", dress: "#3f6fb5", skin: SKINS[0], build: "kid" },
  { jacket: "#f4f4f0", pants: "#3f6fb5", boots: "#2a2a30", hat: "cap", cap: "#e2453c", skin: SKINS[2], build: "kid" },
  { jacket: "#f4f4f0", pants: "#3f6fb5", boots: "#2a2a30", hat: "hair", hair: "#e8c45a", dress: "#3f6fb5", skin: SKINS[1], build: "kid" },
  { jacket: "#f4f4f0", pants: "#3f6fb5", boots: "#2a2a30", hat: "hair", hair: "#1a1410", skin: SKINS[3], build: "kid" },
  { jacket: "#f4f4f0", pants: "#3f6fb5", boots: "#2a2a30", hat: "hair", hair: "#5a3a22", dress: "#3f6fb5", skin: SKINS[2], build: "kid" },
];

// ---------------- helpers ----------------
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
const foam = (k: number) => (p: Pen) => {
  const cols = ["#f1d8ae", "#e8c494", "#f6e4c4"];
  p.ell(100, 100, 82, 74, cols[k % 3], 8);
  p.ell(74, 74, 20, 14, "#fff6e4", 0);
  p.ell(128, 122, 14, 10, "#c8955e", 0);
};
const spray = (p: Pen) => { p.poly([[30, 4], [48, 34], [44, 50], [30, 56], [16, 50], [12, 34]], "#6a3a1e", 4); };
const wig = (p: Pen) => {
  const pts: [number, number][] = [];
  for (let i = 0; i <= 20; i++) { const a = Math.PI + (i / 20) * Math.PI; pts.push([150 + 120 * Math.cos(a), 150 + 100 * Math.sin(a)]); }
  for (let i = 0; i <= 8; i++) pts.push([270 - i * 30, 150 + (i % 2 ? 26 : 8)]);
  p.poly(pts, "#3a2418", 9);
  p.stroke([[110, 80], [140, 120]], 6, "#5a3a28"); p.stroke([[170, 70], [190, 115]], 6, "#5a3a28");
};
const candySide = (p: Pen) => { p.ell(100, 60, 80, 34, "#f8f5ee", 8); p.ell(80, 50, 26, 8, "#ffffff", 0); };
const roll = (p: Pen) => {
  p.poly([[20, 40], [280, 40], [280, 120], [20, 120]], "#f4f4f0", 8);
  p.poly([[20, 62], [280, 62], [280, 98], [20, 98]], "#2f8fd8", 0);
  p.ell(20, 80, 14, 40, "#e8e4da", 7); p.ell(280, 80, 14, 40, "#f8f5ee", 7);
};
const colaBottle = (p: Pen) => {
  p.poly([[70, 470], [70, 210], [100, 150], [100, 60], [140, 60], [140, 150], [170, 210], [170, 470]], "#4a2a1e", 9);
  p.poly([[70, 300], [170, 300], [170, 380], [70, 380]], "#e2453c", 0);
  p.poly([[96, 40], [144, 40], [144, 64], [96, 64]], "#f4f4f0", 7);
  p.stroke([[90, 230], [90, 440]], 10, "rgba(255,255,255,0.35)");
};
const co2 = (p: Pen) => {
  p.ell(60, 60, 44, 44, "#d6e2ea", 7);
  const g = p.g; g.fillStyle = "#3a4a5a"; g.font = "bold 34px 'DejaVu Sans', sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("CO₂", 60, 62);
};
const bubble = (p: Pen) => {
  const g = p.g; g.save(); g.globalAlpha = 0.25; p.ell(50, 50, 40, 40, "#e8f6ff", 0); g.restore();
  p.ell(50, 50, 40, 40, null, 6);
  p.arc(50, 50, 30, 30, 200, 270, 6, "#ffffff");
};
const scratch = (p: Pen) => { p.stroke([[20, 30], [55, 100], [90, 20]], 12, "#1a1420"); p.stroke([[20, 30], [55, 100], [90, 20]], 6, "#f4f4f0"); };
const sweetener = (p: Pen) => {
  p.poly([[20, 30], [180, 30], [180, 170], [20, 170]], "#ff9ac0", 8);
  p.poly([[20, 30], [180, 30], [180, 60], [20, 60]], "#ffffff", 6);
  const g = p.g; g.fillStyle = "#ffffff"; g.font = "bold 46px 'DejaVu Sans', sans-serif"; g.textAlign = "center"; g.fillText("0%", 100, 130);
};
const flaskX = (p: Pen) => {
  p.poly([[80, 30], [120, 30], [120, 90], [175, 175], [25, 175], [80, 90]], "#bfe8ff", 8);
  p.poly([[52, 135], [148, 135], [175, 175], [25, 175]], "#7fd06a", 0);
  p.poly([[80, 30], [120, 30], [120, 90], [175, 175], [25, 175], [80, 90]], null, 8);
  p.stroke([[20, 20], [180, 180]], 22, "#e2453c"); p.stroke([[180, 20], [20, 180]], 22, "#e2453c");
};
const burst = (out: Stage, t: number, t0: number, at: V3, size: number, col = "#fff3b0") => {
  if (t >= t0 && t < t0 + 6 / FPS) {
    const u = q((t - t0) / (6 / FPS), 30);
    out.fx.push({ key: `burst${col}${u}`, cw: 500, ch: 500, draw: (p) => fxBurst(p, u, col), x: at[0], y: at[1], z: at[2], w: size, h: size });
  }
};

/** a foam column from (x, y0, z) up h metres; width grows with height; a spray crown on top */
const jet = (out: Stage, t: number, x: number, y0: number, z: number, h: number, w0: number, w1: number, seed = 0) => {
  if (h <= 0.02) return;
  const n = Math.max(3, Math.round(h / (w0 * 0.7)));
  for (let i = 0; i < n; i++) {
    const u = i / Math.max(1, n - 1), y = y0 + h * u, w = lerp(w0, w1, u) * (0.9 + 0.2 * hh(i + seed, 3));
    const wob = Math.sin(t * 7 + i * 1.3 + seed) * w * 0.15;
    out.fx.push({ key: "foam" + (i % 3), cw: 200, ch: 200, draw: foam(i % 3), x: x + wob, y, z: z + 0.01 * (i % 2), w, h: w });
  }
  for (let i = 0; i < 14; i++) {
    const ph = (t * 1.2 + hh(i + seed, 5)) % 1, a = (hh(i + seed, 6) - 0.5) * 2.4;
    const sx = x + Math.sin(a) * w1 * 2.5 * ph, sy = y0 + h + w1 * 0.3 + Math.cos(a) * w1 * 1.6 * ph - 2.2 * w1 * ph * ph;
    out.fx.push({ key: "spray", cw: 60, ch: 60, draw: spray, x: sx, y: sy, z: z + 0.05, w: w1 * 0.16, h: w1 * 0.16 });
  }
};

/** everything with a face (and the 2D effects) in shot `id` at time t */
export const stage = (id: number, t: number, cam: CamInfo): Stage => {
  const out: Stage = { places: [], fx: [] };
  LNAME = cam.light; SUN = cam.sun.clone().normalize();
  const put = (who: Who, at: V3, fo: FrontOpts, scale = 1, sh = true) => {
    out.places.push(person(cam, who, at[0], at[1], at[2], { mode: "stand", blink: lidAt(t, who.i), ...fo }, scale));
    if (sh) blob(out, at[0], at[1], at[2], scale);
  };
  const rosa = (at: V3, fo: FrontOpts) => put({ i: 1, o: ROSA }, at, fo);
  const olavo = (at: V3, fo: FrontOpts, wigOn = true) => put({ i: 2, o: OLAVO(wigOn) }, at, fo);
  const kid = (i: number, at: V3, fo: FrontOpts) => put({ i: 10 + i, o: KIDS[i % KIDS.length] }, at, fo, 0.82);
  const ring = (fo: (i: number) => FrontOpts, n = 6) => {
    for (let i = 0; i < n; i++) {
      const a = -1.15 + (2.3 * i) / (n - 1), r = 1.55 + 0.25 * (i % 2);
      kid(i, [P.bottle[0] + r * Math.sin(a), 0, P.bottle[2] - 0.15 - r * Math.cos(a) * 0.75], fo(i));
    }
  };
  const [bx, , bz] = P.bottle;
  switch (id) {
    case 1: case 6: {
      const h = jetAt(id, t), w = wigAt(id, t);
      jet(out, t, bx, MOUTH_Y, bz + 0.05, h, 0.24, 1.05);
      const erupt = id === 1 || t > W.jato;
      ring((i) => ({ expr: erupt ? (i % 2 ? "shock" : "laugh") : "smile", wave: erupt ? q(0.8 + 0.15 * Math.sin(t * 12 + i), 20) : undefined }));
      rosa(P.rosa5, { expr: erupt ? "laugh" : "grin", wave: erupt ? 0.95 : undefined });
      olavo(P.olavo5, { expr: erupt ? (w ? "shock" : "nervous") : "smile_closed", look: -0.4 }, !w);
      if (w) out.fx.push({ key: "wig", cw: 300, ch: 220, draw: wig, x: w[0], y: w[1], z: w[2] + 0.1, w: 0.36, h: 0.26, rot: w[3] });
      burst(out, t, id === 1 ? 0.0 : W.jato, [bx, MOUTH_Y + 0.3, bz + 0.1], 1.4, "#fff0c0");
      break;
    }
    case 2: {
      const at = P.rosa2;
      rosa(at, { expr: t > W.so ? "grin" : "smile_closed", wave: 0.55 });
      out.fx.push({ key: "colaB", cw: 240, ch: 500, draw: colaBottle, x: at[0] + 0.37, y: 1.48, z: at[2] + 0.06, w: 0.14, h: 0.29, rot: -0.15 });
      if (t > W.bala - 0.2) out.fx.push({ key: "roll", cw: 300, ch: 160, draw: roll, x: at[0] - 0.27, y: 0.74, z: at[2] + 0.06, w: 0.2, h: 0.1, rot: 0.3 });
      kid(0, [1.6, 0, -6.0], { mode: "stroll", phase: t * 1.4, expr: "smile", facing: -1 });
      kid(1, [-1.8, 0, -6.4], { expr: "smile_closed" });
      break;
    }
    case 3: {
      olavo(P.olavoDoor, { expr: talk(t, W.riu - 0.3, 7.95, "laugh", "grin"), tilt: t > W.riu ? 5 * Math.sin(t * 14) : 0 });
      break;
    }
    case 4: {
      let i = 0;
      for (const z of [-1.0, 0.2, 1.4]) for (const x of [-1.6, -0.55, 0.55, 1.6]) {
        if (cam.pos.distanceTo(tmp.set(DX + x, 1, z)) < 1.4) { i++; continue; }
        const laughNow = t > W.riram - 0.1 + 0.04 * i;
        out.places.push(person(cam, { i: 10 + i, o: KIDS[i % KIDS.length] }, DX + x, 0.25, z + 0.35, { mode: "sit", blink: lidAt(t, 10 + i), expr: laughNow ? "laugh" : "grin", tilt: laughNow ? 4 * Math.sin(t * 12 + i) : 0 }, 0.82));
        i++;
      }
      break;
    }
    case 5: {
      rosa(P.rosa5, { expr: t > W.soltou ? "grin" : "smile", wave: t > W.abriu - 0.2 ? 0.55 : undefined });
      olavo(P.olavo5, { expr: t > W.dentro ? "nervous" : "smile_closed", look: -0.4 });
      ring((i) => ({ expr: t > W.soltou ? (i % 2 ? "nervous" : "smile") : "smile" }));
      if (t > W.abriu && t < W.abriu + 0.9) {
        const u = q((t - W.abriu) / 0.9, 20);
        out.fx.push({ key: `puff${u}`, cw: 300, ch: 300, draw: (p) => fxPuff(p, u), x: bx, y: MOUTH_Y + 0.08, z: bz + 0.05, w: 0.25, h: 0.25, soft: true });
      }
      const k = rollAt(t), hand: V3 = [P.rosa5[0] + 0.34, 1.4, P.rosa5[2] + 0.06];
      if (t > W.abriu - 0.2 && t < W.soltou) out.fx.push({ key: "roll", cw: 300, ch: 160, draw: roll, x: hand[0] + 0.04, y: hand[1], z: hand[2], w: 0.16, h: 0.08, rot: 1.45 });
      if (t >= W.soltou) for (let i = 0; i < 8; i++) {
        const u = clamp01((t - W.soltou - i * 0.07) / 0.42);
        if (u <= 0 || u >= 1) continue;
        out.fx.push({ key: "candyS", cw: 200, ch: 120, draw: candySide, x: lerp(hand[0] + 0.04, bx, u), y: lerp(hand[1], MOUTH_Y + 0.01, u * u), z: lerp(hand[2], bz + 0.02, u), w: 0.05, h: 0.03 });
      }
      void k;
      break;
    }
    case 7: case 8: case 10: {
      const B = P.big, zf = B[2] + 0.05;
      const gasN = id === 10 ? 18 : GAS_N;
      for (let i = 0; i < gasN; i++) {
        const [x, y] = gasAt(i, t);
        if (id === 8 && Math.abs(x + 0.25) > 0.55) continue;
        out.fx.push({ key: "co2", cw: 120, ch: 120, draw: co2, x: B[0] + x, y, z: zf + 0.12 * hh(i, 7), w: 0.07, h: 0.07 });
      }
      if (id === 8) {
        // a bubble tries to form in the middle and fails
        const u = (t - W.bolha) / 1.1;
        if (u > 0 && u < 1) { const s = 0.07 * Math.sin(Math.PI * u); out.fx.push({ key: "bub", cw: 100, ch: 100, draw: bubble, x: B[0] - 0.12, y: 1.05, z: zf + 0.15, w: s, h: s }); }
        // the scratch on the wall: a bubble grows there and leaves
        const wx = B[0] - BIG.r * 0.93, wy = 0.85;
        if (t > W.cantinho - 0.4) out.fx.push({ key: "scratch", cw: 110, ch: 120, draw: scratch, x: wx + 0.02, y: wy, z: zf + 0.2, w: 0.05, h: 0.055, rot: -0.3 });
        for (let j = 0; j < 4; j++) {
          const t0 = W.cantinho - 0.1 + j * 0.45, g = clamp01((t - t0) / 0.45), up = Math.max(0, t - t0 - 0.45);
          if (t < t0) continue;
          const s = 0.03 + 0.05 * g;
          out.fx.push({ key: "bub", cw: 100, ch: 100, draw: bubble, x: wx + 0.06 + 0.02 * Math.sin(up * 6), y: wy + 0.02 + up * 0.6, z: zf + 0.2, w: s, h: s });
        }
      }
      if (id === 10) {
        const k = sinkAt(t), cy = lerp(BIG.shoulder + 0.25, 0.1, k);
        if (t > W.como - 0.3) out.fx.push({ key: "candyS", cw: 200, ch: 120, draw: candySide, x: B[0] + 0.02 * Math.sin(t * 5), y: cy, z: B[2] + 0.46, w: 0.2, h: 0.12, rot: 0.2 * Math.sin(t * 3) });
        // bubbles: born along the candy's path, and from bottom to top once it lands
        const col = ramp(t, W.bolhas2 - 0.2, 1.6);
        for (let i = 0; i < 60; i++) {
          const born = W.como + 0.1 + i * 0.05;
          if (t < born) continue;
          const y0 = lerp(BIG.shoulder + 0.2, 0.12, sinkAt(born)), age = t - born;
          const y = y0 + age * (0.45 + 0.4 * hh(i, 3)) * (0.6 + col);
          if (y > BIG.liquid + 0.05 && t < W.empurrando) continue;
          if (y > BIG.mouth + 0.2) continue;
          const s = 0.035 + 0.04 * hh(i, 4) + 0.02 * col;
          out.fx.push({ key: "bub", cw: 100, ch: 100, draw: bubble, x: B[0] + (hh(i, 5) - 0.5) * 0.4 * (0.4 + col) * Math.min(1, age * 2), y, z: zf + 0.15, w: s, h: s });
        }
        jet(out, t, B[0], BIG.mouth, zf + 0.1, bigJetAt(t), 0.14, 0.4, 3);
      }
      break;
    }
    case 9: {
      if (t < W.perto - 0.05) break;
      const X = DXL + 10, Y = 1.6, z = -1.45;
      const lvl = t < W.cada ? 0 : t < W.fabrica ? 1 : t < W.milhares ? 2 : 3;
      CRATERS.forEach(([cx, cy, rr], i) => {
        const on = lvl === 3 || (lvl >= 1 && i === 0) || (lvl >= 2 && i < 10);
        if (!on) return;
        const rate = lvl === 1 ? 2.5 : lvl === 2 ? 4 : 5 + 3 * hh(i, 2);
        const t0 = lvl === 3 ? W.milhares - 0.1 + 0.4 * hh(i, 1) : i === 0 ? W.cada - 0.1 : W.fabrica - 0.1 + 0.3 * hh(i, 1);
        if (t < t0) return;
        for (let j = 0; j < 4; j++) {
          const age = ((t - t0) * rate / 4 + j / 4) % 1;
          if ((t - t0) * rate < j) continue;
          const s = (0.06 + 0.14 * rr) * (0.5 + age);
          out.fx.push({ key: "bub", cw: 100, ch: 100, draw: bubble, x: X + cx * 1.5 + 0.03 * Math.sin(age * 8 + i), y: Y + cy * 1.5 + age * 0.55, z: z + 0.01 * j, w: s, h: s });
        }
      });
      break;
    }
    case 11: {
      const [h1, h2] = dietJet(t);
      for (const [p, h, w1] of [[P.b1, h1, 0.32], [P.b2, h2, 0.45]] as [V3, number, number][]) {
        for (let i = 0; i < 4; i++) {
          const u = clamp01((t - 41.2 - i * 0.07) / 0.35);
          if (u > 0 && u < 1) out.fx.push({ key: "candyS", cw: 200, ch: 120, draw: candySide, x: p[0], y: lerp(1.75, 1.3, u * u), z: p[2] + 0.1, w: 0.07, h: 0.045 });
        }
        jet(out, t, p[0], 1.3, p[2] + 0.12, h, 0.09, w1, p[0] > DX ? 7 : 1);
      }
      if (t > W.adocante - 0.1) {
        const k = ramp(t, W.adocante - 0.1, 0.25);
        out.fx.push({ key: "sweet", cw: 200, ch: 200, draw: sweetener, x: P.b2[0] + 0.42, y: 0.75, z: P.b2[2] + 0.3, w: 0.28 * k, h: 0.28 * k, rot: -0.15 });
      }
      break;
    }
    case 12: {
      rosa(P.rosaBoard, { expr: t > W.ninguem ? "smile_closed" : talk(t, W.reacao, W.dentro2, "grin", "smile"), wave: t > W.ninguem ? 0.3 : 0.75, facing: t < W.ninguem ? -1 : 0 });
      for (const [i, x] of [[0, -1.6], [3, -0.55]] as [number, number][]) out.places.push(person(cam, { i: 10 + i, o: KIDS[i] }, DX + x, 0.25, -0.65, { mode: "sit", blink: lidAt(t, 10 + i), expr: "smile" }, 0.82));
      if (t > W.reacao - 0.1) { const k = ramp(t, W.reacao - 0.1, 0.25); out.fx.push({ key: "flaskX", cw: 200, ch: 200, draw: flaskX, x: DX - 0.5, y: 1.3, z: -2.9, w: 0.4 * k, h: 0.42 * k }); }
      break;
    }
    case 13: {
      olavo(P.olavo13, { expr: t > W.principalmente ? "angry_talk" : "angry", look: -0.3 }, false);
      rosa(P.rosa13, { expr: "whistle", look: 0.6 });
      kid(0, [-1.8, 0, -5.8], { expr: "laugh" }); kid(3, [2.6, 0, -6.2], { expr: "grin" });
      out.fx.push({ key: "wig", cw: 300, ch: 220, draw: wig, x: 1.3, y: ROOF_Y + 0.22, z: SCHOOL_Z + 0.75, w: 0.75, h: 0.54, rot: 0.2 });
      for (let i = 0; i < 3; i++) out.fx.push({ key: "foam" + i, cw: 200, ch: 200, draw: foam(i), x: 0.85 + i * 0.45, y: ROOF_Y + 0.08, z: SCHOOL_Z + 0.7, w: 0.45, h: 0.34 });
      break;
    }
  }
  void ramp; void HEADY;
  return out;
};
