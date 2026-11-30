# Royal Castle II flags, cut out for the code wave (1 Dec 2026)
Harley: "we are using touchup A as the royal castle 2 replacement. animate the flags in code and show me a preview here".
- Source: ../touchups/candidate1_touchup_A.png (1254x1254).
- `python3 dev/skins/castle_flags_split.py SRC OUT` -> base_noflags.png (flags removed: empty where they hung over sky, castle filled in where
  they hung over it), flag_1..4.png (same canvas, so they stack), flags.json, masks_check.png.
- `python3 dev/skins/castle_flags_pack.py SRC SPLIT_DIR OUT 600` -> game600/: full.webp (still picture, flags in it), base.webp (map picture
  without flags), flags.webp (the 4 cloths side by side), flags.json (CITY_FLAGS numbers).
- Preview alone: `node dev/skins/flagwave_preview.js game600 OUT`; on the map: `node dev/skins/mock_castle_flags.js OUT`.
