# Frost Gate V portal animation ideas (3 Dec 2026)
Harley: "Can you mockup some animation ideas for the portal part on the gate" -> "show these zoomed out a bit" -> "Do any of these hit performance harder than the others? A good measure for me would be 10 of these on screen at once".
- frostgate_portal_ideas.mp4 - the 4 ideas close up at full map zoom (dev/skins/portal_anim_ideas.py). frostgate_portal_ideas_zoomed_out.mp4 - whole gate at map zoom 1.0 and 0.6 (ZOOMS=1.0,0.6), phone-width video.
- flipbooks/ - each idea as an in-game style flip-book (36 frames, 3 s, only the area that changes; dev/skins/portal_flipbooks.py), played like the Royal Castle II flags (CSS steps() translate).
- Performance, 10 gates on screen at map zoom 1.0 (dev/skins/portal_bench.js, headless Chromium 430x932 @3x, NOT a phone), 8 s each:
  still: 60 fps, main thread 1.1 %, whole browser CPU 3.6 % | vortex 60 / 2.6 / 8.4 % (strip 276 KB, 3.2 MB decoded) | ripples 60 / 2.6 / 8.2 % (257 KB, 3.0 MB)
  | liquid + glow 60 / 3.1 / 9.0 % (435 KB, 4.9 MB) | crackle + sparks 60 / 3.0 / 8.9 % (454 KB, 4.3 MB). All about the same; liquid / crackle a touch more (bigger area: floor glow / sparks).
