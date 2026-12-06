// "O café e os cinco gatos" — short 3D de ~108 s (06/12/2026), skill desenho-animado, partindo do projeto dos gatos.
// Lugares num mundo só: casa (origem), rua (x+300), floresta (x+600), quintal da escavação (x+900), neve do outro lado
// da Terra (x+1200), túnel do tempo (x+20000), Big Bang (x+22000), globo (x+30000), borda do universo (x+40000) e o
// zoom cósmico (x+50000). Tempos das palavras: voz/words.json.
import * as THREE from "three";
import { Char, toon } from "./chars";
import { Cat, CatPose, CatFace } from "./cat";
import { Turtle, Beast, Quark, gluon, stretch, deadRat } from "./beasts";
import { NOINK } from "../pisa/ink";
import { V, mesh, box, unlit, glowMat, sprite, planks, tiles, grassTex, toonTex, SKYTEX, windowAt, plant, frame, desk, chair, canvasTex, Sky } from "./assets";
import {
  Light, SKY, skyMat, portalMat, cmbMat, bubbleTex, puffTex, dustTex, sparkTex, glowTex, swirlTex, thoughtTex, turtleIcon, catIcon, soulIcon,
  equationTex, galaxyTex, timerTex, markTex, earthTex, lonLat, coffeeJar, coffeeMaker, cup, coffeePot, spoon, broom, lantern, movingBox, b12,
  blender, miojo, sausage, sardine, pine, tree, bush, clock, boom, setBoom, Boom,
} from "./props";
import { WARP_OLD, WARP_NEW, TOTAL_NEW_S } from "./warp";

export const FPS = 30;
const TOTAL_OLD = 3255; // coreografia escrita para a narração antiga (108,5 s)
// a narração nova é mais lenta: todo o código abaixo continua no tempo antigo e o quadro novo é convertido (warp.ts)
export const TOTAL = Math.ceil(TOTAL_NEW_S * FPS);
const tab = (x: number, xs: number[], ys: number[]) => {
  const n = xs.length;
  if (x <= xs[0]) return ys[0] + (x - xs[0]);
  if (x >= xs[n - 1]) return ys[n - 1] + (x - xs[n - 1]);
  let lo = 0, hi = n - 1;
  while (hi - lo > 1) { const m = (lo + hi) >> 1; if (xs[m] <= x) lo = m; else hi = m; }
  return ys[lo] + ((x - xs[lo]) / (xs[hi] - xs[lo])) * (ys[hi] - ys[lo]);
};
/** quadro do vídeo novo -> quadro (fracionário) no tempo da coreografia antiga */
export const toOldF = (fNew: number) => tab(fNew / 30, WARP_NEW, WARP_OLD) * 30;
/** quadro antigo -> quadro novo (inteiro) */
const newF = (fOld: number) => Math.round(tab(fOld / 30, WARP_OLD, WARP_NEW) * 30);

// palavras (s) — voz/words.json
export const T = {
  acorda: 0.611, conturbada: 1.759, confusa: 2.444, cafe: 3.741, acabou: 4.037, po: 4.426, mercado: 5.648, mas: 6.481, porta: 7.333,
  gatos: 8.259, agitados: 8.815, saem: 9.944, casa: 10.5, missao: 11.593, resgatar: 12.111, cinco: 12.537,
  procurando: 13.056, encontra: 14.111, tartaruga: 14.519, conselhos: 15.574, so: 16.519, atende: 17.0, carcaca: 18.389, rato: 18.87,
  quinze: 19.426, quatro: 20.056, cinquenta: 20.704, vinte: 22.037, segundos: 22.444,
  depois: 23.037, rato2: 23.407, prece: 24.148, jabuti: 24.444, pre: 25.537, responder: 26.852, pergunta: 27.278, porque: 27.833, existimos: 28.037,
  sabe: 29.111, volta: 29.778, principio: 30.556, universo: 30.944, particulas: 32.074, quarks: 33.852, gluons: 34.389,
  descoberto: 34.944, existencia: 35.796, volta2: 36.593, futuro: 37.093, passado: 37.759, presente: 38.593, agora2: 39.185, futuro2: 39.593,
  alterado: 40.852, antigo: 41.5, passado2: 41.759,
  resposta: 42.907, falar: 43.833, tartaruga2: 44.278, porem: 44.926, velha: 45.852, antes: 46.926, onde: 47.333, gatos3: 48.185, morre: 48.852,
  javali: 50.593, branco: 51.667, outro: 52.556, planeta: 53.056, preguica: 53.852, jornada: 54.926, cava: 55.981, buraco: 56.296, terra: 57.333,
  duzentos: 58.204, colher: 59.426, vassoura: 59.981, metal: 60.407, atravessa: 60.907, planeta2: 61.463,
  chega: 62.759, mudou: 63.611, lugar: 63.889, borda: 65.019, observavel: 65.593,
  preguica2: 66.574, constroi: 67.907, minhoca: 68.648, miojo: 69.222, salsicha: 69.722, sardinha: 70.185, batido: 70.815, liquidificador: 71.259,
  energia: 72.519, vira: 73.148, minhoca2: 73.778,
  exige: 75.0, alma: 76.241, entregar: 76.907, lembra: 77.944, pega: 79.204, entrega: 80.037, come: 81.259,
  consumir: 82.556, transforma: 84.074, lobo: 84.537, ameaca: 85.481, destruir: 85.759, tecido: 86.463, realidade: 86.796,
  proteger: 87.444, usa: 88.63, golpe: 88.833, vitamina: 89.167, b12: 89.574, acaba: 90.222, todas: 91.5,
  sabedoria: 92.944, tudo: 94.574, menos: 94.759, gatos4: 95.907, vida: 97.204, nunca: 98.463,
  mercado2: 99.833, fechado: 100.241, chegar: 101.093, ve: 101.963, gatos5: 102.204, tomando: 102.757, cafe2: 103.165,
  acha: 103.85, doido: 104.369, repente: 105.109, apaga: 106.085,
};
export type Shot = { id: number; a: number; b: number; light: Light };
const fr = (s: number) => Math.round(s * FPS);
export const BS = [0, 3.05, 4.7, 7.2, 9.85, 10.9, 12.95, 16.4, 22.9, 28.65, 29.85, 30.8, 31.95, 34.9, 36.5, 38.4, 42.2, 44.85, 49.35, 53.5,
  55.4, 60.8, 61.85, 64.3, 66.4, 72.05, 74.25, 76.6, 82.0, 87.25, 89.95, 91.95, 96.45, 99.05, 100.85, 102.05, 103.6];
const B = BS.map(fr);
const LIGHTS: Light[] = ["day", "day", "day", "day", "day", "day", "day", "day", "golden", "golden", "tunnel", "plasma", "plasma", "plasma",
  "tunnel", "tunnel", "golden", "golden", "space", "golden", "day", "space", "golden", "space", "golden", "golden", "edge", "edge", "edge",
  "edge", "edge", "edge", "golden", "night", "night", "night", "night"];
export const SHOTS: Shot[] = LIGHTS.map((light, i) => ({ id: i + 1, a: B[i], b: i + 1 < B.length ? B[i + 1] : TOTAL_OLD + 999, light }));
// 1 acorda confuso | 2 acabou o pó | 3 vai pra porta, gatos agitados | 4 abre a porta (rua) | 5 os gatos fogem | 6 a missão
// 7 procura na floresta, acha a tartaruga | 8 o rato de 15d 04h 57m 23s | 9 dá o rato, a prece, "por que existimos?"
// 10 não sabe: volta no tempo | 11 túnel pra trás | 12 Big Bang | 13 quarks e glúons | 14 descobre | 15 túnel pra frente
// 16 os três "você" (passado, presente, futuro) | 17 de volta à tartaruga | 18 ela morre | 19 globo: o javali do outro lado
// 20 preguiça | 21 cava 200 anos | 22 o globo cortado | 23 sai na neve: o javali se mudou | 24 zoom até a borda do universo
// 25 liquidificador | 26 buraco de minhoca | 27 o javali exige a alma | 28 a alma da tartaruga | 29 vira lobo, a realidade racha
// 30 vitamina B12 | 31 o golpe | 32 sabe tudo, menos dos gatos | 33 procura a vida toda | 34 mercado fechado | 35 chega em casa
// 36 os gatos tomando café | 37 acha que ficou doido e apaga
const shotOld = (f: number) => SHOTS.find((s) => f >= s.a && f < s.b) ?? SHOTS[SHOTS.length - 1];
export const shotAt = (fNew: number) => shotOld(toOldF(fNew));
export const FLASHES = [B[5], B[10], B[11], B[14], B[16], B[21], B[23], B[26], fr(T.transforma), fr(T.acaba)].map(newF);
/** rachaduras na realidade (0..1) */
const crackOld = (f: number) => { const t = f / FPS; return clamp01((t - T.destruir) / 1.3) * (1 - clamp01((t - (T.acaba + 0.05)) / 0.45)); };
export const crackAt = (fNew: number) => crackOld(toOldF(fNew));
export const END_FADE: [number, number] = [newF(fr(T.apaga + 0.18)), newF(fr(T.apaga + 0.7))];

const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
const sm = (x: number) => { const u = clamp01(x); return u * u * u * (u * (6 * u - 15) + 10); };
const eo = (x: number) => 1 - (1 - clamp01(x)) ** 3;
const lerp = (a: number, b: number, u: number) => a + (b - a) * u;
const backOut = (x: number) => { const u = clamp01(x), c1 = 2.2, c3 = c1 + 1; return 1 + c3 * (u - 1) ** 3 + c1 * (u - 1) ** 2; };
const ST = 300, FO = 600, DG = 900, SN = 1200, TU = 20000, BB = 22000, GL = 30000, ED = 40000, ZO = 50000;

// ------------------------------------------------------------------ lugares
const BED = V(-2.6, 0, -1.6);
const ISL = V(1.6, 0, -1.2);
const TAB = V(1.3, 0, 1.45);
const DOOR = V(4, 0, 0.5);
const ROCK = V(FO, 0, -0.4);
const TURT = V(FO, 0.45, -0.4);
const YOU7 = V(FO - 0.78, 0, 0.42);
const HOLE = V(DG, 0, 0);
const HOLE2 = V(SN, 0, 0);
const DEN = V(SN + 1.8, 0, -2.0);
const TBL = V(SN - 0.45, 0, -0.55);
const PORT = V(SN + 1.0, 1.05, -0.6);
const MARKET_Z = 11;
const CATS = [
  { fur: "#f08a3a", belly: "#fff3e0", stripes: "#c8662a" },
  { fur: "#2a2730", belly: "#4a4650" },
  { fur: "#fbf8f2", belly: "#ffffff", ear: "#ff9ab4" },
  { fur: "#9aa0aa", belly: "#e8eaee", stripes: "#6f7680" },
  { fur: "#fbf8f2", belly: "#ffffff", patch: "#f08a3a" },
];
const EQS: [string, string][] = [["E=mc²", "#ffd23a"], ["π", "#7fd6ff"], ["∞", "#ff9ad8"], ["a²+b²", "#a8f59a"], ["Σ", "#ffb36b"], ["√2", "#c8b0ff"]];

const shutterTex = canvasTex(256, 256, (g) => { g.fillStyle = "#9aa3ad"; g.fillRect(0, 0, 256, 256); for (let i = 0; i < 16; i++) { g.fillStyle = i % 2 ? "#7e8792" : "#b4bcc6"; g.fillRect(0, i * 16, 256, 9); } });
const cartTex = canvasTex(256, 128, (g) => {
  g.fillStyle = "#2f8a4a"; g.fillRect(0, 0, 256, 128);
  g.strokeStyle = "#ffffff"; g.lineWidth = 10; g.lineJoin = "round";
  g.beginPath(); g.moveTo(70, 34); g.lineTo(92, 34); g.lineTo(108, 84); g.lineTo(176, 84); g.lineTo(190, 48); g.lineTo(98, 48); g.stroke();
  g.fillStyle = "#ffffff"; g.beginPath(); g.arc(114, 102, 9, 0, 7); g.arc(168, 102, 9, 0, 7); g.fill();
  g.fillStyle = "#ffd23a"; g.beginPath(); g.arc(214, 40, 14, 0, 7); g.fill();
});
const shelfTex = canvasTex(256, 256, (g) => {
  g.fillStyle = "#3a3040"; g.fillRect(0, 0, 256, 256);
  const cols = ["#e0322c", "#ffd23a", "#3b78c9", "#5bb07a", "#ff8a3a", "#f2f2f2"];
  for (let r = 0; r < 4; r++) { g.fillStyle = "#c9b48a"; g.fillRect(0, 56 + r * 64, 256, 8); for (let i = 0; i < 12; i++) { g.fillStyle = cols[(i + r * 3) % 6]; g.fillRect(8 + i * 20, 22 + r * 64, 14, 34); } }
});
const starsTex = canvasTex(256, 256, (g) => { const gr = g.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, "#0b1236"); gr.addColorStop(1, "#2c3f86"); g.fillStyle = gr; g.fillRect(0, 0, 256, 256); g.fillStyle = "#fff8d8"; for (let i = 0; i < 50; i++) g.fillRect((i * 97) % 256, (i * 53) % 256, 2, 2); });

// ------------------------------------------------------------------ o mundo
export class CafeWorld {
  root = new THREE.Group();
  sky: THREE.Mesh;
  hemi = new THREE.HemisphereLight("#dcecff", "#b49a78", 1.0);
  sun = new THREE.DirectionalLight("#fff3e0", 2.6);
  lamp = new THREE.PointLight("#ffc890", 0, 0, 1.4);
  fog = new THREE.Fog("#bcd6f0", 40, 260);
  focus = new THREE.Vector3(); cInf = 8; dbl = 0; blur = 0;
  me: Char; old: Char; kid: Char; cats: Cat[] = [];
  turtle: Turtle; soul: Turtle; boar: Beast; wolf: Beast; quarks: Quark[] = []; gluons: THREE.Mesh[] = [];
  rat: ReturnType<typeof deadRat>;
  windows: THREE.MeshBasicMaterial[] = [];
  homeDoor = new THREE.Group(); stDoor = new THREE.Group(); shutter: THREE.Mesh;
  jar: ReturnType<typeof coffeeJar>;
  timer: THREE.Mesh; timerTexs: THREE.Texture[] = [];
  qMark: THREE.Sprite; bang: THREE.Sprite; bigQ: THREE.Sprite; xMark: THREE.Sprite;
  swirls: THREE.Sprite[] = []; puffs: THREE.Sprite[] = []; dusts: THREE.Sprite[] = []; sparks: THREE.Sprite[] = []; steam: THREE.Sprite[] = [];
  thinkTurtle: THREE.Sprite; thinkSoul: THREE.Sprite; thinkCat: THREE.Sprite; zzz: THREE.Sprite;
  glow: THREE.Sprite; aura: THREE.Sprite; redAura: THREE.Sprite;
  rings: THREE.Mesh[] = []; ringMats: THREE.MeshBasicMaterial[] = []; clocks: ReturnType<typeof clock>[] = [];
  plasma: THREE.Sprite[] = []; bigBang: Boom; wolfBoom: Boom; smallBoom: Boom;
  globe = new THREE.Group(); cut = new THREE.Group(); zoomEarth: THREE.Mesh; galaxies: THREE.Sprite[] = []; zGal: THREE.Sprite[] = [];
  cmb: THREE.Mesh; zoomCmb: THREE.Mesh;
  pile: THREE.Mesh; holeDisc: THREE.Mesh;
  tools = { spoon: spoon(), broom: broom(), lantern: lantern(), b12: b12() };
  blend: ReturnType<typeof blender>; table2 = new THREE.Group(); ingr: THREE.Group[] = [];
  portal: THREE.Mesh; portal2: THREE.Mesh;
  beam: THREE.Mesh; eqs: THREE.Sprite[] = [];
  cups: THREE.Group[] = []; pot: THREE.Group;
  den = new THREE.Group();

  constructor() {
    const R = this.root;
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(9000, 32, 16), skyMat);
    this.sky.layers.set(NOINK); this.sky.frustumCulled = false;
    R.add(this.sky, this.hemi, this.sun, this.sun.target, this.lamp);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(2048, 2048);
    this.sun.shadow.bias = -0.0003; this.sun.shadow.normalBias = 0.02;

    // ============ CASA (origem): quarto, cozinha e mesa num cômodo só, porta na parede da direita ============
    const floorM = toonTex(planks("#b98656", "#7a5230", 7));
    R.add(mesh(new THREE.PlaneGeometry(14, 16).rotateX(-Math.PI / 2), floorM, V(0, 0, 3)));
    const wm = toon("#e9d3b0");
    R.add(mesh(new THREE.PlaneGeometry(8, 2.8), wm, V(0, 1.4, -3)));
    R.add(mesh(new THREE.PlaneGeometry(6, 2.8).rotateY(Math.PI / 2), wm, V(-4, 1.4, 0)));
    R.add(mesh(new THREE.PlaneGeometry(3.5, 2.8).rotateY(-Math.PI / 2), wm, V(4, 1.4, -1.25)));
    R.add(mesh(new THREE.PlaneGeometry(1.5, 2.8).rotateY(-Math.PI / 2), wm, V(4, 1.4, 2.25)));
    R.add(mesh(new THREE.PlaneGeometry(1.0, 0.7).rotateY(-Math.PI / 2), wm, V(4, 2.45, 1.0)));
    R.add(mesh(new THREE.PlaneGeometry(8, 6).rotateX(Math.PI / 2), toon("#f4efe6"), V(0, 2.8, 0)));
    const rb = toon("#f7f3ea");
    R.add(mesh(box(8, 0.12, 0.03), rb, V(0, 0.06, -2.985)), mesh(box(0.03, 0.12, 6), rb, V(-3.985, 0.06, 0)));
    // porta (abre pra fora) + batente + noite lá fora
    this.homeDoor.position.copy(DOOR); R.add(this.homeDoor);
    this.homeDoor.add(mesh(box(0.06, 2.1, 1.0), toon("#a9744a"), V(0, 1.05, 0.5), { cast: true }));
    this.homeDoor.add(mesh(new THREE.SphereGeometry(0.04, 10, 8), toon("#e8c24a"), V(-0.05, 1.0, 0.88)));
    const fm = toon("#f7f3ea");
    R.add(mesh(box(0.1, 2.15, 0.08), fm, V(4, 1.075, 0.46)), mesh(box(0.1, 2.15, 0.08), fm, V(4, 1.075, 1.54)), mesh(box(0.1, 0.08, 1.16), fm, V(4, 2.14, 1.0)));
    R.add(mesh(new THREE.PlaneGeometry(6, 4).rotateY(-Math.PI / 2), unlit(starsTex), V(7, 1.5, 1.0), { noink: true }));
    R.add(mesh(new THREE.PlaneGeometry(3, 3).rotateX(-Math.PI / 2), toon("#3a4a6a"), V(5.5, 0.003, 1.0)));
    // quarto
    const bed = new THREE.Group(); bed.position.copy(BED); R.add(bed);
    bed.add(mesh(box(1.25, 0.35, 2.1), toon("#8a6238"), V(0, 0.18, 0), { cast: true }));
    bed.add(mesh(box(1.2, 0.18, 2.0), toon("#f4f1ea"), V(0, 0.44, 0.02), { cast: true }));
    bed.add(mesh(box(1.27, 0.14, 1.25), toon("#5b8fd0"), V(0, 0.58, 0.42), { cast: true }));
    bed.add(mesh(box(0.7, 0.14, 0.38), toon("#ffffff"), V(0, 0.6, -0.78), { cast: true }));
    bed.add(mesh(box(1.25, 0.95, 0.08), toon("#8a6238"), V(0, 0.48, -1.06), { cast: true }));
    const ns = desk(0.45, 0.4, 0.5, "#9a7b5a", "#7a5230", false); ns.position.set(BED.x + 1.0, 0, -2.5); R.add(ns);
    const bw = windowAt(V(-1.2, 1.7, -2.98), 1.1, 0.9); R.add(bw.g); this.windows.push(bw.mat);
    for (const s of [-1, 1]) R.add(mesh(box(0.3, 1.25, 0.05), toon("#c8604a"), V(-1.2 + s * 0.72, 1.7, -2.92), { cast: true }));
    const pl = plant(1.0); pl.position.set(-3.5, 0, -2.5); R.add(pl);
    const ps = frame(0.6, 0.45, "#ffcf4a", "#5f9a4c"); ps.position.set(-2.6, 1.85, -2.96); R.add(ps);
    R.add(mesh(new THREE.CircleGeometry(0.9, 32).rotateX(-Math.PI / 2), toon("#f2c14e"), V(-1.4, 0.006, 0.3)));
    // cozinha: balcão do fundo, geladeira, ilha com a cafeteira e o pote de café
    const cab = toon("#f6efe0"), top = toon("#7a6a5a");
    R.add(mesh(box(2.6, 0.88, 0.6), cab, V(2.4, 0.44, -2.7), { cast: true }), mesh(box(2.66, 0.05, 0.64), top, V(2.4, 0.905, -2.68)));
    R.add(mesh(box(2.6, 0.7, 0.36), cab, V(2.4, 2.05, -2.82), { cast: true }));
    const kw = windowAt(V(2.0, 1.55, -2.98), 0.9, 0.55); R.add(kw.g); this.windows.push(kw.mat);
    const fridge = new THREE.Group(); fridge.position.set(0.55, 0, -2.6); R.add(fridge);
    fridge.add(mesh(box(0.8, 1.85, 0.7), toon("#f2f4f6"), V(0, 0.925, 0), { cast: true }));
    fridge.add(mesh(box(0.04, 0.32, 0.05), toon("#9aa0aa"), V(0.32, 1.55, 0.37)));
    for (let i = 0; i < 4; i++) fridge.add(mesh(box(0.08, 0.08, 0.01), toon(["#e0322c", "#3b78c9", "#f2c14e", "#5bb07a"][i]), V(-0.1 + (i % 2) * 0.14, 1.5 + Math.floor(i / 2) * 0.14, 0.355)));
    R.add(mesh(box(1.4, 0.88, 0.8), toon("#7aa7c7"), V(ISL.x, 0.44, ISL.z), { cast: true }), mesh(box(1.46, 0.05, 0.86), top, V(ISL.x, 0.905, ISL.z)));
    const cm = coffeeMaker(); cm.position.set(ISL.x + 0.42, 0.93, ISL.z - 0.1); R.add(cm);
    this.jar = coffeeJar(); R.add(this.jar.g);
    const mug = cup("#f4efe6"); mug.scale.setScalar(1.6); mug.position.set(ISL.x + 0.15, 0.93, ISL.z + 0.18); R.add(mug);
    // mesa redonda
    R.add(mesh(new THREE.CylinderGeometry(0.72, 0.72, 0.05, 40), toon("#c99a64"), V(TAB.x, 0.76, TAB.z), { cast: true }));
    R.add(mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.74, 12), toon("#8a6238"), V(TAB.x, 0.37, TAB.z), { cast: true }));
    R.add(mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.03, 20), toon("#8a6238"), V(TAB.x, 0.015, TAB.z)));
    for (const a of [2.4, -0.5]) { const c = chair("#e0663b"); c.position.set(TAB.x + Math.sin(a) * 1.0, 0, TAB.z + Math.cos(a) * 1.0); c.rotation.y = a + Math.PI; R.add(c); }
    R.add(mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.9, 6), toon("#1d1820"), V(TAB.x, 2.35, TAB.z)));
    R.add(mesh(new THREE.ConeGeometry(0.28, 0.2, 20, 1, true), toon("#e0663b"), V(TAB.x, 1.85, TAB.z)));
    R.add(mesh(new THREE.SphereGeometry(0.07, 12, 8), glowMat("#ffd27a", 2.2), V(TAB.x, 1.78, TAB.z), { noink: true }));
    this.pot = coffeePot(); this.pot.position.set(TAB.x, 0.785, TAB.z - 0.28); R.add(this.pot);
    for (let i = 0; i < 5; i++) { const c = cup(["#f4efe6", "#e86a6a", "#7fc8f0", "#ffd36b", "#a8e0a0"][i]); this.cups.push(c); R.add(c); }

    // ============ RUA (x + 300): a casa, a calçada, a rua e o mercado do outro lado ============
    R.add(mesh(new THREE.PlaneGeometry(80, 80).rotateX(-Math.PI / 2), toonTex(grassTex()), V(ST, 0, 0)));
    R.add(mesh(new THREE.PlaneGeometry(60, 1.6).rotateX(-Math.PI / 2), toon("#c9c4b8"), V(ST, 0.01, 2.3)));
    R.add(mesh(new THREE.PlaneGeometry(60, 4.2).rotateX(-Math.PI / 2), toon("#4a4a52"), V(ST, 0.012, 5.2)));
    for (let i = 0; i < 20; i++) R.add(mesh(new THREE.PlaneGeometry(1.2, 0.14).rotateX(-Math.PI / 2), toon("#f4efe6"), V(ST - 28 + i * 3, 0.016, 5.2)));
    R.add(mesh(new THREE.PlaneGeometry(60, 2.6).rotateX(-Math.PI / 2), toon("#c9c4b8"), V(ST, 0.01, 8.6)));
    R.add(mesh(new THREE.PlaneGeometry(0.9, 1.6).rotateX(-Math.PI / 2), toon("#c9c4b8"), V(ST, 0.011, 0.75)));
    // fachada com o vão da porta
    const facade = toon("#f2c48a"), dark = toon("#3a2a2a");
    R.add(mesh(box(2.5, 3.0, 0.2), facade, V(ST - 1.75, 1.5, -0.1), { cast: true }), mesh(box(2.5, 3.0, 0.2), facade, V(ST + 1.75, 1.5, -0.1), { cast: true }));
    R.add(mesh(box(1.0, 0.9, 0.2), facade, V(ST, 2.55, -0.1), { cast: true }));
    // corredor de verdade atrás da porta (1,4 m de fundo, claro), pro boneco não ficar enterrado na parede
    R.add(mesh(box(6, 3.0, 3.6), facade, V(ST, 1.5, -3.4), { cast: true }));
    for (const sx of [-1, 1]) R.add(mesh(box(2.5, 3.0, 1.4), facade, V(ST + sx * 1.75, 1.5, -0.9), { cast: true }));
    R.add(mesh(box(1.0, 0.9, 1.4), facade, V(ST, 2.55, -0.9)));
    R.add(mesh(new THREE.PlaneGeometry(1.0, 2.1), new THREE.MeshBasicMaterial({ color: "#cfae7e" }), V(ST, 1.05, -1.59)));
    R.add(mesh(new THREE.PlaneGeometry(1.0, 1.4).rotateX(-Math.PI / 2), toon("#c99a62"), V(ST, 0.02, -0.9)));
    const hall = new THREE.PointLight("#ffe6b8", 1.6, 4.5, 1.6); hall.position.set(ST, 1.9, -0.5); R.add(hall);
    const roof = mesh(new THREE.CylinderGeometry(2.0, 2.0, 6.6, 3), toon("#b4553a"), V(ST, 3.6, -2.5), { cast: true }); roof.rotation.z = Math.PI / 2; roof.rotation.x = Math.PI / 6; roof.scale.set(1, 1, 1.6); R.add(roof);
    for (const s of [-1, 1]) { const w = windowAt(V(ST + s * 1.8, 1.7, 0.02), 0.9, 0.8); R.add(w.g); this.windows.push(w.mat); }
    R.add(mesh(box(1.2, 0.08, 0.3), toon("#f7f3ea"), V(ST, 2.16, 0.05)));
    this.stDoor.position.set(ST - 0.5, 0, -0.02); R.add(this.stDoor);
    this.stDoor.add(mesh(box(1.0, 2.1, 0.06), toon("#3b78c9"), V(0.5, 1.05, 0), { cast: true }));
    this.stDoor.add(mesh(new THREE.SphereGeometry(0.04, 10, 8), toon("#e8c24a"), V(0.88, 1.0, 0.05)));
    R.add(mesh(box(1.3, 0.12, 0.5), toon("#c9c4b8"), V(ST, 0.06, 0.2), { cast: true }));
    for (const x of [-2.6, 2.6]) { const b = bush(1.0); b.position.set(ST + x, 0, 0.5); R.add(b); }
    for (let i = 0; i < 16; i++) R.add(mesh(box(0.1, 0.8, 0.04), toon("#f4efe6"), V(ST - 7 + i * 0.4 + (i > 7 ? 6.6 : 0), 0.4, 1.45), { cast: true }));
    // mercado
    const mk = new THREE.Group(); mk.position.set(ST + 1.5, 0, MARKET_Z); R.add(mk);
    const mw = toon("#e8e2d0");
    mk.add(mesh(box(1.8, 3.6, 0.2), mw, V(-2.1, 1.8, 0), { cast: true }), mesh(box(1.8, 3.6, 0.2), mw, V(2.1, 1.8, 0), { cast: true }), mesh(box(2.4, 1.2, 0.2), mw, V(0, 3.0, 0), { cast: true }));
    mk.add(mesh(box(6, 3.6, 5), mw, V(0, 1.8, 2.6), { cast: true }));
    mk.add(mesh(new THREE.PlaneGeometry(2.4, 2.4), unlit(shelfTex), V(0, 1.2, 0.3), { noink: true }));
    for (let i = 0; i < 8; i++) { const a = mesh(box(0.75, 0.06, 0.8), toon(i % 2 ? "#f4efe6" : "#d8402c"), V(-2.62 + i * 0.75, 2.5, -0.45), { cast: true }); a.rotation.x = 0.35; mk.add(a); }
    mk.add(mesh(new THREE.PlaneGeometry(2.0, 1.0), unlit(cartTex), V(0, 3.0, -0.11), { noink: true }).rotateY(Math.PI));
    this.shutter = mesh(new THREE.PlaneGeometry(2.4, 2.4), toonTex(shutterTex), V(0, 1.2, -0.12)); this.shutter.rotation.y = Math.PI; mk.add(this.shutter);
    for (const x of [-4.4, 4.4]) { const t = tree(1.3); t.position.set(x, 0, 2.0); mk.add(t); }
    const lampP = new THREE.Group(); lampP.position.set(ST - 0.8, 0, 9.4); R.add(lampP);
    lampP.add(mesh(new THREE.CylinderGeometry(0.05, 0.07, 3.6, 10), toon("#2a2730"), V(0, 1.8, 0), { cast: true }));
    lampP.add(mesh(box(0.5, 0.08, 0.2), toon("#2a2730"), V(0.22, 3.6, 0)));
    lampP.add(mesh(new THREE.SphereGeometry(0.11, 12, 8), glowMat("#ffd99a", 2.6), V(0.4, 3.5, 0), { noink: true }));
    for (const [x, z, s] of [[-6, -1, 1.4], [6.5, -0.5, 1.5], [-9, 10, 1.6], [9, 12, 1.3]]) { const t = tree(s); t.position.set(ST + x, 0, z); R.add(t); }

    // ============ FLORESTA (x + 600): a pedra da tartaruga e a lagoa ============
    R.add(mesh(new THREE.PlaneGeometry(80, 80).rotateX(-Math.PI / 2), toonTex(grassTex()), V(FO, 0, 0)));
    R.add(mesh(new THREE.PlaneGeometry(1.4, 12).rotateX(-Math.PI / 2).rotateY(1.2), toon("#c8a878"), V(FO - 2.4, 0.008, 1.1)));
    const rk = toon("#8c8a94");
    R.add(mesh(new THREE.CylinderGeometry(0.55, 0.72, 0.45, 9), rk, V(ROCK.x, 0.225, ROCK.z), { cast: true }));
    for (const [x, z, s] of [[-0.6, 0.35, 0.22], [0.62, 0.25, 0.18], [0.3, -0.6, 0.26], [-0.5, -0.5, 0.2]]) { const r = mesh(new THREE.DodecahedronGeometry(s), toon("#9a98a2"), V(ROCK.x + x, s * 0.5, ROCK.z + z), { cast: true }); R.add(r); }
    R.add(mesh(new THREE.CircleGeometry(1.4, 32).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: "#4a9ad0" }), V(FO + 2.0, 0.01, -2.0), { noink: true }));
    R.add(mesh(new THREE.TorusGeometry(1.4, 0.07, 6, 32).rotateX(Math.PI / 2), toon("#8c8a94"), V(FO + 2.0, 0.02, -2.0)));
    for (let i = 0; i < 5; i++) R.add(mesh(new THREE.CircleGeometry(0.16, 12).rotateX(-Math.PI / 2), toon("#3f8f45"), V(FO + 1.6 + (i % 3) * 0.4, 0.02, -2.4 + i * 0.25)));
    for (const [x, z, s] of [[-4, -3, 1.6], [-1.6, -4, 1.9], [1.2, -5, 2.2], [4, -3.5, 1.7], [5.5, 0, 1.5], [-6, 0.5, 1.8], [-3.5, 5, 1.6], [3.8, 4.5, 1.4], [7, -6, 2.0], [-8, -6, 2.2]]) { const t = tree(s); t.position.set(FO + x, 0, z); R.add(t); }
    for (const [x, z] of [[-2.2, -1.6], [1.6, 0.8], [-0.4, -2.6], [3.0, -1.0], [-4.6, 2.2]]) { const b = bush(0.9); b.position.set(FO + x, 0, z); R.add(b); }

    // ============ QUINTAL DA ESCAVAÇÃO (x + 900) ============
    R.add(mesh(new THREE.PlaneGeometry(80, 80).rotateX(-Math.PI / 2), toonTex(grassTex()), V(DG, 0, 0)));
    this.holeDisc = mesh(new THREE.CircleGeometry(1, 28).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: "#1a1010" }), V(DG, 0.006, 0), { noink: true }); R.add(this.holeDisc);
    R.add(mesh(new THREE.TorusGeometry(0.62, 0.08, 6, 28).rotateX(Math.PI / 2), toon("#7a5232"), V(DG, 0.02, 0)));
    this.pile = mesh(new THREE.ConeGeometry(1, 1, 16), toon("#8a5c38"), V(DG + 1.1, 0, -0.7), { cast: true }); R.add(this.pile);
    for (let i = 0; i < 18; i++) R.add(mesh(box(0.1, 0.9, 0.04), toon("#f4efe6"), V(DG - 4 + i * 0.45, 0.45, -3.0), { cast: true }));
    for (const [x, z, s] of [[-3, -4.5, 2.0], [2.6, -4.8, 2.4], [5, -2, 1.6], [-5.5, -1, 1.8]]) { const t = tree(s); t.position.set(DG + x, 0, z); R.add(t); }

    // ============ NEVE (x + 1200): o outro lado da Terra ============
    R.add(mesh(new THREE.PlaneGeometry(80, 80).rotateX(-Math.PI / 2), toon("#eef3fa"), V(SN, 0, 0)));
    R.add(mesh(new THREE.CircleGeometry(0.55, 28).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: "#1a1010" }), V(SN, 0.006, 0), { noink: true }));
    R.add(mesh(new THREE.TorusGeometry(0.6, 0.1, 6, 28).rotateX(Math.PI / 2), toon("#7a5232"), V(SN, 0.03, 0)));
    for (const [x, z, s] of [[-3.5, -3.5, 1.4], [-1.2, -4.6, 1.8], [3.6, -4.2, 1.6], [5.5, -1.5, 1.3], [-5.2, 0.5, 1.5], [-3, 4, 1.2], [4.5, 3.5, 1.4], [0.8, -6.5, 2.0]]) { const p = pine(s, true); p.position.set(SN + x, 0, z); R.add(p); }
    this.den.position.copy(DEN); R.add(this.den);
    const dome = mesh(new THREE.SphereGeometry(1.0, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), toon("#8a8a96"), V(0, 0, 0), { cast: true }); dome.scale.set(1.2, 0.9, 1.0); this.den.add(dome);
    const snowcap = mesh(new THREE.SphereGeometry(1.02, 24, 12, 0, Math.PI * 2, 0, 0.6), toon("#f4f8ff"), V(0, 0.0, 0)); snowcap.scale.set(1.2, 0.9, 1.0); this.den.add(snowcap);
    const mouth = mesh(new THREE.CircleGeometry(0.42, 24, 0, Math.PI), new THREE.MeshBasicMaterial({ color: "#14101a" }), V(0, 0.0, 0.93), { noink: true }); mouth.rotation.x = -0.15; this.den.add(mouth);
    const mb = movingBox(); mb.position.set(DEN.x - 0.7 - DEN.x, 0, 1.2); mb.rotation.y = 0.3; this.den.add(mb);
    for (let i = 0; i < 7; i++) { const fp = mesh(new THREE.CircleGeometry(0.07, 10).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: "#6a6a78" }), V(0.6 + i * 0.4, 0.008, 1.0 + i * 0.12 + (i % 2) * 0.12), { noink: true }); fp.scale.set(1, 1, 1.4); this.den.add(fp); }
    this.den.add(mesh(new THREE.CircleGeometry(0.4, 20).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: "#2a2430" }), V(3.6, 0.007, 1.9), { noink: true }));
    // mesa do liquidificador
    this.table2.position.copy(TBL); R.add(this.table2);
    this.table2.add(desk(0.9, 0.6, 0.8, "#c99a64", "#8a6238", false));
    this.blend = blender(); this.blend.g.position.set(-0.25, 0.825, 0); this.table2.add(this.blend.g);
    for (const mk2 of [miojo, sausage, sardine]) { const g = mk2(); this.ingr.push(g); R.add(g); }
    this.portal = mesh(new THREE.CircleGeometry(1, 48), portalMat, V(0, 0, 0), { noink: true }); R.add(this.portal);
    this.portal2 = mesh(new THREE.CircleGeometry(1, 48), portalMat, V(0, 0, 0), { noink: true }); R.add(this.portal2);

    // ============ TÚNEL DO TEMPO (x + 20000) ============
    const RC = ["#8a5aff", "#4ad8ff", "#ff5ad8"];
    for (let i = 0; i < 26; i++) {
      const m = new THREE.MeshBasicMaterial({ color: new THREE.Color(RC[i % 3]).multiplyScalar(1.6) });
      const r = mesh(new THREE.TorusGeometry(2.6, 0.06, 8, 64), m, V(TU, 1.0, 0), { noink: true }); this.rings.push(r); this.ringMats.push(m); R.add(r);
    }
    for (let i = 0; i < 10; i++) { const c = clock(); this.clocks.push(c); R.add(c.g); }

    // ============ BIG BANG (x + 22000) ============
    for (let i = 0; i < 40; i++) { const s = sprite(glowTex(["rgb(255,200,120)", "rgb(255,120,200)", "rgb(140,200,255)", "rgb(255,255,180)"][i % 4]), 0.4, 0.4); this.plasma.push(s); R.add(s); }
    this.bigBang = boom("#ffb36b", "#fff2c8"); this.bigBang.g.position.set(BB, 1.2, -9); R.add(this.bigBang.g);
    const QC = ["#e0322c", "#3ccb4a", "#3b78c9"];
    for (let i = 0; i < 3; i++) { const q = new Quark(QC[i], 0.3); this.quarks.push(q); R.add(q.root); }
    for (let i = 0; i < 3; i++) { const g = gluon(); this.gluons.push(g); R.add(g); }

    // ============ GLOBO (x + 30000) e o globo cortado (x + 30020) ============
    const gm = new THREE.MeshToonMaterial({ map: earthTex, gradientMap: (toon("#fff") as THREE.MeshToonMaterial).gradientMap });
    this.globe.position.set(GL, 0, 0); R.add(this.globe);
    this.globe.add(mesh(new THREE.SphereGeometry(3, 64, 40), gm, V(0, 0, 0), { cast: false, recv: false }));
    const atm = sprite(glowTex("rgb(120,180,255)"), 8.4, 8.4); atm.position.set(GL, 0, -1.5); atm.visible = true; atm.renderOrder = -1; R.add(atm);
    this.cut.position.set(GL + 20, 0, 0); R.add(this.cut);
    this.cut.add(mesh(new THREE.SphereGeometry(3, 64, 40, Math.PI, Math.PI), gm, V(0, 0, 0), { recv: false }));
    const LY: [number, string, boolean][] = [[3.0, "#8a5a3a", false], [2.75, "#e8642a", false], [1.6, "#ffa83a", true], [0.85, "#fff0a0", true]];
    LY.forEach(([r, c, gl], i) => this.cut.add(mesh(new THREE.CircleGeometry(r, 64), gl ? glowMat(c, 1.3) : toon(c), V(0, 0, 0.004 * (i + 1)), { noink: gl })));
    this.cut.add(mesh(box(0.14, 6.0, 0.01), new THREE.MeshBasicMaterial({ color: "#1a1010" }), V(0, 0, 0.03), { noink: true }));

    // ============ ZOOM CÓSMICO (x + 50000) ============
    this.zoomEarth = mesh(new THREE.SphereGeometry(1, 48, 32), gm, V(ZO, 0, 0), { recv: false }); R.add(this.zoomEarth);
    const GC: [string, string][] = [["#ffd6a0", "#a0c8ff"], ["#ff9ad8", "#ffe8b0"], ["#9ad8ff", "#ffffff"], ["#ffc87a", "#ff8a6a"]];
    for (let i = 0; i < 60; i++) {
      const s = sprite(galaxyTex(...GC[i % 4]), 1, 1); s.visible = true;
      const d = 6 * Math.pow(600, (i % 20) / 19 + (Math.floor(i / 20) * 0.017));
      const a = i * 2.399, b = (i * 0.618) % 1 * 2 - 1;
      s.position.set(ZO + Math.cos(a) * d * 0.7, b * d * 0.9, -Math.abs(Math.sin(a)) * d * 0.5 - d * 0.3);
      const k = d * 0.18; s.scale.set(k, k * 0.8, 1); (s.material as THREE.SpriteMaterial).rotation = a;
      this.zGal.push(s); R.add(s);
    }
    this.zoomCmb = mesh(new THREE.PlaneGeometry(60000, 60000), cmbMat, V(ZO, 0, -15000), { noink: true }); R.add(this.zoomCmb);

    // ============ BORDA DO UNIVERSO (x + 40000) ============
    R.add(mesh(new THREE.CylinderGeometry(4.5, 3.2, 1.4, 11), toon("#6a6478"), V(ED, -0.7, 0), { cast: true }));
    for (const [x, z, r] of [[-2.2, 1.6, 0.4], [1.8, 1.5, 0.3], [2.6, -1.4, 0.5], [-1.0, -2.6, 0.35]]) R.add(mesh(new THREE.CircleGeometry(r, 16).rotateX(-Math.PI / 2), toon("#4f4a5c"), V(ED + x, 0.005, z)));
    for (let i = 0; i < 9; i++) { const r = mesh(new THREE.DodecahedronGeometry(0.3 + (i % 3) * 0.25), toon(i % 2 ? "#7a7488" : "#5a5468"), V(ED - 9 + i * 2.4, 1.5 + ((i * 37) % 5), -6 - (i % 3) * 3), { cast: true }); R.add(r); }
    this.cmb = mesh(new THREE.PlaneGeometry(2600, 2600), cmbMat, V(ED, 0, -800), { noink: true }); R.add(this.cmb);
    for (let i = 0; i < 18; i++) { const s = sprite(galaxyTex(...GC[i % 4]), 1, 1); s.visible = true; const a = i * 2.399; s.position.set(ED + Math.cos(a) * (60 + i * 14), Math.sin(a * 1.3) * (30 + i * 6), -120 - i * 30); const k = 14 + (i % 4) * 8; s.scale.set(k, k * 0.7, 1); (s.material as THREE.SpriteMaterial).rotation = a; this.galaxies.push(s); R.add(s); }
    this.wolfBoom = boom("#7d8594", "#ffe0e8"); R.add(this.wolfBoom.g);
    this.smallBoom = boom("#ffd27a"); R.add(this.smallBoom.g);
    this.beam = mesh(new THREE.CylinderGeometry(1, 1, 1, 16, 1, true), glowMat("#ff3a5a", 3.0), V(0, 0, 0), { noink: true }); R.add(this.beam);

    // ============ BONECOS ============
    this.me = new Char({ shirt: "#e8734a", hat: "hair", hair: "#3a2418", collar: true });
    this.old = new Char({ shirt: "#e8734a", hat: "hair", hair: "#ecebe6", collar: true, beard: "#f4f3ee", mustache: true });
    this.kid = new Char({ shirt: "#e8734a", hat: "cap", hatCol: "#3b78c9", scale: 0.62 });
    for (const c of [this.me, this.old, this.kid]) { R.add(c.root); c.root.rotation.order = "YXZ"; c.head.traverse((o) => { o.receiveShadow = false; }); }
    CATS.forEach((k) => { const c = new Cat({ ...k, scale: 1.0 }); this.cats.push(c); R.add(c.root); });
    this.turtle = new Turtle(false, 1.0); R.add(this.turtle.root);
    this.soul = new Turtle(true, 1.0); R.add(this.soul.root);
    this.boar = new Beast("boar", 1.25); R.add(this.boar.root);
    this.wolf = new Beast("wolf", 1); R.add(this.wolf.root);
    this.rat = deadRat(); R.add(this.rat.g);
    this.timerTexs = [0, 1, 2, 3, 4].map((n) => timerTex(n));
    this.timer = mesh(new THREE.PlaneGeometry(0.52, 0.2), new THREE.MeshBasicMaterial({ map: this.timerTexs[0], color: new THREE.Color(1.3, 1.3, 1.3) }), V(0, 0, 0), { noink: true });
    this.timer.add(mesh(box(0.56, 0.24, 0.03), toon("#2a2730"), V(0, 0, -0.02)));
    R.add(this.timer);
    // efeitos
    this.qMark = sprite(bubbleTex("?", "#ffd23a"), 0.3, 0.3); this.bang = sprite(bubbleTex("!", "#ffd23a"), 0.3, 0.3);
    this.bigQ = sprite(bubbleTex("?", "#ffd23a"), 0.7, 0.7); this.xMark = sprite(markTex(false), 0.8, 0.8);
    this.thinkTurtle = sprite(thoughtTex((g) => turtleIcon(g)), 0.8, 0.8);
    this.thinkSoul = sprite(thoughtTex((g) => soulIcon(g)), 0.8, 0.8);
    this.thinkCat = sprite(thoughtTex((g) => catIcon(g)), 0.8, 0.8);
    this.zzz = sprite(bubbleTex("z", "#ffffff", 170), 0.2, 0.2);
    R.add(this.qMark, this.bang, this.bigQ, this.xMark, this.thinkTurtle, this.thinkSoul, this.thinkCat, this.zzz);
    for (let i = 0; i < 3; i++) { const s = sprite(swirlTex, 0.25, 0.25); this.swirls.push(s); R.add(s); }
    for (let i = 0; i < 10; i++) { const p = sprite(puffTex, 0.2, 0.2); this.puffs.push(p); R.add(p); }
    for (let i = 0; i < 10; i++) { const p = sprite(dustTex, 0.2, 0.2); this.dusts.push(p); R.add(p); }
    for (let i = 0; i < 10; i++) { const s = sprite(sparkTex, 0.1, 0.1); this.sparks.push(s); R.add(s); }
    for (let i = 0; i < 5; i++) { const s = sprite(puffTex, 0.1, 0.1); this.steam.push(s); R.add(s); }
    this.glow = sprite(glowTex("rgb(255,250,220)"), 1, 1); this.aura = sprite(glowTex("rgb(255,215,120)"), 1, 1); this.redAura = sprite(glowTex("rgb(255,60,90)"), 1, 1);
    R.add(this.glow, this.aura, this.redAura);
    EQS.forEach(([s, c]) => { const sp = sprite(equationTex(s, c), 0.5, 0.16); this.eqs.push(sp); R.add(sp); });
    for (const o of Object.values(this.tools)) R.add(o);
  }

  update(fNew: number, cam: THREE.PerspectiveCamera, scene: THREE.Scene) {
    const f = toOldF(fNew); // daqui pra baixo: tempo da coreografia
    const t = f / FPS, s = shotOld(f), id = s.id;
    const c = camAtOld(f);
    cam.position.copy(c.pos); cam.up.set(0, 1, 0); cam.lookAt(c.look); cam.rotateZ(c.roll);
    cam.fov = c.fov; cam.near = id === 19 || id === 22 || id === 24 ? 0.5 : 0.06; cam.far = id === 24 ? 60000 : 20000; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    cam.layers.enable(NOINK);
    // ---------------- luz
    let L: Light = s.light;
    const [top, hor] = SKY[L];
    const skT = skyMat.uniforms.top.value as THREE.Color, skH = skyMat.uniforms.hor.value as THREE.Color;
    skT.set(top); skH.set(hor);
    skyMat.uniforms.stars.value = L === "space" || L === "edge" || L === "tunnel" ? 1 : L === "plasma" ? 0.4 : 0; skyMat.uniforms.flash.value = 0;
    this.sky.position.copy(cam.position);
    const P: Record<Light, [string, string, number, string, number, THREE.Vector3]> = {
      day: ["#e4efff", "#c8b090", 1.2, "#fff3e0", 2.0, V(0.45, 0.85, 0.35)],
      golden: ["#ffd9b0", "#8a6a7a", 1.0, "#ffb36b", 2.2, V(-0.5, 0.55, 0.65)],
      night: ["#8c9ad8", "#4a3a58", 0.8, "#9ab0ff", 0.7, V(-0.4, 0.8, 0.45)],
      space: ["#9a9ad0", "#2a2040", 0.75, "#fff0d0", 2.6, V(0.7, 0.4, 0.5)],
      plasma: ["#ffb08a", "#5a2050", 1.0, "#ffd0a0", 2.0, V(0.3, 0.6, 0.7)],
      tunnel: ["#c0b0ff", "#402060", 1.05, "#e8dcff", 1.7, V(0.2, 0.8, 0.6)],
      edge: ["#a89ad0", "#2a1a40", 0.85, "#ffe0c0", 2.4, V(0.6, 0.5, 0.6)],
    };
    const [hc, hg, hi, sc, si, sd0] = P[L];
    const sd = sd0.clone();
    this.hemi.color.set(hc); this.hemi.groundColor.set(hg); this.hemi.intensity = hi;
    this.sun.color.set(sc); this.sun.intensity = si;
    // time-lapse dos 200 anos: o céu pisca dia/noite e o sol gira
    if (id === 21 && t > T.duzentos - 0.1) {
      const ph = (t - T.duzentos) * 2.2 * Math.PI * 2, day = 0.5 + 0.5 * Math.cos(ph);
      skT.set(SKY.night[0]).lerp(new THREE.Color(SKY.day[0]), day); skH.set(SKY.night[1]).lerp(new THREE.Color(SKY.day[1]), day);
      this.sun.intensity = 0.4 + 1.8 * day; this.hemi.intensity = 0.7 + 0.5 * day;
      sd.set(Math.cos(ph * 0.5) * 0.8, 0.7, Math.sin(ph * 0.5) * 0.6);
      L = day > 0.5 ? "day" : "night";
    }
    const focus = c.look.clone();
    const big = id === 19 || id === 22 ? 7 : id === 29 || id === 31 ? 14 : 8;
    this.sun.position.copy(focus).addScaledVector(sd.normalize(), big * 8); this.sun.target.position.copy(focus);
    const shc = this.sun.shadow.camera; shc.left = -big; shc.right = big; shc.top = big; shc.bottom = -big; shc.near = big * 2; shc.far = big * 16; shc.updateProjectionMatrix();
    this.fog.color.copy(skH); this.fog.near = 40; this.fog.far = 300;
    scene.fog = L === "day" || L === "golden" || L === "night" ? this.fog : null; scene.background = null;
    this.windows.forEach((m) => (m.map = SKYTEX[(L === "golden" ? "golden" : L === "day" ? "day" : "night") as Sky]));
    this.lamp.intensity = 0;
    if (id >= 35) { this.lamp.color.set("#ffc890"); this.lamp.intensity = 3.2; this.lamp.position.set(TAB.x, 1.7, TAB.z); }
    if (id === 34) { this.lamp.color.set("#ffd99a"); this.lamp.intensity = 4.0; this.lamp.position.set(ST - 0.4, 3.4, 9.4); }
    portalMat.uniforms.time.value = t; cmbMat.uniforms.time.value = t;

    // ---------------- helpers
    const blink = (i: number) => { const k = (Math.round(fNew) + i * 37) % 71; return k === 0 || k === 3 ? 0.5 : k === 1 || k === 2 ? 1 : 0; };
    const back = (x: number) => { const u = clamp01(x), c1 = 1.9, c3 = c1 + 1; return 1 + c3 * (u - 1) ** 3 + c1 * (u - 1) ** 2; };
    const gest = (t0: number, d = 0.32) => (t < t0 - 0.14 ? 0 : t < t0 ? -0.22 * sm((t - (t0 - 0.14)) / 0.14) : back((t - t0) / d));
    const flap = (a: number, b: number) => (t > a && t < b ? 0.5 + 0.5 * Math.sin(t * 26) : 0);
    const popS = (o: THREE.Object3D, t0: number, base: number, d = 0.3, t1 = 1e9) => {
      const k = t < t0 ? 0 : backOut((t - t0) / d) * (1 - clamp01((t - t1) / 0.2));
      o.visible = k > 0.001; o.scale.setScalar(Math.max(0.001, k) * base);
      if (o instanceof THREE.Sprite) { const sx = (o.userData.w ?? 1) as number; o.scale.set(Math.max(0.001, k) * base * sx, Math.max(0.001, k) * base, 1); }
      return k;
    };
    const handW = (ch: Char, right = true) => { ch.root.updateMatrixWorld(true); return (right ? ch.armR : ch.armL).tip.getWorldPosition(new THREE.Vector3()); };
    const headW = (ch: Char) => { ch.root.updateMatrixWorld(true); return ch.head.getWorldPosition(new THREE.Vector3()); };
    const catHead = (ct: Cat) => { ct.root.updateMatrixWorld(true); return ct.head.getWorldPosition(new THREE.Vector3()); };
    const pawW = (ct: Cat) => { ct.root.updateMatrixWorld(true); return ct.hold.getWorldPosition(new THREE.Vector3()); };
    const crouch = (ch: Char, a: number) => {
      const k = ch.look.scale ?? 1;
      ch.root.position.y -= 0.36 * a * k;
      ch.legL.root.rotation.x = -1.35 * a; ch.legR.root.rotation.x = -1.1 * a;
      ch.legL.mid.rotation.x = 2.3 * a; ch.legR.mid.rotation.x = 2.0 * a;
    };
    const kneel = (ch: Char, a: number) => {
      const k = ch.look.scale ?? 1;
      ch.root.position.y -= 0.5 * a * k;
      ch.legL.root.rotation.x = 0.1 * a; ch.legR.root.rotation.x = 0.1 * a;
      ch.legL.mid.rotation.x = 1.75 * a; ch.legR.mid.rotation.x = 1.75 * a;
    };
    const float = (ch: Char) => { ch.legL.root.rotation.x = -0.25; ch.legR.root.rotation.x = 0.15; ch.legL.mid.rotation.x = 0.6; ch.legR.mid.rotation.x = 0.35; };
    const crossLegs = (ch: Char) => {
      ch.legL.root.rotation.set(-1.45, 0, -0.75); ch.legR.root.rotation.set(-1.45, 0, 0.75);
      ch.legL.mid.rotation.x = 2.5; ch.legR.mid.rotation.x = 2.5;
    };
    const face = (ch: Char, p: THREE.Vector3) => { ch.root.rotation.y = Math.atan2(p.x - ch.root.position.x, p.z - ch.root.position.z); };
    const spinAt = (ch: Char, center: THREE.Vector3, rx: number, ry: number, rz: number) => {
      ch.root.rotation.set(rx, ry, rz);
      const off = V(0, 0.9 * ch.root.scale.y, 0).applyEuler(ch.root.rotation);
      ch.root.position.copy(center).sub(off);
    };
    const puffAt = (p: THREE.Vector3, t0: number, size = 0.25, n = 6, pool = this.puffs) => {
      for (let i = 0; i < n; i++) {
        const sp = pool[i], u = (t - t0) / 0.5;
        if (u < 0 || u > 1) continue;
        sp.visible = true; const a = (i / n) * Math.PI * 2;
        sp.position.copy(p).add(V(Math.cos(a) * size * 0.9 * eo(u), Math.sin(a) * size * 0.6 * eo(u) + size * 0.2, 0.05));
        const k = size * (0.5 + 0.7 * eo(u)) * (1 - u * 0.6); sp.scale.set(k, k, 1); (sp.material as THREE.SpriteMaterial).opacity = 1 - u;
      }
    };
    const sparkAt = (p: THREE.Vector3, t0: number, size = 0.4, n = 8) => {
      for (let i = 0; i < n; i++) {
        const sp = this.sparks[i], u = (t - t0) / 0.7;
        if (u < 0 || u > 1) continue;
        sp.visible = true; const a = (i / n) * Math.PI * 2 + 0.3;
        sp.position.copy(p).add(V(Math.cos(a) * size * eo(u), Math.sin(a) * size * eo(u), 0.05));
        const k = size * 0.3 * Math.sin(u * Math.PI); sp.scale.set(k, k, 1); (sp.material as THREE.SpriteMaterial).rotation = u * 3;
      }
    };
    const swirlAt = (p: THREE.Vector3, k = 1) => this.swirls.forEach((sw, i) => {
      sw.visible = true; const a = t * 3 + (i / 3) * Math.PI * 2;
      sw.position.copy(p).add(V(Math.cos(a) * 0.32 * k, 0.12 * k + Math.sin(t * 4 + i) * 0.03, Math.sin(a) * 0.32 * k));
      sw.scale.set(0.16 * k, 0.16 * k, 1); (sw.material as THREE.SpriteMaterial).rotation = -t * 8;
    });
    const glowAt = (sp: THREE.Sprite, p: THREE.Vector3, k: number, op = 1) => { sp.visible = k > 0.01; sp.position.copy(p); sp.scale.set(k, k, 1); (sp.material as THREE.SpriteMaterial).opacity = op; };
    const ring = (dir: 1 | -1, speed: number, colShift = 0) => {
      this.rings.forEach((r, i) => {
        r.visible = true; const z = (((i * 2.4 + dir * t * speed) % (26 * 2.4)) + 26 * 2.4) % (26 * 2.4);
        r.position.set(TU + Math.sin(i * 0.7 + t) * 0.25, 1.0 + Math.cos(i * 0.5 + t) * 0.2, 4 - z); r.rotation.z = i * 0.3 + t * 0.5 * dir;
        this.ringMats[i].color.set(["#8a5aff", "#4ad8ff", "#ff5ad8", "#ffd23a"][(i + colShift) % (colShift ? 4 : 3)]).multiplyScalar(1.6);
      });
      this.clocks.forEach((ck, i) => {
        ck.g.visible = true; const z = (((i * 6.1 + dir * t * speed * 0.8) % 61) + 61) % 61, a = i * 2.2;
        ck.g.position.set(TU + Math.cos(a) * 1.9, 1.0 + Math.sin(a) * 1.9, 3 - z); ck.g.rotation.set(0, 0, Math.sin(t + i) * 0.3); ck.g.scale.setScalar(0.55);
        ck.m.rotation.z = -dir * t * 14 - i; ck.h.rotation.z = -dir * t * 1.2 - i * 0.4;
      });
    };

    // ---------------- reset
    const ME = this.me, OLD = this.old, KID = this.kid, CT = this.cats, TT = this.turtle;
    for (const ch of [ME, OLD, KID]) {
      ch.root.visible = false; ch.root.position.set(0, 0, 0); ch.root.rotation.set(0, 0, 0); ch.root.scale.setScalar(ch.look.scale ?? 1); ch.head.rotation.y = 0;
      ch.legL.root.rotation.set(0, 0, 0); ch.legR.root.rotation.set(0, 0, 0);
    }
    CT.forEach((ct) => { ct.root.visible = false; ct.root.position.set(0, 0, 0); ct.root.rotation.set(0, 0, 0); ct.root.scale.setScalar(1); });
    for (const o of [TT.root, this.soul.root, this.boar.root, this.wolf.root, this.rat.g, this.timer, this.qMark, this.bang, this.bigQ, this.xMark,
      this.thinkTurtle, this.thinkSoul, this.thinkCat, this.zzz, this.glow, this.aura, this.redAura, this.portal, this.portal2, this.beam,
      ...this.quarks.map((q) => q.root), ...this.gluons, ...this.rings, ...this.clocks.map((ck) => ck.g), ...this.ingr, ...this.eqs, ...Object.values(this.tools), ...this.cups, this.table2])
      o.visible = false;
    [...this.puffs, ...this.dusts, ...this.sparks, ...this.steam, ...this.swirls, ...this.plasma].forEach((p) => { p.visible = false; (p.material as THREE.SpriteMaterial).opacity = 1; });
    TT.root.position.copy(TURT); TT.root.rotation.set(0, Math.atan2(YOU7.x - TURT.x, YOU7.z - TURT.z), 0); TT.root.scale.setScalar(1);
    this.boar.root.scale.setScalar(1.0); this.boar.root.rotation.set(0, 0, 0); this.wolf.root.rotation.set(0, 0, 0);
    this.homeDoor.rotation.y = 0; this.stDoor.rotation.y = 0;
    this.shutter.scale.y = 0.06; this.shutter.position.y = 2.33;
    this.jar.g.position.set(ISL.x - 0.15, 0.93, ISL.z - 0.05); this.jar.g.rotation.set(0, 0, 0); this.jar.lid.rotation.set(0, 0, 0); this.jar.lid.position.set(0, 0.2, 0);
    this.bigBang.g.visible = false; this.wolfBoom.g.visible = false; this.smallBoom.g.visible = false;
    this.blend.g.position.set(-0.25, 0.825, 0); this.blend.mush.visible = false; (this.blend.mush.material as THREE.MeshToonMaterial).color.set("#d8a060"); this.table2.scale.setScalar(1); this.blend.g.position.set(0, 0.825, 0); this.blend.g.rotation.set(0, 0, 0);
    cmbMat.uniforms.vis.value = 1;
    this.zoomCmb.visible = id === 24; this.cmb.visible = id >= 27 && id <= 32; this.zGal.forEach((g) => (g.visible = id === 24)); this.galaxies.forEach((g) => (g.visible = id >= 27 && id <= 32));
    this.globe.visible = id === 19; this.cut.visible = id === 22; this.zoomEarth.visible = id === 24;
    this.dbl = 0; this.blur = 0;
    this.cups.forEach((cp, i) => { cp.visible = id >= 35; const a = -1.1 + i * 0.55; cp.position.set(TAB.x + Math.sin(a) * 0.42, 0.785, TAB.z + Math.cos(a) * 0.42 - 0.05); cp.rotation.set(0, 0, 0); });
    this.pot.visible = id >= 35;
    const meF = (extra: Parameters<Char["pose"]>[0] = {}) => ME.pose({ t, blink: blink(1), ...extra });
    const oldF = (extra: Parameters<Char["pose"]>[0] = {}) => OLD.pose({ t, blink: blink(2), ...extra });
    const catF = (i: number, extra: CatPose = {}) => CT[i].pose({ t: t + i * 0.7, face: "cute", blink: blink(i + 3), tail: 1, ...extra });
    const turtF = (extra: Parameters<Turtle["pose"]>[0] = {}) => { TT.root.visible = true; TT.pose({ t, blink: blink(7), ...extra }); };
    let fx = headW(ME), cinf = 8;

    // =================================================================== planos
    if (id === 1) {
      // acorda com a mente confusa: senta na cama, põe a mão na cabeça, espirais e "?"
      ME.root.visible = true;
      const up = sm((t - 0.3) / 0.55), th = lerp(-Math.PI / 2, 0, up);
      const H = V(BED.x, 0.66, BED.z + 0.35), k = 0.6;
      ME.root.rotation.x = th; ME.root.position.set(H.x, H.y - k * Math.cos(th), H.z - k * Math.sin(th));
      const hands = sm((t - (T.conturbada - 0.35)) / 0.3);
      meF({ face: t < T.acorda - 0.05 ? "sleep" : t < T.conturbada - 0.2 ? "neutral" : "worried", blink: t < T.acorda - 0.05 ? 1 : blink(1),
        fwdL: lerp(0.15, 2.6, hands), fwdR: lerp(0.15, 2.6, hands), elbowL: lerp(0.3, 2.45, hands), elbowR: lerp(0.3, 2.45, hands), armL: lerp(0.1, 0.55, hands), armR: lerp(0.1, 0.55, hands),
        tilt: Math.sin(t * 2.3) * 0.12 * hands, nod: 0.08 * hands });
      ME.legL.root.rotation.x = -Math.PI / 2 - th; ME.legR.root.rotation.x = -Math.PI / 2 - th; ME.legL.mid.rotation.x = 0.05; ME.legR.mid.rotation.x = 0.05;
      if (t > T.acorda - 0.05 && t < T.acorda + 0.3) ME.head.rotation.y = Math.sin((t - T.acorda) * 12) * 0.12;
      const hp = headW(ME).add(V(0, 0.36, 0));
      if (t > T.conturbada - 0.1) swirlAt(hp, sm((t - T.conturbada + 0.1) / 0.3));
      popS(this.qMark, T.confusa - 0.05, 0.3); this.qMark.position.copy(hp).add(V(0.28, 0.15, 0.1));
      cinf = 9;
    } else if (id === 2) {
      // o pote de café: sacode, vira de cabeça pra baixo, só cai um tiquinho de pó
      ME.root.visible = true;
      ME.root.position.set(ISL.x - 0.15, 0, ISL.z - 0.72); ME.root.rotation.y = 0;
      const lift = sm((t - 3.1) / 0.35), turn = sm((t - (T.acabou - 0.08)) / 0.28), shock = t > T.po - 0.05;
      meF({ face: shock ? "shock" : t > T.acabou ? "worried" : "think", fwdR: lerp(0.4, 1.55, lift) + (t > T.cafe - 0.05 && t < T.acabou - 0.1 ? Math.sin(t * 30) * 0.12 : 0), elbowR: lerp(0.3, 0.9, lift), armR: 0.05,
        fwdL: shock ? 1.3 : 0.4, elbowL: shock ? 1.4 : 0.4, armL: shock ? 0.6 : 0.15, nod: shock ? -0.05 : 0.15, lean: shock ? 0.08 : 0 });
      if (lift > 0.01) {
        const hp = handW(ME, true);
        this.jar.g.position.copy(this.jar.g.position.clone().lerp(hp.add(V(0, -0.1, 0.06)), lift));
        this.jar.g.rotation.set(turn * Math.PI * 0.95, 0, 0);
        this.jar.lid.visible = true; this.jar.lid.position.set(0, 0.2, 0);
        if (turn > 0.5) { this.jar.lid.position.set(0.12, 0.05, 0); this.jar.lid.rotation.z = 0.8; }
        if (t > T.acabou + 0.15) { puffAt(this.jar.g.position.clone().add(V(0, -0.2, 0)), T.acabou + 0.15, 0.08, 4, this.dusts); }
      }
      fx = headW(ME); cinf = 12;
    } else if (id === 3) {
      // vai até a porta pra ir ao mercado; os cinco gatos agitados perto da porta
      ME.root.visible = true;
      const t0 = BS[2], u = clamp01((t - t0) / (T.mas - t0));
      const a = V(0.6, 0, -0.25), b = V(3.25, 0, 1.0);
      ME.root.position.copy(a).lerp(b, sm(u)); face(ME, b); if (u >= 1) ME.root.rotation.y = Math.PI / 2;
      const reach = sm((t - T.mas) / 0.3);
      meF({ walk: u < 1 ? (t - t0) * 1.6 : undefined, stride: 0.8, face: t > T.mas + 0.2 ? "worried" : "smile", fwdR: lerp(0, 1.25, reach), elbowR: lerp(0.25, 0.6, reach), armR: lerp(0.18, 0.05, reach) });
      for (let i = 0; i < 5; i++) {
        const ct = CT[i]; ct.root.visible = true;
        const a2 = t * (1.6 + i * 0.3) + i * 1.3, r = 0.25 + (i % 2) * 0.15;
        const cx = 3.1 + (i - 2) * 0.22, cz = 1.95 + (i % 3) * 0.2;
        ct.root.position.set(cx + Math.cos(a2) * r * 0.6, 0, cz + Math.sin(a2) * r * 0.4);
        ct.root.rotation.y = a2 + Math.PI / 2;
        catF(i, { walk: t * 3 + i, face: (["open", "shock", "meow", "open", "shock"] as CatFace[])[i], hop: Math.max(0, Math.sin(t * 9 + i * 1.7)) * 0.05, tail: 2.2, headY: Math.sin(t * 5 + i) * 0.4 });
      }
      fx = catHead(CT[2]); cinf = 7;
    } else if (id === 4) {
      // lá fora: a porta abre, os gatos espiam entre as pernas, ficam agitados e disparam
      const open = sm((t - (T.porta - 0.25)) / 0.4);
      this.stDoor.rotation.y = open * 1.45;
      // puxa a porta de fora do arco da folha, depois dá um passo à frente pro limiar
      const step = sm((t - (T.porta + 0.2)) / 0.8);
      ME.root.visible = true; ME.root.position.set(lerp(ST + 0.36, ST + 0.05, step), 0, lerp(-0.62, -0.4, step));
      const shock = t > 9.45;
      meF({ walk: step > 0 && step < 1 ? t * 1.6 : undefined, stride: 0.5, face: shock ? "shock" : t > T.gatos ? "worried" : "neutral", fwdR: t < T.porta + 0.2 ? 1.0 : 0.3, elbowR: 0.4, armR: 0.2, armL: shock ? 0.9 : 0.2, lean: shock ? 0.1 : 0, nod: t > T.gatos && !shock ? 0.4 : 0 });
      for (let i = 0; i < 5; i++) {
        const ct = CT[i]; ct.root.visible = true;
        const go = clamp01((t - (9.6 + i * 0.04)) / 0.6);
        const ang = (i - 2) * 0.55;
        const base = V(ST + (i - 2) * 0.17, 0, -0.2 + Math.abs(i - 2) * 0.05);
        ct.root.position.copy(base).add(V(Math.sin(ang) * go * 3.2, 0, Math.cos(ang) * go * 3.2 + sm((t - T.gatos + 0.4) / 0.5) * 0.35));
        ct.root.rotation.y = ang;
        const agit = t > T.agitados - 0.05;
        catF(i, { walk: go > 0 ? t * 5 : agit ? t * 2.5 : undefined, face: go > 0 ? "angry" : agit ? (i % 2 ? "shock" : "open") : "cute", hop: agit && go === 0 ? Math.max(0, Math.sin(t * 11 + i * 2)) * 0.06 : 0, tail: agit ? 2.5 : 1, headY: agit ? Math.sin(t * 7 + i) * 0.5 : 0 });
        if (agit && go === 0) ct.root.scale.setScalar(1 + 0.08 * Math.max(0, Math.sin(t * 13 + i)));
      }
      fx = catHead(CT[2]); cinf = 9;
    } else if (id === 5) {
      // plano aberto: os gatos fogem pra cinco lados, você gira no lugar
      ME.root.visible = true; ME.root.position.set(ST, 0, 0.45); ME.root.rotation.y = Math.sin(t * 5) * 1.6;
      meF({ face: "shock", fwdL: 2.6, fwdR: 2.6, elbowL: 0.3, elbowR: 0.3, armL: 0.4, armR: 0.4, hop: Math.max(0, Math.sin(t * 12)) * 0.05 });
      for (let i = 0; i < 5; i++) {
        const ct = CT[i]; ct.root.visible = true;
        const ang = -0.7 + i * 0.35, d = 1.0 + (t - BS[4]) * 4.0;
        ct.root.position.set(ST + Math.sin(ang) * d, 0, 0.6 + Math.cos(ang) * d); ct.root.rotation.y = ang;
        catF(i, { walk: t * 5.5 + i, face: "angry", tail: 2 });
      }
      fx = headW(ME); cinf = 0;
    } else if (id === 6) {
      // a missão: punho pro alto, cara de herói
      ME.root.visible = true; ME.root.position.set(ST, 0, 0.6); ME.root.rotation.y = 0.15;
      const up = gest(T.missao - 0.2, 0.35);
      meF({ face: t > T.missao - 0.25 ? "proud" : "worried", fwdR: lerp(0.3, 2.7, clamp01(up)), elbowR: lerp(0.3, 0.5, clamp01(up)), armR: 0.25, fwdL: 0.3, elbowL: 1.6, armL: 0.5, lean: 0.06, hop: t > T.cinco && t < T.cinco + 0.3 ? Math.sin((t - T.cinco) / 0.3 * Math.PI) * 0.05 : 0 });
      sparkAt(handW(ME, true), T.resgatar, 0.35);
      fx = headW(ME); cinf = 14;
    } else if (id === 7) {
      // procurando na floresta, a mão na testa; acha a tartaruga anciã na pedra
      ME.root.visible = true;
      const t0 = BS[6], stop = T.tartaruga - 0.2, u = clamp01((t - t0) / (stop - t0));
      const a = V(FO - 3.4, 0, 1.6), b = YOU7;
      ME.root.position.copy(a).lerp(b, sm(u)); face(ME, u < 1 ? b : TURT);
      const look = u < 1 ? Math.sin(t * 2.2) * 0.7 : 0;
      ME.head.rotation.y = look;
      const ask = t > T.conselhos - 0.3;
      meF({ walk: u < 1 ? (t - t0) * 1.6 : undefined, stride: 0.8, face: u < 1 ? "think" : ask ? "talk" : "shock", mouth: ask ? flap(T.conselhos - 0.3, BS[7]) : 0,
        fwdR: u < 1 ? 2.25 : ask ? 1.2 : 0.4, elbowR: u < 1 ? 2.1 : ask ? 1.5 : 0.4, armR: u < 1 ? 0.35 : ask ? -0.3 : 0.2, fwdL: ask ? 1.2 : 0.2, elbowL: ask ? 1.5 : 0.3, armL: ask ? -0.3 : 0.18, nod: ask ? 0.25 : 0 });
      turtF({ face: t > T.tartaruga - 0.1 ? "old" : "happy", ext: 0.2 + 0.6 * sm((t - T.tartaruga + 0.2) / 0.5), headX: -0.1 });
      fx = t > stop ? TT.head.getWorldPosition(new THREE.Vector3()) : headW(ME); cinf = 8;
    } else if (id === 8) {
      // "só depois de ganhar uma carcaça de rato morto há 15d 04h 57m 23s"
      ME.root.visible = true; ME.root.position.copy(YOU7); face(ME, TURT);
      const gross = t > T.carcaca;
      meF({ face: gross ? (t > T.quinze ? "shock" : "worried") : "neutral", fwdL: gross ? 1.1 : 0.3, elbowL: gross ? 1.9 : 0.3, armL: 0.2, fwdR: 0.3, armR: 0.2, lean: gross ? 0.12 : 0, nod: gross ? -0.1 : 0.05 });
      const talk = flap(T.so - 0.05, T.segundos + 0.3);
      turtF({ face: talk > 0 ? "talk" : "old", mouth: talk, ext: 0.75, headX: -0.15 + Math.sin(t * 1.4) * 0.05 });
      TT.legs[0].rotation.x = -1.0 - Math.sin(t * 6) * 0.1 * (t > T.atende ? 1 : 0); // a "patinha" erguida
      const rp = TURT.clone().add(V(-0.36, 0, 0.32));
      const k = popS(this.rat.g, T.carcaca - 0.05, 1.0, 0.3);
      if (k > 0) { this.rat.g.position.copy(rp); this.rat.g.rotation.y = 0.8; puffAt(rp.clone().add(V(0, 0.1, 0)), T.carcaca - 0.05, 0.2, 5); }
      this.rat.flies.forEach((fl, i) => { const a = t * (5 + i) + i * 2; fl.position.set(Math.cos(a) * 0.14, 0.22 + Math.sin(t * 7 + i) * 0.04, Math.sin(a) * 0.14); });
      const n = [T.quinze, T.quatro, T.cinquenta, T.vinte].filter((x) => t > x - 0.05).length;
      popS(this.timer, T.quinze - 0.15, 1.0, 0.3);
      (this.timer.material as THREE.MeshBasicMaterial).map = this.timerTexs[n];
      this.timer.position.copy(TURT).add(V(-0.12, 1.02, -0.12)); this.timer.lookAt(cam.position);
      fx = t > T.carcaca ? rp.clone().add(V(0, 0.2, 0)) : TT.head.getWorldPosition(new THREE.Vector3()); cinf = 11;
    } else if (id === 9) {
      // dá o rato, ela engole; a prece: ajoelhado, mãos juntas; "por que existimos?"
      ME.root.visible = true; ME.root.position.copy(YOU7); face(ME, TURT);
      const give = sm((t - (T.depois - 0.1)) / 0.4), gulp = t > T.rato2 + 0.1, pray = sm((t - (T.prece - 0.2)) / 0.4);
      const rp = TURT.clone().add(V(-0.36, 0, 0.32));
      if (pray < 0.01) meF({ face: "worried", fwdR: lerp(0.4, 1.4, give) * (gulp ? 1 - sm((t - T.rato2 - 0.2) / 0.3) : 1), elbowR: 0.3, armR: 0.05, lean: -0.15 * give });
      else {
        meF({ face: t > T.porque - 0.1 ? "shock" : "sleep", blink: 1, fwdL: 1.25, fwdR: 1.25, elbowL: 1.7, elbowR: 1.7, armL: -0.32, armR: -0.32, nod: t > T.porque - 0.1 ? -0.15 : 0.35, lean: -0.1 });
        kneel(ME, pray);
      }
      if (!gulp || t < T.rato2 + 0.45) {
        this.rat.g.visible = true;
        const hand = handW(ME, true);
        const p = rp.clone().lerp(hand.add(V(0, -0.05, 0)), give);
        if (gulp) p.lerp(TT.head.getWorldPosition(new THREE.Vector3()), sm((t - T.rato2 - 0.1) / 0.3));
        this.rat.g.position.copy(p); this.rat.g.scale.setScalar(gulp ? Math.max(0.01, 1 - sm((t - T.rato2 - 0.1) / 0.32)) : 1);
      }
      const glow = sm((t - T.prece) / 0.8);
      turtF({ face: gulp && t < T.prece ? "happy" : glow > 0.5 ? "glow" : "old", mouth: 0, ext: gulp && t < T.rato2 + 0.5 ? 1.0 : 0.75, headX: t < T.rato2 + 0.3 ? 0.25 : -0.1 });
      glowAt(this.aura, TURT.clone().add(V(0, 0.55, -0.15)), glow * (1.6 + Math.sin(t * 3) * 0.1), 0.85 * glow);
      sparkAt(TURT.clone().add(V(0, 0.9, 0)), T.pre, 0.5);
      popS(this.bigQ, T.porque - 0.08, 0.75, 0.35); this.bigQ.position.copy(TURT).add(V(-0.1, 1.45, 0.1));
      fx = t < T.prece ? TT.head.getWorldPosition(new THREE.Vector3()) : headW(ME); cinf = 9;
    } else if (id === 10) {
      // não sabe: dá de ombros; o tempo começa a girar em volta
      ME.root.visible = true; ME.root.position.copy(YOU7); face(ME, V(FO - 0.3, 0, 3));
      const shrug = sm((t - (T.sabe - 0.25)) / 0.25);
      const spin = sm((t - (T.volta - 0.1)) / 0.4);
      ME.root.rotation.y += spin * (t - T.volta) * 9;
      meF({ face: spin > 0 ? "shock" : "worried", fwdL: 0.5, fwdR: 0.5, elbowL: lerp(0.3, 1.6, shrug), elbowR: lerp(0.3, 1.6, shrug), armL: lerp(0.18, 1.0, shrug), armR: lerp(0.18, 1.0, shrug), tilt: 0.15 * shrug, hop: spin * 0.12 });
      turtF({ face: "old", ext: 0.75 });
      if (spin > 0) {
        this.clocks.forEach((ck, i) => {
          if (i > 5) return;
          ck.g.visible = true; const a = t * 4 + (i / 6) * Math.PI * 2, r = 0.9 - spin * 0.2;
          ck.g.position.copy(YOU7).add(V(Math.cos(a) * r, 0.9 + Math.sin(t * 3 + i) * 0.3, Math.sin(a) * r)); ck.g.lookAt(cam.position); ck.g.scale.setScalar(0.3 * spin);
          ck.m.rotation.z = t * 20; ck.h.rotation.z = t * 2;
        });
        glowAt(this.glow, YOU7.clone().add(V(0, 0.9, 0)), spin * 1.8, 0.6 * spin);
      }
      fx = headW(ME); cinf = 12;
    } else if (id === 11 || id === 15) {
      // túnel do tempo: pra trás (11) e pra frente (15), girando no meio dos relógios
      ring(id === 11 ? -1 : 1, id === 11 ? 14 : 18, id === 15 ? 1 : 0);
      ME.root.visible = true;
      spinAt(ME, V(TU, 1.0, -0.4), Math.sin(t * 2) * 0.5, t * 2.4, t * (id === 11 ? 2.6 : -2.2));
      meF({ face: "shock", fwdL: 2.4, fwdR: 2.4, elbowL: 0.4, elbowR: 0.4, armL: 0.6, armR: 0.6 });
      float(ME);
      fx = V(TU, 1.0, -0.4); cinf = 0;
    } else if (id === 12) {
      // o princípio do universo: o Big Bang explode atrás de você
      ME.root.visible = true; ME.root.position.set(BB - 0.2, 0.4 + Math.sin(t * 2) * 0.05, 0.4); ME.root.rotation.y = -0.4;
      meF({ face: "shock", fwdL: 0.6, fwdR: 0.6, elbowL: 0.5, elbowR: 0.5, armL: 0.8, armR: 0.8, lean: 0.12 });
      float(ME);
      setBoom(this.bigBang, t - (BS[11] + 0.02), 5.5, false);
      this.plasma.forEach((p, i) => { const u = ((t - BS[11]) * 0.6 + i * 0.025) % 1, a = i * 2.399, b = (i * 0.37) % 1 * 2 - 1; p.visible = true; p.position.set(BB + Math.cos(a) * u * 9, 1.2 + b * u * 6, -9 + Math.sin(a) * u * 4 + u * 6); const k = 0.4 + u * 1.2; p.scale.set(k, k, 1); (p.material as THREE.SpriteMaterial).opacity = 1 - u * 0.7; });
      fx = headW(ME); cinf = 0;
    } else if (id === 13 || id === 14) {
      // os quarks (com rosto) presos pelos glúons (molas); você pergunta; eles cochicham a resposta
      const QP = [V(BB - 0.45, 1.15, -0.9), V(BB + 0.45, 1.25, -1.0), V(BB + 0.02, 1.9, -1.15)];
      const pops = this.quarks.map((q, i) => {
        q.root.visible = true;
        const bob = Math.sin(t * 2.2 + i * 2) * 0.06, jig = t > T.quarks - 0.05 && t < T.quarks + 0.6 ? Math.sin((t - T.quarks) * 18) * 0.06 : 0;
        const p = QP[i].clone().add(V(0, bob + jig, 0));
        if (id === 14) p.lerp(V(BB - 0.95, 1.55 - i * 0.08, 0.15 - i * 0.15), sm((t - BS[13]) / 0.5) * 0.45);
        q.root.position.copy(p); q.root.lookAt(cam.position.clone().lerp(V(BB - 1.3, 1.4, 0.3), 0.5));
        const tk = id === 14 ? flap(BS[13] + 0.2, T.existencia - 0.2) : flap(T.quarks - 0.05, T.gluons + 0.4) * (i === Math.floor(t * 3) % 3 ? 1 : 0.2);
        q.face(tk > 0.1 ? "talk" : t > T.gluons ? "laugh" : "smile", blink(i + 11), tk);
        q.root.scale.setScalar(1 + (t > T.quarks - 0.05 && t < T.quarks + 0.3 ? 0.25 * Math.sin((t - T.quarks + 0.05) / 0.35 * Math.PI) : 0));
        return p;
      });
      this.gluons.forEach((g, i) => {
        g.visible = true; stretch(g, pops[i], pops[(i + 1) % 3], 1);
        const br = t > T.gluons - 0.05 && t < T.gluons + 0.5 ? 3.0 : 1.8;
        (g.material as THREE.MeshBasicMaterial).color.set("#ffd84a").multiplyScalar(br);
      });
      ME.root.visible = true; ME.root.position.set(BB - 1.35, 0.45 + Math.sin(t * 1.8) * 0.05, 0.25); face(ME, V(BB, 1.0, -1.0));
      const aha = id === 14 && t > T.existencia - 0.1;
      meF({ face: id === 13 ? (t < T.quarks - 0.3 ? "talk" : "think") : aha ? "cheer" : "think", mouth: id === 13 ? flap(BS[12], T.quarks - 0.3) : 0,
        fwdR: aha ? 2.6 : id === 13 ? 1.0 + gest(T.particulas, 0.3) * 0.4 : 1.5, elbowR: aha ? 0.4 : id === 13 ? 0.6 : 2.0, armR: aha ? 0.4 : 0.1, fwdL: aha ? 2.6 : 0.3, elbowL: aha ? 0.4 : 0.3, armL: aha ? 0.4 : 0.2, nod: id === 14 && !aha ? 0.15 + Math.sin(t * 7) * 0.08 : 0, tilt: id === 14 && !aha ? -0.15 : 0 });
      float(ME);
      if (id === 14) { popS(this.bang, T.existencia - 0.08, 0.35); this.bang.position.copy(headW(ME)).add(V(0.1, 0.48, 0)); sparkAt(headW(ME).add(V(0, 0.2, 0)), T.existencia, 0.5); glowAt(this.glow, headW(ME), sm((t - T.existencia) / 0.3) * 1.6, 0.5); }
      this.plasma.forEach((p, i) => { if (i > 24) return; const a = i * 2.399, u = (t * 0.05 + i * 0.04) % 1; p.visible = true; p.position.set(BB + Math.cos(a) * (3 + u * 3), 1.2 + Math.sin(a * 1.7) * 2.5, -4 - (i % 5) * 1.5); p.scale.set(0.7, 0.7, 1); (p.material as THREE.SpriteMaterial).opacity = 0.8; });
      fx = id === 13 ? this.quarks[0].root.position.clone() : headW(ME); cinf = id === 13 ? 9 : 12;
    } else if (id === 16) {
      // o futuro que no passado era o seu presente…: você do passado (criança), do presente e do futuro (velho) se apontando
      ring(1, 3, 0);
      this.rings.forEach((r) => { if (r.position.z > -3.2) r.visible = false; }); this.clocks.forEach((ck) => { if (ck.g.position.z > -3.2) ck.g.visible = false; });
      const C = V(TU, 0, -0.6);
      const who = [KID, ME, OLD];
      const ang = [Math.PI * 0.5 + 0.9, Math.PI * 1.5 + 0.2, Math.PI * 0.5 - 0.9];
      const pos = ang.map((a) => C.clone().add(V(Math.cos(a) * 0.95, 0.35, Math.sin(a) * 0.95)));
      const hl = (t > T.passado2 - 0.1 ? 0 : t > T.futuro2 - 0.1 ? 2 : t > T.presente - 0.1 ? 1 : 1);
      who.forEach((ch, i) => {
        ch.root.visible = true; ch.root.position.copy(pos[i]).add(V(0, Math.sin(t * 2 + i) * 0.04, 0)); face(ch, pos[(i + 1) % 3]);
        const on = i === hl;
        ch.pose({ t: t + i, blink: blink(i + 4), face: on ? "talk" : (["shock", "worried", "shock"] as const)[i], mouth: on ? 0.5 + 0.5 * Math.sin(t * 24) : 0,
          fwdR: 1.55, elbowR: 0.1, armR: 0.1, fwdL: 0.3, armL: 0.3, elbowL: 0.6, lean: on ? 0.05 : -0.05, hop: on ? Math.abs(Math.sin(t * 6)) * 0.03 : 0 });
        float(ch);
      });
      fx = C.clone().add(V(0, 1.2, 0)); cinf = 0;
    } else if (id === 17) {
      // de volta à tartaruga, com a resposta
      ME.root.visible = true; ME.root.position.copy(YOU7); face(ME, TURT);
      const land = t - BS[16];
      if (land < 0.4) ME.root.position.y += Math.max(0, 0.5 - land * 1.6) * (land < 0.3 ? 1 : 0);
      puffAt(YOU7.clone().add(V(0, 0.15, 0)), BS[16], 0.4, 6);
      meF({ face: t > T.resposta - 0.2 ? "talk" : "cheer", mouth: flap(T.resposta - 0.2, BS[17]), fwdR: 1.6 + gest(T.resposta, 0.3) * 0.6, elbowR: 0.5, armR: 0.2, fwdL: 0.9, elbowL: 0.6, armL: 0.3, lean: t > T.falar ? -0.12 : 0, hop: land < 0.35 ? 0 : 0 });
      turtF({ face: "old", blink: Math.sin(t * 1.3) > 0.6 ? 1 : 0.5, ext: 0.6, headX: 0.1 });
      fx = headW(ME); cinf = 12;
    } else if (id === 18) {
      // ela tosse, treme, tenta falar onde estão os gatos… e morre (vira de costas, olho de X); a alma sobe
      ME.root.visible = true; ME.root.position.copy(YOU7); face(ME, TURT);
      const dead = t > T.morre - 0.05;
      meF({ face: dead ? "shock" : t > T.onde - 0.2 ? "worried" : "neutral", fwdL: dead ? 1.5 : 0.8, fwdR: dead ? 1.5 : 0.8, elbowL: 0.5, elbowR: 0.5, armL: dead ? 0.7 : 0.1, armR: dead ? 0.7 : 0.1, lean: dead ? 0.15 : -0.1 });
      const cough = (t > T.porem && t < T.porem + 0.7) || (t > T.velha + 0.4 && t < T.velha + 0.8);
      const talk = flap(T.antes - 0.05, T.gatos3 + 0.3);
      const fl = sm((t - (T.morre - 0.05)) / 0.35);
      turtF({ face: dead ? "dead" : cough ? "cough" : talk > 0 ? "talk" : "old", mouth: talk, ext: dead ? 0.3 : 0.8, shake: cough ? 1 : t > T.velha ? 0.35 : 0, headX: cough ? 0.25 : -0.1, flip: fl });
      if (!dead && t > T.antes) TT.legs[0].rotation.x = -1.2 + Math.sin(t * 25) * 0.08;
      if (fl > 0) TT.body.position.y += fl * 0.12;
      if (dead) {
        const u = t - (T.morre + 0.1);
        if (u > 0) { this.soul.root.visible = true; this.soul.root.position.copy(TURT).add(V(0, 0.3 + u * 0.55, 0)); this.soul.root.rotation.copy(TT.root.rotation); this.soul.root.scale.setScalar(0.85); this.soul.pose({ t, face: "happy", ext: 0.7, headX: Math.sin(t * 3) * 0.1 }); }
      }
      fx = TT.head.getWorldPosition(new THREE.Vector3()); cinf = 11;
    } else if (id === 19) {
      // o globo: você no Brasil; ele gira e mostra o javali do outro lado
      const u = sm((t - (T.javali - 0.1)) / 1.3);
      const lon = lerp(-47, 118, u), lat = lerp(-14, 24, u);
      this.globe.rotation.set((lat * Math.PI) / 180, (-(lon + 90) * Math.PI) / 180, 0, "XYZ");
      this.globe.updateMatrixWorld(true);
      const place = (o: THREE.Object3D, lo: number, la: number, sc: number) => {
        const p = lonLat(lo, la, 3).applyMatrix4(this.globe.matrixWorld);
        const n = p.clone().sub(this.globe.position).normalize();
        o.position.copy(p); o.quaternion.setFromUnitVectors(V(0, 1, 0), n); o.scale.setScalar(sc);
      };
      ME.root.visible = true; place(ME.root, -47, -14, 0.55);
      ME.root.rotateY(Math.PI * 0.1);
      meF({ face: u > 0.2 ? "shock" : "think", fwdR: 2.25, elbowR: 2.1, armR: 0.35 });
      this.boar.root.visible = true; place(this.boar.root, 118, 24, Math.max(0.001, 0.85 * popS(new THREE.Object3D(), T.javali + 0.3, 1, 0.35))); this.boar.root.rotateY(-0.4);
      this.boar.pose({ t, face: "calm", blink: blink(8) });
      fx = V(GL, 0, 3); cinf = 0;
    } else if (id === 20) {
      // preguiça: bocejo enorme, ombros caem
      ME.root.visible = true; ME.root.position.copy(YOU7).add(V(-0.1, 0, 0.25)); ME.root.rotation.y = 0.45;
      const yawn = t > T.preguica - 0.15 && t < T.jornada - 0.2;
      const slump = sm((t - (T.jornada - 0.3)) / 0.4);
      meF({ face: yawn ? "sleep" : slump > 0 ? "sad" : "neutral", blink: yawn ? 1 : blink(1), fwdL: yawn ? 2.8 : 0.1, fwdR: yawn ? 2.8 : 0.1, elbowL: yawn ? 0.5 : 0.1, elbowR: yawn ? 0.5 : 0.1, armL: yawn ? 0.35 : 0.08, armR: yawn ? 0.35 : 0.08, lean: yawn ? 0.2 : -0.25 * slump, nod: yawn ? -0.3 : 0.45 * slump });
      turtF({ face: "dead", flip: 1, ext: 0.3 }); TT.body.position.y += 0.12;
      popS(this.zzz, T.jornada, 0.22); this.zzz.position.copy(headW(ME)).add(V(0.3, 0.45 + (t - T.jornada) * 0.2, 0));
      fx = headW(ME); cinf = 12;
    } else if (id === 21) {
      // cava com uma colher e uma vassoura de metal… por 200 anos (o céu pisca, você envelhece e afunda no buraco)
      const aged = t > 59.15;
      const ch = aged ? OLD : ME;
      ch.root.visible = true;
      const dig = clamp01((t - T.cava) / (60.75 - T.cava));
      const depth = sm(clamp01((t - T.duzentos) / (60.75 - T.duzentos))) * 1.15;
      ch.root.position.set(HOLE.x - 0.05, -depth, HOLE.z - 0.05); ch.root.rotation.y = 0.5;
      const st = Math.sin(t * (t > T.duzentos ? 22 : 13));
      const showS = t > T.colher - 0.1 && t < T.colher + 0.45, showB = t > T.vassoura - 0.1 && t < T.vassoura + 0.45;
      ch.pose({ t, blink: blink(1), face: showS || showB ? "proud" : aged ? "worried" : "think", fwdR: showS ? 2.6 : 1.1 + st * 0.45, elbowR: showS ? 0.3 : 0.4, armR: 0.15, fwdL: showB ? 2.6 : 1.1 - st * 0.45, elbowL: showB ? 0.3 : 0.4, armL: 0.15, lean: showS || showB ? 0 : -0.3, nod: 0.3 });
      ch.armR.tip.add(this.tools.spoon); this.tools.spoon.visible = true; this.tools.spoon.position.set(0, 0, 0); this.tools.spoon.rotation.set(0, 0, 0);
      ch.armL.tip.add(this.tools.broom); this.tools.broom.visible = true; this.tools.broom.position.set(0, 0, 0); this.tools.broom.rotation.set(0, 0, 0);
      this.holeDisc.scale.setScalar(0.3 + 0.32 * sm(dig * 3));
      const ph = 0.3 + dig * 1.3; this.pile.scale.set(ph * 0.9, ph, ph * 0.9); this.pile.position.y = ph / 2;
      if (t > T.cava) for (let k = 0; k < 6; k++) { const t0 = T.cava + k * 0.55 + Math.floor((t - T.cava) / 3.3) * 3.3; puffAt(V(HOLE.x + 0.3, 0.1, HOLE.z + 0.1), t0 + (k % 2) * 0.27, 0.22, 5, this.dusts); }
      puffAt(headW(OLD.root.visible ? OLD : ME), 59.0, 0.5, 8);
      if (showS) sparkAt(handW(ch, true).add(V(0, -0.2, 0)), T.colher, 0.3);
      if (showB) sparkAt(handW(ch, false).add(V(0, -0.5, 0)), T.vassoura, 0.4);
      fx = headW(ch); cinf = 8;
    } else if (id === 22) {
      // o globo cortado: você desce pelo túnel, passa pelo núcleo e sai do outro lado
      OLD.root.visible = true;
      const u = sm((t - BS[21]) / (T.planeta2 - BS[21] + 0.05));
      const y = lerp(3.2, -3.35, u);
      OLD.root.scale.setScalar(0.32);
      spinAt(OLD, V(GL + 20, y, 0.3), 0, 0, u > 0.5 ? Math.PI : 0);
      oldF({ face: u > 0.95 ? "cheer" : "shock", fwdL: 2.6, fwdR: 2.6, elbowL: 0.3, elbowR: 0.3, armL: 0.3, armR: 0.3 });
      sparkAt(V(GL + 20, -3.2, 0.3), T.planeta2, 0.6);
      fx = V(GL + 20, 0, 0); cinf = 0;
    } else if (id === 23) {
      // sai na neve do outro lado: a toca vazia, caixa de mudança, pegadas que somem
      OLD.root.visible = true;
      const up = sm((t - BS[22]) / 0.7);
      OLD.root.position.set(HOLE2.x, lerp(-1.5, 0, up) + (up > 0.9 && t < BS[22] + 1.0 ? Math.sin((t - BS[22] - 0.7) / 0.3 * Math.PI) * 0.08 : 0), HOLE2.z + 0.05);
      OLD.root.rotation.y = t > T.chega ? lerp(0.1, 0.55, sm((t - T.chega) / 0.4)) : 0.1;
      const huh = t > T.mudou - 0.1;
      oldF({ face: huh ? "worried" : t > T.chega ? "think" : "cheer", fwdR: huh ? 2.5 : up < 1 ? 2.6 : 0.4, elbowR: huh ? 2.3 : 0.3, armR: huh ? 0.45 : 0.3, fwdL: up < 1 ? 2.6 : 0.3, elbowL: 0.3, armL: 0.3, tilt: huh ? 0.15 : 0 });
      if (t > T.chega + 0.2) OLD.head.rotation.y = Math.sin((t - T.chega) * 2.5) * 0.4;
      popS(this.qMark, T.mudou - 0.05, 0.32); this.qMark.position.copy(headW(OLD)).add(V(0.25, 0.45, 0));
      fx = headW(OLD); cinf = 7;
    } else if (id === 24) {
      // zoom pra trás: da Terra até a borda do universo observável
      const u = clamp01((t - BS[23]) / (BS[24] - BS[23] - 0.15));
      cmbMat.uniforms.vis.value = sm((u - 0.45) / 0.4);
      this.zoomEarth.rotation.y = t * 0.3;
      fx = V(ZO, 0, 0); cinf = 0;
    } else if (id === 25 || id === 26) {
      // o liquidificador: miojo, salsicha e sardinha; bate tudo; a energia vira um buraco de minhoca
      OLD.root.visible = true;
      const built = id === 26 || t > T.constroi;
      this.table2.visible = built;
      if (id === 25) popS(this.table2, T.constroi - 0.05, 1, 0.35);
      if (id === 25) puffAt(TBL.clone().add(V(0, 0.7, 0)), T.constroi - 0.05, 0.6, 8);
      const yawn = id === 25 && t > T.preguica2 - 0.2 && t < T.preguica2 + 0.6;
      const IT = [T.miojo, T.salsicha, T.sardinha];
      const curIdx = IT.findIndex((x, i) => t > x - 0.15 && t < (IT[i + 1] ?? T.batido) - 0.15);
      const blend = t > T.batido - 0.05;
      const jumping = id === 26 && t > T.minhoca2 - 0.25;
      if (!jumping) { OLD.root.position.set(TBL.x + 0.22, 0, TBL.z - 0.62); OLD.root.rotation.y = 0; }
      else {
        const v = sm((t - (T.minhoca2 - 0.25)) / 0.45);
        OLD.root.position.copy(V(TBL.x + 0.22, 0, TBL.z - 0.62).lerp(PORT.clone().add(V(0, -0.7, -0.2)), v)); OLD.root.position.y += Math.sin(v * Math.PI) * 0.5;
        face(OLD, PORT); OLD.root.scale.setScalar(Math.max(0.01, 1 - v * 0.9));
      }
      const shocked = id === 26 && t > T.energia - 0.1;
      oldF({ face: yawn ? "sleep" : jumping ? "cheer" : shocked ? "shock" : curIdx >= 0 ? "proud" : blend ? "grin" : "think", blink: yawn ? 1 : blink(2),
        fwdR: yawn ? 2.8 : curIdx >= 0 ? 1.7 : blend && id === 25 ? 1.1 : shocked ? 1.6 : 0.4, elbowR: curIdx >= 0 ? 0.6 : 0.5, armR: shocked ? 0.7 : 0.1,
        fwdL: yawn ? 2.8 : shocked ? 1.6 : 0.3, elbowL: 0.5, armL: shocked ? 0.7 : 0.2, lean: shocked && !jumping ? 0.15 : 0 });
      this.ingr.forEach((g, i) => {
        const t0 = IT[i];
        if (t < t0 - 0.15) return;
        const drop = sm((t - (t0 + 0.12)) / 0.3);
        if (drop >= 1) return;
        g.visible = id === 25;
        const hp = handW(OLD, true).add(V(0, 0.05, 0.04));
        g.position.copy(hp.lerp(TBL.clone().add(V(-0.25, 1.15, 0)), drop)); g.rotation.set(0, t * 3, drop * 1.5);
        g.scale.setScalar(Math.max(0.001, 1.6 * popS(new THREE.Object3D(), t0 - 0.15, 1, 0.25)));
      });
      const anyIn = t > T.miojo + 0.4;
      this.blend.mush.visible = anyIn || id === 26;
      this.blend.mush.scale.y = Math.min(1, 0.35 + (t > T.salsicha + 0.4 ? 0.3 : 0) + (t > T.sardinha + 0.4 ? 0.35 : 0));
      if (blend || id === 26) {
        this.blend.blades.rotation.y = t * 60; this.blend.mush.rotation.y = t * 25;
        this.blend.g.position.x = -0.25 + Math.sin(t * 70) * 0.008; this.blend.g.rotation.z = Math.sin(t * 53) * 0.03;
        (this.blend.mush.material as THREE.MeshToonMaterial).color.set(id === 26 ? "#ffe0a0" : "#d8a060");
      }
      const bp = TBL.clone().add(V(-0.25, 1.15, 0));
      if (id === 26) {
        const e = sm((t - (T.energia - 0.3)) / 0.5);
        glowAt(this.glow, bp, e * (1.2 + Math.sin(t * 20) * 0.15) * (t > T.vira ? 1 - sm((t - T.vira) / 0.4) * 0.5 : 1), 0.9);
        setBoom(this.smallBoom, t - T.energia, 0.5, false); this.smallBoom.g.position.copy(bp);
        const op = sm((t - (T.vira - 0.1)) / 0.45);
        this.portal.visible = op > 0.01; this.portal.position.copy(PORT); this.portal.scale.setScalar(Math.max(0.01, backOut(op) * 0.8)); this.portal.rotation.set(0, -0.35, 0);
        sparkAt(PORT, T.vira, 1.0);
      }
      fx = id === 25 ? (t > T.miojo - 0.3 ? bp : headW(OLD)) : headW(OLD); cinf = 10;
    } else if (id >= 27 && id <= 32) {
      // a borda do universo observável
      const OP = V(ED - 0.65, 0, 0.15), BP = V(ED + 0.75, 0, -0.35), WP = V(ED + 1.7, 0, -2.4);
      OLD.root.visible = true; OLD.root.position.copy(OP); face(OLD, id >= 29 && id <= 31 ? WP : BP);
      const boarOn = id <= 28 || (id === 29 && t < T.transforma);
      this.boar.root.visible = boarOn; this.boar.root.position.copy(BP); this.boar.root.rotation.y = Math.atan2(OP.x - BP.x, OP.z - BP.z);
      if (id === 27) {
        // chega pelo buraco de minhoca; o javali exige a sua alma
        const arr = sm((t - BS[26]) / 0.6);
        this.portal2.visible = t < BS[26] + 1.4; this.portal2.position.set(ED - 1.7, 1.1, 0.4); this.portal2.rotation.y = 0.6;
        this.portal2.scale.setScalar(Math.max(0.01, 1.0 * (1 - sm((t - BS[26] - 0.9) / 0.5))));
        OLD.root.position.copy(V(ED - 1.7, 0.4, 0.4).lerp(OP, arr)); OLD.root.position.y += Math.sin(arr * Math.PI) * 0.4;
        const ask = t > T.exige - 0.15;
        oldF({ face: arr < 1 ? "shock" : ask ? "worried" : "neutral", fwdL: arr < 1 ? 2.4 : 0.3, fwdR: arr < 1 ? 2.4 : 0.3, elbowL: 0.3, elbowR: 0.3, armL: 0.4, armR: 0.4 });
        this.boar.pose({ t, face: ask ? "greedy" : "calm", blink: blink(8), headX: ask ? -0.15 + gest(T.exige, 0.3) * 0.15 : 0, jaw: flap(T.exige - 0.1, T.alma + 0.3) * 0.6, walk: ask && t < T.exige + 0.5 ? (t - T.exige) * 2 : undefined });
        if (ask) this.boar.root.position.lerp(OP, 0.12 * sm((t - T.exige) / 0.5));
        popS(this.thinkSoul, T.alma - 0.1, 0.9, 0.35); this.thinkSoul.position.copy(BP).add(V(0.35, 1.75, 0.2));
        fx = t > T.exige - 0.2 ? this.boar.head.getWorldPosition(new THREE.Vector3()) : headW(OLD); cinf = 9;
      } else if (id === 28) {
        // lembra da tartaruga, tira a alma dela do bolso e entrega; o javali come
        const hold = t > T.pega - 0.05, give = sm((t - (T.entrega - 0.1)) / 0.5), eat = t > T.come - 0.2;
        oldF({ face: t < T.lembra - 0.1 ? "worried" : hold ? (eat ? "grin" : "smile") : "think", fwdR: hold ? lerp(1.0, 1.55, give) : t < T.lembra ? 0.3 : 1.7, elbowR: hold ? lerp(0.9, 0.2, give) : t < T.lembra ? 0.3 : 2.1, armR: hold ? -0.15 : 0.3,
          fwdL: hold && give < 0.5 ? 1.0 : 0.3, elbowL: hold && give < 0.5 ? 0.9 : 0.3, armL: hold && give < 0.5 ? -0.15 : 0.2, tilt: t < T.lembra ? Math.sin(t * 3) * 0.08 : 0 });
        popS(this.thinkTurtle, T.lembra - 0.1, 0.85, 0.35, T.pega - 0.1); this.thinkTurtle.position.copy(headW(OLD)).add(V(-0.35, 0.65, 0.1));
        const bh = this.boar.head.getWorldPosition(new THREE.Vector3()).add(V(0, -0.1, 0.2));
        if (hold && !(eat && t > T.come + 0.25)) {
          this.soul.root.visible = true;
          const hp = handW(OLD, true).lerp(handW(OLD, false), give < 0.5 ? 0.5 : 0);
          const p = hp.clone().add(V(0, 0.08, 0.05)).lerp(bh, eat ? sm((t - (T.come - 0.2)) / 0.4) : give * 0.55);
          this.soul.root.position.copy(p); this.soul.root.rotation.set(0, OLD.root.rotation.y, 0);
          this.soul.root.scale.setScalar(0.38 * (eat ? Math.max(0.01, 1 - sm((t - (T.come - 0.1)) / 0.35)) : popS(new THREE.Object3D(), T.pega - 0.05, 1, 0.3)));
          this.soul.pose({ t, face: give > 0.3 ? "open" : "happy", ext: 0.7, walk: t * 1.5 });
          puffAt(hp, T.pega - 0.05, 0.25, 5);
        }
        this.boar.pose({ t, face: give > 0.2 ? "greedy" : "calm", blink: blink(8), jaw: give > 0.3 && !(t > T.come + 0.2) ? 0.9 : t > T.come + 0.2 && t < T.come + 0.7 ? 0.4 * Math.abs(Math.sin((t - T.come) * 18)) : 0, headX: eat ? 0.15 : -0.05 });
        fx = t < T.pega ? headW(OLD) : this.soul.root.position.clone(); cinf = 10;
      } else if (id === 29) {
        // brilha, treme e vira um lobo gigante que uiva; a realidade racha
        const tr = T.transforma;
        if (t < tr) {
          const sh = sm((t - T.consumir) / 1.2);
          this.boar.root.position.x += Math.sin(t * 50) * 0.02 * sh;
          this.boar.pose({ t, face: sh > 0.4 ? "shut" : "greedy", jaw: 0.2, headX: -0.2 * sh });
          glowAt(this.glow, BP.clone().add(V(0, 0.6, 0)), sh * 2.4, 0.8 * sh);
        } else {
          this.boar.root.visible = false;
          const g = backOut((t - tr) / 0.8);
          this.wolf.root.visible = true; this.wolf.root.position.copy(WP); this.wolf.root.rotation.y = Math.atan2(OP.x - WP.x, OP.z - WP.z);
          this.wolf.root.scale.setScalar(Math.max(0.05, 4.2 * g));
          const howl = t > T.lobo - 0.05 && t < T.ameaca - 0.1;
          this.wolf.pose({ t, face: t > T.ameaca - 0.1 ? "angry" : "glow", rear: howl ? 0.35 : 0, headX: howl ? -0.7 : 0.1, jaw: howl ? 1.0 : t > T.destruir ? 0.6 + 0.2 * Math.sin(t * 10) : 0.2, crouch: t > T.ameaca ? 0.4 : 0 });
          glowAt(this.glow, WP.clone().add(V(0, 2.5, 0)), (1 - clamp01((t - tr) / 0.5)) * 7, 0.9);
        }
        const scared = t > tr;
        oldF({ face: scared ? "shock" : "worried", fwdL: scared ? 1.4 : 0.4, fwdR: scared ? 1.4 : 0.4, elbowL: scared ? 1.2 : 0.3, elbowR: scared ? 1.2 : 0.3, armL: 0.6, armR: 0.6, lean: scared ? 0.18 : 0 });
        fx = t < tr ? BP.clone().add(V(0, 0.8, 0)) : WP.clone().add(V(0, 3.5, 0)); cinf = t < tr ? 9 : 4;
        this.dbl = crackOld(f) * 0.004 * (Math.sin(t * 30) > 0 ? 1 : -1);
      } else if (id === 30) {
        // pra proteger os gatos: a vitamina B12; bebe e fica com a aura vermelha
        this.wolf.root.visible = true; this.wolf.root.position.copy(WP); this.wolf.root.scale.setScalar(4.2); this.wolf.root.rotation.y = Math.atan2(OP.x - WP.x, OP.z - WP.z);
        this.wolf.pose({ t, face: "angry", jaw: 0.6 + 0.2 * Math.sin(t * 10), crouch: 0.4 });
        face(OLD, V(ED + 0.9, 0, 2.2));
        const drink = sm((t - (T.vitamina - 0.25)) / 0.3) * (1 - sm((t - (T.b12 + 0.1)) / 0.25));
        const has = t > T.usa - 0.1;
        oldF({ face: t > T.b12 - 0.05 ? "proud" : drink > 0.3 ? "sleep" : has ? "grin" : "worried", blink: drink > 0.3 ? 1 : blink(2),
          fwdR: has ? lerp(1.1, 2.3, drink) : 0.3, elbowR: has ? lerp(0.8, 2.3, drink) : 0.3, armR: has ? lerp(0.1, 0.5, drink) : 0.2, fwdL: t > T.b12 ? 0.9 : 0.3, elbowL: t > T.b12 ? 1.9 : 0.3, armL: 0.4,
          nod: drink > 0.3 ? -0.35 : 0, hop: t > T.b12 && t < T.b12 + 0.3 ? Math.sin((t - T.b12) / 0.3 * Math.PI) * 0.12 : 0 });
        popS(this.thinkCat, T.proteger - 0.1, 0.75, 0.3, T.usa - 0.2); this.thinkCat.position.copy(headW(OLD)).add(V(-0.35, 0.6, 0.1));
        if (has) { const v = this.tools.b12; v.visible = true; OLD.armR.tip.add(v); v.position.set(0, -0.06, 0.03); v.rotation.set(drink * 2.2, 0, 0); v.scale.setScalar(popS(new THREE.Object3D(), T.usa - 0.1, 1.3, 0.25)); }
        const au = sm((t - (T.b12 - 0.05)) / 0.3);
        glowAt(this.redAura, OP.clone().add(V(0, 0.95, 0)), au * (2.4 + Math.sin(t * 16) * 0.15), 0.85 * au);
        sparkAt(headW(OLD), T.b12, 0.6);
        fx = headW(OLD); cinf = 12;
        this.dbl = crackOld(f) * 0.003 * (Math.sin(t * 30) > 0 ? 1 : -1);
      } else if (id === 31) {
        // o golpe da vitamina B12: soco, raio vermelho, o lobo explode, a realidade se conserta
        const hit = T.acaba;
        const wolfOn = t < hit + 0.1;
        this.wolf.root.visible = wolfOn; this.wolf.root.position.copy(WP); this.wolf.root.scale.setScalar(4.2 * (t > hit - 0.05 ? 1 + 0.15 * sm((t - hit + 0.05) / 0.15) : 1)); this.wolf.root.rotation.y = Math.atan2(OP.x - WP.x, OP.z - WP.z);
        this.wolf.pose({ t, face: t > hit - 0.2 ? "shut" : "angry", jaw: 0.7, crouch: 0.4, headX: t > hit - 0.2 ? -0.3 : 0 });
        const punch = sm((t - BS[30]) / 0.12), win = t > T.todas - 0.2;
        if (!win) oldF({ face: "proud", fwdR: lerp(0.6, 1.62, punch), elbowR: lerp(1.8, 0.0, punch), armR: lerp(0.3, 0.02, punch), fwdL: 0.9, elbowL: 2.0, armL: 0.4, lean: -0.1 * punch });
        else oldF({ face: "cheer", fwdL: 2.8, fwdR: 2.8, elbowL: 0.2, elbowR: 0.2, armL: 0.35, armR: 0.35, hop: Math.abs(Math.sin((t - T.todas) * 8)) * 0.06 });
        const au = 1 - sm((t - hit - 0.4) / 0.6);
        glowAt(this.redAura, OP.clone().add(V(0, 0.95, 0)), au * 2.4, 0.85 * au);
        if (t > BS[30] + 0.05 && t < hit + 0.15) {
          this.beam.visible = true; const hp = handW(OLD, true), tg = WP.clone().add(V(0, 2.2, 0));
          stretch(this.beam, hp, hp.clone().lerp(tg, sm((t - BS[30] - 0.05) / 0.15)), 0.09 + Math.sin(t * 40) * 0.01);
        }
        this.wolfBoom.g.position.copy(WP).add(V(0, 2.2, 0)); setBoom(this.wolfBoom, t - hit, 1.6, true);
        sparkAt(WP.clone().add(V(0, 2.2, 0.5)), hit + 0.1, 2.0, 10);
        fx = t < hit ? headW(OLD) : WP.clone().add(V(0, 2, 0)); cinf = 4;
        this.dbl = crackOld(f) * 0.003 * (Math.sin(t * 30) > 0 ? 1 : -1);
      } else {
        // toda a sabedoria do universo… menos onde estão os gatos
        const up = sm((t - BS[31]) / 0.6);
        OLD.root.position.copy(OP).add(V(0, 0.15 + 0.45 * up + Math.sin(t * 2) * 0.04, 0)); OLD.root.rotation.y = 0.2;
        const sad = t > T.gatos4 - 0.3;
        oldF({ face: sad ? "sad" : t > T.menos - 0.1 ? "think" : t > T.sabedoria ? "proud" : "smile", fwdL: sad ? 0.4 : 0.9, fwdR: sad ? 0.4 : 0.9, elbowL: sad ? 0.3 : 1.2, elbowR: sad ? 0.3 : 1.2, armL: sad ? 0.1 : -0.25, armR: sad ? 0.1 : -0.25, nod: sad ? 0.35 : -0.05 });
        crossLegs(OLD);
        const wis = sm((t - (T.sabedoria - 0.2)) / 0.5) * (1 - 0.6 * sm((t - T.menos) / 0.5));
        glowAt(this.aura, headW(OLD).add(V(0, -0.3, -0.05)), wis * (2.2 + Math.sin(t * 3) * 0.1), 0.8 * wis);
        this.eqs.forEach((e, i) => {
          const k = popS(e, T.sabedoria + i * 0.12, 1, 0.3) * (1 - sm((t - T.menos - i * 0.05) / 0.35));
          e.visible = k > 0.01; const a = t * 0.9 + (i / 6) * Math.PI * 2, r = 0.85 + (t > T.tudo ? 0.15 : 0);
          e.position.copy(headW(OLD)).add(V(Math.cos(a) * r, Math.sin(a * 1.3) * 0.35 + 0.1, Math.sin(a) * r * 0.5));
          e.scale.set(0.5 * k, 0.16 * k, 1);
        });
        popS(this.thinkCat, T.menos + 0.3, 0.85, 0.35); this.thinkCat.position.copy(headW(OLD)).add(V(0.3, 0.68, 0.1));
        fx = headW(OLD); cinf = 10;
      }
      if (id >= 29 && id <= 31) {
        // rachaduras: o céu pisca junto
        const k = crackOld(f);
        cmbMat.uniforms.vis.value = 1 - 0.4 * k * (Math.sin(t * 37) > 0.3 ? 1 : 0);
      }
    } else if (id === 33) {
      // procura pelo resto da vida: velhinho com lanterna, chamando os gatos
      OLD.root.visible = true;
      const t0 = BS[32], stop = T.nunca - 0.1, u = clamp01((t - t0) / (stop - t0));
      const a = V(FO - 3.8, 0, 1.4), b = V(FO - 2.2, 0, 1.0);
      OLD.root.position.copy(a).lerp(b, u); face(OLD, b); if (u >= 1) OLD.root.rotation.y = 0.5;
      const call = t < stop && Math.sin(t * 2.4) > 0;
      OLD.head.rotation.y = u < 1 ? Math.sin(t * 1.7) * 0.5 : 0;
      oldF({ walk: u < 1 ? (t - t0) * 1.0 : undefined, stride: 0.55, face: u >= 1 ? "sad" : call ? "talk" : "worried", mouth: call ? 0.8 : 0, fwdR: 0.9, elbowR: 0.6, armR: 0.1, fwdL: call ? 2.3 : 0.2, elbowL: call ? 2.1 : 0.2, armL: call ? 0.35 : 0.1, lean: -0.15, nod: u >= 1 ? 0.4 : 0.1 });
      const lt = this.tools.lantern; lt.visible = true; OLD.armR.tip.add(lt); lt.position.set(0, -0.02, 0.02); lt.rotation.set(0, 0, 0);
      fx = headW(OLD); cinf = 8;
    } else if (id === 34) {
      // o mercado está fechado (de noite)
      this.shutter.scale.y = 1; this.shutter.position.y = 1.2;
      OLD.root.visible = true;
      const t0 = BS[33], u = clamp01((t - t0) / (T.fechado - 0.15 - t0));
      const a = V(ST + 2.6, 0, 8.0), b = V(ST + 1.55, 0, 10.15);
      OLD.root.position.copy(a).lerp(b, sm(u)); face(OLD, V(ST + 1.5, 0, 12));
      const shut = t > T.fechado - 0.1;
      oldF({ walk: u < 1 ? (t - t0) * 1.0 : undefined, stride: 0.55, face: shut ? "sad" : "neutral", fwdR: 0.3, armR: 0.15, fwdL: 0.3, armL: 0.15, lean: shut ? -0.2 : -0.1, nod: shut ? 0.45 : 0.1 });
      popS(this.xMark, T.fechado - 0.05, 0.9, 0.3); this.xMark.position.set(ST + 2.1, 2.0, MARKET_Z - 0.3);
      fx = headW(OLD); cinf = 7;
    } else if (id === 35) {
      // chega em casa: a porta abre de noite
      const open = sm((t - (T.chegar - 0.2)) / 0.5);
      this.homeDoor.rotation.y = open * 1.5;
      OLD.root.visible = true;
      const w = sm((t - (T.chegar + 0.2)) / 0.8);
      OLD.root.position.copy(V(4.6, 0, 1.0).lerp(V(3.45, 0, 1.0), w)); OLD.root.rotation.y = -Math.PI / 2;
      oldF({ walk: w > 0 && w < 1 ? t * 1.0 : undefined, stride: 0.55, face: "sad", fwdR: 0.3, armR: 0.15, lean: -0.15, nod: 0.3 });
      fx = headW(OLD); cinf = 7;
    } else if (id === 36) {
      // os gatos tomando café na mesa
      this.homeDoor.rotation.y = 1.5;
      fx = catHead(CT[2]); cinf = 9;
    } else if (id === 37) {
      // acha que ficou doido… e apaga
      this.homeDoor.rotation.y = 1.5;
      OLD.root.visible = true; OLD.root.position.set(3.45, 0, 1.0); OLD.root.rotation.y = -Math.PI / 2;
      const fall = sm((t - (T.apaga - 0.1)) / 0.4);
      const crazy = t > T.doido - 0.1;
      oldF({ face: fall > 0.2 ? "sleep" : crazy ? "worried" : "shock", blink: fall > 0.2 ? 1 : blink(2), fwdL: crazy ? 2.55 : 0.6, fwdR: crazy ? 2.55 : 0.6, elbowL: crazy ? 2.4 : 0.4, elbowR: crazy ? 2.4 : 0.4, armL: crazy ? 0.55 : 0.5, armR: crazy ? 0.55 : 0.5,
        tilt: crazy && fall === 0 ? Math.sin(t * 3) * 0.15 : 0, lean: fall * 0 });
      if (fall > 0) { OLD.root.rotation.x = -fall * Math.PI * 0.45; }
      if (crazy && fall < 0.3) swirlAt(headW(OLD).add(V(0, 0.36, 0)), 1);
      this.dbl = crazy ? (0.006 + 0.006 * Math.sin(t * 3)) * (1 - fall) + fall * 0.012 : 0;
      this.blur = fall * 14;
      fx = headW(OLD); cinf = 12;
    }
    // os gatos na mesa (35–37)
    if (id >= 35) {
      const sip = (i: number) => t > T.tomando - 0.1 + i * 0.07 && t < T.cafe2 - 0.05;
      const look = t > T.cafe2 - 0.05;
      CT.forEach((ct, i) => {
        ct.root.visible = true;
        const a = -1.1 + i * 0.55;
        ct.root.position.set(TAB.x + Math.sin(a) * 0.36, 0.785, TAB.z + Math.cos(a) * 0.36 - 0.08);
        ct.root.rotation.y = a * 0.7;
        ct.root.scale.setScalar(0.9);
        const s2 = sip(i);
        ct.pose({ t: t + i, stand: 0.85, armL: 0.5, armR: s2 ? 1.25 : 0.65, face: look ? (i === 2 ? "proud" : "happy") : s2 ? "sleep" : "cute", blink: blink(i + 3), headX: s2 ? -0.25 : 0, tail: 0.6 });
        const cp = this.cups[i];
        cp.visible = true; cp.position.copy(pawW(ct)).add(V(0, -0.02, 0.01)); cp.rotation.set(s2 ? -0.6 : 0, 0, 0);
        if (look && i === 2) cp.position.y += 0.05 * Math.abs(Math.sin((t - T.cafe2) * 6));
      });
      this.steam.forEach((sp, i) => { const u = ((t * 0.7 + i * 0.2) % 1); sp.visible = true; sp.position.copy(this.pot.position).add(V(Math.sin(t * 2 + i) * 0.03, 0.22 + u * 0.3, 0)); const k = 0.05 + u * 0.08; sp.scale.set(k, k, 1); (sp.material as THREE.SpriteMaterial).opacity = (1 - u) * 0.7; });
    }
    this.focus.copy(fx); this.cInf = cinf;
  }
}

// ------------------------------------------------------------------ câmera
type Key = { t: number; pos: [number, number, number]; look: [number, number, number]; fov: number; roll?: number };
type Cam = { pos: THREE.Vector3; look: THREE.Vector3; fov: number; roll: number };
const sb = (i: number) => BS[i] ?? TOTAL_OLD / FPS;
const Y7 = [YOU7.x, YOU7.y, YOU7.z];
const KEYS: Record<number, Key[]> = {
  1: [{ t: 0, pos: [BED.x + 1.4, 1.7, BED.z + 3.5], look: [BED.x, 1.05, BED.z + 0.3], fov: 40 }, { t: sb(1), pos: [BED.x + 1.15, 1.62, BED.z + 3.0], look: [BED.x, 1.12, BED.z + 0.3], fov: 39 }],
  2: [{ t: sb(1), pos: [ISL.x + 0.35, 1.5, ISL.z + 1.75], look: [ISL.x - 0.1, 1.2, ISL.z - 0.6], fov: 38 }, { t: 4.35, pos: [ISL.x + 0.25, 1.48, ISL.z + 1.5], look: [ISL.x - 0.12, 1.22, ISL.z - 0.6], fov: 35 }, { t: sb(2), pos: [ISL.x + 0.2, 1.48, ISL.z + 1.35], look: [ISL.x - 0.13, 1.3, ISL.z - 0.65], fov: 33 }],
  3: [{ t: sb(2), pos: [0.3, 1.95, 6.3], look: [2.5, 0.8, 1.3], fov: 44 }, { t: sb(3), pos: [0.8, 1.85, 5.9], look: [3.0, 0.8, 1.4], fov: 42 }],
  4: [{ t: sb(3), pos: [ST + 0.55, 0.42, 2.7], look: [ST, 0.85, -0.2], fov: 46 }, { t: sb(4), pos: [ST + 0.45, 0.4, 2.45], look: [ST, 0.75, -0.1], fov: 46, roll: 0.03 }],
  5: [{ t: sb(4), pos: [ST + 0.8, 5.2, 10.0], look: [ST, 0.0, 2.6], fov: 50 }, { t: sb(5), pos: [ST + 0.7, 5.6, 10.6], look: [ST, 0.0, 3.0], fov: 52 }],
  6: [{ t: sb(5), pos: [ST + 0.85, 1.0, 2.95], look: [ST, 1.4, 0.6], fov: 42 }, { t: sb(6), pos: [ST + 0.7, 0.95, 2.6], look: [ST, 1.45, 0.6], fov: 38, roll: -0.04 }],
  7: [{ t: sb(6), pos: [FO - 2.7, 1.5, 4.9], look: [FO - 3.0, 0.95, 1.4], fov: 42 }, { t: 14.4, pos: [FO + 0.8, 1.45, 3.1], look: [FO - 0.5, 0.85, 0.05], fov: 44 }, { t: sb(7), pos: [FO + 0.75, 1.42, 2.9], look: [FO - 0.5, 0.88, 0.05], fov: 42 }],
  8: [{ t: sb(7), pos: [FO + 0.6, 1.4, 2.7], look: [FO - 0.35, 0.9, -0.1], fov: 42 }, { t: 18.2, pos: [FO + 0.55, 1.38, 2.6], look: [FO - 0.3, 0.92, -0.1], fov: 41 }, { t: 19.2, pos: [FO + 0.45, 1.35, 2.85], look: [FO - 0.25, 0.98, -0.15], fov: 44 }, { t: sb(8), pos: [FO + 0.42, 1.35, 2.7], look: [FO - 0.25, 1.0, -0.15], fov: 43 }],
  9: [{ t: sb(8), pos: [FO + 0.6, 1.25, 2.6], look: [FO - 0.4, 0.85, -0.05], fov: 42 }, { t: 24.3, pos: [FO + 0.55, 1.2, 2.5], look: [FO - 0.4, 0.8, -0.05], fov: 42 }, { t: 26.6, pos: [FO + 0.3, 1.1, 2.8], look: [FO - 0.4, 0.95, -0.15], fov: 44 }, { t: sb(9), pos: [FO + 0.3, 1.2, 3.0], look: [FO - 0.3, 1.25, -0.3], fov: 46 }],
  10: [{ t: sb(9), pos: [FO - 0.25, 1.4, 3.1], look: [Y7[0], 1.1, Y7[2]], fov: 40 }, { t: sb(10), pos: [FO - 0.32, 1.36, 2.7], look: [Y7[0], 1.1, Y7[2]], fov: 37 }],
  11: [{ t: sb(10), pos: [TU + 0.3, 1.3, 2.8], look: [TU, 1.0, -6], fov: 62 }, { t: sb(11), pos: [TU + 0.2, 1.2, 2.4], look: [TU, 1.0, -6], fov: 58 }],
  12: [{ t: sb(11), pos: [BB + 0.5, 1.1, 3.4], look: [BB, 1.2, -5], fov: 52 }, { t: sb(12), pos: [BB + 0.6, 1.15, 3.9], look: [BB, 1.3, -5], fov: 54 }],
  13: [{ t: sb(12), pos: [BB - 0.5, 1.5, 4.8], look: [BB - 0.6, 1.2, -0.5], fov: 44 }, { t: sb(13), pos: [BB - 0.55, 1.48, 4.4], look: [BB - 0.62, 1.22, -0.5], fov: 43 }],
  14: [{ t: sb(13), pos: [BB - 0.6, 1.6, 3.7], look: [BB - 1.0, 1.35, 0.0], fov: 42 }, { t: sb(14), pos: [BB - 0.65, 1.56, 3.3], look: [BB - 1.05, 1.38, 0.05], fov: 40 }],
  15: [{ t: sb(14), pos: [TU - 0.3, 1.2, 2.6], look: [TU, 1.0, -6], fov: 60 }, { t: sb(15), pos: [TU - 0.2, 1.3, 2.2], look: [TU, 1.0, -6], fov: 56, roll: 0.05 }],
  16: [{ t: sb(15), pos: [TU + 1.0, 1.9, 3.9], look: [TU, 0.95, -0.6], fov: 44 }, { t: 40.3, pos: [TU + 3.0, 1.85, 2.4], look: [TU, 1.0, -0.6], fov: 44 }, { t: sb(16), pos: [TU + 3.9, 1.85, 0.6], look: [TU, 1.0, -0.6], fov: 44 }],
  17: [{ t: sb(16), pos: [FO + 0.55, 1.35, -1.35], look: [Y7[0], 1.25, Y7[2]], fov: 40 }, { t: sb(17), pos: [FO + 0.5, 1.33, -1.25], look: [Y7[0], 1.28, Y7[2]], fov: 37 }],
  18: [{ t: sb(17), pos: [FO + 0.5, 1.35, 2.75], look: [FO - 0.35, 0.9, -0.1], fov: 42 }, { t: 48.7, pos: [FO + 0.4, 1.3, 2.6], look: [FO - 0.45, 0.88, -0.1], fov: 40 }, { t: sb(18), pos: [FO + 0.4, 1.35, 2.75], look: [FO - 0.4, 1.0, -0.2], fov: 42 }],
  19: [{ t: sb(18), pos: [GL, 0.4, 15.5], look: [GL, 0.1, 0], fov: 40 }, { t: sb(19), pos: [GL, 0.6, 14.5], look: [GL, 0.2, 0], fov: 40 }],
  20: [{ t: sb(19), pos: [FO - 0.4, 1.45, 3.1], look: [FO - 0.95, 1.15, 0.6], fov: 40 }, { t: sb(20), pos: [FO - 0.45, 1.42, 2.8], look: [FO - 0.95, 1.12, 0.65], fov: 37 }],
  21: [{ t: sb(20), pos: [DG + 1.9, 1.75, 3.2], look: [DG, 0.6, 0], fov: 42 }, { t: sb(21), pos: [DG + 1.5, 2.1, 2.6], look: [DG, 0.05, 0], fov: 42 }],
  22: [{ t: sb(21), pos: [GL + 20, 0, 15.5], look: [GL + 20, 0, 0], fov: 40 }, { t: sb(22), pos: [GL + 20, -0.3, 14.5], look: [GL + 20, -0.4, 0], fov: 40 }],
  23: [{ t: sb(22), pos: [SN - 0.4, 1.6, 3.9], look: [SN + 0.6, 0.7, -0.7], fov: 46 }, { t: sb(23), pos: [SN - 0.25, 1.62, 3.6], look: [SN + 0.7, 0.75, -0.8], fov: 46 }],
  24: [{ t: sb(23), pos: [ZO, 0, 3.4], look: [ZO, 0, 0], fov: 44 }],
  25: [{ t: sb(24), pos: [SN - 0.15, 1.95, 2.2], look: [TBL.x, 1.05, TBL.z - 0.35], fov: 42 }, { t: 70.6, pos: [SN - 0.2, 1.9, 1.85], look: [TBL.x, 1.08, TBL.z - 0.3], fov: 38 }, { t: sb(25), pos: [SN - 0.22, 1.88, 1.7], look: [TBL.x, 1.1, TBL.z - 0.25], fov: 36 }],
  26: [{ t: sb(25), pos: [SN + 0.1, 1.55, 4.3], look: [SN + 0.15, 0.95, -0.55], fov: 46 }, { t: sb(26), pos: [SN + 0.3, 1.45, 3.9], look: [SN + 0.45, 1.0, -0.6], fov: 44 }],
  27: [{ t: sb(26), pos: [ED - 0.3, 1.65, 5.0], look: [ED + 0.0, 0.85, -0.2], fov: 44 }, { t: sb(27), pos: [ED - 0.2, 1.6, 4.6], look: [ED + 0.1, 0.9, -0.3], fov: 42 }],
  28: [{ t: sb(27), pos: [ED - 1.3, 1.6, 2.55], look: [ED - 0.6, 1.3, 0.1], fov: 40 }, { t: 79.0, pos: [ED - 1.2, 1.55, 2.5], look: [ED - 0.5, 1.28, 0.05], fov: 40 }, { t: 79.6, pos: [ED - 0.2, 1.5, 4.2], look: [ED + 0.1, 0.95, -0.2], fov: 42 }, { t: sb(28), pos: [ED - 0.15, 1.45, 3.9], look: [ED + 0.2, 0.95, -0.25], fov: 41 }],
  29: [{ t: sb(28), pos: [ED - 0.3, 1.5, 4.0], look: [ED + 0.5, 0.85, -0.35], fov: 42 }, { t: 84.05, pos: [ED - 0.25, 1.45, 3.6], look: [ED + 0.55, 0.85, -0.35], fov: 40 }, { t: 84.06, pos: [ED - 3.0, 1.2, 9.6], look: [ED + 0.8, 3.4, -1.6], fov: 56 }, { t: sb(29), pos: [ED - 3.2, 1.1, 10.2], look: [ED + 0.8, 3.5, -1.6], fov: 58 }],
  30: [{ t: sb(29), pos: [ED + 0.55, 1.55, 2.0], look: [ED - 0.65, 1.3, 0.15], fov: 40 }, { t: sb(30), pos: [ED + 0.45, 1.52, 1.8], look: [ED - 0.65, 1.32, 0.15], fov: 37 }],
  31: [{ t: sb(30), pos: [ED - 3.2, 1.6, 6.8], look: [ED + 0.6, 2.2, -1.6], fov: 54 }, { t: sb(31), pos: [ED - 3.5, 1.7, 7.4], look: [ED + 0.4, 1.8, -1.2], fov: 56 }],
  32: [{ t: sb(31), pos: [ED - 0.35, 1.7, 3.6], look: [ED - 0.62, 1.4, 0.15], fov: 44 }, { t: sb(32), pos: [ED - 0.4, 1.68, 3.0], look: [ED - 0.62, 1.48, 0.15], fov: 40 }],
  33: [{ t: sb(32), pos: [FO - 1.1, 1.45, 3.6], look: [FO - 3.0, 1.0, 1.2], fov: 42 }, { t: sb(33), pos: [FO - 0.9, 1.4, 3.3], look: [FO - 2.4, 1.0, 1.0], fov: 40 }],
  34: [{ t: sb(33), pos: [ST + 4.4, 1.7, 7.4], look: [ST + 1.5, 1.3, 10.8], fov: 46 }, { t: sb(34), pos: [ST + 4.1, 1.65, 7.8], look: [ST + 1.5, 1.3, 11.0], fov: 44 }],
  35: [{ t: sb(34), pos: [0.8, 1.45, 2.6], look: [3.9, 1.15, 1.0], fov: 46 }, { t: sb(35), pos: [1.1, 1.42, 2.45], look: [3.8, 1.15, 1.0], fov: 44 }],
  36: [{ t: sb(35), pos: [TAB.x + 0.05, 1.6, TAB.z + 2.4], look: [TAB.x, 0.98, TAB.z - 0.1], fov: 42 }, { t: sb(36), pos: [TAB.x + 0.05, 1.55, TAB.z + 2.1], look: [TAB.x, 0.98, TAB.z - 0.1], fov: 40 }],
  37: [{ t: sb(36), pos: [2.15, 1.52, 1.1], look: [3.45, 1.4, 1.0], fov: 42 }, { t: 105.9, pos: [2.3, 1.5, 1.08], look: [3.45, 1.42, 1.0], fov: 36 }, { t: 106.6, pos: [2.3, 1.3, 1.08], look: [3.7, 0.6, 1.0], fov: 40, roll: -0.25 }],
};
const CUTS = new Set([84.06]);
const KICKS = [T.po, T.porta, T.saem, T.missao, T.tartaruga, T.carcaca, T.porque, T.universo, T.quarks, T.existencia, T.morre, T.javali, T.duzentos, T.planeta2,
  T.mudou, T.batido, T.energia, T.vira, T.alma, T.come, T.transforma, T.lobo, T.destruir, T.b12, T.acaba, T.acaba + 0.4, T.menos, T.fechado, T.cafe2, T.doido, T.apaga];
const camAtOld = (f: number): Cam => {
  const t = f / FPS, s = shotOld(f), ks = KEYS[s.id];
  if (s.id === 24) {
    // zoom exponencial pra trás
    const u = clamp01((t - BS[23]) / (BS[24] - BS[23]));
    const d = 5.5 * Math.pow(2600, sm(u) * 0.85 + u * 0.15);
    return { pos: V(ZO + d * 0.08, d * 0.12, d), look: V(ZO, 0, -d * 0.6 * u), fov: 44, roll: u * 0.3 };
  }
  let i = 0;
  while (i < ks.length - 1 && t >= ks[i + 1].t) i++;
  const a = ks[i], b = ks[Math.min(i + 1, ks.length - 1)];
  let u = b.t > a.t ? (t - a.t) / (b.t - a.t) : 0;
  if (CUTS.has(b.t)) u = 0;
  const w = sm(u);
  const Lp = (x: [number, number, number], y: [number, number, number]) => V(lerp(x[0], y[0], w), lerp(x[1], y[1], w), lerp(x[2], y[2], w));
  const scale = s.id === 19 || s.id === 22 ? 6 : s.id === 29 || s.id === 31 ? 2.5 : 1;
  const kick = KICKS.reduce((acc, k) => { const d = t - k; return d >= 0 && d < 0.23 ? acc + (1 - d / 0.23) * 0.022 * scale * (Math.round(d * FPS) % 2 ? 1 : -1) : acc; }, 0);
  const pos = Lp(a.pos, b.pos); pos.x += kick; pos.y += kick * 0.5;
  return { pos, look: Lp(a.look, b.look), fov: lerp(a.fov, b.fov, w), roll: lerp(a.roll ?? 0, b.roll ?? 0, w) };
};

export const camAt = (fNew: number): Cam => camAtOld(toOldF(fNew));
