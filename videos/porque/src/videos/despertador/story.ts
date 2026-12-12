// "Por que a gente acorda minutos antes do despertador?": shot plan, failures, camera, lens. The house bedroom at the
// origin (the bed, the nightstand with the digital alarm clock), the studio at DX (the brain with its clock, the sun
// and the routine, the cortisol drop), the sleep lab at DX2 (two beds: the 6 o'clock and the 9 o'clock sleepers).
import { V3, F, ShotDef, Key, Dof, shotTools, camTools, dofTool, push, zoom, orbit, wordTimes, Wd, clamp01 } from "../common/engine";
import { failEnd, FailDef, IconDef } from "../common/Short";
import { HOUSE } from "../common/sets";
import WORDS from "../../../voice/despertador/words.json";

export const words = WORDS as Wd[];
export const W = wordTimes(words);
export const TOTAL = F(52.76 + 0.6);
export const DX = 1000, DX2 = 2000;

const fail = (resume: number, back: number): FailDef => ({ at: resume - 1.45, back });
export const FAILS: FailDef[] = [fail(W.e4, W.mas - 0.1), fail(W.ai, W.mas2 - 0.1)];
export const E1 = failEnd(FAILS[0]), E2 = failEnd(FAILS[1]);
export const ICONS: IconDef[] = [
  { a: E1, b: W.entao, kind: "pause" }, { a: W.entao, b: W.entao + 0.9, kind: "play" }, { a: E2, b: E2 + 0.8, kind: "play" },
];
export const PARTY = W.parabens, CTA = W.comenta;

// ---------------- bedroom ----------------
/** you lying in bed (card laid flat, head on the pillow) */
export const BED_AT: V3 = [HOUSE.bed[0], 0.63, -2.62];
/** the digital alarm clock on the nightstand (screen centre) */
export const CLOCK: V3 = [1.29, 0.71, -3.69];
export const STAND_BY: V3 = [1.95, 0, -2.75];
/** the bird on the window sill (shot 10) */
export const BIRD: V3 = [2.6, 1.58, -4.33];
/** montage (shot 12): asleep at night / awake in the morning, twice */
export const dayPhase = (t: number) => (t >= W.acorda - 0.1 && t < W.mesma - 0.1) || t >= W.hora4 + 0.2;

// ---------------- studio ----------------
export const BRAIN: V3 = [DX + 0.45, 2.0, -2.45];
export const CLK: V3 = [DX + 0.45, 2.05, -1.2];
export const YOU_ST: V3 = [DX - 1.2, 0, -1.0];
export const SUN: V3 = [DX - 1.75, 3.0, -2.6];
export const ROUTINE: V3[] = [[DX - 1.9, 1.35, -1.6], [DX - 1.3, 0.85, -1.6], [DX - 2.2, 0.75, -1.6]];
export const DROP: V3 = [DX + 0.35, 1.55, -1.6];
// ---------------- sleep lab ----------------
export const BEDS: V3[] = [[DX2 - 1.1, 0, -2.2], [DX2 + 1.1, 0, -2.2]];
export const sleeperAt = (i: number): V3 => [BEDS[i][0], 0.63, BEDS[i][2] + 0.73];
export const FLAG: V3 = [DX2, 2.45, -3.7];

/** clock hands (radians clockwise from 12): [hour, minute] */
export const handsAt = (id: number, t: number): [number, number] => {
  const TAU = Math.PI * 2, six = TAU / 2;
  if (id === 4 || id === 5) { const m = (t - E1) * 0.9; return [TAU * (5 / 12) + m / 12, m]; }
  if (id === 6) {
    const k = clamp01((t - W.acerta) / (W.e7 - W.acerta - 0.2)), spin = (1 - k) * (1 - k);
    return [six + spin * 5.5, spin * 31];
  }
  if (id === 11) { const s = clamp01((t - W.cada + 0.2) / 0.6); return [six + s * (t * 4.3 + Math.sin(t * 7) * 1.5), s * (-t * 9 + Math.sin(t * 5) * 2)]; }
  if (id === 13) { const k = clamp01((t - W.e11 - 0.1) / 1.0), spin = (1 - k) * (1 - k); return [six + spin * 4.2, -spin * 18]; }
  return [six, 0];
};
/** cortisol level of each sleeper 0..1 (the lab thermometers) */
export const levelAt = (i: number, t: number) => (i === 0 ? 0.14 + 0.72 * clamp01((t - W.subindo + 0.1) / 0.9) : 0.14);

const NIGHT = { sky: ["#1a2048", "#161c40", "#121838", "#0e1430", "#0a1028"], clouds: false, fog: "#1a2048", dim: 0.62 };
const DAWN = { sky: ["#ffd2a8", "#f8c0a0", "#e8a8a8", "#c898b0", "#9a88b8"], clouds: false, fog: "#ffd2a8", dim: 0.08 };
const MORN = { sky: ["#fff0d8", "#ffe4c0", "#ffd8a8", "#ffcc98", "#ffc088"], clouds: false, fog: "#fff0d8" };
const ST = { sky: ["#fff6ea", "#fbeedd", "#f7e6d0", "#f3dec4", "#efd6b8"], clouds: false, fog: "#fff6ea" };
const LAB = { sky: ["#eef2fa", "#e6ecf6", "#dee6f2", "#d6e0ee", "#cfdaea"], clouds: false, fog: "#eef2fa" };
export const SHOTS: ShotDef[] = [
  { id: 1, a: 0, b: F(W.o), light: "day", sunAz: 150, sunEl: 40, ...NIGHT },                 // bedtime: need to wake up early
  { id: 2, a: F(W.o), b: F(W.mas), light: "day", sunAz: 150, sunEl: 40, ...NIGHT },          // the alarm set to 06:00
  { id: 3, a: F(W.mas), b: F(E1), light: "day", sunAz: 150, sunEl: 40, ...NIGHT },           // eyes open at 05:55
  { id: 4, a: F(E1), b: F(W.esse), light: "day", sunAz: 160, sunEl: 55, ...ST },             // a clock inside your head
  { id: 5, a: F(W.esse), b: F(W.ele), light: "day", sunAz: 160, sunEl: 55, ...ST },          // RELÓGIO BIOLÓGICO
  { id: 6, a: F(W.ele), b: F(W.e7), light: "day", sunAz: 160, sunEl: 55, ...ST },            // set by daylight + routine
  { id: 7, a: F(W.e7), b: F(W.esse2), light: "day", sunAz: 150, sunEl: 40, ...NIGHT },       // at dawn the body gets ready
  { id: 8, a: F(W.esse2), b: F(W.num), light: "day", sunAz: 160, sunEl: 55, ...ST },         // CORTISOL
  { id: 9, a: F(W.num), b: F(W.entao), light: "day", sunAz: 160, sunEl: 55, ...LAB },        // the experiment in Germany
  { id: 10, a: F(W.entao), b: F(W.mas2), light: "golden", sunAz: 200, sunEl: 12, ...DAWN },  // almost ready; a little noise
  { id: 11, a: F(W.mas2), b: F(E2), light: "day", sunAz: 160, sunEl: 55, ...ST },            // a different bedtime every day
  { id: 12, a: F(E2), b: F(W.e11), light: "day", sunAz: 150, sunEl: 40, ...NIGHT },          // same time every day
  { id: 13, a: F(W.e11), b: F(W.parabens), light: "day", sunAz: 160, sunEl: 55, ...ST },     // the clock sets itself again
  { id: 14, a: F(W.parabens), b: TOTAL, light: "golden", sunAz: 200, sunEl: 18, ...MORN },   // party
];
export const XFADE: Record<number, number> = {};
export const FLASH_AT = [F(W.parabens)];
export const { shotAt, layersAt } = shotTools(SHOTS, XFADE);

// ---------------- camera ----------------
const L = (x: number, y: number, z: number): V3 => [x, y, z];
const TOP = (f0: number, rate = 0.0025) => (f: number) => zoom(L(3.35, 2.75, -1.4), L(2.8, 0.5, -3.3), 52, f, f0, rate);
const FACE = (f0: number, roll = 0.04) => (f: number) => push(L(3.1, 1.85, -2.6), L(2.85, 0.6, -3.8), f, f0, 0.003, { fov: 50, roll });
const CLOSE_CLOCK = (f0: number) => (f: number) => zoom(L(1.48, 0.92, -2.85), [CLOCK[0], CLOCK[1], CLOCK[2] - 0.02], 40, f, f0, 0.004, { roll: -0.03 });
const ROOM = (f0: number) => (f: number) => push(L(1.0, 1.55, -0.45), L(1.85, 0.95, -3.4), f, f0, 0.002, { fov: 50 });
const CAMS: Record<number, Key[]> = {
  1: [{ f: 0, s: ROOM(0) }],
  2: [{ f: F(W.o), s: CLOSE_CLOCK(F(W.o)) }],
  3: [
    { f: F(W.mas), s: TOP(F(W.mas)) },
    { f: F(W.as) - 3, cut: true, s: CLOSE_CLOCK(F(W.as)) },
    { f: F(W.cinco3) - 3, cut: true, s: FACE(F(W.cinco3)) },
  ],
  4: [
    { f: F(E1), s: (f) => push(L(DX - 0.3, 2.0, 4.8), L(DX - 0.3, 1.5, -1.4), f, F(E1), 0.0018, { fov: 50 }) },
    { f: F(W.relogio) - 3, cut: true, s: (f) => zoom(L(CLK[0] + 0.1, CLK[1] + 0.1, 1.7), CLK, 44, f, F(W.relogio), 0.003, { roll: 0.03 }) },
  ],
  5: [{ f: F(W.esse), s: (f) => zoom(L(CLK[0] - 0.15, 2.25, 2.9), [CLK[0], 2.15, -1.6], 50, f, F(W.esse), 0.004, { roll: -0.03 }) }],
  6: [{ f: F(W.ele), s: (f) => push(L(DX - 0.5, 2.3, 6.0), L(DX - 0.45, 1.9, -1.8), f, F(W.ele), 0.0018, { fov: 52 }) }],
  7: [
    { f: F(W.e7), s: TOP(F(W.e7)) },
    { f: F(W.solta) - 3, cut: true, s: (f) => push(L(3.3, 2.35, -1.75), L(2.85, 0.7, -3.45), f, F(W.solta), 0.0025, { fov: 54, roll: 0.03 }) },
  ],
  8: [{ f: F(W.esse2), s: (f) => zoom(L(DX - 0.35, 1.8, 3.6), L(DX - 0.35, 1.35, -1.4), 50, f, F(W.esse2), 0.004, { roll: 0.03 }) }],
  9: [
    { f: F(W.num), s: (f) => push(L(DX2, 4.8, 4.2), L(DX2, 0.6, -1.9), f, F(W.num), 0.0018, { fov: 54 }) },
    { f: F(W.quem) - 3, cut: true, s: (f) => push(L(BEDS[0][0] - 0.2, 3.0, 0.9), L(BEDS[0][0], 0.55, -1.9), f, F(W.quem), 0.0022, { fov: 50 }) },
    { f: F(W.quem2) - 3, cut: true, s: (f) => push(L(BEDS[1][0] + 0.2, 3.0, 0.9), L(BEDS[1][0], 0.55, -1.9), f, F(W.quem2), 0.0022, { fov: 50, roll: -0.03 }) },
  ],
  10: [
    { f: F(W.entao), s: TOP(F(W.entao)) },
    { f: F(W.qualquer) - 3, cut: true, s: (f) => zoom(L(2.5, 1.75, -2.5), [BIRD[0] + 0.15, BIRD[1] + 0.12, BIRD[2]], 46, f, F(W.qualquer), 0.004) },
    { f: F(W.termina) - 3, cut: true, s: ROOM(F(W.termina)) },
  ],
  11: [
    { f: F(W.mas2), s: (f) => push(L(DX - 0.25, 2.2, 6.2), L(DX - 0.3, 1.45, -1.4), f, F(W.mas2), 0.002, { fov: 50 }) },
    { f: F(W.relogio3) - 3, cut: true, s: (f) => zoom(L(CLK[0] - 0.1, CLK[1] + 0.05, 1.8), CLK, 46, f, F(W.relogio3), 0.004, { roll: 0.05 }) },
  ],
  12: [{ f: F(E2), s: (f) => zoom(L(2.45, 2.6, -0.55), L(2.2, 0.6, -3.65), 60, f, F(E2), 0.002) }],
  13: [{ f: F(W.e11), s: (f) => zoom(L(DX - 0.5, 2.1, 4.4), L(DX - 0.45, 1.6, -1.4), 50, f, F(W.e11), 0.003, { roll: -0.02 }) }],
  14: [{ f: F(W.parabens), s: (f) => zoom(L(1.1, 1.6, -0.3), L(2.0, 1.0, -3.3), 54, f, F(W.parabens), 0.002, { roll: 0.03 }) }],
};
const KICKS: [number, number][] = [[W.despertador, 0.25], [W.antes, 0.3], [W.biologico, 0.3], [W.motor, 0.35], [W.cortisol, 0.35], [W.subindo, 0.25],
  [W.termina, 0.3], [W.perde, 0.4], [W.acertar, 0.3], [W.parabens, 0.4]];
export const { camAt } = camTools(CAMS, KICKS);

const DOF: Dof[] = [
  { f: 0, cInf: 10 }, { f: F(W.o), cInf: 14 }, { f: F(W.mas), cInf: 8 }, { f: F(W.as), cInf: 14 }, { f: F(W.cinco3), cInf: 13 },
  { f: F(E1), cInf: 4 }, { f: F(W.relogio), cInf: 10 }, { f: F(W.esse), cInf: 9 }, { f: F(W.ele), cInf: 4 }, { f: F(W.e7), cInf: 8 },
  { f: F(W.solta), cInf: 10 }, { f: F(W.esse2), cInf: 10 }, { f: F(W.num), cInf: 3 }, { f: F(W.quem), cInf: 8 }, { f: F(W.quem2), cInf: 8 },
  { f: F(W.entao), cInf: 8 }, { f: F(W.qualquer), cInf: 12 }, { f: F(W.termina), cInf: 10 }, { f: F(W.mas2), cInf: 4 }, { f: F(W.relogio3), cInf: 10 },
  { f: F(E2), cInf: 6 }, { f: F(W.e11), cInf: 6 }, { f: F(W.parabens), cInf: 8 },
];
export const dofAt = dofTool(DOF);
void orbit;
