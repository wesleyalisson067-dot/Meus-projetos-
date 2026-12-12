#!/bin/bash
# one render worker: takes the first "Comp name total" line of out/queue.txt that has no video_raw.mp4 and that no
# other worker has claimed (mkdir out/<name>/.claim is atomic), renders it, repeats. Run two for two lanes.
cd "$(dirname "$0")/.."
while true; do
  next=""
  while read -r c n tot; do
    [ -z "$c" ] && continue; [ -f out/$n/video_raw.mp4 ] && continue
    mkdir -p out/$n; mkdir out/$n/.claim 2>/dev/null || continue
    next="$c $n $tot"; break
  done < out/queue.txt
  [ -z "$next" ] && { [ -f out/queue.stop ] && exit 0; sleep 60; continue; }
  set -- $next
  scripts/render.sh $1 $2 $3 > out/$2/render.log 2>&1
done
