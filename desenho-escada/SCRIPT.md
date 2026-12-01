# A história da escada — short 3D (~61 s, 8 cenas, 1080x1920, 30 fps)

Feito com a skill `desenho-animado` (modo 3D, partindo de `templates/dumont3d`).

## Roteiro (do usuário, narrado sem mudanças)
1. **Gancho** — Você tentou subir no telhado, mas acabou fazendo uma visita ao hospital! Mas calma, hoje vamos construir algo que poderia ter evitado isso: uma escada!
2. **A necessidade** — Tudo começou quando os seres humanos precisavam alcançar lugares altos, como árvores e abrigos.
3. **Primeira criação** — A primeira solução foi utilizar troncos de árvores inclinados. Mas eles eram instáveis e difíceis de utilizar.
4. **Primeira adaptação** — Então, surgiu a ideia de fazer entalhes nos troncos, criando apoios para os pés. Mas os degraus eram irregulares e desconfortáveis.
5. **Segunda adaptação** — A solução foi unir duas estruturas laterais com pequenas barras de madeira. Agora tínhamos uma escada de verdade! Mas ela ainda podia escorregar e tombar.
6. **Evolução** — Com o tempo, surgiram escadas mais resistentes, feitas de metal, e modelos fixos de pedra e concreto. Mas ainda era necessário melhorar a segurança e a praticidade.
7. **Escada moderna** — Assim surgiram escadas dobráveis, extensíveis e escadas modernas, com degraus padronizados, corrimãos e superfícies antiderrapantes.
8. **Final** — E foi assim que uma simples necessidade se transformou em uma das invenções mais úteis da humanidade. Parabéns! Você acabou de construir uma escada!

## Planos (src/videos/escada/scene.ts)
| plano | tempo | o que acontece |
|---|---|---|
| 1 | 0,0–2,9 s | Zé em cima de caixotes tenta alcançar o telhado; os caixotes viram e ele cai de costas |
| 2 | 2,9–8,8 s | Hospital: gesso na perna, curativo; "Mas calma"; a escada de abrir surge com um pop no "escada!" |
| 3 | 8,8–13,7 s | Pré-história: o homem das cavernas pula tentando pegar as frutas; a câmera sobe até a caverna |
| 4 | 13,7–19,9 s | Encosta um tronco na árvore, sobe, o tronco gira e ele cai sentado (a mulher na fogueira ri) |
| 5 | 19,9–27,1 s | Machadadas fazem entalhes tortos; tronco em pé; sobe, escorrega num degrau e machuca o pé |
| 6 | 27,1–35,6 s | Os dois trilhos chegam, os degraus aparecem um a um; sobe e comemora; a escada escorrega e tomba |
| 7 | 35,6–44,4 s | Fim de tarde na casa do Zé: surgem a escada de metal, a de pedra e a de concreto; close do Zé pensando |
| 8 | 44,4–51,9 s | Dia novo: a dobrável abre num estalo, a extensível sobe na parede; a moderna ganha degraus iguais, corrimão e faixas antiderrapantes; joinha |
| 9 | 51,9–61,3 s | O Zé sobe a extensível com segurança e pisa no telhado; "Parabéns!": confete, a enfermeira e o homem das cavernas aplaudem |

A coreografia das cenas 1-7 foi feita na primeira versão (narração de 35 s); `rt()` em scene.ts leva cada instante antigo
pro tempo da narração nova, linear entre as palavras-chave. Ações (quedas, pulos) continuam na velocidade real.

## Voz
- ElevenLabs, voz "Fabiano - Narrador Animado", modelo eleven_v4, texto das 8 cenas sem mudanças (`voz/take8.mp3`, 74,8 s).
- Pausas maiores que 0,18 s cortadas e fala acelerada 1,2x (rubberband, formantes preservados) → 60,05 s:
  `cd voz && python3 proc.py 1.2 0.18 take8.mp3 words8_orig.json`.
- Tempos por palavra: `voz/words.json` (transcrição ElevenLabs Scribe remapeada pro tempo acelerado).
- A versão anterior (6 cenas, 35 s) usava `take1.mp3` a 1,5x.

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
