#!/usr/bin/env bash
# Run from the repository root with a square reader emblem (PNG, 512px or larger).
set -euo pipefail
source_png=${1:?Provide the square reader emblem PNG}
res=android-apps/app/src/user/res
web=assets/reader
mkdir -p "$web"
for size in 192 512; do
  convert "$source_png" -resize "${size}x${size}" -strip "$web/icon-$size.png"
done
convert "$source_png" -resize 32x32 -strip "$web/favicon.png"
convert "$source_png" -resize 180x180 -background '#F7F9FC' -alpha remove -alpha off -strip "$web/apple-touch-icon.png"
for density in mdpi:48 hdpi:72 xhdpi:96 xxhdpi:144 xxxhdpi:192; do
  out="$res/mipmap-${density%:*}"
  size=${density#*:}
  canvas=$((size * 108 / 48))
  safe=$((size * 66 / 48))
  mkdir -p "$out"
  convert "$source_png" -resize "${size}x${size}" -strip "$out/ic_launcher.png"
  convert "$source_png" -resize "${safe}x${safe}" -background none -gravity center \
    -extent "${canvas}x${canvas}" -strip "$out/ic_foreground.png"
done
