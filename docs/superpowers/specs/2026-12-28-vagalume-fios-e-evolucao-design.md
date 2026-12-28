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

1. Deslizamento e aterrissagem especial.
2. Áreas secretas e rotas alternativas nos mapas.
3. Modo fotografia.
4. Animações desbloqueáveis.
5. Replay, reaproveitando a gravação do fantasma.
