// "Por que o pé dorme?": shot plan, failures, camera, lens. The house at the origin (sofa + TV), the studio at DX:
// the x-ray leg with the nerve (the cable), the blood vessel and the messages, the crossing leg that presses it.
import { V3, F, ShotDef, Key, Dof, shotTools, camTools, dofTool, push, zoom, orbit, wordTimes, Wd } from "../common/engine";
import { failEnd, FailDef, IconDef } from "../common/Short";
import WORDS from "../../../voice/pe_dorme/words.json";

export const words = WORDS as Wd[];
export const W = wordTimes(words);
export const TOTAL = F(49.15 + 0.6);
export const DX = 1000;
export const LEG: V3 = [DX, 1.9, -1.5];

const fail = (resume: number, back: number): FailDef => ({ at: resume - 1.45, back });
export const FAILS: FailDef[] = [fail(W.e3, W.mas - 0.1), fail(W.ai, W.mas2 - 0.1)];
export const E1 = failEnd(FAILS[0]), E2 = failEnd(FAILS[1]);
export const ICONS: IconDef[] = [
  { a: W.o2, b: W.levanta - 0.1, kind: "ff" }, { a: E1, b: W.entao, kind: "pause" }, { a: W.entao, b: W.entao + 0.9, kind: "play" },
  { a: E2, b: E2 + 0.8, kind: "play" }, { a: W.um3, b: W.dedos + 0.5, kind: "ff" },
];
export const PARTY = W.parabens, CTA = W.comenta;

const IN = { sky: ["#f6e8cf", "#f3e0c4", "#efd8b8", "#ebd0ae", "#e6c8a4"], clouds: false, fog: "#f6e8cf" };
const ST = { sky: ["#eef6ff", "#e6f0fc", "#dce8f8", "#d2e0f4", "#c8d8f0"], clouds: false, fog: "#eef6ff" };
export const SHOTS: ShotDef[] = [
  { id: 1, a: 0, b: F(W.cruzar - 0.12), light: "day", sunAz: 150, sunEl: 55, ...IN },        // the movie on the sofa
  { id: 2, a: F(W.cruzar - 0.12), b: F(W.mas), light: "day", sunAz: 150, sunEl: 55, ...IN },  // legs cross
  { id: 3, a: F(W.mas), b: F(E1), light: "day", sunAz: 150, sunEl: 55, ...IN },               // the movie ends: the foot is asleep
  { id: 4, a: F(E1), b: F(W.esse), light: "day", sunAz: 150, sunEl: 50, ...ST },              // x-ray leg: the cable + messages
  { id: 5, a: F(W.esse), b: F(W.com), light: "day", sunAz: 150, sunEl: 50, ...ST },           // NERVO
  { id: 6, a: F(W.com), b: F(W.sem), light: "day", sunAz: 150, sunEl: 50, ...ST },            // the crossed leg presses
  { id: 7, a: F(W.sem), b: F(W.entao), light: "day", sunAz: 150, sunEl: 50, ...ST },          // messages stop, foot asleep
  { id: 8, a: F(W.entao), b: F(W.o10), light: "day", sunAz: 150, sunEl: 55, ...IN },          // uncross
  { id: 9, a: F(W.o10), b: F(W.e9), light: "day", sunAz: 150, sunEl: 50, ...ST },             // blood back, nerve fires
  { id: 10, a: F(W.e9), b: F(W.mas2), light: "day", sunAz: 150, sunEl: 55, ...IN },           // FORMIGAMENTO / PARESTESIA
  { id: 11, a: F(W.mas2), b: F(E2), light: "day", sunAz: 150, sunEl: 55, ...IN },             // walks too soon: trips
  { id: 12, a: F(E2), b: F(W.o14), light: "day", sunAz: 150, sunEl: 55, ...IN },              // waits, wiggling toes
  { id: 13, a: F(W.o14), b: F(W.pe4), light: "day", sunAz: 150, sunEl: 50, ...ST },           // messages in order again
  { id: 14, a: F(W.pe4), b: F(W.parabens), light: "day", sunAz: 150, sunEl: 55, ...IN },      // the foot obeys
  { id: 15, a: F(W.parabens), b: TOTAL, light: "golden", sunAz: 160, sunEl: 30, ...IN },      // party
];
export const XFADE: Record<number, number> = {};
export const FLASH_AT = [F(W.parabens)];
export const { shotAt, layersAt } = shotTools(SHOTS, XFADE);

// ---------------- timed motions ----------------
export const SOFA_SIT: V3 = [-1.75, 0.36, -2.86];
export const STAND: V3 = [-1.75, 0, -2.7];
/** crossed legs 0..1 */
export const crossAt = (id: number, t: number) =>
  id === 1 ? 0 : id === 2 ? Math.min(1, Math.max(0, (t - W.cruzar) / 0.35)) : id === 3 ? (t < W.levanta ? 1 : 0) : id === 8 ? 1 - Math.min(1, Math.max(0, (t - W.descruza) / 0.4)) : 0;
/** the crossing leg in the studio: 0 = away, 1 = resting on the knee, press = pushed down */
export const legOn = (id: number, t: number) =>
  id === 6 ? Math.min(1, Math.max(0, (t - W.perna + 0.1) / 0.45)) : id === 7 ? 1 : id === 9 ? 1 - Math.min(1, Math.max(0, (t - W.o10 - 0.05) / 0.5)) : 0;
export const pressAt = (id: number, t: number) =>
  id === 6 ? Math.min(1, Math.max(0, (t - W.peso + 0.1) / 0.3)) : id === 7 ? 1 : id === 9 ? 1 - Math.min(1, Math.max(0, (t - W.o10) / 0.3)) : 0;
/** vessel squeeze 0..1, blood flow 0..1 */
export const squeezeAt = (id: number, t: number) =>
  id === 6 ? Math.min(1, Math.max(0, (t - W.aperta + 0.1) / 0.35)) : id === 7 ? 1 : id === 9 ? 1 - Math.min(1, Math.max(0, (t - W.volta + 0.2) / 0.5)) : 0;
/** messages: 1 = flowing in order, 0 = stopped; chaos = firing everywhere */
export const flowAt = (id: number, t: number) =>
  id === 4 ? Math.min(1, Math.max(0, (t - W.leva + 0.1) / 0.3)) : id === 5 ? 1 : id === 6 ? 1 - 0.6 * Math.min(1, Math.max(0, (t - W.esmaga) / 1.5)) : id === 7 ? 0.4 * (1 - Math.min(1, Math.max(0, (t - W.para + 0.1) / 0.4))) : id === 13 ? 1 : 0;
export const chaosAt = (id: number, t: number) => (id === 9 ? Math.min(1, Math.max(0, (t - W.acorda + 0.1) / 0.2)) : 0);
/** the foot asleep (blue-grey + Z) */
export const asleepAt = (id: number, t: number) => (id === 7 ? Math.min(1, Math.max(0, (t - W.dormente + 0.3) / 0.4)) : id === 9 ? 1 - Math.min(1, Math.max(0, (t - W.acorda) / 0.4)) : 0);

// ---------------- camera ----------------
const L = (x: number, y: number, z: number): V3 => [x, y, z];
const K = (dy: number): V3 => [DX + 0.05, 1.98 + dy, -1.5];
const CAMS: Record<number, Key[]> = {
  1: [
    { f: 0, s: (f) => zoom(L(-1.4, 1.45, 1.0), L(-2.0, 0.95, -3.1), 46, f, 0, 0.0025, { roll: 0.03 }) },
    { f: F(W.o) - 3, cut: true, s: (f) => push(L(-0.6, 1.7, 1.6), L(-2.9, 0.95, -3.5), f, F(W.o), 0.0018, { fov: 54 }) },
  ],
  2: [{ f: F(W.cruzar - 0.12), s: (f) => push(L(-0.15, 1.25, -0.75), L(-1.75, 0.72, -2.86), f, F(W.cruzar), 0.003, { fov: 44, roll: -0.03 }) }],
  3: [
    { f: F(W.mas), s: (f) => push(L(-1.0, 1.55, 1.4), L(-2.1, 0.95, -3.0), f, F(W.mas), 0.0018, { fov: 50 }) },
    { f: F(W.pe) - 3, cut: true, s: (f) => zoom(L(-0.2, 1.05, -1.75), L(-1.75, 0.85, -2.75), 54, f, F(W.pe), 0.0022, { roll: 0.04 }) },
  ],
  4: [
    { f: F(E1), s: (f) => push(L(DX + 0.2, 2.2, 6.4), L(DX, 2.1, -1.5), f, F(E1), 0.0015, { fov: 46 }) },
    { f: F(W.joelho) - 3, cut: true, s: (f) => zoom(L(DX + 0.6, 2.1, 2.4), K(0), 46, f, F(W.joelho), 0.003) },
    { f: F(W.recados) - 3, cut: true, s: (f) => orbit(L(DX - 0.3, 2.3, 6.2), L(DX, 2.15, -1.5), f, F(W.recados), 2, { fov: 46 }) },
  ],
  5: [{ f: F(W.esse), s: (f) => push(L(DX + 0.5, 2.2, 3.4), K(0.1), f, F(W.esse), 0.004, { fov: 46, roll: -0.03 }) }],
  6: [
    { f: F(W.com), s: (f) => push(L(DX - 0.2, 2.2, 4.4), K(0), f, F(W.com), 0.002, { fov: 46 }) },
    { f: F(W.aperta) - 3, cut: true, s: (f) => zoom(L(DX + 0.4, 2.0, 2.4), K(-0.05), 44, f, F(W.aperta), 0.004, { roll: 0.03 }) },
  ],
  7: [
    { f: F(W.sem), s: (f) => push(L(DX, 2.2, 5.6), L(DX, 1.9, -1.5), f, F(W.sem), 0.002, { fov: 46 }) },
    { f: F(W.pe3) - 3, cut: true, s: (f) => zoom(L(DX + 0.4, 0.8, 2.6), L(DX + 0.25, 0.55, -1.5), 44, f, F(W.pe3), 0.004, { roll: -0.03 }) },
  ],
  8: [{ f: F(W.entao), s: (f) => push(L(-0.25, 1.2, -0.9), L(-1.75, 0.72, -2.86), f, F(W.entao), 0.003, { fov: 46 }) }],
  9: [
    { f: F(W.o10), s: (f) => push(L(DX + 0.3, 2.2, 4.6), K(0), f, F(W.o10), 0.002, { fov: 46 }) },
    { f: F(W.disparando) - 3, cut: true, s: (f) => orbit(L(DX, 2.3, 6.0), L(DX, 2.0, -1.5), f, F(W.disparando), 4, { fov: 48, roll: 0.03 }) },
  ],
  10: [
    { f: F(W.e9), s: (f) => push(L(-0.35, 0.85, -1.2), L(-1.6, 0.62, -2.86), f, F(W.e9), 0.003, { fov: 44 }) },
    { f: F(W.o13) - 3, cut: true, s: (f) => zoom(L(-1.1, 1.3, -0.4), L(-1.7, 0.85, -3.1), 48, f, F(W.o13), 0.0025, { roll: 0.03 }) },
  ],
  11: [
    { f: F(W.mas2), s: (f) => push(L(-0.6, 1.5, 1.4), L(-1.4, 0.95, -2.6), f, F(W.mas2), 0.002, { fov: 50 }) },
    { f: F(W.tropeca) - 3, cut: true, s: (f) => zoom(L(-1.35, 1.3, 1.25), L(-1.55, 0.4, -1.45), 54, f, F(W.tropeca), 0.0015, { roll: -0.05 }) },
  ],
  12: [
    { f: F(E2), s: (f) => zoom(L(-1.3, 1.25, -0.2), L(-1.75, 0.8, -3.1), 48, f, F(E2), 0.0025, { roll: 0.02 }) },
    { f: F(W.mexendo) - 3, cut: true, s: (f) => push(L(-0.45, 0.7, -1.3), L(-1.6, 0.55, -2.86), f, F(W.mexendo), 0.003, { fov: 42, roll: -0.03 }) },
  ],
  13: [{ f: F(W.o14), s: (f) => orbit(L(DX + 0.4, 2.3, 6.2), L(DX, 2.15, -1.5), f, F(W.o14), 2.5, { fov: 46 }) }],
  14: [{ f: F(W.pe4), s: (f) => push(L(-0.5, 1.4, 1.2), L(-1.0, 0.95, -2.4), f, F(W.pe4), 0.002, { fov: 50 }) }],
  15: [{ f: F(W.parabens), s: (f) => zoom(L(-0.7, 1.5, 1.4), L(-1.1, 1.0, -2.4), 48, f, F(W.parabens), 0.002, { roll: -0.03 }) }],
};
const KICKS: [number, number][] = [[W.pe, 0.3], [W.nervo, 0.3], [W.peso, 0.45], [W.acorda, 0.4], [W.parestesia, 0.3], [W.tropeca, 0.6], [W.parabens, 0.4]];
export const { camAt } = camTools(CAMS, KICKS);

const DOF: Dof[] = [
  { f: 0, cInf: 10 }, { f: F(W.o), cInf: 7 }, { f: F(W.cruzar - 0.12), cInf: 14 }, { f: F(W.mas), cInf: 9 }, { f: F(W.pe), cInf: 14 },
  { f: F(E1), cInf: 2 }, { f: F(W.joelho), cInf: 6 }, { f: F(W.recados), cInf: 2 }, { f: F(W.esse), cInf: 5 }, { f: F(W.com), cInf: 4 },
  { f: F(W.sem), cInf: 2 }, { f: F(W.entao), cInf: 14 }, { f: F(W.o10), cInf: 3 }, { f: F(W.e9), cInf: 14 }, { f: F(W.o13), cInf: 10 },
  { f: F(W.mas2), cInf: 9 }, { f: F(E2), cInf: 11 }, { f: F(W.mexendo), cInf: 14 }, { f: F(W.o14), cInf: 2 }, { f: F(W.pe4), cInf: 9 }, { f: F(W.parabens), cInf: 10 },
];
export const dofAt = dofTool(DOF);
