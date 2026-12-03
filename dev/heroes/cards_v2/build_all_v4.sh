#!/bin/bash
# Hero cards v4 (avatar style, 4 Dec 2026): ChatGPT tall picture -> card picture (360x480) + full-size clean cut-out + card with the edge glow.
# bash dev/heroes/cards_v2/build_all_v4.sh [FITW=1.07] [hero ...]   (default: every hero that has art/originals/heroes/cards_v4_gpt/<hero>.webp)
cd "$(dirname "$0")/../../.."
FITW=${1:-1.07}; shift
declare -A RAR=( [gareth]=Epic [lyra]=Epic [roran]=Legendary [kessa]=Legendary [sera]=Epic [torvald]=Rare [hanzo]=Legendary [bram]=Epic [pip]=Rare
  [juno]=Epic [vesper]=Epic [aurek]=Epic [seraphine]=Epic [halo7]=Legendary [caelum]=Legendary [ironlily]=Legendary [baelgor]=Legendary [tom]=Legendary [zarek]=Legendary )
GREEN=" sera seraphine baelgor tom "
# hand overrides (source px) where a prop throws off the automatic head finder
declare -A HX=( [bram]=525 [halo7]=570 ); declare -A HT=( [bram]=160 )
HEROES=("$@"); [ ${#HEROES[@]} -eq 0 ] && HEROES=($(ls art/originals/heroes/cards_v4_gpt/*.webp | xargs -n1 basename | sed 's/\.webp$//'))
mkdir -p art/originals/heroes/cards_v4_keyed art/originals/heroes/cards_v4_card/plain art/originals/heroes/cards_v4_card/glow
for h in "${HEROES[@]}"; do
  key=magenta; [[ "$GREEN" == *" $h "* ]] && key=green
  HEAD_X=${HX[$h]} HEAD_TOP=${HT[$h]} python3 dev/heroes/cards_v2/build_card.py art/originals/heroes/cards_v4_gpt/$h.webp art/originals/heroes/cards_v4_card/plain/$h.webp $key 0.03 $FITW top art/originals/heroes/cards_v4_keyed/$h.png | tail -1
  python3 dev/heroes/cards_v2/rim_glow.py art/originals/heroes/cards_v4_card/plain/$h.webp art/originals/heroes/cards_v4_card/glow/$h.webp ${RAR[$h]} >/dev/null
done
