# Curso de Física: auditoria e roteiro

## 1. O que foi corrigido e feito nesta rodada

- **Página quebrada (corrigido).** Sem `charset` UTF-8 declarado, o navegador lia os
  arquivos como Windows-1252: o título saía “FÃ-sica”, o regex de normalização de
  `dados.js` virava um intervalo inválido e o script morria com `AREAS is not defined`.
  Resultado: nenhuma área aparecia. Agora há `<meta charset="utf-8">` e o regex usa `\u0300-\u036f`.
- **Progresso salvo no navegador.** Cada aula pode ser marcada como concluída (botão no
  tópico). A grade mostra barra por assunto, o total do curso, “Continuar de onde parei”
  e um botão para zerar. Os dados ficam em `localStorage` (chave `fisica-progresso-v1`).
- **Laboratório 3D (piloto).** `lab3d.js`, com Three.js 0.160 via jsDelivr. Cobre os três
  tópicos de lançamento oblíquo (alcance, altura máxima, tempo de voo). Tem câmera orbital
  com zoom, pausa, câmera lenta (¼), avanço quadro a quadro, reinício, sliders para v₀, θ e g,
  seletor de planeta, vetores (v, vₓ, vᵧ, g), trajetória prevista e percorrida, rótulos 3D,
  gráfico x(t)/y(t) ao vivo e valores ao vivo. A trajetória vem da integração de F = m·a
  (Euler semi-implícito, passo 1/1200 s), conferida contra as fórmulas fechadas.

## 2. Auditoria do site (estado antes desta rodada)

### Crítico
1. Página não renderizava fora de ambiente UTF-8 (ver seção 1).

### Currículo: lacunas
2. Só cobre ensino médio: 14 áreas e 126 tópicos. Não há nenhum conteúdo de nível superior.
3. Faltam por completo: matemática instrumental (álgebra, trigonometria, vetores, funções,
   cálculo, EDOs, complexos, álgebra linear), medidas e unidades, rotação e momento angular
   (só torque e alavanca), física estatística, circuitos RC, equações de Maxwell, ondas
   eletromagnéticas, óptica física, relatividade geral, quântica (Schrödinger, incerteza,
   emaranhamento), átomos, moléculas, física nuclear, partículas (Modelo Padrão), matéria
   condensada, astrofísica, cosmologia, teoria quântica de campos, gravidade quântica e cordas.
4. Física moderna tem 9 tópicos isolados (fóton, fotoelétrico, De Broglie, Lorentz, dilatação,
   contração, decaimento). Não há modelo atômico nem equação de Schrödinger.
5. Não há pré-requisito ensinado antes do uso. Ex.: Coulomb e campo usam vetores sem
   que vetores tenham aula própria.

### Profundidade das aulas
6. Cada tópico tem: ilustração, gráfico, uma fórmula, um parágrafo de “lógica por trás”, um
   exemplo resolvido, uma demonstração em poucos passos e uma nota de origem histórica.
7. Não há exercícios com gabarito, nem erros conceituais comuns, nem resumo com ponte para a
   próxima aula. As sugestões do assistente prometem “exercício” e “erros comuns”, mas o
   conteúdo não os tem.
8. Aulas não são divididas em partes numeradas. Não há derivação completa de todas as fórmulas.

### Laboratórios e visual
9. Tudo é canvas 2D. Não havia nenhuma cena 3D nem câmera orbital (só o piloto acima tem).
10. Simulações são cenas simples (bloco, carro, bola). Não há fundo de universo, nem campos e
    partículas visíveis em eletromagnetismo e quântica.
11. Base visual boa: tema claro e escuro, layout responsivo, sem overflow no celular.

### Aprendizado
12. Sem progresso (agora há, ver seção 1), sem teste de domínio, sem desafio final por módulo,
    sem revisão de conceitos-chave. O mapa é só a grade de assuntos.

### Técnico
13. Um único `index.html` com a lógica, scripts gigantes em linhas longas, sem build e sem
    testes automatizados.
14. O assistente usa um `sampler` injetado pelo ambiente do claude.ai. Fora dele não responde,
    e não foi testado aqui.

## 3. Padrão de aula (pedido do autor)

Título e lugar no mapa → pergunta central → intuição com analogia → animação 3D principal →
laboratório 3D guiado → matemática com derivação passo a passo → exemplos do simples ao difícil
→ erros conceituais → exercícios com gabarito → resumo e ponte. Aula grande vira partes numeradas.

## 4. Roteiro de conteúdo (fases)

| Fase | Conteúdo | Situação |
|------|----------|----------|
| 0 | Correções, progresso, laboratório piloto | feito (esta rodada) |
| 1 | Ferramentas matemáticas e medidas: unidades, funções, trigonometria e vetores (aulas 1.1 a 1.3, com laboratórios); derivada, integral, EDOs, complexos e álgebra linear | em andamento: 1.1 a 1.3 prontas |
| 2 | Mecânica completa: cinemática, dinâmica, rotação, momento angular, trabalho e energia, impulso | parcial (ensino médio) |
| 3 | Oscilações, ondas, fluidos, termodinâmica e física estatística | parcial |
| 4 | Eletromagnetismo: eletrostática, circuitos, magnetismo, Maxwell, ondas EM, óptica | parcial |
| 5 | Relatividade restrita e geral, buracos negros, ondas gravitacionais | a fazer |
| 6 | Quântica: função de onda, Schrödinger, incerteza, emaranhamento, átomos, moléculas | a fazer |
| 7 | Nuclear, partículas, Modelo Padrão, matéria condensada, semicondutores | a fazer |
| 8 | Astrofísica e cosmologia | a fazer |
| 9 | Fronteiras: QFT, gravidade quântica, cordas, problemas em aberto | a fazer |

Testes de domínio e desafio final: a implementar em cada módulo, junto com a fase.

## 5. Próxima aula

A próxima aula da fase 1 é **1.1 Medidas, unidades e notação científica** (já pronta no site, na grade do início).
Depois vêm 1.2 Funções e gráficos e 1.3 Trigonometria e vetores. Elas são o pré-requisito de Cinemática,
que só deve ser estudada depois da fase 1.
