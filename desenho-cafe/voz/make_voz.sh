#!/bin/bash
# Narração nova (mais lenta e clara): Piper faber, sem acelerar e sem cortar pausas, com um tratamento leve de clareza.
# Uso (da pasta do projeto): bash voz/make_voz.sh   -> voz/voice.wav + voz/words_new_orig.json + voz/warp.json + src/videos/cafe/warp.ts
set -e
M=${PIPER_MODELS:-/tmp/claude-0/tts}
python3 -m piper -m $M/pt_BR-faber-medium.onnx -f /tmp/raw2.wav --length-scale 0.92 --noise-scale 0.45 --noise-w 0.55 --sentence-silence 0.42 < voz/roteiro.txt
ffmpeg -y -v error -i /tmp/raw2.wav -af "adelay=350:all=1,highpass=f=80,equalizer=f=250:t=q:w=1:g=-2,equalizer=f=2800:t=o:w=1.2:g=3.5,equalizer=f=5500:t=o:w=1:g=1.5,acompressor=threshold=0.08:ratio=2.2:attack=8:release=120:makeup=2,aresample=48000" -ac 1 voz/voice.wav
python3 voz/make_warp.py
