#!/bin/bash
# watches out/queue.txt: finalizes every video whose video_raw.mp4 exists but has no final.mp4 yet; exits when all are done
cd "$(dirname "$0")/.."
while true; do
  left=0
  while read -r c n tot; do
    [ -z "$c" ] && continue
    [ -f out/$n/final.mp4 ] && continue
    left=1
    [ -f out/$n/video_raw.mp4 ] && grep -q "ALLDONE" out/$n/render.log 2>/dev/null && scripts/finalize.sh $n $tot < /dev/null >> out/finalizer.log 2>&1
  done < out/queue.txt
  [ $left = 0 ] && grep -q "^Cebola" out/queue.txt && [ -f out/cebola/final.mp4 ] && exit 0
  sleep 60
done
