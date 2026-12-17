#!/bin/bash
# Pack the six sets listed in ASSET_LICENSES.md, using ImageMagick 6.
set -eu
dest="$PWD/src"
cd "$1"
tmp=$(mktemp -d)
names=(wood_table_worn old_planks_02 weathered_brown_planks rough_wood sandstone_blocks_04 Metal009_1K-JPG)
# Equalise exposure for the original per-object stains, retaining local contrast.
levels=(3,26 15,42 7,39 9,50 42,75 44,62)
for i in "${!names[@]}"; do
  n=${names[$i]}
  c=$n.jpg; r=${n}_Rough.jpg; b=${n}_nor_gl.jpg
  if [[ $i = 5 ]]; then c=${n}_Color.jpg; r=${n}_Roughness.jpg; b=${n}_NormalGL.jpg; fi
  convert "$c" -colorspace Gray -level "${levels[$i]}%" -resize 512x512! -depth 8 "$tmp/c$i.png"
  convert "$r" -colorspace Gray -resize 256x256! -depth 8 "$tmp/r$i.png"
  convert "$b" -resize 384x384! -depth 8 "$tmp/n$i.png"
done
for k in c n r; do
  montage "$tmp/$k"*.png -tile 3x2 -geometry +0+0 -quality 88 "$dest/finish-$k.webp"
done
