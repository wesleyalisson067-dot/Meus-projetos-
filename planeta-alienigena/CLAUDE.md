# Planeta alienígena: instruções para o Claude Code
Objetivo: terminar um vídeo vertical realista (1080x1920, 24 fps, ~62 s) de um planeta totalmente diferente, seguindo `ROTEIRO.md`. Fale com o usuário em português. As referências dele são: arcos de pedra e água turquesa com névoa, selva com cogumelos gigantes, rio de cristais ao entardecer roxo. Criar um mundo original, sem copiar.

## Preparar (Linux ou WSL; Python 3.13)
    pip install bpy==5.3.1 OpenEXR opencv-python-headless numpy scipy
    g++ -O3 -march=native -ffast-math -fopenmp -shared -fPIC lib.cpp -o lib.so
Precisa também de g++ e ffmpeg. No Mac/Windows nativo, a compilação da biblioteca precisa de ajuste.

## Arquivos
- `lib.cpp`: relevo, céu, cena espacial (cena 1, sem Blender) e `frame()`, que monta o quadro final (reprojeção, névoa, raios de sol, desfoque de lente, camada dos dragões, cor, grão).
- `common.py`: ponte ctypes, durações (`DUR`), lentes (`FOV`), câmeras (`cam`) e luz de cada cena (`CEU`, `SOL`, `CEUF`, `NEV`, `PLA`, função `luz`).
- `baixar.py`: baixa para `ativos/` os modelos escaneados, texturas e céus (Poly Haven, CC0). Rodar uma vez.
- `real.py` + `cenas.py`: montam cada cena no Blender/Cycles com o material escaneado e salvam os quadros-chave. `python real.py CENA QUADROS LxAxAMOSTRAS PASTA`
- `dragao.py`: dragões que voam (`VOO`) e pousados (`POUSO`), todos os quadros. Rodar depois de `real.py` na mesma pasta. `python dragao.py CENA QUADROS LxAxAMOSTRAS PASTA`
- `make.py`: `python make.py cena PASTA N` gera `cenaN.mp4`; `python make.py final PASTA trilha.wav video.mp4` junta tudo.
- `trilha.py`: `python trilha.py trilha.wav` sintetiza a trilha.
- `render.sh`: faz tudo para todas as cenas; dá para parar e retomar. `./render.sh PASTA`
- `assets.py`: materiais e formas de apoio. `scene.py`: versão antiga das cenas (sem uso).
- `CREDITOS.md`: autores dos dragões, que precisam ser citados ao publicar.

## Técnica
Quadros-chave no Cycles a cada 8 (selva, rio, noite, flores) ou 12 quadros; os do meio saem da reprojeção pela profundidade. Os dragões são renderizados em todos os quadros, com borrão de movimento, e entram por profundidade. Cada cena usa de 4 a 8 GB: rodar uma por vez. `MALHA=1000` deixa o relevo leve para testes.

## Referências do usuário
`referencias/referencia-1-cidade.mp4` e `referencias/referencia-2-selva.mp4` são gravações de tela do Instagram. Extraia quadros com ffmpeg e olhe antes de ajustar as cenas. Servem só para o nível de realismo, luz, névoa e densidade: não copiar as cenas, nem usar trechos, imagens ou áudio delas no vídeo final. Ignorar a interface do aplicativo.
