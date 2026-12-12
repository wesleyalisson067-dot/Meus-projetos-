// "Por que dá dor de cabeça quando a gente toma sorvete rápido?": shot plan, failures, camera, lens. The park at the
// origin (you, the ice-cream cart), the studio at DX: the head cross-section (palate with its little vessels, tongue,
// the trigeminal nerve, the brain) and, at DX + 4, the frozen brain.
import { V3, F, ShotDef, Key, Dof, shotTools, camTools, dofTool, push, zoom, wordTimes, Wd, clamp01 } from "../common/engine";
import { failEnd, FailDef, IconDef } from "../common/Short";
import WORDS from "../../../voice/sorvete/words.json";

export const words = WORDS as Wd[];
export const W = wordTimes(words);
export const TOTAL = F(53.24 + 0.6);
export const DX = 1000;

const fail = (resume: number, back: number): FailDef => ({ at: resume - 1.45, back });
export const FAILS: FailDef[] = [fail(W.e3, W.mas - 0.1), fail(W.ai, W.mas3 - 0.1)];
export const E1 = failEnd(FAILS[0]), E2 = failEnd(FAILS[1]);
export const ICONS: IconDef[] = [
  { a: E1, b: W.entao, kind: "pause" }, { a: W.entao, b: W.entao + 0.9, kind: "play" }, { a: E2, b: E2 + 0.8, kind: "play" },
];
export const PARTY = W.parabens, CTA = W.comenta;

// ---------------- park ----------------
export const YOUP: V3 = [0.3, 0, -2.2];
export const PATH: V3[] = [[-1.6, 0, -2.7], [-0.6, 0, -2.4], [0.3, 0, -2.2]];
// ---------------- the head cross-section (1024 x 1024 canvas -> 3.2 x 3.2 m panel, face looking right) ----------------
export const HEAD: V3 = [DX, 1.95, -1.6];
export const HP = (cx: number, cy: number, dz = 0): V3 => [HEAD[0] + (cx / 1024 - 0.5) * 3.2, HEAD[1] + (0.5 - cy / 1024) * 3.2, HEAD[2] + dz];
export const PAL = HP(710, 556), GANG = HP(610, 450), FORE = HP(720, 205), BRAINP = HP(430, 330), MOUTH = HP(720, 650);
export const ICEB: V3 = [DX + 4.3, 1.8, -2.0];
export const YOU_ST: V3 = [DX + 3.0, 0, -1.2];

/** palate vessels thickness (1 = normal) */
export const vesselAt = (id: number, t: number) => {
  if (id === 5) {
    const shut = clamp01((t - W.fecharem + 0.12) / 0.25), open = clamp01((t - W.abrirem + 0.12) / 0.25);
    return 1 - 0.65 * shut + 1.05 * open;
  }
  if (id === 6) return t < W.nervo - 0.2 ? 1.05 + 0.55 * Math.sin((t - W.quem) * 9) : 1.4;
  if (id === 7 || id === 8) return 1.4;
  if (id === 11) return 1.4 - 0.4 * clamp01((t - W.esquenta + 0.1) / 0.6);
  return 1;
};
/** tongue lift 0..1 (touching the palate) */
export const tongueAt = (id: number, t: number) => (id === 11 ? clamp01((t - W.encosta + 0.05) / 0.35) : 0);
/** warmth 0..1 (orange glow on the palate) / cold 0..1 (blue frost) */
export const warmAt = (id: number, t: number) => (id === 5 ? clamp01((t - W.esquentar + 0.2) / 0.4) : id === 11 ? clamp01((t - W.quentinha + 0.1) / 0.6) : id === 13 ? 0.5 : 0);
export const coldAt = (id: number, t: number) => (id === 4 ? clamp01((t - W.gelado + 0.15) / 0.3) : id === 5 ? 1 - clamp01((t - W.abrirem) / 0.6) : 0);

const ST = { sky: ["#fff6ea", "#fbeedd", "#f7e6d0", "#f3dec4", "#efd6b8"], clouds: false, fog: "#fff6ea" };
const ICE = { sky: ["#eef8ff", "#e2f2fc", "#d6ecf8", "#cae4f4", "#bedcf0"], clouds: false, fog: "#eef8ff" };
export const SHOTS: ShotDef[] = [
  { id: 1, a: 0, b: F(W.o), light: "day", sunAz: 120, sunEl: 60 },                           // a hot day
  { id: 2, a: F(W.o), b: F(W.mas), light: "day", sunAz: 120, sunEl: 60 },                    // an ice cream
  { id: 3, a: F(W.mas), b: F(E1), light: "day", sunAz: 120, sunEl: 60 },                      // the big bite... the pain
  { id: 4, a: F(E1), b: F(W.o3), light: "day", sunAz: 160, sunEl: 55, ...ST },                // the palate and its vessels
  { id: 5, a: F(W.o3), b: F(W.quem), light: "day", sunAz: 160, sunEl: 55, ...ST },            // they close... and open
  { id: 6, a: F(W.quem), b: F(W.esse2), light: "day", sunAz: 160, sunEl: 55, ...ST },         // the big nerve of the face
  { id: 7, a: F(W.esse2), b: F(W.so), light: "day", sunAz: 160, sunEl: 55, ...ST },           // NERVO TRIGÊMEO
  { id: 8, a: F(W.so), b: F(W.por), light: "day", sunAz: 160, sunEl: 55, ...ST },             // it tells the brain: the forehead!
  { id: 9, a: F(W.por), b: F(W.o6), light: "day", sunAz: 120, sunEl: 60 },                    // the head hurts, not the mouth
  { id: 10, a: F(W.o6), b: F(W.entao), light: "day", sunAz: 160, sunEl: 55, ...ICE },         // the names; the frozen brain
  { id: 11, a: F(W.entao), b: F(W.mas3), light: "day", sunAz: 120, sunEl: 60 },               // tongue on the palate
  { id: 12, a: F(W.mas3), b: F(E2), light: "day", sunAz: 120, sunEl: 60 },                    // bites again
  { id: 13, a: F(E2), b: F(W.parabens), light: "day", sunAz: 120, sunEl: 60 },                // slowly
  { id: 14, a: F(W.parabens), b: TOTAL, light: "golden", sunAz: 200, sunEl: 14 },              // party
];
export const XFADE: Record<number, number> = {};
export const FLASH_AT = [F(W.parabens)];
export const { shotAt, layersAt } = shotTools(SHOTS, XFADE);

// ---------------- camera ----------------
const L = (x: number, y: number, z: number): V3 => [x, y, z];
const MED = (f0: number, roll = 0.03) => (f: number) => zoom(L(0.4, 1.55, -0.5), L(0.3, 1.35, -2.2), 46, f, f0, 0.003, { roll });
const BITE = (f0: number) => (f: number) => zoom(L(0.35, 1.62, -0.3), L(0.3, 1.45, -2.2), 46, f, f0, 0.003, { roll: -0.02 });
const FACEC = (f0: number) => (f: number) => push(L(0.32, 1.72, -1.0), L(0.3, 1.66, -2.2), f, f0, 0.003, { fov: 44, roll: 0.04 });
const TONGUE = (f0: number) => (f: number) => zoom(L(DX + 0.6, 1.78, 0.6), L(DX + 0.62, 1.7, -1.6), 46, f, f0, 0.003);
const CAMS: Record<number, Key[]> = {
  1: [{ f: 0, s: (f) => push(L(-0.2, 1.5, 1.4), L(-0.4, 1.0, -2.5), f, 0, 0.002, { fov: 52 }) }],
  2: [{ f: F(W.o), s: (f) => push(L(0.6, 1.5, 0.9), L(0.95, 1.05, -2.8), f, F(W.o), 0.002, { fov: 50 }) }],
  3: [
    { f: F(W.mas), s: BITE(F(W.mas)) },
    { f: F(W.dor) - 3, cut: true, s: FACEC(F(W.dor)) },
  ],
  4: [
    { f: F(E1), s: (f) => push(L(DX + 0.3, 2.1, 4.6), L(DX + 0.2, 2.0, -1.6), f, F(E1), 0.0018, { fov: 50 }) },
    { f: F(W.ceu) - 3, cut: true, s: (f) => zoom(L(PAL[0], PAL[1] + 0.15, 0.9), PAL, 44, f, F(W.ceu), 0.003, { roll: 0.03 }) },
    { f: F(W.vasinhos) - 3, cut: true, s: (f) => push(L(PAL[0] + 0.05, PAL[1] + 0.05, 0.45), PAL, f, F(W.vasinhos), 0.003, { fov: 42 }) },
  ],
  5: [{ f: F(W.o3), s: (f) => zoom(L(PAL[0] - 0.05, PAL[1] - 0.02, 0.55), PAL, 44, f, F(W.o3), 0.003, { roll: -0.03 }) }],
  6: [{ f: F(W.quem), s: (f) => push(L(DX + 0.4, 2.2, 2.8), L(DX + 0.4, 2.25, -1.6), f, F(W.quem), 0.002, { fov: 50 }) }],
  7: [{ f: F(W.esse2), s: (f) => zoom(L(GANG[0] + 0.1, GANG[1] + 0.1, 1.0), GANG, 46, f, F(W.esse2), 0.004, { roll: 0.03 }) }],
  8: [{ f: F(W.so), s: (f) => push(L(DX + 0.2, 2.35, 3.5), L(DX + 0.2, 2.3, -1.6), f, F(W.so), 0.002, { fov: 50 }) }],
  9: [{ f: F(W.por), s: MED(F(W.por)) }],
  10: [
    { f: F(W.o6), s: (f) => push(L(DX + 3.8, 2.1, 3.4), L(DX + 3.8, 1.45, -1.8), f, F(W.o6), 0.002, { fov: 50 }) },
    { f: F(W.congelamento) - 3, cut: true, s: (f) => zoom(L(ICEB[0] - 0.1, ICEB[1] + 0.2, 1.4), ICEB, 46, f, F(W.congelamento), 0.004, { roll: -0.04 }) },
  ],
  11: [
    { f: F(W.entao), s: MED(F(W.entao), -0.02) },
    { f: F(W.encosta) - 3, cut: true, s: TONGUE(F(W.encosta)) },
    { f: F(W.dor3) - 3, cut: true, s: (f) => push(L(0.5, 1.5, -0.4), L(0.3, 1.3, -2.2), f, F(W.dor3), 0.003, { fov: 48 }) },
  ],
  12: [{ f: F(W.mas3), s: BITE(F(W.mas3)) }],
  13: [
    { f: F(E2), s: (f) => push(L(0.7, 1.5, 0.4), L(0.4, 1.15, -2.4), f, F(E2), 0.002, { fov: 50 }) },
    { f: F(W.deixando) - 3, cut: true, s: TONGUE(F(W.deixando)) },
  ],
  14: [{ f: F(W.parabens), s: (f) => zoom(L(0.4, 1.7, 1.3), L(0.35, 1.0, -2.6), 56, f, F(W.parabens), 0.002, { roll: 0.03 }) }],
};
const KICKS: [number, number][] = [[W.mordida, 0.4], [W.atravessa, 0.35], [W.fecharem, 0.3], [W.abrirem, 0.3], [W.trigemeo, 0.3], [W.testa2, 0.35],
  [W.congelamento, 0.3], [W.morde, 0.4], [W.parabens, 0.4]];
export const { camAt } = camTools(CAMS, KICKS);

const DOF: Dof[] = [
  { f: 0, cInf: 7 }, { f: F(W.o), cInf: 8 }, { f: F(W.mas), cInf: 12 }, { f: F(W.dor), cInf: 15 }, { f: F(E1), cInf: 4 }, { f: F(W.ceu), cInf: 9 },
  { f: F(W.vasinhos), cInf: 11 }, { f: F(W.o3), cInf: 11 }, { f: F(W.quem), cInf: 6 }, { f: F(W.esse2), cInf: 10 }, { f: F(W.so), cInf: 5 },
  { f: F(W.por), cInf: 12 }, { f: F(W.o6), cInf: 5 }, { f: F(W.congelamento), cInf: 10 }, { f: F(W.entao), cInf: 12 }, { f: F(W.encosta), cInf: 9 },
  { f: F(W.dor3), cInf: 11 }, { f: F(W.mas3), cInf: 12 }, { f: F(E2), cInf: 8 }, { f: F(W.deixando), cInf: 9 }, { f: F(W.parabens), cInf: 7 },
];
export const dofAt = dofTool(DOF);
