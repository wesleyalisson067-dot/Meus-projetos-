// "O prefeito que tapou as frestas": timeline of the short, timed to voice/words.json (62 s), story state per shot
// (train position, rail heat, kink, calços) and the camera keys. World layout: the line runs along z at x = 0
// (rails at x = +-0.5, gauge 1 m), heading -z toward the desert. Station and town around z = 0 on +x, praça on -x,
// rail joints every 12 m (z = 12 k), the kink at z = -150, the two diagram tracks at x = 1000 / 1010.
export const FPS = 30;
export const TOTAL = 1862;
export type V3 = [number, number, number];

export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };
export const easeOut = (u: number) => 1 - (1 - clamp01(u)) ** 3;

// ---------------- track geometry ----------------
export const BALLAST = 0.25, SLEEPER = 0.37, RAIL_TOP = 0.53, GAUGE = 0.5;
export const SEG = 12;
export const GAP = 0.06; // drawn gap (cartoon: the real 7 mm is invisible)
export const ZK = -150; // where the line buckles
export const DX = 1000, DX2 = 1010; // diagram tracks (with / without gaps)
export const DSEG = 1.6; // diagram rail length

/** sideways shift of the rails at z for kink amount k (an S like a worm) */
export const kinkX = (z: number, k: number) => {
  if (k <= 0) return 0;
  const d = z - ZK;
  return k * (1.25 * Math.exp(-((d / 4.2) ** 2)) - 0.55 * Math.exp(-(((d - 8.5) / 3.6) ** 2)) - 0.5 * Math.exp(-(((d + 8.5) / 3.6) ** 2)));
};

// ---------------- word times (s), from voice/words.json ----------------
export const W = {
  hit0: 0.4, erro: 3.1, mil: 4.92, gov: 7.16, sete: 12.3, doze: 13.5, prefeito: 14.62, que: 15.86, sacolejar: 18.3,
  calco: 20.88, marretada: 21.86, avisa: 22.94, demitido: 23.58, julho: 24.74, desliza: 27.1, aplaude: 29.38, estatua: 30.78,
  janeiro: 32.2, quarenta: 32.86, sol: 34.28, sessenta: 35.66, manha: 36.56, torta: 37.84, sabe: 39.42, cresce: 40.3,
  pensa: 41.24, engordar: 43.96, empurrado: 45.74, com: 46.46, sem: 49.2, empurra: 50.16, setenta: 51.28, sorte: 52.74,
  freou: 53.54, azar: 54.56, prefeito2: 55.96, seguinte: 56.86, abrir: 58.94, dobro: 60.88,
};

// ---------------- shots ----------------
export type Light = "day" | "golden";
export type ShotDef = { id: number; a: number; b: number; light: Light; sunAz?: number; sunEl?: number };
export const SHOTS: ShotDef[] = [
  { id: 1, a: 0, b: 91, light: "day" },        // hook: workers hammering, prefeito pointing
  { id: 2, a: 91, b: 145, light: "day" },      // CU prefeito smug
  { id: 3, a: 145, b: 262, light: "day", sunAz: 120 }, // Vila Sossego, 1912 (aerial)
  { id: 4, a: 262, b: 432, light: "day" },     // engineer at the gap, 7 mm, 12 m
  { id: 5, a: 432, b: 568, light: "day" },     // prefeito goes red
  { id: 6, a: 568, b: 666, light: "day" },     // workers hammer the calços in
  { id: 7, a: 666, b: 738, light: "day" },     // engineer warns, is fired
  { id: 8, a: 738, b: 864, light: "day" },     // July, the train glides past the party
  { id: 9, a: 864, b: 948, light: "day" },     // governor applauds, statue
  { id: 10, a: 948, b: 1088, light: "day" },   // January heat
  { id: 11, a: 1088, b: 1176, light: "golden" }, // morning: the line is crooked
  { id: 12, a: 1176, b: 1232, light: "day" },  // rail ends pushing
  { id: 13, a: 1232, b: 1390, light: "day" },  // the queue
  { id: 14, a: 1390, b: 1468, light: "day", sunAz: 60, sunEl: 60 },  // diagram with gaps
  { id: 15, a: 1468, b: 1570, light: "day", sunAz: 60, sunEl: 60 },  // diagram without gaps
  { id: 16, a: 1570, b: 1630, light: "day" },  // the train brakes
  { id: 17, a: 1630, b: 1690, light: "day" },  // the prefeito inside
  { id: 18, a: 1690, b: TOTAL, light: "day" }, // the engineer comes back
];
export const XFADE: Record<number, number> = { 8: 8, 10: 10, 11: 8, 13: 6, 14: 6, 18: 10 };
export const FLASH_AT = 145;

export const shotAt = (f: number) => SHOTS.find((s) => f >= s.a && f < s.b) ?? SHOTS[SHOTS.length - 1];
export const layersAt = (f: number): { id: number; alpha: number }[] => {
  for (const s of SHOTS) {
    const x = XFADE[s.id];
    if (x && f >= s.a - x / 2 && f < s.a + x / 2) return [{ id: s.id - 1, alpha: 1 }, { id: s.id, alpha: (f - (s.a - x / 2) + 1) / (x + 1) }];
  }
  return [{ id: shotAt(f).id, alpha: 1 }];
};

// ---------------- story state ----------------
/** train front z (heading -z), or null when the train is not in the shot */
export const trainZ = (id: number, t: number): number | null => {
  if (id === 8) return 72 - 7.2 * (t - 24.6);
  if (id === 16) { const u = clamp01((t - 52.33) / 1.6); return -104 - 35 * (1 - (1 - u) ** 2); }
  if (id === 17) return -139;
  return null;
};
export const trainBrake = (id: number, t: number) => (id === 16 && t < 53.95 ? 1 : 0);
/** rail heat 0..1 (glow) */
export const heatAt = (id: number, t: number) => {
  if (id === 10) return 0.15 + 0.85 * smooth((t - 32.6) / 3.2);
  if (id === 11) return 0.55;
  if (id === 12) return 1;
  if (id === 15) return smooth((t - 49.2) / 2.0);
  if (id === 14) return smooth((t - 46.5) / 2.0);
  if (id === 16) return 0.45;
  return 0;
};
/** kink amount of the main line */
export const kinkAt = (id: number) => (id === 11 || id === 16 || id === 17 ? 1 : 0);
/** calços in the gaps of the main line */
export const calcosAt = (id: number, t: number) => (id === 1 || (id >= 6 && id <= 17) ? (id === 6 ? t >= W.calco - 0.05 : true) : false);
/** diagram track: gap width (with-gap track) and buckle (no-gap track) */
export const diagGap = (t: number) => 0.16 - 0.12 * smooth((t - 47.2) / 1.4);
export const diagBuckle = (t: number) => 0.12 * smooth((t - 49.6) / 1.5) + 0.85 * easeOut((t - W.setenta + 0.05) / 0.35) * (t > W.setenta - 0.05 ? 1 : 0);

// ---------------- camera ----------------
export type Cam = { pos: V3; look: V3; fov: number; roll: number };
type Shot = Partial<Cam> & { pos: V3; look: V3 };
type Key = { f: number; dur?: number; cut?: boolean; s: (f: number) => Shot };
export const glide = (u: number) => { const x = clamp01(u); return x * x * x * (x * (6 * x - 15) + 10); };
const mix = (a: Cam, b: Cam, k: number): Cam => ({
  pos: a.pos.map((v, i) => v + (b.pos[i] - v) * k) as V3, look: a.look.map((v, i) => v + (b.look[i] - v) * k) as V3,
  fov: a.fov + (b.fov - a.fov) * k, roll: a.roll + (b.roll - a.roll) * k,
});
const full = (c: Shot): Cam => ({ fov: 40, roll: 0, ...c });
const run = (keys: Key[], f: number) => {
  let cur = full(keys[0].s(f));
  for (let i = 1; i < keys.length; i++) {
    const k = keys[i];
    if (f < k.f) break;
    cur = k.cut ? full(k.s(f)) : mix(cur, full(k.s(f)), glide((f - k.f) / (k.dur ?? 24)));
  }
  return cur;
};
const F = (t: number) => Math.round(t * FPS);
/** slow push: dolly toward the look point, rate per frame */
const push = (pos: V3, look: V3, f: number, f0: number, rate = 0.0022, rest: Partial<Cam> = {}): Shot => {
  const k = Math.exp(-rate * Math.max(0, f - f0));
  return { pos: [look[0] + (pos[0] - look[0]) * k, look[1] + (pos[1] - look[1]) * k, look[2] + (pos[2] - look[2]) * k], look, ...rest };
};
const zoom = (pos: V3, look: V3, fov: number, f: number, f0: number, rate = 0.002, rest: Partial<Cam> = {}): Shot =>
  ({ pos, look, fov: (360 / Math.PI) * Math.atan(Math.tan((fov * Math.PI) / 360) * Math.exp(-rate * Math.max(0, f - f0))), ...rest });

// positions of the people (shared with cast.ts)
export const P = {
  prefHook: [1.7, BALLAST, 29.5] as V3,
  workers: [[0.95, 36.4], [-0.95, 36.5], [0.95, 48.4], [-0.95, 48.5]] as [number, number][],
  engGap: [1.6, BALLAST, 37.7] as V3,
  pref5: [1.3, BALLAST, 31.0] as V3,
  eng5: [1.3, BALLAST, 32.05] as V3,
  gov: [3.6, 0.9, -3.5] as V3,
  statue: [-24, 0, 20] as V3,
  prefStatue: [-22.3, 0, 18.4] as V3,
  queueX: 3.7,
  eng18: [1.15, BALLAST, 36.75] as V3,
  pref18: [1.15, BALLAST, 35.7] as V3,
};

const CAMS: Record<number, Key[]> = {
  1: [
    { f: 0, s: (f) => push([-1.6, 1.0, 42.5], [1.2, 1.0, 31], f, 0, 0.0025, { fov: 44, roll: 0.03 }) },
    { f: 52, dur: 34, s: (f) => push([-0.4, 1.3, 35.2], [1.4, 1.55, 30], f, 52, 0.002, { fov: 40, roll: -0.02 }) },
  ],
  2: [{ f: 91, s: (f) => push([0.6, 1.72, 27.2], [1.7, 1.78, 29.5], f, 91, 0.003, { fov: 36 }) }],
  3: [
    { f: 145, s: (f) => zoom([-34, 16, 62], [6, 2, -2], 44, f, 145, 0.0018) },
    { f: 210, dur: 40, s: (f) => zoom([-20, 7, 30], [4, 1.5, -2], 42, f, 210, 0.0018) },
  ],
  4: [
    { f: 262, s: (f) => push([-0.35, 0.95, 34.0], [0.55, 0.75, 36.4], f, 262, 0.0025, { fov: 40 }) },
    { f: F(12.2), dur: 18, s: (f) => push([-0.2, 0.72, 35.35], [0.5, RAIL_TOP, 36.0], f, F(12.2), 0.002, { fov: 34, roll: 0.04 }) },
    { f: F(13.25), dur: 26, s: (f) => push([-4.2, 4.2, 30.5], [0.2, 0.4, 42], f, F(13.25), 0.0015, { fov: 44 }) },
  ],
  5: [
    { f: 432, s: (f) => push([-4.9, 1.75, 31.5], [1.3, 1.4, 31.5], f, 432, 0.0022, { fov: 40 }) },
    { f: F(15.8), cut: true, s: (f) => push([-0.9, 1.8, 31.0], [1.3, 1.8, 31.0], f, F(15.8), 0.003, { fov: 36, roll: -0.04 }) },
  ],
  6: [
    { f: 568, s: (f) => push([0.1, 1.9, 29.0], [0, 0.7, 44], f, 568, 0.002, { fov: 42 }) },
    { f: F(21.3), dur: 20, s: (f) => push([-0.2, 0.95, 34.2], [0.7, 0.7, 36.4], f, F(21.3), 0.002, { fov: 38, roll: 0.03 }) },
  ],
  7: [{ f: 666, s: (f) => push([-5.2, 1.7, 31.9], [1.3, 1.35, 31.9], f, 666, 0.0018, { fov: 40, roll: 0.02 }) }],
  8: [
    { f: 734, s: (f) => push([3.6, 1.6, -20], [0.2, 1.7, 8], f, 734, 0.0012, { fov: 44 }) },
    { f: F(27.0), dur: 30, s: (f) => push([4.2, 1.5, -14], [0, 1.8, -2], f, F(27.0), 0.0015, { fov: 44, roll: -0.03 }) },
  ],
  9: [
    { f: 864, s: (f) => push([1.2, 2.05, -6.6], [3.6, 1.95, -3.5], f, 864, 0.0025, { fov: 38 }) },
    { f: F(30.6), cut: true, s: (f) => push([-18.6, 2.0, 12.4], [-23.4, 2.7, 19.8], f, F(30.6), 0.002, { fov: 40 }) },
  ],
  10: [
    { f: 943, s: (f) => push([0.25, 0.85, 44], [0.1, 0.9, 16], f, 943, 0.0015, { fov: 42, roll: 0.02 }) },
    { f: F(34.25), cut: true, s: (f) => push([-0.55, 0.78, 34.35], [-0.5, 0.53, 36.0], f, F(34.25), 0.0025, { fov: 36 }) },
  ],
  11: [{ f: 1084, s: (f) => push([5.5, 3.6, -122], [0, 0.4, -152], f, 1084, 0.0018, { fov: 40 }) }],
  12: [{ f: 1176, s: (f) => push([-1.0, 0.72, -142.3], [-0.5, 0.55, -144], f, 1176, 0.003, { fov: 36, roll: -0.03 }) }],
  13: [
    { f: 1229, s: (f) => push([0.6, 2.0, -6.2], [3.7, 1.55, 0.2], f, 1229, 0.0018, { fov: 42 }) },
    { f: F(45.5), dur: 18, s: (f) => push([0.2, 1.9, -5.4], [3.0, 1.5, 0.2], f, F(45.5), 0.002, { fov: 42, roll: 0.04 }) },
  ],
  14: [{ f: 1387, s: (f) => zoom([DX, 6.2, 0.35], [DX, 0, 0], 42, f, 1387, 0.0015) }],
  15: [{ f: 1465, s: (f) => zoom([DX2, 6.2, 0.35], [DX2, 0, 0], 42, f, 1465, 0.002) }],
  16: [{ f: 1570, s: (f) => push([2.3, 0.95, -161], [0, 1.4, -136], f, 1570, 0.002, { fov: 40, roll: -0.03 }) }],
  17: [{ f: 1630, s: (f) => push([-3.6, 2.2, -126.5], [-1.2, 2.1, -126.45], f, 1630, 0.003, { fov: 38, roll: 0.03 }) }],
  18: [
    { f: 1685, s: (f) => push([-5.0, 1.6, 36.2], [1.15, 1.35, 36.2], f, 1685, 0.002, { fov: 40 }) },
    { f: F(60.5), cut: true, s: (f) => push([-0.6, 1.75, 36.4], [1.15, 1.7, 36.7], f, F(60.5), 0.0035, { fov: 36, roll: 0.03 }) },
  ],
};

// impact kicks: offset flips sign every frame, dies in 7 frames
export const HAMMER1 = [0.45, 1.1, 1.75, 2.4];
export const HAMMER6 = [W.calco, 21.38, W.marretada];
export const HAMMER18 = [57.3, 58.0, 58.95];
const KICKS: [number, number][] = [
  ...HAMMER1.map((t) => [t, 0.35] as [number, number]), ...HAMMER6.map((t) => [t, 0.6] as [number, number]),
  [15.86, 0.5], [W.torta, 0.6], [W.empurrado, 0.5], [W.setenta, 1.4], [53.9, 1.2], [W.azar, 0.4],
  ...HAMMER18.map((t) => [t, 0.35] as [number, number]),
];
export const kickAt = (t: number) => {
  let a = 0;
  for (const [t0, g] of KICKS) {
    const n = Math.floor((t - t0) * FPS + 1e-6);
    if (n >= 0 && n < 7) a += g * (n % 2 ? -1 : 1) * (1 - n / 7) ** 1.5;
  }
  return a;
};
export const camAt = (id: number, f: number): Cam => {
  const c = run(CAMS[id], f), a = kickAt(f / FPS);
  if (!a) return c;
  const d: V3 = [c.look[0] - c.pos[0], c.look[1] - c.pos[1], c.look[2] - c.pos[2]];
  const L = Math.hypot(...d), h = Math.hypot(d[0], d[2]) || 1;
  const m = (3 / 640) * Math.tan((c.fov * Math.PI) / 360) * L * a;
  return { ...c, look: [c.look[0] - (d[2] / h) * m, c.look[1] + 0.6 * m, c.look[2] + (d[0] / h) * m], roll: c.roll + a * 0.004 };
};

// ---------------- lens ----------------
export type Dof = { f: number; dur?: number; cInf: number; focus?: (f: number) => V3 };
export const DOF: Dof[] = [
  { f: 0, cInf: 12 },
  { f: 91, cInf: 15 },
  { f: 145, cInf: 0 },
  { f: 262, cInf: 14 },
  { f: F(13.25), dur: 26, cInf: 0 },
  { f: 432, cInf: 10 },
  { f: F(15.8), cInf: 14 },
  { f: 568, cInf: 8 },
  { f: F(21.3), dur: 20, cInf: 13 },
  { f: 666, cInf: 10 },
  { f: 738, cInf: 4 },
  { f: 864, cInf: 12 },
  { f: F(30.6), cInf: 8 },
  { f: 948, cInf: 6 },
  { f: F(34.25), cInf: 15 },
  { f: 1088, cInf: 3 },
  { f: 1176, cInf: 15 },
  { f: 1232, cInf: 9 },
  { f: 1390, cInf: 0 },
  { f: 1570, cInf: 7 },
  { f: 1630, cInf: 14 },
  { f: 1690, cInf: 10 },
  { f: F(60.5), cInf: 14 },
];
export const dofAt = (f: number) => {
  let i = 0; while (i + 1 < DOF.length && f >= DOF[i + 1].f) i++;
  const d = DOF[i], p = DOF[Math.max(0, i - 1)];
  const k = d.dur ? Math.min(1, (f - d.f) / d.dur) : 1;
  return { cInf: p.cInf + (d.cInf - p.cInf) * k, focus: d.focus };
};
