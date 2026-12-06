# Landmark prompts (4x4 capturable landmarks)

Harley 29 Nov 2026: inspired by Kingshot battle-map structures (refs: art/originals/landmarks/refs/, not attached to GPT - described in words so the designs stay ours). Footprint 4x4 tiles. Note from Harley: Kingshot's structures look upscaled (blurry next to his sharp city) - he may do the same (smaller art files, drawn bigger).

## Concepts - ChatGPT, fresh chat, no attachments
### Grid A
```
Concept art for my mobile strategy game's world map: four NEW landmark buildings (capturable map structures, each sits on a 4x4 tile area). Make a 2x2 grid, one landmark per cell, all four in ONE shared style so they clearly belong to the same game:
- high isometric view (about 44 degrees from above), soft daylight from the lower right, painterly semi-realistic premium mobile-game render, no black outlines
- shared look: warm cream stone, navy-blue roof tiles, gold trim, navy and gold banners; copper/autumn trees and fallen leaves tying them together; one small glowing cyan tech accent each (runes, crystals or brass machinery)
- each building has an UNEVEN, organic silhouette (not a square block or a walled square slab), is partly OPEN so you look down into it (courtyard, missing roof, ring of steps), has small signs of life (tiny figures, animals, lit braziers), and sits on a soft uneven patch of ground (stone paving, grass, leaves) that fades out at the edges - no hard square base
Cells:
1. OVERLORD'S BLADE: a huge glowing sword plunged down through a cracked domed shrine, cyan light leaking from the cracks; a broken half-dome you can see into, a ring of kneeling stone statues, two tiny guards
2. ROYAL STABLES: a horseshoe-shaped stable building around an open sand yard seen from above; a horse being led out, hay bales, a water trough, a wooden fence ring; one stall holds a brass mechanical horse
3. OVERGROWN ABBEY: a ruined chapel with a giant ancient tree grown up through its roof, roots wrapped round the walls; a missing roof section shows pews, an altar and candles; a robed monk, birds, lit braziers
4. GRAND ARENA: a round stepped amphitheatre seen from above, two tiny fighters mid-duel on the sand floor, a red carpet up to a royal box, banners round the rim
Plain light grey background, no text, no labels, square image.
```
Chat: https://chatgpt.com/c/6b0bbf38-e958-83ec-9b8a-d14f2c11eb3f

### Grid B (separate fresh chat, same shared-style lines, different cells) - chat https://chatgpt.com/c/6b0bbf42-9210-83ec-9a8e-51e6762e6998
```
Concept art for my mobile strategy game's world map: four NEW landmark buildings (capturable map structures, each sits on a 4x4 tile area). Make a 2x2 grid, one landmark per cell, all four in ONE shared style so they clearly belong to the same game:
- high isometric view (about 44 degrees from above), soft daylight from the lower right, painterly semi-realistic premium mobile-game render, no black outlines
- shared look: warm cream stone, navy-blue roof tiles, gold trim, navy and gold banners; copper/autumn trees and fallen leaves tying them together; one small glowing cyan tech accent each (runes, crystals or brass machinery)
- each building has an UNEVEN, organic silhouette (not a square block or a walled square slab), is partly OPEN so you look down into it (courtyard, missing roof, ring of steps), has small signs of life (tiny figures, animals, lit braziers), and sits on a soft uneven patch of ground (stone paving, grass, leaves) that fades out at the edges - no hard square base
Cells:
1. ASTRAL OBSERVATORY: a domed tower with the dome split open and a giant brass telescope pointing at the sky; orbiting brass rings (an armillary sphere) in the courtyard, glowing star charts set into the floor, a tiny astronomer
2. WAR FORGE: a blacksmith complex with a big furnace glowing orange, metal on anvils, a water wheel turning; an open forge yard with a half-finished cannon being built, sparks, tiny smiths
3. HARBOUR LIGHTHOUSE: a tall lighthouse on a rocky outcrop with a small keeper's cottage and a stone jetty, the lamp room glowing cyan, a rowing boat, nets and barrels
4. ROYAL LIBRARY: a round library with a glass-domed reading room you can see into, towers of books, floating glowing pages, a tiny scholar on a rolling ladder, a garden with a fountain
Plain light grey background, no text, no labels, square image.
```

Note: the composer kept grid A's text, so chat 6b0bbf42 got A+B in one message and drew grid A again (a second variant: concepts_gridB_v1.png is really grid A, variant 2 - renamed concepts_gridA_v2.png). Follow-up in that chat for the real second set:
```
Great. Now the SECOND set of four from my message, as a new 2x2 grid in exactly the same shared style, camera and light: 1. ASTRAL OBSERVATORY (domed tower, dome split open, giant brass telescope pointing at the sky, brass armillary rings in the courtyard, glowing star charts in the floor, a tiny astronomer), 2. WAR FORGE (big furnace glowing orange, anvils, water wheel, open forge yard with a half-finished cannon, sparks, tiny smiths), 3. HARBOUR LIGHTHOUSE (tall lighthouse on a rocky outcrop, keeper's cottage, stone jetty, lamp room glowing cyan, rowing boat, nets and barrels), 4. ROYAL LIBRARY (round library with a glass-domed reading room you can see into, towers of books, floating glowing pages, a tiny scholar on a rolling ladder, garden with a fountain). Plain light grey background, no text, square image.
```

## War Forge (Harley picked, 29 Nov 2026) - Codex + Blender
Concept: art/originals/landmarks/war_forge_concept.png (grid B cell 2, 2x upscale), copied to the Codex outputs folder. No people (Harley). Trees as separate reusable objects.
### Codex prompt 1
```
New map item: a 4x4-tile LANDMARK called the WAR FORGE. Use the concept image outputs\war_forge_concept.png as the design guide (match its layout, shapes and colours), but model it properly in Blender, same pipeline and camera as the pine tree / forest set:
(1) What to model: the blacksmith complex from the concept - timber-framed forge hall with navy slate roofs and gold ridge finials, the big brick furnace glowing orange inside the open front, the tall dark iron chimney, the stone tower with its small navy roof, the water wheel with a little stream / waterfall and pool on the right, the open stone-paved forge yard with a wooden beam hoist and hanging chains, an anvil, a half-finished iron cannon on a wooden cradle, a stack of cannonballs, crates and barrels, a navy banner with a gold crown, and the small glowing cyan crystal set in the stone wall. NO people at all. No smoke (we add effects in the game).
(2) Trees: build the copper/orange autumn trees as their own separate reusable model (a collection, also saved on its own as autumn_tree.blend, 2 shape variants) and place instances of it round the forge like the concept. Keep the building and the trees as separate collections so I can render them together or apart.
(3) Size: the whole landmark (building + yard + ground patch) fits a 4x4 tile area on the world map. Scale it against forest_set_v1: one map tile = the single pine's footprint, so the landmark's ground is about 4 pine-footprints wide. Bold, chunky shapes that still read when small.
(4) Camera: the same 44 degree isometric orthographic camera as before (same direction), whole landmark in frame with a small margin, centred, its ground centre in the middle of the image's lower part.
(5) Ground: a soft, uneven patch of stone paving, dirt, grass and fallen leaves under it that fades to transparency at the edges - no hard square base, no slab, no rim.
(6) Materials: real textures on every part (wood grain, slate tiles, brick, worn stone, iron, brass/gold), the furnace and cyan crystal emissive. No flat untextured surfaces.
(7) Lighting: gentle soft daylight, key light clearly from the lower right of the image (right-facing faces lit, upper-left faces in soft shade), soft fill, no harsh contrast, no blown highlights, no cast shadow on the ground; transparent background.
Return war_forge_v1.blend, autumn_tree.blend, and transparent PNGs at 2000 px wide: war-forge-v1.png (everything), war-forge-v1-building.png (no trees), war-forge-v1-trees.png (trees only, same framing), plus war-forge-v1-preview.png over olive grass (#8C9B3E) with the single pine next to it for scale.
```

### Codex prompt 2 (fixes after v1)
v1 = right size (4 pine footprints), no people, but much plainer than the concept: square paved slab base, smooth flat surfaces, chunky blocky props, odd floating stream.
```
Thanks - good start, the size and layout are right. v2 fixes (same camera, scale, framing, collections and file names with -v2):
(1) GROUND: the yard is a hard square slab of paving with straight edges - break it up: irregular, worn flagstones that thin out and scatter into dirt, grass tufts and fallen leaves, fading softly to transparency all round; no straight outer edge, no square footprint.
(2) DETAIL and TEXTURE: every surface looks smooth and plain. Add real texture and wear like the concept: visible wood grain and beam joints, chipped bricks with mortar on the furnace, uneven slate tiles with slight variation, rough cut stone blocks, rust and soot on the iron chimney and cannon, worn brass trim. Bevel the edges so they catch the light.
(3) More of the concept's character: a proper stone-and-timber base on the hall, a wooden workbench with tools and tongs, a rack of finished swords/shields, coal heap by the furnace, a quench water barrel, hanging lanterns, and the navy crown banner bigger and clearly visible on a pole at the front-left.
(4) WATER WHEEL: give it a proper stone wheel-house wall and a wooden flume (trough) bringing water onto the top of the wheel, water falling from it into a small stone-edged pool at the bottom, then a short stream that disappears into the grass. Nothing floating.
(5) TREES: the leaves read as flat orange blobs - more leaf clusters with depth, darker inside, lighter copper tips, visible trunk and branches.
(6) Keep the lighting (key from the lower right, soft) and the furnace / cyan crystal glow.
```

### Codex prompt 3 - detail round toward the Kingshot level (Harley picked the Codex detail round)
Harley's notes: their textures are much lighter / brighter; tree trunks have fantasy styling; roof tiles are very round. Plus my list (crevice shadows, worn edges, curves, bigger pieces, one warm grade, spilling ground, glow).
```
v3 of the War Forge - a detail round to get it much closer to a premium mobile strategy game look (same camera, ortho scale, framing, collections; files -v3). Please change:
(1) BRIGHTER, LIGHTER MATERIALS: everything is too dark and saturated. Make the stone a light warm cream/off-white, the wood a lighter honey brown, the iron chimney and cannon a lighter gunmetal grey with warm highlights (not black), the roof a brighter mid royal blue (not near-black navy). Overall the image should read light and sunny.
(2) ROUND ROOF TILES: replace the flat shingles with chunky, rounded barrel/clay-style tiles - each tile a visibly curved half-cylinder in overlapping rows, with soft shadow between rows and a light highlight along each tile's curve. Fewer, bigger tiles so they read at small size. Rounded gold ridge caps.
(3) CREVICE SHADOWS: turn on ambient occlusion / a contact-shadow pass so every gap is darker - between tiles, under the eaves, inside doorways and the furnace opening, where walls and props meet the ground. Keep the overall light soft from the lower right.
(4) WORN ROUNDED EDGES: bevel every block, beam, tile and prop edge so it catches a thin light highlight; stone blocks individually slightly different in tone with small chips and cracks.
(5) MORE CURVES: soften the boxy look - an arched furnace mouth and arched doorways, a rounded stone base course on the hall, a curved low stone wall round part of the yard, a slightly curved flight of stone steps at the front.
(6) FANTASY TREES: the autumn trees should have stylised fantasy trunks - thick, twisting trunks with swirled bark and big curling roots spreading over the ground, and full rounded canopies of chunky leaf clusters in warm orange/copper with lighter tips (update autumn_tree.blend too).
(7) ONE WARM GRADE: slightly warm golden daylight over everything so all the colours sit together; the water a soft clear blue-green, not dark teal.
(8) GROUND THAT SPILLS OUT: a wider drift of fallen orange leaves, dirt and broken paving that spreads past the walls on all sides and fades out softly, plus a few leaves on the roofs, steps and props. No white hexagon tiles - use irregular warm grey flagstones.
(9) GLOW: the furnace a strong warm orange glow that lights the floor and posts in front of it, two lit braziers at the front with a warm light pool, the cyan crystal with a soft cyan glow on the stone round it.
Keep: no people, no smoke, the building / trees / ground collections separate, transparent background, the same render outputs (war-forge-v3.png, -building, -trees, -preview with the pine for scale).
```

### Codex prompt 4 - one sculpted piece, painted stonework (Harley: "looks like a bunch of parts stuck together"; their stone joints look like a texture, not separate blocks)
```
v4 of the War Forge. Two big notes from looking at the reference games:
(A) It looks like a bunch of separate parts stuck together. Make it read as ONE built structure: merge the walls, base, furnace and tower into continuous shapes that flow into each other (no boxes poking through boxes, no floating gaps); where parts meet, blend them with a soft shadowed seam, a mortar fillet or a little rubble / leaves so every join looks built, not intersected. Fewer, bigger, simpler forms; small props grouped into a couple of clusters instead of spread out evenly.
(B) Stonework: in the reference games the stone blocks are NOT separate 3D blocks - the walls are smooth, slightly rounded forms with the block pattern PAINTED on as a texture (thin darker joint lines, each block a slightly different tone, soft lighter top edges painted in). Do the same: replace the individual stone cubes on the tower, walls, furnace and wall-pillars with smooth walls that use a stylised hand-painted-looking block texture (procedural is fine: brick/stone pattern driving colour variation, darker joints and a painted edge highlight, no geometry per block). Same idea for the paving: a smooth ground with a painted flagstone pattern, plus only a few loose stones as real geometry at the edges.
Also from v3: (1) roof - keep the round tiles but give them a little sheen and slight colour variation per tile (not powdery matte); (2) the furnace glow tints everything peach - keep the glow inside the furnace mouth and a small warm pool on the floor right in front, the cannon must read as dark iron with brass bands; (3) tree canopies - rounder, fuller, with a painted soft look and gentle colour variation, not spiky blobs; (4) a much thicker carpet of fallen orange leaves under and around the building, spilling out and fading.
Keep everything else (camera, scale, framing, light from the lower right, collections, no people, no smoke, transparent background, same output files with -v4).
```

### Codex prompt 5 - Kingshot-style roof tiling + green trees (Harley: "why don't we just use the same roof tiling design? Also redesign the tree leaves to something green")
Roof described in words (no reference image sent), from Harley's Royal Stables screenshot.
```
v5 of the War Forge, two changes (keep everything else from v4 exactly: painted stonework, iron cannon, leaf carpet, camera, scale, framing, light, collections, no people/smoke, outputs with -v5):
(1) ROOF TILING - change the tile design to this look: many SMALL, NARROW half-round barrel tiles (about half the width of the current ones, roughly 3x more columns), packed tight in straight columns running from ridge to eave, each column slightly overlapping the next so you see a regular ribbed pattern; every tile a glossy bright medium blue (saturated cobalt / royal blue) with a clear white-ish highlight running down the top of each curve and a dark shadow line in each groove between columns; the eave edge a neat row of rounded tile ends; smooth gold/brass ridge caps and gold trim along the edges. Clean, crisp and shiny, not powdery or rough.
(2) TREES - redesign the canopy (keep the v3 fantasy trunks: thick twisting trunk, swirled bark, curling roots): GREEN broadleaf trees - full rounded canopies made of many overlapping chunky leaf clumps with visible leaf shapes on the outer edge (not smooth blobs, not spikes), rich fresh green with darker green inside and lighter yellow-green tips where the light hits from the lower right, a few gaps showing branches. 2 variants. Update autumn_tree.blend too (rename the green version tree_broadleaf_green.blend, keep the autumn one).
Also change the fallen leaves on the ground to mostly green-brown / some yellow so they match the green trees.
```

### Codex prompt 6 - more stone, less wood (Harley: "too much wood, not enough stone/brick")
```
v6 of the War Forge. Main note: too much wood, not enough stone and brick. Rebuild the structure so it is mostly masonry, like the reference games' buildings:
(1) Replace the timber-framed hall walls and the open wooden front with solid cream stone walls (the same painted-block stone texture as the tower), with a big stone ARCHED opening at the front where the furnace glows inside, and smaller arched windows. Thick, slightly rounded stone corners and a wider stone base course that flares at the bottom.
(2) The furnace: a big rounded red-brick furnace with a brick arch, built into the stone, the glow only inside its mouth.
(3) Keep WOOD only as accents: the roof eaves/rafter ends, the water wheel, the beam hoist in the yard, a door, crates and barrels. Remove the extra posts, cross-beams and the wooden side frame; no wooden pillars holding up the roof - the stone walls do that.
(4) The water flume: a stone aqueduct channel on small arches carrying water to the wheel (not a flat teal strip), with real-looking water in it.
(5) Group the yard props into one tidy cluster round the anvil and cannon; fewer small loose pieces.
Keep from v5 exactly: the small glossy blue barrel roof tiles and gold ridge caps, the green broadleaf trees with fantasy trunks, the iron cannon, the green-brown leaf carpet, camera, scale, framing, light from the lower right, collections, no people/smoke, outputs with -v6.
```

### Codex prompt 7 - layout redesign (compared with the Kingshot refs: ours read as a tall cottage; theirs are low, wide, sprawling monuments built round ONE hero feature)
```
War Forge v7 - a LAYOUT REDESIGN (new file war_forge_v7.blend; reuse the parts that work: the small barrel roof tiles + gold ridge caps, the painted-block stone texture, the green broadleaf tree with fantasy trunk, the iron cannon). Compared with the reference games, ours reads as a tall narrow cottage; theirs are LOW, WIDE, SPRAWLING monuments built around ONE big hero feature. Rebuild it like this:
(1) HERO FEATURE: one GIANT round brick-and-stone furnace in the middle - a wide domed/beehive furnace tower with a big arched glowing mouth facing the camera and one tall chimney rising from it. It is clearly the biggest, most important shape; everything else is lower and smaller around it.
(2) LOW, WIDE, CURVED: around the furnace, a single-storey curved wing (a horseshoe / half-ring of workshops) wrapping the back and sides, with a curved slate roof following the curve (the small barrel tiles running round it), forming an open courtyard in front of the furnace. Broad curved stone steps spilling out of the courtyard towards the camera. No tall house, no stacked gables, no separate little tower.
(3) Courtyard: the anvil, the cannon on its cradle and a small rack of weapons grouped together; the water wheel set into the side of the curved wing with a short stone channel; a quench trough. Fewer, bigger props.
(4) STONE: cool weathered grey stone (not cream/white) with darker grime and moss low down, lighter worn top edges; brick only on the furnace.
(5) ROOF COLOUR: a softer slate blue (still with the per-tile highlight and slight sheen), not a saturated cobalt.
(6) LIGHT: stronger warm sunlight from the lower right with deeper cool shadows so the curved forms pop (still no cast shadow on the ground, no blown highlights); the furnace mouth glowing warm orange.
(7) GROUND + TREES: a thick drift of fallen leaves (green-brown and yellow) and broken paving spilling well out round the whole thing; one BIG green broadleaf tree overlapping the back-left of the building, plus one or two smaller ones.
Same camera, ortho scale, 4x4-tile footprint, framing, collections (building / trees / ground), no people, no smoke, transparent background; outputs war-forge-v7.png, -building, -trees, -preview with the pine for scale.
```

## Royal Stables - Harley's own Meshy model (30 Nov 2026)
Harley uploaded Meshy_AI_royal_stables_model_...glb into the Codex chat himself. Codex prompt:
```
Render the royal stables GLB I just uploaded, as-is (don't change the model, its textures or colours), in two versions, both with the exact same camera:
Camera: our usual isometric orthographic camera - 44 degree elevation, same viewing direction as the pine tree / forest set / war forge, whole model in frame with a small margin, centred, its ground centre in the lower-middle of the image, transparent background, 2000 px wide PNG.
(1) royal-stables-44deg-unlit.png - the model exactly as it comes, with no added lighting: emission/flat shading so you see only its own baked texture colours (like a plain texture view, no shadows added by Blender).
(2) royal-stables-44deg-lit.png - the same view with our standard Blender lighting applied: gentle soft daylight, key light clearly from the lower right of the image (right-facing faces lit, upper-left faces in soft shade), soft fill, light ambient occlusion in the crevices, no harsh contrast, no blown highlights, no cast shadow on the ground.
Also save royal_stables.blend with both setups, and a preview of each over olive grass (#8C9B3E) with the single pine next to it for scale (royal-stables-scale-preview.png). Tell me the model's footprint in pine-footprints (one pine footprint = one map tile).
```

### Royal Stables prompt 2 - selective line art + lighter roof (Harley: outlines "similar to the sentinel, not all over, just in places"; roof colour lighter, like his refs)
```
Royal stables v2 (same camera, scale, framing and our lower-right lighting as royal-stables-44deg-lit.png; save royal_stables_v2.blend, outputs royal-stables-v2-lit.png and royal-stables-v2-lit-nolines.png):
(1) SELECTIVE OUTLINES with Blender line art (Grease Pencil Line Art modifier or Freestyle), like a stylised mobile-game building: lines ONLY on (a) the outer silhouette of the building, (b) the roof edges / eaves / ridge lines, (c) the tower outline and its roof edge, (d) the main wall and pillar edges and the arch openings. NO lines on the individual roof tiles, the stone block pattern, the fence, hay, barrels or the ground disc. Line colour = a dark shade of the local colour (deep navy on the roof, dark warm grey on stone, dark brown on wood), not pure black, about 80% opacity. Thickness: outer silhouette about 3 px at 2000 px, inner edges about 1.5 px; slightly tapered ends.
(2) ROOF COLOUR: lighten the blue tiles a lot - a soft, light-to-mid slate / cornflower blue with lighter sunlit tops and a gentle sheen, less saturated than now (the reference games' roofs read as a calm light blue, not deep royal blue). Keep the gold trim but slightly less saturated too.
Change nothing else in the model. Also render royal-stables-v2-lit-nolines.png (roof change only) so I can compare.
```

**Royal Stables v2 (lines) = CANDIDATE 1** (Harley 30 Nov): goes into the game unless a later version beats it. See art/originals/landmarks/royal_stables/CANDIDATE1.md.

### Royal Stables prompt 3 - stronger outlines, roof one step bluer, fix missed patch
```
Royal stables v3 - start from royal_stables_v2.blend, change only these (outputs royal-stables-v3-lit.png, royal_stables_v3.blend; keep camera, scale, framing, lighting):
(1) OUTLINES: about twice as thick and darker - outer silhouette about 6 px at 2000 px, roof edges / eaves / tower / wall edges about 3 px; colour a deeper shade of the local colour (very dark navy on the roof, dark charcoal-brown on stone and wood), 95% opacity. Same selection as before (still no lines on tiles, stone pattern, fence, hay, ground).
(2) ROOF: one step more blue than v2 - a clear mid cornflower / slate blue (a bit more saturated and slightly darker in the shaded rows), sunlit tops still light. Not the old deep royal blue.
(3) Fix: the patch of roof tiles behind the tower that is still the old dark royal blue - make it the same new roof blue as the rest.
```

**Royal Stables v3 = CANDIDATE 2** (Harley 30 Nov). Next: deep "painted" shadow pass.

### Royal Stables prompt 4 - deep painted-style shadows (like the reference games: a 3D render with extra darkness painted into key spots + warm light / cool shadow grade)
```
Royal stables v4 - start from royal_stables_v3.blend (keep the outlines, roof colour, camera, scale, framing; outputs royal-stables-v4-lit.png, royal_stables_v4.blend). Add a DEEP "painted" shadow pass like premium mobile strategy games:
(1) Strong ambient occlusion / contact shadows multiplied over the render so every crevice goes really deep and dark: under every roof eave and overhang, inside all arches, doorways and stable openings, inside the round courtyard where the walls meet the floor, where walls / pillars / fence posts / hay meet the ground, and in the gaps between roof sections. These shadows should be much darker than now (close to a deep cool blue-brown, not black), with soft edges, but the open lit surfaces stay bright.
(2) Colour grade: warm golden sunlight on lit faces (key light still from the lower right), and cool slightly blue-purple tint in the shadows and shaded faces, so lit vs shaded reads strongly.
(3) Fix while you're in there: the patch of roof tiles behind the tower (left side) that is still the old dark royal blue -> same roof blue as the rest; and make the outline strokes on the curved roof edges smooth and continuous (no jagged / broken dotted look).
Also export the AO pass on its own as royal-stables-v4-ao.png (greyscale, same framing) so I can tune it later.
```

## Sea sanctuary / fort for the outer regions (Harley 6 Dec 2026)
Harley: "Concepts for a reusable sanctuary/fort for the outer regions. Im going to use the same one. They all will be in the sea." The 16 outer-province trade forts (v1965, Sky-Bastion placeholder, 6x6 tiles, the trade ships sail between them). ChatGPT, two fresh chats, no attachments, same shared-style lines (from the landmark grids) + sea-fort lines.

### Grid A - chat https://chatgpt.com/c/6b14b0ef-9918-83ec-a977-45037caf8677
```
Concept art for my mobile strategy game's world map: four designs for ONE reusable SEA FORT / SANCTUARY - a large capturable stronghold that stands in the open sea and is the trade port of a map region. The same building will be copied into all 16 outer regions, with trade ships sailing between them. Make a 2x2 grid, one design per cell, all four in ONE shared style so they clearly belong to the same game:
- high isometric view (about 44 degrees from above), soft daylight from the lower right, painterly semi-realistic premium mobile-game render, no black outlines
- shared look: warm cream stone, navy-blue roof tiles, gold trim, navy and gold banners; one glowing cyan tech accent each (a beacon crystal, runes or brass machinery)
- each stands on its own rocky foundation or sea walls rising straight out of calm blue water (no land or beach around it), with a roughly square footprint (it fills a 6x6 tile area), an UNEVEN, interesting silhouette, partly OPEN so you look down into it (courtyard, harbour basin, terraces), a pier or dock where one merchant ship is moored, and small signs of life (tiny figures, cargo crates, a crane, lit braziers)
- it must read clearly when small on a phone screen and still look good when the same building appears many times on the map
Cells:
1. HARBOUR CITADEL: a ring of sea walls around an inner harbour basin with a merchant ship inside, a central keep with a tall lighthouse whose beacon glows cyan, cranes and warehouses on the quay
2. BEACON SANCTUARY: a stepped temple-fortress on a rocky islet, terraces climbing to a huge cyan beacon crystal held in a gold frame, a long stone jetty with a moored ship
3. ARCH FORTRESS: a fortified platform raised on massive stone sea arches, cannon bastions at the corners, a market deck with tents and crates, a ship passing under one arch
4. STAR SEA-FORT: a five-pointed star bastion fort built straight out of the sea, gun platforms on each point, a round central tower with a gold dome, a gated water entrance with a dock
Calm blue sea background, no text, no labels, square image.
```

### Grid B - chat https://chatgpt.com/c/6b14b105-7450-83ec-a146-2f41cd503626
```
Concept art for my mobile strategy game's world map: four designs for ONE reusable SEA FORT / SANCTUARY - a large capturable stronghold that stands in the open sea and is the trade port of a map region. The same building will be copied into all 16 outer regions, with trade ships sailing between them. Make a 2x2 grid, one design per cell, all four in ONE shared style so they clearly belong to the same game:
- high isometric view (about 44 degrees from above), soft daylight from the lower right, painterly semi-realistic premium mobile-game render, no black outlines
- shared look: warm cream stone, navy-blue roof tiles, gold trim, navy and gold banners; one glowing cyan tech accent each (a beacon crystal, runes or brass machinery)
- each stands on its own rocky foundation or sea walls rising straight out of calm blue water (no land or beach around it), with a roughly square footprint (it fills a 6x6 tile area), an UNEVEN, interesting silhouette, partly OPEN so you look down into it (courtyard, harbour basin, terraces), a pier or dock where one merchant ship is moored, and small signs of life (tiny figures, cargo crates, a crane, lit braziers)
- it must read clearly when small on a phone screen and still look good when the same building appears many times on the map
Cells:
1. SEA GATE: two tall towers linked by a high stone bridge, a chained harbour gate between them that ships sail through, a small walled dock beside one tower
2. CLIFF HOLD: a fortress on top of a tall rocky sea stack, a spiral stair and a brass lift running down to docks at the waterline
3. TIDAL RUIN STRONGHOLD: a half-sunken ancient temple with a newer fortress built on top of it, glowing cyan runes in the flooded halls you can see into
4. BRASS PONTOON FORT: a fortress riding on huge brass-and-wood pontoons with paddle wheels and anchors, gangways down to moored ships
Calm blue sea background, no text, no labels, square image.
```

Results (ChatGPT, 1254x1254 webp + png copies): art/originals/sea_fort/seafort_concepts_A_v1 (A1 Harbour Citadel, A2 Beacon Sanctuary, A3 Arch Fortress, A4 Star Sea-Fort) and seafort_concepts_B_v1 (B1 Sea Gate, B2 Cliff Hold, B3 Tidal Ruin Stronghold, B4 Brass Pontoon Fort). Next (HANDOVER "New map items from scratch"): Harley picks one -> Codex models it in Blender (model only, no ChatGPT restyle for 6x6 items) -> map mockup -> replaces the Sky-Bastion placeholder on the 16 trade forts.

### B4 Brass Pontoon Fort picked (Harley 6 Dec 2026)
Harley circled B4: "Lets work on this. Remove the wheel and change the steps so they dont protrude off the edge. When i get meshy to make it ill request a square footprint. No flags". 3D by Meshy (Harley's choice). Same chat as Grid B.

Redraw 1 (calm sea):
```
Redraw ONLY the bottom-right design (4. BRASS PONTOON FORT) as one large image: centred, filling about 85% of the frame, same high isometric view (about 44 degrees from above), same art style, colours, soft lighting from the lower right and level of detail. Keep everything else about it the same (cream stone towers and halls, navy roofs, gold trim, brass pontoons, the cyan gyroscope crystal, the crane, the anchor, the dock with the moored merchant ship, tiny figures and crates), with only these changes:
- remove the big paddle wheel completely: that side of the hull is plain brass-and-navy pontoon plating like the rest of the hull
- the stairs / gangway down to the dock must NOT stick out past the edge of the fort: build the steps into the fort's own edge (recessed into the deck or running along the side wall), fully inside the footprint, with nothing protruding
- NO flags anywhere: no flags and no flagpoles (the banners hanging flat on the tower walls can stay)
Calm blue sea background, no text, no labels, square image.
```

Redraw 2 (same chat, white background for Meshy image-to-3D):
```
Now the exact same building from this last image (same design, same view, same colours and details) prepared for turning into a 3D model: on a plain flat white background, with no sea around it, no splashes, no reflections and no shadow on the ground, and the whole brass pontoon hull shown complete down to its bottom. Keep the water inside the inner harbour basin as a flat blue surface. The moored ship stays at its dock. One single object, centred, everything fully inside the frame with space around it, soft even lighting, every part clearly separated, no text, square image.
```
Results: art/originals/sea_fort/seafort_b4_redraw_v1 (on sea: wheel gone, stairs now run down inside the walls to an inner harbour basin, no flags/flagpoles, wall banners kept) and seafort_b4_white_v1 (same on white, full pontoons, for Meshy). Harley will ask Meshy for a square footprint.

Redraw 3 (Harley: "Remove the ship, and the flames"; same chat, edit of the white version):
```
Edit this last image (the fort on the white background), keeping everything else exactly the same - same design, view, colours, details and white background:
- remove the moored merchant ship completely; the empty dock stays
- remove ALL flames and fire: no burning braziers, no torches, no lit fires anywhere (the turret tops where the braziers were end in plain stone and gold caps)
One single object, centred, fully inside the frame, no text, square image.
```
Result: art/originals/sea_fort/seafort_b4_white_v2 (no ship, no flames - braziers became gold caps; the Meshy input).

Redraw 4 (Harley: "see the front edge kind of balloons out?"; same chat, edit of white v2):
```
Edit this last image, keeping everything else exactly the same. The brass pontoon hull balloons out along the front edges (the front corner and the right front side bulge out well past the stone deck above them). Make the hull straight and even all the way round:
- the pontoons sit tight under the deck, flush with the walls above them (overhanging only slightly), the same size and thickness on every side
- straight front edges and a crisp, square front corner, like the back corners - no bulge, no rounded balloon shape
- the whole footprint is a clean square
Same white background, no ship, no flames, no flags. One single object, centred, fully inside the frame, no text, square image.
```
Result: art/originals/sea_fort/seafort_b4_white_v3 (hull now a straight square box with flat panels - no balloon; round pontoon look lost).

Redraw 5 (Harley, circling the right front pontoon on v2: "This front bulge is what i meant. Look at the other side" - v3's flat hull was the wrong fix;
same chat, art/originals/sea_fort/seafort_b4_white_v2.png attached):
```
Edit the attached image (the fort with round brass pontoons), keeping everything else exactly the same - same design, view, colours, details and white background. Only one change: the round brass pontoon along the RIGHT front side (to the right of the anchor, where a ship used to be moored) bulges / balloons out much further than the pontoons on the other sides. Make that right front pontoon the same as the LEFT front pontoon: the same round tube shape, the same size and thickness, and sticking out from under the deck by the same small amount, so the hull is even all the way round and the footprint is square. Keep the round pontoon look (do not turn it into flat panels). No ship, no flames, no flags. One single object, centred, fully inside the frame, no text, square image.
```
Result: art/originals/sea_fort/seafort_b4_white_v4 (round pontoons kept; the right front pontoon now matches the left - no bulge). v3 (flat hull) was the wrong fix.

### Meshy harbor fortress - usual elevation treatment (Codex, 7 Dec 2026)
Harley uploaded Meshy_AI_harbor_fortress_highpoly_3d_20261206_image-to-3d-texture.glb (141 MB, also in his Downloads - too big for git; 3.43 M
triangles, 4096 texture), Meshy's model of B4 white v4: "heres the potential fortress that will take the place of all the outer forts". Claude made a
rough point preview from the GLB at 44 deg, 4 turns (art/originals/sea_fort/meshy_orientation_pointpreview_4turns.png; turn 3 matches the concept:
gyroscope at the back, harbour basin at the front, anchor at the bottom corner) and copied that turn into the Codex outputs folder as
seafort-orientation-ref.png. Sent in the Codex chat "Model an isometric city base" (10:21):
```
Next model, the usual elevation treatment - same job as the dragon temple, the Bonewake dock and the timber node (our usual base lighting): "Meshy_AI_harbor_fortress_highpoly_3d_20261206_image-to-3d-texture.glb" is in C:\Users\Harley\Downloads - please copy it into the outputs folder first. It is our new SEA FORT, a large 6x6-tile map building that stands in the open sea (it will replace the Sky-Bastion outer forts): a cream stone fortress with navy roofs and gold trim on a square brass-and-navy pontoon hull, with an inner harbour basin and bridge, a big gold gyroscope with a cyan crystal, copper pipes, market stalls, a crane and an anchor on one corner. Don't change the model, its textures or its colours, no line art, no restyling, don't decimate it (it is heavy, about 3.4 million triangles). Orientation: the square hull sits square with the map grid (it shows as a diamond in the picture), with the gyroscope and crystal at the BACK (top corner), the harbour basin and bridge at the front facing the camera, and the anchor at the BOTTOM corner - like seafort-orientation-ref.png (now in the outputs folder, a rough point preview I made from the model). Turn the model on the ground in 90 degree steps as needed to match it. Keep the water inside the harbour basin as it is. Camera: our usual isometric orthographic camera, 44 degree elevation, same viewing direction as the dragon temple and castle renders, whole model in frame with a small margin, centred, transparent background, 2000 px wide. Our standard lighting: gentle key light from the lower right, soft fill so no side goes dark, light AO, no cast shadow on the ground. Render on the CPU, not the GPU. Outputs: seafort-meshy-v1-lit-nolines.png, seafort-meshy-v1-topdown.png (a straight-down orthographic view of the whole model so we can check the hull is square with the grid), seafort_meshy_v1.blend, and a preview of the 44 degree render next to seafort-orientation-ref.png over sea blue (#2E6F9E).
```
Result v1 (Codex, finished ~10:41 before Harley's reboot; art/originals/sea_fort/meshy_v1/): orientation already matched the ref (no turn), model
untouched, 44 deg, CPU, 2000 px - seafort-meshy-v1-lit-nolines.png, -topdown.png (hull square with the grid, rounded corners), -preview.png;
seafort_meshy_v1.blend stays in the Codex outputs folder (178 MB). Game copy seafort_meshy_v1_1200.webp (dev/landmarks/seafort_game_copy.py:
trimmed 1788x1670 -> 1200x1121; fx 0.4997, fy 0.5919, fw 0.9983, aspect 0.9340 from the hull's side corners). Mockup in place of the Sky-Bastion
(trade fort 0 at 1148,708, painted land, square base water like fortress6, no turning guns): mock_compare_z0.75.webp, mock_compare_z1.8.webp.
Size comparison (Harley 11:05: "3 comparison points"): 1 = the 1200 px game copy, 2 = "no backup pixels" (picture px = its on-screen width at zoom 1:
289 x 270 - measured in points, like the timber node's 144 px), 3 = city-skin size (600 x 560, the median CITY_SKINS width; newer skins are ~900)
stretched to the 6x6 size. The fort is 289 points (866 phone dots at 3x) wide at zoom 1 and 722 points (2167 dots) at zoom 2.5.
mock_3sizes_z1.webp / mock_3sizes_z2.5.webp (crops at real phone pixels), numbers in mock_3sizes_info.json, script dev/landmarks/seafort_3sizes_mock.js.
