# Vagalume 3D: heróis e biomas
O usuário pediu habilidades no estilo de heróis famosos. O jogo usa só os tipos de poder (voar, correr,
encolher, planar), com personagens, nomes, visual e sons originais. Tudo liberado desde o começo.

| Herói | Poder (botão Poder, Q ou botão direito) |
|---|---|
| Vagalume | nenhum; equilibrado |
| Turbina, robô de manutenção | voa 6 s com a hélice; recarrega pousado, escalando ou no cabo |
| Rajada, carteira do porto | corre 7 s, sobe paredes correndo e anda sobre a água |
| Miniatura, gata acrobata | encolhe (liga e desliga); pequena, dá pulo duplo e cai leve |
| Planadora, inventora de origami | plana com asas de papel; o cabo puxa em linha reta até o alvo |

Biomas, escolhidos no menu: Cidade, Porto, Serra Nevada, Cânion e Floresta Gigante. Cada um tem mapa,
12 fases, estrelas e recorde próprios. O progresso da versão 1.2 passa a ser o da Cidade.
Regras em `3d-src/core.js` e `herois.js`; cenário em `enfeite()` no `main.js`, com texturas feitas no shader.
`teste-modos.mjs [bioma] [herói]` faz um robô terminar as fases da combinação escolhida.
