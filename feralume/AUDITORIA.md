# Feralume: Etapa 1, auditoria (27/12/2026)

## Tecnologia
Three.js 0.170 em módulos, sem etapa de build. Código em `js/` (2,4 MB), recursos em `assets/` (68 MB, 539 arquivos).
`index.html` + `js/jogo.js` montam o jogo.

## O que foi conferido
- Sintaxe de todos os arquivos de `js/`: sem erro.
- Testes automáticos de física, IA, jogador e regras de RPG: passam. Eles rodam fora do navegador.
- O jogo abre no navegador de teste (sem placa de vídeo, qualidade baixa).
- Medida num ponto do campo: 319 mil triângulos, 88 chamadas de desenho, 435 MB de memória de script.
- NÃO medido: quadros por segundo, celular de verdade, partida do começo ao fim.

## Funciona (visto no jogo)
Menu, criador de personagem, cela e conversa com Bento, objetivo e minimapa, terreno com rios, florestas,
fortaleza e Valdouro, animais, cavalo montável, natação, postura e agachar.

## Problemas, por gravidade
### Críticos
1. **O progresso não é salvo.** `js/jogo.js` sempre começa jogo novo. O código de salvar e continuar existe em
   `js/historia_mundo.js`, pela metade, e não está ligado.
2. **Combate sem RPG.** O dano não usa arma nem atributos (`jogador.calcular` não está ligado) e o jogador começa sem arma.
3. **Jogo nunca percorrido inteiro.** Não se sabe se dá para sair da masmorra sem travar.

### Importantes
4. Sem som e sem efeitos de golpes e poderes (`js/som` e `js/fx` não existem).
5. Prontos ou começados, mas não ligados: cenas e cartas da história, pedras e ruínas.
6. Povos não humanos, monstros e dragão não testados dentro do jogo.
7. Memória alta para celular intermediário.
8. Licenças CC BY (animais e animações 100STYLE) exigem crédito na tela. Não vi os nomes na interface.

### Visuais
9. Imagem estourada no entardecer; mancha preta no céu em alguns pontos.
10. Personagens ainda simples; capacete e joelheiras soltos; cabelo longo picotado.
11. Peça do jogador quase some na sela; aviso de missão grande demais.
12. Estilos desiguais entre modelos realistas e construções simples.

## Plano
- **Etapa 2, fundação:** salvar e continuar; ligar combate às regras; ligar o que está pela metade ou desligar com
  clareza; percorrer a cela até o campo e corrigir travas; créditos na tela; reduzir memória.
- Depois: etapas 3 a 11 do documento, uma por vez, com autorização.

## Depende de fora
- Sincronizar o salvamento entre aparelhos exigiria servidor. O salvamento será no próprio aparelho.
- Jogar pelo celular exige publicar o jogo num endereço. Ainda não foi feito.
