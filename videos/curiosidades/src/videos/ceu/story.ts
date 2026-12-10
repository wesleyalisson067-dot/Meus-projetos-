// "O céu laranja da Lia" (por que o céu é azul e o pôr do sol é laranja): shot plan, word times, camera, lens.
// The art classroom at the origin (easel, blackboard, desks), the studio: the sunbeam + prism (DX), the air molecules
// and photons (DX+10), the pinball table (DX+20), the meadow under the open sky (DX+100), the Earth diagram (DX+50),
// and Mars (DX+200).
import { V3, F, ShotDef, Key, Dof, shotTools, camTools, dofTool, push, zoom, orbit, wordTimes, Wd, clamp01, ramp } from "../common/engine";
import WORDS from "../../../voice/ceu/words.json";

export const words = WORDS as Wd[];
export const W = wordTimes(words);
export const TOTAL = 1320;
export const DX = 1000;
export const P = {
  easel: [-0.4, 0, -2.6] as V3, lia: [0.35, 0, -2.4] as V3, teacher: [-1.45, 0, -2.75] as V3,
  prism: [DX + 0.0, 1.5, -1.5] as V3, sun1: [DX - 1.25, 3.1, -1.5] as V3,
  air: [DX + 10, 1.5, -1.5] as V3, pin: [DX + 20, 0, -1.5] as V3, meadow: [DX + 100, 0, -2] as V3,
  earth: [DX + 50, -2.0, -2.0] as V3, mars: [DX + 200, 0, -2] as V3,
};
export const RE = 3.0, RA = 3.6;
const DAY = { sky: ["#bcd6f4", "#94bdee", "#6aa2e6", "#4a8adc", "#3a78d0"], fog: "#bcd6f4", fogNear: 60, fogFar: 500 };
const SUNSET = { sky: ["#ffb066", "#ff9a5a", "#e0765e", "#9a5a78", "#4a3a6a"], fog: "#ffb066", fogNear: 60, fogFar: 450, cloudTint: "#ffb38a" };
const MARS = { sky: ["#a8c4e0", "#d8b48a", "#c89a70", "#b88a64", "#a87a5a"], fog: "#d0a880", fogNear: 40, fogFar: 380, clouds: false };

export const SHOTS: ShotDef[] = [
  { id: 1, a: 0, b: F(W.a2), light: "day", sunAz: 150, sunEl: 50 },                    // Lia paints an orange sky
  { id: 2, a: F(W.a2), b: F(W.a3), light: "day", sunAz: 150, sunEl: 50 },              // "wrong, the sky is blue"
  { id: 3, a: F(W.a3), b: F(W.sabe), light: "day", sunAz: 150, sunEl: 50 },            // "depends on the time"
  { id: 4, a: F(W.sabe), b: F(W.quando), light: "day", sunAz: 150, sunEl: 50 },        // white = all colours
  { id: 5, a: F(W.quando), b: F(W.e3), light: "day", sunAz: 150, sunEl: 50 },          // billions of tiny molecules
  { id: 6, a: F(W.e3), b: F(W.e7), light: "day", sunAz: 150, sunEl: 50 },              // blue bounces 5x more
  { id: 7, a: F(W.e7), b: F(W.entao), light: "day", sunAz: 150, sunEl: 50 },           // the pinball
  { id: 8, a: F(W.entao), b: F(W.mas2), light: "day", sunAz: 150, sunEl: 55, ...DAY }, // wherever you look: blue
  { id: 9, a: F(W.mas2), b: F(W.o7), light: "day", sunAz: 150, sunEl: 50 },            // low sun: much more air
  { id: 10, a: F(W.o7), b: F(W.so), light: "day", sunAz: 150, sunEl: 50 },             // blue left on the way
  { id: 11, a: F(W.so), b: F(W.a6), light: "golden", sunAz: 0, sunEl: 6, ...SUNSET },  // only orange and red arrive
  { id: 12, a: F(W.a6), b: F(W.ai), light: "day", sunAz: 150, sunEl: 50 },             // the teacher gives a 10
  { id: 13, a: F(W.ai), b: F(W.e13), light: "day", sunAz: 150, sunEl: 50 },            // the caramel-sky drawing
  { id: 14, a: F(W.e13), b: TOTAL, light: "golden", sunAz: 0, sunEl: 8, ...MARS },     // Mars
];
export const XFADE: Record<number, number> = { 5: 8, 6: 8, 8: 10, 9: 10, 11: 12, 12: 10 };
export const FLASH_AT = [F(W.sabe), F(W.e13) - 1];
export const { shotAt, layersAt } = shotTools(SHOTS, XFADE);

// ---------------- timed motions ----------------
/** which painting is on the easel: 0 = orange sky, 1 = Mars (caramel sky, blue sunset) */
export const paintingAt = (id: number) => (id >= 13 ? 1 : 0);
/** brush progress while painting (shot 1) */
export const brushAt = (t: number) => ramp(t, 0.2, 2.2);
/** prism beam split appears */
export const splitAt = (t: number) => ramp(t, W.mistura - 0.3, 0.8);
/** photons: red pass straight, blue scatter */
export const scatterOn = (id: number, t: number) => (id === 5 ? ramp(t, W.bate - 0.2, 0.6) : id === 6 ? 1 : 0);

// ---------------- the Earth diagram ----------------
const E = P.earth;
export const OBS: V3 = [E[0], E[1] + RE, E[2] + 0.05];
export const SUN_NOON: V3 = [E[0], E[1] + RE + 2.5, E[2]];
export const SUN_LOW: V3 = [E[0] + 3.3, E[1] + RE + 0.05, E[2]];
export const ATMO_EDGE: V3 = [E[0] + Math.sqrt(RA * RA - RE * RE), E[1] + RE + 0.03, E[2]];

// ---------------- camera ----------------
const CAMS: Record<number, Key[]> = {
  1: [{ f: 0, s: (f) => push([0.9, 1.45, 0.6], [-0.2, 1.25, -2.6], f, 0, 0.002, { fov: 44, roll: 0.02 }) }],
  2: [{ f: F(W.a2), s: (f) => push([-0.4, 1.55, 0.4], [-1.45, 1.45, -2.75], f, F(W.a2), 0.002, { fov: 44 }) }],
  3: [{ f: F(W.a3), s: (f) => zoom([0.9, 1.3, -0.4], [0.35, 1.1, -2.4], 44, f, F(W.a3), 0.002, { roll: -0.03 }) }],
  4: [{ f: F(W.sabe), s: (f) => push([DX + 0.1, 1.7, 6.0], [DX + 0.1, 1.7, -1.5], f, F(W.sabe), 0.0012, { fov: 50 }) }],
  5: [{ f: F(W.quando) - 4, s: (f) => zoom([DX + 10, 1.6, 4.6], [DX + 10, 1.5, -1.5], 50, f, F(W.quando), 0.0012) }],
  6: [{ f: F(W.e3) - 4, s: (f) => orbit([DX + 10.3, 1.6, 4.4], [DX + 10, 1.5, -1.5], f, F(W.e3), 3, { fov: 50 }) }],
  7: [{ f: F(W.e7) - 4, s: (f) => push([DX + 20, 2.9, 2.3], [DX + 20, 0.7, -1.8], f, F(W.e7), 0.0015, { fov: 50 }) }],
  8: [{ f: F(W.entao), s: (f) => zoom([DX + 100 + 0.8, 0.9, 1.6], [DX + 100, 2.6, -2.0], 56, f, F(W.entao), 0.0012, { roll: 0.02 }) }],
  9: [{ f: F(W.mas2) - 5, s: (f) => push([E[0] + 1.0, 1.0, 9.0], [E[0] + 1.0, 0.9, E[2]], f, F(W.mas2), 0.001, { fov: 50 }) }],
  10: [{ f: F(W.o7), s: (f) => zoom([E[0] + 1.6, 1.1, 5.8], [E[0] + 1.6, 1.0, E[2]], 50, f, F(W.o7), 0.0012) }],
  11: [{ f: F(W.so) - 6, s: (f) => zoom([DX + 100 + 0.6, 1.0, 2.2], [DX + 100 - 2, 1.8, -40], 50, f, F(W.so), 0.0012, { roll: -0.02 }) }],
  12: [{ f: F(W.a6) - 5, s: (f) => push([-0.5, 1.5, 0.5], [-1.2, 1.35, -2.7], f, F(W.a6), 0.002, { fov: 44 }) }],
  13: [{ f: F(W.ai), s: (f) => push([0.4, 1.5, 0.9], [-0.2, 1.25, -2.6], f, F(W.ai), 0.002, { fov: 44, roll: 0.02 }) }],
  14: [{ f: F(W.e13), s: (f) => push([DX + 200 + 1.5, 1.6, 6], [DX + 200, 2.5, -60], f, F(W.e13), 0.0006, { fov: 50 }) }],
};
const KICKS: [number, number][] = [[W.errado, 0.3], [W.dez, 0.4], [W.marte, 0.5]];
export const { camAt } = camTools(CAMS, KICKS);

const DOF: Dof[] = [
  { f: 0, cInf: 10 }, { f: F(W.sabe), cInf: 1 }, { f: F(W.entao), cInf: 2 }, { f: F(W.mas2), cInf: 0 }, { f: F(W.so), cInf: 2 },
  { f: F(W.a6), cInf: 10 }, { f: F(W.e13), cInf: 2 },
];
export const dofAt = dofTool(DOF);
void clamp01;
