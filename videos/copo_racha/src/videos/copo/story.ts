// "O copo mais grosso da cidade": timeline of the short, timed to voice/words.json (55.4 s), story state per shot
// (pours, cracks, heat in the cut-away wall) and the camera keys. World layout: the street runs along x at z = 0.
// Dona Cida's chocolateria faces +z with its facade at z = -4 (counter window x -2.2..0.6, door x 1.4..2.4),
// seu Tonico's stall faces -z on the other side (counter at z = 4.2..4.7). The diagram studio is far east:
// one thick wall cut-away at x = DX, the thin / thick pair at x = DX2.
export const FPS = 30;
export const TOTAL = 1680;
export type V3 = [number, number, number];

export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };
export const easeOut = (u: number) => 1 - (1 - clamp01(u)) ** 3;

// ---------------- word times (s), from voice/words.json ----------------
export const W = {
  quebrar: 2.56, em: 3.04, mil: 3.14, dona: 4.68, choco: 5.74, com: 7.2, vidro: 7.76, meio: 8.18, grossura: 8.9,
  inqueb: 9.94, derrubar: 11.5, chutar: 12.26, outro: 12.9, tonico: 14.0, copinho: 15.3, fino: 15.58, cidade: 16.62, riu: 17.62,
  inaug: 18.42, fila: 19.04, choc2: 20.06, noventa: 20.62, primeiro: 21.54, crec1: 22.4, segundo: 22.84, crec2: 23.5,
  terceiro: 24.0, crec3: 24.62, e: 25.14, tonico2: 25.82, nenhum: 26.36, rachou: 26.64, sabe: 27.02, vidro2: 27.88,
  pessimo: 28.36, calor: 29.28, o: 29.74, esquenta: 30.14, dentro: 31.08, cresce: 31.68, fora: 32.5, fria: 33.08,
  esticada: 33.88, feito: 34.6, calca: 35.36, agachar: 36.44, rasga: 37.04, fora2: 37.98, uns: 38.46, quarenta: 38.56,
  faces: 40.28, abre: 41.54, no: 42.28, fino2: 42.64, atravessa: 43.5, segundos: 44.44, cresce2: 45.54, junto: 46.28,
  no2: 46.76, grosso: 46.84, minuto: 48.14, dona2: 48.7, reabriu: 49.08, seguinte: 49.82, com2: 50.44, comprados: 51.46,
  tonico3: 52.28, os: 52.8, grossos: 53.06, viraram: 53.5, peso: 54.12, porta: 54.46,
};
export const CRECS = [W.crec1, W.crec2, W.crec3];

// ---------------- places ----------------
export const DX = 1000, DX2 = 1012;              // diagram studio
export const COUNTER_Y = 1.0, COUNTER_Z = -4.05; // Cida's counter top and the glasses' row
export const STALL_Y = 1.0, STALL_Z = 4.42;      // Tonico's counter top and glasses' row
export const THICK_T = 1.2, THIN_T = 0.22;       // cut-away wall thickness (drawn)
export const THIN_X0 = DX2 - 1.1, THICK_X0 = DX2 + 0.6; // shot 14 walls (inner faces; chocolate 0.5 m to the left)
export const GLASS3 = [-1.44, -1.22, -1.0];      // the three glasses of the "crec" shot (x)
export const HOOK_X = -1.22;
export const DOOR_HINGE: V3 = [1.4, 0, -4.0];
export const DOOR_W = 1.0;
export const P = {
  cida: [-1.2, 0, -4.85] as V3,          // behind her counter
  cidaOut: [-2.75, 0, -3.15] as V3,      // on the sidewalk (drop / kick)
  tonico: [0.5, 0, 5.15] as V3,          // behind his stall
  queueZ: -2.9,
  guy: [8.0, 0, -1.2] as V3,             // the pants gag
  cida16: [-0.6, 0, 3.55] as V3, tonico16: [0.55, 0, 3.6] as V3,
  cida17: [2.9, 0, -3.2] as V3,
  doorstop: [1.8, 0, -2.9] as V3,
};

// ---------------- shots ----------------
export type Light = "day" | "golden";
export type ShotDef = { id: number; a: number; b: number; light: Light; sunAz?: number; sunEl?: number };
export const SHOTS: ShotDef[] = [
  { id: 1, a: 0, b: 91, light: "day" },          // hook: the thick glass cracks
  { id: 2, a: 91, b: 216, light: "day" },        // 1958, the chocolateria
  { id: 3, a: 216, b: 298, light: "day" },       // Cida proud, the thick glass (meio dedo)
  { id: 4, a: 298, b: 385, light: "day" },       // dropped, kicked: unbreakable
  { id: 5, a: 385, b: 495, light: "day" },       // across the street: Tonico, thin glasses
  { id: 6, a: 495, b: 552, light: "day" },       // the town laughs at him
  { id: 7, a: 552, b: 600, light: "day" },       // inauguration, queue
  { id: 8, a: 600, b: 646, light: "day" },       // chocolate at 90 degrees
  { id: 9, a: 646, b: 754, light: "day" },       // crec, crec, crec
  { id: 10, a: 754, b: 810, light: "day" },      // Tonico's glasses: none cracked
  { id: 11, a: 810, b: 1037, light: "day", sunAz: 150, sunEl: 45 },  // cut-away: heat stays inside, inner grows, outer stretched
  { id: 12, a: 1037, b: 1152, light: "day" },    // the trousers seam
  { id: 13, a: 1152, b: 1267, light: "day", sunAz: 150, sunEl: 45 }, // 40 degrees: the outer face opens
  { id: 14, a: 1267, b: 1460, light: "day", sunAz: 150, sunEl: 45 }, // thin vs thick
  { id: 15, a: 1460, b: 1543, light: "day" },    // next day: thin glasses at Cida's
  { id: 16, a: 1543, b: 1584, light: "day" },    // bought from Tonico
  { id: 17, a: 1584, b: TOTAL, light: "day" },   // the thick glasses hold the door
];
export const XFADE: Record<number, number> = { 7: 8, 11: 10, 12: 8, 13: 8, 15: 10 };
export const FLASH_AT = 91;

export const shotAt = (f: number) => SHOTS.find((s) => f >= s.a && f < s.b) ?? SHOTS[SHOTS.length - 1];
export const layersAt = (f: number): { id: number; alpha: number }[] => {
  for (const s of SHOTS) {
    const x = XFADE[s.id];
    if (x && f >= s.a - x / 2 && f < s.a + x / 2) return [{ id: s.id - 1, alpha: 1 }, { id: s.id, alpha: (f - (s.a - x / 2) + 1) / (x + 1) }];
  }
  return [{ id: shotAt(f).id, alpha: 1 }];
};

// ---------------- story state ----------------
export type GlassKind = "thick" | "thin";
export type GlassState = { kind: GlassKind; x: number; y: number; z: number; level: number; crack: number; pour: number; hot: boolean;
  rx?: number; rz?: number; ry?: number; seed?: number };
const fill = (t: number, t0: number, d = 0.45) => 0.82 * smooth((t - t0) / d);
const crackU = (t: number, t0: number) => easeOut((t - t0 + 0.03) / 0.3) * (t > t0 - 0.03 ? 1 : 0);
const pourOn = (t: number, t0: number, d = 0.45) => (t > t0 - 0.05 && t < t0 + d ? 1 : 0);

/** every glass in shot `id` at time t */
export const glassesAt = (id: number, t: number): GlassState[] => {
  const g: GlassState[] = [];
  const cidaRow = (n: number, from = -1.95) => { for (let i = 0; i < n; i++) g.push({ kind: "thick", x: from + i * 0.48, y: COUNTER_Y, z: COUNTER_Z, level: 0, crack: 0, pour: 0, hot: false, seed: 10 + i }); };
  const stallRow = (lv: number, hot: boolean) => { for (let i = 0; i < 4; i++) g.push({ kind: "thin", x: 0.0 + i * 0.32, y: STALL_Y, z: STALL_Z, level: lv, crack: 0, pour: 0, hot, seed: 20 + i }); };
  switch (id) {
    case 1: g.push({ kind: "thick", x: HOOK_X, y: COUNTER_Y, z: COUNTER_Z, level: fill(t, 0.35, 1.3), crack: crackU(t, 2.42), pour: pourOn(t, 0.35, 1.3), hot: true, seed: 3 }); break;
    case 2: case 3: case 7: cidaRow(5); break;
    case 4: {
      // dropped at 11.2 from her hand, bounces, kicked at chutar
      const td = 11.15, hit = 11.5, P0 = P.cidaOut;
      let x = P0[0] + 0.42, y = 1.12, rz = 0, ry = 0;
      if (t > td) {
        const u = t - td;
        y = Math.max(0, 1.12 - 9.81 * u * u * 0.5 * 0.95);
        if (t > hit) { const v = t - hit; y = Math.max(0, 0.16 * Math.sin(Math.PI * Math.min(1, v / 0.22))) + (v > 0.22 ? Math.max(0, 0.05 * Math.sin(Math.PI * Math.min(1, (v - 0.22) / 0.12))) : 0); }
        rz = t < hit ? -0.9 * u : -0.3;
      }
      if (t > W.chutar - 0.02) { const k = t - (W.chutar - 0.02); x += 3.2 * (1 - Math.exp(-k * 2.2)); rz = -Math.PI / 2; ry = -k * 9; y = 0.055; }
      g.push({ kind: "thick", x, y, z: P0[2] + 0.15, level: 0, crack: 0, pour: 0, hot: false, rz, ry, seed: 4 });
      break;
    }
    case 5: stallRow(t > W.copinho ? fill(t, W.copinho - 0.2) : 0, true); break;
    case 6: stallRow(0.82, true); break;
    case 8: break;
    case 9: GLASS3.forEach((x, i) => g.push({ kind: "thick", x, y: COUNTER_Y, z: COUNTER_Z, level: fill(t, CRECS[i] - 0.5, 0.4), crack: crackU(t, CRECS[i]), pour: pourOn(t, CRECS[i] - 0.5, 0.4), hot: true, seed: 30 + i })); break;
    case 10: stallRow(0.82, true); break;
    case 15: for (let i = 0; i < 5; i++) g.push({ kind: "thin", x: -1.95 + i * 0.48, y: COUNTER_Y, z: COUNTER_Z, level: 0.82, crack: 0, pour: 0, hot: true, seed: 40 + i }); break;
    case 16: for (let i = 0; i < 3; i++) g.push({ kind: "thin", x: -0.05 + i * 0.32, y: STALL_Y, z: STALL_Z, level: 0, crack: 0, pour: 0, hot: false, seed: 50 + i }); break;
    case 17: g.push({ kind: "thick", x: P.doorstop[0], y: 0, z: P.doorstop[2], level: 0, crack: 0, pour: 0, hot: false, seed: 6 }); break;
  }
  return g;
};
/** chocolate leaking from a cracked glass (0..1 puddle size) */
export const leakAt = (crack: number, t: number, t0: number) => (crack > 0.6 ? smooth((t - t0 - 0.15) / 0.9) : 0);
export const doorAngle = (id: number) => (id === 17 ? 1.25 : id === 2 || id === 7 ? 1.0 : 0);

/** cut-away walls: heat 0..1 at fraction s (0 = inner face, 1 = outer) */
export type Wall = { x0: number; T: number; heat: (s: number) => number; crack: number; grow: number };
export const wallsAt = (id: number, t: number): Wall[] => {
  const front = (t0: number, t1: number, reach: number) => reach * smooth((t - t0) / (t1 - t0));
  const prof = (fr: number) => (s: number) => clamp01((fr - s) / 0.12 + 0.5);
  if (id === 11) {
    const fr = front(W.o - 0.1, W.cresce + 0.1, 0.42);
    return [{ x0: DX - THICK_T / 2, T: THICK_T, heat: prof(fr), crack: 0, grow: smooth((t - W.dentro) / 0.8) }];
  }
  if (id === 13) {
    return [{ x0: DX - THICK_T / 2, T: THICK_T, heat: prof(0.42), crack: easeOut((t - W.abre + 0.05) / 0.45) * (t > W.abre - 0.05 ? 1 : 0), grow: 1 }];
  }
  if (id === 14) {
    const thin = front(W.atravessa - 0.2, W.segundos + 0.2, 1.25), thick = front(W.no - 0.2, 48.4, 0.5);
    return [
      { x0: THIN_X0, T: THIN_T, heat: prof(thin), crack: 0, grow: smooth((t - W.cresce2 + 0.6) / 0.8) },
      { x0: THICK_X0, T: THICK_T, heat: prof(thick), crack: 0, grow: smooth((t - W.no2) / 1.2) },
    ];
  }
  return [];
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

const gy = COUNTER_Y + 0.09;
const CAMS: Record<number, Key[]> = {
  1: [{ f: 0, s: (f) => push([HOOK_X + 0.2, gy + 0.1, COUNTER_Z + 0.72], [HOOK_X, gy + 0.02, COUNTER_Z], f, 0, 0.0028, { fov: 34, roll: 0.03 }) }],
  2: [
    { f: 91, s: (f) => zoom([-9.5, 6.2, 1.8], [-0.5, 2.4, -4], 46, f, 91, 0.0015) },
    { f: F(5.4), dur: 40, s: (f) => zoom([-2.6, 2.0, 3.6], [-0.5, 2.3, -4], 44, f, F(5.4), 0.0015) },
  ],
  3: [
    { f: 216, s: (f) => push([-0.6, 1.55, -1.0], [-1.1, 1.35, -4.6], f, 216, 0.0022, { fov: 38 }) },
    { f: F(8.1), cut: true, s: (f) => push([-1.3, COUNTER_Y + 0.42, COUNTER_Z + 0.28], [-1.47, COUNTER_Y + 0.12, COUNTER_Z], f, F(8.1), 0.003, { fov: 36, roll: -0.03 }) },
  ],
  4: [{ f: 298, s: (f) => push([-1.2, 0.42, -0.4], [-2.3, 0.55, -3.1], f, 298, 0.0015, { fov: 42, roll: 0.02 }) },
    { f: F(12.2), dur: 14, s: (f) => push([-0.4, 0.35, -0.9], [-1.0, 0.25, -3.0], f, F(12.2), 0.001, { fov: 44, roll: -0.02 }) }],
  5: [
    { f: 385, s: (f) => push([-1.2, 1.6, 0.2], [-1.2, 1.5, -4], f, 385, 0.001, { fov: 42 }) },
    { f: 390, dur: 20, s: (f) => push([0.6, 1.62, 1.4], [0.5, 1.35, 4.6], f, 410, 0.0018, { fov: 40, roll: 0.02 }) },
    { f: F(15.2), dur: 18, s: (f) => push([0.72, 1.3, 3.7], [0.5, 1.1, STALL_Z], f, F(15.2), 0.002, { fov: 36 }) },
  ],
  6: [{ f: 495, s: (f) => push([0.7, 1.55, 3.9], [0.4, 1.4, -0.5], f, 495, 0.002, { fov: 42, roll: -0.03 }) }],
  7: [{ f: 548, s: (f) => zoom([5.6, 2.4, 3.8], [-0.4, 1.5, -3.4], 44, f, 548, 0.002) }],
  8: [{ f: 600, s: (f) => push([0.55, COUNTER_Y + 0.8, COUNTER_Z + 1.25], [0.2, COUNTER_Y + 0.25, COUNTER_Z], f, 600, 0.003, { fov: 38 }) }],
  9: [
    { f: 646, s: (f) => push([-1.2, COUNTER_Y + 0.4, COUNTER_Z + 1.5], [-1.22, COUNTER_Y + 0.2, COUNTER_Z], f, 646, 0.002, { fov: 40 }) },
    { f: F(W.segundo - 0.15), cut: true, s: (f) => push([-1.05, COUNTER_Y + 0.25, COUNTER_Z + 0.62], [-1.22, COUNTER_Y + 0.1, COUNTER_Z], f, F(W.segundo), 0.0025, { fov: 38, roll: -0.03 }) },
    { f: F(W.terceiro - 0.15), cut: true, s: (f) => push([-0.9, COUNTER_Y + 0.15, COUNTER_Z + 0.4], [-1.0, COUNTER_Y + 0.09, COUNTER_Z], f, F(W.terceiro), 0.003, { fov: 36, roll: 0.04 }) },
  ],
  10: [{ f: 754, s: (f) => push([0.6, 1.5, 2.6], [0.5, 1.22, 4.7], f, 754, 0.002, { fov: 40, roll: 0.02 }) }],
  11: [
    { f: 805, s: (f) => zoom([DX - 0.35, 1.6, 8.6], [DX - 0.35, 1.55, 0], 40, f, 805, 0.0012) },
    { f: F(W.fora - 0.1), dur: 26, s: (f) => zoom([DX + 1.1, 1.6, 6.4], [DX + 0.55, 1.5, 0], 40, f, F(W.fora), 0.0015) },
  ],
  12: [{ f: 1033, s: (f) => push([P.guy[0] + 0.3, 1.0, P.guy[2] + 3.3], [P.guy[0], 0.95, P.guy[2]], f, 1033, 0.0022, { fov: 40 }) }],
  13: [
    { f: 1148, s: (f) => zoom([DX - 0.2, 1.6, 8.4], [DX - 0.2, 1.55, 0], 40, f, 1148, 0.0012) },
    { f: F(W.abre - 0.4), dur: 16, s: (f) => zoom([DX + 0.75, 1.55, 4.8], [DX + 0.55, 1.5, 0], 40, f, F(W.abre), 0.002, { roll: 0.03 }) },
  ],
  14: [
    { f: 1267, s: (f) => zoom([THIN_X0 - 0.1, 1.85, 5.8], [THIN_X0 - 0.1, 1.8, 0], 40, f, 1267, 0.0015) },
    { f: F(W.no2 - 0.25), dur: 26, s: (f) => zoom([DX2 + 0.2, 1.85, 9.6], [DX2 + 0.2, 1.8, 0], 40, f, F(W.no2), 0.0012) },
  ],
  15: [{ f: 1455, s: (f) => push([-0.9, 1.6, -1.6], [-1.15, 1.3, -4.5], f, 1455, 0.002, { fov: 40 }) }],
  16: [{ f: 1543, s: (f) => push([0.0, 1.5, -0.6], [0.0, 1.25, 3.6], f, 1543, 0.003, { fov: 40, roll: -0.02 }) }],
  17: [
    { f: 1584, s: (f) => push([P.doorstop[0] + 0.35, 0.22, P.doorstop[2] + 0.75], [P.doorstop[0], 0.12, P.doorstop[2]], f, 1584, 0.002, { fov: 38 }) },
    { f: F(W.peso - 0.25), dur: 36, s: (f) => push([1.2, 1.3, 2.6], [2.0, 1.0, -3.4], f, F(W.peso), 0.0012, { fov: 44 }) },
  ],
};

// impact kicks: offset flips sign every frame, dies in 7 frames
const KICKS: [number, number][] = [
  [2.44, 0.5], [11.5, 0.5], [W.chutar, 0.4], ...CRECS.map((t, i) => [t, 0.5 + 0.25 * i] as [number, number]),
  [W.rasga, 0.6], [W.abre, 0.7],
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
  { f: 0, cInf: 16 },
  { f: 91, cInf: 0 },
  { f: F(5.4), dur: 40, cInf: 6 },
  { f: 216, cInf: 11 },
  { f: F(8.1), cInf: 16 },
  { f: 298, cInf: 12 },
  { f: 385, cInf: 10 },
  { f: F(15.2), cInf: 14 },
  { f: 495, cInf: 10 },
  { f: 552, cInf: 5 },
  { f: 600, cInf: 15 },
  { f: 646, cInf: 13 },
  { f: F(W.segundo - 0.15), cInf: 16 },
  { f: 754, cInf: 11 },
  { f: 810, cInf: 0 },
  { f: 1037, cInf: 10 },
  { f: 1152, cInf: 0 },
  { f: 1460, cInf: 11 },
  { f: 1543, cInf: 12 },
  { f: 1584, cInf: 16 },
  { f: F(W.peso - 0.25), dur: 36, cInf: 9 },
];
export const dofAt = (f: number) => {
  let i = 0; while (i + 1 < DOF.length && f >= DOF[i + 1].f) i++;
  const d = DOF[i], p = DOF[Math.max(0, i - 1)];
  const k = d.dur ? Math.min(1, (f - d.f) / d.dur) : 1;
  return { cInf: p.cInf + (d.cInf - p.cInf) * k, focus: d.focus };
};
