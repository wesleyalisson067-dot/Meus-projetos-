// "O piruá do seu Ademar" (por que a pipoca estoura): shot plan, word times, camera, lens.
// The square at the origin (the popcorn cart), the studio at DX (the x-ray kernel next to a pressure cooker, the
// popped kernel) and DX+10 (the two piruás: dry and cracked).
import { V3, F, ShotDef, Key, Dof, shotTools, camTools, dofTool, push, zoom, orbit, wordTimes, Wd, clamp01, ramp } from "../common/engine";
import WORDS from "../../../voice/pipoca/words.json";

export const words = WORDS as Wd[];
export const W = wordTimes(words);
export const TOTAL = 1275;
export const DX = 1000;
export const P = {
  cart: [0, 0, -3] as V3, ademar: [-1.05, 0, -3.1] as V3, client: [1.3, 0, -2.0] as V3,
  kids: [[-2.2, 0, -2.0], [-2.8, 0, -2.9], [2.4, 0, -3.1]] as V3[],
  kernel: [DX, 0.25, -1.5] as V3, cooker: [DX - 1.25, 0, -1.9] as V3,
  dry: [DX + 10 - 0.55, 0.15, -1.5] as V3, cracked: [DX + 10 + 0.55, 0.15, -1.5] as V3,
};
/** kernel height and max radius (studio scale) */
export const KH = 1.6, KR = 0.55;

export const SHOTS: ShotDef[] = [
  { id: 1, a: 0, b: F(W.mas), light: "day", sunAz: 130, sunEl: 48 },              // the famous popcorn
  { id: 2, a: F(W.mas), b: F(W.um), light: "day", sunAz: 130, sunEl: 48 },        // the piruá at the bottom of the bag
  { id: 3, a: F(W.um), b: F(W.sabe), light: "day", sunAz: 130, sunEl: 48 },       // the client demands an explanation
  { id: 4, a: F(W.sabe), b: F(W.dentro), light: "day", sunAz: 150, sunEl: 50 },   // a kernel = a pressure cooker
  { id: 5, a: F(W.dentro), b: F(W.no2), light: "day", sunAz: 150, sunEl: 50 },    // a drop of water, a hard shell
  { id: 6, a: F(W.no2), b: F(W.a3), light: "day", sunAz: 150, sunEl: 50 },        // fire: steam with nowhere to go
  { id: 7, a: F(W.a3), b: F(W.la2), light: "day", sunAz: 150, sunEl: 50 },        // pressure ~10x
  { id: 8, a: F(W.la2), b: F(W.o3), light: "day", sunAz: 150, sunEl: 50 },        // 180 degrees: POP
  { id: 9, a: F(W.o3), b: F(W.e6), light: "day", sunAz: 150, sunEl: 50 },         // the starch puffs into foam
  { id: 10, a: F(W.e6), b: F(W.o6), light: "day", sunAz: 150, sunEl: 50 },        // the piruá: too dry or cracked
  { id: 11, a: F(W.o6), b: F(W.seu2), light: "day", sunAz: 150, sunEl: 50 },      // the steam leaks: never whistles
  { id: 12, a: F(W.seu2), b: F(W.agora), light: "day", sunAz: 130, sunEl: 48 },   // Ademar has an idea
  { id: 13, a: F(W.agora), b: F(W.pelo), light: "day", sunAz: 130, sunEl: 48 },   // "crocante"
  { id: 14, a: F(W.pelo), b: TOTAL, light: "day", sunAz: 130, sunEl: 48 },        // twice the price
];
export const XFADE: Record<number, number> = { 5: 10, 6: 8, 7: 8, 10: 10, 11: 10, 13: 10 };
export const FLASH_AT = [F(W.sabe), F(W.poc) - 1];
export const { shotAt, layersAt } = shotTools(SHOTS, XFADE);

// ---------------- timed motions ----------------
/** heat 0..1 (flame size) */
export const fireAt = (t: number) => ramp(t, W.fogo - 0.2, 0.5);
/** steam 0..1 inside the kernel */
export const steamAt = (t: number) => ramp(t, W.vapor - 0.2, 0.8);
/** pressure 0..1 (gauge) */
export const pressAt = (t: number) => (t < W.a3 ? 0.15 * steamAt(t) : t < W.poc ? 0.15 + 0.85 * clamp01((t - W.a3) / (W.poc - W.a3)) : 0);
/** pop 0..1 */
export const popAt = (t: number) => clamp01((t - (W.poc - 0.04)) / 0.35);
/** leak pressure in the cracked piruá stays low */
export const leakAt = (t: number) => 0.12 + 0.04 * Math.sin(t * 3);

// ---------------- camera ----------------
const K = P.kernel;
const CAMS: Record<number, Key[]> = {
  1: [{ f: 0, s: (f) => push([0.2, 1.7, 5.0], [0.0, 1.1, -3.0], f, 0, 0.0025, { fov: 44, roll: 0.02 }) }],
  2: [{ f: F(W.mas), s: (f) => push([1.6, 1.45, 1.4], [0.95, 1.1, -2.2], f, F(W.mas), 0.003, { fov: 40 }) }],
  3: [{ f: F(W.um), s: (f) => zoom([0.3, 1.5, 3.4], [0.12, 1.2, -2.6], 44, f, F(W.um), 0.002, { roll: -0.02 }) }],
  4: [{ f: F(W.sabe), s: (f) => orbit([K[0] - 0.55, 1.3, 4.4], [K[0] - 0.6, 0.95, K[2]], f, F(W.sabe), 2.5, { fov: 42 }) }],
  5: [{ f: F(W.dentro) - 5, s: (f) => push([K[0] + 0.1, 1.15, 2.2], [K[0], 1.05, K[2]], f, F(W.dentro), 0.002, { fov: 42 }) }],
  6: [{ f: F(W.no2) - 4, s: (f) => zoom([K[0] - 0.1, 0.95, 2.6], [K[0], 0.9, K[2]], 42, f, F(W.no2), 0.002) }],
  7: [{ f: F(W.a3) - 4, s: (f) => push([K[0] + 0.3, 1.1, 2.4], [K[0] + 0.15, 1.05, K[2]], f, F(W.a3), 0.003, { fov: 42, roll: 0.02 }) }],
  8: [{ f: F(W.la2) - 4, s: (f) => zoom([K[0], 1.1, 2.8], [K[0], 1.05, K[2]], 42, f, F(W.la2), 0.003) }],
  9: [{ f: F(W.o3), s: (f) => orbit([K[0] + 0.5, 1.25, 3.2], [K[0], 1.1, K[2]], f, F(W.o3), -4, { fov: 42 }) }],
  10: [{ f: F(W.e6) - 5, s: (f) => zoom([DX + 10, 0.95, 3.6], [DX + 10, 0.6, -1.5], 40, f, F(W.e6), 0.0012) }],
  11: [{ f: F(W.o6) - 5, s: (f) => push([P.cracked[0] + 0.15, 0.9, 1.9], [P.cracked[0], 0.66, -1.5], f, F(W.o6), 0.0025, { fov: 40 }) }],
  12: [{ f: F(W.seu2), s: (f) => push([-0.55, 1.5, -0.4], [-1.05, 1.3, -3.1], f, F(W.seu2), 0.003, { fov: 40, roll: 0.02 }) }],
  13: [{ f: F(W.agora) - 5, s: (f) => zoom([0.4, 1.45, 2.4], [-0.2, 1.2, -3.0], 42, f, F(W.agora), 0.002) }],
  14: [{ f: F(W.pelo), s: (f) => push([-0.2, 1.5, 3.2], [0.1, 1.15, -3.0], f, F(W.pelo), 0.003, { fov: 44, roll: -0.03 }) }],
};
const KICKS: [number, number][] = [[W.exigiu, 0.3], [W.poc, 1.0], [W.dobro, 0.5]];
export const { camAt } = camTools(CAMS, KICKS);

const DOF: Dof[] = [
  { f: 0, cInf: 8 }, { f: F(W.mas), cInf: 13 }, { f: F(W.um), cInf: 10 }, { f: F(W.sabe), cInf: 3 }, { f: F(W.dentro), cInf: 2 },
  { f: F(W.e6), cInf: 3 }, { f: F(W.o6), cInf: 8 }, { f: F(W.seu2), cInf: 13 }, { f: F(W.agora), cInf: 9 }, { f: F(W.pelo), cInf: 9 },
];
export const dofAt = dofTool(DOF);
