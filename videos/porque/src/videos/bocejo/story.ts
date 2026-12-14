// "Por que o bocejo é contagioso?": shot plan, failures, camera, lens. The classroom at the origin (you at seat 1,1,
// the yawning classmate at seat 1,2), the studio at DX: the copying brain, see / hear / read, the yawning crowd,
// family vs strangers, the two brains in rhythm, the baby.
import { V3, F, ShotDef, Key, Dof, shotTools, camTools, dofTool, push, zoom, orbit, wordTimes, Wd } from "../common/engine";
import { failEnd, FailDef, IconDef } from "../common/Short";
import { CLASS } from "../common/sets";
import WORDS from "../../../voice/bocejo/words.json";

export const words = WORDS as Wd[];
export const W = wordTimes(words);
export const TOTAL = F(44.83 + 0.6);
export const DX = 1000;

const fail = (resume: number, back: number): FailDef => ({ at: resume - 1.45, back });
export const FAILS: FailDef[] = [fail(W.voce3, W.mas - 0.1), fail(W.se2, W.mas2 - 0.1)];
export const E1 = failEnd(FAILS[0]), E2 = failEnd(FAILS[1]);
export const ICONS: IconDef[] = [
  { a: E1, b: W.entao, kind: "pause" }, { a: W.entao, b: W.entao + 0.9, kind: "play" }, { a: E2, b: E2 + 0.8, kind: "play" },
];
export const PARTY = W.parabens, CTA = W.comenta;

/** seated: [row, col, outfit]; you sit at (1,1), the classmate at (1,2); row 0 in front of you is empty */
export const SEATED: [number, number, number][] = [[0, 0, 0], [0, 3, 3], [1, 0, 5], [1, 3, 7], [2, 0, 2], [2, 1, 4], [2, 2, 0], [2, 3, 1]];
export const seatAt = (r: number, c: number): V3 => { const s = CLASS.seat(r, c); return [s[0], 0.42, s[2] + 0.02]; };
export const YOU = seatAt(1, 1), MATE = seatAt(1, 2);

const IN = { sky: ["#eef4ea", "#e6efe2", "#deead8", "#d6e4d0", "#cfe0c8"], clouds: false, fog: "#eef4ea" };
const ST = { sky: ["#fff6ea", "#fbeedd", "#f7e6d0", "#f3dec4", "#efd6b8"], clouds: false, fog: "#fff6ea" };
export const SHOTS: ShotDef[] = [
  { id: 1, a: 0, b: F(W.o), light: "day", sunAz: 140, sunEl: 55, ...IN },             // the class
  { id: 2, a: F(W.o), b: F(W.mas), light: "day", sunAz: 140, sunEl: 55, ...IN },      // you, wide awake
  { id: 3, a: F(W.mas), b: F(W.e2), light: "day", sunAz: 140, sunEl: 55, ...IN },     // the classmate yawns
  { id: 4, a: F(W.e2), b: F(E1), light: "day", sunAz: 140, sunEl: 55, ...IN },        // ... and you yawn too
  { id: 5, a: F(E1), b: F(W.e3), light: "day", sunAz: 140, sunEl: 55, ...IN },        // not even sleepy
  { id: 6, a: F(W.e3), b: F(W.so), light: "day", sunAz: 160, sunEl: 55, ...ST },      // the brain copies
  { id: 7, a: F(W.so), b: F(W.esse), light: "day", sunAz: 160, sunEl: 55, ...ST },     // see / hear / read, the crowd
  { id: 8, a: F(W.esse), b: F(W.e5), light: "day", sunAz: 160, sunEl: 55, ...ST },     // BOCEJO CONTAGIOSO
  { id: 9, a: F(W.e5), b: F(W.por), light: "day", sunAz: 160, sunEl: 55, ...ST },      // family vs strangers
  { id: 10, a: F(W.por), b: F(W.bebe), light: "day", sunAz: 160, sunEl: 55, ...ST },   // EMPATIA: brains in rhythm
  { id: 11, a: F(W.bebe), b: F(W.entao), light: "day", sunAz: 160, sunEl: 55, ...ST }, // the baby doesn't catch it
  { id: 12, a: F(W.entao), b: F(W.mas2), light: "day", sunAz: 140, sunEl: 55, ...IN }, // you look away
  { id: 13, a: F(W.mas2), b: F(E2), light: "day", sunAz: 140, sunEl: 55, ...IN },      // the word on the board
  { id: 14, a: F(E2), b: F(W.parabens), light: "day", sunAz: 140, sunEl: 55, ...IN },  // did you yawn now?
  { id: 15, a: F(W.parabens), b: TOTAL, light: "golden", sunAz: 150, sunEl: 30, ...IN }, // party
];
export const XFADE: Record<number, number> = {};
export const FLASH_AT = [F(W.parabens)];
export const { shotAt, layersAt } = shotTools(SHOTS, XFADE);

// ---------------- studio stations ----------------
export const BRAIN: V3 = [DX, 1.75, -1.9];
export const LEFTP: V3 = [DX - 1.7, 0, -1.4], RIGHTP: V3 = [DX + 1.7, 0, -1.4];
export const TRIO: V3[] = [[DX - 1.6, 0, -1.4], [DX, 0, -1.4], [DX + 1.6, 0, -1.4]];
export const CROWD: V3[] = [...[-2.4, -1.2, 0, 1.2, 2.4].map((x): V3 => [DX + x, 0, -2.7]), ...[-1.8, -0.6, 0.6, 1.8].map((x): V3 => [DX + x, 0, -0.1])];
export const FAM: V3[] = [[DX - 2.6, 0, -1.7], [DX - 1.85, 0, -1.2], [DX - 1.1, 0, -1.7], [DX - 0.4, 0, -1.2]];
export const STR: V3[] = [[DX + 0.5, 0, -1.2], [DX + 1.25, 0, -1.7], [DX + 2.0, 0, -1.2], [DX + 2.75, 0, -1.7]];
export const BRAINS: V3[] = [[DX - 0.95, 1.7, -1.8], [DX + 0.95, 1.7, -1.8]];
export const BABY: V3 = [DX - 0.55, 0, -1.1], MOM: V3 = [DX + 0.55, 0, -1.4];

// ---------------- camera ----------------
const L = (x: number, y: number, z: number): V3 => [x, y, z];
const CAMS: Record<number, Key[]> = {
  1: [{ f: 0, s: (f) => push(L(2.5, 2.4, -4.4), L(-0.5, 0.95, -1.2), f, 0, 0.0016, { fov: 56 }) }],
  2: [{ f: F(W.o), s: (f) => zoom(L(-0.4, 1.45, -3.35), L(-0.62, 1.15, -1.05), 46, f, F(W.o), 0.003, { roll: 0.02 }) }],
  3: [
    { f: F(W.mas), s: (f) => push(L(0.85, 1.45, -3.3), L(0.6, 1.15, -1.05), f, F(W.mas), 0.002, { fov: 46 }) },
    { f: F(W.boceja) - 3, cut: true, s: (f) => zoom(L(0.0, 1.6, -4.0), L(0.0, 1.1, -1.05), 60, f, F(W.boceja), 0.002, { roll: -0.02 }) },
  ],
  4: [{ f: F(W.e2), s: (f) => zoom(L(-0.55, 1.4, -2.95), L(-0.62, 1.2, -1.05), 46, f, F(W.e2), 0.004, { roll: 0.04 }) }],
  5: [{ f: F(E1), s: (f) => push(L(-0.9, 1.5, -3.2), L(-0.62, 1.15, -1.05), f, F(E1), 0.0025, { fov: 48, roll: -0.02 }) }],
  6: [
    { f: F(W.e3), s: (f) => push(L(DX + 0.1, 2.4, 7.6), L(DX, 1.4, -1.6), f, F(W.e3), 0.0018, { fov: 50 }) },
    { f: F(W.copia) - 3, cut: true, s: (f) => zoom(L(DX + 0.3, 1.9, 2.0), BRAIN, 50, f, F(W.copia), 0.003, { roll: 0.03 }) },
    { f: F(W.perto) - 3, cut: true, s: (f) => push(L(RIGHTP[0] - 0.4, 1.5, 1.6), [RIGHTP[0], 1.15, RIGHTP[2]], f, F(W.perto), 0.003, { fov: 46 }) },
  ],
  7: [
    { f: F(W.so), s: (f) => push(L(DX, 2.2, 7.0), L(DX, 1.45, -1.4), f, F(W.so), 0.0022, { fov: 50 }) },
    { f: F(W.muita) - 3, cut: true, s: (f) => orbit(L(DX + 1.0, 2.8, 6.4), L(DX, 1.1, -1.4), f, F(W.muita), 3, { fov: 52 }) },
  ],
  8: [{ f: F(W.esse), s: (f) => zoom(L(DX - 0.5, 1.6, 2.6), L(DX - 0.3, 1.25, -1.0), 50, f, F(W.esse), 0.004, { roll: -0.03 }) }],
  9: [
    { f: F(W.e5), s: (f) => push(L(DX, 2.6, 5.4), L(DX, 1.0, -1.45), f, F(W.e5), 0.0018, { fov: 50 }) },
    { f: F(W.familia) - 3, cut: true, s: (f) => zoom(L(DX - 1.5, 1.7, 2.6), L(DX - 1.5, 1.1, -1.45), 50, f, F(W.familia), 0.003) },
    { f: F(W.estranhos) - 3, cut: true, s: (f) => zoom(L(DX + 1.6, 1.7, 2.6), L(DX + 1.6, 1.1, -1.45), 50, f, F(W.estranhos), 0.003, { roll: 0.03 }) },
  ],
  10: [
    { f: F(W.por), s: (f) => push(L(DX, 2.0, 6.2), L(DX, 1.55, -1.8), f, F(W.por), 0.002, { fov: 48 }) },
    { f: F(W.empatia) - 3, cut: true, s: (f) => zoom(L(DX + 0.15, 1.95, 4.6), L(DX, 1.7, -1.8), 50, f, F(W.empatia), 0.003, { roll: -0.03 }) },
  ],
  11: [{ f: F(W.bebe), s: (f) => push(L(DX - 0.3, 1.15, 2.3), L(DX - 0.1, 0.8, -1.25), f, F(W.bebe), 0.0025, { fov: 50 }) }],
  12: [
    { f: F(W.entao), s: (f) => push(L(0.0, 1.55, -3.7), L(0.0, 1.1, -1.05), f, F(W.entao), 0.002, { fov: 52 }) },
    { f: F(W.pra) - 3, cut: true, s: (f) => zoom(L(-0.7, 1.4, -2.95), L(-0.62, 1.2, -1.05), 46, f, F(W.pra), 0.003, { roll: 0.03 }) },
  ],
  13: [
    { f: F(W.mas2), s: (f) => push(L(-0.62, 1.25, -1.2), L(-0.1, 1.6, -4.9), f, F(W.mas2), 0.0015, { fov: 60 }) },
    { f: F(W.bocejo4 + 0.4), cut: true, s: (f) => zoom(L(-0.55, 1.4, -2.95), L(-0.62, 1.2, -1.05), 46, f, F(W.bocejo4 + 0.4), 0.004, { roll: -0.04 }) },
  ],
  14: [{ f: F(E2), s: (f) => push(L(-0.62, 1.3, -3.1), L(-0.62, 1.2, -1.05), f, F(E2), 0.004, { fov: 44 }) }],
  15: [{ f: F(W.parabens), s: (f) => zoom(L(-0.6, 2.1, -3.9), L(-0.72, 1.05, -1.1), 54, f, F(W.parabens), 0.0015, { roll: 0.03 }) }],
};
const KICKS: [number, number][] = [[W.boceja2, 0.3], [W.contagioso, 0.3], [W.empatia, 0.3], [W.palavra, 0.3], [W.boceja4, 0.35], [W.parabens, 0.4]];
export const { camAt } = camTools(CAMS, KICKS);

const DOF: Dof[] = [
  { f: 0, cInf: 6 }, { f: F(W.o), cInf: 13 }, { f: F(W.mas), cInf: 12 }, { f: F(W.boceja), cInf: 9 }, { f: F(W.e2), cInf: 14 }, { f: F(E1), cInf: 12 },
  { f: F(W.e3), cInf: 4 }, { f: F(W.copia), cInf: 9 }, { f: F(W.perto), cInf: 11 }, { f: F(W.so), cInf: 5 }, { f: F(W.muita), cInf: 3 }, { f: F(W.esse), cInf: 9 },
  { f: F(W.e5), cInf: 3 }, { f: F(W.familia), cInf: 8 }, { f: F(W.estranhos), cInf: 8 }, { f: F(W.por), cInf: 5 }, { f: F(W.empatia), cInf: 9 },
  { f: F(W.bebe), cInf: 10 }, { f: F(W.entao), cInf: 10 }, { f: F(W.pra), cInf: 14 }, { f: F(W.mas2), cInf: 6 }, { f: F(W.bocejo4 + 0.4), cInf: 14 },
  { f: F(E2), cInf: 14 }, { f: F(W.parabens), cInf: 9 },
];
export const dofAt = dofTool(DOF);
