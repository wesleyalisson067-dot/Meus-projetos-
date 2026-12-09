// "O mágico de dez reais": the shot plan, the word times and every timed motion (the balloons, the hair strands,
// the charges of the diagrams), plus the camera and the lens. Times in seconds from voice/words.json.
export const FPS = 30;
export const TOTAL = 1680;
export type V3 = [number, number, number];

export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };
export const easeOut = (u: number) => 1 - (1 - clamp01(u)) ** 3;
export const ramp = (t: number, a: number, d: number) => smooth((t - a) / d);
export const lerp = (a: number, b: number, k: number) => a + (b - a) * k;

// ---------------- word times ----------------
export const W = {
  fazia: 2.1, cabelo: 2.52, levantar: 2.84, encostar: 3.68, era: 4.36, tonho: 4.75, dez: 5.18, festa: 5.9, luiza: 6.98,
  chamou: 7.48, vovo: 7.82, jair: 8.0, sete: 8.7, fios: 9.1, esfregou: 10.04, balao: 10.5, cabeca: 11.02, e: 11.9,
  subiram: 12.64, atras: 13.2, balao2: 13.62, criancas: 14.3, gritaram: 14.54, ai: 15.54, grudou: 15.7, parede: 16.34,
  sem: 16.88, cola: 17.12, tio2: 17.68, ganhou: 18.12, doze: 18.6, ate: 19.68, praia: 20.42, nem: 20.96, fio: 21.52,
  sabe: 22.04, quando: 22.68, esfrega: 23.06, rouba: 23.98, eletrons: 24.32, balao3: 25.56, negativo: 25.94, cada: 26.88,
  positivo: 27.66, carga: 28.48, empurra: 29.26, afastam: 30.36, pe: 31.36, carga2: 31.78, puxa: 32.68, correm: 33.46,
  balao4: 34.04, parede2: 34.68, empurra2: 35.32, negativas: 36.06, longe: 36.72, gruda: 37.44, mas: 38.52, praia2: 38.78,
  umido: 39.61, leva: 39.84, embora: 40.32, truque: 41.14, gregos: 42.4, faziam: 43.3, ambar: 44.08, ambar2: 44.66,
  elektron: 45.78, dai: 46.66, eletricidade: 47.5, vovo2: 48.72, pediu: 49.38, ficar: 50.52, balao5: 51.08, fazia2: 51.52,
  trinta: 51.78, cabelo4: 52.72, pe2: 53.72,
};

// ---------------- places ----------------
export const DX = 1000, DX2 = 1040, DX3 = 1080, DX4 = 1120; // beach, diagram (head), diagram (wall), ancient Greece
export const WALL_Z = -4.5;              // back wall of the house in the backyard
export const P = {
  kid1: [0.2, 0, -2.2] as V3, tonho1: [0.78, 0, -2.75] as V3,
  tonho2: [-0.95, 0, -2.3] as V3, sign: [-1.85, 0, -2.6] as V3,
  jair3: [0.6, 0, -1.2] as V3, luiza3: [-0.35, 0, -2.0] as V3, tonho3: [-1.1, 0, -3.3] as V3,
  jair: [0.0, 0, -2.0] as V3, tonho: [0.62, 0, -2.75] as V3,
  tonho7: [-0.45, 0, -3.5] as V3, tonho8: [0.62, 0, -2.4] as V3,
  jairG: [DX2, 0, -1.5] as V3,     // the giant Jair of the diagram
  grego: [DX4, 0, -1.8] as V3, pedestal: [DX4 + 0.5, 0, -1.55] as V3,
};
export const GIANT = 2.4;
/** head of a standing stout card at scale s: centre y and the crown y (m) */
export const headC = (s = 1) => 1.42 * s, crownY = (s = 1) => 1.66 * s;
export const KID = 0.82; // kids' card scale

// ---------------- shots ----------------
export type Light = "day" | "golden";
export type ShotDef = { id: number; a: number; b: number; light: Light; sunAz?: number; sunEl?: number };
export const SHOTS: ShotDef[] = [
  { id: 1, a: 0, b: 130, light: "day", sunAz: 140, sunEl: 50 },             // hook: the magician lifts a kid's hair with a balloon
  { id: 2, a: 130, b: 195, light: "day", sunAz: 140, sunEl: 50 },           // tio Tonho, R$ 10 sign
  { id: 3, a: 195, b: 255, light: "day", sunAz: 140, sunEl: 50 },           // Luiza's party, grandpa Jair is called
  { id: 4, a: 255, b: 300, light: "day", sunAz: 140, sunEl: 50 },           // seven hairs
  { id: 5, a: 300, b: 423, light: "day", sunAz: 140, sunEl: 50 },           // rubs the balloon, the hairs rise and follow
  { id: 6, a: 423, b: 462, light: "day", sunAz: 140, sunEl: 50 },           // the kids scream
  { id: 7, a: 462, b: 528, light: "day", sunAz: 140, sunEl: 50 },           // the balloon stuck on the wall, no glue
  { id: 8, a: 528, b: 588, light: "day", sunAz: 140, sunEl: 50 },           // twelve more parties
  { id: 9, a: 588, b: 660, light: "day", sunAz: 120, sunEl: 55 },    // the beach: not a single hair
  { id: 10, a: 660, b: 852, light: "day", sunAz: 150, sunEl: 50 },   // diagram: electrons jump to the balloon
  { id: 11, a: 852, b: 951, light: "day", sunAz: 150, sunEl: 50 },   // like charges push: the hairs fan out
  { id: 12, a: 951, b: 1035, light: "day", sunAz: 150, sunEl: 50 },  // opposite charges pull: they run to the balloon
  { id: 13, a: 1035, b: 1152, light: "day", sunAz: 150, sunEl: 50 }, // the wall
  { id: 14, a: 1152, b: 1227, light: "day", sunAz: 150, sunEl: 50 }, // humid air takes the charge away
  { id: 15, a: 1227, b: 1335, light: "day", sunAz: 140, sunEl: 40 }, // ancient Greece: amber
  { id: 16, a: 1335, b: 1455, light: "day", sunAz: 140, sunEl: 40 }, // elektron -> eletricidade
  { id: 17, a: 1455, b: TOTAL, light: "day", sunAz: 140, sunEl: 50 },       // grandpa keeps the balloon
];
export const XFADE: Record<number, number> = { 9: 10, 10: 10, 13: 8, 14: 8, 15: 10, 17: 10 };
export const FLASH_AT = 130;

export const shotAt = (f: number) => SHOTS.find((s) => f >= s.a && f < s.b) ?? SHOTS[SHOTS.length - 1];
export const layersAt = (f: number): { id: number; alpha: number }[] => {
  for (const s of SHOTS) {
    const x = XFADE[s.id];
    if (x && f >= s.a - x / 2 && f < s.a + x / 2) return [{ id: s.id - 1, alpha: 1 }, { id: s.id, alpha: (f - (s.a - x / 2) + 1) / (x + 1) }];
  }
  return [{ id: shotAt(f).id, alpha: 1 }];
};

// ---------------- balloons ----------------
export type Balloon = { p: V3; r: number; col: string; string?: number; squash?: number };
const RED = "#e2453c", BLUE = "#3f8fe0", YEL = "#f2c94a";
/** rubbing: back and forth over the crown */
const rub = (t: number, a: number, b: number, x0: number, amp: number) => (t > a && t < b ? x0 + amp * Math.sin((t - a) * Math.PI * 2 * 2.6) : x0);
export const balloonsAt = (id: number, t: number): Balloon[] => {
  switch (id) {
    case 1: { // over the kid's head, rising slowly; the hair follows
      const k = ramp(t, W.levantar - 0.5, 1.2);
      return [{ p: [P.kid1[0] + 0.05, crownY(KID) + 0.2 + 0.25 * k, P.kid1[2] + 0.05], r: 0.17, col: RED }];
    }
    case 2: return [{ p: [P.tonho2[0] + 0.32, 1.95 + 0.03 * Math.sin(t * 2), P.tonho2[2] + 0.08], r: 0.16, col: RED, string: 0.5 }];
    case 3: return [{ p: [P.tonho3[0] + 0.3, 1.9, P.tonho3[2] + 0.05], r: 0.16, col: RED, string: 0.45 }];
    case 5: case 9: {
      const base = id === 9 ? DX : 0, J = P.jair, a = id === 9 ? W.ate + 0.1 : W.esfregou - 0.05, b = id === 9 ? W.nem - 0.3 : W.e - 0.2;
      const lift = ramp(t, b, 0.35), drift = id === 5 ? ramp(t, W.atras - 0.3, 0.8) : 0;
      const x = rub(t, a, b, J[0] + 0.02, 0.12) + 0.32 * drift + base;
      const y = lerp(crownY() + 0.13, crownY() + 0.42, lift) + 0.03 * Math.abs(Math.sin((t - a) * Math.PI * 2 * 2.6)) * (1 - lift);
      return [{ p: [x, y, J[2] + 0.06], r: 0.17, col: RED, squash: t > a && t < b ? 0.06 : 0 }];
    }
    case 7: { // to the wall: Tonho presses it, lets go, it stays
      const k = ramp(t, W.grudou - 0.2, 0.45);
      return [{ p: [lerp(0.0, 0.2, k), lerp(1.55, 1.85, k), lerp(-3.2, WALL_Z + 0.18, k)], r: 0.17, col: RED }];
    }
    case 8: return [{ p: [0.2, 1.85, WALL_Z + 0.18], r: 0.17, col: RED }, { p: [0.95, 2.1, P.tonho8[2] + 0.1], r: 0.15, col: BLUE, string: 0.6 }];
    case 10: case 11: case 12: {
      const J = P.jairG, cy = crownY(GIANT);
      if (id === 10) {
        const lift = ramp(t, 24.95, 0.5);
        const x = rub(t, W.quando - 0.1, 24.95, J[0] + 0.05, 0.3);
        return [{ p: [lerp(x, J[0] + 1.25, lift), lerp(cy + 0.32, cy + 0.6, lift), J[2] + 0.15], r: 0.42, col: RED, squash: t < 24.95 ? 0.06 : 0 }];
      }
      if (id === 11) return [{ p: [J[0] + 2.6, cy + 0.6, J[2]], r: 0.42, col: RED }]; // out of the way (off frame)
      const k = ramp(t, W.carga2 - 0.1, 0.9);
      return [{ p: [lerp(J[0] + 2.4, J[0] + 1.05, k), cy + 0.62, J[2] + 0.1], r: 0.42, col: RED }];
    }
    case 13: {
      const k = ramp(t, W.parede2, W.gruda - W.parede2);
      return [{ p: [DX3 + 0.15, 1.75, lerp(1.6, -0.75 + 0.42, k * k)], r: 0.42, col: RED }];
    }
    case 14: return [{ p: [DX2 + 0.0, 2.1 + 0.04 * Math.sin(t * 2), -1.0], r: 0.5, col: RED }];
    case 17: { // stuck on grandpa's head, he walks
      const J = jairWalk(t);
      return [{ p: [J[0] + 0.02, crownY() + 0.25 + 0.012 * Math.sin(t * 9), J[2] + 0.04], r: 0.17, col: RED },
        { p: [1.9, 2.0, -3.6], r: 0.15, col: YEL, string: 0.5 }, { p: [2.15, 2.15, -3.7], r: 0.15, col: BLUE, string: 0.6 }];
    }
  }
  return [];
};
/** grandpa's position in the last shot (walks toward the camera, then stops) */
export const jairWalk = (t: number): V3 => {
  const k = smooth((t - 48.6) / 2.6);
  return [lerp(-0.2, 0.15, k), 0, lerp(-3.4, -1.75, k)];
};
export const jairWalking = (t: number) => t > 48.6 && t < 51.1;

// ---------------- hair strands (lift 0 flat .. 1 up, fan, extra lean added by the cast toward the balloon) ----------------
export type Hair = { lift: number; fan: number; follow: number };
export const hairAt = (id: number, t: number): Hair => {
  switch (id) {
    case 1: return { lift: ramp(t, W.levantar - 0.45, 0.6), fan: 0.35, follow: 0.7 };
    case 4: return { lift: 0, fan: 0, follow: 0 };
    case 5: return { lift: ramp(t, W.e + 0.05, 0.55) * (t < W.esfregou ? 0 : 1) + (t > W.esfregou && t < W.e ? 0.25 + 0.15 * Math.sin(t * 30) : 0), fan: 0.3, follow: ramp(t, W.e + 0.3, 0.4) };
    case 6: case 7: return { lift: 1, fan: 0.4, follow: 0 };
    case 9: return { lift: t > W.ate && t < W.nem - 0.3 ? 0.18 + 0.08 * Math.sin(t * 25) : 0.06, fan: 0, follow: 0 };
    case 10: return { lift: t < W.quando ? 0 : ramp(t, 24.95, 0.5), fan: 0.35, follow: ramp(t, 24.95, 0.5) };
    case 11: return { lift: 1, fan: 0.15 + 0.85 * ramp(t, W.empurra - 0.1, 1.2), follow: 0 };
    case 12: return { lift: 1, fan: lerp(1, 0.2, ramp(t, W.puxa - 0.2, 0.7)), follow: ramp(t, W.puxa - 0.25, 0.8) };
    case 17: return { lift: 1, fan: 0.3, follow: 1 };
  }
  return { lift: 0, fan: 0, follow: 0 };
};

// ---------------- the diagram charges ----------------
/** electrons flying from the head to the balloon while rubbing (shot 10): count of those that already arrived */
export const ELEC_N = 9;
export const elecAt = (i: number, t: number) => {
  const t0 = W.esfrega - 0.2 + i * 0.2, d = 0.5;
  return clamp01((t - t0) / d);
};
/** wall charges (shot 13): how far the negatives near the balloon are pushed (0..1) */
export const wallPush = (t: number) => ramp(t, W.empurra2 - 0.2, W.longe - W.empurra2 + 0.4);
/** humid air (shot 14): drops that carry the electrons away; k = 0 arriving .. 1 gone */
export const DROP_N = 8;
export const dropAt = (i: number, t: number) => clamp01((t - (W.umido - 0.6 + i * 0.12)) / 1.3);

// ---------------- Greece ----------------
/** the amber: rubbed on the cloak (41.2-42.9), then held over the feathers; feathers rise at `faziam` */
export const amberAt = (t: number): V3 => {
  const g = P.grego;
  const rubbing = t > W.truque && t < 42.9;
  const k = ramp(t, 42.9, 0.4);
  const x = lerp(g[0] + 0.12 + (rubbing ? 0.08 * Math.sin((t - W.truque) * Math.PI * 2 * 2.4) : 0), P.pedestal[0] - 0.02, k);
  const y = lerp(1.05, 1.32, k);
  return [x, y, lerp(g[2] + 0.15, P.pedestal[2] + 0.05, k)];
};
export const featherAt = (i: number, t: number) => ramp(t, W.faziam - 0.1 + i * 0.18, 0.45);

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
const GC = crownY(GIANT);

const CAMS: Record<number, Key[]> = {
  1: [{ f: 0, s: (f) => push([0.55, 1.3, 0.9], [0.45, 1.2, -2.4], f, 0, 0.0025, { fov: 40, roll: 0.02 }) }],
  2: [{ f: 130, s: (f) => push([-1.3, 1.45, 2.0], [-1.45, 1.3, -2.5], f, 130, 0.003, { fov: 40 }) }],
  3: [{ f: 195, s: (f) => zoom([0.4, 1.7, 3.4], [0.0, 1.15, -2.2], 42, f, 195, 0.002) }],
  4: [{ f: 255, s: (f) => push([0.62, 1.68, 0.15], [0.6, 1.58, -1.2], f, 255, 0.004, { fov: 38 }) }],
  5: [
    { f: 300, s: (f) => push([0.3, 1.7, 1.3], [0.2, 1.55, -2.2], f, 300, 0.0022, { fov: 40 }) },
    { f: F(W.e - 0.3), dur: 20, s: (f) => push([0.35, 1.85, 0.75], [0.25, 1.78, -2.2], f, F(W.e), 0.002, { fov: 40, roll: -0.02 }) },
  ],
  6: [{ f: 423, s: (f) => zoom([0.2, 1.05, 1.6], [0.0, 0.9, -2.2], 40, f, 423, 0.004, { roll: 0.03 }) }],
  7: [{ f: 462, s: (f) => push([0.15, 1.6, -0.4], [-0.35, 1.55, -4.2], f, 462, 0.003, { fov: 40 }) }],
  8: [{ f: 528, s: (f) => push([0.45, 1.5, 1.1], [0.38, 1.45, -2.6], f, 528, 0.003, { fov: 40, roll: 0.02 }) }],
  9: [{ f: 583, s: (f) => zoom([DX + 0.35, 1.7, 1.5], [DX + 0.15, 1.45, -2.3], 40, f, 583, 0.0025) }],
  10: [
    { f: 655, s: (f) => zoom([DX2 + 0.35, GC - 0.1, 3.4], [DX2 + 0.25, GC - 0.35, -1.5], 40, f, 655, 0.0015) },
    { f: F(W.balao3 - 0.3), dur: 24, s: (f) => zoom([DX2 + 0.75, GC + 0.15, 3.6], [DX2 + 0.65, GC - 0.05, -1.5], 40, f, F(W.balao3), 0.0015) },
  ],
  11: [{ f: 852, s: (f) => push([DX2 + 0.05, GC + 0.35, 2.6], [DX2, GC + 0.25, -1.5], f, 852, 0.002, { fov: 40, roll: 0.02 }) }],
  12: [{ f: 951, s: (f) => zoom([DX2 + 0.8, GC + 0.25, 3.6], [DX2 + 0.75, GC + 0.15, -1.5], 40, f, 951, 0.0015) }],
  13: [{ f: 1031, s: (f) => zoom([DX3 + 1.5, 2.05, 3.9], [DX3 + 0.05, 1.7, -0.8], 40, f, 1031, 0.0015) }],
  14: [{ f: 1148, s: (f) => push([DX2 + 0.1, 2.15, 2.6], [DX2, 2.05, -1.0], f, 1148, 0.0025, { fov: 40 }) }],
  15: [{ f: 1222, s: (f) => zoom([DX4 + 0.5, 1.4, 1.8], [DX4 + 0.3, 1.25, -1.8], 40, f, 1222, 0.0018) }],
  16: [{ f: 1335, s: (f) => push([DX4 + 0.62, 1.4, -0.55], [DX4 + 0.48, 1.3, -1.6], f, 1335, 0.003, { fov: 38, roll: -0.02 }) }],
  17: [
    { f: 1450, s: (f) => zoom([0.15, 1.55, 2.4], [0.0, 1.35, -2.6], 40, f, 1450, 0.0015) },
    { f: F(W.fazia2 - 0.4), dur: 30, s: (f) => push([0.2, 1.8, 0.2], [0.15, 1.72, -1.75], f, F(W.fazia2), 0.002, { fov: 40, roll: 0.02 }) },
  ],
};

const KICKS: [number, number][] = [[W.subiram, 0.5], [W.gritaram, 0.6], [W.gruda, 0.4]];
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
  { f: 130, cInf: 10 },
  { f: 195, cInf: 5 },
  { f: 255, cInf: 14 },
  { f: 300, cInf: 11 },
  { f: 423, cInf: 9 },
  { f: 462, cInf: 10 },
  { f: 528, cInf: 10 },
  { f: 588, cInf: 8 },
  { f: 660, cInf: 4 },
  { f: 852, cInf: 6 },
  { f: 951, cInf: 4 },
  { f: 1035, cInf: 3 },
  { f: 1152, cInf: 6 },
  { f: 1227, cInf: 8 },
  { f: 1335, cInf: 13 },
  { f: 1455, cInf: 8 },
  { f: F(W.fazia2 - 0.4), dur: 30, cInf: 12 },
];
export const dofAt = (f: number) => {
  let i = 0; while (i + 1 < DOF.length && f >= DOF[i + 1].f) i++;
  const d = DOF[i], p = DOF[Math.max(0, i - 1)];
  const k = d.dur ? Math.min(1, (f - d.f) / d.dur) : 1;
  return { cInf: p.cInf + (d.cInf - p.cInf) * k, focus: d.focus };
};
