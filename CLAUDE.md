# Anúncios em vídeo — jeito de trabalhar nesta pasta

Quando eu pedir um anúncio novo em poucas palavras (ex.: "anúncio do X, de R$ A por R$ B"),
siga tudo abaixo sem eu precisar repetir. O que eu não disser, use o padrão daqui.

## Ferramenta e formato
- **Remotion** (projeto já está nesta pasta: `src/`, `public/`, `remotion.config.ts`).
- Composição **1080×1920, 30 fps**. Duração padrão: **12 s** (360 quadros).
- O anúncio atual está em `src/Anuncio.tsx`. Para um produto novo, troque os dados em
  `anuncioDefaults` (produto, preços, frase final, cor da marca, foto). No texto, `|` força quebra de linha.
- Se faltar Node.js ou qualquer programa, me diga o que é e **espere meu ok antes de instalar**.
- Render final: `npm run render` → `out/anuncio.mp4` (H.264, yuv420p, sem áudio — já configurado em
  `remotion.config.ts`). Use quadros PNG: com JPEG o vídeo sai `yuvj420p`.
- Neste ambiente, use o Chromium completo (`/opt/pw-browsers/chromium-1243/chrome-linux64/chrome`),
  já configurado. O "headless shell" não carrega as fontes do Google por causa do certificado do proxy.

## Foto do produto
- Fica em `public/produto.png` (e `produto.png` na raiz é um atalho para ela).
- Se a foto tiver fundo, coloque-a inteira dentro de um **cartão claro com cantos de 48 px, sem recortar**.
- Sombra suave embaixo do produto.

## Visual
- Fundo creme `#f6f1ea` com degradê para `#ece3d6` embaixo, mais granulado leve (opacidade 5%, animado).
- Títulos: **Archivo Black**. Resto: **Manrope**. Sempre via `@remotion/google-fonts`, nunca fonte do sistema.
- Preços com `font-variant-numeric: tabular-nums`.
- Texto em `#141418`. Preço novo e botão na **cor da marca** (último anúncio: `#ff6a2b`).
- Texto do botão em `#141418` (branco sobre laranja fica pouco legível).

## Roteiro padrão (12 s)
1. 0,0–1,5 s — nome do produto entra palavra por palavra (sobe 40 px, sai de desfoque de 12 px), 120 px, terço de cima.
2. 1,5–3,5 s — foto sobe de baixo com spring `{damping: 14, stiffness: 120}`, gira de 8° para 0°, para no meio, 70% da largura.
   Depois sobe 100 px para abrir espaço para preço e botão.
3. 3,5–6,0 s — preço antigo embaixo da foto, risco desenhado da esquerda para a direita em 0,3 s, desce 30 px apagando.
   Preço novo conta do antigo até o novo em 1,2 s (desacelerando) e cresce 8% no último número.
4. 6,0–9,0 s — botão "Comprar" (cantos 28 px, 120 px de altura) sobe; cursor entra pela direita em curva,
   clica: botão afunda 4%, anel cresce e some em 0,4 s.
5. 9,0–12,0 s — foto, título, preço e botão sobem e saem; fica só a frase final no meio (110 px),
   com a câmera aproximando de 1 para 1,05. A frase fica com folga lateral extra para manter 80 px mesmo com o zoom.

## Processo (sempre nesta ordem)
1. Montar/ajustar a composição.
2. Renderizar **6 quadros soltos** (`npx remotion still src/index.ts Anuncio stills/qNNN.png --frame=NNN`)
   nos momentos principais — padrão: quadros 36, 84, 124, 176, 230, 345.
3. Conferir cada quadro na lista abaixo (medir limites do conteúdo, não só olhar) e corrigir o que falhar.
4. Me mostrar os 6 e **esperar meu ok**.
5. Renderizar o MP4 final, conferir com `ffprobe` (h264, yuv420p, 1080×1920, 30 fps, sem faixa de áudio)
   e com `ffmpeg -vf freezedetect=n=0.0005:d=1` (nenhum trecho parado > 1 s). Dizer onde ficou.
6. Fazer commit e push do projeto e do MP4.

## Lista de conferência (todo quadro tem que passar)
- Nada importante nos **220 px de cima** nem nos **380 px de baixo** (botões e legenda do Instagram/TikTok).
- Margem mínima de **80 px nas laterais**. Nada cortado na borda (lembrar do zoom final de 1,05).
- Texto principal com **pelo menos 90 px** e contraste alto com o fundo.
- Fundo nunca chapado: degradê suave + granulado leve (5%).
- Todo movimento com spring ou easing. Nada linear, a não ser que eu peça.
- Nenhum trecho com a imagem totalmente parada por mais de 1 s.
- **Sem som**: a música eu coloco no app na hora de postar.

## Observações do último anúncio (Malbec Ultra Bleu)
- O preço novo na cor da marca `#ff6a2b` tem contraste baixo com o creme (~2,6:1). Mantido por ser a cor da marca;
  se eu pedir mais contraste, usar um tom mais escuro só no preço.
- Texto do botão em 64 px (não cabem 90 px num botão de 120 px); considerado texto secundário.
