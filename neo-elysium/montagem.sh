#!/bin/bash
# junta os planos, amplia para 4K e poe o som: ./montagem.sh pasta som.wav saida.mp4 [3840:2160] [crf] [fps_entrada passo]
set -e
D=$1;S=$2;O=$3;R=${4:-3840:2160};Q=${5:-20}
in=();for p in A B C D E; do in+=(-framerate 24 -i "$D/$p%04d.png"); done
X="fade:duration=0.5"
ffmpeg -v error -y "${in[@]}" -i "$S" -filter_complex "\
[0]settb=1/24[a];[1]settb=1/24[b];[2]settb=1/24[c];[3]settb=1/24[d];[4]settb=1/24[e];\
[a][b]xfade=$X:offset=9.5[ab];[ab][c]xfade=$X:offset=23[abc];[abc][d]xfade=$X:offset=31.5[abcd];[abcd][e]xfade=$X:offset=39,\
hqdn3d=1:1:3:3,scale=$R:flags=lanczos,unsharp=5:5:0.45,fade=in:0:20,fade=out:st=49.6:d=1.4,format=yuv420p[v]" \
-map "[v]" -map 5:a -t 51 -c:v libx264 -preset medium -crf $Q -c:a aac -b:a 256k -movflags +faststart "$O"
