// DIÁLOGOS — DIALOGOS[id] = { id, npc, nos:{ a:{...}, ... } }. Começa sempre em `a`. Quem toca é regras.missoes.conversar(id, no => ui.dialogo(no)).
// nó: q = quem fala (padrão: npc do diálogo; 'eu' = jogador) · t = texto · pp = {povo: texto trocado} · pc = {classe: texto} · op = [[texto, próximo|null, {se, faz, sai, mostra, motivo}]] · vai = próximo · faz = ações
import { marca, item, tira, rep, cena } from './faz.js';
import { DIALOGOS_POVOS } from './dialogos_povos.js';
const D = {};
const d = (id, npc, nos) => { D[id] = { id, npc, nos }; };
// ——— PRÓLOGO
d('cela', 'bento', {
  a: { t: 'Ei. Ei, fagulha. Respira. Devagar. O primeiro dia depois da Colheita é o pior, dizem. Ninguém confirmou, porque ninguém acordou depois dela.', pp: { minotauro: 'Ei. Ei, grandão. Respira. Devagar, que o teto é baixo. Ninguém acorda depois da Colheita. Mas também ninguém tinha tentado colher um touro.', banshee: 'Ei. Você tá... viva? É educado perguntar isso? Respira, se for o caso. Ninguém acorda depois da Colheita.', centauro: 'Ei. Calma com as patas, que a cela é dividida. Respira. Ninguém acorda depois da Colheita. Você acordou.', celestial: 'Ei. Apaga um pouco, por favor, que meus olhos desacostumaram. Respira. Ninguém acorda depois da Colheita.' }, op: [['Quem é você?', 'quem'], ['O que fizeram comigo?', 'que'], ['Você estava cantando?', 'canto']] },
  quem: { t: 'Bento. Barqueiro. Trinta anos levando gente de uma margem pra outra e fui me afogar no seco.', op: [['O que fizeram comigo?', 'que'], ['Você estava cantando?', 'canto']] },
  que: { t: 'O rei come lume. A luz da gente. Desce um sujeito com uma lanterna, encosta no peito, e o que sobra varrem de manhã. Encostaram em você ontem. E olha aí: aceso.', op: [['Então eles voltam.', 'volta'], ['Por que um rei comeria gente?', 'porque'], ['Você estava cantando?', 'canto']] },
  porque: { t: 'Meu pai jurava que ele foi o melhor rei que já pisou nesta terra. Veio o inverno, morreram os dois meninos, e ele desceu na cratera do dragão atrás de um jeito de nunca mais faltar nada. Achou. Só que o jeito tem fome.', vai: 'volta' },
  canto: { t: 'Três notinhas. Era da minha menina. Lia. Levaram pra cá com nove anos, pra servir na cozinha. Dezoito anos atrás. Eu vim atrás dela. Demorei pra ser preso, acredita? Não sou bom nem nisso.', op: [['A gente acha ela.', 'acha', { faz: [marca('prometeu_lia')] }], ['Dezoito anos é muito tempo, Bento.', 'tempo']] },
  acha: { t: '... Não fala isso se não for pra cumprir. Mas obrigado.', vai: 'volta' },
  tempo: { t: 'É. O rio também é comprido. Nunca foi motivo pra não remar.', vai: 'volta' },
  volta: { t: 'Escuta. Eles vão voltar pra entender por que você não apagou. O elo da sua mão esquerda tá podre, eu ouço ele rangendo toda noite. Se você tiver força...', pp: { anao: 'Escuta. Eles vão voltar. O elo da sua mão esquerda tá podre. Mas olha pra quem eu tô falando de ferro.', minotauro: 'Escuta. Eles vão voltar. O elo da sua mão esquerda tá podre. O da direita também, perto de você.', demonio: 'Escuta. Eles vão voltar. O elo da mão esquerda tá podre. E isso não é acordo, é só um conselho. De graça.' } },
});
d('cela_solto', 'bento', {
  a: { t: 'Ha! Olha isso. Olha ISSO. Agora o meu, depressa, antes que meu coração resolva parar justo hoje.', op: [['Fica atrás de mim.', 'b'], ['Consegue andar?', 'c'], ['Se fizer barulho, eu deixo você.', 'e']] },
  b: { t: 'Atrás, do lado, em cima, onde você mandar.', vai: 'f' }, c: { t: 'Andar, ando. Correr é uma conversa que eu e meu joelho ainda vamos ter.', vai: 'f' }, e: { t: 'Justo. Eu também me deixaria.', vai: 'f' },
  f: { t: 'O guarda gordo pendura as chaves no fim do corredor e jura que é escondido. Vai agachado. As tochas entregam a gente antes dos olhos.' },
});
d('celas_escolha', 'bento', {
  a: { t: 'Com essa chave dá pra abrir todas. Tem sátiro, lupino, anão, gente. Mas são muitas correntes, e corrente grita. Quem decide é você. Eu já decidi errado vezes demais.', op: [['Abrimos todas. Ninguém fica.', 'todas', { faz: [marca('libertou_todos'), rep('satiro', 8), rep('lupino', 8), rep('anao', 8), rep('elfo', 8)] }], ['Em silêncio, só nós. Eu volto por eles.', 'nos', { faz: [marca('prometeu_voltar')] }], ['Se eu já estivesse numa dessas celas, ia querer que abrissem.', 'todas', { se: { povo: ['satiro', 'lupino', 'anao', 'elfo'] }, faz: [marca('libertou_todos'), rep('satiro', 8), rep('lupino', 8), rep('anao', 8), rep('elfo', 8)] }]] },
  todas: { t: 'Então vai ser barulhento. Que bom. Fazia anos que isso aqui não fazia barulho de gente viva.' },
  nos: { t: '...Tá. Mas olha pra eles quando passar. Você vai precisar lembrar dos rostos pra cumprir isso.' },
});
d('grade_bento', 'bento', {
  a: { t: 'A alavanca é das antigas. Solta, a grade desce. Alguém tem que ficar segurando.', op: [['Eu seguro. Vai você.', 'eu'], ['A gente trava com alguma coisa.', 'trava'], ['Não. Não faz isso, Bento.', 'nao']] },
  eu: { t: 'E eu faço o quê lá fora? Corro? Você viu meu joelho. Não é coragem, fagulha, é conta.', vai: 'fim' }, trava: { t: 'Já olhei. Já olhei tudo. Barqueiro olha a eclusa antes de falar bonito.', vai: 'fim' }, nao: { t: 'Olha pra mim. Eu vim aqui pra dentro por vontade própria. Ela tá lá em cima em algum canto. Tô mais perto dela que você da saída.', vai: 'fim' },
  fim: { t: 'Toma o apito. Eu fiz pra ela. Se um dia você cruzar com uma moça de cara comprida igual a minha... três notas. Ela vai saber. Agora some.', faz: [item('apito_bento'), marca('bento_ficou')] },
});
// ——— REFÚGIO
d('refugio_chegada', 'maira', {
  a: { t: 'Mais um passo e eu escolho qual joelho. Nome.', op: [['{nome}. Saí da masmorra.', 'b'], ['Abaixa isso. Só quero água.', 'c'], ['Bento me mandou.', 'e']] },
  b: { t: 'Da masmorra ninguém sai.', vai: 'f' }, c: { t: 'Todo espião quer água. É a primeira coisa que ensinam.', vai: 'f' }, e: { t: 'O barqueiro? O velho que perguntava de menina em menina no mercado? ...Ele tá vivo?', vai: 'f' },
  f: { t: 'Espera. Seu pulso. Isso é marca de elo real, e tá aberto por dentro. Aurélio! AURÉLIO! Vem ver isso!', pp: { lupino: 'Espera. Seu pulso. Marca de elo real, aberta por dentro. ...Os lupinos daqui dormem perto da cozinha. Ninguém vai te olhar torto. Quase ninguém. Aurélio! Vem ver isso!', demonio: 'Espera. Seu pulso. Marca de elo real, aberta por dentro. Você não assinou nada pra sair, assinou? Tá. Aurélio! Vem ver isso!' } },
});
d('refugio_aurelio', 'aurelio', {
  a: { t: 'Senta. Greta, um prato. Cheio, dessa vez. ...Eu conheço cada pedra daquela masmorra. Você é a primeira pessoa que eu vejo voltar dela.', op: [['Como você conhece a masmorra?', 'como'], ['O que é este lugar?', 'lugar'], ['Quero voltar lá e tirar os outros.', 'volta']] },
  como: { t: 'Servi ao rei. Onze anos. Próxima pergunta.', op: [['O que é este lugar?', 'lugar'], ['O que o rei quer com o nosso lume?', 'rei'], ['Quero voltar lá e tirar os outros.', 'volta']] },
  rei: { t: 'No começo, aquecer o reino. Depois, manter. Hoje não sei se ele lembra. Há uma corrente do trono até o dragão, e a fome do bicho sobe por ela. Ele come para calar. Não cala.', vai: 'volta' },
  lugar: { t: 'O que sobrou. Cento e doze pessoas, contando a criança da Helga que nasceu na terça. A gente se esconde bem. Eu queria que a gente soubesse fazer mais do que isso.', vai: 'volta' },
  volta: { t: 'Sozinho, você morre no portão. Eu já vi. Tem seis torres lá fora, apagadas. E catorze povos que não se falam. E tem um rei que só ganha porque isso não muda. Come. Dorme. Amanhã me diz o que você sabe fazer.', pp: { centauro: 'Sozinho, você morre no portão, por mais rápido que corra. Tem seis torres apagadas lá fora. E catorze povos que não se falam, e os seus são os que estão mais longe de falar. Come. Amanhã me diz o que você sabe fazer.' } },
});
d('refugio_classe', 'teo', {
  a: { t: 'Oi! Oi. Posso ver? É que o lume, em quem passa pela lanterna, ele... acaba. O seu tá maior. Tecnicamente isso é impossível. Eu adoro quando é impossível.', op: [['O que isso quer dizer?', 'b'], ['Você vai encostar uma lanterna em mim?', 'c']] },
  b: { t: 'Que alguma coisa em você aprendeu a segurar. E o que segura, solta. Dá pra virar golpe, escudo, bicho, fogo... Depende de quem você é. Então: quem você é?', vai: 'd' }, c: { t: 'Não! Nunca. Eu... conheci quem inventou aquilo. Não. Só me diz o que as suas mãos já sabem fazer.', vai: 'd' },
  d: { t: 'Tem gente aqui para ensinar cada caminho. Escolhe um. Dá pra pegar arma de qualquer outro depois, mas o corpo só tem uma primeira língua.', faz: [{ acao: 'escolherClasse' }] },
});
d('refugio_poder', 'teo', {
  a: { t: 'Fecha os olhos. Lembra da coisa que você sentiu quando a corrente quebrou. Não a raiva. O que veio logo antes.', op: [['Medo.', 'b', { faz: [marca('lume_nasceu', 'medo')] }], ['Saudade.', 'b', { faz: [marca('lume_nasceu', 'saudade')] }], ['Três notas assobiadas.', 'b', { faz: [marca('lume_nasceu', 'canto')] }]] },
  b: { t: 'Isso. Isso! Segura aí. Agora aponta pro boneco e não pra mim. PRO BONECO.' },
});
// ——— CONSELHO, FORTALEZA, FIM
d('aurelio_plano', 'aurelio', { a: { t: 'O posto da estrada velha cobra passagem de quem foge e vende o nome de quem não paga. Se ele cai, essa colina respira. E a torre do vento, lá pro sul, é a única que o rei nunca guardou direito. Acha que ela tá morta.', op: [['E se não estiver?', 'b'], ['Eu cuido do posto. Do meu jeito.', 'c']] }, b: { t: 'Aí o rei vai olhar pra cá pela primeira vez em anos. E eu vou ter que parar de só esconder gente.' }, c: { t: 'O seu jeito, contanto que você volte. Estou cansado de decorar nome de quem não volta.' } });
d('vento_depois', 'maira', {
  a: { t: 'Eu vi daqui. O céu inteiro viu. As galinhas não dormem faz dois dias. ...Meu pai dizia que o moinho girava sozinho quando a torre era acesa. Hoje de manhã ele girou.', op: [['Faltam cinco.', 'b'], ['Por que as torres importam tanto?', 't'], ['E o rei?', 'c']] },
  t: { t: 'Os velhos contam assim: o primeiro bicho soprou, e todo mundo acordou. As torres repartiam o sopro. Sem torre, quem segura a corrente segura o sopro inteiro. Cada uma que você acende é um pedaço a menos no prato dele.', vai: 'e' },
  b: { t: 'Faltam cinco torres e uns treze povos teimosos. Vai na floresta primeiro. Elfo guarda rancor, mas guarda flecha também.', vai: 'e' }, c: { t: 'Mandou dobrar a guarda. Sinal de que doeu.', vai: 'e' },
  e: { t: 'Olha, eu não sou de... Tá. Volta inteiro, ouviu? Inteiro, inteira, como for. Só volta.' },
});
d('conselho_carta', 'maira', {
  a: { t: 'Achei isso no forro da sela do Aurélio. Letra dele. "Abram os portões. Ele prometeu que ninguém se machuca." Foi ele. Foi ele que entregou Valdouro. Eu tinha doze anos naquele dia.', op: [['Todos têm que saber. Hoje.', 'todos', { faz: [marca('segredo_aurelio', 'revelado')] }], ['Amanhã a gente invade. Isso espera.', 'espera', { faz: [marca('segredo_aurelio', 'guardado')] }], ['Deixa ele contar com a própria boca.', 'ele', { faz: [marca('segredo_aurelio', 'revelado'), rep('humano', 10)] }]] },
  todos: { t: 'Hoje. Tá. Metade vai embora, você sabe. ...Mas a que ficar, fica sabendo.', vai: 'f' }, espera: { t: 'Você pediu pra eu mentir. Eu vou. Mas quero que você saiba o gosto que tem.', vai: 'f' }, ele: { t: 'Com a própria boca. ...É. Isso ele deve pra gente. Eu fico do lado. Não sei se de apoio ou de guarda.', vai: 'f' }, f: { t: 'Vai. Estão todos na fogueira. Se eu sorrir hoje, finge que não viu.' },
});
d('conselho_fala', 'aurelio', {
  a: { t: 'Eles estão esperando alguém falar. Não vai ser eu. Hoje eu só quero carregar o aríete.', op: [['"Eu estava apagado, e alguém ficou acordado comigo. Hoje a gente fica acordado por eles."', 'b', { faz: [marca('discurso', 'bento')] }], ['"Ele tem um exército. Nós temos vizinhos."', 'c', { faz: [marca('discurso', 'vizinhos')] }], ['Assobiar três notas.', 'e', { se: { item: 'apito_bento' }, faz: [marca('discurso', 'canto')] }]] },
  b: { t: 'Olha a cara deles. ...Nunca ninguém tinha falado deles como se fossem gente que vale a noite.' }, c: { t: 'Ha! O Lírio vai roubar essa frase. Já roubou. Tá escrevendo.' }, e: { t: '...A Greta sabe essa. Todo mundo daquele lado do rio sabe essa. Escuta. Eles estão cantando.' },
});
d('bento_cela', 'bento', {
  a: { t: '...Fagulha? Não. Sonho de novo. Eles fazem isso com a gente. Se for você, me diz o que eu disse que nunca foi motivo pra não remar.', op: [['O rio ser comprido.', 'b'], ['Levanta, velho. Trouxe um exército.', 'b']] },
  b: { t: 'Ha. Ha! Você demorou, viu? Escuta, escuta: a capitã. A do rosto comprido. Ela desce aqui de noite e fica parada na porta sem saber por quê. Eu assobio e ela chora e me manda calar. É ela. É a Lia. Não mata ela. Por favor.', op: [['Eu prometi achar. Vou trazer.', 'c', { faz: [marca('sabe_lia')] }], ['Se ela me deixar escolha.', 'c', { faz: [marca('sabe_lia')] }]] },
  c: { t: 'A cantiga tem uma última estrofe. Eu nunca lembro. "A barca é tua, o rio também..." Se alguém souber o resto, ela acorda. Eu sei que acorda.' },
});
d('lia_escolha', 'ferrolho', {
  a: { t: 'Acaba logo. Eu nunca... perdi um preso. Por que você tá com cara de pena? PARA com essa cara.', op: [['Cantar a cantiga inteira: "...e o nome dela é o teu, meu bem."', 'canta', { se: { item: 'letra_cancao' }, mostra: true, motivo: 'Falta a última estrofe da cantiga', faz: [marca('lia_destino', 'salva'), tira('letra_cancao'), item('adagas_lia')] }], ['Soprar o apito do Bento.', 'apito', { se: { item: 'apito_bento', marcas: { prometeu_lia: true } }, faz: [marca('lia_destino', 'salva'), item('adagas_lia')] }], ['Terminar a luta.', 'mata', { faz: [marca('lia_destino', 'morta'), { acao: 'sumir', alvo: 'ferrolho' }, item('adagas_lia')] }]] },
  canta: { t: '"A barca é tua, o rio também, e o nome dela..." O nome dela. Tinha um nome pintado. Era azul. Era o MEU. ...Pai?', faz: [cena('lia_lembra')] }, apito: { t: 'Três... Não. Mais uma vez. Faz mais uma vez. ...Tinha um homem. Ele fazia isso quando a neblina fechava. Pra eu saber de que lado era casa.', faz: [cena('lia_lembra')] }, mata: { t: 'Conta... fechada. ...Quem é que tá assobiando?', faz: [cena('lia_morre')] },
});
d('rei_banquete', 'aldemar', {
  a: { t: 'Não vai se sentar? Eu mesmo pus a mesa. Você é a primeira pessoa que eu não consegui terminar. Sabe como isso é... refrescante?', op: [['Cento e doze pessoas dividem quarenta pratos por sua causa.', 'b'], ['Tomé e Isaque teriam vergonha.', 'c', { se: { item: 'fragmento_mural' } }], ['Levanta e luta.', 'e']] },
  b: { t: 'Quarenta? Eu alimentei uma cidade com menos. Eu fui um BOM rei. Ninguém nunca lembra que eu fui um bom rei.' }, c: { t: '...De quem são esses nomes? Eu conheço esses... Tira isso da boca. TIRA DA BOCA!' }, e: { t: 'Lutar. Sim. Abre o apetite.' },
});
d('rei_escolha', 'aldemar', {
  a: { t: 'Ainda estou com fome. Que coisa. Nem morrendo passa. ...Você vai fazer ou vai ficar olhando?', op: [['Acabou, Aldemar. Descansa.', 'b', { faz: [marca('rei_destino', 'morto'), { acao: 'sumir', alvo: 'aldemar' }, cena('rei_morto')] }], ['Você vai viver. E vai ouvir cada nome.', 'c', { faz: [marca('rei_destino', 'poupado'), cena('rei_julgado')] }]] },
  b: { t: 'Diga na cozinha... que guardem um prato. Os meninos chegam tarde.' }, c: { t: 'Isso é mais cruel. ...Obrigado.' },
});
d('vorhaz_fala', 'vorhaz_npc', {
  a: { t: 'TREZENTOS ANOS SENDO A FOME DE OUTRO. VOCÊ TAMBÉM USOU FERRO. ENTÃO SABE O QUE EU VOU FAZER AGORA.', pp: { centauro: 'TREZENTOS ANOS PARADO. VOCÊ, QUE CORRE, SABE O QUE ISSO É. SAI DO CAMINHO OU MORRE NELE.', harpia: 'PEQUENA ASA. TREZENTOS ANOS OLHANDO O CÉU POR UM BURACO. SAI DO CAMINHO.', demonio: 'UMA DAS SUAS ESCREVEU ISTO NO MEU PESCOÇO. SAI DO CAMINHO.', chacal: 'VOCÊ VÊ OS MORTOS. ENTÃO VÊ QUANTOS SÃO MEUS, E QUANTOS SÃO DELE. SAI DO CAMINHO.' }, op: [['Você não queimou o mundo. Foi a corrente.', 'b'], ['Você soprou a primeira luz. Lembra?', 'd'], ['Tem gente viva entre você e o céu.', 'c']] },
  d: { t: 'LEMBRO. FAZIA FRIO E EU ESTAVA SÓ. SOPREI PARA TER COM QUEM. E UM DOS QUE ACORDARAM VOLTOU COM FERRO.' },
  b: { t: 'A CORRENTE NÃO TEM CHEIRO DE CARNE. EU TENHO.' }, c: { t: 'SEMPRE TEM. FOI ASSIM QUE ELE ME PEGOU.' },
});
d('vorhaz_escolha', 'vorhaz_npc', {
  a: { t: 'O ÚLTIMO ELO... AINDA... SEGURA. FAÇA. O QUE VOCÊ VEIO FAZER.', op: [['Quebrar o elo.', 'livre', { faz: [marca('vorhaz_destino', 'livre'), marca('vorhaz_partiu'), { acao: 'sumir', alvo: 'vorhaz_npc' }] }], ['Terminar o que começou.', 'morto', { faz: [marca('vorhaz_destino', 'morto'), marca('vorhaz_partiu'), { acao: 'sumir', alvo: 'vorhaz_npc' }] }], ['Segurar a corrente. Com esse poder, ninguém mais passaria fome.', 'coroa', { faz: [marca('vorhaz_destino', 'coroa')] }]] },
  livre: { t: '... O AR TEM GOSTO DE NEVE. EU TINHA ESQUECIDO. EU TINHA ESQUECIDO, {nome}.' }, morto: { t: 'ENTÃO... VIRA A MINHA CABEÇA. PARA CIMA. ASSIM. ...ASSIM.' }, coroa: { t: 'AH. ... FOI ISSO QUE ELE DISSE TAMBÉM. AS MESMAS PALAVRAS.' },
});
export const DIALOGOS = { ...D, ...DIALOGOS_POVOS };
