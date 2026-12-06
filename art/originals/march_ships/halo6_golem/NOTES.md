# Halo-6 stone golem - march model test (v2034, 4 Dec 2026; called Halo-7 until v2043, folder was halo7_golem)
- meshy_stone_golem_lowpoly_3k_v1.glb: Harley's Meshy "stone golem lowpoly 3k" (3,158 triangles, 2048 px texture, 4.4 MB). Used as is - no triangle cut.
- Game files: art/models/golem_halo6.json (140 KB: int16 positions + uint16 uv + bone per corner, 13 bones) + golem_halo6.webp (505 KB, 2048 px).
  Made by dev/models/golem_export.py (parts by dev/models/golem_rig_segment.py: 13 seed areas grown over the mesh surface).
- rig_parts_v1.jpg = the 13 rigid parts in colours; walk_cycle_side_v1.jpg = the code walk cycle (python preview); map_walk_v2034.gif = on the map (headless).
- v2038 (5 Dec): Harley on his phone - "Bit of angle when he walks. Front of his body either needs to stay straight or alternate the angle left and right".
  Meshy's golem stands turned ~15 deg round the up axis (left side forward: legs ~18, arms ~12, chest front ~9). golem_export.py now turns him back
  13 deg (YAW, pivots too) so he faces his route square; the walk's own alternating hip / chest twist stays. front_walk_before_after_v2038.gif / .jpg.
- v2039 (5 Dec): Harley - "adjust his animation so that the bottom of his feet touch the ground properly". Soles stay flat (each foot undoes the
  hips / thigh / shin turn) and his height each moment is set so the lowest sole sits exactly on the ground (golemGround: 64 points of a stride,
  measured once per model). walk_feet_before_after_v2039.gif (side view, ground line), walk_side_sheet_v2039.jpg.
- v2040 (5 Dec): Harley picked "1" (rework the step). Each foot follows a set path: on the ground it slides straight back at one steady speed for
  58% of the stride, then lifts (~5% of his height) and swings forward; hip + knee angles solved to reach it (2-part leg IK). Body sway / twist moved
  above the hips so the planted foot doesn't drift sideways. walk_step_before_after_v2040.gif, walk_side_sheet_v2040.jpg.
- v2041 (5 Dec): beam attack on bases (Harley: "fire a beam from his body ... continuous until the attack is complete ... a heroic powerful pose").
  beam_attack_v2041.gif (arrive, wind-up, beam for the whole 5 s attack, stop), beam_attack_sheet_v2041.jpg, beam_pose_v2041.png (the pose up close).
- v2042: beam straightened (beam_straight_v2042.png, before / after).
- v2063 (6 Dec): Harley - "Yes shrink golem texture". art/models/golem_halo6.webp is now 1024 px (Lanczos from the 2048 one, webp q90, 208 KB; was
  2048 px / 505 KB - ~21 MB of graphics memory with mipmaps -> ~5 MB). The 2048 texture is kept here: golem_halo6_tex_2048_v2034.webp.
  texture_1024_compare_v2063.png = full zoom on a 3x phone (headless), before / after - the same at that size.
