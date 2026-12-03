#!/bin/bash
# Hero cards v4 (avatar style, 4 Dec 2026): ChatGPT tall picture -> card picture (360x480) + full-size clean cut-out + card with the edge glow.
# bash dev/heroes/cards_v2/build_all_v4.sh [FITW=1.07] [hero ...]   (default: every hero that has art/originals/heroes/cards_${V}_gpt/<hero>.webp)
# V=v5 for the exact-avatar-match run (default v4).
cd "$(dirname "$0")/../../.."
FITW=${1:-1.07}; shift; V=${V:-v4}
declare -A RAR=( [gareth]=Epic [lyra]=Epic [roran]=Legendary [kessa]=Legendary [sera]=Epic [torvald]=Rare [hanzo]=Legendary [bram]=Epic [pip]=Rare
  [juno]=Epic [vesper]=Epic [aurek]=Epic [seraphine]=Epic [halo7]=Legendary [caelum]=Legendary [ironlily]=Legendary [baelgor]=Legendary [tom]=Legendary [zarek]=Legendary )
GREEN=" sera seraphine baelgor tom "
# hand overrides (source px) where a prop throws off the automatic head finder
if [ "$V" = v4 ]; then declare -A HX=( [bram]=525 [halo7]=570 ); declare -A HT=( [bram]=160 ); else declare -A HX=(); declare -A HT=(); fi; declare -A FW=(); declare -A EY=()
[ -f dev/heroes/cards_v2/heads_$V.sh ] && . dev/heroes/cards_v2/heads_$V.sh  # per-run overrides (HX / HT entries)
HEROES=("$@"); [ ${#HEROES[@]} -eq 0 ] && HEROES=($(ls art/originals/heroes/cards_${V}_gpt/*.webp | xargs -n1 basename | sed 's/\.webp$//'))
mkdir -p art/originals/heroes/cards_${V}_keyed art/originals/heroes/cards_${V}_card/plain art/originals/heroes/cards_${V}_card/glow
for h in "${HEROES[@]}"; do
  key=magenta; [[ "$GREEN" == *" $h "* ]] && key=green
  HEAD_X=${HX[$h]} HEAD_TOP=${HT[$h]} EYE_Y=${EY[$h]} python3 dev/heroes/cards_v2/build_card.py art/originals/heroes/cards_${V}_gpt/$h.webp art/originals/heroes/cards_${V}_card/plain/$h.webp $key 0.03 ${FW[$h]:-$FITW} top art/originals/heroes/cards_${V}_keyed/$h.png | tail -1
  python3 dev/heroes/cards_v2/rim_glow.py art/originals/heroes/cards_${V}_card/plain/$h.webp art/originals/heroes/cards_${V}_card/glow/$h.webp ${RAR[$h]} >/dev/null
done
