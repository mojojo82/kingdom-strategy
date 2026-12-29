# Town buildings in 3D: Meshy -> Codex (Harley, 30 Dec 2026)
Harley's plan: Meshy makes the model, Codex (Blender) corrects the footprint. An alternate route to the Codex-only skill (kingdom-map-item-codex). A new skill is written once building 1 is right.
1. Harley logs in to Meshy himself in the built-in browser.
2. ONE building first: the Warehouse (simple straight shapes, so a wobbly base is easy to see). Input: art/originals/town/meshy/warehouse_input_v1.png.
3. Meshy: image to 3D, highest texture quality ("Keep textures high"). Never decimate. Note the settings and the credits before each run.
4. Look at it from straight above: "Meshy always does distorted foot prints".
5. Codex chat "Model an isometric city base": same job as dragon temple v2 (dev/skins/PROMPTS.md): the footprint squared off, outer edges straight, direction changes only at 90 degrees, only the base perimeter changes, inner detail and textures untouched, nothing filled in. Camera 44 degrees, standard soft lighting.
   Watch for: smeared textures on rebuilt corners (watchtower v2 / v3).
6. Harley says it is good -> write the skill -> a sub-agent does the other buildings in Meshy and passes each to Codex as it comes through.
