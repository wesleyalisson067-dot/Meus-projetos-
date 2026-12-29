#!/usr/bin/env bash
# bash rodar.sh suites|navegador|partidas|imagem : roda o grupo em paralelo (4 por vez); saídas em saida/
cd "$(dirname "$0")"; mkdir -p saida
case "${1:?suites, navegador, partidas ou imagem}" in
suites) cd ../3d-src; { ls teste*.mjs | grep -v -e biomas -e modos; for b in 1 2 3 4; do echo "teste-biomas.mjs $b"; done; printf 'teste-modos.mjs %s\n' "0 dobra" "1 parafuso" "4 mola" "5 vagalume" "9 mare" "13 galinha" "14 dobra" "15 pintinho"; } | xargs -P4 -I{} sh -c 'n=$(echo "{}"|tr " " _); node {} > ../ferramentas/saida/$n.txt 2>&1; echo "saida $? : {}"' | sort;;
navegador) printf '%s\n' k1 k2 k3 f1 f2 f3 g1 g2 g3 c24 c26 m1 m2 m3 pwa tela ch err err-ultra defeitos ajuste lampioes | xargs -P4 -I{} sh -c 'timeout 200 node {}.cjs > saida/{}.txt 2>&1; echo "{} saida $? sem-erros $(grep -c "erros \[\]" saida/{}.txt)"' | sort;;
partidas) seq 0 15 | xargs -P4 -I{} sh -c 'timeout 200 node jogaT.cjs {} > saida/partida_{}.txt 2>&1'; echo "partidas $(cat saida/partida_* | grep -c '"id"'); com erro: $(grep -L 'erros \[\]' saida/partida_*)"; echo "estranhas fora da corrida: $(grep -h '"estranho":{"' saida/partida_* | grep -vc corrida)";;
imagem) printf '%s\n' 0,1,2,3 4,5,6,7 8,9,10,11 12,13,14,15 | xargs -P4 -I{} sh -c 'M={} timeout 200 node corte.cjs';;
esac
