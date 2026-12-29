// HISTÓRIA — a origem de Feralume, cenas, dicas, cartas e inscrições do mundo, o final, e o que mostra tudo isso na tela.
//   ligarNarrativa(J) (fim do arquivo): toca as cenas em texto, mostra dicas e o epílogo, e põe cartas/pedras no mundo para ler.
//   Nada aqui toca em DOM ou Three.js na importação: o teste em node importa este arquivo.
// Uso: a ação {acao:'cena', cena:'abertura'} pede ao líder para tocar CENAS[id]: lista de planos {dur (s), cam (indicação), quem, texto, anim, som}.
//   Texto com quem=null é narração. {nome} é trocado pelo nome do jogador (regras.missoes.texto(t)). Toda cena pode ser pulada.
//   final(estado) -> { id, titulo, paragrafos[] } calcula o fim com base nas escolhas.
import { NPCS } from './personagens.js';
const p = (dur, cam, texto, quem = null, o = {}) => ({ dur, cam, texto, quem, ...o });
// `preto` = cartão em tela preta; `tit` = título grande do cartão.
const c = (dur, texto, o = {}) => p(dur, 'cartão: tela preta', texto, null, { preto: true, ...o });
export const CENAS = {
  abertura: { nome: 'Lenha', planos: [
    c(6, 'No começo havia frio, e nada que soubesse que estava frio.', { som: 'vento' }),
    c(8, 'Então a primeira fera abriu os olhos. Chamava-se Vorhaz, e trazia no peito uma brasa do tamanho de um lago. Ele respirou, e a luz saiu.'),
    c(8, 'Onde o sopro caiu, alguma coisa acordou: na raiz, o elfo; na pedra, o anão; no vento da planície, o centauro; na água parada, a naga. Os homens vieram do último suspiro. Ficaram com pouca luz e muita teimosia.'),
    c(7, 'A essa luz deram o nome de lume. À terra onde ela ficou, o nome de quem a deu.', { tit: 'FERALUME' }),
    c(8, 'Os povos ergueram seis torres para que o sopro do dragão chegasse igual a todos. Durante trezentos anos ninguém precisou ser dono de nada que brilhasse.'),
    c(7, 'Veio então um inverno de onze meses. E um bom rei que não soube perder.'),
    c(7, 'Ele desceu à cratera com uma corrente. Prendeu uma ponta no pescoço do dragão e a outra no próprio trono. Subiu corado. Subiu com fome.'),
    c(6, 'Vinte anos depois, o povo não diz mais o nome dele. Diz apenas:', { tit: 'O REI VORAZ', som: 'corrente' }),
    p(5, 'escuro total, só som de água', 'Masmorra da fortaleza. Cela do fundo.', null, { som: 'gota', preto: true }),
    p(6, 'lanterna de ferro sugando uma claridade do peito de um preso', 'O rei descobriu que lume se come. No bicho, ele brilha nos olhos. Na gente, na teimosia.', null, { som: 'colheita', preto: true }),
    p(5, 'sobe das correntes até o rosto do jogador, olhos fechados', 'Ontem foi a sua vez de ser comido.', null, { anim: 'algemado_parado', preto: true }),
    p(5, 'close: os olhos abrem, com um fio de luz', '{nome}, abra os olhos. A sua não apagou.', null, { anim: 'algemado_acordar' })] },
  correntes_soltas: { nome: 'O elo', planos: [p(3, 'close no elo rachado', 'O ferro que o rei mandou fazer para durar para sempre abre como pão velho.', null, { anim: 'soltar_correntes', som: 'corrente' }), p(3, 'plano médio, Bento de olhos arregalados', 'Trinta anos de barca e eu nunca vi um nó desses se soltar.', 'bento')] },
  quase_pego: { nome: 'O canto no escuro', planos: [p(3.5, 'de dentro do esconderijo, botas param a um palmo', 'Botas de ferro. Param a um palmo do seu rosto.', null, { som: 'passo_metal' }), p(4, 'a lanterna varre a lenha; a respiração do jogador embaça a madeira', 'Eu sinto o cheiro de vocês.', 'ferrolho'), p(3, 'a mão dela alcança a lona', 'A mão dela encontra a lona. O seu coração faz barulho demais.', null, { som: 'coracao' }), p(5, 'Bento, no escuro, sem querer, assobia três notas', 'E no escuro, sem querer, Bento assobia. Três notas. Cantiga de barqueiro.', null, { som: 'cantiga_assobio' }), p(5, 'a mão para no ar. O rosto dela desmancha por um segundo', 'Essa... quem...', 'ferrolho'), p(4, 'ela leva a mão à testa, dor; a trombeta toca longe; ela sai', 'Nas jaulas! Todos nas jaulas!', 'ferrolho', { som: 'trombeta' })] },
  bento_fica: { nome: 'A grade', planos: [p(4, 'a grade do esgoto só sobe com alguém no cabrestante', 'Sabe o que é uma eclusa? Alguém tem que ficar na roda.', 'bento'), p(5, 'Bento põe o apito na mão do jogador e fecha os dedos em volta', 'Ela tinha nove anos. Assobia isso perto dela. Ela vai saber.', 'bento'), p(4, 'tochas chegando atrás dele', 'Vai, fagulha. Barqueiro não atravessa pra si.', 'bento'), p(4, 'a grade cai entre os dois', 'A grade desce. Do lado de lá, três notas, cada vez mais longe.', null, { som: 'grade' })] },
  primeira_luz: { nome: 'Manhã', planos: [p(4, 'mão tapando o sol; os olhos ardem', 'Luz. Dói. Não pare.', null, { som: 'vento' }), p(7, 'grua: do cano na encosta até o vale inteiro, seis torres apagadas ao longe', 'Você tinha esquecido que o mundo era desse tamanho.'), p(4, 'o jogador respira fundo. Uma risada, quase choro', 'Seis torres mortas no horizonte. Um dragão preso debaixo de uma delas. E você, livre, sem ter pedido licença a ninguém.')] },
  refugio_chegada: { nome: 'Os que sobraram', planos: [p(5, 'paliçada, fumaça de cozinha, gente de vários povos parando o que faz', 'Cento e doze pessoas. Quarenta pratos.'), p(4, 'Maíra com o arco puxado, depois baixando', 'Se é espião, é o pior que já mandaram. Olha o estado disso.', 'maira')] },
  torre_acende: { nome: 'A torre acorda', planos: [p(3, 'a mão toca a pedra', 'A pedra está morna. Ela lembra.', null, { anim: 'magia_toque' }), p(5, 'a luz sobe pelas ranhuras e estoura no céu', 'Em algum lugar muito fundo, um dragão puxa o ar pela primeira vez em anos.', null, { som: 'torre' }), p(5, 'giro em volta do jogador no topo, o mapa se abrindo', 'Durante trezentos anos as torres dividiram o lume entre todos. O rei as apagou para não ter de dividir.')] },
  saelin_manto: { nome: 'O ponto que faltava', planos: [p(5, 'Erian na ponte da aldeia. Ninguém se mexe', 'Sylvaren inteira olha. Ninguém desce da árvore.'), p(5, 'Saelin atravessa a ponte devagar, para, conserta a gola dele', 'Você emagreceu.', 'saelin'), p(4, 'o abraço que ela não sabe dar direito', 'Duzentos e doze anos, e ela ainda não sabe onde pôr os braços. Põe assim mesmo.')] },
  irma_vargo: { nome: 'A irmã', planos: [p(5, 'a flor abre na mão do jogador', 'A flor-de-lua abre uma vez só. Não há segunda.'), p(5, 'Vargo segura a cabeça da irmã no colo, cantando baixo', 'Shh. Sou eu. É o Vargo. Sou eu.', 'vargo')] },
  brogan_corrente: { nome: 'O molde', planos: [p(4, 'o molde bate na mesa; o barulho cala a forja', 'O molde bate na mesa. Pela primeira vez em um século, a forja de Korrun para.'), p(6, 'Brogan envelhece vinte anos numa respiração', 'Disseram que era para segurar o fim do mundo. E a gente fez bonito. Fez tão bonito.', 'brogan')] },
  ovos: { nome: 'A conta', planos: [p(5, 'Corvina conta em voz baixa, as garras tremendo', 'Vinte e dois. Vinte e três...', 'corvina'), p(4, 'o último ovo racha por dentro', 'Vinte e quatro. O último racha por dentro e reclama.', null, { som: 'ovo' })] },
  rota_partida: { nome: 'Duas rotas', planos: [p(5, 'pai e filha de costas um para o outro, a poeira no meio', 'Duas estradas saem do mesmo acampamento.'), p(5, 'Háleon tira metade das contas do cordão', 'Para a volta. Quem leva isso volta. É a regra.', 'haleon')] },
  balanca: { nome: 'O peso', planos: [p(5, 'a pena de cobre pousa no prato; o templo solta o ar', 'Uma pena de cobre. É o quanto pesa uma vida bem contada.'), p(6, 'centenas de vultos atravessam o salão em silêncio; um deles acena', 'Podem ir. Obrigada pela paciência.', 'anakhet')] },
  nome_nivea: { nome: 'O nome dela', planos: [p(5, 'a água da capela fica lisa', 'Clarice. Eu me chamava Clarice.', 'nivea'), p(5, 'ela ri; a risada dá arrepio, mas é uma risada', 'Que nome bonito para uma pessoa morta.', 'nivea')] },
  dois_mares: { nome: 'Dois mares', planos: [p(5, 'o farol acende; velas voltando no horizonte', 'O farol de Maréalta acende. Velas voltam do horizonte.'), p(5, 'Ondara na pedra, Tálasso na água, sem se olhar, de mãos dadas', 'Os dois irmãos não se olham. Também não soltam as mãos.')] },
  caldeira_livre: { nome: 'Sem corrente', planos: [p(4, 'Bramor olha a chave na palma da mão', 'Eu não sei o que fazer depois.', 'bramor'), p(5, 'um a um, os minotauros largam as picaretas; o som vai parando', '', null, { som: 'silencio' }), p(4, 'Bramor levanta a cabeça até o fim, talvez pela primeira vez', 'Então a gente começa pela ponte.', 'bramor')] },
  conselho: { nome: 'A noite das fogueiras', planos: [p(6, 'fogueiras no morro do Refúgio, uma por povo que veio', 'Vieram os que podiam. Vieram alguns que não podiam.'), p(6, 'Lírio afina, e pela primeira vez ninguém pede para ele parar', '')] },
  portas_dentro: { nome: 'A porta da frente', planos: [p(5, 'a fortaleza de baixo para cima, chuva', 'A fortaleza. Desta vez vista de fora, de baixo, com gente ao seu lado.'), p(5, 'fila de escudos que não combinam', 'Da última vez eu abri esses portões. Hoje eu derrubo.', 'aurelio')] },
  lia_lembra: { nome: 'A última estrofe', planos: [p(5, 'as facas caem', 'As duas facas caem na pedra.', null, { som: 'cantiga_completa' }), p(6, 'ela completa o verso, sem voz', 'Era a barca... a barca tinha o meu nome.', 'ferrolho'), p(6, 'Bento na porta da cela, segurando-se na parede', 'Tem, filha. Nunca pintei outro.', 'bento')] },
  lia_morre: { nome: 'Conta fechada', planos: [p(5, 'ela cai de joelhos e mexe a boca, sem som', 'Ela cai de joelhos. A boca procura uma coisa que o rei levou.'), p(6, 'três notas assobiadas, muito baixo', 'De onde... eu conheço isso?', 'ferrolho')] },
  malaquias_fim: { nome: 'Castiçal', planos: [p(5, 'as lanternas estouram uma a uma', 'Uma a uma, as lanternas estouram.'), p(5, 'milhares de fagulhas sobem pela torre e saem pela janela', 'Cada uma sabia para onde ir.')] },
  banquete: { nome: 'O banquete', planos: [p(6, 'mesa para duzentos, um só prato', 'Eu guardei um lugar. Eu sempre guardo.', 'aldemar'), p(5, 'a corrente sai do trono e some no chão, esticada', 'Do outro lado tem alguém que também não come há muito tempo.', 'aldemar')] },
  rei_julgado: { nome: 'Fome', planos: [p(6, 'Aldemar no chão, pequeno dentro das peles', 'Como eles se chamavam? Os meus meninos. Você sabe? Alguém sabe?', 'aldemar')] },
  rei_morto: { nome: 'Prato vazio', planos: [p(5, 'a coroa rola até bater no pé da mesa', 'A coroa rola até o pé da mesa. Ninguém a apanha.'), p(4, 'a corrente do trono arrebenta. A terra ruge ao longe', 'A ponta do trono se solta. Muito longe, a outra ponta se mexe.', null, { som: 'dragao_longe' })] },
  vorhaz_acorda: { nome: 'O outro lado da corrente', planos: [p(6, 'a cratera; o que parecia montanha abre um olho', 'Aquela montanha no meio da cratera abre um olho. A primeira fera. A que deu nome a tudo.'), p(6, 'as marcas do ferro no pescoço, até o osso', 'VOCÊ TAMBÉM USOU FERRO.', 'vorhaz_npc')] },
  fim: { nome: 'Fim', planos: [p(8, 'grua sobre o vale ao amanhecer, seis torres acesas', 'Amanhece em Feralume.')] },
};
export const DICAS = {
  mover: 'Arraste do lado esquerdo para andar. Do lado direito, para olhar.', correntes: 'Toque no ritmo do brilho para forçar o elo rachado.', agachar: 'Agachado, você faz menos barulho. Fique fora da luz das tochas.', olho_fera: 'Olho de Fera: destaca rastros, inimigos e coisas úteis por alguns segundos.',
  eliminar: 'Chegue por trás, agachado, e toque em ELIMINAR.', esconder: 'Lenha, feno e lona escondem você. Se já viram, não adianta.', combate: 'Toque: golpe leve. Segure: golpe pesado. BLOQUEAR na hora certa abre contra-ataque.', aviso_vermelho: 'Aviso vermelho não dá para bloquear. Esquive.', aviso_branco: 'Aviso claro: bloqueie no último instante para aparar.',
  roupa: 'O que o inimigo veste, você pode vestir. Abra o inventário.', poder: 'Poderes gastam lume. Golpes acertados devolvem um pouco.', escalar: 'Segure PULAR perto de parede com apoio para subir.', sem_escalar: 'Seu corpo não escala paredes. Procure o contrapeso, a rampa ou a trilha: todo lugar importante tem um caminho para você.', planar: 'No ar, segure PULAR para planar.', galope: 'Segure CORRER para galopar. Solte antes da vala e pule.', quatro_patas: 'Segure CORRER para pôr as mãos no chão.', nadar_naga: 'Na água você é mais rápido que qualquer barco. Use os rios como estrada.', investida: 'A INVESTIDA quebra portões e paredes rachadas.', ver_mortos: 'Você vê os mortos. Alguns só querem conversar.',
  torre: 'Torres abrem o mapa e dão um poder novo.', posto: 'Tome um posto derrotando o capitão. Se ninguém tocar a trombeta, a recompensa é maior.', domar: 'Enfraqueça ou acalme a fera, ofereça a isca certa e não se mexa.', evoluir: 'Vínculo e nível fazem a fera crescer. Essências escolhem o que ela vai virar.', forja: 'Leve material a uma bigorna para melhorar arma e roupa.', viagem: 'Do mapa, viaje para torres acesas e refúgios.', noite: 'De noite aparecem outros bichos. E os guardas enxergam menos.',
};
// ——— CARTAS E INSCRIÇÕES. tipo: 'pedra' (inscrição numa estela), 'mural' ou 'carta'. lugar = id de LUGARES/LOCAIS; dx,dz = deslocamento (m).
const L = (id, tipo, lugar, dx, dz, titulo, texto) => ({ id, tipo, lugar, dx, dz, titulo, texto });
export const LORE = [
  // o reino e o rei
  L('mural1', 'mural', 'valdouro', 14, 9, 'O Inverno Sem Fim', 'Nevou onze meses. O rei Aldemar mandou servir a própria mesa na praça. Dizem que comia por último e que, no fim, não comia.'),
  L('mural2', 'mural', 'valdouro', -18, 6, 'Os Dois Príncipes', 'Tomé e Isaque. Sete e cinco anos. O sino tocou duas vezes na mesma manhã.'),
  L('mural3', 'mural', 'posto5', -9, 11, 'A Descida', 'O rei desceu à cratera com uma corrente anã e uma escrivã. Subiu sozinho, corado e com fome.'),
  L('mural4', 'mural', 'altar_vento', 8, 7, 'O que as torres faziam', 'Seis torres respiravam o lume do dragão e o soltavam no vento, igual para todos. Por isso trigo crescia em pedra.'),
  L('mural5', 'mural', 'posto1', 11, -8, 'Primeira Colheita', 'Com as torres apagadas, o lume passou a vir por um cano só: a corrente, do dragão ao trono. Quando não bastou, começou a vir de gente.'),
  L('mural6', 'mural', 'masm_cela', 1.6, -1.6, 'Escrito na parede da cela', 'Trinta e dois dias. O barqueiro assobia. Não é tão ruim quando ele assobia.'),
  L('parede_cisterna', 'mural', 'masm_cisterna', 5, -4, 'Riscado com uma colher', 'SE VOCÊ ESTÁ LENDO, ACHOU A ÁGUA. SIGA ELA. ELA SABE SAIR. EU NÃO SOUBE NADAR.'),
  // a origem: a versão de cada povo
  L('origem', 'pedra', 'refugio', 22, -16, 'A Pedra do Primeiro Sopro', 'Antes de todos, a fera. No peito da fera, a brasa. No sopro da fera, nós. Que ninguém diga "meu" ao que foi soprado. (Catorze marcas de mãos, patas, garras e cascos.)'),
  L('p_elfos', 'pedra', 'elfos', 26, 14, 'Bordado em Pedra, Sylvaren', 'O primeiro sopro caiu numa raiz, e a raiz disse "eu". Fomos os primeiros acordados e os últimos a admitir que houve outros.'),
  L('p_anoes', 'pedra', 'anoes', -20, 16, 'Placa da Forja, Korrun', 'A brasa dormia na rocha. Batemos, e ela respondeu. Juramos nunca fazer com o martelo o que não se possa desfazer. (A última linha foi raspada.)'),
  L('p_satiros', 'pedra', 'satiros', 17, -12, 'Verso num Barril', 'O dragão bocejou numa tarde de outono e saímos nós, já rindo. Ninguém sabe do quê. Continuamos, por precaução.'),
  L('p_centauros', 'pedra', 'centauros', -24, 15, 'Marco da Rota', 'O vento do sopro correu a planície sem achar onde parar. Deu em nós. Quem para muito tempo vira dono, e quem vira dono vira presa.'),
  L('p_harpias', 'pedra', 'harpias', 14, 10, 'Riscos de Garra', 'A brasa subiu e não quis descer. Somos essa parte. Conte os ovos. Conte de novo. O que é contado não se perde.'),
  L('p_nagas', 'pedra', 'nagas', 21, -14, 'Estela de Nhal', 'Na água parada o sopro fez um círculo. Do círculo saímos, sem pressa. Toda febre é uma conta que o rio cobra.'),
  L('p_banshees', 'pedra', 'banshees', -12, 13, 'Lápide sem Nome', 'Quando o primeiro vivente apagou, o lume dele não soube para onde ir. Alguém precisava chorar para mostrar o caminho.'),
  L('p_chacais', 'pedra', 'chacais', 30, 18, 'Pórtico de Anhur', 'Ao morrer, o lume volta à fera. Pesamos antes, para que volte sem dívida. Se a fera estiver presa, para onde volta?'),
  L('p_lupinos', 'pedra', 'lupinos', 13, -13, 'Tronco Marcado', 'O sopro passou pela lua e voltou frio. Metade de nós é desse frio. A matilha é o que aquece a outra metade.'),
  L('p_minotauros', 'pedra', 'minotauros', -22, -18, 'Parede da Caldeira', 'Nascemos do calor debaixo da fera. Éramos mestres de pontes. Escreva isto antes que esqueçamos: MESTRES DE PONTES.'),
  L('p_demonios', 'pedra', 'altar_fogo', -10, 8, 'Cláusula Zero', 'Do que a brasa queimou e não consumiu viemos nós. Guardamos a palavra escrita, porque o fogo apaga a falada. Todo contrato tem saída.'),
  L('p_celestiais', 'pedra', 'altar_luz', 9, -9, 'Degrau da Ermida', 'Fomos a luz que subiu, não achou ninguém e voltou. Alguns de nós ainda não aceitaram a segunda parte.'),
  L('p_sereias', 'pedra', 'porto', 25, -20, 'Âncora Gravada', 'O sopro que caiu no mar não apagou. Aprendemos a cantar para a terra firme ouvir onde estamos. Ela entende errado.'),
  L('p_leoninos', 'pedra', 'posto3', 10, 12, 'Caco de Jarro, Oru', 'O sopro bateu no capim alto e o capim levantou a cabeça. Leve terra consigo. Um dia volta e devolve.'),
  // cartas
  L('carta_rainha', 'carta', 'fort_salao', 7, 5, 'Carta da rainha Isaura', 'Aldemar, você perguntou se ainda há o que comer. Há. O que não há é você na mesa. Os meninos não voltam se o reino inteiro apagar. Vou para o norte. Não mande me buscar. Coma alguma coisa.'),
  L('diario_rei1', 'carta', 'fort_patio', -12, -8, 'Diário do rei, primeira folha', 'Hoje dividi o último trigo do celeiro real. Uma velha beijou minha mão. Tomé perguntou se rei também sente fome. Respondi que rei sente por último.'),
  L('diario_rei2', 'carta', 'posto4', 9, -10, 'Diário do rei, folha manchada', 'A escrivã diz que há calor bastante no peito da fera para nunca mais faltar nada a ninguém. Perguntei o preço. Ela mandou eu ler. Não li. Os meninos tossiam.'),
  L('diario_rei3', 'carta', 'fort_torre', -6, 6, 'Diário do rei, última folha', 'Fome. Fome. Havia dois nomes que eu repetia à noite. Começavam com T e com I. Malaquias diz que não importa. Malaquias tem razão. Fome.'),
  L('nota_zharel', 'carta', 'posto5', 12, -6, 'Margem de um contrato', 'Página nove, caso alguém se importe: a corrente tem DUAS pontas. O que o rei puxa de um lado, a fome do bicho puxa do outro. Eu avisei em letra miúda. Muito miúda. — Z.'),
  L('carta_brogan', 'carta', 'anoes', 18, -10, 'Rascunho nunca enviado', 'Pai, o senhor disse que a corrente era para segurar o fim do mundo. Ontem ouvi o dragão. Não parecia o fim do mundo. Parecia alguém.'),
  L('carta_aurelio', 'carta', 'posto2', -10, -9, 'Ordem com selo partido', 'Ao cavaleiro (nome raspado a faca): o rei garante, pela própria fome, que nenhum morador será tocado se os portões amanhecerem abertos. Queime esta folha. (Não foi queimada.)'),
  L('carta_lia', 'carta', 'masm_grade', -2, 2, 'Letra de criança', 'Pai, aqui a cozinha é grande. A moça falou que se eu for boa posso ir embora na primavera. Eu sou boa. A cantiga eu canto baixo pra não esquecer. Vem de barca.'),
  L('carta_malaquias', 'carta', 'fort_celas', 8, -6, 'Caderno de Malaquias', 'Guardei a dor de Ilse num frasco. Funcionou. Ela sorriu e perguntou quem eu era. Registro como êxito parcial. Próxima tentativa: frascos maiores.'),
  L('carta_soldado', 'carta', 'posto6', -8, 7, 'Carta de um soldado', 'Mãe, pagam em dobro pra gente não perguntar o que vai nos barris. Então não pergunto. A senhora ia perguntar. Manda lembrança pro cachorro.'),
  L('carta_mensageiro', 'carta', 'saida', 9, 12, 'Bilhete numa bolsa de couro', 'Se achar isto: tem gente escondida na colina, onde se vê fumaça de sopa. Não vá correndo. A moça do arco atira em quem corre.'),
  L('carta_helga', 'carta', 'refugio', -20, 18, 'Lista na porta da cozinha', 'Cento e doze bocas. Trigo para doze dias. Quem souber caçar, cace. Quem não souber, aprenda com a Maíra. Quem não quiser, lave panela. — Greta'),
  L('profecia', 'carta', 'dragao', -38, 30, 'Folha presa numa pedra quente', 'Não é profecia, que eu não sou dessas. É aritmética: fome presa só cresce. Ou alguém solta, ou alguém mata, ou alguém toma o lugar do rei. Escolha antes de chegar lá. — um viajante'),
];
export const lidos = e => LORE.filter(l => e.marcas['lore_' + l.id]).length;
// ——— FINAL
const vivo = (e, k, v = true) => e.marcas[k] === v;
export function final(e) {
  const m = e.marcas, aliados = Object.keys(m).filter(k => k.startsWith('aliado_') && m[k]).length;
  const P = []; let id, titulo;
  if (vivo(e, 'vorhaz_destino', 'coroa')) {
    id = 'novo_voraz'; titulo = 'Só Mais Um Inverno';
    P.push('A corrente serviu na sua mão como se tivesse sido medida. Vorhaz não gritou. Só fechou os olhos, como quem reconhece um caminho.', 'No primeiro ano, você dividiu tudo. No segundo, quase tudo. O trigo deu em pedra, as crianças engordaram, e ninguém perguntou de onde vinha.', 'Uma noite você acordou com fome. Não era fome de comida.');
  } else if (vivo(e, 'vorhaz_destino', 'livre')) {
    id = aliados >= 11 ? 'aurora' : 'ceu_aberto'; titulo = aliados >= 11 ? 'Feralume' : 'Céu Aberto';
    P.push('O último elo caiu na cinza sem fazer barulho. Vorhaz ficou parado um bom tempo, como quem não acredita. Depois abriu as asas, e o vento derrubou todo mundo sentado.', 'Ele passou uma vez por cima do vale. Uma só. O lume voltou às torres como chuva em telhado.');
    P.push(aliados >= 11 ? 'Naquela primavera, os povos construíram uma ponte no lugar dos portões. Bramor mediu cada pedra. Levou dois anos e nenhuma chibata.' : 'Nem todos vieram, e quem ficou de fora demorou a acreditar. Reconstruir é mais lento quando faltam mãos. Mas começou.');
  } else {
    id = 'cinza_quente'; titulo = 'Cinza Quente';
    P.push('Vorhaz morreu olhando para cima. As torres brilharam forte por sete dias e depois foram baixando, como fogueira que ninguém alimenta.', 'O reino está livre. O lume vai durar uma geração, talvez duas, diz o Téo, refazendo a conta. Vocês vão ter de aprender a plantar no frio.');
  }
  P.push(m.rei_destino === 'poupado' ? 'Aldemar vive num quarto de cima, no Refúgio. Come pouco. Toda manhã alguém lhe diz os nomes dos filhos — Tomé, Isaque — e toda manhã é a primeira vez.' : 'Enterraram o rei entre dois túmulos pequenos. Aurélio não foi. Greta foi, e levou pão.');
  if (m.lia_destino === 'salva') P.push('Lia não lembrou de tudo. Lembrou do cheiro do rio. Bento diz que dá para construir uma barca inteira a partir disso. Os dois discutem todo dia. É a coisa mais bonita do Refúgio.');
  else P.push('Bento pintou outro nome embaixo do nome antigo na barca, bem pequeno, para caberem os dois: Lia, Ferrolho. Leva gente de graça às quintas.');
  if (m.segredo_aurelio === 'revelado') P.push('Aurélio contou a verdade diante de todos. Metade foi embora. No outro dia, um terço voltou. Ele diz que é mais do que merece e conserta portões.');
  else if (m.segredo_aurelio === 'guardado') P.push('Você nunca falou da carta. Aurélio sabe que você sabe. Às vezes, na fogueira, ele quase conta. Um dia conta.');
  if (m.filandro === 'perdoado') P.push('Na Clareira, Nino dança mal e com vontade. Filandro parou de roer as unhas.'); else if (m.filandro === 'exposto') P.push('Filandro lê, toda lua cheia, os vinte nomes. Ninguém pediu. Nino segura a lanterna.');
  if (m.vargo === 'matilha') P.push('Vargo usa duas alianças no cordão agora. A matilha tem onze filhotes e nenhum nasceu com fome.'); else if (m.vargo === 'irma') P.push('A irmã de Vargo aprendeu a uivar de novo, desafinado. A matilha ficou menor. Ninguém o culpa em voz alta.');
  if (m.centauros === 'guerra') P.push('Ivra guia a Rota. Háleon corre atrás, reclamando do passo, com metade das contas no pescoço.'); else if (m.centauros === 'rota') P.push('Os centauros voltaram no outono, todos, com três potros nascidos no caminho. Um deles se chama {nome}.');
  if (m.zharel === 'livre') P.push('Zharel abriu um cartório. A placa diz: "Leio antes de você assinar. De graça."');
  if (m.libertou_todos) P.push('Todo ano, no dia da fuga, os que estavam nas jaulas se juntam, contam-se em voz alta e brindam ao barulho que você fez.');
  if (id !== 'novo_voraz') P.push('E você? ' + (e.povo === 'centauro' ? 'Dizem que foi visto no horizonte, correndo sem ter de quê.' : e.povo === 'harpia' ? 'Dizem que há um ninho novo na torre mais alta, e que a conta fecha.' : 'Dizem que ainda anda por aí. Que se você assobiar três notas na estrada, à noite, às vezes alguém responde.'));
  const n = lidos(e);
  if (n >= 20) P.push('No inverno seguinte, {nome} contou a história inteira em volta do fogo: a fera, o sopro, o bom rei, a corrente. Juntou pedra por pedra, carta por carta. As crianças pediram de novo. É assim que ela não se repete.');
  return { id, titulo, aliados, paragrafos: P.map(t => t.replaceAll('{nome}', e.nome)) };
}
export const nomeDe = id => NPCS[id]?.nome ?? id;

// ——————————————————————————————————————————————————————————————— NA TELA (só navegador)
const CSS = `.nar{position:fixed;inset:0;z-index:30;display:flex;flex-direction:column;justify-content:flex-end;align-items:center;font-family:Letra,Georgia,serif;color:#f1e8d5;cursor:pointer;user-select:none;-webkit-user-select:none;touch-action:manipulation;transition:background-color 1s}
.nar.escuro{background:radial-gradient(ellipse at 50% 115%,#3a1d0c 0,#0b0807 45%,#040404 100%);justify-content:center}
.nar:before,.nar:after{content:'';position:absolute;left:0;right:0;height:11vh;background:#000}.nar:before{top:0}.nar:after{bottom:0}
.nar .cx{position:relative;z-index:1;max-width:min(760px,86vw);text-align:center;padding:0 0 calc(13vh + 8px);opacity:0;transform:translateY(10px);transition:opacity .9s,transform 1.4s;text-shadow:0 2px 8px #000,0 0 22px #000}
.nar.escuro .cx{padding:0}.nar .cx.on{opacity:1;transform:none}
.nar h1{margin:0 0 .35em;font:600 clamp(30px,8vmin,66px)/1.1 Marca,Letra,serif;letter-spacing:.12em;color:#e6b86a}
.nar p{margin:0;font-size:clamp(18px,4.6vmin,28px);line-height:1.45;text-wrap:balance}.nar b{display:block;font-size:.72em;letter-spacing:.1em;color:#edc07c;margin-bottom:.3em}
.nar button{position:absolute;z-index:2;right:max(16px,env(safe-area-inset-right));top:calc(5.5vh - 20px);height:40px;padding:0 18px;background:#141110;border:1px solid #6d5535;color:#d9cdb4;font:500 16px Corpo,sans-serif;cursor:pointer}
.nar small{position:absolute;z-index:2;bottom:calc(5.5vh - 8px);font:400 13px Corpo,sans-serif;color:#8f8575}
.nar.ler{background:rgba(5,4,4,.72);justify-content:center}.nar.ler:before,.nar.ler:after,.nar.ler small{display:none}
.nar .folha{width:min(560px,88vw);max-height:80vh;overflow:auto;padding:28px 32px;background:linear-gradient(#e8dab6,#cdb98c);color:#2b2013;box-shadow:0 18px 60px #000,inset 0 0 50px rgba(100,70,30,.45);text-align:left}
.nar.pedra .folha,.nar.mural .folha{background:linear-gradient(#7c776c,#55514a);color:#f4eedd;text-align:center}
.nar .folha h2{margin:0 0 .6em;font:600 clamp(20px,5vmin,28px)/1.2 Letra,serif}.nar .folha p{font-size:clamp(17px,4.2vmin,22px)}`;
const SOBE = { correntes_soltas: 1, quase_pego: 1 };

// Camada de texto: cenas em sequência (fila), leitura de cartas e epílogo. Pausa o mundo enquanto aberta.
export function criarCinema(J) {
  const fila = []; let atual = null;
  if (!document.getElementById('nar-css')) { const s = document.createElement('style'); s.id = 'nar-css'; s.textContent = CSS; document.head.appendChild(s); }
  const ui = J.ui;
  if (ui) Object.defineProperty(ui, 'pausado', { configurable: true, get: () => !!atual || ui.pilha.length > 0 });
  const no = (tag, cls, txt, pai) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt) e.textContent = txt; pai?.appendChild(e); return e; };
  const texto = t => J.regras?.missoes?.texto(t) ?? t;
  function proxima() {
    const item = fila.shift(); if (!item) return;
    const raiz = no('div', 'nar ' + (item.ler ? 'ler ' + item.ler.tipo : ''), '', document.body), tempos = [];
    let i = -1;
    const fim = () => { tempos.forEach(clearTimeout); removeEventListener('keydown', tecla, true); raiz.remove(); atual = null; item.pronto?.(); proxima(); };
    const passo = () => {
      tempos.forEach(clearTimeout); tempos.length = 0;
      const P = item.planos[++i]; if (!P) return fim();
      raiz.classList.toggle('escuro', !!P.preto); cx.classList.remove('on');
      tempos.push(setTimeout(() => {
        cx.textContent = ''; if (P.tit) no('h1', '', P.tit, cx);
        const par = no('p', '', '', cx); if (P.quem) no('b', '', NPCS[P.quem]?.nome, par); par.append(texto(P.texto));
        cx.classList.add('on'); if (P.som) try { J.som?.tocar?.(P.som); } catch { }
      }, i ? 450 : 60));
      tempos.push(setTimeout(passo, 1000 * Math.max(P.dur || 4, 2.2 + P.texto.length / 17)));
    };
    let cx;
    const tecla = e => { e.stopImmediatePropagation(); e.preventDefault(); if (e.repeat) return; if (e.code === 'Escape') fim(); else if (['Space', 'Enter', 'KeyE'].includes(e.code)) item.ler ? fim() : passo(); };
    atual = { fim }; addEventListener('keydown', tecla, true);
    const botao = no('button', '', item.ler ? 'Fechar' : 'Pular', raiz); botao.onclick = e => { e.stopPropagation(); fim(); };
    if (item.ler) {
      const f = no('div', 'folha', '', raiz); no('h2', '', item.ler.titulo, f); no('p', '', texto(item.ler.texto), f);
      raiz.onclick = e => { if (e.target === raiz) fim(); };
    } else {
      cx = no('div', 'cx', '', raiz); no('small', '', 'toque para continuar', raiz);
      raiz.onclick = passo; passo();
    }
    try { document.exitPointerLock?.(); } catch { }
  }
  const poe = item => new Promise(pronto => { fila.push({ ...item, pronto }); if (!atual) proxima(); });
  return {
    get ativo() { return !!atual; },
    cena(id) { const planos = (CENAS[id]?.planos || []).filter(P => P.texto); return planos.length ? poe({ planos: SOBE[id] ? planos.map(P => ({ ...P, dur: 3 })) : planos }) : Promise.resolve(); },
    ler(l) { return poe({ ler: l }); },
    epilogo(f) { return poe({ planos: [{ preto: true, tit: f.titulo, texto: 'Epílogo', dur: 5 }, ...f.paragrafos.map(t => ({ preto: true, texto: t, dur: 8 })), { preto: true, tit: 'FERALUME', texto: 'Obrigado por ficar aceso.', dur: 8 }] }); },
    pular() { fila.length = 0; atual?.fim(); },
  };
}

// Estelas, murais e cartas no mundo. Devolve { interagir(), atualizar(dt) }.
export async function criarAchados(J, cinema) {
  const T = await import('three'), { posicaoDe } = await import('./missoes.js');
  const mat = (cor, o) => new T.MeshStandardMaterial({ color: cor, roughness: .92, ...o });
  const tela = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d')); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return t; };
  const runas = tela(128, 192, g => { g.strokeStyle = '#ffd28a'; g.lineWidth = 3; g.lineCap = 'round'; let s = 7; const r = n => (s = (s * 137 + 41) % 997) % n; for (let y = 22; y < 180; y += 27) for (let x = 20; x < 100; x += 24) { g.beginPath(); g.moveTo(x + r(12), y); g.lineTo(x + r(12), y + 17); g.lineTo(x + r(16), y + r(16)); g.stroke(); } });
  const luz = tela(64, 64, g => { const d = g.createRadialGradient(32, 32, 0, 32, 32, 32); d.addColorStop(0, 'rgba(255,230,170,1)'); d.addColorStop(.25, 'rgba(255,190,100,.45)'); d.addColorStop(1, 'rgba(255,170,80,0)'); g.fillStyle = d; g.fillRect(0, 0, 64, 64); });
  const pedra = mat('#77736a', { flatShading: true }), papel = mat('#d9c796'), fita = mat('#8a2f24');
  const gr = new T.DodecahedronGeometry(1, 0), gRolo = new T.CylinderGeometry(.075, .075, .46, 10), gLaco = new T.CylinderGeometry(.085, .085, .06, 10);
  const marcaRuna = new T.MeshBasicMaterial({ map: runas, transparent: true, depthWrite: false, toneMapped: false });
  const malha = (g, m, pai, x, y, z, sx = 1, sy = sx, sz = sx) => { const o = new T.Mesh(g, m); o.position.set(x, y, z); o.scale.set(sx, sy, sz); o.castShadow = o.receiveShadow = true; pai.add(o); return o; };
  const estela = () => {
    const g = new T.Group(), forma = new T.Shape(); forma.moveTo(-.55, 0); forma.lineTo(-.48, 1.55); forma.quadraticCurveTo(-.1, 2.15, .42, 1.7); forma.lineTo(.58, 0); forma.closePath();
    const bloco = new T.ExtrudeGeometry(forma, { depth: .26, bevelThickness: .05, bevelSize: .05, bevelSegments: 1, curveSegments: 5 }); bloco.translate(0, -.1, -.13);
    malha(bloco, pedra, g, 0, 0, 0); for (const s of [1, -1]) { const q = new T.Mesh(new T.PlaneGeometry(.72, 1.08), marcaRuna); q.position.set(0, .9, s * .186); q.rotation.y = s < 0 ? Math.PI : 0; g.add(q); }
    malha(gr, pedra, g, -.55, .06, .12, .3, .2, .26); malha(gr, pedra, g, .6, .05, -.1, .22, .16, .24); return g;
  };
  const carta = () => { const g = new T.Group(); malha(gr, pedra, g, 0, .14, 0, .42, .24, .36); const r = malha(gRolo, papel, g, 0, .45, 0); r.rotation.z = Math.PI / 2; const f = malha(gLaco, fita, g, 0, .45, 0); f.rotation.z = Math.PI / 2; return g; };
  const lista = [];
  for (const l of LORE) {
    const p = posicaoDe(l.lugar); if (!p) continue;
    const x = p.x + l.dx, z = p.z + l.dz, dentro = p.y < -100, y = dentro ? p.y : J.terreno?.altura(x, z) ?? p.y;
    const g = dentro && l.tipo !== 'carta' ? new T.Group() : l.tipo === 'carta' ? carta() : estela();
    g.position.set(x, y, z); g.rotation.y = (l.id.length * 1.7) % 6.28;
    const brilho = new T.Sprite(new T.SpriteMaterial({ map: luz, blending: T.AdditiveBlending, depthWrite: false, transparent: true })); brilho.position.y = dentro ? 1.1 : l.tipo === 'carta' ? .75 : 2.35; g.add(brilho);
    g.visible = false; J.cena.add(g); lista.push({ l, g, brilho, x, y, z });
  }
  let tempo = 0;
  const lido = l => !!J.regras?.e?.marcas['lore_' + l.id];
  function alcance() { const P = J.jogador?.pos; if (!P) return null; let m = null, d = 2.4; for (const a of lista) { if (Math.abs(a.y - P.y) > 2.5) continue; const k = Math.hypot(a.x - P.x, a.z - P.z); if (k < d) { d = k; m = a; } } return m; }
  return {
    lista,
    interagir() {
      const a = alcance(); if (!a) return false;
      const e = J.regras?.e, novo = e && !lido(a.l);
      cinema.ler(a.l).then(() => {
        if (!novo) return;
        e.marcas['lore_' + a.l.id] = true; J.regras.emitir?.('leu', { alvo: a.l.id }); J.regras.ganharXp?.(40);
        J.ui?.aviso?.({ titulo: a.l.tipo === 'carta' ? 'Carta encontrada' : 'Inscrição lida', texto: `${lidos(e)} de ${LORE.length} pedaços da história` });
      });
      return true;
    },
    atualizar(dt) {
      const P = J.jogador?.pos; if (!P) return; tempo += dt;
      for (const a of lista) { const d = Math.hypot(a.x - P.x, a.z - P.z); a.g.visible = d < 110 && Math.abs(a.y - P.y) < 80; if (!a.g.visible) continue; const k = lido(a.l) ? .16 : .55 + Math.sin(tempo * 2.4 + a.x) * .14; a.brilho.scale.set(k, k, k); }
    },
  };
}

// UMA LINHA no jogo.js, logo depois de ligarHistoria(J) e antes de regras.missoes.comecar().
export function ligarNarrativa(J) {
  const cinema = J.cinema = criarCinema(J), H = J.historia, foto = new URLSearchParams(location.search).has('foto');
  let achados = null;
  criarAchados(J, cinema).then(a => { achados = J.achados = a; }).catch(e => console.warn('achados', e));
  J.regras.em('acao', a => {
    if (a.acao === 'cena' && !foto) cinema.cena(a.cena);
    else if (a.acao === 'dica' && DICAS[a.dica]) J.ui?.dica?.(DICAS[a.dica], 8);
    else if (a.acao === 'final' && a.final) cinema.epilogo(a.final);
  });
  if (H) {
    const interagir = H.interagir, atualizar = H.atualizar;
    H.interagir = () => cinema.ativo || interagir() || !!achados?.interagir();
    H.atualizar = dt => { atualizar(dt); achados?.atualizar(dt); };
  }
  return { cinema, get achados() { return achados; } };
}
