// MISSÕES 6 a 14 — uma por povo (ou dupla de povos). Abrem pelo nível, em qualquer ordem.
import * as F from './faz.js';
const { spawnar, cena, fala, item, tira, marca, rep, clima, hora, npc, objeto, SALVA, vai, conversa, mata, pega, mexe, liberta, torre, posto, etapa, premio, musica, dica } = F;
const P = (id, nome, nivel, lugar, resumo, etapas, o) => ({ id, tipo: 'principal', nome, capitulo: 'Ato II', nivel, nivelMin: Math.max(1, nivel - 3), requer: { feita: ['p05_fumaca'] }, lugar, resumo, etapas, ...o });
const CHEFE = musica('chefe'), CALMA = musica('explorar');
export const PRINCIPAIS_POVOS = [
  P('p06_fio_verde', 'Fio Verde', 7, 'elfos', 'Saelin não abre a floresta para ninguém. O sobrinho dela saiu por isso. E alguém vendeu o nome dele.', [
    etapa('floresta', 'A floresta também está olhando', [vai('elfos', 'Entrar em Sylvaren'), conversa('saelin', 'saelin_porta', 'Falar com Saelin', 'elfos', { ordem: true })]),
    etapa('erian', 'Um fio verde preso numa cerca de ferro', [mata('soldado', 3, 'posto2', 'Vencer a escolta do posto'), liberta('erian', 1, 'posto2', 'Abrir a jaula de Erian', { ordem: true })], { aoIniciar: [spawnar('soldado', 'posto2', 3), spawnar('arqueiro', 'posto2', 1), objeto('erian', 'posto2', 'Abrir a jaula', 1, { evento: 'libertou' })], aoConcluir: [item('manto_erian'), marca('erian_livre'), npc('erian', 'elfos'), fala('erian', 'Eles sabiam o meu nome. Eu só disse meu nome num lugar. Numa festa.'), SALVA] }),
    etapa('festa', 'A festa que não acaba', [vai('satiros', 'Ir à Clareira da Festa'), pega('lista_filandro', 1, 'satiros', 'Procurar atrás dos barris')], { aoIniciar: [hora(20), objeto('lista_filandro', 'satiros', 'Papel dobrado atrás do barril', 1, { evento: 'pegou' })] }),
    etapa('filandro', 'Vinte nomes por um', conversa('filandro', 'filandro_confronto', 'Confrontar Filandro', 'satiros')),
    etapa('nino', 'A troca é hoje à noite', [mata('soldado', 3, 'satiros', 'Impedir a troca'), liberta('nino', 1, 'satiros', 'Soltar Nino', { ordem: true })], { aoIniciar: [spawnar('soldado', 'satiros', 3), spawnar('escudeiro', 'satiros', 1), objeto('nino', 'satiros', 'Cortar a corda', 1, { evento: 'libertou' })], aoConcluir: [marca('nino_livre'), npc('nino', 'satiros'), tira('lista_filandro')] }),
    etapa('volta', 'Leve o manto para casa', conversa('saelin', 'saelin_volta', 'Devolver o manto a Saelin', 'elfos'), { aoConcluir: [cena('saelin_manto'), tira('manto_erian')] }),
  ], { aoConcluir: [marca('aliado_elfo'), marca('aliado_satiro'), rep('elfo', 25), rep('satiro', 20), SALVA], recompensa: premio(7, 1.5, { no_elfico: 1 }) }),
  P('p07_fome', 'O Que Morde Por Dentro', 10, 'lupinos', 'Os lobos da Toca estão ficando ocos. Vargo tem uma cura. Uma só.', [
    etapa('toca', 'Não corra. Não sorria com os dentes.', [vai('lupinos', 'Encontrar a Toca'), conversa('vargo', 'vargo_encontro', 'Falar com Vargo', 'lupinos', { ordem: true })]),
    etapa('ocos', 'Eram da matilha', mata('lupino_oco', 3, 'lupinos', 'Dar descanso aos ocos'), { aoIniciar: [hora(22), spawnar('lupino_oco', 'lupinos', 3)], aoConcluir: [fala('vargo', 'O do meio era o Dente. Ele ensinou meio bando a nadar. ...Vamos.')] }),
    etapa('loba', 'A flor cresce onde ela dorme', [mata('mae_loba', 1, 'lupinos', 'Vencer a Loba Oca'), pega('flor_lua', 1, 'lupinos', 'Colher a flor-de-lua', { ordem: true })], { aoIniciar: [spawnar('mae_loba', 'lupinos'), objeto('flor_lua', 'lupinos', 'Colher a flor', 1, { evento: 'pegou' }), CHEFE], aoConcluir: [CALMA, SALVA] }),
    etapa('flor', 'Uma flor, muitos nomes', conversa('vargo', 'vargo_flor', 'Entregar a flor a Vargo', 'lupinos'), { aoConcluir: [tira('flor_lua'), { ...cena('irma_vargo'), se: { marcas: { vargo: 'irma' } } }, hora(6)] }),
  ], { aoConcluir: [marca('aliado_lupino'), rep('lupino', 25), SALVA], recompensa: premio(10, 1.3, { isca_carne: 3, dente_leite: 1 }) }),
  P('p10_rota', 'A Rota e a Raiz', 12, 'centauros', 'Metade da tribo quer partir. A outra metade já afiou as lanças. Pai e filha não se falam há onze dias.', [
    etapa('tribo', 'O acampamento desmontado pela metade', [vai('centauros', 'Chegar ao acampamento da Rota'), conversa('haleon', 'haleon_rota', 'Falar com Háleon', 'centauros', { ordem: true })]),
    etapa('ivra', 'A outra metade', conversa('ivra', 'ivra_lanca', 'Falar com Ivra', 'centauros')),
    etapa('domador', 'O homem que vende freios', [mata('cacador_premio', 3, 'posto3', 'Derrubar os caçadores do Domador'), mata('capataz_ruivo', 1, 'posto3', 'Derrotar Dom Fulgêncio'), liberta('centauro_preso', 3, 'posto3', 'Cortar os freios dos cativos', { ordem: true })], { aoIniciar: [spawnar('cacador_premio', 'posto3', 3), spawnar('capataz_ruivo', 'posto3'), objeto('centauro_preso', 'posto3', 'Cortar o freio', 3, { evento: 'libertou' }), CHEFE], aoConcluir: [CALMA, item('conta_partida'), SALVA] }),
    etapa('decisao', 'Onze dias', conversa('haleon', 'rota_decisao', 'Levar a conta partida a Háleon', 'centauros'), { aoConcluir: [cena('rota_partida'), tira('conta_partida'), marca('conheceu_centauros')] }),
  ], { aoConcluir: [rep('centauro', 25), SALVA], recompensa: premio(12, 1.3, { conta_travessia: 1, racao_festa: 2 }) }),
  P('p08_malho', 'O Primeiro Elo', 14, 'anoes', 'Alguém forjou a corrente que prende um dragão. Alguém que ainda está vivo, e que muda de assunto muito alto.', [
    etapa('korrun', 'A montanha tem batimento', [vai('anoes', 'Chegar à Forja de Korrun'), conversa('brogan', 'brogan_muda', 'Falar com Brogan', 'anoes', { ordem: true }), conversa('tilda', 'tilda_molde', 'Ouvir o que Tilda não disse na frente do pai', 'anoes', { ordem: true })]),
    etapa('molde', 'A oficina lacrada', [mata('golem', 2, 'anoes', 'Passar pelos golens de guarda'), pega('molde_corrente', 1, 'anoes', 'Achar o molde', { ordem: true })], { aoIniciar: [spawnar('golem', 'anoes', 2), objeto('molde_corrente', 'anoes', 'Molde coberto por um pano', 1, { evento: 'pegou' })] }),
    etapa('fornalha', 'Alguém deixou o fogo aceso', mata('forja_viva', 1, 'anoes', 'Derrubar a Fornalha'), { aoIniciar: [spawnar('forja_viva', 'anoes'), CHEFE], aoConcluir: [CALMA, SALVA] }),
    etapa('verdade', 'Era tão bonita', conversa('brogan', 'brogan_verdade', 'Mostrar o molde a Brogan', 'anoes'), { aoConcluir: [cena('brogan_corrente')] }),
    etapa('torre', 'O raio mora no pico', torre('altar_raio', 'Acender a Torre do Raio'), { aoIniciar: [clima('tempestade')], aoConcluir: [cena('torre_acende')] }),
  ], { aoConcluir: [marca('aliado_anao'), rep('anao', 25), SALVA], recompensa: premio(14, 1.6, { rebite_brogan: 1, aco: 6 }) }),
  P('p09_ovos', 'Vinte e Quatro', 17, 'harpias', 'Uma harpia conta ovos a noite inteira. A conta não fecha, e ela sabe por quê.', [
    etapa('ninho', 'Suba. Ou peça carona.', [vai('harpias', 'Alcançar os Ninhos Negros'), conversa('corvina', 'corvina_conta', 'Falar com Corvina', 'harpias', { ordem: true })]),
    etapa('ovos', 'Três ovos numa carroça', [mata('soldado', 3, 'posto4', 'Parar os carregadores'), pega('ovo_harpia', 3, 'posto4', 'Recuperar os ovos')], { aoIniciar: [spawnar('soldado', 'posto4', 3), spawnar('besteiro', 'posto4', 2), objeto('ovo_harpia', 'posto4', 'Ovo embrulhado em palha', 3, { evento: 'pegou' })], aoConcluir: [SALVA] }),
    etapa('rainha', 'A que contou antes dela', mata('rainha_oca', 1, 'harpias', 'Vencer a Mãe das Ocas'), { aoIniciar: [spawnar('rainha_oca', 'harpias'), CHEFE], aoConcluir: [CALMA] }),
    etapa('conta', 'Vinte e dois. Vinte e três.', conversa('corvina', 'corvina_ovos', 'Devolver os ovos', 'harpias'), { aoConcluir: [cena('ovos'), tira('ovo_harpia', 3)] }),
  ], { aoConcluir: [marca('aliado_harpia'), rep('harpia', 25), SALVA], recompensa: premio(17, 1.3, { casca_ovo: 1, pena: 8 }) }),
  P('p13_dois_mares', 'Dois Mares', 19, 'porto', 'Barcos somem numa noite sem vento. O porto culpa as sereias. As sereias não negam.', [
    etapa('cais', 'Ninguém pesca há três semanas', [vai('porto', 'Chegar ao porto'), conversa('janaina', 'janaina_cais', 'Falar com Janaína', 'porto', { ordem: true }), conversa('tristao', 'talasso_corpos', 'Encontrar Tálasso debaixo do cais', 'porto', { ordem: true })]),
    etapa('oleo', 'A mancha vem de terra', [mexe('barril_oleo', 4, 'posto6', 'Queimar os barris de óleo do rei'), mata('corsario', 4, 'posto6', 'Vencer os corsários da coroa')], { aoIniciar: [spawnar('corsario', 'posto6', 4), objeto('barril_oleo', 'posto6', 'Barril com a boca do rei', 4)], aoConcluir: [SALVA] }),
    etapa('quilha', 'O que o óleo acordou', mata('quebra_quilha', 1, 'porto', 'Vencer o Quebra-Quilha'), { aoIniciar: [spawnar('quebra_quilha', 'porto'), clima('tempestade'), CHEFE], aoConcluir: [CALMA, clima('limpo')] }),
    etapa('ondara', 'Ela está sentada na pedra, esperando alguém mentir', conversa('ondara', 'ondara_pedra', 'Falar com Ondara', 'porto'), { aoConcluir: [cena('dois_mares')] }),
    etapa('torre', 'A torre dentro da maré', torre('altar_agua', 'Acender a Torre da Água'), { aoConcluir: [cena('torre_acende')] }),
  ], { aoConcluir: [marca('aliado_sereia'), rep('sereia', 25), rep('humano', 8), SALVA], recompensa: premio(19, 1.6, { concha_dupla: 1, pocao_vida_forte: 2 }) }),
  P('p12_nome_dela', 'O Nome Dela', 22, 'banshees', 'A febre veio pelo rio. O choro veio antes. No pântano, uma curandeira e uma morta procuram a mesma coisa.', [
    etapa('templo', 'Água parada não mente', [vai('nagas', 'Chegar ao Templo de Nhal'), conversa('nahari', 'nahari_febre', 'Falar com Nahari', 'nagas', { ordem: true })]),
    etapa('raiz', 'Colha falando baixo', [pega('casca_antidoto', 3, 'nagas', 'Colher casca de raiz-mãe'), mata('naga_oca', 2, 'nagas', 'Afastar as nagas ocas')], { aoIniciar: [spawnar('naga_oca', 'nagas', 2), objeto('casca_antidoto', 'nagas', 'Raiz-mãe', 3, { evento: 'pegou' })], aoConcluir: [SALVA] }),
    etapa('remedio', 'Não dá para todos', conversa('nahari', 'nahari_escolha', 'Decidir com Nahari', 'nagas'), { aoConcluir: [tira('casca_antidoto', 3)] }),
    etapa('capela', 'Ela sabe o nome de todo mundo', [vai('banshees', 'Ir à Capela Afundada'), conversa('nivea', 'nivea_choro', 'Falar com a que chora', 'banshees', { ordem: true })], { aoIniciar: [hora(23), clima('neblina')] }),
    etapa('afogado', 'O sino toca sozinho', [mata('afogado', 1, 'banshees', 'Enfrentar o Afogado'), pega('nome_nivea', 1, 'banshees', 'Ler o livro de óbitos', { ordem: true })], { aoIniciar: [spawnar('afogado', 'banshees'), objeto('nome_nivea', 'banshees', 'Livro inchado de água', 1, { evento: 'pegou' }), CHEFE], aoConcluir: [CALMA, SALVA] }),
    etapa('nome', 'Uma linha apagada com a unha', conversa('nivea', 'nivea_nome', 'Dizer o nome dela', 'banshees'), { aoConcluir: [cena('nome_nivea'), tira('nome_nivea')] }),
    etapa('torre', 'Escuro também é abrigo', torre('altar_sombra', 'Acender a Torre da Sombra'), { aoConcluir: [cena('torre_acende')] }),
  ], { aoConcluir: [marca('aliado_naga'), marca('aliado_banshee'), rep('naga', 25), rep('banshee', 25), SALVA], recompensa: premio(22, 1.8, { lagrima_nivea: 1, antidoto: 3 }) }),
  P('p11_balanca', 'A Balança Vazia', 27, 'chacais', 'Os mortos fazem fila há onze anos. Sem o peso, a juíza não julga. Sem julgamento, eles levantam.', [
    etapa('salao', 'Tire os sapatos, se tiver', [vai('chacais', 'Entrar no Salão da Balança'), conversa('anakhet', 'anakhet_fila', 'Falar com Anakhet', 'chacais', { ordem: true })]),
    etapa('mortos', 'A fila perdeu a paciência', mata('sentinela_osso', 4, 'chacais', 'Deitar as sentinelas'), { aoIniciar: [spawnar('sentinela_osso', 'chacais', 4)] }),
    etapa('ermida', 'O ladrão deixou uma vela acesa', [vai('altar_luz', 'Subir à Ermida'), conversa('serafiel', 'serafiel_peso', 'Falar com o Irmão Serafim', 'altar_luz', { ordem: true })], { aoConcluir: [item('peso_balanca')] }),
    etapa('juiz', 'Alguém sentou na cadeira dela', mata('juiz_sem_peso', 1, 'chacais', 'Derrotar o Juiz Sem Peso'), { aoIniciar: [spawnar('juiz_sem_peso', 'chacais'), CHEFE], aoConcluir: [CALMA, SALVA] }),
    etapa('peso', 'Uma pena de cobre', conversa('anakhet', 'anakhet_peso', 'Devolver o peso', 'chacais'), { aoConcluir: [cena('balanca'), tira('peso_balanca')] }),
    etapa('torre', 'Uma luz que não cobra', torre('altar_luz', 'Acender a Torre da Luz'), { aoConcluir: [cena('torre_acende')] }),
  ], { aoConcluir: [marca('aliado_chacal'), marca('aliado_celestial'), rep('chacal', 25), rep('celestial', 20), SALVA], recompensa: premio(27, 1.7, { plaqueta_vazia: 1, oleo_luz: 3 }) }),
  P('p14_chifre', 'Chifre Partido', 31, 'minotauros', 'Eles cavaram a estrada, os porões e as próprias celas. Falta alguém dizer que podem parar.', [
    etapa('caldeira', 'O chão está quente', [vai('minotauros', 'Chegar à Caldeira'), conversa('bramor', 'bramor_medo', 'Falar com Bramor pela grade', 'minotauros', { ordem: true })]),
    etapa('posto', 'Corte a corda do sino', posto('posto5', 'Tomar o Posto das Cinzas'), { aoIniciar: [spawnar('soldado', 'posto5', 4), spawnar('capitao', 'posto5', 1), dica('posto')], aoConcluir: [SALVA] }),
    etapa('zharel', 'Onze páginas', conversa('zharel', 'zharel_contrato', 'Falar com Zharel nas Fendas', 'altar_fogo'), { aoIniciar: [item('contrato_zharel')] }),
    etapa('feitor', 'Ele também foi preso aqui', [mata('feitor_brasa', 1, 'minotauros', 'Derrotar o Feitor'), liberta('minotauro_preso', 6, 'minotauros', 'Abrir as galerias', { ordem: true })], { aoIniciar: [spawnar('feitor_brasa', 'minotauros'), objeto('minotauro_preso', 'minotauros', 'Quebrar a grade', 6, { evento: 'libertou' }), CHEFE], aoConcluir: [CALMA, SALVA] }),
    etapa('parar', 'E agora?', conversa('bramor', 'bramor_ponte', 'Falar com Bramor', 'minotauros'), { aoConcluir: [cena('caldeira_livre')] }),
    etapa('torre', 'O fogo antes do rei', torre('altar_fogo', 'Acender a Torre do Fogo'), { aoIniciar: [clima('cinzas')], aoConcluir: [cena('torre_acende')] }),
  ], { aoConcluir: [marca('aliado_minotauro'), marca('aliado_demonio'), rep('minotauro', 25), rep('demonio', 15), tira('contrato_zharel'), SALVA], recompensa: premio(31, 1.8, { chifre_bramor: 1, obsidiana: 4 }) }),
];
// XP extra (só XP, o ouro não muda): sem isto, quem faz só a história para sem nível para abrir a próxima (p09, p11 a p14).
// As secundárias continuam valendo: o nível recomendado das principais segue acima do mínimo.
const XP_EXTRA = { p08_malho: 1.5, p09_ovos: 1.3, p13_dois_mares: 1.7, p12_nome_dela: 3.1, p11_balanca: 2.5 };
for (const m of PRINCIPAIS_POVOS) if (XP_EXTRA[m.id]) m.recompensa.xp = Math.round(m.recompensa.xp * XP_EXTRA[m.id] / 10) * 10;
