# Rust mech - new Alliance Siege boss (1 Jan 2027, PREVIEW, not in the game)
- Harley's Meshy model "Rusty Red Mech T Pose 10k" (quads, so Meshy offers no GLB: downloaded as FBX). Files: art/originals/bosses/rust_mech/ (mech.fbx with its built-in pictures blanked, colour 2K, metallic / normal / roughness 1K, webp).
- 70 separate solid pieces -> no bones or skin needed: rig.py groups them (torso, head, arms, pauldrons, claw jaws, saw) and turns each group round its joint. Front = -y, up = z, saw = his left arm (+x).
- anim.py = one 6.5 s loop at 24 fps (idle, look round, claw snaps, then a saw slash); run with `pip install bpy`, paths at the top of each file are /tmp. comp.py puts the frames on a map screenshot. mask.py = where the water line would be (for wading at sea).
- He can stand on land or sea (the siege spot is either), brightened x1.28 + colour x1.12 to match the sunny map.
- v2 (Harley: "Make his leg pose look more dynamic / wide", ref = a mech from HSH): legs now bend (hips, knees, ankles worked out from where each foot stands: STANCE in rig.py), feet stay planted while the hips move with the idle and the slash. No stage under him. Slash approved.
