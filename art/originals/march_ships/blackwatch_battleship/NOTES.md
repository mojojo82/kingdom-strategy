# Blackwatch march ship (v2049, 6 Dec 2026)
- Harley's Meshy "scifi battleship 3k tris" (texture, remesh, triangles): meshy_scifi_battleship_3k_v1.glb, 3,000 triangles, 4096 px base colour
  (+ 4K normal map and 2K metal/roughness, not used by the game).
- Game files: art/models/blackwatch_ship.json / .webp (python3 dev/glb/glb_to_model.py IN.glb blackwatch_ship 1024 --ship). Bow is already at -x.
- Skins list picture: skins_thumb_v1.png (python3 dev/glb/render_ship.py art/models/blackwatch_ship.json OUT.png --elev 18 --yaw 90 --px 1200
  --tex art/models/blackwatch_ship.webp), 300 px webp in the page.
- Replaces the "Voidspire · Crimson" march skin (same id voidspire_crimson, now named "Blackwatch"); size 1.15 like the Ghost Galleon; dread wake.
