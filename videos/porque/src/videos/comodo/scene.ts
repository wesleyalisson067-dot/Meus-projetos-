// "Por que a gente esquece o que ia fazer quando entra em outro cômodo?": the house, the studio (brain + episode
// screens, the drawer chest, the experiment lanes), the cast and the 2D effects.
import * as THREE from "three";
import { Batch, V } from "../bridge/build";
import { ctex } from "../bridge/paint";
import { BaseWorld, Stage, CamInfo, textTex } from "../common/world";
import { director } from "../common/castkit";
import { V3, ramp, clamp01, lerp } from "../common/engine";
import { house, HOUSE, studio, own, hl, col, box, mesh } from "../common/sets";
import { cutHead, runSparks, CutHead } from "../common/anatomy";
import { VOCE, FRIENDS, walk, qmarkD, bulbD, phoneD, balloonD, clapD } from "../common/people";
import { W, P, DX, E1, E2, SOFA_SIT, PATH_GO, PATH_BACK, PATH_GO2, T_UP, T_GO, T_STOP, T_BACK0, T_BACK1, T_UP2, T_GO2, T_STOP2, T_IDEA0, T_IDEA1 } from "./story";

const epTex = (k: number) => ctex("ep" + k, 512, 360, (g) => {
  g.fillStyle = ["#ffe9c8", "#e8f0ff", "#ffe0ea"][k]; g.fillRect(0, 0, 512, 360);
  g.fillStyle = "#241726"; g.font = "900 64px 'DejaVu Sans', sans-serif"; g.textAlign = "center"; g.fillText("EP. " + (k + 1), 256, 80);
  g.lineWidth = 12; g.strokeStyle = "#241726"; g.lineJoin = "round";
  if (k === 0) { g.fillStyle = "#3fa7a0"; g.fillRect(110, 190, 290, 90); g.strokeRect(110, 190, 290, 90); g.fillRect(110, 140, 290, 60); g.strokeRect(110, 140, 290, 60); }
  if (k === 1) { g.fillStyle = "#b9794a"; g.fillRect(190, 120, 130, 210); g.strokeRect(190, 120, 130, 210); g.fillStyle = "#e8c84a"; g.beginPath(); g.arc(295, 230, 12, 0, 7); g.fill(); }
  if (k === 2) { g.fillStyle = "#5a8fe0"; g.fillRect(100, 210, 310, 80); g.strokeRect(100, 210, 310, 80); g.fillStyle = "#ffffff"; g.fillRect(110, 170, 120, 45); g.strokeRect(110, 170, 120, 45); }
});

export const HEAD_C: V3 = [DX - 0.05, 2.15, -1.5];
let HEAD: CutHead | null = null;

export const build = (R: THREE.Group, b: Batch, _bn: Batch, w: BaseWorld) => {
  house(R, b, w);
  for (const X of [DX, DX + 8, DX + 16]) studio(R, b, X);
  // the brain seen from inside a giant cut-open head of yours (on a plinth) + three episode screens above it
  const B0 = P.brain;
  HEAD = cutHead(R, w, HEAD_C, [1.4, 1.3, 1.15], { skin: VOCE.skin ?? "#f5c9a0", hair: VOCE.hair ?? "#3a2418" });
  for (let k = 0; k < 3; k++) {
    const g = new THREE.Group();
    g.add(mesh(new THREE.BoxGeometry(1.05, 0.78, 0.12), col("#2a2d38"), [0, 0, 0]));
    const s = new THREE.Mesh(new THREE.PlaneGeometry(0.92, 0.64), new THREE.MeshBasicMaterial({ map: epTex(k) })); s.position.z = 0.065; g.add(s);
    g.position.set(B0[0] - 0.95 + 0.95 * k, 4.05 + (k === 1 ? 0.3 : 0), B0[2] + 0.3); g.rotation.y = (1 - k) * 0.3; g.scale.setScalar(0.85);
    w.add("ep" + k, g);
  }
  // the drawer chest: frame + two drawers that slide toward the camera
  const D = P.drawers, wood = col("#c98a52"), dark = col("#8a5a3c");
  box(b, D[0] - 0.95, 0, D[2] - 0.5, D[0] + 0.95, 0.12, D[2] + 0.45, dark);
  box(b, D[0] - 0.95, 2.0, D[2] - 0.5, D[0] + 0.95, 2.1, D[2] + 0.45, dark);
  for (const s of [-1, 1]) box(b, D[0] + s * 0.95 - 0.08 * (s + 1) / 2, 0, D[2] - 0.5, D[0] + s * 0.95 + 0.08 * (1 - s) / 2, 2.1, D[2] + 0.45, dark);
  box(b, D[0] - 0.95, 0, D[2] - 0.5, D[0] + 0.95, 2.1, D[2] - 0.45, dark);
  box(b, D[0] - 0.95, 1.02, D[2] - 0.5, D[0] + 0.95, 1.08, D[2] + 0.45, dark);
  const drawer = (name: string, y: number, label: string, c: string) => {
    const g = new THREE.Group();
    g.add(mesh(new THREE.BoxGeometry(1.7, 0.08, 0.85), wood, [0, -0.36, -0.42]));
    for (const s of [-1, 1]) g.add(mesh(new THREE.BoxGeometry(0.06, 0.6, 0.85), wood, [s * 0.82, -0.1, -0.42]));
    g.add(mesh(new THREE.BoxGeometry(1.7, 0.6, 0.06), wood, [0, -0.1, -0.84]));
    g.add(mesh(new THREE.BoxGeometry(1.78, 0.82, 0.08), own(w, name + "Front", c), [0, 0, 0.0]));
    const lab = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 0.3), new THREE.MeshBasicMaterial({ map: textTex("dw" + label, [{ s: label, c: "#241726" }], "#fff6e0", 1024, 280, "#241726") }));
    lab.position.set(0, 0.12, 0.045); g.add(lab);
    g.add(mesh(new THREE.BoxGeometry(0.4, 0.07, 0.07), col("#3a3d47"), [0, -0.2, 0.08]));
    g.position.set(D[0], y, D[2] + 0.42); w.add(name, g);
    return g;
  };
  drawer("drawerTop", 1.52, "SALA", "#ffcf9a");
  drawer("drawerBot", 0.56, "QUARTO", "#a9cdee");
  // the experiment: two lanes (A with a door, B without)
  const Ln = P.lanes;
  for (const [z, c] of [[-2.2, "#ffd9a8"], [-0.6, "#c8e6ff"]] as [number, string][]) {
    box(b, Ln[0] - 1.45, 0, Ln[2] + z - 0.4 + 1.4, Ln[0] + 1.45, 0.04, Ln[2] + z + 0.4 + 1.4, col(c));
    for (const s of [-1, 1]) box(b, Ln[0] - 1.45, 0, Ln[2] + z + 1.4 + s * 0.42 - 0.02, Ln[0] + 1.45, 0.1, Ln[2] + z + 1.4 + s * 0.42 + 0.02, col("#8a6a4a"));
  }
  const fr = own(w, "laneDoor", "#ffffff"), zA = Ln[2] - 2.2 + 1.4;
  box(b, Ln[0] - 0.06, 0, zA - 0.48, Ln[0] + 0.06, 2.0, zA - 0.4, fr); box(b, Ln[0] - 0.06, 0, zA + 0.4, Ln[0] + 0.06, 2.0, zA + 0.48, fr);
  box(b, Ln[0] - 0.06, 1.92, zA - 0.48, Ln[0] + 0.06, 2.02, zA + 0.48, fr);
  for (const s of [-1, 1]) box(b, Ln[0] - 0.05, 0, zA + s * 0.48, Ln[0] + 0.05, 2.02, zA + s * 1.2, col("#efe2cc"));
  void V;
};

export const frame = (id: number, t: number, w: BaseWorld) => {
  const o = w.obj;
  hl(w, "doorHL", id === 7 ? ramp(t, W.limite - 0.35, 0.3) : 0);
  const sk = id === 10 ? ramp(t, W.memoria - 0.35, 0.3) : 0;
  hl(w, "sofaHL", sk); hl(w, "sofaHL2", sk);
  hl(w, "chargerHL", id === 1 ? ramp(t, W.carregador - 0.1, 0.25) : id === 14 ? 0.6 : 0);
  for (let k = 0; k < 3; k++) {
    const u = id === 4 ? clamp01((t - (W.episodios - 0.1 + 0.18 * k)) / 0.25) : 0;
    o["ep" + k].visible = u > 0;
    o["ep" + k].scale.setScalar(Math.max(0.01, u * (1 + 0.25 * Math.sin(u * Math.PI))));
  }
  o.brain.rotation.y = 0;
  hl(w, "brainMat", 0);
  // the hippocampus glows while the day is cut into episodes; signals run along the nerves
  hl(w, "hippo", id === 4 ? 0.1 + 0.25 * ramp(t, W.guarda - 0.1, 0.3) * (0.6 + 0.4 * Math.sin(t * 7)) : 0.1);
  if (HEAD) runSparks(HEAD, t, id === 4);
  o.drawerTop.position.z = P.drawers[2] + 0.42 + (id === 6 ? 0.6 * (1 - ramp(t, W.fecha + 0.05, 0.4)) : 0.6);
  o.drawerBot.position.z = P.drawers[2] + 0.42 + (id === 6 ? 0.6 * ramp(t, W.abre - 0.05, 0.4) : 0);
  hl(w, "drawerTopFront", 0);
  hl(w, "drawerBotFront", id === 6 ? ramp(t, W.abre, 0.3) * 0.6 : 0);
  hl(w, "laneDoor", id === 13 ? ramp(t, W.porta5 - 0.3, 0.3) * (1 - ramp(t, W.sem, 0.3)) : 0);
};

const ANCHOR_SOFA: V3 = [HOUSE.sofa[0] + 0.75, 1.02, HOUSE.sofa[2] - 0.42];
export const stage = (id: number, t: number, cam: CamInfo): Stage => {
  const { out, put, fx, burst } = director(t, cam);
  const you = (at: V3, fo: Parameters<typeof put>[2], sh = true) => put({ i: 1, o: VOCE }, at, fo, 0.95, sh);
  const sit = (fo: Parameters<typeof put>[2]) => you(SOFA_SIT, { mode: "sit", ...fo }, false);
  const walker = (pts: V3[], t0: number, t1: number, expr: Parameters<typeof put>[2]["expr"], extra: Parameters<typeof put>[2] = {}) => {
    const wk = walk(pts, t0, t1, t, cam);
    you(wk.p, { mode: wk.moving ? "stroll" : "stand", phase: wk.phase, facing: wk.facing, expr, ...extra });
    return wk;
  };
  const head = (p: V3, dy = 2.05): V3 => [p[0], dy, p[2] + 0.05];
  const q = (p: V3, a: number) => { if (t > a) { const u = clamp01((t - a) / 0.2); fx("qm", qmarkD, head(p, 1.98 + 0.04 * Math.sin(t * 5)), 0.36 * u, 0.36 * u); } };
  const balloon = (at: V3, glow: number) => fx("balloon" + Math.round(glow * 8), balloonD(glow), [at[0], at[1] + 0.55 + 0.03 * Math.sin(t * 2.4), at[2]], 0.55, 1.1, { cw: 200, ch: 400 });
  switch (id) {
    case 1: {
      sit({ expr: t > W.quarto ? "nervous" : "worried", look: t > W.quarto + 0.3 ? 0.8 : 0.2, wave: 0.5 });
      fx("phone" + (Math.floor(t * 3) % 2), phoneD(Math.floor(t * 3) % 2 ? 0.05 : 0.12), [SOFA_SIT[0] + 0.33, 0.95, SOFA_SIT[2] + 0.3], 0.24, 0.24);
      break;
    }
    case 2: {
      if (t < T_UP) sit({ expr: "nervous", look: 0.8 });
      else { const wk = walker([[SOFA_SIT[0], 0, -2.75], ...PATH_GO.slice(1)], T_GO, T_STOP, "smile"); if (t < T_UP + 0.15) burst(T_UP, [wk.p[0], 0.6, wk.p[2]], 0.5, "#ffffff"); }
      break;
    }
    case 3: {
      const wk = walker([[SOFA_SIT[0], 0, -2.75], ...PATH_GO.slice(1)], T_GO, T_STOP, t > T_STOP ? (t > W.esquece + 0.3 ? "dazed" : "shock") : "smile", t > T_STOP ? { look: Math.sin(t * 3.2) } : {});
      q(wk.p, W.esquece);
      break;
    }
    case 5: {
      const wk = walker([[-1.6, 0, -2.3], [-0.6, 0, -1.6], [0.7, 0, -1.55], [1.2, 0, -2.0]], W.quando, W.acabou + 0.6, t > W.acabou ? "dazed" : "neutral");
      if (t > W.acabou - 0.1) { const u = clamp01((t - W.acabou + 0.1) / 0.2); fx("clap", clapD, [-0.4, 2.45, -1.55], 0.5 * u, 0.5 * u); }
      burst(W.acabou - 0.05, [-0.4, 2.45, -1.55], 0.9, "#ffffff");
      void wk;
      break;
    }
    case 6: {
      if (t < W.fecha + 0.4) fx("memSofa", balloonD(0), [P.drawers[0] - 0.35, 1.55 + 0.3, P.drawers[2] + 0.75], 0.3, 0.6, { cw: 200, ch: 400 });
      break;
    }
    case 7: you([0.05, 0, -1.4], { expr: t > W.limite ? "dazed" : "neutral", look: Math.sin(t * 2.5) * 0.8 }); break;
    case 8: {
      const wk = walker(PATH_BACK, T_BACK0, T_BACK1, t > W.lembra - 0.1 ? "grin" : "neutral");
      if (t > W.lembra - 0.1) { const u = clamp01((t - W.lembra + 0.1) / 0.2); fx("bulb", bulbD, head(wk.p, 2.0 + 0.03 * Math.sin(t * 6)), 0.36 * u, 0.36 * u); }
      burst(W.lembra - 0.1, head(PATH_BACK[2], 2.15), 0.8, "#fff3b0");
      break;
    }
    case 9: case 10: {
      sit({ expr: "smile", look: 0.4, wave: 0.6 });
      const u = clamp01((t - W.porque - 0.2) / 0.4);
      if (id === 10 || u > 0) balloon([ANCHOR_SOFA[0], ANCHOR_SOFA[1] + (id === 9 ? 0.4 * (1 - u) : 0), ANCHOR_SOFA[2]], id === 10 ? 0.7 : 0.4);
      break;
    }
    case 11: {
      if (t < T_UP2) sit({ expr: "smile", look: 0.6 });
      else {
        const wk = walker([[SOFA_SIT[0], 0, -2.75], ...PATH_GO2.slice(1, 3)], T_GO2, T_STOP2, t > T_STOP2 ? (t > W.esquece2 + 0.3 ? "dazed" : "shock") : "smile", t > T_STOP2 ? { look: Math.sin(t * 3.2) } : {});
        q(wk.p, W.esquece2);
      }
      balloon(ANCHOR_SOFA, 0.4);
      break;
    }
    case 12: {
      const wk = walker([[SOFA_SIT[0], 0, -2.75], ...PATH_GO.slice(1)], T_IDEA0, T_IDEA1, t > W.carregador2 - 0.1 && t < W.repetir ? (Math.floor(t * 8) % 2 ? "whistle" : "smile") : "smile", { wave: 0 });
      const gl = 0.4 + 0.6 * ramp(t, W.acesa - 0.2, 0.4);
      balloon([wk.p[0] + 0.3, 1.35, wk.p[2] + 0.06], gl);
      break;
    }
    case 13: {
      const Ln = P.lanes, zA = Ln[2] - 0.8, zB = Ln[2] + 0.8;
      const a = walk([[Ln[0] - 1.15, 0, zA], [Ln[0] + 1.1, 0, zA]], W.quem, W.nenhuma, t, cam);
      const bb = walk([[Ln[0] - 1.15, 0, zB], [Ln[0] + 1.1, 0, zB]], W.quem, W.nenhuma, t, cam);
      const passed = a.p[0] > Ln[0] + 0.1;
      put({ i: 3, o: FRIENDS[0] }, a.p, { mode: a.moving ? "stroll" : "stand", phase: a.phase, facing: a.facing, expr: passed ? "dazed" : "smile" }, 0.8);
      put({ i: 4, o: FRIENDS[1] }, bb.p, { mode: bb.moving ? "stroll" : "stand", phase: bb.phase, facing: bb.facing, expr: t > W.sem ? "grin" : "smile" }, 0.8);
      if (passed) { const u = clamp01((a.p[0] - Ln[0] - 0.1) / 0.3); fx("qm", qmarkD, [a.p[0], 1.75, a.p[2] + 0.05], 0.4 * u, 0.4 * u); }
      if (t > W.sem) { const u = clamp01((t - W.sem) / 0.2); fx("bulb", bulbD, [bb.p[0], 1.8, bb.p[2] + 0.05], 0.38 * u, 0.38 * u); }
      break;
    }
    case 14: {
      const at: V3 = [1.05, 0, -3.25];
      you(at, { expr: t > W.lembrou - 0.2 ? "laugh" : "grin", look: 0.5, wave: 0.9 });
      fx("phoneC", phoneD(lerp(0.15, 0.9, ramp(t, W.parabens, 3)), true), [at[0] + 0.32, 1.02, at[2] + 0.1], 0.24, 0.24);
      break;
    }
  }
  void E1; void E2;
  return out;
};
