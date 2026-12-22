# Planeta alienígena: instruções para o Claude Code
Objetivo: terminar um vídeo vertical realista (1080x1920, 24 fps, ~62 s) de um planeta totalmente diferente, seguindo `ROTEIRO.md`. Fale com o usuário em português. As referências dele são: arcos de pedra e água turquesa com névoa, selva com cogumelos gigantes, rio de cristais ao entardecer roxo. Criar um mundo original, sem copiar.

## Preparar (Linux ou WSL; Python 3.13)
    pip install bpy==5.3.1 OpenEXR opencv-python-headless numpy scipy
    g++ -O3 -march=native -ffast-math -fopenmp -shared -fPIC lib.cpp -o lib.so
Precisa também de g++ e ffmpeg. No Mac/Windows nativo, a compilação da biblioteca precisa de ajuste.

## Arquivos
- `lib.cpp`: relevo, céu, cena espacial (cena 1, sem Blender) e `frame()`, que monta o quadro final (reprojeção, névoa, raios de sol, bloom, partículas, criaturas, cor).
- `common.py`: ponte ctypes, durações (`DUR`), lentes (`FOV`), câmeras (`cam`).
- `assets.py`: materiais e modelos procedurais.
- `scene.py`: monta cada cena no Blender/Cycles e salva quadros-chave com cor e profundidade.
  `python scene.py CENA QUADROS LARGURAxALTURAxAMOSTRAS PASTA`, ex.: `mkdir test; python scene.py 2 0,12,24 720x1280x32 test`
- `still.py`: finaliza quadros para conferir. `python still.py test 2_60 4_60` gera `still.jpg`
- `skytest.py`: prévia dos céus.

## Técnica
Renderizar no Cycles só um quadro-chave a cada 8 a 12 quadros (6 a 8 nas cenas de selva) e gerar os intermediários com `frame()`, que reprojeta os dois vizinhos pela profundidade. Com placa de vídeo, ligar a GPU no Cycles e renderizar todos os quadros, o que dá melhor qualidade.

## Estado
As dez cenas estão prontas e conferidas no início, no meio e no fim. A interpolação foi comparada com quadros renderizados de verdade.
- `make.py`: `python make.py cena PASTA N` gera `cenaN.mp4` dos quadros-chave; `python make.py final PASTA trilha.wav video.mp4` junta tudo.
- `trilha.py`: `python trilha.py trilha.wav` sintetiza a trilha.
- Quadros-chave a cada 8, em 1080x1920 com 8 amostras: `python scene.py N 0,8,16,... 1080x1920x8 PASTA` (pula os que já existem, dá para retomar). O último precisa passar do fim da cena.
- `MALHA=800` no ambiente deixa o relevo mais leve para testes rápidos.

## Referências do usuário
`referencias/referencia-1-cidade.mp4` e `referencias/referencia-2-selva.mp4` são gravações de tela do Instagram. Extraia quadros com ffmpeg e olhe antes de ajustar as cenas. Servem só para o nível de realismo, luz, névoa e densidade: não copiar as cenas, nem usar trechos, imagens ou áudio delas no vídeo final. Ignorar a interface do aplicativo.
