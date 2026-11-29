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
