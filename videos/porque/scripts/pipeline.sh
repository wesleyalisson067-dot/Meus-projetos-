#!/bin/bash
# renders everything in out/queue.txt on LANES workers and finalizes each video (cover + mix + QA) as soon as its
# video_raw.mp4 exists. Prints "FINAL <name>" lines; exits when all are final.
cd "$(dirname "$0")/.."
LANES=${LANES:-2}
touch out/queue.stop
for ((i=0; i<LANES; i++)); do CONC=${CONC:-2} scripts/worker.sh > out/worker$i.log 2>&1 & done
while true; do
  left=0
  while read -r c n tot; do
    [ -z "$c" ] && continue
    [ -f out/$n/final.mp4 ] && continue
    left=1
    if [ -f out/$n/video_raw.mp4 ]; then scripts/finalize.sh $n $tot; fi
  done < out/queue.txt
  [ $left = 0 ] && break
  sleep 120
done
wait
echo PIPELINE DONE
