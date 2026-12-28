// INIMIGOS, CHEFES, nível por região, saque e bestiário.
// Uso do líder:
//   const e = regras.criarInimigo('soldado', {regiao:'campina'})  -> { id, nome, nivel, vida, vidaMax, dano, armadura, equilibrio, ataques, ia, ... }
//   INIMIGOS[id]: povo+conjunto+arma (gente: montar Pessoa) ou fera (id de espécie: montar Fera). `ia` e `mente` guiam js/ia.js.
//   ia: linha (chega e luta), cerca (rodeia), distancia (mantém longe), tocaia (espera), investida, bando (ataca junto), voo, apoio (cura/conjura), chefe, passivo.
//   ataques: {nome, clip, mult, cd, aviso (s de telégrafo), alcance, elem, tipo:'leve'|'pesado'|'agarrar'|'distancia'|'area'}. pesado/agarrar não podem ser bloqueados (aviso vermelho).
//   POPULACAO[regiao] = quem aparece de dia/noite, com peso e grupo.  regras.sortearGrupo(regiao, noite) usa isso.
import { esc, escVida, escDano } from './nucleo.js';
export const VIDA_BASE = 118, DANO_BASE = 13;
// faixa de nível por região: o inimigo acompanha o jogador só dentro da faixa (dá para ficar forte e voltar para humilhar)
export const NIVEL_REGIAO = { masmorra: [1, 3], campina: [2, 12], floresta: [6, 16], picos: [12, 22], costa: [14, 24], pantano: [17, 27], deserto: [21, 31], brasas: [27, 37], fortaleza: [33, 40] };
const at = (nome, clip, mult, cd, aviso, alcance, tipo = 'leve', elem = 'fisico') => ({ nome, clip, mult, cd, aviso, alcance, tipo, elem });
const G = { // golpes comuns de gente armada
  corte: at('Corte', 'ataque_espada_1', 1, 1.9, 0.5, 2.2), corte2: at('Corte duplo', 'ataque_espada_2', 1.5, 3.6, 0.6, 2.3), pesado: at('Golpe carregado', 'pesado_espada', 2, 6, 1, 2.5, 'pesado'),
  estocada: at('Estocada', 'ataque_lanca_1', 1.15, 2.3, 0.6, 3.2), varrida: at('Varrida', 'pesado_lanca', 1.6, 6, 0.9, 3.4, 'pesado'), tiro: at('Flechada', 'arco_soltar', 1, 3, 0.9, 40, 'distancia'), virote: at('Virote', 'arco_soltar', 1.7, 5, 1.2, 45, 'distancia'),
  machado: at('Machadada', 'ataque_machado_1', 1.3, 2.6, 0.7, 2.3), racha: at('Racha-escudo', 'pesado_machado', 2.2, 6.5, 1.1, 2.6, 'pesado'), adaga: at('Punhalada', 'ataque_adagas_1', 0.7, 1.3, 0.35, 1.6), agarra: at('Agarrão', 'dano_agarra', 1.5, 8, 0.8, 1.6, 'agarrar'),
};
const B = { // golpes de bicho (nomes em `ataques` de Fera)
  mordida: at('Mordida', 'mordida', 1, 1.8, 0.45, 2), garra: at('Garra', 'garra', 0.9, 1.6, 0.4, 2.2), bote: at('Bote', 'bote', 1.6, 5, 0.8, 5, 'pesado'), investida: at('Investida', 'investida', 1.9, 6, 1, 9, 'pesado'),
  cauda: at('Rabada', 'cauda', 1.3, 4, 0.7, 4), pisao: at('Pisão', 'pisao', 1.7, 7, 1, 4, 'area'), cuspe: at('Cuspe', 'cuspe', 1.1, 4, 0.8, 14, 'distancia'),
};
const mente = (visao, audicao, o = {}) => ({ visao, audicao, angulo: 110, alarme: false, foge: 0, chama: 0, ...o });
const I = (nome, tags, vida, dano, arm, eq, vel, ia, m, ataques, saque, o, texto) => ({ nome, tags, vida, dano, armadura: arm, equilibrio: eq, vel, ia, mente: m, ataques, saque, xp: 1, ...o, texto });
const gente = (povo, conjunto, arma, extra) => ({ povo, conjunto, arma, ...extra });
export const INIMIGOS = {
  // ——— a coroa
  guarda_cela: I('Guarda da Masmorra', ['rei', 'gente'], 0.65, 0.65, 0.2, 0.7, 3.4, 'linha', mente(13, 7), [G.corte], 'guarda', gente('humano', 'miliciano', 'maca_guarda'), 'Turno de doze horas no escuro. Conhece cada prisioneiro pela tosse e nenhum pelo nome.'),
  soldado: I('Soldado da Coroa', ['rei', 'gente'], 0.95, 1, 0.5, 1, 3.8, 'linha', mente(18, 8, { chama: 18 }), [G.corte, G.corte2, G.pesado], 'soldado', gente('humano', 'soldado_rei', 'espada_soldado', { escudo: true }), 'Metade foi recrutada à força. A outra metade foi recrutada pela fome. Luta em fila e se perde fora dela.'),
  lanceiro: I('Lanceiro da Coroa', ['rei', 'gente'], 0.9, 1.1, 0.45, 1, 3.6, 'cerca', mente(18, 8), [G.estocada, G.varrida], 'soldado', gente('humano', 'soldado_rei', 'lanca_guarda'), 'Treinado para parar cavalo. Entre depressa: de perto, a haste atrapalha.'),
  arqueiro: I('Arqueiro da Coroa', ['rei', 'gente', 'distancia'], 0.6, 1.05, 0.2, 0.6, 3.9, 'distancia', mente(26, 8), [G.tiro, G.adaga], 'arqueiro', gente('humano', 'soldado_rei', 'arco_teixo'), 'Sobe no que achar. Se você sumir atrás de uma parede, ele desce para procurar.'),
  besteiro: I('Besteiro', ['rei', 'gente', 'distancia'], 0.7, 1.1, 0.4, 0.8, 3.2, 'distancia', mente(28, 6), [G.virote], 'arqueiro', gente('humano', 'miliciano', 'arco_teixo'), 'Um tiro que atravessa escudo, cinco segundos recarregando. Conte até cinco.'),
  batedor: I('Batedor', ['rei', 'gente'], 0.7, 0.9, 0.2, 0.7, 4.8, 'tocaia', mente(24, 12, { alarme: true, foge: 0.35 }), [G.adaga, G.corte], 'soldado', gente('humano', 'mateiro', 'espada_curta'), 'Não vem lutar: vem contar que viu você. Não deixe chegar na trombeta.'),
  escudeiro: I('Pavesário', ['rei', 'gente'], 1.5, 1, 1.1, 2, 2.9, 'linha', mente(16, 6), [G.estocada, at('Empurrão de pavês', 'bloqueio_empurra', 1.1, 5, 0.8, 2.2, 'pesado')], 'soldado', gente('humano', 'cavaleiro_rei', 'lanca_guarda', { escudo: true }), 'Um muro que anda. Dê a volta, quebre a guarda ou ache uma ponte.'),
  mastim: I('Mastim da Coroa', ['rei', 'fera'], 0.55, 0.85, 0.1, 0.5, 6.8, 'bando', mente(20, 22, { angulo: 200 }), [B.mordida, B.bote], 'fera_p', { fera: 'mastim' }, 'Criado com pouca comida e um cheiro só: o seu. Isca de carne compra dez segundos.'),
  capitao: I('Capitão de Posto', ['rei', 'gente', 'oficial'], 2.4, 1.25, 0.9, 2, 3.9, 'linha', mente(20, 9, { chama: 30 }), [G.corte, G.corte2, G.pesado, G.agarra], 'capitao', gente('humano', 'cavaleiro_rei', 'espada_falcao', { xp: 3 }), 'Ganhou o posto entregando a própria vila. Dorme com a trombeta debaixo do travesseiro.'),
  inquisidor: I('Inquisidor', ['rei', 'gente', 'magia'], 1.05, 1.2, 0.4, 1.1, 3.6, 'apoio', mente(22, 14), [at('Corrente de cinza', 'magia_lancar', 1.2, 4, 0.9, 16, 'distancia', 'sombra'), G.racha], 'inquisidor', gente('humano', 'inquisidor', 'maca_guarda', { elem: 'sombra', xp: 1.6 }), 'Tirou a própria língua para não mentir. Faz perguntas por escrito e não espera a resposta.'),
  cavaleiro_boca: I('Cavaleiro da Boca', ['rei', 'gente', 'elite'], 2.2, 1.5, 1.3, 2.4, 3.8, 'linha', mente(20, 9), [G.corte2, G.pesado, G.racha, at('Meia-espada', 'ataque_espada_4', 1.8, 5, 0.6, 1.9)], 'cavaleiro', gente('humano', 'cavaleiro_rei', 'espada_boca', { xp: 2.4 }), 'Come à mesa do rei. Ninguém pergunta o quê. Aprendeu a aparar você: varie os golpes.'),
  colhedor: I('Colhedor de Lume', ['rei', 'gente', 'magia'], 0.9, 1.35, 0.3, 0.8, 3.3, 'apoio', mente(20, 10), [at('Sugar lume', 'magia_canal', 1.3, 5, 1.1, 14, 'distancia', 'sombra'), at('Lanterna', 'magia_lancar', 1.2, 3.5, 0.7, 18, 'distancia', 'fogo')], 'inquisidor', gente('humano', 'erudito', 'cajado_luto', { elem: 'sombra', xp: 1.8 }), 'Carrega a lanterna com o que tira dos presos. Quebre a lanterna e o lume volta para você.'),
  // ——— fora da lei
  bandido: I('Salteador', ['bandido', 'gente'], 0.92, 0.95, 0.25, 0.8, 4, 'cerca', mente(18, 9, { foge: 0.2 }), [G.corte, G.adaga], 'bandido', gente('humano', 'bandido', 'espada_curta'), 'Ontem era lavrador. Se a briga azedar, corre — e às vezes deixa a bolsa cair de propósito.'),
  bandido_arco: I('Salteador de Tocaia', ['bandido', 'gente', 'distancia'], 0.55, 0.95, 0.15, 0.6, 4, 'distancia', mente(24, 9, { foge: 0.3 }), [G.tiro], 'bandido', gente('humano', 'bandido', 'arco_teixo'), 'Prefere barranco. Prefere você de costas.'),
  bruto: I('Bruto da Estrada', ['bandido', 'gente'], 1.7, 1.35, 0.5, 1.8, 3.2, 'investida', mente(15, 7), [G.machado, G.racha, G.agarra], 'bandido', gente('minotauro', 'bandido', 'machado_lenha', { xp: 1.6 }), 'Expulso da Caldeira por roubar dos seus. Bate forte, vira devagar.'),
  corsario: I('Corsário', ['bandido', 'gente', 'mar'], 0.95, 1.05, 0.3, 0.9, 4.2, 'cerca', mente(18, 8), [G.corte, G.corte2, G.adaga], 'corsario', gente('humano', 'corsario', 'sabre_porto'), 'Trabalha para quem paga em âncora. Joga areia no olho, literalmente.'),
  cacador_premio: I('Caçador de Prêmio', ['bandido', 'gente', 'elite'], 1.8, 1.3, 0.6, 1.5, 4.4, 'tocaia', mente(28, 14), [G.virote, G.corte2, G.agarra], 'capitao', gente('leonino', 'oru', 'espada_oru', { xp: 2.2 }), 'Tem um desenho do seu rosto. Não ficou bom.'),
  saqueador: I('Saqueador de Tumba', ['bandido', 'gente'], 0.9, 1.1, 0.2, 0.8, 4.2, 'cerca', mente(18, 10), [G.adaga, G.estocada], 'saqueador', gente('demonio', 'bandido', 'adagas_par'), 'Já acordou coisa que não devia. Duas vezes. Continua.'),
  // ——— corrompidos: povos cujo lume foi tomado
  oco: I('Oco', ['corrompido', 'gente'], 0.75, 0.9, 0.05, 0.6, 3, 'bando', mente(12, 16, { angulo: 160 }), [B.garra, G.agarra], 'oco', gente('humano', 'prisioneiro', null, { elem: 'sombra' }), 'Tinha nome até a Colheita. Ainda repete um pedaço dele, baixinho, quando pensa que está sozinho.'),
  lupino_oco: I('Lupino Oco', ['corrompido', 'gente', 'lupino'], 1.1, 1.2, 0.2, 1, 6, 'bando', mente(22, 24), [B.garra, B.bote, B.mordida], 'fera_m', gente('lupino', 'matilha', null, { elem: 'sombra', xp: 1.3 }), 'Uiva errado. A matilha escuta e chora.'),
  harpia_oca: I('Harpia Oca', ['corrompido', 'gente', 'voa'], 0.8, 1.1, 0.1, 0.6, 7, 'voo', mente(34, 12), [B.garra, at('Rasante', 'mergulho', 1.7, 6, 0.9, 12, 'pesado')], 'harpia', gente('harpia', 'noite', null, { elem: 'vento' }), 'Procura um ovo que já não lembra se teve.'),
  minotauro_oco: I('Minotauro Oco', ['corrompido', 'gente'], 2.6, 1.5, 0.8, 2.6, 4, 'investida', mente(14, 8), [G.machado, B.investida, B.pisao], 'minerio', gente('minotauro', 'caldeira', 'machado_caldeira', { elem: 'fogo', xp: 2.4 }), 'Continua cavando. Se você ficar no caminho, vira pedra também.'),
  naga_oca: I('Naga Oca', ['corrompido', 'gente'], 1.05, 1.15, 0.3, 1, 4.4, 'tocaia', mente(16, 18), [at('Mordida com veneno', 'mordida', 1, 2.4, 0.5, 2.2, 'leve', 'agua'), B.cauda, B.cuspe], 'naga', gente('naga', 'nhal', 'lanca_freixo', { elem: 'agua', xp: 1.3 }), 'Espera debaixo d’água com os olhos de fora. Conte as bolhas.'),
  sentinela_osso: I('Sentinela de Osso', ['morto'], 1, 1.1, 0.5, 1, 3.2, 'linha', mente(14, 20, { angulo: 200 }), [G.corte, G.estocada], 'tumba', gente('chacal', 'anhur', 'lanca_anhur', { elem: 'sombra' }), 'Jurou guardar a porta por mil anos. Faltam doze.'),
  espectro: I('Espectro do Brejo', ['morto', 'magia'], 0.8, 1.2, 0, 0.5, 4, 'apoio', mente(20, 20, { angulo: 360 }), [at('Toque frio', 'magia_toque', 1.1, 2.6, 0.6, 2.4, 'leve', 'sombra'), at('Soluço', 'magia_area', 1.5, 7, 1.2, 7, 'area', 'sombra')], 'espectro', gente('banshee', 'luto', null, { elem: 'sombra', res_fisico: 0.35 }), 'Aço passa quase direto. Luz, não.'),
  golem: I('Guardião de Pedra', ['construto'], 3, 1.6, 1.8, 4, 2.6, 'linha', mente(12, 6), [B.pisao, at('Punho', 'garra', 1.6, 3.4, 1, 3, 'pesado')], 'golem', { fera: 'golem', elem: 'vento', xp: 2.6 }, 'Os antigos fizeram para segurar o teto. Ninguém avisou que o teto caiu.'),
  // ——— bichos
  rato_esgoto: I('Rato de Esgoto', ['fera'], 0.28, 0.4, 0, 0.2, 4.6, 'bando', mente(9, 14, { foge: 0.3 }), [B.mordida], 'rato', { fera: 'rato_gigante', xp: 0.35 }, 'Do tamanho de um cachorro e com menos educação.'),
  lobo: I('Lobo', ['fera', 'lobo'], 0.55, 0.85, 0.05, 0.5, 6.8, 'bando', mente(22, 26, { foge: 0.25 }), [B.mordida, B.bote], 'fera_p', { fera: 'lobo', especie: 'lobo_gigante' }, 'Um aparece na frente. Os outros três, não.'),
  lobo_gigante: I('Lobo Gigante', ['fera', 'lobo'], 1.5, 1.2, 0.2, 1.4, 7.2, 'cerca', mente(26, 28), [B.mordida, B.bote, B.garra], 'fera_m', { fera: 'lobo_gigante', especie: 'lobo_gigante', xp: 1.6 }, 'Um palmo mais alto que um cavalo. Dá para ver que está pensando.'),
  javali: I('Javali-de-Ferro', ['fera'], 1.15, 1.15, 0.5, 1.6, 6, 'investida', mente(14, 16), [B.investida, B.mordida], 'fera_p', { fera: 'javali_ferro', especie: 'javali_ferro' }, 'Esfrega o lombo em minério até criar casca. Saia da frente na última hora.'),
  urso: I('Urso-Musgo', ['fera'], 2.4, 1.45, 0.6, 2.6, 5, 'linha', mente(16, 18), [B.garra, B.pisao, B.investida], 'fera_g', { fera: 'urso_musgo', especie: 'urso_musgo', xp: 2.2 }, 'Tem um jardim nas costas e um casco por baixo. Dorme trinta anos e acorda de mau humor.'),
  felino: I('Felino-da-Névoa', ['fera'], 1, 1.35, 0.1, 0.9, 7.4, 'tocaia', mente(28, 28), [B.bote, B.garra], 'fera_m', { fera: 'felino_nevoa', especie: 'felino_nevoa', xp: 1.4 }, 'Se você viu, ele deixou.'),
  serpente: I('Serpente-do-Brejo', ['fera'], 1.3, 1.25, 0.3, 1.3, 4.6, 'tocaia', mente(14, 26), [at('Mordida com veneno', 'mordida', 1.1, 2.4, 0.5, 3, 'leve', 'agua'), B.cauda, B.cuspe], 'escamas', { fera: 'serpente_brejo', especie: 'serpente_brejo', elem: 'agua', xp: 1.5 }, 'Finge ser tronco. Tronco não tem pálpebra.'),
  lagarto: I('Lagarto-de-Brasa', ['fera'], 1.5, 1.35, 0.7, 1.7, 4.8, 'linha', mente(16, 14), [B.mordida, B.cauda, at('Baforada', 'cuspe', 1.5, 5, 0.9, 8, 'area', 'fogo')], 'escamas', { fera: 'lagarto_brasa', especie: 'lagarto_brasa', elem: 'fogo', xp: 1.7 }, 'Come carvão, dorme em cinza, arrota fogueira.'),
  escorpiao: I('Escorpião-de-Cristal', ['fera'], 1.2, 1.35, 0.9, 1.6, 4.6, 'cerca', mente(16, 18), [B.garra, at('Ferrão', 'cauda', 1.8, 4.5, 0.8, 4, 'pesado', 'luz')], 'cristal', { fera: 'escorpiao_cristal', especie: 'escorpiao_cristal', elem: 'luz', xp: 1.6 }, 'De dia parece uma pedra bonita. Muita gente se abaixa para pegar.'),
  caranguejo: I('Caranguejo-Recife', ['fera', 'mar'], 1.4, 1.05, 1.3, 2, 3.2, 'linha', mente(12, 12), [B.garra, G.agarra], 'mar', { fera: 'caranguejo_recife', especie: 'caranguejo_recife', elem: 'agua' }, 'Metade bicho, metade ilha. Bata embaixo.'),
  bode: I('Bode-Trovão', ['fera'], 1.1, 1.15, 0.3, 1.5, 6.4, 'investida', mente(22, 18, { foge: 0.15 }), [B.investida, at('Estalo', 'pisao', 1.2, 6, 0.8, 4, 'area', 'raio')], 'fera_m', { fera: 'bode_trovao', especie: 'bode_trovao', elem: 'raio' }, 'Os chifres guardam trovoada velha. Não fique entre dois deles.'),
  grifo_bravo: I('Grifo Bravo', ['fera', 'voa'], 2.2, 1.4, 0.3, 1.8, 8, 'voo', mente(45, 16), [B.garra, B.bote, at('Rasante', 'mergulho', 1.8, 6, 1, 14, 'pesado')], 'fera_g', { fera: 'grifo', especie: 'grifo', elem: 'vento', xp: 2.4 }, 'Escolhe um penhasco e uma pessoa na vida. Nenhum dos dois é negociável.'),
  corvo_rei: I('Corvo-Rei', ['fera', 'voa'], 0.6, 0.95, 0, 0.4, 7, 'voo', mente(40, 14, { foge: 0.3 }), [B.garra], 'fera_p', { fera: 'corvo_rei', especie: 'corvo_rei', elem: 'sombra' }, 'Sabe contar até sete. Lembra de rostos.'),
  cervo: I('Cervo', ['fera', 'caca'], 0.4, 0.4, 0, 0.4, 8, 'passivo', mente(28, 30, { foge: 1 }), [B.investida], 'caca', { fera: 'cervo', xp: 0.3 }, 'Ouve a corda do arco antes de ouvir a flecha.'),
  boneco_treino: I('Boneco de Palha', ['treino'], 0.5, 0, 0, 9, 0, 'parado', mente(0, 0), [], null, { fera: null, xp: 0.1 }, 'Já apanhou de todo mundo no Refúgio. Não guarda mágoa.'),
};
// ——— CHEFES: vida alta e fases. fases[i].ate = fração de vida em que a fase começa.
const ch = (nome, titulo, vida, dano, arm, eq, vel, ataques, saque, o, fases, texto) => INIMIGOS_CHEFE.push([nome, { nome: titulo, tags: ['chefe', ...(o.tags || [])], vida, dano, armadura: arm, equilibrio: eq, vel, ia: 'chefe', mente: mente(40, 40, { angulo: 360 }), ataques, saque, xp: o.xp ?? 8, chefe: true, ...o, tags: ['chefe', ...(o.tags || [])], fases, texto }]);
const INIMIGOS_CHEFE = [];
const f = (ate, nome, fala, o = {}) => ({ ate, nome, fala, ...o });
ch('carcereiro', 'Ossário, o Carcereiro', 7, 0.8, 0.5, 6, 3, [G.machado, G.racha, G.agarra], 'chefe_1', { povo: 'minotauro', conjunto: 'miliciano', arma: 'machado_lenha', tags: ['rei', 'gente'], xp: 4 }, [f(1, 'Molho de chaves', 'Conto todo dia. Todo dia fecha. Hoje não vai ser você que vai me errar a conta.'), f(0.4, 'Sem lanterna', 'Apaga, então. Eu conheço isso aqui no escuro. Você não.')], 'Usa um osso para cada preso que perdeu. O colar é curto; ele tem orgulho disso.');
ch('comandante_varga', 'Comandante Varga', 11, 0.8, 0.8, 7, 4, [G.corte2, G.pesado, G.agarra, G.virote], 'chefe_1', { povo: 'humano', conjunto: 'cavaleiro_rei', arma: 'espada_falcao', tags: ['rei', 'gente'], xp: 5 }, [f(1, 'Duelo', 'Um fugitivo. Que gentileza, vir andando.'), f(0.45, 'Trombeta', 'Toquem! Toquem essa porcaria!', { invoca: ['soldado', 2] })], 'Escreve cartas carinhosas para a mãe. Queima aldeias às terças.');
ch('mae_loba', 'A Loba Oca', 14, 0.8, 0.4, 7, 7, [B.mordida, B.bote, B.garra], 'chefe_2', { fera: 'lobo_gigante', escala: 1.5, elem: 'sombra', tags: ['fera', 'corrompido', 'lobo'] }, [f(1, 'Rodeio', ''), f(0.6, 'Uivo', 'O uivo dela chega atrasado, como um eco.', { invoca: ['lobo', 3] }), f(0.25, 'Fome', '')], 'Era a loba-mãe da matilha de Vargo. Comeu do que os Colhedores deixaram.');
ch('forja_viva', 'Fornalha', 16, 1.2, 1.4, 12, 3, [B.pisao, at('Martelo de brasa', 'garra', 1.7, 3.6, 1, 4, 'pesado', 'fogo'), at('Jorro', 'cuspe', 1.4, 6, 1.1, 14, 'distancia', 'fogo')], 'chefe_2', { fera: 'golem', escala: 1.4, elem: 'fogo', tags: ['construto'] }, [f(1, 'Carvão', ''), f(0.5, 'Fole', 'O peito abre. Dentro, alguém deixou o fogo aceso há cem anos.', { exposto: true })], 'Construída para forjar o que mão nenhuma aguentava segurar. Terminou a corrente e nunca recebeu ordem de parar.');
ch('rainha_oca', 'Mãe das Ocas', 15, 1.05, 0.3, 6, 7.5, [B.garra, at('Rasante', 'mergulho', 1.9, 5, 1, 16, 'pesado'), at('Grito de vidro', 'magia_area', 1.5, 8, 1.2, 9, 'area', 'vento')], 'chefe_3', { povo: 'harpia', conjunto: 'noite', escala: 1.35, elem: 'vento', tags: ['corrompido', 'voa', 'gente'] }, [f(1, 'No ar', 'Vocês contaram os ovos errado. Falta um. Sempre falta um.'), f(0.4, 'Asa quebrada', 'Devolve. Devolve. Devolve.', { chao: true })], 'Chocou ovos vazios três invernos seguidos.');
ch('capataz_ruivo', 'Dom Fulgêncio, o Domador', 13, 1.2, 0.8, 7, 4.4, [G.estocada, G.varrida, at('Laço', 'magia_lancar', 0.8, 6, 0.9, 12, 'agarrar')], 'chefe_2', { povo: 'humano', conjunto: 'rota', arma: 'lanca_guarda', montado: 'cavalo', tags: ['rei', 'gente'] }, [f(1, 'A cavalo', 'Todo bicho tem um preço, um freio ou uma cova.'), f(0.5, 'A pé', 'Some, então, seu ingrato! ...O cavalo. Falei com o cavalo.', { desmonta: true })], 'Vende sela para quem não quer ser montado.');
ch('juiz_sem_peso', 'Juiz Sem Peso', 17, 1.3, 0.6, 8, 3.8, [G.estocada, G.varrida, at('Sentença', 'magia_area', 1.8, 8, 1.4, 8, 'area', 'sombra')], 'chefe_3', { povo: 'chacal', conjunto: 'anhur', arma: 'lanca_anhur', escala: 1.3, elem: 'sombra', tags: ['morto', 'gente'] }, [f(1, 'Audiência', 'Nome. Data. Culpa.'), f(0.5, 'Recurso negado', 'Todos os que mentem são pesados duas vezes.', { invoca: ['sentinela_osso', 2] })], 'Quando roubaram o peso da balança, continuou julgando. Condena todo mundo desde então.');
ch('afogado', 'O Afogado', 17, 1.3, 0.5, 9, 3.6, [B.garra, at('Onda de lodo', 'magia_area', 1.6, 7, 1.2, 9, 'area', 'agua'), G.agarra], 'chefe_3', { povo: 'humano', conjunto: 'luto', escala: 1.7, elem: 'agua', tags: ['morto'] }, [f(1, 'Raso', 'O sino... quem tocou o sino...'), f(0.55, 'Fundo', '', { alaga: true }), f(0.2, 'Fôlego', 'Eu só queria casar com ela.')], 'O padre da Capela Afundada. Trancou a porta por dentro na noite da enchente.');
ch('quebra_quilha', 'Quebra-Quilha', 18, 1.3, 1.5, 12, 3.4, [B.garra, B.pisao, G.agarra, B.cuspe], 'chefe_3', { fera: 'caranguejo_recife', escala: 2.4, elem: 'agua', tags: ['fera', 'mar'] }, [f(1, 'Maré baixa', ''), f(0.4, 'Casco rachado', '', { exposto: true })], 'Tem três mastros presos nas costas e um capitão ainda amarrado num deles.');
ch('feitor_brasa', 'O Feitor', 19, 0.95, 1.2, 11, 4, [G.machado, G.racha, B.investida, at('Chicote de fogo', 'magia_lancar', 1.4, 4, 0.8, 8, 'distancia', 'fogo')], 'chefe_4', { povo: 'minotauro', conjunto: 'caldeira', arma: 'machado_caldeira', escala: 1.2, elem: 'fogo', tags: ['rei', 'gente'] }, [f(1, 'Turno', 'Pausa? Quem falou em pausa?'), f(0.5, 'Hora extra', 'Eu também fui preso aqui! E olha onde cheguei!', { invoca: ['minotauro_oco', 1] })], 'O único minotauro que ganhou chave. Bramor o chamava de irmão.');
ch('ferrolho', 'Capitã Ferrolho', 18, 1.35, 0.7, 8, 5, [G.adaga, G.corte2, at('Dança de facas', 'ataque_adagas_4', 1.9, 6, 0.7, 2.6, 'pesado'), at('Faca lançada', 'arremessar', 0.9, 3, 0.5, 18, 'distancia')], 'chefe_lia', { povo: 'humano', conjunto: 'cavaleiro_rei', arma: 'adagas_lia', tags: ['rei', 'gente', 'poupavel'], xp: 6 }, [f(1, 'Dever', 'Eu nunca perdi um preso. Você é uma conta em aberto.'), f(0.6, 'Dor de cabeça', 'Para. Para de assobiar. Quem é que está assobiando?!'), f(0.25, 'Rachadura', 'Eu tinha... tinha uma barca. Por que eu tinha uma barca?')], 'Chegou à fortaleza aos nove anos. O rei comeu primeiro o nome, depois o cheiro do rio, depois o pai.');
ch('malaquias', 'Malaquias, o Mestre da Colheita', 20, 1.4, 0.5, 8, 3.8, [at('Lança violeta', 'magia_lancar', 1.3, 2.8, 0.7, 24, 'distancia', 'sombra'), at('Correntes', 'magia_area', 1.2, 8, 1.2, 14, 'agarrar', 'sombra'), at('Relâmpago preso', 'magia_area', 1.7, 6, 1.1, 10, 'area', 'raio')], 'chefe_5', { povo: 'elfo', conjunto: 'inquisidor', arma: 'cajado_luto', elem: 'sombra', tags: ['rei', 'gente', 'magia'] }, [f(1, 'Aula', 'Observe. Cada um de vocês é uma vela. Eu apenas inventei o castiçal.'), f(0.6, 'Espelhos', 'Qual de nós está sangrando? Conte de novo.', { copias: 2 }), f(0.25, 'Pavio', 'Não, não, essa é a minha! Essa luz é MINHA!')], 'Já foi curandeiro. Descobriu como tirar a dor de alguém. Depois descobriu que dava para guardar.');
ch('rei_voraz', 'Aldemar, o Rei Voraz', 24, 0.85, 1, 12, 4, [G.corte2, G.pesado, at('Mordida de lume', 'magia_canal', 1.6, 7, 1.1, 6, 'agarrar', 'sombra'), at('Corrente do dragão', 'pesado_lanca', 1.8, 6, 1, 8, 'pesado', 'fogo')], 'chefe_rei', { povo: 'humano', conjunto: 'cavaleiro_rei', arma: 'espada_boca', escala: 1.12, elem: 'sombra', tags: ['rei', 'gente', 'poupavel'], xp: 10 }, [f(1, 'Banquete', 'Sente-se. Faz tanto tempo que ninguém janta comigo de pé.'), f(0.65, 'Fome', 'Você tem ideia do que é ter fome com a boca cheia?', { cura: 0.05 }), f(0.3, 'O homem', 'Só mais um inverno. Eu só pedi... mais um inverno.')], 'No Inverno Sem Fim, deu o próprio prato aos filhos dos outros. Depois os próprios filhos morreram. Então ele jurou que nunca mais faltaria nada — a ele.');
ch('vorhaz', 'Vorhaz', 27, 0.55, 1.2, 20, 9, [B.mordida, B.garra, B.cauda, at('Sopro', 'sopro', 2.2, 9, 1.8, 26, 'area', 'fogo'), at('Rasante em chamas', 'rasante', 2, 12, 2, 40, 'area', 'fogo'), B.pisao], 'chefe_dragao', { fera: 'vorhaz', elem: 'fogo', tags: ['fera', 'dragao', 'voa', 'poupavel'], xp: 12 }, [f(1, 'Acorrentado', '', { correntes: 3 }), f(0.66, 'Primeiro voo', 'Trezentos anos. As asas ainda sabem.', { voa: true }), f(0.33, 'Cinza e memória', 'Você também usou ferro. Então sabe.', { chao: true })], 'Não foi ele que queimou o mundo. Foi quem segurava a corrente.');
for (const [id, d] of INIMIGOS_CHEFE) INIMIGOS[id] = d;
for (const [id, d] of Object.entries(INIMIGOS)) d.id = id;

/* Jeito de lutar, lido por js/ia.js (pelo id). guarda | bloqueador | agressivo | lanceiro | atirador | mago.
   hab = habilidade de criatura/bruto: investida (corre em linha), bote (salta), pisao (área em volta). */
const JEITOS = {
  bloqueador: ['escudeiro', 'soldado', 'sentinela_osso', 'cavaleiro_boca', 'comandante_varga', 'caranguejo'],
  agressivo: ['bandido', 'bruto', 'corsario', 'saqueador', 'oco', 'lupino_oco', 'batedor', 'rato_esgoto', 'mastim', 'lobo'],
  lanceiro: ['lanceiro', 'naga_oca', 'capataz_ruivo'],
};
const HABILIDADE_CRIATURA = { javali: 'investida', bode: 'investida', bruto: 'investida', minotauro_oco: 'investida', lobo: 'bote', lobo_gigante: 'bote', felino: 'bote', lupino_oco: 'bote', mastim: 'bote', urso: 'pisao', golem: 'pisao', lagarto: 'pisao' };
export const jeitoDe = id => Object.keys(JEITOS).find(k => JEITOS[k].includes(id)) || 'guarda';
export const habilidadeDe = id => HABILIDADE_CRIATURA[id] || null;

export const POPULACAO = {
  campina: { dia: [['bandido', 3, 2, 3], ['soldado', 3, 2, 3], ['javali', 2, 1, 2], ['cervo', 4, 2, 4], ['lobo', 1, 2, 3]], noite: [['lobo', 4, 3, 4], ['bandido', 3, 2, 4], ['oco', 2, 2, 3], ['batedor', 1, 1, 1]] },
  floresta: { dia: [['cervo', 4, 2, 5], ['lobo', 3, 3, 4], ['javali', 2, 1, 3], ['bandido_arco', 2, 1, 2], ['urso', 1, 1, 1]], noite: [['felino', 3, 1, 2], ['lobo_gigante', 2, 1, 2], ['lupino_oco', 2, 2, 3], ['corvo_rei', 2, 3, 5]] },
  picos: { dia: [['bode', 4, 2, 4], ['grifo_bravo', 1, 1, 1], ['soldado', 2, 2, 4], ['harpia_oca', 2, 1, 3]], noite: [['lobo_gigante', 3, 2, 3], ['harpia_oca', 3, 2, 3], ['golem', 1, 1, 1]] },
  costa: { dia: [['corsario', 3, 2, 4], ['caranguejo', 3, 1, 3], ['besteiro', 1, 2, 2], ['cervo', 2, 2, 3]], noite: [['corsario', 3, 3, 4], ['caranguejo', 3, 2, 4], ['oco', 2, 2, 4]] },
  pantano: { dia: [['serpente', 3, 1, 2], ['naga_oca', 2, 1, 2], ['oco', 2, 2, 4], ['urso', 1, 1, 1]], noite: [['espectro', 4, 1, 3], ['naga_oca', 3, 2, 3], ['oco', 3, 3, 5], ['corvo_rei', 1, 3, 5]] },
  deserto: { dia: [['escorpiao', 3, 1, 2], ['saqueador', 3, 2, 4], ['inquisidor', 1, 1, 2], ['cacador_premio', 1, 1, 1]], noite: [['sentinela_osso', 4, 2, 4], ['escorpiao', 2, 1, 3], ['felino', 1, 1, 1]] },
  brasas: { dia: [['lagarto', 4, 1, 3], ['minotauro_oco', 2, 1, 2], ['cavaleiro_boca', 1, 1, 2], ['bruto', 1, 1, 2]], noite: [['lagarto', 3, 2, 3], ['minotauro_oco', 3, 1, 2], ['colhedor', 2, 1, 2]] },
};
// ——— SAQUE. Cada linha: [item | '@equip' | '@veste' | '@arma' | '@ouro' | '@bau:x', chance, min, max]. '@veste' = peça da roupa que o inimigo usa.
export const SAQUES = {
  guarda: [['@ouro', 1, 2, 6], ['@veste', 0.35], ['@arma', 0.2], ['pao_duro', 0.4, 1, 2], ['pano', 0.4, 1, 2]],
  soldado: [['@ouro', 1, 5, 14], ['@veste', 0.22], ['@arma', 0.14], ['ferro', 0.35, 1, 2], ['pao_duro', 0.25, 1, 1], ['pocao_vida', 0.1, 1, 1], ['pano', 0.3, 1, 2]],
  arqueiro: [['@ouro', 1, 4, 12], ['flecha', 0.9, 4, 9], ['@veste', 0.2], ['@arma', 0.14], ['pena', 0.4, 1, 3], ['madeira', 0.3, 1, 2]],
  bandido: [['@ouro', 1, 6, 18], ['@veste', 0.2], ['@arma', 0.12], ['faca_arremesso', 0.25, 1, 3], ['carne_assada', 0.2, 1, 1], ['couro', 0.3, 1, 2]],
  corsario: [['@ouro', 1, 10, 26], ['@veste', 0.2], ['@arma', 0.1], ['sal', 0.5, 1, 3], ['bomba_fumaca', 0.2, 1, 2], ['oleo_fogo', 0.12, 1, 1]],
  saqueador: [['@ouro', 1, 12, 34], ['cobre', 0.4, 1, 2], ['@equip', 0.12], ['antidoto', 0.2, 1, 1]],
  capitao: [['@ouro', 1, 30, 60], ['@veste', 0.8], ['@arma', 0.5], ['pocao_vida', 0.7, 1, 2], ['aco', 0.4, 1, 2]],
  inquisidor: [['@ouro', 1, 10, 24], ['@veste', 0.22], ['pocao_lume', 0.35, 1, 1], ['essencia_sombra', 0.18, 1, 1]],
  cavaleiro: [['@ouro', 1, 24, 50], ['@veste', 0.3], ['@arma', 0.12], ['aco', 0.6, 1, 3], ['pocao_vida_forte', 0.25, 1, 1]],
  oco: [['pano', 0.5, 1, 2], ['osso', 0.3, 1, 1], ['cogumelo_lume', 0.15, 1, 1], ['@ouro', 0.25, 1, 6]],
  rato: [['carne_assada', 0.05, 1, 1], ['osso', 0.2, 1, 1]],
  caca: [['carne_crua', 1, 1, 2], ['couro', 0.9, 1, 2], ['osso', 0.4, 1, 1], ['isca_carne', 0.7, 1, 2]],
  fera_p: [['carne_crua', 0.6, 1, 1], ['couro', 0.7, 1, 2], ['presa', 0.3, 1, 2], ['isca_carne', 0.4, 1, 1], ['osso', 0.3, 1, 1]],
  fera_m: [['couro', 0.9, 1, 3], ['garra', 0.5, 1, 2], ['presa', 0.4, 1, 2], ['couro_curtido', 0.2, 1, 1]],
  fera_g: [['couro', 1, 2, 4], ['garra', 0.8, 1, 3], ['couro_curtido', 0.5, 1, 2], ['osso', 0.7, 1, 3]],
  harpia: [['pena', 1, 2, 5], ['garra', 0.4, 1, 2], ['essencia_vento', 0.12, 1, 1], ['@veste', 0.1]],
  naga: [['escama', 0.7, 1, 3], ['veneno_brejo', 0.25, 1, 1], ['seda', 0.25, 1, 1], ['@veste', 0.1]],
  escamas: [['escama', 0.9, 1, 4], ['presa', 0.4, 1, 2], ['couro_curtido', 0.3, 1, 1], ['cinza_viva', 0.12, 1, 1]],
  cristal: [['escama', 0.5, 1, 2], ['isca_pedra', 0.3, 1, 1], ['essencia_luz', 0.15, 1, 1]],
  mar: [['sal', 0.8, 1, 4], ['escama', 0.5, 1, 2], ['essencia_agua', 0.12, 1, 1]],
  tumba: [['osso', 0.8, 1, 3], ['cobre', 0.45, 1, 2], ['@ouro', 0.6, 8, 24], ['essencia_sombra', 0.08, 1, 1]],
  espectro: [['essencia_sombra', 0.22, 1, 1], ['pano', 0.4, 1, 2], ['seda', 0.2, 1, 1]],
  minerio: [['ferro', 0.8, 1, 4], ['obsidiana', 0.4, 1, 2], ['cinza_viva', 0.3, 1, 1], ['@veste', 0.1]],
  golem: [['coracao_golem', 0.35, 1, 1], ['ferro', 1, 2, 5], ['cobre', 0.4, 1, 2]],
  chefe_1: [['@ouro', 1, 60, 90], ['@equip', 1], ['@veste', 1], ['pocao_vida', 1, 2, 2]],
  chefe_2: [['@ouro', 1, 140, 200], ['@equip', 1], ['@equip', 0.6], ['garra', 0.6, 2, 4], ['essencia_vento', 0.3, 1, 1]],
  chefe_3: [['@ouro', 1, 220, 320], ['@equip', 1], ['@equip', 0.8], ['essencia_agua', 0.6, 1, 2], ['essencia_sombra', 0.6, 1, 2]],
  chefe_4: [['@ouro', 1, 340, 460], ['@equip', 1], ['@equip', 1], ['essencia_fogo', 1, 2, 3], ['obsidiana', 1, 2, 4]],
  chefe_5: [['@ouro', 1, 420, 560], ['@equip', 1], ['@equip', 1], ['essencia_raio', 1, 2, 3], ['lasca_corrente', 1, 1, 1]],
  chefe_lia: [['@ouro', 1, 60, 80], ['lasca_corrente', 1, 1, 1]],
  chefe_rei: [['@ouro', 1, 900, 1200], ['espada_boca', 1, 1, 1], ['selo_real', 1, 1, 1], ['lasca_corrente', 1, 3, 3]],
  chefe_dragao: [['@equip', 1], ['@equip', 1], ['lanca_vorhaz', 1, 1, 1]],
  bau_comum: [['@ouro', 1, 8, 30], ['@equip', 0.3], ['pocao_vida', 0.35, 1, 1], ['ferro', 0.3, 1, 2], ['pano', 0.3, 1, 3], ['pocao_lume', 0.2, 1, 1]],
  bau_raro: [['@ouro', 1, 40, 110], ['@equip', 1], ['pocao_vida', 0.6, 1, 2], ['aco', 0.4, 1, 2], ['essencia_luz', 0.15, 1, 1]],
  bau_lendario: [['@ouro', 1, 160, 320], ['@equip', 1], ['@equip', 1], ['pocao_vida_forte', 0.8, 1, 2], ['essencia_raio', 0.5, 1, 2]],
};
// peso das raridades do '@equip' por fonte
export const PESO_RARIDADE = { comum: 58, incomum: 28, raro: 11, epico: 2.7, lendario: 0.3 };

export function calcInimigo(id, nivel, { elite = false, vidaMult = 1, danoMult = 1 } = {}) {
  const d = INIMIGOS[id]; if (!d) throw new Error('Inimigo desconhecido: ' + id);
  const e = elite ? 1.6 : 1, vida = Math.round(VIDA_BASE * d.vida * escVida(nivel) * vidaMult * e);
  return { id, nome: d.nome, nivel, vida, vidaMax: vida, dano: +(DANO_BASE * d.dano * escDano(nivel) * danoMult * (elite ? 1.2 : 1)).toFixed(1), armadura: +(22 * d.armadura * esc(nivel)).toFixed(1), equilibrio: Math.round(30 * d.equilibrio * e), elem: d.elem || 'fisico', tags: d.tags, vel: d.vel, ia: d.ia, mente: d.mente, ataques: d.ataques, fases: d.fases || null, chefe: !!d.chefe, elite, time: d.tags.includes('rei') ? 'rei' : d.tags.includes('fera') ? 'fera' : 'rei' };
}
// ——— BESTIÁRIO: progresso por abates/domas libera texto e dica de fraqueza (regras.bestiario()).
export const BESTIARIO_DEGRAUS = { texto: 1, saque: 5, fraqueza: 10 };
export const DICAS_INIMIGO = { rei: 'Fora de formação, valem metade. Separe-os.', bandido: 'Derrube o chefe do bando e os outros correm.', corrompido: 'Luz fere mais. Às vezes, também acalma.', morto: 'Óleo de Ermida no fio e paciência.', fera: 'Observe antes: toda fera avisa.', construto: 'Bata na rachadura que brilha.', chefe: 'Ele repete. Você aprende.', magia: 'Interrompa a mão antes que a palavra termine.', voa: 'Flecha, gancho ou raiva: traga para o chão.', mar: 'Raio na água pega dois.' };
