#!/bin/sh
# Prints everything again, from the shapes to src/ink/prints.json. About half an hour on four cores.
# Wants a C++ compiler, bun, and python with numpy, scipy, opencv and pillow.
set -e
cd "$(dirname "$0")"
mkdir -p out/places places
for one in cast ship place; do
  g++ -O3 -march=native -ffast-math -std=c++17 -pthread "$one.cpp" -o "$one"
done
bun dump.ts
for who in w-road w-plate rat crab rag goblin raider miner lurker crawler z-plain r-hide a-sword \
  a-staff1 a-bow1 big-rat big-crab big-rag big-goblin big-lurker big-crawler hollis wick calling \
  wisp crow innkeeper outfitter fettler a-axe a-cutlass a-pick a-fell a-maul a-leaf a-hook \
  a-staff2 a-staff3 a-bow2 w-stud w-militia w-rags w-oil w-grave w-drover z-hat z-hood z-wool \
  z-lamp z-cowl z-oil r-hood r-stud r-scarf r-oil r-grave r-carter r-watch \
  deckhand monkey brinebeard a-boarding a-coral a-whalebone; do
  python3 inkfig.py "$who"
done
for place in places/*.txt; do
  id=$(basename "$place" .txt)
  ./place "$id" 136 out/plate.bin
  python3 inkplace.py "$id" 136 out/plate.bin ../public/prints
  rm out/plate.bin
done
# The grotto once more, with the sea over it.
SEA=1 ./place grotto 68 out/plate.bin
SEA=1 python3 inkplace.py grotto 68 out/plate.bin ../public/prints
rm out/plate.bin
python3 export.py
