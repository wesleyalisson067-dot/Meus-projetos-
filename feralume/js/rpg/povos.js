// POVOS — o que muda no jogo quando o jogador escolhe cada povo, reputação e rotas de acesso.
// Uso do líder:
//   POVOS_JOGO[povo].travessia   -> o que o corpo consegue fazer (Jogador lê para liberar escalar/planar/nadar...)
//   POVOS_JOGO[povo].veste       -> slots que o corpo aceita (Regras.equipar já respeita; criador deve esconder os outros)
//   POVOS_JOGO[povo].abertura    -> narração de "como você foi preso", depois da cena 'abertura'
//   ACESSOS[lugar]               -> rotas até o objetivo; sempre existe uma sem exigir escalada. rotas(povo,lugar) filtra.
//   Dentro dos diálogos, o texto e as opções já saem trocados conforme o povo (ver missoes.js: Conversa).
// Os ids de povo são os de js/gente/povos.js. As 3 habilidades de cada povo estão em HABILIDADES (classes.js) com `povo`.
const V = { cabeca: 1, torso: 1, maos: 1, pernas: 1, pes: 1, costas: 1, cinto: 1 };
const T = { escala: true, bordas: true, plana: false, voa: false, nada: 1, folegoAgua: 25, salto: 1, corrida: 1, quatroPatas: false, montaria: true, telhado: true, feno: true };
const t = o => ({ ...T, ...o }), v = o => ({ ...V, ...o });
// atributos: somam aos 10 de base. mod: multiplicadores/somas aplicados às estatísticas (mesmas chaves dos efeitos de habilidade).
export const POVOS_JOGO = {
  humano: {
    nome: 'Humano', plural: 'humanos', terra: 'Campinas de Aurel', lema: 'Cai sete, levanta oito.',
    cultura: 'Lavradores, tecelões e soldados de senhorio. Juram por pão partido: quem come do mesmo pão não levanta a mão contra o outro até a colheita seguinte.',
    atributos: { vigor: 1, forca: 1, destreza: 1, espirito: 1, instinto: 1 }, mod: { xp: 0.05 },
    vantagem: 'Aprende depressa (+5% de experiência) e veste qualquer coisa.', fraqueza: 'Nenhum dom do corpo: não enxerga no escuro, não fareja, não resiste a elemento algum.',
    ativa: 'teimosia', passivas: ['mao_de_oficio', 'pao_partido'], travessia: t({}), veste: v({}), rep: { humano: 10, elfo: -5, lupino: -5 },
    abertura: 'Você devia três sacos de trigo ao rei. Levaram o trigo, a mula, a porta de casa. No fim, levaram você.',
  },
  elfo: {
    nome: 'Elfo', plural: 'elfos', terra: 'Floresta de Sylvaren', lema: 'A árvore lembra.',
    cultura: 'Vivem trezentos anos e não escrevem nada: bordam. Cada manto conta uma família, ponto por ponto, e rasgar um manto é o pior insulto que existe.',
    atributos: { destreza: 3, espirito: 1, instinto: 2, vigor: -1 }, mod: { furtividade: 0.12, precisao: 0.1 },
    vantagem: 'Passo que não estala galho, tiro firme.', fraqueza: 'Ossos leves: 10% menos vida e mais empurrão ao levar golpe pesado.', modRuim: { vidaMax: -0.1, equilibrio: -0.15 },
    ativa: 'instante_da_folha', passivas: ['andar_de_galho', 'olho_de_vigia'], travessia: t({ salto: 1.1, corrida: 1.05 }), veste: v({}), rep: { elfo: 15, satiro: 5, humano: -5, anao: -5 },
    abertura: 'Você saiu da mata por uma noite só, para ver as luzes da feira de Valdouro. Contaram as suas orelhas antes de contar o seu nome.',
  },
  anao: {
    nome: 'Anão', plural: 'anões', terra: 'Picos de Korrun', lema: 'Bate de novo.',
    cultura: 'Contam a idade em fornadas. Um anão ganha nome inteiro quando faz a primeira ferramenta que outro anão aceita usar.',
    atributos: { vigor: 3, forca: 2, destreza: -1, espirito: 1 }, mod: { armadura: 0.1, equilibrio: 0.25, forja: 1 },
    vantagem: 'Difícil de derrubar e bom de bigorna: melhorias de forja custam 25% menos.', fraqueza: 'Pernas curtas: corre e salta menos, e afunda na água.', modRuim: {},
    ativa: 'pe_de_bigorna', passivas: ['pele_de_mina', 'ouvido_de_pedra'], travessia: t({ salto: 0.85, corrida: 0.92, nada: 0.7, folegoAgua: 20 }), veste: v({}), rep: { anao: 15, elfo: -5, minotauro: 5 },
    abertura: 'Pediram uma corrente. Você perguntou para prender quem. Foi a última pergunta que fez de pé.',
  },
  satiro: {
    nome: 'Sátiro', plural: 'sátiros', terra: 'Clareira de Sylvaren', lema: 'Triste, sim. Quieto, nunca.',
    cultura: 'Enterram os mortos com música alta para que saibam o caminho de volta na festa seguinte. Contrato de sátiro é cantado; se rima, vale.',
    atributos: { destreza: 2, instinto: 2, espirito: 1 }, mod: { folegoMax: 0.15 },
    vantagem: 'Salta alto e agarra em pedra que ninguém agarra.', fraqueza: 'Pele nua ao fogo: 15% mais dano de fogo. Não calça botas.', modRuim: { res_fogo: -0.15 },
    ativa: 'coice_de_bode', passivas: ['casco_de_rocha', 'folego_de_festa'], travessia: t({ salto: 1.45, corrida: 1.08, rocha: true }), veste: v({ pes: 0, cabeca: 'aberto' }), rep: { satiro: 15, elfo: 5, minotauro: 5 },
    abertura: 'Você cantou uma quadrinha sobre a barriga do rei. Rimava bem. Rimava bem demais.',
  },
  centauro: {
    nome: 'Centauro', plural: 'centauros', terra: 'Campinas do Leste', lema: 'Quem corre não ajoelha.',
    cultura: 'Não têm casa, têm rota. Dão nome às crianças pela paisagem que passava na hora do parto e nunca, em hipótese alguma, aceitam sela.',
    atributos: { vigor: 2, forca: 2, destreza: 1, instinto: 1 }, mod: { danoCorrida: 0.25, equilibrio: 0.2 },
    vantagem: 'Galopa como cavalo de guerra e golpeia mais forte na carga.', fraqueza: 'Não escala, não usa escada de mão, aparece de longe na furtividade.', modRuim: { furtividade: -0.2 },
    ativa: 'carga_de_cascos', passivas: ['folego_de_rota', 'salto_de_vala'],
    travessia: t({ escala: false, bordas: false, telhado: false, salto: 1.3, saltoLonge: 7.5, corrida: 1.7, nada: 0.8, montaria: false, galopa: true, feno: false, alturaQueda: 6 }), veste: v({ pernas: 0, pes: 0 }), rep: { centauro: 15, humano: 0, lupino: -5 },
    abertura: 'Três cordas no pescoço e duas nas patas. Você arrastou nove homens por meia légua antes de cair. Eles ainda mancam. Você também.',
  },
  harpia: {
    nome: 'Harpia', plural: 'harpias', terra: 'Picos do Norte', lema: 'O chão é para quem desistiu.',
    cultura: 'O ninho é de todas e os ovos também: nenhuma harpia sabe qual filho chocou, e por isso defendem todos.',
    atributos: { destreza: 3, instinto: 2, vigor: -1, espirito: 1 }, mod: { danoAereo: 0.25 },
    vantagem: 'Plana sem equipamento, bate asas três vezes e ataca do alto.', fraqueza: 'Ossos ocos: 15% menos vida e 15% mais dano de raio.', modRuim: { vidaMax: -0.15, res_raio: -0.15 },
    ativa: 'mergulho', passivas: ['asas_largas', 'vista_do_alto'], travessia: t({ escala: false, bordas: true, plana: true, batidas: 3, salto: 1.2, nada: 0.4, folegoAgua: 10, montaria: false }), veste: v({ pes: 0, costas: 0, maos: 1 }), rep: { harpia: 15, anao: -10, humano: -5 },
    abertura: 'Redes de ferro, jogadas de cima. Alguém tinha estudado como você voa. Alguém tinha tido tempo de estudar.',
  },
  naga: {
    nome: 'Naga', plural: 'nagas', terra: 'Pântano de Nhal', lema: 'Água parada também anda.',
    cultura: 'Curandeiras, juízas e contadoras de dívida. A cada troca de pele a naga pode abandonar um erro, e só um, na pele velha.',
    atributos: { espirito: 3, vigor: 2, instinto: 1, destreza: -1 }, mod: { res_sombra: 0.1, veneno: 0.2 },
    vantagem: 'Nada feito enguia, respira tempo de sobra e o veneno próprio dói mais.', fraqueza: 'Não escala parede e sofre com frio: 15% mais dano de gelo e água.', modRuim: { res_agua: -0.15 },
    ativa: 'bote', passivas: ['pele_trocada', 'folego_de_brejo'], travessia: t({ escala: false, bordas: false, telhado: false, enrosca: true, salto: 0.6, corrida: 0.98, nada: 2, folegoAgua: 180, montaria: false, passaFresta: true }), veste: v({ pernas: 0, pes: 0 }), rep: { naga: 15, humano: -5, sereia: 5 },
    abertura: 'Pediram um remédio para o filho do capitão. Você foi. Não havia filho nenhum.',
  },
  leonino: {
    nome: 'Leonino', plural: 'leoninos', terra: 'Sem terra; vivem nas arenas e caravanas', lema: 'De frente.',
    cultura: 'Perderam a savana de Oru há quatro gerações. Guardam um punhado daquela terra num saquinho no pescoço e lutam por dinheiro sem nunca chamar isso de profissão.',
    atributos: { forca: 3, vigor: 2, instinto: 1, espirito: -1 }, mod: { danoLeve: 0.05, critDano: 0.15 },
    vantagem: 'Força de bicho grande e golpes críticos cruéis.', fraqueza: 'Não sabe se esconder: a juba e o cheiro entregam. Fôlego curto.', modRuim: { furtividade: -0.1, folegoMax: -0.1 },
    ativa: 'rugido_de_oru', passivas: ['orgulho', 'garras_guardadas'], travessia: t({ salto: 1.2, corrida: 1.1, nada: 0.8, quatroPatas: true }), veste: v({ pes: 0, cabeca: 'aberto' }), rep: { leonino: 15, chacal: 5, humano: 0 },
    abertura: 'Você venceu quarenta lutas na arena de Valdouro. Na quadragésima primeira, o prêmio era não ser vendido.',
  },
  lupino: {
    nome: 'Lupino', plural: 'lupinos', terra: 'Mata alta de Sylvaren', lema: 'Um uiva, todos vêm.',
    cultura: 'Não nascem lobos: são mordidos, sorteados ou punidos. A matilha é a família que sobrou depois que a primeira trancou a porta.',
    atributos: { instinto: 3, forca: 1, destreza: 2, espirito: -1 }, mod: { sangria: 0.1 },
    vantagem: 'Corre em quatro patas e fareja rastro, carne e medo.', fraqueza: 'Fogo e prata: 20% mais dano de fogo. Cidades desconfiam (preços 10% maiores).', modRuim: { res_fogo: -0.2, preco: 0.1 },
    ativa: 'faro_de_sangue', passivas: ['quatro_patas', 'matilha'], travessia: t({ salto: 1.25, corrida: 1.35, quatroPatas: true, montaria: false }), veste: v({ pes: 0, cabeca: 'aberto' }), rep: { lupino: 15, humano: -10, centauro: -5, elfo: -5 },
    abertura: 'Você se entregou. Na porta da frente, em plena luz. A lua ia nascer e a sua irmã dormia no quarto ao lado.',
  },
  minotauro: {
    nome: 'Minotauro', plural: 'minotauros', terra: 'Terra das Brasas', lema: 'Eu abro caminho.',
    cultura: 'Mineiros e construtores de estrada. Fazem fila para carregar o peso maior e acham falta de educação oferecer ajuda sem tirar o chapéu.',
    atributos: { forca: 4, vigor: 3, destreza: -2, instinto: -1 }, mod: { quebraGuarda: 0.4, vidaMax: 0.1 },
    vantagem: 'Investida que quebra portão e muro rachado. Mais vida.', fraqueza: 'Lento para esquivar e barulhento: detecção 25% maior.', modRuim: { furtividade: -0.25, esquivaCusto: 0.2 },
    ativa: 'investida', passivas: ['couro_grosso', 'arromba_portao'], travessia: t({ salto: 0.9, corrida: 1, nada: 0.6, montaria: false, quebraPortao: true }), veste: v({ pes: 0, cabeca: 'aberto' }), rep: { minotauro: 15, anao: 5, humano: -5 },
    abertura: 'Botaram você para quebrar pedra. Você quebrou. Depois quebrou a carroça, o portão e o braço do feitor. Aí botaram você mais fundo.',
  },
  chacal: {
    nome: 'Chacal', plural: 'chacais', terra: 'Areias de Anhur', lema: 'Ninguém atravessa sem nome.',
    cultura: 'Guardam as listas dos mortos. Toda noite leem cem nomes em voz alta, porque morto esquecido volta com fome.',
    atributos: { espirito: 2, instinto: 2, destreza: 1 }, mod: { danoMorto: 0.25, res_sombra: 0.15 },
    vantagem: 'Vê os mortos, ouve o que eles querem e fere melhor o que já morreu.', fraqueza: 'Luz sagrada incomoda: 15% mais dano de luz.', modRuim: { res_luz: -0.15 },
    ativa: 'balanca_de_anhur', passivas: ['ver_mortos', 'passo_de_areia'], travessia: t({ salto: 1.1, corrida: 1.12, nada: 0.9 }), veste: v({ pes: 0, cabeca: 'aberto' }), rep: { chacal: 15, banshee: 10, leonino: 5, celestial: -5 },
    abertura: 'Você leu em voz alta os nomes de quem morreu na masmorra. Eram muitos. O escrivão do rei jurava que não havia nenhum.',
  },
  demonio: {
    nome: 'Demônio', plural: 'demônios', terra: 'Fendas das Brasas', lema: 'Está escrito.',
    cultura: 'Descendem de gente que fez pacto e perdeu. São obrigados a cumprir o que assinam, e por isso leem tudo três vezes.',
    atributos: { espirito: 3, forca: 1, destreza: 1, instinto: -1 }, mod: { danoPoder: 0.1, res_fogo: 0.3 },
    vantagem: 'O fogo quase não queima e os poderes saem mais fortes.', fraqueza: 'Cura recebida 15% menor. Templos fecham a porta.', modRuim: { curaRecebida: -0.15 },
    ativa: 'pacto_de_brasa', passivas: ['sangue_quente', 'letra_miuda'], travessia: t({ salto: 1.1, andaBrasa: true }), veste: v({ cabeca: 'aberto' }), rep: { demonio: 15, celestial: -15, humano: -10 },
    abertura: 'O contrato dizia "um dia de trabalho para a coroa". Você não reparou que não dizia de que tamanho era o dia.',
  },
  banshee: {
    nome: 'Banshee', plural: 'banshees', terra: 'Capelas afundadas de Nhal', lema: 'Eu lembro por você.',
    cultura: 'Gente que morreu com uma palavra presa na garganta. Não são fantasmas: comem, sentem frio e fazem péssimas piadas sobre enterro.',
    atributos: { espirito: 3, instinto: 2, forca: -2, destreza: 1 }, mod: { res_fisico: 0.05, energiaMax: 0.15 },
    vantagem: 'Queda leve, quase não faz som e tem lume de sobra.', fraqueza: 'Pouca força nos braços: 10% menos dano de arma. 15% mais dano de luz.', modRuim: { danoArma: -0.1, res_luz: -0.15 },
    ativa: 'lamento', passivas: ['passo_sem_peso', 'palavra_presa'], travessia: t({ salto: 1.15, quedaLeve: true, flutua: 1.5 }), veste: v({}), rep: { banshee: 15, chacal: 10, humano: -10 },
    abertura: 'Você chorou na janela do rei três noites seguidas. Ele não morreu. Ninguém nunca tinha feito você errar.',
  },
  celestial: {
    nome: 'Celestial', plural: 'celestiais', terra: 'Ermidas do deserto', lema: 'A luz não pede licença.',
    cultura: 'Nascem com um clarão nos ossos e são entregues a ordens de caridade. Metade perde a fé antes dos vinte; a outra metade finge melhor.',
    atributos: { vigor: 2, espirito: 2, forca: 1, instinto: -1 }, mod: { res_luz: 0.25, curaRecebida: 0.15, danoCorrompido: 0.15 },
    vantagem: 'Cura rende mais e a luz não fere.', fraqueza: 'Brilha: à noite é visto de mais longe. 15% mais dano de sombra.', modRuim: { res_sombra: -0.15, furtividade: -0.1 },
    ativa: 'clarao', passivas: ['osso_de_luz', 'voto'], travessia: t({}), veste: v({}), rep: { celestial: 15, demonio: -15, chacal: -5, humano: 5 },
    abertura: 'O rei pediu a sua bênção. Você olhou bem para ele e disse não. O salão inteiro parou de respirar.',
  },
};
// outros povos com quem se fala e de quem se ganha apoio, sem ser jogáveis. `corpo` diz de qual povo pegar o corpo 3D.
export const POVOS_EXTRA = { sereia: { nome: 'Povo da Maré', plural: 'gente da maré', corpo: 'naga', cultura: 'Parentes de água salgada das nagas. Cobram pedágio de barco em histórias; quem não tem história paga em carga.' } };
export const nomePovo = id => (POVOS_JOGO[id] || POVOS_EXTRA[id])?.nome ?? id;

// REPUTAÇÃO: -100..100 por povo. `preco` multiplica compra.
export const FAIXAS_REP = [
  { min: -100, id: 'odiado', nome: 'Inimizade', preco: 1.5 }, { min: -40, id: 'malvisto', nome: 'Desconfiança', preco: 1.2 }, { min: -10, id: 'neutro', nome: 'Neutro', preco: 1 },
  { min: 20, id: 'conhecido', nome: 'Respeito', preco: 0.94 }, { min: 45, id: 'amigo', nome: 'Amizade', preco: 0.88 }, { min: 75, id: 'dos_nossos', nome: 'Família', preco: 0.8 },
];
export const faixaRep = n => { let r = FAIXAS_REP[0]; for (const f of FAIXAS_REP) if (n >= f.min) r = f; return r; };

// O que desconhecidos dizem ao ver você passar (NPC de rua, guarda...). fala(povoDoJogador, tipo) em missoes.js escolhe.
export const FALAS_RUA = {
  humano: { povo: ['Mais um magro. Entra, tem sopa.', 'Você é de Aurel? Conheceu o moinho velho?'], guarda: ['Ei, camponês. Papel de passagem.', 'Baixa esse capuz.'] },
  elfo: { povo: ['Olha a orelha... é verdade que vocês não morrem?', 'Cuidado com o manto, moça da feira pisa mesmo.'], guarda: ['Orelhudo fora da mata. O rei paga por esses.', 'Mãos longe do arco.'] },
  anao: { povo: ['Mestre anão! Minha panela furou, o senhor... não? Tá bom.', 'Se for beber, a casa ganha duas vezes.'], guarda: ['Anão tem imposto dobrado. Um por braço.', 'Esse aí morde. Vai por mim.'] },
  satiro: { povo: ['Lá vem barulho.', 'Toca uma! Só não aquela do padre.'], guarda: ['Sem flauta, sem cantoria, sem graça.', 'Bode na praça. Anota aí.'] },
  centauro: { povo: ['Cuidado com a barraca! A barraca!', 'Minha filha quer saber se pode... não, filha, ele não é cavalo.'], guarda: ['Cascos devagar na rua.', 'Alguém traz corda. Bastante corda.'] },
  harpia: { povo: ['Fecha a janela, tem harpia no beiral.', 'Que asa... você não sente frio lá em cima?'], guarda: ['Rede! Pega a rede!', 'Desce daí ou desce com flecha.'] },
  naga: { povo: ['Dona naga, meu menino tosse faz um mês...', 'Não pisa na cauda. Não PISA na cauda.'], guarda: ['Cobra na estrada. Lança na frente.', 'Nada de frasco. Mostra as mãos.'] },
  leonino: { povo: ['É da arena! Eu apostei em você!', 'Dizem que choram quando veem capim alto. É verdade?'], guarda: ['Quieto, bichano. Quieto.', 'Esse vale quarenta moedas vivo.'] },
  lupino: { povo: ['Mãe, o cachorro tá de calça.', 'Não quero problema. Leva o pão. Leva.'], guarda: ['Lobisomem! Tochas! Tochas aqui!', 'Dá um passo e eu chamo a prata.'] },
  minotauro: { povo: ['Abaixa a cabeça na porta, grandão... ih.', 'Precisa de serviço? Tenho uma pedra no quintal.'], guarda: ['Fecha o portão. Não, o portão GRANDE.', 'Ninguém disse que era desse tamanho.'] },
  chacal: { povo: ['Bate na madeira, o chacal olhou pra cá.', 'Se vir minha avó... diz que a receita deu certo.'], guarda: ['Coveiro. Hoje não tem defunto pra você.', 'Para de olhar pra trás de mim. Quem tá aí?'] },
  demonio: { povo: ['Não aperta a mão! Não assina nada!', 'Cinza na soleira, rápido.'], guarda: ['Chifrudo. O feiticeiro quer um desses.', 'Sem truque com a língua.'] },
  banshee: { povo: ['Se ela chorar, a gente corre?', 'Boa noite pra senhora também... ai, meu Deus.'], guarda: ['Tapa o ouvido. Tapa!', 'Essa já morreu, como é que prende?'] },
  celestial: { povo: ['Uma bênção, por favor. Só uma, pequenininha.', 'Apaga isso, tem gente dormindo!'], guarda: ['Santo também paga pedágio.', 'O rei não gosta de quem brilha mais que ele.'] },
};

// ROTAS de chegada. `requer`: propriedade de travessia (ou lista: qualquer uma). Rota sem `requer` serve a todos.
// `interagir`: id do objeto de cena que inicia a rota (o líder/Construções põe ali; o evento do objetivo é o mesmo por qualquer rota).
const torre = (chao, alto) => [
  { id: 'parede', nome: 'Escalar por fora', requer: 'escala', texto: alto },
  { id: 'voo', nome: 'Subir no vento', requer: 'plana', texto: 'Suba uma encosta mais alta e plane até o topo.' },
  { id: 'contrapeso', nome: 'Plataforma de contrapeso', interagir: 'contrapeso', texto: chao },
];
export const ACESSOS = {
  altar_vento: torre('Solte o contrapeso do moinho ao pé da torre: a plataforma de carga sobe com você em cima.', 'Pedra solta e hera firme pela face leste.'),
  altar_raio: torre('A rampa espiral dos mineiros dá a volta na torre por dentro da rocha. Chute a trava de gelo.', 'Grampos de ferro na face do abismo.'),
  altar_fogo: torre('O guincho de minério ainda funciona. Prenda o balde de pedra e suba na grade.', 'Basalto em colunas, como degraus.'),
  altar_agua: torre('Abra a comporta: a cisterna enche e leva você boiando até em cima.', 'Pelas redes velhas penduradas no farol.'),
  altar_sombra: torre('A raiz oca sobe por dentro da torre. Cabe até quem tem quatro patas.', 'Cipós grossos, menos os que se mexem.'),
  altar_luz: torre('A rampa dos peregrinos está soterrada: puxe a corrente e a areia escorre.', 'Nichos de santo servem de apoio.'),
  harpias: [{ id: 'paredao', nome: 'Paredão do ninho', requer: 'escala', texto: 'Direto pela rocha, se tiver coragem.' }, { id: 'voo', nome: 'Corrente de ar', requer: 'plana', texto: 'O vento quente da fenda leva para cima.' }, { id: 'trilha', nome: 'Trilha das cabras', texto: 'Volta comprida, larga e segura, pelo lado do gelo.' }],
  fortaleza: [{ id: 'muralha', nome: 'Muralha norte', requer: 'escala', texto: 'Ganchos e telhado.' }, { id: 'voo', nome: 'Torre quebrada', requer: 'plana', texto: 'Pouse no telhado do canil.' }, { id: 'esgoto', nome: 'Esgoto velho', texto: 'O mesmo cano por onde você saiu. Largo o bastante para um cavalo.' }, { id: 'portao', nome: 'Portão de lenha', texto: 'Com os aliados, pela porta da frente.' }],
  masm_grade: [{ id: 'alto', nome: 'Viga do teto', requer: 'escala', texto: 'Suba e prenda a respiração.' }, { id: 'nicho', nome: 'Carroça de lenha', texto: 'Enfie-se atrás da carroça e cubra o corpo com a lona.' }],
};
export const rotas = (povo, lugar) => {
  const tr = POVOS_JOGO[povo].travessia;
  return (ACESSOS[lugar] || [{ id: 'chao', nome: 'A pé' }]).filter(r => !r.requer || [].concat(r.requer).some(k => tr[k]));
};
