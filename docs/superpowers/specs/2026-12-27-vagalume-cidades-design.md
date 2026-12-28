# Vagalume 3D: aba Cidades

## Pedido
Uma aba "Cidades" que muda o cenário para cidades famosas. Escolhas: Rio de Janeiro, São Paulo, Salvador, Brasília, Nova York, Paris, Tóquio e Londres; versão "mais fiel", com os pontos famosos em posições parecidas com as reais; tudo liberado desde o começo.

## Abordagens
1. Só trocar cores e prédios: simples, mas nenhuma cidade seria reconhecida pelos monumentos.
2. Mapa próprio por cidade sobre a grade de quarteirões (escolhida): posições relativas reais, mesma física e mesmo desempenho.
3. Mapas reais importados: pesado para celular e depende de dados de fora.

## Como funciona
- `cidades.js` guarda, por cidade, bairros, terreno (rio, mar, praia, parque, praça), cores e monumentos. A mesma lista de peças gera o desenho e a colisão.
- As distâncias são encurtadas; direções e vizinhanças seguem a geografia. Os monumentos são desenhos simplificados próprios.
- `core.js`: cada quarteirão pode ter várias caixas empilhadas ou suspensas; dá para escalar, contornar beiradas e passar por baixo.
- `modos.js`: 12 fases por cidade, cada uma terminando num monumento; recorde e estrelas separados.
- Mapas 0 a 4 são os biomas; 5 a 13, as cidades. O progresso antigo é mantido.

## Verificação
`npm test` cobre regras, trânsito, cabos em toda rua, colisão com os monumentos e um robô que termina as fases.

## Versão 1.6
- Teresina (mapa 13): rios Parnaíba e Poti e oito pontos famosos, com o Encontro dos Rios ao norte.
- No Passeio livre a energia da Turbina e da Rajada não acaba; o voo tem teto de cerca de 190 m. Na Corrida infinita e nas Fases nada muda.
