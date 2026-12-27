# Frentes (cada agente cuida só da sua)

Pedidos do dono que valem para todos: mundo e personagens estavam feios; quer melhora grande e visível, gráficos bonitos,
coisas novas em tudo, qualidade "4K" para aparelho forte, e continuar rodando no celular. Pode haver mudanças pela metade
de quem começou antes de você (`git diff -- <arquivo>`): aproveite se estiver boa.

1. ROSTO E PELE — js/gente/aparencia.js, aparencia_rostos.js, pessoa.js (pele, olhos, rosto, pessoa.arma), assets/corpo/pele, olho.
   Rostos bonitos e realistas, muitos estilos de gente (idades, etnias, cicatrizes). Procure bases e texturas CC0/CC-BY melhores.
   `pessoa.arma` deve usar a mão certa: `ARMAS[id].mao` e `.par`.
2. CORPO E ARTICULAÇÕES — js/gente/corpo.js, anim_rig.js, assets/corpo (corpo, lod, extra). **URGENTE, antes de tudo:** no jogo
   (`index.html?direto`, humano) o personagem sai quebrado: braços sumidos, pés deformados. Ache a causa, onde estiver, corrija e
   encerre o turno com relatório e foto de corpo inteiro (o líder retoma você). Depois: proporções de jogo AAA (7,5 a 8 cabeças)
   e articulações que dobrem sem estrangular (ombro, cotovelo, punho, quadril, joelho).
3. CABELO E BARBA — js/gente/aparencia_pelos.js e texturas. Denso, macio, sem serrilhado nem barba pontilhada, mais estilos medievais.
4. ROUPAS E ARMAS — js/gente/roupas.js, roupas_dados.js, tecido.js, armas.js, assets/pecas. Camadas, cintos, fivelas, costura,
   trama, desgaste, couro e metal convincentes; nada de pele atravessando.
5. ANIMAÇÃO — js/gente/animacao.js, anim_banco.js, anim_mat.js, anim_lista.js, assets/anim, ferramentas/anim_*. Preserve: postura
   ereta, braços sempre um pouco dobrados, mãos nas pernas ao agachar. Melhore partidas, paradas, giros, corrida sem escorregar,
   golpes com peso; `ataque_espada_3` e `pesado_espada` chegam depois da janela de dano.
6. POVOS JOGÁVEIS — js/gente/povos.js, assets/povos, ferramentas/povos_*. Minotauro, lupino, elfo e anão bonitos primeiro
   (cabeça de animal com forma real, pelo, chifre, casco), depois os outros. Não pode afetar o humano.
7. FLORESTAS — js/mundo/flora.js, flora_mat.js, assets/mundo/flora. O dono: "só uma parte funciona, as outras estão bugadas".
   Fotografe muitos pontos de todas as regiões, teleportando e andando; corrija árvore flutuando ou enterrada, copa achatada como
   cogumelo ao fundo, bloco que não carrega, área pelada. Mais bosques, mato, arbustos e flores nas regiões abertas.
8. RELEVO E ÁGUA — js/mundo/terreno.js, agua.js, assets/mundo/terreno, ferramentas/terreno_*. Mundo está plano: colinas, vales,
   barrancos e afloramentos nas regiões abertas e perto da saída, sem quebrar platôs de lugares nem estradas; chão nítido; rios e lagos.
9. PEDRAS, RUÍNAS E DETALHES — novo js/mundo/detalhes.js, assets/mundo/detalhes. Penhascos, ruínas, acampamentos, carroças, cercas,
   baús, por região, com instancing e colisão; fora de estrada, água e lugares. `new Detalhes({cena,terreno,q,fisica}); carregar(prog); atualizar(dt,camera,foco)`.
10. LUZ, CLIMA E GRÁFICOS — js/mundo/ceu.js, clima*.js, pos.js, js/qualidade.js. Manhã, tarde e noite visíveis (dia inteiro em ~20 min,
    noite com lua e estrelas) e clima que muda (sol, nublado, chuva, tempestade, neblina, neve). Nível `ultra` com resolução nativa até
    3840 px. Contorno de luz nos personagens, sombras suaves, névoa, raios de sol. Fotos de 4 horas e 3 climas.
11. CIDADES — js/mundo/construcoes_b.js, lugar_*.js, assets/mundo/construcoes_b. Bloco preto grande na rua de Valdouro (olhando ao norte,
    q media, pos ligado): corrija. Depois revise e melhore as vilas dos outros povos.
12. FORTALEZA E MASMORRA — js/mundo/kit.js, construcoes_a.js, construcoes.js, assets/mundo/kit. Erro de shader "uTempo redefinition"
    (iluminarLocal): dê prefixo aos uniforms. Faixa de água estranha na saída. Ande da cela até a saída no jogo e conserte bloqueios.
13. ANIMAIS E CAÇA — js/feras/ (menos monstros/), assets/feras/mamiferos, novo js/fauna.js. Há GLBs de cavalo, cervo, javali, lobo, rato
    e urso. Animados, nascem por região, fogem ou atacam (classe Ser de js/ia.js aceita fera), dão carne e couro pelas regras, cavalo
    montável. `new Fauna(J); carregar(); atualizar(dt)`.
14. MONSTROS — js/feras/monstros/, assets/feras/monstros, ferramentas/feras_b_*. Feche lagarto de lava e o dragão Vorhaz; mais 2 ou 3 originais.
15. HISTÓRIA — js/rpg/historia.js, personagens.js. Trama envolvente, falas melhores, cartas e inscrições no mundo, abertura. testes/rpg.mjs passa.
16. MISSÕES NO MUNDO — js/historia_mundo.js, js/rpg/missoes.js, regras.js. Jogue o prólogo de verdade e conserte o que trava; missões fora da
    história e contratos de caça, marcadores, recompensas, salvar e continuar. testes/rpg.mjs passa.
17. COMBATE E CONTROLE — js/combate.js, jogador.js, camera.js, parkour.js. Atacar, aparar, arco com mira (`userData.puxar`, `flecha` em
    armas.js), escalar; câmera que não atravessa parede nem árvore. testes/jogador.mjs passa.
18. EFEITOS — js/fx/ (classe Fx do CONTRATO). Rastro, faísca, poeira, sangue moderado, poderes, flechas com `aoAcertar(ent, ponto)`.
19. SOM — js/som/, assets/som (classe do CONTRATO). Passos por solo, armas, animais, ambiente por região, música medieval original ou CC0.
20. INTERFACE — js/ui/, assets/ui. HUD e telas mais bonitos em 844x390, botão de interagir com texto, minimapa, avisos de missão,
    mochila com itens de caça, opção de qualidade incluindo `ultra`, tela de carregamento.
