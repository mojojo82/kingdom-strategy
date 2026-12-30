# Graphics-chip ("GPU") world map - plan and log

**Status (6 Dec 2026):** Stage 1 is on TEST (v2052) behind a Dev Tools switch, off by default. Harley is testing it for a few days
("The remaining of the graphics chip work ... log it in a file as ill spend some days testing this first stage").
**Do not start stage 2, and do not make the switch the default, until Harley says.** TEST first, LIVE only when he says.

## TO DO - PROTOTYPE: "still world, moving camera" zoom (Harley, 30 Dec 2026) - NOT STARTED
- Harley: "When a player zooms in its stretching the world right? Wouldnt it be better if the world is static and a zoom just changes the camera height?" -> "The camera change thing we will test this method. Note it down somewhere so i dont forget that we will prototype it." And: "The web version is what players get first. Unity comes much later." So the web map is worth it.
- What it is: the world never changes size; a zoom only changes how much the (flat, 44 deg) camera sees, everything drawn fresh each frame = stages 2-6 below, with the own camera (stage 6) as the core instead of "optional".
- Suggested first step: a SEPARATE test page (like the 3D city), not the game: the real kingdom's land, bases, nodes and trees drawn in one screen-sized picture with its own camera - pan, pinch, fling. Harley compares the feel with the current map on his iPhone; only then the game, behind the Dev Tools switch.
- Reuse: the land shader (stage 1), Unity's WorldMap.cs (already works this way), and the 3D city's panning (dev/town/city3d/city.js `gesture`: moved once per drawn frame from where the fingers were 16 ms ago - without it panning looked jerky).
- Start when Harley says.

## Why (Harley's Lord Rush recordings, 6 Dec)
Lord Rush zooms and pans with no redraw because it is a native game: the graphics chip redraws the whole screen every frame from pictures
already in its memory (one camera, no rebuild step); the whole kingdom's far map is a small picture always on the chip; detail levels
swap with a fade (castles -> flat icons + plain map); icons are drawn in batches from one sheet; textures stay compressed in memory.
Our map is page pieces (each base / node / name is an element the browser lays out) plus a few canvases: a zoom moves hundreds of
elements, a pinch only stretches the old picture and fixes it up when the fingers lift (the "redraw"), and big layers at 3x cost memory
(iPhone Safari kills the page -> past crashes). Why the map started as page pieces: see the chat answer - it began as a small emoji-grid
prototype in a claude.ai artifact, grew on top of that, and pieces moved to the chip only when they got slow (ships v1051, land v1162,
trees v1163 / v1918, castle icons v1944); several canvas attempts crashed / jittered on iPhone (v926 foam, v1877 / v1907 resizing).
The Unity port already draws the map the Lord Rush way (WorldMap.cs + a camera) - no web change is needed there for this.

## Stage 1 - DONE (v2052): the land follows the view live
- Switch: Dev Tools > "🧪 Graphics-chip map PROTOTYPE" (`devGpuLandToggle`), per device, `localStorage kingdom_gpuMapProto_v1` = "1".
  Off = the map exactly as before.
- Code (test/index.html): `gpuLand` state, `gpuLandRender(force)`, `gpuLandLoop()`, `setGpuLand(on)`; `terrGLRender` hands over to
  `gpuLandRender` when on; the land drawing itself split out as `terrGLDrawBox(b, W, H)` (the old path calls it unchanged). Pinch hooks:
  the pinch rAF callback and `pinchEnd` call `gpuLandRender` in the same frame as the stretch / new zoom.
- How it works: the land canvas (same TERR_GL_FS shader + land map texture) is moved out of `#mapworld` into `#mapviewport` (first
  child), sized to the view + 80 px (`M`) and redrawn every frame the view changes (scroll / pinch transform / zoom / land), at the
  map's live on-screen position (`getBoundingClientRect` + `offsetWidth`). Its size never changes with the zoom (iPhone crash rule).
- Map perf panel: "GPU map prototype: ON · land drawn N times (last X ms)".
- Headless check: dev/tests/gpu_map_proto_v2052.js (at rest same picture as off; pinch-out held at 0.4x = full sharp land; panning
  redraws; constant canvas size; switching off restores the old canvas).

### What Harley is testing / what to ask him
- Pinch in / out and pan: is it smoother? does the land ever look stretched or blurry, or show bare ground?
- FPS while pinching / panning (Map perf panel FPS + "last ms"), phone heat / battery after a long session.
- Fast flicks: any blue slivers at the screen edges (margin M = 80 px too small?).
- Any crash or "Reconnect" / reload while it's on (send the crash note).
- Known limits of stage 1: bases, nodes, trees, borders, names, monsters, whitecaps, routes are still page pieces - they still
  stretch during a pinch and new ones still pop in when the fingers lift.

### Tweak knobs if he wants changes
- `M` (margin, gpuLandRender): bigger hides flick slivers, costs more pixels per frame.
- `res` (gpuLandRender, 1 px per screen point now, like v1871): 1.5 / 2 = sharper land, 2.25x / 4x the pixels per frame.
- Draw less often while still (it already draws only when the view or land changed).

### If he says "revert"
Untick the switch (per device). To remove the code: delete the `gpuLand` block (GPU_LAND_KEY ... setTimeout), the
`if (gpuLand.on) return gpuLandRender(force);` line in terrGLRender, the two pinch hooks, the Dev Tools row (`devGpuLandToggle`) + its
handler, and the Map perf panel line. `terrGLDrawBox` can stay (the old path uses it).

## Remaining stages - NOT STARTED (each behind the same switch, headless-tested, then Harley tests)
**Stage 2 - nodes on the chip**
- One sprite sheet from RES_NODE_ART (each node type, its cast shadow baked in); level badges ("res-lv") from a small digit sheet.
- Drawn as batched quads in a screen-sized GL canvas (same live camera as stage 1; either the land canvas's context or a second
  one - iOS caps the number of WebGL contexts, keep it to 1-2), depth order by x + y, LOD rules (mapLod / Hide Resources).
- Taps: point -> tile (iso inverse, like the tree sheet's corner maths) + sprite boxes front-to-back, replacing the node tiles'
  `div.onclick`. Keep the selection pad / "selected" outline and the gather flag as page pieces at first.
- Wandering nodes (layoutNodes / nodeMovesNote) and the node chunk listener feed the sprite list instead of the tiles.
**Stage 3 - bases**
- City skins sheet (11 skins, ~600 px each + smaller copies for far zooms), cast shadows, depth with nodes.
- Keep page pieces for names / alliance tags (#cityTagLayer) at first; later a text sheet.
- Later: base water (shader), fires (BASE_FIRE_SHEET frames), waving flags (CITY_FLAGS), portal (CITY_PORTALS), teleport drop
  animation, burning bases, my crown pin; the flat castle icons (baseIcons canvas) merged in.
**Stage 4 - decorations and trees**
- Tree sheet (painted forest) + cove sheet (already canvases) -> chip sprites; map-decor pictures, sea forts, landmarks (Royal Stables).
**Stage 5 - the rest of the map layer**
- Monsters (mon-map pictures + the 3D monsters), whitecaps / sea foam, march routes (chevrons) and markers, province lines and names,
  kingdom border + names (#mapBorder, v2050-v2051 Lord Rush style) -> chip lines + a text sheet.
**Stage 6 (optional) - own camera**
- Our own pan / pinch / fling on the chip camera instead of the browser's scrolling (the full Lord Rush feel; also removes the
  stretch-then-fix pinch). Only if stages 2-5 still feel short of it.

### Rules for every stage (lessons from past crashes)
- Never resize a WebGL canvas on zoom steps (v1877 / v1907 iPhone crashes); one fixed screen-sized canvas.
- Keep sprite sheets <= 2048 px; consider compressed textures (WEBGL_compressed_texture_astc on iPhone) - a browser otherwise
  unpacks every picture to full size.
- Handle `webglcontextlost` / `webglcontextrestored` (rebuild sheets) - iPhones drop contexts under memory pressure.
- Measure before / after (Map perf panel on the phone; headless only for correctness, not speed). Never claim phone testing.
- Unity: nothing to copy - it already draws the map itself; keep the look the same on both.

## Log
- 6 Dec 2026 - Harley asked how Lord Rush avoids redraws; analysis of his recording; he chose to prototype "without committing",
  staged (land first). v2052 = stage 1 on TEST behind the switch. He will test it for a few days, then decide: keep going (stage 2),
  tweak, or revert to the current map.

## Overlap with the banked perf list (dev/perf/MAP_PERF_IDEAS.md)
- Item 1 (3D monster layer redraws on every scroll step): still worth doing now - helps today's map AND stage 1 (with the prototype on,
  panning redraws the land every frame; the monster layer redrawing every frame too doubles the graphics work). Would be superseded
  only if stage 5 merges monsters into the one live canvas.
- Item 2 (monster layer 30x a second on a still map): HOLD for the GPU map decision. Merged into one live canvas, animated monsters would
  force the whole screen (land too) to redraw 30x a second - so the right fix there is option b (each monster's idle loop baked into a
  sprite sheet), which is exactly how stage 5 would draw them anyway.
- Item 3 (full-screen tap bubble canvas): no overlap (screen overlay, not the map) - do any time.
- Item 4: the whitecaps part (forced re-measure on each restart) HOLD - stage 5 would move whitecaps onto the chip; the top bar part
  (rewritten with the same value ~4x a second) has no overlap - do any time.
