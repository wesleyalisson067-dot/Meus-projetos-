// Capítulo 1 do vídeo longo: "Os emus que venceram o exército". Campo australiano na origem, estúdio em DX, porto em PX.
import { FPS, V3, F, ShotDef, Key, Dof, shotTools, camTools, dofTool, push, zoom, orbit, wordTimes, Wd } from "../common/engine";
import WORDS from "../../../voice/abs_emu/words.json";

export const words = WORDS as Wd[];
export const W = wordTimes(words);
export const TOTAL = 2190;
export const DX = 1000, PX = 2000;

export const T = {
  intro: 0, aus: W.australia - 0.15, size: W.o - 0.15, eat: W.essa - 0.2, army: W.os3 - 0.2, rain: W.primeiro - 0.15,
  jam: W.metralhadora - 0.15, truck: W.entao - 0.15, why: W.sabe - 0.15, marbles: W.ja2 - 0.15, report: W.relatorio - 0.25,
  leave: W.foi - 0.5, fence: W.anos - 0.15, ship: W.mas2 - 0.15,
};

export const SHOTS: ShotDef[] = [
  { id: 1, a: 0, b: F(T.aus), light: "day", sunAz: 140, sunEl: 48 },
  { id: 2, a: F(T.aus), b: F(T.size), light: "golden", sunAz: 130, sunEl: 20 },
  { id: 3, a: F(T.size), b: F(T.eat), light: "day", sunAz: 140, sunEl: 50 },
  { id: 4, a: F(T.eat), b: F(T.army), light: "day", sunAz: 130, sunEl: 45 },
  { id: 5, a: F(T.army), b: F(T.rain), light: "day", sunAz: 140, sunEl: 50 },
  { id: 6, a: F(T.rain), b: F(T.jam), light: "day", sunAz: 150, sunEl: 55, sky: ["#8c98a6", "#7d8a9b", "#6c7a8e", "#5c6b80", "#4d5c72"], fog: "#8c98a6", dim: 0.72, cloudTint: "#8993a3" },
  { id: 7, a: F(T.jam), b: F(T.truck), light: "day", sunAz: 140, sunEl: 50 },
  { id: 8, a: F(T.truck), b: F(T.why), light: "day", sunAz: 140, sunEl: 50 },
  { id: 9, a: F(T.why), b: F(T.marbles), light: "day", sunAz: 150, sunEl: 65, clouds: false },
  { id: 10, a: F(T.marbles), b: F(T.report), light: "day", sunAz: 150, sunEl: 55, clouds: false },
  { id: 11, a: F(T.report), b: F(T.leave), light: "day", sunAz: 140, sunEl: 50 },
  { id: 12, a: F(T.leave), b: F(T.fence), light: "golden", sunAz: 120, sunEl: 18 },
  { id: 13, a: F(T.fence), b: F(T.ship), light: "day", sunAz: 140, sunEl: 50 },
  { id: 14, a: F(T.ship), b: TOTAL, light: "golden", sunAz: 120, sunEl: 22 },
];
export const XFADE: Record<number, number> = { 3: 8, 5: 8, 8: 8, 10: 10, 11: 10, 12: 10, 13: 10 };
export const FLASH_AT = [F(T.aus), F(T.ship)];
export const { shotAt, layersAt } = shotTools(SHOTS, XFADE);

export const P = {
  gun: [-0.9, 0, 1.2] as V3, gun2: [0.9, 0, 1.4] as V3,
  truck: [0, 0, 0] as V3,
  marbles: [DX, 0, 0] as V3, desk: [DX + 30, 0, -1] as V3,
  ship: [PX, 0, -14] as V3,
};

const S = (t: number) => F(t);
const CAMS: Record<number, Key[]> = {
  1: [{ f: 0, s: (f) => push([0.3, 2.6, 9.4], [0, 0.9, -1.8], f, 0, 0.0022, { fov: 46, roll: 0.02 }) }],
  2: [
    { f: S(T.aus), s: (f) => zoom([1.2, 2.9, 10.5], [-0.3, 1.2, -5], 42, f, S(T.aus), 0.0014) },
    { f: S(W.quando - 0.2), dur: 30, s: (f) => zoom([1, 2.6, 8], [0, 1.4, -18], 36, f, S(W.quando), 0.002) },
  ],
  3: [
    { f: S(T.size), s: (f) => push([0.35, 1.45, 7.4], [0.05, 1.05, 0], f, S(T.size), 0.0022, { fov: 40 }) },
    { f: S(W.mas - 0.15), cut: true, s: (f) => zoom([0, 1.5, 9], [0, 1.1, 0], 42, f, S(W.mas), 0.0015) },
  ],
  4: [
    { f: S(T.eat), s: (f) => push([2.4, 2.0, 7], [0, 0.8, 0], f, S(T.eat), 0.0025, { fov: 42, roll: -0.02 }) },
    { f: S(W.derrubando - 0.15), dur: 16, s: (f) => zoom([-3.5, 2.2, 7.5], [-1.2, 0.7, -1], 42, f, S(W.derrubando), 0.002) },
  ],
  5: [
    { f: S(T.army), s: (f) => zoom([0, 1.6, 8], [0, 1.2, 0], 40, f, S(T.army), 0.0016) },
    { f: S(W.governo - 0.3), cut: true, s: (f) => push([1.6, 1.7, 7.6], [0.2, 1.1, 0], f, S(W.governo), 0.002, { fov: 42, roll: 0.02 }) },
    { f: S(W.duas - 0.15), dur: 18, s: (f) => zoom([0, 1.9, 6.2], [0, 0.55, 1.2], 42, f, S(W.duas), 0.0018) },
    { f: S(W.parecia - 0.15), dur: 20, s: (f) => zoom([0.5, 1.7, 9], [0, 1.2, 0], 40, f, S(W.parecia), 0.0018) },
  ],
  6: [
    { f: S(T.rain), s: (f) => zoom([0, 3, 12], [0, 1.0, -6], 42, f, S(T.rain), 0.0015) },
    { f: S(W.quando2 - 0.15), dur: 22, s: (f) => push([3.2, 2.1, 7.5], [-0.4, 0.8, -2], f, S(W.quando2), 0.0022, { fov: 44 }) },
    { f: S(W.miraram - 0.1), cut: true, s: (f) => push([-0.9, 1.45, 4.4], [-0.3, 0.9, -8], f, S(W.miraram), 0.003, { fov: 40 }) },
  ],
  7: [{ f: S(T.jam), s: (f) => push([0.9, 1.25, 3.4], [-0.8, 0.6, 1.0], f, S(T.jam), 0.004, { fov: 40, roll: -0.04 }) }],
  8: [
    { f: S(T.truck), s: (f) => zoom([7.4, 2.6, 10], [0.3, 1.5, 0], 42, f, S(T.truck), 0.0014) },
    { f: S(W.caminhao2 - 0.25), dur: 20, s: (f) => zoom([2.2, 2.3, 11.5], [0.3, 1.6, 0], 42, f, S(W.caminhao2), 0.0016, { roll: 0.03 }) },
  ],
  9: [
    { f: S(T.why), s: (f) => zoom([0, 25, 11], [0, 0, -1.5], 40, f, S(T.why), 0.0012) },
    { f: S(W.primeiro2 - 0.2), dur: 40, s: (f) => zoom([0, 32, 13], [0, 0, -1], 42, f, S(W.primeiro2), 0.001) },
  ],
  10: [{ f: S(T.marbles), s: (f) => zoom([DX, 4.6, 6.2], [DX, 0.3, -0.2], 44, f, S(T.marbles), 0.0016) }],
  11: [
    { f: S(T.report), s: (f) => push([DX + 30.5, 1.75, 4.6], [DX + 30, 1.15, -1], f, S(T.report), 0.0018, { fov: 42 }) },
    { f: S(W.umas - 0.15), dur: 20, s: (f) => zoom([DX + 30, 1.8, 5.4], [DX + 30, 1.2, -1], 42, f, S(W.umas), 0.0016) },
  ],
  12: [{ f: S(T.leave), s: (f) => zoom([1.5, 2.6, 11], [-0.5, 1.2, -4], 42, f, S(T.leave), 0.0016) }],
  13: [{ f: S(T.fence), s: (f) => push([5.5, 2.8, 8], [0, 0.8, -0.8], f, S(T.fence), 0.0016, { fov: 44 }) }],
  14: [
    { f: S(T.ship), s: (f) => zoom([PX + 6, 4, 14], [PX, 3.2, -14], 42, f, S(T.ship), 0.0016) },
    { f: S(W.antes - 0.3), dur: 30, s: (f) => zoom([PX + 2, 3, 10], [PX, 3.4, -14], 40, f, S(W.antes), 0.0016) },
  ],
};
const KICKS: [number, number][] = [[W.guerra, 0.4], [W.perdeu, 0.6], [W.abriram, 1.0], [W.emperrou, 0.7], [W.pulava, 1.2]];
export const { camAt } = camTools(CAMS, KICKS);

const dof = (t: number, cInf: number): Dof => ({ f: F(t), cInf });
const DOF: Dof[] = [
  dof(0, 6), dof(T.aus, 3), dof(T.size, 8), dof(T.eat, 8), dof(T.army, 7), dof(T.rain, 3), dof(T.jam, 11), dof(T.truck, 6),
  dof(T.why, 0), dof(T.marbles, 3), dof(T.report, 6), dof(T.leave, 4), dof(T.fence, 4), dof(T.ship, 2),
];
export const dofAt = dofTool(DOF);
export { FPS };
