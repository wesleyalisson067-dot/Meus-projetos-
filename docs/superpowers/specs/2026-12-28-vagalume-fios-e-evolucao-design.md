# Vagalume 3D 2.5: fios de energia, e plano da segunda evolução

Pedido: dois documentos do dono do jogo. O primeiro detalha os fios do Vagalume; o segundo pede auditoria, plano e execução pela melhoria de maior impacto. Trabalho feito sobre a 2.4, sem reconstruir nada.

## Auditoria da 2.4

| Área | Já existia | Situação após a 2.5 |
|---|---|---|
| Mundo | 15 mapas, dia e noite, chuva e neblina, trânsito, pessoas, 5 vaga-lumes escondidos por mapa | Mantido |
| Parkour | Balanço, escalada, manobras, rolamento, planagem | Novos: puxão, lançamento com tensão, mergulho, corrida na parede. Falta: deslizamento |
| Combos | Multiplicador por variedade, repetição vale menos, recorde | Novas ações entram na conta |
| Competição | Corrida infinita, 12 fases por mapa, 6 desafios, desafio do dia, ranking no aparelho | Novo: fantasma da melhor partida nas fases |
| Progressão | Níveis, conquistas, missões, trajes, rastros | Mantido. Falta: animações desbloqueáveis |
| Imagem e som | Sombras, qualidade automática, música que reage ao jogo | Novo desenho dos fios |
| Controles | Toque, quase automático, teclado e mouse | Novos: controle Bluetooth, botão Puxão, cabo por toque |
| Ausentes | Replay, modo fotografia, eventos especiais | Plano abaixo |

## Decisões

- Regras em `fios.js`, desenho em `fio-luz.js`, fantasma em `fantasma.js`; `core.js` continua dono da física e das colisões.
- Um botão faz puxão (toque) e tensão (segurar com apoio no chão ou na parede). Pulo cancela os dois.
- Mergulho: segurar Pulo no ar. Soltar troca parte da queda por velocidade; lançar o cabo logo depois é um "Engate".
- O alvo do puxão exige linha livre, até o alcance do cabo, e prefere beiradas de telhado. O cabo solta se algo sólido entra no meio.
- Aderência: a escalada já existia e passou a receber o puxão (chega na parede e gruda).
- Corrida na parede vale para todos os heróis; os fios são só do Vagalume.
- O fantasma guarda posição a cada 0,2 s, no aparelho, só nas fases, onde o caminho é sempre o mesmo.

## Próximas etapas propostas

1. Deslizamento e aterrissagem especial. **Feito na 2.6**, com prédios mais altos.
2. Áreas secretas e rotas alternativas nos mapas.
3. Modo fotografia.
4. Animações desbloqueáveis.
5. Replay, reaproveitando a gravação do fantasma.

## 2.6: chão, pousos e altura

- Um botão Deslizar para todos os heróis. No chão, correndo: desliza (pular no meio dá salto longo). No ar: apertar até 0,24 s antes de tocar é pouso perfeito; já vir segurando é pouso deslizante. Queda alta sem botão é pouso de impacto, só visual e pontos: nenhuma queda castiga.
- Biomas: prédios de 40 a 150 m (antes 26 a 78). Cidades famosas crescem menos e param em 90% do monumento mais alto.
- Acompanham a altura: escalada mais rápida, puxão até 68 m, teto de voo 240 m, "Nas alturas" a 130 m, conquista "Nas nuvens" a 170 m, mais luz por entrega na Corrida.
- Fantasmas da 2.5 recomeçam: o caminho gravado passaria por dentro dos prédios novos. Estrelas, tempos e conquistas ficam.

## 2.7: áreas secretas, rotas alternativas e puxão proporcional

- `core.js` continua sendo a única verdade: um prédio pode ter um vão (`vao`), e desenho, colisão, câmera e mira usam as mesmas `partes`.
- Atalhos: nas curvas das fases, o prédio de dentro tem um andar aberto dos quatro lados. Cerca de 10% dos prédios altos também têm. Passarelas ligam prédios vizinhos.
- Quatro salas secretas por mapa (60 ao todo), com uma porta só. Contam uma vez, valem 80 XP e quatro conquistas novas.
- Puxão: velocidade = 0,62 x distância até o ponto. 10 m saem a 6 m/s e 68 m a 42 m/s. No ar, quem já vem mais rápido não é freado.

## Regra definitiva: cabos

Somente o Vagalume utiliza cabos, fios ou ganchos. Nenhum outro herói ganha essas mecânicas, nem em expansões futuras. `teste-herois.mjs` aperta todos os botões com cada herói e falha se outro usar fio.

## 2.8: Turbina, especialista em voo

`turbina.js` cuida só dela e usa a bateria que já existia (`s.en`).

| Habilidade | Como | Bateria |
|---|---|---|
| Turbo | botão Turbo (F, controle X ou gatilho esquerdo) com direção: 38 m/s | 4 s de carga cheia |
| Voo parado | o mesmo botão, sem direção | cerca de 16 s |
| Mergulho propulsado | segurar Deslizar no ar | nada |
| Retomada | Voar logo depois do mergulho | 6% |
| Pouso magnético | cair perto de metal: passarelas, helipontos, contêineres do Porto | recarrega 3x mais rápido |

- Correntes de ar em cerca de 11% dos cruzamentos, até 130 m: sobem de graça e carregam a bateria. A Planadora já sobe nelas ao planar.
- Helipontos 22 a 30 m acima de alguns telhados, com lanterna. Todos os heróis conseguem escalar o pilar.
- Próximas: Planadora, Rajada, Miniatura e provas exclusivas.

## 2.9: base gráfica e Cidade como piloto

Pedido: aproximar o visual do realismo atual de jogos de mundo aberto, sem trocar a engine, sem remover nada e sem perder o Android. A Cidade (mapa 0) é o piloto; as formas das outras cidades e dos biomas vêm depois da resposta de quem joga.

- **Materiais** (`grafico.js`, `materiais.js`): 16 fotos CC0 embutidas no `3d.html` (cor, relevo e aspereza), em duas texturas em camadas. Luz física, reflexo do céu e da silhueta dos prédios calculado na conta, névoa da cor do céu, ACES.
- **Níveis**: Baixo (luz simples, 256 px, sem sombra), Médio (relevo, reflexo, sombra perto; padrão), Alto (quartos atrás das janelas, brilho, sombra maior), Ultra (1024 px, oclusão de ambiente, raios de sol, borrão de velocidade). Simples virou Médio e Detalhado virou Alto. Com Nitidez em Auto, abaixo de 40 quadros o jogo diminui a resolução e depois o nível.
- **Economia**: desenho do perto para o longe, só o que está perto entra no mapa de sombra, detalhe por distância, alcance por nível (7, 9, 12 e 15 quarteirões).
- **Formas sólidas** (`core.js`, `formar`): degraus, pódio, beco, L e pátio; `b.topo` é o telhado mais alto. Praças, parques e viaduto na linha `VIA`. Começo e fim das fases continuam em prédio inteiro.
- **Detalhes** (`urbano.js`, `objetos.js`): cornijas, sacadas, escadas de incêndio, telhados, letreiros inventados, semáforos, carros, árvores com folhas. São só visuais; sacadas e escadas não seguram o herói.
- **Limites**: avenidas mudam na pintura, não na largura; sem reflexo de objetos próximos; custo medido no processador, não em celular.

## 3.0: heróis em detalhe, cidades completas e três bichos

- **Heróis** (`herois3d.js`): os seis foram refeitos em volume, com roupas, mãos com dedos e rosto. `TIPO` escolhe o tecido no shader; cada herói vira uma malha por material.
- **Cidades** (`lugares.js`, `casario.js`, `VILAS` em `core.js`): Juazeiro do Norte é o mapa 15. As onze cidades têm quadras de casas com o tipo local (sobrado, brownstone, haussmanniano, superquadra…), bairros e mais lugares. Os lugares novos levam `longe`, para não mudar a pontuação antiga. Distâncias encurtadas; não é rua por rua. Casa baixa não segura cabo.
- **Bichos** (`bichos.js`): não têm cabo.

| Herói | Botão | Efeito |
|---|---|---|
| Esquilo | Roer | bote na pessoa mais próxima (até 17 m); ela pula e corre, ele sobe com o impulso; escala 1,7x mais rápido |
| Galinha | Cacarejar | sobe com o grito, assusta em 26 m, carros buzinam; segurando, bate as asas |
| Pintinho | Socar | salto forte; arremessa carros em 10 m, e nenhum carro o derruba |

- Reações da rua ficam em `sustos` e `longe` (`vida.js`), por identificador. Pessoa corre só pela calçada; o carro some e volta depois. Sem ferimentos.
- Limite: custo medido no processador, não em celular.

- **Animações** (`dancas.js`): Passinho do Jamal, Frevo, Forró, Robô, Comemorar, Acenar e Sentar, para os nove heróis. Função pura do tempo; param quando o herói anda, pula ou usa o poder. Batidas próprias, sem música de terceiros. Botão da nota musical, tecla B ou 1 a 7, Y no controle, e na tela Heróis.

## 3.1: biomas completos, som e revisão geral

**Biomas.** Porto, Serra Nevada, Cânion e Floresta ganharam seis lugares próprios cada (`biomas.js`), em cerca de um quarto dos quarteirões; os seis aparecem perto do começo. Cada lugar é uma lista de peças usada tanto na colisão quanto no desenho (`lugar3d.js`), então o que se vê é o que se toca. Pedra com neve, musgo ou camadas conforme o bioma, água que ondula e cachoeira que escorre, sem imagem de fundo. Prédios de Porto, Serra e Cânion também variam de forma.

**Cabo.** Perto dos lugares abertos, paredes baixas não servem mais de ponto: o cabo procura os postes e o balanço não morre. Só o Vagalume tem cabo.

**Som.** O jogo vigia o áudio a cada toque, retoma e, se não voltar, recria. Ajustes > Som ganhou "Testar som". No aplicativo, os botões de volume passam a mexer no volume de mídia e o áudio é religado ao voltar para o jogo.

**Irregularidades achadas jogando e corrigidas.** Começo dentro da muralha em Tóquio; começo dentro do guindaste no Porto; câmera entrando em lajes e contêineres; folhas tampando a câmera; painel de animações aberto durante a corrida; "Pular" do tutorial embaixo de outro botão em tela pequena; nome longo de lugar sobre o combo.

**Custo** (nível médio, processador no lugar da placa de vídeo, contra a 3.0.1): Porto +3%, Serra +12%, Cânion +7%, Floresta +17%. Não medido em celular.

**3.1.1, canto da galinha.** Todo toque em Cacarejar canta, mesmo sem energia (evento `canta`). O canto sai pelo tocador comum do aparelho (`<audio>`) e, se ele recusar, pelo motor de som. "Testar som" toca os dois caminhos e diz qual respondeu.

## 3.2: objetos com corpo, carros fora da água e materiais melhores

Pedido: melhorar a textura dos objetos, parar de atravessar as coisas e tirar os carros do rio.

- **Corpo.** O que é desenhado nos 3×3 quarteirões em volta do herói vira sólido (`main.js` `anota`/`assenta` → `core.js` `poeSoltos`): troncos, postes, carros parados, bancos, caixas, muretas, pedras. As peças dos monumentos também (`solidos.js` `doMarco`), inclusive arquibancadas, barras inclinadas e cúpulas. Obstáculo baixo é vencido com um pulo ao insistir; alto, escalando; poste fino no voo só desvia.
- **Atravessável de propósito:** folhas das copas, bandeiras, fios do cenário e pessoas. Carro em movimento continua empurrando o herói (`Vida.esbarra`).
- **Carros.** Nas cidades cada trecho de rua é um circuito fechado, com retorno antes da água.
- **Materiais.** Lataria com portas, rodas, grade e reflexo (`superficies.js`); palmeiras com folíolos e tronco anelado; janelas dos monumentos com moldura e vidro; madeira, concreto e metal com foto e relevo próprios.
- **Conferência.** `teste-solidos.mjs` (formas, 125 monumentos, carros nas cidades) e auditoria no navegador que lança um raio contra o que está desenhado e anda até lá.
- **Custo** (processador no lugar da placa de vídeo, contra a 3.1.1): Cidade cerca de +3%, Teresina +9 a +18% no médio e no baixo. Não medido em celular.

## 3.3: Planadora e pipeline gráfico

**Planadora** (`planadora.js`): mergulho que vira velocidade, curva fechada, freio, pouso de folha com alvo no centro do telhado e correntes de ar. Só asas de papel, sem cabo.

**Um pipeline só** (`grafico.js`, classe `Pos`). A cena é desenhada uma vez em HDR com profundidade; todas as etapas leem esse quadro.

| Etapa | Baixo | Médio | Alto | Ultra |
|---|---|---|---|---|
| Materiais PBR | luz simples, sem relevo | normais das fotos e normais finas | igual | igual, fotos de 1024 |
| HDR, ACES e brilho | ACES direto na tela | 4 níveis de brilho | 5 | 5 |
| Luz volumétrica | não | 8 passos, meia largura e altura | 12 | 18 |
| Desfoque por velocidade | não | 5 leituras | 8 | 11 |
| SSAO | não | não | 6 leituras | 10 |
| Reflexos na tela (SSR) | não | não | 14 passos | 22 |

- Desempenho: `nivel` sobe quando a média fica abaixo de 50 quadros. Primeiro cortam-se SSAO, SSR e passos da luz, junto com a resolução; depois cai o nível gráfico. `palpite` escolhe o nível só na primeira abertura.
- Corte por quarteirão (`corta` em `main.js`): só vai para a placa o que está na tela, com folga para girar. A sombra usa cópia própria, e nela os carros detalhados usam a malha simples.
- LOD: anéis por distância (já existia) e agora carro e pessoa detalhados só perto.
- Partículas (`particulas.js`): um desenho; o movimento é conta da placa de vídeo. Efeitos por herói e por ambiente. Só o Vagalume reage a cabo.
- O quanto a superfície espelha vai no canal alfa do quadro HDR (`gEsp`), sem um segundo alvo.

**Limites conhecidos**: SSR só reflete o que está na imagem; o desfoque usa o movimento da câmera, e carros e pessoas não borram sozinhos; a luz volumétrica só tem raios dentro da área do mapa de sombra (58 a 110 m).
