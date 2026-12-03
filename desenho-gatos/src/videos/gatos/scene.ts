// "Os sete filhotes" — short de ~57 s, bonecos em 3D (03/12/2026). Partiu do projeto da prova (skill desenho-animado).
// Lugares num mundo só: quarto (origem), cozinha (x+300), quarto dos berços (x+600), quintal (x+900), sala escura
// (x+1200), oceano Pacífico (x+5000) e o espaço (x+20000). Tempos das palavras: voz/words.json.
import * as THREE from "three";
import { Char, toon, Pose } from "./chars";
import { Cat, CatPose, CatFace, catFaceTex } from "./cat";
import { NOINK } from "../pisa/ink";
import {
  V, mesh, box, unlit, glowMat, sprite, room, planks, tiles, grassTex, toonTex, SKYTEX, windowAt, plant, frame, desk, chair,
  markTex, ecgTex, panelTex, cureTex, labelTex, planTex, bubbleTex, puffTex, sparkTex, glowTex, canvasTex, Sky,
} from "./assets";

export const FPS = 30;
export const TOTAL = 1710; // 57 s (voz termina em 54,76 s)
export const warpF = (f: number) => f;

// palavras (s) — voz/words.json (com a pausa de 0,4 s antes do "sete!")
export const T = {
  acorda: 1.407, cozinha: 2.611, embacada: 3.63, geladeira: 4.611, gato: 6.352, ontem: 6.852, filhotes: 8.426, deixou: 9.241,
  deitadinho: 9.648, verde: 10.444, agora: 10.889, lado: 12.037, coca: 12.5, olhos: 12.815, mesmo: 13.7, entao: 14.222,
  conta: 14.648, passando: 15.333, n: [16.03, 16.35, 16.65, 16.97, 17.33, 17.7, 18.28], cuidar: 19.048, berco: 20.252,
  centimetros: 21.178, pernas: 22.085, metro: 22.548, banho: 23.678, shampoo: 23.993, condicionador: 24.27, machucar: 25.993,
  nada: 26.585, karcher: 26.863, psi: 28.104, watts: 29.104, usa: 29.752, vonder: 30.363, limpinhos: 31.289, bercos: 32.456,
  computador: 33.437, biologicas: 34.715, supervisionar: 35.752, coloca: 36.9, mae: 37.085, roupa: 37.715, cientista: 38.011,
  pe: 39.159, analisa: 39.53, vira: 40.252, verdade: 41.011, descobre: 41.474, cancer: 42.122, anos: 42.696, revolta: 44.178,
  comeca: 45.381, combate: 45.733, mortal: 46.011, oceano: 46.659, todos: 47.752, gigantes: 49.122, sete2: 49.844,
  unem: 50.233, corpo: 50.456, derrotam: 51.122, mae2: 51.53, poder: 52.178, saem: 53.067, aniquilando: 53.252, universo: 54.27,
};
export type Light = "day" | "golden" | "night" | "red" | "storm" | "space";
export type Shot = { id: number; a: number; b: number; light: Light };
const fr = (s: number) => Math.round(s * FPS);
export const BS = [0, 2.45, 4.25, 6.75, 10.75, 12.4, 13.2, 14.15, 18.8, 23.25, 24.9, 29.6, 31.2, 35.5, 38.75, 42.6, 45.2, 47.65, 49.7, 51.0, 52.9];
const B = BS.map(fr);
const LIGHTS: Light[] = ["night", "night", "night", "golden", "night", "night", "night", "night", "day", "day", "day", "day", "day", "day", "day", "red", "storm", "storm", "storm", "storm", "space"];
export const SHOTS: Shot[] = LIGHTS.map((light, i) => ({ id: i + 1, a: B[i], b: i + 1 < B.length ? B[i + 1] : TOTAL + 999, light }));
// 1 acorda | 2 vai pra cozinha embaçado | 3 a coisa perto da geladeira | 4 lembrança: o pano verde | 5 filhote pra todo lado
// 6 coça os olhos | 7 continua igual | 8 conta: sete! | 9 berços de pernas compridas | 10 banho | 11 Kárcher ✗
// 12 Vonder ✓ | 13 computadores nos berços | 14 jaleco na mãe | 15 de pé, cientista, cura do câncer | 16 anos depois: o plano
// 17 combate no Pacífico | 18 ficam gigantes | 19 se unem num corpo só | 20 derrotam a mãe, pegam o poder | 21 aniquilam o universo
export const shotAt = (f: number) => SHOTS.find((s) => f >= s.a && f < s.b) ?? SHOTS[SHOTS.length - 1];
export const FLASHES = [B[3], B[4], B[8], B[9], B[15], B[16], B[20]];
/** janela da lembrança (vinheta branca + sépia no Gatos.tsx) */
export const MEMORY: [number, number] = [B[3], B[4]];

const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
const sm = (x: number) => { const u = clamp01(x); return u * u * u * (u * (6 * u - 15) + 10); };
const eo = (x: number) => 1 - (1 - clamp01(x)) ** 3;
const ei = (x: number) => clamp01(x) ** 3;
const lerp = (a: number, b: number, u: number) => a + (b - a) * u;
const backOut = (x: number) => { const u = clamp01(x), c1 = 2.2, c3 = c1 + 1; return 1 + c3 * (u - 1) ** 3 + c1 * (u - 1) ** 2; };
const KX = 300, NX = 600, YX = 900, PX = 1200, OX = 5000, SX = 20000;

// ------------------------------------------------------------------ céu (gradiente + estrelas no espaço)
const SKY: Record<Light, [string, string]> = {
  day: ["#2f73cf", "#bcd6f0"], golden: ["#6a4f8c", "#ffcf8a"], night: ["#0b1236", "#2c3f86"], red: ["#1a0610", "#3a0c18"],
  storm: ["#2a2350", "#ff9a68"], space: ["#02020a", "#0a0820"],
};
const skyMat = new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false, fog: false,
  uniforms: { top: { value: new THREE.Color() }, hor: { value: new THREE.Color() }, stars: { value: 0 }, flash: { value: 0 } },
  vertexShader: "varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0);} ",
  fragmentShader: `uniform vec3 top; uniform vec3 hor; uniform float stars; uniform float flash; varying vec3 vP;
    float h(vec3 p){ return fract(sin(dot(p, vec3(12.9898,78.233,45.164)))*43758.5453); }
    void main(){ float u = clamp(vP.y*1.6,0.0,1.0); vec3 c = mix(hor, top, pow(u,0.7));
      if (stars > 0.0) {
        vec3 q = floor(vP*260.0); float s = h(q); c += vec3(1.0,0.95,0.85) * step(0.9965, s) * (0.6 + 0.6*h(q+1.0)) * stars;
        float neb = 0.5+0.5*sin(vP.x*5.0+sin(vP.y*7.0)*2.0)*sin(vP.z*4.0+1.3);
        c += vec3(0.35,0.08,0.45)*pow(neb,3.0)*0.5*stars + vec3(0.05,0.15,0.4)*pow(1.0-neb,4.0)*0.3*stars;
      }
      c = mix(c, vec3(1.0), flash);
      gl_FragColor = vec4(c,1.0);} `,
});

// ------------------------------------------------------------------ oceano (ondas no shader, sem contorno)
const oceanMat = new THREE.ShaderMaterial({
  fog: false,
  uniforms: { time: { value: 0 }, deep: { value: new THREE.Color("#1d4f8a") }, shallow: { value: new THREE.Color("#3d8fc4") }, foam: { value: new THREE.Color("#e8f4ff") },
    fogc: { value: new THREE.Color("#ff9a68") }, camp: { value: new THREE.Vector3() }, amp: { value: 1.0 }, flash: { value: 0 }, sun: { value: new THREE.Color("#ffb070") } },
  vertexShader: `uniform float time; uniform float amp; varying float vH; varying vec3 vW;
    float wave(vec2 p){ return sin(p.x*0.045+time*1.1)*1.2 + sin(p.y*0.06-time*0.9+p.x*0.02)*0.9 + sin((p.x+p.y)*0.13+time*1.7)*0.35 + sin(p.x*0.6-time*2.3)*0.08 + sin(p.y*0.75+time*2.0)*0.07; }
    void main(){ vec4 w = modelMatrix*vec4(position,1.0); float hh = wave(w.xz)*amp; w.y += hh; vH = hh; vW = w.xyz; gl_Position = projectionMatrix*viewMatrix*w; }`,
  fragmentShader: `uniform vec3 deep; uniform vec3 shallow; uniform vec3 foam; uniform vec3 fogc; uniform vec3 camp; uniform float flash; uniform float amp; uniform vec3 sun; varying float vH; varying vec3 vW;
    void main(){ float k = clamp(vH/(2.4*amp+0.001)*0.5+0.5, 0.0, 1.0);
      vec3 c = mix(deep, shallow, smoothstep(0.25, 0.75, k));
      c = mix(c, foam, smoothstep(0.86, 0.95, k));
      float d = length(vW.xz - camp.xz);
      float glint = pow(max(0.0, sin(vW.x*0.35+vH*3.0)*sin(vW.z*0.29)), 12.0) * smoothstep(80.0, 400.0, d);
      c += sun * glint * 0.6;
      c = mix(c, fogc, smoothstep(250.0, 2600.0, d));
      c = mix(c, vec3(1.0), flash*0.6);
      gl_FragColor = vec4(c, 1.0); }`,
});

// ------------------------------------------------------------------ peças
const cloth = () => {
  const g = new THREE.Group();
  const m = toon("#3fa34d");
  const base = mesh(box(0.95, 0.025, 0.72), m, V(0, 0.012, 0), { cast: false }); g.add(base);
  for (let i = 0; i < 5; i++) { const f = mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.7, 8), toon(i % 2 ? "#2f8a3c" : "#4fb35c"), V(-0.38 + i * 0.19, 0.03, 0), {}); f.rotation.x = Math.PI / 2; g.add(f); }
  g.add(mesh(new THREE.TorusGeometry(0.42, 0.035, 8, 40), toon("#2f8a3c"), V(0, 0.03, 0)).rotateX(Math.PI / 2));
  return g;
};
const crib = (col: string) => {
  const g = new THREE.Group();
  const lm = toon("#f4efe6"), cm = toon(col);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) g.add(mesh(new THREE.CylinderGeometry(0.009, 0.009, 1.2, 6), lm, V(sx * 0.095, 0.6, sz * 0.14), { cast: true }));
  g.add(mesh(box(0.2, 0.02, 0.3), cm, V(0, 1.21, 0), { cast: true }));
  g.add(mesh(box(0.18, 0.025, 0.28), toon("#ffffff"), V(0, 1.232, 0)));
  for (const sz of [-1, 1]) g.add(mesh(box(0.2, 0.1, 0.015), cm, V(0, 1.27, sz * 0.15), { cast: true }));
  for (const sx of [-1, 1]) for (let i = 0; i < 4; i++) g.add(mesh(box(0.012, 0.1, 0.012), cm, V(sx * 0.1, 1.27, -0.12 + i * 0.08), { cast: true }));
  for (const sx of [-1, 1]) g.add(mesh(box(0.015, 0.015, 0.3), cm, V(sx * 0.1, 1.325, 0), { cast: true }));
  // travessas pra não parecer palito solto
  g.add(mesh(box(0.2, 0.012, 0.012), lm, V(0, 0.35, 0.14)), mesh(box(0.2, 0.012, 0.012), lm, V(0, 0.35, -0.14)));
  return g;
};
const monitor = (w: number, h: number, mat: THREE.Material) => {
  const g = new THREE.Group();
  g.add(mesh(box(w + 0.03, h + 0.03, 0.025), toon("#2a2730"), V(0, 0, 0), { cast: true }));
  g.add(mesh(new THREE.PlaneGeometry(w, h), mat, V(0, 0, 0.014), { noink: true }));
  return g;
};
const washer = (body: string, trim: string, label: THREE.Texture) => {
  const g = new THREE.Group();
  g.add(mesh(box(0.42, 0.5, 0.32), toon(body), V(0, 0.33, 0), { cast: true }));
  g.add(mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.34, 20).rotateZ(Math.PI / 2), toon(body), V(0, 0.6, 0), { cast: true }));
  g.add(mesh(box(0.46, 0.06, 0.36), toon(trim), V(0, 0.08, 0), { cast: true }));
  for (const s of [-1, 1]) g.add(mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.05, 16).rotateZ(Math.PI / 2), toon("#1d1820"), V(s * 0.24, 0.08, -0.08), { cast: true }));
  g.add(mesh(new THREE.TorusGeometry(0.12, 0.025, 8, 24), toon(trim), V(0, 0.75, -0.02)).rotateY(Math.PI / 2));
  g.add(mesh(new THREE.PlaneGeometry(0.34, 0.17), unlit(label), V(0, 0.34, 0.165), { noink: true }));
  // mangueira enrolada do lado
  for (let i = 0; i < 3; i++) g.add(mesh(new THREE.TorusGeometry(0.12 - i * 0.012, 0.012, 6, 24), toon("#1d1820"), V(0.225 + i * 0.012, 0.36, 0), { cast: true }).rotateY(Math.PI / 2));
  return g;
};
const gun = (col: string) => {
  const g = new THREE.Group();
  g.add(mesh(box(0.05, 0.12, 0.05), toon(col), V(0, -0.04, 0), { cast: true }));
  const lance = mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.45, 8), toon("#9aa0aa"), V(0, 0.02, 0.24), { cast: true }); lance.rotation.x = Math.PI / 2; g.add(lance);
  return g;
};
const bottle = (col: string, cap: string) => {
  const g = new THREE.Group();
  g.add(mesh(new THREE.CylinderGeometry(0.045, 0.05, 0.18, 14), toon(col), V(0, 0.09, 0), { cast: true }));
  g.add(mesh(new THREE.CylinderGeometry(0.025, 0.03, 0.05, 10), toon(cap), V(0, 0.205, 0), { cast: true }));
  g.add(mesh(new THREE.PlaneGeometry(0.06, 0.08), new THREE.MeshBasicMaterial({ color: "#ffffff" }), V(0, 0.09, 0.051), { noink: true }));
  return g;
};
const flask = () => {
  const g = new THREE.Group();
  const liq = glowMat("#4dff7a", 1.0);
  g.add(mesh(new THREE.ConeGeometry(0.05, 0.08, 16), new THREE.MeshBasicMaterial({ color: "#d8f4ff", transparent: true, opacity: 0.5 }), V(0, 0.04, 0), { noink: true }));
  g.add(mesh(new THREE.ConeGeometry(0.043, 0.055, 16), liq, V(0, 0.028, 0), { noink: true }));
  g.add(mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.05, 10), new THREE.MeshBasicMaterial({ color: "#d8f4ff", transparent: true, opacity: 0.5 }), V(0, 0.1, 0), { noink: true }));
  return { g, liq };
};
const ship = () => {
  const g = new THREE.Group();
  g.add(mesh(box(1.6, 0.5, 5.0), toon("#c94a3a"), V(0, 0.25, 0), { cast: true }));
  g.add(mesh(box(1.62, 0.12, 5.02), toon("#f4efe6"), V(0, 0.56, 0)));
  g.add(mesh(box(1.1, 0.9, 1.4), toon("#f4efe6"), V(0, 1.05, -0.8), { cast: true }));
  g.add(mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.8, 12), toon("#e0322c"), V(0, 1.8, -0.9), { cast: true }));
  return g;
};
const planet = (r: number, col: string, col2: string, ring = false) => {
  const g = new THREE.Group();
  g.add(mesh(new THREE.SphereGeometry(r, 40, 24), toon(col), V(0, 0, 0), { cast: true }));
  for (let i = 0; i < 3; i++) { const b = mesh(new THREE.TorusGeometry(r * (0.92 - i * 0.18), r * 0.07, 8, 40), toon(col2), V(0, r * (-0.3 + i * 0.3), 0)); b.rotation.x = Math.PI / 2; b.scale.setScalar(1.0 + 0.03 * i); g.add(b); }
  if (ring) { const rg = mesh(new THREE.TorusGeometry(r * 1.7, r * 0.18, 4, 64), toon("#e8d29a"), V(0, 0, 0)); rg.rotation.x = Math.PI / 2 - 0.35; rg.scale.z = 0.12; g.add(rg); }
  return g;
};
type Boom = { g: THREE.Group; core: THREE.Mesh; ring: THREE.Mesh; frags: { m: THREE.Mesh; v: THREE.Vector3; w: THREE.Vector3 }[] };
const boom = (col: string): Boom => {
  const g = new THREE.Group();
  const core = mesh(new THREE.SphereGeometry(1, 24, 16), new THREE.MeshBasicMaterial({ color: new THREE.Color("#ffd27a").multiplyScalar(2.4), transparent: true }), V(0, 0, 0), { noink: true });
  const ring = mesh(new THREE.TorusGeometry(1, 0.06, 8, 48), new THREE.MeshBasicMaterial({ color: new THREE.Color("#ff8a3a").multiplyScalar(2.0), transparent: true }), V(0, 0, 0), { noink: true });
  ring.rotation.x = Math.PI / 2 - 0.4;
  g.add(core, ring);
  const frags: Boom["frags"] = [];
  for (let i = 0; i < 16; i++) {
    const m = mesh(new THREE.DodecahedronGeometry(0.12 + (i % 3) * 0.05), toon(i % 3 ? col : "#3a2a2a"), V(0, 0, 0), { cast: false });
    const a = i * 2.399, b = Math.acos(1 - 2 * ((i + 0.5) / 16));
    frags.push({ m, v: V(Math.sin(b) * Math.cos(a), Math.cos(b), Math.sin(b) * Math.sin(a)).multiplyScalar(1.2 + (i % 4) * 0.3), w: V(3 + (i % 3), 2, 4 - (i % 2)) });
    g.add(m);
  }
  g.visible = false;
  return { g, core, ring, frags };
};
const setBoom = (b: Boom, u: number, r: number) => {
  // u = segundos desde a explosão
  b.g.visible = u > 0 && u < 2.4;
  if (!b.g.visible) return;
  const k = eo(u / 0.5);
  b.core.scale.setScalar(Math.max(0.01, r * (0.3 + 1.2 * k)));
  (b.core.material as THREE.MeshBasicMaterial).opacity = 1 - clamp01((u - 0.25) / 0.9);
  b.ring.scale.setScalar(r * (0.5 + 2.2 * eo(u / 1.2)));
  (b.ring.material as THREE.MeshBasicMaterial).opacity = 1 - clamp01(u / 1.4);
  b.frags.forEach((fg) => { fg.m.position.copy(fg.v).multiplyScalar(r * (0.3 + u * 1.8)); fg.m.rotation.set(fg.w.x * u, fg.w.y * u, fg.w.z * u); fg.m.scale.setScalar(r * 0.9); });
};

// ------------------------------------------------------------------ lugares
const BED = V(0, 0, -1.4);
const FRIDGE = V(KX + 1.65, 0, -2.05);
const CLOTH = V(KX + 1.05, 0, -1.25);
const CRIBX = (i: number) => NX - 1.5 + i * 0.5;
const CRIBZ = -1.2;
const DESKP = V(NX + 2.4, 0, -1.25);
const TUB = V(YX, 0, -0.5);
const KAR = V(YX + 0.8, 0, -0.85), VON = V(YX - 0.8, 0, -0.85);
const TABLE = V(PX, 0, -0.7);
const KITS = [
  { fur: "#f08a3a", belly: "#fff3e0", stripes: "#c8662a" },
  { fur: "#2a2730", belly: "#4a4650" },
  { fur: "#fbf8f2", belly: "#ffffff", ear: "#ff9ab4" },
  { fur: "#9aa0aa", belly: "#e8eaee", stripes: "#6f7680" },
  { fur: "#fbf8f2", belly: "#ffffff", patch: "#f08a3a" },
  { fur: "#f2d3a2", belly: "#fff7e8" },
  { fur: "#8a5a3a", belly: "#e9cfa8", stripes: "#5a3a24" },
];
// filhotes no pano: arco na frente da mãe
const kitHome = (i: number) => { const a = -1.15 + i * (2.3 / 6); return V(CLOTH.x - 0.05 + Math.sin(a) * 0.42, 0.025, CLOTH.z + 0.18 + Math.cos(a) * 0.26); };

// ------------------------------------------------------------------ o mundo
export class GatosWorld {
  root = new THREE.Group();
  sky: THREE.Mesh;
  hemi = new THREE.HemisphereLight("#dcecff", "#b49a78", 1.0);
  sun = new THREE.DirectionalLight("#fff3e0", 2.6);
  pt = new THREE.PointLight("#ff3030", 0, 0, 1);
  fog = new THREE.Fog("#bcd6f0", 40, 260);
  me: Char; mom: Cat; kits: Cat[] = []; mega: Cat; megaHeads: Cat[] = [];
  windows: THREE.MeshBasicMaterial[] = [];
  cribs: THREE.Group[] = [];
  cribMons: { g: THREE.Group; mat: THREE.MeshBasicMaterial; tex: THREE.Texture }[] = [];
  bankMats: THREE.MeshBasicMaterial[] = []; bankTex: THREE.Texture[] = [];
  xMark: THREE.Sprite; okMark: THREE.Sprite; qMark: THREE.Sprite; bulbS: THREE.Sprite;
  puffs: THREE.Sprite[] = []; sparks: THREE.Sprite[] = [];
  foam: THREE.Mesh[] = [];
  jet: THREE.Group; drops: THREE.Mesh[] = [];
  shampoo: THREE.Group; cond: THREE.Group; vgun: THREE.Group;
  karcher: THREE.Group; steam: THREE.Sprite[] = [];
  coatProp: THREE.Group;
  flask: ReturnType<typeof flask>;
  dna: THREE.Group;
  glass: THREE.Group;
  ocean: THREE.Mesh; boat: THREE.Group;
  splash: { m: THREE.Mesh; v: THREE.Vector3 }[] = [];
  orb: THREE.Sprite; aura: THREE.Sprite; auraMom: THREE.Sprite;
  rings: THREE.Mesh[] = [];
  planets: THREE.Group[] = []; booms: Boom[] = []; sunBall: THREE.Mesh;
  lasers: THREE.Mesh[] = [];
  bigBoom: Boom;
  clockH: THREE.Group; clockM: THREE.Group;

  constructor() {
    const R = this.root;
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(9000, 32, 16), skyMat);
    this.sky.layers.set(NOINK); this.sky.frustumCulled = false;
    R.add(this.sky, this.hemi, this.sun, this.sun.target, this.pt);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(2048, 2048);
    this.sun.shadow.bias = -0.0003; this.sun.shadow.normalBias = 0.02;

    // ============ QUARTO (origem) ============
    R.add(room(-3, 3, -2.5, 2.5, 2.8, "#8fa8d8", toonTex(planks("#b98656", "#7a5230"))));
    const bw = windowAt(V(1.4, 1.7, -2.48), 1.0, 0.9); R.add(bw.g); this.windows.push(bw.mat);
    for (const s of [-1, 1]) R.add(mesh(box(0.3, 1.25, 0.05), toon("#5b6fc4"), V(1.4 + s * 0.68, 1.7, -2.42), { cast: true }));
    const bed = new THREE.Group(); bed.position.copy(BED); R.add(bed);
    bed.add(mesh(box(1.25, 0.35, 2.1), toon("#8a6238"), V(0, 0.18, 0), { cast: true }));
    bed.add(mesh(box(1.2, 0.18, 2.0), toon("#f4f1ea"), V(0, 0.44, 0.02), { cast: true }));
    bed.add(mesh(box(1.27, 0.14, 1.25), toon("#e86a6a"), V(0, 0.58, 0.42), { cast: true }));
    bed.add(mesh(box(0.7, 0.14, 0.38), toon("#ffffff"), V(0, 0.6, -0.78), { cast: true }));
    bed.add(mesh(box(1.25, 0.95, 0.08), toon("#8a6238"), V(0, 0.48, -1.06), { cast: true }));
    const ns = desk(0.45, 0.4, 0.5, "#9a7b5a", "#7a5230", false); ns.position.set(-1.0, 0, -2.1); R.add(ns);
    // relógio digital na mesinha: 3:00
    const clockTex = canvasTex(256, 128, (g) => { g.fillStyle = "#14121a"; g.fillRect(0, 0, 256, 128); g.fillStyle = "#ff3a3a"; g.font = "bold 88px monospace"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("3:00", 128, 68); });
    const ck = new THREE.Group(); ck.position.set(-1.0, 0.585, -2.0); R.add(ck);
    ck.add(mesh(box(0.2, 0.1, 0.08), toon("#2a2730"), V(0, 0, 0), { cast: true }));
    ck.add(mesh(new THREE.PlaneGeometry(0.17, 0.08), new THREE.MeshBasicMaterial({ map: clockTex, color: new THREE.Color(1.6, 1.6, 1.6) }), V(0, 0, 0.041), { noink: true }));
    this.clockH = new THREE.Group(); this.clockM = new THREE.Group();
    const pl = plant(1.0); pl.position.set(-2.5, 0, -2.0); R.add(pl);
    const ps = frame(0.6, 0.45, "#ffcf4a", "#5f9a4c"); ps.position.set(-1.5, 1.8, -2.46); R.add(ps);
    const rug = mesh(new THREE.CircleGeometry(0.9, 32).rotateX(-Math.PI / 2), toon("#f2c14e"), V(1.1, 0.006, 0.2)); R.add(rug);

    // ============ COZINHA (x + 300) ============
    R.add(room(KX - 3, KX + 3, -2.5, 2.5, 2.8, "#cfe6cf", toonTex(tiles("#e9e2d2", "#d6ccb8")), "#f4efe6"));
    const fridge = new THREE.Group(); fridge.position.copy(FRIDGE); R.add(fridge);
    fridge.add(mesh(box(0.8, 1.85, 0.7), toon("#f2f4f6"), V(0, 0.925, 0), { cast: true }));
    fridge.add(mesh(box(0.81, 0.02, 0.71), toon("#b8bec8"), V(0, 1.3, 0)));
    for (const y of [1.55, 0.9]) fridge.add(mesh(box(0.04, 0.32, 0.05), toon("#9aa0aa"), V(-0.32, y, 0.37), { cast: true }));
    for (let i = 0; i < 4; i++) fridge.add(mesh(box(0.08, 0.08, 0.01), toon(["#e0322c", "#3b78c9", "#f2c14e", "#5bb07a"][i]), V(0.05 + (i % 2) * 0.14, 1.5 + Math.floor(i / 2) * 0.14, 0.355)));
    // armários e pia na parede do fundo
    const cab = toon("#f6efe0"), top = toon("#7a6a5a");
    R.add(mesh(box(3.6, 0.88, 0.62), cab, V(KX - 0.75, 0.44, -2.18), { cast: true }));
    R.add(mesh(box(3.66, 0.05, 0.66), top, V(KX - 0.75, 0.905, -2.16), { cast: true }));
    for (let i = 0; i < 6; i++) R.add(mesh(box(0.02, 0.8, 0.01), toon("#cfc3a8"), V(KX - 2.55 + i * 0.6, 0.44, -1.865)));
    R.add(mesh(box(3.6, 0.7, 0.36), cab, V(KX - 0.75, 2.05, -2.3), { cast: true }));
    R.add(mesh(box(0.6, 0.03, 0.42), toon("#b8bec8"), V(KX - 1.0, 0.93, -2.15)));
    const tap = mesh(new THREE.TorusGeometry(0.1, 0.018, 8, 16, Math.PI), toon("#b8bec8"), V(KX - 1.0, 1.03, -2.38), { cast: true }); R.add(tap);
    const kw = windowAt(V(KX - 1.0, 1.55, -2.48), 0.9, 0.55); R.add(kw.g); this.windows.push(kw.mat);
    R.add(mesh(box(0.6, 0.06, 0.6), toon("#2a2730"), V(KX + 0.6, 0.94, -2.15)));
    for (const s of [-1, 1]) for (const z of [-1, 1]) R.add(mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.012, 16), toon("#4a4650"), V(KX + 0.6 + s * 0.14, 0.976, -2.15 + z * 0.14)));
    this.glass = new THREE.Group(); this.glass.add(mesh(new THREE.CylinderGeometry(0.035, 0.03, 0.11, 12), new THREE.MeshBasicMaterial({ color: "#cfeaff", transparent: true, opacity: 0.6 }), V(0, 0.055, 0), { noink: true }));
    this.glass.position.set(KX - 0.4, 0.93, -2.05); R.add(this.glass);
    const kt = desk(1.0, 0.8, 0.76, "#c99a64", "#8a6238", false); kt.position.set(KX - 1.9, 0, 0.6); R.add(kt);
    for (const s of [-1, 1]) { const c = chair("#e0663b"); c.position.set(KX - 1.9 + s * 0.65, 0, 0.6); c.rotation.y = -s * Math.PI / 2; R.add(c); }
    const fruit = new THREE.Group(); fruit.position.set(KX - 1.9, 0.79, 0.6); R.add(fruit);
    fruit.add(mesh(new THREE.CylinderGeometry(0.16, 0.1, 0.07, 16), toon("#3b78c9"), V(0, 0.035, 0)));
    for (let i = 0; i < 4; i++) fruit.add(mesh(new THREE.SphereGeometry(0.05, 10, 8), toon(["#e0322c", "#f2c14e", "#ff8a3a", "#5bb07a"][i]), V(Math.cos(i * 1.6) * 0.06, 0.09, Math.sin(i * 1.6) * 0.06), { cast: true }));
    const cl = cloth(); cl.position.copy(CLOTH); R.add(cl);
    const pl2 = plant(0.9); pl2.position.set(KX + 2.6, 0, -2.1); R.add(pl2);
    // porta (de onde ele chega)
    R.add(mesh(box(0.06, 2.1, 1.0), toon("#a9744a"), V(KX - 2.97, 1.05, 1.2)));

    // ============ QUARTO DOS BERÇOS (x + 600) ============
    R.add(room(NX - 3.5, NX + 3.5, -2.5, 2.5, 3.0, "#fde2c8", toonTex(planks("#d9b083", "#a07a50"))));
    const nw = windowAt(V(NX - 2.2, 1.8, -2.48), 1.1, 1.0); R.add(nw.g); this.windows.push(nw.mat);
    const CRIBC = ["#7fc8f0", "#f7a8c4", "#a8e0a0", "#ffd36b", "#c8b0f0", "#ffb38a", "#9ad8d0"];
    const ecg = ecgTex();
    for (let i = 0; i < 7; i++) {
      const c = crib(CRIBC[i]); c.position.set(CRIBX(i), 0, CRIBZ); R.add(c); this.cribs.push(c);
      const tex = ecg.clone(); tex.needsUpdate = true; tex.wrapS = THREE.RepeatWrapping;
      const mat = new THREE.MeshBasicMaterial({ map: tex, color: new THREE.Color(1.5, 1.5, 1.5) });
      const mg = monitor(0.14, 0.1, mat); const arm = mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.16, 6), toon("#2a2730"), V(0, -0.1, 0));
      mg.add(arm); mg.position.set(CRIBX(i) + 0.07, 1.48, CRIBZ - 0.13); mg.rotation.x = -0.12; R.add(mg);
      this.cribMons.push({ g: mg, mat, tex });
    }
    // garland de bandeirinhas
    for (let i = 0; i < 14; i++) { const fl = mesh(new THREE.ConeGeometry(0.06, 0.14, 3), toon(CRIBC[i % 7]), V(NX - 1.9 + i * 0.29, 2.55 - Math.sin((i / 13) * Math.PI) * 0.2, -2.45)); fl.rotation.x = Math.PI; R.add(fl); }
    // estação de monitoramento
    const dk = desk(1.5, 0.75, 0.76, "#e9eef2", "#9aa0aa", true); dk.position.copy(DESKP); R.add(dk);
    for (let i = 0; i < 3; i++) {
      const tex = i === 1 ? panelTex(1) : panelTex(i * 3 + 2);
      const mat = new THREE.MeshBasicMaterial({ map: tex, color: new THREE.Color(1.4, 1.4, 1.4) });
      const m = monitor(0.44, 0.28, mat); m.position.set(DESKP.x - 0.48 + i * 0.48, 1.78, DESKP.z - 0.3); m.rotation.y = (1 - i) * 0.25;
      const st = mesh(box(0.04, 0.9, 0.04), toon("#2a2730"), V(0, -0.55, -0.03)); m.add(st); R.add(m);
      this.bankMats.push(mat); this.bankTex.push(tex);
    }
    const lap = new THREE.Group(); lap.position.set(DESKP.x - 0.08, 0.785, DESKP.z + 0.2); lap.rotation.y = -0.25; R.add(lap);
    lap.add(mesh(box(0.34, 0.02, 0.24), toon("#b8bec8"), V(0, 0.01, 0), { cast: true }));
    const lid = mesh(box(0.34, 0.22, 0.015), toon("#9aa0aa"), V(0, 0.12, 0.12), { cast: true }); lid.rotation.x = -0.25; lap.add(lid);
    lap.add(mesh(new THREE.CircleGeometry(0.03, 16), new THREE.MeshBasicMaterial({ color: "#ffffff" }), V(0, 0.125, 0.13), { noink: true }).rotateX(-0.25));
    const pl3 = plant(1.2); pl3.position.set(NX + 3.1, 0, -2.1); R.add(pl3);
    const fr2 = frame(0.55, 0.42, "#bfe3ff", "#3b78c9"); fr2.position.set(NX + 1.2, 1.9, -2.46); R.add(fr2);

    // ============ QUINTAL (x + 900) ============
    R.add(mesh(new THREE.PlaneGeometry(60, 60).rotateX(-Math.PI / 2), toonTex(grassTex()), V(YX, 0, 0)));
    for (let i = 0; i < 26; i++) { const x = YX - 6.5 + i * 0.5; R.add(mesh(box(0.12, 1.1, 0.04), toon("#f4efe6"), V(x, 0.55, -3.0), { cast: true })); }
    R.add(mesh(box(13, 0.07, 0.03), toon("#f4efe6"), V(YX, 0.8, -2.97)), mesh(box(13, 0.07, 0.03), toon("#f4efe6"), V(YX, 0.3, -2.97)));
    for (const [x, z, s] of [[-3.4, -3.8, 2.2], [2.8, -4.2, 2.8], [5, -3.6, 1.9], [-5.5, -4.4, 2.6]]) {
      const tr = new THREE.Group(); tr.position.set(YX + x, 0, z); R.add(tr);
      tr.add(mesh(new THREE.CylinderGeometry(0.12 * s, 0.16 * s, 1.4 * s, 10), toon("#8a6238"), V(0, 0.7 * s, 0), { cast: true }));
      for (let k = 0; k < 4; k++) tr.add(mesh(new THREE.SphereGeometry(0.7 * s, 14, 10), toon(k % 2 ? "#3f8f45" : "#57a84a"), V(Math.cos(k * 1.7) * 0.4 * s, (1.6 + (k % 2) * 0.4) * s, Math.sin(k * 1.7) * 0.3 * s), { cast: true }));
    }
    const tb = desk(1.0, 0.7, 0.45, "#c99a64", "#8a6238", false); tb.position.copy(TUB); R.add(tb);
    R.add(mesh(new THREE.CylinderGeometry(0.25, 0.2, 0.18, 28, 1, true), toon("#4a9ad0"), V(TUB.x, 0.565, TUB.z), { cast: true }));
    R.add(mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.02, 28), toon("#4a9ad0"), V(TUB.x, 0.48, TUB.z)));
    R.add(mesh(new THREE.TorusGeometry(0.25, 0.018, 8, 32), toon("#3a82b8"), V(TUB.x, 0.655, TUB.z)).rotateX(Math.PI / 2));
    R.add(mesh(new THREE.CircleGeometry(0.235, 28).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: "#a9dcff" }), V(TUB.x, 0.615, TUB.z), { noink: true }));
    for (let i = 0; i < 26; i++) {
      const a = i * 2.399, r = 0.05 + ((i * 37) % 10) / 10 * 0.17;
      const b = mesh(new THREE.SphereGeometry(0.022 + (i % 3) * 0.01, 12, 8), toon("#ffffff"), V(TUB.x + Math.cos(a) * r, 0.63 + (i % 2) * 0.015, TUB.z + Math.sin(a) * r), { noink: true });
      this.foam.push(b); R.add(b);
    }
    this.shampoo = bottle("#3b78c9", "#f4efe6"); this.cond = bottle("#e86aa0", "#f4efe6"); R.add(this.shampoo, this.cond);
    this.karcher = washer("#ffd21a", "#1d1820", labelTex("KÄRCHER", "1500 PSI · 1400W", "#ffd21a", "#1d1820")); this.karcher.position.copy(KAR); this.karcher.rotation.y = -0.3; R.add(this.karcher);
    const von = washer("#ff7a1a", "#1d1820", labelTex("VONDER", "LAV 1600", "#ff7a1a", "#1d1820")); von.position.copy(VON); von.rotation.y = 0.3; R.add(von);
    this.vgun = gun("#ff7a1a"); R.add(this.vgun);
    this.jet = new THREE.Group(); R.add(this.jet);
    const jm = new THREE.MeshBasicMaterial({ color: new THREE.Color("#bfe8ff").multiplyScalar(1.2), transparent: true, opacity: 0.85 });
    for (let i = 0; i < 26; i++) { const d = mesh(new THREE.SphereGeometry(0.018, 8, 6), jm, V(0, 0, 0), { noink: true }); this.drops.push(d); this.jet.add(d); }
    const pl4 = plant(1.4); pl4.position.set(YX + 2.4, 0, -2.4); R.add(pl4);

    // ============ SALA ESCURA (x + 1200) ============
    R.add(room(PX - 3, PX + 3, -2.5, 2.5, 2.6, "#3a2a3a", toonTex(planks("#4a3428", "#2a1a14")), "#2a1a24"));
    R.add(mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.05, 40), toon("#6a4a32"), V(TABLE.x, 0.42, TABLE.z), { cast: true }));
    R.add(mesh(new THREE.CylinderGeometry(0.08, 0.2, 0.42, 16), toon("#4a3020"), V(TABLE.x, 0.21, TABLE.z), { cast: true }));
    R.add(mesh(new THREE.PlaneGeometry(0.56, 0.42).rotateX(-Math.PI / 2), unlit(planTex), V(TABLE.x, 0.447, TABLE.z + 0.05), { noink: true }));
    R.add(mesh(new THREE.CylinderGeometry(0.008, 0.008, 1.1, 6), toon("#1d1820"), V(TABLE.x, 2.05, TABLE.z)));
    R.add(mesh(new THREE.ConeGeometry(0.25, 0.2, 20, 1, true), toon("#7a1a1a"), V(TABLE.x, 1.45, TABLE.z), { cast: false }));
    R.add(mesh(new THREE.SphereGeometry(0.07, 12, 8), glowMat("#ff4a3a", 2.5), V(TABLE.x, 1.38, TABLE.z), { noink: true }));
    const pst = frame(0.7, 0.5, "#4a1a2a", "#e0322c"); pst.position.set(PX, 1.6, -2.46); R.add(pst);

    // ============ OCEANO PACÍFICO (x + 5000) ============
    this.ocean = mesh(new THREE.PlaneGeometry(9000, 9000, 260, 260).rotateX(-Math.PI / 2), oceanMat, V(OX, 0, 0), { noink: true, recv: false });
    this.ocean.frustumCulled = false; R.add(this.ocean);
    this.boat = ship(); this.boat.position.set(OX + 18, 0, 90); this.boat.rotation.y = 0.9; R.add(this.boat);
    for (let i = 0; i < 60; i++) {
      const m = mesh(new THREE.SphereGeometry(1, 10, 8), toon("#f4faff"), V(0, 0, 0), { noink: true });
      const a = i * 2.399, sp = 0.5 + ((i * 37) % 10) / 10;
      this.splash.push({ m, v: V(Math.cos(a) * sp, 1.2 + ((i * 13) % 10) / 7, Math.sin(a) * sp) }); m.visible = false; R.add(m);
    }
    for (let i = 0; i < 3; i++) { const rg = mesh(new THREE.TorusGeometry(1, 0.04, 8, 48), glowMat(i === 1 ? "#ff5ad8" : "#7a5aff", 2.0), V(0, 0, 0), { noink: true }); rg.rotation.x = Math.PI / 2; rg.visible = false; this.rings.push(rg); R.add(rg); }

    // ============ ESPAÇO (x + 20000) ============
    const PL: [number, string, string, boolean, THREE.Vector3][] = [
      [0.55, "#d8603a", "#a8402a", false, V(SX - 0.7, 1.0, -4)],
      [1.2, "#e8c27a", "#c89a5a", true, V(SX - 2.0, 3.1, -9)],
      [0.9, "#3a8ad8", "#5bb07a", false, V(SX + 0.7, 3.8, -11)],
      [0.4, "#a8a0c8", "#7a7090", false, V(SX - 1.7, 0.2, -5)],
    ];
    for (const [r, c1, c2, ring, p] of PL) { const g = planet(r, c1, c2, ring); g.position.copy(p); R.add(g); this.planets.push(g); const b = boom(c1); b.g.position.copy(p); R.add(b.g); this.booms.push(b); }
    this.sunBall = mesh(new THREE.SphereGeometry(4, 32, 20), glowMat("#ffd27a", 2.6), V(SX - 4, 12, -45), { noink: true }); R.add(this.sunBall);
    this.bigBoom = boom("#ffd27a"); this.bigBoom.g.position.copy(this.sunBall.position); R.add(this.bigBoom.g);
    for (let i = 0; i < 2; i++) { const l = mesh(new THREE.CylinderGeometry(1, 1, 1, 8, 1, true), glowMat("#ff3a3a", 3.0), V(0, 0, 0), { noink: true }); l.visible = false; this.lasers.push(l); R.add(l); }

    // ============ BONECOS ============
    this.me = new Char({ shirt: "#7fb3e6", hat: "hair", hair: "#3a2418", scale: 1.0, collar: true });
    R.add(this.me.root);
    this.me.head.traverse((o) => { o.receiveShadow = false; });
    this.mom = new Cat({ fur: "#f08a3a", belly: "#fff3e0", stripes: "#c8662a", scale: 1.25 });
    R.add(this.mom.root);
    KITS.forEach((k) => { const c = new Cat({ ...k, kitten: true, scale: 0.42 }); this.kits.push(c); R.add(c.root); });
    // o gatão: corpo de tigrado com manchas de todas as cores e mais seis cabeças em volta da principal
    this.mega = new Cat({ fur: "#f08a3a", belly: "#fff3e0", stripes: "#2a2730", patch: "#9aa0aa", scale: 1 });
    R.add(this.mega.root);
    const HP: [number, number, number][] = [[-0.12, 0.1, 0.27], [0.12, 0.1, 0.27], [-0.22, 0.06, 0.22], [0.22, 0.06, 0.22], [-0.3, 0.0, 0.15], [0.3, 0.0, 0.15]];
    KITS.slice(1).forEach((k, i) => {
      const c = new Cat({ ...k, scale: 1 });
      const h = c.head; h.position.set(...HP[i]); h.scale.setScalar(0.8); this.mega.torso.add(h); this.megaHeads.push(c);
    });
    // efeitos
    this.xMark = sprite(markTex(false), 0.7, 0.7); this.okMark = sprite(markTex(true), 0.7, 0.7);
    this.qMark = sprite(bubbleTex("?", "#ffd23a"), 0.3, 0.3); this.bulbS = sprite(bubbleTex("!", "#ffd23a"), 0.3, 0.3);
    R.add(this.xMark, this.okMark, this.qMark, this.bulbS);
    for (let i = 0; i < 10; i++) { const p = sprite(puffTex, 0.2, 0.2); this.puffs.push(p); R.add(p); }
    for (let i = 0; i < 10; i++) { const s = sprite(sparkTex, 0.1, 0.1); this.sparks.push(s); R.add(s); }
    for (let i = 0; i < 5; i++) { const s = sprite(puffTex, 0.25, 0.25); this.steam.push(s); R.add(s); }
    this.coatProp = new THREE.Group();
    this.coatProp.add(mesh(new THREE.CylinderGeometry(0.1, 0.14, 0.3, 18, 1, true), toon("#fbfbf6"), V(0, 0, 0), { cast: true }));
    R.add(this.coatProp);
    this.flask = flask(); R.add(this.flask.g);
    this.dna = new THREE.Group();
    for (let i = 0; i < 18; i++) { const a = i * 0.55; for (const s of [-1, 1]) this.dna.add(mesh(new THREE.SphereGeometry(0.022, 10, 8), glowMat(s > 0 ? "#5fd1ff" : "#ff7ab8", 1.8), V(Math.cos(a) * 0.08 * s, i * 0.035, Math.sin(a) * 0.08 * s), { noink: true })); }
    this.dna.visible = false; R.add(this.dna);
    this.orb = sprite(glowTex("rgb(140,255,170)"), 10, 10); R.add(this.orb);
    this.aura = sprite(glowTex("rgb(190,90,255)"), 10, 10); R.add(this.aura);
    this.auraMom = sprite(glowTex("rgb(120,255,160)"), 10, 10); R.add(this.auraMom);
  }

  update(f: number, cam: THREE.PerspectiveCamera, scene: THREE.Scene): THREE.Vector3 {
    const t = f / FPS, s = shotAt(f), id = s.id;
    const c = camAt(f);
    cam.position.copy(c.pos); cam.up.set(0, 1, 0); cam.lookAt(c.look); cam.rotateZ(c.roll);
    cam.fov = c.fov; cam.near = id >= 17 && id <= 20 ? 0.5 : 0.08; cam.far = 20000; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    cam.layers.enable(NOINK);
    // ---------------- luz
    const L = s.light;
    const [top, hor] = SKY[L];
    (skyMat.uniforms.top.value as THREE.Color).set(top); (skyMat.uniforms.hor.value as THREE.Color).set(hor);
    skyMat.uniforms.stars.value = L === "space" ? 1 : 0; skyMat.uniforms.flash.value = 0;
    this.sky.position.copy(cam.position);
    const P: Record<Light, [string, string, number, string, number, THREE.Vector3]> = {
      day: ["#e4efff", "#c8b090", 1.2, "#fff3e0", 2.0, V(0.45, 0.85, 0.35)],
      golden: ["#ffd9b0", "#8a6a7a", 1.0, "#ffb36b", 2.2, V(-0.5, 0.55, 0.65)],
      night: ["#8c9ad8", "#4a3a58", 0.75, "#9ab0ff", 0.75, V(-0.4, 0.8, 0.45)],
      red: ["#a03040", "#200810", 0.5, "#ff5a40", 0.5, V(0.2, 0.9, 0.3)],
      storm: ["#ffc0a0", "#3a3060", 1.0, "#ffa060", 2.3, V(-0.6, 0.35, 0.5)],
      space: ["#7a7ab8", "#2a2040", 0.6, "#fff0d0", 2.6, V(0.7, 0.4, 0.5)],
    };
    const [hc, hg, hi, sc, si, sd] = P[L];
    this.hemi.color.set(hc); this.hemi.groundColor.set(hg); this.hemi.intensity = hi;
    this.sun.color.set(sc); this.sun.intensity = si;
    const focus = c.look.clone();
    const big = id >= 17 && id <= 20 ? (id === 17 ? 6 : 140) : id === 21 ? 20 : 8;
    this.sun.position.copy(focus).addScaledVector(sd.clone().normalize(), big * 8); this.sun.target.position.copy(focus);
    const shc = this.sun.shadow.camera; shc.left = -big; shc.right = big; shc.top = big; shc.bottom = -big; shc.near = big * 2; shc.far = big * 16; shc.updateProjectionMatrix();
    this.fog.color.set(hor); this.fog.near = id >= 17 ? 300 : 60; this.fog.far = id >= 17 ? 6000 : 400;
    scene.fog = id === 21 ? null : this.fog; scene.background = null;
    this.windows.forEach((m) => (m.map = SKYTEX[(L === "golden" ? "golden" : L === "day" ? "day" : "night") as Sky]));
    this.pt.intensity = 0;
    if (L === "red") { this.pt.color.set("#ff3a2a"); this.pt.intensity = 2.2; this.pt.position.set(TABLE.x, 1.3, TABLE.z); }
    // relâmpagos na tempestade
    let flash = 0;
    if (L === "storm") { for (const k of [45.9, 47.0, 48.9]) { const d = t - k; if (d > 0 && d < 0.25) flash = Math.max(flash, (1 - d / 0.25) * (Math.floor(d * 30) % 2 ? 0.6 : 1)); } }
    skyMat.uniforms.flash.value = flash * 0.55; oceanMat.uniforms.flash.value = flash * 0.5; this.hemi.intensity += flash * 1.5;
    oceanMat.uniforms.time.value = t; (oceanMat.uniforms.camp.value as THREE.Vector3).copy(cam.position); (oceanMat.uniforms.fogc.value as THREE.Color).set(hor);
    oceanMat.uniforms.amp.value = id === 17 ? 0.04 : 1.0;

    // ---------------- helpers
    const blink = (i: number) => { const k = (Math.round(f) + i * 37) % 71; return k === 0 || k === 3 ? 0.5 : k === 1 || k === 2 ? 1 : 0; };
    const back = (x: number) => { const u = clamp01(x), c1 = 1.9, c3 = c1 + 1; return 1 + c3 * (u - 1) ** 3 + c1 * (u - 1) ** 2; };
    const gest = (t0: number, d = 0.32) => (t < t0 - 0.14 ? 0 : t < t0 ? -0.22 * sm((t - (t0 - 0.14)) / 0.14) : back((t - t0) / d));
    const popS = (o: THREE.Object3D, t0: number, base: number, d = 0.3, t1 = 1e9) => {
      const k = t < t0 ? 0 : backOut((t - t0) / d) * (1 - clamp01((t - t1) / 0.2));
      o.visible = k > 0.001; o.scale.setScalar(Math.max(0.001, k) * base);
      if (o instanceof THREE.Sprite) o.scale.set(Math.max(0.001, k) * base, Math.max(0.001, k) * base, 1);
    };
    const handW = (ch: Char, right = true) => { ch.root.updateMatrixWorld(true); return (right ? ch.armR : ch.armL).tip.getWorldPosition(new THREE.Vector3()); };
    const headW = (ch: Char) => { ch.root.updateMatrixWorld(true); return ch.head.getWorldPosition(new THREE.Vector3()); };
    const catHead = (ct: Cat) => { ct.root.updateMatrixWorld(true); return ct.head.getWorldPosition(new THREE.Vector3()); };
    const pawW = (ct: Cat, i = 1) => { ct.root.updateMatrixWorld(true); return ct.hold.getWorldPosition(new THREE.Vector3()).add(V(0, 0, 0)).clone().add(V(0, 0, 0)).add(i === 1 ? V(0, 0, 0) : V(0, 0, 0)); };
    const crouch = (ch: Char, a: number) => {
      const k = ch.look.scale ?? 1;
      ch.root.position.y -= 0.36 * a * k;
      ch.legL.root.rotation.x = -1.35 * a; ch.legR.root.rotation.x = -1.1 * a;
      ch.legL.mid.rotation.x = 2.3 * a; ch.legR.mid.rotation.x = 2.0 * a;
    };
    const puffAt = (p: THREE.Vector3, t0: number, size = 0.25, n = 6) => {
      for (let i = 0; i < n; i++) {
        const sp = this.puffs[i], u = (t - t0) / 0.5;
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

    // ---------------- reset
    const ME = this.me, MOM = this.mom, K = this.kits;
    const resetCat = (ct: Cat) => { ct.root.visible = false; ct.root.position.set(0, 0, 0); ct.root.rotation.set(0, 0, 0); ct.root.scale.setScalar(ct.look.scale ?? 1); ct.coatOn(false); ct.goggles.visible = false; };
    ME.root.visible = false; ME.root.position.set(0, 0, 0); ME.root.rotation.set(0, 0, 0); ME.head.rotation.y = 0;
    resetCat(MOM); K.forEach(resetCat); resetCat(this.mega);
    for (const o of [this.xMark, this.okMark, this.qMark, this.bulbS, this.coatProp, this.flask.g, this.dna, this.orb, this.aura, this.auraMom, this.jet, this.vgun, this.shampoo, this.cond]) o.visible = false;
    [...this.puffs, ...this.sparks, ...this.steam].forEach((p) => { p.visible = false; (p.material as THREE.SpriteMaterial).opacity = 1; });
    this.splash.forEach((sp) => (sp.m.visible = false)); this.rings.forEach((r) => (r.visible = false)); this.lasers.forEach((l) => (l.visible = false));
    this.cribMons.forEach((m, i) => { m.tex.offset.x = (t * 0.55 + i * 0.13) % 1; m.mat.color.setScalar(1.5); m.g.visible = id >= 13; });
    this.bankTex.forEach((tx, i) => { tx.offset.x = 0; void i; });
    this.planets.forEach((p) => (p.visible = true)); this.booms.forEach((b) => (b.g.visible = false)); this.bigBoom.g.visible = false; this.sunBall.visible = true;
    this.foam.forEach((fm) => (fm.visible = id >= 10 && id <= 12));
    this.ocean.visible = id >= 17 && id <= 20; this.boat.visible = id === 18 || id === 19;
    this.karcher.position.copy(KAR); this.karcher.rotation.set(0, -0.3, 0);

    // posições padrão dos filhotes: no pano (cozinha) ou nos berços
    const kitPose = (ct: Cat, i: number, extra: CatPose = {}) => ct.pose({ t: t + i * 0.7, face: "cute", blink: blink(i + 3), tail: 1, ...extra });
    const inCrib = (i: number, extra: CatPose = {}) => {
      const ct = K[i]; ct.root.visible = true;
      ct.root.position.set(CRIBX(i), 1.245, CRIBZ + 0.04); ct.root.rotation.y = 0;
      kitPose(ct, i, { crouch: 0.6, armL: 0.6, armR: 0.6, headX: -0.15 + Math.sin(t * 1.3 + i) * 0.08, headY: Math.sin(t * 0.9 + i * 2) * 0.3, ...extra });
    };
    const onCloth = (i: number, extra: CatPose = {}) => {
      const ct = K[i]; ct.root.visible = true;
      ct.root.position.copy(kitHome(i)); ct.root.rotation.y = Math.atan2(kitHome(i).x - (CLOTH.x - 0.05), kitHome(i).z - (CLOTH.z - 0.1)) * 0.6;
      kitPose(ct, i, { crouch: 0.4, armL: 0.5, armR: 0.5, headY: Math.sin(t * 1.1 + i * 1.7) * 0.35, ...extra });
    };
    const momOnCloth = (face: CatFace = "happy", fat = false) => {
      MOM.root.visible = true; MOM.root.position.set(CLOTH.x - 0.05, 0.025, CLOTH.z - 0.12); MOM.root.rotation.y = 0.25;
      MOM.pose({ t, crouch: 1, armL: 1.4, armR: 1.4, face, blink: blink(9), tail: 0.6, headX: 0.1 });
      void fat;
    };

    // =================================================================== planos
    if (id === 1) {
      // acorda às 3 da manhã, senta na cama e esfrega o olho
      ME.root.visible = true;
      const up = sm((t - 1.55) / 0.5);
      const th = lerp(-Math.PI / 2, 0, up);
      const H = V(BED.x, 0.66, BED.z + 0.35);
      const k = 0.6;
      ME.root.rotation.x = th;
      ME.root.position.set(H.x, H.y - k * Math.cos(th), H.z - k * Math.sin(th));
      const rub = t > 2.0;
      ME.pose({ t, face: t < T.acorda - 0.05 ? "sleep" : rub ? "sleep" : "neutral", blink: t < T.acorda - 0.05 ? 1 : blink(1), mouth: 0,
        fwdR: rub ? 2.4 + Math.sin(t * 22) * 0.08 : 0.2, elbowR: rub ? 2.3 : 0.3, armR: rub ? 0.15 : 0.1, armL: 0.1, nod: up > 0.5 ? 0.1 : 0, tilt: rub ? 0.15 : 0 });
      const lr = -Math.PI / 2 - th;
      ME.legL.root.rotation.x = lr; ME.legR.root.rotation.x = lr; ME.legL.mid.rotation.x = 0.05; ME.legR.mid.rotation.x = 0.05;
      if (t > T.acorda - 0.05 && t < T.acorda + 0.3) ME.head.rotation.y = Math.sin((t - T.acorda) * 12) * 0.12;
    } else if (id === 2) {
      // anda até a cozinha, zonzo
      ME.root.visible = true;
      const t0 = BS[1], u = (t - t0) / (BS[2] - t0);
      const p = V(KX - 2.3, 0, 1.1).lerp(V(KX - 0.2, 0, -0.35), u);
      ME.root.position.copy(p); ME.root.rotation.y = Math.atan2(1.6, -1.45) + Math.sin(t * 3) * 0.08;
      ME.pose({ t, walk: (t - t0) * 1.5, stride: 0.6, face: t > T.embacada - 0.2 ? "worried" : "neutral", blink: t < 3.0 ? 0.5 : blink(1), fwdL: 0.7 + Math.sin(t * 2) * 0.1, fwdR: 0.75, elbowL: 0.35, elbowR: 0.3, armL: 0.1, armR: 0.1, lean: -0.08, nod: 0.12, tilt: Math.sin(t * 2.2) * 0.1 });
    } else if (id === 3) {
      // por cima do ombro: a coisa perto da geladeira
      // ponto de vista dele: só a forma borrada perto da geladeira
      momOnCloth("sleep");
    } else if (id === 4) {
      // lembrança: ontem à noite, a mãe barriguda vai pro pano verde
      ME.root.visible = true; MOM.root.visible = true;
      const t0 = BS[3];
      const w1 = T.filhotes - 0.15, put = T.deitadinho + 0.1;
      const start = V(KX - 1.2, 0, 0.6), stop = V(CLOTH.x - 0.2, 0, CLOTH.z + 0.75);
      const u = sm((t - t0) / (w1 - t0));
      ME.root.position.copy(start).lerp(stop, u);
      ME.root.rotation.y = Math.atan2(stop.x - start.x, stop.z - start.z) * (1 - sm((t - w1 + 0.3) / 0.5)) + Math.PI * sm((t - w1 + 0.3) / 0.5) * 0 + (t > w1 ? -0.2 : 0);
      if (t > w1 - 0.3) ME.root.rotation.y = lerp(Math.atan2(stop.x - start.x, stop.z - start.z), Math.PI + 0.1, sm((t - w1 + 0.3) / 0.45));
      const down = sm((t - w1) / 0.6) * (1 - sm((t - (BS[4] - 0.35)) / 0.3) * 0);
      const carry = t < put;
      const pat = t > put + 0.15;
      ME.pose({ t, walk: t < w1 ? (t - t0) * 1.7 : undefined, stride: 0.7, face: pat ? "smile" : "smile", blink: blink(1), fwdL: carry ? 0.7 : pat ? 0.4 : 0.9, fwdR: carry ? 0.7 : pat ? 1.25 + Math.sin(t * 9) * 0.12 : 1.0, elbowL: carry ? 1.2 : 0.4, elbowR: carry ? 1.2 : 0.5, armL: carry ? -0.1 : 0.1, armR: carry ? -0.1 : 0.05, nod: down > 0.3 ? 0.35 : 0.15, lean: -0.25 * down });
      crouch(ME, down);
      const pregnant = { fur: MOM.look.fur };
      void pregnant;
      if (carry) {
        const hp = handW(ME, true).lerp(handW(ME, false), 0.5);
        const target = V(CLOTH.x - 0.05, 0.025, CLOTH.z - 0.12);
        const v = sm((t - (put - 0.55)) / 0.55);
        MOM.root.position.copy(hp.clone().add(V(0, -0.1, 0)).lerp(target, v));
        MOM.root.rotation.y = ME.root.rotation.y + Math.PI / 2;
        if (v > 0.5) MOM.root.rotation.y = lerp(MOM.root.rotation.y, 0.25, sm((v - 0.5) / 0.5));
        MOM.pose({ t, crouch: 0.3 + 0.7 * v, armL: 0.6 + v * 0.8, armR: 0.6 + v * 0.8, face: "happy", tail: 0.4, headX: 0.1 });
      } else {
        MOM.root.position.set(CLOTH.x - 0.05, 0.025, CLOTH.z - 0.12); MOM.root.rotation.y = 0.25;
        MOM.pose({ t, crouch: 1, armL: 1.4, armR: 1.4, face: pat ? (Math.sin(t * 9) > 0 ? "happy" : "sleep") : "happy", tail: 0.8, headX: pat ? 0.15 + Math.sin(t * 9) * 0.05 : 0.1 });
      }
      MOM.torso.scale.set(1.25, 1.12, 1.05); // barriguda
    } else if (id >= 5 && id <= 8) {
      // agora: filhote pra todo lado (visão dupla) | coça os olhos | conta um por um
      momOnCloth(id === 8 && t > T.n[6] ? "open" : "happy");
      for (let i = 0; i < 7; i++) onCloth(i);
      ME.root.visible = true;
      if (id === 5 || id === 7) {
        ME.root.position.set(KX + 0.55, 0, -0.15); ME.root.rotation.y = Math.atan2(CLOTH.x - (KX + 0.55), CLOTH.z + 0.15);
        ME.pose({ t, face: id === 5 ? "shock" : "worried", blink: blink(1), lean: -0.15, nod: 0.3, armL: 0.5, armR: 0.5, elbowL: 0.4, elbowR: 0.4, tilt: Math.sin(t * 3) * 0.08 });
        for (let i = 0; i < 7; i++) onCloth(i, { headY: Math.sin(t * 2.5 + i * 1.7) * 0.5, tail: 1.6, face: i % 3 === 0 ? "meow" : "cute" });
      } else if (id === 6) {
        ME.root.position.set(KX + 0.55, 0, -0.15); ME.root.rotation.y = Math.atan2(CLOTH.x - (KX + 0.55), CLOTH.z + 0.15);
        const r = Math.sin(t * 20) * 0.1;
        ME.pose({ t, face: "sleep", blink: 1, fwdL: 2.5 + r, fwdR: 2.5 - r, elbowL: 2.35, elbowR: 2.35, armL: 0.05, armR: 0.05, nod: 0.05, tilt: r * 0.5 });
      } else {
        // ajoelhado no pano: a mão passa em cada filhote
        const cx = CLOTH.x - 0.2, cz = CLOTH.z + 0.92;
        ME.root.position.set(cx, 0, cz);
        const idx = T.n.findIndex((x) => t < x - 0.12);
        const cur = idx === -1 ? 6 : Math.max(0, idx - 1);
        const nextAim = idx === -1 ? 6 : idx;
        const tA = idx <= 0 ? T.conta : T.n[idx - 1] - 0.12, tB = idx === -1 ? 99 : T.n[idx] - 0.12;
        const uu = idx === -1 ? 1 : sm((t - tA) / Math.max(0.1, tB - tA) * 1.6);
        const aimAt = (i: number) => { const h = kitHome(i); return Math.atan2(h.x - cx, h.z - cz); };
        const counting = t > T.n[0] - 0.4;
        ME.root.rotation.y = counting ? lerp(aimAt(cur), aimAt(nextAim), idx === -1 ? 0 : uu) : Math.PI + 0.05;
        if (idx === -1) ME.root.rotation.y = aimAt(6);
        const seven = t > T.n[6] - 0.05;
        const dip = counting && !seven ? Math.abs(Math.sin(Math.PI * clamp01((t - tA) / Math.max(0.1, tB - tA)))) : 0;
        ME.pose({ t, face: seven ? "shock" : counting ? "think" : "neutral", blink: blink(1), fwdR: seven ? 1.0 : 0.95 + dip * 0.35, elbowR: seven ? 0.5 : 0.2, armR: 0.1, fwdL: seven ? 1.0 : 0.3, elbowL: seven ? 0.5 : 0.4, armL: seven ? 0.6 : 0.1,
          lean: -0.35, nod: 0.35, hop: seven ? Math.max(0, Math.sin((t - T.n[6]) * 10)) * 0.04 * (t < T.n[6] + 0.35 ? 1 : 0) : 0 });
        if (seven) ME.pose({ t, face: "shock", blink: 0, fwdR: 1.2, elbowR: 0.4, armR: 0.7, fwdL: 1.2, elbowL: 0.4, armL: 0.7, lean: 0.05, nod: -0.1 });
        crouch(ME, 0.85);
        // o filhote tocado pula e mia
        for (let i = 0; i < 7; i++) {
          const d = t - T.n[i];
          const hit = d > -0.05 && d < 0.4;
          onCloth(i, { face: seven ? "shock" : hit ? "meow" : "cute", hop: hit ? Math.max(0, Math.sin((d + 0.05) / 0.45 * Math.PI)) * 0.05 : 0, squash: hit && d < 0.05 ? 0.3 : 0, headX: hit ? -0.3 : 0 });
        }
      }
    } else if (id === 9 || id === 13) {
      // berços de 20 x 30 cm com pernas de 1,20 m | depois do banho, com computadores
      ME.root.visible = id === 9;
      for (let i = 0; i < 7; i++) inCrib(i, id === 13 ? { face: (Math.floor(t * 1.5) + i) % 4 === 0 ? "happy" : "cute" } : {});
      if (id === 9) {
        // ele coloca o último filhote no berço 7
        const t0 = BS[8], put = T.berco - 0.1;
        ME.root.position.set(CRIBX(6) + 0.05, 0, CRIBZ - 0.5); ME.root.rotation.y = -0.15;
        const lift = sm((t - t0) / 0.6), placed = t > put;
        ME.pose({ t, face: placed ? "smile" : "think", blink: blink(1), fwdL: placed ? 0.3 : 0.9 + lift * 1.0, fwdR: placed ? 0.3 : 0.9 + lift * 1.0, elbowL: placed ? 0.3 : 0.6, elbowR: placed ? 0.3 : 0.6, armL: 0.0, armR: 0.0, nod: -0.25 });
        if (!placed) {
          const hp = handW(ME, true).lerp(handW(ME, false), 0.5);
          const v = sm((t - (put - 0.5)) / 0.5);
          K[6].root.position.copy(hp.add(V(0, -0.06, 0)).lerp(V(CRIBX(6), 1.245, CRIBZ + 0.04), v));
          K[6].pose({ t, crouch: 0.2, face: "cute", armL: 0.4, armR: 0.4, tail: 1.5 });
        }
        if (t > T.pernas - 0.2) ME.root.visible = false;
      } else {
        // as telas acendem uma a uma
        this.cribMons.forEach((m, i) => { const on = clamp01((t - (T.computador - 0.3 + i * 0.09)) / 0.1); m.mat.color.setScalar(0.08 + 1.42 * on); m.g.scale.setScalar(Math.max(0.001, backOut(clamp01((t - (T.computador - 0.45 + i * 0.09)) / 0.25)))); });
      }
    } else if (id >= 10 && id <= 12) {
      // banho no quintal: shampoo e condicionador; a Kárcher não, a Vonder sim
      ME.root.visible = true;
      const washed = id === 12 && t > T.vonder + 0.5;
      for (let i = 0; i < 3; i++) {
        const ct = K[[0, 3, 5][i]]; ct.root.visible = true;
        ct.root.position.set(TUB.x - 0.1 + i * 0.1, 0.535 + Math.sin(t * 3 + i) * 0.006, TUB.z + (i === 1 ? -0.05 : 0.05)); ct.root.rotation.y = (i - 1) * 0.35;
        ct.pose({ t: t + i, crouch: 0.2, armL: 0.9, armR: 0.9, face: washed ? "happy" : i === 1 ? "open" : "cute", headY: Math.sin(t * 2 + i) * 0.3, headX: -0.25, blink: blink(i), tail: 0.5 });
      }
      this.foam.forEach((fm, i) => { const k = 1 + Math.sin(t * 4 + i) * 0.08; fm.scale.setScalar(washed ? Math.max(0.001, 1 - (t - T.vonder - 0.5) / 0.4) : k); });
      const behind = V(TUB.x, 0, TUB.z - 0.62);
      if (id === 10) {
        ME.root.position.copy(behind); ME.root.rotation.y = 0;
        const showS = t > T.shampoo - 0.1 && t < T.condicionador - 0.05, showC = t >= T.condicionador - 0.05;
        const scrub = !showS && !showC;
        ME.pose({ t, face: "smile", blink: blink(1), fwdR: scrub ? 1.05 + Math.sin(t * 14) * 0.12 : 1.75, elbowR: scrub ? 0.5 : 0.35, armR: scrub ? 0.1 : 0.15, fwdL: scrub ? 1.05 - Math.sin(t * 14) * 0.12 : 0.8, elbowL: 0.5, armL: 0.05, nod: 0.3, lean: -0.2 });
        this.shampoo.visible = true; this.cond.visible = true;
        this.shampoo.position.set(TUB.x + 0.36, 0.475, TUB.z + 0.12); this.cond.position.set(TUB.x + 0.36, 0.475, TUB.z - 0.06);
        this.shampoo.rotation.set(0, 0, 0); this.cond.rotation.set(0, 0, 0); this.shampoo.scale.setScalar(1); this.cond.scale.setScalar(1);
        if (showS || showC) {
          const b = showS ? this.shampoo : this.cond, hp = handW(ME, true);
          b.position.copy(hp).add(V(0, 0.02, 0)); b.rotation.set(Math.PI * 0.8, 0, 0);
          const g = showS ? T.shampoo : T.condicionador;
          b.scale.setScalar(1.3 + 0.35 * Math.max(0, 1 - (t - g) / 0.25));
          this.jet.visible = true;
          this.drops.forEach((d, i) => { d.visible = i < 5; const u = ((t * 2.2 + i / 5) % 1); d.position.copy(hp).add(V(0, -0.15 - u * 0.25, 0.12)); d.scale.setScalar(0.8); });
        }
      } else if (id === 11) {
        // pensativo entre as duas; X vermelho na Kárcher; ela treme e solta fumaça no "PSI"
        ME.root.position.copy(behind); ME.root.rotation.y = t < T.nada ? 0 : -0.45;
        ME.pose({ t, face: t < T.karcher ? "think" : "worried", blink: blink(1), fwdR: t < T.nada ? 1.7 : 0.5, elbowR: t < T.nada ? 2.2 : 0.3, armR: 0.25, armL: 0.15, tilt: t < T.nada ? -0.12 : 0, nod: -0.05 });
        if (t < T.nada) ME.head.rotation.y = Math.sin(t * 2.4) * 0.6;
        popS(this.xMark, T.karcher - 0.05, 0.75, 0.3);
        this.xMark.position.copy(KAR).add(V(0, 0.5, 0.35));
        if (t > T.psi - 0.15) {
          const sh = Math.sin(t * 60) * 0.02 * (1 + clamp01((t - T.psi) / 0.6));
          this.karcher.position.x += sh; this.karcher.rotation.z = Math.sin(t * 47) * 0.03;
          this.steam.forEach((sp, i) => { const u = (((t - T.psi + i * 0.17) % 0.8) + 0.8) % 0.8 / 0.8; sp.visible = true; sp.position.copy(KAR).add(V(-0.1 + i * 0.05, 0.85 + u * 0.5, 0)); const k = 0.15 + u * 0.3; sp.scale.set(k, k, 1); (sp.material as THREE.SpriteMaterial).opacity = 1 - u; });
        }
      } else {
        // a Vonder ✓ e o banho de leve
        const spraying = t > T.vonder + 0.3;
        const at = V(TUB.x - 0.38, 0, TUB.z - 0.6);
        ME.root.position.copy(at); ME.root.rotation.y = spraying ? Math.atan2(TUB.x - at.x, TUB.z - at.z) : -0.6;
        ME.pose({ t, face: spraying ? "grin" : "proud", blink: blink(1), fwdR: spraying ? 1.0 : 0.9 + gest(T.usa, 0.3) * 0.4, elbowR: spraying ? 0.4 : 0.6, armR: 0.1, fwdL: spraying ? 0.9 : 0.2, elbowL: 0.7, armL: 0.0 });
        popS(this.okMark, T.vonder - 0.05, 0.75, 0.3);
        this.okMark.position.copy(VON).add(V(0, 1.0, 0.25));
        this.vgun.visible = true; const hp = handW(ME, true); this.vgun.position.copy(hp); this.vgun.rotation.set(spraying ? 0.35 : -0.1, ME.root.rotation.y, 0);
        if (spraying) {
          this.jet.visible = true;
          const yaw = ME.root.rotation.y;
          const tip = hp.clone().add(V(Math.sin(yaw) * 0.42, -0.12, Math.cos(yaw) * 0.42));
          const tgt = V(TUB.x, 0.64, TUB.z);
          this.drops.forEach((d, i) => { const u = (i / this.drops.length + t * 2.2) % 1; d.visible = true; d.position.copy(tip).lerp(tgt, u); d.position.y += Math.sin(u * Math.PI) * 0.12; d.scale.setScalar(0.7 + u * 0.8); });
        }
      }
    } else if (id === 14) {
      // a mãe ganha a roupa de cientista
      ME.root.visible = true; MOM.root.visible = true;
      MOM.root.position.set(NX + 1.0, 0, -0.1); MOM.root.rotation.y = -0.4;
      const on = t > T.roupa + 0.05;
      MOM.coatOn(on); MOM.goggles.visible = on;
      MOM.pose({ t, crouch: on ? 0 : 0.3, armL: 0.1, armR: 0.1, face: on ? "proud" : t > T.mae - 0.1 ? "open" : "cute", blink: blink(8), headY: on ? 0.3 : 0, tail: 1.2, hop: on ? Math.max(0, Math.sin((t - T.roupa) * 9)) * 0.04 * (t < T.roupa + 0.4 ? 1 : 0) : 0 });
      ME.root.position.set(NX + 1.55, 0, 0.15); ME.root.rotation.y = -Math.PI / 2 - 0.3;
      const reach = sm((t - (T.coloca - 0.3)) / 0.5);
      ME.pose({ t, face: on ? "grin" : "smile", blink: blink(1), fwdR: 0.6 + reach * 0.6, elbowR: 0.4, armR: 0.05, fwdL: 0.6 + reach * 0.6, elbowL: 0.4, armL: 0.05, nod: 0.35, lean: -0.3 * reach });
      crouch(ME, 0.75 * reach);
      if (!on) { this.coatProp.visible = true; this.coatProp.position.copy(handW(ME, true).lerp(handW(ME, false), 0.5)).add(V(0, -0.1, 0)); this.coatProp.rotation.set(0, 0, 0.3); }
      puffAt(catHead(MOM).add(V(0, -0.05, 0.1)), T.roupa - 0.05, 0.3, 8);
      sparkAt(catHead(MOM).add(V(0, 0.05, 0.1)), T.roupa + 0.05, 0.35, 8);
    } else if (id === 15) {
      // de pé em duas patas na estação, analisa, vira cientista de verdade e descobre a cura do câncer
      MOM.root.visible = true; MOM.coatOn(true); MOM.goggles.visible = t > T.vira - 0.1 || true;
      MOM.root.position.set(DESKP.x - 0.1, 0.785, DESKP.z - 0.06); MOM.root.rotation.y = -0.3;
      const st = sm((t - (T.pe - 0.35)) / 0.4);
      const analyzing = t > T.analisa - 0.1 && t < T.descobre - 0.1;
      const eureka = t > T.descobre - 0.1;
      const tap = analyzing ? Math.abs(Math.sin(t * 16)) * 0.25 : 0;
      MOM.pose({ t, stand: st, armL: eureka ? 2.2 : 1.25 + tap, armR: eureka ? 2.7 : 1.25 + (analyzing ? Math.abs(Math.sin(t * 16 + 1.5)) * 0.25 : 0), spreadL: eureka ? 0.5 : 0.1, spreadR: eureka ? 0.2 : 0.1,
        face: eureka ? "proud" : analyzing ? "think" : "open", blink: blink(8), headY: analyzing ? Math.sin(t * 2.6) * 0.3 : eureka ? 0.15 : 0, headX: analyzing ? 0.35 : eureka ? -0.15 : 0, tail: 1.2,
        hop: eureka ? Math.max(0, Math.sin((t - T.descobre) * 9)) * 0.05 * (t < T.descobre + 0.4 ? 1 : 0) : 0 });
      // monitores rolando; na descoberta, o do meio mostra o DNA
      this.bankTex.forEach((tx, i) => { tx.offset.x = 0; void i; });
      this.bankMats[1].map = t > T.cancer - 0.2 ? cureTex : this.bankTex[1];
      this.bankMats.forEach((m) => m.color.setScalar(1.4 + (eureka ? 0.4 * Math.max(0, 1 - (t - T.descobre) / 0.6) : 0)));
      // frasco na pata
      if (t > T.vira - 0.15) {
        this.flask.g.visible = true;
        const p = pawW(MOM); this.flask.g.position.copy(p).add(V(0, 0.0, 0)); this.flask.g.scale.setScalar(MOM.look.scale ?? 1);
        const glow = eureka ? 2.6 + Math.sin(t * 20) * 0.3 : 1.2;
        this.flask.liq.color.set("#4dff7a").multiplyScalar(glow);
        popS(this.flask.g, T.vira - 0.15, MOM.look.scale ?? 1, 0.3);
        puffAt(p.clone().add(V(0, 0.05, 0.05)), T.vira - 0.15, 0.18, 5);
      }
      if (eureka) {
        this.dna.visible = true; this.dna.position.set(DESKP.x + 0.42, 0.8 + 0.2 * eo((t - T.descobre) / 0.5), DESKP.z + 0.1); this.dna.rotation.y = t * 2.5;
        this.dna.scale.setScalar(Math.max(0.01, backOut((t - T.descobre) / 0.4)) * 1.4);
        sparkAt(catHead(MOM).add(V(0, 0.15, 0.1)), T.descobre, 0.4, 8);
        popS(this.bulbS, T.descobre, 0.28, 0.3);
        this.bulbS.position.copy(catHead(MOM)).add(V(0.12, 0.24, 0.05));
      }
      if (t > T.analisa - 0.1 && t < T.vira - 0.1) { popS(this.qMark, T.analisa, 0.24, 0.3, T.vira - 0.3); this.qMark.position.copy(catHead(MOM)).add(V(-0.15, 0.2, 0.05)); }
    } else if (id === 16) {
      // anos depois: os sete, crescidos, tramam a revolta em volta da mesa
      for (let i = 0; i < 7; i++) {
        const ct = K[i]; ct.root.visible = true;
        const a = Math.PI * 0.32 + i * (Math.PI * 1.36 / 6);
        ct.root.scale.setScalar(0.95);
        ct.root.position.set(TABLE.x + Math.sin(a) * 0.72, 0, TABLE.z + Math.cos(a) * 0.72);
        ct.root.rotation.y = Math.atan2(TABLE.x - ct.root.position.x, TABLE.z - ct.root.position.z);
        const lead = i === 3;
        const angry = t > T.revolta - 0.15;
        ct.pose({ t: t + i, stand: 1, armL: lead ? 1.6 + Math.sin(t * 6) * 0.2 : 0.5, armR: lead ? 0.4 + (angry ? gest(T.revolta, 0.3) * 1.6 : 0) : 0.5 + (angry ? Math.abs(Math.sin(t * 10 + i)) * 0.8 : 0),
          face: angry ? (i % 2 ? "angry" : "evil") : "evil", glow: angry, blink: 0, headX: lead ? -0.05 : 0.15, tail: 1.5 });
      }
    } else if (id >= 17 && id <= 20) {
      // o combate no oceano Pacífico
      const momAt = (sc: number, x: number, extra: CatPose = {}) => {
        MOM.root.visible = true; MOM.coatOn(true); MOM.goggles.visible = true;
        MOM.root.scale.setScalar(sc); MOM.root.position.set(x, 0, 0); MOM.root.rotation.y = -Math.PI / 2;
        MOM.pose({ t, stand: 1, armL: 1.3 + Math.sin(t * 5) * 0.15, armR: 1.0 + Math.sin(t * 5 + 1) * 0.15, spreadL: 0.3, spreadR: 0.3, face: "angry", blink: blink(9), tail: 1.5, ...extra });
      };
      const kitAt = (i: number, sc: number, p: THREE.Vector3, extra: CatPose = {}) => {
        const ct = K[i]; ct.root.visible = true; ct.root.scale.setScalar(sc); ct.root.position.copy(p); ct.root.rotation.y = Math.PI / 2;
        ct.pose({ t: t + i, stand: 1, armL: 1.2 + Math.sin(t * 6 + i) * 0.2, armR: 1.4 + Math.sin(t * 6 + i + 1) * 0.2, spreadL: 0.3, spreadR: 0.3, face: i % 2 ? "angry" : "evil", glow: true, blink: 0, tail: 1.5, ...extra });
      };
      // brilho atrás de um corpo (não na frente): empurra o sprite pra longe da câmera
      const behindOf = (sp: THREE.Sprite, c0: THREE.Vector3, k: number, push: number) => {
        sp.visible = true; sp.position.copy(c0).addScaledVector(c0.clone().sub(cam.position).normalize(), push); sp.scale.set(k, k * 1.25, 1);
      };
      const KP = (i: number, g: number) => V(OX - 3 - (6 + (i % 3) * 5) * g - (i % 3) * 0.35, 0, (i - 3) * lerp(0.32, 7, g));
      if (id === 17) {
        // frente a frente sobre a água; pulam, se chocam no ar; a câmera abre no Pacífico
        const leap = (t - (T.combate - 0.15)) / 0.55;
        const jump = leap > 0 && leap < 1 ? Math.sin(leap * Math.PI) : 0;
        const clash = leap > 0.45 && leap < 0.8;
        const go = sm(leap * 1.4) * (1 - sm((leap - 1) * 2));
        momAt(1.6, lerp(OX + 1.4, OX + 0.4, go), { hop: jump * 0.35, face: "angry" });
        for (let i = 0; i < 7; i++) kitAt(i, 1.0, V(lerp(OX - 1.4, OX - 0.4, go) - (i % 3) * 0.3, jump * (0.3 + (i % 3) * 0.05), (i - 3) * 0.28));
        if (clash) sparkAt(V(OX, 0.7, 0.1), T.combate + 0.12, 0.8, 8);
        this.splash.forEach((sp, i) => {
          const u = t - (T.combate - 0.05); if (i > 30 || u < 0 || u > 1.2) return;
          sp.m.visible = true; const g = 3.0;
          sp.m.position.set(OX + (i % 2 ? 1.4 : -1.6) + sp.v.x * u * 0.6, Math.max(0, sp.v.y * u * 1.5 - g * u * u * 0.5), sp.v.z * u * 0.6);
          sp.m.scale.setScalar(0.06 * (1 - u / 1.2));
        });
      } else if (id === 18) {
        // a habilidade herdada: todo mundo fica gigante (o navio dá a escala)
        const g = sm((t - (T.todos - 0.1)) / (T.gigantes - T.todos + 0.15));
        const sk = lerp(1, 40, g), sm2 = lerp(1.6, 66, g);
        momAt(sm2, OX + 2 + 18 * g, { face: "angry" });
        for (let i = 0; i < 7; i++) kitAt(i, sk, KP(i, g));
        if (g > 0.05) behindOf(this.auraMom, V(OX + 2 + 18 * g, 22 * g, 0), 40 * g + 1, 10 * g);
      } else if (id === 19) {
        // os sete pulam e se fundem num corpo só
        const u = clamp01((t - T.sete2 + 0.1) / (T.unem - T.sete2 + 0.15));
        const C = V(OX - 10, 32, 0);
        momAt(66, OX + 18, { face: "shock" });
        if (t < T.unem + 0.05) {
          for (let i = 0; i < 7; i++) {
            const p = KP(i, 1).lerp(C, ei(u)); p.y += Math.sin(u * Math.PI) * 12;
            kitAt(i, 40 * (1 - 0.6 * ei(u)), p, { armL: 2.6, armR: 2.6, spreadL: 0.6, spreadR: 0.6 });
            K[i].root.rotation.y = Math.PI / 2 + u * 6;
          }
        } else {
          const mg = this.mega; mg.root.visible = true;
          const k = backOut((t - T.unem - 0.05) / 0.35);
          mg.root.scale.setScalar(Math.max(0.01, 95 * k)); mg.root.position.set(OX - 10, 0, 0); mg.root.rotation.y = Math.PI / 2 - 0.5;
          mg.pose({ t, stand: 1, armL: 2.4, armR: 2.4, spreadL: 0.6, spreadR: 0.6, face: "evil", glow: true, tail: 1.5 });
          this.megaHeads.forEach((hh, i) => { hh.head.rotation.set(Math.PI * 0.47, (i % 2 ? -1 : 1) * 0.25, 0); hh.faceMat.map = catFaceTex(i % 2 ? "angry" : "evil", 0, true); });
        }
        if (t > T.unem - 0.1 && t < T.unem + 0.6) { this.orb.visible = true; this.orb.position.copy(C); const k2 = 80 * Math.sin(clamp01((t - T.unem + 0.1) / 0.7) * Math.PI); this.orb.scale.set(k2, k2, 1); (this.orb.material as THREE.SpriteMaterial).color.set("#ffffff"); }
      } else {
        // o gatão derruba a mãe no mar; o poder dela sobe e entra nele
        const mg = this.mega; mg.root.visible = true;
        mg.root.scale.setScalar(95); mg.root.position.set(OX - 10, 0, 0); mg.root.rotation.y = Math.PI / 2 - 0.5;
        const punch = gest(T.derrotam, 0.2);
        const hit = t > T.derrotam + 0.12;
        const took = t > T.poder - 0.2;
        mg.pose({ t, stand: 1, armL: 1.2, armR: 1.0 + punch * 1.5, spreadL: 0.4, spreadR: 0.1, face: took ? "evil" : "angry", glow: true, tail: 1.5, headX: took ? -0.15 : 0 });
        this.megaHeads.forEach((hh, i) => { hh.head.rotation.set(Math.PI * 0.47, (i % 2 ? -1 : 1) * 0.25, 0); hh.faceMat.map = catFaceTex(took ? "evil" : i % 2 ? "angry" : "evil", 0, true); });
        // a mãe voa pra trás e cai
        const fall = clamp01((t - (T.derrotam + 0.12)) / 0.55);
        const mx = OX + 18 + 24 * eo(fall);
        momAt(66, mx, { face: hit ? "shock" : "angry", armL: 2.5, armR: 2.5, spreadL: 0.8, spreadR: 0.8 });
        MOM.root.rotation.z = -1.4 * ei(fall); MOM.root.position.y = -20 * ei(fall) + 10 * Math.sin(fall * Math.PI);
        MOM.root.visible = fall < 1;
        if (hit && t < T.derrotam + 0.45) sparkAt(V(OX + 8, 38, 6), T.derrotam + 0.12, 22, 8);
        // tsunami de espuma onde ela cai
        const su = t - (T.mae2 - 0.05);
        this.splash.forEach((sp, i) => {
          if (su < 0 || su > 1.6) return;
          sp.m.visible = true; const g = 60;
          sp.m.position.set(OX + 45 + sp.v.x * su * 22, Math.max(0, sp.v.y * su * 50 - g * su * su * 0.5), sp.v.z * su * 22);
          sp.m.scale.setScalar(5 * (1 - su / 1.8) * (0.6 + (i % 3) * 0.3));
        });
        // o orbe de poder: sobe do mar e voa até o peito do gatão
        if (t > T.mae2 + 0.1) {
          const u = clamp01((t - T.mae2 - 0.1) / 0.75);
          const a = V(OX + 45, 10, 0), b = V(OX - 10, 40, 8);
          const p = a.clone().lerp(b, sm(u)); p.y += Math.sin(u * Math.PI) * 25;
          this.orb.visible = u < 1; this.orb.position.copy(p); (this.orb.material as THREE.SpriteMaterial).color.set("#ffffff");
          const k = 22 + Math.sin(t * 20) * 3; this.orb.scale.set(k, k, 1);
        }
        if (took) behindOf(this.aura, V(OX - 10, 34, 0), 100 * eo((t - T.poder + 0.2) / 0.4) * (1 + Math.sin(t * 14) * 0.05), 40);
      }
    } else if (id === 21) {
      // o gatão sai aniquilando tudo que existe no universo
      const mg = this.mega; mg.root.visible = true;
      const t0 = BS[20];
      mg.root.scale.setScalar(2.6); mg.root.position.set(SX + 0.55 - (t - t0) * 0.03, -2.0 + Math.sin(t * 2) * 0.05, -0.5 - (t - t0) * 0.08); mg.root.rotation.set(0, -1.0 + Math.sin(t * 0.8) * 0.05, 0);
      const laugh = t > T.universo - 0.1;
      mg.pose({ t, stand: 1, armL: 2.2 + Math.sin(t * 7) * 0.2, armR: 2.0 + Math.sin(t * 7 + 1) * 0.2, spreadL: 0.6, spreadR: 0.5, face: laugh ? "evil" : "angry", glow: true, tail: 2, headX: -0.1 });
      this.megaHeads.forEach((hh, i) => { hh.head.rotation.set(Math.PI * 0.47 - 0.1, (i % 2 ? -1 : 1) * 0.3 + Math.sin(t * 3 + i) * 0.1, 0); hh.faceMat.map = catFaceTex(i % 2 ? "angry" : "evil", 0, true); });
      { const c0 = mg.root.position.clone().add(V(0, 0.8, 0)); this.aura.visible = true; this.aura.position.copy(c0).addScaledVector(c0.clone().sub(cam.position).normalize(), 1.2); this.aura.scale.set(4.4 + Math.sin(t * 9) * 0.2, 5.6, 1); }
      // cada planeta: laser dos olhos -> explosão
      const HITS = [T.aniquilando - 0.05, T.aniquilando + 0.55, T.universo - 0.25, T.universo + 0.45];
      const head = catHead(mg);
      HITS.forEach((h, i) => {
        const pl = this.planets[i], r = [0.55, 1.2, 0.9, 0.4][i];
        pl.rotation.y = t * 0.3;
        pl.visible = t < h + 0.05;
        setBoom(this.booms[i], t - h, r);
        const las = t > h - 0.4 && t < h + 0.05;
        if (las) {
          for (let k = 0; k < 2; k++) {
            const l = this.lasers[k]; l.visible = true;
            const a = head.clone().add(V((k ? 0.12 : -0.12), 0.05, 0.25)), b = pl.position.clone();
            const mid = a.clone().lerp(b, 0.5), len = a.distanceTo(b);
            l.position.copy(mid); l.scale.set(0.035 + Math.sin(t * 50) * 0.008, len, 0.035); l.lookAt(b); l.rotateX(Math.PI / 2);
          }
        }
      });
      // por fim o sol: clarão que engole tudo
      const sb = T.universo + 1.2;
      this.sunBall.visible = t < sb + 0.1;
      setBoom(this.bigBoom, t - sb, 6);
      if (t > sb) { skyMat.uniforms.flash.value = clamp01((t - sb - 0.6) / 0.8); }
    }
    return focus;
  }

  /** visão embaçada: desfoque (px), visão dupla (fração da largura) e foco perto */
  vision(f: number) {
    const t = f / FPS, id = shotAt(f).id;
    let blur = 0, dbl = 0;
    if (id === 1) blur = t > 2.0 ? 5 : 0;
    else if (id === 2) { blur = lerp(4, 16, sm((t - 3.1) / 0.8)); dbl = 0.018 * sm((t - 3.3) / 0.6); }
    else if (id === 3) { blur = lerp(18, 13, sm((t - T.gato + 0.3) / 0.5)); dbl = 0.022; }
    else if (id === 5 || id === 7) { blur = 12; dbl = 0.055; }
    else if (id === 6) { blur = 8; dbl = 0.012; }
    else if (id === 8) {
      const done = T.n.filter((x) => t > x).length;
      blur = t > T.n[6] - 0.05 ? lerp(5, 0, sm((t - T.n[6] + 0.05) / 0.2)) : lerp(8, 5, done / 6);
      dbl = t > T.n[6] - 0.05 ? 0 : lerp(0.045, 0.012, done / 6);
    }
    const wob = dbl * (1 + 0.25 * Math.sin(t * 2.7));
    return { blur, dbl: wob };
  }
}

// ------------------------------------------------------------------ câmera
type Cam = { pos: THREE.Vector3; look: THREE.Vector3; fov: number; roll: number };
type Key = { t: number; pos: [number, number, number]; look: [number, number, number]; fov: number; roll?: number };
const sb = (i: number) => BS[i];
const CX = CLOTH.x, CZ = CLOTH.z;
const KEYS: Record<number, Key[]> = {
  1: [
    { t: 0, pos: [1.25, 2.2, 0.7], look: [0, 0.7, -1.55], fov: 42 },
    { t: sb(1), pos: [1.1, 1.75, 0.6], look: [0, 0.95, -1.25], fov: 40 },
  ],
  2: [
    { t: sb(1), pos: [KX + 2.2, 1.6, 3.2], look: [KX - 1.3, 1.0, 0.5], fov: 44 },
    { t: sb(2), pos: [KX + 1.9, 1.55, 2.6], look: [KX - 0.35, 0.95, -0.4], fov: 42 },
  ],
  3: [
    { t: sb(2), pos: [KX - 0.2, 1.62, -0.1], look: [CX - 0.05, 0.25, CZ - 0.15], fov: 44 },
    { t: 5.6, pos: [KX + 0.0, 1.55, -0.3], look: [CX - 0.05, 0.22, CZ - 0.1], fov: 40, roll: 0.05 },
    { t: sb(3), pos: [KX + 0.15, 1.45, -0.45], look: [CX - 0.05, 0.2, CZ - 0.1], fov: 36, roll: -0.03 },
  ],
  4: [
    { t: sb(3), pos: [KX + 2.4, 1.45, -1.45], look: [KX - 0.6, 0.9, 0.3], fov: 46 },
    { t: 8.4, pos: [KX - 0.3, 1.3, -1.72], look: [KX + 0.85, 0.6, -0.7], fov: 52 },
    { t: sb(4), pos: [KX - 0.2, 1.2, -1.75], look: [KX + 0.9, 0.5, -0.85], fov: 50 },
  ],
  5: [
    { t: sb(4), pos: [CX - 0.05, 0.42, CZ + 1.15], look: [CX - 0.05, 0.12, CZ], fov: 44 },
    { t: sb(5), pos: [CX - 0.05, 0.4, CZ + 0.95], look: [CX - 0.05, 0.12, CZ], fov: 42 },
  ],
  6: [
    { t: sb(5), pos: [KX + 1.2, 1.45, -1.6], look: [KX + 0.55, 1.3, -0.15], fov: 44 },
    { t: sb(6), pos: [KX + 1.16, 1.45, -1.5], look: [KX + 0.55, 1.32, -0.15], fov: 42 },
  ],
  7: [
    { t: sb(6), pos: [CX + 0.7, 0.55, CZ + 1.0], look: [CX - 0.1, 0.12, CZ + 0.05], fov: 44 },
    { t: sb(7), pos: [CX + 0.6, 0.5, CZ + 0.85], look: [CX - 0.1, 0.12, CZ + 0.05], fov: 42 },
  ],
  8: [
    { t: sb(7), pos: [KX - 0.3, 1.35, -1.72], look: [CX - 0.1, 0.5, CZ + 0.5], fov: 60 },
    { t: 17.2, pos: [KX - 0.22, 1.3, -1.74], look: [CX - 0.1, 0.52, CZ + 0.5], fov: 57 },
    { t: sb(8), pos: [KX - 0.15, 1.25, -1.75], look: [CX - 0.15, 0.6, CZ + 0.55], fov: 55, roll: 0.03 },
  ],
  9: [
    { t: sb(8), pos: [NX + 1.3, 1.55, 1.4], look: [NX + 1.35, 1.3, CRIBZ - 0.2], fov: 44 },
    { t: 21.6, pos: [NX + 0.3, 1.5, 1.1], look: [NX + 0.1, 1.25, CRIBZ], fov: 46 },
    { t: sb(9), pos: [NX + 0.1, 0.45, 2.6], look: [NX, 0.8, CRIBZ], fov: 52 },
  ],
  10: [
    { t: sb(9), pos: [YX + 0.55, 1.3, 1.0], look: [TUB.x, 0.8, TUB.z - 0.2], fov: 42 },
    { t: sb(10), pos: [YX + 0.45, 1.25, 0.8], look: [TUB.x, 0.8, TUB.z - 0.2], fov: 40 },
  ],
  11: [
    { t: sb(10), pos: [YX, 1.45, 2.8], look: [YX, 0.8, -0.7], fov: 46 },
    { t: 26.4, pos: [YX + 0.15, 1.35, 2.4], look: [YX + 0.25, 0.75, -0.7], fov: 46 },
    { t: 27.0, pos: [KAR.x - 0.25, 0.95, KAR.z + 1.45], look: [KAR.x, 0.6, KAR.z], fov: 42 },
    { t: sb(11), pos: [KAR.x - 0.2, 0.9, KAR.z + 1.2], look: [KAR.x, 0.62, KAR.z], fov: 40, roll: -0.03 },
  ],
  12: [
    { t: sb(11), pos: [VON.x - 0.4, 1.0, VON.z + 1.45], look: [VON.x - 0.05, 0.75, VON.z], fov: 44 },
    { t: 30.55, pos: [VON.x - 0.2, 1.05, VON.z + 1.6], look: [VON.x + 0.15, 0.75, VON.z], fov: 44 },
    { t: sb(12), pos: [YX - 0.25, 1.3, 1.5], look: [YX - 0.3, 0.75, -0.75], fov: 46 },
  ],
  13: [
    { t: sb(12), pos: [NX - 1.4, 1.62, -0.2], look: [NX - 0.6, 1.3, CRIBZ], fov: 42 },
    { t: sb(13), pos: [NX + 1.4, 1.6, -0.15], look: [NX + 0.6, 1.3, CRIBZ], fov: 42 },
  ],
  14: [
    { t: sb(13), pos: [NX + 0.2, 1.0, 2.1], look: [NX + 1.2, 0.45, -0.05], fov: 42 },
    { t: sb(14), pos: [NX + 0.4, 0.9, 1.75], look: [NX + 1.15, 0.42, -0.05], fov: 40 },
  ],
  15: [
    { t: sb(14), pos: [DESKP.x - 0.9, 1.45, DESKP.z + 2.3], look: [DESKP.x - 0.05, 1.25, DESKP.z - 0.1], fov: 42 },
    { t: 41.3, pos: [DESKP.x - 0.75, 1.4, DESKP.z + 1.95], look: [DESKP.x - 0.05, 1.25, DESKP.z - 0.1], fov: 40 },
    { t: 41.45, pos: [DESKP.x - 0.45, 1.3, DESKP.z + 1.3], look: [DESKP.x - 0.1, 1.3, DESKP.z - 0.05], fov: 40 },
    { t: sb(15), pos: [DESKP.x - 0.42, 1.28, DESKP.z + 1.15], look: [DESKP.x - 0.1, 1.3, DESKP.z - 0.05], fov: 38, roll: 0.03 },
  ],
  16: [
    { t: sb(15), pos: [PX + 0.15, 1.15, 1.6], look: [PX, 0.55, TABLE.z - 0.1], fov: 44 },
    { t: sb(16), pos: [PX + 0.1, 1.0, 1.15], look: [PX, 0.58, TABLE.z - 0.1], fov: 42 },
  ],
  17: [
    { t: sb(16), pos: [OX - 4.6, 1.7, 2.7], look: [OX + 0.6, 0.6, 0], fov: 44 },
    { t: 46.45, pos: [OX - 4.0, 1.5, 2.3], look: [OX + 0.5, 0.7, 0], fov: 42 },
    { t: 46.46, pos: [OX + 3, 5, 18], look: [OX, 0.5, -30], fov: 46 },
    { t: sb(17), pos: [OX + 6, 12, 45], look: [OX, 0, -40], fov: 46 },
  ],
  18: [
    { t: sb(17), pos: [OX + 4, 3, 150], look: [OX + 2, 8, 0], fov: 46 },
    { t: sb(18), pos: [OX + 4, 5, 160], look: [OX + 2, 28, 0], fov: 48 },
  ],
  19: [
    { t: sb(18), pos: [OX + 4, 8, 180], look: [OX + 4, 32, 0], fov: 52 },
    { t: sb(19), pos: [OX + 4, 8, 190], look: [OX + 4, 36, 0], fov: 52 },
  ],
  20: [
    { t: sb(19), pos: [OX + 14, 12, 215], look: [OX + 14, 38, 0], fov: 56 },
    { t: sb(20), pos: [OX + 10, 12, 205], look: [OX + 10, 40, 0], fov: 54 },
  ],
  21: [
    { t: sb(20), pos: [SX + 0.2, 0.2, 5.0], look: [SX - 0.1, 0.4, -3], fov: 52 },
    { t: 57.0, pos: [SX + 0.4, 0.4, 6.4], look: [SX - 0.2, 0.6, -3], fov: 56 },
  ],
};
const CUTS = new Set([27.0, 41.45, 46.46]);
const KICKS = [T.acorda, T.gato, T.n[6], T.karcher, T.vonder, T.roupa, T.descobre, T.revolta, T.mortal, T.gigantes, T.unem, T.derrotam, T.mae2, T.poder, T.aniquilando, T.aniquilando + 0.6, T.universo - 0.2, T.universo + 0.5, T.universo + 1.2];
export const camAt = (f: number): Cam => {
  const t = f / FPS, s = shotAt(f), ks = KEYS[s.id];
  let i = 0;
  while (i < ks.length - 1 && t >= ks[i + 1].t) i++;
  const a = ks[i], b = ks[Math.min(i + 1, ks.length - 1)];
  let u = b.t > a.t ? (t - a.t) / (b.t - a.t) : 0;
  if (CUTS.has(b.t)) u = 0;
  const w = sm(u);
  const Lp = (x: [number, number, number], y: [number, number, number]) => V(lerp(x[0], y[0], w), lerp(x[1], y[1], w), lerp(x[2], y[2], w));
  const scale = s.id >= 17 && s.id <= 20 ? (s.id === 17 ? 3 : 40) : s.id === 21 ? 4 : 1;
  const kick = KICKS.reduce((acc, k) => { const d = t - k; return d >= 0 && d < 0.23 ? acc + (1 - d / 0.23) * 0.025 * scale * (Math.round(d * FPS) % 2 ? 1 : -1) : acc; }, 0);
  const pos = Lp(a.pos, b.pos); pos.x += kick; pos.y += kick * 0.5;
  return { pos, look: Lp(a.look, b.look), fov: lerp(a.fov, b.fov, w), roll: lerp(a.roll ?? 0, b.roll ?? 0, w) };
};
/** foco da lente */
export const focusAt = (f: number, w: GatosWorld): THREE.Vector3 => {
  const s = shotAt(f);
  const hd = (ch: Char) => ch.head.getWorldPosition(new THREE.Vector3());
  const ch = (c: Cat) => c.head.getWorldPosition(new THREE.Vector3());
  if ([5, 7, 8].includes(s.id)) return ch(w.kits[3]);
  if (s.id === 3) return V(CLOTH.x, 0.2, CLOTH.z);
  if (s.id === 9 || s.id === 13) return ch(w.kits[s.id === 9 ? 5 : 3]);
  if (s.id === 10 || s.id === 12) return ch(w.kits[3]);
  if (s.id === 11) return f / FPS > 26.9 ? KAR.clone().add(V(0, 0.5, 0)) : hd(w.me);
  if (s.id === 14 || s.id === 15) return ch(w.mom);
  if (s.id === 16) return ch(w.kits[3]);
  if (s.id >= 17) return camAt(f).look;
  return hd(w.me);
};
/** desfoque de fundo por cena (px a 1080 de largura) */
export const cInfAt = (f: number) => {
  const s = shotAt(f);
  return ({ 1: 8, 2: 7, 3: 8, 4: 7, 5: 10, 6: 12, 7: 10, 8: 9, 9: 8, 10: 9, 11: 6, 12: 8, 13: 8, 14: 10, 15: 10, 16: 9, 17: 3, 18: 0, 19: 0, 20: 0, 21: 0 } as Record<number, number>)[s.id] ?? 8;
};
export type { Pose };
