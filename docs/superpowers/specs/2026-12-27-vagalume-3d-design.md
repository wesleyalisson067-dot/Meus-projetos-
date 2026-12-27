# Vagalume 3D: projeto
## Intenção
O mesmo passeio livre e original do Vagalume 2D, agora numa cidade 3D sem fim.
## Decidido com o usuário
- Câmera: atrás do herói ou primeira pessoa. Visual: simples ou detalhado.
  Controle no celular: joystick e botões ou quase automático. Tudo trocável no jogo.
- Paredes: ao encostar, ele desliza devagar e pode se empurrar com um pulo. Andando contra a
  parede, escala com botas e luvas com ímã: sobe, desce, vai aos lados, para e sai com um pulo
  (pedido posterior do usuário).
- Three.js embutido em `vagalume/3d.html`, que funciona sem internet.
## Anti-objetivos
Personagens, trajes, símbolos, cenários ou músicas de obras existentes; derrota, tempo
ou pontuação; mudar o 2D ou o Wildsworn.
## Abordagens
1. **Three.js embutido (escolhida):** arquivo único e carregamento rápido.
2. **Godot:** mais recursos, mas o carregamento é mais pesado.
## Como funciona
- Quarteirões em grade, gerados por semente, com os bairros Varais, Guindastes e Jardins Altos.
- O cabo prende em luminárias penduradas sobre as ruas, cantos de telhado, mastros e guindastes,
  só com caminho livre até o ponto. Da rua sempre há um ponto ao alcance.
- A câmera acompanha o sentido do movimento; mexer nela tem prioridade por um instante.
- Dia completo de 5 minutos e lanternas nos telhados.
- Computador: WASD, Shift corre, mouse olha, Espaço pula, botão do mouse (ou E) segura o cabo, V troca a câmera.
- Ajustes: sensibilidade, menos movimento de câmera e som. Ficam salvos no aparelho.
## Verificação
Testes do núcleo em Node e teste no Chromium, em tela de celular e de computador, com todas as opções.
