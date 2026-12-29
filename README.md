# Wild's World

**Jurado ao Selvagem.** Jogo de sobrevivência 2D em pixel art, com mundo aberto
procedural, vilas, chefes e construção. Roda direto no navegador, no PC e no celular.

**Jogar:** https://wesleyalisson067-dot.github.io/Meus-projetos-/

## Como jogar

| Ação | PC | Celular |
|---|---|---|
| Mover | W A S D (Shift corre) | Joystick à esquerda |
| Atacar, coletar, construir | Clique esquerdo | Atacar |
| Usar o item na mão | Clique direito | Usar |
| Interagir, falar, entrar em casas | E | Ação |
| Pulo de esquiva | Espaço | Pulo |
| Poderes | Q · R · T · G | Botões de poder |
| Inventário · personagem · mapa · pausa | Tab · C · M · Esc | Botões no topo |
| Atalhos · remover construção · dormir no chão | 1–5 · X · Z | Barra de atalhos |

## O que tem no jogo

- **Mundo infinito por seed**, com floresta, campos, floresta sombria, pântano, montanhas,
  deserto, neve e vulcão. Ruínas com tesouro.
- **Herói criado por você** (cabelo, pele, roupa, cachecol), com 10 animações. Armaduras e
  capacetes aparecem no corpo.
- **Sobrevivência:** vida, fome, sede e energia, ciclo de dia e noite, monstros à noite.
- **Fabricação** nas mãos, na bancada, na fogueira, na forja e na bigorna.
- **Equipamentos** de pedra, ferro, ouro, diamante e Cinzarita, o minério do vulcão e das montanhas, mais forte que diamante.
  Também há lança, adaga, clava, martelo, arco, besta e livro de fogo.
- **Mais de 30 criaturas** com IA. Os chefes são a Rainha Aranha, o Golem de Pedra, o Golem de Lava e o Dragão Vermelho.
- **Vilas** com moradores, guardas, ancião com missões, casas com camas e lojas
  (Mercearia, Ferreiro, Armazém) com preços em moedas.
- **Casa própria** que evolui até o nível 3, cerca e porteira para montar a base.
- **Plantação** com enxada e sementes. **Água:** balde, água salgada e panela na fogueira.
- **Poderes** que liberam com o nível: Investida, Escudo de Energia, Bola de Fogo e Onda de Choque.
- **6 saves** com nome personalizado, salvos no próprio navegador.

## Arquivos

```
index.html            redireciona para web/
web/ashen-wild.html   o jogo inteiro (HTML, CSS e JS num arquivo só)
web/index.html        página pública: cópia do jogo com as metas da prévia do link
web/assets/           sprites (atlas.png), spritesheet do herói e scripts que geram a arte
web/logo_top.png      arte do logo · web/og.png prévia do link no WhatsApp
```

Depois de editar `web/ashen-wild.html`, copie o conteúdo para dentro do `<body>` de
`web/index.html`.

Para testar localmente, rode `python3 -m http.server` dentro de `web/` e abra
`http://localhost:8000/ashen-wild.html`. Abrir o arquivo direto (`file://`) quebra parte da arte.

> As pastas `scripts/`, `scenes/`, `data/` e `tests/` e o `project.godot` são da primeira
> versão em Godot 4. Ela foi deixada de lado porque o Godot não roda em placas de vídeo sem OpenGL 3.3.
