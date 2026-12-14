// "Por que o pé dorme?": the living room (sofa + TV), the studio x-ray leg (painted panel) with the nerve and the
// blood vessel as segmented tubes (they squeeze under the crossing leg), the messages running along the nerve,
// the sleeping-foot tint; the cast and the 2D effects.
import * as THREE from "three";
import { Batch } from "../bridge/build";
import { ctex } from "../bridge/paint";
import { Pen } from "../bridge/toon";
import { NOINK } from "../bridge/ink";
import { BaseWorld, Stage, CamInfo, glowMat } from "../common/world";
import { director } from "../common/castkit";
import { V3, clamp01, hh, ramp } from "../common/engine";
import { house, studio, brain, own, hl, panel } from "../common/sets";
import { VOCE, walk, zD } from "../common/people";
import { W, DX, LEG, SOFA_SIT, STAND, crossAt, legOn, pressAt, squeezeAt, flowAt, chaosAt, asleepAt } from "./story";

const INK = "#241726";
// ---------------- the painted leg (512 x 1024 canvas -> 1.7 x 3.4 m panel) ----------------
const PW = 1.7, PH = 3.4;
const toW = (cx: number, cy: number, dz = 0): V3 => [LEG[0] + (cx / 512 - 0.5) * PW, LEG[1] + (0.5 - cy / 1024) * PH, LEG[2] + dz];
const legTex = () => ctex("xleg", 512, 1024, (g) => {
  g.lineJoin = "round"; g.lineCap = "round";
  const shape = [[150, 0], [330, 0], [345, 300], [330, 430], [345, 520], [325, 640], [310, 860], [330, 900], [470, 950], [480, 1000], [210, 1005], [200, 900], [205, 860], [190, 640], [175, 520], [165, 430], [140, 300]];
  g.beginPath(); shape.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath();
  g.fillStyle = "rgba(245,201,160,0.92)"; g.fill(); g.lineWidth = 14; g.strokeStyle = INK; g.stroke();
  // bones: femur, kneecap, tibia, foot
  g.fillStyle = "#fff6e8"; g.lineWidth = 6;
  const bone = (pts: number[][]) => { g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.fill(); g.stroke(); };
  bone([[220, 0], [270, 0], [272, 400], [290, 440], [200, 440], [218, 400]]);
  g.beginPath(); g.ellipse(305, 470, 26, 34, 0, 0, 7); g.fill(); g.stroke();
  bone([[205, 490], [285, 490], [268, 530], [262, 860], [222, 860], [218, 530]]);
  bone([[215, 880], [270, 875], [440, 950], [440, 975], [220, 975]]);
  g.fillStyle = "rgba(255,255,255,.5)"; g.font = "900 40px 'DejaVu Sans', sans-serif"; g.textAlign = "center";
});
const crossTex = () => ctex("xcross", 768, 384, (g) => {
  g.lineJoin = "round";
  g.beginPath(); g.moveTo(0, 60); g.lineTo(560, 150); g.quadraticCurveTo(700, 175, 720, 250); g.quadraticCurveTo(700, 330, 560, 330); g.lineTo(0, 300); g.closePath();
  g.fillStyle = "rgba(90,120,190,0.95)"; g.fill(); g.lineWidth = 14; g.strokeStyle = INK; g.stroke();
  g.strokeStyle = "rgba(255,255,255,.35)"; g.lineWidth = 10; g.beginPath(); g.moveTo(40, 120); g.lineTo(520, 190); g.stroke();
});
/** nerve path (canvas coords) from the hip down around the outside of the knee to the toes */
const NERVE: [number, number][] = [[205, 0], [200, 260], [222, 420], [318, 462], [300, 560], [282, 800], [300, 905], [380, 945], [455, 968]];
const VESSEL: [number, number][] = [[232, 0], [228, 260], [250, 410], [336, 452], [322, 560], [304, 800], [322, 900], [400, 935], [458, 955]];
const KNEE = toW(318, 462);
const sample = (pts: [number, number][], n: number) => {
  const out: V3[] = [];
  const segs = pts.length - 1;
  for (let i = 0; i <= n; i++) {
    const u = (i / n) * segs, k = Math.min(segs - 1, Math.floor(u)), f = u - k;
    out.push(toW(pts[k][0] + (pts[k + 1][0] - pts[k][0]) * f, pts[k][1] + (pts[k + 1][1] - pts[k][1]) * f));
  }
  return out;
};
const NPTS = sample(NERVE, 60), VPTS = sample(VESSEL, 60);
export const nerveAt = (u: number): V3 => { const x = Math.max(0, Math.min(0.9999, u)) * 60, k = Math.floor(x), f = x - k; const a = NPTS[k], b = NPTS[k + 1]; return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f + 0.09]; };

const tube = (w: BaseWorld, name: string, pts: V3[], r: number, mat: THREE.Material, dz: number) => {
  const g = new THREE.Group(), up = new THREE.Vector3(0, 1, 0);
  for (let i = 0; i < pts.length - 1; i++) {
    const a = new THREE.Vector3(...pts[i]), b = new THREE.Vector3(...pts[i + 1]), d = b.clone().sub(a), L = d.length();
    const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, L * 1.08, 10), mat);
    m.position.copy(a.clone().add(b).multiplyScalar(0.5)); m.position.z += dz;
    m.quaternion.setFromUnitVectors(up, d.normalize()); m.userData.c = m.position.clone(); m.castShadow = true;
    g.add(m);
  }
  w.add(name, g);
};

export const build = (R: THREE.Group, b: Batch, _bn: Batch, w: BaseWorld) => {
  // the coffee table a bit farther from the sofa: the crossed leg's foot would go into its top
  house(R, b, w, { tableDz: 0.3 });
  studio(R, b, DX, "#f2f8ff", "#cfe0f4", "#d8e4f2");
  panel(R, legTex(), LEG, PW, PH, true);
  tube(w, "nerve", NPTS, 0.035, own(w, "nerveHL", "#f4ead0"), 0.08);
  tube(w, "vessel", VPTS, 0.03, own(w, "vesselHL", "#e2453c"), 0.05);
  // the sleeping-foot tint (over the foot)
  const tint = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.42), new THREE.MeshBasicMaterial({ color: "#6a7ab8", transparent: true, opacity: 0, depthWrite: false }));
  tint.position.set(...toW(340, 945, 0.02)); tint.layers.set(NOINK); w.add("footTint", tint);
  // the crossing leg (comes from the left and rests on the knee)
  const cp = panel(R, crossTex(), [KNEE[0] - 0.6, KNEE[1] + 0.25, LEG[2] + 0.16], 1.6, 0.8, true); w.obj.cross = cp;
  // the brain at the top of the nerve
  brain("brainS", w, [LEG[0] - 0.25, LEG[1] + PH / 2 + 0.55, LEG[2]], 0.34);
  const top = toW(205, 0, 0.08);
  const link = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.45, 10), own(w, "nerveTop", "#f4ead0")); link.position.set(top[0] - 0.12, top[1] + 0.22, top[2]); link.rotation.z = 0.45; w.add("nerveTop", link);
  // messages (glowing pills along the nerve) + sparks for the misfire
  const msgs = new THREE.Group();
  for (let i = 0; i < 7; i++) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.06, 12, 10), glowMat("#ffe66a", 1.7)); m.userData.i = i; m.layers.set(NOINK); msgs.add(m); }
  w.add("msgs", msgs);
  const sparks = new THREE.Group();
  for (let i = 0; i < 26; i++) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.045, 10, 8), glowMat(i % 2 ? "#ffe66a" : "#ff8a5a", 1.8)); m.userData.i = i; m.layers.set(NOINK); sparks.add(m); }
  w.add("sparks", sparks);
};

const movie = ["#3a6ad0", "#d0603a", "#5ab04a", "#c84ac0", "#e8c83a"];
export const frame = (id: number, t: number, w: BaseWorld) => {
  const o = w.obj;
  // the TV: a movie (colour cuts) until "acaba", then black
  const tv = w.mats.tvScreen as THREE.MeshBasicMaterial;
  const on = id <= 2 || (id === 3 && t < W.acaba);
  tv.color.set(on ? movie[Math.floor(t * 1.3) % 5] : "#15161c").multiplyScalar(on ? 1.25 : 1);
  // the leg
  hl(w, "nerveHL", id === 5 ? ramp(t, W.nervo - 0.3, 0.3) : id === 9 && chaosAt(id, t) > 0 ? 0.6 + 0.4 * Math.abs(Math.sin(t * 18)) : 0);
  hl(w, "nerveTop", id === 5 ? ramp(t, W.nervo - 0.3, 0.3) : 0);
  const sq = squeezeAt(id, t), pr = pressAt(id, t);
  const vm = w.mats.vesselHL as THREE.MeshLambertMaterial;
  vm.color.set("#e2453c").lerp(new THREE.Color("#8a7a8a"), 0.6 * sq);
  if (id === 9) vm.color.multiplyScalar(1 + 0.3 * ramp(t, W.volta, 0.4) * (1 - ramp(t, W.e8 + 1.0, 0.8)));
  const squash = (g: THREE.Object3D, k: number) => g.children.forEach((m) => {
    const c = m.userData.c as THREE.Vector3, d = Math.hypot(c.x - KNEE[0], c.y - KNEE[1]);
    const f = 1 - k * Math.exp(-(d * d) / 0.05);
    m.scale.set(f, 1, f);
  });
  squash(o.nerve, 0.55 * pr); squash(o.vessel, 0.8 * sq);
  const lo = legOn(id, t);
  o.cross.visible = lo > 0.001;
  o.cross.position.set(KNEE[0] - 0.6 - 2.2 * (1 - lo), KNEE[1] + 0.27 - 0.09 * pr + 0.6 * (1 - lo) * (id === 9 ? 1 : 0), LEG[2] + 0.16);
  const fz = asleepAt(id, t);
  ((o.footTint as THREE.Mesh).material as THREE.MeshBasicMaterial).opacity = 0.55 * fz;
  // messages along the nerve, both ways (up = from the foot)
  const fl = flowAt(id, t), studioShot = id >= 4 && id <= 7 || id === 9 || id === 13;
  o.msgs.visible = studioShot && fl > 0.02;
  o.msgs.children.forEach((m) => {
    const i = m.userData.i as number, dir = i % 2 ? 1 : -1;
    const u = (((i / 7) + dir * t * 0.12 * (0.3 + 0.7 * fl)) % 1 + 1) % 1;
    // pile up at the knee when the nerve is pressed
    const kneeU = 0.42, uu = id === 6 || id === 7 ? (dir < 0 ? Math.min(u, kneeU - 0.02 - 0.015 * i * pr) : Math.max(u, kneeU + 0.02 + 0.015 * i * pr)) : u;
    m.position.set(...nerveAt(uu)); m.scale.setScalar(fl > 0.02 ? 0.6 + 0.4 * fl : 0.01);
  });
  const ch = chaosAt(id, t);
  o.sparks.visible = id === 9 && ch > 0;
  o.sparks.children.forEach((m) => {
    const i = m.userData.i as number, u0 = hh(i, 3), v = (t - W.acorda) * (0.8 + 1.2 * hh(i, 4)) * ch;
    const p = nerveAt(u0), a = hh(i, 5) * Math.PI * 2, r = ((v % 1.2) + 1.2) % 1.2;
    m.position.set(p[0] + Math.cos(a) * r * 0.9, p[1] + Math.sin(a) * r * 0.9, p[2] + 0.05);
    m.scale.setScalar(Math.max(0.01, 1.2 - r));
  });
};

export const antD = (k: number) => (p: Pen) => {
  const g = p.g; g.save(); g.translate(100, 100); g.rotate(k);
  p.ell(-40, 0, 26, 20, INK, 0); p.ell(0, 0, 18, 15, INK, 0); p.ell(36, 0, 24, 18, INK, 0);
  for (const s of [-1, 1]) for (const x of [-12, 0, 12]) p.stroke([[x, 0], [x - 10, s * 38]], 7, INK);
  p.stroke([[50, -8], [70, -30]], 6, INK); p.stroke([[50, 8], [70, 30]], 6, INK);
  g.restore();
};
export const wiggleD = (p: Pen) => { for (let i = 0; i < 3; i++) p.stroke([[40 + 55 * i, 150], [55 + 55 * i, 100], [40 + 55 * i, 50]], 10, "#ffffff"); };

export const stage = (id: number, t: number, cam: CamInfo): Stage => {
  const { out, put, fx, burst } = director(t, cam);
  const you = (at: V3, fo: Parameters<typeof put>[2], sh = true) => put({ i: 1, o: VOCE }, at, fo, 0.95, sh);
  const sit = (fo: Parameters<typeof put>[2]) => you(SOFA_SIT, { mode: "sit", look: -0.8, ...fo }, false);
  const footW = (crossed: number): V3 => crossed > 0.5 ? [SOFA_SIT[0] - 0.14, SOFA_SIT[1] + 0.33, SOFA_SIT[2] + 0.06] : [SOFA_SIT[0] + 0.2, SOFA_SIT[1] + 0.04, SOFA_SIT[2] + 0.06];
  switch (id) {
    case 1: sit({ expr: t > W.filme - 0.2 && t < W.o ? "grin" : "smile", look: -0.8 }); break;
    case 2: sit({ expr: t > W.confortavel ? "smile_closed" : "smile", cross: crossAt(id, t), look: -0.6 }); break;
    case 3: {
      if (t < W.levanta) sit({ expr: t > W.acaba ? "sleep" : "smile", cross: 1, look: -0.8 });
      else {
        const wob = t > W.pe - 0.1 ? Math.sin((t - W.pe) * 14) * 9 * Math.exp(-(t - W.pe) * 0.6) : 0;
        you(STAND, { mode: "stand", expr: t > W.pe - 0.1 ? "shock" : "neutral", tilt: wob, wave: t > W.nao ? 0.8 : undefined });
        if (t > W.pe - 0.1) for (let k = 0; k < 3; k++) { const u = ((t - W.pe) * 0.8 + k / 3) % 1; fx("z" + k, zD, [STAND[0] + 0.25 + 0.15 * u, 0.15 + 0.6 * u, STAND[2] + 0.1], 0.1 + 0.12 * u, 0.1 + 0.12 * u); }
      }
      break;
    }
    case 7: {
      const fz = asleepAt(id, t);
      if (fz > 0.3) for (let k = 0; k < 3; k++) { const u = ((t - W.dormente) * 0.7 + k / 3) % 1; const f0 = toW(390, 930, 0.2); fx("z" + k, zD, [f0[0] + 0.3 * u, f0[1] + 0.5 * u, f0[2]], 0.14 + 0.14 * u, 0.14 + 0.14 * u); }
      break;
    }
    case 8: sit({ expr: t > W.descruza ? "relief" : "nervous", cross: crossAt(id, t), look: 0.3 }); break;
    case 9: burst(W.acorda - 0.05, nerveAt(0.6), 1.4, "#fff3b0"); break;
    case 10: {
      const fwave = t > W.parestesia - 0.1;
      sit({ expr: fwave ? "pained" : Math.floor(t * 6) % 2 ? "laugh" : "pained", look: 0.4, tilt: 3 * Math.sin(t * 9) });
      const f0 = footW(0);
      for (let k = 0; k < 6; k++) { const a = t * (1.5 + 0.3 * k) + k * 1.1; fx("ant" + (k % 3) + Math.round(((a % 6.28) / 6.28) * 8), antD(Math.round(((a % 6.28) / 6.28) * 8) * 0.785), [f0[0] + 0.12 * Math.cos(a), f0[1] + 0.06 + 0.07 * Math.sin(a * 1.3), f0[2] + 0.1], 0.07, 0.07); }
      break;
    }
    case 11: {
      const wk = walk([STAND, [-0.95, 0, -2.6], [-0.8, 0, -1.45]], W.andar - 0.1, W.tropeca, t, cam);
      if (t < W.tenta) you(STAND, { mode: "stand", expr: "smile" });
      else if (t < W.tropeca) you(wk.p, { mode: "stroll", phase: wk.phase, facing: wk.facing, expr: "nervous", tilt: 6 * Math.sin(t * 11) });
      else { const k = clamp01((t - W.tropeca) / 0.25); you([wk.p[0], 0.12 * k, wk.p[2]], { mode: "fall", expr: "dazed", tilt: -8 * k }); out.places[out.places.length - 1].roll = 1.25 * k - 0.08 * Math.sin(clamp01((t - W.tropeca - 0.25) / 0.3) * Math.PI); burst(W.tropeca + 0.1, [wk.p[0] - 0.9, 0.2, wk.p[2] + 0.1], 0.8, "#ffffff"); }
      break;
    }
    case 12: {
      sit({ expr: t > W.mexendo ? "smile_closed" : "neutral", look: 0.2 });
      if (t > W.mexendo - 0.1) { const f0 = footW(0); fx("wig" + (Math.floor(t * 8) % 2), wiggleD, [f0[0] + 0.12 + 0.02 * (Math.floor(t * 8) % 2), f0[1] + 0.12, f0[2] + 0.1], 0.16, 0.16); }
      break;
    }
    case 14: {
      const wk = walk([STAND, [-0.6, 0, -2.2]], W.obedece2 - 0.1, W.parabens, t, cam);
      you(wk.p, { mode: wk.moving ? "march" : "stand", phase: wk.phase, facing: wk.facing, expr: "grin" });
      break;
    }
    case 15: {
      const j = Math.abs(Math.sin((t - W.parabens) * 5));
      you([-0.9, 0.18 * j, -2.3], { mode: "stand", expr: t > W.acordou - 0.2 ? "laugh" : "grin", wave: 0.9, tilt: 6 * Math.sin(t * 5) }, false);
      break;
    }
  }
  return out;
};
export { toW };
