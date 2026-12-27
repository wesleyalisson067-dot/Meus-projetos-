# Vagalume 2D: projeto

## Intenção
Jogo original de passeio livre: balançar com um cabo de luz entre os prédios de
uma cidade que vai da manhã à noite. O prazer está no movimento, sem pressa nem derrota.
Roda no navegador do celular e do computador.

## Decidido com o usuário
- Primeiro o 2D; depois de aprovado, uma versão 3D separada, com projeto próprio.
- Herói: Vagalume, entregador noturno de jaqueta amarela e cachecol comprido.
- Passeio livre, sem fim de jogo.
- Ao cair na rua, ele anda, pula e lança o cabo de novo.
- Um único arquivo, sem biblioteca, que funciona sem internet.

## Anti-objetivos
- Personagens, nomes, trajes, símbolos, cenários ou músicas de obras existentes.
- Tempo, vidas, pontuação ou punição por cair.
- Alterar o Wildsworn, que já está neste repositório.

## Abordagens
1. **Arquivo HTML único com Canvas (escolhida):** leve e offline; a física é nossa.
2. **Biblioteca de jogos:** mais recursos prontos, mas pesa mais e ajuda pouco aqui.

## Como funciona
### Controles
| Ação | Computador | Celular |
|---|---|---|
| Lançar o cabo / soltar | Segurar / soltar mouse ou Espaço no ar | Segurar / soltar a tela |
| Dar impulso ou andar | A/D ou setas | Lado da tela tocado |
| Pular | Espaço, W ou seta para cima, no chão | Toque rápido, no chão |

Segurar depois do pulo lança o cabo. O jogo aceita telas em pé e deitadas.

### Movimento
- O cabo prende em pontos reais (beirais, guindastes, caixas-d'água), escolhendo
  o melhor à frente e acima. O ponto escolhido aparece destacado.
- O cabo só puxa quando está esticado e encurta sozinho perto da rua, para não arrastar. Soltar conserva a velocidade.
- Há sempre um ponto alcançável a partir da rua e entre prédios vizinhos.
- Dá para pousar e andar nos telhados. As fachadas ficam ao fundo e não bloqueiam.
- Física em passo fixo, igual em telas de 60 ou 120 Hz.

### Cidade
- Infinita para os dois lados e gerada por semente: voltar mostra os mesmos prédios.
- Três bairros originais: Varais, Guindastes e Jardins Altos.
- Dia completo: manhã, tarde, entardecer e noite, num ciclo de 5 minutos.
- Lanternas apagadas nos telhados acendem quando ele passa e continuam acesas
  durante a visita. Opcionais e sem contador.

### Som e telas
- Vento, cabo, passos e lanternas gerados pelo próprio jogo, com botão de mudo.
- Abertura com título e controles; botão de pausa.

## Escolhas minhas, abertas a correção
- Pasta `vagalume/index.html`, separada do Wildsworn.
- Desenho vetorial feito em código, em português do Brasil.
- Só a opção de mudo fica salva no aparelho.

## Verificação
- Testes de física do cabo, geração repetível da cidade e pontos sempre alcançáveis.
- Teste no Chromium com teclado, mouse e toque, em tela de celular e computador,
  conferindo imagem, erros e fluidez.
