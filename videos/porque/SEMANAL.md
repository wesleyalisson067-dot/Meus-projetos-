# Rotina semanal — 7 shorts novos do "Ciência Desenhada" (combinado com o usuário em 13/12/2026)

Decisões do usuário (não perguntar de novo):
- **Temas:** Claude escolhe. Curiosidades do dia a dia com ciência confirmada em fonte confiável; nunca repetir um tema
  já postado no canal.
- **Aprovação:** agendar direto, sem esperar ok. No fim, mandar um aviso com os títulos e as datas.
- **Voz:** ElevenLabs, voz "João Matheus - Chill" (voice_id `xKvjc3Nd3YFOegnOuntg`), modelo `eleven_multilingual_v2`,
  `generations_count` 1. Quando os caracteres da ElevenLabs não derem para os vídeos da semana, AVISAR o usuário
  (quantos caracteres sobraram, quando renova e o link de assinatura que `account_get_usage` devolve). Não trocar para
  outra voz por conta própria.
- **Postagem:** YouTube @ciencias_desenhada3d (platformAccountId `UCnw4E0fkLColvggemV9zu5Q`, via vidIQ), um por dia às
  18:00 de Brasília (`T18:00:00-03:00`), segunda a domingo da semana seguinte à execução (a tarefa roda domingo 18:37), `privacyStatus` public,
  `categoryId` 27 (Educação), "não é para crianças", capa como `thumbnailImageId`.
- Estilo: bonecos 3D low-poly com rosto claro e brilhando (já em `src/videos/common/char3d.ts`), capa no primeiro quadro.

## Passo a passo

0. **Preparar a máquina.** O projeto está no branch `ccr-71e0dfcc-isgvwt` (pasta `videos/porque`). Partir dele:
   `git fetch origin ccr-71e0dfcc-isgvwt` e criar o branch de trabalho da sessão a partir dele.
   `cd videos/ferrovia_torta && npm ci` (os `node_modules` do porque são um link: `ln -sfn ../ferrovia_torta/node_modules videos/porque/node_modules`).
   `pip install faster-whisper numpy pillow`. Ler a skill `desenho-animado` (seção "Modo 3D"), `SCRIPT.md` (fórmula do
   roteiro e fontes) e um vídeo pronto inteiro como modelo (`src/videos/comodo/*`, `audio/porque_audio.py`, `scripts/*.sh`).
1. **Créditos.** `account_get_usage` da ElevenLabs: sobra = `character_limit - character_count`. Cada roteiro gasta
   ~950 caracteres. N = quantos cabem (máximo 7). Se N < 7, avisar o usuário já (e seguir com os N). Se N = 0, só avisar.
2. **Temas.** Ver o que já foi postado (`vidiq_channel_videos` / `vidiq_social_post_list` do canal, e os temas em
   `SCRIPT.md`/`SCRIPT_*.md`). Escolher N temas novos, visuais, de coisas que todo mundo já viveu. Conferir cada fato e
   número em fonte confiável e anotar em `SCRIPT_<AAAA-MM-DD>.md` (fatos + fontes + roteiro).
3. **Roteiro** (~165-175 palavras, 45-53 s), mesma fórmula: "Se você quer…, o jeito mais simples é… Mas… [PAUSA] É que…
   Esse é o <termo>… Então… Mas… [PAUSA] Aí… Parabéns! … Comenta o próximo porquê que você quer, e segue a Ciência
   Desenhada." Números por extenso.
4. **Voz.** `creative_generate_speech` (uma vez por roteiro; NUNCA repetir para tentar de novo), com `[PAUSA]` trocado
   por `<break time="0.7s" />`. Baixar o mp3 em `voice/<nome>/take11.mp3`, salvar `script.txt` (sem marcações) e rodar
   `python3 scripts/voice_prep.py voice/<nome>/take11.mp3 voice/<nome> 1.08` → `voice.wav` + `words.json`.
5. **Cenas.** Criar `src/videos/<nome>/` (story.ts, scene.ts, <Nome>.tsx) no padrão dos 7 primeiros, registrar em
   `src/Root.tsx`, TOTAL = F(duração + 0.6). Capa em `src/videos/covers.tsx` (`Capa<Nome>`: boneco fazendo pose/expressão
   do tema) e frase em `scripts/capas.py`. `npx tsc --noEmit`. Conferir fotos com `scripts/bridge-stills.mjs`
   (boneco cortado, câmera dentro de parede, perna no chão, estampa escondida no corpo…) e corrigir.
6. **Som.** Adicionar os cues do vídeo em `audio/porque_audio.py` e rodar `cd audio && python3 porque_audio.py <nome> <dur+0.6>`.
7. **Render.** Escrever `out/queue.txt` (`Comp nome total`) e rodar destacado:
   `setsid nohup scripts/pipeline.sh > out/pipeline.log 2>&1 < /dev/null & disown` (2 de cada vez, ~45 min por vídeo
   por faixa). Acompanhar com esperas em segundo plano. Conferir cada `videos/<nome>_3d.mp4` (quadros = TOTAL + 4,
   algumas fotos) e fazer commit/push no branch da sessão.
8. **Postagem** (skill `vidiq-publishing`): capa com `vidiq_upload_image` (pedir link, `curl -X PUT`, depois
   `transferId`); vídeo com `vidiq_video_upload` (`localFile`). Um draft por vídeo com título (≤ 100 caracteres),
   descrição (explicação curta + "Qual é o próximo porquê? Comenta aqui 👇" + 5 hashtags começando por #shorts),
   `publishAt` do dia, e publicar (agendar). Se o YouTube recusar por limite diário de envio, publicar o resto no dia
   seguinte, sem mudar nada. Anotar postId/publicationId em `POSTAGEM.md`.
9. **Aviso final** ao usuário em português simples: os títulos com as datas, o que ficou de fora e por quê, e os
   caracteres da ElevenLabs que sobraram.
