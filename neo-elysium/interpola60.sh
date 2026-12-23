#!/bin/bash
# 24 -> 60 fps por compensacao de movimento, um plano por vez: ./interpola60.sh prefixo_quadros n_quadros saida.mp4
set -e
P=$1;N=$2;O=$3;[ -s "$O" ] && { echo "JA $O"; exit 0; }
OUT=$((N*5/2))
ffmpeg -nostdin -v error -y -framerate 24 -i "${P}%04d.png" -vf "hqdn3d=1.5:1.5:4:4,minterpolate=fps=60:mi_mode=mci:mc_mode=aobmc:me_mode=bidir:me=umh:vsbmc=1:search_param=64:scd=none,tpad=stop_mode=clone:stop=30" -frames:v $OUT -c:v libx264 -threads 1 -preset veryfast -crf 8 -pix_fmt yuv444p "$O.parcial.mp4"
mv "$O.parcial.mp4" "$O"; echo "PRONTO $O $(date +%T)"
