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
- Harley, 4 Dec: "having the edge of their pics tinted the same as their background is good. can you do that manually? so the edge tint doesnt affect
  the animations later ... start with sera" -> the ChatGPT picture has NO rim light (prompt in PROMPTS.md: "full run" + Sera step 2), and the edge tint
  is added by code on the card copy only: rim_glow.py (a soft band just inside the outline, screen blend, in the card's rarity colour; edges facing up /
  right glow most; edges cut by the card border don't glow). Defaults chosen on Sera: WIDTH 22, STRENGTH 2.2, LIGHTEN 0.2, LINE 0.35 (stronger
  settings made a white sticker outline).
- Sera test: ChatGPT art/originals/heroes/cards_v3_gpt/sera_sq.webp + sera.webp (tall, green key); clean full-size cut-out kept for animations in
  art/originals/heroes/cards_v3_keyed/sera.png; card pictures art/originals/heroes/cards_v3_card/plain/ (no glow) and glow/ (with the edge glow) -
  build_card.py ... green 0.03 1.07 top (1.07 = candidate 1's head size, this picture draws him a bit bigger) then rim_glow.py ... Epic.
  Comparison on the real card: cards_v3_sera_test.png (now / cand. 1 / cand. 2 / new no glow / new + glow / the clean cut-out). Waiting for Harley.
- 4 Dec, dot's review (via Harley): build_card.py pasted the cut-out with itself as the mask, so transparency was applied twice (edge alpha squared,
  edge colours darkened -> fine hair / rim light thinner and darker). Reproduced (a 50% edge pixel came out 25% and half as bright), fixed (plain
  paste). Measured on the card pictures: edge pixels' mean alpha 88 -> 127 and brightness 70 -> 120 (Sera, green key); 89 -> 128 and 73 -> 130 (Pip,
  magenta key); solid pixels unchanged apart from webp noise. Checked on a light (Legendary gold) and a dark (Epic purple) card:
  checks/edge_fix_before_after.png. Candidate 1 card pictures (cards_v2_card/) were made before the fix - mockups only, rebuild if they're reused.
- build_card.py now also saves the full-size, uncropped cut-out (7th argument FULL_OUT.png) from the same key, so the batch makes both in one go:
  build_card.py GPT.webp CARD.webp green|magenta 0.03 1.07 top art/originals/heroes/cards_v3_keyed/<hero>.png, then rim_glow.py CARD.webp OUT.webp <Rarity>.
- Full run v4 (4 Dec, Harley: "just use the avatars as the guide. don't veer away from it. you can proceed with all the hero cards now"): all 19
  heroes with the PROMPTS.md "Full-run style v2" prompt (hero card for identity + avatars a14 / a02 / a03 for style; green key for sera, seraphine,
  baelgor, tom). ChatGPT pictures art/originals/heroes/cards_v4_gpt/<hero>.webp (1024x1536); clean full-size cut-outs (for future card animations)
  art/originals/heroes/cards_v4_keyed/<hero>.png; card pictures art/originals/heroes/cards_v4_card/plain/ and glow/ (edge glow in the card colour).
  One command rebuilds them: bash dev/heroes/cards_v2/build_all_v4.sh 1.07 [hero ...] (hand head-position overrides: Bram HEAD_X 525 HEAD_TOP 160 -
  his boiler sits above his head; Halo-7 HEAD_X 570). Sheets: sheet_v4.py; on the real Heroes cards: cards_v4_all_now_vs_new.png; next to the
  avatars: cards_v4_style_check.png. Nothing is in the game yet.
- v5 = the run to use (4 Dec): next to the avatars, v4 came out more sketchy / hand-painted than the avatars ("visible brush strokes" wording),
  so all 19 were redone with the stricter "match images 2 to 4 exactly - no more painterly, no more 3D" prompt (PROMPTS.md "Full-run style v3").
  ChatGPT pictures art/originals/heroes/cards_v5_gpt/, clean full-size cut-outs art/originals/heroes/cards_v5_keyed/, card pictures
  art/originals/heroes/cards_v5_card/plain/ + glow/. Rebuild: V=v5 bash dev/heroes/cards_v2/build_all_v4.sh 1.07 (head overrides in heads_v5.sh:
  Bram, Halo-7, Tom). Sheets: cards_v5_vs_v4_vs_avatars.png, cards_v5_style_check.png, cards_v5_all_now_vs_new.png (real Heroes cards).
  Tom's first v5 picture lost his sword - redone with an extra line (PROMPTS.md). Nothing is in the game yet.
- 4 Dec 09:09 review fixes: Tom redrawn with his very long sword (blade runs off the top; ref = his combat design); Caelum redrawn until head and
  body turn the same way (needed a follow-up; his hammer is now out of view); Iron Lily redrawn zoomed out; Aurek and Baelgor moved up and a bit
  closer (FW 1.2 / 1.3, helmet top at the top line); Halo-7 shows the whole picture width (FW 1.0, centred). Old pictures kept as
  <hero>_v1_close / _v2_shortsword / _v*_twisted in cards_v5_gpt. Q from Harley: Sera and Seraphine's combat staffs are different staffs but
  share the same head design (purple crystal in a gold three-prong holder) - checks/sera_vs_seraphine_combat_staffs.jpg.
- 4 Dec 09:23 "photoshoot" framing (Harley: "zoom her out a bit [Juno]. for consistency we should try to get men all having about the same head
  size in the cards and all women about the same head size also" / "imagine this was a photoshoot. they are all going to be photographed the same
  distance"): every face measured (heads_v5_measure.md: eye spacing x eye-to-chin), zoom set per hero so men's heads are all one size and women's
  all one size (a touch smaller), and every eye line sits at the same height (33% of the card). build_card.py takes EYE_Y / EYE_AT and never
  leaves a gap at the card sides or bottom. Settings in heads_v5.sh.
- 4 Dec 09:35 (Harley: "the ones you cant zoom because of gaps just redo the image"): Kessa and Juno redrawn further out (Juno's first redraw
  dropped her shoulder cannon - put back with a follow-up), re-measured and framed to the women's head size. Old: <hero>_v1_close, juno_v2_nocannon.
- 4 Dec 10:06 (Harley: "is there some problem with getting the female heads and male heads the same size" / "focus on their face, not head
  region" / "too many characters different sized heads" / "halo 7 in game is the biggest character and here u have him with the tiniest head"):
  the earlier "head size" mixed eye spacing (shrinks when a face turns) with coarse grid readings, and the women were set 2% smaller on purpose.
  Now every human face is set by the face only - eye line to mouth = 50 card px, men and women the same - read on 10 px grids, then checked
  with a ruler overlay on the finished cards (checks/face_ruler_check.png); Bram and Juno corrected from that check. Halo-7 zoomed in so his
  head is the biggest (he is the biggest hero in game). Helmets unchanged.
