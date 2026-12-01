# Titan Fountain - new version from Harley's Meshy model (1 Dec 2026)
Harley's names: candidate 1 = his Rhino render (titanNEW_rhino.png), candidate 2 = the cel-shaded picture he sent (candidate2_celshaded.webp,
on black; keyed copy candidate2_celshaded_keyed.png - the black cel outline was given back 2 px round the silhouette), candidate 3 = the Codex render.
- Meshy model: Meshy_AI_Poseidon_s_Fountain_0929202349_texture.glb (162 MB, too big for git; Harley's Downloads + Codex outputs folder).
- titanNEW_rhino.png: Harley's own Rhino render of it (transparent). Harley: "the lighting setup in my rhino seems to be closer to the ref images we
  were using yesterday" - so his Rhino lighting is a candidate for our standard Codex lighting. titanNEW_rhino_520.webp = mockup copy (520 px wide,
  like the current Titan skin).
- Codex renders (standard lighting vs matched to the Rhino lighting): see dev/skins/PROMPTS.md "Titan Fountain (Meshy)".
- Codex renders: titan-meshy-v1-lit.png (3A, our standard lighting) and titan-meshy-v1-rhinolight.png (3B, matched to Harley's Rhino lighting);
  520 px mockup copies candidate3a/3b_*.webp. (Codex turned the statue to face more towards the viewer than in the Rhino render.)
- Harley: candidates 1 and 2 looked darker / punchier than the Bonewake Dock and the Sentinels, which "blend into the environment better" - lightly
  washed copies (dev/skins/soft_wash.py: C1 haze 0.10 gamma 0.88 sat 0.95; C2 haze 0.10 gamma 0.95 sat 0.92): candidate*_washed_520.webp.
