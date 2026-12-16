set -eu
convert view.png -endian LSB -depth 32 raw.pfm
${OIDN:-oidnDenoise} --ldr raw.pfm --srgb -o clean.pfm
convert clean.pfm -depth 8 tavern.png
