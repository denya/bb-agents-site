#!/bin/sh
# Frames (FRAMES/wide, FRAMES/tall) and sound.wav into the site's films and still pictures.
set -eu
cd "$(dirname "$0")"; V=../src/v; F=../src/f; mkdir -p "$V"
enc() { ffmpeg -v error -y -framerate 30 "$@"; }
X="-c:v libx264 -preset slow -pix_fmt yuv420p -movflags +faststart -tune animation"
A="-af loudnorm=I=-16:TP=-1.5 -ar 48000 -c:a aac -b:a 96k"
enc -i "$FRAMES/wide/%04d.jpg" -i "$FRAMES/sound.wav" $X -crf 30 $A -shortest "$V/film.mp4"
enc -i "$FRAMES/tall/%04d.jpg" -i "$FRAMES/sound.wav" $X -crf 30 $A -shortest "$V/film-tall.mp4"
# /releases: the shot where one exchange opens in place
enc -start_number 333 -i "$FRAMES/wide/%04d.jpg" -frames:v 105 -vf "crop=1620:776:150:236" -an $X -crf 28 "$V/row.mp4"
enc -start_number 333 -i "$FRAMES/tall/%04d.jpg" -frames:v 105 -vf "crop=1000:960:40:268" -an $X -crf 28 "$V/row-tall.mp4"
still() { ffmpeg -v error -y -i "$1" -vf "${3:-null}" -pix_fmt rgb24 "$FRAMES/still.png"; cwebp -quiet -q 80 "$FRAMES/still.png" -o "$F/$2.webp"; }
still "$FRAMES/wide/0500.jpg" film ""; still "$FRAMES/tall/0500.jpg" film-tall ""
still "$FRAMES/wide/0400.jpg" row "crop=1620:776:150:236"; still "$FRAMES/tall/0400.jpg" row-tall "crop=1000:960:40:268"
