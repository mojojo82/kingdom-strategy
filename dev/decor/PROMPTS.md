# Map decoration prompts

## Single pine tree - 29 Nov 2026, Codex + Blender
Codex app on Harley's PC (opened from the Start menu as "ChatGPT" - it is the Codex app), chat "Model an isometric city base" (GPT-6 Astra, Medium).

### Codex prompt 1
```
New item for the game: a map DECORATION, a SINGLE PINE TREE (1x1 tile, used as scattered scenery on the world map). Don't use any of our existing art as a reference. Model it in Blender, same pipeline as the bread mill: (1) one stylised but believable pine / fir: a straight brown trunk with visible bark texture, a tall cone of 5-6 stacked, slightly drooping needle tiers that get smaller towards a pointed top, slightly uneven and natural (not a perfect cone), a few exposed roots at the base - chunky, clear silhouette that still reads at phone size; height about 2.5x its widest width; (2) camera: the same isometric camera as before, 44 degree elevation, whole tree in frame with a small margin, centred, trunk base at the bottom centre; (3) ground: only a very small soft patch of fallen needles and grass right at the trunk base that fades to transparency (no slab, no rim, no big ground disc); (4) real materials/textures on every part (bark grain, needle clumps with depth, darker inner needles, lighter tips) - no flat untextured surfaces; colours: rich deep green needles with lighter yellow-green tips, warm brown bark; (5) lighting: gentle, soft daylight, not harsh - key light from the lower right of the image so shadows fall towards the upper left, soft fill, no blown-out highlights, no cast shadow on the ground; (6) transparent background. Return the .blend (pine_tree.blend), a transparent PNG (~1200 px tall, pine-tree-44deg.png) and a preview over grass (pine-tree-preview.png).
```

### Codex prompt 2 (fixes after v1)
```
Good start. Fixes for v2 (keep the camera, size, framing and lighting the same): (1) the top of the trunk pokes out of the tip as a brown block with an open black end - hide it fully inside the needles, the tip should be a clean pointed needle leader; (2) small brown trunk bits poke through the tiers (orange dots on the right side) - remove them; (3) the roots are sharp spiky cones like a star - make them 3-4 short, rounded, gnarled roots that bend into the ground, with bark texture; (4) the tiers read as smooth green blobs with sparse spikes - give each tier a layered, feathery edge made of many overlapping needle clumps, with drooping branch tips at the rim, darker inside and clearly lighter yellow-green tips on the upper edges of each tier; (5) let a little of the trunk show between the lowest tier and the roots. Return pine_tree_v2.blend, pine-tree-v2-44deg.png and pine-tree-v2-preview.png.
```

## Pine tree v2 - ChatGPT soft style pass (29 Nov 2026)
Harley picked Codex v2 as-is for the style pass. Fresh ChatGPT chat. Attach in this order: 1) art/originals/decor/pine_tree/pine_v2_white.png, 2) art/originals/skins/mech_test/ref_skin_mecha.png, 3) art/originals/skins/mech_test/ref_skin_titan.png.

### Style 1
```
I'm making a map decoration (a single pine tree) for my mobile strategy game's world map. Image 1 is my pine tree on its small patch of ground (a 3D render). Images 2 and 3 are two of the existing city skins in the game: the art style it has to match.

Repaint my pine tree in EXACTLY the art style of images 2 and 3, so it looks like it was made by the same artist for the same game:
- same tree, same shape and height, same feathery needle branches, same trunk, roots and the same small fading ground patch as image 1, seen from the same high isometric angle as image 1 (about 44 degrees from above), the whole tree in frame
- KEEP THE LIGHT DIRECTION OF IMAGE 1: the key light comes from the lower right (camera side, right), the upper-left side of the tree is in shade
- the painterly, highly detailed, semi-realistic mobile-game render look of images 2 and 3: warm key light, cool teal-green shadows, bright rim highlights on the needle tips, dark depth between the branches
- materials like images 2 and 3: rich layered needle clumps with depth, real bark with grain - not clean plastic or low-poly
- keep the tree's own colours (deep pine green with lighter yellow-green tips, warm brown bark, earthy ground), richer and warmer; no flat dull colours
- no black outlines
- plain flat solid magenta (#FF00FF) background, nothing else in the picture: no water, no shadow on the ground outside the patch, no text
- square image, 1024x1024
```

### Style 2 (same chat)
```
Good direction. Now make a second version that is CLEANER and more polished, closer to image 2: neat, healthy needle clumps with crisp edges catching the light, clear lighter yellow-green tips, tidy warm brown bark, the tree's own colours, and the same light direction as image 1 (key light from the lower right, shade on the upper-left side). Same tree, shape, trunk, roots, ground patch and camera angle as before. Plain flat solid magenta (#FF00FF) background, square, 1024x1024.
```

### Style 3 = soft (same chat)
```
Now a third version based on the clean one, with much SOFTER, lower-contrast lighting. Both versions so far look like harsh, strong sunlight hitting the tree. Instead: soft, even, diffuse daylight (like a bright overcast day), a gentle key light from the lower right, shadows that are lighter and softer (soft cool blue-green, not deep navy or near-black), smaller difference between the lit side and the shadow side, no blown-out bright highlights, only subtle rim light, and colours slightly more muted (calm pine green, soft yellow-green tips, soft warm brown bark, soft earthy ground). Keep the same polish and detail, the same tree, shape, trunk, roots, ground patch and camera angle. Plain flat solid magenta (#FF00FF) background, square, 1024x1024.
```

### Codex prompt 3 - pine groves + forest extras (29 Nov 2026)
Harley: bake groups rather than stacking single trees in code; also add bushes & ferns, fallen log & stumps, mossy rocks.
```
Great, pine_tree_v2 is the one we're using. Next: a set of FOREST DECORATIONS built from it, each one fits on a single 1x1 map tile and will be scattered on empty land. Please model them in one Blender file (forest_set_v1.blend), reusing the pine_tree_v2 tree (same model, materials and look - you can scale individual trees 70-100% and rotate them around their trunk for variety). Same camera for EVERY item: the same 44 degree isometric orthographic camera and the SAME orthographic scale as pine-tree-v2 (so all items are at the same size relative to each other and to the single pine), item centred, base at the bottom centre. Same gentle soft daylight (key light from the lower right, shadows fall to the upper left, no harsh light, no blown highlights), real textures on every part, no cast shadow on the ground, transparent background. Each item gets only a very small soft patch of fallen needles / grass / earth right at its base that fades to transparency (no slab, no rim, no hard dirt disc).
Items (render each as its own transparent PNG, 900x1200, same framing):
1. grove-pair-a: two pines, one tall and one about 75% height, close together, overlapping naturally
2. grove-pair-b: two pines leaning very slightly apart, similar height
3. grove-three-a: three pines in a loose triangle, mixed heights
4. grove-three-b: three pines in a short diagonal line, mixed heights
5. grove-clump: a thick clump of 4-5 pines of mixed heights, still fitting the footprint of one tile
6. bushes-ferns-a: a low cluster of 2-3 rounded leafy shrubs with a few fern fronds, knee height compared to the pine
7. bushes-ferns-b: a wider, flatter patch of ferns with one small shrub
8. log-stumps: a mossy fallen pine trunk with bark and a broken end, plus one cut stump with visible rings
9. stumps: two or three cut stumps of different sizes with rings, a few wood chips
10. rocks-moss-a: a small cluster of 3-4 grey boulders with soft green moss on top, a couple of small mushrooms at the base
11. rocks-moss-b: one bigger mossy boulder with two small stones beside it
Colours to match the pine: rich greens with lighter yellow-green tips, warm browns for bark and wood, soft grey stone with green moss. Return forest_set_v1.blend and the 11 PNGs named forest-<item>.png (e.g. forest-grove-pair-a.png), plus one contact sheet of all 11 side by side over olive grass (#8C9B3E) including the single pine for scale (forest-set-preview.png).
```

### Codex prompt 4 - forest set fixes (29 Nov 2026)
Harley likes the plain 3D look (no ChatGPT pass for now). Measured on v1: left and right sides almost equally bright (stumps even slightly brighter on the left), so the lower-right key light barely shows.
```
Thanks, the forest set looks great and we're keeping the plain 3D look. A few fixes for forest_set_v2 (same camera, same ortho scale, same framing and file names with -v2 added, e.g. forest-rocks-moss-a-v2.png):
(1) LIGHTING on all 11 items + the single pine: please confirm in the .blend where the key light is. In the renders the left and right sides come out almost equally bright (the stumps are even slightly brighter on the left), so the light direction barely reads. It must clearly come from the lower right of the image (camera side, right): right-facing and front-right faces lit, left / upper-left faces in soft shade, still gentle and soft overall (soft fill, no harsh contrast, no blown highlights, no cast shadow on the ground). Re-render the pine single too (pine-tree-v3-44deg.png) with the same light so everything matches.
(2) ROCKS (rocks-moss-a, rocks-moss-b): they read as smooth pale-blue blobs with flat moss. Give them rough, chunky stone shapes with cracks and facets, a real rock texture, warmer mid grey (not blue-white), and moss with depth (soft clumpy moss sitting in the top crevices, slightly raised, darker under the edges).
(3) FALLEN LOG (log-stumps): the moss looks like flat green leaves stuck on. Make it soft clumpy moss patches with depth along the top of the log, plus rougher bark.
(4) SIZE of the small items: bushes-ferns-a, bushes-ferns-b, log-stumps, stumps, rocks-moss-a, rocks-moss-b are too small to read on the map. Scale each of those up about 1.5x (keep them centred, base at the bottom centre, still inside the frame). Leave the groves at their current size.
Return forest_set_v2.blend, the 11 -v2 PNGs, pine-tree-v3-44deg.png and a new contact sheet forest-set-v2-preview.png.
```

**Decision (Harley, 29 Nov 2026):** after comparing both on the map, he picked the FIRST forest set (forest_set_v1: top-lit, smaller small items, smooth rocks) over v2. v2 files are kept in art/originals/decor/forest_set/ (-v2) but are not the chosen set. Plain 3D, no ChatGPT pass.
