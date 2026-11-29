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
