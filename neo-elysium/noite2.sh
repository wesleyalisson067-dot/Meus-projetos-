#!/bin/bash
# render das cenas de rua, com retomada: ./noite2.sh pasta_saida pasta_assets
cd "$(dirname "$0")"
for tent in 1 2; do for p in 0 1; do for a in "R1 263" "R3 215" "R4 275" "R2 179" "R5 155"; do set -- "$1" "$2" $a
python3 rua.py $3 $p $4 2 1280 720 9 "$1" "$2" 2>&1 | grep --line-buffered -E "QUADRO|rror|PIXEL"; done; done; done; echo FIM
