# Dragon pirate ship (Meshy, Harley 1 Dec 2026) - first detailed march ship candidate
- meshy_dragon_pirate_ship_lowpoly_v1.glb: Meshy "dragon pirate ship lowpoly" texture 2 - 2,750 triangles, one 2048x2048 PNG texture (RGB, no alpha), double-sided.
- Sails: ~113 triangles (4% of the triangles, 20% of the surface) - each sail is 2-8 big flat triangles, too coarse to billow; needs a grid.
- The torn parts of the sails are painted flat grey (128,128,128) in the texture (Meshy has no transparency). Cutting that grey out
  (alpha test) gives see-through ragged holes - sails_check_v1.png (left: now, middle: sail triangles, right: grey cut out). Edges keep a
  thin light fringe - widen the cut 1-2 px / darken the fringe when done for real.
- v1964 (2 Dec): grey cut out for real - dev/glb/sail_cutout.py (grey + the reddish stain streaks on it + the light fringe; cut pixels take the nearest
  kept colour) -> art/models/dragon_ship.webp / dragon_ship_1k.webp with alpha. sails_cutout_v2_mask.png = what is cut (magenta),
  sails_cutout_v2_before_after.png = in the game (top before, bottom after).
