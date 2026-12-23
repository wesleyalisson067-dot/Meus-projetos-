#!/bin/bash
# render completo com retomada: ./noite.sh pasta
cd "$(dirname "$0")"
DEST="$1"
for tent in 1 2 3; do for p in 0 1; do for a in "B 335" "A 239" "E 287" "C 215" "D 191"; do set -- $a
python3 filme.py $1 $p $2 2 1280 720 12 "$DEST" 2>&1 | grep -E "QUADRO|rror"; done; done; done; echo FIM
