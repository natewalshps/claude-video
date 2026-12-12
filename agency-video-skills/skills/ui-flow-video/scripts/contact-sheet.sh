#!/usr/bin/env bash
# Contact sheet of a rendered video, for reviewing a whole video in one image.
#
#   scripts/contact-sheet.sh out/video.mp4                 # one frame every 2 s, 4 columns
#   scripts/contact-sheet.sh out/video.mp4 0.5 5           # every 0.5 s, 5 columns
#   scripts/contact-sheet.sh out/video.mp4 --at 3.2,7.9,12 # exact moments (one PNG each + a sheet)
#
# Each tile is stamped with its timestamp. Output goes next to the video:
#   <video>.sheet.png (and <video>.at-<t>.png for --at).
# Needs ffmpeg + ffprobe. Runs locally; nothing is uploaded.
set -euo pipefail

in="${1:?usage: contact-sheet.sh <video> [every-seconds|--at t1,t2,...] [columns]}"
mode="${2:-2}"
cols="${3:-4}"
[ -f "$in" ] || { echo "no such file: $in" >&2; exit 1; }
command -v ffmpeg >/dev/null || { echo "ffmpeg is required" >&2; exit 1; }

base="${in%.*}"
dur=$(ffprobe -v error -show_entries format=duration -of default=nw=1:nk=1 "$in")
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT

# Timestamp labels need ffmpeg's drawtext filter (built with freetype). Some builds, such as
# Homebrew's standard ffmpeg, leave it out: then the sheet is made without labels.
if ffmpeg -hide_banner -filters 2>/dev/null | grep -q ' drawtext '; then
  label() { echo ",drawtext=text='$1':x=12:y=12:fontsize=$2:fontcolor=white:box=1:boxcolor=black@0.55:boxborderw=8"; }
else
  label() { :; }
  echo "note: this ffmpeg has no drawtext filter, so tiles are not labelled with timestamps" >&2
fi

if [ "$mode" = "--at" ]; then
  times="${3:?--at needs a comma-separated list of seconds}"
  cols=4
  i=0
  IFS=',' read -ra TS <<<"$times"
  for t in "${TS[@]}"; do
    ffmpeg -v error -y -ss "$t" -i "$in" -frames:v 1 -vf "scale=960:-2$(label "${t}s" 28)" "$tmp/$(printf %04d $i).png" </dev/null || true
    ffmpeg -v error -y -ss "$t" -i "$in" -frames:v 1 "${base}.at-${t}.png" </dev/null || true
    i=$((i + 1))
  done
  n=$i
else
  every="$mode"
  ffmpeg -v error -y -i "$in" -vf "fps=1/${every},scale=480:-2$(label '%{pts\:hms}' 20)" "$tmp/%04d.png" </dev/null
  n=$(ls "$tmp" | wc -l)
fi

rows=$(( (n + cols - 1) / cols ))
ffmpeg -v error -y -framerate 1 -i "$tmp/%04d.png" -vf "tile=${cols}x${rows}:padding=6:margin=6:color=0x202020" -frames:v 1 "${base}.sheet.png" </dev/null
echo "duration ${dur}s, ${n} frames -> ${base}.sheet.png"
