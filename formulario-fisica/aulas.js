/* Fase 1 · Ferramentas matemáticas. Cada aula segue a ordem: mapa, pergunta central, intuição,
   laboratório, matemática com derivação, exemplos, erros conceituais, exercícios com gabarito, ponte. */
(()=>{
const sec=(t,b)=>`<h2>${t}</h2>${b}`;
const sub=(t)=>`<h3>${t}</h3>`;
const eq=(tex)=>`<div class="mx">\\[${tex}\\]</div>`;
const ex=(n,enun,sol)=>`<div class="exe"><h4>Exemplo ${n}</h4><p>${enun}</p><ol class="steps">${sol.map(s=>`<li>${s}</li>`).join('')}</ol></div>`;
const exe=(n,q,gab)=>`<div class="exq"><p><b>${n}.</b> ${q}</p><details><summary>Ver gabarito comentado</summary>${gab}</details></div>`;
const erros=(items)=>`<ul class="err">${items.map(([a,b])=>`<li><b>Erro:</b> ${a}<br><b>Por quê:</b> ${b}</li>`).join('')}</ul>`;
const resumo=(items)=>`<ul class="res-sum">${items.map(i=>`<li>${i}</li>`).join('')}</ul>`;

const AULAS=[
{id:'1-1',n:'Medidas, unidades e notação científica',
 resumo:'Número sem unidade não diz nada. SI, prefixos, notação científica e ordens de grandeza.',
 mapa:'Fase 1 · Ferramentas matemáticas · aula 1 de 3. Sem unidade e sem ordem de grandeza, nenhuma fórmula de física faz sentido.',
 ponte:{id:'1-2',n:'Funções e gráficos'},
 html:
sec('Pergunta central','<p>Como fazer duas pessoas, em países diferentes, entenderem a mesma medida? E por que um resultado de física sempre vem com unidade?</p>')+
sec('Intuição primeiro','<p>Se alguém diz “comprei 2”, você não sabe se são duas canetas ou dois caminhões. Uma medida é sempre um <b>número</b> seguido de uma <b>unidade</b>: 2 kg, 2 m, 2 s. O número diz “quanto”; a unidade diz “de quê”. Uma receita que pede “uma xícara” é ambígua; “250 mL” não é.</p><p>Na física a unidade também se multiplica e se divide. Um m/s é “metros por segundo”. Por isso é possível conferir uma conta só pelas unidades.</p>')+
sec('Laboratório: escada das ordens de grandeza','<p>Mexa no expoente para descer dos átomos ao Universo observável. Cada passo na escada é um fator 10. A barra mostra, em escala logarítmica, a posição de cada objeto.</p><div class="lab-slot" data-lab="escada"></div>')+
sec('A matemática por trás',
 sub('1. O Sistema Internacional (SI)')+
 '<p>Sete grandezas de base definem todas as outras: comprimento (metro, m), massa (quilograma, kg), tempo (segundo, s), corrente elétrica (ampère, A), temperatura (kelvin, K), quantidade de matéria (mol) e intensidade luminosa (candela, cd). As demais são combinações delas: velocidade é m/s e força é kg·m/s², que se chama newton (N).</p>'+
 sub('2. Prefixos')+
 '<p>Um prefixo muda a escala por potências de 10 sem mudar a unidade. Os mais usados: quilo k = 10³, mili m = 10⁻³, micro μ = 10⁻⁶, nano n = 10⁻⁹, mega M = 10⁶. Atenção: “M” maiúsculo é mega; “m” minúsculo é mili.</p>'+
 sub('3. Notação científica')+
 '<p>Qualquer número positivo se escreve como coeficiente vezes potência de 10:</p>'+eq('N = a \\times 10^{n}, \\qquad 1 \\le a < 10,\\quad n \\in \\mathbb{Z}')+
 '<p>Para 0,000 0045 m, deslocamos a vírgula 6 casas para a direita: o coeficiente vira 4,5 e o expoente vira −6. Logo <b>4,5 × 10⁻⁶ m</b>. Como 10⁻⁶ m = 1 μm, também são 4,5 μm.</p>'+
 sub('4. Conversão por fator igual a 1')+
 '<p>Converter é multiplicar por uma fração que vale 1. Sabemos que 1 km = 1000 m e 1 h = 3600 s. Então:</p>'+
 eq('1\\,\\dfrac{\\text{km}}{\\text{h}} = 1\\,\\dfrac{1000\\ \\text{m}}{3600\\ \\text{s}} = \\dfrac{1}{3{,}6}\\,\\dfrac{\\text{m}}{\\text{s}}')+
 '<p>Logo 108 km/h = 108 / 3,6 = 30 m/s. A fração vale 1, então muda só a forma de escrever a grandeza, não a grandeza.</p>'+
 sub('5. Análise dimensional')+
 '<p>Os dois lados de uma fórmula precisam ter a mesma dimensão. Em s = v·t, a unidade de v·t é (m/s)·s = m, que é a unidade de s. Se uma conta der kg num lado e m no outro, há erro, mesmo sem calculadora.</p>'+
 sub('6. Algarismos significativos')+
 '<p>Um resultado não pode ser mais preciso que o dado mais grosseiro. Se a régua mede 2,3 cm, escrever 2,3472 cm é fingir precisão. Regra prática: mantenha os algarismos significativos do dado menos preciso.</p>')+
sec('Exemplos resolvidos',
 ex(1,'Converta 72 km/h para m/s.',['72 km/h = 72 · (1000 m)/(3600 s).','Simplificando: 72/3,6 = <b>20 m/s</b>.','Interpretação: o objeto percorre 20 m a cada segundo.'])+
 ex(2,'Escreva 0,000 000 35 m em notação científica e em nanômetros.',['Deslocando a vírgula 7 casas: 3,5 × 10⁻⁷ m.','Como 1 nm = 10⁻⁹ m, então 10⁻⁷ m = 100 nm e 3,5 × 10⁻⁷ m = <b>350 nm</b>.','Interpretação: é a faixa do ultravioleta, invisível ao olho.'])+
 ex(3,'(Desafio) Quantas vezes o Sol é mais massivo que a Terra? Massa do Sol: 1,99 × 10³⁰ kg; da Terra: 5,97 × 10²⁴ kg.',['Razão: (1,99 × 10³⁰)/(5,97 × 10²⁴) = 0,333 × 10⁶.','Escrevendo em notação científica: <b>3,3 × 10⁵</b>, cerca de 333 mil Terras.','Interpretação: a diferença de ordem de grandeza (10⁵) é o que importa, mais que o algarismo exato.']))+
sec('Erros conceituais comuns',erros([
 ['km/h e m/s são a mesma unidade.','São unidades diferentes de velocidade. A conversão é o fator 3,6, e não 1.'],
 ['10⁻³ é maior que 10⁻².','10⁻³ = 0,001 e 10⁻² = 0,01. Quanto mais negativo o expoente, menor o número.'],
 ['Para multiplicar 2,5 × 10³ por 10⁴ eu troco o expoente para 4.','Expoentes somam quando as bases são iguais: 2,5 × 10³ · 10⁴ = 2,5 × 10⁷.'],
 ['M e m são o mesmo prefixo.','M é mega (10⁶) e m é mili (10⁻³). Trocar um pelo outro muda a conta por um fator de 10⁹.']]))+
sec('Exercícios',
 exe(1,'Converta 54 km/h para m/s.','<p>54 / 3,6 = <b>15 m/s</b>.</p>')+
 exe(2,'Escreva 0,0000078 m em notação científica e em micrômetros.','<p>7,8 × 10⁻⁶ m. Como 1 μm = 10⁻⁶ m, o resultado é <b>7,8 μm</b>.</p>')+
 exe(3,'Verifique a dimensão de E = m·v². A energia cinética se mede em joules (J = kg·m²/s²).','<p>kg · (m/s)² = kg·m²/s², exatamente a dimensão do joule. A fórmula passa no teste dimensional.</p>')+
 exe(4,'Quantas vezes a massa do Sol é maior que a da Terra? Use os valores do exemplo 3.','<p>Cerca de <b>3,3 × 10⁵</b> vezes (aproximadamente 333 mil).</p>'))+
sec('Resumo',resumo([
 'Medida = número × unidade. Sem unidade, não há resposta.',
 'SI: sete grandezas de base; as outras são combinações delas.',
 'Notação científica: a × 10ⁿ com 1 ≤ a < 10.',
 'Conversão = multiplicar por fatores iguais a 1.',
 'Análise dimensional confere contas sem calculadora.']))+
'<p class="ponte"><b>Ponte para a próxima aula:</b> já sabemos medir. Agora veremos como uma grandeza depende de outra, com funções e gráficos.</p>'
},

{id:'1-2',n:'Funções e gráficos',
 resumo:'Como uma grandeza depende de outra: função afim, quadrática, zeros, vértice e discriminante.',
 mapa:'Fase 1 · Ferramentas matemáticas · aula 2 de 3. Toda lei da física é uma função: posição em função do tempo, força em função da distância.',
 ponte:{id:'1-3',n:'Trigonometria e vetores'},
 html:
sec('Pergunta central','<p>Quando uma grandeza muda, o que determina como ela muda? Uma regra de proporção, um ritmo constante ou uma curva?</p>')+
sec('Intuição primeiro','<p>Pense numa corrida de táxi: uma taxa fixa de bandeirada mais um valor por quilômetro. Quanto mais você anda, mais paga, e sempre no mesmo ritmo. A conta é uma <b>função afim</b>: começa em um valor e cresce em linha reta.</p><p>Uma pedra solta do alto de um prédio cai cada vez mais rápido. A distância percorrida cresce com o quadrado do tempo. A conta é uma <b>função quadrática</b>: sua curva é uma parábola.</p>')+
sec('Laboratório: parábola y = ax² + bx + c','<p>Mexa em a, b e c. O gráfico mostra o vértice (ponto mais alto ou mais baixo), as raízes (onde a curva cruza o eixo horizontal) e o sinal do discriminante Δ = b² − 4ac, que diz quantas raízes existem.</p><div class="lab-slot" data-lab="quad"></div>')+
sec('A matemática por trás',
 sub('1. Função afim')+
 eq('y = a\\,x + b')+
 '<p><b>a</b> é a inclinação (a taxa de variação, que é constante), e <b>b</b> é o valor em x = 0. O zero da função, onde y = 0, sai de a·x + b = 0:</p>'+eq('x = -\\dfrac{b}{a}, \\qquad a \\ne 0')+
 '<p>Na física, s = s₀ + v·t é uma afim: s₀ é o ponto de partida, v é a inclinação, e o tempo é a variável.</p>'+
 sub('2. Função quadrática e a origem da fórmula de Bhaskara')+
 eq('ax^2 + bx + c = 0, \\qquad a \\ne 0')+
 '<p>Derivação por completar quadrado. Dividindo por a e passando c/a para o outro lado:</p>'+
 eq('x^2 + \\dfrac{b}{a}x = -\\dfrac{c}{a}')+
 '<p>Para formar um quadrado perfeito, somamos (b/2a)² dos dois lados. O lado esquerdo vira (x + b/2a)²:</p>'+
 eq('\\left(x + \\dfrac{b}{2a}\\right)^2 = \\dfrac{b^2 - 4ac}{4a^2}')+
 '<p>Tirando a raiz quadrada dos dois lados e isolando x:</p>'+
 eq('x = \\dfrac{-b \\pm \\sqrt{\\Delta}}{2a}, \\qquad \\Delta = b^2 - 4ac')+
 '<p>Sinal de Δ: Δ > 0 dá duas raízes reais; Δ = 0 dá uma raiz dupla (a parábola toca o eixo no vértice); Δ < 0 não dá raiz real (a curva não cruza o eixo).</p>'+
 sub('3. Vértice')+
 '<p>A parábola é simétrica em torno do vértice, que fica exatamente no meio das raízes. Pela média das raízes: x_v = (x₁ + x₂)/2 = −b/(2a). Seu valor é y_v = −Δ/(4a).</p>'+
 sub('4. Significado físico')+
 eq('h(t) = h_0 + v_0\\,t - \\dfrac{g\\,t^2}{2}')+
 '<p>A altura de uma bola lançada para cima é uma quadrática em t. O vértice é o instante de altura máxima, e as raízes positivas são os instantes em que ela toca o chão.</p>')+
sec('Exemplos resolvidos',
 ex(1,'Uma pedra é solta do alto de um prédio de 45 m (g = 10 m/s²). Sua altura é h(t) = 45 − 5t². Quando ela chega ao chão?',['h = 0 significa 45 − 5t² = 0, ou t² = 9.','As raízes são t = ±3 s. Só a positiva tem sentido físico: <b>t = 3 s</b>.','Interpretação: a raiz negativa é um instante antes de a pedra ser solta, por isso a descartamos.'])+
 ex(2,'Calcule as raízes e o vértice de y = x² − 4x + 3.',['Δ = (−4)² − 4·1·3 = 16 − 12 = 4 > 0: duas raízes.','x = (4 ± 2)/2, logo x₁ = 3 e x₂ = 1.','Vértice: x_v = −b/(2a) = 4/2 = 2; y_v = −Δ/(4a) = −4/4 = −1.','Interpretação: a parábola tem mínimo em (2, −1) e cruza o eixo x em 1 e 3.']))+
sec('Erros conceituais comuns',erros([
 ['O coeficiente a é sempre a inclinação da parábola.','Na quadrática, a controla a abertura e a concavidade. A inclinação varia ponto a ponto; é a derivada, que veremos na aula 1.4.'],
 ['O vértice fica sempre em x = 0.','Só se b = 0. Em geral x_v = −b/(2a).'],
 ['Toda raiz negativa do tempo é válida.','Em física, o tempo depende do contexto: tempo negativo pode ser antes do início do movimento, e não descreve o que queremos.'],
 ['Δ negativo significa que a conta está errada.','Δ < 0 significa que não existe raiz real. É uma resposta válida: a curva não toca o eixo.']]))+
sec('Exercícios',
 exe(1,'Para y = 2x − 6, encontre o zero da função.','<p>2x − 6 = 0 ⟹ x = 3.</p>')+
 exe(2,'Um carro tem posição s = 2t² + 3 (m). Quanto vale a posição no instante t = 2 s e onde está o vértice da curva s(t)?','<p>s(2) = 2·4 + 3 = 11 m. Como s(t) = 2t² + 3 não tem termo em t, b = 0 e o vértice está em t = 0, com s = 3 m.</p>')+
 exe(3,'Resolva x² − 5x + 6 = 0 e interprete o resultado.','<p>Δ = 25 − 24 = 1. x = (5 ± 1)/2, logo x = 3 ou x = 2. A parábola cruza o eixo em 2 e 3.</p>')+
 exe(4,'Uma bola é lançada para cima com h(t) = 1 + 10t − 5t² (m, s). Qual a altura máxima e em que instante ela ocorre?','<p>O vértice está em t = −b/(2a) = −10/(−10) = 1 s. A altura é h(1) = 1 + 10 − 5 = <b>6 m</b>.</p>'))+
sec('Resumo',resumo([
 'Afim: y = ax + b, com taxa constante a e zero x = −b/a.',
 'Quadrática: y = ax² + bx + c, com raízes (−b ± √Δ)/2a e vértice em x = −b/2a.',
 'Δ > 0, = 0 ou < 0: duas, uma ou nenhuma raiz real.',
 'Em física, essas duas formas aparecem em MRU, MRUV e queda livre.']))+
'<p class="ponte"><b>Ponte para a próxima aula:</b> sabemos relacionar grandezas. Falta descrever direções, e é aí que entram a trigonometria e os vetores.</p>'
},

{id:'1-3',n:'Trigonometria e vetores',
 resumo:'Decompor uma grandeza em direções: seno, cosseno, componentes, soma e produto escalar.',
 mapa:'Fase 1 · Ferramentas matemáticas · aula 3 de 3. Força, velocidade e campo têm direção. Sem vetores, a física só funciona em uma linha reta.',
 ponte:{id:'1-4',n:'Derivada: taxa de variação'},
 html:
sec('Pergunta central','<p>Como descrever uma força que puxa uma caixa de lado, numa corda inclinada? Quanto dela move a caixa para a frente e quanto ela levanta?</p>')+
sec('Intuição primeiro','<p>Imagine puxar uma caixa com uma corda inclinada de 30° em relação ao chão. Não é toda a força que move a caixa para a frente: parte puxa para cima e parte puxa para a frente. A trigonometria diz exatamente quanto vai para cada lado. Um vetor é uma grandeza com módulo (intensidade), direção e sentido; ele pode ser dividido em partes que se somam.</p>')+
sec('Laboratório 3D: vetores A e B, com componentes e soma',
 '<p>Cada vetor é definido por seu módulo, o ângulo θ no plano do chão e o ângulo φ de inclinação para cima. As setas são os vetores; as linhas tracejadas são as componentes (projeções nos eixos). Arraste para girar a cena.</p><div class="lab-slot" data-lab="vetores"></div>')+
sec('A matemática por trás',
 sub('1. Seno e cosseno no triângulo retângulo')+
 '<p>Num triângulo retângulo com ângulo θ, o cateto oposto, o cateto adjacente e a hipotenusa h definem:</p>'+
 eq('\\sin\\theta = \\dfrac{\\text{cateto oposto}}{h}, \\qquad \\cos\\theta = \\dfrac{\\text{cateto adjacente}}{h}')+
 '<p>Um vetor V de módulo |V| que faz ângulo θ com o eixo x é a hipotenusa. Suas componentes são os catetos. Logo, por definição do cosseno e do seno:</p>'+
 eq('V_x = |V|\\cos\\theta, \\qquad V_y = |V|\\sin\\theta')+
 sub('2. Módulo pelo teorema de Pitágoras')+
 eq('|V|^2 = V_x^2 + V_y^2 \\quad\\Rightarrow\\quad |V| = \\sqrt{V_x^2 + V_y^2}')+
 '<p>Essa é a mesma relação de Pitágoras: os catetos são as componentes, a hipotenusa é o módulo. Em 3D, somamos mais um termo: |V|² = V_x² + V_y² + V_z².</p>'+
 sub('3. Soma de vetores, componente a componente')+
 '<p>Somar vetores é somar cada componente separadamente. Se A = (Aₓ, Aᵧ) e B = (Bₓ, Bᵧ), então:</p>'+
 eq('\\vec{S} = \\vec{A} + \\vec{B} = (A_x + B_x,\\ A_y + B_y)')+
 '<p>Por isso |A + B| geralmente <b>não</b> é |A| + |B|. A soma depende das direções.</p>'+
 sub('4. Produto escalar, derivado da lei dos cossenos')+
 '<p>Considere o triângulo formado por A, B e A − B. A lei dos cossenos dá:</p>'+
 eq('|\\vec{A}-\\vec{B}|^2 = |\\vec{A}|^2 + |\\vec{B}|^2 - 2\\,|\\vec{A}|\\,|\\vec{B}|\\cos\\theta')+
 '<p>Desenvolva o lado esquerdo usando componentes: |A − B|² = |A|² + |B|² − 2(AₓBₓ + AᵧBᵧ + A_zB_z). Comparando as duas expressões:</p>'+
 eq('\\vec{A}\\cdot\\vec{B} = |\\vec{A}|\\,|\\vec{B}|\\cos\\theta = A_xB_x + A_yB_y + A_zB_z')+
 '<p>O produto escalar mede quanto de um vetor está na direção do outro. Ele é zero quando os vetores são perpendiculares (cos 90° = 0).</p>'+
 sub('5. Significado físico')+
 '<p>Trabalho é a força na direção do deslocamento: W = F·d·cosθ, que é um produto escalar. Já a componente de uma força ao longo de um plano inclinado é F·cosθ, por exatamente a mesma razão.</p>')+
sec('Exemplos resolvidos',
 ex(1,'Uma força de 10 N faz 30° com a horizontal. Quais são as componentes horizontal e vertical?',['Fₓ = 10 · cos 30° = 10 · 0,866 = <b>8,66 N</b>.','F_y = 10 · sen 30° = 10 · 0,5 = <b>5,0 N</b>.','Conferência: √(8,66² + 5²) = √(75 + 25) = 10 N, o módulo original.','Interpretação: 8,66 N movem a caixa; 5 N apenas levantam.'])+
 ex(2,'A = (3, 4) e B = (−1, 2). Calcule A + B, |A + B| e o ângulo entre A e B.',['A + B = (3 − 1, 4 + 2) = (2, 6).','|A + B| = √(4 + 36) = √40 ≈ 6,32.','A · B = 3·(−1) + 4·2 = 5. |A| = 5, |B| = √5 ≈ 2,24.','cos θ = 5/(5 · 2,24) = 0,447, logo θ ≈ 63,4°.','Interpretação: os vetores fazem um ângulo agudo e se reforçam parcialmente.']))+
sec('Erros conceituais comuns',erros([
 ['Usar cos para o cateto oposto.','Cosseno usa o cateto adjacente, seno usa o oposto. Olhe sempre para o ângulo que você usou.'],
 ['|A + B| = |A| + |B|.','Só vale quando os vetores têm a mesma direção e sentido. Em geral é menor ou igual.'],
 ['A calculadora em graus e radianos é indiferente.','Muda tudo. Confira se o modo está em graus quando o enunciado usa graus, e vice-versa.'],
 ['Um produto escalar dá um vetor.','Dá um número (escalar). O produto vetorial é outra operação, que veremos depois.']]))+
sec('Exercícios',
 exe(1,'Um vetor de módulo 20 faz 60° com o eixo x. Calcule suas componentes.','<p>Vₓ = 20 cos 60° = 10; V_y = 20 sen 60° = 20 · 0,866 ≈ 17,3.</p>')+
 exe(2,'Calcule o produto escalar de A = (2, 0, 1) e B = (1, 3, −1), e diga se são perpendiculares.','<p>A · B = 2·1 + 0·3 + 1·(−1) = 1. Como não é zero, não são perpendiculares.</p>')+
 exe(3,'Um bloco é puxado por uma força de 50 N a 37° acima da horizontal, deslocando-se 4 m para a direita. Qual o trabalho realizado pela força? (cos 37° ≈ 0,8)','<p>W = F·d·cosθ = 50 · 4 · 0,8 = <b>160 J</b>. Só a componente horizontal faz trabalho.</p>')+
 exe(4,'Encontre o módulo de A = (3, −4, 12).','<p>|A| = √(9 + 16 + 144) = √169 = <b>13</b>.</p>'))+
sec('Resumo',resumo([
 'Componentes: Vₓ = |V| cos θ e V_y = |V| sen θ.',
 'Módulo: |V|² = Vₓ² + V_y² (+ V_z² em 3D).',
 'Soma: componente a componente; |A + B| não é, em geral, |A| + |B|.',
 'Produto escalar: A·B = |A||B| cos θ = AₓBₓ + AᵧBᵧ + A_zB_z.']))+
'<p class="ponte"><b>Fim da aula 3 da Fase 1.</b> A próxima aula é a derivada: como medir a taxa de variação num instante.</p>'
},

{id:'1-4',n:'Derivada: taxa de variação',
 resumo:'Velocidade num instante, limite, derivada de potências e a ligação v = ds/dt e a = dv/dt.',
 mapa:'Fase 1 · Ferramentas matemáticas · aula 4 de 5. A derivada é a ferramenta da velocidade e da aceleração instantâneas.',
 ponte:{id:'1-5',n:'Integral: área e deslocamento'},
 html:
sec('Pergunta central','<p>A velocidade é “espaço dividido por tempo”. Mas e a velocidade <b>num único instante</b>, quando o intervalo de tempo é zero? Dividir por zero não faz sentido. Como resolver isso?</p>')+
sec('Intuição primeiro','<p>O velocímetro do carro mostra a velocidade agora, não a média da viagem. Para chegar lá, olhamos intervalos de tempo cada vez menores. Entre dois pontos de uma curva, a reta que os liga é uma <b>secante</b>. Quanto mais próximos os pontos, mais a secante se parece com a reta que toca a curva num único ponto: a <b>tangente</b>. A inclinação da tangente é a derivada.</p>')+
sec('Laboratório: secante que vira tangente','<p>Escolha o ponto x₀ e o intervalo h. A reta azul é a secante entre x₀ e x₀ + h; a laranja é a tangente exata. Diminua h e veja a secante colar na tangente.</p><div class="lab-slot" data-lab="tangente"></div>')+
sec('A matemática por trás',
 sub('1. Taxa média')+
 eq('m_{\\text{média}} = \\dfrac{f(x_0+h)-f(x_0)}{h}')+
 '<p>Essa é a inclinação da secante. Ela depende de h: é uma média sobre o intervalo.</p>'+
 sub('2. Limite: a derivada')+
 eq('f\'(x_0) = \\lim_{h\\to 0}\\dfrac{f(x_0+h)-f(x_0)}{h}')+
 '<p>O limite diz o que a fração tende a ser quando h se aproxima de zero, sem nunca ser zero. Assim obtemos a inclinação exata da tangente, sem dividir por zero.</p>'+
 sub('3. Derivada de x²')+
 '<p>Expandindo (x + h)² e subtraindo x²:</p>'+
 eq('(x+h)^2 - x^2 = 2xh + h^2')+
 '<p>Dividindo por h, sobra 2x + h. Quando h → 0, o termo h desaparece:</p>'+
 eq('\\dfrac{d}{dx}x^2 = 2x')+
 sub('4. Derivada de x³ e a regra geral')+
 eq('(x+h)^3 - x^3 = 3x^2h + 3xh^2 + h^3 \\quad\\Rightarrow\\quad \\dfrac{(x+h)^3-x^3}{h} = 3x^2 + 3xh + h^2 \\xrightarrow[h\\to 0]{} 3x^2')+
 '<p>O padrão se repete: <b>d/dx (xⁿ) = n·xⁿ⁻¹</b>. O termo n vem do binômio de Newton: o número de maneiras de escolher um h entre n fatores, que é n.</p>'+
 sub('5. Linearidade')+
 eq('\\dfrac{d}{dx}\\big[k\\,f(x) + g(x)\\big] = k\\,f\'(x) + g\'(x)')+
 '<p>Constantes saem da derivada, e a derivada de uma soma é a soma das derivadas. A derivada de uma constante é zero, porque a função não muda.</p>'+
 sub('6. Significado físico: v = ds/dt e a = dv/dt')+
 '<p>Para o MRUV, s = s₀ + v₀t + ½at². Calculando a derivada da parte quadrática com a mesma técnica:</p>'+
 eq('\\dfrac{\\tfrac12[(t+h)^2 - t^2]}{h} = \\dfrac{\\tfrac12(2th + h^2)}{h} = t + \\dfrac h2 \\xrightarrow[h\\to 0]{} t')+
 '<p>Logo ds/dt = v₀ + at, que é a velocidade do MRUV. Derivando de novo, dv/dt = a. A velocidade é a derivada da posição, e a aceleração é a derivada da velocidade.</p>'+
 sub('7. Máximos e mínimos')+
 '<p>Num ponto de máximo ou mínimo a tangente é horizontal, então f′(x) = 0. Esse é um <b>candidato</b>: a segunda derivada (f″) diz se é máximo (f″ < 0) ou mínimo (f″ > 0). Isso permite achar a altura máxima de um projétil sem a fórmula pronta.</p>')+
sec('Exemplos resolvidos',
 ex(1,'Um objeto tem posição s(t) = 5t² + 3t (m). Qual a velocidade e a aceleração em t = 2 s?',['v(t) = ds/dt = 10t + 3.','v(2) = 20 + 3 = <b>23 m/s</b>.','a = dv/dt = 10, constante: <b>10 m/s²</b> em todo instante.','Interpretação: o objeto acelera uniformemente; por isso o valor é o mesmo em qualquer t.'])+
 ex(2,'No exemplo da aula 1.2, h(t) = 1 + 10t − 5t² (m). Quando a altura é máxima?',['h′(t) = 10 − 10t.','Fazendo h′ = 0: t = 1 s.','h″ = −10 < 0, então é máximo.','h(1) = 1 + 10 − 5 = <b>6 m</b>. Confere com o vértice da aula 1.2.'])+
 ex(3,'(Desafio) f(x) = 0,25x³ − x. Qual a inclinação e a equação da tangente em x = 2?',['f′(x) = 0,75x² − 1. Em x = 2: f′(2) = 3 − 1 = <b>2</b>.','f(2) = 2 − 2 = 0, então o ponto é (2, 0).','Tangente: y − 0 = 2(x − 2), ou seja <b>y = 2x − 4</b>.','Interpretação: a tangente é a melhor reta linear que aproxima a curva perto de x = 2.']))+
sec('Erros conceituais comuns',erros([
 ['A derivada é a taxa média de variação.','A taxa média é Δf/Δx, sobre um intervalo. A derivada é o limite dessa razão, para um instante.'],
 ['A derivada de x² é x.','É 2x. Confundir a potência com a derivada é o erro mais comum; lembre que n diminui 1 no expoente.'],
 ['Se f′(x) = 0, então há máximo ou mínimo.','Pode ser ponto de inflexão (como x³ em x = 0). Use f″ para decidir.'],
 ['h → 0 significa que h é zero.','h se aproxima de zero, mas o quociente nunca divide por zero. Essa é a ideia do limite.']]))+
sec('Exercícios',
 exe(1,'Derive f(x) = 3x⁴ − 2x.','<p>f′(x) = 12x³ − 2.</p>')+
 exe(2,'Um objeto tem s(t) = t³ (m). Calcule v e a em t = 1 s.','<p>v = 3t² → v(1) = 3 m/s. a = 6t → a(1) = 6 m/s².</p>')+
 exe(3,'Encontre o máximo de y = 8x − x².','<p>y′ = 8 − 2x = 0 ⟹ x = 4. y″ = −2 < 0, então é máximo. y(4) = 32 − 16 = <b>16</b>.</p>')+
 exe(4,'Qual a equação da reta tangente a y = x² no ponto x = 3?','<p>Inclinação y′ = 2x = 6 em x = 3; y(3) = 9. Tangente: y − 9 = 6(x − 3), ou <b>y = 6x − 9</b>.</p>'))+
sec('Resumo',resumo([
 'Taxa média: Δf/Δx. Derivada: limite de Δf/Δx quando Δx → 0.',
 'd/dx (xⁿ) = n·xⁿ⁻¹; a derivada de uma soma é a soma das derivadas.',
 'v = ds/dt e a = dv/dt: é isso que a cinemática usa.',
 'Máximo ou mínimo: f′ = 0, e f″ diz qual dos dois.']))+
'<p class="ponte"><b>Ponte para a próxima aula:</b> a derivada vai de posição para velocidade. A integral faz o caminho inverso: da velocidade para o deslocamento.</p>'
},

{id:'1-5',n:'Integral: área e deslocamento',
 resumo:'Somar pequenas contribuições: integral como área sob a curva, deslocamento e o teorema fundamental.',
 mapa:'Fase 1 · Ferramentas matemáticas · aula 5 de 5. A integral é a soma contínua, e a ferramenta do deslocamento quando a velocidade muda.',
 ponte:{id:'1-6',n:'Equações diferenciais simples'},
 html:
sec('Pergunta central','<p>Se a velocidade muda o tempo todo, como saber quanto o objeto andou? Multiplicar “velocidade × tempo” só funciona se a velocidade for constante.</p>')+
sec('Intuição primeiro','<p>Divida o tempo em pedaços pequenos. Em cada pedaço, a velocidade quase não muda, então a distância nele é aproximadamente v × Δt. Some todos os pedaços. Quanto menores os pedaços, melhor a soma. No limite, a soma vira uma <b>integral</b>. Geometricamente, é a área entre o gráfico v × t e o eixo do tempo.</p>')+
sec('Laboratório: soma de retângulos','<p>A curva é v(t) = 4t − t² (m/s), de 0 a 4 s. Aumente o número de retângulos n. A soma se aproxima da área exata, que é o deslocamento. Compare os métodos esquerda e ponto médio.</p><div class="lab-slot" data-lab="integral"></div>')+
sec('A matemática por trás',
 sub('1. Soma de Riemann')+
 '<p>Divida [a, b] em n intervalos de largura Δt = (b − a)/n, com pontos tᵢ = a + iΔt. A soma</p>'+
 eq('S_n = \\sum_{i=1}^{n} f(t_i)\\,\\Delta t')+
 '<p>aproxima a área sob f. A integral é o limite dessa soma quando n → ∞:</p>'+
 eq('\\int_a^b f(t)\\,dt = \\lim_{n\\to\\infty} \\sum_{i=1}^{n} f(t_i)\\,\\Delta t')+
 sub('2. Caso constante')+
 '<p>Se v é constante, cada retângulo tem altura v₀ e a soma é v₀·n·(T/n) = v₀T. Ou seja, a área é o retângulo, e o deslocamento é v × t.</p>'+
 sub('3. Derivação para o MRUV (velocidade que cresce)')+
 '<p>Tome o intervalo de 0 a T, com v(t) = v₀ + a·t (aqui a é a aceleração). Usando o ponto final de cada subintervalo, tᵢ = iT/n:</p>'+
 eq('S_n = \\sum_{i=1}^{n}\\Big(v_0 + a\\,\\tfrac{iT}{n}\\Big)\\tfrac{T}{n} = v_0 T + \\dfrac{aT^2}{n^2}\\sum_{i=1}^{n} i')+
 '<p>Usando a soma dos n primeiros inteiros, Σi = n(n+1)/2:</p>'+
 eq('S_n = v_0 T + \\dfrac{aT^2}{n^2}\\cdot\\dfrac{n(n+1)}{2} = v_0 T + \\dfrac{aT^2}{2}\\cdot\\dfrac{n+1}{n}')+
 '<p>Quando n → ∞, (n + 1)/n → 1. O resultado é <b>Δs = v₀T + ½aT²</b>, a mesma função horária do MRUV.</p>'+
 sub('4. Teorema fundamental do cálculo')+
 '<p>Seja F(t) a área acumulada de 0 até t. Aumentar t em Δt acrescenta uma faixa de área ≈ f(t)Δt, então F′(t) = f(t). Logo, se G é qualquer função com G′ = f, a área entre a e b é:</p>'+
 eq('\\int_a^b f(t)\\,dt = G(b) - G(a)')+
 '<p>Confira: se v = at, então G = at²/2 e G(T) − G(0) = aT²/2, o mesmo resultado do item 3.</p>'+
 sub('5. Significado físico')+
 eq('\\Delta s = \\int_{t_0}^{t_1} v(t)\\,dt \\qquad\\text{e}\\qquad \\bar v = \\dfrac{1}{t_1 - t_0}\\int_{t_0}^{t_1} v(t)\\,dt')+
 '<p>A integral de v dá o <b>deslocamento</b>, com sinal: área acima do eixo conta positivo; abaixo, negativo. A distância percorrida usa |v|.</p>')+
sec('Exemplos resolvidos',
 ex(1,'Calcule o deslocamento de v(t) = 4t − t² (m/s) entre 0 e 4 s.',['∫₀⁴ (4t − t²) dt = [2t² − t³/3]₀⁴.','= (2·16 − 64/3) − 0 = 32 − 21,33 = <b>10,67 m</b>.','Interpretação: 10,67 m é a área sob a curva. O simulador da aula confere essa área com retângulos.'])+
 ex(2,'Um carro tem v₀ = 5 m/s e a = 2 m/s². Qual o deslocamento em T = 3 s?',['Δs = v₀T + ½aT² = 5·3 + ½·2·9 = 15 + 9 = <b>24 m</b>.','Confere pela área: trapézio de bases v(0) = 5 e v(3) = 11, altura 3: (5 + 11)/2 · 3 = 24 m.'])+
 ex(3,'(Desafio) v(t) = 3 − t (m/s) entre 0 e 6 s. Qual o deslocamento e qual a distância percorrida?',['Deslocamento: ∫₀⁶ (3 − t) dt = [3t − t²/2]₀⁶ = 18 − 18 = <b>0 m</b>.','Distância: a velocidade muda de sinal em t = 3 s. ∫₀³ (3 − t) dt = 4,5 m; ∫₃⁶ |3 − t| dt = 4,5 m.','Distância total: <b>9 m</b>. O objeto foi e voltou, por isso o deslocamento é zero.']))+
sec('Erros conceituais comuns',erros([
 ['Deslocamento é sempre a área sob a curva.','Área abaixo do eixo conta negativo no deslocamento. Para a distância, some as áreas em módulo.'],
 ['A integral é só geometria.','É uma soma de contribuições. A área é a interpretação geométrica dessa soma.'],
 ['Integral de t² é 2t.','Isso é a derivada. A integral de tⁿ é tⁿ⁺¹/(n + 1), mais uma constante na integral indefinida.'],
 ['Esquecer as unidades.','∫ v dt tem unidade (m/s)·s = m. Se a unidade final não é de deslocamento, há erro.']]))+
sec('Exercícios',
 exe(1,'Calcule ∫₀² 3 dt.','<p>É a área de um retângulo de base 2 e altura 3: <b>6</b>.</p>')+
 exe(2,'Calcule ∫₀³ 2t dt.','<p>[t²]₀³ = 9 − 0 = <b>9</b>.</p>')+
 exe(3,'Para v(t) = 6 − 2t (m/s) entre 0 e 5 s, calcule o deslocamento e a distância percorrida.','<p>Deslocamento: [6t − t²]₀⁵ = 30 − 25 = <b>5 m</b>. A velocidade zera em t = 3 s. Distância: no trecho de 0 a 3 s a velocidade é positiva, e ∫₀³ (6 − 2t) dt = 9 m. No trecho de 3 a 5 s ela é negativa: ∫₃⁵ (6 − 2t) dt = −4, então a distância nesse trecho é |−4| = 4 m. Total: <b>13 m</b>.</p>')+
 exe(4,'Com os resultados do exercício 3, qual a velocidade média entre 0 e 5 s?','<p>v̄ = Δs/T = 5/5 = <b>1 m/s</b>. Note que a velocidade média não é a média da distância.</p>'))+
sec('Resumo',resumo([
 'Integral: limite da soma de f(tᵢ)Δt. Interpretação: área sob o gráfico.',
 'Δs = ∫v dt, com sinal. Distância = ∫|v| dt.',
 'Teorema fundamental: ∫ₐᵇ f = G(b) − G(a), com G′ = f.',
 'Com v = v₀ + at, a integral dá Δs = v₀T + ½aT².']))+
'<p class="ponte"><b>Fim da aula 5 da Fase 1.</b> Derivada e integral são as duas ferramentas centrais do cálculo. A próxima aula é a 1.6, sobre equações diferenciais simples.</p>'
},

{id:'1-6',n:'Equações diferenciais simples',
 resumo:'Uma lei que diz como a grandeza muda: dv/dt = g − bv, resolvida por separação de variáveis. Velocidade limite e queda com resistência do ar.',
 mapa:'Fase 1 · Ferramentas matemáticas · aula 6 de 7. Muitas leis da física são taxas: a equação diferencial é a forma de escrevê-las.',
 ponte:null,
 html:
sec('Pergunta central','<p>Uma pedra solta do alto de um prédio acelera. Mas com a resistência do ar, a aceleração diminui conforme a velocidade cresce. A velocidade não segue uma fórmula pronta: ela é definida pela <b>regra de como muda</b>. Como achar a função que obedece a essa regra?</p>')+
sec('Intuição primeiro','<p>Pense numa banheira com um ralo. A água entra a uma vazão constante e sai pelo ralo a uma vazão proporcional ao nível. Quanto mais cheia, mais rápido ela sai. O nível sobe depressa no começo e depois estabiliza, quando a entrada e a saída se igualam. A equação diz “a taxa de variação depende do estado atual”; resolvê-la é descobrir o caminho inteiro.</p><p>Na queda, a gravidade empurra para baixo com força constante g. A resistência do ar, proporcional a v, empurra para cima. Enquanto a resistência é pequena, a pedra acelera quase como se não houvesse ar. Quando as duas forças se igualam, a aceleração zera e a velocidade estabiliza: é a <b>velocidade limite</b>.</p>')+
sec('Laboratório: queda com resistência do ar','<p>Escolha g e b (o coeficiente de arrasto). A curva azul é a solução exata. Os pontos amarelos são uma simulação numérica passo a passo, que você controla com o passo Δt. A linha tracejada é a velocidade limite.</p><div class="lab-slot" data-lab="edo"></div>')+
sec('A matemática por trás',
 sub('1. O que é uma equação diferencial')+
 '<p>Uma equação que relaciona uma função com sua derivada é uma equação diferencial. A solução não é um número, é uma função. Para a queda com resistência do ar, a segunda lei de Newton dá:</p>'+
 eq('m\\dfrac{dv}{dt} = mg - bv \\quad\\Rightarrow\\quad \\dfrac{dv}{dt} = g - kv, \\qquad k = \\dfrac{b}{m}')+
 '<p>Considere k e g como constantes. A equação diz: a aceleração é g menos uma parcela proporcional à velocidade.</p>'+
 sub('2. Caso mais simples: decaimento exponencial')+
 '<p>Com g = 0, temos dv/dt = −kv. Separando as variáveis (v de um lado, t do outro):</p>'+
 eq('\\dfrac{dv}{v} = -k\\,dt \\quad\\Rightarrow\\quad \\ln|v| = -kt + C')+
 '<p>Tomando a exponencial dos dois lados, v(t) = v₀e^(−kt), com v₀ = e^C. Verificação por derivação: d/dt e^(−kt) = −k e^(−kt), então dv/dt = −kv. Ao contrário de um movimento linear, o valor cai pela mesma fração a cada intervalo. Esse é o decaimento de uma substância radioativa ou a descarga de um capacitor.</p>'+
 sub('3. Queda com resistência do ar: separação de variáveis')+
 '<p>Com dv/dt = g − kv e v(0) = 0. Reescrevendo:</p>'+
 eq('\\dfrac{dv}{g - kv} = dt')+
 '<p>Integrando os dois lados (a integral de 1/(g − kv) em v é −(1/k) ln|g − kv|):</p>'+
 eq('-\\dfrac{1}{k}\\ln(g - kv) = t + C')+
 '<p>Isolando v e usando v(0) = 0 para achar C:</p>'+
 eq('v(t) = \\dfrac{g}{k}\\left(1 - e^{-kt}\\right)')+
 sub('4. Verificação')+
 '<p>Derivando: dv/dt = (g/k)·k·e^(−kt) = g·e^(−kt). E g − kv = g − g(1 − e^(−kt)) = g·e^(−kt). As duas expressões coincidem, então a solução está certa.</p>'+
 sub('5. Velocidade limite e tempo característico')+
 eq('v_{\\text{lim}} = \\lim_{t\\to\\infty} v(t) = \\dfrac{g}{k}, \\qquad \\tau = \\dfrac{1}{k}')+
 '<p>A velocidade limite é atingida quando a resistência iguala o peso. O tempo característico τ mede a escala: em t = τ, a velocidade já está a 63% do limite; em t = 5τ, está a mais de 99%.</p>'+
 sub('6. Resolver numericamente: método de Euler')+
 '<p>Quando não há solução fechada, avançamos em passos pequenos Δt usando a própria equação para estimar a variação:</p>'+
 eq('v_{n+1} = v_n + (g - k v_n)\\,\\Delta t')+
 '<p>Isso é a definição de derivada aplicada em tempo discreto. Quanto menor Δt, mais perto da solução exata. Esse é o método que simuladores de física usam, e o laboratório acima mostra essa aproximação.</p>')+
sec('Exemplos resolvidos',
 ex(1,'Uma substância radioativa obedece a dN/dt = −kN, com k = 0,1 s⁻¹ e N₀ = 1000 átomos. Quantos restam em t = 10 s?',['N(t) = N₀e^(−kt) = 1000·e^(−1) = 1000 · 0,368.','N(10) ≈ <b>368 átomos</b>.','Interpretação: em 10 s, restou cerca de 37% do valor inicial.'])+
 ex(2,'Queda de uma gota com g = 9,8 m/s² e k = 2 s⁻¹. Qual a velocidade limite, e qual a velocidade em t = 1 s?',['v_lim = g/k = 9,8/2 = <b>4,9 m/s</b>.','v(1) = 4,9(1 − e^(−2)) = 4,9 · (1 − 0,135) = 4,9 · 0,865 ≈ <b>4,24 m/s</b>.','Interpretação: a gota ainda não chegou ao limite, mas está perto. Em t = 2 s, já estaria a 98% dele.']))+
sec('Erros conceituais comuns',erros([
 ['A solução de dv/dt = g − kv é v = gt.','Isso ignora a resistência. A aceleração muda com v; por isso a solução não é linear em t.'],
 ['Uma constante de integração pode ter qualquer valor.','A constante é fixada pela condição inicial, como v(0) = 0. Sem ela, há infinitas soluções.'],
 ['A velocidade limite depende da massa.','Em k = b/m, a massa aparece. Mas v_lim = g/k = mg/b: mais massa, maior limite. A massa importa para o limite, mas não é o tempo característico, que é m/b.'],
 ['O método de Euler é exato.','É uma aproximação. O erro cai com Δt, mas não some enquanto Δt for finito.']]))+
sec('Exercícios',
 exe(1,'Resolva dv/dt = −2v com v(0) = 6 m/s.','<p>v(t) = 6e^(−2t). Verificação: dv/dt = −12e^(−2t) = −2·(6e^(−2t)).</p>')+
 exe(2,'Para dv/dt = 10 − 2v com v(0) = 0, qual a velocidade limite e o tempo característico?','<p>v_lim = 10/2 = 5 m/s; τ = 1/2 = 0,5 s. Solução: v(t) = 5(1 − e^(−2t)).</p>')+
 exe(3,'No exercício 2, em que instante a velocidade atinge 90% do limite?','<p>0,9 · 5 = 5(1 − e^(−2t)) ⟹ e^(−2t) = 0,1 ⟹ t = ln(10)/2 ≈ <b>1,15 s</b>.</p>')+
 exe(4,'Mostre que v(t) = (g/k)(1 − e^(−kt)) satisfaz v(0) = 0.','<p>v(0) = (g/k)(1 − e⁰) = (g/k)(1 − 1) = 0.</p>'))+
sec('Resumo',resumo([
 'Equação diferencial: uma regra para a derivada de uma função.',
 'dv/dt = −kv ⟹ v = v₀e^(−kt): decaimento exponencial.',
 'dv/dt = g − kv ⟹ v = (g/k)(1 − e^(−kt)): velocidade limite g/k e tempo característico 1/k.',
 'Sem solução fechada: Euler, avançando Δt por passo.']))+
'<p class="ponte"><b>Ponte para a próxima aula:</b> equações resolvidas com exponenciais. Em seguida, números complexos, que descrevem oscilações e ondas com a mesma facilidade.</p>'
}
];

/* ---------- laboratórios 2D das aulas ---------- */
const sup=n=>String(n).split('').map(c=>({'-':'⁻','0':'⁰','1':'¹','2':'²','3':'³','4':'⁴','5':'⁵','6':'⁶','7':'⁷','8':'⁸','9':'⁹'})[c]).join('');
const pt=(v,d=2)=>Number.isFinite(v)?v.toLocaleString('pt-BR',{maximumFractionDigits:d,minimumFractionDigits:0}):'—';

const ESCADA=[[-10,'diâmetro de um átomo'],[-7,'vírus típico'],[-5,'célula humana'],[-3,'grão de areia'],[0,'pessoa adulta'],[2,'estádio de futebol'],[4,'cidade pequena'],[7,'raio da Terra'],[9,'raio do Sol'],[11,'distância Terra–Sol'],[16,'estrela mais próxima (aprox.)'],[21,'Via Láctea'],[26,'Universo observável']];
function labEscada(el){
  el.innerHTML=`<div class="lab2"><div class="lab2-ctl"><label>Potência de 10 (metros): <output data-o="n"></output><input type="range" min="-10" max="26" step="1" value="0"></label></div>
  <p class="lab2-big" data-o="txt"></p><div class="lab2-scale"><span class="lab2-mark"></span></div>
  <div class="lab2-mini"><span>10⁻¹⁰ m</span><span>10⁰ m</span><span>10²⁶ m</span></div>
  <p class="lab2-note">Cada passo do controle multiplica o tamanho por 10. Por isso a escala é logarítmica: o Universo observável é 10³⁶ vezes maior que um átomo.</p></div>`;
  const inp=el.querySelector('input'),out=el.querySelector('[data-o="n"]'),txt=el.querySelector('[data-o="txt"]'),mark=el.querySelector('.lab2-mark');
  const upd=()=>{const n=+inp.value;out.innerHTML='10'+sup(n)+' m';
    let best=ESCADA[0];for(const e of ESCADA)if(Math.abs(e[0]-n)<Math.abs(best[0]-n))best=e;
    txt.innerHTML=`Mais próximo: <b>${best[1]}</b> (≈ 10${sup(best[0])} m)`;
    mark.style.left=((n+10)/36*100)+'%';};
  inp.addEventListener('input',upd);upd();
}

function labQuad(el){
  el.innerHTML=`<div class="lab2"><div class="lab2-grid">
   <label>a <output data-o="a"></output><input type="range" data-p="a" min="-3" max="3" step="0.1" value="1"></label>
   <label>b <output data-o="b"></output><input type="range" data-p="b" min="-10" max="10" step="0.5" value="-4"></label>
   <label>c <output data-o="c"></output><input type="range" data-p="c" min="-10" max="10" step="0.5" value="3"></label></div>
   <canvas class="lab2-cv" aria-label="Gráfico da parábola"></canvas>
   <p class="lab2-out" data-r="info"></p>
   <p class="lab2-note">Gráfico no intervalo x ∈ [−10, 10] e y ∈ [−10, 10]. Vértice, raízes e Δ se atualizam ao vivo.</p></div>`;
  const P={a:1,b:-4,c:3},cv=el.querySelector('canvas'),g=cv.getContext('2d'),info=el.querySelector('[data-r="info"]');
  const draw=()=>{
    const d=Math.min(devicePixelRatio||1,2),W=cv.clientWidth,H=Math.max(240,Math.round(W*0.6));
    if(cv.width!==Math.round(W*d)||cv.height!==Math.round(H*d)){cv.width=Math.round(W*d);cv.height=Math.round(H*d);cv.style.height=H+'px'}
    g.setTransform(d,0,0,d,0,0);g.clearRect(0,0,W,H);
    const X=x=>(x+10)/20*W,Y=y=>H-(y+10)/20*H;
    g.strokeStyle='#2a3445';g.lineWidth=1;
    for(let k=-10;k<=10;k+=2){g.beginPath();g.moveTo(X(k),0);g.lineTo(X(k),H);g.stroke();g.beginPath();g.moveTo(0,Y(k));g.lineTo(W,Y(k));g.stroke();}
    g.strokeStyle='#8a96ab';g.lineWidth=1.5;g.beginPath();g.moveTo(0,Y(0));g.lineTo(W,Y(0));g.moveTo(X(0),0);g.lineTo(X(0),H);g.stroke();
    const {a,b,c}=P;
    if(Math.abs(a)>1e-9){
      g.strokeStyle='#ff6a3d';g.lineWidth=2.5;g.beginPath();
      for(let i=0;i<=200;i++){const x=-10+20*i/200,y=a*x*x+b*x+c;if(Math.abs(y)>10.5){g.moveTo(X(x),Y(Math.sign(y)*10));continue}i?g.lineTo(X(x),Y(y)):g.moveTo(X(x),Y(y))}
      g.stroke();
    } else {g.strokeStyle='#ff6a3d';g.beginPath();g.moveTo(0,Y(b*-10+c));g.lineTo(W,Y(b*10+c));g.stroke();}
    const D=b*b-4*a*c;
    if(Math.abs(a)>1e-9){
      const xv=-b/(2*a),yv=-D/(4*a);
      g.fillStyle='#ffd34d';g.beginPath();g.arc(X(xv),Y(yv),5,0,Math.PI*2);g.fill();
      if(D>=0){const r1=(-b-Math.sqrt(D))/(2*a),r2=(-b+Math.sqrt(D))/(2*a);g.fillStyle='#4fa3ff';[r1,r2].forEach(r=>{if(Math.abs(r)<=10){g.beginPath();g.arc(X(r),Y(0),5,0,Math.PI*2);g.fill()}});}
      const raizes=D<0?'nenhuma raiz real':D===0?`raiz dupla x = ${pt(xv)}`:`raízes x₁ = ${pt((-b-Math.sqrt(D))/(2*a))} e x₂ = ${pt((-b+Math.sqrt(D))/(2*a))}`;
      info.innerHTML=`Δ = b² − 4ac = <b>${pt(D)}</b> → ${raizes}. Vértice em (${pt(xv)}, ${pt(yv)}).`;
    } else info.innerHTML=`a = 0: a função é afim, y = ${pt(b)}x + ${pt(c)}. Sem vértice de parábola.`;
  };
  el.querySelectorAll('input').forEach(inp=>{
    const k=inp.dataset.p;inp.value=P[k];el.querySelector(`[data-o="${k}"]`).textContent=P[k];
    inp.addEventListener('input',()=>{P[k]=+inp.value;el.querySelector(`[data-o="${k}"]`).textContent=pt(P[k],1);draw()});
  });
  draw();
  el.querySelectorAll('[data-o]').forEach(o=>o.textContent=pt(P[o.dataset.o],1));
}

/* ---------- laboratório: secante → tangente (aula 1.4) ---------- */
function labTangente(el){
  el.innerHTML=`<div class="lab2"><div class="lab2-grid">
   <label>x₀ <output data-o="x0"></output><input type="range" data-p="x0" min="-3" max="3" step="0.05" value="1"></label>
   <label>h (intervalo) <output data-o="h"></output><input type="range" data-p="h" min="0.02" max="2" step="0.01" value="1"></label></div>
   <canvas class="lab2-cv" aria-label="Secante e tangente à curva"></canvas>
   <p class="lab2-out" data-r="info"></p>
   <p class="lab2-note">Curva: f(x) = 0,25x³ − x. Derivada exata: f′(x) = 0,75x² − 1. A secante usa o intervalo [x₀, x₀ + h]; a tangente usa f′(x₀).</p></div>`;
  const P={x0:1,h:1},cv=el.querySelector('canvas'),g=cv.getContext('2d'),info=el.querySelector('[data-r="info"]');
  const f=x=>0.25*x*x*x-x, fp=x=>0.75*x*x-1;
  const draw=()=>{
    const d=Math.min(devicePixelRatio||1,2),W=cv.clientWidth,H=Math.max(260,Math.round(W*0.6));
    if(cv.width!==Math.round(W*d)||cv.height!==Math.round(H*d)){cv.width=Math.round(W*d);cv.height=Math.round(H*d);cv.style.height=H+'px'}
    g.setTransform(d,0,0,d,0,0);g.clearRect(0,0,W,H);
    const X=x=>(x+4)/8*W,Y=y=>H-(y+8)/16*H;
    g.strokeStyle='#2a3445';g.lineWidth=1;
    for(let k=-4;k<=4;k++){g.beginPath();g.moveTo(X(k),0);g.lineTo(X(k),H);g.stroke();}
    for(let k=-8;k<=8;k+=2){g.beginPath();g.moveTo(0,Y(k));g.lineTo(W,Y(k));g.stroke();}
    g.strokeStyle='#8a96ab';g.lineWidth=1.5;g.beginPath();g.moveTo(0,Y(0));g.lineTo(W,Y(0));g.moveTo(X(0),0);g.lineTo(X(0),H);g.stroke();
    g.strokeStyle='#e8eaee';g.lineWidth=2.5;g.beginPath();
    for(let i=0;i<=240;i++){const x=-4+8*i/240,y=f(x);if(y>8||y<-8){continue}i?g.lineTo(X(x),Y(y)):g.moveTo(X(x),Y(y))}
    g.stroke();
    const {x0,h}=P,x1=x0+h,y0=f(x0),y1=f(x1),sec=(y1-y0)/h,tan=fp(x0);
    const line=(m,col,w)=>{g.strokeStyle=col;g.lineWidth=w;g.beginPath();g.moveTo(0,Y(y0+m*(-4-x0)));g.lineTo(W,Y(y0+m*(4-x0)));g.stroke()};
    line(sec,'#4fa3ff',2);
    line(tan,'#ff6a3d',2.5);
    g.fillStyle='#4fa3ff';g.beginPath();g.arc(X(x1),Y(y1),5,0,Math.PI*2);g.fill();
    g.fillStyle='#ff6a3d';g.beginPath();g.arc(X(x0),Y(y0),5,0,Math.PI*2);g.fill();
    info.innerHTML=`Secante (média em [x₀, x₀+h]): <b>${pt(sec,3)}</b> · Tangente (derivada exata): <b>${pt(tan,3)}</b> · diferença: <b>${pt(Math.abs(sec-tan),3)}</b>. ${Math.abs(sec-tan)<0.01?'As duas praticamente coincidem.':'Diminua h e veja a secante se aproximar.'}`;
  };
  el.querySelectorAll('input').forEach(inp=>{
    const k=inp.dataset.p;inp.value=P[k];el.querySelector(`[data-o="${k}"]`).textContent=pt(P[k],2);
    inp.addEventListener('input',()=>{P[k]=+inp.value;el.querySelector(`[data-o="${k}"]`).textContent=pt(P[k],2);draw()});
  });
  draw();
}

/* ---------- laboratório: soma de Riemann (aula 1.5) ---------- */
function labIntegral(el){
  el.innerHTML=`<div class="lab2"><div class="lab2-grid">
   <label>número de retângulos n <output data-o="n"></output><input type="range" data-p="n" min="1" max="100" step="1" value="4"></label>
   <label>método <select data-p="m"><option value="esq">esquerda</option><option value="mid">ponto médio</option></select></label></div>
   <canvas class="lab2-cv" aria-label="Soma de retângulos sob a curva v(t)"></canvas>
   <p class="lab2-out" data-r="info"></p>
   <p class="lab2-note">Curva: v(t) = 4t − t² (m/s), de 0 a 4 s. A área é o deslocamento. Exata: ∫₀⁴ (4t − t²) dt = 32 − 64/3 = 10,67 m.</p></div>`;
  const cv=el.querySelector('canvas'),g=cv.getContext('2d'),info=el.querySelector('[data-r="info"]');
  const v=t=>4*t-t*t, EXACT=32-64/3;
  const P={n:4,m:'esq'};
  const draw=()=>{
    const d=Math.min(devicePixelRatio||1,2),W=cv.clientWidth,H=Math.max(260,Math.round(W*0.55));
    if(cv.width!==Math.round(W*d)||cv.height!==Math.round(H*d)){cv.width=Math.round(W*d);cv.height=Math.round(H*d);cv.style.height=H+'px'}
    g.setTransform(d,0,0,d,0,0);g.clearRect(0,0,W,H);
    const pad={l:36,r:10,t:10,b:24},ym=5.2;
    const X=t=>pad.l+(W-pad.l-pad.r)*t/4,Y=y=>H-pad.b-(H-pad.t-pad.b)*y/ym;
    const n=P.n,dt=4/n;let S=0;
    g.lineWidth=1;
    for(let i=0;i<n;i++){
      const a=i*dt,xm=P.m==='mid'?a+dt/2:a,hgt=v(xm);
      S+=hgt*dt;
      g.fillStyle='rgba(79,163,255,0.28)';g.strokeStyle='#4fa3ff';
      g.fillRect(X(a),Y(hgt),X(a+dt)-X(a),Y(0)-Y(hgt));
      g.strokeRect(X(a),Y(hgt),X(a+dt)-X(a),Y(0)-Y(hgt));
    }
    g.strokeStyle='#8a96ab';g.beginPath();g.moveTo(X(0),Y(0));g.lineTo(X(4),Y(0));g.stroke();
    g.fillStyle='#8a96ab';g.font='12px Inter, sans-serif';
    for(let t=0;t<=4;t++)g.fillText(t+' s',X(t)-8,H-6);
    for(let y=0;y<=5;y++)g.fillText(y,4,Y(y)+4);
    g.strokeStyle='#ff6a3d';g.lineWidth=2.5;g.beginPath();
    for(let i=0;i<=200;i++){const t=4*i/200;i?g.lineTo(X(t),Y(v(t))):g.moveTo(X(t),Y(v(t)))}
    g.stroke();
    const err=Math.abs(S-EXACT)/EXACT*100;
    info.innerHTML=`Soma com ${n} retângulos: <b>${pt(S,3)} m</b> · exata: <b>${pt(EXACT,3)} m</b> · erro: <b>${pt(err,2)}%</b>.`;
  };
  const sel=el.querySelector('select');
  el.querySelector('input').addEventListener('input',e=>{P.n=+e.target.value;el.querySelector('[data-o="n"]').textContent=P.n;draw()});
  el.querySelector('[data-o="n"]').textContent=P.n;
  sel.addEventListener('change',()=>{P.m=sel.value;draw()});
  draw();
}

/* ---------- laboratório: dv/dt = g − kv (aula 1.6) ---------- */
function labEDO(el){
  el.innerHTML=`<div class="lab2"><div class="lab2-grid">
   <label>g (m/s²) <output data-o="g"></output><input type="range" data-p="g" min="1" max="20" step="0.1" value="9.8"></label>
   <label>k (1/s) <output data-o="k"></output><input type="range" data-p="k" min="0.05" max="3" step="0.05" value="1"></label>
   <label>passo de Euler Δt (s) <output data-o="dt"></output><input type="range" data-p="dt" min="0.01" max="0.5" step="0.01" value="0.25"></label></div>
   <canvas class="lab2-cv" aria-label="Velocidade ao longo do tempo"></canvas>
   <p class="lab2-out" data-r="info"></p>
   <p class="lab2-note">Modelo: resistência proporcional a v. Solução exata (linha azul): v(t) = (g/k)(1 − e^(−kt)). Pontos amarelos: Euler, vₙ₊₁ = vₙ + (g − k·vₙ)Δt. Tracejado: velocidade limite g/k. Simplificações: queda vertical, massa constante, sem empuxo.</p></div>`;
  const P={g:9.8,k:1,dt:0.25},cv=el.querySelector('canvas'),g2=cv.getContext('2d'),info=el.querySelector('[data-r="info"]');
  const T=5;
  const draw=()=>{
    const d=Math.min(devicePixelRatio||1,2),W=cv.clientWidth,H=Math.max(260,Math.round(W*0.55));
    if(cv.width!==Math.round(W*d)||cv.height!==Math.round(H*d)){cv.width=Math.round(W*d);cv.height=Math.round(H*d);cv.style.height=H+'px'}
    g2.setTransform(d,0,0,d,0,0);g2.clearRect(0,0,W,H);
    const vl=P.g/P.k,ym=Math.max(vl*1.2,1),pad={l:44,r:12,t:12,b:26};
    const X=t=>pad.l+(W-pad.l-pad.r)*t/T,Y=v=>H-pad.b-(H-pad.t-pad.b)*v/ym;
    g2.strokeStyle='#2a3445';g2.lineWidth=1;g2.fillStyle='#8a96ab';g2.font='12px Inter, sans-serif';
    for(let i=0;i<=4;i++){const v=ym*i/4;g2.beginPath();g2.moveTo(pad.l,Y(v));g2.lineTo(W-pad.r,Y(v));g2.stroke();g2.fillText(pt(v,1),4,Y(v)+4);}
    for(let t=0;t<=T;t++)g2.fillText(t+' s',X(t)-8,H-6);
    g2.strokeStyle='#ffffff55';g2.setLineDash([6,5]);g2.beginPath();g2.moveTo(pad.l,Y(vl));g2.lineTo(W-pad.r,Y(vl));g2.stroke();g2.setLineDash([]);
    g2.strokeStyle='#4fa3ff';g2.lineWidth=2.5;g2.beginPath();
    for(let i=0;i<=300;i++){const t=T*i/300,v=P.g/P.k*(1-Math.exp(-P.k*t));i?g2.lineTo(X(t),Y(v)):g2.moveTo(X(t),Y(v))}
    g2.stroke();
    let v=0,t=0,err=0;const steps=Math.max(1,Math.round(T/P.dt));
    g2.fillStyle='#ffd34d';
    const N=Math.ceil(T/P.dt);
    for(let i=0;i<=N;i++){
      t=i*P.dt;if(t>T)break;
      const ex=vl*(1-Math.exp(-P.k*t));err=Math.max(err,Math.abs(v-ex));
      g2.beginPath();g2.arc(X(t),Y(v),3.5,0,Math.PI*2);g2.fill();
      v=v+(P.g-P.k*v)*P.dt;
    }
    const vEx=vl*(1-Math.exp(-P.k*T));
    info.innerHTML=`Velocidade limite g/k = <b>${pt(vl)} m/s</b> · v(5 s) exata = <b>${pt(vEx)} m/s</b> · tempo característico τ = 1/k = <b>${pt(1/P.k)} s</b>. Maior erro do Euler no gráfico: <b>${pt(err)} m/s</b>.`;
  };
  el.querySelectorAll('input').forEach(inp=>{
    const k=inp.dataset.p;inp.value=P[k];const o=el.querySelector(`[data-o="${k}"]`);o.textContent=pt(P[k],2);
    inp.addEventListener('input',()=>{P[k]=+inp.value;o.textContent=pt(P[k],2);draw()});
  });
  draw();
}

window.AULAS=AULAS;
window.AULA_LABS={escada:labEscada,quad:labQuad,tangente:labTangente,integral:labIntegral,edo:labEDO};
})();
