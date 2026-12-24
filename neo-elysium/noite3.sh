#!/bin/bash
# cenas de rua nitidas: ./noite3.sh pasta_saida pasta_assets "R4 275" "R2 179" ...  (retoma de onde parou)
# sem borrao de movimento no render: o limpador de ruido recebe textura limpa e nao "derrete" frutas, bandeja e robos
# a memoria cresce durante a cena e o sistema pode matar o rua.py: repete a cena ate nao faltar quadro (no maximo 8 vezes)
cd "$(dirname "$0")"
O=$1;A=$2;shift 2;export BLUR=0 PREF=ACCURATE
falta(){ local k c=0; for k in $(seq $2 $4 $3); do [ -s "$O/$(printf '%s_%04d.png' $1 $k)" ] || c=$((c+1)); done; echo $c; }
for a in "$@"; do read -r p n <<< "$a"
 for t in 1 2 3 4 5 6 7 8; do
  [ "$(falta $p 0 $n 1)" = 0 ] && break
  for i in 0 1; do
   [ "$(falta $p $i $n 2)" = 0 ] && continue
   python3 rua.py $p $i $n 2 1280 720 10 "$O" "$A" 2>&1 | grep --line-buffered -E "QUADRO|rror|PIXEL"
   echo "SAIU $p $i codigo ${PIPESTATUS[0]} faltam $(falta $p $i $n 2)"
  done
 done
 echo "CENA $p faltam $(falta $p 0 $n 1)"
done; echo FIM
