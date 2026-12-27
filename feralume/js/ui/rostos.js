// 24 rostos prontos (formas do Corpo: ver `fino` em js/gente/corpo.js) e os controles finos do rosto.
// Miniaturas em assets/ui/rostos.webp: 12 colunas x 4 linhas (linhas 0-1 masculino, 2-3 feminino), feitas com o próprio corpo do jogo.
const r = (nome, c, a, s, idade, fino) => ({ nome, raca: { caucasian: c, african: a, asian: s }, idade, fino });
export const ROSTOS = [
  r('Lavra', 1, 0, 0, .12, { 'nose-hump': .3, 'chin-width': .3, 'cheek-bones': .1 }),
  r('Falcão', 1, 0, 0, .2, { 'nose-hump': .9, 'nose-scale-vert': .4, 'nose-point': -.4, 'cheek-bones': .6, 'chin-prominent': .3, 'head-scale-horiz': -.3 }),
  r('Raposa', .8, 0, .2, .05, { 'head-triangular': .5, 'chin-width': -.6, 'eye-corner2': .6, 'nose-point': .3, 'nose-scale-horiz': -.4, 'eyebrows-angle': .4 }),
  r('Carvalho', 1, 0, 0, .3, { 'head-square': .35, 'chin-width': .7, 'chin-bones': .7, 'nose-width2': .5, 'eyebrows-trans': -.4, 'forehead-trans': .4 }),
  r('Ébano', 0, 1, 0, .1, { 'cheek-bones': .5, 'mouth-lowerlip-volume': .3, 'head-oval': .4 }),
  r('Tâmara', .1, .9, 0, .15, { 'nose-scale-horiz': -.4, 'nose-scale-vert': .3, 'eye-scale': .4, 'chin-width': -.3, 'cheek-volume': -.4 }),
  r('Estepe', .1, 0, .9, .15, { 'cheek-bones': .7, 'head-scale-horiz': .4, 'eye-height2': -.4, 'nose-hump': -.3 }),
  r('Junco', 0, 0, 1, .02, { 'head-oval': .6, 'nose-point': .3, 'mouth-scale-horiz': -.3, 'chin-width': -.3 }),
  r('Duna', .6, .4, 0, .15, { 'nose-hump': .6, 'nose-scale-depth': .4, 'eye-scale': .3, 'eyebrows-trans': -.3, 'mouth-upperlip-volume': .3 }),
  r('Ferrugem', 1, 0, 0, .1, { 'nose-point': .7, 'nose-scale-vert': -.4, 'cheek-volume': .5, 'chin-cleft': .5, 'mouth-scale-horiz': .3 }),
  r('Sino', .9, .1, 0, .25, { 'head-round': .6, 'cheek-volume': .7, 'nose-width3': .6, 'nose-point-width': .6, 'neck-double': .4 }),
  r('Lâmina', 1, 0, 0, .2, { 'head-scale-horiz': -.4, 'cheek-inner': -.6, 'cheek-volume': -.6, 'nose-scale-horiz': -.5, 'chin-height': .4, 'mouth-upperlip-volume': -.4 }),
  r('Geada', 1, 0, 0, .12, { 'eye-trans': .2, 'eye-scale': .3, 'nose-greek': .7, 'chin-prominent': .3, 'eyebrows-trans': .3 }),
  r('Moinho', .9, 0, .1, .4, { 'nose-width2': .6, 'nose-hump': .4, 'eye-bag': .6, 'ear-scale': .6, 'ear-wing': .7, 'mouth-angles': -.3 }),
  r('Corça', .7, .3, 0, 0, { 'eye-scale': .8, 'nose-scale-vert': -.4, 'mouth-scale-horiz': -.2, 'mouth-lowerlip-volume': .5, 'chin-height': -.4, 'head-oval': .4 }),
  r('Bigorna', .8, .2, 0, .25, { 'head-rectangular': .35, 'chin-width': .8, 'chin-prognathism': .4, 'nose-compression': -.5, 'nose-width1': .5, 'forehead-temple': .4 }),
  r('Cedro', .5, .5, 0, .2, { 'head-rectangular': .4, 'cheek-bones': .4, 'nose-width3': .3, 'mouth-scale-horiz': .4, 'chin-bones': .4 }),
  r('Maré', .4, .1, .5, .08, { 'eye-corner2': .4, 'nose-curve': -.4, 'mouth-cupidsbow': .6, 'mouth-upperlip-volume': .4, 'cheek-bones': .3 }),
  r('Cinza', 1, 0, 0, .62, { 'cheek-volume': -.7, 'eye-bag': .7, 'nose-scale-vert': .3, 'chin-jaw-drop': .3, 'eyebrows-trans': -.3 }),
  r('Raiz', .3, .7, 0, .55, { 'head-square': .25, 'nose-width3': .5, 'eye-bag': .4, 'mouth-laugh-lines': -.5, 'cheek-bones': .4 }),
  r('Papoula', .8, 0, .2, .02, { 'cheek-volume': .5, 'nose-point': .5, 'nose-scale-horiz': -.3, 'mouth-cupidsbow': .7, 'mouth-lowerlip-volume': .6, 'chin-width': -.5 }),
  r('Pedra', 1, 0, 0, .35, { 'eyebrows-trans': -.8, 'eyebrows-angle': -.3, 'nose-hump': .7, 'nose-point': -.6, 'chin-cleft': .8, 'chin-width': .5, 'head-scale-vert': .3 }),
  r('Vela', .5, 0, .5, .05, { 'head-scale-vert': .4, 'head-scale-horiz': -.4, 'nose-scale-vert': .3, 'mouth-scale-horiz': -.4, 'eye-epicanthus': -.2, 'neck-scale-vert': .4 }),
  r('Tempestade', .3, .6, .1, .18, { 'eyebrows-angle': .7, 'cheek-bones': .8, 'nose-hump': .3, 'chin-prominent': .5, 'eye-corner2': .4, 'mouth-angles': -.2 }),
];
// grupo → [forma, nome, ponta esquerda, ponta direita, mínimo]
export const FINOS = {
  cabeca: ['Cabeça', 'rosto', [['head-scale-horiz', 'Largura'], ['head-scale-vert', 'Altura'], ['head-fat', 'Cheio'], ['head-square', 'Quadrado', 0], ['head-round', 'Redondo', 0], ['head-triangular', 'Triangular', 0], ['forehead-scale-vert', 'Testa'], ['forehead-trans', 'Testa à frente']]],
  olhos: ['Olhos', 'olhos', [['eye-scale', 'Tamanho'], ['eye-trans', 'Altura'], ['eye-corner1', 'Canto de dentro'], ['eye-corner2', 'Canto de fora'], ['eye-height2', 'Abertura'], ['eye-epicanthus', 'Dobra'], ['eye-bag', 'Olheira'], ['eye-push1', 'Afastamento']]],
  sobrancelha: ['Sobrancelha', 'tracos', [['eyebrows-trans', 'Altura'], ['eyebrows-angle', 'Inclinação']]],
  nariz: ['Nariz', 'elfo', [['nose-scale-horiz', 'Largura'], ['nose-scale-vert', 'Comprimento'], ['nose-scale-depth', 'Projeção'], ['nose-hump', 'Dorso'], ['nose-curve', 'Curva'], ['nose-point', 'Ponta'], ['nose-point-width', 'Largura da ponta'], ['nose-nostrils-width', 'Narinas'], ['nose-width1', 'Raiz'], ['nose-trans', 'Altura']]],
  boca: ['Boca', 'voz', [['mouth-scale-horiz', 'Largura'], ['mouth-trans', 'Altura'], ['mouth-upperlip-volume', 'Lábio de cima'], ['mouth-lowerlip-volume', 'Lábio de baixo'], ['mouth-cupidsbow', 'Arco'], ['mouth-angles', 'Cantos'], ['mouth-laugh-lines', 'Vinco']]],
  macas: ['Maçãs', 'humano', [['cheek-bones', 'Osso'], ['cheek-volume', 'Bochecha'], ['cheek-inner', 'Parte de dentro'], ['cheek-trans', 'Altura']]],
  queixo: ['Queixo', 'anao', [['chin-width', 'Largura'], ['chin-height', 'Altura'], ['chin-prominent', 'Ponta'], ['chin-cleft', 'Covinha'], ['chin-bones', 'Mandíbula'], ['chin-prognathism', 'Avanço'], ['neck-double', 'Papada']]],
  orelhas: ['Orelhas', 'lupino', [['ear-scale', 'Tamanho'], ['ear-wing', 'Abertura'], ['ear-lobe', 'Lóbulo'], ['ear-trans', 'Altura'], ['ear-shape-pointed', 'Pontuda', 0]]],
};
