// "Por que a gente esquece o que ia fazer quando entra em outro cômodo?": shot plan, failures, camera, lens.
// The house at the origin (living room | doorway | bedroom), the studio at DX: the brain + episodes (DX), the drawers
// (DX + 8), the 2011 experiment lanes (DX + 16).
import { V3, F, ShotDef, Key, Dof, shotTools, camTools, dofTool, push, zoom, orbit, wordTimes, Wd } from "../common/engine";
import { failEnd, FailDef, IconDef } from "../common/Short";
import WORDS from "../../../voice/comodo/words.json";

export const words = WORDS as Wd[];
export const W = wordTimes(words);
export const TOTAL = F(52.05 + 0.6);
export const DX = 1000;
export const P = { brain: [DX, 1.45, -1.3] as V3, drawers: [DX + 8, 0, -1.4] as V3, lanes: [DX + 16, 0, -1.4] as V3 };

/** a failure: the picture freezes 1.45 s before the word that resumes the narration */
const fail = (resume: number, back: number): FailDef => ({ at: resume - 1.45, back });
export const FAILS: FailDef[] = [fail(W.e4, W.mas - 0.15), fail(W.ai, W.mas2 - 0.1)];
export const E1 = failEnd(FAILS[0]), E2 = failEnd(FAILS[1]);
export const ICONS: IconDef[] = [{ a: E1, b: W.entao, kind: "pause" }, { a: W.entao, b: W.entao + 0.9, kind: "play" }, { a: E2, b: E2 + 0.9, kind: "play" }];
export const PARTY = W.parabens, CTA = W.comenta;

const IN = { sky: ["#f6e8cf", "#f3e0c4", "#efd8b8", "#ebd0ae", "#e6c8a4"], clouds: false, fog: "#f6e8cf" };
const ST = { sky: ["#fff4e4", "#fbeed8", "#f6e4c8", "#f2dcbc", "#efd4b0"], clouds: false, fog: "#fff4e4" };
export const SHOTS: ShotDef[] = [
  { id: 1, a: 0, b: F(W.o2), light: "day", sunAz: 150, sunEl: 55, ...IN },               // on the sofa, phone at 1 %
  { id: 2, a: F(W.o2), b: F(W.mas), light: "day", sunAz: 150, sunEl: 55, ...IN },        // gets up, goes
  { id: 3, a: F(W.mas), b: F(E1), light: "day", sunAz: 150, sunEl: 55, ...IN },          // through the door... forgets
  { id: 4, a: F(E1), b: F(W.quando), light: "day", sunAz: 150, sunEl: 50, ...ST },       // the brain: episodes
  { id: 5, a: F(W.quando), b: F(W.fecha), light: "day", sunAz: 150, sunEl: 55, ...IN },  // crossing a door = end of episode
  { id: 6, a: F(W.fecha), b: F(W.esse), light: "day", sunAz: 150, sunEl: 50, ...ST },    // drawers
  { id: 7, a: F(W.esse), b: F(W.entao), light: "day", sunAz: 150, sunEl: 55, ...IN },    // LIMITE DE EVENTO
  { id: 8, a: F(W.entao), b: F(W.porque), light: "day", sunAz: 150, sunEl: 55, ...IN },  // back to the sofa: remembers
  { id: 9, a: F(W.porque), b: F(W.essa), light: "day", sunAz: 150, sunEl: 55, ...IN },   // the memory tied to the sofa
  { id: 10, a: F(W.essa), b: F(W.mas2), light: "day", sunAz: 150, sunEl: 55, ...IN },    // MEMÓRIA DE CONTEXTO
  { id: 11, a: F(W.mas2), b: F(E2), light: "day", sunAz: 150, sunEl: 55, ...IN },        // again... forgets again
  { id: 12, a: F(E2), b: F(W.num), light: "day", sunAz: 150, sunEl: 55, ...IN },         // repeating: the idea crosses
  { id: 13, a: F(W.num), b: F(W.parabens), light: "day", sunAz: 150, sunEl: 50, ...ST }, // the 2011 study
  { id: 14, a: F(W.parabens), b: TOTAL, light: "golden", sunAz: 160, sunEl: 30, ...IN }, // charging: happy end
];
export const XFADE: Record<number, number> = {};
export const FLASH_AT = [F(W.parabens)];
export const { shotAt, layersAt } = shotTools(SHOTS, XFADE);

// ---------------- the walks (house coordinates) ----------------
export const SOFA_SIT: V3 = [-1.65, 0.4, -3.15];
export const PATH_GO: V3[] = [[-1.45, 0, -2.45], [-0.75, 0, -1.6], [0.6, 0, -1.55], [1.05, 0, -2.15]];
export const PATH_BACK: V3[] = [[0.75, 0, -1.7], [-0.6, 0, -1.6], [-1.4, 0, -2.45]];
export const PATH_GO2: V3[] = [[-1.45, 0, -2.45], [-0.75, 0, -1.6], [0.6, 0, -1.55], [1.15, 0, -2.6], [1.35, 0, -3.35]];
/** stands up at "levantar", walks from "ir" */
export const T_UP = W.levantar, T_GO = W.ir - 0.1, T_STOP = W.esquece - 0.05;
export const T_BACK0 = W.entao + 0.2, T_BACK1 = W.lembra - 0.25;
export const T_UP2 = W.levanta, T_GO2 = W.levanta + 0.35, T_STOP2 = W.esquece2 - 0.05;
export const T_IDEA0 = E2 + 0.1, T_IDEA1 = W.junto + 0.3;

// ---------------- camera ----------------
const L = (x: number, y: number, z: number): V3 => [x, y, z];
const CAMS: Record<number, Key[]> = {
  1: [
    { f: 0, s: (f) => zoom(L(-0.4, 1.55, 1.2), L(-1.6, 0.95, -3.0), 44, f, 0, 0.0025, { roll: 0.03 }) },
    { f: F(W.carregador) - 2, cut: true, s: (f) => push(L(1.25, 1.05, -2.6), L(1.5, 0.75, -4.1), f, F(W.carregador), 0.004, { fov: 38, roll: -0.04 }) },
    { f: F(W.quarto) + 9, cut: true, s: (f) => zoom(L(-0.1, 1.5, 1.4), L(-1.5, 0.95, -3.0), 46, f, F(W.quarto), 0.002) },
  ],
  2: [{ f: F(W.o2), s: (f) => push(L(-3.6, 1.6, 1.4), L(-1.3, 1.0, -1.9), f, F(W.o2), 0.0018, { fov: 54 }) },
    { f: F(W.ir) - 3, dur: 30, s: (f) => push(L(-2.6, 1.5, 0.9), L(-0.3, 1.05, -1.8), f, F(W.ir), 0.0016, { fov: 46 }) }],
  3: [
    { f: F(W.mas), s: (f) => push(L(2.6, 1.55, 1.2), L(0.2, 1.0, -1.7), f, F(W.mas), 0.0025, { fov: 46 }) },
    { f: F(W.esquece) - 3, cut: true, s: (f) => zoom(L(1.3, 1.55, 0.6), L(1.05, 1.42, -2.15), 46, f, F(W.esquece), 0.004, { roll: -0.05 }) },
  ],
  4: [
    { f: F(E1), s: (f) => orbit(L(DX + 0.4, 2.6, 5.8), L(DX - 0.1, 2.0, -1.5), f, F(E1), 3, { fov: 46 }) },
    { f: F(W.episodios) - 2, cut: true, s: (f) => zoom(L(DX - 0.3, 3.0, 4.6), L(DX, 2.75, -1.3), 50, f, F(W.episodios), 0.003, { roll: 0.03 }) },
  ],
  5: [
    { f: F(W.quando), s: (f) => push(L(-2.6, 1.6, 1.4), L(-0.1, 1.15, -1.55), f, F(W.quando), 0.0022, { fov: 44 }) },
    { f: F(W.acabou) - 3, cut: true, s: (f) => zoom(L(-1.7, 1.75, 0.7), L(0, 1.8, -1.55), 46, f, F(W.acabou), 0.004, { roll: 0.04 }) },
  ],
  6: [{ f: F(W.fecha), s: (f) => push(L(DX + 8.6, 1.9, 3.4), L(DX + 8, 1.0, -1.2), f, F(W.fecha), 0.003, { fov: 46 }) }],
  7: [{ f: F(W.esse), s: (f) => push(L(-2.2, 1.45, 1.2), L(0, 1.15, -1.55), f, F(W.esse), 0.005, { fov: 46, roll: -0.03 }) }],
  8: [
    { f: F(W.entao), s: (f) => push(L(-3.3, 1.5, 1.4), L(-0.9, 1.0, -2.0), f, F(W.entao), 0.0018, { fov: 48 }) },
    { f: F(W.lembra) - 3, cut: true, s: (f) => zoom(L(-1.0, 1.6, -0.2), L(-1.4, 1.5, -2.45), 48, f, F(W.lembra), 0.004, { roll: 0.03 }) },
  ],
  9: [{ f: F(W.porque), s: (f) => push(L(-0.2, 2.0, 1.6), L(-1.4, 1.55, -3.0), f, F(W.porque), 0.0022, { fov: 48 }) }],
  10: [{ f: F(W.essa), s: (f) => push(L(-0.9, 1.45, 0.6), L(-1.6, 1.1, -3.2), f, F(W.essa), 0.004, { fov: 46, roll: 0.03 }) }],
  11: [
    { f: F(W.mas2), s: (f) => push(L(-3.4, 1.6, 1.2), L(-0.8, 1.15, -2.2), f, F(W.mas2), 0.0018, { fov: 48 }) },
    { f: F(W.passa2) - 3, cut: true, s: (f) => push(L(-2.6, 1.6, 1.4), L(-0.6, 1.1, -1.8), f, F(W.passa2), 0.0025, { fov: 48 }) },
    { f: F(W.esquece2) - 3, cut: true, s: (f) => zoom(L(0.95, 1.55, 0.9), L(0.75, 1.42, -1.7), 46, f, F(W.esquece2), 0.004, { roll: 0.05 }) },
  ],
  12: [
    { f: F(E2), s: (f) => push(L(-2.4, 1.6, 1.2), L(-0.8, 1.3, -1.95), f, F(E2), 0.002, { fov: 50 }) },
    { f: F(W.repetir) - 3, cut: true, s: (f) => zoom(L(2.6, 1.75, 2.2), L(0.2, 1.4, -1.6), 50, f, F(W.repetir), 0.0022, { roll: -0.03 }) },
  ],
  13: [
    { f: F(W.num), s: (f) => push(L(DX + 16, 4.6, 3.6), L(DX + 16, 0.6, -1.4), f, F(W.num), 0.0016, { fov: 50 }) },
    { f: F(W.esquecia) - 3, cut: true, s: (f) => zoom(L(DX + 16.6, 4.2, 2.4), L(DX + 16.3, 0.7, -1.6), 48, f, F(W.esquecia), 0.003) },
    { f: F(W.sem) - 3, cut: true, s: (f) => zoom(L(DX + 16.3, 3.4, 3.0), L(DX + 16.4, 0.7, -0.9), 46, f, F(W.sem), 0.003, { roll: 0.03 }) },
  ],
  14: [{ f: F(W.parabens), s: (f) => zoom(L(1.3, 1.5, -0.55), L(1.15, 1.0, -3.4), 50, f, F(W.parabens), 0.0022, { roll: -0.03 }) }],
};
const KICKS: [number, number][] = [[W.esquece, 0.35], [W.esquece2, 0.35], [W.limite, 0.3], [W.memoria, 0.3], [W.parabens, 0.4]];
export const { camAt } = camTools(CAMS, KICKS);

const DOF: Dof[] = [
  { f: 0, cInf: 10 }, { f: F(W.carregador), cInf: 14 }, { f: F(W.o2), cInf: 8 }, { f: F(W.esquece), cInf: 14 }, { f: F(E1), cInf: 3 },
  { f: F(W.quando), cInf: 10 }, { f: F(W.fecha), cInf: 4 }, { f: F(W.esse), cInf: 12 }, { f: F(W.entao), cInf: 8 }, { f: F(W.lembra), cInf: 14 },
  { f: F(W.porque), cInf: 8 }, { f: F(W.essa), cInf: 12 }, { f: F(W.mas2), cInf: 8 }, { f: F(W.esquece2), cInf: 14 }, { f: F(E2), cInf: 10 },
  { f: F(W.num), cInf: 2 }, { f: F(W.parabens), cInf: 10 },
];
export const dofAt = dofTool(DOF);
