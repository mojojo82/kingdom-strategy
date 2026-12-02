# Frost Gate (Meshy) - 3 Dec 2026
Harley's Meshy model Meshy_AI_Frozen_Gothic_Fortress_Portal_20261119_image-to-3d-texture (1).glb (130 MB, in his Downloads - too big for git) ->
Codex render with our usual base lighting (44 deg iso camera, key light lower right, soft fill, light AO, CPU) in three line versions
(prompt in dev/skins/PROMPTS.md). The .blend (frostgate_meshy_v1.blend, 191 MB) stays in the Codex outputs folder on Harley's PC.
- frostgate-meshy-v1-lit.png = A (stables v2 lines), -lit-boldlines.png = B, -lit-nolines.png = C; -preview.png = A/B/C over olive grass.
- frostgate_A_game600.webp / frostgate_C_game600.webp: trimmed, 600 px wide, for map mockups.
- Harley: "its between a and c". Mockups (dev/skins/mock_skin_map.js, scale 1.3 like the other Frost Gates, next to the Field Sentinel): map_mockup_*.png.
- gpt_style.png = Harley's ChatGPT version (3 Dec, on black) -> gpt_style_keyed.png (dev/skins/key_black.py, T 4, holes 300 - the background seen between the wings) -> gpt_game600.webp. Mockup with A, C, ChatGPT and the Field Sentinel: map_mockup_4way.png.
- frostgate-meshy-v1-nolines-graded50.png: Harley 3 Dec "use the no lines versions ... adjust the values. but don't take it as far as chatgpt" - C graded half way toward the ChatGPT version's values (dev/skins/grade_toward.py C gpt_style_keyed.png OUT 0.5: brightness spread matched 50%, colour strength x1.17-1.20). Game size frostgate_graded50_game600.webp; mockup map_mockup_graded50.png.
- gpt_soft_style1-3.png (+ _keyed): Harley 3 Dec "run the soft style over the no outline versions" - ChatGPT style 1 -> 2 -> 3 on C_white.png (prompts in dev/skins/PROMPTS.md), keyed with key_magenta.py. frostgate_soft_game600.webp = style 3 at game size; mockup map_mockup_soft.png (C + values | soft | Field Sentinel, C below).
- frostgate-graded50-hl10.png / -hl17.png (+ _game600.webp): Harley 3 Dec "can you try adding manual highlights to these or improving highlights that are there" (circled C + values) - dev/skins/highlights.py strength 1.0 / 1.7 on frostgate-meshy-v1-nolines-graded50.png. Mockup map_mockup_highlights.png.
