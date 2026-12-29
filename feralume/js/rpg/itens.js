// ITENS — roupas (por conjunto), armas, consumíveis, materiais, itens de missão.
// ITENS[id] = { id, nome, tipo:'roupa'|'arma'|'consumivel'|'material'|'missao'|'amuleto', visual, raridade, nivel, preco, desc, ... }
//   roupa: slot, conjunto, peso, armadura   |  arma: arma (tipo de luta), maos, dano, vel (golpes/s), alcance (m), elem?, efeito?
//   consumivel: uso {cura,folego,energia,veneno,bomba,isca...}
// CONJUNTOS[id] = nome, bônus de 3 e 5 peças, `desenho` (guia de arte medieval para o agente de roupas), povos que costuram.
// Instância no inventário (feita por Regras.criarItem): { uid, id, nivel, raridade, melhoria:0..5, afixos:[{stat,valor}] }
import { esc } from './nucleo.js';
export const SLOTS = ['cabeca', 'torso', 'maos', 'pernas', 'pes', 'costas', 'cinto', 'amuleto', 'arma', 'arma2'];
export const PESO_SLOT = { cabeca: 0.18, torso: 0.36, maos: 0.12, pernas: 0.18, pes: 0.1, costas: 0.04, cinto: 0.02 };
export const PESOS = { leve: { nome: 'Leve', armadura: 0.62, furtividade: 0, esquiva: 0 }, medio: { nome: 'Médio', armadura: 1, furtividade: -0.02, esquiva: 0.03 }, pesado: { nome: 'Pesado', armadura: 1.45, furtividade: -0.05, esquiva: 0.07 } };
const K = (nome, nivel, raridade, peso, desenho, b3, b5, pecas) => ({ nome, nivel, raridade, peso, desenho, bonus: { 3: b3, 5: b5 }, pecas });
export const CONJUNTOS = {
  prisioneiro: K('Trapos da Masmorra', 1, 'comum', 'leve', 'camisão de estopa rasgado, corda na cintura, panos nos pés, marcas de ferrugem', {}, {}, { torso: 'Camisão de Estopa', pernas: 'Calça Remendada', pes: 'Panos nos Pés' }),
  mateiro: K('Mateiro', 2, 'comum', 'leve', 'túnica de lã verde-musgo, gibão de couro engraxado, capuz com pala, perneiras amarradas', { velFurtiva: 0.08 }, { faro: 0.2, precisao: 0.08 }, { cabeca: 'Capuz de Lã', torso: 'Gibão de Couro', maos: 'Braceleiras de Arqueiro', pernas: 'Calças de Lã Grossa', pes: 'Botas de Mateiro', costas: 'Capa Curta de Chuva', cinto: 'Cinto de Bolsas' }),
  miliciano: K('Miliciano', 2, 'comum', 'medio', 'gambeson acolchoado cor de linho, chapéu de ferro de aba larga, cota curta gasta', { equilibrio: 0.08 }, { vidaMax: 0.06, bloqueio: 0.08 }, { cabeca: 'Chapéu de Ferro', torso: 'Gambeson Acolchoado', maos: 'Luvas de Couro Grosso', pernas: 'Calças com Joelheira', pes: 'Botas Ferradas', costas: 'Manto de Vigia', cinto: 'Cinto de Espada' }),
  erudito: K('Erudito', 2, 'comum', 'leve', 'túnica longa de lã azul-cinza manchada de tinta, coifa de linho, sobrecapa com bolso de livro', { energiaMax: 0.06 }, { recarga: -0.06, danoPoder: 0.06 }, { cabeca: 'Coifa de Linho', torso: 'Túnica de Copista', maos: 'Punhos de Linho', pernas: 'Calças Simples', pes: 'Sapatos de Couro Mole', costas: 'Sobrecapa de Estudo', cinto: 'Cordão com Tinteiro' }),
  sombra: K('Sem Rosto', 4, 'incomum', 'leve', 'couro preto fosco sem metal à vista, pano no rosto, costuras por dentro', { furtividade: 0.06 }, { danoFurtivo: 0.12, danoCostas: 0.08 }, { cabeca: 'Capuz e Véu', torso: 'Colete Sem Brilho', maos: 'Luvas de Dedo Livre', pernas: 'Calças Justas de Lã Preta', pes: 'Botas de Sola de Feltro', costas: 'Capa de Meia-Noite', cinto: 'Cinto de Lâminas' }),
  andarilho: K('Andarilho', 3, 'comum', 'leve', 'gibão listrado desbotado, manto de retalhos, chapéu de feltro com pena', { preco: -0.03 }, { velAtaque: 0.05, regenFolego: 0.1 }, { cabeca: 'Chapéu de Feltro', torso: 'Gibão de Retalhos', maos: 'Mitenes de Viagem', pernas: 'Calças Listradas', pes: 'Botas de Estrada', costas: 'Manto de Remendos', cinto: 'Cinto com Guizos' }),
  soldado_rei: K('Soldado da Coroa', 5, 'comum', 'medio', 'cota de malha até a coxa, tabardo vermelho-sangue com boca dourada aberta, elmo de nasal', { bloqueio: 0.05 }, { armadura: 0.08 }, { cabeca: 'Elmo de Nasal', torso: 'Cota e Tabardo do Rei', maos: 'Manoplas de Malha', pernas: 'Calças de Malha', pes: 'Botas de Marcha', costas: 'Capa de Soldado', cinto: 'Cinto da Guarda' }),
  bandido: K('Salteador', 6, 'comum', 'leve', 'peças que não combinam: gibão de outro, coifa de malha furada, pele de cabra no ombro', { ouro: 0.08 }, { crit: 0.04, danoCostas: 0.08 }, { cabeca: 'Coifa Furada', torso: 'Gibão Roubado', maos: 'Tiras de Couro', pernas: 'Calças Encardidas', pes: 'Botas Desparelhadas', costas: 'Pele de Cabra', cinto: 'Corda e Fivela' }),
  sylvaren: K('Bordado de Sylvaren', 9, 'raro', 'leve', 'lã fina verde-escura com bordado de linha crua contando uma família; couro moldado a vapor', { precisao: 0.08, furtividade: 0.04 }, { danoArma: 0.06, velFurtiva: 0.12 }, { cabeca: 'Capuz Bordado', torso: 'Túnica da Família', maos: 'Braceleiras de Vapor', pernas: 'Calças de Tear', pes: 'Botas Sem Som', costas: 'Manto que Conta', cinto: 'Faixa de Nós' }),
  matilha: K('Pele da Matilha', 11, 'raro', 'medio', 'peles cruas costuradas com tendão, dentes trocados entre irmãos, ombreira de osso', { sangria: 0.08 }, { corrida: 0.06, danoCorrida: 0.12 }, { cabeca: 'Gorro de Orelhas', torso: 'Peitoral de Peles', maos: 'Garras de Osso', pernas: 'Saiote de Couro Cru', pes: 'Envoltas de Pele', costas: 'Pele do Avô', cinto: 'Cinto de Dentes' }),
  korrun: K('Aço de Korrun', 14, 'raro', 'pesado', 'brunea de lamelas escuras rebitadas em couro, mitenes de aço, fivelas gravadas a cinzel', { equilibrio: 0.12 }, { armadura: 0.12, res_fogo: 0.1 }, { cabeca: 'Elmo de Fornada', torso: 'Brunea de Lamelas', maos: 'Mitenes de Aço', pernas: 'Saia de Malha', pes: 'Botas de Mina', costas: 'Manto de Fuligem', cinto: 'Cinto de Ferramentas' }),
  noite: K('Pena-Noite', 16, 'raro', 'leve', 'couro fino e penas negras em camadas, correias cruzadas, bico de ferro na testa', { danoAereo: 0.1 }, { velAtaque: 0.05, quedaDano: 0.3 }, { cabeca: 'Tiara de Bico', torso: 'Corselete de Penas', maos: 'Garras de Ferro', pernas: 'Saiote de Penas', pes: 'Botas de Rochedo', costas: 'Capa de Penas', cinto: 'Correia Cruzada' }),
  rota: K('Rota Longa', 12, 'raro', 'medio', 'couro cru tingido de ferrugem, lã trançada com contas de cada parada, barda leve nos flancos', { folegoMax: 0.06 }, { danoCorrida: 0.15, regenFolego: 0.12 }, { cabeca: 'Faixa de Contas', torso: 'Peitoral de Rota', maos: 'Braceleiras Trançadas', pernas: 'Perneiras de Rota', pes: 'Botas de Estribo', costas: 'Manta de Viagem', cinto: 'Cinto de Aljava' }),
  corsario: K('Maréalta', 15, 'incomum', 'medio', 'lona encerada, gibão com cabos trançados, gorro de lã grossa, conchas costuradas', { res_agua: 0.08 }, { esquivaCusto: -0.1, danoContra: 0.1 }, { cabeca: 'Gorro de Bordo', torso: 'Gibão Encerado', maos: 'Luvas de Rede', pernas: 'Calças de Lona', pes: 'Botas de Convés', costas: 'Capa de Salitre', cinto: 'Faixa de Cabos' }),
  inquisidor: K('Inquisidor', 18, 'raro', 'medio', 'sobreveste cinza de cânhamo, coifa de malha, máscara de ferro sem boca, correntes finas', { res_sombra: 0.08 }, { danoPoder: 0.08, quebraGuarda: 0.1 }, { cabeca: 'Máscara Sem Boca', torso: 'Sobreveste Cinza', maos: 'Luvas de Interrogar', pernas: 'Calças de Malha Fina', pes: 'Botas Silenciosas', costas: 'Capa de Cinza', cinto: 'Cinto de Correntes' }),
  nhal: K('Escama de Nhal', 20, 'raro', 'medio', 'seda crua verde-água, escamas de bronze fosco, colares de frasco', { veneno: 0.1 }, { curaRecebida: 0.12, regenVida: 0.002 }, { cabeca: 'Diadema de Bronze', torso: 'Corselete de Escamas', maos: 'Pulseiras de Frasco', pernas: 'Saia de Juncos', pes: 'Sandálias de Junco', costas: 'Véu de Lodo', cinto: 'Cinto de Boticário' }),
  luto: K('Luto Antigo', 21, 'raro', 'leve', 'linho cinza comido de umidade, renda feita à mão, fita de luto com nomes', { res_sombra: 0.08 }, { danoPoder: 0.08, furtividade: 0.06 }, { cabeca: 'Véu de Luto', torso: 'Corpete de Velório', maos: 'Mitenes de Renda', pernas: 'Saia de Névoa', pes: 'Sapatos de Enterro', costas: 'Xale dos Nomes', cinto: 'Fita de Luto' }),
  anhur: K('Guarda de Anhur', 24, 'raro', 'medio', 'linho branco plissado, gola larga de contas e cobre, couro negro encerado', { danoMorto: 0.1 }, { crit: 0.05, res_luz: 0.08 }, { cabeca: 'Pano de Vigília', torso: 'Gola de Cobre', maos: 'Braceletes de Escriba', pernas: 'Saiote de Linho', pes: 'Sandálias de Necrópole', costas: 'Manto de Areia', cinto: 'Cinto de Plaquetas' }),
  oru: K('Terra de Oru', 22, 'raro', 'pesado', 'gambeson ocre, ombreira de couro fervido com marcas de arena, manta tecida em capim', { danoContra: 0.1 }, { danoArma: 0.08, danoChefe: 0.08 }, { cabeca: 'Aro de Juba', torso: 'Couraça de Arena', maos: 'Manoplas de Pugilato', pernas: 'Saiote de Couro Fervido', pes: 'Tornozeleiras', costas: 'Manta de Capim', cinto: 'Bolsa de Terra' }),
  ermida: K('Ordem da Ermida', 27, 'epico', 'pesado', 'sobreveste de lã branca remendada sobre malha polida, capuz fundo, sol costurado torto', { res_luz: 0.1, curaRecebida: 0.05 }, { armadura: 0.1, danoCorrompido: 0.12 }, { cabeca: 'Capuz de Penitente', torso: 'Sobreveste da Ermida', maos: 'Manoplas de Vigília', pernas: 'Calças de Malha Clara', pes: 'Botas de Peregrino', costas: 'Manto Remendado', cinto: 'Cordão de Três Nós' }),
  caldeira: K('Caldeira', 30, 'epico', 'pesado', 'placas grossas de ferro escuro sobre avental de couro queimado, correntes de carga', { quebraGuarda: 0.1 }, { vidaMax: 0.1, danoPesado: 0.12 }, { cabeca: 'Testeira de Ferro', torso: 'Avental de Placas', maos: 'Manoplas de Carga', pernas: 'Saiote de Ferro', pes: 'Botas de Escória', costas: 'Corrente de Ombro', cinto: 'Cinto de Guincho' }),
  fenda: K('Sangue da Fenda', 32, 'epico', 'leve', 'couro vinho rachado de calor, pergaminho costurado no forro, fechos de obsidiana', { res_fogo: 0.12 }, { danoPoder: 0.12, custoPoder: -0.08 }, { cabeca: 'Tiara de Obsidiana', torso: 'Colete de Cláusulas', maos: 'Luvas de Lacre', pernas: 'Saia de Cinza', pes: 'Botas de Brasa', costas: 'Capa de Pergaminho', cinto: 'Cinto de Selos' }),
  cavaleiro_rei: K('Cavaleiro da Boca', 33, 'epico', 'pesado', 'cota dupla com placas de transição, elmo fechado com fenda, sobreveste negra e vermelha', { armadura: 0.06 }, { bloqueio: 0.12, danoPesado: 0.1 }, { cabeca: 'Elmo de Fenda', torso: 'Placas e Sobreveste Negra', maos: 'Manoplas Articuladas', pernas: 'Coxotes e Malha', pes: 'Sapatos de Ferro', costas: 'Capa Negra da Boca', cinto: 'Talabarte Real' }),
  liberto: K('Os Libertos', 35, 'lendario', 'medio', 'uma peça de cada povo, costurada no Refúgio; elos de corrente aberta no peito', { vidaMax: 0.06, folegoMax: 0.06 }, { danoArma: 0.1, danoPoder: 0.1, danoChefe: 0.1 }, { cabeca: 'Capuz dos Catorze Povos', torso: 'Cota de Elos Abertos', maos: 'Pulsos Sem Ferro', pernas: 'Calças de Doze Mãos', pes: 'Botas da Volta', costas: 'Manto dos Nomes', cinto: 'Cinto de Corrente Partida' }),
};
const DESC_SLOT = { cabeca: 'cobre a cabeça', torso: 'protege o peito', maos: 'protege as mãos', pernas: 'protege as pernas', pes: 'calça os pés', costas: 'cai pelos ombros', cinto: 'segura o que você carrega' };
export const ITENS = {};
const PRECO_R = { comum: 1, incomum: 1.8, raro: 3.2, epico: 6, lendario: 12 };
export const precoBase = (nivel, r, k = 1) => Math.max(1, Math.round((14 + 9 * nivel) * PRECO_R[r] * k));
for (const [c, j] of Object.entries(CONJUNTOS)) for (const [slot, nome] of Object.entries(j.pecas)) {
  const id = `${c}_${slot}`;
  ITENS[id] = { id, nome, tipo: 'roupa', slot, conjunto: c, peso: j.peso, visual: id, raridade: j.raridade, nivel: j.nivel, empilha: false,
    armadura: +(30 * PESO_SLOT[slot] * PESOS[j.peso].armadura).toFixed(2), preco: precoBase(j.nivel, j.raridade, 0.5 + PESO_SLOT[slot] * 2), desc: `${j.nome}: ${DESC_SLOT[slot]}.` };
}
// tipos de luta (iguais aos do Animador). vel = golpes por segundo no combo leve; pesado = multiplicador; atributo = quem escala.
export const TIPOS_ARMA = {
  espada: { nome: 'Espada', maos: 1, vel: 1.45, mult: 1, pesado: 1.9, alcance: 2.1, guarda: 1, atributo: 'forca', folego: 7 },
  duas: { nome: 'Duas lâminas', maos: 2, vel: 1.95, mult: 0.78, pesado: 2, alcance: 1.9, guarda: 0.8, atributo: 'destreza', folego: 6 },
  adagas: { nome: 'Adagas', maos: 2, vel: 2.3, mult: 0.64, pesado: 2.2, alcance: 1.5, guarda: 0.6, atributo: 'destreza', folego: 5 },
  lanca: { nome: 'Lança', maos: 2, vel: 1.25, mult: 1.12, pesado: 1.8, alcance: 3, guarda: 1, atributo: 'instinto', folego: 8 },
  machado: { nome: 'Machado e maça', maos: 1, vel: 1.05, mult: 1.36, pesado: 2.1, alcance: 2.1, guarda: 1.6, atributo: 'vigor', folego: 10 },
  cajado: { nome: 'Cajado', maos: 2, vel: 1.3, mult: 1, pesado: 1.9, alcance: 2.4, guarda: 0.8, atributo: 'espirito', folego: 6, distancia: 16 },
  arco: { nome: 'Arco', maos: 2, vel: 0.95, mult: 1.45, pesado: 2, alcance: 45, guarda: 0.6, atributo: 'destreza', folego: 7, distancia: 45 },
  escudo: { nome: 'Escudo', maos: 1, vel: 1.2, mult: 0.7, pesado: 2, alcance: 1.5, guarda: 1.4, atributo: 'vigor', folego: 8 },
  nenhuma: { nome: 'Punhos', maos: 0, vel: 1.7, mult: 0.5, pesado: 1.8, alcance: 1.4, guarda: 0.6, atributo: 'forca', folego: 5 },
};
export const DANO_ARMA_BASE = 16; // dano de um golpe leve de espada comum nível 1
const W = [ // id, nome, tipo, nível, raridade, desc, {elem, efeito, de}
  ['corrente_quebrada', 'Corrente Quebrada', 'machado', 1, 'comum', 'Dois palmos da corrente que prendia você. Agora prende outros.'],
  ['espada_soldado', 'Espada de Soldado', 'espada', 1, 'comum', 'Aço barato, fio honesto. Metade do reino morreu dela.'],
  ['espada_curta', 'Espada Curta', 'espada', 1, 'comum', 'Cabe debaixo da capa e dentro de uma discussão.'],
  ['arco_teixo', 'Arco de Teixo', 'arco', 1, 'comum', 'Madeira de cemitério. Dá o melhor arco, ninguém explica por quê.'],
  ['cajado_olmo', 'Cajado de Olmo', 'cajado', 1, 'comum', 'Um galho com opinião.'],
  ['cajado_osso', 'Cajado de Osso e Fita', 'cajado', 1, 'comum', 'Cada fita é um pedido atendido.'],
  ['adagas_par', 'Par de Adagas', 'adagas', 1, 'comum', 'Uma distrai.'],
  ['lanca_freixo', 'Lança de Freixo', 'lanca', 1, 'comum', 'A arma mais velha do mundo continua funcionando.'],
  ['maca_guarda', 'Maça de Guarda', 'machado', 1, 'comum', 'Não precisa afiar. Só acertar.'],
  ['facao_fuga', 'Facão de Cozinha', 'espada', 1, 'comum', 'Cheira a cebola e a coragem.'],
  ['escudo_redondo', 'Escudo Redondo', 'escudo', 2, 'comum', 'Tábuas, couro e um umbigo de ferro. Bate tão bem quanto aguenta.'],
  ['escudo_guarda', 'Escudo da Coroa', 'escudo', 6, 'comum', 'O brasão foi raspado. A madeira não se importa.', { efeito: { armadura: 0.05 } }],
  ['machado_lenha', 'Machado de Lenha', 'machado', 3, 'comum', 'Quem corta tora corta escudo.'],
  ['espadas_irmas', 'As Irmãs', 'duas', 4, 'incomum', 'Forjadas do mesmo lingote. Brigam se guardadas longe.'],
  ['arco_caca', 'Arco de Caça Longa', 'arco', 5, 'incomum', 'Feito para um tiro só, bem pensado.'],
  ['lanca_guarda', 'Alabarda da Coroa', 'lanca', 6, 'comum', 'Boa para abrir portão e fila.'],
  ['espada_falcao', 'Falchion de Saqueador', 'espada', 7, 'incomum', 'Pesa na ponta, como toda má ideia.', { efeito: { crit: 0.04 } }],
  ['cajado_vento', 'Cajado Assobiador', 'cajado', 7, 'raro', 'Furado de propósito. O vento passa e responde.', { elem: 'vento' }],
  ['adagas_espinho', 'Espinhos de Sylvaren', 'adagas', 8, 'raro', 'Madeira endurecida em seiva. Não brilha, não tilinta.', { efeito: { danoFurtivo: 0.12 } }],
  ['arco_sylvaren', 'Arco que Lembra', 'arco', 10, 'raro', 'A corda foi trançada com o cabelo de três gerações.', { efeito: { precisao: 0.1, crit: 0.04 } }],
  ['machado_matilha', 'Racha-Osso', 'machado', 11, 'incomum', 'O cabo tem marca de dente. De muitos dentes.', { efeito: { sangria: 0.1 } }],
  ['lanca_rota', 'Lança de Rota', 'lanca', 12, 'raro', 'Uma conta por travessia. O cabo quase não aparece.', { efeito: { danoCorrida: 0.15 } }],
  ['martelo_korrun', 'Martelo de Nome Inteiro', 'machado', 14, 'raro', 'Presente de anão para quem ele aceita chamar pelo nome.', { efeito: { quebraGuarda: 0.15 }, de: { vel: 0.8, alcance: 2.2, mult: 1.65 } }],
  ['espada_korrun', 'Espada de Fornada Longa', 'espada', 14, 'raro', 'Dobrada cinquenta vezes. Só na última o ferreiro sorriu.', { efeito: { danoArma: 0.05 } }],
  ['cajado_raio', 'Vara de Trovoada', 'cajado', 15, 'raro', 'Guarde longe de janelas.', { elem: 'raio' }],
  ['duas_noite', 'Garras da Noite', 'duas', 16, 'raro', 'Dadas por uma harpia que ainda não decidiu se gosta de você.', { efeito: { danoAereo: 0.15 } }],
  ['sabre_porto', 'Sabre de Abordagem', 'espada', 15, 'incomum', 'Curvo, rápido, com ferrugem de três mares.', { efeito: { velAtaque: 0.04 } }],
  ['arpao_mare', 'Arpão da Maré', 'lanca', 17, 'raro', 'Volta para a mão molhado, mesmo no deserto.', { elem: 'agua' }],
  ['adagas_nhal', 'Presas de Nhal', 'adagas', 20, 'raro', 'Canaletas finas no aço. Já vêm servidas.', { efeito: { veneno: 0.25 } }],
  ['cajado_luto', 'Vela Sem Chama', 'cajado', 21, 'raro', 'Ilumina só o que você preferia não ver.', { elem: 'sombra' }],
  ['espada_oru', 'Espada da Quadragésima', 'espada', 22, 'raro', 'Kasimir venceu quarenta lutas com ela e se arrependeu de nove.', { efeito: { danoContra: 0.12, critDano: 0.1 } }],
  ['lanca_anhur', 'Pena da Balança', 'lanca', 24, 'raro', 'Pesa exatamente o que pesa um coração.', { elem: 'sombra', efeito: { danoMorto: 0.15 } }],
  ['arco_duna', 'Arco de Chifre', 'arco', 25, 'raro', 'Curto, bruto, feito para atirar montado.', { efeito: { danoCorrida: 0.12 } }],
  ['maca_ermida', 'Sino de Mão', 'machado', 27, 'epico', 'Era o sino da ermida. O badalo agora é a sua decisão.', { elem: 'luz' }],
  ['cajado_ermida', 'Bordão do Peregrino', 'cajado', 27, 'epico', 'Mil léguas na ponta. A luz veio depois.', { elem: 'luz', efeito: { curaRecebida: 0.1 } }],
  ['machado_caldeira', 'Abre-Montanha', 'machado', 30, 'epico', 'Dois humanos carregam. Um minotauro empresta.', { efeito: { quebraGuarda: 0.25, danoPesado: 0.1 } }],
  ['duas_fenda', 'Cláusula e Multa', 'duas', 32, 'epico', 'Uma corta. A outra lembra por quê.', { elem: 'fogo' }],
  ['cajado_brasa', 'Tição de Zharel', 'cajado', 32, 'epico', 'Aceso desde antes do reino.', { elem: 'fogo', efeito: { danoPoder: 0.08 } }],
  ['espada_boca', 'Espada da Boca', 'espada', 33, 'epico', 'Gravada com a boca aberta do rei. Dá vontade de limpar a mão depois.', { efeito: { roubaVida: 0.02 } }],
  ['arco_noite', 'Quarto Minguante', 'arco', 34, 'epico', 'Só enverga no escuro. No claro, finge.', { elem: 'sombra', efeito: { danoFurtivo: 0.2 } }],
  ['adagas_lia', 'As Facas de Lia', 'adagas', 34, 'epico', 'Cabo pequeno, feito para mão de criança. Ela nunca trocou.', { efeito: { crit: 0.08, velAtaque: 0.05 } }],
  ['espada_ultimo_elo', 'Último Elo', 'espada', 36, 'lendario', 'Brogan derreteu a corrente do dragão e pediu desculpa a cada martelada.', { elem: 'luz', efeito: { danoChefe: 0.15, danoArma: 0.08 } }],
  ['arco_primeira_luz', 'Primeira Luz', 'arco', 36, 'lendario', 'Feito com a grade da cela em que você acordou.', { elem: 'luz', efeito: { danoChefe: 0.12, crit: 0.06 } }],
  ['cajado_seis_torres', 'Seis Torres', 'cajado', 36, 'lendario', 'Seis lascas, seis vozes. Raramente concordam.', { efeito: { danoPoder: 0.15, recarga: -0.08 } }],
  ['lanca_vorhaz', 'Dente de Vorhaz', 'lanca', 38, 'lendario', 'Caiu sozinho. Isso é importante.', { elem: 'fogo', efeito: { danoArma: 0.1, critDano: 0.2 } }],
];
for (const [id, nome, arma, nivel, raridade, desc, ex] of W) {
  const t = { ...TIPOS_ARMA[arma], ...ex?.de };
  ITENS[id] = { id, nome, tipo: 'arma', slot: 'arma', arma, maos: t.maos, visual: id, raridade, nivel, empilha: false, dano: +(DANO_ARMA_BASE * t.mult).toFixed(2), vel: t.vel, alcance: t.alcance, elem: ex?.elem || 'fisico', efeito: ex?.efeito || {}, preco: precoBase(nivel, raridade, 1.4), desc };
}
const amuleto = (id, nome, nivel, raridade, efeito, desc) => ITENS[id] = { id, nome, tipo: 'amuleto', slot: 'amuleto', visual: null, raridade, nivel, empilha: false, efeito, preco: precoBase(nivel, raridade, 2), desc };
amuleto('apito_bento', 'Apito do Bento', 1, 'raro', { vinculo: 0.08, doma: 0.05 }, 'Madeira gasta, três notas só. Ele fez para a filha.');
amuleto('dente_leite', 'Dente de Leite', 5, 'incomum', { sorte: 0.08 }, 'De quem? Melhor não perguntar.');
amuleto('no_elfico', 'Nó de Sylvaren', 10, 'raro', { furtividade: 0.06, precisao: 0.05 }, 'Um nome bordado. Falta o último ponto.');
amuleto('rebite_brogan', 'Rebite de Brogan', 15, 'raro', { armadura: 0.06, equilibrio: 0.1 }, 'O primeiro que ele errou. Guarda para não ficar besta.');
amuleto('casca_ovo', 'Casca de Ovo Negro', 17, 'raro', { quedaDano: 0.25, danoAereo: 0.1 }, 'Ainda morna, meses depois.');
amuleto('conta_travessia', 'Conta da Travessia', 13, 'raro', { folegoMax: 0.08, corrida: 0.03 }, 'A última conta de um cordão muito comprido.');
amuleto('lagrima_nivea', 'Lágrima de Nívea', 22, 'epico', { energiaMax: 0.1, res_sombra: 0.12 }, 'Não seca.');
amuleto('plaqueta_vazia', 'Plaqueta Sem Nome', 25, 'epico', { vidaMax: 0.08, danoMorto: 0.1 }, 'Anakhet disse que era sua. Disse que espera não precisar gravar.');
amuleto('concha_dupla', 'Concha dos Dois Irmãos', 18, 'raro', { res_agua: 0.12, regenEnergia: 0.08 }, 'Encoste no ouvido: um mar de cada lado.');
amuleto('chifre_bramor', 'Lasca do Chifre de Bramor', 31, 'epico', { danoPesado: 0.1, vidaMax: 0.05 }, 'Ele mesmo quebrou o resto para dar a você.');
amuleto('sol_torto', 'Sol Torto', 28, 'epico', { curaRecebida: 0.1, regenVida: 0.003 }, 'Costurado por uma criança que Serafiel não conseguiu salvar.');
amuleto('terra_oru', 'Punhado de Oru', 23, 'epico', { danoArma: 0.06, critDano: 0.12 }, 'Um dia volta para casa. Você prometeu.');

const cons = (id, nome, nivel, uso, preco, desc, extra) => ITENS[id] = { id, nome, tipo: 'consumivel', visual: id, raridade: 'comum', nivel, empilha: true, uso, preco, desc, ...extra };
cons('pao_duro', 'Pão Duro', 1, { cura: 0.12, dur: 6 }, 4, 'Bata na mesa antes. Por causa dos bichos.');
cons('carne_assada', 'Carne Assada', 1, { cura: 0.22, dur: 6 }, 9, 'De quê? De fogueira.');
cons('ensopado', 'Ensopado de Caça', 1, { cura: 0.35, regenFolego: 0.3, dur: 60 }, 14, 'Carne, erva e sal numa panela só. Aquece até a alma cansada.');
cons('pocao_vida', 'Frasco Vermelho', 1, { cura: 0.4 }, 22, 'Gosto de ferrugem com mel. Funciona na hora.');
cons('pocao_vida_forte', 'Frasco Vermelho-Escuro', 18, { cura: 0.7 }, 70, 'A Nahari pede para não perguntar o que é o grumo.');
cons('pocao_lume', 'Frasco de Lume', 1, { energia: 0.5 }, 24, 'Vaga-lumes consentidos, garante o rótulo.');
cons('pocao_folego', 'Chá de Subida', 1, { folego: 1, regenFolego: 0.3, dur: 20 }, 14, 'Receita de carregador de montanha.');
cons('antidoto', 'Antídoto', 5, { limpa: ['veneno', 'sangria'] }, 16, 'Amargo o bastante para a cobra pedir desculpa.');
cons('oleo_fogo', 'Óleo de Tocha', 4, { arma: 'fogo', dur: 45 }, 20, 'Passe no aço. Longe da manga.');
cons('oleo_luz', 'Óleo de Ermida', 18, { arma: 'luz', dur: 45 }, 38, 'Mortos-vivos detestam. Vivos também, o cheiro é horrível.');
cons('veneno_brejo', 'Veneno de Brejo', 8, { arma: 'veneno', dur: 45 }, 26, 'Uma gota no fio.');
cons('bomba_fumaca', 'Bola de Fumaça', 3, { bomba: 'fumaca', raio: 5, dur: 6 }, 15, 'Some você, some o guarda, sobra a tosse.');
cons('bomba_brasa', 'Pote de Brasa', 10, { bomba: 'fogo', raio: 4, mult: 2.4 }, 30, 'Invenção anã. O pavio é curto porque o inventor também era.');
cons('faca_arremesso', 'Faca de Arremesso', 2, { arremesso: true, mult: 1.2 }, 6, 'Não conte com ela de novo.');
cons('flecha', 'Flecha', 1, { municao: true }, 1, 'Pena de ganso, ponta de ferro.');
cons('isca_carne', 'Isca de Carne', 2, { doma: 0.12, tipo: 'carne' }, 12, 'Deixe no chão e dê três passos para trás.');
cons('isca_raiz', 'Isca de Raiz Doce', 2, { doma: 0.12, tipo: 'planta' }, 12, 'Cavalo troca a mãe por isso.');
cons('isca_pedra', 'Sal de Pedra-Lume', 15, { doma: 0.16, tipo: 'mineral' }, 34, 'Tem bicho que come pedra. Tem pedra que vale a pena.');
cons('racao_festa', 'Ração de Festa', 6, { alimentaFera: 14 }, 20, 'Ossos, mel e uma promessa.');
cons('licor_esquecer', 'Licor de Esquecer', 1, { redistribui: true }, 120, 'Você acorda sabendo menos e podendo escolher de novo.');

const mat = (id, nome, nivel, preco, desc) => ITENS[id] = { id, nome, tipo: 'material', visual: id, raridade: nivel >= 25 ? 'raro' : nivel >= 12 ? 'incomum' : 'comum', nivel, empilha: true, preco, desc };
mat('carne_crua', 'Carne de Caça', 1, 3, 'Pede fogo, sal e alguém para dividir.');
mat('pano', 'Retalho de Pano', 1, 2, 'Todo reino cai um pedaço de pano por vez.'); mat('couro', 'Couro Cru', 1, 4, 'Precisa de sal, sol e paciência.'); mat('ferro', 'Lingote de Ferro', 1, 6, 'Vermelho por dentro, se você perguntar direito.');
mat('madeira', 'Madeira de Lei', 1, 3, 'Freixo, teixo, olmo.'); mat('osso', 'Osso Grande', 1, 4, 'Cabo, flauta ou lembrança.'); mat('pena', 'Pena Forte', 3, 4, 'Voa mais reto que ganso.');
mat('couro_curtido', 'Couro Curtido', 10, 12, 'Cheira a casca de carvalho.'); mat('aco', 'Aço de Korrun', 12, 20, 'Azulado. Os anões não dizem por quê.'); mat('seda', 'Seda de Nhal', 14, 22, 'As aranhas daqui cobram aluguel.');
mat('escama', 'Escama Grossa', 14, 18, 'Dura de serrar.'); mat('garra', 'Garra Curva', 8, 14, 'Ainda corta.'); mat('presa', 'Presa de Fera', 8, 14, 'Amarela na raiz.'); mat('erva_amarga', 'Erva Amarga', 1, 3, 'Cresce onde alguém chorou, dizem.'); mat('cogumelo_lume', 'Cogumelo-Lume', 5, 7, 'Colha à noite: de dia ele finge ser pedra.');
mat('sal', 'Sal Grosso', 1, 2, 'Conserva carne e afasta visita.'); mat('cobre', 'Cobre de Anhur', 20, 24, 'Esverdeia perto de mentira.'); mat('obsidiana', 'Obsidiana', 26, 34, 'Vidro que a terra cuspiu.'); mat('cinza_viva', 'Cinza Viva', 26, 32, 'Assopre e ela discute.');
mat('coracao_golem', 'Coração de Pedra', 22, 90, 'Bate uma vez por ano.'); mat('lasca_corrente', 'Lasca de Corrente Real', 30, 110, 'Morna. Tenta voltar para o resto.');
for (const [e, n, d] of [['vento', 'Vento', 'O frasco assobia.'], ['raio', 'Raio', 'Arrepia o braço.'], ['fogo', 'Fogo', 'Não guarde junto do pão.'], ['agua', 'Água', 'Nunca para de girar.'], ['sombra', 'Sombra', 'Parece vazio. Não está.'], ['luz', 'Luz', 'Acorda quem dorme.']]) mat('essencia_' + e, 'Essência de ' + n, 12, 45, d);

const mis = (id, nome, desc) => ITENS[id] = { id, nome, tipo: 'missao', visual: id, raridade: 'incomum', nivel: 1, empilha: true, preco: 0, desc };
mis('chave_masmorra', 'Chave da Masmorra', 'Presa num osso, para não escorregar da mão.');
mis('carta_portoes', 'Carta dos Portões', 'Letra de Aurélio. "Abram. Ele prometeu que ninguém se machuca."');
mis('manto_erian', 'Manto Rasgado', 'Bordado verde de Sylvaren. Alguém rasgou de propósito, no nome.');
mis('lista_filandro', 'Lista Rimada', 'Nomes de fugitivos em forma de cantiga. Do outro lado: "um filho = vinte nomes".');
mis('flor_lua', 'Flor-de-Lua', 'Abre só na noite em que ninguém quer que abra.');
mis('molde_corrente', 'Molde do Primeiro Elo', 'O tamanho não faz sentido. Que bicho tem esse pescoço?');
mis('ovo_harpia', 'Ovo Negro', 'Quente, pesado, e às vezes empurra a sua mão.');
mis('conta_partida', 'Conta Partida', 'Metade de um cordão de rota. A outra metade foi por outro caminho.');
mis('peso_balanca', 'Peso da Balança', 'Uma pena de cobre. Falta, e nenhum morto passa.');
mis('nome_nivea', 'Página do Livro de Óbitos', 'Uma linha apagada com a unha. Dá para ler contra a luz.');
mis('casca_antidoto', 'Casca de Raiz-Mãe', 'Nahari disse para colher falando baixo.');
mis('corda_sino', 'Badalo do Farol', 'Sem ele, o farol não chama ninguém.');
mis('contrato_zharel', 'Contrato de Zharel', 'Onze páginas. A armadilha está na nona.');
mis('letra_cancao', 'Letra Inteira da Cantiga', 'A última estrofe, que o Bento sempre esquecia.');
mis('selo_real', 'Selo Real', 'Uma boca aberta. Cera por todo lado.');
mis('fragmento_mural', 'Fragmento de Mural', 'Um pedaço da história que o rei mandou raspar.');
mis('saco_terra', 'Saquinho de Terra', 'Terra vermelha de um lugar que não existe mais.');
mis('boneca_palha', 'Boneca de Palha', 'Falta um olho de botão.');
mis('flauta_partida', 'Flauta Partida', 'Três furos, uma rachadura.');
mis('carta_amor', 'Carta Molhada', 'A tinta correu, mas dá para ver que era bonita.');
mis('barril_vinho', 'Barril de Vinho Bom', 'Pesado. Todo mundo quer ajudar.');
mis('trofeu', 'Prova de Caça', 'O quadro de contratos paga por isso.');

// ITENS COM HISTÓRIA: título e origem aparecem na ficha; ao ganhar pela primeira vez há anúncio (js/mundo/coleta.js).
export const IDENTIDADE = {
  corrente_quebrada: { titulo: 'A primeira arma', historia: 'Você a arrancou da própria parede. Cada elo tem um risco para cada dia contado na cela.' },
  apito_bento: { titulo: 'O apito do pai', historia: 'Bento tocava três notas para chamar a filha do pasto. Os bichos ainda respondem.' },
  martelo_korrun: { titulo: 'Presente de Korrun', historia: 'Um anão só grava o nome inteiro no cabo quando confia a própria vida a quem leva.' },
  espada_oru: { titulo: 'A espada da arena', historia: 'Quarenta lutas em Oru, trinta e uma que valeram a pena.' },
  adagas_lia: { titulo: 'Herança de uma criança', historia: 'Lia disse que não precisa mais delas, desde que alguém as use direito.' },
  maca_ermida: { titulo: 'O sino que calou', historia: 'Tocava para quem se perdia na névoa. Agora chama de outro jeito.' },
  espada_ultimo_elo: { titulo: 'Lâmina do fim do reinado', historia: 'Forjada da corrente que prendia o dragão. Brogan chorou no último golpe de martelo.' },
  arco_primeira_luz: { titulo: 'A grade que virou arco', historia: 'O ferro da sua cela, curvado. A flecha sai e não volta atrás.' },
  cajado_seis_torres: { titulo: 'As seis vozes', historia: 'Uma lasca de cada torre. Quando todas concordam, o céu escuta.' },
  lanca_vorhaz: { titulo: 'O dente do dragão', historia: 'Vorhaz o deixou cair antes de partir. Não se toma: se recebe.' },
  lagrima_nivea: { titulo: 'O luto que não seca', historia: 'Nívea chorou uma vez pela irmã. Guardou a lágrima para quem voltar vivo.' },
  plaqueta_vazia: { titulo: 'O nome em branco', historia: 'Os escribas de Anhur gravam o fim de cada vida. A sua ainda espera.' },
  selo_real: { titulo: 'A boca do rei', historia: 'Quem tem o selo manda abrir portões. Quem o vê tem medo.' },
  manto_erian: { titulo: 'O nome rasgado', historia: 'Faltam três letras no bordado. Sylvaren não esquece.' },
  chave_masmorra: { titulo: 'A saída', historia: 'Fria e pesada. A primeira coisa que foi sua em muito tempo.' },
};
export const danoArma = (def, nivel) => def.dano * esc(nivel);
export const armaduraItem = (def, nivel) => def.armadura * esc(nivel);
// afixos sorteáveis: stat -> valor por ponto de raridade
export const AFIXOS = {
  arma: { danoArma: 0.04, crit: 0.025, critDano: 0.08, velAtaque: 0.025, danoPoder: 0.05, sangria: 0.05, quebraGuarda: 0.06, danoChefe: 0.05, danoCostas: 0.06, danoFera: 0.05 },
  roupa: { vidaMax: 0.02, folegoMax: 0.025, energiaMax: 0.03, furtividade: 0.02, corrida: 0.012, res_fogo: 0.04, res_agua: 0.04, res_raio: 0.04, res_vento: 0.04, res_sombra: 0.04, res_luz: 0.04, curaRecebida: 0.03, esquivaCusto: -0.025, sorte: 0.02, regenFolego: 0.03, equilibrio: 0.03 },
};
const PREFIXO = { danoArma: 'Afiado', crit: 'Certeiro', critDano: 'Cruel', velAtaque: 'Ligeiro', danoPoder: 'Aceso', sangria: 'Serrilhado', quebraGuarda: 'Bruto', danoChefe: 'do Regicida', danoCostas: 'Traiçoeiro', danoFera: 'do Caçador', vidaMax: 'do Touro', folegoMax: 'do Fôlego Longo', energiaMax: 'do Poço', furtividade: 'do Silêncio', corrida: 'do Vento Leste', res_fogo: 'da Cinza', res_agua: 'da Maré', res_raio: 'da Trovoada', res_vento: 'da Rocha', res_sombra: 'da Vela', res_luz: 'da Penumbra', curaRecebida: 'da Curandeira', esquivaCusto: 'da Garça', sorte: 'da Sorte', regenFolego: 'da Montanha', equilibrio: 'da Raiz' };
export const nomeItem = inst => { const d = ITENS[inst.id], a = inst.afixos?.[0]; const s = a && !/^d[aeo] /.test(PREFIXO[a.stat]) ? ` · ${PREFIXO[a.stat]}` : a ? ` ${PREFIXO[a.stat]}` : ''; return `${d.nome}${s}${inst.melhoria ? ' +' + inst.melhoria : ''}`; };
