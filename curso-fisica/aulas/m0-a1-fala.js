/* Aula falada do Módulo 0, Aula 1. Tempos em segundos, medidos palavra a palavra no áudio.
   falas: [início, legenda, pronúncia?]   giz: [início, texto, troca a linha anterior?] ou [início] para apagar
   carro: [início, fim, destino, etiqueta da seta?, altura?]   setas: instantes em que as setas somem   gestos: [início, gesto] */
{
const T = [
  { nome: 'Abertura', dur: 20.4, x0: -4,
    falas: [[0, 'Olá! Eu sou o seu professor neste curso.'], [3.38, 'A gente vai começar do zero, de verdade: hoje você só precisa saber contar.'], [9.98, 'Está vendo este carrinho?'], [11.54, 'No fim da aula, você vai conseguir prever onde ele vai estar em qualquer instante.'], [16.98, 'E vai fazer isso só com soma e multiplicação.']],
    giz: [[1.5, 'Aula 1'], [4.3, 'Números e a reta'], [18.3, '+   ×']],
    carro: [[10.7, 15.3, 4]], gestos: [[0, 'voce'], [3.4, 'solto'], [9.9, 'carro'], [12.6, 'voce'], [17.6, 'dedo']] },
  { nome: 'A reta', dur: 31.3, x0: 0,
    falas: [[0, 'Pense no painel de um elevador. O térreo é o zero.'], [4, 'Para cima: um, dois, três.'], [7.9, 'Para baixo, nos subsolos: menos um, menos dois, menos três.'], [13.8, 'Agora eu deito esse prédio no chão, e ele vira esta régua.'], [18.12, 'Repare que um número faz dois trabalhos.'], [20.6, 'Ele pode ser um lugar: o carrinho está no três.'], [24.35, 'Ou pode ser uma mudança: ande dois para a direita.'], [27.8, 'Guarde essa diferença: lugar, e mudança.']],
    giz: [[2.8, '0  térreo'], [5.2, 'para cima: 1, 2, 3'], [9.8, 'para baixo: −1, −2, −3'], [18], [21.4, 'lugar: está no 3'], [25.1, 'mudança: ande +2']],
    carro: [[5.26, 5.6, 1], [5.92, 6.4, 2], [6.77, 7.3, 3], [8, 9.6, 0], [10.3, 10.6, -1], [11.09, 11.5, -2], [12.24, 12.7, -3], [20.7, 22.4, 3], [26.2, 27.5, 5, '+2']],
    gestos: [[0, 'solto'], [2.8, 'lousa'], [5.2, 'carro'], [13.8, 'voce'], [16.5, 'carro'], [18.4, 'dedo'], [21.4, 'carro'], [25, 'lousa'], [26.2, 'carro'], [28, 'dedo']] },
  { nome: 'Somar e subtrair', dur: 23.1, x0: 0,
    falas: [[0, 'Somar é juntar mudanças.'], [2.62, 'O carrinho sai do zero, avança três, e depois avança mais quatro.'], [7.66, 'Onde ele parou? No sete. Três mais quatro é sete.'], [11.47, 'Agora, três menos cinco. Avança três, e recua cinco.'], [15.57, 'Ele passou pelo zero e parou no menos dois.'], [18.48, 'Número negativo não é menos do que nada. É só o outro lado do zero.']],
    giz: [[4.5, '3'], [6, '3 + 4', 1], [10.75, '3 + 4 = 7', 1], [11.85, '3 − 5'], [17.4, '3 − 5 = −2', 1]],
    carro: [[4.07, 5.1, 3, '+3'], [5.95, 7.15, 7, '+4'], [11.47, 12.3, 0], [13.1, 14.06, 3, '+3'], [14.3, 15.6, -2, '−5', 1]], setas: [11.47],
    gestos: [[0, 'solto'], [2.6, 'carro'], [7.6, 'voce'], [9.8, 'lousa'], [13, 'carro'], [17.4, 'lousa'], [18.6, 'dedo'], [21.3, 'voce']] },
  { nome: 'Quanto mudou?', dur: 30.3, x0: -8,
    falas: [[0, 'Uma pergunta que a Física faz o tempo todo: quanto mudou?'], [4.55, 'A regra é: final menos inicial, sempre nessa ordem.'], [9.94, 'De manhã fazia menos oito graus. À tarde, cinco. Quanto mudou?'], [16.1, 'Cinco, menos, menos oito.'], [19.08, 'Tirar um recuo é avançar. Então fica cinco mais oito: treze graus.'], [24.8, 'Veja na régua: oito passos até o zero, e mais cinco depois dele.']],
    giz: [[5.7, 'mudança = final − inicial'], [11.05, 'manhã: −8 °C'], [13.4, 'manhã: −8 °C    tarde: 5 °C', 1], [16.1, '5 − (−8)'], [21.85, '5 − (−8) = 5 + 8', 1], [23.55, '5 − (−8) = 5 + 8 = 13', 1]],
    carro: [[26.2, 27.9, 0, '+8'], [28.6, 29.7, 5, '+5']],
    gestos: [[0, 'voce'], [3.1, 'dedo'], [5.6, 'lousa'], [9.3, 'solto'], [14.6, 'pensa'], [16.1, 'lousa'], [19.2, 'dedo'], [21.8, 'lousa'], [24.8, 'carro']] },
  { nome: 'Multiplicar', dur: 21.3, x0: 0,
    falas: [[0, 'Multiplicar é repetir o mesmo passo.'], [2.67, 'Quatro vezes dois: dois, quatro, seis, oito.'], [7.4, 'E três vezes menos dois?'], [9.84, 'Três passos para trás: menos dois, menos quatro, menos seis.'], [16.25, 'E zero vezes qualquer coisa?'], [18.5, 'Nenhum passo. Você não sai do lugar.']],
    giz: [[2.67, '4 × 2'], [6.7, '4 × 2 = 8', 1], [7.6, '3 × (−2)'], [15.28, '3 × (−2) = −6', 1], [16.5, '0 × 5'], [18.8, '0 × 5 = 0', 1]],
    carro: [[4.2, 4.75, 2, '+2'], [4.99, 5.5, 4, '+2'], [5.82, 6.4, 6, '+2'], [6.7, 7.2, 8, '+2'], [7.9, 9.5, 0], [12.1, 12.8, -2, '−2'], [13.3, 14.1, -4, '−2'], [15, 15.9, -6, '−2'], [16.2, 17.4, 0]], setas: [7.8, 16.1],
    gestos: [[0, 'dedo'], [2.6, 'lousa'], [4.1, 'carro'], [7.5, 'lousa'], [9.8, 'carro'], [16.3, 'voce'], [18.8, 'lousa']] },
  { nome: 'Menos com menos', dur: 38.2, x0: 0,
    falas: [[0, 'Agora, a pergunta que todo mundo já fez: por que menos com menos dá mais?'], [6.27, 'Imagine que eu filmei o carrinho andando de ré, dois metros por segundo.'], [11.77, 'Velocidade: menos dois.'], [13.68, 'Agora eu passo o filme ao contrário.'], [15.64, 'O tempo anda para trás: menos três segundos.'], [19.17, 'O que você vê? O carrinho avançando! Ele chega no mais seis.'], [24.9, 'O sinal de menos inverte o sentido.'], [27.68, 'Inverter duas vezes devolve o original.'], [31.27, 'E isso não é só uma imagem bonita. Mais abaixo, no texto, eu demonstro que não existe outra saída.']],
    giz: [[3.3, '−  ×  −  =  + ?'], [11.77, 'velocidade: −2'], [16.2, 'tempo: −3'], [21.6, '(−2) × (−3)'], [23.66, '(−2) × (−3) = +6', 1], [24.8], [25.6, '−  inverte o sentido'], [28.2, '−  −  volta ao original'], [35, '(−2) × (−3) = +6']],
    // x = −2 × t: o filme vai de 0 a 3 s e depois volta, passando do 0 até −3 s.
    carro: [[8.23, 11.23, -6, '−6'], [14.15, 17.15, 0], [19.77, 22.77, 6, '+6']], setas: [14.1],
    gestos: [[0, 'voce'], [3.2, 'pensa'], [6.3, 'solto'], [8.2, 'carro'], [11.8, 'lousa'], [13.8, 'dedo'], [16.2, 'lousa'], [19.2, 'carro'], [24.9, 'lousa'], [27.8, 'dedo'], [31.3, 'voce']] },
  { nome: 'Dividir', dur: 32.8, x0: 0,
    falas: [[0, 'Dividir é perguntar: quantos cabem?'], [3.19, 'Em oito, cabem quantos passos de dois?'], [6.97, 'Um, dois, três, quatro. Oito dividido por dois é quatro.'], [12.87, 'E dividir por zero?'], [14.3, 'Quantos passos de tamanho zero eu preciso dar para chegar no oito?'], [18.38, 'Posso dar mil passos, e continuo parado.'], [21.5, 'Nenhum número responde a essa pergunta. Por isso, dividir por zero não existe.'], [27.3, 'Quando uma fórmula da Física pede isso, ela está avisando que parou de valer.']],
    giz: [[3.47, '8 ÷ 2'], [11.76, '8 ÷ 2 = 4', 1], [13.1, '8 ÷ 0'], [17.3, '8 ÷ 0 = ?', 1], [25.9, '8 ÷ 0  não existe', 1]],
    carro: [[6.97, 7.4, 2, '1ª'], [7.6, 8.1, 4, '2ª'], [8.34, 8.9, 6, '3ª'], [9.16, 9.7, 8, '4ª'], [12.9, 14, 0]], setas: [12.8],
    gestos: [[0, 'dedo'], [3.4, 'lousa'], [6.9, 'carro'], [11.8, 'lousa'], [14.3, 'pensa'], [18.4, 'carro'], [21.6, 'voce'], [25.9, 'lousa'], [27.4, 'dedo']] },
];

// Trecho 8: ainda sem gravação. A voz é a do navegador, e os tempos são estimados pelo tamanho das frases.
{
  const frases = [
    ['Agora vamos juntar tudo. O carrinho parte do menos quatro e anda três metros a cada segundo.'],
    ['Depois de um segundo: menos um.'], ['Dois segundos: dois.'], ['Três segundos: cinco.'],
    ['Percebeu o padrão? É a partida, mais a velocidade repetida uma vez por segundo.'],
    ['Em símbolos: x é igual a x zero, mais v vezes t.', 'Em símbolos: xis é igual a xis zero, mais vê vezes tê.'],
    ['x é onde ele está. x zero, de onde partiu. v é a velocidade, e t é o tempo.', 'Xis é onde ele está. Xis zero, de onde partiu. Vê é a velocidade, e tê é o tempo.'],
    ['Onde ele vai estar em quatro segundos? Faça a conta antes de mim.'],
    ['Três vezes quatro, doze. Menos quatro mais doze: oito.'],
    ['E lá está ele! Você acabou de prever o futuro com uma conta.'] ];
  let t = 0;
  const s = [], falas = frases.map(([l, p], i) => { s[i] = t; t += 0.7 + l.length * 0.068 + (i === 7 ? 3 : 0); return [s[i], l, p]; });
  T.push({ nome: 'A primeira lei', dur: t, x0: -4, falas,
    giz: [[1.8, 'partida −4,  velocidade +3'], [s[1] + 1, '1 s:  −1'], [s[2] + 0.7, '1 s:  −1     2 s:  2', 1], [s[3] + 0.7, '1 s:  −1     2 s:  2     3 s:  5', 1], [s[5] + 0.8, 'x = x₀ + v × t'], [s[7] + 1, '4 s:  ?'], [s[8] + 0.5, '4 s:  −4 + 3 × 4', 1], [s[8] + 3, '4 s:  −4 + 3 × 4 = 8', 1]],
    carro: [[s[1] + 0.8, s[1] + 1.8, -1, '+3'], [s[2] + 0.3, s[2] + 1.3, 2, '+3'], [s[3] + 0.3, s[3] + 1.3, 5, '+3'], [s[9], s[9] + 1, 8, '+3']],
    gestos: [[0, 'voce'], [1.8, 'lousa'], [s[1], 'carro'], [s[4], 'dedo'], [s[5], 'lousa'], [s[7], 'pensa'], [s[8], 'lousa'], [s[9], 'carro'], [s[9] + 1.8, 'voce']] });
}
T.push({ nome: 'Sua vez', dur: 30.1, x0: 0,
  falas: [[0, 'Agora é a sua vez.'], [1.67, 'Vá para o laboratório, mude a partida, mude a velocidade, e tente adivinhar antes de rodar.'], [8.6, 'Depois faça os exercícios no papel.'], [11.62, 'Errar aqui faz parte: é errando que a gente descobre o que ainda não entendeu.'], [17.18, 'E leve uma pergunta com você: se o carrinho demora dois segundos para andar um metro, qual é a velocidade dele?'], [24.18, 'Nenhum número de hoje responde. A resposta está na próxima aula. Até lá!']],
  giz: [[2.1, 'laboratório: preveja, depois rode'], [9.1, 'exercícios: no papel'], [19.8, '1 metro em 2 segundos'], [22.3, 'velocidade = ?']],
  carro: [[20.2, 22.2, 1, '+1']],
  gestos: [[0, 'voce'], [2, 'lousa'], [5.9, 'dedo'], [8.7, 'lousa'], [11.6, 'voce'], [17.2, 'solto'], [19.8, 'carro'], [22.3, 'pensa'], [24.2, 'solto'], [28.9, 'voce']] });

T.forEach((k, i) => { const b = Curso.boca['m0-a1'][i + 1]; if (b) { k.audio = `audio/m0-a1/${i + 1}.mp3`; k.boca = b; } });
Curso.falas = Curso.falas || {};
Curso.falas['m0-a1'] = T;
}
