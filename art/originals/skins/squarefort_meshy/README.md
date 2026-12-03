# Square fantasy fortress (Meshy) - 3 Dec 2026
Harley's Meshy model Meshy_AI_square_fantasy_fortress_20261202_image-to-3d-texture.glb (151 MB, in his Downloads - too big for git) ->
Codex render with our usual base lighting (44 deg iso camera, key light lower right, soft fill, light AO, CPU; turned 90 deg so the gate faces
like the Royal Castle's) in three line versions (prompt in dev/skins/PROMPTS.md). The .blend (squarefort_meshy_v1.blend, 194 MB) stays in the Codex outputs folder.
- squarefort-meshy-v1-lit.png = A (stables v2 lines), -lit-boldlines.png = B, -lit-nolines.png = C; -preview.png = A/B/C over olive grass.
- squarefort_A_game600.webp / squarefort_C_game600.webp: trimmed, 600 px wide, for map mockups.
- Harley: "its between a and c". Mockups next to the Field Sentinel at scale 1.0 and 1.3: map_mockup_*.png.
- gpt_style.png = Harley's ChatGPT version (3 Dec, on black) -> gpt_style_keyed.png (dev/skins/key_black.py T 4, holes off: its pure-black shadows are inside the model) -> gpt_game600.webp. Mockup with A, C, ChatGPT and the Field Sentinel at scale 1.3: map_mockup_4way_scale1.3.png.
- squarefort-meshy-v1-nolines-graded50.png: Harley 3 Dec "use the no lines versions ... adjust the values. but don't take it as far as chatgpt" - C graded half way toward the ChatGPT version's values (dev/skins/grade_toward.py C gpt_style_keyed.png OUT 0.5: brightness spread matched 50%, colour strength x1.17-1.20). Game size squarefort_graded50_game600.webp; mockup map_mockup_graded50.png.
- gpt_soft_style1-3.png (+ _keyed): Harley 3 Dec "run the soft style over the no outline versions" - ChatGPT style 1 -> 2 -> 3 on C_white.png (prompts in dev/skins/PROMPTS.md), keyed with key_magenta.py. squarefort_soft_game600.webp = style 3 at game size; mockup map_mockup_soft.png (C + values | soft | Field Sentinel, C below).
- squarefort-C-hl10.png / -hl17.png (+ _game600.webp): Harley 3 Dec - highlights (circled plain C, no lines) - dev/skins/highlights.py strength 1.0 / 1.7 on squarefort-meshy-v1-lit-nolines.png. Mockup map_mockup_highlights.png.
- v2 (3 Dec): squarefort-meshy-v2-lit-nolines.png (plinth rebuilt straight: 1.8 x 1.8 square, 90 deg corners, flat bottom; same camera as v1), -topdown.png (before Codex's plinth texture fix), -base-checks.json -> squarefort-v2-C-hl10.png (+ _game600.webp). Mockup map_mockup_v2.png.
