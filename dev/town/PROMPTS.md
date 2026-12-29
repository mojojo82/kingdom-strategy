# Town concept prompts (ChatGPT, 30 Dec 2026)

Alternate city on grass land: every room of the oil rig as an isometric town building. CONCEPT ONLY, nothing is in the game. Files: art/originals/town/ (full size), keyed/ (cut out), drafts/ (rejected tries).
Made in ChatGPT on the web (model picker "Instant"), one FRESH chat per picture, 1254x1254. Text below is word for word.

How it stays consistent: one anchor (Engine Generator) was made and corrected first; every other building gets 1) the anchor, 2) a layout guide drawn by code (a plain diamond plate at the game's 44-degree map angle with a light right side and dark left side), 3) a crop of its room.
Angle notes: the world map's ground is 0.695 times as tall as wide (44 degrees), not 2:1 (that would be 30 degrees). ChatGPT flattens it a little: the pictures measure 0.56-0.74, and dev/town/compose.py evens that out by stretching the height by at most 9%.
Files were carried over as near-lossless WebP (quality 92-95 per channel, full size), because the browser download did not reach the PC; the untouched originals are in the ChatGPT chats linked below.

Rebuild: `python3 dev/town/key_town.py NAME [--green]` (Mage Tower uses --green), then `python3 dev/town/compose.py`.
dev/town/hud_overlay.png = the game's own top and bottom bars from a headless screenshot, with "Rig" / "room" reworded to "Town" / "building" for the mock-up; the level numbers on the phone picture are made up.

## Engine Generator, first draft (-> drafts/engine_generator_draft_a.png; design approved, camera a little too low)
Attached: 1) layout guide (diamond plate, 0.695); 2) art/originals/rig/rig_frame_engine_room.png cropped to x,y,w,h = [90, 1000, 762, 250], enlarged x1.6; 3) art/originals/nodes/gold_mine/gpt_style3.png; 4) art/originals/skins/frostgate_meshy/gpt_soft_style3.png
```
Create an image. I'm designing the town of my own mobile strategy game. The world is fantasy with heavy industrial technology: riveted steel, pipes, engines and cranes mixed with stonework and brass, not a plain medieval village. Each building of the town will later become a 3D model. This is the first and most important one: the ENGINE GENERATOR, the main building (town hall) that powers the whole town.

The attached pictures:
- Image 1 is a layout guide: it shows the exact camera angle and the ground plate. Draw the building standing on that same diamond ground plate, in the same position and size, with the same corner angles (corners pointing front, back, left and right). The light side and dark side of the plate show where the light comes from. Don't draw the grid lines.
- Image 2 is the engine room as it looks in the game today. The new building has to feel like this room turned into a building: big yellow generators with round housings, thick pipes, control screens with a cyan glow, steel beams with worn yellow paint, a red beacon lamp.
- Images 3 and 4 are existing pieces from the game's world map, for the ART STYLE only: the soft painted look, the level of detail, the clean chunky shapes. Don't copy their designs.

The building:
- a grand, broad powerhouse in three stepped tiers, clearly the most important building of the town, wide and heavy with a tall centre
- in the middle a huge round turbine reactor tower: riveted gunmetal steel with brass rings, a tall glowing cyan energy core behind vertical steel ribs, and a brass and steel crown cap on top with a small red beacon
- on the left front side and on the right front side one big yellow generator each, horizontal round housings with cooling fins, standing in open bays between stone and steel piers, connected to the tower by thick pipes
- two tall steel exhaust stacks with yellow bands at the back corners
- at the front corner side a proud entrance: wide steps, a heavy steel double door with brass trim and a cyan-lit window above it
- lower walls of warm grey cut stone, upper parts dark blue-grey steel plates, yellow painted beams at the corners, brass trim; slate blue metal roofs
- a low, neat foundation of stone blocks with a steel edge that follows the diamond plate

Style and light:
- the same soft painted mobile game look as images 3 and 4: smooth hand-painted surfaces, crisp bevelled edges, light wear only, rich but calm colours, no black outlines
- soft daylight with the key light from the LOWER RIGHT, on the camera's side: every wall facing right-front is lit and warm, every wall facing left-front is in a soft cool shade, never near black
- chunky, slightly stylised proportions, every part clearly separated and readable at phone size
- camera: high isometric view, 44 degrees from above, no perspective, vertical lines stay vertical

Picture:
- one building only, all of it inside the frame with empty space on every side (nothing touches or comes near the edges)
- plain flat solid magenta (#FF00FF) background, no gradient, no ground around it, no cast shadow outside the foundation, no smoke, no glow spilling onto the background
- no text, no letters, no people, no logos, no interface
- square image, 1254x1254
```

## Engine Generator, higher camera, tries b and c (rejected: camera too steep; c kept as drafts/engine_generator_draft_c_too_steep.png)
Attached: 1) drafts/engine_generator_draft_a.png; 2) layout guide with a taller diamond (try b: 0.8 -> came back 0.85; try c: 0.68 -> 0.79)
```
Create an image: redraw the building of image 1 (my game's Engine Generator, the main building of a town) from a HIGHER camera.

Image 2 is the ground plate with the exact camera angle I need: look at how tall the diamond is compared to its width. In image 1 the diamond is too flat, because the camera is too low. In the new picture the foundation must be exactly the diamond of image 2, same corner angles, same position and size, so we look down on the building more steeply: about 44 degrees from above. More of the roofs, the dome top and the ground plate is visible, and the walls look a little shorter. Don't draw the grid lines.

Everything else stays the design and painting style of image 1: the round reactor tower with the cyan energy core and brass crown cap with the red beacon, the two yellow generators in their open bays, the big pipes, the two exhaust stacks with yellow bands, the small yellow crane, the slate blue metal roofs, the stone entrance with steps and steel double door, the yellow beams, the stone foundation.

Light: soft daylight with the key light from the LOWER RIGHT, on the camera's side. Every surface that faces right-front is clearly lit and warm, every surface that faces left-front is clearly in a soft cool shade (not black). The side of the plate in image 2 shows which side is light and which is dark.

Isometric, no perspective, vertical lines stay vertical. One building only, all inside the frame with empty space on every side. Plain flat solid magenta (#FF00FF) background, no ground around it, no shadow outside the foundation, no smoke, no text, no people. Square image, 1254x1254.
```

## Engine Generator, final (-> engine_generator_v1.png) = THE ANCHOR for all other buildings
Attached: 1) drafts/engine_generator_draft_a.png; 2) layout guide with diamond 0.64 (came back 0.68 = about 43 degrees)
```
Create an image: redraw the building of image 1 (my game's Engine Generator, the main building of a town) from a SLIGHTLY higher camera.

Image 2 is the ground plate with the exact camera angle I need: look at how tall the diamond is compared to its width. In image 1 the diamond is a little too flat, because the camera is a little too low. In the new picture the foundation must be exactly the diamond of image 2, same corner angles, same position and size, so the camera looks down at about 44 degrees from above, only slightly higher than in image 1. Don't draw the grid lines.

Everything else stays the design and painting style of image 1: the round reactor tower with the cyan energy core and brass crown cap with the red beacon, the two yellow generators in their open bays, the big pipes, the two exhaust stacks with yellow bands, the small yellow crane, the slate blue metal roofs, the stone entrance with steps and steel double door, the yellow beams, the stone foundation.

Light (this is important, image 1 is too even): soft daylight with the key light from the LOWER RIGHT, on the camera's side. Every surface that faces right-front is clearly lit and warm, every surface that faces left-front is clearly in a soft cool shade (not black). The side of the plate in image 2 shows which side is light and which is dark.

Isometric, no perspective, vertical lines stay vertical. One building only, all inside the frame with empty space on every side. Plain flat solid magenta (#FF00FF) background, no ground around it, no shadow outside the foundation, no smoke, no text, no people. Square image, 1254x1254.
```

## Command Center (-> command_center_v1.png)
Attached: 1) engine_generator_v1.png (the anchor); 2) layout guide: plain grey diamond plate 1040 px wide on #FF00FF, 0.695 times as tall as wide, right edge light, left edge dark (drawn by code); 3) art/originals/rig/rig_rooms_set1.png cropped to x,y,w,h = [92, 262, 336, 218], enlarged x3
Chat: https://chatgpt.com/c/6b33c9d5-da44-83ec-aa96-1220ba37f3d0
```
Create an image. I'm designing the town of my own mobile strategy game, one building per picture. The world is fantasy with heavy industrial technology: riveted steel, pipes and machines mixed with stonework and brass, not a plain medieval village. Each building will later become a 3D model. This one is the COMMAND CENTER (the war room where marches are planned).

The attached pictures:
- Image 1 is the approved main building of the same town. Match it EXACTLY in art style, camera angle, light, materials and colours, as if the same artist painted both on the same day. Do not copy its design: no round reactor tower, no generators.
- Image 2 is a layout guide: the exact camera angle and the ground plate. The new building stands on that same diamond plate, same position and size, same corner angles (corners pointing front, back, left and right). Don't draw the grid lines.
- Image 3 is the room this building replaces: a war room with a huge glowing blue world map on the wall, rows of screens and desks. The new building must clearly feel like the same place, turned into a building in a town.

The building (its silhouette must be easy to tell apart from the other buildings at phone size):
- a low, wide, eight-sided armoured bunker of dark blue-grey steel plates on a warm grey stone base, with sloped armour walls
- on its roof one very big radar dish of steel and brass, tilted up, on a sturdy yellow turntable: this is the silhouette
- behind it one tall lattice antenna mast with a small red beacon
- on the right front side a huge curved screen set into the wall, showing a glowing blue map of continents (shapes only, no text)
- a heavy steel door with brass trim at the front corner, a few steps, narrow cyan-lit slit windows all around
- accent colour: deep navy blue armour with brass trim and a pair of small navy banners with a gold wing emblem

Shared by all buildings of the town: warm grey cut stone, dark blue-grey riveted steel, worn yellow painted beams, brass trim, slate blue metal roofs unless another colour is named above, a low neat foundation of stone blocks with a steel edge that follows the diamond plate. It is a smaller building than image 1, so doors, railings and stone blocks look about one and a half times bigger in the picture than in image 1.

Style and light:
- the same soft painted mobile game look as image 1: smooth hand-painted surfaces, crisp bevelled edges, light wear only, rich but calm colours, no black outlines
- soft daylight with the key light from the LOWER RIGHT, on the camera's side: every wall facing right-front is lit and warm, every wall facing left-front is in a soft cool shade, never near black
- chunky, slightly stylised proportions, every part clearly separated and readable
- camera: high isometric view, 44 degrees from above, no perspective, vertical lines stay vertical

Picture:
- one building only, all of it inside the frame with empty space on every side (nothing touches or comes near the edges)
- plain flat solid magenta (#FF00FF) background, no gradient, no ground around it, no cast shadow outside the foundation, no smoke, no glow spilling onto the background
- no text, no letters, no people, no logos, no interface
- square image, 1254x1254
```

## Barracks (-> barracks_v1.png)
Attached: 1) engine_generator_v1.png (the anchor); 2) layout guide: plain grey diamond plate 1040 px wide on #FF00FF, 0.695 times as tall as wide, right edge light, left edge dark (drawn by code); 3) art/originals/rig/rig_rooms_set1.png cropped to x,y,w,h = [514, 262, 336, 218], enlarged x3
Chat: https://chatgpt.com/c/6b33c9d6-0ad8-83ec-b4a8-2024e3ae0f66
```
Create an image. I'm designing the town of my own mobile strategy game, one building per picture. The world is fantasy with heavy industrial technology: riveted steel, pipes and machines mixed with stonework and brass, not a plain medieval village. Each building will later become a 3D model. This one is the BARRACKS (trains infantry).

The attached pictures:
- Image 1 is the approved main building of the same town. Match it EXACTLY in art style, camera angle, light, materials and colours, as if the same artist painted both on the same day. Do not copy its design: no round reactor tower, no generators.
- Image 2 is a layout guide: the exact camera angle and the ground plate. The new building stands on that same diamond plate, same position and size, same corner angles (corners pointing front, back, left and right). Don't draw the grid lines.
- Image 3 is the room this building replaces: sleeping quarters with bunk beds, steel lockers, army chests and a dark banner with a gold winged sword. The new building must clearly feel like the same place, turned into a building in a town.

The building (its silhouette must be easy to tell apart from the other buildings at phone size):
- one long low hall with a half-round (barrel shaped) riveted steel roof, running from the back left to the front right: this long half-round roof is the silhouette
- the front end of the hall has a stone and steel face with a wide double door and, above it, a big round steel shield with two crossed swords
- brick-like warm grey stone side walls with small warm-lit windows and yellow steel ribs over the roof
- next to the hall, on the left front half of the plate, an open training yard of packed earth: two wooden training dummies with steel helmets, a weapon rack with swords and shields, olive green army chests
- accent colour: crimson red banners with a gold winged sword emblem on both sides of the door

Shared by all buildings of the town: warm grey cut stone, dark blue-grey riveted steel, worn yellow painted beams, brass trim, slate blue metal roofs unless another colour is named above, a low neat foundation of stone blocks with a steel edge that follows the diamond plate. It is a smaller building than image 1, so doors, railings and stone blocks look about one and a half times bigger in the picture than in image 1.

Style and light:
- the same soft painted mobile game look as image 1: smooth hand-painted surfaces, crisp bevelled edges, light wear only, rich but calm colours, no black outlines
- soft daylight with the key light from the LOWER RIGHT, on the camera's side: every wall facing right-front is lit and warm, every wall facing left-front is in a soft cool shade, never near black
- chunky, slightly stylised proportions, every part clearly separated and readable
- camera: high isometric view, 44 degrees from above, no perspective, vertical lines stay vertical

Picture:
- one building only, all of it inside the frame with empty space on every side (nothing touches or comes near the edges)
- plain flat solid magenta (#FF00FF) background, no gradient, no ground around it, no cast shadow outside the foundation, no smoke, no glow spilling onto the background
- no text, no letters, no people, no logos, no interface
- square image, 1254x1254
```

## Academy (-> academy_v1.png)
Attached: 1) engine_generator_v1.png (the anchor); 2) layout guide: plain grey diamond plate 1040 px wide on #FF00FF, 0.695 times as tall as wide, right edge light, left edge dark (drawn by code); 3) art/originals/rig/rig_rooms_set1.png cropped to x,y,w,h = [92, 506, 336, 218], enlarged x3
Chat: https://chatgpt.com/c/6b33ca30-e498-83ec-a748-51182af48b1b
```
Create an image. I'm designing the town of my own mobile strategy game, one building per picture. The world is fantasy with heavy industrial technology: riveted steel, pipes and machines mixed with stonework and brass, not a plain medieval village. Each building will later become a 3D model. This one is the ACADEMY (research laboratory).

The attached pictures:
- Image 1 is the approved main building of the same town. Match it EXACTLY in art style, camera angle, light, materials and colours, as if the same artist painted both on the same day. Do not copy its design: no round reactor tower, no generators.
- Image 2 is a layout guide: the exact camera angle and the ground plate. The new building stands on that same diamond plate, same position and size, same corner angles (corners pointing front, back, left and right). Don't draw the grid lines.
- Image 3 is the room this building replaces: a laboratory with a big blueprint of a walking war machine on the wall, screens, a robot arm and glass tubes of glowing blue liquid. The new building must clearly feel like the same place, turned into a building in a town.

The building (its silhouette must be easy to tell apart from the other buildings at phone size):
- a two storey square building of light warm stone with dark steel corner frames, library-like tall windows with cyan light
- on top of it a big round observatory dome of brass and slate blue plates, split open, with a thick brass telescope pointing up to the right: this is the silhouette
- on the right front side a large blueprint panel with thin white-blue drawings of a walking war machine (drawing only, no text)
- on the left front side a small open terrace with a yellow robot arm working over a workbench
- two tall glass tubes with glowing cyan liquid and brass caps standing beside the entrance at the front corner
- accent colour: teal-cyan glass and polished brass

Shared by all buildings of the town: warm grey cut stone, dark blue-grey riveted steel, worn yellow painted beams, brass trim, slate blue metal roofs unless another colour is named above, a low neat foundation of stone blocks with a steel edge that follows the diamond plate. It is a smaller building than image 1, so doors, railings and stone blocks look about one and a half times bigger in the picture than in image 1.

Style and light:
- the same soft painted mobile game look as image 1: smooth hand-painted surfaces, crisp bevelled edges, light wear only, rich but calm colours, no black outlines
- soft daylight with the key light from the LOWER RIGHT, on the camera's side: every wall facing right-front is lit and warm, every wall facing left-front is in a soft cool shade, never near black
- chunky, slightly stylised proportions, every part clearly separated and readable
- camera: high isometric view, 44 degrees from above, no perspective, vertical lines stay vertical

Picture:
- one building only, all of it inside the frame with empty space on every side (nothing touches or comes near the edges)
- plain flat solid magenta (#FF00FF) background, no gradient, no ground around it, no cast shadow outside the foundation, no smoke, no glow spilling onto the background
- no text, no letters, no people, no logos, no interface
- square image, 1254x1254
```

## Infirmary (-> infirmary_v1.png)
Attached: 1) engine_generator_v1.png (the anchor); 2) layout guide: plain grey diamond plate 1040 px wide on #FF00FF, 0.695 times as tall as wide, right edge light, left edge dark (drawn by code); 3) art/originals/rig/rig_rooms_set1.png cropped to x,y,w,h = [514, 506, 336, 218], enlarged x3
Chat: https://chatgpt.com/c/6b33ca07-1610-83ec-994e-1781c2d65fe9
```
Create an image. I'm designing the town of my own mobile strategy game, one building per picture. The world is fantasy with heavy industrial technology: riveted steel, pipes and machines mixed with stonework and brass, not a plain medieval village. Each building will later become a 3D model. This one is the INFIRMARY (heals wounded troops).

The attached pictures:
- Image 1 is the approved main building of the same town. Match it EXACTLY in art style, camera angle, light, materials and colours, as if the same artist painted both on the same day. Do not copy its design: no round reactor tower, no generators.
- Image 2 is a layout guide: the exact camera angle and the ground plate. The new building stands on that same diamond plate, same position and size, same corner angles (corners pointing front, back, left and right). Don't draw the grid lines.
- Image 3 is the room this building replaces: a medical bay with clean hospital beds, light blue curtains, medicine shelves, a monitor and a tank with glowing blue fluid. The new building must clearly feel like the same place, turned into a building in a town.

The building (its silhouette must be easy to tell apart from the other buildings at phone size):
- a clean, friendly building with cream white painted steel panels, light grey stone base and rounded corners, two joined wings in an L shape around a small front courtyard
- light blue-green roofs of curved metal, and on the higher wing a tall round glass healing tank with glowing aqua fluid and steel rings
- one big raised medical cross sign in bright red on a round white disc, standing on the roof edge facing the front: this is the silhouette mark
- a wide entrance with a light blue striped canvas awning, two hospital beds with white sheets under it
- a yellow and white tracked ambulance cart with a stretcher parked in the courtyard
- accent colour: cream white and light blue with a little red

Shared by all buildings of the town: warm grey cut stone, dark blue-grey riveted steel, worn yellow painted beams, brass trim, slate blue metal roofs unless another colour is named above, a low neat foundation of stone blocks with a steel edge that follows the diamond plate. It is a smaller building than image 1, so doors, railings and stone blocks look about one and a half times bigger in the picture than in image 1.

Style and light:
- the same soft painted mobile game look as image 1: smooth hand-painted surfaces, crisp bevelled edges, light wear only, rich but calm colours, no black outlines
- soft daylight with the key light from the LOWER RIGHT, on the camera's side: every wall facing right-front is lit and warm, every wall facing left-front is in a soft cool shade, never near black
- chunky, slightly stylised proportions, every part clearly separated and readable
- camera: high isometric view, 44 degrees from above, no perspective, vertical lines stay vertical

Picture:
- one building only, all of it inside the frame with empty space on every side (nothing touches or comes near the edges)
- plain flat solid magenta (#FF00FF) background, no gradient, no ground around it, no cast shadow outside the foundation, no smoke, no glow spilling onto the background
- no text, no letters, no people, no logos, no interface
- square image, 1254x1254
```

## Mage Tower, first try (-> drafts/mage_tower_draft_a.png; crystal too close to the top edge)
Attached: 1) engine_generator_v1.png (the anchor); 2) layout guide: plain grey diamond plate 1040 px wide on #00FF00, 0.695 times as tall as wide, right edge light, left edge dark (drawn by code); 3) art/originals/rig/rig_rooms_set1.png cropped to x,y,w,h = [92, 757, 336, 218], enlarged x3
Chat: https://chatgpt.com/c/6b33ca5f-27a8-83ec-ba4d-604768738972
```
Create an image. I'm designing the town of my own mobile strategy game, one building per picture. The world is fantasy with heavy industrial technology: riveted steel, pipes and machines mixed with stonework and brass, not a plain medieval village. Each building will later become a 3D model. This one is the MAGE TOWER (trains casters).

The attached pictures:
- Image 1 is the approved main building of the same town. Match it EXACTLY in art style, camera angle, light, materials and colours, as if the same artist painted both on the same day. Do not copy its design: no round reactor tower, no generators.
- Image 2 is a layout guide: the exact camera angle and the ground plate. The new building stands on that same diamond plate, same position and size, same corner angles (corners pointing front, back, left and right). Don't draw the grid lines.
- Image 3 is the room this building replaces: a magic study with big glowing violet crystals, bookshelves, candles, a purple banner with a gold eye and a glowing rune circle on the floor. The new building must clearly feel like the same place, turned into a building in a town.

The building (its silhouette must be easy to tell apart from the other buildings at phone size):
- one tall slim round tower, clearly the tallest and narrowest building of the town: dark blue-grey stone and riveted steel bands, slightly wider at the top
- at the top four curved steel and brass claws hold one huge glowing violet crystal: this is the silhouette
- brass conductor cables and pipes run down the tower from the crystal to three smaller violet crystals standing in steel sockets on the ground plate
- arched windows with violet light, a small round balcony with books and a brass lens, an arched door with steps at the front corner
- one long purple banner with a gold eye emblem on the right front side
- around the tower a round stone floor with a softly glowing violet rune ring cut into it (simple marks, no letters)
- accent colour: violet and purple with brass

Shared by all buildings of the town: warm grey cut stone, dark blue-grey riveted steel, worn yellow painted beams, brass trim, slate blue metal roofs unless another colour is named above, a low neat foundation of stone blocks with a steel edge that follows the diamond plate. It is a smaller building than image 1, so doors, railings and stone blocks look about one and a half times bigger in the picture than in image 1.

Style and light:
- the same soft painted mobile game look as image 1: smooth hand-painted surfaces, crisp bevelled edges, light wear only, rich but calm colours, no black outlines
- soft daylight with the key light from the LOWER RIGHT, on the camera's side: every wall facing right-front is lit and warm, every wall facing left-front is in a soft cool shade, never near black
- chunky, slightly stylised proportions, every part clearly separated and readable
- camera: high isometric view, 44 degrees from above, no perspective, vertical lines stay vertical

Picture:
- one building only, all of it inside the frame with empty space on every side (nothing touches or comes near the edges)
- plain flat solid bright green (#00FF00) background, no gradient, no ground around it, no cast shadow outside the foundation, no smoke, no glow spilling onto the background
- no text, no letters, no people, no logos, no interface
- square image, 1254x1254
```

## Mage Tower, final (-> mage_tower_v1.png)
Attached: 1) drafts/mage_tower_draft_a.png
Chat: https://chatgpt.com/c/6b33cae6-c2e4-83ec-94b2-ac3c6d990f08
```
Create an image: the same picture as image 1, zoomed out. Keep this Mage Tower exactly as it is: same design, same camera angle, same painting style, same light and colours. Only make the whole building (tower, crystals and stone plate together) smaller in the picture, about 85 percent of its current size, so there is clearly empty background above the big crystal and on every side. Plain flat solid bright green (#00FF00) background, no glow on the background, no text. Square image, 1254x1254.
```

## Archery Range (-> archery_range_v1.png)
Attached: 1) engine_generator_v1.png (the anchor); 2) layout guide: plain grey diamond plate 1040 px wide on #FF00FF, 0.695 times as tall as wide, right edge light, left edge dark (drawn by code); 3) art/originals/rig/rig_rooms_set1.png cropped to x,y,w,h = [514, 757, 336, 218], enlarged x3
Chat: https://chatgpt.com/c/6b33c9d6-8658-83ec-bcd3-de00b3416608
```
Create an image. I'm designing the town of my own mobile strategy game, one building per picture. The world is fantasy with heavy industrial technology: riveted steel, pipes and machines mixed with stonework and brass, not a plain medieval village. Each building will later become a 3D model. This one is the ARCHERY RANGE (trains ranged troops).

The attached pictures:
- Image 1 is the approved main building of the same town. Match it EXACTLY in art style, camera angle, light, materials and colours, as if the same artist painted both on the same day. Do not copy its design: no round reactor tower, no generators.
- Image 2 is a layout guide: the exact camera angle and the ground plate. The new building stands on that same diamond plate, same position and size, same corner angles (corners pointing front, back, left and right). Don't draw the grid lines.
- Image 3 is the room this building replaces: a shooting range with three round targets in red, white and blue, racks of longbows, arrow barrels and wooden chests. The new building must clearly feel like the same place, turned into a building in a town.

The building (its silhouette must be easy to tell apart from the other buildings at phone size):
- an open shooting yard of packed earth and short grass takes the front half of the plate, with three big round targets in red, white and blue on steel stands in a row along the right front side
- at the back a long open-fronted shelter of timber and steel with a sloped dark green metal roof; under it racks of longbows and barrels full of arrows
- at the back left corner a tall square lookout tower of timber beams and yellow steel, with one giant mechanical crossbow (ballista) of steel and brass on top, pointing to the right: this is the silhouette
- low yellow railings between the shooting stands
- accent colour: forest green banners with a gold bow emblem

Shared by all buildings of the town: warm grey cut stone, dark blue-grey riveted steel, worn yellow painted beams, brass trim, slate blue metal roofs unless another colour is named above, a low neat foundation of stone blocks with a steel edge that follows the diamond plate. It is a smaller building than image 1, so doors, railings and stone blocks look about one and a half times bigger in the picture than in image 1.

Style and light:
- the same soft painted mobile game look as image 1: smooth hand-painted surfaces, crisp bevelled edges, light wear only, rich but calm colours, no black outlines
- soft daylight with the key light from the LOWER RIGHT, on the camera's side: every wall facing right-front is lit and warm, every wall facing left-front is in a soft cool shade, never near black
- chunky, slightly stylised proportions, every part clearly separated and readable
- camera: high isometric view, 44 degrees from above, no perspective, vertical lines stay vertical

Picture:
- one building only, all of it inside the frame with empty space on every side (nothing touches or comes near the edges)
- plain flat solid magenta (#FF00FF) background, no gradient, no ground around it, no cast shadow outside the foundation, no smoke, no glow spilling onto the background
- no text, no letters, no people, no logos, no interface
- square image, 1254x1254
```

## Warehouse (-> warehouse_v1.png)
Attached: 1) engine_generator_v1.png (the anchor); 2) layout guide: plain grey diamond plate 1040 px wide on #FF00FF, 0.695 times as tall as wide, right edge light, left edge dark (drawn by code); 3) art/originals/rig/rig_rooms_set1.png cropped to x,y,w,h = [92, 1008, 336, 218], enlarged x3
Chat: https://chatgpt.com/c/6b33ca38-b590-83ec-81b6-8d108f5b6529
```
Create an image. I'm designing the town of my own mobile strategy game, one building per picture. The world is fantasy with heavy industrial technology: riveted steel, pipes and machines mixed with stonework and brass, not a plain medieval village. Each building will later become a 3D model. This one is the WAREHOUSE (stores and protects resources).

The attached pictures:
- Image 1 is the approved main building of the same town. Match it EXACTLY in art style, camera angle, light, materials and colours, as if the same artist painted both on the same day. Do not copy its design: no round reactor tower, no generators.
- Image 2 is a layout guide: the exact camera angle and the ground plate. The new building stands on that same diamond plate, same position and size, same corner angles (corners pointing front, back, left and right). Don't draw the grid lines.
- Image 3 is the room this building replaces: a store room with tall shelves full of crates, wooden boxes, red and yellow barrels and a yellow forklift. The new building must clearly feel like the same place, turned into a building in a town.

The building (its silhouette must be easy to tell apart from the other buildings at phone size):
- one big, broad, boxy storage hall of corrugated blue-grey steel on a stone base, with a zigzag (saw-tooth) roof of three ridges with skylights: this is the silhouette
- on the right front side two large roller doors with black and yellow hazard stripes; one is half open and shows shelves full of crates with warm light
- a yellow overhead crane beam sticks out above the doors with a crate hanging on its hook
- on the left front side a loading platform with stacked wooden crates, three red barrels, one yellow barrel and olive green containers
- a small yellow forklift in front of the open door
- accent colour: rust orange doors and safety yellow

Shared by all buildings of the town: warm grey cut stone, dark blue-grey riveted steel, worn yellow painted beams, brass trim, slate blue metal roofs unless another colour is named above, a low neat foundation of stone blocks with a steel edge that follows the diamond plate. It is a smaller building than image 1, so doors, railings and stone blocks look about one and a half times bigger in the picture than in image 1.

Style and light:
- the same soft painted mobile game look as image 1: smooth hand-painted surfaces, crisp bevelled edges, light wear only, rich but calm colours, no black outlines
- soft daylight with the key light from the LOWER RIGHT, on the camera's side: every wall facing right-front is lit and warm, every wall facing left-front is in a soft cool shade, never near black
- chunky, slightly stylised proportions, every part clearly separated and readable
- camera: high isometric view, 44 degrees from above, no perspective, vertical lines stay vertical

Picture:
- one building only, all of it inside the frame with empty space on every side (nothing touches or comes near the edges)
- plain flat solid magenta (#FF00FF) background, no gradient, no ground around it, no cast shadow outside the foundation, no smoke, no glow spilling onto the background
- no text, no letters, no people, no logos, no interface
- square image, 1254x1254
```

## Farm (-> farm_v1.png)
Attached: 1) engine_generator_v1.png (the anchor); 2) layout guide: plain grey diamond plate 1040 px wide on #FF00FF, 0.695 times as tall as wide, right edge light, left edge dark (drawn by code); 3) art/originals/rig/rig_rooms_set2.png cropped to x,y,w,h = [92, 262, 336, 218], enlarged x3
Chat: https://chatgpt.com/c/6b33caa1-532c-83ec-b267-ee9037fe604a
```
Create an image. I'm designing the town of my own mobile strategy game, one building per picture. The world is fantasy with heavy industrial technology: riveted steel, pipes and machines mixed with stonework and brass, not a plain medieval village. Each building will later become a 3D model. This one is the FARM (makes food).

The attached pictures:
- Image 1 is the approved main building of the same town. Match it EXACTLY in art style, camera angle, light, materials and colours, as if the same artist painted both on the same day. Do not copy its design: no round reactor tower, no generators.
- Image 2 is a layout guide: the exact camera angle and the ground plate. The new building stands on that same diamond plate, same position and size, same corner angles (corners pointing front, back, left and right). Don't draw the grid lines.
- Image 3 is the room this building replaces: an indoor farm: steel racks full of bright green leafy plants under warm grow lights, water pipes and a steel tank. The new building must clearly feel like the same place, turned into a building in a town.

The building (its silhouette must be easy to tell apart from the other buildings at phone size):
- the plate is a farm plot of dark rich earth with a low stone and steel edge
- at the back a long greenhouse with a rounded glass roof in a steel and brass frame; inside three-storey racks of bright green plants under warm yellow grow lights: this glowing glass roof is the silhouette
- in front neat rows of crops: leafy greens, golden wheat and orange pumpkins, in raised steel-edged beds, with thin water pipes and small sprinklers
- at the back right corner a round steel water tank on yellow legs with a brass cap
- a small yellow harvest machine with a wooden trailer full of vegetables at the front
- accent colour: fresh green and warm yellow light

Shared by all buildings of the town: warm grey cut stone, dark blue-grey riveted steel, worn yellow painted beams, brass trim, slate blue metal roofs unless another colour is named above, a low neat foundation of stone blocks with a steel edge that follows the diamond plate. It is a smaller building than image 1, so doors, railings and stone blocks look about one and a half times bigger in the picture than in image 1.

Style and light:
- the same soft painted mobile game look as image 1: smooth hand-painted surfaces, crisp bevelled edges, light wear only, rich but calm colours, no black outlines
- soft daylight with the key light from the LOWER RIGHT, on the camera's side: every wall facing right-front is lit and warm, every wall facing left-front is in a soft cool shade, never near black
- chunky, slightly stylised proportions, every part clearly separated and readable
- camera: high isometric view, 44 degrees from above, no perspective, vertical lines stay vertical

Picture:
- one building only, all of it inside the frame with empty space on every side (nothing touches or comes near the edges)
- plain flat solid magenta (#FF00FF) background, no gradient, no ground around it, no cast shadow outside the foundation, no smoke, no glow spilling onto the background
- no text, no letters, no people, no logos, no interface
- square image, 1254x1254
```

## Sawmill (-> sawmill_v1.png)
Attached: 1) engine_generator_v1.png (the anchor); 2) layout guide: plain grey diamond plate 1040 px wide on #FF00FF, 0.695 times as tall as wide, right edge light, left edge dark (drawn by code); 3) art/originals/rig/rig_rooms_set2.png cropped to x,y,w,h = [514, 262, 336, 218], enlarged x3
Chat: https://chatgpt.com/c/6b33ca0d-bf1c-83ec-802c-cdcc42f1e6a5
```
Create an image. I'm designing the town of my own mobile strategy game, one building per picture. The world is fantasy with heavy industrial technology: riveted steel, pipes and machines mixed with stonework and brass, not a plain medieval village. Each building will later become a 3D model. This one is the SAWMILL (makes wood).

The attached pictures:
- Image 1 is the approved main building of the same town. Match it EXACTLY in art style, camera angle, light, materials and colours, as if the same artist painted both on the same day. Do not copy its design: no round reactor tower, no generators.
- Image 2 is a layout guide: the exact camera angle and the ground plate. The new building stands on that same diamond plate, same position and size, same corner angles (corners pointing front, back, left and right). Don't draw the grid lines.
- Image 3 is the room this building replaces: a timber workshop with a big round saw blade on a steel table, stacks of logs, planks and hand tools on the wall. The new building must clearly feel like the same place, turned into a building in a town.

The building (its silhouette must be easy to tell apart from the other buildings at phone size):
- the plate is a lumber yard of packed earth and sawdust with a low stone and steel edge
- at the back an open-sided timber hall with thick brown beams, steel brackets and a steep warm red-brown metal roof with a steel chimney
- in front of the hall one gigantic round steel saw blade standing upright in a yellow machine frame, cutting a huge log on a steel conveyor: the giant saw blade is the silhouette, taller than a door
- on the left front side a big pyramid of round logs held by steel posts, on the right front side neat stacks of fresh light planks
- a yellow log grabber crane arm at the back left corner
- accent colour: warm brown timber and light fresh wood

Shared by all buildings of the town: warm grey cut stone, dark blue-grey riveted steel, worn yellow painted beams, brass trim, slate blue metal roofs unless another colour is named above, a low neat foundation of stone blocks with a steel edge that follows the diamond plate. It is a smaller building than image 1, so doors, railings and stone blocks look about one and a half times bigger in the picture than in image 1.

Style and light:
- the same soft painted mobile game look as image 1: smooth hand-painted surfaces, crisp bevelled edges, light wear only, rich but calm colours, no black outlines
- soft daylight with the key light from the LOWER RIGHT, on the camera's side: every wall facing right-front is lit and warm, every wall facing left-front is in a soft cool shade, never near black
- chunky, slightly stylised proportions, every part clearly separated and readable
- camera: high isometric view, 44 degrees from above, no perspective, vertical lines stay vertical

Picture:
- one building only, all of it inside the frame with empty space on every side (nothing touches or comes near the edges)
- plain flat solid magenta (#FF00FF) background, no gradient, no ground around it, no cast shadow outside the foundation, no smoke, no glow spilling onto the background
- no text, no letters, no people, no logos, no interface
- square image, 1254x1254
```

## Quarry (-> quarry_v1.png)
Attached: 1) engine_generator_v1.png (the anchor); 2) layout guide: plain grey diamond plate 1040 px wide on #FF00FF, 0.695 times as tall as wide, right edge light, left edge dark (drawn by code); 3) art/originals/rig/rig_rooms_set2.png cropped to x,y,w,h = [92, 506, 336, 218], enlarged x3
Chat: https://chatgpt.com/c/6b33ca47-640c-83ec-a8bc-785dac385b50
```
Create an image. I'm designing the town of my own mobile strategy game, one building per picture. The world is fantasy with heavy industrial technology: riveted steel, pipes and machines mixed with stonework and brass, not a plain medieval village. Each building will later become a 3D model. This one is the QUARRY (makes stone).

The attached pictures:
- Image 1 is the approved main building of the same town. Match it EXACTLY in art style, camera angle, light, materials and colours, as if the same artist painted both on the same day. Do not copy its design: no round reactor tower, no generators.
- Image 2 is a layout guide: the exact camera angle and the ground plate. The new building stands on that same diamond plate, same position and size, same corner angles (corners pointing front, back, left and right). Don't draw the grid lines.
- Image 3 is the room this building replaces: a stone crusher room: a yellow hopper filled with rocks, a long conveyor belt, heaps of grey stone and a yellow mine cart on rails. The new building must clearly feel like the same place, turned into a building in a town.

The building (its silhouette must be easy to tell apart from the other buildings at phone size):
- the plate is a stone pit: at the back left stepped grey rock terraces cut straight like giant stairs, going down toward the front, with a low stone and steel edge around the plate
- on the right a tall yellow crusher machine with a wide funnel full of rocks on steel legs, and a long conveyor belt climbing diagonally up to it from the pit: this is the silhouette
- neat stacks of cut light grey stone blocks at the front right
- a yellow mine cart full of rocks on a short piece of rail at the front left
- a small steel control hut with a slate blue roof and a cyan screen, a big steel drill resting against the rock
- accent colour: light grey stone and safety yellow

Shared by all buildings of the town: warm grey cut stone, dark blue-grey riveted steel, worn yellow painted beams, brass trim, slate blue metal roofs unless another colour is named above, a low neat foundation of stone blocks with a steel edge that follows the diamond plate. It is a smaller building than image 1, so doors, railings and stone blocks look about one and a half times bigger in the picture than in image 1.

Style and light:
- the same soft painted mobile game look as image 1: smooth hand-painted surfaces, crisp bevelled edges, light wear only, rich but calm colours, no black outlines
- soft daylight with the key light from the LOWER RIGHT, on the camera's side: every wall facing right-front is lit and warm, every wall facing left-front is in a soft cool shade, never near black
- chunky, slightly stylised proportions, every part clearly separated and readable
- camera: high isometric view, 44 degrees from above, no perspective, vertical lines stay vertical

Picture:
- one building only, all of it inside the frame with empty space on every side (nothing touches or comes near the edges)
- plain flat solid magenta (#FF00FF) background, no gradient, no ground around it, no cast shadow outside the foundation, no smoke, no glow spilling onto the background
- no text, no letters, no people, no logos, no interface
- square image, 1254x1254
```

## Gold Mine (-> gold_mine_v1.png)
Attached: 1) engine_generator_v1.png (the anchor); 2) layout guide: plain grey diamond plate 1040 px wide on #FF00FF, 0.695 times as tall as wide, right edge light, left edge dark (drawn by code); 3) art/originals/rig/rig_rooms_set2.png cropped to x,y,w,h = [514, 506, 336, 218], enlarged x3
Chat: https://chatgpt.com/c/6b33ca6f-18cc-83ec-be36-5cdafec40590
```
Create an image. I'm designing the town of my own mobile strategy game, one building per picture. The world is fantasy with heavy industrial technology: riveted steel, pipes and machines mixed with stonework and brass, not a plain medieval village. Each building will later become a 3D model. This one is the GOLD MINE (makes gold).

The attached pictures:
- Image 1 is the approved main building of the same town. Match it EXACTLY in art style, camera angle, light, materials and colours, as if the same artist painted both on the same day. Do not copy its design: no round reactor tower, no generators.
- Image 2 is a layout guide: the exact camera angle and the ground plate. The new building stands on that same diamond plate, same position and size, same corner angles (corners pointing front, back, left and right). Don't draw the grid lines.
- Image 3 is the room this building replaces: a gold refinery: a furnace pouring glowing liquid gold, thick copper pipes, stacks of gold bars and a giant round-wheel vault door. The new building must clearly feel like the same place, turned into a building in a town.

The building (its silhouette must be easy to tell apart from the other buildings at phone size):
- at the back a big dark rock hill with thick shining gold veins; in it a mine entrance framed with steel beams and warm light inside
- above the entrance a tall yellow steel lift tower (mine headframe) with two big spoked wheels at the top and cables going down: this is the silhouette
- on the right front side a round brick and brass smelting furnace pouring a stream of glowing liquid gold into a steel ladle, with bent copper pipes and a short chimney
- on the left front side a small vault building of thick steel with a round vault door with a spoked wheel, and stacks of gold bars in front of it
- a mine cart full of gold ore on rails coming out of the mine to the front corner
- the plate is packed earth and stone with a low stone and steel edge
- accent colour: gold and warm orange glow on dark rock

Shared by all buildings of the town: warm grey cut stone, dark blue-grey riveted steel, worn yellow painted beams, brass trim, slate blue metal roofs unless another colour is named above, a low neat foundation of stone blocks with a steel edge that follows the diamond plate. It is a smaller building than image 1, so doors, railings and stone blocks look about one and a half times bigger in the picture than in image 1.

Style and light:
- the same soft painted mobile game look as image 1: smooth hand-painted surfaces, crisp bevelled edges, light wear only, rich but calm colours, no black outlines
- soft daylight with the key light from the LOWER RIGHT, on the camera's side: every wall facing right-front is lit and warm, every wall facing left-front is in a soft cool shade, never near black
- chunky, slightly stylised proportions, every part clearly separated and readable
- camera: high isometric view, 44 degrees from above, no perspective, vertical lines stay vertical

Picture:
- one building only, all of it inside the frame with empty space on every side (nothing touches or comes near the edges)
- plain flat solid magenta (#FF00FF) background, no gradient, no ground around it, no cast shadow outside the foundation, no smoke, no glow spilling onto the background
- no text, no letters, no people, no logos, no interface
- square image, 1254x1254
```

## Wall: gatehouse (-> gatehouse_v1.png)
Attached: 1) engine_generator_v1.png (the anchor); 2) layout guide: plain grey diamond plate 1040 px wide on #FF00FF, 0.695 times as tall as wide, right edge light, left edge dark (drawn by code); 3) art/originals/rig/rig_rooms_set1.png cropped to x,y,w,h = [514, 1008, 336, 218], enlarged x3
Chat: https://chatgpt.com/c/6b33cad6-66ac-83ec-9dff-cc967539ff30
```
Create an image. I'm designing the town of my own mobile strategy game, one building per picture. The world is fantasy with heavy industrial technology: riveted steel, pipes and machines mixed with stonework and brass, not a plain medieval village. Each building will later become a 3D model. This one is the GATEHOUSE of the town wall.

The attached pictures:
- Image 1 is the approved main building of the same town. Match it EXACTLY in art style, camera angle, light, materials and colours, as if the same artist painted both on the same day. Do not copy its design: no round reactor tower, no generators.
- Image 2 is a layout guide: the exact camera angle and the ground plate. The new building stands on that same diamond plate, same position and size, same corner angles (corners pointing front, back, left and right). Don't draw the grid lines.
- Image 3 is the room this building replaces: the defence control room: a blueprint of a gun turret, dark round shields with a gold emblem, screens and rows of helmets. The new building must clearly feel like the same place, turned into a building in a town.

The building (its silhouette must be easy to tell apart from the other buildings at phone size):
- a strong gatehouse that stands on the FRONT corner of a diamond shaped town wall, so the big gate faces straight toward the viewer (toward the bottom of the picture)
- two thick square towers of warm grey stone with dark steel armour plates and yellow corner beams, joined above the gate by a bridge with steel battlements
- between them one huge arched double gate of riveted dark steel with brass trim, closed, with a glowing cyan lock wheel in the middle
- on top of each tower a twin-barrelled steel and brass gun turret: this is the silhouette
- a big navy shield with a gold emblem above the gate, two narrow navy banners
- on the left back side and on the right back side a very short stub of the town wall sticks out, following the two back edges of the plate direction (one to the upper left, one to the upper right), cut off cleanly
- a stone floor on the plate in front of the gate

Shared by all buildings of the town: warm grey cut stone, dark blue-grey riveted steel, worn yellow painted beams, brass trim, slate blue metal roofs unless another colour is named above, a low neat foundation of stone blocks with a steel edge that follows the diamond plate. It is a smaller building than image 1, so doors, railings and stone blocks look about one and a half times bigger in the picture than in image 1.

Style and light:
- the same soft painted mobile game look as image 1: smooth hand-painted surfaces, crisp bevelled edges, light wear only, rich but calm colours, no black outlines
- soft daylight with the key light from the LOWER RIGHT, on the camera's side: every wall facing right-front is lit and warm, every wall facing left-front is in a soft cool shade, never near black
- chunky, slightly stylised proportions, every part clearly separated and readable
- camera: high isometric view, 44 degrees from above, no perspective, vertical lines stay vertical

Picture:
- one building only, all of it inside the frame with empty space on every side (nothing touches or comes near the edges)
- plain flat solid magenta (#FF00FF) background, no gradient, no ground around it, no cast shadow outside the foundation, no smoke, no glow spilling onto the background
- no text, no letters, no people, no logos, no interface
- square image, 1254x1254
```

## Wall: corner tower (-> corner_tower_v1.png)
Attached: 1) engine_generator_v1.png (the anchor); 2) layout guide: plain grey diamond plate 1040 px wide on #FF00FF, 0.695 times as tall as wide, right edge light, left edge dark (drawn by code); 3) art/originals/rig/rig_rooms_set1.png cropped to x,y,w,h = [514, 1008, 336, 218], enlarged x3
Chat: https://chatgpt.com/c/6b33ca9a-5798-83ec-aa27-c03b52d7597f
```
Create an image. I'm designing the town of my own mobile strategy game, one building per picture. The world is fantasy with heavy industrial technology: riveted steel, pipes and machines mixed with stonework and brass, not a plain medieval village. Each building will later become a 3D model. This one is the CORNER TOWER of the town wall.

The attached pictures:
- Image 1 is the approved main building of the same town. Match it EXACTLY in art style, camera angle, light, materials and colours, as if the same artist painted both on the same day. Do not copy its design: no round reactor tower, no generators.
- Image 2 is a layout guide: the exact camera angle and the ground plate. The new building stands on that same diamond plate, same position and size, same corner angles (corners pointing front, back, left and right). Don't draw the grid lines.
- Image 3 is the room this building replaces: the defence control room: a blueprint of a gun turret and dark shields with a gold emblem. The new building must clearly feel like the same place, turned into a building in a town.

The building (its silhouette must be easy to tell apart from the other buildings at phone size):
- one single compact square tower of warm grey stone with dark steel armour plates and yellow steel corner beams, a little wider at the top
- on top a flat platform with steel battlements and one steel and brass gun turret with a single barrel pointing to the front
- narrow cyan-lit slit windows, one small navy shield with a gold emblem on each visible side
- the footprint of the tower is a square like the plate, but the tower fills only the middle half of the plate, and here there is NO foundation plate and no floor around it: just the tower with a slightly wider stone foot
- no walls attached

Shared by all buildings of the town: warm grey cut stone, dark blue-grey riveted steel, worn yellow painted beams, brass trim, slate blue metal roofs unless another colour is named above, a low neat foundation of stone blocks with a steel edge that follows the diamond plate. It is a smaller building than image 1, so doors, railings and stone blocks look about one and a half times bigger in the picture than in image 1.

Style and light:
- the same soft painted mobile game look as image 1: smooth hand-painted surfaces, crisp bevelled edges, light wear only, rich but calm colours, no black outlines
- soft daylight with the key light from the LOWER RIGHT, on the camera's side: every wall facing right-front is lit and warm, every wall facing left-front is in a soft cool shade, never near black
- chunky, slightly stylised proportions, every part clearly separated and readable
- camera: high isometric view, 44 degrees from above, no perspective, vertical lines stay vertical

Picture:
- one building only, all of it inside the frame with empty space on every side (nothing touches or comes near the edges)
- plain flat solid magenta (#FF00FF) background, no gradient, no ground around it, no cast shadow outside the foundation, no smoke, no glow spilling onto the background
- no text, no letters, no people, no logos, no interface
- square image, 1254x1254
```

## Wall: straight piece, right (-> wall_right_v1.png)
Attached: 1) corner_tower_v1.png; 2) wall guide: a plain grey block running lower left to upper right (drawn by code)
Chat: https://chatgpt.com/c/6b33cb0d-db70-83ec-a4b1-e6f6df23e2fa
```
Create an image: one straight piece of the TOWN WALL for my own mobile strategy game. It is a building block: the same piece is repeated end to end to make a long wall, so it must be perfectly straight and even.

The attached pictures:
- Image 1 is the approved corner tower of the same wall. Match it EXACTLY: the same warm grey cut stone, dark blue-grey riveted steel plates, yellow painted beams, stone battlements, painting style, colours and light.
- Image 2 is a layout guide: a plain block that shows the exact size, position, direction and camera angle of the wall piece. The wall fills exactly this block: it runs diagonally from the lower left to the upper right of the picture with exactly the same slope, the same length, thickness and height, and the same flat straight ends.

The wall piece:
- lower than the corner tower, about two thirds of its height, plain and strong
- a slightly wider stone foot, a wall face of large cut stone blocks, one horizontal band of dark riveted steel in the middle, a walkway on top with evenly spaced square stone battlements on both sides
- three identical flat steel ribs with a thin yellow stripe on the long side, evenly spaced: one in the middle and one near each end
- top edge, steel band and foot are perfectly straight parallel lines from one end to the other
- both ends are cut off clean and flat, no tower, no pillar, nothing sticking out at the ends
- no gate, no window, no gun, no banner, no shield

Light: soft daylight with the key light from the LOWER RIGHT, on the camera's side. The long side we see faces RIGHT-front, so it is clearly lit and warm; the short end on the left is in a soft cool shade.
Camera: high isometric view, 44 degrees from above, no perspective, vertical lines stay vertical.

Only the wall piece, all inside the frame with empty space on every side. Plain flat solid magenta (#FF00FF) background, no ground, no floor plate, no cast shadow, no text, no people. Soft hand-painted mobile game look, crisp bevelled edges, no black outlines. Square image, 1254x1254.
```

## Wall: straight piece, left (-> wall_left_v1.png)
Attached: 1) corner_tower_v1.png; 2) the same wall guide mirrored
Chat: https://chatgpt.com/c/6b33cb35-edf4-83ec-8663-6ffcfe2daeae
```
Create an image: one straight piece of the TOWN WALL for my own mobile strategy game. It is a building block: the same piece is repeated end to end to make a long wall, so it must be perfectly straight and even.

The attached pictures:
- Image 1 is the approved corner tower of the same wall. Match it EXACTLY: the same warm grey cut stone, dark blue-grey riveted steel plates, yellow painted beams, stone battlements, painting style, colours and light.
- Image 2 is a layout guide: a plain block that shows the exact size, position, direction and camera angle of the wall piece. The wall fills exactly this block: it runs diagonally from the upper left to the lower right of the picture with exactly the same slope, the same length, thickness and height, and the same flat straight ends.

The wall piece:
- lower than the corner tower, about two thirds of its height, plain and strong
- a slightly wider stone foot, a wall face of large cut stone blocks, one horizontal band of dark riveted steel in the middle, a walkway on top with evenly spaced square stone battlements on both sides
- three identical flat steel ribs with a thin yellow stripe on the long side, evenly spaced: one in the middle and one near each end
- top edge, steel band and foot are perfectly straight parallel lines from one end to the other
- both ends are cut off clean and flat, no tower, no pillar, nothing sticking out at the ends
- no gate, no window, no gun, no banner, no shield

Light: soft daylight with the key light from the LOWER RIGHT, on the camera's side. The long side we see faces LEFT-front, so it is in a soft cool shade (never near black); the short end on the right and the top are lit and warm.
Camera: high isometric view, 44 degrees from above, no perspective, vertical lines stay vertical.

Only the wall piece, all inside the frame with empty space on every side. Plain flat solid magenta (#FF00FF) background, no ground, no floor plate, no cast shadow, no text, no people. Soft hand-painted mobile game look, crisp bevelled edges, no black outlines. Square image, 1254x1254.
```

## Ground: grass (-> ground_grass_v1.png)
Attached: 1) engine_generator_v1.png (the anchor)
Chat: https://chatgpt.com/c/6b33ca79-c554-83ec-9935-7e90e3e70186
```
Create an image: a seamless ground texture for my mobile strategy game, seen from STRAIGHT ABOVE (top-down, flat, no perspective, no horizon). Image 1 is a building of the game: match its soft painted look and calm colours. The texture is short, soft meadow grass, like a neat lawn painted by hand: calm mid green with a little olive and warm yellow-green, very gentle large patches of slightly lighter and slightly darker grass, tiny short brush strokes, a few very small clover spots. Low contrast, even brightness everywhere, no strong shapes, no flowers, no stones, no paths, no shadows, no buildings, no objects, no text. The texture fills the whole square picture from edge to edge and tiles seamlessly. Square image, 1254x1254.
```

## Ground: street paving (-> ground_paving_v1.png)
Attached: 1) engine_generator_v1.png (the anchor)
Chat: https://chatgpt.com/c/6b33caa0-164c-83ec-99e6-ea1feb5cca36
```
Create an image: a seamless pavement texture for the streets of my mobile strategy game, seen from STRAIGHT ABOVE (top-down, flat, no perspective). Image 1 is the main building of the town: use the same warm grey cut stone and the same soft painted look as its foundation and steps. The texture is street paving of large, neat, slightly worn rectangular warm grey stone slabs in a straight, regular pattern (all joints exactly horizontal or vertical), about 8 slabs across the picture, thin soft joints, light edge wear, here and there a slab replaced by a dark blue-grey riveted steel plate or a small steel grate. Low contrast, even brightness everywhere, no shadows, no objects, no text. It fills the whole square picture from edge to edge and tiles seamlessly. Square image, 1254x1254.
```

## Scenery props sheet (-> props_v1.png)
Attached: 1) engine_generator_v1.png (the anchor)
Chat: https://chatgpt.com/c/6b33caca-3bdc-83ec-9194-2ebb7cf95ffa
```
Create an image: a set of small scenery props for the town of my mobile strategy game. Image 1 is the main building of the town: match its art style, camera angle (high isometric view, 44 degrees from above, no perspective) and light EXACTLY (soft daylight from the LOWER RIGHT, on the camera's side; left sides in soft cool shade).

Twelve separate props in a neat grid of 4 columns and 3 rows, each one centred in its own cell with a lot of empty background around it, nothing touching:
Row 1: a tall pine tree; a round leafy tree; a second, smaller leafy tree with a slightly different shape; a low green bush.
Row 2: a group of three grey boulders with a little grass; a street lamp with a steel post, yellow band and a glowing cyan lamp; a stack of three wooden crates; two steel barrels, one red and one yellow.
Row 3: a small stone and steel fountain with cyan water, square base; a short piece of thick steel pipe with a valve wheel coming out of the ground; a wooden signpost with blank arrows; a small patch of tall grass with a few white and yellow flowers.

Soft hand-painted mobile game look, crisp edges, no black outlines, no cast shadows on the ground. Plain flat solid magenta (#FF00FF) background, no lines between the cells, no text, no people. Square image, 1254x1254.
```

# Version 2 (30 Dec 2026) - Harley liked v1 and asked for the suggested changes

What changed: own roof colour for Academy (turquoise), Warehouse (orange) and Command Center (ivory white); no red cross on the Infirmary (green heart with a pulse line); Academy, Warehouse, Infirmary, Sawmill, Gold Mine, corner tower and left wall piece redrawn at the map's 44 degrees; new empty-plot picture. Everything else is still the v1 picture.
Edge steepness, v1 -> v2 (target 0.695): Academy 0.61 -> 0.73, Warehouse 0.56 -> 0.72, Infirmary 0.60 -> 0.71, Sawmill 0.56 -> 0.71, Gold Mine 0.59 -> 0.73, corner tower 0.56 -> 0.71, left wall piece about 0.51 -> 0.694.
For an edit of an existing picture a guide diamond of 0.66-0.68 gave 0.71-0.73; the Warehouse needed a second pass with 0.72.
compose.py uses the newest file of every part (NAME_v2, else NAME_v1) and no longer changes heights unless a picture is more than 6% off (only Archery Range and Quarry, still v1). compose_v1.py + hud_overlay_v1.png rebuild v1.

## Academy v2: turquoise roofs, 44 degrees (-> academy_v2.png)
Attached: 1) academy_v1.png; 2) layout guide: plain grey diamond plate, 0.66 times as tall as wide, right edge light, left edge dark (drawn by code)
Chat: https://chatgpt.com/c/6b33d7b0-9114-83ec-83c6-6fe94059307e
```
Create an image: redraw the building of image 1 (the Academy of my own mobile strategy game's town) from a SLIGHTLY higher camera, with the changes listed below.

Image 2 is the ground plate with the exact camera angle I need: look at how tall the diamond is compared to its width. In image 1 the diamond is too flat, because the camera is a little too low. In the new picture the foundation must be exactly the diamond of image 2, same corner angles, same position and size, so the camera looks down at about 44 degrees from above. Don't draw the grid lines.

Everything else stays the design and painting style of image 1, so it is clearly the same building: the light stone two storey house with steel corner frames and tall arched cyan windows, the big open observatory dome with the thick brass telescope pointing up to the right, the blueprint panel with the walking machine, the small terrace with the yellow robot arm, the two glass tubes with glowing cyan liquid, the brass double door with steps at the front corner, the stone foundation, all yellow and brass trim.

Changes:
- all roof surfaces that are dark navy blue in image 1 (the main roof, the porch roof, the terrace roof and the plates of the observatory dome) become a rich, clearly visible TURQUOISE GREEN, like glazed teal tiles or clean painted copper: much greener and brighter than navy, so the building is recognised by its turquoise roof from far away
- nothing else changes colour

Light: soft daylight with the key light from the LOWER RIGHT, on the camera's side. Every surface that faces right-front is clearly lit and warm, every surface that faces left-front is in a soft cool shade (not black). Isometric, no perspective, vertical lines stay vertical.

One building only, all inside the frame with empty space on every side. Plain flat solid magenta (#FF00FF) background, no ground around it, no shadow outside the foundation, no smoke, no text, no people. Square image, 1254x1254.
```

## Warehouse v2, first try: orange roof (-> drafts/warehouse_draft_v2_too_flat.png; colour right, camera still too low)
Attached: 1) warehouse_v1.png; 2) layout guide: plain grey diamond plate, 0.68 times as tall as wide, right edge light, left edge dark (drawn by code)
Chat: https://chatgpt.com/c/6b33d82c-520c-83ec-9463-cc65b38f354a
```
Create an image: redraw the building of image 1 (the Warehouse of my own mobile strategy game's town) from a SLIGHTLY higher camera, with the changes listed below.

Image 2 is the ground plate with the exact camera angle I need: look at how tall the diamond is compared to its width. In image 1 the diamond is too flat, because the camera is a little too low. In the new picture the foundation must be exactly the diamond of image 2, same corner angles, same position and size, so the camera looks down at about 44 degrees from above. Don't draw the grid lines.

Everything else stays the design and painting style of image 1, so it is clearly the same building: the boxy hall with the zigzag roof of three ridges and skylights, the two roller doors with black and yellow hazard stripes (one half open with shelves of crates inside), the yellow overhead crane beam with a hanging crate, the loading platform with crates, green containers and red and yellow barrels, the yellow forklift, the stone foundation.

Changes:
- the three zigzag roof ridges, dark navy blue in image 1, become a strong warm ORANGE (painted metal sheets, like a bright orange shipping container), clearly orange and not red or brown, so the building is recognised by its orange roof from far away
- the steel walls become a neutral grey instead of navy blue
- nothing else changes colour

Light: soft daylight with the key light from the LOWER RIGHT, on the camera's side. Every surface that faces right-front is clearly lit and warm, every surface that faces left-front is in a soft cool shade (not black). Isometric, no perspective, vertical lines stay vertical.

One building only, all inside the frame with empty space on every side. Plain flat solid magenta (#FF00FF) background, no ground around it, no shadow outside the foundation, no smoke, no text, no people. Square image, 1254x1254.
```

## Warehouse v2, final: 44 degrees (-> warehouse_v2.png)
Attached: 1) drafts/warehouse_draft_v2_too_flat.png; 2) layout guide: plain grey diamond plate, 0.72 times as tall as wide, right edge light, left edge dark (drawn by code)
Chat: https://chatgpt.com/c/6b33d8b5-a6f4-83ec-8015-dcee75d51acd
```
Create an image: redraw the building of image 1 (the Warehouse of my own mobile strategy game's town) from a SLIGHTLY higher camera.

Image 2 is the ground plate with the exact camera angle I need: look at how tall the diamond is compared to its width. In image 1 the diamond is too flat, because the camera is a little too low. In the new picture the foundation must be exactly the diamond of image 2, same corner angles, same position and size, so the camera looks down at about 44 degrees from above. Don't draw the grid lines.

Everything else stays the design and painting style of image 1, so it is clearly the same building: the boxy grey steel hall with the zigzag ORANGE roof of three ridges and skylights, the two roller doors with black and yellow hazard stripes (one half open with shelves of crates inside), the yellow overhead crane beam with a hanging crate, the loading platform with crates, green containers and red and yellow barrels, the yellow forklift, the stone foundation, all colours.

Light: soft daylight with the key light from the LOWER RIGHT, on the camera's side. Every surface that faces right-front is clearly lit and warm, every surface that faces left-front is in a soft cool shade (not black). Isometric, no perspective, vertical lines stay vertical.

One building only, all inside the frame with empty space on every side. Plain flat solid magenta (#FF00FF) background, no ground around it, no shadow outside the foundation, no smoke, no text, no people. Square image, 1254x1254.
```

## Command Center v2: ivory white armour (-> command_center_v2.png)
Attached: 1) command_center_v1.png
Chat: https://chatgpt.com/c/6b33d7b2-d66c-83ec-b59f-629425f0a252
```
Create an image: the same picture as image 1 (the Command Center of my own mobile strategy game's town), with ONE change of colour. Keep everything else exactly as it is: same design, same camera angle, same position and size in the picture, same painting style, same light, same details.

The change: all armour plates and roof plates of the round bunker, dark navy blue in image 1, become clean IVORY WHITE painted steel (warm white with soft grey-blue shading, light wear on the edges, never pure white), so the building is recognised by its bright white armour from far away.

The stone base, the radar dish, the antenna mast with the red beacon, the glowing blue map screen, the cyan windows, the yellow and brass trim, the door, the steps and the two navy banners with the gold wing emblem stay as they are.

Light: soft daylight with the key light from the LOWER RIGHT, on the camera's side. Every surface that faces right-front is clearly lit and warm, every surface that faces left-front is in a soft cool shade (not black). Isometric, no perspective, vertical lines stay vertical.

One building only, all inside the frame with empty space on every side. Plain flat solid magenta (#FF00FF) background, no ground around it, no shadow outside the foundation, no smoke, no text, no people. Square image, 1254x1254.
```

## Command Center, crimson alternative, not used (-> drafts/command_center_draft_v2_crimson.png)
Attached: 1) command_center_v1.png
Chat: https://chatgpt.com/c/6b33d833-4f64-83ec-8944-5af441599965
```
Create an image: the same picture as image 1 (the Command Center of my own mobile strategy game's town), with ONE change of colour. Keep everything else exactly as it is: same design, same camera angle, same position and size in the picture, same painting style, same light, same details.

The change: all armour plates and roof plates of the round bunker, dark navy blue in image 1, become a deep CRIMSON / wine red painted steel (cool dark red, clearly not brown or orange, light wear on the edges), so the building is recognised by its crimson armour from far away.

The stone base, the radar dish, the antenna mast with the red beacon, the glowing blue map screen, the cyan windows, the yellow and brass trim, the door, the steps and the two navy banners with the gold wing emblem stay as they are.

Light: soft daylight with the key light from the LOWER RIGHT, on the camera's side. Every surface that faces right-front is clearly lit and warm, every surface that faces left-front is in a soft cool shade (not black). Isometric, no perspective, vertical lines stay vertical.

One building only, all inside the frame with empty space on every side. Plain flat solid magenta (#FF00FF) background, no ground around it, no shadow outside the foundation, no smoke, no text, no people. Square image, 1254x1254.
```

## Infirmary v2: green heart instead of the red cross, 44 degrees (-> infirmary_v2.png)
Attached: 1) infirmary_v1.png; 2) layout guide: plain grey diamond plate, 0.67 times as tall as wide, right edge light, left edge dark (drawn by code)
Chat: https://chatgpt.com/c/6b33d7e0-402c-83ec-bd85-b988912b5af8
```
Create an image: redraw the building of image 1 (the Infirmary of my own mobile strategy game's town) from a SLIGHTLY higher camera, with the changes listed below.

Image 2 is the ground plate with the exact camera angle I need: look at how tall the diamond is compared to its width. In image 1 the diamond is too flat, because the camera is a little too low. In the new picture the foundation must be exactly the diamond of image 2, same corner angles, same position and size, so the camera looks down at about 44 degrees from above. Don't draw the grid lines.

Everything else stays the design and painting style of image 1, so it is clearly the same building: the cream white L-shaped building with rounded light blue metal roofs, the tall glass healing tank with glowing aqua fluid, the light blue and white striped awning with the hospital beds under it, the courtyard with the tracked ambulance and the stretcher, the gas bottles, the yellow trim, the stone foundation.

Changes:
- there must be NO CROSS of any kind anywhere in the picture, in no colour: not on the round roof sign, not on the ambulance, not on the medicine box
- the big round sign on the roof edge now shows one large, simple, glossy GREEN HEART with a white heartbeat pulse line running across it, on a cream white disc with the same yellow frame
- the ambulance and the medicine box carry the same small green heart instead
- the light blue roofs stay light blue, a little brighter

Light: soft daylight with the key light from the LOWER RIGHT, on the camera's side. Every surface that faces right-front is clearly lit and warm, every surface that faces left-front is in a soft cool shade (not black). Isometric, no perspective, vertical lines stay vertical.

One building only, all inside the frame with empty space on every side. Plain flat solid magenta (#FF00FF) background, no ground around it, no shadow outside the foundation, no smoke, no text, no people. Square image, 1254x1254.
```

## Sawmill v2: 44 degrees (-> sawmill_v2.png)
Attached: 1) sawmill_v1.png; 2) layout guide: plain grey diamond plate, 0.68 times as tall as wide, right edge light, left edge dark (drawn by code)
Chat: https://chatgpt.com/c/6b33d7dd-ffc0-83ec-93c9-d9131ea96498
```
Create an image: redraw the building of image 1 (the Sawmill of my own mobile strategy game's town) from a SLIGHTLY higher camera.

Image 2 is the ground plate with the exact camera angle I need: look at how tall the diamond is compared to its width. In image 1 the diamond is too flat, because the camera is a little too low. In the new picture the foundation must be exactly the diamond of image 2, same corner angles, same position and size, so the camera looks down at about 44 degrees from above. Don't draw the grid lines.

Everything else stays the design and painting style of image 1, so it is clearly the same building: the open timber hall with the red metal roof and steel chimney, the gigantic round saw blade in its yellow machine frame cutting a log on the steel conveyor, the pyramid of logs on the left, the stacks of fresh planks on the right, the yellow log grabber arm at the back left, the packed earth yard with sawdust, the stone and steel edge.

Light: soft daylight with the key light from the LOWER RIGHT, on the camera's side. Every surface that faces right-front is clearly lit and warm, every surface that faces left-front is in a soft cool shade (not black). Isometric, no perspective, vertical lines stay vertical.

One building only, all inside the frame with empty space on every side. Plain flat solid magenta (#FF00FF) background, no ground around it, no shadow outside the foundation, no smoke, no text, no people. Square image, 1254x1254.
```

## Gold Mine v2: 44 degrees (-> gold_mine_v2.png)
Attached: 1) gold_mine_v1.png; 2) layout guide: plain grey diamond plate, 0.67 times as tall as wide, right edge light, left edge dark (drawn by code)
Chat: https://chatgpt.com/c/6b33d86c-c7b8-83ec-8f52-09a3f66404ac
```
Create an image: redraw the building of image 1 (the Gold Mine of my own mobile strategy game's town) from a SLIGHTLY higher camera.

Image 2 is the ground plate with the exact camera angle I need: look at how tall the diamond is compared to its width. In image 1 the diamond is too flat, because the camera is a little too low. In the new picture the foundation must be exactly the diamond of image 2, same corner angles, same position and size, so the camera looks down at about 44 degrees from above. Don't draw the grid lines.

Everything else stays the design and painting style of image 1, so it is clearly the same building: the dark rock hill with thick gold veins, the tall yellow mine lift tower with the two big spoked wheels and cables, the mine entrance with warm light, the smelting furnace pouring glowing liquid gold into a ladle with copper pipes and a chimney, the small steel vault house with the round spoked vault door and the slate blue roof, the stacks of gold bars, the mine cart with gold on rails coming to the front, the stone and steel edge.

Light: soft daylight with the key light from the LOWER RIGHT, on the camera's side. Every surface that faces right-front is clearly lit and warm, every surface that faces left-front is in a soft cool shade (not black). Isometric, no perspective, vertical lines stay vertical.

One building only, all inside the frame with empty space on every side. Plain flat solid magenta (#FF00FF) background, no ground around it, no shadow outside the foundation, no smoke, no text, no people. Square image, 1254x1254.
```

## Wall: corner tower v2: 44 degrees (-> corner_tower_v2.png)
Attached: 1) corner_tower_v1.png; 2) tower guide: a plain grey block, 800 px wide, edges 0.70 steep, right side light, left side dark (drawn by code)
Chat: https://chatgpt.com/c/6b33d809-a344-83ec-96e1-44ad6c3a3576
```
Create an image: redraw the tower of image 1 (the corner tower of the town wall in my own mobile strategy game) from a SLIGHTLY higher camera.

Image 2 is a plain block that shows the exact camera angle, position and size I need. The stone foot of the tower stands exactly on the bottom diamond of that block: look at how steep its lower edges are. In image 1 these edges are too flat, because the camera is a little too low. In the new picture the camera looks down at about 44 degrees from above, so we see a little more of the platform on top.

Everything else stays the design and painting style of image 1: the square stone tower that gets wider at the top, dark steel armour plates, yellow corner beams, stone battlements, the yellow and steel gun turret with one barrel pointing to the lower right, the cyan slit windows, one navy shield with the gold emblem on each side. No foundation plate, no floor around it, no walls attached.

Light: soft daylight with the key light from the LOWER RIGHT, on the camera's side. Every surface that faces right-front is clearly lit and warm, every surface that faces left-front is in a soft cool shade (not black). Isometric, no perspective, vertical lines stay vertical.

Only the tower, all inside the frame with empty space on every side. Plain flat solid magenta (#FF00FF) background, no ground, no cast shadow, no text, no people. Square image, 1254x1254.
```

## Wall: straight piece, left v2: right slope, long side in shade (-> wall_left_v2.png)
Attached: 1) wall_right_v1.png, mirrored; 2) wall guide: a plain grey block from upper left to lower right, slope 0.76, long side dark (drawn by code)
Chat: https://chatgpt.com/c/6b33d856-1d94-83ec-9f7f-485c786f2310
```
Create an image: redraw the straight town wall piece of image 1 for my own mobile strategy game, at a corrected angle and with corrected light. It is a building block that is repeated end to end, so it must be perfectly straight and even.

Image 2 is a layout guide: a plain block that shows the exact slope, position, length, thickness and height. The wall fills exactly this block. It runs from the upper left to the lower right and it must be as STEEP as the block in image 2; in image 1 it is too flat.

The design stays exactly that of image 1: warm grey cut stone, a wider stone foot, one dark riveted steel band in the middle and one along the top edge, three identical steel ribs with a yellow stripe at equal distances, a walkway on top with low yellow rails and evenly spaced square stone battlements on both sides, all battlements the same size and the same distance apart, both ends cut off clean and flat.

Light (this is important, image 1 is wrong): the sun is at the LOWER RIGHT, on the camera's side. The long side we see faces LEFT-front, away from the sun, so the whole long side is in an even, soft, cool blue-grey shade, clearly darker than the tops of the battlements. Only the tops and the short end on the right are lit and warm.

Isometric, no perspective, vertical lines stay vertical. Only the wall piece, all inside the frame with empty space on every side. Plain flat solid magenta (#FF00FF) background, no ground, no cast shadow, no text, no people. Square image, 1254x1254.
```

## Empty building plot (-> empty_plot_v2.png)
Attached: 1) command_center_v1.png; 2) layout guide: plain grey diamond plate, 0.68 times as tall as wide, right edge light, left edge dark (drawn by code)
Chat: https://chatgpt.com/c/6b33d804-6fac-83ec-bbd7-aff77b33ef61
```
Create an image: an EMPTY BUILDING PLOT for the town of my own mobile strategy game, the place where a player can put a new building later. Image 1 is a finished building of the same town: match its painting style, colours, camera angle and light EXACTLY. Image 2 is a layout guide: the plot is exactly this diamond, same corner angles, same position and size, but completely flat on the ground (no thick plate, no raised foundation). Don't draw the grid lines.

The plot:
- cleared, raked, light brown earth with a few small pebbles and thin wheel tracks, and an uneven soft edge of short green grass tufts all around the diamond
- low wooden stakes with yellow painted tops at the four corners and in the middle of each side, joined by one thin rope
- four small stone blocks laid out in the middle as marks for a future foundation
- a small wooden sign on a post near the front corner with a simple hammer picture on it (no letters)
- one small stack of planks and a shovel near the back corner
- everything low: nothing taller than the sign, so it clearly reads as empty and waiting

Light: soft daylight with the key light from the LOWER RIGHT, on the camera's side. Every surface that faces right-front is clearly lit and warm, every surface that faces left-front is in a soft cool shade (not black). Isometric, no perspective, vertical lines stay vertical.

Only the plot, all inside the frame with empty space on every side. Plain flat solid magenta (#FF00FF) background, no cast shadow outside the plot, no text, no letters, no people. Square image, 1254x1254.
```

# Version 3 (30 Dec 2026) - back to the shared navy roofs

**RULE (Harley, 30 Dec 2026):** "For the roof colour i prefer the old colour. I prefer the buildings to have some consistency in places so it looks like they belong in the same city". So: the buildings share the navy / slate blue roof and the stone / steel / yellow trim, so they look like one city. Do NOT give each building its own roof colour. (Sawmill red, Archery Range green, Mage Tower purple and Infirmary light blue are the ones from v1 that he kept.)

What changed from v2: Academy and Warehouse navy again (v2 angle kept), Command Center = the v1 picture (its angle measured 0.690, already right), Archery Range and Quarry redrawn at the map angle with the v1 design and colours. All else as v2.
Edge steepness (target 0.695): Academy 0.728, Warehouse 0.721, Command Center 0.690, Archery Range 0.645 -> 0.688, Quarry 0.651 -> 0.716.
ChatGPT's navy came back a little stronger and more violet, so dev/town/match_navy.py moved only the navy pixels of the Academy and Warehouse back to the tone of their v1 pictures.
When a picture is only ~7% too flat: say so in the prompt and use a guide diamond of 0.56; the usual wording with 0.65 overshot to 0.80+.
compose_v2.py rebuilds v2 (it only looks at v2 / v1 files).

## Academy v3: navy again, v2 angle (-> academy_v3.png after match_navy.py)
Attached: 1) academy_v2.png; 2) academy_v1.png; 3) engine_generator_v1.png
Chat: https://chatgpt.com/c/6b33dbe8-e5c4-83ec-bee0-ef8c24c91490
```
Create an image: the same picture as image 1 (the Academy of my own mobile strategy game's town), with ONLY the colours changed back. Image 2 is an older picture of the same building with the right colours: take the COLOURS from image 2, and take everything else from image 1. Image 3 is the main building of the same town: the navy roofs must be exactly the same navy as its roofs, so both clearly belong to the same city.

The change:
- all TURQUOISE surfaces of image 1 (main roof, porch roof, terrace roof, the small roof hatch and the plates of the observatory dome) become the dark, slightly greyed NAVY / SLATE BLUE metal of image 2 and image 3
- no turquoise or green is left on any roof

Keep exactly as in image 1: the design, the camera angle, the diamond foundation with the same corners, the position and size in the picture, the painting style, the light and all details: the light stone walls, the steel corner frames, the cyan windows, the brass telescope, the blueprint panel, the yellow robot arm, the two cyan glass tubes, the yellow and brass trim, the steps. Do not use the camera angle of image 2 or image 3, they are flatter.

Light: soft daylight with the key light from the LOWER RIGHT, on the camera's side. Every surface that faces right-front is clearly lit and warm, every surface that faces left-front is in a soft cool shade (not black). Isometric, no perspective, vertical lines stay vertical.

One building only, all inside the frame with empty space on every side. Plain flat solid magenta (#FF00FF) background, no ground around it, no shadow outside the foundation, no smoke, no text, no people. Square image, 1254x1254.
```

## Warehouse v3: navy again, v2 angle (-> warehouse_v3.png after match_navy.py)
Attached: 1) warehouse_v2.png; 2) warehouse_v1.png; 3) engine_generator_v1.png
Chat: https://chatgpt.com/c/6b33dbea-17a0-83ec-9fe7-3b32ff322f29
```
Create an image: the same picture as image 1 (the Warehouse of my own mobile strategy game's town), with ONLY the colours changed back. Image 2 is an older picture of the same building with the right colours: take the COLOURS from image 2, and take everything else from image 1. Image 3 is the main building of the same town: the navy roofs must be exactly the same navy as its roofs, so both clearly belong to the same city.

The change:
- the three ORANGE zigzag roof ridges of image 1 become the dark, slightly greyed NAVY / SLATE BLUE metal of image 2 and image 3
- the grey corrugated steel walls become dark navy blue-grey steel again, as in image 2
- no orange is left on the roof (the small rust orange door on the left side stays)

Keep exactly as in image 1: the design, the camera angle, the diamond foundation with the same corners, the position and size in the picture, the painting style, the light and all details: the skylights, the two roller doors with hazard stripes, the yellow crane beam with the hanging crate, the loading platform with crates, containers and barrels, the forklift, the yellow and brass trim. Do not use the camera angle of image 2 or image 3, they are flatter.

Light: soft daylight with the key light from the LOWER RIGHT, on the camera's side. Every surface that faces right-front is clearly lit and warm, every surface that faces left-front is in a soft cool shade (not black). Isometric, no perspective, vertical lines stay vertical.

One building only, all inside the frame with empty space on every side. Plain flat solid magenta (#FF00FF) background, no ground around it, no shadow outside the foundation, no smoke, no text, no people. Square image, 1254x1254.
```

## Archery Range v3, try a (not kept: 0.82, too steep)
Attached: 1) archery_range_v1.png; 2) layout guide: plain grey diamond plate, 0.65 times as tall as wide, right edge light, left edge dark (drawn by code)
Chat: https://chatgpt.com/c/6b33dc19-8a20-83ec-9b64-9e69aa7d9fa5
```
Create an image: redraw the building of image 1 (the Archery Range of my own mobile strategy game's town) from a SLIGHTLY higher camera.

Image 2 is the ground plate with the exact camera angle I need: look at how tall the diamond is compared to its width. In image 1 the diamond is too flat, because the camera is a little too low. In the new picture the foundation must be exactly the diamond of image 2, same corner angles, same position and size, so the camera looks down at about 44 degrees from above. Don't draw the grid lines.

Everything else stays the design and painting style of image 1, so it is clearly the same building: the open shooting yard with the three round targets in red, white and blue on the right front side, the long timber and steel shelter with the dark green metal roof, the racks of longbows and barrels of arrows, the tall square timber lookout tower at the left with the giant steel and brass crossbow pointing to the right, the two forest green banners with the gold bow, the low yellow railings, the steps at the front corner, the stone foundation, all colours.

Light: soft daylight with the key light from the LOWER RIGHT, on the camera's side. Every surface that faces right-front is clearly lit and warm, every surface that faces left-front is in a soft cool shade (not black). Isometric, no perspective, vertical lines stay vertical.

One building only, all inside the frame with empty space on every side. Plain flat solid magenta (#FF00FF) background, no ground around it, no shadow outside the foundation, no smoke, no text, no people. Square image, 1254x1254.
```

## Archery Range v3, try b (not kept: 0.679)
Attached: 1) archery_range_v1.png; 2) layout guide: plain grey diamond plate, 0.62 times as tall as wide, right edge light, left edge dark (drawn by code)
Chat: https://chatgpt.com/c/6b33dc6d-accc-83ec-9f06-1a6b029fca60
```
Create an image: redraw the building of image 1 (the Archery Range of my own mobile strategy game's town) from a VERY SLIGHTLY higher camera.

Image 2 is the ground plate with the exact camera angle I need: look at how tall the diamond is compared to its width. In image 1 the diamond is only a tiny bit too flat (about 7 percent), so this is a very small correction: do not overdo it, the picture should look almost the same as image 1. In the new picture the foundation must be exactly the diamond of image 2, same corner angles, same position and size, so the camera looks down at about 44 degrees from above. Don't draw the grid lines.

Everything else stays the design and painting style of image 1, so it is clearly the same building: the open shooting yard with the three round targets in red, white and blue on the right front side, the long timber and steel shelter with the dark green metal roof, the racks of longbows and barrels of arrows, the tall square timber lookout tower at the left with the giant steel and brass crossbow pointing to the right, the two forest green banners with the gold bow, the low yellow railings, the steps at the front corner, the stone foundation, all colours.

Light: soft daylight with the key light from the LOWER RIGHT, on the camera's side. Every surface that faces right-front is clearly lit and warm, every surface that faces left-front is in a soft cool shade (not black). Isometric, no perspective, vertical lines stay vertical.

One building only, all inside the frame with empty space on every side. Plain flat solid magenta (#FF00FF) background, no ground around it, no shadow outside the foundation, no smoke, no text, no people. Square image, 1254x1254.
```

## Archery Range v3, final (-> archery_range_v3.png)
Attached: 1) archery_range_v1.png; 2) layout guide: plain grey diamond plate, 0.56 times as tall as wide, right edge light, left edge dark (drawn by code)
Chat: https://chatgpt.com/c/6b33dc96-0614-83ec-87ac-0354cb39fa66
```
Create an image: redraw the building of image 1 (the Archery Range of my own mobile strategy game's town) from a VERY SLIGHTLY higher camera.

Image 2 is the ground plate with the exact camera angle I need: look at how tall the diamond is compared to its width. In image 1 the diamond is only a tiny bit too flat (about 7 percent), so this is a very small correction: do not overdo it, the picture should look almost the same as image 1. In the new picture the foundation must be exactly the diamond of image 2, same corner angles, same position and size, so the camera looks down at about 44 degrees from above. Don't draw the grid lines.

Everything else stays the design and painting style of image 1, so it is clearly the same building: the open shooting yard with the three round targets in red, white and blue on the right front side, the long timber and steel shelter with the dark green metal roof, the racks of longbows and barrels of arrows, the tall square timber lookout tower at the left with the giant steel and brass crossbow pointing to the right, the two forest green banners with the gold bow, the low yellow railings, the steps at the front corner, the stone foundation, all colours.

Light: soft daylight with the key light from the LOWER RIGHT, on the camera's side. Every surface that faces right-front is clearly lit and warm, every surface that faces left-front is in a soft cool shade (not black). Isometric, no perspective, vertical lines stay vertical.

One building only, all inside the frame with empty space on every side. Plain flat solid magenta (#FF00FF) background, no ground around it, no shadow outside the foundation, no smoke, no text, no people. Square image, 1254x1254.
```

## Quarry v3, try a (not kept: 0.80, too steep)
Attached: 1) quarry_v1.png; 2) layout guide: plain grey diamond plate, 0.65 times as tall as wide, right edge light, left edge dark (drawn by code)
Chat: https://chatgpt.com/c/6b33dc18-04d8-83ec-b0af-1bd8ff2bd650
```
Create an image: redraw the building of image 1 (the Quarry of my own mobile strategy game's town) from a SLIGHTLY higher camera.

Image 2 is the ground plate with the exact camera angle I need: look at how tall the diamond is compared to its width. In image 1 the diamond is too flat, because the camera is a little too low. In the new picture the foundation must be exactly the diamond of image 2, same corner angles, same position and size, so the camera looks down at about 44 degrees from above. Don't draw the grid lines.

Everything else stays the design and painting style of image 1, so it is clearly the same building: the stepped grey rock terraces at the back left, the tall yellow crusher with the funnel full of rocks, the long conveyor belt climbing up to it, the yellow mine cart with rocks on its short rail at the front left, the small control hut with the slate blue roof and cyan screen, the steel and yellow drill against the rock, the stacks of cut stone blocks at the front right, the stone and steel edge, all colours.

Light: soft daylight with the key light from the LOWER RIGHT, on the camera's side. Every surface that faces right-front is clearly lit and warm, every surface that faces left-front is in a soft cool shade (not black). Isometric, no perspective, vertical lines stay vertical.

One building only, all inside the frame with empty space on every side. Plain flat solid magenta (#FF00FF) background, no ground around it, no shadow outside the foundation, no smoke, no text, no people. Square image, 1254x1254.
```

## Quarry v3, try b (not kept: 0.671)
Attached: 1) quarry_v1.png; 2) layout guide: plain grey diamond plate, 0.62 times as tall as wide, right edge light, left edge dark (drawn by code)
Chat: https://chatgpt.com/c/6b33dc6e-b5cc-83ec-867b-0d49b3136bcf
```
Create an image: redraw the building of image 1 (the Quarry of my own mobile strategy game's town) from a VERY SLIGHTLY higher camera.

Image 2 is the ground plate with the exact camera angle I need: look at how tall the diamond is compared to its width. In image 1 the diamond is only a tiny bit too flat (about 7 percent), so this is a very small correction: do not overdo it, the picture should look almost the same as image 1. In the new picture the foundation must be exactly the diamond of image 2, same corner angles, same position and size, so the camera looks down at about 44 degrees from above. Don't draw the grid lines.

Everything else stays the design and painting style of image 1, so it is clearly the same building: the stepped grey rock terraces at the back left, the tall yellow crusher with the funnel full of rocks, the long conveyor belt climbing up to it, the yellow mine cart with rocks on its short rail at the front left, the small control hut with the slate blue roof and cyan screen, the steel and yellow drill against the rock, the stacks of cut stone blocks at the front right, the stone and steel edge, all colours.

Light: soft daylight with the key light from the LOWER RIGHT, on the camera's side. Every surface that faces right-front is clearly lit and warm, every surface that faces left-front is in a soft cool shade (not black). Isometric, no perspective, vertical lines stay vertical.

One building only, all inside the frame with empty space on every side. Plain flat solid magenta (#FF00FF) background, no ground around it, no shadow outside the foundation, no smoke, no text, no people. Square image, 1254x1254.
```

## Quarry v3, final (-> quarry_v3.png)
Attached: 1) quarry_v1.png; 2) layout guide: plain grey diamond plate, 0.56 times as tall as wide, right edge light, left edge dark (drawn by code)
Chat: https://chatgpt.com/c/6b33dc9f-7a7c-83ec-90c6-af0320699bea
```
Create an image: redraw the building of image 1 (the Quarry of my own mobile strategy game's town) from a VERY SLIGHTLY higher camera.

Image 2 is the ground plate with the exact camera angle I need: look at how tall the diamond is compared to its width. In image 1 the diamond is only a tiny bit too flat (about 7 percent), so this is a very small correction: do not overdo it, the picture should look almost the same as image 1. In the new picture the foundation must be exactly the diamond of image 2, same corner angles, same position and size, so the camera looks down at about 44 degrees from above. Don't draw the grid lines.

Everything else stays the design and painting style of image 1, so it is clearly the same building: the stepped grey rock terraces at the back left, the tall yellow crusher with the funnel full of rocks, the long conveyor belt climbing up to it, the yellow mine cart with rocks on its short rail at the front left, the small control hut with the slate blue roof and cyan screen, the steel and yellow drill against the rock, the stacks of cut stone blocks at the front right, the stone and steel edge, all colours.

Light: soft daylight with the key light from the LOWER RIGHT, on the camera's side. Every surface that faces right-front is clearly lit and warm, every surface that faces left-front is in a soft cool shade (not black). Isometric, no perspective, vertical lines stay vertical.

One building only, all inside the frame with empty space on every side. Plain flat solid magenta (#FF00FF) background, no ground around it, no shadow outside the foundation, no smoke, no text, no people. Square image, 1254x1254.
```
