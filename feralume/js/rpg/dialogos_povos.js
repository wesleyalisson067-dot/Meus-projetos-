// DIÁLOGOS das missões 6 a 14 (mesmo formato de dialogos.js)
import { marca, item, rep, tira } from './faz.js';
const D = {}; const d = (id, npc, nos) => { D[id] = { id, npc, nos }; };
export const DIALOGOS_POVOS = D;
d('saelin_porta', 'saelin', {
  a: { t: 'Parado aí está bom. A floresta deixou você chegar até aqui. Eu não deixo passar daqui.', pp: { elfo: 'O ponto da sua gola é de Sylvaren. Mal feito, mas é. Quem ensinou você a costurar e depois deixou ir embora?', humano: 'Humano. A última árvore que um humano elogiou aqui virou cabo de lança.', harpia: 'Asas. As copas são nossas até o segundo galho. Do terceiro para cima, finjo que não vi.', minotauro: 'Cuidado com o teto. Tem ninho na viga. Você é maior do que me descreveram, e pisa mais leve.' }, op: [['O rei quer apagar todo mundo. Vocês também.', 'rei'], ['Vi um fio verde preso na cerca de um posto.', 'fio'], ['O lume daqui está fraco. Vocês sentem?', 'lume']] },
  rei: { t: 'O rei passa. Reis são como geada. Fecha-se a porta e espera-se.', op: [['E quem ficou do lado de fora da porta?', 'fora']] }, lume: { t: 'Eu sinto cada folha que não abriu. Obrigada por me lembrar.', op: [['Alguém seu está lá fora, não está?', 'fora']] }, fio: { t: '... Que verde?', op: [['Verde de folha nova. Com um nome rasgado.', 'fora']] },
  fora: { t: 'Erian. Meu sobrinho. Eu proibi que saísse, então ele saiu. Levaram-no há quarenta dias. O conselho perguntou se eu mandaria buscar. Eu disse que a regra valia para todos.', op: [['Eu não sou da sua regra. Eu busco.', 'busco'], ['Você deixou ele lá quarenta dias?', 'raiva']] },
  raiva: { t: 'Quarenta e um, ao anoitecer. Pode me olhar assim. Eu também me olho.', vai: 'busco' }, busco: { t: 'O posto fica depois do ribeirão. Se ele perguntar... não. Não diga que eu perguntei primeiro. Diga que o tear dele está coberto. Para não pegar pó.' },
});
d('filandro_confronto', 'filandro', {
  a: { t: 'Aí está! Quem salva elfo bebe de graça! Senta, senta, que hoje a— ... Onde você achou esse papel?', pp: { satiro: 'Primo! Prima! Sangue da casa! Hoje a— ... Onde você achou esse papel?' }, op: [['"Um filho igual a vinte nomes." Explica.', 'b'], ['Quantos morreram por essa lista, Filandro?', 'c']] },
  b: { t: 'O Nino tem oito anos. Tem medo de escuro. Eles me mandaram um dente dele. Um dente de leite. Podia ter caído sozinho, eu disse pra mim. Podia. Toda noite eu digo.', vai: 'e' }, c: { t: 'Eu não conto. Se eu contar, eu paro de tocar. E se eu parar de tocar, todo mundo ouve.', vai: 'e' },
  e: { t: 'Falta um nome. O vigésimo. Entregam o menino hoje, na borda da clareira. Eu... ia escrever o seu.', op: [['A gente busca o Nino. O resto, eu não conto a ninguém.', 'perdao', { faz: [marca('filandro', 'perdoado'), rep('satiro', 8)] }], ['A gente busca o Nino. E amanhã você lê esses nomes em voz alta.', 'expor', { faz: [marca('filandro', 'exposto'), rep('elfo', 10), rep('humano', 6)] }]] },
  perdao: { t: 'Por quê? ...Não, não responde. Se você responder, eu choro, e sátiro chorando assusta criança. Vem. Vem, por aqui.' }, expor: { t: 'Em voz alta. ...É. É, tá certo. Mas deixa eu abraçar ele primeiro. Depois ele pode ter vergonha de mim.' },
});
d('saelin_volta', 'saelin', {
  a: { t: 'Ele entrou pela porta e pediu água. Só isso. Como se tivesse ido ao poço. Eu dei a água. Minha mão não parava.', op: [['Trouxe o manto dele. Rasgaram bem no nome.', 'manto'], ['O que ele disse?', 'disse']] },
  disse: { t: 'Que o mundo é grande e fede. E que quer voltar lá. Quarenta dias numa jaula e quer voltar lá.', op: [['Então abre a porta desta vez.', 'manto']] },
  manto: { t: 'No nome. Claro. Dá aqui. Eu bordo de novo, e deixo o último ponto por fazer. Assim a linha puxa de volta, dizem. Superstição de velha. ...Quando você chamar, Sylvaren vai. Eu já cansei de esperar geada passar.' },
});
d('vargo_encontro', 'vargo', {
  a: { t: 'Rrr. Para. Você cheira a ferro velho e sopa. Ferro eu mordo. Sopa... fala.', pp: { lupino: 'Rrr. Você cheira a casa. Uma casa que fechou faz tempo. De que ninhada?', humano: 'Rrr. Humano. O último que veio aqui tinha rede. Você tem cinco segundos e nenhuma rede. Fala.', satiro: 'Rrr. Bode. Sem ofensa. Estou com fome há dois invernos, então fala daí mesmo.' }, op: [['Lutei ao lado de um lobo na masmorra.', 'b', { se: { marcas: { libertou_todos: true } } }], ['Ouvi uivos errados na estrada.', 'c'], ['Quero que a Toca lute contra o rei.', 'e']] },
  b: { t: 'O Miúdo. Voltou ontem, magro feito graveto, falando de alguém que abriu todas as portas. Era você. Senta. Você é pedra desta casa agora.', vai: 'c' }, e: { t: 'Lutar com que dente? Olha em volta. Metade não levanta. A outra metade levanta, e aí é pior.', vai: 'c' },
  c: { t: 'Oco. É assim que a gente chama. O lume sai e o corpo continua. Continua com fome. Não sobe de uma vez: primeiro esquecem piada. Depois nome. Minha irmã esqueceu o meu na terça.', op: [['Tem cura?', 'f']] },
  f: { t: 'Uma flor. Abre no escuro, onde a mais velha das ocas dorme. Uma flor cura um. Não me pergunta quem. Ainda não. Primeiro a gente vê se volta.' },
});
d('vargo_flor', 'vargo', {
  a: { t: 'Tão pequena. Cabe na boca. ...Nahari me disse uma vez que dá para plantar, em vez de comer. Demora. Um inverno, e vira canteiro. Minha irmã não tem um inverno. Ela tem até de manhã.', op: [['Planta. Salva os que vêm depois.', 'planta', { faz: [marca('vargo', 'matilha')] }], ['Dá pra ela. É sua irmã.', 'irma', { faz: [marca('vargo', 'irma')] }], ['Eu não vou escolher isso por você.', 'nao']] },
  nao: { t: 'Não. Ninguém quer. Eu também não quis, por três luas. Fica aqui, então. Só fica. ...Eu sei o que ela diria. Ela ia rir e mandar eu parar de ser filhote. Planta.', faz: [marca('vargo', 'matilha'), rep('lupino', 10)] },
  planta: { t: 'Vou ficar com ela esta noite. Quando amanhecer, eu uivo. Se ouvir um só, sou eu. Não vem. ...A matilha vai com você. Eu prometo em nome dela também.' }, irma: { t: 'Shh. Abre a boca. É amargo, eu sei, você sempre foi chata para remédio. ...Os outros vão me odiar com razão. Você não. Você me deixou ser irmão. A matilha vai com você. A que sobrar.' },
});
d('haleon_rota', 'haleon', {
  a: { t: 'Está vendo aquela nuvem? Chuva em dois dias. Partimos em um. Seja breve, com respeito.', pp: { centauro: 'O seu cordão está curto. Quantas travessias? ...Entendo. Há lugar na fila, se quiser. Sempre há. Partimos em um dia.' }, op: [['Se todos partirem, quem fica para lutar?', 'b'], ['E a sua filha?', 'c']] },
  b: { t: 'Ninguém. É por isso que partimos. Minha avó fugiu deste mesmo reino com outro rei no trono. Estou aqui porque ela correu.', vai: 'c' }, c: { t: 'Ivra diz que correr também cansa. Ela tem dezenove anos e já sabe tudo. Eu também sabia. Falei com ela há onze dias. Se for vê-la... a pata esquerda dela dói no frio. Só isso.' },
});
d('ivra_lanca', 'ivra', {
  a: { t: 'Se veio pedir pra eu ir com meu pai, a saída é por onde você entrou.', op: [['Vim perguntar quem sumiu.', 'b'], ['Ele mandou dizer que a sua pata dói no frio.', 'c']] },
  c: { t: '... Ele mandou dizer isso? Não "volta", não "obedece". A pata. ...Velho teimoso.', vai: 'b' },
  b: { t: 'Três dos nossos. Um homem de bigode encerado, Dom Fulgêncio. Põe freio em gente. FREIO. E vende para puxar carroça de rei. Meu pai disse: "Choramos e seguimos." Eu disse que eu não terminei de chorar.', op: [['Onde ele fica?', 'e'], ['Vamos buscar os três.', 'e']] }, e: { t: 'No posto das dunas. Cavalo bom, chicote comprido, cérebro pequeno. Quebra o sino antes de qualquer coisa. E traz o cordão deles, se... Só traz.' },
});
d('rota_decisao', 'haleon', {
  a: { t: 'Os três voltaram com a boca cortada e a cabeça erguida. Um me perguntou por que eu não fui. Dá-me essa conta. ...Metade é do meu cordão. A outra metade é do dela.', op: [['Fica. Desta vez, corre na direção deles.', 'guerra', { faz: [marca('centauros', 'guerra'), marca('aliado_centauro')] }], ['Leva as crianças e os velhos. Alguém tem que contar a história.', 'rota', { faz: [marca('centauros', 'rota')] }], ['Quem corre sou eu também. Dói ficar. Fica mesmo assim.', 'guerra', { se: { povo: 'centauro' }, faz: [marca('centauros', 'guerra'), marca('aliado_centauro'), rep('centauro', 10)] }]] },
  guerra: { t: 'Minha avó vai me perseguir no outro mundo, e ela era rápida. ...Ivra! IVRA! Vem me ensinar esse passo ridículo de lança.' }, rota: { t: 'Então nos separamos na encruzilhada. Ivra leva os velhos até o vau e eu levo o resto. Metade da conta para cada um. Quem leva isso volta. É a regra. Eu nunca quis tanto que uma regra fosse verdade.' },
});
d('brogan_muda', 'brogan', {
  a: { t: 'VISITA! ENTRA! TIRA A NEVE! Desculpa. Desculpa, é o malho, a gente fica surdo. O que vai ser? Machado? Panela? Panela é mais difícil, sabia?', pp: { anao: 'ENTRA, SANGUE! Que barba é essa, foi cabra? Desculpa. Desculpa, é carinho. O que vai ser?' }, op: [['Quero saber quem forjou a corrente do dragão.', 'b'], ['Quem trabalha naquela oficina lacrada?', 'b']] },
  b: { t: 'PANELA! Eu dizia que panela tem que ter o fundo... o fundo... Olha, estou com o ferro no ponto. Volta outra hora. Tilda! TILDA, ATENDE!' },
});
d('tilda_molde', 'tilda', {
  a: { t: 'Ele gritou "panela", não foi? Ele grita "panela" sempre que alguém fala disso. Eu tenho trinta anos e já ouvi tudo que existe sobre fundo de panela.', op: [['O que tem na oficina?', 'b'], ['Você já perguntou direto?', 'c']] },
  c: { t: 'Perguntei aos doze. Ele chorou dentro da barba e me deu um martelo. Um martelo lindo. Eu queria a resposta.', vai: 'b' }, b: { t: 'O molde de um elo. Um elo da altura desta porta. Fui eu que achei, e fui eu que lacrei de novo, porque sou covarde também. Os golens não me obedecem. Traz pra ele ver. Eu quero estar junto.' },
});
d('brogan_verdade', 'brogan', {
  a: { t: '... Onde é que... Tilda. Você sabia.', op: [['Ela esperou vinte anos por você, Brogan.', 'b'], ['O que essa corrente faz?', 'b']] },
  b: { t: 'Eu tinha dezenove. O pai falou: "Vem um dragão queimar o mundo, e o rei pediu o melhor ferro." E a gente fez. Eu poli cada elo. Cada um. Aí eu vi o bicho. Ele estava dormindo. Estava só dormindo, e a gente pôs aquilo nele.', op: [['Você pode ajudar a desfazer.', 'c'], ['Você era quase criança.', 'e']] },
  e: { t: 'Dezenove. Já sabia pesar ferro. Devia saber pesar o resto.', vai: 'c' }, c: { t: 'Não quebra por fora. Eu fiz bem feito demais, que desgraça. Só quebra quando quem segura a outra ponta larga. O rei. ...Tira o rei, e eu te dou o golpe certo. Korrun vai junto. TILDA! Pega o malho grande! Desculpa. Pega, por favor.' },
});
d('corvina_conta', 'corvina', {
  a: { t: 'Vinte. Vinte e um. Não fala enquanto eu... Pronto. Perdi. Vinte e um. Deviam ser vinte e quatro.', pp: { harpia: 'Vinte. Vinte e um. Você voa. Ótimo. Conta comigo. Vinte e um, certo? Deviam ser vinte e quatro.', centauro: 'Vinte e um. Um cavalo? Aqui em cima? Subiu pelo cesto? Você tem coragem ou não tem joelho. Deviam ser vinte e quatro.', naga: 'Vinte e um. Cobra. COBRA! ...Desculpa. Força do hábito. Você não está olhando para os ovos. Está olhando para mim. Deviam ser vinte e quatro.' }, op: [['Quem levou os três?', 'b'], ['Senta. Eu conto com você.', 'c']] },
  c: { t: 'Eu não sento há nove dias. ...Vinte e um. Você também chegou em vinte e um.', vai: 'b' }, b: { t: 'Soldado de carroça. Subiu, desceu. Um foi roubado. Dois... O vento está para o posto da neve. Vai. Eles esfriam, entende? Eles esfriam.' },
});
d('corvina_ovos', 'corvina', {
  a: { t: 'Dá. Devagar. Quente. Quente. Este... quente. Graças ao vento.', op: [['"Um foi roubado. Dois..." Dois o quê, Corvina?', 'b'], ['Descansa agora.', 'c', { faz: [marca('corvina', 'silencio')] }]] },
  b: { t: 'Dois eu dei. Eles disseram: dois ovos, um ano de paz. Eu fiz a conta. Vinte e dois é mais do que zero. Era uma conta certa. Eu não durmo desde então.', op: [['Conta para o bando. Você não fez a guerra, só a conta.', 'e', { faz: [marca('corvina', 'contou'), rep('harpia', 10)] }], ['Isso morre comigo.', 'c', { faz: [marca('corvina', 'silencio')] }]] },
  e: { t: 'Vão me tirar os ovos. ...Vão. Ou não. Vinte e quatro, de novo. Uma harpia com vinte e quatro ovos pode falar qualquer coisa. Quando for a hora, o céu é seu.' }, c: { t: 'Vinte e dois. Vinte e três. Vinte e... Fica aí até eu terminar? Só até eu terminar. ...Quando for a hora, o céu é seu.' },
});
d('janaina_cais', 'janaina', {
  a: { t: 'TRÊS BARCOS! Em lua calma! Me diz que você veio comprar, matar sereia ou morrer, porque pra conversar eu cobro!', op: [['Vim saber por que elas começaram agora.', 'b'], ['O que mudou há três semanas?', 'b']] },
  b: { t: 'Agora? ...Agora chegou o navio da coroa. Descarregou barril. Eu vendi o cais, não perguntei. Eu nunca pergunto! Pergunta afunda negócio. ...Tem um deles debaixo do meu cais. O educado. Ele sobe de noite e deixa botas alinhadas na areia. Pares. Dos meus homens.' },
});
d('talasso_corpos', 'tristao', {
  a: { t: 'Boa noite. Perdoe a água. Eu trouxe os últimos dois. Limpei os rostos. As famílias gostam que o rosto esteja limpo, eu observei.', pp: { naga: 'Boa noite. Você ouve as duas águas, então serei breve: a de cima está doente. Eu trouxe os últimos dois homens. Limpei os rostos.' }, op: [['Foi sua irmã.', 'b'], ['Por que você devolve os corpos?', 'c']] },
  c: { t: 'Porque é o que se faz com corpos. E porque é a única parte disto que eu sei consertar.', vai: 'b' }, b: { t: 'Ondara tinha quarenta e três ovos no recife. O óleo desceu numa tarde. Ela segurou o último até ficar cinza. Ninguém em terra sabe. Eu devia ter dito. Diplomatas esperam a hora certa. É assim que a gente chama o medo.' },
});
d('ondara_pedra', 'ondara', {
  a: { t: 'Dizem que você matou o Quebra-Quilha e queimou os barris. Que lindo. Quer que eu cante um agradecimento? Chegue mais perto.', op: [['Eram quarenta e três. Eu sei.', 'b'], ['Se quer afundar alguém, afunda quem mandou o óleo.', 'c']] },
  b: { t: '... Diga de novo o número. Ninguém de pernas tinha dito o número.', op: [['Quarenta e três.', 'e'], ['Vem dizer isso para a Janaína. Olhando para ela.', 'f']] },
  c: { t: 'O rei? Ele mora longe da água. Os homens daqui são o que eu alcanço.', op: [['Eu levo você até onde ele mora.', 'e'], ['Eles também perderam filhos. Pergunta os nomes.', 'f']] },
  e: { t: 'Quarenta e três. ...Então é isso. Não passa, mas fica mais fundo. Tálasso vai com você. Eu vou pelo rio. Eu quero estar embaixo quando a ponte dele cair.', faz: [marca('ondara', 'guerra')] }, f: { t: 'Olhando para ela. Que ideia horrível. ...Traga-a na maré baixa. Se ela gritar, eu canto. Se ela chorar, eu fico.', faz: [marca('ondara', 'paz'), rep('sereia', 8), rep('humano', 8)] },
});
d('nahari_febre', 'nahari', {
  a: { t: 'Limpe os pés. "Limpe-os", na verdade. Entre. Se está com febre, à esquerda. Se está com pressa, também é febre.', pp: { naga: 'Limpe a cauda. Você cresceu longe do templo, dá para ouvir no "s". Entre. Se está com febre, à esquerda.', humano: 'Limpe os pés. Vocês sempre têm pés. Entre. Não vou perguntar o que o seu povo jogou no rio. Hoje.' }, op: [['A febre veio do rio?', 'b'], ['Como eu ajudo?', 'c']] },
  b: { t: 'Do que puseram nele. O rei descobriu que lume de quem tem medo é mais fácil de colher. Febre dá medo. É quase elegante. Eu o enforcaria com elegância.', vai: 'c' }, c: { t: 'Raiz-mãe. Três cascas. Fale baixo ao cortar: não é magia, é respeito, e ela solta melhor. As que guardavam o canteiro já não me reconhecem. Eu fui parteira de uma delas. Faça rápido, por favor.' },
});
d('nahari_escolha', 'nahari', {
  a: { t: 'Três cascas dão onze doses. Tenho dezenove camas. Eu fiz a conta de quatro maneiras. Diga-me uma quinta.', op: [['As crianças primeiro.', 'b', { faz: [marca('nahari', 'criancas')] }], ['Metade da dose para todos.', 'c', { faz: [marca('nahari', 'todos')] }], ['Meu lume aguenta. Usa ele para esticar o remédio.', 'e', { se: { classe: ['xama', 'mago', 'bardo'] }, faz: [marca('nahari', 'lume'), rep('naga', 12)] }]] },
  b: { t: 'Oito crianças. Sobram três doses. ...Eu escolho as outras três. Isso você não precisa carregar. Vá à capela afundada. Tem alguém lá que já está cantando os nomes, e eu preciso saber se ela sabe de algo que eu não sei.' }, c: { t: 'Todos vivem mal ou todos morrem devagar. Dezenove apostas. ...Está bem. Prefiro errar com a sala inteira acordada. Vá à capela afundada. Tem alguém lá cantando os nomes deles. Peça que pare.' }, e: { t: 'Você está tremendo. Fique sentado. "Sentado, sentada", tanto faz, fique. ...Dezenove. Dezenove, olhe. Que coisa sem elegância nenhuma, chorar na frente de paciente. Vá à capela afundada quando puder ficar de pé.' },
});
d('nivea_choro', 'nivea', {
  a: { t: '... Marta, da olaria. Joel. O bebê do Joel. ...Você consegue me ouvir e não está correndo.', pp: { banshee: '... Irmã? Irmão? Você também acordou no meio do próprio velório? ...Marta, da olaria. Joel. O bebê do Joel. Desculpe. Eu não consigo parar no meio.', chacal: '... Você é dos que pesam. Eu não estou na sua lista. Já olhei. ...Marta, da olaria. Joel.' }, op: [['Quem são eles?', 'b'], ['E você, quem é?', 'c']] },
  b: { t: 'Os que vão. Eu não chamo a morte. Eu só acho feio ir embora sem ninguém dizer o nome.', op: [['E o seu nome?', 'c']] }, c: { t: 'Eu sei o nome de todo morto deste vale desde a primeira lápide. Menos um. Tem um livro na sacristia. Tem alguém deitado em cima dele. Ele toca o sino para eu não chegar perto. Acho que eu ia casar com ele. Que coisa para não lembrar.' },
});
d('nivea_nome', 'nivea', {
  a: { t: 'Tem uma linha apagada. Com unha. A unha é minha. Eu não quis que lessem. ...Lê. Por favor. Antes que eu desista.', op: [['"Clarice. Afogada na véspera."', 'b'], ['Você quer mesmo saber?', 'c']] },
  c: { t: 'Não. Lê.', op: [['"Clarice. Afogada na véspera."', 'b']] }, b: { t: 'Clarice. ...Cla-ri-ce. Ele pulou atrás. Não pulou? Ele não sabia nadar, aquele bobo. ...Quando você for enfrentar o rei, eu vou na frente. Eu digo o nome de cada um que ele apagou. Alto. Até ele ouvir.' },
});
d('anakhet_fila', 'anakhet', {
  a: { t: 'Senha? Brincadeira. Não há senha. Há onze anos de fila. Diga se está vivo, é importante para o formulário.', pp: { chacal: 'Atrasou-se. Onze anos, eu diria. O seu lugar na mesa está guardado, e empoeirado. Diga se está vivo, é para o formulário.', banshee: 'Ah. Este caso. O formulário tem "vivo" e "morto". Vou escrever à mão.', celestial: 'Um dos seus esteve aqui. Muito educado. Levou o que veio buscar e apagou a vela ao sair. Diga se está vivo, é para o formulário.' }, op: [['Vivo o bastante. O que falta para a fila andar?', 'b']] },
  b: { t: 'Uma pena de cobre deste tamanho. O peso. Sem ele, todo coração parece leve, e eu não minto para mortos. Alguém a levou. Um homem de luz, com cinza nas mangas. Os que esperam perderam a paciência, e então perderam o resto.' },
});
d('serafiel_peso', 'serafiel', {
  a: { t: 'Entre, entre. Há pão. Eu benzo tudo duas vezes, por via das dúvidas. Você veio pela pena. Eu sabia que viriam. Eu rezava para que viessem. Rezava. Que verbo.', pp: { celestial: 'Irmão. Irmã. Faz onze anos que eu não vejo outra luz. Ele fala com você? ...Não precisa responder. Dá para ver que também não. Há pão.' }, op: [['Por que você roubou?', 'b'], ['De quem é a cinza na sua manga?', 'c']] },
  b: { t: 'Porque se a balança funcionasse, um dia chegaria a minha vez. E eu sei quanto pesa Vila Clara. Eram noventa casas.', vai: 'e' }, c: { t: 'Vila Clara. Noventa casas. Pedi um sinal. Esperei. Achei que talvez Ele estivesse esperando que eu mostrasse fé. Ninguém me mandou parar. Ninguém.', vai: 'e' },
  e: { t: 'Leve. É tão leve. Diga-me só o que fazer agora. Alguém tem que me dizer.', op: [['Ninguém vai dizer. Acende a torre para quem sobrou.', 'f', { faz: [marca('serafim', 'livre')] }], ['Vai até Anakhet e espera a sua vez. De pé.', 'g', { faz: [marca('serafim', 'julgado'), rep('chacal', 8)] }]] },
  f: { t: 'Ninguém vai dizer. ...É horrível. É a primeira coisa verdadeira em onze anos. Eu seguro a escada para você.' }, g: { t: 'De pé. Sim. Há uma menina de lá na fila, não há? Costurava sóis. Eu quero estar atrás dela. Não na frente.' },
});
d('anakhet_peso', 'anakhet', {
  a: { t: 'Aí está você, pequena. Sentiram sua falta, umas sete mil pessoas.', op: [['O que acontece com eles agora?', 'b'], ['Você também cansou de esperar?', 'c']] },
  c: { t: 'Eu? Profissionalmente, não. Pessoalmente, reli a mesma parede quatro mil vezes. Tem um erro de grafia na terceira coluna.', vai: 'b' }, b: { t: 'Vão para onde se vai. Não me pergunte, eu só carimbo a saída. ...O rei nunca vai passar por aqui, sabe? Ele come o que devia pesar. Quando a hora chegar, os meus vão com você. Os vivos. E alguns dos outros, se pedirem com jeito.' },
});
d('bramor_medo', 'bramor', {
  a: { t: 'Fala baixo. Ele conta as vozes. ...Você tem as mãos soltas.', pp: { minotauro: 'Fala baixo. ...Chifre inteiro. Você tem os dois chifres inteiros. Vira um pouco. Deixa os outros verem. ...Fala baixo, só.' }, op: [['Quantos vocês são?', 'b'], ['Por que não derrubam essa grade? Vocês construíram ela.', 'c']] },
  c: { t: 'Porque a última vez que eu mandei derrubar, derrubaram. E ele escolheu dez. Um por barra. Eu contei as barras primeiro, agora. São sessenta.', vai: 'b' }, b: { t: 'Cento e sete. Eu obedeço, eles comem. É a conta. O sino do posto das cinzas chama o reforço em quatro minutos. Tem uma escrivã nas Fendas que sabe onde o contrato dele é fraco. Eu não estou pedindo nada. Só estou... falando baixo.' },
});
d('zharel_contrato', 'zharel', {
  a: { t: 'Onze páginas, e você trouxe todas, que gentileza. Sente-se longe da lava, a tinta escorre. Vamos ao que importa: eu escrevi o pacto do rei. Sim, eu. Belíssimo trabalho, vírgulas impecáveis.', pp: { demonio: 'Colega. Não assine nada hoje, nem o ar. Pois é: eu escrevi o pacto do rei. Sim, eu. Belíssimo trabalho, vírgulas impecáveis.' }, op: [['Você deixou ele comer gente.', 'b'], ['Qual é a armadilha?', 'c']] },
  b: { t: 'Eu deixei um viúvo guardar um inverno de trigo. Era o que estava escrito. "Tomar o que falta." Eu devia ter definido "falta". Três noites por semana eu sonho com essa palavra.', vai: 'c' },
  c: { t: 'Página nove: "enquanto houver quem o sirva por escolha". Entende? O Feitor não manda por ordem do rei, manda porque quer. Caindo ele, a cláusula de fogo cai junto. E há a minha cláusula. Eu fui paga em anos. Os anos são meus enquanto o papel existir.', op: [['Queima o contrato. Você fica livre.', 'livre', { faz: [marca('zharel', 'livre')] }], ['Guarda. Vamos precisar da página nove contra o rei.', 'guarda', { faz: [marca('zharel', 'guarda'), item('essencia_fogo', 2)] }]] },
  livre: { t: 'Sem contrapartida? Leia de novo a sua frase, você não pediu nada. ...Ninguém nunca me fez uma oferta tão mal redigida. Obrigada.' }, guarda: { t: 'Prudente. Frio, até. Eu aprovo profissionalmente. ...Pessoalmente, vou precisar de um minuto.' },
});
d('bramor_ponte', 'bramor', {
  a: { t: 'Estão todos parados. Olha. A grade está aberta e estão todos parados. Estão esperando eu mandar.', op: [['Então não manda. Pergunta.', 'b'], ['O que você faria, se pudesse fazer qualquer coisa?', 'c']] },
  b: { t: 'Perguntar. ...Ei. EI. O que vocês querem fazer? ... Alguém respondeu "dormir". Outro disse "ver o mar". Ha. Eu não sabia que ele falava.', vai: 'e' }, c: { t: 'Uma ponte. Eu sempre fiz estrada pra dentro. Queria fazer uma coisa que leva alguém pro outro lado.', vai: 'e' },
  e: { t: 'Os muros da fortaleza fui eu que levantei. Tem uma pedra que eu coloquei errada. De propósito. Trinta anos atrás, no canto leste. Eu não sabia pra quê. Acho que era pra você.' },
});
void tira;
