#!/usr/bin/env bash
set -euo pipefail; cd "$(dirname "$0")"; T=$(mktemp -d); trap 'rm -rf "$T"' EXIT
javac -encoding UTF-8 -d "$T" src/Atualizador.java teste/Teste.java; java -Dfile.encoding=UTF-8 -Dstdout.encoding=UTF-8 -cp "$T" br.vagalume.passeio.Teste ../3d.html
