// ECONOMIA — lojas, receitas de forja e melhoria. Uso: ui.loja('refugio') / ui.forja(); as contas ficam em regras.js.
// LOJAS[id]: npc, lugar, tipos de estoque. `fixo` nunca acaba; `sorteia` muda a cada 2 dias de jogo conforme o nível do jogador.
const L = (nome, npc, lugar, povo, fala, fixo, sorteia, compra = 0.4) => ({ nome, npc, lugar, povo, fala, fixo, sorteia, compra });
const BASICO = ['pao_duro', 'carne_assada', 'pocao_vida', 'pocao_lume', 'pocao_folego', 'flecha', 'faca_arremesso'];
export const LOJAS = {
  refugio: L('Despensa do Refúgio', 'greta', 'refugio', 'humano', 'Olhar é de graça. Encostar já é meio caminho.', [...BASICO, 'isca_carne', 'isca_raiz', 'licor_esquecer'], { conjuntos: ['mateiro', 'miliciano', 'erudito', 'andarilho'], armas: 3, n: 6 }),
  taverna: L('Balcão da Taverna', null, 'valdouro', 'humano', 'Senta, bebe, paga.', ['pao_duro', 'carne_assada', 'ensopado', 'pocao_folego', 'pocao_vida'], null),
  mercado: L('Feira de Valdouro', null, 'valdouro', 'humano', 'Tem de tudo um pouco.', [...BASICO, 'sal', 'pano', 'couro', 'madeira', 'erva_amarga'], null),
  alfaiate: L('Tesoura da Cássia', 'cassia', 'valdouro', 'humano', 'Braço pra cima. Vamos ver o tamanho do estrago.', ['pano', 'couro', 'seda'], { conjuntos: ['andarilho', 'sombra', 'erudito', 'miliciano', 'soldado_rei', 'corsario'], armas: 0, n: 9 }),
  ferreiro: L('Ferro-Frio', 'otavio', 'valdouro', 'humano', 'Pega. Pesa. Decide.', ['ferro', 'aco', 'flecha', 'faca_arremesso', 'oleo_fogo', 'bomba_brasa'], { conjuntos: ['miliciano', 'soldado_rei'], armas: 7, n: 3 }),
  porto: L('Três Âncoras', 'janaina', 'porto', 'humano', 'Caiu da carroça. Do navio. Tanto faz.', [...BASICO, 'bomba_fumaca', 'sal', 'oleo_fogo'], { conjuntos: ['corsario', 'bandido', 'sombra'], armas: 4, n: 6 }, 0.45),
  botica: L('Botica do Seu Anselmo', 'boticario', 'porto', 'humano', 'Tudo aqui foi testado. Em mim. Hoje.', ['pocao_vida', 'pocao_vida_forte', 'pocao_lume', 'antidoto', 'veneno_brejo', 'erva_amarga', 'cogumelo_lume'], null),
  elfos: L('Teares de Sylvaren', 'saelin', 'elfos', 'elfo', 'Se rasgar, traga de volta. Se perder, não volte.', ['flecha', 'erva_amarga', 'pena', 'madeira'], { conjuntos: ['sylvaren', 'mateiro'], armas: 3, n: 5 }),
  anoes: L('Bancada da Tilda', 'tilda', 'anoes', 'anao', 'Conserto, melhoro e julgo.', ['ferro', 'aco', 'bomba_brasa', 'pocao_folego', 'isca_pedra'], { conjuntos: ['korrun'], armas: 6, n: 5 }),
  satiros: L('Barraca da Festa', 'filandro', 'satiros', 'satiro', 'Primeira caneca é minha! A segunda é sua. A terceira também é sua.', ['pao_duro', 'carne_assada', 'racao_festa', 'pocao_folego', 'bomba_fumaca'], null),
  centauros: L('Manta da Rota', 'zeca', 'centauros', 'centauro', 'Trouxe de longe! De muito longe! De ali.', [...BASICO, 'isca_raiz', 'racao_festa'], { conjuntos: ['rota'], armas: 3, n: 5 }),
  nagas: L('Prateleira de Nahari', 'nahari', 'nagas', 'naga', 'Leia o rótulo. Depois leia de novo.', ['pocao_vida', 'pocao_vida_forte', 'antidoto', 'veneno_brejo', 'pocao_lume', 'essencia_agua'], { conjuntos: ['nhal'], armas: 2, n: 5 }),
  chacais: L('Oferendas de Anhur', 'meritkah', 'chacais', 'chacal', 'Os mortos já não precisam. Eu perguntei.', ['oleo_luz', 'cobre', 'pocao_vida_forte', 'essencia_sombra'], { conjuntos: ['anhur', 'oru'], armas: 4, n: 5 }),
  minotauros: L('Pátio da Caldeira', 'bramor', 'minotauros', 'minotauro', 'Leva o que precisar. Paga o que puder.', ['ferro', 'obsidiana', 'cinza_viva', 'bomba_brasa', 'pocao_vida_forte', 'essencia_fogo'], { conjuntos: ['caldeira'], armas: 4, n: 5 }),
};
for (const [id, l] of Object.entries(LOJAS)) l.id = id;
// RECEITAS: resultado, quantidade, materiais, ouro, nível mínimo, onde se aprende (null = já sabe)
const R = (item, qtd, mat, ouro, nivel = 1, exige = null) => ({ item, qtd, mat, ouro, nivel, exige });
export const RECEITAS = {
  pocao_vida: R('pocao_vida', 1, { erva_amarga: 2, sal: 1 }, 4), pocao_vida_forte: R('pocao_vida_forte', 1, { erva_amarga: 3, cogumelo_lume: 2, escama: 1 }, 18, 16), pocao_lume: R('pocao_lume', 1, { cogumelo_lume: 2 }, 5, 4), antidoto: R('antidoto', 2, { erva_amarga: 1, cogumelo_lume: 1 }, 5, 5),
  carne_assada: R('carne_assada', 1, { carne_crua: 1 }, 0),
  ensopado: R('ensopado', 1, { carne_crua: 2, erva_amarga: 1, sal: 1 }, 0), isca_carne: R('isca_carne', 1, { carne_crua: 2 }, 0), isca_raiz: R('isca_raiz', 1, { erva_amarga: 2 }, 0),
  mateiro_torso: R('mateiro_torso', 1, { couro: 6 }, 20, 2), mateiro_maos: R('mateiro_maos', 1, { couro: 2 }, 8), mateiro_pes: R('mateiro_pes', 1, { couro: 3 }, 10), mateiro_cinto: R('mateiro_cinto', 1, { couro: 2 }, 6),
  flecha: R('flecha', 12, { madeira: 1, pena: 1, ferro: 1 }, 2), faca_arremesso: R('faca_arremesso', 3, { ferro: 1 }, 3), bomba_fumaca: R('bomba_fumaca', 2, { pano: 1, erva_amarga: 1, sal: 1 }, 4, 3), bomba_brasa: R('bomba_brasa', 1, { ferro: 1, osso: 1, sal: 2 }, 8, 9), oleo_fogo: R('oleo_fogo', 1, { osso: 1, pano: 1 }, 6, 4), oleo_luz: R('oleo_luz', 1, { cogumelo_lume: 2, sal: 2, osso: 1 }, 10, 16), veneno_brejo: R('veneno_brejo', 2, { erva_amarga: 2, presa: 1 }, 8, 8), isca_pedra: R('isca_pedra', 1, { sal: 3, cobre: 1 }, 10, 18), racao_festa: R('racao_festa', 1, { osso: 1, erva_amarga: 1, couro: 1 }, 4, 4),
  couro_curtido: R('couro_curtido', 1, { couro: 3, sal: 1 }, 4, 8), aco: R('aco', 1, { ferro: 3 }, 8, 10),
  machado_lenha: R('machado_lenha', 1, { ferro: 3, madeira: 2 }, 30, 2), espadas_irmas: R('espadas_irmas', 1, { ferro: 6, couro: 2 }, 60, 4), arco_caca: R('arco_caca', 1, { madeira: 5, couro: 2, pena: 2 }, 70, 5), cajado_vento: R('cajado_vento', 1, { madeira: 5, pena: 5, essencia_vento: 1 }, 120, 7),
  espada_korrun: R('espada_korrun', 1, { aco: 6, couro_curtido: 2 }, 260, 14, 'aliado_anao'), cajado_raio: R('cajado_raio', 1, { madeira: 6, aco: 2, essencia_raio: 2 }, 280, 15), adagas_nhal: R('adagas_nhal', 1, { aco: 4, presa: 5, seda: 2 }, 420, 20, 'aliado_naga'), arco_duna: R('arco_duna', 1, { osso: 6, couro_curtido: 4, cobre: 2 }, 520, 25), machado_caldeira: R('machado_caldeira', 1, { aco: 8, obsidiana: 5, coracao_golem: 1 }, 900, 30, 'aliado_minotauro'),
  korrun_torso: R('korrun_torso', 1, { aco: 7, couro_curtido: 3 }, 300, 14, 'aliado_anao'), sylvaren_costas: R('sylvaren_costas', 1, { pano: 8, seda: 2 }, 160, 9, 'aliado_elfo'), matilha_torso: R('matilha_torso', 1, { couro: 8, presa: 4, garra: 3 }, 180, 11, 'aliado_lupino'), noite_torso: R('noite_torso', 1, { pena: 12, couro_curtido: 3 }, 320, 16, 'aliado_harpia'), rota_torso: R('rota_torso', 1, { couro_curtido: 4, pano: 4 }, 220, 12, 'aliado_centauro'),
  espada_ultimo_elo: R('espada_ultimo_elo', 1, { lasca_corrente: 2, aco: 12, coracao_golem: 1, essencia_luz: 4 }, 2400, 34, 'aliado_anao'), arco_primeira_luz: R('arco_primeira_luz', 1, { lasca_corrente: 1, madeira: 12, seda: 6, essencia_luz: 5 }, 2400, 34, 'aliado_elfo'), cajado_seis_torres: R('cajado_seis_torres', 1, { essencia_vento: 2, essencia_raio: 2, essencia_fogo: 2, essencia_agua: 2, essencia_sombra: 2, essencia_luz: 2 }, 2600, 34),
};
for (const slot of ['cabeca', 'torso', 'maos', 'pernas', 'pes', 'costas', 'cinto']) RECEITAS['liberto_' + slot] = R('liberto_' + slot, 1, { couro_curtido: 3, aco: 3, seda: 2, obsidiana: 1 }, 700, 33);
for (const [id, r] of Object.entries(RECEITAS)) r.id = id;
// o que se faz numa fogueira de acampamento (o resto pede forja)
export const DE_ACAMPAMENTO = new Set(['carne_assada', 'ensopado', 'isca_carne', 'isca_raiz', 'racao_festa', 'pocao_vida', 'pocao_lume', 'antidoto', 'flecha', 'bomba_fumaca', 'oleo_fogo', 'couro_curtido', 'mateiro_torso', 'mateiro_maos', 'mateiro_pes', 'mateiro_cinto']);
// custo de melhorar +n -> +n+1 (até +5; cada ponto dá +6% no valor base)
export const MELHORIA_MAX = 5, MELHORIA_PASSO = 0.06;
export function custoMelhoria(def, inst) {
  const n = inst.melhoria + 1, alto = inst.nivel >= 26, medio = inst.nivel >= 12, metal = def.tipo === 'arma' || def.peso !== 'leve';
  const mat = { [metal ? (medio ? 'aco' : 'ferro') : (medio ? 'couro_curtido' : 'couro')]: n + 1 }; if (alto && n >= 3) mat[metal ? 'obsidiana' : 'seda'] = n - 1;
  return { mat, ouro: Math.round((12 + inst.nivel * 7) * n) };
}
