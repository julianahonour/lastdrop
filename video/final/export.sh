#!/usr/bin/env bash
set -euo pipefail

work=${1:?Pass the film working directory}
out=${2:?Pass the export directory}
mkdir -p "$out"
capture=${LASTDROP_RENDER_DIR:-"$work/final-render"}
duration=$(<"$capture/duration.txt")
visual=${LASTDROP_ALIGNED_VISUAL:-"$capture/film-visual.webm"}
offset=0
if [[ -z ${LASTDROP_ALIGNED_VISUAL:-} ]]; then
  ffmpeg -hide_banner -i "$visual" -t 5 -vf 'blackdetect=d=0.20:pix_th=0.08:pic_th=0.98' -an -f null - >"$out/preroll-check.log" 2>&1
  offset=$(awk '/black_start:0[[:space:]]/ { for(i=1;i<=NF;i++) if($i ~ /^black_end:/) {sub("black_end:","",$i); print $i; exit} }' "$out/preroll-check.log")
  test -n "$offset"
fi
printf 'Visual preroll %s seconds; authored duration %s seconds.\n' "$offset" "$duration"

vf="subtitles=filename='$work/lastdrop.vtt':force_style='FontName=DejaVu Sans,FontSize=12,MarginV=9,BorderStyle=3,Outline=2,Shadow=0,PrimaryColour=&H00F1FAFF,BackColour=&H002D1B24,OutlineColour=&H002D1B24'"
ffmpeg -v error -y -filter_complex_threads 1 -ss "$offset" -i "$visual" -i "$work/mix.wav" \
  -filter_complex "[0:v]fps=25,tpad=stop_mode=clone:stop_duration=1,split=2[m][w];[m]$vf[master];[w]scale=1600:900[web]" \
  -map '[master]' -map 1:a -t "$duration" -af apad -c:v libx264 -threads 2 -preset veryfast -crf 17 -pix_fmt yuv420p -c:a aac -b:a 192k -movflags +faststart "$out/LastDrop-final-master.mp4" \
  -map '[web]' -map 1:a -t "$duration" -af apad -c:v libx264 -threads 2 -preset veryfast -crf 23 -pix_fmt yuv420p -c:a aac -b:a 128k -movflags +faststart "$out/LastDrop-web.mp4"
cp "$work/lastdrop.vtt" "$out/LastDrop-captions.vtt"
ffmpeg -v error -y -i "$capture/scene-1.png" -vf 'scale=1280:720' -frames:v 1 -c:v libwebp -quality 88 "$out/LastDrop-video-poster.webp"
for clip in "$out/"*.mp4; do
  ffmpeg -v error -xerror -i "$clip" -f null -
  ffprobe -v error -show_entries stream=codec_name,width,height,r_frame_rate -show_entries format=duration,size -of json "$clip" >"${clip%.mp4}.json"
done
