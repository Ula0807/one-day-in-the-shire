#!/bin/sh
# Run from experiments/sculta-tavern, Node 24, Blender 4.3.
set -eu
dest="$PWD"
work=$(mktemp -d)
echo "Temporary geometry: $work"
cp render.py model.py prepare.mjs garden.py inn.glb finish.sh "$work/"
cd "$work"
fetch() {
  curl -fsSL "$2" -o "$1.tgz"
  echo "$3  $1.tgz" | sha256sum --check
  mkdir -p "node_modules/$1"
  tar xf "$1.tgz" -C "node_modules/$1" --strip-components=1
}
fetch three https://registry.npmjs.org/three/-/three-0.180.0.tgz ad66d724565ee29a2467277fa84daa5ed0211d6b8d446e9ef29f6bae0cd14144
fetch ez https://registry.npmjs.org/@dgreenheck/ez-tree/-/ez-tree-1.1.0.tgz 4147b49d22b01f09c9d7f3c3c34f788ad37841103a758da25e399af3cbce2f98
fetch grass https://codeload.github.com/Steve245270533/three-stylized/tar.gz/8eb0dde5a8e7eae985d69f923b627b0cf253bed5 637887231b3dc4d0defc6565d8a56b3715a6cf1f03113ec1b893654c74d3ee82
fetch flower https://codeload.github.com/Wally869/Floraison/tar.gz/b709348dc59165a7b7c6f99568b1b8895bf323db ee1ae03317272dfd26841c8bfc9a699b8179698f73d132590c3477d1396836a9
python3 model.py
node prepare.mjs
SIZE=1680 SAMPLES=24 blender -b -t 2 -noaudio --factory-startup --python-exit-code 1 -P garden.py
sh finish.sh
convert tavern.png -quality 92 "$dest/garden.jpg"
