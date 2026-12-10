// "A garrafa do Juninho" (por que a água cresce quando congela): shot plan, word times, camera, lens.
// The kitchen at the origin (fridge with freezer, sofa, window), the diagram studio from DX: the shrinking balloon
// (DX), the beaker water -> ice (DX+10), the molecules (DX+20), the line of people (DX+30), the x-ray bottle (DX+40),
// the glass with floating ice (DX+50), the cut-away frozen lake (DX+60).
import { V3, F, ShotDef, Key, Dof, shotTools, camTools, dofTool, push, zoom, orbit, wordTimes, Wd, clamp01, ramp } from "../common/engine";
import WORDS from "../../../voice/congelador/words.json";

export const words = WORDS as Wd[];
export const W = wordTimes(words);
export const TOTAL = 1330;
export const DX = 1000;
export const P = {
  fridge: [1.6, 0, -3.35] as V3, sofa: [-2.3, 0, -2.6] as V3,
  juninho: [0.75, 0, -2.6] as V3, sleeper: [-2.3, 0.42, -2.45] as V3,
  family: [[-1.2, 0, -1.9], [-0.45, 0, -1.7], [0.3, 0, -2.0]] as V3[],
  balloon: [DX, 1.15, -1.5] as V3, beaker: [DX + 10, 0, -1.5] as V3, mol: [DX + 20, 1.2, -1.5] as V3,
  line: [DX + 30, 0, -2.0] as V3, bottle: [DX + 40, 0, -1.5] as V3, glass: [DX + 50, 0, -1.5] as V3,
  lake: [DX + 60, 0, -2.0] as V3,
};
/** lake section: width, water depth, ice thickness */
export const LAKE = { w: 3.2, d: 2.4, ice: 0.3, top: 2.6 };
const NIGHT = { sky: ["#2a3458", "#232c4c", "#1c2340", "#161c34", "#10142a"], fog: "#2a3458", fogNear: 40, fogFar: 400, dim: 0.55, clouds: false };
const LAMP = { ...NIGHT, dim: 0.85 };
const WINTER = { sky: ["#dfe8f2", "#c8d8ea", "#a9c2de", "#8eaed4", "#7a9cc8"], fog: "#dfe8f2", fogNear: 40, fogFar: 300, cloudTint: "#f4f8ff" };

export const SHOTS: ShotDef[] = [
  { id: 1, a: 0, b: F(W.e), light: "day", sunAz: 150, sunEl: 50, ...LAMP },              // the bottle goes in the freezer
  { id: 2, a: F(W.e), b: F(W.pa), light: "day", sunAz: 150, sunEl: 50, ...NIGHT },       // he falls asleep
  { id: 3, a: F(W.pa), b: F(W.o2), light: "day", sunAz: 150, sunEl: 50, ...LAMP },       // BANG: the whole house wakes up
  { id: 4, a: F(W.o2), b: F(W.sabe), light: "day", sunAz: 150, sunEl: 50, ...LAMP },     // glass shards + frozen soda
  { id: 5, a: F(W.sabe), b: F(W.mas), light: "day", sunAz: 150, sunEl: 50 },             // almost everything shrinks
  { id: 6, a: F(W.mas), b: F(W.as), light: "day", sunAz: 150, sunEl: 50 },               // water grows 9 %
  { id: 7, a: F(W.as), b: F(W.e4), light: "day", sunAz: 150, sunEl: 50 },                // molecules: a honeycomb
  { id: 8, a: F(W.e4), b: F(W.a3), light: "day", sunAz: 150, sunEl: 50 },                // the line opens its arms
  { id: 9, a: F(W.a3), b: F(W.e6), light: "day", sunAz: 150, sunEl: 50 },                // the bottle bursts
  { id: 10, a: F(W.e6), b: F(W.e7), light: "day", sunAz: 150, sunEl: 50 },               // ice floats
  { id: 11, a: F(W.e7), b: F(W.e8), light: "day", sunAz: 150, sunEl: 40, ...WINTER },    // the lake freezes on top
  { id: 12, a: F(W.e8), b: F(W.a7), light: "day", sunAz: 150, sunEl: 40, ...WINTER },    // the fish at 4 degrees
  { id: 13, a: F(W.a7), b: F(W.os3), light: "day", sunAz: 150, sunEl: 50, ...LAMP },     // the fridge went for repair
  { id: 14, a: F(W.os3), b: TOTAL, light: "day", sunAz: 150, sunEl: 40, ...WINTER },     // the fish are fine
];
export const XFADE: Record<number, number> = { 2: 12, 6: 8, 7: 8, 8: 8, 10: 8, 12: 10 };
export const FLASH_AT = [F(W.pa) - 1, F(W.sabe), F(W.estourou) - 1];
export const { shotAt, layersAt } = shotTools(SHOTS, XFADE);

// ---------------- timed motions ----------------
/** the freezer door bursts open */
export const doorAt = (t: number) => clamp01((t - (W.pa - 0.05)) / 0.18);
/** balloon shrink 0..1 */
export const shrinkAt = (t: number) => ramp(t, W.encolhe - 0.2, 0.9);
/** freeze 0..1 in the beaker */
export const freezeAt = (t: number) => ramp(t, W.gelo - 0.2, 0.9);
/** molecules: liquid jumble -> honeycomb */
export const latticeAt = (t: number) => ramp(t, W.arrumam - 0.2, 1.2);
/** the line opens */
export const openAt = (t: number) => ramp(t, W.abre - 0.15, 0.7);
/** bottle: freeze, push, burst */
export const bottleIce = (t: number) => ramp(t, W.gelo2 - 0.3, 1.4);
export const burstAt = (t: number) => clamp01((t - (W.estourou - 0.04)) / 0.6);
/** the lake lid forms */
export const lidAt2 = (t: number) => ramp(t, W.congela - 0.2, 1.4);

// ---------------- camera ----------------
const CAMS: Record<number, Key[]> = {
  1: [{ f: 0, s: (f) => push([-0.2, 1.45, 1.4], [1.2, 1.25, -3.0], f, 0, 0.0025, { fov: 44, roll: 0.02 }) }],
  2: [{ f: F(W.e), s: (f) => zoom([-1.3, 1.2, 0.6], [-2.3, 0.8, -2.5], 44, f, F(W.e), 0.002, { roll: -0.03 }) }],
  3: [{ f: F(W.pa), s: (f) => push([1.9, 1.55, 2.8], [-0.3, 1.15, -1.8], f, F(W.pa), 0.003, { fov: 48 }) }],
  4: [{ f: F(W.o2), s: (f) => push([1.5, 1.8, -0.9], [1.6, 1.58, -3.3], f, F(W.o2), 0.002, { fov: 42 }) }],
  5: [{ f: F(W.sabe), s: (f) => orbit([DX + 0.3, 1.3, 2.6], [DX, 1.05, -1.5], f, F(W.sabe), 3, { fov: 42 }) }],
  6: [{ f: F(W.mas) - 4, s: (f) => push([DX + 10.2, 1.15, 2.0], [DX + 10, 0.8, -1.5], f, F(W.mas), 0.0025, { fov: 42 }) }],
  7: [{ f: F(W.as) - 4, s: (f) => zoom([DX + 20, 1.25, 2.6], [DX + 20, 1.2, -1.5], 44, f, F(W.as), 0.0015) }],
  8: [{ f: F(W.e4) - 4, s: (f) => push([DX + 30, 1.4, 6.2], [DX + 30, 1.05, -2.0], f, F(W.e4), 0.0012, { fov: 56 }) }],
  9: [{ f: F(W.a3) - 4, s: (f) => push([DX + 40.2, 1.1, 2.9], [DX + 40, 0.85, -1.5], f, F(W.a3), 0.003, { fov: 42, roll: 0.02 }) }],
  10: [{ f: F(W.e6) - 4, s: (f) => orbit([DX + 50.2, 1.0, 1.3], [DX + 50, 0.5, -1.5], f, F(W.e6), 4, { fov: 40 }) }],
  11: [{ f: F(W.e7) - 5, s: (f) => zoom([DX + 60, 1.8, 7.5], [DX + 60, 1.3, -2.0], 40, f, F(W.e7), 0.0012) }],
  12: [{ f: F(W.e8) - 5, s: (f) => push([DX + 60, 0.85, 2.8], [DX + 60, 0.6, -1.4], f, F(W.e8), 0.002, { fov: 44 }) }],
  13: [{ f: F(W.a7), s: (f) => push([-0.3, 1.45, 2.0], [0.6, 1.15, -3.0], f, F(W.a7), 0.003, { fov: 44, roll: -0.02 }) }],
  14: [{ f: F(W.os3) - 5, s: (f) => zoom([DX + 60, 0.8, 2.0], [DX + 60, 0.6, -1.4], 44, f, F(W.os3), 0.0015) }],
};
const KICKS: [number, number][] = [[W.pa, 1.0], [W.estourou, 0.9]];
export const { camAt } = camTools(CAMS, KICKS);

const DOF: Dof[] = [
  { f: 0, cInf: 10 }, { f: F(W.e), cInf: 12 }, { f: F(W.pa), cInf: 9 }, { f: F(W.o2), cInf: 12 }, { f: F(W.sabe), cInf: 3 },
  { f: F(W.e4), cInf: 2 }, { f: F(W.a3), cInf: 3 }, { f: F(W.e7), cInf: 1 }, { f: F(W.e8), cInf: 3 }, { f: F(W.a7), cInf: 10 }, { f: F(W.os3), cInf: 3 },
];
export const dofAt = dofTool(DOF);
