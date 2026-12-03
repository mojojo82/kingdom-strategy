# Hero card portraits v2 (mockup, 4 Dec 2026)
Harley: consistent hero cards framed like the default avatars (head + a little upper body), "lets just do a few first to get the style and look right".
- First four: gareth, lyra, sera, pip. ChatGPT pictures in art/originals/heroes/cards_v2_gpt/<hero>.webp (square, flat magenta; green for purple heroes);
  prompt in PROMPTS.md; the cards' pictures now in art/originals/heroes/cards_v1_current/ (identity refs).
- build_card.py keys + frames a picture as a 360x480 card picture. Two framings shown: close (head top at 9%) and a bit further out (FITW 1.15).
- mock_cards.js shows them on the real Heroes cards -> cards_v2_first4.png (now / close / further out). Nothing is in the game yet.
- 4 Dec, Harley: "i need to see them higher up. there seems to be alot of space above their head" -> heads higher: build_card.py TOP 0.02 (card pictures in art/originals/heroes/cards_v2_card/high/), cards_v2_first4_higher.png.
- Harley circled "New - a bit further out" = that size, heads higher. Each chat got the taller follow-up (PROMPTS.md) -> <hero>_tall.webp (1024x1536, same hero size, more body below); build_card.py ... 0.03 1.15 top -> art/originals/heroes/cards_v2_card/out_high/, cards_v2_first4_out_high.png.
- Candidate 1 = "further out, heads higher" (Harley: "this is good, this is candidate 1"): art/originals/heroes/cards_v2_card/out_high/.
- Candidate 2 = "a version of the hero cards that looks like the avatars but zoomed out": same heroes redrawn in the avatar style (painted texture, light
  from the upper left + rim light, natural proportions, three-quarter turn, painted background in the rarity colour, no key) - prompts in PROMPTS.md
  (Gareth needed "visor closed"). ChatGPT pictures art/originals/heroes/cards_c2_gpt/<hero>_sq.webp / <hero>.webp (tall); cards cut by
  crop_painted.py (same size and head position as candidate 1) -> art/originals/heroes/cards_c2_card/. Comparison: cards_candidates_1_2.png.
- Harley, 4 Dec 07:11: "when we do the full run maybe you should generate them without the background. looking ahead a bit theres a high chance all the
  hero card animations get redone at some point also" -> full run = candidate 2's look, on a flat key (magenta, green for purple / pink heroes), with a
  warm gold-white rim light asked for (so no key-colour fringe), cut out with build_card.py. Keep each hero's full-size tall keyed cut-out in
  art/originals as the source for redone card animations (Atlas start frames are flat magenta / green anyway). Not started yet.
