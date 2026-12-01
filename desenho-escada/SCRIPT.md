# A história da escada — short 3D (~35 s, 1080x1920, 30 fps)

Feito com a skill `desenho-animado` (modo 3D, partindo de `templates/dumont3d`).

## Roteiro (do usuário, narrado sem mudanças)
1. **Gancho** — Você tentou subir no telhado, mas acabou fazendo uma visita ao hospital! Mas calma, hoje vamos construir algo que poderia ter evitado isso: uma escada!
2. **A necessidade** — Tudo começou quando os seres humanos precisavam alcançar lugares altos, como árvores e abrigos.
3. **Primeira criação** — A primeira solução foi utilizar troncos de árvores inclinados. Mas eles eram instáveis e difíceis de utilizar.
4. **Primeira adaptação** — Então, surgiu a ideia de fazer entalhes nos troncos, criando apoios para os pés. Mas os degraus eram irregulares e desconfortáveis.
5. **Segunda adaptação** — A solução foi unir duas estruturas laterais com pequenas barras de madeira. Agora tínhamos uma escada de verdade! Mas ela ainda podia escorregar e tombar.
6. **Evolução** — Com o tempo, surgiram escadas mais resistentes, feitas de metal, e modelos fixos de pedra e concreto. Mas ainda era necessário melhorar a segurança e a praticidade.

## Planos (src/videos/escada/scene.ts)
| plano | tempo | o que acontece |
|---|---|---|
| 1 | 0,0–2,1 s | Zé em cima de caixotes tenta alcançar o telhado; os caixotes viram e ele cai de costas |
| 2 | 2,1–6,9 s | Hospital: gesso na perna, curativo; "Mas calma"; a escada de abrir surge com um pop no "escada!" |
| 3 | 6,9–10,9 s | Pré-história: o homem das cavernas pula tentando pegar as frutas; a câmera sobe até a caverna |
| 4 | 10,9–15,5 s | Encosta um tronco na árvore, sobe, o tronco gira e ele cai sentado (a mulher na fogueira ri) |
| 5 | 15,5–21,1 s | Machadadas fazem entalhes tortos; tronco em pé; sobe, escorrega num degrau e machuca o pé |
| 6 | 21,1–27,9 s | Os dois trilhos chegam, os degraus aparecem um a um; sobe e comemora; a escada escorrega e tomba |
| 7 | 27,9–35,3 s | Fim de tarde na casa do Zé: surgem a escada de metal, a de pedra e a de concreto; close do Zé pensando |

## Voz
- ElevenLabs, voz "Fabiano - Narrador Animado", modelo eleven_v4 (take 1 de 2).
- Original: 56 s. Pausas cortadas para 0,14 s e fala acelerada 1,5x (rubberband, formantes preservados) → 34,75 s.
  Chegar a 30 s exigiria 1,73x, rápido demais pra entender. Processamento: `voz/proc.py`.
- Tempos por palavra: `voz/words.json` (transcrição ElevenLabs Scribe remapeada pro tempo acelerado).

## Som
`audio/escada_som.py`: música original (pizzicato + glock + escovinha, 112 bpm, Dó maior) abaixando sob a voz,
efeitos sintetizados nos quadros de cada ação, ambiente de passarinhos/brisa. Mix final -16 LUFS, pico -1,2 dBTP.

## Comandos
```
npm install
python3 audio/escada_som.py                                   # out/escada_mix.wav
CHROME=/usr/bin/google-chrome COMP=Escada3D node scripts/bridge-stills.mjs out/s/a_ 30,200,520 0.35   # fotos de conferência
npx remotion render src/index.ts Escada3D out/escada_video.mp4 --codec h264 --crf 16 --gl=angle
ffmpeg -i out/escada_video.mp4 -i out/escada_mix.wav -map 0:v:0 -map 1:a:0 -c:v copy -c:a aac -b:a 192k -shortest escada_short.mp4
```
