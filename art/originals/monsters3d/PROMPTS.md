# Map monster art prompts

## New monster instead of the Kraken Drone (octopus), 1 Jan 2027
Harley: "Come up first with a new monster instead of octopus. It should look ok being on water or land". ChatGPT: https://chatgpt.com/c/6b375044-b9c4-83ec-b7a4-0d9882e16992 - four designs: `new_monster_concepts_v1.png` (cut out: `concept_*.png`).

**Prompt** - attached: `art/originals/monster_lobster_original.png`, `art/originals/monster_crystalcrab_original.png`
```
Create an image. The two attached pictures are robot sea animals that roam the world map of my mobile strategy game (image 1: Ironclaw Lobster, image 2: Crystal Crab). I need a NEW robot animal to join them, in exactly the same art style: bold clean outlines, chunky armour plates with rivets and panel lines, visible mechanical joints, glowing eyes, glossy painted shading. It must look natural both standing on dry grass AND standing in the sea, so an amphibious armoured animal. It must NOT be red or orange, because the other two already are.

Layout: a 2 x 2 grid of four different designs, each centred in its own equal cell with plenty of empty space around it. Same three-quarter view from slightly above as the attached pictures, facing the lower right, whole body visible, standing on its legs. Flat plain light grey background, no ground, no water, no shadow, no text, no letters, no numbers.

Every design must be simple, compact and chunky with a clear silhouette that still reads at 50 pixels wide, thick solid limbs, no thin wires, no long tentacles, and no small loose parts, because it will be turned into a very low-polygon 3D model.

1. A snapping turtle: dark green and brass, a big domed armour shell with thick spikes and one short fat cannon on top, heavy beak jaw, stubby strong legs, amber eyes. 2. A crocodile: deep teal steel and brass, low and wide, a huge jaw with big metal teeth, thick armour ridges down the back, short thick tail, yellow eyes. 3. A toad: purple and dark steel, very fat and round, wide mouth, two big glowing green eyes on top, short mortar barrels on its back, strong folded legs. 4. A walrus: navy blue steel and brass, massive round body, two huge ivory-coloured metal tusks, thick armoured flippers, cyan eyes.
```

## References for the 3D models (same chat), 1 Jan 2027
Harley picked: "Go turtle AND toad. So these will be monster 2 and 3. Remember keep the polys low."

**1. Turtle redraw - REFUSED by ChatGPT** ("similarity to third-party content"), no picture:
```
Create an image. Redraw ONLY design 1, the snapping turtle, as one large picture filling most of the frame, same design, same colours, same three-quarter view facing the lower right. Change only the rendering: make it look like a clean 3D game model render, with NO black outlines, smooth solid armour plates, soft even light from all sides and no strong shadows or highlights, so it can be used as the reference for building a 3D model. Keep the mouth slightly open. All four legs fully visible and standing flat on the same level. Simplify tiny details: fewer, bigger plates and spikes. Make the green a little brighter and fresher than before. Flat plain white background, no ground, no shadow, no text.
```
**2. Ironclad Turtle** (`turtle_ref_v1.png`) - an original design instead: no spikes, no cannon:
```
Create an image. An original robot sea turtle built like an old ironclad warship, for my strategy game: one large picture filling most of the frame, three-quarter view from slightly above, facing the lower right. Its shell is a low, wide dome of big flat hexagonal armour plates in fresh mid green, with one low brass keel ridge running down the middle and a thick brass rim with a few round portholes; two short dark steel exhaust stacks stand at the back of the shell. No spikes, no cannon. Broad flat armoured head in the same green with a short blunt brass beak, calm small amber lamp eyes. Four strong flat legs, green plates with dark steel joints and brass feet, all fully visible and standing flat on the same level, short tail. Rendering: a clean 3D game model render, with NO black outlines, smooth solid plates, few big simple shapes, soft even light from all sides and no strong shadows or highlights, so it can be used as the reference for building a low-polygon 3D model. Flat plain white background, no ground, no shadow, no text.
```
**3. Mortar Toad** (`toad_ref_v1.png`):
```
Create an image. Now the purple robot toad from the first grid (bottom left design), in the same rendering as this turtle: one large picture filling most of the frame, same toad design and colours, three-quarter view from slightly above, facing the lower right. Very fat round body in purple armour plates, dark steel belly and lower jaw, wide closed mouth, two big glowing green lamp eyes on top, a few brass plates, two short fat mortar barrels on its back. Four strong legs with dark steel feet, all fully visible and standing flat on the same level. Rendering: a clean 3D game model render, with NO black outlines, smooth solid plates, few big simple shapes, soft even light from all sides and no strong shadows or highlights, so it can be used as the reference for building a low-polygon 3D model. Flat plain white background, no ground, no shadow, no text.
```

## Meshy
Image to 3D, one picture, Smart Topology on, Triangle, poly count 1,500 (turtle, came out 1,886) / 1,200 (toad, came out 1,732), texture Meshy 7 2K. 20 credits each. Then `dev/monsters/cut_monster.py` (hidden faces off, toad's missing back leg mirrored, trimmed to ~1,500) -> `art/models/mon_turtle`, `mon_toad`.
