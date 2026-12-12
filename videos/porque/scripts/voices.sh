#!/bin/bash
# TTS + word timings for every video (or the ones given)
cd "$(dirname "$0")/.."
for n in ${@:-comodo pe_dorme holofote ouvido bocejo despertador sorvete}; do
  python3 scripts/kokoro_tts.py voice/$n/take.txt voice/$n/take.wav pm_santa 1.12 > voice/$n/tts.log 2>&1 &&
  python3 scripts/voice_prep.py voice/$n/take.wav voice/$n 1.12 > voice/$n/prep.log 2>&1 && echo "VOICE $n $(head -1 voice/$n/prep.log)"
done
echo VOICES_DONE
