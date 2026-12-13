// "Por que o bocejo é contagioso?": the classroom (board text changes), the studio stations (the copying brain,
// see / hear / read, the yawning crowd, family vs strangers lanes, two brains in rhythm, the baby); cast + effects.
import * as THREE from "three";
import { Batch } from "../bridge/build";
import { Pen } from "../bridge/toon";
import { NOINK } from "../bridge/ink";
import { BaseWorld, Stage, CamInfo } from "../common/world";
import { director } from "../common/castkit";
import { V3, clamp01, ramp } from "../common/engine";
import { classroom, CLASS, studio, brain, hl, setBoard } from "../common/sets";
import { VOCE, FRIENDS, heartD, qmarkD, textD } from "../common/people";
import { W, DX, SEATED, seatAt, YOU, MATE, BRAIN, LEFTP, RIGHTP, TRIO, CROWD, FAM, STR, BRAINS, BABY, MOM } from "./story";

const INK = "#241726";
const strip = (R: THREE.Group, x0: number, x1: number, z0: number, z1: number, c: string) => {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0, z1 - z0), new THREE.MeshLambertMaterial({ color: c }));
  m.rotation.x = -Math.PI / 2; m.position.set((x0 + x1) / 2, 0.006, (z0 + z1) / 2); m.receiveShadow = true; R.add(m); return m;
};

export const build = (R: THREE.Group, b: Batch, _bn: Batch, w: BaseWorld) => {
  classroom(R, b, w, { board: "CIÊNCIAS" });
  studio(R, b, DX, "#fff6ea", "#f3dcc0", "#efdcc4");
  brain("brainB", w, BRAIN, 0.62);
  BRAINS.forEach((p, i) => brain("brain" + i, w, p, 0.48, i ? "#f4a0b4" : "#f6b0c2"));
  // the family / strangers lanes (floor strips), the baby's blanket
  const s0 = strip(R, DX - 3.0, DX - 0.1, -2.1, -0.8, "#9fe0a8"), s1 = strip(R, DX + 0.1, DX + 3.1, -2.1, -0.8, "#d6d6de");
  const lanes = new THREE.Group(); lanes.add(s0, s1); w.add("lanes", lanes);
  const bl = new THREE.Mesh(new THREE.CircleGeometry(0.6, 32), new THREE.MeshLambertMaterial({ color: "#ffd2e0" })); bl.rotation.x = -Math.PI / 2; bl.position.set(BABY[0], 0.007, BABY[2] - 0.05); w.add("blanket", bl);
  void NOINK;
};

export const frame = (id: number, t: number, w: BaseWorld) => {
  const o = w.obj;
  setBoard(w, id === 13 && t > W.quadro - 0.1 || id === 14 || id === 15 ? "BOCEJO" : "CIÊNCIAS");
  // the board glows a little (a painted sign lit from the side reads grey): emissive = its own picture
  const bm = w.mats.board as THREE.MeshLambertMaterial | undefined;
  if (bm && bm.emissiveMap !== bm.map) { bm.emissiveMap = bm.map; bm.emissive.set("#ffffff"); bm.emissiveIntensity = 0.45; bm.needsUpdate = true; }
  hl(w, "classDoorHL", 0);
  o.brainB.visible = id === 6;
  const glow = id === 6 ? ramp(t, W.copia - 0.2, 0.25) * (0.75 + 0.25 * Math.sin(t * 10)) : 0;
  hl(w, "brainBMat", glow);
  // two brains: out of step, then in the same rhythm
  const sync = ramp(t, W.ritmo - 0.3, 0.4);
  BRAINS.forEach((_, i) => {
    const g = o["brain" + i]; g.visible = id === 10;
    const ph = i ? (1 - sync) * 2.1 : 0, k = 1 + 0.07 * Math.sin(t * 7 + ph);
    g.scale.setScalar(0.48 * k);
    hl(w, "brain" + i + "Mat", id === 10 ? 0.35 * sync * (0.5 + 0.5 * Math.sin(t * 7)) : 0);
  });
  o.lanes.visible = id === 9;
  o.blanket.visible = id === 11;
};

// ---------------- effect drawings ----------------
const eyeD = (p: Pen) => { p.poly([[10, 100], [60, 50], [140, 50], [190, 100], [140, 150], [60, 150]], "#ffffff", 9); p.ell(100, 100, 34, 34, "#4a7ad0", 0); p.ell(100, 100, 15, 15, INK, 0); };
const earD = (p: Pen) => { p.ell(100, 100, 62, 82, "#f2b48a", 9); p.ell(108, 100, 30, 46, "#d88a6a", 0); };
const bookD = (p: Pen) => { p.poly([[15, 45], [100, 65], [185, 45], [185, 160], [100, 180], [15, 160]], "#ffffff", 9); p.stroke([[100, 65], [100, 180]], 8, INK); for (const y of [85, 110, 135]) { p.stroke([[30, y], [85, y + 8]], 5, "#9aa4b8"); p.stroke([[115, y + 8], [170, y]], 5, "#9aa4b8"); } };
const batteryD = (p: Pen) => { p.poly([[20, 55], [170, 55], [170, 145], [20, 145]], "#ffffff", 9); p.poly([[170, 80], [190, 80], [190, 120], [170, 120]], INK, 0); for (let i = 0; i < 4; i++) p.poly([[34 + 34 * i, 68], [60 + 34 * i, 68], [60 + 34 * i, 132], [34 + 34 * i, 132]], "#5ee08a", 0); };
export const yawnLinesD = (p: Pen) => { for (let i = 0; i < 3; i++) p.stroke([[40 + 55 * i, 160], [60 + 55 * i, 40]], 9, "#9fd8ff"); };
const noD = textD("✗", "#ff3b30", 160, 14);

export const stage = (id: number, t: number, cam: CamInfo): Stage => {
  const { out, put, fx, burst } = director(t, cam);
  const you = (at: V3, fo: Parameters<typeof put>[2], sh = false) => put({ i: 1, o: VOCE }, at, fo, 0.88, sh);
  const mate = (fo: Parameters<typeof put>[2]) => put({ i: 2, o: FRIENDS[6] }, MATE, { mode: "sit", ...fo }, 0.86, false);
  const yawnAt = (t0: number, d = 1.1) => t > t0 && t < t0 + d;
  const head = (p: V3, h = 1.7): V3 => [p[0], h, p[2] + 0.05];
  const inClass = id <= 5 || id >= 12;
  if (inClass) {
    SEATED.forEach(([r, c, oi], k) => put({ i: 10 + k, o: FRIENDS[oi] }, seatAt(r, c), {
      mode: "sit", expr: id === 15 ? (k % 2 ? "yawn" : "laugh") : id === 1 ? "neutral" : k % 3 === 0 ? "smile" : "neutral", look: Math.sin(k * 1.7) * 0.4,
      wave: id === 15 && k % 2 ? 0.9 : undefined }, 0.86, false));
    put({ i: 30, o: FRIENDS[7] }, CLASS.teacher, { mode: "stand", expr: id === 15 ? "grin" : "neutral", look: -0.5, wave: id === 1 || id === 13 ? 0.7 : undefined }, 0.95);
  }
  switch (id) {
    case 1: you(YOU, { mode: "sit", expr: "smile", look: 0 }); mate({ expr: "neutral", look: 0 }); break;
    case 2: {
      you(YOU, { mode: "sit", expr: "stern", look: 0 }); mate({ expr: "neutral", look: 0 });
      const u = clamp01((t - W.acordado + 0.1) / 0.15); fx("excl", textD("!", "#ffd84a", 170, 16), head(YOU, 1.85), 0.25 * u, 0.25 * u);
      break;
    }
    case 3: {
      const y = yawnAt(W.boceja - 0.1, 1.3);
      mate({ expr: y ? "yawn" : "neutral", wave: y ? 0.9 : undefined, tilt: y ? -5 : 0 });
      you(YOU, { mode: "sit", expr: "stern", look: t > W.boceja + 0.2 ? 0.8 : 0 });
      if (y) fx("yl", yawnLinesD, [MATE[0] + 0.3, 1.75, MATE[2]], 0.25, 0.25);
      break;
    }
    case 4: {
      const y = t > W.boceja2 - 0.12;
      you(YOU, { mode: "sit", expr: y ? "yawn" : "worried", wave: y ? 0.9 : undefined, tilt: y ? 5 : 0, look: 0.6 });
      mate({ expr: "smile_closed" });
      if (y) fx("yl", yawnLinesD, [YOU[0] - 0.32, 1.72, YOU[2]], 0.25, 0.25);
      break;
    }
    case 5: {
      you(YOU, { mode: "sit", expr: t > W.sono - 0.1 ? "nervous" : "smile", look: 0.3, wave: t > W.nem ? 0.6 : undefined });
      mate({ expr: "neutral" });
      const u = clamp01((t - W.tava + 0.1) / 0.15); fx("bat", batteryD, [YOU[0] + 0.3, 1.78, YOU[2] + 0.05], 0.3 * u, 0.3 * u);
      break;
    }
    case 6: {
      // the yawner (left) -> the brain -> you copy (right)
      const yl = yawnAt(W.que - 0.1, 2.2), yr = t > W.perto - 0.15;
      put({ i: 3, o: FRIENDS[2] }, LEFTP, { mode: "stand", expr: yl ? "yawn" : "neutral", wave: yl ? 0.9 : undefined, look: 0.8 }, 0.92);
      you(RIGHTP, { mode: "stand", expr: yr ? "yawn" : "neutral", wave: yr ? 0.9 : undefined, look: -0.8 }, true);
      break;
    }
    case 7: {
      const icons = [eyeD, earD, bookD], tt = [W.ver, W.ouvir, W.ler];
      TRIO.forEach((p, k) => {
        const y = yawnAt(tt[k] + 0.3, 1.6) || t > W.muita - 0.1;
        put({ i: 4 + k, o: FRIENDS[(k * 3 + 1) % 8] }, p, { mode: "stand", expr: y ? "yawn" : "neutral", wave: y && k !== 1 ? 0.9 : undefined }, 0.9);
        const u = clamp01((t - tt[k] + 0.08) / 0.15); fx("ic" + k, icons[k], [p[0], 2.35, p[2] + 0.05], 0.6 * u, 0.6 * u);
      });
      if (t > W.muita - 0.2) CROWD.forEach((p, k) => {
        const y = t > W.muita + 0.12 * k - 0.1 && Math.floor((t - W.muita) * 1.5 + k * 0.3) % 2 === 0;
        put({ i: 8 + k, o: FRIENDS[k % 8] }, p, { mode: "stand", expr: y ? "yawn" : "smile_closed", wave: y ? 0.9 : undefined }, 0.86);
      });
      break;
    }
    case 8: {
      [...TRIO, ...CROWD].forEach((p, k) => {
        const y = Math.floor((t - W.esse) * 1.4 + k * 0.37) % 2 === 0;
        put({ i: 4 + k, o: FRIENDS[(k * 3 + 1) % 8] }, p, { mode: "stand", expr: y ? "yawn" : "smile_closed", wave: y ? 0.9 : undefined }, k < 3 ? 0.9 : 0.86);
      });
      break;
    }
    case 9: {
      // family + friends (left, same hair, hearts) yawn in a chain; strangers (right) don't
      FAM.forEach((p, k) => {
        const y = t > W.familia - 0.1 + 0.25 * k && t < W.familia + 1.5 + 0.25 * k;
        const o = k === 3 ? VOCE : { ...FRIENDS[(k + 4) % 8], hair: "#3a2418" };
        put({ i: 20 + k, o }, p, { mode: "stand", expr: y ? "yawn" : "smile", wave: y ? 0.9 : undefined, look: 0.4 }, k === 3 ? 0.88 : 0.9);
        if (t > W.amigos) { const u = clamp01((t - W.amigos - 0.1 * k) / 0.15); fx("heart", heartD, [p[0], 2.05 + 0.05 * Math.sin(t * 4 + k), p[2] + 0.05], 0.16 * u, 0.16 * u); }
      });
      STR.forEach((p, k) => {
        const y = k === 2 && t > W.familia + 0.9 && t < W.familia + 2.2;
        put({ i: 24 + k, o: FRIENDS[(k * 5 + 2) % 8] }, p, { mode: "stand", expr: y ? "yawn" : "neutral", wave: y ? 0.9 : undefined, look: -0.4 }, 0.9);
        if (t > W.estranhos - 0.05) { const u = clamp01((t - W.estranhos + 0.05 - 0.08 * k) / 0.15); fx("q", qmarkD, [p[0], 2.0, p[2] + 0.05], 0.2 * u, 0.2 * u); }
      });
      break;
    }
    case 10: {
      // two people who like each other, their brains in the same rhythm
      you([DX - 1.0, 0, -0.7], { mode: "stand", expr: t > W.gosta - 0.2 ? "yawn" : "smile", look: 0.6 }, true);
      put({ i: 5, o: FRIENDS[1] }, [DX + 1.0, 0, -0.7], { mode: "stand", expr: t > W.gosta - 0.4 ? "yawn" : "smile", look: -0.6 }, 0.9);
      if (t > W.ritmo - 0.2) for (let k = 0; k < 3; k++) { const u = ((t - W.ritmo) * 0.8 + k / 3) % 1; fx("heart", heartD, [DX - 0.25 + 0.5 * u, 1.75 + 0.15 * Math.sin(u * 6.28), -1.7], 0.18 * (1 - 0.4 * u), 0.18 * (1 - 0.4 * u)); }
      break;
    }
    case 11: {
      const y = t > W.bebe + 0.3 && Math.floor((t - W.bebe) * 1.2) % 2 === 0;
      put({ i: 6, o: FRIENDS[3] }, MOM, { mode: "stand", expr: y ? "yawn" : "smile", wave: y ? 0.9 : undefined, look: -0.7 }, 0.92);
      put({ i: 7, o: { ...FRIENDS[6], hair: "#e0b060" } }, [BABY[0], 0.02, BABY[2]], { mode: "sit", expr: t > W.quase ? "grin" : "smile", look: 0.7 }, 0.55, false);
      if (t > W.quase - 0.05) { const u = clamp01((t - W.quase + 0.05) / 0.15); fx("no", noD, [BABY[0] + 0.05, 0.95, BABY[2] + 0.05], 0.24 * u, 0.24 * u); }
      break;
    }
    case 12: {
      // you look away; the classmate keeps yawning
      const y = Math.floor((t - W.entao) * 1.1) % 2 === 0;
      mate({ expr: y ? "yawn" : "neutral", wave: y ? 0.9 : undefined });
      you(YOU, { mode: "sit", expr: "stern", look: -1, tilt: -6 * ramp(t, W.desvia - 0.1, 0.3), headTilt: -8 });
      break;
    }
    case 13: {
      const y = t > W.boceja4 - 0.12;
      mate({ expr: "smile_closed" });
      // the first beat is your point of view (the camera sits in your seat): you are not drawn
      if (t > W.bocejo4 + 0.3) you(YOU, { mode: "sit", expr: y ? "yawn" : t > W.palavra ? "shock" : "stern", wave: y ? 0.9 : undefined, tilt: y ? 5 : 0, look: 0 });
      if (y) fx("yl", yawnLinesD, [YOU[0] - 0.32, 1.72, YOU[2]], 0.25, 0.25);
      burst(W.quadro - 0.05, [0, 1.6, -4.8], 1.4, "#ffffff");
      break;
    }
    case 14: {
      mate({ expr: "smile" });
      you(YOU, { mode: "sit", expr: t > W.agora - 0.1 ? "grin" : "smile", wave: t > W.bocejou ? 0.9 : undefined, look: 0 });
      break;
    }
    case 15: {
      mate({ expr: "yawn", wave: 0.9 });
      you(YOU, { mode: "sit", expr: Math.floor((t - W.parabens) * 3) % 2 ? "laugh" : "yawn", wave: 0.9, tilt: 4 * Math.sin(t * 6) });
      break;
    }
  }
  return out;
};
