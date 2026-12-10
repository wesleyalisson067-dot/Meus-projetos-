// "Seu Zé e o trovão" (por que o raio vem antes do trovão): shot plan, word times, camera, lens.
// The lake at the origin (the rowboat, buoys at 1/2/3 km, far shore with the dock), the dark diagram studio at DX
// (the bolt, the heated air, the shock wave), the football field at DX2.
import { V3, F, ShotDef, Key, Dof, shotTools, camTools, dofTool, push, zoom, orbit, wordTimes, Wd, clamp01, ramp, smooth } from "../common/engine";
import WORDS from "../../../voice/trovao/words.json";

export const words = WORDS as Wd[];
export const W = wordTimes(words);
export const TOTAL = 1335;
export const DX = 1000, DX2 = 1100;
export const P = {
  boat: [0, 0, 0] as V3, ze: [-0.55, 0.12, 0.05] as V3, caio: [0.5, 0.12, 0.05] as V3,
  bolt: [-18, 0, -95] as V3, bolt2: [10, 0, -26] as V3,
  buoys: [[2.5, 0, -25], [3.5, 0, -50], [4.5, 0, -75]] as V3[],
  sbolt: [DX, 0, -3] as V3,
  player: [DX2 + 0.5, 0, -16] as V3, fan: [DX2 - 0.75, 0, -3.2] as V3,
};
const STORM = { sky: ["#5d6a80", "#4d586e", "#3d465a", "#30384a", "#262c3a"], fog: "#5d6a80", fogNear: 30, fogFar: 330, dim: 0.62, cloudTint: "#6a7088" };
const NIGHT = { sky: ["#2a3458", "#232c4c", "#1c2340", "#161c34", "#10142a"], fog: "#2a3458", fogNear: 40, fogFar: 400, dim: 0.55, clouds: false };

export const SHOTS: ShotDef[] = [
  { id: 1, a: 0, b: F(W.ele), light: "day", sunAz: 140, sunEl: 40, ...STORM },              // hook: Zé counting on his fingers
  { id: 2, a: F(W.ele), b: F(W.quando), light: "day", sunAz: 120, sunEl: 50 },              // fishing on a sunny lake
  { id: 3, a: F(W.quando), b: F(W.seu2), light: "day", sunAz: 140, sunEl: 40, ...STORM },   // the sky darkens; flash
  { id: 4, a: F(W.seu2), b: F(W.ai), light: "day", sunAz: 140, sunEl: 40, ...STORM },       // counting 1..9
  { id: 5, a: F(W.ai), b: F(W.tres2), light: "day", sunAz: 140, sunEl: 40, ...STORM },      // the thunder
  { id: 6, a: F(W.tres2), b: F(W.sabe), light: "day", sunAz: 140, sunEl: 40, ...STORM },    // 3 km, there's time
  { id: 7, a: F(W.sabe), b: F(W.o4), light: "day", sunAz: 150, sunEl: 50, ...NIGHT },       // born at the same instant
  { id: 8, a: F(W.o4), b: F(W.o6), light: "day", sunAz: 150, sunEl: 50, ...NIGHT },         // 30 000 degrees, 5x the sun
  { id: 9, a: F(W.o6), b: F(W.so2), light: "day", sunAz: 150, sunEl: 50, ...NIGHT },        // the air explodes: thunder
  { id: 10, a: F(W.so2), b: F(W.e6), light: "day", sunAz: 140, sunEl: 40, ...STORM },       // light now, sound on foot
  { id: 11, a: F(W.e6), b: F(W.remaram), light: "day", sunAz: 130, sunEl: 50 },             // the football analogy
  { id: 12, a: F(W.remaram), b: F(W.no3), light: "day", sunAz: 140, sunEl: 40, ...STORM },  // rowing to the shore
  { id: 13, a: F(W.no3), b: F(W.e8), light: "day", sunAz: 140, sunEl: 40, ...STORM },       // another flash: "um"
  { id: 14, a: F(W.e8), b: TOTAL, light: "day", sunAz: 140, sunEl: 40, ...STORM },          // never rowed so fast
];
export const XFADE: Record<number, number> = { 3: 16, 8: 8, 9: 6, 11: 10, 12: 10 };
export const FLASH_AT = [F(W.clarao) - 1, F(W.sabe), F(W.clarao2) - 1];
export const { shotAt, layersAt } = shotTools(SHOTS, XFADE);

// ---------------- timed motions ----------------
/** the count on Zé's fingers (0 = none) */
export const countAt = (t: number) => {
  if (t < W.um - 0.05) return 0;
  if (t < W.dois - 0.05) return 1;
  if (t < W.tres - 0.05) return 2;
  if (t < W.ate) return 3;
  return Math.min(9, 3 + Math.floor(((t - W.ate) / (W.nove - W.ate)) * 6) + 1);
};
/** the bolt is visible (flicker) */
export const boltOn = (t: number, t0: number) => t >= t0 - 0.03 && t < t0 + 0.45 && Math.floor((t - t0) * 20) % 3 !== 2;
/** heated air halo radius (shot 8/9) */
export const heatAt = (t: number) => 0.12 + 0.25 * ramp(t, W.esquenta - 0.1, 1.2);
export const blastAt = (t: number) => clamp01((t - (W.explode - 0.1)) / 0.9);
/** sound front distance from the far bolt (shot 10): walks toward the boat */
export const soundAt = (t: number) => clamp01((t - (W.som - 0.1)) / (W.quilometro + 0.4 - W.som));
/** boat x on the way to the shore (shots 12-14) */
export const rowAt = (t: number) => Math.min(11.5, t < W.remaram ? 0 : (t - W.remaram) * 0.5 + (t > W.e8 ? (t - W.e8) ** 2 * 1.1 : 0));
export const kickBall = (t: number) => clamp01((t - (W.chutar - 0.05)) / 1.2);

// ---------------- camera ----------------
const S = P.sbolt;
const CAMS: Record<number, Key[]> = {
  1: [{ f: 0, s: (f) => push([1.4, 1.4, 4.4], [-0.1, 0.8, 0], f, 0, 0.003, { fov: 40, roll: 0.02 }) }],
  2: [{ f: F(W.ele), s: (f) => zoom([6, 3.2, 11], [0, 0.6, 0], 40, f, F(W.ele), 0.0015) }],
  3: [{ f: F(W.quando) - 8, s: (f) => zoom([3.5, 1.6, 8], [-6, 6, -60], 46, f, F(W.quando), 0.0012, { roll: -0.02 }) }],
  4: [{ f: F(W.seu2), s: (f) => push([0.2, 1.35, 4.3], [0.0, 0.8, 0], f, F(W.seu2), 0.0025, { fov: 40 }) }],
  5: [{ f: F(W.ai), s: (f) => zoom([2.5, 1.0, 5.5], [-5, 7, -60], 48, f, F(W.ai), 0.002, { roll: 0.03 }) }],
  6: [{ f: F(W.tres2), s: (f) => push([-1.0, 1.3, 3.3], [-0.5, 0.9, 0], f, F(W.tres2), 0.003, { fov: 40 }) }],
  7: [{ f: F(W.sabe), s: (f) => orbit([S[0] + 1.2, 2.4, 6.5], [S[0], 2.4, S[2]], f, F(W.sabe), -2, { fov: 44 }) }],
  8: [{ f: F(W.o4) - 4, s: (f) => zoom([S[0] + 0.4, 2.2, 1.8], [S[0] + 0.3, 2.3, S[2]], 40, f, F(W.o4), 0.002) }],
  9: [{ f: F(W.o6) - 3, s: (f) => zoom([S[0], 2.3, 4.5], [S[0], 2.3, S[2]], 46, f, F(W.o6), 0.0015) }],
  10: [{ f: F(W.so2), s: (f) => zoom([1.2, 1.9, 4.5], [-6, 3, -80], 46, f, F(W.so2), 0.0012) }],
  11: [{ f: F(W.e6) - 5, s: (f) => zoom([DX2 - 0.2, 1.45, 1.4], [DX2 + 0.2, 0.9, -16], 36, f, F(W.e6), 0.002) }],
  12: [{ f: F(W.remaram) - 5, s: (f) => zoom([3.5, 2.0, 6.5], [0.8, 0.6, 0], 42, f, F(W.remaram), 0.0015) }],
  13: [{ f: F(W.no3) - 5, s: (f) => { const x = rowAt(f / 30); return push([x + 1.6, 1.4, 4.0], [x - 0.2, 0.85, 0], f, F(W.no3), 0.002, { fov: 42 }); } }],
  14: [{ f: F(W.e8), s: (f) => { const x = rowAt(f / 30); return { pos: [x - 1.8, 1.7, 5.2], look: [x + 0.6, 0.75, 0], fov: 44, roll: 0.04 }; } }],
};
const KICKS: [number, number][] = [[W.clarao, 0.4], [W.trovao, 0.9], [W.explode, 0.8], [W.clarao2, 0.6], [W.um2 + 0.1, 0.5]];
export const { camAt } = camTools(CAMS, KICKS);

const DOF: Dof[] = [
  { f: 0, cInf: 9 }, { f: F(W.ele), cInf: 0 }, { f: F(W.quando), cInf: 0 }, { f: F(W.seu2), cInf: 10 }, { f: F(W.ai), cInf: 0 },
  { f: F(W.tres2), cInf: 11 }, { f: F(W.sabe), cInf: 0 }, { f: F(W.so2), cInf: 0 }, { f: F(W.e6), cInf: 4 },
  { f: F(W.remaram), cInf: 2 }, { f: F(W.no3), cInf: 8 }, { f: F(W.e8), cInf: 3 },
];
export const dofAt = dofTool(DOF);
void smooth;
