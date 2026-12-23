#!/bin/bash
# filme completo: ./montagem2.sh pasta_cidade pasta_ruas som.wav saida.mp4 [3840:2160] [crf]
set -e
C=$1;R=$2;S=$3;O=$4;Z=${5:-3840:2160};Q=${6:-20}
in=();for p in "$C/A" "$R/R1_" "$C/B" "$R/R2_" "$R/R3_" "$C/C" "$R/R4_" "$C/D" "$R/R5_" "$C/E"; do in+=(-framerate 24 -i "$p%04d.png"); done
X="fade:duration=0.5";f="[0]settb=1/24[v0];";k=0;for o in 9.5 20 33.5 40.5 49 57.5 68.5 76 82; do n=$((k+1)); f+="[$n]settb=1/24[i$n];[v$k][i$n]xfade=$X:offset=$o[v$n];"; k=$n; done
f+="[v9]hqdn3d=1.5:1.5:4:4,scale=$Z:flags=lanczos,unsharp=5:5:0.45,fade=in:0:20,fade=out:st=92.5:d=1.4,format=yuv420p[v]"
ffmpeg -v error -y "${in[@]}" -i "$S" -filter_complex "$f" -map "[v]" -map 10:a -t 94 -c:v libx264 -preset medium -crf $Q -c:a aac -b:a 256k -movflags +faststart "$O"
