# Ashen Wild

Jogo de sobrevivência 2D pixel art (top-down) em Godot 4 + GDScript, seguindo o
Documento Mestre de Desenvolvimento. Este commit entrega a **base e o MVP jogável**.

## Como executar

1. Instale o **Godot 4.3** (ou compatível 4.x).
2. Abra o Godot, *Importar* e selecione a pasta deste repositório (`project.godot`).
3. Pressione **F5** (cena principal: `scenes/main.tscn`).

Testes sem janela (lógica de dados):

```
godot --headless -s res://tests/run_tests.gd
```

## Controles

| Ação | Tecla |
|---|---|
| Mover | W A S D |
| Correr | Shift (gasta energia) |
| Esquiva | Espaço (gasta energia, invulnerabilidade curta) |
| Atacar / colocar construção | Mouse esquerdo |
| Usar consumível do slot | Mouse direito |
| Interagir (baú, fogueira, bancada, cama, bolsa) | E |
| Inventário / fabricação | Tab (botão "Fabricar") |
| Girar construção | R |
| Remover construção (devolve item) | X |
| Selecionar atalho | 1-5 |
| Pausa / salvar / menu | Esc |

## O que está implementado (MVP)

- **Mundo procedural determinístico** por seed: terreno (água, areia, terra), 7 biomas
  (`data/biomes.json`), recursos por hash da posição, spawn seguro perto de floresta/campo.
- **Chunks** de 16×16 carregados/descarregados ao redor do jogador. Recursos coletados e
  construções são persistidos, então recarregar um chunk não restaura o que foi removido.
- **Jogador**: movimento 8 direções com velocidade normalizada, colisão por tiles (desliza
  pelas paredes), corrida, esquiva com i-frames, câmera suave.
- **Coleta**: árvores (machado), pedras (picareta), arbustos, cogumelos e fibras.
  Ferramentas perdem durabilidade e quebram.
- **Sobrevivência**: vida, fome, sede e energia. Taxas em `data/config.json`.
  Fome/sede em zero causam dano lento. Comida em `items.json` ("food").
- **Inventário**: 20 slots, pilhas por item, barra de atalhos, usar/trocar, descartar,
  organizar.
- **Fabricação**: receitas em `data/recipes.json` (sem código novo para adicionar). Estações
  `hand`, `campfire` e `workbench` exigem a estrutura por perto.
- **Construção**: pré-visualização verde/vermelha, validação antes de consumir o item,
  fogueira, bancada, baú (12 slots, persistido), cama (define respawn), parede e tocha.
- **Combate e IA**: criaturas com estados Idle/Wander/Investigate/Chase/Attack/Flee/Return/
  Hurt/Dead. Passivas fogem (coelho), neutras atacam se provocadas (javali), agressivas
  perseguem (slime, lobo). Drops e XP.
- **Progressão**: XP, níveis e pontos de atributo (Vitalidade e Força/Resistência com efeito).
- **Dia e noite**: 15 min de dia e 8 min de noite (configurável), escurecimento suave e
  horário no HUD.
- **Morte**: tela de morte, perda de 10% dos recursos (na bolsa no local), respawn no
  último descanso/ponto inicial. Ferramentas e progresso permanecem.
- **Save/load**: autosave a cada 3 min e ao anoitecer, salvar manual no menu de pausa.
  Gravação em arquivo temporário e troca atômica para evitar corrupção.

## Estrutura

```
scripts/
  core/      event_bus, game_manager (config + controles), save_manager, time_manager, data_loader
  items/     item_database (autoload), inventory, crafting_manager
  world/     game_world (chunks/persistência), world_generator, resource_node,
             structure, death_bag, placement_system
  player/    player, player_stats
  entities/  creature (máquina de estados)
  ui/        hud, inventory_panel, crafting_panel, chest_panel, pause_menu, main_menu
  main.gd    orquestra menus, mundo, painéis, pausa e salvamento
data/        config, items, recipes, resources, creatures, biomes (JSON)
tests/       run_tests.gd
```

## Status e limitações (honestidade sobre o que foi verificado)

- **Não executado dentro do Godot neste ambiente.** O código foi escrito e revisado
  estaticamente (JSON validado, referências entre autoloads/sinais conferidas, indentação
  verificada), mas ainda **não foi rodado na engine**. Ao abrir pela primeira vez, rode os
  testes headless e o jogo, e reporte qualquer erro do console.
- Arte é **placeholder** desenhado por código (`_draw`), pronto para trocar por sprites.
- Ainda **não implementado** do documento: áudio, clima (chuva/neve/neblina), agricultura,
  cozinha além da carne assada, poderes/magia, mapa com fog of war, diário, painéis de
  Personagem (C) e Mapa (M), dungeons/cavernas/ruínas, domesticação, armaduras e
  equipamentos extras além de ferramentas/armas na barra de atalhos, e drag & drop de itens
  (há troca por clique e organização).
- Escolhas de design tomadas por mim (ajustáveis em `data/`): fome/sede/energia, valores de
  dano e drops, receita de parede exigindo bancada, e a bolsa que concentra os recursos
  perdidos na morte.

## Próximos passos sugeridos

1. Rodar o projeto no Godot 4.3 e corrigir erros de console/compilação.
2. Substituir o placeholder por tiles e sprites 16×16 (TileSet/AtlasTexture).
3. Adicionar áudio separado em música, efeitos e ambiente.
4. Implementar clima, agricultura e poderes (Etapas 9 a 10 do documento).
