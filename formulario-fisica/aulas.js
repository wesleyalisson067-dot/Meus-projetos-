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
 ['O coeficiente a é sempre a inclinação da parábola.','Na quadrática, a controla a abertura e a concavidade. A inclinação varia ponto a ponto; é a derivada, que veremos na Fase 1 mais adiante.'],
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
 ponte:null,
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
'<p class="ponte"><b>Fim da aula 3 da Fase 1.</b> Próximas aulas da fase: derivada (taxa de variação) e integral (área sob a curva). Elas serão a base da cinemática completa.</p>'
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

window.AULAS=AULAS;
window.AULA_LABS={escada:labEscada,quad:labQuad};
})();
