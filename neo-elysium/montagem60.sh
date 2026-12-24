#!/bin/bash
# filme completo em 60 fps: ./montagem60.sh pasta_planos_60 som.wav saida.mp4 [3840:2160] [crf] [preset] [opcoes extras do ffmpeg]
set -e
I=$1;S=$2;O=$3;Z=${4:-3840:2160};Q=${5:-20};E=${6:-medium};shift 6 || true
in=();for p in A R1 B R2 R3 C R4 D R5 E; do in+=(-i "$I/$p.mp4"); done
f="[0]settb=1/60,setpts=N,setsar=1[v0];";k=0;for o in 9.5 20 33.5 40.5 49 57.5 68.5 76 82; do n=$((k+1)); f+="[$n]settb=1/60,setpts=N,setsar=1[i$n];[v$k][i$n]xfade=fade:duration=0.5:offset=$o[v$n];"; k=$n; done
f+="[v9]scale=$Z:flags=lanczos,unsharp=5:5:0.25,fade=in:st=0:d=0.83,fade=out:st=92.5:d=1.4,format=yuv420p[v]"
ffmpeg -nostdin -v error -y "${in[@]}" -i "$S" -filter_complex "$f" -map "[v]" -map 10:a -r 60 -t 94 -c:v libx264 -preset $E -crf $Q "$@" -c:a aac -b:a 256k -movflags +faststart "$O"
