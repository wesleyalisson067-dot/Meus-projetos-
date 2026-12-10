// "O pão de pedra da dona Neide" (por que o pão endurece na geladeira): shot plan, word times, camera, lens.
// The kitchen at the origin (fridge with two hinged doors, the table, the oven), the studio: the x-ray bread (DX), the
// starch chains (DX+10), the bar chart (DX+20), the dance party (DX+30).
import { V3, F, ShotDef, Key, Dof, shotTools, camTools, dofTool, push, zoom, orbit, wordTimes, Wd, clamp01, ramp } from "../common/engine";
import WORDS from "../../../voice/pao/words.json";

export const words = WORDS as Wd[];
export const W = wordTimes(words);
export const TOTAL = 1425;
export const DX = 1000;
export const P = {
  fridge: [1.7, 0, -3.35] as V3, table: [-0.2, 0, -2.0] as V3, oven: [-2.0, 0, -3.55] as V3,
  neide: [0.85, 0, -2.7] as V3, neto: [-0.75, 0, -2.75] as V3,
  xbread: [DX, 0.53, -1.5] as V3, chains: [DX + 10, 1.35, -1.5] as V3, chart: [DX + 20, 0, -1.8] as V3, party: [DX + 30, 0, -2.2] as V3,
};
export const SPOTS: V3[] = [[-1.3, 0, -0.6], [0.2, 0, -1.4], [1.4, 0, -0.4], [-0.6, 0, 0.6], [0.9, 0, 0.9], [-1.6, 0, 0.9]];

export const SHOTS: ShotDef[] = [
  { id: 1, a: 0, b: F(W.e), light: "day", sunAz: 150, sunEl: 50 },                 // the bread goes in the fridge
  { id: 2, a: F(W.e), b: F(W.no), light: "day", sunAz: 150, sunEl: 50 },           // it hardens faster
  { id: 3, a: F(W.no), b: F(W.o3), light: "day", sunAz: 150, sunEl: 50 },          // next day: a stone
  { id: 4, a: F(W.o3), b: F(W.sabe), light: "day", sunAz: 150, sunEl: 50 },        // knock knock
  { id: 5, a: F(W.sabe), b: F(W.quando), light: "day", sunAz: 150, sunEl: 50 },    // hard is not dry
  { id: 6, a: F(W.quando), b: F(W.depois), light: "day", sunAz: 150, sunEl: 50 },  // baking: starch swells, holds water
  { id: 7, a: F(W.depois), b: F(W.e5), light: "day", sunAz: 150, sunEl: 50 },      // cooling: rows, water squeezed out
  { id: 8, a: F(W.e5), b: F(W.e6), light: "day", sunAz: 150, sunEl: 50 },          // fridge: up to 3x faster
  { id: 9, a: F(W.e6), b: F(W.acabou), light: "day", sunAz: 150, sunEl: 50 },      // the party: dancing
  { id: 10, a: F(W.acabou), b: F(W.no3), light: "day", sunAz: 150, sunEl: 50 },    // music stops: into the line
  { id: 11, a: F(W.no3), b: F(W.e8), light: "day", sunAz: 150, sunEl: 50 },        // freezer: nobody moves
  { id: 12, a: F(W.e8), b: F(W.porque), light: "day", sunAz: 150, sunEl: 50 },     // the hot oven trick
  { id: 13, a: F(W.porque), b: F(W.a6), light: "day", sunAz: 150, sunEl: 50 },     // heat undoes the rows
  { id: 14, a: F(W.a6), b: F(W.agora), light: "day", sunAz: 150, sunEl: 50 },      // she learned
  { id: 15, a: F(W.agora), b: F(W.e9), light: "day", sunAz: 150, sunEl: 50 },      // into the freezer
  { id: 16, a: F(W.e9), b: TOTAL, light: "day", sunAz: 150, sunEl: 50 },           // the best toast in the house
];
export const XFADE: Record<number, number> = { 3: 10, 6: 8, 7: 8, 8: 8, 9: 10, 13: 8, 14: 8 };
export const FLASH_AT = [F(W.sabe)];
export const { shotAt, layersAt } = shotTools(SHOTS, XFADE);

// ---------------- timed motions ----------------
/** starch chains: 1 = packed rows (crystal), 0 = swollen and spread */
export const rowsAt = (id: number, t: number) =>
  id === 6 ? 1 - ramp(t, W.incha - 0.15, 1.0) : id === 7 ? ramp(t, W.arrumar - 0.3, 1.4) : id === 13 ? 1 - ramp(t, W.desmancha - 0.2, 1.0) : id === 5 ? 1 : 0;
/** water drops: 1 = between the chains, 0 = squeezed out */
export const waterIn = (id: number, t: number) =>
  id === 6 ? ramp(t, W.segura - 0.2, 0.8) : id === 7 ? 1 - ramp(t, W.espreme - 0.2, 0.9) : id === 13 ? ramp(t, W.desmancha, 1.0) : 0;
/** heat 0..1 (glow) */
export const heatAt = (id: number, t: number) => (id === 6 ? ramp(t, W.assa - 0.2, 0.6) * (1 - ramp(t, W.depois - 0.5, 0.5)) : id === 13 ? ramp(t, W.calor - 0.2, 0.5) : 0);
/** chart bars */
export const barAt = (t: number, k: number) => ramp(t, (k === 1 ? W.geladeira2 : W.ate) - 0.1 + 0.2 * k, 0.9);
/** party: dancing until the music stops, then running into the line */
export const lineAt = (t: number) => ramp(t, W.cada - 0.2, 1.0);
/** the fridge doors */
export const lowerDoor = (id: number, t: number) => (id === 1 ? ramp(t, 0.2, 0.5) * (1 - ramp(t, W.e - 0.5, 0.4)) : id === 2 ? 1 : 0);
export const upperDoor = (id: number, t: number) => (id === 15 ? ramp(t, W.agora - 0.1, 0.4) : 0);

// ---------------- camera ----------------
const CAMS: Record<number, Key[]> = {
  1: [{ f: 0, s: (f) => push([-0.4, 1.5, 1.4], [1.1, 1.15, -3.0], f, 0, 0.002, { fov: 46, roll: 0.02 }) }],
  2: [{ f: F(W.e), s: (f) => push([1.55, 1.15, -1.2], [1.7, 0.95, -3.4], f, F(W.e), 0.002, { fov: 42 }) }],
  3: [{ f: F(W.no), s: (f) => zoom([0.6, 1.55, 0.4], [0.75, 1.3, -2.7], 44, f, F(W.no), 0.002, { roll: -0.02 }) }],
  4: [{ f: F(W.o3), s: (f) => push([-0.6, 1.45, 0.6], [-0.55, 1.0, -2.5], f, F(W.o3), 0.002, { fov: 44 }) }],
  5: [{ f: F(W.sabe), s: (f) => orbit([DX + 0.3, 1.0, 4.0], [DX, 0.6, -1.5], f, F(W.sabe), 3, { fov: 44 }) }],
  6: [{ f: F(W.quando) - 4, s: (f) => zoom([DX + 10, 1.4, 3.6], [DX + 10, 1.3, -1.5], 46, f, F(W.quando), 0.0012) }],
  7: [{ f: F(W.depois) - 4, s: (f) => push([DX + 10.2, 1.4, 3.6], [DX + 10, 1.3, -1.5], f, F(W.depois), 0.001, { fov: 46 }) }],
  8: [{ f: F(W.e5) - 4, s: (f) => push([DX + 20 + 0.3, 1.5, 6.6], [DX + 20, 1.0, -1.8], f, F(W.e5), 0.001, { fov: 50 }) }],
  9: [{ f: F(W.e6), s: (f) => orbit([DX + 30, 2.4, 5.6], [DX + 30, 1.0, -1.8], f, F(W.e6), 4, { fov: 50 }) }],
  10: [{ f: F(W.acabou) - 4, s: (f) => zoom([DX + 30 + 0.4, 2.0, 5.4], [DX + 30, 1.0, -1.6], 50, f, F(W.acabou), 0.0012) }],
  11: [{ f: F(W.no3) - 4, s: (f) => push([DX + 30 - 0.3, 1.6, 4.4], [DX + 30, 1.0, -1.6], f, F(W.no3), 0.0012, { fov: 50, roll: 0.02 }) }],
  12: [{ f: F(W.e8), s: (f) => push([-1.6, 1.0, -1.4], [-2.0, 0.55, -3.5], f, F(W.e8), 0.002, { fov: 44 }) }],
  13: [{ f: F(W.porque) - 4, s: (f) => zoom([DX + 10, 1.4, 3.4], [DX + 10, 1.3, -1.5], 46, f, F(W.porque), 0.0012) }],
  14: [{ f: F(W.a6) - 4, s: (f) => push([0.7, 1.5, 0.3], [0.85, 1.3, -2.7], f, F(W.a6), 0.002, { fov: 44, roll: 0.02 }) }],
  15: [{ f: F(W.agora), s: (f) => push([0.2, 1.75, 0.4], [1.4, 1.4, -3.3], f, F(W.agora), 0.002, { fov: 46 }) }],
  16: [{ f: F(W.e9) - 4, s: (f) => zoom([-0.1, 1.55, 1.6], [-0.1, 1.05, -2.4], 46, f, F(W.e9), 0.0015, { roll: -0.02 }) }],
};
const KICKS: [number, number][] = [[W.toc, 0.4], [W.toc2, 0.4]];
export const { camAt } = camTools(CAMS, KICKS);

const DOF: Dof[] = [
  { f: 0, cInf: 10 }, { f: F(W.e), cInf: 12 }, { f: F(W.no), cInf: 12 }, { f: F(W.sabe), cInf: 3 }, { f: F(W.quando), cInf: 1 },
  { f: F(W.e5), cInf: 2 }, { f: F(W.e6), cInf: 4 }, { f: F(W.e8), cInf: 12 }, { f: F(W.porque), cInf: 1 }, { f: F(W.a6), cInf: 12 }, { f: F(W.e9), cInf: 9 },
];
export const dofAt = dofTool(DOF);
void clamp01;
