# Vagalume 3D 2.4: um cabo só, cinco poderes

**Pedido:** só o Vagalume lança cabo, em qualquer parte de um prédio próximo, e o jogo escolhe o ponto pelo sentido do movimento. Cada um dos outros heróis usa a própria habilidade.

**Decisões da pessoa:** fortalecer cada poder para bastar sozinho; sair antes das histórias.

**Abordagens para a mira:** (a) mais pontos fixos nas paredes: simples, mas continua aos saltos; (b) ponto contínuo na parede mais perto do lugar ideal à frente: escolhida; (c) raio a partir da câmera: obrigaria a mirar com o dedo.

**Como ficou**
- `rumo`: joystick manda, velocidade ajuda, câmera só quando parado.
- `pick`: para cada bloco perto, o ponto da parede mais próximo de quatro lugares ideais; mais rápido, mais adiante; alterna os lados da rua; postes e fios só quando não há parede melhor.
- `amarra`: o cabo aparece preso na parede, mas o balanço gira sobre o caminho do herói, para não raspar.
- O botão grande é o poder do herói: voar, correr, encolher e quicar, golpe de ar e planar, emendar pulos.
- O bônus da Corrida e os combos contam usos de poder. "O chão é lava" aceita toques curtos sem cabo. "Pêndulo perfeito" é só do Vagalume: o jogo troca e depois devolve o herói.

**Medido com robôs:** Vagalume 32 m/s (antes 21) sem encostar em paredes; os outros, de 19 a 30 m/s; todos sobem da rua ao telhado em até 8 s.
