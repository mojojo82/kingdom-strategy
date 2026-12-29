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

## 28 Dec 2026 - Strongest Overlord event art (icons + banner)
ChatGPT: https://chatgpt.com/c/6b326425-20cc-83ec-b146-5b9bd96817b7

**Prompt 1** - attached: `art/originals/events/style_ref_event_icons.png`
```
The attached image shows icons from my mobile strategy game. Match their ART STYLE exactly: bright, glossy, cartoony mobile-game icons, chunky rounded shapes, gold trim with royal blue accents, thick dark outline, soft simple shading, readable at tiny size. Use only the style, do not copy those objects. Make 8 NEW icons in ONE image, a 4 x 2 grid, lots of even space between them, flat pure green #00FF00 background everywhere, no text, no letters, no numbers, no tiles, no frames. No green anywhere on the icons themselves. Row 1: 1) City - a small stone castle tower with a blue roof and a construction hammer leaning on it. 2) Gathering - a wooden crate overflowing with wheat, a wood log, grey stone and gold coins, with a pickaxe. 3) Hero - a shining knight helmet with a blue plume in front of a golden star. 4) Arsenal - a chunky fortress cannon crossed with a golden rocket missile. Row 2: 5) Troop - a blue war banner on a gold pole with a shield and a spear in front of it. 6) Power - a golden fist gripping a glowing blue lightning bolt. 7) Overlord Medal - a round thick gold medal with a royal crown embossed in the centre, a blue enamel ring and a short blue ribbon on top. 8) Strongest Overlord - a grand golden royal crown with blue gems resting on two crossed swords, with laurel leaves in gold on both sides.
```

**Prompt 2** - attached: `art/originals/events/style_ref_banner.png`
```
Now a wide banner picture for the event itself, in the painted style of the newly attached image (one of my game's event banners): warm, rich, cartoony-painted fantasy mobile-game background, crisp shapes. Landscape 1536x1024. Scene: a grand royal hall at golden hour seen from the front: a wide stone staircase with a royal blue carpet leading up to a raised dais, where a large golden crown with blue gems floats above a carved stone pedestal, glowing softly, light rays behind it. Tall blue and gold war banners hang on both sides, torches, stone columns, and through the open arches a fortress city and mountains under a sunset sky. The crown sits in the RIGHT third of the picture. The LEFT half is calmer and a little darker so the game can write a title there. Keep the important parts in the middle band of the picture because the top and bottom will be cropped. No people, no text, no letters, no logos.
```

## Arena VS intro (29 Dec 2026, prototype) - ChatGPT, one chat, originals in art/originals/ui/arena_vs/, built by dev/ui/build_arena_vs.py
Letters (vs_letters_gpt_v1.webp):
> Create an image, 1536x1024, landscape. Two separate giant 3D letters for a mobile strategy game's battle intro: a capital "V" on the left half and a capital "S" on the right half, with a wide empty gap between them so they can be cut apart. They do NOT touch or overlap. Bold, heavy, slightly slanted heroic letter shapes with sharp blade-like serifs, thick polished gold bevelled rims, stylised hand-painted look with clean shapes, crisp highlights and soft shading, thin dark brown outline around each letter. The V has a deep royal blue enamel face with a subtle lighter blue sheen; the S has a deep crimson red enamel face with a subtle lighter red sheen. Same size, same height, same lighting from the upper left, each letter fully inside the picture with at least 80 px of empty space on every side. Nothing else in the picture: no sparks, no glow, no shadow on the ground, no other text. Perfectly flat solid pure green background #00FF00.

Slash (vs_slash_gpt_v1.webp):
> Now a separate visual effect picture for the same game, 1536x1024: one single diagonal sword-slash of fire and light, running from the lower left corner area to the upper right corner area at about 60 degrees. A razor-thin white-hot core line, widening slightly in the middle and tapering to sharp points at both ends, wrapped in bright golden-orange flame wisps and a few flying embers and sparks close to it. Stylised hand-painted game VFX, clean and crisp. The whole slash fully inside the picture. No letters, no sword, no character. The background is perfectly flat pure black #000000 everywhere else (it will be made transparent), no smoke, no haze, no gradient, no vignette.

Impact burst (vs_burst_gpt_v1.webp):
> Another separate visual effect picture for the same game, 1024x1024 square: an impact burst seen from the front, for the moment two heavy metal letters slam together. A small white-hot star flash in the centre, sharp golden-orange spikes of light shooting outwards in all directions at uneven lengths, a thin broken shockwave ring, and chips of gold and small embers flying out. Stylised hand-painted game VFX, clean and crisp, centred, the whole burst fully inside the picture with empty space at the edges. No letters, no weapons, no characters. The background is perfectly flat pure black #000000 everywhere else (it will be made transparent), no smoke, no haze, no gradient, no vignette.

Dust ring, prototype 2 (vs_dust_gpt_v1.webp):
> Another separate visual effect picture for the same game, 1024x1024 square: a ring-shaped burst of warm golden dust, seen from the front, kicked up when two heavy metal letters slam together. Soft billowing puffs of cream and golden-tan dust spreading outwards in an uneven ring, thicker at the lower left and lower right, thinner at the top, with an EMPTY black middle. Soft feathered edges, a few tiny glowing gold flecks inside the dust. Stylised hand-painted game VFX, light and airy, no outlines. The whole ring fully inside the picture with empty space at the edges. No letters, no characters, no ground. The background is perfectly flat pure black #000000 everywhere else (it will be made transparent), no gradient, no vignette.

Light ring, prototype 2 (vs_wisps_gpt_v1.webp):
> Another separate visual effect picture for the same game, 1024x1024 square: an expanding ring of torn golden energy wisps, seen from the front, thrown outwards by a huge flash of light. Thin, ragged, flame-like and lightning-like strands of glowing yellow-gold light forming a broken, uneven circle, with curling smoky tips pointing outwards, gaps between the strands, and an EMPTY black middle. Stylised hand-painted game VFX, crisp glowing strands with soft fading tails. The whole ring fully inside the picture with a little empty space at the edges. No letters, no characters. The background is perfectly flat pure black #000000 everywhere else (it will be made transparent), no gradient, no vignette.

## Hero Draw (29 Dec 2026, mockup) - ChatGPT, originals in art/originals/ui/hero_draw/
Hero Key icon (hero_key_gpt_v1.webp):
> Now a new item icon for the same mobile strategy game, 1024x1024 square: a Hero Key. One ornate, chunky golden key seen at a three-quarter angle, tilted diagonally, bow at the upper left and teeth at the lower right. The bow of the key is a small knight's helmet crest inside a round gold ring, with a glowing royal blue gem set in the middle, short sturdy shaft, two bold teeth. Cartoony hand-painted game icon style, rounded chunky shapes, thick dark brown outline around the whole key, warm gold with crisp highlights and soft shading, readable at a very small size. The key fills about 80% of the picture and is fully inside it. Nothing else: no sparkles, no glow around it, no shadow, no text. Perfectly flat solid pure green background #00FF00.

Hall (hall_gpt_v1.webp):
> Now a background scene for the same game's hero recruiting screen, 1536x1024, landscape. A grand royal summoning hall at dusk seen straight on: in the centre stands a tall round stone-and-gold gateway (a circular portal ring on three wide steps) filled with calm swirling royal-blue light that spills softly onto the polished floor. Tall columns, deep blue banners with a gold crown emblem hanging on both sides, braziers with warm orange fire at the left and right, arched windows with a purple-orange evening sky behind. The middle and lower middle are open and uncluttered so characters can be placed in front of the gate later. Warm, rich, cartoony-painted fantasy mobile game background, crisp shapes, soft painterly shading, saturated colours. No people, no creatures, no text, no letters, no user interface.

Throne room banner v1 (throne_gpt_v1.webp; attached: roran/refs/fig_roran.png, heroes_placeholder_v1381/fig_gareth.png, lyra/refs/fig_lyra.png, bram/bram_design_v1_gpt.png, seraphine/seraphine_design_v1.png):
> The five attached pictures are heroes from my mobile strategy game, in this order: 1 Roran (long blond hair, dark blue armour), 2 Gareth (knight in full plate and helmet), 3 Lyra (archer), 4 Bram (big orc brawler), 5 Seraphine (white-haired elf mage in violet and silver). Create one new illustration, 1536x1024, landscape: these five heroes standing together as a team in a grand throne room, like the key art of a hero recruiting screen. Keep every hero's face, hair, armour, colours and weapon exactly as in their picture, so players recognise them. Composition: Roran stands in the middle and closest to us, confident, his weapon resting beside him; Gareth and Seraphine stand just behind him to the left and right; Lyra stands at the far left with her bow and Bram towers at the far right with his arms crossed or his weapon on his shoulder. Natural overlapping group pose, different heights and stances, each one with their own expression, all looking towards the viewer, seen from about the knees up, heads in the upper half of the picture with some space above them. Behind them: a tall golden throne on wide steps, deep royal blue banners with a gold crown emblem, huge columns, a red and gold carpet, stained glass windows with warm golden evening light streaming in and dust in the light beams. Rich, polished, illustrated fantasy mobile game splash art, dramatic warm rim light on the heroes, cool blue shadows, crisp shapes, painterly detail. The lowest fifth of the picture is a little darker and calm, because a title goes over it. No text, no letters, no logos, no user interface, no frame.

Throne room banner v2, the one used (throne_gpt_v2.webp; same chat, attached: roran/spear/roran_spear_gpt_v1.png - Roran's old reference has a sword):
> Perfect picture. One change only: the attached picture is Roran's real weapon, a long spear. Replace his sword with this exact spear: he holds it upright in the same hand, the butt end resting on the floor beside him, the shaft dark brown with gold rings, the gold crossguard and the steel blade pointing up next to his shoulder, fully inside the picture and not covering any hero's face. Everything else stays exactly the same: all five heroes, their faces, poses, armour, the throne room, the light and the colours. Same size, 1536x1024. No text.

Hero Draw banner, the one used now (scene_gpt_v1.webp, 29 Dec 2026; Harley: "I dont want you to reuse hero art. I want them part of the scene, like how you made the splash image"; throne_gpt_v1 / v2 are not used). Fresh chat, attached in this order: ui/splash/splash_v1_1024x1536.png, heroes/roran/refs/fig_roran.png, heroes/roran/spear/roran_spear_gpt_v1.png, heroes_placeholder_v1381/fig_gareth.png, heroes/lyra/refs/fig_lyra.png, heroes/bram/bram_design_v1_gpt.png, heroes/seraphine/seraphine_design_v1.png:
> Paint a new wide key art illustration for my fantasy mobile game, 1536x1024, landscape. It is the picture at the top of the hero recruiting screen.
>
> Picture 1 is my game's splash painting. It is the guide for the STYLE and for how alive the scene must feel: dynamic low camera, heroes caught in the middle of an action, at different distances from us, bodies twisting, capes and hair flying, lit by the scene's own light, with sparks, smoke and depth. Do not copy its characters, ship or sky.
>
> Pictures 2 to 7 only tell you WHO the heroes are: 2 Roran (long blond hair, dark blue and gold armour, fur collar, brown cape), 3 Roran's weapon, a long spear, 4 Gareth (white and gold knight, closed helmet, blue cape), 5 Lyra (brown-haired archer, green cloak), 6 Bram (huge green orc with a black beard, steam boiler on his back, piston gauntlets), 7 Seraphine (white-haired elf mage, violet and silver, crystal staff). Keep their faces, hair, outfits and colours, but do NOT reuse the poses, angles or expressions from these pictures. Draw every hero from scratch, in a new pose and from a new angle, as part of this scene.
>
> The scene: a vast golden throne room at sunset, at the moment the heroes answer the call to battle. The great doors have just been thrown open towards us, wind and golden light rush in. The empty golden throne stands high on its steps in the background, with royal blue crown banners blowing in the wind.
> - Roran, the biggest and closest, right of centre: charging down the last steps straight at us, mid-stride, leaning forward, shouting a battle cry, spear thrust forward past the camera in strong perspective, cape streaming behind him.
> - Gareth, left of centre, a little further back: running beside him, sword swung low and trailing bright sparks across the marble floor, shield side forward.
> - Lyra, upper left, further away: leaping off a stone balustrade, in mid-air, body turned sideways, bow fully drawn, cloak spread out.
> - Seraphine, upper right, further away: floating above the steps, seen from slightly below, hair and dress lifted by her magic, swirling violet crystals around her that throw violet light on the pillars and on the heroes near her.
> - Bram, right side, middle distance: vaulting over a broken stone railing, one huge piston fist pulled back to punch, steam and orange embers bursting from his boiler, laughing.
>
> The heroes overlap each other and the room, cast shadows on the floor, and catch the same golden light from the front and violet light from the magic. Dust, sparks, blue petals of torn banner cloth and small stone chips fly through the air. Foreground slightly blurred, background softer and hazy, so there is real depth. All five faces are clearly visible, nobody's head is cut off. Rich, polished, painterly, crisp game splash art. The lower left corner is a little darker and calmer because a title goes there. No text, no letters, no logo, no user interface, no frame.

Heroes screen button strip (Harley, 29 Dec 2026: "For the banner on this screen lets not reuse our current one. Make a new banner that is appropriate for the size"). Used: strip_gpt_v2.webp, cut y 146-556 -> art/ui/hero_draw_strip.webp. Fresh chat, attached: ui/hero_draw/scene_gpt_v1.webp, heroes/juno/juno_design_v1_gpt.png, heroes/vesper/vesper_design_v1.png, heroes/aurek/aurek_design_v1.png, heroes/roran/refs/fig_roran.png.
v1:
> Paint a new, very wide and thin banner for my fantasy mobile game. It is a button on a phone screen, only about 400 x 68 points big, so everything must read at a tiny size.
>
> Canvas 1536x1024, landscape, but ONLY the horizontal band in the middle of the canvas is used: 1536 wide and 270 high, from y = 377 to y = 647. I cut that band out. Compose the whole picture for that band, as if it were the full canvas: everything that matters is inside it. Above and below the band simply continue the background (dark throne room, light, smoke) with nothing important.
>
> Picture 1 is only the guide for the painting STYLE, light and energy (same throne room, golden sunset light, blue banners). Make a completely new picture, do not copy its poses or composition. Pictures 2 to 5 only tell you WHO the heroes are: 2 Juno (red hair, red headscarf, goggles, big grin), 3 Vesper (white hair in a ponytail, blue eyes, navy and gold coat), 4 Aurek (white and gold armour, winged helmet), 5 Roran (long blond hair, dark blue and gold armour, fur collar). Keep their faces, hair, outfits and colours, but draw them new, in new poses, as part of the scene.
>
> Inside the band:
> - The right 62% of the width: big close-ups of the four heroes side by side, slightly overlapping, faces and shoulders only, each face filling most of the band's height, so all four are recognised at once even when the picture is tiny. From left to right: Vesper, Roran, Juno, Aurek. They burst forward towards the left, leaning into the picture, hair and capes blown back by the wind: Roran shouting a battle cry, Juno grinning, Vesper with a cool half smile and cyan magic light on her face, Aurek with burning golden eyes. No forehead, chin or helmet top is cut off by the band (only Aurek's helmet wings may leave it).
> - The left 38% of the width: calm and darker, deep blue shadow of the throne room with a soft golden light beam and a few drifting sparks. No person and no object there, because the title is written on it. It blends smoothly into the heroes.
>
> Strong clear silhouettes, bright rim light, high contrast, simple shapes, rich saturated colours, painterly polished game key art, heroes lit by golden light. No text, no letters, no logo, no user interface, no frame, no border lines around the band.

v2 (same chat):
> Great heroes and light, keep exactly this style, the same four characters, expressions and clothes. Change only the layout, same size 2172x724:
> 1. The heroes are smaller and further right: all four stand in the right 63% of the picture. Vesper's face begins at 40% of the width, nothing of her but a few blowing hair tips goes further left than 34%.
> 2. All four faces are at the same height, eyes on one horizontal line exactly in the middle of the picture (y = 340). Each face, from chin to hairline, is about 230 pixels high, and Aurek's whole helmet without the wings is about 260 pixels high. So every face, chin and forehead lies between y = 190 and y = 540, because only that strip of the picture is used.
> 3. The left 34% is calm: dark blue throne room in shadow, one soft golden light beam, a few sparks, no banners with crowns, no pillar edges with strong contrast.
> 4. Above y = 170 and below y = 550 only background, hair, shoulders and armour.
> No text, no frame.
