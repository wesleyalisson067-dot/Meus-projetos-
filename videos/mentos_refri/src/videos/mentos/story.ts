// "A professora e o diretor": the shot plan, the word times and every timed motion (the cap, the falling candies,
// the soda jet and the flying wig, the gas of the diagrams, the bubbles of the candy surface, the sinking candy, the
// diet fountain), plus the camera and the lens. Times in seconds from voice/words.json.
export const FPS = 30;
export const TOTAL = 1725;
export type V3 = [number, number, number];

export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };
export const ramp = (t: number, a: number, d: number) => smooth((t - a) / d);
export const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
export const hh = (i: number, s = 0) => { const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); };

// ---------------- word times ----------------
export const W = {
  explosao: 1.94, escola: 3.14, so: 4.32, bala: 4.72, refri: 5.24, diretor: 6.42, riu: 7.24, alunos: 8.08, riram: 8.56,
  levou: 9.34, garrafa: 9.74, patio: 10.26, abriu: 10.76, soltou: 11.4, rolo: 11.9, balas: 12.26, dentro: 13.2,
  jato: 13.98, passou: 14.22, telhado: 14.82, levou2: 15.72, peruca: 16.12, diretor2: 16.62, sabe: 17.54,
  refri2: 18.7, gas: 19.92, preso: 20.14, liquido: 20.64, esperando: 21.4, desculpa: 21.94, sair: 22.58, mas: 23.18,
  bolha: 23.52, nasce: 24.06, nada: 24.48, precisa: 25.22, cantinho: 25.98, comecar: 26.54, bala2: 27.52, vista: 28.34,
  perto: 28.74, esburacada: 29.48, esponja: 30.64, cada: 31.4, buraquinho: 31.6, fabrica: 32.54, bolhas: 33.18,
  milhares: 33.94, nascem: 34.76, tempo: 35.62, como: 36.54, afunda: 36.96, bolhas2: 37.78, baixo: 38.74, cima: 39.54,
  empurrando: 40.06, fora: 40.96, diet: 42.22, funciona: 42.5, melhor: 43.4, adocante: 44.24, facil: 46.16,
  reacao: 47.28, quimica: 47.62, gas2: 48.4, dentro2: 49.18, ninguem: 49.86, nada2: 50.62, dia: 51.4, proibiu: 53.36,
  refri3: 53.84, escola2: 54.54, principalmente: 55.46, diet2: 56.16,
};

// ---------------- places ----------------
// the school courtyard at the origin (the school front at z = SCHOOL_Z), the classroom at DX, the diagram studio:
// the big bottle at DX2, the microscope at DXL, the two bottles (normal x diet) at DX4
export const DX = 1000, DX2 = 1060, DXL = 1080, DX4 = 1100;
export const SCHOOL_Z = -8, ROOF_Y = 7.2;
export const P = {
  bottle: [0, 0, -2.5] as V3,
  rosa5: [-0.42, 0, -2.75] as V3, olavo5: [0.75, 0, -3.3] as V3,
  rosa2: [-0.35, 0, -4.8] as V3,
  olavoDoor: [DX + 2.0, 0, -2.85] as V3, rosaBoard: [DX - 1.25, 0, -2.4] as V3,
  big: [DX2, 0, -1.5] as V3,   // big bottle base centre
  candy: [DXL, 0, -1.2] as V3,
  b1: [DX4 - 0.55, 0, -1.5] as V3, b2: [DX4 + 0.55, 0, -1.5] as V3,
  sign: [1.6, 0, -5.4] as V3, olavo13: [0.6, 0, -4.9] as V3, rosa13: [-0.45, 0, -4.4] as V3,
};
/** the 2 L bottle in the courtyard: mouth height */
export const MOUTH_Y = 0.42;
/** the big diagram bottle: body radius, liquid top, mouth */
export const BIG = { r: 0.42, liquid: 2.0, shoulder: 2.05, mouth: 2.55, neck: 0.12 };
export const HEADY = { adult: 666 * 0.00216, stout: 659 * 0.00216, kid: 497 * 0.00216 };

// ---------------- shots ----------------
export type Light = "day" | "golden";
export type ShotDef = { id: number; a: number; b: number; light: Light; sunAz?: number; sunEl?: number };
export const SHOTS: ShotDef[] = [
  { id: 1, a: 0, b: 93, light: "day", sunAz: 140, sunEl: 45 },       // hook: the jet and the flying wig
  { id: 2, a: 93, b: 186, light: "day", sunAz: 140, sunEl: 45 },     // the school; Rosa with the bottle and the candies
  { id: 3, a: 186, b: 237, light: "day", sunAz: 150, sunEl: 55 },    // the director laughs (classroom door)
  { id: 4, a: 237, b: 273, light: "day", sunAz: 150, sunEl: 55 },    // the kids laugh
  { id: 5, a: 273, b: 405, light: "day", sunAz: 140, sunEl: 45 },    // the courtyard: open, drop the roll
  { id: 6, a: 405, b: 510, light: "day", sunAz: 140, sunEl: 45 },    // the jet past the roof, the wig
  { id: 7, a: 510, b: 700, light: "day", sunAz: 150, sunEl: 50 },    // diagram: gas trapped in the liquid
  { id: 8, a: 700, b: 810, light: "day", sunAz: 150, sunEl: 50 },    // a bubble needs a corner
  { id: 9, a: 810, b: 1092, light: "day", sunAz: 150, sunEl: 50 },   // the candy up close: holes, bubble factories
  { id: 10, a: 1092, b: 1240, light: "day", sunAz: 150, sunEl: 50 }, // the candy sinks, bubbles bottom to top, the push
  { id: 11, a: 1240, b: 1400, light: "day", sunAz: 150, sunEl: 50 }, // diet works better
  { id: 12, a: 1400, b: 1530, light: "day", sunAz: 150, sunEl: 55 }, // not chemistry: the gas was already there
  { id: 13, a: 1530, b: TOTAL, light: "day", sunAz: 140, sunEl: 45 },// the ban, the bald director
];
export const XFADE: Record<number, number> = { 7: 10, 9: 10, 10: 8, 11: 10, 12: 10, 13: 10 };
export const FLASH_AT = 93;

export const shotAt = (f: number) => SHOTS.find((s) => f >= s.a && f < s.b) ?? SHOTS[SHOTS.length - 1];
export const layersAt = (f: number): { id: number; alpha: number }[] => {
  for (const s of SHOTS) {
    const x = XFADE[s.id];
    if (x && f >= s.a - x / 2 && f < s.a + x / 2) return [{ id: s.id - 1, alpha: 1 }, { id: s.id, alpha: (f - (s.a - x / 2) + 1) / (x + 1) }];
  }
  return [{ id: shotAt(f).id, alpha: 1 }];
};

// ---------------- timed motions ----------------
/** height of the soda jet above the bottle mouth (m) in the courtyard shots */
export const jetAt = (id: number, t: number) => {
  if (id === 1) return 9.5 * ramp(t, -0.1, 0.5) * (1 + 0.04 * Math.sin(t * 9));
  if (id === 6) return 9.5 * ramp(t, W.jato - 0.05, 0.85) * (1 + 0.04 * Math.sin(t * 9));
  return 0;
};
/** the wig: [x, y, z, spin] or null while still on the head */
export const wigAt = (id: number, t: number): [number, number, number, number] | null => {
  const t0 = id === 1 ? 0.9 : id === 6 ? W.levou2 - 0.1 : -1;
  if (t0 < 0 || t < t0) return null;
  const u = t - t0, O = P.olavo5;
  const x = lerp(O[0], P.bottle[0] + 0.2, smooth(u / 0.5)) + 0.15 * Math.sin(u * 3);
  const y = HEADY.stout + 0.25 + 4.0 * u - 0.15 * u * u;
  return [x, Math.min(y, 9.5), lerp(O[2], P.bottle[2], smooth(u / 0.5)), u * 7];
};
/** the cap (shot 5): 0 on .. 1 off and flying */
export const capAt = (t: number) => ramp(t, W.abriu - 0.05, 0.25);
/** the candy roll falling into the bottle (shot 5): 0 in Rosa's hand .. 1 gone in */
export const rollAt = (t: number) => clamp01((t - W.soltou) / 1.1);
/** the big bottle: candy depth (0 at the mouth .. 1 at the bottom) in shot 10 */
export const sinkAt = (t: number) => ramp(t, W.como - 0.1, W.bolhas2 - W.como + 0.3);
/** fountain height above the big bottle's mouth (shot 10) */
export const bigJetAt = (t: number) => 1.6 * ramp(t, W.empurrando - 0.25, 0.6);
/** the two bottles (shot 11): fountain heights normal / diet */
export const dietJet = (t: number) => [1.0 * ramp(t, 41.6, 0.6), 2.6 * ramp(t, 41.6, 0.9)];
export const GAS_N = 34;
/** a CO2 molecule in the big bottle: wiggles in the liquid; "esperando ... sair" they nudge up and fall back */
export const gasAt = (i: number, t: number): [number, number] => {
  const r = BIG.r * 0.85, a = (hh(i, 1) * 2 - 1) * r, y0 = 0.15 + (BIG.liquid - 0.3) * hh(i, 2);
  const nudge = 0.12 * Math.max(0, Math.sin((t - W.esperando) * 5 + i)) * ramp(t, W.esperando, 0.3) * (1 - ramp(t, W.sair + 0.5, 0.3));
  return [a + 0.03 * Math.sin(t * 3 + i * 2), y0 + 0.03 * Math.cos(t * 2.6 + i) + nudge];
};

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
const push = (pos: V3, look: V3, f: number, f0: number, rate = 0.0022, rest: Partial<Cam> = {}): Shot => {
  const k = Math.exp(-rate * Math.max(0, f - f0));
  return { pos: [look[0] + (pos[0] - look[0]) * k, look[1] + (pos[1] - look[1]) * k, look[2] + (pos[2] - look[2]) * k], look, ...rest };
};
const zoom = (pos: V3, look: V3, fov: number, f: number, f0: number, rate = 0.002, rest: Partial<Cam> = {}): Shot =>
  ({ pos, look, fov: (360 / Math.PI) * Math.atan(Math.tan((fov * Math.PI) / 360) * Math.exp(-rate * Math.max(0, f - f0))), ...rest });
const B = P.big;

const CAMS: Record<number, Key[]> = {
  1: [{ f: 0, s: (f) => zoom([0.3, 1.0, 6.5], [0.05, 4.6, -2.5], 44, f, 0, 0.002, { roll: 0.03 }) }],
  2: [{ f: 93, s: (f) => push([0.1, 1.6, 0.2], [-0.15, 1.9, -6.5], f, 93, 0.002, { fov: 42 }) }],
  3: [{ f: 186, s: (f) => push([DX + 1.65, 1.5, 0.3], [DX + 2.0, 1.35, -2.85], f, 186, 0.004, { fov: 40, roll: -0.02 }) }],
  4: [{ f: 237, s: (f) => zoom([DX - 0.2, 1.55, -2.2], [DX + 0.1, 0.95, 2.0], 42, f, 237, 0.004, { roll: 0.03 }) }],
  5: [
    { f: 273, s: (f) => zoom([0.15, 1.45, 1.4], [0.1, 1.0, -2.8], 40, f, 273, 0.0015) },
    { f: F(W.soltou - 0.5), dur: 24, s: (f) => push([0.05, 0.95, -0.9], [0.0, 0.55, -2.5], f, F(W.soltou), 0.002, { fov: 40 }) },
  ],
  6: [
    { f: 405, s: (f) => zoom([0.3, 0.9, 5.5], [0.0, 1.6, -2.5], 44, f, 405, 0.001) },
    { f: F(W.jato + 0.1), dur: 26, s: () => ({ pos: [0.4, 1.0, 7.5], look: [0.0, 5.2, -2.5], fov: 46, roll: 0.02 }) },
    { f: F(W.levou2 - 0.3), dur: 20, s: (f) => zoom([0.9, 1.5, 3.2], [0.7, 2.6, -3.3], 44, f, F(W.levou2), 0.002) },
    { f: F(W.diretor2 - 0.2), cut: true, s: (f) => push([0.82, 1.55, -1.6], [0.75, 1.45, -3.3], f, F(W.diretor2), 0.004, { fov: 40, roll: -0.03 }) },
  ],
  7: [{ f: 505, s: (f) => zoom([B[0], 1.45, 4.6], [B[0], 1.35, B[2]], 40, f, 505, 0.0012) }],
  8: [{ f: 700, s: (f) => push([B[0] - 0.25, 1.0, 0.9], [B[0] - 0.25, 0.95, B[2]], f, 700, 0.002, { fov: 40, roll: 0.02 }) }],
  9: [
    { f: 805, s: (f) => push([DXL, 0.8, 0.9], [DXL, 0.05, -1.2], f, 805, 0.004, { fov: 40 }) },
    { f: F(W.perto - 0.05), cut: true, s: (f) => push([DXL + 10, 1.6, 2.4], [DXL + 10, 1.6, -1.5], f, F(W.perto), 0.0015, { fov: 40 }) },
  ],
  10: [
    { f: 1088, s: (f) => zoom([B[0], 1.55, 4.8], [B[0], 1.45, B[2]], 40, f, 1088, 0.0012) },
    { f: F(W.empurrando - 0.4), dur: 30, s: () => ({ pos: [B[0], 2.3, 6.4], look: [B[0], 2.85, B[2]], fov: 42 }) },
  ],
  11: [{ f: 1235, s: (f) => zoom([DX4, 1.6, 5.4], [DX4, 1.75, -1.5], 42, f, 1235, 0.0012) }],
  12: [{ f: 1395, s: (f) => zoom([DX - 0.6, 1.5, 1.2], [DX - 1.0, 1.4, -2.8], 40, f, 1395, 0.0018) }],
  13: [
    { f: 1525, s: (f) => zoom([0.6, 1.6, 1.0], [1.3, 6.9, -7.4], 44, f, 1525, 0.0015) },
    { f: 1572, dur: 30, s: (f) => zoom([0.15, 1.55, 0.6], [0.1, 1.45, -5.0], 42, f, 1600, 0.0012) },
    { f: F(W.principalmente - 0.3), dur: 24, s: (f) => push([0.7, 1.5, -2.6], [0.65, 1.35, -4.9], f, F(W.principalmente), 0.003, { fov: 40, roll: -0.02 }) },
  ],
};

const KICKS: [number, number][] = [[0.05, 0.6], [W.abriu, 0.25], [W.jato, 0.7], [W.diretor2, 0.4], [W.empurrando, 0.4]];
export const kickAt = (t: number) => {
  let a = 0;
  for (const [t0, g] of KICKS) {
    const n = Math.floor((t - t0) * FPS + 1e-6);
    if (n >= 0 && n < 9) a += g * (n % 2 ? -1 : 1) * (1 - n / 9) ** 1.5;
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
  { f: 0, cInf: 5 },
  { f: 93, cInf: 7 },
  { f: 186, cInf: 12 },
  { f: 237, cInf: 9 },
  { f: 273, cInf: 8 },
  { f: F(W.soltou - 0.5), dur: 24, cInf: 12 },
  { f: 405, cInf: 5 },
  { f: F(W.diretor2 - 0.2), cInf: 13 },
  { f: 510, cInf: 2 },
  { f: 700, cInf: 6 },
  { f: 810, cInf: 10 },
  { f: F(W.perto - 0.05), cInf: 0 },
  { f: 1092, cInf: 2 },
  { f: 1240, cInf: 2 },
  { f: 1400, cInf: 9 },
  { f: 1530, cInf: 6 },
  { f: F(W.principalmente - 0.3), dur: 24, cInf: 12 },
];
export const dofAt = (f: number) => {
  let i = 0; while (i + 1 < DOF.length && f >= DOF[i + 1].f) i++;
  const d = DOF[i], p = DOF[Math.max(0, i - 1)];
  const k = d.dur ? Math.min(1, (f - d.f) / d.dur) : 1;
  return { cInf: p.cInf + (d.cInf - p.cInf) * k, focus: d.focus };
};
