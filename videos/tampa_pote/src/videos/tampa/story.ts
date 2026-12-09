// "O pote da dona Zuleica": the shot plan, the word times and every timed motion (Robson's struggle, the spoon, the
// hiss, the lid, the air molecules of the diagrams, the 20 kg weight, the air rushing in, the button's plop, the hot
// water and the expanding lid), plus the camera and the lens. Times in seconds from voice/words.json.
export const FPS = 30;
export const TOTAL = 1650;
export type V3 = [number, number, number];

export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };
export const ramp = (t: number, a: number, d: number) => smooth((t - a) / d);
export const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
export const hh = (i: number, s = 0) => { const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); };

// ---------------- word times ----------------
export const W = {
  zuleica: 0.94, ninguem: 1.70, palmito: 2.92, nem: 3.62, robson: 3.96, academia: 5.52, dia: 6.10, girou: 6.98,
  careta: 7.56, vermelho: 8.34, enrolou: 9.04, pano: 9.84, nada: 10.44, tentou: 11.08, porta: 11.92, geladeira: 12.42,
  nada2: 13.32, ai: 14.08, zuleica2: 14.36, oitenta: 14.64, anos: 15.50, pegou: 16.30, colher: 16.68, enfiou: 17.28,
  beirada: 17.64, tampa: 18.16, ouviu: 19.00, tsss: 19.58, abriu: 20.64, dois: 21.12, dedos: 21.42, sabe: 22.26,
  pote: 23.50, fechado: 23.98, quente: 24.60, esfriou: 25.64, ar: 26.30, encolheu: 26.80, fraco: 27.66, mas: 28.16,
  fora: 28.96, empurrando: 29.82, peso: 30.88, quilometros: 31.24, cima: 32.28, tampa2: 32.68, numa: 33.30,
  tamanho: 34.02, vinte: 34.98, quilos: 35.26, apertando: 35.54, vidro: 36.68, quando2: 37.28, colher2: 37.58,
  frestinha: 38.20, entra: 39.08, pressoes: 40.00, iguais: 40.86, livre: 42.26, tampa3: 41.70, plop: 44.18,
  agua: 45.02, ajuda: 45.94, metal: 46.88, dilata: 47.62, vidro2: 48.50, robson2: 49.22, academia2: 50.66,
  mas2: 51.96, colher3: 52.94, bolso: 53.48,
};

// ---------------- places ----------------
// the kitchen at the origin (back wall z = -2.6), the diagram studio: the big cut-away jar at DX2, the lid
// cross-section at DXL, the gym at DX4
export const DX2 = 1060, DXL = 1080, DX4 = 1100;
export const COUNTER_Y = 0.92, TABLE_Y = 0.76;
export const P = {
  rob: [0.2, 0, -1.3] as V3, zu1: [-0.72, 0, -2.0] as V3, robFridge: [1.0, 0, -1.45] as V3, robTired: [0.15, 0, -1.6] as V3,
  zuEnd: [-0.85, 0, -1.0] as V3, zuStart: [-2.3, 0, -1.25] as V3, zu6: [-0.65, 0, -1.1] as V3, rob6: [0.15, 0, -1.5] as V3,
  jarT: [-0.4, TABLE_Y, -0.45] as V3, jarS: [-0.6, 0.78, -2.28] as V3,
  big: [DX2, 0, -1.5] as V3, robGym: [DX4, 0, -1.3] as V3,
};
/** the kitchen jar (on the table / in the sink): glass radius, height, lid height */
export const JAR = { r: 0.05, h: 0.15, lid: 0.022 };
/** the big diagram jar */
export const BIGJ = { r: 0.55, h: 1.5, lid: 0.1 };
export const HEADY = { adult: 666 * 0.00216, stout: 659 * 0.00216, kid: 497 * 0.00216 };

// ---------------- shots ----------------
export type Light = "day" | "golden";
export type ShotDef = { id: number; a: number; b: number; light: Light; sunAz?: number; sunEl?: number };
export const SHOTS: ShotDef[] = [
  { id: 1, a: 0, b: 108, light: "day", sunAz: 150, sunEl: 50 },      // hook: Robson red with the jar, grandma with the spoon
  { id: 2, a: 108, b: 204, light: "day", sunAz: 150, sunEl: 50 },    // Robson the gym son-in-law
  { id: 3, a: 204, b: 313, light: "day", sunAz: 150, sunEl: 50 },    // twist, face, red, the cloth
  { id: 4, a: 313, b: 420, light: "day", sunAz: 150, sunEl: 50 },    // the fridge door
  { id: 5, a: 420, b: 600, light: "day", sunAz: 150, sunEl: 50 },    // grandma, the spoon under the lid, tsss
  { id: 6, a: 600, b: 668, light: "day", sunAz: 150, sunEl: 50 },    // two fingers
  { id: 7, a: 668, b: 850, light: "day", sunAz: 150, sunEl: 50 },    // diagram: closed hot, cools, the air inside weakens
  { id: 8, a: 850, b: 1000, light: "day", sunAz: 150, sunEl: 50 },   // the air outside pushes: km of air
  { id: 9, a: 1000, b: 1118, light: "day", sunAz: 150, sunEl: 50 },  // 20 kg
  { id: 10, a: 1118, b: 1293, light: "day", sunAz: 150, sunEl: 50 }, // the spoon lets air in: equal pressures, lid free
  { id: 11, a: 1293, b: 1346, light: "day", sunAz: 150, sunEl: 50 }, // plop
  { id: 12, a: 1346, b: 1468, light: "day", sunAz: 150, sunEl: 50 }, // hot water: the lid expands
  { id: 13, a: 1468, b: TOTAL, light: "day", sunAz: 150, sunEl: 50 },// the gym, a spoon in the pocket
];
export const XFADE: Record<number, number> = { 7: 10, 12: 8, 13: 10 };
export const FLASH_AT = 108;

export const shotAt = (f: number) => SHOTS.find((s) => f >= s.a && f < s.b) ?? SHOTS[SHOTS.length - 1];
export const layersAt = (f: number): { id: number; alpha: number }[] => {
  for (const s of SHOTS) {
    const x = XFADE[s.id];
    if (x && f >= s.a - x / 2 && f < s.a + x / 2) return [{ id: s.id - 1, alpha: 1 }, { id: s.id, alpha: (f - (s.a - x / 2) + 1) / (x + 1) }];
  }
  return [{ id: shotAt(f).id, alpha: 1 }];
};

// ---------------- timed motions ----------------
/** Robson's redness 0..1 */
export const redAt = (id: number, t: number) => (id === 1 ? 0.8 : id === 3 ? ramp(t, W.vermelho - 0.2, 0.5) : id === 4 ? 1 : id === 5 ? 1 - ramp(t, 14.2, 2) : 0);
/** grandma walking in (shot 5): 0 at the door .. 1 at the table */
export const walkAt = (t: number) => ramp(t, 14.05, 1.8);
/** the spoon under the lid (close-up, shot 5): 0 away .. 1 wedged; lever 0..1 */
export const spoonAt = (t: number) => ramp(t, W.enfiou - 0.1, 0.5);
export const leverAt = (t: number) => ramp(t, W.beirada, 0.4) * (1 - 0.6 * ramp(t, W.tsss + 0.4, 0.3));
/** the small jar's lid: [twist (rad), rise (m)] */
export const lidAt = (t: number): [number, number] => [1.8 * ramp(t, W.abriu - 0.1, 0.55), 0.05 * ramp(t, W.abriu + 0.35, 0.6)];
/** big jar: the inside air's temperature 1 hot .. 0 cold, its pressure 1 .. 0.35, outside air shown 0..1 */
export const hotAt = (t: number) => 1 - ramp(t, W.esfriou - 0.1, 0.8);
export const pinAt = (id: number, t: number) => id === 7 ? 1 - 0.65 * ramp(t, W.encolheu - 0.1, 0.9) : id === 10 ? 0.35 + 0.65 * ramp(t, W.entra, 1.0) : id >= 8 && id <= 9 ? 0.35 : 1;
export const outAt = (id: number, t: number) => id === 7 ? 0 : id === 8 ? ramp(t, W.mas, 0.5) : id >= 9 && id <= 10 ? 1 : 0;
/** the 20 kg weight: drop 0 above .. 1 sitting on the lid; gone in shot 10 at "livre" */
export const weightAt = (id: number, t: number) => id === 9 ? clamp01((t - (W.vinte - 0.35)) / 0.35) ** 2 : id === 10 ? 1 : 0;
export const weightGone = (t: number) => ramp(t, W.tampa3 - 0.1, 0.4);
/** shot 10: spoon in the gap 0..1, gap tilt (rad), lid floating free 0..1 */
export const bigSpoonAt = (t: number) => ramp(t, W.colher2 - 0.15, 0.45);
export const gapAt = (t: number) => 0.07 * ramp(t, W.frestinha - 0.1, 0.35);
export const freeAt = (t: number) => ramp(t, W.tampa3 - 0.1, 0.5);
/** the button on the lid (shot 11): 0 sunk .. 1 popped */
export const plopAt = (t: number) => clamp01((t - (W.plop - 0.06)) / 0.08);
/** the lid cross-section (shot 12): heat 0..1, expansion 0..1 */
export const heatAt = (t: number) => ramp(t, W.metal - 0.3, 0.6);
export const growAt = (t: number) => ramp(t, W.dilata - 0.1, 0.7);
/** an air molecule inside the big jar: [x, y] relative to the jar axis/floor */
export const IN_N = 16;
export const inAt = (i: number, t: number): [number, number] => {
  const hot = hotAt(t), sp = 1 + 5 * hot, amp = 0.05 + 0.18 * hot;
  const r = BIGJ.r * 0.78, x0 = (hh(i, 1) * 2 - 1) * r, y0 = 0.15 + (BIGJ.h - 0.35) * hh(i, 2);
  return [x0 + amp * Math.sin(t * sp + i * 2.1), y0 + amp * Math.cos(t * sp * 1.13 + i)];
};
/** an air molecule outside (or above) the big jar: [x, y]; i < OUT_N near the jar, the rest up the column */
export const OUT_N = 70, COL_N = 90;
export const outPos = (i: number, t: number): [number, number] => {
  if (i < OUT_N) {
    let x = (hh(i, 3) * 2 - 1) * 1.9, y = 0.1 + 3.6 * hh(i, 4);
    if (Math.abs(x) < BIGJ.r + 0.12 && y < BIGJ.h + BIGJ.lid + 0.1) x = Math.sign(x || 1) * (BIGJ.r + 0.15 + 0.6 * hh(i, 5));
    return [x + 0.04 * Math.sin(t * 2.5 + i), y + 0.04 * Math.cos(t * 2.2 + i * 1.7)];
  }
  const j = i - OUT_N;
  return [(hh(j, 6) * 2 - 1) * 1.6 + 0.04 * Math.sin(t * 2 + j), 3.7 + 13 * hh(j, 7)];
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
const CAMS: Record<number, Key[]> = {
  1: [{ f: 0, s: (f) => zoom([-0.2, 1.4, 2.4], [-0.25, 1.15, -1.5], 40, f, 0, 0.0015, { roll: 0.02 }) }],
  2: [{ f: 108, s: (f) => push([0.35, 1.45, 0.9], [0.2, 1.3, -1.3], f, 108, 0.002, { fov: 40 }) }],
  3: [{ f: 204, s: (f) => push([0.22, 1.28, 0.6], [0.2, 1.2, -1.3], f, 204, 0.002, { fov: 40, roll: -0.02 }) }],
  4: [{ f: 313, s: (f) => zoom([0.15, 1.4, 1.5], [1.25, 1.05, -1.8], 40, f, 313, 0.0015) }],
  5: [
    { f: 420, s: (f) => zoom([-0.35, 1.45, 2.5], [-0.35, 1.0, -1.1], 40, f, 420, 0.0015) },
    { f: F(W.enfiou - 0.12), cut: true, s: (f) => push([-0.36, 1.06, 0.2], [-0.44, 0.88, -0.45], f, F(W.enfiou), 0.002, { fov: 40 }) },
  ],
  6: [
    { f: 600, s: (f) => push([-0.37, 1.07, 0.15], [-0.42, 0.92, -0.45], f, 600, 0.0015, { fov: 40 }) },
    { f: F(W.dedos + 0.05), cut: true, s: (f) => zoom([-0.25, 1.5, 1.7], [-0.25, 1.25, -1.3], 40, f, F(W.dedos), 0.002, { roll: 0.02 }) },
  ],
  7: [{ f: 664, s: (f) => zoom([DX2, 1.0, 3.2], [DX2, 0.85, -1.5], 40, f, 664, 0.0012) }],
  8: [
    { f: 850, s: (f) => zoom([DX2, 1.1, 3.6], [DX2, 1.25, -1.5], 42, f, 850, 0.001) },
    { f: F(W.peso - 0.2), dur: 30, s: () => ({ pos: [DX2, 4.5, 4.5], look: [DX2, 10.0, -1.5], fov: 46 }) },
    { f: F(W.cima - 0.3), dur: 22, s: (f) => zoom([DX2, 1.3, 3.4], [DX2, 1.35, -1.5], 42, f, F(W.cima), 0.002) },
  ],
  9: [{ f: 1000, s: (f) => zoom([DX2, 1.35, 3.1], [DX2, 1.3, -1.5], 40, f, 1000, 0.0015) }],
  10: [
    { f: 1118, s: (f) => zoom([DX2 + 0.5, 1.5, 1.6], [DX2 + 0.4, 1.45, -1.5], 40, f, 1118, 0.0015) },
    { f: F(W.entra - 0.1), dur: 26, s: (f) => zoom([DX2, 1.2, 3.4], [DX2, 1.2, -1.5], 40, f, F(W.entra + 0.8), 0.0012) },
  ],
  11: [{ f: 1293, s: (f) => push([DX2, 2.45, -0.15], [DX2, 1.6, -1.5], f, 1293, 0.002, { fov: 40 }) }],
  12: [
    { f: 1342, s: (f) => push([-0.6, 1.3, -1.25], [-0.6, 0.98, -2.28], f, 1342, 0.002, { fov: 40 }) },
    { f: F(W.metal - 0.15), cut: true, s: (f) => zoom([DX2, 1.8, 5.0], [DX2, 1.3, -1.5], 40, f, F(W.metal), 0.0015) },
  ],
  13: [
    { f: 1463, s: (f) => zoom([DX4 + 0.1, 1.45, 2.3], [DX4, 1.15, -1.3], 40, f, 1463, 0.0012) },
    { f: F(W.mas2 - 0.2), dur: 26, s: (f) => push([DX4 - 0.05, 1.32, 0.0], [DX4 - 0.1, 1.25, -1.3], f, F(W.mas2), 0.002, { fov: 40 }) },
  ],
};

const KICKS: [number, number][] = [[0.05, 0.3], [W.nada, 0.3], [W.nada2, 0.3], [W.vinte, 0.6], [W.plop, 0.5]];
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
  { f: 0, cInf: 9 },
  { f: 108, cInf: 12 },
  { f: 204, cInf: 14 },
  { f: 313, cInf: 9 },
  { f: 420, cInf: 8 },
  { f: F(W.enfiou - 0.12), cInf: 12 },
  { f: F(W.dedos + 0.05), cInf: 12 },
  { f: 668, cInf: 2 },
  { f: 850, cInf: 2 },
  { f: 1293, cInf: 8 },
  { f: 1346, cInf: 12 },
  { f: F(W.metal - 0.15), cInf: 2 },
  { f: 1468, cInf: 10 },
];
export const dofAt = (f: number) => {
  let i = 0; while (i + 1 < DOF.length && f >= DOF[i + 1].f) i++;
  const d = DOF[i], p = DOF[Math.max(0, i - 1)];
  const k = d.dur ? Math.min(1, (f - d.f) / d.dur) : 1;
  return { cInf: p.cInf + (d.cInf - p.cInf) * k, focus: d.focus };
};
