# Hero card portraits v2 (mockup, 4 Dec 2026)
Harley: consistent hero cards framed like the default avatars (head + a little upper body), "lets just do a few first to get the style and look right".
- First four: gareth, lyra, sera, pip. ChatGPT pictures in art/originals/heroes/cards_v2_gpt/<hero>.webp (square, flat magenta; green for purple heroes);
  prompt in PROMPTS.md; the cards' pictures now in art/originals/heroes/cards_v1_current/ (identity refs).
- build_card.py keys + frames a picture as a 360x480 card picture. Two framings shown: close (head top at 9%) and a bit further out (FITW 1.15).
- mock_cards.js shows them on the real Heroes cards -> cards_v2_first4.png (now / close / further out). Nothing is in the game yet.
- 4 Dec, Harley: "i need to see them higher up. there seems to be alot of space above their head" -> heads higher: build_card.py TOP 0.02 (card pictures in art/originals/heroes/cards_v2_card/high/), cards_v2_first4_higher.png.
- Harley circled "New - a bit further out" = that size, heads higher. Each chat got the taller follow-up (PROMPTS.md) -> <hero>_tall.webp (1024x1536, same hero size, more body below); build_card.py ... 0.03 1.15 top -> art/originals/heroes/cards_v2_card/out_high/, cards_v2_first4_out_high.png.
