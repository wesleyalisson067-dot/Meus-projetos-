# A prova de matemática — short 3D (~68,7 s, 18 planos, 1080x1920, 30 fps)

Feito com a skill `desenho-animado` (modo 3D), partindo de `templates/dumont3d` e do projeto da escada.

## História (do usuário, narrada quase sem mudanças)
Você está no quarto, são 10 da noite, a prova de matemática é amanhã e nada entra na cabeça. Precisa de um 8, acha que vai
repetir de ano e lembra do videogame à tarde, das aulas sem prestar atenção e das noites de série. Não dá pra voltar no
tempo... até aparecer um portal mágico. Ele atravessa e aparece na sala de aula: a professora está ensinando o assunto da
prova, o amigo diz a data e ele percebe que voltou pra semana passada. Com a segunda chance, presta atenção, anota, chega
em casa, passa reto pelo videogame, revisa, resolve questões, estuda o que não sabe... todo dia. Tira 10 e passa de ano!

## Planos (src/videos/prova/scene.ts)
| plano | tempo | o que acontece |
|---|---|---|
| 1 | 0,0–9,45 s | Quarto à noite (relógio nas 10). Ele estuda; os símbolos de matemática saem do livro e quicam na cabeça; desespero |
| 2 | 9,45–12,35 s | De lado, o calendário de dezembro; balão com o 8 vermelho |
| 3 | 12,35–18,15 s | Cabeça na mesa; "repetir de ano" (susto, corte); pensa em como poderia ter evitado |
| 4 | 18,15–20,95 s | Lembrança: tarde no sofá jogando videogame |
| 5 | 20,95–22,8 s | Lembrança: dormindo na aula enquanto a professora explica |
| 6 | 22,8–24,6 s | Lembrança: noite de série com pipoca |
| 7 | 24,6–26,75 s | Em pé no quarto, triste; olha pro relógio |
| 8 | 26,75–31,85 s | O portal abre; susto, curiosidade; ele anda até lá e é sugado |
| 9 | 31,85–36,95 s | Aparece na carteira com um "pop"; olha pros lados, estranha |
| 10 | 36,95–41,0 s | Por cima do ombro: a professora ensinando a equação do 2º grau (a mesma do livro) |
| 11 | 41,0–46,65 s | Pergunta a data pro amigo, ele responde; corte no close: semana passada! |
| 12 | 46,65–50,05 s | Segunda chance: decidido, punho fechado |
| 13 | 50,05–53,3 s | Depois do recreio: presta atenção e anota |
| 14 | 53,3–55,45 s | Chega em casa de mochila, olha o videogame, balança a cabeça e passa reto |
| 15 | 55,45–58,2 s | De tarde no quarto: revisa o caderno e resolve questões |
| 16 | 58,2–61,3 s | Dúvida (?), vira a página e estuda, ideia (lâmpada) e comemora |
| 17 | 61,3–64,0 s | Todo dia: a janela troca dia/tarde/noite, o relógio gira, o calendário vira |
| 18 | 64,0–68,7 s | A professora entrega a prova: 10! Pula de alegria, confete, a turma comemora |

## Voz
- ElevenLabs, voz "Fabiano - Narrador Animado", modelo eleven_v4 (`voz/take1.mp3`, 91,9 s).
- Tempos por palavra com faster-whisper local (`voz/asr.py`, modelo small) — os créditos da ElevenLabs acabaram antes da transcrição.
- Pausas maiores que 0,2 s cortadas e fala acelerada 1,25x (rubberband, formantes preservados) → 67,13 s:
  `cd voz && python3 proc.py 1.25 0.2 take1.mp3 words_orig.json`.

## Som
`audio/prova_som.py`: quatro trechos de música original (Lá menor aflito → arpejo mágico do portal → pizzicato curioso em
Fá → Dó maior animado com metais no final), abaixando sob a voz; efeitos sintetizados (tique-taque, grilos, "boing" dos
símbolos, bipes do videogame, zumbido e sucção do portal, burburinho da sala, lápis, passos, lâmpada, aplausos e "eba").
Mix -16 LUFS, pico -1,2 dBTP.

## Comandos
```
npm install
python3 audio/prova_som.py                                    # out/prova_mix.wav
CHROME=/usr/bin/google-chrome COMP=Prova3D node scripts/bridge-stills.mjs out/s/a_ 60,850,1960 0.3   # fotos de conferência
./scripts/render_chunks.sh                                        # out/prova_video.mp4 (em 4 partes)
ffmpeg -i out/prova_video.mp4 -i out/prova_mix.wav -map 0:v:0 -map 1:a:0 -c:v copy -c:a aac -b:a 192k -shortest prova_short.mp4
```
