// As capas dos 7 vídeos: os bonecos 3D do vídeo, no cenário do vídeo, em poses e caras exageradas.
// O texto (frase chamativa) é posto por scripts/capas.py.
import { makeCover, CoverBase } from "./common/Cover";
import { director, sparkD, Place3 } from "./common/castkit";
import { CamInfo, Stage } from "./common/world";
import { Pose3 } from "./common/char3d";
import { FrontOpts, Pen, INK } from "./bridge/toon";
import { Cam, V3 } from "./common/engine";
import { VOCE, FRIENDS, qmarkD, exclD, sweatD, zD, textD } from "./common/people";
import * as comodoS from "./comodo/story";
import * as comodoC from "./comodo/scene";
import * as peS from "./pe_dorme/story";
import * as peC from "./pe_dorme/scene";
import * as holoS from "./holofote/story";
import * as holoC from "./holofote/scene";
import * as ouvS from "./ouvido/story";
import * as ouvC from "./ouvido/scene";
import * as bocS from "./bocejo/story";
import * as bocC from "./bocejo/scene";
import * as despS from "./despertador/story";
import * as despC from "./despertador/scene";
import * as sorS from "./sorvete/story";
import * as sorC from "./sorvete/scene";

type FO = FrontOpts & { p3?: Pose3 };
type Dir = ReturnType<typeof director>;
type Mod = { build: CoverBase["build"]; frame?: CoverBase["frame"]; stage: CoverBase["stage"] };
const base = (S: { SHOTS: CoverBase["SHOTS"] }, C: Mod, audio: string, bg?: string): CoverBase => ({ SHOTS: S.SHOTS, build: C.build, frame: C.frame, stage: C.stage, audio, bg });
/** palco só da capa */
const stg = (fn: (d: Dir) => void) => (t: number, cam: CamInfo): Stage => { const d = director(t, cam); fn(d); return d.out; };
/** palco do vídeo (figurantes) sem os bonecos `drop`, mais os da capa */
const over = (C: Mod, id: number, drop: number[], fn: (d: Dir) => void) => (t: number, cam: CamInfo): Stage => {
  const s = C.stage(id, t, cam);
  const d = director(t, cam); fn(d);
  return { places: [...s.places.filter((p) => !(p as Place3).c3 || !drop.includes((p as Place3).c3!.i)), ...d.out.places], fx: d.out.fx };
};
/** câmera olhando o boneco em `at`: az = de onde a câmera vê (graus, 0 = +z), dist, altura do olho e do alvo */
const shot = (at: V3, az: number, dist: number, eye: number, look: number, fov = 42, roll = 0, side = 0): Cam => {
  const a = (az * Math.PI) / 180, rx = Math.cos(a), rz = -Math.sin(a);
  return { pos: [at[0] + Math.sin(a) * dist + rx * side, eye, at[2] + Math.cos(a) * dist + rz * side], look: [at[0] + rx * side, look, at[2] + rz * side], fov, roll };
};

// ---------------- desenhos das capas ----------------
/** despertador com o visor 05:55 */
const alarmD = (p: Pen) => {
  const g = p.g;
  for (const s of [-1, 1]) { p.ell(100 + s * 52, 46, 26, 22, "#ffd84a", 8); p.stroke([[100 + s * 40, 70], [100 + s * 30, 84]], 8, INK); }
  p.stroke([[60, 170], [48, 188]], 10, INK); p.stroke([[140, 170], [152, 188]], 10, INK);
  p.ell(100, 120, 86, 66, "#e2453c", 9);
  g.fillStyle = "#1a1418"; g.strokeStyle = INK; g.lineWidth = 6;
  g.beginPath(); g.roundRect(38, 92, 124, 58, 12); g.fill(); g.stroke();
  g.font = "900 44px 'DejaVu Sans Mono', monospace"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = "#ff4a3a"; g.fillText("05:55", 100, 123);
};
const zapD = (col: string) => (p: Pen) => { for (let i = 0; i < 3; i++) { const a = -0.9 + 0.9 * i; p.stroke([[100 + 40 * Math.cos(a), 100 + 40 * Math.sin(a)], [100 + 88 * Math.cos(a), 100 + 88 * Math.sin(a)]], 14, col); } };

// ---------------- 1. o cômodo ----------------
const C1: V3 = [0.95, 0, -2.0];
export const CapaComodo = makeCover({
  base: base(comodoS, comodoC, "comodo_mix.wav", "#f6e8cf"), id: 3, t: 0.5,
  cam: shot(C1, 18, 2.5, 1.5, 1.42, 42, -0.03),
  stage: stg(({ put, fx }) => {
    put({ i: 1, o: VOCE }, C1, { expr: "dazed", blink: 0, look: 0.2, headTilt: 8, p3: { handR: [0.26, 1.68, 0.12], poleR: [1, 0.3, -0.2] } } as FO, 0.95);
    fx("q1", qmarkD, [C1[0] - 0.5, 1.75, C1[2] + 0.1], 0.42, 0.42, { rot: 0.25 });
    fx("q2", qmarkD, [C1[0] + 0.52, 1.95, C1[2] + 0.05], 0.3, 0.3, { rot: -0.3 });
    fx("q3", qmarkD, [C1[0] + 0.1, 2.12, C1[2]], 0.22, 0.22, { rot: 0.1 });
  }),
  cInf: 9, focus: [C1[0], 1.4, C1[2]],
});

// ---------------- 2. o pé que dorme ----------------
const C2 = peS.STAND;
export const CapaPeDorme = makeCover({
  base: base(peS, peC, "pe_dorme_mix.wav", "#f6e8cf"), id: 3, t: 0.5,
  cam: shot(C2, 20, 3.4, 1.25, 1.02, 42, 0.04),
  stage: stg(({ put, fx }) => {
    put({ i: 1, o: VOCE }, C2, { expr: "shock", blink: 0, tilt: -7, look: 0.4, p3: { handL: [-0.62, 1.05, 0.05], handR: [0.6, 1.25, 0.05], poleL: [-0.3, -1, -0.3], poleR: [0.3, -1, -0.3], legs: [0, 0.04, 0.06, 0.75, 1.6] } } as FO, 0.95);
    const foot: V3 = [C2[0] + 0.1, 0.42, C2[2] + 0.2];
    for (let k = 0; k < 3; k++) fx("z" + k, zD, [foot[0] + 0.28 + 0.16 * k, foot[1] + 0.22 + 0.28 * k, foot[2]], 0.14 + 0.07 * k, 0.14 + 0.07 * k, { rot: 0.2 - 0.1 * k });
    for (let k = 0; k < 4; k++) fx("ant" + k, peC.antD(0.6 * k - 0.8), [foot[0] - 0.12 + 0.09 * k, foot[1] - 0.05 + 0.07 * (k % 2), foot[2] + 0.13], 0.09, 0.09);
    fx("swt", sweatD, [C2[0] - 0.32, 1.62, C2[2] + 0.15], 0.12, 0.16);
  }),
  cInf: 7, focus: [C2[0], 1.0, C2[2]],
});

// ---------------- 3. o holofote ----------------
const C3: V3 = [holoS.DX, 0, -1.4];
export const CapaHolofote = makeCover({
  base: base(holoS, holoC, "holofote_mix.wav", "#2c2a3e"), id: 6, t: 1,
  cam: shot(C3, 0, 2.7, 1.15, 1.45, 46, 0.03),
  stage: stg(({ put, fx }) => {
    put({ i: 1, o: VOCE }, C3, { expr: "shock", blink: 0, p3: { handL: [-0.27, 1.38, 0.17], handR: [0.27, 1.38, 0.17], hop: 0.02 } } as FO, 0.92);
    const E: [number, number, number][] = [[-1.05, 1.95, -0.6], [1.05, 2.1, -0.7], [-1.3, 1.25, -0.4], [1.3, 1.35, -0.3], [-0.75, 2.45, -1.0], [0.8, 2.55, -1.1], [-1.4, 0.65, -0.2], [1.4, 0.75, -0.2]];
    E.forEach(([x, y, z], k) => fx("eyes" + k, holoC.eyesD, [C3[0] + x, y, C3[2] + z], 0.3, 0.3, { rot: 0.15 * Math.sin(k * 2.1) }));
    fx("swt", sweatD, [C3[0] + 0.36, 1.68, C3[2] + 0.1], 0.13, 0.17);
    fx("swt2", sweatD, [C3[0] - 0.38, 1.55, C3[2] + 0.1], 0.1, 0.13);
  }),
  cInf: 6, focus: [C3[0], 1.4, C3[2]],
});

// ---------------- 4. o ouvido no avião ----------------
const C4 = ouvS.SEAT;
export const CapaOuvido = makeCover({
  base: base(ouvS, ouvC, "ouvido_mix.wav"), id: 4, t: 0.5,
  cam: shot(C4, 192, 1.55, 1.28, 1.15, 50, 0.04),
  stage: over(ouvC, 4, [1, 2], ({ put, fx }) => {
    put({ i: 1, o: VOCE }, C4, { mode: "sit", expr: "pained", blink: 0, headTilt: -6, p3: { handL: [-0.33, 1.42, 0], handR: [0.33, 1.42, 0] } } as FO, 0.92);
    put({ i: 2, o: FRIENDS[0] }, ouvS.NEIGH, { mode: "sit", expr: "sleep", blink: 0, headTilt: 12 }, 0.9);
    const ear = (s: number): V3 => [C4[0] + s * 0.36, C4[1] + 0.86, C4[2]];
    fx("pain1", ouvC.painD, ear(1), 0.5, 0.5); fx("pain2", ouvC.painD, ear(-1), 0.42, 0.42);
    fx("z", zD, [ouvS.NEIGH[0] - 0.15, 1.65, ouvS.NEIGH[2] - 0.1], 0.14, 0.14, { rot: 0.2 });
  }),
  cInf: 8, focus: [C4[0], 1.3, C4[2]],
});

// ---------------- 5. o bocejo ----------------
export const CapaBocejo = makeCover({
  base: base(bocS, bocC, "bocejo_mix.wav", "#f6e8cf"), id: 4, t: 0.5,
  cam: { pos: [-1.55, 1.5, -3.45], look: [-0.1, 1.15, -1.03], fov: 44, roll: 0.03 },
  stage: over(bocC, 4, [1, 2], ({ put, fx }) => {
    put({ i: 1, o: VOCE }, bocS.YOU, { mode: "sit", expr: "yawn", blink: 0, headTilt: 8, p3: { handL: [-0.05, 1.3, 0.33], armR: [0.5, 2.3, 0.6], nod: -0.22 } } as FO, 0.88);
    put({ i: 2, o: FRIENDS[6] }, bocS.MATE, { mode: "sit", expr: "yawn", blink: 0, headTilt: -10, p3: { armL: [0.3, 2.4, 0.5], armR: [0.3, 2.4, 0.5], nod: -0.25 } } as FO, 0.86);
    fx("yl1", bocC.yawnLinesD, [bocS.YOU[0] - 0.38, 1.78, bocS.YOU[2]], 0.3, 0.3);
    fx("yl2", bocC.yawnLinesD, [bocS.MATE[0] + 0.36, 1.78, bocS.MATE[2]], 0.3, 0.3);
  }),
  cInf: 7, focus: [bocS.YOU[0], 1.3, bocS.YOU[2]],
});

// ---------------- 6. o despertador ----------------
const C6: V3 = [2.78, 0.44, -3.62];
export const CapaDespertador = makeCover({
  base: base(despS, despC, "despertador_mix.wav", "#1c2236"), id: 3, t: 99,
  cam: shot(C6, 8, 2.4, 1.55, 1.25, 44, -0.03),
  stage: stg(({ put, fx }) => {
    put({ i: 1, o: VOCE }, C6, { mode: "sit", expr: "shock", blink: 0, p3: { yaw: 0, handL: [-0.27, 1.38, 0.17], handR: [0.27, 1.38, 0.17], lean: -0.05 } } as FO, 0.92);
    fx("alarm", alarmD, [C6[0] - 0.62, 1.78, C6[2] + 0.2], 0.62, 0.62, { rot: 0.12 });
    fx("zap1", zapD("#ffd84a"), [C6[0] - 0.62, 1.78, C6[2] + 0.18], 1.0, 1.0, { rot: 2.2 });
    fx("ex", exclD, [C6[0] + 0.48, 1.85, C6[2] + 0.1], 0.36, 0.36, { rot: -0.2 });
    for (let k = 0; k < 3; k++) fx("spk" + k, sparkD("#ffd84a"), [C6[0] + 0.55 - 0.3 * k, 2.15 - 0.05 * k, C6[2]], 0.1, 0.1);
  }),
  cInf: 8, focus: [C6[0], 1.3, C6[2]],
});

// ---------------- 7. o sorvete ----------------
const C7 = sorS.YOUP;
export const CapaSorvete = makeCover({
  base: base(sorS, sorC, "sorvete_mix.wav"), id: 3, t: 0.3,
  cam: shot(C7, 8, 2.3, 1.45, 1.38, 42, 0.04),
  stage: stg(({ put, fx }) => {
    put({ i: 1, o: VOCE }, C7, { expr: "pained", blink: 0, prop: "icecream", headTilt: -8, p3: { handL: [-0.06, 1.66, 0.3], poleL: [-1, -0.2, 0.3], handR: [0.36, 1.2, 0.3], poleR: [1, -0.6, -0.4] } } as FO, 0.92);
    fx("bolt1", sorC.boltD, [C7[0] - 0.42, 1.85, C7[2] + 0.2], 0.42, 0.42, { rot: 0.5 });
    fx("bolt2", sorC.boltD, [C7[0] + 0.45, 1.92, C7[2] + 0.15], 0.34, 0.34, { rot: 2.4 });
    fx("snow1", sorC.snowD, [C7[0] - 0.55, 1.35, C7[2] + 0.1], 0.18, 0.18);
    fx("snow2", sorC.snowD, [C7[0] + 0.6, 1.55, C7[2] + 0.1], 0.14, 0.14);
    fx("ouch", textD("AI!", "#ff5a4a", 120, 14), [C7[0] + 0.05, 2.12, C7[2]], 0.42, 0.42, { rot: -0.12 });
  }),
  cInf: 9, focus: [C7[0], 1.45, C7[2]],
});
