# UI mockup prompts (ChatGPT), word for word

## 28 Nov 2026 - Classic restyle, Conquest screen mockup (v1)
Harley: "Use the ref i sent plus a screenshot of conquest mode and get chatgpt to mockup a mobile friendly design. Nothing intricate like the existing blue ui"
Attachments: 1) art/originals/ui/classic_restyle/ref_concept_heroes.jpg (Harley's style reference)  2) art/originals/ui/classic_restyle/conquest_now_v1895.jpg (Conquest today)

Prompt:
Image 1 is a style reference (a mobile game UI). Image 2 is a screenshot of my game's main Conquest (battle) screen as it is today. Make a UI mockup that redesigns image 2 in the style of image 1: a clean, mobile-friendly game screen, portrait phone, 9:19.5.

Keep the same layout and every element in roughly the same place: the top bar (avatar, Power, gems, medals, scrolls, backpack), the stage header panel (stage name, the "1-1" level select, HP, kills per second, defeated counter, units on screen), the battle scene in the middle (keep the pixel-art battle picture exactly as it is, do not redraw it), the skill bar (AUTO button + hero skill circles with cooldown numbers and names), the item grid, the Forge button, the Stats button, the speed toggle, and the bottom navigation bar (use the bottom bar from image 1: light grey bar with the selected screen as a raised gold tab).

Use image 1's look: bright royal blue panels with simple rounded shapes, chunky white text with dark outlines, gold/yellow accents, light grey/cream bars, soft shading. Keep it simple and clean: no intricate sci-fi frames, circuit lines, glowing neon edges or ornate borders like the current blue UI in image 2. Big tap targets, clear spacing, easy to read on a phone. Keep the icons from image 2. No extra text or labels outside the UI.
Result: art/originals/ui/classic_restyle/gpt_conquest_mockup_v1.png (851x1847; ChatGPT chat "Redesign Game UI Mockup")

## 28 Nov 2026 - Classic restyle, Conquest mockup v2 (more grey) - same chat, follow-up
Harley: "show me an alternate version of this that keeps some of those blue buttons but has more grey introduced (like the bottom nav bar)"

Prompt:
Make an alternate version of this mockup. Keep the same layout, the same battle scene (exactly as it is) and the same icons. Introduce much more light grey, like the bottom navigation bar: the top bar, the stage header panel, the skill bar panel and the item/forge panel become light grey / off-white panels with soft shading and thin darker grey borders (the same grey and the same look as the bottom nav bar). Keep some of the bright blue as accent buttons only: the AUTO button, the hero skill circles, the Forge button, the Stats button and the speed toggle stay bright royal blue, and the empty item slots become slightly darker grey insets. Text on the grey panels: dark grey/navy with no outline, numbers and titles chunky; text on blue buttons stays white with dark outlines. Keep the gold raised tab in the bottom bar. Simple and clean, no intricate frames.

Result: art/originals/ui/classic_restyle/gpt_conquest_mockup_v2_grey.png (851x1847)

## 28 Nov 2026 - Classic restyle, Conquest mockup v3 (blue, all round corners) - same chat, follow-up
Harley: "on the blue one for the corner radius instead of making it a sharp angle or 45, make those corners all have a round radius (Except for anything on the bottom nav bar) also, make the radii the same on all elements, not changing size"

Prompt:
Go back to the FIRST mockup (the blue version, not the grey one) and make one change: every corner on every panel, button, slot and frame becomes a round radius corner - no sharp corners, no 45-degree cut/chamfered corners anywhere. Use exactly the same corner radius size on all elements (panels, top bar boxes, stage header, AUTO button, item slots, Forge button, Stats button, speed toggle) - the radius must not change size from element to element. The hero skill circles stay circles. Do NOT change the bottom navigation bar at all: keep it exactly as it is, including the gold tab with its cut corners. Everything else stays the same: layout, colours, battle scene, icons, text.

Result: art/originals/ui/classic_restyle/gpt_conquest_mockup_v3_round.png (851x1847)

## 28 Dec 2026 - Arena Victory / Defeat banners
Harley: "Go ahead. Use chatgpt to generate any required images for the victory stuff"
Attachment: art/originals/ui/classic_restyle/ref_concept_heroes.jpg (style only). ChatGPT chat "Victory Header Ornament". The words are written by the game.

Prompt 1 (victory):
The attached image is only a style reference for my mobile game's UI (clean, chunky, polished 3D-painted game icons, soft shading, bold readable shapes).

Make a VICTORY header ornament for the top of an arena result screen. One single wide object, perfectly symmetrical, centred, front view:
- a wide ribbon banner across the middle in warm coral red with thin gold edges and folded swallow-tail ends; the front face of the ribbon is large, flat and COMPLETELY EMPTY (the game writes the word on it),
- standing up behind the ribbon, in the centre, a big shining gold trophy cup with two crossed swords behind it and a gold laurel branch curving up on each side.
The trophy sits above the ribbon and must not cover the ribbon's empty front face.

NO text, NO letters, NO numbers anywhere. No confetti, no sparkles, no glow, no light rays, no shadow on the background. Flat pure green #00FF00 background, exactly one colour everywhere, no green on the object itself. Landscape 1536x1024, the whole object inside the picture with at least 60 px of green on every side.

Prompt 2 (defeat, same chat):
Now the matching DEFEAT ornament: same art style, same size, same position in the picture and the same ribbon shape, so the two can swap in the same place.
- the ribbon is a dull steel blue-grey with thin tarnished silver edges, a little frayed at the tail ends; its front face is large, flat and COMPLETELY EMPTY,
- instead of the trophy: a big round steel shield split by one large crack, with two crossed swords behind it, one of them broken off, and a drooping dark grey laurel branch on each side.
The shield sits above the ribbon and must not cover the ribbon's empty front face.

NO text, NO letters, NO numbers. No sparkles, no smoke, no glow, no shadow on the background. The same flat pure green #00FF00 background, no green on the object. Landscape 1536x1024, the whole object inside the picture with at least 60 px of green on every side.

Results: art/originals/ui/arena_result/arena_victory_gpt_v1.png, arena_defeat_gpt_v1.png (1536x1024). Keyed with dev/ships/key_green.py, 900 px wide -> art/ui/arena_victory.webp, arena_defeat.webp.
