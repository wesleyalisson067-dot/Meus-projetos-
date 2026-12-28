// Níveis de qualidade. Todo módulo recebe q e respeita os números.
export const NIVEIS = {
  baixa: { nivel: 'baixa', pixel: .8, sombra: 1024, distSombra: 45, grama: .25, distGrama: 35, arvores: .5, distArvores: 350, pos: false, anis: 2, tex: 512, npcs: 8, particulas: .4, agua: 'simples', texMax: 1024 },
  media: { nivel: 'media', pixel: 1, sombra: 1536, distSombra: 70, grama: .55, distGrama: 55, arvores: .8, distArvores: 600, pos: 'leve', anis: 4, tex: 1024, npcs: 14, particulas: .7, agua: 'media', texMax: 1024 },
  alta: { nivel: 'alta', pixel: 1.5, sombra: 2048, distSombra: 110, grama: 1, distGrama: 90, arvores: 1, distArvores: 1100, pos: 'completa', anis: 8, tex: 1024, npcs: 24, particulas: 1, agua: 'completa' },
  // ultra ("4K"): só por escolha do jogador. nivel 'alta' de propósito (os módulos comparam nivel); ultra:true liga os extras.
  ultra: { nivel: 'alta', ultra: true, amostras: 2, sombra: 4096, distSombra: 160, grama: 1, distGrama: 120, arvores: 1, distArvores: 1600, pos: 'completa', anis: 16, tex: 2048, npcs: 32, particulas: 1.5, agua: 'completa',
    get pixel() { return Math.min(devicePixelRatio || 1, 3840 / Math.max(innerWidth, innerHeight, 1)); } }, // resolução nativa, até 3840 de largura
};
// placa de vídeo do aparelho (vazio se o navegador esconder)
function placa() {
  try { const gl = document.createElement('canvas').getContext('webgl2'); if (!gl) return ''; const e = gl.getExtension('WEBGL_debug_renderer_info'), n = String(gl.getParameter(e ? e.UNMASKED_RENDERER_WEBGL : gl.RENDERER)); gl.getExtension('WEBGL_lose_context')?.loseContext(); return n; } catch { return ''; }
}
// sem escolha do jogador (?q= ou Opções), decide pelo aparelho
export function automatica({ toque, memoria = 4, nucleos = 4, gpu = '' }) {
  if (/swiftshader|llvmpipe|software/i.test(gpu)) return 'baixa';
  const fraca = /mali-(4|t|g3|g5[0-7])|adreno[^0-9]*[3-5]\d\d|adreno[^0-9]*6[01]\d|powervr|videocore/i.test(gpu);
  if (toque) return !fraca && memoria >= 8 && nucleos >= 8 ? 'media' : 'baixa';
  return fraca || memoria <= 4 || nucleos <= 4 ? 'media' : 'alta';
}
export function detectar() {
  const s = new URLSearchParams(location.search).get('q') || localStorage.getItem('feralume_q'); if (NIVEIS[s]) return { ...NIVEIS[s] };
  // Safari e Firefox não informam a memória: no computador vale 8, no toque 4
  const toque = matchMedia('(pointer:coarse)').matches;
  return { ...NIVEIS[automatica({ toque, memoria: navigator.deviceMemory || (toque ? 4 : 8), nucleos: navigator.hardwareConcurrency || 4, gpu: placa() })] };
}
