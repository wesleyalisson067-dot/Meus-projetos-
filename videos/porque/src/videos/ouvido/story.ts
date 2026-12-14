// "Por que o ouvido tampa (e estala) no avião?": shot plan, failures, camera, lens. The cabin at the origin (you in
// the front-row window seat), the airliner flying high at PL, the studio at DX: the ear cross-section (eardrum,
// middle ear, Eustachian tube), the mountain and the drum.
import { V3, F, ShotDef, Key, Dof, shotTools, camTools, dofTool, push, zoom, orbit, wordTimes, Wd, clamp01 } from "../common/engine";
import { failEnd, FailDef, IconDef } from "../common/Short";
import WORDS from "../../../voice/ouvido/words.json";

export const words = WORDS as Wd[];
export const W = wordTimes(words);
export const TOTAL = F(50.55 + 0.6);
export const DX = 1000;
/** the ear panel centre (studio) */
export const EAR: V3 = [DX, 1.95, -1.6];
export const MOUNT: V3 = [DX - 3.4, 0, -2.2];
export const DRUM: V3 = [DX + 2.9, 0, -1.0];
/** you: front-row (row 8) window seat, right side; the card sits just in front of the cushion */
export const SEAT: V3 = [1.16, 0.46, -8.24];
// a little apart from SEAT: at 0.5 m the two seated bodies went into each other
export const NEIGH: V3 = [0.44, 0.46, -8.24];

const fail = (resume: number, back: number): FailDef => ({ at: resume - 1.45, back });
export const FAILS: FailDef[] = [fail(W.e3, W.mas - 0.1), fail(W.ai, W.mas2 - 0.1)];
export const E1 = failEnd(FAILS[0]), E2 = failEnd(FAILS[1]);
export const ICONS: IconDef[] = [
  { a: W.quando, b: W.o2, kind: "ff" }, { a: E1, b: W.entao, kind: "pause" }, { a: W.entao, b: W.entao + 0.9, kind: "play" },
  { a: E2, b: E2 + 0.8, kind: "play" },
];
export const PARTY = W.parabens, CTA = W.comenta;

// ---------------- the airliner: cruising, then descending ----------------
export const PL: V3 = [400, 160, 0];
/** plane position + pitch at time t (s): flies toward -z, descends after "descer" and again near the end */
export const planeAt = (t: number): { p: V3; pitch: number } => {
  const z = PL[2] - 55 * t;
  const d1 = clamp01((t - W.comeca + 0.3) / 0.6);
  const y = PL[1] - 6 * Math.max(0, t - W.comeca) - 4 * Math.max(0, t - W.e11);
  return { p: [PL[0], y, z], pitch: -0.1 * d1 * (t < W.e3 ? 1 : 0) - (t > W.e11 - 0.3 ? 0.06 : 0) };
};

const CAB = { clouds: false };
const ST = { sky: ["#f2f6ff", "#e8f0fc", "#dee8f8", "#d4e0f4", "#cad8f0"], clouds: false, fog: "#f2f6ff" };
export const SHOTS: ShotDef[] = [
  { id: 1, a: 0, b: F(W.o), light: "day", sunAz: 120, sunEl: 40 },                              // cruising
  { id: 2, a: F(W.o), b: F(W.mas), light: "day", sunAz: 200, sunEl: 30, ...CAB },                // the cabin: you at the window
  { id: 3, a: F(W.mas), b: F(W.o2), light: "day", sunAz: 120, sunEl: 40 },                       // the plane starts down
  { id: 4, a: F(W.o2), b: F(E1), light: "day", sunAz: 200, sunEl: 30, ...CAB },                  // the ear plugs... and hurts
  { id: 5, a: F(E1), b: F(W.essa), light: "day", sunAz: 160, sunEl: 55, ...ST },                 // ear section: eardrum, little room
  { id: 6, a: F(W.essa), b: F(W.la), light: "day", sunAz: 160, sunEl: 55, ...ST },               // ORELHA MÉDIA
  { id: 7, a: F(W.la), b: F(W.como), light: "day", sunAz: 200, sunEl: 30, ...CAB },              // thin air in the cabin
  { id: 8, a: F(W.como), b: F(W.na), light: "day", sunAz: 160, sunEl: 55, ...ST },               // the 2000 m mountain
  { id: 9, a: F(W.na), b: F(W.que2), light: "day", sunAz: 160, sunEl: 55, ...ST },               // outside air pushes the eardrum in
  { id: 10, a: F(W.que2), b: F(W.entao), light: "day", sunAz: 160, sunEl: 55, ...ST },           // the drum skin
  { id: 11, a: F(W.entao), b: F(W.e6), light: "day", sunAz: 200, sunEl: 30, ...CAB },           // you swallow
  { id: 12, a: F(W.e6), b: F(W.o7), light: "day", sunAz: 160, sunEl: 55, ...ST },                // the tube opens: TROMPA
  { id: 13, a: F(W.o7), b: F(W.esse), light: "day", sunAz: 160, sunEl: 55, ...ST },              // air in, equal, plec!
  { id: 14, a: F(W.esse), b: F(W.mas2), light: "day", sunAz: 200, sunEl: 30, ...CAB },           // relief: the pop
  { id: 15, a: F(W.mas2), b: F(E2), light: "day", sunAz: 200, sunEl: 30, ...CAB },               // asleep on the way down
  { id: 16, a: F(E2), b: F(W.cada), light: "day", sunAz: 200, sunEl: 30, ...CAB },               // chewing gum
  { id: 17, a: F(W.cada), b: F(W.e11), light: "day", sunAz: 160, sunEl: 55, ...ST },             // every swallow opens the tube
  { id: 18, a: F(W.e11), b: F(W.parabens), light: "golden", sunAz: 100, sunEl: 14 },             // smooth descent
  { id: 19, a: F(W.parabens), b: TOTAL, light: "golden", sunAz: 230, sunEl: 12, ...CAB },        // party in the cabin
];
export const XFADE: Record<number, number> = {};
export const FLASH_AT = [F(W.parabens)];
export const { shotAt, layersAt } = shotTools(SHOTS, XFADE);

// ---------------- timed states ----------------
/** eardrum bow (canvas px, + = pushed into the middle ear) */
export const bowAt = (id: number, t: number) =>
  id === 5 || id === 6 ? 0 : id === 9 ? 26 * clamp01((t - W.empurra + 0.15) / 0.45) : id === 10 ? 26 : id === 12 ? 26 :
  id === 13 ? 26 * (1 - clamp01((t - W.volta + 0.05) / 0.25)) + (t > W.volta + 0.2 && t < W.plec + 0.3 ? -6 * Math.sin((t - W.volta - 0.2) * 30) * Math.exp(-(t - W.volta - 0.2) * 6) : 0) :
  id === 17 ? 6 * Math.abs(Math.sin((t - W.cada) * 6)) * (1 - clamp01((t - W.ajustando) / 0.6)) : 0;
/** outside air density 0..1 (dots in the canal) vs the middle ear */
export const outAt = (id: number, t: number) => (id === 9 ? 0.35 + 0.65 * clamp01((t - W.ficando) / 1.2) : id === 10 || id === 12 ? 1 : id === 13 || id === 17 ? 1 : 0.35);
export const inAt = (id: number, t: number) => (id === 13 ? 0.35 + 0.65 * clamp01((t - W.entra + 0.1) / 1.0) : id === 17 ? 1 : 0.35);
/** Eustachian tube open 0..1 */
export const tubeAt = (id: number, t: number) =>
  id === 12 ? clamp01((t - W.abre + 0.1) / 0.3) : id === 13 ? 1 - clamp01((t - W.lados) / 0.5) * 0.7 : id === 17 ? Math.max(0, Math.sin((t - W.cada + 0.1) * 5.5)) : 0;
/** air flowing up the tube 0..1 */
export const flowAt = (id: number, t: number) => (id === 13 ? (t > W.ar4 - 0.1 && t < W.igual ? 1 : 0) : id === 17 ? tubeAt(id, t) : 0);
/** drum skin dent 0..1 */
export const dentAt = (id: number, t: number) => (id === 10 ? clamp01((t - W.afundando + 0.15) / 0.35) : 0);

// ---------------- camera ----------------
const L = (x: number, y: number, z: number): V3 => [x, y, z];
const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
/** follow the plane: offset from it, looking a bit ahead */
const chase = (off: V3, ahead = -4, fov = 44, roll = 0) => (f: number) => {
  const { p } = planeAt(f / 30);
  return { pos: add(p, off), look: add(p, [0, 0.4, ahead]), fov, roll };
};
/** a point on the ear panel (canvas px) */
export const earW = (cx: number, cy: number, dz = 0): V3 => [EAR[0] + (cx / 1024 - 0.5) * 3.2, EAR[1] + (0.5 - cy / 1024) * 3.2, EAR[2] + dz];
const CH = earW(575, 510), DR = earW(485, 505), TB = earW(690, 760);
const CAMS: Record<number, Key[]> = {
  1: [{ f: 0, s: (f) => chase([19 - 0.03 * f, 3.5, 7 - 0.02 * f], -3, 42, 0.03)(f) }],
  2: [{ f: F(W.o), s: (f) => push(L(-0.15, 1.35, -10.2), L(0.85, 0.95, -8.15), f, F(W.o), 0.0018, { fov: 48 }) }],
  3: [{ f: F(W.mas), s: (f) => { const k = f - F(W.mas); return chase([-9 - 0.02 * k, -2.5, -16 + 0.04 * k], 2, 46, -0.05)(f); } }],
  4: [{ f: F(W.o2), s: (f) => zoom(L(0.25, 1.3, -9.75), L(1.0, 1.05, -8.2), 46, f, F(W.o2), 0.004, { roll: 0.04 }) }],
  5: [
    { f: F(E1), s: (f) => push(L(EAR[0] + 0.2, 2.2, 4.8), L(EAR[0], 1.95, -1.6), f, F(E1), 0.0016, { fov: 46 }) },
    { f: F(W.timpano) - 3, cut: true, s: (f) => zoom(L(DR[0] - 0.1, DR[1] + 0.05, 1.3), DR, 46, f, F(W.timpano), 0.003, { roll: -0.03 }) },
    { f: F(W.salinha) - 3, cut: true, s: (f) => push(L(CH[0] + 0.3, CH[1] + 0.15, 1.5), CH, f, F(W.salinha), 0.003, { fov: 46 }) },
  ],
  6: [{ f: F(W.essa), s: (f) => zoom(L(CH[0] - 0.2, CH[1] - 0.1, 1.9), CH, 50, f, F(W.essa), 0.004, { roll: 0.03 }) }],
  7: [{ f: F(W.la), s: (f) => zoom(L(-0.6, 1.6, -11.2), L(0.4, 1.05, -8.0), 54, f, F(W.la), 0.002, { roll: -0.02 }) }],
  8: [{ f: F(W.como), s: (f) => orbit(L(MOUNT[0] + 1.2, 1.9, 4.4), L(MOUNT[0], 1.5, MOUNT[2]), f, F(W.como), 3, { fov: 50 }) }],
  9: [
    { f: F(W.na), s: (f) => push(L(DR[0] - 0.5, DR[1] + 0.1, 2.6), L(DR[0] - 0.25, DR[1], DR[2]), f, F(W.na), 0.002, { fov: 46 }) },
    { f: F(W.empurra) - 3, cut: true, s: (f) => zoom(L(DR[0] + 0.15, DR[1] + 0.1, 1.5), DR, 46, f, F(W.empurra), 0.004, { roll: 0.04 }) },
  ],
  10: [{ f: F(W.que2), s: (f) => push(L(DRUM[0] - 0.4, 2.3, DRUM[2] + 2.6), L(DRUM[0], 0.85, DRUM[2]), f, F(W.que2), 0.003, { fov: 46 }) }],
  11: [{ f: F(W.entao), s: (f) => zoom(L(0.25, 1.3, -9.75), L(1.0, 1.05, -8.2), 46, f, F(W.entao), 0.003, { roll: -0.03 }) }],
  12: [
    { f: F(W.e6), s: (f) => push(L(EAR[0] + 0.35, 1.7, 3.6), L(TB[0] - 0.1, TB[1] + 0.25, TB[2]), f, F(W.e6), 0.002, { fov: 46 }) },
    { f: F(W.essa2) - 3, cut: true, s: (f) => zoom(L(TB[0] + 0.3, TB[1], 1.8), TB, 48, f, F(W.essa2), 0.004, { roll: 0.03 }) },
  ],
  13: [
    { f: F(W.o7), s: (f) => push(L(EAR[0] + 0.1, 1.95, 3.4), L(CH[0] + 0.1, CH[1] - 0.35, CH[2]), f, F(W.o7), 0.0022, { fov: 48 }) },
    { f: F(W.o8) - 3, cut: true, s: (f) => zoom(L(DR[0] + 0.05, DR[1] + 0.05, 1.6), [DR[0] + 0.15, DR[1], DR[2]], 46, f, F(W.o8), 0.004, { roll: -0.04 }) },
  ],
  14: [{ f: F(W.esse), s: (f) => push(L(0.1, 1.4, -10.0), L(0.95, 1.0, -8.2), f, F(W.esse), 0.0025, { fov: 46 }) }],
  15: [
    { f: F(W.mas2), s: (f) => zoom(L(-0.2, 1.45, -10.4), L(0.85, 0.95, -8.15), 48, f, F(W.mas2), 0.0022) },
    { f: F(W.nada) - 3, cut: true, s: (f) => zoom(L(0.3, 1.3, -9.7), L(1.0, 1.1, -8.2), 46, f, F(W.nada), 0.004, { roll: 0.05 }) },
  ],
  16: [{ f: F(E2), s: (f) => zoom(L(0.2, 1.35, -9.8), L(1.0, 1.05, -8.2), 46, f, F(E2), 0.003, { roll: 0.02 }) }],
  17: [{ f: F(W.cada), s: (f) => orbit(L(EAR[0] + 0.6, 2.0, 4.0), L(EAR[0] + 0.15, 1.75, -1.6), f, F(W.cada), 3, { fov: 48 }) }],
  18: [{ f: F(W.e11), s: (f) => { const k = f - F(W.e11); return chase([13 - 0.02 * k, 3.5 + 0.01 * k, -24 + 0.06 * k], 0, 46, 0.04)(f); } }],
  19: [{ f: F(W.parabens), s: (f) => zoom(L(-0.3, 1.5, -10.6), L(0.6, 1.05, -8.0), 52, f, F(W.parabens), 0.002, { roll: -0.03 }) }],
};
const KICKS: [number, number][] = [[W.doi, 0.4], [W.empurra, 0.3], [W.afundando, 0.4], [W.plec, 0.55], [W.nada + 0.3, 0.4], [W.parabens, 0.4]];
export const { camAt } = camTools(CAMS, KICKS);

const DOF: Dof[] = [
  { f: 0, cInf: 0 }, { f: F(W.o), cInf: 10 }, { f: F(W.mas), cInf: 0 }, { f: F(W.o2), cInf: 14 }, { f: F(E1), cInf: 3 }, { f: F(W.timpano), cInf: 8 },
  { f: F(W.salinha), cInf: 8 }, { f: F(W.essa), cInf: 9 }, { f: F(W.la), cInf: 8 }, { f: F(W.como), cInf: 4 }, { f: F(W.na), cInf: 6 },
  { f: F(W.empurra), cInf: 9 }, { f: F(W.que2), cInf: 8 }, { f: F(W.entao), cInf: 14 }, { f: F(W.e6), cInf: 5 }, { f: F(W.essa2), cInf: 9 },
  { f: F(W.o7), cInf: 5 }, { f: F(W.o8), cInf: 9 }, { f: F(W.esse), cInf: 12 }, { f: F(W.mas2), cInf: 11 }, { f: F(W.nada), cInf: 14 },
  { f: F(E2), cInf: 13 }, { f: F(W.cada), cInf: 4 }, { f: F(W.e11), cInf: 0 }, { f: F(W.parabens), cInf: 9 },
];
export const dofAt = dofTool(DOF);
