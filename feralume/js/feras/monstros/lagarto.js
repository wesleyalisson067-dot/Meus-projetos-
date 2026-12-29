import { Monstro } from './monstro.js'; import { soprar } from './sopro.js';
Monstro.DEF.lagarto_lava = {
  nome: 'Cinzargo', regiao: 'brasas', domavel: true, tipo: 'chao', brasa: ['#ff3206', '#ffb347'], resp: [0, .42, .05, .42], respK: .014, fechada: .27, base: { y: -.05 },
  pernas: [{ ossos: ['braco_e', 'antebraco_e', 'mao_e'], dedos: 'dedosF_e', fase: 0, corre: .0, solto: [.12, .1, 0] }, { ossos: ['braco_d', 'antebraco_d', 'mao_d'], dedos: 'dedosF_d', fase: .5, corre: .5, solto: [.12, .1, 0] }, { ossos: ['coxa_e', 'perna_e', 'pe_e'], dedos: 'dedosT_e', fase: .58, corre: .5, solto: [.12, .1, 0] }, { ossos: ['coxa_d', 'perna_d', 'pe_d'], dedos: 'dedosT_d', fase: .08, corre: 0, solto: [.12, .1, 0] }],
  coluna: ['coluna1', 'peito'], pescoco: ['pescoco1', 'pescoco2'], cauda: [1, 2, 3, 4, 5, 6, 7].map(i => 'cauda' + i), lingua: ['lingua1', 'lingua2'],
  marcha: { passo: .62, alonga: .3, apoio: .68, onda: .13, torce: .10, bob: .012, gingado: .02, rola: .035, levanta: .10, folga: .14, raioGiro: .5, corre: 3 }, caudaK: { onda: .15, cai: -.35, r0: .13, r1: .025, ocio: .07 },
  espinhos: [['espinhos1', .16, .10], ['espinhos2', .16, .10], ['espinhos3', .16, .10]], furia: { y: -.03, px: -.12, hx: .1, boca: .18, esp: .4 },
  sela: ['coluna1', [0, .70, -.12]], estagioPadrao: 1,
  depois(M, dt) { soprar(M, dt, 'fogo', 6, .8); },
  estagios: [{ nome: 'Cinzargo filhote', escala: .5, tom: '#d8c3b4', brilho: .55, ossos: { cabeca: 1.22, coroa_e: .45, coroa_d: .45, espinhos1: .8 } }, { nome: 'Cinzargo', escala: 1, brilho: 1, ossos: { coroa_e: .85, coroa_d: .85 } }, { nome: 'Cinzargo Vulcânico', escala: 1.5, tom: '#a89c98', brilho: 1.7, brasa: ['#ff5a0a', '#fff0b0'], ossos: { coroa_e: 1.3, coroa_d: 1.3, espinhos1: 1.06, espinhos2: 1.07, espinhos3: 1.06 } }],
  ataques: {
    mordida: { alcance: 1.7, arco: 70, tempo: .52, dur: 1.05, dano: 16, tipo: 'corte', chaves: [[.30, { z: -.14, px: -.35, hx: .1, boca: .75, y: -.04, col: -.1 }], [.52, { z: .32, px: .10, hx: -.06, boca: .85, y: -.02 }, 'i'], [.60, { z: .34, px: .16, hx: .02, boca: .02, hz: .1 }, 'o'], [.74, { hz: -.3, py: .18, boca: .05 }], [.84, { hz: .2, py: -.12 }], [1.05, {}]] },
    rabada: { alcance: 2.3, arco: 200, tempo: .62, dur: 1.3, dano: 20, tipo: 'impacto', chaves: [[.42, { ky: -2.2, cy: .35, colY: -.5, py: .5, y: -.05, kx: .12 }], [.62, { ky: 2.6, cy: -.75, colY: .5, py: -.5, kx: .1 }, 'i'], [.80, { ky: 2.9, cy: -.85, colY: .4 }, 'o'], [1.3, { ky: 0, cy: 0, colY: 0, py: 0, kx: 0, y: 0 }]] },
    cuspe: { sopro: [.82, 1.2], alcance: 9, arco: 25, tempo: .85, dur: 1.4, dano: 24, tipo: 'fogo', chaves: [[.6, { px: -.55, hx: .25, boca: .25, brasa: 3.2, z: -.1, esp: .8, vib: 1 }], [.85, { px: .12, hx: -.12, boca: 1.0, brasa: 4.5, z: .08 }, 'i'], [1.05, { px: .05, boca: .9, brasa: 2 }], [1.4, {}]] },
  },
  morte: { chaves: [[.25, { px: -.5, boca: .9, cz: .12, hz: .3 }], [.8, { y: -.29, px: .18, cz: .10, boca: .5, pal: .5, hz: .5, solta: .3, brasa: -.6 }, 'i'], [1.0, { y: -.285, hx: .08 }], [1.6, { y: -.30, pal: 1, ky: .8, boca: .35, solta: .45 }]] },
};
