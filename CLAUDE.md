# Regras do projeto

Este repositório tem dois jogos. **Wildsworn** (`web/`, `scenes/`, `scripts/`, `data/`, `tests/` etc.) e **Vagalume 3D** (`vagalume/`). Ao trabalhar em um, não mexa no outro.

## Como conversar
- Responda em português do Brasil.
- Pergunte antes de fazer qualquer coisa que a pessoa não pediu diretamente, de preferência com alternativas para clicar.
- Diga com honestidade o que foi testado, o que é parcial e o que não foi testado em celular real. Não declare pronto o que só foi adicionado ao código.

## Vagalume 3D: regras do jogo
- **Somente o Vagalume possui mecânicas de cabo, fio ou gancho.** Nunca dê isso a outro herói. Cabos de cenário podem.
- Jogo original: nome, personagens e visual próprios, sem material protegido por direitos autorais.
- Não remova funcionalidades nem reconstrua o que funciona; preserve controles, identidade e poderes de cada herói. Tudo que já existe continua desbloqueado.
- Precisa ficar leve no celular: não sacrifique a taxa de quadros. Níveis Baixo, Médio, Alto e Ultra. Meça o custo de efeitos pesados.
- Cada lugar mantém arquitetura e marcos próprios.

## Vagalume 3D: como trabalhar
- Leia `docs/superpowers/specs/2026-12-28-vagalume-fios-e-evolucao-design.md`.
- Código em `vagalume/3d-src/`; `node build.mjs` gera `vagalume/3d.html` (um arquivo só, abaixo de 8 MB). Nunca edite `3d.html` à mão.
- Testes e fotos em `vagalume/ferramentas/` (veja o `LEIAME.md` de lá). Rode todos antes de enviar.
- Versão nova: aumente `versionCode` e `versionName` em `vagalume/android/AndroidManifest.xml`. O aplicativo instalado se atualiza sozinho pelo `vagalume/3d.html` do `main`.
- Ramo de trabalho: `claude/exciting-gates-hk21f4`, juntado ao `main` por PR. Não mexa em outros ramos.
- **A chave de assinatura (`.p12`) e a senha nunca entram no repositório nem aparecem na tela.** A pessoa tem uma cópia em `Vagalume-chave-de-assinatura.zip`. Sem ela, um APK novo não instala por cima do atual.
- Artefato do jogo: https://claude.ai/artifact/AmswAAghUQKapP3wfRuEx1 (atualize esse, não crie outro).

## Situação (29/12/2026)
- Versão atual: 3.4 (Planadora, pipeline gráfico e correção de sete defeitos dos gráficos).
- Próximas etapas, perguntando antes de cada uma: Rajada, Miniatura, desafios exclusivos. Mais adiante: modo foto, animações desbloqueáveis, replay, eventos especiais.
- Modo história: seis histórias independentes de 45 a 60 minutos, sérias, com vozes gravadas dentro do APK. O roteiro em `vagalume/historias/roteiro.txt` aguarda aprovação. Não gaste créditos do ElevenLabs sem autorização.
