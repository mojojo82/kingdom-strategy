# Avatar frame prompts (ChatGPT)

## START HERE - the CURRENT frame style (v3, Harley 31 Dec 2026). Use this for every new frame.

The style: thin dark line (~3 px at a 232 px picture, like Kingshot's), flat matte facets, chunky simple shapes, calm colours. All 8 frames in the game use it (v2174). The old glossy, thick-outlined style (prompts 1-3 further down) is RETIRED - do not reuse those prompts.

**How to make a new frame**
1. Best: continue in the same ChatGPT chat, "Redraw Arena Frame" (https://chatgpt.com/c/6b359e92-f0ec-83ec-81d0-4e043768f0c7). In a fresh chat attach `art/originals/frames/v3/refs/style_sheet_v3.webp` (our own 8 finished frames) as image 1.
2. One frame per picture. Send the template below, changing only NAME and DESIGN.
3. Save it as `art/originals/frames/v3/<name>_gpt_v1.webp`, add it to `SRC` in `dev/frames/build_v3.py` and run that: it cuts the green, measures the line, finds the picture box and writes `<name>_420.webp` + `boxes.json` (hx hy hw hh for `AVATAR_FRAME_ART`). If the line measures over ~3.3 px, add the name to the thinning list in the script.
4. Show Harley a mockup with a portrait inside before it goes in the game. Save the DESIGN text here.

**Rules for the DESIGN text:** 4-6 themed pieces at most, each one named with its place (top centre, bottom-left corner ...); say "plain" / "simple" / "big"; no glow, light beams, sparkles, loose floating bits; nothing green (the background is green - for a green frame ask for flat magenta #FF00FF instead and pass `magenta` to key_frame_v3.py). End with "Nothing else."

**Template** (fresh chat: image 1 = style_sheet_v3.webp)
```
Draw ONE avatar frame for my mobile strategy game: "NAME". Image 1 shows the finished frames of the same set. Draw the new one in exactly that style, as if the same artist made it: matte flat facets with two or three tones per material, calm slightly desaturated colours, big chunky slightly angular shapes, few small details, almost no inside lines (parts are separated by flat planes of light and shade), no gloss, no glow.

OUTLINE: one thin dark hand-inked outline (very dark warm brown), about 8 pixels in a 1254 pixel picture, all the way round the outside and round the opening, with slight natural variation. No thick sticker-style outline, no white edge.

Design: DESIGN

Rules: square picture. The frame goes around a square player portrait: the band is thin, about 10-12% of the frame's width on each side, and the opening is a big empty square; decorations may overlap its edge only a little. The whole frame is centred with clear space on all sides, nothing cropped. Fill BOTH the background and the opening with one flat pure green #00FF00, no shadow, no gradient, no green light on the frame. One frame only, NO text.
```
The exact prompts used for the 8 frames are at the bottom of this file ("Frames v3").

---

# RETIRED: the old glossy frames (v2, 22 Nov - 31 Dec 2026) - history only

Word for word from the 22 Nov 2026 "Design Avatar Frames" chat (exported 24 Nov 2026).
- Prompt 1 = the first (simple) set; Harley then asked for richer frames.
- Prompt 2 = the approved set (Coronation, Kaiju Rampage, Arena Champion, Kingdom Festival) - "oh yes these are fantastic".
- Prompt 3 = the next set (Pathfinder, Boss Breaker, Siege Breaker, Hero's Spotlight).

(Old way, do not use any more.) How it was reused: continue in the same chat, or start a new one attaching the approved sheet as the style reference, and use prompt 3 as the template (4 frames per sheet, 2x2 grid, light grey background, opening flat white, no text). Frame 1 of a set can be the easy starter reward. Cut the sheet with `python3 dev/frames/cut_frames.py`. Frame ideas list: project doc claude/avatar-frame-ideas.md.


## Avatar frames (22 Nov)

### Design Avatar Frames (2026-11-22)
ChatGPT: https://chatgpt.com/c/6b03386d-1ea0-83ec-bd30-26a82d48ecc0

**Prompt 1** - attached: `art/originals/items/style_ref_existing_icons.png`, `art/originals/ui/gov_gear/code_mock_v4_contrast.png`
```
Design 4 AVATAR FRAMES for my mobile strategy game, shown in a 2x2 grid on a plain light grey background, NO text.

Art style: match image 1 (the game's item icons) and the gold/orange gear tiles in image 2 - cartoony, fun, chunky shapes, thick dark outline, glossy painted shading, bright saturated colours. Not realistic, not ornate.

Rules for EVERY frame (very important):
- A square frame with softly rounded corners that goes AROUND a square player portrait.
- The border band is THIN: about 8-10% of the frame's width. The centre opening is big and completely empty (fill it with flat white so I can cut it out).
- Decorations are SMALL and sit ON the border: only at the top centre and/or the corners, sticking out just a little. Nothing covers the opening.
- All 4 frames the same size and the same opening size.

The 4 frames:
1. "Overlord Crown" - polished gold border with a small chunky cartoon crown at the top centre holding a glowing cyan gem; tiny gold studs in the corners.
2. "Arcsteel" - steel-grey metal border with glowing cyan energy lines running along it, chunky bolts in the four corners, a small cyan crystal at the top centre (sci-fi tech).
3. "Kaiju Bite" - green scaly monster-hide border, little white cartoon teeth along the top edge and a small claw gripping the bottom-right corner, cute rather than scary.
4. "Iron Fleet" - bronze riveted hull-plate border like a warship, a tiny cute cannon poking out of the top-left corner, a small anchor hanging from the bottom centre.
```

**Prompt 2**
```
Great style. Now a NEW set of 4 avatar frames, same cartoony style and same square opening size, 2x2 grid, light grey background, NO text. This time each frame must be RICHER and tell a little story - these are event / achievement reward frames, so each one is built from several themed elements that wrap around and decorate the border (the border itself can be made of the theme, e.g. a creature's body or ribbons), with elements sticking out more at the corners and top. The centre opening must still stay big, square and completely empty (flat white). Nothing may cover the opening.

1. "Coronation" (royal reward): border made of a royal-purple velvet sash with gold trim twisting around the frame; a jewelled golden sceptre lying diagonally across the top-left corner; a small golden orb with a cyan gem resting on the bottom-right corner; little gold tassels hanging from the sash.
2. "Kaiju Rampage" (world boss event): a chubby cute cartoon kaiju monster whose spiky tail runs along the top edge and wraps down one side; its grinning head with stubby horns peeks round the bottom-left corner; a glowing cyan energy orb in its claw at the bottom-right; a few rubble chunks and city-building blocks around its feet.
3. "Arena Champion" (PvP season reward): two stone-and-steel pillars as the left and right sides, each topped with a burning brazier; a steel shield with two crossed swords at the top centre; a red champion banner hanging across the top between the pillars; a small gold laurel plaque at the bottom centre.
4. "Kingdom Festival" (anniversary celebration): colourful bunting flags strung across the top; fireworks bursting at the top-right corner; a wrapped gift box with a big ribbon bow sitting on the bottom-left corner; party streamers and confetti curling around the sides.
```

**Prompt 3**
```
Perfect, I love the second set. Make the NEXT 4 avatar frames in exactly the same style, size and square opening as the second set (rich, story-telling, cartoony, pieces may overlap the edge of the opening a little), 2x2 grid, light grey background, opening flat white, NO text. Frame 1 is an EASY starter reward so make it a bit simpler than the others; frames 2-4 are harder event rewards and can be as rich as the second set.

1. "Pathfinder" (easy starter reward, for finishing the first chapter): an old parchment-map border with a curled corner; a brass compass at the top centre; a dotted red trail running along the bottom edge ending in a small red X; a little wooden signpost at one corner.
2. "Boss Breaker" (Boss Rush event): a cracked horned boss helmet at the top centre; a big war hammer and an axe crossed behind the top-left corner; a row of small cartoon boss-skull trophies along the bottom edge; chunky iron border with dents.
3. "Siege Breaker" (alliance siege event): a wooden battering ram with an iron ram-head lying along the top edge; a torn alliance banner hanging down the left side; broken castle-gate planks and rubble at the bottom-right corner; a big curved rhino-horn trophy mounted at the bottom-left.
4. "Hero's Spotlight" (featured hero week reward): red theatre curtains drawn back at both top corners with gold tassels; a big gold star medal on a blue ribbon at the top centre; two stage spotlights beaming from the bottom corners; a few sparkles.
```


# Frames v3 - thinner lines, simpler shapes (Harley 31 Dec 2026: "Redraw in chatgpt", after comparing with Kingshot's frames)

One frame per picture, flat green background and opening. Cut with `dev/frames/key_frame_v3.py`. Reference pictures: `art/originals/frames/v3/refs/` (image 1 = our old frame on grey, image 2 = line_ref_v1, line weight / shading reference only).

## Arena Champion (chat "Redraw Arena Frame", https://chatgpt.com/c/6b359e92-f0ec-83ec-81d0-4e043768f0c7)

**Prompt 1** - attached: `arena_v2_on_grey.webp`, `line_ref_v1.webp` -> `arena_gpt_v1.webp` (outline a little too thin)
```
Redraw the avatar frame in image 1 for my mobile strategy game. One frame only, square picture, NO text.

Image 1 = MY frame: keep its theme (Arena Champion). Image 2 = four frames from another game, ONLY a reference for line weight, shading and how simple the shapes are. Do not copy any of its designs, and ignore the man's portrait inside them.

What to change compared with image 1:
- OUTLINE: much thinner. One fine dark outline around the outside, about 1% of the frame's width, a dark brown / dark grey tone of the part it surrounds rather than pure black, with natural variation in thickness. No thick even sticker-style outline, no white edge.
- INSIDE LINES: almost none. Parts are separated by flat planes of light and shade, not by dark lines.
- SHAPES: fewer, bigger, chunkier, slightly angular shapes with clean flat facets. Few small details.
- SHADING: matte, two or three tones per material. No glossy highlights, no glow.
- COLOURS: calmer and a little desaturated: weathered grey stone, dull steel, deep muted red, old gold.

Design: two plain square stone pillars form the left and right sides, each with a small iron brazier and a simple flame on top. A plain stone beam runs along the bottom. A short deep-red cloth banner hangs across the top between the pillars. A simple steel shield with two crossed swords sits at the top centre. One small old-gold laurel at the bottom centre. Nothing else.

Rules: the frame goes around a square player portrait. The band is thin, about 10-12% of the frame's width on each side. The opening is a big empty square; decorations may overlap its edge only a little. The whole frame is centred with clear space on all sides, nothing cropped. Fill BOTH the background and the opening with one flat pure green, #00FF00, no shadow, no gradient, no green light on the frame.
```

**Prompt 2** (same chat) -> `arena_gpt_v2.webp`
```
Very good. Keep this exact frame: same design, same position, same size, same opening, same flat green. Change only two things:
1. The outer outline is now slightly too thin and too light. Make it about one and a half times as thick and almost black (very dark warm brown), still a little uneven like hand-inked line work, thicker at the corners. Add the same dark line, but finer, where big parts overlap: shield over banner, brazier over pillar, laurel over beam. No other inside lines.
2. Make the stone a cooler, darker weathered grey with a bit more contrast between the light and dark facets.
```

## The other 7 (same chat, 31 Dec 2026, "aim for 3px"). Attached each time: `refs/<name>_v2_on_grey.webp` -> `<name>_gpt_v1.webp`

Order: kaiju, pathfinder, boss, siege, spotlight, coronation, festival. Built with `dev/frames/build_v3.py` (thins Arena + Kaiju to 3 px, finds the picture box).

**Prompt (NAME and DESIGN from the list below)**
```
Now the next avatar frame of the same set: "NAME". The attached picture is MY old version: keep its theme and layout, but redraw it in exactly the style of the frames you made in this chat (stone Arena Champion, Kaiju Rampage): same matte flat facets, same calm colours, same chunky simple shapes, almost no inside lines, no gloss, no glow.

OUTLINE: the same dark hand-inked outline but clearly THINNER, only HALF as thick as on the frames you made so far: about 8 pixels in this 1254 pixel picture, all the way round. No white edge.

Design: DESIGN

Rules: same picture size, same frame size and same square opening as the last frame, centred, clear space on all sides, nothing cropped. The band is thin, about 10-12% of the frame's width on each side; decorations may overlap the opening only a little. Fill BOTH the background and the opening with one flat pure green #00FF00, no shadow, no gradient, no green light on the frame. One frame only, NO text.
```
Kaiju (sent first) said instead: "in exactly the style of the last frame you made (the stone Arena Champion)" and "OUTLINE: the same dark hand-inked outline but a little THINNER than on the last frame, about 10 pixels in this 1254 pixel picture. No white edge." (came out too thick, so it was thinned by code).

- **Kaiju Rampage:** the body of a dark stone-scaled monster forms the frame: its thick tail runs up the left side, across the top and down the right side with a row of six or seven big plain purple crystal spines along the outside of the top right; its roaring head with one yellow eye sits at the bottom-left corner; at the bottom-right corner one clawed hand holds a plain round cyan crystal ball (no glow); a few big rubble stones along the bottom. Leave out the buildings and the orange plates.
- **Coronation:** a square frame of old gold wood-like trim wrapped in one broad deep royal-purple velvet sash with a plain gold edge; a gold crown with one cyan gem at the top centre; a gold sceptre lying diagonally over the top-left corner; a gold orb with a small cross on the bottom-right corner; one gold tassel on the right side. Nothing else.
- **Kingdom Festival:** two plain wooden posts and a wooden bottom beam; one string of five big triangular bunting flags (muted blue, red, yellow, purple) hanging across the top; one simple yellow and pink firework burst made of flat chunky rays on the top-right corner; one blue gift box with a red bow at the bottom-left corner; one broad yellow and blue ribbon curling around the bottom right. No loose confetti, no floating pieces, nothing green.
- **Pathfinder:** an old parchment map forms the frame, with softly torn edges and one rolled corner at the top right; a round brass compass with a red and blue needle at the top centre; a simple wooden signpost with two arrow boards at the bottom-left corner standing on two grey stones (no grass, nothing green); a short dashed dark-red trail along the bottom edge ending in one dark-red X. This is the easy starter frame, so keep it the simplest.
- **Boss Breaker:** a dented dark iron frame with one big bolt plate on each side; a cracked horned steel helmet with dark eye slits (no glow) at the top centre; one big war hammer and one axe crossed over the top-left corner; one torn deep-red cloth strip hanging at the top right; one big horned bone skull at the bottom centre with a smaller plain skull on each side. Nothing else.
- **Siege Breaker:** a thick wooden battering ram with two iron bands and a grey iron ram head at its right end lies along the top edge; a grey castle wall with battlements forms the right side; a wooden post forms the left side with a torn blue banner showing one simple gold tower; one big curved ivory horn in an old-gold mount at the bottom-left corner; two broken wooden gate planks with one iron strap at the bottom right; a few big rubble stones along the bottom. No chain.
- **Hero's Spotlight:** deep muted red theatre curtains hang from a plain old-gold rail and are drawn back down both sides, each tied with one gold tassel; a big plain gold star with two simple laurel leaves and a short blue ribbon behind it at the top centre; a plain wooden stage floor along the bottom; one small dark-grey spotlight lamp in each bottom corner pointing inwards, with NO light beam. No sparkles.
