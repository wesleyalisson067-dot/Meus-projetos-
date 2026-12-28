// MISSÕES PRINCIPAIS (18). Formato: { id, tipo:'principal', nome, capitulo, nivel, nivelMin, requer, lugar, resumo, aoIniciar, etapas:[etapa(id, texto, objetivos, {se, aoIniciar, aoConcluir})], aoConcluir, recompensa }
// 1 a 4 são em sequência. 6 a 14 abrem juntas depois da 5, em qualquer ordem. A 15 pede as 6 torres e pelo menos 5 povos aliados.
// Objetos da masmorra (chaves_celas, alavanca_*, portao_guardas, porta_final, cela_*) são os ids de js/mundo/construcoes_a.js.
import * as F from './faz.js';
import { PRINCIPAIS_POVOS } from './principais_povos.js';
const { spawnar, porta, cena, fala, dica, item, marca, rep, clima, hora, segue, npc, objeto, SALVA, vai, conversa, mata, pega, mexe, liberta, foge, torre, posto, aprende, usa, etapa, premio, some, musica } = F;
const P = (id, nome, capitulo, nivel, nivelMin, requer, lugar, resumo, etapas, o) => ({ id, tipo: 'principal', nome, capitulo, nivel, nivelMin, requer, lugar, resumo, etapas, ...o });
export const PRINCIPAIS = [
  P('p01_lenha', 'Lenha', 'Prólogo', 1, 1, null, 'masm_cela', 'Ontem o rei comeu a sua luz. Hoje você acordou mesmo assim.', [
    etapa('acordar', 'Alguém fala com você no escuro', conversa('bento', 'cela', 'Ouvir o companheiro de cela', 'masm_cela')),
    etapa('correntes', 'O elo da mão esquerda está podre', mexe('correntes', 1, 'masm_cela', 'Forçar o elo rachado'), { aoIniciar: [dica('correntes')], aoConcluir: [cena('correntes_soltas'), item('corrente_quebrada')] }),
    etapa('bento', 'Solte o Bento', [mexe('corrente_bento', 1, 'masm_cela', 'Soltar as correntes do Bento'), conversa('bento', 'cela_solto', 'Combinar a saída', 'masm_cela', { ordem: true })], { aoIniciar: [objeto('corrente_bento', 'masm_cela', 'Soltar Bento')], aoConcluir: [porta('cela_inicio'), segue('bento'), dica('agachar')] }),
  ], { aoIniciar: [cena('abertura'), npc('bento', 'masm_cela'), musica('furtivo')], recompensa: premio(1, 0.3, { pao_duro: 2 }) }),
  P('p02_canto', 'O Canto no Escuro', 'Prólogo', 1, 1, { feita: ['p01_lenha'] }, 'masm_corredor', 'As chaves estão no fim do corredor. Entre você e elas, um guarda, dez celas e uma escolha.', [
    etapa('chaves', 'Pegue as chaves sem acordar a masmorra', [mexe('chaves_celas', 1, 'masm_corredor', 'Pegar o molho de chaves'), mata('guarda_cela', 1, 'masm_corredor', 'Eliminar o guarda pelas costas', { opcional: true, furtivo: true })], { aoIniciar: [spawnar('guarda_cela', 'masm_corredor', 1, { ia: 'patrulha' }), dica('eliminar'), dica('olho_fera')], aoConcluir: [item('chave_masmorra')] }),
    etapa('escolha', 'Dez portas, uma chave', conversa('bento', 'celas_escolha', 'Decidir com o Bento', 'masm_corredor')),
    etapa('abrir', 'Ninguém fica para trás', liberta('prisioneiro', 4, 'masm_corredor', 'Abrir as celas dos presos'), { se: { marcas: { libertou_todos: true } }, aoConcluir: [fala('bento', 'Corre! Corre que a festa acabou!'), spawnar('guarda_cela', 'masm_corredor', 2)] }),
    etapa('esconder', 'Passos de metal na escada', [vai('masm_grade', 'Chegar ao depósito'), foge('ferrolho', 'masm_grade', 'Esconder-se e não respirar', { ordem: true })], { aoIniciar: [fala('ferrolho', 'Revistem tudo. Alguém aqui esqueceu de apagar.'), dica('esconder')], aoConcluir: [cena('quase_pego'), marca('viu_ferrolho')] }),
    etapa('guardas', 'O portão abre pela sala dos guardas', [mexe('alavanca_guardas', 1, 'masm_guarda', 'Puxar a alavanca do portão'), mata('guarda_cela', 2, 'masm_guarda', 'Derrubar os guardas da sala', { opcional: true })], { aoIniciar: [spawnar('guarda_cela', 'masm_guarda', 2), dica('combate')], aoConcluir: [porta('portao_guardas'), item('miliciano_torso'), dica('roupa'), SALVA] }),
  ], { recompensa: premio(1, 0.7, { pocao_vida: 1 }) }),
  P('p03_agua_suja', 'Água Suja', 'Prólogo', 2, 1, { feita: ['p02_canto'] }, 'masm_esgoto', 'Todo castelo tem um lugar por onde sai o que ninguém quer ver. Hoje, vocês.', [
    etapa('poco', 'Só há um jeito de descer', vai('masm_poco', 'Pular no poço'), { aoIniciar: [fala('bento', 'É fundo. Eu acho que é fundo. Barqueiro aprende a achar.')] }),
    etapa('ratos', 'Alguma coisa mexe na água', [mata('rato_esgoto', 3, 'masm_esgoto', 'Espantar os ratos'), vai('masm_cisterna', 'Seguir a água até a cisterna', { ordem: true })], { aoIniciar: [spawnar('rato_esgoto', 'masm_esgoto', 3)] }),
    etapa('carcereiro', 'Ele conta os presos todo dia', mata('carcereiro', 1, 'masm_cisterna', 'Derrotar Ossário, o Carcereiro'), { aoIniciar: [spawnar('carcereiro', 'masm_cisterna'), dica('aviso_vermelho'), musica('chefe')], aoConcluir: [musica('furtivo')] }),
    etapa('grade', 'Alguém tem que segurar a alavanca', conversa('bento', 'grade_bento', 'Falar com Bento na alavanca', 'masm_tunel'), { aoConcluir: [cena('bento_fica'), segue('bento', false), porta('porta_final'), some('bento')] }),
    etapa('luz', 'Vá', vai('saida', 'Seguir a luz'), { aoConcluir: [hora(6), clima('limpo'), cena('primeira_luz'), musica('explorar'), SALVA] }),
  ], { recompensa: premio(2, 0.6, { pocao_vida: 2 }) }),
  P('p04_sobraram', 'Os Que Sobraram', 'Ato I', 3, 1, { feita: ['p03_agua_suja'] }, 'refugio', 'Fumaça de cozinha numa colina. Onde há sopa, há gente. Onde há gente escondida, há arco apontado.', [
    etapa('chegar', 'Siga a fumaça até a colina', vai('refugio', 'Encontrar abrigo'), { aoIniciar: [npc('maira', 'refugio')], aoConcluir: [cena('refugio_chegada')] }),
    etapa('maira', 'Ela está apontando para o seu joelho', conversa('maira', 'refugio_chegada', 'Convencer a sentinela', 'refugio')),
    etapa('aurelio', 'Coma primeiro', conversa('aurelio', 'refugio_aurelio', 'Falar com Aurélio', 'refugio')),
    etapa('funcao', 'O que as suas mãos já sabem', [conversa('teo', 'refugio_classe', 'Falar com Téo', 'refugio'), aprende('*', 'Escolher uma função')]),
    etapa('poder', 'O primeiro lume', [conversa('teo', 'refugio_poder', 'Aprender a soltar o lume', 'refugio'), mata('boneco_treino', 3, 'refugio', 'Acertar os bonecos de palha', { ordem: true })], { aoIniciar: [spawnar('boneco_treino', 'refugio', 3), dica('poder')], aoConcluir: [fala('teo', 'Tecnicamente era para ser UM boneco de cada vez. Mas gostei.')] }),
  ], { aoConcluir: [marca('aliado_humano'), rep('humano', 15), SALVA], recompensa: premio(3, 0.8, { pocao_vida: 2, pocao_lume: 2, isca_carne: 2, isca_raiz: 2 }) }),
  P('p05_fumaca', 'Fumaça na Estrada Velha', 'Ato I', 5, 2, { feita: ['p04_sobraram'] }, 'posto1', 'Um posto que vende nomes e uma torre que o rei acha que morreu.', [
    etapa('plano', 'Aurélio tem um mapa', conversa('aurelio', 'aurelio_plano', 'Ouvir o plano de Aurélio', 'refugio')),
    etapa('posto', 'A estrada tem dono. Por enquanto.', [posto('posto1', 'Tomar o Posto da Estrada Velha'), mata('comandante_varga', 1, 'posto1', 'Derrotar o Comandante Varga')], { aoIniciar: [spawnar('soldado', 'posto1', 4), spawnar('arqueiro', 'posto1', 2), spawnar('comandante_varga', 'posto1'), dica('posto')], aoConcluir: [fala('maira', 'A trombeta deles calou. Que som bonito.'), SALVA] }),
    etapa('torre', 'A torre que ninguém guarda', torre('altar_vento', 'Subir e acender a Torre do Vento'), { aoIniciar: [dica('torre'), { ...dica('escalar'), se: { sem: 'x', povo: ['humano', 'elfo', 'anao', 'satiro', 'leonino', 'lupino', 'minotauro', 'chacal', 'demonio', 'banshee', 'celestial'] } }, { ...dica('sem_escalar'), se: { povo: ['centauro', 'naga', 'harpia'] } }], aoConcluir: [cena('torre_acende')] }),
    etapa('voltar', 'O céu inteiro viu', conversa('maira', 'vento_depois', 'Voltar e falar com Maíra', 'refugio')),
  ], { recompensa: premio(5, 1.3, { pocao_vida: 2, isca_raiz: 1 }) }),
  ...PRINCIPAIS_POVOS,
  P('p15_fogueiras', 'A Noite das Fogueiras', 'Ato III', 33, 28, { feita: ['p08_malho', 'p11_balanca', 'p12_nome_dela', 'p13_dois_mares', 'p14_chifre'], aliados: 6 }, 'refugio', 'Seis torres acesas. Uma colina cheia. Amanhã, a fortaleza.', [
    etapa('postos', 'Nenhum corno de guerra atrás de nós', posto('*', 'Tomar quatro postos do rei', { qtd: 4, lugar: null }), {}),
    etapa('carta', 'Maíra não está comendo', [vai('refugio', 'Voltar ao Refúgio'), conversa('maira', 'conselho_carta', 'Falar com Maíra a sós', 'refugio')], { aoIniciar: [item('carta_portoes'), hora(20)] }),
    etapa('fogueira', 'Uma fogueira por povo', conversa('aurelio', 'conselho_fala', 'Falar para os que vieram', 'refugio'), { aoIniciar: [cena('conselho')], aoConcluir: [hora(4), SALVA] }),
  ], { recompensa: premio(33, 0.9, { pocao_vida_forte: 4, pocao_lume: 3, oleo_luz: 2 }) }),
  P('p16_portas', 'As Portas de Dentro', 'Ato III', 35, 30, { feita: ['p15_fogueiras'] }, 'fortaleza', 'Da última vez você saiu pelo esgoto. Desta vez, bata antes de entrar.', [
    etapa('muralha', 'Derrube os portões', [mexe('portao_fortaleza', 1, 'fortaleza', 'Abrir o portão de lenha (ou entrar pelo esgoto)'), vai('fort_patio', 'Chegar ao Pátio de Armas', { ordem: true })], { aoIniciar: [cena('portas_dentro'), clima('tempestade'), musica('combate'), objeto('portao_fortaleza', 'fortaleza', 'Usar o aríete')] }),
    etapa('patio', 'Fila de escudos', [mata('soldado', 4, 'fort_patio', 'Romper a linha dos soldados'), mata('cavaleiro_boca', 2, 'fort_patio', 'Derrubar os Cavaleiros da Boca')], { aoIniciar: [spawnar('soldado', 'fort_patio', 4), spawnar('cavaleiro_boca', 'fort_patio', 2), spawnar('arqueiro', 'fort_patio', 2)], aoConcluir: [porta('portao_interno'), fala('maira', 'O portão de dentro subiu. Anda!')] }),
    etapa('bento', 'A cela do fundo', [liberta('preso_colheita', 5, 'fort_celas', 'Libertar os presos da Colheita'), conversa('bento', 'bento_cela', 'Encontrar o Bento', 'fort_celas', { ordem: true })], { aoIniciar: [npc('bento', 'fort_celas'), objeto('preso_colheita', 'fort_celas', 'Abrir a cela', 5, { evento: 'libertou' })], aoConcluir: [SALVA] }),
    etapa('ferrolho', 'A capitã está esperando', mata('ferrolho', 1, 'fort_patio', 'Vencer a Capitã Ferrolho'), { aoIniciar: [spawnar('ferrolho', 'fort_patio', 1, { poupar: true }), musica('chefe')] }),
    etapa('lia', 'Ela largou uma das facas', conversa('ferrolho', 'lia_escolha', 'Decidir', 'fort_patio'), { aoConcluir: [SALVA] }),
    etapa('torre', 'As lanternas', [mexe('lanterna_mestra', 3, 'fort_torre', 'Quebrar as três lanternas-mestras'), mata('malaquias', 1, 'fort_torre', 'Derrotar Malaquias')], { aoIniciar: [spawnar('malaquias', 'fort_torre'), spawnar('colhedor', 'fort_torre', 2), objeto('lanterna_mestra', 'fort_torre', 'Quebrar a lanterna', 3)], aoConcluir: [cena('malaquias_fim'), porta('porta_trono'), SALVA] }),
  ], { recompensa: premio(35, 1.6, { pocao_vida_forte: 3 }) }),
  P('p17_banquete', 'O Rei Voraz', 'Ato III', 37, 31, { feita: ['p16_portas'] }, 'fort_salao', 'Uma mesa para duzentos. Um prato.', [
    etapa('salao', 'A porta do salão está aberta', [vai('fort_salao', 'Entrar no Salão do Banquete'), conversa('aldemar', 'rei_banquete', 'Encarar o rei', 'fort_salao', { ordem: true })], { aoIniciar: [porta('porta_trono'), npc('aldemar', 'fort_salao')], aoConcluir: [cena('banquete')] }),
    etapa('luta', 'Fome', mata('rei_voraz', 1, 'fort_salao', 'Derrotar Aldemar, o Rei Voraz'), { aoIniciar: [spawnar('rei_voraz', 'fort_salao', 1, { poupar: true }), musica('chefe')] }),
    etapa('fim', 'Ele ainda está mastigando', conversa('aldemar', 'rei_escolha', 'Decidir o destino do rei', 'fort_salao'), { aoConcluir: [musica('explorar'), SALVA] }),
  ], { recompensa: premio(37, 1.2, { pocao_vida_forte: 4, pocao_lume: 4 }) }),
  P('p18_vorhaz', 'O Outro Lado da Corrente', 'Ato III', 39, 32, { feita: ['p17_banquete'] }, 'dragao', 'O rei caiu. A corrente, não. E agora ninguém segura a outra ponta.', [
    etapa('cratera', 'O que parecia montanha', [vai('dragao', 'Ir à Cratera de Vorhaz'), conversa('vorhaz_npc', 'vorhaz_fala', 'Ficar de pé diante dele', 'dragao', { ordem: true })], { aoIniciar: [clima('cinzas')], aoConcluir: [cena('vorhaz_acorda')] }),
    etapa('luta', 'Trezentos anos de fome', mata('vorhaz', 1, 'dragao', 'Sobreviver a Vorhaz'), { aoIniciar: [spawnar('vorhaz', 'dragao', 1, { poupar: true }), musica('chefe')] }),
    etapa('elo', 'O último elo', conversa('vorhaz_npc', 'vorhaz_escolha', 'Decidir', 'dragao')),
  ], { aoConcluir: [hora(6), clima('limpo', 40), cena('fim'), { acao: 'final' }, marca('fim_de_jogo'), SALVA], recompensa: premio(39, 1.5, { liberto_costas: 1 }) }),
];
