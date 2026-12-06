# O café e os cinco gatos (short 3D, 141,4 s, 1080x1920, 30 fps)

História do usuário, contada em segunda pessoa: acabou o pó de café, os cinco gatos fogem quando você abre a
porta, uma tartaruga anciã só ajuda depois de ganhar um rato morto há 15d 04h 57m 23s, a prece do jabuti
pergunta "por que existimos?", você volta ao princípio do universo e pergunta aos quarks e glúons, a tartaruga
morre antes de dizer onde estão os gatos, você cava 200 anos com colher e vassoura de metal até o outro lado
da Terra, faz um buraco de minhoca de miojo, salsicha e sardinha no liquidificador, dá a alma da tartaruga
ao javali, ele vira um lobo que racha a realidade, você o derrota com o golpe da vitamina B12, ganha toda a
sabedoria do universo (menos onde estão os gatos), procura a vida inteira, o mercado fecha, e em casa os
gatos estão tomando café. Você apaga.

## Narração (voz/roteiro.txt)
Você acorda de manhã com a mente toda conturbada e confusa.
Vai fazer o café... e acabou o pó.
Então você vai até o mercado comprar. Mas, quando abre a porta, os seus cinco gatos, estranhamente agitados, saem correndo de casa.
Agora você tem uma missão: resgatar os cinco.
Procurando os gatos, você encontra uma tartaruga anciã, e pede conselhos a ela.
Só que ela só atende pedidos depois de ganhar uma carcaça de rato morto há quinze dias, quatro horas, cinquenta e sete minutos e vinte e três segundos.
Depois do rato, vem a prece do jabuti africano selvagem pré-histórico, que consiste em responder uma pergunta: por que existimos?
Como você não sabe, você volta no tempo até o princípio do universo, e pergunta para as partículas fundamentais da matéria: os quarks e os glúons.
Descoberto o motivo da existência, você volta para o futuro que, no passado, era o seu presente, que agora é o seu futuro, que não pode mais ser alterado pelo seu antigo passado.
Agora, com a resposta, você já pode falar com a tartaruga. Porém, ela já está velha demais. E, antes de dizer onde estão os seus cinco gatos, ela morre.
Agora você tem que ir atrás do javali do canino selvagem branco, que mora do outro lado do planeta.
Mas dá preguiça de fazer toda essa jornada. Então você cava um buraco até o outro lado da Terra. Depois de duzentos anos cavando com uma colher e uma vassoura de metal, você atravessa o planeta.
Só que, quando você chega, o javali já mudou de lugar. Agora ele mora na borda do universo observável.
Com preguiça de andar tudo isso, você constrói um buraco de minhoca. Miojo, salsicha e sardinha, tudo batido no liquidificador. A energia liberada vira um buraco de minhoca.
Lá, o javali exige só uma coisa: a sua alma.
Pra não entregar a sua, você se lembra da tartaruga anciã, pega a alma dela, e entrega pro javali. E ele come.
Só que, depois de consumir a alma da tartaruga, ele se transforma num lobo selvagem, que ameaça destruir todo o tecido da realidade.
Pra proteger os seus gatos, você usa o golpe da vitamina bê doze, e acaba com a ameaça de uma vez por todas.
Você então obtém toda a sabedoria do universo. Agora você sabe tudo... menos onde estão os seus cinco gatos.
E passa o resto da vida procurando por eles. Mas nunca acha.
Quando volta, o mercado está fechado. E, ao chegar em casa, você vê os gatos... tomando café.
Você acha que ficou doido. E, de repente... apaga.

## Planos (src/videos/cafe/scene.ts, BS em segundos)
| # | início | o quê |
|---|--------|-------|
| 1 | 0,00 | acorda na cama, espirais e "?" na cabeça |
| 2 | 3,05 | pote de café vazio |
| 3 | 4,70 | sala: vai pro mercado, gatos agitados atrás |
| 4–5 | 7,20 | abre a porta, os cinco gatos fogem pela rua |
| 6 | 10,90 | a missão (olhar determinado) |
| 7 | 12,95 | floresta: encontra a tartaruga anciã na pedra |
| 8 | 16,40 | a carcaça do rato com moscas e o cronômetro 15d 04h 57m 23s |
| 9–10 | 22,90 | a tartaruga come o rato; a prece; "por que existimos?"; não sabe |
| 11 | 29,85 | túnel do tempo com relógios |
| 12 | 30,80 | Big Bang |
| 13–14 | 31,95 | conversa com quarks e glúons; o estalo da existência |
| 15–16 | 36,50 | volta pelo túnel; você criança, adulto e velho apontando uns pros outros |
| 17–18 | 42,20 | de volta à floresta; a tartaruga, velha demais, morre (alma sobe) |
| 19 | 49,35 | o globo: o javali do outro lado do planeta |
| 20–22 | 53,50 | preguiça; 200 anos cavando (lapso de tempo, barba cresce); corte da Terra |
| 23 | 61,85 | do outro lado: o javali mudou-se (caixa de mudança) |
| 24 | 64,30 | zoom cósmico até a borda do universo observável |
| 25–26 | 66,40 | liquidificador com miojo, salsicha e sardinha; vira buraco de minhoca |
| 27–28 | 74,25 | o javali exige a alma; você entrega a alma da tartaruga e ele come |
| 29 | 82,00 | vira lobo gigante, a realidade racha |
| 30–31 | 87,25 | o golpe da vitamina B12 |
| 32 | 91,95 | toda a sabedoria do universo, "menos onde estão os gatos" |
| 33 | 96,45 | a vida inteira procurando |
| 34 | 99,05 | o mercado fechado |
| 35–36 | 100,85 | a porta de casa; os gatos tomando café em volta da mesa |
| 37 | 103,60 | acha que ficou doido e apaga (fade para o preto) |

Única escrita no desenho: o cronômetro do rato (15d 04h 57m 23s).

## Voz
Piper TTS local, voz `pt_BR-faber-medium`, **sem acelerar e sem cortar pausas** (a primeira versão passava por
`proc.py` a 1,08x com pausas cortadas e ficava rápida demais e com palavras comidas). Agora:
`bash voz/make_voz.sh` → `--length-scale 0.92`, `--sentence-silence 0.42`, tratamento leve (corta graves,
realça 2,8 kHz e 5,5 kHz, compressor suave) → `voz/voice.wav` (139,5 s).

A coreografia de `scene.ts` foi escrita para a primeira narração (108,5 s). Em vez de reescrever cada tempo, o
quadro novo é convertido pro tempo antigo por um mapa de âncoras palavra a palavra: `voz/make_warp.py` alinha o
Whisper da voz nova com `voz/words.json` (tempos da antiga) e gera `voz/warp.json` e `src/videos/cafe/warp.ts`.
`scene.ts` (`toOldF`) e `audio/cafe_som.py` (`wt`) usam o mesmo mapa. Duração final: 141,4 s (4241 quadros).

## Som
`python3 audio/cafe_som.py` → `out/cafe_mix.wav` + stems. Música por seção (manhã confusa, fuga em pizzicato
com fanfarra da missão, flauta da floresta, coro da prece, arpejos cósmicos e Big Bang, quarks em glockenspiel,
caixinha de música da morte da tartaruga, tema do javali na tuba, tuba preguiçosa que acelera nos 200 anos,
liquidificador saltitante, drone da borda do universo, ostinato épico do lobo, vitória em Ré maior, cintilação
da sabedoria, caixinha triste da busca, jazz dos gatos tomando café, corte seco no "apaga"). Efeitos
sintetizados (despertador, pote vazio, porta, miados, moscas, cronômetro, mastigada, gongo, túnel, Big Bang,
bips dos quarks, tosse, linha reta, rosnado, raspar da colher, estouro de terra, plop dos ingredientes, motor
do liquidificador, buraco de minhoca, uivo, vidro rachando, golpe, porta de aço, golinhos de café, apagão e
grilos). Voz intocada, música +3 dB, efeitos −6 dB, −16 LUFS, pico −1,2 dBTP.

## Render
```
bash scripts/render_chunks.sh      # out/cafe_video.mp4 (7 partes, retoma de onde parou)
python3 scripts/find_mosaic.py out/cafe_video.mp4 out/bad.txt   # quadros em mosaico (renderer às vezes erra): refazer com scripts/fix-frames.mjs e juntar com scripts/assemble.sh
ffmpeg -i out/cafe_video.mp4 -i out/cafe_mix.wav -map 0:v:0 -map 1:a:0 -c:v copy -c:a aac -b:a 192k -shortest cafe_short.mp4
```
Fotos de conferência: `COMP=Cafe3D node scripts/bridge-stills.mjs out/s/a_ 78,474,1080,2544,3099 0.3`.
