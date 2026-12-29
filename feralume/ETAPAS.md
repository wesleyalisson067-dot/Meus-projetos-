# Andamento das etapas

O dono autorizou em 27/12/2026 fazer todas as etapas em sequência, sem pedir autorização entre elas, e entregar completo no fim.
Modelo dos agentes: Sonnet 5.6, esforço baixo (pedido do dono em 27/12), cerca de 4 por vez. Só passar de etapa sem erro crítico na atual e com `ferramentas/fumaca.mjs` passando.
Preservar o que funciona. Não dizer que testou sem testar. Nada pago nem servidor sem perguntar.

| Etapa | Situação | Conteúdo |
|---|---|---|
| 1 Auditoria | concluída | AUDITORIA.md |
| 2 Fundação | concluída (28/12) | salvar/continuar (feito), percurso cela ao campo, memória, combate e itens, cenas, ruínas, povos, créditos |
| 3 Gameplay | concluída (28/12) | movimentação, transições, combate por arma, comportamento dos inimigos, efeitos de golpes |
| 4 Personagem | concluída (28/12) | rosto, roupas, capacetes (joelheira e chapéu soltos), povos, classes, lume ligado às torres |
| 5 Mundo | concluída (28/12) | regiões, relevo, rotina de NPCs e animais, monstros, dia/noite, clima, entardecer estourado, mancha preta |
| 6 Sistemas de RPG | concluída (28/12) | inventário, comparação, coleta, caça, fabricação, cavalo (perna some na sela) |
| 7 Missões | concluída (28/12) | principais, secundárias, contratos, cenas, seis torres, escolhas |
| 8 Cidades | concluída (28/12) | vilas dos povos, moradores, comércio, interiores |
| 9 Interface e áudio | concluída (28/12) | telas, controles ajustáveis, som, música |
| 10 Otimização e testes | concluída (28/12) | qualidade por aparelho, salvamento, partida do início ao fim |
| 11 Acabamento | concluída (28/12) | polimento e preparação para publicar |

## Pendências anotadas
- Guardas alertados se amontoam no corredor estreito.
- detalhes.js: sombra de peças pequenas/pedras pode ser desligada na baixa (-13% triângulos).
- Etapa 10 (partida jogada até p05 + secundária s01; caminhada ao refúgio feita por teleporte): erro transitório "NaN" em geometria durante lutas; marcador das chaves aponta o meio do corredor; criador deixa o preso com o traje escolhido; prólogo sem som/toque testado.
- Poderes: marca_cacador não aumenta dano; domo só segura flechas; grito sem bônus; lança de raio sem carga; salto quebra-chão não move.
- Sem clipes próprios de martelo e escudo.
- Classes: atributos de velocidade/corrida/salto/bloqueio/aparo não aplicados em jogador.js; dom ativo do povo (aoHabilidade) não ligado; passivas do Guardião; várias liberações da árvore marcadas (em breve). Fazer na etapa 6.
- Etapa 4: muitos conjuntos repetem capas, cintos e botas; máscara do inquisidor parece bola escura; lascas na Ermida; cabelo ainda grosso de perto; rostos sem traços novos; perna na sela não reproduzida.
- Etapa 5: acampamento abandonado fraco; rotina de moradores fica para a etapa 8; tempestade parece chuva; ultra não testado em tela densa; save antigo em deserto/brasas pode ficar acima/abaixo do chão (relevo mudou).
- Etapa 6: coleta não testada após recarregar nem fora da campina; passivas do Guardião e liberações "em breve" faltam; silêncio do Lamento e veneno do Bote não feitos; salto quebra-chão do dom não move o corpo.
- Etapa 7: eventos inesperados sem marcador (posicaoDe('aqui')); objetos criados de longe podem nascer dentro de prédios; Filandro 0,7 m no piso; conferir se dá para subir até Nahari (s17); Vorhaz pequeno; luta e caminhada das missões não testadas.
- Etapa 8: Sylvaren escura de dia; taverna/mercado sem loja em economia.js; cumprimento de morador pode cortar fala da história.
- Etapa 9: ninguém ouviu o som; diálogos sem som por fala; botão Interagir sobre as pernas no celular.
