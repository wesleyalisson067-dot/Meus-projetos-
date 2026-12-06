// Objetos, texturas e shaders do "Café dos cinco gatos".
import * as THREE from "three";
import { toon } from "./chars";
import { NOINK } from "../pisa/ink";
import { V, mesh, box, unlit, glowMat, canvasTex, INK, font } from "./assets";

const SPH = new THREE.SphereGeometry(1, 24, 16);

// ------------------------------------------------------------------ céu
export type Light = "day" | "golden" | "night" | "space" | "plasma" | "tunnel" | "edge";
export const SKY: Record<Light, [string, string]> = {
  day: ["#2f73cf", "#bcd6f0"], golden: ["#6a4f8c", "#ffcf8a"], night: ["#0b1236", "#2c3f86"], space: ["#02020a", "#0a0820"],
  plasma: ["#3a0a4a", "#ff7a3a"], tunnel: ["#120a30", "#3a1a6a"], edge: ["#03020c", "#1a0a28"],
};
export const skyMat = new THREE.ShaderMaterial({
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

// ------------------------------------------------------------------ portal (buraco de minhoca): espiral girando
export const portalMat = new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false,
  uniforms: { time: { value: 0 }, open: { value: 1 } },
  vertexShader: "varying vec2 vU; void main(){ vU = uv*2.0-1.0; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0);} ",
  fragmentShader: `uniform float time; uniform float open; varying vec2 vU;
    void main(){ float r = length(vU); float a = atan(vU.y, vU.x);
      float s = 0.5 + 0.5*sin(12.0*r - time*7.0 + a*5.0 + 3.0*sin(r*4.0 - time));
      vec3 c = mix(vec3(0.45,0.12,0.95), vec3(0.2,0.95,1.0), s);
      c = mix(c, vec3(1.0,0.75,1.0), smoothstep(0.75,1.0, sin(a*9.0 + time*5.0 + r*20.0)) * 0.4);
      c = mix(vec3(1.6,1.5,1.9), c, smoothstep(0.0, 0.32, r));
      float rim = smoothstep(0.82, 0.97, r) * (1.0 - smoothstep(0.97, 1.0, r));
      c += vec3(1.2,0.8,1.6)*rim;
      float al = (1.0 - smoothstep(0.96, 1.0, r)) * open;
      gl_FragColor = vec4(c*1.3, al);} `,
});

// ------------------------------------------------------------------ a borda do universo observável: parede de fundo de micro-ondas
export const cmbMat = new THREE.ShaderMaterial({
  fog: false, depthWrite: false, transparent: true,
  uniforms: { time: { value: 0 }, vis: { value: 1 } },
  vertexShader: "varying vec2 vU; void main(){ vU = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0);} ",
  fragmentShader: `uniform float time; uniform float vis; varying vec2 vU;
    float n(vec2 p){ return sin(p.x)*sin(p.y); }
    void main(){ vec2 p = vU*26.0;
      float v = n(p) + 0.5*n(p*2.1+vec2(1.3,2.7)) + 0.25*n(p*4.3+vec2(time*0.2,0.5)) + 0.12*n(p*8.7);
      v = v*0.5+0.5;
      vec3 c = mix(vec3(0.15,0.25,0.85), vec3(1.0,0.55,0.15), smoothstep(0.3,0.7,v));
      c = mix(c, vec3(1.0,0.9,0.4), smoothstep(0.78,0.95,v));
      float e = smoothstep(0.0,0.25,vU.x)*smoothstep(1.0,0.75,vU.x)*smoothstep(0.0,0.25,vU.y)*smoothstep(1.0,0.75,vU.y);
      gl_FragColor = vec4(c*0.8, e*vis);} `,
});

// ------------------------------------------------------------------ texturas de efeito
export const bubbleTex = (glyph: string, col: string, px = 200) => canvasTex(256, 256, (g) => {
  g.font = font(px); g.textAlign = "center"; g.textBaseline = "middle";
  g.lineWidth = 20; g.strokeStyle = INK; g.strokeText(glyph, 128, 136); g.fillStyle = col; g.fillText(glyph, 128, 136);
});
export const puffTex = canvasTex(256, 256, (g) => {
  const gr = g.createRadialGradient(128, 128, 10, 128, 128, 124);
  gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(0.6, "rgba(255,255,255,.85)"); gr.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = gr; g.beginPath(); g.arc(128, 128, 124, 0, 7); g.fill();
});
export const dustTex = canvasTex(256, 256, (g) => {
  const gr = g.createRadialGradient(128, 128, 10, 128, 128, 124);
  gr.addColorStop(0, "rgba(150,110,70,1)"); gr.addColorStop(0.6, "rgba(170,130,90,.8)"); gr.addColorStop(1, "rgba(170,130,90,0)");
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
/** espiral de confusão (gira em volta da cabeça) */
export const swirlTex = canvasTex(256, 256, (g) => {
  g.strokeStyle = INK; g.lineWidth = 22; g.beginPath();
  for (let i = 0; i < 120; i++) { const a = i * 0.16, r = 8 + i * 0.95; g.lineTo(128 + Math.cos(a) * r, 128 + Math.sin(a) * r); }
  g.stroke();
  g.strokeStyle = "#b98cff"; g.lineWidth = 11; g.beginPath();
  for (let i = 0; i < 120; i++) { const a = i * 0.16, r = 8 + i * 0.95; g.lineTo(128 + Math.cos(a) * r, 128 + Math.sin(a) * r); }
  g.stroke();
});
/** balão de pensamento com um desenho dentro */
export const thoughtTex = (draw: (g: CanvasRenderingContext2D) => void) => canvasTex(512, 512, (g) => {
  g.fillStyle = "#ffffff"; g.strokeStyle = INK; g.lineWidth = 14;
  const cl = [[256, 210, 150], [150, 200, 90], [362, 200, 90], [200, 120, 90], [320, 120, 90], [256, 300, 90]] as const;
  for (const [x, y, r] of cl) { g.beginPath(); g.arc(x, y, r, 0, 7); g.stroke(); }
  for (const [x, y, r] of cl) { g.beginPath(); g.arc(x, y, r - 6, 0, 7); g.fill(); }
  for (const [x, y, r] of [[130, 400, 34], [90, 460, 20]] as const) { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.stroke(); }
  g.save(); g.translate(256, 210); draw(g); g.restore();
});
export const turtleIcon = (g: CanvasRenderingContext2D, ghost = false) => {
  g.lineWidth = 10; g.strokeStyle = INK;
  g.fillStyle = ghost ? "#9ff0ff" : "#8fae5c"; g.beginPath(); g.arc(118, 18, 34, 0, 7); g.fill(); g.stroke();
  for (const x of [-70, 70]) { g.beginPath(); g.ellipse(x, 62, 22, 30, 0, 0, 7); g.fill(); g.stroke(); }
  g.fillStyle = ghost ? "#c8f8ff" : "#6f8a3c"; g.beginPath(); g.ellipse(0, 20, 110, 76, 0, Math.PI, 0); g.closePath(); g.fill(); g.stroke();
  g.fillStyle = INK; g.beginPath(); g.arc(128, 8, 7, 0, 7); g.fill();
  g.fillStyle = "#f6f3ea"; g.beginPath(); g.moveTo(112, 46); g.lineTo(136, 46); g.lineTo(124, 84); g.closePath(); g.fill();
};
export const catIcon = (g: CanvasRenderingContext2D) => {
  g.lineWidth = 10; g.strokeStyle = INK; g.fillStyle = "#f08a3a";
  g.beginPath(); g.arc(0, 10, 80, 0, 7); g.fill(); g.stroke();
  for (const s of [-1, 1]) { g.beginPath(); g.moveTo(s * 70, -30); g.lineTo(s * 62, -100); g.lineTo(s * 18, -66); g.closePath(); g.fill(); g.stroke(); }
  g.fillStyle = INK; for (const s of [-1, 1]) { g.beginPath(); g.ellipse(s * 30, 0, 10, 16, 0, 0, 7); g.fill(); }
  g.lineWidth = 6; for (const s of [-1, 1]) for (const k of [-1, 1]) { g.beginPath(); g.moveTo(s * 40, 34 + k * 8); g.lineTo(s * 110, 30 + k * 18); g.stroke(); }
  g.font = font(120); g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = "#ffd23a"; g.lineWidth = 12; g.strokeText("?", 120, -80); g.fillText("?", 120, -80);
};
/** balão do javali: um fantasminha (a alma) */
export const soulIcon = (g: CanvasRenderingContext2D) => {
  g.lineWidth = 12; g.strokeStyle = INK; g.fillStyle = "#eaf8ff";
  g.beginPath(); g.moveTo(-70, 90); g.lineTo(-70, -10); g.arc(0, -10, 70, Math.PI, 0); g.lineTo(70, 90);
  for (let i = 0; i < 4; i++) g.quadraticCurveTo(70 - 17.5 - i * 35, 60, 70 - 35 - i * 35, 90);
  g.closePath(); g.fill(); g.stroke();
  g.fillStyle = INK; for (const s of [-1, 1]) { g.beginPath(); g.ellipse(s * 26, -14, 11, 18, 0, 0, 7); g.fill(); }
  g.beginPath(); g.ellipse(0, 30, 14, 18, 0, 0, 7); g.fill();
};
export const equationTex = (s: string, col: string) => canvasTex(512, 160, (g) => {
  g.font = font(110); g.textAlign = "center"; g.textBaseline = "middle";
  g.lineWidth = 16; g.strokeStyle = INK; g.strokeText(s, 256, 84); g.fillStyle = col; g.fillText(s, 256, 84);
});
export const galaxyTex = (a: string, b: string) => canvasTex(256, 256, (g) => {
  g.translate(128, 128);
  const gr = g.createRadialGradient(0, 0, 0, 0, 0, 40); gr.addColorStop(0, "rgba(255,250,230,1)"); gr.addColorStop(1, "rgba(255,250,230,0)");
  for (let arm = 0; arm < 2; arm++) for (let i = 0; i < 260; i++) {
    const u = i / 260, ang = arm * Math.PI + u * 7, r = 8 + u * 112;
    g.fillStyle = i % 2 ? a : b; g.globalAlpha = (1 - u) * 0.5;
    g.beginPath(); g.arc(Math.cos(ang) * r + Math.sin(i) * 6, Math.sin(ang) * r * 0.55 + Math.cos(i * 1.7) * 6, 7 - u * 4, 0, 7); g.fill();
  }
  g.globalAlpha = 1; g.fillStyle = gr; g.beginPath(); g.arc(0, 0, 40, 0, 7); g.fill();
});
/** cronômetro do rato: 15d 04h 57m 23s, revelado aos poucos */
export const timerTex = (n: number) => canvasTex(512, 200, (g) => {
  g.fillStyle = "#1d1a24"; g.fillRect(0, 0, 512, 200);
  g.fillStyle = "#0b1a10"; g.fillRect(16, 16, 480, 168);
  const parts = ["15d", "04h", "57m", "23s"];
  g.font = "bold 84px monospace"; g.textAlign = "center"; g.textBaseline = "middle";
  parts.forEach((p, i) => { g.fillStyle = i < n ? "#4dff7a" : "rgba(77,255,122,.12)"; g.fillText(i < n ? p : "88" + p[2], 76 + i * 120, 104); });
});
export const markTex = (ok: boolean) => canvasTex(512, 512, (g) => {
  g.lineCap = "round"; g.lineJoin = "round";
  const path = () => { g.beginPath(); if (ok) { g.moveTo(90, 270); g.lineTo(210, 400); g.lineTo(430, 120); } else { g.moveTo(110, 110); g.lineTo(402, 402); g.moveTo(402, 110); g.lineTo(110, 402); } };
  path(); g.lineWidth = 120; g.strokeStyle = INK; g.stroke();
  path(); g.lineWidth = 80; g.strokeStyle = ok ? "#3ccb4a" : "#ee2b2b"; g.stroke();
});
export const zzzTex = bubbleTex("z", "#ffffff", 170);

// ------------------------------------------------------------------ globo (continentes pintados à mão)
const LANDS: [number, number][][] = [
  [[-80, 10], [-75, 11], [-62, 10], [-50, 0], [-35, -7], [-40, -22], [-48, -28], [-58, -38], [-65, -55], [-72, -50], [-72, -30], [-70, -18], [-80, -5]],
  [[-165, 65], [-140, 70], [-95, 72], [-75, 62], [-60, 50], [-80, 25], [-97, 17], [-85, 10], [-105, 22], [-118, 33], [-125, 48], [-150, 60]],
  [[-17, 15], [-10, 32], [10, 37], [32, 31], [43, 12], [51, 11], [40, -15], [32, -28], [20, -35], [12, -18], [8, 4], [-8, 5]],
  [[-10, 36], [-8, 44], [0, 50], [10, 58], [25, 70], [60, 70], [100, 77], [140, 72], [170, 66], [160, 55], [140, 45], [122, 30], [110, 20], [105, 10], [95, 15], [80, 8], [72, 20], [58, 25], [48, 30], [35, 35], [25, 38], [10, 44], [0, 40]],
  [[113, -22], [122, -17], [135, -12], [145, -15], [153, -28], [147, -38], [135, -34], [115, -34]],
  [[-50, 60], [-30, 70], [-20, 80], [-45, 82], [-60, 75]],
];
export const earthTex = canvasTex(1024, 512, (g) => {
  g.fillStyle = "#3b7fd6"; g.fillRect(0, 0, 1024, 512);
  const P = (lon: number, lat: number): [number, number] => [((lon + 180) / 360) * 1024, ((90 - lat) / 180) * 512];
  g.lineJoin = "round";
  for (const poly of LANDS) {
    g.beginPath(); poly.forEach(([lo, la], i) => { const [x, y] = P(lo, la); if (i) g.lineTo(x, y); else g.moveTo(x, y); }); g.closePath();
    g.fillStyle = "#5fae4a"; g.fill(); g.lineWidth = 6; g.strokeStyle = "#2f6a2a"; g.stroke();
  }
  g.fillStyle = "#f4f8ff"; g.fillRect(0, 470, 1024, 42); g.fillRect(0, 0, 1024, 18);
  g.fillStyle = "rgba(255,255,255,.75)";
  for (let i = 0; i < 26; i++) { const x = (i * 137) % 1024, y = 60 + ((i * 89) % 380); g.beginPath(); g.ellipse(x, y, 40, 9, 0, 0, 7); g.fill(); }
});
/** ponto no globo (raio r) a partir de longitude/latitude, no espaço do próprio globo */
export const lonLat = (lon: number, lat: number, r: number) => {
  const phi = ((lon + 180) / 360) * Math.PI * 2, la = (lat * Math.PI) / 180;
  return V(-Math.cos(phi) * Math.cos(la) * r, Math.sin(la) * r, Math.sin(phi) * Math.cos(la) * r);
};

// ------------------------------------------------------------------ peças
export const coffeeJar = () => {
  const g = new THREE.Group();
  const glass = new THREE.MeshBasicMaterial({ color: "#d8eef8", transparent: true, opacity: 0.45, depthWrite: false });
  g.add(mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.2, 20), glass, V(0, 0.1, 0), { noink: true }));
  g.add(mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.2, 20, 1, true), toon("#cfe6ef"), V(0, 0.1, 0)));
  const lid = new THREE.Group(); lid.position.set(0, 0.2, 0); g.add(lid);
  lid.add(mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.035, 20), toon("#c0392b"), V(0, 0.017, 0), { cast: true }));
  g.add(mesh(new THREE.PlaneGeometry(0.1, 0.07), unlit(canvasTex(128, 96, (c) => { c.fillStyle = "#6b3e22"; c.fillRect(0, 0, 128, 96); c.fillStyle = "#f2d6a0"; c.beginPath(); c.ellipse(64, 48, 30, 20, 0.4, 0, 7); c.fill(); c.strokeStyle = "#6b3e22"; c.lineWidth = 6; c.beginPath(); c.moveTo(44, 60); c.quadraticCurveTo(64, 40, 84, 36); c.stroke(); })), V(0, 0.1, 0.077), { noink: true }));
  // um restinho de pó no fundo
  const dust = mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.008, 20), toon("#5a3420"), V(0, 0.01, 0)); g.add(dust);
  return { g, lid };
};
export const coffeeMaker = () => {
  const g = new THREE.Group();
  g.add(mesh(box(0.26, 0.36, 0.24), toon("#2a2730"), V(0, 0.18, -0.02), { cast: true }));
  g.add(mesh(box(0.26, 0.05, 0.3), toon("#2a2730"), V(0, 0.36, 0.01), { cast: true }));
  g.add(mesh(new THREE.CylinderGeometry(0.08, 0.07, 0.13, 18), new THREE.MeshBasicMaterial({ color: "#d8eef8", transparent: true, opacity: 0.5 }), V(0, 0.09, 0.08), { noink: true }));
  g.add(mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.02, 18), toon("#4a4650"), V(0, 0.01, 0.08)));
  return g;
};
export const cup = (col: string) => {
  const g = new THREE.Group();
  g.add(mesh(new THREE.CylinderGeometry(0.035, 0.028, 0.06, 16), toon(col), V(0, 0.03, 0), { cast: true }));
  g.add(mesh(new THREE.CylinderGeometry(0.031, 0.031, 0.004, 16), toon("#4a2414"), V(0, 0.056, 0)));
  const h = mesh(new THREE.TorusGeometry(0.016, 0.005, 6, 12), toon(col), V(0.038, 0.03, 0)); g.add(h);
  return g;
};
export const coffeePot = () => {
  const g = new THREE.Group();
  g.add(mesh(new THREE.CylinderGeometry(0.06, 0.09, 0.16, 18), new THREE.MeshBasicMaterial({ color: "#d8eef8", transparent: true, opacity: 0.55 }), V(0, 0.08, 0), { noink: true }));
  g.add(mesh(new THREE.CylinderGeometry(0.055, 0.085, 0.1, 18), toon("#3a1c10"), V(0, 0.05, 0)));
  g.add(mesh(new THREE.CylinderGeometry(0.065, 0.065, 0.025, 18), toon("#2a2730"), V(0, 0.17, 0), { cast: true }));
  g.add(mesh(new THREE.TorusGeometry(0.05, 0.012, 6, 12, Math.PI), toon("#2a2730"), V(0.09, 0.09, 0)).rotateZ(-Math.PI / 2));
  return g;
};
export const spoon = () => {
  const g = new THREE.Group(); const m = toon("#c8ccd4");
  g.add(mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.3, 8), m, V(0, -0.1, 0), { cast: true }));
  const b = mesh(SPH, m, V(0, -0.28, 0.01), { cast: true }); b.scale.set(0.045, 0.065, 0.02); g.add(b);
  return g;
};
export const broom = () => {
  const g = new THREE.Group(); const m = toon("#9aa0aa");
  g.add(mesh(new THREE.CylinderGeometry(0.014, 0.014, 1.3, 8), m, V(0, -0.35, 0), { cast: true }));
  g.add(mesh(box(0.26, 0.06, 0.06), toon("#6f7680"), V(0, -1.0, 0), { cast: true }));
  for (let i = 0; i < 9; i++) g.add(mesh(box(0.012, 0.16, 0.012), toon("#b8bec8"), V(-0.12 + i * 0.03, -1.1, 0)));
  return g;
};
export const lantern = () => {
  const g = new THREE.Group();
  g.add(mesh(new THREE.TorusGeometry(0.04, 0.006, 6, 12, Math.PI), toon("#2a2730"), V(0, 0.0, 0)));
  g.add(mesh(box(0.1, 0.02, 0.1), toon("#2a2730"), V(0, -0.04, 0), { cast: true }));
  g.add(mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.1, 12), glowMat("#ffd27a", 2.4), V(0, -0.1, 0), { noink: true }));
  g.add(mesh(box(0.1, 0.02, 0.1), toon("#2a2730"), V(0, -0.16, 0), { cast: true }));
  return g;
};
export const movingBox = () => {
  const g = new THREE.Group();
  g.add(mesh(box(0.6, 0.45, 0.45), toon("#c99a64"), V(0, 0.225, 0), { cast: true }));
  g.add(mesh(box(0.61, 0.02, 0.1), toon("#e8d8b0"), V(0, 0.45, 0)));
  for (const s of [-1, 1]) { const f = mesh(box(0.6, 0.012, 0.22), toon("#b8875a"), V(0, 0.47, s * 0.2)); f.rotation.x = s * 0.6; g.add(f); }
  return g;
};
export const b12 = () => {
  const g = new THREE.Group();
  g.add(mesh(new THREE.CylinderGeometry(0.04, 0.045, 0.14, 16), new THREE.MeshBasicMaterial({ color: new THREE.Color("#ff2a4a").multiplyScalar(1.6) }), V(0, 0.07, 0), { noink: true }));
  g.add(mesh(new THREE.CylinderGeometry(0.046, 0.046, 0.14, 16, 1, true), toon("#ffd6de"), V(0, 0.07, 0)));
  g.add(mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.04, 12), toon("#f4efe6"), V(0, 0.16, 0), { cast: true }));
  return g;
};
export const blender = () => {
  const g = new THREE.Group();
  g.add(mesh(box(0.24, 0.16, 0.22), toon("#e0322c"), V(0, 0.08, 0), { cast: true }));
  g.add(mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.01, 16).rotateX(Math.PI / 2), toon("#f4efe6"), V(0, 0.08, 0.112)));
  const jar = new THREE.Group(); jar.position.set(0, 0.16, 0); g.add(jar);
  jar.add(mesh(new THREE.CylinderGeometry(0.11, 0.08, 0.32, 20, 1, true), new THREE.MeshBasicMaterial({ color: "#d8eef8", transparent: true, opacity: 0.4, side: THREE.DoubleSide, depthWrite: false }), V(0, 0.16, 0), { noink: true }));
  jar.add(mesh(new THREE.TorusGeometry(0.11, 0.01, 6, 24).rotateX(Math.PI / 2), toon("#cfe6ef"), V(0, 0.32, 0)));
  jar.add(mesh(new THREE.TorusGeometry(0.08, 0.01, 6, 24).rotateX(Math.PI / 2), toon("#cfe6ef"), V(0, 0.0, 0)));
  jar.add(mesh(new THREE.CylinderGeometry(0.115, 0.115, 0.03, 20), toon("#2a2730"), V(0, 0.335, 0), { cast: true }));
  const mush = mesh(new THREE.CylinderGeometry(0.1, 0.075, 0.2, 20), new THREE.MeshToonMaterial({ color: "#d8a060", gradientMap: (toon("#fff") as THREE.MeshToonMaterial).gradientMap }), V(0, 0.11, 0), { noink: true }); mush.visible = false; jar.add(mush);
  const bl = new THREE.Group(); bl.position.y = 0.03; jar.add(bl);
  for (let i = 0; i < 4; i++) { const b = mesh(box(0.11, 0.006, 0.02), toon("#c8ccd4"), V(0, 0, 0)); b.rotation.y = i * Math.PI / 2; b.position.set(Math.cos(i * Math.PI / 2) * 0.05, 0, -Math.sin(i * Math.PI / 2) * 0.05); bl.add(b); }
  return { g, jar, mush, blades: bl };
};
export const miojo = () => {
  const g = new THREE.Group();
  const tex = canvasTex(128, 128, (c) => { c.fillStyle = "#f2c86a"; c.fillRect(0, 0, 128, 128); c.strokeStyle = "#c89a3a"; c.lineWidth = 5; for (let j = 0; j < 9; j++) { c.beginPath(); for (let x = 0; x <= 128; x += 8) c.lineTo(x, j * 15 + Math.sin(x * 0.25 + j) * 5); c.stroke(); } });
  const m = new THREE.MeshToonMaterial({ map: tex, gradientMap: (toon("#fff") as THREE.MeshToonMaterial).gradientMap });
  g.add(mesh(box(0.14, 0.04, 0.14), m, V(0, 0, 0), { cast: true }));
  return g;
};
export const sausage = () => {
  const g = new THREE.Group();
  const s = mesh(new THREE.CapsuleGeometry(0.025, 0.12, 6, 12), toon("#e0785a"), V(0, 0, 0), { cast: true }); s.rotation.z = Math.PI / 2; g.add(s);
  return g;
};
export const sardine = () => {
  const g = new THREE.Group();
  const b = mesh(SPH, toon("#9ab0c8"), V(0, 0, 0), { cast: true }); b.scale.set(0.03, 0.035, 0.09); g.add(b);
  const back = mesh(SPH, toon("#3a5a8a"), V(0, 0.012, 0)); back.scale.set(0.022, 0.026, 0.085); g.add(back);
  const tail = mesh(new THREE.ConeGeometry(0.035, 0.05, 4), toon("#9ab0c8"), V(0, 0, -0.1)); tail.rotation.x = Math.PI / 2; g.add(tail);
  const eye = mesh(SPH, toon(INK), V(0.022, 0.01, 0.06)); eye.scale.setScalar(0.007); g.add(eye);
  return g;
};
export const pine = (s = 1, snow = false) => {
  const g = new THREE.Group();
  g.add(mesh(new THREE.CylinderGeometry(0.08 * s, 0.11 * s, 0.6 * s, 8), toon("#6a4a32"), V(0, 0.3 * s, 0), { cast: true }));
  for (let i = 0; i < 3; i++) {
    g.add(mesh(new THREE.ConeGeometry((0.75 - i * 0.18) * s, 0.9 * s, 10), toon(i % 2 ? "#2f6a3c" : "#3a7d45"), V(0, (0.75 + i * 0.5) * s, 0), { cast: true }));
    if (snow) g.add(mesh(new THREE.ConeGeometry((0.42 - i * 0.1) * s, 0.36 * s, 10), toon("#f4f8ff"), V(0, (1.04 + i * 0.5) * s, 0)));
  }
  return g;
};
export const tree = (s = 1) => {
  const g = new THREE.Group();
  g.add(mesh(new THREE.CylinderGeometry(0.12 * s, 0.16 * s, 1.4 * s, 10), toon("#8a6238"), V(0, 0.7 * s, 0), { cast: true }));
  for (let k = 0; k < 4; k++) g.add(mesh(new THREE.SphereGeometry(0.7 * s, 14, 10), toon(k % 2 ? "#3f8f45" : "#57a84a"), V(Math.cos(k * 1.7) * 0.4 * s, (1.6 + (k % 2) * 0.4) * s, Math.sin(k * 1.7) * 0.3 * s), { cast: true }));
  return g;
};
export const bush = (s = 1, col = "#4f9a48") => {
  const g = new THREE.Group();
  for (let k = 0; k < 3; k++) g.add(mesh(new THREE.SphereGeometry(0.35 * s, 12, 9), toon(k % 2 ? col : "#3f8a40"), V((k - 1) * 0.3 * s, 0.25 * s, (k % 2) * 0.1 * s), { cast: true }));
  return g;
};
export const clockFace = canvasTex(256, 256, (g) => {
  g.fillStyle = "#fff8e8"; g.beginPath(); g.arc(128, 128, 120, 0, 7); g.fill();
  g.lineWidth = 14; g.strokeStyle = INK; g.stroke();
  g.fillStyle = INK; for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; g.beginPath(); g.arc(128 + Math.cos(a) * 96, 128 + Math.sin(a) * 96, i % 3 ? 5 : 9, 0, 7); g.fill(); }
});
export const clock = () => {
  const g = new THREE.Group();
  g.add(mesh(new THREE.CircleGeometry(0.5, 32), unlit(clockFace, true), V(0, 0, 0), { noink: true }));
  const h = new THREE.Group(), m = new THREE.Group();
  h.add(mesh(box(0.05, 0.25, 0.01), new THREE.MeshBasicMaterial({ color: INK }), V(0, 0.11, 0.01), { noink: true }));
  m.add(mesh(box(0.035, 0.38, 0.01), new THREE.MeshBasicMaterial({ color: "#c0392b" }), V(0, 0.17, 0.02), { noink: true }));
  g.add(h, m);
  return { g, h, m };
};
export type Boom = { g: THREE.Group; core: THREE.Mesh; ring: THREE.Mesh; frags: { m: THREE.Mesh; v: THREE.Vector3; w: THREE.Vector3 }[] };
const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
const eo = (x: number) => 1 - (1 - clamp01(x)) ** 3;
export const boom = (col: string, core = "#ffd27a"): Boom => {
  const g = new THREE.Group();
  const c = mesh(new THREE.SphereGeometry(1, 24, 16), new THREE.MeshBasicMaterial({ color: new THREE.Color(core).multiplyScalar(2.4), transparent: true }), V(0, 0, 0), { noink: true });
  const ring = mesh(new THREE.TorusGeometry(1, 0.06, 8, 48), new THREE.MeshBasicMaterial({ color: new THREE.Color("#ff8a3a").multiplyScalar(2.0), transparent: true }), V(0, 0, 0), { noink: true });
  ring.rotation.x = Math.PI / 2 - 0.4;
  g.add(c, ring);
  const frags: Boom["frags"] = [];
  for (let i = 0; i < 16; i++) {
    const m = mesh(new THREE.DodecahedronGeometry(0.12 + (i % 3) * 0.05), toon(i % 3 ? col : "#3a2a2a"), V(0, 0, 0), { cast: false });
    const a = i * 2.399, b = Math.acos(1 - 2 * ((i + 0.5) / 16));
    frags.push({ m, v: V(Math.sin(b) * Math.cos(a), Math.cos(b), Math.sin(b) * Math.sin(a)).multiplyScalar(1.2 + (i % 4) * 0.3), w: V(3 + (i % 3), 2, 4 - (i % 2)) });
    g.add(m);
  }
  g.visible = false;
  return { g, core: c, ring, frags };
};
export const setBoom = (b: Boom, u: number, r: number, frags = true) => {
  b.g.visible = u > 0 && u < 2.4;
  if (!b.g.visible) return;
  const k = eo(u / 0.5);
  b.core.scale.setScalar(Math.max(0.01, r * (0.3 + 1.2 * k)));
  (b.core.material as THREE.MeshBasicMaterial).opacity = 1 - clamp01((u - 0.25) / 0.9);
  b.ring.scale.setScalar(r * (0.5 + 2.2 * eo(u / 1.2)));
  (b.ring.material as THREE.MeshBasicMaterial).opacity = 1 - clamp01(u / 1.4);
  b.frags.forEach((fg) => { fg.m.visible = frags; fg.m.position.copy(fg.v).multiplyScalar(r * (0.3 + u * 1.8)); fg.m.rotation.set(fg.w.x * u, fg.w.y * u, fg.w.z * u); fg.m.scale.setScalar(r * 0.9); });
};
export { NOINK };
