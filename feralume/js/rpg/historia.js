// HISTÓRIA — cenas (roteiro de câmera), dicas, textos de mundo e o final.
// Uso: a ação {acao:'cena', cena:'abertura'} pede ao líder para tocar CENAS[id]: lista de planos {dur (s), cam (indicação), quem, texto, anim, som}.
//   Texto com quem=null é narração. {nome} é trocado pelo nome do jogador (regras.missoes.texto(t)). Toda cena pode ser pulada.
//   final(estado) -> { id, titulo, paragrafos[] } calcula o fim com base nas escolhas.
import { NPCS } from './personagens.js';
const p = (dur, cam, texto, quem = null, o = {}) => ({ dur, cam, texto, quem, ...o });
export const CENAS = {
  abertura: { nome: 'Lenha', planos: [p(5, 'escuro total, só som de água', 'Todo ser vivo carrega uma luz. Os velhos chamam de lume.', null, { som: 'gota' }), p(5, 'fresta: tocha passando do lado de fora da porta', 'No bicho, ele brilha nos olhos. Na gente, na teimosia.'), p(6, 'lanterna de ferro sugando uma claridade do peito de um preso', 'O rei descobriu que dá para comer.', null, { som: 'colheita' }), p(5, 'sobe das correntes até o rosto do jogador, olhos fechados', 'Ontem foi a sua vez de ser comido.', null, { anim: 'algemado_parado' }), p(4, 'close: os olhos abrem, com um fio de luz', 'Só que a sua não apagou.', null, { anim: 'algemado_acordar' })] },
  correntes_soltas: { nome: 'O elo', planos: [p(2.5, 'close no elo rachado', '', null, { anim: 'soltar_correntes', som: 'corrente' }), p(3, 'plano médio, Bento de olhos arregalados', 'Trinta anos de barca e eu nunca vi um nó desses se soltar.', 'bento')] },
  quase_pego: { nome: 'O canto no escuro', planos: [p(3, 'de dentro do esconderijo, botas param a um palmo', '', null, { som: 'passo_metal' }), p(4, 'a lanterna varre a lenha; a respiração do jogador embaça a madeira', 'Eu sinto o cheiro de vocês.', 'ferrolho'), p(3, 'a mão dela alcança a lona', '', null, { som: 'coracao' }), p(5, 'Bento, no escuro, sem querer, assobia três notas', '', 'bento', { som: 'cantiga_assobio' }), p(5, 'a mão para no ar. O rosto dela desmancha por um segundo', 'Essa... quem...', 'ferrolho'), p(4, 'ela leva a mão à testa, dor; a trombeta toca longe; ela sai', 'Nas jaulas! Todos nas jaulas!', 'ferrolho', { som: 'trombeta' })] },
  bento_fica: { nome: 'A grade', planos: [p(4, 'a grade do esgoto só sobe com alguém no cabrestante', 'Sabe o que é uma eclusa? Alguém tem que ficar na roda.', 'bento'), p(5, 'Bento põe o apito na mão do jogador e fecha os dedos em volta', 'Ela tinha nove anos. Assobia isso perto dela. Ela vai saber.', 'bento'), p(4, 'tochas chegando atrás dele', 'Vai, fagulha. Barqueiro não atravessa pra si.', 'bento'), p(3, 'a grade cai entre os dois', '', null, { som: 'grade' })] },
  primeira_luz: { nome: 'Manhã', planos: [p(4, 'mão tapando o sol; os olhos ardem', '', null, { som: 'vento' }), p(7, 'grua: do cano na encosta até o vale inteiro, seis torres apagadas ao longe', 'Você tinha esquecido que o mundo era desse tamanho.'), p(4, 'o jogador respira fundo. Uma risada, quase choro', '')] },
  refugio_chegada: { nome: 'Os que sobraram', planos: [p(5, 'paliçada, fumaça de cozinha, gente de vários povos parando o que faz', 'Cento e doze pessoas. Quarenta pratos.'), p(4, 'Maíra com o arco puxado, depois baixando', 'Se é espião, é o pior que já mandaram. Olha o estado disso.', 'maira')] },
  torre_acende: { nome: 'A torre acorda', planos: [p(3, 'a mão toca a pedra', '', null, { anim: 'magia_toque' }), p(5, 'a luz sobe pelas ranhuras e estoura no céu', '', null, { som: 'torre' }), p(5, 'giro em volta do jogador no topo, o mapa se abrindo', 'Durante trezentos anos as torres dividiram o lume entre todos. O rei as apagou para não ter de dividir.')] },
  saelin_manto: { nome: 'O ponto que faltava', planos: [p(5, 'Erian na ponte da aldeia. Ninguém se mexe', ''), p(5, 'Saelin atravessa a ponte devagar, para, conserta a gola dele', 'Você emagreceu.', 'saelin'), p(4, 'o abraço que ela não sabe dar direito', '')] },
  irma_vargo: { nome: 'A irmã', planos: [p(5, 'a flor abre na mão do jogador', ''), p(5, 'Vargo segura a cabeça da irmã no colo, cantando baixo', 'Shh. Sou eu. É o Vargo. Sou eu.', 'vargo')] },
  brogan_corrente: { nome: 'O molde', planos: [p(4, 'o molde bate na mesa; o barulho cala a forja', ''), p(6, 'Brogan envelhece vinte anos numa respiração', 'Disseram que era para segurar o fim do mundo. E a gente fez bonito. Fez tão bonito.', 'brogan')] },
  ovos: { nome: 'A conta', planos: [p(5, 'Corvina conta em voz baixa, as garras tremendo', 'Vinte e dois. Vinte e três...', 'corvina'), p(4, 'o último ovo racha por dentro', '', null, { som: 'ovo' })] },
  rota_partida: { nome: 'Duas rotas', planos: [p(5, 'pai e filha de costas um para o outro, a poeira no meio', ''), p(5, 'Háleon tira metade das contas do cordão', 'Para a volta. Quem leva isso volta. É a regra.', 'haleon')] },
  balanca: { nome: 'O peso', planos: [p(5, 'a pena de cobre pousa no prato; o templo solta o ar', ''), p(6, 'centenas de vultos atravessam o salão em silêncio; um deles acena', 'Podem ir. Obrigada pela paciência.', 'anakhet')] },
  nome_nivea: { nome: 'O nome dela', planos: [p(5, 'a água da capela fica lisa', 'Clarice. Eu me chamava Clarice.', 'nivea'), p(5, 'ela ri; a risada dá arrepio, mas é uma risada', 'Que nome bonito para uma pessoa morta.', 'nivea')] },
  dois_mares: { nome: 'Dois mares', planos: [p(5, 'o farol acende; velas voltando no horizonte', ''), p(5, 'Ondara na pedra, Tálasso na água, sem se olhar, de mãos dadas', '')] },
  caldeira_livre: { nome: 'Sem corrente', planos: [p(4, 'Bramor olha a chave na palma da mão', 'Eu não sei o que fazer depois.', 'bramor'), p(5, 'um a um, os minotauros largam as picaretas; o som vai parando', '', null, { som: 'silencio' }), p(4, 'Bramor levanta a cabeça até o fim, talvez pela primeira vez', 'Então a gente começa pela ponte.', 'bramor')] },
  conselho: { nome: 'A noite das fogueiras', planos: [p(6, 'fogueiras no morro do Refúgio, uma por povo que veio', 'Vieram os que podiam. Vieram alguns que não podiam.'), p(6, 'Lírio afina, e pela primeira vez ninguém pede para ele parar', '')] },
  portas_dentro: { nome: 'A porta da frente', planos: [p(5, 'a fortaleza de baixo para cima, chuva', ''), p(5, 'fila de escudos que não combinam', 'Da última vez eu abri esses portões. Hoje eu derrubo.', 'aurelio')] },
  lia_lembra: { nome: 'A última estrofe', planos: [p(5, 'as facas caem', '', 'ferrolho', { som: 'cantiga_completa' }), p(6, 'ela completa o verso, sem voz', 'Era a barca... a barca tinha o meu nome.', 'ferrolho'), p(6, 'Bento na porta da cela, segurando-se na parede', 'Tem, filha. Nunca pintei outro.', 'bento')] },
  lia_morre: { nome: 'Conta fechada', planos: [p(5, 'ela cai de joelhos e mexe a boca, sem som', ''), p(6, 'três notas assobiadas, muito baixo', 'De onde... eu conheço isso?', 'ferrolho')] },
  malaquias_fim: { nome: 'Castiçal', planos: [p(5, 'as lanternas estouram uma a uma', ''), p(5, 'milhares de fagulhas sobem pela torre e saem pela janela', 'Cada uma sabia para onde ir.')] },
  banquete: { nome: 'O banquete', planos: [p(6, 'mesa para duzentos, um só prato', 'Eu guardei um lugar. Eu sempre guardo.', 'aldemar'), p(5, 'a corrente sai do trono e some no chão, esticada', 'Do outro lado tem alguém que também não come há muito tempo.', 'aldemar')] },
  rei_julgado: { nome: 'Fome', planos: [p(6, 'Aldemar no chão, pequeno dentro das peles', 'Como eles se chamavam? Os meus meninos. Você sabe? Alguém sabe?', 'aldemar')] },
  rei_morto: { nome: 'Prato vazio', planos: [p(5, 'a coroa rola até bater no pé da mesa', ''), p(4, 'a corrente do trono arrebenta. A terra ruge ao longe', '', null, { som: 'dragao_longe' })] },
  vorhaz_acorda: { nome: 'O outro lado da corrente', planos: [p(6, 'a cratera; o que parecia montanha abre um olho', ''), p(6, 'as marcas do ferro no pescoço, até o osso', 'VOCÊ TAMBÉM USOU FERRO.', 'vorhaz_npc')] },
  fim: { nome: 'Fim', planos: [p(8, 'grua sobre o vale ao amanhecer, seis torres acesas', '')] },
};
export const DICAS = {
  mover: 'Arraste do lado esquerdo para andar. Do lado direito, para olhar.', correntes: 'Toque no ritmo do brilho para forçar o elo rachado.', agachar: 'Agachado, você faz menos barulho. Fique fora da luz das tochas.', olho_fera: 'Olho de Fera: destaca rastros, inimigos e coisas úteis por alguns segundos.',
  eliminar: 'Chegue por trás, agachado, e toque em ELIMINAR.', esconder: 'Lenha, feno e lona escondem você. Se já viram, não adianta.', combate: 'Toque: golpe leve. Segure: golpe pesado. BLOQUEAR na hora certa abre contra-ataque.', aviso_vermelho: 'Aviso vermelho não dá para bloquear. Esquive.', aviso_branco: 'Aviso claro: bloqueie no último instante para aparar.',
  roupa: 'O que o inimigo veste, você pode vestir. Abra o inventário.', poder: 'Poderes gastam lume. Golpes acertados devolvem um pouco.', escalar: 'Segure PULAR perto de parede com apoio para subir.', sem_escalar: 'Seu corpo não escala paredes. Procure o contrapeso, a rampa ou a trilha: todo lugar importante tem um caminho para você.', planar: 'No ar, segure PULAR para planar.', galope: 'Segure CORRER para galopar. Solte antes da vala e pule.', quatro_patas: 'Segure CORRER para pôr as mãos no chão.', nadar_naga: 'Na água você é mais rápido que qualquer barco. Use os rios como estrada.', investida: 'A INVESTIDA quebra portões e paredes rachadas.', ver_mortos: 'Você vê os mortos. Alguns só querem conversar.',
  torre: 'Torres abrem o mapa e dão um poder novo.', posto: 'Tome um posto derrotando o capitão. Se ninguém tocar a trombeta, a recompensa é maior.', domar: 'Enfraqueça ou acalme a fera, ofereça a isca certa e não se mexa.', evoluir: 'Vínculo e nível fazem a fera crescer. Essências escolhem o que ela vai virar.', forja: 'Leve material a uma bigorna para melhorar arma e roupa.', viagem: 'Do mapa, viaje para torres acesas e refúgios.', noite: 'De noite aparecem outros bichos. E os guardas enxergam menos.',
};
export const LORE = [
  { id: 'mural1', titulo: 'O Inverno Sem Fim', texto: 'Nevou onze meses. O rei Aldemar mandou servir a própria mesa na praça. Dizem que comia por último e que, no fim, não comia.' },
  { id: 'mural2', titulo: 'Os Dois Príncipes', texto: 'Tomé e Isaque. Sete e cinco anos. O sino tocou duas vezes na mesma manhã.' },
  { id: 'mural3', titulo: 'A Descida', texto: 'O rei desceu à cratera com uma corrente anã e uma escrivã. Subiu sozinho, corado e com fome.' },
  { id: 'mural4', titulo: 'O que as torres faziam', texto: 'Seis torres respiravam o lume do dragão e o soltavam no vento, igual para todos. Por isso trigo crescia em pedra.' },
  { id: 'mural5', titulo: 'Primeira Colheita', texto: 'Com as torres apagadas, o lume passou a vir por um cano só. Quando não bastou, começou a vir de gente.' },
  { id: 'mural6', titulo: 'Escrito na parede da cela', texto: 'Trinta e dois dias. O barqueiro assobia. Não é tão ruim quando ele assobia.' },
];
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
  return { id, titulo, aliados, paragrafos: P.map(t => t.replaceAll('{nome}', e.nome)) };
}
export const nomeDe = id => NPCS[id]?.nome ?? id;
