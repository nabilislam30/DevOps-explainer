#!/bin/bash
# Join the rendered segments, add the score, and write the four exports to $OUT (default: ./out).
set -e
cd "$(dirname "$0")"
OUT="${OUT:-out}"
mkdir -p "$OUT"
for P in 1 2; do
  [ $P = 1 ] && NAME="Part1-ShipIt" || NAME="Part2-KeepItAlive"
  for H in li tt; do
    [ $H = li ] && LABEL=LinkedIn || LABEL=InstagramTikTok
    printf "file 'p${P}_a.mp4'\nfile 'p${P}_b.mp4'\nfile 'p${P}_c.mp4'\nfile 'p${P}_d.mp4'\nfile 'p${P}_e.mp4'\nfile 'p${P}_f_${H}.mp4'\n" > seg/list_${P}_${H}.txt
    ffmpeg -v error -y -f concat -safe 0 -i seg/list_${P}_${H}.txt -c copy seg/v_${P}_${H}.mp4
    ffmpeg -v error -y -i seg/v_${P}_${H}.mp4 -i seg/audio_p${P}_${H}.wav -map 0:v -map 1:a -c:v copy -c:a aac -b:a 192k -shortest -movflags +faststart \
      "$OUT/KubernetesDeepDive-${NAME}-Trailer-${LABEL}.mp4"
  done
done
for f in "$OUT"/KubernetesDeepDive-*.mp4; do echo "$(basename "$f") $(ffprobe -v error -show_entries format=duration -of csv=p=0 "$f")s"; done
