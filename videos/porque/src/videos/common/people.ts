// The cast of "Ciência Desenhada" (the same "você" in every short) + 2D effect drawings shared by the videos + a walk
// helper (position along a path, gait phase, facing toward the screen direction of travel).
import { Pen, SKINS, Outfit, Expr } from "../bridge/toon";
import { V3, clamp01, lerp } from "./engine";
import { CamInfo } from "./world";

/** "você": the viewer, a young person in an orange hoodie */
export const VOCE: Outfit = { jacket: "#ff7a3d", pants: "#3a5a9a", boots: "#f4f1ea", hat: "hair", hair: "#3a2418", skin: SKINS[1] };
export const FRIENDS: Outfit[] = [
  { jacket: "#5ec27a", pants: "#2e3340", boots: "#241c18", hat: "hair", hair: "#1a1410", skin: SKINS[3] },
  { jacket: "#c59bff", pants: "#3a4a7a", boots: "#f4f1ea", hat: "hair", hair: "#c0502a", skin: SKINS[0] },
  { jacket: "#5ec2e0", pants: "#2e3340", boots: "#241c18", hat: "cap", cap: "#e2453c", skin: SKINS[2] },
  { jacket: "#f2c94a", pants: "#5a3a5a", boots: "#241c18", hat: "hair", hair: "#7a4a24", skin: SKINS[2] },
  { jacket: "#e2453c", pants: "#2e3340", boots: "#f4f1ea", hat: "hair", hair: "#2a1e18", skin: SKINS[1] },
  { jacket: "#8ad06a", pants: "#3f6fb5", boots: "#241c18", hat: "hair", hair: "#1a1410", skin: SKINS[3] },
  { jacket: "#ff9ab8", pants: "#2e3340", boots: "#241c18", hat: "hair", hair: "#e0b060", skin: SKINS[0] },
  { jacket: "#4a6ad0", pants: "#2e3340", boots: "#f4f1ea", hat: "hair", hair: "#3a2418", skin: SKINS[2] },
];
/** children: the same body as everyone (uniform cast), only smaller: draw them with put(..., KID_SCALE) */
export const kid = (o: Outfit): Outfit => ({ ...o });
export const KID_SCALE = 0.72;

/** walk along a polyline from t0 to t1 (constant speed); before t0 at the start, after t1 at the end */
export const walk = (pts: V3[], t0: number, t1: number, t: number, cam?: CamInfo, stride = 1.25) => {
  const seg: number[] = [];
  let L = 0;
  for (let i = 0; i < pts.length - 1; i++) { const d = Math.hypot(pts[i + 1][0] - pts[i][0], pts[i + 1][2] - pts[i][2]); seg.push(d); L += d; }
  const u = clamp01((t - t0) / Math.max(0.01, t1 - t0)), s = u * L;
  let acc = 0, p: V3 = pts[pts.length - 1], dir: [number, number] = [1, 0];
  for (let i = 0; i < seg.length; i++) {
    if (s <= acc + seg[i] || i === seg.length - 1) {
      const k = seg[i] ? clamp01((s - acc) / seg[i]) : 1, a = pts[i], b = pts[i + 1];
      p = [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];
      dir = [b[0] - a[0], b[2] - a[2]];
      break;
    }
    acc += seg[i];
  }
  const moving = t > t0 && t < t1;
  const sx = cam ? dir[0] * cam.right.x + dir[1] * cam.right.z : dir[0];
  return { p, moving, phase: (s / stride) % 1, facing: (moving ? (sx > 0.05 ? 1 : sx < -0.05 ? -1 : 0) : 0) as -1 | 0 | 1 };
};
export const say = (t: number, a: number, b: number, open: Expr, shut: Expr) => (t > a && t < b && Math.floor(t * 9) % 2 ? open : shut);

// ---------------- effect drawings (canvas 200 x 200 unless noted) ----------------
const INK = "#241726";
export const textD = (s: string, fill: string, size = 150, stroke = 14) => (p: Pen) => {
  const g = p.g; g.font = `900 ${size}px 'DejaVu Sans', sans-serif`; g.textAlign = "center"; g.textBaseline = "middle";
  g.lineJoin = "round"; g.strokeStyle = INK; g.lineWidth = stroke; g.strokeText(s, 100, 104); g.fillStyle = fill; g.fillText(s, 100, 104);
};
export const qmarkD = textD("?", "#ffd84a", 170, 16);
export const exclD = textD("!", "#ff5a4a", 170, 16);
export const bulbD = (p: Pen) => {
  const g = p.g; g.save(); g.globalAlpha = 0.35; p.ell(100, 85, 92, 92, "#fff6b0", 0); g.restore();
  p.ell(100, 85, 58, 60, "#fff3a8", 9); p.poly([[76, 138], [124, 138], [120, 176], [80, 176]], "#c9ced6", 8);
  p.stroke([[86, 152], [114, 152]], 6); p.stroke([[100, 120], [92, 90], [108, 80], [100, 110]], 6, "#e8a020");
};
/** a phone with its battery: level 0..1 (red when low), charging bolt */
export const phoneD = (level: number, charging = false) => (p: Pen) => {
  p.poly([[55, 10], [145, 10], [150, 18], [150, 182], [145, 190], [55, 190], [50, 182], [50, 18]], "#2a2d38", 9);
  p.poly([[60, 28], [140, 28], [140, 168], [60, 168]], "#bfe0ff", 0);
  p.poly([[72, 70], [124, 70], [124, 130], [72, 130]], "#ffffff", 7); p.poly([[124, 88], [132, 88], [132, 112], [124, 112]], INK, 0);
  const lv = Math.max(0.06, Math.min(1, level)), c = lv < 0.25 ? "#ff3b30" : lv < 0.6 ? "#ffcc33" : "#34c759";
  p.poly([[77, 75], [77 + 42 * lv, 75], [77 + 42 * lv, 125], [77, 125]], c, 0);
  if (charging) p.poly([[104, 60], [86, 104], [100, 104], [94, 140], [116, 92], [102, 92]], "#ffd84a", 6);
};
/** the memory balloon: a round thought with the charger inside, a string down to the bottom of the card (200 x 400) */
export const balloonD = (glow: number) => (p: Pen) => {
  const g = p.g;
  p.stroke([[100, 182], [92, 240], [108, 300], [96, 360], [100, 398]], 5, INK);
  if (glow > 0) { g.save(); g.globalAlpha = 0.45 * glow; p.ell(100, 95, 98, 94, "#fff3a0", 0); g.restore(); }
  p.ell(100, 95, 82, 80, glow > 0.5 ? "#fff6c8" : "#ffffff", 9);
  p.poly([[94, 176], [106, 176], [100, 186]], "#ffffff", 6);
  // charger: plug + cable
  p.poly([[78, 70], [122, 70], [122, 112], [78, 112]], "#f4f4f0", 8);
  p.stroke([[90, 70], [90, 50]], 7); p.stroke([[110, 70], [110, 50]], 7);
  p.stroke([[100, 112], [100, 132], [130, 140], [120, 158]], 6, INK);
};
export const clapD = (p: Pen) => {
  p.poly([[20, 70], [180, 70], [180, 180], [20, 180]], "#2a2d38", 9);
  p.poly([[20, 40], [176, 14], [182, 48], [26, 74]], "#ffffff", 8);
  for (let i = 0; i < 4; i++) p.poly([[40 + 38 * i, 37 - 6 * i], [60 + 38 * i, 34 - 6 * i], [44 + 38 * i, 70 - 6 * i], [24 + 38 * i, 73 - 6 * i]], INK, 0);
  const g = p.g; g.font = "900 46px 'DejaVu Sans', sans-serif"; g.fillStyle = "#ffffff"; g.textAlign = "center"; g.fillText("FIM", 100, 142);
};
export const zD = textD("Z", "#ffffff", 140, 14);
export const heartD = (p: Pen) => p.poly([[100, 178], [30, 110], [22, 62], [52, 28], [100, 52], [148, 28], [178, 62], [170, 110]], "#ff3d73", 9);
export const starD = (col = "#ffd84a") => (p: Pen) => {
  const pts: [number, number][] = [];
  for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2 - Math.PI / 2, r = i % 2 ? 40 : 92; pts.push([100 + r * Math.cos(a), 104 + r * Math.sin(a)]); }
  p.poly(pts, col, 8);
};
export const dotsD = (n: number, col = "#ffffff") => (p: Pen) => { for (let i = 0; i < n; i++) p.ell(40 + 60 * i, 100, 20, 20, col, 7); };
export const sweatD = (p: Pen) => { p.poly([[100, 20], [140, 110], [140, 130], [120, 165], [100, 172], [80, 165], [60, 130], [60, 110]], "#9fd8ff", 8); p.ell(86, 125, 9, 16, "#ffffff", 0); };
