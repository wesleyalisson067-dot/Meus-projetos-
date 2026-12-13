#!/bin/bash
# usage: scripts/finalize.sh <name> <totalFrames>
# Puts the cover (out/capas/capa_<name>.jpg) in front of out/<name>/video_raw.mp4 as the first COVER frames, lays the
# mix (public/<name>_mix.wav) under it delayed by the cover length, embeds the cover as the attached picture, runs QA
# and copies the result to ../<name>.mp4.
cd "$(dirname "$0")/.."
NAME=$1; TOTAL=$2; COVER=${COVER:-4}
RAW=out/$NAME/video_raw.mp4; CAPA=out/capas/capa_$NAME.jpg; MIX=public/${NAME}_mix.wav; OUT=out/$NAME/final.mp4
for f in $RAW $CAPA $MIX; do [ -f "$f" ] || { echo "missing $f"; exit 1; }; done
DMS=$(python3 -c "print(round($COVER*1000/30))")
DUR=$(python3 -c "print(f'{($TOTAL+$COVER)/30:.4f}')")
ffmpeg -nostdin -v error -y -loop 1 -framerate 30 -t "$(python3 -c "print($COVER/30)")" -i "$CAPA" -i "$RAW" -i "$MIX" -i "$CAPA" \
  -filter_complex "[0:v]scale=1080:1920,setsar=1,format=yuv420p[c];[1:v]setsar=1,format=yuv420p[v];[c][v]concat=n=2:v=1:a=0[vo];[2:a]adelay=${DMS}|${DMS},apad[ao]" \
  -map "[vo]" -map "[ao]" -map 3:v -c:v:0 libx264 -preset medium -crf 17 -profile:v:0 high -r 30 -movflags +faststart \
  -c:a aac -b:a 192k -ar 48000 -c:v:1 copy -disposition:v:1 attached_pic -t "$DUR" "$OUT.tmp.mp4" < /dev/null || exit 1
mv "$OUT.tmp.mp4" "$OUT"
python3 scripts/short_qa.py "$OUT" out/$NAME/qa < /dev/null > out/$NAME/qa.txt 2>&1
cp "$OUT" ../${NAME}_3d.mp4
echo "FINAL $NAME -> videos/${NAME}_3d.mp4"
