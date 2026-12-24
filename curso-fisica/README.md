# Curso de Física

Curso interativo em português: 20 módulos, do zero às fronteiras da pesquisa. HTML, CSS, JavaScript e Three.js, sem etapa de build.

Para abrir: `python3 -m http.server` nesta pasta e `http://localhost:8000`.

```
index.html           carrega tudo; cada aula tem uma linha <script>
js/mapa.js           lista de módulos e aulas (a posição define a numeração)
js/ferramentas.js    palco 3D, setas, rótulos, barra de tempo, sliders e gráfico
js/app.js            navegação, exercícios e progresso (localStorage)
aulas/m0-a1.js       módulo 0, aula 1: texto e simulações
vendor/              Three.js r147 e KaTeX 0.16.11 (licença MIT)
```

Nova aula: criar `aulas/mX-aY.js` que registra `Curso.aulas['mX-aY'] = { titulo, onde, html, iniciar }`,
onde `iniciar()` devolve os palcos criados, e incluir o `<script>` em `index.html` antes de `js/app.js`.

Professor: `js/professor.js` (personagem, lousa e tocador), `aulas/m0-a1-fala.js` (roteiro com os tempos),
`audio/m0-a1/N.mp3` (voz do trecho N) e `aulas/m0-a1-boca.js` (gerado por `ferramentas/boca.py`).
Trecho sem mp3 usa a voz do navegador.
