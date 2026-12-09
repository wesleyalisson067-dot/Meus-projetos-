// The cast of "O pote da dona Zuleica" as lit flat cards (same drawing kit as the other shorts): dona Zuleica, her
// son-in-law Robson (gym tank top, the jar in his hands, getting red), two gym-goers; plus the 2D effects (the spoon,
// the hand with two fingers, the hiss, the air molecules, pressure arrows, the 20 kg weight, the hot water and steam,
// the heat arrows, sparkles). stage(id, t, cam) lists every card and effect for shot `id` at time t.
import * as THREE from "three";
import { Pen, bodyFront, fxBurst, fxShadow, fxContact, fxPuff, Outfit, Expr, FrontOpts, SKINS, mix } from "../bridge/toon";
import { FxPlace, Place } from "../bridge/cast";
import { FPS, P, W, V3, clamp01, ramp, lerp, hh, DX2, DXL, DX4, JAR, BIGJ, redAt, walkAt, spoonAt, leverAt, lidAt, hotAt, pinAt,
  outAt, weightAt, weightGone, bigSpoonAt, gapAt, freeAt, plopAt, heatAt, growAt, IN_N, inAt, OUT_N, COL_N, outPos } from "./story";

export type Stage = { places: Place[]; fx: FxPlace[] };
export type CamInfo = { pos: THREE.Vector3; right: THREE.Vector3; sun: THREE.Vector3; light: "day" | "golden" };

// ---------------- outfits ----------------
const ROB = (red: number): Outfit => ({ jacket: "#e2453c", pants: "#2e3a5a", boots: "#f4f4f0", hat: "hair", hair: "#2a1e18", skin: mix(SKINS[3], "#e0503c", Math.round(red * 4) / 4 * 0.75), buttons: undefined, bareArms: true });
const ZU: Outfit = { jacket: "#8a5aa0", pants: "#4a3a5a", boots: "#5a3a2a", hat: "hair", hair: "#d4d4da", bun: "#d4d4da", dress: "#9a6ab0", skin: SKINS[1], glasses: 0 };
const GYM: Outfit[] = [
  { jacket: "#2f6fa5", pants: "#2a2a30", boots: "#f4f4f0", hat: "cap", cap: "#f2c94a", skin: SKINS[2], bareArms: true },
  { jacket: "#3fb07a", pants: "#2a2a30", boots: "#f4f4f0", hat: "hair", hair: "#8a5a2a", dress: "#3fb07a", skin: SKINS[0], bareArms: true },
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
const lidAt2 = (t: number, i: number) => {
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
const burst = (out: Stage, t: number, t0: number, at: V3, size: number, col = "#fff3b0") => {
  if (t >= t0 && t < t0 + 6 / FPS) {
    const u = q((t - t0) / (6 / FPS), 30);
    out.fx.push({ key: `burst${col}${u}`, cw: 500, ch: 500, draw: (p) => fxBurst(p, u, col), x: at[0], y: at[1], z: at[2], w: size, h: size });
  }
};

const spoonSide = (p: Pen) => {
  p.band([[20, 50], [210, 50]], "#c9ced6", 12, 5, "round");
  p.ell(250, 50, 46, 26, "#dfe3ea", 6);
  p.ell(240, 44, 22, 10, "#ffffff", 0);
};
const hand = (p: Pen) => {
  p.ell(110, 150, 70, 56, "#f5c9a0", 7);
  p.stroke([[80, 110], [70, 40]], 30, "#241726"); p.stroke([[80, 110], [70, 40]], 22, "#f5c9a0");
  p.stroke([[130, 108], [140, 36]], 30, "#241726"); p.stroke([[130, 108], [140, 36]], 22, "#f5c9a0");
  p.ell(110, 150, 70, 56, null, 7);
};
const fist = (p: Pen) => { p.ell(80, 80, 60, 52, "#f5c9a0", 7); p.stroke([[40, 70], [120, 70]], 4, "#241726"); p.stroke([[40, 95], [120, 95]], 4, "#241726"); };
const mol = (col: string) => (p: Pen) => { p.ell(50, 50, 40, 40, col, 6); p.ell(38, 36, 12, 9, "rgba(255,255,255,0.7)", 0); };
const drop = (p: Pen) => { p.poly([[30, 4], [52, 40], [50, 54], [30, 60], [10, 54], [8, 40]], "#8fd0ff", 4); };
const arrow = (col: string) => (p: Pen) => {
  p.poly([[60, 10], [110, 90], [78, 90], [78, 290], [42, 290], [42, 90], [10, 90]], col, 8);
};
const weight = (p: Pen) => {
  p.poly([[60, 60], [340, 60], [380, 260], [20, 260]], "#3a3d46", 10);
  p.poly([[140, 10], [260, 10], [270, 70], [130, 70]], null, 14);
  p.stroke([[140, 70], [140, 14], [260, 14], [260, 70]], 26, "#241726"); p.stroke([[140, 70], [140, 14], [260, 14], [260, 70]], 14, "#5a5f68");
  const g = p.g; g.fillStyle = "#ffffff"; g.font = "bold 110px 'DejaVu Sans', sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("20 kg", 200, 170);
};
const stream = (p: Pen) => {
  const g = p.g; g.save(); g.globalAlpha = 0.7;
  const L: [number, number][] = [], Rr: [number, number][] = [];
  for (let i = 0; i <= 10; i++) { const y = i * 20; L.push([34 + 4 * Math.sin(i * 1.7), y]); Rr.push([66 + 4 * Math.sin(i * 1.3 + 1), y]); }
  p.poly([...L, ...Rr.reverse()], "#9fd8ff", 0); g.restore();
  p.stroke([[46, 6], [44, 194]], 5, "rgba(255,255,255,0.85)");
};
const heatWave = (p: Pen) => { const s: [number, number][] = []; for (let i = 0; i <= 12; i++) s.push([30 + 10 * Math.sin(i * 1.1), 10 + i * 9]); p.stroke(s, 6, "#ff8a4a"); };
const sparkle = (p: Pen) => { p.poly([[50, 0], [60, 40], [100, 50], [60, 60], [50, 100], [40, 60], [0, 50], [40, 40]], "#fff3b0", 5); };
const sweat = (p: Pen) => { p.poly([[20, 2], [36, 30], [34, 40], [20, 46], [6, 40], [4, 30]], "#9fd8ff", 4); };
const towelFx = (p: Pen) => {
  p.poly([[10, 30], [190, 20], [200, 100], [10, 110]], "#e8f0f8", 6);
  for (let i = 1; i < 5; i++) p.stroke([[10 + i * 38, 25], [10 + i * 38, 105]], 8, "#e2453c");
};

/** everything with a face (and the 2D effects) in shot `id` at time t */
export const stage = (id: number, t: number, cam: CamInfo): Stage => {
  const out: Stage = { places: [], fx: [] };
  LNAME = cam.light; SUN = cam.sun.clone().normalize();
  const put = (who: Who, at: V3, fo: FrontOpts, scale = 1, sh = true) => {
    out.places.push(person(cam, who, at[0], at[1], at[2], { mode: "stand", blink: lidAt2(t, who.i), ...fo }, scale));
    if (sh) blob(out, at[0], at[1], at[2], scale);
  };
  const rob = (at: V3, fo: FrontOpts, red = 0) => put({ i: 1, o: ROB(red) }, at, fo);
  const zu = (at: V3, fo: FrontOpts) => put({ i: 2, o: ZU }, at, fo, 0.92);
  const robGym = (at: V3, fo: FrontOpts) => put({ i: 1, o: { ...ROB(0), pocketSpoon: true } }, at, fo);
  const shake = (k: number) => q(k * (0.6 + 0.4 * Math.sin(t * 40)), 10);
  const sweatDrops = (at: V3, n: number) => {
    for (let i = 0; i < n; i++) {
      const ph = (t * 1.3 + i / n) % 1, s = i % 2 ? 1 : -1;
      out.fx.push({ key: "sweat", cw: 40, ch: 48, draw: sweat, x: at[0] + s * (0.2 + 0.1 * ph), y: 1.62 - 0.35 * ph, z: at[2] + 0.1, w: 0.04, h: 0.048 });
    }
  };
  switch (id) {
    case 1: {
      rob(P.rob, { expr: "pained", prop: ["jar", shake(1), 0, 0], tilt: 3 * Math.sin(t * 30) }, redAt(1, t));
      sweatDrops(P.rob, 2);
      zu(P.zu1, { expr: "smile_closed", prop: ["spoon", 0], look: 0.5 });
      break;
    }
    case 2: {
      const flex = t > W.robson - 0.1;
      rob(P.rob, { expr: flex ? "grin" : "smile", wave: flex ? q(0.6 + 0.3 * Math.sin(t * 6), 20) : undefined });
      if (t > W.academia - 0.1) for (let i = 0; i < 3; i++) {
        const k = clamp01((t - W.academia - 0.1 * i) / 0.3);
        out.fx.push({ key: "spark", cw: 100, ch: 100, draw: sparkle, x: P.rob[0] + 0.38 + 0.12 * i, y: 1.55 + 0.1 * (i % 2), z: P.rob[2] + 0.1, w: 0.08 * k, h: 0.08 * k });
      }
      break;
    }
    case 3: {
      const red = redAt(3, t), cloth = t > W.enrolou ? 1 : 0;
      const ex: Expr = t < W.girou ? "smile" : t < W.careta ? "stern" : t < W.vermelho ? "pained" : "angry";
      rob(P.rob, { expr: ex, prop: ["jar", t > W.girou ? shake(1) : 0, cloth, 0], tilt: t > W.girou ? 3 * Math.sin(t * 28) : 0 }, red);
      if (t > W.careta) sweatDrops(P.rob, 3);
      break;
    }
    case 4: {
      const ex: Expr = t > W.nada2 - 0.1 ? "dazed" : t > W.porta ? "angry" : "stern";
      rob(P.robFridge, { expr: ex, prop: ["jar", t > W.porta && t < W.nada2 ? shake(1) : 0, 0, 0], tilt: t > W.porta && t < W.nada2 ? 6 + 3 * Math.sin(t * 25) : 0, facing: 1 }, 1);
      sweatDrops(P.robFridge, 3);
      break;
    }
    case 5: {
      if (t < W.enfiou - 0.12) {
        const k = walkAt(t), at: V3 = [lerp(P.zuStart[0], P.zuEnd[0], k), 0, lerp(P.zuStart[2], P.zuEnd[2], k)];
        zu(at, k < 1 ? { mode: "stroll", phase: t * 1.4, expr: "smile_closed", facing: 1 } : { expr: t > W.pegou ? "grin" : "smile_closed", prop: t > W.pegou ? ["spoon", 0] : null, look: 0.4 });
        rob(P.robTired, { expr: t > W.oitenta ? "shock" : "dazed", look: -0.6 }, redAt(5, t));
        break;
      }
      // close-up: the spoon slides under the lid and levers it; the hiss
      const [jx, jy, jz] = P.jarT, ly = jy + JAR.h + 0.01, s = spoonAt(t), lv = leverAt(t);
      const sx = lerp(jx - 0.3, jx - JAR.r - 0.05, s);
      out.fx.push({ key: "spoonS", cw: 300, ch: 100, draw: spoonSide, x: sx, y: ly - 0.004 - 0.02 * lv, z: jz + 0.02, w: 0.13, h: 0.043, rot: -0.12 - 0.35 * lv });
      out.fx.push({ key: "fist", cw: 160, ch: 160, draw: fist, x: sx - 0.07, y: ly - 0.02 - 0.04 * lv, z: jz + 0.03, w: 0.06, h: 0.06 });
      if (t > W.tsss - 0.05 && t < W.tsss + 0.9) {
        const u = q((t - W.tsss + 0.05) / 0.95, 20);
        out.fx.push({ key: `puff${u}`, cw: 300, ch: 300, draw: (p) => fxPuff(p, u), x: jx - JAR.r, y: ly + 0.015, z: jz + 0.03, w: 0.06, h: 0.06, soft: true });
      }
      break;
    }
    case 6: {
      if (t < W.dedos + 0.05) {
        const [jx, jy, jz] = P.jarT, [tw, rise] = lidAt(t);
        out.fx.push({ key: "hand2", cw: 220, ch: 220, draw: hand, x: jx + 0.004, y: jy + JAR.h + JAR.lid + rise + 0.035, z: jz + 0.01, w: 0.07, h: 0.07, rot: 0.25 * Math.sin(tw * 2) });
        break;
      }
      zu(P.zu6, { expr: "smile_closed", prop: ["spoon", 0], look: 0.5 });
      rob(P.rob6, { expr: "shock", look: -0.5 }, 0.3);
      break;
    }
    case 7: case 8: case 9: case 10: {
      const [bx, , bz] = P.big, zf = bz + 0.1;
      // inside air
      const hot = hotAt(t), pin = pinAt(id, t);
      const inN = id === 7 ? Math.round(IN_N - 8 * ramp(t, W.encolheu, 0.8)) : id === 10 ? Math.round(8 + 8 * ramp(t, W.entra, 1.0)) : 8;
      for (let i = 0; i < inN; i++) {
        const [x, y] = inAt(i, t);
        const yy = id === 7 ? lerp(y, y * 0.75, ramp(t, W.encolheu, 0.8)) : y;
        out.fx.push({ key: hot > 0.5 ? "molR" : "molB", cw: 100, ch: 100, draw: mol(hot > 0.5 ? "#ff7a4a" : "#6fb4ff"), x: bx + x, y: yy, z: zf + 0.15 * hh(i, 8), w: 0.11, h: 0.11 });
      }
      // condensed water at the bottom after cooling
      if (id >= 7 && t > W.encolheu) for (let i = 0; i < 8; i++) out.fx.push({ key: "drop", cw: 60, ch: 64, draw: drop, x: bx - 0.35 + 0.1 * i, y: 0.07, z: zf + 0.2, w: 0.05, h: 0.055 });
      // inside push arrows on the lid (size = pressure)
      const ia = 0.18 + 0.32 * pin;
      for (const dx of [-0.25, 0.25]) out.fx.push({ key: "arrUp", cw: 120, ch: 300, draw: arrow("#ff8a4a"), x: bx + dx, y: BIGJ.h - 0.05 - ia * 1.25 / 2, z: zf + 0.25, w: ia * 0.5, h: ia * 1.25 });
      // outside air, the push from above
      const oa = outAt(id, t);
      if (oa > 0) {
        const nOut = id === 8 ? OUT_N + COL_N : OUT_N;
        for (let i = 0; i < nOut; i++) {
          let [x, y] = outPos(i, t);
          if (id === 10 && i < 10) { // these slip in through the gap
            const k = clamp01((t - W.entra - 0.08 * i) / 0.7);
            if (k > 0) { x = lerp(BIGJ.r + 0.1, (hh(i, 9) - 0.3) * BIGJ.r, k); y = lerp(BIGJ.h + 0.06, 0.3 + (BIGJ.h - 0.6) * hh(i, 10), k); }
          }
          const s = 0.11 * Math.min(1, oa * 2 - (i % 7) * 0.12);
          if (s <= 0.01) continue;
          out.fx.push({ key: "molB", cw: 100, ch: 100, draw: mol("#6fb4ff"), x: bx + x, y, z: zf + 0.3 * hh(i, 11) - 0.15, w: s, h: s });
        }
        const da = (id === 8 ? ramp(t, W.empurrando - 0.1, 0.4) : 1) * 0.6;
        if (da > 0) for (const dx of [-0.32, 0, 0.32]) out.fx.push({ key: "arrDown", cw: 120, ch: 300, draw: arrow("#3f7fd8"), x: bx + dx, y: BIGJ.h + BIGJ.lid + 0.05 + da * 1.25 / 2, z: zf + 0.3, w: da * 0.5, h: da * 1.25, rot: Math.PI });
      }
      // the 20 kg weight
      const wk = weightAt(id, t), gone = id === 10 ? weightGone(t) : 0;
      if (wk > 0 && gone < 1) {
        const y = lerp(4.0, BIGJ.h + BIGJ.lid + 0.27, wk) + 1.5 * gone;
        out.fx.push({ key: "weight", cw: 400, ch: 280, draw: weight, x: bx, y, z: zf + 0.45, w: 0.75, h: 0.52 });
      }
      if (id === 9) burst(out, t, W.vinte, [bx, BIGJ.h + 0.2, zf + 0.5], 1.4);
      // shot 10: the spoon wedges into the gap
      if (id === 10) {
        const s = bigSpoonAt(t) * (1 - freeAt(t));
        if (s > 0) out.fx.push({ key: "spoonS", cw: 300, ch: 100, draw: spoonSide, x: bx + lerp(1.6, BIGJ.r + 0.32, s), y: BIGJ.h + 0.02 + gapAt(t) * 0.3, z: zf + 0.5, w: 0.75, h: 0.25, rot: Math.PI + 0.15 });
        if (freeAt(t) > 0.3) for (let i = 0; i < 4; i++) out.fx.push({ key: "spark", cw: 100, ch: 100, draw: sparkle, x: bx + (i - 1.5) * 0.4, y: BIGJ.h + 0.35 + 0.08 * Math.sin(t * 6 + i), z: zf + 0.5, w: 0.1, h: 0.1 });
      }
      break;
    }
    case 11: {
      burst(out, t, W.plop - 0.03, [P.big[0], BIGJ.h + BIGJ.lid + 0.15, P.big[2] + 0.2], 0.7);
      void plopAt;
      break;
    }
    case 12: {
      if (t < W.metal - 0.15) {
        const [jx, jy, jz] = P.jarS, top = jy + JAR.h + JAR.lid;
        for (let i = 0; i < 4; i++) out.fx.push({ key: "stream", cw: 100, ch: 200, draw: stream, x: jx + 0.004 * Math.sin(t * 20 + i), y: top + 0.12 - i * 0.0, z: jz + 0.005 * i, w: 0.045, h: 0.24 });
        for (let i = 0; i < 6; i++) {
          const ph = (t * 0.6 + i / 6) % 1, u = q(0.25 + 0.5 * ph, 20);
          out.fx.push({ key: `steam${u}`, cw: 300, ch: 300, draw: (p) => fxPuff(p, u), x: jx + (hh(i, 3) - 0.5) * 0.15 + 0.05 * ph, y: top + 0.03 + 0.3 * ph, z: jz + 0.06, w: 0.08 + 0.1 * ph, h: 0.08 + 0.1 * ph, soft: true });
        }
        break;
      }
      const g = growAt(t), hk = heatAt(t), [bx, , bz] = P.big, R0 = (BIGJ.r + 0.05) * (1 + 0.08 * g);
      for (const s of [-1, 1]) {
        const a = 0.2 + 0.15 * g;
        if (g > 0.02) out.fx.push({ key: "arrHeat", cw: 120, ch: 300, draw: arrow("#ff6a2a"), x: bx + s * (R0 + 0.02 + a * 0.6), y: BIGJ.h + 0.05, z: bz + 0.3, w: a * 0.5, h: a * 1.25, rot: -s * Math.PI / 2 });
      }
      for (let i = 0; i < 6; i++) {
        const ph = (t * 0.8 + i / 6) % 1;
        if (hk > 0.1) out.fx.push({ key: "heatW", cw: 60, ch: 64, draw: heatWave, x: bx - 0.5 + 0.2 * i, y: BIGJ.h + 0.2 + 0.4 * ph, z: bz + 0.2, w: 0.06 * hk, h: 0.12 * hk });
      }
      break;
    }
    case 13: {
      const curl = 0.5 + 0.5 * Math.sin(t * 3.2);
      robGym(P.robGym, { expr: t > W.mas2 ? "grin" : "stern", prop: ["dumbbell", q(curl, 20)] });
      put({ i: 5, o: GYM[0] }, [DX4 - 0.95, 0, -2.6], { expr: "smile", prop: ["dumbbell", q(0.5 + 0.5 * Math.sin(t * 2.6 + 1), 20)] }, 1);
      put({ i: 6, o: GYM[1] }, [DX4 + 1.0, 0, -2.4], { mode: "stroll", phase: t * 1.4, expr: "smile_closed", facing: -1 }, 1);
      if (t > W.colher3 - 0.1) for (let i = 0; i < 3; i++) {
        const k = clamp01((t - W.colher3 + 0.1 - 0.1 * i) / 0.25) * (1 - clamp01((t - W.colher3 - 0.9) / 0.3));
        out.fx.push({ key: "spark", cw: 100, ch: 100, draw: sparkle, x: P.robGym[0] - 0.08 + 0.07 * (i - 1), y: 1.3 + 0.05 * (i % 2), z: P.robGym[2] + 0.12, w: 0.06 * k, h: 0.06 * k });
      }
      break;
    }
  }
  void towelFx; void DX2; void DXL; void heatAt;
  return out;
};
