#!/bin/bash
# render das cenas de rua, com retomada: ./noite2.sh pasta_saida pasta_assets
# primeiro amostras espalhadas de todas as cenas, depois quadros pares, depois impares
cd "$(dirname "$0")"
O=$1;A=$2
for t in 1 2; do for q in "20 70" "0 2" "1 2"; do read ini passo <<<"$q"; for a in "R4 275" "R2 179" "R3 215" "R1 263" "R5 155"; do set -- $a
python3 rua.py $1 $ini $2 $passo 1280 720 10 "$O" "$A" 2>&1 | grep --line-buffered -E "QUADRO|rror|PIXEL"; done; done; done; echo FIM
