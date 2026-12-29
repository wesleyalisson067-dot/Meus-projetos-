# Regras da equipe (20 frentes)

Pedido do dono (27/12/2026): "melhorar tudo no jogo". Personagens e criaturas bonitos e com estilo, articulações
melhores, mundo com relevo, florestas, mato, pedras e animais para caçar, história no mundo, missões dentro e fora
da história, gráficos bonitos. Ele achou o mundo e os personagens feios. Meta: mudança visível, não ajuste pequeno.

Jogo: Three.js no navegador e no celular, sem etapa de build. Leia CONTRATO.md só nas partes da sua área.
`index.html` + `js/jogo.js` montam o jogo. Recursos só CC0, CC-BY ou MIT, com crédito em `creditos/<area>.md`.
Personagens sempre no mínimo com roupa de baixo. Personagens e criaturas originais.

0. Sua frente está em FRENTES.md, com os arquivos que são seus.
1. Mexa SÓ nos arquivos da sua área. Precisa de mudança em arquivo de outro ou em `js/jogo.js`? Escreva no relatório.
   Se precisar ligar algo ao jogo, entregue uma função num arquivo seu e diga as linhas que o líder deve pôr.
2. Sem git. Sem editar CONTRATO.md nem este arquivo.
3. A máquina tem 4 núcleos, sem GPU, e é dividida por 20. Todo navegador ou Blender roda com trava:
   `flock /tmp/feralume-pesado-N.lock <comando>` com N = 1, 2 ou 3 (escolha uma livre; nunca rode sem trava:
   `flock -n /tmp/feralume-pesado-1.lock true && echo 1 || echo 2`). Nunca mate processo que não é seu.
4. Fotos: `node ferramentas/foto.mjs testes/<sua>.html saida.png --js "..."` ou `node ferramentas/foto_jogo.mjs <pasta> "<js>"`.
   Guarde em `$SCRATCHPAD/<sua-area>/`. Olhe suas fotos com olho crítico.
5. Salve cedo e sempre deixe os arquivos carregando sem erro (`node --check --input-type=module < arquivo`):
   o limite de uso pode cortar você no meio.
6. Economize: leia só o necessário. Relatório final curto: o que melhorou, caminho da melhor foto antes/depois,
   o que falta, linhas para o líder pôr.
