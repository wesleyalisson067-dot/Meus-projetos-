// "Efeito holofote": the classroom, the bedroom at night (house at HX), the dark stage with spotlight cones at DX;
// the cast (you, the class, the student with the embarrassing t-shirt) and the 2D effects.
import * as THREE from "three";
import { Batch } from "../bridge/build";
import { Pen } from "../bridge/toon";
import { NOINK } from "../bridge/ink";
import { BaseWorld, Stage, CamInfo } from "../common/world";
import { director } from "../common/castkit";
import { V3, clamp01, ramp } from "../common/engine";
import { house, HOUSE, classroom, CLASS, studio, hl, setNight, col, box } from "../common/sets";
import { VOCE, FRIENDS, walk, exclD, starD } from "../common/people";
import { W, DX, HX, PATH_IN, T_IN0, T_IN1, SEATED, SPOTS } from "./story";

const INK = "#241726";
const spotlight = (w: BaseWorld, name: string, at: V3, h = 4.2, r = 0.95) => {
  const g = new THREE.Group();
  const m = new THREE.MeshBasicMaterial({ color: new THREE.Color("#fff2b0"), transparent: true, opacity: 0.22, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
  const cone = new THREE.Mesh(new THREE.CylinderGeometry(0.12, r, h, 32, 1, true), m); cone.position.y = h / 2; cone.layers.set(NOINK); g.add(cone);
  const disc = new THREE.Mesh(new THREE.CircleGeometry(r, 40), new THREE.MeshBasicMaterial({ color: new THREE.Color("#fff2b0").multiplyScalar(1.05), transparent: true, opacity: 0.75, depthWrite: false }));
  disc.rotation.x = -Math.PI / 2; disc.position.y = 0.012; disc.layers.set(NOINK); g.add(disc);
  const lampM = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.2, 0.3, 16), col("#3a3d47")); lampM.position.y = h + 0.1; g.add(lampM);
  g.position.set(...at); w.add(name, g); w.mats[name] = m; w.mats[name + "D"] = disc.material as THREE.Material;
  return g;
};

export const build = (R: THREE.Group, b: Batch, _bn: Batch, w: BaseWorld) => {
  classroom(R, b, w);
  house(R, b, w, { X: HX });
  studio(R, b, DX, "#2c2a3e", "#121220", "#26243a");
  spotlight(w, "spotYou", [DX, 0, -1.4], 4.4, 1.0);
  SPOTS.forEach((p, i) => spotlight(w, "spot" + i, p, 4.2, 0.75));
  // the blanket pulled up to the chest + the sheet fold (over "you" lying in bed, shot 4)
  box(b, HX + HOUSE.bed[0] - 0.8, 0.5, -3.42, HX + HOUSE.bed[0] + 0.8, 0.8, -2.3, col("#5a8fe0"));
  box(b, HX + HOUSE.bed[0] - 0.8, 0.5, -3.5, HX + HOUSE.bed[0] + 0.8, 0.83, -3.38, col("#f4f1ea"));
  // a little stage edge
  box(b, DX - 3, 0, -3.2, DX + 3, 0.06, 0.4, col("#3a3450"));
};

export const frame = (id: number, t: number, w: BaseWorld) => {
  const o = w.obj;
  setNight(w, "winR", id === 4); setNight(w, "winL", id === 4);
  hl(w, "classDoorHL", 0);
  const you = id === 5 || id === 6;
  o.spotYou.visible = you;
  const on = id === 5 ? ramp(t, W.luz - 0.15, 0.25) : id === 6 ? 1 : 0;
  (w.mats.spotYou as THREE.MeshBasicMaterial).opacity = 0.22 * on * (id === 6 ? 1.6 : 1);
  (w.mats.spotYou as THREE.MeshBasicMaterial).color.set(id === 6 ? "#ffd84a" : "#fff2b0");
  (w.mats.spotYouD as THREE.MeshBasicMaterial).opacity = 0.75 * on;
  (w.mats.spotYouD as THREE.MeshBasicMaterial).color.set(id === 6 ? "#ffd84a" : "#fff2b0").multiplyScalar(1.05);
  SPOTS.forEach((_, i) => {
    o["spot" + i].visible = id === 8;
    const k = id === 8 ? ramp(t, W.cada3 - 0.1 + 0.18 * i, 0.2) : 0;
    (w.mats["spot" + i] as THREE.MeshBasicMaterial).opacity = 0.2 * k; (w.mats["spot" + i + "D"] as THREE.MeshBasicMaterial).opacity = 0.7 * k;
  });
};

// ---------------- effect drawings ----------------
export const eyesD = (p: Pen) => { for (const x of [62, 138]) { p.ell(x, 100, 34, 44, "#ffffff", 8); p.ell(x + 6, 108, 14, 18, INK, 0); } };
const funnyShirtD = (p: Pen) => { p.ell(100, 100, 80, 80, "#ffd84a", 8); p.ell(70, 82, 12, 18, INK, 0); p.ell(130, 82, 12, 18, INK, 0); p.poly([[55, 120], [145, 120], [100, 172]], "#e2453c", 7); };
const thoughtD = (p: Pen) => {
  p.ell(100, 88, 92, 72, "#ffffff", 8); p.ell(40, 172, 14, 12, "#ffffff", 6); p.ell(22, 192, 8, 7, "#ffffff", 5);
  // a stick figure falling flat
  p.stroke([[55, 125], [150, 105]], 9); p.ell(162, 102, 14, 14, "#ffffff", 7); p.stroke([[80, 120], [70, 80]], 7); p.stroke([[120, 112], [118, 72]], 7);
  p.stroke([[60, 60], [70, 40]], 6, "#e2453c"); p.stroke([[100, 52], [100, 30]], 6, "#e2453c"); p.stroke([[140, 60], [132, 40]], 6, "#e2453c");
};
const mirrorD = (p: Pen) => { p.stroke([[100, 190], [100, 120]], 18, "#c98a52"); p.ell(100, 75, 58, 68, "#c9e8ff", 9); p.stroke([[75, 50], [90, 35]], 8, "#ffffff"); };
const combD = (p: Pen) => { p.poly([[20, 80], [180, 80], [180, 110], [20, 110]], "#ff5a7a", 7); for (let i = 0; i < 12; i++) p.stroke([[30 + 13 * i, 110], [30 + 13 * i, 160]], 6, INK); };

export const stage = (id: number, t: number, cam: CamInfo): Stage => {
  const { out, put, fx, burst } = director(t, cam);
  const you = (at: V3, fo: Parameters<typeof put>[2], sh = true) => put({ i: 1, o: VOCE }, at, fo, 0.92, sh);
  const seat = (r: number, c: number): V3 => { const s = CLASS.seat(r, c); return [s[0], 0.42, s[2] + 0.02]; };
  const klass = (exprOf: (k: number) => Parameters<typeof put>[2]["expr"], extra: (k: number) => Parameters<typeof put>[2] = () => ({})) =>
    SEATED.forEach(([r, c, oi], k) => put({ i: 10 + k, o: FRIENDS[oi] }, seat(r, c), { mode: "sit", expr: exprOf(k), look: Math.sin(k * 1.7) * 0.5, ...extra(k) }, 0.86, false));
  const head = (p: V3, s = 0.92): V3 => [p[0], p[1] + 1.95 * s, p[2] + 0.05];
  switch (id) {
    case 1: case 2: case 3: {
      const wk = walk(PATH_IN, T_IN0, T_IN1, t, cam, 1.4);
      const fell = id === 3 && t > W.tropeca;
      const seen = id === 3 && t > W.frente - 0.1;
      klass((k) => (seen ? (k % 3 === 0 ? "laugh" : "shock") : id === 1 ? "neutral" : "smile"), (k) => (seen ? { look: -0.8 + 0.1 * Math.sin(k) } : {}));
      if (!fell) you(id === 1 ? PATH_IN[1] : wk.p, { mode: wk.moving ? "march" : "stand", phase: wk.phase, facing: wk.facing, expr: id === 1 ? "smile" : "grin", wave: id === 1 ? 0.8 : undefined, tilt: id === 1 ? -6 : 0 });
      else { const u = clamp01((t - W.tropeca) / 0.25); you([wk.p[0], 0.1 * u, wk.p[2]], { mode: "fall", expr: t > W.porta ? "dazed" : "shock", tilt: -8 * u }); Object.assign(out.places[out.places.length - 1], { mirror: true, roll: -(1.25 * u - 0.08 * Math.sin(clamp01((t - W.tropeca - 0.25) / 0.3) * Math.PI)) }); }
      if (id === 1) for (let k = 0; k < 4; k++) { const a = t * 1.6 + k * 1.57; fx("star", starD("#ffd84a"), [PATH_IN[1][0] + 0.55 * Math.cos(a), 1.2 + 0.5 * Math.sin(a), PATH_IN[1][2] + 0.2], 0.14, 0.14); }
      burst(W.tropeca + 0.12, [wk.p[0] + 0.5, 0.2, wk.p[2] + 0.1], 0.9, "#ffffff");
      if (seen) SEATED.forEach(([r, c], k) => { if (k % 2 === 0) { const s = seat(r, c), u = clamp01((t - W.frente - 0.05 * k) / 0.15); fx("excl", exclD, [s[0], 1.75, s[2]], 0.3 * u, 0.3 * u); } });
      break;
    }
    case 4: {
      // lying in bed, face up (the card is laid flat on the mattress, head on the pillow, the blanket up to the chest)
      const bedAt: V3 = [HX + HOUSE.bed[0], 0.63, -2.62];
      // braços esticados ao lado do corpo, debaixo do cobertor (o susto não levanta as mãos)
      you(bedAt, { mode: "stand", expr: t > W.viu - 0.1 ? "shock" : "worried", look: Math.sin(t * 1.3) * 0.4, p3: { armL: [0, 0.12, 0.05], armR: [0, 0.12, 0.05] } } as Parameters<typeof put>[2], false);
      Object.assign(out.places[out.places.length - 1], { pitch: -Math.PI / 2, yaw: 0, roll: 0 });
      if (t > W.lembra - 0.1) { const u = clamp01((t - W.lembra + 0.1) / 0.25); fx("thought", thoughtD, [bedAt[0] + 0.5, 1.3, -4.05], 0.6 * u, 0.6 * u); }
      if (t > W.parece - 0.1) for (let k = 0; k < 9; k++) { const u = clamp01((t - W.parece - 0.12 * k) / 0.15); const a = (k / 9) * Math.PI * 2; fx("eyes", eyesD, [bedAt[0] + 0.75 * Math.cos(a), 1.05 + 0.45 * Math.sin(a), -3.75], 0.22 * u, 0.22 * u); }
      break;
    }
    case 5: case 6: {
      const at: V3 = [DX, 0, -1.4];
      const on = id === 6 || t > W.luz - 0.1;
      you(at, { mode: "stand", expr: id === 6 ? "nervous" : on ? "shock" : "worried", look: on ? 0 : Math.sin(t * 2) * 0.5, tilt: 0 });
      if (id === 5 && t > W.tropeco - 0.1 && t < W.esse) { const u = clamp01((t - W.tropeco + 0.1) / 0.15); fx("thought", thoughtD, [at[0] + 0.85, 1.4, at[2] + 0.1], 0.5 * u, 0.5 * u); }
      if (id === 5 && t > W.cabelo - 0.1) { const u = clamp01((t - W.cabelo + 0.1) / 0.15); fx("comb", combD, [at[0] - 0.5, 1.85, at[2] + 0.1], 0.3 * u, 0.3 * u, { rot: 0.4 }); }
      break;
    }
    case 7: {
      // the class seated; the student with the t-shirt walks in
      const noticed = (k: number) => (t > W.metade - 0.1 && t < W.na4 ? k < 5 : t > W.verdade - 0.1 ? k === 3 : false);
      klass((k) => (noticed(k) ? "shock" : "neutral"), (k) => (noticed(k) ? { look: -0.8 } : t > W.verdade ? { look: 0.7 * Math.sin(k * 2.3) } : {}));
      const wk = walk(PATH_IN, W.entraram - 0.2, W.camiseta, t, cam, 1.3);
      const p: V3 = wk.p;
      put({ i: 3, o: { ...FRIENDS[4], jacket: "#ff9ab8" } }, p, { mode: wk.moving ? "stroll" : "stand", phase: wk.phase, facing: wk.facing, expr: t > W.vergonhosa ? "nervous" : "smile" }, 0.9);
      const tc = Math.hypot(cam.pos.x - p[0], cam.pos.z - p[2]) || 1;
      fx("shirt", funnyShirtD, [p[0] + (0.2 * (cam.pos.x - p[0])) / tc, 0.84, p[2] + (0.2 * (cam.pos.z - p[2])) / tc], 0.26, 0.26);
      SEATED.forEach(([r, c], k) => { if (noticed(k)) { const s = seat(r, c); fx("eyes", eyesD, [s[0], 1.78, s[2]], 0.24, 0.24); } });
      break;
    }
    case 8: {
      SPOTS.forEach((p, k) => put({ i: 10 + k, o: FRIENDS[(k * 3) % 8] }, p, { mode: "stand", expr: k % 2 ? "nervous" : "worried", look: Math.sin(t * 1.5 + k) * 0.6, wave: k === 2 ? 0.9 : undefined }, 0.86));
      break;
    }
    case 9: case 10: {
      klass((k) => (id === 10 ? (k % 2 ? "laugh" : "grin") : k % 2 ? "worried" : "smile"), (k) => (id === 9 ? { wave: 0.9, look: 0.2 * Math.sin(k) } : {}));
      if (id === 9) SEATED.forEach(([r, c], k) => { const s = seat(r, c); fx(k % 2 ? "mirror" : "comb", k % 2 ? mirrorD : combD, [s[0] + 0.32, 1.45 + 0.03 * Math.sin(t * 6 + k), s[2] + 0.1], 0.2, 0.2, { rot: k % 2 ? 0 : 0.5 + 0.3 * Math.sin(t * 8 + k) }); });
      if (id === 9) you([-2.9, 0, -2.5], { mode: "stand", expr: t > W.mundo2 ? "relief" : "nervous", look: Math.sin(t * 2) * 0.6 });
      else you([0, 0.12 * Math.abs(Math.sin((t - W.parabens) * 5)), -1.95], { mode: "stand", expr: t > W.tropeco2 - 0.2 ? "laugh" : "grin", wave: 0.9 });
      void head;
      break;
    }
  }
  return out;
};
