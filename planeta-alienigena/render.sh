#!/bin/bash
# Renderização final, dá para parar e retomar (pula o que já existe).  PY=python ./render.sh PASTA [cenas]
P=$1; shift; C=${*:-2 3 4 5 6 7 8 9 10}; PY=${PY:-python}; mkdir -p $P; cd "$(dirname "$0")"
declare -A D=([2]=156 [3]=156 [4]=180 [5]=156 [6]=168 [7]=180 [8]=156 [9]=156 [10]=156)
[ -f $P/cena1.mp4 ] || $PY make.py cena $P 1 >> $P/m1.log 2>&1
for s in $C; do n=${D[$s]}; case $s in 4|5|6|10) p=8;; *) p=12;; esac
 for v in 1 2; do $PY real.py $s $(seq -s, 0 $p $((n+p-1))) 1080x1920x10 $P >> $P/r$s.log 2>&1; done
 for v in 1 2; do $PY dragao.py $s $(seq -s, 0 $n) 1080x1920x20 $P >> $P/d$s.log 2>&1; done
 $PY make.py cena $P $s >> $P/m$s.log 2>&1; echo "PRONTA $s $(date +%T)" >> $P/progresso.txt
done
