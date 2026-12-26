// Lista dos lugares B: módulo, tema visual e volume de luz de cada um.
import { Obra } from './lugar_base.js';
// arq/fn; R raio do volume, H altura, vox tamanho do voxel; tema: cob (cobertura), nCob, suj, luz
export const LUG = {
  valdouro: { arq: 'valdouro', R: 124, H: 52, vox: 1.4, tema: { cob: '#4a5228', nCob: .28, suj: .9 } },
  porto: { arq: 'porto', R: 124, H: 40, vox: 1.4, tema: { cob: '#4c5534', nCob: .35, suj: 1 } },
  refugio: { arq: 'acampamentos', fn: 'refugio', R: 60, H: 30, vox: 1, tema: { cob: '#4a5a24', nCob: .75, suj: 1 } },
  satiros: { arq: 'acampamentos', fn: 'satiros', R: 48, H: 22, vox: .9, tema: { cob: '#46591f', nCob: .85, suj: 1 } },
  centauros: { arq: 'acampamentos', fn: 'centauros', R: 62, H: 18, vox: 1, tema: { cob: '#6d6a3a', nCob: .12, suj: .9 } },
  lupinos: { arq: 'acampamentos', fn: 'lupinos', R: 48, H: 26, vox: .9, tema: { cob: '#3f4f22', nCob: .7, suj: 1 } },
  minotauros: { arq: 'acampamentos', fn: 'minotauros', R: 78, H: 28, vox: 1.1, tema: { cob: '#3a3430', nCob: .5, suj: 1, luz: '#ff7a30' } },
  elfos: { arq: 'elfos', R: 78, H: 58, vox: 1.2, tema: { cob: '#41551f', nCob: .7, suj: .8, luz: '#ffc27a' } },
  anoes: { arq: 'anoes', R: 84, H: 56, vox: 1.2, tema: { cob: '#dfe6ee', nCob: .6, suj: .6, rCob: .75, luz: '#ff8a38' } },
  harpias: { arq: 'harpias', R: 56, H: 62, vox: 1.1, tema: { cob: '#e2e8f0', nCob: .7, suj: .6, rCob: .75 } },
  chacais: { arq: 'chacais', R: 98, H: 36, vox: 1.2, tema: { cob: '#c79a62', nCob: .6, suj: .5, luz: '#ffa04a' } },
  nagas: { arq: 'nagas', R: 70, H: 40, vox: 1.1, tema: { cob: '#4b5a22', nCob: .95, suj: 1.2, luz: '#8fe0b0' } },
  banshees: { arq: 'banshees', R: 42, H: 26, vox: .8, tema: { cob: '#444f2a', nCob: .8, suj: 1.3, luz: '#7fd6e8' } },
};
const TH = 48;
export function obra(a) { const { L, modo, props, q, h } = a, S = L.r * 1.75; return new Obra({ lugar: L, modo, props, q, alt: h ? (x, z) => { const u = Math.max(0, Math.min(TH - 1.001, (x + S) / (2 * S) * (TH - 1))), v = Math.max(0, Math.min(TH - 1.001, (z + S) / (2 * S) * (TH - 1))), i = u | 0, j = v | 0, f = u - i, g = v - j, k = j * TH + i; return (h[k] * (1 - f) + h[k + 1] * f) * (1 - g) + (h[k + TH] * (1 - f) + h[k + TH + 1] * f) * g; } : () => 0 }); }
export function alturas(L, y0, alt) { const S = L.r * 1.75, h = new Float32Array(TH * TH); for (let j = 0; j < TH; j++) for (let i = 0; i < TH; i++) h[j * TH + i] = alt(L.x - S + 2 * S * i / (TH - 1), L.z - S + 2 * S * j / (TH - 1)) - y0; return h; }
export async function levantar(a) { const I = LUG[a.L.id], M = await import(`./lugar_${I.arq}.js`), O = obra(a); M[I.fn || I.arq](O); if (!O.malha) return O; const s = O.saida(); s.vol = O.volume(I.R, I.H, a.q === 'baixa' ? I.vox * 1.35 : I.vox); s.tr.push(s.vol.d.buffer, s.chamas.buffer, s.fumos.buffer, s.halos.buffer); return s; }
