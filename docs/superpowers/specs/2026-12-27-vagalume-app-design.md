# Vagalume 3D como aplicativo
- **Android:** APK feito por `vagalume/android/build.sh`, com o jogo inteiro dentro. A tela gira com o
  aparelho e o botão Voltar pausa. Android 7 ou mais novo. Única permissão: internet, só para atualizar.
- **Atualização automática:** ao abrir, o APK procura o `3d.html` publicado a partir do `main`. Só aceita
  arquivo completo e com versão maior. Na tela de abertura troca na hora; durante o jogo, vale na próxima
  vez. Sem internet usa o que tem; se a versão baixada não abrir, volta para a do APK.
- **Versão:** `3d-src/build.mjs` grava data e hora no jogo. Mudanças no aplicativo em si pedem APK novo,
  com `versionCode` maior e a mesma chave.
- **iPhone, iPad e computador:** versão instalável pelo navegador (`app.webmanifest` e `sw.js`).
- A chave de assinatura do APK não fica no repositório. Sem ela, não dá para atualizar por cima.
- O ícone é original: `vagalume/icones/icone.svg`.
