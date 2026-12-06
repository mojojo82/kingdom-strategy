# Voidspire march ship - alien spire battleship (v2053, 6 Dec 2026)
- Harley: "replacement march skin for the Voidspire". His Meshy "alien spire battleship 3k tris" (texture, remesh, triangles):
  meshy_alien_spire_battleship_3k_v1.glb, 3,079 triangles, 4096 px base colour (+ 4K normal map and 4K metal/roughness, not used by the game).
- This GLB lists the NORMAL map first (images[0]); dev/glb/glb_to_model.py now takes the material's baseColorTexture picture instead of images[0].
- Game files: art/models/voidspire_ship.json / .webp (python3 dev/glb/glb_to_model.py IN.glb voidspire_ship 1024 --ship). Bow (the long spear) is at -x
  already. Tall: height 0.63 x its length (Blackwatch 0.43), keel spike below - it hovers on the dread wake like the others.
- Skins list picture: skins_thumb_v1.png (python3 dev/glb/render_ship.py art/models/voidspire_ship.json OUT.png --elev 18 --yaw 90 --px 1200
  --tex art/models/voidspire_ship.webp), 300 px webp in the page.
- The Voidspire is the DEFAULT march ship (every player / bot / rally march without a skin). Same id "voidspire"; size 1 (the old Voidspire's length);
  the old code-built Voidspire ("void" model) draws until the model loads and stays as Voidspire · Gilded's shape.
