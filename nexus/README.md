# NEXUS — The Future of Speed

Experiência cinematográfica de lançamento de um hipercarro conceitual, **100% controlada pelo scroll**.
O carro é um modelo 3D gerado por código e renderizado em tempo real com Three.js/WebGL:
nenhuma imagem ou vídeo de carro é usado.

```bash
npm install
npm run dev       # http://localhost:5173
npm run build     # dist/ (base relativa — funciona em qualquer subpasta)
npm run preview
```

## Como o scroll controla tudo

- A seção `#experience` tem 1300vh; dentro dela um palco `sticky` mantém o canvas na tela.
- Um timeline GSAP com **`scrollTrigger.scrub: true`** converte o scroll em `p ∈ [0,1]` (linear, 1:1).
- **Tudo é função pura de `p`** (`src/three/timeline.js`): câmera (Catmull-Rom entre keyframes),
  luzes, exposição, bloom, rotação 360°, giro das rodas, poeira, textos, HUD e rótulos.
  Mesmo `p` ⇒ mesma imagem, rolando para baixo ou para cima.
- **Renderização sob demanda**: o ticker só desenha quando `p` (ou o tamanho da tela) muda.
  Parou de rolar ⇒ nenhum frame novo ⇒ a imagem congela no frame exato. Não há autoplay,
  relógio, `requestAnimationFrame` independente nem animação "idle".
- Lenis suaviza a roda do mouse no mesmo ticker do GSAP (scroll + render no mesmo frame).

## Cenas

| # | Cena | Progresso | O que acontece |
|---|---|---|---|
| 01 | The Awakening | 0.00–0.14 | Escuridão total, luz vermelha surge, os faróis acendem — "NEXUS / THE FUTURE DOESN'T WAIT." |
| 02 | The Revelation | 0.14–0.28 | A câmera recua e revela a dianteira; barras de cinema se abrem |
| 03 | The Design | 0.28–0.48 | Travelling baixo pela lateral; rótulos 3D (carbono, entrada de ar, rodas) |
| 04 | The Power | 0.48–0.64 | Close no freio/roda e na tampa do motor; HUD com indicadores conceituais |
| 05 | The Machine | 0.64–0.84 | Rotação de 360° do carro com leitura do ângulo em tempo real |
| 06 | The Future | 0.84–1.00 | Plano final com iluminação vermelha, anéis e feixe — "NOT JUST A CAR. A NEW ERA." |

> O HUD não exibe especificações técnicas: o NEXUS é um conceito fictício e os indicadores são ilustrativos.

## O modelo 3D (`src/three/car.js`)

- Carroceria = superfície paramétrica `body(u, θ)`: seções em superelipse com para-lamas
  esculpidos, caixas de roda, entradas de ar laterais e traseira Kamm.
- Cockpit em gota (vidro escuro), rodas com 10 raios extrudados, discos, pinças vermelhas,
  splitter, saias, difusor, aletas do motor, asa traseira e retrovisores em **fibra de carbono**
  (textura twill gerada em canvas), faróis em LED e lanterna contínua em "X".

## Realismo e desempenho

- Reflexos de estúdio: softboxes brancos e faixas vermelhas pré-filtrados (PMREM) — são eles que
  desenham as curvas da pintura preta com verniz (`MeshPhysicalMaterial` + clearcoat).
- Piso espelhado (`Reflector`) sob um piso translúcido, névoa, sombra de contato.
- **Bloom seletivo**: só LEDs e anéis brilham; reflexos especulares nunca "estouram".
- Tone mapping ACES, MSAA no desktop, granulação e vinheta em CSS.
- Perfil mobile automático: sem piso espelhado, malhas mais leves, DPR limitado, sem MSAA.
- Altura do palco em `lvh` (a barra do navegador mobile não redimensiona o canvas).

## Estrutura

```
src/
  three/   Experience.js (renderer, pós-processamento, render sob demanda)
           car.js · stage.js · materials.js · timeline.js (roteiro: câmera/luzes por cena)
  components/ CinematicExperience.jsx (scroll → p, textos, HUD, rótulos 3D) · Chrome.jsx (loader, menu, trilho de cenas, final)
  lib/     gsap.js · smoothScroll.js · beats.js
debug.html  (só em dev) renderiza qualquer ponto do roteiro: /debug.html?p=0.5
```
