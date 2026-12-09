// "O ovo que voltou a girar": timeline of the short, timed to voice/words.json (56.1 s), story state per shot
// (spinning eggs, the finger, the diagram egg, the coffee cup) and the camera keys. World layout: the market street
// runs along x at z = 0. Seu Juvenal's stall faces +z (counter top y = 1.0, front edge z = -2.75; eggs spin at
// z = SPIN_Z), the other stalls line both sides. The diagram studio is far east: the big cut-open egg at x = DX,
// the coffee cup at x = DX2.
export const FPS = 30;
export const TOTAL = 1710;
export type V3 = [number, number, number];

export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };
export const easeOut = (u: number) => 1 - (1 - clamp01(u)) ** 3;

// ---------------- word times (s), from voice/words.json ----------------
export const W = {
  quebrar: 1.62, cozido0: 3.1, mil: 4.26, feira: 5.48, seu: 6.82, barato: 8.7, segredo: 9.78, lenha: 10.88,
  misturava: 11.6, crus: 12.42, cesto: 12.88, dona: 13.38, pegou: 13.9, girou: 14.7, riu: 16.06, vai: 16.52, piao: 17.64,
  encostou: 18.26, dedo: 18.8, parou: 19.3, soltou: 20.26, voltou: 21.04, sozinho: 21.96, cru1: 22.66, proximo: 23.8,
  girou2: 24.1, parou2: 24.82, ficou: 25.4, cozido: 26.06, outro: 26.72, voltou3: 26.92, cru2: 27.78, sabe: 28.26,
  dentro: 29.0, clara: 30.1, gema: 30.6, liquidas: 31.04, quando: 31.7, para: 32.14, liquido: 33.04, rodando: 34.24,
  puxa: 34.96, volta: 35.72, igual: 36.3, cafe: 36.44, xicara: 36.86, para2: 37.56, mexer: 37.94, continua: 38.72,
  girando: 39.08, no: 39.68, duro: 40.78, grudado: 41.26, parouC: 42.32, tudo: 43.3, tem: 43.74, gira: 44.76,
  rapido: 45.26, chega: 45.86, pe: 46.5, cru3: 47.0, cambaleia: 47.56, seu2: 48.26, cozinhar: 49.16, inteiro: 50.0,
  frente: 50.6, toda: 51.34, e: 51.92, ganhou: 52.6, duzia: 52.96, graca: 53.38, pra: 53.86, nunca: 54.02, girar: 54.72,
  dele: 55.32,
};

// ---------------- places ----------------
export const DX = 1000, DX2 = 1012;             // diagram studio: big egg, coffee cup
export const COUNTER_Y = 1.0, SPIN_Z = -2.95;   // Juvenal's counter top, the row where eggs spin
export const BASKET: V3 = [-0.62, COUNTER_Y, -3.05];
export const POT: V3 = [0.0, 0, -0.9];
export const P = {
  juvenal: [0.25, 0, -3.75] as V3,     // behind his counter
  zefa: [-0.42, 0, -2.15] as V3,       // in front of the counter (customer side)
  zefa16: [0.75, 0, -1.6] as V3, juvenal16: [-0.15, 0, -1.75] as V3,
  zefa17: [0.95, 0, -2.0] as V3,
};
// big diagram egg: half-length A, half-width B (studio units = metres)
export const EGG_A = 1.0, EGG_B = 0.76, SHELL_T = 0.07, SHELL_H = 0.24;

// ---------------- shots ----------------
export type Light = "day" | "golden";
export type ShotDef = { id: number; a: number; b: number; light: Light; sunAz?: number; sunEl?: number };
export const SHOTS: ShotDef[] = [
  { id: 1, a: 0, b: 126, light: "day" },          // hook: the egg spins, a finger stops it, it spins again
  { id: 2, a: 126, b: 205, light: "day" },        // 1962, the market
  { id: 3, a: 205, b: 291, light: "day" },        // Juvenal, the cheapest boiled egg
  { id: 4, a: 291, b: 402, light: "day" },        // the secret: raw eggs into the basket
  { id: 5, a: 402, b: 467, light: "day" },        // Zefa spins an egg on the counter
  { id: 6, a: 467, b: 543, light: "day" },        // Juvenal laughs: "piao?"
  { id: 7, a: 543, b: 678, light: "day" },        // the finger test: stops, lets go, it spins again by itself
  { id: 8, a: 678, b: 711, light: "day" },        // "Cru"
  { id: 9, a: 711, b: 780, light: "day" },        // the next one stays still
  { id: 10, a: 780, b: 846, light: "day" },       // "Cozido" / the other spins again, "Cru"
  { id: 11, a: 846, b: 1083, light: "day", sunAz: 150, sunEl: 55 },  // diagram: raw egg, liquid keeps turning
  { id: 12, a: 1083, b: 1190, light: "day", sunAz: 150, sunEl: 55 }, // the coffee cup
  { id: 13, a: 1190, b: 1311, light: "day", sunAz: 150, sunEl: 55 }, // diagram: boiled egg, all stops
  { id: 14, a: 1311, b: 1446, light: "day", sunAz: 110, sunEl: 58 },     // the boiled egg stands up, the raw one wobbles
  { id: 15, a: 1446, b: 1554, light: "day" },     // Juvenal boils the whole basket, the market watches
  { id: 16, a: 1554, b: 1614, light: "day" },     // a free dozen for Zefa
  { id: 17, a: 1614, b: TOTAL, light: "day" },    // "PROIBIDO GIRAR OS OVOS"
];
export const XFADE: Record<number, number> = { 11: 10, 12: 8, 13: 8, 14: 8, 15: 8 };
export const FLASH_AT = 126;

export const shotAt = (f: number) => SHOTS.find((s) => f >= s.a && f < s.b) ?? SHOTS[SHOTS.length - 1];
export const layersAt = (f: number): { id: number; alpha: number }[] => {
  for (const s of SHOTS) {
    const x = XFADE[s.id];
    if (x && f >= s.a - x / 2 && f < s.a + x / 2) return [{ id: s.id - 1, alpha: 1 }, { id: s.id, alpha: (f - (s.a - x / 2) + 1) / (x + 1) }];
  }
  return [{ id: shotAt(f).id, alpha: 1 }];
};
export const shotStart = (id: number) => SHOTS[id - 1].a / FPS;

// ---------------- spinning ----------------
/** a spin plan: angular speed (rad/s) as a function of time; the angle is its integral from t0 */
type Speed = (t: number) => number;
const integ = (sp: Speed, t0: number, t: number, a0 = 0) => {
  if (t <= t0) return a0;
  const n = Math.max(1, Math.ceil((t - t0) * 120)), dt = (t - t0) / n;
  let a = a0;
  for (let i = 0; i < n; i++) a += sp(t0 + (i + 0.5) * dt) * dt;
  return a;
};
const ramp = (t: number, a: number, d: number) => smooth((t - a) / d);
/** spin of the finger-test egg: spinning at v0 from `start`, stopped at `stop` (finger), let go at `go`;
 *  raw eggs start again at `again` with a fraction of the speed, boiled ones stay still */
const testSpeed = (start: number, stop: number, go: number, again: number, raw: boolean, v0 = 9): Speed => (t) => {
  if (t < start) return 0;
  const up = ramp(t, start, 0.25);
  if (t < stop - 0.12) return v0 * up * (1 - 0.06 * (t - start));
  if (t < stop) return v0 * up * (1 - 0.06 * (stop - start)) * (1 - ramp(t, stop - 0.12, 0.12));
  if (!raw || t < again) return 0;
  return 0.55 * v0 * ramp(t, again, 0.45) * Math.exp(-0.18 * Math.max(0, t - again - 0.45));
};

export type EggState = { x: number; y: number; z: number; yaw: number; stand: number; roll: number; cooked: boolean; scale?: number };
export type Finger = { x: number; y: number; z: number; down: number; size: number };
const EGG_LIE = 0.028, EGG_LONG = 0.0375;
const lying = (x: number, z: number, yaw: number, cooked: boolean, roll = 0): EggState => ({ x, y: COUNTER_Y + EGG_LIE, z, yaw, stand: 0, roll, cooked });
/** wobble of a slow raw egg (rocks about its long axis) */
const wob = (yaw: number, k: number) => k * Math.sin(yaw * 2 + 0.6);

/** finger-test plans per shot: [egg x, start, stop, go, again, raw, yaw0] */
type Plan = { x: number; z?: number; start: number; stop: number; go: number; again: number; raw: boolean; yaw0: number };
const PLANS: Record<number, Plan[]> = {
  1: [{ x: 0.0, start: -1, stop: 2.4, go: 2.85, again: 3.05, raw: true, yaw0: 0.3 }],
  5: [{ x: 0.0, start: W.girou - 0.12, stop: 99, go: 99, again: 99, raw: true, yaw0: 1.1 }],
  6: [{ x: 0.0, start: W.girou - 0.12, stop: 99, go: 99, again: 99, raw: true, yaw0: 1.1 }],
  7: [{ x: 0.0, start: W.girou - 0.12, stop: W.parou, go: W.soltou + 0.05, again: W.voltou - 0.1, raw: true, yaw0: 1.1 }],
  8: [{ x: 0.0, start: W.girou - 0.12, stop: W.parou, go: W.soltou + 0.05, again: W.voltou - 0.1, raw: true, yaw0: 1.1 }],
  9: [{ x: 0.24, start: 23.75, stop: W.parou2, go: W.parou2 + 0.38, again: 99, raw: false, yaw0: 0.4 }],
  10: [
    { x: 0.24, start: 23.75, stop: W.parou2, go: W.parou2 + 0.38, again: 99, raw: false, yaw0: 0.4 },
    { x: -0.26, start: 25.6, stop: 26.15, go: 26.62, again: W.voltou3 - 0.08, raw: true, yaw0: 2.0 },
  ],
};
const planYaw = (p: Plan, t: number) => integ(testSpeed(p.start, p.stop, p.go, p.again, p.raw), Math.max(p.start, t - 30), t, p.yaw0);
const fingerFor = (p: Plan, t: number): Finger | null => {
  // comes down ~0.35 s before the stop, holds, lifts after `go`
  const d = Math.min(ramp(t, p.stop - 0.4, 0.3), 1 - ramp(t, p.go, 0.28));
  if (d <= 0.001) return null;
  return { x: p.x, y: COUNTER_Y + 2 * EGG_LIE, z: (p.z ?? SPIN_Z), down: d, size: 1 };
};

/** every egg on the counter in shot `id` at time t */
export const eggsAt = (id: number, t: number): EggState[] => {
  const e: EggState[] = [];
  const plans = PLANS[id];
  if (plans) for (const p of plans) {
    const yaw = planYaw(p, t), sp = testSpeed(p.start, p.stop, p.go, p.again, p.raw)(t);
    e.push(lying(p.x, p.z ?? SPIN_Z, yaw, !p.raw, p.raw ? wob(yaw, 0.06 + 0.02 * clamp01(4 - sp)) : 0));
  }
  if (id === 9) e.push(lying(-0.26, SPIN_Z, 2.0, false)); // the third egg waits
  if (id === 10 || id === 9) e.push(lying(0.55, SPIN_Z + 0.05, 0.9, false)); // the first one, put aside
  if (id === 5 && t < W.pegou + 0.3) { /* the egg is still in the basket: drawn by the basket heap */ e.length = 0; }
  if (id === 14) {
    // left: boiled, spun hard from `gira`, rises onto its end at `chega`..`pe`; right: raw, spun at `cru3`, wobbles
    const cs: Speed = (u) => (u < W.gira - 0.25 ? 0 : 26 * ramp(u, W.gira - 0.25, 0.3));
    const yawC = integ(cs, W.gira - 0.3, t, 0.2), st = smooth((t - (W.chega - 0.15)) / 0.75);
    const yc = COUNTER_Y + EGG_LIE + (EGG_LONG - EGG_LIE) * st + 0.004 * Math.sin(st * Math.PI);
    e.push({ x: -0.075, y: yc, z: SPIN_Z, yaw: yawC, stand: st, roll: st > 0.02 && st < 0.98 ? 0.08 * Math.sin(yawC * 0.5) : 0, cooked: true });
    const rs: Speed = (u) => (u < W.cru3 - 0.2 ? 0 : 8 * ramp(u, W.cru3 - 0.2, 0.3) * Math.exp(-0.5 * Math.max(0, u - W.cru3)));
    const yawR = integ(rs, W.cru3 - 0.25, t, 1.4);
    e.push(lying(0.075, SPIN_Z, yawR, false, t > W.cru3 - 0.2 ? wob(yawR, 0.22) + 0.06 * Math.sin(t * 9) : 0));
  }
  return e;
};
export const fingerAt = (id: number, t: number): Finger | null => {
  const plans = PLANS[id];
  if (!plans) return null;
  for (const p of plans) { const f = fingerFor(p, t); if (f) return f; }
  return null;
};
/** angular speed of the egg at x (for the speed lines) */
export const eggSpeed = (id: number, t: number, x: number) => {
  const p = PLANS[id]?.find((q) => Math.abs(q.x - x) < 0.01);
  if (p) return testSpeed(p.start, p.stop, p.go, p.again, p.raw)(t);
  if (id === 14) return x < 0 ? (t < W.gira - 0.25 ? 0 : 26 * ramp(t, W.gira - 0.25, 0.3)) : (t < W.cru3 - 0.2 ? 0 : 8 * ramp(t, W.cru3 - 0.2, 0.3) * Math.exp(-0.5 * Math.max(0, t - W.cru3)));
  return 0;
};

/** raw eggs dropping into the basket (shot 4): [x offset, z offset, drop time] */
export const DROPS: [number, number, number][] = [[0.02, 0.0, W.misturava + 0.05], [-0.06, 0.04, W.misturava + 0.45], [0.07, -0.03, W.crus + 0.05]];
export const dropsAt = (id: number, t: number): V3[] => {
  if (id !== 4) return [];
  const out: V3[] = [];
  for (const [dx, dz, t0] of DROPS) {
    const u = t - t0;
    if (u < -0.5) continue;
    const y0 = BASKET[1] + 0.62, yEnd = BASKET[1] + 0.2;
    const y = u < 0 ? y0 : Math.max(yEnd, y0 - 0.5 * 9.81 * u * u);
    out.push([BASKET[0] + dx, y, BASKET[2] + dz]);
  }
  return out;
};

// ---------------- the diagram egg (shots 11, 13) ----------------
export type DiagState = { cooked: boolean; shell: number; liquid: number; finger: number; labels: number };
/** shell angle and liquid angle (rad) of the big egg; finger 0..1 (pressing the shell) */
export const diagAt = (id: number, t: number): DiagState | null => {
  if (id === 11) {
    const v0 = 1.9, t0 = shotStart(11) - 0.4;
    // shell: turns with the liquid, stopped by the finger at `para`, pulled back after `puxa`
    const shellV: Speed = (u) => (u < W.para - 0.15 ? v0 : u < W.puxa ? v0 * (1 - ramp(u, W.para - 0.15, 0.15)) : 0.75 * v0 * ramp(u, W.puxa + 0.05, 0.7));
    const liqV: Speed = (u) => (u < W.para - 0.15 ? v0 : v0 * (1 - 0.05 * (u - W.para)));
    const finger = Math.min(ramp(t, W.para - 0.45, 0.3), 1 - ramp(t, W.puxa - 0.1, 0.3));
    return { cooked: false, shell: integ(shellV, t0, t), liquid: integ(liqV, t0, t), finger, labels: 1 };
  }
  if (id === 13) {
    const v0 = 1.9, t0 = shotStart(13) - 0.4;
    const V: Speed = (u) => (u < W.parouC - 0.15 ? v0 : v0 * (1 - ramp(u, W.parouC - 0.15, 0.15)));
    const a = integ(V, t0, t);
    const finger = Math.min(ramp(t, W.parouC - 0.45, 0.3), 1 - ramp(t, W.tudo + 0.15, 0.3));
    return { cooked: true, shell: a, liquid: a, finger, labels: 1 };
  }
  return null;
};
/** liquid angular speed (for the arrows' pulse) */
export const liquidOn = (id: number, t: number) => (id === 11 ? 1 : id === 13 ? 1 - ramp(t, W.parouC - 0.15, 0.15) : 0);

// ---------------- the coffee cup (shot 12) ----------------
export type CupState = { coffee: number; spoon: number; lift: number };
export const cupAt = (t: number): CupState => {
  const t0 = shotStart(12) - 0.4;
  const spoonV: Speed = (u) => (u < W.para2 - 0.1 ? 4.2 : 4.2 * (1 - ramp(u, W.para2 - 0.1, 0.2)));
  const coffeeV: Speed = (u) => (u < W.para2 ? 3.6 : 3.6 * Math.exp(-0.12 * (u - W.para2)));
  return { coffee: integ(coffeeV, t0, t), spoon: integ(spoonV, t0, t), lift: ramp(t, W.para2 + 0.05, 0.45) };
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

const cy = COUNTER_Y + 0.03, Z = SPIN_Z;
/** medium over the counter from Juvenal's side: egg at x low in the frame, Zefa's face above it */
const test = (x: number, f: number, f0: number, rate = 0.002, roll = 0): Shot => zoom([x + 0.28, 1.34, Z - 0.68], [x - 0.18, 1.18, -2.4], 50, f, f0, rate * 0.5, { roll });
/** close on the egg at x */
const close = (x: number, f: number, f0: number, rate = 0.0025, roll = 0): Shot => push([x + 0.13, cy + 0.13, Z - 0.44], [x, cy + 0.02, Z], f, f0, rate, { fov: 36, roll });
/** long lens from the street: Zefa at the counter, Juvenal behind it */
const two = (f: number, f0: number): Shot => zoom([0.4, 1.55, 1.7], [-0.1, 1.2, -2.9], 29, f, f0, 0.0022);
const CAMS: Record<number, Key[]> = {
  1: [{ f: 0, s: (f) => test(0, f, 0, 0.0028, 0.03) }],
  2: [{ f: 126, s: (f) => zoom([-6.4, 4.8, 4.9], [0.6, 1.3, -2.4], 46, f, 126, 0.0022) }],
  3: [{ f: 205, s: (f) => push([0.2, 1.45, -0.2], [0.25, 1.4, -3.7], f, 205, 0.0025, { fov: 40, roll: -0.02 }) }],
  4: [
    { f: 291, s: (f) => push([-0.05, 1.5, -1.2], [-0.3, 1.35, -3.5], f, 291, 0.002, { fov: 40 }) },
    { f: F(W.misturava - 0.5), dur: 18, s: (f) => push([-0.48, 1.42, -2.25], [-0.62, 1.16, BASKET[2]], f, F(W.misturava - 0.5), 0.0025, { fov: 38, roll: 0.03 }) },
  ],
  5: [{ f: 402, s: (f) => two(f, 402) }],
  6: [{ f: 467, s: (f) => push([0.75, 1.3, -1.7], [0.22, 1.45, -3.75], f, 467, 0.003, { fov: 38, roll: 0.03 }) }],
  7: [
    { f: 543, s: (f) => test(0, f, 543, 0.002) },
    { f: F(W.voltou - 0.2), dur: 16, s: (f) => close(0, f, F(W.voltou), 0.003, -0.03) },
  ],
  8: [{ f: 678, s: (f) => push([-0.2, 1.48, -3.62], [-0.42, 1.55, -2.15], f, 678, 0.004, { fov: 38, roll: -0.03 }) }],
  9: [{ f: 711, s: (f) => test(0.24, f, 711, 0.0025, 0.02) }],
  10: [
    { f: 780, s: (f) => two(f, 780) },
    { f: F(W.outro - 0.15), cut: true, s: (f) => test(-0.26, f, F(W.outro), 0.0025, -0.02) },
  ],
  11: [
    { f: 841, s: (f) => zoom([DX, 5.2, 3.0], [DX, 0.05, 0.0], 40, f, 841, 0.0012) },
    { f: F(W.quando - 0.2), dur: 26, s: (f) => zoom([DX + 0.25, 4.3, 2.6], [DX, 0.1, -0.15], 40, f, F(W.quando), 0.0012, { roll: 0.02 }) },
  ],
  12: [{ f: 1079, s: (f) => push([DX2 + 0.15, 2.5, 1.7], [DX2, 0.45, 0.0], f, 1079, 0.0016, { fov: 40, roll: 0.02 }) }],
  13: [{ f: 1186, s: (f) => zoom([DX - 0.2, 5.0, 2.9], [DX, 0.05, 0.0], 40, f, 1186, 0.0014, { roll: -0.02 }) }],
  14: [
    { f: 1307, s: (f) => push([0.0, cy + 0.13, Z - 0.78], [0.0, cy + 0.04, Z], f, 1307, 0.002, { fov: 36 }) },
    { f: F(W.cru3 - 0.2), dur: 18, s: (f) => push([0.12, cy + 0.11, Z - 0.62], [0.06, cy + 0.035, Z], f, F(W.cru3), 0.002, { fov: 36, roll: 0.03 }) },
  ],
  15: [{ f: 1442, s: (f) => zoom([1.0, 1.85, 1.9], [0.0, 0.95, -1.0], 46, f, 1442, 0.0022) }],
  16: [{ f: 1554, s: (f) => push([0.6, 1.45, 1.0], [0.3, 1.25, -1.7], f, 1554, 0.003, { fov: 40, roll: 0.02 }) }],
  17: [
    { f: 1614, s: (f) => push([0.9, 1.4, 0.6], [0.3, 1.15, -2.9], f, 1614, 0.0015, { fov: 42 }) },
    { f: F(W.girar - 0.3), dur: 30, s: (f) => push([0.15, 0.98, -0.25], [0.0, 0.66, -2.75], f, F(W.girar), 0.0015, { fov: 40 }) },
  ],
};

// impact kicks: offset flips sign every frame, dies in 7 frames
const KICKS: [number, number][] = [[2.4, 0.35], [W.parou, 0.4], [W.parou2, 0.4], [W.pe, 0.45], [W.para, 0.35], [W.parouC, 0.45]];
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
  { f: 126, cInf: 0 },
  { f: 205, cInf: 11 },
  { f: 291, cInf: 10 },
  { f: F(W.misturava - 0.5), dur: 18, cInf: 14 },
  { f: 402, cInf: 10 },
  { f: 467, cInf: 12 },
  { f: 543, cInf: 16 },
  { f: 678, cInf: 13 },
  { f: 711, cInf: 16 },
  { f: 780, cInf: 10 },
  { f: F(W.outro - 0.15), dur: 18, cInf: 14 },
  { f: 846, cInf: 0 },
  { f: 1311, cInf: 16 },
  { f: 1446, cInf: 7 },
  { f: 1554, cInf: 11 },
  { f: 1614, cInf: 10 },
  { f: F(W.girar - 0.3), dur: 30, cInf: 13 },
];
export const dofAt = (f: number) => {
  let i = 0; while (i + 1 < DOF.length && f >= DOF[i + 1].f) i++;
  const d = DOF[i], p = DOF[Math.max(0, i - 1)];
  const k = d.dur ? Math.min(1, (f - d.f) / d.dur) : 1;
  return { cInf: p.cInf + (d.cInf - p.cInf) * k, focus: d.focus };
};
