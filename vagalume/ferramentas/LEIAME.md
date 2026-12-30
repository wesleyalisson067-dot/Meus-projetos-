# Ferramentas de teste do Vagalume 3D

`bash rodar.sh suites` (regras em Node), `navegador` (telas, controles, shaders), `partidas` (64 partidas ao acaso nos 16 mapas), `imagem` (corte ligado e desligado dão a mesma imagem).

- `PAG=arquivo.html`: testa outra versão do jogo (serve para comparar antes e depois).
- `M=0 G=alto node custo3.cjs`: custo do quadro (mediana). Rode sozinho, sem outros testes ao mesmo tempo.
- `node perto.cjs saida/n alto gente,carro,agua3`: fotos de cenas. `python3 cola.py saida/x.jpg 2 a.jpg b.jpg`: montagem.
- `node menuT.cjs 800 380 nome`: menus. `node cac.cjs normal|semfita|semmotor`: som.
- `M=medio,alto node pipe.cjs`: o que cada efeito muda em cada nível.
- `node defeitos.cjs` (relevo, faíscas, perda da memória da placa, normais) e `node ajuste.cjs` (qualidade automática e aparelho sem ponto flutuante): defeitos da 3.3 que não podem voltar. `node lampioes.cjs`: nada sólido nos fios (lampião ou varal) entre os prédios. Entram no grupo `navegador`.
- `TRABALHO=pasta bash apk.sh`: APK. A pasta precisa de `sdk/` (Android) e `chave/` (`vagalume.p12` e `senha`), que ficam fora do repositório.
- `TRABALHO=pasta bash apk-medicao.sh`: APK "Vagalume Teste", com o botão "Medir desempenho" (`3d-src/medicao.js`). Não se publica.
- `bash envia.sh "título" corpo.md`: depois do commit, envia o ramo e junta ao `main` por PR.

Um "salto de posição" por corrida nas partidas é só o recomeço da corrida.
