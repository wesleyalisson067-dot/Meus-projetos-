// "O fantasma do Edifício Primavera": timeline of the short, timed to voice/words.json (55.0 s), story state per shot
// (the BUMs that shake the building, the tap, the water "train" in the diagram pipe, the pressure gauge, the wave
// running back through a zigzag pipe, the air chamber, the corridor pile-up) and the camera keys.
// World layout: the building is a dollhouse cut-away facing +z: x -3.5..3.5, back wall z = -4, open front z = 0,
// floors at y = 0, 3, 6 (roof 9); bathrooms on the left (x < -1), rooms on the right. The riser pipe runs up the back
// wall at x = RISER_X. The diagram studio is far east: the straight pipe at x = DX, the zigzag pipe at DX2, the
// corridor at DX3.
export const FPS = 30;
export const TOTAL = 1680;
export type V3 = [number, number, number];

export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };
export const easeOut = (u: number) => 1 - (1 - clamp01(u)) ** 3;
export const ramp = (t: number, a: number, d: number) => smooth((t - a) / d);

// ---------------- word times (s), from voice/words.json ----------------
export const W = {
  fantasma: 1.82, pelo: 2.56, jurava: 4.16, mil: 4.78, toda: 6.48, descarga: 7.34, predio: 8.24, pancada: 9.68, bum1: 10.5,
  gato: 11.26, armario: 13.58, dona: 14.04, chamou: 14.58, padre: 15.0, benzeu: 15.74, canos: 16.42, bum2: 16.94,
  ai: 17.58, bento: 18.22, encanador: 18.86, abriu: 19.66, torneira: 20.02, cozinha: 20.42, fechou: 21.18, vez: 21.7,
  bum3: 22.26, fantasma2: 22.94, nenhum: 23.38, isso: 24.02, golpe: 24.28, ariete: 24.62, sabe: 25.18, agua: 26.1,
  trem: 27.78, quando: 27.98, valvula: 28.42, fecha: 28.72, frente: 30.2, para: 30.42, tras: 31.28, continua: 31.5,
  bate: 32.68, igual: 33.4, correndo: 33.92, primeiro: 35.1, para2: 35.32, amassa: 36.58, essa: 37.38, pressao: 38.6,
  dez: 38.94, maior: 39.64, volta: 40.38, mil2: 41.64, hora: 42.6, sacudindo: 43.0, curva: 43.76, seu: 44.42,
  instalou: 44.86, cano: 45.74, ar: 46.68, preso: 46.86, quando2: 47.68, bate2: 48.06, espreme: 48.92, almofada: 49.95,
  nunca: 50.5, bum4: 51.34, e: 51.84, marta: 52.04, ate: 52.64, jura: 53.52, padre2: 54.12,
};
export const BUMS = [W.bum1, W.bum2, W.bum3];

// ---------------- places ----------------
export const DX = 1000, DX2 = 1012, DX3 = 1024;
export const FLOOR_H = 3.0, BACK_Z = -4.0, RISER_X = -1.3, RISER_Z = -3.82, PIPE_R = 0.065;
export const TOILET_X = -2.35, SINK_X = 1.1, TAP_Y = 1.32;
export const fy = (k: number) => k * FLOOR_H; // floor k (0 = ground)
export const P = {
  marta2: [1.3, fy(1), -1.9] as V3, neighbor2: [2.4, fy(1), -2.4] as V3,
  resident4: [-2.0, fy(2), -2.4] as V3,
  marta7: [-1.8, fy(1), -1.6] as V3, padre7: [-2.5, fy(1), -2.7] as V3,
  bento8: [0.6, 0, 1.5] as V3,
  bento9: [0.35, 0, -2.6] as V3,
  bento10: [0.85, 0, -1.7] as V3, marta10: [1.45, 0, -3.3] as V3, padre10: [0.3, 0, -3.5] as V3,
  marta17: [0.9, fy(1), -2.0] as V3, padre17: [1.85, fy(1), -2.3] as V3, bento17: [-2.2, fy(1), -2.5] as V3,
};
export const WARDROBE: V3 = [2.55, fy(2), -3.45]; // floor 3 bedroom; the cat sits on top
export const CAT_Y = fy(2) + 2.05;

// ---------------- shots ----------------
export type Light = "day" | "golden";
export type ShotDef = { id: number; a: number; b: number; light: Light; sunAz?: number; sunEl?: number };
export const SHOTS: ShotDef[] = [
  { id: 1, a: 0, b: 75, light: "golden", sunAz: 150, sunEl: 18 },          // hook: the building at dusk, a ghost at a window
  { id: 2, a: 75, b: 141, light: "day" },           // dona Marta swears it
  { id: 3, a: 141, b: 192, light: "day" },          // 1971, the cut-away building
  { id: 4, a: 192, b: 243, light: "day" },          // someone flushes on the third floor
  { id: 5, a: 243, b: 333, light: "day" },          // the whole building: BUM
  { id: 6, a: 333, b: 420, light: "day" },          // the cat on top of the wardrobe
  { id: 7, a: 420, b: 527, light: "day" },          // the priest blesses the pipes, BUM
  { id: 8, a: 527, b: 585, light: "day" },          // seu Bento, the plumber, arrives
  { id: 9, a: 585, b: 687, light: "day" },          // kitchen tap: opens, shuts at once, BUM
  { id: 10, a: 687, b: 755, light: "day" },         // "golpe de ariete"
  { id: 11, a: 755, b: 1002, light: "day", sunAz: 150, sunEl: 50 },   // diagram: water train, valve shuts, pile-up
  { id: 12, a: 1002, b: 1121, light: "day", sunAz: 150, sunEl: 50 },  // corridor: the first one stops
  { id: 13, a: 1121, b: 1206, light: "day", sunAz: 150, sunEl: 50 },  // gauge: ten times
  { id: 14, a: 1206, b: 1333, light: "day", sunAz: 150, sunEl: 50 },  // the wave runs back, shaking each bend
  { id: 15, a: 1333, b: 1515, light: "day", sunAz: 150, sunEl: 50 },  // the air chamber
  { id: 16, a: 1515, b: 1555, light: "day" },       // no more BUM
  { id: 17, a: 1555, b: TOTAL, light: "day" },      // Marta swears it was the priest
];
export const XFADE: Record<number, number> = { 11: 10, 12: 8, 13: 8, 14: 8, 15: 8, 16: 10 };
export const FLASH_AT = 141;

export const shotAt = (f: number) => SHOTS.find((s) => f >= s.a && f < s.b) ?? SHOTS[SHOTS.length - 1];
export const layersAt = (f: number): { id: number; alpha: number }[] => {
  for (const s of SHOTS) {
    const x = XFADE[s.id];
    if (x && f >= s.a - x / 2 && f < s.a + x / 2) return [{ id: s.id - 1, alpha: 1 }, { id: s.id, alpha: (f - (s.a - x / 2) + 1) / (x + 1) }];
  }
  return [{ id: shotAt(f).id, alpha: 1 }];
};

// ---------------- the building shakes ----------------
/** shake 0..1 signed (flips every frame) after each BUM, dies in ~0.5 s */
export const shakeAt = (t: number) => {
  let a = 0;
  for (const t0 of BUMS) {
    const u = t - t0;
    if (u >= 0 && u < 0.6) a += Math.sin(u * 2 * Math.PI * 11) * Math.exp(-u * 7);
  }
  return a;
};
/** how crooked the picture frames are (each BUM tilts them a bit more) */
export const frameTilt = (t: number, k: number) => BUMS.reduce((s, t0, i) => s + (t > t0 ? (0.06 + 0.03 * i) * (k % 2 ? 1 : -1.2) * easeOut((t - t0) / 0.3) : 0), 0);
/** water coming out of the kitchen tap (0..1) */
export const tapFlow = (t: number) => Math.min(ramp(t, W.abriu + 0.05, 0.25), 1 - ramp(t, W.fechou - 0.04, 0.06));
/** the tap handle angle (rad) */
export const tapHandle = (t: number) => 1.4 * Math.min(ramp(t, W.abriu - 0.1, 0.3), 1 - ramp(t, W.fechou - 0.08, 0.08));

// ---------------- the diagram pipe: water wagons ----------------
export const PIPE_Y = 1.0, PIPE_R2 = 0.4, GATE_X = DX + 2.4, WAG_L = 0.62, WAG_GAP = 0.34, WAG_N = 9, WAG_V = 1.1;
export const STUB_X = DX + 1.75; // air chamber (shot 15)
export type Wagon = { x: number; sx: number };
/** shot 11: the train runs, the gate shuts at `fecha`, the front wagon stops at the gate at `para`, the others keep
 *  coming and hit one after another (the last hit lands on `bate`) */
export const wagonsAt = (t: number): Wagon[] => {
  const tStop = W.para, xFront = GATE_X - WAG_L / 2 - 0.02;
  const x0f = xFront - WAG_V * (tStop - 24.6);
  const hitGap = (W.bate - tStop - 0.1) / (WAG_N - 1); // time between successive hits
  const out: Wagon[] = [];
  for (let i = 0; i < WAG_N; i++) {
    const start = x0f - i * (WAG_L + WAG_GAP);
    const free = start + WAG_V * (t - 24.6);
    const tHit = i === 0 ? tStop : tStop + 0.1 + i * hitGap;
    const packed = xFront - i * WAG_L * 0.86;
    // until it hits, it runs free (the gap closes on the way: speed tuned so the hit is at tHit)
    const xAtHitFree = start + WAG_V * (tHit - 24.6);
    let x: number;
    if (t < tStop || i === 0) x = Math.min(free, xFront);
    else {
      const k = clamp01((t - tStop) / (tHit - tStop));
      const xs = start + WAG_V * (tStop - 24.6);
      x = t < tHit ? xs + (packed - xs) * k : packed;
      void xAtHitFree;
    }
    const u = t - tHit;
    const sx = u >= 0 && u < 0.5 ? 1 - 0.18 * Math.exp(-u * 9) * Math.cos(u * 30) : t >= tHit + 0.5 ? 0.98 : 1;
    out.push({ x, sx: i === 0 && t >= tStop ? Math.min(sx, 1 - 0.1 * (t > W.bate ? 1 : 0)) : sx });
  }
  return out;
};
/** x of the front wagon (camera tracking in shot 11) */
export const frontX = (t: number) => wagonsAt(Math.min(t, W.para))[0].x;
export const hitTimes = () => { const hg = (W.bate - W.para - 0.1) / (WAG_N - 1); return Array.from({ length: WAG_N }, (_, i) => (i === 0 ? W.para : W.para + 0.1 + i * hg)); };
/** shot 15: the flow again; the gate shuts at `quando2`, the train slows on the air cushion, no hits */
export const wagonsCushion = (t: number): Wagon[] => {
  const tS = W.quando2 + 0.1, t0 = 44.0, xEnd = GATE_X - WAG_L / 2 - 0.25;
  const out: Wagon[] = [];
  for (let i = 0; i < WAG_N; i++) {
    const tau = 0.55;
    const dist = t < tS ? WAG_V * (t - t0) : WAG_V * (tS - t0) + WAG_V * tau * (1 - Math.exp(-(t - tS) / tau));
    const base = xEnd - WAG_V * (tS - t0) - WAG_V * tau - i * (WAG_L + WAG_GAP);
    out.push({ x: base + dist, sx: 1 });
  }
  return out;
};
export const gateAt = (id: number, t: number) => (id === 11 ? ramp(t, W.fecha - 0.05, 0.22) : id === 15 ? ramp(t, W.quando2, 0.22) : id === 13 ? 1 : 0);
/** shot 15: the air chamber: appears at `instalou`; water level in it (0..1 of its height) */
export const stubAt = (t: number) => {
  const show = easeOut((t - W.instalou) / 0.35);
  const u = t - (W.bate2 - 0.1);
  const lvl = 0.3 + (u > 0 ? 0.32 * (1 - Math.exp(-u * 3)) + 0.18 * Math.exp(-u * 1.6) * Math.sin(u * 9) : 0);
  return { show, level: lvl };
};
/** gauge needle (0..10 on the dial) in shot 13 */
export const gaugeAt = (t: number) => {
  const u = t - (W.pressao - 0.1);
  if (u < 0) return 1.6;
  return 1.6 + 8.4 * (1 - Math.exp(-u * 4)) + 0.9 * Math.exp(-u * 3) * Math.sin(u * 16) * (u > 0.15 ? 1 : u / 0.15);
};

// ---------------- the zigzag pipe (shot 14) ----------------
export const ZIG: [number, number][] = [[0.95, 0.25], [0.95, 1.2], [-0.95, 1.2], [-0.95, 2.2], [0.95, 2.2], [0.95, 3.2], [-0.95, 3.2], [-0.95, 4.15]];
const zigLen = () => { let L = 0; for (let i = 1; i < ZIG.length; i++) L += Math.hypot(ZIG[i][0] - ZIG[i - 1][0], ZIG[i][1] - ZIG[i - 1][1]); return L; };
export const ZIG_L = zigLen();
/** the wave runs back from the valve (top end) to the start: arc-length position, or -1 when not running */
export const waveS = (t: number) => {
  const a = W.volta - 0.1, b = W.curva + 0.25;
  if (t < a || t > b + 0.3) return -1;
  return ZIG_L * (1 - clamp01((t - a) / (b - a)));
};
export const zigPoint = (s: number): [number, number, number] => { // x, y, segment angle
  let acc = 0;
  for (let i = 1; i < ZIG.length; i++) {
    const [x0, y0] = ZIG[i - 1], [x1, y1] = ZIG[i], L = Math.hypot(x1 - x0, y1 - y0);
    if (s <= acc + L || i === ZIG.length - 1) { const k = clamp01((s - acc) / L); return [x0 + (x1 - x0) * k, y0 + (y1 - y0) * k, Math.atan2(y1 - y0, x1 - x0)]; }
    acc += L;
  }
  return [ZIG[0][0], ZIG[0][1], 0];
};
/** arc length of corner i (1..n-2) */
export const cornerS = (i: number) => { let acc = 0; for (let k = 1; k <= i; k++) acc += Math.hypot(ZIG[k][0] - ZIG[k - 1][0], ZIG[k][1] - ZIG[k - 1][1]); return acc; };
/** time the wave passes corner i */
export const cornerT = (i: number) => { const a = W.volta - 0.1, b = W.curva + 0.25; return a + (1 - cornerS(i) / ZIG_L) * (b - a); };

// ---------------- the corridor (shot 12) ----------------
export const RUN_N = 6, RUN_V = 1.7, RUN_GAP = 1.05;
/** runner i (0 = the first) z position and state; they run toward +z, the first stops at `para2` */
export const runnerAt = (i: number, t: number) => {
  const t0 = 33.3, zFree = 0.9 - i * RUN_GAP + RUN_V * (t - t0) - RUN_V * (W.para2 - t0);
  const zStop = 0.9 - i * 0.36;
  const z = Math.min(zFree, zStop);
  const stopped = zFree >= zStop;
  const tStop = W.para2 + (i * (RUN_GAP - 0.36)) / RUN_V;
  return { z, stopped, tStop };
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
  1: [{ f: 0, s: (f) => push([1.2, 2.0, 15.5], [0.0, 5.4, 0.0], f, 0, 0.0035, { fov: 42 }) }],
  2: [{ f: 75, s: (f) => push([1.6, fy(1) + 1.5, 2.2], [1.7, fy(1) + 1.35, -2.0], f, 75, 0.003, { fov: 40, roll: 0.03 }) }],
  3: [{ f: 141, s: (f) => zoom([0.0, 4.8, 16.5], [0.0, 4.7, -2.0], 40, f, 141, 0.002) }],
  4: [{ f: 192, s: (f) => push([-1.6, fy(2) + 1.45, 1.4], [-2.2, fy(2) + 1.15, -3.0], f, 192, 0.003, { fov: 40 }) }],
  5: [{ f: 243, s: (f) => zoom([-0.4, 4.8, 15.0], [-0.4, 4.7, -2.0], 40, f, 243, 0.0018) }],
  6: [{ f: 333, s: (f) => push([2.0, CAT_Y + 0.15, -0.6], [2.55, CAT_Y + 0.1, -3.45], f, 333, 0.0035, { fov: 38, roll: -0.03 }) }],
  7: [
    { f: 420, s: (f) => push([-1.9, fy(1) + 1.5, 1.6], [-2.2, fy(1) + 1.25, -2.6], f, 420, 0.002, { fov: 40 }) },
    { f: F(W.benzeu - 0.3), dur: 18, s: (f) => push([-2.0, fy(1) + 1.55, 0.6], [-2.1, fy(1) + 1.45, -3.0], f, F(W.benzeu), 0.002, { fov: 40, roll: 0.02 }) },
  ],
  8: [{ f: 527, s: (f) => push([1.2, 1.3, 5.2], [0.4, 1.3, 1.0], f, 527, 0.003, { fov: 40, roll: -0.02 }) }],
  9: [
    { f: 585, s: (f) => push([0.6, 1.65, -0.6], [0.8, 1.3, -3.6], f, 585, 0.002, { fov: 40 }) },
    { f: F(W.fechou - 0.4), dur: 14, s: (f) => push([SINK_X + 0.1, TAP_Y + 0.25, -2.75], [SINK_X - 0.05, TAP_Y - 0.05, -3.7], f, F(W.fechou), 0.003, { fov: 38, roll: 0.03 }) },
  ],
  10: [{ f: 687, s: (f) => push([0.9, 1.55, 1.5], [0.9, 1.4, -2.6], f, 687, 0.003, { fov: 40, roll: -0.02 }) }],
  11: [
    { f: 750, s: (f) => { const xf = frontX(f / FPS); return zoom([xf - 3.7, 2.35, 3.7], [xf - 1.0, 1.0, 0.0], 40, f, 750, 0.0012); } },
    { f: F(W.valvula - 0.3), dur: 24, s: (f) => zoom([GATE_X - 3.4, 2.0, 2.3], [GATE_X - 0.6, 1.1, 0.0], 40, f, F(W.valvula), 0.0015, { roll: 0.02 }) },
    { f: F(W.tras - 0.3), dur: 30, s: (f) => zoom([GATE_X - 7.0, 2.8, 1.9], [GATE_X - 1.7, 0.9, 0.0], 42, f, F(W.tras), 0.0012) },
  ],
  12: [{ f: 998, s: (f) => zoom([DX3 + 0.2, 1.55, 5.6], [DX3, 1.1, -1.0], 42, f, 998, 0.002) }],
  13: [{ f: 1117, s: (f) => push([GATE_X - 0.5, PIPE_Y + 1.0, 2.0], [GATE_X - 0.45, PIPE_Y + 0.8, 0.0], f, 1117, 0.003, { fov: 38 }) }],
  14: [{ f: 1202, s: (f) => zoom([DX2 + 0.1, 2.2, 7.4], [DX2, 2.2, 0.0], 40, f, 1202, 0.0012) }],
  15: [
    { f: 1329, s: (f) => zoom([STUB_X - 0.3, 1.9, 5.4], [STUB_X - 0.1, 1.6, 0.0], 40, f, 1329, 0.0015) },
    { f: F(W.quando2 - 0.4), dur: 24, s: (f) => zoom([STUB_X + 0.05, 2.0, 3.6], [STUB_X, 1.75, 0.0], 40, f, F(W.quando2), 0.0015, { roll: -0.02 }) },
  ],
  16: [{ f: 1510, s: (f) => zoom([0.0, 4.8, 16.0], [0.0, 4.7, -2.0], 40, f, 1510, 0.0016) }],
  17: [{ f: 1555, s: (f) => push([1.4, fy(1) + 1.55, 1.8], [1.35, fy(1) + 1.4, -2.2], f, 1555, 0.0028, { fov: 40, roll: 0.02 }) }],
};

const KICKS: [number, number][] = [[W.bum1, 0.8], [W.bum2, 0.8], [W.bum3, 0.9], [W.bate, 0.6], [W.amassa, 0.4]];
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
  { f: 0, cInf: 4 },
  { f: 75, cInf: 11 },
  { f: 141, cInf: 0 },
  { f: 192, cInf: 11 },
  { f: 243, cInf: 0 },
  { f: 333, cInf: 13 },
  { f: 420, cInf: 10 },
  { f: 527, cInf: 9 },
  { f: 585, cInf: 11 },
  { f: F(W.fechou - 0.4), dur: 14, cInf: 15 },
  { f: 687, cInf: 11 },
  { f: 755, cInf: 0 },
  { f: 1002, cInf: 7 },
  { f: 1121, cInf: 12 },
  { f: 1206, cInf: 0 },
  { f: 1333, cInf: 4 },
  { f: 1515, cInf: 0 },
  { f: 1555, cInf: 11 },
];
export const dofAt = (f: number) => {
  let i = 0; while (i + 1 < DOF.length && f >= DOF[i + 1].f) i++;
  const d = DOF[i], p = DOF[Math.max(0, i - 1)];
  const k = d.dur ? Math.min(1, (f - d.f) / d.dur) : 1;
  return { cInf: p.cInf + (d.cInf - p.cInf) * k, focus: d.focus };
};
