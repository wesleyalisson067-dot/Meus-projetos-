/* Módulo 0, Aula 1 — Números e a reta: as quatro operações */
{
const F = Curso.F, R = String.raw;

const HISTORIAS = [
  { nome: 'Somar', eq: '3 + 4', fim: '= 7', passos: [3, 4], txt: 'Dois avanços seguidos valem um só avanço de 7.' },
  { nome: 'Subtrair', eq: '3 − 5', fim: '= −2', passos: [3, -5], txt: 'Avança 3, recua 5: passa pelo zero e para 2 antes dele.' },
  { nome: 'Recuar mais', eq: '−2 − 4', fim: '= −6', passos: [-2, -4], txt: 'Dois recuos se juntam. O resultado é ainda mais negativo.' },
  { nome: 'Multiplicar', eq: '4 × 2', fim: '= 8', passos: [2, 2, 2, 2], txt: 'Quatro passos iguais de +2.' },
  { nome: 'Vezes negativo', eq: '3 × (−2)', fim: '= −6', passos: [-2, -2, -2], txt: 'Três passos iguais de −2.' },
  { nome: 'Menos com menos', eq: '(−3) × (−2)', fim: '= +6', passos: [2, 2, 2], filme: true, txt: 'O carrinho anda de ré (−2 por segundo), mas o filme passa ao contrário por 3 segundos (−3). Você o vê avançar.' },
  { nome: 'Dividir', eq: '8 ÷ 2', fim: '= 4', passos: [2, 2, 2, 2], conta: true, txt: 'Quantos passos de 2 cabem em 8? Conte as setas.' },
];

const html = R`
<section class="faixa abre">
  <h1>Números e a reta: as quatro operações</h1>
  <p>Módulo 0, Aula 1. Este é o primeiro tijolo da Física. Aqui não se supõe nada: se você sabe contar nos dedos, está pronto.</p>
  <ol class="trilha" aria-label="Onde esta aula se encaixa"><li class="aqui">Números e operações</li><li>Frações e potências</li><li>Álgebra e funções</li><li>Medidas</li><li>Movimento</li><li>Todo o resto da Física</li></ol>
</section>

<section class="faixa larga" style="padding-top:clamp(28px,4.5vw,64px)">
  <h2>O professor explica</h2>
  <p>A aula inteira em cerca de cinco minutos, com o carrinho e a lousa. Depois, o texto abaixo aprofunda cada ponto.</p>
  <div class="lab">
    <div class="palco" id="pp" data-descricao="Professor de jaleco ao lado de uma lousa, explicando com um carrinho sobre a régua numerada">
      <div class="zoom"><button data-zoom="0.8" aria-label="Aproximar">+</button><button data-zoom="1.25" aria-label="Afastar">−</button></div>
    </div>
    <div class="painel" id="prof"></div>
  </div>
  <p class="sentido">Voz sintética gerada com <a href="https://elevenlabs.io">ElevenLabs</a>. No trecho 8, por enquanto, a voz é a do seu navegador.</p>
</section>

<section class="faixa sec"><h2>A pergunta central</h2><div>
  <p class="pergunta">Como uma marca no papel, um número, consegue dizer onde uma coisa vai estar daqui a pouco?</p>
  <p>O fenômeno desta aula é o mais simples do universo: <strong>algo se move num ritmo constante</strong>. Um carrinho que não acelera nem freia. No fim você saberá prever a posição dele em qualquer instante, passado ou futuro, usando apenas soma e multiplicação.</p>
  <p>Por que a natureza se deixa descrever tão bem por números é uma pergunta que ainda se discute em filosofia da ciência. O que podemos mostrar já é mais modesto e muito útil: certas coisas do mundo <em>se combinam</em> exatamente como os números se combinam. Juntar 3 metros com 4 metros dá 7 metros, sempre.</p>
</div></section>

<section class="faixa sec"><h2>Intuição primeiro</h2><div>
  <p>Pense no painel de um elevador. O térreo é o <strong>0</strong>. Acima ficam 1, 2, 3. Abaixo, nos subsolos, ficam −1, −2, −3.</p>
  <p>Nesse painel, um número faz <strong>dois trabalhos diferentes</strong>:</p>
  <ul>
    <li><strong>Lugar:</strong> “estou no andar 3”. Responde <em>onde</em>.</li>
    <li><strong>Mudança:</strong> “suba 3 andares”. Responde <em>quanto</em> e <em>para que lado</em>.</li>
  </ul>
  <p>Somar é partir de um lugar e aplicar uma mudança. Do andar 3, suba 4: você chega ao 7. Do andar 3, desça 5: você passa pelo térreo e para no −2. Ninguém estranha o −2 num elevador. Número negativo não é “menos que nada”; é <strong>o outro lado do zero</strong>.</p>
  <p>Agora deite o prédio no chão. Você tem a <strong>reta numérica</strong>: um zero escolhido, passos iguais e dois sentidos. É essa régua que o carrinho vai percorrer.</p>
</div></section>

<section class="faixa sec"><h2>Animação principal</h2><div>
  <p>Cada seta é uma mudança: o comprimento diz quanto, a ponta diz para que lado. A seta seguinte começa onde a anterior terminou. O carrinho percorre as setas e a operação termina onde ele para.</p>
</div></section>
<section class="faixa larga">
  <div class="lab">
    <div class="palco" id="pa" data-descricao="Carrinho andando sobre uma régua numerada de −9 a 9, com setas que representam as operações">
      <div class="conta" aria-live="polite"><b id="pa-eq"></b><span id="pa-txt"></span></div>
      <div class="zoom"><button data-zoom="0.8" aria-label="Aproximar">+</button><button data-zoom="1.25" aria-label="Afastar">−</button></div>
    </div>
    <div class="painel">
      ${F.barraTempo('ta')}
      <div class="linha" id="pa-hist"><span>Escolha a operação</span>${HISTORIAS.map((h, i) => `<button data-h="${i}">${h.nome}</button>`).join('')}</div>
      <div class="slider" style="margin-top:14px"><label for="pa-tempo">Posição no filme (arraste)</label><output for="pa-tempo">0,0 s</output><input type="range" id="pa-tempo" min="0" max="1" step="0.01" value="0"></div>
    </div>
  </div>
  <p>Gire a cena arrastando na horizontal. Para aproximar, use os botões + e −, dois dedos no celular ou a rodinha do mouse depois de clicar na cena.</p>
</section>

<section class="faixa sec"><h2>Laboratório 1: o carrinho</h2><div>
  <p>Dois carrinhos em pistas paralelas. Para cada um, você escolhe duas coisas:</p>
  <ul>
    <li><strong>Partida:</strong> o número da régua onde ele está quando o cronômetro marca 0.</li>
    <li><strong>Velocidade:</strong> quantos metros ele anda <em>a cada segundo</em>. O sinal é o lado: + para a direita, − para a esquerda. Escreve-se m/s, “metros por segundo”.</li>
  </ul>
  <p>O cronômetro também aceita números negativos: −2 s é “dois segundos <em>antes</em> do zero”. E entre 3 s e 4 s existem instantes como 3,5 s, o meio do caminho; as casas depois da vírgula são o assunto da próxima aula.</p>
</div></section>
<section class="faixa larga">
  <div class="lab">
    <div class="palco" id="pb" data-descricao="Dois carrinhos, A azul e B vermelho, em pistas paralelas ao lado de uma régua numerada">
      <div class="conta"><b id="pb-t"></b><span id="pb-d"></span></div>
      <div class="zoom"><button data-zoom="0.8" aria-label="Aproximar">+</button><button data-zoom="1.25" aria-label="Afastar">−</button></div>
    </div>
    <div class="painel">
      ${F.barraTempo('tb')}
      <div class="slider" style="margin-top:14px"><label for="pb-tempo">Cronômetro (arraste para qualquer instante)</label><output for="pb-tempo" data-un="s">0,0 s</output><input type="range" id="pb-tempo" min="-5" max="5" step="0.1" value="0"></div>
      <div class="linha"><button id="pb-dir" aria-pressed="false">Filme ao contrário</button><button id="pb-vet" aria-pressed="true">Vetores</button><button id="pb-ras" aria-pressed="true">Marcas a cada segundo</button>
        <label class="escolha">Câmera <select id="pb-cam"><option value="2">Os dois</option><option value="A">Segue A</option><option value="B">Segue B</option><option value="0">Livre</option></select></label></div>
      <div class="ctls">
        <div><h4><i class="cor a"></i>Carrinho A</h4>${F.slider('a-x0', 'Partida', -20, 20, 0, 'm')}${F.slider('a-v', 'Velocidade', -5, 5, 2, 'm/s')}</div>
        <div><h4><i class="cor b"></i>Carrinho B</h4>${F.slider('b-x0', 'Partida', -20, 20, 0, 'm')}${F.slider('b-v', 'Velocidade', -5, 5, 4, 'm/s')}</div>
      </div>
      <p class="leitura"><i class="cor a"></i> A: <span class="eq" id="a-eq"></span><br><i class="cor b"></i> B: <span class="eq" id="b-eq"></span></p>
      <div class="duo">
        <div><h4>Posição em cada instante</h4><svg class="grafico" id="pb-graf" role="img" aria-label="Gráfico da posição dos dois carrinhos em função do tempo"></svg><p class="sentido">Cada ponto do gráfico é uma foto: para o lado, o instante; para cima, a posição. Arraste sobre ele.</p></div>
        <div><h4>A mesma coisa em tabela</h4><div class="scroll"><table><thead><tr><th>Instante (s)</th><th>A (m)</th><th>B (m)</th><th>De A até B (m)</th></tr></thead><tbody id="pb-tab"></tbody></table></div></div>
      </div>
    </div>
  </div>
  <p>O que a cena mostra: a <strong>seta colorida</strong> sobre cada carrinho vai da partida até a posição atual, é a mudança total. A <strong>seta preta</strong> é a velocidade, desenhada com o tamanho do trecho que será percorrido no próximo segundo.</p>
  <h3>Experimentos</h3>
  <ol class="exp">
    <li><b>Mude só a velocidade</b><p>A anda 2 m a cada segundo; B, 4 m. Olhe a tabela: quanto cresce cada coluna de uma linha para a outra?</p><button data-e="0,2,0,4,0,1">Montar</button></li>
    <li><b>Mude só a partida</b><p>Mesma velocidade, partidas diferentes. A distância entre eles muda? E as linhas do gráfico?</p><button data-e="-6,3,2,3,0,1">Montar</button></li>
    <li><b>Troque só o sinal</b><p>Velocidades +3 e −3. Os números de A e B viram imagem de espelho em torno do zero.</p><button data-e="0,3,0,-3,0,1">Montar</button></li>
    <li><b>Menos com menos</b><p>A tem velocidade −3 e o filme roda para trás. No instante −2, em que número ele está?</p><button data-e="0,-3,0,3,0,-1">Montar</button></li>
    <li><b>Encontro</b><p>A sai do 0 a +2; B sai do 20 a −3. Antes de rodar, tente prever quando e onde se cruzam. A conta está no exemplo 5.</p><button data-e="0,2,20,-3,0,1">Montar</button></li>
    <li><b>Velocidade zero</b><p>Com velocidade 0, qualquer quantidade de segundos não muda nada. É isso que “vezes zero” significa.</p><button data-e="5,0,5,1,0,1">Montar</button></li>
  </ol>
  <h3>O que esta simulação simplifica</h3>
  <p>A posição é calculada por \(x = x_0 + v \times t\), a lei real do movimento uniforme, e as rodas giram o ângulo exato de quem rola sem deslizar. Deixamos de fora o atrito, a resistência do ar e a arrancada: um carrinho de verdade não passa de parado a 3 m/s de repente, nem mantém a velocidade sozinho num piso comum. Fizemos isso para que restassem só as operações que queremos estudar. O atrito e a arrancada entram nos Módulos 2 e 3.</p>
</section>

<section class="faixa sec"><h2>Laboratório 2: blocos</h2><div>
  <p>Na reta, multiplicar é repetir um passo. Em blocos, multiplicar é <strong>montar um retângulo</strong>: 4 colunas em 3 fileiras. Com camadas, vira uma caixa. É assim que se contam átomos num cristal sem contar um por um.</p>
  <p>Dividir é o caminho de volta: tirar grupos iguais até não dar mais. O que sobra é o <strong>resto</strong>.</p>
</div></section>
<section class="faixa larga">
  <div class="lab">
    <div class="palco" id="pc" data-descricao="Blocos coloridos empilhados em caixa ou separados em grupos iguais">
      <div class="conta" aria-live="off"><b id="pc-eq"></b><span id="pc-txt"></span></div>
      <div class="zoom"><button data-zoom="0.8" aria-label="Aproximar">+</button><button data-zoom="1.25" aria-label="Afastar">−</button></div>
    </div>
    <div class="painel">
      ${F.barraTempo('tc', { passo: 'passo' })}
      <div class="linha"><button data-m="x" aria-pressed="true">Multiplicar</button><button data-m="d" aria-pressed="false">Dividir</button><button id="pc-troca">Trocar colunas e fileiras</button></div>
      <div class="ctls" id="pc-mx"><div>${F.slider('c-a', 'Colunas', 1, 10, 4)}</div><div>${F.slider('c-b', 'Fileiras', 1, 10, 3)}</div><div>${F.slider('c-c', 'Camadas', 1, 6, 2)}</div></div>
      <div class="ctls" id="pc-dv" hidden><div>${F.slider('c-n', 'Total de blocos', 0, 60, 17)}</div><div>${F.slider('c-g', 'Blocos por grupo', 0, 12, 5)}</div></div>
    </div>
  </div>
  <p>Experimentos: troque 4 colunas por 3 fileiras e veja que o total não muda. Depois vá para “Dividir”, divida 17 por 5 e, por fim, coloque <strong>0 blocos por grupo</strong> e observe o contador de grupos.</p>
  <p class="sentido">Este laboratório é um contador, não uma simulação de forças: os blocos deslizam até o lugar só para você acompanhar. O que é exato aqui é a contagem.</p>
</section>

<section class="faixa sec"><h2>A matemática por trás</h2><div>
  <h3>Um combinado sobre letras</h3>
  <p>Vamos usar letras como <strong>etiquetas de caixas</strong>. Quando escrevo \(a\), quero dizer “um número qualquer, que você pode escolher”. Assim uma só linha vale para todos os números. Onde houver letra, troque por um número e confira. O sinal \(=\) diz que os dois lados são <strong>o mesmo número</strong>, escrito de dois jeitos. O sinal \(&lt;\) lê-se “é menor que”, isto é, está mais à esquerda na reta: \(-5 &lt; -2 &lt; 3\).</p>

  <h3>1. Somar é encadear mudanças</h3>
  <p>\(3 + 4\) significa “avance 3, depois avance 4”. Contando passos de 1:</p>
  <div class="passo">\[3+4 = (1+1+1)+(1+1+1+1) = 7\]</div>
  <p>Daí saem duas propriedades. Os passos de 1 são todos iguais, então não importa a ordem nem o jeito de agrupar:</p>
  <div class="passo">\[a + b = b + a \qquad\qquad (a+b)+c = a+(b+c)\]<p class="sentido">Na Física: andar 3 m e depois 4 m leva ao mesmo ponto que andar 4 m e depois 3 m.</p></div>
  <p>O zero é a mudança que não muda: \(a + 0 = a\).</p>

  <h3>2. O oposto e a subtração</h3>
  <p>Todo passo pode ser desfeito. O <strong>oposto</strong> de 3 é o passo que cancela o 3. Chamamos de \(-3\), e a definição dele é exatamente esta:</p>
  <div class="passo">\[3 + (-3) = 0\]</div>
  <p>Subtrair é somar o oposto. Não é uma operação nova:</p>
  <div class="passo">\[a - b = a + (-b)\]</div>
  <p>Quem desfaz o \(-3\)? O próprio \(3\), pela mesma igualdade lida ao contrário. Logo o oposto de \(-3\) é \(3\), ou seja, \(-(-3) = 3\). Por isso <strong>subtrair um negativo é somar</strong>:</p>
  <div class="passo">\[5-(-3) \;=\; 5 + \underbrace{(-(-3))}_{\text{oposto de }-3} \;=\; 5+3 \;=\; 8\]</div>

  <h3>3. Mudança e distância</h3>
  <p>Se algo foi do lugar \(x_0\) (lê-se “xis zero”, a posição inicial) ao lugar \(x\), que mudança ocorreu? É o número que somado a \(x_0\) dá \(x\):</p>
  <div class="passo">\[x_0 + \text{mudança} = x\]<p>Some o oposto de \(x_0\) dos dois lados. Como os lados são o mesmo número, continuam iguais:</p>\[\underbrace{x_0 + (-x_0)}_{0} + \text{mudança} = x + (-x_0)\]\[\text{mudança} = x - x_0\]</div>
  <p class="lei">Mudança = final − inicial. Esta linha aparece em toda a Física, e a ordem importa: ela dá o sinal.</p>
  <p>A <strong>distância</strong> ignora o lado e nunca é negativa. Escreve-se com barras, o <strong>valor absoluto</strong>: \(|{-5}| = 5\) e \(|5| = 5\). De 8 até 3, a mudança é \(3-8=-5\) e a distância é \(|{-5}|=5\).</p>

  <h3>4. Multiplicar é repetir</h3>
  <p>\(4 \times 2\) significa “quatro vezes o passo 2”:</p>
  <div class="passo">\[4\times 2 = 2+2+2+2 = 8\]\[3 \times (-2) = (-2)+(-2)+(-2) = -6\]</div>
  <p>A caixa de blocos mostra por que \(a \times b = b \times a\): 4 colunas de 3 e 3 fileiras de 4 são <em>os mesmos blocos</em>, vistos de outro lado. E, se você cortar a caixa em duas partes, o total não muda. É a <strong>distributiva</strong>:</p>
  <div class="passo">\[a\times(b+c) = a\times b + a\times c\]<p>Confira: \(3\times(2+5) = 3 \times 7 = 21\), e \(3\times2 + 3\times5 = 6+15 = 21\).</p></div>

  <h3>5. Vezes zero dá zero</h3>
  <p>Parece óbvio, mas dá para demonstrar só com o que já temos:</p>
  <div class="passo">
    <p>Zero mais zero é zero, então posso trocar um pelo outro:</p>\[a \times 0 = a \times (0+0)\]
    <p>Distributiva:</p>\[a\times 0 = a\times 0 + a \times 0\]
    <p>Subtraio \(a\times 0\) dos dois lados:</p>\[0 = a\times 0\]</div>

  <h3>6. Por que menos com menos dá mais</h3>
  <p>Não é um decreto. Se quisermos que a distributiva continue valendo para números negativos, <strong>não há outra saída</strong>. Vamos descobrir quanto vale \((-3)\times(-2)\):</p>
  <div class="passo">
    <p>Um número mais o seu oposto é zero:</p>\[2 + (-2) = 0\]
    <p>Multiplico os dois lados por \(-3\). O lado direito é “vezes zero”, que dá 0:</p>\[(-3)\times\big(2+(-2)\big) = 0\]
    <p>Distributiva no lado esquerdo:</p>\[(-3)\times 2 + (-3)\times(-2) = 0\]
    <p>O primeiro termo já sabemos: \((-3)\times2 = (-3)+(-3) = -6\).</p>\[-6 + (-3)\times(-2) = 0\]
    <p>Somo 6 dos dois lados, e \(-6+6\) desaparece:</p>\[(-3)\times(-2) = 6\]</div>
  <p class="sentido">O sentido físico é o filme ao contrário: quem anda de ré, visto de trás para a frente no tempo, avança. O sinal de menos <em>inverte</em>, e inverter duas vezes devolve o original.</p>

  <h3>7. Dividir é perguntar “quantos cabem?”</h3>
  <p>\(8 \div 2 = 4\) porque \(4 \times 2 = 8\). Dividir <strong>desfaz</strong> a multiplicação, como subtrair desfaz a soma. Os sinais seguem a mesma regra: \((-6)\div(-2) = 3\), porque \(3\times(-2) = -6\).</p>
  <p>Quando não cabe um número exato de vezes, sobra um resto menor que o grupo:</p>
  <div class="passo">\[17 = 3\times 5 + 2\]<p class="sentido">17 blocos, 3 grupos de 5, resto 2.</p></div>
  <h4>E dividir por zero?</h4>
  <p>\(6\div 0\) pediria um número que, vezes 0, desse 6. Mas tudo vezes 0 dá 0. <strong>Esse número não existe.</strong> E \(0\div0\)? Aí <em>qualquer</em> número serviria, então a pergunta não tem uma resposta. Nos dois casos a operação não é definida. No Laboratório 2 você vê isso: retirar grupos de zero blocos nunca termina. Guarde essa ideia. Quando uma fórmula da Física manda dividir por zero, ela está avisando que deixou de valer ali. É o que acontece no centro de um buraco negro, no Módulo 14.</p>

  <h3>8. A ordem das operações</h3>
  <p>Em \(2 + 3\times4\), a multiplicação vem primeiro. É um combinado de escrita, mas tem lógica: \(3\times4\) é uma soma abreviada. Desabrevie e veja:</p>
  <div class="passo">\[2+3\times4 = 2+(4+4+4) = 14\]<p>Quando se quer outra ordem, usam-se parênteses: \((2+3)\times4 = 20\).</p></div>
  <p>A sequência é: parênteses; depois \(\times\) e \(\div\), da esquerda para a direita; por fim \(+\) e \(-\), da esquerda para a direita.</p>

  <h3>9. A primeira lei do movimento</h3>
  <p>Junte tudo. Um carrinho parte de \(x_0\) e muda \(v\) metros a cada segundo (\(v\) de velocidade). Siga segundo a segundo:</p>
  <div class="passo">\[\begin{aligned}\text{no instante } 0:&\quad x = x_0\\ \text{no instante } 1:&\quad x = x_0 + v\\ \text{no instante } 2:&\quad x = x_0 + v + v = x_0 + 2\times v\\ \text{no instante } 3:&\quad x = x_0 + v + v + v = x_0 + 3\times v\end{aligned}\]
  <p>O padrão está claro: a quantidade de parcelas \(v\) é o número de segundos. Chamando esse número de \(t\) (de tempo):</p></div>
  <div class="lei">\[x = x_0 + v\times t\]</div>
  <ul>
    <li>\(x\): onde está <em>agora</em>, em metros. É um lugar.</li>
    <li>\(x_0\): onde estava quando o cronômetro marcava 0. É um lugar.</li>
    <li>\(v\): quanto a posição muda por segundo. O tamanho diz a rapidez; o sinal diz o lado.</li>
    <li>\(t\): quantos segundos se passaram. Negativo significa antes do zero.</li>
    <li>\(v\times t\): a mudança total. Lugar + mudança = novo lugar, como no elevador.</li>
  </ul>
  <p>É a primeira previsão física do curso, feita apenas de uma soma e uma multiplicação. Demonstramos para segundos inteiros; que ela também vale para 3,5 s é o que as frações da próxima aula vão permitir justificar.</p>
</div></section>

<section class="faixa sec"><h2>Exemplos resolvidos</h2><div>
  <h3>1. O elevador</h3>
  <p>Você está no andar 3, sobe 4 e desce 9. Onde para?</p>
  <div class="passo">\[3+4-9 = 7-9 = -2\]</div><p>Segundo subsolo. O sinal negativo é informação: diz que você cruzou o térreo.</p>
  <h3>2. A manhã fria</h3>
  <p>A temperatura foi de −8 °C para 5 °C. Quanto mudou?</p>
  <div class="passo">\[\text{final}-\text{inicial} = 5-(-8) = 5+8 = 13\]</div><p>Subiu 13 graus: 8 para chegar ao zero e mais 5 depois dele. O erro comum é fazer \(8-5=3\), esquecendo que as temperaturas estão em lados opostos do zero.</p>
  <h3>3. Contar sem contar</h3>
  <p>Uma bandeja tem 4 colunas e 6 fileiras de esferas. Empilham-se 3 bandejas. Quantas esferas há?</p>
  <div class="passo">\[4\times6\times3 = 24\times3 = 72\]</div><p>Os cristais, como o sal de cozinha, são arranjos regulares assim. Por isso é possível saber quantos átomos há num grão sem ver nenhum deles.</p>
  <h3>4. Quando ele chega?</h3>
  <p>Um carrinho parte de −4 m a 3 m/s. (a) Onde está em 5 s? (b) Em que instante passa pelo 5 m?</p>
  <div class="passo"><p>(a) Multiplicação antes da soma:</p>\[x = -4 + 3\times5 = -4+15 = 11\text{ m}\]
  <p>(b) A mudança necessária é final menos inicial:</p>\[5-(-4) = 9\text{ m}\]<p>Cada segundo dá conta de 3 m. Quantos 3 cabem em 9?</p>\[9\div3 = 3\text{ s}\]</div>
  <p>Conferindo: \(-4+3\times3 = 5\). Sempre confira devolvendo a resposta à conta.</p>
  <h3>5. O encontro</h3>
  <p>A parte de 0 m a +2 m/s. B parte de 20 m a −3 m/s. Quando e onde se encontram?</p>
  <div class="passo"><p>No início, B está 20 m à frente de A. A cada segundo, A avança 2 m e B vem 3 m ao encontro, então o espaço entre eles encolhe:</p>\[2+3 = 5 \text{ m por segundo}\]
  <p>Quantos 5 cabem em 20?</p>\[20\div5 = 4\text{ s}\]
  <p>Onde? Use qualquer um dos dois; têm de concordar:</p>\[\text{A: } 0+2\times4 = 8\text{ m}\qquad \text{B: } 20+(-3)\times4 = 20-12 = 8\text{ m}\]</div>
  <p>Eles concordam: 8 m. O pulo do gato foi parar de olhar os carrinhos e olhar <strong>a distância entre eles</strong>. Trocar de ponto de vista para simplificar um problema é uma das ferramentas mais fortes da Física, e voltará na relatividade. Monte o experimento “Encontro” e pare em 4 s.</p>
</div></section>

<section class="faixa sec"><h2>Erros comuns</h2><div><ul class="erros">
  <li><b>“Menos com menos dá mais, então −3 − 2 = 5.”</b><p>Essa regra é da multiplicação. Em \(-3-2\) há dois recuos, um depois do outro: \(-5\). Recuar duas vezes não faz ninguém avançar.</p></li>
  <li><b>“−10 é maior que −2, porque 10 é maior que 2.”</b><p>Maior significa mais à direita na reta. −10 °C é mais frio que −2 °C. O que é maior em −10 é a <em>distância até o zero</em>.</p></li>
  <li><b>“Velocidade negativa quer dizer que está freando.”</b><p>Não. O sinal só diz o lado. Um carro a −3 m/s vai tão rápido quanto um a +3 m/s, para o lado oposto. Frear é a velocidade <em>mudar</em>, assunto do Módulo 2.</p></li>
  <li><b>“Zero é nada.”</b><p>Zero é um lugar escolhido. 0 °C não é ausência de temperatura, e o zero da régua não é o fim do mundo. Quem descreve o problema decide onde pôr o zero, e a física não muda com isso.</p></li>
  <li><b>“Multiplicar sempre aumenta.”</b><p>\(5\times0 = 0\) e \(5\times(-2)=-10\), ambos menores que 5.</p></li>
  <li><b>“Dividir por zero dá zero” ou “dá infinito”.</b><p>Se desse 0, teríamos \(0\times0=6\), falso. E infinito não é um número da reta. A resposta correta é: não está definido.</p></li>
</ul></div></section>

<section class="faixa sec"><h2>Exercícios</h2><div>
  <p>Resolva no papel antes de conferir. Suas respostas ficam guardadas neste navegador.</p>
  <ol class="exs">
    <li id="e1" data-r="5">\(-7+12\)</li>
    <li id="e2" data-r="-15">\(-6-9\)</li>
    <li id="e3" data-r="15">\(4-(-11)\)</li>
    <li id="e4" data-r="0">\(8+2\times(3-7)\)</li>
    <li id="e5" data-r="8">\((-4)\times(-6)\div3\)</li>
    <li id="e6" data-r="-105">Um submarino está a −120 m (o zero é a superfície). Sobe 45 m e depois desce 30 m. Em que posição fica, em metros?</li>
    <li id="e7" data-r="-250">Na região do equador da Lua, a temperatura vai de cerca de 120 °C, de dia, para cerca de −130 °C, à noite. Qual é a mudança do dia para a noite, em graus?</li>
    <li id="e8" data-r="1">Um cristal tem 6 × 5 × 4 átomos. Separando-os em grupos de 7, quantos átomos sobram?</li>
    <li id="e9" data-r="-8">Um carrinho parte de 12 m com velocidade −5 m/s. Onde está em 4 s, em metros?</li>
    <li id="e10" data-r="5">Um carrinho parte de −3 m a 4 m/s. Em que instante passa pelo 17 m, em segundos?</li>
    <li id="e11" data-r="4">Perseguição: A parte de 0 m a 5 m/s; B parte de 12 m a 2 m/s, para o mesmo lado. Em quantos segundos A alcança B?</li>
    <li id="e12">Desafio, sem número para conferir: mostre que \((-1)\times(-1)=1\) usando apenas \(1+(-1)=0\), a distributiva e “vezes zero dá zero”.</li>
  </ol>
  <details><summary>Gabarito comentado</summary><ol>
    <li><strong>5.</strong> De −7, 7 passos levam ao zero e sobram 5.</li>
    <li><strong>−15.</strong> Dois recuos se somam: \(6+9=15\), do lado negativo.</li>
    <li><strong>15.</strong> Subtrair um negativo é somar: \(4+11\).</li>
    <li><strong>0.</strong> Parênteses: \(3-7=-4\). Multiplicação: \(2\times(-4)=-8\). Soma: \(8-8=0\). Quem respondeu −40 somou \(8+2\) antes da hora.</li>
    <li><strong>8.</strong> \((-4)\times(-6)=24\) e \(24\div3=8\).</li>
    <li><strong>−105.</strong> \(-120+45=-75\) e \(-75-30=-105\). Continua submerso, 15 m mais perto da superfície do que no começo.</li>
    <li><strong>−250.</strong> Final − inicial: \(-130-120=-250\). O sinal diz que esfriou. Do outro jeito, \(120-(-130)=250\), você teria a mudança da noite para o dia.</li>
    <li><strong>1.</strong> \(6\times5\times4=120\), e \(120=17\times7+1\).</li>
    <li><strong>−8.</strong> \(12+(-5)\times4=12-20=-8\). Ele cruzou o zero no caminho.</li>
    <li><strong>5.</strong> Mudança: \(17-(-3)=20\). \(20\div4=5\). Conferindo: \(-3+4\times5=17\).</li>
    <li><strong>4.</strong> A distância é 12 m. A ganha 5 m e B foge 2 m, então ela encolhe \(5-2=3\) m por segundo: \(12\div3=4\) s. Conferindo: A em \(5\times4=20\), B em \(12+2\times4=20\). Compare com o exemplo 5: indo ao encontro, as rapidezes se somam; na perseguição, se subtraem.</li>
    <li>Multiplique \(1+(-1)=0\) por \(-1\): \((-1)\times\big(1+(-1)\big)=0\). Distributiva: \((-1)\times1+(-1)\times(-1)=0\). O primeiro termo é uma vez o \(-1\), isto é, \(-1\): \(-1+(-1)\times(-1)=0\). Some 1 dos dois lados: \((-1)\times(-1)=1\).</li>
  </ol></details>
</div></section>

<section class="faixa sec resumo"><h2>Resumo e ponte</h2><div>
  <p>Um número pode ser um lugar ou uma mudança. Somar encadeia mudanças; subtrair soma o oposto; multiplicar repete; dividir pergunta quantos cabem. O sinal é o sentido, e inverter duas vezes devolve o original. Com isso já se prevê um movimento: \(x = x_0 + v\times t\).</p>
  <p><strong>O que ficou em aberto:</strong> a cena mostrou o carrinho em 3,5 s e em posições entre um número e outro. Que números são esses? E se ele levar 2 segundos para andar 1 metro, qual é a velocidade? Nenhum número desta aula responde. A <strong>Aula 2, Frações, decimais e porcentagem</strong>, preenche os espaços vazios da reta.</p>
</div></section>`;

/* ---------- Peças 3D desta aula ---------- */
const RAIO = 0.3;
// Régua com um risco por metro; a textura é feita em trechos para os números ficarem nítidos.
function regua(cena, lim, z) {
  const g = new THREE.Group(), L = 2 * lim + 1.6;
  g.add(F.malha(F.bloco(L, 0.12, 1.15, 0.05), F.plastico('#fffdf5'), [0, 0.07, z]));
  const passo = 10;
  for (let a = -lim - 0.8; a < lim + 0.8; a += passo) {
    const w = Math.min(passo, lim + 0.8 - a), cv = document.createElement('canvas');
    cv.width = Math.round(w * 200); cv.height = 200;
    const c = cv.getContext('2d');
    c.fillStyle = '#fffdf5'; c.fillRect(0, 0, cv.width, 200);
    c.textAlign = 'center';
    for (let n = Math.ceil(a - 0.5); n <= a + w + 0.5; n++) {
      if (Math.abs(n) > lim) continue;
      const x = (n - a) * 200, cinco = n % 5 === 0;
      c.fillStyle = n ? '#15161c' : '#e0341f';
      c.fillRect(x - (cinco ? 5 : 3), 0, cinco ? 10 : 6, cinco ? 62 : 44);
      c.font = `700 ${cinco ? 100 : 78}px "Familjen Grotesk", Arial, sans-serif`;
      c.fillText(F.num(n), x, 168);
    }
    const t = new THREE.CanvasTexture(cv);
    t.encoding = THREE.sRGBEncoding; t.anisotropy = 8;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, 1), new THREE.MeshStandardMaterial({ map: t, roughness: 0.6, envMapIntensity: 0.35 }));
    m.rotation.x = -Math.PI / 2;
    m.position.set(a + w / 2, 0.137, z);
    m.receiveShadow = true;
    g.add(m);
  }
  cena.add(g);
}
function trilho(cena, lim, z) {
  const L = 2 * lim + 1.6;
  const base = F.malha(F.bloco(L, 0.1, 1.3, 0.04), F.plastico('#2b2d38', { clearcoat: 0.2 }), [0, 0.06, z]);
  const m = F.metal();
  cena.add(base);
  for (const s of [-1, 1]) cena.add(F.malha(new THREE.BoxGeometry(L, 0.09, 0.09), m, [0, 0.15, z + s * 0.42]));
}
// Carrinho: o ponteiro vermelho-escuro no meio do chassi é o que se lê na régua.
class Carrinho {
  constructor(cena, cor, z, letra) {
    const g = (this.g = new THREE.Group()), pint = F.plastico(cor), esc = F.plastico('#15161c', { roughness: 0.6, clearcoat: 0.1 }), met = F.metal();
    g.add(F.malha(F.bloco(1.7, 0.34, 0.78, 0.12), pint, [0, 0.66, 0]));
    g.add(F.malha(F.bloco(0.86, 0.36, 0.66, 0.13), pint, [-0.08, 0.98, 0]));
    g.add(F.malha(F.bloco(0.9, 0.2, 0.52, 0.06), new THREE.MeshPhysicalMaterial({ color: '#1b2030', roughness: 0.08, clearcoat: 1 }), [-0.08, 1.02, 0]));
    g.add(F.malha(F.bloco(1.86, 0.1, 0.6, 0.04), esc, [0, 0.49, 0]));
    for (const s of [-1, 1]) g.add(F.malha(new THREE.SphereGeometry(0.075, 16, 12), F.metal('#fff4cf', { metalness: 0.2 }), [0.85, 0.68, s * 0.24]));
    this.rodas = [];
    const pneu = new THREE.TorusGeometry(RAIO - 0.07, 0.07, 14, 36), cubo = new THREE.CylinderGeometry(0.07, 0.07, 0.13, 18).rotateX(Math.PI / 2), raio = new THREE.BoxGeometry(0.045, 0.44, 0.06);
    for (const x of [-0.55, 0.55]) for (const s of [-1, 1]) {
      const r = new THREE.Group();
      r.add(F.malha(pneu, esc), F.malha(cubo, met));
      for (let i = 0; i < 3; i++) { const b = F.malha(raio, met); b.rotation.z = (i * Math.PI) / 3; r.add(b); }
      r.position.set(x, 0.195 + RAIO, s * 0.42);
      this.rodas.push(r); g.add(r);
    }
    // Ponteiro que desce do chassi até a régua, à frente das pistas.
    const alcance = 1.9 - z;
    g.add(F.malha(new THREE.BoxGeometry(0.05, 0.05, alcance), met, [0, 0.42, alcance / 2]));
    g.add(F.malha(new THREE.ConeGeometry(0.09, 0.26, 16).rotateX(Math.PI), F.plastico(cor), [0, 0.28, alcance]));
    g.position.z = z;
    this.rot = new F.Rotulo(cena, { fundo: cor });
    this.letra = letra;
    cena.add(g);
  }
  em(x, casas = 1) {
    this.g.position.x = x;
    // Rolar sem deslizar: ângulo (em radianos) = distância ÷ raio.
    this.rodas.forEach((r) => (r.rotation.z = -x / RAIO));
    this.rot.em(`${this.letra}${F.num(x, casas)}`, x, 2.05, this.g.position.z);
  }
}
const distPara = (p, larg) => larg / (2 * Math.tan((p.cam.fov * Math.PI) / 360) * p.cam.aspect);

/* ---------- O professor explica ---------- */
function professor() {
  const T = Curso.falas['m0-a1'], p = new F.Palco(document.getElementById('pp'), { pos: [0.6, 5.6, 20], alvo: [0.4, 2.9, -1] });
  let prof, lousa, carro, setas = [], rots = [], x = 0, gesto = 'solto';
  if (!p.morto) {
    regua(p.cena, 9, 1.9); trilho(p.cena, 9, 0.5);
    prof = new F.Professor(p.cena, -4.6, -1.6);
    lousa = new F.Lousa(p.cena, 2.3, 3.7, -2.6, 9.2, 4.4);
    carro = new Carrinho(p.cena, F.COR.a, 0.5, '');
    for (let k = 0; k < 4; k++) { setas.push(new F.Seta(p.cena, F.COR.b, 0.075)); rots.push(new F.Rotulo(p.cena, { fundo: '#fff', cor: F.COR.tinta, alt: 0.046 })); }
    p.zoom(distPara(p, p.cam.aspect < 1.2 ? 14.5 : 21) / p.cam.position.distanceTo(p.ctl.target));
  }
  // Toda a cena é função do trecho e do instante, então dá para arrastar o tempo à vontade.
  const tocador = F.tocador(document.getElementById('prof'), T, { aoPintar(i, t) {
    const k = T[i], sumiu = (k.setas || []).filter((s) => t >= s).pop() ?? -1;
    let de = k.x0, n = 0;
    x = k.x0;
    for (const [a, b, ate, rot, alto] of k.carro) {
      if (t < a) break;
      const f = Math.min(1, (t - a) / (b - a));
      x = de + (ate - de) * f;
      if (rot && a >= sumiu && n < 4) {
        const y = alto ? 2.3 : 1.4;
        setas[n].de(de, x, y, 1.15);
        rots[n].visivel = f > 0.35;
        rots[n].em(rot, (de + ate) / 2, y + 0.42, 1.15);
        n++;
      }
      de = ate;
    }
    for (; n < 4; n++) { setas[n].g.visible = false; rots[n].visivel = false; }
    carro.em(x);
    const linhas = [];
    for (const [a, txt, troca] of k.giz) {
      if (t < a) break;
      if (txt === undefined) { linhas.length = 0; continue; }
      const ant = troca ? linhas.pop() : '';
      let ja = 0;
      while (ja < ant.length && ant[ja] === txt[ja]) ja++;
      linhas.push(txt.slice(0, ja + Math.ceil((t - a) * 16))); // 16 letras por segundo
    }
    lousa.escrever(linhas);
    gesto = k.gestos.filter(([a]) => t >= a).pop()[1];
  } });
  const olho = new THREE.Vector3(), foco = new THREE.Vector3();
  p.cada.push((dt) => {
    tocador.pintar();
    if (gesto === 'carro') foco.set(x, 0.9, 0.5); else foco.copy(lousa.ponta);
    prof.quadro(dt, gesto, tocador.voz(), foco, olho.copy(p.cam.position));
    p.seguir(0.2 + Math.sign(x) * Math.max(0, Math.abs(x) - 5.5), 0.06); // só anda quando o carrinho chega perto da borda
  });
  document.fonts?.load('40px "Patrick Hand"').then(() => { if (lousa) lousa.ult = null; });
  return { destruir() { tocador.destruir(); p.destruir(); } };
}

/* ---------- Animação principal ---------- */
function animacao() {
  const p = new F.Palco(document.getElementById('pa'), { pos: [2, 12, 18], alvo: [0, 1.4, 0.8] });
  const VEL = 2.2, PAUSA = 0.55;
  // Em tela estreita a régua inteira não cabe legível: aproxima e acompanha o carrinho.
  const estreita = () => p.cam.aspect < 1.2;
  const eq = document.getElementById('pa-eq'), txt = document.getElementById('pa-txt'), sl = document.getElementById('pa-tempo'), so = document.querySelector('output[for=pa-tempo]');
  let h, i = 0, T = 0, dur = 1, trechos = [], espera = 0, sozinho = true, carro, setas = [], rots = [], ult = '';
  if (!p.morto) {
    regua(p.cena, 9, 1.9); trilho(p.cena, 9, 0.5);
    carro = new Carrinho(p.cena, F.COR.a, 0.5, '');
    for (let k = 0; k < 4; k++) { setas.push(new F.Seta(p.cena, F.COR.tinta, 0.075)); rots.push(new F.Rotulo(p.cena, { fundo: '#fff', cor: F.COR.tinta, alt: 0.046 })); }
    if (estreita()) { p.ctl.target.y += 2.4; p.cam.position.y += 2.4; }
    p.zoom(distPara(p, estreita() ? 13 : 20.5) / p.cam.position.distanceTo(p.ctl.target));
  }
  const escolher = (n) => {
    i = n; h = HISTORIAS[n]; T = 0; espera = 0; trechos = [];
    let t = 0.5, x = 0, y = 2.75, ant = 0;
    h.passos.forEach((d) => {
      if (ant && Math.sign(d) !== Math.sign(ant)) y += 1.5; // recuo ganha uma linha própria
      trechos.push({ a: t, b: t + Math.abs(d) / VEL, x1: x, x2: x + d, y });
      t = trechos[trechos.length - 1].b + PAUSA; x += d; ant = d;
    });
    dur = t; sl.max = dur;
    txt.textContent = h.txt;
    document.querySelectorAll('#pa-hist button').forEach((b, k) => b.setAttribute('aria-pressed', k === n));
    pintar();
  };
  const pintar = () => {
    let x = 0, feitos = 0;
    trechos.forEach((s, k) => {
      const f = F.limitar((T - s.a) / (s.b - s.a), 0, 1), xi = s.x1 + (s.x2 - s.x1) * f;
      if (T >= s.a) x = xi;
      if (f >= 1) feitos++;
      if (carro) {
        setas[k].de(s.x1, xi, s.y, 0.5);
        rots[k].visivel = f > 0.3;
        const d = h.passos[k];
        rots[k].em(h.conta ? `${k + 1}ª` : h.filme ? `há ${k + 1} s` : `${d > 0 ? '+' : '−'}${Math.abs(d)}`, (s.x1 + s.x2) / 2, s.y + 0.55, 0.5);
      }
    });
    if (carro) { for (let k = trechos.length; k < 4; k++) { setas[k].g.visible = false; rots[k].visivel = false; } carro.em(x); }
    const e = `${h.eq} ${feitos === trechos.length ? h.fim : ''}`;
    if (e !== ult) eq.textContent = ult = e;
    sl.value = T; so.textContent = F.num(T, 1) + ' s';
  };
  const rel = F.ligarTempo('ta', {
    aoPasso: (s) => { sozinho = false; T = F.limitar(T + s * 0.05, 0, dur); pintar(); },
    aoReiniciar: () => { T = 0; espera = 0; rel.tocando = true; pintar(); },
    aoTocar: (v) => { if (v && T >= dur) { T = 0; espera = 0; } },
  });
  sl.addEventListener('input', () => { sozinho = false; rel.tocando = false; T = +sl.value; pintar(); });
  document.getElementById('pa-hist').addEventListener('click', (e) => {
    const b = e.target.closest('[data-h]');
    if (b) { sozinho = false; escolher(+b.dataset.h); rel.tocando = true; }
  });
  p.cada.push((dt) => {
    p.seguir(estreita() ? carro.g.position.x * 0.8 : 0, 0.08);
    if (!rel.tocando) return;
    if (T < dur) { T = Math.min(dur, T + dt * rel.ritmo); pintar(); return; }
    espera += dt;
    if (sozinho && espera > 2.2) escolher((i + 1) % HISTORIAS.length);
    else if (!sozinho) rel.tocando = false;
  });
  escolher(0);
  if (F.reduzido) { T = dur; pintar(); }
  return p;
}

/* ---------- Laboratório 1 ---------- */
function labCarrinhos() {
  const TMAX = 5, p = new F.Palco(document.getElementById('pb'), { pos: [2, 12, 19], alvo: [2, 0.9, 0] });
  const $ = (i) => document.getElementById(i);
  let t = 0, dir = 1, pedida = 0;
  const pos = (k, q = t) => k.x0.v + k.v.v * q;
  const mudou = () => { linhas(); pintar(); };
  const A = { x0: F.ligarSlider('a-x0', () => mudou()), v: F.ligarSlider('a-v', () => mudou()), z: 0.5, eq: $('a-eq') };
  const B = { x0: F.ligarSlider('b-x0', () => mudou()), v: F.ligarSlider('b-v', () => mudou()), z: -1.5, eq: $('b-eq') };
  const ts = F.ligarSlider('pb-tempo', () => { t = ts.v; rel.tocando = false; pintar(); }, 1);
  const vet = $('pb-vet'), ras = $('pb-ras'), cam = $('pb-cam'), bdir = $('pb-dir');
  const graf = new F.Grafico($('pb-graf'), { tx: 'instante (s)', ty: 'posição (m)', x: [-TMAX, TMAX], y: [-25, 25], passoX: 1, aoMover: (q) => { t = Math.round(q * 10) / 10; rel.tocando = false; pintar(); } });
  if (!p.morto) {
    regua(p.cena, 46, 1.9);
    [[A, F.COR.a, 'A  '], [B, F.COR.b, 'B  ']].forEach(([k, cor, l]) => {
      trilho(p.cena, 46, k.z);
      k.c = new Carrinho(p.cena, cor, k.z, l);
      k.desl = new F.Seta(p.cena, cor, 0.07);
      k.vel = new F.Seta(p.cena, F.COR.tinta, 0.06);
      k.marcas = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.13, 0.13, 0.1, 20), F.plastico(cor), 11);
      k.marcas.castShadow = true; k.marcas.frustumCulled = false;
      p.cena.add(k.marcas);
    });
  }
  // Recalcula o que só depende de partida e velocidade: gráfico e tabela.
  function linhas() {
    const v = [A, B].flatMap((k) => [pos(k, -TMAX), pos(k, TMAX)]);
    const passo = Math.max(...v.map(Math.abs)) > 20 ? 10 : 5;
    const y = [Math.min(-5, Math.floor(Math.min(...v) / passo) * passo), Math.max(5, Math.ceil(Math.max(...v) / passo) * passo)];
    const [a0, av, b0, bv] = [A.x0.v, A.v.v, B.x0.v, B.v.v];
    graf.dados([{ nome: 'A', classe: 'a', f: (q) => a0 + av * q }, { nome: 'B', classe: 'b', f: (q) => b0 + bv * q }], y);
    let s = '';
    for (let q = -TMAX; q <= TMAX; q++) s += `<tr><td>${F.num(q)}</td><td>${F.num(pos(A, q))}</td><td>${F.num(pos(B, q))}</td><td>${F.num(pos(B, q) - pos(A, q))}</td></tr>`;
    $('pb-tab').innerHTML = s;
  }
  const M = new THREE.Matrix4();
  function pintar() {
    ts.v = Math.round(t * 10) / 10;
    graf.em(t);
    $('pb-t').textContent = `t = ${F.num(t, 1)} s`;
    const d = pos(B) - pos(A);
    $('pb-d').textContent = Math.abs(d) < 0.05 ? 'A e B estão no mesmo lugar' : `Distância entre eles: ${F.num(Math.abs(d), 1)} m`;
    [A, B].forEach((k) => {
      const x = pos(k);
      k.eq.textContent = `x = ${F.num(k.x0.v)} + ${F.par(k.v.v)} × ${F.par(t, 1)} = ${F.num(x, 1)} m`;
      if (!k.c) return;
      k.c.em(x);
      const on = vet.getAttribute('aria-pressed') === 'true';
      k.desl.de(k.x0.v, on ? x : k.x0.v, 1.55, k.z);
      k.vel.de(x, on ? x + k.v.v : x, 0.7, k.z + 0.62);
      for (let i = 0; i < 11; i++) {
        const q = i - TMAX, passou = t >= 0 ? q >= 0 && q <= t + 1e-6 : q <= 0 && q >= t - 1e-6;
        const e = passou && ras.getAttribute('aria-pressed') === 'true' ? 1 : 0;
        k.marcas.setMatrixAt(i, M.makeScale(e, e, e).setPosition(pos(k, q), 0.16, k.z));
      }
      k.marcas.instanceMatrix.needsUpdate = true;
    });
    [...$('pb-tab').rows].forEach((r, i) => r.classList.toggle('agora', i - TMAX === Math.round(t)));
  }
  const sentido = (s) => { dir = s; bdir.setAttribute('aria-pressed', s < 0); };
  const rel = F.ligarTempo('tb', {
    aoPasso: (s) => { t = F.limitar(Math.round(t * 10 + s) / 10, -TMAX, TMAX); pintar(); },
    aoReiniciar: () => { t = 0; rel.tocando = true; pintar(); },
    aoTocar: (v) => { if (v && t * dir >= TMAX) t = 0; },
  });
  bdir.onclick = () => { sentido(-dir); if (t * dir >= TMAX) t = 0; rel.tocando = true; };
  [vet, ras].forEach((b) => (b.onclick = () => { b.setAttribute('aria-pressed', b.getAttribute('aria-pressed') !== 'true'); pintar(); }));
  document.querySelectorAll('[data-e]').forEach((b) => (b.onclick = () => {
    const [a0, av, b0, bv, t0, s] = b.dataset.e.split(',').map(Number);
    A.x0.v = a0; A.v.v = av; B.x0.v = b0; B.v.v = bv; t = t0; sentido(s); rel.tocando = true; mudou();
    $('pb').scrollIntoView({ behavior: F.reduzido ? 'auto' : 'smooth', block: 'center' });
  }));
  p.cada.push((dt) => {
    if (rel.tocando) {
      t += dt * dir * rel.ritmo;
      if (Math.abs(t) >= TMAX && t * dir > 0) { t = TMAX * dir; rel.tocando = false; }
      pintar();
    }
    const a = pos(A), b = pos(B), m = cam.value;
    if (m === '0') return;
    p.seguir(m === 'A' ? a : m === 'B' ? b : (a + b) / 2, 0.1);
    // Afasta conforme a separação, mas preserva o zoom que o aluno tiver escolhido.
    const min = p.cam.aspect < 1.2 ? 10 : 15, quer = m === '2' ? Math.max(min, Math.abs(a - b) + min - 5) : min;
    if (!pedida) { p.zoom(distPara(p, quer) / p.cam.position.distanceTo(p.ctl.target)); pedida = quer; return; }
    const nova = pedida + (quer - pedida) * 0.08;
    p.zoom(nova / pedida); pedida = nova;
  });
  mudou();
  return p;
}

/* ---------- Laboratório 2 ---------- */
function labBlocos() {
  const p = new F.Palco(document.getElementById('pc'), { pos: [9, 9, 14], alvo: [0, 1.2, 0] });
  const $ = (i) => document.getElementById(i), MAXB = 600;
  let modo = 'x', k = 0, acum = 0;
  const novo = () => { k = 0; acum = 0; rel.tocando = true; pintar(); };
  const [a, b, c, n, g] = ['c-a', 'c-b', 'c-c', 'c-n', 'c-g'].map((i) => F.ligarSlider(i, novo));
  const tons = ['#1f45d8', '#e0341f', '#ffffff', '#15161c', '#5f7dff', '#ff8d7c'].map((x) => { const q = new THREE.Color(x); return q; });
  let malha, atual, alvo;
  if (!p.morto) {
    malha = new THREE.InstancedMesh(F.bloco(0.92, 0.92, 0.92, 0.1), F.plastico('#fff'), MAXB);
    malha.castShadow = malha.receiveShadow = true; malha.frustumCulled = false;
    atual = Array.from({ length: MAXB }, () => ({ x: 0, y: 6, z: 0, e: 0 }));
    alvo = Array.from({ length: MAXB }, () => ({ x: 0, y: 0.47, z: 0, e: 0 }));
    for (let i = 0; i < MAXB; i++) malha.setColorAt(i, tons[0]);
    p.cena.add(malha);
  }
  const total = () => (modo === 'x' ? a.v * b.v * c.v : n.v);
  // Passos: um bloco por vez ao multiplicar, um grupo por vez ao dividir.
  const maxK = () => (modo === 'x' ? total() : g.v === 0 ? Infinity : Math.floor(n.v / g.v));
  const plural = (q, s) => `${F.num(q)} ${s}${q === 1 ? '' : 's'}`;
  function pintar() {
    const N = total(), eq = $('pc-eq'), txt = $('pc-txt');
    if (modo === 'x') {
      const A = a.v, B = b.v, C = c.v, fim = k >= N;
      eq.textContent = `${A} × ${B} × ${C}${fim ? ' = ' + F.num(N) : ''}`;
      const cam = Math.floor(k / (A * B)), fil = Math.floor((k % (A * B)) / A), sol = k % A;
      txt.textContent = fim ? `${plural(C, 'camada')} de ${A * B} blocos` : `Contados: ${k} (${plural(cam, 'camada')}, ${plural(fil, 'fileira')}, ${plural(sol, 'bloco')})`;
      if (malha) for (let i = 0; i < MAXB; i++) {
        const l = Math.floor(i / (A * B)), r = Math.floor((i % (A * B)) / A), q = i % A, v = i < Math.min(k, N);
        alvo[i] = { x: q - (A - 1) / 2, y: 0.47 + l * 0.98, z: (B - 1) / 2 - r, e: v ? 1 : 0 };
        if (v) malha.setColorAt(i, tons[l % 6]);
      }
    } else {
      const G = g.v, tirados = Math.min(k, 9999), usados = G ? k * G : 0, resta = N - usados, fim = k >= maxK();
      eq.textContent = G === 0 ? `${N} ÷ 0 não existe` : `${N} ÷ ${G}${fim ? ` = ${k}${resta ? `, resto ${resta}` : ''}` : ''}`;
      txt.textContent = G === 0 ? `Grupos de zero retirados: ${F.num(tirados)}. Ainda restam ${N} blocos, e nunca vai acabar.` : fim ? `${N} = ${k} × ${G}${resta ? ` + ${resta}` : ''}` : `Grupos formados: ${k}. Restam ${resta} blocos.`;
      if (malha) {
        const cols = G ? Math.max(1, Math.min(6, Math.ceil(Math.sqrt(maxK() * 1.6)))) : 1, lado = G <= 3 ? G : G <= 4 ? 2 : G <= 9 ? 3 : 4, fil = G ? Math.ceil(G / lado) : 1;
        for (let i = 0; i < MAXB; i++) {
          if (i >= N) { alvo[i] = { ...alvo[i], e: 0 }; continue; }
          if (i < usados) {
            const q = Math.floor(i / G), j = i % G, linhasG = Math.ceil(maxK() / cols);
            alvo[i] = { x: ((q % cols) - (cols - 1) / 2) * (lado + 0.9) + (j % lado) - (lado - 1) / 2, y: 0.47, z: 1.5 + (Math.floor(q / cols) - (linhasG - 1) / 2) * (fil + 0.9) + Math.floor(j / lado), e: 1 };
            malha.setColorAt(i, tons[0]);
          } else {
            const j = i - usados; // monte que ainda não foi repartido, ao fundo
            alvo[i] = { x: (j % 10) - 4.5, y: 0.47 + Math.floor(j / 10) * 0.98, z: -5.5, e: 1 };
            malha.setColorAt(i, tons[1]);
          }
        }
      }
    }
    if (malha) malha.instanceColor.needsUpdate = true;
  }
  const rel = F.ligarTempo('tc', {
    aoPasso: (s) => { k = F.limitar(k + s, 0, maxK()); pintar(); },
    aoReiniciar: novo,
    aoTocar: (v) => { if (v && k >= maxK()) k = 0; },
  });
  document.querySelectorAll('[data-m]').forEach((bt) => (bt.onclick = () => {
    modo = bt.dataset.m;
    document.querySelectorAll('[data-m]').forEach((x) => x.setAttribute('aria-pressed', x === bt));
    $('pc-mx').hidden = modo !== 'x'; $('pc-dv').hidden = modo === 'x'; $('pc-troca').hidden = modo !== 'x';
    novo();
  }));
  $('pc-troca').onclick = () => { const x = a.v; a.v = b.v; b.v = x; rel.tocando = false; k = total(); pintar(); };
  const M = new THREE.Matrix4();
  let quadro = 0;
  p.cada.push((dt) => {
    if (rel.tocando) {
      acum += dt * rel.ritmo * (modo === 'x' ? Math.max(4, total() / 6) : 1.6);
      const q = Math.floor(acum);
      if (q) { acum -= q; k = Math.min(maxK(), k + q); pintar(); }
      if (k >= maxK()) rel.tocando = false;
    }
    const s = 1 - Math.exp(-dt * 9);
    for (let i = 0; i < MAXB; i++) {
      const o = atual[i], d = alvo[i];
      if (o.e < 0.01 && !d.e) { o.e = 0; o.x = d.x; o.z = d.z; o.y = d.y + 3; }
      else { o.x += (d.x - o.x) * s; o.y += (d.y - o.y) * s; o.z += (d.z - o.z) * s; o.e += (d.e - o.e) * s; }
      malha.setMatrixAt(i, M.makeScale(o.e, o.e, o.e).setPosition(o.x, o.y, o.z));
    }
    malha.instanceMatrix.needsUpdate = true;
    // Enquadra o conjunto de forma suave.
    const larg = modo === 'x' ? Math.hypot(a.v, b.v, c.v) * 1.3 + 1.5 : 14, alt = modo === 'x' ? c.v / 2 : 0.8;
    const quer = Math.max(distPara(p, larg), larg / (2 * Math.tan((p.cam.fov * Math.PI) / 360)) * 0.95);
    if (!quadro) { p.zoom(quer / p.cam.position.distanceTo(p.ctl.target)); quadro = quer; }
    const nova = quadro + (quer - quadro) * 0.06;
    p.zoom(nova / quadro); quadro = nova;
    const dy = (alt - p.ctl.target.y) * 0.06; p.ctl.target.y += dy; p.cam.position.y += dy;
  });
  if (F.reduzido) k = total();
  pintar();
  return p;
}

Curso.aulas['m0-a1'] = { titulo: 'Números e a reta', onde: 'Módulo 0, Aula 1', html, iniciar: () => [professor(), animacao(), labCarrinhos(), labBlocos()] };
}
