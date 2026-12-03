# Os sete filhotes (short 3D, ~57 s, 1080x1920, 30 fps)

História do usuário, contada em segunda pessoa: de madrugada você acha a gata perto da geladeira com
filhotes, conta sete com a visão embaçada, cuida deles (berços de pernas compridas, banho com a Vonder
e não com a Kárcher), a mãe vira cientista e descobre a cura do câncer, anos depois os filhos se
revoltam, viram gigantes sobre o Pacífico, se unem num corpo só, derrotam a mãe e aniquilam o universo.

## Narração (voz/roteiro.txt)
Três da manhã. Você acorda com sede e vai até a cozinha, com a visão toda embaçada.
Perto da geladeira, tem uma coisa que parece ser o seu gato.
Ontem à noite, ele tava quase tendo filhotes, e você deixou ele deitadinho num pano verde.
Agora você vê filhote pra todo lado. Coça os olhos... e o número continua o mesmo.
Então você conta um por um, passando a mão: um, dois, três, quatro, cinco, seis... sete!
Pra cuidar deles, cada um ganha um berço de vinte por trinta centímetros, com pernas de um metro e vinte.
Na hora do banho, shampoo e condicionador.
E pra não correr o risco de machucar, nada de Kárcher portátil de mil e quinhentos PSI e mil e quatrocentos watts.
Você usa a Vonder lav mil e seiscentos.
Limpinhos, eles voltam pros berços, cada um com um computador monitorando as atividades biológicas.
Pra supervisionar tudo, você coloca a mãe, com uma roupa de cientista.
Ela fica de pé, analisa os dados... e vira uma cientista de verdade: descobre a cura do câncer!
Anos depois, os filhos planejam uma revolta contra ela. E começa um combate mortal sobre o oceano Pacífico.
Todos herdaram a habilidade de ficar gigantes.
Os sete se unem num corpo só, derrotam a mãe, pegam o poder dela...
e saem aniquilando tudo que existe no universo!

## Planos (src/videos/gatos/scene.ts, BS em segundos)
| # | início | o quê |
|---|--------|-------|
| 1 | 0,00 | quarto escuro, acorda e senta na cama |
| 2 | 2,45 | anda zonzo até a cozinha |
| 3 | 4,25 | ponto de vista embaçado: a forma perto da geladeira |
| 4 | 6,75 | lembrança (sépia + vinheta): leva a gata barriguda pro pano verde |
| 5–7 | 10,75 | visão dupla, filhotes pra todo lado, coça os olhos, continua igual |
| 8 | 14,15 | conta passando a mão, cada filhote pula; "sete!" |
| 9 | 18,80 | berços 20x30 cm com pernas de 1,20 m |
| 10 | 23,25 | banho: shampoo e condicionador |
| 11 | 24,90 | Kárcher portátil 1500 PSI 1400 W com X vermelho, vapor |
| 12 | 29,60 | Vonder LAV 1600 com ✓ verde, jatinho na banheira |
| 13 | 31,20 | de volta aos berços, computadores ligam um a um |
| 14 | 35,50 | a mãe ganha jaleco e óculos (puf) |
| 15 | 38,75 | de pé no laboratório, digita, DNA no telão, "!" — cura do câncer |
| 16 | 42,60 | anos depois: os sete conspiram em volta da mesa com o retrato riscado |
| 17–20 | 45,20 | oceano Pacífico: gigantes, fusão num corpo de sete cabeças, soco, tchibum, pegam o poder |
| 21 | 52,90 | espaço: lasers dos olhos explodem planetas e o sol |

Única escrita no desenho: o X e o ✓ pedidos, e as marcas nas máquinas (Kárcher / VONDER LAV 1600).

## Voz
Piper TTS local, voz `pt_BR-faber-medium` (o ElevenLabs só tinha 358 créditos). Passos:
1. `python3 -m piper -m pt_BR-faber-medium.onnx -f raw.wav --length-scale 0.8 --sentence-silence 0.22 < voz/roteiro.txt`, depois `adelay=350` → `voz/take1.wav`
2. `python3 voz/asr.py` (faster-whisper small, tempo por palavra) → `voz/words_orig.json`
3. `python3 voz/proc.py 1.08 0.22 voz/take1.wav voz/words_orig.json` → `voz/voice.wav`, `voz/words.json`
4. `python3 voz/pausa.py 17.84 0.4` (pausa antes do "sete!")

Para trocar por outra voz: gere de novo, refaça 2–4 e atualize `T` no topo de scene.ts e de audio/gatos_som.py.

## Som
`python3 audio/gatos_som.py` → `out/gatos_mix.wav` + stems. Música por seção (madrugada, caixinha de música
da lembrança, pizzicato dos cuidados, laboratório, drone da conspiração, ostinato épico, acorde cósmico),
efeitos sintetizados (relógio, geladeira, miados, sete!, squirts, ronco da Kárcher, plim do ✓, bips,
puf, eureka, trovão, ondas, fusão, soco, tchibum, lasers, explosões). Voz intocada, música +3 dB, efeitos −6 dB,
−16 LUFS, pico −1,2 dBTP.

## Render
```
bash scripts/render_chunks.sh      # out/gatos_video.mp4 (4 partes, retoma de onde parou)
ffmpeg -i out/gatos_video.mp4 -i out/gatos_mix.wav -map 0:v:0 -map 1:a:0 -c:v copy -c:a aac -b:a 192k -shortest gatos_short.mp4
```
Fotos de conferência: `COMP=Gatos3D node scripts/bridge-stills.mjs out/s/x_ 165,560,1205 0.3`.
