// Espécies de mamíferos: corpo, passada, golpes (canais do Monstro) e dados de caça. Medidas em metros, escala 1.
// ia: {vida,dano,andar,correr,visao,audicao}. saque: [item, mín, máx, chance]. regioes: peso de nascimento por região.
const golpes = (alcance, dano) => ({
  mordida: { alcance, arco: 1.4, tempo: .45, dur: .95, dano, chaves: [[.28, { z: -.12, px: -.3, hx: -.1, boca: .7, y: -.04 }], [.45, { z: .25, px: .35, hx: -.2, boca: .8 }, 'i'], [.55, { z: .26, px: .4, boca: .03 }, 'o'], [.95, {}]] },
});
export const ESPECIES = {
  cervo: { nome: 'Cervo', rpg: 'cervo', claro: 1.25, tufos: .35, altura: 1.7, raio: .45, largura: .24, pasto: [1.75, -.55], marcha: { passo: 1.2, levanta: .17, corre: 3.6, galope: .55, salto: true }, temperamento: 'presa', grupo: [3, 5], montavel: false,
    ia: { vida: 45, dano: 0, andar: 1.1, correr: 9.4, visao: 34, audicao: 20 }, saque: [['carne_crua', 2, 3, 1], ['couro', 1, 2, 1], ['osso', 1, 1, .5]], regioes: { campina: 5, floresta: 4, picos: 1, pantano: 1, costa: 2 } },
  cavalo: { nome: 'Cavalo Selvagem', rpg: null, claro: 1.25, altura: 1.9, raio: .62, largura: .32, pasto: [1.7, -.5], marcha: { passo: 1.6, levanta: .2, corre: 4.2, galope: .42 }, temperamento: 'presa', grupo: [2, 4], montavel: true,
    ia: { vida: 140, dano: 0, andar: 1.4, correr: 11, visao: 16, audicao: 9 }, saque: [['carne_crua', 3, 4, 1], ['couro', 2, 3, 1]], regioes: { campina: 2, costa: 1, deserto: 1 } },
  javali: { nome: 'Javali', rpg: 'javali', claro: 1.2, fechada: .42, pe: [-.1, -.2, .55], altura: 1.0, raio: .5, largura: .27, pasto: [.6, .25], marcha: { passo: .75, levanta: .1, corre: 2.8, galope: .3, apoio: .62 }, temperamento: 'arisco', grupo: [1, 3], montavel: false,
    ia: { vida: 90, dano: 13, andar: .9, correr: 7.2, visao: 9, audicao: 7 }, saque: [['carne_crua', 2, 3, 1], ['couro', 1, 2, .9], ['presa', 1, 2, .8]], regioes: { campina: 3, floresta: 3, pantano: 2 },
    ataques: { investida: { alcance: 1.6, arco: 1.3, tempo: .55, dur: 1.1, dano: 13, avanco: 7, forca: 1.5, chaves: [[.4, { px: .35, hx: .3, z: -.14, y: -.05 }], [.55, { z: .2, px: .3, hx: .25 }, 'i'], [.7, { z: .22, px: -.35, hx: -.45, boca: .4 }, 'o'], [1.1, {}]] } } },
  lobo: { nome: 'Lobo', rpg: 'lobo', altura: 1.05, raio: .42, largura: .17, pasto: [.85, .2], marcha: { passo: .95, levanta: .12, corre: 3.2, galope: .5 }, temperamento: 'cacador', grupo: [2, 3], montavel: false,
    ia: { vida: 60, dano: 9, andar: 1.3, correr: 8.2, visao: 28, audicao: 20 }, saque: [['carne_crua', 1, 1, .6], ['couro', 1, 2, 1], ['presa', 1, 2, .7], ['garra', 1, 1, .4]], regioes: { floresta: 2, picos: 3, pantano: 1.5, brasas: 1, deserto: 1 }, ataques: golpes(1.5, 9) },
  urso: { nome: 'Urso', rpg: 'urso', claro: 1.35, olhos: [.18, .53, .06, -.04], altura: 1.7, raio: .75, largura: .42, pasto: [.8, .2], caudaOnda: .03, marcha: { passo: 1.2, levanta: .14, corre: 3.4, galope: .35, apoio: .7 }, temperamento: 'bravo', grupo: [1, 1], montavel: false,
    ia: { vida: 260, dano: 26, andar: .9, correr: 6.6, visao: 15, audicao: 10 }, saque: [['carne_crua', 4, 6, 1], ['couro', 3, 4, 1], ['garra', 2, 3, .9], ['osso', 1, 2, .6]], regioes: { floresta: 1, picos: 1.4 },
    ataques: {
      patada: { alcance: 2.1, arco: 1.9, tempo: .6, dur: 1.25, dano: 26, forca: 1.4, chaves: [[.45, { y: .12, cx: -.3, px: -.2, boca: .8, p0y: .7, p0z: .25 }], [.6, { y: -.08, cx: .16, z: .25, p0y: .05, p0z: .5, boca: .5 }, 'i'], [.8, { z: .2, boca: .1 }, 'o'], [1.25, {}]] },
      mordida: golpes(1.8, 22).mordida,
    } },
  rato: { nome: 'Ratazana', rpg: 'rato', altura: .26, raio: .15, largura: .055, pasto: [.6, .25], caudaOnda: .3, marcha: { passo: .14, levanta: .02, corre: 1.4, galope: .4, apoio: .6 }, temperamento: 'presa', grupo: [2, 4], montavel: false,
    ia: { vida: 8, dano: 1, andar: .5, correr: 3.6, visao: 7, audicao: 7 }, saque: [['carne_crua', 1, 1, .35], ['osso', 1, 1, .2]], regioes: { pantano: 1, campina: .4, deserto: .5, brasas: .5 } },
};
