// "A história da escada" — short de ~35 s, bonecos em 3D (01/12/2026).
// Partiu de templates/dumont3d. Quatro lugares num mundo só: a casa do Zé (origem), o hospital (x + 300),
// a pré-história (x + 1000, árvore e tronco) e a cabana (x + 1020, escada de madeira).
// Os tempos das palavras saem de voz/words.json (narração ElevenLabs, pausas cortadas, 1,5x).
import * as THREE from "three";
import { Char, toon, Pose } from "../dumont3d/chars";
import { NOINK } from "../pisa/ink";

export const FPS = 30;
export const TOTAL = 1060; // 35,3 s (voz termina em 34,75 s)
export const warpF = (f: number) => f; // a coreografia já foi feita no tempo desta narração

// palavras (s) — de voz/words.json
export const T = {
  telhado: 0.88, mas1: 1.41, cai: 1.85, hospital: 2.56, calma: 3.29, construir: 4.36, escada1: 6.52,
  tudo: 6.96, alcancar: 8.67, altos: 9.45, arvores: 9.93, abrigos: 10.36,
  primeira: 10.88, troncos: 12.15, inclinados: 12.89, mas3: 13.52, instaveis: 14.04, dificeis: 14.59,
  entao: 15.53, entalhes: 16.84, apoios: 18.01, pes: 18.6, mas4: 18.96, irregulares: 19.65, desconf: 20.32,
  solucao: 21.13, duas: 22.03, pequenas: 23.28, madeira: 23.99, agora: 24.35, verdade: 25.52, mas5: 26.09,
  escorregar: 26.81, tombar: 27.32,
  com: 27.89, escadas: 28.73, metal: 30.17, pedra: 31.47, concreto: 31.73, mas6: 32.25, seguranca: 33.47, praticidade: 34.08,
};
export type Light = "day" | "golden";
export type Shot = { id: number; a: number; b: number; light: Light };
export const SHOTS: Shot[] = [
  { id: 1, a: 0, b: 63, light: "day" },      // tenta subir no telhado e cai
  { id: 2, a: 63, b: 208, light: "day" },    // hospital; a escada aparece
  { id: 3, a: 208, b: 326, light: "day" },   // pré-história: lugares altos
  { id: 4, a: 326, b: 466, light: "day" },   // tronco inclinado, instável
  { id: 5, a: 466, b: 634, light: "day" },   // entalhes no tronco
  { id: 6, a: 634, b: 836, light: "day" },   // escada de madeira; escorrega e tomba
  { id: 7, a: 836, b: TOTAL + 999, light: "golden" }, // metal, pedra, concreto; e agora?
];
export const shotAt = (f: number) => SHOTS.find((s) => f >= s.a && f < s.b) ?? SHOTS[SHOTS.length - 1];
export const FLASHES = [63, 208, 836];

const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
const sm = (x: number) => { const u = clamp01(x); return u * u * u * (u * (6 * u - 15) + 10); };
const eo = (x: number) => 1 - (1 - clamp01(x)) ** 3;
const ei = (x: number) => clamp01(x) ** 2;
const lerp = (a: number, b: number, u: number) => a + (b - a) * u;
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
/** "pop" com passada do ponto */
const backOut = (x: number) => { const u = clamp01(x), c1 = 2.2, c3 = c1 + 1; return 1 + c3 * (u - 1) ** 3 + c1 * (u - 1) ** 2; };
const HX = 300, PX = 1000, CX = 1020;

// ------------------------------------------------------------------ texturas e peças
const canvasTex = (w: number, h: number, draw: (g: CanvasRenderingContext2D) => void, rep?: [number, number]) => {
  const cv = document.createElement("canvas"); cv.width = w; cv.height = h;
  draw(cv.getContext("2d")!);
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...rep); }
  return t;
};
const toonTex = (map: THREE.Texture) => new THREE.MeshToonMaterial({ map, gradientMap: (toon("#fff") as THREE.MeshToonMaterial).gradientMap });
const mesh = (g: THREE.BufferGeometry, m: THREE.Material, pos: THREE.Vector3, opts: { cast?: boolean; recv?: boolean; noink?: boolean } = {}) => {
  const x = new THREE.Mesh(g, m);
  x.position.copy(pos);
  x.castShadow = opts.cast ?? false; x.receiveShadow = opts.recv ?? true;
  if (opts.noink) x.layers.set(NOINK);
  return x;
};
const box = (w: number, h: number, d: number) => new THREE.BoxGeometry(w, h, d);
const stick = (a: THREE.Vector3, b: THREE.Vector3, r: number, m: THREE.Material) => {
  const d = b.clone().sub(a), L = d.length();
  const x = new THREE.Mesh(new THREE.CylinderGeometry(r, r, L, 8), m);
  x.position.copy(a).addScaledVector(d, 0.5);
  x.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize());
  x.castShadow = true; x.receiveShadow = true;
  return x;
};
const tree = (x: number, z: number, s = 1, crownCol = "#4f9a3c") => {
  const g = new THREE.Group();
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.18 * s, 0.25 * s, 2 * s, 8), toon("#6b4a32")); trunk.position.y = s; trunk.castShadow = true;
  const crown = new THREE.Mesh(new THREE.SphereGeometry(1.5 * s, 16, 12), toon(crownCol)); crown.position.y = 2.7 * s; crown.castShadow = true;
  g.add(trunk, crown); g.position.set(x, 0, z);
  return g;
};
const bush = (x: number, z: number, s = 1, col = "#3f8f45") => mesh(new THREE.SphereGeometry(0.6 * s, 14, 10), toon(col), V(x, 0.35 * s, z), { cast: true });

/** escada de mão reta: pivô no pé, trilhos ao longo de +y, degraus em x (largura em z) */
const straightLadder = (L: number, wid: number, col: string, n: number) => {
  const g = new THREE.Group();
  const m = toon(col);
  const rails = [-1, 1].map((s) => { const r = new THREE.Group(); r.add(stick(V(0, 0, 0), V(0, L, 0), 0.05, m)); r.position.z = (s * wid) / 2; g.add(r); return r; });
  const rungs: THREE.Group[] = [];
  for (let i = 0; i < n; i++) {
    const r = new THREE.Group();
    r.add(stick(V(0, 0, -wid / 2), V(0, 0, wid / 2), 0.035, m));
    r.position.y = 0.42 + i * ((L - 0.6) / (n - 1));
    g.add(r); rungs.push(r);
  }
  return { g, rails, rungs };
};
/** escadinha de abrir (alumínio) */
const stepLadder = (col = "#c9d0d8") => {
  const g = new THREE.Group();
  const m = toon(col), feet = toon("#2a2f3a");
  for (const s of [-1, 1]) {
    g.add(stick(V(0.32 * s, 0, 0.42), V(0.24 * s, 1.95, 0.02), 0.04, m));
    g.add(stick(V(0.32 * s, 0, -0.5), V(0.24 * s, 1.95, -0.02), 0.035, m));
    g.add(mesh(box(0.1, 0.05, 0.12), feet, V(0.32 * s, 0.025, 0.42)));
    g.add(mesh(box(0.1, 0.05, 0.12), feet, V(0.32 * s, 0.025, -0.5)));
  }
  for (let i = 0; i < 4; i++) {
    const y = 0.45 + i * 0.42, z = 0.42 - (0.4 * y) / 1.95;
    g.add(mesh(box(0.56 - i * 0.03, 0.05, 0.16), m, V(0, y, z), { cast: true }));
  }
  g.add(mesh(box(0.58, 0.08, 0.3), toon("#e0663b"), V(0, 1.98, 0), { cast: true }));
  return g;
};
/** escada de degraus maciços (pedra ou concreto) com n degraus subindo em -z */
const solidStairs = (n: number, cols: string[], rail?: string) => {
  const g = new THREE.Group();
  for (let i = 0; i < n; i++) {
    const h = 0.32 * (i + 1);
    const parts = cols.length > 1 ? 3 : 1;
    for (let k = 0; k < parts; k++) {
      const w = 1.5 / parts;
      const b = mesh(box(w * 0.97, h, 0.42), toon(cols[(i + k) % cols.length]), V(-0.75 + w * (k + 0.5), h / 2, -i * 0.42), { cast: true });
      if (parts > 1) b.scale.y = 1 - ((i * 7 + k * 3) % 4) * 0.012;
      g.add(b);
    }
  }
  if (rail) {
    const m = toon(rail);
    for (const x of [-0.8, 0.8]) {
      g.add(stick(V(x, 1.0, 0.1), V(x, 1.0 + 0.32 * n, -0.42 * (n - 1)), 0.035, m));
      for (let i = 0; i < n; i += 2) g.add(stick(V(x, 0.32 * (i + 1), -0.42 * i), V(x, 0.32 * (i + 1) + 0.95, -0.42 * i), 0.025, m));
    }
  }
  return g;
};
/** tronco: pivô no pé, ao longo de +x local; entalhes em cima (+y local) */
const logWithNotches = (L: number, r: number, n: number) => {
  const g = new THREE.Group();
  const bark = canvasTex(256, 64, (c) => {
    c.fillStyle = "#7a5534"; c.fillRect(0, 0, 256, 64);
    c.strokeStyle = "rgba(40,24,14,.55)"; c.lineWidth = 3;
    for (let i = 0; i < 26; i++) { const y = (i * 23) % 64; c.beginPath(); c.moveTo((i * 37) % 256, y); c.lineTo(((i * 37) % 256) + 40, y + 2); c.stroke(); }
  });
  const geo = new THREE.CylinderGeometry(r * 0.85, r, L, 12); geo.rotateZ(-Math.PI / 2); geo.translate(L / 2, 0, 0);
  const log = new THREE.Mesh(geo, toonTex(bark)); log.castShadow = true; log.receiveShadow = true;
  g.add(log);
  const cut = mesh(new THREE.CircleGeometry(r * 0.83, 14), toon("#d9b07a"), V(L + 0.001, 0, 0)); cut.rotation.y = Math.PI / 2; g.add(cut);
  const notches: THREE.Mesh[] = [];
  for (let i = 0; i < n; i++) {
    const s = 0.55 + i * ((L - 1.0) / (n - 1));
    const nb = mesh(box(0.2, 0.08, r * 1.5), toon("#3a2414"), V(s, r * 0.9, 0)); nb.visible = false;
    const lip = mesh(box(0.06, 0.06, r * 1.5), toon("#d9b07a"), V(0.11, 0.0, 0)); nb.add(lip);
    g.add(nb); notches.push(nb);
  }
  return { g, notches };
};
const stoneAxe = () => {
  const g = new THREE.Group();
  g.add(stick(V(0, -0.02, 0), V(0, -0.02, 0.5), 0.022, toon("#7a5534")));
  const head = mesh(new THREE.DodecahedronGeometry(0.09, 0), toon("#8d8a86"), V(0, -0.02, 0.48), { cast: true }); head.scale.set(0.7, 1.3, 1); g.add(head);
  return g;
};
const crate = (x: number, y: number, z: number) => {
  const tex = canvasTex(128, 128, (c) => {
    c.fillStyle = "#c08a4e"; c.fillRect(0, 0, 128, 128);
    c.strokeStyle = "#5a3a1e"; c.lineWidth = 8; c.strokeRect(4, 4, 120, 120);
    c.beginPath(); c.moveTo(8, 8); c.lineTo(120, 120); c.stroke();
  });
  return mesh(box(0.62, 0.6, 0.62), toonTex(tex), V(x, y, z), { cast: true });
};
/** casa de desenho: caixa + telhado de duas águas */
const house = (w: number, h: number, d: number, wall: string, roof: string) => {
  const g = new THREE.Group();
  g.add(mesh(box(w, h, d), toon(wall), V(0, h / 2, 0), { cast: true }));
  const shape = new THREE.Shape([new THREE.Vector2(-d / 2 - 0.45, 0), new THREE.Vector2(d / 2 + 0.45, 0), new THREE.Vector2(0, h * 0.62)]);
  const rg = new THREE.ExtrudeGeometry(shape, { depth: w + 0.6, bevelEnabled: false }); rg.translate(0, 0, -(w + 0.6) / 2); rg.rotateY(Math.PI / 2);
  const r = mesh(rg, toon(roof), V(0, h - 0.05, 0), { cast: true }); g.add(r);
  // porta e janelas na frente (+z)
  g.add(mesh(box(0.95, 2.0, 0.08), toon("#7a4a2c"), V(-w * 0.22, 1.0, d / 2 + 0.03)));
  for (const x of [w * 0.12, w * 0.34]) {
    g.add(mesh(box(0.95, 0.85, 0.08), toon("#f4efe4"), V(x, 1.75, d / 2 + 0.03)));
    g.add(mesh(box(0.8, 0.7, 0.06), toon("#7fb3e0"), V(x, 1.75, d / 2 + 0.07), { noink: true }));
  }
  return g;
};

// ------------------------------------------------------------------ céu
const SKY: Record<Light, [string, string]> = { day: ["#2f73cf", "#bcd6f0"], golden: ["#6a4f8c", "#ffcf8a"] };
const skyMat = new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false, fog: false,
  uniforms: { top: { value: new THREE.Color() }, hor: { value: new THREE.Color() } },
  vertexShader: "varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0);} ",
  fragmentShader: "uniform vec3 top; uniform vec3 hor; varying vec3 vP; void main(){ float u = clamp(vP.y*1.6,0.0,1.0); gl_FragColor = vec4(mix(hor, top, pow(u,0.7)),1.0);} ",
});

// tronco das cenas 4 e 5: pé em (LOG_X, 0, LOG_Z), encosta na árvore em x = PX + 2
const LOG_L = 4.3, LOG_R = 0.17, LOG_X = PX - 0.1, LOG_Z = -3;
const LEAN = Math.acos(1.9 / LOG_L); // ~64°
// escada da cena 6: encosta na parede da cabana (x = WALL_X)
const LAD_L = 3.6, WALL_X = CX + 1.75;

// ------------------------------------------------------------------ o mundo
export class EscadaWorld {
  root = new THREE.Group();
  sky: THREE.Mesh;
  hemi = new THREE.HemisphereLight("#dcecff", "#b49a78", 1.0);
  sun = new THREE.DirectionalLight("#fff3e0", 2.6);
  fog = new THREE.Fog("#bcd6f0", 40, 260);
  ze: Char; nurse: Char; cave: Char; cavewoman: Char;
  crates: THREE.Mesh[] = [];
  cast: THREE.Group; bandage: THREE.Group;
  popLadder: THREE.Group;
  log: { g: THREE.Group; notches: THREE.Mesh[] };
  axe: THREE.Group;
  wood: { g: THREE.Group; rails: THREE.Group[]; rungs: THREE.Group[] };
  metal: THREE.Group; stone: THREE.Group; concrete: THREE.Group;
  fire: THREE.Mesh[] = [];
  fruits: THREE.Mesh[] = [];

  constructor() {
    const R = this.root;
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(700, 32, 16), skyMat);
    this.sky.layers.set(NOINK); this.sky.frustumCulled = false;
    R.add(this.sky, this.hemi, this.sun, this.sun.target);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(2048, 2048);
    this.sun.shadow.bias = -0.0003; this.sun.shadow.normalBias = 0.02;
    const gm = (toon("#fff") as THREE.MeshToonMaterial).gradientMap;

    // ============ CASA DO ZÉ (origem) ============
    const lawn = canvasTex(512, 512, (g) => {
      g.fillStyle = "#74b84e"; g.fillRect(0, 0, 512, 512);
      for (let i = 0; i < 900; i++) { g.strokeStyle = i % 3 ? "rgba(40,110,40,.35)" : "rgba(200,230,120,.35)"; g.lineWidth = 3; const x = (i * 97) % 512, y = (i * 211) % 512; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 4, y - 14); g.stroke(); }
    }, [24, 24]);
    R.add(mesh(new THREE.PlaneGeometry(240, 240).rotateX(-Math.PI / 2), new THREE.MeshToonMaterial({ map: lawn, gradientMap: gm }), V(0, 0, -40)));
    // calçada de pedrinhas na frente
    R.add(mesh(new THREE.PlaneGeometry(40, 2.2).rotateX(-Math.PI / 2), toon("#d8cdb8"), V(0, 0.01, 6.2)));
    const zeHouse = house(7, 3.2, 5, "#f3d9a4", "#c4553a"); zeHouse.position.set(0, 0, -5); R.add(zeHouse);
    const n1 = house(6, 2.9, 5, "#a9cbe0", "#7a4a3a"); n1.position.set(-11, 0, -7); R.add(n1);
    const n2 = house(6, 3.4, 5, "#e8b4a0", "#5a6a8a"); n2.position.set(11, 0, -7.5); R.add(n2);
    const n3 = house(7, 3.0, 5, "#d7e3a0", "#b0503a"); n3.position.set(-3, 0, -22); R.add(n3);
    for (const [x, z, s] of [[-6, -10, 1.3], [6.5, -12, 1.5], [-15, -14, 1.6], [16, -15, 1.4], [3, -28, 1.8], [-10, -26, 1.7]]) R.add(tree(x, z, s));
    for (let i = 0; i < 26; i++) R.add(mesh(box(0.1, 0.8, 0.1), toon("#f4f2ee"), V(-13 + i, 0.4, 4.6), { cast: true }));
    R.add(mesh(box(26, 0.08, 0.06), toon("#f4f2ee"), V(0, 0.65, 4.6)));
    for (const [x, z] of [[-3.2, -2.1], [3.6, -2.0]]) R.add(bush(x, z, 0.9));
    // morros ao longe
    for (const [x, z, s, c] of [[-60, -120, 30, "#6aa35a"], [10, -140, 40, "#5f9a55"], [70, -125, 32, "#73aa60"]] as [number, number, number, string][]) R.add(mesh(new THREE.SphereGeometry(s, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), toon(c), V(x, 0, z)));
    // caixotes empilhados encostados na casa (cena 1)
    this.crates.push(crate(1.6, 0.3, -2.0), crate(1.62, 0.9, -2.02)); for (const c of this.crates) R.add(c);
    // cena 7: escada de metal, de pedra e de concreto
    this.metal = stepLadder(); this.metal.position.set(3.1, 0, -0.9); this.metal.rotation.y = 1.2; R.add(this.metal);
    this.stone = solidStairs(5, ["#a59a8a", "#8f8576", "#b8ad98"]); this.stone.position.set(1.0, 0, -1.0); this.stone.rotation.y = Math.PI / 2 + 0.25; R.add(this.stone);
    this.concrete = solidStairs(5, ["#c8c9c4"], "#3a404c"); this.concrete.position.set(-1.3, 0, -1.1); this.concrete.rotation.y = Math.PI / 2 + 0.2; R.add(this.concrete);

    // ============ HOSPITAL (x + 300) ============
    const tiles = canvasTex(256, 256, (g) => {
      g.fillStyle = "#e9efe9"; g.fillRect(0, 0, 256, 256);
      g.strokeStyle = "rgba(90,110,100,.3)"; g.lineWidth = 3;
      for (let i = 0; i <= 256; i += 64) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, 256); g.stroke(); g.beginPath(); g.moveTo(0, i); g.lineTo(256, i); g.stroke(); }
    }, [8, 8]);
    R.add(mesh(new THREE.PlaneGeometry(14, 14).rotateX(-Math.PI / 2), new THREE.MeshToonMaterial({ map: tiles, gradientMap: gm }), V(HX, 0.005, -1)));
    R.add(mesh(box(14, 4, 0.3), toon("#bfe3d4"), V(HX, 2, -3.6)));
    R.add(mesh(box(0.3, 4, 10), toon("#cde9dc"), V(HX - 4.6, 2, 0)));
    R.add(mesh(box(14, 0.5, 0.32), toon("#7fbfa6"), V(HX, 0.25, -3.42)));
    // janela com céu
    R.add(mesh(box(2.2, 1.6, 0.1), toon("#f4f2ee"), V(HX - 1.6, 2.2, -3.42)));
    R.add(mesh(new THREE.PlaneGeometry(1.9, 1.3), new THREE.MeshBasicMaterial({ color: "#8fc0ec", toneMapped: false }), V(HX - 1.6, 2.2, -3.36), { noink: true }));
    R.add(mesh(box(0.06, 1.3, 0.04), toon("#f4f2ee"), V(HX - 1.6, 2.2, -3.33)));
    // cruz vermelha na parede
    const crossTex = canvasTex(256, 256, (g) => { g.fillStyle = "#ffffff"; g.fillRect(0, 0, 256, 256); g.fillStyle = "#e0393b"; g.fillRect(96, 36, 64, 184); g.fillRect(36, 96, 184, 64); });
    R.add(mesh(new THREE.PlaneGeometry(0.9, 0.9), new THREE.MeshBasicMaterial({ map: crossTex, toneMapped: false }), V(HX + 1.4, 2.6, -3.43), { noink: true }));
    // cama
    const bed = new THREE.Group();
    bed.add(mesh(box(1.1, 0.12, 2.1), toon("#c9ccd2"), V(0, 0.5, 0), { cast: true }));
    bed.add(mesh(box(1.05, 0.2, 2.0), toon("#ffffff"), V(0, 0.66, 0), { cast: true }));
    bed.add(mesh(box(0.9, 0.14, 0.4), toon("#f4f2ee"), V(0, 0.82, -0.75), { cast: true }));
    bed.add(mesh(box(1.07, 0.06, 1.2), toon("#7fb3e0"), V(0, 0.78, 0.35)));
    for (const [x, z] of [[-0.5, -1], [0.5, -1], [-0.5, 1], [0.5, 1]]) bed.add(mesh(box(0.06, 0.5, 0.06), toon("#9aa0aa"), V(x, 0.25, z)));
    bed.add(mesh(box(1.1, 0.9, 0.06), toon("#9aa0aa"), V(0, 0.95, -1.05)));
    bed.position.set(HX + 1.5, 0, -2.0); R.add(bed);
    // soro
    R.add(stick(V(HX + 0.6, 0, -2.6), V(HX + 0.6, 2.0, -2.6), 0.025, toon("#9aa0aa")));
    R.add(mesh(box(0.22, 0.32, 0.08), new THREE.MeshToonMaterial({ color: "#d6ecff", gradientMap: gm, transparent: true, opacity: 0.85 }), V(HX + 0.6, 1.85, -2.52)));
    // escada que "aparece" no hospital
    this.popLadder = stepLadder(); this.popLadder.position.set(HX - 1.45, 0, -1.3); this.popLadder.rotation.y = 0.5; R.add(this.popLadder);

    // ============ PRÉ-HISTÓRIA (x + 1000) ============
    const grass = canvasTex(512, 512, (g) => {
      g.fillStyle = "#8fb84a"; g.fillRect(0, 0, 512, 512);
      for (let i = 0; i < 900; i++) { g.strokeStyle = i % 3 ? "rgba(70,110,30,.35)" : "rgba(220,230,120,.35)"; g.lineWidth = 3; const x = (i * 97) % 512, y = (i * 211) % 512; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 4, y - 14); g.stroke(); }
    }, [30, 30]);
    R.add(mesh(new THREE.PlaneGeometry(600, 600).rotateX(-Math.PI / 2), new THREE.MeshToonMaterial({ map: grass, gradientMap: gm }), V(PX, 0, -150)));
    // paredão de pedra com a caverna lá no alto
    const rock = toon("#a8927a");
    R.add(mesh(box(16, 7, 5), rock, V(PX - 3, 3.5, -12), { cast: true }));
    R.add(mesh(box(6, 3, 4.6), toon("#9a8470"), V(PX + 6, 1.5, -12.5), { cast: true }));
    R.add(mesh(box(3.2, 0.35, 1.4), toon("#8f7a66"), V(PX - 1.5, 4.0, -9.0), { cast: true }));
    const caveHole = mesh(new THREE.CircleGeometry(1.0, 24), toon("#231a20"), V(PX - 1.5, 5.0, -9.48)); caveHole.scale.set(1, 0.85, 1); R.add(caveHole);
    // árvore alta com frutas
    const T1 = new THREE.Group();
    T1.add(mesh(new THREE.CylinderGeometry(0.26, 0.38, 6, 10), toon("#6b4a32"), V(0, 3, 0), { cast: true }));
    for (const [x, y, z, s] of [[0, 6.6, 0, 1.9], [1.2, 6.0, 0.4, 1.3], [-1.1, 6.1, -0.2, 1.35], [0.3, 7.5, -0.3, 1.2]]) T1.add(mesh(new THREE.SphereGeometry(s, 16, 12), toon("#3f8f3a"), V(x, y, z), { cast: true }));
    for (let i = 0; i < 9; i++) {
      const a = i * 2.39, fr = mesh(new THREE.SphereGeometry(0.16, 12, 8), toon("#f0902a"), V(Math.cos(a) * 1.6, 5.4 + (i % 3) * 0.35, Math.sin(a) * 1.0 + 0.9), { cast: true });
      T1.add(fr); this.fruits.push(fr);
    }
    T1.position.set(PX + 2.1, 0, -3); R.add(T1);
    for (const [x, z, s, c] of [[PX - 9, -6, 1.5, "#4f9a3c"], [PX + 9, -7, 1.7, "#5aa040"], [PX - 14, -2, 1.3, "#4a8f38"], [PX + 14, -3, 1.4, "#4f9a3c"], [PX + 30, -9, 1.6, "#5aa040"]] as [number, number, number, string][]) R.add(tree(x, z, s, c));
    for (const [x, z, s] of [[PX - 3.5, -4.5, 1], [PX + 4, -5.2, 0.9], [PX + 6.5, -1.5, 0.8], [PX - 6, -1.5, 1.1], [PX + 17, -4, 1]]) R.add(bush(x, z, s, "#4a8f3a"));
    for (const [x, z, s] of [[PX - 2.2, -1.6, 0.35], [PX + 5.2, -3.4, 0.45], [PX + 3.3, 0.6, 0.25]]) R.add(mesh(new THREE.DodecahedronGeometry(s, 0), toon("#9a948c"), V(x, s * 0.6, z), { cast: true }));
    for (const [x, z, s, c] of [[PX - 70, -160, 45, "#7aa7a0"], [PX + 20, -190, 60, "#86b0a8"], [PX + 90, -170, 50, "#7aa7a0"]] as [number, number, number, string][]) R.add(mesh(new THREE.ConeGeometry(s, s * 1.2, 7), toon(c), V(x, s * 0.6, z)));
    // fogueira com a mulher das cavernas
    for (let i = 0; i < 5; i++) R.add(stick(V(PX + 5.6 + Math.cos(i * 1.26) * 0.45, 0.02, -1.0 + Math.sin(i * 1.26) * 0.45), V(PX + 5.6, 0.32, -1.0), 0.05, toon("#5a3b24")));
    for (const [s, c] of [[0.34, "#ff7a2a"], [0.22, "#ffd04a"]] as [number, string][]) {
      const fl = mesh(new THREE.ConeGeometry(s, s * 2.6, 10), new THREE.MeshBasicMaterial({ color: c, toneMapped: false }), V(PX + 5.6, s * 1.3, -1.0), { noink: true });
      (fl.material as THREE.MeshBasicMaterial).color.multiplyScalar(1.6);
      this.fire.push(fl); R.add(fl);
    }
    // tronco (cenas 4-5) e machado de pedra
    this.log = logWithNotches(LOG_L, LOG_R, 6); R.add(this.log.g);
    this.axe = stoneAxe();
    // cabana (cena 6)
    const hutTex = canvasTex(256, 256, (g) => {
      g.fillStyle = "#b98a5a"; g.fillRect(0, 0, 256, 256);
      for (let i = 0; i < 60; i++) { g.fillStyle = i % 2 ? "rgba(90,60,30,.25)" : "rgba(240,200,150,.25)"; g.fillRect((i * 53) % 256, (i * 97) % 256, 26, 10); }
    }, [3, 1]);
    R.add(mesh(new THREE.CylinderGeometry(2.4, 2.5, 3.7, 28), toonTex(hutTex), V(CX + 4.15, 1.85, -3), { cast: true }));
    R.add(mesh(new THREE.ConeGeometry(3.2, 2.4, 28), toon("#d9b25a"), V(CX + 4.15, 4.9, -3), { cast: true }));
    R.add(mesh(box(0.1, 1.9, 1.0), toon("#3a2414"), V(CX + 1.72, 0.95, -0.9)));
    for (const [x, z, s] of [[CX - 4, -6, 1.4], [CX + 10, -7, 1.6], [CX - 9, -3, 1.3]]) R.add(tree(x, z, s, "#4f9a3c"));
    for (const [x, z, s] of [[CX - 1.5, -5.5, 1], [CX + 0.5, 0.8, 0.7], [CX + 8, -1, 0.9]]) R.add(bush(x, z, s, "#4a8f3a"));
    this.wood = straightLadder(LAD_L, 0.55, "#9a6a3a", 6); R.add(this.wood.g);

    // ============ BONECOS ============
    this.ze = new Char({ shirt: "#e2453c", skin: "#f1c7a0", hat: "cap", hatCol: "#2f5fa8" });
    // gesso na perna e faixa na cabeça (só depois da queda)
    this.cast = new THREE.Group();
    const gesso = mesh(new THREE.CylinderGeometry(0.075, 0.07, 0.3, 14), toon("#fbfaf6"), V(0, -0.15, 0), { cast: true });
    this.cast.add(gesso); this.ze.legR.mid.add(this.cast);
    this.bandage = new THREE.Group();
    for (const r of [0.7, -0.7]) {
      const patch = mesh(box(0.2, 0.06, 0.025), toon("#fbfaf6"), V(-0.2, 0.12, 0.19), { cast: true });
      patch.lookAt(V(-0.2, 0.12, 0.19).multiplyScalar(3)); patch.rotateZ(r); this.bandage.add(patch);
    } this.ze.head.add(this.bandage);
    this.nurse = new Char({ shirt: "#f4f6f8", skin: "#c99067", hat: "bun", hair: "#1f1612", collar: true });
    this.cave = new Char({ shirt: "#9a6b3c", skin: "#e9b98e", hat: "curly", hair: "#3a2418", mustache: true });
    this.cavewoman = new Char({ shirt: "#b8834a", skin: "#d9a57a", hat: "bun", hair: "#5a3b2a", skirt: true });
    // pintinhas de pele de bicho nas roupas pré-históricas
    for (const [ch, col] of [[this.cave, "#5a3a1e"], [this.cavewoman, "#7a4a24"]] as [Char, string][]) {
      for (let i = 0; i < 7; i++) {
        const a = i * 0.9 + 0.3, y = 0.15 + (i % 3) * 0.16;
        const sp = mesh(new THREE.SphereGeometry(0.045, 8, 6), toon(col), V(Math.sin(a) * 0.2, y, Math.cos(a) * 0.17)); sp.scale.set(1, 0.6, 0.35);
        sp.lookAt(V(Math.sin(a) * 2, y, Math.cos(a) * 2)); ch.body.add(sp);
      }
    }
    this.cave.hold.add(this.axe);
    R.add(this.ze.root, this.nurse.root, this.cave.root, this.cavewoman.root);
  }

  /** ponto no topo do tronco a s metros do pé, com o tronco inclinado em `ang` */
  logPoint(s: number, ang: number, side = 0) {
    const d = V(Math.cos(ang), Math.sin(ang), 0), nrm = V(-Math.sin(ang), Math.cos(ang), 0);
    return V(LOG_X, 0, LOG_Z + side).addScaledVector(d, s).addScaledVector(nrm, LOG_R * 0.9);
  }

  update(f: number, cam: THREE.PerspectiveCamera, scene: THREE.Scene): THREE.Vector3 {
    const t = f / FPS, s = shotAt(f);
    const c = camAt(f);
    cam.position.copy(c.pos); cam.up.set(0, 1, 0); cam.lookAt(c.look); cam.rotateZ(c.roll);
    cam.fov = c.fov; cam.near = 0.15; cam.far = 1500; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    cam.layers.enable(NOINK);
    // luz
    const golden = s.light === "golden";
    const [top, hor] = SKY[s.light];
    (skyMat.uniforms.top.value as THREE.Color).set(top); (skyMat.uniforms.hor.value as THREE.Color).set(hor);
    this.sky.position.copy(cam.position);
    this.hemi.color.set(golden ? "#ffd9b0" : "#dcecff"); this.hemi.groundColor.set(golden ? "#7a5a7a" : "#b49a78"); this.hemi.intensity = golden ? 0.85 : s.id === 2 ? 1.25 : 1.05;
    this.sun.color.set(golden ? "#ffb36b" : "#fff3e0"); this.sun.intensity = golden ? 2.6 : s.id === 2 ? 1.6 : 2.3;
    const focus = c.look.clone();
    const sunDir = golden ? V(0.45, 0.4, 0.8).normalize() : s.id === 2 ? V(-0.3, 0.8, 0.5).normalize() : V(0.45, 0.8, 0.4).normalize();
    this.sun.position.copy(focus).addScaledVector(sunDir, 120); this.sun.target.position.copy(focus);
    const sc = this.sun.shadow.camera; const Rr = golden ? 14 : 16;
    sc.left = -Rr; sc.right = Rr; sc.top = Rr; sc.bottom = -Rr; sc.near = 20; sc.far = 260; sc.updateProjectionMatrix();
    this.fog.color.set(hor); this.fog.near = golden ? 60 : 50; this.fog.far = golden ? 420 : 300;
    scene.fog = this.fog; scene.background = null;

    const blink = (i: number) => { const k = (Math.round(f) + i * 37) % 71; return k === 0 || k === 3 ? 0.5 : k === 1 || k === 2 ? 1 : 0; };
    const back = (x: number) => { const u = clamp01(x), c1 = 1.9, c3 = c1 + 1; return 1 + c3 * (u - 1) ** 3 + c1 * (u - 1) ** 2; };
    const gest = (t0: number, d = 0.32) => (t < t0 - 0.14 ? 0 : t < t0 ? -0.22 * sm((t - (t0 - 0.14)) / 0.14) : back((t - t0) / d));
    const flap = (a: number, b: number) => (t >= a && t < b ? Math.abs(Math.sin(t * 17)) : 0);
    const pop = (g: THREE.Object3D, t0: number, d = 0.32) => { const k = t < t0 ? 0 : backOut((t - t0) / d); g.visible = k > 0.001; g.scale.setScalar(Math.max(0.001, k)); };

    const Z = this.ze, N = this.nurse, C = this.cave, W = this.cavewoman;
    const pre = s.id >= 3 && s.id <= 6;
    Z.root.visible = !pre && (s.id !== 7 || t >= 32.2); N.root.visible = s.id === 2;
    C.root.visible = pre; W.root.visible = pre;
    for (const ch of [Z, C, W]) { ch.root.rotation.set(0, 0, 0); ch.root.position.y = 0; }
    this.cast.visible = s.id === 2; this.bandage.visible = s.id === 2 || s.id === 7;
    this.crates.forEach((cr) => (cr.visible = s.id === 1));
    this.popLadder.visible = false;
    this.metal.visible = this.stone.visible = this.concrete.visible = false;
    this.axe.visible = s.id === 5 && t < 17.85;
    this.log.g.visible = s.id === 4 || s.id === 5;
    this.wood.g.visible = s.id === 6;
    const flick = 1 + Math.sin(t * 23) * 0.12 + Math.sin(t * 37) * 0.08;
    this.fire.forEach((fl, i) => fl.scale.set(1, flick + i * 0.05, 1));
    // mulher das cavernas perto da fogueira: olha, aponta e ri
    W.root.position.set(PX + 6.6, 0, -0.4); W.root.rotation.y = -1.0;
    const wl = (s.id === 4 && t > T.dificeis) || (s.id === 6 && t > T.tombar + 0.1);
    W.pose({ t, face: wl ? "laugh" : s.id === 3 ? "smile" : "neutral", blink: blink(9), hop: wl ? Math.abs(Math.sin(t * 10)) * 0.04 : 0, fwdR: wl ? 1.2 : 0, elbowR: 0.3, lean: wl ? 0.12 : 0 });

    if (s.id === 1) {
      // Zé em cima dos caixotes, esticando os braços pro telhado; os caixotes balançam e ele cai de costas
      const wob = t < T.mas1 ? Math.sin(t * 13) * 0.05 * ei(t / T.mas1) : 0;
      const fall = clamp01((t - T.mas1) / (T.cai - T.mas1));
      this.crates[1].rotation.z = wob * 0.6 + ei(fall) * 0.9; this.crates[1].position.set(1.62 + ei(fall) * 0.55, 0.9 - ei(fall) * 0.6, -2.02);
      this.crates[0].rotation.z = wob * 0.25;
      Z.root.position.set(1.6 + wob * 0.6, lerp(1.2, 0.0, ei(fall)), lerp(-2.0, -0.6, fall));
      Z.root.rotation.set(ei(fall) * 1.45, Math.PI, wob);
      const land = t >= T.cai;
      Z.pose({ t, face: t < T.mas1 - 0.15 ? "proud" : "shock", blink: blink(1), fwdL: t < T.mas1 ? 2.75 + Math.sin(t * 11) * 0.1 : 2.4, fwdR: t < T.mas1 ? 2.85 + Math.sin(t * 11 + 1) * 0.1 : 2.6,
        elbowL: 0.2, elbowR: 0.2, lean: wob * 2, squash: land ? 0.12 * (1 - clamp01((t - T.cai) / 0.25)) : 0, nod: t < T.mas1 ? -0.3 : 0.2, armL: 0.3 + fall * 0.6, armR: 0.3 + fall * 0.6 });
      if (t < T.mas1) { Z.legL.root.rotation.x = 0.05; Z.legR.root.rotation.x = -0.15 + Math.sin(t * 9) * 0.1; }
    } else if (s.id === 2) {
      // hospital: gesso e faixa; "Mas calma" (mão levantada), "construir" (esfrega as mãos), "escada!" — ela aparece com um pop
      Z.root.position.set(HX - 0.2, 0, -0.9); Z.root.rotation.y = 0.15;
      const calm = gest(T.calma - 0.05, 0.3) * (t < T.construir - 0.2 ? 1 : Math.max(0, 1 - (t - T.construir + 0.2) / 0.3));
      const rub = t >= T.construir - 0.1 && t < T.escada1 - 0.3 ? 1 : 0;
      const cheer = t >= T.escada1 - 0.03;
      const cg = gest(T.escada1, 0.3);
      Z.pose({ t, face: cheer ? "cheer" : t < T.calma - 0.1 ? "neutral" : "talk", mouth: flap(T.calma - 0.1, T.escada1 - 0.1), blink: blink(1),
        fwdR: calm * 1.5 + rub * (1.0 + Math.sin(t * 22) * 0.12), fwdL: rub * (1.0 - Math.sin(t * 22) * 0.12), armR: cheer ? 0.25 + cg * 2.3 : 0.18 - rub * 0.35, armL: cheer ? 0.25 + cg * 2.3 : 0.18 - rub * 0.35,
        elbowR: calm * 0.3 + rub * 1.5 + 0.2, elbowL: rub * 1.5 + 0.25, tilt: t < T.calma ? -0.1 : 0, hop: cheer ? Math.max(0, Math.sin((t - T.escada1) * 9)) * 0.06 * (t < T.escada1 + 0.7 ? 1 : 0) : 0, lean: cheer ? 0.08 : 0 });
      Z.legR.root.rotation.x = -0.05; Z.legR.mid.rotation.x = 0.05; // perna de gesso dura
      N.root.position.set(HX + 0.85, 0, -1.9); N.root.rotation.y = -0.6;
      N.pose({ t, face: cheer ? "shock" : "smile", blink: blink(4), fwdL: 0.9, elbowL: 1.3, lean: cheer ? 0.14 : 0, hop: cheer && t < T.escada1 + 0.3 ? Math.sin(((t - T.escada1) / 0.3) * Math.PI) * 0.06 : 0 });
      pop(this.popLadder, T.escada1 - 0.06);
      this.popLadder.rotation.y = 0.5 + (1 - clamp01((t - T.escada1) / 0.4)) * 1.2;
    } else if (s.id === 3) {
      // homem das cavernas debaixo da árvore: olha pras frutas lá em cima e pula tentando alcançar
      C.root.position.set(PX + 0.15, 0, -1.5); C.root.rotation.y = 0.45;
      const jumping = t >= T.alcancar - 0.25 && t < T.altos + 0.3;
      const jp = jumping ? Math.abs(Math.sin((t - T.alcancar + 0.25) * 6.5)) : 0;
      C.pose({ t, face: jumping ? "talk" : t > T.altos + 0.3 ? "shock" : "neutral", mouth: jumping ? jp : 0, blink: blink(2), nod: -0.45, hop: jp * 0.4, squash: jumping ? (0.5 - jp) * 0.1 : 0,
        fwdL: jumping ? 2.6 + jp * 0.3 : 0.4, fwdR: jumping ? 2.8 : 0.3, elbowL: 0.2, elbowR: 0.2, lean: 0.12 });
      C.root.rotation.y = 0.45 - (t > T.abrigos - 0.2 ? sm((t - T.abrigos + 0.2) / 0.3) * 1.5 : 0);
    } else if (s.id === 4) {
      // pega o tronco, encosta inclinado na árvore, sobe... o tronco gira de lado e ele cai
      const lift = sm((t - T.troncos) / (T.inclinados - T.troncos));
      const climb = clamp01((t - T.mas3) / (T.instaveis - T.mas3 + 0.25));
      const wobT = t - T.instaveis;
      const roll = wobT > 0 ? Math.sin(wobT * 18) * 0.12 * clamp01(wobT / 0.2) + (wobT > 0.45 ? ei((wobT - 0.45) / 0.35) * 0.9 : 0) : 0;
      const ang = lerp(0.0, LEAN, lift);
      this.log.g.position.set(LOG_X, ang < 0.01 ? LOG_R : LOG_R * (1 - lift), LOG_Z);
      this.log.g.rotation.set(roll, 0, ang);
      this.log.notches.forEach((n) => (n.visible = false));
      const fallT = wobT - 0.55;
      if (t < T.mas3 - 0.2) {
        // carregando: anda até o pé do tronco e levanta a ponta
        const tip = this.logPoint(Math.min(LOG_L - 0.3, 1.0 + lift * 1.2), ang);
        C.root.position.set(lerp(PX - 1.6, PX + 0.5 + lift * 0.3, sm((t - T.primeira) / 1.0)), 0, LOG_Z + 1.0);
        C.root.rotation.y = Math.PI / 2 - 0.4;
        const carry = t > T.troncos - 0.2;
        C.pose({ t, walk: t < T.primeira + 1.0 ? t * 1.8 : undefined, face: t > T.inclinados ? "proud" : carry ? "talk" : "smile", mouth: carry && t < T.inclinados ? Math.abs(Math.sin(t * 9)) * 0.5 : 0, blink: blink(2),
          fwdL: carry ? 1.6 + lift * 0.9 : 0, fwdR: carry ? 1.6 + lift * 0.9 : 0, elbowL: 0.4, elbowR: 0.4, lean: carry ? 0.1 : 0, squash: carry && lift < 1 ? 0.04 : 0 });
        void tip;
      } else if (fallT < 0) {
        // subindo de quatro no tronco
        const p = this.logPoint(0.3 + climb * 1.5, ang);
        const side = V(0, 0, 0).set(0, 0, 1).multiplyScalar(Math.sin(roll) * 0.6);
        C.root.position.copy(p).add(side);
        C.root.rotation.set(-0.15, Math.PI / 2, 0.35 + roll * 2);
        const ph = climb * 6;
        C.pose({ t, face: wobT > 0 ? "shock" : "proud", blink: blink(2), fwdL: 2.0 + Math.sin(ph * Math.PI) * 0.4, fwdR: 2.0 - Math.sin(ph * Math.PI) * 0.4, elbowL: 0.6, elbowR: 0.6, lean: -0.35, armL: wobT > 0 ? 1.2 : 0.3, armR: wobT > 0 ? 1.2 : 0.3 });
        C.legL.root.rotation.x = -0.8 + Math.sin(ph * Math.PI) * 0.5; C.legL.mid.rotation.x = 1.1;
        C.legR.root.rotation.x = -0.8 - Math.sin(ph * Math.PI) * 0.5; C.legR.mid.rotation.x = 1.1;
      } else {
        // caiu de bunda no chão
        const k = clamp01(fallT / 0.3);
        const p0 = this.logPoint(1.8, ang);
        C.root.position.set(lerp(p0.x, PX + 0.3, k), Math.max(0, lerp(p0.y, 0, ei(k))), lerp(p0.z, LOG_Z + 1.4, k));
        C.root.rotation.set(0, lerp(Math.PI / 2, 0.6, k), lerp(0.4, 0, k));
        const landed = k >= 1, bt = fallT - 0.3;
        C.pose({ t, face: "shock", blink: 0, armL: 1.3, armR: 1.3, elbowL: 0.4, elbowR: 0.4, hop: landed && bt < 0.3 ? Math.sin((bt / 0.3) * Math.PI) * 0.08 : 0, squash: landed ? 0.15 * (1 - clamp01(bt / 0.3)) : 0, lean: 0.25 });
        C.legL.root.rotation.x = -1.4; C.legR.root.rotation.x = -1.3; C.legL.mid.rotation.x = 0.3; C.legR.mid.rotation.x = 0.4;
        if (landed) C.root.position.y = -0.45;
      }
    } else if (s.id === 5) {
      // entalhes: machadadas no tronco deitado, aparecem os degraus; tronco em pé; sobe; escorrega num degrau torto
      const hits = [16.25, 16.62, 16.98, 17.3, 17.55, 17.8];
      const upT = clamp01((t - 17.85) / 0.25);
      const ang = lerp(0, LEAN, sm(upT));
      this.log.g.position.set(LOG_X, LOG_R * (1 - sm(upT)), LOG_Z);
      const slip = t >= T.irregulares - 0.05;
      this.log.g.rotation.set(slip ? Math.sin((t - T.irregulares) * 22) * 0.04 * Math.max(0, 1 - (t - T.irregulares) / 0.6) : 0, 0, ang);
      this.log.notches.forEach((n, i) => {
        const nt = hits[i]; const k = t < nt ? 0 : backOut((t - nt) / 0.2);
        n.visible = k > 0.001; n.scale.setScalar(Math.max(0.001, k));
        n.rotation.z = (i % 2 ? 0.25 : -0.2) * (i === 3 ? 2 : 1); // degraus tortos de propósito
        n.position.y = LOG_R * (0.9 + (i % 3) * 0.08);
      });
      if (t < 17.95) {
        // ajoelhado ao lado do tronco, batendo com o machado
        const near = hits.reduce((a, h) => (t >= h - 0.22 && t < h + 0.14 ? h : a), -1);
        const sw = near < 0 ? 0 : t < near ? -sm((t - near + 0.22) / 0.22) : sm(1 - (t - near) / 0.14);
        const ix = Math.max(0, hits.findIndex((h) => t < h + 0.2));
        C.root.position.set(LOG_X + 0.45 + ix * 0.3, 0, LOG_Z - 0.7); C.root.rotation.y = 0.15;
        C.pose({ t, face: near > 0 ? "talk" : "proud", mouth: near > 0 ? 0.6 : 0, blink: blink(2), fwdR: 1.6 - sw * 1.3, elbowR: 0.3 + sw * 0.4, fwdL: 0.6, elbowL: 0.8, lean: -0.3, nod: 0.3, hop: 0, squash: near > 0 && t > near ? 0.05 : 0 });
        C.root.position.y = -0.22; C.legL.root.rotation.x = -1.3; C.legL.mid.rotation.x = 1.6; C.legR.root.rotation.x = -0.4; C.legR.mid.rotation.x = 2.0;
      } else {
        // sobe pisando nos entalhes
        const step = clamp01((t - T.apoios + 0.05) / (T.mas4 - T.apoios + 0.05));
        let sAlong = 0.55 + Math.floor(step * 3.999) * 0.66 + (step * 4 % 1) * 0.66 * 0.0;
        const drop = slip ? sm((t - T.irregulares) / 0.18) : 0;
        sAlong -= drop * 0.66;
        const p = this.logPoint(sAlong + 0.05, ang);
        C.root.position.copy(p);
        C.root.rotation.set(0, Math.PI / 2, 0.15);
        const stepPh = (step * 4) % 1;
        const ouch = t >= T.desconf - 0.1;
        C.pose({ t, face: ouch ? "shock" : slip ? "shock" : "proud", blink: blink(2), fwdL: 2.2 + Math.sin(stepPh * Math.PI) * 0.3, fwdR: 2.4 - Math.sin(stepPh * Math.PI) * 0.3, elbowL: 0.5, elbowR: 0.5, lean: -0.3 + (slip ? Math.sin((t - T.irregulares) * 14) * 0.08 : 0),
          tilt: ouch ? Math.sin(t * 18) * 0.1 : 0, hop: !slip ? Math.sin(stepPh * Math.PI) * 0.08 : 0, armL: slip ? 0.6 : 0.2 });
        C.legL.root.rotation.x = -0.9 + Math.sin(stepPh * Math.PI) * 0.4; C.legL.mid.rotation.x = 1.2;
        C.legR.root.rotation.x = ouch ? -1.6 + Math.sin(t * 20) * 0.15 : -0.3; C.legR.mid.rotation.x = ouch ? 1.8 : 0.5;
      }
    } else if (s.id === 6) {
      // escada de madeira: trilhos chegam, degraus aparecem; sobe todo orgulhoso; o pé escorrega e ela tomba
      const sl = clamp01((t - T.escorregar) / (T.tombar - T.escorregar + 0.25));
      const d = lerp(1.15, LAD_L, ei(sl));
      const phi = Math.asin(Math.min(1, d / LAD_L));
      const baseX = WALL_X - d;
      this.wood.g.position.set(baseX, 0, -3);
      this.wood.g.rotation.set(0, 0, -phi);
      const rk = sm((t - T.duas + 0.1) / 0.55);
      this.wood.rails.forEach((r, i) => { r.position.z = (i ? 1 : -1) * lerp(3.5, 0.275, rk); r.visible = t > T.duas - 0.15; });
      this.wood.rungs.forEach((r, i) => pop(r, T.pequenas + i * 0.13, 0.25));
      const dir = V(Math.sin(phi), Math.cos(phi), 0), nrm = V(-Math.cos(phi), Math.sin(phi), 0);
      const climbS = sm((t - T.agora) / (T.verdade - T.agora - 0.05)) * 2.1;
      const onLadder = t >= T.agora - 0.1;
      const hit = t >= T.tombar + 0.15;
      if (!onLadder) {
        // olhando a escada se montar, mãos na cintura
        C.root.position.set(WALL_X - 2.1, 0, -1.5); C.root.rotation.y = 1.6;
        C.pose({ t, face: t > T.madeira ? "grin" : "smile", blink: blink(2), armL: 0.6, armR: 0.6, elbowL: 1.9, elbowR: 1.9, fwdL: -0.2, fwdR: -0.2, tilt: Math.sin(t * 2) * 0.08, nod: -0.15 });
      } else if (!hit) {
        const p = V(baseX, 0, -3).addScaledVector(dir, climbS + 0.05).addScaledVector(nrm, 0.16);
        C.root.position.copy(p);
        C.root.rotation.set(0, Math.PI / 2, -phi * 0.6);
        const ph = climbS * 2.2;
        const top = t >= T.verdade - 0.1;
        const fall = sl > 0;
        C.pose({ t, face: fall ? "shock" : top ? "cheer" : "proud", blink: blink(2), fwdL: top && !fall ? 2.5 : 2.6 + Math.sin(ph * Math.PI) * 0.3, fwdR: top && !fall ? 0.3 : 2.6 - Math.sin(ph * Math.PI) * 0.3,
          armR: top && !fall ? 2.6 + Math.sin(t * 9) * 0.15 : fall ? 1.4 : 0.15, armL: fall ? 1.4 : 0.15, elbowL: 0.4, elbowR: 0.3, lean: -0.1 });
        if (top && !fall) C.root.rotation.y = Math.PI / 2 - 0.9;
        C.legL.root.rotation.x = -0.7 + Math.sin(ph * Math.PI) * 0.45; C.legL.mid.rotation.x = 1.0;
        C.legR.root.rotation.x = -0.7 - Math.sin(ph * Math.PI) * 0.45; C.legR.mid.rotation.x = 1.0;
      } else {
        // estatelado no chão
        const bt = t - T.tombar - 0.15;
        C.root.position.set(WALL_X - 2.0, 0.12, -2.5); C.root.rotation.set(-Math.PI / 2 + 0.1, 0.3, 0);
        C.pose({ t, face: "shock", blink: bt > 0.6 ? blink(2) : 0, armL: 1.4, armR: 1.3, elbowL: 0.3, elbowR: 0.3, squash: 0.1 * (1 - clamp01(bt / 0.3)), lean: 0 });
        C.legL.root.rotation.x = -0.3; C.legR.root.rotation.x = 0.2;
      }
    } else if (s.id === 7) {
      // tempos modernos: o Zé (de faixa na cabeça) entra; aparecem a escada de metal, a de pedra e a de concreto; e agora?
      const wk = clamp01((t - T.com) / 1.9);
      Z.root.position.set(4.3, 0, 1.8);
      const turn = sm((t - T.mas6 + 0.15) / 0.35);
      Z.root.rotation.y = lerp(0.6, 1.19, turn);
      const thinking = t >= T.mas6 - 0.05 && t < T.seguranca - 0.05;
      const idea = t >= T.seguranca - 0.05;
      const ig = gest(T.seguranca - 0.05, 0.3);
      const looking = !thinking && !idea && t > T.com + 1.9;
      const lookAt = t < T.pedra ? -0.2 : t < T.concreto + 0.2 ? 0.4 : 0.8;
      Z.pose({ t, face: idea ? "talk" : thinking ? "neutral" : looking ? (t > T.metal ? "grin" : "smile") : "smile", mouth: idea ? flap(T.seguranca - 0.05, 34.9) : 0, blink: blink(1),
        fwdR: thinking ? 2.1 : idea ? 0.4 + ig * 2.3 : 0, elbowR: thinking ? 2.3 : idea ? 0.3 : 0.25, fwdL: thinking ? 1.0 : 0, elbowL: thinking ? 1.6 : 0.25, armR: idea ? 0.25 : 0.18,
        tilt: thinking ? 0.18 + Math.sin(t * 3) * 0.03 : looking ? lookAt * 0.15 : 0, nod: thinking ? 0.08 : 0, hop: idea && t < T.seguranca + 0.3 ? Math.sin(((t - T.seguranca + 0.05) / 0.35) * Math.PI) * 0.06 : 0 });
      if (looking) Z.head.rotation.y = -1.0 + lookAt * 0.4; else Z.head.rotation.y = 0;
      pop(this.metal, T.metal - 0.06);
      pop(this.stone, T.pedra - 0.06);
      pop(this.concrete, T.concreto - 0.04);
    }
    if (s.id !== 7) Z.head.rotation.y = 0;
    return focus;
  }
}

// ------------------------------------------------------------------ câmera
type Cam = { pos: THREE.Vector3; look: THREE.Vector3; fov: number; roll: number };
type Key = { t: number; pos: [number, number, number]; look: [number, number, number]; fov: number; roll?: number };
const KEYS: Record<number, Key[]> = {
  1: [
    { t: 0.0, pos: [5.0, 2.1, 3.4], look: [1.4, 2.2, -2.0], fov: 46 },
    { t: 1.4, pos: [4.4, 2.0, 2.7], look: [1.5, 2.1, -1.9], fov: 42 },
    { t: 2.1, pos: [4.5, 1.9, 3.3], look: [1.3, 0.45, -0.1], fov: 46, roll: -0.05 },
  ],
  2: [
    { t: 2.1, pos: [HX + 0.4, 1.55, 4.4], look: [HX + 0.1, 1.2, -1.2], fov: 42 },
    { t: 4.3, pos: [HX + 0.2, 1.5, 3.4], look: [HX - 0.1, 1.25, -1.0], fov: 38 },
    { t: 6.4, pos: [HX - 0.1, 1.45, 3.0], look: [HX - 0.5, 1.2, -1.0], fov: 37 },
    { t: 6.95, pos: [HX - 0.3, 1.5, 3.3], look: [HX - 0.7, 1.15, -1.0], fov: 41, roll: 0.04 },
  ],
  3: [
    { t: 6.95, pos: [PX - 2.2, 1.25, 4.4], look: [PX + 1.2, 1.5, -2.2], fov: 44 },
    { t: 9.3, pos: [PX - 1.9, 1.15, 3.9], look: [PX + 1.3, 1.9, -2.4], fov: 42 },
    { t: 10.1, pos: [PX - 1.7, 1.0, 3.7], look: [PX + 1.4, 5.3, -3.8], fov: 52 },
    { t: 10.9, pos: [PX - 1.8, 1.05, 3.8], look: [PX - 0.6, 4.6, -8.5], fov: 50, roll: -0.03 },
  ],
  4: [
    { t: 10.88, pos: [PX - 0.8, 1.7, 4.6], look: [PX + 0.2, 1.1, -2.6], fov: 46 },
    { t: 13.4, pos: [PX - 0.4, 1.9, 4.2], look: [PX + 0.7, 1.7, -2.8], fov: 44 },
    { t: 14.4, pos: [PX - 0.3, 2.0, 3.9], look: [PX + 0.8, 1.9, -2.8], fov: 41 },
    { t: 15.53, pos: [PX - 0.5, 1.6, 4.3], look: [PX + 0.4, 0.9, -2.4], fov: 45, roll: 0.05 },
  ],
  5: [
    { t: 15.53, pos: [PX + 0.6, 1.5, 3.2], look: [PX + 1.4, 0.4, -2.8], fov: 44 },
    { t: 17.8, pos: [PX + 0.9, 1.4, 2.8], look: [PX + 1.8, 0.5, -2.8], fov: 42 },
    { t: 18.0, pos: [PX - 0.6, 1.9, 4.3], look: [PX + 0.7, 1.6, -2.8], fov: 46 },
    { t: 19.6, pos: [PX - 0.4, 2.0, 3.8], look: [PX + 0.8, 1.9, -2.8], fov: 42 },
    { t: 21.13, pos: [PX - 0.2, 2.0, 3.3], look: [PX + 0.8, 1.9, -2.8], fov: 37 },
  ],
  6: [
    { t: 21.13, pos: [CX - 1.6, 1.9, 5.6], look: [CX + 0.9, 1.6, -2.8], fov: 46 },
    { t: 24.3, pos: [CX - 1.3, 2.0, 5.0], look: [CX + 1.0, 1.8, -2.8], fov: 44 },
    { t: 25.6, pos: [CX - 1.1, 2.5, 4.6], look: [CX + 1.2, 2.6, -2.9], fov: 42 },
    { t: 26.7, pos: [CX - 1.0, 2.5, 4.4], look: [CX + 1.2, 2.6, -2.9], fov: 40 },
    { t: 27.5, pos: [CX - 1.6, 1.7, 5.4], look: [CX + 0.0, 0.8, -2.6], fov: 46, roll: -0.05 },
    { t: 27.9, pos: [CX - 1.6, 1.65, 5.2], look: [CX + 0.0, 0.7, -2.6], fov: 45, roll: -0.05 },
  ],
  7: [
    { t: 27.89, pos: [7.6, 1.85, 3.1], look: [1.2, 1.0, -0.9], fov: 46 },
    { t: 32.15, pos: [7.2, 1.78, 2.9], look: [1.2, 1.05, -0.9], fov: 44 },
    { t: 32.2, pos: [6.75, 1.62, 2.8], look: [4.3, 1.38, 1.8], fov: 40 },
    { t: 35.4, pos: [6.5, 1.58, 2.7], look: [4.3, 1.4, 1.8], fov: 36, roll: 0.03 },
  ],
};
/** cortes secos dentro da cena */
const CUTS = new Set([18.0, 32.2]);
const KICKS = [T.cai, T.escada1, T.dificeis + 0.32, T.irregulares + 0.1, T.tombar + 0.15, T.metal, T.pedra, T.concreto];
export const camAt = (f: number): Cam => {
  const t = f / FPS, s = shotAt(f), ks = KEYS[s.id];
  let i = 0;
  while (i < ks.length - 1 && t >= ks[i + 1].t) i++;
  const a = ks[i], b = ks[Math.min(i + 1, ks.length - 1)];
  let u = b.t > a.t ? (t - a.t) / (b.t - a.t) : 0;
  if (CUTS.has(b.t)) u = 0;
  const w = sm(u);
  const L = (x: [number, number, number], y: [number, number, number]) => V(lerp(x[0], y[0], w), lerp(x[1], y[1], w), lerp(x[2], y[2], w));
  const kick = KICKS.reduce((acc, k) => { const d = t - k; return d >= 0 && d < 0.23 ? acc + (1 - d / 0.23) * 0.035 * (Math.round(d * FPS) % 2 ? 1 : -1) : acc; }, 0);
  const pos = L(a.pos, b.pos); pos.x += kick; pos.y += kick * 0.5;
  return { pos, look: L(a.look, b.look), fov: lerp(a.fov, b.fov, w), roll: lerp(a.roll ?? 0, b.roll ?? 0, w) };
};
/** foco da lente: a cabeça do boneco principal */
export const focusAt = (f: number, world: EscadaWorld): THREE.Vector3 => {
  const s = shotAt(f);
  const head = (ch: Char) => ch.head.getWorldPosition(new THREE.Vector3());
  if (s.id >= 3 && s.id <= 6) return head(world.cave);
  return head(world.ze);
};
/** desfoque de fundo por cena (px a 1080 de largura) */
export const cInfAt = (f: number) => {
  const s = shotAt(f), t = f / FPS;
  if (s.id === 3 && t > 9.6) return 2;
  if (s.id === 7) return t >= 32.2 ? 12 : 5;
  return ({ 1: 7, 2: 10, 3: 8, 4: 8, 5: 10, 6: 7 } as Record<number, number>)[s.id] ?? 8;
};
export type { Pose };
