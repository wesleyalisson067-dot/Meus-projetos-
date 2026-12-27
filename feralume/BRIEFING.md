# FERALUME — briefing completo do projeto

Leia tudo antes de começar. Responda em português do Brasil, em linguagem simples.
Os trechos marcados **[PEDIDO]** vieram do dono do jogo e mandam. Os marcados **[SUGESTÃO]** foram propostos pelo assistente anterior e podem mudar.

## 1. Resumo
**[PEDIDO]** RPG 3D de mundo aberto, o mais realista possível (hiper-realista), com cara de jogo profissional, prazo máximo de 4 dias a partir de 25/12/2026.
**[SUGESTÃO]** Nome provisório: FERALUME — A Queda do Rei Voraz. Roda no navegador, com prioridade para celular Android (o dono usa celular), em Three.js 0.170.

**Estado real: não há jogo jogável.** Existem um motor de escultura 3D e uma primeira versão do personagem. Mundo, criaturas, efeitos, telas, missões e combate não foram começados.

## 2. Pedidos do dono, nas palavras dele
Mantidos como foram escritos (alguns vieram de ditado por voz).

1. "vamos criar um nesse estilo aqui de com criaturas assim com os personagens mais bem feitos possível [...] tá aí todos os estilos que eu mandei se baseia neles e faz o jogo mais massa possível criar um personagem pra criar no jogo colocar roupa procura estilos legais e bem legais mesmo"
2. "Crie como se fosse um profissional que esse jogo pronto no máximo até daqui a 4 dias e quero ultra bem feito e incrível"
3. "Faça um personagem, aí coloca pra escolher roupa cabelos diferentes cor do corpo olhos e tudo e cria um mundo gigante e com várias criaturas no estilo das que eu mandei só estilo e mais realista que elas pra ficar incrível"
4. "O efeitos de ataque pesquisa em sites grátis pra pegar os mais massa possível os poderes e tudo, a história vai ser assim vc foi capturado com vários outros homens e criaturas porque um rei dominou o mundo aí vc consegue se soltar e corre é quase é pego [...] vc vai fazer uma aba pra aprender poderes ablidades vai derrotar pessoas e conseguir armas coisas roupas itens e o mundo é mundo aberto vc pode andar por onde vc quiser e crie as missões, aí a pessoas pode escolher o que quer ser casador rastreador ou varetas outra funcones [...] vou te mandar as referências de personagem e pessoas do mundo aí vc pega o blender e cria mais e também eles tem que ter movimento natural articulações em todas as partes pra parecer real de verdade [...] quero tudo bem desenhado e bem feito e inacreditável [...] mais personagens baseados nesses aí que eu te mandei, nesse estilo aí, vai ser os personagens do jogo, com movimentação normal. Eu quero o máximo possível de realismo na movimentação e tudo."
5. "Eu quero o mais realista possível [...] Pegue mais agentes, eu quero mais agentes trabalhando em cada área, para construir cada parte do mundo, para ficar ultra mega realista."
6. "Eu quero que esse jogo fique hiper realista."

## 3. Requisitos tirados dos pedidos
- [ ] Criador de personagem: roupa, cabelos diferentes, cor do corpo, olhos "e tudo"
- [ ] Roupas em estilos variados e bonitos
- [ ] História: captura pelo rei, fuga, quase ser pego, depois mundo aberto
- [ ] Mundo gigante e livre para andar
- [ ] Várias criaturas originais, mais realistas que as dos vídeos
- [ ] Povos e personagens no estilo das imagens, e mais além deles
- [ ] Escolha de função: caçador, rastreador e várias outras
- [ ] Aba para aprender poderes e habilidades
- [ ] Derrotar pessoas e ganhar armas, roupas e itens
- [ ] Missões
- [ ] Efeitos de ataque de alto nível, usando recursos grátis
- [ ] Blender para criar os personagens
- [ ] Movimento natural, com articulações em todas as partes
- [ ] Vários agentes, um por área

Regra: vídeos e imagens são referência de **estilo**. Não copiar criaturas, personagens, nomes nem logos.

## 4. Referências (pasta referencias/)
`quadros/` tem 8 quadros de cada vídeo numa imagem só, para quem não abre vídeo.

| Arquivo | O que aproveitar |
|---|---|
| 1_tornado_vento | Tornado em camadas translúcidas, fios de vento em espiral, folhas girando, anel de ondas na base, céu escuro |
| 2_criaturas_a, 3_criaturas_b | Silhueta forte, cabeças grandes, garras, dentes e chifres, olhar bravo, paleta de 2 a 3 cores com brilho |
| 4_lanca_de_raio | Câmera do alto, cena noturna, carga da lança, arremesso perfurante, clarão com ramificações |
| 5_impacto_quebra_chao | Placas do chão levantando em linha, destroços, espinhos pretos no quadro do impacto |
| 6_golpes_arco_de_luz | Rastro branco em arco, giro no ar, poses exageradas, peso no golpe |

`personagens/`: fantasia sombria realista, couro com fivelas, aço gasto, filetes dourados, capas rasgadas, luz de estúdio. Povos mostrados: cavaleiro humano, arqueira, mago, elfo, anão, centauro, sátiro, harpia, naga, sereia, tritão com tridente, grifo, minotauro, lobisomem, homem-leão, Anúbis, banshee, demônia, paladino encapuzado, feiticeiro sombrio.

## 5. O que já existe no código
### game/js/forge.js — motor de escultura (funcionou nos testes)
- `Sculpt(bones, {k, cell, ks, kc, ao, paint})`: une formas por campo de distância e gera malha com pesos de osso, cor e sombreamento assado.
  - Orgânico: `ell` (elipsoide), `cap` (cápsula afilada), `neg:1` recorta, `m:1` espelha L para R.
  - Rígido: `geo`, `horn` (chifre, garra, dente), `shard` (cristal), `leaf` (pena, lâmina), `eye`, `web` (membrana de asa).
  - `front(x,y)` acha a superfície do rosto; `decal()` assa a pintura numa textura frente/costas; `build()` devolve a geometria.
- `skinMat(tipo, opções)`: material PBR com relevo triplanar. Tipos: skin, fur, scale, rock, cloth. Tem brilho, contorno de luz, clarão ao ser atingido e dissolução.
- `Rig`: esqueleto com rotação identidade no repouso, poses em espaço do modelo e IK de dois ossos.
- `skinned(geo, mat, rig)`: cria a malha com esqueleto.

### game/js/hero.js — personagem, 1ª versão
15 cabelos, 9 partes de cima, 6 calças, 5 calçados, 9 acessórios de cabeça, 5 de costas, 6 armas, 6 elementos, barba, marcas no rosto, orelhas, tamanho e cor dos olhos. Tem `Cloth` (capa, cachecol e abas simulados) e `Hero.pose()` com parado, andar, correr, pular, planar, nadar, montar, 4 golpes, carga e magia.

**Testado:** quatro personagens parados, com capturas de tela.
**Não testado:** toda a movimentação e o desempenho em celular.
**Peso:** cerca de 115 mil triângulos por personagem, pesado demais para celular.

Defeitos vistos: aparência de boneco; cabelo longo abrindo como guarda-chuva; pele atravessando a roupa nos braços; armadura com bordas borradas; mechas coloridas manchadas no black power.

### Rodar o teste
```
cd t && npm install && python3 h1.py
```
Precisa de Python com Playwright e do Google Chrome em /usr/bin/google-chrome (ajuste em run.py). Gera a.png, b.png e f0 a f2.png.

## 6. Recursos grátis encontrados
| Recurso | Onde | Licença | Situação |
|---|---|---|---|
| Corpo humano com alvos de rosto e corpo, esqueleto e pesos | github.com/makehumancommunity/makehuman, pasta makehuman/data | Recursos CC0; código do programa AGPL | Baixou e foi inspecionado |
| Animações Quaternius (UAL 1 e 2) | github.com/IAFahim/humanoid-clips | CC0 | Baixou, 86 clipes listados no Blender |
| Texturas de efeitos da Kenney | github.com/Calinou/kenney-particle-pack | Textura CC0 segundo a página da Kenney | Baixou, conferir LICENSE.txt |
| Blender em Python | `pip install bpy` | GPL (ferramenta) | 5.3.1 funcionou no Python 3.13 |

Evitar github.com/dmaugis/makehuman-py3-assets: as texturas não baixaram e os arquivos trazem AGPL.

Clipes úteis: Idle, Walk, Jog, Sprint, Roll, Jump (início, meio, pouso), Crouch, Swim, Sword_Attack, Sword_Regular_A/B/C, Sword_Heavy_Combo, Sword_Block, Sword_Dash, Shield, OverhandThrow, Spell_Simple, Punch, Hit_Chest, Hit_Head, Hit_Knockback, Death01, Chest_Open, PickUp, Consume, Sitting, Fixing_Kneeling, NinjaJump, Slide, ClimbUp, Interact, Idle_Talking, Idle_FoldArms. Não há clipe de arco nem de quatro patas.

### Dados do MakeHuman
- base.obj: 19.158 vértices; corpo = vértices 1 a 13.380 (13.378 faces de 4 lados). Os cubos `joint-*` dão a posição das juntas e acompanham os alvos.
- `helper-tights` e `helper-skirt` servem de base para roupa justa e saiote. Não exportar `helper-genital`.
- Alvos: macrodetails (sexo, músculo, peso, altura), nose, mouth, eyes, chin, cheek, ears (inclui pontuda), head, eyebrows, neck, torso.
- Pesos: rigs/default_weights.mhw (139 ossos), a reduzir para o esqueleto do jogo.

### Plano para os humanos [SUGESTÃO]
1. No Blender, aplicar os alvos, reduzir os ossos e gerar versões de menos triângulos.
2. Exportar corpo base mais diferenças de forma compactadas, para o criador mexer em rosto e corpo ao vivo.
3. Passar os clipes para o esqueleto novo. Com ossos em identidade no repouso, a rotação no mundo é `Q = A * inversa(R) * C`, onde A é a rotação animada do osso original, R a de repouso, e C alinha a direção do osso novo à do original. Ajustar o quadril pela proporção das pernas.
4. Fazer roupas a partir do próprio corpo, afastando a superfície, para acompanhar qualquer forma. Somar ombreiras, fivelas e cintos esculpidos.
5. Pintar pele (poros, manchas, lábios, barba) e cabelo em cartões com transparência.
6. Povos híbridos: tronco humano com cabeça, chifres, asas, cauda ou corpo de fera feitos no forge.js.

## 7. Desenho do jogo [SUGESTÃO]
**Povos:** humano, elfo, anão, sátiro, centauro, harpia, naga, leonino, lupino, minotauro, chacal, demônio, banshee, celestial.

**Classes:** caçador, rastreador, guerreiro, mago, assassino, guardião, xamã, bardo.

**Poderes:** tornado, lança de raio, meteoro, estacas de gelo, onda, passo sombrio, correntes, domo de luz, cura, grito, salto que quebra o chão, chuva de flechas, corvos, raízes, marca do caçador, nova de fogo, raio em cadeia, lobo espectral. Elementos: vento, raio, fogo, água, sombra, luz.

**Mundo, cerca de 4x4 km:**
- Regiões: campina, floresta, picos, terra em brasa, deserto, pântano, costa.
- Lugares: masmorra (início), fortaleza do rei, refúgio rebelde, aldeia élfica, forja dos anões, acampamento centauro, templo naga, necrópole, porto, ninho das harpias, caldeira dos minotauros, 6 ou mais postos de soldados, 6 altares de poder.
- Sistemas: dia e noite, clima, água, lava, vegetação com vento.

**Criaturas:** 12 a 14 originais, incluindo grifo que voa, cavalo, lobo gigante, urso-tartaruga musgoso, lagarto de lava, serpente do pântano, escorpião de cristal e o dragão final Vorhaz.

**História:**
1. Cela na masmorra, com homens e criaturas presos. Criação do personagem.
2. Soltar as correntes, correr pelo corredor, quase ser pego pelos guardas.
3. Refúgio rebelde: escolher a função e aprender o primeiro poder.
4. Ganhar o apoio dos povos, tomar postos e despertar os altares.
5. Invadir a fortaleza e enfrentar o rei e o dragão.

**Outros sistemas:** níveis, atributos, árvore de habilidades por classe, inventário com raridade, saque de inimigos e baús, loja, domar e montar criaturas, contratos, mapa, salvar o jogo.

**Controles:** no celular, analógico à esquerda, câmera arrastando à direita e botões de ataque, esquiva, pulo e poderes. No computador, WASD e mouse.

## 8. Divisão entre agentes e contrato [SUGESTÃO]
Unidades em metros, y para cima, personagem olhando para +z, cerca de 1,8 m. Cada agente só edita os próprios arquivos; em forge.js só acrescenta.

| Agente | Arquivos |
|---|---|
| Mundo | world.js, assets/mundo |
| Criaturas | beasts.js, racas.js |
| Efeitos e som | fx.js, audio.js, assets/fx |
| RPG e telas | data.js, regras.js, ui.js, ui.css |
| Líder | human.js, game.js, index.html |

- **World**: `load(progresso)`, `update(dt, camera, foco)`, `height(x,z)`, `normal(x,z,out)`, `water(x,z)`, `lava(x,z)`, `biome(x,z)`, `collide(pos, raio, alt)`, `floor(x,z,y)`, `camClip(alvo, cam)`, `poi[]` com pontos de npc, inimigos e baús, `mapCanvas(n)`, `time`, `sun`, `wind`, `abrir(id)`, `setWeather(tipo)`.
- **Beast**: `SPECIES`, `preload(ids)`, `new Beast(id, {escala, alfa, seed})`, `update(dt, {vel, atk, hit, morto, voando, olhar, giro, ground})`, `seat`, `setHit`, `dispose`.
- **racas**: `cabeca(tipo)`, `chifres(tipo)`, `orelhas(tipo)`, `rabo(tipo)`, `CorpoCavalo`, `CaudaNaga`, `AsasPena`.
- **FX**: `rastro(chave, base, ponta, cor)`, `impacto(pos, dir, opções)`, `magia(nome, {pos, dir, alvo, cor, altura, aoAcertar})`, `flecha`, `poeira`, `ambiente`, `telegrafo`, `dissolver`, `shake`.
- **som**: `iniciar`, `tocar`, `musica`, `bioma`, `passo`, `ouvinte`.
- **Pessoa(cfg)**: corpo, roupa, arma e clipes, usada pelo herói, NPCs e inimigos.

Metas no celular: 30 quadros por segundo ou mais, até 350 mil triângulos no cenário e 180 chamadas de desenho, feras com até 14 mil triângulos (dragão até 30 mil), download total em torno de 15 MB.

## 9. Ordem de trabalho [SUGESTÃO]
1. **Decidir a tecnologia com o dono.** O navegador no celular permite um visual bonito, mas não hiper-realismo de console. Se isso for o mais importante, comparar com Unreal ou Unity, que exigem um computador.
2. Fechar o contrato e abrir os agentes.
3. Fazer um trecho jogável: criar personagem, fugir da masmorra, vencer um soldado, pegar a roupa dele e sair no mundo aberto.
4. Mostrar ao dono e ajustar o visual.
5. Expandir regiões, povos, criaturas, classes e missões.
6. Testar em celular de verdade, otimizar e publicar.

Cada etapa só conta como pronta depois de rodar, ser vista em captura de tela e corrigida. Anotar a origem e a licença de tudo em game/CREDITOS.md.
