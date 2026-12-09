// "O beijo errado": the shot plan, the word times and every timed motion (the fog on Zé's glasses, the vapour
// of the diagrams, the drops, the rays, the film), plus the camera and the lens. Times in seconds from voice/words.json.
export const FPS = 30;
export const TOTAL = 1725;
export type V3 = [number, number, number];

export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };
export const ramp = (t: number, a: number, d: number) => smooth((t - a) / d);
export const lerp = (a: number, b: number, k: number) => a + (b - a) * k;

// ---------------- word times ----------------
export const W = {
  beijou: 2.02, sogra: 2.56, querer: 4.0, julho: 4.96, dois: 5.66, ze: 7.12, correndo: 8.16, oculos: 8.82,
  abriu: 9.6, igreja: 10.34, quentinha: 10.64, cheia: 11.4, gente: 11.78, oculos2: 13.0, brancos: 13.84,
  andou: 14.84, escuro: 15.94, padre: 16.72, pode: 17.5, beijar: 17.6, noiva: 18.18, ze2: 19.0, beijou2: 19.22, lurdes: 19.9,
  sabe: 20.82, ar: 22.0, quente: 22.16, vapor: 23.76, agua: 24.24, halito: 24.92, duzentas: 25.36, quando: 26.2,
  encosta: 27.14, lente: 27.76, gelada: 28.06, esfria: 29.04, segurar: 31.08, vapor2: 31.62, agua2: 32.32, milhares: 32.74,
  gotinhas: 33.32, cada: 34.28, desvia: 34.88, luz: 35.36, mesma: 36.52, garrafa: 37.24, geladeira: 38.26, suar: 39.46,
  ano: 40.14, descobriu: 41.1, truque: 41.64, lavar: 42.16, gota: 43.22, detergente: 43.66, sabao: 44.68, espalhar: 45.72,
  pelicula: 46.24, lisa: 47.28, gotinhas2: 48.36, pelicula2: 49.38, transparente: 50.38, nunca: 51.94, embacaram: 52.68,
  mas: 53.64, lurdes2: 54.12, hoje: 55.0, primeira: 55.8,
};

// ---------------- places ----------------
// the church interior sits at the origin (aisle along z, altar at the back z < 0, the front door at z = +9);
// the snowy street with the church front at DX, the diagram studio at DX2 (edge-on lens) / DX2 + 20 (face-on lens),
// the kitchen at DX3
export const DX = 1000, DX2 = 1060, DXL = 1080, DX3 = 1110;
export const DOOR_Z = 9, ALTAR_Y = 0.3, ALTAR_Z = -5.6;
export const P = {
  padre: [0.05, ALTAR_Y, -7.3] as V3, noiva: [-0.5, ALTAR_Y, -6.55] as V3, lurdes: [0.55, ALTAR_Y, -6.5] as V3,
  zeAltar: [0.22, ALTAR_Y, -6.05] as V3, zeDoor: [0, 0, 8.55] as V3,
  facade: [DX, 0, -6] as V3,
  lens: [DX2, 1.6, -1.5] as V3, eye: [DX2 + 0.72, 1.6, -1.5] as V3,
  lensF: [DXL, 1.6, -1.5] as V3,
  bottle: [DX3 + 0.35, 0.92, -1.6] as V3, zeSink: [DX3 - 0.15, 0, -2.0] as V3,
  lurdesPew: [-1.5, 0.3, -3.6] as V3,
  PEW0: -3.6, PEW_DZ: 1.0, PEW_N: 9,
};
/** card head centre above the sole for each build (m at scale 1) */
export const HEADY = { adult: 666 * 0.00216, stout: 659 * 0.00216, kid: 497 * 0.00216 };

// ---------------- shots ----------------
export type Light = "day" | "golden";
export type ShotDef = { id: number; a: number; b: number; light: Light; sunAz?: number; sunEl?: number };
export const SHOTS: ShotDef[] = [
  { id: 1, a: 0, b: 141, light: "day", sunAz: 150, sunEl: 55 },     // hook: the groom kisses the mother-in-law
  { id: 2, a: 141, b: 282, light: "day", sunAz: 120, sunEl: 22 },   // the frozen street, Zé running, 2 °C
  { id: 3, a: 282, b: 380, light: "day", sunAz: 150, sunEl: 55 },   // the church door opens, full house
  { id: 4, a: 380, b: 441, light: "day", sunAz: 150, sunEl: 55 },   // close: the glasses turn white
  { id: 5, a: 441, b: 495, light: "day", sunAz: 150, sunEl: 55 },   // down the aisle in the dark
  { id: 6, a: 495, b: 563, light: "day", sunAz: 150, sunEl: 55 },   // "pode beijar a noiva"
  { id: 7, a: 563, b: 620, light: "day", sunAz: 150, sunEl: 55 },   // the wrong kiss
  { id: 8, a: 620, b: 745, light: "day", sunAz: 150, sunEl: 50 },   // diagram: warm air full of vapour
  { id: 9, a: 745, b: 786, light: "day", sunAz: 150, sunEl: 55 },   // 200 people breathing
  { id: 10, a: 786, b: 966, light: "day", sunAz: 150, sunEl: 50 },  // diagram: the vapour hits the cold lens
  { id: 11, a: 966, b: 1086, light: "day", sunAz: 150, sunEl: 50 }, // face-on lens: thousands of drops scatter the light
  { id: 12, a: 1086, b: 1200, light: "day", sunAz: 140, sunEl: 45 },// the sweating bottle
  { id: 13, a: 1200, b: 1335, light: "day", sunAz: 140, sunEl: 45 },// a year later: the detergent trick
  { id: 14, a: 1335, b: 1460, light: "day", sunAz: 150, sunEl: 50 },// diagram: the drops spread into a film
  { id: 15, a: 1460, b: 1545, light: "day", sunAz: 150, sunEl: 50 },// face-on lens clears
  { id: 16, a: 1545, b: 1608, light: "day", sunAz: 150, sunEl: 55 },// Zé enters again: clear glasses
  { id: 17, a: 1608, b: TOTAL, light: "day", sunAz: 150, sunEl: 55 },// dona Lurdes in the front row
];
export const XFADE: Record<number, number> = { 8: 10, 9: 8, 10: 8, 12: 10, 13: 10, 14: 10, 16: 10 };
export const FLASH_AT = 141;

export const shotAt = (f: number) => SHOTS.find((s) => f >= s.a && f < s.b) ?? SHOTS[SHOTS.length - 1];
export const layersAt = (f: number): { id: number; alpha: number }[] => {
  for (const s of SHOTS) {
    const x = XFADE[s.id];
    if (x && f >= s.a - x / 2 && f < s.a + x / 2) return [{ id: s.id - 1, alpha: 1 }, { id: s.id, alpha: (f - (s.a - x / 2) + 1) / (x + 1) }];
  }
  return [{ id: shotAt(f).id, alpha: 1 }];
};

// ---------------- the glasses ----------------
/** fog on Zé's glasses (0 clear .. 1 white) in shot id at time t */
export const fogAt = (id: number, t: number) => {
  switch (id) {
    case 1: case 7: return 1;
    case 3: return ramp(t, W.gente + 0.2, 1.2) * 0.35;
    case 4: return 0.35 + 0.65 * ramp(t, W.oculos2 - 0.1, W.brancos - W.oculos2 + 0.05);
    case 5: case 6: return 1;
    case 16: return 0;
    case 17: return 0;
  }
  return 0;
};
/** the front doors of the church: open angle 0..1 */
export const doorAt = (id: number, t: number) => (id === 3 ? ramp(t, W.abriu - 0.1, 0.6) : id === 4 || id === 16 ? 1 : 0);
/** Zé walking down the aisle (shot 5): z from the door toward the altar */
export const aisleZ = (t: number) => lerp(5.6, 1.4, clamp01((t - 14.6) / 1.9));
/** Zé running down the street (shot 2) */
export const runAt = (t: number): V3 => {
  const k = clamp01((t - 4.6) / 4.9);
  return [lerp(DX + 4.2, DX + 0.2, k), 0, lerp(1.2, -4.4, k * k * 0.6 + k * 0.4)];
};

// ---------------- the diagrams ----------------
export const VAP_N = 22;
/** x of the warm-side face of the edge-on lens (an ellipsoid 0.085 x 0.98) at height y */
export const lensFace = (y: number) => P.lens[0] - 0.085 * Math.sqrt(Math.max(0, 1 - ((y - P.lens[1]) / 0.98) ** 2));
const hh = (i: number, s = 0) => { const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); };
/** vapour molecule i in the edge-on diagram: [x, y] in the diagram plane, and stuck = 0..1 (turned into a drop) */
export const vapourAt = (id: number, i: number, t: number): { x: number; y: number; stick: number } => {
  const L = P.lens, x0 = L[0] - 1.05 + 0.85 * hh(i, 1), y0 = L[1] - 0.95 + 1.9 * hh(i, 2);
  const sp = 0.9 + 0.6 * hh(i, 3), ph = 6.28 * hh(i, 4);
  const wx = 0.11 * Math.sin(t * 2.3 * sp + ph), wy = 0.1 * Math.cos(t * 1.9 * sp + ph * 1.3);
  if (id === 8) return { x: x0 + wx, y: y0 + wy, stick: 0 };
  // shot 10: drift toward the lens; slow down once cold (esfria); stick on the lens face (segurar..vapor2)
  const drift = ramp(t, W.encosta - 0.4 + 0.12 * hh(i, 5), 1.6);
  const slow = 1 - 0.75 * ramp(t, W.esfria, 0.8);
  const stick = ramp(t, W.segurar - 0.6 + 0.9 * hh(i, 6), 0.35);
  const yS = L[1] - 0.85 + 1.7 * ((i + 0.5) / VAP_N), face = lensFace(yS);
  const x = lerp(x0 + wx * slow, face - 0.08 - 0.25 * hh(i, 7), drift);
  return { x: lerp(x, face, stick), y: lerp(y0 + wy * slow, yS, stick), stick };
};
/** shot 14: the drops flatten into a film */
export const filmAt = (t: number) => ramp(t, W.espalhar - 0.2, 0.9);
/** drops on the face-on lens (shot 11 count rising; shot 15 merging) */
export const DROPS_F = 90;
export const dropsShown = (id: number, t: number) => id === 11 ? Math.round(DROPS_F * (0.25 + 0.75 * ramp(t, W.milhares - 0.4, 1.1))) : DROPS_F;
export const clearAt = (t: number) => ramp(t, W.pelicula2 - 0.3, 1.4); // shot 15
export const scatterAt = (t: number) => ramp(t, W.desvia - 0.25, 0.4);  // shot 11 rays
/** shot 12: drops on the bottle */
export const sweatAt = (t: number) => ramp(t, W.geladeira, 1.4);
/** shot 13: the detergent drop falling on the lens (0 in the bottle .. 1 landed) */
export const detergentAt = (t: number) => clamp01((t - (W.gota - 0.35)) / 0.45);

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

const AY = ALTAR_Y, HZ = AY + HEADY.adult;
const CAMS: Record<number, Key[]> = {
  1: [{ f: 0, s: (f) => push([0.4, AY + 1.3, -2.5], [0.1, HZ - 0.12, -6.6], f, 0, 0.0025, { fov: 40, roll: 0.03 }) }],
  2: [
    { f: 141, s: (f) => { const z = runAt(f / FPS); return { pos: [z[0] - 1.0, 1.35, z[2] + 3.3], look: [z[0] - 0.3, 1.05, z[2] - 0.6], fov: 40 }; } },
    { f: F(W.correndo - 0.3), dur: 20, s: (f) => { const z = runAt(f / FPS); return { pos: [z[0] - 0.35, HEADY.adult + 0.12, z[2] + 1.25], look: [z[0], HEADY.adult, z[2] - 0.6], fov: 40, roll: -0.02 }; } },
  ],
  3: [{ f: 282, s: (f) => zoom([1.35, 1.75, -0.9], [0.0, 1.2, 8.5], 42, f, 282, 0.002) }],
  4: [{ f: 380, s: (f) => push([0.05, HEADY.adult + 0.02, 6.85], [0.0, HEADY.adult - 0.05, 8.6], f, 380, 0.004, { fov: 38 }) }],
  5: [{ f: 441, s: (f) => { const z = aisleZ(f / FPS); return { pos: [1.05, 1.7, z - 2.7], look: [0.0, 1.1, z + 0.5], fov: 40 }; } }],
  6: [{ f: 495, s: (f) => zoom([0.0, AY + 1.35, -2.7], [0.05, HZ - 0.12, -6.8], 40, f, 495, 0.002) }],
  7: [{ f: 563, s: (f) => push([0.42, HZ + 0.02, -3.85], [0.36, HZ - 0.06, -6.3], f, 563, 0.003, { fov: 40, roll: -0.03 }) }],
  8: [{ f: 615, s: (f) => zoom([DX2 - 0.12, 1.65, 4.1], [DX2 - 0.12, 1.55, -1.5], 40, f, 615, 0.0012) }],
  9: [{ f: 745, s: (f) => zoom([0.4, 1.6, -5.2], [-0.2, 1.05, 1.0], 40, f, 745, 0.003) }],
  10: [
    { f: 782, s: (f) => zoom([DX2 - 0.1, 1.65, 4.1], [DX2 - 0.1, 1.55, -1.5], 40, f, 782, 0.0012) },
    { f: F(W.segurar - 0.8), dur: 30, s: (f) => zoom([DX2 - 0.12, 1.62, 2.6], [DX2 - 0.12, 1.58, -1.5], 40, f, F(W.segurar), 0.0015) },
  ],
  11: [{ f: 966, s: (f) => push([DXL, 1.6, 3.9], [DXL, 1.6, -1.5], f, 966, 0.0018, { fov: 40, roll: 0.02 }) }],
  12: [{ f: 1081, s: (f) => push([DX3 + 0.55, 1.15, -0.3], [DX3 + 0.35, 1.05, -1.6], f, 1081, 0.0035, { fov: 40 }) }],
  13: [{ f: 1195, s: (f) => zoom([DX3 + 0.15, 1.4, 1.5], [DX3 + 0.05, 1.22, -2.0], 40, f, 1195, 0.0025) }],
  14: [{ f: 1330, s: (f) => zoom([DX2 + 0.15, 1.65, 3.9], [DX2 + 0.15, 1.55, -1.5], 40, f, 1330, 0.0014) }],
  15: [{ f: 1460, s: (f) => push([DXL, 1.55, 3.6], [DXL, 1.55, -1.5], f, 1460, 0.0018, { fov: 40, roll: -0.02 }) }],
  16: [{ f: 1540, s: (f) => zoom([0.25, 1.5, 5.4], [0.0, 1.35, 8.4], 40, f, 1540, 0.003) }],
  17: [
    { f: 1608, s: (f) => zoom([-1.3, 1.3, -6.4], [-1.45, 1.05, -2.9], 40, f, 1608, 0.002) },
    { f: F(W.hoje - 0.2), dur: 30, s: (f) => push([-1.45, 1.3, -5.6], [-1.5, 1.2, -3.6], f, F(W.hoje), 0.002, { fov: 40, roll: 0.02 }) },
  ],
};

const KICKS: [number, number][] = [[W.beijou, 0.5], [W.brancos, 0.5], [W.beijou2, 0.6], [W.gota, 0.3]];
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
  { f: 0, cInf: 11 },
  { f: 141, cInf: 8 },
  { f: F(W.correndo - 0.3), dur: 20, cInf: 13 },
  { f: 282, cInf: 7 },
  { f: 380, cInf: 15 },
  { f: 441, cInf: 9 },
  { f: 495, cInf: 9 },
  { f: 563, cInf: 12 },
  { f: 620, cInf: 2 },
  { f: 745, cInf: 7 },
  { f: 786, cInf: 2 },
  { f: 966, cInf: 6 },
  { f: 1086, cInf: 13 },
  { f: 1200, cInf: 10 },
  { f: 1335, cInf: 2 },
  { f: 1460, cInf: 6 },
  { f: 1545, cInf: 9 },
  { f: 1608, cInf: 10 },
  { f: F(W.hoje - 0.2), dur: 30, cInf: 13 },
];
export const dofAt = (f: number) => {
  let i = 0; while (i + 1 < DOF.length && f >= DOF[i + 1].f) i++;
  const d = DOF[i], p = DOF[Math.max(0, i - 1)];
  const k = d.dur ? Math.min(1, (f - d.f) / d.dur) : 1;
  return { cInf: p.cInf + (d.cInf - p.cInf) * k, focus: d.focus };
};
export { hh };
