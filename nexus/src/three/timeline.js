/*
 * Roteiro cinematográfico do NEXUS.
 * Tudo aqui é função do progresso p ∈ [0,1] do scroll — não existe relógio,
 * não existe autoplay. Mesmo p ⇒ mesma imagem, rolando para cima ou para baixo.
 */

export const SCENES = [
  { id: '01', name: 'THE AWAKENING', start: 0.0, end: 0.14 },
  { id: '02', name: 'THE REVELATION', start: 0.14, end: 0.28 },
  { id: '03', name: 'THE DESIGN', start: 0.28, end: 0.48 },
  { id: '04', name: 'THE POWER', start: 0.48, end: 0.64 },
  { id: '05', name: 'THE MACHINE', start: 0.64, end: 0.84 },
  { id: '06', name: 'THE FUTURE', start: 0.84, end: 1.0 },
];

export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const range = (p, a, b) => clamp((p - a) / (b - a));
export const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

/*
 * Câmera: [p, posição, alvo, fov]. Interpolação Catmull-Rom entre os pontos:
 * velocidade contínua, sem trancos entre as cenas.
 * Carro: frente em +z, centro na origem.
 */
const CAM = [
  // 01 — AWAKENING: escuro, close no farol dianteiro direito (3/4 frontal)
  [0.0, [1.45, 0.5, 2.95], [0.62, 0.5, 1.95], 22],
  [0.07, [1.5, 0.52, 3.2], [0.55, 0.48, 1.9], 24],
  [0.13, [1.1, 0.56, 4.0], [0.3, 0.46, 1.5], 28],
  // 02 — REVELATION: a câmera recua e revela a dianteira inteira
  [0.21, [0.35, 0.62, 5.8], [0.0, 0.5, 0.4], 32],
  [0.27, [1.6, 0.68, 6.6], [0.0, 0.52, 0.0], 32],
  // 03 — DESIGN: travelling baixo pela lateral, da frente para trás
  [0.33, [3.4, 0.58, 3.6], [0.7, 0.45, 1.1], 34],
  [0.4, [3.5, 0.5, 0.4], [0.7, 0.45, -0.1], 34],
  [0.46, [3.1, 0.6, -2.6], [0.5, 0.48, -1.1], 33],
  // 04 — POWER: detalhes — roda/freio traseiro e tampa do motor
  [0.52, [1.95, 0.46, -0.75], [0.82, 0.38, -1.38], 30],
  [0.57, [2.1, 1.35, -3.3], [0.3, 0.75, -1.5], 32],
  [0.62, [0.4, 2.3, -4.6], [0.0, 0.75, -1.1], 32],
  // 05 — MACHINE: câmera fixa em 3/4 elevado; o carro gira 360°
  [0.67, [4.6, 1.9, 5.0], [0, 0.5, 0], 31],
  [0.75, [4.5, 1.85, 4.9], [0, 0.5, 0], 31],
  [0.83, [4.4, 1.8, 4.8], [0, 0.5, 0], 31],
  // 06 — FUTURE: plano baixo e largo, lente longa
  [0.91, [5.2, 0.75, 6.2], [0, 0.55, 0], 26],
  [1.0, [6.4, 0.7, 7.6], [0, 0.6, 0], 23],
];

function cr(a, b, c, d, t) {
  const t2 = t * t;
  const t3 = t2 * t;
  return 0.5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (-a + 3 * b - 3 * c + d) * t3);
}

export function cameraAt(p) {
  const n = CAM.length;
  let i = 0;
  while (i < n - 2 && p > CAM[i + 1][0]) i++;
  const k0 = CAM[Math.max(0, i - 1)];
  const k1 = CAM[i];
  const k2 = CAM[i + 1];
  const k3 = CAM[Math.min(n - 1, i + 2)];
  const t = clamp((p - k1[0]) / (k2[0] - k1[0]));
  const v = (idx, j) => cr(k0[idx][j], k1[idx][j], k2[idx][j], k3[idx][j], t);
  return {
    pos: [v(1, 0), v(1, 1), v(1, 2)],
    target: [v(2, 0), v(2, 1), v(2, 2)],
    fov: cr(k0[3], k1[3], k2[3], k3[3], t),
  };
}

/** Trilha de valores com interpolação suave entre chaves [p, valor]. */
function track(keys) {
  return (p) => {
    if (p <= keys[0][0]) return keys[0][1];
    for (let i = 0; i < keys.length - 1; i++) {
      const [a, va] = keys[i];
      const [b, vb] = keys[i + 1];
      if (p <= b) {
        const t = (p - a) / (b - a);
        return va + (vb - va) * t * t * (3 - 2 * t);
      }
    }
    return keys[keys.length - 1][1];
  };
}

// Iluminação por cena
export const LIGHT = {
  exposure: track([[0, 0.55], [0.1, 0.85], [0.22, 1.0], [0.5, 0.95], [0.6, 0.9], [0.7, 1.05], [1, 1.0]]),
  env: track([[0, 0.0], [0.06, 0.04], [0.14, 0.25], [0.24, 0.85], [0.47, 1.0], [0.52, 0.55], [0.62, 0.6], [0.7, 1.0], [0.84, 1.0], [0.92, 0.65], [1, 0.55]]),
  redFront: track([[0, 0], [0.03, 1.5], [0.08, 7], [0.14, 9], [0.24, 5], [0.3, 1.5], [0.84, 1.5], [0.92, 6], [1, 8]]),
  headlights: track([[0, 0], [0.055, 0], [0.08, 3.2], [0.12, 2.6], [0.3, 2.4], [1, 2.4]]),
  tail: track([[0, 0], [0.4, 0.6], [0.5, 3.2], [0.56, 2.2], [0.64, 2.2], [0.7, 4], [1, 4]]),
  accent: track([[0, 0], [0.18, 0], [0.3, 4], [1, 4]]),
  key: track([[0, 0], [0.14, 0], [0.24, 40], [0.48, 50], [0.52, 18], [0.62, 22], [0.7, 50], [0.84, 50], [0.92, 25], [1, 20]]),
  rim: track([[0, 0], [0.12, 0], [0.24, 14], [0.48, 14], [0.52, 40], [0.62, 36], [0.7, 18], [0.84, 22], [0.92, 45], [1, 50]]),
  hemi: track([[0, 0], [0.2, 0.05], [0.5, 0.12], [1, 0.08]]),
  bloom: track([[0, 0.5], [0.085, 1.1], [0.2, 0.9], [0.5, 0.85], [0.9, 1.1], [1, 1.2]]),
  ring: track([[0, 0], [0.64, 0], [0.7, 3.5], [0.84, 3.5], [0.9, 5], [1, 6]]),
  pool: track([[0, 0], [0.05, 0.12], [0.14, 0.18], [0.26, 0.06], [0.64, 0.05], [0.72, 0.18], [0.9, 0.3], [1, 0.35]]),
  glow: track([[0, 0], [0.06, 0.25], [0.14, 0.12], [0.3, 0.05], [0.84, 0.12], [0.92, 0.45], [1, 0.55]]),
  beam: track([[0, 0], [0.86, 0], [0.95, 1], [1, 1]]),
  dust: track([[0, 0.0], [0.1, 0.5], [0.3, 0.35], [0.8, 0.45], [1, 0.9]]),
};

/** Rotação do carro: 360° completos na cena THE MACHINE. */
export const carRotation = (p) => easeInOut(range(p, 0.665, 0.835)) * Math.PI * 2;
/** Rodas giram conforme a câmera percorre a lateral (sensação de movimento). */
export const wheelSpin = (p) => p * Math.PI * 14;
