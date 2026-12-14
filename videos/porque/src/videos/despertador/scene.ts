// "Por que a gente acorda antes do despertador?": the bedroom (house at the origin, the digital alarm clock on the
// nightstand), the studio (the brain with its clock, the sun, the routine icons, the cortisol drop), the sleep lab
// (two beds with time signs, the German flag); the cast and the 2D effects.
import * as THREE from "three";
import { Batch } from "../bridge/build";
import { ctex } from "../bridge/paint";
import { Pen } from "../bridge/toon";
import { NOINK } from "../bridge/ink";
import { BaseWorld, Stage, CamInfo, glowMat, textTex } from "../common/world";
import { director, dropD, sparkD } from "../common/castkit";
import { V3, clamp01, ramp } from "../common/engine";
import { house, HOUSE, studio, brain, own, hl, panel, col, box, mesh, setNight } from "../common/sets";
import { VOCE, FRIENDS, zD, textD, qmarkD } from "../common/people";
import { W, DX, DX2, E1, E2, BED_AT, CLOCK, STAND_BY, BIRD, dayPhase, BRAIN, CLK, YOU_ST, SUN, ROUTINE, DROP, BEDS, sleeperAt, FLAG, handsAt } from "./story";

const INK = "#241726";
// ---------------- the digital clock screen ----------------
const DIGITS: Record<string, THREE.Texture> = {};
const digital = (s: string, sub = "") => DIGITS[s + sub] ?? (DIGITS[s + sub] = textTex("dig" + s + sub,
  sub ? [{ s: sub, c: "#ffb0a0", k: 0.45 }, { s, c: "#ff4a3a", k: 1 }] : [{ s, c: "#ff4a3a" }], "#1a1418", 512, 280, null));
/** the time on the nightstand clock per shot */
const clockText = (id: number, t: number): [string, string] =>
  id === 1 ? ["22:30", ""] : id === 2 ? (t > W.seis - 0.1 ? ["06:00", "ALARME"] : ["22:30", ""]) :
  id === 3 ? (t > W.cinco - 0.1 ? ["05:55", ""] : ["05:54", ""]) : id === 7 ? ["04:50", ""] : id === 10 ? ["05:58", ""] :
  id === 12 ? (dayPhase(t) ? ["06:00", ""] : ["22:00", ""]) : id === 14 ? ["06:00", ""] : ["03:00", ""];

// lying in bed: arms straight along the body, under the blanket
const ARMS_DOWN = { armL: [0, 0.12, 0.05], armR: [0, 0.12, 0.05] };

const bedAt = (b: Batch, x: number, z: number) => {
  // frame + headboard, mattress, the blanket pulled up to the chest, pillow (head toward -z)
  box(b, x - 0.85, 0, z - 1.15, x + 0.85, 1.15, z - 1.03, col("#8a5a3c"));
  box(b, x - 0.82, 0, z - 1.05, x + 0.82, 0.14, z + 1.07, col("#8a5a3c"));
  box(b, x - 0.8, 0.12, z - 1.05, x + 0.8, 0.42, z + 1.05, col("#f4f1ea"));
  box(b, x - 0.84, 0.3, z + 0.05, x + 0.84, 0.8, z + 1.08, col("#5a8fe0"));
  box(b, x - 0.84, 0.3, z - 0.03, x + 0.84, 0.83, z + 0.09, col("#f4f1ea"));
};

export const build = (R: THREE.Group, b: Batch, _bn: Batch, w: BaseWorld) => {
  house(R, b, w);
  // the blanket pulled up to the chest + the sheet fold over "you" lying in bed
  box(b, HOUSE.bed[0] - 0.8, 0.5, -3.42, HOUSE.bed[0] + 0.8, 0.8, -2.3, col("#5a8fe0"));
  box(b, HOUSE.bed[0] - 0.8, 0.5, -3.5, HOUSE.bed[0] + 0.8, 0.83, -3.38, col("#f4f1ea"));
  // the digital alarm clock on the nightstand
  box(b, CLOCK[0] - 0.15, 0.6, CLOCK[2] - 0.17, CLOCK[0] + 0.15, 0.83, CLOCK[2] - 0.01, own(w, "alarmHL", "#e2453c"));
  for (const s of [-1, 1]) R.add(mesh(new THREE.SphereGeometry(0.045, 12, 10), col("#ffd84a"), [CLOCK[0] + s * 0.09, 0.85, CLOCK[2] - 0.09]));
  const scrM = new THREE.MeshBasicMaterial({ map: digital("22:30") });
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.26, 0.142), scrM); scr.position.set(CLOCK[0], CLOCK[1], CLOCK[2] - 0.005); scr.layers.set(NOINK);
  w.add("alarmScr", scr); w.mats.alarmScr = scrM;

  // ---- studio ----
  studio(R, b, DX, "#fff6ea", "#f3dcc0", "#efdcc4");
  brain("brainD", w, BRAIN, 0.62);
  // the brain's clock: face, rim, two hands, little bells and feet
  const g = new THREE.Group();
  const face = ctex("bioClock", 512, 512, (c) => {
    c.fillStyle = "#ffffff"; c.beginPath(); c.arc(256, 256, 250, 0, 7); c.fill();
    c.strokeStyle = INK; c.lineCap = "round";
    for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2, r0 = i % 3 ? 200 : 180; c.lineWidth = i % 3 ? 10 : 18; c.beginPath(); c.moveTo(256 + r0 * Math.sin(a), 256 - r0 * Math.cos(a)); c.lineTo(256 + 228 * Math.sin(a), 256 - 228 * Math.cos(a)); c.stroke(); }
    c.fillStyle = INK; c.font = "900 64px 'DejaVu Sans', sans-serif"; c.textAlign = "center"; c.textBaseline = "middle";
    c.fillText("12", 256, 118); c.fillText("6", 256, 400); c.fillText("3", 396, 258); c.fillText("9", 116, 258);
  });
  const fm = new THREE.Mesh(new THREE.CircleGeometry(0.42, 48), new THREE.MeshBasicMaterial({ map: face })); fm.position.z = 0.051; fm.layers.set(NOINK); g.add(fm);
  const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.47, 0.47, 0.1, 48).rotateX(Math.PI / 2), own(w, "clkRim", "#ff7a3d")); rim.castShadow = true; g.add(rim);
  for (const s of [-1, 1]) {
    const bell = mesh(new THREE.SphereGeometry(0.13, 16, 12, 0, Math.PI * 2, 0, Math.PI / 2), col("#ffd84a"), [s * 0.3, 0.42, 0]); bell.rotation.z = -s * 0.5; g.add(bell);
    const leg = mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.2, 8), col("#3a3440"), [s * 0.28, -0.5, 0]); leg.rotation.z = s * 0.5; g.add(leg);
  }
  const hand = (len: number, wd: number, z: number) => { const p = new THREE.Group(); const m = new THREE.Mesh(new THREE.BoxGeometry(wd, len, 0.02), col("#241726")); m.position.set(0, len / 2 - 0.04, 0); m.layers.set(NOINK); p.add(m); p.position.z = z; g.add(p); return p; };
  w.obj.hHour = hand(0.24, 0.05, 0.065); w.obj.hMin = hand(0.36, 0.035, 0.075);
  const hub = new THREE.Mesh(new THREE.CircleGeometry(0.035, 16), col("#ff7a3d")); hub.position.z = 0.085; g.add(hub);
  g.position.set(...CLK); w.add("bioClock", g);
  // the sun (daylight) and the cortisol drop
  const sun = new THREE.Mesh(new THREE.SphereGeometry(0.4, 24, 16), glowMat("#ffd84a", 1.5)); sun.position.set(...SUN); sun.layers.set(NOINK); w.add("sunBall", sun);
  const dg = new THREE.Group(), dm = own(w, "dropMat", "#ffa62b");
  const ball = mesh(new THREE.SphereGeometry(0.5, 28, 20), dm, [0, 0, 0]); dg.add(ball);
  const tip = mesh(new THREE.ConeGeometry(0.43, 0.62, 28), dm, [0, 0.52, 0]); dg.add(tip);
  const shine = new THREE.Mesh(new THREE.CircleGeometry(0.09, 16), glowMat("#ffffff", 1.2)); shine.scale.set(0.8, 1.4, 1); shine.position.set(-0.2, 0.12, 0.5); shine.layers.set(NOINK); dg.add(shine);
  dg.position.set(...DROP); w.add("drop", dg);

  // ---- the sleep lab ----
  studio(R, b, DX2, "#eef2fa", "#cdd8ea", "#dfe6f0");
  BEDS.forEach((p, i) => {
    bedAt(b, p[0], p[2]);
    const sign = panel(R, textTex("labSign" + i, [{ s: i ? "9:00" : "6:00", c: "#14101c" }], i ? "#8fd8ff" : "#ffd84a", 512, 256, "#14101c"), [p[0], 1.48, p[2] - 1.02], 0.78, 0.39);
    sign.layers.set(NOINK);
  });
  const flag = ctex("flagDE", 300, 180, (c) => { c.fillStyle = "#1a1a1a"; c.fillRect(0, 0, 300, 60); c.fillStyle = "#dd2b2b"; c.fillRect(0, 60, 300, 60); c.fillStyle = "#ffce2b"; c.fillRect(0, 120, 300, 60); });
  const fl = panel(R, flag, FLAG, 1.2, 0.72); fl.layers.set(NOINK);
  box(b, FLAG[0] - 0.66, FLAG[1] - 0.4, FLAG[2] - 0.05, FLAG[0] - 0.62, FLAG[1] + 0.4, FLAG[2] - 0.01, col("#8a5a3c"));
};

export const frame = (id: number, t: number, w: BaseWorld) => {
  const o = w.obj;
  const night = id === 1 || id === 2 || id === 3 || id === 7 || (id === 12 && !dayPhase(t));
  setNight(w, "winR", night); setNight(w, "winL", night);
  hl(w, "doorHL", 0); hl(w, "chargerHL", 0); hl(w, "sofaHL", 0); hl(w, "sofaHL2", 0);
  // the nightstand clock
  const [txt, sub] = clockText(id, t);
  const m = w.mats.alarmScr as THREE.MeshBasicMaterial, tx = digital(txt, sub);
  if (m.map !== tx) { m.map = tx; m.needsUpdate = true; }
  hl(w, "alarmHL", id === 2 && t > W.seis - 0.1 ? 0.35 * (0.5 + 0.5 * Math.sin(t * 12)) : 0);
  // studio
  const st = id === 4 || id === 5 || id === 6 || id === 11 || id === 13;
  o.brainD.visible = st; o.bioClock.visible = st;
  const [hA, mA] = handsAt(id, t);
  o.hHour.rotation.z = -hA; o.hMin.rotation.z = -mA;
  const wob = id === 11 && t > W.perde - 0.15 ? 0.12 * Math.sin(t * 30) * Math.exp(-(t - W.perde + 0.15) * 2) : 0;
  o.bioClock.rotation.z = wob;
  hl(w, "brainDMat", id === 5 ? 0.25 + 0.15 * Math.sin(t * 6) : id === 13 ? 0.3 * ramp(t, W.acertar - 0.2, 0.3) : 0);
  hl(w, "clkRim", id === 5 ? 0.4 + 0.3 * Math.sin(t * 8) : id === 6 ? 0.5 * ramp(t, W.e7 - 0.5, 0.3) : 0);
  o.sunBall.visible = id === 6;
  o.sunBall.scale.setScalar(1 + 0.06 * Math.sin(t * 5));
  o.drop.visible = id === 8;
  const pop = ramp(t, W.cortisol - 0.25, 0.25);
  o.drop.scale.setScalar(0.3 + 0.7 * pop * (1 + 0.04 * Math.sin(t * 7)));
  o.drop.position.y = DROP[1] + 0.06 * Math.sin(t * 3);
  hl(w, "dropMat", 0.15 + 0.1 * Math.sin(t * 6));
};

// ---------------- effect drawings ----------------
const batteryD = (lv: number, c = "#5ee08a") => (p: Pen) => {
  p.poly([[20, 55], [170, 55], [170, 145], [20, 145]], "#ffffff", 9); p.poly([[170, 80], [190, 80], [190, 120], [170, 120]], INK, 0);
  for (let i = 0; i < Math.round(4 * lv); i++) p.poly([[34 + 34 * i, 68], [60 + 34 * i, 68], [60 + 34 * i, 132], [34 + 34 * i, 132]], c, 0);
};
const noD = textD("✗", "#ff3b30", 160, 14);
const gearD = (p: Pen) => {
  const pts: [number, number][] = [];
  for (let i = 0; i < 40; i++) { const a = (i / 40) * Math.PI * 2, r = Math.floor(i / 2) % 2 ? 66 : 88; pts.push([100 + r * Math.cos(a), 100 + r * Math.sin(a)]); }
  p.poly(pts, "#c8ccd6", 8); p.ell(100, 100, 30, 30, "#ffa62b", 7);
};
const bedIconD = (p: Pen) => { p.poly([[20, 90], [180, 90], [180, 150], [20, 150]], "#5a8fe0", 8); p.poly([[20, 50], [45, 50], [45, 170], [20, 170]], "#c98a52", 7); p.ell(75, 78, 28, 16, "#ffffff", 6); };
const plateD = (p: Pen) => { p.ell(100, 110, 80, 52, "#ffffff", 8); p.ell(100, 106, 50, 30, "#ffd84a", 6); p.ell(86, 100, 14, 10, "#e2453c", 0); p.ell(116, 112, 12, 9, "#5cb24c", 0); };
const shoeD = (p: Pen) => { p.poly([[25, 70], [85, 70], [110, 105], [175, 115], [180, 150], [25, 150]], "#ff5a7a", 8); p.stroke([[60, 95], [80, 90]], 6, "#ffffff"); p.stroke([[62, 115], [88, 110]], 6, "#ffffff"); };
const raysD = (p: Pen) => { for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; p.stroke([[100 + 62 * Math.cos(a), 100 + 62 * Math.sin(a)], [100 + 92 * Math.cos(a), 100 + 92 * Math.sin(a)]], 9, "#ffd84a"); } };
const birdD = (p: Pen) => {
  p.ell(100, 120, 58, 46, "#ffd84a", 8); p.ell(150, 78, 30, 30, "#ffd84a", 8);
  p.poly([[176, 74], [198, 84], [176, 92]], "#ff9f43", 6); p.ell(156, 72, 6, 6, INK, 0);
  p.poly([[60, 110], [100, 100], [92, 140]], "#ffc22b", 6); p.stroke([[90, 164], [86, 190]], 6); p.stroke([[110, 164], [114, 190]], 6);
};
const noteD = textD("♪", "#ffffff", 150, 12);

export const stage = (id: number, t: number, cam: CamInfo): Stage => {
  const { out, put, fx, burst } = director(t, cam);
  const you = (at: V3, fo: Parameters<typeof put>[2], sh = true) => put({ i: 1, o: VOCE }, at, fo, 0.92, sh);
  const last = () => out.places[out.places.length - 1];
  /** lying face up in the bedroom bed */
  const lie = (fo: Parameters<typeof put>[2], at: V3 = BED_AT, i = 1, o = VOCE) => { put({ i, o }, at, { mode: "stand", ...fo, p3: ARMS_DOWN } as Parameters<typeof put>[2], 0.92, false); Object.assign(last(), { pitch: -Math.PI / 2, yaw: 0, roll: 0 }); };
  const zzz = (at: V3, k = 0) => { for (let j = 0; j < 3; j++) { const u = ((t + k) * 0.6 + j / 3) % 1; fx("z", zD, [at[0] + 0.15 + 0.25 * u, at[1] + 0.25 + 0.5 * u, at[2]], 0.12 + 0.1 * u, 0.12 + 0.1 * u); } };
  const pillowHead: V3 = [BED_AT[0], 0.75, -3.75];
  switch (id) {
    case 1: case 2: {
      you(STAND_BY, { mode: "stand", expr: id === 1 ? (t > 0.9 ? "yawn" : "smile") : "smile", wave: id === 1 && t > 0.9 ? 0.9 : undefined, look: -0.5 });
      if (id === 2 && t > W.seis - 0.1) { const u = clamp01((t - W.seis + 0.1) / 0.15); for (let k = 0; k < 3; k++) fx("spk", sparkD("#ffd84a"), [CLOCK[0] - 0.18 + 0.18 * k, 0.95 + 0.04 * Math.sin(t * 8 + k), CLOCK[2] + 0.02], 0.06 * u, 0.06 * u); }
      break;
    }
    case 3: {
      const awake = t > W.abre - 0.08;
      lie({ expr: awake ? (t > W.cinco3 - 0.1 ? "shock" : "neutral") : "sleep", look: awake ? Math.sin(t * 2) * 0.3 : 0 });
      if (!awake) zzz(pillowHead);
      if (t > W.cinco3 - 0.05) { const u = clamp01((t - W.cinco3 + 0.05) / 0.15); fx("q", qmarkD, [pillowHead[0] + 0.45, 1.25, pillowHead[2] - 0.1], 0.3 * u, 0.3 * u); }
      break;
    }
    case 4: case 5: case 6: case 11: case 13: {
      const show = id === 4 || id === 11 || id === 13;
      if (show) you(YOU_ST, {
        mode: "stand", look: 0.7,
        expr: id === 4 ? (t > W.pilha - 0.1 ? "grin" : "smile") : id === 11 ? (t > W.perde - 0.1 ? "dazed" : "worried") : t > W.acertar - 0.1 ? "laugh" : "smile",
        wave: id === 4 && t > W.relogio - 0.3 && t < W.pilha + 0.6 ? 0.8 : id === 13 && t > W.acertar - 0.1 ? 0.9 : undefined,
      });
      if (id === 4 && t > W.pilha - 0.1) {
        const u = clamp01((t - W.pilha + 0.1) / 0.15), at: V3 = [CLK[0], CLK[1] + 0.8, CLK[2] + 0.15];
        fx("bat", batteryD(1), at, 0.36 * u, 0.36 * u); fx("no", noD, [at[0], at[1], at[2] + 0.02], 0.3 * u, 0.3 * u);
      }
      if (id === 5) for (let k = 0; k < 4; k++) { const a = t * 1.4 + k * 1.57; fx("spk", sparkD("#ffd84a"), [CLK[0] + 0.7 * Math.cos(a), CLK[1] + 0.6 * Math.sin(a), CLK[2] + 0.1], 0.12, 0.12); }
      if (id === 6) {
        fx("rays", raysD, [SUN[0], SUN[1], SUN[2] + 0.1], 1.4, 1.4, { rot: t * 0.6 });
        const icons = [bedIconD, plateD, shoeD];
        ROUTINE.forEach((p, k) => { const u = clamp01((t - W.rotina + 0.1 - 0.12 * k) / 0.15); fx("ic" + k, icons[k], p, 0.5 * u, 0.5 * u); });
      }
      if (id === 11) {
        if (t > W.perde - 0.1) { const u = clamp01((t - W.perde + 0.1) / 0.15); fx("q", qmarkD, [YOU_ST[0] + 0.1, 2.2, YOU_ST[2]], 0.3 * u, 0.3 * u); fx("q2", qmarkD, [CLK[0] + 0.7, 2.6, CLK[2]], 0.25 * u, 0.25 * u); }
      }
      if (id === 13 && t > W.acertar - 0.1) { const u = clamp01((t - W.acertar + 0.1) / 0.15); for (let k = 0; k < 6; k++) { const a = k * 1.05 + t; fx("spk", sparkD("#5ee08a"), [CLK[0] + 0.75 * Math.cos(a), CLK[1] + 0.65 * Math.sin(a), CLK[2] + 0.1], 0.12 * u, 0.12 * u); } }
      break;
    }
    case 7: {
      lie({ expr: "sleep" });
      zzz(pillowHead);
      // the body gets ready: orange drops of hormone rising, then the motor starts
      if (t > W.solta - 0.1) for (let k = 0; k < 7; k++) {
        const u = ((t - W.solta) * 0.55 + k / 7) % 1, x = BED_AT[0] - 0.55 + 0.18 * k;
        fx("drop" + k, dropD("#ffa62b"), [x, 0.85 + 0.7 * u, -3.3 + 0.12 * Math.sin(k * 2)], 0.16 * (1 - 0.3 * u), 0.16 * (1 - 0.3 * u));
      }
      if (t > W.motor - 0.1) {
        const u = clamp01((t - W.motor + 0.1) / 0.15), at: V3 = [BED_AT[0] + 0.25, 1.5, -3.6];
        fx("gear", gearD, at, 0.45 * u, 0.45 * u, { rot: (t - W.motor) * 6 });
        burst(W.motor + 0.05, at, 0.9, "#ffd84a");
      }
      break;
    }
    case 8: {
      you(YOU_ST, { mode: "stand", expr: t > W.cortisol - 0.1 ? "grin" : "shock", look: 0.8, wave: t > W.cortisol ? 0.8 : undefined });
      if (t > W.cortisol - 0.1) { const u = clamp01((t - W.cortisol + 0.1) / 0.15); fx("gear", gearD, [DROP[0] + 0.75, DROP[1] + 0.75, DROP[2] + 0.1], 0.4 * u, 0.4 * u, { rot: (t - W.cortisol) * 6 }); }
      break;
    }
    case 9: {
      // the 6 o'clock sleeper (left) and the 9 o'clock sleeper (right)
      [0, 1].forEach((i) => {
        const awake = i === 0 && t > W.subindo - 0.1;
        put({ i: 2 + i, o: i ? FRIENDS[3] : FRIENDS[5] }, sleeperAt(i), { mode: "stand", expr: awake ? "smile_closed" : "sleep", p3: ARMS_DOWN } as Parameters<typeof put>[2], 0.92, false);
        Object.assign(last(), { pitch: -Math.PI / 2, yaw: 0, roll: 0 });
        if (!awake) zzz([BEDS[i][0], 0.75, BEDS[i][2] - 0.4], i * 0.37);
      });
      if (t > W.subindo - 0.1 && t < W.quem2) for (let k = 0; k < 5; k++) {
        const u = ((t - W.subindo) * 0.6 + k / 5) % 1;
        fx("drop" + k, dropD("#ffa62b"), [BEDS[0][0] - 0.4 + 0.2 * k, 0.85 + 0.6 * u, BEDS[0][2] + 0.1], 0.14, 0.14);
      }
      if (t > W.nao2 - 0.1) { const u = clamp01((t - W.nao2 + 0.1) / 0.15); fx("no", noD, [BEDS[1][0] + 0.45, 1.25, BEDS[1][2] - 0.3], 0.35 * u, 0.35 * u); }
      break;
    }
    case 10: {
      const up = t > W.termina - 0.12;
      if (!up) {
        lie({ expr: t > W.barulhinho + 0.1 ? "shock" : "smile_closed" });
        const lv = 0.25 + 0.75 * clamp01((t - W.quase + 0.2) / 0.6);
        fx("bat", batteryD(lv), [BED_AT[0] + 0.05, 1.05, -3.2], 0.36, 0.36);
      } else you(STAND_BY, { mode: "stand", expr: "grin", wave: 0.9, look: -0.3, tilt: 3 * Math.sin(t * 5) });
      // the little bird on the window sill: a chirp is enough
      const hop = t > W.barulhinho - 0.15 ? 0.04 * Math.abs(Math.sin((t - W.barulhinho) * 14)) : 0;
      fx("bird", birdD, [BIRD[0], BIRD[1] + hop, BIRD[2]], 0.24, 0.24);
      if (t > W.barulhinho - 0.1) for (let k = 0; k < 2; k++) { const u = ((t - W.barulhinho) * 1.2 + k / 2) % 1; fx("note" + k, noteD, [BIRD[0] - 0.1 - 0.25 * u, BIRD[1] + 0.2 + 0.3 * u, BIRD[2] + 0.05], 0.14, 0.14); }
      break;
    }
    case 12: {
      const day = dayPhase(t);
      lie({ expr: day ? "grin" : "sleep" });
      if (!day) zzz(pillowHead);
      else for (let k = 0; k < 4; k++) { const a = t * 2 + k * 1.57; fx("spk", sparkD("#ffd84a"), [pillowHead[0] + 0.5 * Math.cos(a), 1.05 + 0.3 * Math.sin(a), pillowHead[2] + 0.2], 0.1, 0.1); }
      break;
    }
    case 14: {
      you([STAND_BY[0], 0.1 * Math.abs(Math.sin((t - W.parabens) * 5)), STAND_BY[2] + 0.1], { mode: "stand", expr: t > W.bateria - 0.2 ? "laugh" : "grin", wave: 0.9 });
      if (t > W.bateria - 0.1) { const u = clamp01((t - W.bateria + 0.1) / 0.15), at: V3 = [STAND_BY[0] + 0.6, 1.9, STAND_BY[2]]; fx("bat", batteryD(0, "#ff5a4a"), at, 0.32 * u, 0.32 * u); fx("no", noD, [at[0], at[1], at[2] + 0.02], 0.28 * u, 0.28 * u); }
      break;
    }
  }
  void E1; void E2; void DX; void DX2; void FLAG; void BRAIN; void ramp;
  return out;
};
