#!/bin/bash
# renders every "Comp name total" line of out/queue.txt in order (re-read each round), one at a time
cd "$(dirname "$0")/.."
while true; do
  while pgrep -f "scripts/render.sh" >/dev/null; do sleep 20; done
  next=""
  while read -r c n tot; do [ -z "$c" ] && continue; [ -f out/$n/video_raw.mp4 ] && continue; next="$c $n $tot"; break; done < out/queue.txt
  [ -z "$next" ] && { sleep 60; [ -f out/queue.stop ] && exit 0; continue; }
  set -- $next; mkdir -p out/$2
  scripts/render.sh $1 $2 $3 > out/$2/render.log 2>&1
done
