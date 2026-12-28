// Troncos colossais: o colisor de física é mais fino que a casca visível (para dar para encostar e subir as
// escadas), então a câmera precisa do raio de verdade para não entrar na madeira. lugar_elfos registra, camera.js usa.
export const TRONCOS = new Map(); // chave 'x|z' -> {x,z,y0,h,r}
export const registrarTronco = (x, y0, z, r, h) => TRONCOS.set((x | 0) + '|' + (z | 0), { x, y0, z, r, h });
// raio visível na altura y (mesma conta do tubo em lugar_elfos.gigante, mais a folga das saliências)
export function raioTronco(T, y) {
  const t = Math.min(1, Math.max(0, (y - T.y0 + 1) / (T.h * .92 + 1)));
  return T.r * (1.05 - .62 * t) * (1 + .29 * Math.max(0, .12 - t) / .12) * 1.07 + .15;
}
// câmera indo de o (pivô) para trás na direção d até a distância L: devolve a distância livre
export function livreDeTroncos(o, d, L) {
  for (const T of TRONCOS.values()) {
    const ox = o.x - T.x, oz = o.z - T.z; if (ox * ox + oz * oz > (L + T.r * 2) ** 2 || o.y > T.y0 + T.h) continue;
    const R = raioTronco(T, o.y), A = d.x * d.x + d.z * d.z, B = ox * d.x + oz * d.z, C = ox * ox + oz * oz - R * R; if (C <= 0 || A < 1e-6) continue;
    const q = B * B - A * C; if (q < 0) continue; const t = (-B - Math.sqrt(q)) / A; if (t >= 0 && t < L) L = t;
  }
  return L;
}
// último recurso (pivô já dentro da casca, jogador encostado): empurra a câmera para fora
export function foraDeTroncos(p) {
  for (const T of TRONCOS.values()) {
    if (p.y < T.y0 - 2 || p.y > T.y0 + T.h) continue; const x = p.x - T.x, z = p.z - T.z, D = Math.hypot(x, z), R = raioTronco(T, p.y);
    if (D < R && D > 1e-3) { p.x = T.x + x / D * R; p.z = T.z + z / D * R; }
  }
}
