# Vagalume 3D: modos de jogo e cidade viva
- **Passeio livre:** como antes, sem tempo nem derrota.
- **Corrida infinita:** entregas nos telhados antes que a luz acabe. Cada entrega recarrega a luz e a
  próxima fica mais longe. Cabos seguidos sem pousar aumentam o bônus até x5. Cair na rua encerra
  (escolha do usuário). O recorde fica salvo.
- **Fases:** 12, 4 por bairro, com arcos de luz e entrega no telhado. De 1 a 3 estrelas pelo tempo;
  terminar uma libera a próxima. Regras em `3d-src/modos.js`.
- **Cidade viva** (`3d-src/vida.js`): carros e pessoas são função do tempo, sem guardar estado. Os carros
  de ruas cruzadas passam alternados na esquina, então nunca batem. Encostar num carro faz o herói saltar.
- **Realismo leve:** tijolo, painéis, cortinas, desgaste e sombras de contato feitos no shader, sem
  imagens para baixar. Cada modelo repetido é desenhado de uma vez.
- **Desempenho:** abaixo de 40 quadros por segundo, a resolução cai em até 3 passos, e há menos carros
  e pessoas ao longe.
