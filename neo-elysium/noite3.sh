#!/bin/bash
# cenas de rua nitidas: ./noite3.sh pasta_saida pasta_assets "R4 275" "R2 179" ...  (retoma de onde parou)
# sem borrao de movimento no render: o limpador de ruido recebe textura limpa e nao "derrete" frutas, bandeja e robos
cd "$(dirname "$0")"
O=$1;A=$2;shift 2;export BLUR=0 PREF=ACCURATE
for t in 1 2; do for a in "$@"; do set -- $a "$@"; p=$1;n=$2;shift 2
for q in "0 2" "1 2"; do set -- $q "$@"; i=$1;s=$2;shift 2; python3 rua.py $p $i $n $s 1280 720 10 "$O" "$A" 2>&1 | grep --line-buffered -E "QUADRO|rror|PIXEL"; done; done; done; echo FIM
