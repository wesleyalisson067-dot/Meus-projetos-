/* Mapa completo do curso. A posição define a numeração: módulo 0, aula 1 = #m0-a1. */
Curso.mapa = [
  { curto: 'Matemática', nome: 'Ferramentas matemáticas', meta: 'A linguagem inteira da Física, cada ferramenta com o problema que ela resolve.', aulas: [
    'Números e a reta: as quatro operações', 'Frações, decimais e porcentagem', 'Potências, raízes e notação científica', 'Razão, proporção e grandezas proporcionais',
    'Álgebra I: letras, igualdades e equações do 1º grau', 'Álgebra II: sistemas e equações do 2º grau', 'Geometria: ângulos, áreas, volumes e Pitágoras', 'Plano cartesiano, funções e gráficos',
    'Trigonometria I: o triângulo retângulo', 'Trigonometria II: o círculo, radianos e oscilações', 'Exponencial e logaritmo', 'Vetores I: soma e componentes', 'Vetores II: produto escalar e vetorial',
    'Limites e derivada: a taxa instantânea', 'Regras de derivação, máximos e mínimos', 'Integral: somar infinitas fatias', 'Teorema fundamental e técnicas de integração', 'Séries de Taylor: aproximar o complicado',
    'Equações diferenciais I: crescimento e decaimento', 'Equações diferenciais II: o oscilador', 'Números complexos e a fórmula de Euler', 'Matrizes e transformações lineares', 'Autovalores e autovetores',
    'Várias variáveis: derivadas parciais e gradiente', 'Integrais múltiplas, de linha e de superfície', 'Divergente, rotacional e os teoremas de Gauss e Stokes', 'Probabilidade e estatística' ] },
  { curto: 'Medir', nome: 'Medidas, unidades e método científico', meta: 'Como transformar o mundo em números confiáveis.', aulas: [
    'O método científico: hipótese, teste e refutação', 'Grandezas e o Sistema Internacional', 'Conversão de unidades e análise dimensional', 'Ordens de grandeza e estimativas de Fermi', 'Incerteza, algarismos significativos e propagação de erros', 'Do dado à lei: ajustar uma reta a um experimento' ] },
  { curto: 'Movimento', nome: 'Cinemática', meta: 'Descrever qualquer movimento antes de perguntar sua causa.', aulas: [
    'Referencial, posição e deslocamento', 'Velocidade média e instantânea', 'Movimento uniforme', 'Aceleração e movimento uniformemente variado', 'Queda livre', 'Movimento em duas e três dimensões', 'Lançamento de projéteis', 'Movimento circular', 'Movimento relativo de Galileu' ] },
  { curto: 'Forças', nome: 'Dinâmica e gravitação', meta: 'Por que os corpos aceleram, da caixa no chão às órbitas.', aulas: [
    'Inércia: a primeira lei de Newton', 'Força, massa e a segunda lei', 'Ação e reação: a terceira lei', 'Peso, normal, tração e diagramas de forças', 'Atrito estático e cinético', 'Plano inclinado, polias e blocos ligados', 'Força elástica e força centrípeta', 'Resistência do ar e velocidade terminal', 'Referenciais acelerados e forças fictícias',
    'Gravitação universal', 'Leis de Kepler', 'Órbitas, velocidade de escape e satélites', 'Marés e o problema de três corpos' ] },
  { curto: 'Energia', nome: 'Energia, momento linear e colisões', meta: 'As grandezas que não mudam, e o poder de saber disso.', aulas: [
    'Trabalho de uma força', 'Energia cinética e o teorema do trabalho', 'Energia potencial e forças conservativas', 'Conservação da energia mecânica', 'Dissipação e potência', 'Momento linear e impulso', 'Conservação do momento e colisões', 'Colisões em duas dimensões', 'Centro de massa', 'Foguetes: massa variável' ] },
  { curto: 'Rotação', nome: 'Rotação e equilíbrio', meta: 'As leis de Newton para tudo que gira.', aulas: [
    'Cinemática da rotação', 'Torque', 'Momento de inércia', 'Energia de rotação e rolamento', 'Momento angular e sua conservação', 'Giroscópio e precessão', 'Equilíbrio de corpos rígidos', 'Elasticidade: tensão e deformação', 'Simetria e conservação: Lagrange e o teorema de Noether' ] },
  { curto: 'Ondas', nome: 'Oscilações, ondas e som', meta: 'O movimento que se repete e o que se propaga.', aulas: [
    'Movimento harmônico simples', 'Pêndulo e energia nas oscilações', 'Amortecimento e ressonância', 'Osciladores acoplados e modos normais', 'O que é uma onda: a equação de onda', 'Superposição e interferência', 'Ondas estacionárias e instrumentos musicais', 'Som: intensidade e decibéis', 'Efeito Doppler e ondas de choque', 'Análise de Fourier', 'Caos: quando prever deixa de ser possível' ] },
  { curto: 'Fluidos', nome: 'Fluidos', meta: 'Líquidos e gases, do barco parado ao redemoinho.', aulas: [
    'Pressão e densidade', 'Pascal, Stevin e a atmosfera', 'Empuxo e Arquimedes', 'Tensão superficial e capilaridade', 'Escoamento e continuidade', 'Equação de Bernoulli', 'Sustentação: por que o avião voa', 'Viscosidade e número de Reynolds', 'Navier-Stokes e turbulência' ] },
  { curto: 'Calor', nome: 'Termodinâmica e física estatística', meta: 'Do termômetro à seta do tempo.', aulas: [
    'Temperatura e equilíbrio térmico', 'Dilatação térmica', 'Calor, capacidade térmica e mudanças de fase', 'Condução, convecção e radiação', 'Gás ideal', 'Teoria cinética dos gases', 'Primeira lei', 'Transformações e ciclos', 'Segunda lei e a máquina de Carnot', 'Entropia: contar microestados', 'Distribuição de Boltzmann', 'Potenciais termodinâmicos e transições de fase', 'Terceira lei e movimento browniano' ] },
  { curto: 'Carga', nome: 'Eletrostática', meta: 'Cargas paradas e a ideia de campo.', aulas: [
    'Carga elétrica e condutores', 'Lei de Coulomb', 'Campo elétrico', 'Lei de Gauss', 'Potencial elétrico', 'Condutores em equilíbrio e blindagem', 'Capacitores e energia do campo', 'Dielétricos e dipolos' ] },
  { curto: 'Magnetismo', nome: 'Circuitos, magnetismo e indução', meta: 'Cargas em movimento e como fabricar eletricidade.', aulas: [
    'Corrente elétrica e lei de Ohm', 'Potência e efeito Joule', 'Circuitos e leis de Kirchhoff', 'Circuitos RC', 'Campo magnético e força de Lorentz', 'Campos criados por correntes: Biot-Savart e Ampère', 'Motores e materiais magnéticos', 'Indução: Faraday e Lenz', 'Geradores, transformadores e indutância', 'Circuitos RL, RLC e corrente alternada' ] },
  { curto: 'Maxwell', nome: 'Equações de Maxwell e luz', meta: 'Quatro equações que revelam o que é a luz.', aulas: [
    'A corrente de deslocamento', 'As quatro equações reunidas', 'Dedução da onda eletromagnética', 'O espectro eletromagnético', 'Energia, momento e pressão da luz', 'Polarização', 'Antenas: cargas aceleradas irradiam' ] },
  { curto: 'Óptica', nome: 'Óptica geométrica e física', meta: 'Quando a luz parece raio e quando se revela onda.', aulas: [
    'Princípio de Fermat e reflexão', 'Espelhos planos e curvos', 'Refração e lei de Snell', 'Reflexão total, prismas e arco-íris', 'Lentes', 'Olho, microscópio e telescópio', 'Interferência: a fenda dupla de Young', 'Filmes finos e interferômetro de Michelson', 'Difração e limite de resolução', 'Redes de difração e espectroscopia' ] },
  { curto: 'Relatividade', nome: 'Relatividade restrita', meta: 'O que acontece quando a velocidade da luz é a mesma para todos.', aulas: [
    'Michelson-Morley e os dois postulados', 'Relatividade da simultaneidade', 'Dilatação do tempo', 'Contração do espaço', 'Transformações de Lorentz', 'Diagramas de espaço-tempo e causalidade', 'Paradoxo dos gêmeos', 'Momento, energia e E = mc²', 'Quadrivetores', 'Magnetismo como efeito relativístico' ] },
  { curto: 'Gravidade', nome: 'Relatividade geral', meta: 'Gravidade como geometria.', aulas: [
    'Princípio da equivalência', 'Espaços curvos, métrica e geodésicas', 'Tensores e curvatura', 'A equação de campo de Einstein', 'A solução de Schwarzschild', 'Testes: Mercúrio, desvio da luz e GPS', 'Buracos negros: horizonte e singularidade', 'Buracos negros em rotação', 'Ondas gravitacionais' ] },
  { curto: 'Quântica', nome: 'Física quântica', meta: 'As regras do mundo pequeno, com toda a sua matemática.', aulas: [
    'Corpo negro e o quantum de Planck', 'Efeito fotoelétrico e Compton', 'De Broglie: matéria como onda', 'Fenda dupla com um elétron por vez', 'Função de onda e probabilidade', 'A equação de Schrödinger', 'Princípio da incerteza', 'Partícula na caixa e poços', 'Efeito túnel', 'Oscilador harmônico quântico', 'Operadores, estados e medição', 'Spin e qubits', 'Emaranhamento e desigualdades de Bell', 'Decoerência e interpretações' ] },
  { curto: 'Partículas', nome: 'Átomos, núcleos e partículas', meta: 'Do que tudo é feito.', aulas: [
    'De Rutherford a Bohr', 'O átomo de hidrogênio completo', 'Pauli e a tabela periódica', 'Ligações químicas e moléculas', 'Lasers', 'O núcleo e a energia de ligação', 'Radioatividade', 'Fissão e fusão', 'Aceleradores e detectores', 'Antimatéria e o zoológico de partículas', 'Quarks e a força forte', 'Força fraca e neutrinos', 'O bóson de Higgs e o Modelo Padrão' ] },
  { curto: 'Materiais', nome: 'Matéria condensada', meta: 'O que surge quando muitos átomos agem juntos.', aulas: [
    'Cristais e difração de raios X', 'Vibrações da rede: fônons', 'Elétrons em metais', 'Bandas de energia', 'Semicondutores e dopagem', 'Diodo, transistor e LED', 'Magnetismo da matéria', 'Supercondutividade', 'Superfluidos e condensados de Bose-Einstein', 'Efeito Hall quântico e matéria topológica' ] },
  { curto: 'Cosmos', nome: 'Astrofísica e cosmologia', meta: 'A história e o destino do universo.', aulas: [
    'Medir distâncias no universo', 'Luz das estrelas e o diagrama HR', 'O interior das estrelas', 'Vida e morte estelar', 'Anãs brancas, estrelas de nêutrons e buracos negros', 'Galáxias e matéria escura', 'Expansão do universo e lei de Hubble', 'Equações de Friedmann', 'O Big Bang quente e a origem dos elementos', 'Radiação cósmica de fundo', 'Energia escura', 'Inflação e o destino do universo' ] },
  { curto: 'Fronteiras', nome: 'Fronteiras da Física', meta: 'O que se sabe, o que se conjectura e o que ninguém sabe.', aulas: [
    'Da mecânica quântica aos campos', 'Diagramas de Feynman', 'Simetrias de calibre', 'Renormalização', 'Radiação Hawking e o paradoxo da informação', 'Por que a gravidade resiste à quantização', 'Teoria das cordas', 'Gravidade quântica em laços e outras propostas', 'Assimetria entre matéria e antimatéria, e massa dos neutrinos', 'Os problemas em aberto' ] },
];

/* Capa: anéis em escala logarítmica. Raio = expoente da potência de 10, em metros. */
Curso.aneis = () => {
  const itens = [[26.9, 'Universo observável', '~10²⁷ m'], [21, 'Via Láctea', '~10²¹ m'], [13, 'Sistema Solar', '~10¹³ m'], [7.1, 'Terra', '~10⁷ m'], [0.2, 'Você', '~1 m'], [-5, 'Célula', '~10⁻⁵ m'], [-10, 'Átomo', '~10⁻¹⁰ m'], [-15, 'Próton', '~10⁻¹⁵ m']];
  const R = (e) => 26 + ((e + 15) / 42) * 270, C = 300;
  const tons = ['#1f45d8', '#ffc62e', '#e0341f', '#ffc62e', '#15161c', '#ffc62e', '#1f45d8', '#ffffff'];
  const tinta = ['#fff', '#15161c', '#fff', '#15161c', '#fff', '#15161c', '#fff', '#15161c'];
  return `<svg class="aneis" viewBox="0 0 600 600" role="img" aria-label="Anéis concêntricos em escala logarítmica, do próton ao universo observável">${itens.map(([e, n, m], i) => {
    const r = R(e), rin = i < itens.length - 1 ? R(itens[i + 1][0]) : 0, y = i < itens.length - 1 ? C - (r + rin) / 2 : C;
    return `<circle cx="${C}" cy="${C}" r="${r}" fill="${tons[i]}"/>` + (i < 7 ? `<text x="${C}" y="${y - 1}" fill="${tinta[i]}">${n}</text><text class="m" x="${C}" y="${y + 13}" fill="${tinta[i]}">${m}</text>` : `<text class="m" x="${C}" y="${C + 4}" fill="${tinta[i]}">${n}</text>`);
  }).join('')}</svg>`;
};
