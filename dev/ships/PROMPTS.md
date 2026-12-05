# Fortress ship art prompts (ChatGPT) - word for word

Earlier ship prompts (Nov 2026) are described in dev/ships/PROCESS.md; this file starts 5 Dec 2026.

## Meshy concept renders - Blackwatch II and Voidspire III (ChatGPT, built-in browser, 5 Dec 2026)
Harley (Skins > Fortress screenshot, Blackwatch II and Voidspire III circled): "Give me concept images of these ships to send to meshy."
One fresh chat per ship, attached only the ship's in-game picture on white (art/originals/ships/meshy_refs/blackwatch2_ingame.png /
voidspire3_ingame.png, pulled from the game's FORTRESS_SKINS pictures).

### Blackwatch II (chat "Create Ship Render")
```
The attached image is "Blackwatch II", a flying armored warship from our mobile strategy game, drawn from the side. I want to turn it into a 3D model with Meshy (image-to-3D), so I need one clean concept render of THIS EXACT ship to feed it. Keep the design exactly the same: the same hull shape and proportions, the long open gallery window along the side (a recessed open deck where crew stand, dark inside), the twin-barrel turret on the roof, the radar dish and antenna masts at the back, the armored panels, the cyan lights, the dark gunmetal colours and the wear. Only the view changes.
- View: three-quarter view from the front-left and a little above (about 25 degrees down), so the left side, the bow and the roof are all visible. The whole ship in frame with a margin all round, centred, nothing cropped. Little perspective (like a long lens), so the proportions stay true.
- The ship alone, floating on nothing: no water, no ground, no cast shadow, no smoke or engine flames, no glow bleeding outside it, no people on deck, no text, no labels.
- Plain pure white background.
- Soft, even studio light from the front so every part reads clearly - no dark areas, no strong rim light.
- Solid, buildable shapes: every part clearly separated and readable (hull, gallery, roof, turret, masts, dish, fins, engines), nothing transparent, the hull closed underneath.
- Polished, realistic painted 3D render, the same art style as the attached picture.
```

Result v1 (1774x887): good match and clean white background, but the camera ended up at the back-left (engine end showing) and the
turret came out with two barrels pointing backwards (my prompt wrongly said "twin-barrel" - the original art has ONE barrel pointing forward).
Banked as art/originals/ships/meshy_refs/blackwatch2_meshy_concept_v1.png. Follow-up in the same chat:
```
Good. One fix: the turret on top must match the reference picture - a single long gun barrel pointing FORWARD toward the pointed bow, not two barrels pointing back. Keep everything else exactly the same: same ship, same design, same camera angle, plain white background, whole ship in frame, solid parts.
```
Result v2 (1774x887): turret fixed (one barrel, pointing at the bow), rest unchanged, pure white background, margin 22-46 px.
Banked as art/originals/ships/meshy_refs/blackwatch2_meshy_concept_v2.png - THE ONE TO SEND TO MESHY.

### Voidspire III (separate chat)
```
The attached image is "Voidspire III", a flying dark-stone warship from our mobile strategy game, drawn from the side. I want to turn it into a 3D model with Meshy (image-to-3D), so I need one clean concept render of THIS EXACT ship to feed it. Keep the design exactly the same: the same long, pointed hull shape and proportions, the tall curved horn spikes rising along the top, the spikes and fins along the sides and underneath, the long violet glass window along the side, the glowing violet crystals and lights, the weathered grey stone-and-metal plating, the colours and the wear. Only the view changes.
- View: three-quarter view from the front-left and a little above (about 25 degrees down), so the left side, the pointed bow and the top are all visible. The whole ship in frame with a margin all round, centred, nothing cropped (the tallest spikes too). Little perspective (like a long lens), so the proportions stay true.
- The ship alone, floating on nothing: no water, no ground, no cast shadow, no smoke, no magic glow or particles bleeding outside it, no people, no text, no labels.
- Plain pure white background.
- Soft, even studio light from the front so every part reads clearly - no dark areas, no strong rim light.
- Solid, buildable shapes: every part clearly separated and readable (hull, window, spikes, fins, crystals), the window as solid dark violet glass (not see-through), the hull closed underneath.
- Polished, realistic painted 3D render, the same art style as the attached picture.
```

Result v1 (1536x1024): design matches the game picture closely, white background, but it came out almost a pure side view (slightly from
above) and the tallest spike nearly touches the top edge (8 px). Banked as art/originals/ships/meshy_refs/voidspire3_meshy_concept_v1.png
(still useful as a side view for Meshy's multi-image mode). Follow-up in the same chat:
```
Very good design match. But the view is still almost a pure side view. Turn the ship further so it is a clear three-quarter view: rotate it about 35-40 degrees toward the camera, so we clearly see the left side, the pointed bow coming toward us, the top deck and how wide the hull is. Keep the camera a little above (about 25 degrees down). Make the ship a bit smaller in the frame so there is a clear white margin on every side - the tallest spike must not touch the top edge. Keep everything else exactly the same: same ship, same design, plain pure white background, soft even light, solid parts, no glow outside the ship.
```
Result v2 (1536x1024): a real three-quarter view (seen from above at the back-left, bow pointing away to the right - the same kind of
angle as the Blackwatch render), the hull's width and top now readable, same design, white margin 44+ px on every side.
Banked as art/originals/ships/meshy_refs/voidspire3_meshy_concept_v2.png - THE ONE TO SEND TO MESHY (v1 can go in as a second view if
Meshy's multi-image mode is used).
