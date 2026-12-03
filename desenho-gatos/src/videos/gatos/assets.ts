// Peças de cenário e texturas pintadas em canvas do short dos gatos (mesmo jeito do projeto da prova).
import * as THREE from "three";
import { toon } from "./chars";
import { NOINK } from "../pisa/ink";

export const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
export const INK = "#241726";
export const font = (px: number, bold = true) => `${bold ? "bold " : ""}${px}px "Comic Sans MS", "Chalkboard SE", "Trebuchet MS", sans-serif`;

export const canvasTex = (w: number, h: number, draw: (g: CanvasRenderingContext2D) => void, rep?: [number, number]) => {
  const cv = document.createElement("canvas"); cv.width = w; cv.height = h;
  draw(cv.getContext("2d")!);
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...rep); }
  return t;
};
const gmap = () => (toon("#fff") as THREE.MeshToonMaterial).gradientMap;
export const toonTex = (map: THREE.Texture) => new THREE.MeshToonMaterial({ map, gradientMap: gmap() });
export const mesh = (g: THREE.BufferGeometry, m: THREE.Material, pos: THREE.Vector3, opts: { cast?: boolean; recv?: boolean; noink?: boolean } = {}) => {
  const x = new THREE.Mesh(g, m);
  x.position.copy(pos);
  x.castShadow = opts.cast ?? false; x.receiveShadow = opts.recv ?? true;
  if (opts.noink) x.layers.set(NOINK);
  return x;
};
export const box = (w: number, h: number, d: number) => new THREE.BoxGeometry(w, h, d);
export const unlit = (map: THREE.Texture, transparent = false) => new THREE.MeshBasicMaterial({ map, transparent, toneMapped: true });
export const glowMat = (c: string, k = 2) => new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k) });
export const sprite = (map: THREE.Texture, w: number, h: number) => {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map, transparent: true, depthWrite: false }));
  s.scale.set(w, h, 1); s.layers.set(NOINK); s.renderOrder = 5; s.visible = false;
  return s;
};

// cômodo sem a parede da frente
export const room = (x0: number, x1: number, z0: number, z1: number, h: number, wall: string, floor: THREE.Material, ceil = "#f4efe6") => {
  const g = new THREE.Group(), w = x1 - x0, d = z1 - z0, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
  g.add(mesh(new THREE.PlaneGeometry(w + 8, d + 14).rotateX(-Math.PI / 2), floor, V(cx, 0, cz + 5)));
  const wm = toon(wall);
  g.add(mesh(new THREE.PlaneGeometry(w, h), wm, V(cx, h / 2, z0)));
  g.add(mesh(new THREE.PlaneGeometry(d, h).rotateY(Math.PI / 2), wm, V(x0, h / 2, cz)));
  g.add(mesh(new THREE.PlaneGeometry(d, h).rotateY(-Math.PI / 2), wm, V(x1, h / 2, cz)));
  g.add(mesh(new THREE.PlaneGeometry(w, d).rotateX(Math.PI / 2), toon(ceil), V(cx, h, cz)));
  const rb = toon("#f7f3ea");
  g.add(mesh(box(w, 0.12, 0.03), rb, V(cx, 0.06, z0 + 0.015)));
  g.add(mesh(box(0.03, 0.12, d), rb, V(x0 + 0.015, 0.06, cz)));
  g.add(mesh(box(0.03, 0.12, d), rb, V(x1 - 0.015, 0.06, cz)));
  return g;
};
export const planks = (base: string, line: string, rep = 6) => canvasTex(512, 512, (g) => {
  g.fillStyle = base; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 8; i++) {
    g.fillStyle = i % 2 ? "rgba(255,255,255,.05)" : "rgba(0,0,0,.05)"; g.fillRect(0, i * 64, 512, 64);
    g.fillStyle = line; g.fillRect(0, i * 64, 512, 4);
    const o = (i * 173) % 512; g.fillRect(o, i * 64, 4, 64); g.fillRect((o + 256) % 512, i * 64, 4, 64);
  }
}, [rep, rep]);
export const tiles = (a: string, b: string, rep = 10) => canvasTex(512, 512, (g) => {
  for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { g.fillStyle = (i + j) % 2 ? a : b; g.fillRect(i * 64, j * 64, 64, 64); }
  g.strokeStyle = "rgba(60,50,40,.3)"; g.lineWidth = 3;
  for (let i = 0; i <= 8; i++) { g.beginPath(); g.moveTo(i * 64, 0); g.lineTo(i * 64, 512); g.stroke(); g.beginPath(); g.moveTo(0, i * 64); g.lineTo(512, i * 64); g.stroke(); }
}, [rep, rep]);
export const grassTex = () => canvasTex(512, 512, (g) => {
  g.fillStyle = "#6fb34f"; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 900; i++) { const x = (i * 137) % 512, y = (i * 271) % 512; g.fillStyle = i % 3 ? "rgba(40,90,30,.25)" : "rgba(200,240,140,.25)"; g.fillRect(x, y, 3, 9); }
}, [20, 20]);

export type Sky = "day" | "golden" | "night";
export const windowSky = (k: Sky) => canvasTex(256, 256, (g) => {
  const gr = g.createLinearGradient(0, 0, 0, 256);
  if (k === "night") { gr.addColorStop(0, "#0d1640"); gr.addColorStop(1, "#2c3f86"); }
  else if (k === "golden") { gr.addColorStop(0, "#6f6aa8"); gr.addColorStop(0.6, "#ff9d6a"); gr.addColorStop(1, "#ffd28a"); }
  else { gr.addColorStop(0, "#3b7fd6"); gr.addColorStop(1, "#bcdcf6"); }
  g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
  if (k === "night") {
    g.fillStyle = "#fff8d8"; for (let i = 0; i < 40; i++) { const x = (i * 97) % 256, y = (i * 53) % 200; g.fillRect(x, y, 2 + (i % 2), 2 + (i % 2)); }
    g.beginPath(); g.arc(180, 70, 26, 0, Math.PI * 2); g.fill(); g.fillStyle = "#1a2655"; g.beginPath(); g.arc(194, 62, 24, 0, Math.PI * 2); g.fill();
    g.fillStyle = "#101a38"; for (let i = 0; i < 6; i++) { const x = i * 46, h = 40 + ((i * 37) % 50); g.fillRect(x, 256 - h, 40, h); }
    g.fillStyle = "#ffd977"; for (let i = 0; i < 10; i++) g.fillRect(((i * 41) % 230) + 6, 256 - 12 - ((i * 23) % 40), 6, 7);
  } else {
    g.fillStyle = "rgba(255,255,255,.9)";
    for (const [x, y, r] of [[60, 70, 26], [88, 62, 32], [118, 74, 22], [190, 120, 20], [212, 112, 26]]) { g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill(); }
    if (k === "golden") { g.fillStyle = "#fff0b8"; g.beginPath(); g.arc(150, 190, 30, 0, Math.PI * 2); g.fill(); }
    g.fillStyle = k === "golden" ? "#7a5a6a" : "#5f9a4c"; for (let i = 0; i < 7; i++) { g.beginPath(); g.arc(i * 42, 256, 34, 0, Math.PI * 2); g.fill(); }
  }
});
export const SKYTEX: Record<Sky, THREE.Texture> = { day: windowSky("day"), golden: windowSky("golden"), night: windowSky("night") };
export const windowAt = (pos: THREE.Vector3, w: number, h: number, rotY = 0) => {
  const g = new THREE.Group();
  const mat = new THREE.MeshBasicMaterial({ map: SKYTEX.day });
  g.add(mesh(new THREE.PlaneGeometry(w, h), mat, V(0, 0, 0.01), { noink: true }));
  const fr = toon("#fbf8f2");
  g.add(mesh(box(w + 0.16, 0.08, 0.08), fr, V(0, h / 2 + 0.04, 0.03)), mesh(box(w + 0.24, 0.08, 0.14), fr, V(0, -h / 2 - 0.04, 0.05)));
  g.add(mesh(box(0.08, h, 0.08), fr, V(-w / 2 - 0.04, 0, 0.03)), mesh(box(0.08, h, 0.08), fr, V(w / 2 + 0.04, 0, 0.03)));
  g.add(mesh(box(0.05, h, 0.05), fr, V(0, 0, 0.04)), mesh(box(w, 0.05, 0.05), fr, V(0, 0, 0.04)));
  g.position.copy(pos); g.rotation.y = rotY;
  return { g, mat };
};
export const plant = (s = 1) => {
  const g = new THREE.Group();
  g.add(mesh(new THREE.CylinderGeometry(0.16 * s, 0.12 * s, 0.3 * s, 14), toon("#c4663e"), V(0, 0.15 * s, 0), { cast: true }));
  for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2; const l = mesh(new THREE.SphereGeometry(0.16 * s, 10, 8), toon(i % 2 ? "#3f8f45" : "#57a84a"), V(Math.cos(a) * 0.1 * s, 0.45 * s + (i % 2) * 0.1 * s, Math.sin(a) * 0.1 * s), { cast: true }); l.scale.set(0.8, 1.4, 0.8); g.add(l); }
  return g;
};
export const frame = (w: number, h: number, colA: string, colB: string) => {
  const g = new THREE.Group();
  g.add(mesh(box(w + 0.06, h + 0.06, 0.03), toon("#3a3550"), V(0, 0, 0)));
  g.add(mesh(new THREE.PlaneGeometry(w, h), unlit(canvasTex(128, 128, (c) => { c.fillStyle = colA; c.fillRect(0, 0, 128, 128); c.fillStyle = colB; c.beginPath(); c.moveTo(0, 128); c.lineTo(50, 50); c.lineTo(90, 100); c.lineTo(128, 60); c.lineTo(128, 128); c.fill(); c.fillStyle = "#fff4b8"; c.beginPath(); c.arc(96, 30, 14, 0, 7); c.fill(); })), V(0, 0, 0.02), { noink: true }));
  return g;
};
export const desk = (w: number, d: number, h: number, top: string, legs: string, panel: boolean) => {
  const g = new THREE.Group();
  g.add(mesh(box(w, 0.05, d), toon(top), V(0, h, 0), { cast: true }));
  const lm = toon(legs);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) g.add(mesh(box(0.05, h, 0.05), lm, V(sx * (w / 2 - 0.05), h / 2, sz * (d / 2 - 0.05)), { cast: true }));
  if (panel) g.add(mesh(box(w - 0.06, h * 0.62, 0.03), toon(top), V(0, h * 0.62, -d / 2 + 0.05), { cast: true }));
  return g;
};
export const chair = (col: string, seat = 0.45) => {
  const g = new THREE.Group(), m = toon(col), l = toon("#3a3a46");
  g.add(mesh(box(0.44, 0.05, 0.42), m, V(0, seat, 0), { cast: true }));
  g.add(mesh(box(0.44, 0.42, 0.04), m, V(0, seat + 0.3, -0.2), { cast: true }));
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) g.add(mesh(box(0.035, seat, 0.035), l, V(sx * 0.19, seat / 2, sz * 0.18)));
  return g;
};

// ---------------------------------------------------------------- texturas de efeito
export const markTex = (ok: boolean) => canvasTex(512, 512, (g) => {
  g.lineCap = "round"; g.lineJoin = "round";
  const path = () => { g.beginPath(); if (ok) { g.moveTo(90, 270); g.lineTo(210, 400); g.lineTo(430, 120); } else { g.moveTo(110, 110); g.lineTo(402, 402); g.moveTo(402, 110); g.lineTo(110, 402); } };
  path(); g.lineWidth = 120; g.strokeStyle = INK; g.stroke();
  path(); g.lineWidth = 80; g.strokeStyle = ok ? "#3ccb4a" : "#ee2b2b"; g.stroke();
  path(); g.lineWidth = 22; g.strokeStyle = ok ? "#a6f59a" : "#ff8a7a"; g.globalAlpha = 0.6; g.stroke(); g.globalAlpha = 1;
});
// eletrocardiograma verde (rola com offset.x)
export const ecgTex = (col = "#4dff7a", bg = "#06210f") => {
  const t = canvasTex(512, 256, (g) => {
    g.fillStyle = bg; g.fillRect(0, 0, 512, 256);
    g.strokeStyle = "rgba(77,255,122,.15)"; g.lineWidth = 2;
    for (let i = 0; i <= 16; i++) { g.beginPath(); g.moveTo(i * 32, 0); g.lineTo(i * 32, 256); g.stroke(); }
    for (let i = 0; i <= 8; i++) { g.beginPath(); g.moveTo(0, i * 32); g.lineTo(512, i * 32); g.stroke(); }
    g.strokeStyle = col; g.lineWidth = 9; g.lineJoin = "round"; g.beginPath();
    for (let k = 0; k < 2; k++) {
      const o = k * 256;
      g.moveTo(o, 140); g.lineTo(o + 80, 140); g.lineTo(o + 96, 120); g.lineTo(o + 110, 140); g.lineTo(o + 128, 140);
      g.lineTo(o + 140, 30); g.lineTo(o + 154, 220); g.lineTo(o + 166, 140); g.lineTo(o + 196, 140); g.quadraticCurveTo(o + 212, 100, o + 228, 140); g.lineTo(o + 256, 140);
    }
    g.stroke();
  });
  t.wrapS = THREE.RepeatWrapping;
  return t;
};
// painel com 7 batimentos (estação de monitoramento)
export const panelTex = (seed: number) => canvasTex(512, 320, (g) => {
  g.fillStyle = "#071a24"; g.fillRect(0, 0, 512, 320);
  const cols = ["#ff9a3a", "#d0d0d0", "#3a3a40", "#9aa0aa", "#f2c79a", "#fff0d8", "#8a5a3a"];
  for (let i = 0; i < 7; i++) {
    const y = 20 + i * 42;
    g.fillStyle = cols[i]; g.beginPath(); g.arc(26, y + 14, 12, 0, 7); g.fill();
    g.strokeStyle = ["#4dff7a", "#5fd1ff", "#ffd23a"][(i + seed) % 3]; g.lineWidth = 4; g.beginPath();
    for (let x = 50; x < 500; x += 4) { const u = ((x + seed * 37 + i * 61) % 90) / 90; const yy = u > 0.45 && u < 0.5 ? -16 : u > 0.5 && u < 0.55 ? 14 : Math.sin(x * 0.05 + i) * 2; if (x === 50) g.moveTo(x, y + 14 + yy); else g.lineTo(x, y + 14 + yy); }
    g.stroke();
  }
});
// tela da descoberta: hélice de DNA + cruz verde
export const cureTex = canvasTex(512, 320, (g) => {
  g.fillStyle = "#06210f"; g.fillRect(0, 0, 512, 320);
  for (let i = 0; i < 22; i++) {
    const y = 20 + i * 13, a = i * 0.5;
    const x1 = 150 + Math.sin(a) * 60, x2 = 150 - Math.sin(a) * 60;
    g.strokeStyle = "rgba(160,255,200,.6)"; g.lineWidth = 3; g.beginPath(); g.moveTo(x1, y); g.lineTo(x2, y); g.stroke();
    g.fillStyle = "#5fd1ff"; g.beginPath(); g.arc(x1, y, 7, 0, 7); g.fill(); g.fillStyle = "#ff7ab8"; g.beginPath(); g.arc(x2, y, 7, 0, 7); g.fill();
  }
  g.fillStyle = "#4dff7a"; g.fillRect(330, 110, 110, 36); g.fillRect(367, 73, 36, 110);
  g.strokeStyle = "#c8ffd8"; g.lineWidth = 6; g.strokeRect(318, 62, 134, 134);
});
// etiqueta das lavadoras
export const labelTex = (brand: string, model: string, bg: string, fg: string) => canvasTex(512, 256, (g) => {
  g.fillStyle = bg; g.fillRect(0, 0, 512, 256);
  g.fillStyle = fg; g.textAlign = "center"; g.textBaseline = "middle";
  g.font = font(92); g.fillText(brand, 256, 92);
  g.font = font(54); g.fillText(model, 256, 190);
});
// mapa do plano da revolta: retrato da mãe riscado
export const planTex = canvasTex(512, 384, (g) => {
  g.fillStyle = "#e9d9b0"; g.fillRect(0, 0, 512, 384);
  g.strokeStyle = "rgba(90,60,30,.35)"; g.lineWidth = 3; for (let i = 0; i < 12; i++) { g.beginPath(); g.moveTo(0, i * 34); g.lineTo(512, i * 34 + 10); g.stroke(); }
  // a mãe de jaleco
  g.fillStyle = "#fbfbf6"; g.beginPath(); g.ellipse(170, 250, 70, 100, 0, 0, 7); g.fill();
  g.fillStyle = "#f08a3a"; g.beginPath(); g.arc(170, 130, 62, 0, 7); g.fill();
  for (const s of [-1, 1]) { g.beginPath(); g.moveTo(170 + s * 30, 90); g.lineTo(170 + s * 58, 40); g.lineTo(170 + s * 62, 110); g.fill(); }
  g.fillStyle = INK; g.beginPath(); g.arc(148, 126, 9, 0, 7); g.arc(192, 126, 9, 0, 7); g.fill();
  g.strokeStyle = "#e0322c"; g.lineWidth = 22; g.beginPath(); g.moveTo(90, 50); g.lineTo(260, 330); g.moveTo(260, 50); g.lineTo(90, 330); g.stroke();
  // setas e o oceano
  g.fillStyle = "#4a8ad0"; g.beginPath(); g.ellipse(390, 260, 100, 70, 0, 0, 7); g.fill();
  g.strokeStyle = INK; g.lineWidth = 8;
  for (let i = 0; i < 7; i++) { const a = -1.2 + i * 0.35; g.beginPath(); g.moveTo(390 + Math.cos(a) * 150, 150 + Math.sin(a) * 60); g.lineTo(390, 250); g.stroke(); }
});
export const bubbleTex = (glyph: string, col: string) => canvasTex(256, 256, (g) => {
  g.font = font(200); g.textAlign = "center"; g.textBaseline = "middle";
  g.lineWidth = 20; g.strokeStyle = INK; g.strokeText(glyph, 128, 136); g.fillStyle = col; g.fillText(glyph, 128, 136);
});
export const puffTex = canvasTex(256, 256, (g) => {
  const gr = g.createRadialGradient(128, 128, 10, 128, 128, 124);
  gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(0.6, "rgba(255,255,255,.85)"); gr.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = gr; g.beginPath(); g.arc(128, 128, 124, 0, 7); g.fill();
});
export const sparkTex = canvasTex(256, 256, (g) => {
  g.fillStyle = "#fff7b0"; g.strokeStyle = INK; g.lineWidth = 10;
  g.beginPath();
  for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2, r = i % 2 ? 40 : 118; g.lineTo(128 + Math.cos(a) * r, 128 + Math.sin(a) * r); }
  g.closePath(); g.stroke(); g.fill();
});
export const glowTex = (c: string) => canvasTex(256, 256, (g) => {
  const gr = g.createRadialGradient(128, 128, 0, 128, 128, 128);
  gr.addColorStop(0, c); gr.addColorStop(0.35, c.replace(")", ",.55)").replace("rgb", "rgba")); gr.addColorStop(1, "rgba(0,0,0,0)");
  g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
});
