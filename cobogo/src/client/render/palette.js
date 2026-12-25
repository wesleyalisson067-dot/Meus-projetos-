// Cores e texturas procedurais: azulejos, calçada, cobogó.
import * as THREE from 'three';
import { rng } from '../../shared/player.js';

export const C = {
  concrete: '#efe5d2', shade: '#cdbfa6', ink: '#14213a', blue: '#1b55b5', blueDeep: '#123a80', blueSoft: '#8fb6e6',
  coral: '#ee5a35', coralDeep: '#a93519', coralSoft: '#f6b196', yellow: '#f5b52e', green: '#3f8a57', sea: '#1c8c9b', sand: '#e4cfa6',
};

function canvas(w, h, draw, { repeat, aniso = 8 } = {}) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = aniso;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...repeat); }
  return t;
}

/** Um azulejo quadrado com quartos de círculo, girado em k*90 graus. */
function tile(g, x, y, s, k, main, soft, bg) {
  g.save();
  g.translate(x + s / 2, y + s / 2); g.rotate((k * Math.PI) / 2); g.translate(-s / 2, -s / 2);
  g.fillStyle = bg; g.fillRect(0, 0, s, s);
  g.fillStyle = main; g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, s * 0.82, 0, Math.PI / 2); g.fill();
  g.fillStyle = bg; g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, s * 0.52, 0, Math.PI / 2); g.fill();
  g.fillStyle = soft; g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, s * 0.3, 0, Math.PI / 2); g.fill();
  g.restore();
}

export function tiles(cols, rows, main, soft, bg, seed, edge) {
  const s = 128;
  return canvas(cols * s, rows * s, (g, w, h) => {
    const r = rng(seed);
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) tile(g, i * s, j * s, s, Math.floor(r() * 4), main, soft, bg);
    g.strokeStyle = 'rgba(20,33,58,.22)'; g.lineWidth = 3;
    for (let i = 0; i <= cols; i++) { g.beginPath(); g.moveTo(i * s, 0); g.lineTo(i * s, h); g.stroke(); }
    for (let j = 0; j <= rows; j++) { g.beginPath(); g.moveTo(0, j * s); g.lineTo(w, j * s); g.stroke(); }
    if (edge) { g.strokeStyle = edge; g.lineWidth = 26; g.strokeRect(0, 0, w, h); }
  });
}

/** Rampa: faixas que apontam para o lado que sobe (+u). */
export function chevrons(main, bg, edge) {
  return canvas(512, 512, (g, w, h) => {
    g.fillStyle = bg; g.fillRect(0, 0, w, h);
    g.fillStyle = main;
    for (let x = -128; x < w; x += 128) {
      g.beginPath(); g.moveTo(x, 0); g.lineTo(x + 58, 0); g.lineTo(x + 58 + 110, h / 2); g.lineTo(x + 58, h);
      g.lineTo(x, h); g.lineTo(x + 110, h / 2); g.fill();
    }
    g.strokeStyle = edge; g.lineWidth = 26; g.strokeRect(0, 0, w, h);
  });
}

export function cobogo() {
  return canvas(1024, 384, (g, w, h) => {
    g.fillStyle = C.concrete; g.fillRect(0, 0, w, h);
    const s = 64;
    for (let y = 0; y < h; y += s) for (let x = 0; x < w; x += s) {
      const o = (x / s + y / s) % 2;
      g.fillStyle = '#7d6c55'; g.beginPath(); g.ellipse(x + s / 2, y + s / 2, o ? 26 : 14, o ? 14 : 26, 0, 0, 7); g.fill();
      g.fillStyle = '#43382b'; g.beginPath(); g.ellipse(x + s / 2 + 2, y + s / 2 + 4, o ? 23 : 11, o ? 11 : 23, 0, 0, 7); g.fill();
    }
  });
}

/** Piso da arena: placas de concreto com manchas orgânicas e juntas na grade de construção. */
export function floor(cells) {
  return canvas(2048, 2048, (g, w) => {
    g.fillStyle = '#eadfc9'; g.fillRect(0, 0, w, w);
    const r = rng(41), blob = (x, y, s, col) => {
      g.fillStyle = col; g.beginPath();
      const n = 7, p = [];
      for (let i = 0; i < n; i++) { const a = (i / n) * 6.283, d = s * (0.6 + r() * 0.7); p.push([x + Math.cos(a) * d, y + Math.sin(a) * d]); }
      for (let i = 0; i < n; i++) {
        const a = p[i], b = p[(i + 1) % n], mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2;
        if (i === 0) { const z = p[n - 1]; g.moveTo((z[0] + a[0]) / 2, (z[1] + a[1]) / 2); }
        g.quadraticCurveTo(a[0], a[1], mx, my);
      }
      g.fill();
    };
    // Simetria de 180 graus: nenhum lado do mapa é diferente do outro
    for (const [x, y, s, c] of [[430, 520, 330, '#dcc79c'], [1560, 330, 260, '#a9c6da'], [300, 1130, 210, '#e9b99c'], [940, 260, 190, '#e6c574'], [1030, 1030, 420, '#dccfb4']]) {
      g.save(); const seedPos = [x, y, s];
      blob(...seedPos, c); g.restore();
    }
    const half = g.getImageData(0, 0, w, w / 2), tmp = document.createElement('canvas');
    tmp.width = w; tmp.height = w / 2; tmp.getContext('2d').putImageData(half, 0, 0);
    g.save(); g.translate(w, w); g.rotate(Math.PI); g.drawImage(tmp, 0, 0); g.restore();
    const s = w / cells;
    g.strokeStyle = 'rgba(70,58,40,.34)'; g.lineWidth = 2.5;
    for (let i = 0; i <= cells; i++) { g.beginPath(); g.moveTo(i * s, 0); g.lineTo(i * s, w); g.moveTo(0, i * s); g.lineTo(w, i * s); g.stroke(); }
    for (let i = 0; i < 9000; i++) { g.fillStyle = `rgba(80,64,40,${r() * 0.07})`; g.fillRect(r() * w, r() * w, 3, 3); }
  }, { aniso: 16 });
}

/** Calçada em ondas, em pedra clara e escura. */
export function waves() {
  return canvas(512, 512, (g, w, h) => {
    g.fillStyle = '#f3ead8'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#2b3548';
    for (let k = -1; k < 3; k++) {
      const y = k * 256;
      g.beginPath();
      for (let x = 0; x <= w; x += 8) g.lineTo(x, y + 64 + Math.sin((x / w) * Math.PI * 2) * 70);
      for (let x = w; x >= 0; x -= 8) g.lineTo(x, y + 192 + Math.sin((x / w) * Math.PI * 2) * 70);
      g.fill();
    }
    g.fillStyle = 'rgba(255,255,255,.08)';
    for (let i = 0; i < 1500; i++) g.fillRect(Math.random() * w, Math.random() * h, 5, 5);
  }, { repeat: [1, 1] });
}
