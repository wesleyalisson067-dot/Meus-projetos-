# COBOGÓ

Duelo 3D de tiro e construção em terceira pessoa, direto no navegador. Three.js e JavaScript puro, sem etapa de build.

## Jogar

```bash
cd cobogo
npm install
npm start          # http://localhost:8080
```

O modo contra bot, o treino, o modo livre e o online P2P também funcionam em hospedagem estática
(GitHub Pages, por exemplo): basta servir esta pasta por HTTP. Abrir o `index.html` com dois cliques não funciona,
porque o navegador bloqueia módulos em `file://`.

## Controles

| Tecla | Ação |
|---|---|
| Mouse / clique esquerdo / clique direito | Mirar / atirar ou construir / aproximar |
| W A S D, Shift, Espaço | Mover, correr, pular |
| C | Agachar; correndo, desliza |
| 1 2 3 4 | Rifle, escopeta, sniper, pistola |
| R | Recarregar; com a rampa na mão, gira |
| Q | Entrar e sair do modo construção |
| Z X V B ou roda | Parede, rampa, piso, telhado |
| F | Editar a construção mirada (clique marca quadros, F confirma, R restaura ou gira a rampa) |
| G | Demolir a construção mirada |
| K | Limpar construções, no modo livre |
| Tab, P ou Esc | Placar, pausa |

Agachar não usa Ctrl porque Ctrl+W fecha a aba. No celular aparecem controles de toque.

## Modos

- **Duelo 1v1**: contra bot (três dificuldades) ou online. Rodadas de 2 minutos, vence quem fizer 5 pontos. Se o tempo acaba, pontua quem tem mais vida.
- **Treino contra bots**: três bots, ressurgimento, primeiro lado a 15 abates ou 5 minutos.
- **Modo livre**: alvos parados e móveis, munição infinita e estatísticas de precisão.

## Online

O jogo escolhe o transporte sozinho:

1. **Servidor dedicado** (`npm start` ou o `Dockerfile`): o servidor é a autoridade. Há salas com código e partida rápida.
   Uma página estática pode apontar para ele em *Jogar online → Usar um servidor dedicado* ou com `?server=jogo.exemplo.com`.
   Página em HTTPS exige servidor com TLS (`wss`).
2. **P2P (WebRTC)**: usado quando não há servidor. Quem cria a sala hospeda a partida, então é ele a autoridade.
   A sinalização usa o serviço público do PeerJS; `?peer=host:porta` troca por outro. Redes muito restritas podem bloquear.

Variáveis do servidor: `PORT` (8080) e `MAX_ROOMS` (300). As salas ficam na memória de um único processo, e quem cai não volta para a mesma partida.

## Arquitetura

```
src/shared/   simulação pura, sem DOM nem Three.js; roda no navegador e no Node
  config.js     constantes, armas, peças        map.js       arena
  world.js      colisores, raycast, sustentação building.js  encaixe das peças
  player.js     movimento, armas, câmera, tiro  bot.js       IA (gera inputs como um humano)
  match.js      regras, dano, rodadas           session.js   liga a partida aos canais de rede
src/client/
  sim.js        previsão, reconciliação e interpolação
  net.js        WebSocket, P2P e partida local   game.js      partida em andamento
  input.js, hud.js, audio.js, settings.js, main.js
  render/       cenário, personagens, construções instanciadas, efeitos
server/index.js arquivos estáticos + salas autoritativas
```

- O cliente só envia comandos (teclas e mira). Posição, munição, dano e construção são decididos pela autoridade.
- Jogar contra bot usa o mesmo caminho do online, com latência zero.
- Tiros têm compensação de lag: o alvo é testado onde o atirador o via.
- Passo fixo de 60 Hz, com interpolação para qualquer taxa de quadros.

## Testes

```bash
npm test           # simulação e rede com latência simulada
npm run test:e2e   # joga no Chromium, incluindo duas abas online (requer playwright instalado)
```

## Licenças de terceiros

Em `vendor/`: Three.js (MIT), PeerJS (MIT) e a fonte Archivo (OFL). Sons e texturas são gerados por código.
