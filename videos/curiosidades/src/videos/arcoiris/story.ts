// "O pote de ouro do Pedrinho" (por que não dá pra chegar no arco-íris): shot plan, word times, camera, lens.
// The countryside at the origin (a straight road toward -z, the hill on the left, the river with a bridge), the
// rainbow always anchored to the viewer, the high-altitude cloud deck (y ~ 420) for the airplane, and the studio at
// DX (the giant raindrop) and DX+10 (the 42-degree diagram with the rain curtain).
import { V3, F, ShotDef, Key, Dof, Shot, shotTools, camTools, dofTool, push, zoom, orbit, wordTimes, Wd, clamp01, ramp, lerp } from "../common/engine";
import WORDS from "../../../voice/arcoiris/words.json";

export const words = WORDS as Wd[];
export const W = wordTimes(words);
export const TOTAL = 1345;
export const DX = 1000;
export const P = {
  hill: [-15, 0, -50] as V3, river: -90, drop: [DX, 1.5, -1.5] as V3,
  sun2: [DX + 10 - 3.0, 3.3, -2.6] as V3, curtain: DX + 10 + 0.6, kids: [[-0.6, 0, 0], [0.8, 0, -0.4]] as V3[],
  plane: [0, 452, -6] as V3, deck: 420,
};
export const DROP_R = 1.05;
/** the rainbow: angular radius and depression of the centre (cartoon-sized: the real one is 42 deg wide) */
export const RB = { D: 250, rad: 16, dep: 6, yaw: -16 };
const AFTER_RAIN = { sky: ["#c9d9ec", "#a9c3e4", "#86a8d8", "#6f95cf", "#5d86c8"], fog: "#c9d9ec", fogNear: 60, fogFar: 520, cloudTint: "#d8dde8" };
const HIGH = { sky: ["#dfeaf8", "#b4ccef", "#86aee6", "#5f90dc", "#4a7fd4"], fog: "#e8f0fa", fogNear: 200, fogFar: 1200, clouds: false };

/** Pedrinho's position along the road (z) per shot */
export const rideZ = (id: number, t: number) =>
  id === 1 ? -120 - 5 * t : id === 2 ? -150 - 5 * (t - W.e) : id === 3 ? -6 * Math.max(0, t - W.saiu) ** 2 / 1.2 : id === 4 ? -40 - 5.5 * (t - W.passou) : id === 5 ? -88 - 5.5 * (t - W.passou2) : 0;
export const riding = (id: number, t: number) => id === 1 || id === 2 || id === 4 || id === 5 || (id === 3 && t > W.saiu);

export const SHOTS: ShotDef[] = [
  { id: 1, a: 0, b: F(W.e), light: "day", sunAz: 160, sunEl: 30, ...AFTER_RAIN },            // 3 km after the pot of gold
  { id: 2, a: F(W.e), b: F(W.depois), light: "day", sunAz: 160, sunEl: 30, ...AFTER_RAIN },   // and the rainbow went along
  { id: 3, a: F(W.depois), b: F(W.passou), light: "day", sunAz: 160, sunEl: 30, ...AFTER_RAIN }, // it rises behind the hill
  { id: 4, a: F(W.passou), b: F(W.passou2), light: "day", sunAz: 160, sunEl: 30, ...AFTER_RAIN }, // past the hill: farther
  { id: 5, a: F(W.passou2), b: F(W.sabe), light: "day", sunAz: 160, sunEl: 30, ...AFTER_RAIN },  // past the river: farther still
  { id: 6, a: F(W.sabe), b: F(W.cada), light: "day", sunAz: 160, sunEl: 30, ...AFTER_RAIN },  // it isn't anywhere
  { id: 7, a: F(W.cada), b: F(W.mas), light: "day", sunAz: 150, sunEl: 50 },                  // a drop = a prism
  { id: 8, a: F(W.mas), b: F(W.voce), light: "day", sunAz: 150, sunEl: 50 },                  // only the drops at 42 degrees
  { id: 9, a: F(W.voce), b: F(W.por2), light: "day", sunAz: 150, sunEl: 50 },                 // you walk: other drops shine
  { id: 10, a: F(W.por2), b: F(W.e6), light: "day", sunAz: 150, sunEl: 50 },                  // the sun at your back
  { id: 11, a: F(W.e6), b: F(W.e7), light: "day", sunAz: 160, sunEl: 30, ...AFTER_RAIN },     // everyone has their own
  { id: 12, a: F(W.e7), b: F(W.de5), light: "day", sunAz: 160, sunEl: 30, ...AFTER_RAIN },    // a full circle, hidden by the ground
  { id: 13, a: F(W.de5), b: F(W.o11), light: "day", sunAz: 160, sunEl: 35, ...HIGH },         // from a plane: the whole wheel
  { id: 14, a: F(W.o11), b: TOTAL, light: "golden", sunAz: 160, sunEl: 12 },                  // now he wants to be a pilot
];
export const XFADE: Record<number, number> = { 2: 10, 4: 10, 5: 10, 8: 8, 9: 8, 10: 8, 12: 10, 13: 12 };
export const FLASH_AT = [F(W.sabe)];
export const { shotAt, layersAt } = shotTools(SHOTS, XFADE);

// ---------------- the rainbow anchor (the viewer's eye) ----------------
const rad = (d: number) => (d * Math.PI) / 180;
/** centre + radius of the rainbow seen from `eye` (looking toward -z rotated by RB.yaw) */
export const rainbowFor = (eye: V3): { c: V3; r: number; dir: V3 } => {
  const yw = rad(RB.yaw), dp = rad(RB.dep);
  const dir: V3 = [Math.sin(yw) * Math.cos(dp), -Math.sin(dp), -Math.cos(yw) * Math.cos(dp)];
  return { c: [eye[0] + RB.D * dir[0], eye[1] + RB.D * dir[1], eye[2] + RB.D * dir[2]], r: RB.D * Math.tan(rad(RB.rad)), dir };
};
export const eyeOf = (id: number, t: number): V3 => (id === 11 || id === 12 || id === 6 ? [0, 1.3, 0] : [0, 1.3, rideZ(id, t)]);

// ---------------- the 42-degree diagram ----------------
/** the walker's x in the diagram (shot 9 walks right) */
export const walkX = (id: number, t: number) => DX + 10 - 1.5 + (id === 9 ? 0.9 * ramp(t, W.anda - 0.1, 2.0) : id === 10 ? 0.9 : 0);
export const SUN_EL = 30;

// ---------------- the drop's light path (2D in the x-y plane of the drop) ----------------
const D0 = P.drop, R = DROP_R;
const on = (a: number, k = 1): V3 => [D0[0] + R * k * Math.cos(rad(a)), D0[1] + R * k * Math.sin(rad(a)), D0[2]];
export const RAY = {
  from: [D0[0] - 2.6, D0[1] + 0.6 * R, D0[2]] as V3, enter: on(143), back: on(-8),
  exit: (k: number) => on(-122 + 4 * k), out: (k: number): V3 => { const e = on(-122 + 4 * k), a = rad(180 + 40 + 0.5 * k); return [e[0] + 1.9 * Math.cos(a), e[1] + 1.9 * Math.sin(a), e[2]]; },
};
export const BANDS = ["#ff4a3a", "#ff9f2a", "#ffe23a", "#4ad86a", "#3a9aff", "#8a5aff"];

// ---------------- camera ----------------
const follow = (id: number, off: V3, ahead: V3, fov: number, roll = 0) => (f: number): Shot => {
  const z = rideZ(id, f / 30);
  return { pos: [off[0], off[1], z + off[2]], look: [ahead[0], ahead[1], z + ahead[2]], fov, roll };
};
const CAMS: Record<number, Key[]> = {
  1: [{ f: 0, s: follow(1, [1.0, 1.35, 4.4], [-4, 3.2, -40], 54, 0.02) }],
  2: [{ f: F(W.e), s: follow(2, [3.5, 2.6, 9], [-8, 6, -50], 54, -0.02) }],
  3: [{ f: F(W.depois), s: (f) => ({ ...push([1.8, 1.3, 4.0], [-4, 3.5, -40], f, F(W.depois), 0.0015, { fov: 54 }), pos: [1.8, 1.3, 4.0 + Math.min(0, rideZ(3, f / 30))] }) }],
  4: [{ f: F(W.passou), s: follow(4, [1.1, 1.5, 4.6], [-4, 3.4, -40], 54, 0.02) }],
  5: [{ f: F(W.passou2), s: follow(5, [0.9, 1.9, 5.2], [-4, 3.4, -40], 54, -0.02) }],
  6: [{ f: F(W.sabe), s: (f) => zoom([1.8, 1.3, 4.0], [-4, 3.5, -40], 54, f, F(W.sabe), 0.0015) }],
  7: [{ f: F(W.cada), s: (f) => push([D0[0] - 0.6, 1.4, 7.5], [D0[0] - 0.6, 1.2, D0[2]], f, F(W.cada), 0.0015, { fov: 50 }) }],
  8: [{ f: F(W.mas) - 4, s: (f) => push([DX + 10 + 0.2, 1.8, 6.2], [DX + 10 + 0.2, 1.6, -1.8], f, F(W.mas), 0.0012, { fov: 50 }) }],
  9: [{ f: F(W.voce) - 4, s: (f) => push([DX + 10 + 0.5, 1.8, 6.0], [DX + 10 + 0.5, 1.6, -1.8], f, F(W.voce), 0.0012, { fov: 50 }) }],
  10: [{ f: F(W.por2) - 4, s: (f) => zoom([DX + 10 - 0.8, 2.0, 6.4], [DX + 10 - 0.9, 1.8, -1.8], 50, f, F(W.por2), 0.0015, { roll: 0.02 }) }],
  11: [{ f: F(W.e6), s: (f) => zoom([0.4, 1.4, 4.6], [-4, 3.5, -40], 54, f, F(W.e6), 0.0015) }],
  12: [{ f: F(W.e7), s: (f) => zoom([0.5, 1.6, 6.0], [-68, -24, -239], 60, f, F(W.e7), 0.001) }],
  13: [{ f: F(W.de5), s: (f) => push([0, 466, 26], [0, 420, -60], f, F(W.de5), 0.002, { fov: 56, roll: 0.03 }) }],
  14: [{ f: F(W.o11), s: (f) => zoom([1.2, 1.5, 3.0], [0.1, 1.15, 0], 44, f, F(W.o11), 0.002) }],
};
const KICKS: [number, number][] = [];
export const { camAt } = camTools(CAMS, KICKS);

const DOF: Dof[] = [
  { f: 0, cInf: 3, focus: (f) => [0, 1.0, rideZ(1, f / 30)] }, { f: F(W.e), cInf: 2, focus: (f) => [0, 1.0, rideZ(2, f / 30)] },
  { f: F(W.depois), cInf: 4, focus: (f) => [0.3, 1.0, Math.min(0.3, rideZ(3, f / 30))] }, { f: F(W.passou), cInf: 3, focus: (f) => [0, 1.0, rideZ(4, f / 30)] },
  { f: F(W.passou2), cInf: 3, focus: (f) => [0, 1.2, rideZ(5, f / 30)] }, { f: F(W.sabe), cInf: 5, focus: () => [0.5, 1.0, 0.3] },
  { f: F(W.cada), cInf: 2 }, { f: F(W.mas), cInf: 1 }, { f: F(W.e6), cInf: 4, focus: () => [0, 1.0, -0.2] }, { f: F(W.e7), cInf: 0 }, { f: F(W.de5), cInf: 0 }, { f: F(W.o11), cInf: 10 },
];
export const dofAt = dofTool(DOF);
void orbit; void clamp01; void lerp;

/** a point on the rainbow ring seen from `eye`, at angle a (deg, 90 = top) */
export const ringPt = (eye: V3, a: number, k = 1): V3 => {
  const { c, r, dir } = rainbowFor(eye);
  const n = Math.hypot(dir[2], dir[0]), rx = -dir[2] / n, rz = dir[0] / n;
  let u: V3 = [-rz * dir[1], rz * dir[0] - rx * dir[2], rx * dir[1]];
  const nu = Math.hypot(...u); u = [u[0] / nu, u[1] / nu, u[2] / nu];
  if (u[1] < 0) u = [-u[0], -u[1], -u[2]];
  const ar = (a * Math.PI) / 180, ca = Math.cos(ar), sa = Math.sin(ar);
  return [c[0] + r * k * (ca * rx + sa * u[0]), c[1] + r * k * sa * u[1], c[2] + r * k * (ca * rz + sa * u[2])];
};
