# Wildsworn (antes "Ashen Wild"): resumo do projeto (para continuar em outra conversa)

## O que é
Jogo de sobrevivência 2D em pixel art, feito a partir do "Documento Mestre" do usuário
(Wesley). Começou em Godot 4, mas o Godot não roda no PC dele (placa de vídeo sem
OpenGL 3.3), então o jogo jogável é uma **versão web em HTML/JavaScript (canvas)**.

## Onde está
- Repositório: `wesleyalisson067-dot/Meus-projetos-`, branch **`ccr-ed528719-slj1pf`**
- Jogo web (fonte principal): `web/ashen-wild.html`, um arquivo só, com CSS e JS embutidos
- Página pública: `web/index.html` (cópia de `ashen-wild.html` com `<!doctype>`/`<head>`).
  **Sempre regenerar depois de editar o `ashen-wild.html`** (trocar o conteúdo entre `<body>` e `</body>`).
- Arte: `web/assets/atlas.png` (sprites recortados das imagens de conceito do usuário),
  `web/assets/heroi_spritesheet.png` + `.json` (10 poses do herói), `web/logo.png`, `web/biomes.jpg`
- Scripts que geram o atlas: `web/assets/build_assets.py`, `web/assets/seg.py`
- Versão Godot antiga (não usada): `project.godot`, `scripts/`, `data/`, `scenes/`, `tests/`

## Links
- **Público (WhatsApp):** https://wesleyalisson067-dot.github.io/Meus-projetos-/
  (GitHub Pages ativado pelo usuário a partir da branch acima, pasta raiz)
- Artifact no Claude (privado, já com o nome Wildsworn): https://claude.ai/artifact/4DVr92Nf4wrJq8JWL6Np9n
  (publicar com a ferramenta Artifact usando `file_path` = `web/ashen-wild.html` e
  `files` com `assets/atlas.png`, `logo_top.png` e `og.png` quando mudarem)

## Sistemas prontos
- Mundo procedural infinito por seed, com chunks e biomas grandes: floresta, campos,
  floresta sombria, pântano, montanhas, deserto, neve, vulcão e místico. Ruínas com tesouro.
- Herói com a arte do usuário e 10 animações; armaduras recolorem o sprite (ficam no corpo).
- Capacetes desenhados na cabeça a partir da arte de referência do usuário (`web/assets/capacetes/referencia.png`),
  embutidos no HTML em `HELM_ART`: capuz de couro, ferro (viseira), ouro, diamante e cinzarita. Guardas usam o de ferro.
- Criação de personagem (cabelo, pele, roupa, cachecol) ao iniciar um novo jogo.
- 6 espaços de save no `localStorage`, com nomes personalizados (Nomear/Renomear).
- Sobrevivência: vida, fome, sede e energia; dia e noite (15/8 min); monstros noturnos.
- Coleta, inventário de 20 espaços, fabricação por estação (mãos, bancada, fogueira, forja, bigorna).
- Ferramentas e armas de pedra, ferro, ouro, diamante e Cinzarita (minério do vulcão);
  lança, adaga, clava, martelo, arco, besta, livro de fogo.
- Armaduras de couro, ferro, ouro, mística, sombria, diamante e cinzarita.
- Criaturas com IA e mais de 30 tipos, incluindo chefes: dragão, golem de lava, lich e rainha aranha.
- Vilas: praça, poço (água doce), tochas, casas com interior e camas, lojas
  (Mercearia, Ferreiro, Armazém) com preços realistas em moedas, guardas, ancião com missões.
- Casa própria com interior, baú e melhoria até o nível 3; cama de lã; dormir no chão (Z).
- Plantação (enxada, sementes de trigo e cenoura, colheita, pão); balde, água salgada, panela.
- Menu no tema da capa. O nome do jogo agora é **Wildsworn** ("Jurado ao Selvagem"): logo em HTML (`logo_top.png` + texto) e `og.png` como prévia do WhatsApp.

## Como testar
Servir a pasta com `python3 -m http.server` e abrir com Playwright (Chromium já instalado).
O jogo expõe `window.__aw` para testes (`S` = estado, `R` = runtime, `gen`, `primary`, `interact`...).
Não testar via `file://`: o canvas fica "tainted" e o `toDataURL` falha.

## Observações
- Commits sem identificador de modelo; terminar com `Claude-Session: <link>`.
- O usuário fala português e prefere respostas simples, passo a passo, com fotos da tela.
- Ideias ainda não feitas: perspectiva isométrica (exigiria arte nova), tosquiar ovelhas,
  mais poderes/magias, casas e torres extras, ilha celestial, costa com palmeiras.

## Mudanças recentes
- Chão gerado aos poucos (sem travar no celular) e pedaços distantes liberados da memória.
- Preços do Ferreiro rebalanceados (pedra ~15, ferro ~45-80, ouro ~95-165, diamante ~190-320) e materiais na mesma
  proporção (barra de ferro 10, barra de ouro 22, diamante 45, cinzarita 160, couro 4).
- Minérios: carvão (montanha, neve, vulcão), ferro (montanha, neve), ouro (montanha, deserto; picareta de ferro),
  diamante (montanha, vulcão; picareta de ouro), cinzarita (vulcão e, mais rara, montanha; picareta de diamante).
- Música de fundo de orquestra (CC0, OpenGameArt) em `web/assets/music/` (créditos em CREDITOS.txt): 3 de dia,
  2 calmas à noite, troca com esmaecer, começa no primeiro toque e obedece o botão Som da Pausa.
  Ao publicar o Artifact, incluir `assets/music/*.mp3` em `files`.
- `__aw.DATA` expõe as tabelas e funções do jogo para os testes automáticos.
- Removidos: Terras Místicas, Cristal Místico, Elmo/Armadura Mística, Elmo Sombrio, Lich e espíritos (saves antigos são convertidos).
- Minimapa abre o mapa ao tocar (sem botão Mapa). Ícones novos de couro, pão, corda, cenoura e sementes.
- Bônus dos capacetes (`HELM_BONUS`): couro +8% velocidade, ferro −10% dano corpo a corpo, ouro +15% crítico,
  diamante −50% dano à distância, cinzarita −60% dano de fogo.
- Poderes (`POWERS`), liberados por nível: Investida (nv 3, Q), Escudo de Energia (nv 5, R), Bola de Fogo (nv 8, T),
  Onda de Choque (nv 12, G). Botões acima da barra (no celular, acima dos botões de ação). Dano cresce com o nível.
- Recolher construções: E em cerca/muro/tocha recolhe; bancada, forja, bigorna, fogueira e baú têm botão
  "Recolher" no painel; X no teclado; botão "Recolher" no celular. Itens voltam ao inventário.
- Fabricar tem animação (barra "Fazendo…", marteladas, faíscas e o item subindo) e leva ~0,8 s.
- Criação de personagem: nome do herói, prévia animada com poses, botão Aleatório, mais cores.
- Mundo vivo: árvores e plantas balançam com o vento, água com reflexos, folhas voando, areia com vento no
  deserto, neve, brasas no vulcão, vaga-lumes à noite; minimapa com relevo e árvores.
- Poderes com rastro, anéis de impacto e bola de fogo maior; animais respiram, pulam ao andar e pastam.
- Casas novas: Chalé de Telhado Azul, Casa de Telhas e Casarão com Torre.
- Sua vila (`S.myVillage`): Bandeira da Vila (bancada) perto da sua casa -> funda a vila; moradores chegam
  com o tempo e constroem casas, plantação, poço, moinho, lojas e torre (`VPLAN`). Tartaruga nos pântanos.
- Visual do mundo no estilo do vídeo de referência do usuário: grama verde-oliva pontilhada com manchas de terra,
  água verde-azulada escura com marquinhas de onda, praia de borda orgânica, árvores com folhagem texturizada e bétulas.
- Sistema de vila completo (`S.myVillage`): moradores (`v.res`) com profissão (agricultor, construtor, lenhador,
  minerador, ferreiro, guarda) escolhida no painel da bandeira; fome (1 comida/dia; 1 dia sem comer = devagar,
  2 = para, 4 = vai embora); felicidade (comida, casas, poço, segurança); depósito temporário (60 de cada item,
  400 com o Casarão); obras em etapas com materiais levados pelos construtores (`VPLAN`, `VCOST`, `workerAI`);
  fila de expansão depois das 12 obras. Código do criador (`creatorGift`) vem da outra conversa: manter.
- PENDENTE: o usuário pediu mundo 3D (voxel, câmera em 3ª pessoa). Isso exige reescrever o jogo (ex.: Three.js).


## Visual (decisão: continuar em 2D)
- Árvores, arbustos e pedras agora usam o Idylwild's Foliage Pack (CC0), recoloridas por bioma; créditos em web/assets/music/CREDITOS.txt.
- Chão com flores, cogumelos e pedras pequenas; água com espuma na margem, vitórias-régias, peixes saltando, borboletas e pássaros.
- O item pendente do mundo 3D foi descartado: o jogo continua em 2D.


## Livro do Sobrevivente
- Botão Livro (ou tecla B): capa de couro, páginas de papel, índice clicável e páginas que viram. Conteúdo gerado das receitas e itens reais do jogo (bancadas, comida, armas, construções, poderes, biomas, vilas, criaturas).


## Mundo: níveis, veios e vulcões
- Criaturas só aparecem quando o nível do jogador chega ao mínimo de cada uma (CLVL). Chefes dos vulcões: Golem de Lava (nível 12) e Dragão (nível 15), um por vulcão.
- Minérios nascem só em veios (ORE_ZONES): carvão, ferro, ouro, diamante. Cinzarita só na borda da cratera dos vulcões.
- Vulcões dentro das Terras Vulcânicas, com cratera de lava que queima.
