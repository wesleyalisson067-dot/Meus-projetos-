// "O chef que chorou": shot plan, word times, camera, lens. The contest stage at the origin (Brutus's station, the
// jurors' table), the diagram studio from DX (the cut-away onion, the x-ray cell with its two drawers, the giant eye,
// the normal x cold onions).
import { FPS, V3, F, ShotDef, Key, Dof, shotTools, camTools, dofTool, push, zoom, orbit, wordTimes, Wd } from "../common/engine";
import WORDS from "../../../voice/cebola/words.json";

export const words = WORDS as Wd[];
export const W = wordTimes(words);
export const TOTAL = 1330;
export const DX = 1000;
export const P = {
  chef: [0, 0, -3.1] as V3, board: [0, 0.93, -2.45] as V3, eye: [0.02, 1.43, -3.05] as V3,
  jur: [[2.5, 0, -1.3], [3.3, 0, -1.3], [4.1, 0, -1.3]] as V3[],
  onion: [DX, 0.95, -1.5] as V3, cell: [DX + 10, 1.3, -1.5] as V3, bigEye: [DX + 20, 1.4, -1.5] as V3,
  oN: [DX + 30 - 0.45, 0.32, -1.5] as V3, oG: [DX + 30 + 0.45, 0.32, -1.5] as V3,
};
export const ONION_R = 0.85;
export const CELL = { w: 1.1, h: 1.6, d: 0.5 };

export const SHOTS: ShotDef[] = [
  { id: 1, a: 0, b: 135, light: "day", sunAz: 140, sunEl: 50 },   // hook: Brutus sobbing at the final
  { id: 2, a: 135, b: F(W.na2), light: "day", sunAz: 140, sunEl: 50 },  // 30 years, never a tear
  { id: 3, a: F(W.na2), b: F(W.na3), light: "day", sunAz: 140, sunEl: 55 }, // 10 onions in a minute
  { id: 4, a: F(W.na3), b: F(W.os), light: "day", sunAz: 140, sunEl: 50 },  // eyes fill, sobbing
  { id: 5, a: F(W.os), b: F(W.sabe), light: "day", sunAz: 150, sunEl: 50 }, // the jurors cry, score 10
  { id: 6, a: F(W.sabe), b: F(W.dentro), light: "day", sunAz: 150, sunEl: 50 },  // the onion is a trap
  { id: 7, a: F(W.dentro), b: F(W.quando), light: "day", sunAz: 150, sunEl: 50 }, // two drawers
  { id: 8, a: F(W.quando), b: F(W.voa), light: "day", sunAz: 150, sunEl: 50 }, // the knife breaks the cell, gas
  { id: 9, a: F(W.voa), b: F(W.o4), light: "day", sunAz: 140, sunEl: 50 },    // the gas flies to the eye
  { id: 10, a: F(W.o4), b: F(W.e5), light: "day", sunAz: 150, sunEl: 50 },  // the giant eye burns and cries
  { id: 11, a: F(W.e5), b: F(W.por2), light: "day", sunAz: 150, sunEl: 50 },  // the onion's alarm
  { id: 12, a: F(W.por2), b: F(W.e6), light: "day", sunAz: 150, sunEl: 50 }, // cold onion: less gas
  { id: 13, a: F(W.e6), b: F(W.no2), light: "day", sunAz: 150, sunEl: 50 },   // sharp knife
  { id: 14, a: F(W.no2), b: F(W.e7), light: "day", sunAz: 140, sunEl: 50 },  // next year: cold onion
  { id: 15, a: F(W.e7), b: TOTAL, light: "day", sunAz: 140, sunEl: 50 },   // nobody cried: he lost
];
export const XFADE: Record<number, number> = { 7: 10, 8: 6, 11: 10, 12: 10, 13: 8, 14: 10 };
export const FLASH_AT = [F(W.sabe)];
export const { shotAt, layersAt } = shotTools(SHOTS, XFADE);

// ---------------- timed motions ----------------
/** tears 0..1 on Brutus */
export const tearsAt = (t: number) => (t < W.terceira ? 0 : t < W.quinta ? 0.45 : 1);
/** the chopping knife: 0 up .. 1 down, fast strokes */
export const chopAt = (t: number) => { const u = (t * 5.5) % 1; return u < 0.5 ? u * 2 : 2 - u * 2; };
/** the cell: knife slash 0..1, shelf break 0..1, mixing 0..1, gas 0..1 */
export const slashAt = (t: number) => Math.max(0, Math.min(1, (t - (W.rompe - 0.25)) / 0.35));
export const breakAt = (t: number) => Math.max(0, Math.min(1, (t - W.rompe) / 0.6));
export const mixAt = (t: number) => Math.max(0, Math.min(1, (t - (W.misturam - 0.2)) / 0.7));
export const gasAt = (t: number) => Math.max(0, Math.min(1, (t - (W.gas - 0.2)) / 0.5));
export const rednessAt = (t: number) => Math.max(0, Math.min(1, (t - (W.ardencia - 0.2)) / 0.5));
export const cryAt = (t: number) => Math.max(0, Math.min(1, (t - (W.abre - 0.1)) / 0.4));

// ---------------- camera ----------------
const O = P.onion, C = P.cell, E = P.bigEye;
const CAMS: Record<number, Key[]> = {
  1: [{ f: 0, s: (f) => push([0.6, 1.5, 0.6], [0.3, 1.2, -3.0], f, 0, 0.003, { fov: 42, roll: 0.02 }) }],
  2: [{ f: 135, s: (f) => zoom([0.0, 1.5, 0.3], [0.0, 1.3, -3.1], 38, f, 135, 0.003, { roll: -0.02 }) }],
  3: [{ f: F(W.na2), s: (f) => push([0.25, 1.65, -1.2], [0.0, 0.95, -2.45], f, F(W.na2), 0.003, { fov: 40 }) }],
  4: [{ f: F(W.na3), s: (f) => push([0.0, 1.45, -0.8], [0.0, 1.38, -3.1], f, F(W.na3), 0.004, { fov: 40, roll: 0.02 }) }],
  5: [{ f: F(W.os), s: (f) => zoom([3.3, 1.6, 2.9], [3.3, 1.28, -1.3], 46, f, F(W.os), 0.0025) }],
  6: [{ f: F(W.sabe), s: (f) => orbit([DX + 0.6, 1.3, 2.4], [O[0], 1.0, O[2]], f, F(W.sabe), -3, { fov: 42 }) }],
  7: [{ f: F(W.dentro) - 5, s: (f) => zoom([C[0], 1.32, 3.4], [C[0], 1.3, C[2]], 42, f, F(W.dentro), 0.0015) }],
  8: [
    { f: F(W.quando) - 3, s: (f) => zoom([C[0] + 0.15, 1.35, 3.2], [C[0], 1.32, C[2]], 42, f, F(W.quando), 0.0015) },
    { f: F(W.gas) - 6, dur: 20, s: (f) => zoom([C[0], 1.6, 3.6], [C[0], 1.75, C[2]], 44, f, F(W.gas), 0.0015) },
  ],
  9: [{ f: F(W.voa), s: (f) => push([0.9, 1.35, -0.9], [0.0, 1.2, -2.8], f, F(W.voa), 0.004, { fov: 42, roll: -0.02 }) }],
  10: [{ f: F(W.o4), s: (f) => zoom([E[0], 1.35, 1.7], [E[0], 1.3, E[2]], 40, f, F(W.o4), 0.0022) }],
  11: [{ f: F(W.e5) - 5, s: (f) => zoom([O[0] - 0.3, 1.25, 2.6], [O[0], 1.25, O[2]], 42, f, F(W.e5), 0.002, { roll: 0.02 }) }],
  12: [{ f: F(W.por2) - 5, s: (f) => zoom([DX + 30, 1.05, 3.4], [DX + 30, 0.95, -1.5], 42, f, F(W.por2), 0.0015) }],
  13: [{ f: F(W.e6) - 4, s: (f) => push([P.oG[0] + 0.15, 0.8, 1.3], [P.oG[0], 0.5, P.oG[2]], f, F(W.e6), 0.003, { fov: 40 }) }],
  14: [{ f: F(W.no2) - 5, s: (f) => push([0.6, 1.5, 0.4], [0.3, 1.2, -2.9], f, F(W.no2), 0.003, { fov: 42 }) }],
  15: [
    { f: F(W.e7), s: (f) => zoom([3.3, 1.6, 2.9], [3.3, 1.28, -1.3], 46, f, F(W.e7), 0.002) },
    { f: F(W.nenhum) - 4, cut: true, s: (f) => push([0.0, 1.45, -0.7], [0.0, 1.36, -3.1], f, F(W.nenhum), 0.004, { fov: 40, roll: 0.03 }) },
  ],
};
const KICKS: [number, number][] = [[W.chorou, 0.4], [W.rompe, 0.6], [W.alarme, 0.35], [W.perdeu, 0.5]];
export const { camAt } = camTools(CAMS, KICKS);

const DOF: Dof[] = [
  { f: 0, cInf: 9 }, { f: 135, cInf: 13 }, { f: F(W.na2), cInf: 11 }, { f: F(W.na3), cInf: 14 }, { f: F(W.os), cInf: 9 },
  { f: F(W.sabe), cInf: 3 }, { f: F(W.dentro), cInf: 2 }, { f: F(W.voa), cInf: 10 }, { f: F(W.o4), cInf: 2 },
  { f: F(W.e5), cInf: 3 }, { f: F(W.por2), cInf: 3 }, { f: F(W.e6), cInf: 8 }, { f: F(W.no2), cInf: 9 },
  { f: F(W.e7), cInf: 9 }, { f: F(W.nenhum) - 4, cInf: 14 },
];
export const dofAt = dofTool(DOF);
export { FPS };
