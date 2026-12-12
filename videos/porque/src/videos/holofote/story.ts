// "Por que a gente sente vergonha de um erro que ninguém viu?" (efeito holofote): shot plan, failure, camera, lens.
// The classroom at the origin, the house (bedroom at night) at HX, the dark spotlight stage at DX.
import { V3, F, ShotDef, Key, Dof, shotTools, camTools, dofTool, push, zoom, orbit, wordTimes, Wd } from "../common/engine";
import { failEnd, FailDef, IconDef } from "../common/Short";
import WORDS from "../../../voice/holofote/words.json";

export const words = WORDS as Wd[];
export const W = wordTimes(words);
export const TOTAL = F(46.79 + 0.6);
export const DX = 1000, HX = -60;

const fail = (resume: number, back: number): FailDef => ({ at: resume - 1.45, back });
export const FAILS: FailDef[] = [fail(W.e2, W.mas - 0.25)];
export const E1 = failEnd(FAILS[0]);
export const ICONS: IconDef[] = [
  { a: W.a - 0.05, b: W.voce3, kind: "ff" }, { a: W.voce3, b: W.ninguem, kind: "pause" }, { a: W.ninguem, b: W.ninguem + 0.9, kind: "play" },
];
export const PARTY = W.parabens, CTA = W.comenta;

const IN = { sky: ["#eef4ea", "#e6efe2", "#deead8", "#d6e4d0", "#cfe0c8"], clouds: false, fog: "#eef4ea" };
const NIGHT = { sky: ["#1a2048", "#161c40", "#121838", "#0e1430", "#0a1028"], clouds: false, fog: "#1a2048", dim: 0.62 };
const DARK = { sky: ["#1c1a2a", "#181624", "#14121e", "#100e18", "#0c0a14"], clouds: false, fog: "#1c1a2a", dim: 0.78 };
export const SHOTS: ShotDef[] = [
  { id: 1, a: 0, b: F(W.o), light: "day", sunAz: 140, sunEl: 55, ...IN },                 // in the doorway, with style
  { id: 2, a: F(W.o), b: F(W.mas), light: "day", sunAz: 140, sunEl: 55, ...IN },          // walks in firm
  { id: 3, a: F(W.mas), b: F(E1), light: "day", sunAz: 140, sunEl: 55, ...IN },           // trips in front of everyone
  { id: 4, a: F(E1), b: F(W.e3), light: "day", sunAz: 150, sunEl: 40, ...NIGHT },         // at night, in bed: everybody saw
  { id: 5, a: F(W.e3), b: F(W.esse), light: "day", sunAz: 160, sunEl: 60, ...DARK },      // the light on you, every detail
  { id: 6, a: F(W.esse), b: F(W.num), light: "day", sunAz: 160, sunEl: 60, ...DARK },     // EFEITO HOLOFOTE
  { id: 7, a: F(W.num), b: F(W.sabe), light: "day", sunAz: 140, sunEl: 55, ...IN },       // the t-shirt experiment
  { id: 8, a: F(W.sabe), b: F(W.ninguem), light: "day", sunAz: 160, sunEl: 60, ...DARK }, // everyone has a spotlight
  { id: 9, a: F(W.ninguem), b: F(W.parabens), light: "day", sunAz: 140, sunEl: 55, ...IN }, // all busy with their hair
  { id: 10, a: F(W.parabens), b: TOTAL, light: "golden", sunAz: 150, sunEl: 30, ...IN },  // party
];
export const XFADE: Record<number, number> = {};
export const FLASH_AT = [F(W.parabens)];
export const { shotAt, layersAt } = shotTools(SHOTS, XFADE);

// ---------------- the walk in (classroom coordinates) ----------------
export const DOOR: V3 = [-3.9, 0, -2.8];
export const PATH_IN: V3[] = [[-4.5, 0, -2.8], [-3.45, 0, -2.85], [-3.0, 0, -3.4]];
export const T_IN0 = W.entrar - 0.1, T_IN1 = W.tropeca + 0.05;
/** seated students: [row, col, outfit index] */
export const SEATED: [number, number, number][] = [[0, 0, 0], [0, 1, 1], [0, 2, 2], [0, 3, 3], [1, 0, 5], [1, 1, 6], [1, 3, 7], [2, 1, 2], [2, 2, 0], [2, 3, 1]];
export const SPOTS: V3[] = [[DX - 1.6, 0, -1.6], [DX - 0.55, 0, -2.3], [DX + 0.55, 0, -2.3], [DX + 1.6, 0, -1.6], [DX, 0, -0.9]];

// ---------------- camera ----------------
const L = (x: number, y: number, z: number): V3 => [x, y, z];
const CAMS: Record<number, Key[]> = {
  1: [{ f: 0, s: (f) => zoom(L(-1.9, 1.55, -0.4), L(-3.7, 1.15, -2.75), 48, f, 0, 0.003, { roll: 0.03 }) }],
  2: [
    { f: F(W.o), s: (f) => push(L(2.4, 2.4, -4.4), L(-1.7, 0.9, -1.7), f, F(W.o), 0.0016, { fov: 56 }) },
    { f: F(W.entrar) - 3, cut: true, s: (f) => push(L(-1.4, 1.7, -4.3), L(-3.5, 1.0, -2.9), f, F(W.entrar), 0.002, { fov: 50 }) },
  ],
  3: [
    { f: F(W.mas), s: (f) => zoom(L(0.0, 1.8, -4.6), L(-3.35, 0.5, -3.95), 50, f, F(W.mas), 0.002, { roll: -0.03 }) },
    { f: F(W.frente) - 3, cut: true, s: (f) => push(L(-2.2, 2.3, -4.6), L(-0.6, 0.85, -1.3), f, F(W.frente), 0.0022, { fov: 56 }) },
  ],
  4: [
    { f: F(E1), s: (f) => zoom(L(HX + 3.35, 2.75, -1.4), L(HX + 2.8, 0.5, -3.3), 52, f, F(E1), 0.0025) },
    { f: F(W.parece) - 3, cut: true, s: (f) => push(L(HX + 3.1, 1.85, -2.6), L(HX + 2.85, 0.6, -3.8), f, F(W.parece), 0.003, { fov: 50, roll: 0.04 }) },
  ],
  5: [
    { f: F(W.e3), s: (f) => push(L(DX, 2.6, 5.4), L(DX, 1.2, -1.4), f, F(W.e3), 0.0018, { fov: 50 }) },
    { f: F(W.luz) - 3, cut: true, s: (f) => zoom(L(DX + 0.6, 0.6, 3.2), L(DX, 2.4, -1.4), 54, f, F(W.luz), 0.003, { roll: 0.04 }) },
    { f: F(W.detalhe) - 3, cut: true, s: (f) => push(L(DX + 0.3, 1.35, 1.2), L(DX, 1.05, -1.4), f, F(W.detalhe), 0.003, { fov: 46 }) },
  ],
  6: [{ f: F(W.esse), s: (f) => push(L(DX - 0.4, 1.6, 3.4), L(DX, 1.7, -1.4), f, F(W.esse), 0.004, { fov: 52, roll: -0.03 }) }],
  7: [
    { f: F(W.num), s: (f) => push(L(2.8, 2.5, -4.5), L(-1.5, 0.9, -1.4), f, F(W.num), 0.0016, { fov: 58 }) },
    { f: F(W.camiseta) - 3, cut: true, s: (f) => zoom(L(-1.4, 1.5, -3.9), L(-3.0, 1.05, -3.3), 46, f, F(W.camiseta), 0.004) },
    { f: F(W.eles) - 3, cut: true, s: (f) => push(L(-2.6, 2.5, -4.6), L(0.2, 0.8, -0.6), f, F(W.eles), 0.0018, { fov: 58 }) },
  ],
  8: [
    { f: F(W.sabe), s: (f) => orbit(L(DX, 3.0, 5.6), L(DX, 1.1, -1.6), f, F(W.sabe), 3, { fov: 54 }) },
    { f: F(W.apontado) - 3, cut: true, s: (f) => zoom(L(DX - 1.1, 1.45, 0.6), L(DX - 1.6, 1.2, -1.6), 46, f, F(W.apontado), 0.004, { roll: 0.03 }) },
  ],
  9: [
    { f: F(W.ninguem), s: (f) => push(L(2.4, 2.2, -4.4), L(-1.5, 0.95, -1.6), f, F(W.ninguem), 0.002, { fov: 56 }) },
    { f: F(W.preocupado) - 3, cut: true, s: (f) => zoom(L(0.9, 1.5, -4.0), L(-0.4, 1.0, -1.2), 50, f, F(W.preocupado), 0.003, { roll: -0.03 }) },
  ],
  10: [{ f: F(W.parabens), s: (f) => zoom(L(-0.3, 1.9, -4.4), L(0, 1.05, -1.95), 54, f, F(W.parabens), 0.002, { roll: 0.03 }) }],
};
const KICKS: [number, number][] = [[W.tropeca + 0.1, 0.7], [W.viu, 0.3], [W.luz, 0.3], [W.holofote, 0.4], [W.verdade, 0.3], [W.parabens, 0.4]];
export const { camAt } = camTools(CAMS, KICKS);

const DOF: Dof[] = [
  { f: 0, cInf: 12 }, { f: F(W.o), cInf: 6 }, { f: F(W.entrar), cInf: 11 }, { f: F(W.mas), cInf: 12 }, { f: F(W.frente), cInf: 6 },
  { f: F(E1), cInf: 9 }, { f: F(W.parece), cInf: 14 }, { f: F(W.e3), cInf: 4 }, { f: F(W.detalhe), cInf: 12 }, { f: F(W.esse), cInf: 8 },
  { f: F(W.num), cInf: 5 }, { f: F(W.camiseta), cInf: 12 }, { f: F(W.eles), cInf: 5 }, { f: F(W.sabe), cInf: 4 }, { f: F(W.apontado), cInf: 12 },
  { f: F(W.ninguem), cInf: 7 }, { f: F(W.preocupado), cInf: 10 }, { f: F(W.parabens), cInf: 9 },
];
export const dofAt = dofTool(DOF);
