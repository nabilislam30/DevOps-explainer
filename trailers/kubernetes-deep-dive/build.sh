#!/bin/bash
# Build both Kubernetes Deep Dive trailers from scratch: timing, score, video, then the four exports.
#   ./build.sh            -> out/KubernetesDeepDive-Part{1,2}-...-Trailer-{LinkedIn,InstagramTikTok}.mp4
# Needs: node, python3 with numpy, ffmpeg, and `npm install` run in this folder (gsap + playwright with Chromium).
set -e
cd "$(dirname "$0")"
LI=nabilislam   # handle on the LinkedIn cut
TT=devwithnabil # handle on the Instagram and TikTok cut
mkdir -p seg

# 1. Timing sheets (cues1.js, cues2.js) shared by the page and the score.
python3 mkcues.py

# 2. Score, one per export so the typing clicks match the handle's length.
for P in 1 2; do
  for H in li tt; do
    [ $H = li ] && HANDLE=$LI || HANDLE=$TT
    python3 audio2.py $P seg/raw${P}_$H.wav $((${#HANDLE} + 1))
    ffmpeg -v error -y -i seg/raw${P}_$H.wav -af loudnorm=I=-14:TP=-1.5:LRA=11 -ar 48000 seg/audio_p${P}_$H.wav
  done
done

# 3. Video, in segments rendered four at a time (boundaries are whole frames at 30 fps).
cat > seg/jobs.txt <<EOF
1 seg/p1_a.mp4 0 14.5 $LI
1 seg/p1_b.mp4 14.5 29.0 $LI
1 seg/p1_c.mp4 29.0 43.6 $LI
1 seg/p1_d.mp4 43.6 50.0 $LI
1 seg/p1_e.mp4 50.0 56.4 $LI
1 seg/p1_f_li.mp4 56.4 62.2 $LI
1 seg/p1_f_tt.mp4 56.4 62.2 $TT
2 seg/p2_a.mp4 0 14.3 $LI
2 seg/p2_b.mp4 14.3 28.6 $LI
2 seg/p2_c.mp4 28.6 43.0 $LI
2 seg/p2_d.mp4 43.0 50.1 $LI
2 seg/p2_e.mp4 50.1 57.5 $LI
2 seg/p2_f_li.mp4 57.5 63.3 $LI
2 seg/p2_f_tt.mp4 57.5 63.3 $TT
EOF
xargs -P 4 -L 1 sh -c 'PART=$0 node render.js video $1 $2 $3 $4 > $1.log 2>&1 && echo "rendered $1"' < seg/jobs.txt
if grep -l "PAGE ERROR" seg/*.log; then echo "page errors above"; exit 1; fi

# 4. Join, add the score, write the exports.
bash finish.sh
