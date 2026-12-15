# NOVA — experiência cinematográfica controlada pelo scroll

Site em React em que **a animação é uma função direta da posição do scroll**:
rolar para baixo avança, rolar para cima retrocede, parar congela no frame exato.
Não existe autoplay em nenhum momento.

## Rodando

```bash
npm install
npm run dev        # desenvolvimento → http://localhost:5173
npm run build      # produção → dist/ (base relativa, funciona em qualquer subpasta)
npm run preview    # serve o build
```

Os frames e o vídeo já estão em `public/`. Para regenerá-los: `npm run assets`
(precisa de Playwright/Chromium e ffmpeg).

## Stack

| Peça | Papel |
| --- | --- |
| **React 18 + Vite** | estrutura e build |
| **GSAP + ScrollTrigger** | timelines com `scrub: true` que ligam progresso do scroll → frame / `currentTime` / textos |
| **Lenis** | rolagem suave na roda do mouse, sincronizada com o ticker do GSAP (mesmo frame) |
| **Framer Motion** | parallax (`useScroll` + `useTransform`), texto que acende palavra por palavra, contadores, loader |

## Seções

1. **Hero — sequência de imagens** (`src/components/HeroSequence.jsx`)
   180 frames WebP desenhados em `<canvas>`. Palco `sticky` dentro de uma seção de 600vh;
   `progresso 0→1` vira `frame 0→179`. Textos ("beats") entram e saem em pontos exatos do
   progresso e também retrocedem. HUD mostra o frame atual.
2. **Manifesto** — palavras acendem conforme o scroll.
3. **Recursos** — cards em profundidades diferentes + letreiro gigante em parallax.
4. **Núcleo — vídeo via `currentTime`** (`src/components/VideoScrub.jsx`)
   o card se expande até a tela cheia (`clip-path`) enquanto o scroll controla o tempo do vídeo.
5. **Specs** — contadores animados.
6. **Final** — imagem do último frame com zoom em parallax e CTA.

## Por que é fluido

- **Frames pré-decodificados** (`img.decode()`) antes de liberar a página → `drawImage` instantâneo.
- O canvas **só redesenha quando o índice do frame muda**; resolução limitada a 2× DPR.
- Conjunto de frames **16:9 no desktop e 9:16 no celular**, escolhido pela proporção da tela.
- Vídeo **all-intra** (`-g 1`, todo frame é keyframe) e carregado inteiro como Blob:
  cada seek decodifica um único frame, sem esperar rede.
- Seeks **encadeados** (`seeked` → próximo alvo): nunca forma fila, sempre mira o alvo mais recente.
- Altura do palco em `lvh`: a barra do navegador mobile não faz o canvas "pular".
- Lenis + ScrollTrigger no mesmo `gsap.ticker`; `prefers-reduced-motion` desliga o smooth scroll.

## Usando sua própria animação

**Sequência de imagens** — exporte seu vídeo em frames e ajuste `count` em `src/config.js`:

```bash
ffmpeg -i meu-video.mp4 -vf "fps=30,scale=1600:-2" -c:v libwebp -quality 72 public/frames/desktop/%04d.webp
ffmpeg -i meu-video-vertical.mp4 -vf "fps=30,scale=720:-2" -c:v libwebp -quality 72 public/frames/mobile/%04d.webp
```

**Vídeo** — recodifique como all-intra (essencial para scrubbing suave) e aponte `SCRUB_VIDEO`:

```bash
ffmpeg -i meu-video.mp4 -c:v libx264 -crf 24 -g 1 -keyint_min 1 -pix_fmt yuv420p -movflags +faststart -an public/video/macro.mp4
```

## Estrutura

```
src/
  App.jsx                 orquestra loader, smooth scroll e seções
  config.js               caminhos/quantidade de frames e vídeo
  lib/gsap.js             registro do ScrollTrigger
  lib/smoothScroll.js     Lenis ⇄ ScrollTrigger
  lib/beats.js            textos que entram/saem por progresso (data-in / data-out)
  hooks/useFramePreloader.js
  components/             Loader, Nav, HeroSequence, Manifesto, Features, VideoScrub, Specs, Finale
tools/
  scene.js                cena procedural (esfera de partículas) usada para gerar os frames
  render-frames.mjs       renderiza a cena em WebP via Playwright
  build-video.sh          gera o MP4 all-intra com ffmpeg
```
