// "A prova de matemática" — short de ~68 s, bonecos em 3D (02/12/2026). Partiu de templates/dumont3d e do projeto da escada.
// Três lugares num mundo só: o quarto (origem), a sala de casa (x + 300) e a sala de aula (x + 1000).
// Os tempos das palavras saem de voz/words.json (narração ElevenLabs, pausas cortadas, 1,25x).
import * as THREE from "three";
import { Char, toon, Pose, Face } from "./chars";
import { NOINK } from "../pisa/ink";

export const FPS = 30;
export const TOTAL = 2060; // 68,7 s (voz termina em 67,13 s)
export const warpF = (f: number) => f;

// palavras (s) — de voz/words.json
export const T = {
  casa: 1.2, noite: 2.512, amanha: 4.128, tenta: 4.976, nada: 7.024, cabeca: 7.776, desespero: 8.768,
  final: 9.824, oito: 11.648, comeca: 12.672, conseguir: 13.888, repetir: 14.624, evitado: 17.136,
  lembra: 18.448, videogame: 20.512, aulas: 21.488, atencao: 22.416, noites: 23.072, serie: 24.144,
  percebe1: 24.8, voltar: 25.952, tempo: 26.352, entao: 26.8, aparece: 27.904, portal: 28.384, magico: 28.64,
  curioso: 29.776, despreoc: 30.256, atravessa: 31.024, aparece2: 32.464, cadeira: 33.056, sala: 33.632,
  estranha: 34.672, percebe2: 35.904, estranho: 36.384, professora: 37.136, ensinando: 38.384, prova2: 40.72,
  voce5: 41.008, pergunta: 41.664, amigo: 42.608, ele: 43.024, diz: 43.296, percebe3: 44.016, teleportado: 44.784, passada: 45.968,
  vendo: 46.736, segunda: 47.504, chance: 47.712, nao: 48.512, ultima: 49.52, vez: 49.696,
  depois: 50.128, recreio: 50.512, presta: 51.216, anotacoes: 52.688,
  chega: 53.392, jogar: 54.688, videogame2: 54.864, revisa: 55.488, resolve: 57.36, questoes: 57.664,
  quando: 58.336, duvida: 58.656, estuda: 59.184, resolver: 60.976,
  faz: 61.968, todo: 62.384, dia: 62.672, prova3: 63.344, consegue: 64.08, dez: 64.72, parabens: 65.216, passou: 66.032, ano: 66.688,
};
export type Light = "day" | "golden" | "night";
export type Shot = { id: number; a: number; b: number; light: Light };
const fr = (s: number) => Math.round(s * FPS);
const B = [0, 9.45, 12.35, 18.15, 20.95, 22.8, 24.6, 26.75, 31.85, 36.95, 41.0, 46.65, 50.05, 53.3, 55.45, 58.2, 61.3, 64.0].map(fr);
const LIGHTS: Light[] = ["night", "night", "night", "golden", "day", "night", "night", "night", "day", "day", "day", "day", "day", "golden", "golden", "golden", "golden", "day"];
export const SHOTS: Shot[] = LIGHTS.map((light, i) => ({ id: i + 1, a: B[i], b: i + 1 < B.length ? B[i + 1] : TOTAL + 999, light }));
// 1 quarto: estuda, nada entra, desespero | 2 precisa de um 8 | 3 não vai conseguir, repetir, evitado
// 4 lembrança: videogame à tarde | 5 lembrança: dorme na aula | 6 lembrança: série à noite | 7 não dá pra voltar no tempo
// 8 o portal | 9 aparece na sala de aula | 10 a professora ensina | 11 pergunta a data; semana passada!
// 12 segunda chance | 13 presta atenção, anota | 14 chega em casa, passa reto pelo videogame | 15 revisa e resolve
// 16 dúvida -> estuda -> resolve | 17 todo dia | 18 tira 10, passou de ano!
export const shotAt = (f: number) => SHOTS.find((s) => f >= s.a && f < s.b) ?? SHOTS[SHOTS.length - 1];
export const FLASHES = [B[3], B[4], B[5], B[6], B[8], B[13], B[17]];

const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
const sm = (x: number) => { const u = clamp01(x); return u * u * u * (u * (6 * u - 15) + 10); };
const eo = (x: number) => 1 - (1 - clamp01(x)) ** 3;
const lerp = (a: number, b: number, u: number) => a + (b - a) * u;
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const backOut = (x: number) => { const u = clamp01(x), c1 = 2.2, c3 = c1 + 1; return 1 + c3 * (u - 1) ** 3 + c1 * (u - 1) ** 2; };
const HX = 300, CX = 1000;

// ------------------------------------------------------------------ texturas e peças
const canvasTex = (w: number, h: number, draw: (g: CanvasRenderingContext2D) => void, rep?: [number, number]) => {
  const cv = document.createElement("canvas"); cv.width = w; cv.height = h;
  draw(cv.getContext("2d")!);
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...rep); }
  return t;
};
const gmap = () => (toon("#fff") as THREE.MeshToonMaterial).gradientMap;
const toonTex = (map: THREE.Texture) => new THREE.MeshToonMaterial({ map, gradientMap: gmap() });
const mesh = (g: THREE.BufferGeometry, m: THREE.Material, pos: THREE.Vector3, opts: { cast?: boolean; recv?: boolean; noink?: boolean } = {}) => {
  const x = new THREE.Mesh(g, m);
  x.position.copy(pos);
  x.castShadow = opts.cast ?? false; x.receiveShadow = opts.recv ?? true;
  if (opts.noink) x.layers.set(NOINK);
  return x;
};
const box = (w: number, h: number, d: number) => new THREE.BoxGeometry(w, h, d);
const unlit = (map: THREE.Texture, transparent = false) => new THREE.MeshBasicMaterial({ map, transparent, toneMapped: true });
const sprite = (map: THREE.Texture, w: number, h: number) => {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map, transparent: true, depthWrite: false }));
  s.scale.set(w, h, 1); s.layers.set(NOINK); s.renderOrder = 5; s.visible = false;
  return s;
};
const INK = "#241726";
const font = (px: number, bold = true) => `${bold ? "bold " : ""}${px}px "Comic Sans MS", "Chalkboard SE", "Trebuchet MS", sans-serif`;

// paredes e chão de um cômodo de cenário (sem a parede da frente): x0..x1, fundo em z0
const room = (x0: number, x1: number, z0: number, z1: number, h: number, wall: string, floor: THREE.Material, ceil = "#f4efe6") => {
  const g = new THREE.Group(), w = x1 - x0, d = z1 - z0, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
  g.add(mesh(new THREE.PlaneGeometry(w + 8, d + 14).rotateX(-Math.PI / 2), floor, V(cx, 0, cz + 5)));
  const wm = toon(wall);
  g.add(mesh(new THREE.PlaneGeometry(w, h), wm, V(cx, h / 2, z0)));
  g.add(mesh(new THREE.PlaneGeometry(d, h).rotateY(Math.PI / 2), wm, V(x0, h / 2, cz)));
  g.add(mesh(new THREE.PlaneGeometry(d, h).rotateY(-Math.PI / 2), wm, V(x1, h / 2, cz)));
  g.add(mesh(new THREE.PlaneGeometry(w, d).rotateX(Math.PI / 2), toon(ceil), V(cx, h, cz)));
  // rodapé
  const rb = toon("#f7f3ea");
  g.add(mesh(box(w, 0.12, 0.03), rb, V(cx, 0.06, z0 + 0.015)));
  g.add(mesh(box(0.03, 0.12, d), rb, V(x0 + 0.015, 0.06, cz)));
  g.add(mesh(box(0.03, 0.12, d), rb, V(x1 - 0.015, 0.06, cz)));
  return g;
};
const planks = (base: string, line: string) => canvasTex(512, 512, (g) => {
  g.fillStyle = base; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 8; i++) {
    g.fillStyle = i % 2 ? "rgba(255,255,255,.05)" : "rgba(0,0,0,.05)"; g.fillRect(0, i * 64, 512, 64);
    g.fillStyle = line; g.fillRect(0, i * 64, 512, 4);
    const o = (i * 173) % 512; g.fillRect(o, i * 64, 4, 64); g.fillRect((o + 256) % 512, i * 64, 4, 64);
  }
}, [6, 6]);
const tiles = () => canvasTex(512, 512, (g) => {
  for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { g.fillStyle = (i + j) % 2 ? "#d9d2c3" : "#cfc6b4"; g.fillRect(i * 64, j * 64, 64, 64); }
  g.strokeStyle = "rgba(60,50,40,.35)"; g.lineWidth = 3;
  for (let i = 0; i <= 8; i++) { g.beginPath(); g.moveTo(i * 64, 0); g.lineTo(i * 64, 512); g.stroke(); g.beginPath(); g.moveTo(0, i * 64); g.lineTo(512, i * 64); g.stroke(); }
}, [10, 10]);

// céus da janela
const skyTex = (k: Light) => canvasTex(256, 256, (g) => {
  const gr = g.createLinearGradient(0, 0, 0, 256);
  if (k === "night") { gr.addColorStop(0, "#0d1640"); gr.addColorStop(1, "#2c3f86"); }
  else if (k === "golden") { gr.addColorStop(0, "#6f6aa8"); gr.addColorStop(0.6, "#ff9d6a"); gr.addColorStop(1, "#ffd28a"); }
  else { gr.addColorStop(0, "#3b7fd6"); gr.addColorStop(1, "#bcdcf6"); }
  g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
  if (k === "night") {
    g.fillStyle = "#fff8d8"; for (let i = 0; i < 40; i++) { const x = (i * 97) % 256, y = (i * 53) % 200; g.fillRect(x, y, 2 + (i % 2), 2 + (i % 2)); }
    g.beginPath(); g.arc(180, 70, 26, 0, Math.PI * 2); g.fill(); g.fillStyle = "#1a2655"; g.beginPath(); g.arc(194, 62, 24, 0, Math.PI * 2); g.fill();
    g.fillStyle = "#101a38"; for (let i = 0; i < 6; i++) { const x = i * 46, h = 40 + ((i * 37) % 50); g.fillRect(x, 256 - h, 40, h); }
    g.fillStyle = "#ffd977"; for (let i = 0; i < 14; i++) g.fillRect(((i * 41) % 230) + 6, 256 - 12 - ((i * 23) % 40), 6, 7);
  } else {
    g.fillStyle = "rgba(255,255,255,.9)";
    for (const [x, y, r] of [[60, 70, 26], [88, 62, 32], [118, 74, 22], [190, 120, 20], [212, 112, 26]]) { g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill(); }
    if (k === "golden") { g.fillStyle = "#fff0b8"; g.beginPath(); g.arc(150, 190, 30, 0, Math.PI * 2); g.fill(); }
    g.fillStyle = k === "golden" ? "#7a5a6a" : "#5f9a4c"; for (let i = 0; i < 7; i++) { g.beginPath(); g.arc(i * 42, 256, 34, 0, Math.PI * 2); g.fill(); }
  }
});
const SKYTEX: Record<Light, THREE.Texture> = { day: skyTex("day"), golden: skyTex("golden"), night: skyTex("night") };
const windowAt = (pos: THREE.Vector3, w: number, h: number, rotY = 0) => {
  const g = new THREE.Group();
  const mat = new THREE.MeshBasicMaterial({ map: SKYTEX.day });
  const glass = mesh(new THREE.PlaneGeometry(w, h), mat, V(0, 0, 0.01), { noink: true });
  g.add(glass);
  const fr = toon("#fbf8f2");
  g.add(mesh(box(w + 0.16, 0.08, 0.08), fr, V(0, h / 2 + 0.04, 0.03)), mesh(box(w + 0.24, 0.08, 0.14), fr, V(0, -h / 2 - 0.04, 0.05)));
  g.add(mesh(box(0.08, h, 0.08), fr, V(-w / 2 - 0.04, 0, 0.03)), mesh(box(0.08, h, 0.08), fr, V(w / 2 + 0.04, 0, 0.03)));
  g.add(mesh(box(0.05, h, 0.05), fr, V(0, 0, 0.04)), mesh(box(w, 0.05, 0.05), fr, V(0, 0, 0.04)));
  g.position.copy(pos); g.rotation.y = rotY;
  return { g, mat };
};

// página do livro / caderno / quadro (mesmo assunto: equação do 2º grau)
const EQS = ["x² − 5x + 6 = 0", "Δ = b² − 4ac", "x = (−b ± √Δ) / 2a"];
const bookPage = (left: boolean) => canvasTex(256, 320, (g) => {
  g.fillStyle = "#fbf7ec"; g.fillRect(0, 0, 256, 320);
  g.fillStyle = "#3a3550";
  if (left) {
    g.font = font(26); g.fillText("Equações", 24, 44);
    g.font = font(17, false); EQS.forEach((e, i) => g.fillText(e, 22, 96 + i * 56));
  } else {
    g.strokeStyle = "#b8c4dc"; g.lineWidth = 3; for (let i = 0; i < 9; i++) { g.beginPath(); g.moveTo(20, 40 + i * 30); g.lineTo(236, 40 + i * 30); g.stroke(); }
    g.fillStyle = "#c95b6b"; g.beginPath(); g.ellipse(200, 250, 30, 30, 0, 0, Math.PI * 2); g.globalAlpha = 0.25; g.fill(); g.globalAlpha = 1;
  }
});
const notebookTex = canvasTex(256, 320, (g) => {
  g.fillStyle = "#fffdf6"; g.fillRect(0, 0, 256, 320);
  g.strokeStyle = "#a9c2e8"; g.lineWidth = 2; for (let i = 0; i < 11; i++) { g.beginPath(); g.moveTo(0, 30 + i * 27); g.lineTo(256, 30 + i * 27); g.stroke(); }
  g.strokeStyle = "#e07a7a"; g.beginPath(); g.moveTo(34, 0); g.lineTo(34, 320); g.stroke();
  g.fillStyle = "#2b4fa8"; g.font = font(15, false);
  ["Δ = 25 − 24 = 1", "x = (5 ± 1) / 2", "x' = 3   x'' = 2  ✓", "", "x² − 7x + 10 = 0", "Δ = 49 − 40 = 9", "x = (7 ± 3) / 2 ✓"].forEach((s, i) => g.fillText(s, 42, 52 + i * 27));
});
const boardTex = canvasTex(1024, 384, (g) => {
  g.fillStyle = "#2e5a46"; g.fillRect(0, 0, 1024, 384);
  for (let i = 0; i < 400; i++) { g.fillStyle = `rgba(255,255,255,${0.02 + (i % 5) * 0.006})`; g.fillRect((i * 151) % 1024, (i * 89) % 384, 30, 3); }
  g.fillStyle = "#f4f1e6"; g.font = font(58);
  g.fillText(EQS[0], 60, 100); g.fillText(EQS[1], 60, 200); g.fillText(EQS[2], 60, 300);
  g.strokeStyle = "#ffd95e"; g.lineWidth = 6; g.beginPath(); g.moveTo(560, 210); g.lineTo(960, 210); g.stroke();
  g.fillStyle = "#ffd95e"; g.font = font(54); g.fillText("a=1 b=−5 c=6", 590, 180);
});
const calendarTex = canvasTex(256, 300, (g) => {
  g.fillStyle = "#ffffff"; g.fillRect(0, 0, 256, 300);
  g.fillStyle = "#d8463c"; g.fillRect(0, 0, 256, 64);
  g.fillStyle = "#ffffff"; g.font = font(40); g.textAlign = "center"; g.fillText("DEZ", 128, 48);
  g.fillStyle = "#3a3550"; g.font = font(18, false);
  for (let i = 0; i < 31; i++) { const c = i % 7, r = Math.floor(i / 7); g.fillText(String(i + 1), 26 + c * 34, 98 + r * 42); }
  g.strokeStyle = "#d8463c"; g.lineWidth = 4; g.beginPath(); g.arc(26 + 3 * 34, 98 + 1 * 42 - 6, 16, 0, Math.PI * 2); g.stroke();
  g.strokeStyle = "#3a3550"; g.lineWidth = 3; for (let i = 0; i < 9; i++) { const c = i % 7, r = Math.floor(i / 7); g.beginPath(); g.moveTo(14 + c * 34, 86 + r * 42); g.lineTo(38 + c * 34, 104 + r * 42); g.stroke(); }
});
const clockTex = canvasTex(256, 256, (g) => {
  g.fillStyle = "#fffdf6"; g.beginPath(); g.arc(128, 128, 124, 0, Math.PI * 2); g.fill();
  g.fillStyle = "#3a3550"; g.font = font(30); g.textAlign = "center"; g.textBaseline = "middle";
  for (let i = 1; i <= 12; i++) { const a = (i / 12) * Math.PI * 2; g.fillText(String(i), 128 + Math.sin(a) * 96, 128 - Math.cos(a) * 96); }
});
const testTex = canvasTex(256, 340, (g) => {
  g.fillStyle = "#ffffff"; g.fillRect(0, 0, 256, 340);
  g.fillStyle = "#3a3550"; g.font = font(20); g.fillText("PROVA", 18, 34);
  g.strokeStyle = "#c9d2e4"; g.lineWidth = 3; for (let i = 0; i < 7; i++) { g.beginPath(); g.moveTo(18, 180 + i * 22); g.lineTo(238, 180 + i * 22); g.stroke(); }
  g.fillStyle = "#2a8a3a"; g.font = font(24); for (let i = 0; i < 4; i++) g.fillText("✓", 210, 190 + i * 40);
  g.strokeStyle = "#e0322c"; g.lineWidth = 8; g.beginPath(); g.ellipse(128, 100, 74, 58, -0.08, 0, Math.PI * 2); g.stroke();
  g.fillStyle = "#e0322c"; g.font = font(92); g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("10", 128, 104);
});
const gameTex = (k: number) => canvasTex(256, 160, (g) => {
  g.fillStyle = k ? "#1b2a6b" : "#4bb3ff"; g.fillRect(0, 0, 256, 160);
  if (k === 0) {
    g.fillStyle = "#5cc04a"; g.fillRect(0, 120, 256, 40);
    g.fillStyle = "#c0743a"; for (let i = 0; i < 4; i++) g.fillRect(40 + i * 50, 70 - (i % 2) * 20, 30, 16);
    g.fillStyle = "#e0322c"; g.fillRect(70, 96, 18, 24); g.fillStyle = "#ffd23a"; g.beginPath(); g.arc(180, 50, 10, 0, Math.PI * 2); g.fill();
  } else {
    g.fillStyle = "#e86a8a"; g.beginPath(); g.arc(90, 80, 30, 0, Math.PI * 2); g.fill();
    g.fillStyle = "#ffd9a8"; g.beginPath(); g.arc(170, 76, 26, 0, Math.PI * 2); g.fill();
    g.fillStyle = "#0e1640"; g.fillRect(0, 130, 256, 30);
  }
});
// balão de pensamento com o número (o 8 que ele precisa)
const bubbleTex = (txt: string, col: string) => canvasTex(512, 512, (g) => {
  g.fillStyle = "#ffffff"; g.strokeStyle = INK; g.lineWidth = 14;
  const blob = () => { g.beginPath(); for (let i = 0; i < 9; i++) { const a = (i / 9) * Math.PI * 2; g.arc(256 + Math.cos(a) * 140, 220 + Math.sin(a) * 120, 70, a - 1.2, a + 1.2); } g.closePath(); };
  blob(); g.stroke(); blob(); g.fill();
  for (const [x, y, r] of [[120, 420, 30], [70, 480, 18]]) { g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.stroke(); g.fill(); }
  g.fillStyle = col; g.font = font(250); g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(txt, 256, 236);
  g.lineWidth = 10; g.strokeStyle = INK; g.strokeText(txt, 256, 236);
});
const symTex = (s: string, col: string) => canvasTex(256, 256, (g) => {
  g.font = font(190); g.textAlign = "center"; g.textBaseline = "middle";
  g.lineWidth = 18; g.strokeStyle = INK; g.strokeText(s, 128, 136); g.fillStyle = col; g.fillText(s, 128, 136);
});

// móveis
const desk = (w: number, d: number, h: number, top: string, legs: string, panel: boolean) => {
  const g = new THREE.Group();
  g.add(mesh(box(w, 0.05, d), toon(top), V(0, h, 0), { cast: true }));
  const lm = toon(legs);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) g.add(mesh(box(0.05, h, 0.05), lm, V(sx * (w / 2 - 0.05), h / 2, sz * (d / 2 - 0.05)), { cast: true }));
  if (panel) g.add(mesh(box(w - 0.06, h * 0.62, 0.03), toon(top), V(0, h * 0.62, d / 2 - 0.05), { cast: true }));
  return g;
};
const chair = (col: string, seat = 0.45) => {
  const g = new THREE.Group(), m = toon(col), l = toon("#3a3a46");
  g.add(mesh(box(0.44, 0.05, 0.42), m, V(0, seat, 0), { cast: true }));
  g.add(mesh(box(0.44, 0.42, 0.04), m, V(0, seat + 0.3, -0.2), { cast: true }));
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) g.add(mesh(box(0.035, seat, 0.035), l, V(sx * 0.19, seat / 2, sz * 0.18)));
  return g;
};
const bookStack = (cols: string[]) => {
  const g = new THREE.Group();
  cols.forEach((c, i) => { const b = mesh(box(0.26 - i * 0.01, 0.05, 0.19), toon(c), V(0, 0.026 + i * 0.052, 0), { cast: true }); b.rotation.y = (i % 2 ? 0.12 : -0.08); g.add(b); });
  return g;
};
const openBook = () => {
  const g = new THREE.Group();
  const L = new THREE.Group(), Rp = new THREE.Group(), flip = new THREE.Group();
  g.add(mesh(box(0.5, 0.02, 0.32), toon("#c95b4a"), V(0, 0.01, 0)));
  L.add(mesh(new THREE.PlaneGeometry(0.235, 0.3).rotateX(-Math.PI / 2), unlit(bookPage(true)), V(-0.118, 0, 0), { noink: true }));
  Rp.add(mesh(new THREE.PlaneGeometry(0.235, 0.3).rotateX(-Math.PI / 2), unlit(bookPage(false)), V(0.118, 0, 0), { noink: true }));
  L.position.y = Rp.position.y = 0.03; L.rotation.z = -0.08; Rp.rotation.z = 0.08;
  flip.add(mesh(new THREE.PlaneGeometry(0.235, 0.3).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: "#f3eedd", side: THREE.DoubleSide }), V(0.118, 0, 0), { noink: true }));
  flip.position.y = 0.035; flip.visible = false;
  g.add(L, Rp, flip);
  return { g, flip };
};
const notebook = () => {
  const g = new THREE.Group();
  g.add(mesh(box(0.25, 0.012, 0.32), toon("#3b78c9"), V(0, 0.006, 0)));
  g.add(mesh(new THREE.PlaneGeometry(0.23, 0.3).rotateX(-Math.PI / 2), unlit(notebookTex), V(0, 0.014, 0), { noink: true }));
  return g;
};
const pencil = () => {
  const g = new THREE.Group();
  const b = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.16, 6), toon("#ffcf3a")); b.position.y = -0.04;
  const tip = new THREE.Mesh(new THREE.ConeGeometry(0.008, 0.025, 6), toon("#3a3550")); tip.position.y = -0.13; tip.rotation.x = Math.PI;
  g.add(b, tip);
  return g;
};
const lamp = (col = "#e0663b") => {
  const g = new THREE.Group(), m = toon(col);
  g.add(mesh(new THREE.CylinderGeometry(0.09, 0.1, 0.03, 16), m, V(0, 0.015, 0), { cast: true }));
  const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.42, 8), m); arm.position.set(0, 0.22, 0); arm.rotation.z = 0.25; g.add(arm);
  const sh = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.15, 18, 1, true), m); sh.position.set(0.1, 0.43, 0.02); sh.rotation.z = -0.7; sh.castShadow = true; g.add(sh);
  const bulb = mesh(new THREE.SphereGeometry(0.04, 12, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color("#fff1c4").multiplyScalar(2.2), toneMapped: true }), V(0.13, 0.39, 0.02), { noink: true });
  g.add(bulb);
  return { g, bulb };
};
const plant = (s = 1) => {
  const g = new THREE.Group();
  g.add(mesh(new THREE.CylinderGeometry(0.16 * s, 0.12 * s, 0.3 * s, 14), toon("#c4663e"), V(0, 0.15 * s, 0), { cast: true }));
  for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2; const l = mesh(new THREE.SphereGeometry(0.16 * s, 10, 8), toon(i % 2 ? "#3f8f45" : "#57a84a"), V(Math.cos(a) * 0.1 * s, 0.45 * s + (i % 2) * 0.1 * s, Math.sin(a) * 0.1 * s), { cast: true }); l.scale.set(0.8, 1.4, 0.8); g.add(l); }
  return g;
};
const frame = (w: number, h: number, colA: string, colB: string) => {
  const g = new THREE.Group();
  g.add(mesh(box(w + 0.06, h + 0.06, 0.03), toon("#3a3550"), V(0, 0, 0)));
  g.add(mesh(new THREE.PlaneGeometry(w, h), unlit(canvasTex(128, 128, (c) => { c.fillStyle = colA; c.fillRect(0, 0, 128, 128); c.fillStyle = colB; c.beginPath(); c.moveTo(0, 128); c.lineTo(50, 50); c.lineTo(90, 100); c.lineTo(128, 60); c.lineTo(128, 128); c.fill(); c.fillStyle = "#fff4b8"; c.beginPath(); c.arc(96, 30, 14, 0, 7); c.fill(); })), V(0, 0, 0.02), { noink: true }));
  return g;
};

// ------------------------------------------------------------------ céu (quase nunca aparece: os cômodos têm teto)
const SKY: Record<Light, [string, string]> = { day: ["#2f73cf", "#bcd6f0"], golden: ["#6a4f8c", "#ffcf8a"], night: ["#0b1236", "#2c3f86"] };
const skyMat = new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false, fog: false,
  uniforms: { top: { value: new THREE.Color() }, hor: { value: new THREE.Color() } },
  vertexShader: "varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0);} ",
  fragmentShader: "uniform vec3 top; uniform vec3 hor; varying vec3 vP; void main(){ float u = clamp(vP.y*1.6,0.0,1.0); gl_FragColor = vec4(mix(hor, top, pow(u,0.7)),1.0);} ",
});
// portal: redemoinho em shader (emissivo, pega o bloom)
const portalMat = new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, side: THREE.DoubleSide,
  uniforms: { time: { value: 0 }, open: { value: 0 } },
  vertexShader: "varying vec2 vU; void main(){ vU = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0);} ",
  fragmentShader: `uniform float time; uniform float open; varying vec2 vU;
    void main(){ vec2 p = vU*2.0-1.0; float r = length(p); if (r > 1.0) discard;
      float a = atan(p.y, p.x); float s = sin(a*5.0 + r*14.0 - time*7.0);
      vec3 c1 = vec3(0.45,0.2,1.0), c2 = vec3(0.2,0.9,1.0), c3 = vec3(1.0,0.5,0.95);
      vec3 col = mix(c1, c2, 0.5+0.5*s); col = mix(col, c3, smoothstep(0.55,1.0,r)*0.6);
      col *= 1.0 + 1.6*smoothstep(0.75,1.0,r) + 0.9*(1.0-smoothstep(0.0,0.35,r));
      gl_FragColor = vec4(col*1.25, open*(0.92 - 0.2*r)); }`,
});

// ------------------------------------------------------------------ lugares
// quarto: fundo em z = -2.5, mesa no meio virada pra câmera, cama à direita, portal à frente-direita
const DESK = V(0, 0, -1.0), SEAT = V(0, 0, -1.62);
const PORTAL = V(1.2, 1.05, 0.2);
// sala de casa
const SOFA = V(HX + 0.1, 0, -1.6), TVP = V(HX - 1.45, 0, 0.75);
// sala de aula: carteiras em linhas (alunos olham pra -z, pro quadro)
const KID_SEAT = V(CX - 0.8, 0, 0.8), FRIEND_SEAT = V(CX + 0.2, 0, 0.8);
const FILLERS: [number, number, Partial<{ shirt: string; hat: string; hair: string; skin: string; skirt: boolean }>][] = [
  [CX - 2.4, -0.8, { shirt: "#e8b23a", hat: "bun", hair: "#5a3420" }],
  [CX + 2.4, -0.8, { shirt: "#5bb07a", hat: "hair", hair: "#1e1a20", skin: "#e8b48c" }],
  [CX + 2.4, 0.8, { shirt: "#d65c8a", hat: "curly", hair: "#2b1a14", skin: "#a8724c" }],
  [CX + 2.4, 2.4, { shirt: "#8a6ad0", hat: "hair", hair: "#a0522d" }],
  [CX + 0.8, 2.6, { shirt: "#f08a4b", hat: "bun", hair: "#1e1a20", skin: "#f1c9a0" }],
];
const TEACH = V(CX + 0.55, 0, -3.15);

// ------------------------------------------------------------------ o mundo
export class ProvaWorld {
  root = new THREE.Group();
  sky: THREE.Mesh;
  hemi = new THREE.HemisphereLight("#dcecff", "#b49a78", 1.0);
  sun = new THREE.DirectionalLight("#fff3e0", 2.6);
  lampLight = new THREE.PointLight("#ffc27a", 1.6, 0, 1);
  tvLight = new THREE.PointLight("#8fb8ff", 1.2, 0, 1);
  portalLight = new THREE.PointLight("#b47aff", 0, 0, 1);
  fog = new THREE.Fog("#bcd6f0", 40, 260);
  kid: Char; friend: Char; teacher: Char; fillers: Char[] = [];
  windows: THREE.MeshBasicMaterial[] = [];
  bedWindow: THREE.MeshBasicMaterial;
  lampBulb: THREE.Mesh;
  book: ReturnType<typeof openBook>; nb: THREE.Group; pen: THREE.Group;
  classNb: THREE.Group;
  controller: THREE.Group; popcorn: THREE.Group; backpack: THREE.Group;
  tvMat: THREE.MeshBasicMaterial; gameTexs = [gameTex(0), gameTex(1)];
  portal: THREE.Group; portalRing: THREE.Mesh; portalDisc: THREE.Mesh;
  hourHand: THREE.Group; minHand: THREE.Group;
  calPage: THREE.Group;
  syms: THREE.Sprite[] = [];
  bubble8: THREE.Sprite; qmark: THREE.Sprite; bulb: THREE.Group;
  test: THREE.Mesh;
  confetti: { m: THREE.Mesh; v: THREE.Vector3; w: THREE.Vector3 }[] = [];

  constructor() {
    const R = this.root;
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(700, 32, 16), skyMat);
    this.sky.layers.set(NOINK); this.sky.frustumCulled = false;
    R.add(this.sky, this.hemi, this.sun, this.sun.target, this.lampLight, this.tvLight, this.portalLight);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(2048, 2048);
    this.sun.shadow.bias = -0.0003; this.sun.shadow.normalBias = 0.02;

    // ============ QUARTO (origem) ============
    R.add(room(-3.2, 3.2, -2.5, 2.5, 3.0, "#a9c9e6", toonTex(planks("#c99a64", "#8a6238"))));
    const bw = windowAt(V(-1.25, 1.85, -2.48), 1.0, 0.9); R.add(bw.g); this.bedWindow = bw.mat;
    // cortinas
    for (const s of [-1, 1]) R.add(mesh(box(0.3, 1.25, 0.05), toon("#e8735a"), V(-1.25 + s * 0.68, 1.85, -2.42), { cast: true }));
    const d = desk(1.5, 0.72, 0.74, "#e9d6b0", "#9a7b5a", true); d.position.copy(DESK); R.add(d);
    const ch = chair("#3e8fd1"); ch.position.copy(SEAT).add(V(0, 0, -0.1)); ch.rotation.y = 0; R.add(ch);
    const lp = lamp(); lp.g.position.set(-0.6, 0.765, -1.15); R.add(lp.g); this.lampBulb = lp.bulb;
    this.lampLight.position.set(-0.45, 1.25, -1.0);
    this.book = openBook(); this.book.g.position.set(-0.02, 0.765, -0.88); R.add(this.book.g);
    this.nb = notebook(); this.nb.position.set(0.36, 0.765, -0.86); this.nb.rotation.y = -0.15; R.add(this.nb);
    const bs = bookStack(["#3b78c9", "#e0663b", "#5bb07a", "#f2c14e"]); bs.position.set(0.6, 0.765, -1.18); R.add(bs);
    this.pen = pencil(); R.add(this.pen);
    // relógio na parede (10 horas)
    const clk = new THREE.Group(); clk.position.set(0.85, 2.35, -2.46); R.add(clk);
    clk.add(mesh(new THREE.CylinderGeometry(0.27, 0.27, 0.05, 32).rotateX(Math.PI / 2), toon("#3a3550"), V(0, 0, 0)));
    clk.add(mesh(new THREE.CircleGeometry(0.24, 32), unlit(clockTex), V(0, 0, 0.03), { noink: true }));
    this.hourHand = new THREE.Group(); this.minHand = new THREE.Group();
    this.hourHand.add(mesh(box(0.025, 0.13, 0.01), new THREE.MeshBasicMaterial({ color: "#241726" }), V(0, 0.055, 0), { noink: true }));
    this.minHand.add(mesh(box(0.016, 0.19, 0.01), new THREE.MeshBasicMaterial({ color: "#241726" }), V(0, 0.085, 0), { noink: true }));
    this.hourHand.position.z = 0.04; this.minHand.position.z = 0.045; clk.add(this.hourHand, this.minHand);
    // calendário de dezembro
    const cal = new THREE.Group(); cal.position.set(-2.35, 1.75, -2.47); R.add(cal);
    cal.add(mesh(new THREE.PlaneGeometry(0.5, 0.58), unlit(calendarTex), V(0, 0, 0), { noink: true }));
    this.calPage = new THREE.Group(); this.calPage.position.set(0, 0.29, 0.01);
    this.calPage.add(mesh(new THREE.PlaneGeometry(0.5, 0.58), new THREE.MeshBasicMaterial({ map: calendarTex, side: THREE.DoubleSide }), V(0, -0.29, 0), { noink: true }));
    this.calPage.visible = false; cal.add(this.calPage);
    // cama
    const bed = new THREE.Group(); bed.position.set(2.35, 0, -1.4); R.add(bed);
    bed.add(mesh(box(1.2, 0.35, 2.1), toon("#8a6238"), V(0, 0.18, 0), { cast: true }));
    bed.add(mesh(box(1.18, 0.18, 2.0), toon("#f4f1ea"), V(0, 0.44, 0.02), { cast: true }));
    bed.add(mesh(box(1.22, 0.12, 1.3), toon("#5b7fd6"), V(0, 0.55, 0.38), { cast: true }));
    bed.add(mesh(box(0.7, 0.14, 0.38), toon("#ffffff"), V(0, 0.6, -0.78), { cast: true }));
    bed.add(mesh(box(1.2, 0.85, 0.08), toon("#8a6238"), V(0, 0.45, -1.06), { cast: true }));
    // estante e pôster
    const sh = new THREE.Group(); sh.position.set(1.95, 1.75, -2.4); R.add(sh);
    for (let i = 0; i < 2; i++) { sh.add(mesh(box(1.0, 0.04, 0.24), toon("#9a7b5a"), V(0, i * 0.42, 0), { cast: true })); for (let k = 0; k < 6; k++) sh.add(mesh(box(0.08, 0.3, 0.2), toon(["#e0663b", "#3b78c9", "#f2c14e", "#5bb07a", "#8a6ad0", "#d65c8a"][(k + i) % 6]), V(-0.38 + k * 0.12, i * 0.42 + 0.17, 0), { cast: true })); }
    const pst = frame(0.55, 0.75, "#ffcf4a", "#e0663b"); pst.position.set(-2.55, 1.9, -1.0); pst.rotation.y = Math.PI / 2; R.add(pst);
    const pl = plant(1.1); pl.position.set(-2.6, 0, -2.0); R.add(pl);
    // portal
    this.portal = new THREE.Group(); this.portal.position.copy(PORTAL); this.portal.rotation.y = -1.0; R.add(this.portal);
    this.portalDisc = mesh(new THREE.CircleGeometry(0.72, 64), portalMat, V(0, 0, 0), { noink: true }); this.portalDisc.renderOrder = 3;
    this.portalRing = mesh(new THREE.TorusGeometry(0.74, 0.05, 12, 64), new THREE.MeshBasicMaterial({ color: new THREE.Color("#e6c2ff").multiplyScalar(2.4) }), V(0, 0, 0), { noink: true });
    this.portal.add(this.portalDisc, this.portalRing);
    this.portalLight.position.copy(PORTAL).add(V(-0.5, 0, 0.4));

    // ============ SALA DE CASA (x + 300) ============
    R.add(room(HX - 3, HX + 3, -2.5, 2.5, 3.0, "#f1d9a8", toonTex(planks("#b98656", "#7a5230"))));
    const lw = windowAt(V(HX + 1.6, 1.75, -2.48), 1.2, 1.0); R.add(lw.g); this.windows.push(lw.mat);
    const sofa = new THREE.Group(); sofa.position.copy(SOFA); R.add(sofa);
    const sm1 = toon("#5c6fc4");
    sofa.add(mesh(box(2.2, 0.42, 0.85), sm1, V(0, 0.21, 0), { cast: true }));
    sofa.add(mesh(box(2.2, 0.55, 0.22), sm1, V(0, 0.65, -0.36), { cast: true }));
    for (const s of [-1, 1]) sofa.add(mesh(box(0.22, 0.62, 0.85), sm1, V(s * 1.0, 0.31, 0), { cast: true }));
    for (const s of [-0.5, 0.5]) sofa.add(mesh(box(0.86, 0.12, 0.6), toon("#7486d8"), V(s, 0.47, 0.06), { cast: true }));
    sofa.add(mesh(box(0.34, 0.3, 0.12), toon("#f2c14e"), V(-0.72, 0.65, -0.18), { cast: true }));
    const tv = new THREE.Group(); tv.position.copy(TVP); tv.rotation.y = Math.atan2(SOFA.x - TVP.x, SOFA.z - TVP.z); R.add(tv);
    tv.add(mesh(box(1.3, 0.5, 0.42), toon("#7a5230"), V(0, 0.25, 0), { cast: true }));
    tv.add(mesh(box(1.12, 0.68, 0.06), toon("#1d1a22"), V(0, 0.9, 0), { cast: true }));
    this.tvMat = new THREE.MeshBasicMaterial({ map: this.gameTexs[0] });
    tv.add(mesh(new THREE.PlaneGeometry(1.04, 0.6), this.tvMat, V(0, 0.9, 0.035), { noink: true }));
    tv.add(mesh(box(0.3, 0.06, 0.2), toon("#2a2730"), V(0.3, 0.53, 0.05), { cast: true }));
    this.tvLight.position.copy(TVP).add(V(0.6, 1.0, -0.8));
    R.add(mesh(new THREE.PlaneGeometry(3.0, 1.9).rotateX(-Math.PI / 2), toon("#d85a4a"), V(HX - 0.4, 0.006, -0.5)));
    const pl2 = plant(1.3); pl2.position.set(HX + 2.5, 0, -2.0); R.add(pl2);
    const fr1 = frame(0.7, 0.5, "#8ad0f0", "#4f9a3c"); fr1.position.set(HX - 0.4, 1.95, -2.46); R.add(fr1);
    const fr2 = frame(0.45, 0.6, "#f6c3a0", "#d65c8a"); fr2.position.set(HX - 1.5, 1.85, -2.46); R.add(fr2);
    const fl = lamp("#f2c14e"); fl.g.scale.setScalar(3); fl.g.position.set(HX + 1.6, 0, -2.2); R.add(fl.g);
    this.controller = new THREE.Group();
    this.controller.add(mesh(box(0.16, 0.035, 0.09), toon("#2a2730"), V(0, 0, 0), { cast: true }));
    for (const s of [-1, 1]) this.controller.add(mesh(new THREE.SphereGeometry(0.035, 10, 8), toon("#2a2730"), V(s * 0.07, -0.01, 0.02)));
    this.controller.add(mesh(new THREE.SphereGeometry(0.012, 8, 6), toon("#e0322c"), V(0.04, 0.02, 0)), mesh(new THREE.SphereGeometry(0.012, 8, 6), toon("#3bb34a"), V(0.06, 0.02, -0.015)));
    R.add(this.controller);
    this.popcorn = new THREE.Group();
    this.popcorn.add(mesh(new THREE.CylinderGeometry(0.13, 0.09, 0.16, 16, 1, true), toon("#e0322c"), V(0, 0, 0)));
    for (let i = 0; i < 9; i++) this.popcorn.add(mesh(new THREE.SphereGeometry(0.04, 8, 6), toon("#fff4d0"), V(Math.cos(i) * 0.07, 0.08 + (i % 3) * 0.02, Math.sin(i * 1.7) * 0.07)));
    R.add(this.popcorn);

    // ============ SALA DE AULA (x + 1000) ============
    R.add(room(CX - 4.5, CX + 4.5, -4, 4, 3.3, "#f2e6c4", toonTex(tiles()), "#fbf7ee"));
    R.add(mesh(box(9, 1.0, 0.02), toon("#9fc6a8"), V(CX, 0.5, -3.99)));
    const board = new THREE.Group(); board.position.set(CX, 1.75, -3.97); R.add(board);
    board.add(mesh(box(3.9, 1.5, 0.06), toon("#8a6238"), V(0, 0, 0)));
    board.add(mesh(new THREE.PlaneGeometry(3.7, 1.35), unlit(boardTex), V(0, 0, 0.035), { noink: true }));
    board.add(mesh(box(3.7, 0.05, 0.1), toon("#8a6238"), V(0, -0.72, 0.06)));
    for (const z of [-2.2, 0.2, 2.6]) { const w = windowAt(V(CX + 4.47, 1.8, z), 1.5, 1.2, -Math.PI / 2); R.add(w.g); this.windows.push(w.mat); }
    const tdesk = desk(1.5, 0.7, 0.78, "#a9744a", "#6b4a32", true); tdesk.position.set(CX + 2.0, 0, -2.75); R.add(tdesk);
    const ap = bookStack(["#e0322c", "#3b78c9"]); ap.position.set(CX + 2.3, 0.805, -2.75); R.add(ap);
    const apple = mesh(new THREE.SphereGeometry(0.06, 14, 10), toon("#e0322c"), V(CX + 1.7, 0.86, -2.7), { cast: true }); R.add(apple);
    const door = new THREE.Group(); door.position.set(CX - 4.47, 0, -2.4); door.rotation.y = Math.PI / 2; R.add(door);
    door.add(mesh(box(1.0, 2.15, 0.06), toon("#a9744a"), V(0, 1.075, 0)), mesh(new THREE.SphereGeometry(0.04, 10, 8), toon("#f2c14e"), V(0.38, 1.05, 0.05)));
    const cal2 = mesh(new THREE.PlaneGeometry(0.5, 0.58), unlit(calendarTex), V(CX - 2.6, 1.85, -3.97), { noink: true }); R.add(cal2);
    const clk2 = clk.clone(); clk2.position.set(CX + 2.6, 2.75, -3.95); clk2.scale.setScalar(0.8); R.add(clk2);
    for (const [x, c1, c2] of [[CX - 1.8, "#ffd2a0", "#e0663b"], [CX + 0.6, "#bfe3ff", "#3b78c9"]] as [number, string, string][]) { const p = frame(0.7, 0.5, c1, c2); p.position.set(x, 1.9, 3.97); p.rotation.y = Math.PI; R.add(p); }
    const shelf = new THREE.Group(); shelf.position.set(CX - 2.4, 0, 3.75); R.add(shelf);
    shelf.add(mesh(box(1.8, 1.2, 0.4), toon("#9a7b5a"), V(0, 0.6, 0), { cast: true }));
    const pl3 = plant(1.2); pl3.position.set(CX + 3.9, 0, 3.5); R.add(pl3);
    // carteiras
    const seats: THREE.Vector3[] = [KID_SEAT, FRIEND_SEAT, ...FILLERS.map(([x, z]) => V(x, 0, z))];
    for (const s of seats) {
      const dk = desk(0.75, 0.5, 0.7, "#e2c08a", "#4a4f5c", true); dk.position.set(s.x, 0, s.z - 0.5); dk.rotation.y = Math.PI; R.add(dk);
      const c = chair("#4a8ad0"); c.position.set(s.x, 0, s.z + 0.08); c.rotation.y = Math.PI; R.add(c);
    }
    this.classNb = notebook(); this.classNb.position.set(KID_SEAT.x, 0.725, KID_SEAT.z - 0.47); this.classNb.rotation.y = Math.PI; R.add(this.classNb);
    const nb2 = notebook(); nb2.position.set(FRIEND_SEAT.x, 0.725, FRIEND_SEAT.z - 0.47); nb2.rotation.y = Math.PI + 0.2; R.add(nb2);

    // ============ BONECOS ============
    this.kid = new Char({ shirt: "#e8743c", hat: "hair", hair: "#3a2418", scale: 0.82 });
    this.friend = new Char({ shirt: "#3e8fd1", hat: "curly", hair: "#1e1410", skin: "#b07a52", scale: 0.82 });
    this.teacher = new Char({ shirt: "#7b5ea7", skirt: true, hat: "bun", hair: "#6b3a22", skin: "#f3cfae", scale: 1.0, collar: true });
    R.add(this.kid.root, this.friend.root, this.teacher.root);
    const noSelfShadow = (c: Char) => c.head.traverse((o) => { o.receiveShadow = false; });
    for (const [, , lk] of FILLERS) { const c = new Char({ shirt: lk.shirt!, hat: (lk.hat ?? "hair") as never, hair: lk.hair, skin: lk.skin, scale: 0.8 }); this.fillers.push(c); R.add(c.root); }
    for (const c of [this.kid, this.friend, this.teacher, ...this.fillers]) noSelfShadow(c);
    this.backpack = new THREE.Group();
    this.backpack.add(mesh(box(0.36, 0.42, 0.18), toon("#2f7a5a"), V(0, 0, 0), { cast: true }), mesh(box(0.28, 0.16, 0.06), toon("#3d9a72"), V(0, -0.08, -0.11)));
    this.backpack.position.set(0, 0.95, -0.24); this.kid.hips.add(this.backpack);

    // ============ EFEITOS ============
    const SY: [string, string][] = [["+", "#ffd23a"], ["÷", "#5fd1ff"], ["x²", "#ff7a9a"], ["π", "#9dff7a"], ["√", "#ffb35c"], ["=", "#c79bff"]];
    for (const [s, c] of SY) { const sp = sprite(symTex(s, c), 0.32, 0.32); this.syms.push(sp); R.add(sp); }
    this.bubble8 = sprite(bubbleTex("8", "#e0322c"), 0.75, 0.75); R.add(this.bubble8);
    this.qmark = sprite(symTex("?", "#ffd23a"), 0.36, 0.36); R.add(this.qmark);
    this.bulb = new THREE.Group();
    this.bulb.add(mesh(new THREE.SphereGeometry(0.11, 16, 12), new THREE.MeshBasicMaterial({ color: new THREE.Color("#fff07a").multiplyScalar(2.0) }), V(0, 0.06, 0), { noink: true }));
    this.bulb.add(mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.08, 12), toon("#9aa0aa"), V(0, -0.07, 0)));
    this.bulb.visible = false; R.add(this.bulb);
    this.test = mesh(new THREE.PlaneGeometry(0.3, 0.4), new THREE.MeshBasicMaterial({ map: testTex, side: THREE.DoubleSide }), V(0, 0, 0), { noink: true });
    this.test.visible = false; R.add(this.test);
    const cc = ["#e0322c", "#ffd23a", "#3b78c9", "#5bb07a", "#d65c8a", "#8a6ad0", "#ff8a3a"];
    for (let i = 0; i < 70; i++) {
      const m = mesh(new THREE.PlaneGeometry(0.05, 0.08), new THREE.MeshBasicMaterial({ color: cc[i % cc.length], side: THREE.DoubleSide }), V(0, 0, 0), { noink: true });
      const a = (i * 2.399) % (Math.PI * 2), sp = 1.2 + ((i * 37) % 10) / 10;
      this.confetti.push({ m, v: V(Math.cos(a) * 0.9 * sp, 3.2 + ((i * 13) % 10) / 6, Math.sin(a) * 0.6 * sp), w: V(3 + (i % 5), 2 + (i % 3), 4 - (i % 4)) });
      m.visible = false; R.add(m);
    }
  }

  update(f: number, cam: THREE.PerspectiveCamera, scene: THREE.Scene): THREE.Vector3 {
    const t = f / FPS, s = shotAt(f), id = s.id;
    const c = camAt(f);
    cam.position.copy(c.pos); cam.up.set(0, 1, 0); cam.lookAt(c.look); cam.rotateZ(c.roll);
    cam.fov = c.fov; cam.near = 0.1; cam.far = 1500; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    cam.layers.enable(NOINK);
    // luz
    const L = s.light, night = L === "night", golden = L === "golden";
    const [top, hor] = SKY[L];
    (skyMat.uniforms.top.value as THREE.Color).set(top); (skyMat.uniforms.hor.value as THREE.Color).set(hor);
    this.sky.position.copy(cam.position);
    this.hemi.color.set(night ? "#8c9ad8" : golden ? "#ffd9b0" : "#e4efff");
    this.hemi.groundColor.set(night ? "#4a3a58" : golden ? "#8a6a7a" : "#c8b090");
    this.hemi.intensity = night ? 0.62 : golden ? 1.0 : 1.2;
    this.sun.color.set(night ? "#8ea6ff" : golden ? "#ffb36b" : "#fff3e0");
    this.sun.intensity = night ? 0.55 : golden ? 2.2 : 2.0;
    const focus = c.look.clone();
    const sunDir = golden ? V(-0.5, 0.55, 0.65).normalize() : night ? V(-0.4, 0.8, 0.45).normalize() : V(0.45, 0.85, 0.35).normalize();
    this.sun.position.copy(focus).addScaledVector(sunDir, 60); this.sun.target.position.copy(focus);
    const sc = this.sun.shadow.camera; const Rr = 8;
    sc.left = -Rr; sc.right = Rr; sc.top = Rr; sc.bottom = -Rr; sc.near = 10; sc.far = 140; sc.updateProjectionMatrix();
    this.fog.color.set(hor); this.fog.near = 60; this.fog.far = 400;
    scene.fog = this.fog; scene.background = null;
    const winSky = (id === 17) ? (["day", "golden", "night"] as Light[])[Math.floor((t - B[16] / FPS) / 0.42) % 3] : L;
    this.bedWindow.map = SKYTEX[winSky]; this.windows.forEach((m) => (m.map = SKYTEX[L]));
    const bedroom = id <= 3 || id === 7 || id === 8 || (id >= 15 && id <= 17);
    const lampOn = bedroom && (night || (id === 17 && winSky === "night"));
    this.lampLight.intensity = lampOn ? 1.7 : 0;
    (this.lampBulb.material as THREE.MeshBasicMaterial).color.set(lampOn ? new THREE.Color("#fff1c4").multiplyScalar(2.2) : new THREE.Color("#d8d0b8"));
    const livingRoom = id === 4 || id === 6 || id === 14;
    this.tvLight.intensity = id === 4 || id === 6 ? (id === 6 ? 1.6 : 0.8) * (1 + Math.sin(t * 13) * 0.15 + Math.sin(t * 29) * 0.1) : 0;
    this.tvLight.color.set(id === 6 ? "#7fa6ff" : "#bfe0ff");
    this.tvMat.map = id === 6 ? this.gameTexs[1] : this.gameTexs[0];
    this.tvMat.color.set(id === 14 ? "#202028" : "#ffffff");
    if (id === 6) { this.hemi.intensity = 0.45; this.sun.intensity = 0.35; }

    const blink = (i: number) => { const k = (Math.round(f) + i * 37) % 71; return k === 0 || k === 3 ? 0.5 : k === 1 || k === 2 ? 1 : 0; };
    const back = (x: number) => { const u = clamp01(x), c1 = 1.9, c3 = c1 + 1; return 1 + c3 * (u - 1) ** 3 + c1 * (u - 1) ** 2; };
    const gest = (t0: number, d = 0.32) => (t < t0 - 0.14 ? 0 : t < t0 ? -0.22 * sm((t - (t0 - 0.14)) / 0.14) : back((t - t0) / d));
    const flap = (a: number, b: number) => (t >= a && t < b ? Math.abs(Math.sin(t * 17)) : 0);
    const win = (a: number, b: number, e = 0.25) => clamp01((t - a) / e) * (1 - clamp01((t - b) / e));
    const popS = (o: THREE.Object3D, t0: number, base: number, d = 0.3, t1 = 1e9) => {
      const k = t < t0 ? 0 : backOut((t - t0) / d) * (1 - clamp01((t - t1) / 0.2));
      o.visible = k > 0.001; o.scale.setScalar(Math.max(0.001, k) * base);
    };

    const K = this.kid, F = this.friend, P = this.teacher;
    const all = [K, F, P, ...this.fillers];
    for (const ch of all) { ch.root.rotation.set(0, 0, 0); ch.root.position.set(0, 0, 0); ch.root.visible = false; ch.head.rotation.y = 0; ch.root.scale.setScalar(ch.look.scale ?? 1); }
    this.backpack.visible = false;
    this.syms.forEach((sp) => (sp.visible = false));
    this.bubble8.visible = this.qmark.visible = this.bulb.visible = this.test.visible = false;
    this.controller.visible = this.popcorn.visible = false; this.pen.visible = false;
    this.calPage.visible = false; this.book.flip.visible = false;
    this.confetti.forEach((cf) => (cf.m.visible = false));
    portalMat.uniforms.time.value = t; portalMat.uniforms.open.value = 0; this.portal.visible = false; this.portalLight.intensity = 0;
    // relógio: 10 h (gira no "todo dia")
    let hrs = 10 + (t > 24 ? 0.05 : 0);
    if (id === 17) hrs = 10 + (t - B[16] / FPS) * 9;
    this.minHand.rotation.z = -((hrs % 1) * Math.PI * 2); this.hourHand.rotation.z = -((hrs % 12) / 12) * Math.PI * 2;

    // ---- sentar: depois do pose, dobra as pernas
    const sit = (ch: Char, seat: THREE.Vector3, rotY: number, seatH = 0.47) => {
      const k = ch.look.scale ?? 1;
      ch.root.position.set(seat.x, seatH - 0.6 * k, seat.z); ch.root.rotation.y = rotY;
      ch.legL.root.rotation.x = -1.5; ch.legR.root.rotation.x = -1.5; ch.legL.mid.rotation.x = 1.5; ch.legR.mid.rotation.x = 1.5;
    };
    const handW = (ch: Char, right = true) => { ch.root.updateMatrixWorld(true); return (right ? ch.armR : ch.armL).tip.getWorldPosition(new THREE.Vector3()); };
    const headW = (ch: Char) => { ch.root.updateMatrixWorld(true); return ch.head.getWorldPosition(new THREE.Vector3()); };
    const writing = (amp = 1) => ({ fwdR: 1.0 + Math.sin(t * 9) * 0.04 * amp, elbowR: 1.15 + Math.sin(t * 13) * 0.08 * amp, armR: 0.02, fwdL: 0.95, elbowL: 1.3, armL: 0.0 });
    const holdPen = (ch: Char) => { const h = handW(ch); this.pen.visible = true; this.pen.position.copy(h).add(V(0, 0.06, 0)); this.pen.rotation.set(0.5, 0, -0.3); };

    // ---- os colegas e a professora na sala de aula
    const inClass = id === 5 || (id >= 9 && id <= 13) || id === 18;
    if (inClass) {
      this.fillers.forEach((ch, i) => {
        ch.root.visible = true;
        const [x, z] = FILLERS[i];
        const cheer = id === 18 && t > T.parabens - 0.1;
        ch.pose({ t: t + i, face: cheer ? "cheer" : id === 5 ? (i % 2 ? "neutral" : "smile") : "smile", blink: blink(i + 5), ...(cheer ? { armL: 0.6 + Math.abs(Math.sin(t * 8 + i)) * 1.4, armR: 0.6 + Math.abs(Math.sin(t * 8 + i + 1)) * 1.4, elbowL: 0.3, elbowR: 0.3 } : writing(0.6)), nod: cheer ? -0.1 : 0.25 });
        sit(ch, V(x, 0, z), Math.PI + (cheer ? Math.sin(i) * 0.6 : 0));
      });
      P.root.visible = true;
    }

    if (id <= 3) {
      // ======== quarto, 10 da noite: estuda, nada entra, desespero; precisa de um 8; não vai conseguir
      K.root.visible = true;
      let p: Pose = { t, face: "neutral", blink: blink(1), fwdL: 0.95, elbowL: 1.25, fwdR: 0.95, elbowR: 1.25, armL: 0.05, armR: 0.05, nod: 0.35 };
      if (id === 1) {
        const scratch = t > T.tenta - 0.1 && t < T.nada - 0.2;
        const panic = t >= T.desespero - 0.15;
        const bounce = t >= T.nada - 0.1 && t < T.desespero - 0.15;
        p = { ...p, face: panic ? "shock" : bounce ? "worried" : scratch ? "think" : "neutral" };
        // "é amanhã!" (3,98–4,53 s): rosto angustiado
        if (t >= T.amanha - 0.15 && t < T.amanha + 0.42) p = { ...p, face: "worried" };
        if (scratch) Object.assign(p, { fwdR: 2.3, armR: 0.5, elbowR: 2.0 + Math.sin(t * 20) * 0.15, tilt: 0.12 });
        if (bounce) Object.assign(p, { nod: 0.1 + Math.sin(t * 9) * 0.05, tilt: Math.sin(t * 7) * 0.08 });
        if (panic) { const g = gest(T.desespero - 0.1, 0.25); Object.assign(p, { fwdL: 2.2 * g, fwdR: 2.2 * g, armL: 0.6 * g, armR: 0.6 * g, elbowL: 1.95 * g, elbowR: 1.95 * g, nod: -0.05, lean: -0.05 + Math.sin(t * 18) * 0.02, tilt: Math.sin(t * 9) * 0.1 }); }
        // símbolos de matemática saem do livro, batem na cabeça e quicam pra longe
        if (bounce || (t > T.nada - 0.4 && t < T.desespero + 0.6)) {
          K.pose(p); sit(K, SEAT, 0);
          const hd = headW(K);
          this.syms.forEach((sp, i) => {
            const t0 = T.nada - 0.35 + i * 0.27, u = (t - t0) / 0.38;
            if (u < 0 || u > 2.6) return;
            sp.visible = true;
            const start = V(-0.05 + (i % 3) * 0.06, 0.82, -0.9), hit = hd.clone().add(V((i % 2 ? 0.12 : -0.12), 0.08, 0.2));
            if (u <= 1) sp.position.copy(start).lerp(hit, eo(u)).add(V(0, Math.sin(u * Math.PI) * 0.15, 0));
            else { const k = u - 1; sp.position.copy(hit).add(V((i % 2 ? 1 : -1) * k * 0.55, 0.45 * k - 0.6 * k * k, 0.35 * k)); }
            const sc = 0.32 * (u > 1 ? 1 - (u - 1) / 1.6 * 0.5 : 0.6 + 0.4 * u);
            sp.scale.set(sc, sc, 1); (sp.material as THREE.SpriteMaterial).rotation = u > 1 ? (u - 1) * 6 * (i % 2 ? 1 : -1) : 0;
            if (Math.abs(u - 1) < 0.07) K.root.rotation.z = (i % 2 ? -0.06 : 0.06);
          });
        }
      } else if (id === 2) {
        // final de ano (calendário) e precisa de um 8: o balão aparece em cima da cabeça
        const look8 = t > T.oito - 0.2;
        p = { ...p, face: look8 ? "worried" : "sad", nod: look8 ? -0.25 : 0.15, fwdR: 1.2, elbowR: 1.9, armR: 0.25, tilt: 0.1 };
        K.pose(p); sit(K, SEAT, 0);
        K.head.rotation.y = t < T.oito - 0.4 ? -0.35 : 0;
        const hd = headW(K);
        popS(this.bubble8, T.oito - 0.12, 0.75);
        this.bubble8.position.copy(hd).add(V(0.38, 0.55, 0));
        this.bubble8.position.y += Math.sin(t * 3) * 0.02;
      } else {
        // não vai conseguir... repetir de ano! ... como poderia ter evitado?
        const down = t < T.repetir - 0.15;
        const shock = t >= T.repetir - 0.15 && t < T.repetir + 1.6;
        const think = t >= T.repetir + 1.6;
        if (down) Object.assign(p, { face: "sad", lean: -0.42 * sm((t - B[2] / FPS) / 0.6), nod: 0.45, fwdL: 1.25, fwdR: 1.25, elbowL: 1.75, elbowR: 1.75, armL: 0.2, armR: 0.2 });
        if (shock) { const g = gest(T.repetir - 0.1, 0.22); Object.assign(p, { face: "shock", lean: 0.08, nod: -0.15, hop: 0.05 * Math.max(0, Math.sin((t - T.repetir) * 10)) * (t < T.repetir + 0.4 ? 1 : 0), fwdL: 0.6 + g * 0.6, fwdR: 0.6 + g * 0.6, armL: 0.3 + g * 0.5, armR: 0.3 + g * 0.5, elbowL: 0.6, elbowR: 0.6 }); }
        if (think) Object.assign(p, { face: "think", fwdR: 1.6, elbowR: 2.3, armR: 0.25, nod: -0.12, tilt: -0.12, fwdL: 1.0, elbowL: 1.5 });
        K.pose(p); sit(K, SEAT, 0);
        if (think) K.head.rotation.y = 0.25 + Math.sin(t * 0.9) * 0.08;
      }
      if (id !== 1 || t < T.nada - 0.4 || t > T.desespero + 0.6) { if (id === 1) { K.pose(p); sit(K, SEAT, 0); } }
      if (id === 1 && t < T.tenta - 0.1) holdPen(K);
    } else if (id === 4) {
      // lembrança: as tardes jogando videogame
      K.root.visible = true;
      const mash = Math.sin(t * 24) * 0.05;
      K.pose({ t, face: "grin", blink: blink(1), fwdL: 1.05 + mash, fwdR: 1.05 - mash, elbowL: 1.3, elbowR: 1.3, armL: -0.12, armR: -0.12, lean: -0.15 + Math.sin(t * 3) * 0.05, nod: 0.05, tilt: Math.sin(t * 4) * 0.1 });
      sit(K, SOFA.clone().add(V(0.15, 0, 0.1)), Math.atan2(TVP.x - SOFA.x, TVP.z - SOFA.z) * 0.7, 0.53);
      const a = handW(K, true), b = handW(K, false);
      this.controller.visible = true; this.controller.position.copy(a).lerp(b, 0.5).add(V(0, 0.02, 0)); this.controller.rotation.set(0.3, K.root.rotation.y, 0);
    } else if (id === 5) {
      // lembrança: dormindo na aula enquanto a professora explica
      K.root.visible = true;
      K.pose({ t, face: "sleep", blink: 0, lean: -0.45, nod: 0.5, tilt: 0.25, fwdL: 1.25, fwdR: 1.25, elbowL: 1.8, elbowR: 1.8, armL: 0.2, armR: 0.2 });
      sit(K, KID_SEAT, Math.PI);
      K.hips.position.y += Math.sin(t * 2.2) * 0.008;
      F.root.visible = true; F.pose({ t, face: "neutral", blink: blink(3), ...writing(), nod: 0.3 }); sit(F, FRIEND_SEAT, Math.PI);
      P.root.position.copy(TEACH); P.root.rotation.y = -0.35;
      P.pose({ t, face: "talk", mouth: flap(B[4] / FPS, B[5] / FPS), blink: blink(4), fwdR: 1.7 + Math.sin(t * 3) * 0.1, armR: 0.5, elbowR: 0.2 });
    } else if (id === 6) {
      // lembrança: as noites vendo série
      K.root.visible = true;
      const eat = (t * 1.6) % 1 < 0.35;
      K.pose({ t, face: eat ? "talk" : "smile", mouth: eat ? Math.abs(Math.sin(t * 14)) : 0, blink: blink(2), lean: 0.22, fwdL: 0.75, elbowL: 1.4, armL: 0.1, fwdR: eat ? 1.7 : 0.8, elbowR: eat ? 2.2 : 1.2, armR: 0.15, nod: -0.05 });
      sit(K, SOFA.clone().add(V(0.15, 0, 0.1)), Math.atan2(TVP.x - SOFA.x, TVP.z - SOFA.z) * 0.7, 0.53);
      const b = handW(K, false);
      this.popcorn.visible = true; this.popcorn.position.copy(b).add(V(0.02, 0.06, 0.04));
    } else if (id === 7 || id === 8) {
      // não dá pra voltar no tempo... então aparece um portal mágico, ele vai lá ver e atravessa
      K.root.visible = true;
      const home = V(-0.35, 0, 0.35);
      if (id === 7) {
        const lookClock = t > T.voltar - 0.3;
        K.root.position.copy(home); K.root.rotation.y = lookClock ? -0.5 * sm((t - T.voltar + 0.3) / 0.4) + 0.0 : 0.2;
        K.pose({ t, face: "sad", blink: blink(1), nod: lookClock ? -0.35 : 0.35, armL: 0.08, armR: 0.08, elbowL: 0.15, elbowR: 0.15, lean: -0.05 });
        if (lookClock) K.head.rotation.y = -0.9;
      } else {
        const tp = T.aparece - 0.25;
        const open = clamp01((t - tp) / 0.55);
        this.portal.visible = open > 0; portalMat.uniforms.open.value = sm(open);
        const ps = backOut(open) * (1 + Math.sin(t * 5) * 0.02);
        this.portal.scale.setScalar(Math.max(0.001, ps));
        this.portal.rotation.z = t * 0.6;
        this.portalLight.intensity = 1.1 * sm(open) * (1 + Math.sin(t * 9) * 0.1);
        // ele vira, se assusta, fica curioso, anda até o portal e é puxado
        const walk0 = T.despreoc - 0.1, walk1 = T.atravessa + 0.1, gone = T.atravessa + 0.75;
        const turn = sm((t - tp) / 0.35);
        const toP = PORTAL.clone().setY(0);
        const stop = toP.clone().add(V(-0.75, 0, 0.12));
        const u = sm((t - walk0) / (walk1 - walk0));
        const pos = home.clone().lerp(stop, u);
        const suck = clamp01((t - walk1) / (gone - walk1));
        pos.lerp(toP.clone().add(V(0.05, 0.35, 0)), eo(suck));
        K.root.position.copy(pos);
        K.root.rotation.y = lerp(0.1, 1.25, turn) + suck * 6;
        const k = (K.look.scale ?? 1) * (1 - 0.9 * eo(suck));
        K.root.scale.set(k * (1 - suck * 0.3), k * (1 + suck * 0.4), k);
        K.root.visible = suck < 0.98;
        const wph = t > walk0 && t < walk1 ? (t - walk0) * 1.9 : undefined;
        const shock = t > tp && t < T.curioso - 0.1;
        K.pose({ t, walk: wph, face: shock ? "shock" : t < tp ? "sad" : suck > 0 ? "laugh" : "grin", blink: blink(1), lean: shock ? 0.15 : suck > 0 ? -0.2 : 0,
          armL: shock ? 0.9 : suck > 0 ? 1.2 : 0.18, armR: shock ? 0.9 : suck > 0 ? 1.2 : 0.18, elbowL: shock ? 0.5 : 0.25, elbowR: shock ? 0.5 : 0.25, nod: t < tp ? 0.35 : 0,
          tilt: t > T.curioso - 0.1 && t < walk0 ? 0.22 : 0, hop: shock ? Math.max(0, Math.sin((t - tp) * 9)) * 0.06 * (t < tp + 0.35 ? 1 : 0) : 0 });
        if (t > T.curioso - 0.1 && t < walk0) K.head.rotation.y = 0.15;
      }
    } else if (id >= 9 && id <= 13) {
      // ======== sala de aula, semana passada
      K.root.visible = true; F.root.visible = true;
      let pk: Pose = { t, face: "smile", blink: blink(1), fwdL: 0.95, elbowL: 1.3, fwdR: 0.95, elbowR: 1.3, armL: 0.02, armR: 0.02, nod: 0.05 };
      let pf: Pose = { t, face: "smile", blink: blink(3), ...writing(), nod: 0.3 };
      let kHead = 0, fHead = 0;
      P.root.position.copy(TEACH); P.root.rotation.y = -0.3;
      let pp: Pose = { t, face: "smile", blink: blink(4), fwdR: 0.3, armR: 0.18, elbowR: 0.3 };
      // a professora fala e aponta pro quadro
      const tTalk = flap(T.professora - 0.3, T.prova2 + 0.4) || flap(T.presta - 0.4, T.anotacoes + 0.6) || flap(B[11] / FPS, T.estranho + 0.3) * 0;
      if (id === 9 || id === 10 || id === 13) {
        const point = Math.sin(t * 0.8) > -0.2;
        pp = { ...pp, face: "talk", mouth: id === 9 ? flap(B[8] / FPS + 0.3, B[9] / FPS) : tTalk, fwdR: point ? 1.75 + Math.sin(t * 2.5) * 0.08 : 0.4, armR: point ? 0.65 : 0.2, elbowR: 0.15, fwdL: 0.6, elbowL: 1.4 };
        P.root.rotation.y = point ? -0.75 : -0.2;
        P.head.rotation.y = point ? 0.45 : 0;
      }
      if (id === 9) {
        // aparece na cadeira com um "pop"; estranha tudo, olha pros lados
        const ap = clamp01((t - B[8] / FPS) / 0.35);
        const confused = t > T.estranha - 0.2;
        pk = { ...pk, face: t < B[8] / FPS + 0.5 ? "shock" : confused ? (t > T.estranho - 0.2 ? "shock" : "worried") : "think", squash: (1 - backOut(ap)) * 0.4, armL: 0.3, armR: 0.3, fwdL: 0.5, fwdR: 0.5, elbowL: 0.6, elbowR: 0.6,
          nod: t > T.estranho - 0.2 ? -0.1 : 0 };
        kHead = t < T.estranha - 0.2 ? Math.sin((t - B[8] / FPS) * 3.2) * 0.75 : t < T.estranho - 0.25 ? Math.sin((t - T.estranha) * 5) * 0.5 : 0;
      } else if (id === 10) {
        // ... a professora está ensinando o assunto da prova!
        pk = { ...pk, face: t > T.ensinando ? "shock" : "neutral", nod: -0.12, lean: t > T.ensinando ? 0.05 : -0.05, fwdL: 0.8, fwdR: 0.8, elbowL: 1.1, elbowR: 1.1 };
      } else if (id === 11) {
        // pergunta a data pro amigo; o amigo responde; semana passada!
        const ask = t < T.ele - 0.1, ans = t >= T.ele - 0.1 && t < T.percebe3 - 0.1, real = t >= T.percebe3 - 0.1;
        kHead = ask || ans ? -0.85 : 0;
        pk = { ...pk, face: ask ? "talk" : ans ? "neutral" : t > T.teleportado - 0.1 ? "shock" : "worried", mouth: flap(T.voce5, T.amigo + 0.4), fwdR: ask ? 1.0 + gest(T.pergunta, 0.3) * 0.35 : 0.9, armR: ask ? 0.35 : 0.05, elbowR: ask ? 0.9 : 1.3,
          hop: real && t > T.teleportado - 0.1 && t < T.teleportado + 0.35 ? Math.sin((t - T.teleportado + 0.1) / 0.45 * Math.PI) * 0.1 : 0,
          armL: real && t > T.teleportado - 0.1 ? 1.0 : 0.02, ...(real && t > T.teleportado - 0.1 ? { armR: 1.0, fwdL: 0.4, fwdR: 0.4, elbowL: 0.4, elbowR: 0.4 } : {}) };
        fHead = ask ? 0.6 * sm((t - T.pergunta + 0.2) / 0.3) : ans ? 0.75 : 0.5;
        pf = ans || (ask && t > T.pergunta) ? { t, face: ans ? "talk" : "smile", mouth: flap(T.ele - 0.05, T.percebe3 - 0.15), blink: blink(3), fwdR: ans ? 1.0 + gest(T.ele, 0.3) * 0.3 : 0.9, armR: 0.25, elbowR: 0.9, fwdL: 0.9, elbowL: 1.3, nod: 0 } : pf;
      } else if (id === 12) {
        // segunda chance: decidido, punho fechado
        const fist = gest(T.nao - 0.1, 0.25);
        pk = { ...pk, face: t < T.segunda ? "think" : t < T.nao - 0.15 ? "smile" : "proud", fwdR: 1.0 + fist * 0.9, elbowR: 1.3 + fist * 0.6, armR: 0.15, nod: t > T.nao ? 0.12 * Math.sin((t - T.nao) * 7) * clamp01(1 - (t - T.nao) / 1.2) : -0.05, lean: 0.05 };
        kHead = t < T.segunda ? Math.sin(t * 2) * 0.15 : 0;
      } else {
        // depois do recreio: presta atenção e anota tudo
        const writeNow = (t * 0.9) % 1 < 0.55;
        pk = { ...pk, face: writeNow ? "think" : "smile", ...(writeNow ? writing() : { fwdR: 0.9, elbowR: 1.3 }), nod: writeNow ? 0.4 : -0.12 };
      }
      K.pose(pk); sit(K, KID_SEAT, Math.PI); K.head.rotation.y = kHead;
      F.pose(pf); sit(F, FRIEND_SEAT, Math.PI); F.head.rotation.y = fHead;
      P.pose(pp);
      if (id === 13 || (id === 12 && t > T.ultima)) holdPen(K);
    } else if (id === 14) {
      // chega em casa e passa reto pelo videogame
      K.root.visible = true; this.backpack.visible = true;
      const t0 = B[13] / FPS;
      const x0 = HX + 1.9, xs = HX + 0.35, x1 = HX - 1.6;
      const stopA = T.jogar - 0.15, stopB = T.revisa - 0.45;
      let x: number, wph: number | undefined;
      if (t < stopA) { x = lerp(x0, xs, (t - t0) / (stopA - t0)); wph = (t - t0) * 1.9; }
      else if (t < stopB) { x = xs; wph = undefined; }
      else { x = xs - (t - stopB) * 1.4; wph = (t - stopB) * 1.9; }
      K.root.position.set(x, 0, -0.25);
      const looking = t >= stopA && t < stopB;
      K.root.rotation.y = looking ? -0.6 : -Math.PI / 2;
      K.pose({ t, walk: wph, face: looking ? (t > T.videogame2 + 0.15 ? "proud" : "think") : "smile", blink: blink(1), nod: looking ? 0.15 : 0, armL: 0.15, armR: looking ? 0.3 : 0.15, fwdR: looking ? 0.4 * gest(T.videogame2 + 0.1, 0.3) : 0, elbowR: looking ? 0.8 : 0.25 });
      if (looking && t > T.videogame2) K.head.rotation.y = Math.sin((t - T.videogame2) * 16) * 0.35 * clamp01(1 - (t - T.videogame2) / 0.7);
      this.controller.visible = true; this.controller.position.set(SOFA.x - 0.45, 0.56, SOFA.z + 0.15); this.controller.rotation.set(0, 0.4, 0);
    } else if (id === 15 || id === 16 || id === 17) {
      // em casa, de tarde: revisa, resolve questões; dúvida -> estuda -> resolve; todo dia
      K.root.visible = true;
      let p: Pose = { t, face: "think", blink: blink(1), ...writing(), nod: 0.4 };
      if (id === 15) {
        const reading = t < T.resolve - 0.2;
        p = reading ? { t, face: "smile", blink: blink(1), fwdL: 0.95, elbowL: 1.3, fwdR: 1.1, elbowR: 1.0, armR: 0.25, nod: 0.38 } : { ...p, face: "think" };
        if (reading) K.head.rotation.y = 0;
      } else if (id === 16) {
        const doubt = t >= T.duvida - 0.15 && t < T.estuda - 0.05;
        const study = t >= T.estuda - 0.05 && t < T.resolver - 0.1;
        const yes = t >= T.resolver - 0.1;
        if (doubt) p = { t, face: "worried", blink: blink(1), fwdR: 2.3, armR: 0.5, elbowR: 2.0 + Math.sin(t * 20) * 0.15, fwdL: 0.95, elbowL: 1.3, tilt: 0.15, nod: 0.1 };
        if (study) p = { t, face: "think", blink: blink(1), fwdL: 0.95, elbowL: 1.3, fwdR: 1.2, elbowR: 1.0, armR: 0.3, nod: 0.5, lean: -0.12 };
        if (yes) { const g = gest(T.resolver - 0.05, 0.28); p = { t, face: "cheer", blink: 0, armL: 0.3 + g * 2.2, armR: 0.3 + g * 2.2, elbowL: 0.25, elbowR: 0.25, lean: 0.06, hop: Math.max(0, Math.sin((t - T.resolver) * 9)) * 0.05 * (t < T.resolver + 0.7 ? 1 : 0) }; }
        popS(this.qmark, T.duvida - 0.1, 0.36, 0.3, T.estuda - 0.05);
        // vira a página do livro
        const fl = clamp01((t - T.estuda + 0.05) / 0.45);
        this.book.flip.visible = fl > 0 && fl < 1; this.book.flip.rotation.z = fl * Math.PI;
        popS(this.bulb, T.resolver - 0.08, 1.0);
      } else {
        // todo dia: escreve, vira página, o calendário vira, o relógio gira
        const ph = ((t - B[16] / FPS) / 0.84) % 1;
        p = ph < 0.5 ? { ...p, face: "think" } : { t, face: "smile", blink: blink(1), fwdL: 0.95, elbowL: 1.3, fwdR: 1.1, elbowR: 1.0, armR: 0.25, nod: 0.38 };
        const cp = ((t - B[16] / FPS) / 0.84) % 1;
        this.calPage.visible = true; this.calPage.rotation.x = -cp * Math.PI * 0.95;
        const bk = ((t - B[16] / FPS) / 0.42) % 1;
        this.book.flip.visible = true; this.book.flip.rotation.z = bk * Math.PI;
      }
      K.pose(p); sit(K, SEAT, 0);
      const hd = headW(K);
      this.qmark.position.copy(hd).add(V(0.3, 0.42, 0.05)); this.bulb.position.copy(hd).add(V(0, 0.48, 0.05));
      if (p.fwdR !== undefined && p.fwdR < 1.05 && p.elbowR !== undefined && p.elbowR > 1.1) holdPen(K);
    } else if (id === 18) {
      // tira 10! parabéns, passou de ano
      K.root.visible = true; F.root.visible = true;
      const give = T.consegue - 0.5, got = T.dez - 0.25, up = T.parabens - 0.15;
      const stand = t > up;
      P.root.position.set(KID_SEAT.x - 0.85, 0, KID_SEAT.z - 0.55); P.root.rotation.y = -0.35 + Math.PI * 0;
      P.root.rotation.y = Math.atan2(KID_SEAT.x - P.root.position.x, KID_SEAT.z - P.root.position.z);
      const giving = t > give && t < got + 0.3;
      P.pose({ t, face: stand ? "laugh" : "smile", blink: blink(4), fwdR: giving ? 1.35 : stand ? 0.5 + Math.abs(Math.sin(t * 9)) * 0.8 : 0.4, elbowR: giving ? 0.4 : 1.0, armR: stand ? 0.4 : 0.2, fwdL: stand ? 0.5 + Math.abs(Math.sin(t * 9 + 1)) * 0.8 : 0.3, elbowL: stand ? 1.0 : 0.3, armL: stand ? 0.4 : 0.18 });
      const ju = stand ? Math.abs(Math.sin((t - up) * 6.5)) : 0;
      if (stand) {
        K.root.position.set(KID_SEAT.x, 0, KID_SEAT.z - 0.05 + 0.0); K.root.rotation.y = Math.PI * 0.92;
        K.pose({ t, face: "cheer", blink: 0, hop: ju * 0.28, squash: (0.5 - ju) * 0.12, armL: 2.5 + Math.sin(t * 12) * 0.15, armR: 0.3, fwdR: 2.6, elbowR: 0.2, elbowL: 0.3, lean: 0.08 });
      } else {
        const holding = t > got;
        K.pose({ t, face: holding ? "shock" : t > give ? "worried" : "neutral", blink: blink(1), fwdR: holding ? 1.6 : 0.9, elbowR: holding ? 0.6 : 1.3, armR: 0.1, fwdL: holding ? 1.6 : 0.9, elbowL: holding ? 0.6 : 1.3, armL: 0.1, nod: holding ? -0.15 : 0.15 });
        sit(K, KID_SEAT, Math.PI);
      }
      F.pose({ t, face: stand ? "cheer" : "smile", blink: blink(3), armL: stand ? 0.5 + Math.abs(Math.sin(t * 8)) * 1.5 : 0.05, armR: stand ? 0.5 + Math.abs(Math.sin(t * 8 + 1.3)) * 1.5 : 0.05, fwdL: stand ? 0 : 0.9, fwdR: stand ? 0 : 0.9, elbowL: stand ? 0.3 : 1.3, elbowR: stand ? 0.3 : 1.3 });
      sit(F, FRIEND_SEAT, Math.PI + 0.5);
      F.head.rotation.y = 0.4;
      // a prova com o 10: na mão da professora, depois na do aluno (lá em cima quando ele pula)
      this.test.visible = t > give - 0.3;
      if (this.test.visible) {
        const hp = t < got ? handW(P, true) : handW(K, true).lerp(handW(K, false), stand ? 0 : 0.5);
        this.test.position.copy(hp).add(V(0, stand ? 0.2 : 0.12, 0));
        this.test.lookAt(cam.position);
        this.test.rotation.z += Math.sin(t * 7) * (stand ? 0.12 : 0.02);
      }
      // confete
      if (t > T.parabens - 0.1) {
        const a = t - (T.parabens - 0.1);
        const o = V(KID_SEAT.x, 2.9, KID_SEAT.z - 0.6);
        this.confetti.forEach((cf, i) => {
          cf.m.visible = true;
          const tt = Math.max(0, a - (i % 10) * 0.03);
          cf.m.position.set(o.x + cf.v.x * tt * 0.5 + Math.sin(tt * 3 + i) * 0.1, o.y + cf.v.y * tt * 0.25 - 0.9 * tt * tt * 0.5 - tt * 0.3, o.z + cf.v.z * tt * 0.6);
          if (cf.m.position.y < 0.02) cf.m.position.y = 0.02;
          cf.m.rotation.set(cf.w.x * tt, cf.w.y * tt, cf.w.z * tt);
        });
      }
    }
    void livingRoom;
    return focus;
  }
}

// ------------------------------------------------------------------ câmera
type Cam = { pos: THREE.Vector3; look: THREE.Vector3; fov: number; roll: number };
type Key = { t: number; pos: [number, number, number]; look: [number, number, number]; fov: number; roll?: number };
const sb = (i: number) => B[i] / FPS;
const KEYS: Record<number, Key[]> = {
  1: [
    // abre no quarto, à noite; empurra devagar até o rosto quando nada entra; desespero
    { t: 0, pos: [0.9, 1.75, 4.6], look: [0.05, 1.15, -1.4], fov: 44 },
    { t: 4.2, pos: [0.6, 1.6, 3.4], look: [0.0, 1.1, -1.5], fov: 40 },
    { t: 6.9, pos: [0.35, 1.45, 2.1], look: [0.0, 1.05, -1.5], fov: 38 },
    { t: 8.6, pos: [0.2, 1.4, 1.5], look: [0.0, 1.12, -1.55], fov: 38 },
    { t: 9.45, pos: [0.15, 1.38, 1.25], look: [0.0, 1.14, -1.55], fov: 37, roll: 0.03 },
  ],
  2: [
    // de lado: o calendário de dezembro e o balão do 8
    { t: sb(1), pos: [-1.55, 1.55, 1.4], look: [-0.6, 1.4, -1.9], fov: 44 },
    { t: 11.2, pos: [-1.2, 1.5, 1.35], look: [-0.25, 1.35, -1.7], fov: 42 },
    { t: sb(2), pos: [-1.0, 1.5, 1.45], look: [0.05, 1.45, -1.55], fov: 44 },
  ],
  3: [
    { t: sb(2), pos: [1.3, 1.5, 2.6], look: [0.0, 1.0, -1.5], fov: 42 },
    { t: 14.5, pos: [1.0, 1.45, 2.0], look: [0.0, 1.0, -1.55], fov: 40 },
    { t: 14.6, pos: [0.4, 1.3, 1.7], look: [0.0, 1.1, -1.6], fov: 40 },
    { t: 16.0, pos: [0.35, 1.3, 1.5], look: [0.0, 1.1, -1.6], fov: 38 },
    { t: sb(3), pos: [0.3, 1.3, 1.3], look: [0.0, 1.12, -1.6], fov: 36 },
  ],
  4: [
    { t: sb(3), pos: [HX + 1.7, 1.25, 2.1], look: [HX - 0.15, 0.85, -1.4], fov: 42 },
    { t: sb(4), pos: [HX + 1.4, 1.2, 1.6], look: [HX - 0.1, 0.85, -1.4], fov: 40 },
  ],
  5: [
    { t: sb(4), pos: [CX - 3.1, 1.6, 3.0], look: [CX - 0.2, 1.05, -1.6], fov: 44 },
    { t: sb(5), pos: [CX - 2.9, 1.55, 2.7], look: [CX - 0.25, 1.05, -1.6], fov: 42 },
  ],
  6: [
    { t: sb(5), pos: [HX + 1.2, 1.2, 1.5], look: [HX - 0.05, 0.9, -1.4], fov: 40 },
    { t: sb(6), pos: [HX + 1.0, 1.15, 1.2], look: [HX - 0.05, 0.9, -1.4], fov: 38 },
  ],
  7: [
    { t: sb(6), pos: [0.2, 1.3, 3.6], look: [-0.3, 1.1, 0.2], fov: 40 },
    { t: 25.7, pos: [0.15, 1.3, 3.2], look: [-0.3, 1.1, 0.2], fov: 39 },
    { t: sb(7), pos: [-1.4, 1.2, 3.1], look: [0.2, 1.5, -1.6], fov: 44 },
  ],
  8: [
    { t: sb(7), pos: [0.3, 1.45, 6.4], look: [0.45, 1.05, 0.0], fov: 46 },
    { t: 28.6, pos: [0.35, 1.45, 6.0], look: [0.45, 1.05, 0.0], fov: 45 },
    { t: 30.2, pos: [0.4, 1.4, 5.6], look: [0.5, 1.0, 0.1], fov: 44 },
    { t: 31.4, pos: [0.5, 1.3, 4.3], look: [0.95, 1.05, 0.2], fov: 42, roll: -0.04 },
    { t: sb(8), pos: [0.7, 1.25, 3.4], look: [1.15, 1.05, 0.2], fov: 38, roll: -0.08 },
  ],
  9: [
    // de frente (do lado do quadro): ele aparece na carteira
    { t: sb(8), pos: [CX - 0.75, 1.35, -2.5], look: [CX - 0.8, 0.95, 0.8], fov: 42 },
    { t: 34.4, pos: [CX - 0.75, 1.32, -2.1], look: [CX - 0.8, 0.98, 0.8], fov: 40 },
    { t: sb(9), pos: [CX - 0.75, 1.3, -1.6], look: [CX - 0.8, 1.0, 0.8], fov: 38 },
  ],
  10: [
    // por cima do ombro: a professora e o quadro
    { t: sb(9), pos: [CX - 2.3, 1.65, 2.7], look: [CX + 0.3, 1.45, -3.9], fov: 44 },
    { t: 39.0, pos: [CX - 2.15, 1.6, 2.3], look: [CX + 0.25, 1.55, -3.9], fov: 40 },
    { t: sb(10), pos: [CX - 2.1, 1.6, 2.1], look: [CX + 0.2, 1.6, -3.9], fov: 37 },
  ],
  11: [
    { t: sb(10), pos: [CX - 0.3, 1.45, -3.7], look: [CX - 0.3, 0.95, 0.8], fov: 48 },
    { t: 43.9, pos: [CX - 0.3, 1.42, -3.3], look: [CX - 0.3, 0.95, 0.8], fov: 46 },
    { t: 44.0, pos: [CX - 0.75, 1.25, -1.3], look: [CX - 0.8, 1.05, 0.8], fov: 40 },
    { t: sb(11), pos: [CX - 0.75, 1.22, -0.95], look: [CX - 0.8, 1.07, 0.8], fov: 36, roll: 0.03 },
  ],
  12: [
    { t: sb(11), pos: [CX - 1.9, 1.2, -1.2], look: [CX - 0.8, 1.05, 0.8], fov: 42 },
    { t: sb(12), pos: [CX - 1.6, 1.15, -0.8], look: [CX - 0.8, 1.08, 0.8], fov: 38 },
  ],
  13: [
    { t: sb(12), pos: [CX + 0.6, 1.6, -1.6], look: [CX - 0.8, 0.95, 0.6], fov: 44 },
    { t: sb(13), pos: [CX + 0.4, 1.55, -1.2], look: [CX - 0.8, 0.95, 0.6], fov: 40 },
  ],
  14: [
    { t: sb(13), pos: [HX + 1.7, 1.35, 3.6], look: [HX + 1.5, 1.0, -0.6], fov: 44 },
    { t: 54.4, pos: [HX + 0.8, 1.35, 3.3], look: [HX + 0.35, 1.0, -0.6], fov: 42 },
    { t: sb(14), pos: [HX + 0.3, 1.35, 3.1], look: [HX - 0.3, 1.0, -0.6], fov: 42 },
  ],
  15: [
    { t: sb(14), pos: [-1.0, 1.55, 2.2], look: [0.0, 0.95, -1.3], fov: 42 },
    { t: sb(15), pos: [-0.75, 1.5, 1.7], look: [0.0, 0.95, -1.3], fov: 40 },
  ],
  16: [
    { t: sb(15), pos: [0.75, 1.45, 1.6], look: [0.0, 1.15, -1.45], fov: 42 },
    { t: sb(16), pos: [0.55, 1.4, 1.25], look: [0.0, 1.2, -1.45], fov: 40 },
  ],
  17: [
    { t: sb(16), pos: [-0.2, 1.8, 4.6], look: [-0.3, 1.45, -1.6], fov: 46 },
    { t: sb(17), pos: [-0.15, 1.7, 3.9], look: [-0.3, 1.4, -1.6], fov: 44 },
  ],
  18: [
    { t: sb(17), pos: [CX - 0.1, 1.45, -2.6], look: [CX - 0.95, 1.05, 0.5], fov: 44 },
    { t: 65.0, pos: [CX - 0.15, 1.42, -2.3], look: [CX - 0.95, 1.1, 0.5], fov: 42 },
    { t: 69.0, pos: [CX - 0.1, 1.65, -3.5], look: [CX - 0.7, 1.3, 0.6], fov: 50, roll: -0.02 },
  ],
};
/** cortes secos dentro da cena */
const CUTS = new Set([14.6, 44.0]);
const KICKS = [T.desespero, T.oito, T.repetir, T.aparece, T.atravessa + 0.7, T.teleportado, T.nao, T.resolver, T.dez, T.parabens];
export const camAt = (f: number): Cam => {
  const t = f / FPS, s = shotAt(f), ks = KEYS[s.id];
  let i = 0;
  while (i < ks.length - 1 && t >= ks[i + 1].t) i++;
  const a = ks[i], b = ks[Math.min(i + 1, ks.length - 1)];
  let u = b.t > a.t ? (t - a.t) / (b.t - a.t) : 0;
  if (CUTS.has(b.t)) u = 0;
  const w = sm(u);
  const Lp = (x: [number, number, number], y: [number, number, number]) => V(lerp(x[0], y[0], w), lerp(x[1], y[1], w), lerp(x[2], y[2], w));
  const kick = KICKS.reduce((acc, k) => { const d = t - k; return d >= 0 && d < 0.23 ? acc + (1 - d / 0.23) * 0.025 * (Math.round(d * FPS) % 2 ? 1 : -1) : acc; }, 0);
  const pos = Lp(a.pos, b.pos); pos.x += kick; pos.y += kick * 0.5;
  return { pos, look: Lp(a.look, b.look), fov: lerp(a.fov, b.fov, w), roll: lerp(a.roll ?? 0, b.roll ?? 0, w) };
};
/** foco da lente: a cabeça de quem importa */
export const focusAt = (f: number, world: ProvaWorld): THREE.Vector3 => {
  const s = shotAt(f);
  const head = (ch: Char) => ch.head.getWorldPosition(new THREE.Vector3());
  if (s.id === 10) return head(world.teacher);
  if (s.id === 8 && f / FPS > T.atravessa + 0.3) return PORTAL.clone();
  return head(world.kid);
};
/** desfoque de fundo por cena (px a 1080 de largura) */
export const cInfAt = (f: number) => {
  const s = shotAt(f);
  return ({ 1: 8, 2: 10, 3: 10, 4: 8, 5: 7, 6: 8, 7: 8, 8: 5, 9: 9, 10: 7, 11: 8, 12: 11, 13: 9, 14: 6, 15: 9, 16: 11, 17: 5, 18: 7 } as Record<number, number>)[s.id] ?? 8;
};
export type { Pose, Face };
