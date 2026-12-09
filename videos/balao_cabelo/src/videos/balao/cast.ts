// The cast of "O mágico de dez reais" as lit flat cards (same drawing kit as the bridge short): tio Tonho (top hat,
// purple coat, moustache), vovô Jair (bald, seven loose strands), Luíza and the kids, the beach kids, the Greek in his
// toga; plus the 2D effects (party hat, magic sparkles, the calendar, charges, arrows, drops, amber, feathers).
// stage(id, t, cam) lists every card and effect for shot `id` at time t.
import * as THREE from "three";
import { Pen, bodyFront, fxBurst, fxShadow, fxContact, Outfit, Expr, FrontOpts, SKINS, strandTipsCanvas } from "../bridge/toon";
import { FxPlace, Place, SU } from "../bridge/cast";
import { FPS, P, W, V3, clamp01, smooth, ramp, lerp, DX, DX2, DX3, DX4, WALL_Z, KID, GIANT, balloonsAt, hairAt, Hair, jairWalk, jairWalking,
  ELEC_N, elecAt, wallPush, DROP_N, dropAt, amberAt, featherAt, crownY } from "./story";

export type Stage = { places: Place[]; fx: FxPlace[] };
export type CamInfo = { pos: THREE.Vector3; right: THREE.Vector3; sun: THREE.Vector3; light: "day" | "golden" };

// ---------------- outfits ----------------
type Strands = NonNullable<Outfit["strands"]>;
const TONHO: Outfit = { jacket: "#5a2a8a", pants: "#24222a", boots: "#1a1a1e", hat: "tophat", moustache: "#2a1e18", skin: SKINS[2], buttons: "#e8c45a", sash: "#c0353a" };
const JAIR = (s: Strands): Outfit => ({ jacket: "#c9a46a", pants: "#6a4a3a", boots: "#4a3426", hat: "strands", strands: s, moustache: "#e9e6e0", skin: SKINS[1], buttons: "#7a5a3a", build: "stout" });
const PEDRO = (s: Strands): Outfit => ({ jacket: "#2f9a4f", pants: "#3f6fb5", boots: "#4a3426", hat: "strands", strands: s, skin: SKINS[3], build: "kid" });
const LUIZA: Outfit = { jacket: "#e07a9a", pants: "#3b3f52", boots: "#c25a7a", hat: "hair", hair: "#3a2a1e", dress: "#f29abb", skin: SKINS[0], build: "kid" };
const GREGO: Outfit = { jacket: "#f4efe6", pants: "#f4efe6", boots: "#8a5a3c", hat: "hair", hair: "#2a1e18", dress: "#f4efe6", moustache: "#2a1e18", skin: SKINS[2], sash: "#3f6fb5" };
const KIDS: Outfit[] = [
  { jacket: "#e8a43a", pants: "#3b3f52", boots: "#4a3426", hat: "cap", cap: "#3f6fb5", skin: SKINS[0], build: "kid" },
  { jacket: "#7b5ac9", pants: "#3b3f52", boots: "#4a3426", hat: "hair", hair: "#8a5a2a", dress: "#9a7ae0", skin: SKINS[2], build: "kid" },
  { jacket: "#d8453c", pants: "#5a4a3a", boots: "#4a3426", hat: "hair", hair: "#2a1e18", skin: SKINS[3], build: "kid" },
  { jacket: "#5a8fc2", pants: "#3b3f52", boots: "#4a3426", hat: "hair", hair: "#e8c45a", dress: "#8fc25a", skin: SKINS[1], build: "kid" },
  { jacket: "#2f9a4f", pants: "#3b3f52", boots: "#4a3426", hat: "cap", cap: "#e8c45a", skin: SKINS[2], build: "kid" },
];
const JAIR_LEN = 0.62, JAIR_COL = "#ece8e0";

// ---------------- helpers (as in the bridge cast) ----------------
const tmp = new THREE.Vector3();
const hh = (i: number, s = 0) => { const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); };
const q = (v: number, n = 120) => Math.round(v * n) / n;
const tier = (d: number): [number, number, number] =>
  d < 3.2 ? [1800, 3000, 3.0] : d < 6.5 ? [1080, 1800, 1.8] : d < 16 ? [480, 800, 0.8] : [240, 400, 0.4];
let SUN = new THREE.Vector3(0.5, 0.75, -0.4).normalize();
let LNAME: "day" | "golden" = "day";
const light2D = (cam: CamInfo) => {
  const sx = SUN.dot(cam.right), sy = -SUN.y;
  return Math.round(Math.atan2(sy, sx) / (Math.PI / 4)) * (Math.PI / 4);
};
const LEAD = 2 / FPS;
const LID = [0.5, 1, 1, 0.5];
const lidAt = (t: number, i: number) => {
  const f = Math.round(t * FPS);
  let s = Math.round(-60 * hh(i, 9));
  for (let n = 0; s <= f && n < 400; n++) {
    const k = f - s;
    if (k >= 0 && k < 4) return LID[k];
    s += Math.round(15 + 54 * hh(i * 31 + n, 13));
  }
  return 0;
};
const fkey = (o: object) => JSON.stringify(o, (_k, v) => (typeof v === "number" ? q(v, 40) : v));
type Who = { i: number; o: Outfit };
const person = (cam: CamInfo, who: Who, x: number, y: number, z: number, fo: FrontOpts, scale = 1): Place => {
  const d = cam.pos.distanceTo(tmp.set(x, y + 1.2 * scale, z)) / scale;
  const [w, h, k] = tier(d);
  const f2: FrontOpts = { ...fo, light: light2D(cam), seed: (who.i % 7) + 1 };
  return { key: `F|${fkey(who.o)}|${fkey(f2)}`, x, y, z, scale, draw: (p) => bodyFront(p, who.o, f2), size: [w, h, k] };
};
const CONTACT: Record<"day" | "golden", [number, number, number]> = { day: [0.2, 0.21, 0.33], golden: [0.24, 0.2, 0.33] };
const toSrgb = (v: number) => { const c = clamp01(v); return c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055; };
const hexOf = (c: [number, number, number], k: number) => "#" + c.map((v) => Math.round(255 * toSrgb(1 - (1 - v) * k)).toString(16).padStart(2, "0")).join("");
const blob = (out: Stage, x: number, y: number, z: number, sc = 1) => {
  const hl = Math.hypot(SUN.x, SUN.z) || 1, ox = -SUN.x / hl, oz = -SUN.z / hl, rot = Math.atan2(-ox, -oz);
  const el = Math.asin(Math.min(0.99, Math.max(0.1, SUN.y)));
  const len = Math.min(2.4, Math.max(0.5, 1.6 / Math.tan(el))) * sc, h = len + 0.55 * sc, c = 0.3 * h, tc = hexOf([0.42, 0.44, 0.62], 1);
  out.fx.push({ key: `blob|shadow|${tc}`, cw: 128, ch: 256, draw: (p) => fxShadow(p, tc), x: x + ox * c, y: y + 0.018, z: z + oz * c, w: 0.72 * sc, h, flat: true, rot });
  const cc = hexOf(CONTACT[LNAME], 1);
  out.fx.push({ key: `blob|contact|${cc}`, cw: 128, ch: 128, draw: (p) => fxContact(p, cc), x, y: y + 0.03, z, w: 0.52 * sc, h: 0.4 * sc, flat: true, rot });
};
const talk = (t: number, a: number, b: number, open: Expr, shut: Expr) => (t > a && t < b && Math.floor(t * 8) % 2 ? open : shut);

// ---------------- the head geometry of a card (to aim the strands and place charges on their tips) ----------------
const HEAD = { adult: { hc: 666, a: 118 }, stout: { hc: 659, a: 118 }, kid: { hc: 497, a: 112 } } as const;
type BuildK = keyof typeof HEAD;
const headWorld = (pos: V3, s: number, b: BuildK): V3 => [pos[0], pos[1] + HEAD[b].hc * SU * s, pos[2]];
/** canvas angle (0 = up, + = toward the camera's right) from the head toward world point w */
const aimAt = (cam: CamInfo, head: V3, w: V3) => {
  const d = tmp.set(w[0] - head[0], w[1] - head[1], w[2] - head[2]);
  return Math.atan2(d.dot(cam.right), d.y);
};
const strandsOf = (h: Hair, n: number, col: string, len: number, lean: number, wob = 0): Strands =>
  ({ n, col, len, lift: q(h.lift, 30), lean: q(lean * h.follow, 30), fan: q(h.fan, 30), wob });
/** world positions of the strand tips (same maths as the drawing) */
const strandTips = (cam: CamInfo, pos: V3, s: number, o: Outfit, seed: number): V3[] =>
  strandTipsCanvas(o, seed).map(([px, py]) => {
    const dx = (px - 300) * SU * s, dy = (975 - py) * SU * s;
    return [pos[0] + cam.right.x * dx, pos[1] + dy, pos[2] + cam.right.z * dx] as V3;
  });

// ---------------- effect drawings ----------------
const partyHat = (p: Pen) => {
  p.poly([[50, 280], [150, 20], [250, 280]], "#3f8fe0", 9);
  p.clip([[50, 280], [150, 20], [250, 280]], () => { for (let i = 0; i < 4; i++) p.band([[0, 70 + i * 60], [300, 40 + i * 60]], "#f2c94a", 20, 0); });
  p.poly([[50, 280], [150, 20], [250, 280]], null, 9);
  p.ell(150, 22, 26, 26, "#e2453c", 7);
};
const sparkle = (u: number) => (p: Pen) => {
  for (let i = 0; i < 6; i++) {
    const a = i * 1.05 + u * 2, r = 70 + 70 * ((i * 37) % 5) / 5, x = 200 + r * Math.cos(a), y = 200 + r * Math.sin(a), s = 18 + 10 * Math.sin(u * 12 + i);
    p.poly([[x, y - s], [x + s * 0.3, y - s * 0.3], [x + s, y], [x + s * 0.3, y + s * 0.3], [x, y + s], [x - s * 0.3, y + s * 0.3], [x - s, y], [x - s * 0.3, y - s * 0.3]], "#ffe66a", 4);
  }
};
const charge = (sign: "+" | "-") => (p: Pen) => {
  p.ell(100, 100, 82, 82, sign === "-" ? "#3f8fe0" : "#e2453c", 10);
  p.stroke([[58, 100], [142, 100]], 20, "#ffffff");
  if (sign === "+") p.stroke([[100, 58], [100, 142]], 20, "#ffffff");
};
const arrows = (kind: "push" | "pull") => (p: Pen) => {
  const y = 100, col = kind === "push" ? "#e2453c" : "#2f9a4f";
  p.line([[60, y], [340, y]], col, 22);
  const head = (x: number, s: number) => p.poly([[x, y - 42], [x + s * 60, y], [x, y + 42]], col, 8);
  if (kind === "push") { head(60, -1); head(340, 1); } else { head(340, 1); }
};
const drop = (p: Pen) => {
  p.poly([[100, 20], [150, 110], [140, 160], [100, 180], [60, 160], [50, 110]], "#8fd4ff", 8);
  p.ell(82, 120, 12, 22, "#ffffff", 0);
};
const amber = (glow: number) => (p: Pen) => {
  if (glow > 0) { const g = p.g; g.globalAlpha = 0.35 * glow; p.ell(150, 150, 140, 140, "#ffd27a", 0); g.globalAlpha = 1; }
  p.poly([[150, 40], [235, 95], [250, 180], [180, 255], [95, 245], [45, 160], [70, 80]], "#f0a028", 10);
  p.poly([[150, 40], [190, 120], [150, 200], [95, 245]], "#ffc85a", 0);
  p.ell(115, 105, 18, 30, "#fff2c0", 0, 0, 360, -30);
};
const feather = (p: Pen) => {
  const pts: [number, number][] = [];
  for (let i = 0; i <= 12; i++) { const a = (i / 12) * Math.PI; pts.push([150 + 40 * Math.sin(a) * (1 - 0.3 * (i / 12)), 30 + (220 * i) / 12]); }
  for (let i = 12; i >= 0; i--) { const a = (i / 12) * Math.PI; pts.push([150 - 40 * Math.sin(a) * (1 - 0.3 * (i / 12)), 30 + (220 * i) / 12]); }
  p.poly(pts, "#fbf7ef", 7);
  p.stroke([[150, 40], [150, 280]], 5, "#c9b9a0");
};
const calendar = (n: number) => (p: Pen) => {
  p.poly([[20, 40], [580, 40], [580, 560], [20, 560]], "#fdf8ee", 10);
  p.poly([[20, 40], [580, 40], [580, 130], [20, 130]], "#e2453c", 10);
  const g = p.g; g.fillStyle = "#ffffff"; g.font = "900 64px 'DejaVu Sans', sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("FESTAS", 300, 88);
  for (let i = 0; i < 12; i++) {
    const cx = 95 + (i % 4) * 137, cy = 195 + Math.floor(i / 4) * 125;
    p.poly([[cx - 55, cy - 50], [cx + 55, cy - 50], [cx + 55, cy + 50], [cx - 55, cy + 50]], "#f4ead8", 4);
    if (i < n) { p.ell(cx, cy - 8, 28, 33, ["#e2453c", "#3f8fe0", "#f2c94a"][i % 3], 5); p.stroke([[cx, cy + 25], [cx + 6, cy + 45]], 3); }
  }
};
const wallSign = (txt: string, col: string) => (p: Pen) => {
  const g = p.g; g.font = "900 130px Inter, 'DejaVu Sans', sans-serif"; g.textAlign = "center"; g.textBaseline = "middle";
  g.lineJoin = "round"; g.lineWidth = 22; g.strokeStyle = "#000"; g.strokeText(txt, 300, 150); g.fillStyle = col; g.fillText(txt, 300, 150);
};
const burst = (out: Stage, t: number, t0: number, at: V3, size: number, col = "#fff3b0") => {
  if (t >= t0 && t < t0 + 6 / FPS) {
    const u = q((t - t0) / (6 / FPS), 30);
    out.fx.push({ key: `burst${col}${u}`, cw: 500, ch: 500, draw: (p) => fxBurst(p, u, col), x: at[0], y: at[1], z: at[2], w: size, h: size });
  }
};

/** everything with a face (and the 2D effects) in shot `id` at time t */
export const stage = (id: number, t: number, cam: CamInfo): Stage => {
  const out: Stage = { places: [], fx: [] };
  LNAME = cam.light; SUN = cam.sun.clone().normalize();
  const put = (who: Who, at: V3, fo: FrontOpts, scale = 1, sh = true) => {
    out.places.push(person(cam, who, at[0], at[1], at[2], { mode: "stand", blink: lidAt(t, who.i), ...fo }, scale));
    if (sh) blob(out, at[0], at[1], at[2], scale);
  };
  const bal = balloonsAt(id, t);
  const aim = (pos: V3, s: number, b: BuildK) => (bal[0] ? aimAt(cam, headWorld(pos, s, b), bal[0].p) : 0);
  const tonho = (at: V3, fo: FrontOpts) => put({ i: 1, o: TONHO }, at, fo);
  const jair = (at: V3, fo: FrontOpts, h: Hair, s = 1, wob = 0) => {
    const S = strandsOf(h, 7, JAIR_COL, JAIR_LEN, aim(at, s, "stout"), wob);
    put({ i: 2, o: JAIR(S) }, at, fo, s);
    return S;
  };
  const luiza = (at: V3, fo: FrontOpts) => {
    put({ i: 3, o: LUIZA }, at, fo, KID);
    out.fx.push({ key: "partyhat", cw: 300, ch: 300, draw: partyHat, x: at[0], y: crownY(KID) * 0.78 + 0.12, z: at[2] + 0.02, w: 0.2, h: 0.2, rot: 0.15 });
  };
  const kid = (i: number, at: V3, fo: FrontOpts) => put({ i: 10 + i, o: KIDS[i % KIDS.length] }, at, fo, KID);
  const kidsRow = (x0: number, z0: number, expr: (i: number) => Expr, wave = 0) => {
    for (let i = 0; i < 4; i++) kid(i, [x0 + (i % 2 ? 0.42 : -0.38) + 0.1 * i, 0, z0 - 0.55 * i], { expr: expr(i), wave: wave ? q(wave + 0.1 * Math.sin(t * 9 + i), 20) : undefined });
  };
  switch (id) {
    case 1: {
      const h = hairAt(1, t), at = P.kid1;
      const S = strandsOf(h, 12, "#3a2a1e", 0.42, aim(at, KID, "kid"), 0.08);
      put({ i: 9, o: PEDRO(S) }, at, { expr: t > W.levantar ? "laugh" : "nervous", look: 0.3 }, KID);
      tonho(P.tonho1, { expr: t > W.encostar ? "grin" : "smile_closed", wave: 0.92 });
      if (t > W.levantar - 0.2) { const u = q((t * 1.3) % 1, 20); out.fx.push({ key: `spark${u}`, cw: 400, ch: 400, draw: sparkle(u), x: at[0] + 0.05, y: crownY(KID) + 0.2, z: at[2] + 0.15, w: 0.75, h: 0.75 }); }
      kid(2, [-0.45, 0, -3.6], { expr: t > W.levantar ? "shock" : "smile" });
      break;
    }
    case 2: {
      const bow = t > W.tonho - 0.1 && t < W.tonho + 0.8;
      tonho(P.tonho2, { expr: talk(t, W.dez, W.festa + 0.4, "laugh", "grin"), wave: 0.9, tilt: bow ? 6 : 0 });
      break;
    }
    case 3: {
      const walk = 1 - smooth((t - W.luiza) / 1.0), x = P.jair3[0] + 1.2 * walk;
      const S = strandsOf({ lift: 0, fan: 0, follow: 0 }, 7, JAIR_COL, JAIR_LEN, 0);
      out.places.push(person(cam, { i: 2, o: JAIR(S) }, x, 0, P.jair3[2], { mode: walk > 0.03 ? "stroll" : "stand", phase: t * 1.6, expr: "smile", blink: lidAt(t, 2), facing: walk > 0.03 ? -1 : 0 }));
      blob(out, x, 0, P.jair3[2]);
      luiza(P.luiza3, { expr: "grin", wave: q(0.7 + 0.2 * Math.sin(t * 8), 20) });
      tonho(P.tonho3, { expr: t > W.chamou ? "grin" : "smile", wave: t > W.chamou - 0.2 ? 0.85 : 0.4 });
      kid(0, [-1.6, 0, -2.4], { expr: "smile" }); kid(1, [1.6, 0, -2.9], { expr: "smile_closed" }); kid(3, [-0.9, 0, -4.0], { expr: "laugh" });
      break;
    }
    case 4: {
      jair(P.jair3, { expr: t > W.sete + 0.1 ? "relief" : "smile" }, hairAt(4, t));
      break;
    }
    case 5: {
      const h = hairAt(5, t), rubbing = t > W.esfregou && t < W.e;
      jair(P.jair, { expr: rubbing ? "dazed" : t > W.subiram ? "shock" : "smile_closed", look: t > W.atras ? 0.6 : 0 }, h, 1, rubbing ? 0.12 : 0.03);
      tonho(P.tonho, { expr: t > W.subiram ? "laugh" : "grin", wave: q(rubbing ? 0.7 + 0.25 * Math.sin(t * 30) : 0.92, 20) });
      if (t > W.subiram - 0.1) { const u = q((t * 1.3) % 1, 20); out.fx.push({ key: `spark${u}`, cw: 400, ch: 400, draw: sparkle(u), x: P.jair[0] + 0.1, y: crownY() + 0.25, z: P.jair[2] + 0.2, w: 0.8, h: 0.8 }); }
      break;
    }
    case 6: {
      luiza([0.0, 0, -1.9], { expr: "shock", wave: q(0.9 + 0.08 * Math.sin(t * 20), 20) });
      for (let i = 0; i < 4; i++) kid(i, [(i % 2 ? 0.48 : -0.45) + 0.05 * i, 0, -2.5 - 0.5 * i], { expr: i % 2 ? "shock" : "laugh", wave: q(0.85 + 0.1 * Math.sin(t * 18 + i), 20) });
      break;
    }
    case 7: {
      const letGo = t > W.grudou + 0.3;
      tonho(P.tonho7, { expr: t > W.sem ? "laugh" : t > W.grudou ? "grin" : "smile_closed", wave: letGo ? q(0.8 + 0.12 * Math.sin(t * 6), 20) : 0.95 });
      if (t > W.grudou + 0.25) burst(out, t, W.grudou + 0.25, [-0.25, 1.85, WALL_Z + 0.25], 0.55);
      break;
    }
    case 8: {
      tonho(P.tonho8, { expr: "laugh", wave: 0.9 });
      const n = Math.min(12, Math.floor(clamp01((t - W.ganhou + 0.2) / (W.doze + 0.3 - W.ganhou)) * 12));
      out.fx.push({ key: `cal${n}`, cw: 600, ch: 600, draw: calendar(n), x: P.tonho8[0] - 0.4, y: 1.58, z: P.tonho8[2] + 0.2, w: 0.55, h: 0.55 });
      break;
    }
    case 9: {
      const h = hairAt(9, t), J: V3 = [DX + P.jair[0], 0, P.jair[2]], T: V3 = [DX + P.tonho[0], 0, P.tonho[2]];
      jair(J, { expr: t > W.nem ? "nervous" : "smile_closed" }, h);
      tonho(T, { expr: t > W.nem - 0.1 ? "nervous" : "grin", wave: q(t < W.nem - 0.3 ? 0.7 + 0.25 * Math.sin(t * 30) : 0.9, 20) });
      for (let i = 0; i < 3; i++) kid(i, [DX - 0.6 + 0.55 * i, 0, -3.6 - 0.35 * i], { expr: t > W.fio ? "stern" : "smile" });
      break;
    }
    case 10: case 11: case 12: {
      const J = P.jairG, h = hairAt(id, t);
      const S = jair(J, { expr: id === 10 && t < 24.95 && t > W.quando ? "dazed" : id === 11 ? "shock" : "grin" }, h, GIANT, 0);
      const tips = strandTips(cam, J, GIANT, JAIR(S), 3);
      const B = bal[0];
      if (id === 10) {
        const head: V3 = [J[0], crownY(GIANT) - 0.05, J[2] + 0.5];
        for (let i = 0; i < ELEC_N; i++) {
          const k = elecAt(i, t);
          if (k <= 0) continue;
          const ang = i * 2.39, r = 0.22;
          const end: V3 = k >= 1 ? [B.p[0] + r * Math.cos(ang) * 1.3, B.p[1] + r * Math.sin(ang) * 1.4, B.p[2] + 0.45] : [lerp(head[0] + 0.3 * Math.cos(i), B.p[0], smooth(k)), lerp(head[1], B.p[1], smooth(k)) + 0.35 * Math.sin(k * Math.PI), lerp(head[2], B.p[2] + 0.45, k)];
          out.fx.push({ key: "eneg", cw: 200, ch: 200, draw: charge("-"), x: end[0], y: end[1], z: end[2], w: 0.17, h: 0.17 });
        }
        if (t > W.cada - LEAD) tips.forEach((p, i) => { const k = smooth((t - W.cada + LEAD - i * 0.05) / 0.2); if (k > 0) out.fx.push({ key: "epos", cw: 200, ch: 200, draw: charge("+"), x: p[0], y: p[1], z: p[2] + 0.1, w: 0.15 * k, h: 0.15 * k }); });
      } else {
        tips.forEach((p) => out.fx.push({ key: "epos", cw: 200, ch: 200, draw: charge("+"), x: p[0], y: p[1], z: p[2] + 0.1, w: 0.15, h: 0.15 }));
        if (id === 11 && t > W.empurra - LEAD) for (let i = 0; i + 1 < tips.length; i += 2) {
          const a = tips[i], b2 = tips[i + 1];
          out.fx.push({ key: "apush", cw: 400, ch: 200, draw: arrows("push"), x: (a[0] + b2[0]) / 2, y: (a[1] + b2[1]) / 2 + 0.12, z: a[2] + 0.15, w: 0.26, h: 0.13, rot: -Math.atan2(b2[1] - a[1], b2[0] - a[0]) });
        }
        if (id === 12 && B) {
          for (let i = 0; i < 6; i++) { const ang = i * 1.05; out.fx.push({ key: "eneg", cw: 200, ch: 200, draw: charge("-"), x: B.p[0] + 0.26 * Math.cos(ang), y: B.p[1] + 0.3 * Math.sin(ang), z: B.p[2] + 0.45, w: 0.15, h: 0.15 }); }
          if (t > W.puxa - LEAD) out.fx.push({ key: "apull", cw: 400, ch: 200, draw: arrows("pull"), x: (tips[3][0] + B.p[0]) / 2 - 0.05, y: (tips[3][1] + B.p[1]) / 2, z: B.p[2] + 0.5, w: 0.4, h: 0.2 });
        }
      }
      break;
    }
    case 13: {
      // the wall's charges: pairs; the negatives near the balloon slide away
      const B = bal[0], push = wallPush(t), z = -0.72;
      for (let r = 0; r < 6; r++) for (let c = 0; c < 5; c++) {
        const x = DX3 - 1.15 + c * 0.56, y = 0.55 + r * 0.5;
        const dx = x - B.p[0], dy = y - B.p[1], d = Math.hypot(dx, dy) || 1, near = Math.max(0, 1 - d / 1.3);
        const m = 0.35 * near * push;
        out.fx.push({ key: "wpos", cw: 200, ch: 200, draw: charge("+"), x: x - 0.09, y, z, w: 0.14, h: 0.14 });
        out.fx.push({ key: "wneg", cw: 200, ch: 200, draw: charge("-"), x: x + 0.09 + (dx / d) * m, y: y + (dy / d) * m, z, w: 0.14, h: 0.14 });
      }
      for (let i = 0; i < 6; i++) { const ang = i * 1.05; out.fx.push({ key: "eneg", cw: 200, ch: 200, draw: charge("-"), x: B.p[0] + 0.26 * Math.cos(ang), y: B.p[1] + 0.3 * Math.sin(ang), z: B.p[2] + 0.45, w: 0.15, h: 0.15 }); }
      burst(out, t, W.gruda, [B.p[0], B.p[1], B.p[2] + 0.3], 0.9);
      break;
    }
    case 14: {
      const B = bal[0];
      for (let i = 0; i < DROP_N; i++) {
        const k = dropAt(i, t), ang = i * 0.785 + 0.3;
        const sx = B.p[0] + 0.32 * Math.cos(ang), sy = B.p[1] + 0.36 * Math.sin(ang);
        // the drop flies in from outside, picks the electron up and leaves the other way
        const fin = Math.min(1, k * 2.2), fout = Math.max(0, k * 2.2 - 1.2);
        const ix = sx + Math.cos(ang) * 1.6 * (1 - fin), iy = sy + Math.sin(ang) * 1.6 * (1 - fin) + 0.4 * (1 - fin);
        const ox = sx + Math.cos(ang + 0.9) * 2.2 * fout, oy = sy + Math.sin(ang + 0.9) * 2.2 * fout;
        const x = fout > 0 ? ox : ix, y = fout > 0 ? oy : iy;
        if (k < 1) out.fx.push({ key: "drop", cw: 200, ch: 200, draw: drop, x, y, z: B.p[2] + 0.55, w: 0.22, h: 0.22 });
        if (k < 1) out.fx.push({ key: "eneg", cw: 200, ch: 200, draw: charge("-"), x: fout > 0 ? ox + 0.02 : sx, y: (fout > 0 ? oy : sy) - 0.02, z: B.p[2] + 0.5, w: 0.14, h: 0.14 });
      }
      break;
    }
    case 15: case 16: {
      const g = P.grego, a = amberAt(t);
      const rubbing = t > W.truque && t < 42.9;
      put({ i: 5, o: GREGO }, g, { expr: id === 16 ? (t > W.elektron ? "grin" : "smile") : rubbing ? "whistle" : t > W.faziam ? "shock" : "smile_closed", wave: 0.6 });
      const glow = t > W.faziam - 0.3 ? 0.6 + 0.4 * Math.sin(t * 6) : 0;
      out.fx.push({ key: `amber${q(glow, 10)}`, cw: 300, ch: 300, draw: amber(glow), x: a[0], y: a[1], z: a[2] + 0.12, w: 0.16, h: 0.16 });
      for (let i = 0; i < 3; i++) {
        const k = featherAt(i, t), bx = P.pedestal[0] - 0.12 + i * 0.11, by = 1.12, bz = P.pedestal[2] + 0.08;
        const x = lerp(bx, a[0] - 0.05 + i * 0.05, k), y = lerp(by, a[1] - 0.09, k) + 0.04 * Math.sin(t * 7 + i) * (1 - k);
        out.fx.push({ key: "feather", cw: 300, ch: 300, draw: feather, x, y, z: bz + 0.03 * i, w: 0.12, h: 0.12, rot: lerp(1.4, 0.3 * (i - 1), k) });
      }
      break;
    }
    case 17: {
      const J = jairWalk(t), walking = jairWalking(t);
      const S = strandsOf(hairAt(17, t), 7, JAIR_COL, JAIR_LEN, aim(J, 1, "stout"), 0.05);
      out.places.push(person(cam, { i: 2, o: JAIR(S) }, J[0], 0, J[2], { mode: walking ? "stroll" : "stand", phase: t * 1.5, expr: t > W.fazia2 ? "relief" : "grin", blink: lidAt(t, 2), wave: walking ? undefined : 0.8 }));
      blob(out, J[0], 0, J[2]);
      luiza([-0.95, 0, -3.3], { expr: "laugh", wave: q(0.8 + 0.1 * Math.sin(t * 9), 20) });
      kid(0, [1.0, 0, -3.6], { expr: "laugh" }); kid(3, [-1.5, 0, -4.0], { expr: "grin" });
      tonho([1.6, 0, -4.1], { expr: t > W.pediu ? "nervous" : "smile_closed" });
      break;
    }
  }
  void hh; void ramp; void DX2; void DX4;
  return out;
};
export { TONHO, LUIZA };
