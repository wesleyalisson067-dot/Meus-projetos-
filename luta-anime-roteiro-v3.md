# Luta de anime — Roteiro v3 (geração por IA no vidIQ, ~70 s)

**Título:** "A espada que não quebra" · **Formato:** vertical 9:16 · **Modelo:** MiniMax H3 (4–5 s por clipe) · **Idioma das falas:** português (legendas por cima na edição)

## 1. Personagens (iguais às fichas do usuário — usar como `ingredients`)
- **KAEL, o Cavaleiro:** armadura de aço prateada, elmo fechado com viseira em fenda e crista pontuda, ombreiras com espinhos, capa vermelha rasgada, espadão de duas mãos, escudo grande de aço com brasão. Pesado, firme, golpes largos.
- **RYO, o Guerreiro:** cabelo preto bagunçado, olho direito vermelho que brilha, capa/casaco preto com forro vermelho e símbolo vermelho nas costas, ombreiras e caneleiras de aço escuro, katana negra longa. Rápido, imprevisível; usa aura roxa quando se enfurece.
- Bloco fixo de estilo (colar em TODO prompt): `90s-2000s anime, hand-drawn cel animation look, bold ink outlines, dramatic lighting, high-quality fight choreography, fast fluid motion, smear frames, speed lines, vertical 9:16, same character design as reference images`
- Bloco "negativo" (colar no fim): `no text, no subtitles, no logo, no extra characters, characters stay consistent, no morphing armor`

## 2. Cenário e arco
Ruínas de um castelo ao entardecer → anoitece com chuva → clímax no pátio quebrado sob a lua. A luz muda junto com a luta (laranja → azul/roxo).
**Arco:** Kael domina (Ryo apanha) → Ryo se levanta, esquiva tudo → Ryo ativa a aura e vira o jogo → duelo final → Kael respeita o rival. Nenhum golpe se repete: cada clipe tem um ataque/esquiva diferente.

## 3. Lista de planos (16 clipes · ~4,4 s em média)
Regra de continuidade: o último quadro de cada clipe vira o `startFrameUrl` do seguinte (quando for corte contínuo). Os cortes secos (✂) começam com imagem de referência nova.

| # | Tempo | Plano / câmera | Ação (prompt resumido) | Fala (legenda) |
|---|---|---|---|---|
| 1 | 0:00 | Plano geral baixo, travelling lento | Ruínas ao pôr do sol, vento nas capas; Kael à esquerda, Ryo à direita, 20 m entre eles; poeira rola entre os dois | — |
| 2 | 0:04 | Close extremo no olho | Ryo levanta os olhos, o olho vermelho acende; fios de cabelo balançam | "Já acabou?" |
| 3 | 0:08 | Close no elmo, câmera gira | Kael crava a espada no chão, aperta o punho, faíscas na lâmina | "Ainda não! Esta espada não quebra!" |
| 4 | 0:12 | Câmera lateral acompanhando (tracking) | Kael investe correndo, pesado, a terra explode a cada passo; Ryo permanece imóvel | — |
| 5 | 0:16 | Plano médio, câmera baixa | Golpe vertical de cima: Ryo desvia por centímetros com giro; a lâmina racha o chão; onda de poeira | — |
| 6 | 0:20 | Plano médio rápido, whip-pan | Ryo contra-ataca em 3 cortes seguidos (horizontal, diagonal, estocada); faíscas nas placas da armadura; Kael recua bloqueando | — |
| 7 | 0:25 | Plano americano, câmera tremendo | Kael responde com **golpe de escudo**; Ryo é lançado e atravessa uma coluna | — |
| 8 | 0:29 | Plano baixo no chão | Escombros caem; Ryo no chão, cospe sangue, mão agarra a terra | "Isso... é tudo?" |
| 9 | 0:33 | Câmera orbitando 180° | Kael avança e dá **chute** no peito de Ryo; ele rola e se apoia num joelho | — |
| 10 | 0:37 | Plano subjetivo (POV Ryo), depois contra-plongée | Kael levanta o espadão para o golpe final; contra a luz do sol, silhueta enorme | "Fique no chão." |
| 11 | 0:41 | Close no punho e no peito | Chuva começa; Ryo para a lâmina com a mão; **a aura roxa explode** ao redor dele; olho vermelho em chamas | "Ainda... não." |
| 12 | 0:45 | Plano geral, câmera recua rápido | Onda de choque roxa abre cratera; capa de Kael balança; pedras flutuam | — |
| 13 | 0:49 | Plano de ação, câmera acompanha em arco | Ryo some e reaparece atrás de Kael (rastro roxo); **corte nas costas**; faíscas; Kael cambaleia | — |
| 14 | 0:54 | Plano aéreo → rasante | Ryo salta sobre o escudo, **giro no ar** e estocada; Kael bloqueia, ambos deslizam para trás | — |
| 15 | 0:58 | Plano médio, câmera lenta → rápida | Troca final de golpes, 5 impactos diferentes; lâminas cruzadas rosto a rosto, faíscas; Kael quebra o escudo, Ryo perde a capa | — |
| 16 | 1:03 | Plano aberto, lua cheia | Um último corte em câmera lenta; as duas lâminas param a centímetros; o elmo de Kael racha e cai; ambos arfando, chuva cessando | "Você... é forte." / "Acabou." |

(Total ≈ 70 s depois dos cortes; cada plano pode ser aparado a 3–5 s na edição.)

## 4. Modelo de prompt (exemplo — plano 5)
`Medium low-angle shot. A heavy silver-armored knight with a closed helm, red torn cape and a two-handed greatsword brings a vertical overhead slash down; a black-haired swordsman with one glowing red eye, black cloak with red lining, black katana, spins out of the way by inches, the blade cracks the stone floor, dust shockwave, smear frames. Sunset ruins background. [bloco de estilo] [bloco negativo]`

## 5. Edição final (ffmpeg / vidIQ compose)
- Cortes de 1–2 s dentro dos clipes mais longos; **punch zoom** em cada impacto; *whip transitions* entre os planos 6–7, 13–14.
- Velocidade: rampas (lento no clímax 16, rápido nos 6, 13 e 15).
- Som: trilha tensa que sobe até o 11; efeitos de impacto/whoosh/chuva/trovão; voz opcional (voiceover do vidIQ) para as falas.
- Legendas em português, branco com contorno preto.
- Correção de cor única para tudo (laranja → azul/roxo), grain leve para unir clipes.

## 6. Custos e etapas
| Etapa | Créditos aprox. |
|---|---|
| Teste: clipe nº 5 (o mais difícil) | ~30 |
| Restante, 15 clipes × ~30 | ~450 |
| Retakes (≈3 clipes) | ~90 |
| **Total** | **~570** |
Estratégia: gerar em ordem 5 → 6 → 11 → 13 (os mais importantes); se a consistência dos personagens estiver boa, gerar o resto. Cada geração só depois do "sim" do usuário.
