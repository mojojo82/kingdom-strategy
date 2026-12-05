# World map performance ideas (banked 6 Dec 2026, v2047)

Harley: "Other ideas for the map to save performance per phone whilst not altering the look" -> "Bank your list. We will visit some of these topics later today".
None of these is done yet. All keep the look exactly the same. TEST first, then LIVE only when Harley says.

Measured headless (NOT a phone): 430x932, 2x, zoom 0.75 on a fresh account (stress land, ~120 nodes, 3 map monsters, no ships, no walkers).
The headless browser has no graphics chip (software drawing), so drawing costs are exaggerated a lot - the ranking holds, the sizes won't match the phone.
Re-run: `node dev/perf/map_still_pan_profile.js OUT_DIR` (also tries each Map perf switch). In the game: Dev Tools > Performance tests > "Map perf panel".

Headless numbers (main-thread busy ms per second):
- still map: ~780 (60 FPS); with the 3D layer off (`mapPerfSet("ships3d")`): ~234. Script only ~25-30, styles ~30, layout ~5.
- panning: 12-13 FPS; 3D layer off: 27 FPS; all map canvases hidden: 54 FPS.
- map: ~720 elements (119 node tiles x 4: tile, tile-up, res-art, res-lv; 33 monsters x 3), 19 different pictures (~2 MP), no CSS filters.
- canvases: marchGL 1152x1920 (2.2 MP), terr-gl 732x1316 (1 MP), tapFxCanvas 860x1864 (1.6 MP; ~3.6 MP at 3x on Harley's iPhone 15 Pro Max).

## The list (best first)
1. **3D monster layer while panning** (quick). `marchGLDraw`, monsters-only branch: `sk` (stillKey) includes `vp.scrollLeft` / `vp.scrollTop`, so EVERY
   scroll step redraws the whole 3D picture. The canvas lives inside the scrolling map and is placed on a 64 px grid (`Q = 64`, margin `PADV = 40`; at the
   sharp zooms it is the screen + margin, fixed size since v1907/v1956), so the old picture still covers the screen until the snapped position changes.
   Fix: key on the snapped position (qx0 / qy0) + monster list instead of the raw scroll -> redraw about once per 64 px of scroll, or when a monster comes
   on / leaves. 64 is the canvas grid, nothing to do with monster spacing (Harley asked). Bigger step = fewer redraws but more pixels + memory: keep 64.
   Expected: much of the 12 -> 27 FPS gap (3D layer off) while panning.
2. **3D monster layer on a still map** (bigger job). With only monsters on screen the full-screen 3D picture redraws ~30 times a second for their idle
   wiggle (v1939, `G.monDrawAt` < 32 ms). ~70% of the still-map busy time headless with 3 monsters. Options:
   a) draw / clear only small boxes round each monster (scissor) - less for the graphics chip, canvas size unchanged (no resizing: iPhone crash v1877/v1907);
   b) bake each monster type's idle loop once (at the current zoom, ~30 fps, screen sharpness) into a small looping picture like the base fires, shown
      with CSS steps -> no 3D redraw at all while looking. Re-bake on zoom change. Must look identical (compare frames side by side).
3. **Tap bubble canvas** (quick). `tapFxCanvas` (v1440): full-screen, up to 3x sharpness, kept forever after the first tap (~12-14 MB on an iPhone), on
   top of everything; every tap - including the start of every map drag (pointerdown) - clears and redraws the whole screen-sized canvas for 340 ms.
   Fix: a small canvas (~90x90 px, bubble R up to 20 px + sparks) at the finger, one per live tap, removed when it ends. Same look. Frees the memory
   (matters: past iPhone crashes were memory).
4. **Style recalcs on a still map** (small). ~86 style recalculations + ~12 layouts a second on a still map. Found (MutationObserver, 5 s, ~52 page
   changes a second):
   - **Whitecaps, ~2/3** (`wcPlace`, ~17 style writes/s on `div.wcap` + 17 on its img + 7 picture swaps): each of the 16 foam streaks plays its 1.5 s
     strip once, then is moved to a new random sea spot and restarted (~11 a second). That is the look - keep it. But every restart does
     `im.style.animation = "none"; void im.offsetWidth;` = a FORCED layout (~8 a second; layouts drop 12 -> 4/s with animations paused). Fix with no look
     change: restart without the forced reflow (Web Animations `im.animate(...)`, or alternate two identical keyframes wcapRun / wcapRun2), and move it with
     transform instead of left/top.
     MEASURED (dev/perf/whitecap_restart_cost.js, headless, 3 x 8 s each way): a restart takes ~1.4-1.75 ms now, ~0.83-1.04 ms with the
     two-keyframes swap; ~8 restarts a second -> saves ~5 ms per second of main thread (~0.5% headless, maybe 1-2% on a phone). Layout count stays
     ~11.6/s (the left/top move still needs one, just not forced); moving with transform might save about the same again. Verdict: tiny - only
     worth doing alongside other work, not on its own.
   - **Top bar panel `#uiClassicTop`, ~4 writes/s with the SAME value** (uiSkin top code, v1925): the skip check compares `d.style.cssText` (the browser
     adds spaces + a trailing ";") with the new css (no trailing ";"), so it never matches and rewrites every time. One-line fix (strip ";" too).
   - Rest: FPS counter text / colour (~3/s, dev display), power number, tasks badge, forge button text, tile info (~1/s each). Fine.

## Overlap with the graphics-chip map prototype (dev/perf/GPU_MAP_PLAN.md, 6 Dec)
- Do any time (no overlap / helps both): item 1, item 3, item 4's top bar part.
- Hold until Harley decides on the GPU map: item 2 (would become baked monster sprite loops in stage 5) and item 4's whitecaps part
  (whitecaps move onto the chip in stage 5).

## Checked, not worth it
- Nodes into one canvas like the trees: a still map costs ~1 ms a second for ~105 nodes (renderVisibleTiles once a second); nothing per frame.
- Whitecaps (16 `wcap`, `wcapRun` + transform transitions): compositor-only, the phone's graphics chip animates them.
- Land (`terr-gl`): already one picture 35% bigger than the screen, redrawn only when you pan off its edge.
- Painted pines: on the cove canvas since v2047.
